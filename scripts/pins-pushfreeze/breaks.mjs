/* pushfreeze — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-pushfreeze/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`, the red tests
 * exactly `csh` (PushWorkerTests and LogPartsTests). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PS = 'Spixi/Platforms/Android/SPushService.cs', ND = 'Spixi/Meta/Node.cs', MA = 'Spixi/Platforms/Android/MainApplication.cs', DV = 'Spixi/Pages/Dev/DevPage.xaml.cs', PR = 'Spixi/Spixi.csproj', NS = 'Spixi-PushService/Spixi-PushService.csproj',
  WK = 'Spixi/Utils/PushWorker.cs', LP = 'Spixi/Utils/LogParts.cs', HP = 'Spixi/Pages/Home/HomePage.xaml.cs', MF = 'Spixi/Platforms/Android/AndroidManifest.xml';
const BREAKS = [
  { id: 'w1a', file: PS, why: 'the sweep of a tick runs on the main thread again', find: '            if (push.toWorker("clear", () => clearRemoteNotifications(unreadCount), SweepFreshMs)) return;\n', replace: '', pins: { w1: ['first', 'oneWorker'], w6: ['fresh'] } },
  { id: 'w1b', file: PS, why: 'the tag waits inside the start of the node', find: '            if (push.toWorker("tag", () => setTag(tag))) return;\n', replace: '', pins: { w1: ['first', 'oneWorker'] } },
  { id: 'w1c', file: PS, why: 'consent waits inside the start of the node', find: '            if (push.toWorker("consent and permission", initialize)) return;\n', replace: '', pins: { w1: ['first', 'oneWorker'] } },
  { id: 'w1d', file: PS, why: 'the Settings switch waits on the main thread', find: '            if (push.toWorker("provider switch", applyPushProviderPreference)) return;\n', replace: '', pins: { w1: ['first', 'oneWorker'] } },
  { id: 'w1e', file: PS, why: 'the id is read on the thread of the network change', find: '            if (push.toWorker("unsubscribe", () => sendUnsubscribeIfOwed(auto))) return;', replace: '            ', pins: { w1: ['first', 'oneWorker'] } },
  { id: 'w1f', file: PS, why: 'a new method names the SDK by itself', find: '        public static bool pushProviderSupported() { return true; }\n', replace: '        public static bool pushProviderSupported() { return true; }\n        public static bool allowed() { return OneSignal.Notifications.Permission; }\n', pins: { w1: ['nowhereElse'] } },
  { id: 'w1g', file: HP, why: 'another file calls the native SDK', find: '                SPushService.clearNotifications(FriendList.getUnreadMessageCount());\n', replace: '                Com.OneSignal.Android.OneSignal.Notifications.ClearAllNotifications();\n', pins: { w1: ['noOtherFile'] } },
  { id: 'w2a', file: PS, why: 'the start of the SDK is on the main thread again', find: '                if (push.toWorker("start", registerEarly)) return;\n', replace: '', pins: { w1: ['oneWorker'], w2: ['early', 'order'] } },
  { id: 'w2b', file: PS, why: 'the consent gate is set after the step to the worker', find: '                if (push.toWorker("start", registerEarly)) return;\n', replace: '                if (push.toWorker("start", registerEarly)) return;\n                OneSignal.ConsentRequired = true;\n', pre: ['                OneSignal.ConsentRequired = true;\n', ''], pins: { w2: ['early', 'order'] } },
  { id: 'w2c', file: PS, why: 'ready before the start came back', find: '                oneSignalReady = true;\n', replace: '', pins: { w2: ['readyAfter'] } },
  { id: 'w2d', file: MA, why: 'a push that wakes a dead process finds no handler of ours', find: '\t\t\tSPushService.registerEarly();\n', replace: '', pins: { w2: ['application'] } },
  { id: 'w3a', file: ND, why: 'the start of the node calls the SDK under its lock', find: '                SPushService.setTag(tag);\n', replace: '                SPushService.setTag(tag);\n                OneSignalSDK.DotNet.OneSignal.User.AddTag("a", "b");\n', pins: { w1: ['noOtherFile'], w3: ['noSdk'] } },
  { id: 'w3b', file: ND, why: 'the tag is asked before consent', find: '                SPushService.initialize();\n\n                string tag = IxianHandler.getWalletStorage().getPrimaryAddress().ToString();\n                SPushService.setTag(tag);\n', replace: '                string tag = IxianHandler.getWalletStorage().getPrimaryAddress().ToString();\n                SPushService.setTag(tag);\n                SPushService.initialize();\n', pins: { w3: ['two'] } },
  { id: 'w4a', file: PS, why: 'the permission is asked before consent', find: '            OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;\n', replace: '', pins: { w4: ['order'] } },
  { id: 'w5a', file: PS, why: 'the worker waits for the answer to the permission', find: 'OneSignal.Notifications.RequestPermissionAsync(true).ContinueWith(task =>', replace: 'OneSignal.Notifications.RequestPermissionAsync(true).Wait(); System.Threading.Tasks.Task.FromResult(true).ContinueWith(task =>', pins: { w5: ['none'] } },
  { id: 'w6a', file: PS, why: 'the tag may be dropped', find: 'push.toWorker("tag", () => setTag(tag))', replace: 'push.toWorker("tag", () => setTag(tag), SweepFreshMs)', pins: { w1: ['first'], w6: ['fresh'] } },
  { id: 'v1a', file: NS, why: 'the iPhone extension has another version', find: 'Version="6.2.5"', replace: 'Version="6.1.9"', pins: { v1: ['one'] } },
  { id: 'v1b', file: PR, why: 'the version that lacks a class', find: '"OneSignalSDK.DotNet" Version="6.2.5"', replace: '"OneSignalSDK.DotNet" Version="6.2.4"', pins: { v1: ['listed', 'mended', 'one'] } },
  { id: 'v1c', file: MF, why: 'the Android build stops on the lowest version of a part of the package', find: '<uses-sdk tools:overrideLibrary="com.onesignal.logger" />', replace: '', pins: { v1: ['builds'] } },
  { id: 'l1a', file: DV, why: 'the log leaves without the dev-mode test', find: 'if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false)))', replace: 'if (false)', pins: { l1: ['devFirst'] } },
  { id: 'l1b', file: DV, why: 'Windows saves the current log only', find: 'SFileOperations.saveAs(shareLogPath);', replace: 'SFileOperations.saveAs(Path.Combine(Config.spixiUserFolder, "ixian.log"));', pins: { l1: ['each'] } },
  { id: 'l1c', file: DV, why: 'a second tap frees the first one', find: 'if (mine) logBusy = false;', replace: 'logBusy = false;', pins: { l1: ['free'] } },
  { id: 'l1d', file: DV, why: 'a part that is left out is not named', find: '(name, why) => Logging.warn("DevPage: " + name + " is not in the zip: " + why)', replace: '(name, why) => { }', pins: { l1: ['zip'] } },
  { id: 'k1', file: WK, why: 'nothing is left with the worker', find: 'if (Thread.CurrentThread == Volatile.Read(ref thread)) return false;', replace: 'if (name != null) return false;', pins: {}, csh: ['a_call_that_throws_ends_nothing_and_names_only_the_type', 'a_caller_never_waits_and_the_calls_run_in_their_order_on_one_thread', 'a_quick_call_says_nothing', 'a_sweep_that_nobody_asked_for_lately_is_dropped', 'of_the_sweeps_that_wait_one_is_enough', 'the_log_says_one_time_that_push_waits_and_when_it_goes_on', 'two_calls_with_one_name_both_run_when_they_are_no_sweep'] },
  { id: 'k2', file: WK, why: 'every tick is a sweep of its own', find: 'Ask? same = fresh > 0 ?', replace: 'Ask? same = fresh < 0 ?', pins: {}, csh: ['of_the_sweeps_that_wait_one_is_enough'] },
  { id: 'k3', file: WK, why: 'an old sweep takes a new notification', find: 'if (ask.fresh > 0 && now() - ask.at > ask.fresh) continue;', replace: '', pins: {}, csh: ['a_sweep_that_nobody_asked_for_lately_is_dropped'] },
  { id: 'k4', file: WK, why: 'a tick does not keep the sweep fresh', find: 'if (same != null) same.at = now();', replace: 'if (same != null) { }', pins: {}, csh: ['of_the_sweeps_that_wait_one_is_enough'] },
  { id: 'k5', file: WK, why: 'the tag of a new account is folded into the old one', find: 'Ask? same = fresh > 0 ?', replace: 'Ask? same = fresh >= 0 ?', pins: {}, csh: ['two_calls_with_one_name_both_run_when_they_are_no_sweep'] },
  { id: 'k6', file: WK, why: 'the late line comes for each call', find: 'if (Interlocked.Exchange(ref lateSaid, 1) != 0) return;', replace: '', pins: {}, csh: ['the_log_says_one_time_that_push_waits_and_when_it_goes_on'] },
  { id: 'k7', file: WK, why: 'the text of an error goes into the log', find: 'e.GetType().Name', replace: 'e.Message', pins: {}, csh: ['a_call_that_throws_ends_nothing_and_names_only_the_type'] },
  { id: 'k8', file: WK, why: 'a call from the worker goes behind the others', find: 'if (Thread.CurrentThread == Volatile.Read(ref thread)) return false;', replace: 'if (name == "" ) return false;', pins: {}, csh: ['on_the_worker_a_call_goes_on_with_its_own_body'] },
  { id: 'k9', file: WK, why: 'nobody hears that push waits', find: 'lateMs, Timeout.Infinite);', replace: 'Timeout.Infinite, Timeout.Infinite);', pins: {}, csh: ['the_log_says_one_time_that_push_waits_and_when_it_goes_on'] },
  { id: 'p1', file: LP, why: 'only the newest older part, as the old code did', find: String.raw`(\.[0-9]{1,3})?\.log$`, replace: String.raw`(\.0)?\.log$`, pins: {}, csh: ['a_part_that_cannot_be_read_is_left_out_and_named', 'the_zip_holds_the_current_log_and_every_older_part'] },
  { id: 'p2', file: LP, why: 'the zip keeps the tail of the one before', find: 'FileMode.Create,', replace: 'FileMode.OpenOrCreate,', pins: {}, csh: ['each_tap_makes_it_new_and_the_old_copy_goes'] },
  { id: 'p3', file: LP, why: 'the log in use cannot be read', find: 'FileShare.ReadWrite | FileShare.Delete', replace: 'FileShare.Read', pins: { l1: ['share'] }, csh: [] },
  { id: 'p4', file: LP, why: 'one part that fails ends the zip', find: '{ leftOut(name, e.GetType().Name); continue; }', replace: '{ leftOut(name, e.GetType().Name); break; }', pins: {}, csh: ['a_part_that_cannot_be_read_is_left_out_and_named'] },
  { id: 'p5', file: LP, why: 'the old copy stays', find: 'try { File.Delete(Path.Combine(folder, OldCopy)); } catch (Exception) { }', replace: '', pins: {}, csh: ['each_tap_makes_it_new_and_the_old_copy_goes'] },
  { id: 'p6', file: LP, why: 'the parts come in the order of their names', find: 'int.Parse(n.Split(\'.\')[1])', replace: '0', pins: {}, csh: ['the_zip_holds_the_current_log_and_every_older_part'] },
  { id: 'p7', file: LP, why: 'an empty zip is sent', find: 'if (parts > 0) return path;', replace: 'if (parts >= 0) return path;', pins: {}, csh: ['with_no_part_there_is_no_zip'] },
  { id: 'p8', file: LP, why: 'a name that the system backup would take', find: 'ZipName = "spixi-log.zip"', replace: 'ZipName = "spixi-logs.zip"', pins: {}, csh: ['a_disk_that_is_full_keeps_no_half_zip', 'each_tap_makes_it_new_and_the_old_copy_goes', 'the_name_is_in_the_lists_of_what_a_system_backup_leaves_out', 'the_zip_holds_the_current_log_and_every_older_part', 'with_no_part_there_is_no_zip'] },
  { id: 'p9', file: LP, why: 'half a zip stays on a full disk', find: 'try { File.Delete(path); } catch (Exception) { }\n', replace: '\n', pins: {}, csh: ['a_disk_that_is_full_keeps_no_half_zip'] },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'pushfreeze-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-pushfreeze/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ pushfreeze (\w\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace(/^(PushWorker|LogParts)Tests\./, '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh();
if (!same(c0, {}) || !same(c1, [])) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), crlf = raw.includes('\r\n'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = (b.pre ? old.replace(b.pre[0], () => b.pre[1]) : old).replace(b.find, () => b.replace);   // `pre`: a line that moves
  writeFileSync(at, crlf ? next.replace(/\n/g, '\r\n') : next);
  const p = order(pins()), k = [WK, LP].includes(b.file) ? csh() : [];
  writeFileSync(at, raw);
  const good = same(p, order(b.pins)) && same(k, [...(b.csh || [])].sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
