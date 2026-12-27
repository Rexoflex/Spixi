/* The agent field on the BUILT chat.html in Chromium: what jsdom cannot show, because it has no layout. NOT in smoke; by hand:
 *   PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.mjs node scripts/pins-ag3/layout.mjs [--base <dir with a built html folder>] [--only <word>]
 *   sizes    the heights of the drawing, the limit on small windows, the tools always in view, the large box under the top bar
 *   one      one text element: the cursor, a selection, the undo steps and a composition over large and small; the cursor is in view
 *   paths    reply, edit, send, Enter, record, attach tray, photo strip, format bar, Back, Escape, focus on the log, in both sizes
 *   log      the reader at the end and the reader above it, over large and small
 *   tray     the attach tray on small windows
 *   turn     a turn of the device, the keyboard of Android and of iPhone, a narrow window
 *   targets  44 px to tap, nothing over another part, 360 px, right-to-left, the largest text
 *   row      an agent's text: 4 px beside its ground; with --base its text and lines where the base has them; the check circles
 *   same     (with --base) every other chat: the same pixels and the same heights as the base
 * Exit 1 on a miss. LIMITS: lab.mjs. */
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { open, LINES, sleep, browser } from './lab.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : ''; };
const only = arg('--only'), base = arg('--base');
const OUT = (arg('--out') || '/tmp') + '/';
let bad = 0, good = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? 'ok   ' : 'MISS ') + m); };
const near = (a, b, d = 1) => Math.abs(a - b) <= d;
const J = JSON.stringify;
const part = async (name, fn) => { if (!only || only === name) { console.log('== ' + name); await fn(); } };
const F = '.c-composer__field', I = '#chat-composer .c-composer__input', A = '.c-composer__action', Z = '.c-agent-size', S = '#chat-composer';
const val = (s) => s.read((q) => document.querySelector(q).value, I);
const form = (s) => s.read(() => document.querySelector('.c-composer').dataset.agentField);
const edge = (s) => s.read((q) => { const n = document.querySelector(q), m = getComputedStyle(n).webkitMaskImage || getComputedStyle(n).maskImage; return m === 'none' ? 'none' : n.dataset.agentMore; }, I);
const large = async (s) => { await s.tap(s.size); await sleep(320); };
const back = async (s) => { await s.push('chatBack'); await sleep(320); };
const caretSeen = (s) => s.read((q) => {   // the end of the text up to the cursor, on a copy, against the part in view
  const i = document.querySelector(q), c = i.cloneNode(false); c.value = i.value.slice(0, i.selectionEnd); c.style.cssText = 'position:absolute;visibility:hidden;height:0;min-height:0;width:' + i.offsetWidth + 'px'; i.after(c);
  const end = c.scrollHeight; c.remove(); return end <= i.scrollTop + i.clientHeight + 1 && end - 20 >= i.scrollTop - 1;
}, I);

await part('sizes', async () => {
  for (const [name, o, empty, full, n] of [['phone', {}, 90, 234, 9], ['computer', { desktop: true }, 87, 318, 14]]) {
    const s = await open(o); ok(near((await s.box(F)).h, empty), name + ': empty ' + (await s.box(F)).h);
    await s.type(LINES(3)); const at3 = await s.size.isVisible(); await s.page.keyboard.insertText('\nline 4'); await sleep(100); const at4 = await s.size.isVisible(), more0 = await edge(s); await s.page.keyboard.insertText('\n' + LINES(n)); await sleep(150); const more1 = await edge(s); await s.read((q) => { document.querySelector(q).scrollTop = 30; }, I); await sleep(60); const more2 = await edge(s);
    ok(!at3 && at4 && near((await s.box(F)).h, full), name + ': the button from the 4th line; the limit ' + (await s.box(F)).h);
    ok([more0, more1, more2].join() === 'none,top,both', name + ': the edge that hides text fades — ' + [more0, more1, more2]);
    await large(s); const f = await s.box(F), bar = await s.box('.c-topbar'), a = await s.box(A), slot = await s.box(S);
    ok(near(f.y, bar.b + 14) && f.b <= slot.b && a.b < f.b && a.y > f.b - 60 && (await s.size.getAttribute('aria-pressed')) === 'true', name + ': large from ' + f.y + ' to ' + f.b + ', the round button in it');
    await large(s); ok(near((await s.box(F)).h, full) && (await s.size.getAttribute('aria-pressed')) === 'false', name + ': small again ' + (await s.box(F)).h);
    ok(!s.errs.length, name + ': no page error ' + s.errs); await s.close();
  }
  for (const [w, h] of [[360, 640], [360, 340], [800, 360], [740, 200], [320, 480]]) {
    const s = await open({ width: w, height: h }); await s.type(LINES(20)); const f = await s.box(F), a = await s.box(A), i = await s.box(I);
    ok(f.y >= 56 && a.b <= h && i.h >= 47, w + ' x ' + h + ': small, field ' + J([f.y, f.h]) + ', text ' + i.h);
    await large(s); const g = await s.box(F), b = await s.box(A), j = await s.box(I); ok(b.b <= h && j.h >= 23 && g.h >= f.h - 1 && await caretSeen(s), w + ' x ' + h + ': large, field ' + J([g.y, g.h]) + ', text ' + j.h); await s.close();
  }
});

