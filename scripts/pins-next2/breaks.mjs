/* The deliberate breaks of a-iphone and of eval.mjs. BY HAND:   node scripts/pins-next2/breaks.mjs [<id> ...] [--dry]  (pins-macshare/break-kit.mjs) */
import { runBreaks } from '../pins-macshare/break-kit.mjs';

const T = 'Spixi/SpixiNext.targets', X = 'Spixi-PushService/Spixi-PushService.csproj', SH = 'scripts/device/spixi-next-ios.zsh', PRIV = 'Spixi/Platforms/iOS/SpixiNext.PrivacyInfo.xcprivacy', ICON = 'Spixi/Resources/AppIcon/next/orange/appicon_ios.svg';
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const E = (id, file, why, find, replace, red) => ({ id, kind: 'eval', file, why, find, replace, red });
const C = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
/* one Error of the gate stops to act: its condition is never true */
const G = (id, why, cond, red) => E(id, T, 'the gate without: ' + why, '<Error Condition="' + cond, '<Error Condition="false and ' + cond, red);
const ON = "'$(SpixiNext)' == 'true' and ", PHONE = ON + "$(TargetFramework.Contains('-ios')) and ";

runBreaks('pins-next2/a-iphone', 'next2', [
  P('a1', T, 'the group typed a second time', '<SpixiNextGroup>group.$(SpixiNextId)<', '<SpixiNextGroup>group.com.ixilabs.spixi.next<', { i1: ['group', 'id'] }),
  P('a2', T, 'the extension is no child of the app', '>$(SpixiNextId).Spixi-PushService</ApplicationId>', '>com.ixilabs.spixi.Spixi-PushService</ApplicationId>', { i1: ['extension'] }),
  P('a3', 'Spixi-PushService/Info.plist', 'an id of Spixi Next in a list of Spixi', '<string>group.com.ixilabs.spixi</string>', '<string>group.com.ixilabs.spixi.next</string>', { i1: ['nowhereElse'] }),
  P('a4', T, 'one profile for both bundles', '>Spixi Next Push App Store<', '>Spixi Next App Store<', { i1: ['signing'] }),
  P('b1', X, 'the import without its condition', ` Condition="'$(SpixiNext)' != ''"`, '', { i2: ['oneImport'] }),
  P('b2', T, 'the build number of Spixi stays', '<key>CFBundleVersion</key>', '<key>CFBundleVersionX</key>', { i2: ['plist'] }),
  P('b3', T, 'the property list is written and not used', '$(CollectAppManifestsDependsOn);SpixiNextInfoPlist', '$(CollectAppManifestsDependsOn)', { i2: ['hooked'] }),
  P('b4', T, 'the group of Spixi stays in the entitlements', '<CustomEntitlements Include="com.apple.security.application-groups"', '<CustomEntitlements Include="com.apple.security.groups"', { i2: ['group'] }),
  P('c1', PRIV, 'an empty list of tracking domains', '<key>NSPrivacyTracking</key>', '<key>NSPrivacyTrackingDomains</key>\n\t<array/>\n\t<key>NSPrivacyTracking</key>', { i3: ['noTracking'] }),
  P('c2', PRIV, 'a kind is left out', 'NSPrivacyAccessedAPICategoryDiskSpace', 'NSPrivacyAccessedAPICategoryFileTimestamp', { i3: ['kinds'] }),
  P('c3', T, 'no manifest in the bundles', 'LogicalName="PrivacyInfo.xcprivacy"', 'LogicalName="Privacy.xcprivacy"', { i3: ['inBoth'] }),
  P('d1', ICON, 'the ground of Spixi', 'fill="#E4570B"', 'fill="#0076E1"', { i4: ['ground'] }),
  P('d2', T, 'the icon has another file name', '$(SpixiNextIconDir)appicon_ios.svg', '$(SpixiNextIconDir)appicon.svg', { i4: ['name'] }),
  P('d3', ICON, 'the small mark of Android', 'scale(1.6)', 'scale(1)', { i4: ['size'] }),
  P('e1', SH, 'the script knows the id by itself', 'id=$(prop SpixiNextId 1)', "id=com.ixilabs.spixi.next", { i5: ['oneSource'] }),
  P('e2', SH, 'the script sends the package', '  package=$name\n', '  package=$name; xcrun altool --upload-app -f $out/$name\n', { i5: ['sendsNothing'] }),
  P('e3', SH, 'a developer word is left out', " 'ixian:devseed'", '', { i5: ['words'] }),
  P('e4', SH, 'the output of Spixi goes too', '"${dir:?}/obj/Next"', '"${dir:?}/obj"', { i5: ['removes'] }),
  C('s1', 'Spixi-PushService/SpixiPushGate.cs', 'the group typed in the extension', '"OneSignal_app_groups_key")?', '"Other_key")?', ['the_group_is_the_one_of_the_info_plist']),
  E('v1', T, 'the extension keeps the id of Spixi', ` Condition="'$(IsAppExtension)' == 'true'">$(SpixiNextId).Spixi-PushService`, ` Condition="'$(IsAppExtension)' == 'no'">$(SpixiNextId).Spixi-PushService`,
    ['Spixi Next, the extension', 'finished: the extension', 'gate: another certificate in the extension', 'gate: the extension']),
  E('v2', T, 'the group is not in the property list', '<string>$(SpixiNextGroup)</string>', '<string>group.com.ixilabs.spixi</string>', ['finished: the app', 'finished: the extension']),
  E('v3', T, 'the finished Info.plist is not read back', `<Error Condition="'$(_BundleIdentifier)'`, `<Error Condition="false and '$(_BundleIdentifier)'`, ['finished: the id of Spixi came back']),
  E('v4', T, 'the finished entitlements are not read back', '<Error Condition="!$([System.IO.File]', '<Error Condition="false and !$([System.IO.File]', ['finished: the group of Spixi']),
  E('v5', T, 'the iPhone lines act for Spixi too', `<PropertyGroup Condition="'$(SpixiNext)' == 'true' and $(TargetFramework.Contains('-ios'))">`, `<PropertyGroup Condition="$(TargetFramework.Contains('-ios'))">`, ['Spixi, the extension, SpixiNext=false']),
  G('g1', 'the id of the extension', ON + "'$(IsAppExtension)' == 'true'", ['gate: another id in the extension']),
  G('g2', 'the group', ON + "'$(SpixiNextGroup)'", ['gate: another group']),
  G('g3', 'the simulator', ON + '$(RuntimeIdentifier', ['gate: the simulator']),
  G('g4', 'the signing', PHONE + "('$(CodesignKey)'", ['gate: another certificate in the extension', 'gate: another profile']),
  G('g5', 'the push for production', PHONE + "'$(IsAppExtension)' != 'true'", ['gate: the push for development']),
]);
