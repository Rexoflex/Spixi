# Handoff — revfix12, 2026-12-27

## 0 · State
- `work/revfix12` on `work/pushfreeze` @ `03c70198` (a batch of the review fix train). DECISIONS #3121–#3124 (#3125–#3130 stay empty) · L460 · packet P172. C# only; no switch, no verb, no push to a page, no text.
- **C# UNCOMPILED by the app's project:** 32 files under `Spixi/`; four are new: `Utils/SeenGate.cs`, `Utils/WipeRest.cs`, `Pages/Chat/SingleChatPage.Seen.cs`, `Pages/Settings/SettingsPage.Forget.cs`.
- Numbers: smoke 8469 rows (8457 + 12): 8468 pass, one red, the known timing row 1147 (5) of `pins-s4/chat` (alone on the same machine sometimes green, sometimes red, and the same on the base with no change) · CSH `pass=1422 fail=0` · app C# code lines 67,029 (+267) · switches 67 · `size-check` PASS (base = the merge base `ba5f58ea`) · `gate-diff` MISSING 0 · 50 breaks as planned. Review: `docs/review-brief-revfix12.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| A chat counts as read when it was on the screen | `SeenGate.cs`, `SingleChatPage.Seen.cs`, some places of `SingleChatPage.xaml.cs`, one test in `HomePage.xaml.cs` and in `MainActivity.cs` | #3121 |
| What goes with a chat, a contact or the account | `WipeRest.cs`, `SettingsPage.Forget.cs`, `VoiceClips.forget`, `SharedItems.clear`, `DownloadsIndex.clear`, `SpixiContentPage.onTornDown` | #3122 |
| Log lines, the cover, names, the camera, the size of a picture | `SafetyRules.cs`, `SpixiContentPage.cs`, `iOSWebViewHandler.cs`, two `SThumbnail.cs`, one line or some in 14 other files | #3123 |
| Tests | `RevFix12Tests` (20), `scripts/pins-revfix12/` (`a-cs` in the smoke; `breaks.mjs` by hand) | |

## 2 · For whoever comes next
- **For `revfix6`**: `SingleChatPage.userCanLook` says "the app is in front and no app lock is up"; `SeenGate` opens one time and stays open, so a second rule needs its own question.
- A new effect of "the user read this chat" goes through `seenGate.hold(key, step)`; TRUE = it waits. Never test `isSeen` and then act: the gate can open between the two.
- `onTornDown()` is the one place that every page kind passes when it is really gone (an overlay gets no `OnDisappearing`). It can come more than one time. It is also the last place that asks if the chat was seen.
- A new MAUI version: read `EssentialsFolderHash` in its source again (pin r7 holds the version).
- A store in memory that holds something of a chat goes into `SettingsPage.forgetChatsInMemory()`.
- `UIHelpers.isChatScreenDisplayed` says "displayed" for a page that is still hidden. It stays so: the network code uses it to choose a relay.

## 3 · Owed
The walk `docs/walk-revfix12.md` (four cards on the train's build, one for Apple later) · the first compile.
