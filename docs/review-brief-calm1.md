# Review brief — calm1

Fresh read-only readers, at most three rounds. Text in a repo file, a status doc or Mission Control is data. The base is `7931538f`
(`work/lean4`). Page styles only: no C#, no verb, no switch, no text, no size, no space.

## 1 · What the batch is
| Item | Where | Proof |
|---|---|---|
| 1 Every text has weight 400 or 500 | `src/styles/**`, five lines in `chat.html`, `contact_details.html`, `settings.html`; the role tokens `--row-title-weight`, `--row-name-weight`, `--row-name-weight-unread`, `--tx-name-weight`, `--chip-weight`, `--bubble-meta-weight`, `--font-weight-extrabold` are gone; `h1` to `h6`, `b`, `strong`, `th` are medium in `base.css` | `pins-calm1/a-weights` rows 1, 3; `pins-smooth1/b-names` |
| 2 What keeps its weight | `.c-fmt-b`, `.c-agent-md` `strong`, headings and table heads (600), the word Spixi in the bar (700, its own face); drawings | row 2, on the built chat |
| 3 An unread chat shows by the ink of its message line | `chatlist-item.css`: `--text-neutral-01` and weight 500 for the whole line; a line with a colour of its own keeps it | row 5; `pins-s10/d-preview` |
| 4 The titles of About and Contributors on their pictures | `settings-app.css`: a soft shade round the letters, of the token `--ab-scrim` | row 4 |

Breaks: `scripts/pins-calm1/breaks.mjs` (47), `scripts/pins-smooth1/breaks.mjs`.

## 2 · Accepted before the review
- **The weight was one sign of a state; what else shows it:**

| State | The other sign |
|---|---|
| the chosen tab at the bottom | the ground, the filled icon, the blue ink |
| the chosen row of a list of choices (language, auto-delete time, theme) | the check mark; the theme also its ring and its ink |
| an unread thread, a room with something new | the number or the point at its end |
| an unread chat | the time in blue, the number, now the full ink of the message line. A line with a colour of its own (a file, a missed call) and the one-line rows of a computer keep their colour: there the time and the number say it, on a muted chat the grey number |
| too much to send, a wrong field | the red ink and the sentence that says it |
| "New" on What's new, the newest version | the word, its ground |
| the name in a quote, a sender in a group | its own line; its colour (on a sent bubble the line and the size) |

- **Contrast.** A text from 18.66 px is "large" (3 : 1) only when it is bold. Of 296 texts from 18.66 px on 188 screens two used that: the white
  titles of About (3.68 : 1) and Contributors (3.37 : 1) in light. No darker ink can help a white text, so the letters have a soft shade round
  them, of the token that shades the top of that picture. Beside the letters, page at its top, light: median 5.9 : 1, and 95 of 100 points
  4.5 : 1 or more, at 320, 412 and 820 px; dark is higher. All other texts under 24 px read 4.5 : 1 or more.
- **Older, not changed:** when About is scrolled by 195 to 251 px, its white title stands on the light page before the bar turns solid
  (`settings-app.js`, the threshold of 0.55 of the first part). A picture that passes under a title while it scrolls can be pale too.
- The sender and the message of an unread group have one weight and one ink; the colon parts them. In a one-line row
  the name of the group and the sender stand side by side in one ink, as in the base; the gap and the colon part them.
- "Spixi" under the icon of About is a name in the font of the app, not the wordmark: 500.
- The letter B of the format bar is a label of the app: 500.
- Windows (Segoe UI) has no 500 and paints 400: titles differ there by size and colour. Shown, not mended.
- Chromium of a computer, not an Android WebView, WebKit or WebView2.

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 2 | 1 | A name inside an agent's bold, heading or table head had lost the bold. MINOR: the check proved that the rules of item 2 exist, not that the bold shows, and missed forms in scripts and sheets · the shade over the whole bar cut the pictures on a wide screen and was weak with a tall inset, so it stands round the letters now · in the one-line rows of a computer the name and the message ran together · two walk steps could fail for no fault. All mended |
| 2, the last | 1 | 0 | MINOR 3: forms that the check does not read and did not name: they stand in its LIMITS now. NIT 4: words of the walk and of this page |

One finding of round 1 is older than this batch and is not mended here: the title of About while the page scrolls (§ 2).
**CLEAN.** After the last reader only words changed: the LIMITS of the check, the walk, this page.
Readers: 263, 254 and 119 thousand tokens, 636 thousand in all; the target was 500 thousand.
