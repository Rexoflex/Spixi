/* revfix3 — runs the REAL LaunchPage, EncryptionPassword and BackupPage, RestoreMoves, WalletPassChange, the wallet part of Node.cs and the REAL
 * Ixian-Core (wallet, account storage, contact list; less the five files that need a NuGet package) over stand-ins for MAUI, on real folders. By hand, on Linux:
 *   node scripts/pins-revfix3/flow-run.mjs [--root <tree>] [--quick]     (needs the .NET SDK, gcc, and Ixian-Core beside the repo)
 * 1. The plain ways: Create and Restore over an old account (yes, no, wrong password), a bare wallet file, a password change, a backup.
 * 2. fault.so counts every call that changes something in the account folder. For EACH such call: the process is killed there; the call fails once; the
 *    disk is full from there on; every change is refused from there on. Then the app starts again and the account must open, with its own things in place.
 *    Also: a backup of the SAME account (the same wallet bytes), an old account with no avatar and no account file, an unlock in the same page after a
 *    roll-back that could not finish, a next start that is itself stopped, the same action again after a kill, a second try in the same page while a file is still held, and the first account of a clean device.
 * LIMITS: Linux, one volume. Windows' refusal to move a file that is still open, a power cut (only a killed process is played) and MAUI itself are not here. */
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const root = resolve(arg('--root') || join(here, '..', '..')), core = resolve(root, '..', 'Ixian-Core'), quick = process.argv.includes('--quick');
const work = mkdtempSync(join(tmpdir(), 'flow-')), build = join(work, 'build');
const OLD = 'old-password-1', NEW = 'new-password-2', BAK = 'backup-password-3';
let pass = 0; const bad = [];
const check = (name, ok, more) => { if (ok) pass++; else { bad.push(name); console.log('RED ' + name + '\n    ' + String(more).replace(/\n/g, '\n    ')); } };
const end = (code) => { rmSync(work, { recursive: true, force: true }); process.exit(code); };

cpSync(join(here, 'flow'), build, { recursive: true });
const node = readFileSync(join(root, 'Spixi/Meta/Node.cs'), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
const a = node.indexOf('        static public bool loadWallet(string password)'), b = node.indexOf('        static public void connectToNetwork()');
if (a < 0 || b < a) { console.log('FLOW the wallet part of Node.cs was not found'); end(1); }
writeFileSync(join(build, 'NodeSlice.cs'), 'using IXICore; using IXICore.Meta; using System; using System.Collections.Generic; using System.IO;\nnamespace SPIXI.Meta { public static class Node {\n' + node.slice(a, b) + '\n} }\n');
const cc = spawnSync('gcc', ['-shared', '-fPIC', '-O1', '-o', join(work, 'fault.so'), join(build, 'fault.c'), '-ldl'], { encoding: 'utf8' });
const mk = spawnSync('dotnet', ['build', build, '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:CoreRoot=' + core], { encoding: 'utf8' });
if (cc.status !== 0 || mk.status !== 0) { console.log('FLOW build failed\n' + (cc.stderr || '') + (mk.stdout || '').split('\n').filter((l) => /error/.test(l)).slice(0, 12).join('\n')); end(1); }

const run = (args, env = {}) => new Promise((done) => {
  const p = spawn('dotnet', [join(work, 'bin', 'flow.dll'), ...args], { env: { ...process.env, DOTNET_TieredPGO: '0', DOTNET_gcServer: '0', FLOW_LANG: join(root, 'Spixi/Resources/Raw/lang/en-us.txt'), ...env } });
  let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code, sig) => done({ code, sig, out: out.split('\n').filter((l) => /^(RESULT|OLDWALLET|ALERT|UI|Unhandled)/.test(l)).join('\n') }));
});
const word = (out, k) => (new RegExp('\\b' + k + '=(\\S*)').exec(out) || [])[1];
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
const base = join(work, 'base'); mkdirSync(base);
{ const r = await run(['setup', join(base, 'acc')]); if (r.code !== 0) { console.log('FLOW setup failed ' + r.out); end(1); } }
let nr = 0;
const fresh = () => { const d = join(work, 'c' + (++nr)); cpSync(base, d, { recursive: true }); return join(d, 'acc'); };
const gone = (acc) => rmSync(dirname(acc), { recursive: true, force: true });
const oldThings = 'acc=old0,old1,old2 account=old-account avatar=old-avatar';
const oldContacts = (acc) => files(acc).filter((f) => /^old-contact-/.test(readFileSync(f, 'latin1').slice(0, 20))).length;

