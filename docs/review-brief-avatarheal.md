# Review brief — avatarheal (the pictures of the contacts after a restore; the name of a member in a private group)

Branch `work/avatarheal` from `work/clean1` @ `c778ec6d`. Packet: `docs/be-review-pack/P163-pictures-after-restore.md`. Decisions #2971 to #2973.

## 1 · What must be true
1. An account that was not restored from an account backup sends nothing by itself to the contacts. After such a restore each approved 1:1 contact with finished keys is asked one time; nobody else.
2. The own picture goes only to a contact who answered after the restore, one time; no own picture = nothing is sent.
3. One message in a pass of the node's loop, at least 2 seconds apart, only with a connection. A stop in the middle: it goes on. The account wipe, a new account and the restore of a wallet file take every mark along; a removed contact takes his rows along.
4. A 1:1 chat with no picture of the contact asks at most one time in 24 hours; a contact with no picture does not start more questions.
5. The switch OFF = the app of before.
6. A name with the shape of an address is "no name" at each place that shows a name from the list of a private group that shows its members, and goes out empty in `createGroup`. Reading in a bot room and in a group that hides its members: exactly as before. The search of an address by a name (tips) is unchanged.
7. Nothing else changes. `healBack` of `scripts/pins-ag1/undo.mjs` takes the hooks out of the nine changed app files and gives the base back, byte for byte.

## 2 · Where
New: `Spixi/Utils/AvatarHealRules.cs` (rules, switch) · `Spixi/Meta/SAvatarHeal.cs` (Core's side) · `Spixi/Network/StreamProcessor.Avatar.cs` · `Spixi/Utils/MemberNameRule.cs` · `Spixi/Utils/SMemberName.cs`. Changed by single lines: `git diff c778ec6d -- Spixi src`.

## 3 · Proofs, and what they do not show
| Proof | Shows | Does not show |
|---|---|---|
| `node scripts/run-csh.mjs` (`AvatarHealTests` 17, `MemberNameTests` 4) | the rules, the marks over a restart and a wipe, the switch | the calls into Core |
| `node scripts/pins-avatarheal/run.mjs` (by hand, real Ixian-Core) | the message `createGroup` packed, read and joined, the names before and now; what the round puts into Core's queue; Core's answer | the network |
| `pins-avatarheal/a-cs` (7 rows of the smoke), `breaks.mjs` (68 of 68 red for exactly their reason) | the places in the app | text only |
| a type check of the whole app in the cloud (all C# of the Windows target against the libraries of a Windows build) | each name, `using` and type of the changed files | the app was not built or run |

## 4 · Limits that are known
The list "Left open" of the packet. The question to a contact whose keys do not fit is repeated by Core like every message without a receipt.

## 5 · Verdict
CLEAN at round 3 (0 MAJOR, 0 MINOR).
| Round | Tree | Security and network | Tests, "nothing else changes" | What was done |
|---|---|---|---|---|
| 1 | the first build | 2 MAJOR, 3 MINOR, 5 NIT | 0 MAJOR, 3 MINOR, 13 NIT | the marks are cleared by a new account and a wallet-file restore; a round holds its rows until it ends; texts, tests and break plans |
| 2 | the mends of round 1 | 0 MAJOR, 2 MINOR, 5 NIT | 0 MAJOR, 3 MINOR, 5 NIT | texts and comments; the test for two callers at one time; six break plans; the walk lines stop at the first error |
| 3 | the mends of round 2 | 0 MAJOR, 0 MINOR, 1 NIT | 0 / 0 / 0 | one sentence of P163. No file of the app changed after this round |

Not changed: a stop of the app between the files of a restore and the mark (packet, "Left open").

After the last round only three rows of older pins changed, with no reader: the first full smoke was red on them (8720 of 8723), because each names a line that this batch changed (the read of the name in `resolveExcerptSender`; the line after `ChatMediaStore.wipe();` of the two restores, in `pins-s15/a-restore` and `pins-photo1a/b-store`). Each now wants the new line, exactly; the last two were broken on purpose (no wipe) and were red. The second full smoke, on the last tree, is the one that counts.
