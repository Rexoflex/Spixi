/* The shown name of a contact: one rule, realNick (src/components/avatar.js), at each place. The BUILT pages in jsdom. Breaks: breaks.mjs.
 *   N1 the rule: a name that a person can have comes back as it is (letters of many scripts, long, digits, emoji, 39 and 40 characters); no name is an address of 48, 49 or 65 characters, with a mark in front, behind blanks and
 *      unseen characters, the contact's own address, and a text with nothing to see; the texts with signs are the two lists of the C# test (names.mjs) · N2 a contact that calls himself by the address of somebody else: each place shows the short form of HIS address, or a word that names
 *      nobody, and no place holds a part of the other address · N3 the name "Mia Novak" stands at each place · N4 the address of somebody else, typed in a search of contacts, finds him alone; the words after a request that was sent name him
 *   N5 the payment of a contact with no name, or with a text that may not stand as one, keeps his address; two contacts with that text: neither; the payment of a stranger keeps the stranger's
 * LIMITS: the places are the list of places.mjs: a new place is not seen until it stands there; N6 looks in the source for the old test by hand (`x.name !== x.address`) and sees that form only. A name with one part that looks like an
 * address ("Mia 4rNv…") is a name. The same markup for each normal name as in another tree: compare.mjs, by hand. */
