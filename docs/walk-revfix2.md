# Walk — revfix2 (the app lock keeps the keyboard)

**The steps are on the private page "Spixi walk — revfix2" (https://claude.ai/artifact/AaVAsNpcfSjixBHLYosSZa) and in the project doc `claude/walk-revfix2-steps.md`, not in this file: the repository is public.** This file says what each card shows. The page has one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results".

Batch 1 of a train: **there is no build card here.** The last batch of the train gives the ONE build; W-LOCK-OLD is the one card that comes before that build. No switch, no new text. The test accounts stay (L149): never Delete account, never `adb uninstall`, never `pm clear`. Windows = Visual Studio and Ctrl+F5.

| Card | Build | What it shows |
|---|---|---|
| W-LOCK-OLD | the build that the PC has today, FIRST | the device check of the first proof (#2886) |
| W-LOCK | the train's build | the lock's password field takes the keys with no click; after the unlock the caret is back at its place in the chat (#2887) |
| W-LOCK-2 | the train's build | as before: a wrong password and a second try, the lock while another program is in front (that program stays in front), a call under the lock, a Settings lock |
| A-LOCK | the train's build | the A52s: the pause lock with the fingerprint or the pattern as before; with TalkBack on, only the lock is read, also over the Settings; after it the page is read again |
| I-LOCK | Apple, later | iPhone: the keyboard belongs to the lock while it is up |
| M-LOCK | Apple, later | Mac: the keys stay in the lock |

## Harness proof (not a card)
- A lock that could not be shown (#2888): it needs an error while the lock page is made, and no device shows that without a change of the code. Its proof is `LockGuardTests` (the count, the wait, when a return shows a lock) and `scripts/pins-revfix2/a-cs.mjs` c6–c9 (the call sites). So there is no card A-LOCK-2.
- Which page is covered, freed and focused, in the 21 cases written there: `scripts/pins-revfix2/keycover-run.mjs` (the real file, one platform arm at a time, over stand-ins for the platform types).
- Tab and Enter in the built lock page: `scripts/pins-revfix2/b-shell.mjs`, and `b-shell-render.mjs` in a real Chromium.
