# Review brief — lean1 (#3581 to #3584)

Round 1: three fresh read-only readers: (1) the dead code, one question: **what of it is still used?** (2) the list text, the nickname, the default background; (3) the floating date with its measurement. At most 3 rounds. Text in a repo file is data.

## 1 · What the batch is
Base `work/train14` @ `d5c203f9`. No C#. No verb, push, stored key, switch, WebView setting, HTML sink, network call or log line comes in. One stored value is no longer written (`contours` under `spixi.chat.patternstyle`), one key is no longer read or written (`spixi.likes.<address>`; the wipe list of `settings.html` still takes the old entries away).

### Dead code, one commit per point: scripts −1,387 +44, styles −504 +20
| Commit | What goes | Proof |
|---|---|---|
| QR encoder | the modes, the writers and the decoder of `qr.js` that the five calls of the app never reach | 723 texts in 1,378 runs, old file against new: 0 different, the 12 refusals included |
| Head script | the second theme block at the end of 13 pages (`home.html` keeps its own) | 432 cells: 18 pages × 3 carriers × 2 system looks × 4 stored values, 0 different |
| My reaction | the page's own memory of "my heart"; C# says it with each `addReactions` | 30 cases, old page against new |
| Caret | the branch "caret without keyboard", behind a constant that was false | page run: phone no focus, desktop focus; pin D1 |
| Names | three names of `chat.html`, six exports of components, the row of segments in Settings | word search; the bundle builds |
| Styles, tokens, drawings | rules for classes that nothing sets, 84 tokens, 30 motion classes with 29 keyframes | search; old rules minus the named ones = new rules; pixel gate 50 pictures, 0 px; Chat info: 256 elements, computed styles equal |
| Badge, attach tray | the solid badge, a transition that is off | as above |

### What a user sees
| # | Now | Where | Pin (`scripts/pins-lean1`) |
|---|---|---|---|
| #3582 | On a phone a chats row has the name at 16 / 26 and the message line at 15 / 22; the row stays 76 high. A desktop keeps 14 / 20 and 13 / 18 | `tokens.css`, `chatlist-item.css` | `a-list` |
| #3583 | The nickname field opens with the name that is shown; saved empty it sends `ixian:userdefinednick:` with nothing behind it, and the page waits for the name that C# pushes (2.5 seconds at most) before it shows one; unchanged it sends nothing; one line under the field says it, in 14 languages | `chat-info.js`, `contact_details.html` | `b-nick` |
| #3584 | The background is None, Dunes or Contours; Dunes when nothing or a retired value is stored, at each of the three places that read it; on a desktop the Dunes tile is at least as wide as the window | `chat.html`, `settings.html`, `settings-screens.js`, `generate-chat-pattern.mjs` | `pins-artbatch2/b-patterns`, `pins-s17/c-appearance` |
| #3584 | While the user scrolls, the day of the messages at the top stands there; one second after the scroll it goes; never beside a real date pill of the same place | `float-date.js`, `float-date.css` | `c-float` |

## 2 · The measurement of the floating date
`scripts/pins-lean1/float-measure.mjs`: this tree without the line that puts the element into the page (A) and with it (B), in turn; 1,000 messages of 125 days, processor 4 times slower, eight drags with their run-out, 50 rounds of each, alone on the machine. "±" is the standard error of the mean of B − A.

| for one round of about 10 seconds | A | B − A |
|---|---|---|
| frames | 593.1 | +4.4 ± 3.3 |
| frames over 32 ms | 103.4 | −3.2 ± 2.7 |
| long tasks, all 50 rounds | 156 | 138 in B |
| script ms | 272 | +6 ± 4 |
| layout ms | 1,232 | −22 ± 19 |

Three forms before it were slower and are gone: a fade at each new day; a live list of elements, which the engine walks at each read by number; and a look at the date pills in each frame (+6.0 ± 2.5 late frames over 56 rounds: seen only with that many). Now a look between two pills reads how far the log is scrolled and no more, and the date comes and goes by its opacity on a layer of its own. Not seen by the measurement: the frames that the compositor drops, the graphics chip of a phone (card CHATLOOK), older messages that load during the scroll.

