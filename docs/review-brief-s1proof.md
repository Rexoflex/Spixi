# Review brief — s1proof, the token proof tool (#2180–#2189)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5 when the
loop closes (#660). Readers by #1606: fresh read-only Claude Opus instances at high effort (no app code, no
security-only pass in this batch); one break-my-verdict reader each round. No fallback below Opus: stop and report.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | The C# lexer: Roslyn of the running SDK (`sdk/<v>/Roslyn/bincore`), `SyntaxFactory.ParseTokens` with no symbol defined; comments and white space dropped; directives kept as tokens; the text of every inactive branch lexed again; interpolated strings split by the parser; strict decoding | `scripts/quality/tokeq/Program.cs`, `tokeq.csproj`, `nuget.config` | #2180, #2181, #2182 |
| 2 | The node wrapper: `git diff --raw -z --no-renames` decides, `-M` only labels; the map pairs deleted + added paths and renames identifiers; exit 0 / 1 / 2; optional `--js` (acorn) | `scripts/quality/token-equal.mjs` | #2183, #2184 |
| 3 | The pins on temp git repos, every break of the prompt | `scripts/pins-s1proof/**`, ONE registration line in `scripts/smoke-test.mjs` | #2185 |
| 4 | The real-data run over `0e85a4b8..b3e20d04` and a cross-check against `classifyCs` of `scripts/size-lib.mjs` | `docs/handoff-2026-11-28-s1proof.md` § 4 | #2186 |

Not built, and why: no CI step (the prompt: a later batch; `redesign-ci.yml` is not ours) · no pinned NuGet package and
no lock file (the cloud refuses `api.nuget.org`, #2181: a question for Damir).

## 2 · How to run
- Tree: cloud twin of `work/s1proof` · range `e3d69266..HEAD` (base = "Merge pull request #32 from Rexoflex/work/train2")
- Pipeline: none (no `src/` or shell file) · smoke of the base: `BASELINE OK 7657 / the 2 KNOWN` · Ixian-Core @097341a present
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
(written when the loop closes)
