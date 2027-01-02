# P188 · SPIXI NEXT: A SECOND APP BESIDE SPIXI, FOR A PUBLIC TEST (batch next1)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (two apps with an account each on one device) | none: no password, key, seed, signing or payment code. Where the password lies changes for Spixi Next on Windows only | none (no verb, no push) | the build property `SpixiNext`; without it nothing changes | 5 min |

**Look here first:** `Spixi/SpixiNext.targets` (ids, folders, the gate, the Windows manifest) · `Spixi/Meta/AppEdition.cs` (each difference in C#).

`-c Release -p:SpixiStoreRelease=true -p:SpixiNext=true` builds the same code as a second app, for Android and Windows (the iPhone: P189). `Spixi.csproj` imports `SpixiNext.targets` only when the property has a value, so a build of Spixi reads nothing of it.

## 1 · What differs
| | Spixi | Spixi Next |
|---|---|---|
| App id | `com.ixilabs.spixi` | `com.ixilabs.spixi.next` |
| Name: under the icon, window title, Task Manager | Spixi | Spixi Next. In the pages the name stays Spixi; About shows "Version Spixi-Next-0.9.22" |
| Version code (Android) | `ApplicationVersion` | `SpixiNextBuild`, a count of its own |
| Windows: the account | `Documents\Spixi` | `Documents\Spixi Next` |
| Windows: Preferences and SecureStorage (the wallet password) | `%LOCALAPPDATA%\Ixian\com.ixilabs.spixi\Settings` | `%LOCALAPPDATA%\Ixian\com.ixilabs.spixi.next\Settings` |
| Windows: the page store | `%LOCALAPPDATA%\Spixi\WebView2\<id>` | `%LOCALAPPDATA%\Spixi Next\WebView2\<id>` |
| Windows: the key of the one window | `SpixiDesktopApp` | `SpixiNextDesktopApp` |
| An old `Documents\spixi.wal` | moved into the account folder | left alone: both apps see that folder, and the file is the one of Spixi |
| Update check (`spixi-update.txt`) | yes | no request and no card: the file holds the version of Spixi |
| The question for a rating | yes | no. "Rate Spixi" in About opens the Play page of Spixi Next |

- **The settings folder on Windows needs more than an app id.** MAUI names it from the package manifest, also with no package, and `Package.appxmanifest` has a fixed name that wins over `ApplicationId`. Spixi Next has a manifest of its own, `SpixiNext.package.xml`; the build stops when another id reaches it.
- **On Android the folder keeps the name Spixi.** It is in the private storage of each app, and the backup rules name it: with another name there, the chats would go into the backup of the phone.
- **Shared on the device, on purpose:** Android keeps saved photos of both in the gallery album `Pictures/Spixi` (each app touches only its own entries). On Windows both read a hand-made `ixian.cfg` in their start folder, which can name another data folder: each app is started from its own folder.
- Output folders of its own (`obj\Next`, `bin\Next`): MAUI makes the manifest again only when a source file is newer, so a shared folder could give one app the id of the other.

## 2 · What both share on the network
| | Shared | What it means |
|---|---|---|
| Node list, relays, start block, price file | the same | one network: an account of one app writes to an account of the other |
| Version text to the nodes | `spixi-0.9.22` from both | the network cannot tell them apart. If you want to see the test apart, it is one line in `Node()` |
| Push server `ipn.ixian.io/v2` | the same, by address | two accounts, two addresses: nothing mixes |
| OneSignal app id | the same | both apps are devices of the one OneSignal app; each signs in with its own address |
| The same account in both apps | possible by a restore, **not safe** | both take messages off the push server and both answer: a message can land in one app only. The testers must make a new account |

## 3 · The gate
`SpixiNextGate` stops the build, before the strip, when: the value is no boolean word · the property comes from the environment (on a Mac or Linux in one of five spellings; MSBuild takes any) · the word `SPIXI_NEXT` came in by hand · the target is not Android, Windows or the iPhone · the configuration is not Release · `SpixiStoreRelease` is not true · a developer addition is in · the version code is no whole number · the app id, the word or the version code at the end is not the one of Spixi Next.

## 4 · Checks
Pins `pins-next1/a-edition` (n1 to n8) · csh `AppEditionTests` · by hand with `dotnet`: `pins-next1/eval.mjs` (values of the four targets, 15 cases of the gate, `AppEdition` compiled for seven builds; `--base` compares ten builds without the property with the base: 20 properties and the item lists of the project are equal, but for the new files that no build packs; MAUI itself is not loaded there) · `pins-next1/breaks.mjs` · `scripts/device/spixi-next.ps1` reads the built files: app id, folder, developer words, pages, names of providers and permissions, signature (the names of providers and the code of an Android build from the output folder of the same build, the rest from the package). It builds only from a clean commit and writes down the state of Ixian-Core.
⚠ Not built as an app in the cloud: the first build is the script on the PC.

## Questions for BE
1. Is a public test with the real network, the real relays and the real push server fine for you? It is the same load as more users of Spixi.
2. Should the nodes see the test apart (another version text)?
3. Does anything on your servers depend on the app id?
