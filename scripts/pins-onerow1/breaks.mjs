/* The deliberate breaks of the pins beside this file and of their C# tests: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-onerow1/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (`find` stands exactly once), the pages built again when it is in
 * src/, the run of one pin module, of the C# harness or of cache-run.mjs, the file put back. PASS = the red rows are exactly the planned ones (a
 * word of each row). A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIST = 'src/components/chats-shell.js', RULE = 'Spixi/Utils/ChatRowRule.cs', SENT = 'Spixi/Utils/SentValues.cs', UI = 'Spixi/Utils/UIHelpers.cs', HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', NODE = 'Spixi/Meta/Node.cs', INFO = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs', UTILS = 'Spixi/Utils/Utils.cs';
const P = 'pins-onerow1/', A = P + 'a-page', B = P + 'b-cs';
const BREAKS = [
  ['no-move', A, LIST, 'const move = liftedRow ? null : oneRowMoved(have, keys, want);', 'const move = null;', 'a1|a2|a3|a4'],
  ['only-upwards', A, LIST, '[[last, first], [first, last]]', '[[last, first]]', 'a1'],
  ['one-place-too-far', A, LIST, 'listEl.insertBefore(node, kids[i + 1] || null);', 'listEl.insertBefore(node, kids[i + 2] || null);', 'a1|a2|a3|a4|a5'],
  ['the-old-row-stays', A, LIST, '      kids[i].remove();\n', '', 'a1|a2|a3|a4|a5'],
  ['a-row-nobody-named', A, LIST, " || !want.has(have[from].slice(2))) continue;", ') continue;', 'a1'],
  ['under-a-menu', A, LIST, 'liftedRow ? null : oneRowMoved', 'false ? null : oneRowMoved', 'a3'],
  ['any-number-in-a-head', A, LIST, 'if (kids[i].dataset.count !== String(count)) return false;', ';', 'a4'],
  ['the-focus-goes', A, LIST, '  restoreRowFocus(listEl, hoverSnap);\n  return true;', '  return true;', 'a2'],
  ['nothing-moves-and-true', A, LIST, '    if (!move) return false;\n    kids.splice', '    if (!move) return true;\n    kids.splice', 'a3|a4|a5'],
  ['in-the-background-too', 'csh', RULE, 'homeOnTop && inForeground && (taken || typingEdge)', 'homeOnTop && (taken || typingEdge)', 'ChatRowRuleTests'],
  ['any-push-is-enough', 'csh', RULE, '(taken || typingEdge)', '(taken || !typingEdge)', 'ChatRowRuleTests'],
  ['a-request-is-one-row', 'csh', RULE, 'type == FriendMessageType.requestAdd || ', '', 'ChatRowRuleTests.a_message'],
  ['a-system-line-is-one-row', 'csh', RULE, 'return isSystemLine || !approved', 'return !approved', 'ChatRowRuleTests.a_system'],
  ['always-the-list', 'csh', RULE, 'return isSystemLine || ', 'return true || isSystemLine || ', 'ChatRowRuleTests.a_'],
  ['each-tick-again', 'csh', SENT, 'if (holds(what, value)) return false;', '', 'SentValuesTests'],
  ['first-value-for-ever', 'csh', SENT, '&& last.value == (value ?? "")', '', 'SentValuesTests'],
  ['the-new-document-keeps-the-old', 'csh', SENT, 'public void clear() => sent.Clear();', 'public void clear() { }', 'SentValuesTests.a_new_document'],
  ['never-again', 'csh', SENT, ' && Math.Abs(nowMs - sent[what].at) < everyMs', '', 'SentValuesTests.a_relative'],
  ['the-clock-goes-back', 'csh', SENT, 'Math.Abs(nowMs - sent[what].at)', 'nowMs - sent[what].at', 'SentValuesTests.a_relative'],
  ['a-message-sends-the-list', B, NODE, 'if (ChatRowRule.changesDirectory(', 'if (true || ChatRowRule.changesDirectory(', 'b1'],
  ['a-row-that-never-fails', B, UI, 'bool taken = home != null && home.updateChat(friend, typingEdge);', 'bool taken = true; home?.updateChat(friend, typingEdge);', 'b1'],
  ['a-request-card-is-a-row', B, HOME, 'fmh.timestamp.ToString());\n                    return false;', 'fmh.timestamp.ToString());\n                    return true;', 'b1'],
  ['cleared-after-the-lists', B, HOME, 'try { loadChats(); loadContacts(); }', 'try { loadChats(); loadContacts(); UIHelpers.shouldRefreshContacts = false; }', 'b3'],
  ['a-hand-off-sends-the-list', B, 'Spixi/Network/SpixiPendingMessageProcessor.cs', '            removeMessage(friend, msg.id);\n', '            removeMessage(friend, msg.id);\n            UIHelpers.shouldRefreshContacts = true;\n', 'b2'],
  ['a-receipt-brings-a-hidden-chat-back', B, 'Spixi/Network/StreamProcessor.cs', 'UIHelpers.updateReactions(friend, ch, fm.id);\n                            }', 'UIHelpers.updateReactions(friend, ch, fm.id);\n                            } else UIHelpers.pushChatRowLive(friend);', 'b2'],
  ['the-count-of-before', B, HOME, 'friend?.metaData.unreadMessageCount ?? item.unread', 'item.unread', 'b3'],
  ['the-name-each-tick', B, INFO, 'if (pageHas.changed("name", friend.nickname))', 'pageHas.changed("name", friend.nickname);', 'b4'],
  ['a-failed-photo-is-kept', B, INFO, 'if (avatar == "" || avatar.StartsWith("data:", StringComparison.Ordinal))', 'if (true)', 'b4'],
  ['the-memory-lives-on', B, INFO, '            lock (pageHas) { pageHas.clear(); }', '            //', 'b4'],
  ['changes-after-the-read', B, INFO, 'pageHas.note("payments read", changes);', 'pageHas.note("payments read", UIHelpers.transactionChanges.ToString());', 'b4'],
  ['the-flag-before-the-storage', B, 'Spixi/Meta/SpixiTransactionInclusionCallbacks.cs', 'Node.activityStorage.updateStatus(tx.id, ActivityStatus.Expired, 0);\n            refreshTransactionPages(tx, false);', 'refreshTransactionPages(tx, false);\n            Node.activityStorage.updateStatus(tx.id, ActivityStatus.Expired, 0);', 'b5'],
  ['the-payments-by-their-ids-only', B, INFO, 'rows.Select(row => string.Join("\\t", row))', 'rows.Select(row => row[0])', 'b4'],
  ['seconds-for-milliseconds', B, INFO, 'ToUnixTimeMilliseconds()', 'ToUnixTimeSeconds()', 'b4'],
  ['an-old-value-of-the-tick-stays', B, INFO, 'ticked = false;\n                        pageHas.clear();', 'ticked = false;', 'b4'],
  ['a-row-from-the-main-thread', B, UI, 'System.Threading.Tasks.Task.Run(() => rowLive(friend, typingEdge, caller));\n                return;', '', 'b1'],
  ['by-the-time-alone', 'cache', UTILS, ' && cached.length == new FileInfo(file).Length', '', 'another length'],
  ['the-giant-goes-in', 'cache', UTILS, 'if (uri.Length > ImageUriCacheChars) return uri;', '', 'above the limit'],
  ['emptied-whole', 'cache', UTILS, 'imageUriCache.TryRemove(oldest, out _);', 'imageUriCache.Clear();', 'limit|oldest|length'],
  ['the-newest-goes', 'cache', UTILS, 'OrderBy(e => e.Value.at)', 'OrderByDescending(e => e.Value.at)', 'oldest|characters'],
  ['the-old-limit', 'cache', UTILS, 'ImageUriCacheMax = 512', 'ImageUriCacheMax = 128', '200 contacts'],
  ['no-limit-of-size', 'cache', UTILS, 'ImageUriCacheChars = 8 * 1024 * 1024', 'ImageUriCacheChars = int.MaxValue', 'characters|above the limit'],
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b[0])) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'onerow1-breaks-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const node = (...args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 });
const build = () => { for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.status) throw new Error(s + ': ' + (r.stderr || r.stdout).slice(-400)); } };
const run = (pin) => {
  const r = pin === 'csh' ? node('scripts/run-csh.mjs') : pin === 'cache' ? node('scripts/' + P + 'cache-run.mjs') : node('scripts/run-pins.mjs', '--root', copy, pin), out = String(r.stdout || '') + String(r.stderr || '');
  if (!/^(?:(?:RESULT|CSH) pass=\d+ fail=\d+|CACHE (?:OK|FAILED))/m.test(out)) throw new Error('no result line: ' + out.slice(-600));
  return [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
};
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b[1]))) { const red = run(pin); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + red.length + red.map((x) => '\n    ' + x.slice(0, 160)).join('')); }
for (const [id, pin, f, find, to, word] of list) {
  const file = join(copy, f), raw = readFileSync(file, 'utf8'), text = raw.replace(/\r\n/g, '\n'); let line;
  try {
    const n = text.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times');
    writeFileSync(file, text.split(find).join(to)); if (f.startsWith('src/')) build();
    const red = run(pin), pass = red.length > 0 && red.every((x) => new RegExp(word).test(x.slice(0, 200))); if (pass) good++;
    line = (pass ? 'red as planned' : 'MISMATCH, planned ' + word) + ' (' + red.length + ') ' + red.map((x) => x.slice(0, 70)).join(' · ');
  } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, raw); if (f.startsWith('src/')) build(); }
  console.log('BREAK ' + id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);
