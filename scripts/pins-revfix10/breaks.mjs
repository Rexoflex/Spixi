/* revfix10 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix10/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`, the red tests
 * exactly `csh` (all of RevFix10Tests). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BP = 'Spixi/Pages/Settings/BackupPage.xaml.cs', OA = 'Spixi/Pages/Launch/LaunchPage.OldAccount.cs', MA = 'Spixi/Platforms/Android/MainActivity.cs', AF = 'Spixi/Platforms/Android/SFileOperations.cs', WF = 'Spixi/Platforms/Windows/SFileOperations.cs',
  MF = 'Spixi/Platforms/MacCatalyst/SFileOperations.cs', IA = 'Spixi/Platforms/iOS/AppDelegate.cs', CA = 'Spixi/Platforms/MacCatalyst/AppDelegate.cs', RU = 'Spixi/Utils/BackupSaveRules.cs', SL = 'Spixi/Utils/SystemBackupList.cs', MR = 'Spixi/Utils/MacSaveRules.cs',
  XML = 'Spixi/Platforms/Android/Resources/xml/backup_rules.xml', PR = 'Spixi/Spixi.csproj', EN = 'Spixi/Resources/Raw/lang/en-us.txt', JA = 'Spixi/Resources/Raw/lang/ja-jp.txt';
const BREAKS = [
  { id: 's1a', file: BP, why: 'a failure stores the date', find: '                    alertBackupFailed("settings-backup-notsaved-text", NotSavedText);\n', replace: '                    alertBackupFailed("settings-backup-notsaved-text", NotSavedText); recordBackup(account);\n', pins: { s1: ['rule', 'twoCalls'] } },
  { id: 's1b', file: BP, why: 'the date is stored before the answer is known', find: '                string outcome = await SFileOperations.shareBackup(filepath, "Backup Spixi Wallet");\n', replace: '                recordBackup(account);\n                string outcome = await SFileOperations.shareBackup(filepath, "Backup Spixi Wallet");\n', pins: { s1: ['atTheTap', 'twoCalls'] } },
  { id: 's1c', file: BP, why: 'the question stores the date without a yes', find: '            if (saved)\n', replace: '            if (true)\n', pins: { s1: ['twoCalls'] } },
  { id: 's1d', file: BP, why: 'the alert shows over a locked app', find: ' || (Application.Current as App)?.isAppLockActive == true || SConfirm.isOpen)', replace: ' || SConfirm.isOpen)', pins: { s1: ['alertWaits'] } },
  { id: 's1g', file: BP, why: 'the wait for a page to show the alert on has no end', find: 'if (waited >= AlertWaitMs)', replace: 'if (false)', pins: { s1: ['alertEnds'] } },
  { id: 's1e', file: BP, why: 'the date of a deleted account goes over the one that is open', find: 'if (account != openAccount())', replace: 'if (false)', pins: { s1: ['sameAccount'] } },
  { id: 's1f', file: BP, why: 'the date stays when the file it speaks of is gone', find: '                    forgetDate();\n                    goto case', replace: '                    goto case', pins: { s1: ['rule'] } },
  { id: 'c1', file: RU, why: 'an unknown answer reads as written', find: 'Then.AlertAndForget : Then.Ask;', replace: 'Then.AlertAndForget : Then.Stamp;', pins: {}, csh: ['only_a_written_file_stores_the_date_by_itself'] },
  { id: 'c2', file: RU, why: 'a failed copy says written', find: 'return lost ? Lost : S11MediaRules.SaveFail;', replace: 'return S11MediaRules.SaveOk;', pins: {}, csh: ['a_close_that_fails_is_a_failure', 'a_failure_that_took_an_older_file_says_so', 'a_file_from_before_that_was_not_opened_stays', 'a_full_disk_is_a_failure_and_the_part_goes', 'a_provider_that_refuses_the_removal_is_no_error', 'no_stream_or_no_source_is_a_failure_and_the_empty_document_goes'] },
  { id: 'c3', file: RU, why: 'the empty document stays', find: 'if (now == 0) remove();', replace: '', pins: {}, csh: ['a_close_that_fails_is_a_failure', 'a_failure_that_took_an_older_file_says_so', 'a_full_disk_is_a_failure_and_the_part_goes', 'a_provider_that_refuses_the_removal_is_no_error', 'no_stream_or_no_source_is_a_failure_and_the_empty_document_goes'] },
  { id: 'c4', file: RU, why: 'an older backup that was not touched is deleted', find: 'if (now == 0) remove();', replace: 'remove();', pins: {}, csh: ['a_file_from_before_that_was_not_opened_stays'] },
  { id: 'c5', file: RU, why: 'a file from before keeps its tail', find: 'try { to = open("wt"); }', replace: 'try { to = open("w"); }', pins: {}, csh: ['a_file_from_before_that_was_not_opened_stays', 'a_provider_that_knows_only_w_still_takes_a_new_backup', 'a_whole_copy_is_ok', 'an_older_longer_file_leaves_no_tail'] },
  { id: 'c13', file: RU, why: 'a lost older backup reads as a plain failure', find: 'return lost ? Lost : S11MediaRules.SaveFail;', replace: 'return S11MediaRules.SaveFail;', pins: {}, csh: ['a_failure_that_took_an_older_file_says_so'] },
  { id: 'c6', file: RU, why: 'a longer file from before is written over without a cut', find: 'catch (Exception) when (size() <= 0)', replace: 'catch (Exception)', pins: {}, csh: ['a_file_from_before_that_was_not_opened_stays'] },
  { id: 'c7', file: RU, why: 'two pickers share one code', find: '2 * (made++ % (Codes / 2))', replace: '0', pins: {}, csh: ['each_save_has_its_own_code_and_the_code_says_which_backup'] },
  { id: 'c8', file: RU, why: 'the date of another account shows', find: '(parts.Length == 1 || parts[1] == account)', replace: 'parts.Length > 0', pins: {}, csh: ['a_date_belongs_to_one_account'] },
  { id: 'c9', file: MR, why: 'the Mac asks after a failure', find: 'result == Failed ? S11MediaRules.SaveFail\n            : ', replace: '', pins: {}, csh: ['the_mac_chooser_knows_a_cancel_and_a_failure_and_asks_for_the_rest'] },
  { id: 's2a', file: MA, why: 'the result of the copy is not read', find: 'if (save != null) save.end.TrySetResult(outcome);', replace: 'if (save != null) save.end.TrySetResult(S11MediaRules.SaveOk);', pins: { s2: ['result'] } },
  { id: 's2b', file: MA, why: 'the document that could not be filled stays', find: '() => Android.Provider.DocumentsContract.DeleteDocument(files!, uri!),', replace: '() => { },', pins: { s2: ['removes'] } },
  { id: 's2c', file: MA, why: 'a closed picker never answers', find: '            save?.end.TrySetResult(S11MediaRules.SaveCancel);\n', replace: '', pins: { s2: ['cancel', 'result'] } },
  { id: 's2d', file: MA, why: 'a restart says nothing', find: '            else _ = BackupPage.recordBackupIfSaved(outcome, account);\n', replace: '', pins: { s2: ['result'] } },
  { id: 's2e', file: AF, why: 'Save does not wait for the copy', find: 'return saving != null ? await saving : chosen', replace: 'return chosen', pins: { s2: ['sheet'] } },
  { id: 's2f', file: AF, why: 'a save whose picker did not open waits for ever', find: '                SPIXI.BackupSaveRules.take(code);\n', replace: '', pins: { s2: ['waits'] } },
  { id: 's2g', file: RU, why: 'the codes start at the same number after a restart', find: 'made = Random.Shared.Next(Codes / 2);', replace: 'made = 0;', pins: { s2: ['codes'] } },
  { id: 'c14', file: RU, why: 'a provider whose size cannot be asked takes no backup', find: 'try { older = size() != 0; } catch (Exception) { }', replace: 'older = size() != 0;', pins: {}, csh: ['a_failure_that_took_an_older_file_says_so', 'a_provider_that_knows_only_w_still_takes_a_new_backup', 'a_provider_that_refuses_the_removal_is_no_error'] },
  { id: 'c15', file: RU, why: 'a size that is not known counts as no older file', find: 'older = size() != 0;', replace: 'older = size() > 0;', pins: {}, csh: ['a_failure_that_took_an_older_file_says_so'] },
  { id: 'c16', file: RU, why: 'a size that cannot be asked counts as no older file', find: 'opened = false, older = true;', replace: 'opened = false, older = false;', pins: {}, csh: ['a_failure_that_took_an_older_file_says_so'] },
  { id: 's3a', file: WF, why: 'a failure on Windows has the English toast too', find: 'string title) => saveAs(filepath, true);', replace: 'string title) => saveAs(filepath);', pins: { s3: ['windows'] } },
  { id: 's3c', file: WF, why: 'a save over the source itself empties the wallet file', find: 'Stream source = callerTells ? whole : fileStream;', replace: 'Stream source = fileStream;', pins: { s3: ['wholeFirst'] } },
  { id: 's3b', file: MF, why: 'the Mac drops the end of the choice', find: 'choice.Result : SPIXI.BackupSaveRules.Unknown', replace: 'SPIXI.BackupSaveRules.Unknown : SPIXI.BackupSaveRules.Unknown', pins: { s3: ['mac'] } },
  { id: 's4a', file: AF, why: 'a backup takes the path of a photo save', find: 'if (code == MainActivity.SaveFileId) MainActivity.SaveFile = (filepath, end);', replace: 'MainActivity.SaveFile = (filepath, end);', pins: { s4: ['path'] } },
  { id: 's5a', file: OA, why: 'the first account keeps a date that was there', find: '{ BackupPage.forgetDate(); return true; }', replace: 'return true;', pins: { s5: ['create', 'replace'] } },
  { id: 's5b', file: OA, why: 'the date stays after a Create over an old account', find: '            if (moveResult == RestoreMoves.Result.Done) BackupPage.forgetDate();   // a date that is there is not of this account\n', replace: '', pins: { s5: ['replace'] } },
  { id: 's5c', file: OA, why: 'a replace that was rolled back loses the date', find: 'if (moveResult == RestoreMoves.Result.Done) BackupPage', replace: 'BackupPage', pins: { s5: ['replace'] } },
  { id: 's5d', file: BP, why: 'any account shows any date', find: '                return date;\n', replace: '                return long.Parse(stored.Split(\' \')[0]);\n', pins: { s5: ['read'] } },
  { id: 's5e', file: BP, why: 'a date of an older version is never given to its account', find: 'BackupSaveRules.stamp(date, account));   // a date', replace: 'BackupSaveRules.stamp(date, ""));   // a date', pins: { s5: ['read'] } },
  { id: 's6a', file: IA, why: 'the iPhone does not mark the names', find: 'SystemBackupList.applyApple();', replace: '', pins: { s6: ['called'] } },
  { id: 's6b', file: CA, why: 'the Mac does not mark the names', find: 'SystemBackupList.applyApple();', replace: '', pins: { s6: ['called'] } },
  { id: 'c10', file: SL, why: 'received files are in the backup of an iPhone', find: '"Downloads", ', replace: '', pins: {}, csh: ['iphone_and_mac_leave_out_what_android_leaves_out', 'the_list_marks_what_is_there_and_never_throws'] },
  { id: 'c11', file: XML, why: 'Android gets a name that the iPhone does not have', find: '    <exclude domain="file" path="Documents/Spixi/Voice" />\n', replace: '    <exclude domain="file" path="Documents/Spixi/Voice" />\n    <exclude domain="file" path="Documents/Spixi/Newthing" />\n', pins: {}, csh: ['iphone_and_mac_leave_out_what_android_leaves_out'] },
  { id: 'c12', file: SL, why: 'one name that fails ends the list at the start of the app', find: '                catch (Exception)\n                {\n                    failed.Add(name);\n                }', replace: '                catch (ArithmeticException)\n                {\n                    failed.Add(name);\n                }', pins: {}, csh: ['the_list_marks_what_is_there_and_never_throws'] },
  { id: 's7', file: PR, why: 'Android 6 again', find: "== 'android'\">24.0<", replace: "== 'android'\">23.0<", pins: { s7: ['number'] } },
  { id: 's8a', file: JA, why: 'a language has no text', find: 'settings-backup-notsaved-text = ', replace: 'settings-backup-notsave-text = ', pins: { s8: ['all'] } },
  { id: 's8b', file: EN, why: 'the text and the code differ', find: 'settings-backup-notsaved-text = The backup was not saved.', replace: 'settings-backup-notsaved-text = The backup is not saved.', pins: { s8: ['english'] } },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix10-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix10/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix10 (s\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('RevFix10Tests.', '')).sort(); };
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
  const p = order(pins()), k = [RU, SL, MR, XML].includes(b.file) ? csh() : [];
  writeFileSync(at, raw);
  const good = same(p, order(b.pins)) && same(k, [...(b.csh || [])].sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
