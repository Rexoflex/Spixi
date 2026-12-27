/* revfix4, the chat log: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks.mjs.
 *   N1 the words of the "connected" notice, in the newer and the older form, are a notice only in the row that has the app's own id
 *      (01); the same words in a message or in an edit are a bubble · U1 an update for a row that the page does not hold draws
 *      nothing; a row that it holds is updated · U2 an agent's answer that began with an empty text (C# draws no
 *      row for it) comes in with its first words, on the agent's side, and grows; in every other chat, and with no "edited", not
 *   P1 my request stands for a payment card only when the money goes the way that it asks and the payment is not older (the two cards can have two
 *      amounts of one transaction, as C# gives them at a load: with and without the parts for the network); the request that I paid stands for my payment; else both cards stay · P2 the same rule when the answer comes
 *      live, in any order of the two pushes, and when an older page brings one of them · P3 a status goes to the payment card of that transaction, and
 *      to my request only when that payment can be its answer, or when no payment card is on the page; a deleted request leaves the payment card and
 *      its status; an answer that comes after "completed" does not take the state back · P4 two requests of mine that name one transaction hide nothing, and neither takes its status
 *   P5 three and four cards of one transaction: the request that I paid stands for my payment and for a card that says the other side paid me with
 *      it, and takes the status, also beside a request of mine that names it; my payment is never hidden by a request of mine and does not answer it.
 * LIMITS: C# is not run; that it writes its own notice under id 01, stamps both payment rows with its own clock and draws no row for an
 * empty text is read in its source (C1, C2). */
