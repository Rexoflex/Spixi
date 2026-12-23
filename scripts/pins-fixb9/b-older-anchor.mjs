/* fixb9 item 2 — the row that the reader reads keeps its place when older messages load (ruling 2608 (2)).
 * Behaviour on the BUILT chat.html in jsdom with the fixed layout of pins-photo1b/a-kit.mjs `geom`, plus a MODEL of the engine's own
 * scroll anchoring: when the position or a rectangle is read (a forced layout) and the first visible row moved in the flow while
 * scrollTop > 0, the model moves scrollTop by that much, as Chromium does and WebKit does from iOS 27. Each case runs with the
 * model ON and OFF (older WebKit). The 8 s guard is shortened to 400 ms; no other timer is touched.
 * (P6) moves the clock of the page past the 3 s deadline of the old transport's anchor, which would act on that render too.
 * Breaks: breaks.mjs (b1 to b5). LIMITS: a model, not an engine. The px proof is the Chromium measure in DECISIONS #2787; WebKit
 * was not run. */
import { photo1bKit } from '../pins-photo1b/a-kit.mjs';
export default async function (h) {
  const { ok } = h;
  const K = photo1bKit(h);
  const { sleep, NOW } = K;
  const T = NOW - 5 * 86400;
  const all = [];
  for (let i = 0; i < 160; i++) all.push(K.txt('b' + i.toString(16).padStart(4, '0'), Math.floor(i / 2) % 2 === 0, T + i * 400, 'row ' + i));
  const CAPS = 'olderInsert,olderAnchor1';

  /* the engine's scroll anchoring over the geometry of the kit */
  const engine = (s, on) => {
    const { W, box } = s;
    const st = Object.getOwnPropertyDescriptor(box, 'scrollTop'), sh = Object.getOwnPropertyDescriptor(box, 'scrollHeight');
    const rect = W.Element.prototype.getBoundingClientRect;
    let a = null;
    const y = (el) => rect.call(el).top;
    const pick = () => { a = null; const top = y(box); for (const el of box.children) { if (el.dataset.msgid === undefined) continue; const r = rect.call(el); if (r.bottom > top) { a = { el, y: r.top }; return; } } };
    const settle = () => { if (on && a && a.el.isConnected && st.get.call(box) > 0) { const d = y(a.el) - a.y; if (d) st.set.call(box, st.get.call(box) + d); } pick(); };
    Object.defineProperty(box, 'scrollTop', { configurable: true, get() { settle(); return st.get.call(box); }, set(v) { settle(); st.set.call(box, v); pick(); } });
    Object.defineProperty(box, 'scrollHeight', { configurable: true, get() { settle(); return sh.get.call(box); } });
    W.Element.prototype.getBoundingClientRect = function () { settle(); return rect.call(this); };
    /* offsetTop of a child of the log (jsdom: always 0) — the old transport's anchor reads it */
    Object.defineProperty(W.HTMLElement.prototype, 'offsetTop', { configurable: true, get() { settle(); return this.parentElement === box ? y(this) - y(box) + st.get.call(box) : 0; } });
    pick();
  };
  const boot = async (on, { caps = CAPS, at = 300 } = {}) => {
    const s = await K.boot({ beforeParse(w) { const t = w.setTimeout.bind(w); w.setTimeout = (f, ms, ...r) => t(f, ms === 8000 ? 400 : ms, ...r); } });
    /* the heights that Chromium shows: at rest 0 (0.01 here: the kit reads 0 as "use the default"), the loading row 56, the retry pill 44 */
    K.geom(s, { heightOf: (n) => (!n.classList.contains('chat-older') ? 0 : n.classList.contains('chat-older--idle') ? 0.01 : n.querySelector('.chat-older__btn') ? 44 : 56) });
    K.open(s, { caps, items: all.slice(100, 150) });
    await sleep(2300);   // the boot re-pin is over
    engine(s, on);
    s.box.scrollTop = at;
    const id = [...s.box.children].find((el) => el.dataset.msgid !== undefined && el.getBoundingClientRect().bottom > 100 + 200).dataset.msgid;   // a row inside the view, 200 px down
    s.y = () => { const el = s.W.__p1bRows.get(id); return el && el.isConnected ? el.getBoundingClientRect().top : NaN; };
    s.y0 = s.y();
    s.seen = {};
    s.mark = (n) => { s.seen[n] = Math.round((s.y() - s.y0) * 10) / 10; };
    s.ask = () => { s.box.dispatchEvent(new s.W.Event('scroll')); };
    s.loading = () => !!s.box.querySelector('.chat-older .c-history-loading__spinner');
    s.asks = () => s.sent.filter((c) => c === 'ixian:loadmore').length;
    return s;
  };
  const still = (o) => Object.values(o).every((d) => Math.abs(d) <= 1);
  const both = async (run) => { const out = {}; for (const on of [true, false]) out[on ? 'anchoring' : 'none'] = await run(on); return out; };
  const good = (o) => Object.values(o).every((x) => x.ok && still(x.seen));

  /* (P1) the loading row, then the answer with rows, then a render long after */
  const p1 = await both(async (on) => {
    const s = await boot(on);
    try {
      s.ask(); s.mark('loading row'); const l = s.loading();
      K.page(s, all.slice(50, 100)); s.mark('rows');
      await sleep(60); s.mark('settled');
      s.box.scrollTop = s.box.scrollTop + 900;   // the reader goes on: nothing may stay armed
      const el = s.W.__p1bRows.get(all[112].a[0]), y1 = el.getBoundingClientRect().top;
      s.push('addThem', ...K.txt('bnew', false, NOW, 'new').a);
      await sleep(60);
      s.seen['later message'] = Math.round(s.W.__p1bRows.get(all[112].a[0]).getBoundingClientRect().top - y1);
      return { ok: l && s.asks() === 1 && s.W.__p1bRows.has(all[50].a[0]), seen: s.seen };
    } finally { s.close(); }
  });
  ok(good(p1), 'fixb9 (P1): the reader\'s row keeps its y (1 px) through the paint of the loading row, the answer with 50 older rows and a new message after it, with and without scroll anchoring in the engine — ' + JSON.stringify(p1));

  /* (P2) an empty answer: the end of the history, and more to come (the retry pill), its tap, the rows */
  const p2 = await both(async (on) => {
    const s = await boot(on), e = await boot(on);
    try {
      e.ask(); e.mark('loading row'); e.push('messagesDone', 'false'); e.mark('end'); await sleep(60); e.mark('end settled');
      s.ask(); s.push('messagesDone', 'true'); s.mark('retry pill');
      const btn = s.box.querySelector('.chat-older__btn:not([disabled])');
      if (btn) btn.click();
      s.mark('retry tap'); const l = s.loading();
      K.page(s, all.slice(50, 100)); s.mark('rows');
      await sleep(30);   // the outbox of the bridge sends the second command in its own task
      return { ok: !!btn && l && s.asks() === 2 && !e.loading(), seen: { ...e.seen, ...s.seen } };
    } finally { s.close(); e.close(); }
  });
  ok(good(p2), 'fixb9 (P2): an empty answer (the end of the history; more to come = the retry pill), the tap on the pill and its rows keep the row — ' + JSON.stringify(p2));

  /* (P3) no answer: the guard paints the retry pill; the tap; the rows */
  const p3 = await both(async (on) => {
    const s = await boot(on);
    try {
      s.ask(); s.mark('loading row');
      await sleep(520); s.mark('time-out');
      const btn = s.box.querySelector('.chat-older__btn:not([disabled])');
      if (btn) btn.click();
      s.mark('retry tap');
      K.page(s, all.slice(50, 100)); s.mark('rows');
      return { ok: !!btn && s.asks() === 2, seen: s.seen };
    } finally { s.close(); }
  });
  ok(good(p3), 'fixb9 (P3): the time-out, its retry pill, the tap and the late rows keep the row — ' + JSON.stringify(p3));

  /* (P4) the old transport: clearMessages, one push per row, the 250 ms burst timer — the re-flush anchor of requestOlder */
  const p4 = await both(async (on) => {
    const s = await boot(on, { caps: '' });
    try {
      s.ask(); s.mark('loading row');
      s.push('clearMessages', 'true');
      for (const it of all.slice(50, 150)) s.push(it.f, ...it.a);
      await sleep(450); s.mark('re-flush');
      return { ok: s.W.__p1bRows.has(all[50].a[0]), seen: s.seen };
    } finally { s.close(); }
  });
  ok(good(p4), 'fixb9 (P4): the re-flush of an older app file (no messagesDone) keeps the row — ' + JSON.stringify(p4));

  /* (P6) the reader goes on while the loading row stands, and a render comes before the answer: the prepend anchor of requestOlder is not armed */
  const p6 = await both(async (on) => {
    const s = await boot(on);
    try {
      s.ask();   // the swap itself is (P1)
      s.box.scrollTop = s.box.scrollTop + 120;
      s.y0 = s.y();
      const now = s.W.Date.now.bind(s.W.Date); s.W.Date.now = () => now() + 3500;
      s.push('addThem', ...K.txt('bnew', false, NOW, 'new').a);
      await sleep(80);
      s.mark('a render while it loads');
      return { ok: s.loading() && s.W.__p1bRows.has('bnew'), seen: s.seen };
    } finally { s.close(); }
  });
  ok(good(p6), 'fixb9 (P6): the reader scrolls on while the loading row stands; a new message is drawn before the answer, after the 3 s deadline of the anchor of the old transport: the list does not snap back — ' + JSON.stringify(p6));

  /* (P5) at the end of the log a new message still pins · a page in flight keeps its own anchor when the pill is tapped over it */
  const p5 = await both(async (on) => {
    const s = await boot(on, { at: 1e6 }), t = await boot(on);
    try {
      s.push('addThem', ...K.txt('bnew', false, NOW, 'new').a);
      await sleep(60);
      const gap = s.box.scrollHeight - s.box.clientHeight - s.box.scrollTop;
      t.ask(); t.push('messagesDone', 'true');                                                       // the retry pill is on glass
      t.push('addMessages', JSON.stringify({ strs: [], items: all.slice(50, 100) }), 'prepend');     // a page of a quote jump, still in flight
      const btn = t.box.querySelector('.chat-older__btn:not([disabled])'); if (btn) btn.click();
      t.mark('tap over a page in flight');
      await sleep(400); t.mark('the burst timer paints it');
      return { ok: gap <= 1 && !!btn && t.W.__p1bRows.has(all[50].a[0]), gap, seen: t.seen };
    } finally { s.close(); t.close(); }
  });
  ok(good(p5), 'fixb9 (P5): a new message at the end still pins the log at its end; a tap on the pill while a page is in flight leaves the anchor of that page — ' + JSON.stringify(p5));
}
