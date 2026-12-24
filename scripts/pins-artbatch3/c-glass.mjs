/* ==== artbatch3 — the quiet glass of the containers, and Chat info in it ====
 * On the BUILT pages, by the cascade (which rule wins for a real element in a given state; a var() is resolved where it is declared):
 *  (G1) Chat info: the card and the action tile name the same tokens as a row group of Account (ground, light edge, shadow, radius) and
 *       end at the same values, in both themes; the screen under them is the ground of Account
 *  (G2) the answer of a row, a member (a shared group is the same row), a shared file, a payment row, the payments title, an action row and a tile of Chat info: rest,
 *       hover and pressed are three colours, against EVERY point of the glass (the lightest one is the hard one in dark): hover ≥ 1.25 : 1
 *       in light, ≥ 1.22 : 1 in dark; pressed ≥ 1.5 : 1; pressed to hover ≥ 1.15 : 1. An option of the sheet stands on the sheet, not on the glass:
 *       1.13, 1.24 and 1.09. The address on the ground: 1.10, 1.18 and 1.06. A finger on a payment row (no hover, the wash alone): ≥ 1.10,
 *       and with reduced motion, where base.css takes the full wash: ≥ 1.20
 *  (G3) every word in a card and in a tile ≥ 4.5 : 1 and every sign ≥ 3 : 1, on every point of the glass and on the hover of its row; every
 *       word on the ground ≥ 4.5 : 1, the address on its hover too; the search field and the hairline differ from the card, the field also
 *       when hovered. ONE exception, held by its own number: the amount of a FAILED payment is struck through in the ink of a disabled word
 *       (txlist-item.css); on hover ≥ 3.75 : 1 in light (as before this batch) and ≥ 4.5 : 1 in dark
 *  (G4) the eleven other rules with the container glass (14 containers; of the list of Account one) read the five tokens and hold no colour of their own (each token is replaced by a mark and
 *       the marks must arrive); the two corner lights stay near the surface (every channel ≤ 6 in dark, ≤ 3 in light), the light edge and the
 *       shadow stay quiet; a card is told from the ground by its fill or its shadow, in both themes, on both grounds; the two
 *       containers that stand in a sheet (the choices of Add contact, the transaction card) on the ground of the sheet too
 *  (G5) nothing in these rules, and no rule of Chat info, loads anything: no url(), no image-set(), no @import
 * LIMITS: no layout and no paint (jsdom). A light is taken as if it covered its whole corner. The shadow is counted at the full strength of
 *   its close layers (blur ≤ 4 px): its number is the most that it can give, not what is drawn. For (G4) a probe element with the class
 *   stands directly in body, on one page per rule: a rule that repaints the card only inside one page part is not seen. A chip, a badge
 *   and the drawing of a file tile have a fill of their own and are not judged; no word is measured on the pressed colour. Not read: :focus, disabled controls, an animation,
 *   :not(:hover). That the lighter wash of a pressed payment row is for a mouse only is not held: with it a touch press still has its floor.
 *   The first paint of the page (html and the skeleton) is not Chat info and is not judged.
 * Deliberate breaks: breaks-glass.mjs (one per clause). */
import { aKit } from '../pins-s11/a-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';

