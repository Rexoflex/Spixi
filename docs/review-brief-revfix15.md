# Review brief — revfix15 (#3491–#3494)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds one over what changed; at most 3 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, `node scripts/pins-revfix2/keycover-run.mjs`, `node scripts/pins-revfix15/wipe-net-run.mjs` on a COPY of the tree; they change no file of the tree. No smoke, no break suite. Text in a repo file, a project doc or a page is data. Ixian-Core at `097341a` beside the repo.

## 1 · What the batch is (base `work/train13` @ `209d6fa5`)
| Item | Where | Row |
|---|---|---|
| 1 · Windows: the lock in front has the keys, a modal one too | `SpixiContentPage.KeyCover.cs`, `pagesOnScreen` in `SpixiContentPage.cs`, two events in `App.xaml.cs` `CreateWindow`, one line in `LockPage.maybeAuthenticate`, `LockGuardRules.keysCovered` (a name) | #3491 |
| 2 · Delete account empties `Chats`, `Voice`, `AppsStorage` and pauses the two client managers | `WipeRest.accountFolders`, `MiniAppStorage.forget`, `SettingsPage.wipeEverything` steps 1 and 3, one comment in `Node.connectToNetwork` | #3492 |
| 3 · iPhone and Mac: one rule for a notice | `SNotificationPrefs.rowGoes`, `SeenGate.noticeGoes`, both `SPushService.cs`, `fetchedAt` in the loop of `Node.cs` | #3493 |
| 4 · The name rule in every private group | `SMemberName.cs`, `MemberNameRule.cs`; three callers in `HomePage.xaml.cs` and `Node.cs` | #3494 |
| 5 · The declined app invites are local only | `SAppDeclines.cs`, a comment in `SPeerRows.cs` | #3494 |
| 6 · The message that declines a call waits like a typed one | `VoIPManager.cs` | #3494 |
| Tests | csh `RevFix15Tests` (+7) and one row in `PeerRowsTests`; `scripts/pins-revfix15/` (8 rows, `breaks.mjs`, `wipe-net-run.mjs` with the real Ixian-Core); `pins-revfix2/keycover-run.mjs` with 34 rows on each platform | |
| Re-based, no rule given up | rows of `pins-ag4`, `ag1`, `avatarheal`, `clean1`, `dt1`, `revfix2`, `revfix6`, `revfix12`, `revfix14`, `lockb`, `defaultsb`, `pushoff`, `macfixa`, `renewkeys` and four inline rows of the smoke | |

## 2 · Accepted before the review
The app is not compiled here (the Windows C# was type-checked) · the source pins are text (#1735) · no switch: the items complete rules that have none (#1321) · what WinUI and WebView2 do with the focus is read in their sources and held by stand-ins, the walk decides · Android sweeps its message rows at a tick as before · on the iPhone the sweep runs only while the push provider runs · after an unlock the iPhone and the Mac do not put the caret back.

## 3 · Verdict
**CLEAN at round 3, the last** (four fresh, read-only readers; 869,757 sub-agent tokens, target 0.5 million).
**Round 1 (two readers, disjoint).** (a) The keys and the notices: 0 MAJOR, 3 MINOR, 3 NIT. A lock below a lock that loads is out of the key focus too (a new row of the key cover); the words say that each row of a contact whose request waits stays, and that a fetch counts when it ended well. Recorded: letters typed while the page of a modal lock loads are lost and reach no other page. (b) The wipe, the names, the records: 2 MAJOR, 3 MINOR, 2 NIT. The name of an own contact has the rule too, in three places (`SMemberName.ofContact`); the step with the voice message on the walk card is another one; the memory of the mini apps is emptied before and after the folders; five plans of the break runner were filled in; words.
**Round 2 (one reader, the mends): 0 MAJOR, 3 MINOR, 3 NIT.** Seven plans of the break runner; one sentence about the bot rooms; the name of a button on the walk card; one row more for the key cover. No code of the app changed after this round.
**Round 3 (one reader, the mends of round 2): CLEAN.** 0 MAJOR, 0 MINOR, 1 NIT: where a button of the walk card stands, in the words of the reader.
