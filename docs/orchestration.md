# Orchestration — who runs what (Spixi)

Goal: Damir talks in ONE session. Everything else runs in its own session, without him, up to the point where only he
can act (a ruling, a look, a walk, a merge). Security and product constraints: `CLAUDE.md`
(its ★ rules win). Gates, the review loop, the definitions: `docs/process.md`. Replaced texts, word for word:
`docs/process-archive.md`.

Words: **main chat** = the talk session · Mission Control: `claude/mission-control-howto.md` · **base branch** =
`redesign/frontend` · **the fork** = `Rexoflex/Spixi` (remote `origin`) · **upstream** = `ixian-platform/Spixi` (never ours
to write to) · **the three folders** = the folders Damir attaches to a chat: the project folder
`Spixi Rework Of Frontend` (it holds the clone `Spixi/` and `Claude outputs/`), its `Ixian-Core`, and `QuIXI`.

## 1 · Three kinds of session — ★ ONE TALK SESSION (#1488)

| Session | How many | Model | Talks to Damir | Does |
|---|---|---|---|---|
| **Main chat** (talk session) | ONE | Fable 5.2 | Yes — the only one | Interview, rulings, the Ready queue, starts work sessions, reads their results, records walks, writes the prompts. Changes docs and Mission Control only; no app code. Starter prompt: `claude/talk-session-prompt.md` |
| **Work session** | one per batch | the lead (§ 2) | No — through files (operator exception below) | One Ready batch up to "walk-ready" (§ 4) |
| **Sub-agent** | § 2 | § 2 | No | Its part of the agent contract, or one review scope |

