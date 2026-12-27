/* The agent chat, C# — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-ag1/breaks-a.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control
 * runs first on the unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file
 * is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-ag1/a-cs; the red rows and their failing keys must be exactly `red`.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/AgentChatRules.cs', AG = 'Spixi/Utils/SAgentChat.cs', PR = 'Spixi/Meta/SChatPrefs.Agent.cs', PT = 'Spixi/Utils/SpixiProtocols.cs';
const SF = 'Spixi/Utils/SpixiFlags.cs', SR = 'Spixi/Utils/SwitchRowRules.cs', CB = 'Spixi/Utils/ChatsListRules.cs', CON = 'Spixi/Utils/SContacts.cs';
const CHAT = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', INFO = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs', HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', SET = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const T = (...m) => m.map((x) => 'AgentChatTests.' + x);
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const VERB = 'else if (SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { } ';

const BREAKS = [
  /* who can be one, the claim */
  csh('x1', RU, 'a bot can be one', 'AddAgainRules.TypeNormal && !bot && approved', 'AddAgainRules.TypeNormal && approved', T('the_claim_is_the_contacts_word_and_this_app_makes_none', 'who_can_be_one')),
  csh('x2', RU, 'any approved type can be one', 'type == AddAgainRules.TypeNormal && !bot', '!bot', T('the_claim_is_the_contacts_word_and_this_app_makes_none', 'the_verb_is_refused_with_one_word', 'who_can_be_one')),
  csh('x3', RU, 'the approved state is not asked', '&& approved && state == AddAgainRules.StateApproved', '&& approved', T('who_can_be_one')),
  csh('x4', PT, 'the claim is another id', 'AgentId = "spixi.agent.1"', 'AgentId = "spixi.agent.2"', T('the_claim_is_the_contacts_word_and_this_app_makes_none', 'the_question_comes_one_time', 'the_values_are_stored_only_when_true_and_leave_with_the_contact')),
  /* the question, the info row, the switch, the latch */
  csh('x5', RU, 'an answered question comes again', '!asked && claims() ? Ask', 'claims() ? Ask', T('the_question_comes_one_time')),
  csh('x6', RU, 'the state ignores the switch and the contact', '!eligible ? None : shown', 'shown', T('the_claim_is_the_contacts_word_and_this_app_makes_none', 'the_info_row_and_the_off_switch', 'the_question_comes_one_time')),
  csh('x7', RU, 'the info row stays for a contact that cannot be one', '!eligible ? "" : shown', 'shown', T('the_info_row_and_the_off_switch')),
  csh('x8', RU, 'the latch keeps its first value', 'bool differs = last != now; last = now;', 'bool differs = last != now;', T('a_push_goes_out_once_per_change', 'the_fourth_argument_only_for_an_agent_chat_with_its_field'))   /* the test of the fourth argument asks the latch too */,
  /* the stored values */
  csh('x9', PR, 'a removed contact keeps "asked"', '{ storeAgent(KEY_AGENT_ASKED_PREFIX, address, false); storeAgent(KEY_AGENT_PREFIX, address, false); }', '{ storeAgent(KEY_AGENT_PREFIX, address, false); }', T('the_values_are_stored_only_when_true_and_leave_with_the_contact')),
  csh('x10', PR, 'an answer does not store "asked"', 'storeAgent(KEY_AGENT_ASKED_PREFIX, address, true); storeAgent(KEY_AGENT_PREFIX, address, agentChat);', 'storeAgent(KEY_AGENT_PREFIX, address, agentChat);', T('the_info_row_and_the_off_switch', 'the_question_comes_one_time', 'the_values_are_stored_only_when_true_and_leave_with_the_contact')),
  csh('x11', PR, 'a false value is stored too', 'else Preferences.Default.Remove(prefix + address);', 'else Preferences.Default.Set(prefix + address, false);', T('the_values_are_stored_only_when_true_and_leave_with_the_contact')),
  /* the verb */
  csh('x12', RU, 'the verb takes any case', 'url == VerbPrefix + "on" ? true', 'string.Equals(url, VerbPrefix + "on", StringComparison.OrdinalIgnoreCase) ? true', T('the_verb_is_exact')),
  csh('x13', RU, 'the verb takes a longer tail', 'url == VerbPrefix + "on" ? true', '(url ?? "").StartsWith(VerbPrefix + "on", StringComparison.Ordinal) ? true', T('the_verb_is_exact')),
  csh('x14', RU, 'the switch OFF does not refuse', '!on ? "switch" : answer == null', 'answer == null', T('the_verb_is_refused_with_one_word')),
  csh('x15', RU, 'a group is not refused', '!can ? "contact" : answer == true', 'answer == true', T('the_verb_is_refused_with_one_word')),
  csh('x28', RU, 'on is accepted without a claim', ' : answer == true && !claims() ? NoClaim : ""', ' : ""', T('the_verb_is_refused_with_one_word')),
  csh('x29', RU, 'off needs a claim too', 'answer == true && !claims() ? NoClaim', '!claims() ? NoClaim', T('the_verb_is_refused_with_one_word')),
  csh('x30', RU, 'the row for every contact', 'shown ? "1" : claims() ? "0" : ""', 'shown ? "1" : "0"', T('the_info_row_and_the_off_switch')),
  csh('x31', RU, 'an agent chat loses the row with its claim', '!eligible ? "" : shown ? "1" : claims() ? "0" : ""', '!eligible || !claims() ? "" : shown ? "1" : "0"', T('the_info_row_and_the_off_switch')),
  /* offline is known */
  csh('x32', RU, 'the time of the sighting is not the one of the green dot', 'SeenOlderThanSec = PresenceDisplay.OnlineWindowSec', 'SeenOlderThanSec = 300', T('offline_is_known_only_when_every_condition_holds')),
  csh('x16', RU, 'the connection border', 'connectedSec >= ConnectedMinSec', 'connectedSec > ConnectedMinSec', T('offline_is_known_only_when_every_condition_holds')),
  csh('x17', RU, 'the sighting border', 'now - seen > SeenOlderThanSec', 'now - seen >= SeenOlderThanSec', T('offline_is_known_only_when_every_condition_holds')),
  csh('x18', RU, 'a hidden presence is not asked', '&& !presenceHidden && !shownOnline', '&& !shownOnline', T('offline_is_known_only_when_every_condition_holds')),
  csh('x19', RU, 'the shown state is not asked', '&& !presenceHidden && !shownOnline', '&& !presenceHidden', T('offline_is_known_only_when_every_condition_holds')),
  csh('x20', RU, 'never seen counts as offline', '&& seen > 0 && now', '&& now', T('offline_is_known_only_when_every_condition_holds')),
  /* the connection span */
  csh('x21', RU, 'a gap does not restart the count', 'since < 0 || gap > LookGapMs ? mono', 'since < 0 ? mono', T('the_connection_counts_only_while_somebody_looks')),
  csh('x22', RU, 'the wall clock is not looked at (a sleep counts as connected)', 'Math.Max(Math.Abs(mono - lastMono), Math.Abs(wall - lastWall))', 'Math.Abs(mono - lastMono)', T('the_connection_counts_only_while_somebody_looks')),
  csh('x23', RU, 'the network is asked at every look', 'if (gap >= LookEveryMs) ', '', T('the_connection_counts_only_while_somebody_looks')),
  /* the chats row */
  csh('x24', RU, 'the word of an online agent changes', '"agent-offline" : "agent"', '"agent-offline" : "agents"', T('the_row_word_and_the_batch')),
  csh('x25', CB, 'the batch gives the arguments to the first row', 'items[^1] = new(items[^1].Key, [.. items[^1].Value, .. more])', 'items[0] = new(items[0].Key, [.. items[0].Value, .. more])', T('the_row_word_and_the_batch')),
  /* the switch */
  csh('x26', SR, 'the Developer row names another key', '("agentlook", AgentLookFlags.OnKey)', '("agentlook", PushRowFlags.OnKey)', [...T('the_switch_and_its_row'), 'SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.every_name_maps_to_its_key', 'SwitchRowTests.positions_argument', 'SwitchRowTests.store_only_in_dev_mode_with_a_good_tail', 'SwitchRowTests.table_order_and_keys']),
  csh('x27', SF, 'the [FLAGS] line has another name', '"[FLAGS] agentlook on="', '"[FLAGS] agent on="', T('the_switch_and_its_row')),

  /* the glue (source text) */
  pin('s1', CHAT, 'a declined request in the chat keeps the answer', 'SChatPrefs.forgetAgent(friend.walletAddress.ToString()); ', '', { a1: ['decline'] }),
  pin('s2', HOME, 'a declined request in the list keeps the answer', 'SChatPrefs.forgetAgent(friend.walletAddress.ToString()); ', '', { a1: ['declineHome'] }),
  pin('s3', CON, 'a left group keeps the answer', 'SChatPrefs.forgetAgent(group.walletAddress?.ToString()); ', '', { a1: ['group'] }),
  pin('s4', CON, 'a removed contact keeps the answer', 'SChatPrefs.forgetAgent(friend.walletAddress?.ToString()); ', '', { a1: ['contact'] }),
  pin('s5', SET, 'the wipe clears one key', 'Preferences.Default.Clear();', 'Preferences.Default.Remove("language");', { a1: ['wipe'] }),
  pin('s6', CHAT, 'the chat page does not take the verb', VERB, '', { a2: ['chat'] }),
  pin('s7', INFO, 'the chat info page does not take the verb', VERB, '', { a2: ['info'] }),
  pin('s8', INFO, 'an earlier prefix swallows the verb', '"ixian:cdoverlay:"', '"ixian:a"', { a2: ['noPrefix'] }),
  pin('s33', AG, 'the verb does not ask for the claim', 'canBe(f), answer, () => claims(f))', 'canBe(f), answer, () => true)', { a2: ['refusal'] }),
  pin('s35', AG, 'a refused tap leaves the page on', 'sent = "?"; push(page, f, ref sent); }', '}', { a2: ['refusal'] }),
  pin('s34', AG, 'the info row does not ask for the claim', 'infoRow(eligible(f), shown(f), () => claims(f))', 'infoRow(eligible(f), shown(f), () => true)', { a2: ['row'] }),
  pin('s9', AG, 'the answer is stored before the refusal', 'if (refused.Length > 0) { Logging', 'SChatPrefs.setAgentAnswer(f.walletAddress.ToString(), answer == true); if (refused.Length > 0) { Logging', { a2: ['refusal'] }),
  pin('s10', AG, 'the row is not refreshed after the verb', 'push(page, f, ref sent);\n        UIHelpers.pushChatRowLive(f);', 'push(page, f, ref sent);', { a2: ['order'] }),
  pin('s11', CHAT, 'the chat page does not push', '            SAgentChat.push(this, friend, ref agentPushed);\n', '\n', { a3: ['site'] }),
  pin('s12', CHAT, 'the latch of the chat page outlives its document', 'setNickname = ""; agentPushed = AgentChatRules.ChatUnsent;\n', 'setNickname = "";\n', { a3: ['reset'] }),
  pin('s13', INFO, 'the chat info page does not push', ' SAgentChat.push(this, friend, ref agentPushed);', '', { a4: ['site'] }),
  pin('s14', INFO, 'the latch of the info page outlives its document', 'shellOverlayOpen = false; agentPushed = AgentChatRules.InfoUnsent;', 'shellOverlayOpen = false;', { a4: ['reset'] }),
  pin('s15', HOME, 'the lone push does not note its word', 'SAgentChat.noteRow(friend, fmh.walletAddress); ', '', { a5: ['lone'] }),
  pin('s16', HOME, 'the full flush sends no word', ' SAgentChat.extendRow(chatsBatch, helper_msg.walletAddress);', '', { a5: ['flush'] }),
  pin('s17', HOME, 'the full flush does not note its words', ' SAgentChat.noteRow(friend, helper_msg.walletAddress);', '', { a5: ['flushNote'] }),
  pin('s18', HOME, 'no tick', 'SAgentChat.tickRows(); ', '', { a5: ['tick'] }),
  pin('s19', AG, 'the state ignores the switch', '=> AgentLookFlags.On && canBe(f);', '=> canBe(f);', { a6: ['eligible'] }),
  pin('s20', AG, 'the tick ignores the switch', 'if (!AgentLookFlags.On || Environment', 'if (Environment', { a6: ['eligible', 'tick'] }),
  pin('s21', AG, 'a removed contact\'s row is pushed again', 'if (f != null) UIHelpers', 'UIHelpers', { a6: ['gone'] }),
  pin('s22', SF, 'the switch is not read at the start', '            AgentLookFlags.read();\n', '', { a6: ['init'] }),
  pin('s23', PT, 'this app says that it is an agent', 'Encoding.UTF8.GetBytes(VoiceId) };', 'Encoding.UTF8.GetBytes(VoiceId), Encoding.UTF8.GetBytes(AgentId) };', { a7: ['id'] }),
  pin('s24', AG, 'a connection that is not ready counts', 'getConnectedClients(true)', 'getConnectedClients()', { a7: ['bar'] }),
  pin('s26', CHAT, 'a second copy forgets the answer in another method', '        public void reloadScreen()\n        {\n', '        public void reloadScreen()\n        {\n            SChatPrefs.forgetAgent(friend.walletAddress.ToString()); \n', { a8: ['noCopy'] }),
  pin('s25', AG, 'the hidden presence is not read', 'PresenceDisplay.presenceHidden(f)', 'false', { a7: ['offline'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'ag1a-break-'));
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
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-ag1/a-cs']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ ag1 (a\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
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