await part('tray', async () => {   // the attach tray over a small window: nothing of the box is cut
  for (const [w, h, inset] of [[360, 640, 48], [320, 568, 0], [412, 800, 48], [390, 844, 0]]) for (const reply of [false, true]) {
    const s = await open({ width: w, height: h }); await s.read((px) => document.documentElement.style.setProperty('--android-inset-bottom', px + 'px'), inset); await s.type(LINES(9)); if (reply) await s.read(() => window.Spixi.setComposerContext(document.querySelector('.c-composer'), { kind: 'reply', title: 'Atlas', text: 'words', replyId: 't13' })); await sleep(300);
    const f0 = await s.box(F); await s.tap(s.page.locator('.c-composer__attach')); await sleep(900); const f = await s.box(F), t = await s.box('.c-attach-tray'), i = await s.box(I); ok(f.y >= 56 && f.b <= t.y && t.b <= h + 1 && i.h >= 48, w + ' x ' + h + (reply ? ', a reply' : '') + ': box from ' + Math.round(f.y) + ', text ' + i.h + ', tray ' + Math.round(t.h) + ' (before the tray ' + Math.round(f0.h) + ', now ' + Math.round(f.h) + ')'); await s.close(); }
});

await part('one', async () => {
  for (const o of [{}, { desktop: true }]) {
    const name = o.desktop ? 'computer' : 'phone', s = await open(o); await s.input.focus();
    await s.page.keyboard.type('first words '); await s.page.keyboard.insertText(LINES(6)); await s.page.keyboard.type(' END'); await sleep(100);
    await s.read((q) => { const i = document.querySelector(q); window.__node = i; window.__ev = []; for (const t of ['blur', 'focus', 'input', 'change', 'compositionend', 'compositionstart']) i.addEventListener(t, () => window.__ev.push(t)); i.setSelectionRange(5, 22, 'backward'); }, I);
    const sel = () => s.read((q) => { const i = document.querySelector(q); return [i === window.__node, i.selectionStart, i.selectionEnd, i.selectionDirection, document.activeElement === i, window.__ev.join()].join('|'); }, I);
    await large(s); const a = await sel(); await large(s); const b = await sel();
    ok(a === 'true|5|22|backward|true|' && b === a, name + ': the element, the selection, the focus and no event over large and small — ' + a + ' / ' + b);
    await s.read((q) => { const i = document.querySelector(q); i.setSelectionRange(i.value.length, i.value.length); }, I);
    const full = await val(s); await large(s); await s.page.keyboard.type('xyz'); await large(s); await s.page.keyboard.press('Control+z'); const u1 = await val(s); await large(s); for (let k = 0; k < 80 && (await val(s)); k++) await s.page.keyboard.press('Control+z'); const u2 = await val(s); for (let k = 0; k < 80 && (await val(s)) !== full + 'xyz'; k++) await s.page.keyboard.press('Control+Shift+z'); const u3 = await val(s);
    ok(u1 !== full + 'xyz' && u2 === '' && u3 === full + 'xyz', name + ': undo and redo go through both sizes — ' + J([full.length, u1.length, u2.length, u3.length]));
    await s.close();
  }
  { /* a composition: the 4th line comes, the button comes, large, small, the keyboard goes — while it is open */
    const s = await open(), cdp = await s.ctx.newCDPSession(s.page); await s.type(LINES(3) + '\n'); await s.read((q) => { const i = document.querySelector(q); window.__ev = []; for (const t of ['compositionstart', 'compositionend', 'blur']) i.addEventListener(t, (e) => window.__ev.push(t + ':' + (e.data || ''))); }, I);
    await cdp.send('Input.imeSetComposition', { text: 'ni', selectionStart: 2, selectionEnd: 2 }); await cdp.send('Input.imeSetComposition', { text: 'ni hao zhe shi yi ge hen chang de ju zi yong lai ce shi huan hang de', selectionStart: 5, selectionEnd: 5 }); await sleep(100);
    const shown = await s.size.isVisible(); await s.read(() => document.querySelector('.c-agent-size').click()); await sleep(300); await s.page.setViewportSize({ width: 390, height: 520 }); await sleep(200); await s.read(() => document.querySelector('.c-agent-size').click()); await sleep(300);
    const mid = await s.read(() => window.__ev.join()); await cdp.send('Input.imeSetComposition', { text: '你好', selectionStart: 2, selectionEnd: 2 }); await cdp.send('Input.insertText', { text: '你好' }); await sleep(100);
    ok(shown && mid === 'compositionstart:' && (await val(s)) === LINES(3) + '\n你好', 'a composition stays open over the button, large, the window and small — ' + mid + ' / ' + J((await val(s)).slice(-4)));
    /* Escape belongs to the composition */
    await large(s); await cdp.send('Input.imeSetComposition', { text: 'ka', selectionStart: 2, selectionEnd: 2 }); await s.read((q) => document.querySelector(q).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true })), I); ok((await form(s)) === 'large', 'Escape of a composition does not make the field small'); await s.close();
  }
  { const s = await open({ height: 560 }); await s.type(LINES(40)); const out = [];
    for (const at of ['start', 'middle', 'end']) { await s.read(([q, w]) => { const i = document.querySelector(q), n = w === 'start' ? 3 : w === 'end' ? i.value.length : i.value.indexOf('line 20') + 3; i.setSelectionRange(n, n); i.scrollTop = w === 'start' ? 0 : w === 'end' ? 1e5 : 24 * 17; }, [I, at]); await large(s); const a = await caretSeen(s); await large(s); out.push(at + ':' + a + ',' + await caretSeen(s)); }
    ok(!/false/.test(out.join()), 'the cursor is in view after each change of the size — ' + out.join(' ')); await s.close(); }
});

