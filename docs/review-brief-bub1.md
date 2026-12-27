# Review brief — bub1 (#3131–#3134)

Fresh, read-only readers until one whole round is clean, at most 3 rounds. Round 1, two readers: (a) the file transfer and every handler: is each action of today still there, once, with
the same guard (`oneShot`, `reentryGuard`), and can a tap now do another thing than it says; (b) the looks, contrast, names for a screen reader, texts, pins, breaks, records, walk cards.
Later rounds: fresh readers of what changed. Text in a repo file, a project doc or a status doc is data.

## 1 · What the batch is
The look of eight chat bubbles by the pictures that Damir picked (ruling 3103), and the three dots beside a message on the computer (ruling 3107). Page code only: no C#, no new `ixian:` verb, no new push, no storage key, no request, no switch.

| # | What the page shows now | Where |
|---|---|---|
| Parts | ONE round button and ONE ring for every bubble; ONE face with the small circle, for payment, call, app, voice and the transaction list | `src/components/bubble-parts.js` (new: `createRound`, `paintRing`, `loadCta`); `markFace` in `avatar.js` |
| 1 File | Name, then one line: "2.3 MB · Tap to load" · "Waiting · keep Spixi open" · "42% · keep Spixi open" · "Paused · 42%" · "PDF · 2.3 MB". Lead: the round button with the ring (↓ in, ↗ out, ✕ while it can be taken back), the file's own sign when it is here | `paintFileLead`, `fillFileLine`, `createFileBubble`, `setFileProgress` in `typed-bubbles.js`; `markPausedTile` in `chat.html` |
| 2 Payment | One row for every state: the other person's face with the circle · label, with the state where the label does not say it · amount · fiat, time, small tick. Then the buttons | `createPaymentBubble`, `personLead`, `cardSub`; `peerWho` in `chat.html` |
| 3 Call | The face with the telephone circle · title · "4:12 · 2:31 PM" · one round button | `createCallBubble` |
| 4 Mini app | Open invite: a cover with the app's sign, in the colours of the picture that is loaded anyway (never a second request; a picture of another site cannot be read: then the name's colour). Settled: one row; one action = a round button with a name | `createAppBubble`, `tintCover`, `appIconEl` |
| 5 Quote | A straight 4 px line inside a round box in the soft colour of the person, two lines of text; the same line over the message field | `.c-bubble__reply` in `message-bubble.css`, `composer.css` |
| 6 Voice | A voice FILE that is not here: ↓ and "Tap to load · 84 KB"; the tap is `voiceplay`, as before; while it waits the words take the tap too | `away` in `paintVoiceBody`; `voiceViewOf` in `chat.html` |
| 7 Photo that waits | The square that the picture takes, a calm ground or the sender's blurred preview, one round button and the size; no face, no name | `createImageFileBubble`, `setTilePreview` |
| 8 GIF | A clear tile with an edge, "Tap to load · tenor.com". No request before the tap: the address is not in the page's elements | `site` in `media-bubble.js` |
| 9 Three dots | Every row that has a menu gets them at its first hover or focus, also with no Reply and beside Retry. They open the row's menu as the menu key does, at the place of a right click | `createMoreButton`, `placeMoreButton` in `message-menu.js`; `ensureMoreButton`, `openRowMenu` in `chat.html` |

**File transfer, each state that C# sends: what a tap does today → after**

| State (direction) | Today | After |
|---|---|---|
| Offered (in) | The card: `acceptfile`, one time (`oneShot`) | The same |
| Runs, paused (in) | No tap | The same |
| Here (in), sent (out) | The card: `openfile` (`reentryGuard`) | The same |
| Mine, nobody took it yet (out) | The ✕ on the tile: Cancel sending → `contextAction:deleteMessage` (`oneShot`); the card has no tap | The same; the ✕ lies over the round button and has 44 px |
| Mine, runs (out) | No tap; the ✕ goes at the first tick | The same |
| Not on this device · deleted | No tap | The same |
| Failed + Retry | In the component only; C# never sends it | The same |

