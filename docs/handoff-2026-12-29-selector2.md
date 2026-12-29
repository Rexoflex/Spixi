# Handoff — the list of threads and channels (`selector2`), 2026-12-29

## 0 · State
- `work/selector2` on `work/bub2` @ `75752018` (#3441–#3443, L486, no packet). Not merged, not walked. Page code only: no C#, no verb, no push, no key, no switch.
- Numbers: smoke 8827 rows (8812 + 15), one full run, alone, on the last code: 8824 green and three red, rows of `pins-ag1` that held the old agent texts; their text is made anew after the run, the modules alone are green, with breaks · CSH `pass=1583 fail=0`; C# code lines and switches as `bub2` (68,803 · 77) · the `--check` gates, bridge contract, size PASS · gate-diff MISSING 0 · deliberate breaks 45/45, and 26 of the older batches that this one touched, each red for its reason · `looks.mjs` green, with the base beside it.
- `chat.html` has 6,694 characters left of its limit (1,842 before), `index.html` 2,352.

## 1 · What is built
`docs/review-brief-selector2.md` § 1, and what was accepted § 2.

## 2 · For whoever comes next
- `title-panel.js` is the one list under a title. A new user gives rows (`titlePanelRow`), calls `rowsCame` when they are in, and `foot` for what does not scroll.
- C# names a thread before OR after its messages. What hangs on the thread of the log reads `headThread`, not `threads.shown` (L486).
- `showToast({ whenSeen: true })` waits for a page that is drawn. If a device draws a page behind a mini app, the line is lost there, as before: then C# must say that the page is back.
- The list of a room asks C# at each open; its points are true at that time only. "Working" in the row of another thread, the list beside on a wide window and a menu for one thread are not built (the picks, "Later").

- Two small mends are described and not made (`docs/review-brief-selector2.md` § 4, round 3): the keyboard focus in a slow bot room, and a thread that is asked for right after an empty main chat.

## 3 · For the join
- With `smooth1` @ `d5a1b072`: `agent.css` has no `.c-agent-th*` any more, and `chat-threads.js` no `u-tabular`; the names have `--row-name-weight`. `looks.mjs` of `pins-agt` is now `pins-selector2/looks.mjs`.
- `pins-ag3/lab.mjs` takes `SCROLLBARS=1`: headless Chromium hides scroll bars, so a system bar is not in its pictures.
- Build the pages again; make `docs/bridge-contract.json` again.

## 4 · Owed
- The walk `docs/walk-selector2.md` (5 cards, about 14 minutes), with the walk of the next join. Card 4 answers if the line about the main chat is seen after a return.