await part('paths', async () => {
  for (const o of [{}, { desktop: true }]) {
    const name = o.desktop ? 'computer' : 'phone';
    { const s = await open(o); await s.type(LINES(6)); await large(s); await s.tap(s.send); await sleep(500);
      ok((await val(s)) === '' && (await form(s)) === 'small' && near((await s.box(F)).h, o.desktop ? 87 : 90) && !(await s.size.isVisible()) && await s.read((q) => document.activeElement === document.querySelector(q), I), name + ': after Send the field is small and empty and keeps the focus'); await s.close(); }
    { const s = await open(o); await s.type(LINES(6)); await large(s); await s.page.keyboard.press('Enter'); await sleep(400); const v = await val(s);
      ok(v === LINES(6) + '\n' || v === '', name + ': Enter in the large field — ' + (v ? 'a new line' : 'sent') + ' (the same as in the small one, below)'); await s.close();
      const t = await open(o); await t.type(LINES(6)); await t.page.keyboard.press('Enter'); await sleep(400); ok(!!(await val(t)) === !!v, name + ': Enter in the small field is the same'); await t.close(); }
    { /* the reply strip: the first line of the box, the button under it */
      const s = await open(o); await s.type(LINES(6));
      await s.read(() => { const c = document.querySelector('.c-composer'); window.Spixi.setComposerContext(c, { kind: 'reply', title: 'Atlas', text: 'All three backups finished last night. The photo disk is nearly full.', replyId: 't13' }); }); await sleep(350);
      const f = await s.box(F), c = await s.box('.c-composer__ctx'), i = await s.box(I), z = await s.box(Z), x = await s.box('.c-composer__ctx-cancel'); ok(near(c.y, f.y + 1) && near(c.w, f.w - 2) && i.y >= c.b && z.y >= c.b && x.b <= c.b, name + ': reply, small — ' + J([f.y, c.y, c.b, z.y, i.y])); await s.shot(OUT + name + '-reply.png');
      await large(s); const g = await s.box(F), d = await s.box('.c-composer__ctx'), j = await s.box(I), a = await s.box(A); ok(near(g.y, 70) && near(d.y, 71) && j.y >= d.b && a.b < g.b && j.b <= a.y + 1, name + ': reply, large — ' + J([g.y, d.b, j.y, j.b])); await s.shot(OUT + name + '-reply-large.png');
      await back(s); const k = [await form(s), !!(await s.box('.c-composer__ctx')), (await val(s)).length > 0].join(); await back(s); ok(k === 'small,true,true' && !(await s.box('.c-composer__ctx')) && (await val(s)) === LINES(6), name + ': Back makes it small, the next Back closes the reply; the text stays — ' + k); await s.close(); }
    { /* an edit gives the draft back */
      const s = await open(o); await s.type(LINES(5, 'draft')); await large(s);
      await s.read((t) => window.Spixi.setComposerContext(document.querySelector('.c-composer'), { kind: 'edit', text: 'old', prefillText: t }), LINES(30, 'edit')); await sleep(300); const v = await val(s), seen = await caretSeen(s), dis = await s.send.isDisabled(); await s.read(() => window.Spixi.cancelComposerContext(document.querySelector('.c-composer'))); await sleep(300);
      ok(v === LINES(30, 'edit') && seen && dis && (await val(s)) === LINES(5, 'draft') && (await form(s)) === 'large', name + ': an edit in the large field, and its draft back'); await s.close(); }
    { /* a recording takes the place of the small box */
      const s = await open(o), h = (await s.box(F)).h; await s.push('voiceRec', 'recording', '0'); await sleep(300); const r = await s.box('.c-composer__rec'), a = await s.box(A); ok(near(r.h, h) && near(a.y + 22, r.y + r.h / 2) && a.x >= r.r, name + ': a recording has the height of the box — ' + J([h, r.h, a.y])); await s.shot(OUT + name + '-rec.png');
      await s.push('voiceRec', 'idle', '0'); await sleep(200); ok(near((await s.box(F)).h, h), name + ': and the box is back'); await s.type(LINES(6)); await large(s); await s.push('voiceRec', 'stopped', '5000'); await sleep(300); const q = await s.box('.c-composer__rec'); await s.push('voiceRec', 'idle', '0'); await sleep(200);
      ok(q.h < 330 && (await form(s)) === 'small' && (await val(s)) === LINES(6) && near((await s.box(I)).h, 6 * (o.desktop ? 21 : 24)), name + ': a kept recording over a large field makes it small; the text stays — ' + q.h); await s.close(); }
    { const s = await open(o); await s.type(LINES(6)); await large(s); await s.page.keyboard.press('Escape'); await sleep(300); ok((await form(s)) === 'small' && (await val(s)) === LINES(6), name + ': Escape'); await large(s); await s.read(() => document.getElementById('messages').focus()); await sleep(300); ok((await form(s)) === 'small', name + ': a focus on the covered log'); await s.close(); }
    { /* the format bar: under the large box, so that the text does not move */
      const s = await open(o); await s.type(LINES(6)); await large(s); const y0 = (await s.box(I)).y; await s.read((q) => { const i = document.querySelector(q); i.setSelectionRange(0, 4); i.dispatchEvent(new Event('select')); }, I); await sleep(400);
      const b = await s.box('.c-fmtbar'), f = await s.box(F), H = o.desktop ? 800 : 844; ok(b && b.h > 0 && b.y >= f.b && b.b <= H && near((await s.box(I)).y, y0), name + ': the format bar in the large form — ' + J([f.b, b && b.y, b && b.b])); await s.shot(OUT + name + '-fmt.png');
      await s.page.keyboard.press('Escape'); await sleep(200); const one = [await form(s), !!(await s.box('.c-fmtbar')).h].join(); await s.page.keyboard.press('Escape'); await sleep(300); ok(one === 'large,false' && (await form(s)) === 'small', name + ': Escape closes the format bar first — ' + one); await s.close(); }
  }
  for (const o of [{}, { desktop: true }]) { /* a press on the box beside the text */
    const n = o.desktop ? 'computer' : 'phone', s = await open(o), f = await s.box(F), out = []; await s.read(() => document.activeElement.blur()); for (const [x, y] of [[f.x + 40, f.y + 5], [f.x + f.w / 2, f.b - 20]]) { await (o.desktop ? s.page.mouse.click(x, y) : s.page.touchscreen.tap(x, y)); await sleep(80); out.push(await s.read((q) => document.activeElement === document.querySelector(q), I)); await s.read(() => document.activeElement.blur()); }
    ok(out.join() === 'true,true', n + ': a press on the box beside the text goes to the text — ' + out); await s.close(); }
  { const s = await open({ desktop: true }); await s.push('mediaPicked', '0123456789abcdef', JSON.stringify([{ k: '1', kind: 'photo', thumb: '', w: 10, h: 10, kb: 1 }])); await sleep(300); await s.type(LINES(6)); await large(s); await s.page.keyboard.press('Escape'); await sleep(400); const one = [await form(s), !!(await s.box('.c-mstrip'))].join(); await s.page.keyboard.press('Escape'); await sleep(500);
    ok(one === 'small,true' && !(await s.box('.c-mstrip')), 'computer: Escape makes it small and keeps the photos, the next one cancels them — ' + one);
    await large(s); await s.page.mouse.move(850, 500); await s.page.mouse.wheel(0, -10); await sleep(100); await s.close(); }
  for (const id of ['t21', 't33', 't35', 't37']) { const s = await open({ rows: 40 }); await s.type(LINES(6)); await large(s); await s.push('jumpToMessage', id); await sleep(1100); const r = await s.box('[data-msgid="' + id + '"]'), f = await s.box(F); ok((await form(s)) === 'small' && r.y >= 40 && r.b <= f.y + 10, 'Show in chat (' + id + ') shows the message over the small field — ' + J([r.y, r.b, f.y])); await s.close(); }
  { /* the attach tray of a phone, with a large field */
    const s = await open(); await s.type(LINES(6)); await large(s); const f0 = await s.box(F); await s.tap(s.page.locator('.c-composer__attach')); await sleep(900); const t = await s.box('.c-attach-tray'), f = await s.box(F), a = await s.box(A);
    ok(near(f.y, f0.y) && t.h > 200 && f.b <= t.y && a.b < f.b && (await form(s)) === 'large', 'the attach tray under the large field — ' + J([f.y, f.b, t.y, t.h])); await s.shot(OUT + 'phone-tray.png'); const ys = [];
    await s.read(() => { window.__y = []; const n = document.querySelector('.c-composer__field'); const go = () => { window.__y.push(Math.round(n.getBoundingClientRect().y)); if (window.__y.length < 30) requestAnimationFrame(go); }; go(); }); await s.tap(s.page.locator('.c-composer__attach')); await sleep(900);
    const y = await s.read(() => [...new Set(window.__y)]); ok(!(await s.box('.c-attach-tray')) && near((await s.box(F)).b, f0.b) && y.length === 1, 'the tray closes, the top of the box does not move — ' + J(y)); await s.close(); }
  { /* the photo strip */
    const s = await open(); await s.type(LINES(6)); await large(s); await s.push('mediaPicked', '0123456789abcdef', JSON.stringify([{ k: '1', kind: 'photo', thumb: '', w: 10, h: 10, kb: 1 }])); await sleep(500); const f = await s.box(F), m = await s.box('.c-mstrip');
     await s.shot(OUT + 'phone-strip.png'); ok(m.y >= 60 && f.y >= m.b && (await s.box(A)).b < f.b, 'photos stand over the large field'); await s.close(); }
});

