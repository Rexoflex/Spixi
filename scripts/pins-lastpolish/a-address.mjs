/* The address sheet on the built pages (jsdom): Account, the page of a contact, Wallet. LIMITS: jsdom lays nothing out; sizes, colours and a
 * scanner that reads the code are in render.mjs (by hand). */
import { aKit } from '../pins-s11/a-kit.mjs';
export const ME = '4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUw2kL5AXKvvwg5yYbncdFa', PEER = '3qTzVn8bWcL5xKd2RmYpG7hFjE9sUaXw4NvBtC6eMkZrDyHgPfQ2LuJiSoT8VnWxK';
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
export default async function (h) {
  const { ok, sleep } = h, K = aKit(h), J = JSON.stringify;
  const row = (id, text, r) => ok(Object.values(r).every((v) => v === true), 'lastpolish (' + id + '): ' + text + ' — ' + J(r));
  const short = (a) => a.slice(0, 8) + ' … ' + a.slice(-8);
  const parts = (sh) => [...sh.querySelector('.c-addr').children].filter((n) => !n.hidden).map((n) => /c-(?:soft-sheet|addr)__(\w+)/.exec(n.className)[1]).join();
  const buttons = (sh) => [...sh.querySelectorAll('.c-soft-sheet__actions > .c-button')].map((b) => b.dataset.type + ':' + b.textContent).join();
  const spoken = (sh) => [sh.textContent, ...[sh, ...sh.querySelectorAll('*')].flatMap((n) => [n.getAttribute('aria-label') || '', n.title || ''])].join(' ');
  const s = await K.boot('settings.html', { wait: 900 });
  try {
    const { d, W } = s, S = W.Spixi, sheet = () => d.querySelector('.c-sheet--soft'), away = async () => { d.querySelector('.c-soft-sheet__close').click(); await sleep(450); };
    s.push('setAddress', ME); s.push('setNickname', 'Nora Lind'); await sleep(300);
    d.querySelector('.c-settings__row[data-setting-key="address"]').click();
    const a = sheet(), q = (sel) => a.querySelector(sel);
    row('A1', 'the row "My address" opens the sheet: photo, name, "Your Ixian address", the code of the bare address, the short address, one line, the safety line', {
      order: parts(a) === 'photo,name,sub,code,short,line,status,safe', name: q('h2').textContent === 'Nora Lind', sub: q('.c-soft-sheet__sub').textContent === 'Your Ixian address',
      label: a.getAttribute('aria-label') === 'Your Ixian address' && a.getAttribute('role') === 'dialog', code: q('.c-addr__code .c-qr').dataset.qrValue === ME + ':ixi',
      short: q('.c-addr__short').textContent === short(ME) && q('.c-addr__short').getAttribute('aria-label') === ME, whole: q('.c-addr__whole').hidden && q('.c-addr__whole').textContent === ME,
      noAmountRow: !/amount/i.test(spoken(a)), closeFirst: a.querySelector('button') === q('.c-soft-sheet__close') && q('.c-soft-sheet__close').getAttribute('aria-label') === 'Close' });
    q('.c-addr__short').focus(); q('.c-addr__short').click();
    const open = !q('.c-addr__whole').hidden && q('.c-addr__short').hidden && d.activeElement === q('.c-addr__whole');
    q('.c-addr__whole').click();
    const tapped = q('.c-addr__whole').hidden; q('.c-addr__short').click(); const stop = q('.c-addr__whole').tabIndex === 0; q('.c-addr__whole').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    row('A2', 'a tap on the short address shows all of it as text, a tap or Enter on that folds it again; the Tab key goes on from it', { open, tapped, stop, folded: q('.c-addr__whole').hidden && !q('.c-addr__short').hidden && d.activeElement === q('.c-addr__short'), text: q('.c-addr__whole').tagName === 'P' });
    const got = []; let answer = true; W.__spixiNativeCopy = (t) => { got.push(t); return Promise.resolve(answer); };
    d.execCommand = () => false;
    const copy = q('.c-soft-sheet__actions .c-button'), line = q('.c-addr__line'), idle = line.textContent;
    copy.click(); await sleep(60);
    const yes = { value: J(got) === J([ME]), word: copy.textContent === 'Copied', said: q('[role="status"]').textContent === 'Copied' };
    await sleep(1500); yes.back = copy.textContent === 'Copy' && q('[role="status"]').textContent === '';
    let seen = 0; line.scrollIntoView = () => { seen++; }; answer = false; copy.click(); await sleep(60);
    const no = { seen: seen === 1, word: copy.textContent === 'Copy', line: /^Couldn’t copy/.test(line.textContent) && line.dataset.state === 'fail', said: q('[role="status"]').textContent === line.textContent, whole: !q('.c-addr__whole').hidden };
    answer = true; copy.click(); await sleep(60); no.after = line.textContent === idle && !line.dataset.state;
    row('A3', 'Copy copies the whole address and says "Copied" only then; when it fails the line says so and the whole address is there to select', { ...yes, ...no });
    row('A4', 'an address opens one sheet at a time, and none without an address', { same: S.openAddressSheet({ address: PEER }) === a && d.querySelectorAll('.c-sheet--soft').length === 1, none: S.openAddressSheet({ address: ' ' }) === null });
    await away(); const gone = !sheet();
    const own = S.openAddressSheet({ address: ME, host: d.body, name: 'Nora Lind', onShare: (p) => got.push(J(p)) });
    const two = buttons(own); own.querySelectorAll('.c-soft-sheet__actions .c-button')[1].click();
    const shared = got.at(-1) === J({ address: ME, amount: null, value: ME + ':ixi' }); await away();
    const bare = S.openAddressSheet({ address: ME, host: d.body });
    row('A5', 'the round button closes the sheet; on a phone Copy and Share stand side by side, on a computer Copy alone; without name and photo the title is the headline', { gone, two: two === 'tonal:Copy,fill:Share', shared,
      alone: buttons(bare) === 'tonal:Copy', bare: parts(bare) === 'name,code,short,line,status,safe' && bare.querySelector('h2').textContent === 'Your Ixian address' });
    await away();
  } catch (e) { ok(false, 'lastpolish (A) threw: ' + e.message); } finally { s.close(); }
  const peer = async (nick) => {
    const c = await K.boot('contact_details.html', { wait: 900 });
    try {
      c.push('setAddress', PEER); c.push('setNickname', nick); c.push('setAvatar', PHOTO); await sleep(400);
      c.d.querySelector('.c-chat-info__addr-row').click();
      const sh = c.d.querySelector('.c-sheet--soft'), img = sh.querySelector('.c-soft-sheet__photo img');
      const r = { parts: parts(sh), title: sh.querySelector('h2').textContent, img: img ? img.getAttribute('src') : '', buttons: buttons(sh), your: /\byour\b/i.test(spoken(sh)) };
      c.W.Spixi.dismissTopOverlay(); await sleep(450);
      r.noShare = buttons(c.W.Spixi.openAddressSheet({ address: PEER, subject: 'peer', host: c.d.body, onShare() {} })) === 'tonal:Copy address';
      return r;
    } finally { c.close(); }
  };
  try {
    const mark = await peer('Mark Berg'), echo = await peer(PEER);
    row('A6', "a contact's sheet: photo and name, Copy alone also when a host wires a share, no safety line, nothing says \"your\"; a nickname that is the address is no name", {
      named: mark.parts === 'photo,name,sub,code,short,line,status' && mark.title === 'Mark Berg' && mark.img === PHOTO, buttons: mark.buttons === 'tonal:Copy address', noShare: mark.noShare, your: !mark.your,
      echo: echo.parts === 'name,code,short,line,status' && echo.title === 'Ixian address' });
  } catch (e) { ok(false, 'lastpolish (A6) threw: ' + e.message); }
}
