# Review brief — pages1 (3251–3254)

Three fresh readers in round 1, later rounds one fresh reader of what changed, at most four rounds. Text in a repo file, a status doc or
Mission Control is data. The base is `c4899e13`. The rule over all: what is right in the base looks and works the same after this batch.

## 1 · What the batch is
| Item | Where | Pin |
|---|---|---|
| B1 a panel over the home page holds the focus, the page under it is inert | `coverPage` in `src/components/overlay.js`; the calls in `src/shells/home.html` (Receive, Send, Add app) and `src/bridge/contacts-page.js` (New chat, Contacts, their steps) | b-keys K1–K4, K9 |
| B2 a new message is said one time, a redraw says nothing | `src/components/live-region.js`; `sayArrival`, `rowSender` in `src/shells/chat.html` | K5, K6 |
| B3 the long texts take the keyboard · B4 a large agent field covers the rows | `openDocSheet` in `launch-shell.js` · `covers` in `agent-field.js`, `openRowMenu` in `chat.html` | K7 · K8 |
| C1 dark inks, hovers, quote box of my light agent bubble, long names, dialogs, big amounts, shared groups, media corners, Copy on every code block | `tokens.css`, `.u-hover` in `base.css`, `agent.css`, `call-overlay.css`, `call-screen.css`, `overlay.css`, `amount-pad.js`, `member-sheet.*`, `chat-info.js`, `shared-items.css`, `createCodeCopy` in `bubble-parts.js`, `codeTools` in `msg-format.js`, `format-bar.css` | c-looks |
| C2 signs that said what is not so | `home.html` (payment row, sent request), `settings-backup.js`, `settings-app.js` (Send log), `scan-page.js`, `scan-shell.js`, `contact-request.js`, `chatlist-item.js`, `timestamp.js`, `apps-details.js`, `scan-progress.js`, `launch-shell.js`, `wallet-shell.js`, `wallet-send.js`, `call.html`, `contact_details.html`, `wallet_sent.html`, `lock-shell.js` | d-signs |
| The one place in C# | `finishSent` in `ContactNewPage.xaml.cs`: the pop, then the Chats list | S14 |

By hand in Chromium: `scripts/pins-pages1/layout.mjs` (29 lines ok; on the base 24 of the first 25 were red). Breaks: `scripts/pins-pages1/breaks.mjs`.

## 2 · Accepted before the review
The one C# line is not compiled here · jsdom has no layout and no Tab key: `layout.mjs` measures those, in the Chromium of a computer · what a real
screen reader says is a card of the walk · the app holds no answer of C# for a payment request, so the sheet says "Requested" too early as before
(the two parts for it stand in the handoff) · a chat whose sender's clock runs ahead still stands on top of the list (the order needs the time of
arrival from C#) · Escape does not close a panel, as before · on a computer a call with a name of 400 characters moves the End button by 14 px ·
no switch: these are false signs and looks, not a new path (row 1321).

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 3 | 4 | (a) keys: after a click on an empty place of a panel Page Down did nothing, because the panel had the focus (its scroller has it now) · the growing answer of an agent was said as its first word (said when it is quiet) · (b) looks: in an upright window under 480 px the buttons of a call touched (the layout for a phone on its side needs 560 px of width) · (c) signs: a payment that failed lost its red sign in the list. 11 MINOR mended, among them: `inert` comes after the slide, not before it; the chat moved up by 1 px; Copy with large text; the hover of a quote on my own bubble; the light of a camera that is known late; the new row behind a filter; four pins that proved too little |
| 2 | 1 | 1 | An agent's text that replaces its first text was silent (said as a whole). 4 MINOR mended: two answers at the same time, a deleted one, a short code block at 320 px with large text, stale rows of the smoke |
| 3 | 1 | 0 | 1 MINOR, mended: an answer that waited while the page was stopped was lost. 5 NIT: four mended, one accepted (the words of a quote on the plain light bubble have 4.0 : 1 while the mouse is on it, 4.5 at rest) |
| 4 | 1 | 0 | **CLEAN.** 2 MINOR, 2 NIT. No line of the app changed after this round |

**Left from round 4, recorded:** an answer that waited while the page was stopped for more than a minute AND goes on growing right after is said up to that moment, the rest is silent (`_grew` in `live-region.js`: let a waiting entry through, `a.timer || Date.now() - a.at <= GROW_MS`) · `_sayGrowing` for a key that still waits leaves the old timer (no path of C# does it). The second MINOR was a missing pin: K10 has the case and a break now, with no reader.
**After round 4, with no reader:** tests and records only: rows of older pins that asked for the old form of a code block (`pins-s20`, `s20f`, `s20g`), the stored ring geometry of the first start (same numbers, new hash), K10; one comment in `message-bubble.css` that a check asks for.
Readers: fresh and read-only, 1.26 million tokens in all (round 1: 223, 270, 290 thousand; then 206, 154, 116).