await part('log', async () => {
  const at = (s) => s.read(() => { const b = document.getElementById('messages'), r = [...b.querySelectorAll('.c-bubble-row')].pop().getBoundingClientRect(), c = document.querySelector('.c-composer__field').getBoundingClientRect(); return [Math.round(b.scrollHeight - b.scrollTop - b.clientHeight), Math.round(b.scrollTop), Math.round(c.top - r.bottom)]; });
  for (const o of [{}, { desktop: true }]) {
    const n = o.desktop ? 'computer' : 'phone', s = await open({ ...o, rows: 40 }); await s.type(LINES(6)); await sleep(300); const a = await at(s); await large(s); await large(s); const b = await at(s); ok(a[0] < 2 && a.join() === b.join(), n + ': the last message is in view again — ' + J([a, b]));
    await s.read(() => { document.dispatchEvent(new Event('wheel')); document.getElementById('messages').scrollTop -= 1500; }); await sleep(200); const c = await at(s); await large(s); await large(s); const d = await at(s); ok(c[1] === d[1], n + ': a reader far above keeps the place — ' + J([c, d])); await s.close();
  }
  { /* a message comes while the field is large; the button to the end is not over the box */
    const s = await open({ rows: 40 }); await s.type(LINES(6)); await large(s); await s.push('addThem', 'n1', 'addrPeer', 'Atlas', '', 'A new answer', String(Math.floor(Date.now() / 1000)), 'True', 'True', 'True', 'False', 'False'); await sleep(300); const v = await s.read(() => { const n = document.querySelector('.c-scroll-latest'); return n ? getComputedStyle(n).visibility : 'none'; }); await large(s); const a = await at(s); ok(v === 'hidden' && a[0] < 2 && a[2] >= 0, 'a message that came under the large field — ' + J([v, a])); await s.close(); }
});

