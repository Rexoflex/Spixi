/* ==== feefix a — the other side and the fee of a payment on the BUILT wallet page (index.html in jsdom, phone → the in-page sheet) ====
 *   W1  two contacts with ONE name: each payment has the photo, the name and the address of its own contact, in the row and in the sheet,
 *       and a search for one address finds that payment alone; the fee stands in its own row.
 *   W2  hidden amounts: no name, address, fee, amount or photo in the rows, nor in a sheet, also for rows that come while hidden and for a
 *       flip in the middle of a push; shown again, all of it is back.
 *   W3  a push with seven arguments (an older app): the contact by a name that ONE contact has, else no address; no fee row.
 *   W4  a payment whose address is no contact, a contact that is not in the page's list yet, a contact with no name of its own, a received
 *       payment; and a nickname that is the true address of a stranger takes nothing away from the stranger's own payment.
 *   W5  a text with an underscore is no address.
 *   W6  the time of the start block reaches the sheet "Missing a payment?" as `scan.since`; absent, empty or no number = 0. The sheet
 *       names the day, or no day; before the first report it has no card.
 *   W7  a tab without a view here is refused: the page stays as it is, with one view shown; the head sets the theme alone.
 * LIMITS: jsdom has no layout (what the eye sees is the walk). DELIBERATE BREAKS: scripts/pins-feefix/breaks.mjs. */
