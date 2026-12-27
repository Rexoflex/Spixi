/* pushfix — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-pushfix/breaks.mjs --sdk <checkout, see account-run.mjs> [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the runs, the file put back. The red pin rows AND their failing keys are exactly `pins`; the red tests of PushFixTests exactly
 * `csh` (run only for the two files of the harness); `run` = the ways of account-run.mjs whose names begin so, and `red` = the lines that turn red there, exactly.
 * LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), args = process.argv.slice(2), at0 = args.indexOf('--sdk');
const sdk = at0 >= 0 ? resolve(args.splice(at0, 2)[1]) : resolve(tree, '..', 'OneSignal-DotNet-SDK');
const PS = 'Spixi/Platforms/Android/SPushService.cs', NP = 'Spixi/Meta/SNotificationPrefs.cs', IO = 'Spixi/Platforms/iOS/SPushService.cs', ND = 'Spixi/Meta/Node.cs', OA = 'Spixi/Pages/Launch/LaunchPage.OldAccount.cs', SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs',
  MF = 'Spixi/Platforms/Android/AndroidManifest.xml', PL = 'Spixi/Platforms/iOS/Info.plist', RU = 'Spixi/Utils/PushSignOffRules.cs', GT = 'Spixi-PushService/SpixiPushGate.cs', NS = 'Spixi-PushService/NotificationService.cs', SH = 'Spixi/Platforms/iOS/SPushPrefsShare.cs', SX = 'Spixi/Platforms/Android/SNotificationServiceExtension.cs', PO = 'docs/legal/privacy-policy.md', LA = 'Spixi/Resources/Raw/licenses/onesignal-android-sdk.Modified-MIT.txt';
const BREAKS = [
  /* step 2 */
  { id: 's1', file: PS, why: 'the SDK starts with no account', find: '                if (!startWanted())\n', replace: '                if (false)\n', pins: { p1: ['before'] }, run: 'new install', red: ['aStarted', 'bStarted'] },
  { id: 's2', file: PS, why: 'a loaded account does not count: the first account of a process whose file is not seen', find: 'IxianHandler.wallets.Count > 0 || ', replace: '', pins: { p1: ['test'] } },
  { id: 's3', file: PS, why: 'the pages of the provider can show', find: '                OneSignal.InAppMessages.Paused = true;   // no page of the provider on top of Spixi\n', replace: '', pins: { p2: ['android'] }, run: 'a page of the provider', red: ['aCalls'] },
  { id: 's4', file: PS, why: 'a preview page stays', find: '                    OneSignal.InAppMessages.DidDisplay += (o, a) => push.toWorker("in-app page", () => OneSignal.InAppMessages.Paused = true);\n', replace: '', pins: { p2: ['android'] }, run: 'a page of the provider', red: ['aCalls'] },
  { id: 's5', file: IO, why: 'the iPhone shows the pages', find: '            OneSignal.InAppMessages.Paused = true;   // no page of the provider on top of Spixi\n', replace: '', pins: { p2: ['iphone'] } },
  { id: 's6', file: MF, why: 'the SDK sets the number again', find: 'android:value="DISABLE"', replace: 'android:value="ENABLE"', pins: { p3: ['badge'] } },
  { id: 's7', file: MF, why: 'a tap opens a link (Android)', find: '		<meta-data android:name="com.onesignal.suppressLaunchURLs" android:value="true" />\n', replace: '', pins: { p3: ['links'] } },
  { id: 's8', file: PL, why: 'a tap opens a link (iPhone)', find: '	<key>OneSignal_suppress_launch_urls</key>\n	<true/>\n', replace: '	<key>OneSignal_suppress_launch_urls</key>\n	<false/>\n', pins: { p3: ['plist'] } },
  { id: 's9', file: PS, why: 'a push with no sender is lost', find: '                Address? sender = SPIXI.Meta.SNotificationPrefs.pushSender(fa);\n', replace: '                Address? sender = new Address(fa!);\n', pins: {}, run: 'no readable sender', red: ['late:none', 'late:!wrong', 'aText'] },
  { id: 's14', file: SX, why: 'a push with no words and no sender shows a row', find: '(silent || !SPushService', replace: '(!SPushService', pins: {}, run: 'no words and no sender', red: ['aRows', 'late:wordless'] },
  { id: 's10', file: PS, why: 'the opt-in without the permission opens the screen of the SDK', find: ' || !OneSignal.Notifications.Permission) return;', replace: ') return;', pins: { p4: ['optIn'] }, run: 'delete, a new account, the permission', red: ['aScreen', 'bScreen'] },
  { id: 's11', file: PS, why: 'the opt-in that waited for the permission never comes', find: '                    OneSignal.Notifications.PermissionChanged += (o, a) => signOn();\n', replace: '', pins: { p4: ['comesBack'] }, run: 'delete, a new account, the permission', red: ['bServer', 'send:B'] },
  { id: 's12', file: PS, why: 'the question comes while something lies over the page', find: 'HasWindowFocus != true)', replace: 'HasWindowFocus == null)', pins: { p4: ['own'] }, run: 'no question while', red: ['aAsked'] },
  { id: 's13', file: NS, why: 'the iPhone shows the text of a push with no sender', find: 'else SpixiPushGate.neutral(BestAttemptContent);', replace: '', pins: { p8: ['neutral'] } },
  /* step 3 (b) */
  { id: 'b1', file: PS, why: 'consent only one time in a process: the second account gets nothing', find: '            OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;\n', replace: '            if (!isInitialized) OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;\n', pins: { p1: ['again'] }, run: 'delete, the sign-off is through', red: ['bConsent', 'bServer', 'send:B'] },
  { id: 'b2', file: PS, why: 'the next account is not opted in', find: '            OneSignal.User.AddTag("ixi", tag);\n            signOn();\n', replace: '            OneSignal.User.AddTag("ixi", tag);\n', pins: { p7: ['next'] }, run: 'delete, close, a new account in the next', red: ['bServer', 'cCalls', 'cMarks', 'dCalls', 'send:B'] },
  { id: 'b3', file: PS, why: 'the same account comes back and its tag is not sent', find: '            if (SPIXI.Meta.SNotificationPrefs.pushSignedOff) OneSignal.User.RemoveTag("ixi");', replace: '            ', pins: { p7: ['next'] } },
  { id: 'b4', file: PS, why: 'no opt-in, and the marks go', find: '            if (!isIn || SPIXI.Meta.SNotificationPrefs.pushSignedOff) OneSignal.User.PushSubscription.OptIn();\n            if (isIn) ', replace: '            ', pins: { p4: ['optIn'], p7: ['next'] }, run: 'the process dies right after', red: ['bServer', 'send:B'] },
  { id: 'b5', file: PS, why: 'the opt-in is asked for one time only', find: 'if (!isIn || SPIXI.Meta.SNotificationPrefs.pushSignedOff) OneSignal', replace: 'if (!isIn) OneSignal', pins: { p7: ['next'] }, run: 'delete, close, a new account in the next', red: ['cCalls'] },
  { id: 'b6', file: PS, why: 'only our own mark says that the phone is out', find: 'if (!SPIXI.Meta.SNotificationPrefs.pushProviderEnabled || SPIXI.Meta.SNotificationPrefs.accountDeleted || ', replace: 'if (!SPIXI.Meta.SNotificationPrefs.pushSignedOff || !SPIXI.Meta.SNotificationPrefs.pushProviderEnabled || SPIXI.Meta.SNotificationPrefs.accountDeleted || ', pins: {}, run: 'a wipe that ends before', red: ['cServer', 'send:C'] },
  /* step 3 (a) */
  { id: 'a1', file: PS, why: 'consent goes before the request went out', find: '            signOffAt = now;\n            OneSignal.ConsentGiven = true;\n', replace: '            signOffAt = now;\n            OneSignal.ConsentGiven = false;\n', pins: { p7: ['order'] }, run: 'delete, the sign-off is through', red: ['aServer', 'aMarks'] },
  { id: 'a2', file: PS, why: 'the tag stays at the provider', find: '            OneSignal.ConsentGiven = true;\n            OneSignal.User.RemoveTag("ixi");\n', replace: '            OneSignal.ConsentGiven = true;\n', pins: { p7: ['order'] }, run: 'delete, the process dies soon after', red: ['bServer'] },
  { id: 'a3', file: PS, why: 'an open sign-off is forgotten at the next start', find: ' || (SPIXI.Meta.SNotificationPrefs.accountDeleted && SPIXI.Meta.SNotificationPrefs.pushSignOffOpen);', replace: ';', pins: { p1: ['test'] }, run: 'delete with no line, close, the next', red: ['bServer', 'bStarted'] },
  { id: 'a4', file: PS, why: 'a sign-off that runs with an account on the phone', find: 'if (!SPIXI.Meta.SNotificationPrefs.accountDeleted || !SPIXI.Meta.SNotificationPrefs.pushSignOffOpen) return;', replace: 'if (!SPIXI.Meta.SNotificationPrefs.pushSignOffOpen) return;', pins: { p7: ['guard'] }, run: 'delete with no line, a new account, then', red: ['bConsent', 'bServer', 'send:B'] },
  { id: 'a5', file: RU, why: 'the list is not read right: consent goes with the line still dead', find: '"MODEL_STORE_operations"', replace: '"MODEL_STORE_operation"', pins: { p7: ['names'] }, run: 'delete, the sign-off is through', red: ['aConsent', 'aMarks'] },
  { id: 'a6', file: LA, why: 'another package, and nobody read the names again', find: 'Component: OneSignal-Android-SDK 5.9.7', replace: 'Component: OneSignal-Android-SDK 5.9.9', pins: { p7: ['version'] } },
  { id: 'a7', file: SP, why: 'Delete account does not touch the push', find: ' SPushService.forgetAccount();', replace: '', pins: { p5: ['last', 'one'] } },
  { id: 'a8', file: PS, why: 'the second delete of a process takes the look of the first one for its own', find: '{ signOffAt = 0; registerEarly(); signOff(); }', replace: '{ registerEarly(); signOff(); }', pins: { p7: ['worker'] } },
  /* step 3 (c) */
  { id: 'c1', file: NP, why: 'no lock: a push of the deleted account shows', find: 'if (!notificationsEnabled || accountDeleted)', replace: 'if (!notificationsEnabled)', pins: { p6: ['lock'] }, run: 'with no account a push that was', red: ['bRows', 'cRows', 'late:friend', 'late:none'] },
  { id: 'c2', file: NP, why: 'a mark that cannot be read hides', find: 'return getBool(KEY_ACCOUNT_DELETED, false) && !accountFileThere();', replace: 'return getBool(KEY_ACCOUNT_DELETED, true) && !accountFileThere();', pins: { p6: ['read'] }, run: 'the mark cannot be read', red: ['late:friend'] },
  { id: 'c3', file: NP, why: 'a mark that stayed beside an account hides its pushes', find: 'return getBool(KEY_ACCOUNT_DELETED, false) && !accountFileThere();', replace: 'return getBool(KEY_ACCOUNT_DELETED, false);', pins: { p6: ['read'] } },
  { id: 'c4', file: ND, why: 'a restored account does not take the mark away', find: 'SNotificationPrefs.accountDeleted = false; IxianHandler.addWallet(walletStorage);', replace: 'IxianHandler.addWallet(walletStorage);', pins: { p6: ['taken'] } },
  { id: 'c5', file: OA, why: 'a new account over an old file does not take the mark away', find: '                SNotificationPrefs.accountDeleted = false;\n', replace: '', pins: { p6: ['taken'] } },
  { id: 'c6', file: PS, why: 'the rows stay', find: '            try { NotificationManagerCompat.From(Android.App.Application.Context)?.CancelAll(); }', replace: '            try { }', pins: {}, run: 'with no account a push that was', red: ['aRows', 'bRows'] },
  { id: 'c7', file: NP, why: 'the iPhone: a process that ends in between leaves the copy of the extension alone', find: '                if (value) setBool(KEY_ACCOUNT_DELETED, true);\n#if IOS\n                Spixi.SPushPrefsShare.setAccountDeleted(value);\n#endif\n', replace: '#if IOS\n                Spixi.SPushPrefsShare.setAccountDeleted(value);\n#endif\n                if (value) setBool(KEY_ACCOUNT_DELETED, true);\n', pins: { p8: ['order'] } },
  { id: 'c8', file: SH, why: 'the extension never hears of it', find: 'new Store { deleted = true, ', replace: 'new Store { ', pins: { p8: ['copy'] } },
  { id: 'c9', file: IO, why: 'a sign-off on the iPhone, where the requests go side by side', find: '            SPIXI.Meta.SNotificationPrefs.accountDeleted = true;\n', replace: '            SPIXI.Meta.SNotificationPrefs.accountDeleted = true;\n            OneSignal.User.PushSubscription.OptOut();\n', pins: { p8: ['noOptOut'] } },
  /* step 4 */
  { id: 'd1', file: PO, why: 'the policy names no Google and no Apple', find: 'OneSignal, Google and Apple receive the address that it comes from.', replace: 'OneSignal receives the address that it comes from.', pins: { p9: ['said'] } },
  { id: 'd2', file: PO, why: 'the old sentence on the permission is back', find: "**Consent**, given when you accept these documents, before the push component starts.", replace: "**Consent**, given through your device's notification permission.", pins: { p9: ['gone'] } },
  /* the harness */
  { id: 'h1', file: RU, why: 'a list that is missing says done', find: 'stored == null || ', replace: 'stored != null && ', pins: {}, csh: ['a_list_that_is_missing_says_still_waits'] },
  { id: 'h2', file: RU, why: 'the opt-out in the list does not count', find: '"update-subscription", ', replace: '', pins: {}, csh: ['a_request_of_the_sign_off_in_the_list_still_waits'] },
  { id: 'h3', file: RU, why: 'a word anywhere in the list counts', find: '"\\"name\\":\\"" + name + "\\""', replace: 'name', pins: {}, csh: ['the_counts_of_a_session_do_not_hold_the_sign_off_open'] },
  { id: 'h4', file: GT, why: 'the extension does not read the mark', find: '(store.deleted || !store.enabled)', replace: '(!store.enabled)', pins: {}, csh: ['with_the_mark_no_push_is_shown'] },
  { id: 'h5', file: GT, why: 'no store hides the push', find: 'if (store == null) return new Verdict(Action.Show, null, fa);', replace: 'if (store == null) return new Verdict(Action.Suppress, null, null);', pins: {}, csh: ['a_mark_that_is_missing_or_cannot_be_read_shows_the_push'] },
  { id: 'h6', file: GT, why: 'any text counts as a sender', find: 'if (fa == null || !looksLikeAddress(fa))', replace: 'if (string.IsNullOrEmpty(fa))', pins: {}, csh: ['no_readable_sender_gets_our_own_words'] },
  { id: 'h7', file: GT, why: 'the link stays in the push', find: 'NSDictionary.FromObjectAndKey(NSDictionary.FromObjectAndKey(id, new NSString("i")), new NSString("custom"))', replace: 'content.UserInfo', pins: {}, csh: ['the_neutral_text_keeps_nothing_of_the_push_but_the_sound'] },
];
const sel = args.length ? BREAKS.filter((b) => args.includes(b.id)) : BREAKS;
if (sel.length !== (args.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'pushfix-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-pushfix/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ pushfix (\w\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace(/^PushFixTests\./, '')).sort(); };
const ways = (name) => { const out = run(['scripts/pins-pushfix/account-run.mjs', '--sdk', sdk, '--only', name]); if (!/ACCOUNTRUN pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return [...out.matchAll(/^RED .* · (\S+) = /gm)].map((m) => m[1]).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh();
if (!same(c0, {}) || !same(c1, [])) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), old = readFileSync(at, 'utf8');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  writeFileSync(at, old.replace(b.find, () => b.replace));
  const p = order(pins()), k = b.csh ? csh() : [], w = b.run ? ways(b.run) : [];
  writeFileSync(at, old);
  const good = same(p, order(b.pins)) && same(k, [...(b.csh || [])].sort()) && same(w, [...(b.red || [])].sort());
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : '') + (b.run ? ' run ' + JSON.stringify(w) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
