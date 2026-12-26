/* The agent chat in the chat list: the mark, the label, the filter. Behaviour on the BUILT home page and the BUILT bundle (jsdom).
 * Limit: jsdom paints nothing; sizes, colours and the slide of the chip are measured in a browser, not here. Breaks: breaks-c.mjs. */
export default async function ({ ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep }) {
  const T = 'ag1 c-list ', FILE = join(root, 'Spixi/Resources/Raw/html/index.html');
  const row = (id, what, o) => ok(Object.values(o).every(Boolean), T + '(' + id + ') ' + what + ' — ' + JSON.stringify(o));
  const b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
  const vc = new VirtualConsole(); const slid = [];
  const dom = new JSDOM(readFileSync(FILE, 'utf8'), {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + FILE, virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.Element.prototype.scrollIntoView = function () { slid.push(this.dataset.filter || ''); };
    },
  });
  const W = dom.window, d = W.document;
  for (let i = 0; i < 300 && !(typeof W.executeUiCommand === 'function' && W.addChat && d.querySelector('.c-chats-header__filters')); i++) await sleep(50);
  await sleep(300);
  const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map(b64));
  const frame = () => new Promise((r) => W.requestAnimationFrame(() => W.requestAnimationFrame(r)));
  const now = Math.floor(Date.now() / 1000);
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const A = 'AAAagentRow1111111111111111111111111111111111111111', B = 'BBBagentRow2222222222222222222222222222222222222222', C = 'CCCpersonRow333333333333333333333333333333333333333';
  const args = (addr, name, o = {}) => { const a = [addr, name, String(now - (o.age || 10)), o.avatar || '', o.online ? 'True' : 'False', o.text || 'hello', o.type || '', String(o.unread || 0), '', 'False', o.kind || 'text', o.sender || '', 'False', '']; if (o.agent) a.push(o.agent); return a; };
  const flush = async (...rows) => { push('addChats', JSON.stringify({ strs: [], items: rows.map((a) => ({ f: 'addChat', a })) })); await frame(); };
  const lone = async (...a) => { push('addChat', ...a); await frame(); };
  const el = (addr) => d.querySelector('.c-chatlist-item[data-address="' + addr + '"]');
  const st = (addr) => { const r = el(addr), q = (s) => (r ? r.querySelectorAll(s).length : -1); return { mark: q('.c-avatar > .c-agent-mark'), dot: q('.c-avatar__dot'), label: q('.c-agent-offline'), agent: q('.c-avatar[data-agent]') }; };
  const is = (s, mark, dot, label) => s.mark === mark && s.agent === mark && s.dot === dot && s.label === label;
  const chip = (id) => d.querySelector('.c-chip[data-filter="' + id + '"]');
  const shown = () => [...d.querySelectorAll('.c-chatlist-item')].map((r) => r.dataset.address).join();
  const plainHtml = (addr) => el(addr).outerHTML;
  const S = W.Spixi;

  await flush(args(A, 'Ada', { agent: 'agent', online: true }), args(C, 'Cy', { online: true, age: 20 }));
  row('1', 'the mark stands in the place of the dot on an agent row only', { agent: is(st(A), 1, 0, 0), person: is(st(C), 0, 1, 0), name: el(A).querySelector('.c-agent-mark').getAttribute('aria-label') === 'Agent' && el(A).querySelector('.c-agent-mark').getAttribute('role') === 'img' });

  /* agent false = the HTML of a call without the word */
  const strip = (h) => h.replace(/ aria-describedby="[^"]*"/g, '');
  const avatar = (o) => S.createAvatar({ name: 'Cy', address: C, size: 40, ...o }).outerHTML;
  const bar = (o) => S.createTopbar({ variant: 'chat', identity: { name: 'Cy', address: C, online: true, ...o }, onIdentity() {} }).outerHTML;
  const item = (o) => S.createChatItem({ name: 'Cy', address: C, online: true, timestamp: now * 1000, ...o }).outerHTML;
  const head = (c) => { const h = S.createChatsHeader({}); if (c) S.setChatsHeaderCounts(h, c); return h.innerHTML; };
  row('2', 'agent false gives the same HTML as no word at all, and the dot of today', {
    avatarOn: avatar({ online: true, agent: false }) === avatar({ online: true }) && avatar({ online: true }).endsWith('<span class="c-avatar__initials" aria-hidden="true">C</span><span class="c-avatar__dot"></span></span>'),
    avatarOff: avatar({ agent: false }) === avatar({}) && !/agent|dot/.test(avatar({})),
    bar: strip(bar({ agent: false })) === strip(bar({})) && !/agent/.test(bar({})), row: item({ agent: false, agentOffline: false }) === item({}) && !/agent/.test(item({})),
    header: head({ agents: 0, agentsUnread: 0 }) === head(null),
  });
  const top = S.createTopbar({ variant: 'chat', identity: { name: 'Ada', address: A, online: true, agent: true }, onIdentity() {} });
  row('3', 'the top bar of an agent: the mark, no dot', { mark: top.querySelectorAll('.c-avatar[data-agent] > .c-agent-mark').length === 1, dot: !top.querySelector('.c-avatar__dot') });

  /* the label */
  await lone(...args(A, 'Ada', { agent: 'agent-offline' }));
  const off = el(A).querySelector('.c-agent-offline');
  const L = { shows: is(st(A), 1, 0, 1) && off.textContent === 'Offline', first: off === el(A).querySelector('.c-excerpt').firstChild };
  push('setContactStatus', A, 'True', '0', '', '0'); await frame();
  L.goesOnline = is(st(A), 1, 0, 0);
  push('setContactStatus', A, 'False', '0', '', '0'); await frame();
  L.staysAway = is(st(A), 1, 0, 0);
  await lone(...args(A, 'Ada', { agent: 'agent-offline', online: true })); L.notWhileOnline = is(st(A), 1, 0, 0);
  await lone(...args(C, 'Cy', { age: 20 })); L.person = is(st(C), 0, 0, 0);
  row('4', 'the label "Offline" only for agent-offline while not online; an online tick takes it away', L);
  const kinds = {};
  for (const [k, o] of [['sender', { sender: 'Zed' }], ['file', { kind: 'file' }]]) { await lone(...args(A, 'Ada', { agent: 'agent-offline', ...o })); kinds[k] = is(st(A), 1, 0, 1) && el(A).querySelector('.c-excerpt').firstChild.className === 'c-agent-offline' && !!el(A).querySelector('.c-excerpt__text').textContent; }
  const lineOf = (o) => { const r = S.createChatItem({ name: 'Ada', address: A, agent: true, agentOffline: true, ...o }); return r.querySelectorAll('.c-agent-offline').length; };
  kinds.draft = lineOf({ excerpt: { type: 'draft', text: 'x' } }) === 1; kinds.noExcerpt = lineOf({ excerpt: undefined }) === 1 && lineOf({ excerpt: null }) === 1;
  row('5', 'the label stands first with a sender and a kind glyph; it stays with a draft and with no excerpt', kinds);
  await lone(...args(A, 'Ada', { agent: 'agent-offline', kind: 'typing', type: 'typing' })); const Y = { typing: is(st(A), 1, 0, 0) && el(A).querySelector('.c-excerpt').dataset.type === 'typing' };
  await lone(...args(A, 'Ada', { agent: 'agent-offline' })); Y.back = is(st(A), 1, 0, 1);
  row('12', 'no label while the contact types; it comes back with the message', Y);
  const none = (o) => S.createChatsList({ chats: [], requests: [], ...o }, {}).textContent;
  row('13', 'an empty Agents view does not say "No chats yet"', { agents: none({ filter: 'agents' }) === 'No chats match “Agents”', search: none({ filter: 'agents', query: 'zed' }) === 'No chats match “zed”', groups: none({ filter: 'groups' }) === 'No groups yet' });

  /* the filter */
  await flush(args(A, 'Ada', { agent: 'agent', unread: 2 }), args(B, 'Bob', { agent: 'agent-offline', age: 15 }), args(C, 'Cy', { age: 20, unread: 1 }));
  const F = { last: [...d.querySelectorAll('.c-chats-header__filters > .c-chip')].pop() === chip('agents'), shows: chip('agents').style.display === '', count: (chip('agents').querySelector('.c-chip__count') || {}).textContent === '1' };
  chip('agents').click(); await frame();
  F.rows = shown() === [A, B].join(); F.slides = slid.join() === 'agents';
  chip('unread').click(); F.othersStay = slid.join() === 'agents'; chip('agents').click(); await frame();
  const input = d.querySelector('.c-chats-header input'); const ask = async (v) => { input.value = v; input.dispatchEvent(new W.Event('input', { bubbles: true })); await sleep(350); await frame(); };
  await ask('bob'); F.search = shown() === B; await ask(''); F.searchEnds = shown() === [A, B].join();
  row('6', 'the chip "Agents" is the last one, counts unread agent chats, lists only agent chats, slides into view, works with a search', F);

  /* a row that stops being an agent chat */
  await lone(...args(A, 'Ada', {}));
  const E = { one: shown() === B && chip('agents').style.display === '' && !chip('agents').querySelector('.c-chip__count') };
  await lone(...args(B, 'Bob', { age: 15 }));
  E.fallback = shown() === [A, B, C].join() && chip('all').getAttribute('aria-pressed') === 'true' && chip('agents').getAttribute('aria-pressed') === 'false';
  E.chipGone = chip('agents').style.display === 'none'; E.noMark = is(st(A), 0, 0, 0) && is(st(B), 0, 0, 0);
  row('7', 'a lone push without the word clears mark, label and filter; the last one sends the list back to "All"', E);
  await flush(args(B, 'Bob', { agent: 'agent-offline' })); chip('agents').click(); await flush(args(B, 'Bob')); 
  row('8', 'the same through the batch', { all: chip('all').getAttribute('aria-pressed') === 'true', clean: is(st(B), 0, 0, 0), chip: chip('agents').style.display === 'none' });

  /* the kept avatar node of a photo row */
  await flush(args(A, 'Ada', { avatar: PNG, online: true })); const node = el(A).querySelector('.c-avatar'), P = { dot: is(st(A), 0, 1, 0) };
  const kept = () => el(A).querySelector('.c-avatar') === node;
  await lone(...args(A, 'Ada', { avatar: PNG, online: true, agent: 'agent' })); P.markComes = is(st(A), 1, 0, 0) && kept();
  push('setContactStatus', A, 'False', '0', '', '0'); await frame(); push('setContactStatus', A, 'True', '0', '', '0'); await frame(); P.noDotBack = is(st(A), 1, 0, 0) && kept();
  await lone(...args(A, 'Ada', { avatar: PNG, online: true })); P.dotBack = is(st(A), 0, 1, 0) && kept();
  row('9', 'the kept photo avatar: the mark comes and goes in place, the dot never stands on an agent', P);

  const evil = '<img src=x onerror=alert(1)>$&';
  await lone(...args(A, evil, { agent: 'agent-offline', text: evil }));
  row('10', 'a name and a message with markup stay text', { name: el(A).querySelector('.c-chatlist-item__name').textContent === evil, text: el(A).querySelector('.c-excerpt__text').textContent === evil, none: !el(A).querySelector('img') });
  await lone(...args(A, 'Ada', { agent: 'agentx' })); const X = { agentx: is(st(A), 0, 0, 0) }; await lone(...args(A, 'Ada', { agent: 'Agent' })); X.Agent = is(st(A), 0, 0, 0);
  row('11', 'any other word is no agent chat', X);
  dom.window.close();
}
