/* ==== Mac signing is opt-in: -p:SpixiMacSign=dev signs a Mac build with the Keychain entitlement; every other build stays as it was (packet P150).
 *   a1 files     no file named Entitlements.plist (any letter case) in Spixi/Platforms/MacCatalyst (MAUI gives that file to every Mac build);
 *                Entitlements.Dev.plist has the one key keychain-access-groups with the one group of the app, and nothing else.
 *   a2 group     the project names SpixiMacSign in one property group (Mac Catalyst AND the value dev; the key, the profile and the file word
 *                for word) and in one target (any other non-empty value stops the build), and nowhere else.
 *   a3 base      the project without that group, that target and the comment is the base project (SHA-256), so the iOS signing group and every
 *                other line are the base lines; no other project or props file of the repo names SpixiMacSign or a Codesign property of the Mac.
 * LIMITS (source text): MSBuild does not run here; scripts/pins-macsign/eval.mjs EVALUATES the group and the target with the real MSBuild
 *   (by hand, it needs dotnet). Not seen: a property that comes from an environment variable or a .user file, what the Apple SDK does with
 *   the three values, whether the profile exists and has the entitlement (the walk, card M-SIGN).
 * Deliberate breaks (#802): scripts/pins-macsign/breaks.mjs. */
import { norm, sha, count, failing } from '../pins-macshare/kit.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const DIR = 'Spixi/Platforms/MacCatalyst', PROJ = 'Spixi/Spixi.csproj';
const BASE_PROJ = '25fc70b37561fc377b3a27ca07e37894d8ed574a1491fbdb063404e6afa2c0db';   // the base 1e55b66d, white space folded
const PLIST = '<?xml version="1.0" encoding="UTF-8"?> <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"> <plist version="1.0"> <dict> <key>keychain-access-groups</key> <array> <string>$(AppIdentifierPrefix)com.ixilabs.spixi</string> </array> </dict> </plist>';
export const GROUP = /\t<PropertyGroup Condition="\$\(TargetFramework\.Contains\('-maccatalyst'\)\) and '\$\(SpixiMacSign\)' == 'dev'">[\s\S]*?<\/PropertyGroup>\n/;
export const TARGET = /\t<Target Name="SpixiMacSignGate"[\s\S]*?<\/Target>\n/;
const COMMENT = /\t<!-- Mac signing, opt-in with -p:SpixiMacSign=dev:[\s\S]*?-->\n/;
const VALUES = '<CodesignKey>Apple Development</CodesignKey> <CodesignProvision>Spixi Mac Development</CodesignProvision> <CodesignEntitlements>Platforms/MacCatalyst/Entitlements.Dev.plist</CodesignEntitlements>';

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join } = h;
  const row = (id, text, o) => { const bad = failing(o); ok(bad.length === 0, '★ macsign ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const plists = readdirSync(join(root, DIR)).filter((f) => /entitlements/i.test(f));
  const proj = readFileSync(join(root, PROJ), 'utf8').replace(/^\uFEFF/, '');
  const group = (GROUP.exec(proj) || [''])[0], target = (TARGET.exec(proj) || [''])[0], comment = (COMMENT.exec(proj) || [''])[0];
  const live = stripXmlComments(proj);

  row('a1 files', 'no Entitlements.plist for every Mac build; Entitlements.Dev.plist = the one key keychain-access-groups', {
    noAutoFile: !plists.some((f) => f.toLowerCase() === 'entitlements.plist'),
    oneFile: JSON.stringify(plists) === '["Entitlements.Dev.plist"]',
    oneKey: norm(readFileSync(join(root, DIR, 'Entitlements.Dev.plist'), 'utf8')) === PLIST,
  });
  row('a2 group', 'SpixiMacSign: one group for Mac Catalyst and dev, one target that refuses any other value', {
    group: norm(group).endsWith(VALUES + ' </PropertyGroup>') && norm(group).split(' > ').length === 1 && count(group, '<Codesign') === 3 && count(norm(group), '> <') === 4,
    target: /^<Target Name="SpixiMacSignGate" BeforeTargets="PrepareForBuild" Condition="'\$\(SpixiMacSign\)' != '' and '\$\(SpixiMacSign\)' != 'dev'"> <Error Text="[^"]+" \/> <\/Target>$/.test(norm(target)),
    nowhereElse: count(live.replace(group, '').replace(target, ''), 'SpixiMacSign') === 0,
  });
  row('a3 base', 'the project without the group, the target and the comment is the base project', {
    parts: group !== '' && target !== '' && comment !== '',
    base: sha(norm(proj.replace(group, '').replace(target, '').replace(comment, '').replace("== 'android'\">24.0<", "== 'android'\">23.0<").replace('"OneSignalSDK.DotNet" Version="6.2.5"', '"OneSignalSDK.DotNet" Version="6.1.9"'))) === BASE_PROJ,   // revfix10 (P170): Android 7 is the lowest version now; pushfreeze (P171): the version of the push package; nothing else moved
  });
}