import { openPlaces } from './places.mjs';
import { NORMAL, NO_NAME, SIGNED_NAMES, SIGNED_ADDRESSES, OWN, A48, A65 } from './names.mjs';
export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join, sleep } = h, J = JSON.stringify;
  const row = (id, words, bad) => ok(!bad.length, 'scanfix (' + id + '): ' + words + (bad.length ? ' — ' + J(bad).slice(0, 900) : ''));
  const p = await openPlaces(h), S = p.home.W.Spixi, d = p.home.d;
  row('N1', 'a name stays as it is, an address is no name', [...[...NORMAL, ...SIGNED_NAMES].filter((n) => S.realNick(n, OWN) !== n), ...[...NO_NAME, ...SIGNED_ADDRESSES].filter((n) => S.realNick(n, OWN) !== ''), ...(SIGNED_NAMES.length === 11 && SIGNED_ADDRESSES.length === 8 ? [] : ['the lists of the C# test']), ...(S.realNick('room7', 'room7') === '' ? [] : ['the own id']), ...(NORMAL.some((n) => n.length === 39) && NORMAL.some((n) => n.length === 40) ? [] : ['the table'])]);
  {
    const bad = [], NOBODY = { 'send, review name': 'Address', 'known contact': 'This address is already in your contacts.View contact', 'chats list, a room': 'Trip', 'chats list, a reaction': 'Reacted', 'wallet row': 'Address', 'wallet sheet, head': 'Received' };
    for (const [name, from, to] of [[A65, A65.slice(0, 6), A65.slice(-6)], [A48.slice(0, 7) + '\u200B' + A48.slice(7), A48.slice(0, 6), A48.slice(-6)]]) {
      const seen = await p.read(name, OWN);
      for (const [place, { text, html }] of Object.entries(seen)) {
        if (html.includes(from) || html.includes(to) || text.includes(from) || text.includes(to)) bad.push([place, 'the other address', text.slice(0, 90)]);
        const want = name !== A65 && /^wallet/.test(place) ? '' : NOBODY[place]; if (want ? !text.includes(want) : !(text.includes(OWN.slice(0, 6)) && text.includes(OWN.slice(-6)))) bad.push([place, 'not his address', text.slice(0, 90)]);
      }
      if (Object.keys(seen).length < 32) bad.push(['places', Object.keys(seen).length]);
    }
    row('N2', 'a nickname with the address of somebody else shows nowhere', bad);
  }
  {
    const seen = await p.read('Mia Novak', OWN), bad = Object.entries(seen).filter(([k, v]) => !v.text.includes('Mia Novak') && k !== 'chat, messages').map(([k, v]) => [k, v.text.slice(0, 90)]);
    row('N3', 'a normal name stands at each place', bad.concat(p.errs()));
  }
  {
    const two = [{ name: A65, address: OWN }, { name: 'Bo', address: A65 }], bad = [];
    const list = { send: S.createWalletSend({ contacts: two, balance: null, fee: null, host: d.body, onQuote() {}, onSend() {} }), receive: S.createWalletReceive({ address: '1x', contacts: two, host: d.body, onSendRequest() {} }), contacts: S.createContactsPicker({ contacts: two, mode: 'browse', onSelect() {} }) };
    for (const [k, el] of Object.entries(list)) {
      d.body.append(el); const found = () => [...el.querySelectorAll('.c-contact-row__name, .c-contacts__name')].map((n) => n.textContent).filter((t) => t === 'Bo' || t.includes('…')).join();
      const all = found(); for (const i of el.querySelectorAll('input[type="search"], input')) { i.value = A65; i.dispatchEvent(new p.home.W.Event('input', { bubbles: true })); } await sleep(300);
      if (all.split(',').length !== 2 || found() !== 'Bo') bad.push([k, all, found()]); el.remove();
    }
    for (const [name, want] of [[A65, '3MWWFvdqD…SXvWzS'], ['Bo', 'Bo']]) {      // the words after a request that was sent to one contact
      let said = ''; const el = S.createWalletReceive({ address: '1x', contacts: [{ name, address: OWN }], host: d.body, onSendRequest: () => true, onRequestsSent: (t) => { said = t.text; } });
      d.body.append(el); el.querySelector('.c-wallet-receive__contact').click(); S.setRequestAmount(el, '5'); await sleep(60);
      for (const b of [...el.querySelectorAll('button')].filter((x) => /^(Next|Continue|Send request|Request 5 IXI)\b/.test(x.textContent.trim()))) b.click(); await sleep(200);
      if (!said.includes('sent to ' + want)) bad.push(['request', said.slice(-120)]); el.remove();
    }
    row('N4', 'a search for an address finds the contact of that address alone', bad);
  }
  {
    const s = p.home, now = String(Math.floor(Date.now() / 1000)), bad = [], put = async (id, who, sel) => { s.push('clearPaymentActivity', 'all'); s.push('addPaymentActivity', id, '1', who, now, '5', '0', 'true'); s.push('clearPaymentActivityDone'); const at = () => d.querySelector('#wallet-view .c-txlist-item[data-txid="' + id + '"]'); for (let i = 0; i < 100 && !at(); i++) await sleep(60); await sleep(200); const n = at(), t = n.querySelector('.c-txlist-item__name').textContent; n.click(); await sleep(120); const h2 = [...d.querySelectorAll('.c-txsheet')].pop(), all = h2.textContent; for (const x of d.querySelectorAll('.c-sheet')) x.remove(); return [t, all.includes(sel)]; };
    s.push('clearContacts'); s.push('addContact', OWN, OWN, '', 'false', '0', 'contact', ''); await sleep(120);
    const own = await put('p1', OWN, OWN), far = await put('p2', A48, A48);
    if (J(own) !== J(['3MWWFv…SXvWzS', true])) bad.push(own); if (J(far) !== J([A48.slice(0, 6) + '…' + A48.slice(-6), true])) bad.push(far);
    for (const nick of ['\u200B', OWN + '.', A65 + '.']) {
      s.push('clearContacts'); s.push('addContact', OWN, nick, '', 'false', '0', 'contact', ''); await sleep(120);
      const by = await put('p3', nick, OWN); if (J(by) !== J(['3MWWFv…SXvWzS', true])) bad.push([nick, by]);
      s.push('addContact', A48, nick, '', 'false', '0', 'contact', ''); await sleep(120);
      const two = await put('p4', nick, '…'); if (J(two) !== J(['Address', false])) bad.push([nick, 'two', two]);
    }
    s.push('clearContacts'); s.push('addContact', OWN, 'Mia', '', 'false', '0', 'contact', ''); await sleep(120);
    const mia = await put('p5', OWN, OWN), byName = await put('p6', 'Mia', OWN); if (J([mia, byName]) !== J([['3MWWFv…SXvWzS', true], ['Mia', true]])) bad.push([mia, byName]);
    row('N5', 'the address of a contact with no name, and of a stranger, stays in his payment', bad);
  }
  {
    const files = ['src/components', 'src/shells', 'src/bridge'].flatMap((f) => readdirSync(join(root, f)).filter((n) => /\.(js|html)$/.test(n) && !/iife/.test(n)).map((n) => f + '/' + n)), bad = [];
    for (const f of files) for (const m of h.stripCode(readFileSync(join(root, f), 'utf8')).matchAll(/\b(?:\w+\.)?(?:name|nick|nickname) !==? (?:\w+\.)?address\b/g)) bad.push(f + ': ' + m[0]);
    row('N6', 'no place compares a name with an address by hand', bad);
  }
  p.close();
}
