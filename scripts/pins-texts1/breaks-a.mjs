/* texts1 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-texts1/breaks-a.mjs [<break id> ...]
 * ONE temp copy of the tree (`node_modules` linked). A CONTROL runs first (0 red). Then, per break: ONE replacement in ONE file (`find` must
 * stand exactly once), `run-pins.mjs pins-texts1/a-texts`, the file put back. The red rows AND their failing items are exactly `pins`.
 * Exit 1 unless the control and every selected break are as planned. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const APP = 'Spixi/Resources/Raw/html/spixi.strings.js', LANG = (c) => 'Spixi/Resources/Raw/lang/' + c + '.txt';
const dict = (c) => JSON.parse(readFileSync(join(tree, 'src/strings/' + c + '.json'), 'utf8'));
const line = (c, k) => readFileSync(join(tree, LANG(c)), 'utf8').split('\n').find((l) => l.startsWith(k + ' = '));
const pair = (k, v) => JSON.stringify(k) + ':' + JSON.stringify(v);
const packed = (c, k, to) => ({ file: APP, find: pair(k, dict(c)[k]), replace: pair(k, to) });
const native = (c, k, to) => ({ file: LANG(c), find: '\n' + line(c, k) + '\n', replace: to === null ? '\n' : '\n' + k + ' = ' + to + '\n' });
const BREAKS = [
  { id: 'e1', why: 'the warning against paying twice is English again', ...packed('it-it', 'sendNoAnswer', dict('en-us').sendNoAnswer), pins: { t1: ['it-it sendNoAnswer'] } },
  { id: 'e2', why: 'a danger text is English in another case', ...packed('ja-jp', 'leaveAndDelete', 'Leave and Delete'), pins: { t1: ['ja-jp leaveAndDelete'] } },
  { id: 'n1', why: 'a native error text is missing', ...native('de-de', 'wallet-error-balance-fee-text', null), pins: { t2: ['de-de wallet-error-balance-fee-text'], t4: ['de-de wallet-error-balance-fee-text'] } },
  { id: 'n2', why: 'a native error text is English', ...native('fr-fr', 'intro-restore-file-error-title', 'Could not read the backup file'), pins: { t2: ['fr-fr intro-restore-file-error-title'] } },
  { id: 'e3', why: 'a danger text is English without its full stop', ...packed('it-it', 'leaveGroupFailed', 'You could not leave the group'), pins: { t1: ['it-it leaveGroupFailed'] } },
  { id: 'n3', why: 'a native error text stands two times', file: LANG('sq-al'), find: '\n' + line('sq-al', 'intro-restore-file-error-title') + '\n', replace: ('\n' + line('sq-al', 'intro-restore-file-error-title')).repeat(2) + '\n', pins: { t2: ['sq-al intro-restore-file-error-title'] } },
  { id: 'b1', why: 'the menu says block for ban', ...packed('es-co', 'ban', 'Bloquear'), pins: { t3: ['es-co ban no ban word', 'es-co ban block word'] } },
  { id: 'b2', why: 'one native ban text says block', ...native('sl-si', 'chat-banned', 'Blokirani ste bili v tej skupini.'), pins: { t3: ['sl-si chat-banned no ban word', 'sl-si chat-banned block word'] } },
  { id: 'b3', why: 'a ban text holds both words', ...packed('id-id', 'banFromGroup', 'Cekal dan blokir dari grup'), pins: { t3: ['id-id banFromGroup block word'] } },
  { id: 'b4', why: 'the text under the ban title says block', ...packed('fr-fr', 'banBody', 'Ils sont bloqués dans ce groupe.'), pins: { t3: ['fr-fr banBody block word'] } },
  { id: 'b5', why: 'unblock takes the word of ban, so the block word of the pin is out of date', ...packed('id-id', 'unblock', 'Batalkan pencekalan'), pins: { t3: ['id-id unblock'] } },
  { id: 'b6', why: 'the Lithuanian past tense of block is back beside the ban word', ...native('lt-lt', 'chat-modal-banned-body', "Jūs užblokavote '{0}': prieiga prie šio serverio uždrausta."), pins: { t3: ['lt-lt chat-modal-banned-body block word'] } },
  { id: 'p1', why: 'a text loses a value', ...packed('cn-cn', 'leaveGroupsConfirmTitle', '退出群组并移除 {name}？'), pins: { t4: ['cn-cn leaveGroupsConfirmTitle'] } },
  { id: 'p2', why: 'a native text loses its line break', ...native('lt-lt', 'wallet-request-add', 'Galite išsiųsti šią užklausą.'), pins: { t4: ['lt-lt wallet-request-add'] } },
  { id: 'p3', why: 'the list of changed texts is shorter', file: 'scripts/pins-texts1/changed.json', find: '  ["it-it", "dictionary", "sendNoAnswer"],\n', replace: '', pins: { t4: ['count 384 of 384'] } },
  { id: 'p4', why: 'an entry of the list is there two times and another one is gone', file: 'scripts/pins-texts1/changed.json', find: '  ["it-it", "dictionary", "sendNoAnswer"],\n', replace: '  ["it-it", "dictionary", "leaveGroupBody"],\n', pins: { t4: ['count 385 of 384'] } },
  { id: 'p5', why: 'a native text holds the character "', ...native('it-it', 'settings-backup-save', 'BACKUP "PORTAFOGLIO"'), pins: { t4: ['it-it settings-backup-save'] } },
];

const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks-a: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'texts1-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', 'package.json', 'scripts', 'src', 'Spixi/Resources/Raw'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));

const pins = () => { const r = spawnSync('node', ['scripts/run-pins.mjs', 'pins-texts1/a-texts'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }), out = (r.stdout || '') + (r.stderr || ''), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ texts1 (t\d) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const norm = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));

const c = pins(), control = norm(c) === '[]';
console.log('CONTROL: ' + (control ? '0 red' : 'RED ' + JSON.stringify(c)));
let good = 0;
for (const b of sel) {
  const f = join(copy, b.file), text = readFileSync(f, 'utf8'), n = text.split(b.find).length - 1;
  if (n !== 1) { console.log('BREAK ' + b.id + ': ERROR, `find` stands ' + n + ' times'); continue; }
  writeFileSync(f, text.replace(b.find, () => b.replace));
  const p = pins();
  writeFileSync(f, text);
  const pass = norm(p) === norm(b.pins);
  if (pass) good += 1;
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH') + ' - ' + JSON.stringify(p));
}
console.log('\nBREAKS: ' + good + '/' + sel.length + ' red for exactly their reason' + (control ? '' : ' (the control FAILED)'));
process.exitCode = good === sel.length && control ? 0 : 1;
