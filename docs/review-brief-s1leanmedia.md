# Review brief — s1leanmedia (the lean media store rules; #2240–#2249)

File name: `docs/review-brief-s1leanmedia.md`. Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE
round 1. The VERDICT is written back into § 5 when the loop closes (#660).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| H1 the lean rewrite | `ChatMediaStoreRules.cs` rewritten to fewer lines with the SAME behaviour: same public and internal surface, same results, same exceptions, same files created / renamed / deleted in the same order relative to the one `writeLock`, same `seq` draws, same link checks; every swallowing catch carries a one-line reason; comments without history | `Spixi/Utils/ChatMediaStoreRules.cs` | #2240 |
| b12 | the builder kept every text anchor of key b12 (`noIoThroughLinks`), so no anchor moved; fix round 1 added the new IO helper `dropFile(` to b12's first-IO list and wrote the list's limit in the pin (the rule unchanged; break in the contract § 11) | `scripts/pins-photo1a/b-store.mjs` (b12 only) | #2240 |

Not built, and why: the four "not made" items of the size check § A (the source tag + header scan design, the
never-throw catches, one generation per account, `wipeKind` through `listFiles`) — each drops a check or a ruled
behaviour. No switch (a pure rewrite; the old file is the fallback by a revert).

## 2 · How to run
- Tree: the container twin of "Merge pull request #34 from Rexoflex/work/train3" (`e2cc4ca9`) + the working-tree diff of
  this batch; the base file: `git show e2cc4ca9:Spixi/Utils/ChatMediaStoreRules.cs`.
- Pipeline: none (one C# file + one pin module) · smoke before: `BASELINE OK 7797 / the 2 KNOWN` · CSH 1059 ·
  Ixian-Core @097341a present · .NET SDK 10.0.115 · `TZ=America/Los_Angeles`.
- Gates the lead ran: CSH with `scripts/csh` byte-identical · the `pins-photo1a` modules and the whole-tree scanners ·
  `cs-syntax-check` · the differential test (`/home/claude/scratch/diff/run.sh <file>`) · `size-count` / `size-check` ·
  the full smoke once on the final tree.
- Known failures: the 2 KNOWN (#136 · B3).

## 3 · Auditor scopes (disjoint)
| Reader | Model | Scope | Focus |
|---|---|---|---|
| A | Claude Fable 5.2 | `Spixi/Utils/ChatMediaStoreRules.cs`, new against old, member by member | the same behaviour: every input class (null, empty, malformed, huge), every exception path, the lock scopes and the order of IO inside them, the `seq` draws, the delete paths (deleteMessage, deleteChat, deleteSource / scanSource, wipe, wipeKind, sweepOrphans, prune, countAndSweep, toTrash, deleteTree), the link checks, the off-thread work (`later`) |
| B | Claude Fable 5.2 | the same diff, security only | the ★ rules: C# names every file from its own hashed values (no input text reaches a path); writes and deletes only inside the root; no IO through a link (reparse point), no tree walk through a link; no log line, network, bridge, Preferences or SecureStorage; every public member never throws; introduced-vs-inherited (a new exposure = MAJOR) |
| C | Claude Opus | the member table (`docs/contract-s1leanmedia.md` § 8) against both trees; the callers; the pin | every non-private member kept with its exact signature and `#if` arm; the table's numbers re-counted; the b12 re-base keeps its rule and states its limits; the catches with a reason; the comments without history (R2); the claims in the record docs |
| D (from round 2) | Claude Opus | the fixes of the round before | break-my-verdict: attack each fix and the readers' CLEAN |

Each round: a FRESH Fable 5.2 reader of `ChatMediaStoreRules.cs` (#1606; the prompt names the file).

## 4 · Non-negotiables and accepted dials
- Must hold: no WebView path into a file op · no URL / address / name / text in logs (the store has no log at all) · the
  harness tests unchanged (`git diff --stat -- scripts/csh` = 0 lines; #1963 (6)) · no public surface change (callers in
  `ChatMediaStore.cs` and the pages untouched) · one risky thing per batch (#1972 (3)): the delete paths.
- Accepted (do not re-open): #1963 (6) the rewrite in stage 1 · #1842 the switches stay until stage 2 (none here) ·
  #1844 (7), (8) · the four "not made" items.
- Grading: MAJOR = a behaviour difference on any input or schedule (a file kept that the old class deleted, or deleted
  that it kept; a different result or exception; a lock scope changed), or a ★ breach · MINOR = a weaker comment, a
  missing reason, a pin whose stated limit is not written · NIT = wording.

## 5 · Verdict
**CLEAN at round 3** (MAJOR per round 0 · 0 · 0; every MINOR fixed or recorded with its reason).

| Round | Reader (model) | Verdict | MAJOR · MINOR · NIT | What it found |
|---|---|---|---|---|
| 1 | A equivalence (Claude Fable 5.2) | CLEAN | 0 · 1 · 4 | the read buffer made before the open (fixed) |
| 1 | B security only (Claude Fable 5.2) | CLEAN | 0 introduced · 0 · 2 | a header sentence too wide, b12 without `dropFile` (fixed); inherited I-1 … I-5 (#2242) |
| 1 | C table / surface / pin / records (Claude Opus) | CLEAN | 0 · 6 · 4 | the b12 list, three false catch reasons, inherited header claims, a record row (fixed) |
| 2 | A the whole file (Claude Fable 5.2) | CLEAN | 0 · 1 · 4 | the `deleteMessage` reason that fix round 1 made false (fixed) |
| 2 | D break-my-verdict (Claude Opus) | CLEAN — the round-1 CLEAN stands | 0 · 4 · 7 | three inexact header sentences, two record numbers (fixed, comments only) |
| 3 | A the whole file, every comment (Claude Fable 5.2) | CLEAN | 0 · 0 · 5 | allocation-only differences; inherited wording |
| 3 | D break-my-verdict (Claude Opus) | CLEAN — the CLEAN stands | 0 · 1 · 3 | header rule 3 wording (D3-1), catch-reason wording — recorded (contract § 13), not changed |

The code files are committed exactly as the round-3 readers read them: `Spixi/Utils/ChatMediaStoreRules.cs` SHA-256
`e0451d1be1d9e71ff0121a37fb3bdd9186499b5282c185a36a47301d970b0445`, `scripts/pins-photo1a/b-store.mjs`
`4a07885c4260e61125e60d6a7a5db106cc84ea6d2110e2dc1f27f8d4976771eb` (commit `9fb44ed4`). The full smoke ran once after the
last code change, on that tree. Cost note written before round 3 (skill § 4 step 10): MAJOR 0 · 0 so far; one more round =
two fresh readers (one Claude Fable 5.2, one Claude Opus, about 10 minutes each) and one full smoke (about 60 minutes).