await part('turn', async () => {
  const s = await open(); await s.type(LINES(9) + '\n' + 'word '.repeat(60)); const v = await val(s);
  for (const big of [false, true]) {
    if (big) await large(s);
    for (const [w, h] of [[844, 390], [390, 844], [390, 500], [390, 844]]) { await s.page.setViewportSize({ width: w, height: h }); await sleep(350); const f = await s.box(F), a = await s.box(A), i = await s.read((q) => { const n = document.querySelector(q); return [n.clientHeight, n.scrollHeight, parseFloat(n.style.height) || 0]; }, I);
      ok((await val(s)) === v && a.b <= h && f.y >= (big ? 60 : 56) && await caretSeen(s) && (big ? near(f.y, 70) || h < 200 : near(i[2], i[1])), (big ? 'large' : 'small') + ' at ' + w + ' x ' + h + ' — ' + J([Math.round(f.y), Math.round(f.h), i])); }
  }
  await s.read(() => window.__setKbInset(300)); await sleep(500); const f = await s.box(F), a = await s.box(A); ok(near(f.y, 70) && a.b <= 544, 'the keyboard of an iPhone under the large field — ' + J([f.y, f.b])); await large(s); const g = await s.box(F); ok(g.b <= 544 && g.y > 70, 'and under the small one — ' + J([g.y, g.b])); await s.close();
});

