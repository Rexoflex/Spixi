/* ==== imgurlfix · A — a WebView that made no grant gets nothing; a mini app never gets the scheme handler (source pin, #2122 (d)).
 * Why: the iPhone / Mac media view of imgurl (iOSWebViewHandler.createMediaView) is the native view of EVERY trusted shell WebView while
 * the switch MediaOrigin is ON (home, wallet, settings, chat …), not a chat-only view (claude/session-imgurlfix-status.md, the first
 * stop). So each of those WebViews carries a `spixi-media` scheme handler. This module holds the chain that makes that harmless:
 *   n1 one-handler        ONE `SetUrlSchemeHandler` call and ONE `new MediaSchemeHandler(` in the C# of Spixi/, both inside
 *                         createMediaView; ONE class that implements IWKUrlSchemeHandler. (The isolation check's census row matches
 *                         setting · file · value, so it cannot see an identical second call in the same file — this row can.)
 *   n2 gate-first         createMediaView returns null FIRST when the switch is OFF or the host is not proven one of ours
 *   n3 trust-fails-closed isTrustedHost: no MAUI WebView → false; the ClassId "miniapp" → false; a throw → false
 *   n4 miniapp-plain      createIsolatedMiniAppView sets no scheme handler, and CreatePlatformView tries the media view only first,
 *                         then the mini-app view or MAUI's own (the plain anchored rule list)
 *   n5 own-owner          the scheme handler asks for the grants of ITS OWN handler's MAUI WebView (mediaOwner = the VirtualView)
 *   n6 miss-404-empty     a miss (no owner, not GET, no grant) is a 404 with NO body: DidReceiveData only for a hit
 *   n7 table-per-owner    MediaGrants.tryServe looks only in the table of the owner it is given (find(owner)), never the whole table
 *   n8 only-chat-grants   `MediaGrants.grant(` is called only from the chat page (SingleChatPage.MediaOrigin.cs): home, wallet,
 *                         settings and the rest never make a grant, so their tables stay empty and every request of theirs misses
 *   n9 harness            the BEHAVIOUR rows exist in scripts/csh/MediaGrantsTests.cs over the REAL MediaGrants.cs: a WebView with a
 *                         server and the same document number that made no grant gets nothing of another's (and no byte);
 *                         MediaGrants.hostOk refuses the mini-app marker
 * LIMITS — read first (#1735). A SOURCE pin over the text of the C# files under Spixi/ (n1 and n8 read every one; the other keys read three of them by name: iOSWebViewHandler.cs, MediaSchemeHandler.cs, MediaGrants.cs; n9 reads scripts/csh/MediaGrantsTests.cs) with comments removed (the smoke's stripCode) and whitespace
 * collapsed. It does not compile or run the iOS code (Damir's build and `apple-compile` do); it does not see a call written another way
 * (a method group, reflection, a helper, `this.` in front, a `using static`, a `#if` trick, a `\u` escape), a second partial of the
 * handler hidden in another way than a plain `SetUrlSchemeHandler` / `new MediaSchemeHandler(` text, or what WebKit does at run time
 * (that it routes the scheme only to the handler of the WebView that asked: not proven here; P113 lists the engine's routing of the URL to the handler as not proven before the walk). n8 counts the text
 * `MediaGrants.grant(`; a caller through an alias is not seen. The behaviour half of (d) is n9's test, run by `node scripts/run-csh.mjs`.
 * DELIBERATE BREAKS (#802): the BREAKS table below — one mutation per key on an in-memory copy of the texts; each must turn EXACTLY its
 * own key red (a permanent self-test, one `ok` per break). The C# harness break of n9 is run by hand (DECISIONS #2122): tryServe's
 * `find(owner)` → a search over every owner's table turns `owner_another_webview_cannot_serve_the_token` red. */

const IOS_F = 'Spixi/Platforms/iOS/iOSWebViewHandler.cs', SCH_F = 'Spixi/Platforms/iOS/MediaSchemeHandler.cs', GR_F = 'Spixi/Utils/MediaGrants.cs',
  TEST_F = 'scripts/csh/MediaGrantsTests.cs', GRANT_HOME = 'Spixi/Pages/Chat/SingleChatPage.MediaOrigin.cs', HOME_F = 'Spixi/Pages/Home/HomePage.xaml.cs';
