/* ==== small1 a-cs (P177) — the theme "System" after a start with no screen (Android); a packet with a wrong shape is dropped
 * SOURCE TEXT, comment-stripped. The same text is RUN by hand: scripts/pins-small1/run.mjs theme (over a model of MAUI) and proof (with the real Ixian-Core); the shape itself: scripts/csh/ProofStartTests.cs.
 *   t1 order    — MainActivity.OnCreate: MAUI reads the theme of the phone, the documents again only when a theme was pushed since they were made (small2); then `Instance`, then base.OnCreate.
 *   t2 only     — nobody else asks MAUI to read the theme, and nobody else calls reloadAllPages; the handler of App.xaml.cs pushes and does not reload.
 *   g1 before   — the case pitData2: who sent it, the look at the shape, Ixian-Core, ProofStart. The look has no switch; it stands before both readers and gives ProofStart the place of the tree.
 *   g2 one      — one look: treeAt is called one time in the app, `node` only from it and from itself, receivedPIT2 one time; ProofStart.proof looks at no shape.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name, reflection or a second partial is not seen. That MAUI's ThemeChanged reads the phone and raises the event is read in the source
 * of 10.0.71, not here: with another version of MAUI, look at it again. Deliberate breaks (#802): scripts/pins-small1/breaks.mjs. */
import { readdirSync as list } from 'node:fs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8')).replace(/\s+/g, ' ').trim(), count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ small1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const cs = (d) => list(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(obj|bin|node_modules)$/.test(e.name) ? [] : cs(d + '/' + e.name)) : /\.cs$/i.test(e.name) ? [d + '/' + e.name] : []));
  const ALL = cs('Spixi').map((f) => [f, rd(f)]), all = (re) => ALL.flatMap(([f, t]) => (t.match(re) || []).map(() => f.replace(/.*\//, ''))).join();
  const MA = rd('Spixi/Platforms/Android/MainActivity.cs'), AP = rd('Spixi/App.xaml.cs'), NP = rd('Spixi/Network/NetworkProtocol.cs'), PS = rd('Spixi/Utils/ProofStart.cs'), UI = rd('Spixi/Utils/UIHelpers.cs');

  const HEAD = 'IPlatformApplication.Current?.Application?.ThemeChanged(); if (UIHelpers.documentsHaveOldTheme) { UIHelpers.reloadAllPages(); } Instance = this; base.OnCreate(bundle);';
  row('t1', 'OnCreate reads the theme of the phone again before the activity makes its views', {
    head: count(MA, 'protected override void OnCreate(Bundle? bundle) { SPIXI.P1Perf.cold(SPIXI.ColdMark.ActIn); ' + HEAD) === 1, once: count(MA, 'base.OnCreate(') === 1 && count(MA, 'Instance = this;') === 1,
    old: UI.includes('public static bool documentsHaveOldTheme { get; private set; }') && UI.includes('public static void pushThemeToAllPages() { string themeName = ThemeManager.getResolvedAppearanceName(); documentsHaveOldTheme = true;') && UI.includes('public static void reloadAllPages() { documentsHaveOldTheme = false;') && count(UI, 'documentsHaveOldTheme') === 3,
  });
  const from = AP.indexOf('Current.RequestedThemeChanged += (s, a) => {'), on = AP.slice(from, AP.indexOf('};', from));
  row('t2', 'one place asks for it, and the event does the rest', {
    asks: all(/\.ThemeChanged\(\)/g) === 'MainActivity.cs', again: all(/\breloadAllPages\(\);/g) === 'MainActivity.cs',
    event: from > 0 && all(/RequestedThemeChanged \+=/g) === 'App.xaml.cs' && on.includes('if (ThemeManager.getActiveAppearance() != ThemeAppearance.automatic) return; ThemeManager.changeAppearance(ThemeAppearance.automatic);') && on.includes('UIHelpers.pushThemeToAllPages();') && !/reload/i.test(on),
  });

  const at = NP.indexOf('case ProtocolMessageCode.pitData2:'), pit = NP.slice(at, NP.indexOf('break;', at));
  const LOOK = 'int tree = ProofStart.treeAt(data); if (tree < 0) { Logging.warn("Received pit data with a wrong shape from {0}. Ignoring.", endpoint.getFullAddress()); return; } Node.tiv.receivedPIT2(data, endpoint); if (ProofStartFlags.On) ProofStart.proof(data, tree, ';
  row('g1', 'a packet with a wrong shape is dropped before anyone reads its tree', { look: at > 0 && count(pit, 'return; } ' + LOOK) === 1 && pit.indexOf("type != 'R'") > 0 && pit.indexOf("type != 'R'") < pit.indexOf(LOOK) });
  const proof = PS.slice(PS.indexOf('internal static void proof('), PS.indexOf('internal static void headers('));
  row('g2', 'one look for both readers', {
    calls: all(/\btreeAt\(/g) === 'NetworkProtocol.cs,ProofStart.cs' && all(/\breceivedPIT2\(/g) === 'NetworkProtocol.cs', node: count(PS, 'node(') === 3 && PS.includes('return length == (ulong)(data.Length - at) && data.AsSpan(at) is [3, 3, 44, ..] && node(data, at + 3, 0) == data.Length ? at : -1;'),
    proof: proof.length > 200 && !/node\(|44/.test(proof), readers: all(/\breconstructMinimumTree\(/g) === 'ProofStart.cs',
  });
}
