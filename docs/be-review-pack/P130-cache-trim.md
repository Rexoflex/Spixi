# P130 · CHAT INFO KEEPS NO PREVIEWS AFTER ITS PUSH; THE TRIM HOOK EMPTIES THE CACHES THAT REFILL (batch memlean, lever L2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a dropped entry costs one re-read or re-decode; nothing that is shown is dropped) | none | none | `MemoryFlags.CacheTrim` (`flagCacheTrim`, absent = ON; a stored 0 acts only in dev mode); OFF = the full list is kept, nothing is dropped (the base) | 4 min |

**Look here first:** `Spixi/Utils/SharedItems.cs` `remember` — with the switch ON the list kept for `resolve()` is a copy of
its items with `thumb = null` (`SharedItem.withoutThumb`, MemberwiseClone): the thumbnails were made for the ONE push the
caller already serialized, and no reader of the kept list reads `thumb`. Every platform. Then
`Spixi/Utils/SpixiContentPage.Life.cs` `cacheTrim` (Android, called by `BackgroundMemory.afterTrim` inside the TrimHook path
of `OnTrimMemory`): at BACKGROUND (40) and above (`CacheTrimRules.drops`) four drops, each in its own try.

## The caches
| Cache | Owner | Holds | Bound | Refills | Thread safety of the drop |
|---|---|---|---|---|---|
| `lastScan` | `SharedItems.cs:72` | chat info's item list per friend | none (per friend opened) | NOT on demand (the page's boot ask, a delete) | **not dropped, not capped**: `resolve()` answers the open pane's taps only from it. Its thumbnails go at `remember` (the cap) |
| `thumbCache` | `SharedItems.cs:177` | thumbnail data URIs by file version | 200 | `thumbOf` decodes again | `Clear` under `thumbLock`, the lock of every read and write |
| `localizedHtmlCache` | `SpixiContentPage.cs:6416` | the localized document per shell (Android) | 18 files | `generatePage` localizes again | `ConcurrentDictionary.TryRemove` over a snapshot of `Keys`; chat.html and index.html stay (`CacheTrimRules.keepShell`) |
| `chatThumbLru` | `SingleChatPage.xaml.cs:8137` | preview JPEG bytes | 128 | the store on disk, then a decode | `ChatMediaLru.clear()` takes its own lock |
| `mediaThumbOld` | `SingleChatPage.MediaOrigin.cs:25` | preview JPEG bytes (URL path without the store) | 64 | decode | `clear()`, its own lock |
| `chatThumbCache` + `chatThumbOrder` | `SingleChatPage.xaml.cs:7835-7836` | preview data URIs (PhotoThumbStore OFF) | 64 | decode | both under `chatThumbLock` |
| `imageUriCache` | `Utils.cs:137` | avatar / app-icon data URIs | 128 | one file read | `ConcurrentDictionary.Clear` |

A picture already shown is not in these caches' hands: the document holds it, and the URL path serves granted bytes from
`MediaGrants` (not touched).

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A tap in an open chat-info pane finds no item after a trim | `lastScan` is never dropped or capped | pin `b-cachetrim` b1 |
| A drop races a reader | each drop under the owner's lock or on a concurrent map | pin `b-cachetrim` b3 |
| A drop at every app switch | only at ≥ 40 | csh `cachetrim_below_background_drops_nothing` |
| Switch OFF changes something | `cacheTrim` returns 0 first; `remember` stores the list itself | pin `b-cachetrim` b-off, b2 |

Log: none in a store build. Dev build only: `[P1] cachetrim level=<n> drops=<n>`. ⚠ C# UNCOMPILED: `SharedItems.cs`,
`SpixiContentPage.Life.cs`, `SingleChatPage.Trim.cs`, `Utils.cs` (CI's Windows compile sees all but `cacheTrim`).
