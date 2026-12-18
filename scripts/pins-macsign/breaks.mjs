/* The deliberate breaks of a-sign and of eval.mjs. BY HAND: node scripts/pins-macsign/breaks.mjs [<id> ...] [--dry]  (pins-macshare/break-kit.mjs) */
import { runBreaks } from '../pins-macshare/break-kit.mjs';

const PROJ = 'Spixi/Spixi.csproj', DEV = 'Spixi/Platforms/MacCatalyst/Entitlements.Dev.plist';
const COND = "<PropertyGroup Condition=\"$(TargetFramework.Contains('-maccatalyst')) and '$(SpixiMacSign)' == 'dev'\">";
const GATE = "Condition=\"'$(SpixiMacSign)' != '' and '$(SpixiMacSign)' != 'dev'\">";
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const E = (id, why, find, replace, red) => ({ id, kind: 'eval', file: PROJ, why, find, replace, red });

runBreaks('pins-macsign/a-sign', 'macsign', [
  { id: 'f1', file: 'Spixi/Platforms/MacCatalyst/Entitlements.plist', why: 'a file that MAUI gives to every Mac build', add: '<plist version="1.0"><dict/></plist>\n', red: { a1: ['noAutoFile', 'oneFile'] } },
  P('f2', DEV, 'a second entitlement', '</array>\n', '</array>\n\t<key>com.apple.security.get-task-allow</key><true/>\n', { a1: ['oneKey'] }),
  P('f3', DEV, 'a wider group', 'com.ixilabs.spixi', '*', { a1: ['oneKey'] }),
  P('g1', PROJ, 'another profile name', 'Spixi Mac Development</CodesignProvision>', 'Spixi Mac App Store</CodesignProvision>', { a2: ['group'] }),
  P('g2', PROJ, 'every non-empty value signs', COND, COND.replace("== 'dev'", "!= ''"), { a2: ['nowhereElse', 'group'], a3: ['base', 'parts'] }),
  P('g3', PROJ, 'the gate lets another value pass', GATE, GATE.replace("!= 'dev'", "== 'x'"), { a2: ['target'] }),
  P('g4', PROJ, 'the property gets a default', '<CodesignKey>iPhone Developer</CodesignKey>', '<CodesignKey>iPhone Developer</CodesignKey><SpixiMacSign>dev</SpixiMacSign>', { a2: ['nowhereElse'], a3: ['base'] }),
  P('g5', PROJ, 'the iOS group changes', 'Platforms/iOS/Entitlements.plist</CodesignEntitlements>', 'Platforms/iOS/Entitlements.Release.plist</CodesignEntitlements>', { a3: ['base'] }),
  E('e1', 'the group for every platform', "$(TargetFramework.Contains('-maccatalyst')) and '$(SpixiMacSign)' == 'dev'", "'$(SpixiMacSign)' == 'dev'", ['iOS, dev', 'Android, dev', 'Windows, dev']),
  E('e2', 'the group without the property', "$(TargetFramework.Contains('-maccatalyst')) and '$(SpixiMacSign)' == 'dev'", "$(TargetFramework.Contains('-maccatalyst'))", ['Mac, no property', 'Mac, empty property', 'Mac Release, no property']),
  E('e3', 'the gate is gone', GATE, 'Condition="false">', ['store', 'sandbox', 'true', 'dev ', 'develop'].map((v) => 'Mac, "' + v + '"')),
]);
