# P186 · CLEAN C#: THREE PLACES IN ONE CLEAN FORM (batch clean1)

| Risk | Money / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW | none | none (no verb, no push, no key, no text of the app) | none | 5 min |

**Look here first:** `Spixi/Meta/SPeerRows.cs` (one class; `SAppDeclines`, `SAppJoins`, `SVoicePlayed` are three sets of it) · `Spixi/Pages/Contacts/ContactDetails.xaml.cs`, `onNavigating` and the 18 methods behind it · `Spixi/Pages/Settings/BackupPage.xaml.cs`, `alertBackupFailed`.
No change in Ixian-Core. No inherited test of an address changed: the 28 tests of `ContactDetails.onNavigating` stand where they stood, in their order.

## What it does
The batch changes how our C# reads. With one exception (row 4) the app does what it did.
| # | What | Before | Now |
|---|---|---|---|
| 1 | Comments of `BackupPage` and `ContactDetails` | the story of each fix | what the code does, or why; each warning kept in short words |
| 2 | The declined invites, the joined invites, the played voice clips | three classes with the same code | one class, `SPeerRows`, with three users. The key, the place and the stored string of each set are the same, byte for byte |
| 3 | `ContactDetails.onNavigating` | 537 lines: each branch held its work | about 135 lines: the same tests in the same order; the work of 18 words is a named method, called from its branch with the text of the word |
| 4 | The native alert "Backup not made" after a save that failed | waited with no end for a root page, an open app and no open native question | waits 15 minutes (1,800 looks of 500 ms), then it is dropped with one log line of fixed words |

## What could go wrong → what stops it → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A comment-only commit changes code | the compiler's own token list of each changed file, each `#if` side, is the same before and after | `node scripts/quality/token-equal.mjs --base <rev> --head <rev>` → `RESULT EQUAL` for each of the four WORDS commits |
| A set forgets rows, keeps too many, or moves to another place | the same 330 calls against the classes of before and of now: answers, calls to the stores, stored strings and log lines are equal | `node scripts/pins-clean1/storetrace-run.mjs --old 94388f93 --breaks`; csh `PeerRowsTests` (a file of the older version is read) |
| A set that names peers is written to the preferences | `localOnly: true` at the two sets, and the class keeps the flag | pin `pins-s9/a3-wiring` |
| A word of the page reaches other work, or none | each body has the tokens of its branch of before; both dispatchers run on 2,935 addresses in 7 cultures and take the same word each time | `node scripts/pins-clean1/dispatch-run.mjs --old 94388f93 --breaks`; pin `pins-clean1/a-chain` (each of the 18 branches is its test and one call) |
| A kick, a ban, a leave or a delete runs with no native question | the confirm stands in the method of the word, as it stood in the branch | pins `pins-safety/c-confirm`, `pins-fixb3/b-delete-history`; `node scripts/pins-clean1/breaks.mjs` |
| The alert of a failed save is lost | it is dropped only after 15 minutes of waits; the page has the stored date (no new date), and the log has the line | pin `pins-revfix10/a-cs`, keys `alertWaits`, `alertEnds` |

What a page can learn that is new: nothing.

## For your review
- `SPeerRows` has a flag for the place of the string. `SAppDeclines` is the one user with `localOnly: false`; the place of that set did not change in this batch.
- Four lines of `ContactDetails` hold more than one statement (the hooks of the agent chat). They stay until the sessions that own them are merged.
- The page is not compiled in the cloud: the first compile of `BackupPage` and `ContactDetails` is the Windows job.
