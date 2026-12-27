/* ==== revfix7 a-cs — the mini app bridge listens to the main page only (SOURCE TEXT, comment-stripped; packet P167) ====
 * The rule runs in the C# harness (scripts/csh/MiniAppBridgeTests.cs); the two platform classes run over stand-ins by hand (bridge-run.mjs). This holds
 * what a later edit can lose:
 *   m1 android — SpixiWebViewClient answers the request form: the marker, IsForMainFrame, the rule; a refusal returns true; the one other way out is the
 *                base method; the address form below it still raises the event and is still there.
 *   m2 apple   — SecureNavigationDelegate.DecidePolicy: the rule, Cancel, return, all before the one base.DecidePolicy call.
 *   m3 callers — the rule and its log line are used by these two files only; in Spixi/ the two platform methods, the two classes and the places that
 *                install them stand exactly as often as here, no class derives from either, and no code raises the event at a new place.
 *   m4 page    — MiniAppPage.onNavigating lets a local file go on by the same test as the rule, and nothing else.
 *   m5 frames  — no page of ours has a frame: no frame element, no srcdoc, in src/ and in the built html folder (markup and script).
 * LIMITS (#1735): text, not compiled code and not a device (A-BUILD, A-FRAME, I-FRAME). An alias or reflection is not seen; m5 does not see an element
 *   name that a script puts together from parts or passes as a variable. Deliberate breaks (#802): scripts/pins-revfix7/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const T = '★ revfix7 ';
  const norm = (t) => t.replace(/\s+/g, ' ').trim(), count = (t, s) => t.split(s).length - 1;
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j); };
  const walk = (d, re, out = []) => { for (const n of readdirSync(join(root, d), { withFileTypes: true })) { if (n.name === 'obj' || n.name === 'bin') continue; const q = d + '/' + n.name; if (n.isDirectory()) walk(q, re, out); else if (re.test(n.name)) out.push(q); } return out; };
  const A = 'Spixi/Platforms/Android/WebViewRenderer.cs', I = 'Spixi/Platforms/iOS/iOSWebViewHandler.cs';

  const wv = cut(rd(A), 'public class SpixiWebViewClient : WebViewClient', 'public class SpixiWebview(');
  const req = cut(wv, 'public override bool ShouldOverrideUrlLoading(AWebView? view, IWebResourceRequest? request)', '[Obsolete]');
  row('m1', 'Android: the rule is asked before the base method', {
    body: req.trim().endsWith('{ bool miniApp = SPIXI.SafetyRules.isMiniAppMarker(_renderer?.Element?.ClassId); if (SPIXI.MiniAppBridgeRules.refuse(miniApp, request?.IsForMainFrame == true, request?.Url?.ToString()))'
      + ' { if (!_refusedLogged) Logging.warn(SPIXI.MiniAppBridgeRules.RefusedLine); _refusedLogged = true; return true; } return base.ShouldOverrideUrlLoading(view, request); }'),
    one: count(wv, 'IWebResourceRequest? request) { bool miniApp') === 1 && count(wv, 'bool ShouldOverrideUrlLoading(') === 2,
    addressForm: wv.includes('[Obsolete] public override bool ShouldOverrideUrlLoading(global::Android.Webkit.WebView view, string url) { var args = new WebNavigatingEventArgs(') && count(wv, 'SendNavigating(args)') === 1,
  });

  const dp = cut(rd(I), 'public override void DecidePolicy(', 'internal static string verbLabel(');
  row('m2', 'iPhone and Mac: the same, before the base method raises the event', {
    body: dp.includes('bool fromMainPage = navigationAction.TargetFrame?.MainFrame == true && navigationAction.SourceFrame?.MainFrame == true; if (SPIXI.MiniAppBridgeRules.refuse(_owner?.isMiniAppHost() == true, fromMainPage, url))'
      + ' { decide(WKNavigationActionPolicy.Cancel); if (!_refusedLogged) IXICore.Meta.Logging.warn(SPIXI.MiniAppBridgeRules.RefusedLine); _refusedLogged = true; return; } base.DecidePolicy(webView, navigationAction, decide);'),
    oneBase: count(dp, 'base.DecidePolicy(') === 1,
    logOnce: count(rd(I), '_refusedLogged = true') === 1 && count(rd(A), '_refusedLogged = true') === 1,
    sameAddress: count(dp, 'var url = navigationAction.Request.Url?.AbsoluteString ?? "";') === 1 && !/[^\w.]url = /.test(dp.replace('var url = ', '')),
  });

  const users = [], sends = [], lines = [], all = {};
  const COUNT = { [A]: { 'ShouldOverrideUrlLoading(': 3, 'SpixiWebViewClient(': 3, 'SetWebViewClient(': 1, ': WebViewClient': 1 }, [I]: { 'DecidePolicy(': 2, 'SecureNavigationDelegate(': 2, 'NavigationDelegate = ': 1, ': MauiWebViewNavigationDelegate': 1 } };
  const WORDS = [...new Set([...Object.values(COUNT).flatMap((o) => Object.keys(o)), ': SpixiWebViewClient', ': SecureNavigationDelegate', '.Navigating('])];
  for (const f of walk('Spixi', /\.cs$/)) { const t = rd(f); for (const w of WORDS) if (t.includes(w)) (all[f] ??= {})[w] = count(t, w); if (t.includes('MiniAppBridgeRules')) users.push(f); if (t.includes('MiniAppBridgeRules.RefusedLine')) lines.push(f); if (/\bSendNavigating\(/.test(t)) sends.push(f + '×' + (t.match(/\bSendNavigating\(/g) || []).length); }
  row('m3', 'the rule has its two callers, and nothing goes round them ' + JSON.stringify(all), {
    users: users.sort().join() === [A, I, 'Spixi/Utils/MiniAppBridgeRules.cs'].sort().join(), lines: lines.sort().join() === [A, I].sort().join(), sends: sends.join() === A + '×2',
    round: Object.keys(all).sort().join() === [A, I].sort().join() && [A, I].every((f) => WORDS.every((w) => (all[f][w] || 0) === (COUNT[f][w] || 0))),
  });

  const nav = cut(rd('Spixi/Pages/MiniApps/MiniAppPage.xaml.cs'), 'private void onNavigating(', 'private bool handleBridgeUrl(');
  row('m4', 'the mini app page lets only a local file go on, by the same test as the rule', {
    page: count(nav, 'e.Cancel = false;') === 1 && nav.includes('else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase)) { e.Cancel = false; return; } e.Cancel = true; }'),
    rule: rd('Spixi/Utils/MiniAppBridgeRules.cs').includes('miniApp && !fromMainPage && url?.StartsWith("file:", StringComparison.OrdinalIgnoreCase) != true;'),
  });

  const FRAME = /<(?:iframe|frame|frameset|object|embed|portal|fencedframe)[\s>\/]|\bsrcdoc\b|createElement(?:NS)?\([^)]{0,60}['"`](?:iframe|frame|frameset|object|embed|portal|fencedframe)['"`]|HTMLIFrameElement/i;
  const pages = [...walk('src', /\.(?:m?js|html|css|svg)$/), ...walk('Spixi/Resources/Raw/html', /\.(?:m?js|html|css|svg)$/)], framed = pages.filter((f) => FRAME.test(readFileSync(join(root, f), 'utf8')));
  row('m5', 'no page of ours has a frame ' + JSON.stringify(framed), { read: pages.length > 60 && pages.some((f) => f.endsWith('html/chat.html')) && pages.some((f) => f.endsWith('html/spixi.bundle.js')), none: framed.length === 0 });
}
