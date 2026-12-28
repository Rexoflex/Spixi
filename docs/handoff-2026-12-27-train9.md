# Handoff — merge train 9 (`train9`), 2026-12-27

## 0 · State
- `work/train9` = `work/train8` @ `5edb05d4` + two `--no-ff` merges: `work/bub1` @ `bb2ba2bf`, then `work/ag3` @ `9e668894` (#3221), then one commit for a race in a test (§ 2) and one commit of records with the walk sheet. Nothing is merged into `redesign/frontend`; nothing ran on a device.
- Numbers: no run has the line CLEAN: the full smoke ran two times with 8636 rows, each time one red row, another one each time, and each is green alone; so every row was green in one of the two runs. Run 1: `pins-s6b/reply` (the three dots), a race in the test, mended (handoff § 2). Run 2, on the pushed code, with break suites running beside it: `fixb4` 1 (d), one of 14 languages of the welcome page had no slides when the test looked, as when the page loads too slowly (not proven; the module alone: 3 of 3 green; no change made) · CSH `pass=1459 fail=0` · the `--check` gates · `cs-syntax-check` · size PASS (app C# code lines 67,355, switches 71) · gate-diff MISSING 0 (35 items, 35 rows) · isolation check OK.
- ⚠ C# UNCOMPILED: `Spixi/Utils/SpixiFlags.cs`, `SAgentChat.cs`, `AgentChatRules.cs`, `SwitchRowRules.cs`. Train 8 alone was compiled for four targets on the PC.

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| `bub1` | 19 (20 new, one retired) | 0 | 0 | 0 |
| `ag3` | 26 | 2 | +13 | +1 |
| Sum (with train 8: 8591 · 1457 · 67,342 · 70) | 45 → 8636 | 2 → 1459 | 67,355 | 71 |

## 2 · Values made again for the joined tree (one time each; no rule changed)
| File · name | `train8` | `ag3` | Joined |
|---|---|---|---|
| `pins-fixb1/g-sparekeep` · `FLAGS_FROZEN` (`SpixiFlags.cs`) | `801a64360858…` | `7f723250bd4b…` | `e844571ce764…` |
| `pins-mediagate/b-page` · b3, the classes after `MediaAutoFlags` | …ProofStart, AgentLook, AgentFormat | …PushRow, AgentLook, AgentFormat, AgentField | …ProofStart, AgentLook, AgentFormat, AgentField |
| `pins-ag2/a-cs` · a2, the lines after the agent switches | …AgentFormat, ProofStart, `bool dev` | …AgentFormat, AgentField, `bool dev` | that of `ag3` (`ProofStartFlags.read()` stands before the agent lines now) |

One test mended, no value and no rule: `pins-s6b/reply` (the three dots). A fast run clicked the dots while the menu of the step before was still closing, and no second menu opens over an open one; it was red in the first full smoke, and by chance on `work/bub1` alone too. The test waits until that menu is gone (at most 1 s), and is red again when the dots open nothing.

## 3 · For the next sessions (`agt`, `bub2`, `pages1`)
- **Free characters:** `chat.html` 1,025,528 of 1,039,360: 13,832 free. `index.html` 733,051 of 733,184: 133 free.
- **`chat.html`, gone:** `ensureReplyButton`, `placeReplyBtnInDom`, `replyButtonLabel`, `replyBtnOf`, `carryReplyHover`, `repaintVoiceFaces`. **In their place:** `ensureMoreButton` (made at the first hover or focus of a row), `moreBtnOf`, `carryMoreHover`, `repaintFaces` (voice rows in place; a card with a face means `renderLog`). **New:** `openRowMenu` (the menu key and the three dots), `peerWho`, `ofPeer`. `createMoreButton` and `placeMoreButton` are in `message-menu.js`.
- **`composer.js`:** the height of the field is one answer, the form (`setComposerForm`, `shrinkComposer`; `CHAT_FORM` for every chat, `agent-field.js` for an agent chat). `syncAction` is unchanged and is the one place for a later Stop.
- **`syncChatOverlay`** counts a large field too (`isFieldLarge`): Back makes it small first.
- **`agent.css`:** a new thing on an agent's row reads `--bubble-row-inset`. The three dots there are placed by one rule (`.c-bubble-row__more`), not by the measured place. The colours of a quote come from `message-bubble.css`; one light rule sets `--reply-line` for my own bubble.
- **`SpixiFlags.cs`:** `AgentFieldFlags` stays the last class; a new class goes before `AgentLookFlags`, and its `read()` line before `AgentLookFlags.read()`.

## 4 · Review
All readers: fresh, read-only. Round 1, two readers. (a) the joins, the hovers and N51 (never read before): 0 MAJOR, 2 MINOR, 4 NIT, none made by the merge. It proved that no hunk of a side is lost or doubled, that the reads of the switches do not depend on their order, and that the shipped hover rules are right in light, dark and on touch. (b) the values, the records, the walk: 1 MAJOR (two steps of a walk card expected the small field while it was large), 4 MINOR, 7 NIT, none in app code. All points of (b) are mended. Round 2, one reader over the mends, the test and the records: 0 MAJOR, 0 MINOR, 5 NIT (words of the walk and of this list), mended in the reader's words. CLEAN at round 2. After it only those words and the numbers of the last runs changed.
**Listed, not mended (the train builds nothing); for the next page batch:**
1. MINOR, `bub1`: in an agent chat in the light theme the box of a quote in MY OWN bubble is nearly gone (1.03 : 1; before 1.14 : 1). `--surface-bubble-sent-quote` is resolved on `:root`, so the value that `agent.css` gives `--surface-wash-on-hero` does not reach it. Mend: `--surface-bubble-sent-quote: rgba(255, 255, 255, .6)` in the light rule of `agent.css` that sets `--reply-line` (computed: box 1.14 : 1, name 5.59 : 1). No pin sees it: `bub1` `c-look` Q2 does not test the bubble of an agent chat.
2. MINOR, `ag3`: a large field on a phone becomes small by itself when a message comes, while the focus is on a row of the log and not in the text (`onFocus` in `agent-field.js`; a rebuild focuses the row again). Mend: at the change to large take the focus off a control outside the slot.
3. NIT, older: Shift+F10 over a large field opens the menu of a row that the field covers (`chat.html`, the menu key).
4. NIT, `ag3`: `pins-ag3/d-hover` stays green when the pressed rule stands before the hover rule, when a later rule takes it away, or when a hover outside the mouse query hangs on `data-agent-chat`. The shipped rules have none of these.
5. NIT: comments that name the old parts (`agent.css` line 165, `tokens.css` 556 and 1039, `chat.html` 6137, `pins-s7b/strip` 100, `pins-s8p/v-face` 11, and more in `pins-s6b/reply`, `pins-s9/b1-a11y`, `pins-s7b/fab`, `pins-s20/f-strip`, `pins-s11/g-album`), and "click the reply arrow" in `docs/walk-ag3.md`, `docs/walk-train8.md` and `docs/walk-revfix4.md`.

## 5 · Owed
- The compile for four targets, then the walk `docs/walk-train9.md` (13 cards, about 60 minutes; the walk of train 8 first). The iPhone card later.
- The open questions of `bub1` (three) and `ag3` (three findings) stay with their status docs; the train answers none.
