/* pages1: the shared words of the pins. NOT a pin module. The BUILT pages in jsdom (pins-s8/ui-kit.mjs), C#'s pushes, the verbs that go out. */
import { uiKit } from '../pins-s8/ui-kit.mjs';
const CH = 'AbCdEfGhJkLmNpQrStUvWxYz23456789aBcDeFgHjKm';
/* an address of the right shape, another one for each number */
export const addr = (i) => '4' + CH.slice(i % 20) + CH.slice(0, i % 20) + String(i % 9 + 1);
export function pageKit(h) {
  const { ok, sleep } = h, { boot } = uiKit(h), NOW = Math.floor(Date.now() / 1000);
  const row = (id, what, o) => ok(Object.values(o).every((v) => v === true), 'pages1 (' + id + '): ' + what + ' — ' + JSON.stringify(o));
  const seen = (s, sel, root) => [...(root || s.d).querySelectorAll(sel)].find((n) => !n.closest('[hidden]'));
  const named = (s, text, root) => [...(root || s.d).querySelectorAll('button, [role="button"]')].find((n) => !n.closest('[hidden]') && (n.getAttribute('aria-label') === text || n.textContent.trim() === text));
  /* a key or a pointer before the click, as the engines give it */
  const by = (s, how, el) => {
    if (how === 'key') s.d.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    else { const e = new s.W.Event('pointerdown', { bubbles: true }); e.pointerType = how; el.dispatchEvent(e); }
    el.focus(); el.click();
  };
  const home = async (o = {}) => {
    const s = await boot('index.html', { mobile: !o.desktop });
    s.push('setCaps', 'composeSend,hints,updateHelp,hintHelp,sharedMedia');
    s.push('setAddress', addr(19));
    s.push('setBalance', '12345.12345678', '10', 'Me');
    s.push('clearChats');
    for (let i = 0; i < 4; i++) s.push('addChat', addr(i), 'Person ' + i, String(NOW - i * 60), '', 'true', 'words ' + i, 'text', '0', '', 'False', '', '', 'False');
    for (const a of o.chats || []) s.push('addChat', ...a);
    s.push('clearChatsDone'); s.push('clearContacts');
    for (let i = 0; i < 4; i++) s.push('addContact', addr(i), 'Person ' + i, '', 'true', '0', 'friend', '');
    await sleep(400);
    s.sent.length = 0;
    return s;
  };
  return { boot, home, row, seen, named, by, NOW, sleep, addr };
}
