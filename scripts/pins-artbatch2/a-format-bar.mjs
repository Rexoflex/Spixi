/* ==== artbatch2 item 1 (ruling 2608 (3), DECISIONS #2701) — the format bar follows the selection, clear of the system text menu ====
 * The BUILT chat.html in jsdom, phone and desktop boot:
 *  (1) a selection in the field opens the bar; an empty selection closes a bar that the selection opened; a bar that the toggle
 *      opened stays with no selection; a bar that the user closed over a selection (toggle, Esc) stays closed until that selection is gone
 *  (2) an IME: no open while composing, a tap on a button edits nothing; the open comes with compositionend
 *  (3) the PLACE: the bar is a full row of the composer's flow (never absolute / fixed); on the phone it stands AFTER the field and
 *      the send disc (under the field), on desktop before them; the recording and the @ picker still hide it
 *  (4) the button of a format that the unwrap would take off is pressed ("true"), by the unwrap's own rule; the others are not
 *  (5) a tap on a button keeps the selection and never closes the bar in between; the third tap of a triple tap does nothing
 *  (6) a pointer that is down in the field holds the open back until it is up or cancelled
 *  (7) the slot's new height reaches the log's reserve (--composer-h) through the ONE observer that is there
 *  (8) the document listeners: three while the field has the focus, none after it, never twice, none after the composer is gone
 * LIMITS: jsdom has no layout and no system menu: the picture is the walk's (docs/walk-artbuild2.md). (3) reads the cascade.
 * Deliberate breaks (scripts/pins-artbatch2/breaks.mjs): the close of an empty selection out → (1) · the bar absolute above the
 *  field again → (3) · the desktop order for every platform → (3) · the IME guard out of sync() → (2) · the held guard out → (6) ·
 *  the editing guard out → (5) · hear(false) on blur out → (8) · fmtWrapped always '' → (4). */
