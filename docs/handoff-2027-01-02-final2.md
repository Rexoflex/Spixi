# Handoff — the built pages carry no comment, and the packaging machinery is gone (`final2`), 2027-01-02

## 0 · State
- `work/final2` on `work/train16` @ `41607f6f` (#3721–#3724, L512, no packet). No C#, nothing under `src/`, no switch, no word of the bridge. Not merged, not walked.
- On the last tree: smoke `CLEAN — 8672 pass` · CSH `pass=1645 fail=0` · `pins-final2`: breaks 15/15, `package.mjs` 17/17 and its breaks 5/5 · size-check
  PASS · gate-diff MISSING 0 · isolation and bridge OK. 8672 = 8908 − 233 (rows of the removed scripts and CI steps) − 8 (rows on comments of a
  built file) + 5 (`pins-final2/a-strip`).

## 1 · What is built
`docs/review-brief-final2.md` § 1 (how it was) and § 2 (what it is).

## 2 · For whoever comes next
- **A comment in `src/` never ships.** Write it for the reader of the source. A notice of somebody else's code stays when it holds
  "Copyright (c)" and a year: `NOTICE` in `scripts/lib/strip-comments.mjs`.
- **The page build needs `npm ci`:** acorn, css-tree, parse5 and css-tokenizer. A build of the app needs no Node.
- **A line number in a device log** is a line of the built file in the repository, not of `src/demo/*.iife.js`.
- **The line of the store gate** is `Spixi store-release gate: passed.` Every script that makes a package must look for these words.
- **After a change of `Spixi.csproj`:** `node scripts/pins-final2/package.mjs` (by hand, needs `dotnet`): the package holds the files of the repository.
- **A page that grows** meets its limit sooner: 480 KB for the chat, 342 KB for the home page.

## 3 · Made again, after a look at the diff
The fingerprints of `HomePage.xaml` (`pins-fixb1/d-divider`), of the project file (`pins-macsign/a-sign`) and of the CI workflow (`pins-leanfollow/d-ci`).

## 4 · For the join
- Build the pages again after the join; never merge a built file.
- A change of `Spixi.csproj` or of the workflow by another batch: take both sides, then make the two fingerprints of § 3 again.
- A script of another batch that looks for the line of the store gate: give it the words of § 2 and add it to the list `told` in `pins-s15/d-build`.
- `SpixiNext.targets`: `SpixiStripReleaseHtml` can go out of the `BeforeTargets` of its gate, with the same words in row n5 of `pins-next1/a-edition`.
- `src/components/p1.js`, line 5: "by its line, spixi.bundle.js:47 … keep it there" is not true any more: the line is 35, and no check reads it.

## 5 · Seen, not changed
- Eight other generator scripts (`build-demo-bundle`, `generate-icons`, `extract-strings`, `build-locales`, `build-strings-iife`,
  `generate-chat-pattern`, `build-legal-docs`, `lib/legal-docs`) have 106 comment lines with history or decision numbers.
- `spixi_splash_anim.xml` and `spixi_splash_logo.xml` are used by nothing. `scripts/build-test-shells.mjs` is a tool that no check runs.
- `pins-next1/breaks.mjs` a1 names two parts of its row and three go red: its plan is one word short, on the base too.
- `verify-locales.mjs`, run by hand, stops at one Indonesian text (`groundBlueGradient`), on the base too.

## 6 · Not checked
A device, a real build of the app, WebView2, an Android WebView, WebKit.

## 7 · Owed
The join, then `docs/walk-final2.md` (2 cards, about 6 minutes).
