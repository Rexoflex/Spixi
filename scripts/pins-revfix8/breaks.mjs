/* The deliberate breaks of a-texts and b-pages. BY HAND, not a pin, not in the smoke:  node scripts/pins-revfix8/breaks.mjs [<break id> …]
 * The runner is the one of pins-pages1/breaks.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find`, a text or a pattern, stands exactly once), the languages, the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (f) => 'src/components/' + f + '.js', CHAT = 'src/shells/chat.html', HOME = 'src/shells/home.html', D = (c) => 'src/strings/draft/' + c + '.json', N = (c) => 'Spixi/Resources/Raw/lang/' + c + '.txt', CS = (f) => 'Spixi/' + f + '.cs';
const b = (id, pin, file, find, to, ...red) => ({ id, pin, file, find, to, red });
const BREAKS = [
  /* the texts */
  b('old-text-is-back', 'a-texts', D('de-de'), '"Töne und Klingelton"', '"Töne und Vorschauen"', 'u1'),
  b('old-native-text-is-back', 'a-texts', N('it-it'), 'Non riceverai più messaggi da questo gruppo. La tua copia della chat viene rimossa da questo dispositivo.', 'Non riceverai più messaggi da questo gruppo.', 'u1'),
  b('title-in-english', 'a-texts', D('sr-sp'), '"publicRoomTitle": "Javna soba"', '"publicRoomTitle": "Public room"', 'u2'),
  b('count-is-lost', 'a-texts', N('ja-jp'), '退出します（{0}）。', '退出します。', 'u2'),
  b('native-text-is-missing', 'a-texts', N('ru-ru'), 'group-limit-title = Слишком много участников\n', '', 'u2'),
  b('way-that-is-not-there', 'a-texts', D('sl-si'), 'spremenite v Račun › Zasebnost', 'spremenite v Profil › Zasebnost', 'u3'),
  b('title-takes-the-button', 'a-texts', 'scripts/build-locales.mjs', "  'clearDownloadsTitle', 'deleteHistoryTitle', 'leaveGroupTitle',\n", '', 'u1', 'u4'),
  b('one-message-is-many', 'a-texts', 'scripts/build-locales.mjs', "  'status-sent',\n", '', 'u1', 'u4'),
  b('english-in-lithuanian', 'a-texts', D('lt-lt'), /"keepInvite": "[^"]*"/, '"keepInvite": "Keep it"', 'u1', 'u4'),
  b('serbian-says-du', 'a-texts', D('sr-sp'), '"Dodirnite da učitate"', '"Dodirni da učitaš "', 'u4'),
  b('decline-is-ignore', 'a-texts', N('fr-fr'), 'chat-ignore = Refuser', 'chat-ignore = ignorer', 'u5'),
  b('tip-says-ignore', 'a-texts', D('pt-br'), 'aceitar ou recusar.', 'aceitar ou só ignorar.', 'u5'),
  b('unpin-is-unlock', 'a-texts', D('it-it'), '"Rimuovi dalle fissate"', '"Sblocca"', 'u1', 'u5'),
  b('latin-letter', 'a-texts', N('ru-ru'), 'chat-call-missed = Пропущенный', 'chat-call-missed = Пропущеyный', 'u1', 'u5'),
  b('claim-in-english', 'a-texts', 'src/strings/en-us.json', 'Runs inside Spixi. It can', 'Runs inside Spixi, with no servers. It can', 'u6'),
  /* C# */
  b('room-has-an-owner', 'a-texts', CS('Utils/SContacts'), 'if (group == null || group.type != FriendType.Group)', 'if (group == null)', 'u7'),
  b('row-without-the-owner', 'a-texts', CS('Pages/Home/HomePage.xaml'), 'fmh.unreadCount.ToString(), SContacts.rowKind(friend)', 'fmh.unreadCount.ToString(), friend.bot ? "bot" : ""', 'u7'),
  b('chat-dialog-without-the-owner', 'a-texts', CS('Pages/Chat/SingleChatPage.xaml'), ', owner: SContacts.amOwner(friend));', ');', 'u7'),
  b('info-dialog-without-the-owner', 'a-texts', CS('Pages/Contacts/ContactDetails.xaml'), 'alsoLeaveGroups, SContacts.amOwner(friend));', 'alsoLeaveGroups);', 'u7'),
  b('member-reads-the-owners-text', 'a-texts', CS('Utils/SafetyRules'), 'L(owner ? "safety-confirm-leave-owner-text" : "safety-confirm-leave-text")', 'L("safety-confirm-leave-owner-text")', 'u7'),
  b('another-english-beside-the-key', 'a-texts', CS('Pages/Launch/LaunchPage.xaml'), '?? "Restore on this device?"', '?? "Replace the contacts?"', 'u8'),
  /* the pages */
  b('owner-reads-the-members-text', 'b-pages', J('chat-info'), "bodyText: amOwner && kind === 'group'\n", "bodyText: false && kind === 'group'\n", 'p1'),
  b('bot-room-has-an-owner', 'b-pages', J('chat-info'), "bodyText: amOwner && kind === 'group'\n", 'bodyText: amOwner\n', 'p1'),
  b('row-forgets-the-owner', 'b-pages', HOME, '        amOwner,\n', '', 'p2'),
  b('own-group-is-no-group', 'b-pages', HOME, "      if (amOwner) kind = 'group';\n", '', 'p2'),
  b('note-for-the-owner-is-lost', 'b-pages', J('chats-row-menu'), 'note.textContent = chat.amOwner\n', 'note.textContent = false\n', 'p2'),
  b('sheet-for-the-owner-is-lost', 'b-pages', J('chats-row-menu'), '    ? (chat.amOwner\n', '    ? (false\n', 'p2'),
  b('ticked-groups-say-nothing', 'b-pages', J('chats-row-menu'), 'Then the contact is removed. A group that you own is removed for all its members.', 'Then the contact is removed.', 'p2'),
  b('public-room-says-encrypted', 'b-pages', CHAT, '    if (publicRoom()) return createSystemNotice({', '    if (false) return createSystemNotice({', 'p3'),
  b('notice-stays-when-the-type-comes', 'b-pages', CHAT, '      if (noticeKind() !== noticeShown) renderLog();', '', 'p3'),
  b('caps-are-not-asked', 'b-pages', CHAT, "mode.isBot : bridge.cap('reply') && !bridge.cap('edit');", 'mode.isBot : false;', 'p3'),
  b('every-early-chat-is-public', 'b-pages', CHAT, "mode.isBot : bridge.cap('reply') && !bridge.cap('edit');", "mode.isBot : bridge.cap('reply');", 'p3'),
  b('menu-on-an-accepted-request', 'b-pages', J('chats-shell'), "el.setAttribute('aria-busy', 'true');\n", "el.setAttribute('aria-busy', 'true'); attachChatRowMenu(el, { chat: c, host: opts.host, strings, capabilities: caps });\n", 'p4'),
  b('restore-says-nothing', 'b-pages', J('launch-shell'), 'fields.append(card, pwF.field, err, note, listNote);', 'fields.append(card, pwF.field, err, note);', 'p5'),
  b('good-password-is-refused', 'b-pages', J('launch-shell'), "    err2.setMessage('');\n    inFlight = true;", "    if (p.includes(name + ':')) return;\n    err2.setMessage('');\n    inFlight = true;", 'p5'),
  b('receive-asks-for-an-address', 'b-pages', J('wallet-receive'), "strings.noContactMatchRequest || 'No one in this list matches “{q}”.'", "strings.noContactMatch || 'No contact matches “{q}”. You can paste their address instead.'", 'p6'),
  b('two-messages-read-as-one', 'b-pages', CHAT, "(s.copyMessagesFailed || 'Couldn’t copy the messages.')", "(s.copyMessageFailed || 'Couldn’t copy this message.')", 'p6'),
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'revfix8-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-locales.mjs', 'scripts/build-strings-iife.mjs', 'scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-revfix8/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/revfix8 ([up]\d)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = typeof b.find === 'string' ? was.split(b.find).length - 1 : (was.match(new RegExp(b.find, 'g')) || []).length; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good += 1;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 220));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