import { agentKit } from '../pins-ag1/b-kit.mjs';
/* re-based by bub1: a done payment has a tick, and the word is its name; before, the word was text */
const said = (n) => n.textContent + ' ' + [...n.querySelectorAll('.c-tcard__tick')].map((x) => x.getAttribute('aria-label')).join(' ');
export default async function (h) {
  const { ok, root, readFileSync, join, stripCode } = h, K = agentKit(h), T = K.T;
  const at = (s, id) => s.d.querySelector('[data-msgid="' + id + '"]');
  const kind = (s, id) => { const n = at(s, id); return !n ? 'none' : n.querySelector('.chat-event__chip') || n.matches('.chat-event') ? 'notice' : n.classList.contains('c-bubble-row') || n.querySelector('.c-bubble') ? 'bubble' : 'other'; };
  const update = (s, id, text, { sent = 'True', edited = '1' } = {}) => s.push('updateMessage', id, text, sent, sent, sent, 'False', 'False', edited, '', '', '', '', '');
  const ids = (s) => [...s.box.children].map((n) => n.dataset.msgid).filter((x) => x !== undefined).join();
  const NEW = 'You are now connected with Ana.', OLD = 'Ana has accepted your contact request.', G = 'a1b2c3d4e5f60718293a4b5c6d7e8f90', G2 = G.slice(0, -1) + '1', G3 = G.slice(0, -1) + '2';
  {
    const s = await K.boot({ items: [K.txt('01', false, T, NEW), K.txt(G, false, T + 5, NEW), K.txt(G2, true, T + 6, OLD), K.txt(G3, false, T + 7, 'Hello')] });
    const out = [kind(s, '01'), kind(s, G), kind(s, G2)];
    update(s, G3, OLD); await s.wait(); out.push(kind(s, G3)); s.close();
    const o = await K.boot({ items: [K.txt('01', false, T, OLD), K.txt('0101', false, T + 5, OLD)] });
    out.push(kind(o, '01'), kind(o, '0101')); o.close();
    ok(out.join() === 'notice,bubble,bubble,bubble,notice,bubble', 'revfix4 (N1): the words of the "connected" notice are a notice only in the app\'s own row — ' + out);
  }
  {
    const out = {};
    for (const [name, state] of [['normal', null], ['agent', '1']]) {
      const s = await K.boot({ state, items: [K.txt('m0', true, T, 'mine'), K.txt('m1', false, T + 5, 'one')] });
      const was = ids(s);
      update(s, 'old1', 'an older text of mine', { edited: '' }); update(s, 'old2', 'not sent yet', { sent: 'False', edited: '' }); await s.wait();
      const none = ids(s) === was;
      update(s, 'm1', 'one two'); await s.wait();
      out[name] = [none, at(s, 'm1').querySelector('.c-bubble__text').textContent];
      update(s, 'late', 'First'); await s.wait();
      const first = at(s, 'late') && [at(s, 'late').dataset.direction || (at(s, 'late').querySelector('[data-direction]') || { dataset: {} }).dataset.direction, ids(s).endsWith('late')].join();
      update(s, 'late', 'First words'); await s.wait();
      out[name].push(first, at(s, 'late') ? at(s, 'late').querySelector('.c-bubble__text').textContent : null); s.close();
    }
    const both = ['normal', 'agent'].every((k) => out[k][0] === true && out[k][1] === 'one two');
    ok(both && out.normal[2] === null, 'revfix4 (U1): an update for a row that the page does not hold draws nothing; a held row is updated — ' + JSON.stringify(out));
    ok(out.agent[2] === 'received,true' && out.agent[3] === 'First words', 'revfix4 (U2): in an agent chat an answer that began empty comes in with its first words, on the agent\'s side, and grows — ' + JSON.stringify(out.agent));
  }
  /* pay(id, txid, kind, ts, { me }): me = my own row (I asked · I sent) */
  const X = 'TX1', cards = async (items) => { const s = await K.boot({ items: [K.txt('m0', true, T - 50, 'hi'), ...items] }); const r = ids(s); s.close(); return r.replace('m0,', ''); };
  {
    const out = {
      iAsked: await cards([K.pay('r', X, 'request', T, { me: true }), K.pay('p', X, 'payment', T + 60)]),
      heAsked: await cards([K.pay('r', X, 'request', T), K.pay('p', X, 'payment', T, { me: true })]),
      second: await cards([K.pay('r', X, 'request', T, { me: true }), K.pay('p', X, 'payment', T)]),
      older: await cards([K.pay('p', X, 'payment', T - 1), K.pay('r', X, 'request', T, { me: true })]),
      wrongWay: await cards([K.pay('r', X, 'request', T, { me: true }), K.pay('p', X, 'payment', T + 60, { me: true })]),
      amounts: await cards([K.pay('r', X, 'request', T, { me: true, amount: '100.02000000' }), K.pay('p', X, 'payment', T + 60, { amount: '100.00000000' })]),
      other: await cards([K.pay('r', 'TX2', 'request', T, { me: true }), K.pay('p', X, 'payment', T + 60)]),
    };
    ok(out.iAsked === 'r' && out.heAsked === 'r' && out.second === 'r' && out.older === 'p,r' && out.wrongWay === 'r,p' && out.amounts === 'r' && out.other === 'r,p', 'revfix4 (P1): a request card stands for a payment card only when both can be one event — ' + JSON.stringify(out));
    const w = { statusEnum: 'pending', status: 'Pending' }, q = await K.boot({ items: [K.pay('r1', X, 'request', T, { me: true, ...w }), K.pay('r2', X, 'request', T + 5, { me: true, ...w }), K.pay('p', X, 'payment', T + 60, w)] });
    q.push('updateTransactionStatus', X, 'completed', 'fa-check-circle', 'completed'); await q.wait(); const two = ids(q) + ' ' + ['r1', 'r2', 'p'].map((id) => (!at(q, id) ? '0' : /completed/i.test(said(at(q, id))) ? '+' : '-')).join(''); q.close();
    ok(two === 'r1,r2,p --+', 'revfix4 (P4): two requests that name one transaction hide no card, and neither takes its status — ' + two);
  }
  {
    const S = (s, tx) => s.push('updateTransactionStatus', tx, 'completed', 'fa-check-circle', 'completed'), wait = { statusEnum: 'pending', status: 'Pending' }, look = async (items) => { const s = await K.boot({ items }); S(s, X); await s.wait(); const r = [...s.box.children].filter((n) => n.dataset.msgid !== undefined).map((n) => n.dataset.msgid + (/completed/i.test(said(n)) ? '+' : '-')).join(); s.close(); return r; };
    const out = { iPaid: await look([K.pay('r', X, 'request', T, wait), K.pay('p', X, 'payment', T + 5, { me: true, ...wait }), K.pay('f', X, 'payment', T + 9, wait)]), mine: await look([K.pay('p', X, 'payment', T - 5, { me: true, ...wait }), K.pay('r', X, 'request', T, { me: true, ...wait }), K.pay('f', X, 'payment', T + 9, wait)]),
      true: await look([K.pay('p', X, 'payment', T - 5, wait), K.pay('r', X, 'request', T, { me: true, ...wait }), K.pay('f', X, 'payment', T + 9, wait)]),
      four: await look([K.pay('h', X, 'request', T, wait), K.pay('r', X, 'request', T + 1, { me: true, ...wait }), K.pay('p', X, 'payment', T + 5, { me: true, ...wait }), K.pay('f', X, 'payment', T + 9, wait)]), clock: await look([K.pay('p', X, 'payment', T - 3, { me: true, ...wait }), K.pay('h', X, 'request', T, wait)]) };
    ok(out.iPaid === 'r+' && out.mine === 'p+,r-' && out.true === 'p+,r+' && out.four === 'h+,r-' && out.clock === 'h+', 'revfix4 (P5): three or four cards of one transaction: the request that I paid is one card with its status; a true card is not hidden — ' + JSON.stringify(out));
  }
  const answer = (s, id, tx) => s.push('updatePaymentRequestStatus', id, tx, 'Pending', 'fa-clock', 'True', 'pending');
  const status = (s, tx, v) => s.push('updateTransactionStatus', tx, v, 'fa-check-circle', v);
  const state = (s, id) => { const n = at(s, id), b = n && n.querySelector('[data-status]'); return !n ? 'none' : b ? b.dataset.status : (/completed/i.test(said(n)) ? 'completed' : /pending/i.test(said(n)) ? 'pending' : '?'); };
  const pend = { statusEnum: 'pending', status: 'Pending' };
  {
    const out = {};
    let s = await K.boot({ items: [K.pay('p', X, 'payment', T, pend), K.pay('r', '', 'request', T + 10, { me: true, ...pend })] });
    answer(s, 'r', X); await s.wait(); out.old = ids(s);
    status(s, X, 'completed'); await s.wait(); out.oldState = [state(s, 'p'), state(s, 'r')].join(); s.close();
    s = await K.boot({ items: [K.pay('r', '', 'request', T, { me: true, ...pend })] });
    answer(s, 'r', X); await s.wait();
    s.push('addPaymentRequest', ...K.pay('p', X, 'payment', T + 10, pend).a); await s.wait(); out.live = ids(s);
    status(s, X, 'completed'); await s.wait(); out.liveState = state(s, 'r');
    s.push('deleteMessage', 'r'); await s.wait(); out.gone = ids(s) + ':' + state(s, 'p');
    status(s, X, 'pending'); await s.wait(); out.goneState = state(s, 'p'); s.close();
    s = await K.boot({ items: [K.pay('r', '', 'request', T, { me: true, ...pend }), K.pay('p', X, 'payment', T + 10, pend)] });
    answer(s, 'r', X); await s.wait(); out.after = ids(s); s.close();
    s = await K.boot({ items: [K.pay('r', X, 'request', T, { me: true, ...pend })] }); status(s, X, 'completed'); await s.wait(); out.alone = state(s, 'r'); s.close();
    s = await K.boot({ items: [K.pay('r', '', 'request', T, { me: true, ...pend }), K.pay('p', X, 'payment', T + 10, pend)] }); status(s, X, 'completed'); answer(s, 'r', X); await s.wait(); out.late = ids(s) + ':' + state(s, 'r'); s.close();
    const t = await K.boot({ items: [K.txt('m9', false, T + 20, 'x'), K.pay('r', X, 'request', T + 10, { me: true, ...pend })] });
    t.push('addMessages', JSON.stringify({ strs: [], items: [K.pay('p', X, 'payment', T, pend)] }), 'prepend'); t.push('messagesDone', 'false'); await t.wait(200);
    out.olderPage = ids(t); t.close();
    ok(out.old === 'p,r' && out.live === 'r' && out.after === 'r' && out.olderPage === 'p,r,m9', 'revfix4 (P2): the same rule for an answer that comes live, in both orders, and for an older page — ' + JSON.stringify(out));
    ok(out.oldState === 'completed,pending' && out.liveState === 'completed' && out.gone === 'p:completed' && out.goneState === 'pending' && out.alone === 'completed' && out.late === 'r:completed', 'revfix4 (P3): a status reaches the payment card of its transaction, and my request only when that can be its answer — ' + JSON.stringify(out));
  }
  {
    const page = stripCode(readFileSync(join(root, 'Spixi/Pages/Chat/SingleChatPage.xaml.cs'), 'utf8')), net = stripCode(readFileSync(join(root, 'Spixi/Network/StreamProcessor.cs'), 'utf8')), home = stripCode(readFileSync(join(root, 'Spixi/Pages/Home/HomePage.xaml.cs'), 'utf8'));
    const own = [net, home].flatMap((t) => t.split('\n').filter((l) => /global-friend-request-(connected|accepted)"/.test(l) && /addMessageWithType/.test(l)));
    const homeOwn = /addMessageWithType\(new byte\[\] \{ 1 \}, FriendMessageType\.standard, friend\.walletAddress, 0,/.test(home);
    ok(own.length === 3 && own.every((l) => l.includes('new byte[] { 1 }')) && homeOwn && /isReservedId\(message\.id\)/.test(net), 'revfix4 (C1): C# writes each "connected" line under id 01, and takes no message with a one-byte id — ' + own.length);
    const empty = /if \(message\.type == FriendMessageType\.standard\)\s*\{\s*if \(string\.IsNullOrEmpty\(message\.message\)\)/.test(page);
    const noTime = net.split('\n').filter((l) => /FriendMessageType\.(requestFunds|sentFunds), sender_address, 0, /.test(l));
    const mine = [['Spixi/Meta/Node.cs', /addMessageWithType\(requestId, FriendMessageType\.sentFunds, friend\.walletAddress, 0, tx\.getTxIdString\(\), true\);/], ['Spixi/Utils/SPayments.cs', /addMessageWithType\(null, FriendMessageType\.requestFunds, friend\.walletAddress, 0, amountStr, true\);/], ['Spixi/Pages/Home/HomePage.xaml.cs', /addMessageWithType\(null, FriendMessageType\.requestFunds, request_friend\.walletAddress, 0, amount, true\);/]].filter(([f, re]) => re.test(stripCode(readFileSync(join(root, f), 'utf8')))).length;
    ok(empty && mine === 3 && noTime.length === 4 && noTime.every((l) => /, 0, [^,]*\);\s*$/.test(l)), 'revfix4 (C2): C# draws no row for an empty text, and gives the payment rows, mine and theirs, no time of its own — ' + [empty, mine, noTime.length]);
  }
}
