# P163 · THE PICTURES OF THE CONTACTS AFTER A RESTORE; THE NAME OF A MEMBER IN A PRIVATE GROUP (batch avatarheal)

| Risk | Money / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM: messages that the app sends by itself | none | none (no verb, no push, no text of the app) | `flagAvatarHeal`, ON; OFF = nothing is asked or sent and a restore leaves no mark. The names have no switch | 6 min |

**Look here first:** `Spixi/Utils/AvatarHealRules.cs` (whom, when, how often) · `Spixi/Meta/SAvatarHeal.cs` (Core's side of it) · `Spixi/Utils/MemberNameRule.cs`. The other files got one line at each place.
No change in Ixian-Core, in the backup file, or in a message: both messages are Core's own, `getAvatar` and `avatar`.

## 1 · The pictures
A backup holds the contacts and the own picture, and not the pictures of the contacts. A contact sends his picture by himself only with the keys and when he changes it, and the app never asked. So a restored device showed letters.
| When | What goes out | Limit |
|---|---|---|
| After the restore of an account backup, when the node runs and a network node is connected | to each approved 1:1 contact with finished keys: the question for his picture | one time for each restore, also when the round takes longer than a day; one message in a pass of the node's loop, at least 2 seconds apart: 200 contacts need about 8 minutes. The mark is the address of the last contact, so a new start goes on with the next one |
| A contact answered that question, also with "no picture" | the own picture, if there is one | one time for each contact, after all questions, at the same pace |
| A 1:1 chat opens and there is no picture of the contact | the question only | one time in 24 hours for each contact, together with the round above |

**Why the own picture waits for an answer.** Ixian-Core sends a message again every 2.5 seconds while the contact is online and no receipt comes, until the message is 5 days old (`core-asks.md`, OPENFAIL-5). A contact whose keys do not fit the backup sends none: the own picture would go out again and again. An answer shows that the keys fit. The question itself is small, and the app sends one of that kind already when a chat opens. A new question for a picture replaces the older one in the queue and starts its 5 days again. For an offline contact Core also gives both messages to the push server, with no notification, as it does today with a picture that the user saves.

Not asked: a bot, a group, a contact who is not approved, whose keys are not finished or who waits for his removal, the user himself. No own picture: nothing of the user is sent. A new account and the restore of a wallet file (it brings no contacts) clear all three marks of an older account.
A picture that comes goes the way of every received picture (`StreamProcessor`, `case SpixiMessageCode.avatar`): the limit of 500,000 bytes, the resize, the chat list, an open chat and the group pages that show him.

## 2 · The names
The app that makes a private group sends the names of the members one time, as it knows them then, and a contact whose nickname has not come yet has his address as name. The list of the group is asked before the own contacts, so the others saw the address.
- **Read:** a name that has the shape of an address (one word of 45 to 70 base58 signs) counts as "no name", and each place goes on with its next source: the own contact, then the address as before. Two places have no step to the contacts, as before: the native question of a kick or a ban (the declared name, else the address that was parsed) and the quote of a reply (no name). This mends the groups that exist.
- **Send:** such a name goes out empty in the message `createGroup`.
- **Unchanged:** a bot room, on reading (a group that hides its members has the rule since #3494, P187); the search of an address for a tip by the name of a member (`reverseResolveSenderByNick`) does not ask the rule.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| An ordinary start sends messages to all contacts | the round needs the mark, and one place sets it: the restore of an account backup, after its files are in place | csh `ah_no_restore_no_message`; pin h1 |
| 200 contacts get 400 messages at once | one message in a pass, 2 seconds apart | csh `ah_one_contact_in_a_pass_and_not_too_soon` |
| A crash in the middle starts it again, or it never ends | the mark moves after each contact | csh `ah_goes_on_after_a_new_start`; a stop after the question: the row of the day stops a second one; a stop between the row and the question: the round does not ask this one contact |
| The own picture goes to a contact who cannot read it, again and again | only after his answer | csh `ah_the_own_picture_only_after_an_answer`; pin h1 |
| A contact asks for more by sending his picture often | his row goes with the one picture that he gets; without a restore there is no row | the same test |
| A contact with no picture is asked again and again | the day of the question is stored, also when no answer comes | csh `ah_one_question_a_day` |
| The three marks name contacts and get into a system backup | the file that no backup takes (`localonly.json`); a removed contact takes his rows along (the mark of the round is one address too: it goes with the end of the round); the account wipe empties the file | pin h3; csh `ah_a_contact_who_is_gone`, `ah_goes_on_after_a_new_start` |
| What a contact can newly learn | Core never sends this question to a contact for himself, so a changed app at the other end can read from it: this user restored his account a short time ago, or opened my chat. The second at most one time a day, and only while there is no picture of him; opening a chat already sends one question for each contact in each run of the app (`askCapabilitiesOnce`) | for your review |

With the real Ixian-Core (`node scripts/pins-avatarheal/run.mjs`): the message `createGroup` packed and read, the group made, the names before and now; the messages that a round puts into Core's queue; Core's answer with and without a picture.

## Left open
- **One number for two questions (Core).** The question for a contact's picture and the question for the picture of a group that he made have the same message number (`{4}`), and so have the two pictures (`{6}`); a newer one replaces an older one that still waits in Core's queue for this contact. So the round, or an open chat, can replace the question for the picture of a new group while its maker is offline: `core-asks.md`, AVATAR-1.
- A stop of the app in the moment between the files of a restore and the mark: no round. A chat with no picture asks as always.
- A backup with no contacts: the round stays due, because a list that could not be read looks the same. The first contact then gets the question and the own picture one time more.
- A contact who took his picture away gives an empty answer; the app keeps the picture that it has (as before).
- A contact who does not answer (a very old version with no picture, keys that do not fit) keeps the picture of the user that he has. All versions since March 2020 (0.4.1) answer, since May 2020 (0.4.5) also with "no picture".
- After the restore of an OLD backup the contacts get the picture of that backup.
- The picture of a private group, and the members of it who are no contacts: nobody asks for them after a restore (`core-asks.md` is the place for the second one).
- A member who changes his nickname: a group with his name in its list keeps the old one.
- Walk: `docs/walk-avatarheal.md`.

C#: the whole app was type-checked in the cloud against the libraries of a Windows build (0 errors in the changed files); it was not built or run as an app.
