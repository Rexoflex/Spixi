# Handoff — syncfix, 2026-12-27

## 0 · State
- `work/syncfix` on `work/pushfreeze` @ `03c70198` (a batch of the review fix train). DECISIONS #3151–#3153 (#3154–#3160 stay empty) · L463 · packet P175. One switch (`flagProofStart`, ON), no verb, no push to a page, no text. No change in Ixian-Core.
- **C# UNCOMPILED by the app's project:** `ProofStart.cs` (new), `NetworkProtocol.cs` (four lines), `Node.cs` (`stop()`), `SpixiFlags.cs` (the switch). `ProofStart.cs`, the two handlers, the case `pitData2` and `stop()` were compiled and RUN with the real Ixian-Core `097341a`.
- Numbers: `smoke test CLEAN — 8463 pass` (8457 + 6) · CSH `pass=1418 fail=0` (1402 + 16) · app C# code lines 66,885 (+123; target 90: the check of the proof against the header, and of its shape before it is read) · switches 68 · 42 of 42 deliberate breaks as planned. Review: `docs/review-brief-syncfix.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The search starts at the block that the packet names; one step back | `ProofStart.cs`, four lines of `NetworkProtocol.cs`, the switch in `SpixiFlags.cs` | #3151 |
| The order of the close | `Node.stop()` | #3152 |
| Tests | `ProofStartTests` (16), `scripts/pins-syncfix/` (`a-cs` in the smoke; `breaks.mjs`, `sync-run.mjs` by hand) | |

## 2 · For whoever comes next
- **`sync-run.mjs` is the tool for each change beside the header sync:** the real Core over TCP against a stand-in node, in some minutes, with wrong numbers, lost answers and a close at any moment. The head of the file says how; without nuget.org it takes the four libraries from a folder (`--libs`).
- The backend engineer reads P175 before the release. When Ixian-Core gets its own faster check of proofs, measure again with the switch OFF: this change can then go.
- Not in this batch: staking rewards that wait are still not loaded again at a start; the network stops stay.
- Hash pins that moved: `pins-bgpause/a-cs` (nodeStop), `pins-memlean/c-invskip` c3, `pins-pushoff/a-cs` a9 (`Node.cs`; the train's merge with `revfix4` moves it again), `pins-honesttick/b-cs` b6, `pins-histcs/a-path` a8, `pins-fixb1/g-sparekeep` FLAGSFILE; `pins-lockb/b-csharp` b7 and `pins-mediagate/b-page` b3 name the new switch. A batch that adds a switch meets all five pins of `SpixiFlags.cs`. A change of the two handlers or of the case `pitData2`: `pins-syncfix` n2.
- The switch has no row on the Developer screen (this batch changes no page): the card S-OFF sets it with a line.

## 3 · Owed
The walk `docs/walk-syncfix.md` (S-PAY, S-CLOSE, S-OFF; T-LARGE only by the tester with the large wallet; I-CLOSE later) · the first compile · P175 read by the backend engineer.