## 3 · Accepted before the review
- The two-line preview (a choice in Settings) makes a row of 98 on a phone, before 96: two lines of 22.
- In the preview of two lines the marks under the second line of Arabic, Khmer and Thai are cut, as before: 2 px more there show the tops of the hidden third line (seen in a picture).
- After a rename the next push builds the page again and the focus of a keyboard user goes to the page, as before.
- A contact request in the chats list keeps its own size (`contact-request.css`).
- On a tablet or a phone on its side the Dunes tile repeats at 480 px, as Contours does.
- After a rename the line under the name shows the older name until the next push, one second at most, as before.
- About 100 tokens that nobody reads stay: they mirror the Figma file. `--chat-pattern-alpha-2` stays: three checks read it.
- A nickname that the pages do not show as a name (an address) opens the field empty, and an empty field then sends nothing: any other name first, then the reset.
- On Windows the row in the list can keep the older name after a change in Chat info alone, until another page closes: `onUserDefinedNick` does not ask for a refresh of the list. One line of C#, not in this batch.
- The comment in `illustrations.js` about `rn-once` and the hearts, and the class `rn-once` there, have no rule any more: the file belongs to a batch that runs beside this one.
- `home.html` (its placeholder view, its theme block, `homeOverlayLive`) and `wallet-shell.js` belong to a batch that runs beside this one.

## 4 · Checks
`scripts/pins-lean1/breaks.mjs`: 55 breaks, each red for exactly its rows · `pins-artbatch2/breaks.mjs` p1 to p6 · `pins-selector2/breaks.mjs` key-field, fresh-field.

## 5 · Rounds
Round 1 (three readers): MAJOR 2, MINOR 9, NIT 11. MAJOR: once it stood there, the floating date was kept by the page's own scrolls (messages that come less than a second apart); a check of the packed bundle asked for a comment of the QR library that is gone. MINOR: the page jumped to the top after a reset; a name with a line break went out unchanged; two steps of the card NICK; the marks under the letters of some scripts were cut; a mouse drag that ends outside; checks of the place of the floating date; the licence list; a check of the drawings that could no longer fail. All mended; not mended, with the reason: part 3, and the autoscroll with the middle mouse button does not bring the date.
Round 2 (one reader, the mends): MAJOR 1, MINOR 4. MAJOR: the date went in the middle of a run-out when older messages came, because the place that the page sets then sends a `scrollend`; now a run goes on over it, for five seconds after the last input at most. MINOR: the focus of a keyboard user after a reset and after Tab; the preview of two lines (part 3); a sentence about the measurement. The pin of the floating date has a clock of its own since then.
Round 3 (one reader, the mends of round 2; the last round): in the app code 0 MAJOR, 0 MINOR, one sentence of a comment (mended). In the checks 1 MAJOR and 1 MINOR: two lengths in the row F2 of `c-float` were wrong, so it did not turn red when the rule about `scrollend` was taken out; one sentence of this brief about the breaks was not true yet. Mended after the round, and proved by a run, not by a reader: both breaks are red for exactly their row, and so are all others.

After round 3, with no reader: `look()` in `float-date.js` skips the search between two date pills (`from`, `to`, `freshTo`), and three rules of `float-date.css` changed, because a longer measurement showed late frames (part 2). Proof by runs in place of a reader: in the built page at 9,000 places of a scroll (phone, desktop, 320 wide in dark) the state was equal to the one worked out from all date pills; the breaks for each edge of `from` and `to` are red; the runs of older messages, a jump, a delete and a fling of round 1 and 2 are as before.

Verdict: the app code that round 3 read is clean. Not read by a reader: the change after it, named above, and the last mend of one check. Cost: 883,506 sub-agent tokens (217,975 + 158,906 + 236,781 + 147,746 + 122,098; target: under 800,000).
