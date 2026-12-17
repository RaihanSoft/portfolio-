import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execFile, execFileSync } from "node:child_process";

/** Runs a fixed git command in the project folder (never with input from the page). */
const git = (args) => {
  try { return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; }
};
const gitAsync = (args) => new Promise((resolve) => {
  execFile("git", args, { encoding: "utf8", timeout: 60000 }, (err, stdout, stderr) => resolve({ ok: !err, out: `${stdout || ""}${stderr || ""}`.trim() }));
});

/** "owner/repo" from the origin remote, e.g. https://github.com/me/site.git -> me/site */
const repoSlug = () => (git(["remote", "get-url", "origin"]).match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?$/) || [])[1] || "";

// Stamped into the build so Settings > General can tell which version is running.
const BUILD = {
  sha: git(["rev-parse", "HEAD"]),
  date: git(["log", "-1", "--format=%cI"]),
  msg: git(["log", "-1", "--format=%s"]),
  branch: git(["rev-parse", "--abbrev-ref", "HEAD"]) || "main",
  repo: repoSlug(),
};

/**
 * Dev-server only: lets Settings > General > Software Update check GitHub for new commits
 * and pull them (git fetch / git pull --ff-only). Only requests from this page are accepted.
 */
function gitUpdate() {
  const send = (res, code, body) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)); };
  const fromThisPage = (req) => {
    if (req.headers["x-portfolio-os"] !== "1") return false; // custom header: other sites can't send it without CORS approval
    const origin = req.headers.origin;
    return !origin || new URL(origin).host === req.headers.host;
  };
  const commits = async (range) => {
    const r = await gitAsync(["log", "--format=%h%x09%cI%x09%s", range, "-n", "20"]);
    return r.ok && r.out ? r.out.split("\n").map((l) => { const [sha, date, ...m] = l.split("\t"); return { sha, date, msg: m.join("\t") }; }) : [];
  };
  return {
    name: "portfolio-git-update",
    // The built site publishes its version, so a page that is still open can tell a newer one has been deployed.
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ sha: BUILD.sha, date: BUILD.date, msg: BUILD.msg }) });
    },
    configureServer(server) {
      server.middlewares.use("/__git/status", async (req, res) => {
        if (req.method !== "GET" || !fromThisPage(req)) return send(res, 403, { error: "Not allowed" });
        const f = await gitAsync(["fetch", "--quiet", "origin"]);
        if (!f.ok) return send(res, 200, { ok: false, error: f.out || "Couldn't reach GitHub." });
        const counts = (await gitAsync(["rev-list", "--left-right", "--count", "HEAD...@{u}"])).out.split(/\s+/).map(Number);
        const dirty = !!(await gitAsync(["status", "--porcelain", "--untracked-files=no"])).out;
        send(res, 200, {
          ok: true, head: git(["rev-parse", "--short", "HEAD"]), ahead: counts[0] || 0, behind: counts[1] || 0, dirty,
          incoming: await commits("HEAD..@{u}"),
        });
      });
      server.middlewares.use("/__git/pull", async (req, res) => {
        if (req.method !== "POST" || !fromThisPage(req)) return send(res, 403, { error: "Not allowed" });
        const before = git(["rev-parse", "HEAD"]);
        const r = await gitAsync(["pull", "--ff-only"]);
        const changed = r.ok && before ? (await gitAsync(["diff", "--name-only", before, "HEAD"])).out.split("\n").filter(Boolean) : [];
        send(res, 200, { ok: r.ok, out: r.out, changed, needsInstall: changed.some((f) => /(^|\/)package(-lock)?\.json$/.test(f)), head: git(["rev-parse", "--short", "HEAD"]) });
      });
    },
  };
}

// base "./" lets the built site work from any folder or GitHub Pages sub-path.
export default defineConfig({
  base: "./",
  plugins: [react(), gitUpdate()],
  define: { __BUILD__: JSON.stringify(BUILD) },
});
