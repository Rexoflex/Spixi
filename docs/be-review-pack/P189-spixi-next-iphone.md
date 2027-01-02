# P189 · SPIXI NEXT FOR THE iPHONE: IDS, EXTENSION AND SIGNING OF ITS OWN, FOR TESTFLIGHT (batch next2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (two apps with an account each on one phone) | none: no password, key, seed, signing or payment code | none (no verb, no push) | the build property `SpixiNext` of P188; without it each iPhone build has the same ids, group, entitlements and files | 5 min |

**Look here first:** the lines for the iPhone in `Spixi/SpixiNext.targets` · `APP_GROUP` in `SPushPrefsShare.cs` and `SpixiPushGate.cs` · § 3, the push.

## 1 · What differs
| | Spixi | Spixi Next |
|---|---|---|
| App id | `com.ixilabs.spixi` | `com.ixilabs.spixi.next` |
| Push extension | `com.ixilabs.spixi.Spixi-PushService` | `com.ixilabs.spixi.next.Spixi-PushService` |
| App group | `group.com.ixilabs.spixi` | `group.com.ixilabs.spixi.next` |
| Build number, app and extension | the one of the two Info.plist files | `SpixiNextBuild` |
| Signing | as before | Apple Distribution; the profiles "Spixi Next App Store" and "Spixi Next Push App Store"; push for production |
| Privacy manifest | none | `SpixiNext.PrivacyInfo.xcprivacy`, in both bundles |
| Icon | `appicon_ios.svg` | `next/orange/appicon_ios.svg` |

- **One place.** `SpixiNextId` stands in `SpixiNext.targets`; the id of the extension and the group are made from it. The project of the extension reads the same file. The build puts the values over the Info.plist (`PartialAppManifest`) and over the group of the entitlements (`CustomEntitlements`), both public ways of the iOS SDK.
- **The C# change, also in Spixi:** the two classes of the push gate no longer hold the group as text. Each reads `OneSignal_app_groups_key` from the Info.plist of its own bundle, as the push SDK does. In Spixi that is the same text as before. With no key there is no store, and a push is shown.
- **The gate** lets the iPhone through and refuses, for the app and the extension: another id, another group, `-p:CodesignKey` and `-p:CodesignProvision`, the entitlements for development, the simulator. Two more tests read the finished Info.plist and the finished entitlements. The Mac stays refused.

## 2 · What the two apps share on one iPhone
| Thing | Shared | Why |
|---|---|---|
| Account folder, chats, files, log | no | `SpecialFolder.Personal` lies in the container of the app; the folder keeps the name `Spixi` inside it |
| Keychain (the wallet password) | no | no keychain group in the entitlements, so iOS uses the one of the app id; the SDK does not take the wide group of a profile over. Also the service name holds the app id. The script stops when the signature opens another group |
| App group (mutes, names for the extension) | no | a group of its own |
| Settings | no | the standard settings of the container; the ones of the push SDK lie in the app group |
| Page store | no | in the container; a mini app has one in memory only |
| Links that open the app | none | no URL scheme and no associated domain in the Info.plist or the entitlements |
| The photo library | yes | Save goes through the share sheet of iOS |
| The same account in both apps | possible by a restore, **not safe** | both take messages off the push server, so a message can land in one app only (P188 § 2). A tester makes a new account |
| The clipboard, the camera, the notices | as with any two apps | the user acts; each app asks for its own permission |

## 3 · Push
**One OneSignal app cannot push to both.** No page says it in one sentence; it follows from these facts: it holds one App Bundle ID for Apple (and OneSignal asks for a second app even for an App Clip, because of its other id), and Apple wants the id of the app as the topic of each push; a token of the other app is refused (`DeviceTokenNotForTopic`), and OneSignal marks a refused token as unsubscribed.
- Spixi Next on the iPhone signs in with the OneSignal app of Spixi, like Spixi Next on Android. So the phone asks for the permission, and a notice that the app makes itself works while it runs. A push of the server does not arrive: no notice and no ring when the app is closed. The messages wait on the server and come when the app opens. No text in the app promises more.
- **For a push it needs:** a second OneSignal app for the new id (the same key file of Apple can go into both), its id in the iPhone build of Spixi Next (one value, `Config.oneSignalAppId`), and the push server must send to both.

Sources: https://documentation.onesignal.com/docs/en/ios-p8-token-based-connection-to-apns · https://documentation.onesignal.com/reference/update-an-app · https://documentation.onesignal.com/docs/app-clip-support · https://documentation.onesignal.com/docs/en/push-notification-message-reports · https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns

## 4 · Checks
Pins `pins-next2/a-iphone` (i1 to i5), the smoke row of the app group · csh `PushFixTests` · by hand with `dotnet`: `pins-next2/eval.mjs` (`--base` compares three builds of the extension with the base; the app is in `pins-next1/eval.mjs --base`) · `pins-next2/breaks.mjs` · `scripts/device/spixi-next-ios.zsh` reads the finished package on a Mac: ids, group, build number, entitlements, signature, privacy manifest, developer words, pages. It gives a NOTE when the program names the location or the photo library and the Info.plist has no text for it (ITMS-90683 of Apple).
⚠ Not built in the cloud: the first build is the script on the Mac. The merge of the Info.plist was run with the code of the iOS SDK; compile, signing and package were not.

## Questions for BE
1. A second OneSignal app for the test, and the push server sends to both: do you want that, or is a test without push fine?
2. Encryption: what does IXI Labs answer to Apple for Spixi today? Spixi Next needs the same answer.
3. Spixi has no privacy manifest. Apple asks for one, because .NET uses functions that must be declared: may Spixi take the same file?