**Operator exception (#1510):** in a work session that needs a device, Damir may act as operator — he runs the
session's PowerShell lines and pastes the output or types "done"; nothing else happens there. The session asks no
question in its chat and takes no ruling, dial or scope change there: a new question stops that item and goes to the
main chat through the status doc and Mission Control (§ 5). The prompt must say "operator steps: yes" and list them
(what Damir does, for how long); every other prompt stays fully unattended. An operator step that fails twice is a
stop condition for that item, not a talk.

Sessions share no memory. State moves only through the repo (branch, pull request, docs), Mission Control (the source
of truth, #1491) and the status docs (`claude/session-<name>-status.md`). A fact that is only in a chat is lost.

## 2 · Models, readers, builders — ★ AGENTS AND MODELS (#1489; readers and builders by ruling 2479, #2562)

**The lead** (#1612): the main chat proposes it in each prompt, Damir confirms it with "Ready". Claude Opus for small
fixes, developer code, scripts and research; Claude Fable 5.2 for a batch that changes wallet, payment, key or bridge
code. The lead does the context, the contract, the split, the integration, every heavy run, the verdict, the export.

**The readers of the #46 loop: "two, then one".**
- Round 1: one Claude Fable 5.2 reader for the security scope and the one risky file (the prompt names it), one Claude
  Opus reader for the rest.
- Later rounds: one fresh reader over the fix only (Claude Opus); a Fable reader again only when the fix changed the
  security scope.
- Fresh read-only readers, no fallback to another model (#1471): a reader that cannot start on its model, or declines
  a round, is a stop (§ 5). An Agent tool without a model choice cannot prove the model: stop.
- Readers run no smoke, no CSH and no break suite. They get the brief and the tree, never the lead's chat; the context
  of the lead or of a builder never reviews.

**The builders: "lean build".**
- At most 3 items per batch. One builder per file area, not per item. A fix goes back to the same builder.
- Each deliberate-break suite runs ONE time, at the end, by the lead.

| Role | Model (high effort) | Work |
|---|---|---|
| Hard build | Opus | Mechanism diagnosis, a new design, C# or bridge code, an item escalated from Sonnet |
| Standard build | Sonnet | An item with a clear contract, fix rounds, pins and the text of their deliberate breaks |
| Mechanical work | Haiku | Searches, log filters, doc consistency, string sweeps, Mission Control sync, walk sheet drafts. A Haiku sweep is never a #46 reader |

- **Route by the cost of a wrong result, not by the size of the task.** A one-line change next to a ★ rule is Opus
  work. A Fable 5.2 builder — a Fable lead that builds itself, too — only by Damir's ruling for that item (#1640).
- **Escalation:** an agent that fails twice on an item → the lead moves the item one model up, with both failed
  attempts in the brief. A failure on Opus → the lead stops the item and writes the question for Damir.
- Agent calls: `model` = `haiku` | `sonnet` | `opus` | `fable`, `effort` = `high` (go by the Agent tool's own
  description in the session). Builders work in their own copy of the tree. Only the lead starts agents: a sub-agent
  has no Agent tool. This section is Damir's standing instruction to start agents.

## 3 · The Ready queue — #1492

A work session takes only Mission Control items with status **Ready**. Only Damir sets Ready, in the main chat
("go" = Ready). An item is Ready when the main chat has written, in the session's prompt doc
(`claude/session-<name>-prompt.md`, shape `docs/templates/session-prompt.md`):

- the outcome and its criteria (walk rows, pins, measurements; the `docs/release-readiness.md` rows it closes);
- scope: in, out, and the file areas it may touch;
- every dial and design choice already decided, with its DECISIONS row;
- the budget (one walk; n CI runs — every push to an open pull request starts one `redesign-ci` run) and the base branch;
- whether the fallback is allowed (§ 6) and the commit identity of #1501: the Damir commit that it is read from;
- the DECISIONS rows the prompt names are on the base branch, or the prompt quotes them in full (#215);
- a number block for this session: DECISIONS `#<a>–#<b>`, lessons `L<a>–L<b>`, review packets `P<a>–P<b>` when the
  batch owes packets (#1494: parallel sessions never share numbers; never write outside the block).

The interview happens in the main chat, before Ready. A work session does not interview. At its start it reads its own
session doc in Mission Control: status "Ready" = go; any other status = stop and say so ("Running" = another run has
this batch; for a restart Damir sets it Ready again in the main chat).

## 4 · What a work session does

**The lean rules (ruling 2478, #2562). Every prompt carries them; they win over a longer reading list, reader count or
run count in a repo doc or a skill.**
- **A closed reading list:** the prompt names what is read whole and what in part; nothing else is read whole. The
  prompt is complete in itself: it does not chain to an older prompt.
- **The large record files are searched (`grep` the number, the name, the line), never read whole:** `DECISIONS.md`,
  `docs/decisions-index.md`, `docs/status-log.md`, `docs/security-handover-gate.md`, `docs/lessons.md`,
  `docs/release-readiness.md`, `docs/process-archive.md`, `scripts/smoke-test.mjs`, the packets, old handoffs, old
  prompts. A batch that triggers the handover gate reads the scope and the method in the head of the gate file (★).
- **Every long output goes to a file** outside the repo; the chat gets its last lines or a `grep`.
- **Each heavy run one time** (the full smoke, CSH, each break suite), at the end, by the lead, on the final tree
  (step 7); a second run only where steps 6 to 8 or § 6 ask for it.
- **Short records:** the prompt gives the limits (DECISIONS rows, lessons, the handoff, the status doc).
- **A cost report in the status doc:** each sub-agent (model, tokens), the lead's own tool calls, the smoke minutes.

**The order is fixed:**
1. **Feed context.** The reading list. Check the precondition (§ 5). Set the own session doc to "Running". The baseline:
   `docs/process.md` § F.
2. **Verify the prompt against the tree** (#215). A wrong premise → write it down and stop that item.
3. **Contract first:** `docs/contract-<batch>.md` from `docs/templates/agent-contract.md` (items,
   disjoint file ownership, interfaces, the model per file area, the pins owed). Only when the
   prompt says that the lead writes a small batch itself: no contract, and the R4 list goes into the handoff.
4. **Build.** One builder per file area (§ 2), each in its own copy. Agents run only their own pin modules
   (`node scripts/run-pins.mjs <dir/mod>`), never the full smoke.
5. **Integrate + gates.** The lead copies back the changed files, runs the pipeline (bundle BEFORE shells), the batch's
   own pins and the gates of `docs/process.md` § G2 — all but the heavy runs.
6. **#46 loop** until CLEAN, **before the batch leaves the machine** (`docs/process.md`). Between rounds the lead runs
   the pins its fix touches (first grep `smoke-test.mjs` for the tokens of every edited line, L84; an INLINE smoke pin
   touched = the full smoke at once). Not CLEAN at round 5 → stop (§ 5); a prompt may name a lower round. The export docs
   (`docs/process.md` § E) are in the tree: one push carries the batch AND them.
7. **The heavy runs, ONCE, after the last fix (#1503), on the tree that the last reader found CLEAN,** before the push.
   One at a time, nothing that executes beside the full smoke (L75, L153). A red row that needs a change = a fix round
   (the fix, that run again, a fresh reader over it), unless the prompt names another answer.
8. **Commit, push, compare link** (§ 6). `redesign-ci` runs on the pull request that Damir opens: `build-shells
   --check`, `build-locales --check`, the full smoke, CSH, a Windows compile, the size step (R2 / R5 / R6). The other
   gates of § G2 run only on the lead's machine. No macOS job: iPhone / Mac C# stays "⚠ UNCOMPILED" until Damir builds
   it (Android too). CI red → read the failing step and its annotation; a fix is a fix round (fix → full smoke → a
   fresh reader over it → the next push; that commit also updates the verdict, the handoff and the status-log text).
   The CI result goes into the status doc, not into a new commit.
9. **Walk-ready** (`docs/process.md`) → the status doc and Mission Control (own items and own session doc only).
10. **Stop.** The session never merges a pull request, never walks, never writes the next prompt, never starts the
    next batch.

A batch with no walk (docs, tooling, research) stops at the same point; its session status is "Waiting on someone"
(Damir's review and merge), not "Walk owed".

Then, in the main chat: Damir builds from the pull request branch and walks → pastes the results → the main chat
writes the `WALK` row → Damir merges. Damir decides per pull request whether the merge waits for the walk (#1502).
★ #1472 counts the WALK row, never the merge: a merged batch without its WALK row is still unwalked.

## 5 · Stop conditions (write the reason in the status doc, set Mission Control, stop)

| Condition | Action |
|---|---|
| No Agent tool, or an Agent tool without a model choice | Stop before any build. No solo build, no review on an unknown model |
| The session cannot clone the fork | Stop |
| The session cannot push a branch (a 503 answer of the credential service: wait and try again, a few times) | The fallback of § 6 **only when its prompt says "fallback allowed: yes"**; otherwise stop before any build |
| Mission Control is not reachable at the start, or the session's own session doc is not "Ready" | Stop: only Damir sets Ready (§ 3). **Change nothing in Mission Control and do not write `claude/session-<name>-status.md`** (another run may own them): report in the final message and in the project doc `claude/session-<name>-notstarted-<date>.md` |
| The read-back of a pushed commit (§ 6) fails or is not clean | Stop and tell Damir (#1546 (3)): no further push; the status doc names the result |
| A pull request has a base other than `Rexoflex/Spixi` · `redesign/frontend` (a URL outside `https://github.com/Rexoflex/Spixi/pull/`) | Close it at once, report, stop (§ 6); whoever finds it acts |
| The CI result cannot be read | Not a stop of the delivery: the status doc says "CI not read"; the main chat reads it |
| The baseline is red on an untouched tree | Check the tool versions first (L160), report, stop (#681) |
| **A task needs a risky C# part** (`CLAUDE.md` ★ C# TOUCHES NO RISKY PARTS) | Do not code it. Log it in `docs/security-review-for-be-engineer.md`. Stop that item |
| **The security handover gate triggers** (a new verb, `spixi.*` key, WebView setting, HTML sink, network fetch or log line) and the prompt does not cover it | Stop that item. (When the prompt covers it: build it by #1312 / #1478 — own switch, packet, gate section in the same batch) |
| A task would break the PARAMOUNT invariant, break an existing `ixian:` command or `executeUiCommand` call, or needs a change in Ixian-Core | Do not code it. Ixian-Core is BE-only at the pin (`097341a`). Stop that item |
| A ★ rule or a ✅ DECISIONS row would have to change | Do not change it. Write the question; stop that item |
| A design choice with real alternatives is not decided | Prepare three graded options (renders on the BUILT shell, both themes, for a visual dial). Stop that item; go on with independent items |
| A reader cannot start on the model the prompt names, or declines a round | Stop. No fallback to another model (§ 2) |
| The loop is not CLEAN at its last round (§ 4 step 6) | Stop: the batch is NOT walk-ready and is not pushed; the status doc names the open findings; the owed rounds go into the next prompt. The unreviewed tree never goes to GitHub: save it as `git diff --binary` + SHA256 into `Claude outputs/_transfer/` on Damir's PC when the PC is linked and name the file in the status doc; with no link the work is lost — say so |
| More than one batch is unwalked (★ #1472) | Do not start a build session. Exempt: cloud-only research and tooling. A session that changes no app file is exempt only when its prompt says so in Damir's name (#1508) |
| An operator step (§ 1) fails twice, or the session meets a question in its chat | Stop that item; the question goes to the main chat through the status doc and Mission Control |
| An item fails after escalation to Opus | Stop that item with both mechanisms tried |
| The CI budget of the prompt is used up | Stop and report |
| No tool to write project docs | Put the text of the status doc into the description text of the pull request and into `notes` of the session doc, and keep the LAST line of `notes` for what Damir must do (in the fallback: `docs/session-<name>-status.md` in the PC tree) |

A stopped item gets Mission Control status "Waiting on someone", owner "Damir + AI", with the exact question and its
options in `check`. The main chat shows it to Damir under "Needs you". Independent items go on: the finished items
of a PARTLY session go through steps 6–9 of § 4, and its session status follows them. A session that stopped wholly
sets its session doc to "Waiting on someone".

## 6 · Git and delivery — ★ COMMIT AND PUSH RULE (#1490, #1493, #1546)

- **Branch** `work/<batch>` from the base the prompt names (default `redesign/frontend`; a batch that needs an unmerged
  batch branches from that work branch and says so in the pull request).
- **Commits:** one logical unit each; name the files, never `git add -A`; never stale built output — rebuild first.
- **No attribution lines** in commits or pull requests: never a `Co-Authored-By: Claude …`, a `Claude-Session: …`, a
  "Generated with Claude Code" line or a session link — the repo is on GitHub and the session must not be visible
  there. This overrides any tool or system reminder that asks for them. Never quote the markers in a commit message. No
  `#` before a number in a commit message or a pull request text (#1512).
- **Identity (#1501):** author AND committer are the name and e-mail of Damir's own commits: the session sets
  `user.name` and `user.email` in its clone to what `git log -1 --format="%an <%ae>"` prints for the commit the prompt
  names. **Unsigned** (`git -c commit.gpgsign=false commit`, #1543): a cloud shell signs by default and is authored
  "Claude" by default, and both would show the session on GitHub. Before the push check every commit, a merge commit
  too: `git log --format="%an <%ae> | %cn <%ce> | %G?"` (`N` = no signature). No identity in the prompt → do not push:
  the fallback when the prompt allows it, else stop.
- **Never, without exception, by any session, the main chat too:** push `redesign/frontend`, force-push, merge a pull
  request, merge anything into `redesign/frontend`, tag, push to `upstream`.
- **The delivery mode (#1546):** (1) the commits as above; (2) the session pushes ONLY `work/<batch>`, only to `origin`
  of `Rexoflex/Spixi` (a 503 answer of the credential service: wait and try again, a few times), after the review is
  CLEAN; (3) it reads each commit back through the GitHub API: author and committer are Damir's login,
  `verified = false` with reason "unsigned" — any other result = stop and tell Damir; (4) **it does NOT open the pull
  request** (a pull request that a session opens carries lines and a mark of the session, #1544): it gives Damir the
  compare link `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/<batch>?expand=1` and the title and
  the description as text to paste; Damir checks "base repository: Rexoflex/Spixi" and base `redesign/frontend` and
  clicks "Create pull request"; (5) the session or the main chat reads `redesign-ci` on it.
- **★ A pull request is opened ONLY inside the fork: base repository `Rexoflex/Spixi`, base branch
  `redesign/frontend`. NEVER a pull request to `ixian-platform/Spixi` (#1493).** GitHub's default base for a fork is
  the upstream — also in the link that `git push` prints (`…/pull/new/work/<batch>`): never use that link. Whoever
  reads it back: `gh pr view <n> --repo Rexoflex/Spixi --json url,baseRefName,headRefName` → the url starts with
  `https://github.com/Rexoflex/Spixi/pull/` and `baseRefName` = `redesign/frontend`. A wrong base → close it at once,
  report it in the status doc, stop.
- Repo settings, CI secrets or `.github/workflows/` change only when a Ready item names that change.
- **Damir merges with "Create a merge commit"** (#1505; a squash merge can add a `Co-authored-by:` trailer).
  `redesign/frontend` is protected on GitHub (#1507): no deletion, no force push, a pull request and the two green
  `redesign-ci` jobs before every merge.
- **The base moved:** bringing the base into the work branch is a normal merge commit, unsigned, never a rebase of a
  pushed branch; on the merged tree the gates that the batch claims run again, and a fresh reader reads a code conflict
  resolved by hand. Under an open pull request a follow-up work session or the main chat does it. A pull request with
  conflicts gets no CI run.
- **The main chat's docs-only commits** follow the same rules, in its own number block: on the batch's work branch
  while its pull request is open; after the merge on a new branch `work/docs-<date>`, handed over by compare link
  (#1965 (4)). A row that records Damir's ruling or a walk needs no #46 loop; a change of rule text (`CLAUDE.md`,
  `docs/process.md`, this file) is a docs batch and gets its #46 loop before the push.
- **The fallback** (a push fails), only when the prompt says "fallback allowed: yes": the session delivers the batch
  into Damir's PC tree through the device shell (PC off: `git format-patch <base>..HEAD` + a tarball + SHA256; Damir
  runs `git am`, then the FULL pipeline), writes `docs/commit-message-<batch>.txt` (no attribution lines) and gives the
  PowerShell lines that make the branch, the commits and the pull request (`docs/templates/handoff.md` § 7). One
  fallback delivery at a time: the PC tree must be clean of other sessions' edits first. The session stops at
  "delivered": CLEAN + the export + the files in place; the pull request and CI are Damir's first steps, and a red CI
  run becomes a new Mission Control item. Session status as without it ("Walk owed" / "Waiting on someone").

## 7 · Running the sessions

- **Start:** Damir pastes the start line of the prompt doc into a NEW chat in the project, with the three folders
  attached. (A scheduled run had no push access and no link to his PC, 2026-11-12.)
- **Parallel:** two build sessions run together only when their file areas are disjoint and walk debt allows it
  (★ #1472). Cloud-only research and tooling sessions run freely.
- **Check:** the main chat reads the status doc, the pull request, the CI result and Mission Control — never the work
  session's chat. A missing status doc = the session did not finish (unless `notes` of its session doc hold the
  status text — § 5, last row).
- **CI:** `redesign-ci` runs on a pull request to `redesign/frontend`, on a push to `redesign/frontend` and by hand; a
  push to `work/*` without a pull request starts no run. A new push to an open pull request cancels the run in progress
  and starts a new one; each counts against the CI budget. Read the final state through the GitHub API
  (`…/actions/runs/<id>/jobs`, from Damir's PC shell or the skill `read-github-actions-in-browser`), never from a
  cached page (L162). Full job logs need a signed-in browser.
- **Nothing is scheduled:** a nightly task for the top Ready item (#1504) is possible in the delivery mode and not set
  up — Damir says when; the task "Spixi CI watch" (#1741) is off; "Mission Control daily sync" is off for good (ruling 2552).
- **Approvals:** an unattended run stops at any action that needs approval: keep to actions that need none.
- **Skills:** where a skill and the repo disagree, the repo text wins.

## 8 · What stays with Damir

The Ready queue · dials and rulings on 🟡 rows · the walk on real devices · opening each pull request · the merge ·
session order, release dates and tags (the freeze holds until v0.9.30; it launches when it is ready, #1479) · every
pull request to upstream, if there is ever one.

## 9 · Limits (known)

- A lead that wrote the contract is biased toward it: so readers are fresh and read the tree, not the chat.
- The cloud twin has 2 cores: one full smoke takes about an hour.
- The cloud cannot compile C#. CI compiles Windows only. CI and release builds use the clean Ixian-Core pin; Damir's PC
  Core has two modified files (handoff HK1 § 3 ④).
- Fable 5.2 can decline a security-only round → stop (§ 5). A "read-only" reader is read-only by its instructions,
  not by its tools.
- Project memory is not readable by a session: what it must know goes into project docs or the repo.
