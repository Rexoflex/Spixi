/* The word "edited" in an agent chat: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks-edited.mjs.
 *   E1 a received text of an agent chat never says it; my own text, and each text of every other chat, does · E2 the switch of the
 *   chat changes every row at once, and "offline" alone draws no row again.
 * LIMITS: a real correction by an agent is not marked either (accepted). C# is not run: the word comes as an argument. */
import { agentKit } from '../pins-ag1/b-kit.mjs';
export default async function (h) {
  const { ok } = h, K = agentKit(h), T = K.T;
  const update = (s, id, text, me) => s.push('updateMessage', id, text, 'True', 'True', 'True', me, 'False', '1', '', '', '', '', '');
  const said = (s, id) => /edited/i.test(s.d.querySelector('[data-msgid="' + id + '"] .c-bubble__meta').textContent);
  {
    const out = {};
    for (const [name, state] of [['agent', '1'], ['question', 'ask'], ['zero', '0'], ['normal', null]]) {
      const s = await K.boot({ state, items: [K.txt('m0', true, T, 'mine'), K.txt('m1', false, T + 5, 'one')] });
      update(s, 'm0', 'mine 2', 'False'); update(s, 'm1', 'one two', 'False'); await s.wait();
      out[name] = [said(s, 'm0'), said(s, 'm1'), s.d.querySelector('[data-msgid="m1"] .c-bubble__text').textContent].join(); s.close();
    }
    ok(out.agent === 'true,false,one two' && ['question', 'zero', 'normal'].every((k) => out[k] === 'true,true,one two'),
      'ag2 (E1): a received text of an agent chat never says "edited"; my own text and every other chat keep the word — ' + JSON.stringify(out));
  }
  {
    const s = await K.boot({ state: '1', items: [K.txt('m1', false, T, 'a')] });
    update(s, 'm1', 'b', 'False'); await s.wait(); const a = said(s, 'm1');
    s.push('setAgentChat', '0', '0'); await s.wait(); const b = said(s, 'm1');
    s.push('setAgentChat', '1', '0'); await s.wait(); const c = said(s, 'm1'), row = s.d.querySelector('[data-msgid="m1"]');
    s.push('setAgentChat', '1', '1'); await s.wait(); const same = s.d.querySelector('[data-msgid="m1"]') === row;
    s.close();
    ok(!a && b && !c && same, 'ag2 (E2): the switch of the chat changes the word at once, and "offline" alone draws no row again — ' + JSON.stringify([a, b, c, same]));
  }
}
