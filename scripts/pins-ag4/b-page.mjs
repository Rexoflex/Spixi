/* "Working" and Stop on the BUILT pages (jsdom), with C#'s pushes. Breaks: breaks.mjs.
 *   P1 no state: the push "0" changes nothing, and a chat that is no agent chat gets none
 *   P2 the line: the last thing in the log, also after a new row and a full render; the label is text; no typing pill beside it; it goes with "0"
 *   P3 the live region hears "Working" one time for a turn, whatever the label does, and again in the next turn
 *   P4 the button: Stop with an empty field, Send with a text, a reply or an edit; the verb names the thread of the state
 *   P5 the button does nothing in the first half second after Stop came, never changes under a finger, and takes no second tap while it stops
 *   P6 the line that a stop leaves stands behind its row, through renders and new rows, only while its row is there
 *   P7 another contact on the page starts with nothing
 *   P8 the row of the chats list: "Working: label" in the place of the excerpt, of a draft and of "Offline"; back to the excerpt; a deleted row stays away
 *   P9 the question and the help of the switch name what is there
 * LIMITS: jsdom has no layout: sizes, colours and motion are measured by looks.mjs (Chromium, by hand). C#'s side is a-cs and csh. */
import { agentKit } from '../pins-ag1/b-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep } = h;
  const K = agentKit(h), J = JSON.stringify;
  const row = (id, what, o) => { const bad = Object.keys(o).filter((k) => o[k] !== true); ok(bad.length === 0, 'ag4 ' + id + ' ' + what + ' — failing: ' + J(bad)); };
  const EVIL = '<img src=x onerror="window.__evil=1">';
  const NEXT = (id, me, text) => (me ? ['addMe', id, 'addrMe', 'Me'] : ['addThem', id, 'addrPeer', 'Atlas']).concat(['', text, String(K.NOW + 5), 'True', 'True', 'True', 'False', 'False', '', '', '', '', '', '', '']);
  const boot = async (o = {}) => {
    const s = await K.boot({ state: '1', ...o }), q = (x) => s.d.querySelector(x);
    s.q = q;
    s.work = async (...a) => { s.push('setAgentWork', '1', '0', ...a); await s.wait(30); };
    s.none = async () => { s.push('setAgentWork', '0'); await s.wait(30); };
    s.line = () => s.d.querySelectorAll('.c-agent-work'); s.words = () => (q('.c-agent-work__words') || {}).textContent; s.last = () => s.box.lastElementChild;
    s.act = () => q('.c-composer__action'); s.mode = () => s.act().dataset.mode; s.type = (t) => { const i = q('.c-composer__input'); i.value = t; i.dispatchEvent(new s.W.Event('input')); };
    s.stops = () => s.sent.filter((c) => /agentstop/.test(c)).join('|');
    s.said = []; const seen = new s.W.MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => s.said.push(n.textContent)))); seen.observe(q('.c-live-region'), { childList: true });
    s.note = () => q('.c-agent-note'); s.told = () => (s.note() || {}).textContent; s.before = (n) => { const b = n && n.previousElementSibling; return b ? b.dataset.msgid || b.className : ''; };
    return s;
  };
  { /* P1 */
    const s = await boot(), log = s.box.innerHTML, act = s.act().outerHTML; await s.none();
    const p = await K.boot(), plain = p.box.innerHTML;
    row('P1', 'with no state the page is as it was', { log: s.box.innerHTML === log, button: s.act().outerHTML === act, person: !/agent-work|agent-note/.test(plain) && p.d.querySelector('.c-composer__action').dataset.mode !== 'stop', noErr: s.errs.length + p.errs.length === 0 });
    s.close(); p.close();
  }
  { /* P2, P3 */
    const s = await boot(), T = {}, SL = s.W.SL || {}, W = SL.agentWorking || 'Working';
    s.push('showUserTyping', '', ''); await s.wait(30); T.pill = !!s.q('.c-bubble-row--typing');
    await s.work('1', 'terminal', '1', '', ''); T.one = s.line().length === 1 && s.last() === s.line()[0] && s.words() === W + ' · terminal'; T.noPill = !s.q('.c-bubble-row--typing');
    s.push('showUserTyping', '', ''); await s.wait(30); T.stillNone = !s.q('.c-bubble-row--typing');
    s.push(...NEXT('n1', true, 'one more')); await s.wait(120); T.afterRow = s.last() === s.line()[0] && s.before(s.last()) === 'n1';
    s.push('setAgentChat', '1', '0', '1'); await s.wait(120); T.afterRender = s.line().length === 1 && s.last() === s.line()[0];
    await s.work('1', EVIL, '1', '', ''); T.text = s.words() === W + ' · ' + EVIL && !s.W.__evil && !s.q('.c-agent-work img') && (s.q('.c-agent-work__words bdi') || {}).textContent === EVIL;
    await s.work('1', '', '1', '', ''); T.noLabel = s.words() === W;
    await s.work('0', '', '1', '', ''); T.idle = s.line().length === 0 && s.mode() === 'stop';
    await s.none(); T.gone = s.line().length === 0 && s.mode() !== 'stop'; T.noErr = s.errs.length === 0;
    row('P2', 'the line stands at the end of the log', T);
    const said = s.said.filter((t) => t === W).length; await s.work('1', 'x', '1', '', ''); await s.none();
    row('P3', 'a screen reader hears it one time in each turn', { once: said === 1, again: s.said.filter((t) => t === W).length === 2, noLabel: !s.said.some((t) => /terminal|img/.test(t)) });
    s.close();
  }
  { /* P4 */
    const s = await boot(), T = {}; const idle = s.mode();
    await s.work('1', '', '1', '', ''); T.stop = s.mode() === 'stop' && s.act().getAttribute('aria-label') === (s.W.SL.agentStop || 'Stop') && !s.act().disabled;
    s.type('w'); T.send = s.mode() === 'send' && !s.act().disabled; s.type(''); T.back = s.mode() === 'stop';
    await s.wait(560); s.act().click(); T.verb = s.stops() === 'ixian:agentstop:0' && !s.sent.some((c) => /^ixian:chat:/.test(c));
    s.push('setAgentWork', '1', '7', '1', '', '2', '', ''); await s.wait(20); s.push('setAgentWork', '1', '7', '1', '', '1', '', ''); await s.wait(560); s.act().click(); T.thread = s.stops() === 'ixian:agentstop:0|ixian:agentstop:7';
    s.W.Spixi.setComposerContext(s.q('.c-composer'), { kind: 'reply', title: 'x', text: 'y' }); T.reply = s.mode() === 'send'; s.W.Spixi.setComposerContext(s.q('.c-composer'), null); T.again = s.mode() === 'stop';
    s.W.Spixi.setComposerContext(s.q('.c-composer'), { kind: 'edit', title: 'x', text: 'y', prefill: false }); T.edit = s.mode() !== 'stop'; s.W.Spixi.setComposerContext(s.q('.c-composer'), null);
    s.W.Spixi.setComposerMedia(s.q('.c-composer'), 1); T.photo = s.mode() === 'send'; s.W.Spixi.setComposerMedia(s.q('.c-composer'), 0); T.last = s.mode() === 'stop';
    await s.none(); T.end = s.mode() === idle; T.noErr = s.errs.length === 0;
    row('P4', 'Stop stands in the place of Send while the field is empty', T); s.close();
  }
  { /* P5 */
    const s = await boot(), T = {}, PE = (t) => { const e = new s.W.Event(t, { bubbles: true }); e.pointerType = 'mouse'; s.act().dispatchEvent(e); };
    await s.work('1', '', '1', '', ''); s.act().click(); T.guard = s.stops() === '';
    await s.none(); await s.wait(560); PE('pointerdown'); const was = s.mode(); await s.work('1', '', '1', '', ''); T.finger = s.mode() === was; PE('pointerup'); await s.wait(120); T.then = s.mode() === 'stop';
    await s.wait(560); s.act().focus(); s.act().click(); await s.work('1', '', '2', '', '');
    T.busy = s.act().hasAttribute('data-stopping') && s.act().getAttribute('aria-disabled') === 'true' && s.words() === (s.W.SL.agentStopping || 'Stopping…'); T.focus = s.d.activeElement !== s.act(); const n = s.stops(); s.act().click(); T.once = s.stops() === n && n === 'ixian:agentstop:0';
    s.type('next'); T.canWrite = s.mode() === 'send' && !s.act().hasAttribute('data-stopping') && !s.act().hasAttribute('aria-disabled');
    T.said = s.said.filter((t) => t === (s.W.SL.agentStopping || 'Stopping…')).length === 1; T.noErr = s.errs.length === 0;
    const m = await boot(); m.W.matchMedia = (q) => ({ matches: /hover: hover/.test(q) }); await m.work('1', '', '1', '', ''); await m.wait(560); m.act().focus(); m.act().click(); T.mouse = m.d.activeElement === m.q('.c-composer__input');
    await m.none(); await m.work('1', '', '1', '', ''); await m.wait(560); const down = new m.W.Event('pointerdown', { bubbles: true }); down.pointerType = 'touch'; m.act().focus(); m.act().dispatchEvent(down); m.act().dispatchEvent(new m.W.MouseEvent('click', { bubbles: true, detail: 1 }));
    T.touch = m.stops() === 'ixian:agentstop:0|ixian:agentstop:0' && m.d.activeElement !== m.act() && m.d.activeElement !== m.q('.c-composer__input'); m.close();
    row('P5', 'a tap that was meant for another button does nothing', T); s.close();
  }
  { /* P6 */
    const s = await boot(), T = {}, S = s.W.SL || {}, text = (k, d) => S[k] || d;
    await s.work('1', '', '2', '', 'm2'); T.noneYet = !s.note();
    await s.work('0', '', '0', 'stopped', 'm2'); T.stopped = s.told() === text('agentStopped', 'Stopped') && s.before(s.note()) === 'm2'; T.said = s.said.includes(text('agentStopped', 'Stopped'));
    s.push(...NEXT('n1', false, 'later')); await s.wait(120); T.stays = s.before(s.note()) === 'm2' && s.d.querySelectorAll('.c-agent-note').length === 1;
    await s.work('0', '', '0', 'silent', 'm2'); T.silent = s.told() === text('agentStopSilent', 'No response. It may still be working.');
    await s.work('1', 'x', '1', 'silent', 'm2'); T.both = !!s.note() && s.last() === s.line()[0];
    s.push('setAgentWork', '1', '0', '1', '', '2', '', ''); await s.wait(20); const told = s.said.length; s.push('setAgentWork', '1', '5', '0', '', '0', 'stopped', ''); await s.wait(20); T.quiet = s.said.length === told; await s.work('1', 'x', '1', 'silent', 'm2');
    s.push('deleteMessage', 'm2'); await s.wait(150); T.rowGone = !s.note();
    await s.work('0', '', '0', 'constructor', ''); T.word = !s.note(); T.noErr = s.errs.length === 0;
    { const g = await boot({ items: [...K.ITEMS, K.photo('ph1', true, K.T + 20, 'a.jpg', '1111111111111111|0|2|'), K.photo('ph2', true, K.T + 20, 'b.jpg', '1111111111111111|1|2|')], pre: (x) => x.push('setPhotoPreviews', 'True') }); await g.work('0', '', '0', 'silent', 'ph2'); await g.wait(60);
      T.album = !!g.note() && g.before(g.note()) === 'ph1' && !g.q('[data-msgid="ph2"]') && g.note().parentNode === g.box; g.close(); }
    row('P6', 'the line that a stop leaves', T);
    /* P7 */
    await s.work('1', 'x', '1', 'stopped', 'm1'); s.push('onChatScreenReady', 'addrOther'); await s.wait(60);
    row('P7', 'another contact starts with nothing', { line: s.line().length === 0, note: !s.note(), button: s.mode() !== 'stop' }); s.close();
  }
  { /* P8 */
    const FILE = join(root, 'Spixi/Resources/Raw/html/index.html'), b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64'), store = new Map([['spixi.draft.AGENT1', 'a draft']]);
    const dom = new JSDOM(readFileSync(FILE, 'utf8'), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + FILE, virtualConsole: new VirtualConsole(), beforeParse(w) {
      w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); w.HTMLCanvasElement.prototype.getContext = () => null;
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; w.Element.prototype.scrollIntoView = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] || null, get length() { return store.size; } } });
    } });
    const W = dom.window, d = W.document; for (let i = 0; i < 300 && !(typeof W.executeUiCommand === 'function' && W.addChat && d.querySelector('.c-chats-header__filters')); i++) await sleep(50); await sleep(300);
    const now = Math.floor(Date.now() / 1000), frame = () => new Promise((r) => W.requestAnimationFrame(() => W.requestAnimationFrame(r)));
    const push = async (text, kind, o = {}) => { W.executeUiCommand(W.addChat, ...['AGENT1', 'Atlas', String(now - 60), '', 'False', text, o.type || '', '0', '', 'False', kind, '', 'False', o.edge || '', o.agent || 'agent'].map(b64)); await frame(); };
    const ex = () => { const r = d.querySelector('.c-chatlist-item[data-address="AGENT1"]'); return r && r.querySelector('.c-excerpt'); }, T = {}, WD = (W.SL || {}).agentWorking || 'Working';
    await push('hello', 'text'); T.draft = ex().dataset.type === 'draft';
    await push('terminal', 'working'); T.working = ex().dataset.type === 'working' && ex().textContent.replace(/\s+/g, ' ') === WD + ': terminal';
    W.executeUiCommand(W.setContactStatus, ...['AGENT1', 'True', '0', '', '0'].map(b64)); await frame(); T.tick = ex().dataset.type === 'working';
    await push(EVIL, 'working'); T.text = !d.querySelector('.c-chatlist-item img[src="x"]') && !W.__evil && ex().textContent.endsWith(EVIL);
    await push('', 'working', { agent: 'agent-offline' }); T.bare = ex().textContent === WD && !d.querySelector('.c-agent-offline');
    store.delete('spixi.draft.AGENT1'); await push('hello', 'text'); T.back = ex().dataset.type === 'text' && ex().textContent === 'hello';
    row('P8', 'the row of the chats list', T); dom.window.close();
  }
  { /* P9 */
    const EN = JSON.parse(readFileSync(join(root, 'src/strings/en-us.json'), 'utf8')), all = ['agentAskBody', 'agentSwitchHelp'].map((k) => EN[k]).join(' ');
    row('P9', 'the question says what is there now, and that the contact gets no extra permissions', { now: /threads/.test(EN.agentAskBody) && /when \{name\} is working and can stop it/.test(EN.agentAskBody), rights: EN.agentAskBody.endsWith('{name} gets no extra permissions.'), notYet: !/steps|documents|questions|approve/i.test(all) });
  }
}