const norm = (x) => x.replace(/\s+/g, ' ').trim();
const count = (t, s) => t.split(s).length - 1;

/* the brace-matched block after the ONE occurrence of `sig` in `code` (comments removed; strings skipped); '' when sig is not there once */
const body = (code, sig) => {
  const hits = code.split(sig).length - 1;
  if (hits !== 1) return '';
  let i = code.indexOf(sig) + sig.length, depth = 0, open = -1;
  while (i < code.length) {
    const c = code[i];
    if (c === '"') { i++; while (i < code.length && code[i] !== '"') { if (code[i] === '\\') i++; i++; } i++; continue; }
    if (c === ';' && open < 0) return '';
    if (c === '{') { if (depth === 0) open = i; depth++; }
    else if (c === '}' && --depth === 0) return code.slice(open, i + 1);
    i++;
  }
  return '';
};

/** the keys that hold for these texts: t = { ios, sch, gr, tests, cs: [{ rel, code }] } (code with comments removed) */
export function keys(t) {
  const ios = t.ios, sch = t.sch, gr = t.gr;
  const media = norm(body(ios, 'WKWebView? createMediaView()')), mini = norm(body(ios, 'WKWebView? createIsolatedMiniAppView()'));
  const create = norm(body(ios, 'protected override WKWebView CreatePlatformView()')), trust = norm(body(ios, 'internal bool isTrustedHost()'));
  const start = norm(body(sch, 'public void StartUrlSchemeTask(WKWebView webView, IWKUrlSchemeTask urlSchemeTask)'));
  const serve = norm(body(gr, 'public static bool tryServe(object owner, string url, out byte[] bytes)'));
  const all = (s) => t.cs.reduce((n, f) => n + count(f.code, s), 0);
  const grantFiles = t.cs.filter((f) => f.code.includes('MediaGrants.grant(')).map((f) => f.rel).sort().join(' ');
  const r = {};
  r.n1 = all('SetUrlSchemeHandler') === 1 && count(media, 'configuration.SetUrlSchemeHandler(scheme, SPIXI.MediaGrants.Scheme);') === 1
    && all('new MediaSchemeHandler(') === 1 && count(media, 'var scheme = new MediaSchemeHandler(this);') === 1 && all('IWKUrlSchemeHandler') === 1
    && norm(sch).includes('sealed class MediaSchemeHandler : NSObject, IWKUrlSchemeHandler');
  r.n2 = media.startsWith('{ if (!SPIXI.ImgurlFlags.MediaOrigin || !isTrustedHost()) return null; try {');
  r.n3 = trust === '{ try { var element = VirtualView as Microsoft.Maui.Controls.WebView; if (element == null) return false; return !string.Equals(element.ClassId, "miniapp", StringComparison.Ordinal); } catch (Exception) { return false; } }';
  r.n4 = mini.length > 0 && !/SetUrlSchemeHandler|MediaSchemeHandler|MediaGrants/.test(mini)
    && create === '{ WKWebView? mediaView = createMediaView(); if (mediaView != null) { compileContentRules(mediaView, "ContentBlockingRulesMedia", withMediaRule(anchoredContentRules), false, mediaRuleLost); return mediaView; } WKWebView platformView = createIsolatedMiniAppView() ?? base.CreatePlatformView(); compileContentRules(platformView, "ContentBlockingRules", anchoredContentRules, false); return platformView; }';
  r.n5 = start.includes('object? owner = _owner.TryGetTarget(out iOSWebViewHandler? handler) ? handler.mediaOwner() : null;')
    && norm(ios).includes('internal object? mediaOwner() => ((global::Microsoft.Maui.IElementHandler)this).VirtualView;')
    && norm(sch).includes('public MediaSchemeHandler(iOSWebViewHandler owner) { _owner = new WeakReference<iOSWebViewHandler>(owner); }');
  r.n6 = start.includes('bool hit = owner != null && request.HttpMethod == "GET" && SPIXI.MediaGrants.tryServe(owner, url.AbsoluteString ?? "", out bytes);')
    && start.includes('using var response = new NSHttpUrlResponse(url, hit ? 200 : 404, "HTTP/1.1", headers);')
    && start.includes('using NSData? body = hit ? NSData.FromArray(bytes) : null;') && start.includes('if (body != null) urlSchemeTask.DidReceiveData(body);')
    && count(norm(sch), 'DidReceiveData(') === 1;
  r.n7 = serve.includes('if (!(find(owner) is Owner o) || !o.byToken.TryGetValue(token, out Grant? g)) return false;') && !/\bowners\b/.test(serve)
    && norm(gr).includes('private static Owner? find(object? owner) => owner != null && owners.TryGetValue(owner, out Owner? o) ? o : null;');
  r.n8 = grantFiles === GRANT_HOME && !t.cs.some((f) => /using\s+static\s+SPIXI\.MediaGrants/.test(f.code));
  const tests = norm(t.tests);
  r.n9 = tests.includes('public void owner_another_webview_cannot_serve_the_token()')
    && tests.includes('Assert.IsFalse(MediaGrants.tryServe(b, url, out byte[] leaked), "B has a server and the same document number, and gets nothing");')
    && tests.includes('Assert.AreEqual(0, leaked.Length, "no byte of A leaves through B");')
    && tests.includes('Assert.IsFalse(MediaGrants.hostOk("miniapp"), "the marker of MiniAppPage.xaml");');
  return r;
}

