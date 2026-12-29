# Review brief — clean4 (clean C# for the reviewer: comments of four shared files and the smaller pages)

Branch `work/clean4`, from `work/clean1` @ `c778ec6d`. For whom: the backend engineer, who reads our C# for the first time. He knows his own
old code; he does not know our batches, rounds, walks or decision numbers.
The batch changes WORDS only: comments and their place. Not one code token changes.

## 1 · The laws of the batch
1. No code token changes. Each commit holds the comments of one file, and `scripts/quality/token-equal.mjs` proves it (§ 2).
2. Inherited lines (the fork point is `0e85a4b8`) stay as they are; only our lines change.
3. A comment says what the code does, why it is so, and the ONE warning that stops the next person from a real fault. At most 6 lines.
   No batch, round, walk, date, name, star or decision number. A comment that repeats the code goes.
4. A comment never says which fault was behind a line (the repository is public).
5. A new comment is compared with the code of both sides: the C# under it and the JavaScript of the page (`src/`).

## 2 · The commits and their proof
Run from the repo root (it needs a .NET SDK): `node scripts/quality/token-equal.mjs --base <commit>~1 --head <commit>` → `RESULT EQUAL`.
The lexer of the runs below: Roslyn 5.0.0-2.26569.110.

| Commit | File | Tokens | Other files in the commit |
|---|---|---|---|
| `0e7685fd` | `Spixi/Utils/Utils.cs` | 2,837 equal | none |
| `591d7d9d` | `Spixi/Platforms/iOS/iOSWebViewHandler.cs` | 2,772 equal | none |
| `0bbb6eaa` | `Spixi/Platforms/Android/WebViewRenderer.cs` | 3,696 equal | `scripts/pins-coldstart1/a-lines.mjs` (one hash, § 3) |
| `50320358` | `Spixi/VoIP/VoIPManager.cs` | 3,571 equal | none |
| `789c2e1e` | `Spixi/Pages/Wallet/WalletSentPage.xaml.cs` | 1,491 equal | none |
| `3f3115af` | `Spixi/Pages/MiniApps/AppDetailsPage.xaml.cs` | 1,759 equal | none |
| `146d44bc` | `Spixi/Pages/MiniApps/AppNewPage.xaml.cs` | 1,293 equal | none |
| `f2fe1d6b` | `Spixi/Pages/MiniApps/MiniAppPage.xaml.cs` | 3,603 equal | `scripts/pins-fixb2/d-pay-confirm.mjs`, `scripts/pins-fixb3/a-miniapp-guard.mjs` (one hash each, § 3) |
| `0707d6fd` | `Spixi/Pages/Call/CallPage.xaml.cs` | 5,911 equal | none |
| `e26572a0` | `Spixi/Pages/Downloads/DownloadsPage.xaml.cs` | 1,216 equal | none |
| `cf2250b6` | `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` | 1,885 equal | none |
| `9555ebd5` | `Spixi/Pages/Settings/EncryptionPassword.xaml.cs` | 602 equal | none |
| `5879eced` | `Spixi/Pages/Scan/ScanPage.xaml.cs` | 706 equal | none |
| `bb873c13` | `Spixi/Pages/Dev/DevPage.xaml.cs` | 712 equal | none |

| `c71c4a0d` | (scripts only) | — | `scripts/pins-macscan/a-scan.mjs` (one hash, § 3; it belongs to `5879eced`) |
| `bbcf6505`, `73cf545f`, `2e11c3a7`, `20c15c58` | after round 1: `Utils.cs`, `iOSWebViewHandler.cs`, `VoIPManager.cs`, five pages | each `RESULT EQUAL` | the two hashes of `MiniAppPage` |
| `6e6d6f3e`, `bb99d5b9` | after round 2: `iOSWebViewHandler.cs` (one line as at the base), `CallPage`, `MiniAppPage` | each `RESULT EQUAL` | the two hashes of `MiniAppPage` |

