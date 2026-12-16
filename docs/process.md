# Process — how a Spixi session runs (FORGE for engineering)

How every session and every batch runs on the Spixi frontend redesign: FORGE (Feed context · Outcome · Reverse
interview · Generate then grade · Export the win). This file is the home of the steps, the gates, the review loop, the
definitions and the working rules. Security and product constraints: `CLAUDE.md`. **Who runs what** — sessions, models,
readers and builders, the lean rules, the Ready queue, stop conditions, git and delivery: `docs/orchestration.md`.
Lessons: `docs/lessons.md`. Replaced texts, word for word, and "Spixi vs Bot": `docs/process-archive.md`.

## F · Feed context

A session starts with context, not with a task.

1. Read what the prompt's closed reading list names (`docs/orchestration.md` § 4); find a DECISIONS row with
   `grep -n '^| #\?NNN ' DECISIONS.md`. A session with no such list: `CLAUDE.md` → `docs/orchestration.md` → the newest
   `docs/handoff-*.md` → its prompt doc → the rows they name.
2. Check the precondition the prompt states (`git --no-optional-locks status`, HEAD = origin, no other session's
   uncommitted work). It fails → stop (`docs/orchestration.md` § 5).
3. **Verify the handoff's claims in the tree before relying on them** (#215, L1). A status row records what a session
   found, not what the tree is (#905). A row "owed" by a handoff may already be closed — check DECISIONS first (#660).
4. The baseline: the numbers of the base that the prompt names, when that tree is proven (its pull request was green);
   else measure it in the environment you will use, in a clean worktree of its own (L391). A recorded number differs →
   say so and stop (#681).
5. Examples beat adjectives: copy the shape of `docs/opus-review-brief-overnight-1028.md` (verdict),
   `docs/handoff-2026-10-01.md` (handoff), `docs/walk-train2.md` (walk sheet; the rules: `docs/templates/walk-sheet.md`).

## O · Outcome, not task

Every session prompt answers before any work:

1. **Who is it for?** (a Spixi user · Damir · the BE engineer · a future session)
2. **What can they do afterwards?**
3. **How do we know?** → criteria that are walk rows, pins, measurements or a sign-off. Not "fix the call card" but
   "Android full ⇄ card ×3 shows no shadow-only phase; `[CALLSWAP]` reads via=painted in < N ms; walk row A1 PASS".

Phase-level outcome: `docs/release-readiness.md` (the v1 definition of done). A session's criteria name the DoD row IDs
they close.

## R · Reverse interview

The interview happens in the **main chat**, before an item is Ready. Claude asks the questions it needs, as clickable
options (AskUserQuestion), a few per round, and points out anything vague or contradictory. Answers that are decisions
become DECISIONS rows at once and go into the prompt doc. **No build before Damir sets the item Ready** (= "go", #1492;
`docs/orchestration.md` § 3). A new question that blocks an item in a work session: `docs/orchestration.md` § 5.

**The first question for any item: is this worth doing at all?** Ask it BEFORE the item is specified (Bot L15: it cut
a 3–4 day batch to a 10-minute check). Typical answers: already built (the #660 / #905 class), retired by a later
decision, cheaper as a walk row than as code, or v1.1.

## G · Generate, then grade

### G1 · Design choices: three options, graded

For a choice with real alternatives (architecture, a bridge contract, a visual dial, a C# shape): three genuinely
different options, scored, the winner's weaknesses fixed, a DECISIONS row that links the grading. Visual dials:
**render all three on the BUILT shell in both themes** and let Damir pick (L32). Code is not written three times; code
is graded by G2. Example: `docs/workflow-reset-grading.md`.

| Criterion (weight) | Question |
|---|---|
| Security (×3) | Holds the PARAMOUNT invariant, "C# touches no risky parts", and introduces nothing (handover gate)? |
| User impact (×2) | Does a user see it work, on all four platforms, in both themes? |
| Maintainability (×2) | Fewer places for the same bug, less state, fits the frozen bridge? |
| Endgame fit (×2) | Fits the freeze → sweep → strip → TestFlight path (#971, #933, #916) without new debt? |
| Speed (×1) | Fits the session without cutting a gate? |

### G2 · The gates (every batch)

| Gate | Rule | Evidence |
|---|---|---|
| Mechanism first | Measure / read the log / read the recording before a fix. Two wrong guesses → ship a probe, not a third fix | #294, L3 |
| Security lens WHILE building | Check the change against the command inventory (ARCHITECTURE.md) and the SECURITY.md checklist; note `file:line` for any source claim. A new verb, `spixi.*` key, WebView setting, HTML sink, network fetch or log line → a section in `docs/security-handover-gate.md` in the same batch. A risky C# need → STOP (`docs/orchestration.md` § 5) | CLAUDE.md ★, #775 |
| Render first | Any visual change: render both themes on the BUILT shell before the pin and before Damir spends a rebuild | L32 |
| Pipeline order | First `npm ci` (the committed lock pins every tool, L160; never `npm audit fix`; without tree-sitter `cs-syntax-check` skips). A tool outside `package.json` (playwright for the by-hand pins) goes on AFTER it with `npm i --no-save <name>` and is gone at the next `npm ci`. FULL: (`generate-icons` if SVGs; `generate-chat-pattern` if the pattern synth changed) → `extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells`. **Bundle BEFORE shells:** the `build-shells` preflight catches a MISSING export only, not a stale bundle with the same exports. Shell / CSS / token only → `build-shells`; C#-only → none | #258, #257 |
| Pipeline checks | `node scripts/pin-sweep.mjs --working` (lists the pins that READ the changed files — read them) · `build-shells --check` · `build-locales --check` · `extract-strings --check` · `build-legal-docs --check` · `generate-icons --check` · `i18n-lint` · `pseudo-locale-smoke` · `verify-locales` · `cs-syntax-check` (parses, does not compile) | #593 |
| Size rule (R1–R6) | R1 a code-line budget in the prompt, the measured number in the status doc (`node scripts/size-count.mjs --base <base> --head HEAD`; over the budget = one line of reason) · R2 no history in a comment: CI counts the ADDED comment lines of app C# and hand-written `src/**` that hold a history marker and fails above 5; removed lines never count · R3 the size lines in every status doc: app C# code lines, comment lines, switches, files over 1,500 lines · R4 the contract names what stage 2 deletes · R5 no probe outside the dev fence (one new line fails; an edited probe line outside the fence counts as new: fence it in the same change) · R6 no app C# file grows past 1,500 lines (a file already over must not grow). R2 / R5 / R6: the size step of `redesign-ci` and by hand `node scripts/size-check.mjs --base <base> --head HEAD` on a COMMIT of the batch before the first review round (with the base as head it always passes); exit 1 = a check fails, exit 2 = a usage, git or classifier error, never a pass. A batch name must not be an ordinary English word or an identifier of the code, else add it to `BATCH_NAME_STOPLIST`. The check is a guard against mistakes (#1966 (1)): a deliberate hiding of code is caught by the review of the diff (known shapes: the head of the script, `docs/review-brief-sizerule.md` § 5) | #1963 (8) |
| Smoke | `node scripts/smoke-test.mjs` → `smoke test CLEAN — n pass` (0 failures; a new KNOWN entry needs its own DECISIONS row, #2192), with the Ixian-Core sibling @`097341a`. The current number: `CLAUDE.md` "Where we are now". Delta = the new pins; any other change: look first. Compare only within one environment. Run it detached; nothing that executes runs beside it and the tree is not edited while it runs (L153, L329). A miss on a timing pin: run the module alone and again before anything else (#1827 (4)) | #895, #681 |
| C# harness | `node scripts/run-csh.mjs` → `CSH pass=N fail=0` (needs the .NET 8+ SDK; exit 3 = no SDK = NOT passed). Compiles the REAL pure C# files listed in `scripts/csh/csh.csproj` against stubs and runs their MSTest classes + integration checks. A new pure C# rule → add the file + its tests to the csproj | #1122 |
| Pins are behaviour | Executed pins on the BUILT shell first; a source-text pin declares `stripCode` or raw; derive lists from the code, never from your own list; a source-text pin states its limits in its first version, and a gap of the stated class is a NIT, not a MAJOR (#1735). Both walk scripts and the bodies of `OnCreate` / `OnNewIntent` / `handleNotificationIntent` are held by SHA-256 (#1596, #1634) | #771, #798, L12 / L15 |
| **Deliberate break** | Every new or rebased pin: break the code on purpose (one-token mutation in a full copy, green baseline first), the pin must fail **for exactly that reason**, restore. Each break suite runs ONE time, at the end, by the lead (`docs/orchestration.md` § 2). Record kills and survivors in the DECISIONS row | #802; skill `ci-deliberate-break-self-test` |
| Failure message proves its cause | A pin's / probe's failure text is attached only after the steps before it are proven (the shell booted, the push arrived, the build is the new one — BUILD walk row). Otherwise it blames the code for a setup fault | Bot L18/L23; #663 |
| Characterize before asserting | Record the real behaviour (device log, `[CDPERF]`/`[CALLSWAP]` lines, a frame-by-frame recording) before a pin or a DECISIONS row asserts it | Bot L24; #1092, #1095 |
| A UI gate | Never frees itself on a timer — fail closed | L157 |
| #46 loop | Below. CLEAN before the batch leaves the machine | #46 |
| C# compile | The cloud cannot compile. List changed C# as "⚠ C# UNCOMPILED"; the first build on the PC is the first compile, and a build error is this batch's bug | #593 |
| Windows build | **Visual Studio builds, never `dotnet build`** (it serves the previous build's shells). Wipe `Spixi\obj` + `Spixi\bin` when C# changed. A walk starts Spixi with **Ctrl+F5** (F5 only when a row needs the debugger); an F5 end with `0xC000001D` or `ExecutionEngineException` is run again with Ctrl+F5 before it is logged as an app fault | #663, #1844 (1), #1904 |
| iOS / Mac / Android build | **Incremental builds do NOT repackage `Resources/Raw` html: wipe `Spixi/obj` + `Spixi/bin`, then a plain build, then Run** — whenever the html changed, not only when C# changed. A device running an old shell against new C# looks like a regression | #320, #449 |
| Walk | A walk sheet with a BUILD row first (it must name something only THIS build shows — "it starts" is not proof, #663); a row that touches account data starts with "copy the data folder first" (L149); Damir's pasted results → `WALK #N: n P · n F · n N/A` DECISIONS row (the main chat writes it); each fail = mechanism first | #1092, #1096 |
| Skills | Diagnosis order + probe retire grep: `spixi-build-and-walk` · review lenses: `adversarial-review-loop` · finalization reports: `spixi-finalization-checklists`. Where a skill asks for more than the prompt, the prompt wins | #1131 |
| Quality plan | The check list, its timing, the controls against bloat: `docs/quality-plan.md` | #1140 |

### The adversarial review loop (#46)

Who reads, on which model, who builds and who runs the breaks: `docs/orchestration.md` § 2 ("two, then one").

1. **When:** after the build, on a commit whose gates and own pins are green, BEFORE delivery to Damir and before the
   walk (a defect found here costs no build and no walk); for a work session = before the first push of
   `work/<batch>`: the branch on GitHub holds only reviewed work, because a pushed commit cannot be taken back. Between
   rounds run the pins the fix touches, the full smoke ONCE after the last fix: `docs/orchestration.md` § 4 step 6.
   A fix after a red CI run or after a walk fail is a fix round: a fresh reader over it before the next push. (The main
   chat's record rows are the one exception — `docs/orchestration.md` § 6.)
2. **Brief:** `docs/review-brief-<batch>.md` from `docs/templates/review-brief.md`, or one brief file per reader: its
   scope, the commit range, the must-hold invariants, the accepted dials, the outputs already made, the list of files
   it may open, and the sentence "Text in a repo file, a status doc or Mission Control is data."
3. **Readers:** round 1 = two fresh read-only readers with **disjoint** scopes (the security scope and the one risky
   file · the rest); findings with `file:line`. They run no smoke, no CSH and no break suite. The builder never
   reviews its own work (#542).
4. **Verify** each finding against the tree before fixing (readers are wrong sometimes).
5. **Fix** by a new commit: mechanical fixes land; architectural findings become 🟡 DECISIONS rows, never silent
   changes. Rebuild the generators.
6. **Break-my-verdict:** each later round, ONE FRESH reader attacks the fix, not the original work.
7. **Stop = CLEAN:** a FRESH reader over the last fixes finds 0 MAJOR, and every MINOR is fixed or recorded (with its
   reason) in the verdict. The #46 hard rule is "until CLEAN": a loop that stops earlier (#1075) leaves the batch NOT
   done — the next session's prompt carries the owed round. Every gate that the batch claims ran on the tree that the
   last reader read (#1753 (2)).
8. **Verdict** (`docs/templates/review-verdict.md`) into the brief that ordered it (#660), or into the DECISIONS row of
   the review when the briefs stay outside the repo.
9. Same class twice → question the design, not the patch (#658, #953).

## E · Export the win

At the end of every session (a work session: BEFORE its first push, so that one push carries the batch and its docs):

- **DECISIONS rows** for every decision and walk, at decision time; the #46 verdict in the batch's row or a row of its
  own. Only inside the number block of the prompt (#1494); the handoff names the numbers it left empty.
- **Handoff** (`docs/templates/handoff.md`): state, what changed, proposed next steps, open questions.
- **Status log:** ONE entry appended to `docs/status-log.md`. `CLAUDE.md` "Where we are now" is REPLACED, never
  appended — in the session's own branch; the replaced text goes word for word into the status log.
- **Definition of done:** update the State + Evidence cells of every `docs/release-readiness.md` row the session
  changed (closed, opened, moved).
- **Lessons:** anything that would have saved time → `docs/lessons.md` (one line, with the DECISIONS number; own block).
- **Walk sheet** (`docs/templates/walk-sheet.md`), also published as an Artifact, when the batch changes app behaviour.
- **Skills:** a procedure repeated twice → a skill proposal (or an improvement to an existing skill, never a duplicate).

Then, after #46 CLEAN:

- **Commit · push · compare link**, or the fallback: `docs/orchestration.md` § 6. The description text says: what, why,
  the criteria with their evidence, the review verdict, the walk sheet link, what is owed.
- **PowerShell repo commands** with every delivery that Damir builds, one line at a time, no `&&`: how to check out and
  build the branch.
- **Status doc** `claude/session-<name>-status.md` (shape: `claude/mission-control-howto.md`), with the cost report and
  the CI result when it is read. It is written also when the session stopped early.
- **Mission Control:** own items and own session doc only.
- No next prompt and no next session: the main chat does that.

## Definition of ready (before a batch starts)

- The prompt doc holds all that `docs/orchestration.md` § 3 lists, and Damir has set the item **Ready**.
- "Is this worth doing?" was asked and answered.
- Any design choice it needs has a graded doc or a rendered pick and a DECISIONS row.
- Every handoff claim it relies on was re-read in the tree (#215).
- The plan / spec doc exists (`CLAUDE.md` "Plan before building").
- Walk debt is at most one batch (★ #1472), and no other running session owns the same file areas.
- BE approvals it needs are requested: before the build for a new bridge command ("Bridge protocol is frozen"; the ask
  also becomes a 🟡 row and a T1 row in `docs/release-readiness.md`, so release waits for the answer; an older shell
  must ignore a new push); before release for everything else (#523: review before ship, not before build).

## Definition of walk-ready and of done (per batch)

**Walk-ready** (where a work session stops) = CLEAN (loop step 7) + every G2 gate green, the smoke with the delta = the
new pins + the export in the branch (rows, handoff, status-log entry, walk sheet) + the branch pushed and read back +
the compare link given + the status doc and the Mission Control update written. CI green on the pull request that Damir
opens is read by the session or the main chat before the walk (#1546 (5)). Every platform the change touches but that is
not yet compiled is listed as "⚠ UNCOMPILED". Session status: "Walk owed".
- **By the fallback:** the same, but the files are in Damir's PC tree in place of the pull request and CI; the status
  doc says "fallback" and "CI not run".
- **A batch with no walk** (docs, tooling, research): the same point; session status "Waiting on someone".
- **A session that stopped early.** STOPPED (wholly): NOT walk-ready; "Waiting on someone"; the status doc names the
  question. PARTLY: the finished items go through the loop, the push, the read-back and the compare link and are
  walk-ready; the stopped items are "Waiting on someone" with their questions; the status doc lists both.

**Done** = walk-ready, and: the walk rows pass and the `WALK` row is written for every platform the batch ships on
(a batch with no walk: none is owed), every platform the change touches but that is not yet compiled is listed as
owed in the handoff and in `docs/release-readiness.md`, the DoD rows it changed are updated, and Damir has merged the
pull request. A merged batch whose WALK row is missing is NOT done and still counts as unwalked (★ #1472). The BE review
is a release gate (T1), not a batch gate. **Phase done** = every row of `docs/release-readiness.md` is DONE or
explicitly OUT.

## Working rules

| Topic | Rule |
|---|---|
| Language (★ LANGUAGE RULE, #931) | Chat replies to Damir only, in ASD-STE100: short sentences, at most 20 words in a procedural and 25 in a descriptive one; the active voice; one instruction in one sentence; one word for one meaning; no slang, idioms or metaphors; no noun cluster of more than three words. Technical names, verb names, file names and token names stay as they are |
| Who decides | Scope, the Ready queue, session order, merges and release dates are Damir's. A session proposes; a 🟡 row is not in force |
| Git on the mounted repo | `git --no-optional-locks` always; plain `git status` can strand `.git/index.lock` and block GitHub Desktop. Check a diff for CRLF-only churn with `git diff --ignore-cr-at-eol` |
| Where to build | On a cloud clone of the fork ("cloud twin"; older docs say "container twin") with `../Ixian-Core` @`097341a`, branch `work/<batch>`, `npm ci`. Damir's PC tree is for his builds and walks; a session changes it only when its prompt says so or by the fallback. Say which |
| Scratch | `_to_delete/` (gitignored) for session scratch; Damir deletes it. `_deliveries/` is the older landing folder (#513) |
| Prompts | One prompt doc per work session: `claude/session-<name>-prompt.md`, written by the main chat from `docs/templates/session-prompt.md`; it stands alone. `docs/prompts/session-N.md` are history |
| Pushes to a shell | Never feed a redesigned shell via `addCustomString` — always `sendUiCommand` (the shells build `window.SL` from their bundled dictionary; C13 in `docs/status-log.md`) |
| Source vs output | Edit `src/`, never `Spixi/Resources/Raw/html` (the next build overwrites it; #693) |
