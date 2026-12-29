/* The list that opens from the title of a chat (title-panel.js), on the BUILT chat page (jsdom) with C#'s pushes. Breaks: breaks.mjs.
 *   Q1 open and close: a dialog with its name; the title says that it is open; C# hears of both; Back closes the list, not the chat
 *   Q2 the keyboard: Enter opens on the open row; arrows, Home, End and Tab stay inside; Escape goes back to the title; a finger or a mouse sets no row
 *   Q3 the channels stand in the same part: their sign, the point, the open one; the text of the room and a hostile name stay text
 *   Q4 a bar that is made anew under the open list (offline, connecting, a new count) still says open
 *   Q5 after a pick with a key the focus stays on the title, with a mouse on a computer it goes to the field; after "New thread" it is in the field
 *   Q6 the security notice stands in the main chat only; a thread without a message has its first page, and the first message takes it away
 *   Q7 only the main chat: what threads are for, in place of a list; a new thread that has no message yet still finds the way back
 *   Q8 the messages of another thread come up into their place; the first ones of the page do not
 *   Q9 "Added to your main chat." waits while the page is not drawn, and has its full time after that
 *   Q10 a message without text: an app invite is called so in the list, and in a quote (the reply strip asks the function of the list)
 *   Q11 a thread of the contact has the contact's name: clean, short, apart from our words
 *   Q12 the chats list: no agent chat; a search for a word that is not there
 *   Q13 the torch: its own sign, and light only while it is on
 *   Q14 each new text stands in each language with its places
 * LIMITS: jsdom has no layout and no frames of a screen: sizes, colours, the moves and the fade are measured by looks.mjs (Chromium, by hand). */