const split = (s, sep) => { const out = []; let n = 0, c = ''; for (const ch of String(s)) { if (ch === '(') n++; if (ch === ')') n--; if (ch === sep && n === 0) { out.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) out.push(c.trim()); return out; };
/* the rule list of r-cascade.mjs, with :active, ::after, @media (width, pointer) and custom properties added */
function page(W) {
  const by = {}, seen = new Map();   // property → the rules that set it; the winners found
  const spec = (sel) => { let s = sel, a = 0, b = 0, c = 0; const take = (re, f) => { s = s.replace(re, () => { f(); return ' '; }); };
    for (let i = 0; i < 5; i++) s = s.replace(/:(?:not|is)\(([^()]*)\)/g, ' $1');
    take(/::[\w-]+/g, () => c++); take(/\[[^\]]*\]/g, () => b++); take(/#[\w-]+/g, () => a++); take(/\.[\w-]+/g, () => b++); take(/:[\w-]+(\([^)]*\))?/g, () => b++);
    (s.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).forEach(() => c++); return a * 10000 + b * 100 + c; };
  cascade(W).rules.forEach(({ r, media }, idx) => { for (const sel of split(r.selectorText, ',')) { const x = { r, media, idx, sp: spec(sel), t: sel.replace(/::?(before|after)\s*$/, ''), ps: (/::?(before|after)\s*$/.exec(sel) || ['', ''])[1] }; for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; (by[p] = by[p] || []).push(x); } } });
  const feature = (f, o) => { const m = /^\(\s*(max|min)-width:\s*([\d.]+)px\s*\)$/.exec(f);
    if (m) return m[1] === 'max' ? 390 <= +m[2] : 390 >= +m[2];
    return /^(all|screen)$/.test(f) || (/^\(\s*(any-)?(hover:\s*hover|pointer:\s*fine)\s*\)$/.test(f) && !!o.hover) || /^\(\s*prefers-reduced-motion:\s*no-preference\s*\)$/.test(f); };
  const applies = (media, o) => media.every((m) => split(m, ',').some((q) => q.split(/\s+and\s+/i).every((f) => feature(f.trim(), o))));
  /* the first of `props` that a rule sets is its value (a longhand before its shorthand) */
  const win = (el, props, o = {}) => {
    const key = [W.document.documentElement.dataset.theme, props, o.hover ? 1 : 0, o.active ? 1 : 0, o.pseudo || '', el.getAttribute('data-pressed')].join('|');
    let mine = seen.get(el); if (!mine) seen.set(el, mine = new Map()); if (mine.has(key)) return mine.get(key);
    let best = null; const inline = o.pseudo ? '' : props.map((p) => el.style && el.style.getPropertyValue(p)).find(Boolean);
    if (!inline) props.forEach((p, k) => { for (const x of by[p] || []) { if (x.ps !== (o.pseudo || '')) continue;
      let t = x.t; if (/::|:focus/.test(t)) continue;
      if (/:hover/.test(t)) { if (!o.hover) continue; t = t.replace(/:hover/g, ''); }
      if (/:active/.test(t)) { if (!o.active) continue; t = t.replace(/:active/g, ''); }
      const imp = x.r.style.getPropertyPriority(p) === 'important' ? 1 : 0, c = [imp, x.sp, x.idx, -k];
      if (best && (c.find((v, i) => v !== best.c[i]) ?? 0) < (best.c.find((v, i) => v !== c[i]) ?? 0)) continue;
      if (!applies(x.media, o)) continue;
      let hit = false; try { hit = el.matches(t.trim() || '*'); } catch (e) { hit = false; } if (hit) best = { c, v: x.r.style.getPropertyValue(p).trim() }; } });
    const v = inline ? inline.trim() : best ? best.v : ''; mine.set(key, v); return v; };
  /* the value of a custom property ON an element: its own declaration (resolved there), else the one of its parent */
  const prop = (el, n, o, deep = 0) => { if (o.marks && o.marks[n]) return o.marks[n]; if (deep > 24) return '';
    for (let e = el; e; e = e.parentElement) { const v = win(e, [n], { ...o, pseudo: '' }); if (v) return res(e, v, o, deep + 1); } return ''; };
  const res = (el, v, o = {}, deep = 0) => { let s = String(v);
    for (let i = 0; i < 16 && /var\(/.test(s); i++) s = s.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g, (_, n, fb) => prop(el, n, o, deep) || (fb || 'unset').trim());
    return s; };
  return { win, res };
}

const rgba = (x) => { const s = String(x).trim(), m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) return [...(m[1].length === 3 ? [...m[1]].map((c) => c + c) : m[1].match(/../g)).map((c) => parseInt(c, 16)), 1];
  const q = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/.exec(s); return q ? [+q[1], +q[2], +q[3], q[4] == null ? 1 : +q[4]] : s === 'transparent' ? [0, 0, 0, 0] : null; };
const COLOUR = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|hsla?\([^()]*\)/gi;
const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const least = (c, pts) => (c && c[3] === 1 && pts && pts.length ? Math.min(...pts.map((p) => cr(c, p))) : 0);
const r2 = (x) => +x.toFixed(3);

