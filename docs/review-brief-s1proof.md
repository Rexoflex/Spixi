# Review brief — s1proof, the token proof tool (#2180–#2189)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5 when the
loop closes (#660). Readers by #1606: fresh read-only Claude Opus instances at high effort (no app code, no
security-only pass in this batch); one break-my-verdict reader each round. No fallback below Opus: stop and report.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | The C# lexer: Roslyn of the running SDK (`sdk/<v>/Roslyn/bincore`, byte-checked by `version`), `SyntaxFactory.ParseTokens`; view 0 = no symbol defined with the text of every inactive branch lexed again; one more view per subset of the condition symbols (to a fixed point, at most 10); comments and white space dropped, but a comment with the generated-code marker kept; directives kept as tokens; interpolated strings split by the parser; `>>`, `>>=`, `>>>`, `..` glued; the rename map one to one with no capture; strict decoding | `scripts/quality/tokeq/Program.cs`, `tokeq.csproj`, `nuget.config` | #2180, #2181, #2182 |
| 2 | The node wrapper: `git diff --raw -z --no-relative --no-renames` at the top level with every `GIT_*` variable removed decides, `-M` only labels; paths must be valid UTF-8 and unique; the map pairs deleted + added paths (a rename into or out of a generated-code name is a difference); the not-compared files under `Spixi/` (any case) and every `.cs` are named; exit 0 / 1 / 2; optional `--js` (acorn's parser, the base's goal, a line break before a token is part of it) | `scripts/quality/token-equal.mjs` | #2183, #2184 |
| 3 | The pins on temp git repos, every break of the prompt | `scripts/pins-s1proof/**`, ONE registration line in `scripts/smoke-test.mjs` | #2185 |
| 4 | The real-data run over `0e85a4b8..b3e20d04` and a cross-check against `classifyCs` of `scripts/size-lib.mjs` | `docs/handoff-2026-11-28-s1proof.md` § 4 | #2186 |