import { agentKit } from '../pins-ag1/b-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, sleep } = h, K = agentKit(h), J = JSON.stringify;
  const row = (id, what, o) => { const bad = Object.keys(o).filter((k) => o[k] !== true); ok(bad.length === 0, 'selector2 ' + id + ' ' + what + ' — failing: ' + J(bad)); };
  const EVIL = '<img src=x onerror="window.__evil=1"><b>x</b>', EN = JSON.parse(readFileSync(join(root, 'src/strings/en-us.json'), 'utf8'));
  const NOW = Math.floor(Date.now() / 1000), R = (n, o = {}) => ({ n, name: 'T' + n, unread: 0, own: true, ts: NOW - 60, kind: '', text: 'x', ...o });
  const boot = async (o = {}) => {
    const s = await K.boot(o); s.q = (x) => s.d.querySelector(x);
    s.title = () => s.q('.c-topbar__identity-wrap'); s.box1 = () => s.q('.c-titlepanel[data-open] .c-titlepanel__box');
    s.rows = () => [...s.d.querySelectorAll('.c-titlepanel[data-open] .c-titlepanel__row')]; s.fresh = () => s.q('.c-titlepanel[data-open] [data-act="new"]');
    s.th = async (...a) => { s.push('setThreads', ...a); await s.wait(30); };
    s.click = async (n, detail) => { n.focus(); n.dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true, detail })); await s.wait(40); };
    s.open = async (rows, detail = 1) => { await s.click(s.title(), detail); if (rows) s.push('addThreads', J(rows), '0', '0'); await s.wait(30); };
    s.key = (key, o2 = {}) => s.d.activeElement.dispatchEvent(new s.W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o2 }));
    s.at = () => { const a = s.d.activeElement; return a === s.title() ? 'title' : a.dataset.n || a.dataset.act || (a.matches('.c-composer__input') ? 'field' : a.className); };
    s.load = async (...rows) => { s.push('clearMessages', 'false'); rows.forEach((a) => s.push(...a)); s.push('messagesDone'); s.push('onChatScreenLoaded'); await s.wait(80); };
    s.over = () => s.sent.filter((c) => c.startsWith('ixian:chatoverlay:')).pop();
    return s;
  };
  const text = (id, t) => ['addThem', id, 'addrPeer', 'Atlas', '', t, String(NOW - 50), 'True', 'True', 'True', 'False', 'False', '', '', '', '', ''];
  const LIST = [R(0, { name: '' }), R(3), R(5, { unread: 2 })];

  { /* Q1 */
    const s = await boot({ state: '1' }), T = {}; await s.th('2', '3', 'T3', '2', '1'); T.shut = s.title().getAttribute('aria-expanded') === 'false';
    await s.open(LIST); const b = s.box1(); T.dialog = b.getAttribute('role') === 'dialog' && b.getAttribute('aria-modal') === 'true' && b.getAttribute('aria-label') === EN.threads;
    T.says = s.title().getAttribute('aria-expanded') === 'true' && s.root.dataset.titlePanel === 'open'; T.told = s.over() === 'ixian:chatoverlay:1'; T.shown = b.dataset.shown === ''; T.moves = [...b.querySelectorAll('[data-in]')].map((n) => n.style.getPropertyValue('--in')).join() === '0,1,2,3';
    const n = s.sent.length; s.push('chatBack'); await s.wait(40); T.back = !s.box1() && !s.sent.slice(n).includes('ixian:back') && s.over() === 'ixian:chatoverlay:0'; T.shutAgain = s.title().getAttribute('aria-expanded') === 'false' && s.root.dataset.titlePanel === 'closing';
    await s.wait(400); T.gone = !s.q('.c-titlepanel') && s.root.dataset.titlePanel === undefined;
    await s.open(LIST); s.q('.c-titlepanel__dim').click(); T.dim = !s.box1(); await s.wait(400);
    await s.click(s.title(), 1); await s.wait(300); T.waits = s.box1().dataset.shown === '' && s.box1().textContent.includes(EN.loading);   // C# is slow: the list says that it loads
    row('Q1', 'the list opens and closes, and C# hears of it', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q2 */
    const s = await boot({ state: '1' }), T = {}; await s.th('2', '3', 'T3', '2', '1'); const walk = (...k) => k.map((x) => { s.key(...[].concat(x)); return s.at(); }).join();
    await s.open(LIST, 0); T.onRow = s.at() === '3'; T.arrows = walk('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'ArrowUp', 'End') === '5,new,new,5,0,0,new';
    T.tab = walk('Tab', 'Tab') === '0,3' && walk(['Tab', { shiftKey: true }], ['Tab', { shiftKey: true }]) === '0,new'; s.q('.c-composer__input').focus(); T.inside = s.box1().contains(s.d.activeElement);
    s.key('Escape'); await s.wait(30); T.escape = !s.box1() && s.at() === 'title'; await s.wait(400);
    await s.open(LIST, 1); T.quiet = s.d.activeElement === s.box1(); T.first = walk('ArrowDown') === '3';
    row('Q2', 'the keyboard opens the list on the open row and stays in it', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q3 */
    const s = await boot({ pre(x) { x.push('setChatMode', '3', '0', '', 'False', EVIL); x.push('setSelectedChannel', '1', '', 'general'); } }), T = {}; await s.wait();
    s.push('setChannelSelectorStatus', 'false'); await s.wait(); T.point = !!s.q('.c-topbar__name .c-titlepanel__point') && s.q('.c-topbar__name .c-titlepanel__point').getAttribute('aria-label') === EN.unreadElsewhere && !s.q('.c-topbar__name .c-titlepanel__count');
    await s.open(null, 0); [['0', 'first', 'False'], ['1', 'general', 'False'], ['2', EVIL, 'True'], ['1', 'general', 'False']].forEach(([n, name, u]) => s.push('addChannelToSelector', n, name, '', u)); await s.wait(90);
    const r = s.rows(), part = (n, c) => { const x = n.querySelector('.c-titlepanel__' + c); return x ? x.textContent : null; };
    T.names = r.map((n) => part(n, 'name')).join('|') === ['first', 'general', EVIL].join('|') && r.every((n) => part(n, 'sign') === '#'); T.waits = r.map((n) => n.dataset.waits !== undefined && !!n.querySelector('.c-titlepanel__point[aria-label="' + EN.unreadElsewhere + '"]')).join() === 'false,false,true';
    T.here = r.map((n) => n.getAttribute('aria-current')).join() === ',true,'; T.focus = s.d.activeElement === r[1]; T.note = s.q('.c-titlepanel__note').textContent === EVIL && s.q('.c-titlepanel__note').nextElementSibling.contains(r[0]) && !s.box1().querySelector('img, b') && !s.W.__evil; T.noNew = !s.fresh(); s.push('addChannelToSelector', '1', 'general', '', 'False'); await s.wait(90); T.keeps = s.d.activeElement === s.rows()[1] && s.rows().length === 3;
    const n = s.sent.length; await s.click(r[2], 1); T.picks = s.sent.slice(n).filter((c) => /hannel/.test(c)).join() === 'ixian:selectChannel:2' && !s.box1() && s.q('.c-topbar__name').textContent === '# ' + EVIL;
    s.push('setSelectedChannel', '2', '', 'two'); await s.wait(); T.named = s.q('.c-topbar__name').textContent === '# two';
    row('Q3', 'the channels of a bot room are the same list', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q4 */
    const s = await boot({ state: '1' }), T = {}; await s.th('2', '3', 'T3', '2', '1'); await s.open(LIST); const bar = s.q('.c-topbar'), says = () => s.title().getAttribute('aria-expanded') === 'true' && !!s.q('.c-topbar .c-titlepanel-arrow') && !!s.box1();
    s.push('setAgentChat', '1', '1'); await s.wait(); T.anew = s.q('.c-topbar') !== bar; T.offline = says(); s.push('showWarning', 'Connecting to Ixian Platform...'); await s.wait(); T.connecting = says();
    await s.th('2', '3', 'T3', '7', '1'); T.count = says() && s.q('.c-topbar .c-titlepanel__count').textContent === '7' && s.q('.c-topbar .c-titlepanel__count').getAttribute('aria-label') === '7 ' + EN.unread;
    s.key('Escape'); await s.wait(30); T.focus = s.at() === 'title';
    row('Q4', 'a bar that is made anew says that its list is open', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q5 */
    const s = await boot({ state: '1' }), T = {}; s.root.dataset.desktop = ''; await s.th('2', '3', 'T3', '2', '1'); const pick = async (at, detail) => { await s.open(LIST, detail); await s.click(at(), detail); };
    await pick(() => s.rows()[2], 0); await s.th('2', '5', 'T5', '0', '1'); await s.load(text('a1', 'one')); T.key = s.at() === 'title'; await s.wait(400);
    await pick(() => s.rows()[1], 1); await s.th('2', '3', 'T3', '0', '1'); await s.load(text('a2', 'two')); T.mouse = s.at() === 'field'; await s.wait(400);
    await pick(() => s.fresh(), 0); T.fresh = s.at() === 'field' && s.sent.includes('ixian:threads:new'); await s.th('2', '9', '', '0', '1'); await s.load(); T.stays = s.at() === 'field';
    row('Q5', 'the focus after a pick', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q6 */
    const s = await boot({ state: '1' }), T = {}, card = () => !!s.q('#messages > .c-sysnotice'), page = () => s.q('#messages > .c-agent-first'); T.main = card() && !page(); const was = s.q('#messages > .c-sysnotice').outerHTML;
    await s.th('2', '3', 'T3', '0', '1'); await s.load(text('b1', 'one')); T.thread = !card() && !page() && s.box.firstElementChild.className === 'c-agent-seat';
    await s.th('2', '9', '', '0', '1'); await s.load(); T.first = !card() && !!page() && page().querySelector('p').textContent === EN.threadFirst && page().querySelector('.c-avatar').dataset.size === '80' && !!page().querySelector('.c-agent-mark');
    s.push('addMe', 'b2', 'addrMe', 'Me', '', 'hello', String(NOW), 'True', 'True', 'True', 'False', 'False', '', '', '', '', ''); await s.wait(300); T.goes = !page() && !card() && !!s.q('[data-msgid="b2"]');
    await s.th('2', '0', '', '0', '0'); await s.load(text('b3', 'three')); T.back = card() && s.q('#messages > .c-sysnotice').outerHTML === was; await s.load(); T.empty = card() && !page();
    await s.th('2', '3', 'T3', '0', '1'); await s.load(text('b4', 'four')); delete s.box.dataset.comes; await s.load(); s.push('setThreads', '2', '0', '', '0', '0'); T.cleared = card() && !page(); await s.load(text('b6', 'six')); T.calm = s.box.dataset.comes === undefined;   // a deleted history: the empty log comes first, then the name
    await s.load(text('b5', 'five')); await s.wait(400); s.push('setThreads', '2', '3', 'T3', '0', '1'); await s.wait(1700); T.late = !card() && !page(); s.close();
    const p = await boot(); T.person = !!p.q('#messages > .c-sysnotice'); p.push('setChatMode', '2', '0', '', 'False', '', '', 'True'); await p.wait(300); T.blind = p.d.querySelectorAll('#messages > .c-sysnotice').length === 2 && p.q('#messages > .c-sysnotice').dataset.followed === '' && p.d.querySelectorAll('[data-blind-notice]').length === 1; p.close();
    row('Q6', 'the security notice stands in the main chat only', { ...T, noErr: s.errs.length === 0 });
  }
  { /* Q7 */
    const s = await boot({ state: '1' }), T = {}, why = () => s.q('.c-titlepanel__why'); await s.th('2', '0', '', '0', '0'); await s.open([R(0, { name: '' })], 0);
    T.why = !!why() && why().textContent === EN.threadsWhyTitle + EN.threadsWhyText && s.rows().length === 0 && !!s.fresh(); T.focus = s.at() === 'new'; T.said = !!why() && s.box1().getAttribute('aria-describedby') === why().id && !!why().id; s.push('addThreads', J(LIST), '0', '0'); T.list = !why() && s.rows().length === 3; s.key('Escape'); await s.wait(400);
    await s.th('2', '9', '', '0', '1'); await s.open([R(0, { name: '' })]); T.wayBack = !why() && s.rows().length === 1 && s.rows()[0].dataset.n === '0'; s.key('Escape'); await s.wait(400);
    await s.th('1', '0', '', '0', '0'); await s.open([R(0, { name: '' })]); T.noNew = !why() && !s.fresh(); await s.th('2', '0', '', '0', '0'); T.newComes = !!s.fresh(); await s.th('1', '0', '', '0', '0'); T.newGoes = !s.fresh();
    row('Q7', 'a chat with only the main chat says what threads are for', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q8 */
    const s = await boot({ state: '1' }), T = {}, comes = () => s.box.dataset.comes !== undefined; T.first = !comes(); await s.th('2', '3', 'T3', '0', '1'); s.push(...text('c0', 'late')); await s.wait(200); T.waits = !comes() && !!s.q('#messages > .c-sysnotice'); await s.load(text('c1', 'one')); T.comes = comes();
    s.box.dispatchEvent(new s.W.Event('animationend')); T.ends = !comes(); s.push(...text('c2', 'two')); await s.wait(300); T.once = !comes(); row('Q8', 'the messages of another thread come up into their place', { ...T, noErr: s.errs.length === 0 }); s.close();
    const r = await boot({ pre(x) { x.push('setChatMode', '3', '0', '', 'False', ''); x.push('setSelectedChannel', '1', '', 'general'); } }), o = r.box.dataset.comes === undefined; r.push('setSelectedChannel', '2', '', 'two'); await r.load(text('c3', 'x'));
    row('Q8b', 'the messages of another channel too', { first: o, comes: r.box.dataset.comes !== undefined }); r.close();
  }
  { /* Q9 */
    let away = false; const held = [];
    const s = await boot({ state: '1', beforeParse(w) { const real = w.requestAnimationFrame.bind(w); w.requestAnimationFrame = (f) => (away ? held.push(f) : real(f)); } }), T = {}, says = () => [...s.d.querySelectorAll('.c-toast')].filter((n) => n.textContent.includes(EN.threadElsewhere)).length;
    await s.th('1', '3', 'x', '0', '1'); s.push('threadRowElsewhere', '0'); await s.wait(300); T.notYet = says() === 0; away = true; await s.wait(4500); T.behind = says() === 0;
    const back = () => { away = false; held.splice(0).forEach((f) => s.W.requestAnimationFrame(f)); }; back(); await s.wait(1500); T.seen = says() === 1; await s.wait(1000); T.stays = says() === 1;
    away = true; await s.wait(4000); T.waits = says() === 1; back(); await s.wait(2500); T.anew = says() === 1; await s.wait(1800); T.ends = says() === 0;
    row('Q9', 'the line about the main chat has its full time after a return', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q10 */
    const s = await boot({ state: '1' }), T = {}; await s.th('2', '0', '', '0', '0'); await s.open([R(0, { name: '', kind: 'app' }), R(3, { kind: 'payment' })]); T.list = s.rows().map((r) => r.querySelector('.c-titlepanel__line').textContent).join() === EN.appInvite + ',' + EN.payment;
    const b = s.W.Spixi.createMessageBubble({ text: 'yes', direction: 'sent', reply: { sender: 'Atlas', kind: 'app', text: '' }, strings: EN }); T.quote = b.querySelector('.c-bubble__reply').textContent.includes(EN.appInvite);
    row('Q10', 'an app invite is called an app invite', { ...T, noErr: s.errs.length === 0 }); s.close();
  }
  { /* Q11 */
    const s = await boot({ state: '1' }), T = {}, name = () => s.q('.c-titlepanel-title').textContent, from = (n) => EN.threadOther.split('{name}').join('\u2068' + n + '\u2069'); await s.th('2', '7', '', '0', '0'); T.name = name() === from('Atlas') && s.q('.c-titlepanel-title').dir === 'auto';
    s.nick('A\u2069\u202Eb$& {name}'); await s.wait(); T.clean = name() === from('Ab$& {name}'); s.nick('x'.repeat(200)); await s.wait(); T.short = name() === from('x'.repeat(60) + '…'); s.nick(EVIL); await s.wait(); T.text = name() === from(EVIL) && !s.q('.c-topbar__name img, .c-topbar__name b') && !s.W.__evil;
    s.nick('Atlas'); await s.open([R(0, { name: '' }), R(7, { name: '', own: false }), R(8, { name: '', own: true })]); T.rows = s.rows().map((r) => r.querySelector('.c-titlepanel__name').textContent).join('|') === [EN.threadMain, from('Atlas'), EN.threadNew].join('|');
    s.nick(''); await s.wait(); T.address = name().startsWith(EN.threadOther.split('{name}')[0]) && name().length > EN.threadOther.length - 6 && !name().includes('{'); row('Q11', 'a thread of the contact has the name of the contact', { ...T, noErr: s.errs.length === 0 });
    /* Q12, Q13 on the same bundle */
    const Sp = s.W.Spixi, empty = (o) => Sp.createChatsList({ chats: [], requests: [], ...o }, { strings: EN }).textContent;
    row('Q12', 'an empty view of the agents says so', { agents: empty({ filter: 'agents', query: '' }).includes(EN.chatsEmptyAgents), search: empty({ filter: 'agents', query: 'zz' }).includes(EN.chatsEmptySearch.replace('{q}', 'zz')), groups: empty({ filter: 'groups', query: '' }).includes(EN.chatsEmptyGroups) });
    const css = s.d.createElement('style'); css.textContent = readFileSync(join(root, 'src/styles/components/scan-shell.css'), 'utf8'); s.d.head.append(css);
    const asked = [], scan = Sp.createScanView({ state: 'scanning', onTorch: (on, c) => { asked.push(on); c.done(); }, strings: EN }); s.d.body.append(scan); const t = scan.querySelector('.c-scan__torch'), light = () => { const p = [...t.querySelectorAll('path')]; return p.map((x) => s.W.getComputedStyle(x).display !== 'none').join(); };
    const icons = s.W.SpixiIcons.icon, same = t.querySelector('svg').innerHTML === icons('torch').innerHTML, off = light(), name0 = t.getAttribute('aria-label'); t.click();
    row('Q13', 'the torch button shows a torch, and light only while it is on', { sign: same && t.querySelector('svg').innerHTML !== icons('eye').innerHTML, off: off === 'true,false', on: light() === 'true,true' && t.getAttribute('aria-pressed') === 'true' && asked.join() === 'true', name: name0 === EN.torch && t.getAttribute('aria-label') === EN.torch }); s.close();
  }
  { /* Q14 */
    const KEYS = ['agentAskBody', 'agentNow', 'agentNowLink', 'agentSwitchHelp', 'agentStopSilent', 'threadElsewhere', 'threadsDeleted', 'threadOther', 'threadFirst', 'threadsWhyTitle', 'threadsWhyText', 'chatsEmptyAgents'], OLD = JSON.parse(readFileSync(join(root, 'scripts/pins-selector2/old-texts.json'), 'utf8')), bad = [], gaps = [];
    const count = (t) => (t.match(/\{[a-z]+\}/g) || []).sort().join();
    for (const l of ['cn-cn', 'de-de', 'es-co', 'fr-fr', 'id-id', 'it-it', 'ja-jp', 'lt-lt', 'pt-br', 'ru-ru', 'sl-si', 'sq-al', 'sr-sp']) { const D = JSON.parse(readFileSync(join(root, 'src/strings/' + l + '.json'), 'utf8')); for (const k of KEYS) if (!D[k] || D[k] === EN[k] || count(D[k]) !== count(EN[k])) bad.push(l + ':' + k); for (const [k, w] of Object.entries(OLD[l])) if (D[k] === w) bad.push(l + ':' + k + ' is the text of before'); if (!/[.。]$/.test(D.agentNow) || /[.。]$/.test(D.agentNowLink)) gaps.push(l); }
    const line = async (SL) => { const s = await boot({ state: 'ask' }); Object.assign(s.W.SL, SL); s.btn('tonal').click(); s.push('setAgentChat', '1'); await s.wait(); const t = s.line()[0].textContent; s.close(); return t; };
    row('Q14', 'the texts in each language: ' + J([bad, gaps]), { all: bad.length === 0, stops: gaps.length === 0, space: await line({}) === EN.agentNow + ' ' + EN.agentNowLink, noSpace: await line({ agentNow: '开启。', agentNowLink: '更改' }) === '开启。更改' });
  }
  void sleep;
}
