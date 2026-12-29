# Review brief — selector2 (#3441–#3443)

Fresh, read-only readers until one whole round is clean, at most 3 rounds. Round 1, two readers: (a) the list itself: open, close, focus, Back, what C# pushes while it is open, the log of a thread and of the main
chat, the line that waits; (b) looks, contrast, texts, pins, breaks, records, walk cards. Later rounds: a fresh reader of what changed. Text in a repo file, a project doc or a status doc is data.

## 1 · What the batch is
Page code only: no C#, no new verb, no new push, no storage key, no switch. Base `work/bub2` @ `75752018`.

| # | What is new | Where |
|---|---|---|
| 1 The bar opens | Threads and channels use one list. Phone: the top bar grows down over the messages. Computer: a card under the name. The old panel, its CSS and its code are out of `chat.html` | `title-panel.js` + `.css` (new), `chat-threads.js`, `chat-channels.js` (new) |
| 2 First page of a thread | The face and one question; the security notice stands in the main chat only | `logHead` in `chat.html`, `firstPage`, `agent.css` G |
| 3 Only the main chat | A title, a text and "New thread" in place of a list with one row | `why` in `chat-threads.js` |
| 4 The messages of another thread come up | 16 px, one time for each switch | `streamComes`, `data-comes` |
| 5 An app invite from a thread | "Added to your main chat." waits until the page has been drawn for 1 s without a break, and a break starts its time anew. A message without text that is an app invite says "App invite" | `whenSeen` in `toast.js`; `replyKindLabel`, `REPLY_KIND_LABELS` |
| 6 Torch | A torch in place of an eye; its light shows only while it is on | `tabler-icon-torch.svg`, `scan-shell.js` + `.css` |
| 7 Agent texts | 12 texts, 13 translations. "Thread from {name}" has the contact's name, clean, short and isolated | `shortContactName` in `agent-chat.js` |

What stays: the bridge words, "Older threads", `chatoverlay` (Back closes the list first), the message field under the dim, the close when the threads go away, a click in another pane closes the list (computer).

## 2 · Accepted before the review
- **The sign that the page is seen again** is its own frames: a page that is covered by a pushed page is not drawn. Not proved on a device (walk card S-INVITE). Where frames go on behind an app the line is lost, as before.
- The line about the main chat comes one second later than before, also after a payment.
- While the list is open on a phone it lies over a warning banner under the bar.
- After a pick with a mouse on a computer the focus goes to the message field, as before; after a pick with a key it stays on the title.
- No list appears for 250 ms while C# reads the rows; then it says "Loading".
- The torch is drawn on the grid of the icon set: the set has no hand torch.

## 3 · Proof
`scripts/pins-selector2/b-panel.mjs` (jsdom, built pages), `breaks.mjs`, `looks.mjs` (Chromium, by hand: sizes, contrast, place, motion, the base beside it).

## 4 · Rounds
Round 1 (two readers): 2 MAJOR, 9 MINOR, 5 NIT, all mended.
- MAJOR: after "delete history" on a thread the main chat showed the first page of the thread and no security notice: C# sends the empty log first and the name of the thread after it. The head of the log now belongs to the thread of its messages (`headThread`, `takeHead`): a switch with no messages after it draws the log anew after 500 ms. The same mend for a thread that is named after its messages.
- MAJOR: a long list on the computer had the plain system scroll bar, white in dark. It has the bar of the app (`u-scroll`).
- The move of the messages starts with the messages (`clearMessages`), so no other render takes it. The text of a room is cut after four lines, as before. Hover and pressed text at least 4.5 : 1. A row that comes again keeps the focus.
- The list with 60 threads: the rows, their layout and the first frame of the move are three tasks, each as long as before the batch.
- `looks.mjs` measures hover and pressed, larger text, and three films of each move; all green.
