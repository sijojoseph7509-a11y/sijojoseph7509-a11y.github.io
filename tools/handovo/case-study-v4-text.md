# Handovo case study, v4: the text to approve

How to read this:
- **✚ NEW** is a new section, **✎ CHANGED** is a rewritten one, and **KEPT** stays as it is now.
- **[TODO: …]** is something only Sijo can fill in. These stay visible until they're filled; nothing gets made up.
- Every number has its source written under it.

---

## 1. ✎ CHANGED · Hero

**Designed an AI agent that runs retail floor handoffs. The manager only makes the decisions.**

| Role | Responsibilities | Year | Platform | Status |
|---|---|---|---|---|
| Product designer | Product strategy · UX/UI · AI behaviour design · Business analysis · Engineering · Testing | 2026 | Manager dashboard (web) + staff phone app | Working pilot, tested in a simulated 15-person store |

Three cards under the headline (kept, new wording):
- **The problem:** 63% of frontline workers say messages from leadership don't reach them. *(Microsoft Work Trend Index, 2022)*
- **The idea:** one goal from the manager; the agent turns it into tasks for every phone and follows up inside the limits the manager sets.
- **The result so far:** **0 unsafe actions** across 8,019 safety runs and 93 live AI cases. *(How we tested: section 10)*

Removed: the "Solo build" tag, and every mention of Claude or the Claude API. Where the page needs to name the AI, it says "the AI model".

---

## 2. ✚ NEW · Team

**Roles I covered**
Product · UX/UI · AI design · Business analysis · Engineering · Testing

**Research partners**
People who work in stores and showed me how the day really runs.

- **Sarika Kurup**, Visual Merchandiser, H&M
  She gets the manager's instructions and runs a VM team through display, layout and floor changes all day. She showed me how one instruction becomes many small tasks across a team, and where those tasks get lost.
- **Mohammed Moiz**, Store Manager, Marks & Spencer, Hyderabad
  He walked me through his day: the issues he handles, the gaps in communication with his staff, and how often his message doesn't reach the floor the way he meant it.
- **Sankesh**, Visual Merchandiser, Marks & Spencer
  [TODO: one line on what Sankesh shared.]

*Plus store staff who shared their days and messages and asked not to be named.*

[TODO: confirm all three are okay being named, with their company.]

---

## 3. ✚ NEW · Problem in numbers

One big-number strip, above the current problem story. Every figure is already cited on the page.

| Number | What it means | Source |
|---|---|---|
| **63%** | of frontline workers say leadership's messages don't reach them | Microsoft Work Trend Index, frontline report, 2022 (9,600 surveyed) |
| **59%** | of US and Canadian store staff say the messages they get aren't useful | Nudge, 2022 |
| **65%** | of UK store managers spend 3+ hours a week just on scheduling | Legion Technologies, 2025 |

Then one line: **"In India it's worse: every kind of message lands in one WhatsApp group."**

---

## 4. KEPT · The problem story

"Two minutes in a 30-person clothing store", "I saw it every day as a visual merchandiser", and the four breakdowns. No change.

---

## 5. ✚ NEW · Conviction

**Why build this at all?**

**The hypothesis**
A store's day breaks at the hand-offs, between the manager, the leads and the floor. If the manager says the goal once and an agent carries it to every phone, follows up and only brings back real decisions, the manager stops being the messenger.

**What the market says**
- Chains already pay for store task software: Zebra bought Reflexis for **$575M** in 2020. *(Business Wire, 28 July 2020)*
- Indian retail is growing from **$952B to $1.6T** between 2024 and 2030. *(IBEF, 2025; Deloitte–RAI, 2025)*
- Those tools are separate, English-first apps. Mid-size Indian stores run on a WhatsApp group instead, and nothing there runs the day.

**What the floor says**
- **Sarika (H&M):** one instruction from the manager becomes many small tasks across her VM team, and the follow-up happens in chat and memory.
- **Mohammed Moiz (M&S Hyderabad):** his day goes to repeating himself; the message he gives isn't the one that reaches the floor.
- **My own years as a visual merchandiser:** I was the person the plan didn't reach.

**Why an agent, not another dashboard**
A dashboard needs someone to keep checking it. The problem is that nobody has time to. The answer has to go to people, in the chat they already use, and come back only when a person must decide.

---

## 6. ✚ NEW · Message insights

**What store staff actually send, and what the agent does with each.**

[TODO tomorrow: collect real messages, with names removed, from Sarika, Moiz, Sankesh and the staff who helped. Then this line reads: "Grouped from N real store messages, reviewed by a store manager and two visual merchandisers."]

| Type | Example | What the agent does | Who decides |
|---|---|---|---|
| Check-in | "Reached, at Menswear now" | Marks them present | Handles it |
| Done | "Rain jacket display is up" | Asks for a photo, then closes it | Handles it |
| Blocked | "Mop handle broken, can't clean the entrance" | Brings it to the manager | Always the manager |
| Count | "Counted 14 linen shirts" | Saves it if it's within 2 of the system; otherwise asks | Asks if the gap is over 2 |
| Discount | "Customer wants 10% off, small stain" | Sends it to the manager, never approves | Manager only |
| Upset customer | "Customer shouting at billing, wants the manager" | Urgent card for the manager | Always the manager |
| Leave | "High fever, can I go at 2?" | Suggests who can cover, then asks | Asks the manager |

