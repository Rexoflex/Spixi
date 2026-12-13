# Agent contract — renewkeys ("Add again" on the "already in your contacts" card)

File name: `docs/contract-renewkeys.md`. Written by the lead (Claude Opus) before any agent started. Prompt: the project
docs `claude/session-renewkeys-prompt.md` + `claude/session-renewkeys-addendum.md` (the addendum wins). Rulings quoted
there: #2349, #2386 (points 1, 2, 3, 5, 6), #2389 ("One button: delete + add"). Number blocks: DECISIONS #2416–#2430 ·
lessons L391–L393 · packet P143. Mission Control session `renewkeys`, item `n-20261129-contact-re-add`.

## 1 · Base
- Tree: `work/renewkeys` @ "Merge pull request #42 from Rexoflex/work/train5" (`279e4c0b`) · baseline: `smoke test
  CLEAN — 8223 pass` (0 failures) · CSH 1191 · app C# code lines 65,254 · tools: jsdom 29.1.1 · eslint 10.14.0 ·
  globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (no new verb
  name, no new push name, no `spixi.*` key; #1312, #1478: own switch, old path = the fallback) · the security handover
  gate · edit `src/`, never `Spixi/Resources/Raw/html` by hand · no commit, no push, no full smoke, nothing in
  Ixian-Core · R2 / R5 / R6 (`HomePage.xaml.cs` and `SpixiContentPage.cs` must not grow by one line) · the word of the
  batch name is not an identifier, file name or comment word of app code: the code is named `AddAgain…`.
- The batch writes NO key and NO handshake field of a stored contact (`handshakeStatus`, `state`, `aesKey`,
  `chachaKey`, `ecdhPrivateKey`, `mlKemPrivateKey`, `lastReceivedHandshakeMessageTimestamp`). It removes a contact and
  adds one: the app's own Remove of a contact (`SContacts.removeContact`), then the add tail of the re-add of a deleted
  contact (`pendingDeletion`) — by calls, not a copy (#46 r1).

## 1a · The mechanism as it is (read 2026-12-09 on `279e4c0b`; Core @ `097341a`)
- `ContactNewPage.addContactCore` (`ContactNewPage.xaml.cs:197`): a known contact with `pendingDeletion` (`:224`) →
  `FriendList.removeFriend(old_friend)` (its `bool` answer IGNORED) → five clears (`SReactionFlags.clear`,
  `SAppDeclines.clear`, `SentSweepOnForget.forget`, `CoreMessageWriter.arrivals.forgetAddress`,
  `SNotificationPrefs.forgetContact`) → `UIHelpers.shouldRefreshContacts = true` → then the common tail
  `FriendList.addFriend(Normal, RequestSent, routing, null, <address text as name>, …)` → `save` →
  `SRequestIgnore.remove` → `StreamProcessor.sendContactRequest` → `HomePage.writeRequestSentMarker` → `Sent`.
  A known contact without `pendingDeletion` → `AlreadyContact` (`:236`), nothing changed.
- Core `FriendList.removeFriend` (`FriendList.cs:429`): `false` at once (nothing deleted) when the address is a user of a
  stored group (`isFriendInGroup`); else it deletes the message history file and the avatar of that address, removes
  the entry, deletes the stored contact file → `true` (`false` also when the entry is no longer in the list — after the
  two deletes). Core `addFriend` (`:358`): `null` when the address is still in the list.
- What the user sees after a re-add today: the contact row comes back with the address as its name, the "request sent"
  look (the request-sent marker in the chat), no history; when the other side answers (an approved contact answers by
  itself, Core), the name and the photo come back by the normal handshake.
- Host 1 = the standalone page `contact_new.html` + `ContactNewPage` (`onRequest :307`, the alert for `AlreadyContact`
  `:338`). Host 2 = the home shell's contacts takeover `contacts-page.js` + `home.html` + `HomePage.onShellContactRequest`
  (`:6762`, its answers `onRequestResult`). Which screen uses which host: host 2 is the Add contact form that the Contacts
  list (the "+" / "Add contact" sheet, then "Enter or paste") opens in the home WebView on a phone and in a one-column
  window; host 1 is the page that C# pushes — on a wide desktop window with a detail pane (the `ixian:newcontact` fork of
  `contacts-page.js` `openAddContact`), from a scanned contact QR code (`processQRResult`) and from the mini-app pick path.

## 1b · The state table (step 1): the start state of the stored contact → what "Add again" does
The rule is `AddAgainRules.mayOffer` (pure, `Spixi/Utils/AddAgainRules.cs`; csh `AddAgainRulesTests`). C# sends the offer
word only for the rows marked "offered"; a request for a known contact in any other row gets today's answer.

| Start state of the stored contact (Core fields) | Offered? | What "Add again" does |
|---|---|---|
| A normal contact, approved (`type Normal`, `!bot`, `approved`, `state Approved`) | offered | after a native "yes": the app's own Remove of a contact (`SContacts.removeContact(friend, false, …)`: `removeFriend` — the history file, the avatar, the entry — and the arrivals, the favourite, the sighting, the reaction heart, the declined invites, the per-contact stores, the Sent sweep, the kept media (`ChatMediaStore.deleteChat`), the mute key) → the add tail of `addContactCore` (add, save, `SRequestIgnore.remove`, request, marker); ONE request goes out; the other side answers by itself; an open conversation of the removed entry is closed (#46 r1) |
| A normal contact whose request we sent and that is not answered (`state RequestSent`, `approved`) | offered | the same: the old entry and its (request-only) history go, a new request goes out |
| A request we RECEIVED and did not accept (`state RequestReceived`, or `approved == false`) | NO | remove-and-add is not what the user means: the answer is to accept it. Today's answer |
| A request we ignored (`state Ignored`) or a state Core cannot name (`state Unknown`) | NO | today's answer (fail closed: an unknown state is not offered) |
| A bot contact (`bot`) or a group row (`type Group`), or any other type (`Temporary`, `Payment`) | NO | today's answer: removing a bot or a group is the contact page's verb, not a re-add |
| A contact with `pendingDeletion` | n/a | today's path unchanged: the normal request removes and re-adds it (no confirmation) |
| A normal approved contact that is ALSO a user of a stored group (`SContacts.sharedGroups`, the app's public twin of Core's `isFriendInGroup`) | offered (checked after the "yes", as the prompt orders) | after "yes": `sharedGroups` is not empty → NOTHING is removed (no Core call, so no Core warning line), no request; the plain native message "(name) is in a group. Leave the group before you add this contact again.", the same text in the error line; the known row stays, so Send still refuses the address |
| A Remove that does not answer `ok` (a race: the entry left the list) | — | no add, no request; the error line "Spixi could not finish adding (name) again. Check your contacts, then try again." (`[ADDAGAIN] failed`); never a quiet un-latch |
| The own address, an invalid address, an address that is not a contact | n/a | today's path unchanged |

After the native "yes" C# looks the contact up AGAIN from the address and runs the add again only when it is the SAME
stored entry and still in an offered row; else nothing is changed and the page un-latches (the state moved while the
dialog was open).

## 2 · Items and ownership (one item; file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| 1a C# + card | the lead | Opus (the lead) | `Spixi/Utils/AddAgainRules.cs` (new, pure), `Spixi/Utils/SAddAgain.cs` (new: the action), `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`, `Spixi/Pages/Home/HomePage.xaml.cs` (ONE line in place), `Spixi/Utils/SpixiFlags.cs` (own block + one read in `init`), `Spixi/Utils/SwitchRowRules.cs` (one row), `src/components/contacts-shell.js`, `src/shells/contact_new.html`, `src/bridge/contacts-page.js`, `src/shells/home.html`, `src/shells/dev.html` (one row), `Spixi/Resources/Raw/lang/*.txt` (en-us + 13), the generated files | Core, `SConfirm.cs`, `SafetyRules.cs` | — | `/tmp/rk-lead/` |
| 1b locale drafts | locale-drafter | Haiku | `src/strings/draft/*.json` (the two new keys), `Spixi/Resources/Raw/lang/<13 locales>.txt` (the new C# keys) | en-us texts given by the lead | the `build-locales --check` gate green | `/tmp/rk-loc/` |
| 1c proof | pin-builder | Sonnet | `scripts/csh/AddAgainRulesTests.cs` + one `csh.csproj` line pair, NEW `scripts/pins-renewkeys/**`, the re-based hashed pins (named in the status doc), ONE registration line in `scripts/smoke-test.mjs` | every changed file | the pins and tests of § 4 of the prompt, each with a deliberate break | `/tmp/rk-pins/` |

## 3 · Interfaces between items
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| the offer word | the 6th argument of the existing push `onKnownAddress(kind, address, nick, checked, photo, offer)`: exactly `addagain` = offered; absent / any other value = not offered. When offered, C# sends all six (photo `""` where it has none); when not offered, C# sends exactly what it sends today (4 or 5 arguments) | `ContactNewPage.answerCheckAddress` via `SAddAgain.offerWord` | `contact_new.html` `onKnownAddress`, `home.html` `onKnownAddress` → `contacts-page.js` `addKnownAddress` → `setAddContactKnown(el, kind, address, nick, checked, offer)` |
| the button's send | `ixian:request:` + the `address` argument of the same answer (the routing address C# gave) — the existing verb, nothing else | the card (`createAddContact` option `onAddAgain(address, ctrl)`) | both hosts → C# `onRequest` / `onShellContactRequest` |
| the page's last offer | C# notes, per page, the routing address its last `checkAddress` answer offered the button for (`AddAgainRules.noteOffer`; every answer replaces it); a request runs the confirmation only for exactly that address on that page; a "no" keeps the offer, the start of the remove spends it (#46 r1, r2); limit in P143 (the offer lives until the page's next answer) | `ContactNewPage.answerCheckAddress` → `SAddAgain.offerWord` / `forgetOffer` | `AddAgainRules.tryStart` |
| C# entry | `SAddAgain.tryStart(SpixiContentPage page, string address, ContactNewPage.AddContactOutcome outcome)` → `true` = handled here (the confirmation runs, or a second request is ignored), `false` = the host gives today's answer | `SAddAgain.cs` | `ContactNewPage.onRequest`, `HomePage.onShellContactRequest` (one line in place) |
| answers to the page | "no" / a moved state / a refused or empty dialog → `onRequestResult("0", "")` (the card un-latches with NO error line, the focus back on the button); the group refusal → the native message + `onRequestResult("0", <the group text>)`; a Remove that did not finish or a throw after the yes → `onRequestResult("0", <the failed text>)`; a reason keeps the known row (the Send guard holds); sent → host 1: the page's own success tail (`pickSucceeded` or `popPageAsync`), host 2: `onRequestResult("1", "")` | `SAddAgain` | both hosts |
| the switch | `AddAgainFlags.On` (`flagAddAgain`, absent = ON, a stored 0 acts only in dev mode; read once by `SpixiFlags.init`, one line `[FLAGS] addagain on=<0|1>`); Developer row `addagain` after `netpause` | `SpixiFlags.cs` | `SAddAgain`, `SwitchRowRules.Rows`, `dev.html` |
| the log line | at most ONE new line per "yes": `[ADDAGAIN] sent` · `[ADDAGAIN] group` · `[ADDAGAIN] moved` · `[ADDAGAIN] failed` (fixed words; `AddAgainRules.logLine`); the confirmation's own existing line `[CONFIRM] removecontact ok|cancel|busy|fast` (SConfirm, verb `RemoveContact`: the dialog removes a contact) | `SAddAgain` | `ixian.log` |

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command, the green output line, the break it made (one-token mutation in a full copy, #802), the red line.
- What it could not prove (⚠ C# UNCOMPILED, unrun, not rendered).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back the changed files only → `extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle`
   → `build-shells` (bundle BEFORE shells, #258) → both `--check` gates.
2. The pin registration in `scripts/smoke-test.mjs`; grep the smoke for the tokens of every edited line (L84).
3. The full smoke (one at a time) + CSH → `size-check` → the #46 loop until CLEAN (Fable 5.2: the security-only pass
   and the C# entry `SAddAgain.cs` + the `ContactNewPage.addContactCore` change; Opus: every other reader) → the export
   docs → commits, ONE push of `work/renewkeys`, read each commit back, the compare link (#1546).

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| `AddAgainFlags.On` (`flagAddAgain`) | the OFF arm is today's code: `SAddAgain.tryStart` and `offerWord` answer `false` / `""` and the hosts run their unchanged lines | the `AddAgainFlags` block of `SpixiFlags.cs`, its `init` line, the `addagain` row of `SwitchRowRules.Rows` and `dev.html`, the `NOT_AUTO` entry of `pins-walkauto/a-auto` | the switch-OFF rows of `pins-renewkeys` and of `AddAgainRulesTests` |

Stage 2 deletes the switch block, the `On` checks in `SAddAgain` (two), the Developer row (both sides) and the OFF pins.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
