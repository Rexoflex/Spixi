/* revfix7 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix7/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (all green). Then per break: ONE replacement in ONE
 * file (`find` stands exactly once), the run, the file put back. The red rows of a-cs AND their failing keys are exactly `pins`; the red tests of
 * MiniAppBridgeTests are exactly `csh` and no other test is red; `run` = bridge-run.mjs is red by a row or a line that differs, not by a build error.
 * Exit 1 unless the control and every break are as planned. LIMIT: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const A = 'Spixi/Platforms/Android/WebViewRenderer.cs', I = 'Spixi/Platforms/iOS/iOSWebViewHandler.cs', R = 'Spixi/Utils/MiniAppBridgeRules.cs', P = 'Spixi/Pages/MiniApps/MiniAppPage.xaml.cs';
const BREAKS = [
  { id: 'r1', file: R, why: 'the main page is not heard either', find: 'miniApp && !fromMainPage && ', replace: 'miniApp && ', pins: { m4: ['rule'] }, csh: ['main_page_is_heard'], run: true },
  { id: 'r2', file: R, why: 'our own pages are asked too', find: 'miniApp && !fromMainPage', replace: '!fromMainPage', pins: { m4: ['rule'] }, csh: ['other_web_views_are_not_asked'], run: true },
  { id: 'r3', file: R, why: 'the rule is off', find: 'miniApp && !fromMainPage && url', replace: 'false && miniApp && !fromMainPage && url', pins: {}, csh: ['only_a_local_file_goes_on'], run: true },
  { id: 'r4', file: R, why: 'more than a local file goes on', find: 'StartsWith("file:"', replace: 'StartsWith("file"', pins: { m4: ['rule'] }, csh: ['only_a_local_file_goes_on'] },
  { id: 'r5', file: R, why: 'a local file of a mini app no longer loads', find: ' && url?.StartsWith("file:", StringComparison.OrdinalIgnoreCase) != true;', replace: ';', pins: { m4: ['rule'] }, csh: ['a_local_file_stays_a_local_file', 'only_a_local_file_goes_on'], run: true },
  { id: 'a1', file: A, why: 'Android: one input of the rule is a constant', find: 'request?.IsForMainFrame == true', replace: 'true', pins: { m1: ['body'] }, run: true },
  { id: 'a2', file: A, why: 'Android: refused, but the navigation goes on', find: '            _refusedLogged = true;\n            return true;', replace: '            _refusedLogged = true;', pins: { m1: ['body'] }, run: true },
  { id: 'a3', file: A, why: 'Android: every other navigation is lost: no event for our own pages', find: 'return base.ShouldOverrideUrlLoading(view, request);', replace: 'return false;', pins: { m1: ['body'], m3: ['round'] }, run: true },
  { id: 'a4', file: A, why: 'Android: the marker is not read', find: 'isMiniAppMarker(_renderer?.Element?.ClassId)', replace: 'isMiniAppMarker(null)', pins: { m1: ['body'] }, run: true },
  { id: 'a5', file: A, why: 'Android: more than one line per WebView', find: 'if (!_refusedLogged) Logging', replace: 'Logging', pins: { m1: ['body'] }, run: true },
  { id: 'i1', file: I, why: 'iPhone and Mac: the first half of the test is gone', find: 'fromMainPage = navigationAction.TargetFrame?.MainFrame == true && ', replace: 'fromMainPage = ', pins: { m2: ['body'] }, run: true },
  { id: 'i2', file: I, why: 'iPhone and Mac: the second half of the test is gone', find: 'fromMainPage = navigationAction.TargetFrame?.MainFrame == true && navigationAction.SourceFrame?.MainFrame == true;', replace: 'fromMainPage = navigationAction.TargetFrame?.MainFrame == true;', pins: { m2: ['body'] }, run: true },
  { id: 'i3', file: I, why: 'iPhone and Mac: null is taken as true', find: 'navigationAction.TargetFrame?.MainFrame == true && navigationAction.SourceFrame?.MainFrame == true;', replace: 'navigationAction.TargetFrame?.MainFrame != false && navigationAction.SourceFrame?.MainFrame != false;', pins: { m2: ['body'] }, run: true },
  { id: 'i4', file: I, why: 'iPhone and Mac: the event is raised first', find: '                bool fromMainPage =', replace: '                base.DecidePolicy(webView, navigationAction, decide);\n                bool fromMainPage =', pins: { m2: ['oneBase'], m3: ['round'] }, run: true },
  { id: 'i5', file: I, why: 'iPhone and Mac: WebKit gets no answer', find: '                    decide(WKNavigationActionPolicy.Cancel);\n                    if (!_refusedLogged)', replace: '                    if (!_refusedLogged)', pins: { m2: ['body'] }, run: true },
  { id: 'a6', file: A, why: 'Android: the WebView gets a class of its own that does not ask', find: 'public class SpixiWebview(Context context)', replace: 'public class OtherClient(SpixiWebviewRenderer2 r) : SpixiWebViewClient(r) { public override bool ShouldOverrideUrlLoading(AWebView? view, IWebResourceRequest? request) => ShouldOverrideUrlLoading(view, request.Url.ToString()); }\n\npublic class SpixiWebview(Context context)', pins: { m1: ['one'], m3: ['round'] } },
  { id: 'i6', file: I, why: 'iPhone and Mac: a second way to the base method', find: '        static bool isAsciiAlnum(string s)', replace: '        void other(WKWebView w, WKNavigationAction a, Action<WKNavigationActionPolicy> d) => base.DecidePolicy(w, a, d);\n\n        static bool isAsciiAlnum(string s)', pins: { m3: ['round'] } },
  { id: 'i8', file: I, why: 'iPhone and Mac: the log line never comes', find: '                bool fromMainPage =', replace: '                _refusedLogged = true;\n                bool fromMainPage =', pins: { m2: ['logOnce'] }, run: true },
  { id: 'i7', file: I, why: 'iPhone and Mac: a tapped link of our own pages is lost', find: '                bool fromMainPage =', replace: '                if (navigationAction.NavigationType == WKNavigationType.LinkActivated) { decide(WKNavigationActionPolicy.Cancel); return; }\n                bool fromMainPage =', pins: {}, run: true },
  { id: 'p1', file: P, why: 'the page lets another scheme go on', find: 'StartsWith("file:", StringComparison.OrdinalIgnoreCase)', replace: 'StartsWith("f", StringComparison.OrdinalIgnoreCase)', pins: { m4: ['page'] } },
  { id: 'f1', file: 'Spixi/Resources/Raw/html/chat.html', why: 'a page of ours gets a frame', find: '</body>', replace: '<iframe></iframe></body>', pins: { m5: ['none'] } },
  { id: 'f2', file: 'src/bridge/native.js', why: 'a script of ours makes a frame', find: null, replace: "\ndocument.createElement('iframe');\n", pins: { m5: ['none'] } },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix7-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix7/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix7 (\w\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('MiniAppBridgeTests.', '')).sort(); };
/* the runner of the TREE (it reads the base commit there) over the COPY */
const exec = () => { const out = run([join(tree, 'scripts/pins-revfix7/bridge-run.mjs'), '--root', copy]);
  if (/error CS|no class|Error:/.test(out) || !/red=\d/.test(out)) return 'BUILD ERROR ' + out.slice(0, 300);
  const reds = Number((/red=(\d+)/.exec(out) || [0, -1])[1]), same = /SAME AS BEFORE: (\d+) of (\d+)/.exec(out) || [0, 0, 1];
  return reds === 0 && same[1] === same[2] ? 'green' : 'red rows ' + reds + ', other lines ' + (same[2] - same[1]); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh(), c2 = exec();
if (!same(c0, {}) || !same(c1, []) || c2 !== 'green') { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1) + c2); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), old = readFileSync(at, 'utf8');
  if (b.find !== null && old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  writeFileSync(at, b.find === null ? old + b.replace : old.replace(b.find, () => b.replace));
  const p = order(pins()), k = b.csh ? csh() : [], x = b.run ? exec() : '';
  writeFileSync(at, old);
  const good = same(p, order(b.pins)) && same(k, b.csh || []) && (!b.run || !/^green|BUILD/.test(x));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (b.csh ? ' csh ' + JSON.stringify(k) : '') + (b.run ? ' run ' + x : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
