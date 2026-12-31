/* The deliberate breaks of the pins of this folder, of ScanfixTests and of nothing else: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-scanfix/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (each `find` stands exactly once), the bundle and the pages built, the run, the file put back. PASS = the red rows are exactly the planned ones. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const AV = 'src/components/avatar.js', C = 'src/components/', CHAT = 'src/shells/chat.html', HOME = 'src/shells/home.html', RULE = 'Spixi/Utils/MemberNameRule.cs';
const b = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red }), n = b('a-names'), s = b('b-small'), c = b('c-cs'), r = b('csh');
const A = 'sf_a_name_stays_an_address_is_no_name', SIGNS = 'sf_a_text_with_signs', NOTICE = 'sf_a_notice_names_the_contact_by_his_own_address', ASK = 'sf_a_question_and_the_line_of_a_group', READ = 'sf_a_picked_file_is_read_whole';
const BREAKS = [
  n('no-shape', AV, "seen === address || shaped ? '' : n;", "seen === address ? '' : n;", 'N1', 'N2', 'N4', 'N5'),
  n('no-mark-in-front', AV, '(isAddressShaped(word) || isPseudoAddressNick(word))', 'isAddressShaped(word)', 'N1'),
  n('a-mail-address-is-a-name', AV, '(word === seen || ', '(true || ', 'N1'),
  n('one-number-is-enough', AV, '/\\d\\D+\\d/.test(word)', '/\\d/.test(word)', 'N1'),
  n('no-small-letter', AV, '/[a-z]/.test(word) && ', '', 'N1'),
  n('no-capital-letter', AV, ' && /[A-Z]/.test(word)', '', 'N1'),
  n('unseen-characters', AV, "seen.replace(SIGNS_RE, '').trim();", 'seen;', 'N1', 'N5'),
  n('nothing-to-see', AV, "const seen = n.replace(UNSEEN_RE, '').trim(),", 'const seen = n.trim(),', 'N1', 'N5'),
  n('words-after-a-request', C + 'wallet-receive.js', ".join(contactDisplayName(targets[0]))", '.join(targets[0].name || targets[0].address)', 'N4'),
  n('a-payment-without-its-address', HOME, 'const cpIsAddr = !sure && !realNick(cp) && /^[A-Za-z0-9]+$/.test(cp);', 'const cpIsAddr = !sure && !!cp && !realNick(cp);', 'N2', 'N5'),
  n('a-nickname-of-two', HOME, 'return r.name || !r.nick ? { name: r.name, address: r.address } : who;', 'return { name: r.name, address: r.address };', 'N5'),
  n('the-own-address', AV, 'return !seen || seen === address || ', 'return !seen || ', 'N1'),
  n('a-shorter-floor', AV, 'export const ADDRESS_MIN_CHARS = 40;', 'export const ADDRESS_MIN_CHARS = 30;', 'N1'),
  n('contacts', C + 'contacts-shell.js', 'function hasNick(c) { return !!realNick(c.name, c.address); }', 'function hasNick(c) { return !!c.name; }', 'N2', 'N4'),
  n('contact-row', C + 'contact-row.js', 'function rowHasNick(c) { return !!realNick(c.name, c.address); }', 'function rowHasNick(c) { return !!c.name && c.name !== c.address; }', 'N2', 'N4', 'N6'),
  n('review', C + 'wallet-send.js', "wn.textContent = realNick(r.name, r.address) || strings.address || 'Address';", "wn.textContent = r.name || strings.address || 'Address';", 'N2'),
  n('picked', C + 'wallet-send.js', 'const nick = realNick(recipient.name, recipient.address);', 'const nick = recipient.name;', 'N2'),
  n('member-sheet', C + 'member-sheet.js', 'nameText.textContent = realNick(member.name, member.address)', 'nameText.textContent = member.name', 'N2'),
  n('search-of-send', C + 'wallet-send.js', '|| nameOf(c).toLocaleLowerCase().includes(needle)', "|| (c.name || '').toLocaleLowerCase().includes(needle)", 'N4'),
  n('payment-sheet', C + 'wallet-shell.js', 'who.textContent = nick || truncateAddressMiddle(tx.address);', 'who.textContent = tx.name;', 'N2'),
  n('contact-info', C + 'chat-info.js', "const given = kind === 'group' ? name : realNick(name, address);", 'const given = name;', 'N2'),
  n('chat-title', CHAT, 'const name = realNick(nick, identity.address);', "const name = nick || '';", 'N2'),
  n('sender-in-a-group', CHAT, '!!realNick(rec.senderNick, rec.senderAddress);', '!!rec.senderNick;', 'N2'),
  n('room-row', HOME, "const who = realNick(sender).trim();", "const who = String(sender || '').trim();", 'N2'),
  n('connected-line', HOME, 'realNick(name, address) || truncateAddressMiddle(address), excerptKind);', 'realNick(name, address), excerptKind);', 'N2'),
  n('wallet-row', HOME, "const who = { unknown: true, label: walletStrings.address || 'Address' };", 'const who = { unknown: true };', 'N2', 'N5'),
  n('a-stranger-is-hidden', HOME, 'if (txTextUnsure(r)) return who', 'if (r.address) return who', 'N5'),
  n('call-page', 'src/shells/call.html', 'name: realNick(name, address), avatar', 'name, avatar', 'N2'),
  n('call-text', C + 'callbar.js', "name || truncateAddressMiddle(address || '') || text;", "name || text || truncateAddressMiddle(address || '');", 'N2'),
  n('contact-page', 'src/shells/contact_details.html', 'state.name = realNick(nick, state.address);', "state.name = nick || '';", 'N2'),
  n('names-are-lost', AV, "seen === address || shaped ? '' : n;", "seen === address || shaped || / /.test(seen) ? '' : n;", 'N1', 'N3'),
  s('largest-22', C + 'settings-screens.js', '{ min: 12, max: 24, base: 16 }', '{ min: 12, max: 22, base: 16 }', 'T1', 'T2'),
  s('head-22', CHAT, 'Math.min(1.5,Math.max(0.75,t))', 'Math.min(1.375,Math.max(0.75,t))', 'T1'),
  s('fingers-without-end', CHAT, 'const c = clampTextScale(v);', 'const c = v;', 'T2'),
  s('muted-left-out', HOME, 'unread: chats.filter(isUnreadChat).length,', 'unread: chats.filter((c) => !c.muted && isUnreadChat(c)).length,', 'U1'),
  s('mention-left-out', C + 'chats-shell.js', 'return (chat.unread || 0) > 0 || !!chat.mention; }', 'return (chat.unread || 0) > 0; }', 'U1'),
  s('groups-all', HOME, "chats.filter((c) => c.type === 'group' && isUnreadChat(c)).length", "chats.filter((c) => c.type === 'group').length", 'U1'),
  s('one-read', 'Spixi/Pages/Launch/LaunchPage.xaml.cs', '_data = AuditRules.readAll(fileData.stream);', '_data = new byte[fileData.stream.Length]; fileData.stream.Read(_data, 0, _data.Length);', 'R1'),
  c('question', 'Spixi/Utils/SConfirm.cs', 'MemberNameRule.shown(name)', 'name', 'C1'),
  c('payment-question', 'Spixi/Utils/SPayments.cs', 'displayName(MemberNameRule.shown(f.nickname))', 'displayName(f.nickname)', 'C1'),
  c('mini-app-payment', 'Spixi/Pages/MiniApps/MiniAppPage.xaml.cs', 'MemberNameRule.shown(friend?.nickname)', '(friend?.nickname ?? "")', 'C1'),
  c('downloads', 'Spixi/Utils/DownloadsIndex.cs', 'nick == "" || MemberNameRule.shown(nick) != "" ? nick : ', 'nick != "" ? nick : ', 'C1'),
  r('cs-signs', RULE, '.Where(r => Rune.IsLetterOrDigit(r) || Rune.IsNumber(r) || isPlainBlank(r))).Trim();', ').Trim();', A, SIGNS, NOTICE, ASK),
  r('cs-a-mail-address', RULE, '(word == seen || ', '(true || ', A, SIGNS),
  r('cs-one-number-is-enough', RULE, 'Regex.IsMatch(word, "[0-9][^0-9]+[0-9]")', 'word.Any(char.IsAsciiDigit)', SIGNS),
  r('cs-no-small-letter', RULE, ' && word.Any(char.IsAsciiLetterLower)', '', SIGNS),
  r('cs-no-capital-letter', RULE, ' && word.Any(char.IsAsciiLetterUpper)', '', SIGNS),
  r('cs-another-limit', RULE, 'Shortest = 40;', 'Shortest = 45;', SIGNS, 'mn_the_lengths'),
  r('cs-nothing-to-see', RULE, 'if (seen == "") return "";', '', A),
  r('cs-a-narrow-blank-is-nothing', RULE, 'isUnseen(Rune r) => ', 'isUnseen(Rune r) => Rune.IsWhiteSpace(r) && !isPlainBlank(r) || ', SIGNS),
  r('cs-fillers', RULE, ' or 0x3164', '', A, NOTICE, ASK),
  r('cs-notice', 'Spixi/Meta/SNotificationPrefs.cs', 'if (name == address || MemberNameRule.shown(name) == "")', 'if (name == address)', NOTICE),
  r('cs-notice-other-address', 'Spixi/Meta/SNotificationPrefs.cs', 'return truncateMiddle(address);', 'return truncateMiddle(name);', NOTICE),
  r('cs-add-again', 'Spixi/Utils/AddAgainRules.cs', 'MemberNameRule.shown(nick).Trim()', '(nick ?? "").Trim()', ASK),
  r('cs-group-line', 'Spixi/Utils/GroupAvatarRule.cs', 'MemberNameRule.shown(ownerName).Trim()', '(ownerName ?? "").Trim()', ASK),
  r('cs-one-read', 'Spixi/Utils/AuditRules.cs', 'src.CopyTo(all);', 'byte[] b = new byte[src.CanSeek ? src.Length : 81920]; all.Write(b, 0, src.Read(b, 0, b.Length));', READ),
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'scanfix-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const node = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return { out: String(r.stdout || '') + String(r.stderr || ''), code: r.status }; };
const pinRun = (mod) => { const { out } = node('scripts/run-pins.mjs', '--root', copy, mod); if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-600)); return out; };
const pins = (mod) => () => [...pinRun('pins-scanfix/' + mod).matchAll(/^ {2}✗ scanfix \((\w+)\)/gmu)].map((x) => x[1]);
const RUN = {
  'a-names': pins('a-names'), 'b-small': pins('b-small'), 'c-cs': pins('c-cs'),
  csh: () => { const { out } = node('scripts/run-csh.mjs'); if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-600)); return [...out.matchAll(/^ {2}✗ (?:\w+\.)?(\w+)/gmu)].map((x) => x[1]); },
};
const build = (file) => { if (!file.startsWith('src/')) return; for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.code !== 0) throw new Error(s + ': ' + r.out.slice(-300)); } };
const J = (x) => JSON.stringify([...x].sort());
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b.pin))) { const red = RUN[pin](); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + J(red)); }
for (const b of list) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8'); let line;
  try { let now = text; for (const [find, to] of [[b.find, b.to], ...(b.and ? [b.and] : [])]) { const n = now.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times'); now = now.split(find).join(to); } writeFileSync(file, now); build(b.file); const red = RUN[b.pin](), pass = J(red) === J(b.red); if (pass) good++; line = (pass ? 'red as planned ' : 'MISMATCH, planned ' + J(b.red) + ', red ') + J(red); } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);
