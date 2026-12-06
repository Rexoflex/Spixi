/* ==== mediagate a — the chat shell's gate for remote pictures: C#'s word in the setCaps list AND the page key ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/chat.html in jsdom, through the shell's own pushes (executeUiCommand,
 * base64 arguments, C#'s order: onChatScreenReady, setChatMode, setCaps, clearMessages, the rows, messagesDone,
 * onChatScreenLoaded). The page store is an in-memory localStorage the pin installs before the shell parses (jsdom gives a
 * file: page none); "empty store" = that store with no key.
 *   a1 Off word      — empty store + a list with `mediaAutoOff`: a received tenor GIF and a received giphy GIF are tap-to-load
 *                      tiles (idle, no src), 0 remote requests, and an app invite with a remote icon has no <img> (the
 *                      monogram tile). A list that holds BOTH words, in either order, is Off.
 *   a2 On word       — `mediaAutoOn` + empty store: both GIFs load (one request each), the app icon <img> src is the URL.
 *   a3 neither word  — a list with neither word: the key alone decides, as before the word existed — absent → loads,
 *                      'on' → loads, 'off' → tap tiles and no icon.
 *   a4 before setCaps — the history arrives and paints BEFORE any setCaps: 0 requests, tap tiles, no icon; 700 ms later
 *                      still 0 after EVERY pending timer, interval and animation-frame callback the page registered was run by
 *                      the pin (repeatedly, bounded, with the page clock NOT moved) and a live row re-rendered the log — no
 *                      pending timer that does not read the clock opens the gate (see LIMITS); then a list
 *                      with `mediaAutoOn` → the log renders ONCE more (each row built once) and the GIFs load (1 request each),
 *                      the icon too; with `reply` in that list, ONE render too.
 *   a5 one tap       — word Off, two GIFs: a tap on the first loads that one only (1 request, the second stays a tap tile);
 *                      after its `load` and a re-render (a live text row) the second URL is still never requested.
 *   a6 stricter      — `mediaAutoOn` + the key 'off' → no load, no icon; and `mediaAutoOn` + an empty store that turns 'off'
 *                      while the chat is open → the next render builds tap tiles.
 *   a7 the list only — the words are read from the setCaps ARGUMENT: `SPIXI_ENV.capabilities.mediaAutoOn` with no setCaps →
 *                      still closed; `SPIXI_ENV.capabilities.mediaAutoOff` + a list with neither word + an empty store → loads.
 *   a8 later lists   — after Off, a later list with neither word changes nothing (still closed, and NO re-render: the gate's
 *                      value did not change); a later list with `mediaAutoOn` opens it (ONE more render). After On, a later list
 *                      with neither word keeps it, again with NO re-render.
 *   a9 a store that throws — getItem throws: Off → closed; On → loads; neither word → loads (as before the word); no setCaps
 *                      → closed.
 * LIMITS: jsdom lays nothing out and loads no image. A "request" = a write of a remote http(s) URL to an <img> src through the
 *   `src` property or setAttribute('src') (the spy). What the spy cannot see, the closed-state check covers only as an END STATE:
 *   no <img> whose src is http(s) or protocol-relative, no <img srcset> / <source srcset>, no style attribute with a remote
 *   url(), anywhere in the document (a markup-parsed <img>, setAttributeNS, a srcset, a `//host/x` all end there). NOT covered:
 *   a CSS stylesheet or <style> rule, a <link>, fetch / XHR / WebSocket, a real network request, an element that held a remote
 *   URL and was removed again before the check. "Loads" = the write + the tile leaves `idle`; the bytes never arrive. `load`
 *   is DISPATCHED by the pin (a5). The timers the pin runs by hand (a4) are those the page registered through setTimeout /
 *   setInterval / requestAnimationFrame on its own window, given as a function; a string handler, a promise, a MessageChannel or
 *   an event the page waits for is not. The clock (performance.now, Date) does NOT move when the pin runs a callback early: a
 *   timer that waits for a deadline (a "fall back after N seconds") is NOT caught by a4, and no row runs the timers in the Off
 *   state; the source has one writer of the gate's state, inside setCaps — the review of the diff holds that, not this pin.
 *   The C# half (which word, when) is csh MediaAutoTests and pin b; the real WebView's own store is the walk's.
 *   WAITS: each document is pushed to only once the shell is READY (polled every 20 ms, at most 30 s): the window `load` ran,
 *   `ixian:onload` was sent, `executeUiCommand` and every handler the pin pushes are page functions, #messages exists. Not
 *   ready in 30 s → ONE red row and the module returns (no row after it runs). After a push, each fixed wait is a MINIMUM;
 *   where a row needs a render (the rows of a load, a live row, a setCaps that changes the gate, a tap) it then also waits for
 *   that render, at most 5 s more — a render that never comes leaves the row's own key red; where a row asserts NO render, it
 *   waits for one page animation frame after the push. A throw inside a row is that row red, and the module never throws.
 * Deliberate breaks (#802): scripts/pins-mediagate/breaks.mjs — one edit each in a full copy of the tree (the BUILT chat.html).
 */
