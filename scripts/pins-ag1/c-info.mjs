/* The agent chat on the chat info page: the switch row, the mark on the hero, the line under the name. Behaviour on the BUILT page (jsdom).
 * Limit: jsdom paints nothing; the 44 px of the switch and the colours are measured in a browser. Breaks: breaks-c.mjs. */
export default async function ({ ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep }) {
  const T = 'ag1 c-info ', FILE = join(root, 'Spixi/Resources/Raw/html/contact_details.html');
  const row = (id, what, o) => ok(Object.values(o).every(Boolean), T + '(' + id + ') ' + what + ' — ' + JSON.stringify(o));
  const b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
  const ADDR = 'AAAagentInfo111111111111111111111111111111111111111';
  const boot = async (room) => {
    const dom = new JSDOM(readFileSync(FILE, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + FILE, virtualConsole: new VirtualConsole(),
      beforeParse(w) { w.matchMedia = (q) => ({ matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }); try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ } },
    });
    const W = dom.window, d = W.document;
    for (let i = 0; i < 300 && !(typeof W.executeUiCommand === 'function' && W.setAddress); i++) await sleep(50);
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map(b64));
    push('setContext', 'chat'); push('setRelation', 'contact'); if (room) push('setGroupInfo', '3', '0', '0', '1', '', room);
    push('setAddress', ADDR); push('setNickname', 'Ada <b>x</b>'); if (!room) push('setSharedGroups', ADDR); push('showIndicator', 'True', '0'); push('clearRecentActivity'); await sleep(400);
    const q = (s) => d.querySelector(s), sw = () => q('.c-agent-look [role="switch"]');
    return { dom, W, d, push, q, sw, rows: () => d.querySelectorAll('.c-agent-look').length, line: () => { const l = q('.c-chat-info__presence'); return l.hidden ? '' : l.textContent; }, mark: () => d.querySelectorAll('.c-chat-info__hero .c-avatar[data-agent] > .c-agent-mark').length, dot: () => d.querySelectorAll('.c-chat-info__hero .c-avatar__dot').length };
  };
  const s = await boot(), { push, q, sw, line, mark, dot, rows } = s;
  const sent = []; const C = s.W.Spixi.createChatInfo;
  const before = q('.c-chat-info').outerHTML;
  const N = { noRow: rows() === 0, dot: dot() === 1 && mark() === 0, line: line() === '' };
  push('setAgentChat', ''); N.empty = q('.c-chat-info').outerHTML === before; push('setAgentChat', 'yes'); N.other = q('.c-chat-info').outerHTML === before;
  row('1', 'no push, an empty push or another word: no row, the page of today', N);

  push('setAgentChat', '0');
  row('2', '"0": the row with the switch off, the dot stays', { row: rows() === 1, off: sw().getAttribute('aria-checked') === 'false', dot: dot() === 1 && mark() === 0, line: line() === '', above: q('.c-agent-look').nextElementSibling === q('.c-chat-info__danger') });
  const name = (a) => s.d.getElementById(sw().getAttribute(a)).textContent;
  row('3', 'the switch: a button with a role, a name and a description', { tag: sw().tagName === 'BUTTON' && sw().type === 'button', name: name('aria-labelledby') === 'Show as agent chat', help: name('aria-describedby') === 'Gives this chat its own look, shows when the agent is working and lets you stop it.' });

  push('setAgentChat', '1'); const kept = sw(), theMark = q('.c-chat-info__hero .c-agent-mark');
  const P = { on: rows() === 1 && kept.getAttribute('aria-checked') === 'true', mark: mark() === 1 && dot() === 0, online: line() === 'Agent · Online' };
  const seen = String(Math.floor(Date.now() / 1000) - 60);
  push('showIndicator', 'False', seen); P.seen = line() === 'Agent · last seen just now' && mark() === 1 && dot() === 0;
  push('showIndicator', 'False', '0'); P.unknown = line() === 'Agent';
  let moved = 0; const mo = new s.W.MutationObserver((r) => { moved += r.length; }); push('showIndicator', 'True', '0'); mo.observe(q('.c-chat-info__hero'), { childList: true, characterData: true, attributes: true, subtree: true });
  for (let i = 0; i < 5; i++) s.W.Spixi.setChatInfoPresence(q('.c-chat-info'), true, 0); await sleep(20); P.quiet = moved === 0 && theMark === q('.c-chat-info__hero .c-agent-mark') && sw() === kept; mo.disconnect();
  P.saidOnce = theMark.getAttribute('aria-hidden') === 'true';
  row('4', '"1": the mark without the dot, the line with "Agent", the ticks touch nothing', P);

  /* the verb: read where the component hands it to the host, and where the page hands it to the bridge */
  const el = C({ kind: 'contact', name: 'x', address: ADDR, agentChat: '0', onAgentChat: (v) => sent.push(v), onDeleteHistory() {}, strings: {} });
  const own = el.querySelector('.c-agent-look [role="switch"]'); own.click(); const V = { one: sent.join() === '1' && own.getAttribute('aria-checked') === 'true' }; own.click(); V.back = sent.join() === '1,0' && own.getAttribute('aria-checked') === 'false';
  sw().click(); V.page = sw().getAttribute('aria-checked') === 'false' && mark() === 0 && dot() === 1;
  push('setNickname', 'Ada 2'); await sleep(300); V.keptByRebuild = rows() === 1 && sw() !== kept && sw().getAttribute('aria-checked') === 'false';
  push('setAgentChat', '1'); V.truth = sw().getAttribute('aria-checked') === 'true' && mark() === 1;
  sw().focus(); push('setAgentChat', '1'); V.focus = s.d.activeElement === sw();
  push('setAgentChat', ''); V.gone = rows() === 0 && mark() === 0 && dot() === 1 && line() === ''; V.focusStays = s.d.activeElement === q('.c-chat-info__body');
  row('5', 'a tap flips once and tells once; a rebuild keeps it; the push of C# wins; the row that goes leaves the focus in the panel', V);
  const src = readFileSync(join(root, 'src/shells/contact_details.html'), 'utf8');
  row('6', 'the verb of the page is ixian:agentchat:on / :off (source text: jsdom cannot follow an ixian: address)', { verb: src.includes("bridge.send('ixian:agentchat:' + (v === '1' ? 'on' : 'off'))") });
  row('7', 'a name with markup stays text', { text: C({ kind: 'contact', name: 'Ada <b>x</b>', address: ADDR, agentChat: '1', strings: {} }).querySelector('.c-chat-info__name').textContent === 'Ada <b>x</b>' });
  s.dom.window.close();
  const R = {}; for (const kind of ['group', 'bot']) { const g = await boot(kind); const none = () => !!g.q('.c-chat-info') && g.rows() === 0 && !g.q('.c-agent-mark'); g.push('setAgentChat', '1'); R[kind] = none(); g.push('setNickname', 'Room'); await sleep(300); R[kind + 'Rebuilt'] = none(); g.dom.window.close(); }
  row('8', 'a group and a bot room never get the row or the mark', R);
}
