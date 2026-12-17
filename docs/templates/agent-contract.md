# Agent contract — <batch>

File name: `docs/contract-<batch>.md`. The lead writes it BEFORE any agent starts (`docs/orchestration.md` § 4).
Every agent gets this file plus its own row. An agent that needs a file outside its row stops and asks the lead.

## 1 · Base
- Tree: `work/<batch>` @ "<commit message>" · baseline: `smoke test CLEAN — <n> pass` (0 failures, #2192) · CSH <n> ·
  tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (L160; they come from `npm ci`, the committed lock; never `npm audit fix`)
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312,
  #1478: own switch, old path = the fallback) · the security handover gate triggers · edit `src/`, never
  `Spixi/Resources/Raw/html` · no commit, no push, no full smoke, nothing in Ixian-Core · a comment says what or
  why, never history (R2); no probe outside the dev fence (R5); no app C# file grows past 1,500 lines, and a file already over it must not grow (R6) (#1963 (8))

## 2 · Items and ownership (file scopes are disjoint)
| File area (its items) | Agent: one per file area, not per item | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + the text of one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| 1 | builder-a | <sonnet / opus> | | | | `_to_delete/a/` |
| 2 | builder-b | | | | | `_to_delete/b/` |
| — | sweep (a search helper for the lead — NOT a #46 reviewer, #1471) | haiku | none (read-only) | | a findings list with `file:line` | `_to_delete/s/` |

Model by the cost of a wrong result (`docs/orchestration.md` § 2): C#, bridge and security-lens items = Opus.

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape (arguments, types, order, errors) | Provider | Consumer |
|---|---|---|---|

A change to this table goes through the lead; both sides get the new text.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs <dir/mod>`), the green output line, the break it wrote (one-token
  mutation, #802) and the red line it expects. The lead runs each break suite ONE time, at the end.
- What it could not prove (⚠ C# UNCOMPILED, unrun, not rendered).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back per agent, changed files only → the FULL pipeline (bundle BEFORE shells) → the `--check` gates.
2. Pin registrations in `scripts/smoke-test.mjs`: check the scope each line landed in; grep the smoke for the tokens
   of every edited line (the INLINE pins, L84).
3. The #46 loop until CLEAN (a fix goes back to the same builder; between rounds the pins the fix touches) → each heavy
   run ONE time on the CLEAN tree: CSH, the full smoke (nothing that executes beside it, L153), each break suite →
   the export docs are in the branch → ONE push of `work/<batch>`, read each commit back, the compare link for Damir's pull request (#1546),
   `redesign-ci` is read on that pull request (`docs/orchestration.md` § 4).

## 6 · Stage 2 (R4, #1963 (8))
The plan says what stage 2 deletes of this batch. List, per switch the batch adds:

| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| <name> | | | |

Write "none" when the batch adds no switch.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
