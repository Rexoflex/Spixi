/* revfix1 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix1/breaks-a.mjs [<break id> ...]
 * ONE temp copy of the tree (`node_modules` linked). A CONTROL runs first (0 red). Then, per break: ONE replacement in ONE file (`find` must
 * stand exactly once), `run-pins.mjs pins-revfix1/a-danger`, the file put back. The red rows AND their failing items are exactly `pins`.
 * k1–k5 put the old "the wallet is kept" text of one language back into the packaged file. Exit 1 unless the control and every selected break
 * are as planned. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const APP = 'Spixi/Resources/Raw/html/spixi.strings.js', OLD = JSON.parse(readFileSync(join(tree, 'scripts/pins-revfix1/old-texts.json'), 'utf8'));
const dict = (c) => JSON.parse(readFileSync(join(tree, 'src/strings/' + c + '.json'), 'utf8'));
const pair = (k, v) => JSON.stringify(k) + ':' + JSON.stringify(v);
const packed = (c, k, to) => ({ file: APP, find: pair(k, dict(c)[k]), replace: pair(k, to) });
const oldOf = (c, k) => OLD.find((o) => o[0] === c && o[2] === k)[3];
const chain = (c) => ['demo', 'draft', 'js', 'json'].map((n) => c + ' ' + n);
const kept = (id, c, k) => ({ id, why: c + ': the old text "the wallet is kept" is back', ...packed(c, k, oldOf(c, k)), pins: { d2: [c + ' ' + k], d3: chain(c), d6: [c + ' ' + k] } });
/* the old texts name the wallet too ("the wallet stays"), so d1 stays green there and d2 is the row that sees them */
const BREAKS = [
  kept('k1', 'it-it', 'deleteAccountBody'), kept('k2', 'id-id', 'deleteAccountSub'), kept('k3', 'lt-lt', 'deleteAccountBody'),
  kept('k4', 'cn-cn', 'deleteAccountSub'), kept('k5', 'ja-jp', 'deleteAccountBody'),
  { id: 't1', why: 'the title asks about the account data again', ...packed('it-it', 'deleteAccountTitle', oldOf('it-it', 'deleteAccountTitle')), pins: { d2: ['it-it data'], d3: chain('it-it'), d6: ['it-it deleteAccountTitle'] } },
  { id: 'w1', why: 'a language stops naming the wallet', ...packed('de-de', 'deleteAccountSub', 'Entfernt alles von diesem Gerät.'), pins: { d1: ['de-de deleteAccountSub'], d3: chain('de-de') } },
  { id: 'w2', why: 'the wallet tab of a language takes another word', ...packed('lt-lt', 'wallet', 'Kapšas'), pins: { d1: ['lt-lt tab'] } },
  { id: 'c1', why: 'a corrected draft that was not built', file: 'src/strings/draft/ja-jp.json', find: '"deleteAccountTitle": ' + JSON.stringify(dict('ja-jp').deleteAccountTitle), replace: '"deleteAccountTitle": "アカウントを削除？"', pins: { d3: ['ja-jp draft'] } },
  { id: 'e1', why: 'the English changes and nobody reads the translations (the fault of this batch)', ...packed('en-us', 'deleteAccountSub', 'Removes your wallet from this device.'), pins: { d3: ['en-us demo', 'en-us js', 'en-us json'], d4: ['deleteAccountSub'] } },
  { id: 'o1', why: 'a language shows an older English text', ...packed('de-de', 'hintWalletTitle', 'Money like a message'), pins: { d5: ['de-de hintWalletTitle'] } },
  { id: 'n1', why: 'an old native text is back', file: 'Spixi/Resources/Raw/lang/id-id.txt', find: 'chat-bot-leave = Tinggalkan Grup', replace: 'chat-bot-leave = Tinggalkan Bot', pins: { d6: ['id-id chat-bot-leave'] } },
];

const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks-a: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix1-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', 'package.json', 'scripts', 'src', 'Spixi/Resources/Raw'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));

const pins = () => { const r = spawnSync('node', ['scripts/run-pins.mjs', 'pins-revfix1/a-danger'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }), out = (r.stdout || '') + (r.stderr || ''), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix1 (d\d) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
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
