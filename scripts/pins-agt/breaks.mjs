/* The threads of the 1:1 chats — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-agt/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control runs
 * first on the unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests of ThreadTests must be exactly `red` (a test of another class: with its class)
 *   kind 'pins' — pins-agt/a-cs; the red rows and their failing keys must be exactly `red`
 *   kind 'page' — the bundle and the shells are built, then pins-agt/b-page, the same way
 * The number in an id is the condition of docs/contract-agt.md. Exit 0 only when the control and every selected break are as planned. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEEN = 'Spixi/Pages/Chat/SingleChatPage.Seen.cs', CD = 'src/shells/contact_details.html';
const LR = 'Spixi/Utils/LastMessageRule.cs', LM = 'Spixi/Meta/SLastMessage.cs';
const RU = 'Spixi/Utils/ThreadRules.cs', TH = 'Spixi/Meta/SThreads.cs', PT = 'Spixi/Pages/Chat/SingleChatPage.Threads.cs', SF = 'Spixi/Utils/SpixiFlags.cs';
const NODE = 'Spixi/Meta/Node.cs', PG = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SP = 'Spixi/Network/StreamProcessor.cs', UI = 'Spixi/Utils/UIHelpers.cs', SET = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const JS = 'src/components/chat-threads.js', CHAT = 'src/shells/chat.html', HOME = 'src/shells/home.html', MENU = 'src/components/chats-row-menu.js', INFO = 'src/components/chat-info.js';
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red: red.map((t) => (t.includes('.') ? t : 'ThreadTests.' + t)) });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const page = (id, file, why, find, replace, red) => ({ id, kind: 'page', file, why, find, replace, red });

const BREAKS = [
  csh('1-seen', RU, 'an open page counts as seen for each channel', '(!everyThread || shown == channel)', 'true', []),
  csh('1-own-count', RU, 'an open takes the count of every thread away', 'int left = Math.Max(0, total - unreadOf(n, total));', 'int left = 0;', []),
  csh('1-from-before', TH, 'the first list says that nothing waits', 'l.row(n)!.unread = waiting(rows.FindAll(m => m != isNew));', 'l.row(n)!.unread = 0;', []),
  csh('1-two-times', TH, 'the first message after the update is counted two times', 'rows.FindAll(m => m != isNew)', 'rows', []),
  csh('2-main', TH, 'the main chat is not in the list', 'l.order(disk).Prepend(0).ToList()', 'l.order(disk).ToList()', []),
  csh('3-last-open', RU, 'the page opens on the thread of the last notification', 'fromNotice && notice is int n', 'notice is int n', []),
  csh('3-forgets', TH, 'the thread that is open is not kept', 'if (known) l.open = channel; return write; });', 'return write; });', []),
  csh('3-tap', RU, 'a tap on a notification opens the thread that was open last', 'fromNotice && notice is int n && unreadOf(n, total) > 0 ? n : row', 'row', []),
  csh('3-chosen', PT, 'a thread that is chosen while the page loads loses', '} while (again);', '} while (false);', []),
  csh('4-number', RU, 'the numbers start at 1 again', 'Math.Max(nowSec - NumberEpoch, top + 1L)', 'top + 1L', []),
  csh('4-name', RU, 'later words of the user change the name', 'r.name.Length == 0 && words != null', 'words != null', []),
  csh('4-gone', TH, 'a late message writes the list of a contact that is gone', 'if (!write || gone(f)) return;', 'if (!write) return;', []),
  csh('5-limit', RU, 'a message past the limit loses its count', 'rest += quiet.unread;', '', []),
  csh('5-pages', TH, 'the list ends at its first page', 'more = all.Count > (long)from + ThreadList.PageSize;', 'more = false;', []),
  csh('5-verb', PT, 'a number that has no thread is opened', '(word == "open" && n != selectedChannel && !SThreads.exists(friend, n))', 'false', []),
  csh('5-below', RU, 'words go to a number below 0', 'shown > 0 &&', 'shown != 0 &&', []),
  csh('6-last', LM, 'a delete looks at the way of before', 'on(f) ? settle(f, (f.metaData.lastMessage, f.metaData.lastMessageChannel), deleted)', '!on(f) ? settle(f, (f.metaData.lastMessage, f.metaData.lastMessageChannel), deleted)', []),
  csh('6-threads', LM, 'the last message is looked for in one thread only', 'at >= newest - LastMessageRule.Slack', 'false', []),
  csh('6-empty', LM, 'with an empty main chat no other thread is looked at', 'long newest = 0;', 'long newest = long.MinValue;', []),
  csh('last-late', LR, 'a message that was written long ago takes the row', 'newWritten < lastWritten', 'false', []),
  csh('last-clock', LR, 'a clock that is ahead holds the row', '(0, received > 0 && received < sent ? received : sent)', '(0, sent)', []),
  csh('last-slack', LR, 'a difference of a second counts as late', 'rows[i].written >= newest - Slack', 'rows[i].written >= newest', []),
  csh('last-same', LR, 'in one second the last message changes at each open', ' && best != current', '', []),
  csh('last-sender-clock', LR, 'the right time of the sender is not used', 'received > now + Slack && sent > now + Slack', 'received > now + Slack', []),
  csh('last-before', LM, 'a message with no right time counts as the oldest', 'if (time != LastMessageRule.Unknown) at = time;', 'at = Math.Max(0, time);', []),
  csh('last-open', LM, 'the open mends nothing', 'public static bool settle(Friend? f) => on(f) &&', 'public static bool settle(Friend? f) => !on(f) &&', []),
  csh('last-reaction', LM, 'a reaction is dropped for the message before it', 'if (kept.message != null && !own', 'if (false && !own', []),
  csh('last-room', LM, 'a bot room gets the rule', 'f != null && !f.bot &&', 'f != null &&', []),
  csh('7-mark', TH, 'a mark of a message in a thread is lost', 'foreach (int n in mine.Prepend(0)) if (n != fallback && f.getMessage(n, id) != null) return n;', '', []),
  csh('8-knows', RU, 'a normal contact gets a message in a thread', '(!threads || knowsThreads)', 'true', []),
  csh('8-shown', PT, 'the page stays on the thread when the words went to the main chat', 'if (SThreads.on(friend)) openThread(ThreadRules.wordsTo(', 'if (SThreads.on(friend)) _ = (ThreadRules.wordsTo(', []),
  csh('9-said', PT, 'the user is not told where his payment went', 'if (message.localSender && !rendersNothing(message))', 'if (false)', []),
  csh('9-clear', PT, 'the page stays on a thread that was deleted', 'if (SThreads.on(friend)) selectedChannel = 0;', '', []),
  csh('switch-second', SF, 'the second switch acts without the first', 'On &= EveryThreadFlags.On;', '', []),
  csh('switch-group', TH, 'a group gets a list of threads', 'f.type == FriendType.Normal && !f.bot', '!f.bot', []),
  pin('1-count', NODE, 'the count asks only whether the page is up', 'if (!UIHelpers.isMessageSeenNow(friend, channel)\n', 'if (!UIHelpers.isChatScreenDisplayed(friend)\n', {}),
  pin('1-notice', NODE, 'no notice while the page is up', 'App.isInForeground == false || !UIHelpers.isMessageSeenNow(friend, channel)', 'App.isInForeground == false || Utils.getChatPage(friend) == null', {}),
  pin('1-reaction', SP, 'a reaction in another thread raises no heart', 'UIHelpers.isMessageSeenNow(friend, resolveMessageChannel(friend, reaction.msgId, channel))', 'UIHelpers.isMessageSeenNow(friend, channel)', {}),
  pin('1-page', UI, 'the function does not ask the page', 'Utils.getChatPage(friend)?.shows(channel) == true;', 'Utils.getChatPage(friend) != null;', {}),
  pin('3-page', PG, 'one way to make a page opens on the last message', '            friend = fr;\n            Title = friend.nickname;\n            selectedChannel = SThreads.openOn(friend);\n            homePage', '            friend = fr;\n            Title = friend.nickname;\n            selectedChannel = friend.metaData.lastMessageChannel;\n            homePage', {}),
  pin('6-page', UI, 'the delete of the contact goes the old way', 'SLastMessage.afterDelete(friend, msgId);', 'CoreMessageWriter.clearDeletedLast(friend, msgId);', {}),
  pin('last-stored', NODE, 'Core has the last word for a new message', ' SLastMessage.stored(friend, friend_message, formerLast);', '', {}),
  pin('last-mend', PG, 'the open does not ask', ' if (SLastMessage.settle(friend)) UIHelpers.pushChatRowLive(friend);', '', {}),
  pin('8-text', PG, 'a text does not ask in which thread it goes', 'toWords(); SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(str), selectedChannel);', 'SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(str), selectedChannel);', {}),
  pin('8-file', PG, 'a file does not ask in which thread it goes', 'toWords(); transfer.channel', 'transfer.channel', {}),
  pin('wipe', SET, 'one wipe leaves the lists in memory', 'try { SThreads.forget(null); ', 'try { ', {}),
  pin('log', PT, 'a log line holds a number', 'Logging.warn("ixian:threads refused");', 'Logging.warn("ixian:threads refused " + n);', {}),
  page('1-title', JS, 'the title does not say that something waits', 'waiting = Number(wait) || 0;', 'waiting = 0;', {}),
  page('1-face', CHAT, 'the avatar takes its letters from the thread', ': identityTitle(),\n        sub: topbarSubText', ': threads.title || identityTitle(),\n        sub: topbarSubText', {}),
  page('2-rows', JS, 'the main chat has no name of its own', '!n ? strings.threadMain || \'Main chat\' : ', '', {}),
  page('4-new', JS, '"New thread" for every contact', 'if (kind === \'2\') list', 'list', {}),
  page('4-escape-html', JS, 'a name goes into the page as markup', 'el(\'span\', \'c-agent-th__name\', label(t.n, t.name, t.own))', '(() => { const x = el(\'span\', \'c-agent-th__name\'); x.innerHTML = label(t.n, t.name, t.own); return x; })()', {}),
  page('5-more', JS, 'no way to the older threads', 'if (older)', 'if (false)', {}),
  page('9-switch', JS, 'the reply of the old thread stays', 'if (shown !== was) onSwitch();', '', {}),
  page('9-follows', JS, 'the open list stays old', 'else if (list) send(\'ixian:threads:list:0\');   // the open list follows', '', {}),
  page('9-toast', CHAT, 'every row of the user elsewhere is said to be in the main chat', 'if (n === \'0\') showToast', 'showToast', {}),
  page('9-delete', MENU, 'the question before "Delete chat" does not name the threads', 'if (chat.threads) {', 'if (false) {', {}),
  page('9-history', INFO, 'the question on the info page does not name the threads', '(hasThreads() ?', '(false ?', {}),
  page('switch-off', CHAT, 'the title of a chat without threads opens the list', 'threads.on ? () => { if (channelDropdown)', '!botChannels ? () => { if (channelDropdown)', {}),
  csh('1-hidden', SEEN, 'a hidden page counts a message of another thread as its own', 'if (!shows(channel) || seenGate.isSeen', 'if (seenGate.isSeen', []),
  csh('1-held', SEEN, 'a step that waited marks a thread that the user did not see', '() => { if (shows(channel)) updateMessageReadStatus', '() => { updateMessageReadStatus', []),
  csh('3-stale', RU, 'a notification of a message that was read opens its thread', 'notice is int n && unreadOf(n, total) > 0 ? n', 'notice is int n ? n', []),
  csh('3-loading', PT, 'a tap while the page loads is lost', '                if (!firstLoadDone)', '                if (!firstLoadDone && n < 0)', []),
  csh('4-file', TH, 'the file stays after the delete', 'File.Delete(file);', ';', []),
  csh('4-left', TH, 'a file whose messages are gone is the list', 'Directory.Exists(folderOf(address)) && File.Exists(fileOf(address))', 'File.Exists(fileOf(address))', []),
  csh('5-back', RU, 'a thread that comes back leaves its count behind', 'row(n) ?? back(n, waits)', 'row(n) ?? add(n)', []),
  csh('6-none', LM, 'a chat with no message left loses its row', 'if (i < 0) return deleted != null &&', 'if (i < 0) f.metaData.setLastMessage(null, 0); if (i < 0) return deleted != null &&', []),
  csh('last-own-clock', LR, 'a clock of this device that was ahead holds the row', 'received > now + Slack && sent > now + Slack ? Unknown : ', '', []),
  page('4-twice', JS, 'two taps on "Older threads" list the same threads two times', '(at && at !== loaded)', '(at && at > loaded)', {}),
  page('4-focus', CHAT, 'the focus is lost when the title was made anew under the panel', 'title()) title().focus({ preventScroll: true });', 'title()) title();', {}),
  page('9-kept', JS, 'a new message drops the older rows', '(more !== \'1\' || loaded <= rows.length)', 'true', {}),
  page('9-region', CHAT, 'a sentence of the old thread stays for the screen reader', '{ refocus: false }); newStream(); },', '{ refocus: false }); },', {}),
  page('9-select', CHAT, 'the selection of the old thread stays', 'onSwitch() { exitChatSelect(); ', 'onSwitch() { ', {}),
  page('9-info', CD, 'the info page does not ask C#', ', hasThreads: () => state.threads,', ',', {}),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'agt-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/') || !existsSync(join(tree, rel))) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(join(tree, rel), join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout || '') + String(r.stderr || ''); };
const rows = (mod, re) => {
  const out = run(['scripts/run-pins.mjs', '--root', copy, mod]);
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
  return Object.fromEntries([...out.matchAll(re)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
};
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
  },
  pins: () => rows('pins-agt/a-cs', /^ {2}✗ ★ agt (a\d+) .*failing: (\[[^\]]*\])$/gmu),
  page: (file) => {
    if (file) for (const s of ['build-demo-bundle', 'build-shells']) { const r = spawnSync(process.execPath, ['scripts/' + s + '.mjs'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(s + ': ' + String(r.stderr).slice(-400)); }
    return rows('pins-agt/b-page', /^ {2}✗ agt (P\d+) .*failing: (\[[^\]]*\])$/gmu);
  },
};
const planned = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : red);

let controlOk = true;
for (const kind of new Set(selected.map((b) => b.kind))) {
  const red = runners[kind](), none = Object.keys(red).length === 0;
  if (!none) controlOk = false;
  console.log((none ? 'CONTROL: ' : 'CONTROL FAILED: ') + kind + ' red ' + JSON.stringify(red));
}
let good = 0;
for (const b of selected) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8');
  let verdict = 'ERROR';
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file);
    writeFileSync(file, text.split(b.find).join(b.replace));
    const got = JSON.stringify(runners[b.kind](b.file));
    const pass = got === planned(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
