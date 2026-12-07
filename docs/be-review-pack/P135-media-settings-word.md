# P135 · THE SETTINGS ROW "LOAD PICTURES AND GIFS" SHOWS C#'S COPY (batch mediagate2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a pick of the auto-download sheet can no longer raise C#'s copy; the user's own flip is the one raise; in route R4 a pick no longer lowers it either — recorded below) | none | none new: the two fixed cap words of P134 (`mediaAutoOn` / `mediaAutoOff`, #242 grammar) on the EXISTING `setCaps` push of the Settings page; no verb, no push name, no argument, no `spixi.*` key | `MediaWordFlags.SettingsWord` (`flagMediaSettingsWord`, absent = ON; a stored 0 acts only in dev mode), OFF = no word: the row and the pick read the page key, as before | 5 min |

**Look here first:** `src/shells/settings.html:763-764` (`mediaWord`, `mediaRowOn()`), `:1692-1694` (`sendAutoDl`), `:1834`
(the row), `:1850` (the user's flip), `:2543-2567` (`setCaps`; `:2554-2557` the early return for a word-only list) · `Spixi/Pages/Settings/SettingsPage.xaml.cs:316` (the caps line,
edited in place), `:1458` (`onRepresentedNative`: the call of `resendSettingsWord()`, edited in place) ·
`Spixi/Pages/Settings/SettingsPage.MediaWord.cs` (`mediaWordCap()`, `resendSettingsWord()`) · `Spixi/Utils/SpixiFlags.cs:1172`
(`MediaWordFlags`).

**DECISIONS:** #2316, #2317 (this batch) · #2286 (the question: the Settings row reads the page store and fills C#'s copy) ·
#2283–#2285 (P134, the chat word) · #1312 / #1478 (own switch, old path = fallback) · #242 (the cap grammar) · #82 (a remote
fetch tells the host the reader's IP).

