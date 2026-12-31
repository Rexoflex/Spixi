/* avatarheal — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-avatarheal/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control runs first on the unedited copy: 0 red. Per break: one
 * replacement in one file (`find` stands exactly once), the run, the file is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-avatarheal/a-cs; the red rows and their failing keys must be exactly `red`.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/AvatarHealRules.cs', NR = 'Spixi/Utils/MemberNameRule.cs', SM = 'Spixi/Utils/SMemberName.cs', AP = 'Spixi/Meta/SAvatarHeal.cs', SP = 'Spixi/Network/StreamProcessor.Avatar.cs', SR = 'Spixi/Utils/SwitchRowRules.cs';
const LP = 'Spixi/Pages/Launch/LaunchPage.xaml.cs', ND = 'Spixi/Meta/Node.cs', CH = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', HP = 'Spixi/Pages/Home/HomePage.xaml.cs', CD = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs', SF = 'Spixi/Utils/SpixiFlags.cs', DEV = 'src/shells/dev.html';
const h = (...n) => n.map((x) => 'AvatarHealTests.ah_' + x), m = (...n) => n.map((x) => 'MemberNameTests.mn_' + x);
const WHO = 'who_is_asked', PACE = 'one_contact_in_a_pass_and_not_too_soon', NET = 'not_before_the_connection', AGAIN = 'goes_on_after_a_new_start', WIPE = 'a_wipe_in_the_middle_has_the_last_word', EMPTY = 'an_empty_list_does_not_end_the_round',
  OWN = 'no_own_picture', ANSWER = 'the_own_picture_only_after_an_answer', THERE = 'a_picture_that_is_there_is_asked_for_again_only_by_the_round', DAY = 'one_question_a_day', BOTH = 'the_round_and_the_chat_ask_together_one_time', GONE = 'a_contact_who_is_gone', LONG = 'a_round_that_takes_longer_than_a_day_asks_each_contact_one_time', OTHER = 'another_account_begins', TWO = 'two_at_one_time_ask_one_time', SWITCH = 'the_switch_and_its_row', ORD = 'no_restore_no_message';
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const SHOWN = ['a_name_stays_an_address_is_no_name', 'a_notice_names_the_contact_by_his_own_address', 'a_question_and_the_line_of_a_group', 'a_text_with_signs'].map((x) => 'ScanfixTests.sf_' + x);   // the same rule, with its callers
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });

const BREAKS = [
  /* whom, when, how often */
  csh('x1', RU, 'a group is asked', 'c.Normal && ', '', h(WHO)),
  csh('x2', RU, 'a bot is asked', '!c.Bot && ', '', h(WHO)),
  csh('x3', RU, 'a contact that is not approved is asked', 'c.Approved && ', '', h(WHO)),
  csh('x4', RU, 'keys that are not finished', 'KeysFinished = 3', 'KeysFinished = 2', h(WHO)),
  csh('x5', RU, 'the user asks himself', ' && !c.Self', '', h(WHO)),
  csh('x6', RU, 'a contact that leaves is asked', ' && !c.Leaving', '', h(WHO)),
  csh('x7', RU, 'the round starts with no restore', '        string mark = app.load(MarkKey);\n', '        string mark = app.load(MarkKey) is { Length: > 0 } k ? k : Start;\n', h(ORD, PACE, AGAIN, ANSWER, OTHER)),
  csh('x8', RU, 'no time between two contacts', '(served is long last && app.tick() - last < PaceMs) || ', '', h(PACE, ANSWER)),
  csh('x9', RU, 'before the connection', ' || !app.ready()) return;\n', ') return;\n', h(NET)),
  csh('x10', RU, 'an open chat asks with no connection', ' && app.ready()) question(c.Address);', ') question(c.Address);', h(NET)),
  csh('x11', RU, 'the round starts again after a new start', 'moveMark(mark, next);', 'moveMark(mark, mark);', h(WHO, PACE, AGAIN, ANSWER, OWN, BOTH, GONE, NET, WIPE, LONG)),
  csh('x12', RU, 'the round has no end', 'if (mark != Start) moveMark(mark, "");', '', h(PACE, AGAIN, LONG)),
  csh('x13', RU, 'a list that is empty ends the round', 'if (mark != Start) moveMark(mark, "");', 'moveMark(mark, "");', h(EMPTY)),
  csh('x14', RU, 'the mark comes back after a wipe', 'if (app.load(MarkKey) == from) app.save(MarkKey, to);', 'app.save(MarkKey, to);', h(WIPE)),
  csh('x15', RU, 'a message with no own picture', 'if (contacts.Contains(due) && app.hasOwnPicture())', 'if (contacts.Contains(due))', h(OWN)),
  csh('x16', RU, 'the own picture before an answer', '.Where(o => o.number == Due)', '', h(ANSWER, PACE, AGAIN)),
  csh('x17', RU, 'an open chat with a picture asks', ' && !app.hasPicture(c.Address)', '', h(THERE)),
  csh('x18', RU, 'an open chat asks each time', 'free = !rows.Exists(a => a.address == address);', 'free = true;', h(DAY, BOTH, LONG, TWO)),
  csh('x19', RU, 'one time and never again', ' || now - a.number >= AskAgainSeconds', '', h(DAY, LONG)),
  csh('x20', RU, 'a clock that was set back stops the question', 'a.number > now || ', '', h(DAY)),
  csh('x21', RU, 'a question from before the restore counts', '{ MarkKey, AskedKey, OwnKey }', '{ MarkKey, OwnKey }', h(BOTH, AGAIN, OTHER)),
  csh('x22', RU, 'an address stays after the contact', 'new[] { AskedKey, OwnKey }', 'new[] { OwnKey }', h(GONE)),
  csh('x23', RU, 'OFF: the round goes on', '    public void step()\n    {\n        if (!AvatarHealFlags.On) return;\n', '    public void step()\n    {\n', h(SWITCH)),
  csh('x24', RU, 'OFF: an open chat asks', 'if (AvatarHealFlags.On && serves(c)', 'if (serves(c)', h(SWITCH)),
  csh('x25', RU, 'OFF: a restore leaves a mark', 'if (AvatarHealFlags.On) app.save(MarkKey, Start);', 'app.save(MarkKey, Start);', h(SWITCH)),
  csh('x26', RU, 'the order of the list, not of the addresses', '.Min(StringComparer.Ordinal)', '.FirstOrDefault()', h(PACE)),
  csh('x27', RU, 'the own picture goes to him again and again', 'change(OwnKey, rows => rows.RemoveAll(o => o.address == due) > 0);', '', h(ANSWER, PACE, WHO)),
  csh('x29', RU, 'an open chat with no restore sends the own picture', 'app.load(MarkKey) != "" && app.hasOwnPicture()', 'app.hasOwnPicture()', h(ORD)),
  csh('x30', RU, 'a contact who is gone gets the own picture', 'contacts.Contains(due) && ', '', h(ANSWER)),
  csh('x31', RU, 'OFF: an answer counts', 'if (!AvatarHealFlags.On || app.load(OwnKey) == "") return;', 'if (app.load(OwnKey) == "") return;', h(SWITCH)),
  csh('x32', RU, 'an own picture from before the restore waits', '{ MarkKey, AskedKey, OwnKey }', '{ MarkKey, AskedKey }', h(ANSWER, OTHER, SWITCH)),
  csh('x33', RU, 'a round that takes longer than a day asks again', 'if (!round) rows.RemoveAll', 'rows.RemoveAll', h(LONG)),
  csh('x34', RU, 'two at one time both ask', '        lock (gate)\n        {\n            List<(string address, long number)> rows = parse(app.load(key));', '        {\n            List<(string address, long number)> rows = parse(app.load(key));', h(TWO)),
  csh('x35', RU, 'a contact who repeats his picture writes each time', 'if (i < 0 || rows[i].number == Due) return false;', 'if (i < 0) return false;', h(ANSWER)),
  csh('x28', RU, 'the mark of an older account stays', '{ MarkKey, AskedKey, OwnKey }', '{ AskedKey, OwnKey }', h(OTHER, SWITCH)),
  /* the name */
  csh('m1', NR, 'an address is a name', 'return address ? "" : name;', 'return name;', [...m('an_address_is_no_name', 'the_lengths', 'only_in_a_private_group'), ...SHOWN]),
  csh('m2', NR, 'a long word of other signs is an address', ' && word.All(Base58.Contains)', '', [...m('a_name_stays'), SHOWN[0]]),
  csh('m3', NR, 'a short word is an address', 'Shortest = 40', 'Shortest = 20', [...m('a_name_stays', 'the_lengths'), ...SHOWN.slice(0, 2), SHOWN[3]]),
  csh('m4', NR, 'an address of 48 characters is a name', 'Shortest = 40', 'Shortest = 49', [...m('the_lengths'), SHOWN[3]]),
  csh('m5', NR, 'a bot room loses names', 'privateGroup ? shown(name) : name ?? ""', 'shown(name)', m('only_in_a_private_group')),
  /* the places in the app */
  pin('p1', LP, 'a restore leaves no mark', '                SAvatarHeal.restored();\n', '', { h1: ['mark', 'others'] }),
  pin('p2', LP, 'a new account keeps the marks of the older one', '                        SAvatarHeal.clear();\n', '', { h1: ['others'] }),
  pin('p16', AP, 'somebody else asks too', 'Node.streamProcessor.askAvatar(f);', 'Node.streamProcessor.askAvatar(f); Node.streamProcessor.askAvatar(f);', { h2: ['caller'] }),
  pin('p17', AP, 'the own picture goes out by another call', 'CoreStreamProcessor.sendAvatar(f);', 'FriendList.broadcastAvatarChange();', { h2: ['own'] }),
  pin('p18', 'Spixi/Pages/Settings/SettingsPage.xaml.cs', 'the wipe leaves the file', 'SPhotoGroups.clearAll(); SLocalOnlyStore.clearAll(); }', 'SPhotoGroups.clearAll(); }', { h3: ['wipe'] }),
  pin('p19', RU, 'the switch is OFF by itself', 'public static bool On { get; private set; } = true;', 'public static bool On { get; private set; }', { h4: ['on'] }),
  pin('p20', AP, 'the switch is looked at in a second place', 'quiet(heal.step);', 'quiet(() => { if (AvatarHealFlags.On) heal.step(); });', { h4: ['looks'] }),
  pin('n8', CD, 'the native question names the contact', 'nick = SMemberName.of(friend, a);', 'nick = SMemberName.of(friend, a) is { Length: > 0 } own ? own : FriendList.getFriend(a)?.nickname ?? "";', { n1: ['dialogs'] }),
  pin('p3', ND, 'the node makes no pass', ' SAvatarHeal.step();', '', { h1: ['pass'] }),
  pin('p4', CH, 'an open chat does not ask', ' SAvatarHeal.chatOpened(friend);', '', { h1: ['chat'] }),
  pin('p14', 'Spixi/Network/StreamProcessor.cs', 'no answer is seen', ' SAvatarHeal.answered(friend, group_sender_address);', '', { h1: ['answer'] }),
  pin('p15', AP, 'a picture that a room relayed counts as an answer', ' && sender == null', '', { h1: ['answer'] }),
  pin('p5', SP, 'the question names another address', 'requestAvatar(contact, contact.walletAddress)', 'requestAvatar(contact, IXICore.Meta.IxianHandler.primaryWalletAddress)', { h2: ['question'] }),
  pin('p6', AP, 'before the connection', ' && NetworkClientManager.getConnectedClients(true).Length > 0', '', { h2: ['ready'] }),
  pin('p7', AP, 'a request that is not answered counts as a contact', ' && f.state == FriendState.Approved', '', { h2: ['contact'] }),
  pin('p8', AP, 'the marks go into a system backup', 'SLocalOnlyStore.set(key, value)', 'Microsoft.Maui.Storage.Preferences.Default.Set(key, value)', { h3: ['store'] }),
  pin('p9', AP, 'a log line with the text of the exception', 'e.GetType().Name', 'e.Message', { h3: ['log'] }),
  pin('p10', SF, 'the switch is not read', '            AvatarHealFlags.read();\n', '', { h4: ['read'] }),
  pin('p11', DEV, 'the label does not name the key', 'flagAvatarHeal (next start)', 'next start', { h4: ['row'] }),
  pin('p12', SR, 'the row is not in the table', ',\n        ("avatarheal", AvatarHealFlags.OnKey)', '', { h4: ['row'] }),
  pin('p13', 'Spixi/Meta/SPeerLocalStores.cs', 'the row of a removed contact stays', '            if (peer != null) SAvatarHeal.forget(peer);\n', '', { h3: ['gone'] }),
  pin('n1', CH, 'the bubble takes the address', 'var tmp_nick = SMemberName.of(friend, senderAddress);', 'var tmp_nick = friend.users.getUser(senderAddress)?.getNick();', { n1: ['others', 'rule'] }),
  pin('n2', HP, 'the row of the chat list takes the address', 'var rosterNick = SMemberName.of(friend, addr);', 'var rosterNick = friend.users?.getUser(addr)?.getNick();', { n1: ['others', 'rule'] }),
  pin('n3', CD, 'the group info takes the address', 'string nick = SMemberName.of(friend, contact.Value.getNick());', 'string nick = contact.Value.getNick();', { n1: ['inside', 'rule'] }),
  pin('n4', ND, 'the notice takes the address', 'if (SMemberName.of(friend, who) != "")', 'if (friend.users.getUser(who)?.getNick() != "")', { n1: ['others', 'rule', 'tested'] }),
  pin('n4b', HP, 'the name of a contact is not looked at', 'nick = SMemberName.ofContact(reactor_address);', 'nick = FriendList.getFriend(reactor_address)?.nickname ?? "";', { n2: ['contact'] }),
  pin('n5', SM, 'a bot room is looked at', 'room.type == FriendType.Group)', 'true)', { n2: ['room'] }),
  pin('n6', HP, 'an address goes out as a name', '(string?)MemberNameRule.shown(FriendList.getFriend(x.RoutingAddress)?.nickname)', 'FriendList.getFriend(x.RoutingAddress)?.nickname', { n3: ['sent'] }),
  pin('n7', CH, 'the tip target is found with the rule', 'var contactNick = contact.Value?.getNick();', 'var contactNick = SMemberName.of(friend, contact.Key);', { n1: ['others', 'rule', 'tip'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'avatarheal-break-'));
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
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
  },
  pins() {
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-avatarheal/a-cs']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ avatarheal ([hn]\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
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
    const got = JSON.stringify(runners[b.kind]());
    const pass = got === planned(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
