# Handoff — avatarheal, 2026-12-29

## 0 · State
- `work/avatarheal` on `work/clean1` @ `c778ec6d` (it holds `work/train11` @ `348f143e`). DECISIONS #2971–#2974 (#2975–#2980 stay empty) · L449 · packet P163. No verb, no push, no text of the app; one Developer row; switch `flagAvatarHeal` (ON).
- Numbers: smoke 8723 (8716 + 7) · CSH 1545 (1524 + 21) · app C# code lines 68,386 · switches 75 · `size-check` PASS · `gate-diff` OK · `bridge-contract` 199 verbs equal · the MSBuild harness held.
- The app was not built. The whole C# of the Windows target was type-checked in the cloud against the libraries of a Windows build: no error in a changed file.
- Review: `docs/review-brief-avatarheal.md` § 5 (#2974).

## 1 · What is in
| Part | Files | Proof |
|---|---|---|
| Pictures after a restore | `AvatarHealRules.cs` (rules, switch), `SAvatarHeal.cs` (Core's side), `StreamProcessor.Avatar.cs`; one call each in `LaunchPage` (3), `Node.mainLoop`, `SingleChatPage` (load), `StreamProcessor` (case `avatar`), `SPeerLocalStores` | csh `AvatarHealTests` (17); `pins-avatarheal/a-cs` h1–h4; `run.mjs` with the real Core |
| Names in a private group | `MemberNameRule.cs`, `SMemberName.cs`; ten places that read, one that sends | csh `MemberNameTests` (4); pins n1–n3; `run.mjs` |

## 2 · For whoever comes next
- **A join with other branches:** the calls stand on lines that exist (`connectToBotNodes(); SAvatarHeal.step();`, `case SpixiMessageCode.avatar: SAvatarHeal.answered(…);`, `askCapabilitiesOnce(); SAvatarHeal.chatOpened(friend);`). The row `avatarheal` is the last one of the Developer page; the digits of `setFlagsDevSafety` are 18. A second new switch moves the counts in the same tests as here (`git show --stat` of the second commit names them).
- **Older pins** that hold a file as "the rest = the base" read it through `scripts/pins-ag1/undo.mjs`; `healBack` takes the hooks of this batch out, byte for byte.
- **A new place that shows a member's name** takes `SMemberName.of(room, member)`; pin n1 lists every `getNick(` of the app.
- **To type-check the whole app without a PC:** L449.

## 3 · Questions for Damir (through the main chat)
In the status doc of the session.

## 4 · Owed
The compile on each platform · the walk `docs/walk-avatarheal.md` (4 cards, about 25 minutes; after train 12) · P163 and two asks to Core (`core-asks.md`, AVATAR-1, NAME-1) read by the backend engineer.
