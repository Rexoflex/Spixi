/* Two answers of the chat page, in the BUILT page in jsdom.
 *   D1  a chat that opens has the caret in the field on a desktop only; on a phone the focus would raise the keyboard
 *   D2  a reaction is mine when C# says so in the push and only then; the page stores nothing about it
 * Breaks: breaks.mjs in this folder. */
import { uiKit } from '../pins-s8/ui-kit.mjs';
export default async function (h) {
  const { ok, sleep, root, readFileSync, join } = h, { boot } = uiKit(h), PEER = 'addrPeer', T = String(Math.floor(Date.now() / 1000) - 60), ID = 'a'.repeat(32);
  const row = (id, what, r) => ok(Object.values(r).every((v) => v === true), 'lean1 (' + id + '): ' + what + ' — ' + JSON.stringify(r));
  const open = async (mobile) => {
    const s = await boot('chat.html', { mobile, wait: 900 });
    for (const a of [['onChatScreenReady', PEER], ['setNickname', 'Ana'], ['setChatMode', '0', '0.00000000', '', 'False'], ['clearMessages', 'false'], ['addThem', ID, PEER, 'Ana', '', 'hello', T, 'True', 'True', 'True', 'False', 'False'], ['messagesDone'], ['onChatScreenLoaded']]) s.push(...a);
    await sleep(500); return s;
  };
  const desk = await open(false), phone = await open(true), field = (s) => s.d.querySelector('.c-composer__input');
  row('D1', 'the caret stands in the field of a chat that opens on a desktop only', { desktop: desk.d.documentElement.hasAttribute('data-desktop') && desk.d.activeElement === field(desk), phone: !phone.d.documentElement.hasAttribute('data-desktop') && phone.d.activeElement !== field(phone), keys: !field(phone).hasAttribute('inputmode') });
  const pill = () => phone.d.querySelector('#messages [aria-pressed]'), own = () => pill() && pill().getAttribute('aria-pressed');
  const says = async (mine) => { phone.push('addReactions', ID, 'like:1;', mine, ''); await sleep(60); return own(); };
  row('D2', 'a reaction is mine when the push says so, and only then', { none: await says('') === 'false', mine: await says('like;') === 'true', taken: await says('') === 'false', stored: !readFileSync(join(root, 'Spixi/Resources/Raw/html/chat.html'), 'utf8').includes("'spixi.likes"), page: desk.errs.concat(phone.errs).length === 0 });
  desk.dom.window.close(); phone.dom.window.close();
}
