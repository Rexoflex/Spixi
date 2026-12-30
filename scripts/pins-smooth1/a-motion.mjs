/* A part that opens in its place moves what stands under it, nothing jumps: the BUILT chat page in jsdom with a stand-in for
 * element.animate. What a frame really shows (pixels, times, layouts) is frames.mjs, in Chromium, by hand.
 *  (1) unfold: opens from nothing, ends with no style of its own; closing it is inert and in sight until the last frame, then hidden; a call
 *      in the middle goes on from the height on the screen and the old end does nothing; a cut text goes between its two heights; the part
 *      that makes room for another one takes the same time
 *  (2) at once with reduced motion and where element.animate is missing
 *  (3) keepInPlace: the scroller takes up what a row was moved by, in the same call and in each frame while a part moves; the six steps use it
 *  (4) each part uses it: the six steps, the payments, Read more, Advanced (open until it is shut), the link field, the receipt
 *  (5) no page error
 * LIMITS: jsdom has no layout: heights and places are stand-ins. Breaks: breaks.mjs. */
import { b1Kit } from '../pins-s9/b1-kit.mjs';
export default async function (h) {
  const { ok } = h, K = b1Kit(h);
  const all = (o) => Object.values(o).every((x) => x === true), rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o));
  let s = null;
  try {
    s = await K.open({ group: false, mobile: true, caps: 'reply,edit,voice' });
    const { d, W } = s, S = W.Spixi, E = W.Element.prototype, runs = [];
    E.animate = function (frames, opts) { const a = { el: this, frames, opts, cancel() { this.off = true; }, onfinish: null, playState: 'running' }; runs.push(a); return a; };
    const end = (a) => a && a.onfinish && a.onfinish(), last = () => runs[runs.length - 1];
    const rect = (n, f) => { n.getBoundingClientRect = () => { const r = f(); return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, ...r }; }; };
    const host = d.createElement('div'); d.body.append(host);
    const box = (hidden) => { const p = d.createElement('div'); p.hidden = hidden; host.append(p); return p; };

    /* (1) */
    const r1 = {}, p = box(true); let seen = 200, done = 0; rect(p, () => ({ height: p.hidden ? 0 : seen }));
    S.unfold(p, true, { done: () => { done++; } }); const a1 = last();
    r1.opens = !p.hidden && !p.inert && a1.frames[0].height === '0px' && a1.frames[0].opacity === 0 && a1.frames[1].height === '200px' && done === 0;
    end(a1); r1.auto = !p.getAttribute('style') && done === 1;
    S.unfold(p, false); const a2 = last(); r1.closing = p.inert === true && !p.hidden && p.style.height === '0px' && a2.frames[1].height === '0px' && a2.opts.duration < a1.opts.duration;
    seen = 80; a2.cancel = function () { this.off = true; seen = 200; };
    S.unfold(p, true); const a3 = last(); end(a2);
    r1.middle = a2.off === true && a3.frames[0].height === '80px' && a3.frames[1].height === '200px' && a3.opts.duration < a1.opts.duration && !p.hidden && p.inert === false;
    end(a3); S.unfold(p, false); end(last()); r1.shut = p.hidden && !p.getAttribute('style') && p.inert === false;
    const t = box(false); t.dataset.cut = ''; rect(t, () => ({ height: 'cut' in t.dataset ? 60 : 240 })); const cut = { shut: (on) => t.toggleAttribute('data-cut', on) };
    S.unfold(t, true, cut); const c1 = last(); end(c1); S.unfold(t, false, cut); const c2 = last(); const still = !('cut' in t.dataset); end(c2);
    r1.cut = c1.frames.map((f) => f.height).join() === '60px,240px' && c2.frames.map((f) => f.height).join() === '240px,60px' && c2.frames[1].opacity === 1 && still && 'cut' in t.dataset && !t.hidden;
    seen = 200; p.hidden = false; S.unfold(p, false, { swap: true }); r1.swap = last().opts.duration === a1.opts.duration; end(last());
    ok(all(r1), '★ smooth1 (1): a part opens from nothing to its own height and closes back, inert and in sight until the last frame; a tap in the middle goes on from there; a cut text keeps its lines' + rep(r1));

    /* (2) */
    const r2 = {}, q = box(true), mm = W.matchMedia, n0 = runs.length; let ends = 0;
    W.matchMedia = () => ({ matches: true }); S.unfold(q, true, { done: () => { ends++; } }); r2.reduced = !q.hidden && ends === 1 && runs.length === n0; W.matchMedia = mm;
    q.animate = undefined; try { S.unfold(q, false, { done: () => { ends++; } }); } catch (e) { ends = 0; } r2.old = q.hidden && ends === 2 && !q.getAttribute('style');
    ok(all(r2), '★ smooth1 (2): reduced motion, or no element.animate: the part changes at once' + rep(r2));

    /* (3) */
    const r3 = {}, sc = d.createElement('div'), row = d.createElement('button'); sc.style.overflowY = 'auto'; sc.append(row); host.append(sc);
    let y = 400; Object.defineProperty(sc, 'scrollTop', { value: 300, writable: true }); rect(row, () => ({ top: y - (sc.scrollTop - 300) }));
    S.keepInPlace(row, () => { y = 150; }); r3.up = sc.scrollTop === 50 && row.getBoundingClientRect().top === 400;
    S.keepInPlace(row, () => {}); r3.still = sc.scrollTop === 50;
    const ticks = [], raf = W.requestAnimationFrame, tick = () => ticks.splice(0).forEach((f) => f(0)); W.requestAnimationFrame = (f) => ticks.push(f);
    const g = box(false); rect(g, () => ({ height: 100 })); S.keepInPlace(row, () => S.unfold(g, false)); y -= 30; tick(); r3.frame = sc.scrollTop === 20; y -= 5; tick(); r3.nextFrame = sc.scrollTop === 15;
    end(last()); tick(); r3.ends = ticks.length === 0;
    const steps = S.createSettingsHowTo({ storage: null }); host.append(steps); const area = [...steps.querySelectorAll('*')].find((n) => /auto|scroll/.test(W.getComputedStyle(n).overflowY)), h5 = steps.querySelectorAll('.c-settings-howto__head')[4]; let up = 0;
    if (area) { Object.defineProperty(area, 'scrollTop', { value: 200, writable: true }); rect(h5, () => ({ top: 300 - up - (area.scrollTop - 200) })); h5.click(); up = 40; tick(); }
    r3.steps = !!area && area.scrollTop === 160; end(last()); ticks.length = 0; W.requestAnimationFrame = raf;
    ok(all(r3), '★ smooth1 (3): a row that something above it moves stays under the finger: the scroller takes it up' + rep(r3));

    /* (4) */
    const r4 = {}, tap = (n) => { const i = runs.length; n.click(); return runs.slice(i).filter((a) => a.frames[0].height !== undefined); }, only = (l, n) => l.length === 1 && l[0].el === n;
    const how = S.createSettingsHowTo({ storage: null }); host.append(how);
    const heads = [...how.querySelectorAll('.c-settings-howto__head')], reg = (i) => heads[i].nextElementSibling;
    let l = tap(heads[1]); r4.step = only(l, reg(1)) && !!reg(1).firstChild; end(l[0]);
    l = tap(heads[4]); r4.swap = l.length === 2 && l[0].el === reg(1) && l[1].el === reg(4) && l[0].opts.duration === l[1].opts.duration && !!reg(1).firstChild && heads[1].getAttribute('aria-expanded') === 'false';
    l.forEach(end); r4.emptied = reg(1).hidden && !reg(1).firstChild && !heads[1].parentElement.hasAttribute('data-open') && heads[4].parentElement.hasAttribute('data-open');
    const app = S.createAppDetails({ app: { id: 'x', name: 'Two lists', description: 'A text', url: 'https://example.com/a.spixi', installed: true } }); host.append(app);
    const more = app.querySelector('.c-app-details__more'), desc = app.querySelector('.c-app-details__desc');
    l = tap(more); r4.more = only(l, desc) && !desc.hasAttribute('data-clamped') && more.getAttribute('aria-expanded') === 'true'; end(l[0]); l = tap(more); r4.less = only(l, desc) && !desc.hasAttribute('data-clamped'); end(l[0]); r4.clamped = desc.hasAttribute('data-clamped');
    const adv = app.querySelector('details'), sum = adv.querySelector('summary'), ab = sum.nextElementSibling;
    l = tap(sum); r4.advanced = only(l, ab) && adv.open && !ab.hidden && ab.textContent.includes('example.com'); end(l[0]); l = tap(sum); r4.advOpen = only(l, ab) && adv.open; end(l[0]); r4.advShut = !adv.open && ab.hidden;
    const add = S.createAppsAdd({ discover: false }); host.append(add); const field = add.querySelector('.c-apps-add__field');
    l = tap(add.querySelector('[data-method="link"]')); r4.link = only(l, field) && !field.hidden && d.activeElement === add.querySelector('input'); r4.again = tap(add.querySelector('[data-method="link"]')).length === 0; end(l[0]);
    const info = S.createChatInfo({ kind: 'contact', name: 'Ana', address: 'addr', txs: [{ amount: '+1', direction: 'in', status: 'confirmed', name: 'Ana', timeText: 'x' }], host: d.body }); host.append(info);
    const pay = info.querySelector('.c-chat-info__txs-toggle'), list = info.querySelector('.c-chat-info__txs-list');
    l = tap(pay); r4.payments = only(l, list) && !list.hidden && list.children.length === 1; end(l[0]); l = tap(pay); r4.payShut = only(l, list) && !list.hidden && pay.getAttribute('aria-expanded') === 'false'; end(l[0]); r4.payGone = list.hidden;
    const sh = S.openTxSheet({ tx: { amount: '+1', address: 'addr', txid: 'ab12', status: 'confirmed', direction: 'in', timeText: 'x' }, host: d.body });
    l = tap(sh.querySelector('.c-txsheet__disclose')); r4.receipt = only(l, sh.querySelector('.c-txsheet__details')); l.forEach(end);
    ok(all(r4), '★ smooth1 (4): the six steps, the payments of a contact, Read more, Advanced, the link field and the receipt open and close by the one function' + rep(r4));

    const r5 = { noErr: K.noErr(s.errs) }; ok(all(r5), '★ smooth1 (5): the page raised no error' + rep(r5));
  } catch (e) { ok(false, '★ smooth1 motion threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
  finally { if (s) { try { s.W.close(); } catch (_) { /* gone */ } } }
}
