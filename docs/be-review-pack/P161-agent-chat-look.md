# P161 · THE AGENT CHAT: A CONTACT THAT SAYS IT IS AN AGENT GETS ITS OWN LOOK, WHEN THE USER SAYS YES (switch `AgentLookFlags.On`, `flagAgentLook`)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW — a look, decided by the user; the claim comes from the contact and is not proof of anything. New state: two preferences per contact whose NAMES hold the contact's address (the form of the favourite and the mute) | none: no payment, key, password, signing or network code | one verb `ixian:agentchat:on\|off`; one push name `setAgentChat` (two shapes, on two pages); an OPTIONAL 15th argument of `addChat`. No existing verb, push or argument changes | `AgentLookFlags.On` (`flagAgentLook`), absent = ON; a stored 0 acts only in dev mode | 6 min |

**Look here first:** `Spixi/Utils/AgentChatRules.cs` (new, pure: every rule) · `Spixi/Utils/SAgentChat.cs` (new: reads the
contact, the store and the connection; the push, the verb, the row word) · `Spixi/Meta/SChatPrefs.Agent.cs` (new: the two stored
values) · one hook per place on existing lines of `SingleChatPage.xaml.cs`, `ContactDetails.xaml.cs`, `HomePage.xaml.cs`, `SContacts.cs`.

**Contract:** `docs/contract-ag1.md`.

## Why
Some contacts are programs that answer. Such a contact can say so in the capability answer that this app already asks for and
stores (`Friend.supportedProtocols`): the id `spixi.agent.1`. This app never says it of itself (`SpixiProtocols.ids()` does not
list it). The user is asked once and decides; the chat info page has the switch. The answer changes only what is drawn.

## What is new
1. **Who:** a contact of `FriendType.Normal`, not a bot, `approved` and in `FriendState.Approved`. Never a group, a bot, a request.
2. **The stored answer:** `agentchat.<address>` (shown as an agent chat) and `agentasked.<address>` (answered), each stored only
   when true. Both leave at the four places where the favourite leaves (a declined request in the chat and in the list, a left
   group, a removed contact) and with the wipe (`Preferences.Default.Clear()`). "Add again" removes the contact through
   `SContacts.removeContact`, so the answer goes and the question can come again.
3. **The verb** `ixian:agentchat:on` / `ixian:agentchat:off`: exact, ordinal, no address. The chat page and the chat info page
   take it for their OWN contact only. Refused, with nothing stored, and one line `ixian:agentchat refused: <word>`: `switch` (the
   switch is OFF), `form` (any other tail), `contact` (cannot be an agent chat), `claim` (`on` for a contact that does not say it is an
   agent). `off` needs no claim. After `claim` the page gets the true
   state again, because it showed "on" at the tap. Accepted: store both values, push the page's new
   state, push the chats row again. The other open page of the contact follows at its next tick (2 s).
4. **The pushes**, each on a change only:

| Push | To | Values |
|---|---|---|
| `setAgentChat(state, offline)` | the chat page, after `setChatMode` and `setCaps`, before the first message of a load | state `"1"` = agent chat · `"ask"` = show the question · `"0"` = neither; offline `"1"` = known offline, else `"0"` (always `"0"` when state is not `"1"`). A first `"0"` is never sent |
| `setAgentChat(on)` | the chat info page | `"1"` / `"0"` = the switch row with this position; `""` = no row (only after a row was shown). `"0"` only for a contact with the claim; an agent chat keeps its row when the claim is gone |
| `addChat`, 15th argument | the chats list, the full flush and the lone row push | `"agent"` · `"agent-offline"`. Not sent for any other row: 13 arguments in a flush and 14 in a lone push, as before. In a flush the 14th is then `""` |

   No existing push fits `setAgentChat`: `setChatMode` and `setCaps` go out once per load and say what the room is and what the exe can
   do, while this state changes with the user's answer, a late capability answer and the time; `setOnlineStatus` carries a
   sentence that is shown as it is, and "offline" here must not appear in a normal chat.
5. **"Offline" is known** only when the app itself has had a connection for 150 s without a break, the contact's presence is not
   hidden, it is not shown online, and its last sighting is known and older than 150 s (`PresenceDisplay.OnlineWindowSec`, one constant for this and for a person's green dot).
   One late sign of life can show the label for a moment; it is a label only. In every other case there is no label. The
   connection test is the one of the warning bar. A time in which nobody looked at it (the background, a sleep) does not count.
6. **The live row:** the home tick compares the agent rows it pushed (never all contacts) and pushes a row again when its word changed.

## What OFF does
No `setAgentChat`, no 15th argument, the verb refused, no stored value read. The stored values STAY, so ON later shows the same
chats; they still leave with the contact and the wipe. There is no old path: nothing is kept twice.

## Risk
- A contact can claim to be an agent when it is not. The claim opens one question and one switch row and nothing else: no right, no
  other message path, no payment step.
- The contact's name stands in our own question, so a name can imitate our words (a name "Spixi: checked. It" gives "Spixi: checked. It
  says it is an agent"). The page takes the direction controls out of the name and limits it to 60 characters and 240 code points, and draws it as a text
  node; the title keeps the words "says it is an agent".
- The preference names hold a contact's address, as `fav.` and the mute key do. The log lines hold fixed words only.
- A removal inside Ixian-Core has no hook in the app (bots and groups). It can leave a value: Core's `acceptAddBot` can turn a normal
  contact into a bot. Such a value is not used for a bot or a group (`canBe` is false).
- Two re-add places (`ContactNewPage.addContactCore`, `SpixiContentPage.sendContactRequestGuarded`) remove a `pendingDeletion` record
  without `forgetAgent`, as they do not forget the favourite; nothing sets that flag today.
- The developer seed's remove leaves the two values of a seeded chat, as it leaves its favourite (developer builds only).
- ⚠ C# UNCOMPILED here: `SAgentChat.cs`, `SingleChatPage.xaml.cs`, `ContactDetails.xaml.cs`, `HomePage.xaml.cs`, `SContacts.cs`, `SChatPrefs.cs`.
  The harness compiles `AgentChatRules.cs`, `SChatPrefs.Agent.cs`, `SpixiProtocols.cs`, `ChatsListRules.cs`, `SwitchRowRules.cs`, `SpixiFlags.cs`.

## How to check
- `node scripts/run-csh.mjs`: `scripts/csh/AgentChatTests.cs`, 12 tests (who, the claim, the question once, the values leave, the
  verb, the offline grid with its borders, the connection span, the row word, the switch).
- `node scripts/run-pins.mjs pins-ag1/a-cs`: the hooks as source text. `node scripts/pins-ag1/breaks-a.mjs`: the deliberate breaks. `pins-ag1/b-look`
  (L10, L11): the calm colours stand on the default colours only.
- On a device: the Developer row `agentlook`; the start line `[FLAGS] agentlook on=0|1`.

## Your read
Are two preferences with the address in their name acceptable here, as for the favourite, or do you want one list under a fixed key?
