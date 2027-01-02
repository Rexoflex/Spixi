/* Spixi Next for the iPhone, EVALUATED by MSBuild: the app (Spixi.csproj) and its push extension (Spixi-PushService.csproj). BY HAND, not a pin (it needs
 * `dotnet`, no workload, no network):   node scripts/pins-next2/eval.mjs [--base <a checkout of the commit to compare with>]
 *   values    ids, build number, signing, entitlements, folders, icon and privacy manifest of both projects, without SpixiNext and with it.
 *   finished  the property list that goes over the Info.plist, written by the real target; and the two tests that read back what the SDK made of it. The two
 *             targets of the iPhone SDK that they follow are stand-ins here: the SDK is not loaded.
 *   gate      each refusal of SpixiNextGate that only the iPhone has, for the app and for the extension.
 *   --base    properties and items of the extension in three builds WITHOUT the property, here and in the base: equal. (The app: pins-next1/eval.mjs --base.)
 * LIMIT: nothing is compiled, signed or packed. Exit 0 = every case held. */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), at = process.argv.indexOf('--base'), base = at > 0 ? resolve(process.argv[at + 1]) : null;
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' };
const msbuild = (args) => { const r = spawnSync('dotnet', ['msbuild', ...args, '-nologo'], { encoding: 'utf8', maxBuffer: 1 << 28, env }); return { code: r.status, out: String(r.stdout) + String(r.stderr), json: String(r.stdout) }; };
const APP = 'Spixi/Spixi.csproj', EXT = 'Spixi-PushService/Spixi-PushService.csproj', flags = (p) => Object.entries(p).map(([k, v]) => '-p:' + k + '=' + v);
const IOS = { TargetFramework: 'net10.0-ios', RuntimeIdentifier: 'ios-arm64' }, STORE = { ...IOS, Configuration: 'Release', SpixiStoreRelease: 'true' }, NEXT = { ...STORE, SpixiNext: 'true', SpixiNextBuild: '7' };
const ID = 'com.ixilabs.spixi', PART = '.Spixi-PushService', GROUP = 'group.com.ixilabs.spixi.next', slash = (s) => String(s).replace(/\\/g, '/');
let n = 0, bad = 0;
const say = (name, got, want) => { const good = JSON.stringify(got) === JSON.stringify(want); n += 1; if (!good) bad += 1; console.log((good ? '✓ ' : '✗ ') + name + ' → ' + JSON.stringify(got) + (good ? '' : '   wanted ' + JSON.stringify(want))); };

/* ---- values ---- */
const KEYS = ['ApplicationId', 'ApplicationVersion', 'ApplicationDisplayVersion', 'CodesignKey', 'CodesignProvision', 'CodesignEntitlements', 'ProvisioningType', 'OutputPath', 'IntermediateOutputPath', 'CollectAppManifestsDependsOn'];
const values = (proj, p) => {
  const j = JSON.parse(msbuild([join(root, proj), ...flags(p), '-getProperty:' + KEYS.join(','), '-getItem:MauiIcon,CustomEntitlements,BundleResource']).json), v = j.Properties;
  return { id: v.ApplicationId, build: v.ApplicationVersion, version: v.ApplicationDisplayVersion, sign: [v.CodesignKey, v.CodesignProvision, v.ProvisioningType].join('|'), entitlements: v.CodesignEntitlements, obj: slash(v.IntermediateOutputPath), bin: slash(v.OutputPath),
    hook: v.CollectAppManifestsDependsOn.trim(), group: (j.Items.CustomEntitlements || []).map((i) => [i.Identity, i.Type, i.Value].join('|')), icon: (j.Items.MauiIcon || []).map((i) => slash(i.Identity)).filter((i) => i.includes('ios')),
    privacy: (j.Items.BundleResource || []).filter((i) => i.LogicalName === 'PrivacyInfo.xcprivacy').map((i) => existsSync(i.FullPath)) };
};
const want = (id, build, sign, entitlements, dir, icon, next) => ({ id, build, version: '0.9.22', sign, entitlements, obj: 'obj/' + dir, bin: 'bin/' + dir, hook: next ? ';SpixiNextInfoPlist' : '', group: next ? ['com.apple.security.application-groups|StringArray|' + GROUP] : [], icon, privacy: next ? [true] : [] });
const RELEASE = 'Platforms/iOS/Entitlements.Release.plist', A = 'Resources/AppIcon/', DIR = 'Release/net10.0-ios/ios-arm64/';
say('Spixi, the app', values(APP, STORE), want(ID, '160009220', 'iPhone Developer||manual', RELEASE, DIR, [A + 'appicon_ios.svg'], false));
say('Spixi, the extension', values(EXT, STORE), want(ID + PART, '160009220', 'iPhone Developer||manual', '', DIR, [], false));
say('Spixi, the extension, SpixiNext=false', values(EXT, { ...STORE, SpixiNext: 'false' }), want(ID + PART, '160009220', 'iPhone Developer||manual', '', DIR, [], false));
say('Spixi Next, the app', values(APP, NEXT), want(ID + '.next', '7', 'Apple Distribution|Spixi Next App Store|manual', RELEASE, 'Next/' + DIR, [A + 'next/orange/appicon_ios.svg'], true));
say('Spixi Next, the extension', values(EXT, NEXT), want(ID + '.next' + PART, '7', 'Apple Distribution|Spixi Next Push App Store|manual', '', 'Next/' + DIR, [A + 'next/orange/appicon_ios.svg'], true));