/* 1 · the plain ways */
const plain = async (args, test, name) => { const acc = fresh(); const r = await run([args[0], acc, ...args.slice(1)]); check(name, test(r.out, acc), r.out); return acc; };
const started = async (acc, name, test, order = [OLD, NEW, BAK]) => { const r = await run(['start', acc, ...order]); check(name, test(r.out), r.out); gone(acc); };
const asks = (o) => o.split('\n').filter((l) => l.startsWith('ALERT ASK')).length;
for (const [m, text] of [['create', 'If you create a new account'], ['restore', 'If you restore this backup'], ['bare', 'If you restore this backup']]) {
  const no = await plain([m, 'no'], (o) => asks(o) === 1 && o.includes(text) && o.includes(oldThings + ' wallet=old') && /OLDWALLET wallet\.ixi(\n|$)/.test(o) && /UI .*removeLoadingOverlay$/m.test(o) && !/home/.test(o), m + ': Cancel changes nothing and frees the form');
  await started(no, m + ': after Cancel the old account opens', (o) => word(o, 'opened') === OLD && o.includes(oldThings));
  const kept = fresh(); await run([m, kept, 'no']); await started(kept, m + ': after Cancel the date of the last backup stays', (o) => word(o, 'date') === 'old');
}
{ const acc = await plain(['restore', 'wrong'], (o) => asks(o) === 0 && /showPasswordError/.test(o) && o.includes(oldThings + ' wallet=old'), 'restore: a wrong password asks nothing and moves nothing'); gone(acc); }
for (const [m, words, p] of [['create', 'acc= account=new avatar=new-avatar wallet=new', NEW], ['restore', 'acc=bak0,bak1 account=bak-account avatar=bak-avatar wallet=bak', BAK], ['bare', 'acc= account=none avatar=none wallet=bak', BAK]]) {
  const yes = await plain([m], (o, acc) => asks(o) === 1 && o.includes(words) && /OLDWALLET restore-previous\/STAMP\/wallet\.ixi(\n|$)/.test(o) && /UI .*home$/m.test(o) && oldContacts(acc) === 3, m + ': yes puts the old account aside, whole, and the new one has none of its things');
  await started(yes, m + ': the new account opens at the next start', (o) => word(o, 'opened') === p && o.includes(words.replace(/ wallet=.*/, '')));
  const date = fresh(); await run([m, date]); await started(date, m + ': the new account has no date of a backup', (o) => word(o, 'opened') === p && word(o, 'date') === 'none');
  for (const w of [['olddate'], ['olddate', 'nofile']]) { const acc = fresh(); await run([m, acc, ...w]); await started(acc, m + ' ' + w.join(' ') + ': a date of an older version does not go to the new account', (o) => word(o, 'opened') === p && word(o, 'date') === 'none'); }
}
/* revfix14: Core's own copy of the wallet file (`wallet.ixi.<first letters>.bak`) goes aside with the old account; the only one beside the new wallet file is the new account's */
for (const m of ['create', 'restore', 'bare']) {
  const acc = fresh(), oldCopy = 'wallet.ixi.4oldAcct.bak'; cpSync(join(acc, 'wallet.ixi'), join(acc, oldCopy)); const r = await run([m, acc]);
  const top = readdirSync(acc).filter((f) => f.endsWith('.bak')), kept = files(join(acc, 'restore-previous')).filter((f) => f.endsWith(oldCopy));
  check(m + ': the old copy is aside, the new account has its own', r.out.includes('home') && top.length === 1 && /^wallet\.ixi\.[1-9A-HJ-NP-Za-km-z]{8}\.bak$/.test(top[0]) && top[0] !== oldCopy && kept.length === 1, r.out + '\n' + top + '\n' + kept); gone(acc);
}
{ const acc = await plain(['pass'], (o) => /changed=True memOld=False memNew=True fileOld=False fileNew=True side=False/.test(o) && /successfully changed/.test(o), 'password: changed on the disk, no copy left'); await started(acc, 'password: the new one opens', (o) => word(o, 'opened') === NEW); }
{ const acc = await plain(['backup', 'noacc'], (o) => /RESULT ok=True/.test(o) && !/not made/.test(o) && (o.match(/ALERT Did you save/g) || []).length === 2, 'backup: no contacts folder is no error'); gone(acc); }
{ const acc = await plain(['backup', 'throws'], (o) => /RESULT ok=False/.test(o) && (o.match(/ALERT Backup not made \| Something went wrong/g) || []).length === 2, 'backup: an exception says so, for the account and for the wallet file'); gone(acc); }

