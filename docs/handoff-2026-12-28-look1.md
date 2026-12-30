# Handoff — look1, 2026-12-28

## 0 · State
- `work/look1` on `work/train10` @ `13b9352f`: two commits, one for each part, so that one can leave without the other, then the records. DECISIONS #3291–#3294 (#3295–#3300 stay empty) · L473 · packet P182. No verb, no push to a page, no text of the app, no page limit raised. No change in Ixian-Core.
- **C# UNCOMPILED by the app's project:** `PhoneFont.cs`, `PhoneFontRules.cs` (new), `WebViewRenderer.cs` (two lines), `SpixiFlags.cs`, `SwitchRowRules.cs`.
- Numbers: 8663 smoke rows in one full run, 1 red: `pins-s20f/l-slides`, which names a scene by its number of shapes (32 → 35: each badge has one shape more than the line had); the value is made again and the module is green alone, the full run was not repeated · CSH `pass=1490 fail=0` (1482 + 8) · app C# code lines 67,637 (+108; the guess was 120) · switches 72 · the shared script +303 bytes · breaks: 45 of 45. Review: `docs/review-brief-look1.md` § 4.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Android: our pages show the font of the phone (`flagPhoneFont`, ON) | `PhoneFont.cs`, `PhoneFontRules.cs`, `LoadHtml` of the renderer | #3291, #3292 |
| Welcome screen 1: the picked colours | the constant `welcomeLayer` | #3293 |

## 2 · For whoever comes next
- **The join with `agt` / `pages1`:** the fifteenth Developer row moves values in 17 pin files (and one hash more) and 5 C# tests (the list: review brief § 1). If the other side has a new row or switch too, take both and count on; the rows are read from the end of the list. `SpixiFlags.cs`: both classes, both `read()` lines; then the hash in `pins-fixb1/g-sparekeep` is made again. `PhoneFontRules.Stack` must be `--font-ui-native` of `tokens.css` word for word (pin f3 is red when `tokens.css` changed it). The two bundles are made again by the generators.
- A new way of a page into an Android WebView (another call of `LoadDataWithBaseURL`) must go through `PhoneFont.page`: pin f1.
- `scripts/pins-look1/run.mjs` runs `PhoneFont.cs` over a model of Android in some seconds: use it for each change there.
- Samsung's own font has another family name (`sec`), which Android's text does not name: not ordered.
- The comment on fonts in `src/components/flags.js` (a `file:` page is refused a `file:` font) is not true for the Chromium of today. Its way (a script with the font) is right on every platform and stays.

## 3 · Questions for Damir (through the main chat)
1. ON or OFF in the store, after the walk on the Motorola.
2. The moon and a long language name on a low phone (680 px or less; Português (Brasil), Bahasa Indonesia): the small arrow of the language button lies on the moon. (a) leave it; (b) a darker button there, only on screen 1 and only on low phones: one CSS line; (c) the moon a little lower.

## 4 · Owed
The first compile · the walk `docs/walk-look1.md` (6 cards, about 22 minutes) · P182 read by the backend engineer · after the freeze: the store pictures and films with welcome screen 1 are made again, one time with all others.

## 5 · Note 1 (the same day): `work/look1b` on `work/train11` @ `348f143e`
- **Why:** on the Motorola the log said `[FONT] same` and Spixi showed Roboto. The rule compared with `sans-serif`; it asks the file now (#3295). The cause is likely, not proved.
- **What to read on the phone after a new start of the test build:** `adb -d logcat -d | Select-String "\[FONT\]"`
| Lines | Meaning |
|---|---|
| `own files=…` and `page used=1 body=1` | the first page paints with the font of the phone |
| `own files=…` and `page used=0 …` | the page was given the files and did not use them: refused, or late. Then the way of the file into the page is the next thing (#3292 names the other way) |
| `own files=…` and `… body=0` | the text of that page asks for another font first |
| `own files=…` and no `page` line | the first page left before 0.3 s, or its console did not reach the log |
| `same rule=roboto weight=400 file=Roboto…` | Android does not know the name in this app and gives Roboto: the name is the next thing |
| `same rule=<another>` | that rule refused that file |
- C# UNCOMPILED by the app's project: `PhoneFont.cs`, `PhoneFontRules.cs`. No other app file changed.
- Numbers: smoke 8716 CLEAN in one full run · CSH 1523 · app C# code lines 68,337 · switches 74 · breaks 55. Review: #3296.
- Owed: the compile for Android, then card M-FONT of `docs/walk-train11.md` again.
