# P143 · "ADD AGAIN" ON THE "ALREADY IN YOUR CONTACTS" CARD: DELETE THE CONTACT, THEN ADD IT AGAIN (batch renewkeys)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a tap that deletes the chat history of one contact on this device, after a native confirmation) | none: no key and no handshake field is written | the push `onKnownAddress` gets an OPTIONAL 6th argument (the fixed word `addagain`); the existing verb `ixian:request:` + an address can now open a native confirmation for a KNOWN contact; no new verb, no new push | `AddAgainFlags.On` (`flagAddAgain`, absent = ON; a stored 0 acts only in dev mode), OFF = the base | 6 min |

**Look here first:** `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` `addContactCore` (the known branch: the condition and the
check of `removeFriend`) · `Spixi/Utils/SAddAgain.cs` (the effects: the lookup, the confirmation, the call of `addContactCore`) ·
`Spixi/Utils/AddAgainRules.cs` (`mayOffer`, `tryStart`, `runOne`: the order lookup → native yes → lookup again → run).

**DECISIONS:** rulings 2349, 2386, 2389 (quoted in the batch's prompt; the batch's rows #2416 onward) · #435(b) (the card) ·
#1360 (its row) · the safety native confirm (P35, `SConfirm`) · #1312, #1478 (own switch, old path = the fallback).

## What and why
The legacy app answered a request for an address that is already a contact with "already exists" and did nothing (legacy
commit `0e85a4b8`, `ContactNewPage.xaml.cs:180-201`). Its repair, when messages with one contact stop (after a restore, or keys
out of step), was by hand: delete the contact, add it again; the new request is answered by Core on the other side with no
question when that side had approved us. "Add again" runs those two steps in one tap, after a native confirmation that says
that the history is deleted. It calls only code you know: `FriendList.removeFriend`, then the same clears, `addFriend`,
`save`, `SRequestIgnore.remove`, `StreamProcessor.sendContactRequest` and `HomePage.writeRequestSentMarker` that the re-add of
a contact with `pendingDeletion` already runs — by the same lines of `addContactCore`, not a copy.

## What is new
1. **WHO may start it:** a button on the card, shown only when C# sends the offer word (`AddAgainRules.mayOffer`: a normal
   contact, not a bot, not a group or another type, `approved`, in `Approved` or `RequestSent`, not `pendingDeletion`). The
   button sends the existing `ixian:request:` + the routing address C# gave. C# finds the contact again from the address of
   the request (`FriendList.getFriend(ExtendedAddress(…).RoutingAddress)`); no name or flag of the page is trusted. Nothing is
   removed or sent before a NATIVE "yes" (`SConfirm.askAsync`, verb `RemoveContact`: the safety confirm — outside every
   WebView, one at a time, refused while another alert is up or the app lock is up, an OK faster than 600 ms is Cancel; on
   Windows the safe-default dialog). The dialog names the contact from C#'s stored entry (`SafetyRules.dialogName`).
2. **The check of `removeFriend`'s answer:** for "Add again" a `false` (Core: the address is a user of a stored group) stops
   at once: nothing more is changed, no request, the user gets a plain native message. (The `pendingDeletion` path still
   ignores the answer, as the base does.)
3. **After the "yes"** the contact is looked up again; only the SAME stored entry, still in an offered state, is added again
   (`ReferenceEquals`), else nothing is changed (`[ADDAGAIN] moved`). One request at a time app-wide (a static latch from the
   confirmation to the answer): a second request while one runs is answered "un-latch" and changes nothing.

## The diff, in short
```csharp
// ContactNewPage.addContactCore(address, out name, Friend? addAgain = null) — the known branch:
if (old_friend.pendingDeletion || (addAgain != null && ReferenceEquals(old_friend, addAgain)))
{
    if (!FriendList.removeFriend(old_friend) && !old_friend.pendingDeletion)
        return AddContactOutcome.RemoveRefused;   // new outcome; only the add-again call can get it
    // the five clears of the base, unchanged …
}
else return AddContactOutcome.AlreadyContact;
// … the base tail: addFriend(Normal, RequestSent, …), save, SRequestIgnore.remove, sendContactRequest, the marker
```
The hosts: `ContactNewPage.onRequest` (the AlreadyContact branch asks `SAddAgain.tryStart` first) and
`HomePage.onShellContactRequest` (ONE line in place: `if (!SAddAgain.tryStart(…)) <the base answer>`).

## What a hostile page can do with it
A script in the WebView of the Add contact screen (the standalone page, or the home shell — which shows peer names and message
previews as text, never as markup; the chat itself is its own WebView) can send
`ixian:request:` + the address of a real contact. With the switch ON that opens the native confirmation "Add (name) again?"
for that contact. **A user who taps "Add again" on a confirmation he did not ask for loses the chat history with that contact
on this device** (and its photo; the contact comes back with a new request). The page cannot answer the dialog, cannot stack
it (one at a time; other alerts are dropped while it is up), and cannot time a double tap onto it (600 ms rule). Before the
batch the same page could already make the user re-add a contact with `pendingDeletion` with no question at all.

## Logs
`[FLAGS] addagain on=<0|1>` once per start; per "yes" ONE line `[ADDAGAIN] sent|group|moved|failed` (fixed words); the
confirmation's existing line `[CONFIRM] removecontact ok|cancel|busy|fast`. Core's own `removeFriend` warning for a group
participant (with the address) is Core's legacy line; the add-again path can reach it, as the base's `pendingDeletion` path can.

## Shape and compatibility
`onKnownAddress(kind, routing, nick, asked[, photo[, offer]])`: when C# offers, it sends all six (photo `""` where it has
none: always in the home shell); when it does not offer, it sends exactly the base's 4 or 5 arguments. An older shell ignores
the 6th argument (no button). An older exe never sends the word (no button). No `spixi.*` key, no file path from a WebView,
no fetch.

## What a reviewer checks
- `addContactCore`: the add-again entry is the entry `getFriend` returns now; the base path for `pendingDeletion` is the
  same calls in the same order; no key or handshake field is written (`handshakeStatus`, `state`, the keys).
- The order in `AddAgainRules.runOne`: nothing before `await confirm`; the lookup again after it.
- A known limit: `removeFriend` deletes the history file and the avatar BEFORE it removes the list entry, so the rare
  `false` from "entry no longer in the list" (a race) comes after the deletes; the user then sees the group message.

## Tests
CSH `AddAgainRulesTests` (the offer table, the order, the refusals, the latch, the texts). Pins `pins-renewkeys/a-card`
(the BUILT shells of both hosts and the Developer row) and `b-cs` (source text, limits in its head). ⚠ C# UNCOMPILED until
CI's Windows job: `SAddAgain.cs`, `ContactNewPage.xaml.cs`, `HomePage.xaml.cs` (one line), `SpixiFlags.cs`, `SwitchRowRules.cs`
(`AddAgainRules.cs`, `SpixiFlags.cs` and `SwitchRowRules.cs` compile in CSH).
