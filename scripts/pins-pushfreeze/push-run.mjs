/* pushfreeze — runs the REAL SPushService.cs, SNotificationServiceExtension.cs and PushWorker.cs with the REAL managed source of the OneSignal package (its
 * Core, OneSignal.cs and the Android wrapper) over stand-ins for Android, MAUI and the NATIVE SDK. By hand; needs the .NET SDK and a checkout of the package's source:
 *   git clone --branch <version of Spixi.csproj> https://github.com/OneSignal/OneSignal-DotNet-SDK ../OneSignal-DotNet-SDK
 *   node scripts/pins-pushfreeze/push-run.mjs [--root <tree>] [--sdk <checkout>]
 * The native stand-in waits where OneSignalImp.kt waits: each getter of a service until the native start is done, without a limit; InitWithContext, the
 * consent setters and the debug manager do not wait. The ways:
 *   never    the native start never ends: the Application, the start of the node under its lock and 200 ticks of the home page end at once; a push to a killed
 *            app still gets our row through the service extension; the log says one time that push waits; the main thread named only the three early calls.
 *   noscreen the process that Android starts for a job or a push, with no page: the Application ends at once, a push has our row. With the app lock on nobody
 *            asks for consent, the permission or the tag; with it off (`noscreen node`) the node starts at the same time as the Application's own call, and the order is right.
 *   busy     the start is long done, then the line dies and the SDK's web requests hold its pool: the ticks and a new start of the node end at once, our two push
 *            handlers do not wait (called by hand: the real SDK calls them on a thread of that pool), and the calls run in their order when the pool is free.
 *   answers  it ends later: every other call came in the order of today, on one thread, one sweep for all the ticks; the two handlers work, once.
 *   retry    the native start fails one time: the start of the node tries again, and no handler is attached two times.
 *   switch   the Settings switch while the native start waits: a tap returns at once, consent before the opt-out and before the opt-in.
 * On a tree from before the worker `never` and `busy` end with "frozen" (exit 3): that is the fault.
 * LIMITS: the native SDK, Android and the .NET binding are stand-ins: what the native part does after a call, its receiver and its threads are read, not run. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const root = resolve(arg('--root') || join(here, '..', '..')), sdk = resolve(arg('--sdk') || join(root, '..', 'OneSignal-DotNet-SDK'));
const want = (/Include="OneSignalSDK\.DotNet" Version="([^"]+)"/.exec(readFileSync(join(root, 'Spixi/Spixi.csproj'), 'utf8')) || [])[1];
const nuspec = join(sdk, 'OneSignalSDK.DotNet.nuspec'), have = existsSync(nuspec) ? (/<version>([^<]+)</.exec(readFileSync(nuspec, 'utf8')) || [])[1] : null;
if (have !== want) { console.log(`PUSHRUN SKIPPED — ${sdk} holds ${have || 'no checkout'}, Spixi.csproj names ${want}. NOT passed.`); process.exit(3); }
const work = mkdtempSync(join(tmpdir(), 'pushrun-')), end = (c) => { rmSync(work, { recursive: true, force: true }); process.exit(c); };
cpSync(join(here, 'run'), join(work, 'src'), { recursive: true });
const mk = spawnSync('dotnet', ['build', join(work, 'src'), '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:SdkRoot=' + sdk], { encoding: 'utf8', cwd: work });
if (mk.status !== 0) { console.log('PUSHRUN build failed\n' + (mk.stdout || '').split('\n').filter((l) => /error/.test(l)).slice(0, 12).join('\n')); end(1); }
let pass = 0; const bad = [];
const ok = (n, c, more) => { if (c) pass++; else { bad.push(n); console.log('RED ' + n + ' — ' + more); } };
const run = (way) => { const r = spawnSync('dotnet', [join(work, 'bin', 'run.dll'), ...way.split(' ')], { encoding: 'utf8' }); const v = Object.fromEntries([...r.stdout.matchAll(/^RESULT (\w+)=(.*)$/gm)].map((m) => [m[1], m[2]])); ok(way + ' ends', r.status === 0, 'exit ' + r.status + ' ' + JSON.stringify(v) + (r.stderr || '').slice(0, 600)); return v; };
const EARLY = 'LogLevel,AlertLevel,ConsentRequired=True', LISTEN = 'User.AddObserver,PushSubscription.AddObserver,AddPermissionObserver,AddForegroundLifecycleListener,Notifications.AddClickListener,InAppMessages.AddClickListener,InAppMessages.AddLifecycleListener,Paused=True';
const NODE = 'ConsentGiven=True,AddTag ixi=addr', is = (n, a, b) => ok(n, a === b, `${a} (expected ${b})`), quick = (n, v) => ok(n, Number(v) < 1000, v + ' ms');

const n = run('never');
quick('never: the Application', n.app); quick('never: the start of the node', n.start); quick('never: 200 ticks', n.ticks); quick('never: the lock is free', n.lock); quick('never: a push to a killed app', n.push);
is('never: that push has our row', n.row + ' ' + n.discarded, '1 True'); is('never: the main thread', n.byMain, EARLY); is('never: one late line', n.late, '1'); is('never: nothing before the start', n.order, `${EARLY},${EARLY},InitWithContext`);
for (const [way, first, later] of [['noscreen', EARLY + ',' + EARLY, ''], ['noscreen node', EARLY, ',' + NODE]]) {
  const j = run(way);
  quick(way + ': the Application', j.app); quick(way + ': a push', j.push); is(way + ': our row', j.row, '1');
  if (way === 'noscreen') { is(way + ': the main thread', j.byMain, EARLY); is(way + ': the line gives no answer', j.before, `${first},InitWithContext`); is(way + ': later', j.order, `${first},InitWithContext,${LISTEN}${later}`); }
  else {   // two threads begin at the same time: who sets the three early calls first is open, what follows is not
    is(way + ': the main thread', String(j.byMain).split(',').filter((c) => c && !EARLY.split(',').includes(c)).join(), ''); is(way + ': consent before the start', /ConsentRequired=True.*InitWithContext$/.test(j.before), true);
    is(way + ': later', String(j.order).slice(String(j.order).indexOf('InitWithContext')), `InitWithContext,${LISTEN}${later}`);
  }
}
const b = run('busy');
quick('busy: 200 ticks', b.ticks); quick('busy: a new start of the node', b.start); quick('busy: a push', b.push); is('busy: our rows, from the extension and from the handler in the app', b.rows, '2'); is('busy: nothing passes the pool', b.held, '0');
ok('busy: the order after it', /^ClearAllNotifications(,ClearAllNotifications)?(,ConsentGiven=True)?(,ClearAllNotifications)?,AddTag ixi=addr$/.test(b.order), b.order); is('busy: the main thread', b.byMain, EARLY);   // one sweep that began, one that waits; the question was done at the first start
const a = run('answers');
is('answers: the order', a.order, `${EARLY},${EARLY},InitWithContext,${LISTEN},${NODE},ClearAllNotifications`); is('answers: one thread', a.threads, '1'); is('answers: the main thread', a.byMain, EARLY); is('answers: each handler once', a.listeners, '1/1');
is('answers: shown by us, muted, no sender', a.display, 'True/True/True'); is('answers: two rows', a.rows, '2'); is('answers: a tap opens', a.opened, '1');
const r = run('retry');
is('retry: the order', r.order, `${EARLY},${EARLY},InitWithContext,User!,${EARLY},InitWithContext,${LISTEN},${NODE}`); is('retry: each handler once', r.listeners + ' ' + r.rows, '1/1 1');
const s = run('switch');
quick('switch: a tap', s.taps); is('switch: consent before opt-out and opt-in', s.order, 'ConsentRequired=True,ConsentRequired=True,ConsentGiven=False,ConsentGiven=False,OptOut,ConsentGiven=True,OptIn'); is('switch: the main thread', s.byMain, EARLY);
console.log(`PUSHRUN pass=${pass} fail=${bad.length} (package ${want})`);
end(bad.length ? 1 : 0);