const swap = (field, from, to) => (t) => { if (count(t[field], from) !== 1) return null; return { ...t, [field]: t[field].replace(from, to) }; };
const swapFile = (rel, from, to) => (t) => {
  const f = t.cs.find((x) => x.rel === rel);
  if (!f || count(f.code, from) !== 1) return null;
  const cs = t.cs.map((x) => (x.rel === rel ? { rel, code: x.code.replace(from, to) } : x));
  return { ...t, cs, ios: rel === IOS_F ? cs.find((x) => x.rel === rel).code : t.ios };
};
/* one mutation per key; each must turn EXACTLY its key red */
export const BREAKS = [
  /* n1: a second call with the SAME setting, file and value (`scheme, SPIXI.MediaGrants.Scheme`) OUTSIDE createMediaView — the case the census
     row cannot see (#2124, L342); only the whole-tree count of n1 sees it (createMediaView still holds one) — round-2 reader MINOR-A */
  { key: 'n1', why: 'a census-blind second SetUrlSchemeHandler call (the same value) in ConnectHandler', make: swapFile(IOS_F, 'base.ConnectHandler(platformView);', 'base.ConnectHandler(platformView); platformView.Configuration.SetUrlSchemeHandler(scheme, SPIXI.MediaGrants.Scheme);') },
  { key: 'n2', why: 'the gate loses `|| !isTrustedHost()`', make: swapFile(IOS_F, 'if (!SPIXI.ImgurlFlags.MediaOrigin || !isTrustedHost()) return null;', 'if (!SPIXI.ImgurlFlags.MediaOrigin) return null;') },
  { key: 'n3', why: 'isTrustedHost trusts the mini-app marker', make: swapFile(IOS_F, 'return !string.Equals(element.ClassId, "miniapp", StringComparison.Ordinal);', 'return true;') },
  { key: 'n4', why: 'CreatePlatformView tries the media view again for the mini-app branch', make: swapFile(IOS_F, 'createIsolatedMiniAppView() ?? base.CreatePlatformView();', 'createIsolatedMiniAppView() ?? createMediaView() ?? base.CreatePlatformView();') },
  { key: 'n5', why: 'mediaOwner is a shared object, not the handler\'s own WebView', make: swapFile(IOS_F, 'internal object? mediaOwner() => ((global::Microsoft.Maui.IElementHandler)this).VirtualView;', 'internal object? mediaOwner() => typeof(iOSWebViewHandler);') },
  { key: 'n6', why: 'a miss gets a body', make: swap('sch', 'using NSData? body = hit ? NSData.FromArray(bytes) : null;', 'using NSData? body = NSData.FromArray(bytes);') },
  { key: 'n7', why: 'tryServe looks in every owner\'s table', make: swap('gr', 'if (!(find(owner) is Owner o) || !o.byToken.TryGetValue(token, out Grant? g)) return false;', 'if (!(owners.FirstOrDefault(kv => kv.Value.byToken.ContainsKey(token)).Value is Owner o) || !o.byToken.TryGetValue(token, out Grant? g)) return false;') },
  { key: 'n8', why: 'the home page makes a grant', make: swapFile(HOME_F, 'loadPage(webView, "index.html");', 'loadPage(webView, "index.html"); MediaGrants.grant(this, 1, MediaKind.Thumb, "aa", 1, Array.Empty<byte>());') },
  { key: 'n9', why: 'the cross-owner assertion of the harness is gone', make: swap('tests', 'Assert.IsFalse(MediaGrants.tryServe(b, url, out byte[] leaked), "B has a server and the same document number, and gets nothing");', '') },
];

