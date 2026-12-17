/* The Mac signing group and its gate, EVALUATED by MSBuild. BY HAND, not a pin (it needs `dotnet`, no workload, no network):
 *   node scripts/pins-macsign/eval.mjs [--csproj <file>]
 * It takes every PropertyGroup of Spixi.csproj that sets a Codesign property, and the target SpixiMacSignGate, verbatim and in file order,
 * into a bare project with a stub PrepareForBuild, and runs one build per case: the three values that MSBuild gives, or the refusal.
 * LIMIT: the Apple SDK is not there: what it does with the values is for the Mac. Exit 0 = every case held. */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const at = process.argv.indexOf('--csproj');
const file = at > 0 ? resolve(process.argv[at + 1]) : join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'Spixi', 'Spixi.csproj');
const text = stripXmlComments(readFileSync(file, 'utf8'));
const groups = [...text.matchAll(/<PropertyGroup\b[^>]*>[\s\S]*?<\/PropertyGroup>/g)].map((m) => m[0]).filter((g) => g.includes('<Codesign'));
const gate = (/<Target Name="SpixiMacSignGate"[\s\S]*?<\/Target>/.exec(text) || [''])[0];
const dir = mkdtempSync(join(tmpdir(), 'macsign-eval-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
writeFileSync(join(dir, 'p.proj'), '<Project>\n' + groups.join('\n') + '\n' + gate + '\n<Target Name="PrepareForBuild" />\n'
  + '<Target Name="Build" DependsOnTargets="PrepareForBuild"><Message Importance="high" Text="OUT[$(CodesignKey)|$(CodesignProvision)|$(CodesignEntitlements)]" /></Target>\n</Project>\n');
const MAC = 'net10.0-maccatalyst', IOS = 'net10.0-ios', SIGNED = 'Apple Development|Spixi Mac Development|Platforms/MacCatalyst/Entitlements.Dev.plist';
const IOS_DEV = 'iPhone Developer||Platforms/iOS/Entitlements.plist', IOS_STORE = 'iPhone Developer||Platforms/iOS/Entitlements.Release.plist';
const CASES = [
  ['Mac, no property', MAC, {}, '||'], ['Mac, empty property', MAC, { SpixiMacSign: '' }, '||'], ['Mac Release, no property', MAC, { Configuration: 'Release' }, '||'],
  ['Mac, dev', MAC, { SpixiMacSign: 'dev' }, SIGNED], ['Mac, DEV (MSBuild compares without letter case)', MAC, { SpixiMacSign: 'DEV' }, SIGNED],
  ...['store', 'sandbox', 'true', 'dev ', 'develop'].map((v) => ['Mac, "' + v + '"', MAC, { SpixiMacSign: v }, 'REFUSED']),
  ['iOS, no property', IOS, {}, IOS_DEV], ['iOS, dev', IOS, { SpixiMacSign: 'dev' }, IOS_DEV], ['iOS store Release', IOS, { Configuration: 'Release', SpixiStoreRelease: 'true' }, IOS_STORE],
  ['Android, dev', 'net10.0-android', { SpixiMacSign: 'dev' }, '||'], ['Windows, dev', 'net10.0-windows10.0.19041.0', { SpixiMacSign: 'dev' }, '||'],
];
let bad = groups.length === 3 && gate ? 0 : 1;
if (bad) console.log('✗ the project has ' + groups.length + ' Codesign groups (3 expected), gate ' + !!gate);
for (const [name, tfm, props, want] of CASES) {
  const args = ['msbuild', join(dir, 'p.proj'), '-nologo', '-v:n', '-t:Build', '-p:TargetFramework=' + tfm, ...Object.entries(props).map(([k, v]) => '-p:' + k + '=' + v)];
  const r = spawnSync('dotnet', args, { encoding: 'utf8', env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' } });
  const out = String(r.stdout) + String(r.stderr);
  const got = r.status !== 0 && /error : SpixiMacSign=.* is not a known value/.test(out) ? 'REFUSED' : r.status === 0 ? (/OUT\[(.*)\]/.exec(out) || [])[1] : 'FAILED ' + out.slice(-300);
  if (got !== want) bad += 1;
  console.log((got === want ? '✓ ' : '✗ ') + name + ' → ' + got + (got === want ? '' : '   wanted ' + want));
}
console.log('EVAL: ' + (bad ? bad + ' case(s) missed' : CASES.length + '/' + CASES.length + ' cases held'));
process.exit(bad ? 1 : 0);
