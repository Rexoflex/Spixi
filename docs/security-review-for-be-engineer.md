# 🔒 Security review — FOR THE BE ENGINEER

> ★ 2026-10-11 (#1320): **for the BE review, read `docs/be-review-pack/README.md` first.** It condenses this doc into one-page packets, each line checked at 387ca78b. Where this doc and a packet disagree, the packet is current.

> **What this is / reminder:** the security handoff **Damir plans to show the BE engineer.**
> If Damir mentions this review, "the risks", "showing the BE engineer", the wallet wall-off,
> or the C# security check in ANY session → point him to THIS file and remind him it is the doc
> to walk the BE engineer through.
> Prepared 2026-07-09 (Opus). Keep current as C# lands. Pairs with SECURITY.md (§1 = the paramount isolation invariant).

## TL;DR
- The C# shipped so far does **NOT** weaken the wallet wall-off. Nothing shipped touches signing, keys, balances, or the payment broadcast path — it is all metadata pushes + non-money verbs.
- The isolation invariant (SECURITY.md §1) is what **contains a compromised chat**: chat is its own WebView, so a chat exploit cannot emit the destructive HomePage verbs.
- Biggest PLANNED landmine: **W5 `signSend`** — keep a native confirm before signing. Plus several pre-existing wallet/password bugs worth prioritising.
- **Standing rule (also in CLAUDE.md): any C# we write avoids the risky parts (§3 below).** If a task needs them → STOP, do not code it, log it here.
- ~~**⚠ OPEN MAJOR (#234, pre-existing lock bypass): the resume/privacy lock shows a "Cancel" that unlocks the app WITHOUT the password.**~~ ✅ **CLOSED 2026-08-20 (DECISIONS #458)** — a `'locked'` mode with NEITHER exit, selected by a `setAppLock` push, on both App-owned locks; `lock-shell.js` renders Cancel only in confirm mode (turning the lock OFF, where a cancel changes nothing — #499). §1a is kept as history. ⚠ This line read OPEN until 2026-09-17 (#660 class).

## 1. Shipped C# (BE-cutover #208–#219) — verdict: safe for the wall
No shipped change touches signing, keys, balances or broadcast. All of it is outbound metadata (group/bot kind, mention flag, reaction excerpt, call args, own-reaction keys, self-nick, version/address/language) or non-money verbs (uninstall, accept/decline request). Verified in source:

- **A1 uninstall** (`ixian:uninstall:<id>` → `MiniAppManager.remove`): SAFE. `remove()` returns early unless `appList.ContainsKey(app_id)`, then deletes the STORED `app.id` path — a hostile `../../` id fails the check and never deletes. (MiniAppManager.cs:334-346.)
- **X1 `imageToDataUri`**: SAFE in practice — every call site passes a C#-derived path (validated Address avatar, stored app icon, or user-picked file); no WebView string reaches it. It *would* be an arbitrary-file-read primitive if one ever did → add a code comment; never pass WebView input to it. Minor: it base64s whole files into the bridge payload (fine for avatars; do not point it at large files).
- **C7(b) remote app icon**: the IP-leak-on-invite-receipt is correctly gated behind the media-autoload pref. Good.
- **CH2 accept/decline → `removeFriend`** and **A1 uninstall**: destructive but non-money, on the HomePage WebView. Consistent with the EXISTING bridge trust model (legacy already has `ixian:remove`/`deleteh`). They are safe *because* of §1: a compromised chat WebView cannot reach these verbs (different WebView/bridge).
- Robustness nit (not a wall issue): `onAcceptRequest`/`onDeclineRequest` call `new Address(str)` before the null-guard — malformed input could throw in the handler. Try/catch it.
- **N1/N3 round 3 — OVERLAY NAVIGATION (#225): SAFE for the wall (Opus reviewer PASS).** Redesigned screens are no longer pushed; each loads hidden in HomePage's native Grid and is shown in place, closed = removed + Disposed. Each overlay keeps its OWN WebView / JS context / bridge — N isolated WebViews in one native grid = the sanctioned #221 model, NOT the rejected #220 single-host-WebView; no chat↔pane JS bridge exists; cross-surface coordination stays C#-only. Wallet money flows, scan, lock (modal) and mini-apps remain NATIVE pushed pages on the root NavigationPage (same §3 signing entry points). Review asks for BE: (a) the overlay stack lifecycle (SpixiContentPage.cs — closeOverlay/setOverlayHost/abandon paths all Dispose the WebView), (b) `hostNav` routing of native pushes from overlay pages, (c) parity of `Utils.getChatPage` overlay scan with the old stack scan (message routing).
- **LOCK modal load-then-present (#229): SAFE for the wall — one trade-off needs sign-off.** `pushModalLoaded` stages the LOCK page's WebView hidden (same containment as #222 — own WebView/bridge, Disposed on every abandonment path), presents via `PushModalAsync` on the root nav. Auth logic, unlock events and the encpass path are UNTOUCHED — the change is presentation timing + input gating. Hard guarantees: the lock can never be dropped (any staging obstacle → immediate plain modal push = old behaviour) and never fails open (a failed present clears the app's active-lock latch → next resume re-locks; `App.onLockPresentFailed`). During staging the abandoned screen stays VISIBLE up to ~1.3s but is input-FROZEN (`hostGrid.InputTransparent`; #46 reviewer MAJOR-1). Biometrics fire only once the lock is actually on screen. **Bonus fix: resume-lock used `ts.Seconds > 5` (the 0–59 component) — 63s in background = NO lock; now `TotalSeconds` (real pre-existing lock-bypass, worth BE eyes).** Review asks: (a) the ≤1.3s visible-but-frozen staging window vs your lock threat model, (b) LockPage OnAppearing/onload auth gating.
- **N1/N3 load-then-move preload (#222): SAFE for the wall — flag the lifecycle.** `SpixiContentPage.pushPageLoaded` stages the incoming page's WebView invisibly (Opacity 0, InputTransparent) inside the CURRENT page's native layout until the shell signals `ixian:onload`, then presents it. The staged page keeps its OWN WebView, JS context and bridge handlers — nothing is merged into the host's WebView and NO JS bridge is shared (§1 intact; same native-tree containment as the shipped desktop rightContent pattern). While staged, a conversation WebView (untrusted content) is briefly alive off-screen — bounded by a 4s timeout; every abandonment path (timeout-present, cancel, host popped) either presents it or `Dispose()`s it (handler disconnected), so it is never left running in the background. Review ask: confirm the teardown paths cover platform edge cases (WinUI/Android).

## 1a. ✅ CLOSED (#458, 2026-08-20) — resume/privacy-lock bypass via Cancel (#234, Opus #233, PRE-EXISTING)

> **State today:** the app-owned locks present in a `'locked'` mode that offers no exit; Cancel exists only on the confirm-it's-you screen that turns the lock OFF, where `e.Value` is read and a cancel leaves the lock ON (#499). The section below is the finding as filed, kept for the history of the fix.

Surfaced during the #230 in-place-lock review; **not introduced by #227–#231** (lives in the lock wiring, ~#159). **The privacy lock that appears on app resume can be dismissed WITHOUT the password by tapping its "Cancel" button — the app unlocks.** This defeats the App-lock feature. Chain, all in the real tree:

1. Resume lock = `new LockPage(true)` (`App.xaml.cs:251`) → `justConfirm` = **confirm mode**.
2. `lock-shell.js lockSync` renders a **Cancel** button in confirm mode (`cancel.hidden = !confirm`, :123).
3. `lock-page.js onCancel()` → `br.send('ixian:change')` (:55).
4. `LockPage.onNavigating` for `ixian:change` under `justConfirm` fires `authSucceeded(this, false)` + closes the lock (`closeModalOverlay`/PopModal, :111-124).
5. The resume lock's `authSucceeded` handler is `App.onUnlock`, which **ignores the bool** and unconditionally sets `isLockScreenActive = false` (`App.xaml.cs:218-222`) → app is unlocked.

**Blast radius is limited to the resume lock.** The SettingsPage confirm-locks (delete wallet/account, lock-off) all check `e.Value`/`succeeded` and bail on false (`onDeleteWallet:299`, `onDeleteAccount:345`, `HandleAuthSucceeded:287`) — Cancel there safely aborts. The BOOT lock is `new LockPage()` (unlock mode, no Cancel, only a "Use another wallet"→LaunchPage hatch) = correctly un-dismissable. Only the resume lock's `true` opens the escape.

**Why not fixed in review:** `justConfirm` couples two axes — close-in-place-vs-rebuild-Home on success (resume wants close) and show-a-Cancel-escape (resume must NOT). Guarding `App.onUnlock` on the bool alone is insufficient (Cancel still CLOSES the lock → visible content with the latch stuck "locked"). The correct fix (a resume-lock mode that closes-in-place but has NO Cancel escape, or making `App.onUnlock` only release on `true` AND suppressing the Cancel path for resume) is a design/BE call. **✅ USER-CONFIRMED ON-DEVICE (Damir 2026-07-10):** "when the app prompts lock + password you can bypass on Cancel; reopening the app the lock has no Cancel" — resume/confirm lock Cancel bypasses (confirmed); boot lock is safe (no Cancel). Fail-closed target: a resume lock must require auth to dismiss, on every path.

### ⚠ MAJOR #2 — in-place lock over a NON-HomePage host was back-dismissable (Opus re-audit #235; **FIXED in review**, keep for context)

A distinct lock bypass, found by the break-my-verdict re-audit: `App.OnResume` stages the resume lock on `CurrentPage` (`App.xaml.cs:257`), which can be a pushed LEGACY page (Wallet Send / Scan / Backup / mini-app / …). `presentPreload.canShowInPlace` allowed the in-place opacity-flip whenever the host was top-of-stack, so the lock rendered inside the legacy page's Grid — but only `HomePage.OnBackButtonPressed` swallows back while `hasModalOverlay()`; every legacy page pops itself unconditionally (WalletSendPage:333, ScanPage:93, BackupPage:145, MiniAppPage:585, +~15 more). Hardware/gesture back → the host page pops → the lock stage is torn down → content exposed without auth, plus fail-open aftermath (stale `modalOverlayOp` freezes HomePage back forever; `isLockScreenActive` stuck → future resumes skip locking; leaked lock WebView). **FIX LANDED:** `canShowInPlace` now also requires `op.host == overlayHost` (`SpixiContentPage.cs`) — in-place only over the back-guarded HomePage; legacy-page hosts fall through to a real `PushModalAsync` (ModalStack sits above the page tree; the LockPage's own `OnBackButtonPressed` swallows back = un-poppable). BE ask: sanity-check the fix + confirm no legacy page needs the base-class back guard as belt-and-suspenders.

### ⚠ MINOR — resume-lock STAGING input-freeze targets the wrong grid for a non-Grid legacy host (Opus re-audit #246; pre-existing, low-reachability)

Surfaced during the DESKTOP PASS 2 lock scrutiny; **NOT introduced by #240–#245** (App.OnResume + `pushModalLoaded` both predate it). Distinct from MAJOR #2 (which was fixed): the *presentation* is safe — `canShowInPlace` requires `op.host == overlayHost` AND `NavigationStack.Last == op.host`, so a resume lock over a pushed legacy page always falls through to a real `PushModalAsync` (un-poppable). The narrow gap is the ≤1.2s **staging** window BEFORE present: `pushModalLoaded` freezes `hostGrid.InputTransparent` (`SpixiContentPage.cs:777-778`), but when the calling legacy page's `Content` is **not a Grid** the staging falls back to the overlay-host (HomePage) grid (`:723-732`) and freezes THAT — while the visible, on-top legacy page stays input-live for the staging window. Impact: input-only (no content exposure — the lock covers the page on present); reachable only for a legacy page with non-Grid `Content`, backgrounded then resumed (rare — most legacy pages have Grid content and freeze correctly). Fix (C#, your call): in the non-Grid fallback, also freeze the *actual visible* page's input during staging (or freeze both). Security-flagged → gated on your review (#232); low severity, no rush.

### ⚠ MAJOR #5 — the call RING could cover the LOCK, and a call event could POP the lock (Opus #46 loop over #270; DECISIONS #272; **FIXED in review** — please sanity-check)

Introduced by the Q4 native call surface (#270) and caught before it shipped. `CallPage` presents in place inside HomePage's Grid (ZIndex 100, under the lock's 200) — but when a **legacy page is pushed above the host** it falls back to a real `PushModalAsync`, and MAUI's **ModalStack sits above the entire page tree, i.e. above the lock stage**. Three consequences, none exotic: **(a)** a call arriving while the app was locked painted the **caller's nickname + avatar** and offered **Accept/Decline over the lock** (pre-#270 the DOM ring rendered *under* the lock — this was a new exposure); **(b)** `LockPage.performUnlock`'s `PopModalAsync()` pops the **top** modal → a successful unlock popped the **ring**, leaving the lock up; **(c)** worst: with a lock pushed *above* a modal ring (legacy page on top → background >5s → resume; `App.OnResume`'s `CurrentPage` check cannot see a modal), the call's own teardown — `CallPage.hideSurface` → `PopModalAsync` (**pop-the-top**) — **popped the LOCK** on the next remote hang-up or the 45s ring timeout, and `App.isLockScreenActive` stays latched ⇒ **no lock for the rest of the session**.

**FIX LANDED (FE-side C#, presentation only — no auth logic touched):** the lock and the call surface are now **mutually exclusive and the lock wins** — `CallPage.lockUp()` (in-place · pushed-modal · boot/root · **staging**, via the new derived `SpixiContentPage.isLockStaging()`) makes `ensureSurface` refuse to present, and `App.OnResume` tears any existing call surface down **before** staging the resume lock, so nothing can ever be modal-above a lock. `hideSurface` additionally pops **only** when the call page is the top of the modal stack (fail-closed, with a `Logging.error` tripwire). The call keeps running and **ringing audibly** while locked; the ring/bar re-presents within one UI tick of the unlock.

**BE asks:** (1) sanity-check the fix; (2) **product call** — is "rings audibly, no ring UI, appears on unlock" the behaviour you want, or should an incoming call be answerable from the lock screen (that needs a deliberate, native design, not a fallback side-effect)? (3) **Class-wide, logged not fixed:** `PopModalAsync` is *pop-the-top* at **every** call site in the tree (`LockPage:122/171`, `HomePage:1299`, `OnboardPage`, `DevPage`, `ContributorsPage`) — safe only because nothing stacks modals today. Any future second modal re-opens this whole class → a `popModal(page)` helper that refuses when the page is not top. (4) Related: `SpixiContentPage.OnDisappearing → Dispose()` is guarded only by `NavigationStack.Contains(this)`, **not** `ModalStack` — a modal covered by another modal has its WebView torn down. Unreachable today; not widened because MAUI's Disappearing-vs-pop ordering can't be verified from the tree (#215) and a wrong guard would leak every popped modal's WebView.

### ✅ MAJOR #3 — chat link-open confirm modal is spoofable — **FIXED 2026-09-06 (the handover-sweep batch); please sanity-check** (Opus re-audit #235; be-cutover **C15**)

**What landed, in three parts.** All three are in `SingleChatPage.onNavigating`, in the `ixian:openLink:` branch.

**(a) The `WebUtility.HtmlDecode` call is DELETED.** Nothing in the branch decodes a second time.

⚠ **THE FIRST WRITE-UP OF THIS ROW CLAIMED BYTE-IDENTITY, AND THAT WAS FALSE** (found by the #46 loop over this batch, loop A MAJOR-1). `onNavigating` runs `HttpUtility.UrlDecode(e.Url)` on its FIRST line, and that decode is deliberately kept. So the transport pair is NOT symmetric. A peer-authored `%XX` still arrives at the branch in a form the modal never displayed. The literal form `https://paypal.com@evil.example/login` was also a working spoof, and removing the second decode never touched it.

**(b) A FAIL-CLOSED scheme allow-list replaced `link.Contains("://")`.** Only `Uri.UriSchemeHttp` and `Uri.UriSchemeHttps` reach `Browser.Default.OpenAsync`. The SAME `Uri` object is tested and opened, so no re-parse can disagree with the parse that passed. `Utils.IsAllowedURL` is deliberately NOT used. It is a subresource gate, and it returns true for every non-http scheme.

**(c) `Uri.UserInfo` is REFUSED.** This is the guard that actually closes the spoof. The property enforced is: **the destination HOST is the host the user read.** Exactly one construct in an authority can put a real host after readable text, and that construct is userinfo. Every other escape ends the host earlier, which is the safe direction: `paypal.com%2Fx.evil.example` parses to host `paypal.com`. The refusal covers the percent-encoded and the literal form together. The path and the query may still differ from the approved text by one decode; that residual is accepted, because a percent-escape there is ordinary and cannot move the destination.

⚠ **A behaviour change to record:** a genuine credentials-in-URL link (`https://user:pw@host/`) no longer opens.

The refusal logs the scheme only, never the peer-authored string.

⚠ **The confirm is a SHELL surface, so C# cannot re-display the string.** If a native confirm is ever added, it must show that one variable and nothing derived from it.

⚠ **A SECOND host of the same sink exists** on `SettingsPage.onNavigating` (be-cutover **S13**, added for the About / How-to links). It received all three identical guards in the same batch. Its four reachable inputs are compile-time constants in `src/components/settings-app.js`, so no peer text reaches it today — the defect there was that the sink trusted its caller.

*(The original finding, for the record.)* 
`SingleChatPage.xaml.cs:344` runs `WebUtility.HtmlDecode` on the link **after** the FE confirm modal already showed the pre-decode URL, then `Browser.OpenAsync`. `https://paypal.com&commat;evil.example.com/login` displays paypal-leading but opens host `evil.example.com`. Defeats the #231c "the modal shows the true target" mitigation. Fix (C#): don't HtmlDecode a URL for OpenAsync (or decode before showing) + add an http/https scheme allowlist at the sink. Details: be-cutover C15.

### ⚙ MAJOR #4 — the shells' localStorage may be readable by third-party MINI-APP code — **iOS PARTITIONED 2026-09-06; Windows and MacCatalyst are NOT** (Opus #46 loop over #253; DECISIONS #254; PRE-EXISTING)

**State at 2026-09-06, after the handover sweep.**

* **Android — CONTAINED, and it was contained before this batch.** `WebViewRenderer` sets `DomStorageEnabled = false` for the WebView marked `ClassId="miniapp"`, so a mini-app document has no `localStorage` at all. The premise cannot fire there.
* **iOS — FIXED in this batch.** The mini-app WebView is given `WKWebsiteDataStore.NonPersistentDataStore` at configuration time (`iOSWebViewHandler`, `CreatePlatformView`), so it no longer shares the default data store with the shells. ⚠ The configuration object had to be set BEFORE construction — `platformView.Configuration` returns a COPY, and an assignment after the fact is silently lost. Please sanity-check that leg.
* **Windows and MacCatalyst — NOT partitioned, and the premise is UNTESTED there.** Nothing in the tree constructs a `CoreWebView2Environment`, a `UserDataFolder`, a WebView2 `ProfileName` or a `WKProcessPool`. ⚠ One in-repo fact moves the odds toward "shared": mini-apps install to `<spixiUserFolder>/html/Apps/<id>/…`, **inside the same `html/` tree** that holds the shells' `ll_*.html`, one directory apart.
* **The one test that settles it,** and it is cheap: open any mini-app and, in the WebView2 dev tools on **that** WebView, evaluate `localStorage.length` and `localStorage.getItem('spixi.pins')`. Non-zero or non-null means this MAJOR is live off Android and iOS.
* **`spixi.draft.*`** — the gate's own "ours, fix regardless" row — is still the user's own unsent plaintext in that partition. iOS is now safe by construction. Windows is not.

**State (Session Safety, 2026-10-16; check S-7):** Android contained · iOS partitioned · **MacCatalyst partitioned by the same handler** (`iOSWebViewHandler` is registered for `IOS || MACCATALYST` since #1245 A-14; device check owed) · **Windows still OPEN = C-12, parked** (a separate WebView2 environment / profile for the mini app = size M; Damir, Safety Dials q4 = A). O-02 (P37) now drops DevTools, host objects, permissions, new windows and downloads for the Windows mini-app WebView, but it does NOT partition its storage.

*(The original finding, unchanged, below.)*


**The finding.** The redesigned shells are loaded from a bare local path — `SPlatformUtils.getHtmlBaseUrl()` returns `Config.spixiUserFolder + "/html/"` on Windows/iOS/Mac/Android (`Platforms/*/SPlatformUtils.cs:30-40`) → the WebView resolves it as a **`file://`** document. **Mini-apps** — third-party, publisher-supplied HTML/JS — are loaded as `"file://" + app_entry_point` (`Pages/MiniApps/MiniAppPage.xaml.cs:58`). In **Chromium-based WebViews (WebView2, Android WebView) all `file://` documents share ONE localStorage partition**; WKWebView likewise shares the default `WKWebsiteDataStore` across WebViews in a process unless explicitly given its own. If that holds on our platforms, **mini-app code can read every `spixi.*` key the shells write** — a non-chat, untrusted surface reading chat-derived data (SECURITY.md §1 / ★ #221 class).

**What's in there today** (FE-side state the redesign persists, all same-origin localStorage — the #238 `spixi.landtab` precedent):

| Key | Contents | Class |
|---|---|---|
| `spixi.draft.<addr>` | the user's **own composed message plaintext** (CH7) | ⚠ own message text |
| `spixi.exdel.<addr>` | deleted-tail excerpt hint (Q12) | **text DROPPED — now `{del, t, kind}` only, DECISIONS #254** |
| `spixi.likes.*` / `spixi.mentions.seen.*` / `spixi.pins` / `spixi.app.declined.*` / `spixi.exdel.*` (keys) | contact **addresses** + interaction metadata | ⚠ metadata / address disclosure |
| `spixi.chat.pattern` / `.textscale` / `landtab` / theme | UI prefs | benign |
| `spixi.media.autoload` | the "Load pictures and GIFs" choice (`'on'` / `'off'`; absent = on) | ⚠ privacy gate: a mini-app in a shared partition could write `'on'`. Since the batch `mediagate` (P134, #2283), with its switch ON, the chat page also takes C#'s own copy as a cap word, once per document, and the stricter of the two wins: in a conversation opened after an Off, the key alone can no longer re-open it. A chat document already open when the user set Off keeps its earlier word, and there the key still decides until the conversation is opened again. Since the batch `mediagate2` (P135–P136, #2316–#2317), each behind its own switch: the Settings row shows C#'s copy (Off when C# cannot read it; sent again each time a parked Account page is shown again) and a pick sends that copy back, so the key can no longer fill C#'s copy except through the user's own flip; and C# sends the word again to open chat pages when its copy changes (with S20G ON no chat is open then). Open: the R4 case (key `'off'`, C#'s copy On: the row shows On) — P135 |

**What the FE did (zero-C#):** the Q12 hint was about to persist a capped line of **counterpart-authored** message text; the loop **dropped the field** rather than widen the exposure (#254). Text tails degrade to an empty excerpt. Reversible if you confirm isolation.

**BE ask (the actual fix — C#/platform, not FE):**
1. **Confirm or refute the shared partition**, per platform, on-device (#215 lesson — don't assume): can a mini-app page read `localStorage.getItem('spixi.pins')`? A 5-line test mini-app answers it.
2. If shared → **give the mini-app WebView its own storage partition** (WebView2: a distinct `UserDataFolder`/environment; iOS/Mac: `WKWebViewConfiguration.WebsiteDataStore = WKWebsiteDataStore.NonPersistent()` or a per-app store; Android: a separate WebView data dir / `WebStorage` scoping). That closes the whole family at once — including the pre-existing **drafts plaintext**.
3. Until then, treat `spixi.draft.*` as the open item: it predates this batch and persists own message text in the same store.

Nothing here signs, moves money, or crosses the chat wall in the FE — the Q12 handshake is same-origin localStorage only, and after #254 its payload carries **no chat content at all**.

**#334 addendum — the ANDROID leg went LIVE via #331 and is now CONTAINED.** #331 flipped `DomStorageEnabled = true` renderer-wide to heal the dead-storage walk symptoms (AND-9) — which also **armed this finding's premise on Android for the first time** (pre-#331, Android DOM storage was off app-wide = accidental containment; the mini-app WebView rides the same globally-registered renderer, `MauiProgram.cs:46-48`). Landed same-session (#334): the flip is now scoped — `DomStorageEnabled = (ClassId != "miniapp")` (`Platforms/Android/WebViewRenderer.cs`) with `ClassId="miniapp"` on the MiniAppPage WebView (`MiniAppPage.xaml`) — shells keep localStorage, mini-apps keep the SDK-bridge storage they always had (zero functional regression: the flag was false for them until yesterday). Ask (1)'s 5-line test mini-app remains the formal closure; asks (2)/(3) (WebView2/WKWebView partition split) unchanged.

### ✅ CLOSED #267 — Downloads `..`-traversal on `ixian:open/delete:<name>` (was: MINOR→escalated at #264 S8)

**The guard LANDED with the S16 downloads-sublevel work (quirks-final ②, DECISIONS
#267), sanctioned by the work order ("★ the C# `..`-traversal guard must land with
it"):** `TransferManager.resolveDownloadPath(file_name)` — ONE shared, fail-closed
resolver (rejects empty / `..` / any separator / rooted input, then re-checks the
canonical full path stays under the Downloads root; rejects log via `Logging.error`)
— now runs on **all four** verb sites: the shipped `DownloadsPage` `ixian:open:` /
`ixian:delete:` pair AND the new SettingsPage `ixian:openDownload:` /
`ixian:deleteDownload:` pair. **BE: review the resolver** (TransferManager.cs, next
to `downloadsPath`) rather than re-deriving it.

**Residual, same class, DIFFERENT entry point (still open):** `TransferManager.cs:542`
composes `Path.Combine(downloadsPath, transfer.fileName)` from a **REMOTE-PEER-supplied**
file name at receive time — a hostile peer's `..\` name is a write-time traversal.
Verify + sanitize at the transfer-accept boundary (be-cutover S16 residual).

### ✅ MAJOR #6 — mini-app WebView regressions from the iOS bring-up — **BOTH HALVES NOW FIXED; please sanity-check** (#282/#283; Opus #46 loop over #282+#283)

**(a) FIXED 2026-09-06 (the handover-sweep batch).** In `iOSWebViewHandler`, `SecureNavigationDelegate.DecidePolicy`, the external-link handoff is now gated three ways and FAILS CLOSED: the host must be PROVEN one of ours (`_owner.isTrustedHost()`, keyed on the SAME `ClassId="miniapp"` marker Android keys its privilege drops on), the navigation must be main-frame to main-frame (`navigationAction.TargetFrame?.MainFrame == true && navigationAction.SourceFrame?.MainFrame == true` — a subframe anchor tap, a subframe retargeting `_top`, and a null target frame all lose the handoff), and it must still be `WKNavigationType.LinkActivated`. An unidentifiable host is treated as untrusted. The `Cancel` below it is UNCHANGED for every case, so remote content still never loads in any WebView. No shipped shell has an http anchor at all, so this costs our own pages nothing.

⚠ **The classification ask in the last paragraph of this section STILL STANDS**: MiniAppPage's trust tier is now honoured by this one handler, by one marker, on two platforms. Windows and MacCatalyst read that marker NOWHERE (see the 2026-09-06 INHERITED section, row **D24 / D25**). Please rule on whether the marker is the contract, and if it is, honour it on all four platforms or delete the claim.

**State (Session Safety, 2026-10-16):** (a) + (b) closed (unchanged). The marker is now honoured on **all four** platforms: MacCatalyst through the shared iOS handler (#1245 A-14) and **Windows through O-02** (`WindowsWebViewHandler.dropMiniAppPrivileges`, flag `WinAppMarker`, P37). The Windows storage partition (C-12) is still OPEN, parked.

*(The original finding, for the record.)* 
Two regressions from the iOS bring-up batch reached the **mini-app** WebView — the one surface that runs third-party, publisher-supplied HTML/JS (`MiniAppPage.xaml.cs:57-60` loads `"file://" + app_entry_point`). Both come from GLOBAL wiring: `iOSWebViewHandler` is registered for `typeof(WebView)` (`MauiProgram.cs:51`), so everything it does applies to every WebView in the app, mini-apps included.

**(a) SECURITY — the iOS-10 external-link handoff gives mini-app content a one-tap, no-confirm Safari launch.** `SecureNavigationDelegate.DecidePolicy` (`iOSWebViewHandler.cs:29-51`) hands ANY http/https navigation with `NavigationType == LinkActivated` to `Browser.Default.OpenAsync` — silently. On the trusted shells this is the intended iOS-10 behaviour (and the redesigned chat flow shows an FE confirm modal before its `ixian:openLink` even fires). But on the mini-app WebView it means: publisher code renders a full-viewport anchor → the user's next tap opens ANY attacker URL in Safari — no confirm, instant IP disclosure to the link host plus a phishing ramp (the class MAJOR #3 is about, minus even the spoofable modal). Two gaps compound it: **(1)** there is no `TargetFrame`/`MainFrame` check — a link tap inside a mini-app iframe is still `LinkActivated`, so subframe content gets the same handoff (the code comment claims subframe loads stay blocked; that holds for subframe *loads*, not for link *taps* in subframes); **(2)** the handoff is keyed on navigation type alone, with no notion of which page hosts the WebView. Pre-#283, mini-app http/https was hard-`Cancel` with no handoff at all — this is a widened surface, not a parity fix. **Fix (C#, your review):** scope the handoff to trusted host shells — classify the hosting page (MiniAppPage → NO silent handoff; either keep hard-Cancel or route through a native confirm dialog showing the true host, honouring MAJOR #3's decode ordering) and add `navigationAction.TargetFrame?.MainFrame == true` to the gate for the shells that keep it. The content-rule allowlist (`iOSWebViewHandler.cs:95-120` — tenor/giphy/apps.spixi.io) is NOT a mitigation here: it gates in-WebView subresource loads, not the `Browser.OpenAsync` sink.

**(b) UX/robustness — mini-apps lost their safe-area inset. ✅ FIXED 2026-08-18 (#401) — please sanity-check.** `applyPlatformPageChrome` now classifies a page as needing native inset padding when `hasLegacyPageChrome(...) || !hasGeneratedContent`, and `hasGeneratedContent` is false exactly for `MiniAppPage` (it never calls `loadPage`). Applied on BOTH platform branches: iOS restores the pre-#282 padding, and the new Android full-bleed round (AND-7, which removes the root-view top padding for every other page) never introduces the twin defect there. The alternative — declaring inset-awareness part of the mini-app SDK contract — stays available as a product decision + SDK version gate. Original finding below, for the record. **(b) as reported:** `applyPlatformPageChrome` (`SpixiContentPage.cs:229-237`) now pads only the 8 filenames in `hasLegacyPageChrome` (`:197-213`); every other page gets `Padding = 0` on the premise that it is a redesigned, `viewport-fit=cover` + `env(safe-area-inset-*)`-aware shell. MiniAppPage never sets `loadedHtmlFileName` (it assigns `webView.Source` directly, bypassing the base-class loader), so it falls into the `else` → zero padding — but its content is third-party HTML that CANNOT be assumed inset-aware. Pre-#282 the blanket iOS padding covered it; post-#282 mini-app UIs render under the notch/home indicator. **Fix (C#):** classify MiniAppPage as legacy-chrome — either restore the native inset padding for it specifically (e.g. `hasLegacyPageChrome` keyed on the page type, not just the filename, or MiniAppPage overriding `applyPlatformPageChrome`) or declare inset-awareness part of the mini-app SDK contract (that is a product decision + SDK version gate, not a default).

Neither touches money or the chat wall directly; (a) is the actionable one — it hands an untrusted surface a user-gesture-cheap external-launch primitive that the trusted shells deliberately wrap in a confirm. Classification ask: confirm MiniAppPage's trust tier in the handler layer (it currently inherits every "trusted shell" behaviour the global handler ships, and will inherit the next one too).

### ⚠ MAJOR #7 — WKWebView delegates were GC-collectable: the http/https block could silently VANISH (found on-device 2026-08-07; DECISIONS #309; **FIXED in review** — please sanity-check)

`WKWebView.NavigationDelegate` and `.UIDelegate` are **weak** ObjC references, and `iOSWebViewHandler.ConnectHandler` assigned freshly constructed managed delegates without keeping a strong root — so the .NET GC could collect either at any time, and WebKit then silently reverts to its DEFAULT behavior. This was **observed on the iPhone**, not theorized: WebKit's own per-origin camera prompt ("Allow "Spixi" to use your camera?") appeared on every scan visit — a UI that is unreachable while `MediaCaptureUIDelegate` is alive (it auto-grants once AVFoundation is authorized). The camera symptom is the benign tell; the security half is `SecureNavigationDelegate`: **with it collected, the http/https `Cancel` + gated browser handoff disappear — a WKWebView with a nil navigation delegate ALLOWS navigations by default**, so remote http(s) content could load INSIDE any shell WebView (including chat — the #221 wall's own transport gate) until the page is rebuilt. Intermittent by GC timing, which is why every earlier F5 passed. **Fix landed (2 fields):** the handler now holds `_navigationDelegate`/`_uiDelegate` strong references for exactly the WebView's lifetime (released in `DisconnectHandler`). Your review asks: (1) sanity-check the retention pattern; (2) sweep the codebase for OTHER weak-delegate assignments without roots (`UIDelegate`/`NavigationDelegate`/`Delegate` setters on any ObjC-bridged object — the class is generic); (3) note the content-rule allowlist was ALSO downstream of this delegate's death only for the handoff path, not for loads (rules live in the configuration, unaffected by GC — no change needed there).

**#312 addendum (same day):** on-device probing refined the mechanism — beyond the GC hazard, **MAUI's post-connect property sync RE-ASSIGNS `UIDelegate`** (fork (a), confirmed: the delegate answers once re-asserted on the same WebView whose boot request prompted), so the strong roots alone were insufficient. Landed fix: `SecureNavigationDelegate.DecidePolicy` re-heals the UIDelegate on EVERY navigation (the main-frame file:// load precedes any page JS → deterministic), with a fixed-vocabulary log (a raw URL interpolated into an `EvaluateJavaScript` string would be a JS-injection vector — deliberately not done). The NAVIGATION delegate is empirically NOT clobbered (our DecidePolicy handles every nav — it is itself the probe's host), so the http/https block's runtime integrity holds; your sweep ask from the main paragraph stands.

*Running tally of global-handler behaviours the mini-app WebView inherits (grows until the trust-tier split lands):* the #283 link handoff (above) · the #293 `MediaCaptureUIDelegate` (mini-app content can trigger the OS camera/mic permission flow) · **the #301 F2 zoom pin** (`ScrollView.MinimumZoomScale = MaximumZoomScale = 1` — pinch-zoom disabled for third-party content that may rely on it; UX-only, no data exposure).

### ⚠ MAJOR #8 — ANDROID: mini-app WebView can XHR-read ARBITRARY app files, including `wallet.ixi` (#334 pre-audit; PRE-EXISTING; logged, NOT fixed)

The Android renderer sets `AllowFileAccess = true` + `AllowFileAccessFromFileURLs = true` for EVERY WebView (`Platforms/Android/WebViewRenderer.cs:370-371`; one compat renderer registered for `typeof(WebView)`, `MauiProgram.cs:46-48`), and the mini-app document is itself `file://` (`MiniAppPage.xaml.cs:57-58`). The resource gate passes every non-http(s) URL: `Utils.IsAllowedURL` (`Utils.cs:217-234`) returns true for anything not starting with http, so `ShouldInterceptRequest` (`WebViewRenderer.cs:76-85`) waves `file:///…/Spixi/wallet.ixi` (`Config.cs:20-22`) — and the account/chat-history files — straight through to publisher JS via fetch/XHR. **Strictly worse than MAJOR #4** (files, not localStorage keys) and Android-specific in this severity (iOS gates through a different mechanism). **Fix (C#, your review + on-device verify per #215):** gate `AllowFileAccessFromFileURLs` OFF for the `miniapp`-tagged WebView — but FIRST verify with a real mini-app that its own asset loading survives (relative same-directory loads may ride `AllowFileAccess` alone) — and/or extend `ShouldInterceptRequest` to reject `file://` targets outside `html/Apps/<id>/` for mini-app WebViews. Deliberately NOT landed this session: needs the real-mini-app verification you can run at the walkthrough.

**State (Session Safety, 2026-10-16): still OPEN.** Ours to fix since #1313; it rides the https-origin lever (P17 #6). Session Safety S-1 (P33) closes the SDK storage path (H-6) only — it does **not** close this one: the mini-app WebView still has `AllowFileAccessFromFileURLs` on Android.

### ⚠ MAJOR #9 — ANDROID: `OnPermissionRequest` auto-grants mic/camera to EVERY WebView, mini-apps included (#334 pre-audit; PRE-EXISTING; logged, NOT fixed)

`SpixiWebChromeClient.OnPermissionRequest` (`Platforms/Android/WebViewRenderer.cs:52-56`) calls `request.Grant(request.GetResources())` unconditionally, for every WebView on the shared renderer. Once the app holds RECORD_AUDIO/CAMERA (after the first call/scan), third-party mini-app JS calling `getUserMedia` gets the mic/camera **silently** — no prompt beyond the OS indicator dot. This is the Android twin of the MAJOR #6 trust-tier ask (and of the #293 `MediaCaptureUIDelegate` tally row). **Fix (C#, your review):** scope the auto-grant to trusted shells (scan is the only legitimate consumer today); deny — or route through a native prompt — for `miniapp`-tagged WebViews.

**State (Session Safety, 2026-10-16):** fixed on Android by #1322 (VIDEO only, only the `ClassId="scan"` WebView; P07) — unchanged. The Windows twin is new: O-02 (P37) denies every WebView2 `PermissionRequested` for the mini app.

### ⚠ TRUST-SIGNAL — presence "online" stays green ~2 min after a peer quits (F4, iPhone F5 2026-08-04; DECISIONS #300/#301; BE/Ixian-Core — logged, deliberately NOT patched in the shell)

> **Update 2026-10-01 (session 1, DECISIONS #1103/#1104):** the app now shows "online" only while the contact's newest
> sighting (presence keepalive or a message's creation time) is ≤ 150 s old (`Utils/PresenceDisplay.cs` — DISPLAY only;
> `friend.online`, which routes messages, is untouched), and "last seen recently / today / …" otherwise. Worst case after a
> peer quits: ~150 s instead of the 300 s expiry + cleanup. The exact fix is still yours: an explicit "going offline"
> announce on a clean close / background — `be-cutover-brief.md` row PRESENCE-OFFLINE (v1.1, DoD I-16).

A green presence dot is a **trust signal**: users message someone the app asserts is
online and read silence as intent. Damir's device F5: the most-recently-online contact
keeps showing **online for ~2 minutes after that person closed Spixi**; an app restart
clears it. The FE render is correct — it faithfully shows what C# pushes (verified at
batch-A A4). The staleness is upstream: `Node.cs:418-455` reports online while a
`PresenceList` entry exists and `friend.relayNode != null`, and it only goes false when
the PL entry **expires** — nothing signals a clean quit. `StreamProcessor.cs:217-222`
additionally force-sets online on any inbound stream message. So "online" really means
*"announced in the presence list and not yet expired"* — and the restart-clears-it
symptom fits exactly (a fresh process rebuilds the PL from the network instead of
carrying the stale entry).

**Why the shell must not "fix" this:** there is no honest signal to render differently —
any FE-side timeout would be a second guess layered on a stale claim. Two BE-side ways
out (either or both): **(1)** shorten presence expiry / send an explicit offline announce
on clean shutdown (Ixian-Core); **(2)** soften the claim — a "last seen …" treatment
instead of a binary dot, which becomes an FE job **once the bridge carries a timestamp**
(it currently pushes only the boolean). Files with the chat-transport work order
(`docs/chat-transport-spec.md`) — same engagement, same owner.

### ℹ #315 — Account overlay now PARKS (warm WebView) instead of disposing on close (2026-08-07 №2; presentation-lifecycle only)
The narrow-mode SettingsPage keeps ONE hidden-but-alive WebView between opens
(iOS-46 route (a): instant re-present). **No new attack surface**: the page keeps its
own isolated WebView/JS context (§1/#221 unchanged), no data crosses anywhere it
didn't before, the bridge gained one C#→JS push (`onRepresented`, no arguments) and
zero JS→C# verbs. Reviewed properties worth your eyes: the re-present path REFUSES
while the privacy lock is shown in place (fail-closed, same #230 gate class as
pushPageLoaded), and a parked page is torn down on host recreation, on
`reloadAllPages` (theme/language), and under memory pressure (`Node.onLowMemory`).
Residual accepted: a jetsam-killed parked content process re-presents blank until one
of those teardowns fires (never a data exposure — the page shows nothing).

## 1b. ⚠ FOUND 2026-08-13 (#341 audit) — the change-password path, three items

Two of these were **fixed in #341**. The third is **logged and NOT patched** — it needs
its own test and its own decision.

**① FIXED — the wallet password change did not update the cached password, and the
result was a lockout plus an unrestorable backup.**
`Node.loadWallet` reads `Preferences["walletpass"]` at every cold start
(`Spixi/Meta/Node.cs:248-256`). `EncryptionPassword` re-encrypted the wallet and never
touched that preference. Therefore the next launch opened the wallet with the OLD
password, failed, and dropped the user on `LaunchRetryPage`. `BackupPage.xaml.cs:144`
encrypts the backup archive with the same preference, so a backup taken between the
change and the next restart needed one password for the archive and a different one for
the wallet inside it. Create, restore and retry all set the preference
(`LaunchCreatePage:197`, `LaunchRestorePage:139`, `LaunchRetryPage:64`); only the change
path did not. **This shipped.** Both routes now set it, and both first CONFIRM that the
new password opens the wallet — `writeWallet` is called as a statement everywhere in
this repo, so a failure reported by return value would otherwise move the cached
password while the wallet file stayed on the old one.
✅ **Answered by P168 (2026-12-26):** it does not. `writeWallet` sets the password in memory before it writes, and `isValidPassword` looks only at the
memory. The app now reads the bool and opens the file on the disk again. Still an ask to you: Core's write is not atomic (`WalletStorage.writeWallet_v5`
truncates first and leaves its file handle open after a failure). The older text:
🟡 **For BE:** confirm on device that `isValidPassword` reports false after a failed
`writeWallet`. The confirmation belt is cheap, not proven (rule #215). If `writeWallet`
returns a bool, please read it at every call site in this repo.

**② FIXED — an exception on a password path put both passwords into a shareable log.**
The change-password branch had no `try/catch`. A throw escaped `onNavigating`, so
`e.Cancel` was never set at the end of the chain, and `iOSWebViewHandler.cs:116` logs
`navigationAction.Request.Url.AbsoluteString` — the whole `ixian:changepass:` URL. That
file is `ixian.log`, which `DevPage` renders into a WebView and offers through the OS
share sheet. Both routes are now fenced, and neither catch logs the URL.
🟡 **For BE — the general rule this exposes:** ANY unhandled exception on ANY `ixian:`
navigation reaches that logger. Every verb that carries a secret must be fenced. Please
review the iOS handler: logging a full bridge URL on error is unsafe as a default.

**③ LOGGED, NOT PATCHED — deleting the wallet leaves the plaintext wallet password in
Preferences.** `SettingsPage.xaml.cs:633` removes the key `"waletpass"`. The key that is
written everywhere else is `"walletpass"`. The typo is harmless at
`LaunchCreatePage:192` and `LaunchRestorePage:135`, because both set the real key
immediately after. Here it is not harmless: `onDeleteWallet` is the path that is meant
to leave nothing behind, and the plaintext password survives it. One character fixes it,
but it changes what a delete removes, so it needs its own test. This belongs with the
punch-list item E1 ("Delete account must remove all data").

**Standing note on the password transport.** `ixian:changepass:<DELIM>old<DELIM>new`
carries plaintext password material in a navigation URL. #341 did not invent this and
did not widen it, but the pattern now has a second host page. The navigation is
cancelled by C#, so no history entry keeps the URL, and the shell scrubs its fields on
every leave path. A non-URL transport for secrets is still the correct long-term ask.

## 1c. ★ THE MONEY-PATH DELTA (#522–#529, 2026-08-23) — REVIEW THIS BEFORE RELEASE

**W5/W6/PA1 are BUILT. Per the #232/#523 gate, this delta must not ship to users before
your review.** One new file carries all of it: `Spixi/Utils/SPayments.cs` (~330 lines).
Page edits: HomePage + SingleChatPage dispatch four `StartsWith(…, Ordinal)` verbs into
it; SettingsPage adds the `paymentauth` preference.

The contract, in one paragraph: the WebView COMPOSES and emits
`ixian:signSend:<addr>:<amount>` (or `ixian:payRequest:<msgIdHex>`). `SPayments`
re-validates the address (`ExtendedAddress.Validate`), re-parses the amount
(`IxiNumber`), computes its own fee, re-checks the balance, then shows a NATIVE
`DisplayAlert` built ONLY from those values — recipient (nickname + FULL address),
amount, fee — then optionally the Plugin.Fingerprint auth (PA1, fail-closed on error,
WinUI-skipped like the app lock), and only then calls `Node.sendTransactionFrom` —
the SAME sign+broadcast site the legacy pages use. Every outcome answers with a push;
the shell never resolves a money action alone. Re-entry is latched app-wide.

What to check hardest:
1. `handleSignSend` / `handlePayRequest` — confirm-before-sign order (smoke-pinned +
   mutation-proven), the null guard after `sendTransactionFrom`, the settled-state
   re-check after the await in payRequest.
2. `handleFeeQuery` — read-only by design; confirm nothing in the estimate path can
   broadcast (it uses `Node.calculateTransactionFee`, the legacy estimator).
3. `onSendRequestFromChat` (SingleChatPage) — the peer-scope Ordinal compare + the
   approved/Normal/!bot guard. A request is a chat message; nothing signs.
4. The improvements over legacy you should keep: the legacy confirm never showed the
   destination (`wallet_send_2.html:133` unwritten); WalletContactRequestPage:148 has
   no null guard (NRE on failed broadcast) — the new path guards it, the legacy page is
   yours untouched until the §5 repoint.

## 2. Planned C# — risk ranking
| Item | Risk | Insist on |
|---|---|---|
| **W5** `ixian:signSend` | ~~HIGH~~ **BUILT (#523) — see §1c above.** The native-confirm contract it insisted on is exactly what shipped: re-validate + native OK/Cancel BEFORE signing, review-before-release. | §1c |
| **C3** inline Pay on a request card | ~~Medium~~ **BUILT (#523) as `ixian:payRequest`** — the inline Pay now IS a native-confirm path (SPayments), not a signed inline path. Old exe keeps `ixian:viewPayment`. | §1c |
| **C12** `attachData`/`attachClipboard` (WebView base64 → C# temp file → send) | Medium | C# names the temp file itself (never a WebView name → overwrite/traversal); cap payload size (DoS); validate MIME. New "WebView writes a file" ingress — no money, but new surface. |
| **CH3** delete + history/media wipe verbs | Medium | Auth-gate consistently (§9.1: `deleteh` is not LockPage-gated like account/wallet deletion). **Built (Session Safety, 2026-10-16): S-6, P36** — `ixian:deleteh` and `ixian:deleted` present `LockPage(true)` first and act on success only (the `deletea` shape; flag `HistoryLock`). |
| **S13** promote `openLink` to global | Low | Keep the URL validated; minor phishing vector from chat. |
| **🟡 `ixian:aboutLink:<id>`** (SettingsPage, S14 #1285) — NEW verb, REPLACES SettingsPage's `ixian:openLink:<url>` (deleted) | Low (a reduction) | The WebView sends a fixed id only (website · network · source · help); C# maps it to its own `Config` constant (`SettingsPage.aboutLinkUrl`) and opens it through `Utils.openExternal`; unknown id → fixed-word warn + ignore. Android / Windows: the Account document has no other way to choose a URL. iOS: the pre-existing anchor hand-off stays (`Spixi/Platforms/iOS/iOSWebViewHandler.cs:112-167` — a main-frame `LinkActivated` http(s) navigation from a trusted host goes to `Utils.openExternal`; a script-clicked anchor may count). Approve the verb; nothing else to insist on. |
| **`ixian:landtab:<id>[:<nick>]`** (SettingsPage, S14 #1284) — the S11 verb, grammar WIDENED | Low | ONE navigation now does land (`HomePage.landOnTab`, fixed id set) + the hand-off exit (the `ixian:handoff` cleanup) + optional nick save (the `ixian:apply:` path, `saveSettingsCore`). id = text before the first `:`; the nick (may hold `:`) is never logged. An unknown id still exits (no land). The shell sends this ONE verb with or without the `settingsApply` cap; a nick committed (`ixian:apply:`) < 1 s before an exit rides the exit again (`landtab:<id>:<nick>` / `save:<nick>`; `saveSettingsCore` broadcasts only a changed nick). SettingsPage runs ONE exit per present (`claimExit`, 2 s window, reset on load / re-present; a later exit verb = fixed-word warn). ⚠ Pre-existing: the nick round-trip is lossy (`HttpUtility.UrlDecode` of the whole URL, `SettingsPage.xaml.cs:319` — `+` → space), as for `apply:` / `save:`. |

Pre-existing wallet/security bugs (NOT caused by our C#; high value for a security-conscious BE):
- **L6** restore mutates state (wipes onboarding/lock flags, overwrites stored `walletpass`) BEFORE verifying the password → wrong password = lockout + data loss. Verify-then-mutate.
- **L8 / §9.1** the wallet password is stored in PLAINTEXT `Preferences["walletpass"]`. **PARTLY CLOSED #346:** the one HARMFUL removal site — `onDeleteWallet`, `SettingsPage.xaml.cs:732` — used the misspelled key `"waletpass"` and therefore removed nothing, so the plaintext secret survived the one action whose whole meaning is "destroy the wallet". Corrected. The same typo at `LaunchCreatePage.xaml.cs:192` and `LaunchRestorePage.xaml.cs:135` is harmless (both `Set("walletpass", …)` on the next line) and was left alone. **STILL OPEN and still the real ask: move it to SecureStorage.** Two `// TODO: encrypt the password` markers mark the intent (`Node.cs:250`, `LaunchRetryPage.xaml.cs:63`). Related: `LaunchRetryPage.proceed` caches the typed password BEFORE validating it, so every failed unlock leaves a WRONG plaintext password on disk.
- **L2 / §9.2 — ⚠ THIS ROW WAS WRONG, corrected #346.** Passwords do ride navigation URLs. `HttpUtility.UrlDecode` is FORM decoding, so a literal `+` becomes a space and `%41` becomes `A` — proven with Roslyn. **But the claimed lockout DOES NOT HAPPEN.** Every password path applies the IDENTICAL decode — `LockPage.xaml.cs:93` · `LaunchRestorePage.xaml.cs:36` · `LaunchRetryPage.xaml.cs:33` · `LaunchCreatePage.xaml.cs:43` · `SettingsPage.xaml.cs:170` · `EncryptionPassword.xaml.cs:34` — and no XAML in the tree contains `IsPassword`, so no native entry can disagree. The wallet is written under the mangled string and every later entry mangles the same way, restore included. The earlier "decoded differently on create vs unlock" claim does not survive reading the six sites: they differ only in how they SPLIT, after an identical decode.
  **★ DO NOT "FIX" THE TRANSPORT.** Any change that makes `+` faithful breaks every existing wallet written under the mangled password. `LaunchCreatePage.xaml.cs:65` already carries a guardrail comment forbidding exactly this, for exactly this reason.
  Two residuals that ARE real, and both are yours to judge:
  1. The stored password is not the password the user believes they have. It only bites OUTSIDE this app — for example `wallet.ixi` opened by another Ixian client. `WalletStorage` lives in Ixian-Core and is not in this repo, so it is unverifiable here. **Test:** create a wallet with password `a+b` in Spixi, then open `wallet.ixi` in the Ixian desktop client with `a+b` and with `a b`.
  2. The decode is not injective: `a+b` and `a b` unlock the same wallet, so every `+` silently costs a character of entropy.
  The clean end state is still one canonical decode-safe capture — but it needs a MIGRATION, not an edit.
- **§9.1** ~~`ixian:open/delete:<file>` (downloads) do no filename sanitisation~~ ✅ CLOSED #267 (`TransferManager.resolveDownloadPath`, both hosts); residual = the receive-time `transfer.fileName` write path (TransferManager.cs:542).

## 3. Standing rule — C# work AVOIDS the risky parts
Any C#/bridge change we make must NOT:
1. Sign or broadcast a transaction from WebView-composed data **without a native confirm** (C# re-validates + native OK/Cancel).
2. Move private keys, seed phrases, or the wallet password across the bridge or into the WebView.
3. Feed a **WebView-supplied path/filename** into a filesystem op (C# names its own temp files; validate ids against a stored list, as `remove()` does).
4. Wire a **JS bridge between chat and other panes** — cross-surface coordination is C#-only (SECURITY.md §1).
5. Extend the **password-over-URL** pattern.
6. Auto-fetch a remote resource that **leaks the user's IP** without the media-autoload gate.

If a planned task appears to need any of the above → **STOP, do not code it, add it to this file, and it becomes a BE-engineer discussion**, not a silent change.

## 1d. 🟡 The money-confirm dialog over a lock (#530 loop, NIT-2 — verify on device)

The W5/W6 native confirm root-routes via `displaySpixiAlert` → `Application.Current.
MainPage.DisplayAlert` (a PLATFORM dialog, above the MAUI page tree). This is
LEGACY-PARITY (every `displaySpixiAlert` in the app shares the class; the legacy
WalletSend2Page used `DisplayAlert` too), and the #272 pop-the-lock mechanism is
ABSENT here — a platform DisplayAlert is not on MAUI's ModalStack, so `PopModalAsync`
cannot pop it and dismissing it cannot pop the lock. But in a narrow race — Send
tapped, then a resume-lock fires before the queued `MainThread` alert runs — the
confirm could paint over an in-place lock. Confirming there only signs a payment the
user already composed (no wallet-data leak). **Ask: reproduce the race on device
first (#215/#294). If real, the belt is to gate `SPayments.handleSignSend` /
`handlePayRequest` on the lock-active field (same field #272 added), so a money
confirm never opens while a lock is up.** Not fixed pre-emptively — no mechanism was
reproduced, only surfaced by reading.

## 1e. 🟡 Bot-group protocol rows (2026-08-24 F5 evidence, Ixian-Core frozen at 097341a)

Four core-side items, each with file:line, surfaced by the A1/D1/F5 walk. None are
FE-fixable; the shell already renders the honest fallback for each.

1. **Roster gap — writers can be absent from the member list.** The client-side hook
   that would fetch an unknown group sender's record on message arrival is COMMENTED
   OUT (`CoreStreamProcessor.cs` ~:970, the "Add a pending chat list for bots" TODO).
   A message is accepted; the roster is not updated. The shell shows the writer's
   address on the bubble (SingleChatPage.resolveNick fallback) but the members list
   only reads `friend.users.contacts`.
2. **The 500-contact roster cap.** `BotUsers.setPubKey` (Ixian-Core
   Streaming/Bot/Users/BotUsers.cs:193) DROPS entries past 500 — "TODO temporary
   limit, should be removed after switching to db". A big public room can never list
   more than 500 members on the client.
3. **Post-leave streaming.** After a bot-group leave, the server keeps streaming that
   group's messages — "Received message for group … that is invalid" repeats in every
   log captured on 2026-08-24. Each is re-validated and re-logged forever.
4. **No poison-message drop.** The same 4 undecryptable payloads ("mac check in
   ChaCha20Poly1305 failed" → "Data length is negative: -1903019248" etc.) are
   retried every few seconds ACROSS RESTARTS (all three 2026-08-24 logs). The client
   never acks/drops an undecryptable offline message, so the S2 redelivers it
   forever — battery + log churn, and it buries real errors.
5. **The push payload carries no message KIND (2026-08-25, the F5-1 fix session).**
   `OfflinePushMessages.sendPushMessage` (Ixian-Core Streaming/OfflinePushMessages.cs:64)
   posts `tag/data/pk/push/fa` — the type sits inside the ENCRYPTED StreamMessage, so a
   cold push (app killed, no node) reaches the Android lane with only the sender address.
   The cold lane must post SOMETHING (a lost push is worse) and can only post a generic
   untagged "New Message" row (SPushService.postOurPushRow) — a CALL push through that
   lane cannot ride the call channel or the CALL_TAG the sweep spares. The FE fix session
   closed the on-open heal (the voiceCall/voiceCallEnd ordering race, #554), so the tray
   self-corrects once the app opens; a correctly-flavoured row at PUSH time needs a
   coarse kind flag ("call" | "message") in the push parameters + the OneSignal
   additionalData. One added field, no content: the flag classifies, it reveals nothing
   the `fa` field does not already reveal.
6. **★ CRASH — `StreamClientManager.getClient` is infinite self-recursion; leaving a
   bot room kills the app (2026-08-25, logcat-proven).** The static facade
   (Ixian-Core `Network/StreamClientManager.cs:118-121`) returns `getClient(...)` —
   ITSELF — instead of `streamClientManager.getClient(...)` (every sibling method
   delegates to the instance; this one recurses). Its ONLY caller is the
   `leaveConfirmed` handler (`CoreStreamProcessor.cs:1408`): user leaves a bot →
   `sendLeave` → the server answers `leaveConfirmed` → `removeFriend` runs, then
   `getClient` → StackOverflowException on the stream worker → process death,
   uncatchable, nothing in ixian.log (`crash-logcat.txt`, 2026-08-25 19:02:44:
   `FATAL UNHANDLED EXCEPTION: System.StackOverflowException` with the recursive
   frames). Deterministic on every confirmed bot leave; the defect is in the frozen
   core, so it is plausibly pre-fork (the legacy app too). ⚠ It also explains
   row 3 (post-leave streaming): the `sendBye` on the line after the crash NEVER
   runs, so the server never learns the client left. One line fixes both:
   `return streamClientManager.getClient(clientAddress, fullyConnected);`.

---

## MAJOR #10 — `MiniAppManager` builds a delete path from a DOWNLOADED app id (2026-08-26, #585)

`MiniAppManager.remove(app_id)` deletes `Path.Combine(appsPath, app.id)`. `app.id` is read
from a downloaded `appinfo.spixi`, and **`Path.Combine` returns its second argument
verbatim when that argument is rooted** — so a crafted id deletes an arbitrary directory
the process can write to.

**Pre-existing**, not introduced by the redesign: the same shape has been in `remove()`
since the mini-app manager was written. It is escalated now because the account wipe
became a second, UNATTENDED caller of that family (#585). The wipe path itself was built
to enumerate real subdirectories of `appsPath`, so it cannot be steered — `remove()` still
can, from the apps list ⋮ menu (A1).

**Fix (~4 lines, both sites):** resolve and confine before deleting.

```csharp
string full = Path.GetFullPath(Path.Combine(appsPath, app.id));
if (!full.StartsWith(Path.GetFullPath(appsPath) + Path.DirectorySeparatorChar, StringComparison.Ordinal))
{
    Logging.error("Refusing to delete an app path outside the apps directory.");
    return false;
}
```

Same class as the `..`-traversal on downloads that #266 closed in
`TransferManager.resolveDownloadPath`.

**State (Session Safety, 2026-10-16): FIXED by S-2 (P33, flag `SafeAppId`)** — and a worse path closed with it: the
install catch deleted `Path.Combine(appsPath, app.id)` whenever the Move failed, so one Install tap on a package with id
`../..` deleted the whole Spixi folder (`wallet.ixi`, `Acc/`) with no earlier install. The id is checked once in the
`MiniApp` constructor (`SafetyRules.isSafeAppId`), re-checked as one folder inside `html/Apps` at every sink, and the catch
deletes only a folder the same call created.


---

### ⚠ CORE-15 — a failed decryption may let a forged message show under a contact's name (pre-launch audit, 2026-09-27; INHERITED Core; a QUESTION first)

`CoreStreamProcessor.receiveData` returns only when decryption fails for a `Temporary` friend. For every
other contact it continues and parses the undecrypted bytes, and the "must be encrypted" guard does not fire
because the claimed type is not `none`. With `spixi2` the AEAD key is the only proof of the sender, so this
could let anyone who can reach the device post text, requests or deletes under a friend's name. Full row,
evidence and ask in `be-cutover-brief.md` **CORE-15**; it is on the § Blockers list pending your two-node test.
The fix is one `return null`.

# ★★ A1 · THE WALLET PASSWORD IS STORED IN CLEARTEXT — BE ROW (Damir, 2026-08-31)

**Ruled BE by Damir:** *"wallet password is for BE engineer, we are just focusing on FE
work."* Recorded here so it stops being carried on the FE list, where it had been filed
under "the nine iOS rows / office Mac" — ⚠ **which is wrong twice over: it is not iOS-only,
and it does not need a Mac.**

## What is true, read at source 2026-08-31

`Preferences.Default` is plaintext on every platform — SharedPreferences XML on Android,
an NSUserDefaults plist on iOS. The wallet password is written to it under `walletpass`:

| site | what |
|---|---|
| `Spixi/Pages/Launch/LaunchPage.xaml.cs:521` | wallet CREATE. ⚠ Carries a literal `// TODO: encrypt the password` on the line above |
| `Spixi/Pages/Launch/LaunchPage.xaml.cs:634` | wallet RESTORE |
| `Spixi/Pages/Launch/LaunchPage.xaml.cs:887` | the third launch path |
| `Spixi/Pages/Settings/SettingsPage.xaml.cs:389` | password change |
| `Spixi/Pages/Settings/EncryptionPassword.xaml.cs:85` | encryption-password screen |

Read back at **`Spixi/Meta/Node.cs:410`** (`Node.loadWallet`) and
**`Spixi/Pages/Settings/BackupPage.xaml.cs:151`**.

★ **S14 (#1281, #46 r1 MIN-4): an Android system backup carries this password.** The backup rules KEEP
`sharedpref` (the preferences) next to `wallet.ixi`, so every backup holds the wallet AND its plaintext
password. The plaintext is yours (above); keeping it in the backup is a deliberate keep — Damir decides
(exclude sharedpref, or the SecureStorage move below). Write sites today: `LaunchPage.xaml.cs:589`, `:703`,
`:1049` · `SettingsPage.xaml.cs:608` · `EncryptionPassword.xaml.cs:88` (the table above has the 2026-08-31 lines).

★ **There is no `SecureStorage` anywhere in the tree** — verified by sweep, zero matches
in `Spixi/**/*.cs`.

## What is NOT wrong, checked before it was written down here

* **Delete-account does clear it.** `SettingsPage.xaml.cs:1195` calls
  `Preferences.Default.Clear()` in the wipe path, so the key does not survive a wipe.
* ⚠ `LaunchPage.xaml.cs:500` and `:616` call `Preferences.Default.Remove("waletpass")` —
  **one `l`**, a key nothing ever writes. Both are immediately followed by a `Set` of the
  correct key, so nothing is stranded by it. **A dead line, not a leak.** Worth deleting
  while the file is open, but it is not the finding.

## Status at the cutoff (2026-09-20, DECISIONS #909)

Damir asked whether the app side could do this and what it entails; the answer is recorded here so it
is not re-derived. **Ruling unchanged: yours to sign off. Logged as a cutoff item, NOT built.** An
app-side patch is feasible (no Core change) and can be prepared for your review on request. The parts
that make it more than a find-and-replace: `SecureStorage` is ASYNC and `Node.loadWallet` reads the
password synchronously at startup; the migration must be verify-then-remove (write secure → read back →
compare → only then `Remove`), because many users have never retyped their password and a lost value is
a locked wallet; the failure path must be the existing retry screen (`ixian:proceed:`), never a silent
fall back to plaintext; iOS Keychain SURVIVES an uninstall (a reinstall can find a stale password);
Android Keystore entries do NOT survive a backup-restore to a new phone (see APP-1 in the cutover
brief); and `SecureStorage` on our unpackaged Windows build is unverified. It also does not change the
design fact that the app stores the password so it can unlock itself — that is a product decision
(prompt / biometric per launch), separate from where the value lives. ⚠ Related and ordered AFTER this:
CORE-11 (chat history unencrypted at rest) — encrypting history while its only possible key sits in a
plaintext preference gains nothing.

## The ask

Move `walletpass` to `SecureStorage` (Keychain / Android Keystore-backed), with:

1. a **migration** for existing installs — read the old `Preferences` value once, write it
   secure, then `Preferences.Default.Remove("walletpass")`;
2. a **fallback path**, because `SecureStorage` genuinely throws on some Android devices
   (missing/!broken keystore) — decide whether that means "prompt every launch" or a
   documented degrade, rather than silently falling back to plaintext;
3. the two `"waletpass"` typos removed with it.

⚠ Every site above is on the auth path and one is on the backup path. This wants its own
security-gate row and the #46 loop, not a drive-by.

---

# MAJOR #8 — a changed wallet password is FORM-DECODED before it is stored, so `+` becomes a space

Found by the #46 loop over Session Q (#804), auditor B. **INHERITED, not introduced** — both
hosts of the verb have always done this, so by the handover gate's own rule it goes to you
untouched. It is written down here because it is on the wallet path and because the batch
that found it moved the phone route onto one of the two hosts.

## The mechanism

The change-password verb carries the password **unencoded**:

```js
bridge.send('ixian:changepass:' + ENC_DELIM + oldPass + ENC_DELIM + newPass);
```

(one emitter in `src/shells/settings.html`'s `case 'encpass'`, one in
`src/bridge/lock-page.js` — they are the same string.)

Both C# hosts then decode the whole URL with `HttpUtility.UrlDecode`, which is **form**
decoding, not path decoding:

* `SettingsPage.onNavigating` — `HttpUtility.UrlDecode(e.Url)`, first statement.
* `EncryptionPassword.onNavigating` — the same.

`HttpUtility.UrlDecode` turns a literal `+` into a **space** and `%41` into `A`. The value
that reaches `writeWallet(...)` and `Preferences.Default.Set("walletpass", ...)` is therefore
a *transformed* string, not the one the user typed.

Note the contrast inside the same file: the download-name path goes to real trouble to encode
exactly once (`encodeURIComponent` in the shell, one `UnescapeDataString` in C#, with a
comment explaining why `%25` has to round-trip). The password path does neither.

## Why nobody has noticed

It is self-consistent in the app. Unlock, restore and retry all read the password through the
same decode, so a user who sets `my+pass123` and types `my+pass123` gets in every time.

## Where it bites

* **`ixian:backupWallet` shares the raw `wallet.ixi`.** The password that actually encrypts it
  is `my pass123`. The user believes it is `my+pass123`. Any other Ixian tool, or a restore on
  a machine where they type it literally, will refuse the file.
* Anything that ever compares the stored value with a freshly typed one outside this decode.

## ⚠ Read this before "fixing" it

**Do not simply stop decoding.** Users who already changed their password to something
containing a `+` have a wallet encrypted with the TRANSFORMED string. Tightening the decode
would lock exactly those people out, permanently, with no recovery — the failure mode this
project already calls "my account is gone" (#341 MAJOR-2).

A safe shape is: encode the password at the emitter (`encodeURIComponent`), decode it once in
C# with `Uri.UnescapeDataString` (which does not touch `+`), and on an unlock failure retry
once with the legacy form-decoded value before declaring the password wrong. That retry is the
migration. It needs an on-device test with a `+` password created on an OLD build (#215).

Not fixed in #804: it is a wallet-path change, it is inherited, and the naive fix is worse than
the defect.

---

# 2026-09-06 handover sweep — INHERITED rows

The introduced-vs-inherited sweep that `CLAUDE.md` requires before handover ran on 2026-09-06 over
the whole delta from the fork point `0e85a4b8`. Nine auditors, two adversarial verifiers, five fix
agents.

**Everything the sweep classed as OURS was fixed in the same session** — that is the gate's rule.
The rows below are **INHERITED**: they exist at the baseline, byte for byte, and the evidence cell
of each names the baseline anchor. By the gate's rule they come to you untouched.

⚠ **"Inherited" answers *whose*, not *whether it is safe*.** Three of these are the worst
primitives found in the whole sweep.

## The mini-app trust boundary — five rows, one root

The mini-app WebView runs third-party publisher HTML and JS. It has an SDK, a storage API and an
install path, and none of the three validates the strings the publisher supplies.

### ⚠ H-6 — a mini-app names a file and the app TRUNCATES it. Wallet included.

`MiniApps/MiniAppStorage.cs`, `writeStorageData` → `File.Open(Path.Combine(appStoragePath, table),
FileMode.Create)`. `FileMode.Create` TRUNCATES. `table` is the free JSON field `t` on the SDK's
`STORAGE_SET` action: `MiniApps/MiniAppActionHandler.cs`, `processStorageSet` reads `ssa.t` and
passes it straight through, reached from `processAction`'s `case MiniAppCommands.STORAGE_SET`.
`appsStoragePath` is `<spixiUserFolder>/AppsStorage`, so `t = "../../wallet.ixi"` writes over
`<spixiUserFolder>/wallet.ixi`.

There is **no capability gate and no user prompt** on this command —
`Pages/MiniApps/MiniAppPage.xaml.cs`, `handleAction` dispatches straight to `processAction`.

The read side is the same primitive in reverse (`getStorageCache` → `File.Open(tableStoragePath,
FileMode.Open)` opens any file the path names), though exfiltration is unreliable because the bytes
are parsed as ixi-varuint key/value pairs before `getStorageData` can return them.

**This is strictly worse than MAJOR #8**, which reads app files. This one destroys them.

**Inherited:** `git diff 0e85a4b8..HEAD -- Spixi/MiniApps/MiniAppStorage.cs
Spixi/MiniApps/MiniAppActionHandler.cs Spixi/MiniApps/ActionRequestModels/StorageSetAction.cs` is
**empty**.

**The ask.** Reject a `table` that is not its own `Path.GetFileName`, or that contains `..`, a
separator, or an invalid file-name character. `Data/TransferManager.resolveDownloadPath` is the
shape to copy — it is already in this tree and it is already fail-closed. Apply it to `appId` too
(see H-9).

**State (Session Safety, 2026-10-16): FIXED by S-1 (P33, flag `SafeStorage`)** — a table outside
`SafetyRules.isSafeTableName` is neither read nor written (the SDK answer keeps its shape); `MiniAppStorage` re-checks the
app id and the table, and containment in `AppsStorage`, before any cache entry exists. ⚠ MAJOR #8 (file READS from the
mini-app WebView on Android) is a different path and stays OPEN.

### ⚠ H-7 — the mini-app install filename comes from a downloaded manifest URL, unvalidated

`MiniApps/MiniAppManager.cs`, `installFromUrl` takes `contentUrl` — a free string in the fetched
`appinfo.spixi`; `MiniApp.cs` assigns it with no check — splits it on `/` only, uses the last
segment as a filename under `tmpPath`, and then `File.WriteAllBytes` at that path.
`IxiUtils.IsValidUrl` (Ixian-Core) checks the SCHEME only, and the RAW string, not a normalised
`Uri`, is what gets split. `https://host/a/..\..\..\x` yields the segment `..\..\..\x`, which
`Path.Combine` honours on Windows.

**Reachable from a chat**: a peer's app invite carries the install URL, `ixian:installApp:<url>`
fetches the manifest, and the user's Install tap runs it.

**Inherited**, identical line at `0e85a4b8`; the verb and the emitter are baseline too.

⚠ **Reachability note.** `#214 C7(b)` makes an invite carry an install URL far more often than at
the baseline, where `url` was usually empty and "Get app" no-opped. The mechanism is inherited; how
often a user can reach it is not.

**The ask.** Name the temp file in C#: `Path.Combine(tmpPath, Guid.NewGuid().ToString("N") +
".tmp")`. The downloaded name is never needed.

### ⚠ H-8 — the Android picker's display name is combined into a path and written to

`Pages/MiniApps/AppNewPage.xaml.cs`, `onSelectAppFile` builds `Path.Combine(tmpPath, name +
".tmp")` from `SpixiImageData.name` and writes there. On Android that field is the raw
`FileResult.FileName` (`Platforms/Android/SFilePicker.cs`), which comes from a content provider's
`DISPLAY_NAME` and is **not** run through `Path.GetFileName` — unlike Windows, iOS and MacCatalyst,
which all do. A hostile app that publishes a document with a `../` display name gets a write
outside `tmpPath`.

**Inherited**, identical at `0e85a4b8` on both sides.

**The ask.** Either apply `Path.GetFileName` in the Android picker so all four platforms agree, or
name the temp file in C#. The second is better — the display name only builds a scratch path.

**State (Session Safety, 2026-10-16): FIXED by S-3 (P33, flag `SafePick`)** — both: Add app names its temp file in C#
(`AuditRules.packageTempName`), and the Android picker keeps the base name only (`SafetyRules.safeBaseName`, display / send).

### ⚠ H-9 — `MAJOR #10`'s unvalidated `app.id` reaches FOUR more sinks than the one filed

`MiniApp.cs`, `case "id": id = value;` assigns it from `appinfo.spixi` with no validation. Besides
`remove` — the one already filed as MAJOR #10 — that id builds:

* the app's **entry point**, which is the URL the mini-app WebView loads;
* the app's **icon path**, which `Utils.imageToDataUri` then READS and base64-encodes into a
  trusted shell's push;
* the **install destination** (`installFromPath` → `target_app_path`, `writeAppInfoFile`);
* the **per-app storage directory** (`MiniAppStorage`, the `appId` segment — the same
  `Path.Combine` as H-6).

Each is gated only by `appList.ContainsKey`, so a hostile WebView string cannot get through — but a
hostile INSTALLED id is already in that dictionary, which is exactly MAJOR #10's premise.

**Inherited**: all five lines are byte-identical at the baseline.

**The ask, and it is the SAME fix.** Validate `app.id` ONCE at install, in the `MiniApp`
constructor, and every consumer is safe. **Fixing only `remove` leaves the entry point and the icon
read open.**

**State (Session Safety, 2026-10-16): FIXED by S-2 (P33, flag `SafeAppId`)** — the constructor refuses an unsafe id, and
all five sinks (install, the install catch, `remove`, the entry point, the icon) plus the storage folder re-check it as one
folder inside their root. Incl. the worse install-catch path (MAJOR #10 above).

### ⚠ H-10 — the Android FileProvider publishes the whole `files/` tree

`Platforms/Android/Resources/xml/provider_paths.xml` declares `<files-path name="files" path="."
/>` — the entire `files/` tree: `Spixi/wallet.ixi`, `Spixi/Acc/*`, the chat store.
`Platforms/Android/SFileOperations.open(path)` builds a grant URI from whatever path it is handed
(`FileProvider.GetUriForFile`). The path handed to it on the chat "open file" route is
`fm.filePath`, composed at receive time from the peer-supplied `transfer.fileName` — the **S16
residual**.

So a traversing filename does not only write outside Downloads. It also becomes a **read grant
handed to whatever app the chooser picks**.

**Inherited**: the provider paths file is byte-identical at the baseline.

**The ask.** Narrow `files-path` to the `Downloads` subtree the share and open flows actually need,
**and** sanitise `transfer.fileName` at the accept boundary (the S16 residual fix). The two
together close the amplification; either alone leaves half of it.

**State (Session Safety, 2026-10-16): NARROWED by S-4 (P34; no runtime flag, a resource).** The S16 residual was closed
by #1250. The provider now publishes only `files-path Documents/Spixi/Downloads/`, `Documents/Spixi/Sent/` (+ the
`Spixi/…` twins), `cache-path share/` and `cache-path .` (kept, Safety Dials q3 = A); Share grants a staged copy in
`cache/share/<guid>/`. Left: the cache root, MAUI Essentials' own provider, a custom `spixiUserFolder`.

## The log

### ⚠ G/I-1 — one line carries a peer's message text, their wallet address and a file path

`Meta/SpixiLocalStorageCallbacks.cs`, the file-transfer prepare callback:

```
Logging.error("Error occured while trying to prepare file transfer for file '{0}' - friend '{1}',
              message contents '{2}' full path '{3}': {4}", …)
```

The sibling line above it logs `friend.walletAddress.ToString()` and the path.

This is the single highest-value line in `ixian.log`, and `ixian.log` is a file the user shares in
one tap from Account → Developer (`DevPage.onSendLog` — on Windows it also writes a copy straight
into `%USERPROFILE%\Downloads` with only a confirmation alert). It is also a **log-injection**
vector: the message text is peer-authored and nothing strips newlines.

**Inherited**: same file, same lines, at `0e85a4b8`; `git diff` on the file is empty.

**Worth putting at the top of your list.** Peer-controlled text in a shareable file.

⚠ Two adjacent facts, both inherited: `Config.spixiUserFolder` resolves to
`%USERPROFILE%\Documents\Spixi` on Windows, a folder OneDrive backs up by default; and
`android:allowBackup="true"` puts the whole private directory, `ixian.log*` included, into an ADB
or cloud backup. iOS is clean — neither `UIFileSharingEnabled` nor
`LSSupportsOpeningDocumentsInPlace` is in its `Info.plist`, at HEAD or at the baseline.

⚠ One thing the redesign DID change here is the **volume**: `Config.maxLogCount` was raised from 1
to 5, under its own `RELEASE BLOCKER — REDUCE TO 1 BEFORE LAUNCH` marker. That half is ours and it
is on the release checklist.

## Platform

### ⚠ C-12 — no storage partitioning on Windows or MacCatalyst

See MAJOR #4 above, which now carries the per-platform state. Android is contained by
`DomStorageEnabled = false`; iOS was partitioned on 2026-09-06 with a non-persistent data store;
Windows and MacCatalyst have nothing, and the premise there is untested. One dev-tools line
settles it.

**State (Session Safety, 2026-10-16): OPEN on Windows — parked** (size M: a separate WebView2 environment / profile
created before MAUI's `EnsureCoreWebView2Async`; Safety Dials q4 = A). MacCatalyst now gets the iOS handler (#1245 A-14),
device check owed. O-02 (P37) drops the Windows mini app's privileges but does not partition its storage.

### ⚠ D24 / D25 — Apple targets: arbitrary loads allowed, and MacCatalyst has no handler at all

* `NSAllowsArbitraryLoads = true` in **both** `Platforms/iOS/Info.plist` and
  `Platforms/MacCatalyst/Info.plist` — App Transport Security is off for the whole app.
* **MacCatalyst registers NO custom WebView handler**: `MauiProgram.cs` registers it under
  `#if IOS`, which is not defined for the maccatalyst target framework, and
  `Spixi/Platforms/MacCatalyst/` contains no handler. So that target has neither the resource
  allow-list nor the http/https navigation block — the two things every other platform relies on.

**Both inherited.** MacCatalyst does not ship today, which is why this is filed rather than fixed.
⚠ It must not ship before the handler exists.

**State (Session Safety, 2026-10-16):** D25 closed by #1245 (A-14). **D24 parked** — removal looks safe (every C# URL is
https, Core is raw TCP), but ATS also governs WKWebView subresources; it needs one iPhone + Mac walk first (tenor, giphy,
apps.spixi.io, a public mini app).

### ⚠ I-1 (nuget) — the repo-local package feed is unscoped

`nuget.config` adds a `local-nuget/` folder source with **no `<clear/>` and no
`<packageSourceMapping>`**; there is no `packages.lock.json` and no `RestorePackagesWithLockFile`;
and `local-nuget/README.md` records no hash for the committed `RocksDB.0.0.42.nupkg`.

⚠ This is **not** classic dependency confusion, and the sweep's first draft said it was. `RocksDB`
is a claimed public id — the same csproj pulls `RocksDB 10.4.2.64152` from nuget.org for the
non-android/ios targets — so an attacker cannot publish version `0.0.42`. **The real risk is the
unscoped folder**: any `.nupkg` dropped into `local-nuget/` shadows a public package of that id, so
a one-file pull request is the attack, not a nuget.org push.

**The fix is the same either way, and it is three lines**: `<clear/>`, a
`<packageSourceMapping>` that scopes the local feed to `RocksDB` alone, and the recorded sha512.

## Session AD addenda (2026-09-23, #928–#930) — one fixed, three inherited notes

### ✅ W11 — `requestFundsResponse` row lookup was PEER-WRITABLE (INTRODUCED in-session, FIXED in-loop)

`Network/StreamProcessor.cs`, the `requestFundsResponse` case. Session AD moved the store
mutation and its write OUT of the chat-page gate (the response was dropped whenever no
conversation was open — W11). The first cut found the row with
`Find(x => x.id.SequenceEqual(msg_id))`: any message with that id, so a peer's response could
rewrite a row it never requested, in the store, on disk. The loop's round-1 reviewer found it;
the row is now found by the payer side's own rule (id · `requestFunds` · `localSender` ·
unanswered — `SPayments.cs:146` is the writer of that shape), the txid is parsed
(`Transaction.txIdLegacyToV8`) BEFORE it is stored and a miss BREAKS before any push. The
predicate is pinned as a whole, canonical string. Nothing is signed or broadcast on this path:
the store records the txid the PAYER sent.

### ⚠ NIT (inherited) — the `mutechat` warn line prints the URL token

`Pages/Home/HomePage.xaml.cs`, the `ixian:mutechat:` branch: a malformed state token is
echoed into `ixian.log`. A wire value can forge log lines (O-25). The Session AD twin
(`ixian:favchat:`) prints the TYPE only; the mute line is unchanged and is yours.

### ⚠ NIT (Ixian-Core) — `FriendList.removeFriend` logs the full wallet address when it refuses

Core `Streaming/Friends/FriendList.cs:433`: `removeFriend` refuses a friend who is a participant
in a group and logs `friend.walletAddress` in clear, into the shareable log. Reachable from every
app-side removal path (the guards are ours; the line is Core's). ★ Session AF (#947): the
ContactDetails `ixian:undorequest` branch Session AD added was DELETED; the live paths are
SingleChatPage's (the incoming request pane's Decline) and HomePage's `ixian:undorequest:<addr>`,
which has had no sender since #562.

### ⚠ CH3 (INTRODUCED, accepted with guards) — a new filesystem DELETE path

`Utils/SContacts.cs` `purgeFiles` + `Data/TransferManager.cs` `isInsideDownloadsRoot`. A
"delete media" checkbox on the three delete verbs now deletes RECEIVED, completed files whose
recorded path (`FriendMessage.filePath`, written by C# at `completeFileTransfer`) canonicalises
inside the Downloads root; every path is re-checked before `File.Delete`, another contact's
history protects a shared path, the walk runs off the UI thread, and a recorded path with any
`.`/`..` segment never re-roots (the leaf is the peer's name while **S16** — `transfer.fileName`
uncleaned at receive time — is open; **S16 is still yours**). One residual, recorded:
an orphaned file (owning history already gone) is not protected; deletion stays inside the root.

### ⚠ NATIVE COPY (INTRODUCED #1028, bounded #1035) — a gesture-less clipboard WRITE on iOS/Mac

`Utils/SpixiContentPage.cs` `onNavigatingGlobal` → `ixian:copytext:<token>:<base64url>` →
`Clipboard.Default.SetTextAsync`. Spixi's own Copy did not reach the pasteboard from a file://
WKWebView, so the shells now ask C# to write it. C# cannot see a user gesture, so any script in our
shells — the CHAT WebView included — can now write the clipboard on iOS/Mac without a tap
(Android/Windows Chromium already allowed that to a focused page, so there it is parity). The risk
is the "clipper": a compromised chat swapping a payment address the user copied. **Bounded:**
write-only (no C# reads clipboard content — pinned by a walk), refused for mini-app WebViews,
refused while the app is not in the foreground, rate-limited to one accepted write per 750 ms
process-wide, 64 000-char cap, strict base64url/UTF-8, no payload in any log. **Not closed:** a
compromised chat WebView, in the foreground, can still write once per 750 ms. Options for you: a
native confirm for text that looks like an address, or a signed per-tap token from the native layer
(the WebView cannot mint one). Nothing to do before handover if the bound is acceptable.

### CALL CONTROLS (INTRODUCED #1074) — mute · speaker · silence · decline-with-message

`Pages/Call/CallPage.xaml.cs` `onCallControl` handles five new `ixian:call*` verbs from the call
shell's OWN WebView only (never `onNavigatingGlobal`, so no mini-app and no other shell reaches
them). Every argument is validated (a flag is exactly `0`/`1`, a session id is 2–128 hex) and every
`VoIPManager` entry point re-checks `hasSession`. **Mute** zeroes the PCM before the encoder (frames
keep flowing — stopping them would trip the peer's 10 s no-packet hang-up). **Silence** stops only
the local ring of an unanswered incoming call. **Speaker** changes the audio route only, and is OFF
behind a per-platform const on Windows/Mac and in Release Android/iOS until walked. **Decline with a
message** (`ixian:callDeclineMsg:<sid>:<base64url>`) rejects the call and sends ONE normal chat
message through the composer's own path (`Node.addMessageWithType` + `sendChatMessage`): trimmed,
1–500 chars, refused unless the session is an unanswered INCOMING ring, text never logged. The one
thing for you to judge: a user-typed string leaves without the composer screen in front of it (the
sheet names the recipient; three presets or a typed line). Nothing signs, moves keys, touches a
file or fetches.

## Session 2 addenda (2026-10-02, #1118–#1121) — two new verbs, a local store, contact images decoded in-process

### ⚠ G-6b THUMBNAILS (INTRODUCED #1121, accepted with mitigations) — a contact's images decoded in the APP process

Chat info's shared-media tiles now show a real preview. `SharedItems.thumbOf` hands a received media file (C#'s own
received-media path, never a WebView value) to `Platforms/<os>/SThumbnail.makeJpeg`, which decodes it at a small size
(Android `inJustDecodeBounds` + `inSampleSize` with BOTH sides capped · Apple `CGImageSource` thumbnail · Windows a scaled
`BitmapDecoder`) — unasked, when chat info opens. The process holds the wallet keys, and malformed images are a classic
native-decoder attack surface. Guards: only a file whose FIRST BYTES are JPEG · PNG · GIF · WebP · BMP · HEIC/HEIF · AVIF
(`Utils/ImageSniff.cs`, unit-tested) reaches a decoder; ≤ 20 MB; ≤ 60 decodes per open (failed ones counted); off the UI
thread; cached per file version. The precedent is legacy: a peer's AVATAR has always been decoded in-process
(`StreamProcessor` → `SFilePicker.ResizeImage`). **For you to judge:** keep, or decode in a WebView / an isolated process.

### 🟡 NEW verbs (frozen protocol — your approval asked)

| Verb / push | Where | What it can do |
|---|---|---|
| `ixian:sharedShow:<hex id>:<n>` | ContactDetails (chat info) | the token is looked up in C#'s OWN last scan (`SharedItems.resolve`); the action is the existing jump into the chat (`requestJump`); nothing opened, fetched or deleted |
| `ixian:callRingtone:on\|off` + push `setCallRingtone` + cap `callRingtone` | Settings | stores one bool preference (`call_ringtone`); VoIPManager skips the LOCAL ring when off (the call, its notification and UI unchanged) |

### LOCAL STORE (INTRODUCED #1116/#1118, accepted) — the last sighting of each accepted contact

`Meta/SSightingStore.cs`: one app preference `last_sightings` (`address:seconds`, 5-min grain, ≤ 512, accepted 1:1
contacts only), so "last seen" survives a restart. Never on the bridge, never logged; wiped with the account, removed with
the contact.

## Session 6b addenda (2026-10-05, #1197–#1199) — reply, edit, the capability answer (no Ixian-Core change)

### 🟡 NEW verbs / pushes (frozen protocol — your approval asked, T1 B-29)

| Verb / push | Where | What it can do |
|---|---|---|
| `ixian:chatedit:<hex id>:<text>` | chat | edits MY OWN text message: C# looks the id up in its own list and re-checks own · text row · not a system line · not a bot room · ≤ 24 h · among the newest 25 · < 20 edits · size; sends Core's existing chatStream replace (same id, sequence + 1, IsStream=false) with push OFF; our copy is replaced through Core (sender = my primary address, the 5d6d6e0 rule) |
| `ixian:quotejump:<hex id>` | chat | C# finds the id in its own history (≤ 1000) and runs the existing jump (`requestJump`); nothing opened, fetched or deleted |
| addMe / addThem args 14–16 (`edited`, `quoteName`, `quoteText`) · updateMessage args 8–11 · setCaps `reply`, `edit` | chat | display data only; the shell renders it as text |
| `getAppProtocols` answer | StreamProcessor | answers an approved 1:1 contact with `spixi.reply.1`, `spixi.edit.1` (Core's `sendAppProtocols`), ≤ 1 per contact per 60 s |

### Receive side (a belt over inherited behaviour)
Core's replace rewrites any row of that id from the same sender (`FriendList.cs:262-307`, no type check) and ADDS an edit of an id it does
not hold as a new message. Spixi now drops, for non-bot chats: a replace of an id it does not hold, and a replace or stream chunk onto a file,
payment, call or local system row (the receipt is still sent). **For you to judge:** a type check in Core's replace itself (v1.1).

## Session 7 addenda (2026-10-05, #1207–#1209) — voice messages + the capability ask (no Ixian-Core change)

### 🟡 NEW verbs / pushes (frozen protocol — your approval asked, T1 B-30)

| Verb / push | Where | What it can do |
|---|---|---|
| `ixian:voicerec:start` · `:cancel` · `:send` | chat | start / discard / send the recording C# holds (memory only); the route (inline vs file) is C#'s decision |
| `ixian:voiceplay:<hex id>` | chat | C# looks the id up in its own list and plays the clip natively; a voice FILE not on the device starts the normal accept (the same as the user's accept tap) |
| `voiceRec` · `voiceState` · `voiceInfo`, setCaps `voice`, addMe / addThem arg 17, updateMessage arg 12, addFile arg 17 | chat | display data only (state words, integers, 40 peak bars) |
| `getAppProtocols` ASK + `spixi.voice.1` in the answer | SingleChatPage / StreamProcessor | asks an approved 1:1 contact once per app run at chat open (Core's `sendGetAppProtocols`, pending, no push) |

### For you to judge
- Inline voice is a normal `chat` message (≤ 64 000 chars) — the offline push carries ≈ 54 000 chars of base64 for 30 s (the push server's size limit is unknown to us).
- `handleAppProtocols` (inherited) stores an unbounded peer list that Core persists with byte-sized counts (a > 255-id list would corrupt the saved contact).
- A file written by C#: `<spixiUserFolder>/Voice/voice-*.ogg` (its own name, ≤ 256 KB each, never cleaned yet).

## Session 9 addenda (2026-10-07, #1244–#1251) — media, audit fixes, local-only store (no Ixian-Core change)

### 🟡 NEW wire shapes (your approval asked, T1 B-31)
| Item | What | For you to judge |
|---|---|---|
| FileTransfer TRAILER | after the channel: groupId string · groupIndex int32 · groupCount int32 · captionId hex string; written only for a photo group (> 1 photo or a caption); the 0e85a4b8 reader ignores trailing bytes; our reader validates; first writer wins, stored only for a stored incoming row | the field layout; a version byte? |
| Caption | a normal text message whose id = captionId (C#'s own id), sent after the files; an old app shows it as text | OK as a plain message? |
| Silent reactions | like + tip sent with push OFF (`sendSpixiMessage(…, true, true, false, false)`); Core `sendReaction` pushes (`CoreStreamProcessor.cs:2882-2887`); an old-app reactor still pushes | a push flag in Core's `sendReaction` (v1.1) |

### 🟡 NEW verbs / pushes (your approval asked, T1 B-31)
| Verb / push | Where | What it can do |
|---|---|---|
| `ixian:camera` · `ixian:pasteImage` | chat | C# opens its picker / reads its clipboard; bytes → a C#-named pending file |
| `ixian:mediaSend:<16hex>:<keys>:<b64url caption>` · `ixian:mediaCancel:<16hex>` | chat | sends / drops photos C# prepared in THAT batch; the caption is text |
| `ixian:haptic:<click\|long\|success>` | all own shells | MAUI HapticFeedback |
| `ixian:reportTranslation:<code>` | Settings, Launch | C# builds `mailto:support@spixi.io` for a known language code |
| `ixian:bootDropped` | home | removes the Android native boot cover (cap 1500 ms) |
| `mediaPicked` · `mediaError` · `fileNotice(videoLocation)` · `setPresentation('dialog')` · addFile args 18–19 · addMe / addThem 18 · updateMessage 13 · app_state `Joined` · excerptKind `photo` · caps `media`, `camera` | chat / home / downloads | display data only |

### LOCAL STORE + FILES (INTRODUCED, accepted)
- `<spixiUserFolder>/localonly.json` (`SLocalOnlyStore`): photo groups, app joins, voice played, and the MOVED `ignored_requests` + `push_trace_salt` (H-14). Excluded from Android backups + iOS / Mac `IsExcludedFromBackup`.
- `<spixiUserFolder>/Sent/`: durable copies of my sent photos / files (#1200), C#'s own names; pending files deleted on every exit; an orphan sweep (leaf names, ≥ 10 min, only after complete history reads); excluded from backups. A new DELETE path on our own folder (CH3 class).
- Photos: no metadata, ≤ 2048 px, JPEG q82; 100 MB cap on send and receive (A-9); peer file names sanitized, C# picks the stored name (A-6). Narrowing `provider_paths.xml` stays yours (H-19).

### For you to judge
- iOS / Mac `NSCameraUsageDescription` changed: "Spixi uses the camera to scan QR codes and to take photos for chats."
- A-14: the Mac now uses the iOS WebView handler (`Spixi.csproj` target `SpixiMacUsesAppleWebViewHandler`) — a WebView setting change on Mac.
- C-04: mini-app `installFromUrl` = https only, await + timeout, streamed with a 100 MB cap, GUID temp name (no new fetch).
- CORE-10 (push mailbox drain) is still a DRAFT: no long-offline capture yet (#1243).

## Session 10 addenda (2026-10-07, #1254–#1257) — the S9 walk fix round (no Ixian-Core change, no wire change)

### 🟡 NEW verbs / pushes (your approval asked, T1 B-32)
| Verb / push | Where | What it can do |
|---|---|---|
| `ixian:mediaDrop:<16hex>:<k>` | chat | removes ONE prepared photo (key = one digit) from the OPEN batch with that id; C# deletes the file it recorded for that key; answers `mediaDropped(id, k)` |
| `mediaDropped(id, k)` (push) | chat | tells the shell the drop was done (C#'s own id + digit) |
| `setDownloadAvatars([[s<n>, dataUri]])` (push) | Settings → Downloads | the From sheet's avatars: data URIs C# builds from its OWN avatar files; opaque per-scan keys, no address |
| append batches | chat | a photo pick while a batch is open ADDS to it (≤ 10); a send skips a key already dropped |

### Other C# (judge)
| Item | What |
|---|---|
| `android.permission.VIBRATE` | a NORMAL permission; used only when the view haptic is refused and the system touch feedback is not OFF (API 29+, API 33+ USAGE_TOUCH) |
| `Downloads/.partial` | incoming part files move out of the Downloads root; a one-time legacy sweep of root part files (marker `.partial/.root-swept`); a 24 h sweep of part-shaped names only, never through a reparse point; a received file whose name has the part shape gets a `_` prefix |
| 50 MB free send cap | `PhotoRules.maxFileBytes(FileTier.Free)` = 50 MiB on send; the receiver accepts up to `MaxReceiveBytes` = 100 MiB (the largest tier) |
| Chat WebView background | the Android chat's MAUI WebView background is no longer written around the open hold (a write reached the native WebView and re-rastered it — the "new added" flash, #1255) |

## Session 11 addenda (2026-10-08, #1262–#1264) — no Ixian-Core change; ONE wire use: our sender fills the existing `FileTransfer.preview`
Full rows: `docs/security-handover-gate.md` "Session 11". T1 row **B-33**. The questions for you:
| Item | Ask |
|---|---|
| Offer preview | Our sender now fills `FileTransfer.preview` (present since 0e85a4b8, length-prefixed, an old reader skips it): ≤ 8 KB JPEG, ≤ 96 px, no metadata, photos only. Please confirm the extra ≤ 8 KB per photo header is fine for the stream, the offline storage and the push paths. The receiver bounds it (≤ 64 KB read, ≤ 8 KB accepted, SOF ≤ 256 px), re-encodes it in C# and shows it only for approved contacts with "Load pictures" on. |
| Photo auto-download | Opt-in (Privacy, default Off, its own setting: "Load pictures and GIFs" is about pictures from the web): photos ≤ 10 MB from approved contacts (never bot rooms; groups only with an approved sender) are accepted without a tap through the same accept as the Download tap. Limits: ≤ 4 in flight, ≤ 50 MB per chat per 24 h. Please confirm the limits, and that the accept signal to the sender (presence-like) is acceptable when the user opted in. |
| New verbs / pushes | `ixian:updateHelp` (C#-owned URL) · `ixian:hint:*` · `ixian:hintsoff` · `ixian:photoAutoDl` · `ixian:savePhoto` (C# resolves its own file) · `ixian:devflash` (dev only); pushes `setHints` · `setHintsOff` · `setPhotoAutoDl` · `paintAck` · `setOfferPreview` · `setFlashDev`; addFile arg 20. All exact-grammar, capability-gated, ignored by an older shell. |

## Session 20F addenda (2026-10-14, WALK #1407) — from the S20 Android log; Ixian-Core rows (yours), no change of ours

### ⚠ NIT (Ixian-Core) — `FriendList` logs the contact folder path when a contact file fails to load
Core `Streaming/Friends/FriendList.cs:611` (`loadFriends`): `Logging.error("Exception occured while loading contact {0}: {1}", acc, e)` —
`acc` is the contact's FOLDER path, and the folder name is the contact's wallet address, so the full address lands in the
shareable log (the same class as the `removeFriend` NIT above). Seen once on Android after a restart: an
`EndOfStreamException` on a truncated `account.ixi` (11:59:41). Two asks: (1) log a short form of the address (or none);
(2) is a truncated contact file a known state (an interrupted write)? The contact is skipped silently today.

### ⚠ BUG (Ixian-Core) — NullReferenceException in `PendingMessageProcessor.processPendingMessages()`
Seen once (Android, 12:10:22, Spixi S20 build) with no user action; the loop survived. The app has no stack beyond the
method name. Please check the null path (a pending message whose friend / stream was removed while it waited?).

### ℹ DEPENDENCY — the welcome slide now says "Post-quantum encrypted" (DECISIONS #1425, Damir 12:27)
True on `spixi2` (ECDH + ML-KEM-1024, `CoreStreamProcessor.cs:1919`); NOT true for a peer that falls back to `rsa2`
(RSA-4096, `:1618/1623`). Damir accepted the gap because old peers will be deprecated (#702). When `rsa2` is removed,
tell us — the claim then holds on every path. If `rsa2` must stay long-term, the welcome copy goes back to the #702 wording.

## Defaults batch addenda (2026-11-18, #1790–#1798) — App lock and Confirm payments On for new accounts, the lock delay of 1 minute (no Ixian-Core change, no wire change, no bridge change)

Damir's ruling #1750 (main chat). Each change has its own switch (#1478); OFF = the old path. Packets P79–P81.

| Change | What moves | Your read |
|---|---|---|
| A NEW or RESTORED account starts with App lock Off; the ON path is behind `DefaultAppLockOn` (P79; ruling 2558) | the switch is OFF by default (`DefaultsRules.appLockSwitch`: ON only in dev mode with a stored 1; a store build is always OFF). OFF: create and `applyRestorePrefs` remove `lockenabled` and write nothing for it (the fork's path). ON: they write `lockenabled = true` (a fixed value, C#) right after their `Remove("lockenabled")`; readers unchanged — an account with a stored value keeps it | check that no stored value turns the switch on outside dev mode, and that no other path makes an account real (we found two: create, restore) |
| Confirm payments On for a NEW or RESTORED account, Android / iPhone / Mac (P80, `DefaultPayConfirmOn`) | the same two sites write `paymentauth = true` where `paymentAuthSupported()`; `SPayments.cs` / `SConfirm.cs` byte-identical | the no-credential device: the native confirm alone stands (`SPayments.cs:631–633`) — never sent without it, never blocked for ever |
| The app-lock no-auth window 60 s on the phone and the Mac (P81, `LockDelayOneMinute`; OFF = 5 s) | the bound of `withinGrace` in `App.OnResume`; the cold start, the #500 re-stamp, the negative-age guard and Windows (10 min idle) unchanged | the security dial is Damir's; it changes for existing users with App lock On too |
| D-1 (inherited; fixed by P98) — a device with no screen lock and no fingerprint showed "Authentication Failed" before the password form at each app lock (`LockPage.SetResultAsync` treats `NotAvailable` as a failed prompt) | — | not a bypass; fixed behind `NoAlertNoCredential` (P98, the row "D-1 fixed" below); App lock is Off by default (P79, ruling 2558), so it concerns only a user who turns the lock on |
| ⚠ R1-1 (inherited mechanism, widened by the 60 s window) — the absence is measured on the local wall clock (`App.markBackgrounded`, `DateTime.Now`) | a person with the unlocked phone sets the time back to 0–60 s after the stamp and opens Spixi without an auth; the stamp is put back after each failed try | exists at the fork point (5 s). A fix needs a sleep-counting clock (Android `SystemClock.ElapsedRealtime`) as a second measure — platform code; Damir decides (#1796) |

## Voice fix addendum (2026-11-23, #1900–#1906) — the Windows "Illegal Instruction" end is a debugger fault; one inherited codec behaviour (no Ixian-Core change, no wire change, no app change)

| Finding | What we found | Your read |
|---|---|---|
| The walk build of 2026-11-23 ended with `0xc000001d` ("Illegal Instruction") on Windows — first read as "a peer's voice message ends the app" | NOT the voice decode and NOT the processor: the WinUI dispatcher (`CoreMessagingXP!DispatcherQueue::DeferInvokeCallback`, the main thread) calls through a stale or invalid queued-callback target and lands on data (three ends at addresses with the same low bits `…086F`, one at `…095B`; consistent with a use-after-free, inferred). In every observed run it came with the Visual Studio debugger attached and never without it: with very frequent garbage collections F5 ended 3 of 3 runs (Hot Reload and XAML Diagnostics off did not change it), no-debugger runs 0 of 3 (the longest 5 minutes; the variable set in one of them, expected in one, not known in one); a random fault, so that is evidence, not proof. Evidence: `docs/voicefix-mechanisms.md` | nothing to do in the app; if you meet the same stack in a crash report from a user, that would contradict this finding — tell us |
| ⚠ inherited — `Concentus` 2.2.2 (the fork point's version) first tries a native opus library: on Windows `LoadLibraryExW("opus.dll")` with `LOAD_LIBRARY_SEARCH_DEFAULT_DIRS` (the folder of the process's executable, System32, `AddDllDirectory` folders; `Native/NativePlatformUtils.cs:854`), then a copy from `<current directory>/runtimes/<rid>/native/` into the current directory (deleting an older copy there; `:248`, `:251`, `:278-283`) loaded by `Native/NativeOpus.cs:19`; on the Mac / iPhone `dlopen("libopus.dylib")` and on Android one `dlopen("libopus.so")` by leaf name (`:756-758`, `:945-951`; `:218-232`, `:744`, `:895-905`); only then the managed decoder (source `lostromb/concentus` @ `6c2328d`; details `docs/voicefix-mechanisms.md` § 7) | Spixi references no `Concentus.Native`. Windows: the managed decoder runs unless an opus library is placed in the executable's folder or below the current directory. Mac: whether a foreign `libopus.dylib` could load is not verified (a hardened, library-validated build refuses one). **Android API 23** (Spixi's minimum until P170; now API 24, so this case is gone; the linker refuses non-NDK platform libraries only from API 24): the `dlopen` may resolve the system's own libopus with no placed file, so a peer's voice packets would reach that device's native decoder — not verified (check: the type `OpusCodecFactory.CreateDecoder` returns on an API 23 emulator). **Widened by us:** our voice messages (#1208) add a new moment for the first codec call — opening a chat that holds a peer's voice message — where at the baseline it came only with a call or a recording | your call: `OpusCodecFactory.AttemptToUseNativeLibrary = false` once at start-up closes every route (one line; not made by us — the main chat decides whether it becomes ours, Q-3) → **now ours** (ruling #1844 (3) on #1905; built by `fixb5`, #1995; see the update below the table) |

**Update 2026-11-26 — the Opus line is ours (`fixb5`, DECISIONS #1995, packet P103, switch `OpusManagedOnly`).** `Spixi/VoIP/OpusDecoder.cs` `useManagedOnly()` sets `OpusCodecFactory.AttemptToUseNativeLibrary = false` right before each of the only two factory calls (`OpusDecoder.start`, `OpusEncoder.start`), so the setting holds before the first decoder or encoder on every platform and thread; Concentus 2.2.2 checks the flag before its native probe on every Create. Switch: absent = ON; a stored 0 acts only in developer mode; OFF = the base (the property is never written). Evidence: CSH `OpusManagedTests`, pin `pins-fixb5/f-opus-managed`, a scratch proof with the upstream source (P103); walked on Windows and Android (WALK #1967: W-1 "voice plays; no opus module loaded"). With the switch ON the inherited native route of the row above is closed on every platform by the upstream check, the Android API 23 case included (read in the source; not run on an API 23 device). Your read: P103 — that the two call sites are the only factory calls, and whether the switch may go at stage 2 (the setting then stays unconditional).

**Lock batch addenda (`lockb`, 2026-11-23, DECISIONS #1915–#1934; packets P97–P99).** Each change has its own switch (`LockbFlags`); all three OFF = the rows above.

| Change | What moves | Your read |
|---|---|---|
| The Android pause lock holds its form until the prompt (P97, `HoldWhileDeferred`) | two values of the EXISTING push `setAuthPending` that every shell already ignores (`'True'` hold with no belt, `'1'` hold + the 3 s belt); `App.OnResume` / `releaseDeferredAuth` / `dismissPauseLock` call `LockPage.promptWindowOpens()` / `releaseHold()`; the pause lock pops with no animation | a display change only: the lock page stays on the stack, nothing unlocks; check that every return (with and without a stop — MAUI raises `Application.OnResume` only from `OnRestart`) ends in the prompt or the form |
| D-1 fixed (P98, `NoAlertNoCredential`) | `SetResultAsync`: no alert for `NotAvailable` / `Denied`; the form as before | not a bypass; every other status keeps the alert |
| R1-1 fixed on Android (P99, `SecondClock`) | the absence must ALSO be inside the window on `SystemClock.ElapsedRealtime` (twin stamps; an override that can only turn "inside" into "outside") | only more locks; iPhone / Mac keep the wall clock (a question, #1921); the own-intent return is still on the wall clock (inherited, #1920) |

## Idle fix addendum (2026-12-07, #2351–#2356) — the unobserved-exception handler writes less and never forces a disk write (no Ixian-Core change, no wire change, no bridge change)

| Item | Where | Verdict |
|---|---|---|
| With its own switch `UnobservedFlags.RateLimit` ON (key `flagUnobservedRateLimit`, absent = ON, a stored 0 acts only in dev mode; a Developer row), `TaskSchedulerOnUnobservedTaskException` no longer calls `Logging.flush()`; the first exception of a 10 s window is logged in full as before, the others are counted, and the next exception after the window writes one count line (fixed words and a number). OFF = the old two calls. | `Spixi/App.xaml.cs:1598` (the body: one call), `Spixi/Utils/UnobservedLogRules.cs` (pure), `Spixi/Utils/SpixiFlags.cs` `UnobservedFlags` | ours, safe — packet [P139](be-review-pack/P139-unobserved-log-rate-limit.md). What you lose with it ON: the full text of every exception after the first one of a 10 s window, of ANY kind — the rule does not compare exceptions (their count stays) — and the forced write (lines queued at an end of the process that bypasses the managed crash handler, bounded by the log thread's own flush about every 2 s; a managed crash still flushes in `CurrentDomainOnUnhandledException`, unchanged). The cause (Core's abandoned connect task, `Network/NetworkClient.cs:98`) stays a Core ask. |
| The chat page's boot spinner turns 8 times and stops (a fresh copy turns again at attach). | `src/shells/chat.html` | no C#, no verb, no key, no log line: a page change only (not a security item; listed so that the batch is complete here). |

## Background pause addendum (2026-12-07, #2361–#2371) — Android pauses your two client managers in the background (no Ixian-Core change, no wire change, no bridge change)

Damir's rulings #2335 (3), #2337 (4), #2341 (main chat). One switch (#1478), `NetPauseFlags.Pause` (`flagNetPause`), **default OFF** (default ON only after the payment guard of #2369); OFF = the old path in the lifecycle handlers (a build still reads the switch once, runs one transfer stamp and the Developer row's read). Packet P140; Core asks NETPAUSE-1 … 4 in `docs/be-review-pack/core-asks.md`.

| Change | What moves | Your read |
|---|---|---|
| The network pause on Android (P140) | 10 s after the activity's `OnPause` (or after a process start with no activity), with no call and no file transfer: `CoreConfig.requestPresenceTimeout` / `requestPresenceForcedTimeout` saved and set to `int.MaxValue`, then `NetworkClientManager.pause()` + `StreamClientManager.pause()`; each 10 s while paused, a client that came back is paused again; at `OnResume` both `resume()` and the two gates back, before the old `wakeReconnectLoop()` ×2 + `forceSendKeepAlive` | the send path: in the background a message, a receipt or a call ring goes by push, over a socket Core reopens (the sweep closes it within 10 s), or waits for the reopen (nothing is dropped; P140 lists each case with its line); please check the internals in P140's question (a `connectTo` in flight during `isolate()`, a `pause()` during a manager's `start()`) |
| ⚠ A payment right after a return (#2369) | the relays of a new transaction come from the connected clients with a hello (`Node.cs:1563`); right after the undo the list can be empty and the transaction is sent to nobody (your resend too: an empty list, `TransactionInclusion.cs:1141-1155`), while the page says sent | inherited (the same after any freeze > 10 s); the pause makes it common, so the switch stays OFF until a fail-closed guard exists (its own batch) — Core ask NETPAUSE-4 |
| Not used, on purpose | `NetworkUtils.isolate()` (it restarts `NetworkServer` with a 1 s sleep), a stop / start of the pending-message processor, any change of `Node.pause/resume/stop` | — |

## Add again addendum (2026-12-09, #2416–#2430) — the legacy repair "delete the contact, add it again" in one tap on the Add contact card (no Ixian-Core change, no wire change, no new verb)

Damir's rulings 2349, 2386, 2389 ("One button: delete + add"). One switch (#1478), `AddAgainFlags.On` (`flagAddAgain`, absent = ON, a stored 0 acts only in dev mode; a Developer row); OFF = the base: the card shows only "View contact" and a request for a known contact gets the base's answer. Packet P143.

| Change | What moves | Your read |
|---|---|---|
| "Add again" (P143) | after a NATIVE confirmation (`SConfirm.askAsync`: "Add (name) again? The chat history with (name) on this device is deleted. Spixi then sends a new contact request."), C# runs, for a known, approved (or request-sent) normal contact, the app's own Remove of a contact (`SContacts.removeContact`: your `FriendList.removeFriend` — history file, avatar, entry, stored contact — and the per-contact clears) and then YOUR calls of the base's re-add of a deleted contact: `addFriend(Normal, RequestSent, …)`, `save`, `SRequestIgnore.remove`, `StreamProcessor.sendContactRequest`, the request-sent marker; the open conversation of the removed entry is closed. No key and no handshake field is written; the other side answers the new request as it answers any request | what is new is only WHO may start it (a button the page shows when C# offers it; the existing `ixian:request:`; C# finds the contact from the address; nothing before a native "yes") and the group check BEFORE the remove (`SContacts.sharedGroups`: a group participant changes nothing). A hostile script in the Add contact WebView can at most open the native confirmation for a real contact; a user who confirms a dialog he did not ask for loses that contact's chat history on this device. The limits (the offer's lifetime, what stays bound to a removed entry) are in P143 |

## Push opt-out addendum (2026-12-09, #2431–#2439) — with the push provider Off, the Android app sends OneSignal's opt-out request itself (no Ixian-Core change, no bridge change, no switch)

Damir's rulings 2393, 2395 (main chat, 2026-12-09). A fix of our own switch P2 (#708), no flag (#1321). Packet P144. Android only; the iPhone code is not changed (its Off calls `OptOut()` on a live SDK and withdraws no consent: the Apple walk checks it).

| Change | What moves | Your read |
|---|---|---|
| The unsubscribe is sent by the app (P144) | At the switch Off: `OneSignal.ConsentGiven = false`, then ONE `PATCH https://api.onesignal.com/apps/<app id>/subscriptions/<subscription id>` from our `HttpClient` (body: `type`, `token`, `enabled:false`, `notification_types:-2`; a fixed User-Agent; no redirect, no cookie), then `OptOut()` (local); the proof = the server's answer, stored as `notif_push_unsub_done`. Owed and tried again at the first `initialize()` of a process and at a connectivity change until proven. `Spixi/Platforms/Android/SPushService.cs` (`applyPushProviderPreference`, `sendUnsubscribeIfOwed`), `Spixi/Utils/PushUnsubRules.cs` | A request to a third party after the user said Off: Damir ruled the one call. It carries nothing that OneSignal does not normally hold but the IP address (P144 "Known limits": a changed FCM token). Check that your OneSignal app has no identity verification (else the server answers 401 / 403 and the walk shows it) |
| On calls `OptIn()` always | was only when `isInitialized` | none |
| ⚠ Found, not changed | The OneSignal SDK's gate refuses only requests with a method: with consent withheld (the switch Off; a fresh install before onboarding) its GET requests still go out (`android_params.js?player_id=<subscription id>` at every start; the feature-flag GET) | The options (accept and correct the claims / do not initialise the SDK while Off, which changes #493) are Damir's question Q-1; your view on #493 is wanted |
| Not touched | the decision code of an incoming push, `registerEarly`, the Settings verb and its caller, `Node.cs` | — |

## Message-not-opened addendum (2026-12-13, #2449–#2460) — the app stores nothing and sends no receipt for a message Core could not decrypt (no Ixian-Core change, no wire change, no bridge change)

Damir's rulings 2333 (1), 2403, 2404 (option C of the research `rekeyres`). One switch (#1478), `OpenFailFlags.On` (`flagOpenFail`, absent = ON, a stored 0 acts only in dev mode; a Developer row); OFF = the base. Packet P145.

| Change | What moves | Your read |
|---|---|---|
| The failed decryption (P145) | after your `base.receiveData`, `encryptionType != none && originalData == null` (your `StreamMessage.decrypt` sets `originalData` only on success) → the app's `receiveData` returns before its switch: no `Node.addMessageWithType` under the packet's id (the redesign stored an EMPTY row there since 2026-08-28, which also blocked a later readable copy as a duplicate), no `sendReceivedConfirmation` from the app's chat case (the false "delivered"), and so no `msgRead` for it (the false "read"); for a known, approved, normal 1:1 contact ONE local row "A message could not be opened." under a fresh 9-byte id (reserved: a peer's chat with such an id is dropped), with a notification and an unread mark; none while it is the chat's newest row | your `receiveData` still goes on with the ciphertext and still sends its own receipt for a random type (`CoreStreamProcessor.cs:915–:933`, `default`): about half of the failures still confirm on the sender's side, readable when our record of the sender is below status 3 or on protocol 0. **Core ask:** return on a failed decryption for every friend (not only `Temporary`, `:735–:756`) and send no receipt — today `msgDelete` and `msgReaction` also act on the undecrypted payload; refuse an encryption code outside the enum (today it is read as plaintext, `:766` tests only `none`); a size limit before `ReadBytes` in `SpixiMessage(byte[])`; keep `originalData` set exactly when `decrypt` succeeded, or expose the decrypt result (the app depends on it). Asks OPENFAIL-1 to 4 in `core-asks.md` |
