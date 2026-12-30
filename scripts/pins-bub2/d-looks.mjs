/* The smaller looks. The BUILT chat.html in jsdom, the tokens. Breaks: breaks.mjs.
 *   L1 the line of a new contact: the face of the peer, the name, the words; a new name paints it again; the same sentence of a stranger is a bubble · L2 the line of a group that took me in: the owner of the
 *   roster; nobody known, or a name that is an address: the sign and the stored sentence · L3 an answer of an agent stands as far from the edge as the message field: the space of the scroll bar is taken off;
 *   the check circle keeps its line · L4 the attach sheet: a pair of colours for each action, light and dark, each sign with 4.5 : 1 · L5 a reaction gives a narrow bubble a floor and never makes a wide card
 *   narrower · L6 the menu of the three dots is clear of its button beside a very long message, left and right, in a wide and in a narrow pane; a right click stays where it was.
 * LIMITS: no layout: the boxes of L3, L5 and L6 are given; Chrome measures the real ones (docs/review-brief-bub2.md). The contrast is computed from the hex values of tokens.css. */
import { photoKit } from './kit.mjs';
export default async function (h) {
  const { ok, readFileSync, join, root } = h, K = photoKit(h), J = JSON.stringify;
  const read = (f) => h.stripCssComments(readFileSync(join(root, f), 'utf8'));
  const chip = (s, id) => { const r = s.row(id), c = r && r.querySelector('.chat-event__chip'); return !c ? 'none' : c.matches('.chat-event__chip--who') ? [c.querySelector('.chat-event__name').textContent, c.querySelector('.chat-event__sub').textContent, !!c.querySelector('.c-avatar'), c.querySelectorAll('svg').length].join('|') : c.textContent; };
  {
    const s = await K.open([K.text('01', { text: 'You are now connected with Alex.' }), K.text('m1', { text: 'You are now connected with Alex.' })], { before: (x) => x.push('setNickname', 'Alex <b>') }), got = {};
    got.line = chip(s, '01'); got.html = s.row('01').querySelectorAll('b').length; got.spoof = chip(s, 'm1') + !!s.row('m1').querySelector('.c-bubble'); s.push('setNickname', 'Zoe'); await s.wait(60); got.now = chip(s, '01') + ' ' + s.d.querySelectorAll('.chat-event').length;
    ok(J(got) === J({ line: 'Alex <b>|You are now connected|true|1', html: 0, spoof: 'nonetrue', now: 'Zoe|You are now connected|true|1 1' }), 'bub2 (L1): the new contact by face and name — ' + J(got)); s.W.close();
  }
  {
    const got = {}, line = K.text('07', { text: 'Alice added you to this group', addr: 'addrGroup', nick: 'Alice' });
    for (const [name, rows] of [['none', []], ['owner', [['addrAna', 'Alice', '', 'Owner', 'contact']]], ['address', [['addrAna', '4Zk9QbVx' + 'a1B2c3D4e5'.repeat(6), '', 'Owner', 'none']]], ['me', [['addrAna', 'Alice', '', 'Owner', 'self']]]]) {
      const s = await K.open([line], { group: true }); const owner = () => s.push('setGroupOwner', 'addrAna'), all = () => { for (const r of rows) s.push('addContact', ...r); }; if (name === 'owner') { all(); owner(); } else { owner(); all(); } await s.wait(80); got[name] = chip(s, '07'); if (name === 'owner') { s.push('addContact', 'addrAna', 'Alicia', '', 'Owner', 'contact'); await s.wait(80); got.later = chip(s, '07'); } s.W.close();
    }
    ok(J(got) === J({ none: 'Alice added you to this group', owner: 'Alice|added you to this group|true|1', later: 'Alicia|added you to this group|true|1', address: 'Alice added you to this group', me: 'Alice added you to this group' }), 'bub2 (L2): the owner who took me in — ' + J(got));
  }
  {
    const got = {}; for (const [w, c] of [[900, 880], [390, 390]]) {
      const s = await K.open([K.text('m1', { text: 'An answer' })]); Object.defineProperties(s.W.HTMLElement.prototype, { offsetWidth: { get() { return this.id === 'messages' ? w : 0; }, configurable: true }, clientWidth: { get() { return this.id === 'messages' ? c : 0; }, configurable: true } });
      s.push('setAgentChat', '1', '0', '1'); await s.wait(80); got[w] = s.d.documentElement.style.getPropertyValue('--log-gutter') + ' ' + s.row('m1').hasAttribute('data-agent-text'); s.W.close();
    }
    const css = read('src/styles/agent.css'), rule = (re) => re.test(css.replace(/\s+/g, ' '));
    got.edge = rule(/--agent-edge: max\(0px, calc\(var\(--spacing-8\) - var\(--log-gutter, 0px\)\)\); margin-inline: var\(--agent-edge\);/) && rule(/@media \(min-width: 800px\) \{ [^{}]*\[data-agent-text\] \{ --agent-edge: calc\(var\(--spacing-8\) - var\(--log-gutter, 0px\)\); \} \}/);
    got.circle = rule(/\[data-selecting\] \.c-bubble-row\[data-agent-text\] \{ --bubble-row-inset: calc\(var\(--spacing-16\) - var\(--agent-edge\)\); \}/);
    ok(J(got) === J({ 390: '0px true', 900: '10px true', edge: true, circle: true }), 'bub2 (L3): the answer and the message field have one edge — ' + J(got));
  }
  {
    const css = read('src/styles/tokens.css'), vars = { light: {}, dark: {} };
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const sel = m[1].trim(), to = /(^|,)\s*:root\s*$/.test(sel) ? ['light', 'dark'] : /(?:^\[data-theme="dark"\])|(?::root\[data-theme="dark"\]$)/.test(sel) ? ['dark'] : []; for (const v of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) for (const t of to) { if (sel.includes('dark') || !vars[t][v[1]] || !/dark/.test(sel)) vars[t][v[1]] = v[2].trim(); } }
    const hex = (t, v) => { for (let i = 0; i < 9 && /^var\(/.test(v); i++) v = vars[t][/var\((--[\w-]+)/.exec(v)[1]] || ''; return /^#[0-9a-f]{6}$/i.test(v) ? v : null; };
    const lum = (x) => { const c = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const low = [], pairs = {}, ACTS = ['photo', 'camera', 'file', 'app', 'pay', 'request'];
    for (const t of ['light', 'dark']) { const seen = new Set(); for (const a of ACTS) { const g = hex(t, vars[t]['--attach-' + a] || ''), i = hex(t, vars[t]['--attach-' + a + '-ink'] || ''); if (!g || !i) { low.push(t + a + ' no colour'); continue; } const [x, y] = [lum(g), lum(i)].sort((p, q) => q - p), r = (x + 0.05) / (y + 0.05); if (r < 4.5) low.push(t + ' ' + a + ' ' + r.toFixed(2)); seen.add(g); } pairs[t] = seen.size; }
    const s = await K.open([], { caps: K.CAPS }), sheet = read('src/styles/components/attach-sheet.css'); s.d.querySelector('.c-composer button').click(); await s.wait(80); const tiles = [...s.d.querySelectorAll('.c-attach__tile')].map((t) => t.dataset.action); s.W.close();
    const got = { low: low.join(), pairs, tiles: tiles.length > 2 && tiles.every((t) => ACTS.includes(t) && sheet.includes('[data-action="' + t + '"] { --attach-ground: var(--attach-' + t + '); --attach-ink: var(--attach-' + t + '-ink); }')) };
    ok(J(got) === J({ low: '', pairs: { light: 6, dark: 6 }, tiles: true }), 'bub2 (L4): each action has its own colours, each sign can be read — ' + J(got) + ' ' + tiles);
  }
  {
    const s = await K.open([K.app('a1'), K.text('m1', { text: 'x' })]), got = {}, { d, W } = s;
    const nat = new Map([[s.row('a1').querySelector('.c-tcard'), 256], [s.row('m1').querySelector('.c-bubble'), 60]]);
    Object.defineProperties(W.HTMLElement.prototype, { offsetWidth: { get() { return nat.has(this) ? Math.max(nat.get(this), parseFloat(this.style.minWidth) || 0) : this.classList.contains('c-reactions') ? 150 : 0; }, configurable: true }, clientWidth: { get() { return 390; }, configurable: true } });
    for (const id of ['a1', 'm1']) s.push('addReactions', id, 'like:👍:2;like:3;', '', ''); await s.wait(120);
    for (const [el, w] of nat) got[w] = (el.style.minWidth || 'its own') + ' ' + (el.offsetWidth >= 150);
    ok(got[256] === 'its own true' && /^1[5-9]\dpx true$/.test(got[60]) && !!d.querySelector('.c-reactions'), 'bub2 (L5): a reaction makes no card narrower — ' + J(got)); s.W.close();
  }
  {
    const got = {}, long = 'word '.repeat(900);
    for (const [name, w, me, bx] of [['wide', 900, 0, 681], ['mine', 900, 1, 183], ['narrow', 330, 0, 280], ['click', 900, 0, null]]) {
      const s = await K.open([K.text('m1', { text: long, me })], { mobile: false, before: (x) => x.d.documentElement.setAttribute('data-desktop', '') }), { W, d } = s, H = 640, R = (l, t, ww, hh) => ({ left: l, top: t, right: l + ww, bottom: t + hh, width: ww, height: hh, x: l, y: t });
      Object.defineProperties(W, { innerWidth: { value: w, configurable: true }, innerHeight: { value: H, configurable: true } });
      Object.defineProperties(W.HTMLElement.prototype, { offsetWidth: { get() { return this.querySelector && this.querySelector('.c-msgmenu') && this.matches('.c-sheet') ? 300 : 0; }, configurable: true }, offsetHeight: { get() { return this.matches('.c-sheet') ? 269 : 0; }, configurable: true }, clientWidth: { get() { return w; }, configurable: true }, clientHeight: { get() { return H; }, configurable: true } });
      W.Element.prototype.getBoundingClientRect = function () { if (this.matches('.c-bubble-row__more')) return R(bx, 330, 36, 36); if (this.matches('.c-bubble, .c-bubble-row')) return R(90, -900, w - 200, 2500); if (this.matches('body, html')) return R(0, 0, w, H); if (this.matches('.c-sheet')) return R(parseFloat(this.style.left) || 0, parseFloat(this.style.top) || 0, 300, Math.min(269, parseFloat(this.style.maxHeight) || 269)); return R(0, 0, w, H); };
      const row = s.row('m1'), e = new (W.PointerEvent || W.MouseEvent)('pointerover', { bubbles: true }); if (!e.pointerType) Object.defineProperty(e, 'pointerType', { value: 'mouse' }); row.querySelector('.c-bubble').dispatchEvent(e);
      if (bx === null) row.querySelector('.c-bubble').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 340 })); else row.querySelector('.c-bubble-row__more').click();
      await s.wait(120); const m = d.querySelector('.c-msgmenu') && d.querySelector('.c-msgmenu').closest('.c-sheet'), r = m && m.getBoundingClientRect();
      got[name] = !r ? 'no menu' : bx === null ? r.left + ',' + r.top : (r.left >= bx + 36 || r.right <= bx || r.top >= 366 || r.bottom <= 330) + ' ' + (r.left >= 0 && r.right <= w && r.top >= 0 && r.bottom <= H);
      s.W.close();
    }
    ok(['wide', 'mine', 'narrow'].every((k) => got[k] === 'true true') && got.click.startsWith('300,'), 'bub2 (L6): the menu never stands on the button that opened it — ' + J(got));
  }
}
