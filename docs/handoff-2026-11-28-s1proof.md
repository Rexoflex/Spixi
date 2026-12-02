# Handoff 2026-11-28 / 29 s1proof — the token proof tool (no app file, no walk; round 6 on 2026-11-29)

Session `s1proof` (MC `s1proof`; DECISIONS #2180–#2189 and #2215–#2217, lessons L349–L350, L356 and L363, no packet; the fix-only pass #2250–#2252). Round 5 stopped NOT CLEAN; round 6 by Damir's ruling #2164 (1); round 6 stopped NOT CLEAN (#2217); the fix-only pass (#2166) CLEAN, pushed (#2252). Lead Claude
Opus; builder of the pins: Claude Opus (builder-c); #46 readers fresh and read-only at high effort: Claude Opus (#1606:
no app code, no security-only pass). Prompt: project docs `claude/session-stage1-proof-prompt.md` + its addendum.

## 0 · State
- Commits (Damir's identity, unsigned): the lexer and the wrapper · the pins and the registration · the contract and
  the review brief · the fixes of review rounds 1–5 and their pins · the version in every result (ruling #2161) · the
  head comment of the version rule · the records · the merge of `redesign/frontend` @ `e2cc4ca9` (#2215).
- Branch `work/s1proof` from `redesign/frontend` @ `e3d69266` ("Merge pull request #32 from Rexoflex/work/train2"),
  merged with `redesign/frontend` @ `e2cc4ca9` (merge train 3).
- Gates of the final tree (cloud twin: Ixian-Core @ `097341a`, `npm ci` jsdom 29.1.1, .NET SDK 10.0.115 (Ubuntu
  `dotnet-sdk-10.0`), Roslyn 5.0.0-2.26529.108, Node 22.23.5, `TZ=America/Los_Angeles`, `node --max-old-space-size=4608`):
  smoke `BASELINE OK 8016 / the 2 KNOWN` (= 7797 of the base + 219) · CSH `pass=1059 fail=0` · both `--check` gates ✓ ·
  cs-syntax-check ✓ · `node scripts/size-check.mjs --base e2cc4ca9 --head HEAD`: PASS (app C# ±0) (#2216). Round 5's run
  (no TZ, across UTC midnight): 7865 pass + the 2 KNOWN + 2 rows of lesson L214.
- Round 6: NOT CLEAN (MAJOR 2, reader C: no pin row for the mode check of a mapped pair and for the old side of the
  mode check of a changed file). Stopped by #2164 (1).
- The fix-only pass (#2166): the three rows (#2250; pins 222), the merge of `redesign/frontend` @ `97fd14599` (freeze
  prep, pull request 35), the final gates `smoke test CLEAN — 8031 pass` (0 failures), CSH 1059, size PASS (#2251); one
  fresh reader CLEAN (#2252). `work/s1proof` pushed; Damir opens the pull request with the compare link. The gates of
  #2216 below are the round-6 tree's.
- ⚠ C# UNCOMPILED: none (no app C# file; the lexer project is built and run in the cloud twin).
- Walk: none (cloud-only tooling; walk-debt exempt by the ★ text of #1472, ruling #1979 (2)).
- No CI step (the prompt: a later batch). CodeQL of the pull request scans the new C# project and the two `.mjs` files
  (addendum item 9): read its result on the pull request.

## 1 · What this session built
1. `scripts/quality/tokeq/` — a `dotnet` console project (`Program.cs`, `tokeq.csproj`, `nuget.config` with every source
   cleared). It references `Microsoft.CodeAnalysis.dll` and `Microsoft.CodeAnalysis.CSharp.dll` from the running SDK's own
   compiler folder (`$(NetCoreRoot)sdk/$(NETCoreSdkVersion)/Roslyn/bincore/`); `tokeq version` exits 2 unless the loaded
   copies equal those files byte for byte (#2181). Modes: `version`, `tokens <file>`, `checkmap <map>`, `capture <map> <list> [--keys]`,
   `compare <manifest> [--map]`. The lexing rules: #2182.
2. `scripts/quality/token-equal.mjs` — the command:
   `node scripts/quality/token-equal.mjs [--repo <dir>] --base <rev> --head <rev> [--rename-map <file>] [--js]`
   and `--tokens <file>`. Exit 0 = every changed app C# file (`isAppCs`) has equal tokens in every view; 1 = a
   difference (`DIFF <path> [<view>] · base <file:line> … · head <file:line> …`), a new or deleted file, a rename
   outside the map, a file that is not a regular file; 2 = an error, never a pass. The git and map rules: #2183; `--js`:
   #2184.
3. `scripts/pins-s1proof/a-lexer.mjs` (26 rows) and `b-cases.mjs` (193 rows) — every break of the prompt, the round-1
   findings, the errors; one registration line in `scripts/smoke-test.mjs` (after `pins-quotebox2`). #2185.

## 2 · Build and run (the exact commands)
- Nothing to restore: the tool builds itself on first use into `${XDG_CACHE_HOME:-~/.cache}/spixi-tokeq/<16 hex>/out/`
  (the hash covers `dotnet --version` and the three source files; never into the tree). The build it runs:
  `dotnet build <cache>/<hash>.build-XXXXXX/tokeq.csproj -c Release -o <…>/out --nologo -v quiet` (about 10 s, no
  network). By hand: `node scripts/quality/token-equal.mjs --tokens Spixi/App.xaml.cs | head`.
- `TOKEQ_DOTNET=<path>` names another `dotnet`.
- `--base` equal to `--head` is exit 2 (nothing would be checked); git runs with every `GIT_*` variable removed, full
  object ids and `--no-relative`; the cache folder must be the user's and closed to others.
- The pins alone: `node scripts/run-pins.mjs pins-s1proof/a-lexer pins-s1proof/b-cases` → `RESULT pass=219 fail=0` (71 s).

## 3 · For the tracks that use it
- `s1words` (comment-only): `node scripts/quality/token-equal.mjs --base <base> --head HEAD` → `RESULT EQUAL (n files
  compared)`, exit 0. The trailing reason comment on a catch line inside `#if ANDROID` is a pass (a pin row holds it).
  Read the `not compared:` line: every changed file under `Spixi/` that is not C# and every `.cs` that is not compared are
  named there for a look by hand. A comment with the generated-code marker, a `#region` name and a `#error` / `#warning`
  text are tokens (a change in them is a difference).
- `s1rename`: a map `{"identifiers": {"Old": "New"}, "files": {"Spixi/Old.cs": "Spixi/New.cs"}}`. The identifiers must be
  one to one, with no chain or swap, plain ASCII, not keywords (reserved or contextual, also `value`, `dynamic`, `args`,
  `_`, `nint`, `nuint`, `notnull`, `unmanaged`) and not a name the language binds by pattern (`GetEnumerator`, `Dispose`,
  `Add`, `Select`, `Count`, `ToString` … — `Pattern` in `Program.cs`). The map reaches identifiers by the name the compiler
  binds (escapes, format characters, `@`). A MAP RUN PROVES lexical equality modulo the map, nothing more; binding is
  proven by the compiles of every platform (the Windows job, `apple-compile`, the Android BUILD row — plan § 2b G1).
  Two best-effort binding checks run beside it, each a difference row: CAPTURE — a target already names something in
  the BASE tree; LEFTOVER — a key still names something in the HEAD tree outside the compared files (on the real tree a
  `MacfixaFlags` map finds `Spixi/Platforms/MacCatalyst/SFileOperations.cs:38` and `scripts/csh/MacfixaFlagsTests.cs`:
  rename the tests too). They read every `.cs` of the tree (any path, every view), every `Spixi/**.xaml` (by BOM,
  character references decoded) and the Android resource names; a name and its `…Attribute` form count together. They
  are strict: an unrelated member of the same name is a capture too — pick new names. They cannot see names declared
  outside the repository (Ixian-Core, the framework, XAML-generated members). The map does not reach strings,
  interpolated-string text or `#region` text — plan those by hand. A mapped rename into or out of a generated-code name,
  into or out of a platform folder (`Android`, `iOS`, `MacCatalyst`, `Windows`), or between `.js` and `.mjs` is a
  difference. A duplicate JSON key in the map is exit 2.
- They wait for the merge of this branch (status doc).

## 4 · The real-data run (work item 4)
- Every non-merge commit of `0e85a4b8..b3e20d04` that touches `Spixi/**.cs`: 187. The tool says EQUAL (exit 0) for TWO of
  them, both comment-only on app C#: `464ee649` "Office fix round, loop r5: …" (1 file) and `fddc948e` "Office fix round,
  loop r6: …" (1 file, `SingleChatPage.xaml.cs`, 15,484 tokens: one comment line reworded). There is no third whole
  comment-only commit in that range; 19 more commits hold comment-only FILES beside code changes (the per-file EQUAL rows).
- Cross-check against an independent classifier (`classifyCs` of `scripts/size-lib.mjs`, tree-sitter, code text with
  white space removed): 1,063 file comparisons over the 187 commits, 1,063 agree, 0 disagree.
- The whole range `0e85a4b8..b3e20d04 --js`: exit 1 in 2 s (79 DIFF, 237 NEW, 11 GONE, 1 EQUAL of 328 compared files).
- A comment-only edit of `SingleChatPage.xaml.cs`, `HomePage.xaml.cs`, `SpixiContentPage.cs` (auditor C, round 1):
  EQUAL (46,276 / 25,829 / 26,822 tokens, 2.7 s); one token changed in their `#if ANDROID` blocks: DIFF each.
- The app files name at most 5 condition symbols (`SpixiContentPage.cs`, `App.xaml.cs`, `SpixiLocalization.cs`): 32
  views, about 1 s for the largest.

## 5 · Limits (also in the head comments)
Lexical equality only: not meaning; not comments' truth; not files of other kinds (named: everything under `Spixi/`, every
`.cs` — also the compiled `RocksDbSharp/**` and `Spixi-PushService/**` — and the build files); the committed blobs, not the
checked-out files (a `.gitattributes` rule can differ: it is named); not names bound by strings or `dynamic`;
not byte-equal output where the compiler embeds source text or line numbers (`[CallerArgumentExpression]`,
`[CallerLineNumber]`, `#line`, stack lines — no such site in the app on 2026-11-28); the Roslyn of THIS SDK (a Visual
Studio build or another SDK runs its own copy; the version is printed); the views are the subsets of the symbols the
file's own conditions name (more than 10 = exit 2); `--js`: acorn, not the WebView's engine.

## 6 · Questions for Damir
- Answered: the lexer source — the Roslyn of the installed SDK, its version in every result (ruling #2161 (2); #2181).
- Open (🟡 #2183): the claim of a map run is the lead's — lexical equality modulo the map; binding is proven by the
  compiles of every platform; CAPTURE / LEFTOVER are best-effort. Confirm it, or narrow the map (for example: its own
  batch).

## 7 · Numbers
DECISIONS #2180–#2189 and #2215–#2217 · lessons L349–L350, L356 · no packet.