`Spixi/Pages/Dev/DevPage.Dev.cs` has no history mark; it is not changed.
Numbers, base → head: app C# code lines 68,160 → 68,160 · switches 74 → 74 · comment lines of the 15 files 2,098 → 1,025 (of the app
−1,073) · lines of app C# changed against the fork +78,112 / −4,888 → about +77,040 / −4,887 (it does not grow).

## 3 · Pins that read comment text
- Four pins keep a SHA-256 of file text WITH its comments. Each hash has ONE new value on this branch, with a note at the hash (the two of
  `MiniAppPage` followed the mends of rounds 1 and 2 before the push); the rule of each pin is unchanged: `pins-coldstart1/a-lines`
  (`wvClient`, the class `SpixiWebViewClient`), `pins-fixb2/d-pay-confirm` (`APP_BASE_BYTES`), `pins-fixb3/a-miniapp-guard` (`BASE_FILE`),
  `pins-macscan/a-scan` (`BASE_PAGE`). Their breaks: `pins-macscan/breaks.mjs` 22 of 22 red; for the other three a changed code token in
  the class and in the page was red in each pin (run by hand, the files restored).
- `scripts/quality/gate-diff.mjs` reads a changed line that sets a WebView property as a new setting: the line
  `platformView.UIDelegate = _uiDelegate;` keeps its comment of the base. `gate-diff` over `c778ec6d..HEAD`: 0 items, OK.
- Words that a pin asks for stay: the tail `// ★ coldstart1 (#1680)` of each cold-start mark and the comment of the `OnPageStarted` block
  in `WebViewRenderer.cs` (`pins-coldstart1/a-lines` takes the marks out by that exact text); `// #265: the incoming overlay auto-clears`
  in `VoIPManager.cs` (a smoke pin finds the call by it); "The GATE still refuses the unknown case" in `iOSWebViewHandler.cs` (smoke, GATE 40).
- A comment block that stood away from its function is now at its function (`Utils.hidesParticipants`, `Utils.imageToDataUri`,
  `Utils.safeScanPayload`; `WalletSentPage.onLoad`).

## 4 · The question for a reader
One question: **which comment says something that the code does not do, and which warning was lost?**
A reader is read-only. He gets this brief and the tree; the text of before is `git show c778ec6d:<file>` (or `git diff c778ec6d -- <file>`).
For each new or changed comment: read the code under it, and the code that it names in another file or in the page's JavaScript under `src/`.
For each removed block: was there a warning that stops a real fault, and does a new comment still give it?
Grades: MAJOR = a comment says something that the code does not do, or a warning is lost whose loss leads the next person to a real fault ·
MINOR = not exact, or says less than is needed · NIT = wording. Each finding has `file:line`.

## 5 · Verdict
**Round 1** (two fresh read-only readers, the files split). Reader A (the four shared files): 2 MAJOR, 4 MINOR, 7 NIT. MAJOR, one root:
four new comments of `VoIPManager.cs` said that a call state goes "to every page" (the methods `broadcastCallBar` / `broadcastHideCallBar`
kept their names, and they reach only `CallPage`), and one named a page function that does not exist → the comments say what the code does.
Reader B (ten pages): 1 MAJOR, 10 MINOR, 5 NIT. MAJOR: the comment of `MiniAppPage.acceptsCallPushes` gave a reason that no longer exists
(a call broadcast), so the override read as dead code → it says what the `false` does (the call verbs are refused from that WebView) and
"do NOT remove". Every MINOR and NIT of both readers is mended in the commits after round 1; the MINOR ones: "(desktop)" at the overlay
walk of `Utils.getChatPage`; the limit of `openExternal` (only the parsed Uri is tested); `verbLabel` is the stricter of two rules and
must stay so; `isMiniAppHost` has a second reader (the bridge rule); eight places of `CallPage` (which platform, which thread, what the
page's script does at a push) and two of `WalletSentPage`.
**Round 2** (one fresh read-only reader, over the mends of round 1): 0 MAJOR, 2 MINOR, 2 NIT. MINOR: a mend named ONE caller of
`CallPage.showBar` on the main thread, and there are more → the comment names them; a mend took away the reason "a MAUI Border does not
clip a WebView2" → it is back, at the desktop branch of the card. Both NIT mended. Each finding of round 1 had its mend.
**Round 3, the last** (one fresh read-only reader, over the mends of round 2): **0 MAJOR, 0 MINOR, 2 NIT.** No code file changed after
this round: the 14 C# files are as the readers read them (SHA-256 below). The two NIT are recorded with the words of the mend, for the
next cleaning batch that has `CallPage`:
- `CallPage.xaml.cs`, the comment in `showBar` above the read of the contact: add "and a caller on a pool thread keeps the file read off
  the UI thread", and "imageToDataUri caches by path and last write time, so only a first read costs there".
- `CallPage.xaml.cs`, the comment above `Task.Run(() => SpixiContentPage.broadcastCallState())` in `setExpanded`: "showBar reads the avatar
  file before it dispatches: this call goes to the pool, never inline on the UI thread" (today it ends with "never on the UI thread",
  which is the rule for that line and not a fact about `showBar`).

