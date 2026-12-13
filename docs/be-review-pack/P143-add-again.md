# P143 · "ADD AGAIN" ON THE "ALREADY IN YOUR CONTACTS" CARD: DELETE THE CONTACT, THEN ADD IT AGAIN (batch renewkeys)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a tap that deletes the chat history of one contact on this device, after a native confirmation) | none: no key and no handshake field is written | the push `onKnownAddress` gets an OPTIONAL 6th argument (the fixed word `addagain`); the existing verb `ixian:request:` + an address can now open a native confirmation for a KNOWN contact; no new verb, no new push | `AddAgainFlags.On` (`flagAddAgain`, absent = ON; a stored 0 acts only in dev mode), OFF = the base | 6 min |

**Look here first:** `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` `addContactCore` (the add-again branch: the bot / type
guard, the `sharedGroups` check, `SContacts.removeContact`) · `Spixi/Utils/SAddAgain.cs` (the effects: the lookup, the confirmation, the call of `addContactCore`) ·
`Spixi/Utils/AddAgainRules.cs` (`mayOffer`, `tryStart`, `runOne`: the order lookup → native yes → lookup again → run).

**DECISIONS:** rulings 2349, 2386, 2389 (quoted in the batch's prompt; the batch's rows #2416 onward) · #435(b) (the card) ·
#1360 (its row) · the safety native confirm (P35, `SConfirm`) · #1312, #1478 (own switch, old path = the fallback).

## What and why
The legacy app answered a request for an address that is already a contact with "already exists" and did nothing (legacy
commit `0e85a4b8`, `ContactNewPage.xaml.cs:180-201`). Its repair, when messages with one contact stop (after a restore, or keys
out of step), was by hand: delete the contact, add it again; the new request is answered by Core on the other side with no
question when that side had approved us. "Add again" runs those two steps in one tap, after a native confirmation that says
that the history is deleted. It calls only code you know: the app's own Remove of a contact (`SContacts.removeContact(friend,
false, …)`, the body of the contact page's Remove: `FriendList.removeFriend` and the clears of every per-contact store,
including the kept media), then the add tail of `addContactCore` that the re-add of a contact with `pendingDeletion` already
runs (`addFriend`, `save`, `SRequestIgnore.remove`, `StreamProcessor.sendContactRequest`, `HomePage.writeRequestSentMarker`)
— by calls, not a copy. The `pendingDeletion` branch itself is unchanged.

## What is new
1. **WHO may start it:** a button on the card, shown only when C# sends the offer word (`AddAgainRules.mayOffer`: a normal
   contact, not a bot, not a group or another type, `approved`, in `Approved` or `RequestSent`, not `pendingDeletion`). The
   button sends the existing `ixian:request:` + the routing address C# gave. C# finds the contact again from the address of
   the request (`FriendList.getFriend(ExtendedAddress(…).RoutingAddress)`); no name or flag of the page is trusted. Nothing is
   removed or sent before a NATIVE "yes" (`SConfirm.askAsync`, verb `RemoveContact`: the safety confirm — outside every
   WebView, one at a time, refused while another alert is up or the app lock is up, an OK faster than 600 ms is Cancel; on
   Windows the safe-default dialog). The dialog names the contact from C#'s stored entry (`SafetyRules.dialogName`).
2. **A participant of a stored group is refused before anything is removed:** after the "yes", `SContacts.sharedGroups` (the
   app's public twin of Core's private `isFriendInGroup`) not empty → nothing is changed, no request, a plain native message.
   So Core's `removeFriend` is not called for it (and its warning line with the address is not written on this path). A bot
   or a non-normal entry never reaches the Remove (answered as a moved state). A Remove that answers `blocked` (a group join
   in between) is the group refusal; any other answer but `ok`, or no new entry after the add, → no request, an error line on
   the page (`[ADDAGAIN] failed`).
3. **After the "yes"** the contact is looked up again; only the SAME stored entry, still in an offered state, is added again
   (`ReferenceEquals`), else nothing is changed (`[ADDAGAIN] moved`). One request at a time app-wide (a static latch from the
   confirmation to the answer): a second request while one runs is answered "un-latch" and changes nothing. A request runs only
   for the address that the page's last `checkAddress` answer offered the button for (a "no" keeps that offer; the remove
   spends the offer of THAT page). It is a guard for the honest page, not a control: a script can ask `checkAddress` itself;
   the native yes is the gate. Limits: the offer stays until the page's next `checkAddress` answer — the home shell keeps it
   across visits of its panel; another live page keeps its own offer for the same address; a Send inside the 250 ms check
   delay of a field set back to that address, or between C#'s answer and its arrival in the page, reaches the confirmation;
   the card can be older than the stored entry (the dialog names the CURRENT entry it would delete); a check answered for
   another address while the dialog is open is spent by the remove too (fail closed: the next tap gets "already added").
4. **The open conversation of the removed entry is closed** (`Utils.getChatPage` resolved before the remove, popped when the old
   entry is gone), as the other remove sites do — a page bound to the removed `Friend` must not stay on screen and write to the
   new entry's files.

## The diff, in short
```csharp
// ContactNewPage.addContactCore(address, out name, Friend? addAgain = null) — the known branch:
if (old_friend.pendingDeletion) { /* the base: removeFriend + five clears, unchanged */ }
else if (addAgain != null && ReferenceEquals(old_friend, addAgain))
{
    if (old_friend.bot || old_friend.type != FriendType.Normal) return AddContactOutcome.AlreadyContact;   // never a leave
    if (SContacts.sharedGroups(old_friend).Count > 0) return AddContactOutcome.RemoveRefused;          // nothing removed
    string removed = SContacts.removeContact(old_friend, false, out _);
    if (removed != "ok") return removed == "blocked" ? AddContactOutcome.RemoveRefused : AddContactOutcome.RemoveFailed;
}
else return AddContactOutcome.AlreadyContact;
// … the base tail: addFriend(Normal, RequestSent, …), save, SRequestIgnore.remove, sendContactRequest, the marker;
// its last line: return friend == null && addAgain != null ? RemoveFailed : Sent;   (the base: Sent)
```
The hosts: `ContactNewPage.onRequest` (the AlreadyContact branch asks `SAddAgain.tryStart` first) and
`HomePage.onShellContactRequest` (ONE line in place: `if (!SAddAgain.tryStart(…)) <the base answer>`).

## What a hostile page can do with it
A script in the WebView of the Add contact screen (the standalone page, or the home shell — which shows peer names and message
previews as text, never as markup; the chat itself is its own WebView) can send
`ixian:request:` + the address of a real contact. With the switch ON that opens the native confirmation "Add (name) again?"
for that contact. **A user who taps "Add again" on a confirmation he did not ask for loses the chat history with that contact
on this device** (and its photo; the contact comes back with a new request). The page cannot answer the dialog, cannot stack
it (one at a time; other alerts are dropped while it is up — that drop needs `SpixiFlags.NativeConfirm` ON, which only
Developer mode can turn off; the confirmation is asked in both states), and cannot time a double tap onto it (600 ms rule). Before the
batch the same page could already make the user re-add a contact with `pendingDeletion` with no question at all. Recorded
(#46 r1 S NIT-1): the dialog names the contact by its stored name (a peer-chosen, not unique word; the short address only when
there is no name or the name is the address) — the words are the main chat's draft that Damir checks at the walk.

## Logs
`[FLAGS] addagain on=<0|1>` once per start; per "yes" ONE line `[ADDAGAIN] sent|group|moved|failed` (fixed words); the
confirmation's existing line `[CONFIRM] removecontact ok|cancel|busy|fast`. Core's own `removeFriend` warning for a group
participant (with the address) is Core's legacy line, reached at the base by every Remove of a group participant
(`SContacts.removeContact`); the add-again path reaches it only in a race (a group join between the `sharedGroups` check
and the Remove; answered as a group refusal).

## Shape and compatibility
`onKnownAddress(kind, routing, nick, asked[, photo[, offer]])`: when C# offers, it sends all six (photo `""` where it has
none: always in the home shell); when it does not offer, it sends exactly the base's 4 or 5 arguments. An older shell ignores
the 6th argument (no button). An older exe never sends the word (no button). No `spixi.*` key, no file path from a WebView,
no fetch. `docs/bridge-contract.json`: the verb `request` gains the mark `path` (its handler now reaches the Remove's file
deletes — Core's history and avatar files, the media store's folder — all named by C# from the stored contact).

## What a reviewer checks
- `addContactCore`: the add-again entry is the entry `getFriend` returns now; the base path for `pendingDeletion` is the
  same calls in the same order; no key or handshake field is written (`handshakeStatus`, `state`, the keys).
- The order in `AddAgainRules.runOne`: nothing before `await confirm`; the lookup again after it.
- What stays bound to the removed entry after the close of its conversation (the same as at the base's Remove site in
  `HomePage`): a `ContactDetails` pane of it (not reachable from the card: `ixian:newcontact` closes those first), a warming
  spare chat page that took a tap for it in the last seconds, a call page or a running transfer of that contact, a network
  handler in flight that holds the old entry (a late `save()` writes its data to the address's stored file until the new
  entry saves again; the same class as the base's Remove and `pendingDeletion` re-add).
- On Windows the group message opens right after the safe-default confirmation closes, as the base's kick / ban message does
  (`ContactDetails.confirmThen`); the walk checks the group card on the A52s only (#46 r3 C NIT-4).
- Recorded (#46 r3 C NIT-1): the doc comment above `addContactCore` still says "a remove that does not answer ok →
  RemoveFailed"; the code maps `blocked` to `RemoveRefused` and has the bot / type guard and the tail line. The comment is
  corrected in the next batch that touches the file (no code change after the last reader).
- A known limit: `removeFriend` deletes the history file and the avatar BEFORE it removes the list entry, so the rare
  `false` from "entry no longer in the list" (a race) comes after the deletes; the user then sees the "could not finish"
  line, not a quiet un-latch.

## Tests
CSH `AddAgainRulesTests` (the offer table, the order, the refusals, the latch, the texts). Pins `pins-renewkeys/a-card`
(the BUILT shells of both hosts and the Developer row) and `b-cs` (source text, limits in its head). ⚠ C# UNCOMPILED until
CI's Windows job: `SAddAgain.cs`, `ContactNewPage.xaml.cs`, `HomePage.xaml.cs` (one line), `SpixiFlags.cs`, `SwitchRowRules.cs`
(`AddAgainRules.cs`, `SpixiFlags.cs` and `SwitchRowRules.cs` compile in CSH).
