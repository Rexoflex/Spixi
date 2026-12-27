/* syncfix — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-syncfix/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`, the red tests
 * exactly `csh` (ProofStartTests; the short names of T). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NP = 'Spixi/Network/NetworkProtocol.cs', ND = 'Spixi/Meta/Node.cs', FL = 'Spixi/Utils/SpixiFlags.cs', PS = 'Spixi/Utils/ProofStart.cs', SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const T = { take: 'only_a_number_inside_the_asked_range_and_above_the_block_of_the_payment_is_taken', kept: 'the_list_holds_the_named_object_and_the_search_of_today_is_kept_as_it_was',
  used: 'a_number_is_used_only_with_the_proof_of_that_block_that_holds_the_payment_and_fits_the_header', forgot: 'a_payment_that_got_no_start_is_forgotten_with_the_headers_of_its_answer',
  bytes: 'bytes_that_nobody_can_read_do_not_stop_the_headers', limit: 'the_proofs_that_are_kept_have_a_limit_and_go_with_their_headers', alone: 'a_payment_that_is_confirmed_or_replaced_in_between_is_left_alone',
  waits: 'while_the_named_block_can_still_answer_nothing_moves', back: 'a_proof_without_the_payment_gives_one_step_back_and_only_one', heads: 'headers_that_come_without_the_named_block_give_the_step_back',
  middle: 'a_pass_of_Core_that_is_in_the_middle_of_a_step_loses_nothing', two: 'two_threads_and_a_node_that_lies_every_payment_ends_with_the_proof_of_its_own_block', shape: 'a_proof_that_has_not_the_shape_of_a_node_is_never_read', tree: 'the_tree_of_a_packet_is_found_only_when_it_has_the_shape_that_a_node_sends', many: 'many_payments_of_one_block_are_looked_up_in_a_proof_of_any_size_without_the_lock', long: 'an_answer_with_more_headers_than_a_node_sends_is_not_read_to_its_end', flag: 'the_switch_is_on_and_a_stored_0_acts_only_in_dev_mode' };
const BREAKS = [
  { id: 'n1a', file: NP, why: 'a payment that the wallet has already is offered too', find: '                            if (ProofStartFlags.On) ProofStart.offer(', replace: '                        }\n                        {\n                            if (ProofStartFlags.On) ProofStart.offer(', pins: { n1: ['offer'], n2: ['chunk'] } },
  { id: 'n1b', file: NP, why: 'the switch does not hold the check', find: 'if (ProofStartFlags.On) ProofStart.check(', replace: 'ProofStart.check(', pins: { n1: ['headers'], n2: ['heads'] } },
  { id: 'n1c', file: NP, why: 'the proof is not kept', find: '                            if (ProofStartFlags.On) ProofStart.proof(data, tree, IxianHandler.getLastBlockHeight(), Node.tiv.blockHeadersToRequestInChunk);\n', replace: '', pins: { n1: ['once', 'proof'] } },
  { id: 'n1d', file: NP, why: 'the headers are read after Core had them', find: '                    if (ProofStartFlags.On) ProofStart.headers(headersBytes);\n                    Node.tiv.receivedBlockHeaders3(headersBytes, endpoint);\n', replace: '                    Node.tiv.receivedBlockHeaders3(headersBytes, endpoint);\n                    if (ProofStartFlags.On) ProofStart.headers(headersBytes);\n', pins: { n1: ['headers'] } },
  { id: 'n2a', file: NP, why: 'the old path reads the number too', find: 'Transaction tx = new Transaction(tx_bytes, false, true);', replace: 'Transaction tx = new Transaction(tx_bytes, true, true);', pins: { n1: ['offer'], n2: ['chunk'] } },
  { id: 'n3a', file: PS, why: 'a second lock', find: 'foreach (var (id, s) in starts)', replace: 'lock (trees) foreach (var (id, s) in starts)', pins: { n3: ['lock'] }, csh: [] },
  { id: 'n3b', file: PS, why: 'it takes entries out of the list of Core', find: 'else if (s.runs) done++;', replace: 'else if (s.runs) { done++; PendingTransactions.pendingTransactions.Remove(id); }', pins: { n3: ['list'] }, csh: ['alone'] },
  { id: 'n3c', file: PS, why: 'it keeps something on the disk', find: '    private const int TreesMax', replace: '    private static string kept() => System.IO.File.ReadAllText("starts");\n    private const int TreesMax', pins: { n3: ['stores'] }, csh: [] },
  { id: 'f1c', file: FL, why: 'the switch has another key', find: '"flagProofStart"', replace: '"flagProofStart2"', pins: { f1: ['key'] } },
  { id: 'f1d', file: FL, why: 'the switch is OFF until it is read', find: '"flagProofStart";\n        public static bool On { get; private set; } = true;', replace: '"flagProofStart";\n        public static bool On { get; private set; } = false;', pins: { f1: ['on'] } },
  { id: 'f1a', file: FL, why: 'the switch is OFF when nothing is stored', find: 'Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }\n            try { Logging.info(flagsLine(On)); } catch (Exception) { }\n        }\n\n        public static string flagsLine(bool on) => "[FLAGS] proofstart', replace: 'Preferences.Default.Get(OnKey, 0)); } catch (Exception) { On = true; }\n            try { Logging.info(flagsLine(On)); } catch (Exception) { }\n        }\n\n        public static string flagsLine(bool on) => "[FLAGS] proofstart', pins: { f1: ['read'] } },
  { id: 'f1b', file: FL, why: 'nobody reads the switch', find: '            ProofStartFlags.read();\n', replace: '', pins: { f1: ['init'] } },
  { id: 'o1a', file: ND, why: 'the wallet list closes before the headers', find: 'try { storage.stopStorage(); } finally { activityStorage.stopStorage(); }', replace: 'try { activityStorage.stopStorage(); } finally { storage.stopStorage(); }', pins: { o1: ['each', 'order'] } },
  { id: 'o1b', file: ND, why: 'the first wait has no limit', find: 'packets.Wait(2000)', replace: 'packets.Wait()', pins: { o1: ['each', 'order'] } },
  { id: 'o1c', file: ND, why: 'the queue ends with the network again', find: 'try { NetworkQueue.stop(); } finally { tiv.stop(); }', replace: 'tiv.stop();', pre: ['                NetworkClientManager.stop();\n', '                NetworkQueue.stop();\n                NetworkClientManager.stop();\n'], pins: { o1: ['each', 'order'] } },
  { id: 'o2a', file: SP, why: 'Delete account deletes under a node that runs', find: '            try { IxianHandler.shutdown(); } catch (Exception ex) { Logging.error("wipe: shutdown threw: " + ex.GetType().Name); }\n', replace: '', pins: { o2: ['callers', 'wipe'] } },
  { id: 'o2b', file: ND, why: 'another path ends the node', find: 'HomePage.InstanceOrNull()?.stop();', replace: 'HomePage.InstanceOrNull()?.stop(); stop();', pins: { o2: ['shutdown'] } },
  { id: 'k1', file: PS, why: 'a block outside the answer is taken', find: 'named <= last + asked && ', replace: '', pins: {}, csh: ['take'] },
  { id: 'k2', file: PS, why: 'a block that the app has already is taken', find: 'named > last && ', replace: '', pins: {}, csh: ['take'] },
  { id: 'k3', file: PS, why: 'the block of the payment itself is taken', find: 'named > made', replace: 'named >= made', pins: {}, csh: ['take'] },
  { id: 'k4', file: PS, why: 'a payment near its end is taken', find: '<= window / 2', replace: '<= window', pins: {}, csh: ['take'] },
  { id: 'k5', file: PS, why: 'a proof that does not hold the payment is enough', find: ' || !ids.Contains(s.first.id)', replace: '', pins: {}, csh: ['many', 'used'] },
  { id: 'k6', file: PS, why: 'a proof that fits no header is enough', find: 'if (!tree.calculateTreeHash().SequenceEqual(new Block(header, true).receivedPitChecksum)) continue;', replace: '', pins: {}, csh: ['used'] },
  { id: 'k7', file: PS, why: 'an entry that is not ours is changed', find: '&& ReferenceEquals(entry.transaction, s.runs ? s.named : s.first)', replace: '', pins: {}, csh: ['alone'] },
  { id: 'k8', file: PS, why: 'no step back', find: '{ entry!.transaction = s.first; back++; }', replace: 'back++;', pins: { n3: ['held'] }, csh: ['back', 'heads', 'middle', 'two'] },
  { id: 'k9', file: PS, why: 'the step back writes into the object that Core moves', find: '{ entry!.transaction = s.first; back++; }', replace: '{ s.named.applied = 0; back++; }', pins: { n3: ['applied', 'held'] }, csh: ['back', 'heads', 'middle'] },
  { id: 'k10', file: PS, why: 'a late copy of an old answer gives the step back', find: '(s.block <= last || !here)', replace: '(s.block <= last)', pins: {}, csh: ['waits'] },
  { id: 'k11', file: PS, why: 'headers without the named block change nothing', find: '&& (s.block <= last || !here) : !here', replace: ': !here', pins: {}, csh: ['heads'] },
  { id: 'k12', file: PS, why: 'a passed block changes nothing', find: 'Interlocked.Read(ref s.named.applied) == s.block && ', replace: '', pins: { n3: ['applied'] }, csh: ['back', 'middle', 'two'] },
  { id: 'k13', file: PS, why: 'a payment without a start is kept for later answers', find: ': !here)) continue;', replace: ': true)) continue;', pins: {}, csh: ['forgot'] },
  { id: 'k14', file: PS, why: 'bytes that nobody can read stop the headers', find: 'catch (Exception e) { Logging.warn(', replace: 'catch (TimeoutException e) { Logging.warn(', pins: {}, csh: ['bytes'] },
  { id: 'k15', file: PS, why: 'the kept proofs have no limit', find: 'if (trees.Values.Sum(t => t.Length) + data.Length - at <= TreesMax) ', replace: '', pins: {}, csh: ['limit'] },
  { id: 'k16', file: PS, why: 'the kept proofs stay', find: 'old <= last || ', replace: '', pins: {}, csh: ['limit'] },
  { id: 'k19', file: PS, why: 'the kept proofs of another account stay', find: ' || old > last + asked', replace: '', pins: {}, csh: ['limit'] },
  { id: 'k20', file: PS, why: 'a level more is taken', find: 'data[at] != (level == 2 ? 255 : 254)', replace: 'data[at] < 254 || level > 3', pre: ['        if (level == 2)   // a leaf', '        if (data[at] == 255)   // a leaf'], pins: {}, csh: ['shape', 'tree'] },
  { id: 'k21', file: PS, why: 'a length may point outside the bytes', find: 'length < 0 || length > data.Length - at - 4', replace: 'false', pins: {}, csh: ['shape'] },
  { id: 'k22', file: PS, why: 'the shape is not looked at', find: 'node(data, at + 3, 0) == data.Length', replace: 'node(data, at + 3, 0) != 0', pins: {}, csh: ['shape', 'tree'] },
  { id: 'k23', file: PS, why: 'another kind of proof is read', find: 'data.AsSpan(at) is [3, 3, 44, ..] && ', replace: '', pins: {}, csh: ['shape', 'tree'] },
  { id: 'k24', file: PS, why: 'an answer is read to its end, however long', find: 'n < HeadersMax && ', replace: '', pins: {}, csh: ['long'] },
  { id: 'k25', file: PS, why: 'the ids are looked for in the tree while the list is locked', find: '!ids.Contains(s.first.id)', replace: '!tree.contains(s.first.id)', pins: {}, csh: ['many'] },
  { id: 'k18', file: PS, why: 'one proof is read again for each copy of its header', find: '!trees.Remove(block, out bytes)', replace: '!trees.TryGetValue(block, out bytes)', pins: {}, csh: ['used'] },
  { id: 'k17', file: PS, why: 'the time of the payment is lost', find: ' { timeStamp = tx.timeStamp }', replace: '', pins: {}, csh: ['kept'] },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'syncfix-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-syncfix/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ syncfix (\w\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace(/^ProofStartTests\./, '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh();
if (!same(c0, {}) || !same(c1, [])) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), crlf = raw.includes('\r\n'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = (b.pre ? old.replace(b.pre[0], () => b.pre[1]) : old).replace(b.find, () => b.replace);   // `pre`: a line that moves
  writeFileSync(at, crlf ? next.replace(/\n/g, '\r\n') : next);
  const p = order(pins()), k = b.file === PS ? csh() : [];
  writeFileSync(at, raw);
  const good = same(p, order(b.pins)) && same(k, (b.csh || []).map((x) => T[x]).sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
