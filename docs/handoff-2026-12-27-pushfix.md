# Handoff — pushfix, 2026-12-27

## 0 · State
- `work/pushfix` on `work/train8` @ `5edb05d4`. DECISIONS #3171–#3174 (#3175–#3180 stay empty) · L465 · packet P176. No switch, no verb, no push to a page, no new text key; the privacy policy changed.
- **C# UNCOMPILED by the app's project:** `SPushService.cs` (Android, iPhone, Mac, Windows), `SNotificationServiceExtension.cs`, `SPushPrefsShare.cs`, `NotificationService.cs`, `SpixiPushGate.cs`, `SNotificationPrefs.cs`, `PushSignOffRules.cs` (new), `Node.cs`, `LaunchPage.OldAccount.cs`, `SettingsPage.xaml.cs`; and a new package version in two projects.
- Numbers: one full smoke: 8579 of 8600 rows green. The 21 red rows were stored values and texts of older checks (the bridge contract file, the project file of `macsign`, two source texts) and one habit in the new pin module; each is mended and its module or block is green alone; the full run was not repeated, so there is no line "smoke test CLEAN" yet · CSH `pass=1465 fail=0` · app C# code lines 67,440 (+98) · switches 70 · `size-check` PASS · `gate-diff` MISSING 0. Review: `docs/review-brief-pushfix.md` § 3.

- Deliberate breaks, as planned: `pins-pushfix` 46 of 46 · `pins-pushfreeze` 40 of 40 · `pins-fixb8` 21 of 21 · `pins-macsign` 11 of 11 · `pins-pushoff/breaks-a` 166 of 171 and `pins-fixb7/breaks-c` 32 of 37. Six of those ten had old search texts or key names: mended, and green when run alone. Four are older than this batch, which does not touch their files: t1 (`pins-pushoff`: a later test also turns red), x13, s13, s20 (`pins-fixb7`: the text to break has moved).

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| OneSignal .NET 6.2.3; licences and the list of parts | two `.csproj`, `Resources/Raw/licenses/`, `docs/legal/third-party-*` | #3171 |
| The SDK starts only with an account; no page and no number of the provider; our own words for a push with no sender; our own permission question | `SPushService.cs`, `SNotificationServiceExtension.cs`, `SpixiPushGate.cs`, the manifest, `Info.plist` | #3171 |
| Delete account: the lock, Android's sign-off, the next account | `forgetAccount`, `signOff`, `signOn`, `setTag`; `PushSignOffRules.cs`; three marks in `SNotificationPrefs.cs` | #3172 |
| The privacy text | `docs/legal/privacy-policy.md` and its baked copies | #3173 |
| Tests | `PushFixTests` (8), `scripts/pins-pushfix/` (`a-cs` in the smoke; `account-run.mjs`, `breaks.mjs` by hand) | |

## 2 · For whoever comes next
- **After an edit of Android's `SPushService.cs`:** `node scripts/pins-pushfreeze/push-run.mjs` and `node scripts/pins-pushfix/account-run.mjs`, both with `--sdk` = a checkout of the SDK's .NET source at the version of the project.
- **Another package version:** read the names in `PushSignOffRules.cs` again in the source of its Android part (pin p7 turns red until then), and count the classes of P176 § 1 again.
- **A new way to create, restore or open an account:** `SNotificationPrefs.accountDeleted = false;` stands right before `IxianHandler.addWallet` (pin p6).
- **A new step of `wipeEverything`** goes before `SPushService.forgetAccount()`: that call is the last one, because it writes marks into the emptied preferences.
- `SpixiPushGate.cs` is built with nullable warnings as errors, and the C# harness does not see them (its project turns them off): compile it alone with these two settings after an edit.
- The joined files of other branches: `pins-pushoff/a-cs` holds `Node.cs`, `SettingsPage.xaml.cs` and the iPhone's `SPushService.cs` by hash; `pins-defaultsb/a-defaults` holds `SettingsPage.xaml.cs`.

## 3 · Owed
The walk `docs/walk-pushfix.md` (six cards for the A52s, two for the iPhone later) · the first compile · a lawyer for § 7 and § 10 of the privacy policy · the last words of the policy and its date line (Damir) · the answer to the question in P176 § 6.