const TENOR = 'https://media.tenor.com/abcDEF123/tenor.gif';
const GIPHY = 'https://media1.giphy.com/media/xyz/giphy.gif';
const ICON = 'https://apps.spixi.io/icons/chess.png';
const KEY = 'spixi.media.autoload';
const T0 = 1699963440;   // 2023-11-14 12:04:00 UTC: the rows span 3 minutes, one local day in every zone

/* the module never throws: an unexpected throw is ONE red row and the function returns (the smoke awaits it at top level,
   where a throw would end the whole run); every document it opened is closed */
export default async function (h) {
  const doms = [];
  try { await body(h, doms); }
  catch (e) {
    try { h.ok(false, e && e.pinRow ? e.message : '★ mediagate a-shell: the pin threw — ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); }
    catch (e2) { /* the report itself failed: nothing more to do */ }
  }
  finally { for (const dm of doms) { try { dm.window.close(); } catch (e) { /* closed */ } } }
}

async function body(h, doms) {
  const { ok, root, join, readFileSync, JSDOM, VirtualConsole, sleep } = h;
  const html = join(root, 'Spixi/Resources/Raw/html/chat.html');
  const T = '★ mediagate';
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  /* the waits (LIMITS › WAITS): poll a condition in short steps up to a limit → true when it held */
  const STEP = 20, BOOT_LIMIT = 30000, RENDER_LIMIT = 5000;
  const until = async (cond, limit) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 >= limit) return false;
      await sleep(STEP);
    }
  };
  /* a fixed wait as a minimum, then the render the row needs (a render that never comes: the row's own key goes red) */
  const settle = async (min, cond) => { await sleep(min); if (cond) await until(cond, RENDER_LIMIT); };
  /* → a test that holds once one page animation frame ran after this call (a render queued by the push before it has run:
     frame callbacks run in the order they were queued) */
  const frameAfter = (s) => { let seen = false; if (s.frame) s.frame(() => { seen = true; }); else seen = true; return () => seen; };
  /* `doms`: every document the pin opened, so a row that throws cannot leave one running (close() twice is harmless) */
  class NotReady extends Error { constructor(m) { super(m); this.pinRow = true; } }
  const PUSHED = ['onChatScreenReady', 'setChatMode', 'setCaps', 'clearMessages', 'addThem', 'addAppRequest', 'messagesDone', 'onChatScreenLoaded'];

  /* store: a Map (the page store) or 'throw' (every read and write throws); env: SPIXI_ENV.capabilities before the shell parses */
  const boot = async ({ store = new Map(), env = null } = {}) => {
    const errs = [];
    const reqs = [];
    const pend = new Map();   // id → { run, every }: the timers and animation frames the page registered and has not yet fired or cleared
    const sent = [];          // the bridge verbs the page wrote to location.href (the shell's ready signal is `ixian:onload`)
    let pinFrame = null;      // the page's own requestAnimationFrame, outside the timer spy (the pin's frame waits)
    let hooked = false;       // the location hook is installed: `sent` sees the bridge
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html + '?mobile=1', virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((s) => s.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        hooked = !!impl;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { sent.push(String(v)); } });
        const boom = () => { throw new w.Error('store'); };
        Object.defineProperty(w, 'localStorage', { configurable: true, value: store === 'throw'
          ? { getItem: boom, setItem: boom, removeItem: boom, clear: boom, key: boom, get length() { return boom(); } }
          : { getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null), setItem: (k, v) => { store.set(String(k), String(v)); },
            removeItem: (k) => { store.delete(String(k)); }, clear: () => store.clear(), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } } });
        if (env) w.SPIXI_ENV = { capabilities: env };
        /* the request spy: every remote http(s) URL written to an <img> src, as a property or as an attribute */
        const remote = (v) => { try { return /^https?:$/.test(new w.URL(String(v), 'file://' + html).protocol); } catch (e) { return false; } };
        const P = w.HTMLImageElement.prototype;
        const dsc = Object.getOwnPropertyDescriptor(P, 'src');
        Object.defineProperty(P, 'src', { configurable: true, get() { return dsc.get.call(this); }, set(v) { if (remote(v)) reqs.push(String(v)); dsc.set.call(this, v); } });
        /* the timer spy: every callback the page schedules is kept until it fires or is cleared, so the pin can run them all by hand */
        for (const [name, clr, every] of [['setTimeout', 'clearTimeout', false], ['setInterval', 'clearInterval', true], ['requestAnimationFrame', 'cancelAnimationFrame', false]]) {
          const orig = w[name].bind(w), clear = w[clr].bind(w), frame = name === 'requestAnimationFrame';
          if (frame) pinFrame = orig;
          const keyOf = (id) => (frame ? 'f' : 't') + id;   // timers and frames count their ids apart
          w[name] = (fn, ...a) => {
            if (typeof fn !== 'function') return orig(fn, ...a);
            const run = () => fn(...(frame ? [w.performance.now()] : a.slice(1)));
            const id = orig(() => { if (!every) pend.delete(keyOf(id)); return run(); }, ...(frame ? [] : a.slice(0, 1)));
            pend.set(keyOf(id), { run, every, cancel: () => clear(id) });
            return id;
          };
          w[clr] = (id) => { pend.delete(keyOf(id)); return clear(id); };
        }
        const setAttr = w.Element.prototype.setAttribute;
        w.Element.prototype.setAttribute = function (n, v) { if (this instanceof w.HTMLImageElement && String(n).toLowerCase() === 'src' && remote(v)) reqs.push(String(v)); return setAttr.call(this, n, v); };
      },
    });
    doms.push(dom);
    const W = dom.window, d = W.document;
    /* READY: the window `load` ran (the shell sends `ixian:onload` there), the dispatcher and every handler the pin pushes are
       page functions, the log exists. `sent` is only observable when the location hook above was installed. */
    const missing = () => [
      d.readyState !== 'complete' && 'document.readyState complete',
      hooked && !sent.includes('ixian:onload') && 'ixian:onload',
      typeof W.executeUiCommand !== 'function' && 'executeUiCommand',
      ...PUSHED.filter((n) => typeof W[n] !== 'function'),
      !d.getElementById('messages') && '#messages',
    ].filter(Boolean);
    if (!(await until(() => missing().length === 0, BOOT_LIMIT))) {
      const m = missing();
      W.close();
      throw new NotReady(T + ' a-shell boot: the shell was not ready after ' + BOOT_LIMIT / 1000 + ' s (missing: ' + m.join(', ') + ') — the rows after this one did not run');
    }
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    /* how often each row was built: every node with a data-msgid that enters #messages */
    const built = {};
    new W.MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; for (const el of [n, ...n.querySelectorAll('[data-msgid]')]) { const id = el.getAttribute && el.getAttribute('data-msgid'); if (id) built[id] = (built[id] || 0) + 1; } } })
      .observe(d.getElementById('messages'), { childList: true, subtree: true });
    return { dom, W, d, push, errs, reqs, store, built, pend, frame: pinFrame };
  };
  const gif = (id, url, dt) => ['addThem', id, 'addrPeer', 'Ana', '', url, String(T0 + dt), 'True', 'True', 'True', 'False', 'False'];
  const app = (id, dt) => ['addAppRequest', id, 'app.' + id, 'Chess', ICON, 'addrPeer', 'Ana', '', String(T0 + dt), 'False', 'True', 'False', '', ''];
  const ROWS = [gif('g1', TENOR, 0), gif('g2', GIPHY, 60), app('ap1', 120)];
  /* caps === undefined → NO setCaps push at all */
  const open = async ({ caps, rows = ROWS, store, env } = {}) => {
    const s = await boot({ store, env });
    s.push('onChatScreenReady', 'addrPeer');
    s.push('setChatMode', '0', '0', '', 'False');
    if (caps !== undefined) s.push('setCaps', caps);
    s.push('clearMessages', 'false');
    for (const r of rows) s.push(r[0], ...r.slice(1));
    s.push('messagesDone');
    s.push('onChatScreenLoaded');
    await settle(300, () => rows.every((r) => !!rowOf(s, r[1])));
    return s;
  };
  const rowOf = (s, id) => s.d.querySelector('#messages [data-msgid="' + id + '"]');
  const tile = (s, id) => { const r = rowOf(s, id); return r && r.querySelector('.c-mbubble[data-kind="gif"]'); };
  const img = (s, id) => { const t = tile(s, id); return t && t.querySelector('.c-mbubble__img'); };
  const isTap = (s, id) => { const t = tile(s, id), i = img(s, id); return !!t && !!i && t.dataset.state === 'idle' && !i.hasAttribute('src'); };
  const isLoading = (s, id, url) => { const t = tile(s, id), i = img(s, id); return !!t && !!i && t.dataset.state !== 'idle' && i.getAttribute('src') === url; };
  const icon = (s, id) => { const r = rowOf(s, id); return r && r.querySelector('.c-tcard__app-icon'); };
  const noIcon = (s, id) => { const ic = icon(s, id); return !!ic && !ic.querySelector('img') && !!ic.querySelector('.c-tcard__app-initial'); };
  const hasIcon = (s, id) => { const ic = icon(s, id), im = ic && ic.querySelector('img'); return !!im && im.getAttribute('src') === ICON; };
  const count = (s, url) => s.reqs.filter((u) => u === url).length;
  /* the end state of the document: every place a remote picture URL could stand that the request spy does not see */
  const REMOTE = /^\s*(?:https?:)?\/\//i, REMOTE_CSS = /url\(\s*['"]?\s*(?:https?:)?\/\//i;
  const sweepOf = (s) => [
    ...[...s.d.querySelectorAll('img')].filter((e) => REMOTE.test(e.getAttribute('src') || '')).map(() => 'img src'),
    ...[...s.d.querySelectorAll('img[srcset], source[srcset]')].map((e) => e.localName + ' srcset'),
    ...[...s.d.querySelectorAll('[style]')].filter((e) => REMOTE_CSS.test(e.getAttribute('style') || '')).map(() => 'style url()'),
  ];
  /* run every pending timer / interval / frame callback by hand, a bounded number of passes (a callback may schedule more);
     → how many callbacks ran. A throwing callback is ignored: the question is only whether the gate opened. */
  const flush = (s) => {
    let ran = 0;
    for (let pass = 0; pass < 6 && s.pend.size; pass++) {
      for (const [id, t] of [...s.pend]) {
        if (!t.every) { s.pend.delete(id); t.cancel(); }
        try { t.run(); } catch (e) { /* ignored */ }
        ran += 1;
      }
    }
    return ran;
  };
  /* the two faces of the three rows */
  const closed = (s) => ({ tenorTap: isTap(s, 'g1'), giphyTap: isTap(s, 'g2'), noIcon: noIcon(s, 'ap1'), noRequest: s.reqs.length === 0, noRemote: sweepOf(s).length === 0, noErr: !s.errs.length });
  const opened = (s) => ({ tenorLoads: isLoading(s, 'g1', TENOR), giphyLoads: isLoading(s, 'g2', GIPHY), iconSet: hasIcon(s, 'ap1'),
    oneRequestEach: count(s, TENOR) === 1 && count(s, GIPHY) === 1 && count(s, ICON) === 1 && s.reqs.length === 3, noErr: !s.errs.length });
  const live = async (s, id) => { s.push('addThem', id, 'addrPeer', 'Ana', '', 'words ' + id, String(T0 + 170), 'True', 'True', 'True', 'False', 'False'); await settle(200, () => !!rowOf(s, id)); };
  /* each of the three rows was built again since the snapshot `b` (the render a setCaps that changes the gate asks for) */
  const rebuilt = (s, b) => () => ['g1', 'g2', 'ap1'].every((id) => (s.built[id] || 0) - (b[id] || 0) >= 1);
  /* one row: a throw inside it is that row red (with the error), the documents it opened are closed, and the next row runs;
     a shell that is not ready ends the module (the rows after it would wait the same 30 s each) */
  const row = async (id, fn) => {
    const k = doms.length;
    try { await fn(); }
    catch (e) {
      if (e instanceof NotReady) throw e;
      ok(false, T + ' ' + id + ' threw before its check: ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' | '));
    }
    finally { for (const dm of doms.slice(k)) { try { dm.window.close(); } catch (e) { /* closed */ } } }
  };
  const pre = (o, p) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));

  /* a1 — the Off word, an empty store */
  await row('a1', async () => {
    const s = await open({ caps: 'reply,edit,mediaAutoOff' });
    const r = { ...closed(s), storeEmpty: s.store.size === 0 };
    /* the sweep must SEE what the request spy cannot: each form below is put into the document as markup, then removed */
    r.sweepSees = ['<img src="https://h.example/x.gif">', '<img src="//h.example/x.gif">', '<img srcset="//h.example/x.gif 1x">',
      '<picture><source srcset="https://h.example/x.gif"><img></picture>', '<i style="background:url(https://h.example/x.gif)"></i>',
      '<i style="background: url( \'//h.example/x.gif\' )"></i>'].every((m) => {
      const el = s.d.createElement('div'), n0 = sweepOf(s).length;
      s.d.body.appendChild(el);
      el.innerHTML = m;
      const seen = sweepOf(s).length > n0;
      el.remove();
      return seen;
    });
    s.dom.window.close();
    for (const [k, caps] of [['bothOnFirst', 'mediaAutoOn,mediaAutoOff'], ['bothOffFirst', 'reply, mediaAutoOff ,mediaAutoOn']]) {
      const b = await open({ caps });
      r[k] = F(closed(b)).length === 0;
      b.dom.window.close();
    }
    ok(F(r).length === 0, T + ' a1 Off word: an EMPTY page store + a setCaps list with `mediaAutoOff` → the received tenor and giphy GIFs are tap-to-load tiles (idle, no src), 0 remote requests, the app invite with a remote icon has no <img> (the monogram); a list with both words (either order) is Off — failing: ' + JSON.stringify(F(r)));
  });

  /* a2 — the On word, an empty store */
  await row('a2', async () => {
    const s = await open({ caps: 'reply,edit,mediaAutoOn' });
    const r = { ...opened(s), storeEmpty: s.store.size === 0 };
    s.dom.window.close();
    ok(F(r).length === 0, T + ' a2 On word: `mediaAutoOn` + an EMPTY page store → both GIFs load (their <img> src is the URL, one request each) and the app icon <img> src is the remote URL — failing: ' + JSON.stringify(F(r)) + ' requests ' + JSON.stringify(s.reqs));
  });

  /* a3 — a list with neither word: the key alone */
  await row('a3', async () => {
    const absent = await open({ caps: 'reply,edit' });
    const on = await open({ caps: 'reply,edit', store: new Map([[KEY, 'on']]) });
    const off = await open({ caps: 'reply,edit', store: new Map([[KEY, 'off']]) });
    const empty = await open({ caps: '' });
    const r = { ...pre(opened(absent), 'absent.'), ...pre(opened(on), 'keyOn.'), ...pre(closed(off), 'keyOff.'), ...pre(opened(empty), 'emptyList.') };
    for (const s of [absent, on, off, empty]) s.dom.window.close();
    ok(F(r).length === 0, T + ' a3 neither word: a setCaps list with neither word (an older exe, or the switch OFF) → the page key alone decides, as before the word: absent → loads, \'on\' → loads, \'off\' → tap tiles, no icon, 0 requests; an empty list is such a list — failing: ' + JSON.stringify(F(r)));
  });

  /* a4 — the history before any setCaps, then the On word */
  await row('a4', async () => {
    const s = await open({ caps: undefined });
    const r = pre(closed(s), 'before.');
    r.painted = !!rowOf(s, 'g1') && !s.d.querySelector('#messages .chat-boot');
    await sleep(700);
    /* no pending timer opens it: run every callback the page still has pending (a 5 s timer included; the clock is NOT moved, see LIMITS), then render the log once more */
    r.timersPending = s.pend.size > 0;
    r.timersRan = flush(s) > 0;
    await live(s, 'lv0');
    r.noTimerOpens = !!rowOf(s, 'lv0') && s.reqs.length === 0 && F(closed(s)).length === 0;
    const b0 = { ...s.built };
    s.push('setCaps', 'edit,mediaAutoOn');   // no `reply`: the render below is the gate's own
    await settle(300, rebuilt(s, b0));
    Object.assign(r, pre(opened(s), 'after.'));
    r.oneRender = ['g1', 'g2', 'ap1'].every((id) => (s.built[id] || 0) - (b0[id] || 0) === 1);
    s.dom.window.close();
    /* the same with `reply` in the list (its own late render and the gate's are ONE render) */
    const w = await open({ caps: undefined });
    const w0 = { ...w.built };
    w.push('setCaps', 'reply,edit,mediaAutoOn');
    await settle(300, rebuilt(w, w0));
    Object.assign(r, pre(opened(w), 'withReply.'));
    r['withReply.oneRender'] = ['g1', 'g2', 'ap1'].every((id) => (w.built[id] || 0) - (w0[id] || 0) === 1);
    w.dom.window.close();
    ok(F(r).length === 0, T + ' a4 before setCaps: the history paints BEFORE any setCaps → 0 remote requests, tap tiles, no icon, and 700 ms later, after every pending timer / interval / frame callback of the page was run by hand and a live row re-rendered the log, still closed with 0 (no pending timer, run with the clock unmoved, opens the gate — LIMITS); then a list with `mediaAutoOn` → ONE more render (each row built once more) and the GIFs and the icon load, one request each; with `reply` in the same list it is still ONE render — failing: ' + JSON.stringify(F(r)) + ' requests ' + JSON.stringify(s.reqs));
  });

  /* a5 — a tap loads that one item only */
  await row('a5', async () => {
    const s = await open({ caps: 'reply,edit,mediaAutoOff', rows: [gif('g1', TENOR, 0), gif('g2', GIPHY, 60)] });
    const r = { bothTap: isTap(s, 'g1') && isTap(s, 'g2') && s.reqs.length === 0 };
    tile(s, 'g1').click();
    await settle(60, () => isLoading(s, 'g1', TENOR));
    r.tapLoadsIt = isLoading(s, 'g1', TENOR) && count(s, TENOR) === 1;
    r.onlyIt = s.reqs.length === 1 && isTap(s, 'g2');
    const im = img(s, 'g1');
    im.dispatchEvent(new s.W.Event('load'));
    await sleep(200);
    await live(s, 'lv1');
    r.reRendered = !!rowOf(s, 'lv1');
    r.otherNeverAsked = count(s, GIPHY) === 0 && isTap(s, 'g2');
    r.tappedStays = !!tile(s, 'g1') && tile(s, 'g1').dataset.state !== 'idle';
    r.noErr = !s.errs.length;
    s.dom.window.close();
    ok(F(r).length === 0, T + ' a5 one tap: word Off, two GIFs → a tap on the first loads that one only (1 request, the second stays a tap tile); after its load and a re-render the tapped tile is still open and the second URL was never requested — failing: ' + JSON.stringify(F(r)) + ' requests ' + JSON.stringify(s.reqs));
  });

  /* a6 — the stricter source wins */
  await row('a6', async () => {
    const s = await open({ caps: 'reply,edit,mediaAutoOn', store: new Map([[KEY, 'off']]) });
    const r = pre(closed(s), 'keyOff.');
    s.dom.window.close();
    const t = await open({ caps: 'reply,edit,mediaAutoOn' });
    r.openFirst = F(opened(t)).length === 0;
    t.store.set(KEY, 'off');   // Account › Privacy turned it Off while this chat is open
    const n0 = t.reqs.length;
    await live(t, 'lv2');
    r.offAtNextRender = !!rowOf(t, 'lv2') && isTap(t, 'g1') && isTap(t, 'g2') && noIcon(t, 'ap1') && t.reqs.length === n0;
    t.dom.window.close();
    ok(F(r).length === 0, T + ' a6 stricter source: `mediaAutoOn` + the page key \'off\' → no load (tap tiles, no icon, 0 requests); and with the word On, a key that turns \'off\' while the chat is open holds at the next render — failing: ' + JSON.stringify(F(r)));
  });

  /* a7 — the words come from the setCaps argument only */
  await row('a7', async () => {
    const a = await open({ caps: undefined, env: { mediaAutoOn: true } });
    const b = await open({ caps: 'reply,edit', env: { mediaAutoOff: true } });
    const r = { ...pre(closed(a), 'envOnNoList.'), ...pre(opened(b), 'envOffListNone.') };
    r.envSeen = a.W.SPIXI_ENV.capabilities.mediaAutoOn === true && b.W.SPIXI_ENV.capabilities.mediaAutoOff === true;
    a.dom.window.close(); b.dom.window.close();
    ok(F(r).length === 0, T + ' a7 the list only: `SPIXI_ENV.capabilities.mediaAutoOn` with no setCaps opens nothing (still closed), and `SPIXI_ENV.capabilities.mediaAutoOff` does not close a document whose setCaps list has neither word (empty store → loads) — the words are read from the setCaps argument only — failing: ' + JSON.stringify(F(r)));
  });

  /* a8 — later lists */
  await row('a8', async () => {
    const s = await open({ caps: 'reply,edit,mediaAutoOff' });
    const r = { closedFirst: F(closed(s)).length === 0 };
    const a0 = { ...s.built };
    s.push('setCaps', 'reply,edit,voice');
    await settle(250, frameAfter(s));
    r.neitherKeepsOff = F(closed(s)).length === 0;
    r.neitherNoRender = ['g1', 'g2', 'ap1'].every((id) => (s.built[id] || 0) - (a0[id] || 0) === 0);   // the gate's value did not change: no render
    const b0 = { ...s.built };
    s.push('setCaps', 'mediaAutoOn');
    await settle(300, rebuilt(s, b0));
    r.onOpens = F(opened(s)).length === 0;
    r.oneRender = ['g1', 'g2', 'ap1'].every((id) => (s.built[id] || 0) - (b0[id] || 0) === 1);
    const n0 = s.reqs.length;
    const c0 = { ...s.built };
    s.push('setCaps', 'reply');
    await settle(250, frameAfter(s));
    r.laterNoRender = ['g1', 'g2', 'ap1'].every((id) => (s.built[id] || 0) - (c0[id] || 0) === 0);
    await live(s, 'lv3');
    r.neitherKeepsOn = !!rowOf(s, 'lv3') && isLoading(s, 'g1', TENOR) && hasIcon(s, 'ap1') && s.reqs.length > n0;
    s.dom.window.close();
    ok(F(r).length === 0, T + ' a8 later lists: after Off, a later list with neither word changes nothing (still closed, 0 requests, NO re-render); a later list with `mediaAutoOn` opens it with ONE more render; after On, a later list with neither word re-renders nothing and keeps it open at the next render — failing: ' + JSON.stringify(F(r)));
  });

  /* a9 — a store that throws */
  await row('a9', async () => {
    const off = await open({ caps: 'reply,mediaAutoOff', store: 'throw' });
    const on = await open({ caps: 'reply,mediaAutoOn', store: 'throw' });
    const none = await open({ caps: 'reply', store: 'throw' });
    const wait = await open({ caps: undefined, store: 'throw' });
    const r = { ...pre(closed(off), 'off.'), ...pre(opened(on), 'on.'), ...pre(opened(none), 'neither.'), ...pre(closed(wait), 'noList.') };
    for (const s of [off, on, none, wait]) s.dom.window.close();
    ok(F(r).length === 0, T + ' a9 a store that throws: the page store throws on every read → Off: closed · On: loads (the word decides) · neither word: loads (as before the word) · no setCaps: closed — failing: ' + JSON.stringify(F(r)));
  });
}
