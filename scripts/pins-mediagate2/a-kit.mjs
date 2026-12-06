/* ==== mediagate2 a — the shared boot of the a-* pins: a BUILT shell in jsdom, C#'s pushes through executeUiCommand with
 * base64 arguments, the outgoing ixian: commands captured at the Location href setter, an in-memory page store installed
 * before the shell parses. Not a pin module (not in the loader list) — imported by a-settings and a-chat.
 * WAITS: every wait is a CONDITION with an upper limit (LIMIT, 20 s): the boot waits for the shell's own ready signal (the
 * captured `ixian:onload`, sent at the window's load event), for the document's readyState `complete`, and for the two
 * functions it pushes through, `window.executeUiCommand` and `window.setCaps`, to exist. A wait that runs out throws INSIDE the
 * caller's row (`row` below catches it), so the row is red with the reason and nothing leaves the module.
 * `settle` (two animation frames of the page, then 30 ms) is not a boot wait: it lets the page's own queued frame and the
 * bridge's outbox run before a check that something did NOT happen. */
export const KEY = 'spixi.media.autoload';
export const LIMIT = 20000;

export function aKit(h) {
  const { ok, root, join, readFileSync, JSDOM, VirtualConsole, sleep } = h;
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const pre = (o, p) => Object.fromEntries(Object.entries(o).map(([k, v]) => [p + k, v]));

  /* → true when cond() turned truthy inside the limit, else false; a throwing cond counts as "not yet" */
  const until = async (cond, limit = LIMIT) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 >= limit) return false;
      await sleep(15);
    }
  };
  /* the same, but a wait that runs out is an error of the row */
  const need = async (what, cond, limit = LIMIT) => { if (!(await until(cond, limit))) throw new Error('waited ' + limit + ' ms for: ' + what); };

  /* file: the built shell's name · store: a Map (the page store) or 'throw' (every read and write throws) ·
     env: SPIXI_ENV.capabilities before the shell parses · query: the page's query string · imgSpy: record every remote
     http(s) URL written to an <img> src (property or attribute) in `reqs` */
  const boot = async (file, { store = new Map(), env = null, query = '', imgSpy = false } = {}) => {
    const html = join(root, 'Spixi/Resources/Raw/html', file);
    const errs = [], sent = [], reqs = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html + (query ? '?' + query : ''), virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((s) => s.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { const c = String(v); if (/^ixian:/.test(c)) sent.push(c); } });
        const boom = () => { throw new w.Error('store'); };
        Object.defineProperty(w, 'localStorage', { configurable: true, value: store === 'throw'
          ? { getItem: boom, setItem: boom, removeItem: boom, clear: boom, key: boom, get length() { return boom(); } }
          : { getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null), setItem: (k, v) => { store.set(String(k), String(v)); },
            removeItem: (k) => { store.delete(String(k)); }, clear: () => store.clear(), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } } });
        if (env) w.SPIXI_ENV = { capabilities: env };
        if (imgSpy) {
          const remote = (v) => { try { return /^https?:$/.test(new w.URL(String(v), 'file://' + html).protocol); } catch (e) { return false; } };
          const P = w.HTMLImageElement.prototype;
          const dsc = Object.getOwnPropertyDescriptor(P, 'src');
          Object.defineProperty(P, 'src', { configurable: true, get() { return dsc.get.call(this); }, set(v) { if (remote(v)) reqs.push(String(v)); dsc.set.call(this, v); } });
          const setAttr = w.Element.prototype.setAttribute;
          w.Element.prototype.setAttribute = function (n, v) { if (this instanceof w.HTMLImageElement && String(n).toLowerCase() === 'src' && remote(v)) reqs.push(String(v)); return setAttr.call(this, n, v); };
        }
      },
    });
    const W = dom.window, d = W.document;
    const s = { dom, W, d, errs, sent, reqs, store, push: (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x)))) };
    const ready = await until(() => sent.includes('ixian:onload') && d.readyState === 'complete' && typeof W.executeUiCommand === 'function' && typeof W.setCaps === 'function');
    if (!ready) { try { W.close(); } catch (e) { /* best effort */ } throw new Error('the built ' + file + ' did not send ixian:onload and expose executeUiCommand / setCaps within ' + LIMIT + ' ms'); }
    return s;
  };
  /* two animation frames of the page (bounded), then a short pause: the page's queued frame work and outbox have run */
  const settle = async (s) => {
    let done = false;
    try { s.W.requestAnimationFrame(() => s.W.requestAnimationFrame(() => { done = true; })); } catch (e) { done = true; }
    await until(() => done, 2000);
    await sleep(30);
  };
  /* one pin row: fn(r, keep) fills the keys of r (true = good) and gives every booted shell to keep() so its window is
     closed afterwards; a throw (a wait that ran out, a missing node) is one more failing key — never a throw of the module */
  const row = async (label, fn) => {
    const r = {}, opened = [];
    const keep = (s) => { opened.push(s); return s; };
    try { await fn(r, keep); } catch (e) { r['threw: ' + String((e && e.message) || e).replace(/["\\\]]/g, '').slice(0, 160)] = false; }
    for (const s of opened) { try { s.W.close(); } catch (e) { /* best effort */ } }
    ok(F(r).length === 0 && Object.keys(r).length > 0, label + ' — failing: ' + JSON.stringify(F(r)));
  };
  return { boot, until, need, settle, row, F, pre, b64 };
}
