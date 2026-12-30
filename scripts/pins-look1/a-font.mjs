/* ==== look1 a-font — the phone's own font on Android: one place, our own pages only (packet P182) ====
 * SOURCE TEXT, comment-stripped. The rules are run in scripts/csh/PhoneFontTests.cs; PhoneFont.cs is run over a model of Android by hand: scripts/pins-look1/run.mjs.
 *   f1 place  — a page with HTML text goes to an Android WebView at one place of the app, LoadHtml of the renderer, and there PhoneFont.page stands before it; nobody else calls it.
 *               The two sides that make a page: SpixiContentPage makes the HTML sources, and the mini app page is opened by its address.
 *   f2 asks   — PhoneFont.cs asks the app's own resources (not Resources.System) for the name and TextRunShaper for the files; no folder and no list of fonts of a phone stands in the app
 *               but the folders of the guard; it starts when a WebView is made, off the main thread, and only this file reads the switch.
 *   f3 stack  — PhoneFontRules.Stack is --font-ui-native of tokens.css; that name is declared one time in the sources, and each built page links the sheet that
 *               holds it before the one end of its head (the block goes in there, so it comes later) and declares nothing itself.
 *   f4 row    — dev.html: the row stands right behind agentthreads, once; its label names the key; the names are those of SwitchRowRules.Rows.
 *   f5 test   — the two lines for the log of a test build ([FONT] of the app, and the probe in the first page) stand inside #if SPIXI_DEV_COEXIST; the probe calls no word of the app.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name, reflection or a second partial is not seen. Deliberate breaks (#802): scripts/pins-look1/breaks.mjs. */
import { readdirSync } from 'node:fs';

