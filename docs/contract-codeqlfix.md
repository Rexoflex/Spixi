# Agent contract — codeqlfix

The lead wrote this file before any agent started (`docs/orchestration.md` § 4). Every agent gets this file plus its own
row. An agent that needs a file outside its row stops and asks the lead.

## 1 · Base
- Tree: `work/codeqlfix` from `redesign/frontend` @ `a522c5c6` "Merge pull request #38 from Rexoflex/work/train4" ·
  baseline: `smoke test CLEAN — 8113 pass` (0 failures, #2192) · CSH 1115 · tools from `npm ci` (jsdom 29.1.1 · eslint
  10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5; never `npm audit fix`) · .NET SDK 10.0.115 ·
  `../Ixian-Core` @ `097341a` · CodeQL 2.27.6 (the default CLI of the pinned `github/codeql-action` v4.39.5).
- Scope (ruling #2169 (4), option 2): fix every (T) and (R) row of a fresh CodeQL twin scan inside the file areas below.
  A row read (F) is not edited; it gets a reason text. Tooling only: no file under `Spixi/**`, `src/**`, `.github/**`,
  `scripts/device/**`, `scripts/csh/**`, `scripts/quality/**`, `scripts/pins-mediagate/**`, `scripts/pins-memlean/**`.
- Must hold for everyone: no commit, no push, no full smoke; a comment says what or why, never history (R2); one
  logical change per site; **the verdict of every check stays the same on the real inputs of the base tree**, and its
  deliberate break still goes red (#802). Do not bend a test to please the scanner: if the honest fix does not close the
  row, leave the best version and report it.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| H | lead | Opus (the lead) | `scripts/lib/strip-xml-comments.mjs` (new), `scripts/pins-codeqlfix/**` registration line in `scripts/smoke-test.mjs`, `docs/codeql-baseline.md`, the export docs | everything | the scan proof of the helper on one call site; the capture run; the scans | `/home/claude/scratch/lead/` |
| S | builder-s | Opus | `scripts/smoke-test.mjs` (every flagged site; NOT the registration line and NOT lines 1–334, which `run-pins.mjs` copies) | the tree | the diff-spec of every changed site; the exec proof | `/home/claude/scratch/s/` |
| P1 | builder-p1 | Sonnet | the pin files with a comment strip: `pins-coldstart1/a-lines`, `pins-fixb1/b-dialog-colors`, `pins-fixb1/d-divider`, `pins-fixb2/a-confirm-focus`, `pins-fixb2/b-divider`, `pins-fixb2/b-hairline-sweep`, `pins-fixb2/d-pay-confirm`, `pins-fixb5/f-opus-managed`, `pins-leanfollow/b-refusals`, `pins-macfixa/a-mac-save`, `pins-macfixa/b-icon`, `pins-memtour/a-probe`, `pins-perfb1toggle/a-extra`, `pins-photo1a/b-store`, `pins-s10/a-wiring`, `pins-s14/a1-backup-back`, `pins-s14/d-backup-about`, `pins-s15/d-build`, `pins-s16/a-sec`, `pins-s1devfiles/a-stubs`, `pins-s20g/h-csharp`, `pins-s20h/x-keys`, `pins-s9/a1-wiring`, `pins-imgurl/b-page` (all `.mjs` under `scripts/`) | the tree | the diff-spec; each touched module green alone | `/home/claude/scratch/p1/` |
| P2 | builder-p2 | Opus | `pins-filewalk/b-walk-steps`, `pins-fixb2/c-unread-pill`, `pins-fixb3/c-walk`, `pins-perflean/a-gates`, `pins-perflean/b-css`, `pins-perflean/c-js`, `pins-perflean/d-package`, `pins-photo1b/d-lines`, `pins-quotebox/harness-seed57`, `pins-s17/a-whatsnew`, `pins-s1proof/b-cases`, `pins-s20f/h-rail`, `pins-s8/cs-wiring`, `pins-walktools2/b-coldwatch-run`, `pins-imgurl/a-handler-breaks`, `pins-imgurl/lab-media` | the tree | the diff-spec; each touched module green alone; T1 and the race rewrites | `/home/claude/scratch/p2/` |
| Q | builder-q | Sonnet | `scripts/pins-codeqlfix/**` (new) | the helper, this contract | the pin of the batch, one deliberate break per row | `/home/claude/scratch/q/` |

Not edited (read (F); a reason text in `docs/codeql-baseline.md`): the `js/regex/missing-regexp-anchor` rows that are
"is this text in that file" tests (`pins-s11/a-copy`, `pins-s11/a-cs`, `pins-s15/d-build:126`, `pins-s20f/c-code`, the two
smoke rows), `pins-s20/f-linkcap` (`js/incomplete-url-substring-sanitization`, a test assertion), the four
`js/bad-code-sanitization` rows (a `JSON.stringify` in a failure message), `scripts/quality/a11y-scan.mjs`.
Outside the file areas (not edited; listed for Damir with their reading): `scripts/build-shells.mjs`,
`scripts/build-test-shells.mjs`, `scripts/extract-strings.mjs`, `scripts/i18n-overflow-audit.mjs`, `scripts/lib/inline.mjs`,
`scripts/lib/lean-strip.mjs`, `scripts/smoke-packaged.mjs`, `scripts/pixel-gate.mjs`, `src/components/wallet-shell.js`.

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| `stripXmlComments(text)` | `scripts/lib/strip-xml-comments.mjs`, named export. Takes a string, returns it with every `<!-- … -->` removed, repeated until nothing changes. Same result as `text.replace(/<!--[\s\S]*?-->/g, '')` whenever that one pass leaves no complete comment. Throws exactly where the old call threw (a non-string has no `.replace`). Import from a pin: `import { stripXmlComments } from '../lib/strip-xml-comments.mjs';` | H | P1, P2, S, Q |
| The full escape `E` | inline, exactly `.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&')` (as X1 … X17 of `docs/codeql-baseline.md`) | — | P1, P2, S |
| No shell | `execFileSync(process.execPath, [script, ...args], <the same options object>)` | — | S |
| The diff-spec | one file per builder, `/home/claude/scratch/<x>/diff-spec.mjs`, `export default [ … ]`, one entry per changed site (below) | P1, P2, S | H |

**The diff-spec entry** (the differential proof of #802 for this batch; the lead runs it):
```
{ id: 'S-07',                       // unique: <builder>-<nn>
  file: 'scripts/smoke-test.mjs',
  line: 7873,                       // the line of the base tree (a522c5c6) that holds the old text
  rule: 'js/incomplete-sanitization',
  kind: 'escape' | 'value' | 'structural' | 'manual',
  capture: 'sel',                   // a substring of oldExpr: the input value; the lead wraps it at the base line to record every value it takes
  oldExpr: "sel.replace(/[[\\]]/g, '\\\\$&')",           // EXACT source text in the base file (a JS string here, so escape it)
  newExpr: "sel.replace(/[\\\\^$.*+?()[\\]{}|-]/g, '\\\\$&')",  // EXACT source text in the edited file
  note: 'what the input is (constants? a repo file?)' }
```
- `kind: 'escape'` — the result is a RegExp source fragment; proof: on every recorded value, the old and the new
  fragment are both pure literals of the same text (no unescaped metacharacter left in the old one).
- `kind: 'value'` — the result is compared with `===` / deep equality on every recorded value (strips, tag matches,
  ReDoS-free regexes: give `oldExpr` / `newExpr` as the whole tested expression, e.g. `/re/.test(capture)`).
- `kind: 'structural'` — equality for EVERY input, by construction (an identity replace deleted; a character class
  with the same set; `^A|B` split into two tests): `note` says why; the lead checks it by enumeration where it can.
- `kind: 'manual'` — no recorded value can prove it (an exec, a race rewrite, T1): `note` names the run that proves it.
`capture` and `oldExpr` must occur in the base file within 6 lines of `line`; `newExpr` in the edited file. The lead
substitutes `capture` → `__v` in both expressions and evaluates them with `stripXmlComments` in scope.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these) and the path of its diff-spec.
- Per touched pin module: `node scripts/run-pins.mjs --root <your copy> <dir/mod>` → the green `RESULT` line (only modules
  the smoke registers; a by-hand runner: its own command). Not the full smoke.
- What it could not prove, and every row it left as it was with the reason (an honest fix that changes a verdict on a
  real input, or a row it reads (F)).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. The helper is proved against the query on ONE call site (a scan) before P1, P2 and S apply it.
2. Copy back per agent, changed files only. Grep the smoke for the tokens of every edited line (L84).
3. The capture run: a copy of the BASE tree with every `capture` wrapped, the full smoke and the by-hand runners in it;
   then old vs new on every recorded value (the differential proof).
4. The twin scan of the final tree; the full smoke (one at a time, nothing beside it, L153) + CSH + the `--check` gates +
   `size-check`; then the #46 loop (Claude Fable 5.2: the security-only pass and `scripts/smoke-test.mjs`; Claude Opus:
   every other reader) until CLEAN; the export docs; the commits; ONE push.

## 6 · Stage 2 (R4, #1963 (8))
None: the batch adds no switch.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