/* revfix10: the date of the last backup, by the word of the platform (ok = the app saw the whole file; unknown = another app took it) */
{ const n = (o, t) => o.split(t).length - 1, ask = 'ALERT Did you save the backup?', told = 'ALERT Backup not made | The backup was not saved.';
  for (const [w, name, test] of [
    [['ok'], 'a file that was written stores the date and asks nothing', (o) => / date=now/.test(o) && n(o, 'ALERT') === 0],
    [['cancel', 'yes'], 'a cancel stores nothing, asks nothing and says nothing', (o) => / date=old/.test(o) && n(o, 'ALERT') === 0],
    [['fail'], 'a failure says so, asks nothing and stores nothing', (o) => / date=old/.test(o) && n(o, told) === 2 && n(o, 'ALERT') === 2],
    [['lost'], 'a failure that took the older file at that place: the alert, and no date any more', (o) => / date=none/.test(o) && n(o, told) === 2 && n(o, 'ALERT') === 2],
    [['share'], 'another app took it: a yes stores the date', (o) => / date=now/.test(o) && n(o, ask) === 2 && n(o, 'ALERT') === 2],
    [['share', 'no'], 'another app took it: a no stores nothing', (o) => / date=old/.test(o) && n(o, ask) === 2 && n(o, 'ALERT') === 2],
    [['throws'], 'an exception stores nothing', (o) => / date=old/.test(o)],
    [['fail', 'locked'], 'the alert waits until the app is open and no native confirm stands', (o) => /underLock=0/.test(o) && /underQuestion=0/.test(o) && n(o, told) === 2],
    [['ok', 'other'], 'an account that was made meanwhile does not get the date', (o) => / date=none/.test(o)],
  ]) { const acc = await plain(['backup', ...w], test, 'backup ' + w.join(' ') + ': ' + name); gone(acc); } }

