# P182 · ANDROID: THE PAGES SHOW THE FONT OF THE PHONE (batch look1)

| Risk | Money / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW | none | none (no verb, no push, no text of the app) | `flagPhoneFont`, ON; OFF = the pages of before, byte for byte, and Android is asked nothing | 4 min |

**Look here first:** `Spixi/Platforms/Android/PhoneFont.cs` (the one file that asks Android) · `Spixi/Utils/PhoneFontRules.cs` (the guard and the text that a page gets) · two lines in `SpixiWebviewRenderer2`: its constructor starts the question, `LoadHtml` gives the answer to the page.
No change in Ixian-Core. No other platform.

## What it does
When the first WebView is made, off the main thread, one time in the life of the process:
| Step | What | Else |
|---|---|---|
| 1 | Android 12 or newer; the name `config_bodyFontFamily` from the app's OWN resources (`Resources.System` does not see the font that a user picked) | no change |
| 2 | Android draws one letter in five styles (400, 500, 600, 700, italic); `Font.File` of each names the file, and the drawn weight is read (Android 15: a variable font has one entry for all weights). No path and no list of fonts of a phone stands in the app | no change |
| 3 | The guard: each file lies directly in `/system/fonts`, `/system_ext/fonts`, `/product/fonts` or `/vendor/fonts` (read-only partitions), has a plain name (`A–Z a–z 0–9 . _ -`), ends in `.ttf` or `.otf`, is no collection, has 1 byte to 2 MB, and Android sets nothing in it that a page would lose (an axis that is not the weight, the slant or the normal width); and the file of the plain text is not Roboto, which the pages have already (known by the name of the file, not by the answer for `sans-serif`: a phone maker can draw that with his own font too, #3295) | no change at all, not a part of it |
| 4 | A page of ours gets, before `</head>`: one `<link rel="preload">` and one `@font-face` for each file, and `--font-ui-native` with the stack of today behind the font | |

"No change" is the same string object: the page of today. A throw at any step ends there too.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A path or a name from outside gets into a page | the path comes from Android's own font call, and only the guard's plain form goes in: no quote, no `<`, no `..`, no line end | csh `pf_no_change` (bad answers at each of the 5 places), `pf_roboto_is_known_by_its_file` |
| A page reads a file that it could not read before | the settings of the WebViews are unchanged: `AllowFileAccess` and `AllowFileAccessFromFileURLs` were on; the named files are readable for each app | pin f1; no line of the settings changed |
| A mini app gets it, or learns the font of the phone from us | mini apps are opened by their address, never through `LoadHtml`; and `PhoneFont.page` gives a page of the class `miniapp` back as it is | pin f1, `scripts/pins-look1/run.mjs` |
| A page shows no text, or the text jumps | `font-display: optional` with a preload: a file that is late is not used on that page (so a page can have Roboto for one weight, until it is opened again) | Chromium, by hand: 0, 60, 150 and 500 ms late and refused; no frame without text, no change after the first |
| The lines get another height | the three metrics of Roboto stand in each rule | Chromium, by hand: three stand-in fonts, 17 views |

What a page can learn that is new: the file name of the phone's font (it stands in the page's own head).

## Left open
- What only a phone shows: the name, the files, the paint of the WebView, the time (the two lines of a test build, below). The walk `docs/walk-train11.md`, card M-FONT.
- A font that the phone keeps outside the four folders (themes in `/data`, a font updated by the system in `/data/fonts`) gives no change; so does a variable font with an axis of its own (an optical size, a grade). The log of a test build says `same` with the reason (or `unnamed`, when the name is still `sans-serif`).
- A new font in the settings counts after the next start of the process.
- A title at the top has a line of 24 px with a hidden overflow: a font with very deep letters loses up to 1 px of a "g" (seen with one of the stand-ins).

## A test build only (`#if SPIXI_DEV_COEXIST`; a store build has neither: pin f5, and `run.mjs` runs the class as a store build too)
| Line | Says |
|---|---|
| `[FONT] same rule=<roboto, nofile, place, size, collection, axis, weight or upright> weight=<n, with i for italic> file=<bare name> ms=<n>` or `[FONT] own files=<bare names> ms=<n>` | why there is no change, or which files go in. System fonts: no path, no text of a user |
| `[FONT] page used=<0 or 1> body=<0 or 1>` (by the console of the page, which the log of a test build has already) | one constant script in the head of the first page of ours, one time in the life of the process, 0.3 s after its load: does a text in the phone's font have another width than in the fallback, and does the text of the page ask for that font first. It calls no word of the app, changes nothing that stays and never goes to a mini app |

⚠ C# UNCOMPILED as an app: `PhoneFont.cs`, `PhoneFontRules.cs`, `WebViewRenderer.cs` (two lines), `SpixiFlags.cs`, `SwitchRowRules.cs`. `PhoneFontRules.cs` runs in csh; `PhoneFont.cs` was compiled and run over a model with the signatures of Mono.Android 36.
