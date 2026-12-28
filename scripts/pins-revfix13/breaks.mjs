/* revfix13 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix13/breaks.mjs [--libs <folder>] [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins, the harness and the run). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`, the red tests exactly `csh` (all of
 * RevFix13Tests), the wrong cases of pay-run.mjs exactly as many as `run` says (--libs: see pay-run.mjs; without it the run is left out). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SP = 'Spixi/Utils/SPayments.cs', AG = 'Spixi/Utils/ArrivalGuard.cs', CH = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', ST = 'Spixi/Network/StreamProcessor.cs', L = 'Spixi/Resources/Raw/lang/';
const BREAKS = [
  { id: 'g1', file: AG, why: 'the answer is neither noted nor marked for a write', find: '                    note(address, channel, row, nowMs(), isUpdate: true);\n', replace: '', pins: { r7: ['change'] }, csh: ['a_chat_that_is_opened_again_after_the_answer', 'a_load_before_the_answer', 'a_load_right_after_the_answer', 'the_list_of_an_unfinished_load_gets_no_further_write', 'a_message_that_came_a_moment_before_the_answer_is_kept_too', 'a_read_between_the_mark_and_the_write', 'a_read_that_replaces_the_list_during_the_answer', 'a_row_that_is_deleted_during_the_answer_ends_it', 'a_shorter_read_between_the_mark_and_the_write', 'an_answer_in_the_middle_of_a_load_after_its_read', 'an_answer_in_the_middle_of_a_load_before_its_read', 'an_answer_is_in_the_file_at_once', 'an_answered_row_is_not_answered_again_and_a_row_that_is_not_there_changes_nothing', 'an_older_change_of_the_row_does_not_come_back', 'messages_that_come_during_each_write_do_not_hold_it'], run: 9 },
  { id: 'g2', file: AG, why: 'the answer is not noted: an older copy in the ledger takes its place', find: '                    note(address, channel, row, nowMs(), isUpdate: true);', replace: '                    markDirty(address, channel);', pins: { r7: ['change'] }, csh: ['a_row_that_is_deleted_during_the_answer_ends_it', 'an_older_change_of_the_row_does_not_come_back'], run: 0 },
  { id: 'g3', file: AG, why: 'the answer waits for the late writer: a crash loses it', find: '                beforeReread(address, channel, writer);\n                written = rows;', replace: '                writer.requestWrite(address, channel);\n                written = rows;', pins: { r7: ['change'] }, csh: ['a_chat_that_is_opened_again_after_the_answer', 'a_load_before_the_answer', 'the_list_of_an_unfinished_load_gets_no_further_write', 'a_load_that_put_the_row_back_and_has_not_marked_it_yet', 'a_read_between_the_mark_and_the_write', 'a_shorter_read_between_the_mark_and_the_write', 'an_answer_in_the_middle_of_a_load_after_its_read', 'an_answer_in_the_middle_of_a_load_before_its_read', 'an_answer_is_in_the_file_at_once', 'an_answered_row_is_not_answered_again_and_a_row_that_is_not_there_changes_nothing', 'messages_that_come_during_each_write_do_not_hold_it'], run: 15 },
  { id: 'g4', file: AG, why: 'one look only: a list that was replaced meanwhile keeps the open row', find: '                written = rows;\n', replace: '                return noted != null;\n', pins: { r7: ['change'] }, csh: ['a_read_between_the_mark_and_the_write', 'a_read_that_replaces_the_list_during_the_answer', 'a_shorter_read_between_the_mark_and_the_write'], run: 1 },
  { id: 'g6', file: AG, why: 'a changed row ends it, also in a list that was not written', find: 'else if (ReferenceEquals(rows, written) || !ReferenceEquals(row, noted)) return noted != null;\n                else markDirty(address, channel);', replace: 'else return noted != null;', pins: { r7: ['change'] }, csh: ['a_load_that_put_the_row_back_and_has_not_marked_it_yet', 'a_shorter_read_between_the_mark_and_the_write'] },   // the run with the real Core shows it only when two threads meet: 1 on some machines, 0 on others
  { id: 'g7', file: AG, why: 'it goes on while messages arrive', find: 'else if (ReferenceEquals(rows, written) || !ReferenceEquals(row, noted)) return', replace: 'else if ((ReferenceEquals(rows, written) && !isDirty(address, channel)) || !ReferenceEquals(row, noted)) return', pins: { r7: ['change'] }, csh: ['messages_that_come_during_each_write_do_not_hold_it'], run: 0 },
  { id: 's11', file: SP, why: 'a request that the asker deleted is paid', find: ' && m.message != "";', replace: ';', pins: { r1: ['openRow'] }, run: 1 },
  { id: 'g8', file: AG, why: 'the list of a load that is not finished is written', find: ' || !ReferenceEquals(row, noted)) return', replace: ' || noted == null) return', pins: { r7: ['change'] }, csh: ['the_list_of_an_unfinished_load_gets_no_further_write'], run: 0 },
  { id: 'g9', file: AG, why: 'a list that got the row back is not marked for the write', find: '                else markDirty(address, channel);\n', replace: '', pins: { r7: ['change'] }, csh: ['a_load_that_put_the_row_back_and_has_not_marked_it_yet'], run: 0 },
  { id: 'g5', file: AG, why: 'the look does not hold the lock of the list', find: '            lock (list)\n            {\n                return list.Find(m => sameId(idOf(m), id) && open(m));\n            }', replace: '            return list.Find(m => sameId(idOf(m), id) && open(m));', pins: { r7: ['look'] }, csh: [] },
  { id: 's9', file: SP, why: 'my own request counts as one that I can answer', find: ' && !m.localSender && ', replace: ' && ', pins: { r1: ['openRow'] }, run: 0 },
  { id: 's1', file: SP, why: 'the mark goes on the row of the list and a write is asked for, no more', find: '            if (!CoreMessageWriter.arrivals.change(', replace: '            FriendMessage? held = friend.getMessages(0)?.Find(m => m.id != null && m.id.SequenceEqual(id)); if (held != null) held.message = ":" + (payment == null ? ":" + held.message : txid); IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, 0);\n            if (held == null && !CoreMessageWriter.arrivals.change(', pins: { r1: ['oneHome'] }, run: 15 },
  { id: 's2', file: SP, why: 'after the confirm the old row is asked, not the one that Core holds', find: 'if (CoreMessageWriter.arrivals.openRow(rowsWith(friend, requestMsg.id), requestMsg.id, isOpenRequest) == null)', replace: 'if (!isOpenRequest(requestMsg))', pins: { r2: ['after', 'noWait', 'deeper'] }, run: 1 },
  { id: 's10', file: SP, why: 'a row that a load left out is not found', find: 'if (rows == null || CoreMessageWriter.arrivals.openRow(rows, id, m => true) != null) return rows;', replace: 'if (rows == null || rows.Count >= 0) return rows;', pins: {}, run: 3 },
  { id: 's3', file: SP, why: 'a wallet send that broke in the middle says "try again"', find: '                sendBegan = true;\n', replace: '', pins: { r3: ['wallet'] }, run: 3 },
  { id: 's4', file: SP, why: 'a request whose send broke in the middle says "try again"', find: 'msgIdHex, "fail", textAfterThrow(before != null)', replace: 'msgIdHex, "fail", ""', pins: { r3: ['words', 'request', 'known'] }, run: 3 },
  { id: 's5', file: SP, why: 'a request whose payment is out stays open', find: '                    if (queued != null)', replace: '                    if (queued == null && before == null && requestMsg != null && requestMsg.localSender)', pins: { r3: ['known'] }, run: 3 },
  { id: 's6', file: SP, why: 'an older equal payment is taken for the one of this send', find: 'queuedPayments().Except(before).Select', replace: 'queuedPayments().Select', pins: { r3: ['known'] }, run: 2 },
  { id: 's7', file: SP, why: 'the start of the send is not noted', find: '                before = queuedPayments();\n', replace: '', pins: { r3: ['request'] }, run: 4 },
  { id: 's8', file: SP, why: 'a declined request reads as paid', find: '(payment == null ? ":" + m.message : txid)', replace: '(payment == null ? m.message : txid)', pins: { r1: ['change'] }, run: 7 },
  { id: 'l1', file: L + 'sl-si.txt', why: 'one language says something else', find: 'wallet-send-noanswer-text = Ni odgovora aplikacije.', replace: 'wallet-send-noanswer-text = Poskusi znova.', pins: { r4: ['same'] } },
  { id: 'l2', file: L + 'en-us.txt', why: 'the text is missing', find: 'wallet-send-noanswer-text = ', replace: 'wallet-send-noanswer = ', pins: { r4: ['same'] }, run: 6 },
  { id: 'a1', file: ST, why: 'the asker loses the answer to a load', find: '                            CoreMessageWriter.arrivals.note(friend.walletAddress.ToString(), 0, msg, CoreMessageWriter.nowMs(), true);', replace: '                            ', pins: { r5: ['noted'] } },
  { id: 'p2', file: CH, why: 'the queued rows of a page draw the card as it was', find: ' olderPostBehind(() => updateRequestFundsStatus(msg_id, txid, status));', replace: ' return;', pins: { r6: ['late'] } },
  { id: 'p1', file: CH, why: 'a page of older rows draws the card as it was', find: ' olderLatePushes.Enqueue(() => updateRequestFundsStatus(msg_id, txid, status));', replace: ' return;', pins: { r6: ['late'] } },
];
const argv = process.argv.slice(2), li = argv.indexOf('--libs'), libs = li >= 0 ? resolve(argv.splice(li, 2)[1]) : '', wanted = argv, sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix13-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix13/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix13 (r\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('RevFix13Tests.', '')).sort(); };
const pay = () => { if (!libs) return 0; const out = run(['scripts/pins-revfix13/pay-run.mjs', '--libs', libs]); return /PAYRUN (all|wrong)/.test(out) ? out.split('\n').filter((l) => /^WRONG |^ERROR /.test(l)).length : 'ERROR ' + out.slice(-300); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh(), c2 = pay();
if (!same(c0, {}) || !same(c1, []) || c2 !== 0) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1) + c2); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), crlf = raw.includes('\r\n'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = old.replace(b.find, () => b.replace);
  writeFileSync(at, crlf ? next.replace(/\n/g, '\r\n') : next);
  const p = order(pins()), k = b.csh !== undefined ? csh() : [], n = b.run !== undefined ? pay() : 0;
  writeFileSync(at, raw);
  const good = same(p, order(b.pins)) && same(k, [...(b.csh || [])].sort()) && (!libs || n === (b.run ?? 0));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : '') + (n ? ' run ' + n : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
