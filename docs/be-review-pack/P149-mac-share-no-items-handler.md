# P149 · MAC: A COMPLETED SHARE DOES NOT END THE APP (batch macfix2, item 1)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a callback is not set any more; what is shared and with whom does not change) | the backup file, the log, the own address: the same items as before, named by C# | none | `MacShareFlags.NoItemsHandler` (`flagMacShareNoItems`, absent = ON; a stored 0 acts only in dev mode); OFF = the base statements | 3 min |

**Look here first:** `Spixi/Platforms/MacCatalyst/SFileOperations.cs` `shareAndWait()`, `shareText()`, `show()`; the Mac legs in
`DevPage.onSendLog` and in the `ixian:share` branch of `HomePage` and `SettingsPage`. Mac Catalyst only.

## What and why
The .NET binding types the returned items of `UIActivityViewController.completionWithItemsHandler` as `NSExtensionItem[]` and converts
them before the managed handler runs. macOS gives back the shared URL or text (LIKELY; the throwing line is read in dotnet/macios
`src/CoreFoundation/CFArray.cs`), the cast throws, nothing can catch it, and the app ends. MAUI's `Share.RequestAsync` sets the same
handler. So on the Mac no share menu gets a handler: `shareAndWait()` sets it only with the switch OFF; Send log goes through
`SFileOperations.share()` (Save File / Share File / Cancel, P121); Share address (Home, Account) through the new `shareText()`.
On the Mac the two shells show no Share address button (`onShare` is undefined in the desktop presentation, `home.html`, `settings.html`), so
`ixian:share` does not come today: those two C# branches are a guard, so that the verb is safe if it ever arrives.
The poll of `show()` (P121) already ends a step whose menu closed with no handler.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| Another file or text is shared | the file is C#'s own `spixi-log.txt`; the text is `getPrimaryAddress()`, the same expression as before; no value of the page is used | pin `macshare` a4 |
| The log leaves without dev mode | the dev-mode test stays the first statement, before the copy; the Mac leg comes after both | pins `macshare` a4, `devfence` b |
| Another platform changes | each leg stands in `#if MACCATALYST`; without it each site is the base text | pins `macshare` a2, a3 |
| The switch OFF is not the old path | the four sites are compared with the base statements | pin `macshare` a2 |

**The price:** the log line `[MACSAVE] choice=share r=…` says `done` also for a cancelled share. Nothing else reads that word:
`saveChoice()` only logs it, and `BackupPage` asks "Did you save the backup?" in each case.

Pins: `pins-macshare/a-share` (source text, limits first) · csh `MacShareFlagsTests`. ⚠ C# UNCOMPILED (Mac). Walk: C4-1 to C4-5.
