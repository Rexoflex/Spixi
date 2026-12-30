/* The threads of a 1:1 chat on the BUILT pages (jsdom), with C#'s pushes. Breaks: breaks.mjs.
 *   P1 a chat with only the main chat: no push, and the push "0", give the top bar of the base; a tap on the title opens the chat info
 *   P2 the title (the avatar stays the contact's): the contact in the main chat; else the name of the thread, "Thread from" and the name of the contact, or "New thread"; the number of what waits elsewhere
 *   P3 the panel: the rows in C#'s order, their counts and lines, the shown one marked; a hostile name and line stay text; "Older threads"
 *   P4 a tap: another thread asks for it, the shown one only closes, "New thread" only where C# says so; the focus comes back to the title
 *   P5 a switch: the reply, the selection and the sentence for a screen reader of the old thread end before the new messages; the text in the field stays
 *   P6 the open panel follows C#: asked anew, replaced, continued; the focus stays on its row; "0" closes it
 *   P7 a row of the user that went to the main chat is said; one that went to another thread is not
 *   P8 a bot room has its channels as before
 *   P9 the question before "Delete chat" and "Delete chat history" says that all threads go, only for a chat that has threads
 * LIMITS: jsdom has no layout: sizes, colours and overlaps are measured by pins-selector2/looks.mjs (Chromium, by hand). C#'s side is a-cs and csh. */
