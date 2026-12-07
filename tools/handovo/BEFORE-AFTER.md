# Handovo case study: before → after (local only, not published)

Screenshots are in `shots/ba/` (`before-*.jpg` and `after-*.jpg`; full pages are `before-full.jpg` and `after-full.jpg`).
The original page is kept as `_before.html`. Nothing has been committed, rendered to webp or pushed.

| # | Section | Before | After |
|---|---|---|---|
| 1 | Hero status | "Pilot build for one real store" | "Working pilot, tested in a simulated 15-person store" |
| 2 | Summary headline | "An AI teammate for the shop floor that only does what the manager allows." | **"Designed an AI agent that runs retail floor handoffs. The manager only makes the decisions."** |
| 3 | Role card | "Solo build" | "Product designer": Product, UX/UI, AI design, BA, Engineering, Testing |
| 4 | Result card | "0 / 8,019 engine checks" | "0 unsafe actions across 8,019 safety runs and 93 live AI cases" |
| 5 | Team | none | **New.** Roles I covered, plus research partners Sarika Kurup (H&M), Mohammed Moiz (M&S Hyderabad) and Sankesh (M&S, **TODO**), and unnamed staff |
| 6 | At a glance | 82 of 95 read right · 0 of 78 attacks | 93 of 93 live AI · 91 of 91 in four languages |
| 7 | Stats strip | no label | Labelled "The problem in numbers" (same cited stats, nothing duplicated) |
| 8 | Conviction | none | **New.** Hypothesis, why an agent and not a dashboard, market ($575M, $952B→$1.6T, cited), the floor (Sarika and Moiz), my own VM years |
| 9 | Research methods | Five, including "Pilot logs" | Four. Pilot logs moved to Next steps |
| 10 | Message insights | none | **New.** A 7-type table, 3 surprises, and how the 146 test messages were made. Real-message line marked **TODO** |
| 11 | Claude mentions | 6 | 0 (now "AI model") |
| 12 | Real-size store | none | **New.** 15 people and 1,500 products. Stock page 6.6 MB → 256 KB, housekeeping role, floor covers, 8 pm sell-out |
| 13 | Testing | 82/95, 0/78, Kannada 5/10, "Live AI not measured yet" | Who / where / when cards, a 4-row results table, all four languages 100% on Live AI, the "unsafe" definition, and a native-review **CHECK** |
| 14 | Bugs | "One bug fixed, two decisions" | "Three bugs the tests caught, all fixed" (Khatam, count with no task, size 32) |
| 15 | Impact | none | **New.** Big blue "0 unsafe actions", plus how and when it was measured |
| 16 | Tests card | "14 tests, 11 seconds" | "46 tests on every change" |
| 17 | Next steps | Only "Prove it on the floor" | **New.** Real-store pilot with logs, many stores, billing link, language review |

**Kept as is:** the problem story, personas, root cause, decisions, system, AI UX, failure cases, design system, pilot targets (−40% / 90% / 0), and "How I made it".

**Still open before publishing**
- Sankesh's line (red TODO on the page)
- Real WhatsApp messages for the insights line (red TODO)
- Permission to name all three partners
- Native-speaker review (red CHECK)
- Removed from the page: the "0 of 78 attacks" stat. It was from the older fallback test and wasn't re-run in this round.
