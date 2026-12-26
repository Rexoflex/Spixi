# Walk — revfix7 (the mini app bridge listens to the main page only)

The steps are on the walk page "Spixi walk — revfix7" and in the project doc `claude/walk-revfix7-steps.md`. This file says what each card shows. The page has one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results".

The branch is `work/revfix7`; it holds `work/revfix2` too. No switch, no new text. Every card after A-BUILD begins with a line that shows that the build is the new one. The test accounts stay (L149): never Delete account, never `adb uninstall`, never `pm clear`. Windows = Visual Studio and Ctrl+F5.

| Card | Where | What it shows |
|---|---|---|
| A-BUILD | the PC and the A52s | the first compile of the Android code; the app starts, and chats, Wallet and Account open as before (#3032) |
| A-FRAME | the A52s | a test mini app: its main page is heard, and its own files load (#3032) |
| A-APP | the A52s, with Windows | Tic-Tac-Toe between the two test accounts: start, moves, store, back |
| W-APP | Windows, with the A52s | the same, started on Windows |
| I-FRAME | Apple, later | iPhone and Mac: A-FRAME and a start of Tic-Tac-Toe |

## Harness proof (not a card)
- Our own pages (280), the main page of a mini app (30) and a client without a MAUI view (140): 450 of 450 lines equal to the code before the batch, `scripts/pins-revfix7/bridge-run.mjs` (the two real classes over stand-ins for the platform types).
- The payment code is not changed, so no card has a payment.
