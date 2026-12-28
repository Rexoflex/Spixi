/* revfix14 — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix14/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control first: 0 red. Per break: one replacement in one file (`find` stands
 * exactly once), the run, the file put back.
 *   'csh'  — scripts/run-csh.mjs; the red tests are exactly `red` (RevFix14Tests; a test of another class with its class)
 *   'pins' — pins-revfix14/a-cs · 'page' — the bundle and the shells are built, then pins-revfix14/b-held: the red rows and their failing keys are exactly `red`
 * Exit 0 only when the control and every selected break are as planned. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const NP = 'Spixi/Meta/SNotificationPrefs.cs', RM = 'Spixi/Utils/RestoreMoves.cs', WR = 'Spixi/Utils/WipeRest.cs', ST = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', OA = 'Spixi/Pages/Launch/LaunchPage.OldAccount.cs', EN = 'Spixi/Resources/Raw/lang/en-us.txt';
const CHAT = 'src/shells/chat.html', HOME = 'src/shells/home.html', NEW = 'src/shells/app_new.html', CP = 'src/bridge/contacts-page.js', TH = 'src/components/chat-threads.js';
const make = (kind) => (id, file, why, find, replace, red) => ({ id, kind, file, why, find, replace, red }), csh = make('csh'), pin = make('pins'), page = make('page');
const WIPE = 'delete_account_takes_each_file_beside_the_wallet_file_and_no_other', OVER = 'a_new_account_and_a_restore_put_the_old_account_aside_with_its_copies', HELD = 'a_file_that_is_held_stops_no_other_one_and_only_its_type_is_told', CUT = 'a_replace_that_fails_or_is_cut_off_at_any_step_gives_the_old_copies_back', THERE = 'while_the_wallet_file_is_there_none_of_cores_copies_goes', CRAFT = 'a_backup_that_brings_such_a_file_gets_it_nowhere';
const NOLIST = 'with_no_contact_list_the_stored_mute_of_the_address_decides', LIST = 'with_the_list_loaded_nothing_changes';

const BREAKS = [
  csh('m-shows', NP, 'a muted contact shows when the list was never loaded', 'if (friend == null && !listLoaded && isContactMuted(sender.ToString()))', 'if (false)', [NOLIST]),
  csh('m-all', NP, 'without the list nothing shows', 'if (friend == null && !listLoaded && isContactMuted(sender.ToString()))', 'if (friend == null && !listLoaded)', [NOLIST]),
  csh('m-empty', NP, 'a loaded list with no such contact counts as no list', 'friend == null && !listLoaded && ', 'friend == null && ', [LIST]),
  csh('m-group', NP, 'the mute of a person silences a group although the list is there', 'friend == null && !listLoaded && isContactMuted', 'isContactMuted', [LIST]),
  pin('m-late', NP, 'the fact is read after the look-up', 'bool listLoaded = FriendList.contactsLoaded;   // before the look-up: a load that ends in between does not make a contact a stranger\n                Friend? friend = FriendList.getFriend(sender);', 'Friend? friend = FriendList.getFriend(sender);\n                bool listLoaded = FriendList.contactsLoaded;', { d1: ['order'] }),
  csh('w-copies', WR, 'the copies of the wallet file stay', 'copies = RestoreMoves.walletCopies(userFolder, walletFile); }', '{ } }', [WIPE, OVER, HELD]),
  csh('w-backup', WR, 'the last account backup stays', '"avatar.jpg", "spixi.account.backup.ixi", ', '"avatar.jpg", ', [WIPE, HELD]),
  csh('w-wallet', WR, 'the copies go while the wallet file is there', 'if (!File.Exists(Path.Combine(userFolder, walletFile))) copies', 'copies', [THERE]),
  csh('w-other', RM, 'files of another name go too', 'walletFileName + ".*.bak"', '"*.bak"', [WIPE, OVER, CUT]),
  csh('w-one', RM, 'only one pattern of copies', 'walletFileName + ".*.bak"', 'walletFileName + ".4*.bak"', [WIPE, OVER, CUT, HELD]),
  csh('w-deep', RM, 'files of a folder below go too', 'Directory.GetFiles(folder, walletFileName + ".*.bak")', 'Directory.GetFiles(folder, walletFileName + ".*.bak", SearchOption.AllDirectories)', [WIPE, OVER, HELD, CRAFT]),
  csh('w-stops', WR, 'one held file stops the others', 'foreach (string path in paths) attempt(() =>\n        {\n            if (!File.Exists(path)) return;\n            beforeDelete?.Invoke(path);\n            File.Delete(path);\n        }, failed);', 'attempt(() => { foreach (string path in paths) { if (!File.Exists(path)) continue; beforeDelete?.Invoke(path); File.Delete(path); } }, failed);', [HELD]),
  csh('w-text', WR, 'the text of an exception is told', 'failed(e.GetType().Name)', 'failed(e.Message)', [HELD]),
  csh('r-copies', RM, 'the old copies stay beside the new wallet', 'foreach (string? name in walletCopies(userFolder, walletFileName).Concat(walletCopies(tmpDir, walletFileName))', 'foreach (string? name in Array.Empty<string>()', [OVER, CUT, CRAFT]),
  csh('r-undo', RM, 'a cut-off replace does not give the copies back', '.Concat(walletCopies(tmpDir, walletFileName))', '', [CUT, CRAFT]),
  csh('r-case', RM, 'a name in other letters takes the name of the old copy', 'Distinct(StringComparer.OrdinalIgnoreCase)', 'Distinct()', [CRAFT]),
  csh('r-source', RM, 'a backup brings a copy in', 'new Item { dst = Path.Combine(userFolder, name!) }', 'new Item { src = Path.Combine(tmpDir, name!), dst = Path.Combine(userFolder, name!) }', [OVER, CRAFT]),
  pin('w-call', ST, 'Delete account does not ask for the copies', '            WipeRest.walletCopies(Config.spixiUserFolder, Config.walletFile, type => Logging.error("wipe: a copy of the wallet file threw: " + type));', '            ', { d2: ['copies'] }),
  pin('w-name', WR, 'the backup has another name in the wipe', '"spixi.account.backup.ixi"', '"spixi.account.ixi"', { d3: ['wipes'] }),
  pin('s-file', EN, 'the sentence says "the old one"', 'If you restore this backup, the old account is', 'If you restore this backup, the old one is', { d4: ['file'] }),
  pin('s-code', OA, 'the fallback says "the old one"', 'If you restore this backup, the old account is', 'If you restore this backup, the old one is', { d4: ['fallback'] }),
  page('h-list', HOME, 'the chats list shows a sent text as a draft', ".replace(HELD_TEXTS, '')", '', { h1: ['held', 'two', 'behind', 'old'] }),
  page('h-own', HOME, 'a sign of the user\'s own cuts his draft', "/^[^]*[\\u2060-\\u2062\\u2064]\\u2063/", "/^[^]*\\u2063/", { h1: ['own'] }),
  page('h-any', CHAT, 'any thread answers a held text', '      if (s.ch != null && s.ch !== logChannel) return true;\n', '', { h2: ['there', 'notThere', 'sameWords'], h4: ['five', 'main'], h5: ['one', 'tapped'], h6: ['oldRows', 'newRows'], h8: ['waits', 'other', 'gone'] }),
  page('h-mark', CHAT, 'the mark has no channel', "(s.ch == null ? '' : heldSigns(s.ch, 1))", "''", { h2: ['mark', 'there', 'notThere', 'sameWords'], h4: ['mark', 'five', 'main'], h5: ['mark', 'one', 'tapped'], h6: ['oldRows', 'newRows'], h7: ['after', 'newTwice'], h8: ['waits', 'other', 'gone'] }),
  page('h-old', CHAT, 'an old mark never settles', 's.ch != null && s.ch !== logChannel', 's.ch !== logChannel', { h3: ['back', 'there'], h7: ['there', 'main'] }),
  page('h-rows', CHAT, 'the rows of the thread before answer', ' || logChannel !== pageChannel()) return;', ') return;', { h6: ['wrongField'] }),
  page('h-words', TH, 'the page does not know that the words go to the main chat', "kind === '2' && shown > 0 ? shown : 0;", 'shown;', { h4: ['mark', 'five', 'main'] }),
  page('h-back', CHAT, 'a refused text comes back in another channel', 'const here = (s) => s.ch == null || s.ch === pageChannel();', 'const here = () => true;', { h5: ['two'] }),
  page('h-twin', CHAT, 'the row of one channel answers the text of another', 'const fits = here.length ? here : all;', 'const fits = all;', { h5: ['two'] }),
  page('h-tapped', CHAT, 'a send right after a tap on a channel counts for the channel before', 'mode.isBot ? channelState.index : threads.words', 'mode.isBot ? channelState.said : threads.words', { h5: ['mark', 'one', 'tapped'] }),
  page('h-going', TH, 'a tap on a thread is not remembered', '{ going = true; send(', '{ send(', { h7: ['none', 'there', 'main'] }),
  page('h-new', TH, 'a tap on "New thread" is not remembered', 'going = !(own && shown && !name); ', '', { h7: ['newNone'] }),
  page('h-twice', TH, 'a second tap on "New thread" takes the thread from the mark', 'going = !(own && shown && !name); ', 'going = true; ', { h7: ['newTwice'] }),
  page('h-stuck', TH, 'the tap is remembered for good', '{ going = false; onSwitch(); }', 'onSwitch();', { h7: ['after'] }),
  page('h-cold', CHAT, 'a room that C# has not named counts as the main chat', '!modeKnown() || (mode.isBot && !channelState.has) ? null : ', '', { h7: ['cold', 'back'] }),
  page('h-null', CHAT, 'a refused text with no channel waits', 'const here = (s) => s.ch == null || s.ch ===', 'const here = (s) => s.ch ===', { h7: ['back'] }),
  page('h-delete', CHAT, 'a deleted history leaves the waiting text', 'e.newValue === null) { early = [];', 'e.newValue === null) {', { h8: ['gone'] }),
  page('h-delete-other', CHAT, 'the draft of another chat takes it along', 'e.key === draftKey() && e.newValue', 'e.newValue', { h8: ['other'] }),
  page('e-name', CP, 'the group name goes out raw', 'encodeURIComponent(name)', 'name', { e1: ['group'] }),
  page('e-home', HOME, 'the app address goes out raw on Home', "'ixian:fetch:' + encodeURIComponent(url)", "'ixian:fetch:' + url", { e1: ['home'] }),
  page('e-page', NEW, 'the app address goes out raw on the page of the desktop', "'ixian:fetch:' + encodeURIComponent(url)", "'ixian:fetch:' + url", { e1: ['page'] }),
];

const wanted = process.argv.slice(2), unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
const top = mkdtempSync(join(tmpdir(), 'revfix14-')), copy = join(top, 'spixi');
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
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
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim().replace('RevFix14Tests.', '')).sort();
  },
  pins: () => rows('pins-revfix14/a-cs', /^ {2}✗ ★ revfix14 (d\d+) .*failing: (\[[^\]]*\])$/gmu),
  page(file) {
    if (file) for (const s of ['build-demo-bundle', 'build-shells']) { const r = spawnSync(process.execPath, ['scripts/' + s + '.mjs'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(s + ': ' + String(r.stderr).slice(-400)); }
    return rows('pins-revfix14/b-held', /^ {2}✗ revfix14 ([he]\d+) .*failing: (\[[^\]]*\])$/gmu);
  },
};
const sorted = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : Object.fromEntries(Object.keys(red).sort().map((k) => [k, [...red[k]].sort()])));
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
    const got = sorted(runners[b.kind](b.file)), pass = got === sorted(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + sorted(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