await part('row', async () => {   // an agent's text: 4 px beside its ground, the text where it was, the circles in one line
  const look = (s) => s.read(() => { const col = document.getElementById('messages'), c = col.getBoundingClientRect(), p = parseFloat(getComputedStyle(col).paddingLeft), L = c.left + p, R = c.left + col.clientLeft + col.clientWidth - parseFloat(getComputedStyle(col).paddingRight);
    return [...col.querySelectorAll('.c-bubble-row[data-agent-text]')].map((n) => { const r = n.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(n.querySelector('.c-bubble__text')); return { gap: [r.left - L, R - r.right].map(Math.round).join(), text: [...t.getClientRects()].map((x) => [x.left, x.top - r.top, x.width].map((v) => Math.round(v * 10)).join()).join('|') }; }); });
  for (const [n, o] of [['phone', {}], ['phone, dark', { dark: true }], ['360', { width: 360 }], ['right-to-left', { rtl: true }], ['computer', { desktop: true }], ['another canvas', { store: { 'spixi.chat.ground': 'aurora' } }]]) {
    const s = await open(o), a = await look(s); let was = null; if (base) { const t = await open({ html: base, ...o }); was = await look(t); await t.close(); }
    const off = o.desktop ? await s.read(() => { const m = document.getElementById('messages'), c = m.querySelector('.c-bubble-row[data-direction="sent"]').getBoundingClientRect(), r = m.querySelector('[data-agent-text]').getBoundingClientRect(); return [r.left - c.left, c.right - r.right].map(Math.round).join(); }) : a[0].gap;
    ok(a.length > 5 && off === '4,4' && (!was || a.map((x) => x.text).join('/') === was.map((x) => x.text).join('/')), n + ': 4 px on each side, and the text and its lines ' + (was ? 'where the base has them' : 'not compared') + ' — ' + J([off, was && was[0].gap])); await s.shot(OUT + 'row-' + n.replace(/\W+/g, '-') + '.png');
    /* select mode: the circles of my rows and of the agent's rows, and the dot in a selected one */
    await s.read(() => { const m = document.getElementById('messages'), r = m.querySelector('[data-msgid="t13"]'); r.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })); }); await sleep(400); let on = await s.read(() => document.getElementById('messages').hasAttribute('data-selecting'));
    if (!on) { await s.read(() => { const m = document.getElementById('messages'); m.dataset.selecting = ''; for (const r of m.querySelectorAll('.c-bubble-row')) r.setAttribute('role', 'checkbox'); for (const id of ['t13', 'm12']) m.querySelector('[data-msgid="' + id + '"]').dataset.selected = ''; }); await sleep(200); } else await s.read(() => document.querySelector('[data-msgid="m12"]').click()); await sleep(200);
    const c = await s.read(() => { const rtl = document.documentElement.dir === 'rtl', out = {}; for (const id of ['t13', 'm12', 't11', 'm10']) { const n = document.querySelector('[data-msgid="' + id + '"]'), r = n.getBoundingClientRect(), q = getComputedStyle(n), b = getComputedStyle(n, '::before'), d = getComputedStyle(n, '::after'); const start = (v) => Math.round((rtl ? innerWidth - r.right : r.left) + parseFloat(v)); out[id] = [start(rtl ? q.paddingRight : q.paddingLeft), b.width, n.dataset.selected !== undefined ? start(rtl ? d.right : d.left) : '-'].join(); } return out; });
    ok(c.t13 === c.m12 && c.t11 === c.m10, n + ': the check circles of all rows stand in one line — ' + J(c)); await s.shot(OUT + 'row-' + n.replace(/\W+/g, '-') + '-select.png'); await s.close(); }
});

