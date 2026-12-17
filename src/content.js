/* =====================================================================
   CONTENT FILE  ✏️  — the ONLY file you need to edit day to day.
   (Put pictures and your resume PDF in the public/ folder, e.g.
    public/images/me.jpg  →  photo: "images/me.jpg")
   ---------------------------------------------------------------------
   Change the text between the quotes "like this" or backticks `like this`,
   save, and refresh the browser.

   Rules so nothing breaks:
   - Keep the quote marks / backticks around text.
   - Keep the commas at the end of lines.
   - Inside `backtick` text you can use simple HTML:
       <p>paragraph</p> <b>bold</b> <ul><li>bullet</li></ul>
   - A link that opens an app on this "computer":
       <a data-open="photos">Photos</a>
       <a data-open="finder" data-arg="experience">Finder</a>
   ===================================================================== */

const SITE = {
  name: "Your Full Name",            // ✏️ full name
  short: "Your Name",                // ✏️ short name (lock screen, terminal)
  initial: "Y",                      // ✏️ letter used for the logo / avatar
  title: "Designer & Developer",     // ✏️ job title
  location: "Dhaka, Bangladesh",     // ✏️ city, country
  timezone: "Asia/Dhaka",            // ✏️ for the "local time" widget
  email: "hello@example.com",        // ✏️
  photo: "",                         // ✏️ e.g. "images/me.jpg" (leave "" to show the initial)
  resume: "",                        // ✏️ e.g. "Resume.pdf" (leave "" to show a generated resume)
  status: "Open to new projects",    // ✏️ short status line

  /* ---------------- LINKS (Safari favourites, Terminal, widgets) ----------------
     LinkedIn and Facebook are also pinned in the dock and open these addresses. */
  links: [
    { name: "LinkedIn",  url: "https://www.linkedin.com/" },
    { name: "Facebook",  url: "https://www.facebook.com/" },
    { name: "GitHub",    url: "https://github.com/" },
    { name: "Instagram", url: "https://www.instagram.com/" },
    { name: "Dribbble",  url: "https://dribbble.com/" },
    { name: "X",         url: "https://x.com/" },
  ],

  /* ---------------- SPOTIFY APP ----------------
     Open any Spotify playlist/album/artist, click Share → "Embed", and paste the
     address that starts with https://open.spotify.com/embed/ here. */
  spotify: "https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M",

  /* ---------------- VIDEOS APP ----------------
     Your featured YouTube videos. id is the part after "watch?v=" in the link. */
  videos: [
    // { title: "My conference talk", id: "VIDEO_ID_HERE" },
  ],

  /* ---------------- SEARCH APP ---------------- */
  searchEngine: "google",            // google | duckduckgo | bing

  /* ---------------- NOTES APP (your "About" pages) ---------------- */
  notes: [
    {
      title: "👋 Hi, I'm Your Name",
      date: "Pinned",
      pinned: true,
      html: `
        <h1>Hi, I'm Your Name 👋</h1>
        <p>I'm a <b>designer and developer</b> who builds clean, fast and friendly products for the web.</p>
        <p>I've spent the last <b>5 years</b> helping startups and agencies ship websites, apps and brands that people enjoy using.</p>
        <h2>Explore this computer</h2>
        <ul>
          <li><a data-open="photos">Photos</a>: my projects and case studies</li>
          <li><a data-open="finder" data-arg="experience">Finder</a>: my experience, role by role</li>
          <li><a data-open="messages">Messages</a>: ask me anything</li>
          <li><a data-open="preview">Preview</a>: read or download my resume</li>
          <li class="desk-only"><a data-open="terminal">Terminal</a>: for the curious (type <code>help</code>)</li>
          <li><a data-open="snake">Snake</a>: take a break</li>
        </ul>`,
    },
    {
      title: "🧰 Skills",
      date: "Updated 2026",
      pinned: true,
      html: `
        <h1>Skills 🧰</h1>
        <h2>Design</h2>
        <ul>
          <li>Product & UI/UX design</li>
          <li>Design systems and component libraries</li>
          <li>Brand identity and visual direction</li>
        </ul>
        <h2>Development</h2>
        <ul>
          <li>HTML, CSS, JavaScript, TypeScript</li>
          <li>React, Next.js, Node.js</li>
          <li>Performance, accessibility and SEO</li>
        </ul>
        <h2>Tools</h2>
        <ul><li>Figma, VS Code, Git, Notion</li></ul>
        <h2>Languages</h2>
        <ul><li>English (fluent), Bengali (native)</li></ul>`,
    },
    {
      title: "🎯 What I'm looking for",
      date: "2026",
      html: `
        <h1>What I'm looking for 🎯</h1>
        <p>Freelance projects and full-time roles where design and engineering sit at the same table.</p>
        <ul>
          <li>Product teams building something people use every day</li>
          <li>Agencies that care about craft</li>
          <li>Remote or hybrid</li>
        </ul>
        <p>Say hi in <a data-open="messages">Messages</a> or email me.</p>`,
    },
    {
      title: "📚 Education",
      date: "2016 to 2020",
      html: `
        <h1>Education 📚</h1>
        <p><b>BSc in Computer Science</b><br>Your University, 2016 to 2020</p>
        <h2>Certificates</h2>
        <ul>
          <li>Google UX Design Certificate</li>
          <li>Meta Front-End Developer Certificate</li>
        </ul>`,
    },
  ],

  /* ---------------- FINDER → Experience ---------------- */
  experience: [
    {
      role: "Senior Product Designer",
      company: "Company One",
      period: "2024 to Present",
      location: "Remote",
      bullets: [
        "Led design for the core web app used by 200k+ people a month.",
        "Built and maintained the company design system.",
        "Worked with engineering to cut page load time by 40%.",
      ],
    },
    {
      role: "Front-End Developer",
      company: "Company Two",
      period: "2021 to 2024",
      location: "Dhaka",
      bullets: [
        "Shipped 30+ marketing sites and landing pages.",
        "Introduced component-driven development with React.",
        "Mentored 4 junior developers.",
      ],
    },
    {
      role: "Junior Web Designer",
      company: "Company Three",
      period: "2020 to 2021",
      location: "Dhaka",
      bullets: [
        "Designed websites for small businesses and NGOs.",
        "Produced social media and brand assets.",
      ],
    },
  ],

  /* ---------------- PHOTOS → Projects ----------------
     image: put a picture in images/ and write its path, or leave ""
            to show a colour cover.  cover: 0-7 picks the colour. */
  projects: [
    {
      title: "Fintech Dashboard",
      category: "Product Design",
      year: "2026",
      image: "",
      cover: 0,
      summary: "A banking dashboard redesign that halved support tickets.",
      html: `<p>Redesigned the account dashboard for a fintech startup. Research, wireframes, UI and handoff.</p>
             <ul><li>-50% support tickets in 3 months</li><li>+22% weekly active users</li></ul>`,
      link: "",
    },
    {
      title: "Travel Brand Website",
      category: "Web Development",
      year: "2025",
      image: "",
      cover: 1,
      summary: "A fast, image-heavy marketing site with a booking flow.",
      html: `<p>Designed and built a marketing site with Next.js. Lighthouse score 98.</p>`,
      link: "",
    },
    {
      title: "Coffee Shop Identity",
      category: "Branding",
      year: "2025",
      image: "",
      cover: 2,
      summary: "Logo, packaging and social kit for a local roastery.",
      html: `<p>Full identity: logo, colour, type, packaging and an Instagram template kit.</p>`,
      link: "",
    },
    {
      title: "Habit Tracker App",
      category: "Product Design",
      year: "2024",
      image: "",
      cover: 3,
      summary: "A calm mobile app for building small daily habits.",
      html: `<p>Concept to prototype for iOS and Android, tested with 12 users.</p>`,
      link: "",
    },
    {
      title: "Design System",
      category: "Web Development",
      year: "2024",
      image: "",
      cover: 4,
      summary: "60+ accessible components in Figma and React.",
      html: `<p>Tokens, components and docs shared by three product teams.</p>`,
      link: "",
    },
    {
      title: "NGO Campaign",
      category: "Branding",
      year: "2023",
      image: "",
      cover: 5,
      summary: "A fundraising campaign that beat its target by 35%.",
      html: `<p>Campaign visuals, landing page and social content.</p>`,
      link: "",
    },
  ],

  /* ---------------- MESSAGES → quick questions ---------------- */
  faq: [
    { q: "What do you do?", a: "I design and build websites and apps, from first sketch to launch." },
    { q: "Are you available?", a: "Yes! I'm open to freelance projects and full-time roles." },
    { q: "Where are you based?", a: "I'm based in Dhaka and work with clients worldwide." },
    { q: "How do I hire you?", a: "Send me an email with a few lines about your project. I reply within a day." },
  ],

  /* ---------------- TRASH (just for fun) ---------------- */
  trash: ["old-logo-final-FINAL-v7.png", "Comic Sans experiment.fig", "bugs.txt"],
};

export default SITE;
