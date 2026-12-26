/* revfix7 — runs the two REAL classes that the platform calls for a navigation, SpixiWebViewClient (Android) and SecureNavigationDelegate (iPhone, Mac),
 * over the stand-ins of bridge/Fakes.cs. By hand (it needs the .NET 10 SDK and, for the comparison, the base commit in the clone):
 *   node scripts/pins-revfix7/bridge-run.mjs [--root <tree>] [--no-base]
 *   1 a mini app: the rule, row by row.
 *   2 the lines of every WebView that is no mini app, and of the main page of a mini app, are EQUAL to a run over the code before the batch (BASE):
 *     the same events, in the same order, with the same answer.
 * Exit 1 on a red row, a different line or a build error. LIMIT: it proves the logic of the classes; that the platforms call them like the stand-ins do
 * is read in their sources and shown by the walk. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const BASE = '961ab2d4ebd6f4f05f89f781ce4ea6b3daa33cb5';
const here = dirname(fileURLToPath(import.meta.url)), i = process.argv.indexOf('--root');
const root = resolve(i > 0 ? process.argv[i + 1] : join(here, '..', '..'));
const A = 'Spixi/Platforms/Android/WebViewRenderer.cs', I = 'Spixi/Platforms/iOS/iOSWebViewHandler.cs';
/* from the class line to the closing brace at the class line's own indentation (both files are formatted so; a wrong cut does not compile) */
const cut = (t, head) => { const at = t.indexOf(head); if (at < 0) throw new Error('no class: ' + head); const ls = t.lastIndexOf('\n', at) + 1, end = t.indexOf('\n' + t.slice(ls, at) + '}\n', at); return t.slice(ls, end) + '\n' + t.slice(ls, at) + '}\n'; };
const client = (a, ios) => `using System; using System.Collections.Generic; using Foundation; using Microsoft.Maui.ApplicationModel; using Microsoft.Maui.Controls; using Microsoft.Maui.Handlers; using Microsoft.Maui.Platform; using WebKit; using IXICore.Meta; using SPIXI;
using Android.Webkit; using Android.Runtime; using AWebView = Android.Webkit.WebView; using WebView = Microsoft.Maui.Controls.WebView;
namespace Spixi.Platforms.Android.Renderers {\n${cut(a, 'public class SpixiWebViewClient : WebViewClient')}}\nnamespace Spixi.Platforms.iOS {\n${cut(ios, 'class SecureNavigationDelegate : MauiWebViewNavigationDelegate')}}\n`;
const run = (a, ios, args) => {
  const dir = mkdtempSync(join(tmpdir(), 'bridge-'));
  cpSync(join(here, 'bridge'), dir, { recursive: true });
  writeFileSync(join(dir, 'Client.cs'), client(a.replace(/\r\n/g, '\n'), ios.replace(/\r\n/g, '\n')));
  const r = spawnSync('dotnet', ['run', '--project', dir, '-p:SpixiUtils=' + join(root, 'Spixi', 'Utils'), '--', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  rmSync(dir, { recursive: true, force: true });
  return { code: r.status, lines: ((r.stdout || '') + (r.stderr || '')).split('\n') };
};
const now = run(readFileSync(join(root, A), 'utf8'), readFileSync(join(root, I), 'utf8'), ['--check']);
const show = [...now.lines.filter((l) => /RED|error CS|Unhandled/.test(l)).slice(0, 8), ...now.lines.filter((l) => /^BRIDGE/.test(l))];
let bad = now.code !== 0 || !now.lines.some((l) => /^BRIDGE rows=110 red=0$/.test(l)) ? 1 : 0;
console.log(show.join('\n'));
if (!process.argv.includes('--no-base')) {
  const old = (f) => { const r = spawnSync('git', ['show', BASE + ':' + f], { cwd: join(here, '..', '..'), encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error('the base commit is not in this clone: ' + BASE); return r.stdout.replace(/^\uFEFF/, ''); };
  const before = run(old(A), old(I), []);
  const same = (l) => /→/.test(l) && !/^[\w ]+\|miniapp\|(?!main page)/.test(l), a = before.lines.filter(same), b = now.lines.filter(same), diff = b.filter((l, k) => l !== a[k]);
  if (a.length !== 450 || b.length !== a.length || diff.length) bad = 1;
  console.log('SAME AS BEFORE: ' + (a.length - diff.length) + ' of ' + a.length + ' lines' + diff.slice(0, 5).map((l) => '\n  now: ' + l).join(''));
}
process.exit(bad);
