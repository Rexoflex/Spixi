# Process archive — rule texts replaced on 2026-12-16 (batch `docsb4`)

Nothing here is in force. Each block is the text of the base (`redesign/frontend` @ `c4619da4`), word for word, that left
a rule file when each rule got one home. § 0 says where each rule stands now. The old bullets of `CLAUDE.md` "Where we
are now" stand in the `docsb4` entry of `docs/status-log.md`. The blocks stand in fences, so that their own headings do
not count; a heading inside a fence says where its text stood.

## 0 · Where each rule went (2026-12-16)

One line per rule that left its place. "Changed" = by the rulings 2478 and 2479 (Damir) and the three readings of 2478 in DECISIONS #2562; "out" = by ruling 2542; nothing else.

| It stood in | Place | Rule (short) | Home now |
|---|---|---|---|
| `CLAUDE.md` | ★ ONE TALK SESSION | The main chat interviews, records rulings, sets the Ready queue, starts sessions, reads their results | `docs/orchestration.md` § 1 |
| `CLAUDE.md` | ★ ONE TALK SESSION | Other sessions report through the repo, Mission Control and the status doc | `docs/orchestration.md` § 1 |
| `CLAUDE.md` | ★ ONE TALK SESSION | A work session takes only Ready items; "go" = Ready | `docs/orchestration.md` § 3 |
| `CLAUDE.md` | ★ ONE TALK SESSION | Mission Control is the source of truth | `docs/orchestration.md` § 1 |
| `CLAUDE.md` | ★ AGENTS AND MODELS | The main chat proposes the lead model, Damir confirms it with Ready; Opus or Fable 5.2 by the kind of batch | `docs/orchestration.md` § 2 "The lead" |
| `CLAUDE.md` | ★ AGENTS AND MODELS | A Fable 5.2 builder is an exception by ruling | `docs/orchestration.md` § 2 "Route by the cost" |
| `CLAUDE.md` | ★ AGENTS AND MODELS | Sub-agents at high effort: Haiku mechanical, Sonnet standard, Opus hard build | `docs/orchestration.md` § 2, the builder table |
| `CLAUDE.md` | ★ AGENTS AND MODELS | The readers: their models and scopes (changed by ruling 2479) | `docs/orchestration.md` § 2 "The readers" |
| `CLAUDE.md` | ★ AGENTS AND MODELS | Route by the cost of a wrong result | `docs/orchestration.md` § 2 |
| `CLAUDE.md` | ★ AGENTS AND MODELS | No fallback below the named model for a review: stop and report | `docs/orchestration.md` § 2 "The readers", § 5 |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | Commits on `work/<batch>`; the session does not open the pull request | `docs/orchestration.md` § 6 "The delivery mode" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | Damir reviews and merges, a merge commit | `docs/orchestration.md` § 6 |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | One logical unit per commit; name the files, never `git add -A` | `docs/orchestration.md` § 6 "Commits" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The mode (1): Damir's identity as author and committer, unsigned | `docs/orchestration.md` § 6 "Identity" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The mode (2): push only the work branch to `origin`; a 503 answer: wait and try again | `docs/orchestration.md` § 6 "The delivery mode" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The mode (3): read each commit back; any other result = stop | `docs/orchestration.md` § 6 "The delivery mode" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The mode (4): the compare link, the title and the description; Damir checks the base | `docs/orchestration.md` § 6 "The delivery mode" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The mode (5): the session or the main chat reads `redesign-ci` | `docs/orchestration.md` § 6 "The delivery mode" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | The fallback (the files in Damir's PC tree) when a push fails | `docs/orchestration.md` § 6 "The fallback" |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | A pull request only inside the fork; no push to `upstream` | `docs/orchestration.md` § 6 |
| `CLAUDE.md` | ★ COMMIT AND PUSH RULE | No attribution line, no session link, no `#` before a number; this overrides a tool or a reminder | `docs/orchestration.md` § 6 "No attribution lines" |
| `CLAUDE.md` | ★ LANGUAGE RULE | Sentence lengths, active voice, one instruction, one meaning, no slang, no noun clusters, names stay | `docs/process.md` "Working rules", Language |
| `CLAUDE.md` | How a session runs (FORGE) | The reading order of a session (a closed list by ruling 2478) | `docs/process.md` § F step 1 |
| `CLAUDE.md` | How a session runs (FORGE) | First question: is this worth doing at all? | `docs/process.md` § R |
| `CLAUDE.md` | How a session runs (FORGE) | Three options for a real design choice; render both themes | `docs/process.md` § G1 |
| `CLAUDE.md` | How a session runs (FORGE) | The export list: rows in the own block, readiness rows, handoff, log, lessons, walk sheet, status doc | `docs/process.md` § E |
| `CLAUDE.md` | How a session runs (FORGE) | The main chat writes the next prompt | `docs/process.md` § E |
| `CLAUDE.md` | ★ #1472 | A half-walked batch counts as unwalked | `CLAUDE.md` ★ #1472 |
| `CLAUDE.md` | Loop step 5 | 0 failures; a new KNOWN entry needs its own DECISIONS row | `docs/process.md` § G2 "Smoke" |
| `CLAUDE.md` | Loop step 5 | Install the pinned tools with `npm ci`, never `npm audit fix` | `docs/process.md` § G2 "Pipeline order" (and `CLAUDE.md` step 5) |
| `CLAUDE.md` | Loop step 5 | Start the full run detached | `docs/process.md` § G2 "Smoke" |
| `CLAUDE.md` | Loop step 5 | The chain of old smoke and CSH sums (history, no rule) | `docs/process-archive.md` § 1 (history; `docs/status-log.md` has each sum in its session entry) |
| `CLAUDE.md` | Loop step 6 | The readers and their models; the builder never reviews | `docs/orchestration.md` § 2 "The readers" |
| `CLAUDE.md` | Loop step 6 | CLEAN before the first push and before any delivery | `docs/process.md` "The adversarial review loop" step 1 |
| `CLAUDE.md` | Loop step 6 | Between rounds the touched pins; the full smoke once after the last fix | `docs/orchestration.md` § 4 steps 6 and 7 (changed: the loop starts with no full smoke before it, #2562) |
| `CLAUDE.md` | Loop step 6 | The verdict goes into its brief | `docs/process.md` "The adversarial review loop" step 8 |
| `CLAUDE.md` | Loop step 7 | What `redesign-ci` runs; no macOS job | `docs/orchestration.md` § 4 step 8 |
| `CLAUDE.md` | Loop step 7 | Walk-ready; the session stops there | `docs/process.md` "Definition of walk-ready and of done" |
| `CLAUDE.md` | Loop step 7 | It never merges, never walks, never starts the next batch | `docs/orchestration.md` § 4 step 10 |
| `CLAUDE.md` | Loop step 7 | `git --no-optional-locks` on the mounted repo | `docs/process.md` "Working rules" |
| `CLAUDE.md` | Loop step 7 | The fallback only with "fallback allowed: yes" | `docs/orchestration.md` § 5 and § 6 "The fallback" |
| `CLAUDE.md` | Loop step 8 | The BUILD row must show something only this build has | `docs/process.md` § G2 "Walk" |
| `CLAUDE.md` | Loop step 8 | The main chat writes the `WALK` row | `docs/process.md` § G2 "Walk" |
| `CLAUDE.md` | Loop step 8 | Damir decides per pull request whether the merge waits for the walk | `docs/orchestration.md` § 4, last paragraph |
| `CLAUDE.md` | Loop step 8 | Done = walk-ready, walked on every platform, merged | `docs/process.md` "Definition of walk-ready and of done" |
| `CLAUDE.md` | Hard rule #46 | Read-only audit with file:line, disjoint fixers, a fresh adversarial reviewer until CLEAN | `docs/process.md` "The adversarial review loop" |
| `CLAUDE.md` | Hard rule #46 | Rebuild the generators; run the touched pins between passes | `docs/process.md` "The adversarial review loop" step 5 |
| `CLAUDE.md` | ★ MAC RE-SYNC REMINDER | The steps after the rewrite of 2026-10-01 (out by ruling 2542: every clone is re-synced) | `docs/process-archive.md` § 1 (no longer in force) |
| `CLAUDE.md` | Where we are now | R1 / R3 by `size-count.mjs` in every status doc; a deliberate hiding is caught by the review | `docs/process.md` § G2 "Size rule" |
| `CLAUDE.md` | Where we are now | The size gate runs on a COMMIT of the batch before the first review round | `docs/process.md` § G2 "Size rule" |
| `CLAUDE.md` | Where we are now | ★ L149: copy the data folder first | `docs/process.md` § G2 "Walk" |
| `CLAUDE.md` | Where we are now | ★ L153 / L329 / L391: nothing executes beside the smoke, no edit while it runs, a baseline in its own worktree | `docs/process.md` § G2 "Smoke" and § F step 4 |
| `CLAUDE.md` | Where we are now | ★ L157: a UI gate never frees itself on a timer | `docs/process.md` § G2 "A UI gate" |
| `CLAUDE.md` | Where we are now | ★ The walk scripts and three Android bodies are held by SHA-256 | `docs/process.md` § G2 "Pins are behaviour" |
| `CLAUDE.md` | Where we are now | ★ L382: the size ceiling of the built chat page | `docs/lessons.md` L382 |
| `CLAUDE.md` | Where we are now | A missed fixed-wait row: the module alone | `docs/process.md` § G2 "Smoke" |
| `CLAUDE.md` | Where we are now | The freeze until v0.9.30; the launch when it is ready | `docs/orchestration.md` § 8 |
| `CLAUDE.md` | Where we are now | The bullets of the merged batches, the old walk debt, the old number blocks (state, no rule) | `docs/status-log.md` the `docsb4` entry, word for word |
| `docs/orchestration.md` | Head | Where a line of `docs/process.md` differs, this file and `CLAUDE.md` win | `docs/orchestration.md` Head: one home per rule; the ★ rules of `CLAUDE.md` win |
| `docs/orchestration.md` | § 2 | Escalation one model up after two failures | `docs/orchestration.md` § 2 "Escalation" |
| `docs/orchestration.md` | § 2 | An Agent tool without a model choice: stop | `docs/orchestration.md` § 2 and § 5 |
| `docs/orchestration.md` | § 3 | The fallback and the commit identity stand in the prompt | `docs/orchestration.md` § 3 |
| `docs/orchestration.md` | § 4 step 1 | Re-measure the baseline | `docs/process.md` § F step 4 (changed, #2562: measured only when the base is not proven) |
| `docs/orchestration.md` | § 4 step 4 | One agent per item (changed by ruling 2479: one builder per file area) | `docs/orchestration.md` § 2 "The builders" |
| `docs/orchestration.md` | § 4 step 5 | The deliberate break of every new pin (by ruling 2479: each suite once, at the end, by the lead) | `docs/orchestration.md` § 2 "The builders"; `docs/process.md` § G2 "Deliberate break" |
| `docs/orchestration.md` | § 4 step 7 | The export list | `docs/process.md` § E |
| `docs/orchestration.md` | § 5 | The CI result cannot be read: not a stop | `docs/orchestration.md` § 5 |
| `docs/orchestration.md` | § 5 | Not CLEAN at round 5: stop, not pushed, the diff saved | `docs/orchestration.md` § 4 step 6 and § 5 |
| `docs/orchestration.md` | § 6 | Commit author: a cloud commit is authored "Claude" by default | `docs/orchestration.md` § 6 "Identity" |
| `docs/orchestration.md` | § 6 | GitHub shows the upstream as the default base; never use the link that `git push` prints | `docs/orchestration.md` § 6 |
| `docs/orchestration.md` | § 6 | Workflows, secrets and repo settings only by a Ready item | `docs/orchestration.md` § 6 |
| `docs/orchestration.md` | § 6 | The protection of `redesign/frontend` | `docs/orchestration.md` § 6 |
| `docs/orchestration.md` | § 6 | The base moved: a merge commit, never a rebase | `docs/orchestration.md` § 6 "The base moved" |
| `docs/orchestration.md` | § 6 | The main chat's docs commits | `docs/orchestration.md` § 6 |
| `docs/orchestration.md` | § 7 | What the account allowed on 2026-11-12, the target start by a scheduled task, the cost of run 1 (dead facts) | `docs/process-archive.md` § 2 (history) |
| `docs/orchestration.md` | § 7 | The nightly task is not set up; Damir says when | `docs/orchestration.md` § 7 "Nothing is scheduled" |
| `docs/orchestration.md` | § 7 | The daily Mission Control sync (off since 2026-12-07) | `docs/orchestration.md` § 7 "Nothing is scheduled" |
| `docs/orchestration.md` | § 7 | An unattended run stops at an action that needs approval (the setting for automatic approval is a fact of the account: § 2 of this file) | `docs/orchestration.md` § 7 "Approvals" |
| `docs/orchestration.md` | § 9 | The probe of 2026-11-12 and what was not adopted from the kit (history) | `docs/process-archive.md` § 2 (history) |
| `docs/orchestration.md` | § 9 | A sub-agent has no Agent tool; only the lead starts agents | `docs/orchestration.md` § 2 "Agent calls" |
| `docs/process.md` | § F step 2 | A failed precondition: the reason in the status doc, Mission Control, stop | `docs/orchestration.md` § 5 |
| `docs/process.md` | § R | A blocking question goes into the status doc and `check`; independent items go on | `docs/orchestration.md` § 5, last paragraph |
| `docs/process.md` | § G2 "Size rule" | The stop-list of batch names | `docs/process.md` § G2 "Size rule" |
| `docs/process.md` | § G2 "Quality plan" | The controls against bloat C1–C5 | `docs/quality-plan.md` the controls table (C1–C5) |
| `docs/process.md` | § G2 "Docs" | Rows at decision time, handoff, log entry, status doc | `docs/process.md` § E |
| `docs/process.md` | Loop step 1 | The loop starts after a green smoke run (changed, #2562: no full run before the loop) | `docs/process.md` Loop step 1; `docs/orchestration.md` § 4 steps 5 and 7 |
| `docs/process.md` | Loop step 3 | 2–4 readers (changed by ruling 2479: two, then one) | `docs/process.md` Loop step 3; `docs/orchestration.md` § 2 |
| `docs/process.md` | § E | A work session writes no next prompt and starts no session | `docs/process.md` § E |
| `docs/process.md` | § E | Push, compare link, fallback | `docs/orchestration.md` § 6 |
| `docs/process.md` | § E | The main chat reads a session only through its files | `docs/orchestration.md` § 7 "Check" |
| `docs/process.md` | Definition of ready | Outcome, scope, dials, budget, number block, fallback in the prompt; the named rows on the base | `docs/orchestration.md` § 3 |
| `docs/process.md` | Working rules | Who talks | `docs/orchestration.md` § 1 |
| `docs/process.md` | Working rules | Commits and pushes; never quote the markers | `docs/orchestration.md` § 6 |
| `docs/process.md` | Working rules | CRLF-only churn | `docs/process.md` "Working rules", Git |
| `docs/process.md` | Working rules | PC off: `git format-patch` + a tarball + SHA256, `git am`, the FULL pipeline | `docs/orchestration.md` § 6 "The fallback" |
| `docs/process.md` | Working rules | Number blocks | `docs/orchestration.md` § 3 (and § E: the handoff names the empty numbers) |
| `docs/process.md` | Working rules | The Mac steps after the rewrite (out by ruling 2542) | `docs/process-archive.md` § 1 and § 3 (no longer in force) |
| `docs/process.md` | "Spixi vs Bot", "Appendix", "Appendix B" | The comparison and the old texts (history, no rule of their own) | `docs/process-archive.md` § 3 |
| `CLAUDE.md` | Loop step 8 | The Android build of a walk is Debug | `docs/process.md` § G2 "iOS / Mac / Android build" |
| `CLAUDE.md` | Hard rule, DECISIONS | A row for architecture, naming, conventions, scope | `docs/process.md` § E |
| `docs/orchestration.md` | § 4 step 3 | Contract first (changed, #2562: none when the prompt lets the lead write a small batch itself) | `docs/orchestration.md` § 4 step 3 |
| `docs/orchestration.md` | § 4 step 5 | The full smoke and CSH in the integration, before the loop (changed, #2562) | `docs/orchestration.md` § 4 step 7 |
| `docs/templates/session-prompt.md` | Rules | The delivery mode of #1546 in full | `docs/orchestration.md` § 6 "The delivery mode (#1546)" |
| `docs/templates/session-prompt.md` | Rules | The lead, the sub-agents, the readers | `docs/orchestration.md` § 2 |
| `docs/templates/session-prompt.md` | Scope | A new push or verb: a 🟡 row, a BE ask, a T1 row; an older shell must ignore it | `docs/process.md` "Definition of ready" |
| `docs/templates/session-prompt.md` | § 0 | Walk debt and the exemption by Damir's word | `docs/orchestration.md` § 5 (★ #1472 row) |
| `docs/templates/session-prompt.md` | Generate, then grade | A miss on a timing pin: the module alone, then again | `docs/process.md` § G2 "Smoke" |
| `docs/templates/session-prompt.md` | Generate, then grade | Every claimed gate runs on the tree that the last reader reads; the full smoke BEFORE that reader (changed, #2562: after CLEAN, on the same tree) | `docs/process.md` Loop step 7; `docs/orchestration.md` § 4 step 7 |
| `docs/templates/session-prompt.md` | Generate, then grade | The known shapes that pass R5 | `docs/review-brief-sizerule.md` § 5 (and the head of `scripts/size-check.mjs`) |
| `docs/templates/session-prompt.md` | Export | The walk page shows every set-up command in full; how a row makes a new account | `docs/templates/walk-sheet.md` the page rules |
| `docs/templates/session-prompt.md` | Export | After a merge of the base the gates run again; a fresh reader over a hand-resolved conflict | `docs/orchestration.md` § 6 "The base moved" |
| `docs/templates/session-prompt.md` | Export | The size lines R3 in the status doc | `docs/process.md` § G2 "Size rule" |

## 1 · `CLAUDE.md` (2026-12-16)

~~~~~text
# CLAUDE.md — Spixi Frontend Redesign

Orientation for any AI or human picking up this work. Keep it current; keep it short.

## What this is

Rework of the Spixi MAUI app's WebView frontend: consolidate 29 HTML pages → 9 flow shells, drop Bootstrap/jQuery/Font Awesome, move to Vite + vanilla JS with a token-driven stylesheet and inline SVG icons. Branch: `redesign/frontend`. The C# side stays as-is; new bridge commands are proposed only.

## Ground rules

- **★ ONE TALK SESSION (Damir, 2026-11-11, #1488).** Damir talks in ONE session: the main chat. It interviews, records rulings, sets the Ready queue, starts work sessions and reads their results. Every other session works without him and reports through files: the repo, Mission Control, its status doc. A work session takes only items with status **Ready** ("go" = Ready, #1492) and does not interview. Mission Control stays the source of truth (#1491). Full text: `docs/orchestration.md`.

- **★ AGENTS AND MODELS (Damir's standing instruction, 2026-11-11, #1489; the lead and the readers: #1612, #1606).** The main chat proposes the lead model in each prompt and Damir confirms it with "Ready" (#1612): Claude Opus for small fixes, developer code, scripts and research; Claude Fable 5.2 for a batch that changes wallet, payment, key or bridge code. (#1640 gave one item of `fixb2` to a Fable 5.2 builder by Damir's ruling; an exception — the model list is not changed.) The lead starts sub-agents at **high effort**: Haiku for mechanical work, Sonnet for standard build, Opus for hard build, and fresh read-only #46 readers: Fable 5.2 for the security-only pass and for the file where an error costs most (the prompt names it), Opus for every other reader (#1606; #1471 stays for the fresh, read-only instance). Route by the cost of a wrong result. No fallback below the named model for a review — stop and report.

- **★ COMMIT AND PUSH RULE (Damir, 2026-10-01 and 2026-11-11, #1490; the delivery mode: #1546 — replaces ★ COMMIT RULE; the old texts are kept word for word in `docs/process.md` Appendix B).** A work session commits on `work/<batch>` and pushes that branch to `origin`; it does NOT open the pull request — Damir opens it with one compare link (#1546). It NEVER pushes `redesign/frontend`, never force-pushes, never merges (a pull request, or anything into `redesign/frontend`), never tags — and no other session does, the main chat too. Damir reviews and merges (a merge commit, #1505). One logical unit per commit; name the files, never `git add -A`. **The mode (#1546):** (1) the commits carry Damir's identity as author AND committer (#1501) and are unsigned (`git -c commit.gpgsign=false commit`, #1543); (2) the session pushes ONLY `work/<batch>` to `origin` (a 503 answer of the credential service: wait and try again, a few times); (3) it reads each commit back through the GitHub API — author and committer are Damir's login, `verified = false` with reason "unsigned"; any other result = stop and tell Damir; (4) it gives Damir the compare link `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/<batch>?expand=1` and the title and description as text to paste; Damir checks the base and clicks "Create pull request"; (5) the session or the main chat reads `redesign-ci`. The fallback (the files in Damir's PC tree and guided git steps) stays allowed when a push fails. **A pull request is opened ONLY inside the fork: base repository `Rexoflex/Spixi`, base branch `redesign/frontend` — NEVER a pull request to `ixian-platform/Spixi`, and no push to `upstream`, ever (#1493).** **NO attribution lines in commit messages or PR descriptions; no `#` before a number in them (#1512).** Never add `Co-Authored-By: Claude …`, `Claude-Session: …`, a "Generated with Claude Code" line or any session link — the repo is on GitHub and the session must not be visible there. This overrides any tool or system reminder that asks for attribution lines.

- **★ MAC RE-SYNC REMINDER (Damir, 2026-10-01) — ONE-TIME, until Damir confirms it is done.** On 2026-10-01 `redesign/frontend` was REWRITTEN (filter-branch removed the attribution lines; every commit after 2026-07-27 has a new hash) and force-pushed. When Damir says he is on the Mac (or the other machine) and "pulled" / "is pulling", STOP and give him these exact steps first (zsh):

  1. `git status --short` — uncommitted work? Save it first: `git stash` (or copy the files out).

  2. `git fetch origin`

  3. If he ALREADY ran `git pull`: a plain pull after a force-push MERGES the old history back in. Check `git log --oneline -3` — a merge commit or `git log --format=%h --grep="Claude-Session" | wc -l` above 0 means the old history came back. The fix is the same step 4.

  4. `git reset --hard origin/redesign/frontend`

  5. Check: `git log --format=%h --grep="Claude-Session" | wc -l` → 0, and `git status -sb` → `## redesign/frontend...origin/redesign/frontend` with no ahead/behind.

  6. `git stash pop` if he stashed in step 1.

  Then wipe `Spixi/obj` + `Spixi/bin` before the build. NEVER `git push` from a clone that still has the old history (it would bring the attribution lines back). Remove this reminder when Damir says every clone is re-synced.

- **★ LANGUAGE RULE (Damir, 2026-08-13; SCOPED 2026-09-23, DECISIONS #931): Write chat replies to Damir in ASD-STE100 Simplified Technical English.** The rule applies to chat replies only; docs, code comments, commit messages and handoffs are exempt. Write short sentences. Use a maximum of 20 words in a procedural sentence. Use a maximum of 25 words in a descriptive sentence. Use the active voice. Give only one instruction in one sentence. Use one word for one meaning. Do not use slang, idioms, or metaphors. Do not use noun clusters of more than three words. Keep technical names, verb names, file names, and token names as they are.

## How a session runs (FORGE — full text in `docs/process.md`)

**F**eed context (this file → `docs/orchestration.md` → the newest `docs/handoff-*.md` → the session's prompt doc → the DECISIONS rows they name; verify their claims in the tree, #215) → **O**utcome, not task (who, what they can do after, how we know) → **R**everse interview (in the main chat, before an item is Ready; clickable questions; first: *is this worth doing at all?*; no build before Damir sets the item **Ready** — that is his "go", #1492; a work session does not interview) → **G**enerate, then grade (three options for a real design choice; render both themes; the agent contract; the #46 loop BEFORE delivery — before the first push of the work branch) → **E**xport (DECISIONS rows in the session's own number block (#1494), the `docs/release-readiness.md` rows it changed, handoff, status-log entry, lessons, walk sheet, the push and the compare link for Damir's pull request (#1546), the status doc `claude/session-<name>-status.md`, Mission Control, skill proposals; the main chat writes the next prompt).

**★ #1472 (Damir 2026-11-11): no new build session starts while more than one batch is unwalked; cloud-only research and tooling are exempt.** A batch is unwalked until its WALK row is recorded for every platform it ships on (a half-walked batch counts as unwalked).

## Build · walk · merge loop (per batch — the gates in `docs/process.md` §G2; who runs what in `docs/orchestration.md`)

5. **Smoke:** `node scripts/smoke-test.mjs` → `smoke test CLEAN — n pass` (0 failures; no KNOWN row since #2192 — a new KNOWN entry needs its own DECISIONS row); the delta must equal the new pins, else look first. Current: **`smoke test CLEAN — 7809 pass`** on `work/freezeprep` merged with `redesign/frontend` @ `e2cc4ca9` (= 7797 + 12, the merge of train 3, #2210; CSH 1059); before it **7797 / the 2 KNOWN (#136 · B3)** on `work/train3` (merge train 3: imgurl, fixb6, memtour on `b812b7a2`, #2202; CSH 1059); before it **`smoke test CLEAN — 7669 pass`** on `work/freezeprep` (= 7657 + 12, `pins-freezeprep/<a-receive-cap|b-clear-entries|c-summary>`, #2192; base `b812b7a2`; CSH 967 unchanged); before it **7657 / the 2 KNOWN (#136 · B3)** on `redesign/frontend` @ `e3d69266` (train 2, #2120; CSH 967); before it **7019 / the 2 KNOWN (#136 · B3)** on `work/lockb` merged with `redesign/frontend` @ `23c9c495` (= 7000 + 19, Lock batch, #1925; observed 2026-11-23); CSH 898 (= 866 + 32); before it **7000 / the 2 KNOWN (#136 · B3)** on `work/histcs` merged with `work/fixb4` = the tree of `redesign/frontend` @ `462ba3e4` (= 6985 + 15, History C#, #1867; observed 2026-11-23); CSH 866 (= 823 + 43); before it **6928 / the 2 KNOWN (#136 · B3)** on `work/leanfollow` merged with `redesign/frontend` @ `338d30f` = 6774 (Defaults batch) + 154 (Speed lean follow-up, #1784; observed 2026-11-22); CSH 806 (+0); before it **6617 / the 2 KNOWN (#136 · B3)** on `work/fixb2` merged with `redesign/frontend` @ `c0a76176` = 6564 + 53 (Fix batch 2, #1706); CSH 643 = 633 + 10; before it **6564 (expected) / the 2 KNOWN (#136 · B3)** on `work/filewalk` merged with `redesign/frontend` @ `06a4845` = 6522 + 42 (File chats and walk steps 3, #1673; the full smoke of this merged tree runs in `redesign-ci` on pull request 12 (not run in the session, so that the operator block could start); the merged tree's pins 136 / 136, CSH 633, the gates ✓); 6522 = 6516 (Fix batch 1, #1654) + 6 (Cold start 1, #1684); 6463 = 6341 + 102 (Speed lean, #1589) + 20 (Speed 1a toggle, #1618) — the SUM for `work/perfb1toggle` merged with `redesign/frontend`; each part was observed on its own branch: `BASELINE OK — 6361 pass / the 2 KNOWN` = 6341 + 20 on `work/perfb1toggle` before that merge (2026-11-16, cloud twin, jsdom 29.1.1), and 6443 = 6341 + 102 on `work/perflean` after its merge of `redesign/frontend` (before the merge the branch read `BASELINE OK — 6400 pass / the 2 KNOWN` = 6298 + 102, observed 2026-11-15 after the last fix, 44 minutes in the cloud twin, on jsdom 29.1.1; 6341 = 6298 + 43, Speed batch 1a, #1573, observed 2026-11-15) — jsdom 31 fails 6 more rows, so install the pinned tools with `npm ci` (L160, #1831: the lock pins jsdom 29.1.1 and every package under it; never `npm audit fix`); start the full run detached and poll. **C# harness:** `node scripts/run-csh.mjs` → `CSH pass=1059 fail=0` on `work/train3` (#2202); before it `CSH pass=967 fail=0` on `redesign/frontend` @ `e3d69266` (train 2); before it `CSH pass=633 fail=0` on `work/filewalk` merged with `redesign/frontend` @ `06a4845` (= 622 + 11, #1673; 622 = 607 + 15, #1684; 607 = Fix batch 1; 600 = 583 + 17, #1618) on the newest installed SDK (the cloud twin and CI use .NET SDK 10.0.x; #1122, #1129, #1135, #1149, #1150, #1160, #1166, #1185, #1186, #1206, #1209, #1226, #1241, #1242, #1250, #1251, #1256).

6. **#46 loop** (in-session; the readers by #1606: **Claude Fable 5.2** (Agent tool `model: "fable"`, #1471) for the security-only pass and for the file where an error costs most (the prompt names it), **Claude Opus** (`model: "opus"`) for every other reader; reviewers are fresh read-only instances and the builder's context never reviews; no fallback below the named model — stop and tell Damir, in a work session through its status doc and Mission Control) until CLEAN — after a green smoke run, before the batch leaves the machine (= before the first push of `work/<batch>` and before any delivery); between rounds the lead runs the pins its fix touches, and the full smoke runs ONCE after the last fix (#1503); verdict written into its brief (#660).

7. **Commit · push · compare link (the work session, after CLEAN; Damir opens the pull request, #1546):** one logical unit per commit on `work/<batch>` (name the files, never `git add -A`; no attribution lines; author AND committer = Damir's identity, unsigned, #1501, #1543); push ONLY the branch; read each commit back through the GitHub API (author and committer Damir's login, `verified = false` reason "unsigned"; any other result = stop); give Damir the compare link and the title and description to paste — the session does NOT open the pull request (★ COMMIT AND PUSH RULE). Damir checks that the base is `Rexoflex/Spixi` · `redesign/frontend` and clicks "Create pull request". `redesign-ci` runs on that pull request (two `--check` gates, the full smoke, CSH, a Windows compile, the size step (R2 / R5 / R6, #1963 (8)); no macOS job); the session or the main chat reads it. **Walk-ready = CLEAN + the branch pushed and read back + the compare link given + the export in the branch; CI green on the pull request that Damir opens is read by the session or the main chat before the walk (#1490, #1546 (5)). The work session stops there: it never merges, never walks, never starts the next batch.** Use `git --no-optional-locks` on the mounted repo. **A push fails (#1546; `docs/orchestration.md` § 6, § 7): the fallback, and only when the session's prompt says "fallback allowed: yes"** — the edits go into Damir's PC tree with `docs/commit-message-<batch>.txt` and the PowerShell repo commands, and Damir makes the branch, the commits and the pull request. Without that line: stop before any build.

8. **Walk · merge (Damir):** Damir builds from the pull request branch — **Windows = Visual Studio builds, the walk starts with Ctrl+F5 (#1844 (1)), never `dotnet build`** (#663); Android Debug; **iPhone + Mac (and Android, #449): wipe `obj`/`bin` when the html changed, then a plain build, then Run — incremental builds do not repackage Raw html** (#320); the BUILD row must show something only this build has. Walk sheet → pasted results in the main chat → a `WALK #N: n P · n F · n N/A` DECISIONS row (the main chat writes it); each fail = mechanism first. Damir reviews and merges the pull request with a merge commit (#1505); whether the merge waits for the walk: #1495 was not adopted (#1502) — he decides per pull request. A batch is Done when it is walk-ready, walked on every platform it ships on (★ #1472 counts the walk, not the merge) and merged.

**Hard rule: every significant decision gets a row in `DECISIONS.md` when it's made** — architecture, naming, conventions, scope. Reviews check 🟡 (provisional) rows first. Superseded decisions are marked, never deleted. Each session writes rows and lessons only inside the number block its prompt gives it (#1494).

**Hard rule: audit loop per milestone (DECISIONS #46).** Whenever a component set + its behavior is complete, or a major feature lands: spin up an audit agent (read-only, findings with file:line) → fixer agents (disjoint file scopes, explicit cross-file contracts) → adversarial reviewer agent → loop fix↔review until CLEAN. Mechanical fixes land directly; architectural findings become 🟡 DECISIONS rows, never silent changes. Rebuild generators; between fix and review passes run the pins the fix touches (first grep `scripts/smoke-test.mjs` for the tokens of every edited line, L84; an INLINE smoke pin touched = the full smoke at once), and run the full jsdom smoke ONCE after the last fix, before the batch leaves the machine (#1503).

## Doc index

| Doc | Purpose |

| `DECISIONS.md` | **Decision log — read before changing anything.** Every locked/provisional decision with rationale |

| `ARCHITECTURE.md` | Bridge command inventory, per-view data contracts, 29→9 consolidation, stack, i18n plan, proposed commands, BE findings |

| `SECURITY.md` | Wallet/payment isolation invariants every shell must preserve |

| `CLAUDE.md` | This file — rules + the loop + where we are now (history: `docs/status-log.md`) |

| `docs/security-review-for-be-engineer.md` | **Security handoff for the BE engineer** — shipped-C# verdict + planned-C# risk ranking + the "C# touches no risky parts" rule. If Damir mentions the risks / showing the BE engineer / the wallet wall-off, point him here. |

| `docs/security-handover-gate.md` | **★ The pre-handover gate.** The introduced-vs-inherited sweep: scope, method, output format, and the running list of exposure WE introduced (fix before handover) vs legacy (his). |

| `docs/audit/bridge-audit-A.md` | Source-level bridge audit: Chat, Contacts, Home, Launch, Wallet |

| `docs/audit/bridge-audit-B.md` | Source-level bridge audit: Settings, Scan, MiniApps, Downloads, Dev, Contributors + base class |

| `docs/audit/assets-audit.md` | HTML/JS/CSS inventory, localization mechanism, duplication analysis |

| `DESIGN_SYSTEM.md` | *(pending)* Tokens + component inventory with variants/states |

| `docs/process.md` | **How we work:** FORGE steps, the #46 loop, the gates, definition of ready / walk-ready / done, Spixi vs Bot |

| `docs/orchestration.md` | **Who runs what:** the main chat, work sessions, agents and models, the Ready queue, stop conditions, git and pull-request rules, what the account allows today |

| `docs/quality-plan.md` | The quality checks, when each lands (before / after the freeze), and the controls against bloat |

| `docs/release-readiness.md` | **★ The v1 definition of done** — every remaining item as a testable criterion, by endgame stage |

| `docs/decisions-index.md` | Find the live DECISIONS rule by area without reading 2 MB |

| `docs/lessons.md` | Rules learned, one line each, with the DECISIONS number |

| `docs/status-log.md` | The full session-by-session history (moved out of this file, #1097) |

| `docs/templates/` | Session prompt (a stand-alone work-session prompt) · agent contract · handoff · review brief · review verdict · walk sheet |

| `docs/prompts/session-N.md` | The numbered session prompts of 2026-10 (history). A session's prompt is now the project doc `claude/session-<name>-prompt.md`, written by the main chat |

| `claude/…` (project docs on claude.ai, not in the repo) | `mission-control-howto.md` (Mission Control: link, rules, data model) · `talk-session-prompt.md` (the main chat's starter prompt) · `session-<name>-prompt.md` / `-status.md` |

| `docs/handoff-*.md` | The newest handoff = where the next session starts |

| `docs/audit-refactor-plan.md` | The read-only sweep + refactor work order (endgame, #971) |

## Conventions (to firm up as we build)
~~~~~

## 2 · `docs/orchestration.md` (2026-12-16)

~~~~~text
# Orchestration — who runs what (Spixi)

Goal: Damir talks in ONE session. Everything else runs in its own session, without him, up to the point where only he
can act (a ruling, a look, a walk, a merge). Rulings: DECISIONS #1488 (one talk session) · #1489 (lead and agents) ·
#1490 (commit and push) · #1491 (Mission Control) · #1492 ("go" = Ready) · #1493 (pull requests stay in the fork) ·
#1494 (number blocks). Written 2026-11-12 by Session ORCH from the generic project kit; where Spixi's own rules are
stricter, they win. Changed since by the rulings #1500–#1511, #1546 (the delivery mode), #1606 / #1612 / #1640 (the
leads and the readers) — each changed sentence names its row. `docs/process.md` follows #1503, #1507, #1546, #1606 and
#1735 since the docs batches `docsb2` (#1952) and `docsb3` (#1839 (2), #2062); where a line of it still differs from this file
or `CLAUDE.md`, this file and `CLAUDE.md` win. The ★ rules are in `CLAUDE.md`; the gates are in `docs/process.md`.

Words: **main chat** = the talk session · **tracker** = Mission Control (`claude/mission-control-howto.md`) ·

**review loop** = the #46 loop (`docs/process.md`) · **base branch** = `redesign/frontend` (this repo has no `main`
for our work) · **the fork** = `Rexoflex/Spixi` (remote `origin`) · **upstream** = `ixian-platform/Spixi` (never ours
to write to) · **the three folders** = the folders Damir attaches to a chat: the project folder
`Spixi Rework Of Frontend` (it holds the clone `Spixi/` and `Claude outputs/`), its `Ixian-Core`, and `QuIXI` ·

**integrate** = the lead copies the agents' changed files into one tree (not a git merge).

## 1 · Three kinds of session

| **Main chat** (talk session) | ONE | Fable 5.2 | Yes — the only one | Interview, rulings, the Ready queue, starts work sessions, reads their results, records walks. Changes docs and Mission Control only; no app code. Starter prompt: `claude/talk-session-prompt.md` (it replaces the planning chat) |

| **Work session** | one per batch | Opus or Fable 5.2 (the lead): the main chat proposes it in the prompt, Damir confirms it with "Ready" (#1612) | No — through files (operator exception below) | Runs FORGE on one Ready batch up to "walk-ready" (§ 4): branch, agents, gates, the #46 loop, export, push of its branch, the compare link for Damir's pull request (#1546); CI is read on that pull request |

| **Sub-agent** | several per work session | Haiku → Opus; Fable 5.2 for the security-only reader and the reader of the riskiest file; Opus for the other readers (#1606) | No | One item of the agent contract |

Sessions share no memory. State moves only through the repo (branch, pull request, docs), Mission Control and the
status docs (`claude/session-<name>-status.md`). A fact that is only in a chat is lost.

## 2 · Models (all at high effort) — ★ AGENTS AND MODELS, #1489

| Role | Model | Work |

| Lead | Opus or Fable 5.2 — the main chat proposes it in each prompt, Damir confirms it with "Ready" (#1612): Opus for small fixes, developer code, scripts and research; Fable 5.2 for a batch that changes wallet, payment, key or bridge code | Context, outcome, the agent contract, the split, the integration, every full smoke, the verdict, the export |

| Reviewers (#46) | Fresh, read-only (#1471). Fable 5.2 (#1606): the security-only pass and the file where an error costs most (the prompt names it). Opus (#1606): every other reader | Auditors and each break-my-verdict reader. No fallback below the named model: stop |

| Standard build | Sonnet | An item with a clear contract, fix rounds, pins with their deliberate breaks |

| Mechanical work | Haiku | Searches, log filters, doc consistency, string sweeps, Mission Control sync, walk sheet drafts. A Haiku sweep is never a #46 reviewer |

- **Route by the cost of a wrong result, not by the size of the task.** A one-line change next to a ★ rule is Opus work.
  (#1640 gave one item of `fixb2` to a Fable 5.2 builder by Damir's ruling; an exception — the model list is not
  changed.)

- Agent calls: `model` = `haiku` | `sonnet` | `opus` | `fable`, `effort` = `high` (go by the Agent tool's own
  description in the session). An Agent tool without a model choice cannot prove the reviewer model (#1471): stop
  (§ 5). Builders work in their own copy of the tree. Reviewers get the brief and the tree — never the lead's chat
  (the builder's context never reviews). Only the lead starts agents: a sub-agent has no Agent tool (§ 9).

- This section is Damir's standing instruction to start agents. Without an Agent tool the lead stops (§ 5).

## 3 · The Ready queue — #1492

- whether the no-push fallback is allowed (§ 6) and, when the session can push, the commit identity of #1501 (author AND committer = the name and e-mail of the Damir commit the prompt names);

The interview happens in the main chat, before Ready. A work session does not interview. At its start a work session
reads its own session doc in Mission Control: status "Ready" = go; any other status = stop and say so ("Running" =
another run has this batch; for a restart Damir sets it Ready again in the main chat).

## 4 · What a work session does (the order is fixed)

1. **Feed context.** `CLAUDE.md` → this file → the newest `docs/handoff-*.md` → its prompt doc → the rows named.
   Check the precondition (§ 5). Set its own session doc to "Running". Re-measure the baseline in the environment it
   uses (`docs/process.md` § F).

3. **Contract first.** `docs/contract-<batch>.md` from `docs/templates/agent-contract.md`: items, disjoint file
   ownership, interfaces between items, the model per item, the pins each item owes.

4. **Build in parallel.** One agent per item, each in its own copy. Agents run only their own pin modules
   (`node scripts/run-pins.mjs <dir/mod>`). **One full smoke at a time, run by the lead, with nothing that executes
   beside it** (L75, L153).

5. **Integrate + gates.** The lead copies back the changed files, runs the pipeline (bundle BEFORE shells) and every
   gate of `docs/process.md` § G2, the deliberate break of every new pin (#802), the full smoke
   (`smoke test CLEAN — n pass`, 0 failures, delta = the new pins; #2192) and CSH.

6. **#46 loop** after the green smoke, until CLEAN, **before the batch leaves the machine** (`docs/process.md`).
   #1474 is in force (#1503): between rounds the lead runs the pins its fix touches (first grep `smoke-test.mjs` for
   the tokens of every edited line, L84; an INLINE smoke pin touched = the full smoke at once); the full smoke runs
   ONCE, after the last fix, before the batch leaves the machine. Not CLEAN at round 5 → stop (§ 5).

7. **Export into the tree:** DECISIONS rows (own block), the `docs/release-readiness.md` rows changed, the walk sheet
   (also published as an Artifact), the handoff, one status-log entry, lessons, `CLAUDE.md` "Where we are now"
   (changed only in this branch), skill proposals — the full list is `docs/process.md` § E.

8. **Commit, push, compare link** (§ 6, #1546): one push of `work/<batch>` carries the batch AND its export docs, so
   that the head CI checks is the head Damir walks; the session reads each commit back and gives Damir the compare
   link; Damir opens the pull request. `redesign-ci` runs on that pull request: `build-shells --check`, `build-locales --check`, the
   full smoke, CSH, a Windows compile, and the size step (R2 / R5 / R6). The other gates of § G2 run only on the lead's machine. No macOS job:
   iPhone / Mac C# stays "⚠ UNCOMPILED" until Damir builds it (Android too: CI does not compile it).
   CI red → read the failing step and its annotation; a fix is a fix round (fix → full smoke → a fresh #46 reader
   over it → the next push; that fix commit also updates the verdict in the brief, the handoff and the status-log text). The CI result
   goes into the status doc, not into a new commit; the main chat (or the session, while it still runs) reads it.

9. **Walk-ready = CLEAN + the branch pushed and read back + the compare link given + the export in the branch**; CI
   green on the pull request that Damir opens is read by the session or the main chat before the walk (#1490,
   #1546 (5)). Then the
   status doc `claude/session-<name>-status.md` and Mission Control (own items and own session doc only).

Then, in the main chat: Damir builds from the pull request branch and walks → pastes the results → the main chat
writes the `WALK` row → Damir merges, with a merge commit (#1505). **#1495 (P-a) was not adopted (#1502):** Damir
decides per pull request whether the merge waits for the walk. ★ #1472 counts the WALK row, never the merge: a merged batch without its
WALK row is still unwalked.

## 5 · Stop conditions (write the reason in the status doc, set Mission Control, stop)

| The session cannot push a branch (a 503 answer of the credential service: wait and try again, a few times, #1546) | The fallback of § 6 **only when its prompt says "fallback allowed: yes"**; otherwise stop before any build |

| Mission Control is not reachable at the start, or the session's own session doc is not "Ready" | Stop: only Damir sets Ready (§ 3), and the check is the gate. **Change nothing in Mission Control and do not write `claude/session-<name>-status.md`** (another run may own them): report in the final message and in the project doc `claude/session-<name>-notstarted-<date>.md` |

| The branch is pushed but a commit cannot be read back through the GitHub API, or the read-back is not clean (author and committer Damir's login, `verified = false` with reason "unsigned") | Stop and tell Damir (#1546 (3)): no further push; the status doc names the result |

| A pull request that Damir opened (or any other) has a base other than `Rexoflex/Spixi` · `redesign/frontend` — a URL outside `https://github.com/Rexoflex/Spixi/pull/` | Close it at once, report, stop (§ 6). The session does not open the pull request (#1546); whoever finds it acts |

| The CI result cannot be read | Not a stop of the delivery: the session is delivered; the status doc says "CI not read"; the main chat reads `redesign-ci` on the pull request (#1546 (5)) |

| **The security handover gate triggers** (a new verb, `spixi.*` key, WebView setting, HTML sink, network fetch or log line) and the prompt does not cover it (this limit to "not covered" is the session's reading, so that #1312 stays usable) | Stop that item. (When the prompt covers it: build it by #1312 / #1478 — own switch, packet, gate section in the same batch) |

| A #46 reviewer cannot start on the model the prompt names (Fable 5.2 or Opus, #1606) or declines a round | Stop. No fallback below the named model (#1471, #1606) |

| The #46 loop is not CLEAN at round 5 (a limit set by this file, from the kit; `CLAUDE.md` says "until CLEAN") | Stop: the batch is NOT walk-ready and is not pushed; the status doc names the open findings; the owed rounds go into the next prompt. The unreviewed tree never goes to GitHub: save it as `git diff --binary` + SHA256 into `Claude outputs/_transfer/` on Damir's PC when the PC is linked and name the file in the status doc; with no link the work is lost — say so |

| More than one batch is unwalked (★ #1472) | Do not start a build session. Exempt: cloud-only research and tooling (the ★ text). A session that changes no app file is exempt only when its prompt says so in Damir's name (#1508) |

| An operator step (§ 1, #1510) fails twice, or the session meets a question in its chat | Stop that item; the question goes to the main chat through the status doc and Mission Control. No talk in the session |

| No tool to write project docs | Put the text of the status doc into the description text that Damir pastes into the pull request (#1546) and into `notes` of the session doc, and keep the LAST line of `notes` for what Damir must do (in the fallback: `docs/session-<name>-status.md` in the PC tree) |

A stopped item gets Mission Control status "Waiting on someone", owner "Damir + AI", with the exact question and its
options in `check`. The main chat shows it to Damir under "Needs you". Independent items go on: the finished items
of a PARTLY session go through steps 6–9 of § 4, and its session status follows them ("Walk owed", or "Waiting on
someone" when they have no walk). A session that stopped wholly sets its session doc to "Waiting on someone".

## 6 · Git rules — ★ COMMIT AND PUSH RULE, #1490, #1493, #1546

- Branch `work/<batch>` from the base the prompt names (default `redesign/frontend`; a batch that needs an unmerged
  batch branches from that work branch and says so in the pull request).

- Commit one logical unit at a time. Name the files; never `git add -A`. Never commit stale built output — rebuild first.

- **No attribution lines** in commits or pull requests (★ COMMIT AND PUSH RULE), and never quote the markers. No `#`
  before a number in a commit message or a pull request text (#1512).
  **Commit author:** a commit made in a cloud clone is authored "Claude <noreply@anthropic.com>" by default (§ 9) —
  that would show the session on GitHub. By #1501 the author AND the committer are the name and e-mail of Damir's own
  commits: the session sets `user.name` and `user.email` in its clone to the two values that `git log -1
  --format="%an <%ae>"` prints for the commit the prompt names, and checks every commit it means to push with
  `git log --format="%an <%ae> | %cn <%ce> | %G?"` (author, committer and "no signature" (`N`), the merge commit
  included). The commits are unsigned, made the way the push proof made its commit (`git -c
  commit.gpgsign=false commit`, #1543, #1546): a cloud shell signs by default, and the session's signature would show
  on GitHub. No identity in the prompt → do not push: the fallback when the prompt allows it, else stop.

- **No session — the main chat too — ever pushes `redesign/frontend`, force-pushes, merges a pull request, merges
  anything into `redesign/frontend`, or tags.** These hold without exception.

- A session pushes only `work/*`, only to `origin` (`Rexoflex/Spixi`; a 503 answer of the credential service: wait and
  try again, a few times, #1546). After the push it reads each commit back through the GitHub API: author and
  committer are Damir's login, `verified = false` with reason "unsigned"; any other result = stop and tell Damir
  (#1546 (3)). It changes repo settings, CI secrets or
  `.github/workflows/` only when a Ready item names that change.

- **★ A pull request is opened ONLY inside the fork: base repository `Rexoflex/Spixi`, base branch
  `redesign/frontend`. NEVER a pull request to `ixian-platform/Spixi`.** GitHub's default base for a fork is the
  upstream — also in the link that `git push` prints (`…/pull/new/work/<batch>`): never use that link.
  **The session does NOT open the pull request (#1546):** a pull request that a session opens carries lines and a mark
  of the session that are added in transit (#1544). The session gives Damir the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/<batch>?expand=1` and the title and the
  description as text to paste (no `#` before a number, #1512; no link to a session). Damir checks that the page
  shows "base repository: Rexoflex/Spixi" and base `redesign/frontend` and clicks "Create pull request". Whoever reads
  it back: `gh pr view <n> --repo Rexoflex/Spixi --json url,baseRefName,headRefName` → the url starts with
  `https://github.com/Rexoflex/Spixi/pull/` and `baseRefName` = `redesign/frontend`. A wrong base → close the pull
  request at once, report it in the status doc, stop. **No push to `upstream`, ever.**

- Damir merges with "Create a merge commit" (#1505): the commits stay as they are and GitHub adds no `Co-authored-by:`
  trailer. By #1507 `redesign/frontend` gets protection on GitHub: a pull request and the two green `redesign-ci` jobs
  before every merge — set by Damir (read back by the main chat on the GitHub API 2026-11-23: no deletion, no force
  push, a pull request with the merge method "merge" only, the two jobs as required checks; #1839 (2)).

- When `redesign/frontend` moved under an open pull request (shared files collide: `CLAUDE.md` "Where we are now",
  `DECISIONS.md`, the status log, lessons, the index): bringing the base into the work branch is allowed (a normal
  merge commit; never a rebase of a pushed branch) and is done by a follow-up work session or by the main chat —
  the stopped session does not wake up. A pull request with conflicts gets no CI run.

- The main chat writes docs-only commits by the same rules, in its own number block: on the batch's work branch
  while its pull request is open (no app file changes, so the walked build stays valid); after the merge on a new
  branch `work/docs-<date>`, pushed and handed over as #1546 says for a work session: the compare link and the title
  and description to paste; Damir opens the pull request (#1965 (4), `docsb` Q-3 (a)). A row that records Damir's ruling or a walk needs no #46
  loop; a change of rule text (`CLAUDE.md`, `docs/process.md`, this file) is a docs batch and gets its #46 loop
  before the push.

- **The fallback (a push fails, #1546; before the push proof it was the normal path, § 7), only when the prompt says
  "fallback allowed: yes":** the session delivers the batch into Damir's PC tree through the device shell (or `git format-patch` +
  SHA256 when the PC is off), writes `docs/commit-message-<batch>.txt`, and gives the PowerShell lines that make the
  branch, the commits and the pull request (`docs/templates/handoff.md` § 7). One fallback delivery at a time: the PC
  tree must be clean of other sessions' edits first. The session stops at "delivered": CLEAN + the export + the
  files in place; the pull request and CI are Damir's first steps, and a red CI run after his push becomes a new
  Mission Control item for a follow-up session. Session status: "Walk owed" when the batch has a walk, else "Waiting
  on someone". The fallback is not the normal path.

## 7 · Running the sessions

- **Start (today):** Damir pastes the prompt doc into a NEW chat in the project, with the three folders attached.
  **Start (target):** the main chat starts the work session as a scheduled task that runs once, with the full text of
  the prompt doc as its message (each run is a fresh session; the prompt must stand alone).

- **What the account allows — checked 2026-11-12 (Session ORCH, an attended chat with the desktop app linked):**

  | Fact | Result |
  |---|---|

  | Agent tool with a model and an effort | Yes: `model` = `haiku` / `sonnet` / `opus` / `fable`; `effort` = `low` … `max` |

  | Attach `Rexoflex/Spixi` with push access and push a branch | **No** on 2026-11-12: the answer was "link your GitHub account to let Claude access repositories"; a read-only clone of the public fork worked, the GitHub API did not. **Yes since the link (#1500) and the proof of 2026-11-13 (#1544):** the push was accepted (the credential service answered 503 on the first tries); the commit read back clean (author and committer Damir's login, `verified = false` "unsigned"). A pull request opened by the session was not clean (lines and a "Generated by" link added in transit, an app mark) → #1546 |

  | Start a scheduled task that runs once | Yes (the probe task of § 9 ran; its run had no push access either and no link to Damir's PC) |

  So **a cloud session pushes its branch** (proof #1544; the mode #1546, § 6): it pushes only `work/<batch>`, reads each
  commit back, does not open the pull request and gives Damir the compare link. The fallback of § 6 stays allowed
  when a push fails; the main chat writes "fallback allowed: yes / no" into each prompt (#1546).

- **Parallel:** two build sessions run together only when their file areas are disjoint and walk debt allows it
  (★ #1472). Cloud-only research and tooling sessions run freely. Each has its own number block (#1494).

- **CI:** `redesign-ci` runs on a pull request to `redesign/frontend` and on a push to `redesign/frontend` (and by
  hand, `workflow_dispatch`); a push to `work/*` without a pull request starts no run. A new push to an open pull
  request cancels the run in progress and starts a new one (`cancel-in-progress`), and each run counts against the
  CI budget of the prompt. Cost: run #1 (2026-11-12, green) took 42 minutes for the smoke job and 7.5 minutes for
  the Windows job, in parallel (#1498). Results: the run list, the jobs and the `::error` annotations are public —
  read the final state through the GitHub API (`…/actions/runs/<id>/jobs`, from Damir's PC shell or the skill
  `read-github-actions-in-browser`); a cached page fetch can show "In progress" long after the run ended (L162).
  Full job logs need a signed-in browser.

- **Nightly:** #1497 (P-c) was decided in principle (#1504): a daily task that takes the top Ready item, only after the
  push proof — the proof ran (#1544): a session's push is clean, a pull request that it opens is not; by #1546 the task
  is possible in that mode (it would push a branch; Damir opens the pull request in the morning) — it is NOT set up;
  Damir says when. Condition (2) of #1504, that an unattended run can reach what the item needs, is checked per item. The daily Mission
  Control sync (06:52 Europe/Ljubljana) stays as it is.

- **Approvals:** an unattended run stops at any action that needs approval. A work session keeps to actions that
  need none, or the task is set to automatic approval where the organisation allows it.

- **Skills:** `lead-work-session` fits this file. The review cards for `session-handoff`,
  `forge-engineering-session`, `spixi-build-and-walk` and `adversarial-review-loop` were proposed on 2026-11-12 and
  Damir saved them the same day. **Where a skill and the repo disagree, the repo text wins.**

## 8 · What stays with Damir

The Ready queue · dials and rulings on 🟡 rows · the walk on real devices · opening each pull request (the compare
link, #1546) · the merge (a merge commit, #1505) · session order, release dates and tags (Mission Control rule 8) ·
the commit author of a session (ruled: Damir's own identity, #1501) · every pull request to upstream, if there is ever
one.

## 9 · Limits (known)

- A lead that wrote the contract is biased toward it. That is why reviewers are fresh and read the tree, not the chat.

- The cloud twin has 2 cores: one full smoke at a time (42–43 minutes on 2026-11-11), nothing that executes beside it
  (L75, L153). Install the pinned tools first with `npm ci` (L160, #1831; never `npm audit fix`).

- The cloud cannot compile C#. CI compiles Windows only; iPhone / Mac / Android C# stays "⚠ UNCOMPILED" until Damir's
  build. CI and release builds use the clean Ixian-Core pin; Damir's PC Core has two modified files (handoff HK1 § 3 ④).

- Fable 5.2 has more safeguards on security topics; a security-only round can be declined → stop condition (#1471).

- Cost: Fable 5.2 for the lead and every reader is the expensive end. Fable 5.2 reads only the security-only pass and
  the riskiest file, Opus reads the rest (#1606).

- **Answered (were open in handoff 2026-11-12 § 4):** the commit author of a session (Damir's own identity, #1501) ·
  the merge method: "Create a merge commit" (#1505; a squash merge of commits by another author adds a
  `Co-authored-by:` trailer — an attribution line) · linking GitHub for Claude (#1500; the push proven by #1544, the
  delivery mode #1546).

- **The probe (2026-11-12 11:40–11:45 UTC: one scheduled task that ran once, in the cloud, nobody present; full
  report = the project doc `claude/orch-probe-status.md`):**

  | Question | Result in an unattended scheduled run |
  |---|---|

  | Agent tool | Yes. `haiku`, `sonnet`, `opus` and `fable` each started the named model; efforts `low` … `max` were accepted. **A sub-agent has no Agent tool** — only the lead starts agents. A "read-only" reviewer is read-only by its instructions, not by its tools |

  | Push to `Rexoflex/Spixi` | **No.** `git push --dry-run` → "access denied by the git proxy: Rexoflex/Spixi is not in this session's authorized repository set"; the run has no tool to attach a repo; no GitHub account is linked. Clone and read work (public repo) |

  | GitHub Actions results | The GitHub API is refused and the run has no built-in browser; the probe did not read a result |

  | Mission Control | Page and database readable (383 items, 28 sessions). Writes were not tested by the probe; the pinned writes of Session ORCH (an attended chat) worked |

  | Project docs | All 124 readable; `project_write` works. Project memory is not readable — what a session must know goes into project docs or the repo |

  | Damir's PC | **No link** in a scheduled run: no local clone, no `Claude outputs/` folder, no device shell — unless the task is set to require the computer (not tested) |

  | Commit author | A commit made in the cloud is authored "Claude <noreply@anthropic.com>" by default |

  Consequences (the state of 2026-11-12; since then the link of #1500, the proof #1544 and the mode #1546): (1) a work session started as a scheduled task can build and test in the cloud and write project
  docs, but it cannot push, cannot open a pull request and — unless the task requires the computer and the PC is on
  — cannot put files into the PC tree; so **today a build session is started by Damir pasting the prompt into a new
  chat with the folders attached** (§ 7); (2) the commit author rule of § 6; (3) to unblock: Damir links GitHub for
  Claude, the session gets `Rexoflex/Spixi` with push access (`ixian-platform/Spixi` stays read-only), and the probe
  runs again — done: the link (#1500), the push proof by the main chat (#1544) and the delivery mode (#1546).

- Not adopted from the kit in this session (no ruling asked for them): `docs/testing.md`, `docs/release-process.md`,
  `ci/self-test.sh` + `tests/breaks/` (Spixi proves pins by a local one-token mutation, #802), `CHANGELOG.md`,
  `hotfix/<version>` branches. Branch protection was adopted later, in the form of #1507 (§ 6). Spixi's test rules stay in `docs/process.md` § G2 and
  `docs/quality-plan.md`.
~~~~~

## 3 · `docs/process.md`, with "Spixi vs Bot", "Appendix" and "Appendix B" whole (2026-12-16)

~~~~~text
# Process — how a Spixi session runs (FORGE for engineering)

How every session and every batch runs on the Spixi frontend redesign. Adapted from the FORGE method (Feed context ·
Outcome · Reverse interview · Generate then grade · Export the win) as the Spixi Bot repo runs it, plus what this
project learned in ~1 100 DECISIONS rows (`docs/lessons.md`). Written 2026-10-01 (DECISIONS #1097, #1100). Short on
purpose: the rules are in `CLAUDE.md`, the history is in `docs/status-log.md`, the rows are in `DECISIONS.md`
(find them with `docs/decisions-index.md`). **Who runs what** — the main chat, work sessions, agents and models, the
Ready queue, the git and pull-request rules — is in `docs/orchestration.md` (2026-11-12, #1488–#1494).

## F · Feed context

1. Read `CLAUDE.md` → `docs/orchestration.md` → the newest `docs/handoff-*.md` → the session's prompt doc → the
   DECISIONS rows they name (`grep -n '^| #\?NNN ' DECISIONS.md`).

2. Check the precondition the prompt states (`git --no-optional-locks status`, HEAD = origin, no other session's
   uncommitted work). Stop and tell Damir if it fails (a work session: write the reason in its status doc, set Mission
   Control, stop — `docs/orchestration.md` § 5).

4. Re-measure the baseline in the environment you will use (smoke count with or without the Ixian-Core sibling). If a
   recorded number differs, say so and stop (#681).

## O · Outcome, not task

Every session prompt (`docs/templates/session-prompt.md`) answers before any work:

Phase-level outcome: `docs/release-readiness.md` (the v1 definition of done). A session's criteria should name the
DoD row IDs they close.

## R · Reverse interview

The interview happens in the **main chat** (the ONE talk session, #1488), before an item is Ready. Claude asks the
questions it needs, as clickable options (AskUserQuestion), a few per round, and points out anything vague or
contradictory. Answers that are decisions become DECISIONS rows at once and go into the prompt doc under "Already
decided". **No build before Damir sets the item Ready — "go" = Ready (#1492).** A work session does not interview; at
its start it checks that its session doc in Mission Control is "Ready" (`docs/orchestration.md` § 3). A new question
that blocks an item is written in the status doc and in Mission Control (status "Waiting on someone", owner
"Damir + AI", the question and its options in `check`), and that item stops; independent items go on.

**The first question for any item: is this worth doing at all?** Ask it BEFORE the item is specified (Bot L15: it cut
a 3–4 day batch to a 10-minute check). Typical answers: already built (the #660/#905 class — 11 of the 19 rows the old
readiness §3 had carried were, when someone checked: `git show e7c8f6e0:docs/release-readiness.md` §3), retired by a later decision, cheaper as a walk row than as code, or v1.1.

## G · Generate, then grade

### G2 · The gates (every batch)

| Security lens WHILE building | Check the change against the command inventory (ARCHITECTURE.md) and the SECURITY.md checklist; note `file:line` for any source claim. A new verb, `spixi.*` key, WebView setting, HTML sink, network fetch or log line → a section in `docs/security-handover-gate.md` in the same batch. A risky C# need → STOP, log it in `docs/security-review-for-be-engineer.md` | CLAUDE.md ★, #775 |

| Pipeline order | First `npm ci` (the committed lock pins every tool, #1481 / #1831 / L160; never `npm audit fix`; without tree-sitter `cs-syntax-check` skips). A tool outside `package.json` (playwright for the by-hand pins) goes on AFTER it with `npm i --no-save <name>` and is gone at the next `npm ci`. FULL: (`generate-icons` if SVGs; `generate-chat-pattern` if the pattern synth changed) → `extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells`. **Bundle BEFORE shells.** The `build-shells` preflight catches a MISSING export only; a stale bundle with the same exports passes it, so the order itself is the rule. Shell / CSS / token only → `build-shells`; C#-only → none | #258, #257 |

| Pipeline checks | `node scripts/pin-sweep.mjs --working` (lists the pins that READ the changed files — read them) · `build-shells --check` · `extract-strings --check` · `build-legal-docs --check` · `generate-icons --check` · `i18n-lint` · `pseudo-locale-smoke` · `verify-locales` · `cs-syntax-check` (parses, does not compile) | #593 |

| Size rule (R1–R6) | R1 a code-line budget in the prompt, the measured number in the status doc (`node scripts/size-count.mjs --base <base> --head HEAD`; over the budget = one line of reason) · R2 no history in a comment: CI counts the ADDED comment lines of app C# and hand-written `src/**` that hold a history marker and fails above 5 (`R2_MAX_MARKER_LINES`); removed lines never count · R3 the size lines in every status doc: app C# code lines, comment lines, switches, files over 1,500 lines · R4 the contract names what stage 2 deletes · R5 no probe outside the dev fence (one new line fails; an edited probe line outside the fence counts as new: fence it in the same change) · R6 no app C# file grows past 1,500 lines (a file already over must not grow). R2 / R5 / R6: the size step of `redesign-ci` (session sizerule) and by hand with `node scripts/size-check.mjs --base <base> --head HEAD` (exit 1 = a check fails, the line starts with FAIL R2 / FAIL R5 / FAIL R6; exit 2 = a usage, git or classifier error or a diff path that is not UTF-8, never a pass; a batch name must not be an ordinary English word, else add it to `BATCH_NAME_STOPLIST`) | #1963 (8) |

| Smoke baseline | `node scripts/smoke-test.mjs` → `smoke test CLEAN — n pass` (0 failures; no KNOWN row since #2192 — a new KNOWN entry needs its own DECISIONS row). Current: the newest handoff and `CLAUDE.md` step 5 (**7669** on `work/freezeprep` = 7657 on `redesign/frontend` @ `b812b7a2` + 12, `docs/handoff-2026-11-29-freezeprep.md`), with the Ixian-Core sibling @`097341a` (#1129). Delta = the new pins; any other change: look first. Compare only within one environment | #895, #681 |

| C# harness | `node scripts/run-csh.mjs` → `CSH pass=N fail=0` (needs the .NET 8+ SDK; exit 3 = no SDK = NOT passed). Compiles the REAL pure C# files listed in `scripts/csh/csh.csproj` against stubs and runs their MSTest classes + integration checks — the MSTest project itself never runs on this branch's CI. A new pure C# rule → add the file + its tests to the csproj | #1122 |

| Pins are behaviour | Executed pins on the BUILT shell first; a source-text pin declares `stripCode` or raw; derive lists from the code, never from your own list; a source-text pin states its limits in its first version, and a gap of the stated class is a NIT, not a MAJOR (#1735) | #771, #798, L12/L15 (Bot L3/L4) |

| **Deliberate break** | Every new or rebased pin: break the code on purpose (one-token mutation in a full copy, green baseline first), the pin must fail **for exactly that reason**, restore. Record kills and survivors in the DECISIONS row | #802, Bot L5/L18; skill `ci-deliberate-break-self-test` |

| #46 loop | Below. CLEAN before the batch leaves the machine | #46, Bot L22 |

| Windows build | **Visual Studio builds, never `dotnet build`** (it serves the previous build's shells). Wipe `Spixi\obj` + `Spixi\bin` when C# changed. A walk starts Spixi with **Ctrl+F5** (Start Without Debugging; F5 only when a row needs the debugger); an F5 end with `0xC000001D` or `ExecutionEngineException` is run again with Ctrl+F5 before it is logged as an app fault | #663, #1844 (1), #1904 |

| iOS / Mac / Android build | **Incremental builds do NOT repackage `Resources/Raw` html: wipe `Spixi/obj` + `Spixi/bin`, then a plain build, then Run** — whenever the html changed, not only when C# changed (iOS #320; Android #449; apply the same on the Mac). A device running an old shell against new C# looks like a regression | #320, #449 |

| Walk | A walk sheet with a BUILD row first (it must name something only THIS build shows — "it starts" is not proof, #663); Damir's pasted results → `WALK #N: n P · n F · n N/A` DECISIONS row; each fail = mechanism first | #1092, #1096 |

| Docs | DECISIONS rows at decision time (own number block, #1494), the handoff, a status-log entry, the status doc | CLAUDE.md hard rule |

| Skills | Diagnosis order + probe retire grep: skill `spixi-build-and-walk` (steps 5, 15) · review lenses: `adversarial-review-loop` (step 5) · finalization reports (UI/a11y, polish, motion, copy, delete audit, DECISIONS keep-test, docs pruning, perf experiment log, characterization): `spixi-finalization-checklists` | #1131 |

| Quality plan | The check list and its timing (before / after the freeze) + the controls against bloat (C1 overlap → delete covered pins · C2 keep items light · C3 required export only · C4 each check names its bug type · C5 periodic prune): `docs/quality-plan.md` | #1140 |

### The adversarial review loop (#46)

1. **When:** after the build and a green smoke run, BEFORE delivery to Damir and before the walk (a defect found here
   costs no build and no walk — Bot L22). Between fix and review rounds run the pins the fix touches
   (first grep `smoke-test.mjs` for the tokens of every edited line, L84; an INLINE smoke pin touched = the full smoke at
   once); run the full smoke ONCE after the last fix, before the batch leaves the machine (#1503). Also over any fix
   round. For a work session "before delivery" = before the first push of `work/<batch>`: the branch on GitHub holds
   only reviewed work, because a pushed commit cannot be taken back (no force-push). A fix after a red CI run or after
   a walk fail is a fix round: a fresh reader over it before the next push. (#1474 is in force, #1503; option (c) of
   #1496, a push before CLEAN, is not taken. The main chat's record rows are the one exception to "only reviewed work
   on the branch" — `docs/orchestration.md` § 6.)

2. **Brief:** write `docs/review-brief-<batch>.md` from `docs/templates/review-brief.md` (scope, commit range,
   disjoint auditor scopes, must-hold invariants, accepted dials).

3. **Auditors:** 2–4 fresh read-only sub-agents (#1471; by #1606 Claude Fable 5.2 for the security-only pass and for
   the file where an error costs most, which the prompt names, and Claude Opus for every other reader; no fallback
   below the named model — stop and tell Damir, in a work session through the status doc) with **disjoint** scopes
   (typical: C# · shells/components · pins + mutation), findings with `file:line`. The builder never reviews its own work (#542).

4. **Verify** each finding against the tree before fixing (reviewers are wrong sometimes).

5. **Fix:** mechanical fixes land; architectural findings become 🟡 DECISIONS rows, never silent changes. Rebuild the
   generators; run the pins the fix touches between fix and review, and the full smoke once after the last fix (#1503).

6. **Break-my-verdict:** a FRESH reviewer attacks the fixes, not the original work, each round.

7. **Stop = CLEAN:** a FRESH reader over the last fixes finds 0 MAJOR, and every MINOR is fixed or recorded (with its
   reason) in the verdict. The #46 hard rule is "until CLEAN": a loop that stops earlier ("CLEAN not claimed at rN",
   #1075) leaves the batch NOT done — the next session's prompt carries the owed round.

8. **Verdict** (`docs/templates/review-verdict.md`) written into §5 of the brief that ordered it (#660) and summarised
   in the DECISIONS row. Since #1075 several loops had no brief — that gap is closed from session 1 on.

## E · Export the win

- **DECISIONS rows** for every decision and walk; each #46 loop's verdict in the batch's row or a row of its own. A
  session writes only inside the number block of its prompt (#1494); the handoff names the numbers it left empty.

- **Status log:** ONE entry appended to `docs/status-log.md`. `CLAUDE.md` "Where we are now" is REPLACED (≤ 10 lines),
  never appended — in the session's own branch.

- **Next steps:** proposed in the handoff ("Proposed next steps"). **A work session writes no next prompt and starts
  no other session:** the main chat writes `claude/session-<name>-prompt.md` from
  `docs/templates/session-prompt.md`. Old prompts stay.

- **Commit · push · compare link** (#1546) `work/<batch>` → `redesign/frontend`, inside the fork only (`Rexoflex/Spixi`;
  never `ixian-platform/Spixi`; `docs/orchestration.md` § 6): the session pushes only the branch, reads each commit
  back and gives Damir the compare link with the title and the description to paste: what, why, the criteria with
  their evidence, the review verdict, the walk sheet link, what is owed. The session does NOT open the pull request:
  Damir opens it and reads its base (#1493); the CI result is read on that pull request and added to the status doc after the run (#1546 (5): the session or the main chat reads it). No
  attribution lines (★ COMMIT AND PUSH RULE). The session never merges a pull request.

- **A push fails** (#1546) — only when the prompt says "fallback allowed: yes": the edits go into
  Damir's PC tree, `docs/commit-message-<batch>.txt` (no attribution lines) is written, and the PowerShell lines make
  the branch, the commits and the pull request. Without that line the session stops before any build.

- **Status doc** `claude/session-<name>-status.md` (shape: `claude/mission-control-howto.md`) with the CI result.
  The main chat reads a work session only through this doc, the pull request, CI and Mission Control — never
  through its chat. It is written also when the session stopped early.

- **Mission Control:** the "Update Mission Control" block of the howto — own items and own session doc only.

## Definition of ready (before a batch starts)

- Its outcome and criteria are written (prompt template), with the DoD row IDs it closes.

- The plan / spec doc exists (CLAUDE.md "Plan before building": nothing SHIPS without a doc reviewed by Damir + the
  BE engineer + a second AI pass), the prompt doc exists (outcome, scope with file areas, decided dials, budget,
  number block, "fallback allowed: yes / no") and Damir has set the item **Ready** in the main chat — that is "go"
  (#1492).

- Walk debt is at most one batch (★ #1472; cloud-only research and tooling are exempt), and no other running session
  owns the same file areas.

- The DECISIONS rows the prompt names are on the base branch — or the prompt quotes them in full (a row that sits
  on an unmerged docs branch or uncommitted in the PC tree cannot be verified by the work session, #215).

- BE approvals it needs are requested: before the build for a new bridge command ("Bridge protocol is frozen"; the ask
  also becomes a T1 row in `docs/release-readiness.md`, so release waits for the answer); before
  release for everything else (#523: review before ship, not before build — `docs/release-readiness.md` T1 B-1 and S10 B-2).

## Definition of walk-ready and of done (per batch)

**Walk-ready** (where a work session stops): every G2 gate is green, the smoke is `smoke test CLEAN — <n> pass` (0 failures, #2192) with the delta = the
new pins, the review verdict is CLEAN (loop step 7), the DECISIONS rows + handoff + status-log entry + walk sheet
exist in the branch, the branch is pushed and read back, the compare link is given (CI is read on the pull request that
Damir opens), and the status doc + the Mission Control update are written. Every platform the change touches but that
is not yet compiled is listed as "⚠ UNCOMPILED". Session status in Mission Control: "Walk owed".

- **By the fallback** (a push failed, "fallback allowed: yes"): the same, but in place of the pull request and CI
  the files are in Damir's PC tree with the commit-message file and the PowerShell lines; the status doc says
  "fallback" and "CI not run". The pull request and CI are Damir's first steps; a red run becomes a new item.

- **A batch with no walk** (docs, tooling, research): it stops at the same point; session status "Waiting on someone".

- **A session that stopped early.** STOPPED (wholly): NOT walk-ready; session status "Waiting on someone"; the
  status doc names the question. PARTLY: the finished items go through the #46 loop, the push, the read-back and the
  compare link (#1546; CI is read on the pull request that Damir opens) and are walk-ready; the stopped items are "Waiting on someone" with their questions; the status doc lists both.

**Done** = walk-ready, and: the walk rows pass and the `WALK` row is written for every platform the batch ships on
(a batch with no walk: none is owed), every platform the change touches but that is not yet compiled is listed as
owed in the handoff and in `docs/release-readiness.md`, the DoD rows it changed are updated, and Damir has merged the pull request
(before 2026-11-12: "Damir has committed"). A merged batch whose WALK row is missing is NOT done and still counts as
unwalked (★ #1472). The BE review is a release gate (T1), not a batch gate. **Phase done** = every row of
`docs/release-readiness.md` is DONE or explicitly OUT.

## Working rules

| Language | Chat replies to Damir in ASD-STE100 (#931). Docs, comments, commit messages and handoffs are exempt |

| Who talks | Damir talks in the ONE main chat (#1488). Work sessions report through files: the repo, Mission Control, the status doc. A fact that is only in a chat is lost |

| Git on the mounted repo | `git --no-optional-locks` always; plain `git status` can strand `.git/index.lock` and block GitHub Desktop (Bot L17) |

| Commits and pushes | A work session commits on `work/<batch>`, pushes it to `origin`; Damir opens the pull request inside the fork with the compare link (`Rexoflex/Spixi` → `redesign/frontend`; never upstream, #1493, #1546). No session ever pushes `redesign/frontend`, force-pushes, merges a pull request or tags; Damir reviews and merges (#1490, `docs/orchestration.md` § 6). One logical unit per commit. Never `git add -A` (CRLF-only churn: check with `git diff --ignore-cr-at-eol`). Never commit stale built artifacts — rebuild first. No attribution lines, and never quote the attribution markers (e.g. `Claude-Session`) in a commit message: the Mac re-sync check greps commit messages for them. Author AND committer are Damir's identity (#1501), unsigned (#1546 (1), #1543), never the cloud default |

| Where to build | On a cloud clone of the fork ("cloud twin"; older docs say "container twin") with `../Ixian-Core` @`097341a`: branch `work/<batch>`, `npm ci` (the lockfile, L160 / #1831; never `npm audit fix`), ONE full smoke at a time with nothing that executes beside it (L75, L153; 42–43 minutes on 2026-11-11). Damir's PC tree is for his builds and walks; a session changes it only when its prompt says so or as the fallback when a push fails (#1546). Say which |

| Delivery when a push fails (#1546), or when the PC is off | A FALLBACK, not the normal path, and only when the prompt says "fallback allowed: yes" (`docs/orchestration.md` § 6): the edits into Damir's PC tree through the device shell + `docs/commit-message-<batch>.txt` + the PowerShell lines; PC off → `git format-patch <base>..HEAD` + a tarball + SHA256; Damir runs `git am`, then the FULL pipeline. One fallback delivery at a time |

| Numbers | Each session gets a DECISIONS and a lessons number block (and a packet block when it owes packets) from the main chat, in its prompt. Never write outside it; unused numbers stay empty and the handoff names them (#1494) |

| Mac after the 2026-10-01 rewrite | Give the CLAUDE.md MAC RE-SYNC steps FIRST when Damir says he pulled on the Mac |

| Prompts | One prompt doc per work session: the project doc `claude/session-<name>-prompt.md`, written by the main chat from `docs/templates/session-prompt.md`. It must stand alone: a work session knows nothing of the chat. `docs/prompts/session-N.md` are the numbered prompts of 2026-10 (history; session 0 = the workflow reset, session 1 = presence/read) |

## Spixi vs Bot — which practices are shared, which differ, and why

| Practice | Bot repo | Spixi | Why |
|---|---|---|---|
| FORGE steps, reverse interview, "go" | ✅ | ✅ shared; since 2026-11-12 the interview runs in the main chat and "go" = Ready (#1488, #1492) | Same owner, same method |
| Short CLAUDE.md + `status-log.md` | ✅ one screen | ✅ about two screens | Damir: the ★ rules stay word for word in the file every session loads (#1097) |
| Numbered prompts `docs/prompts/session-N.md` | ✅ | ➖ the numbered prompts of 2026-10; now one prompt doc per work session in the project (`claude/session-<name>-prompt.md`), written by the main chat | A work session starts from a stand-alone prompt; Mission Control holds the order |
| "Is this worth doing?" before specifying | ✅ (L15) | ✅ adopted | Spixi's #660 class: many open rows were already built |
| #46 adversarial loop, disjoint scopes (Spixi readers: Fable 5.2 for the security-only pass and the riskiest file, Opus for the rest, #1606; fresh instances, #1471) | ✅ | ✅ (origin: Spixi #46) | — |
| Review BEFORE the push / delivery | ✅ (L22) | ✅ adopted (before delivery and walk) | Spixi had already moved this way; now written down |
| Deliberate-break self-test | CI job per break (GitHub Actions) | Local one-token mutation of each new pin in a full copy | Spixi: a CI workflow for `redesign/frontend` is added (`.github/workflows/redesign-ci.yml`, #1481); first run: 2026-11-12, green (#1498) (`dotnet.yml` runs on master/development only); the gate is the local smoke suite |
| Failure marker proves the setup first (L18/L23) | Marker per case in CI | Pin failure text after the boot/push is proven; BUILD walk row proves the build is new | Spixi's equivalent faults are a stale shell (#663) and a missing Core sibling |
| Characterize before asserting (L24) | Trace the client cascade | Device logs, probe lines, frame-by-frame recordings | Spixi's truth is on four devices |
| CI is the gate | ✅ | ➖ partly: `redesign-ci` runs on every pull request to `redesign/frontend` (#1481: two `--check` gates + smoke + CSH + a Windows compile + the size step (R2 / R5 / R6, #1963 (8)); first run: 2026-11-12, green (#1498)). No macOS job; MAUI on four platforms needs Damir's machines. Gate = the lead's smoke + CI on the pull request + the walk | Branch protection is set (#1507; read back on the GitHub API 2026-11-23, #1839 (2)); Damir merges |
| Mutation tool (Stryker), fuzzing (SharpFuzz) | ✅ planned | ❌ not adopted | JS shells + uncompiled C# in the cloud; hand mutation is the proven method here (#802) |
| Batch rubric in the PR | ✅ | ➖ since 2026-11-12 the pull request is opened by Damir with the compare link (#1490, #1493, #1546); its text, written by the session, carries the criteria with evidence and the verdict (the CI result goes to the status doc after the run; by #1546 (5) the session or the main chat reads `redesign-ci`) | The DECISIONS row + review verdict stay the record |
| Design rubric weights | correctness, member impact, self-hosting… | security, user impact, maintainability, endgame fit, speed | Different product; Spixi has no self-hosting axis |
| Walk sheets on devices | ❌ (bot is headless) | ✅ Spixi-only | Visual app on four platforms |
| Render both themes before a pin | ❌ | ✅ Spixi-only | Visual app |
| `docs/examples/` folder | ✅ | ❌ not adopted | Spixi's own newest docs are the examples (§F step 5) |
| Branch protection / semantic version tags | ✅ | Branch protection ✅ adopted in the form of #1507 (a pull request + the two green `redesign-ci` jobs before every merge) — set by Damir (#1839 (2): read back by the main chat on the GitHub API 2026-11-23: no deletion, no force push, a pull request with the merge method "merge" only, the two `redesign-ci` jobs as required checks); semantic version tags ❌ not adopted now | Spixi merges once at the end (#916); the store version is a DoD row. Work branches `work/<batch>` and pull requests inside the fork are adopted (#1490) |
| "Already decided" block in the prompt | ✅ | ✅ adopted (template) | Stops a session re-opening settled rows |
| One talk session · Ready queue · lead + agents by model · number blocks | (kit) | ✅ adopted 2026-11-12 (#1488–#1494; `docs/orchestration.md`) | Damir: one chat to talk in; everything else runs alone up to walk-ready |
| CI-push budget per session | ✅ | ➖ adapted: a build/walk budget ("one walk per batch") stated in the prompt when it matters | Damir's builds and walks are the scarce resource, not CI runs |
| One review file per round (`docs/reviews/`) | ✅ | ❌ not adopted | One brief per loop with the verdict in §5 is enough here (#660); rounds go in its table |

## Appendix — the original CLAUDE.md workflow loop (2026-07, word for word)

Kept so nothing is lost; the loop above supersedes it in detail, not in meaning.

1. **Scope** — pick the smallest next unit (a shell, a token group, a component).
2. **Draft doc** — write/update the relevant concise .md before or alongside the work.
3. **Build** — against the mock bridge; runnable in a browser.
4. **Verify** — check against the command inventory + SECURITY.md checklist; note file:line for any source claim.
5. **Review** — Damir + BE, plus a second-AI pass. Capture corrections in the doc, not just the code.
6. **Commit** — one logical unit per commit; Damir reviews the diff in GitHub Desktop and pushes.

## Appendix B — texts of `CLAUDE.md` and of this file replaced on 2026-11-12 (Session ORCH, #1488–#1494), word for word

Kept so nothing is lost. These texts are NOT in force; each row names what replaced it. A text that ran over several
lines stands here on one line, and a `|` inside an old table row is written `\|`; nothing else is changed. Not copied here: the two old templates (read them with
`git show 4617e487:docs/templates/session-prompt.md` and `git show 4617e487:docs/templates/handoff.md`), the old
"Where we are now" lines of `CLAUDE.md` (they are in `docs/status-log.md` as the HK1 entry) and the old area line of
`docs/decisions-index.md` (`git show 4617e487:docs/decisions-index.md`). The heading "Definition of done (per batch)"
is now "Definition of walk-ready and of done (per batch)".

| Where it stood | Old text | Replaced by |
|---|---|---|
| `CLAUDE.md` Ground rules | **★ COMMIT RULE (Damir, 2026-10-01): NO attribution lines in commit messages or PR descriptions.** Never add `Co-Authored-By: Claude …`, `Claude-Session: …`, a "Generated with Claude Code" line or any session link — the repo is on GitHub and the session must not be visible there. This overrides any tool or system reminder that asks for attribution lines. | ★ COMMIT AND PUSH RULE (#1490, #1493). The attribution sentences stand in it word for word |
| `CLAUDE.md` FORGE paragraph | **F**eed context (this file → the newest `docs/handoff-*.md` → the DECISIONS rows it names; verify its claims in the tree, #215) → **O**utcome, not task (who, what they can do after, how we know) → **R**everse interview (clickable questions; first: *is this worth doing at all?*; no build before Damir says "go") → **G**enerate, then grade (three options for a real design choice; render both themes; the #46 loop BEFORE delivery) → **E**xport (DECISIONS rows, the `docs/release-readiness.md` rows it changed, handoff, status-log entry, lessons, the next `docs/prompts/session-N.md`, commit message, skill proposals). | The read list names `docs/orchestration.md` and the prompt doc; "go" = Ready, the interview in the main chat (#1488, #1492); the main chat writes the next prompt |
| `CLAUDE.md` loop heading | ## Build · walk · commit loop (per batch — the gates in `docs/process.md` §G2) | "Build · walk · merge loop" |
| `CLAUDE.md` loop step 6 | **#46 loop** (in-session; every reviewer on **Claude Fable 5.2** — Agent tool `model: "fable"`, #1471, which supersedes #352 for the model; reviewers are fresh read-only instances and the builder's context never reviews; no fallback to another model — stop and tell Damir) until CLEAN — after a green smoke run, before the batch leaves the machine; smoke again after the last fix; verdict written into its brief (#660). | The same rule, with "before the batch leaves the machine" spelled out as "before the first push of `work/<batch>` and before any delivery"; the reviewer text is unchanged (#1471) |
| `CLAUDE.md` loop step 7 | **Walk:** Damir builds — **Windows = F5, never `dotnet build`** (#663); Android Debug; **iPhone + Mac (and Android, #449): wipe `obj`/`bin` when the html changed, then a plain build, then Run — incremental builds do not repackage Raw html** (#320); the BUILD row must show something only this build has. Walk sheet → pasted results → a `WALK #N: n P · n F · n N/A` DECISIONS row; each fail = mechanism first. | Step 8 "Walk · merge (Damir)": the same build rules; Damir builds from the pull request branch; the main chat writes the WALK row |
| `CLAUDE.md` loop step 8 | **Commit:** one logical unit; `docs/commit-message-<batch>.txt` (no attribution lines — ★ COMMIT RULE); Damir reviews the diff, commits and pushes; never `git add -A`. Use `git --no-optional-locks` on the mounted repo; give the PowerShell repo commands with every delivery. | Step 7 "Commit · push · pull request (the work session, after CLEAN)" (#1490). The old flow stays as the no-push fallback |
| `CLAUDE.md` Hard rule (first) | **Hard rule: every significant decision gets a row in `DECISIONS.md` when it's made** — architecture, naming, conventions, scope. Reviews check 🟡 (provisional) rows first. Superseded decisions are marked, never deleted. | The same text + one sentence: number blocks (#1494) |
| `CLAUDE.md` Doc index | `docs/process.md` \| **How we work:** FORGE steps, the #46 loop, the gates, definition of ready / done, Spixi vs Bot | "ready / walk-ready / done"; a new row for `docs/orchestration.md` |
| `CLAUDE.md` Doc index | `docs/templates/` \| Session prompt · handoff · review brief · review verdict · walk sheet | + the agent contract |
| `CLAUDE.md` Doc index | `docs/prompts/session-N.md` \| Numbered session prompts; the highest number is the next one to paste | History; a session's prompt is the project doc `claude/session-<name>-prompt.md` |
| this file § F step 1 | 1. Read `CLAUDE.md` → the newest `docs/handoff-*.md` → the DECISIONS rows it names (`grep -n '^\| #\?NNN ' DECISIONS.md`). | The read list names `docs/orchestration.md` and the prompt doc |
| this file § R | Before building, Claude asks the questions it needs, as clickable options (AskUserQuestion), a few per round, and points out anything vague or contradictory. **No build before Damir says "go".** Answers that are decisions become DECISIONS rows at once. | § R above (#1488, #1492) |
| this file § G2 "Docs" | Docs \| DECISIONS rows at decision time, the handoff, a status-log entry, the next prompt \| CLAUDE.md hard rule | "… the status doc" in place of "the next prompt" |
| this file § E | - **DECISIONS rows** for every decision and walk; each #46 loop's verdict in the batch's row or a row of its own (next free number stated in the handoff). | § E above: the number block (#1494) |
| this file § E | - **Handoff** (`docs/templates/handoff.md`): state, what changed, what is next, open questions. | "proposed next steps" in place of "what is next" |
| this file § E | - **Next prompt:** `docs/prompts/session-<N+1>.md` from `docs/templates/session-prompt.md`. Old prompts stay. | § E above: the main chat writes the next prompt (#1488) |
| this file § E | - **Commit message:** `docs/commit-message-<batch>.txt` — no attribution lines (★ COMMIT RULE). Damir commits and pushes. | § E above: commit · push · pull request (#1490); the file stays for the fallback |
| this file, Definition of ready | - The plan / spec doc exists and Damir has said "go" (CLAUDE.md "Plan before building": nothing SHIPS without a doc reviewed by Damir + the BE engineer + a second AI pass). | "go" = Ready (#1492) + the walk-debt and file-area line |
| this file, Definition of done | Every G2 gate is green, the review verdict is CLEAN (loop step 7), the walk rows pass on the platforms walked, every platform the change touches but not yet compiled or walked is listed as owed in the handoff and in `docs/release-readiness.md`, the DECISIONS rows + handoff + status-log entry + next prompt exist, the DoD rows it changed are updated, and Damir has committed. | Walk-ready + Done above |
| this file, Working rules | Commits \| One logical unit per commit; Damir reviews the diff in GitHub Desktop, commits and pushes. Never `git add -A` (CRLF-only churn: check with `git diff --ignore-cr-at-eol`). Never commit stale built artifacts — rebuild first. No attribution lines, and never quote the attribution markers (e.g. `Claude-Session`) in a commit message: the Mac re-sync check greps commit messages for them | The row of the same topic above |
| this file, Working rules | Where to build \| Either on Damir's PC tree via the device shell, or on a cloud clone ("container twin") with `../Ixian-Core` @`097341a`; smoke runs in the cloud (~5 min). Say which | The row of the same topic above |
| this file, Working rules | Delivery when the PC is off \| `git format-patch <base>..HEAD` + a tarball + SHA256; Damir runs `git am`, then the FULL pipeline | The row of the same topic above |
| this file, Working rules | Prompts \| `docs/prompts/session-N.md`; session 0 = the workflow reset (2026-10-01); session 1 = presence/read | The row of the same topic above |
| this file, Spixi vs Bot | FORGE steps, reverse interview, "go" \| ✅ \| ✅ shared \| Same owner, same method | The row of the same practice above |
| this file, Spixi vs Bot | Numbered prompts `docs/prompts/session-N.md` \| ✅ \| ✅ from session 1 \| One obvious "next" file instead of a stacked prompt | The row of the same practice above |
| this file, Spixi vs Bot | CI is the gate \| ✅ \| ❌ not adopted \| Workflow added (#1481: smoke + CSH + gates + a Windows compile); first run not proven. MAUI on four platforms needs Damir's machines. Gate = smoke + the walk | The row of the same practice above |
| this file, Spixi vs Bot | Batch rubric in the PR \| ✅ \| ❌ not adopted as a file \| Spixi has no PRs on this branch; the DECISIONS row + review verdict carry the same evidence | The row of the same practice above |
| this file, Spixi vs Bot | Branch protection / semantic version tags \| ✅ \| ❌ not adopted now \| Spixi merges once at the end (#916); the store version is a DoD row | The row of the same practice above |
| this file, Spixi vs Bot | Deliberate-break self-test \| CI job per break (GitHub Actions) \| Local one-token mutation of each new pin in a full copy \| Spixi: a CI workflow for `redesign/frontend` is added (`.github/workflows/redesign-ci.yml`, #1481); its first run is not proven (`dotnet.yml` runs on master/development only); the gate is the local smoke suite | The row of the same practice above |

Also superseded, outside these two files (marked there or history, not rewritten): "never commit / push from the
cloud" and "Damir commits and pushes" in the session rules of the prompts before 2026-11-12 (e.g.
`docs/prompts/session-21.md`); DECISIONS #1097 and #1100 (marked 2026-11-12); step 6 of the 2026-07 loop in the
appendix above; `docs/lessons.md` L25 says "before the batch leaves the machine" and is unchanged — it holds as written.
~~~~~

## 4 · `docs/templates/session-prompt.md`, whole (2026-12-16)

~~~~~text
# Work-session prompt — template

The main chat writes one prompt doc per work session: the project doc `claude/session-<name>-prompt.md`. The work
session starts with this text as its only message (pasted by Damir into a new chat, or as a scheduled task that runs
once — `docs/orchestration.md` § 7), so it must stand alone: a work session knows nothing of the main chat. Keep the
work items concrete (file:line, measured numbers, DECISIONS rows). Everything Damir decided in the interview goes
under "Already decided". The numbered prompts `docs/prompts/session-N.md` are history. The delivery mode of #1546 is
in the "Rules:" line of the block and its full text stands below the block ("Delivery mode"): a prompt does not have
to carry it again. A prompt names the lead model and the riskiest file (#1612, #1606); the rest of the model rules is
in `CLAUDE.md` ★ AGENTS AND MODELS.

```
You are the lead of work session "<name>" for the Spixi frontend redesign (Claude <Opus | Fable 5.2>: the main chat
proposes the lead model and Damir confirms it with "Ready", #1612 — Opus for small fixes, developer code, scripts and
research; Fable 5.2 for a batch that changes wallet, payment, key or bridge code). You run unattended:
Damir is not in this session. Chat replies, if any, in ASD-STE100 (#931). Mission Control session id: `<id>`.
Batch name: <batch> → branch work/<batch>, from base <redesign/frontend | work/<other batch>>.
Read CLAUDE.md, docs/orchestration.md, docs/handoff-<latest>.md, then DECISIONS <rows>.
Your number blocks: DECISIONS #<a>–#<b> · lessons L<a>–L<b> · review packets P<a>–P<b> (if any). Never write
outside them (#1494).
Operator steps: <none — you ask Damir NO question and take no ruling in this chat; a question goes into your status
doc with its options, that item stops, the other items go on | yes (#1510) — Damir runs the PowerShell lines of these
steps and pastes the output or types "done", nothing else happens in the chat: <the steps: what Damir does, for how
long>; a step that fails twice stops that item>.
Already decided (do not re-open): <rulings and dials with their DECISIONS rows>.
If a ★ rule or a ✅ DECISIONS row would have to change: do not change it; write the question; stop that item.

## 0 · Precondition (stop if one fails — docs/orchestration.md § 5; write the reason in the status doc)
- You have an Agent tool with a model choice and an effort.
- Mission Control (claude/mission-control-howto.md) is reachable and your session doc `<id>` has status "Ready" —
  only Damir sets it ("Running" = another run has this batch: stop). If this check fails: change NOTHING in
  Mission Control, do not write claude/session-<name>-status.md, report in claude/session-<name>-notstarted-<date>.md.
  If it holds: set the session doc to "Running".
- Push (the delivery mode of #1546): you can clone Rexoflex/Spixi and push a branch (check before any build), and the
  commit identity (#1501) is: <the name and e-mail of Damir's commit "<message>", read with `git log -1
  --format="%an <%ae>" <commit>`, set as `user.name` / `user.email` in your clone, `commit.gpgsign` false | not
  ruled>. You do not create the pull request. If you cannot push, or no identity is ruled → fallback allowed: <yes / no>. "no" = stop before any build.
  "yes" = deliver by the fallback of docs/orchestration.md § 6 (Damir's PC tree + docs/commit-message-<batch>.txt +
  the PowerShell lines), one delivery at a time.
- Base: origin/<base> = "<commit message>" (find commits by message, not by hash); no uncommitted work of another
  session in the tree you use. Use `git --no-optional-locks` on the mounted repo.
- Walk debt (★ #1472; count it in Mission Control and CLAUDE.md "Where we are now"): at most one batch is unwalked
  — or this session is exempt: <not exempt (a build session) | exempt by the ★ text: cloud-only research / cloud-only
  tooling | exempt by Damir's word: "<quote, date>" (#1508: a docs batch, a tracker change or a tooling session that
  needs Damir's PC or a device is not exempt by itself — the main chat asks Damir each time)>.
- Baseline in YOUR environment (cloud twin with ../Ixian-Core @097341a): first `npm ci` (the lockfile pins every
  tool, L160, #1831; never `npm audit fix`)
  → the --check gates green → smoke `smoke test CLEAN — <n> pass` (0 failures, #2192) → `CSH pass=<n> fail=0`. A different
  number: check the tool versions, say so, stop (#681). ONE full smoke at a time, nothing that executes beside it
  (L75, L153); start it detached and poll.
Rules: lead = <Opus | Fable 5.2> (#1612); sub-agents at high effort (Haiku mechanical · Sonnet standard build · Opus
hard build; <no Fable builder | a Fable 5.2 builder for <part>, by Damir's ruling #<n>>). #46 readers are fresh and
read-only (#1471), by #1606: Fable 5.2 for the security-only pass and for <the file where an error costs most: name it
here>, Opus for every other reader — no fallback below the named model: stop and report. After #46 CLEAN, the delivery
mode of #1546: (1) commit on work/<batch>, author AND committer = Damir's identity (#1501), unsigned (`git -c
commit.gpgsign=false commit`, #1543); (2) push ONLY work/<batch> to origin of Rexoflex/Spixi (a 503 answer of the
credential service: wait and try again, a few times); (3) read each commit back through the GitHub API: author and
committer are Damir's login, `verified = false` with reason "unsigned" — any other result = stop and tell Damir;
(4) do NOT open the pull request: give Damir the compare link
https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/<batch>?expand=1 and the title and the
description as text to paste (no # before a number, #1512; no link to a session) — Damir checks the base
(Rexoflex/Spixi · redesign/frontend) and clicks "Create pull request"; (5) the session or the main chat reads
redesign-ci; Damir merges with a merge commit (#1505). NEVER ixian-platform/Spixi, never the link that git push
prints. Never push redesign/frontend, never force-push, never merge, never tag, no push to upstream. ★ No
attribution lines or session links in any commit message, commit-message file or pull request text. Verify every claim
below in the tree before building (#215).

## Outcome (O)
For: <Spixi user | Damir | BE engineer | a future session>
After this session: <one sentence>
We know it worked when (each = a walk row, a pin, a measurement or a sign-off; name the DoD row IDs it closes):
  - <criterion → check>  (DoD <ID>)
  - <criterion → check>  (DoD <ID>)

## Scope
In: <items>  ·  File areas you may touch: <folders>  ·  Out (do not touch): <items>
Constraints: the bridge protocol is frozen unless BE approves a new command (a new push or verb = a 🟡 DECISIONS
row + a BE ask + a T1 row in docs/release-readiness.md; an older shell must ignore it) · #1312: a change in OUR code
that BE reviews at handover ships behind a flag with the old path as the fallback + a security-only #46 at high
effort + one review packet in docs/be-review-pack/ + its gate row · #1478: every such change keeps its OWN switch,
never one switch per area · the security handover gate (a new verb, spixi.* key, WebView setting, HTML sink, network
fetch or log line → its section in docs/security-handover-gate.md in this batch) · C# touches no risky parts (a risky
need → STOP that item, log it in docs/security-review-for-be-engineer.md) · the PARAMOUNT isolation invariant ·
Ixian-Core is BE-only at the pin.
Budget: one walk for this batch · <n> CI runs (every push to the open pull request starts one redesign-ci run).
Size budget (R1, #1963 (8)): <n> app C# code lines for the batch (and <n> in src/ beside it), counted by `node
scripts/size-count.mjs --base <base> --head HEAD` (the delta of app C# code lines). Going over it needs one line of
reason in the status doc.

## Work items
<numbered items; for each: the finding, the measured mechanism or "measure first", what to build, the pins, the
deliberate break, the render, a model hint if any>

## Questions (R)
The interview is done in the main chat. Do not interview. If a new question blocks an item: write the question with
its options in the status doc and in Mission Control (status "Waiting on someone", owner "Damir + AI", the question
in `check`), stop that item, go on with independent items. An undecided design choice with real alternatives:
prepare three graded options (docs/process.md §G1; renders on the BUILT shell, both themes, for a visual dial) and
stop that item.

## Generate, then grade (G) — the order is fixed (docs/orchestration.md § 4)
Contract first: docs/contract-<batch>.md (docs/templates/agent-contract.md) — disjoint file ownership, one agent per
item, own scratch folders; agents run only their own pin modules, never the full smoke, never commit.
Code: every gate in docs/process.md §G2 — mechanism first, the FULL pipeline with the bundle BEFORE the shells, pins
that pass the deliberate-break test (#802), pin-sweep --working, smoke `smoke test CLEAN — <n> pass` (0 failures, #2192) with
the delta = the new pins, CSH. List changed C# as "⚠ C# UNCOMPILED". A source-text pin states its limits in its first
version; a gap of the stated class that a reader finds later is a NIT, not a MAJOR (#1735, #1746). Every gate that the
batch claims runs on the tree that the last reader reads: the full smoke and every packaged or built run on the final
tree BEFORE that reader starts (#1753 (2), session leanfollow). A miss on a timing pin: run the module alone and
re-run it before anything else (#1827 (4); L153, #1457 ⑥, #1463).
Size rule (#1963 (8)): R2 (no history in a comment), R5 (no probe outside the dev fence) and R6 (no app C# file grows past
1,500 lines; a file already over it must not grow) are checked by the size step of redesign-ci (session sizerule) and by hand with `node
scripts/size-check.mjs --base <base> --head HEAD` before the push (exit 1 = a check fails; exit 2 = a usage, git or classifier error or a diff path that is not UTF-8, never a pass).
An edited probe line outside the fence counts as new for R5: fence it in the same change. A batch name must not be
an ordinary English word or an identifier of the code (its pins folder and handoff name become history markers for
R2), or the same pull request adds it to `BATCH_NAME_STOPLIST` in `scripts/size-check.mjs`.
R2 and R5 are a guard against mistakes (#1966 (1)): a deliberate hiding of code is caught by the review of the diff, not
by this check. Known shapes let a probe written on purpose pass R5; the list is not complete (the limits in the head of
`scripts/size-check.mjs`; more in `docs/review-brief-sizerule.md` § 5). Among them are the three MAJOR shapes of round 3:
a `#region x // see /*` line makes the code lines after it, up to the next `*/`, read as a comment.
An interpolated string `$"{x:/*}"` makes the lines up to the next `*/` read as a comment.
A Unicode format character inside `P1Perf` (or another probe name) hides the name from the probe patterns.
R4: the contract names what stage 2 deletes of the batch (docs/templates/agent-contract.md, "Stage 2 (R4)").
Review: write docs/review-brief-<batch>.md; the #46 loop until CLEAN (every reader a fresh read-only instance, #1471:
Claude Fable 5.2 for the security-only pass and for the file where an error costs most, Claude Opus for every other
reader, #1606; the builder's context never reviews; no fallback below the named model — stop), BEFORE the batch
leaves the machine = before the first push; between rounds the pins the fix touches (first grep the smoke for the
tokens of every edited line, L84; an INLINE smoke pin touched = the full smoke at once) and the full smoke ONCE after
the last fix (#1503); not CLEAN at round 5 → stop; verdict into the brief.

## Export (E), the delivery by #1546, then stop
Into the tree, before the push: DECISIONS rows (own block) · the docs/release-readiness.md rows this session changed
· walk sheet (docs/templates/walk-sheet.md), also published as an Artifact — its page shows every set-up command of
the sheet in full, and a row that needs a new account says how: a second data folder (WALK #1828; the Defaults walk);
the page format and the walk rules up to 2026-11-28 (cards, Ctrl+F5, "Open Spixi" after `adb install`, a log extract to
a file, the seed button once): `docs/templates/walk-sheet.md`
· handoff (docs/templates/handoff.md,
with the PowerShell repo commands for Damir) · one status-log entry · CLAUDE.md "Where we are now" replaced (in this
branch) · lessons (own block).
Then: the commits on work/<batch> (one logical unit each) → when the base moved, merge the newest base into the branch
right before the push (`git -c commit.gpgsign=false merge --no-ff`, a merge commit, no rebase; allowed by #1490) →
on the merged tree, the gates the batch claims again (the full smoke, the pins, its own checks; #1753 (2)), and a
fresh reader over a code conflict resolved by hand, as #1801 did → check author,
committer and "no signature" of EVERY commit to be pushed, the merge commit included → ONE push of
work/<batch> → read each commit back (#1546 (3)) → the compare link with the title and the description to paste
(what, why, criteria with evidence, verdict, walk sheet link, what is owed; no # before a number, no link to a
session, no attribution lines). You do NOT create the pull request. Damir opens it; redesign-ci runs on it and the
session or the main chat reads it: walk-ready = CLEAN + the branch pushed and read back + the compare link given +
the export in the branch, and CI green on that pull request is read before the walk (#1490, #1546 (5)); a red run =
read the failing step and its annotation, fix, the full smoke on the fixed tree, a fresh #46 reader over that tree,
the next push (inside the CI
budget; that commit also updates the verdict in the brief and in the DECISIONS row, the handoff, the status-log and
CLAUDE.md "Where we are now").
Fallback (only with "fallback allowed: yes", and only when a push fails — #1546): no push — the files into Damir's PC
tree, docs/commit-message-<batch>.txt (no attribution lines), the PowerShell lines that make the branch, the commits
and the pull request.
Last: the status doc claude/session-<name>-status.md (shape: claude/mission-control-howto.md; with the compare link,
the title and the description to paste, and the CI result when it is read; and the size lines of R3: the size table
of the final tree and the delta against the base, from `node scripts/size-count.mjs --base <base> --head HEAD` — app
C# code lines, comment lines, switches, files over 1,500 lines, #1963 (8)) ·
skill proposals for any procedure repeated. No next prompt, no next session: the main chat does that. You never
merge a pull request and never walk.

## Update Mission Control (mandatory, last step)
<paste the block from claude/mission-control-howto.md>
```

## Delivery mode — DECISIONS #1546 in full (#215)

The text of row #1546 as `DECISIONS.md` holds it (the decision, its rationale, its status; only the line breaks
differ). The "Rules:" line of the block above carries the same mode in short, so a prompt made from this template
need not quote the row again. Its sentences on the docs batch and on "until then each prompt quotes this row" are
done since session `docsb` (#1892).

> **THE DELIVERY MODE OF A WORK SESSION: THE SESSION PUSHES ITS BRANCH; DAMIR OPENS THE PULL REQUEST WITH ONE
> LINK.** Damir, main chat 15:20: "a" (option A of three: A the session pushes the branch and Damir opens the pull
> request · B the session also opens the pull request and Damir removes the footer each time · C no change, the
> fallback). The mode, as the proof ran it (#1544): (1) the session commits on `work/<batch>` in its cloud clone,
> author AND committer = Damir's identity (#1501), read from `git log` of one of his commits; the commits are
> unsigned, made the way the proof made its commit (`git -c commit.gpgsign=false commit`, #1543); no attribution
> line; no `#` before a number (#1512). (2) It pushes ONLY `work/<batch>` to `origin` of `Rexoflex/Spixi` (a 503
> answer of the credential service: wait and try again, a few times). Never `redesign/frontend`, never a force-push,
> a merge or a tag. (3) It reads the commit back through the GitHub API: author and committer are Damir's login,
> `verified = false` with reason "unsigned"; any other result = stop and tell Damir. (4) It does NOT open the pull
> request. It gives Damir the compare link
> `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/<batch>?expand=1` and the title and the
> description as text to paste (no `#` before a number, no link to a session). Damir checks that the base is
> `Rexoflex/Spixi` · `redesign/frontend` and clicks "Create pull request". (5) The session or the main chat reads
> `redesign-ci`; Damir merges with a merge commit (#1505). The fallback (the files in Damir's PC tree and guided git
> steps) stays allowed when a push fails. This replaces "fallback only" of #1500 / #1511 ⑤ for new prompts and
> answers the open point of #1545. The rule texts (`CLAUDE.md` ★ COMMIT AND PUSH RULE, `docs/orchestration.md` § 7 /
> § 9, the session-prompt template) change with the docs batch; until then each prompt quotes this row. The nightly
> task of #1504 is possible in this mode (it would push a branch; Damir opens the pull request in the morning) — it
> is NOT set up; Damir says when.
>
> Rationale: Main chat 2026-11-13 15:20: Damir ("a"); the proof of #1544 showed that a pushed branch is clean and a
> pull request opened by a session is not
>
> Status: ✅ decided (Damir)
~~~~~

## 5 · `docs/templates/agent-contract.md` and `docs/templates/review-brief.md`, the changed lines (2026-12-16)

~~~~~text
# Agent contract — <batch>

## 2 · Items and ownership (file scopes are disjoint)

| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |

## 4 · What each agent returns

- Per pin: the command (`node scripts/run-pins.mjs <dir/mod>`), the green output line, the break it made (one-token
  mutation in a full copy, #802), the red line with the failing key.

## 5 · Integration order and checks (the lead)

3. The full smoke (one at a time, nothing that executes beside it, L153) + CSH → the #46 loop until CLEAN (between
   rounds the pins the fix touches; the full smoke ONCE after the last fix — #1503) → the export docs →
   commit, ONE push of `work/<batch>`, read each commit back, the compare link for Damir's pull request (#1546),
   `redesign-ci` is read on that pull request (`docs/orchestration.md` § 4).

# Review brief — <batch name> (#<rows>)

## 2 · How to run

- Pipeline: <FULL | build-shells only | none> · smoke before: `smoke test CLEAN — <n> pass` · Ixian-Core @097341a <present / absent>

## 3 · Auditor scopes (disjoint)

| Auditor | Scope (files) | Focus |

| A | C# | correctness, threading, the "C# touches no risky parts" fence |

| B | shells + components | behaviour, both themes, the frozen bridge grammar, the security-gate triggers |

| C | pins | does each new pin fail when the behaviour breaks? deliberate break per pin; derived, not author-listed cases; a source-text pin states its limits in its first version, and a gap of the stated class is a NIT, not a MAJOR (#1735) |
~~~~~
