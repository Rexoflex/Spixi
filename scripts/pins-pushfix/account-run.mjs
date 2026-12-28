/* pushfix — the REAL SPushService.cs, SNotificationServiceExtension.cs, SNotificationPrefs.cs and PushWorker.cs over the stand-ins of scripts/pins-pushfreeze/run, with
 * the native SDK's own LIST of requests played after its source (Native.cs). By hand; needs the .NET SDK and a checkout of the package's source (see push-run.mjs):
 *   node scripts/pins-pushfix/account-run.mjs [--root <tree>] [--sdk <checkout>]
 * Each way is a row of processes on one disk: what a process has not stored is gone at its end, as on a phone. The question of every way: does the account that
 * is on the phone get its push, and does nobody else?
 * LIMITS: the server and the native SDK are stand-ins; the real server's answer, Google's token and the time that Android gives a process are not run here. The look of
 * the sign-off comes after 0.6 s here, not after 30 s (one number of PushSignOffRules.cs is changed in the copy that is built). The iPhone's file is not run.
 * The SDK keeps its state first and its request a moment later (here some ms too): a sign-off whose process ends just between the two is not run. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const root = resolve(arg('--root') || join(here, '..', '..')), sdk = resolve(arg('--sdk') || join(root, '..', 'OneSignal-DotNet-SDK'));
const want = (/Include="OneSignalSDK\.DotNet" Version="([^"]+)"/.exec(readFileSync(join(root, 'Spixi/Spixi.csproj'), 'utf8')) || [])[1];
const nuspec = join(sdk, 'OneSignalSDK.DotNet.nuspec'), have = existsSync(nuspec) ? (/<version>([^<]+)</.exec(readFileSync(nuspec, 'utf8')) || [])[1] : null;
if (have !== want) { console.log(`ACCOUNTRUN SKIPPED — ${sdk} holds ${have || 'no checkout'}, Spixi.csproj names ${want}. NOT passed.`); process.exit(3); }
const work = mkdtempSync(join(tmpdir(), 'accountrun-')), end = (c) => { rmSync(work, { recursive: true, force: true }); process.exit(c); };
cpSync(join(here, '..', 'pins-pushfreeze', 'run'), join(work, 'src'), { recursive: true });
const rules = join(root, 'Spixi/Utils/PushSignOffRules.cs'), LOOK = 'LookMs = 30000;', text = readFileSync(rules, 'utf8');
if (text.split(LOOK).length !== 2) { console.log('ACCOUNTRUN the number LookMs was not found'); end(1); }
mkdirSync(join(work, 'rules')); writeFileSync(join(work, 'rules', 'PushSignOffRules.cs'), text.replace(LOOK, 'LookMs = 600;'));
const mk = spawnSync('dotnet', ['build', join(work, 'src'), '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:SdkRoot=' + sdk, '-p:SignOffRules=' + join(work, 'rules', 'PushSignOffRules.cs')], { encoding: 'utf8', cwd: work });
if (mk.status !== 0) { console.log('ACCOUNTRUN build failed\n' + (mk.stdout || '').split('\n').filter((l) => /error/.test(l)).slice(0, 12).join('\n')); end(1); }
let pass = 0, disks = 0; const bad = [];
const only = arg('--only');
/* one way: its processes, each a text of steps; `want` = what the lines of all of them must say */
const way = (name, processes, expected) => {
  if (only && !name.startsWith(only)) return;
  const disk = join(work, 'disk' + disks++); mkdirSync(disk); const seen = {};
  for (const p of processes) {
    const r = spawnSync('dotnet', [join(work, 'bin', 'run.dll'), 'account', '--disk', disk, ...p.trim().split(/\s+/)], { encoding: 'utf8' });
    for (const m of r.stdout.matchAll(/^RESULT ([^=]+)=(.*)$/gm)) seen[m[1]] = m[2].trim();
    if (r.status !== 0) seen['exit'] = r.status + ' ' + r.stderr.slice(0, 400);
  }
  if (arg('--show')) console.log(name, JSON.stringify(seen, null, 1));
  if ('exit' in seen) expected = { exit: 'none', ...expected };
  for (const [k, v] of Object.entries(expected)) { if (seen[k] === v) pass++; else { bad.push(name + ' ' + k); console.log(`RED ${name} · ${k} = ${seen[k]} (expected ${v})`); } }
};
const GONE = '/no', LOOKED = 'wait:1500';
/* No account: the SDK does not start, whatever comes. */
way('new install, no account', ['app wait:300 say:a', 'app late:none wait:200 say:b'], { aStarted: 'False', bStarted: 'False', 'late:none': 'shown' });
way('the first account of the process', ['app create:A wait:900 send:A say:a'], { 'send:A': 'shown', aStarted: 'True', aCalls: 'Paused=True,ConsentGiven=True,AddTag ixi=A', aServer: 'A/yes' });
way('a start with an account', ['app create:A wait:900 end', 'app wait:300 say:a late:friend open:A wait:600 send:A say:b'], { aStarted: 'True', 'late:friend': 'shown', 'send:A': 'shown', bMarks: 'False/False/False' });
/* (b) the next account gets its push */
way('delete, then a new account in the same run', ['app create:A wait:900 wipe create:B wait:900 send:A send:B say:b'], { 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes' });
way('delete, the sign-off is through, then a new account in the same run', [`app create:A wait:900 wipe ${LOOKED} say:a create:B wait:900 send:A send:B say:b`], { aServer: GONE, aConsent: 'False', aMarks: 'True/True/False', 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes', bConsent: 'True' });
way('delete, close, a new account in the next run', [`app create:A wait:900 wipe ${LOOKED} end`, 'app wait:300 say:a create:B wait:900 send:A send:B say:b', 'app open:B wait:900 send:B say:c', 'app open:B wait:900 say:d'], { aStarted: 'False', 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes', cCalls: 'Paused=True,ConsentGiven=True,RemoveTag ixi,AddTag ixi=B,OptIn', cMarks: 'False/False/False', dCalls: 'Paused=True,ConsentGiven=True,AddTag ixi=B' });
way('delete, then the SAME account is restored in the same run', [`app create:A wait:900 wipe ${LOOKED} create:A wait:900 send:A say:b`], { 'send:A': 'shown', bServer: 'A/yes' });
way('delete, then the SAME account at once', ['app create:A wait:900 wipe create:A wait:900 send:A say:b'], { 'send:A': 'shown', bServer: 'A/yes' });
way('delete, then the SAME account in the next run', [`app create:A wait:900 wipe ${LOOKED} end`, 'app create:A wait:900 send:A say:b'], { 'send:A': 'shown', bServer: 'A/yes' });
way('three accounts, two deletes in one run', ['app create:A wait:900 wipe wait:100 create:B wait:300 wipe wait:100 create:C wait:1500 send:A send:B send:C say:c'], { 'send:A': 'not sent', 'send:B': 'not sent', 'send:C': 'shown', cServer: 'C/yes', cConsent: 'True' });
way('two deletes in one run, no account after', [`app create:A wait:900 wipe wait:300 create:B wait:900 wipe ${LOOKED} ${LOOKED} say:c`], { cServer: GONE, cConsent: 'False', cMarks: 'True/True/False' });
way('the process dies right after the new account', ['app create:A wait:900 line:off wipe wait:900 create:B end', 'app open:B wait:1200 send:A send:B say:b', 'app open:B wait:900 say:c'], { 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes', cMarks: 'False/False/False' });
way('a wipe that ends before its last step: the phone is out and no mark says so', [`grant:no answer:no app create:A wait:900 wipe ${LOOKED} create:B wait:600 wipe:half end`, 'grant:yes app create:C wait:900 send:C say:c'], { 'send:C': 'shown', cServer: 'C/yes' });
/* (a) an open sign-off */
way('delete with no line, then the line comes', [`app create:A wait:900 line:off wipe ${LOOKED} say:a line:on ${LOOKED} say:b`], { wipeMs: 'quick', aServer: 'A/yes', aConsent: 'True', aMarks: 'True/True/True', bServer: GONE, bConsent: 'False', bMarks: 'True/True/False' });
way('delete with no line, close, the next start sends it with no account', ['app create:A wait:900 line:off wipe wait:300 say:a end', `app ${LOOKED} say:b`, 'app wait:400 say:c'], { aServer: 'A/yes', bStarted: 'True', bServer: GONE, bConsent: 'False', cStarted: 'False' });
way('delete, the process dies soon after', ['app create:A wait:900 wipe wait:100 end', `app ${LOOKED} ${LOOKED} say:b`], { bServer: GONE, bMarks: 'True/True/False' });
way('delete with no line, a new account, then the line comes', ['app create:A wait:900 line:off wipe wait:900 create:B wait:900 say:a line:on wait:1200 send:A send:B say:b'], { aServer: 'A/yes', 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes', bConsent: 'True' });
way('delete with no line, close, a new account with no line, close, then the line comes', ['app create:A wait:900 line:off wipe wait:900 end', 'line:off app wait:300 create:B wait:900 end', 'app open:B wait:1200 send:A send:B say:b'], { 'send:A': 'not sent', 'send:B': 'shown', bServer: 'B/yes' });
way('an account that was never online is deleted', ['line:off app create:A wait:300 wipe wait:900 say:a line:on wait:2000 say:b'], { aServer: '/', bServer: GONE, bConsent: 'False' });
way('the node starts again and again', ['app create:A wait:900 node:A node:A wait:600 say:a send:A'], { 'send:A': 'shown', aServer: 'A/yes', aSent: '2', aAsked: '0' });
/* (c) the second lock */
way('with no account a push that was under way shows nothing', ['app create:A wait:600 row row wipe wait:50 say:a late:friend late:none say:b', 'app late:friend wait:100 say:c'], { aRows: '0', 'late:friend': 'hidden', 'late:none': 'hidden', bRows: '0', cRows: '0' });
way('the mark cannot be read: the push is shown', [`app create:A wait:600 wipe ${LOOKED} end`, 'app broken:yes late:friend'], { 'late:friend': 'shown' });
way('the account is back: the push is shown at once', ['app create:A wait:600 wipe wait:300 end', 'app create:A late:friend'], { 'late:friend': 'shown' });
/* the permission: our question, one time; never the screen of the SDK */
way('the permission is granted at the question', ['grant:no app create:A wait:900 say:a send:A node:A wait:300 say:b'], { aAsked: '1', aScreen: '0', 'send:A': 'shown', bAsked: '1' });
way('the permission is refused, and given later in the settings', ['grant:no answer:no app create:A wait:900 say:a send:A grant:yes wait:900 send:A say:b'], { aAsked: '1', aScreen: '0', 'send:A': 'shown', bScreen: '0' });
way('no question while something lies over our page', ['grant:no focus:no app create:A wait:1500 say:a focus:yes wait:1500 say:b'], { aAsked: '0', bAsked: '1' });
way('delete, a new account, the permission is still refused and comes later', [`grant:no answer:no app create:A wait:900 wipe ${LOOKED} create:B wait:900 say:a grant:yes wait:900 send:B say:b`], { aScreen: '0', aAsked: '1', 'send:B': 'shown', bServer: 'B/yes', bScreen: '0' });
/* what a push may show */
way('no readable sender: our own words, one row', ['app create:A wait:300 late:none late:!wrong say:a'], { 'late:none': 'shown', 'late:!wrong': 'shown', aText: 'New Message' });
way('no words and no sender: nothing, as the SDK does with it', ['app create:A wait:300 late:wordless say:a'], { 'late:wordless': 'sdk-row', aRows: '0' });
way('a page of the provider is closed', ['app create:A wait:600 page wait:200 say:a'], { aCalls: 'Paused=True,ConsentGiven=True,AddTag ixi=A,Paused=True' });
console.log(`ACCOUNTRUN pass=${pass} fail=${bad.length} (package ${want})`);
end(bad.length ? 1 : 0);
