/* pages1, part B: the keyboard and the screen reader. The BUILT pages in jsdom. Breaks: breaks.mjs.
 *   K1 New chat, Contacts, Send, Receive, Add app over the home page: the focus is in the panel, a focus under it comes back at once, everything beside it is inert after the slide, the panel is a
 *      region with the name of its bar; a list drawn again under it stays covered; after Back nothing is inert and the focus is on the opener
 *   K2 a key gives the focus to the first control, a tap to the scroller of the panel (so the arrow keys move it); a touch never gives it back to a text field (K9)
 *   K3 on a computer the rail beside the panel is not inert · K4 an inner step (Add contact) covers the picker, and both end together
 *   K5 the message log is no live region; a new message of another person is said one time, "name: text"; my own, an edit, a receipt, the history and
 *      a redraw say nothing · K6 the region forgets its line; another chat empties it
 *   K10 an answer of an agent that grows is said one time when it is quiet, what is added later alone, one that takes its place as a whole; two answers at
 *      the same time are both said; a deleted one, a late edit and one of the chat before are not; one that waited while the page was stopped, or while the log was drawn again, is
 *   K7 the long texts (Terms, Privacy) have a text box that takes the focus and has a name
 *   K8 a large field of an agent chat: a focus that comes under it leaves the field as it is, and no menu opens for a row under it
 * LIMITS: jsdom has no Tab key and no layout, so what Tab really reaches and where the page scrolls was measured in Chromium (the review brief).
 * What a real screen reader says is a card of the walk. */