import { agentKit } from '../pins-ag1/b-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep } = h;
  const K = agentKit(h), J = JSON.stringify;
  const row = (id, what, o) => { const bad = Object.keys(o).filter((k) => o[k] !== true); ok(bad.length === 0, 'agt ' + id + ' ' + what + ' — failing: ' + J(bad)); };
  const EVIL = '<img src=x onerror="window.__evil=1"><b>x</b>';
  const EN = JSON.parse(readFileSync(join(root, 'src/strings/en-us.json'), 'utf8')), WORDS = (w) => ({ ...EN, ...(w.SL || {}) });
  const boot = async (o = {}) => {
    const s = await K.boot(o), q = (x) => s.d.querySelector(x);
    s.q = q; s.SL = WORDS(s.W);
    s.bar = () => q('.c-topbar').outerHTML.replace(/ id="[^"]*"| aria-describedby="[^"]*"/g, '');
    s.title = () => q('.c-topbar__name').textContent; s.dot = () => q('.c-topbar__name .c-titlepanel__count'); s.chevron = () => !!q('.c-topbar__name svg');
    s.th = async (...a) => { s.push('setThreads', ...a); await s.wait(30); };
    s.tap = async () => { q('.c-topbar__identity-wrap').click(); await s.wait(30); };
    s.panel = () => q('.c-titlepanel[data-open] .c-titlepanel__box'); s.rows = () => [...s.d.querySelectorAll('.c-titlepanel[data-open] .c-titlepanel__row')]; s.fresh = () => q('.c-titlepanel[data-open] .c-titlepanel__foot [data-act="new"]');
    s.said = () => s.sent.filter((c) => /threads|details|Channel/.test(c)); s.mark = () => s.said().length; s.since = (n) => s.said().slice(n).join('|');
    s.list = (rows, from = '0', more = '0') => s.push('addThreads', J(rows), from, more);
    return s;
  };
  const NOW = Math.floor(Date.now() / 1000);
  const R = (n, o = {}) => ({ n, name: '', unread: 0, own: false, ts: NOW - 60, kind: '', text: '', ...o });

  { /* P1 */
    const a = await boot(), base = a.bar(); await a.th('0'); const zero = a.bar(), n = a.mark(); await a.tap();
    row('P1', 'a chat with only the main chat has the title of the base, and its tap opens the chat info', { same: zero === base, plain: !/titlepanel|chevron|haspopup|aria-expanded/.test(base), tap: a.since(n) === 'ixian:details' && !a.panel(), noErr: a.errs.length === 0 });
    a.close();
  }
  { /* P2 */
    const s = await boot(), T = {}, from = s.SL.threadOther.replace('{name}', '\u2068Atlas\u2069'), face = () => s.q('.c-topbar .c-avatar').outerHTML, was = face();
    await s.th('1', '0', '', '0', '0'); T.main = s.title() === 'Atlas' && s.chevron() && !s.dot() && s.q('.c-topbar__identity-wrap').getAttribute('aria-haspopup') === 'dialog';
    await s.th('1', '0', '', '3', '0'); T.waits = !!s.dot() && s.dot().textContent === '3' && s.dot().getAttribute('aria-label') === '3 ' + s.SL.unread && s.dot().getAttribute('role') === 'img';
    await s.th('1', '7', '', '0', '0'); T.number = s.title() === from && !s.dot() && s.sub().startsWith('Atlas');
    await s.th('2', '7', '', '0', '1'); T.mine = s.title() === s.SL.threadNew;
    await s.th('2', '7', 'Clean up the backups', '1', '1'); T.name = s.title() === 'Clean up the backups1' && s.sub().startsWith('Atlas') && !!s.dot(); T.face = face() === was;
    await s.th('2', '-2147483648', '', '0', '0'); T.anyNumber = s.title() === from;
    await s.th('1', '7', EVIL, '0', '1'); T.text = s.title() === EVIL && !s.q('.c-topbar__name img, .c-topbar__name b') && !s.W.__evil;
    await s.th('0'); T.gone = s.title() === 'Atlas' && !s.chevron() && !s.sub().startsWith('Atlas');
    row('P2', 'the title says which thread is on the page, and that something waits in the others', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P3 */
    const s = await boot(), T = {}; await s.th('1', '5', 'Two', '4', '1'); const n = s.mark(); await s.tap();
    T.asked = s.since(n) === 'ixian:threads:list:0' && s.panel().getAttribute('role') === 'dialog' && s.panel().getAttribute('aria-label') === s.SL.threads;
    s.list([R(0, { text: 'hello', unread: 120 }), R(5, { name: 'Two', own: true, kind: 'image', text: 'not shown' }), R(-9, { name: EVIL, text: EVIL, unread: 1 }), R(12, { own: true, ts: 0 })], '0', '1');
    const rows = s.rows(), name = (r) => r.querySelector('.c-titlepanel__name').textContent, line = (r) => (r.querySelector('.c-titlepanel__line') || { textContent: null }).textContent;
    T.names = rows.slice(0, 4).map(name).join('|') === [s.SL.threadMain, 'Two', EVIL, s.SL.threadNew].join('|');
    T.lines = line(rows[0]) === 'hello' && line(rows[1]) !== 'not shown' && !!line(rows[1]) && line(rows[2]) === EVIL && line(rows[3]) === null;
    T.text = !s.panel().querySelector('img, b') && !s.W.__evil;
    T.counts = rows.map((r) => (r.querySelector('.c-titlepanel__count') || { textContent: '' }).textContent).join() === '99+,,1,,' && rows[0].querySelector('.c-titlepanel__count').getAttribute('aria-label') === '120 ' + s.SL.unread;
    T.shown = rows.filter((r) => r.getAttribute('aria-current') === 'true').map((r) => r.dataset.n).join() === '5';
    T.buttons = rows.every((r) => r.tagName === 'BUTTON' && r.type === 'button'); T.time = !!rows[0].querySelector('.c-titlepanel__time') && !rows[3].querySelector('.c-titlepanel__time');
    T.noNew = rows.length === 5 && !s.fresh() && rows[4].textContent === s.SL.threadsMore;
    const m = s.mark(); if (rows[4]) rows[4].click(); T.more = s.since(m) === 'ixian:threads:list:4';
    if (rows[4]) { rows[4].focus(); rows[4].click(); } s.list([R(77), R(78)], '4', '1'); T.focusNew = s.d.activeElement === s.rows()[4]; s.list([R(77), R(78)], '4', '1');   // two taps, two answers
    const order = () => s.rows().map((r) => r.dataset.n || r.dataset.act).join(); T.appended = order() === '0,5,-9,12,77,78,more';
    s.list([R(77, { unread: 1 }), R(0), R(5), R(-9)], '0', '1'); T.kept = order() === '77,0,5,-9,12,78,more';   // a new message: the first page again, the older rows stay
    await s.wait(400); const k = s.mark(); if (s.rows()[6]) s.rows()[6].click(); await s.wait(400); T.goesOn = s.since(k) === 'ixian:threads:list:6'; s.list([R(0), R(5)], '0', '0'); T.shorter = order() === '0,5';
    row('P3', 'the panel lists the threads with their counts and lines; a hostile name stays text', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P4 */
    const s = await boot(), T = {}; await s.th('2', '0', '', '1', '0'); const ROWS = [R(0), R(3, { name: 'Three', unread: 1 })]; const open = async () => { await s.tap(); s.list(ROWS); return s.mark(); };
    s.q('.c-topbar__identity-wrap').focus(); let n = await open(); T.newLast = s.rows().length === 2 && s.fresh().textContent === s.SL.threadNew;
    s.rows()[0].click(); await s.wait(30); T.same = s.since(n) === '' && !s.panel();
    n = await open(); s.rows()[1].click(); await s.th('2', '3', 'Three', '0', '0'); T.other = s.since(n) === 'ixian:threads:open:3' && !s.panel() && s.title() === 'Three' && s.d.activeElement === s.q('.c-topbar__identity-wrap');
    n = await open(); s.rows()[1].focus(); await s.th('2', '3', 'Three', '7', '0'); s.rows()[0].click(); await s.th('2', '0', '', '7', '0'); T.newTitle = !s.panel() && s.d.activeElement === s.q('.c-topbar__identity-wrap');   // the title was made anew under the open panel
    n = await open(); s.fresh().click(); T.fresh = s.since(n) === 'ixian:threads:new' && !s.panel();
    n = await open(); s.d.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await s.wait(30); T.escape = !s.panel() && s.since(n) === '';
    await open(); await s.tap(); T.again = !s.panel();
    row('P4', 'a tap on a row asks for its thread, a tap on the shown one only closes the panel', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P5 */
    const s = await boot(), T = {}; await s.th('2', '0', '', '0', '0');
    const comp = s.q('#chat-composer .c-composer'), inp = comp.querySelector('.c-composer__input'); inp.value = 'my text'; inp.dispatchEvent(new s.W.Event('input', { bubbles: true }));
    s.W.Spixi.setComposerContext(comp, { kind: 'reply', title: 'Atlas', text: 'All done.', replyId: 'm1' }); T.reply = !!s.W.Spixi.getComposerContext(comp);
    await s.th('2', '0', '', '2', '0'); T.sameThread = !!s.W.Spixi.getComposerContext(comp);
    s.push('addThem', 'n1', 'addrPeer', 'Atlas', '', 'Said to a screen reader', String(NOW), 'True', 'True', 'True', 'False', 'False', '', '', '', '', ''); await s.wait(300);
    const said = () => /Said to a screen reader/.test(s.q('.c-live-region').textContent), selects = () => !!s.q('.c-chatselect-bar'); T.before = said();
    s.q('[data-msgid="m1"]').dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })); await s.wait(30); T.selects = selects();
    await s.th('2', '9', '', '0', '1'); T.saidGone = !said(); T.selectGone = !selects(); T.replyGone = !s.W.Spixi.getComposerContext(comp); T.textStays = inp.value === 'my text';
    s.push('clearMessages', 'false'); s.push('messagesDone', 'false'); await s.wait(); T.empty = !s.d.querySelector('[data-msgid]');
    row('P5', 'another thread ends the reply of the old one and keeps the text in the field', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P6 */
    const s = await boot(), T = {}; await s.th('1', '0', '', '1', '0'); await s.tap(); s.list([R(0), R(3, { unread: 1 })]);
    s.rows()[1].focus(); let n = s.mark(); await s.th('1', '0', '', '2', '0'); T.asks = s.since(n) === 'ixian:threads:list:0' && !!s.panel();
    s.list([R(0), R(8, { unread: 1 }), R(3, { unread: 1 })]); T.replaced = s.rows().map((r) => r.dataset.n).join() === '0,8,3' && s.d.activeElement === s.rows()[2];
    s.push('addThreads', '{bad', '0', '0'); T.bad = s.rows().length === 3; await s.th('0'); T.closed = !s.panel();
    s.list([R(0)]); T.late = !s.rows().length;
    row('P6', 'the open panel follows a new message in another thread', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P7 */
    const s = await boot(), toast = () => [...s.d.querySelectorAll('.c-toast')].map((n) => n.textContent).join(); await s.th('1', '3', 'x', '0', '1');
    s.push('threadRowElsewhere', '5'); await s.wait(1400); const other = toast(); s.push('threadRowElsewhere', '0'); await s.wait(1400);   // it waits a second: an app can open over the page
    row('P7', 'the user is told that his payment or app invite went to the main chat', { other: other === '', main: toast().includes(s.SL.threadElsewhere), noErr: s.errs.length === 0 }); s.close();
  }
  { /* P8 */
    const s = await boot({ pre(x) { x.push('setChatMode', '3', '0', '', 'False', 'about'); x.push('setSelectedChannel', '1', '', 'general'); } }), T = {}; await s.wait();
    T.title = s.title().startsWith('# general') && s.q('.c-topbar__identity-wrap').getAttribute('aria-haspopup') === 'dialog'; const n = s.mark(); await s.tap();
    T.panel = s.since(n) === 'ixian:populateChannelSelector' && s.panel().getAttribute('aria-label') === s.SL.channels && !s.fresh() && s.panel().textContent.includes('about');
    row('P8', 'a bot room has its channels as before', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* P9 */
    const FILE = join(root, 'Spixi/Resources/Raw/html/index.html'), b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
    const dom = new JSDOM(readFileSync(FILE, 'utf8'), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + FILE, virtualConsole: new VirtualConsole(), beforeParse(w) {
      w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); w.HTMLCanvasElement.prototype.getContext = () => null; w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; } });
    const W = dom.window, d = W.document; for (let i = 0; i < 300 && !(typeof W.executeUiCommand === 'function' && W.addChat && d.querySelector('.c-chats-header__filters')); i++) await sleep(50);
    await sleep(200); const NOTE = WORDS(W).threadsDeleted;
    const args = (a, ...tail) => [a, 'Ada', String(NOW - 9), '', 'False', 'hello', '', '0', '', 'False', 'text', '', 'False', '', ...tail];
    const asks = async (tail) => { W.executeUiCommand(W.addChats, b64(J({ strs: [], items: [{ f: 'addChat', a: args('AAAthreads11111111111111111111111111111111111111', ...tail) }] }))); await sleep(120);
      const r = d.querySelector('.c-chatlist-item[data-address^="AAAthreads"]'); r.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })); await sleep(120);
      const del = [...d.querySelectorAll('.c-msgmenu__item')].find((b) => b.textContent.trim() === WORDS(W).deleteChat); if (!del) return 'no entry'; del.click(); await sleep(200);
      const says = [...d.querySelectorAll('[role="dialog"], [role="alertdialog"]')].map((x) => x.textContent).join(' '); const out = says.length < 10 ? 'no question' : says.includes(NOTE); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(300); return out; };
    const plain = await asks([]), agent = await asks(['agent']), yes = await asks(['', '1']), both = await asks(['agent', '1']), off = await asks(['', '0']); W.close();
    const info = (has) => { const { d: dd, W: w } = page; const el = w.Spixi.createChatInfo({ kind: 'contact', name: 'x', address: 'A', onDeleteHistory() {}, hasThreads: () => has, strings: w.SL || {} }); dd.body.append(el); const b = [...el.querySelectorAll('.c-chat-info__danger button')].find((x) => x.textContent.includes(WORDS(w).deleteHistory)); b.click(); const t = [...dd.querySelectorAll('[role="dialog"], [role="alertdialog"]')].map((x) => x.textContent).join(' '); const out = t.length < 10 ? 'no question' : t.includes(NOTE); dd.querySelectorAll('[role="dialog"], [role="alertdialog"]').forEach((x) => x.closest('body > *').remove()); return out; };
    const page = await K.boot(); const I = [info(false), info(true)]; page.close();
    const INFO = join(root, 'Spixi/Resources/Raw/html/contact_details.html'), cd = new JSDOM(readFileSync(INFO, 'utf8'), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + INFO, virtualConsole: new VirtualConsole(), beforeParse(w) { w.matchMedia = (q) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); w.HTMLCanvasElement.prototype.getContext = () => null; } }).window;
    for (let i = 0; i < 300 && !(typeof cd.executeUiCommand === 'function' && cd.setAddress); i++) await sleep(50);
    const to = (fn, ...a) => cd.executeUiCommand(cd[fn], ...a.map(b64)), ask = async () => { const b = [...cd.document.querySelectorAll('.c-chat-info__danger button')].find((x) => x.textContent.includes(WORDS(cd).deleteHistory)); if (!b) return 'no row ' + [...cd.document.querySelectorAll('.c-chat-info__danger button')].map((x) => x.textContent); b.click(); await sleep(300); const t = [...cd.document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].map((x) => x.textContent).join(' '); cd.document.dispatchEvent(new cd.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(400); return t.includes(WORDS(cd).deleteHistoryTitle) ? t.includes(NOTE) : 'no question'; };
    to('setContext', 'chat'); to('setRelation', 'contact'); to('setAddress', 'AAAthreads11111111111111111111111111111111111111'); to('setNickname', 'Ada'); to('setSharedGroups', 'AAAthreads11111111111111111111111111111111111111'); to('showIndicator', 'True', '0'); to('clearRecentActivity'); await sleep(500);
    const P = [await ask()]; to('setThreads', '1'); P.push(await ask()); to('setThreads', '0'); P.push(await ask()); cd.close();
    row('P9', 'the question before a delete says that all threads go: ' + J([plain, agent, yes, both, off, ...I, ...P]), { note: !!NOTE, list: J([plain, agent, yes, both, off]) === '[false,false,true,true,false]', info: J(I) === '[false,true]', page: J(P) === '[false,true,false]' });
  }
}
