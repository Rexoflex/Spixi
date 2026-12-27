# P147 · THE SWITCH "INSTANT DELIVERY VIA ONESIGNAL" IS OUT OF V1: ITS OWN RELEASE SWITCH, DEFAULT OFF — NO ROW, THE PUSH PREFERENCE READS ON FOR EVERY ACCOUNT (batch fixb7, item 3; switch `PushRowFlags.On`, `flagPushRow`)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM — privacy: with the switch OFF (every release build) the app uses OneSignal on Android and iPhone for every account, as the legacy app does; a phone whose STORED value is Off (a tester) gets push again after the update, without a question, and its device is opted in again at the push start. The stored value is not deleted. The Settings page shows no row, so the PAGE makes no promise that the app does not keep; the in-app privacy policy still describes the row (OPEN, #2467) | none | none (no new verb, push, cap name or key; the cap `pushProvider` is withheld; the verb `ixian:notifPushProvider:` is refused) | `PushRowFlags.On` (`flagPushRow`), default OFF; a stored 1 acts only in dev mode | 7 min |

**Look here first:** `Spixi/Utils/PushRowRules.cs` (new, pure: the state table in its head) · `Spixi/Meta/SNotificationPrefs.cs`
(`pushProviderEnabled` reads `PushRowRules.preference(PushRowFlags.On, pushProviderStored)`) · `Spixi/Pages/Settings/SettingsPage.xaml.cs`
(the cap and the seed under `capGiven`; the verb's first line refuses under `verbTaken`) · `Spixi/Platforms/Android/SPushService.cs`
`initialize()` and `Spixi/Platforms/iOS/SPushService.cs` (the permission continuation): the start rule `optInAtStart` calls the
existing `applyPushProviderPreference()` · `Spixi/Utils/SpixiFlags.cs` (`PushRowFlags`; the absent value of the Developer row).

**Since pushfreeze (P171):** on Android the start rule and the switch run on the push worker, in the same order; the rule itself is unchanged.

**DECISIONS:** #2463, #2464 (this item) · ruling 2405 (Damir 2026-12-13: the switch is out of the release version; quoted in
the session prompt, not in the repo) and the main chat's proposals (a)–(e) that Damir's "Ready" confirmed · #708 (P2, the
push provider switch: its row leaves the release build) · #2431–#2439 (P144, pushoff: its code stays, unreachable while
the switch is OFF) · #1478 (own switch, the old path = the fallback).

## Why
The walk of train 6 showed that P144's unsubscribe does not work on the Galaxy A52s (four runs: `push unsubscribe owed, not
sent`, no request, a push still came with the row Off). Damir: one signal toggle stays out of the release version; a later
version brings the row back when the unsubscribe is proven (`n-20261213-push-unsub-not-sent`).

## The state table
| Switch | Stored value | Start (`initialize`) | The verb from a page | The Settings row |
|---|---|---|---|---|
| OFF | On / none | the preference reads On: consent given, the permission asked — the default path of the base, unchanged | refused: nothing stored, applied or echoed; one fixed log line | no cap, no seed, no row |
| OFF | Off | the preference reads On; the existing On path opts the device in again (Android: after the consent block; iPhone: after the SDK start). No unsubscribe is owed, so P144's request cannot start | refused | no row |
| ON (dev mode only) | any | the base behaviour whole: the stored value decides; the Off path and P144 as at the base | stored, applied, echoed | the row as at the base |
| any | any | Windows / Mac: no push provider, nothing changes | — | — |

## What the app does differently, plainly
- A release build never shows the row and never stores a new value for it.
- A tester phone with a stored Off: the stored value is never rewritten, so the start rule runs at EVERY process start
  (not only the first after the update): Android logs `push provider ON (P2)` once per start (the On path) and OneSignal's
  SDK queues its subscription update with `enabled` true (when the OS permission and a token exist); the iPhone opts in on
  the main thread after the SDK starts (only when the permission request succeeds). On Android that call clears
  `pushUnsubDone` and counts `switchUses` (harmless: with the preference On no unsubscribe is owed).
- The refusal log line: `SettingsPage: push provider verb refused, the row is out of this build` (fixed words; no id, no value).
- The state line of every start: `[FLAGS] pushrow on=0|1`.

## Known limits
- The legal texts still describe the row (`docs/legal/privacy-policy.md` § 4.4 "Turning it off", the bake in
  `src/components/legal-docs.js`, `PRIVACY_HELD_SUMMARY`): Damir's ruled copy, not changed by this batch (#2467: his question).
- iPhone: the start rule sits on the SUCCESS branch of the permission continuation (after `isInitialized = true`); a
  permission request that faults or is cancelled skips it, and the next start tries again. A refused permission is a
  success with `false`, so the rule runs then (review round 1, C-1).
- Android: the start rule calls the On path (`OptIn()`) on the node-start thread BEFORE `RequestPermissionAsync`; with the
  OS permission not granted, OneSignal's `OptIn` may ask for it too — one prompt or two is not known (no device run; the
  base Settings On path had the same two asks in the other order). The walk card A-BUILD runs on a phone with the
  permission granted (review round 1, C-2).
- ⚠ C# UNCOMPILED here: `SettingsPage.xaml.cs`, `SNotificationPrefs.cs`, both `SPushService.cs` (the app build compiles them;
  the harness compiles `PushRowRules.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`).

## Tests
- `scripts/csh/PushRowTests.cs`: 12 tests — every rule and every row of the state table, the read once, a store that throws, the
  Developer row's absent value.
- `scripts/pins-fixb7/c-cs.mjs` (source text, its limits in its head): the cap, the seed and the refusal before any store /
  apply; the getter and the one read of the key; both start-rule call sites; the switch block, the `[FLAGS]` line, the tenth
  row, `NOT_AUTO`. `c-row.mjs`: the BUILT Settings page shows no OneSignal row without the cap (Android and iPhone UA).
- `scripts/pins-fixb7/breaks-c.mjs`: 37 deliberate breaks, each red for exactly its row or test.
- `pins-pushoff/*` stay green: a-cs re-based for the new getter (a7 also holds the stored property with the key and default
  TRUE), two base hashes, the held `initialize()` text and `applyCount` (Android 2 → 3, iOS 2 → 3: the start rule).

## Your read
Is "opt in again at the start for a stored Off" acceptable for testers, given that the row comes back later? The other
choice (leave a tester opted out until dev mode is used) breaks Damir's proposal (d).
