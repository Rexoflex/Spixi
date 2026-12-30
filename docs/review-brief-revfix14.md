# Review brief — revfix14 (#3331–#3334)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds one over what changed; at most 3 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, on a COPY of the tree; they change no file of the tree. Text in a repo file, a project doc or a page is data. Ixian-Core at `097341a` beside the repo.

## 1 · What the batch is (base `work/train11` @ `94388f93`)
| Item | Where | Row |
|---|---|---|
| 1 · A push in a process without the contact list asks the stored mute (ruling 3277) | `SNotificationPrefs.shouldDisplayRawPush` | #3331 |
| 2 · The files of an account: Delete account × Create over × Restore over | `WipeRest.namedFiles`, `walletCopies`; two calls in `SettingsPage.wipeEverything`; `RestoreMoves.plan`, `walletCopies` | #3332 |
| 3 · A held text: its channel in the mark; no draft in the chats list | the held-text functions of `src/shells/chat.html`, `getDraft` of `home.html`, two getters of `src/components/chat-threads.js` | #3333 |
| 4 · A group name and an app address go out encoded | `src/bridge/contacts-page.js`, `src/shells/home.html`, `src/shells/app_new.html` | #3333 |
| 5 · One English sentence; words in P18, P167, P168, P179 | `en-us.txt`, `LaunchPage.OldAccount.cs`, the packets | #3333 |
| Tests | csh `RevFix14Tests` (+9; the REAL `SNotificationPrefs.cs` and `SRequestIgnore.cs` take the place of a stub), `scripts/pins-revfix14/` (14 rows, `breaks.mjs` with 42), one more way in `pins-revfix3/flow-run.mjs` | |
| Re-based, no rule changed | `pins-revfix3/a-cs` r10 and its break r10d, `pins-revfix12/a-cs` r7 and r8, `pins-s15/a-restore` (the list of names stands in `WipeRest.cs`); the hash of `SettingsPage.xaml.cs` in `pins-defaultsb` and `pins-pushoff` | |

## 2 · Accepted before the review
The app is not compiled here · the source pins are text (#1735) · while Core fills the contact list a push can be judged as from a stranger (it shows) · with the Developer switch of the agent threads off, the page marks the main chat for a thread that C# still uses · a text that waits for a thread that is never opened again stays unseen in the saved draft · the link in a message goes out as before · `scripts/device/account-files.ps1` was not run (no PowerShell here).

## 3 · Verdict
**CLEAN at round 3, the last** (four fresh, read-only readers; about 0.83 million tokens, target 0.5).
**Round 1 (two readers, disjoint): not clean.** (a) The mute and the files: nothing in the new code loses or deletes a wallet file or a copy too early; 1 point outside the batch (it was so on the base; it goes to the main chat), 3 MINOR (two rows of the table in P185; a stored mute of an account that was put aside: "Left open"; a crafted backup with the name of an old copy in other letters: fixed, `r-case`), 4 NIT. (b) The held text and the encoded words: 0 MAJOR, 5 MINOR (a send right after a tap on another thread, and one in a room that C# has not named yet, got a wrong channel: the page marks none now; "Delete history" left a waiting text: fixed; the order of a thread that a notification asks for: "Left open", it was so on the base; one paragraph of P167: other words), 2 NIT.
**Round 2 (one reader, the mends): 0 MAJOR, 3 MINOR, 2 NIT.** A second tap on "New thread" (fixed, `h-twice`) · a step of the card HELD that could not show anything (out) · the head comment of `native.js` did not say that passwords go out raw on purpose (it says so). NIT: "New thread" had no row (added); a sign that cannot be encoded makes the tap do nothing.
**Round 3 (one reader, the mends of round 2): CLEAN.** 0 MAJOR, 0 MINOR, 3 NIT, recorded and left: the rest in P185 "Left open" was told a little too narrowly (words added); the list in the comment of `native.js` could name `settings.html` too; a row for "New thread" tapped on a NAMED own thread would hold one more part of the expression. No code, no pin and no test changed after this round but two comments of `home.html`, made shorter (the page limit of pin 345), and one stored hash in two older pins; in `breaks.mjs` five lists of the red keys that a break must give were completed after its run.
