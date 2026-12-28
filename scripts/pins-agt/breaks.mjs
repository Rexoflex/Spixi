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
  csh('1-seen', RU, 'an open page counts as seen for each channel', '(!everyThread || shown == channel)', 'true', ['c1_a_message_of_a_thread_that_is_not_on_the_page_is_counted_and_can_be_reached', 'c1_a_page_that_is_still_hidden_counts_a_message_one_time_and_marks_only_what_it_shows', 'c9_a_row_that_the_user_made_in_the_main_chat_is_said_in_a_thread']),
  csh('1-own-count', RU, 'an open takes the count of every thread away', 'int left = Math.Max(0, total - unreadOf(n, total));', 'int left = 0;', ['c1_a_page_that_is_still_hidden_counts_a_message_one_time_and_marks_only_what_it_shows', 'c1_each_thread_keeps_its_own_count_when_another_one_is_opened', 'c3_a_tap_on_a_notification_opens_the_thread_of_that_message', 'c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached']),
  csh('1-from-before', TH, 'the first list says that nothing waits', 'l.row(n)!.unread = waiting(rows.FindAll(m => m != isNew));', 'l.row(n)!.unread = 0;', ['c1_what_waits_from_before_the_list_stands_in_its_thread']),
  csh('1-two-times', TH, 'the first message after the update is counted two times', 'rows.FindAll(m => m != isNew)', 'rows', ['c1_what_waits_from_before_the_list_stands_in_its_thread']),
  csh('2-main', TH, 'the main chat is not in the list', 'l.order(disk).Prepend(0).ToList()', 'l.order(disk).ToList()', ['c2_the_main_chat_is_always_the_first_row_and_can_be_opened', 'c4_a_name_is_one_short_line_of_plain_text', 'c4_a_new_thread_gets_a_number_that_was_never_used_and_the_first_words_as_its_name', 'c5_any_number_is_shown_and_none_below_zero_is_sent', 'c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached', 'the_rows_of_the_list_hold_the_kind_or_the_text_of_the_last_message']),
  csh('3-last-open', RU, 'the page opens on the thread of the last notification', 'fromNotice && notice is int n', 'notice is int n', ['c3_the_page_opens_on_the_thread_that_was_open_last_not_on_the_last_message']),
  csh('3-forgets', TH, 'the thread that is open is not kept', 'if (known) l.open = channel; return write; });', 'return write; });', ['c3_a_tap_on_a_notification_opens_the_thread_of_that_message', 'c3_the_page_opens_on_the_thread_that_was_open_last_not_on_the_last_message']),
  csh('3-tap', RU, 'a tap on a notification opens the thread that was open last', 'fromNotice && notice is int n && unreadOf(n, total) > 0 ? n : row', 'row', ['c3_a_tap_on_a_notification_opens_the_thread_of_that_message']),
  csh('3-chosen', PT, 'a thread that is chosen while the page loads loses', '} while (again);', '} while (false);', ['c3_a_thread_that_is_chosen_while_the_page_loads_wins']),
  csh('4-number', RU, 'the numbers start at 1 again', 'Math.Max(nowSec - NumberEpoch, top + 1L)', 'top + 1L', ['c4_a_new_thread_gets_a_number_that_was_never_used_and_the_first_words_as_its_name']),
  csh('4-name', RU, 'later words of the user change the name', 'r.name.Length == 0 && words != null', 'words != null', ['c4_a_new_thread_gets_a_number_that_was_never_used_and_the_first_words_as_its_name']),
  csh('4-gone', TH, 'a late message writes the list of a contact that is gone', 'if (!write || gone(f)) return;', 'if (!write) return;', ['c4_the_list_goes_with_the_messages_and_never_comes_back_for_a_contact_that_is_gone']),
  csh('5-limit', RU, 'a message past the limit loses its count', 'rest += quiet.unread;', '', ['c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached']),
  csh('5-pages', TH, 'the list ends at its first page', 'more = all.Count > (long)from + ThreadList.PageSize;', 'more = false;', ['c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached']),
  csh('5-verb', PT, 'a number that has no thread is opened', '(word == "open" && n != selectedChannel && !SThreads.exists(friend, n))', 'false', ['c5_the_verbs_take_a_whole_number_of_a_thread_that_exists']),
  csh('5-below', RU, 'words go to a number below 0', 'shown > 0 &&', 'shown != 0 &&', ['c5_any_number_is_shown_and_none_below_zero_is_sent']),
  csh('6-last', LM, 'a delete looks at the way of before', 'on(f) ? settle(f, (f.metaData.lastMessage, f.metaData.lastMessageChannel), deleted)', '!on(f) ? settle(f, (f.metaData.lastMessage, f.metaData.lastMessageChannel), deleted)', ['LastMessageTests.after_a_delete_a_late_message_does_not_get_the_row', 'c6_after_a_delete_the_last_message_is_the_newest_of_all_threads']),
  csh('6-threads', LM, 'the last message is looked for in one thread only', 'at >= newest - LastMessageRule.Slack', 'false', ['LastMessageTests.the_open_mends_a_saved_last_message_that_is_not_the_last_one', 'c6_after_a_delete_the_last_message_is_the_newest_of_all_threads']),
  csh('6-empty', LM, 'with an empty main chat no other thread is looked at', 'long newest = 0;', 'long newest = long.MinValue;', ['c6_after_a_delete_the_last_message_is_the_newest_of_all_threads']),
  csh('last-late', LR, 'a message that was written long ago takes the row', 'newWritten < lastWritten', 'false', ['LastMessageTests.a_group_has_the_rule_and_a_bot_room_has_not', 'LastMessageTests.a_late_message_does_not_take_the_row_and_is_counted', 'LastMessageTests.a_late_message_of_another_thread_does_not_take_the_row', 'LastMessageTests.a_reaction_stays_the_last_one_until_something_newer_comes', 'LastMessageTests.two_clocks_that_differ_a_little_change_nothing']),
  csh('last-clock', LR, 'a clock that is ahead holds the row', '(0, received > 0 && received < sent ? received : sent)', '(0, sent)', ['LastMessageTests.a_clock_that_is_ahead_holds_the_row_no_longer_than_its_message']),
  csh('last-slack', LR, 'a difference of a second counts as late', 'rows[i].written >= newest - Slack', 'rows[i].written >= newest', ['LastMessageTests.two_clocks_that_differ_a_little_change_nothing']),
  csh('last-same', LR, 'in one second the last message changes at each open', ' && best != current', '', ['LastMessageTests.the_open_mends_a_saved_last_message_that_is_not_the_last_one']),
  csh('last-sender-clock', LR, 'the right time of the sender is not used', 'received > now + Slack && sent > now + Slack', 'received > now + Slack', ['LastMessageTests.a_clock_of_this_device_that_was_ahead_does_not_hold_the_row']),
  csh('last-before', LM, 'a message with no right time counts as the oldest', 'if (time != LastMessageRule.Unknown) at = time;', 'at = Math.Max(0, time);', ['LastMessageTests.a_clock_of_this_device_that_was_ahead_does_not_hold_the_row']),
  csh('last-open', LM, 'the open mends nothing', 'public static bool settle(Friend? f) => on(f) &&', 'public static bool settle(Friend? f) => !on(f) &&', ['LastMessageTests.a_group_has_the_rule_and_a_bot_room_has_not', 'LastMessageTests.a_reaction_stays_the_last_one_until_something_newer_comes', 'LastMessageTests.the_open_mends_a_saved_last_message_that_is_not_the_last_one']),
  csh('last-reaction', LM, 'a reaction is dropped for the message before it', 'if (kept.message != null && !own', 'if (false && !own', ['LastMessageTests.a_reaction_stays_the_last_one_until_something_newer_comes']),
  csh('last-room', LM, 'a bot room gets the rule', 'f != null && !f.bot &&', 'f != null &&', ['LastMessageTests.a_group_has_the_rule_and_a_bot_room_has_not']),
  csh('7-mark', TH, 'a mark of a message in a thread is lost', 'foreach (int n in mine.Prepend(0)) if (n != fallback && f.getMessage(n, id) != null) return n;', '', ['c7_a_mark_of_my_message_finds_its_thread_by_the_id']),
  csh('8-knows', RU, 'a normal contact gets a message in a thread', '(!threads || knowsThreads)', 'true', ['c8_new_words_leave_the_main_chat_only_to_an_agent_that_knows_threads']),
  csh('8-shown', PT, 'the page stays on the thread when the words went to the main chat', 'if (SThreads.on(friend)) openThread(ThreadRules.wordsTo(', 'if (SThreads.on(friend)) _ = (ThreadRules.wordsTo(', ['c8_new_words_leave_the_main_chat_only_to_an_agent_that_knows_threads']),
  csh('9-said', PT, 'the user is not told where his payment went', 'if (message.localSender && !rendersNothing(message))', 'if (false)', ['c9_a_row_that_the_user_made_in_the_main_chat_is_said_in_a_thread']),
  csh('9-clear', PT, 'the page stays on a thread that was deleted', 'if (SThreads.on(friend)) selectedChannel = 0;', '', ['the_cleared_chat_shows_the_main_chat']),
  csh('switch-second', SF, 'the second switch acts without the first', 'On &= EveryThreadFlags.On;', '', ['the_switches_and_their_rows']),
  csh('switch-group', TH, 'a group gets a list of threads', 'f.type == FriendType.Normal && !f.bot', '!f.bot', ['a_chat_with_only_the_main_chat_gets_no_push_and_a_group_goes_the_way_of_before']),
  pin('1-count', NODE, 'the count asks only whether the page is up', 'if (!UIHelpers.isMessageSeenNow(friend, channel)\n', 'if (!UIHelpers.isChatScreenDisplayed(friend)\n', { a1: ['count', 'pageUp', 'sites'] }),
  pin('1-notice', NODE, 'no notice while the page is up', 'App.isInForeground == false || !UIHelpers.isMessageSeenNow(friend, channel)', 'App.isInForeground == false || Utils.getChatPage(friend) == null', { a1: ['notice', 'pageUp', 'sites'] }),
  pin('1-reaction', SP, 'a reaction in another thread raises no heart', 'UIHelpers.isMessageSeenNow(friend, resolveMessageChannel(friend, reaction.msgId, channel))', 'UIHelpers.isMessageSeenNow(friend, channel)', { a1: ['reaction'] }),
  pin('1-page', UI, 'the function does not ask the page', 'Utils.getChatPage(friend)?.shows(channel) == true;', 'Utils.getChatPage(friend) != null;', { a1: ['one'], a8: ['left'] }),
  pin('3-page', PG, 'one way to make a page opens on the last message', '            friend = fr;\n            Title = friend.nickname;\n            selectedChannel = SThreads.openOn(friend);\n            homePage', '            friend = fr;\n            Title = friend.nickname;\n            selectedChannel = friend.metaData.lastMessageChannel;\n            homePage', { a2: ['both', 'noOther'] }),
  pin('6-page', UI, 'the delete of the contact goes the old way', 'SLastMessage.afterDelete(friend, msgId);', 'CoreMessageWriter.clearDeletedLast(friend, msgId);', { a6: ['sites'] }),
  pin('last-stored', NODE, 'Core has the last word for a new message', ' SLastMessage.stored(friend, friend_message, formerLast);', '', { a6: ['stored'], a8: ['left'] }),
  pin('last-mend', PG, 'the open does not ask', ' if (SLastMessage.settle(friend)) UIHelpers.pushChatRowLive(friend);', '', { a6: ['open'] }),
  pin('8-text', PG, 'a text does not ask in which thread it goes', 'toWords(); SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(str), selectedChannel);', 'SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(str), selectedChannel);', { a4: ['text'] }),
  pin('8-file', PG, 'a file does not ask in which thread it goes', 'toWords(); transfer.channel', 'transfer.channel', { a4: ['file'] }),
  pin('wipe', SET, 'one wipe leaves the lists in memory', 'try { SThreads.forget(null); ', 'try { ', { a5: ['wipes'] }),
  pin('log', PT, 'a log line holds a number', 'Logging.warn("ixian:threads refused");', 'Logging.warn("ixian:threads refused " + n);', { a9: ['plain'] }),
  page('1-title', JS, 'the title does not say that something waits', 'waiting = Number(wait) || 0;', 'waiting = 0;', { P2: ['name', 'waits'] }),
  page('1-face', CHAT, 'the avatar takes its letters from the thread', ': identityTitle(),\n        sub: topbarSubText', ': threads.title || identityTitle(),\n        sub: topbarSubText', { P2: ['face'] }),
  page('2-rows', JS, 'the main chat has no name of its own', '!n ? strings.threadMain || \'Main chat\' : ', '', { P3: ['names'] }),
  page('4-new', JS, '"New thread" for every contact', 'if (kind === \'2\') list', 'list', { P3: ['appended', 'counts', 'kept', 'noNew', 'shorter'], P6: ['bad', 'replaced'] }),
  page('4-escape-html', JS, 'a name goes into the page as markup', 'el(\'span\', \'c-agent-th__name\', label(t.n, t.name, t.own))', '(() => { const x = el(\'span\', \'c-agent-th__name\'); x.innerHTML = label(t.n, t.name, t.own); return x; })()', { P3: ['names', 'text'] }),
  page('5-more', JS, 'no way to the older threads', 'if (older)', 'if (false)', { P3: ['appended', 'counts', 'focusNew', 'goesOn', 'kept', 'more', 'noNew'] }),
  page('9-switch', JS, 'the reply of the old thread stays', 'if (shown !== was) onSwitch();', '', { P5: ['replyGone', 'saidGone', 'selectGone'] }),
  page('9-follows', JS, 'the open list stays old', 'else if (list) send(\'ixian:threads:list:0\');   // the open list follows', '', { P6: ['asks'] }),
  page('9-toast', CHAT, 'every row of the user elsewhere is said to be in the main chat', 'if (n === \'0\') showToast', 'showToast', { P7: ['other'] }),
  page('9-delete', MENU, 'the question before "Delete chat" does not name the threads', 'if (chat.threads) {', 'if (false) {', { P9: ['list'] }),
  page('9-history', INFO, 'the question on the info page does not name the threads', '(hasThreads() ?', '(false ?', { P9: ['info', 'page'] }),
  page('switch-off', CHAT, 'the title of a chat without threads opens the list', 'threads.on ? () => { if (channelDropdown)', '!botChannels ? () => { if (channelDropdown)', { P1: ['tap'] }),
  csh('1-hidden', SEEN, 'a hidden page counts a message of another thread as its own', 'if (!shows(channel) || seenGate.isSeen', 'if (seenGate.isSeen', ['c1_a_page_that_is_still_hidden_counts_a_message_one_time_and_marks_only_what_it_shows']),
  csh('1-held', SEEN, 'a step that waited marks a thread that the user did not see', '() => { if (shows(channel)) updateMessageReadStatus', '() => { updateMessageReadStatus', ['c1_a_page_that_is_still_hidden_counts_a_message_one_time_and_marks_only_what_it_shows']),
  csh('3-stale', RU, 'a notification of a message that was read opens its thread', 'notice is int n && unreadOf(n, total) > 0 ? n', 'notice is int n ? n', ['c3_a_tap_on_a_notification_opens_the_thread_of_that_message']),
  csh('3-loading', PT, 'a tap while the page loads starts a second load beside the first', '                if (!firstLoadDone)', '                if (!firstLoadDone && n < 0)', ['c3_a_tap_on_a_notification_opens_the_thread_of_that_message']),
  csh('4-file', TH, 'the file stays after the delete', 'File.Delete(file);', ';', ['c4_the_list_goes_with_the_messages_and_never_comes_back_for_a_contact_that_is_gone']),
  csh('4-left', TH, 'a file whose messages are gone is the list', 'Directory.Exists(folderOf(address)) && File.Exists(fileOf(address))', 'File.Exists(fileOf(address))', ['c3_the_page_opens_on_the_thread_that_was_open_last_not_on_the_last_message']),
  csh('5-back', RU, 'a thread that comes back leaves its count behind', 'row(n) ?? back(n, waits)', 'row(n) ?? add(n)', ['c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached']),
  csh('6-none', LM, 'a chat with no message left loses its row', 'if (i < 0) return deleted != null &&', 'if (i < 0) f.metaData.setLastMessage(null, 0); if (i < 0) return deleted != null &&', ['c6_after_a_delete_the_last_message_is_the_newest_of_all_threads']),
  csh('last-own-clock', LR, 'a clock of this device that was ahead holds the row', 'received > now + Slack && sent > now + Slack ? Unknown : ', '', ['LastMessageTests.a_clock_of_this_device_that_was_ahead_does_not_hold_the_row']),
  page('4-twice', JS, 'a thread that is listed again stands there two times', 'if (old) old.remove();', '', { P3: ['goesOn', 'kept', 'shorter'] }),
  page('4-focus', CHAT, 'the focus is lost when the title was made anew under the panel', 'title()) title().focus({ preventScroll: true });', 'title()) title();', { P4: ['newTitle'] }),
  page('9-kept', JS, 'a new message drops the older rows', '(more !== \'1\' || loaded <= rows.length)', 'true', { P3: ['goesOn', 'kept'] }),
  page('9-region', CHAT, 'a sentence of the old thread stays for the screen reader', '{ refocus: false }); newStream(); },', '{ refocus: false }); },', { P5: ['saidGone'] }),
  page('9-select', CHAT, 'the selection of the old thread stays', 'onSwitch() { exitChatSelect(); ', 'onSwitch() { ', { P5: ['selectGone'] }),
  page('9-info', CD, 'the info page does not ask C#', ', hasThreads: () => state.threads,', ',', { P9: ['page'] }),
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
    const pass = got === planned(b.red) && Object.keys(b.red).length > 0;   // a break that nothing sees is no pass
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
