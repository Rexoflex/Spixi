/* revfix3 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix3/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per
 * break: ONE replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`;
 * the red tests of RevFix3Tests are exactly `csh` and no other test is red (`also`: the older tests that the same break turns red, by class).
 * LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const XP = 'Spixi/Pages/Launch/LaunchPage.xaml.cs', OA = 'Spixi/Pages/Launch/LaunchPage.OldAccount.cs', RM = 'Spixi/Utils/RestoreMoves.cs', PC = 'Spixi/Utils/WalletPassChange.cs', ND = 'Spixi/Meta/Node.cs',
  EP = 'Spixi/Pages/Settings/EncryptionPassword.xaml.cs', SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', BP = 'Spixi/Pages/Settings/BackupPage.xaml.cs', EN = 'Spixi/Resources/Raw/lang/en-us.txt', JA = 'Spixi/Resources/Raw/lang/ja-jp.txt';
const BREAKS = [
  { id: 'r1a', file: XP, why: 'Create goes over an old account with no question', find: 'askThenReplace(true, () => createAccount(nick, pass, true));', replace: 'createAccount(nick, pass, true);', pins: { r1: ['asks'] } },
  { id: 'r1b', file: OA, why: 'Cancel replaces too', find: 'if (yes && IxianHandler.getWalletList().Count == 0) replace();', replace: 'if (create || (yes && IxianHandler.getWalletList().Count == 0)) replace();', pins: { r1: ['onlyYes'] } },
  { id: 'r1c', file: OA, why: 'a failed alert counts as a yes', find: 'bool yes = false;', replace: 'bool yes = true;', pins: { r1: ['onlyYes'] } },
  { id: 'r1d', file: XP, why: 'a picture that is picked replaces the old account\'s picture before the question', find: 'if (oldAccountOnDevice)   // the file is ITS avatar', replace: 'if (false)   // the file is ITS avatar', pins: { r1: ['avatar'] } },
  { id: 'r1e', file: OA, why: 'a yes replaces a wallet that was loaded meanwhile', find: 'if (yes && IxianHandler.getWalletList().Count == 0) replace();', replace: 'if (yes) replace();', pins: { r1: ['onlyYes'] } },
  { id: 'r1f', file: OA, why: 'the file of a failed first create reads as an old account', find: '                if (clean) putTornFileAside();\n', replace: '', pins: { r1: ['oneAtATime'] } },
  { id: 'r2a', file: XP, why: 'the question stands before the backup has opened with its password', find: '                WalletStorage ws = new WalletStorage(tmpWalletFile);\n', replace: '                if (oldAccountOnDevice && !oldAccountConfirmed) return RestoreOutcome.AskFirst;\n                WalletStorage ws = new WalletStorage(tmpWalletFile);\n', pins: { r2: ['askOnce'] } },
  { id: 'r2b', file: XP, why: 'the restore moves without the question', find: 'if (replaceOld && !oldAccountConfirmed)', replace: 'if (false)', pins: { r2: ['account'] } },
  { id: 'r2c', file: XP, why: 'a bare wallet file goes over the old account with no question', find: '                    if (!oldAccountConfirmed)\n', replace: '                    if (false)\n', pins: { r2: ['walletFile'] } },
  { id: 'r2d', file: XP, why: 'the yes for one file counts for the next file', find: '            oldAccountConfirmed = false;       // and the old account question\n', replace: '', pins: { r2: ['oneFlag'] } },
  { id: 'r2e', file: XP, why: 'the pages keep the drafts of the old account', find: '                if (oldAccountConfirmed) Utils.sendUiCommand(this, "wipeLocalState");   // over an old account', replace: '                // over an old account', pins: { r2: ['account'] } },
  { id: 'r3a', file: OA, why: 'the old wallet file is deleted before the moves', find: 'string stashDir = stashFolder;', replace: 'string stashDir = stashFolder; File.Delete(Path.Combine(Config.spixiUserFolder, Config.walletFile));', pins: { r3: ['launch'] } },
  { id: 'r3b', file: RM, why: 'the copy in the stash goes although the file in place is another one', find: 'if (copy != null && (old == null || holds(items[items.Count - 1].dst, old))) File.Delete(copy);', replace: 'if (copy != null) File.Delete(copy);', pins: { r3: ['moves'] } },
  { id: 'r3c', file: RM, why: 'the copy is not read back', find: 'if (!holds(to, data)) throw new IOException("the copy is not whole");', replace: '', pins: { r3: ['copy'] } },
  { id: 'r3d', file: RM, why: 'the copy is not flushed to the disk', find: '                f.Flush(true);\n', replace: '', pins: { r3: ['copy'] } },
  { id: 'r3e', file: OA, why: 'the old wallet file leaves its place before the new one is made', find: '                Directory.CreateDirectory(scratch);\n', replace: '                Directory.CreateDirectory(scratch); File.Move(Path.Combine(Config.spixiUserFolder, Config.walletFile), Path.Combine(scratch, "old"));\n', pins: { r3: ['movesOf'] } },
  { id: 'r3f', file: OA, why: 'the staged backup file is moved, so a failure loses it', find: 'File.Copy(source_path, Path.Combine(scratch, Config.walletFile));', replace: 'File.Move(source_path, Path.Combine(scratch, Config.walletFile));', pins: { r3: ['movesOf'] } },
  { id: 'r4a', file: ND, why: 'Core writes over a wallet file that did not open', find: ' && !S20GRules.oldAccountOnDevice(Config.spixiUserFolder, Config.walletFile))', replace: ')', pins: { r4: ['refuses'] } },
  { id: 'r4b', file: OA, why: 'the new wallet is not read back before the old one goes aside', find: 'return wallet.generateWallet(pass) && new WalletStorage(wallet.filename).verifyWallet(wallet.filename, pass);', replace: 'return wallet.generateWallet(pass);', pins: { r4: ['readBack'] } },
  { id: 'r4c', file: OA, why: '"Nothing was changed" after a roll-back that did not finish', find: 'nothingChanged = !done && !rollbackIncomplete(fail) && !RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashFolder, Config.walletFile);', replace: 'nothingChanged = !done;', pins: { r4: ['thenMoves'] } },
  { id: 'r4d', file: OA, why: 'the new wallet still points at the scratch folder', find: '                filename = file;\n', replace: '', pins: { r4: ['installed'] } },
  { id: 'r4e', file: OA, why: 'the opened wallet stays in the scratch folder', find: '            try { Directory.Delete(scratch, true); } catch (Exception) { }\n', replace: '', pins: { r4: ['scratch'] } },
  { id: 'r4f', file: OA, why: 'the restore always says that nothing was changed', find: 'tellNotRestored(nothingChanged);', replace: 'tellNotRestored(true);', pins: { r4: ['says'] } },
  { id: 'r4g', file: OA, why: 'the picked picture is lost', find: 'if (pickedAvatar != null) File.WriteAllBytes', replace: 'if (false) File.WriteAllBytes', pins: { r4: ['picked'] } },
  { id: 'r4h', file: OA, why: 'a restore that failed after the question leaves the form dead', find: 'if (!onRestore(pass)) Utils.sendUiCommand(this, "removeLoadingOverlay");', replace: 'onRestore(pass);', pins: { r4: ['released'] } },
  { id: 'r5a', file: SP, why: 'the Account pane does not read the result', find: 'if (!EncryptionPassword.changeWalletPassword(split_url[1], split_url[2]))', replace: 'EncryptionPassword.changeWalletPassword(split_url[1], split_url[2]); if (false)', pins: { r5: ['settings'] } },
  { id: 'r5b', file: EP, why: 'the password page stores the new password before the change', find: '                        if (changeWalletPassword(split_url[1], split_url[2]))\n', replace: '                        WalletPassStore.write(split_url[2]);\n                        if (changeWalletPassword(split_url[1], split_url[2]))\n', pins: { r5: ['page'] } },
  { id: 'r5c', file: EP, why: 'a write that failed reads as a wrong password', find: 'else if (current_ok)', replace: 'else if (false)', pins: { r5: ['pageSays'] } },
  { id: 'r6a', file: PC, why: 'the result of writeWallet is dropped', find: 'if (!write(newPass)) why = "write";\n                else if (', replace: 'write(newPass);\n                if (', pins: { r6: ['resultRead'] }, csh: ['a_write_that_failed_is_not_a_change'] },
  { id: 'r6b', file: PC, why: 'the file on the disk is not opened again', find: '                else if (!tryOpen(opens, walletFile, newPass)) why = "check";\n                else RestoreMoves', replace: '                else RestoreMoves', pins: { r6: ['resultRead'] }, csh: ['a_write_that_failed_is_not_a_change'] },
  { id: 'r6c', file: PC, why: 'the memory keeps the new password after a failure', find: '            try { write(oldPass); } catch (Exception) { }', replace: '            ', pins: { r6: ['back'] }, csh: ['a_copy_that_cannot_go_back_stays_and_opens_the_account_later', 'a_write_that_failed_is_not_a_change', 'a_file_handle_that_the_failed_write_left_open_is_let_go'] },
  { id: 'r6d', file: PC, why: 'a torn file is copied over the one whole copy', find: 'if (File.Exists(side) && !tryOpen(opens, walletFile, oldPass))', replace: 'if (false)', pins: {}, csh: ['a_copy_that_a_killed_run_left_is_never_overwritten_by_a_torn_file'] },
  { id: 'r6e', file: PC, why: 'the copy goes before the new file is on the disk', find: '                else RestoreMoves.flushFile(walletFile);', replace: '                ', pins: { r6: ['resultRead'] } },
  { id: 'r7a', file: BP, why: 'an exception reads as a backup', find: '                backupThrew = true;\n                return false;\n', replace: '                backupThrew = true;\n', pins: { r7: ['catchFalse'] } },
  { id: 'r7b', file: BP, why: 'no contacts folder is an exception', find: 'Directory.Exists(root_path) ? Directory.GetDirectories(root_path) : Array.Empty<string>();', replace: 'Directory.GetDirectories(root_path);', pins: { r7: ['folder'] } },
  { id: 'r8a', file: XP, why: 'the contacts folder is not made', find: 'try { Directory.CreateDirectory(Path.Combine(Config.spixiUserFolder, "Acc")); }', replace: 'try { }', pins: { r8: ['before'] } },
  { id: 'r9a', file: XP, why: 'a cut-off replace is not taken back', find: '            takeBackCutOffReplace();   // before the user can unlock or choose\n', replace: '', pins: { r9: ['undo'] } },
  { id: 'r9b', file: XP, why: 'a cut-off password change is a trap', find: 'WalletPassChange.takeBack(walletPath, pass, (file, p) => new WalletStorage(file).verifyWallet(file, p)) && ', replace: '', pins: { r9: ['takeBack'] } },
  { id: 'r9c', file: XP, why: 'an unlock in the same page does not take a stopped roll-back back', find: '            takeBackCutOffReplace();   // a roll-back that could not finish in this run', replace: '            // a roll-back that could not finish in this run', pins: { r9: ['takeBack'] } },
  { id: 'r10a', file: OA, why: 'with the switch off the stash with the old wallet is deleted', find: 'SpixiFlags.S20G || replaceOld || File.Exists(Path.Combine(stashDir, Config.walletFile));', replace: 'SpixiFlags.S20G;', pins: { r10: ['keep'] } },
  { id: 'r10e', file: OA, why: 'a second try starts over a roll-back that could not finish', find: 'if (RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashDir, Config.walletFile))', replace: 'if (false)', pins: { r10: ['keep'] } },
  { id: 'r10b', file: RM, why: 'the rule class does not keep it either', find: 'foreach (var it in items) keepStash |= it.swap;', replace: '', pins: { r10: ['belt'] }, csh: ['with_the_switch_off_the_stash_that_holds_a_wallet_is_kept_too'] },
  { id: 'r10c', file: RM, why: 'no copy before the first move: a cut-off run is not known', find: 'old = copyWhole(items[last].dst, copy);', replace: 'old = File.ReadAllBytes(items[last].dst);', pins: { r10: ['order'] }, csh: ['a_cut_off_run_in_a_fresh_stash_is_found_too', 'a_cut_off_run_that_cannot_be_taken_back_is_seen_until_it_is', 'a_replace_that_was_done_is_never_taken_back', 'a_roll_back_that_could_not_finish_is_finished_later', 'a_run_that_was_cut_off_at_each_step_is_taken_back_at_the_next_start', 'a_wallet_file_that_cannot_be_read_counts_as_a_cut_off_run', 'an_undo_that_is_stopped_goes_on_at_the_next_start', 'asked_the_old_account_goes_aside_whole_and_the_new_one_is_in_its_place', 'contacts_made_after_a_cut_off_run_go_aside_and_are_not_deleted', 'two_times_in_the_same_second_keep_two_folders', 'what_the_old_account_did_not_have_goes_away_again_and_what_it_gets_later_stays', 'with_the_switch_off_the_stash_that_holds_a_wallet_is_kept_too'] },
  { id: 'r10d', file: 'Spixi/Utils/WipeRest.cs', why: 'Delete account leaves the side file', find: ', WalletPassChange.sideFile(walletFile) }', replace: ' }', pins: { r10: ['wipe'] } },
  { id: 'r11a', file: EN, why: 'a text and its code differ', find: 'intro-oldaccount-title = An account is already on this device', replace: 'intro-oldaccount-title = An account is on this device', pins: { r11: ['english'] } },
  { id: 'r11b', file: JA, why: 'a language has no text', find: 'intro-oldaccount-create-confirm = ', replace: 'intro-oldaccount-create-confirmed = ', pins: { r11: ['all'] } },
  { id: 'k1', file: RM, why: 'a caller that did not ask replaces the wallet', find: 'if (replaceWallet)\n', replace: 'if (true)\n', pins: {}, csh: ['not_asked_the_old_wallet_is_a_conflict_as_before'], also: true },
  { id: 'k2', file: RM, why: 'a done replace is taken back', find: '&& !File.Exists(Path.Combine(stash, Settled)) && holds(live, File.ReadAllBytes(copy)))', replace: ')', pins: {}, csh: ['a_backup_of_the_same_account_brings_the_same_wallet_bytes_and_stays', 'a_cut_off_run_that_cannot_be_taken_back_is_seen_until_it_is', 'a_replace_that_ended_before_its_mark_is_not_taken_back', 'a_replace_that_was_done_is_never_taken_back', 'a_run_that_was_cut_off_at_each_step_is_taken_back_at_the_next_start', 'a_wallet_file_that_cannot_be_read_counts_as_a_cut_off_run'] },
  { id: 'k9', file: RM, why: 'the undo is marked finished before it has moved anything', find: '                    foreach (Item it in plan(stash, userFolder, ownAvatarDest, walletFileName, true))\n', replace: '                    settle(stash);\n                    foreach (Item it in plan(stash, userFolder, ownAvatarDest, walletFileName, true))\n', pins: {}, csh: ['an_undo_that_is_stopped_goes_on_at_the_next_start'] },
  { id: 'k10', file: RM, why: 'the undo deletes the contacts made meanwhile', find: '                        if (present(it.dst)) movePath(it.dst, S20GRules', replace: '                        if (Directory.Exists(it.dst)) Directory.Delete(it.dst, true);\n                        if (present(it.dst)) movePath(it.dst, S20GRules', pins: { r3: ['folders'] }, csh: ['contacts_made_after_a_cut_off_run_go_aside_and_are_not_deleted'] },
  { id: 'k11', file: RM, why: 'the old contacts go under a new wallet', find: ' && holds(live, File.ReadAllBytes(copy)))', replace: ')', pins: {}, csh: ['a_replace_that_ended_before_its_mark_is_not_taken_back', 'a_wallet_file_that_cannot_be_read_counts_as_a_cut_off_run'] },
  { id: 'r9d', file: XP, why: 'a wrong password deletes the copy of a cut-off password change', find: '            if (wallet_decrypted == false)\n            {\n', replace: '            if (wallet_decrypted == false)\n            {\n                WalletPassChange.drop(walletPath);\n', pins: { r9: ['takeBack'] } },
  { id: 'k12', file: RM, why: 'a wallet file that cannot be read counts as none', find: '                return true;\n            }\n        }\n\n        static bool isEmptyDir', replace: '                return false;\n            }\n        }\n\n        static bool isEmptyDir', pins: {}, csh: ['a_wallet_file_that_cannot_be_read_counts_as_a_cut_off_run'] },
  { id: 'k13', file: RM, why: 'a cut-off run with nothing to take back blocks the next replace for good', find: '                    settle(stash);', replace: '                    if (any) settle(stash);', pins: {}, csh: ['a_run_that_was_cut_off_at_each_step_is_taken_back_at_the_next_start'] },
  { id: 'k3', file: RM, why: 'two questions for one restore', find: 'if (oldAccountOnDevice(userFolder, walletFileName)) return false;', replace: '', pins: {}, csh: ['what_counts_as_an_old_account_and_only_one_question'], also: true },
  { id: 'k4', file: RM, why: 'a failed run leaves a copy of the wallet', find: 'if (copy != null && (old == null || holds(items[items.Count - 1].dst, old))) File.Delete(copy);', replace: '', pins: { r3: ['moves'] }, csh: ['a_failure_at_each_step_changes_nothing_and_leaves_no_copy', 'a_roll_back_leaves_no_mark'] },
  { id: 'k8', file: RM, why: 'an old file that could not go back is not counted', find: 'try { movePath(parked[i].to, parked[i].from, Directory.Exists(parked[i].to)); } catch (Exception) { allUndone = false; }', replace: 'try { movePath(parked[i].to, parked[i].from, Directory.Exists(parked[i].to)); } catch (Exception) { }', pins: {}, csh: ['an_old_file_that_cannot_go_back_is_counted'] },
  { id: 'k5', file: RM, why: 'a finished restore of the same account is taken back', find: '                        settle(stashDir);\n', replace: '', pins: { r10: ['order'] }, csh: ['a_backup_of_the_same_account_brings_the_same_wallet_bytes_and_stays', 'a_cut_off_run_that_cannot_be_taken_back_is_seen_until_it_is'] },
  { id: 'k6', file: RM, why: 'the old account keeps a file of the new one', find: 'File.WriteAllBytes(absent[absent.Count - 1], Array.Empty<byte>());', replace: '', pins: { r10: ['order'], r3: ['movesOf'] }, csh: ['what_the_old_account_did_not_have_goes_away_again_and_what_it_gets_later_stays'] },
  { id: 'k7', file: RM, why: 'the marks stay after a roll-back', find: 'foreach (string mark in absent) { try { File.Delete(mark); } catch (Exception) { } }', replace: '', pins: { r3: ['moves'] }, csh: ['a_roll_back_leaves_no_mark'] },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix3-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix3/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix3 (r\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('RevFix3Tests.', '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh();
if (!same(c0, {}) || !same(c1, [])) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), crlf = raw.includes('\r\n'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = old.replace(b.find, () => b.replace);
  writeFileSync(at, crlf ? next.replace(/\n/g, '\r\n') : next);
  const p = order(pins()), k = [RM, PC].includes(b.file) ? csh() : [];
  writeFileSync(at, raw);
  const reds = k.filter((x) => !/^RevFix14Tests\./.test(x)), mine = reds.filter((x) => !/^S(15|20G)RestoreTests\./.test(x)), others = reds.length - mine.length;   // RevFix14Tests runs the same moves with more files: pins-revfix14/breaks.mjs
  const good = same(p, order(b.pins)) && same(mine, [...(b.csh || [])].sort()) && (b.also ? others > 0 : others === 0);
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
