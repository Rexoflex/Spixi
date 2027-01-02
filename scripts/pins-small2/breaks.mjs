/* small2 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-small2/breaks.mjs [--libs <folder>] [<break id> ...]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core beside it). A control first: nothing red. Per break one replacement in one file (`find` stands
 * exactly once), the shells are built when a page changes, then: `pins` = the red rows of pins-small2 with their failing keys, exactly; `other` = the older pin modules that are red, exactly;
 * `csh` = the red C# tests, exactly; `run` = the cases of leave-run.mjs that are WRONG, each named by a part of its text, and one that `may` be red beside them, by the moment of the stop (--libs as there; without it the run is left out).
 * The breaks of the other parts of the batch: pins-small1 (the theme on Android), pins-revfix13 (the answer to a request), pins-pages1 (the screen reader). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), argv = process.argv.slice(2), l = argv.indexOf('--libs'), libs = l >= 0 ? resolve(argv.splice(l, 2)[1]) : '';
const ND = 'Spixi/Meta/Node.cs', PS = 'Spixi/Network/StreamProcessor.PushServer.cs', AN = 'Spixi/Platforms/Android/SPushService.cs', IO = 'Spixi/Platforms/iOS/SPushService.cs', CW = 'Spixi/Utils/CoreMessageWriter.cs', MR = 'Spixi/Utils/S11MediaRules.cs';
const MA = 'Spixi/Platforms/Android/MainActivity.cs', ST = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', SP = 'Spixi/Utils/SPayments.cs', CD = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs', CH = 'src/shells/chat.html', CT = 'src/shells/contact_details.html';
const PUSH = '            Utils.sendUiCommand(this, "setTheme", ThemeManager.getResolvedAppearanceName());   // after the choice: with "System" the document can be an older file, made in another theme\n', PICK = '            Utils.sendUiCommand(this, "setAppearance", ((int)selectedAppearance).ToString());\n';
const ANSWER = "        if (!bridge.cap('requestAnswer')) handlers.sendRequestResult('ok');", TWO = ['stop in the middle of a message, before', 'stop in the middle of a message, after'], DEL = 'Delete account while the pass waits, the answer comes ';
const BREAKS = [
  { id: 'l1', file: ND, why: 'leaving waits for the pass', find: '                ctsLoop = null;   // not disposed', replace: '                ctsLoop = null; Task.WaitAll(new[] { mainLoopTask });   // not disposed', pins: { a1: ['pause'] }, run: ['leave: the first pass', 'the app comes back at once', 'away and back 30 times', 'stop: the answer', DEL + 'into'] },
  { id: 'l2', file: ND, why: 'the end of the node waits with no limit', find: 'updateUITask }, LOOP_END_MS))', replace: 'updateUITask }, -1))', pins: { a1: ['stop'] }, run: ['stop: the answer', DEL + 'into'] },
  { id: 'l3', file: ND, why: 'a new loop begins beside the old one', find: 'mainLoopTask.ContinueWith(_ => mainLoop(ct), TaskScheduler.Default).Unwrap()', replace: 'Task.Run(() => mainLoop(ct))', pins: { a1: ['resume'] }, run: ['the app comes back at once', 'away and back 30 times', 'stop and start at once'] },
  { id: 'l4', file: ND, why: 'the price request does not hear the stop', find: 'httpContent, ct).Result', replace: 'httpContent).Result', pins: { a2: ['token'] }, run: ['leave: the price request'] },
  { id: 'l5', file: ND, why: 'after the fetch the pass goes on', find: '                        if (ct.IsCancellationRequested) break;   // the fetch', replace: '                        // the fetch', pins: { a2: ['fetch', 'price'] } },
  { id: 'l6', file: PS, why: 'a message that nobody takes leaves the server', find: '                throw new OperationCanceledException("the node stops: the message stays on the push server");\n', replace: '', pins: { a3: ['look'] }, run: ['stop: the answer', 'stop, then a new start', ...TWO, 'the receiver of the messages', DEL + 'after', DEL + 'into'] },
  { id: 'l7', file: PS, why: 'an answer for the run before is taken', find: ' || !Node.fetchIsOfThisRun', replace: '', pins: { a3: ['look'] }, run: [DEL + 'into'] },
  { id: 'l8', file: PS, why: 'no look after the work', find: '            keepOnServerWhenStopped();\n            return rdr;', replace: '            return rdr;', pins: { a3: ['receive'] }, run: [TWO[0]], may: "stop between Core's list" },
  { id: 'l9', file: PS, why: 'an app that is not in front writes later', find: '                CoreMessageWriter.writeArrivalsNow();\n', replace: '', pins: { a3: ['receive'] }, run: ['late, the app stays away', 'a push wakes the app, 1 from one sender', 'a push wakes the app, 2 from one sender:', 'a push wakes the app, 2 from one sender, 1'] },
  { id: 'l10', file: AN, why: 'a push fetches while the node starts', find: 'if (SPIXI.Meta.Node.fetchMayBegin())', replace: 'if (SPIXI.Meta.Node.isRunning)', pins: { a4: ['asks'] }, run: ['a push wakes the app, 1 from one sender', 'a push wakes the app, 2 from one sender:', 'a push wakes the app, 2 from one sender, 1', 'control: a push while the app is away', 'the start of the node fails'] },
  { id: 'l11', file: ND, why: 'a stop does not end the run', find: '                stops++;\n', replace: '', pins: { a4: ['runs'] }, run: [DEL + 'into'] },
  { id: 'l12', file: PS, why: 'the question is only that no stop began', find: 'return running && IxianHandler.status', replace: 'return IxianHandler.status', pins: { a3: ['look'] }, run: ['the receiver of the messages', 'a push wakes the app, 1 from one sender', 'a push wakes the app, 2 from one sender:', 'a push wakes the app, 2 from one sender, 1', 'the start of the node fails', 'after a good start'] },
  { id: 'l13', file: IO, why: 'the iPhone fetches at each moment', find: 'if (SPIXI.Meta.Node.fetchMayBegin()) ', replace: 'if (true) ', pins: { a4: ['asks'] } },
  { id: 'l14', file: CW, why: 'a refused write drops its mark', find: '                arrivals.markDirty(address, channel);\n', replace: '', pins: { a5: ['write'] }, run: ["stop between Core's list"] },
  { id: 'l15', file: ND, why: 'a refused add leaves no mark', find: 'catch (Exception) { CoreMessageWriter.arrivals.markDirty(wallet_address.ToString(), channel); throw; }', replace: 'catch (Exception) { throw; }', pins: { a5: ['add'] }, run: ["stop between Core's list"] },
  { id: 'l16', file: ND, why: 'the loop fetches also after a start that failed', find: '&& fetchMayBegin())', replace: '&& (fetchMayBegin() || true))', pins: { a4: ['asks'] }, run: ['Delete account, a pass comes', 'the start of the node fails'] },
  { id: 's1', file: CH, why: 'the page is silent', find: "savePhotoFailed() { photoView.done('save', 0, 1); }", replace: 'savePhotoFailed() { }', pins: { b1: ['said'] } },
  { id: 's2', file: 'Spixi/Pages/Chat/SingleChatPage.Photos.cs', why: 'the page does not hear of it', find: 'if (S11MediaRules.saveFailed(code)) Utils', replace: 'if (false) Utils', other: ['pins-s12/d-save'] },
  { id: 's3', file: MR, why: 'a cancel is told', find: ' && code != SaveCancel && code != BackupSaveRules.Unknown', replace: ' && code != BackupSaveRules.Unknown', csh: ['PhotoViewTests.one_photo_the_gallery_speaks_and_a_window_does_not', 'Small2SaveTests.only_an_end_without_a_file_is_told'] },
  { id: 's4', file: MA, why: 'a copy that failed counts as saved', find: 'saved ? S11MediaRules.SaveOk : S11MediaRules.SaveFail', replace: 'S11MediaRules.SaveOk', other: ['pins-s11/g-cs'] },
  { id: 't1', file: ST, why: 'Account does not get the theme', find: PUSH, replace: '', pins: { t2: ['load', 'push'] } },
  { id: 't2', file: ST, why: 'the theme comes before the choice', find: PICK + PUSH, replace: PUSH + PICK, pins: { t2: ['push'] } },
  { id: 'q1', file: CH, why: 'the chat says Requested at the tap', find: ANSWER, replace: "        handlers.sendRequestResult('ok');", pins: { q1: ['again', 'free', 'once', 'waits'] } },
  { id: 'q2', file: CT, why: 'the contact page says Requested at the tap', find: ANSWER, replace: "        handlers.sendRequestResult('ok');", pins: { q2: ['again', 'free', 'once', 'waits'] } },
  { id: 'q3', file: CH, why: 'a refusal is told two times', find: "if (String(status) === 'ok') c.done(); else c.fail('');", replace: "if (String(status) === 'ok') c.done(); else c.fail();", pins: { q1: ['free'] } },
  { id: 'q4', file: SP, why: 'a throw ends in silence', find: 'page.displaySpixiAlert(SpixiLocalization._SL("wallet-request-error-title"), SpixiLocalization._SL("wallet-request-error-text"), SpixiLocalization._SL("global-dialog-ok"));\n', replace: '\n', pins: { q3: ['alerts'] } },
  { id: 'q5', file: CD, why: 'the contact page is not told that there is an answer', find: ' + ",requestAnswer"', replace: '', pins: { q3: ['caps'] } },
  { id: 'q6', file: SP, why: '"ok" before the send', find: 'sendRequest(page, friend, payload) ? "ok" : "fail"', replace: '"ok"', pins: { q3: ['push'] } },
];
const sel = argv.length ? BREAKS.filter((b) => argv.includes(b.id)) : BREAKS;
if (sel.length !== (argv.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'small2-breaks-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) if (existsSync(join(tree, f)) && f !== 'node_modules') { mkdirSync(dirname(join(copy, f)), { recursive: true }); cpSync(join(tree, f), join(copy, f)); }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const go = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = go(['scripts/run-pins.mjs', ...['a-leave', 'b-save', 'c-theme', 'd-request'].map((m) => 'pins-small2/' + m)]), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const x of out.split('\n')) { const m = /✗.*★ small2 (\w\d+) .*failing: (\[.*\])\s*$/.exec(x); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const OLD = ['pins-s12/d-save', 'pins-s11/g-cs'], older = () => OLD.filter((m) => !/RESULT pass=\d+ fail=0/.test(go(['scripts/run-pins.mjs', m])));
const csh = () => { const out = go(['scripts/run-csh.mjs']); return /CSH pass=\d+ fail=\d+/.test(out) ? out.split('\n').filter((x) => /^\s+✗/.test(x)).map((x) => /✗ ([\w.]+)/.exec(x)[1].replace(/:$/, '')).sort() : ['ERROR ' + out.slice(-300)]; };
const run = () => { const out = go(['scripts/pins-small2/leave-run.mjs', '--libs', libs]); return /LEAVERUN (all|\d)/.test(out) ? out.split('\n').filter((x) => /^(WRONG|ERROR) /.test(x)).map((x) => x.replace(/^WRONG /, '')) : ['ERROR ' + out.slice(-300)]; };
const js = JSON.stringify, order = (o) => js(Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()])));
const named = (got, want) => got.length === want.length && want.every((w) => got.filter((g) => g.startsWith(w)).length === 1);
let bad = 0;
const c = [pins(), older(), csh(), libs ? run() : []];
if (js(c) !== js([{}, [], [], []])) { console.log('CONTROL RED ' + js(c)); process.exit(1); }
console.log('control green' + (libs ? '' : ' (without the run)'));
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = old.replace(b.find, () => b.replace), page = /^src\/shells/.test(b.file);
  writeFileSync(at, raw.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next);
  if (page) go(['scripts/build-shells.mjs']);
  const p = pins(), o = b.other ? older() : [], k = b.csh ? csh() : [], n = libs && b.run ? run() : [];
  writeFileSync(at, raw);
  if (page) go(['scripts/build-shells.mjs']);
  const good = order(p) === order(b.pins || {}) && js(o) === js(b.other || []) && js(k) === js(b.csh || []) && (!libs || named(n.filter((x) => !b.may || !x.startsWith(b.may)), b.run || []));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + js(p) + (o.length ? ' ' + o : '') + (k.length ? ' ' + k : '') + (n.length ? '\n      run: ' + n.map((x) => x.slice(0, 110)).join('\n           ') : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
