# P79 · A NEW OR RESTORED ACCOUNT STARTS WITH APP LOCK OFF; THE ON PATH IS BEHIND A SWITCH (batch defaultsb item 1, batch applockoff)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| NONE in a store build (the default is the fork's behaviour: App lock Off); LOW for the ON path (dev mode only); an existing account is not touched | no key, no password; the stored wallet password (L8, `WalletPassStore`) is not changed | none: no verb, push, argument, cap, `spixi.*` key; +1 int pref `flagDefaultAppLockOn`; +1 fixed log line `[DEFAULTS] new account: applock=<0\|1> pay=<0\|1>` (shared with P80) | `SpixiFlags.DefaultAppLockOn` = `DefaultsRules.appLockSwitch(dev, stored)`: **OFF by default** (absent = 0); ON only in dev mode with a stored 1 — a store build is always OFF. OFF = the fork's path: the key is removed | 4 min |

**Look here first:** `DefaultsRules.appLockSwitch` and the three App lock lines of `SpixiFlags.init` (the local starts 0,
the read `Get(DefaultAppLockOnKey, 0)`, the compute), then `DefaultsRules.writeNewAccount` (`Spixi/Utils/DefaultsRules.cs`) and its two callers in
`Spixi/Pages/Launch/LaunchPage.xaml.cs`: the create body (directly after `Preferences.Default.Remove("lockenabled");`,
inside `if (Node.generateWallet(pass))`) and `applyRestorePrefs` (directly after its `Remove("lockenabled")`).
`App.isLockEnabled()` now returns `DefaultsRules.lockEnabledStored()` — the same body, moved.

**DECISIONS:** #1750 (Damir, main chat) · ruling 2558 (Damir, main chat: the default is Off; it replaces pick S1 of
#1750) · #1312 · #1478 · #1640 · batch defaultsb #1790, #1791, #1794 · batch applockoff #2611.

## What changed and why
- **The default: Off.** A new or restored account starts with App lock Off (the key `lockenabled` stays absent), as in
  the fork. The user turns the lock on in Settings › Security & privacy. Why (ruling 2558): on Android a new user met
  the password form of the lock after a declined permission dialog and read it as "I have to log in again". Confirm
  payments On (P80) and the lock delay of one minute (P81) are not changed.
- **The ON path, behind the switch.** Two statements, one per path where an account becomes real (create; restore —
  the account zip and the bare wallet file both run `applyRestorePrefs` after the wallet VERIFIED, the A-13 boundary),
  call `writeNewAccount(SpixiFlags.DefaultAppLockOn, …)`. With the switch ON (dev mode and a stored 1 only) it writes the
  FIXED `true`; with the switch OFF it writes nothing for the lock. No WebView value reaches the call. A wrong restore
  password returns before `applyRestorePrefs`: it writes nothing. "Delete account" clears every preference.
- **An existing account.** It keeps its stored value: an account with `lockenabled = true` keeps its lock at an update.
  A create or a restore on the device removes the key first (the fork did the same), so the new account is Off.
- **Readers unchanged.** Every reader of `lockenabled` (`App.isLockEnabled` and its callers, `SettingsPage.onLoad`) still
  reads an absent key as Off. No start, update or migration path writes it (pin `d3`).
- **Unlock fallback.** A device with no screen lock and no fingerprint: Plugin.Fingerprint returns `NotAvailable`, the
  lock shows the Spixi password form; `doUnlock` verifies against the wallet FILE (`LockPage.xaml.cs:485`). Windows: the
  form only (WinUI skips the prompt). D-1 (inherited): such a device showed an "Authentication Failed" alert before the
  form at each lock (#1794); fixed behind `NoAlertNoCredential` (P98).

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A store build turns the lock on for a new account | `appLockSwitch` = `devMode && stored == 1`; the read's absent value is 0 | csh `init_app_lock_on_only_in_dev_mode_with_a_stored_one`, `create_with_the_default_lock_absent_pay_written`; pin `d10`, `d11` |
| An existing account is locked by an update | no reader changed; only the create and restore sites write | csh `lock_absent_reads_off`; pin `d3` (no new writer of `lockenabled`) |
| A WebView sets the default | the call takes only switch values, a platform predicate and a C# constant | pin `d1` (exact call text), `d9` (no bridge word in the rules file) |
| A failed restore changes the lock | the write sits inside `applyRestorePrefs`, which runs only after the verify | `docs/defaultsb-mechanisms.md` § 1; pin `d2` (LaunchPage = the base + two lines) |
| A write throws and the create stops | each write has its own `try`; the type name only is logged | csh `a_failed_write_does_not_escape` |
| Switch OFF is not the old path | `writeNewAccount(false, …)` writes nothing; the caller's `Remove` stays | csh `switch_off_*`, `create_with_the_default_*`; pin `d11` (start value `false`) |

**Side effects (facts), when the user turns the lock on:** Android 13+ hides the recents screenshot while App lock is On
(#461, legacy). The spare chat page is not kept over a short sleep with the lock on (`keepSpareAtSleep`, perfb1 P-11,
legacy rule). ⚠ C# UNCOMPILED: `SpixiFlags.cs`, `DefaultsRules.cs` (Windows compiles in `redesign-ci`; Android in
Damir's build).
