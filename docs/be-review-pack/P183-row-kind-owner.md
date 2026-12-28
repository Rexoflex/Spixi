# P183 · THE CHATS ROW KNOWS "I OWN THIS GROUP" (batch revfix8)

| Risk | Money / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW | none | no verb, no push more; one value more, `owner`, in the 9th argument of the existing push `addChat` | none: a text only; an older page that does not know the value would show the row as a person's, and the pages ship with the app | 2 min |

**Look here first:** `SContacts.amOwner` and `SContacts.rowKind` (`Spixi/Utils/SContacts.cs`) · the two calls in `HomePage.xaml.cs` · `addChat` in `src/shells/home.html`.
No change in Ixian-Core.

## Why
When the owner of a private group leaves, Core removes the group and its messages on the device of each member (`handleLeave`). The dialogs told the owner what a member reads. To say it, the home page must know who owns the group.

## What it does
| Step | What |
|---|---|
| 1 | `amOwner(friend)`: only a private group (`FriendType.Group`); the owner's address of the roster against my own address; never throws, any doubt = "no". It takes the place of two copies of the same rule in `ContactDetails.xaml.cs` |
| 2 | `rowKind(friend)`: `bot`, `owner`, `group`, or `""` for a person. Both `addChat` calls ask it |
| 3 | `home.html` turns `owner` into the type `group` before anything else reads it, and keeps "I own it" for the text of the leave dialogs |
| 4 | The app's own dialog asks `amOwner` too (`SafetyRules.confirmTexts(…, owner)`) and takes the text `safety-confirm-leave-owner-text` |

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A page learns who owns a group | only my own role goes out, to the home page only, and no address; the page of a blind group shows my own role already (`setGroupInfo`) | pin u7, `pins-revfix8/a-texts` |
| A member of a bot room reads "You own this group" | bots are out by rule: their first roster entry is not an owner | pins u7, p1; two breaks |
| The page treats an own group as a person | the value becomes `group` first | pin p2; the break `own-group-is-no-group` |

## Left open
The app is not compiled in the cloud. What a leave does was not changed.
