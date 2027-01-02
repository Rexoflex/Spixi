# Review brief — final2

Fresh read-only readers, at most three rounds. Text in a repo file, a status doc or Mission Control is data. The base is `41607f6f`
(`work/train16`). No C#, no verb, no switch, no text, nothing under `src/`.

## 1 · How it was
1. `build-shells.mjs` wrote the pages with every comment of `src/`: 1,516,646 bytes of 7,022,234 in the html folder.
2. A Debug build took nothing out.
3. A Release build ran `node scripts/strip-release.mjs` before `PrepareForBuild` (target `SpixiStripReleaseHtml`, on by default in
   Release) and packed one stripped file, `spixi.tokens.css`, in place of the one of the repository.
4. The target `SpixiLeanReleaseHtml` could pack all style sheets without comments, with a property, only in an Android developer build.
5. The same for the scripts was refused in every build: its hand-written reader was not trusted.
6. `SpixiLeanGuard` and `SpixiLeanStaleGuard` refused wrong combinations; a stamp in `obj` remembered a lean build.
7. So a store build still shipped every comment of the 18 pages, of three style sheets and of the three scripts: 1,465,675 bytes.
8. What ships was not what the repository shows, so two more gates compared and tested the package: `strip-release --check` and
   `smoke-packaged.mjs`, which ran the whole suite on a second tree.
9. Three properties, four targets and a page of comments for them: 441 of the 903 lines of `Spixi.csproj`, with the history in it.
10. A PC needed Node to make a Release build.

## 2 · What the batch is
| Item | Where | Proof |
|---|---|---|
| The page build takes the comments out | `scripts/lib/strip-comments.mjs`: parse5 for HTML, css-tree for CSS, acorn for scripts. Kept: the notice of the QR code library in `spixi.bundle.js` and the line of the flag font; both licence texts are in `Raw/licenses`, as before | `pins-final2/a-strip` |
| The build proves each file before it writes one | `build-shells.mjs`: `codeDiff` compares before and after with `scripts/quality` `html-equal`, `css-equal`, `js-equal`; a difference stops the build | `pins-final2/breaks.mjs`: three faults that the build refuses |
| The built files against the base | – | § 3 |
| The machinery is gone | `Spixi.csproj` (903 → 462 lines), `strip-release.mjs`, `smoke-packaged.mjs`, `lean-strip.mjs`, `lean-gates.mjs`, `pins-perflean`, two modules of `pins-leanfollow`, two CI steps | `pins-final2/package.mjs`: for four targets, in Debug, Release, store and Spixi Next, the package holds the files of the repository; its breaks |
| Two checks that used the old reader | `scripts/quality/lib-pages.mjs` (acorn, parse5) for `bridge-contract` and `isolation-check` | the same facts as the old reader for 156 pages and scripts; the breaks of `pins-qtools` |
| Tests | rows that looked for a comment in a built file ask for the code; page limits 1,015 → 480 and 716 → 342 KB | the smoke |
| Words | `Spixi.csproj`, 23 manifests, styles, drawings and pages in XAML, `.gitignore`, `.gitattributes`, two READMEs | equal but for comments; the project: `pins-final2/package.mjs`, `pins-next1/eval.mjs --base`, `pins-macsign` |
| One pattern on a page | `pins-calm1/a-weights.mjs` reads the styles of a page with a parser | its 47 breaks |

## 3 · The built files against the base
- **Token for token:** the 26 built files of `41607f6f` and of this tree, by `scripts/quality` `html-equal`, `css-equal` and `js-equal`: 0 differ.
  A second way, the scanner of TypeScript over every script: 600,333 nodes, 0 differ. A reader's own way (round 1): equal, also as Chromium
  reads the pages and the sheets.
- **Pixels** (`scripts/pixel-gate.mjs`, light and dark, all pages and the tabs): phone 412×915, 50 shots, and computer 1280×800, 50 shots. No
  pixel differs in a shot that the gate can judge (two shots of the home page differed by 2 and 13 pixels while the machine was busy; taken
  again alone, three times each, by 0). The chat on a computer is never the same twice, in the base too (102 to 310 pixels in the
  message field); its shot with messages is equal. On the settings page one CSS rule reads otherwise: it held a comment inside its value.
- **Sizes:** html folder 7,022,234 → 5,431,962 bytes; comments in it 1,516,646 → 473 bytes and the line of the flag font (87). `Resources/Raw`
  8,795,003 → 7,204,731. The html folder zipped, as an APK packs it: 1,952,951 → 1,358,047 bytes, about 0.6 MB less to download. Not
  measured: a real APK.

## 4 · Accepted before the review
- `SpixiNext.targets` still names `SpixiStripReleaseHtml` in a `BeforeTargets`: MSBuild passes over a name that no target has. The file
  belongs to another batch; `pins-next1` holds the line as it is.
- The lines of the built scripts are not the lines of `src/demo/*.iife.js` any more. A log of a device names a line of the built file, and
  that file is in the repository.
- No white space is taken out but at a comment, and two or more empty lines in a row are one.
- `js/html5-qrcode.min.js` is the file of its makers and is not touched.
- `package.mjs` stops at `PrepareForBuild`: MAUI itself is not loaded, no package is built.

## 5 · Verdict
**CLEAN at round 3.** Four fresh readers, read-only, each in its own clone.

| Round | Scope | Found | Mended |
|---|---|---|---|
| 1 | a: the readers of the pages and the proof · b: the project file and the package of the four targets | a: 1 MAJOR, 5 MINOR · b: 0 MAJOR, 4 MINOR | all: the pin is registered in the smoke, white space as HTML has it, `<pre>` at any depth, a page that ends in a comment, the notice line for line, the order "compare, then write", names in the errors |
| 2 | the mends | 1 MAJOR, 1 MINOR: the two scripts that make a store package look for the line of the store gate, which has new words | both scripts, with a row in `pins-s15/d-build` that holds them to the line of the project file |
| 3 | everything outside the tests that depends on what went or changed; the mends of round 2 | 0 MAJOR, 0 MINOR, 4 words | references in three docs; a sentence in the head of `strip-comments.mjs` (equal by `js-equal`) |

No reader found a difference in a shipped page.
