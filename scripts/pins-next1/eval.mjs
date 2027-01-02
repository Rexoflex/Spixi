/* Spixi and Spixi Next, EVALUATED by MSBuild and compiled by the C# compiler. BY HAND, not a pin (it needs `dotnet`, no workload, no network):
 *   node scripts/pins-next1/eval.mjs [--base <a checkout of the commit to compare with>]
 *   values   the real Spixi.csproj for the four targets: app id, name, version code, compile words, folders, icon. Without SpixiNext they are the
 *            values of the table below; with it they are the ones of Spixi Next.
 *   gate     the target SpixiNextGate of the real project: each refusal, and the two builds that pass.
 *   edition  Meta/AppEdition.cs compiled for each build, and its values printed by the program.
 *   --base   each item list and 20 properties of ten builds WITHOUT the property, here and in the base: equal, but for the files of Spixi Next.
 * The iPhone: scripts/pins-next2/eval.mjs.
 * LIMIT: no package is built, and MAUI itself is not loaded: the items that only MAUI adds are empty here on both sides. Which manifest the MAUI build takes is read in the built files by scripts/device/spixi-next.ps1. Exit 0 = every case held. */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), at = process.argv.indexOf('--base');
const base = at > 0 ? resolve(process.argv[at + 1]) : null;
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' };
const dotnet = (args, more = {}) => { const r = spawnSync('dotnet', args, { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...env, ...more } }); return { code: r.status, out: String(r.stdout) + String(r.stderr), json: String(r.stdout) }; };
const proj = (tree) => join(tree, 'Spixi', 'Spixi.csproj'), flags = (p) => Object.entries(p).map(([k, v]) => '-p:' + k + '=' + v);
const AND = { TargetFramework: 'net10.0-android' }, IOS = { TargetFramework: 'net10.0-ios' }, MAC = { TargetFramework: 'net10.0-maccatalyst' };
const WIN = { TargetFramework: 'net10.0-windows10.0.19041.0', Platform: 'x64' }, REL = { Configuration: 'Release' }, STORE = { ...REL, SpixiStoreRelease: 'true' }, NEXT = { ...STORE, SpixiNext: 'true' };
let n = 0, bad = 0;
const say = (name, got, want) => { const good = JSON.stringify(got) === JSON.stringify(want); n += 1; if (!good) bad += 1; console.log((good ? '✓ ' : '✗ ') + name + ' → ' + JSON.stringify(got) + (good ? '' : '   wanted ' + JSON.stringify(want))); };

/* ---- values ---- */
const KEYS = ['ApplicationId', 'ApplicationTitle', 'AssemblyTitle', 'ApplicationVersion', 'ApplicationDisplayVersion', 'DefineConstants', 'OutputPath', 'IntermediateOutputPath', 'ApplicationIcon'];
const slash = (s) => String(s).replace(/\\/g, '/');
const values = (tree, p) => {
  const r = dotnet(['msbuild', proj(tree), '-nologo', ...flags(p), '-getProperty:' + KEYS.join(','), '-getItem:MauiIcon']);
  const j = JSON.parse(r.json), v = Object.fromEntries(KEYS.map((k) => [k, slash(j.Properties[k])]));
  v.words = v.DefineConstants.split(';').filter((w) => /SPIXI|DEBUG|RELEASE/.test(w)).sort().join(' ');
  return [v.ApplicationId, v.ApplicationTitle, v.AssemblyTitle, v.ApplicationVersion, v.ApplicationDisplayVersion, v.words, v.OutputPath, v.IntermediateOutputPath, v.ApplicationIcon, j.Items.MauiIcon.map((i) => slash(i.Identity)).join(' ')];
};
const ID = 'com.ixilabs.spixi', CODE = '160009220', VER = '0.9.22', A = 'Resources/AppIcon/', W = 'net10.0-windows10.0.19041.0/';
const spixi = (words, dir, icon, ico = '', id = ID, title = 'Spixi') => [id, title, 'Spixi', CODE, VER, words, 'bin/' + dir, 'obj/' + dir, ico, A + icon];
const next = (dir, icon, ico = '', code = '1') => [ID + '.next', 'Spixi Next', 'Spixi Next', code, VER, 'RELEASE SPIXI_NEXT', 'bin/Next/Release/' + dir, 'obj/Next/Release/' + dir, ico, A + 'next/orange/' + icon];
const ICO = 'Platforms/Windows/appicon_windows.ico', DEV = 'DEBUG SPIXI_DEV_COEXIST';
for (const [name, p, want] of [
  ['Spixi, Android Debug', AND, spixi(DEV, 'Debug/net10.0-android/', 'appicon.svg', '', ID + '.dev', 'Spixi Dev')],
  ['Spixi, Android store', { ...AND, ...STORE }, spixi('RELEASE', 'Release/net10.0-android/', 'appicon.svg')],
  ['Spixi, Android store, SpixiNext=false', { ...AND, ...STORE, SpixiNext: 'false' }, spixi('RELEASE', 'Release/net10.0-android/', 'appicon.svg')],
  ['Spixi, iPhone store', { ...IOS, ...STORE }, spixi('RELEASE', 'Release/net10.0-ios/', 'appicon_ios.svg')],
  ['Spixi, Mac store', { ...MAC, ...STORE }, spixi('RELEASE', 'Release/net10.0-maccatalyst/', 'appicon_mac.svg')],
  ['Spixi, Windows Debug', WIN, spixi(DEV, 'x64/Debug/' + W, 'appicon_windows.svg', ICO)],
  ['Spixi, Windows store', { ...WIN, ...STORE }, spixi('RELEASE', 'x64/Release/' + W + 'win-x64/', 'appicon_windows.svg', ICO)],
  ['Spixi Next, Android', { ...AND, ...NEXT }, next('net10.0-android/', 'appicon.svg')],
  ['Spixi Next, Android, build 7', { ...AND, ...NEXT, SpixiNextBuild: '7' }, next('net10.0-android/', 'appicon.svg', '', '7')],
  ['Spixi Next, Windows', { ...WIN, ...NEXT }, next(W + 'win-x64/', 'appicon_windows.svg', A + 'next/orange/appicon_windows.ico')],
]) say(name, values(root, p), want);

