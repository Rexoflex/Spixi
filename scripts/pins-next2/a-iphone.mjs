/* ==== Spixi Next for the iPhone: an app and a push extension with ids of their own beside Spixi (packet P189).
 *   i1 one place   the id, the group and the names of the signing stand in Spixi/SpixiNext.targets; no file that only the iPhone reads has one of them.
 *   i2 extension   its project reads SpixiNext.targets in one Import with a condition, at its end; the two bundles get their Info.plist values and the group there.
 *   i3 privacy     the manifest goes into both bundles, says no tracking, and names each kind of API one time.
 *   i4 icon        each pick is one opaque square with the ground of its Android icon; its file has the name that the Info.plist of the app asks for.
 *   i5 script      spixi-next-ios.zsh is plain ASCII, reads ids and names from SpixiNext.targets, sends nothing, asks for no password, looks for the developer
 *                  words of spixi-next.ps1, and deletes only folders of Spixi Next.
 * LIMITS (source text): MSBuild does not run here. eval.mjs runs it by hand (it needs dotnet): the values, each refusal of the gate, the finished Info.plist.
 *   What a real build makes of them is read in the package by scripts/device/spixi-next-ios.zsh on a Mac. Deliberate breaks: breaks.mjs. */
import { count, failing, norm } from '../pins-macshare/kit.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const ICONS = 'Spixi/Resources/AppIcon/', PICKS = ['night', 'orange', 'sign'];

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, existsSync, join, stripCode } = h;
  const rd = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8').replace(/^\uFEFF/, '') : '');
  const row = (id, text, f) => { let o; try { o = f(); } catch (e) { o = { ['threw ' + e.message]: false }; } const bad = failing(o); ok(bad.length === 0, '★ next2 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const targets = stripXmlComments(rd('Spixi/SpixiNext.targets')), ext = stripXmlComments(rd('Spixi-PushService/Spixi-PushService.csproj')), sh = rd('scripts/device/spixi-next-ios.zsh');
  const prop = (name) => [...targets.matchAll(new RegExp('<' + name + '(?: [^>]*)?>([^<]*)<', 'g'))].map((m) => m[1]);

  row('i1', 'the ids stand in one place', () => {
    const files = ['Spixi-PushService', 'Spixi/Platforms/iOS'].flatMap((d) => readdirSync(join(root, d), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => d + '/' + f.name));
    return {
      files: files.length > 20,
      id: prop('SpixiNextId').join() === 'com.ixilabs.spixi.next' && count(targets, 'spixi.next') === 4,   // the property; the gate tests the finished app id against it (test and text), and the id in the Windows manifest
      group: prop('SpixiNextGroup').join() === 'group.$(SpixiNextId)',
      extension: prop('ApplicationId').join() === '$(SpixiNextId),$(SpixiNextId).Spixi-PushService',
      signing: prop('SpixiNextCertificate').join() === 'Apple Distribution' && prop('SpixiNextProfile').join() === 'Spixi Next App Store,Spixi Next Push App Store',
      nowhereElse: files.filter((f) => /spixi\.next|Spixi Next (Push )?App Store/.test(/\.cs$/.test(f) ? stripCode(rd(f)) : stripXmlComments(rd(f)))).length === 0,
    };
  });
  row('i2', 'the extension reads the same file, and both bundles get their values there', () => {
    const imp = `<Import Project="../Spixi/SpixiNext.targets" Condition="'$(SpixiNext)' != ''" />`, plist = (/<SpixiNextInfoPlistText>([\s\S]*?)<\/SpixiNextInfoPlistText>/.exec(targets) || ['', ''])[1];
    return {
      oneImport: count(ext, imp) === 1 && !/SpixiNext/.test(ext.replace(imp, '')) && norm(ext).endsWith(norm(imp) + ' </Project>'),
      plist: norm(plist) === '<plist version="1.0"> <dict> <key>CFBundleIdentifier</key> <string>$(ApplicationId)</string> <key>CFBundleVersion</key> <string>$(SpixiNextBuild)</string>'
        + ' <key>OneSignal_app_groups_key</key> <string>$(SpixiNextGroup)</string> </dict> </plist>',
      hooked: count(targets, '<CollectAppManifestsDependsOn>$(CollectAppManifestsDependsOn);SpixiNextInfoPlist</CollectAppManifestsDependsOn>') === 1,
      group: count(targets, '<CustomEntitlements Include="com.apple.security.application-groups" Type="StringArray" Value="$(SpixiNextGroup)" />') === 1,
      readBack: /AfterTargets="_ReadAppManifest"/.test(targets) && /AfterTargets="_CompileEntitlements"/.test(targets),
    };
  });
  row('i3', 'the privacy manifest', () => {
    const xml = stripXmlComments(rd('Spixi/Platforms/iOS/SpixiNext.PrivacyInfo.xcprivacy')), kinds = [...xml.matchAll(/NSPrivacyAccessedAPICategory(\w+)</g)].map((m) => m[1]);
    return {
      inBoth: count(targets, '<BundleResource Include="$(MSBuildThisFileDirectory)Platforms\\iOS\\SpixiNext.PrivacyInfo.xcprivacy" LogicalName="PrivacyInfo.xcprivacy" />') === 1,
      noTracking: /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(xml) && !/NSPrivacyTrackingDomains/.test(xml),
      kinds: kinds.sort().join() === 'DiskSpace,FileTimestamp,SystemBootTime,UserDefaults',
      reasons: [...xml.matchAll(/<string>([0-9A-Z]{4}\.1)<\/string>/g)].map((m) => m[1]).sort().join() === '35F9.1,3B52.1,C617.1,CA92.1,E174.1',
    };
  });
  row('i4', 'the icon of the iPhone', () => {
    const name = (/Assets\.xcassets\/(\w+)\.appiconset/.exec(stripXmlComments(rd('Spixi/Platforms/iOS/Info.plist'))) || [])[1], ground = (s) => norm((/<defs>[\s\S]*?(?=<g |<\/svg>)/.exec(stripXmlComments(s)) || [''])[0]);
    const svg = (p, f) => rd(ICONS + 'next/' + p + '/' + f);
    return {
      name: name === 'appicon_ios' && count(targets, `<MauiIcon Condition="$(TargetFramework.Contains('-ios')) and '$(IsAppExtension)' != 'true'" Include="$(SpixiNextIconDir)${name}.svg" />`) === 1,
      ground: PICKS.every((p) => ground(svg(p, 'appicon.svg')).length > 300 && ground(svg(p, 'appicon_ios.svg')) === ground(svg(p, 'appicon.svg'))),
      square: PICKS.every((p) => /<rect width="1024" height="1024" fill="#[0-9A-F]{6}"\/>/.test(svg(p, 'appicon_ios.svg')) && !/clip-path|rx=/.test(svg(p, 'appicon_ios.svg'))),
      size: PICKS.every((p) => svg(p, 'appicon_ios.svg').includes('<g transform="translate(512 512) scale(1.6) translate(-512 -512)">')),
    };
  });
  row('i5', 'the script for the Mac', () => {
    const code = sh.replace(/^\s*#.*$/gm, ''), ps = rd('scripts/device/spixi-next.ps1');
    const words = (s, re) => [...((re.exec(s) || ['', ''])[1]).matchAll(/'([^']+)'/g)].map((m) => m[1]).join('|');
    const removes = code.split('\n').filter((l) => /\brm\b/.test(l)).map(norm);
    return {
      ascii: sh.length > 5000 && /^[\x09\x0A\x20-\x7E]*$/.test(sh),
      oneSource: ['SpixiNextId 1', 'SpixiNextCertificate 1', 'SpixiNextProfile 1', 'SpixiNextProfile 2', 'SpixiNextBuild 1'].every((p) => code.includes('$(prop ' + p + ')')) && !/spixi\.next|App Store'|Codesign/.test(code),
      sendsNothing: !/altool|notarytool|iTMSTransporter|curl|upload|git push/i.test(code),
      noPassword: !/password|read -s|security unlock|set-key-partition/i.test(code),
      words: words(ps, /foreach \(\$w in @\(([^)]*)\)\)/) !== '' && words(code, /for word in ([^;]*);/) === words(ps, /foreach \(\$w in @\(([^)]*)\)\)/),
      removes: removes.length === 2 && removes[0].startsWith("trap 'rm -rf \"${tmp:?}\"/spixi-next;") && removes[1] === 'rm -rf "${dir:?}/bin/Next" "${dir:?}/obj/Next"',
    };
  });
}