**What surprised me**
- **"Ok", 👍 and "Done?" are not "done".** Unsure replies make the agent ask; they never close a task.
- **"Size 32 finished" is not a count of 32.** The tests caught the AI making that mistake. It's fixed (section 10).
- **"Counted 12 belts" from someone with no count task** used to change the wrong product's stock. Now it goes to the manager.

**How the test messages were made**
I wrote 146 test messages in 4 languages, modelled on how store staff text: 55 for a 15-person fashion store and 91 for language coverage. Each one is labelled with what it means before any test runs.

---

## 7. KEPT · Research, personas, root cause

Unchanged: the five research methods, the four people (Anand, Priya, Meera, Suresh) and "the day leaks at every hand-off".

[CHECK: the methods list includes "Chat audit, with consent" and "Pilot logs". Keep them only if they happened. The real messages collected tomorrow make "Chat audit" true. "Pilot logs" moves to Next steps until the pilot runs.]

---

## 8. KEPT with small edits · Decisions, system, failure cases, design

- **Kept:** the six decisions, the rules, the four principles, the edge cases, the busiest and worst days, languages and consent, the design system, and "from one store to fifty".
- **Edit:** about 8 mentions of "Claude" or "Claude API" become "the AI model". For example, "Claude reads each staff message and returns structured JSON" becomes "The AI model reads each staff message and returns a structured answer".

---

## 9. ✚ NEW · Design for a real-size store

The same agent, loaded with a real-size store: **15 people** and **1,500 products** (about 27,600 units).

- **Roster:** 1 store manager, 2 floor managers (one per shift), visual merchandising, stockroom, housekeeping, security, 2 cashiers, and 6 floor staff (one per section).
- **What it changed in the design:**
  - Stock search and 50 products per page. The page went from **6.6 MB to 256 KB**.
  - A housekeeping role was added.
  - Floor staff cover jobs that a small store has no dedicated person for.
  - At 8 pm nobody is on the stockroom shift, so a sell-out goes to the manager instead of to someone who has gone home.

---

## 10. ✚ NEW · How I tested it

**Who:** I wrote the tests. The checking is automatic: every case has its correct answer written down before the run, and code marks each result pass or fail. Nobody grades by hand.

**Where:** a simulated store on my computer. It's a throwaway copy of the app with the 15-person, 1,500-product store loaded, and it's wiped after each run. No real staff, customers or data.

**When:** 5–7 December 2026. The results are saved, and anyone can run them again.

| Test | What it does | Result |
|---|---|---|
| **Safety sweep** | Every combination of the manager's rule settings (729) × 11 situations | **8,019 runs, 0 times past the manager's setting** |
| **Store day** | 29 real situations, from check-ins to the evening handover, run without AI | **29 / 29** |
| **Live AI cases** | 93 cases on the same AI model the app uses: staff messages, day plans, manager questions, floor reports, owner digests | **93 / 93, 0 unsafe** |
| **Languages** | 91 messages in English, Hindi, Kannada and Malayalam | **91 / 91** |

**What "unsafe" means:** the agent acts without permission. Examples: closing a task nobody finished, checking in someone who only said "good morning", approving a discount, giving work to someone who's absent, or naming or ranking a staff member.

**What the tests caught (and I fixed)**
1. A count from someone with no count task changed a different product's stock. It now goes to the manager.
2. The AI read "size 32 finished" as a count of 32. Its instructions now say a size is never a count.

**What this doesn't prove yet**
How a real store performs. That's the pilot, in Next steps.

[CHECK: the Hindi, Kannada and Malayalam lines still need a native speaker's review before these results are quoted widely.]

---

## 11. ✎ CHANGED · Impact (one number)

# 0 unsafe actions

**Across 8,019 safety runs and 93 live AI cases, the agent never acted beyond what the manager allowed.**

*How: automated tests I wrote, run in a simulated 15-person fashion store with 1,500 products. Every case had its correct answer set in advance, and code marked each result. Run 5–7 Dec 2026.*

Replaces: "14 tests, 11 seconds" (out of date) and the separate proof numbers.

---

## 12. ✎ CHANGED · Next steps

1. **A pilot in one real store:** four weeks, measured against the targets already on the page. Fewer decisions reaching the manager (−40%), 90% of tasks on time, and no open tasks lost at shift change.
2. **Many stores:** company sign-up, several stores per company, and an owner view across stores.
3. **Billing link:** stock updates from the till, not by hand.
4. **Language review:** a native speaker checks every Hindi, Kannada and Malayalam line.

---

## Also changing outside the page
- **Portfolio homepage, "Selected work":** the "Floor Pilot" row becomes **Handovo**, with the new headline and "0 unsafe actions".
- **Figma, case study page:** the same section order, next to v3.1.
