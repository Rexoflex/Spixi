# P160 · LOCK: THE LOCK KEEPS THE KEYBOARD, AND A LOCK THAT WAS NOT SHOWN IS TRIED AGAIN (batch revfix2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (the app lock: who has the key focus, and when the cover may go) | none (no password, key, seed, signing or payment code) | none (no verb, no push) | none: it closes a hole (#1321) | 6 min |

**Look here first:** `Spixi/Utils/SpixiContentPage.KeyCover.cs` (`syncKeyCover`) and `Spixi/App.LockGuard.cs` (whole). Both holes were
ours, not legacy: at the fork point the lock was a modal page and there was no opaque cover.

## What and why
1. **The keyboard.** The app lock over the chats is shown in place: a view over the open pages, so that it appears with no flicker (P01, #230). A
   view on top takes the pointer; it does not take the key focus. Now the pages under a lock are out of the key focus and the lock's own password
   field has it, from the moment the lock starts to load. At the unlock the page that had the focus has it again.
2. **A lock that was not shown.** When the lock page could not be made, the app counted as locked with only the opaque cover on screen; on phones
   nothing showed a lock again, and the cover went after 8 s. Now the show is tried again and the cover stays while the app counts as locked.

What each platform does with these properties is read in its sources (WinUI, MAUI 10.0.71), not run; the walk cards decide it.

| Platform | The pages under the lock | The lock |
|---|---|---|
| Windows | no tab stop, no focus by code or by a press; the host panel holds the focus while the lock loads | its WebView2 has the focus, the field has the caret; again at every window activation. A lock that is a modal page too: P187 |
| Android | not focusable | its WebView has the focus; no soft keyboard opens by itself |
| iPhone, Mac | the first responder and its keyboard go | its WebView is the first responder; on the Mac the caret stands in the field, after a refused Touch ID too |

The lock page (desktop): Tab goes round its own controls; Enter submits when the key is RELEASED, because the focus goes back to a chat at the
unlock and a key still down would repeat there.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A key, a paste or an accelerator reaches a page under the lock | `LockGuardRules.keysCovered` (a lock shown, a lock loading, the cover that waits for a lock) → `syncKeyCover` | csh `LockGuardTests`; `pins-revfix2/keycover-run.mjs` (the file executed per platform over stand-ins); pins c1–c5, s1–s3; a Chromium run. OWED: walk W-LOCK, A-LOCK, I-LOCK, M-LOCK |
| The user is locked OUT: the lock has no focus, or the pages stay without keys | one function reads the state, never steps; every end of a lock calls it (closed, failed close, failed staging, modal push, a new host page); a press on the lock always works; a page that is disposed while it is covered throws nothing | `keycover-run.mjs` 6, 8, 12–14, 17, 18; pins c1–c4. OWED: walk W-LOCK, W-LOCK-2 |
| A second lock over a Settings lock leaves that one dead | the views are held by state: when the upper lock goes, the lower one is free again | `keycover-run.mjs` 10, 11 |
| The cover goes while the app is locked | the 8 s belt asks `App.holdLockCover()`, and looks again after 8 s | pin c8 |
| A page opens over the cover of a lock that is not there yet (a notification) | the four ways to open or warm a page in `SpixiContentPage.cs` refuse it, as they do under a lock (#230); a notification that is tapped then is lost | pin c5 |
| An endless loop | 5 new tries, 1 s apart, only in the foreground (`LockGuardRules.showAgain`) | csh; pin c7 |
| The limit is a dead end | the app stays covered (a plain dark screen); the next return to the app starts a new count (`relockIfLost`); on Windows each activation of the window tries once (the sweep, as before); a restart shows the start lock (as before) | pins c7, c9 |

## As before
Unlock by password and by biometrics · the grace, the idle lock, the pause lock (Android: a modal page in its own window) · no ring and no native
confirm while a lock is up · the in-place show and close (one opacity change, no view leaves or enters the tree) · a lock whose modal push fails
still leaves the app unlocked (#229).

## Left open
- Input and output ways other than the keyboard: what is done and what is open is in the private notes of the session, not here.
- F12 in the lock page opens the tools of the lock page (P01, legacy: DevTools are on in every build).
- iPhone and Mac: after an unlock the caret is not put back (tap the field). A chat that ends its loading under a lock may take the first responder there (`SingleChatPage`, not changed).
- After a show that failed during a live call, the ring or the call bar can come back under or over the cover (`CallPage.lockUp` does not know this state; not changed).
- With no lock up, the hidden desktop pages (the spare chat, the parked Account) are still tab stops.

⚠ C# UNCOMPILED here: `App.xaml.cs`, `App.LockGuard.cs`, `SpixiContentPage.cs`, `SpixiContentPage.KeyCover.cs` (the last one compiled and executed against stand-ins for the platforms' types).
