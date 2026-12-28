# Handoff — pages1, 2026-12-27 (the pages: keys, looks, signs)

## 0 · State
- `work/pages1` from `work/train9` @ `c4899e13`. DECISIONS #3251–#3254 · L471 · no packet · no switch · no new text, verb, push or key. Three commits, so that one part can leave alone: B (keys and screen reader) · C1 (looks) · C2 (signs); then the records.
- Numbers: `smoke test CLEAN — 8668 pass` (8636 + 32) · CSH `pass=1459 fail=0` · app C# code lines 67,356 (+1) · switches 71 · `size-check` PASS · the `--check` gates · `gate-diff` MISSING 0. Review: `docs/review-brief-pages1.md` § 3.
- Pages: `index.html` 732,905 of 733,184 characters · `chat.html` 1,029,377 of 1,039,360. No limit was raised.
- **C# UNCOMPILED:** `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` (one line).

## 1 · For whoever comes next
- **A new panel over a page:** call `coverPage(el)` when it is in its host, after the slide in. Nothing to call at the end: the cover ends when the panel leaves the host. The panel needs a `.c-topbar__title` (its name) and a `.u-scroll` (the focus after a tap).
- **A new small button** with no hover of its own gets the class `u-hover`. `c-looks` L2 is red for a pointer class with neither, or say in its list why not.
- **The message log** is `aria-live="off"`. A new row kind is said by `sayArrival` in `chat.html`; its words come from `replySourceFor`.
- **A code block** gets Copy from `codeTools` of `renderFormat`; the class is `c-code-copy` in every chat (it was `c-agent-md__copy`).
- **Back up:** the button waits for `setLastBackup` with a newer second. A new end of a backup in C# has to push it, as the five of today do.
- Two generated keys left the 14 language files because nothing uses them: `noSharedGroups`, `backupShared`. The drafts still hold them.

## 2 · "Requested" too early (S02-06), for `small2`
- **C#**, `SPayments.handleSendRequest`: at the end `Utils.sendUiCommand(page, "sendRequestResult", "ok", "")`; at each early return and in the `catch` `… "fail", ""` (the native alert has said why, so no second text). `HomePage.onSendRequest` has the same body and needs the same. One capability `requestAnswer` in both pages' `setCaps`, because an old app sends no answer.
- **Pages**, `openRequestForPeer` in `chat.html` and `contact_details.html`: with the capability keep `ctrl`, send the verb and do not call `ctrl.done()`; the handler `sendRequestResult(status)` calls `ctrl.done()` for `ok`, else `ctrl.fail('')`, one time, and forgets it. Without the capability as today. No new text.

## 3 · Seen, not mended here
- `src/styles/components/settings-shell.css`: `.c-settings__qr-toggle` and `__qr-chevron` have no element. · Comments in `BackupPage.xaml.cs` and `SettingsPage.xaml.cs` still say that the page shows "Backed up" at the tap.
- A chat whose sender's clock runs ahead stands on top of the list with its date: the order needs the time of arrival, which C# does not send.
- `WalletSentPage` sends the path of a picture, every other page its data (`Utils.imageToDataUri`).
- A clock that was set back: a good backup then has an older second, so the button says nothing; the line above it has the new date.
- An answer of an agent that never pauses is said when it pauses; one that waited while the page was stopped for a minute and still grows is cut (`docs/review-brief-pages1.md` § 3, with the mend). · A contact page whose answer about groups comes after 600 ms gets that part late.

## 4 · Not checked
A device, WebView2, WebKit, a real screen reader, a real camera, a system dialog over the unlock field.

## 5 · Owed
The compile of one line · the walk `docs/walk-pages1.md` (13 cards for Windows and the A52s, one for Apple later) on the joined build.
