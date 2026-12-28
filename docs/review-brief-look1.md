# Review brief — look1 (#3291–#3294)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds one over what changed; at most 3 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, `node scripts/pins-look1/run.mjs` and `node scripts/pins-look1/breaks.mjs <id>`, on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data. Ixian-Core at `097341a` stands beside the repo.

## 1 · What the batch is (base `work/train10` @ `13b9352f`)
| Item | Where | Row |
|---|---|---|
| 1 · Android: our pages show the font of the phone, behind `flagPhoneFont` | `Spixi/Platforms/Android/PhoneFont.cs`, `Spixi/Utils/PhoneFontRules.cs` (new); two lines in `WebViewRenderer.cs`; `SpixiFlags.cs`, `SwitchRowRules.cs`, `src/shells/dev.html` (the switch and its row) | #3291, #3292 |
| 2 · Welcome screen 1: the picked colours | the constant `welcomeLayer` in `src/components/illustrations.js` | #3293 |
| Tests | `scripts/pins-look1/`: `a-font.mjs` (4 pins) and `b-welcome.mjs` (3 pins), in the smoke; `run.mjs` with `phone/` (PhoneFont.cs over a model of Android) and `breaks.mjs` (45), by hand; `scripts/csh/PhoneFontTests.cs` (+8) | |
| Re-based for the fifteenth Developer row, no rule changed | `pins-ag1/undo`, `pins-ag2/a-cs`, `pins-ag3/a-cs` and `breaks-a`, `pins-bgpause/a-cs`, `pins-coldstart1/a-lines` (one hash: a line more in `LoadHtml`), `pins-fixb1/g-sparekeep` (hash), `pins-fixb7/c-cs`, `pins-honesttick` a and b, `pins-idlefix/b-dev`, `pins-mediagate/b-page`, `pins-mediagate2` b and b, `pins-renewkeys` a and b, `pins-s1devscreen/a-fence`, `pins-walkauto/a-auto`; for part 2 `pins-s20f/l-slides` (one count); csh `SwitchRowTests`, `AddAgainRulesTests`, `OpenFailRulesTests`, `PushRowTests`, `AgentChatTests` | |
| Records | P182, the gate section, `docs/walk-look1.md` | |

## 2 · What was measured or read, and how
| Claim | Grade |
|---|---|
| `Resources.System` "is not affected by Runtime Resource Overlay" | READ, Android source, `Resources.java`, the comment of `getSystem()`; `AssetManager.java` loads only the fixed overlays for it |
| A name that Android does not know gives the default font | READ, `Typeface.java` |
| A `file:` page may load a `file:` font | READ, Chromium `css_font_face_src_value.cc` ("Local fonts are accessible from file: URLs even when allowFileAccessFromFileURLs is false") and `file_url_loader_factory.cc`; RUN in Chromium 159 without the flag for file access: 408 of 408 views used the font. An older WebView: NOT proved |
| No frame before the font with a preload | RUN, Chromium, home and chat, normal and with the CPU six times slower, 4 loads each; a font 60 ms late is still in time, 150 ms late = that weight stays in the font of today on that page |
| Layout with other fonts | RUN, Chromium, 16 built views and the keypad of the demo page, at 320, 360, 390 px in German and Serbian (chat and chat list with Arabic texts too), three stand-ins (wide, narrow, very wide) beside Roboto: long names get "…" earlier, some rows of Account take a line more, the chips scroll a little; nothing is covered or cut, but up to 1 px of a "g" in a title with one stand-in |
| Screens 2 to 4 of the welcome are the same pictures | RUN, Chromium, base beside now, at rest: the same bytes at 320, 360, 390, 412, 500 and 844 px with the scale of a phone (2) and at 1280 and 1920 px with scale 1; at 600 and 700 px, and on narrow pages with scale 1, a rounding of edges |
| What a phone names, the time of the question, the paint of the WebView | NOT measured: the walk |

## 3 · Accepted before the review
The app is not compiled here · the pins are source text · the moon behind the arrow of two long language names on low phones, behind the name in a right-to-left page, and its cut top in a low wide window: the places are picked (#3293), the main chat has the question · a title line of 24 px (P182, "Left open").

## 4 · Verdict
**Round 1 (two readers, disjoint): not clean.** (a) The font: 1 MAJOR, 1 MINOR, 5 NIT; nothing on the side of the security. (b) The welcome, the pins, the records, the walk: 1 MAJOR, 2 MINOR, 3 NIT; nothing in the code of the welcome.
MAJOR: a variable font in the form of Android 15 (one entry for all weights) would have given the page the weight 400 only, with a faked bold: worse than today. Fixed: the weight that was drawn is read from the run (`GetWeightOverride`, Android 15 and newer), with a case in `run.mjs` and a break (r6) · "33 of 33 breaks" stood in the records before the run of the breaks had ended, and two of them were written wrong (w6, r5). Fixed; the number stands after the run now.
MINOR: another axis that Android sets (a width) was dropped in silence (fixed: no change; r7) · the card A-SAME could pass on an old build · the card M-FONT had no way out when Spixi did not really end (both fixed).
NIT: a late file costs its weight, not the page (words) · a letter that is no ASCII letter passed the guard through the case rule (fixed) · "as Android does" (out) · a warning of the model's compile (not shown now) · three rules of the guard had no break (x17 to x19) · one late page of five starts · the screens of the welcome change by themselves · the scale of the pictures in "the same bytes" (words). Changed by the lead in the same step: the question starts with the first WebView (the renderer's constructor), not in `MainApplication.cs`, which is as before.
**Round 2 (one reader, the mends): 0 MAJOR, 1 MINOR, 3 NIT.** MINOR: the break w6 could still not run (its text stood six times in the shared script); fixed. NIT: the new rule for the axes could take the place of the look "is it Roboto" (harmless; now it is a fact beside the file, and the normal width is no loss) · this limit was missing in P182 (added) · the card M-FONT had no "mark Fail" at one place (added).
**Round 3 (one reader, the mends of round 2): CLEAN.** 0 MAJOR, 0 MINOR, 1 NIT: one sentence of P182 on the word in the log (words). No code file changed after this round.
After it, one value in one older pin: the full smoke (8663 rows) had one red row, `pins-s20f/l-slides`, which names a welcome scene by its number of shapes (32 → 35 with the three badges). No reader has read this one value.

**Note 1 (#3295, one reader over one commit): 0 MAJOR, 2 MINOR, 1 NIT; nothing in the app code but the NIT.** MINOR: the planned lists of the breaks r4 and r10 (mended, run again). NIT, left: a Roboto file with no hyphen behind its name gives a block with that same Roboto. He ran the probe over http with a font 0 to 2500 ms late: its answer was that of an independent element 14 times of 14. No code file changed after him.