/* ---- gate ---- */
const gate = (p, more) => { const r = dotnet(['msbuild', proj(root), '-nologo', '-v:n', '-t:SpixiNextGate', ...flags(p)], more); return (/error *: Spixi Next gate: (.{1,44})/.exec(r.out) || [])[1] || (r.code === 0 && /Spixi Next gate: passed/.test(r.out) ? 'passed' : 'code ' + r.code + ' ' + r.out.slice(-200)); };
const start = (name, p, want, more) => { const g = gate(p, more); say('gate: ' + name, g.startsWith(want) ? want : g, want); };
start('Android', { ...AND, ...NEXT }, 'passed');
start('Windows', { ...WIN, ...NEXT }, 'passed');
start('no boolean word', { ...AND, ...NEXT, SpixiNext: '1' }, "SpixiNext='1' is not true or false");
start('from the environment', { ...AND, ...STORE }, 'SpixiNext stands in the environment', { SpixiNext: 'true' });
start('from the environment, in capitals', { ...AND, ...STORE }, 'SpixiNext stands in the environment', { SPIXINEXT: 'true' });
start('the word by hand', { ...AND, ...STORE, DefineConstants: 'SPIXI_NEXT' }, 'SPIXI_NEXT is in DefineConstants without');
start('Mac', { ...MAC, ...NEXT }, "there is no Spixi Next for 'net10.0-mac");
start('Debug', { ...AND, ...NEXT, Configuration: 'Debug', SpixiDevCoexist: 'false' }, 'Spixi Next needs Configuration=Release');
start('no store release', { ...AND, ...REL, SpixiNext: 'true' }, 'Spixi Next needs SpixiStoreRelease=true');
start('the developer property', { ...AND, ...NEXT, SpixiDevCoexist: 'true' }, 'a developer addition is in the build');
start('the developer word', { ...AND, ...NEXT, DefineConstants: 'SPIXI_NEXT%3BSPIXI_DEV_COEXIST' }, 'a developer addition is in the build');
start('version code 0', { ...AND, ...NEXT, SpixiNextBuild: '0' }, "SpixiNextBuild='0' is not a whole number");
start('another app id', { ...AND, ...NEXT, ApplicationId: ID }, "the app id is '" + ID + "'");
start('the word lost', { ...AND, ...NEXT, DefineConstants: 'X' }, 'the word SPIXI_NEXT is not in DefineConstant');
start('another version code', { ...AND, ...NEXT, ApplicationVersion: '3' }, "the version code is '3'");

