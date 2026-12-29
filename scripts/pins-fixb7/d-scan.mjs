/* ==== fixb7 d-scan — the Scan view of a camera that was allowed before opens WITHOUT the "Allow camera" card: BEHAVIOUR on the BUILT scan shell (jsdom) ====
 * The built Spixi/Resources/Raw/html/scan.html is booted for real (its bundle, its mountScanPage, the real html5QrcodeCamera adapter). Only
 * two things are replaced, both before any shell script runs: `window.Html5Qrcode` (the QR library: a fake whose start() the pin answers by
 * hand: now, never, later; the shell still loads the vendored library, but the property is an accessor that swallows that assignment,
 * so the fake stays, or no library at all) and `setTimeout` (a timer of 1 s or
 * more is only RECORDED, the pin fires it by hand; shorter timers run). localStorage is a shim (jsdom's file: origin has none); the key
 * `spixi.scan.granted` is the host's "allowed before".
 *   d1  allowed before, camera not answered yet — the view is in 'starting': the card is hidden (the attribute and the computed style), the
 *                         frame, the hint and the torch are hidden (nothing claims a live camera), the request was started once, and
 *                         exactly one timer of 1 s to 5 s (the time-out) was set
 *   d2  start succeeds  — 'scanning': card hidden, frame + hint + torch shown, the key kept
 *   d3  start fails     — 'denied': the "Camera access is off" card shown, no frame / hint / torch, the key removed
 *   d4  no answer, the timer fires — 'prompt' (the card "Scan a QR code" with "Allow camera"), the frame / hint / torch hidden, never 'scanning',
 *                         also after EVERY recorded timer has been fired (a timer never moves the view to 'scanning')
 *   d5  late success    — after d4, the start succeeds → 'scanning' (same latch: one request only, no second start)
 *   d6  late failure    — after d4, the start fails → 'denied'
 *   d7  timer after an answer — the timer fired after a success leaves 'scanning', after a failure leaves 'denied'
 *   d8  not allowed before — no key: the 'prompt' card at once (as before), no request, no timer of 1 s to 5 s; a tap on "Allow camera" starts one
 *                         request, success → 'scanning', failure → 'denied', and still no timer
 *   d9  library missing or storage that throws — the 'prompt' card at once (the old path), no 'starting'
 *   d10 no page error in any run
 * LIMITS: jsdom lays nothing out (the card is "not shown" by the `hidden` attribute and the computed `display` of the built stylesheet; no
 *   pixel is looked at: the renders in docs/renders/fixb7-scan do that); the camera is a fake (what the real library does between start()
 *   and its answer is not proven); the time-out is read from the delay of the recorded timer (1 s to 5 s), not from a wall clock; screen
 *   readers are not run: "not in the accessibility tree" is the hidden attribute plus display:none. The fallback keeps the request latched
 *   (the Allow camera button shows its in-flight spinner and a tap sends nothing: d4 reads that as `inFlight`).
 * Deliberate breaks (#802): scripts/pins-fixb7/breaks-d.mjs. */
const KEY = 'spixi.scan.granted';

