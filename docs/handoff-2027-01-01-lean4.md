# Handoff — blocks that the pages had two or more times became one (`lean4`), and the walk of train 15, 2027-01-01

## 0 · State
- `work/lean4` on `work/join15` @ `f9d7b877` (#3641–#3644, L504, no packet). It is the head of train 15: `feefix`, `lean3`, `lean1`, `lastpolish`, `lean4`. Not merged, not walked.
- Numbers: smoke `CLEAN — 8884 pass`, one full run on the last tree, alone · CSH `pass=1629 fail=0` · app C# code lines 68,356 (−25) · `src/` code lines 59,609 (−253) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · the MSBuild harness held 127 and 118 scenarios · pixel gate 50 shots, 0 pixels.
- ⚠ C# UNCOMPILED: `SMemberName.cs`, `HomePage.xaml.cs`, `Node.cs`, `SingleChatPage.xaml.cs`, and the joined tree of `feefix` and `lean3`. The new function was compiled with stand-ins for Core's classes.

## 1 · What is built
`docs/review-brief-lean4.md` § 1: each block, its one place now, and how old and new were compared.

## 2 · Where the shared parts stand now
| Need | Take |
|---|---|
| Units to a decimal; a number that C# sends | `fromUnits`, `strictUnits` (`money.js`) |
| The `ctrl` of an async callback | `onceCtrl` (`once-ctrl.js`); the lock page keeps its own until its review |
| A new kind of bubble | `createBubbleRow`, `createClock`, `createTick`, `createRound`, `paintRing` (`bubble-parts.js`) |
| A page that starts with a ring | `<div class="c-page-boot"><div class="c-page-boot__spinner" …>` and no style of its own |
| A new row in `chat.html` | `landRow(existing, rec)` as the last step |
| A toast, the focus of a field, less motion in `chat.html` | `sayToast`, `focusField`, `reducedMotion` |
| A set of ids for each peer in `chat.html` | `peerSet(prefix)`, and the prefix into the wipe list of `settings.html` |
| A settings screen | `screenShell` (`settings-screens.js`); with a coloured header also `watchHeader` (`settings-app.js`) |
| The name of a room member in C# | `SMemberName.orContact(room, who)` |

## 3 · Seen, not changed
- `HomePage.resolveExcerptSender` has the same two steps as `orContact`, as two early returns; a check walks each use of the address there. It can take `orContact` with that check.
- On the tile of a photo the ticks of "delivered" and "read" have the same white; only a screen reader hears the difference. It was so before.
- `settings-ignored.js` builds a frame of its own; `screenShell` would give it a line for a screen reader.

## 4 · Owed
- The compile of `work/lean4`; the walk `docs/walk-train15.md` with its script; the Apple cards of before.