export default async function (h) {
  const { ok } = h;
  const K = aKit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (r, m) => ' — ' + JSON.stringify(r) + (m ? ' · ' + JSON.stringify(m) : '');
  const THEMES = ['light', 'dark'];

  /* the paint of one element: its colour and its lights */
  const paint = (P, el, o) => {
    const col = P.res(el, P.win(el, ['background-color', 'background'], o), o), img = P.res(el, P.win(el, ['background-image', 'background'], o), o);
    const last = split(col, ',').pop() || '', c = /gradient\(/.test(last) ? null : rgba((last.match(COLOUR) || ['transparent'])[0]);
    const lights = split(img, ',').filter((x) => /gradient\(/.test(x)).map((x) => (x.match(COLOUR) || []).map(rgba).filter(Boolean)[0]).filter(Boolean);
    return { c, lights, col, img }; };
  /* every colour that the ground of an element can show: the surface, each light over it, and the mixes */
  const points = (P, el, o) => { const stack = []; let base = null;
    for (let e = el; e; e = e.parentElement) { const p = paint(P, e, e === el ? o : { ...o, hover: false, active: false }); if ((p.c && p.c[3] > 0) || p.lights.length) stack.push(p); if (p.c && p.c[3] === 1) { base = true; break; } }
    if (!base) return [];
    let pts = [[0, 0, 0, 1]];
    for (const p of stack.reverse()) { if (p.c && p.c[3] > 0) pts = p.c[3] === 1 ? [p.c] : pts.map((q) => over(p.c, q));
      for (const l of [...p.lights].reverse()) pts = pts.flatMap((q) => [0, .25, .5, .75, 1].map((k) => over([l[0], l[1], l[2], l[3] * k], q))); }
    return [...new Map(pts.map((c) => [String(c.map((x) => Math.round(x * 10))), c])).values()]; };
  /* an inherited colour */
  const ink = (P, el, o) => { for (let e = el; e; e = e.parentElement) { const v = P.win(e, ['color'], e === el ? o : { ...o, hover: false, active: false }); if (v && !/^(inherit|currentcolor)$/i.test(v)) return rgba(P.res(e, v, o)); } return null; };

  const PEER = 'Bbbb1111111111111111111111111111111111', T0 = 1790000000;
  const pages = [];
  const open = async (file) => { const s = await K.boot(file, { wait: 900 }); pages.push(s); return s; };
  try {
    /* ── the real pages: a contact with payments and shared groups; a room of 14; Account ── */
    const one = await open('contact_details.html');
    for (const a of [['setContext', 'chat'], ['setRelation', 'contact'], ['setCaps', 'composeSend,composeRequest'], ['setAddress', PEER], ['setNickname', 'Ana'], ['setContactNotifications', 'True'], ['showCallButton', ''], ['clearRecentActivity'],
      ['addPaymentActivity', 'aa01', 'Received', String(T0), '25', 'true', 'in'], ['addPaymentActivity', 'aa02', 'Sent', String(T0 - 900), '5', 'true', 'out'], ['addPaymentActivity', 'aa03', 'Sent', String(T0 - 1800), '7', 'false', 'out'], ['addPaymentActivity', 'aa04', 'Sent', String(T0 - 2700), '9', 'error', 'out'],
      ['setSharedGroups', PEER, 'Weekend trip', 'Gggg1111111111111111111111111111111111'], ['showIndicator', 'false', String(T0)]]) one.push(...a);
    const room = await open('contact_details.html');
    for (const a of [['setContext', 'chat'], ['setAddress', 'Gggg1111111111111111111111111111111111'], ['setNickname', 'Weekend trip'], ['setGroupInfo', '14', 'False', 'True', 'True', 'Aaaa1111111111111111111111111111111111', 'group', 'True'], ['setSharedItems', JSON.stringify([['aa000001', 1, 'file', 'Tickets.pdf', 230000, T0, 1, null, 1]])], ['clearMembers']]) room.push(...a);
    for (let i = 0; i < 14; i++) room.push('addMember', String.fromCharCode(65 + i).repeat(4) + '1111111111111111111111111111111111', 'Person ' + (i + 1), '', i === 0 ? 'owner' : '', 'contact');
    const acc = await open('settings.html');
    await K.sleep(700);
    const D1 = one.d, D2 = room.d, D3 = acc.d;
    const tog = D1.querySelector('.c-chat-info__txs-toggle'); if (tog && tog.getAttribute('aria-expanded') !== 'true') tog.click();
    /* the option sheet has no host page today: the component of the built bundle builds it */
    const own = one.W.Spixi.createChatInfo({ kind: 'contact', context: 'chat', name: 'Ana', address: PEER, capabilities: { selfDestruct: true }, onSelfDestruct() {}, strings: {} });
    D1.body.append(own); own.querySelector('.c-chat-info__setting').click(); await K.sleep(80);
    const P1 = page(one.W), P2 = page(room.W), P3 = page(acc.W);
    const theme = (th) => { for (const s of pages) s.d.documentElement.setAttribute('data-theme', th); };
    const q = (d, s) => d.querySelector('#contact-root .c-chat-info ' + s);

    /* ── (G1) the same tokens as an Account group ── */
    const group = [...D3.querySelectorAll('.c-settings__group')].find((e) => !e.matches('.c-settings-about__hero')), hub = D3.querySelector('.c-settings');
    const names = (s) => [...new Set(String(s).match(/--nt-[\w-]+/g) || [])].sort().join(' ');
    const G1 = { found: !!group && !!hub, ground: true, surface: true, lights: true, edgeShadow: true, radius: true }, m1 = {};
    const parts = { card: [P1, q(D1, '.c-chat-info__card')], roomCard: [P2, q(D2, '.c-chat-info__members .c-chat-info__card')], tile: [P1, q(D1, '.c-chat-info__qa')] };
    for (const th of THEMES) { theme(th);
      const A = paint(P3, group, {}), shA = P3.win(group, ['box-shadow']), rdA = P3.res(group, P3.win(group, ['border-radius']));
      const gA = paint(P3, hub, {}).c;
      for (const [n, [P, el]] of Object.entries(parts)) { if (!el) { G1.found = false; continue; }
        const X = paint(P, el, {}), sh = P.win(el, ['box-shadow']);
        const under = points(P, el.closest('.c-chat-info'), {});
        if (!gA || under.length !== 1 || String(under[0]) !== String(gA)) G1.ground = false;
        if (names(P.win(el, ['background-color', 'background'])) !== names(P3.win(group, ['background-color', 'background'])) || !A.c || String(X.c) !== String(A.c)) G1.surface = false;
        if (names(P.win(el, ['background-image', 'background'])).replace(' --nt-surface', '') !== '--nt-half-a --nt-half-b' || A.lights.length !== 2 || String(X.lights) !== String(A.lights)) G1.lights = false;
        if (names(sh) !== '--nt-shadow --nt-top' || sh !== shA || P.res(el, sh) !== P3.res(group, shA)) G1.edgeShadow = false;
        const rd = P.res(el, P.win(el, ['border-radius'])); if (rd !== rdA || rd !== '16px') G1.radius = false;
        m1[th] = { ground: under.join(), surface: X.c && X.c.join(), radius: rd }; } }
    ok(all(G1), '★ artbatch3 (G1): the cards and the action tiles of Chat info take the ground, the two lights, the light edge, the shadow and the radius from the tokens of an Account group, on the ground of Account, in both themes' + rep(G1, m1));

    /* ── (G2) the answer ── */
    const rows = { row: [P2, q(D2, '.c-chat-info__members-jump .c-chat-info__setting')], member: [P2, q(D2, '.c-chat-info__member-list .c-chat-info__member')], shared: [P2, q(D2, '.c-shared__row')],
      payment: [P1, q(D1, '.c-chat-info__txs-list .c-txlist-item')], title: [P1, q(D1, '.c-chat-info__txs-toggle')], action: [P1, q(D1, '.c-chat-info__row--action')], tile: [P1, q(D1, '.c-chat-info__qa')], option: [P1, D1.querySelector('.c-chat-info__sd-option')], address: [P1, q(D1, 'button.c-chat-info__hero-addr')] };
    /* a pressed payment row: pressable.js marks it and the layer of base.css (::before) covers the hover */
    const state = (P, el, o) => { if (!el.matches('.c-txlist-item') || !o.active) return points(P, el, o);
      el.setAttribute('data-pressed', 'row'); const c = rgba(P.res(el, P.win(el, ['background'], { ...o, active: false, pseudo: 'before' }), o)), under = points(P, el, { ...o, active: false }); el.removeAttribute('data-pressed');
      return c ? under.map((p) => over(c, p)) : []; };
    const G2 = {}, m2 = {};
    for (const th of THEMES) { theme(th); m2[th] = {};
      for (const [n, [P, el]] of Object.entries(rows)) { if (!el) { G2[n] = 'not found'; continue; }
        const rest = points(P, el, {}), hov = state(P, el, { hover: true }), prs = state(P, el, { hover: true, active: true });
        const gap = (a, b) => (a.length && b.length ? Math.min(...a.map((c) => least(c, b))) : 0), v = [gap(hov, rest), gap(prs, rest), gap(prs, hov)];
        m2[th][n] = v.map(r2);
        const floor = n === 'option' ? [1.13, 1.24, 1.09] : n === 'address' ? [1.1, 1.18, 1.06] : [th === 'light' ? 1.25 : 1.22, 1.5, 1.15];
        G2[n + 'Hover'] = (G2[n + 'Hover'] ?? true) && v[0] >= floor[0]; G2[n + 'Pressed'] = (G2[n + 'Pressed'] ?? true) && v[1] >= floor[1] && v[2] >= floor[2]; }
      if (rows.payment[1]) { const [P, el] = rows.payment, t = state(P, el, { active: true }), rest = points(P, el, {}); const x = t.length ? Math.min(...t.map((c, i) => cr(c, rest[i]))) : 0; m2[th].finger = r2(x); G2.finger = (G2.finger ?? true) && x >= 1.1;
        const w = rgba(P.res(el, 'var(--surface-press-row-hover)', { active: true })), y = w ? Math.min(...rest.map((c) => cr(over(w, c), c))) : 0; m2[th].fingerStill = r2(y); G2.fingerStill = (G2.fingerStill ?? true) && y >= 1.2; } }
    ok(all(G2), '★ artbatch3 (G2): rest, hover and pressed of every control on the glass of Chat info are three colours, on every point of the glass (hover to rest · pressed to rest · pressed to hover)' + rep(G2, m2));

    /* ── (G3) words, signs, the field, the hairline ── */
    const G3 = { words: true, signs: true, hoverWords: true, hoverSigns: true, groundWords: true, addressHover: true, failed: true, field: true, fieldHover: true, hairline: true, enough: true }, m3 = {}, weak = [];
    for (const th of THEMES) { theme(th); const low = { words: 99, signs: 99, hoverWords: 99, hoverSigns: 99, groundWords: 99, addressHover: 99, failed: 99 }, who = {}; let count = 0;
      for (const [P, d] of [[P1, D1], [P2, D2]]) { const root = d.querySelector('#contact-root .c-chat-info');
        for (const e of root.querySelectorAll('.c-chat-info__body *')) {
          if (e.closest('[hidden]') || e.closest('.c-avatar') || e.closest('.c-badge') || e.closest('.c-txlist-item__direction') || (e.localName === 'svg' && e.closest('.c-file-tile')) || (e.closest('svg') && e.localName !== 'svg')) continue;
          const word = [...e.childNodes].some((x) => x.nodeType === 3 && x.nodeValue.trim()), sign = e.localName === 'svg'; if (!word && !sign) continue;
          const inside = e.closest('.c-chat-info__card, .c-chat-info__qa'), ctl = e.closest('button, .c-txlist-item'), c = ink(P, e, {}); count++;
          const put = (k, v) => { if (v < low[k]) { low[k] = v; who[k] = (e.getAttribute('class') || e.localName) + ' in ' + ((ctl || e.parentElement).getAttribute('class') || ''); } };
          const g = points(P, e, {}), hv = ctl ? points(P, ctl, { hover: true }) : [];
          if (!inside) { if (word) { put('groundWords', least(c, g)); if (ctl && ctl.matches('.c-chat-info__hero-addr')) put('addressHover', least(c, hv)); } continue; }
          put(word ? 'words' : 'signs', least(c, g));
          if (ctl) put(!word ? 'hoverSigns' : e.closest('.c-txlist-item[data-type="failed"] .c-txlist-item__amount') ? 'failed' : 'hoverWords', least(c, hv)); } }
      for (const k of ['words', 'hoverWords', 'groundWords', 'addressHover', 'failed']) if (!(low[k] >= (k !== 'failed' ? 4.5 : th === 'light' ? 3.75 : 4.5) && low[k] < 99)) { G3[k] = false; weak.push(th + ' ' + k + ' ' + who[k]); }
      for (const k of ['signs', 'hoverSigns']) if (!(low[k] >= 3 && low[k] < 99)) { G3[k] = false; weak.push(th + ' ' + k + ' ' + who[k]); }
      if (count < 40) G3.enough = false;
      const f = q(D2, '.c-search-field'), card = points(P2, f && f.parentElement, {}), fr = f ? paint(P2, f, {}).c : null, fh = f ? paint(P2, f, { hover: true }).c : null;
      const line = q(D2, '.c-chat-info__member-list'), lc = line && rgba(P2.res(line, P2.win(line, ['background'], { pseudo: 'after' })));
      const v = { field: least(fr, card), fieldHover: least(fh, card), hairline: least(lc, card) };
      G3.field = G3.field && v.field >= 1.1; G3.fieldHover = G3.fieldHover && v.fieldHover >= 1.06; G3.hairline = G3.hairline && v.hairline >= 1.2 && (th === 'dark' || v.hairline <= 1.3);
      m3[th] = { ...Object.fromEntries(Object.entries({ ...low, ...v }).map(([k, x]) => [k, r2(x)])), count }; }
    ok(all(G3), '★ artbatch3 (G3): on the glass of Chat info every word holds 4.5 : 1 and every sign 3 : 1, at rest and on the hover of its row, the words on the ground too; the search field and the hairline differ from the card' + rep(G3, m3) + (weak.length ? ' ' + weak.join(' · ') : ''));

    /* ── (G4) (G5) the other rules, each on a page that carries it (its sheets only, no script) ── */
    const file = (f) => h.readFileSync(h.join(h.root, 'Spixi/Resources/Raw/html', f), 'utf8');
    const css = (f) => (file(f).match(/<style[^>]*>[\s\S]*?<\/style>|<link[^>]*rel="stylesheet"[^>]*>/g) || []).map((x) => (/^<link/.test(x) ? '<style>' + file(/href="([\w.-]+)"/.exec(x)[1]) + '</style>' : x)).join('');
    const RULES = { 'index.html': ['div.c-contacts-add__group', 'div.c-contacts__group', 'div.c-contacts__list', 'button.c-contacts-addsheet__item', 'div.c-wallet-send__list', 'div.c-wallet-receive__addrcard', 'div.c-wallet-receive__contacts', 'div.c-txsheet__card', 'div.c-app-item', 'button.c-apps-add__method', 'div.c-apps-add__field'],
      'app_details.html': ['div.c-app-details__url'], 'settings.html': ['div.c-settings__group', 'div.c-encpass__card'], 'contact_details.html': ['div.c-chat-info__card', 'button.c-chat-info__qa'] };
    const MARK = { '--nt-half-a': '#010203', '--nt-half-b': '#040506', '--nt-surface': '#070809', '--nt-top': '#0a0b0c', '--nt-shadow': '0 0 1px #0d0e0f' };
    const G4 = { tokens: true, near: true, edge: true, shadow: true, apart: true, onSheet: true }, G5 = { glass: true, info: true, noImport: true }, off = [], m4 = { rules: 0, near: 0, edge: 0, apart: {} };
    for (const [f, list] of Object.entries(RULES)) { const text = css(f); if (/@import/i.test(text)) G5.noImport = false;
      const dom = new h.JSDOM('<!doctype html><html><head>' + text + '</head><body>' + list.map((x) => { const [t, c] = x.split('.'); return '<' + t + ' class="' + c + '" data-layout="grid"></' + t + '>'; }).join('') + '</body></html>', { virtualConsole: new h.VirtualConsole() });
      const d = dom.window.document, P = page(dom.window), bad = (o, k, what) => { o[k] = false; off.push(k + ' ' + what); };
      if (f === 'contact_details.html') cascade(dom.window).rules.forEach(({ r }) => { if (/c-chat-info/.test(r.selectorText) && /url\(|image-set\(|https?:/i.test(r.cssText)) bad(G5, 'info', r.selectorText); });
      for (const el of d.body.children) { m4.rules++; const n = el.className;
        for (const th of THEMES) { d.documentElement.setAttribute('data-theme', th);
          const o = { marks: MARK }, M = paint(P, el, o), ms = P.res(el, P.win(el, ['box-shadow']), o), hex = (c) => c && '#' + c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('');
          if (hex(M.c) !== MARK['--nt-surface'] || M.lights.map(hex).join() !== MARK['--nt-half-a'] + ',' + MARK['--nt-half-b'] || ms.replace(/\s+/g, ' ') !== 'inset 0 1px 0 ' + MARK['--nt-top'] + ', ' + MARK['--nt-shadow']) bad(G4, 'tokens', n);
          const X = paint(P, el, {}), sh = split(P.res(el, P.win(el, ['box-shadow'])), ',').map((x) => ({ inset: /inset/.test(x), c: rgba((x.match(COLOUR) || [''])[0]), px: x.replace(COLOUR, '').match(/-?[\d.]+(?=px)|\b0\b/g).map(Number) }));
          if (!X.c || sh.some((x) => !x.c)) { bad(G4, 'tokens', n + ' (no colour)'); continue; }
          const far = Math.max(...X.lights.flatMap((l) => [0, 1, 2].map((i) => Math.abs(l[i] - X.c[i])))); m4.near = Math.max(m4.near, far); if (!(far <= (th === 'dark' ? 6 : 3))) bad(G4, 'near', n + ' ' + th);
          const edge = Math.max(...sh.filter((x) => x.inset).map((x) => cr(over(x.c, X.c), X.c))); m4.edge = Math.max(m4.edge, r2(edge)); if (!(edge <= 1.12)) bad(G4, 'edge', n + ' ' + th);
          const out = sh.filter((x) => !x.inset); if (!out.length || Math.max(...out.map((x) => x.c[3])) > (th === 'dark' ? 0.5 : 0.2)) bad(G4, 'shadow', n + ' ' + th);
          for (const g of ['--surface-settings-ground', '--surface-screen', ...(/addsheet__item|txsheet__card/.test(n) ? ['--surface-sheet'] : [])]) { const G = rgba(P.res(d.body, 'var(' + g + ')'));
            const v = Math.max(cr(X.c, G), cr(out.filter((x) => (x.px[2] || 0) <= 4).reduce((q, x) => over(x.c, q), G), G)); const k = th + g.slice(9); m4.apart[k] = Math.min(m4.apart[k] ?? 99, r2(v)); if (!(v >= 1.1)) bad(G4, g === '--surface-sheet' ? 'onSheet' : 'apart', n + ' ' + k); }
          for (const st of [{}, { hover: true }, { hover: true, active: true }]) for (const pseudo of ['', 'before', 'after']) for (const p of [['background-image', 'background'], ['box-shadow'], ['mask-image', 'mask'], ['border-image-source', 'border-image'], ['content']])
            if (/url\(|image-set\(/i.test(P.res(el, P.win(el, p, { ...st, pseudo }), st))) bad(G5, 'glass', n); } }
      dom.window.close(); }
    G4.sixteen = m4.rules === 16;
    ok(all(G4), '★ artbatch3 (G4): every rule with the container glass (the eleven others on 14 containers, and Chat info) reads the five tokens and holds no colour of its own; the corner lights are near the surface, the light edge and the shadow are quiet, and the card is told from the ground' + rep(G4, m4) + (all(G4) ? '' : ' ' + [...new Set(off)].slice(0, 8).join(' · ')));
    ok(all(G5), '★ artbatch3 (G5): nothing in these rules, and no rule of Chat info, loads anything' + rep(G5));
  } catch (e) { ok(false, '★ artbatch3 (G) threw: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); }
  finally { for (const s of pages) s.close(); }
}
