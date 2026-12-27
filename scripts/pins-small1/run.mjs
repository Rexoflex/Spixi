/* small1 — two runs of the app's own text, cut out of its files, by hand (they need the .NET SDK; the pins of the smoke are a-cs.mjs):
 *   node scripts/pins-small1/run.mjs [--root <tree>] theme                      the head of MainActivity.OnCreate and the theme handler of App.xaml.cs over a small model of MAUI
 *   node scripts/pins-small1/run.mjs [--root <tree>] proof [--libs <folder>]    the case pitData2 of NetworkProtocol.cs and ProofStart.cs with the REAL Ixian-Core (beside the tree)
 * --libs: as scripts/pins-syncfix/sync-run.mjs. Exit 0 = every line is ok.
 * LIMITS: theme/Model.cs says what MAUI 10.0.71 does (read in its source: Application.cs 210-305 and 565, AppHostBuilderExtensions.Android.cs 65-78), it is not MAUI and not a phone: it
 * gives each page its view at once (in MAUI the page on top gets one when the activity starts, and a page under it when it comes back); the colour of the system bars and a flash are for the walk. proof: the packets are made by the code that a node uses (PrefixInclusionTree.getMinimumTreeTXList), without a network. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : ''; };
const root = resolve(opt('--root') || join(here, '..', '..')), libs = opt('--libs'), what = args[0];
if (what !== 'theme' && what !== 'proof') { console.log('usage: run.mjs [--root <tree>] theme | proof [--libs <folder>]'); process.exit(2); }
const text = (f) => readFileSync(join(root, f), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n');
/* the text from `from` to the first `to` after it, both one line that stands one time (`from`) */
const cut = (t, from, to) => { const i = t.indexOf(from), k = t.indexOf(to, i); if (i < 0 || k < 0 || t.indexOf(from, i + 1) >= 0) throw new Error('not one time: ' + from); return t.slice(i, k + to.length); };
const work = mkdtempSync(join(tmpdir(), 'small1-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
cpSync(join(here, what), work, { recursive: true });
mkdirSync(join(work, 'gen'));
if (what === 'theme') {
  const app = text('Spixi/App.xaml.cs'), act = text('Spixi/Platforms/Android/MainActivity.cs');
  writeFileSync(join(work, 'gen', 'Cut.cs'), 'using System; using IXICore.Meta; using Microsoft.Maui; using Microsoft.Maui.Controls; using SPIXI; using SPIXI.Lang;\n'
    + 'partial class App { static void wire() {\n' + cut(app, '            Current.RequestedThemeChanged += (s, a) =>\n', '\n            };\n') + '} }\n'
    + 'partial class MainActivity {\n' + cut(act, '    protected override void OnCreate(Bundle? bundle)\n', '        base.OnCreate(bundle);\n') + '} }\n');
} else {
  const np = text('Spixi/Network/NetworkProtocol.cs');
  writeFileSync(join(work, 'gen', 'Cut.cs'), 'using System; using IXICore; using IXICore.Meta; using IXICore.Network; using SPIXI;\n'
    + 'static class Handler { public static void pitData2(byte[] data, RemoteEndpoint endpoint) { switch (ProtocolMessageCode.pitData2) {\n' + cut(np, '                    case ProtocolMessageCode.pitData2:\n', '\n                        break;\n') + '} } }\n');
}
const r = spawnSync('dotnet', ['run', '--project', work, '-c', 'Release', '-p:SpixiRoot=' + root, '-p:CoreRoot=' + resolve(root, '..', 'Ixian-Core'), '-p:LibDir=' + (libs && resolve(libs))], { encoding: 'utf8', cwd: work, maxBuffer: 1 << 28 });
const lines = (r.stdout + r.stderr).split('\n').filter((l) => /^(ok|RED|RESULT|TIME)\b|error/.test(l));
console.log([...new Set(lines)].slice(0, 40).join('\n'));
process.exitCode = r.status === 0 && /RESULT .* red=0/.test(r.stdout) ? 0 : 1;
