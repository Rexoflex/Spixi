/* The message field of an agent chat: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks-b.mjs.
 *   A1 only an agent chat with the fourth argument "1" has the form; every other chat has the markup and the limit of 5 lines of the
 *      base · A2 the form comes and goes in an open chat: the element, the text, the cursor and the focus stay · A3 the button: from the
 *      4th line, its name, its state, the icon · A4 large and small write no text, no selection and no focus, and raise no event of the text ·
 *      A5 another width measures the text again; the cursor comes into view; the edge that hides text; one planned move of the log per change
 *   P1 a send: the text goes out, then the field is small and empty; the same verb; Enter as in every chat · P2 a refused text comes back with its
 *      reply target, sent from the small and from the large field · P3 an edit gives the draft back; a draft is saved and restored · P4 a recording,
 *      also one in which the chat stops to be an agent chat · P5 Back: the mirror for C#, large first, then the reply, then the chat ·
 *      P6 Escape: a composition, a menu, the format bar and the tray first, then large, then the photos or the reply · P7 the focus: the covered log,
 *      a press beside the text, the button on a computer, the button that goes away · P8 another contact, "Show in chat" · P9 the attach tray closes in one step
 *   S1 agent.css: the two limits, the place at the end, and nothing outside the hooks · S2 the shell has hooks only
 * LIMITS: with the format bar open Escape cancels the photos in every chat: not asked in P6. jsdom has no layout. The height of a text is a model (24 px for each line of the value; no wrap), and in A5 the part in view and the
 * ResizeObserver are models too. Heights, overlaps, pixels, undo, a composition, a turn, the keyboards and the slide of the log: layout.mjs, by hand in Chromium. S1 and S2 read source text: another spelling of the
 * same rule is a red row, and they do not prove what a page paints. */
