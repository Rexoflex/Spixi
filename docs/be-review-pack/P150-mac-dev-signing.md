# P150 · MAC: OPT-IN DEVELOPER SIGNING, SO THAT THE PASSWORD STORE CAN WRITE (batch macfix2, item 2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (build settings; a build without the property is the build of before) | the wallet password can be stored in the Keychain by a signed build (the code is P24, unchanged) | none | none possible: a signing setting acts at build time. The build property `SpixiMacSign` is the opt-in (ruling 2546 (1), the exception to #1312 / #1478) | 3 min |

**Look here first:** `Spixi/Spixi.csproj` (the group "Mac signing, opt-in" and the target `SpixiMacSignGate`),
`Spixi/Platforms/MacCatalyst/Entitlements.Dev.plist`; the status word: `S16PassRules.addStatusWord`, `WalletPassStore.secureSet`.

## What and why
A Mac Catalyst app has only the data protection keychain (Apple TN3137), and that needs an access group from an entitlement which a
provisioning profile authorizes. The Mac build is signed ad hoc with no entitlement, so `SecItemAdd` refuses (LIKELY
`errSecMissingEntitlement`). `-p:SpixiMacSign=dev` sets the certificate "Apple Development", the profile "Spixi Mac Development" and the
entitlements file. Any other value stops the build (MSBuild compares without letter case: `DEV` is `dev`). The store and sandbox builds are not part of this batch.

**What the entitlement opens:** `keychain-access-groups` with the ONE group `$(AppIdentifierPrefix)com.ixilabs.spixi`, the app's own.
No other app is in that group; another app of the team could be given it only by its own entitlement and profile. No sandbox key, no
`get-task-allow` and no network or device key is in the file.

**The status word:** the Mac error line said `[L8] write failed (Exception)`. On the Mac it now names the Keychain status
(`MissingEntitlement`, …) when MAUI's text is exactly `Error adding record: <name>` and the name is in a closed list of 11
`SecStatusCode` names. The message text itself is never logged. The same word can stand in `[L8] migrate kept plaintext (…)`. No switch: a fixed word in an existing error line (#1321).

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A plain build gets the entitlement | the group needs the property; no file with the name `Entitlements.plist` (MAUI gives that one to every Mac build) | pins `macsign` a1, a2; `pins-macsign/eval.mjs` (15 cases in MSBuild) |
| The iOS signing changes | the project without the two new blocks is the base project | pin `macsign` a3; `eval.mjs` |
| A typo builds an unsigned app that looks signed | the target stops every other value | pin `macsign` a2; `eval.mjs` |
| The profile lacks the entitlement | the .NET 10 SDK gives only a WARNING (7139 / 7140) | walk card M-SIGN counts them |
| The password or a message reaches the log | the function returns a name of its own list, or null | csh `AddStatusWordTests`; pin `macshare` a5 |

⚠ C# UNCOMPILED (Mac): `WalletPassStore.cs`. Walk: P-PROFILE, M-SIGN, C1-1 to C1-4.
