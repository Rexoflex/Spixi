/* The files of Resources/Raw that the app packs are the files of the repository. BY HAND, not a pin (it needs `dotnet`, no workload, no network):
 *   node scripts/pins-final2/package.mjs [--tree <checkout>]   the real Spixi.csproj, run by MSBuild up to PrepareForBuild for the four targets
 *   node scripts/pins-final2/package.mjs --breaks              the same on a copy with one fault each: every fault must be found
 * For each target and each build (Debug, Release, store; Spixi Next on its two): the MauiAsset items after PrepareForBuild have the names of the files below
 * Resources/Raw, each once, and each item points at the file of that name in the repository. Then the store gate: three builds that it refuses.
 * LIMIT: MAUI itself is not loaded and no package is built, so a target that hooks a later step, and a file that goes in by another kind of item
 * (AndroidAsset), are not seen here: the smoke row "the package holds the files of the repository" refuses the two in the text of the two project files.
 * Exit 0 = every case held. */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), at = args.indexOf('--tree');
const repo = at === -1 ? resolve(dirname(fileURLToPath(import.meta.url)), '..', '..') : resolve(args[at + 1]);
const work = mkdtempSync(join(tmpdir(), 'final2-package-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
/* The SDK stops a build of a project whose workload is missing. Nothing before PrepareForBuild needs it. */
const stub = join(work, 'no-workload.targets');
writeFileSync(stub, '<Project><Target Name="_CheckForMissingWorkload" /><Target Name="_CheckForUnsupportedTargetPlatformIdentifier" /></Project>');

const TARGETS = { Android: 'net10.0-android', iPhone: 'net10.0-ios', Mac: 'net10.0-maccatalyst', Windows: 'net10.0-windows10.0.19041.0' };
const BUILDS = { Debug: { Configuration: 'Debug' }, Release: { Configuration: 'Release' }, store: { Configuration: 'Release', SpixiStoreRelease: 'true' } };
const slash = (s) => s.replace(/\\/g, '/');

function build(tree, target, props) {
  const obj = mkdtempSync(join(work, 'obj-')) + '/';
  const all = { TargetFramework: target, CustomAfterMicrosoftCommonTargets: stub, BaseIntermediateOutputPath: obj, IntermediateOutputPath: obj, OutDir: join(obj, 'out/'), ...props };
  const r = spawnSync('dotnet', ['msbuild', join(tree, 'Spixi', 'Spixi.csproj'), '-nologo', '-t:PrepareForBuild', '-getItem:MauiAsset', ...Object.entries(all).map(([k, v]) => '-p:' + k + '=' + v)],
    { encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' } });
  const out = r.stdout + r.stderr;
  if (r.status !== 0) return { error: (/error *: (.*?)(?: \[|$)/m.exec(out) || ['', out.slice(-300)])[1] };
  return { items: JSON.parse(r.stdout).Items.MauiAsset.map((i) => [slash(i.LogicalName), slash(i.FullPath)]) };
}
const filesOf = (dir, pre = '') => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesOf(join(dir, e.name), pre + e.name + '/') : [pre + e.name]));

/** '' when the package holds the files of the repository, else what differs. */
function packageFault(tree, target, props) {
  const raw = join(tree, 'Spixi', 'Resources', 'Raw'), { error, items } = build(tree, target, props);
  if (error !== undefined) return 'no build: ' + error;
  const want = filesOf(raw), names = items.map(([name]) => name);
  const missing = want.filter((f) => !names.includes(f)), extra = names.filter((f, i) => !want.includes(f) || names.indexOf(f) !== i);
  const moved = items.filter(([name, path]) => path !== slash(join(raw, name))).map(([name]) => name);
  if (missing.length + extra.length + moved.length) return 'missing ' + missing.slice(0, 3) + ' · extra ' + extra.slice(0, 3) + ' · from another place ' + moved.slice(0, 3);
  return want.length > 100 ? '' : 'only ' + want.length + ' files';
}

let n = 0, bad = 0;
const say = (good, text) => { n += 1; if (!good) bad += 1; console.log((good ? '✓ ' : '✗ ') + text); };

if (!args.includes('--breaks')) {
  const next = { ...BUILDS.store, SpixiNext: 'true' }, x64 = (name) => (name === 'Windows' ? { Platform: 'x64' } : {});
  for (const [name, target] of Object.entries(TARGETS)) for (const [kind, props] of Object.entries({ ...BUILDS, ...(/Android|Windows/.test(name) ? { 'Spixi Next': next } : {}) })) {
    const fault = packageFault(repo, target, { ...props, ...x64(name) });
    say(!fault, name + ' ' + kind + ': ' + (fault || 'the files of the repository'));
  }
  for (const [name, props, words] of [
    ['a Debug build', { Configuration: 'Debug', SpixiStoreRelease: 'true' }, 'needs Configuration=Release'],
    ['the developer tools', { ...BUILDS.store, SpixiDevCoexist: 'true' }, 'SpixiDevCoexist=true adds the developer tools'],
    ['the word of the developer tools', { ...BUILDS.store, DefineConstants: 'SPIXI_DEV_COEXIST' }, 'SPIXI_DEV_COEXIST is in DefineConstants'],
  ]) {
    const { error = 'it was built' } = build(repo, TARGETS.Android, props);
    say(error.includes(words), 'the store gate refuses ' + name + ': ' + error);
  }
} else {
  const tree = join(work, 'repo'), proj = join(tree, 'Spixi', 'Spixi.csproj'), raw = 'Resources\\Raw\\html\\';
  mkdirSync(join(tree, 'Spixi', 'Resources'), { recursive: true });
  cpSync(join(repo, 'Spixi', 'Resources', 'Raw'), join(tree, 'Spixi', 'Resources', 'Raw'), { recursive: true });
  cpSync(join(repo, 'Spixi', 'SpixiNext.targets'), join(tree, 'Spixi', 'SpixiNext.targets'));
  if (existsSync(join(repo, '..', 'Ixian-Core'))) symlinkSync(join(repo, '..', 'Ixian-Core'), join(work, 'Ixian-Core'), 'junction');
  writeFileSync(join(tree, 'other.css'), ':root{}');
  const text = readFileSync(join(repo, 'Spixi', 'Spixi.csproj'), 'utf8'), end = text.lastIndexOf('</Project>');
  const target = (body, when = '') => text.slice(0, end) + '<Target Name="Fault" BeforeTargets="PrepareForBuild"' + when + '><ItemGroup>' + body + '</ItemGroup></Target>' + text.slice(end);
  const REL = " Condition=\"'$(Configuration)' == 'Release'\"";
  for (const [name, project, words] of [
    ['no fault', text, ''],
    ['a style sheet from another place', target('<MauiAsset Remove="' + raw + 'spixi.tokens.css" /><MauiAsset Include="..\\other.css" LogicalName="html\\spixi.tokens.css" />', REL), 'from another place html/spixi.tokens.css'],
    ['a page is left out', target('<MauiAsset Remove="' + raw + 'chat.html" />', REL), 'missing html/chat.html'],
    ['a file more', target('<MauiAsset Include="..\\other.css" LogicalName="html\\other.css" />', REL), 'extra html/other.css'],
    ['a page is there twice', target('<MauiAsset Include="' + raw + 'chat.html" LogicalName="html\\chat.html" />', REL), 'extra html/chat.html'],
  ]) {
    writeFileSync(proj, project);
    const debug = packageFault(tree, TARGETS.Android, BUILDS.Debug), fault = packageFault(tree, TARGETS.Android, BUILDS.Release);
    say(!debug && (words ? fault.includes(words) : !fault), name + ': ' + (fault || 'found nothing') + (debug ? ' · Debug: ' + debug : ''));
  }
}
console.log('PACKAGE: ' + (bad ? bad + ' case(s) missed' : n + '/' + n + ' cases held'));
process.exitCode = bad ? 1 : 0;