import { formatKit } from '../pins-ag2/b-kit.mjs';
export default async function (h) {
  const { ok, root, stripCssComments, readFileSync, join } = h;
  const K = formatKit(h), { txt, T, NOW } = K, J = JSON.stringify;
  const ITEMS = [txt('aa01', false, T, 'hello'), txt('aa02', true, T + 1, 'mine')];
  const lines = (n, w = 'line') => Array.from({ length: n }, (_, i) => w + ' ' + i).join('\n');
  const boot = async (args, { draft = '', items = ITEMS } = {}) => {
    const seen = [];
    const s = await K.boot({ items, beforeParse(w) {
      w.ResizeObserver = class { constructor(f) { this.f = f; } observe(n) { seen.push([n, this.f]); } unobserve() {} disconnect() { for (let i = seen.length; i--;) if (seen[i][1] === this.f) seen.splice(i, 1); } };
      if (draft) w.localStorage.setItem('spixi.draft.addrPeer', draft);
      Object.defineProperty(w.HTMLTextAreaElement.prototype, 'scrollHeight', { configurable: true, get() { return this.value.split('\n').length * 24 + (this.closest('[data-agent-field]') ? 0 : 12); } });
      const css = w.getComputedStyle; w.getComputedStyle = (n, p) => (n.tagName === 'TEXTAREA' ? { lineHeight: '24px', paddingTop: n.closest('[data-agent-field]') ? '0px' : '6px', paddingBottom: n.closest('[data-agent-field]') ? '0px' : '6px', borderTopLeftRadius: '24px' } : css.call(w, n, p));
    }, pre(x) { if (args) x.push('setAgentChat', ...args); } });
    const q = (x) => s.d.querySelector('#chat-composer ' + x);
    s.comp = q('.c-composer'); s.inp = q('.c-composer__input'); s.disc = q('.c-composer__action'); s.size = () => q('.c-agent-size');
    s.form = () => s.comp.dataset.agentField || '';
    s.type = (t) => { s.inp.value = t; s.inp.dispatchEvent(new s.W.Event('input', { bubbles: true })); };
    s.key = (key, o = {}, on = s.inp) => { const e = new s.W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o }); on.dispatchEvent(e); return e.defaultPrevented; };
    s.large = async () => { s.size().click(); await s.wait(5); };
    s.resized = () => { for (const [n, f] of [...seen]) if (n === s.inp) f([]); return seen.filter(([n]) => n === s.inp).length; };
    s.C = s.W.Spixi; s.chats = () => s.sent.filter((c) => /^ixian:chat(reply|edit)?:/.test(c));
    s.reply = () => s.C.setComposerContext(s.comp, { kind: 'reply', title: 'Atlas', text: 'hello', replyId: 'aa01' });
    s.ctx = () => (s.C.getComposerContext(s.comp) || {}).kind || '';
    return s;
  };
  const ON = ['1', '0', '1', '1'];

  { /* A1 */
    const out = {}, shape = {};
    for (const [n, a] of Object.entries({ on: ON, 'no formatting': ['1', '0', '0', '1'], offline: ['1', '1', '1', '1'], 'switch off': ['1', '0', '1'], both: ['1', '0'], 'other word': ['1', '0', '1', 'on'], question: ['ask', '0', '1', '1'], zero: ['0', '0', '1', '1'], normal: null })) {
      const s = await boot(a); shape[n] = s.comp.outerHTML.replace(/c-fmtbar-\d+/g, 'N'); s.type(lines(9)); out[n] = s.form() + s.inp.style.height; s.type(lines(3)); out[n] += '/' + s.inp.style.height + '/' + s.errs.length; s.close();
    }
    const every = ['switch off', 'both', 'other word', 'question', 'zero'];
    ok(['on', 'no formatting', 'offline'].every((k) => out[k] === 'small216px/72px/0') && out.normal === '132px/84px/0' && every.every((k) => out[k] === out.normal && shape[k] === shape.normal) && !/agent/.test(shape.normal),
      'ag3 B (A1): the form of the field needs an agent chat and the fourth argument "1"; every other chat has the same markup and at most 5 lines — ' + J(out));
  }
  { /* A2 */
    const s = await boot(['1', '0', '1']), node = s.inp; s.inp.focus(); s.type(lines(6)); s.inp.setSelectionRange(3, 9, 'backward');
    const look = () => [s.form(), s.inp === node && s.comp.querySelector('.c-composer__input') === node, s.inp.value === lines(6), s.inp.selectionStart, s.inp.selectionEnd, s.inp.selectionDirection, s.d.activeElement === node, s.inp.style.height, !!s.size()].join();
    const a = look(); s.push('setAgentChat', ...ON); const b = look(); await s.large(); const c = look(); s.push('setAgentChat', '1', '1', '1', '1'); const same = look(); s.push('setAgentChat', '1', '0', '1'); const d = look(); const left = s.comp.outerHTML.match(/agent[\w-]*/g) || s.comp.parentElement.outerHTML.match(/data-agent[\w-]*/g); s.push('setAgentChat', '0', '0'); s.close();
    ok(a === ',true,true,3,9,backward,true,132px,false' && b === 'small,true,true,3,9,backward,true,144px,true' && c === 'large,true,true,3,9,backward,true,,true' && same === c && d === a && !left,
      'ag3 B (A2): the form comes and goes with a text in the field: one element, and the text, the selection and the focus stay; a push that changes something else leaves a large field large — ' + J([a, b, c, same, d, left]));
  }
  { /* A3 */
    const s = await boot(ON), seen = () => s.comp.querySelector('.c-composer__field').hasAttribute('data-agent-size'), out = [];
    for (const n of [1, 3, 4, 5, 4, 3]) { s.type(lines(n)); out.push(seen()); }
    s.type(lines(6)); const b = s.size(), st = () => [b.tagName, b.type, b.getAttribute('aria-label'), b.getAttribute('aria-pressed'), b.querySelectorAll('svg').length].join(), p = b.innerHTML, x = st(); await s.large(); const y = st(), turned = b.innerHTML !== p, slot = s.comp.parentElement.hasAttribute('data-agent-large'); await s.large(); const z = st();
    s.inp.focus(); const e = new s.W.MouseEvent('mousedown', { bubbles: true, cancelable: true }); b.dispatchEvent(e);
    const next = [...s.comp.querySelectorAll('button, textarea')].filter((n) => !n.closest('.c-fmtbar')).map((n) => n.className).join();
    ok(out.join() === 'false,false,true,true,true,false' && x === 'BUTTON,button,Large message field,false,1' && y === 'BUTTON,button,Large message field,true,1' && turned && slot && z === x && b.innerHTML === p && !s.comp.parentElement.hasAttribute('data-agent-large') && e.defaultPrevented && next === 'c-composer__attach,c-composer__input,c-agent-size,c-fmtbar-toggle,c-composer__action',
      'ag3 B (A3): the button shows from the 4th line on; it is a real button with one name, its state and its own icon, it comes after the text in the tab order, and a press on it leaves the focus in the text — ' + J([out, x, y, next]));
    s.close();
  }
  { /* A4 */
    const s = await boot(ON); s.inp.focus(); s.type(lines(12)); s.inp.setSelectionRange(5, 5); await s.wait(); const node = s.inp, log = [], P = s.W.HTMLTextAreaElement.prototype;
    for (const t of ['input', 'change', 'select', 'blur', 'focus', 'compositionend']) node.addEventListener(t, () => log.push(t));
    for (const k of ['setSelectionRange', 'focus', 'blur', 'setRangeText', 'select']) { const was = node[k]; node[k] = function (...a) { log.push(k); return was.apply(this, a); }; }
    for (const k of ['value', 'selectionStart', 'selectionEnd']) { const d = Object.getOwnPropertyDescriptor(P, k); Object.defineProperty(node, k, { configurable: true, get() { return d.get.call(this); }, set(v) { log.push('set ' + k); d.set.call(this, v); } }); }
    for (let i = 0; i < 4; i++) await s.large(); s.push('setAgentChat', '1', '0', '1'); s.push('setAgentChat', ...ON);
    ok(!log.length && s.comp.querySelectorAll('textarea').length === 1, 'ag3 B (A4): a change of the size or of the form writes no text, no selection and no focus and raises no event, so the undo steps and a composition stay — ' + J(log)); s.close();
  }
  { /* A5 */
    const s = await boot(ON), P = s.W.HTMLElement.prototype, shifts = []; let width = 300, view = 120;
    Object.defineProperty(P, 'offsetWidth', { configurable: true, get() { return this === s.inp ? width : 0; } }); Object.defineProperty(s.W.Element.prototype, 'clientHeight', { configurable: true, get() { return this === s.inp ? (s.form() === 'large' ? 480 : view) : 0; } });
    s.type(lines(30)); s.resized(); const end = s.inp.scrollTop; s.comp.addEventListener('c-composer-shift', (e) => shifts.push(e.detail.phase));
    s.inp.scrollTop = 0; await s.large(); const top = s.inp.scrollTop; s.inp.setSelectionRange(3, 3); await s.large(); const start = s.inp.scrollTop, moved = shifts.join(); view = 60; s.inp.setSelectionRange(75, 75); s.resized(); const mid = s.inp.scrollTop;
    const edge = []; for (const y of [0, 100, 660]) { s.inp.scrollTop = y; s.inp.dispatchEvent(new s.W.Event('scroll')); edge.push(s.inp.dataset.agentMore); } s.inp.value = 'x'; s.inp.scrollTop = 0; s.inp.dispatchEvent(new s.W.Event('scroll')); edge.push(s.inp.dataset.agentMore);
    s.inp.value = lines(9); const before = s.inp.style.height; width = 200; const watched = s.resized(), after = s.inp.style.height; s.push('setAgentChat', '1', '0', '1'); const left = s.resized(); s.close();
    ok(end === 600 && top === 240 && start === 0 && mid === 204 && moved === 'open,open' && edge.join() === 'bottom,both,top,' && before === '720px' && after === '216px' && watched === 1 && left === 0,
      'ag3 B (A5): after a change of the size the line of the cursor is in view; the edge that hides text is marked; another width measures the text again, until the form goes; each change of the size is one planned move for the log — ' + J([end, top, start, mid, moved, edge, before, after, watched, left]));
  }
  { /* P1 */
    const run = async (args, big, how) => { const s = await boot(args); if (how === 'hover') s.W.matchMedia = (m) => ({ matches: /hover: hover/.test(m), media: m, addEventListener() {}, removeEventListener() {} }); s.inp.focus(); s.type(lines(6)); if (big) await s.large(); let at = ''; s.comp.addEventListener('c-composer-shift', () => { at += 'move:' + s.inp.value.length; }); if (how) s.key('Enter'); else s.disc.click(); const now = [s.inp.value, s.form(), s.d.activeElement === s.inp]; await s.wait(80); const r = [s.chats().join(), now[0], at, now[1], now[2], s.key('Enter', { shiftKey: true })].join('|'); s.close(); return r; };
    const n = await run(null, false), small = await run(ON, false), big = await run(ON, true), touch = [await run(null, false, 'touch'), await run(ON, true, 'touch')], hover = [await run(null, false, 'hover'), await run(ON, false, 'hover'), await run(ON, true, 'hover')], verb = 'ixian:chat:' + encodeURIComponent(lines(6));
    ok(n === verb + '||||true|false' && small === verb + '|||small|true|false' && big === verb + '||move:0|small|true|false' && touch[0] === '|' + lines(6) + '|||true|false' && touch[1] === '|' + lines(6) + '||large|true|false' && hover[0] === n && hover[1] === small && hover[2] === big,
      'ag3 B (P1): Send gives the verb of every chat, then the field is empty and small, with the focus, and the log moves once; Enter sends with a mouse and makes a line on a touch screen, in both sizes — ' + J([small.slice(-22), big.slice(-26), touch[1].slice(-20)]));
  }
  { /* P2: C# answers the page's question and gives no row */
    const out = [];
    for (const [args, big] of [[null, false], [ON, false], [ON, true]]) {
      const s = await boot(args); s.inp.focus(); s.reply(); s.type(lines(6)); if (big) await s.large(); s.disc.click(); const gone = s.inp.value === '' && !s.ctx(); await s.wait(80); s.type('new words'); if (big) { s.type(lines(5, 'new')); await s.large(); }
      const mine = s.inp.value; await s.wait(1150); const ask = s.sent.filter((c) => /^ixian:cdping:\d{16}$/.test(c)).pop(); s.push('cdpong', ask.split(':')[2]); await s.wait(30);
      out.push([gone, s.chats().length, s.inp.value === lines(6) + '\n' + mine, s.ctx(), s.form(), (s.W.localStorage.getItem('spixi.draft.addrPeer') || '').startsWith(lines(6))].join()); s.close();
    }
    ok(out[0] === 'true,1,true,reply,,true' && out[1] === 'true,1,true,reply,small,true' && out[2] === 'true,1,true,reply,large,true', 'ag3 B (P2): a text that C# refuses comes back over the new words with its reply target, in both sizes as in every chat — ' + J(out));
  }
  { /* P3 */
    const s = await boot(ON, { draft: lines(7, 'saved') }); const restored = s.inp.value === lines(7, 'saved') && s.comp.querySelector('[data-agent-size]') !== null && s.form() === 'small'; s.type(lines(5, 'draft')); await s.large();
    s.C.setComposerContext(s.comp, { kind: 'edit', text: 'x', prefillText: lines(8, 'old'), editId: 'aa02' }); const during = [s.inp.value === lines(8, 'old'), s.form(), s.disc.disabled, s.disc.getAttribute('aria-label')].join(); s.C.cancelComposerContext(s.comp); const after = [s.inp.value === lines(5, 'draft'), s.form()].join();
    s.inp.dispatchEvent(new s.W.Event('blur')); const saved = s.W.localStorage.getItem('spixi.draft.addrPeer') === lines(5, 'draft'); s.close();
    ok(restored && during === 'true,large,true,Save' && after === 'true,large' && saved, 'ag3 B (P3): a saved draft comes back into the small form with its button; an edit in a large field holds the message, then gives the draft back — ' + J([restored, during, after, saved]));
  }
  { /* P4 */
    const s = await boot(ON); s.type(lines(6)); await s.large(); s.push('voiceRec', 'stopped', '5000'); const a = [s.form(), s.C.getComposerRecording(s.comp), s.disc.dataset.mode].join(); s.push('voiceRec', 'idle', '0'); const b = [s.form(), s.inp.value === lines(6)].join(); s.type(''); const mic = s.disc.dataset.mode; await s.large(); const wasLarge = s.form(); s.push('voiceRec', 'recording', '0'); const c = s.form(); s.close();
    const t = await boot(ON); Object.defineProperty(t.W.HTMLTextAreaElement.prototype, 'scrollHeight', { configurable: true, get() { return t.comp.dataset.rec !== undefined ? 0 : this.value.split('\n').length * 24 + (this.closest('[data-agent-field]') ? 0 : 12); } });
    t.type(lines(3)); t.push('voiceRec', 'recording', '0'); t.push('setAgentChat', '0', '0'); t.push('voiceRec', 'idle', '0'); const gone = [t.form(), t.inp.style.height].join(); t.close();
    ok(gone === ',84px' && a === 'small,stopped,voicesend' && b === 'small,true' && mic === 'mic' && wasLarge === 'large' && c === 'small', 'ag3 B (P4): a recording makes a large field small, and the text is there after it; a chat that is no agent chat any more after it has the right height — ' + J([a, b, mic, c, gone]));
  }
  { /* P5 */
    const s = await boot(ON), live = () => s.sent.filter((c) => /^ixian:chatoverlay:/.test(c)).pop() || ''; s.type(lines(6)); await s.wait(20); const o0 = live(); await s.large(); await s.wait(20); const o1 = live(); s.reply(); await s.wait(20); const backs = s.sent.filter((c) => c === 'ixian:back').length;
    const step = async () => { s.push('chatBack'); await s.wait(300); return [s.form(), s.ctx(), live().slice(-1), s.inp.value === lines(6)].join(); }; const a = await step(), b = await step(); const none = s.sent.filter((c) => c === 'ixian:back').length === backs; s.close();
    ok(!/1$/.test(o0) && /1$/.test(o1) && a === 'small,reply,1,true' && b === 'small,,0,true' && none, 'ag3 B (P5): C# learns that a large field takes Back; Back makes it small, then closes the reply, then leaves the chat to C# — ' + J([o0, o1, a, b]));
  }
  { /* P6 */
    const s = await boot(ON), out = []; s.inp.focus(); s.type(lines(6)); await s.large(); const st = () => s.form() + '/' + s.ctx();
    s.key('Escape', { isComposing: true }); out.push(st()); s.key('Escape', { keyCode: 229 }); out.push(st()); s.reply();   // (in every chat the reply ends at that key: not asked here)
    const menu = s.d.createElement('div'); menu.dataset.keepEditable = ''; s.d.body.append(menu); s.key('Escape'); menu.remove(); out.push(st());
    s.comp.dataset.trayOpen = ''; const tray = s.comp.dataset.agentField; s.comp.querySelector('.c-agent-size').dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); delete s.comp.dataset.trayOpen; out.push(tray + '>' + st());
    s.comp.querySelector('.c-fmtbar-toggle').click(); const open = s.comp.hasAttribute('data-fmt-open'); s.key('Escape'); out.push(open + ',' + s.comp.hasAttribute('data-fmt-open') + ',' + st());
    const took = s.key('Escape'); out.push(took + ',' + st()); s.key('Escape'); await s.wait(250); out.push(st() + ',' + (s.inp.value === lines(6)));
    /* photos over the large field; the focus is on nothing; a dialog is open */
    s.push('mediaPicked', '0123456789abcdef', JSON.stringify([{ k: '1', kind: 'photo', thumb: '', w: 1, h: 1, kb: 1 }])); await s.large(); const photos = () => !!s.d.querySelector('.c-mstrip') + ',' + s.sent.some((c) => /^ixian:mediaCancel:/.test(c)) + ',' + s.form();
    s.key('Escape'); await s.wait(80); const one = photos(); s.key('Escape'); await s.wait(400); const two = photos(); await s.large(); s.d.body.dataset.overlayOpen = ''; s.key('Escape', {}, s.d.body); const dialog = s.form(); delete s.d.body.dataset.overlayOpen; s.key('Escape', {}, s.d.querySelector('.c-topbar button')); const bar = s.form(); s.key('Escape', {}, s.d.body); out.push([one, two, dialog, bar, s.form()].join('/')); s.close();
    ok(out.join(' ') === 'large/ large/ large/reply large>large/reply true,false,large/reply true,small/reply small/,true true,false,small/false,true,small/large/large/small', 'ag3 B (P6): Escape is for a composition, a dialog, a menu, the tray and the format bar first; then the large field, then the reply or the photos — ' + J(out));
  }
  { /* P7, P8 */
    const s = await boot(ON), at = () => (s.d.activeElement === s.inp ? 'text' : s.d.activeElement === s.size() ? 'button' : s.d.activeElement === s.box ? 'log' : s.d.activeElement.tagName); s.type(lines(6)); await s.large(); s.size().focus(); const own = s.form(); s.d.querySelector('.c-topbar button').focus(); const bar = s.form(); s.box.focus(); const log = s.form();
    const press = (n) => { const e = new s.W.MouseEvent('mousedown', { bubbles: true, cancelable: true }); n.dispatchEvent(e); return e.defaultPrevented + ',' + at(); }; const text = press(s.inp), box = press(s.comp.querySelector('.c-composer__field')); s.box.focus(); const tap = () => s.size().dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, detail: 1 })); tap(); const phone = at(); tap(); s.box.focus(); s.d.documentElement.setAttribute('data-desktop', ''); s.size().focus(); await s.large(); const byKey = at(); s.box.focus(); tap(); const computer = at(); s.d.documentElement.removeAttribute('data-desktop');
    s.type('two'); s.size().focus(); s.size().click(); const gone = at() + ',' + s.form(); s.close();
    ok(own === 'large' && bar === 'large' && log === 'small' && text === 'false,log' && box === 'true,text' && phone === 'BODY' && byKey === 'button' && computer === 'text' && gone === 'text,small',
      'ag3 B (P7): a focus on the covered log makes the field small, one in the field or in the top bar does not; the focus of a covered row ends when the field becomes large; a press on the box beside the text goes to the text; a click on the button gives the text the focus on a computer, a key and a tap do not; a button that goes away with the focus on it does — ' + J([own, bar, log, text, box, phone, byKey, computer, gone]));
    const o = await boot(ON); o.type(lines(6)); await o.large(); o.push('onChatScreenReady', 'addrOther'); const other = o.form(); o.push('onChatScreenLoaded'); o.type(lines(6)); await o.large(); const was = o.form(); o.push('jumpToMessage', 'aa01'); const jump = o.form(); o.close();
    ok(other !== 'large' && was === 'large' && jump === 'small', 'ag3 B (P8): another contact starts with no large field, and "Show in chat" shows the message, not the field over it — ' + J([other, was, jump]));
  }
  { /* P9 */
    const out = {};
    for (const [name, opened, closed] of [['small', false, false], ['large', true, true], ['large, then small', true, false], ['small, then large', false, true]]) { const s = await boot(ON); s.W.Element.prototype.animate = () => ({ cancel() {}, currentTime: 0 }); Object.defineProperty(s.W.HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { return this.classList.contains('c-attach-tray') ? 268 : this === s.comp ? (s.form() === 'large' && s.comp.dataset.trayOpen !== undefined ? 432 : s.form() === 'large' ? 700 : 100) : 100; } }); s.d.documentElement.style.setProperty('--duration-200', '200ms'); s.type(lines(6)); if (opened) await s.large();
      const tray = s.C.openAttachTray({ composerEl: s.comp, instant: true }), shifts = []; if (opened !== closed) await s.large(); s.comp.addEventListener('c-composer-shift', (e) => shifts.push(e.detail.phase)); s.C.closeAttachTray(tray); out[name] = shifts.join() + ',' + tray.isConnected + ',' + s.form(); s.close(); }
    ok(out.small === 'close,true,small' && out.large === 'end,false,large' && out['large, then small'] === 'end,false,small' && out['small, then large'] === 'end,false,large', 'ag3 B (P9): a tray that a large field gave its room to, or gets it back from, goes in one step; under a small one it slides as in every chat — ' + J(out));
  }
  { /* S1, S2 */
    const css = stripCssComments(readFileSync(join(root, 'src/styles/agent.css'), 'utf8').split('═══ F')[1].split('/* ═══ G')[0].replace(/^[^\n]*\n/, '')).replace(/\s+/g, ' '), sheet = readFileSync(join(root, 'src/styles/components/composer.css'), 'utf8');
    const sels = [...css.replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, '$1').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()), loose = sels.filter((x) => !/\[data-agent-(?:field|large|size|more)|^\.c-agent-size/.test(x.replace(/:not\([^)]*\)/g, '')));
    const has = (x) => css.includes(x), limits = has('--agent-lines: 7;') && has(':root[data-desktop] .c-composer[data-agent-field] { --agent-lines: 12;') && /--agent-free: calc\(100vh - [^;]*var\(--composer-lift, 0px\)\); [^}]*max-height: max\(calc\(2 \* var\(--agent-line\)\), min\(calc\(var\(--agent-lines\) \* var\(--agent-line\)\), calc\(var\(--agent-free\) \/ 2 - var\(--agent-chrome\)\), calc\(var\(--agent-free\) - var\(--agent-tray, 0px\) - /.test(css), end = /> \.c-composer__action \{[^}]*align-self: flex-end;/.test(css) && has('order: -1;');
    const js = readFileSync(join(root, 'src/components/agent-field.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const shell = readFileSync(join(root, 'src/shells/chat.html'), 'utf8'), hooks = shell.split('\n').filter((l) => /shrinkComposer|isFieldLarge|agentField|agent-field|getComposer:/.test(l) && !l.includes('getLog: () => box, getComposer:'));
    ok(sels.length > 25 && !loose.length && limits && end && /max-height: calc\(5 \* var\(--line-height-body-md\)/.test(sheet), 'ag3 B (S1): the limits of the agent field stand in agent.css, 7 and 12 lines, half of the free height, what the attach tray leaves, and never under two; each selector of the section needs the hook of the field — ' + J([sels.length, loose, limits, end]));
    ok(hooks.length === 8 && !/ixian:|innerHTML|localStorage|matchMedia|addEventListener\('resize/.test(js), 'ag3 B (S2): the page has eight hook lines for the field; the component sends nothing, stores nothing and does not listen for a resize — ' + hooks.length);
  }
}