await part('targets', async () => {
  const hit = (s) => s.read(() => ['.c-composer__attach', '.c-fmtbar-toggle', '.c-agent-size', '.c-composer__action'].map((q) => {
    const n = document.querySelector('#chat-composer ' + q), r = n.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let w = 0, h = 0;
    const on = (x, y) => { const e = document.elementFromPoint(x, y); return e === n || n.contains(e); };
    for (let d = -30; d <= 30; d++) { if (on(cx + d, cy)) w++; if (on(cx, cy + d)) h++; } return q.replace('.c-', '') + ' ' + w + 'x' + h;
  }));
  for (const [n, o] of [['390', {}], ['360', { width: 360, height: 640 }], ['360 right-to-left', { width: 360, height: 640, rtl: true }], ['360 largest text', { width: 360, height: 640, store: { 'spixi.chat.textscale': '1.5' } }], ['320', { width: 320, height: 568 }], ['computer', { desktop: true }], ['computer right-to-left', { desktop: true, rtl: true }]]) {
    const s = await open(o); await s.type(LINES(5) + ' ' + 'word '.repeat(30)); const small = await hit(s); await s.shot(OUT + 't-' + n.replace(/ /g, '-') + '.png'); await large(s); const big = await hit(s); const f = await s.box(F), W = o.width || (o.desktop ? 900 : 390);
    ok([...small, ...big].every((x) => /(4[3-9]|5\d|6\d)x(4[3-9]|5\d|6\d)$/.test(x)) && f.x >= 0 && f.r <= W && await s.read(() => document.documentElement.scrollWidth <= innerWidth), n + ': 44 to tap — ' + small.join(' · ') + ' | ' + big.join(' · '));
    if (o.desktop) { /* the scroll bar beside the button */ await large(s); await s.type('\n' + LINES(20)); await s.read((q) => { document.querySelector(q).scrollTop = 0; }, I); const i = await s.box(I), z = await s.box(Z), m = await s.box(F); await s.shot(OUT + 't-bar-' + (o.rtl ? 'rtl' : 'ltr') + '.png'); ok(o.rtl ? i.x + 6 <= z.x + 3 && i.x >= m.x : i.r - 6 >= z.r - 3 && i.r <= m.r, n + ': the scroll bar stands clear of the button — ' + J([z.x, z.r, i.x, i.r])); }
    if (o.rtl) { const a = await s.box(A), t = await s.box('.c-composer__attach'), z = await s.box(Z); ok(a.x < t.x && z.x < f.x + 60, n + ': the round button and the size button stand at the end side'); }
    await s.close(); }
});

