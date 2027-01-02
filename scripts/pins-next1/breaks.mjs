/* The deliberate breaks of a-edition, of eval.mjs and of scripts/csh/AppEditionTests.cs. BY HAND:
 *   node scripts/pins-next1/breaks.mjs [<id> ...] [--dry]  (pins-macshare/break-kit.mjs) */
import { runBreaks } from '../pins-macshare/break-kit.mjs';

const PS = 'scripts/device/spixi-next.ps1', ED = 'Spixi/Meta/AppEdition.cs', T = 'Spixi/SpixiNext.targets', CP = 'Spixi/Spixi.csproj', XML = 'Spixi/Platforms/Windows/SpixiNext.package.xml';
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const E = (id, file, why, find, replace, red) => ({ id, kind: 'eval', file, why, find, replace, red });
const C = (id, why, find, replace, red) => ({ id, kind: 'csh', file: ED, why, find, replace, red });
/* one Error of the gate stops to act: its condition is never true */
const G = (id, why, cond, red) => E(id, T, 'the gate without: ' + why, '<Error Condition="' + cond, '<Error Condition="false and ' + cond, red);
const ON = "'$(SpixiNext)' == 'true' and ";

runBreaks('pins-next1/a-edition', 'next1', [
  P('a1', ED, 'Spixi gets another key', '"SpixiDesktopApp"', '"SpixiDesktop"', { n1: ['android', 'apple', 'windows'] }),
  P('a2', ED, 'Spixi is not the app of the stores', 'IsStoreSpixi => true;', 'IsStoreSpixi => false;', { n1: ['store'] }),
  P('a3', ED, 'Next takes the key of Spixi', '"SpixiNextDesktopApp"', '"SpixiDesktopApp"', { n2: ['each'] }),
  P('a4', ED, 'Next shows the store page of Spixi', 'id=com.ixilabs.spixi.next"', 'id=com.ixilabs.spixi"', { n2: ['id'] }),
  P('a5', ED, 'Next asks for a rating and an update', 'IsStoreSpixi => false;', 'IsStoreSpixi => true;', { n2: ['notStore'] }),
  P('a6', ED, 'the second folder on Android too', '#if SPIXI_NEXT && WINDOWS', '#if SPIXI_NEXT', { n3: ['android', 'rules', 'shared'] }),
  P('a7', ED, 'one folder for both on Windows', 'DataFolder = "Spixi Next";', 'DataFolder = "Spixi";', { n2: ['each'], n3: ['windows'] }),
  P('a8', ED, 'the iPhone gets a folder of its own', '        public const string DataFolder = "Spixi";\n', '#if IOS\n        public const string DataFolder = "SpixiPhone";\n#else\n        public const string DataFolder = "Spixi";\n#endif\n', { n1: ['apple'] }),
  P('b1', 'Spixi/Meta/Config.cs', 'the folder by hand', 'AppEdition.DataFolder', '"Spixi"', { n3: ['android', 'rules', 'shared'], n4: ['config'] }),
  P('b2', 'Spixi/Platforms/Windows/App.xaml.cs', 'the key by hand', 'AppEdition.WindowsInstanceKey', '"SpixiDesktopApp"', { n4: ['window'] }),
  P('b3', 'Spixi/Utils/WebViewStoreRules.cs', 'the page store by hand', 'SPIXI.Meta.AppEdition.DataFolder', '"Spixi"', { n4: ['pageStore'] }),
  P('b4', 'Spixi/Platforms/Android/MainActivity.cs', 'the launcher shows Spixi', 'Label = SPIXI.Meta.AppEdition.Name', 'Label = "Spixi"', { n4: ['launcher'] }),
  P('b5', 'Spixi/App.xaml.cs', 'Next takes the old wallet file', 'if (!AppEdition.IsStoreSpixi) return;', '', { n4: ['oldWallet'] }),
  P('b6', 'Spixi/Meta/Node.cs', 'Next asks for the version of Spixi', 'if (AppEdition.IsStoreSpixi) UpdateVerify.start();', 'UpdateVerify.start();', { n4: ['update'] }),
  P('b7', 'Spixi/Pages/Home/HomePage.xaml.cs', 'Next asks for a rating', 'AppEdition.IsStoreSpixi && (', '(', { n4: ['rating'] }),
  P('b8', 'Spixi/Pages/Settings/SettingsPage.xaml.cs', 'About shows the version alone', 'AppEdition.aboutVersion(Config.version)', 'Config.version', { n4: ['about'] }),
  P('b9', 'Spixi/Meta/Node.cs', 'a difference beside AppEdition', 'UpdateVerify.start();   //', 'UpdateVerify.start();\n#if SPIXI_NEXT\n#endif\n   //', { n4: ['nowhereElse'] }),
  P('c1', CP, 'the import without its condition', `Project="SpixiNext.targets" Condition="'$(SpixiNext)' != '' or $(DefineConstants.Contains('SPIXI_NEXT'))"`, 'Project="SpixiNext.targets"', { n5: ['last', 'oneImport'] }),
  P('c2', T, 'the properties without the property', `<PropertyGroup Condition="'$(SpixiNext)' == 'true'">`, '<PropertyGroup>', { n5: ['blocks'] }),
  P('c3', T, 'one obj folder for both', '<IntermediateOutputPath>obj\\Next\\$(Configuration)\\</IntermediateOutputPath>', '', { n5: ['folders'] }),
  P('c4', T, 'the gate changes a value', '\t\t<Message Condition=', '\t\t<PropertyGroup><ApplicationId>x</ApplicationId></PropertyGroup>\n\t\t<Message Condition=', { n5: ['gateOnlyTests'] }),
  P('d1', XML, 'the manifest has the id of Spixi', 'com.ixilabs.spixi.next', 'com.ixilabs.spixi', { n6: ['same'] }),
  P('d2', T, 'the manifest of Spixi for both', '<_MauiAppxManifest Include="Platforms\\Windows\\SpixiNext.package.xml" />', '', { n6: ['taken'] }),
  P('e0', T, 'the icon of Spixi on the iPhone', 'Include="$(SpixiNextIconDir)appicon_ios.svg"', 'Include="Resources\\AppIcon\\appicon_ios.svg"', { n7: ['names'] }),
  P('e1', T, 'a pick that is not there', '<SpixiNextIcon>orange<', '<SpixiNextIcon>green<', { n7: ['pick'] }),
  P('e2', 'Spixi/Resources/AppIcon/next/orange/appiconfg.svg', 'another mark', 'M13.7227 16.3717', 'M13 16', { n7: ['mark'] }),
  P('f1', PS, 'the password on the command line', "('-p:AndroidSigningKeyPass=env:' + $passVar)", "('-p:AndroidSigningKeyPass=' + $plain)", { n8: ['password'] }),
  P('f2', PS, 'the script takes an app off the phone', "$r = (adb.exe -s $s[0] install -r $apk 2>&1 | Out-String)", "$r = (adb.exe -s $s[0] uninstall $id 2>&1 | Out-String)", { n8: ['keeps'] }),
  P('f3', PS, 'a mark that no build has', "'window.setFlagsDev'", "'window.setFlagDev'", { n8: ['marks'] }),
  C('s1', 'the folder of Spixi moves', 'DataFolder = "Spixi";', 'DataFolder = "SpixiX";', ['Spixi_NamesAndKeys', 'folder_only_for_an_id', 'root_and_old_store_need_a_rooted_folder', 'wipe_targets_deletes_the_other_store', 'wipe_targets_never_the_one_in_use']),
  C('s2', 'the store page of Spixi moves', '&reviewId=0', '', ['Spixi_PagesOfTheStore']),
  C('s3', 'About of Spixi says more', 'aboutVersion(string version) => version;', 'aboutVersion(string version) => version + "x";', ['Spixi_AboutShowsTheVersionAsItIs']),
  E('v1', T, 'the id of Spixi in Next', '<ApplicationId>$(SpixiNextId)</ApplicationId>', '', ['Spixi Next, Android', 'Spixi Next, Android, build 7', 'Spixi Next, Windows', 'gate: Android', 'gate: Windows', 'gate: another version code', 'gate: the word lost']),
  E('v2', T, 'Next acts for SpixiNext=false too', `<PropertyGroup Condition="'$(SpixiNext)' == 'true'">`, `<PropertyGroup Condition="'$(SpixiNext)' != ''">`, ['Spixi, Android store, SpixiNext=false']),
  G('g1', 'no boolean word', "'$(SpixiNext)' != '' and", ['gate: no boolean word']),
  G('g2', 'the environment', "'$([System.Environment]::GetEnvironmentVariable(`SpixiNext`))", ['gate: from the environment', 'gate: from the environment, in capitals']),
  G('g3', 'the word by hand', "'$(SpixiNext)' != 'true' and $(DefineConstants.Contains('SPIXI_NEXT'))", ['gate: the word by hand']),
  G('g4', 'the two targets', ON + "!$(TargetFramework.Contains('-android'))", ['gate: Mac']),
  G('g5', 'Release', ON + "'$(Configuration)' != 'Release'", ['gate: Debug']),
  G('g6', 'the store release', ON + "'$(SpixiStoreRelease)' != 'true'", ['gate: no store release']),
  G('g7', 'the developer additions', ON + "('$(SpixiDevCoexist)' == 'true'", ['gate: the developer property', 'gate: the developer word']),
  G('g8', 'the version code', ON + '!$([System.Text', ['gate: version code 0']),
  G('g9', 'the app id', ON + "'$(IsAppExtension)' != 'true' and '$(ApplicationId)' != 'com.ixilabs.spixi.next'", ['gate: another app id']),
  G('g10', 'the lost word', ON + "!$(DefineConstants.Contains('SPIXI_NEXT'))", ['gate: the word lost']),
  G('g11', 'another version code', ON + "'$(ApplicationVersion)' != '$(SpixiNextBuild)'", ['gate: another version code']),
]);
