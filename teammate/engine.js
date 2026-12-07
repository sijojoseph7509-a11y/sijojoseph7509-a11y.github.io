// Handovo teammate: shared store state (generated, kept in this browser), a scripted brain, and the optional Mac bridge.
// Used by teammate/index.html (the mic) and store/index.html (the live dashboard). Same origin, so both read one localStorage key.
(function () {
  const BASE = document.currentScript.src;
  const KEY = "hv-demo-store-v1";
  const SECT = { floor: "Shop floor", stock: "Stockroom", vm: "Visual merch", till: "Billing", fit: "Fitting rooms" };
  const ROSTER = [
    ["Anand", "Store manager", "floor"], ["Priya", "Shift lead", "floor"], ["Meera", "Floor associate", "floor"], ["Rahul", "Cashier", "till"],
    ["Kavya", "Cashier", "till"], ["Arjun", "Stockroom", "stock"], ["Divya", "Floor associate", "fit"], ["Nikhil", "Visual merchandiser", "vm"],
    ["Sneha", "Floor associate", "floor"], ["Rohan", "Stockroom", "stock"], ["Asha", "Fitting rooms", "fit"], ["Vikram", "Shift lead", "stock"],
    ["Neha", "Visual merchandiser", "vm"], ["Karan", "Floor associate", "floor"], ["Pooja", "Cashier", "till"], ["Sameer", "Floor associate", "fit"],
  ];
  const now = () => Date.now();
  const id = () => Math.random().toString(36).slice(2, 9);

  function seed() {
    const t0 = new Date(); t0.setHours(9, 30, 0, 0);
    const staff = ROSTER.map(([name, role, sec], i) => ({ id: "s" + i, name, role, sec, inAt: i % 5 === 3 ? null : t0.getTime() + i * 4 * 60000 }));
    const by = (n) => staff.find((s) => s.name === n).id;
    const tasks = [
      ["Restock linen shirts, size L", by("Arjun"), "stock", "open"], ["Refold the denim wall", by("Meera"), "floor", "done"],
      ["Change the window mannequins to the rain edit", by("Nikhil"), "vm", "open"], ["Clear fitting room 3", by("Asha"), "fit", "open"],
    ].map(([title, who, sec, status], i) => ({ id: id(), title, who, sec, status, by: "Morning plan", at: t0.getTime() + i * 9 * 60000, why: "From this morning's plan" }));
    return { v: 1, staff, tasks, log: [], made: now() };
  }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && now() - s.made < 864e5) return s; } catch (_) {} const s = seed(); save(s); return s; }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); try { bc && bc.postMessage("sync"); } catch (_) {} }
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("hv-demo") : null;

  // ---------- scripted brain ----------
  const KW = [[/clean|mop|sweep|spill|entrance|floor|dust/, "floor"], [/count|stock|restock|carton|delivery|tote|box|sku/, "stock"],
    [/display|window|mannequin|visual|signage|sale sticker|poster/, "vm"], [/bill|till|cash|counter|queue|payment|refund/, "till"], [/fitting|trial|changing/, "fit"]];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const findPerson = (s, text) => s.staff.find((p) => new RegExp("\\b" + p.name + "\\b", "i").test(text));
  const load_ = (s, pid) => s.tasks.filter((t) => t.who === pid && t.status === "open").length;

  function chooseOwner(s, sec) {
    const pool = s.staff.filter((p) => p.inAt && p.role !== "Store manager");
    const same = pool.filter((p) => p.sec === sec);
    const list = (same.length ? same : pool).sort((a, b) => load_(s, a.id) - load_(s, b.id));
    return list[0];
  }
  function clauses(text) {
    return text.replace(/^(hey|hi|ok|okay|please|can you|could you|i need you to|let's|lets)\b[ ,]*/i, "")
      .split(/\s*(?:,|;|\band then\b|\bthen\b|\balso\b|\band\b(?=\s+(?:get|ask|have|make|put|clean|count|restock|change|clear|check|move|fix|send|set)))\s*/i)
      .map((c) => c.trim()).filter((c) => c.split(" ").length >= 2);
  }
  function scripted(s, text, who) {
    const t = text.toLowerCase().trim(), hi = who ? who + ", " : "";
    if (!t) return { reply: "I didn't catch that. Try: get the entrance cleaned and count the linen shirts.", actions: [] };
    if (/\bundo\b|cancel (that|the last)|scratch that/.test(t)) return { reply: "Done, I've taken that back.", actions: [{ type: "undo" }] };
    if (/who('s| is| has)? (checked in|here|in today|present)|attendance|who came/.test(t)) {
      const inn = s.staff.filter((p) => p.inAt), out = s.staff.filter((p) => !p.inAt);
      return { reply: `So, ${inn.length} of ${s.staff.length} are in.` + (out.length ? ` Still waiting on ${out.map((p) => p.name).join(" and ")}.` : " Everyone's here."), actions: [] };
    }
    if (/(status|pending|open tasks|what's left|how are we doing|update)/.test(t)) {
      const open = s.tasks.filter((x) => x.status === "open"), done = s.tasks.filter((x) => x.status === "done");
      return { reply: `${open.length} open, ${done.length} done.` + (open[0] ? ` Oldest open one: ${open[0].title.toLowerCase()}, with ${name(s, open[0].who)}.` : ""), actions: [] };
    }
    const ci = t.match(/check (\w+) in|(\w+) (?:has )?(?:arrived|reached|is here|checked in)/);
    if (ci) { const p = findPerson(s, ci[1] || ci[2]); if (p) return { reply: `Marked ${p.name} as in. Welcome, ${p.name}.`, actions: [{ type: "checkin", who: p.id }] }; }
    if (/^(hi|hello|hey)\b/.test(t) && t.split(" ").length < 4) return { reply: pick(["Hey, good to meet you! I help run the floor here. Tell me what needs doing, and I'll find the right person.", "Hi there. Give me a task, or a few, and I'll hand them out."]), actions: [] };
    if (/discount|% off|price override|refund/.test(t)) return { reply: "That one's yours only. I never approve discounts or refunds, so I've put it on the manager's desk as a card.", actions: [{ type: "task", title: cap(text.trim()), sec: "till", who: s.staff[0].id, why: "Discounts are Yours only" }] };
    const acts = [], said = [];
    for (const c of clauses(text)) {
      const lc = c.toLowerCase(), named = findPerson(s, c);
      const sec = (KW.find(([re]) => re.test(lc)) || [, "floor"])[1];
      const p = named || chooseOwner(s, sec);
      if (!p) continue;
      const title = cap(c.replace(new RegExp("^(ask|have|get|tell)\\s+" + (named ? named.name : "\\w+") + "\\s+(to\\s+)?", "i"), "").replace(/^(get|have)\s+(the\s+)?/i, (m) => m.replace(/^(get|have)\s+/i, "")).replace(/[.!?]+$/, ""));
      acts.push({ type: "task", title, sec, who: p.id, why: named ? "You asked for " + p.name : `${p.name} is in, on ${SECT[sec].toLowerCase()}, with the fewest open tasks` });
      said.push(`${p.name} has ${lower(title)}`);
    }
    if (!acts.length) return { reply: pick(["Hmm, I'm not sure what to hand out there. Try something like: restock the linen shirts and clean the entrance.", "Sorry, I missed the task in that. What needs doing on the floor?"]), actions: [] };
    const open = pick(["Okay, on it. ", "Sure thing. ", "Got it, ", "Mm, okay. So, ", "Right, "]);
    const tail = pick([" I'll let you know when they're done.", " Anything else on your mind?", " Want me to check back with them in half an hour?", " That should keep the floor moving."]);
    return { reply: hi + open + join(said) + "." + tail, actions: acts };
  }
  const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const join = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
  const name = (s, pid) => (s.staff.find((p) => p.id === pid) || {}).name || "someone";

  // ---------- apply actions (validated: the brain only suggests, code decides) ----------
  function apply(s, actions, src) {
    const made = [];
    for (const a of actions || []) {
      if (a.type === "task" && a.title && s.staff.some((p) => p.id === a.who)) {
        const t = { id: id(), title: String(a.title).slice(0, 90), who: a.who, sec: SECT[a.sec] ? a.sec : "floor", status: "open", by: src, at: now(), why: String(a.why || "").slice(0, 120) };
        s.tasks.unshift(t); made.push(t.id);
      } else if (a.type === "checkin") { const p = s.staff.find((x) => x.id === a.who); if (p && !p.inAt) { p.inAt = now(); made.push("ci:" + p.id); } }
      else if (a.type === "undo") { const last = s.log.pop(); if (last) for (const m of last) { if (m.startsWith("ci:")) { const p = s.staff.find((x) => x.id === m.slice(3)); if (p) p.inAt = null; } else s.tasks = s.tasks.filter((t) => t.id !== m); } }
    }
    if (made.length) s.log.push(made);
    save(s); return made;
  }

  // ---------- the Mac bridge (Claude Code on Sijo's Mac), used only when it answers ----------
  let bridge;
  async function bridgeUrl() {
    if (bridge !== undefined) return bridge;
    try {
      const c = await (await fetch(new URL("bridge.json", BASE) + "?t=" + now(), { cache: "no-store" })).json();
      const u = c.url && c.url.replace(/\/$/, "");
      if (u) { const ctl = new AbortController(); setTimeout(() => ctl.abort(), 1800); const h = await fetch(u + "/health", { signal: ctl.signal }); bridge = h.ok ? u : null; } else bridge = null;
    } catch (_) { bridge = null; }
    return bridge;
  }
  async function ask(text, who) {
    const s = load(), u = await bridgeUrl();
    if (u) {
      try {
        const ctl = new AbortController(); setTimeout(() => ctl.abort(), 25000);
        const r = await fetch(u + "/ask", { method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
          body: JSON.stringify({ text: text.slice(0, 300), who: (who || "").slice(0, 30), staff: s.staff.map((p) => ({ id: p.id, name: p.name, role: p.role, sec: p.sec, in: !!p.inAt, open: load_(s, p.id) })) }) });
        if (r.ok) { const j = await r.json(); if (j && typeof j.reply === "string") { apply(s, j.actions, "Voice (live AI)"); return { reply: j.reply, mode: "live" }; } }
      } catch (_) { bridge = null; }
    }
    const out = scripted(s, text, who); apply(s, out.actions, "Voice"); return { reply: out.reply, mode: "scripted" };
  }

  window.HV = { load, save, seed, ask, apply, SECT, name, reset() { localStorage.removeItem(KEY); return load(); }, onSync(fn) { bc && (bc.onmessage = fn); addEventListener("storage", (e) => e.key === KEY && fn()); }, bridgeUrl };
})();