export default async function ({ ok, root, stripCode, stripCssComments, readFileSync, join }) {
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' '), count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ look1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const under = (dir, end) => readdirSync(join(root, dir), { recursive: true }).map((f) => dir + '/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith(end) && !/\/(?:bin|obj)\//.test(f)).sort();
  const files = under('Spixi', '.cs'), text = new Map(files.map((f) => [f, rd(f)]));
  const where = (re) => files.flatMap((f) => (text.get(f).match(re) || []).map(() => f.replace(/.*\//, ''))).join();
  const PF = rd('Spixi/Platforms/Android/PhoneFont.cs'), RU = rd('Spixi/Utils/PhoneFontRules.cs'), WV = rd('Spixi/Platforms/Android/WebViewRenderer.cs');

  const load = WV.slice(WV.indexOf('public void LoadHtml(string html, string baseUrl) {'), WV.indexOf('public void LoadUrl(string url)'));
  row('f1', 'one place gives the font to a page, and a mini app never comes there', {
    load: /^public void LoadHtml\(string html, string baseUrl\) \{ html = PhoneFont\.page\(html, Element\?\.ClassId\); .*Control\.LoadDataWithBaseURL\(baseUrl \?\? AssetBaseUrl, html, "text\/html", "UTF-8", null\);/.test(load),
    once: where(/\bLoadDataWithBaseURL\(/g) === 'WebViewRenderer.cs' && where(/\bPhoneFont\.page\(/g) === 'WebViewRenderer.cs' && where(/\bPhoneFontRules\.page\(/g) === 'PhoneFont.cs',
    sources: /^SpixiContentPage\.cs(,SpixiContentPage\.cs)*$/.test(where(/new HtmlWebViewSource\b/g)) && where(/new UrlWebViewSource\(\)/g) === 'MiniAppPage.xaml.cs',
    guard: PF.includes('if (!PhoneFontFlags.On || SafetyRules.isMiniAppMarker(classId)) return html; string css = block.Value;') && PF.includes('return PhoneFontRules.page(html, css);'),
  });
  row('f2', 'Android is asked, one time, for the font that the user picked', {
    resources: PF.includes('var res = Android.App.Application.Context.Resources!; int id = res.GetIdentifier("config_bodyFontFamily", "string", "android");') && !/Resources\.System/.test(PF),
    files: PF.includes('TextRunShaper.ShapeTextRun(') && PF.includes('font.File?.AbsolutePath') && !/\/fonts|fonts\.xml|fonts_customization/i.test(PF),
    folders: where(/["(|\/]fonts\/|fonts\.xml|fonts_customization/g) === 'PhoneFontRules.cs' && RU.includes('@"\\A/(system|system_ext|product|vendor)/fonts/'),
    once: PF.includes('private static readonly Lazy<string> block = new(find);') && count(PF, 'find') === 2 && PF.includes('if (PhoneFontFlags.On && !block.IsValueCreated) Task.Run(() => block.Value);'),
    start: count(WV, 'public SpixiWebviewRenderer2(Context context) : base(context) { PhoneFont.warm();') === 1 && where(/\bPhoneFont\.warm\(/g) === 'WebViewRenderer.cs',
    oneSwitch: where(/\bPhoneFontFlags\s*\.\s*On\b/g) === 'PhoneFont.cs,PhoneFont.cs' && count(rd('Spixi/Utils/SpixiFlags.cs'), 'AgentThreadFlags.read(); PhoneFontFlags.read(); SeenNowFlags.read(); AgentWorkFlags.read(); AlbumGeoFlags.read(); AvatarHealFlags.read(); bool dev = false;') === 1,
  });

  const PFraw = raw('Spixi/Platforms/Android/PhoneFont.cs'), store = PFraw.replace(/^#if SPIXI_DEV_COEXIST\r?\n[\s\S]*?^#endif/gm, ''), probe = (/const string Probe = """([\s\S]*?)""";/.exec(PFraw) || ['', ''])[1];
  row('f5', 'a store build has neither line nor probe', {
    fenced: count(PFraw, '#if') === 3 && !/Probe|\basked\b|Logging\.|<script|^\s*#/m.test(store),
    quiet: probe.includes('console.info("[FONT] page used="') && !/ixian:|location|fetch|XMLHttp|localStorage|executeUi|innerHTML|\+\s*"\s*\$\{/.test(probe),
  });

  const decl = under('src', '.css').concat(under('src/shells', '.html'), under('src/components', '.js')).flatMap((f) => [...stripCssComments(raw(f)).matchAll(/--font-ui-native\s*:\s*([^;}]+)/g)].map((m) => m[1].trim()));
  const stack = (/public const string Stack = "((?:[^"\\]|\\.)*)";/.exec(raw('Spixi/Utils/PhoneFontRules.cs')) || ['', ''])[1].replace(/\\"/g, '"');
  const TOK = '<link rel="stylesheet" href="spixi.tokens.css">', built = /--font-ui-native\s*:\s*([^;}]+)/.exec(raw('Spixi/Resources/Raw/html/spixi.tokens.css'));
  const pages = under('Spixi/Resources/Raw/html', '.html').map((f) => [f.replace(/.*\//, ''), raw(f)]);
  const odd = pages.filter(([, t]) => t.split('</head>').length !== 2 || t.split(TOK).length !== 2 || t.indexOf(TOK) > t.indexOf('</head>') || /--font-ui-native\s*:/.test(t)).map(([n]) => n);
  row('f3', 'behind the font of the phone stands the stack of today; the block is the last word on it in each page: ' + JSON.stringify(odd), {
    stack: stack.length > 40 && decl.length === 1 && decl[0] === stack && !!built && built[1].trim() === stack, pages: pages.length === 18 && odd.length === 0,
  });

  const dev = (/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1];
  const rows = [...dev.matchAll(/\['([a-z0-9]+)', '([^']*)'\]/g)].map((m) => [m[1], m[2]]), at = rows.findIndex(([n]) => n === 'phonefont'), last = rows[at] || ['', ''];
  const names = [...(/Rows = \{([\s\S]*?)\};/.exec(rd('Spixi/Utils/SwitchRowRules.cs')) || ['', ''])[1].matchAll(/\("([a-z0-9]+)", /g)].map((m) => m[1]);
  row('f4', 'the Developer row: right behind agentthreads, its label names the key', {
    last: at > 0 && rows[at - 1][0] === 'agentthreads' && rows.filter(([n]) => n === 'phonefont').length === 1, label: last[1].includes('— flagPhoneFont (next start)'), sameNames: names.length === 21 && JSON.stringify(rows.map(([n]) => n)) === JSON.stringify(names),
  });
}