/* ---- edition ---- */
const dir = mkdtempSync(join(tmpdir(), 'next1-eval-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
copyFileSync(join(root, 'scripts', 'csh', 'nuget.config'), join(dir, 'nuget.config'));
writeFileSync(join(dir, 'Program.cs'), 'using E = SPIXI.Meta.AppEdition;\nSystem.Console.WriteLine("OUT[" + string.Join("|", E.Name, E.DataFolder, E.WindowsInstanceKey, E.AndroidStorePage, E.UpdateHelpPage, E.IsStoreSpixi, E.aboutVersion("spixi-0.9.22")) + "]");\n');
const edition = (words) => {
  mkdirSync(join(dir, 'obj'), { recursive: true });
  writeFileSync(join(dir, 'p.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net$(BundledNETCoreAppTargetFrameworkVersion)</TargetFramework><DefineConstants>$(DefineConstants);' + words.join(';') + '</DefineConstants><TreatWarningsAsErrors>true</TreatWarningsAsErrors></PropertyGroup><ItemGroup><Compile Include="' + join(root, 'Spixi', 'Meta', 'AppEdition.cs') + '" /></ItemGroup></Project>');
  const r = dotnet(['run', '--project', dir]); return (/OUT\[(.*)\]/.exec(r.out) || [])[1] || r.out.slice(-400);
};
const PLAY = 'https://play.google.com/store/apps/details?id=' + ID, HELP = 'https://www.spixi.io/download.html', OLD = 'Spixi|Spixi|SpixiDesktopApp|' + PLAY + '&reviewId=0|' + HELP + '|True|spixi-0.9.22';
const NEW = (folder) => 'Spixi Next|' + folder + '|SpixiNextDesktopApp|' + PLAY + '.next|' + PLAY + '.next|False|spixi-Spixi-Next-0.9.22';
say('edition: Spixi, Windows', edition(['WINDOWS']), OLD);
say('edition: Spixi, Android', edition(['ANDROID']), OLD);
say('edition: Spixi, iPhone', edition(['IOS']), OLD);
say('edition: Spixi, Mac', edition(['MACCATALYST']), OLD);
say('edition: Spixi Next, Windows', edition(['WINDOWS', 'SPIXI_NEXT']), NEW('Spixi Next'));
say('edition: Spixi Next, Android', edition(['ANDROID', 'SPIXI_NEXT']), NEW('Spixi'));
say('edition: Spixi Next, iPhone', edition(['IOS', 'SPIXI_NEXT']), NEW('Spixi'));

/* ---- base ---- */
if (base) {
  const ITEMS = ['Compile', 'MauiIcon', 'MauiAsset', 'MauiImage', 'MauiFont', 'MauiSplashScreen', 'MauiXaml', 'None', 'Content', 'EmbeddedResource', 'PackageReference', 'ProjectReference', 'NativeReference', 'AndroidNativeLibrary', 'AppxManifest', 'Page', 'ApplicationDefinition'];
  const PROPS = [...KEYS, 'AssemblyName', 'RootNamespace', 'PackageVersion', 'Product', 'RuntimeIdentifier', 'RuntimeIdentifiers', 'AndroidPackageFormat', 'CodesignKey', 'CodesignEntitlements', 'SpixiStripHtml', 'WindowsPackageType'];
  const mine = /^(Meta\/AppEdition\.cs|SpixiNext\.targets|Platforms\/Windows\/SpixiNext\.package\.xml|Platforms\/iOS\/SpixiNext\.PrivacyInfo\.xcprivacy|Resources\/AppIcon\/next\/.*)$/;
  const all = (tree, p) => { const j = JSON.parse(dotnet(['msbuild', proj(tree), '-nologo', ...flags(p), '-getProperty:' + PROPS.join(','), '-getItem:' + ITEMS.join(',')]).json);
    return { p: j.Properties, i: Object.fromEntries(ITEMS.map((k) => [k, (j.Items[k] || []).map((i) => slash(i.Identity).replace(slash(resolve(tree, '..')) + '/', '') + '|' + slash(i.LogicalName || '') + '|' + (i.Version || '') + '|' + (i.ForegroundFile || '') + '|' + (i.Color || ''))])) }; };
  for (const [name, p] of [['Android Debug', AND], ['Android Release', { ...AND, ...REL }], ['Android store', { ...AND, ...STORE }], ['Android Release, developer', { ...AND, ...REL, SpixiDevCoexist: 'true' }], ['Windows Debug', WIN], ['Windows store', { ...WIN, ...STORE }], ['iPhone Debug', IOS], ['iPhone store', { ...IOS, ...STORE }], ['Mac Debug', MAC], ['Mac store', { ...MAC, ...STORE }]]) {
    const a = all(root, p), b = all(base, p), added = ITEMS.flatMap((k) => a.i[k].filter((x) => !b.i[k].includes(x)).map((x) => x.split('|')[0])), gone = ITEMS.flatMap((k) => b.i[k].filter((x) => !a.i[k].includes(x)));
    say('base: ' + name, { props: JSON.stringify(a.p) === JSON.stringify(b.p), gone, other: added.filter((x) => !mine.test(x)), items: Object.values(b.i).flat().length > 400 }, { props: true, gone: [], other: [], items: true });
  }
}
console.log('EVAL: ' + (bad ? bad + ' case(s) missed' : n + '/' + n + ' cases held'));
process.exit(bad ? 1 : 0);
