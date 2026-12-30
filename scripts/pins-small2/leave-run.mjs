/* small2 — leaving the app, the stop of the node and Delete account while the push server does not answer or answers late, with the REAL Ixian-Core (the fetch, the message files, the
 * storages, the queue) over HTTP against a stand-in server, and the app's real text: the two loops, the price request, pause, resume and stop of Node.cs, the gate of
 * StreamProcessor.receiveData, ArrivalGuard.cs, CoreMessageWriter.cs. By hand:
 *   node scripts/pins-small2/leave-run.mjs [--root <tree>] [--libs <folder>]       one line for each case; exit 1 when a case is not as it must be. A tree from before the batch
 *                                                                               builds too: there the cases are WRONG and the controls are ok
 *   --libs as in ../pins-revfix13/pay-run.mjs
 * LIMITS: what the app does with a message after Core is a stand-in (Core's own addMessageWithType and the note of the guard); the steps of Delete account that touch Core stand here in
 * their order; the end of the process by the system is a look at the disk at the moment when the server forgets the message; no phone. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? resolve(args.splice(i, 2)[1]) : ''; };
const root = opt('--root') || resolve(here, '..', '..'), libs = opt('--libs'), core = resolve(root, '..', 'Ixian-Core'), work = mkdtempSync(join(tmpdir(), 'leaverun-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
const cut = (t, sig) => { const i = t.indexOf(sig); if (i < 0 || t.indexOf(sig, i + 1) >= 0) throw new Error('not one time: ' + sig); return t.slice(i, t.indexOf('\n        }\n', i) + 11); };
const line = (t, re) => t.match(re).join('\n') + '\n';
mkdirSync(join(work, 'src', 'gen'), { recursive: true });
cpSync(join(here, 'leave'), join(work, 'src'), { recursive: true });
const node = text('Spixi/Meta/Node.cs'), GATE = 'Spixi/Network/StreamProcessor.PushServer.cs', limit = existsSync(join(root, GATE)), sp = limit ? text(GATE) : '';
const using = 'using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Net.Http; using System.Text; using System.Threading; using System.Threading.Tasks; using IXICore; using IXICore.Activity; using IXICore.Meta; using IXICore.Network; using IXICore.RegNames; using IXICore.Streaming; using IXICore.Utils; using Newtonsoft.Json; using Newtonsoft.Json.Linq; using SPIXI.Meta;\n';
/* the loops are counted from outside: the cut body gets another name */
const loop = (sig, name) => { const b = cut(node, sig + ' ' + name + '(CancellationToken ct)'); const as = /async Task/.test(sig);
  return b.replace(name + '(', name + 'Body(').replace('OperatingSystem.IsAndroid()', 'true') + (as ? `static async Task ${name}(CancellationToken ct) { Bench.loopIn("${name}"); try { await ${name}Body(ct); } finally { Bench.loopOut("${name}"); } }\n` : `static void ${name}(CancellationToken ct) { ${name}Body(ct); }\n`); };
const kind = limit ? 'static private async Task' : 'static public async void';
writeFileSync(join(work, 'src', 'gen', 'Cut.cs'), using + 'namespace SPIXI.Meta { partial class Node {\n'
  + line(node, /^ {8}private static (?:CancellationTokenSource|Task)\??.*$|^ {8}private const int LOOP_END_MS.*$|^ {8}private static long lastPriceUpdate.*$|^ {8}internal (?:static readonly object pushFetchLock|const int PUSH_FETCH_TRY_MS).*$/gm)
  + (limit ? line(node, /^ {8}(?:private static volatile int stops|\[ThreadStatic\] private static int fetchStops|internal static bool fetchIsOfThisRun).*$/gm) + cut(node, 'internal static bool fetchMayBegin()') : '')
  + 'public const bool keepsRow = ' + /catch \(Exception\) \{ CoreMessageWriter\.arrivals\.markDirty\(wallet_address\.ToString\(\), channel\); throw; \}/.test(node) + ';\n'
  + loop(kind, 'mainLoop') + loop(kind, 'updateUILoop') + cut(node, 'private static void updateIxiPrice(') + cut(node, 'static private void stop()') + cut(node, 'public static void pause()') + cut(node, 'public static void resume()') + '} }\n'
  + 'namespace SPIXI { partial class StreamProcessor {\n' + (limit ? cut(sp, 'public override ReceiveDataResponse? receiveData(') + line(sp, /^ {8}internal bool takesMessages.*$/m) + cut(sp, 'private void keepOnServerWhenStopped()') : 'public override ReceiveDataResponse? receiveData(byte[] b, RemoteEndpoint e, bool f = true, bool a = true) => receive(b, e, f, a);\n') + '} }\n'
  + 'static partial class PushLane {\n' + cut(text('Spixi/Platforms/Android/SPushService.cs'), 'private static PushAction decidePushUncached(') + '}\n'
  + 'namespace SPIXI.Meta { static class SNotificationPrefs {\n' + cut(text('Spixi/Meta/SNotificationPrefs.cs'), 'public static int notificationIdFor(') + cut(text('Spixi/Meta/SNotificationPrefs.cs'), 'public static Address? pushSender(') + (/^ {8}public static DateTime fetchedAt.*$/m.exec(text('Spixi/Meta/SNotificationPrefs.cs')) || [''])[0] + '\n} }\n');
const b = spawnSync('dotnet', ['build', join(work, 'src'), '-c', 'Release', '-v', 'q', '-o', join(work, 'bin'), '-p:SpixiRoot=' + root, '-p:CoreRoot=' + core, '-p:LibDir=' + libs, '-p:Limit=' + limit], { encoding: 'utf8', cwd: work });
if (b.status !== 0) { console.log('LEAVERUN build failed\n' + [...new Set((b.stdout + b.stderr).split('\n').filter((l) => /error/.test(l)))].slice(0, 30).join('\n')); process.exit(2); }
const env = { ...process.env }; for (const k of Object.keys(env)) if (/_proxy$/i.test(k)) delete env[k];   // the server is on this machine
const r = spawnSync('dotnet', [join(work, 'bin', 'run.dll'), ...args], { encoding: 'utf8', cwd: work, timeout: 600000, env });
console.log((r.stdout || '').trim() + (r.status > 1 || r.status === null ? '\n' + (r.stderr || '').slice(-1500) : ''));
process.exit(r.status === 0 ? 0 : 1);
