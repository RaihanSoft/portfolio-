import { useEffect, useRef, useState } from "react";
import SITE from "../content";
import { short } from "./meta";
import { SVG, Svg, avatarStyle, avatarText } from "../lib/icons";
import { esc } from "../lib/util";
import { useBack } from "../os/Window";

let uid = 0;
const faq = SITE.faq || [];

export default function Messages() {
  const [msgs, setMsgs] = useState([]); // { id, who: "me" | "them" | "typing", html }
  const [asked, setAsked] = useState(() => new Set());
  const [text, setText] = useState("");
  const chat = useRef(null);
  const queue = useRef(Promise.resolve());
  const alive = useRef(true);
  const started = useRef(false);

  useBack("Home", () => false);

  const add = (who, html) => setMsgs((m) => [...m, { id: ++uid, who, html }]);
  const reply = (html, delay = 700) => {
    queue.current = queue.current.then(() => new Promise((done) => {
      if (!alive.current) return done();
      const tid = ++uid;
      setMsgs((m) => [...m, { id: tid, who: "typing" }]);
      setTimeout(() => {
        if (alive.current) setMsgs((m) => [...m.filter((x) => x.id !== tid), { id: ++uid, who: "them", html }]);
        done();
      }, delay);
    }));
  };

  useEffect(() => {
    alive.current = true;
    if (!started.current) {
      started.current = true;
      reply(`Hi! 👋 I'm ${esc(short)}.`, 500);
      reply("Tap a question below, or type a message and I'll get it by email.", 900);
    }
    return () => { alive.current = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (chat.current) chat.current.scrollTop = chat.current.scrollHeight; }, [msgs]);

  const ask = (f) => {
    setAsked((s) => new Set(s).add(f.q));
    add("me", esc(f.q));
    reply(esc(f.a));
  };
  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    add("me", esc(t));
    const href = `mailto:${SITE.email}?subject=${encodeURIComponent("Hello from your website")}&body=${encodeURIComponent(t)}`;
    reply(`Thanks! Tap below to send this to my inbox ✉️<br><a class="btn" style="margin-top:8px" href="${esc(href)}">Send email</a>`);
  };

  const Av = () => <div className="msg-av" style={avatarStyle()}>{avatarText()}</div>;

  return (
    <div className="split msg-list m-detail">
      <aside className="side">
        <button className="side-item on"><Av /><span><b>{short}</b><small>Ask me anything</small></span></button>
      </aside>
      <div className="main">
        <div className="toolbar"><h3>To: {short}</h3></div>
        <div className="chat selectable" ref={chat}>
          <div className="chat-head"><Av /><b>{SITE.name}</b><small>{SITE.title}</small></div>
          {msgs.map((m) => m.who === "typing"
            ? <div key={m.id} className="bub them typing"><i /><i /><i /></div>
            : <div key={m.id} className={"bub " + m.who} dangerouslySetInnerHTML={{ __html: m.html }} />)}
        </div>
        <div className="faq">
          {faq.filter((f) => !asked.has(f.q)).map((f) => <button key={f.q} onClick={() => ask(f)}>{f.q}</button>)}
        </div>
        <form className="compose" onSubmit={send}>
          <input placeholder="iMessage" aria-label="Message" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="send" aria-label="Send"><Svg html={SVG.send} /></button>
        </form>
      </div>
    </div>
  );
}