const NAMES = { n1: 'one-handler', n2: 'gate-first', n3: 'trust-fails-closed', n4: 'miniapp-plain', n5: 'own-owner', n6: 'miss-404-empty',
  n7: 'table-per-owner', n8: 'only-chat-grants', n9: 'harness' };
const TEXT = {
  n1: 'ONE SetUrlSchemeHandler call and ONE `new MediaSchemeHandler(` in the C# of Spixi/, both in createMediaView; ONE IWKUrlSchemeHandler class',
  n2: 'createMediaView returns null FIRST with the switch OFF or a host that is not proven one of ours',
  n3: 'isTrustedHost fails closed: no MAUI WebView, the ClassId "miniapp" or a throw → false',
  n4: 'the mini-app view sets no scheme handler; CreatePlatformView tries the media view first, then the mini-app view or MAUI\'s own',
  n5: 'the scheme handler asks for the grants of its OWN handler\'s MAUI WebView (held weakly)',
  n6: 'a miss is a 404 with NO body (GET only; DidReceiveData only for a hit)',
  n7: 'tryServe looks only in the given owner\'s table',
  n8: 'only the chat page makes a grant (home, wallet, settings never do: every request of theirs misses)',
  n9: 'the behaviour rows are in the C# harness (a WebView with a server that made no grant gets nothing; hostOk refuses the mini app)',
};

export default async function ({ ok, root, stripCode, readFileSync, readdirSync, existsSync, join }) {
  const read = (rel) => readFileSync(join(root, rel), 'utf8');
  const walk = (dir) => {
    const out = [];
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name;
      if (e.isDirectory()) { if (!/^(bin|obj)$/i.test(e.name)) out.push(...walk(rel)); }
      else if (/\.cs$/i.test(e.name)) out.push(rel);
    }
    return out;
  };
  const cs = walk('Spixi').map((rel) => ({ rel, code: stripCode(read(rel)) }));
  const pick = (rel) => (cs.find((f) => f.rel === rel) || { code: '' }).code;
  const t = { ios: pick(IOS_F), sch: pick(SCH_F), gr: pick(GR_F), tests: existsSync(join(root, TEST_F)) ? stripCode(read(TEST_F)) : '', cs };
  const tree = keys(t);
  for (const k of Object.keys(NAMES)) ok(tree[k] === true, 'imgurlfix ' + k + ' ' + NAMES[k] + ': ' + TEXT[k]);
  for (const b of BREAKS) {
    const m = b.make(t);
    if (!m) { ok(false, 'imgurlfix break ' + b.key + ' (' + b.why + '): its anchor is not in the tree once'); continue; }
    const got = keys(m), red = Object.keys(NAMES).filter((k) => got[k] !== true);
    ok(red.join(',') === b.key, 'imgurlfix break ' + b.key + ' (' + b.why + ') turns exactly ' + b.key + ' red — got [' + red.join(',') + ']');
  }
}
