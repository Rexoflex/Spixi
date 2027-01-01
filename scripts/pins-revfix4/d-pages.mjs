/* revfix4: the payment sheet, the account name, one notification. The BUILT pages in jsdom; the C# and language files as text. Breaks: breaks.mjs.
 *   W1 the payment sheet on the phone gives no address row and no Copy for a text that is a contact's nickname in the form of an address, also
 *      when one contact alone has it; a true address, and a contact's own address by its nickname, stand there as before; a search by the pasted text finds the row
 *   A1 the account name: A → B → A sends both names, and the way out carries nothing more; the same name sends nothing
 *   T1 the notification of a payment message has its own neutral text in 14 languages, and Node.cs does not read the old one.
 * LIMITS: before the contacts are loaded the page cannot know that a text is a nickname. T1 is a source check; C# is not compiled here. */
import { aKit } from '../pins-s11/a-kit.mjs';
export default async function (h) {
  const { ok, root, sleep, readFileSync, readdirSync, join } = h, K = aKit(h);
  const FAKE = '3'.repeat(20) + '4Fs' + '5'.repeat(22), TRUE = '3X7kq9PmWvR2tYb8NcLd4Hs6ZuJf5gAe1oQi9KxM2yTr4UoPb7VnDc3LhS8FwEjGq', OWN = 'zz' + TRUE.slice(2);
  {
    const s = await K.boot('index.html'); s.push('selectTab', 'tab2'); await sleep(100);
    const t = String(Math.floor(Date.now() / 1000) - 3600);
    s.push('clearContacts'); s.push('addContact', OWN, FAKE, '', 'false', '0', 'contact', ''); s.push('addContact', 'q' + TRUE.slice(1), 'Bob', '', 'false', '0', 'contact', '');
    s.push('clearPaymentActivity', 'all');
    for (const [id, who, dir] of [['fake', FAKE, '1'], ['fakeOut', FAKE, '0'], ['true', TRUE, '1'], ['bob', 'Bob', '1']]) s.push('addPaymentActivity', id, dir, who, t, '5', '', 'true');
    s.push('clearPaymentActivityDone'); await sleep(250);
    const sheet = async (id) => { for (const x of s.d.querySelectorAll('.c-sheet')) x.remove(); s.d.querySelector('#wallet-scroll .c-txlist-item[data-txid="' + id + '"]').click(); await sleep(80); const all = s.d.querySelector('.c-sheet'), e = [...all.querySelectorAll('.c-txsheet__row--copy')].find((x) => x.getAttribute('aria-label') === 'Copy, Address'), text = all.outerHTML; return [e ? e.title : 'none', text.includes(FAKE), text.includes(OWN)].join(); };
    const out = { fake: await sheet('fake'), fakeOut: await sheet('fakeOut'), true: await sheet('true'), bob: await sheet('bob') };
    const row = s.d.querySelector('#wallet-scroll .c-txlist-item[data-txid="fake"] .c-txlist-item__name').textContent === 'Address';
    const box = s.d.querySelector('#tab2 .c-search__input, #wallet-scroll .c-search__input, .c-wallettools .c-search__input, [data-tab="tab2"] input[type="search"]') || [...s.d.querySelectorAll('input[type="search"], .c-search input')].find((i) => i.closest('#wallet-scroll, .c-wallettools, #view-wallet'));
    let found = 'no field'; if (box) { box.value = FAKE; box.dispatchEvent(new s.W.Event('input', { bubbles: true })); await sleep(400); found = [...s.d.querySelectorAll('#wallet-scroll .c-txlist-item')].map((n) => n.dataset.txid).sort().join(); }
    s.close();
    ok(out.fake === 'none,false,false' && out.fakeOut === 'none,false,false' && out.true === TRUE + ',false,false' && out.bob === 'q' + TRUE.slice(1) + ',false,false' && row && found === 'fake,fakeOut', 'revfix4 (W1): the payment sheet gives no address for a nickname in the form of one; a true address stands there — ' + JSON.stringify([out, row, found]));
  }
  {
    const boot = async () => { const s = await K.boot('settings.html'); s.push('setCaps', 'settingsApply,backupInline'); s.push('setNickname', 'Anna'); await sleep(200); return s; };
    const rename = async (s, to) => { const b = s.d.querySelector('.c-settings__name-edit, .c-settings__name button, button.c-settings__name, .c-settings__namebtn') || [...s.d.querySelectorAll('button')].find((x) => /name/i.test(x.getAttribute('aria-label') || '')); b.click(); await sleep(60); const i = [...s.d.querySelectorAll('input')].find((x) => x.offsetParent !== undefined && x.value === (s.now || 'Anna')); i.value = to; i.dispatchEvent(new s.W.Event('input', { bubbles: true })); i.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); s.now = to; await sleep(120); };
    const names = (s) => s.sent.filter((c) => /^ixian:(apply|save|landtab)/.test(c));
    let s = await boot(); await rename(s, 'Berta'); await rename(s, 'Anna'); await sleep(1200);
    [...s.d.querySelectorAll('#settings-nav .c-bottomnav__item')].find((n) => n.dataset.id === 'chats').click(); await sleep(200); const back = names(s); s.close();
    s = await boot(); await rename(s, 'Berta'); s.push('onRepresented'); await sleep(100); await rename(s, 'Anna'); const parked = names(s); s.close();
    s = await boot(); await rename(s, 'Berta'); await rename(s, 'Berta'); const same = names(s); s.close();
    ok(back.join() === 'ixian:apply:Berta,ixian:apply:Anna,ixian:landtab:chats' && parked.join() === 'ixian:apply:Berta,ixian:apply:Anna' && same.join() === 'ixian:apply:Berta', 'revfix4 (A1): a rename back to the first name is sent too — ' + JSON.stringify([back, parked, same]));
  }
  {
    const dir = join(root, 'Spixi/Resources/Raw/lang'), files = readdirSync(dir).filter((f) => /^[a-z]{2}-[a-z]{2}\.txt$/.test(f)), bad = [];
    const val = (t, k) => { const m = new RegExp('^' + k + ' = (.*)$', 'gm'), all = [...t.matchAll(m)]; return all.length === 1 ? all[0][1].trim() : null; };
    for (const f of files) {
      const t = readFileSync(join(dir, f), 'utf8'), v = val(t, 'notification-payment-message');
      const claims = ['chat-payment-received', 'chat-payment-sent', 'index-excerpt-payment-received', 'index-excerpt-payment-sent', 'notification-new-message', 'notification-payment-request'].map((k) => (val(t, k) || '').toLowerCase());
      if (!v || claims.includes(v.toLowerCase()) || val(t, 'notification-payment-received') !== null || (f !== 'en-us.txt' && v === 'New payment message')) bad.push(f);
    }
    const node = readFileSync(join(root, 'Spixi/Meta/Node.cs'), 'utf8'), line = node.split('\n').filter((l) => /case FriendMessageType\.sentFunds: key = /.test(l));
    ok(files.length === 14 && !bad.length && line.length === 1 && line[0].includes('key = "notification-payment-message"; fallback = "New payment message"; break;') && !node.includes('notification-payment-received'), 'revfix4 (T1): a payment message is announced as a message, in 14 languages — ' + JSON.stringify([files.length, bad]));
  }
}
