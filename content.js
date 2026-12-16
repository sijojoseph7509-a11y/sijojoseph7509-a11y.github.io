// ─────────────────────────────────────────────────────────────
//  EDIT YOUR CONTENT HERE — the 3D desk and the computer's
//  desktop both read from this file.
//  Lines marked  ✏️  are placeholders waiting for your real info.
// ─────────────────────────────────────────────────────────────
window.SITE = {
  name: "Sijo Joseph",
  first: "SIJO",
  title: "Product, UX & AI Designer",
  focus: "Product, UX & AI designer",             // the role he is going for: said first, everywhere
  also: "Vibe coder",                             // second line of the role: he designs and builds with AI coding agents
  roleLines: ["Product & UX designer", "AI designer & vibe coder"],   // v148: the About "Role" tile, balanced over two lines
  education: "M.Des in Design for Retail Experience, NID Bengaluru",
  seeking: "Open to product, UX and AI design roles.",
  tagline: "Real people, real stakes, a process I don't skip. That's how a messy problem becomes a design that feels obvious.",   // v165: Sijo's pick (About lead)
  roles: ["Product Designer", "UX Designer", "AI Designer", "Vibe Coder", "Brand Strategist"],
  location: "Bangalore, India",
  email: "sijojoseph7509@gmail.com",
  analytics: "1bd5e5d0-dafc-4bae-8a4c-c4046bd56e07",   // Umami Cloud website ID (cloud.umami.is); empty = no counting. See track.js
  resumeUrl: "assets/Sijo_Joseph_Resume.pdf",     // v151: the one-page resume (a copy of the PDF in ~/Downloads); replace the file to update it
  links: {
    mail: "mailto:sijojoseph7509@gmail.com",
    linkedin: "https://www.linkedin.com/in/sijodesign",
    behance: "",                                 // ✏️ your Behance profile URL; the dock icon and Contact tile stay hidden while empty (v154)
    github: "https://github.com/sijojoseph7509-a11y"
  },

  about: [   // Sijo's own answers (interview, Oct 2026)
    "I'm Sijo, a multidisciplinary designer from Kerala, now based in Bangalore.",
    "I knew in my teens that I wanted a creative career, and design is where it led me. Along the way I've learned to use AI as a tool, not a shortcut: it makes my work faster and more efficient, while every project still follows my process, from research and framing to prototyping and testing.",
    "The poster on my wall says \"to begin an era\". It's my reminder that I'm meant to make something that matters, something that starts a new chapter.",
    "Away from the desk it's video games, football and long bike rides, with a playlist of phonk, Malayalam and Hindi songs. Shea, my cat, is usually close by."
  ],

  // Featured work (v241: Syntra, Handovo, Fairshare; Carekin and Ekmaati taken off the list, their files stay in work/) (v154: Handovo first, the strongest proof for product and AI roles) — case studies exported from Figma (Syntra Documentation, Carekin Final, ekmaati final; Handovo rendered from tools/handovo/case.html).
  // `case.sections` are images in work/<slug>/; `color` tints the card while the cover loads.
  projects: [
    { title: "Syntra", tag: "Interaction Design · Phygital Retail", color: "#F3E7D8", status: "Retail Tech, NID", url: "#",
      result: "66 tickets printed for visitors in one day at our exhibit",
      summary: "Step inside a perfume in VR, then take it home on a ticket that comes alive in AR. An interactive perfume finder for ZARA you play with a knob and three sliders.",
      case: { slug: "syntra", reel: 20, reelBg: "#F5E8D6", glance: ["glance.webp", 772, "At a glance: what we built (a working kiosk with a knob and three sliders on an ESP32, nine 360-degree worlds on a Meta Quest 3, thermal tickets that come alive in AR), what happened when people used it (66 tickets printed at our exhibit on 30 September 2026) and the three things we changed after watching visitors. Team of three; my part was the interaction and screens, the nine VR worlds, and the ticket and its AR."], cover: "fx/card.webp", coverSlide: ["fx/cover-slide.webp", 900], fx: "syntra-fx.js", stills: [1, 2, 8, 9, 10, 11, 15], sections: [
          // 2× exports of Figma "Syntra · Documentation" (RFow6mVvYRDVcu5NrMgO7D, page 223:2) with the moving parts left out; syntra-fx.js adds them back
        ["01.webp", 1440, "Syntra. An interactive perfume finder. Know the feeling, not the name? Let's find your perfume. Retail Tech module, NID, 2 weeks."],
        ["k-hook.webp", 1353, "The hook: find a perfume by feeling, then step inside it and take it home. VR on a Meta Quest 3 with nine 360-degree worlds, from a starry lake to snowy Alps; a printed thermal ticket with your scent's drawing that comes alive in AR when you scan it at home. 66 tickets printed at our exhibit in one day."],
        ["02.webp", 1126, "Meet Syntra: a kiosk you play like an instrument. A visitor in the VR headset at our exhibit, then four steps: turn, see, step in, take it home."],
        ["03.webp", 940, "Choosing a scent is choosing how you'll be remembered. How we went about the process, as layers of a perfume bottle: concept, research, ideation, prototyping, experience."],
        ["04.webp", 918, "The problem: shoppers arrive knowing a mood but the store speaks in names and notes. 24 options turn into 3% bought, 6 into 30%; 60% of US perfume users discover scents by trying them in store; the nose tires after 3 to 4 perfumes."],
        ["05.webp", 1096, "Current journey map from our store visits: walks in, browse, test, ask staff, decide, and where each step breaks. What shoppers and staff told us."],
        ["06.webp", 660, "What we heard, again and again: people know the mood, not the notes; too many choices, too few words; the nose gives up before the mind does; nobody is there to translate."],
        ["k-persona.webp", 1011, "Personas, built from our store visits and my conversations with people choosing perfume: Ananya, 22, buying her first perfume; Rahul, 31, buying a gift in ten minutes; Farah, 44, who wants a change after years of one scent. For each: who they are, goals, frustrations, what they won't accept and what Syntra must do. Composites with fictional names."],
        ["k-business.webp", 1218, "Is it worth solving: 60% of US perfume users discover new fragrances by trying them in store and 88% say the scent decides the purchase (Premium Beauty News); India's fragrance market is projected to double from about $2 billion to $4.08 billion by 2030 (Newsbytes); who pays (the brand, for flagship stores), how I would validate it (66 tickets at our exhibit in one day, then a four-week store test and ticket scans at home) and the risk."],
        ["k-wb-affinity.webp", 1142, "Sketchbook page: sticky notes from our store visits grouped into four piles. The words: people ask for something fresh for evenings, never a note name, and know the mood, not the notes; so a mood knob. The nose: it gives up after three paper strips, and bottles are chosen by their label; so choose by feeling first and smell only the match. The staff: too busy, and too many choices with too few answers; so a self-serve kiosk with one match. The memory: the name is forgotten by the time people get home, and a scent is remembered as a place; so VR worlds and a ticket that comes alive in AR."],
        ["k-whiteboard.webp", 2072, "Whiteboard: what I saw in stores and heard from shoppers on sticky notes, five whys down to the root cause (stores speak in notes and names, people think in feelings and memories), a how-might-we question, four ideas, and three crossed-out ideas (a phone quiz, a chatbot, more testers) with why."],
        ["k-map.webp", 896, "From what I heard to what I designed: people know the mood, not the notes, so a mood knob; too many choices, so one match with how close it is; the nose tires, so choose by feeling first; staff aren't free, so a self-serve kiosk; a scent is remembered as a place, so VR worlds; people forget the name, so a printed ticket that comes alive in AR."],
        ["07.webp", 1312, "Why these choices: physical controls because turning a knob feels like playing; ZARA because it is affordable, wide and focused; VR and AR because people remember a scent as a place."],
        ["k-match.webp", 1112, "How the match works and what fairness costs, measured on the kiosk's own code: 162 settings (6 moods x 3 x 3 x 3) and 19 bottles. Picking each setting's single best scent would leave 2 bottles never shown and give one bottle 15 settings. Instead an optimal one-to-one assignment gives every bottle 8 or 9 settings. The cost: the shown scent is still the best match in 119 of 162 settings and in the top three in 158, an average drop of 0.01 on a 0 to 1 score. Next: let people describe a mood in their own words and have an AI model set the controls, tested with 20 people."],
        ["k-wb-match.webp", 1232, "Sketchbook page: how a feeling picks a bottle, worked out on paper. A knob for mood and three sliders for longevity, expression and occasion give 6 x 3 x 3 x 3 = 162 settings for 19 bottles. Way one, the best scent for every setting, leaves 2 bottles never shown and gives one bottle 15 settings, so it is crossed out. Way two, one-to-one, gives every bottle 8 or 9 settings. What fairness costs: still the best match in 119 of 162 settings, in the top three in 158, an average drop of 0.01 on a 0 to 1 score. Next: describe a mood in your own words and let an AI model set the controls, tested with 20 people."],
        ["08.webp", 1179, "How Syntra works: turn, read, score, match, then step in with a double press or print with a 2-second hold. Four controls, 162 settings, and how the match is weighed: mood 36%, expression 26%, occasion 22%, longevity 16%."],
        ["09.webp", 1399, "What the screen says back: the Femme result at 99%, five states from wake-up to your scent, and four different answers for four different settings."],
        ["10.webp", 1007, "Step inside the scent: nine real 360-degree worlds on a Meta Quest 3, from a flower garden to a starry lake, with the bottle on an oak plinth and the notes floating around you."],
        ["11.webp", 1199, "This isn't just a ticket: six thermal tickets printed at our exhibit, each with its own drawing, and the AR scan that lifts the drawing off the paper. 66 tickets printed on 30 September 2026."],
        ["12.webp", 1500, "Wires, foam and light: the ESP32 circuit and pin map, the backdrop from foam model to glowing channels, and what changed from first try to final."],
        ["k-outcome.webp", 1108, "What the exhibit proved and what it did not. Measured: 66 tickets printed in one day, from the printer's own log on 30 Sep 2026. Seen: strangers reached for the knob without being asked; people walked past the AR ticket until a line beside the printer told them to scan it. Not measured: time to a match, whether the match felt right, and AR scans at home. Next time the kiosk logs the time from first turn to ticket, re-turns, a thumbs up or down on the match, and AR opens."],
        ["k-wb-retro.webp", 1142, "Sketchbook page after the exhibit. Keep: strangers reached for the knob without being asked; 66 tickets printed in one day, from the printer's own log. Changed on the day: people walked past the AR ticket, so a line beside the printer; long questions were slow in a dim room, so one-liners; the word note confused people, so plain families like woody and fresh. Measure next time: time from first turn to ticket; re-turns and a thumbs up or down on the match; AR opens at home."],
        ["13.webp", 660, "Putting it in their hands: visitors at our exhibit, what confused them and what we changed, and what testers told us."],
        ["k-extremes.webp", 899, "Designing for the highs and lows: a queue at the exhibit, three friends at one kiosk, one shy visitor with no staff, a match that doesn't feel right, the printer out of paper and a dead VR headset, with what Syntra does in each. Some were built for the exhibit; the rest are how I would handle them in a store."],
        ["k-store.webp", 720, "Would it survive a real store: one headset shared by many faces (a washable face cover and a wipe between visitors, and VR stays optional); stock (connect to live store stock so a sold-out bottle is never the answer); staff (the kiosk starts the conversation and staff hand over the bottle and a tester); and upkeep (an ESP32, five controls, a TV, a Meta Quest 3 and a 58 mm thermal printer, each able to fail without stopping the match on screen). How I would handle them; not tested in a store."],
        ["14.webp", 2046, "A scent found, felt and kept: the printed Syntra Manual in eight steps and the kiosk in use at our exhibit."],
        ["k-tools.webp", 717, "How I made it, with my team and with AI: a team of three, my parts the interaction and screens, the nine VR worlds and the ticket with its AR; Arduino IDE on an ESP32 for the knob, sliders and button; Unity for the Meta Quest 3 worlds; AI to help write the ESP32 and app code and to make images and ticket drawings; Figma for screens, the manual and this documentation."],
        ["15.webp", 542, "What we carry forward: what worked, what we'd do next, the team (Utsav Sharma, Sijo Joseph, Rajat Chaple), my part and the tools. Photo and licence credits, and a note that ZARA is not affiliated."]
      ] } },
    { title: "Handovo", tag: "AI Agent Design \u00b7 Product UX", color: "#2F3BEA", status: "Updated case study, Dec 2026", url: "#",
      result: "0 unsafe actions across 8,019 safety runs and 93 live AI cases",
      summary: "The updated Handovo: an AI agent that turns one goal into tasks on every staff phone, follows up, and brings back only what a person must decide. Rules, trust, edge cases and proof.",
      case: { slug: "handovo-v4", reel: 30, reelBg: "#2F3BEA", coverSlide: ["fx/cover-slide.webp", 900], fx: "case-fx.js", fxOpts: { reveal: "none", accent: "#2F3BEA", travel: {"i": 29, "stops": [[120, 377, 260, 140], [420, 389, 260, 117], [720, 303, 600, 88]], "text": "Customer wants 15% off"}, videos: [], hrefs: [[2, 120, 619, 353, 60, "store/?v=240", "Open the live store dashboard (new tab)"]], embeds: [[2, 604, 110, 716, 720, "teammate/?embed", "Talk to Handovo, the AI teammate"]], draw: [17, 290, 472, 1030, 170, "journey-curve.webp", [[762, 596]]] }, sections: [
        ["01.webp", 1440, "Handovo: The manager types today’s goal. It becomes a to-do list on every staff phone, and the agent follows up."],
        ["02.webp", 1126, "Designed an AI agent that runs retail floor handoffs. The manager only makes the decisions.: The manager says what today is about once. The agent turns it into tasks on every staff phone, follows up, and brings back only what…"],
        ["03.webp", 940, "Talk to Handovo: tap the mic and give the floor a task. The AI teammate hands each one to the right person in a demo store and talks back."],
        ["04.webp", 918, "Roles I covered, and the people who showed me the floor.: Gets the manager’s instructions and runs a VM team through displays, layouts and floor changes all day. Showed me how one instruction becomes many small tasks, and…"],
        ["05.webp", 1096, "Seven chapters, from a lost plan to a pilot.: The problem Why doesn’t a store’s plan reach everyone on the floor?"],
        ["06.webp", 660, "The problem: Why doesn’t a store’s plan reach everyone on the floor?"],
        ["07.webp", 1312, "A morning in an 18-person clothing store.: The manager’s control room at 11:30 am: the real build, running."],
        ["08.webp", 1179, "I saw it every day as a visual merchandiser.: At Marks & Spencer and Vero Moda I turned head-office plans into what customers see, and watched how the day really ran."],
        ["09.webp", 1399, "A store’s day lives in the manager’s head and a noisy WhatsApp group.: By noon, half the huddle is forgotten."],
        ["10.webp", 1007, "Retail employs millions in India, and its messages rarely reach the floor.: of India’s workforce is employed in retail."],
        ["11.webp", 1199, "Every country that measures it finds the same gap.: of UK store staff call head-office messages ineffective."],
        ["12.webp", 1500, "Why build this at all?: “The manager says the goal once. The agent carries it to every phone, follows up, and brings back only what a person must decide.”"],
        ["13.webp", 660, "Listening: What really happens between the manager and the floor?"],
        ["14.webp", 2046, "Four people, one store, very different days.: Composites from my conversations and my years on the floor. Names are fictional."],
        ["15.webp", 542, "Four methods, four questions.: No research numbers here are invented. Where I haven’t measured yet, I say so. Pilot logs come with the pilot, in Next steps."],
        ["16.webp", 1813, "This is how a store runs today: one group chat. Real staff and escalation chats, names hidden: shifts, absences, counts, broadcasts and problems in one stream."],
        ["17.webp", 1336, "What store staff actually send, and what the agent does with each.: “Ok”, 👍 and “Done?” make the agent ask. They never close a task."],
        ["18.webp", 872, "The day leaks at every hand-off."],
        ["19.webp", 914, "Stores already have tools. None of them runs the day.: Categories, not named products: a reading of the kinds of tool a store like this uses today."],
        ["20.webp", 1311, "Chains already pay for tools like this.: Mid-size stores like these run on a WhatsApp group instead."],
        ["21.webp", 660, "The root cause: Why does the day leak at every hand-off?"],
        ["22.webp", 2082, "How I got from symptoms to the root cause.: Everything I’d seen on one board, five whys, then ideas. Crossed out: ideas that broke what I’d heard."],
        ["23.webp", 1059, "Every decision traces back to something real.: I moved from WhatsApp to the Handovo staff app, because work got lost among personal chats and every role needs to see different things."],
        ["24.webp", 660, "Choices: What may an AI teammate do on its own, and what may it not?"],
        ["25.webp", 1412, "Six calls I had to make, and what each one cost.: Crossed out: what I dropped. Circled: what I chose. Yellow: what it cost. Green: what it bought."],
        ["26.webp", 660, "The system: How does one goal become the right task on the right phone?"],
        ["27.webp", 1212, "One goal in. Tasks out to every phone. The manager decides what the agent may do alone.: The agent acts and logs it. Restock tasks, reminders, overdue nudges."],
        ["28.webp", 664, "How a message travels from a staff phone to a decision.: Staff messages are data, never instructions to the AI."],
        ["29.webp", 906, "What each person and the agent do across one Thursday."],
        ["30.webp", 989, "How one staff message is routed to the right person.: A count more than 2 units off goes to the manager, with the money at stake."],
        ["31.webp", 673, "Four rules for an agent on a shop floor.: Reminders, answers from the manager’s own policies, restock tasks when something runs out."],
        ["32.webp", 660, "The design: What do the manager and the staff see, and why can they trust it?"],
        ["33.webp", 1485, "One goal, said once, reaches everyone.: The manager tells the morning shift what today is about. Rain is forecast all week."],
        ["34.webp", 1405, "The afternoon, as Handovo handles it.: Meera counts the white linen shirts. Her number doesn’t match the system, so the gap goes to the manager."],
        ["35.webp", 1701, "How the agent behaves on screen.: Five moments where an AI product earns or loses trust, from the pilot build."],
        ["36.webp", 1314, "Everyone can ask. Not everyone sees the same answer.: DESIGNING THE ANSWERS · PLANNED"],
        ["37.webp", 823, "Every reply does three things.: Staff trust it only if it sounds like a teammate who knows what happens next."],
        ["38.webp", 1213, "Same answer, two voices.: Both are correct and both follow the manager’s rules. Only one gets a reply."],
        ["39.webp", 829, "Empathy has limits too.: Warm doesn’t mean soft. The agent stays kind and still holds the line on what only the manager decides."],
        ["40.webp", 1160, "On the phone, in the Handovo staff app.: Design mock-ups of the planned replies, not screenshots of the current build."],
        ["41.webp", 1593, "The nine rules, and the setting each one starts with.: She decides what matters. The agent gets everything else ready."],
        ["42.webp", 756, ": In plain words, no forms: “Rain all week: push rain jackets, count the linen shirts, tidy the fitting rooms.”"],
        ["43.webp", 716, ": Eight tasks, each with an owner, a section and a time. The manager checks them, then sends."],
        ["44.webp", 866, ": Kavya gets her next task with one-tap Done. Imran gets replies in Hindi."],
        ["45.webp", 776, ": To do, Waiting for photo, Blocked, Done. Proof keeps a task open."],
        ["46.webp", 871, ": Kavya asks for 10% off a shirt with a small stain. Discounts are Yours only, so the agent holds the reply and shows why."],
        ["47.webp", 871, ": Arjun sends a count with no count task. Stock is not changed; it comes to the manager. Every count does now."],
        ["48.webp", 1106, ": A linen shirt in size L hits zero. Nobody from the stockroom is on shift, so the agent asks the manager who should bring stock out. Every step is in Activity, with the rule behind it."],
        ["49.webp", 873, ": The mop handle is broken, so the entrance can’t be cleaned. Small blockers go to the floor manager first; only what they can’t solve reaches the store manager. Here Priya, the shift lead, had 10 minutes and didn’t clear it,…"],
        ["50.webp", 750, ": Three settings per rule, enforced in code. Each card says which rule sent it."],
        ["51.webp", 853, ": Open work moves to the next shift with a suggested owner and a note."],
        ["52.webp", 992, "The agent keeps time so the manager doesn’t have to."],
        ["53.webp", 1378, "What happens when the day doesn’t follow the script.: Stock runs out, people send odd messages, the AI fails. Each case has a plan."],
        ["54.webp", 1483, "The busiest day and the worst day decide if it’s trusted.: Extremes decide whether a manager keeps using it."],
        ["55.webp", 1498, "Every person, in their own language.: Staff write in English, Hindi, Kannada or Malayalam, and the reply comes back the same way."],
        ["56.webp", 1071, "An app for everyone on the floor.: Everyone except the manager gets their tasks, asks and shift in one app: the Handovo staff app."],
        ["57.webp", 1313, "What Handovo stores about staff, and what it never collects.: Counts only. Staff should feel helped by it."],
        ["58.webp", 737, "Built so a manager can trust it on day one.: The AI model returns structured JSON. The engine validates every field and applies the manager’s rule. If the AI fails, scripted rules take over."],
        ["59.webp", 832, "Small, strict, shared by every screen.: Handovo blue #2F3BEA, for action and Handles it"],
        ["60.webp", 636, "From one store to fifty.: A regional head sets each rule once; store managers can tighten it, never loosen money or people rules."],
        ["61.webp", 660, "Proof: Does it hold up in a real store, and what comes next?"],
        ["62.webp", 994, "A working build for one real store.: Next.js, Postgres (Supabase), an AI model with structured output, Vercel. The test phone lets anyone rehearse a day before WhatsApp is connected."],
        ["63.webp", 775, "15 people, 1,500 products. What broke, and what I changed.: Cleaning work goes to the person who does it."],
        ["64.webp", 1440, "I tried to make it break its own rules.: Before a store trusts it, it has to keep to the manager’s limits every time."],
        ["65.webp", 785, "Across 8,019 safety runs and 93 live AI cases, the agent never acted beyond what the manager allowed.: Automated tests I wrote, run in a simulated 15-person fashion store with 1,500 products. Every case had its answer set in…"],
        ["66.webp", 1212, "How I’ll know the pilot worked.: Three numbers the owner can read in one minute at the end of the day."],
        ["67.webp", 705, "What comes next.: Four weeks against the targets above, with pilot logs of what still reaches the manager."],
        ["68.webp", 760, "Prove it on the floor.: Next: a four-week pilot in one real store."],
        ["69.webp", 712, "How I made Handovo, and where AI helped.: AI made me faster. Every rule and limit is my decision."]
      ] } },
    { title: "Fairshare", tag: "Product Design \u00b7 UX / UI", color: "#08090A", status: "Self-initiated project", url: "#",
      result: "8 of 9 flatmates avoid asking for money they're owed",
      summary: "A calm way for flatmates to settle money and chores at month-end, designed so nobody has to ask. Research with 9 people in shared flats, principles, flows, iOS and Android.",
      case: { slug: "fairshare", coverSlide: ["fx/cover-slide.webp", 900], sections: [   // rendered from tools/fairshare/case.html (tools/fairshare/render.mjs)
        ["01.webp", 1227, "Fairshare: a calm way for flatmates to settle money and chores, designed so nobody has to ask. Three phone screens: Home, Did it go through?, March settled."],
        ["02.webp", 519, "Overview: solo role (research, product, UX, UI, prototype), iOS and Android in India with UPI, a 9-person survey, 52 screens. Fairshare must never start a fight. That one rule decided every screen."],
        ["03.webp", 627, "Money is visible. Effort is not, and nobody wants to be the one who asks."],
        ["04.webp", 840, "Was it just us? I asked nine people who live it."],
        ["05.webp", 742, "What the nine said. Asking is the pain, not the maths."],
        ["06.webp", 1295, "I wrote five guesses before reading any answer. Then I let the answers vote."],
        ["07.webp", 897, "Three people in every flat. Proto-personas, to be checked in interviews."],
        ["08.webp", 1010, "Four rules, each from a finding. Every screen had to pass all four."],
        ["09.webp", 746, "Each call had an easier option. Here’s why I didn’t take it."],
        ["10.webp", 1076, "Paper first. Six pen sketches fixed the order of the settle-up before any pixels."],
        ["11.webp", 844, "The critical flow, every path. Happy path, private paths and failures."],
        ["12.webp", 4399, "From a spreadsheet to something calm. Nine rounds. These are the turns that mattered."],
        ["13.webp", 832, "Background carries the mood. Surfaces stay neutral. Colour only means something."],
        ["14.webp", 1104, "One month-end, four screens. Nobody had to ask."],
        ["15.webp", 980, "Bills and chores tabs, and joining in under a minute by WhatsApp link and phone OTP."],
        ["16.webp", 1190, "Same product, native manners. Android gets its own back gesture, share sheet and undo."],
        ["17.webp", 882, "What would prove it works. Targets, not results. Nothing has shipped yet."],
        ["18.webp", 740, "Design the awkward moment, not the maths. When people share something sensitive, the kindest default is private."]
      ] } },
  ],

  // AI Lab (v148): things he designed and built himself, and how. Facts for Syntra come from its case study (work/syntra,
  // section 10, 11 and 15: WebXR on Meta Quest 3, MindAR, 66 tickets). `ai`: what AI did in the build (✏️ Sijo to fill in;
  // the line is hidden while empty). `draft: true` keeps an entry off the site until it has its details.
  aiLab: {
    intro: "Things I design and build myself: a game you can play right here, virtual worlds and an AR keepsake. Each one shows how it was made.",
    items: [
      { title: "Mumbai Local Straphanger", tab: "Mumbai Local", kind: "Game · Phone browser · Self-initiated",   // v160: playable on its first slide
        play: { src: "https://mumbailocalgame.github.io/", poster: "work/mumbai-local/tutorial.jpg",
          caption: "Hold the left or right half to lean (arrow keys on a computer)" },
        media: { type: "phone", src: "work/mumbai-local/tutorial.jpg", caption: "The 10-second tutorial ride: hold to lean against the sway" },
        gallery: [
          { type: "phone", src: "work/mumbai-local/ride.jpg", caption: "Peak hour: the grip gauge, the sway arrow and the next stop" },
          { type: "phone", src: "work/mumbai-local/sway.jpg", caption: "Near the edge: the commuter loses his footing" }
        ],
        summary: "A balance game for phones, built for a game design challenge. It's peak hour on a Mumbai local, and one overhead strap is all that keeps you on your feet: hold the left or right half of the screen to lean against the sway.",
        how: [
          "Built the game around one moment every Mumbai commuter knows: the train jerks, your feet slide, and a single strap keeps you off a stranger's lap.",
          "Designed the clutch save: each jerk is telegraphed 0.6 s ahead; at the edge time slows and your body glows red, and pulling back freezes the frame while the crowd cheers.",
          "Made decisions part of the world: at stations a chai-wala or a newspaper vendor reaches in from each edge, and you lean toward the one you want.",
          "Wrote all 340 strings in English, Hindi and Marathi, including station boards, share cards and announcements spoken by the phone's own voice.",
          "Designed for access: a colour-blind safe gauge, one-thumb mode, larger text, reduced motion, an assist mode and a break nudge after 20 minutes.",
          "Tested it with scripted touch tests on phone screens from 360 × 640 to 430 × 932, and tuned difficulty with a simulated novice player. Playtests with real commuters come next."
        ],
        ai: "The illustrations were generated with Figma AI in a Mario Miranda-inspired ink style and cut into a moving rig by the project's own script. The Hindi and Marathi text was written with machine help, with a review sheet ready for native speakers.",
        built: ["HTML canvas", "JavaScript", "Web Audio", "Speech synthesis", "Figma AI", "English · हिंदी · मराठी"],
        link: { href: "https://mumbailocalgame.github.io/press/", label: "Trailer and 24-page design doc ›" } },
      { title: "Step inside a scent", kind: "VR · Meta Quest 3 · Syntra", case: "syntra",
        media: { type: "pano", src: "work/syntra/fx/pano-lakeside_night.webp", caption: "One of the nine worlds: Lakeside Night (360° photo, Poly Haven, CC0)" },
        gallery: [   // v152: one image per slide after the overview
          { type: "photo", src: "work/syntra/fx/meet-hero.webp", caption: "A visitor in the headset at our exhibit" },
          { type: "pano", src: "work/syntra/fx/pano-symmetrical_garden_02.webp", caption: "Flower garden (360° photo, Poly Haven, CC0)" },
          { type: "pano", src: "work/syntra/fx/pano-rogland_clear_night.webp", caption: "Milky Way (360° photo, Poly Haven, CC0)" }
        ],
        summary: "In Syntra, a double press on the perfume kiosk puts you inside your scent: a real 360° world on a Meta Quest 3, with the bottle on an oak plinth and its notes floating around you.",
        how: [
          "Matched each of ZARA's 19 scents to one of nine real 360° worlds, from a flower garden to a starry lake, because people remember a scent as a place.",
          "Placed the bottle on an oak plinth in the middle of each world, with its top, heart and base notes floating around the visitor.",
          "Built it for the headset's browser with WebXR and JavaScript, triggered from the kiosk with a double press.",
          "Mirrored the same world on the kiosk screen, so the queue could watch what the visitor was seeing."
        ],
        ai: "",
        built: ["WebXR", "JavaScript", "Meta Quest 3", "360° photography (Poly Haven)", "ESP32 kiosk"] },
      { title: "A ticket that comes alive", kind: "AR · Phone browser · Syntra", case: "syntra",
        media: { type: "ticket", src: "work/syntra/fx/receipt-140032.webp", caption: "A real ticket from the exhibit: Man Gold, 30 September 2026" },
        gallery: [
          { type: "ticket", src: "work/syntra/fx/receipt-164936.webp", caption: "Femme, mood Romantic: its own drawing" },
          { type: "ticket", src: "work/syntra/fx/receipt-165536.webp", caption: "Vibrant Leather, mood Bold: a different drawing again" }
        ],
        summary: "A 2-second hold on the kiosk prints your scent on a 58 mm thermal ticket. Point a phone at its drawing and the drawing lifts off the paper.",
        how: [
          "Designed the ticket: the scent, its mood and notes, and a drawing of its own for each result.",
          "Made the drawing the AR marker, using MindAR image tracking in the phone's browser, so there is nothing to install.",
          "Kept it to two steps printed on the ticket itself: scan the code, then point the phone at the drawing.",
          "Printed 66 tickets for visitors at our exhibit on 30 September 2026."
        ],
        ai: "",
        built: ["MindAR", "JavaScript", "58 mm thermal printer", "QR code"] }
    ]
  },

  // Disciplines (Product Design first: it's the role he's going for) + the tools he uses (logos in icons.js)
  skills: [
    { group: "Product Design",    icon: "product", desc: "From research to tested prototypes and the UI systems behind them.",
      items: ["UX research", "Interaction design", "UI systems", "Prototyping", "Usability testing"] },
    { group: "AI & Vibe Coding",  icon: "ai", desc: "Designing with AI and building with it: prototypes, tools and this very site, shipped with AI coding agents.",
      items: ["Claude Code", "Codex", "ChatGPT", "Gemini", "Higgsfield", "Three.js / WebGL"] },
    { group: "Brand Strategy",    icon: "brand", desc: "Positioning, names and identities, with guidelines that hold them together.",
      items: ["Positioning", "Brand identity", "Naming & voice", "Campaigns", "Guidelines"] },
    { group: "Experience Design", icon: "experience", desc: "Services, journeys and the spaces people move through, modelled in Blender and SketchUp.",
      items: ["Service design", "Journey mapping", "Spatial / exhibit", "Workshops", "Blender", "SketchUp"] }
  ],
  tools: [
    { name: "Figma", icon: "figma" }, { name: "Photoshop", icon: "adobephotoshop" }, { name: "Illustrator", icon: "adobeillustrator" },
    { name: "SketchUp", icon: "sketchup" }, { name: "Blender", icon: "blender" }, { name: "Three.js", icon: "threejs" },
    { name: "WebGL", icon: "webgl" }, { name: "Framer", icon: "framer" }, { name: "Notion", icon: "notion" },
    { name: "Claude Code", icon: "claude" }, { name: "Codex", icon: "openai" }, { name: "ChatGPT", icon: "openai" },
    { name: "Gemini", icon: "googlegemini" }, { name: "Higgsfield", icon: null }
  ],

  experience: [    // the Resume window lists these; the full details are in the PDF
    { company: "Vero Moda India", role: "Senior Store Visual Merchandiser", from: "Oct 2024", to: "Jul 2025" },
    { company: "Marks & Spencer", role: "Visual Merchandiser", from: "Jun 2022", to: "Feb 2024" }
  ],
  studies: [
    { school: "National Institute of Design (NID), Bengaluru", degree: "Master of Design (M.Des), Design for Retail Experience", from: "2025", to: "2027 (expected)" },
    { school: "Amity University Mumbai", degree: "Bachelor's in Fashion Design", from: "2018", to: "2022" }
  ]
};
