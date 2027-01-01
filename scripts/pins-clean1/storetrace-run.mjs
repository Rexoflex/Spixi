/* clean1 — the proof that SPeerRows (one class) does what SAppDeclines, SAppJoins and SVoicePlayed (three copies) did. BY HAND, not a pin and not part of
 * the smoke (it needs the .NET SDK and git):
 *   node scripts/pins-clean1/storetrace-run.mjs --old <rev> [--breaks]
 * storetrace/Program.cs makes the same calls against the stores of ONE tree and prints one row per call: the answer, each call to the preferences, the
 * preferences, the local-only file and the log lines. This script builds it for <rev> (the files as git has them) and for the work tree; the two tables
 * must be equal, row by row. The rows: every member with empty and null arguments, the hex case, three peers with a shared start, a restart, a wipe, values
 * and a file that an older version stored (also parts that do not parse, and more entries than the cap), the cap, and a store that fails (read, write,
 * remove, the folder of the file).
 * --breaks: each of the changes below, made in a copy of the work tree's files, must change at least one row (else the table would prove nothing).
 * LIMITS: one thread; the stores of the harness are stand-ins for MAUI's preferences (a dictionary that can be told to throw). The time of the
 * deferred write is not in the table: the file is written out before each row. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..', '..');
const at = process.argv.indexOf('--old'), old = at > 0 ? process.argv[at + 1] : null, breaks = process.argv.includes('--breaks');
if (!old) { console.error('usage: node scripts/pins-clean1/storetrace-run.mjs --old <rev> [--breaks]'); process.exit(2); }
const FILES = ['SAppDeclines.cs', 'SAppJoins.cs', 'SVoicePlayed.cs', 'SLocalOnlyStore.cs', 'SPeerRows.cs'];
const BREAKS = [
  ['SPeerRows.cs', 'set.Remove(list[0]);', '', 'an entry that left at the cap still reads as there'],
  ['SPeerRows.cs', 'if (set!.Contains(e))', 'if (false)', 'a repeat is written again'],
  ['SPeerRows.cs', 'msgIdHex.ToLowerInvariant()', 'msgIdHex', 'the hex case makes two rows'],
  ['SPeerRows.cs', 'Preferences.Default.Remove(key);', 'if (!localOnly) Preferences.Default.Remove(key);', 'a wipe leaves a copy that was never moved'],
  ['SPeerRows.cs', 'set = new HashSet<string>(list!, StringComparer.Ordinal);\n                        persist();', 'persist();', 'a contact that left still reads as there'],
  ['SAppDeclines.cs', 'localOnly: true', 'localOnly: false', 'the declined rows change their place'],
  ['SAppJoins.cs', 'localOnly: true', 'localOnly: false', 'the joined rows change their place'],
  ['SVoicePlayed.cs', 'CAP = 4096', 'CAP = 4095', 'another cap'],
];
const work = mkdtempSync(join(tmpdir(), 'storetrace-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const stop = (m) => { console.error('storetrace: ' + m); process.exit(2); };

function table(name, tree) {
  const build = join(work, 'build-' + name);
  cpSync(join(here, 'storetrace'), build, { recursive: true });
  const mk = spawnSync('dotnet', ['build', build, '-v', 'q', '-nologo', '-o', join(work, 'bin-' + name), '-p:Tree=' + tree], { encoding: 'utf8' });
  if (mk.status !== 0) stop('the build for ' + name + ' failed\n' + (mk.stdout + mk.stderr).slice(-1500));
  const r = spawnSync('dotnet', [join(work, 'bin-' + name, 'storetrace.dll')], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) stop('the run for ' + name + ' failed\n' + (r.stdout + r.stderr).slice(-1500));
  return r.stdout.split('\n').filter((l) => /^(##|\d{3} )/.test(l));
}
function treeOf(name, read) {
  const dir = join(work, name, 'Spixi', 'Meta');
  mkdirSync(dir, { recursive: true });
  for (const f of FILES) { const text = read(f); if (text !== null) writeFileSync(join(dir, f), text); }
  return join(work, name);
}
const differ = (a, b) => { const n = Math.max(a.length, b.length), out = []; for (let i = 0; i < n; i++) if (a[i] !== b[i]) out.push(i); return out; };

const before = table('old', treeOf('old', (f) => { const r = spawnSync('git', ['show', old + ':Spixi/Meta/' + f], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }); return r.status === 0 ? r.stdout : null; }));
const mine = (f) => (existsSync(join(root, 'Spixi/Meta', f)) ? readFileSync(join(root, 'Spixi/Meta', f), 'utf8') : null);
const now = table('new', treeOf('new', mine));
const d = differ(before, now);
console.log('storetrace: ' + before.length + ' rows of ' + old + ', ' + now.length + ' rows of the work tree, ' + d.length + ' differ');
for (const i of d.slice(0, 10)) console.log('  old: ' + String(before[i]).slice(0, 400) + '\n  new: ' + String(now[i]).slice(0, 400));
let bad = d.length || before.length < 300 ? 1 : 0;
if (breaks && !bad) {
  for (const [f, find, put, why] of BREAKS) {
    const name = 'break' + BREAKS.findIndex((b) => b[3] === why);
    const tree = treeOf(name, (g) => { const t = mine(g); if (g !== f || t === null) return t; if (t.split(find).length !== 2) stop('"' + find + '" stands ' + (t.split(find).length - 1) + ' times in ' + f); return t.replace(find, () => put); });
    const n = differ(before, table(name, tree)).length;
    console.log((n ? '✓ ' : '✗ ') + why + ' → ' + n + ' rows differ');
    if (!n) bad = 1;
  }
}
console.log(bad ? 'storetrace: NOT EQUAL' : 'storetrace: EQUAL' + (breaks ? ', every break changes the table' : ''));
process.exit(bad);
