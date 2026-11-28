# Agent contract — s1proof (the token proof tool)

Written by the lead BEFORE any agent starts (`docs/orchestration.md` § 4). Prompt: project docs
`claude/session-stage1-proof-prompt.md` + `claude/session-stage1-proof-addendum.md` (the addendum wins).

## 1 · Base
- Tree: `work/s1proof` @ "Merge pull request #32 from Rexoflex/work/train2" (`e3d69266`) · baseline: see the handoff
  (`BASELINE OK <n> / the 2 KNOWN (#136 · B3)` observed in this session) · CSH 967 · tools: jsdom 29.1.1 · eslint 10.14.0
  (acorn 8.19.0 under it) · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`, the committed
  lock; never `npm audit fix`) · .NET SDK 10.0.115 (Ubuntu `dotnet-sdk-10.0`) · Node 22.23.5 · `TZ=America/Los_Angeles`.
- Must hold for everyone: no app file is touched (budget R1 app C# 0, src 0) · no CI step (`.github/workflows/**` is not
  ours) · the files of the sessions that run beside us are not touched (`imgurlfix`: `scripts/quality/isolation-check.mjs`,
  `docs/security-handover-gate.md`; `fixb6`: `scripts/quality/a11y-scan.mjs`, `scripts/quality/bridge-contract.mjs`,
  `scripts/pins-qtools/e-props.mjs`, `docs/codeql-baseline.md`, wallet scripts, `ContactNewPage`, the dev seed;
  `memtour`: `scripts/device/**`, `Spixi/Utils/MemProbe.cs`; `docsb3`: docs) · no NuGet package, no committed binary ·
  no commit, no push, no full smoke by an agent · a comment says what or why, never history (R2).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| 1 · the C# lexer | the lead | Opus | `scripts/quality/tokeq/**` | Roslyn of the SDK | `tokeq version / tokens / compare` (§ 3) | `/tmp/s1proof-lead/` |
| 2 · the node wrapper | the lead | Opus | `scripts/quality/token-equal.mjs` | `scripts/size-lib.mjs` (`isAppCs`) | the CLI and `runCheck` (§ 3) | `/tmp/s1proof-lead/` |
| 3 · the pins | builder-c | Opus | `scripts/pins-s1proof/**` | items 1 and 2, `scripts/pins-sizerule/b-checks.mjs` (the pattern) | pins on temp git repos, every break of the prompt red for its reason; a deliberate break of the TOOL per pin group, made in a copy (#802) | `/tmp/s1proof-c/` |
| 4 · the real-data run | the lead | Opus | `docs/handoff-2026-11-28-s1proof.md` § 4 (the result only) | the history `0e85a4b8..b3e20d04` | three comment-only commits found by `git log` and the tool; the output | `/tmp/s1proof-lead/` |
| — | the lead | Opus | the smoke registration line, `docs/*-s1proof.md`, the records (DECISIONS #2180–#2189, lessons L349–L350) | | | |

Why the lead builds items 1, 2 and 4: they are one small program whose design is the batch; item 3 is the independent
check of it and goes to a builder that did not write the tool. #46 readers are fresh read-only Opus instances (#1606:
no app code, no security-only pass in this batch), one break-my-verdict reader per round.

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape (arguments, types, order, errors) | Provider | Consumer |
|---|---|---|---|
| `dotnet tokeq.dll version` | one line `roslyn <version> <folder>`; exit 0 | 1 | 2 |
| `dotnet tokeq.dll tokens <file>` | one line per token `<line>\t<kind>\t<JSON text>`; a kind ends in `+glued` for the first token of `>>`, `>>=`, `>>>`, `?.`, `?[`, `..` when the two touch; exit 0, 2 = error | 1 | 2 (`--tokens`), 3 |
| `dotnet tokeq.dll checkmap <map.json>` | exit 0 = the identifiers of the map are valid; 2 = not | 1 | 2 |
| `dotnet tokeq.dll compare <manifest.jsonl> [--map <map.json>]` | per manifest line `{"id","base","head"}` one JSON line `{"id","equal":true,"count"}` or `{"id","equal":false,"index","base":{line,kind,text}\|null,"head":…}`, same order; exit 0 = ran, 2 = usage / file / encoding / map error | 1 | 2 |
| `node scripts/quality/token-equal.mjs [--repo <dir>] --base <rev> --head <rev> [--rename-map <file>] [--js]` | stdout: a head line, one row per compared or refused file (`EQUAL` / `DIFF` / `NEW` / `GONE` / `RENAME` / `MODE`), `note:` lines, `not compared: n changed file(s) of other kinds` (+ ` (under Spixi/, look at them by hand: …)` when such files are under `Spixi/`), `RESULT EQUAL (n files compared)` or `RESULT DIFFERENT (k of n files)`; exit 0 / 1 / 2 as the prompt says; errors on stderr `token-equal: ERROR …` | 2 | 3, the tracks `s1rename`, `s1words` |
| `node scripts/quality/token-equal.mjs --tokens <file>` | the token list of one file | 2 | 3, people |
| exports of `token-equal.mjs` | `main(argv) → Promise<exit code>`, `runCheck({repo, base, head, map, js}) → {base, head, roslyn, acorn, rows, notCompared, otherSpixi, notes, pass}`, `buildLexer() → dll path`, `rawDiff`, `jsTokens`, `isPageJs` | 2 | 3 |
| the map file | JSON `{"identifiers": {"Old": "New"}, "files": {"old/path": "new/path"}}`; other keys = exit 2; identifiers plain ASCII C# identifiers, not keywords (reserved or contextual), not to themselves; files = a deleted base path and an added head path (pairing by `git diff --no-renames`; git's `-M` only labels an unmapped rename) | 2 | 3, `s1rename` |
| the build | `<$XDG_CACHE_HOME or ~/.cache>/spixi-tokeq/<16 hex of sha256(dotnet --version, the three source files)>/out/tokeq.dll` (the user's own cache, not the shared temp folder); never in the tree; `TOKEQ_DOTNET` overrides the `dotnet` command | 2 | 3 |

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs pins-s1proof/<mod>`), the green output line, the break it made
  (a one-token mutation of the tool in a full copy, `--root <copy>`, #802), the red line with the failing key.
- What it could not prove.
- Anything it saw outside its scope (a defect of items 1 or 2 included): a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back the changed files only → no pipeline (no shell, no `src/` file changes) → the two `--check` gates.
2. The ONE registration line in `scripts/smoke-test.mjs`, after the `pins-quotebox2` line (the last registration);
   grep the smoke for the tokens of the edited line (L84).
3. The full smoke (one at a time, nothing that executes beside it, L153) + CSH + `cs-syntax-check` + `size-check`
   PASS → the #46 loop until CLEAN (between rounds the pins the fix touches; the full smoke ONCE after the last fix —
   #1503, before the last reader, #1753 (2)) → the export docs → commit, ONE push of `work/s1proof`, read each commit
   back, the compare link for Damir's pull request (#1546).

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| none — this batch adds no switch and no app line; stage 2 deletes nothing of it | | | |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| 1 | the pinned `Microsoft.CodeAnalysis.CSharp` package with a lock file | — | refused: the cloud's proxy answers 403 for `api.nuget.org` (also `dot.net`, `builds.dotnet.microsoft.com`); `dotnet add package` fails at the service index | the SDK's own compiler assemblies (`sdk/<v>/Roslyn/bincore`), no download, no committed binary; the question to Damir in the status doc (DECISIONS #2181) |
