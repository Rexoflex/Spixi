# Handoff 2026-12-13 honesttick — a message that cannot be opened: no empty row, no false receipt, one honest row (WALK-READY)

Read this FIRST, then DECISIONS #2449–#2458. Number block of this session: #2449–#2460 (used: #2449–#2458; #2459–#2460
stay empty) · lessons L400–L402 (used: all three) · packet P145. The main chat gives the next block; it writes the next
prompt.

## 0 · State
- Branch: `work/honesttick` @ the records commit "honesttick: the records …" · base: `redesign/frontend` @ "Merge pull
  request #43 from Rexoflex/work/train6" (`0152059d`) · push: made AFTER this commit, each commit read back through the
  GitHub API (#1546 (3)) · pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/honesttick?expand=1` — or the main chat joins the
  branch with `work/fixb7` in merge train 7 (the main chat decides) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run yet — it runs on the pull request.
- Smoke: `smoke test CLEAN — 8281 pass` (0 failures, on `be5dbcc9`, the tree of the last reader) · environment: cloud twin + `../Ixian-Core` @ `097341a`, `npm ci` → jsdom 29.1.1, .NET SDK 10.0.116,
  `TZ=America/Los_Angeles`, `node --max-old-space-size=4608` · delta +20 = `pins-honesttick/a-shell` 8 + `b-cs` 12 · CSH
  **1284** (= 1269 + 15 `OpenFailRulesTests`). The base, measured by this session in a clean worktree (L391): 8260 pass +
  the known timing row `pins-fixb1/f-scrollbar` 1c (green alone, 2 of 2, #1827 (4)) = 8261; CSH 1269; app C# 65,561.
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `extract-strings --check` ✓ · `cs-syntax-check` 325 ✓ ·
  size-check PASS (R2 0, R5 0, R6 0) · breaks: `breaks-a` 23/23, `breaks-b` 60/60 (47 pin + 13 csh), the re-based
  batches' breaks (renewkeys 10/10 + d1–d4, bgpause r1, idlefix s1–s7, mediagate2 s1–s10 and k1–k3).
- Review: CLEAN at round 3 (0 MAJOR in every round; seven reader runs) · brief `docs/review-brief-honesttick.md` § 5 · models: lead Claude Opus; builders Claude Opus
  (C#) and Claude Sonnet (shells); fixers Claude Sonnet; readers Claude Fable 5.2 (security-only; the risky file) and Claude
  Opus (the shell; the C# rest and the re-bases).
- ⚠ C# UNCOMPILED: `Spixi/Utils/OpenFail.cs`, `Spixi/Utils/OpenFailRules.cs`, one line of `Spixi/Network/StreamProcessor.cs`,
  one line of `Spixi/Pages/Chat/SingleChatPage.xaml.cs`, `Spixi/Utils/SystemLineRules.cs`, the `OpenFailFlags` block of
  `Spixi/Utils/SpixiFlags.cs`, one row of `Spixi/Utils/SwitchRowRules.cs` (csh compiles the pure files, the switch block
  and the row table; the Windows compile of `redesign-ci` and the walk builds are the first app compile).
- Definition of done: `docs/release-readiness.md` WK-OPENFAIL → OPEN (built; the walk owed).
- Still owed: CI on the pull request · the walk (Windows + Android; Apple later) · Core asks OPENFAIL-1 to 3 (BE).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| The state table of the base | written from the code before any change (`docs/contract-honesttick.md` § 1a–1b) | Core `CoreStreamProcessor.cs:644–:985`, `StreamMessage.cs:524–:538`; app `StreamProcessor.cs:762–:781`, `SingleChatPage.xaml.cs:7140–:7148`, `:7284–:7317` | — |
| The rule and the branch | `OpenFailRules` (pure) + `OpenFail.take`; ONE line in `receiveData` (1,801 lines kept) | csh `OpenFailRulesTests` 15; `b-cs` b1–b3, b12 (Core's premise) | WK-OPENFAIL |
| The notice id and the read receipt | 9 bytes `08…`, reserved; no `msgRead` (ONE line of `SingleChatPage`, 10,685 lines kept) | csh; `b-cs` b4–b6; `a-shell` a3–a4 | WK-OPENFAIL |
| The switch | `OpenFailFlags` (`flagOpenFail`, default ON), `[FLAGS] openfail`, the tenth Developer row, `NOT_AUTO` | csh; `b-cs`; `a-shell` a6; `pins-walkauto/a-auto` | WK-OPENFAIL |
| The chat shell | the event chip with our words; one chip per run (every render path) | `a-shell` a1–a5, a7, a8; renders `docs/renders/openfail/` | WK-OPENFAIL |
| The size ceiling | `CHAT_KB_CEIL` 997 → 998 (+654 characters measured, 508 left) | the line's comment; #2454 | — |
| The security lens | P145, the gate section, the BE addendum, Core asks OPENFAIL-1 to 3 | #2456 | — |

## 2 · Walk
Sheet: `docs/walk-honesttick.md` = the page "Spixi walk — honesttick" (https://claude.ai/artifact/BVzk74GePiXDiwLB4m9HCk). 20 cards (S-COPY, S-NOTE, S-BRANCH,
S-WIN, S-ABUILD, OF-NEW, OF-BUILD, OF-PAIR, OF-B1, OF-REKEY, OF-RESTORE, W-FAULT, W-OPEN, A-TICK, W-OFF, W-AFTER, OF-W-END,
OF-A-END, I-OF-1, the N/A list). Windows + Android; Apple later. Owed. When the main chat joins it with `fixb7` (train 7),
fold the set-up cards (S-COPY, S-NOTE, S-BRANCH, S-WIN, S-ABUILD) into the train's set-up.

## 3 · Proposed next steps (the main chat decides)
Outcome: a receiver whose keys are out of step with a contact sees "A message could not be opened." with an unread mark;
the sender's ticks no longer say "delivered" or "read" because of our app.
1. Merge train 7 (`fixb7` + `honesttick`): one pull request, one build, one walk.
2. The Core asks OPENFAIL-1 to 3 go to the BE engineer with P145.

## 4 · Open questions and dials
None (the rulings #2333 (1), #2403, #2404 and the proposals (a)–(e), confirmed by #2474, decide every point).

## 5 · Recorded, not changed
- The exceptions and limits of the contract § 1d (the reserved id outside the switch, an unknown encryption code, Core's
  own `msgDelete` / `msgReaction` on a failed packet, two notices on two receive threads at once, a hidden notice takes its
  day separator and unread divider, the `core-receipt` flag of a crafted group packet, the old "one-byte id" log words).
- From the readers (direction of a fix each): a throw inside `Node.addMessageWithType` after Core stored the notice logs
  `notice=0` (round 2 NIT-3: read the stored row back, or log the stage); a failed packet still counts as a sighting and
  sets `online` / `relayNode` before the call (round 2 NIT-6: inherited / #1103, for the gate list); `chat.html:5965`'s comment
  does not name notices among the rows that leave a run (round 2 Opus note); `pins-renewkeys/b-cs` does not see a type alias
  of `AddAgainFlags` (its stated limit).
- An empty row that an older build stored stays (proposal (e)): not drawn in the chat; the chat list shows it as the last
  message with an empty preview (and its unread count); when its chat opens while it is unread, the base's bookkeeping still
  sends one `msgRead` for it (#983).

## 6 · Lessons (also appended to docs/lessons.md)
- L400 · L401 · L402 (see `docs/lessons.md`).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/honesttick
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