import { aKit } from '../pins-s11/a-kit.mjs';
export default async function (h) {
  const { ok, sleep } = h, J = JSON.stringify, K = aKit(h);
  const row = (id, what, bad) => ok(bad.length === 0, 'feefix (' + id + '): ' + what + ' — ' + J(bad));
  const PNG = (c) => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk' + c + 'wAAAABJRU5ErkJggg==';
  const A = '3X7kq9PmWvR2tYb8NcLd4Hs6ZuJf5gAe1oQi9KxM2yTr4UoPb7VnDc3LhS8FwEjGq', B = '2Bv8nQm4KfLp6WsR9tYc3XhJ7dZa5GuE1oNi8Vb2Mq4Rk7TyPw3Lc6Sx9Hf5Dj1Az';
  const C = '4Zp8nQm4KfLp6WsR9tYc3XhJ7dZa5GuE1oNi8Vb2Mq4Rk7TyPw3Lc6Sx9Hf5Dj1Bb', D = '5Yp8nQm4KfLp6WsR9tYc3XhJ7dZa5GuE1oNi8Vb2Mq4Rk7TyPw3Lc6Sx9Hf5Dj1Cc';
  const cut = (a) => a.slice(0, 6) + '…' + a.slice(-6), T = String(Math.floor(Date.now() / 1000) - 600);
  /* the call of the sheet, seen before it opens, and the payments that the page gives to its list */
  const SPY = '<script>(function(){var S=window.Spixi,o=S.openMissingTxSheet,l=S.renderWalletTxList;S.openMissingTxSheet=function(a){window.__scan=a.scan;return o(a);};S.renderWalletTxList=function(e,m,p){window.__txs=m.txs;return l(e,m,p);};})();</script>';
  const s = await K.boot('index.html', { html: (t) => { const i = t.lastIndexOf('<script>', t.indexOf('} = window.Spixi;')); return t.slice(0, i) + SPY + t.slice(i); } });
  try {
    const { d, W, push } = s;
    push('selectTab', 'tab2');
    const people = async (...rows) => { push('clearContacts'); for (const [a, n, p, g] of rows) push('addContact', a, n, p || '', 'false', '0', 'contact', g || ''); await sleep(120); };
    const pay = async (...rows) => { push('clearPaymentActivity', 'all'); for (const r of rows) push('addPaymentActivity', ...r); push('clearPaymentActivityDone'); await sleep(200); };
    const at = (id) => d.querySelector('#wallet-view .c-txlist-item[data-txid="' + id + '"]');
    const face = (id) => { const n = at(id), i = n && n.querySelector('.c-avatar > img'); return !n ? null : [n.querySelector('.c-txlist-item__name').textContent, i ? i.getAttribute('src') : n.querySelector('.c-avatar') ? 'no photo' : 'wallet']; };
    const sheet = async (id) => {
      at(id).click(); await sleep(120);
      const x = [...d.querySelectorAll('.c-txsheet')].pop(), q = (c) => { const e = x && x.querySelector(c); return e ? e.textContent : ''; }, img = x && x.querySelector('.c-txsheet__head img');
      const line = (label) => x && [...x.querySelectorAll('.c-txsheet__row')].find((n) => n.querySelector('.c-txsheet__rowlabel')?.textContent === label), fee = line('Fee'), addr = line('Address');   // the row of the address holds all of it in its title
      const out = { who: q('.c-soft-sheet__name'), address: addr ? addr.title : '', fee: fee ? fee.querySelector('.c-txsheet__rowvalue').textContent : '', amount: q('.c-txsheet__amountvalue'), photo: img ? img.getAttribute('src') : '', html: x ? x.outerHTML : '' };
      for (const e of d.querySelectorAll('.c-sheet')) e.remove();
      return out;
    };
    const is = (bad, id, got, want) => { for (const k of Object.keys(want)) if (J(got[k]) !== J(want[k])) bad.push([id, k, got[k]]); };
    const SENT = (id, name, address) => [id, '0', name, T, '4321.25000000', '77.66', 'true', address, '0.03'];
    const P1 = PNG('M9QDw'), P2 = PNG('YPhfD');

    let bad = [];
    await people([A, 'Sam', P1], [B, 'Sam', P2]);
    await pay(SENT('t1', 'Sam', A), SENT('t2', 'Sam', B));
    if (J([face('t1'), face('t2')]) !== J([['Sam', P1], ['Sam', P2]])) bad.push(face('t1'), face('t2'));
    is(bad, 't1', await sheet('t1'), { who: 'Sam', address: A, fee: '0.03 IXI', amount: '\u22124,321.25', photo: P1 });
    is(bad, 't2', await sheet('t2'), { who: 'Sam', address: B, fee: '0.03 IXI', amount: '\u22124,321.25', photo: P2 });
    const box = d.querySelector('#wallet-view input'), find = async (v) => { box.value = v; box.dispatchEvent(new W.Event('input', { bubbles: true })); await sleep(250); };
    await find(B);
    if (at('t1') || !at('t2')) bad.push('search');
    await find('');
    row('W1', 'two contacts with one name: each payment has its own photo, name and address, and its fee', bad);

    bad = [];
    const SECRET = [A, B, cut(A), cut(B), 'Sam', '0.03', '4,321', '77.66', P1, P2], look = async (what) => {
      const txt = [...d.querySelectorAll('#wallet-view .c-txlist-item')].map((n) => n.outerHTML).join('') + (await sheet('t1')).html + (await sheet('t2')).html;
      for (const x of SECRET) if (txt.includes(x)) bad.push([what, x]);
      /* the page itself hands over neither: the sheet has a mask of its own, so what it shows does not tell */
      if (W.__txs.length !== 2 || W.__txs.some((t) => t.fee || t.address || t.fiat)) bad.push([what, 'given to the list']);
      W.__txs = null;
    };
    push('setHideBalance', 'True'); await sleep(150); await look('hidden');
    await pay(SENT('t1', 'Sam', A), SENT('t2', 'Sam', B)); await look('pushed while hidden');
    await find(B); if (at('t1') || at('t2')) bad.push('a search finds a hidden address'); await find('');
    push('setHideBalance', 'False'); await sleep(150);
    push('clearPaymentActivity', 'all'); push('addPaymentActivity', ...SENT('t1', 'Sam', A)); push('setHideBalance', 'True'); push('addPaymentActivity', ...SENT('t2', 'Sam', B)); push('clearPaymentActivityDone'); await sleep(200);
    await look('a flip in the middle of a push');
    push('setHideBalance', 'False'); await sleep(150);
    if (W.__txs.length !== 2 || !W.__txs.every((t) => t.fee && t.address)) bad.push('shown again, given to the list');
    is(bad, 'shown again', await sheet('t2'), { who: 'Sam', address: B, fee: '0.03 IXI', amount: '\u22124,321.25', photo: P2 });
    row('W2', 'with hidden amounts no name, address, fee, amount or photo is on the page', bad);

    bad = [];
    const OLD = (id, name) => [id, '0', name, T, '1.00000000', '', 'true'];
    await pay(OLD('o1', 'Sam'), OLD('o2', A));
    is(bad, 'o1', await sheet('o1'), { address: '', fee: '', photo: '' });
    is(bad, 'o2', await sheet('o2'), { who: 'Sam', address: A, fee: '', photo: P1 });
    await people([A, 'Sam', P1], [B, 'Bo', P2]);
    is(bad, 'one Sam', await sheet('o1'), { who: 'Sam', address: A, fee: '', photo: P1 });
    row('W3', 'a push with seven arguments works as it did, with no fee', bad);

    bad = [];
    await people([A, 'Sam', P1], [B, B, P2], [C, A, '']);   // B has no name of its own; the nickname of C is the address of A
    await pay(SENT('n1', D, D), SENT('n2', 'Eva', D), SENT('n3', B, B), SENT('n4', 'Sam', A), SENT('n5', A, C), ['n6', '1', 'Sam', T, '2.00000000', '', 'true', A, '']);
    if (J(face('n1')) !== J([cut(D), 'wallet'])) bad.push(['stranger', face('n1')]);
    if (J(face('n2')) !== J(['Eva', 'no photo'])) bad.push(['not in the list yet', face('n2')]);
    if (J(face('n3')) !== J([cut(B), P2])) bad.push(['no name', face('n3')]);
    if (J(face('n5')) !== J([cut(C), 'no photo'])) bad.push(['the name is an address', face('n5')]);
    is(bad, 'n1', await sheet('n1'), { who: cut(D), address: D, fee: '0.03 IXI' });
    is(bad, 'n2', await sheet('n2'), { who: 'Eva', address: D, fee: '0.03 IXI' });
    is(bad, 'n3', await sheet('n3'), { who: cut(B), address: B, photo: P2 });
    is(bad, 'n4', await sheet('n4'), { who: 'Sam', address: A, photo: P1 });
    is(bad, 'n5', await sheet('n5'), { who: cut(C), address: C, photo: '' });
    is(bad, 'n6', await sheet('n6'), { who: 'Sam', address: A, fee: '', amount: '+2' });
    row('W4', 'the address decides: a stranger, a contact without a name or not in the list yet, a received payment', bad);

    bad = [];
    const U = A.slice(0, 30) + '_' + A.slice(31);
    await people();
    await pay(OLD('u1', U), OLD('u2', A));
    is(bad, 'u1', await sheet('u1'), { address: '' });
    is(bad, 'u2', await sheet('u2'), { address: A });
    row('W5', 'a text with an underscore is no address', bad);

    bad = [];
    const missing = async () => { d.querySelector('#wallet-view .c-wallet-misstx').click(); await sleep(60); const c = [...d.querySelectorAll('.c-misstx')].pop().querySelector('.c-misstx__card'), out = c && [c.dataset.state, c.querySelector('.c-misstx__head').textContent]; for (const e of d.querySelectorAll('.c-sheet')) e.remove(); return out; };
    if (await missing() !== null) bad.push('before the first report');
    for (const [since, head] of [['1780311600', 'Checked from June 1, 2026 until now'], ['0', 'Checked until now']]) { push('setScanProgress', '6500000', '6500000', '5967100', '0', since); await sleep(60); const got = await missing(); if (J(got) !== J(['done', head])) bad.push([since, got]); }
    for (const [args, want] of [[['1780311600'], 1780311600], [['0'], 0], [[], 0], [[''], 0], [['soon'], 0]]) {
      W.__scan = null; push('setScanProgress', '5967100', '6500000', '5967100', '0', ...args); await sleep(60);
      d.querySelector('#wallet-scroll .c-scanprog__row').click(); await sleep(60);
      for (const e of d.querySelectorAll('.c-sheet')) e.remove();
      if (!W.__scan || W.__scan.since !== want || W.__scan.state !== 'scanning') bad.push([args, W.__scan]);
    }
    row('W6', 'the sheet about a missing payment gets the time of the start block, or 0', bad);

    bad = [];
    const views = () => [...d.querySelectorAll('body > .view')].filter((v) => !v.hidden).map((v) => v.id).join(), lit = () => [...d.querySelectorAll('.c-bottomnav__item[aria-current]')].map((n) => n.dataset.id).join();
    for (const t of ['tab4', 'account', 'tab9', '', 'constructor']) { push('selectTab', t); await sleep(40); if (views() !== 'wallet-view' || lit() !== 'wallet') bad.push([t, views(), lit()]); }
    for (const [t, v] of [['tab1', 'chats-view'], ['tab3', 'apps-view'], ['tab2', 'wallet-view']]) { push('selectTab', t); await sleep(40); if (views() !== v) bad.push([t, views()]); }
    if (d.querySelectorAll('body > .view').length !== 3) bad.push('views');
    if (d.documentElement.dataset.theme !== 'light') bad.push(['theme', d.documentElement.dataset.theme]);
    if (!K.noErr(s.errs)) bad.push(s.errs);
    row('W7', 'a tab without a view here is refused, and one view is always shown', bad);
  } finally { s.close(); }
}