import { b1Kit } from '../pins-s9/b1-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';
export default async function (h) {
  const { ok, sleep } = h;
  const K = b1Kit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o));
  const open = async (mobile) => {
    const s = await K.open({ group: false, mobile });
    const d = s.d, W = s.W;
    const inp = d.querySelector('.c-composer__input'), bar = d.querySelector('.c-composer > .c-fmtbar'), aa = d.querySelector('.c-fmtbar-toggle');
    const fire = (el, t, o = {}) => el.dispatchEvent(new W.Event(t, { bubbles: true, cancelable: true, ...o }));
    const sel = (a, b) => { inp.setSelectionRange(a, b); fire(d, 'selectionchange'); };
    const btn = (k) => bar.querySelector('[data-fmt="' + k + '"]');
    const pressed = () => ['bold', 'italic', 'strike', 'code'].filter((k) => btn(k).getAttribute('aria-pressed') === 'true').join();
    return { s, d, W, inp, bar, aa, fire, sel, btn, pressed, close: () => { try { W.close(); } catch (_) {} } };
  };
  let t = null;
  try {
    t = await open(true);
    const { d, W, inp, bar, aa, fire, sel, btn, pressed } = t;
    /* (8) first: count what the document gets */
    const TYPES = ['selectionchange', 'pointerup', 'pointercancel'];
    const live = new Map();
    const add = d.addEventListener.bind(d), rem = d.removeEventListener.bind(d);
    const key = (ty, fn, o) => TYPES.includes(ty) && /onDoc|hear|held = false/.test(String(fn)) ? ty + '|' + !!(o === true || (o && o.capture)) : '';
    d.addEventListener = (ty, fn, o) => { const k = key(ty, fn, o); if (k) { const S = live.get(k) || new Set(); S.add(fn); live.set(k, S); } return add(ty, fn, o); };
    d.removeEventListener = (ty, fn, o) => { const k = key(ty, fn, o); if (k && live.get(k)) live.get(k).delete(fn); return rem(ty, fn, o); };
    const n = () => [...live.values()].reduce((x, S) => x + S.size, 0);

    inp.value = 'hello world';
    inp.focus();
    const r8 = { focus3: n() === 3 };
    const r1 = { closedAtFirst: bar.hidden };
    sel(6, 11);
    r1.opens = !bar.hidden && aa.getAttribute('aria-pressed') === 'true';
    sel(7, 9); r1.staysOnMove = !bar.hidden;
    sel(11, 11);
    r1.closesEmpty = bar.hidden && aa.getAttribute('aria-pressed') === 'false';
    aa.click(); sel(3, 3); r1.toggleStays = !bar.hidden;
    sel(0, 5); sel(5, 5); r1.toggleStaysAfterSel = !bar.hidden;
    aa.click(); r1.toggleCloses = bar.hidden;
    sel(0, 5); aa.click(); sel(0, 4); r1.toggleMutes = bar.hidden;
    sel(4, 4); sel(0, 5); r1.mutedUntilGone = !bar.hidden;
    inp.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    inp.dispatchEvent(new W.KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
    r1.escMutes = bar.hidden && inp.selectionStart === 0 && inp.selectionEnd === 5;
    sel(2, 2);
    ok(all(r1), '★ artbatch2 (1): a text selection opens the format bar, an empty one closes it; a bar the toggle opened stays; the toggle or Esc over a selection keeps it closed until that selection is gone' + rep(r1));

    /* (2) */
    const r2 = {};
    fire(inp, 'compositionstart');
    sel(0, 5); r2.noOpen = bar.hidden;
    aa.click(); await sleep(380); btn('bold').click(); r2.noEdit = inp.value === 'hello world';
    aa.click(); sel(2, 2);
    inp.setSelectionRange(0, 5); fire(inp, 'compositionend'); r2.opensAfter = !bar.hidden;
    sel(2, 2); r2.closes = bar.hidden;
    ok(all(r2), '★ artbatch2 (2): while an IME composes a selection does not open the bar and a button edits nothing; the bar comes when the composition ends' + rep(r2));

    /* (4) */
    const r4 = {};
    const at = (v, a, b) => { inp.value = v; sel(0, 0); sel(a, b); return pressed(); };
    r4.outside = at('a *bold* z', 3, 7) === 'bold';
    r4.inside = at('a *bold* z', 2, 8) === 'bold';
    r4.trimmed = at('a *bold* z', 1, 9) === 'bold';
    r4.italic = at('_x y_ z', 1, 4) === 'italic';
    r4.code = at('`x` z', 1, 2) === 'code';
    r4.plain = at('a *bold* z', 0, 1) === '';
    r4.star = at('a*b*c', 2, 3) === '';
    r4.partOf = at('a *bold* z', 3, 5) === '';
    sel(1, 1); aa.click(); r4.caret = !bar.hidden && pressed() === '';
    aa.click();
    ok(all(r4), '★ artbatch2 (4): the button of the active format is pressed by the rule of the unwrap (the marks just outside or just inside the selection, one node of the grammar); a literal star, a part of a word and a caret press nothing' + rep(r4));

    /* (5) */
    const r5 = {};
    inp.value = 'hello world'; sel(0, 0); sel(6, 11);
    btn('bold').click(); r5.thirdTap = inp.value === 'hello world';
    await sleep(380);
    const hid = []; const mo = new W.MutationObserver((l) => hid.push(...l)); mo.observe(bar, { attributes: true, attributeFilter: ['hidden'] });
    btn('bold').click(); await sleep(20);
    r5.wrap = inp.value === 'hello *world*' && inp.selectionStart === 7 && inp.selectionEnd === 12 && !bar.hidden && pressed() === 'bold';
    btn('bold').click(); await sleep(20);
    r5.unwrap = inp.value === 'hello world' && inp.selectionStart === 6 && inp.selectionEnd === 11 && !bar.hidden && pressed() === '';
    const md = new W.MouseEvent('mousedown', { bubbles: true, cancelable: true }); btn('code').dispatchEvent(md);
    r5.keepsFocus = md.defaultPrevented && d.activeElement === inp;
    await sleep(10); mo.disconnect(); r5.steady = hid.length === 0;
    ok(all(r5), '★ artbatch2 (5): a tap on a bar button keeps the selection and the bar stays (it never closes and opens inside one edit); a tap in the first 350 ms of a bar that just came up does nothing' + rep(r5));

    /* (6) */
    const r6 = {};
    sel(0, 0);
    fire(inp, 'pointerdown'); sel(0, 5); r6.held = bar.hidden;
    fire(d, 'pointerup'); r6.up = !bar.hidden;
    sel(0, 0); fire(inp, 'pointerdown'); sel(0, 5); r6.held2 = bar.hidden; fire(d, 'pointercancel'); r6.cancel = !bar.hidden;
    sel(0, 0); { const e = new W.Event('pointerdown', { bubbles: true }); e.pointerType = 'mouse'; e.button = 2; inp.dispatchEvent(e); } sel(0, 5); r6.rightClick = !bar.hidden; fire(d, 'pointerup');
    ok(all(r6), '★ artbatch2 (6): while a pointer that began in the field is down the bar waits (the row must not move the text under the finger); it comes with pointerup or pointercancel; a right click never holds it' + rep(r6));

    /* (3) */
    const r3 = {};
    const place = (x) => { const C = cascade(x.W); const comp = x.d.querySelector('.c-composer'); const w = (e, p) => String(C.win(e, p) || '').replace(/\s+/g, ' ').trim();
      const ord = (e) => Number(w(e, 'order') || 0);
      return { flow: !/absolute|fixed/.test(w(x.bar, 'position')) && !w(x.bar, 'bottom') && /100%/.test(w(x.bar, 'flex') || w(x.bar, 'flex-basis')) && w(comp, 'flex-wrap') === 'wrap',
        bar: ord(x.bar), field: ord(x.d.querySelector('.c-composer__field')), send: ord(x.d.querySelector('.c-composer__action')), disp: w(x.bar, 'display'), comp, w }; };
    const ph = place(t);
    r3.phoneUnder = ph.flow && ph.bar > ph.field && ph.bar > ph.send;
    ph.comp.setAttribute('data-rec', 'recording'); r3.recHides = ph.w(bar, 'display') === 'none'; ph.comp.removeAttribute('data-rec');
    r3.shown = ph.disp === 'flex';
    const css = h.stripCssComments(h.readFileSync(h.join(h.root, 'src/styles/components/format-bar.css'), 'utf8'));
    r3.pickerHides = /\.c-composer:has\(> \.c-composer__mentions\) > \.c-fmtbar\s*\{\s*display:\s*none;?\s*\}/.test(css);

    /* (8) */
    inp.blur(); r8.blur0 = n() === 0;
    inp.focus(); fire(inp, 'pointerdown'); fire(d, 'pointerup'); r8.never2 = n() === 3;
    fire(inp, 'compositionstart'); d.querySelector('.c-composer').remove(); fire(d, 'selectionchange');   // gone in the middle of a composition
    r8.gone = n() === 0;
    ok(all(r8), '★ artbatch2 (8): the format bar listens on the document only while the field has the focus — three listeners, never twice, none after a blur, none after the composer is gone' + rep(r8));
    r3.noErr = K.noErr(t.s.errs);
    t.close(); t = await open(false);
    const dk = place(t);
    r3.desktopAbove = dk.flow && dk.bar < dk.field && dk.bar < dk.send;
    t.inp.value = 'one two'; t.inp.focus(); t.sel(0, 3); r3.desktopOpens = !t.bar.hidden;
    r3.noErr2 = K.noErr(t.s.errs);
    ok(all(r3), '★ artbatch2 (3): the bar is a full row of the composer, never a layer above it: UNDER the field on the phone (the system text menu floats above the selection), above the field on desktop; a recording and the @ picker hide it' + rep(r3));

    /* (7) */
    t.close(); t = null;
    const r7 = {};
    const seen = [];
    const hh = { ...h, JSDOM: class extends h.JSDOM { constructor(html, o) { const bp = o.beforeParse; super(html, { ...o, beforeParse(w) { bp(w); w.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe(el) { seen.push([el, this.cb]); } unobserve() {} disconnect() {} }; } }); } } };
    const s7 = await b1Kit(hh).open({ group: false, mobile: true });
    try {
      const slot = s7.d.getElementById('chat-composer'), canvas = s7.d.querySelector('.c-chat-canvas');
      const ob = seen.filter(([el]) => el === slot);
      r7.oneObserver = ob.length === 1;
      let hPx = 58; Object.defineProperty(slot, 'offsetHeight', { configurable: true, get: () => hPx });
      ob[0][1]([{ target: slot }]); await sleep(60);
      r7.before = canvas.style.getPropertyValue('--composer-h') === '58px';
      hPx = 118; ob[0][1]([{ target: slot }]); await sleep(60);
      r7.after = canvas.style.getPropertyValue('--composer-h') === '118px';
      const page = h.stripCssComments(h.readFileSync(h.join(h.root, 'src/shells/chat.html'), 'utf8'));
      r7.reserve = /#messages::after\s*\{[^}]*height:\s*calc\(var\(--composer-h, 0px\)/.test(page);
    } finally { try { s7.W.close(); } catch (_) {} }
    ok(all(r7), '★ artbatch2 (7): the taller composer reaches the log: the one slot observer writes its height into --composer-h, the room under the last message' + rep(r7));
  } catch (e) { ok(false, '★ artbatch2 format bar threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  finally { if (t) t.close(); }
}
