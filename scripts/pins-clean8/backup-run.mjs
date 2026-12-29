/* clean8 — the proof that an account backup tells the user the same thing after BackupPage.backupAccount() answers one of three words (made, refused,
 * failed) in place of true / false and a static flag. BY HAND, not a pin and not part of the smoke (it needs the .NET SDK, git, and Ixian-Core beside the repo):
 *   node scripts/pins-clean8/backup-run.mjs --old <rev> [--breaks]
 * The REAL BackupPage of <rev> and of the work tree run over the stand-ins of scripts/pins-revfix3/flow (the real Ixian-Core wallet, real folders), each with
 * its two REAL callers: the page's own word (BackupPage.onNavigating → onBackupAccount) and the branch of SettingsPage.onNavigating for
 * ixian:backupAccount with runBackupThenPush (their text is cut out of SettingsPage.xaml.cs; that page itself is not compiled here).
 * THE TABLE: 9 ends of a backup x 2 callers x 2 language states (the English file; no file, so the texts in the code), and two rows of seven backups
 * one after the other in one process. The ends: made · the share is cancelled · the file is not saved · the older file can be gone (these four are
 * "made" for the answer) · refused with no stored password, an empty one, a wrong one · failed at the share, failed at the archive.
 * A row is: the native alerts (which page shows them, the title, the text, the button), the pushes to the page, the stored date. Before and now: equal, row by row.
 * --breaks: each change below, made in a copy of the work tree, must make a row differ.
 * LIMITS: Linux; the stand-ins take the place of MAUI, of the share sheet and of the password store. A row does not hold: the ORDER of the alert and the
 * push (pins-s16/b-l8 `alertBoth` holds, as text, that the page alerts before its push, and that Settings alerts inside the function that it gives to
 * runBackupThenPush; no pin holds that runBackupThenPush awaits that function before its push), the argument of the push and the page that gets it
 * (only its name), the log lines, and the date itself (only "none" or "now"). Two backups AT THE SAME TIME are not run: there
 * the form of before could show the text of the other backup (one flag for both), and the form of now cannot. That is the one difference, and it is wanted. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..', '..'), core = resolve(root, '..', 'Ixian-Core');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const old = arg('--old');
if (!old) { console.error('usage: node scripts/pins-clean8/backup-run.mjs --old <rev> [--breaks]'); process.exit(2); }
const work = mkdtempSync(join(tmpdir(), 'backup-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const stop = (m) => { console.error('backup-run: ' + m); process.exit(2); };
const SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', BP = 'Spixi/Pages/Settings/BackupPage.xaml.cs', LANG = 'Spixi/Resources/Raw/lang/en-us.txt';
const PARTS = ['Spixi/Pages', 'Spixi/Utils', 'Spixi/Meta', LANG];   // what the build of the flow project reads from a tree

const braces = (t, at) => { let d = 0; for (let k = t.indexOf('{', at); k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return k; } return -1; };
/* one side: the tree at `dir` → the built run */
function build(name, dir) {
  const b = join(work, 'build-' + name);
  cpSync(join(here, '..', 'pins-revfix3', 'flow'), b, { recursive: true });
  rmSync(join(b, 'Program.cs')); cpSync(join(here, 'backup', 'Program.cs'), join(b, 'Program.cs'));
  // the stand-ins say WHICH page shows an alert, and its button
  let fakes = readFileSync(join(b, 'Fakes.cs'), 'utf8');
  for (const [a, z] of [['public Task displaySpixiAlert(string t, string m, string c) { UI.alerts.Add(t + " | " + m);', 'public Task displaySpixiAlert(string t, string m, string c) { UI.alerts.Add("on the page: " + t + " | " + m + " | " + c);'],
    ['public Task DisplayAlert(string t, string m, string c) { SPIXI.UI.alerts.Add(t + " | " + m);', 'public Task DisplayAlert(string t, string m, string c) { SPIXI.UI.alerts.Add("on the root page: " + t + " | " + m + " | " + c);']]) {
    if (fakes.split(a).length !== 2) stop('a stand-in of pins-revfix3/flow/Fakes.cs moved'); fakes = fakes.replace(a, () => z);
  }
  writeFileSync(join(b, 'Fakes.cs'), fakes);
  const node = readFileSync(join(dir, 'Spixi/Meta/Node.cs'), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
  const na = node.indexOf('        static public bool loadWallet(string password)'), nb = node.indexOf('        static public void connectToNetwork()');
  if (na < 0 || nb < na) stop('the wallet part of Node.cs was not found');
  writeFileSync(join(b, 'NodeSlice.cs'), 'using IXICore; using IXICore.Meta; using System; using System.Collections.Generic; using System.IO;\nnamespace SPIXI.Meta { public static class Node {\n' + node.slice(na, nb) + '\n} }\n');
  // the second caller: the branch of SettingsPage for the word, and the method that it calls
  const sp = readFileSync(join(dir, SP), 'utf8').replace(/\r\n/g, '\n');
  const t = sp.indexOf('else if (current_url.Equals("ixian:backupAccount", StringComparison.Ordinal))'), m = sp.indexOf('private async void runBackupThenPush(Func<Task> backup)');
  if (t < 0 || m < 0 || sp.indexOf('ixian:backupAccount"', t + 40) >= 0) stop('the branch of ixian:backupAccount or runBackupThenPush was not found in ' + name);
  writeFileSync(join(b, 'SettingsCaller.cs'), 'using System; using System.Threading.Tasks; using IXICore.Meta;\nnamespace SPIXI { public class SettingsCaller : SpixiContentPage {\npublic void word()\n'
    + sp.slice(sp.indexOf('{', t), braces(sp, t) + 1) + '\n' + sp.slice(m, braces(sp, m) + 1) + '\n} }\n');
  const mk = spawnSync('dotnet', ['build', b, '-v', 'q', '-nologo', '-o', join(work, 'bin-' + name), '-p:SpixiRoot=' + dir, '-p:CoreRoot=' + core], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (mk.status !== 0) return { error: (mk.stdout || '').split('\n').filter((l) => / error /.test(l)).slice(0, 4).join('\n') };
  return { bin: join(work, 'bin-' + name, 'flow.dll') };
}
const empty = join(work, 'no-lang.txt'); writeFileSync(empty, '');
const base = join(work, 'base');
let n = 0;
function run(side, dir, caller, steps, lang) {
  const d = join(work, 'run-' + (n++));
  if (!side.base) {   // the account of this side, made one time
    side.base = join(work, 'base-' + n); mkdirSync(side.base);
    const s = spawnSync('dotnet', [side.bin, 'setup', join(side.base, 'u')], { encoding: 'utf8', env: { ...process.env, FLOW_LANG: join(dir, LANG) } });
    if (s.status !== 0) stop('setup failed\n' + ((s.stdout || '') + (s.stderr || '')).slice(-600));
  }
  cpSync(side.base, d, { recursive: true });
  const r = spawnSync('dotnet', [side.bin, 'run', join(d, 'u'), caller, steps.join(',')], { encoding: 'utf8', env: { ...process.env, FLOW_LANG: lang ? join(dir, LANG) : empty } });
  const rows = ((r.stdout || '') + (r.stderr || '')).split('\n').filter((l) => /^(STEP|Unhandled)/.test(l));
  return rows.length === steps.length ? rows : ['NO RESULT ' + ((r.stdout || '') + (r.stderr || '')).slice(-300)];
}
const ENDS = ['made', 'cancel', 'notSaved', 'lost', 'refusedNull', 'refusedEmpty', 'refusedWrong', 'failShare', 'failZip'];
const SEQ = ['failShare', 'refusedNull', 'made', 'failZip', 'refusedWrong', 'failShare', 'made'];
const CASES = [];
for (const caller of ['page', 'settings']) for (const lang of [true, false]) { for (const e of ENDS) CASES.push([caller, [e], lang]); }
for (const caller of ['page', 'settings']) CASES.push([caller, SEQ, true]);
const table = (side, dir) => CASES.map(([caller, steps, lang]) => run(side, dir, caller, steps, lang).map((row) => caller + (lang ? '' : ' (no language file)') + ' · ' + row));

/* the tree of before: the files that the build reads, from git */
const oldDir = join(work, 'old'); mkdirSync(oldDir);
const ar = spawnSync('sh', ['-c', 'git -C "' + root + '" archive ' + old + ' ' + PARTS.join(' ') + ' | tar -x -C "' + oldDir + '"'], { encoding: 'utf8' });
if (ar.status !== 0) stop('git archive ' + old + ' failed: ' + ar.stderr);
const before = build('old', oldDir), now = build('new', root);
if (before.error || now.error) stop('a side does not compile\n' + (before.error || now.error));
const tOld = table(before, oldDir), tNew = table(now, root);
let diff = 0, rows = 0;
tOld.forEach((c, i) => c.forEach((row, k) => { rows++; if (row !== tNew[i][k] || /NO RESULT|Unhandled/.test(row)) { diff++; if (diff <= 12) console.log('DIFFERENT\n   before: ' + row + '\n   now:    ' + tNew[i][k]); } }));
if (process.argv.includes('--table')) for (const c of tNew) for (const row of c) console.log(row);
const seen = new Set(tNew.flat().map((r) => r.replace(/^.*\| alerts: /, '').replace(/ \| pushes:.*$/, '')));
console.log('## ' + CASES.length + ' runs, ' + rows + ' rows; ' + seen.size + ' different alert answers are in the table');
console.log(diff === 0 ? 'BACKUP EQUAL: ' + rows + ' rows (the ends of a backup x 2 callers x 2 language states, and 2 rows of backups in one process)' : 'BACKUP NOT EQUAL: ' + diff + ' of ' + rows + ' rows differ');
let bad = diff === 0 ? 0 : 1;

const BREAKS = [
  [BP, 'result == BackupResult.Failed ? SpixiLocalization', 'result != BackupResult.Failed ? SpixiLocalization', 'the two texts change places'],
  [BP, '                    return BackupResult.Refused;', '                    return BackupResult.Failed;', 'a refused backup answers "failed"'],
  [BP, '                return BackupResult.Failed;', '                return BackupResult.Made;', 'an exception answers "made"'],
  [BP, '            if (result != BackupResult.Made)\n            {\n                alertBackupNotMade(this, result);', '            {\n                alertBackupNotMade(this, result);', 'the page alerts for a backup that was made'],
  [SP, '                    if (result != BackupPage.BackupResult.Made)\n', '                    if (result == BackupPage.BackupResult.Refused)\n', 'Settings does not alert for a backup that failed'],
  [SP, '                await backup();\n                BackupPage.pushBackupStatus(this);', '                await backup();', 'Settings does not push the date after a backup'],
];
if (process.argv.includes('--breaks') && !bad) {
  BREAKS.forEach(([file, find, put, why], i) => {
    const dir = join(work, 'break' + i);
    for (const p of PARTS) cpSync(join(root, p), join(dir, p), { recursive: true, filter: (x) => !/[\\/](bin|obj)([\\/]|$)/.test(x) });
    const text = readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    if (text.split(find).length !== 2) { console.log('✗ "' + find.slice(0, 50) + '" stands ' + (text.split(find).length - 1) + ' times'); bad = 1; return; }
    writeFileSync(join(dir, file), text.replace(find, () => put));
    const side = build('break' + i, dir);
    if (side.error) { console.log('✗ ' + why + ' → the break does not compile: ' + side.error.slice(0, 200)); bad = 1; return; }
    const t = table(side, dir); let d = 0;
    tOld.forEach((c, x) => c.forEach((row, k) => { if (row !== (t[x][k] || '')) d++; }));
    console.log((d > 0 ? '✓ ' : '✗ ') + why + ' → ' + d + ' rows differ'); if (d === 0) bad = 1;
  });
}
console.log(bad ? 'backup-run: NOT PROVED' : 'backup-run: PROVED' + (process.argv.includes('--breaks') ? ', every break is seen' : ''));
process.exit(bad);
