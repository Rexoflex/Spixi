/* firstrow — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-firstrow/breaks-a.mjs [<break id> ...]
 * ONE temp copy of the tree (`node_modules` linked; Ixian-Core copied without .git, so a Core break never writes the real tree). A CONTROL
 * runs first (0 red in the pins and in the harness). Then, per break: ONE replacement in ONE file (`find` must stand exactly once), the run, the file put back.
 *   pins = `run-pins.mjs pins-firstrow/a-rule`: the red rows AND their failing keys are exactly `pins`.
 *   csh  = `run-csh.mjs`: the red tests of OpenFailRulesTests are exactly `csh`, and no other test is red.
 * Exit 1 unless the control and every selected break are as planned. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OF = 'Spixi/Utils/OpenFail.cs', OR = 'Spixi/Utils/OpenFailRules.cs', CP = '../Ixian-Core/Streaming/CoreStreamProcessor.cs';
const CELLS = 'core_own_changes_only_the_notice_of_the_two_contact_cells', ROW = 'row_contact_core_own_packet_gets_no_notice', COPY = 'a_readable_copy_after_a_failed_one_is_stored_and_shown';
const BREAKS = [
  { id: 'f1', file: OF, why: 'the glue does not hand the input over (always false)', find: ', OpenFailRules.coreOwnId(rdr.streamMessage.id));', replace: ', false);', pins: { r1: ['guarded', 'handed'] } },
  { id: 'f2', file: OF, why: 'the glue reads the keys of the contact instead of the packet (the race)', find: ', OpenFailRules.coreOwnId(rdr.streamMessage.id));', replace: ', friend?.aesKey == null);', pins: { r1: ['guarded', 'handed', 'noKeyRead'] } },
  { id: 'f3', file: OR, why: 'the rule ignores the input: the nickname of an add gets the row again', find: ' && !newestIsNotice && !coreOwn;', replace: ' && !newestIsNotice;', pins: { r2: ['usedOnce'], r3: ['ownNever'] }, csh: [CELLS, ROW, COPY] },
  { id: 'f4', file: OR, why: 'the notice of the honesttick case is gone (the input turned round)', find: ' && !newestIsNotice && !coreOwn;', replace: ' && !newestIsNotice && coreOwn;', pins: { r3: ['oldCells', 'ownNever'] },
    csh: [CELLS, ROW, COPY, 'row_contact_asks_a_receipt_newest_not_the_notice_gets_one_notice', 'exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid'] },
  { id: 'f5', file: OR, why: 'a 16-byte id counts as Core\'s own: a lost message of a person has no row', find: '=> id != null && id.Length == 1;', replace: '=> id != null && id.Length <= 16;', pins: { r2: ['ownId'] }, csh: ['coreOwnId_is_one_byte_and_nothing_else'] },
  { id: 'f6', file: OR, why: 'core-receipt depends on the new input (the log line changes)', find: 'notice, notice, notice, !chatType && wantsReceipt', replace: 'notice, notice, notice, !coreOwn && !chatType && wantsReceipt', pins: { r2: ['outcome', 'usedOnce'] }, csh: [CELLS, ROW] },
  { id: 'f7', file: CP, why: 'Core gives the nickname packet another id', find: 'reply_message.id = new byte[] { 5 };', replace: 'reply_message.id = Guid.NewGuid().ToByteArray();', pins: { r4: ['setters'] } },
];

const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks-a: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'firstrow-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });

const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-firstrow/a-rule']), red = {}; if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ firstrow (r\d) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('OpenFailRulesTests.', '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));

const c = { p: pins(), h: csh() }, control = same(c.p, {}) && same(c.h, []);
console.log('CONTROL: ' + (control ? '0 red' : 'RED ' + JSON.stringify(c)));
let good = 0;
for (const b of sel) {
  const f = join(copy, b.file), text = readFileSync(f, 'utf8'), n = text.split(b.find).length - 1;
  if (n !== 1) { console.log('BREAK ' + b.id + ': ERROR, `find` stands ' + n + ' times'); continue; }
  writeFileSync(f, text.replace(b.find, () => b.replace));
  const p = pins(), h = b.csh ? csh() : [];
  writeFileSync(f, text);
  const pass = same(sorted(p), sorted(b.pins)) && same(h, [...(b.csh || [])].sort());
  if (pass) good += 1;
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH') + ' - pins ' + JSON.stringify(p) + (b.csh ? ' csh ' + JSON.stringify(h) : ''));
}
console.log('\nBREAKS: ' + good + '/' + sel.length + ' red for exactly their reason' + (control ? '' : ' (the control FAILED)'));
process.exitCode = good === sel.length && control ? 0 : 1;
