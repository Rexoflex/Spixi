# Handoff — dead code of the pages, and four things that the user sees (`lean1`), 2026-12-31

## 0 · State
- `work/lean1` on `work/train14` @ `d5c203f9` (#3581–#3584, L500, no packet). Not merged, not walked. **No C#.**
- Numbers: smoke `CLEAN`, 8884 pass (one full run, alone, on the last code and tests; behind it only numbers in the records) · CSH `pass=1617 fail=0` · switches 78 · verbs 202 · app C# code lines 68,479 (as before) · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, the parser cross check, size PASS, gate-diff MISSING 0.
- Lines: scripts and pages −1,463 +229, styles −519 +79. Built files: 7,788,156 → 7,642,451 bytes (`spixi.bundle.js` −23,778, `spixi.chat-pattern.css` −8,226, `spixi.tokens.css` −5,606, `chat.html` −8,542, `settings.html` −16,083).
- ⚠ One change has no reader: `git diff b03c0603 a580796a -- src/components/float-date.js src/styles/components/float-date.css` (brief § 5).

## 1 · What is built
`docs/review-brief-lean1.md` part 1. One commit for each point.

## 2 · For the join
- **Style names that are gone:** 84 tokens (most of `--il-*`, `--rn-*`, `--ab-*`, `--wn-*` that no drawing read), 30 motion classes in `illo.css`, 62 classes. A batch beside this one that draws with one of them needs it back. After the join look for each `var(--…)` that has no definition.
- `pins-on1/ring-geometry.json` holds hashes of `launch-shell.css`, `base.css` and `topbar.css`: make it again with `node scripts/pins-on1/capture-rings.mjs` (it needs Playwright) when a join changes one of them.
- `pins-perflean/c-js` counts the kept comments of the bundle (31 now). `docs/legal/third-party-inventory.json` lists each picture in a style by its hash: the retired pattern is out.
- Smoke rows: three left with the rules that they asked for, the new ones are `scripts/pins-lean1` (a-list 3, b-nick 6, c-float 7, d-chat 2): 8870 → 8884.
- `chat.html`: the floating date is one line beside the button to the newest message; `float-date.css` must stand after `message-bubble.css` (pin F7).

## 3 · Measurement of the floating date
`node scripts/pins-lean1/float-measure.mjs <html without it> <html with it> 50`, alone on the machine, about 25 minutes: part 2 of the brief. A change to `float-date.js` needs it again, with as many rounds (L500).

## 4 · For whoever comes next
- Not in this batch, seen on the way: `home.html` (its placeholder view, its own theme block, the name `homeOverlayLive`), the code scanning note on `wallet-shell.js`, the comment about `rn-once` in `illustrations.js`.
- A contact request in the chats list has its own sizes (18 / 14 on a phone); the list has 16 / 15 now.
- Windows: after a new nickname the row in the list waits for the next refresh; one line in `onUserDefinedNick`.

## 5 · Owed
- The walk `docs/walk-lean1.md` (4 cards, about 12 minutes) with the next join.