## The hole (#2286)
C# keeps the one copy of "Load pictures and GIFs" (`SAutoDownload.loadPictures`) and, since P134, tells each chat page. But
the Settings page read the setting only from its page store key `spixi.media.autoload` (absent = On), showed that, and sent
that reading back with every `ixian:photoAutoDl:<setting>:<0|1>`; C# stored the tail as its copy
(`SettingsPage.xaml.cs:1127-1135`). So on an EMPTY page store (a new or lost WebView store; a mini-app in a shared
partition that removes the key, MAJOR #4) the row showed On while C# held Off, and the next pick in "Download photos
automatically" turned C#'s copy On — and with it the chat word of P134.

The routes by which a PAGE value reached C#'s copy (contract § 0):
| # | Route | After this change (switch ON) |
|---|---|---|
| R1 | a pick in the auto-download sheet | carries the WORD's value (C#'s copy), never the key: it cannot raise the copy |
| R2 | the user's flip of the row | writes the key as before and sends `next`; the shell's word becomes `next` (the user's own choice is the one raise) |
| R3 | the key changed by another writer (a new account's launch shell, a mini-app, a cleared store), then R1 | closed: R1 no longer reads the key |
| R4 | an Off set under an exe without the `photoAutoDl` cap, or an Off whose write to C# failed (C#'s copy On, the key `'off'`) | the row shows On (C#'s value) while the chat page obeys the key Off (the stricter source wins, P134). A pick now sends `:1` and keeps C#'s copy On, where the base sent the key's `:0` and LOWERED it: C#'s own readers of the copy (the photo auto-download decision `SingleChatPage.xaml.cs:4106`, the offer previews `:8316`, `:8324`, the thumbnails `:8463`) follow the row, not the page key. The user's next flip makes both agree. Recorded, not changed: it is option A1 as ruled ("Settings shows C#'s value"); option A2 of the contract (the row and the pick = the stricter of word and key) is the alternative that keeps the base's lowering. **Open question for Damir:** keep A1, or take A2 in a later batch |

## The change
```csharp
// SettingsPage.onLoad — the push line, edited in place (no added line)
caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);
// SettingsPage.MediaWord.cs
private static string mediaWordCap() => MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);
// MediaWordFlags.settingsWord(switchOn, copy) => MediaAutoFlags.capWord(switchOn, copy == true);   // an unknown copy (a failed read) is Off
```
**Fail closed.** `SAutoDownload.loadPictures` returns On when its preference read throws (inherited, P134 route 4). The word
reads the copy with `SAutoDownload.loadPicturesRead` (null on a failed read) and gives the Off word for "unknown": a failed read
shows the row Off and makes a pick send `:0`, never `:1` (found by two readers in review; without it a failed read became a
stored On at the next pick).
**Again on every re-present (review round 2).** A parked Account page (#315) is shown again WITHOUT `onLoad`. Without a new
word its document would keep the word of its load for the life of the process: an On that another Settings document set Off
since (a narrow desktop race leaves two Settings documents; a pick in the parked one would send that On back and raise the
copy), or the Off of one failed read. So `onRepresentedNative` calls `resendSettingsWord()`: a list of the ONE word of a new
read on the same `setCaps` push (`",mediaAutoOn"` / `",mediaAutoOff"`; the shell skips the empty first entry, sets the word,
moves the mounted row in place; a list of the word alone neither rebuilds the hub nor flushes a save — review round 3: on the
warm-parked phone document, which never ran its exit, the base handler rebuilt the whole hub one frame after `onRepresented`, and
its `autoSave()` could flush a dirty edit with no user act; `settings.html` `setCaps` returns after the in-place move for such a
list; a screen that `onRepresented` rebuilds reads the word through `mediaRowOn()`). With the switch OFF the
word is `""` and nothing is sent (the old path). C# hands the pushes to the WebView in call order — the word, `setCapDev`, then
`onRepresented` — before the stage is revealed (`SpixiContentPage.cs:1577-1586`; from the main thread the deliveries run inline:
`:634-646` `evaluateJavascript` → `MainThread.BeginInvokeOnMainThread`, which MAUI runs inline on the main thread — a framework
rule, assumed here; `:670-673`, the comment `:682-688`). The parked Account pane does not slide, so the stage is input-live in the same turn it becomes visible
(`:1587-1591`, `:6237`); nothing in C# blocks input until the word has run. The guard is the order inside the WebView: a script
handed over before the reveal runs before a later input. If an input could still come first (for the BE review): a pick would
carry the old word (it needs the auto-download sheet open), and a flip on the mounted Privacy row would be followed by the older
word, which moves the row back — row On, C#'s copy Off, key `'off'`, and the next pick sends `:1`. The later item of "Recorded
limits" (C# sends the word back after the verb's write) would close the flip case. One log line on a failure: `resendSettingsWord failed: <exception type>`. With the switch OFF `mediaWordCap()` still
reads the copy at each load and re-present (on a throwing store one log line each time, nothing sent).
**Proof of the re-present send:** pin `a-settings` s12 (what the shell does with the one-word list), s13 (the parked document in
the real order: exit, the word, `setCapDev`, `onRepresented`), s14 (the warm hub: no rebuild, no save flush) and pin `a-cs` k6
(the call's place and the method's text). No walk card makes a parked re-present with a changed copy, and the C# is not compiled yet (the
Windows compile of `redesign-ci`); the WebView order is for the BE review.
The settings shell keeps ONE state, `mediaWord`, set only from the `setCaps` argument (never from `SPIXI_ENV.capabilities`):

| State | When | The row shows | A pick sends `:<0\|1>` |
|---|---|---|---|
| `wait` | no `setCaps` yet | **Off** (not the key: an absent key no longer shows On) | nothing can be sent: the auto-download row needs the `photoAutoDl` cap, and the flip sends only with it |
| `none` | a list with neither word (the switch OFF, or an older exe) | the page key, exactly as before | the page key, exactly as before |
| `on` / `off` | a list holds `mediaAutoOn` / `mediaAutoOff` (Off wins inside one list) | the word | the word |

A later list without a word never undoes a word. A Privacy screen that is mounted when the word arrives moves its switch in
place. The user's flip: the key is written first (a failed write fails the switch back and sends nothing, as before); then,
with the cap, the word becomes `next` and `sendAutoDl` carries it.

## What a wrong word could do
- A wrong `mediaAutoOn` in the Settings list (C#'s copy Off): the row shows On and a pick sends `:1` — that raises the copy.
  Only C# (`:316`, `resendSettingsWord`) or script inside the Settings document can produce a word, and such script can send
  the verb itself (inherited). A STALE word (the copy changed since the word was sent) is the case that the re-present send
  closes; the word is C#'s copy at the document's load or last re-present, then the user's own flips in this document. The chat page still applies the stricter of its word and its key (P134).
- A missing word (the switch OFF, an older exe): the old path, word for word (the `none` state).
- No `setCaps` at all: the row shows Off and no send is possible (no cap).
- The word carries one bit the account already set; no page value, address or account data. Two new log lines in this half,
  fixed text and an exception TYPE: `resendSettingsWord failed: <type>` and `SAutoDownload.loadPicturesRead get failed: <type>`
  (the reader's line is shared with P136); the switch's one `[FLAGS]` line is shared with P136.

## What a mini-app in a shared partition (MAJOR #4) can still do, and what it cannot
- It can still write or remove `spixi.media.autoload`. A chat document opened LATER reads the stricter of C#'s word and that key
  (P134): writing `'off'` closes more; writing `'on'` or removing the key cannot open more than C#'s copy allows.
- It can no longer raise C#'s copy through the Settings page: before, a removed key made the row read On and the user's next
  pick in "Download photos automatically" sent `:1`; now the pick sends C#'s own value.
- With the switch OFF it can do what it could before this batch.

## Recorded limits
- Inherited, outside the file areas: while a phone Account page is parked, `setCapDev` cannot rebuild the hub
  (`scheduleRebuild` stops on `exiting`) and `onRepresented` keeps a mounted hub, so a dev cap revoked while parked can leave the
  Developer row until the next rebuild (harmless: C# checks `devMode` again, `SettingsPage.xaml.cs:422`).
- Developer mode only: with `flagMediaAutoWord` OFF (stored 0) and this switch ON, the chat pages get no word and obey the page
  key alone (absent = On), while the Settings row shows C#'s copy (Off for a new account): the row can say Off while a chat
  loads pictures. The base showed the key in both places. Each switch stays its own (#1478); walk card W-AUTOOFF makes this
  state on purpose.
- The user's flip: the shell's word becomes the flipped value at once; C# sends no word back after the write. If C#'s write
  fails, the row shows the flip while C#'s copy keeps the old value until the Settings page is shown again or loads again (then the row shows C#'s value — route R4 when the
  flip was an Off; until then the next pick sends
  the flipped value again, the user's own choice). A flip whose page-store write throws fails back and sends nothing
  (inherited; with C# as the source an Off could be sent anyway — a later item).
- With no `setCaps` at all (a lost push, a browser preview) the row reads Off at every build, and a flip moves the switch and writes the key only (no cap, nothing sent; unreachable in the app: `onLoad` always sends the list).
- The in-place move finds the media switch as the first switch of `.c-settings-privacy` (the component always builds it
  first; pin `a-settings` s11 checks that no other switch of the hub or the Notifications screen moves, phone and pane; s7 checks that no other switch moves in the phone layout; in the pane layout it checks the in-place
  move only).

## Inherited, unchanged
The `ixian:photoAutoDl:` handler still stores the tail it is sent (C# cannot tell a pick from a flip; the shell decides what it
sends). A verb C# rejects, a failed write of the copy and a flip before the page knows the cap leave the old value (P134 route 4).
