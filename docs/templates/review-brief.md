# Review brief — <batch name> (#<rows>)

File name: `docs/review-brief-<batch>.md`. Work order for the #46 adversarial loop (docs/process.md). Written BEFORE
round 1. The VERDICT is written back into §5 of this file when the loop closes (#660) — use
`docs/templates/review-verdict.md` for its shape.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|

Not built, and why: <list>

## 2 · How to run
- Tree: <PC tree | container twin of "<commit message>"> · range `<base>..<head>` (or the working-tree diff)
- Pipeline: <FULL | build-shells only | none> · the base's smoke: `smoke test CLEAN — <n> pass` (the batch's full smoke runs after CLEAN); the batch's gates and own pins: green · Ixian-Core @097341a <present / absent>
- Known failures: none — 0 failures: `smoke test CLEAN` with the pass count (#2192)

## 3 · Reader scopes (disjoint)
Round 1: two readers; a later round: one, over the fix only (`docs/orchestration.md` § 2). They run no smoke, no CSH and no
break suite: they read the outputs of the lead.

| Reader | Scope (files) | Focus |
|---|---|---|
| 1 · Claude Fable 5.2 | the security scope + the one risky file: <name it> | the "C# touches no risky parts" fence, the security-gate triggers, the frozen bridge grammar, isolation; correctness and threading of the risky file |
| 2 · Claude Opus | the rest: C#, shells + components, pins, records | correctness and threading of the other C#; behaviour, both themes; does each new pin fail when the behaviour breaks? derived, not author-listed cases; a source-text pin states its limits in its first version, and a gap of the stated class is a NIT, not a MAJOR (#1735) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220/#221) · WebView composes, C# signs · no WebView path into a file op ·
  no URL/address/name/text in logs · bundle BEFORE shells · <batch-specific>
- Accepted (do not re-open): <dial — DECISIONS row>

## 5 · Verdict
<CLEAN at rN | CLEAN not claimed at rN (= the batch is NOT done; the owed round goes into the next prompt — docs/process.md loop step 7) | NOT CLEAN> — paste the review-verdict here when the loop closes.