**Verdict: CLEAN. 0 MAJOR in rounds 2 and 3; every MINOR is mended; 2 NIT of the last round are recorded.** No reader found a lost warning
after round 1.

| File, as the readers read it | SHA-256 |
|---|---|
| `Spixi/Utils/Utils.cs` | `0d0d90bc1bf9edcf8b79ebde902d18a637b13fcfbee070d4bcf88a20204295a3` |
| `Spixi/Platforms/iOS/iOSWebViewHandler.cs` | `a7c08f4f21d59a30025af32ec1b43d10bd355c007351103efd3a0c507fd52e0d` |
| `Spixi/Platforms/Android/WebViewRenderer.cs` | `27039b8ff13b2f0e40004a306e3abb39c047e0530d3fa11fee69c076bc929836` |
| `Spixi/VoIP/VoIPManager.cs` | `170e3cadf3c08410de43a4973199f49d2a0171c08cf88b48345d2d61409350fb` |
| `Spixi/Pages/Wallet/WalletSentPage.xaml.cs` | `007ab0e0a55e1662b02d7865089910c8d82a09908000bdd8da89d4f24835d177` |
| `Spixi/Pages/MiniApps/AppDetailsPage.xaml.cs` | `27970bcc5fef83fa21d213a399d78827823e56f59056ae3aa420bfa809ca2b04` |
| `Spixi/Pages/MiniApps/AppNewPage.xaml.cs` | `764ea7a92b9305d8057ec476980152ba80273a4ad92d334c734fb533487d1c11` |
| `Spixi/Pages/MiniApps/MiniAppPage.xaml.cs` | `347c0ad479bd3620bc476c405ddc35beda8e2557adc1e456edfd04a4dc3dc43f` |
| `Spixi/Pages/Call/CallPage.xaml.cs` | `52ccb2db78784a6ab7e0fabfa329b1495fea21472320a8420d877ce36a9c6b1b` |
| `Spixi/Pages/Downloads/DownloadsPage.xaml.cs` | `5989b2cdbe10dcf8259d67bc54b922cff3d82134b592b72ee0acaad45280694d` |
| `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` | `99203afe6df7076bff0acfa9195e4da58334fbdf95cba0f31d628f561ab6a49f` |
| `Spixi/Pages/Settings/EncryptionPassword.xaml.cs` | `2c8dbac4737cca15402fec9ec9ff1875c871eef1ff5e2629077811cad2854743` |
| `Spixi/Pages/Scan/ScanPage.xaml.cs` | `fcdabe5a57437a32d3b41236d95cb02e47bbc66894a4c685393429c5042f2a0e` |
| `Spixi/Pages/Dev/DevPage.xaml.cs` | `4acf09b6e7615ed86ac81bff80dc60b099555e3f3d194bab4bcb8615a16c1317` |

Sub-agent tokens: 800,377 (round 1: 239,518 and 265,926; round 2: 178,504; round 3: 116,429). The target was 900,000.
