# Handoff — revfix14, 2026-12-28

## 0 · State
- `work/revfix14` on `work/train11` @ `94388f93`: five commits (one for each item, one of tests), then the records. DECISIONS #3331–#3334 (#3335–#3340 stay empty) · L477 · packet P185. No verb, no push, no switch, no page limit raised. No change in Ixian-Core.
- **C# UNCOMPILED by the app's project:** `SNotificationPrefs.cs`, `WipeRest.cs`, `RestoreMoves.cs`, `SettingsPage.xaml.cs`, `LaunchPage.OldAccount.cs` (one sentence). The base itself does not compile before its own mend (`using SPIXI.Meta;` in `UIHelpers.cs`): it comes at the join, it is not here.
- Numbers: smoke: one full run, alone: 8727 rows (8713 + 14), 8725 green, 2 red: `pins-defaultsb/a-defaults` d8 and `pins-pushoff/a-cs` a9 hold the hash of `SettingsPage.xaml.cs`; the value was made again in both and the two modules are green alone, the full run was not repeated · CSH `pass=1530 fail=0` (1521 + 9) · app C# code lines 68,334 (+31; limit 45) · `src/` code lines +15 (limit 20) · switches 74 · `size-check` PASS · `gate-diff` MISSING 0 · isolation and bridge contract OK · MSBuild harness held · `pins-revfix3/flow-run.mjs` with the real Ixian-Core 6,874 checks, 0 red · breaks: 42 of 42 (`pins-revfix14`), 17 of `pins-revfix3` and 2 of `pins-revfix12` that touch the changed files. Review: `docs/review-brief-revfix14.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| A push in a process without the contact list asks the stored mute | `SNotificationPrefs.shouldDisplayRawPush` | #3331 |
| One table of files: Delete account × Create over × Restore over | `WipeRest`, `RestoreMoves.plan`, two calls in `wipeEverything` | #3332 |
| A held text and its channel; the chats list; encoded words; one sentence | `chat.html`, `home.html`, `chat-threads.js`, `contacts-page.js`, `app_new.html`, `en-us.txt` | #3333 |
| Words in packets | P18, P167, P168, P179 | #3333 |

## 2 · For the join
- **Harness:** csh compiles the real `SNotificationPrefs.cs` and `SRequestIgnore.cs`; the stub class in `StubsRevFix12.cs` is gone. A test of another batch that sets `SNotificationPrefs.muted` writes `setContactMuted("A", …)` now. `Friend`, `FriendMetaData`, `Config`, `FriendList` of the stubs have one member more each.
- `SettingsPage.wipeEverything`: the first `foreach` (the leftovers) is one call of `WipeRest.namedFiles`; one line stands behind the `deleteWallet` step. Everything else of the function is as on the base.
- `chat.html`: `sends` has a field `ch`, `early` too; `clearMessages` notes `logChannel`. A new way to change the thread on the page needs `setThreads` or `setSelectedChannel` BEFORE its `clearMessages`, as today.
- `en-us.txt` line 401 has one word more; the 13 other languages said it already.
- **The page limit of pin 345:** `index.html` has 733,134 of 733,184 characters (238 of them are older room that this batch used), `chat.html` 1,033,943 of 1,039,360. No limit was raised; a batch that adds to `home.html` meets it at the join.
- The hash of `SettingsPage.xaml.cs` in `pins-defaultsb/a-defaults` and `pins-pushoff/a-cs` is of this branch; `small2` and others change the same file: make it again on the joined tree. The base moved while this batch ran (`348f143e`, one line and one pin): it is not merged here; its pin `a-usings`, run on this tree, names that one line and nothing of this batch.
- The built pages and the two bundles are made again by the generators.
- `scripts/pins-revfix3/flow` compiles again (one stand-in was missing on the base).

## 3 · Owed
The first compile · the walk `docs/walk-revfix14.md` (4 cards, about 20 minutes; the join puts them into its walk) · `scripts/device/account-files.ps1` was not run · P185 read by the backend engineer.
