/* The details of a payment (jsdom): the sheet of Wallet on the built home page, and the page of a payment, which shows the same card. LIMITS: as in
 * a-address.mjs. The motion of "See details" is held by pins-smooth1/a-motion.mjs and, frame by frame, by pins-smooth1/frames.mjs (by hand). */
import { aKit } from '../pins-s11/a-kit.mjs';
import { PEER } from './a-address.mjs';
const PHOTO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const ID = '6276945-dtF5wbngiPc43jbAbDpXyZ9QwErTyAbC';
export default async function (h) {
  const { ok, sleep } = h, K = aKit(h), J = JSON.stringify, icons = h.readFileSync(h.join(h.root, 'src/components/icons.js'), 'utf8');
  const way = (x, glyph) => new RegExp('"' + glyph + '":\\{[^}]*?d=\\\\"([^"\\\\]+)').exec(icons)[1] === x.querySelector('.c-txsheet__way path').getAttribute('d');
  const row = (id, text, r) => ok(Object.values(r).every((v) => v === true), 'lastpolish (' + id + '): ' + text + ' — ' + J(r));
  const lines = (card) => [...card.querySelectorAll('.c-txsheet__row')].map((n) => n.textContent.trim());
  const FEE = 'Fee0.03 IXI', ADDR = 'Address3qTzVn8b…8VnWxK', TXID = 'Transaction ID627694…wErTyAbC', OUT = 'View on ixiscope';
  const s = await K.boot('index.html', { wait: 900 });
  try {
    const { d, W } = s, S = W.Spixi, sent = [];
    const open = (tx, o = {}) => S.openTxSheet({ tx: { name: 'Mark Berg', address: PEER, direction: 'out', status: 'confirmed', amount: '-1.00', fiat: '-$0.02', fee: '0.03 IXI', timeText: 'Today, 22:18', txid: ID, avatar: PHOTO, ...tx }, host: d.body, onExplorer: (t) => sent.push(t.txid), ...o });
    const a = open({}), q = (sel) => a.querySelector(sel), det = q('.c-txsheet__details'), tog = q('.c-txsheet__disclose');
    row('B1', 'the head: photo with an arrow, "Sent to", the name, the amount with the minus of the list and its unit, the value', { photo: q('.c-txsheet__face .c-avatar img')?.getAttribute('src') === PHOTO && way(a, 'arrow-up-right'), type: q('.c-txsheet__amount').dataset.type === 'sent' && q('.c-txsheet__amount').dataset.long === undefined && (() => { const x = open({ amount: '-1,234,567.5' }), long = x.querySelector('.c-txsheet__amount').dataset.long === ''; x.remove(); return long; })(), sub: q('.c-soft-sheet__sub').textContent === 'Sent to', name: q('h2').textContent === 'Mark Berg',
      amount: q('.c-txsheet__amount').textContent === '\u22121.00 IXI', fiat: q('.c-txsheet__fiat').textContent === '\u2212$0.02', label: a.getAttribute('aria-label') === 'Transaction details', close: a.querySelector('button').className === 'c-soft-sheet__close' && ![...a.querySelectorAll('.c-button')].some((b) => b.textContent === 'Close') });
    const shut = det.hidden && tog.getAttribute('aria-expanded') === 'false' && tog.getAttribute('aria-controls') === det.id && tog.textContent === 'See details';
    tog.click();
    row('B2', 'one card: Status and Date, and behind "See details" the fee, the address, the id and ixiscope, above the row that opens them', { rows: J(lines(a)) === J(['StatusConfirmed', 'DateToday, 22:18', FEE, ADDR, TXID, OUT, 'Hide details']), shut, opened: !det.hidden && tog.getAttribute('aria-expanded') === 'true', above: det.nextElementSibling === tog, inside: [...det.children].map((n) => n.textContent).join() === [FEE, ADDR, TXID, OUT].join() });
    const got = []; let answer = true; W.__spixiNativeCopy = (t) => { got.push(t); return Promise.resolve(answer); }; d.execCommand = () => false;
    const [ra, ri] = a.querySelectorAll('.c-txsheet__row--copy'), rest = ra.textContent;
    ra.click(); ri.click(); await sleep(60);
    const r3 = { whole: J(got) === J([PEER, ID]), says: ra.textContent === 'AddressCopied' && ra.getAttribute('aria-label') === 'Copied' && a.querySelector('[role="status"]').textContent === 'Copied', title: ra.title === PEER && ri.title === ID };
    await sleep(1500); r3.back = ra.textContent === rest && ra.getAttribute('aria-label') === 'Copy, Address' && ri.getAttribute('aria-label') === 'Copy, Transaction ID';
    answer = false; ra.click(); await sleep(60); r3.no = ra.textContent === rest && ra.dataset.copied === undefined && ra.nextElementSibling.textContent === 'Couldn’t copy' + PEER && a.querySelector('[role="status"]').textContent === 'Couldn’t copy';
    answer = true; ra.click(); await sleep(60); r3.after = !a.querySelector('.c-txsheet__whole');
    row('B3', 'a tap on the address or the id copies the whole value; the row says "Copied" only when the copy worked; when it failed the whole value stands under the row', r3);
    const out = [...det.children].at(-1); out.click(); out.click(); await sleep(450);
    row('B4', '"View on ixiscope" opens the payment one time and closes the sheet', { once: J(sent) === J([ID]), gone: !d.querySelector('.c-sheet--soft') });
    const shutter = open({}); shutter.querySelector('.c-soft-sheet__close').click(); await sleep(450); const closes = !d.querySelector('.c-sheet--soft');
    const state = (st) => { const x = open({ status: st, amount: '1' }), n = x.querySelector('.c-txsheet__row[data-status]'); return [n.dataset.status, n.textContent, x.querySelector('.c-txsheet__amount').dataset.type, x.querySelectorAll('.c-txsheet__row[data-status]').length].join(); };
    const back = open({ direction: 'in', amount: '+25.00', fee: '', fiat: '' });
    row('B5', 'the round button closes the sheet; each state has its word one time; a received payment says "Received from" and has no fee row when there is no fee', { closes, pending: state('pending') === 'pending,StatusPending,pending,1', failed: state('failed') === 'failed,StatusFailed,failed,1', unknown: state('odd') === 'unknown,StatusUnknown,unknown,1',
      way: way(back, 'arrow-down-left'), received: back.querySelector('.c-soft-sheet__sub').textContent === 'Received from' && back.querySelector('.c-txsheet__amount').dataset.type === 'received' && !lines(back).some((t) => /^Fee/.test(t)) && !back.querySelector('.c-txsheet__fiat') });
    const mask = open({ name: '••••••', address: '', amount: '••••••', fiat: '', fee: '0.03 IXI' }), bare = open({ name: '', address: '', txid: '' }, { onExplorer: null }), noFee = open({ fee: '' });
    row('B6', 'with hidden amounts: "Sent", the mask without a unit, the state, the date and the id, never a fee; nothing behind it, no "See details"', { text: J(lines(mask)) === J(['StatusConfirmed', 'DateToday, 22:18', TXID, OUT, 'See details']), head: mask.querySelector('.c-txsheet__head').textContent === 'Sent••••••' && !mask.querySelector('.c-avatar'),
      nothing: J(lines(open({ name: '', address: '', txid: '', fee: '' }, { onExplorer: null }))) === J(['StatusConfirmed', 'DateToday, 22:18']), fee: J(lines(bare)) === J(['StatusConfirmed', 'DateToday, 22:18', FEE, 'See details']) && !lines(noFee).includes(FEE) });
    for (const x of d.querySelectorAll('.c-sheet, .c-scrim')) x.remove();
    s.push('clearContacts'); s.push('addContact', PEER, 'Mark Berg', '', 'false', '0', 'contact', ''); s.push('clearPaymentActivity', 'all'); s.push('addPaymentActivity', ID, '0', 'Mark Berg', '1798720000', '12.5', '3.1', 'true'); s.push('clearPaymentActivityDone'); await sleep(300);
    const tap = async (hide) => { s.push('setHideBalance', hide); await sleep(200); d.querySelector('#wallet-scroll .c-txlist-item').click(); await sleep(80); const x = [...d.querySelectorAll('.c-sheet--soft')].pop(), t = [x.textContent, ...[...x.querySelectorAll('*')].flatMap((n) => [n.title || '', n.getAttribute('aria-label') || ''])].join(' '); for (const n of d.querySelectorAll('.c-sheet, .c-scrim')) n.remove(); return t; };
    const seen = await tap('False'), hidden = await tap('True');
    row('B7', 'through the page: a tap on a payment opens it; with the balance hidden the sheet holds no name, no address, no amount and no value', { seen: seen.includes('Mark Berg') && seen.includes('12.5') && seen.includes(PEER), hidden: hidden.includes('••••••') && !/Mark|12\.5|3\.1|3qTz/.test(hidden) });
  } catch (e) { ok(false, 'lastpolish (B) threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } finally { s.close(); }
  const p = await K.boot('wallet_sent.html', { wait: 900, desktop: true });
  try {
    const { d } = p, card = () => d.querySelector('.tx-cap .c-txsheet'), put = (hide) => { p.push('setHideBalance', hide); p.push('clearEntries'); p.push('addEntry', PEER, 'Mark Berg', '', '1.5', '0.5', 'Today', 'send', 'true'); p.push('setData', '1.5', '0.03', 'Today', ID, 'true'); };
    put('True'); await sleep(200);
    const eye = d.querySelector('.tx-reveal'), m = { eye: !!eye && eye.previousElementSibling.className === 'c-txsheet__head' && eye.nextElementSibling.className === 'c-txsheet__card', text: J(lines(card())) === J(['StatusConfirmed', 'DateToday', TXID, OUT]) && !/Mark|1\.5|0\.0?[35]|3qTz/.test(card().textContent) };
    eye.querySelector('button').click(); await sleep(100);
    row('B8', 'the page of a payment shows the same card with the details open, and nothing of the sheet around it; "Show amounts" stands between the head and the card', { ...m, open: J(lines(card())) === J(['StatusConfirmed', 'DateToday', FEE, ADDR, TXID, OUT]) && !card().querySelector('[hidden]'),
      noSheet: !d.querySelector('.tx-cap .c-soft-sheet__close, .tx-cap .c-soft-sheet__field, .tx-cap .c-sheet'), noEye: !d.querySelector('.tx-reveal'), verb: (() => { card().querySelector('.c-txsheet__details').lastElementChild.click(); return p.sent.includes('ixian:viewexplorer'); })() });
  } catch (e) { ok(false, 'lastpolish (B8) threw: ' + e.message); } finally { p.close(); }
}