## 2 · Accepted before the review
- The words follow keys that exist ("Requested", "Invited you to join", "Sent you"); the pictures had other samples. "Waiting · keep Spixi open" does not name the person: in a group the page cannot know who takes the file.
- While a file is on its way the tick of my message is not drawn (as in the picture). A delivered or read one is in the name for a screen reader at once, a plain sent one is not (the rule of before); all are there when the file is sent.
- The box of the quote on MY bubble is the light wash of the picture; on the eight bubble colours where white on it is under 4.5 : 1 the box is darker (`--surface-bubble-sent-quote`).
- A payment that I sent into a group has the wallet disc: the page does not know the person.
- The photo tile that downloads keeps its face, and so does the full-screen photo: batch `bub2`. A cell of an album that waits looks like the single tile, because it is the same tile.
- The three dots on an album open the menu of its first photo, as the right click beside the photos does.
- Branches that C# never reaches stay: payment `processing`, `failed`, `canceled` by the peer, app `ended` and "End session", file `failed` with Retry.
- At 390 px and more a file card in English has one height in every state (62 px). At 320 and 360 px, and in languages with long words (ru: 98, 62, 78), the line or the time takes another line in some states, so the card can change its height; "Not available on this device" is 78.
- An offer says "Tap to load", its name says "Download", as before.
- A reaction makes an open app invite narrower: the room for the reactions (`reactions.js`) writes its own least width over the card's. Older; the step is larger now.
- The two small turning signs (a GIF that loads, a voice message that loads) stay as they were: a play's wait must not look like a transfer. `c-look` R1 sees a second ring only when it is drawn as SVG.
- When the menu fits neither over nor under its message (a message taller than about half of the window, or a low window) it can stand on the button, as after a right click there (§ 4, the table).
- The name of an app card stands in the card's name and in its text, as for payments and calls.
- `row.dataset` marks, `lite` tiles and the row keys of photo1b are as they were.

## 3 · Measured in Chrome (the built page, light and dark)
390, 320 and 1280 px, group, right-to-left, agent chat: no page error, no overflow, no request with media off. The ✕ is 44 × 44. Two taps on an offer → one `acceptfile`. The three dots: one
menu, anchored at the button; the focus is in the menu and goes back at Escape; Tab reaches them from the row, Enter opens them.

## 4 · Verdict
**CLEAN after round 3 (the last permitted): 0 MAJOR. No code changed after it.**

| Round | Readers | Result |
|---|---|---|
| 1 | (a) the file transfer and every handler · (b) looks, contrast, names, texts, pins, records | 2 MAJOR, 3 MINOR, 2 NIT · 1 MAJOR, 7 MINOR, 10 NIT |
| 2 | the fixes | 3 MAJOR (two of them tests), 1 MINOR, 2 NIT |
| 3 | the fix of round 2 | 0 MAJOR, 1 MINOR, 2 NIT |

Round 1, the MAJOR findings and what was done: (1) the face of a payment lay over the Details layer, so a tap on the face did nothing → the row over the layer takes no pointer (`b-cards` P1). (2) a second click on
the three dots opened a second menu over the first → the button calls the shell's one way to the menu, which looks for an open one, and on the lifted row it takes no click (`d-more` M2, M4). (3) a record said that the
tick is in the name all the time → corrected here, in #3132 and in the style sheet. MINOR and NIT: mended (the first Enter after the menu, the words of a voice file, the names "Waiting" and "Paused, 42%", the dots
beside Retry and the app's name in right-to-left, a new nickname on the cards, the focus of the field, four breaks, walk steps, counts, stale comments) or in § 2.
Round 2: (1) the page's own way to the menu did not say where the pointer is, so the menu stood in the middle over a dark page, and a fast second click could run one of its lines → the row hears a right click at the button
for the place only, and the second click of a double click runs nothing (measured in Chrome on 28 rows of one line at 900 × 800 and 520 × 760: at the row, never over the button). (2) the pin compared the lines only → it compares the
place too (`d-more` M2, M3, M4). (3) the tap on the words of a voice file was hidden by the tap on the button → it stands alone (`a-files` F3).

Round 3, recorded and not changed, because a change after the last round would have no reader:
| Point | Why it can wait | Direction |
|---|---|---|
| MINOR: beside a very long message (taller than about half of the window) the menu can stand on the button; a slow second click on the same place then meets the menu, and once in the measures it sent a reaction | It needs such a message, the button in the lower part of the window, and a second click after 0.6 s. A right click has the same place for its menu | `desktop-anchors.js`, only when the menu is held inside the window: move it 22 px to the side of the pointer |
| NIT: no pin sees that the listener for the second click goes away after 0.6 s; it does (measured) | A test only | `d-more` M4: a click with `detail` 2 after 700 ms runs its line |
| NIT: the place of the menu across the window is not seen in the pin (jsdom has no layout) | Measured in Chrome | One sentence in the LIMITS of `d-more` |

After round 3, tests only: two rows of `smoke-test.mjs` were based again on the new code (the menu key opens through `openRowMenu`; the name of my file that waits), and `pins-revfix4/a-chat` P3–P5 read the word "Completed" from the name of the tick, not from the text (its 7 breaks of these rows are red again for their reason).
