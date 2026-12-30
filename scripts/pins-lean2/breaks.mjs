/* The deliberate breaks of the pins that hold the shared helpers of the chat page (the transfer of a failed send, the id grammar, the first
 * bytes, the search of an id, the delete of an own file): BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-lean2/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (`find` stands exactly once), the run of one pin module or of
 * the C# harness, the file put back. PASS = the red rows are exactly the planned ones (a word of each row). The behaviour itself, old against
 * new, is run by equal-run.mjs. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', PART = 'Spixi/Pages/Chat/SingleChatPage.MediaOrigin.cs', SET = 'Spixi/Utils/ReactionSet.cs', VIEW = 'Spixi/Utils/ViewerImage.cs', HEAL = 'Spixi/Utils/ChatHeal.cs', ITEMS = 'Spixi/Utils/SharedItems.cs';
const SNIFF = ' || !ImageSniff.looksLikeImage(SharedItems.readHead(fi.FullName))';
const BREAKS = [
  ['voice-keeps-its-file', 'pins-s7/cs', PAGE, 'deleteOwnVoiceFile(path);   // a new try (➤ again) makes ONE new file and transfer', '', 'r1 send failure|V-send C#'],
  ['only-the-stream', 'pins-s7/cs', PAGE, 'TransferManager.removeOutgoingTransfer(sendPreparedUid);', 'stream?.Dispose();', 'r1 send failure'],
  ['a-stage-that-stays', 'pins-s7/cs', PAGE, '(" + e.GetType().Name + ")");\n            }\n            sendPreparedStage = 0;', '(" + e.GetType().Name + ")");\n            }', 'r1 send failure'],
  ['odd-id', 'pins-s7/cs', SET, 's.Length % 2 != 0 || ', '', 'V7/V8'],
  ['long-voice-id', 'pins-s7/cs', PAGE, 's!.Length <= 2 * CoreConfig.maxMessageIdSize', 's!.Length <= 64', 'V7/V8'],
  ['send-file-keeps-its-copy', 'pins-s9/a1-wiring', PAGE, 'deleteOwnMediaFile(copy.path);   // null = the path of the picker: kept', '', 'M10'],
  ['photo-keeps-its-transfer', 'pins-s9/a1-wiring', PAGE, 'withdrawTransfer(stream, "Media");', '', 'M10'],
  ['delete-keeps-my-copy', 'pins-s9/a1-wiring', PAGE, 'deleteSentCopyOf(del_msg);', '', 'M11'],
  ['delete-keeps-the-picture', 'pins-photo1a/b-store', PAGE, 'ChatMediaStore.deleteMessage(friend.walletAddress, msg_id);   // never throws\n                        }', '}', 'photo1a b1'],
  ['fifteen-bytes', 'pins-photo1a/b-store', ITEMS, 'byte[] head = new byte[16];', 'byte[] head = new byte[15];', 'photo1a b6'],
  ['no-look-at-the-bytes', 'pins-photo1a/a-open', PAGE, 'fi.Length > ChatThumbSourceMax' + SNIFF, 'fi.Length > ChatThumbSourceMax', 'photo1a a11'],
  ['no-look-at-the-bytes-old-path', 'pins-s4/chat', PAGE, 'fi.Length > ChatThumbSourceMax' + SNIFF, 'fi.Length > ChatThumbSourceMax', 'A5 C#'],
  ['no-look-at-the-bytes-store', 'pins-s4/chat', PAGE, '(length <= 0 || length > ChatThumbSourceMax' + SNIFF, '(length <= 0 || length > ChatThumbSourceMax', 'A5 C#'],
  ['no-look-at-the-bytes-url', 'pins-imgurl/b-page', PART, SNIFF, '', 'imgurl b4'],
  ['any-token', 'pins-s5/media', PAGE, 'if (!ReactionSet.isHexId(hexId))', 'if (hexId.Length == 0)', 'viewImage'],
  ['a-token-of-any-length', 'pins-s5/media', SET, 'MaxIdHexChars = 128;', 'MaxIdHexChars = 4096;', 'viewImage'],
  ['a-parked-thread', 'pins-s5/viewer', VIEW, '            string? full = sourceOf(path);\n                if (full == null || stillWanted == null || !stillWanted())\n', '            string? full = sourceOf(path); decodeGate.Wait(1);\n                if (full == null || stillWanted == null || !stillWanted())\n', 'V-3'],
  ['same-start-same-id', 'csh', HEAL, 'if (a.Length != b.Length)', 'if (a.Length < b.Length)', 'delete_left_last|live_photo_count|index_of_id'],
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b[0])) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'lean2-breaks-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const run = (pin) => {
  const r = spawnSync(process.execPath, pin === 'csh' ? ['scripts/run-csh.mjs'] : ['scripts/run-pins.mjs', '--root', copy, pin], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }), out = String(r.stdout || '') + String(r.stderr || '');
  if (!/^(?:RESULT|CSH) pass=\d+ fail=\d+/m.test(out)) throw new Error('no result line: ' + out.slice(-600));
  return [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
};
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b[1]))) { const red = run(pin); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + red.length + red.map((x) => '\n    ' + x.slice(0, 160)).join('')); }
for (const [id, pin, f, find, to, word] of list) {
  const file = join(copy, f), text = readFileSync(file, 'utf8'); let line;
  try {
    const n = text.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times');
    writeFileSync(file, text.split(find).join(to)); const red = run(pin), pass = red.length > 0 && red.every((x) => new RegExp(word).test(x)); if (pass) good++;
    line = (pass ? 'red as planned' : 'MISMATCH, planned ' + word) + ' (' + red.length + ') ' + red.map((x) => x.slice(0, 90)).join(' · ');
  } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);