export default async function (h) {
  const { ok, sleep, root, join, readFileSync, JSDOM, VirtualConsole } = h;
  const T = '★ fixb7 ';
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const until = async (cond, ms = 5000) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 > ms) return false;
      await sleep(20);
    }
  };
  const file = join(root, 'Spixi/Resources/Raw/html/scan.html');
  const errs = [];
  const doms = [];

  /* one boot: { granted, lib, storageThrows } → the page, the fake camera, the timers, the store */
  async function boot({ granted = false, lib = true, storageThrows = false, mode = 'pending' } = {}) {
    const store = new Map(granted ? [[KEY, '1']] : []);
    const cam = { starts: 0, mode, pend: [] };
    const timers = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const dom = new JSDOM(readFileSync(file, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + file, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        const st = w.setTimeout.bind(w);
        w.setTimeout = (fn, ms, ...a) => {
          if (ms >= 1000) { timers.push({ fn, ms, fired: false }); return -timers.length; }
          return st(fn, ms, ...a);
        };
        Object.defineProperty(w, 'localStorage', { configurable: true, value: {
          getItem: (k) => { if (storageThrows) throw new Error('SecurityError'); return store.has(k) ? store.get(k) : null; },
          setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); }, clear: () => store.clear(),
          key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; },
        } });
        {
          const Fake = !lib ? undefined : class {
            constructor(id) { this.id = id; }
            start() {
              cam.starts += 1;
              if (cam.mode === 'ok') return Promise.resolve();
              if (cam.mode === 'fail') return Promise.reject(new Error('NotAllowedError'));
              return new Promise((res, rej) => { cam.pend.push({ res, rej }); });
            }
            stop() { return Promise.resolve(); }
            getRunningTrackCameraCapabilities() { return { torchFeature: () => ({ isSupported: () => true }) }; }   // a camera with a light (one without: pins-pages1/d-signs S4)
            static getCameras() { return Promise.resolve([]); }
          };
          /* the shell then loads the vendored library file: its assignment is swallowed, the fake stays */
          Object.defineProperty(w, 'Html5Qrcode', { configurable: true, get: () => Fake, set() {} });
        }
      },
    });
    doms.push(dom);
    const d = dom.window.document;
    const mounted = await until(() => d.querySelector('.c-scan'));
    await sleep(60);
    const el = d.querySelector('.c-scan');
    const wait0 = timers.find((t) => t.ms >= 1000 && t.ms <= 5000) || null;   // the time-out timer: the only one before the camera answers
    const q = (s) => (el ? el.querySelector(s) : null);
    const cs = (n) => (n ? dom.window.getComputedStyle(n).display : null);
    const p = {
      dom, d, el, cam, timers, store, mounted,
      state: () => (el ? el.dataset.state : null),
      cardEl: () => q('.c-scan__card'),
      cardShown: () => { const c = q('.c-scan__card'); return !!c && !c.hidden && cs(c) !== 'none'; },
      cardHidden: () => { const c = q('.c-scan__card'); return !!c && c.hidden === true && cs(c) === 'none'; },
      title: () => (q('.c-scan__card-title') || {}).textContent,
      cta: () => q('.c-scan__card .c-button'),
      label: () => ((q('.c-scan__card .c-button__label') || {}).textContent || '').trim(),
      frameShown: () => { const n = q('.c-scan__frame'); return !!n && !n.hidden; },
      hintShown: () => { const n = q('.c-scan__hint'); return !!n && !n.hidden; },
      torchShown: () => { const n = q('.c-scan__torch'); return !!n && !n.hidden; },
      torchHidden: () => { const n = q('.c-scan__torch'); return !n || n.hidden === true; },
      waits: () => timers.filter((t) => t.ms >= 1000 && t.ms <= 5000),
      fire: (t) => { t.fired = true; t.fn(); },
      wait0,
      fireWait: () => { const w = wait0 && !wait0.fired ? [wait0] : []; w.forEach((t) => { t.fired = true; t.fn(); }); return w.length; },
      fireAll: () => { for (const t of timers) if (!t.fired) { t.fired = true; try { t.fn(); } catch (e) { errs.push('timer: ' + e.message); } } },
      answerOk: async () => { const x = cam.pend.splice(0); x.forEach((r) => r.res()); await sleep(40); },
      answerFail: async () => { for (let i = 0; i < 4; i++) { const x = cam.pend.splice(0); x.forEach((r) => r.rej(new Error('NotAllowedError'))); await sleep(40); } },
    };
    return p;
  }

  const quiet = (p) => p.state() !== 'scanning' && !p.frameShown() && !p.hintShown() && p.torchHidden();

  /* d1 allowed before, nothing answered */
  {
    const p = await boot({ granted: true });
    row('d1', 'allowed before, camera not answered: the view is in starting, the card is hidden (attribute and display), no frame / hint / torch, one request, one time-out timer (1 s to 5 s)', {
      mounted: p.mounted, starting: p.state() === 'starting', cardHidden: p.cardHidden(), noFrame: !p.frameShown(), noHint: !p.hintShown(), noTorch: p.torchHidden(),
      oneRequest: p.cam.starts >= 1 && p.cam.pend.length >= 1, oneTimer: p.waits().length === 1, notScanning: p.state() !== 'scanning',
    });
  }

  /* d2 success, d3 failure */
  {
    const p = await boot({ granted: true });
    await p.answerOk();
    row('d2', 'allowed before, the start succeeds: scanning, card hidden, frame + hint + torch shown, the key kept', {
      scanning: p.state() === 'scanning', cardHidden: p.cardHidden(), frame: p.frameShown(), hint: p.hintShown(), torch: p.torchShown(), key: p.store.get(KEY) === '1',
    });
    const f = await boot({ granted: true });
    await f.answerFail();
    row('d3', 'allowed before, the start fails: the "Camera access is off" card, no frame / hint / torch, the key removed', {
      denied: f.state() === 'denied', card: f.cardShown(), title: f.title() === 'Camera access is off', retry: f.label() === 'Try again',
      noFrame: !f.frameShown(), noHint: !f.hintShown(), noTorch: f.torchHidden(), keyGone: !f.store.has(KEY),
    });
  }

  /* d4 no answer in time, d5 late success, d6 late failure */
  {
    const p = await boot({ granted: true });
    const before = p.cam.starts;
    const fired = p.fireWait();
    p.fireAll();
    const cta = p.cta();
    row('d4', 'allowed before, no answer: the time-out timer moves the view to the prompt card (Scan a QR code / Allow camera), never to scanning (also after every recorded timer fired); the request stays latched (in flight)', {
      fired: fired === 1, prompt: p.state() === 'prompt', card: p.cardShown(), title: p.title() === 'Scan a QR code', label: p.label() === 'Allow camera',
      quiet: quiet(p), notScanning: p.state() !== 'scanning', noSecondStart: p.cam.starts === before,
      inFlight: !!cta && cta.dataset.loading !== undefined && cta.getAttribute('aria-busy') === 'true',
    });
    const startsAfter = p.cam.starts;
    await p.answerOk();
    row('d5', 'after the fallback to the card, a late success moves the view to scanning (one request, no second start)', {
      scanning: p.state() === 'scanning', cardHidden: p.cardHidden(), frame: p.frameShown(), hint: p.hintShown(), torch: p.torchShown(), noSecondStart: p.cam.starts === startsAfter, key: p.store.get(KEY) === '1',
    });
    const l = await boot({ granted: true });
    l.fireWait();
    await l.answerFail();
    row('d6', 'after the fallback to the card, a late failure moves the view to the "Camera access is off" card', {
      denied: l.state() === 'denied', card: l.cardShown(), title: l.title() === 'Camera access is off', retry: l.label() === 'Try again', keyGone: !l.store.has(KEY), noFrame: !l.frameShown(),
    });
  }

  /* d7 the timer after an answer changes nothing */
  {
    const a = await boot({ granted: true });
    await a.answerOk();
    const n = a.fireWait();
    const b = await boot({ granted: true });
    await b.answerFail();
    const m = b.fireWait();
    row('d7', 'the time-out timer firing after an answer changes nothing: scanning stays scanning, denied stays denied', {
      timerA: n === 1, scanning: a.state() === 'scanning', frame: a.frameShown(), cardHiddenA: a.cardHidden(),
      timerB: m === 1, denied: b.state() === 'denied', title: b.title() === 'Camera access is off',
    });
  }

  /* d8 not allowed before: the card at once, as today */
  {
    const p = await boot({ granted: false });
    const idle = p.cam.starts === 0 && p.waits().length === 0;
    const atOnce = { prompt: p.state() === 'prompt', card: p.cardShown(), title: p.title() === 'Scan a QR code', label: p.label() === 'Allow camera', quiet: quiet(p) };
    p.cta().click();
    await sleep(40);
    const one = p.cam.starts === 1;
    const noTimerA = p.waits().length === 0;
    await p.answerOk();
    const f = await boot({ granted: false });
    f.cta().click();
    await sleep(40);
    const noTimerB = f.waits().length === 0;
    await f.answerFail();
    row('d8', 'not allowed before: the prompt card at once, no request and no time-out timer; a tap on Allow camera starts one request: success scanning, failure denied, still no timer', {
      ...atOnce, idle, oneRequest: one, scanning: p.state() === 'scanning', key: p.store.get(KEY) === '1', denied: f.state() === 'denied', noTimerTapped: noTimerA && noTimerB,
    });
  }

  /* d9 the old path when "allowed before" cannot be used */
  {
    const a = await boot({ granted: true, lib: false });
    const b = await boot({ granted: true, storageThrows: true });
    row('d9', 'a library that is missing, or a storage that throws: the prompt card at once, never starting (the old path)', {
      aPrompt: a.state() === 'prompt', aCard: a.cardShown(), aNoTimer: a.waits().length === 0,
      bPrompt: b.state() === 'prompt', bCard: b.cardShown(), bNoTimer: b.waits().length === 0, bNoStart: b.cam.starts === 0,
    });
  }

  row('d10', 'no page error in any run, none thrown by a timer', { none: errs.length === 0 || JSON.stringify(errs.slice(0, 3)) });
  for (const d of doms) { try { d.window.close(); } catch (e) { /* closed */ } }
}