/* 2 · a fault at each call that changes something */
const dates = (o) => (word(o, 'opened') === OLD ? 'old' : 'none');   // an account shows its own date, never the one of the account before it
const faulted = async (m, mode, k) => {
  const acc = fresh(), env = { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: mode };
  const r = await run([m, acc], env), name = m + ' ' + mode + ' at call ' + k;
  if (mode === 'kill' && r.sig !== 'SIGKILL') { check(name + ' (killed)', false, r.out); gone(acc); return; }
  const kept = m === 'pass' || files(acc).some((f) => readFileSync(f).equals(readFileSync(acc + '.oldwallet')));
  check(name + ': a whole copy of the old wallet file is on the disk', kept, files(acc).join('\n'));
  if (r.out.includes('Nothing was changed')) check(name + ': "Nothing was changed" is true', r.out.includes(oldThings + ' wallet=old'), r.out);
  if (m === 'pass' && mode !== 'kill') check(name + ': the answer is true', /changed=True memOld=False memNew=True \S+ fileNew=True/.test(r.out) || /changed=False memOld=True memNew=False fileOld=True/.test(r.out) || (/changed=False memOld=True/.test(r.out) && /side=True/.test(r.out)), r.out);
  if (m === 'pass' && /changed=False/.test(r.out)) check(name + ': it says that the password was not changed, never that it was wrong', /was not changed/.test(r.out) && !/incorrect/.test(r.out), r.out);
  const answered = m === 'pass' ? /changed=/.test(r.out) : /^UI .*(home|removeLoadingOverlay)/m.test(r.out);
  if (mode !== 'kill') check(name + ': the form gets an answer', answered, r.out);
  const s = await run(['start', acc, 'wrong-password-9', OLD, NEW, BAK]), opened = word(s.out, 'opened');
  const want = m === 'pass' ? null : m === 'create' ? NEW : BAK;
  check(name + ': the next start opens the account', opened === OLD ? s.out.includes(oldThings) && (m !== 'pass' || !/changed=True/.test(r.out) || /side=True/.test(r.out))   /* a copy that could not be deleted opens with the old password, until the file itself is opened there */ : opened === (want || NEW), r.out + '\n-- start\n' + s.out);
  check(name + ': no old contact is lost', oldContacts(acc) === 3, files(acc).join('\n'));
  check(name + ': the date of the last backup is its own', word(s.out, 'date') === (m === 'pass' ? 'old' : dates(s.out)), r.out + '\n-- start\n' + s.out);
  gone(acc);
};
/* the same account's own backup: a finished restore stays, and what came after it too */
const sameThings = 'acc=same0,same1,same2 account=same-account avatar=same-avatar';
const same = async (mode, k) => {
  const acc = fresh(), name = 'same ' + mode + ' at call ' + k;
  const r = await run(['restore', acc, 'same'], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: mode });
  check(name + ': a whole copy of the wallet file is on the disk', files(acc).some((f) => readFileSync(f).equals(readFileSync(acc + '.oldwallet'))), files(acc).join('\n'));
  if (r.out.includes('Nothing was changed')) check(name + ': "Nothing was changed" is true', r.out.includes(oldThings), r.out);
  const done = /^UI .*home$/m.test(r.out);
  if (mode !== 'kill') check(name + ': the form gets an answer', done || /^UI .*removeLoadingOverlay/m.test(r.out), r.out);
  if (done) { mkdirSync(join(acc, 'Acc', 'zz-newer')); writeFileSync(join(acc, 'Acc', 'zz-newer', 'account.ixi'), 'newer'); }
  const s = await run(['start', acc, OLD]), t = await run(['start', acc, OLD]);
  check(name + ': the account opens with one whole set of things', done ? s.out.includes(sameThings.replace(' account', ',zz-newer account')) : word(s.out, 'opened') === OLD && (s.out.includes(oldThings) || s.out.includes(sameThings)), r.out + '\n-- start\n' + s.out);
  check(name + ': the start after that changes nothing', /RESULT .*/.exec(s.out)[0] === /RESULT .*/.exec(t.out)[0], s.out + '\n' + t.out);
  check(name + ': no old contact is lost', oldContacts(acc) >= 3, files(acc).join('\n'));
  gone(acc);
};
/* an old account with no avatar and no account file gets none from the other one */
const thin = async (m, mode, k) => {
  const acc = fresh(), name = 'thin ' + m + ' ' + mode + ' at call ' + k;
  rmSync(join(acc, 'account.ixi')); rmSync(join(acc, 'html/Avatars/avatar.jpg'));
  const r = await run([m, acc], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: mode });
  const s = await run(['start', acc, OLD, m === 'create' ? NEW : BAK]);
  check(name + ': the account that opens has its own things', word(s.out, 'opened') === OLD ? s.out.includes('acc=old0,old1,old2 account=none avatar=none') : word(s.out, 'opened') !== 'none' && !/old/.test(/ acc=\S*/.exec(s.out)[0]), r.out + '\n-- start\n' + s.out);
  gone(acc);
};
const unlock = async (m, mode, k) => {
  const acc = fresh(), name = 'unlock after ' + m + ' ' + mode + ' at call ' + k;
  const r = await run([m, acc, 'unlock'], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: mode });
  if (/unlocked=/.test(r.out) && / wallet=old/.test(r.out)) check(   /* a replace that is finished is not undone */
    name + ': the old account opens with its own things', /unlocked=True/.test(r.out) && r.out.includes(oldThings + ' wallet=old'), r.out);
  gone(acc);
};
/* the next start itself is stopped, or one of its calls is refused; then one more start */
const recover = async (m, k, mode, j) => {
  const acc = fresh(), name = 'recover ' + m + ' killed at call ' + k + ', the next start ' + mode + ' at its call ' + j, env = { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc };
  await run([m, acc], { ...env, FAULT_AT: String(k), FAULT_MODE: 'kill' });
  await run(['start', acc], { ...env, FAULT_AT: String(j), FAULT_MODE: mode });
  const s = await run(['start', acc, OLD, m === 'create' ? NEW : BAK]);
  check(name + ': the account opens with its own things', word(s.out, 'opened') === OLD ? s.out.includes(oldThings) : word(s.out, 'opened') !== 'none' && !/old/.test(/ acc=\S*/.exec(s.out)[0]), s.out);
  check(name + ': no old contact is lost', oldContacts(acc) === 3, files(acc).join('\n'));
  gone(acc);
};
/* the user does the same again after a kill: nothing that was left behind blocks it */
const again = async (args, k) => {
  const acc = fresh(), name = 'again ' + args.join(' ') + ' killed at call ' + k;
  await run([args[0], acc, ...args.slice(1)], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: 'kill' });
  const r = await run([args[0], acc, ...args.slice(1)]);
  check(name + ': the second time it goes through', /^UI .*home$/m.test(r.out) && (args[1] ? r.out.includes(sameThings) : args[0] === 'create' ? /acc= account=new avatar=new-avatar wallet=new/.test(r.out) : /wallet=bak/.test(r.out)), r.out);
  check(name + ': no old contact is lost', oldContacts(acc) >= 3, files(acc).join('\n'));
  gone(acc);
};
const twice = async (args, env, what) => {
  const acc = fresh(), name = 'twice ' + args.join(' ') + ' ' + what;
  const r = await run([args[0], acc, ...args.slice(1), 'twice'], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, ...env });
  const s = await run(['start', acc, ...(args[1] ? [OLD] : args[0] === 'create' ? [OLD, NEW] : [OLD, BAK])]), old = s.out.includes(oldThings);
  check(name + ': the account that opens has its own things', word(s.out, 'opened') !== 'none' && (old || (args[1] ? s.out.includes(sameThings) : args[0] === 'create' ? word(s.out, 'opened') === NEW && s.out.includes('acc= ') : s.out.includes('acc=bak0,bak1 account=bak-account avatar=bak-avatar'))), r.out + '\n-- start\n' + s.out);
  if (r.out.includes('Nothing was changed')) check(name + ': "Nothing was changed" is true', r.out.includes(oldThings + ' wallet=old'), r.out);
  check(name + ': no old contact is lost', oldContacts(acc) >= 3, files(acc).join('\n'));
  gone(acc);
};
/* the first account of a clean device: a failed try leaves no "old account" */
const empty = (acc) => { for (const e of readdirSync(acc)) rmSync(join(acc, e), { recursive: true }); return acc; };
const first = async (mode, k) => {
  const acc = empty(fresh()), name = 'first ' + mode + ' at call ' + k;
  const r = await run(['create', acc], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_AT: String(k), FAULT_MODE: mode });
  check(name + ': no question', asks(r.out) === 0, r.out);
  if (/wallet=none/.test(r.out) && mode === 'once') {   // held, full: the file (or its new folder) can be refused too; the next try then asks
    const r2 = await run(['create', acc]); check(name + ': the next try is an ordinary one', asks(r2.out) === 0 && /wallet=new/.test(r2.out), r.out + '\n-- again\n' + r2.out);
  }
  gone(acc);
};
{ const acc = await plain(['create', 'late'], (o) => /OLDWALLET wallet\.ixi( |\n|$)/.test(o) && /removeLoadingOverlay$/m.test(o), 'create: a wallet that was loaded while the question stood is not put aside'); gone(acc); }
{ const acc = await plain(['restore'], (o) => /UI .*wipeLocalState .*home$/m.test(o), 'restore: the pages forget what they kept of the old account'); gone(acc); }
{ const acc = await plain(['bare'], (o) => /UI .*wipeLocalState .*home$/m.test(o), 'bare: the pages forget what they kept of the old account'); gone(acc); }