Not built, and why: no CI step (the prompt: a later batch; `redesign-ci.yml` is not ours) · no pinned NuGet package and
no lock file (the cloud refuses `api.nuget.org`, #2181: a question for Damir).

## 2 · How to run
- Tree: cloud twin of `work/s1proof` · range `e3d69266..HEAD` (base = "Merge pull request #32 from Rexoflex/work/train2"); after the
  merge (#2215) read the batch as `git diff e2cc4ca9 HEAD` (the range above also holds train 3's commits)
- Pipeline: none (no `src/` or shell file) · smoke of the base: `BASELINE OK 7657 / the 2 KNOWN` (`e3d69266`); of the merge base
  `e2cc4ca9`: 7797 (#2216) · Ixian-Core @097341a present
- The tool: `node scripts/quality/token-equal.mjs --base <rev> --head <rev> [--rename-map <file>] [--js]`;
  `--tokens <file>`; the lexer builds into `~/.cache/spixi-tokeq/<hash>/` (or `$XDG_CACHE_HOME`) on first use (about 10 s).
- The pins: `node scripts/run-pins.mjs pins-s1proof/a-lexer pins-s1proof/b-cases` (`TZ=America/Los_Angeles`; needs
  `dotnet` and `git`). A tool mutation: copy the tree, change one token, `node scripts/run-pins.mjs --root <copy> …`.
- You are read-only: do not edit the tree. Scratch work in `/tmp/s1proof-r<round><letter>/` only. Never run the full
  smoke (`scripts/smoke-test.mjs`).
- Known failures: the 2 KNOWN (#136 · B3)

## 3 · Auditor scopes (disjoint)
| Auditor | Scope (files) | Focus |
|---|---|---|
| A | `scripts/quality/tokeq/**` | Can two C# texts that the compiler reads differently give EQUAL? (the false pass is the MAJOR class). Trivia kinds that drop code; directives; disabled text and its positions; nested and raw interpolated strings; `#if` inside / around strings and comments; the encoding; the rename of identifiers (what it reaches, what it must not); the SDK reference (is it really the compiler of the SDK; what happens on another SDK or OS) |
| B | `scripts/quality/token-equal.mjs` | The git side: can a changed app C# file escape the comparison (status letters, modes, renames, copies, the map pairing, paths with odd bytes, submodules, symlinks)? Exit codes: can an error end in 0? Output: every row names `file:line` on both sides; control characters cleaned. The build cache in the user's cache folder: can a stale or foreign build be used? |
| C | `scripts/pins-s1proof/**` and the registration line | Does each pin fail when the behaviour breaks? Make your own one-token mutations of the tool in a copy; derived cases, not only the author's list; every break of the prompt present and red for its reason; the head comment states the limits (#1735) |
| D (break-my-verdict) | the whole batch and the other three verdicts | Find the one way the tool says EQUAL for a commit that changes behaviour, or the one claim of the records that the tree does not hold |

## 4 · Non-negotiables and accepted dials
- Must hold: no app file changed (R1 app C# 0, src 0) · no CI file changed · no NuGet download, no committed binary ·
  nothing built into the tree · exit 2 on every error (never 0) · no attribution lines · the files of the sessions
  running beside it untouched (`docs/contract-s1proof.md` § 1)
- Accepted (do not re-open): the scope and the exit codes of the prompt (`claude/session-stage1-proof-prompt.md`) ·
  JS by acorn is optional (built as `--js`) · the SDK's Roslyn in place of a package is a question for Damir (#2181);
  review that it works and what it costs, not whether Damir should allow it

## 5 · Verdict
**NOT CLEAN at round 5 — CLEAN not claimed; the batch is NOT delivered (the prompt: not CLEAN at round 5 → stop, push nothing).** MAJOR per round, all readers: 11 → 15 → 15 → 8 → 4. The comment-only proof (the `s1words` use) had no MAJOR after round 1; every later MAJOR was in the rename map's binding checks, in pins, or (round 5, D) in the records.

### Round 1 (auditors A, B, C; fresh read-only Claude Opus, high effort) — NOT CLEAN: MAJOR 11 (A 2 · B 4 · C 5)
The break-my-verdict reader D did not run in round 1: the three auditors already held 11 MAJOR on a tree that the fixes
changed; D runs in round 2 against the fixed tree and the round-1 dispositions below.
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| A-M1 | MAJOR | the rename map can merge two names (a target that the base already uses; two keys to one target) → EQUAL | fixed: one to one (exit 2) and a capture check (DIFF `[the map's target X already names something in the base]`) |
| A-M2 | MAJOR | the compiler reads the generated-code marker comment (nullable context off) and generated-code file names | fixed: the marker comment is a token; a mapped rename into or out of a generated-code name is a RENAME difference |
| A-m1 | MINOR | CallerArgumentExpression, CallerLineNumber, #line, stack lines are not in the limits | fixed: in both head comments |
| A-m2 | MINOR | "the same assemblies that csc uses" overclaims (Visual Studio, other SDKs) | fixed: reworded in `tokeq.csproj` |
| A-m3 | MINOR | "the compile proves" a rename — not for names bound by strings | fixed: the limit in both head comments |
| A-N1…N7 | NIT | `?.` / `?[` glue is wrong (the parser joins across trivia); a decoded escape in a comment; `nint` / `nuint` / `notnull`; the contract's `view` key; Cf in `--tokens`; `#!` forms; parser recovery | fixed: the glue dropped for `?.` / `?[`, the comment, the reserved names, the contract, the Cf escape; the last two: no app effect (compile errors) |
| B-M1 | MAJOR | `diff.relative` lets an app file escape | fixed: `--no-relative` and `--repo` resolved to the top level |
| B-M2 | MAJOR | non-UTF-8 paths collapse into one key | fixed: the diff is read as bytes; an invalid path or a path listed twice is exit 2 |
| B-M3 | MAJOR | `GIT_DIR` / `GIT_WORK_TREE` override `--repo` | fixed: every `GIT_*` variable removed; `GIT_NO_REPLACE_OBJECTS=1` |
| B-M4 | MAJOR | `--js`: line terminators not compared (ASI); the goal chosen per side | fixed: `+nl` on every token but the first; both sides in the base's goal |
| B-m1…m3 | MINOR | `spixi/` in lower case not named; Cf and C1 in printed paths and token texts | fixed |
| B-N1…N6 | NIT | the SDK version from the caller's folder; a broken cache entry; acorn from the target repo; replace refs; `--tokens` details; counts | fixed: version from the cache folder, broken entry rebuilt, acorn only from the tool's own install, no replace refs, `--tokens` checks the copies and refuses `--repo`; counts left |
| C-M1…M5 | MAJOR | surviving mutations: the map reaching string text; the fixed point; `#elif` symbols; an append at the end of a file; four wrapper branches with no row | fixed: one row each, each red under its mutation (builder-c's table m1–m22) |
| C-m1…m4 | MINOR | E rows with no message regex; strict BOM / UTF-16 decoding unpinned; ASCII map rule unpinned; the `?.` row pinned a false difference | fixed: message regexes, rows, the `?.` row is a PASS row now |
| C-N1…N3 | NIT | no large real file in the pins; the rows abort (not FAIL) without dotnet; the "Self-check" sentences overclaim | the first two stated in the limits; the sentences reworded by builder-c |

### Round 2 (auditors A, B, C + break-my-verdict reader D; fresh read-only Claude Opus, high effort) — NOT CLEAN: MAJOR 15 as reported (A 2 · B 2 · C 10 · D 1), 9 distinct
The lexer side of the comment-only proof (the `s1words` use) had no MAJOR; every MAJOR is in the rename map, the git
object ids, the `--js` goal or a branch without a pin. Fixed after the round on the tree read by round 3.
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| A2-M1, C2-M1 | MAJOR | the map and the capture test used the raw text, not the bound name (`Total`, a Cf inside, `@Total`) | fixed: `Tok.Value` = ValueText; the rename and the capture test match by it |
| A2-M2 (a), C2-M2 | MAJOR | the capture test read view 0 only | fixed: the `capture` command reads every view |
| A2-M2 (b), C2-M3, D-M1 | MAJOR | the capture test read the changed file only (a partial class, a `using` in an unchanged file) | fixed: every app C# file of the base tree and every `Spixi/**.xaml` (x:Name, bindings); a CAPTURE row per file |
| D-M1 (chain) | MAJOR | a chained map with an unchanged user of the middle name | fixed: chains and swaps are exit 2 |
| A2-M2 (c) | MAJOR | names the language binds by pattern (query methods, GetEnumerator, Dispose …) | fixed: such a key or target is exit 2; the residual (names declared outside the repo, base-type members called by name) is a stated limit |
| B2-M1 | MAJOR | an abbreviated blob id resolved as a ref name | fixed: `--no-abbrev`, full ids required |
| B2-M2 | MAJOR | `--js` compared in one guessed goal; a .js → .mjs map | fixed: every goal the base parses in; a .js / .mjs map is a RENAME row |
| C2-M4…M10 | MAJOR | seven surviving mutations (an `@` target, a 3-symbol view, the `consumed` guard, a JS deletion at the end,   / \r before a token, the other generated-code names, a non-app → app map) | fixed: one row each (builder-c) |
| A2-m1, B2-m2, B2-m3, D-m2 | MINOR | limits: `dynamic`, enum / record ToString, CallerFilePath, `file` types, partial order, blobs vs checked-out files (.gitattributes), compiled C# outside isAppCs | fixed: in the head comments; the build files and every `.cs` are named |
| A2-m2 | MINOR | the capture test also refuses an unrelated member of the same name (`Assembly.GetName`) | kept (strict, never a false pass); stated for `s1rename` in the handoff |
| B2-m1 | MINOR | `--show-toplevel` follows a core.worktree to another repo | fixed: git runs in `--repo`; `--no-relative` |
| B2-m4 | MINOR | the cache folder was not checked | fixed: owner and mode checked on POSIX |
| C2-m1, C2-m2 | MINOR | the other Roslyn dll and the cache hash inputs unpinned | fixed: rows |
| D-m1 | MINOR | base = head checks nothing and passes | fixed: exit 2 |
| NITs | NIT | the parse-fail row wording, an astral Cf, the cache race, `"files": 0`, build files not named, `#pragma` ids renamed, the two loose E regexes | fixed (the `#pragma` rename is stated) |

### Round 3 (A, B, C + break-my-verdict D; fresh read-only Claude Opus, high effort) — NOT CLEAN: MAJOR 15 as reported (A 4 · B 3 · C 6 · D 2), about 8 distinct
ALL on the rename map's binding checks or on pins; the comment-only proof (the `s1words` use) had no MAJOR (D: "the
s1words path has no break"; A: "the lexer side holds"). MAJOR per round: 11 → 15 → 15. The map's binding side does not
converge by adding channels one at a time, so the claim is made exact (the head comment, DECISIONS 2183): a map run proves
lexical equality modulo the map; binding is proven by the compiles of every platform (plan § 2b G1 names them as the
proof); CAPTURE and LEFTOVER are best-effort checks over the channels listed in the head comment, and a channel outside
that list is the stated limit class (#1735).
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| D3-M1, A3-M1 | MAJOR | an old name left in an unchanged file (a Mac-only file, an `#if ANDROID` branch, another overload) | fixed: the LEFTOVER check over the head tree |
| D3-M2 | MAJOR | a mapped move into a platform folder changes which targets compile the file | fixed: a RENAME row when the platform folder parts differ |
| A3-M2 | MAJOR | `[Foo]` binds `FooAttribute` | fixed: a name and its `…Attribute` form count together |
| A3-M3, B3-M1, D3-m1 | MAJOR | compiled C# outside `isAppCs` (RocksDbSharp, Spixi-PushService), a symlinked `.cs` | fixed: every `.cs` of the tree; a symlink is a row |
| B3-M2, C3-M6 | MAJOR | UTF-16 / entity-encoded XAML; Android resource names | fixed: decoded by BOM, references decoded, a NUL without BOM is exit 2; the resource names are read |
| A3-M4, B3-M3 | MAJOR | a duplicate `identifiers` key gave the two halves different maps | fixed: any duplicate JSON key is exit 2 |
| C3-M1…M5 | MAJOR | unpinned: the capture fixed point, the Pattern set, `--full-tree`, the XAML scan shapes, U+2029 | fixed: rows (builder-c) |
| B3-m1 | MINOR | a target that the head adds in a file that is not compared | the LEFTOVER side reads the head tree for keys; a target the head adds elsewhere is a new declaration the compile sees (stated) |
| B3-m2 | MINOR | `local-nuget/*.nupkg`, `.globalconfig` not named | named with the build files |
| C3-m1 | MINOR | the version cut unpinned | fixed: a row against `csc -version` |
| A3 NITs, C3 NITs, D3 NIT | NIT | the "text is a key" wording, more pattern names, the registration comment, the RESULT count wording | fixed (the RESULT counts rows of files and of the binding checks: kept, stated) |

### Round 4 (A, B, C + break-my-verdict D; fresh read-only Claude Opus, high effort) — NOT CLEAN: MAJOR 8 as reported (A 0 · B 4 · C 4), about 6 distinct
A CLEAN (0 · 0 · 4 NIT: "the lexer side holds"; the whole tree re-spaced with 0 token changes). D CLEAN (0 · 0 · 5 NIT; a
realistic `s1words` run over 40 real files and a realistic `s1rename` run: EQUAL; "the head comment states every limit
the tracks would meet"). Every MAJOR is in the map's binding scan or its pins. MAJOR per round: 11 → 15 → 15 → 8.
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| B4-M1 | MAJOR | a `.cs` / `.xaml` under `Spixi/Platforms/Android/Resources/` was never read | fixed: read like any other; the stem check first |
| B4-M2, C4-M4 (b) | MAJOR | a symlink in the resource folder (or a values `.xml`) was dropped | fixed: a symlink in any channel is a row |
| B4-M3, C4-M4 (a) | MAJOR | a UTF-32 BOM read as UTF-16 | fixed: a UTF-32 BOM or a NUL after decoding is exit 2 |
| B4-M4 | MAJOR | `ls-tree` paths decoded lossily (a skip by a look-alike path) | fixed: strict decoding, exit 2 |
| C4-M1…M3 | MAJOR | unpinned: three of the four platform folders, UTF-16 BE, a symlinked XAML | fixed: rows (builder-c) |
| B4-m1 | MINOR | a mapped move into `bin/`, `obj/` or a dot folder | fixed: a RENAME row |
| B4-m2, A4-N1 | MINOR / NIT | an `…Attribute` key left as `[Foo]` in a compared file | fixed: LEFTOVER scans the compared head files too; the head comment says an attribute needs both forms in the map |
| C4-m (q1, q3, q5, q9, q8/q12, q10/q11), C4-N (q13, q14) | MINOR / NIT | variant shapes of rules that had one row (`.CS`, a nine-patch stem, upper-case hex references, a XAML name on line 1, the strip-Attribute form, the build-file list, the Pattern loop reading its own set) | fixed: rows; the Pattern loop also compares a literal list |
| D4-N1…N5, A4-N2…N4, B4-N | NIT | a XAML comment counts as a name (strict); a build file naming a path; wording; the contract's `capture` row; the records owed at export; `.axml` / `Resources/Images` not read; the lock pattern | fixed or stated in the head comment; the records land in the export |

### Round 5 (A, B, C + break-my-verdict / records reader D; fresh read-only Claude Opus, high effort) — NOT CLEAN: MAJOR 4 (A 0 · B 3 · C 0 · D 1)
A CLEAN (0 · 1 · 4; a fuzzer over all 336 tracked `.cs` files: 14,370 white-space / comment mutants, 0 false passes against
a full parse in 7 configurations). C CLEAN (0 · 6 · 2; 25 own mutants, 13 killed, survivors only weaken best-effort shapes).
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| B5-M1 (C5-m1) | MAJOR (C: MINOR) | `skippedFolder` treats `bin` / `obj` at any depth as skipped; MSBuild skips only the project's own `bin/` and `obj/` (checked with `dotnet msbuild -getItem:Compile`) | NOT fixed (stop). Fix direction: count `bin` / `obj` only as the first folder under `Spixi/`; dot folders at any depth |
| B5-M2 | MAJOR | `isXaml` uses `.`, which does not match a line-break character in a path (git and macOS allow one) | NOT fixed. Fix direction: `[\s\S]*`, or two tests |
| B5-M3 (C5-m2) | MAJOR (C: MINOR) | a directory symlink above a channel (`Spixi/Platforms/Android/Resources` → `res/`, `Spixi/Views` → `shared/`) is neither followed nor a row | NOT fixed. Fix direction: every mode-120000 entry under `spixi/` is a row |
| D5-M1 | MAJOR (records) | the records quoted `BASELINE OK 7867` with the TZ, but the last run had no TZ (7865 + 2 L214 rows) | fixed in the local branch: the records quote what was observed |
| D5-m1, D5-m2 | MINOR | the placeholders of #2187; the handoff's modes without `capture` | fixed in the local branch |
| A5-m1 | MINOR | a map renames an `#if` symbol: a branch that holds only directives (`#nullable`, `#pragma`, `#line`) gives EQUAL though a build that defines the old symbol differs | NOT fixed. Fix direction: keep the map off directive tokens (strict), or mark a directive inactive in a symbol view |
| B5-m1…m3, C5-m3…m6 | MINOR | `tizen` at any depth; JS build steps that read comment text (`build-demo-bundle`'s export regex); dotted Android values names; best-effort shapes without a row (a XAML name after `.`, a one-letter `…Attribute` stem, `.XML`, `nuget.config` in the build-file list) | NOT fixed; listed for the next round |
| NITs | NIT | the capture usage text; `GIT_NO_REPLACE_OBJECTS` without a row; the RESULT wording; the CLAUDE.md bullet count; the 78 mutations only in builder-c's report | listed |

### Round 6 (Damir's ruling #2164 (1): exactly one more round; A the comment-only proof and the lexer, B the rename map and its checks, C the pins and their breaks, D the records; fresh read-only Claude Opus, high effort)
The fixes of round 5 before it (#2189): B5-M1 `skippedFolder` = the project's own `bin/` / `obj/` and dot folders; B5-M2
the XAML channel with `[\s\S]`; B5-M3 every symbolic link under `Spixi/` a row; A5-m1 `+inactive` on the tokens of a
directive in an inactive region. Pins 219 (9 new rows; m78–m81 red). The tree read: `work/s1proof` merged with
`redesign/frontend` @ `e2cc4ca9` (#2215).
**NOT CLEAN: MAJOR 2 (A 0 · B 0 · C 2 · D 0).** A CLEAN (0 · 1 · 1; 48,000 fuzz insertions against a full parse in 8
configurations, 0 false passes besides A6-m1; 500 comment edits on real `Spixi/**.cs` files, all EQUAL). B CLEAN (0 · 1 · 3;
the four round-5 fixes confirmed with repros and `dotnet msbuild -getItem:Compile`). D CLEAN (0 · 3 · 7). C NOT CLEAN
(2 · 3 · 2; 10 own mutants, 3 killed). Stopped by #2164 (1): no round 7, nothing pushed (#2217).
| Id | Sev | Finding (short) | Disposition |
|---|---|---|---|
| C6-M1 | MAJOR | the mode check of a mapped pair (`!REG(d.oldMode) \|\| !REG(a.newMode)`) has no row: `\|\|` → `&&` keeps 219 green; a mapped rename into a symbolic link then reads EQUAL, exit 0 | confirmed by the lead (the mutant run: only A-1 red, by the cache inside the copy); NOT fixed (stop). Fix: a brk row for a mapped rename into and out of a symbolic link |
| C6-M2 | MAJOR | the old side of the mode check of a changed file (`!REG(e.oldMode)`) has no row: `e.oldMode` → `e.newMode` keeps 219 green; a symbolic link that became a regular file then reads EQUAL | confirmed by the lead; NOT fixed. Fix: a brk row "a symbolic link became a regular file" |
| C6-m1…m3 | MINOR | the per-channel symbolic-link test now holds only for `.cs` outside `Spixi/` (no row there); no row for a lower-case `spixi/` symbolic link; no row for `src/x.JS` with `--js` | recorded, not fixed |
| B6-m1 | MINOR | a gitlink (submodule) under `Spixi/` gives no row in the binding scan (the scan keeps only blobs); the tree has no submodule | recorded, not fixed (fix: a `commit` entry under `spixi/` is a row, as for mode 120000) |
| A6-m1 | MINOR | an unterminated `/*` added at the end of a file reads EQUAL; it is a compile error (CS1035) in every configuration, caught by the Windows compile of `redesign-ci` | recorded, not fixed (fix: a lexer error in the head's trivia that the base lacks = DIFF, or a stated limit) |
| D6-m1…m3 | MINOR | TL-S1PROOF said "delivered"; § 2 of this brief stale after the merge; the round-5 MINORs without a final disposition | fixed in the local branch (this record) |
| B5-m1…m3, C5-m3…m6 | MINOR | the round-5 MINORs (see round 5) | recorded, not fixed (the last round) |
| C6-n1, C6-n2, B6-n1…n3, A6-n1, D6-n1…n7 | NIT | a gitlink in the "named for a look by hand" list; the inactive-directives row checks 4 tokens; `OBJ` on Linux; a format character in a XAML name; `.editorconfig` `generated_code`; `Glued` inside a hole; old registration place in #2185, handoff and contract; the smoke comment's range; stale round-5 dispositions; the 82 mutations not checkable in the tree; L350's heap number; the CLAUDE.md bullet count; the 187 commits need a full clone | listed |

### The fix-only pass (Damir's ruling #2166; ONE fresh read-only Claude Opus reader at high effort: the new rows, their mutants, the merge) — CLEAN: 0 · 0 · 1
The rows of #2250 for C6-M1 / C6-M2; the merge of `redesign/frontend` @ `97fd14599` (#2251). The reader reproduced both
mutants (c6m3: the two mapped rows red, 220 / 222; c6m4: 'B a symlink became a file' red, 221 / 222; each an EQUAL with
exit 0), ran two one-side mutants of the mapped-pair check (each mapped row holds its own side), read the raw diffs of
the three repos, and found the merge holds only resolutions. NIT: no blank line before the next section of the index
(fixed). C6-M1 and C6-M2: fixed. The MINORs of rounds 5 and 6: recorded, not fixed.
