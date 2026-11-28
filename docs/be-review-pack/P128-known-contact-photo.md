# P128 · THE "ALREADY IN YOUR CONTACTS" CARD SHOWS THE CONTACT'S PHOTO (batch fixb6, item 2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a photo the app already shows in the contact list, one more place) | none | the push `onKnownAddress` gets an OPTIONAL 5th argument, to `contact_new.html` only; no new verb, no new push | `Fixb6Flags.KnownContactPhoto` (`flagKnownContactPhoto`, absent = ON; a stored 0 acts only in dev mode), OFF = the base | 2 min |

**Look here first:** `Spixi/Pages/Contacts/ContactNewPage.xaml.cs:280-288` (`answerCheckAddress`, the `contact` branch) ·
`src/shells/contact_new.html:179-186` (the photo slot and the card's `avatarFor` hook) and `:269-279` (`onKnownAddress`).

**DECISIONS:** #1460 ⑥ (office walk: S18-AC-KNOWN, initials on the card) · #1360 (the card's `avatarFor` hook) · #1166 P-04
(the `setAvatarFor` grammar) · #1086 (the bounded data-URI cache) · #435(b) (the checked-address staleness key) · #1478.

## What and why
The standalone add-contact page (`ContactNewPage` → `contact_new.html`: the desktop pane fork `ixian:newcontact`, and a contact
QR scanned from Home, `HomePage.xaml.cs:2568`) holds no roster, so its card had no photo source and drew initials. The in-shell
screen of the home WebView already shows the roster photo (`src/bridge/contacts-page.js:259`) and is unchanged.

## The diff
```csharp
if (Fixb6Flags.KnownContactPhoto && page is ContactNewPage)
{
    string photo = Utils.imageToDataUri(IxianHandler.localStorage.getAvatarPath(known.walletAddress.ToString()) ?? "");
    Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname,
        address, photo != null && photo.StartsWith("data:image/", StringComparison.Ordinal) ? photo : "");
    return;
}
// the base 4-argument push, unchanged
```
The shell keeps the 5th argument only when it is a base64 image data URI (the `setAvatarFor` regex of `home.html`), for that
answer's address; the card draws it through `createAvatar` (an `<img>` src property; `onerror` → initials). No log line, no
`spixi.*` key, no fetch.

## Shape and compatibility
`onKnownAddress(kind, routing, nick, asked[, photo])`. An older shell ignores the 5th argument (initials, as before). An older
exe sends four (initials). `home.html` gets four arguments in every case. `docs/bridge-contract.json`: `checkAddress` gains the
mark `path` (the handler now reaches `File.Exists` / `File.ReadAllBytes` in `Utils.imageToDataUri`).

## What a reviewer checks
- The `path` mark (gate row: `docs/security-handover-gate.md`, section "Session Fix batch 6"; it supersedes "Read-only, no I/O" of the older `ixian:checkAddress:` row for this branch): the WebView text only selects WHICH existing friend; the file is named by Core
  (`LocalStorage.getAvatarPath`) from the friend's STORED address after the `ExtendedAddress` parse and the `FriendList` lookup —
  the same call the contact list row makes for every friend (`HomePage.xaml.cs:3334-3344`). No WebView path reaches a file op.
- The bytes are the cached row value (`Utils.imageToDataUri`, `Utils.cs:136-189`, cleared at 128 entries); no new cache.
- OFF = the base push (pin `pins-fixb6/b-known-photo` b3, b6).

## Tests
Pin `pins-fixb6/b-known-photo` (b1–b5 behaviour on the built `contact_new.html`; b6–b7 source text). ⚠ C# UNCOMPILED until CI's
Windows job.
