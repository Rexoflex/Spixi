/* The shared boot of the b-* pins. NOT a pin module. The BUILT chat.html in jsdom (pins-photo1b/a-kit.mjs), with the words of a chat
 * and a record of every identity that the shell gives createTopbar. */
import { photo1bKit } from '../pins-photo1b/a-kit.mjs';
export function agentKit(h) {
  const K = photo1bKit(h);
  const T = K.NOW - 600;
  const ITEMS = [K.txt('m0', true, T, 'How did it go?'), K.txt('m1', false, T + 5, 'All done.'), K.txt('m2', false, T + 6, 'See the report.'), K.txt('m2b', false, T + 7, 'It is short.'), K.pay('m3', '', 'request', T + 8),
    K.txt('m4', false, T + 9, '👍'), K.txt('m5', true, T + 10, 'Thanks')];
  const boot = async ({ state = null, offline = '0', name = 'Atlas', items = ITEMS, pre = null, beforeParse = null } = {}) => {
    const bars = [], writes = [];
    const s = await K.boot({ wait: 900, storage: true, beforeParse(w) {
      let v; Object.defineProperty(w, 'Spixi', { configurable: true, get: () => v, set(x) { v = x; const make = x.createTopbar; x.createTopbar = (o) => { bars.push({ ...o.identity }); return make(o); }; } });
      const st = w.localStorage, put = st.setItem; st.setItem('spixi.chat.pattern', '1'); st.setItem = (k, x) => { writes.push(k); put(k, x); };
      if (beforeParse) beforeParse(w);
    } });
    s.bars = bars; s.writes = writes;
    s.nick = (n) => s.push('setNickname', n);
    s.nick(name);
    K.open(s, { items, showMore: 'false', caps: 'olderInsert', pre: () => { if (state != null) s.push('setAgentChat', state, offline); if (pre) pre(s); } });
    await K.sleep(120);
    s.root = s.d.documentElement;
    s.card = () => s.d.querySelectorAll('.c-agent-ask');
    s.line = () => s.d.querySelectorAll('.c-agent-asked');
    s.tail = () => [...s.box.children].slice(-2).map((n) => n.dataset.msgid || n.className).join(' ');
    s.btn = (t) => s.d.querySelector('.c-agent-ask .c-button[data-type="' + t + '"]');
    s.verbs = () => s.sent.filter((c) => /agentchat|details/.test(c));
    s.sub = () => s.d.querySelector('.c-topbar__sub').textContent;
    s.wait = (ms = 60) => K.sleep(ms);
    return s;
  };
  return { ...K, T, ITEMS, boot };
}