const jobs = [];
const count = async (args, prep) => {
  const acc = prep(fresh()), log = join(work, 'n' + nr);
  await run([args[0], acc, ...args.slice(1)], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_MODE: 'count', FAULT_LOG: log }); gone(acc);
  return existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').length : 0;
};
const each = (n, modes, f) => { check('calls are seen', n > 2, n); for (const mode of modes) for (let k = 1; k <= n; k += quick ? 4 : 1) jobs.push([() => f(mode, k)]); };
each(await count(['restore', 'same'], (x) => x), ['kill', 'once', 'full', 'held'], same);
for (const m of ['create', 'restore']) { const n = await count([m], (x) => x); each(n, ['kill'], (mode, k) => thin(m, mode, k)); each(n, ['once', 'held'], (mode, k) => unlock(m, mode, k)); }
for (const m of ['create', 'restore']) { const n = await count([m], (x) => x); for (let k = n - 16; k <= n - 6; k += quick ? 5 : 2) for (const mode of ['kill', 'once']) for (let j = 1; j <= 9; j += quick ? 4 : 1) jobs.push([() => recover(m, k, mode, j)]); }
for (const args of [['create'], ['restore'], ['restore', 'same'], ['bare']]) { const n = await count(args, (x) => x); for (let k = Math.max(1, n - 24); k <= n; k += quick ? 3 : 1) jobs.push([() => again(args, k)]); }
for (const args of [['create'], ['restore'], ['restore', 'same']]) {
  const n = await count(args, (x) => x);
  for (const len of [2, 3, 4, 5, 6, 8, 12]) for (let k = Math.max(1, n - 22); k <= n; k += quick ? 4 : 1) jobs.push([() => twice(args, { FAULT_AT: String(k), FAULT_LEN: String(len), FAULT_MODE: 'once' }, 'refused ' + len + ' times from call ' + k)]);
  const H = ['Acc/bak0/account.ixi', 'Acc/same0/account.ixi', 'Acc/old0/account.ixi', 'account.ixi', 'html/Avatars/avatar.jpg', 'tmp_restore_prev/wallet.ixi', 'tmp_restore_prev/account.ixi', 'tmp_restore_prev/Acc/old0/account.ixi', 'wallet.ixi'];
  H.forEach((x, i) => H.slice(i).forEach((y) => jobs.push([() => twice(args, { FAULT_HOLD: x + ':' + y }, 'held ' + x + ' ' + y)])));
}
each(await count(['create'], empty), ['once', 'full', 'held'], first);
for (const m of ['create', 'restore', 'bare', 'pass']) {
  const acc = fresh(), log = join(work, m + '.calls');
  await run([m, acc], { LD_PRELOAD: join(work, 'fault.so'), FAULT_DIR: acc, FAULT_MODE: 'count', FAULT_LOG: log }); gone(acc);
  const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
  console.log(m + ': ' + calls.length + ' calls that change something');
  if (process.argv.includes('--calls')) console.log(calls.join('\n'));
  check(m + ': the calls are seen', calls.length > 4, calls.length);
  for (const mode of ['kill', 'once', 'full', 'held']) for (let k = 1; k <= calls.length; k += quick ? 4 : 1) jobs.push([m, mode, k]);
}
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await (typeof j[0] === 'function' ? j[0]() : faulted(...j)); }));
console.log('FLOW pass=' + pass + ' fail=' + bad.length);
end(bad.length ? 1 : 0);
