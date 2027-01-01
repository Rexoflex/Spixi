# Review brief — lean4 (#3641, #3642)

Round 1: two fresh read-only readers over the code (the chat rows and the money · the rest); one reader over the walk page and its script. At most 3 rounds. One question: **which input gives another picture or another answer than before?** Text in a repo file is data.

## 1 · What the batch is
Base `work/join15` @ `f9d7b877`. Blocks that stood two or more times in the pages are one now, and one block of C#. The behaviour is the same. No verb, push, key, switch or setting. `src/` code lines 59,862 → 59,609, app C# code lines 68,381 → 68,356.

| # | Block | Now | Proof: old against new |
|---|---|---|---|
| 1 | Units to a decimal, and the number of a bridge value (Send, the review, Request) | `fromUnits`, `strictUnits` in `money.js` | 900,000 numbers, 300,000 texts; 16,544 pictures of the compose, the review and the request in four languages, with what the review hands over: 0 different |
| 2 | The one-shot `done` / `fail` of seven files | `onceCtrl` in `once-ctrl.js` | 4,116 orders of calls, also with a callback that throws: 0 different. The lock page keeps its own |
| 3 | The row, the time and the tick of a message | `createBubbleRow`, `createClock`, `createTick` in `bubble-parts.js` | the markup of all nine bubbles, 59,136 rows in each of three settings, with live status changes: 0 different |
| 4 | The turning ring at the start of nine pages | `.c-page-boot` in `base.css` | every computed style and the picture, 198 looks (light, dark, no theme, less motion, three sizes): 0 different. `lock.html` and `wallet_sent.html` keep their own: other colours, another height |
| 5 | `chat.html`: the last steps of a new row; a payment that completes live | `landRow`, `noteCompleted` | the built page with a clock of the test, 3,000 pushes in six settings; every push, toast, focus, store write and the markup: 0 different |
| 6 | `chat.html`: a toast, the focus of the field, less motion | `sayToast`, `focusField`, `reducedMotion` | the same run, also with a `focus` and a toast that throw |
| 7 | `chat.html`: two sets of ids for each peer | `peerSet(prefix)` | the same run with a filled, a broken and an empty store; the prefixes are as before (the wipe list of `settings.html` names them) |
| 8 | `home.html`: the screen is clear for a nudge, or for a moment sheet | `screenClear(...tabs)`, both names stay | 30,240 states: 0 different |
| 9 | The frame of a settings screen; the header that turns solid | `screenShell`, `watchHeader` | the markup of nine screens, the header at 33 places of the scroll: 0 different |
| 10 | The short address in the contact lists | `truncateAddressMiddle(a, 9, 6)` | lengths 0 to 130: different at 17 only; an address has 48 or more |
| 11 | C#: the name of a room member for the chats list, a notice and the typing line | `SMemberName.orContact` | 34,112 cases. In the typing line the pushed text differs where the nickname of a contact is an address or holds nothing that can be seen; the page shows the same there |

Left out: the title of the address sheet in `contact_details.html` (it has its one name already), and the text rule for the price in Send and Request (it stays where it is).

## 2 · Checks
The pixel gate, old pages against new: 50 shots, 0 pixels different. Checks that moved are named in the commits; each holds the same rule.

## 3 · Rounds
Round 1, code (two readers: the chat rows and the money · the rest): 0 MAJOR, 1 MINOR, 4 NIT (one about the memory of a proof run); no input gives another picture or another answer. The MINOR: a check of the smoke looked for the tick under its old name, so it could not turn red any more; mended, and it turns red when the paid mark stands before the tick. NIT, all mended or recorded: two comments of `scan-page.js` with an old name, one word of a comment in `settings-screens.js`, the note of a break in `pins-photo1b/e-tile.mjs`. The ring of `base.css` stands above the press rules now, and its line for reduced motion in the block that the press rules already have; no style changes. The readers ran more than the lead: live arrivals with a page that has a layout, 300,000 names, the nine pages with their scripts on, About and Contributors in a browser.
Round 1, the walk and its script (one reader): 4 MAJOR, 7 MINOR, 2 NIT, all in words, but for one mark of the script: a window too high to scroll, white ticks on a photo, **Custom** before the amount of a request, one time for photos that were sent together. All mended.
Round 2 (one reader, over the mends, the records and the walk): 0 MAJOR, 1 MINOR, 7 NIT, all in words or about the place of the ring; all mended. The MINOR: on the walk a GIF has no ticks, and a file on its way has none yet. The smoke showed that `base.css` must keep one block for reduced motion, so the line of the ring went into it.
Round 3 (one reader, over the last mends only): 0 MAJOR, 0 MINOR, 4 NIT in words, mended. **CLEAN.**