/* ---- finished ---- */
const dir = mkdtempSync(join(tmpdir(), 'next2-eval-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
writeFileSync(join(dir, 'sdk.targets'), `<Project><PropertyGroup><_CompiledEntitlementsPath>${join(dir, 'e.xcent')}</_CompiledEntitlementsPath></PropertyGroup>
  <Target Name="_ReadAppManifest" DependsOnTargets="$(CollectAppManifestsDependsOn)"><PropertyGroup><_BundleIdentifier>$(SaysId)</_BundleIdentifier><_CFBundleVersion>$(SaysBuild)</_CFBundleVersion></PropertyGroup></Target>
  <Target Name="_CompileEntitlements" DependsOnTargets="_ReadAppManifest"><Message Importance="high" Text="PARTIAL[@(PartialAppManifest->'%(FullPath)')]" /></Target></Project>`);
const finished = (proj, says, build, group) => {
  writeFileSync(join(dir, 'e.xcent'), '<plist><dict><key>com.apple.security.application-groups</key><array><string>' + group + '</string></array></dict></plist>');
  const r = msbuild([join(root, proj), '-v:n', '-t:_CompileEntitlements', ...flags({ ...NEXT, IntermediateOutputPath: join(dir, 'obj') + '/', SaysId: says, SaysBuild: build, CustomAfterMicrosoftCommonTargets: join(dir, 'sdk.targets') })]);
  const stop = (/error *: Spixi Next: (the finished [\w.]+)/.exec(r.out) || [])[1], file = (/PARTIAL\[([^\]]+)\]/.exec(r.out) || [])[1];
  return stop || (r.code === 0 && file ? Object.fromEntries([...readFileSync(file, 'utf8').matchAll(/<key>([^<]+)<\/key>\s*<string>([^<]*)</g)].map((m) => [m[1], m[2]])) : r.out.slice(-300));
};
const plist = (id) => ({ CFBundleIdentifier: id, CFBundleVersion: '7', OneSignal_app_groups_key: GROUP });
say('finished: the app', finished(APP, ID + '.next', '7', GROUP), plist(ID + '.next'));
say('finished: the extension', finished(EXT, ID + '.next' + PART, '7', GROUP), plist(ID + '.next' + PART));
say('finished: the id of Spixi came back', finished(EXT, ID + PART, '7', GROUP), 'the finished Info.plist');
say('finished: another build number', finished(APP, ID + '.next', '0.9.22.11', GROUP), 'the finished Info.plist');
say('finished: the group of Spixi', finished(APP, ID + '.next', '7', 'group.' + ID), 'the finished entitlements');

/* ---- gate ---- */
const gate = (name, proj, p, wanted) => {
  const r = msbuild([join(root, proj), '-v:n', '-t:SpixiNextGate', ...flags({ ...NEXT, ...p })]);
  const g = (/error *: Spixi Next gate: (.*)/.exec(r.out) || [])[1] || (r.code === 0 && /Spixi Next gate: (passed - .*)/.exec(r.out) || [])[1] || r.out.slice(-200);
  say('gate: ' + name, g.startsWith(wanted) ? wanted : g, wanted);
};
gate('the app', APP, {}, 'passed - ' + ID + '.next, build 7, net10.0-ios.');
gate('the extension', EXT, {}, 'passed - ' + ID + '.next' + PART + ', build 7, net10.0-ios.');
gate('another id for both', APP, { ApplicationId: ID }, "the app id is '" + ID + "'");
gate('another id in the extension', EXT, { ApplicationId: ID + PART }, "the id of the push extension is '" + ID + PART + "'");
gate('another source of the ids', APP, { SpixiNextId: 'com.example.app' }, "the app id is 'com.example.app'");
gate('another group', APP, { SpixiNextGroup: 'group.' + ID }, "the app group is 'group." + ID + "'");
gate('the simulator', APP, { RuntimeIdentifier: 'iossimulator-arm64' }, "'iossimulator-arm64' is the simulator");
gate('another profile', APP, { CodesignProvision: 'Mine' }, "the build signs with 'Apple Distribution' and the profile 'Mine'");
gate('another certificate in the extension', EXT, { CodesignKey: 'iPhone Developer' }, "the build signs with 'iPhone Developer'");
gate('the push for development', APP, { CodesignEntitlements: 'Platforms/iOS/Entitlements.plist' }, "the entitlements are 'Platforms/iOS/Entitlements.plist'");
gate('the extension in Debug', EXT, { Configuration: 'Debug', SpixiDevCoexist: 'false' }, 'Spixi Next needs Configuration=Release');

/* ---- base ---- */
if (base) {
  const PROPS = [...KEYS, 'DefineConstants', 'AssemblyName', 'AssemblyTitle', 'SupportedOSPlatformVersion', 'IsAppExtension', 'MtouchNoSymbolStrip'], ITEMS = ['Compile', 'None', 'Content', 'BundleResource', 'PackageReference', 'ProjectReference', 'CustomEntitlements', 'PartialAppManifest'];
  const all = (tree, p) => { const j = JSON.parse(msbuild([join(tree, EXT), ...flags(p), '-getProperty:' + PROPS.join(','), '-getItem:' + ITEMS.join(',')]).json); return JSON.stringify([j.Properties, ITEMS.map((k) => (j.Items[k] || []).map((i) => slash(i.Identity) + '|' + (i.Version || '')))]); };
  for (const [name, p] of [['Debug', IOS], ['Release', { ...IOS, Configuration: 'Release' }], ['store', STORE]]) { const a = all(root, p); say('base: the extension, ' + name, { equal: a === all(base, p), items: a.length > 600 }, { equal: true, items: true }); }
}
console.log('EVAL: ' + (bad ? bad + ' case(s) missed' : n + '/' + n + ' cases held'));
process.exit(bad ? 1 : 0);
