/* revfix15 — the network part of Delete account with the REAL Ixian-Core: the step of SettingsPage.wipeEverything that pauses the client managers, then the network lines of Node.stop, then
 * the end of Main. The process must end by itself: it does only when no foreground thread is left. The app's lines are cut out of the tree. By hand, on Linux:
 *   node scripts/pins-revfix15/wipe-net-run.mjs [--root <tree>]      (needs the .NET SDK, and Ixian-Core beside the repo); one line for each case, exit 1 when one is not as it must be
 * The last run is a control: a process with one thread that stays does not end.
 * LIMITS: no relay is connected, and the other parts of Node.stop are not here; no window. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), i = process.argv.indexOf('--root'), root = i > 0 ? resolve(process.argv[i + 1]) : resolve(here, '..', '..');
const core = resolve(root, '..', 'Ixian-Core'), work = mkdtempSync(join(tmpdir(), 'wipenet-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
const part = (t, from, to) => { const a = t.indexOf(from), b = t.indexOf(to, a); if (a < 0 || b < 0 || t.indexOf(from, a + 1) >= 0) throw new Error('not one time: ' + from); return t.slice(a, b); };
const node = text('Spixi/Meta/Node.cs'), fakes = readFileSync(join(here, '../pins-revfix3/flow/Fakes.cs'), 'utf8').replace(/\r\n/g, '\n');
cpSync(join(here, 'wipenet'), join(work, 'src'), { recursive: true }); mkdirSync(join(work, 'src', 'gen'));
writeFileSync(join(work, 'src', 'gen', 'Core.cs'), fakes.slice(0, fakes.indexOf('\n}\n', fakes.indexOf('\nnamespace IXICore\n')) + 3));   // the crypto and the port mapping of Core with what .NET has
writeFileSync(join(work, 'src', 'gen', 'Cut.cs'), 'using System; using IXICore; using IXICore.Meta; using IXICore.Network;\nnamespace SPIXI.Meta { partial class Node {\n'
  + 'public static void wipeNetwork() {\n' + part(text('Spixi/Pages/Settings/SettingsPage.xaml.cs'), '            // 1. stop everything that holds files open', '            try { IxianHandler.shutdown(); }') + '}\n'
  + 'static void stopNetwork() {\n' + part(node, '                // Stop everything network related\n', '                UpdateVerify.stop();') + '}\n'
  + 'public static void resumeNetwork() {\n' + part(node, '            // Delete account pauses the client managers', '            // Start the s2 client manager') + '}\n} }\n');
const b = spawnSync('dotnet', ['build', join(work, 'src'), '-v', 'q', '-o', join(work, 'bin'), '-p:CoreRoot=' + core], { encoding: 'utf8', cwd: work });
if (b.status !== 0) { console.log('WIPENET build failed\n' + [...new Set((b.stdout + b.stderr).split('\n').filter((l) => /error/.test(l)))].slice(0, 20).join('\n')); process.exit(2); }
const run = (...more) => spawnSync('dotnet', [join(work, 'bin', 'run.dll'), ...more], { encoding: 'utf8', cwd: work, timeout: 15000, killSignal: 'SIGKILL' });
const r = run(), out = (r.stdout || '').split('\n').filter((l) => /^(ok|WRONG|END|Unhandled)/.test(l)), ends = r.status !== null && out.includes('END OF MAIN');
const c = run('thread'), stays = c.status === null && (c.stdout || '').includes('END OF MAIN');
console.log(out.join('\n') + '\n' + (ends ? 'ok    ' : 'WRONG ') + 'the process ends by itself after the wipe and the stop\n' + (stays ? 'ok    ' : 'WRONG ') + 'control: with a thread that stays it does not end');
const good = r.status === 0 && ends && stays; console.log('WIPENET ' + (good ? 'all as it must be' : 'WRONG ' + (r.stderr || '').slice(0, 600))); process.exit(good ? 0 : 1);
