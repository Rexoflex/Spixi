# P136 · C# SENDS THE "LOAD PICTURES AND GIFS" WORD AGAIN TO OPEN CHAT PAGES (batch mediagate2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (an Off now closes an open conversation for media not loaded yet; an On opens only what the chat page's own gate allows, P134) | none | none new: the EXISTING `setCaps` push of the chat document, sent again with ONE fixed word (`,mediaAutoOn` / `,mediaAutoOff`); no verb, no push name, no argument, no `spixi.*` key | `MediaWordFlags.Resend` (`flagMediaWordResend`, absent = ON; a stored 0 acts only in dev mode), OFF = no re-send: an open chat page keeps the word of its load, as before | 4 min |

**Look here first:** `Spixi/Pages/Settings/SettingsPage.MediaWord.cs` (`writeLoadPictures`) · `Spixi/Pages/Settings/SettingsPage.xaml.cs:1132`
(the verb's write, edited in place) · `Spixi/Pages/Chat/SingleChatPage.MediaWord.cs` (`onMediaWordChanged`) · `Spixi/Utils/SpixiFlags.cs:1172`
(`MediaWordFlags.resendWord`) · `src/shells/chat.html` `setCaps` and `mediaAutoloadOn()` (unchanged; P134).

**DECISIONS:** #2317 (this batch) · #2286 (e) (the question's re-send option) · #2283–#2285 (P134) · #1312 / #1478.

## The change
```csharp
// SettingsPage.MediaWord.cs — the verb's one write of the copy (SettingsPage.xaml.cs:1132 calls it in place of the assignment)
private static void writeLoadPictures(bool value)
{
    bool? before = SAutoDownload.loadPicturesRead;
    SAutoDownload.loadPictures = value;
    string word = MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPicturesRead, MediaAutoFlags.AutoWord);
    if (word.Length > 0) foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged(word);
}
// MediaWordFlags.resendWord(resendOn, before, after, autoWordOn)
//   => resendOn && (before == null || before != after) ? MediaAutoFlags.capWord(autoWordOn, after == true) : "";
// SingleChatPage.MediaWord.cs — each page sends the ONE word it is given (it never reads the copy), only for a live page
// with a conversation of which a document ran onLoad
if (!isDisposed && friend != null && selfAvatarDoc && word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);   // in try / catch; the catch logs the TYPE only
```
- The copy is read before and BACK after the write with `SAutoDownload.loadPicturesRead` (null = the read failed). Fail
  closed: the word is On only when the read-back said On; an unknown read-back gives Off; an unknown read forces a send (a word
  a page already has changes nothing in its shell). Two known reads that agree (no change, or a failed write) tell no page.
- Nothing is sent when the switch is OFF or when there is no word (`MediaAutoFlags.AutoWord` OFF). With `Resend` OFF the
  verb's write is as before; the copy is still read two times around it (on a throwing store two log lines with the exception
  TYPE at most), and nothing is sent.
- One computation: the rule that csh `MediaWordTests` runs is the word the pages send.
- `selfAvatarDoc` is set in `SingleChatPage.onLoad` (`:1812`) in the same main-thread call that sends the document's own
  `setCaps` (`:2052`), and it is never reset: it means "a document of this page ran `onLoad`". A page none of whose
  documents ran `onLoad` gets nothing; after a reload the new document may hear the word before its own list, which then
  carries the copy as `onLoad` reads it (pin `a-chat` c5).
- The shell (unchanged, P134): a list of one word changes only the media gate (`setCaps` only adds caps); on → off closes the
  tiles of media not loaded yet and re-renders ONCE; off → on opens them (the page key still closes when it reads `'off'`); a word
  equal to the document's word rebuilds nothing.

## Where an open chat page meets a changed copy
The only writer of the copy that runs while chats exist is the Settings verb (`LaunchPage.xaml.cs:815` writes a fixed Off during
account creation: no account, no contact, no chat page then; it is not hooked). With the switch `SpixiFlags.S20G` ON (the
default) opening Account CLOSES the open conversation first (`HomePage.xaml.cs:3032`, `closeChatOverlays(true)`), so
`Utils.getChatPages()` holds no conversation when the verb runs; the re-send reaches a page only with S20G OFF (the older path:
the chat stays under Account) and on any later route that changes the copy with a chat open. The walk turns S20G OFF for its
re-send cards and back ON after.

**In the default configuration (S20G ON) this re-send reaches no page today**: it is ready for a route that changes the
copy with a chat open (S20G OFF, a later batch), not a live closing of the default app. An Off → On re-send does not replay the
offer previews C# skipped while Off (`SingleChatPage.xaml.cs:8316`, `:8324`, `:8463`); they come with the next load (the
limit of P134, now narrower). `SingleChatPage.onLoad` (`:2051`) still builds its own word from the getter that returns On on a
failed read (P134 route 4, inherited; that file gets no change here). A dev-only combination: with `mediasettings` OFF,
`mediaresend` ON and S20G OFF, the old Settings route (a removed key → a pick → `:1`) is now pushed at once to an open chat,
where the base kept that document closed until it was opened again.

## What a wrong word could do
- A forged `mediaAutoOn` re-send: the chat page's gate still applies the stricter of word and key (P134); an absent key loads —
  as P134's route "word On, key absent" (the behaviour before P134).
- A re-send that fails on one page: that page catches it and logs the exception TYPE; the other pages still get theirs.
- A media URL that already loaded in the conversation stays open after an Off (the shell's remembered set, inherited, P134).

## Log
`[FLAGS] mediaword settings=<0|1> resend=<0|1>` — once per process at the first read of either switch; fixed words and two bits
(shared with P135). `onMediaWordChanged failed: <exception type>` — fixed words and a type name. `SAutoDownload.loadPicturesRead
get failed: <exception type>` — the reader's line, shared with P135. No value of the page or the
account reaches a log line.
