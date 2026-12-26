/* The community rooms — the deliberate-break runner of scripts/csh/CommunityTests.cs. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-commb1/breaks.mjs [<break id> …]
 * One temp copy of scripts/csh and Spixi; a control runs first: no test of CommunityTests is red. Per break: one replacement in one
 * file (`find` stands exactly once), the run, the file is put back; the red tests must be exactly `red`. The breaks of the source
 * text run inside a-ground. Exit 0 only when the control and every selected break are as planned. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), RU = 'Spixi/Community/CommunityRules.cs', QU = 'Spixi/Community/CommunityQueue.cs';
const BREAKS = [
  ['b1', RU, 'a mark with more entries is whole', 'list.Count == 3', 'list.Count >= 3', 'the_mark_is_whole_or_it_names_nothing'],
  ['b2', RU, 'any length of the contact address', 'list[1]?.Length is 33 or 45', 'list[1] != null', 'the_mark_is_whole_or_it_names_nothing'],
  ['b3', RU, 'the tag of the anchor changes', 'constant.01"', 'constant.02"', 'the_tag_of_the_anchor_never_changes'],
  ['b4', RU, 'the received list is emptied', 'list!.FindAll(id => !hasMark(new[] { id }))', 'new List<byte[]>()', 'a_received_list_loses_the_room_word_and_no_other'],
  ['b5', RU, 'the room word stays in a received list', 'hasMark(list) ? list!.FindAll(id => !hasMark(new[] { id })) : list', 'list', 'a_received_list_loses_the_room_word_and_no_other'],
  ['b6', RU, 'only an address at the start is found', 'bytes.IndexOf(a) >= 0', 'bytes.StartsWith(a)', 'an_address_is_found_at_any_place'],
  ['b7', RU, 'the plain clock', 'Math.Max(now, newest + 1)', 'now', 'the_stamp_always_grows'],
  ['b8', RU, 'the channel is not in the id', 'WriteInt32BigEndian(id.AsSpan(4), channel)', 'WriteInt32BigEndian(id.AsSpan(4), 0)', 'a_row_has_the_number_that_was_put_in'],
  ['b9', RU, 'a row of another person takes a number from its transferId', 'return mine && transferId != null', 'return transferId != null', 'a_row_has_the_number_that_was_put_in'],
  ['b10', RU, 'the hash does not see the hearts', 'List<string> parts = new(likes);', 'List<string> parts = new();', 'the_hash_sees_the_text_and_the_hearts_in_any_order'],
  ['b11', RU, 'the order of the hearts changes the hash', 'parts.Sort(StringComparer.Ordinal);', '', 'the_hash_sees_the_text_and_the_hearts_in_any_order'],
  ['b12', RU, 'the state waits for both', 'rows >= StateRows || waitedMs', 'rows >= StateRows && waitedMs', 'the_state_the_window_and_the_menu'],
  ['b13', RU, 'a window of 100', 'rows == 100 ? 101 : ', '', 'the_state_the_window_and_the_menu'],
  ['b14', RU, 'a read-only room takes a reaction', 'action is "tip" or', 'action is "tip" or "like" or', 'the_state_the_window_and_the_menu'],
  ['b15', QU, 'a second job runs beside the first', 'running = true;', '', 'one_queue_runs_one_job_after_the_other,the_last_job_leaves_the_waiting_events_and_keeps_what_the_user_asked_for'],
  ['b16', QU, 'a waiting event runs before the last job', 'if (w.keep)', 'if (true)', 'the_last_job_leaves_the_waiting_events_and_keeps_what_the_user_asked_for'],
  ['b17', QU, 'what the user asked for is left too', 'if (w.keep)', 'if (false)', 'the_last_job_leaves_the_waiting_events_and_keeps_what_the_user_asked_for'],
];
const wanted = process.argv.slice(2), selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b[0])) : BREAKS;
if (wanted.length !== 0 && selected.length !== wanted.length) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'commb1-break-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8');
for (const rel of list.split('\0').filter((f) => f && !f.startsWith('node_modules') && existsSync(join(tree, f)))) { mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const run = () => {
  const r = spawnSync(process.execPath, ['scripts/run-csh.mjs'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }), out = String(r.stdout || '') + String(r.stderr || '');
  if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
  return [...out.matchAll(/^ {2}✗ CommunityTests\.([^:]*)/gmu)].map((m) => m[1].trim()).join(',');
};
const control = run(); let bad = control ? 1 : 0;
console.log(control ? 'CONTROL FAILED: ' + control : 'CONTROL: no red');
for (const [id, file, why, find, to, red] of selected) {
  const path = join(copy, file), text = readFileSync(path, 'utf8');
  if (text.split(find).length !== 2) { console.log('NOT THERE ' + id + ' ' + why); bad++; continue; }
  writeFileSync(path, text.replace(find, () => to)); const got = run(); writeFileSync(path, text);
  console.log((got === red ? 'KILLED    ' : 'WRONG     ') + id + ' ' + why + (got === red ? '' : ' — got ' + (got || 'no red'))); bad += got === red ? 0 : 1;
}
process.exitCode = bad ? 1 : 0;