if (base) await part('same', async () => {
  const run = async (html, o, act) => { const s = await open({ html, ...o }); const out = []; const pic = async () => { await sleep(250); out.push((await s.page.screenshot({ animations: 'disabled', caret: 'hide' })).toString('base64')); out.push(J(await s.box(F))); }; await pic(); await act(s, pic); out.push(await val(s)); await s.close(); return out; };
  const act = async (s, pic) => { await s.type('two words'); await pic(); await s.type('\n' + LINES(9)); await pic(); await s.push('voiceRec', 'recording', '0'); await s.push('voiceRec', 'idle', '0'); await s.read(() => window.Spixi.setComposerContext(document.querySelector('.c-composer'), { kind: 'reply', title: 'Ana', text: 'words', replyId: 't13' })); await sleep(300); await pic(); await s.read(() => window.Spixi.cancelComposerContext(document.querySelector('.c-composer'))); await sleep(250); await s.page.setViewportSize({ width: s.page.viewportSize().width, height: 520 }); await pic();
    await s.page.setViewportSize({ width: s.page.viewportSize().width, height: 844 }); await s.push('mediaPicked', '0123456789abcdef', JSON.stringify([{ k: '1', kind: 'photo', thumb: '', w: 10, h: 10, kb: 1 }])); await sleep(300); await pic(); await s.tap(s.page.locator('.c-fmtbar-toggle')); await sleep(400); await pic(); if (!s.page.url().includes('desktop')) { const a = s.page.locator('.c-composer__attach'); if (await a.isVisible()) { await s.tap(a); await sleep(900); await pic(); await s.tap(a); await sleep(700); await pic(); } } };
  for (const [n, o] of [['normal', {}], ['normal, dark', { dark: true }], ['normal, right-to-left', { rtl: true }], ['normal, computer', { desktop: true }], ['group', { mode: '1' }], ['bot room', { mode: '2' }], ['question', { state: ['ask', '0'] }], ['agent chat, switch off', { state: ['1', '0', '1'] }], ['agent chat, switch off, computer', { state: ['1', '0', '1'], desktop: true }]]) {
    let a, b, diff = null; for (let k = 0; k < 4 && (!diff || diff.length); k++) { a = await run(base, { state: null, ...o }, act); b = await run(undefined, { state: null, ...o }, act); const now = a.map((x, i) => (x === b[i] ? -1 : i)).filter((i) => i >= 0); diff = diff ? diff.filter((i) => now.includes(i)) : now; }   // two runs of the base can differ in the edge of the round button: a picture counts as different when it differs each time
    for (const i of diff.filter((x) => a[x].length > 1000)) { writeFileSync(OUT + 'diff-base-' + i + '.png', Buffer.from(a[i], 'base64')); writeFileSync(OUT + 'diff-now-' + i + '.png', Buffer.from(b[i], 'base64')); }
    ok(a.length === b.length && !diff.length, n + ': ' + a.length + ' pictures and measures the same as the base' + (diff.length ? ' — DIFFERENT ' + diff : '')); }
});
console.log('\nRESULT ok=' + good + ' miss=' + bad); await browser.close(); process.exit(bad ? 1 : 0);
