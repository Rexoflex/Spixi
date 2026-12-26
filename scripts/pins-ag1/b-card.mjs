/* The question card and the line after "yes" (src/components/agent-chat.js) on the built chat page. Breaks: breaks-b.mjs. */
import { agentKit } from './b-kit.mjs';
export default async function (h) {
  const { ok } = h;
  const K = agentKit(h);
  const TITLE = ' says it is an agent';
  const noCard = (s, tag) => { if (s.card().length === 1) return false; ok(false, 'ag1 B (' + tag + '): the question is on the page after the load — ' + s.card().length); s.close(); return true; };

  /* (C1) the names are text */
  {
    const out = {};
    for (const name of ['<img src=x onerror="window.__hit=1">', "A$&B$1$`C$'"]) {
      const s = await K.boot({ state: 'ask', name });
      if (noCard(s, 'C1')) return;
      s.push('setAgentChat', '0', '0'); s.push('setAgentChat', 'ask', '0');   // read in the same task: no later repaint can heal it
      const c = s.card()[0], say = (sel) => c.querySelector(sel).textContent;
      out[name] = s.card().length === 1 && say('.c-agent-ask__title') === name + TITLE && say('.c-agent-ask__body').split(name).length === 3
        && !c.querySelector('img') && !s.W.__hit && [...c.querySelectorAll('bdi')].every((b) => b.childNodes.length === 1 && b.firstChild.nodeType === 3) && c.querySelectorAll('bdi').length === 3;
      s.nick('Nova'); await s.wait();
      out['renamed from ' + name] = say('.c-agent-ask__title') === 'Nova' + TITLE && say('.c-agent-ask__body').split('Nova').length === 3;
      s.close();
    }
    ok(Object.values(out).every(Boolean), 'ag1 B (C1): a name with markup or with $& stays text in the question, and a new name is followed — ' + JSON.stringify(out));
  }
  /* (C7) a name that closes the isolate, a name without end, a name of nothing: at the load and through a rename */
  {
    const out = {}, EVIL = 'Eve\u2069\u202Eevil\u0007', LONG = 'n\u00E9'.repeat(2500), EMPTY = '\u202E\u2069', FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', MARKS = 'n' + '\u0301'.repeat(5000);
    const want = { evil: 'Eveevil', long: 'n\u00E9'.repeat(30) + '\u2026', empty: 'addrPeer', family: FAMILY, marks: 'n' + '\u0301'.repeat(239) + '\u2026' };
    for (const [k, name] of Object.entries({ evil: EVIL, long: LONG, empty: EMPTY, family: FAMILY, marks: MARKS })) for (const how of ['load', 'rename']) {
      const s = await K.boot({ state: 'ask', name: how === 'load' ? name : 'Atlas' });
      if (noCard(s, 'C7')) return;
      if (how === 'rename') { s.nick(name); await s.wait(); } else { s.push('setAgentChat', '0', '0'); s.push('setAgentChat', 'ask', '0'); }
      const b = [...s.card()[0].querySelectorAll('bdi')].map((n) => n.textContent);
      out[k + ' ' + how] = b.length === 3 && b.every((x) => x === want[k]) && s.card()[0].querySelector('.c-agent-ask__title').textContent === want[k] + TITLE;
      s.close();
    }
    ok(Object.values(out).every(Boolean), 'ag1 B (C7): the name in the question holds no control that ends its isolate, at most 60 characters and 240 code points, and is the short address when nothing is left \u2014 ' + JSON.stringify(out));
  }
  /* (C2) pushed before the messages, it stands at the end through every render, outside the model */
  {
    const s = await K.boot({ state: 'ask' });
    if (noCard(s, 'C2')) return;
    const out = {}, c = s.card()[0], last = () => s.tail().endsWith('c-agent-ask') && s.card().length === 1 && s.card()[0] === c;
    out.load = last();
    s.push('addThem', ...K.txt('m9', false, K.NOW, 'new').a); await s.wait();
    out.message = last() && s.W.__p1bRows.has('m9');
    s.push('showUserTyping'); out.typing = /^c-agent-ask c-bubble-row/.test(s.tail()); await s.wait();
    K.open(s, { items: K.ITEMS, showMore: 'false' }); await s.wait();
    out.reload = last();
    K.page(s, [K.txt('old', false, K.T - 50, 'older')], 'false'); await s.wait();
    out.older = last() && s.W.__p1bRows.has('old');
    s.push('setAgentChat', 'ask', '0');
    out.again = last();
    out.notARow = s.W.__p1bRows.size === K.ITEMS.length + 1 && !c.closest('[data-msgid]') && !c.querySelector('[data-msgid], [role="checkbox"]') && !c.classList.contains('c-bubble-row');
    out.named = c.getAttribute('role') === 'group' && s.d.getElementById(c.getAttribute('aria-labelledby')).textContent === 'Atlas' + TITLE;
    out.noFocus = !c.contains(s.d.activeElement);
    ok(Object.values(out).every(Boolean), 'ag1 B (C2): the question outlives a new message, a reload and an older page, stays last (before the typing pill), is no message and takes no focus — ' + JSON.stringify(out));
    s.close();
  }
  /* (C3) one verb per answer; the card goes at once; the line comes with the push */
  {
    const out = {};
    for (const [type, verb] of [['tonal', 'ixian:agentchat:on'], ['text', 'ixian:agentchat:off']]) {
      const s = await K.boot({ state: 'ask' });
      if (noCard(s, 'C3')) return;
      const b = s.btn(type), other = s.btn(type === 'text' ? 'tonal' : 'text');
      b.click(); out[type + ' card gone'] = s.card().length === 0 && s.line().length === 0;
      b.click(); other.click(); await s.wait(120);
      out[type + ' verb'] = s.verbs().join() === verb;
      s.push('addThem', ...K.txt('m9', false, K.NOW, 'new').a); await s.wait();
      out[type + ' stays gone'] = s.card().length === 0;
      s.push('setAgentChat', type === 'tonal' ? '1' : '0', '0'); await s.wait();
      const l = s.line()[0];
      if (type === 'text') out['no line after no'] = !l;
      else {
        out.line = !!l && l.textContent === 'Now an agent chat. Change it in chat info';
        s.push('addThem', ...K.txt('m10', false, K.NOW + 1, 'newer').a); await s.wait();
        out.lineStays = !!l && l.isConnected && l.previousElementSibling.dataset.msgid === 'm9' && l.nextElementSibling.dataset.msgid === 'm10';
        if (l) l.querySelector('button').click(); await s.wait(120);
        out.tap = s.verbs().join() === verb + ',ixian:details';
        s.push('setAgentChat', '0', '0'); out.lineGoes = s.line().length === 0;
      }
      s.close();
    }
    ok(Object.values(out).every(Boolean), 'ag1 B (C3): one tap or three send one verb, the card is gone at once, the line comes after "yes" only — ' + JSON.stringify(out));
  }
  /* (C4) the state is compared exactly */
  {
    const s = await K.boot({ state: 'ask' });
    const out = {};
    for (const [v, card, attr] of [['1', 0, true], ['ask', 1, false], ['0', 0, false], ['ask', 1, false], ['true', 0, false], ['1', 0, true], ['Ask', 0, false], ['1', 0, true], ['', 0, false], ['1 ', 0, false]]) {
      s.push('setAgentChat', v, '0');
      out[JSON.stringify(v) + Object.keys(out).length] = s.card().length === card && s.root.hasAttribute('data-agent-chat') === attr && s.line().length === 0;
    }
    ok(Object.values(out).every(Boolean), 'ag1 B (C4): "1", "ask" and "0" are exact words; every other value is "0" — ' + JSON.stringify(out));
    s.close();
  }
  /* (C5) a render gives the focus back to the button that had it */
  {
    const s = await K.boot({ state: 'ask' });
    if (noCard(s, 'C5')) return;
    s.d.hasFocus = () => true;
    s.btn('text').focus();
    s.push('addThem', ...K.txt('m9', false, K.NOW, 'new').a); await s.wait();
    const kept = s.d.activeElement === s.btn('text');
    s.btn('text').blur(); await s.wait();
    s.push('addThem', ...K.txt('m10', false, K.NOW + 1, 'new').a); await s.wait();
    ok(kept && !s.card()[0].contains(s.d.activeElement), 'ag1 B (C5): a new message keeps the focus on the button of the question, and gives none back after it left');
    s.close();
  }
  /* (C6) the line keeps its place: over the first message of an empty log; it goes with the message that it stands under */
  {
    const out = {}, yes = async (items) => { const s = await K.boot({ state: 'ask', items }); if (noCard(s, 'C6')) return null; s.btn('tonal').click(); s.push('setAgentChat', '1', '0'); await s.wait(); return s; };
    const e = await yes([]); if (!e) return;
    out.empty = e.line().length === 1;
    for (const id of ['n1', 'n2']) { e.push('addThem', ...K.txt(id, false, K.NOW, id).a); await e.wait(); }
    out.overFirst = e.line().length === 1 && (e.line()[0].nextElementSibling || { dataset: {} }).dataset.msgid === 'n1';
    e.close();
    const s = await yes(K.ITEMS);
    s.push('addThem', ...K.txt('n1', false, K.NOW, 'n1').a); await s.wait();
    s.push('deleteMessage', 'm1'); await s.wait();
    out.otherDeleted = s.line().length === 1 && s.line()[0].previousElementSibling.dataset.msgid === 'm5';
    s.push('deleteMessage', 'm5'); await s.wait(); out.ownDeleted = s.line().length === 0;
    s.push('addThem', ...K.txt('n2', false, K.NOW + 1, 'n2').a); await s.wait(); out.staysGone = s.line().length === 0 && s.root.hasAttribute('data-agent-chat');
    ok(Object.values(out).every(Boolean), 'ag1 B (C6): the line after "yes" stands over the first message of an empty log, and goes when its message is deleted — ' + JSON.stringify(out));
    s.close();
  }
}
