// The assistant at the bottom left: Sijo's mascot head. It introduces him, answers questions, and does small jobs on the site.
// Everything runs in the visitor's browser: no server, no language model, nothing typed here is sent anywhere. Every answer is
// written below or read from content.js, so it can't make things up; when it has no answer it says so and offers an email.
// Patterns used: suggested prompts, stated limits, undo, draft-then-confirm (shapeof.ai; Microsoft HAX G1, G2, G8, G9, G10).
(() => {
  const S = window.SITE; if (!S) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, touch = matchMedia("(pointer: coarse)").matches;
  const count = (n) => { try { window.SJT && window.SJT.event("assistant-" + n); } catch (_) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const img = (cls, n) => { const i = el("img", cls); i.src = `assets/mascot/a-${n}.webp?v=258`; i.alt = ""; i.width = 384; i.height = 385; i.draggable = false; return i; };
  const face = () => { const f = el("span", "as-face"), eyes = el("span", "mc-eyes"); eyes.append(el("i"), el("i")); f.append(img("as-open", "awake"), eyes, img("as-shut", "closed")); return f; };

  /* ── what it knows ── */
  const mail = S.email, projects = S.projects.map((p) => p.title);
  const proj = {
    handovo: { slug: "handovo-v5", name: "Handovo", re: /hand ?ov[oe]r?|store manager|retail agent/,
      what: "Handovo is an AI teammate for a store. The manager says the goal once, the agent turns it into tasks on staff phones, follows up, and brings back only what a person must decide. In testing: 0 unsafe actions across 8,019 safety runs and 93 live AI cases. It's a working pilot build.",
      role: "Sijo did all of it on Handovo: strategy, UX and UI, how the AI behaves, the engineering and the testing.",
      why: "He saw the problem himself. As a visual merchandiser at Marks & Spencer and Vero Moda, he watched head-office plans get lost in one WhatsApp group.",
      learn: "In his words: the hard part wasn't the AI. It was deciding what it must never do.",
      how: "He used his own years on the floor, three people working in retail and a chat audit done with consent. Then he set four rules for the agent, built it, and tried to make it break them." },
    syntra: { slug: "syntra", name: "Syntra", re: /syntra|perfume|scent|kiosk|zara|\bvr\b/,
      what: "Syntra helps you find a ZARA perfume by feeling. Turn a knob and three sliders, step inside your scent in VR, and take home a ticket that comes alive in AR. 66 tickets were printed in one day at the exhibit. It was a two-week student project, not made with ZARA.",
      role: "Syntra was a team of three: Utsav Sharma, Sijo and Rajat Chaple. Sijo did the interaction and screens, the nine VR worlds, and the ticket with its AR.",
      why: "People walk into a store knowing a mood, but the shelf talks in names and notes. Syntra starts from the feeling instead.",
      learn: "Strangers reached for the knob without being asked. People walked past the AR ticket, though, so the team changed that during the exhibit.",
      how: "Store visits and talks with shoppers and staff came first, then an ESP32 kiosk, screens in JavaScript, and changes made while watching visitors use it." },
    altogether: { slug: "fairshare", name: "Altogether", re: /altogether|fair ?share|flat ?mates?|\balto\b|chores?|bills?/,
      what: "Altogether is an app for flatmates who share bills and chores, and hate asking each other for money. Everyone sees one amount at the end of the month, and Alto, the mascot, does the asking. It hasn't launched, and no real flat has tested it yet.",
      role: "Altogether is self-initiated, so Sijo did everything: survey, flows, interface, brand, prototype and the first build.",
      why: "In his own flat, one flatmate always paid first and never asked for the money back. He asked nine people about it: eight had avoided asking for money they were owed.",
      learn: "Only 2 of the 9 people he asked preferred a reminder from an app. He had guessed most would, and says so in the case study.",
      how: "A two-minute survey, then pen sketches starting from the end of the month, then every path that could go wrong." }
  };
  const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const ST = { proj: null, undo: null };
  const goCase = (k) => ({ label: `Open ${proj[k].name}`, run: () => openCase(k) });
  const A = {
    work: { label: "See his work", run: () => openApp("work") }, about: { label: "Open About", run: () => openApp("about") },
    resume: { label: "Open résumé", run: () => openApp("resume") }, contact: { label: "Open Contact", run: () => openApp("contact") },
    email: { label: "Write to Sijo", run: () => draft() }, copy: { label: "Copy his email", run: () => copyMail() },
    lab: { label: "Open AI Lab", run: () => openApp("lab") }, ask: (label, q) => ({ label, ask: q || label })
  };

  // each one: words that point to it, and the answer. The best match wins.
  const topics = [
    { re: /\b(who (is|are|'?s)|about|introduce|tell me about|background|summary)\b.*\b(sijo|him|he|his)\b|^(who|introduce|intro)\b|^about$|\bbio\b/, w: 3, say: () => [
      `${S.name} is a product, UI/UX and agentic AI designer from Kerala, now in Bangalore. He's doing an ${S.education.replace(" in ", " in ")}.`,
      "Before that he spent over two years as a visual merchandiser at Marks & Spencer and Vero Moda. That's where he learned how people really move, browse and decide."],
      act: () => [A.work, A.ask("What makes him different?"), A.ask("What is he looking for?")] },
    { re: /different|stand ?out|why (should|hire)|unique|strengths?|good at|best at|hire (him|sijo)/, w: 3, say: () => [
      "Three things you can check for yourself:",
      "He has worked the floor he designs for. Handovo comes from his own years in retail.\nHe builds what he designs: Handovo runs, Syntra stood in front of visitors, and he made this room.\nHe shows what went wrong. His case studies say what isn't tested yet."], act: () => [goCase("handovo"), A.work, A.email] },
    { re: /looking for|open to|available|availability|roles?\b|hiring|internship|full.?time|freelance|job\b|opportunit/, w: 2, say: () => [
      S.seeking, "His master's at NID is expected to finish in 2027. For dates, internships or freelance, it's best to ask him directly."], act: () => [A.email, A.resume] },
    { re: /experience|where (did|has|does) (he|sijo) work|worked|career|marks|m&s|vero|merchandis|previous|companies|employ/, w: 2.3, say: () => [
      S.experience.map((e) => `${e.role}, ${e.company} (${e.from} to ${e.to})`).join("\n"),
      "Both were on shop floors in Mumbai. Since 2025 he has been designing full time at NID."], act: () => [A.resume, goCase("handovo")] },
    { re: /stud(y|ied|ies|ying)|education|college|degree|nid\b|university|school|master|m\.?des/, w: 2, say: () => [S.studies.map((e) => `${e.degree}, ${e.school} (${e.from} to ${e.to})`).join("\n")], act: () => [A.resume] },
    { re: /skills?|tools?|software|figma|stack|programs?|know how/, w: 2, say: () => [
      `Design: ${list(S.skills[0].items).toLowerCase().replace("ux", "UX").replace("ui ", "UI ")}.`,
      `Tools: ${list(S.tools.map((t) => t.name))}.`, "He builds with AI coding agents, and is open about it."], act: () => [A.ask("How does he use AI?"), A.resume] },
    { re: /can (he|sijo) (code|build|develop|program)|cod(e|ing)\b|developer|front.?end/, w: 2.6, say: () => ["He builds working things with AI coding agents: the Handovo pilot, Syntra's screens and VR worlds, and this site. His résumé lists HTML, CSS, JavaScript, Next.js, PostgreSQL, Three.js and WebXR.", "He's a designer who builds, not a software engineer."], act: () => [goCase("handovo"), A.lab] },
    { re: /\bai\b|artificial|agentic|agents?\b|vibe|claude|chatgpt|llm/, w: 2, say: () => [
      "Two ways. He designs AI products: in Handovo he decided what the agent does alone, when it asks first, and what it may never do.",
      "And he works with AI. As he puts it, it's a tool, not a shortcut: every project still follows his own process."], act: () => [goCase("handovo"), A.lab] },
    { re: /process|approach|how does (he|sijo) (work|design)|method|think/, w: 2, say: () => [
      "He starts with real people. For Syntra that meant store visits. For Altogether, a survey of nine people. For Handovo, his own years on the floor.",
      "Then sketches, a working version, and an honest list of what broke. Pick a project and I'll show you his process in it."], act: () => ["handovo", "altogether", "syntra"].map((k) => A.ask(proj[k].name, `How did he make ${proj[k].name}?`)) },
    { re: /projects?|portfolio|\bwork\b|case stud|show me/, w: 1.4, say: () => [`There are ${projects.length} case studies here: ${list(projects)}.`, ...S.projects.map((p) => `${p.title}: ${p.result}.`).slice(0, 3)], act: () => ["handovo", "altogether", "syntra"].map(goCase) },
    { re: /which (one|project)|start with|recommend|best project|first/, w: 2.5, say: () => ["Start with Handovo if you're hiring for product or AI. Syntra if you like things you can touch. Altogether for the full story, from a survey to a first build."], act: () => ["handovo", "altogether", "syntra"].map(goCase) },
    { re: /contact|e-?mail|reach|get in touch|linked ?in|phone|call|number|message him|talk to (him|sijo)/, w: 2.4, say: () => [`Email is best: ${mail}. He's on LinkedIn too, and his phone number is on his résumé.`], act: () => [A.email, A.copy, { label: "LinkedIn", run: () => { count("linkedin"); window.open(S.links.linkedin, "_blank", "noopener"); } }] },
    { re: /resume|résumé|\bcv\b/, w: 3, say: () => ["It's one page. I can open it on the laptop, or you can download the PDF."], act: () => [A.resume, { label: "Download PDF", run: () => { const a = el("a"); a.href = S.resumeUrl; a.download = "Sijo_Joseph_Resume.pdf"; a.click(); count("resume"); return "The résumé is downloading."; } }] },
    { re: /where|location|based|live|city|relocat|remote|kerala|bangalore|bengaluru/, w: 1.8, say: () => ["He's from Kerala and lives in Bangalore, India. I don't know about relocating or remote work, so please ask him."], act: () => [A.email] },
    { re: /language|speak|malayalam|hindi/, w: 2, say: () => ["English, Hindi and Malayalam."] },
    { re: /what('s| is) (he|sijo) like|as a person|personality|hobb|free time|fun|outside work|music|playlist|football|games?\b|bike/, w: 1.7, say: () => ["Video games, football, long bike rides, and a playlist of phonk, Malayalam and Hindi songs. The football by the desk is for you."], act: () => [{ label: "Show me the football", run: () => room("ball") }, { label: "Play his music", run: () => room("music") }] },
    { re: /\bcat\b|shea/, w: 2.6, say: () => ["That's Shea, Sijo's cat. She's usually close by when he works. She likes being stroked."], act: () => [{ label: "Stroke Shea", run: () => room("cat") }] },
    { re: /poster|era\b/, w: 2.5, say: () => ["He designed it. It says “to begin an era”, a reminder that he's meant to make something that matters."] },
    { re: /(this|the) (site|website|room|desk|portfolio)|how (was|is|did).*(this|made|built)|three\.?js|3d/, w: 2.2, say: () => ["Sijo designed and built it with AI coding agents. It's his own room in Bangalore, modelled to scale in Blender and Three.js. Most things on the desk do something."], act: () => [{ label: "Step back and look", run: () => room("wide") }, { label: "Change the light", run: () => room("light") }] },
    { re: /are you (a |an )?(real|human|bot|robot|ai|sijo|person)|who are you|what are you|chat ?bot|how do you work|are you (an )?(ai|gpt|llm)/, w: 5, say: () => ["I'm Sijo's assistant, not Sijo, and I'm a small one. There's no AI model behind me: I match your question to answers written from his work. If I don't have one, I'll say so.", "Nothing you type here leaves your browser."] },
    { re: /what can you do|help|options|commands/, w: 3, say: () => ["I can tell you about Sijo, open his projects, compare a job description with his résumé, help you write to him, or play with the room."], act: () => [A.ask("Who is Sijo?"), { label: "Check a job description", run: () => jd() }, A.email, A.ask("What can I touch in the room?")] },
    { re: /touch|play with|in the room|things to do|secrets?|easter/, w: 2.6, say: () => ["Try Shea the cat, the soundbar, the window, the astronaut or the football. Or let me do it:"], act: () => [{ label: "Change the light", run: () => room("light") }, { label: "Play music", run: () => room("music") }, { label: "Stroke Shea", run: () => room("cat") }, { label: "Football", run: () => room("ball") }] },
    { re: /salary|ctc|pay\b|compensation|notice period|\bage\b|how old|married|girlfriend|religion|politic/, w: 6, say: () => ["That's not something I have. It's one for Sijo himself."], act: () => [A.email] },
    { re: /carekin|tidewell|medic/, w: 4, say: () => ["Carekin is on his résumé: a self-initiated Android app and WhatsApp flow that helps families share the care of an ageing parent. There's no case study for it here at the moment."], act: () => [A.resume] },
    { re: /ekmaati|ganesh|packaging|brand/, w: 2.4, say: () => ["Ekmaati is on his résumé: a name, identity and a temple-shaped box for the clay Ganesh idols of Pen, made at NID. There's no case study for it here at the moment."], act: () => [A.resume] },
    { re: /^(hi|hey|hello|hola|namaste|namaskaram|yo|good (morning|evening|afternoon))\b/, w: 1, say: () => ["Hello! What would you like to know?"], act: () => starters() },
    { re: /thank|thanks|great|cool|nice|awesome|love (it|this)/, w: 1, say: () => ["Glad to help. If you'd like to tell Sijo, I can start an email for you."], act: () => [A.email] },
    { re: /\bbye\b|goodbye|see you/, w: 2, say: () => ["Bye! I'll be down here if you need me."] }
  ];
  const starters = () => [A.ask("Who is Sijo?"), { label: "Show me around", run: () => tour(0) }, { label: "Check a job description", run: () => jd() }, A.email];

  /* ── small jobs ── */
  const deskReady = () => !!(window.Desk && window.Desk.assist && window.Desk.state && window.Desk.state().started);
  const osOpen = () => !!(window.OS && window.OS.isOpen());
  function openApp(k) { if (k === "lab") k = "ai"; count("open-" + k); setTimeout(() => { shut(); if (osOpen()) window.OS.go(k); else if (!deskReady()) window.OS.open(k); else window.Desk.assist.boot(k); }, 350); return null; }
  function openCase(k) {
    ST.proj = k; count("case-" + k); const p = S.projects.find((x) => x.case && x.case.slug === proj[k].slug); if (!p) return openApp("work");
    setTimeout(() => { shut(); if (osOpen()) window.OS.go("case:" + p.case.slug); else if (!deskReady()) window.OS.open("case:" + p.case.slug); else window.Desk.assist.boot("case:" + p.case.slug); }, 350); return null;
  }
  function room(what) {
    if (!deskReady()) return "The room isn't ready yet. Try again in a moment.";
    const D = window.Desk.assist, wait = osOpen() ? 2600 : 0; if (wait) window.OS.close(); count("room-" + what);
    if (what === "light" || what === "day" || what === "night") {
      const to = what === "light" ? !D.night() : what === "night"; if (to === D.night()) return to ? "It's already night in here." : "It's already morning in here.";
      setTimeout(() => D.setNight(to), wait); ST.undo = () => { D.setNight(!to); return "Back to how it was."; };
      return [to ? "Night it is. The lamp is on." : "Curtains open. Good morning.", [{ label: "Undo", run: () => { const u = ST.undo; ST.undo = null; return u ? u() : "Already undone."; } }]];
    }
    if (what === "wide") { setTimeout(() => D.wide(true), wait); return ["Here's the whole room. Drag to look around.", [{ label: "Back to the desk", run: () => { D.wide(false); return "Back at the desk."; } }]]; }
    if (what === "ball") { setTimeout(() => D.wide(true), wait); return ["It's on the floor by the desk. Tap it, and keep tapping to keep it up.", [{ label: "Back to the desk", run: () => { D.wide(false); return "Back at the desk."; } }]]; }
    if (what === "cat") { setTimeout(D.cat, wait); return "She liked that."; }
    if (what === "music") { setTimeout(D.music, wait); return ["That's the soundbar. It turns the music on and off.", [{ label: "Press it again", run: () => { D.music(); return "Done."; } }]]; }
  }
  function copyMail() {
    const ok = () => { count("copy-email"); say(["Copied: " + mail]); }, no = () => say(["Your browser wouldn't let me copy it. Here it is: " + mail]);
    try { navigator.clipboard.writeText(mail).then(ok, no); } catch (_) { no(); } return null;
  }
  function draft() {   // it only writes a draft: the visitor reads it, changes it and sends it from their own mail app
    say(["Here's a start. Change anything you like. It opens in your own mail app, and nothing is sent until you send it."], [], () => {
      const f = el("form", "as-draft"), s = el("input"), t = el("textarea"), b = el("button", "as-chip main", "Open in my mail app");
      s.value = ST.proj ? `About ${proj[ST.proj].name}` : "Hello from your portfolio"; s.setAttribute("aria-label", "Subject"); s.maxLength = 140;
      t.value = `Hi Sijo,\n\nI saw your portfolio${ST.proj ? ` and liked ${proj[ST.proj].name}` : ""}. I'd like to talk about \n\n`; t.rows = 6; t.setAttribute("aria-label", "Message"); b.type = "submit";
      f.append(s, t, b); f.addEventListener("submit", (e) => { e.preventDefault(); count("email"); location.href = `mailto:${mail}?subject=${encodeURIComponent(s.value)}&body=${encodeURIComponent(t.value)}`; say(["Your mail app should be opening. If it isn't, his address is " + mail + "."], [A.copy]); });
      return f;
    }); return null;
  }
  const SKILLS = [["User research", /user research|ux research|customer research|user interviews?/], ["Usability testing", /usability test|user testing/], ["Journey mapping", /journey map|customer journey/], ["Information architecture", /information architecture|user flows?/], ["Interaction design", /interaction design/], ["Wireframing and prototyping", /wirefram|prototyp/], ["UI and visual design", /visual design|\bui\b|user interface/], ["Design systems", /design systems?|component librar/], ["Accessibility", /accessib|wcag/], ["Product strategy", /product strategy|product thinking/], ["Service design", /service design/], ["AI product design", /\bai\b|\bllms?\b|agentic|machine learning|conversational/], ["Figma", /figma/], ["Adobe tools", /photoshop|illustrator|adobe/], ["Framer", /framer/], ["Blender and 3D", /blender|\b3d\b/], ["HTML, CSS and JavaScript", /html|css|javascript|front.?end/], ["Next.js", /next\.?js/], ["Retail", /retail|e-?commerce|store/], ["Brand identity", /brand(ing)? (identity|design)|visual identity/]];
  const OTHER = [["Motion design", /motion (design|graphics)|after effects/], ["React Native", /react native/], ["Swift or Kotlin", /\bswift\b|kotlin/], ["Data analytics tools", /mixpanel|amplitude|google analytics|\bsql\b/], ["A/B testing", /a\/b test/], ["Team management", /manage a team|people manag|direct reports/], ["Sketch or Adobe XD", /adobe xd|\bsketch app|sketch,/], ["Fintech", /fintech|banking/], ["Healthcare", /healthcare/], ["B2B SaaS", /b2b|saas/]];
  let wantJD = false;
  function jd() { wantJD = true; say(["Paste the job description below. I'll compare it with what's on Sijo's résumé and tell you what's missing too. It stays in your browser."]); setTimeout(() => input.focus(), 60); return null; }
  function match(q) {
    wantJD = false; count("job-check"); const t = q.toLowerCase(), have = SKILLS.filter(([, r]) => r.test(t)).map(([n]) => n), miss = OTHER.filter(([, r]) => r.test(t)).map(([n]) => n), yrs = [...t.matchAll(/(\d+)\s*(?:\+|(?:-|–|to)\s*\d+)?\s*(?:years|yrs)/g)].map((m) => +m[1]).filter((n) => n < 30);
    if (!have.length && !miss.length) return say(["I couldn't find skills I recognise in that. Is it the full job description?"], [{ label: "Try again", run: () => jd() }, A.email]);
    const out = []; if (have.length) out.push(`On his résumé: ${list(have)}.`); if (miss.length) out.push(`Asked for, but not on his résumé: ${list(miss)}.`);
    if (yrs.length) out.push(`It mentions ${Math.max(...yrs)} years. Sijo has just over two years of work in retail, and has been designing at NID since 2025.`);
    out.push("I only matched words, so please don't let me decide. His work will tell you more."); say(out, [/\bai\b|agent|b2b|saas|retail/.test(t) ? goCase("handovo") : A.work, A.resume, A.email]);
  }
  const TOUR = [
    [["Happy to. This is Sijo's real room in Bangalore. The laptop holds his work, and most things on the desk do something."]],
    [["He came to design from the shop floor: over two years at Marks & Spencer and Vero Moda. Now he's at NID, designing products, and the AI inside them."]],
    [["If you have five minutes, read Handovo. It's an AI agent that runs a store's day, and most of the design is about when it must stop and ask."], () => [goCase("handovo")]],
    [["That's the short version. Where next?"], () => [A.work, A.resume, A.email]]
  ];
  function tour(i) { if (!i) count("tour"); const [text, act] = TOUR[i]; if (i === 0 && deskReady() && !osOpen()) window.Desk.assist.wide(true); if (i === 1 && deskReady() && !osOpen()) window.Desk.assist.wide(false); say(text, [...(act ? act() : []), ...(i < TOUR.length - 1 ? [{ label: "Next", run: () => tour(i + 1) }] : [])]); return null; }

  function answer(q) {
    const t = q.toLowerCase().replace(/[’']/g, "'").trim();
    if (wantJD && /^(cancel|no|stop|never ?mind)/.test(t)) { wantJD = false; return say(["No problem."], starters()); }
    if (t.length > 240 || (wantJD && t.length > 60)) return match(q); wantJD = false;
    if (/^undo\b/.test(t)) { const u = ST.undo; ST.undo = null; return say([u ? u() : "There's nothing to undo."]); }
    if (/(turn|switch|make|open|close|let|set|change|lights?)\b.*(light|night|dark|day|morning|curtain|lamp)/.test(t)) return act(() => room(/night|dark|close|off/.test(t) ? "night" : /day|morning|open|\bon\b/.test(t) ? "day" : "light"));
    if (/(play|start|put on|stop|pause)\b.*(music|song|sound)/.test(t)) return act(() => room("music"));
    if (/(pet|stroke|pat)\b.*(cat|shea|her)/.test(t)) return act(() => room("cat"));
    if (/(step|zoom|go) (back|out)|whole room|full room/.test(t)) return act(() => room("wide"));
    if (/tour|show me around|walk me/.test(t)) return tour(0);
    if (/(check|match|compare|paste|fit).*(job|jd|role|description)|^jd$/.test(t)) return jd();
    if (/(write|send|draft|compose).*(mail|message|him|sijo)/.test(t)) return draft();
    if (/copy.*mail/.test(t)) return copyMail();
    const open = /\b(open|show|go to|take me|see|read|view)\b/.test(t);
    let k = Object.keys(proj).find((n) => proj[n].re.test(t));
    if (!k && ST.proj && (/\b(it|its|that|this one|the project|there)\b/.test(t) || /^what (was his (part|role)|did he (learn|do))/.test(t)) && !/sijo|website|site|room/.test(t)) k = ST.proj;
    if (open && !k) { const app = [["resume", /resume|résumé|\bcv\b/], ["contact", /contact/], ["about", /about/], ["lab", /\blab\b/], ["work", /work|projects|portfolio|case stud/]].find(([, r]) => r.test(t)); if (app) { say(["Opening it on the laptop."]); return openApp(app[0]); } }
    if (k) {
      const p = proj[k]; ST.proj = k; if (/\b(open|go to|take me|read)\b/.test(t)) { say([`Opening ${p.name}.`]); return openCase(k); }
      const part = /\brole\b|\bdid (he|sijo) do|team|alone|contribut|\bwho\b.*(work|made|did|built)/.test(t) ? "role" : /\bwhy\b|problem|idea|inspir/.test(t) ? "why" : /learn|wrong|fail|mistake|surpris|hard/.test(t) ? "learn" : /\bhow\b|process|research|made|built/.test(t) ? "how" : "what";
      count("ask-" + k); const more = { role: "What was his part?", why: "Why did he make it?", how: "How did he make it?", learn: "What did he learn?" }; delete more[part];
      return say([p[part]], [goCase(k), ...Object.values(more).slice(0, 2).map((m) => A.ask(m))]);
    }
    if (/\b(does|can|has|is|did) (he|sijo)\b.*\b(know|use|used|do|good|experience|worked with|familiar)\b/.test(t) && !/\bai\b/.test(t)) {   // "does he know X?": checked against his résumé
      const yes = SKILLS.find(([, r]) => r.test(t)), no = OTHER.find(([, r]) => r.test(t));
      if (yes) return say([`Yes, ${yes[0]} ${/ and |,|tools/.test(yes[0]) ? "are" : "is"} on his résumé.`], [A.work, A.resume]);
      if (no) return say([`${no[0]} isn't on his résumé. That doesn't mean he can't, so it's worth asking him.`], [A.email, A.ask("What tools does he use?")]);
    }
    let best = null, top = 0; for (const x of topics) if (x.re.test(t) && x.w > top) { best = x; top = x.w; }
    if (best) { count("answered"); return say(best.say(), best.act ? best.act() : []); }
    count("no-answer"); say(["I don't have an answer for that, and I'd rather not guess. Sijo can answer it himself."], [A.email, A.ask("What can you do?")]);
  }

  /* ── the panel ── */
  const root = el("div", "assist"); root.hidden = true; root.id = "assist";
  const btn = el("button", "as-btn"); btn.type = "button"; btn.setAttribute("aria-label", "Ask Sijo's assistant"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "asPanel"); btn.append(face());
  const hello = el("button", "as-hello"); hello.type = "button"; hello.hidden = true; hello.append(el("b", "", "Hi, I'm Sijo's assistant."), el("span", "", "Ask me about him, or let me show you around."));
  const panel = el("section", "as-panel"); panel.id = "asPanel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Sijo's assistant");
  const head = el("header", "as-head"), who = el("div"), x = el("button", "as-x"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.append(el("i"), el("i")); who.append(el("b", "", "Sijo's assistant"), el("small", "", "Not Sijo, but I know his work")); head.append(face(), who, x);
  const log = el("div", "as-log"); log.setAttribute("role", "log"); log.setAttribute("aria-live", "polite"); log.tabIndex = 0; log.setAttribute("aria-label", "Conversation");
  const form = el("form", "as-form"), input = el("textarea"), send = el("button", "as-send"); input.rows = 1; input.placeholder = "Ask about Sijo"; input.setAttribute("aria-label", "Ask about Sijo"); input.maxLength = 12000; send.type = "submit"; send.setAttribute("aria-label", "Send"); send.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  form.append(input, send); panel.append(head, log, form); root.append(panel, hello, btn); document.body.append(root);

  const down = () => { log.scrollTop = log.scrollHeight; };
  function say(lines, acts = [], extra) {
    log.querySelectorAll(".as-acts").forEach((a) => a.remove());   // only the newest answer offers buttons
    const m = el("div", "as-msg"); lines.filter(Boolean).forEach((l) => m.append(el("p", "", l))); if (extra) m.append(extra()); log.append(m);
    if (acts.length) { const r = el("div", "as-acts"); acts.slice(0, 4).forEach((a) => { const b = el("button", "as-chip", a.label); b.type = "button"; b.addEventListener("click", () => { if (a.ask) return ask(a.ask); mine(a.label); act(a.run); }); r.append(b); }); log.append(r); }
    const first = m; requestAnimationFrame(() => { down(); if (first.offsetHeight > log.clientHeight) log.scrollTop = first.offsetTop - 12; });
  }
  function act(run) { const r = run(); if (typeof r === "string") say([r]); else if (Array.isArray(r)) say([r[0]], r[1]); }
  function mine(t) { log.append(el("p", "as-me", t.length > 220 ? t.slice(0, 200).trim() + "…" : t)); down(); }
  function ask(q) { q = q.trim(); if (!q) return; mine(q); setTimeout(() => answer(q), calm ? 0 : 260); }
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value; input.value = ""; fit(); ask(q); });
  const fit = () => { input.style.height = "auto"; input.style.height = Math.min(120, input.scrollHeight) + "px"; };
  input.addEventListener("input", fit);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { shut(); btn.focus(); } e.stopPropagation(); });   // typing here must not steer the room or the Mac
  function openPanel() {
    hello.hidden = true; panel.hidden = false; root.classList.add("on"); btn.setAttribute("aria-expanded", "true"); btn.setAttribute("aria-label", "Close the assistant");
    if (!log.childElementCount) { count("open"); say(["Hi, I'm Sijo's assistant. He's a product, UI/UX and agentic AI designer in Bangalore.", "Ask me anything about him or his work, or pick one of these."], starters()); }
    if (!touch) input.focus(); else down();
  }
  function shut() { panel.hidden = true; root.classList.remove("on"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-label", "Ask Sijo's assistant"); }
  btn.addEventListener("click", () => panel.hidden ? openPanel() : shut()); hello.addEventListener("click", openPanel); x.addEventListener("click", () => { shut(); btn.focus(); });

  // arrival: the head from the loading page shrinks into its corner and says hello once
  const loader = document.getElementById("loader"); let here = false;
  // v254: the head is laid out (invisible) once the page has loaded, so its pupils are already there when it takes over
  const ready = () => { if (!here) { root.classList.add("as-wait"); root.hidden = false; } };
  if (document.readyState === "complete") ready(); else addEventListener("load", ready, { once: true });
  function arrive() {
    if (here) return; here = true; root.hidden = false; root.classList.remove("as-wait");
    const big = document.getElementById("mascot"), a = big && big.getBoundingClientRect(), b = btn.getBoundingClientRect();
    if (!calm && a && a.width > 40 && btn.animate) {
      // the same face: his gaze carries over and the pencil fades out instead of vanishing
      const f = btn.querySelector(".as-face"), was = big.querySelector(".mc-awake"), cs = getComputedStyle(big);
      for (const v of ["--ex", "--ey"]) f.style.setProperty(v, cs.getPropertyValue(v) || 0);
      if (was && was.complete) { const p = was.cloneNode(); p.className = ""; p.removeAttribute("fetchpriority"); f.querySelector(".as-open").after(p); p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 60, fill: "both", easing: "ease-in-out" }).finished.then(() => p.remove(), () => p.remove()); }
      big.style.visibility = "hidden";
    }
    if (!calm && a && a.width > 40 && btn.animate) btn.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`, offset: 0 }, { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2 - 14}px) scale(${a.width / b.width * 1.03})`, offset: 0.24, easing: "cubic-bezier(.5, 0, .2, 1)" }, { transform: "none", offset: 1 }], { duration: 1300, easing: "ease-out" }), root.classList.add("fly"), setTimeout(() => root.classList.remove("fly"), 1300);
    setTimeout(() => { if (panel.hidden && !osOpen()) { hello.hidden = false; setTimeout(() => (hello.hidden = true), 9000); } }, 16000);   // v258: the laptop gets the first word; he speaks up if you are still looking around
  }
  if (loader) { const see = () => { if (loader.classList.contains("done")) { mo.disconnect(); arrive(); } }, mo = new MutationObserver(see); mo.observe(loader, { attributes: true, attributeFilter: ["class"] }); see(); } else arrive();

  // his eyes follow the pointer, and he blinks
  if (!calm) {
    const faces = root.querySelectorAll(".as-face"); let raf = 0, px = 0, py = 0;
    if (!touch) addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!here) return; faces.forEach((f) => { const r = f.getBoundingClientRect(); if (!r.width) return; const dx = px - r.left - r.width / 2, dy = py - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); f.style.setProperty("--ex", (dx / d * k).toFixed(2)); f.style.setProperty("--ey", (dy / d * k).toFixed(2)); }); }); }, { passive: true });
    const blink = () => { root.classList.add("blink"); setTimeout(() => root.classList.remove("blink"), 130); setTimeout(blink, 2600 + Math.random() * 3600); }; setTimeout(blink, 3000);
  }
  window.Assistant = { open: openPanel, close: shut, ask: (q) => { openPanel(); ask(q); } };
})();
