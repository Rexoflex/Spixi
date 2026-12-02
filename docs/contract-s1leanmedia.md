# Agent contract — s1leanmedia

File name: `docs/contract-s1leanmedia.md`. The lead wrote it BEFORE any agent started (`docs/orchestration.md` § 4).
Every agent gets this file plus its own row. An agent that needs a file outside its row stops and asks the lead.
Session `s1leanmedia` (Mission Control `s1leanmedia`; prompt `claude/session-stage1-leanmedia-prompt.md` with its addendum
of 2026-11-29). Step H1 of the endgame plan: the lean rewrite of the media store rules, the same behaviour (#1963 (6)).

## 1 · Base
- Tree: `work/s1leanmedia` @ "Merge pull request #34 from Rexoflex/work/train3" (`e2cc4ca9`) · baseline:
  `BASELINE OK 7797 / the 2 KNOWN (#136 · B3)` · CSH 1059 · tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 ·
  tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`, the committed lock; never `npm audit fix`) · .NET SDK 10.0.115 ·
  `../Ixian-Core` @ `097341a` · `TZ=America/Los_Angeles`.
- Measured again on the base (addendum item 1): `Spixi/Utils/ChatMediaStoreRules.cs` = 2,088 lines, **1,746 code**,
  235 comment, 107 blank (the classifier of `scripts/size-lib.mjs`); last changed by `57ff6aad` (photo1a, 2026-11-18),
  i.e. unchanged since `23c9c495` and the size check § A. So the targets stay as numbers: **≤ 1,400 code lines
  (measured target 1,369, −21.6 %)**, tokens −12 % or more.
- Callers of its members on the base (`git grep`): `ChatMediaStore.cs` (the glue), `SingleChatPage.xaml.cs`
  (`ThumbPx`, `ThumbMaxBytes`, `MemoryThumbs`, `MemoryPeaks`, `MemoryMisses`, `MissKeepMs`, `fileVersion`,
  `inlineVersion`, `ChatMediaLru`, `ChatMediaMisses`), `SingleChatPage.MediaOrigin.cs` (`ChatMediaLru` at `:25`,
  `fileVersion` at `:84`), `scripts/csh/ChatMediaStoreTests.cs`. None of them changes in this batch.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts (★: C# names every file of the
  store from its own hashed values; no input text reaches a path) · the frozen bridge (#1312, #1478) · the security
  handover gate triggers (none expected: no verb, key, setting, sink, fetch or log line is added) · no commit, no push,
  no full smoke, nothing in Ixian-Core · a comment says what or why, never history (R2); no probe (R5); the file is over
  1,500 lines and must not grow (R6) (#1963 (8)).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| 1 · the group and member table | lead | Opus (the lead) | § 8 of this file | the base file, the lean file | before / after per member, kind (a) / (b) / (c) | `/home/claude/work` |
| 2 · the rewrite + pin b12 | builder-a | **opus** | `Spixi/Utils/ChatMediaStoreRules.cs`; `scripts/pins-photo1a/b-store.mjs` — key **b12 only** (and only if the new text needs it) | the whole tree; `scripts/csh/**` | the lean file; CSH after each member group; every `pins-photo1a/*` module + the whole-tree scanner pins green; the b12 break (one-token mutation, red for exactly b12); the kinds per group | `/home/claude/scratch/build/` |
| 3 · the differential test | builder-b | **opus** | `/home/claude/scratch/diff/**` only (not committed unless the lead decides it earns its place) | the base file; the lean file when builder-a is done | a console program that runs the OLD and the NEW class over the same random operation sequences on temp folders: return values equal and the files left on disk equal (name and bytes) after every step; ≥ 20,000 operations over ≥ 200 seeds; 0 differences; two deliberate breaks in a copy of the new file, each caught | `/home/claude/scratch/diff/` |
| 4 · the walk sheet | lead | Opus | `docs/walk-s1leanmedia.md` + its Artifact | the walk template, the train-3 sheet | Android rows only (Windows, iPhone and Mac have no store: `ChatMediaStore.platformOn` is true only under `#if ANDROID`) | — |
| — | readers | fable / opus | none (read-only) | the brief + the tree | findings with `file:line` | their own copies |

Model by the cost of a wrong result: the file deletes files (LRU evict, prune, the sweep, the wipe, the generations)
→ both builders are Opus. #46 readers by #1606: Claude Fable 5.2 for `ChatMediaStoreRules.cs` in every round and for the
security-only pass; Claude Opus for the member table against both trees and for the break-my-verdict reader.

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| the public and internal surface of `ChatMediaStoreRules.cs` | EVERY non-private member of the three classes (`ChatMediaLru<TKey,TValue>`, `ChatMediaMisses`, `ChatMediaStoreRules`) keeps its name, its parameter list (types, order, names, defaults), its return type, `static` / instance, its `#if SPIXI_CSH` arm, and its behaviour, exceptions included ("never throws" stays never throws). Every public `const` keeps its name, type and value. Private members may go, merge or change | builder-a | the glue, the pages, the harness, builder-b |
| the file left on disk | the store's folder tree and every file's bytes for the same operation sequence (names are hashes; the header layout `MagicAt` … `HeaderLength` unchanged) | builder-a | builder-b |
| the OLD class for the differential | `git show e2cc4ca9:Spixi/Utils/ChatMediaStoreRules.cs` with its namespace renamed (`SPIXI` → `SPIXI_OLD`), nothing else | builder-b | builder-b |

A change to this table goes through the lead; both sides get the new text.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs <dir/mod>`), the green output line, the break it made (one-token
  mutation in a full copy, #802), the red line with the failing key.
- What it could not prove (⚠ C# UNCOMPILED, unrun).
- Anything it saw outside its scope: a note, not a fix.
- builder-a also: the per-group code lines before / after and the kind of each saving (a) same steps fewer lines ·
  (b) doubled steps removed · (c) design (must be 0); the list of catches it kept and the reason text of each.

## 5 · Integration order and checks (the lead)
1. Copy back the changed files only → pipeline: none (C# + one pin module; no shell, no bundle) → the two `--check`
   gates · `node scripts/cs-syntax-check.mjs` · CSH (`scripts/csh` byte-identical: `git diff --stat -- scripts/csh` = 0).
2. The smoke registration: no new line (b12 is inside the registered `pins-photo1a/b-store`); grep the smoke for the
   tokens of every edited line (L84): `ChatMediaStoreRules` is named by no inline smoke pin on the base.
3. The differential test (item 3) on the final file · the catch count (§ 9.3 method) · `node scripts/size-count.mjs
   --base e2cc4ca9 --head HEAD` · `node scripts/size-check.mjs --base e2cc4ca9 --head HEAD` PASS.
4. The full smoke ONCE on the final tree (one at a time, nothing that executes beside it, L153; `node
   --max-old-space-size=4608`, `TZ=America/Los_Angeles`) → expected `BASELINE OK 7797 / the 2 KNOWN` (delta 0: no new
   pin key; b12 stays one `ok`) → the #46 loop until CLEAN (between rounds the pins the fix touches) → the export docs
   → commit, ONE push of `work/s1leanmedia`, read each commit back, the compare link for Damir's pull request (#1546).

## 6 · Stage 2 (R4, #1963 (8))
This batch adds no switch. Stage 2 deletes nothing of it: **none**.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|

## 8 · The group and member table (item 1; the size check's appendix shape)
(filled by the lead from the base file and the lean file; kinds: (a) same steps, fewer lines · (b) doubled steps
removed · (c) design — (c) must stay 0)

The table at the tree after fix round 1 (`node /home/claude/work/table.mjs <old.cs> <new.cs>`; a new private helper is counted in the group of the matched member right above it in the new file, so `survey` falls in G11):

| Group | Members | Code before | Code after | after with the new helpers in its region | Δ (with helpers) | Members gone |
|---|---:|---:|---:|---:|---:|---|
| G2 ChatMediaLru | 8 | 56 | 39 | 39 | -17 | — |
| G3 ChatMediaMisses | 9 | 86 | 49 | 49 | -37 | — |
| G4 consts, header layout, state | 48 | 86 | 74 | 74 | -12 | — |
| G5 open / later / runLater | 7 | 50 | 29 | 29 | -21 | — |
| G6 text rules | 19 | 191 | 83 | 83 | -108 | — |
| G7 payload rules | 7 | 145 | 57 | 58 | -87 | — |
| G8 place, memoryKey, get, readBounded, discard | 11 | 148 | 82 | 109 | -39 | Place.chatDir, Place.name, Place.path |
| G9 generations, ifCurrent | 8 | 91 | 51 | 51 | -40 | — |
| G10 put, lengthOf, overBound | 4 | 95 | 52 | 52 | -43 | — |
| G11 links and listing | 8 | 115 | 70 | 96 | -19 | — |
| G12 the bound | 2 | 96 | 45 | 45 | -51 | — |
| G13 the deletes | 10 | 373 | 190 | 199 | -174 | ChatMediaStoreRules.bumpRoot(string full) |
| G14 sweep, trash | 4 | 180 | 102 | 114 | -66 | — |
| members total | 145 | 1712 | 923 | 998 | -714 | |
file code lines: base 1746 · lean 1032 (the rest = class shells, usings, namespace, braces between members)

New members in the lean file:
- ChatMediaStoreRules.sameAt(byte[] a, int at, byte[] b, int n) 1 code (lean 531-531)
- ChatMediaStoreRules.readInto(string path, byte[]? into, int size, out int n) 9 code (lean 609-617)
- ChatMediaStoreRules.dropFile(State s, FileInfo f, bool strictLength) 18 code (lean 647-664)
- ChatMediaStoreRules.survey(out int others, out long bytes, out bool whole) 26 code (lean 918-943)
- ChatMediaStoreRules.recountRoot(string full, bool bump) 9 code (lean 1125-1133)
- ChatMediaStoreRules.leave(FileSystemInfo e, bool link, string root, bool asIs, List<string> trash) 6 code (lean 1317-1322)
- ChatMediaStoreRules.realDir(string dir) 6 code (lean 1325-1330)

Kinds per group (builder-a's estimate; the lead read the groups): G1 comments only · G2 (a), (b) ≈ 2 (`Remove(key, out had)`) ·
G3 (a) · G4 (a) · G5 (a) · G6 (a), (b) ≈ 4 · G7 (b) ≈ 35 (decode's four compare loops → `sameAt`, shared with `headerHasTag`),
the rest (a) · G8 (a) (+ the shared helpers `readInto`, `dropFile`) · G9 (a), (b) ≈ 5 (`bumpChat`'s full-table branch calls
`bumpAccount`) · G10 (a) · G11 (a) · G12 (b) ≈ 20 (one `survey` for `countAndSweep` and `prune`) · G13 (b) ≈ 45 (`dropFile`,
`readInto` + `sameAt`, `recountRoot` = the old `bumpRoot` and `wipeKind`'s recount), the rest (a) · G14 (b) ≈ 20 (`leave`,
`realDir`), the rest (a). **(c) design = 0.** Two last passes over the whole file: `var` / target-typed `new()` / `is not` /
direct captures, and bare `catch` / brace-less one-line `return` and `continue` guards (the braced form kept on the 6 guards
that b12 / b13 read).
"Members gone": `Place`'s three fields are one declaration line now (a field list), `bumpRoot` is `recountRoot`.
Totals at the final tree (`9fb44ed4`, the tree the round-3 readers read): code 1,746 → **1,032** (−714, −40.9 %) · tokens
9,506 → **8,325** (−12.4 %; `members.mjs --tokens`: non-comment leaf tokens) · comment lines 235 → 238 · blank 107 → 114 ·
lines 2,088 → 1,384 · lines over 120 characters 121 → 131 (counted in characters, UTF-8; +10: one-statement bodies on one
line) · catches 54 → 52, swallowing 43 → 41 (empty / only `continue` / a default return), **without a reason 40 → 0**
(`members.mjs --catches`; the plan's script counted 42 on the base). The count's limit: a catch that acts (for example
`catch { s.fileCount = -1; }`, four of them) is not "swallowing" and needs no reason by this method. R2 marker lines in
added comments 0. (The first version, commit 1: 1,028 code lines, 8,295 tokens, 1,381 lines without a final newline.)

## 9 · builder-a's list of places it was not sure of (NEW file line numbers at commit 1 of the branch)
1. `dropFile` (`:642-646`): in `discard`, a file link is removed by `removeLink(f.FullName)` (f = `new FileInfo(path)`), not `removeLink(path)` — the same string only when the path is already full and normalised (`p.path` is built from `storeRootOf`).
2. `dropFile(strictLength)` (`:626`, `:1019`): `discard` keeps "length fault → fileCount = -1"; `deleteMessage` keeps lengthOr0 (0 bytes); a failed delete still reaches the outer catch of each.
3. `survey` (`:913`): `countAndSweep` now also reads `LastWriteTimeUtc` of each store file (from the enumeration cache; not used by its result; the delete order and the `entriesOf` order unchanged).
4. `bumpChat` (`:675`): `++seq` is drawn after the full-table test, not before it (still one draw, under the lock, the same value).
5. `readBounded` (`:615-623`): the buffer is made before the file is opened; the two catches became one `catch (IOException e) when (FileNotFound || DirectoryNotFound)`; the read loop is the shared `readInto`.
6. Every catch is a bare `catch` (the same in .NET: a non-Exception throw is wrapped).
7. `:336`, `:445`: `IsNullOrEmpty(x) ||` removed before `!Path.IsPathRooted(x)` (false for null and "").
8. `idHexOf` (`:363`): `ToLowerInvariant()` may return the same string object when the text is already lower case.
9. `sameAt` (`:528`, a span compare): a too-short array would throw ArgumentOutOfRangeException in place of IndexOutOfRangeException; no caller can pass one (the tag is 16 bytes) and `scanSource` catches it.
10. Lambdas capture the variable, not a copy: `:1047` `trash`, `:1071` `tag`, `:1169` `full` (none is assigned again).
11. `:961`: the prune sort works on tuples, not KeyValuePair (the same comparer; the order is total: FullName is unique).
12. `allDigits` (`:438`) uses `ContainsAnyExceptInRange('0','9')`; `payloadOk` (`:495`) uses `Ascii.IsValid`; the LRU (`:101`) uses `Remove(key, out had)` and tuples.
13. `leave` (`:1309`, wipe and the sweep) and `realDir` (`:1317`, wipe, toTrash, deleteTree): the same check order as the old branches; `leave(asIs: false)` keeps the chat sweep from treating a `del-` chat folder as trash.

## 10 · The differential test (item 3) — method, result, limits
`/home/claude/scratch/diff/run.sh <new file>` (not committed; a copy goes to `Claude outputs\_transfer\` on Damir's PC).
OLD = `e2cc4ca9:Spixi/Utils/ChatMediaStoreRules.cs` (namespace renamed), NEW = the given file, both compiled with
`SPIXI_CSH` into one program; each seed runs in a fresh collectible AssemblyLoadContext (the statics start at zero); the
same seeded operation sequence on two temp roots; after EVERY operation the results (and exception types), the
`remember` / `runLater` / hold-lock counts, the folders `harnessListed` saw, and the files on disk (paths, bytes, write
times after one logical clock; `del-<hex>` and `<hex>.tmp` names normalised) are compared; a reflection check compares
every non-private member in the harness build (82) and the app build (77).
Proof (#802): OLD vs OLD `seeds=250 ops=30567 differences=0`; break (i) the prune keeps one more → 107 differences; break
(ii) deleteMessage skips the peaks kind → 156 differences. On the lean file: `seeds=250 ops=30567 differences=0` and
`seeds=1000 (start 1000) ops=122264 differences=0`; on the final file (commit 3) both runs again: 250 seeds / 30,567 and 1,000 seeds / 122,264 operations, 0 differences.
Limits: one thread (only a hold-lock probe); `later` inline (the pool path, the no-pool fallback never run); Linux, a
case-sensitive disk, Unix symlinks (no Windows junctions, no Android storage); no IO fault but the listing hook (no read,
write, rename or delete error; the rename-failure branch of `toTrash` is not reached); exceptions by type only; byte
arrays by length + a 64-bit hash prefix + the first 12 bytes; which file sits in which of several trash folders is not
compared; folder times, permissions and inodes are not compared.
Seen on BOTH sides (an inherited property, not a difference; 5 notes in the 1,000-seed run): `put` asks `linked(p.chatDir)`
before its own listing (`countAndSweep` / `prune`); a chat folder that becomes a link DURING that listing gets the temp
write and the move through the link. Only another process (or the harness hook) can change the tree inside one call.

## 11 · Fix round 1 (after review round 1: A, B, C all CLEAN, 0 MAJOR)
- A-1 (MINOR): `readBounded` made its buffer before the file was open (a miss allocated 64 KB where the base allocated
  nothing) → `readInto(path, into, size, out n)` makes the buffer only once the file is open; `headerHasTag` passes its
  own head buffer, as before.
- C-2 / B NIT-2 (MINOR): b12's first-IO list did not name the new IO helper `dropFile(` → added, with the list's limit
  written in the pin; break: in a copy, a `dropFile(s, infoOf(path), true)` before `discard`'s link check (the FileInfo
  made in a helper) → `b12 noIoThroughLinks` red with `failing: ["discardFirst"]`, the other 15 keys green; the same copy
  with the old pin text: 16 / 16 green (the gap the new text closes).
- C-3, C-4, C-5 (MINOR): the reasons of the catches of `deleteChat`, `deleteTree` (two) and `wipe`'s per-entry catch
  said "a later sweep" where only a prune or a wipe takes what stays → corrected; C-8 (NIT) `deleteMessage`'s reason.
- C-6 / A NIT-5 (MINOR, the base said the same): four header claims made exact (a read that fails half way deletes the
  file; the stray age; what runs off the lock; "never throws" is for the store operations, the pure text rules expect
  non-null inputs); C-7 (NIT) "No clock is read for this"; B NIT-1 "at the time of its check".
- C-1 (MINOR), C-9, C-10 (NIT): the records (the brief's b12 row, this table with the helpers, the caller list).
- After the fixes: CSH 1059 · the nine pin modules 294 / 294 · cs-syntax-check 307 clean · the differential test
  `seeds=250 ops=30567 differences=0` (surface 82 / 77 the same).
- Recorded, not changed (inherited from the base, the same behaviour bar): B I-1 … I-5 (#2242).

## 12 · Fix round 2 (after review round 2: A (Fable 5.2) and D (Opus, break-my-verdict) both CLEAN, 0 MAJOR)
Comments only (no code token: `members.mjs --tokens` 8,325 before and after) + the final newline: the `deleteMessage`
catch reason that fix round 1 made false ("not served" → "never put back … a get still reads it") · the header's
read-fault sentence (any other read fault, a failed open too, deletes the file), the off-the-lock list (+ a failed put's
temp removal), the sweep's own trees, the stray age (older or in the future), when the count is taken, "never throws"
for the store operations · the `discard`, `deleteChat` and `wipeKind` reasons · the b12 pin comment names the helpers its
list leaves out and no longer names the uncommitted differential test. Records: lines over 120 characters (base 121, not
147: the first count was in bytes), comment lines, the § 10 runs on the final file. After: CSH 1059 · pins 294 / 294 ·
cs-syntax-check 307 · differential 0 (both runs) · size-check PASS (R1 −714).

## 13 · Review round 3 (the last; A (Fable 5.2) CLEAN 0 · 0 · 5 NIT, D (Opus, break-my-verdict) CLEAN 0 · 1 · 3 NIT) — recorded, not changed
The code files stay byte-identical to what the round-3 readers read (SHA-256 `ChatMediaStoreRules.cs` e0451d1b…0b0445,
`b-store.mjs` 4a07885c…6771eb). Every finding is comment wording or a record; none is behaviour. Direction of the fix, for
the comment track `s1words` (which owns comment text and is token-proved):
- D3-1 (MINOR) header rule 3: the source scan and wipeKind's walk list and read off the lock but delete under it → "…but
  for the tree delete of a folder renamed into the trash and the removal of a failed put's own temp file; the source scan
  and wipeKind's walk list and read off the lock and delete under it".
- D3-2 (NIT) `deleteTree`'s two reasons: a prune never reaches the trash; an account folder that could not be renamed is
  tree-deleted in place too → "a later sweep or wipe takes it".
- D3-3 (NIT) the outer catch reasons of `deleteMessage`, `deleteChat`, `wipeKind` describe the after-the-delete case; in
  practice only a fault before the generation step reaches them.
- A NIT 5 (inherited wording): "the tree delete runs off the caller's thread" has two more exceptions: `toTrash`'s
  rename-failure branch and `later`'s no-pool fallback.
- A NIT 2–4: allocation-only differences (a closure made on entry; `ToLowerInvariant` may return the same string; an
  empty file gives the shared empty array): not observable.
- A NIT 1 / D3-4: the records (this section's totals and the catch count's limit) — fixed in this doc.
Why no fourth round: each round of comment fixes opened new wording nits (round 2: 1 MINOR made by fix round 1) while
behaviour stayed 0 MAJOR in three rounds and six readers; one more round costs two readers and a full smoke (about 70
minutes) for comment text that `s1words` rewrites anyway.