import { pageKit, addr } from './kit.mjs';
import { formatKit } from '../pins-ag2/b-kit.mjs';
export default async function (h) {
  const { sleep } = h, P = pageKit(h), { row, by, seen, named } = P;
  const out = (s, over) => [...s.d.body.children].filter((n) => n !== over && n.querySelector('button, a[href], input, [tabindex="0"]') && !n.hasAttribute('inert') && !n.matches('[data-overlay-root], .c-toast')).map((n) => n.className || n.id);
  const state = (s, over) => { const a = s.d.activeElement, name = s.d.getElementById(over.getAttribute('aria-labelledby') || '-'); return { inside: over.contains(a), beside: out(s, over).join() === '', region: over.getAttribute('role') === 'region' && !!name && name.textContent.trim().length > 2 }; };
  const WAYS = [
    ['New chat', '.contacts-takeover', (s) => [seen(s, '#fab')]],
    ['Contacts', '.contacts-takeover', (s) => [named(s, 'Contacts')]],
    ['Send', '.wallet-takeover', (s) => { s.d.querySelector('.c-bottomnav__item[data-id="wallet"]').click(); return [named(s, 'Send', s.d.querySelector('#wallet-view'))]; }],
    ['Receive', '.wallet-takeover', (s) => { s.d.querySelector('.c-bottomnav__item[data-id="wallet"]').click(); return [named(s, 'Receive', s.d.querySelector('#wallet-view'))]; }],
    ['Add app', '.wallet-takeover', (s) => { s.d.querySelector('.c-bottomnav__item[data-id="apps"]').click(); return [named(s, 'Add app', s.d.querySelector('#apps-view'))]; }],
  ];
  for (const how of ['key', 'touch']) {
    const s = await P.home(), res = {};
    for (const [name, sel, find] of WAYS) {
      const [opener] = find(s); by(s, how, opener); await sleep(30);
      const over = s.d.querySelector(sel); if (!over) { res[name] = 'no panel'; continue; }
      const act = s.d.activeElement, body = over.querySelector('.u-scroll'), first = act !== body && over.contains(act), early = s.d.querySelector('.c-chatlist-item'); early.focus(); if (s.d.activeElement === early) early.dispatchEvent(new s.W.Event('focusin', { bubbles: true }));
      const back = over.contains(s.d.activeElement); await sleep(340); const st = state(s, over);
      s.push('addChat', addr(9), 'Later', String(P.NOW), '', 'true', 'new', 'text', '1', '', 'False', '', '', 'False'); await sleep(60);
      const drawn = state(s, over).beside && !!s.d.querySelector('.c-chatlist-item[data-address="' + addr(9) + '"]');
      over.querySelector('.c-topbar__back, .c-topbar button').click(); await sleep(350);
      const end = !s.d.querySelector(sel) && !s.d.querySelector('[inert]') && s.d.activeElement === opener;
      res[name] = (back && st.inside && st.beside && st.region && drawn && end && first === (how === 'key')) || JSON.stringify([back, st, drawn, end, first]);
    }
    row(how === 'key' ? 'K1' : 'K2', 'each panel over the home page holds the focus and gives it back, opened with a ' + how, res);
    s.W.close();
  }
  {
    const s = await P.home(), field = s.d.createElement('input'), box = s.d.createElement('div'); s.d.querySelector('#chats-view').append(field);
    by(s, 'touch', field); s.d.body.append(box); s.W.Spixi.coverPage(box); const on = s.d.activeElement === box; box.remove(); await sleep(5);
    const none = s.d.activeElement === s.d.body; field.focus(); s.d.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); s.d.body.append(box); s.W.Spixi.coverPage(box); box.remove(); await sleep(5);
    row('K9', 'after a touch the focus does not go back to a text field, after a key it does', { on, none, key: s.d.activeElement === field });
    s.W.close();
  }
  {
    const s = await P.home({ desktop: true }), rail = s.d.querySelector('.c-bottomnav--rail');
    by(s, 'mouse', seen(s, '#fab') || named(s, 'New chat')); await sleep(340);
    const over = s.d.querySelector('.contacts-takeover'), free = !!rail && !rail.closest('[inert]'), list = !!s.d.querySelector('#chats-view').closest('[inert]');
    const add = named(s, 'Add contact', over); by(s, 'key', add); await sleep(300);
    const typed = named(s, 'Enter or paste address') || [...s.d.querySelectorAll('.c-sheet button, .c-sheet [role="button"]')].find((n) => /paste/i.test(n.textContent)); if (typed) typed.click(); await sleep(400);
    const step = [...over.querySelectorAll('[role="region"]')].pop(), inStep = !!step && step.contains(s.d.activeElement), picker = !!add.closest('[inert]');
    s.push('selectTab', 'tab2'); await sleep(60);
    row('K3', 'on a computer the rail stays free, the list does not', { over: !!over, free, list });
    row('K4', 'the step Add contact covers the picker, and a change of the tab ends both', { inStep, picker, gone: !s.d.querySelector('[inert]') && !s.d.querySelector('[data-cover]') });
    s.W.close();
  }
  {
    const K = formatKit(h), s = await K.boot({ items: [K.txt('m1', 'history')] });
    const log = s.d.querySelector('#messages'), said = []; const reg = s.d.querySelector('.c-live-region');
    const T = K.T || Math.floor(Date.now() / 1000);
    if (reg) new s.W.MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => said.push(n.textContent)))).observe(reg, { childList: true });
    const them = (id, text) => s.push('addThem', id, 'addrPeer', 'Ana', '', text, String(T + 5), 'True', 'True', 'True', 'False', 'False');
    await sleep(2600);
    const quiet = said.length === 0;
    them('n1', 'hello there'); s.push('addMe', 'n2', 'addrMe', 'Me', '', 'mine', String(T + 6), 'True', 'True', 'True', 'False', 'False', '', '', '', '', '');
    s.push('updateMessage', 'n1', 'hello there again', 'True', 'True', 'True', 'False', 'False', '1', '', '', '', '', ''); them('n1', 'hello there'); await sleep(80);
    const one = said.length === 1 && /: hello there$/.test(said[0]); them('n3', 'hello there'); await sleep(40); const twice = said.length === 2;
    s.push('clearMessages', 'false'); them('n1', 'hello there'); await sleep(500); them('n3', 'hello there'); s.push('messagesDone'); await sleep(80);   // a load with a pause in it is still a load
    row('K5', 'a new message is said one time, nothing else is said', { region: !!reg && reg.getAttribute('aria-live') === 'polite' && !reg.closest('#messages'), log: log.getAttribute('aria-live') === 'off', quiet, one, twice, redraw: said.length === 2 });
    them('n9', 'last words'); s.push('onChatScreenReady', 'addrOther'); const other = !!reg && reg.childNodes.length === 0; s.push('onChatScreenReady', 'addrPeer'); s.push('onChatScreenLoaded'); s.push('messagesDone'); await sleep(60); them('n10', 'one more'); await sleep(40); const line = !!reg && reg.childNodes.length === 1;
    await sleep(5100); row('K6', 'the region is empty again', { empty: !!reg && reg.childNodes.length === 0, line, other });
    s.W.close();
  }
  {
    const K = formatKit(h), s = await K.boot({ items: [K.txt('m1', 'history')], pre(x) { x.push('setAgentChat', '1', '0', '1', '1'); } }), said = [], reg = s.d.querySelector('.c-live-region');
    if (reg) new s.W.MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => said.push(n.textContent)))).observe(reg, { childList: true });
    const grow = (id, text) => s.push('updateMessage', id, text, 'True', 'True', 'True', 'False', 'False', '1', '', '', '', '', ''), T = String(Math.floor(Date.now() / 1000));
    s.push('addThem', 'g1', 'addrPeer', 'Atlas', '', 'Let', T, 'True', 'True', 'True', 'False', 'False'); await sleep(300); grow('g1', 'Let me look'); await sleep(300); grow('g1', 'Let me look at **the logs** now.'); await sleep(200); const early = said.length; await sleep(1300); const whole = said.join('|');
    grow('g1', 'Let me look at **the logs** now. The disk is full.'); await sleep(1400); const tail = said.slice(1).join('|'); grow('g1', 'Another answer.'); await sleep(1400); const other = said[2]; grow('g1', 'Another answer.'); await sleep(1400); const same = said.length === 3;
    const real = s.W.Date.now; s.W.Date.now = () => real() + 61000; grow('g1', 'An edit.'); await sleep(1400); const edit = said.length === 3; s.W.Date.now = real;
    const two = (id, t) => s.push('addThem', id, 'addrPeer', 'Atlas', '', t, T, 'True', 'True', 'True', 'False', 'False'), n = said.length;
    two('g2', 'One'); await sleep(200); two('g3', 'Two'); two('g4', 'Gone'); await sleep(200); grow('g2', 'One and the rest.'); s.push('deleteMessage', 'g4'); await sleep(1400);
    const both = said.slice(n).map((x) => x.split(': ')[1]).sort().join(), n2 = said.length; two('g5', 'Before the stop'); s.W.Date.now = () => real() + 200000; two('g6', 'After the stop'); await sleep(1400); const stop = said.slice(n2).map((x) => x.split(': ')[1]).join(); two('g8', 'Drawn again'); await sleep(900); s.push('clearMessages', 'false'); await sleep(500); two('g8', 'Drawn again'); s.push('messagesDone'); await sleep(2600); const again = said.filter((x) => /Drawn again/.test(x)).length; const n3 = said.length; two('g9', 'Before'); await sleep(100); s.W.Date.now = () => real() + 400000; grow('g9', 'Before, after'); await sleep(1400); grow('g9', 'Before, after, and the end'); await sleep(1400); const on = said.slice(n3).map((x) => x.split(': ').pop()).join('|'); two('g7', 'A secret'); await sleep(100); s.push('onChatScreenReady', 'addrOther'); await sleep(1400); s.W.Date.now = real;
    row('K10', 'an answer that grows', { early: early === 0, whole: /: Let me look at the logs now\.$/.test(whole) && !whole.includes('|') || whole, tail: tail === 'The disk is full.' || tail, other: /: Another answer\.$/.test(other) || String(other), same, edit, both: both === 'One and the rest.,Two' || both, stop: stop === 'Before the stop,After the stop' || stop, again: again === 1, on: on === 'Before, after|, and the end' || on, chat: !said.some((x) => /secret/.test(x)) });
    s.W.close();
  }
  {
    const s = await P.boot('intro.html', { mobile: true }), link = [...s.d.querySelectorAll('.c-launch__link')].find((n) => /term/i.test(n.textContent)); if (link) link.click(); await sleep(60);
    const box = s.d.querySelector('[role="region"][tabindex="0"]');
    row('K7', 'the box of a long text takes the focus and has a name', { box: !!box && !!box.closest('.c-sheet'), name: !!box && /term/i.test(box.getAttribute('aria-label') || '') });
    s.W.close();
  }
  {
    const K = formatKit(h), s = await K.boot({ items: [K.txt('a1', 'a'), K.txt('a2', 'b')], beforeParse(w) { Object.defineProperty(w.HTMLTextAreaElement.prototype, 'scrollHeight', { configurable: true, get() { return this.value.split('\n').length * 24; } }); },
      pre(x) { x.push('setAgentChat', '1', '0', '1', '1'); } });
    const comp = s.d.querySelector('#chat-composer .c-composer'), inp = comp.querySelector('.c-composer__input'), log = s.d.querySelector('#messages .c-bubble-row');
    inp.value = Array.from({ length: 9 }, (_, i) => 'line ' + i).join('\n'); inp.dispatchEvent(new s.W.Event('input', { bubbles: true })); await sleep(60);
    const size = comp.querySelector('.c-agent-size'), menu = () => { (size || s.d.body).focus(); s.d.activeElement.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })); return s.d.body.dataset.overlayOpen !== undefined; };
    log.tabIndex = -1; log.focus(); const had = s.d.activeElement === log; if (size) size.click(); await sleep(60);
    const large = comp.dataset.agentField === 'large', left = s.d.activeElement !== log, none = !menu();
    s.push('addThem', 'a9', 'addrPeer', 'Ana', '', 'new', String(Math.floor(Date.now() / 1000)), 'True', 'True', 'True', 'False', 'False'); await sleep(200);
    const stays = comp.dataset.agentField === 'large'; if (size) size.click(); await sleep(60);
    row('K8', 'a large field covers the rows: their focus ends, a new message keeps it large, no menu opens under it', { had, large, left, none, stays, menuWhenSmall: menu() });
    s.W.close();
  }
}
