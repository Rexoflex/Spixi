/* The limits of the text size, the numbers on the chips of the chats list, the read of a picked file. The BUILT pages in jsdom. Breaks: breaks.mjs.
 *   T1 one pair of limits: the slider goes from 12 to 24, a stored 1.5 opens as 24, its name for a screen reader is "24 px", the preview has it, 24 is stored as 1.5; a stored value outside comes in; the head script of chat.html, which
 *      runs before the bundle, has the same two numbers · T2 two fingers in a chat end at the same limits, and the chat stores the size · U1 the number on "Unread", "Groups" and "Agents" = the rows that the list behind it marks as
 *      unread, muted ones too; the number on the tab has no muted chat · R1 the two file picks read the whole stream (AuditRules.readAll; its parts run in scripts/csh, ScanfixTests.cs)
 * LIMITS: jsdom has no layout (the width of 360 px: looks.mjs, by hand); R1 reads the source text of two methods. */
import { b2Kit } from '../pins-s9/b2-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, sleep, stripCode } = h, J = JSON.stringify, K = b2Kit(h);
  const row = (id, words, got, want) => ok(J(got) === J(want), 'scanfix (' + id + '): ' + words + ' — ' + J(got));
  const home = await K.boot('index.html'), S = home.W.Spixi, d = home.d;
  {
    let kept = null; const open = (scale) => { const el = S.createChatAppearance({ textScale: scale, onTextScale: (v) => { kept = v; } }); d.body.append(el); const r = el.querySelector('.c-settings-appearance__size input[type="range"]'); return { el, r, seen: () => [r.min, r.max, r.value, r.getAttribute('aria-valuetext'), el.querySelector('.c-settings-appearance__val').textContent, el.querySelector('.c-settings-appearance__preview').style.getPropertyValue('--chat-text-scale')].join() }; };
    const a = open(1.5), got = { open: a.seen() }; a.r.value = '12'; a.r.dispatchEvent(new home.W.Event('input')); a.r.value = '24'; a.r.dispatchEvent(new home.W.Event('input')); got.moved = a.seen(); a.r.dispatchEvent(new home.W.Event('change')); got.kept = kept; a.el.remove();
    got.clamp = [0.1, 0.75, 1, 1.5, 3].map(S.clampTextScale).join(); const b = open(9); got.far = b.r.value; b.el.remove();
    const head = readFileSync(join(root, 'src/shells/chat.html'), 'utf8').split('<body')[0], m = /--chat-text-scale',String\(Math\.min\(([\d.]+),Math\.max\(([\d.]+),t\)\)\)/.exec(head); got.head = m && [m[2], m[1]].join(); got.page = /if \(!isNaN\(t\)\) textScale = clampTextScale\(t\);/.test(readFileSync(join(root, 'src/shells/settings.html'), 'utf8'));
    row('T1', 'the largest text is 24 in the settings', got, { open: '12,24,24,24 px,24,1.5', moved: '12,24,24,24 px,24,1.5', kept: 1.5, clamp: '0.75,0.75,1,1.5,1.5', far: '24', head: '0.75,1.5', page: true });
  }
  {
    const s = await K.boot('chat.html', { query: 'mobile=1' }), box = s.d.querySelector('#messages'), size = () => s.d.documentElement.style.getPropertyValue('--chat-text-scale'), got = {}, store = {};
    Object.defineProperty(s.W, 'localStorage', { configurable: true, value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: () => null, length: 0 } });
    const fingers = (type, gap) => { const e = new s.W.Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: gap ? [{ clientX: 0, clientY: 0 }, { clientX: gap, clientY: 0 }] : [] }); box.dispatchEvent(e); };
    fingers('touchstart', 100); fingers('touchmove', 900); got.large = size(); fingers('touchend', 0); got.kept = store['spixi.chat.textscale']; fingers('touchstart', 900); fingers('touchmove', 10); got.small = size(); fingers('touchend', 0); s.W.close();
    row('T2', 'the largest text is 24 in a chat', got, { large: '1.5', kept: '1.5', small: '0.75' });
  }
  {
    const now = Math.floor(Date.now() / 1000), chats = [['a', '', 2, '', 0, ''], ['b', '', 3, '', 1, ''], ['c', 'group', 0, 'True', 1, ''], ['e', 'group', 4, '', 0, ''], ['f', 'group', 0, '', 0, ''], ['g', '', 1, '', 1, 'agent'], ['i', '', 0, '', 0, 'agent'], ['j', '', 0, '', 1, '']];
    home.push('clearChats'); for (const [id, type, unread, mention, , agent] of chats) home.push('addChat', id, 'Chat ' + id, String(now), type === 'group' ? 'img/spixi-group-avatar.png' : '', 'false', 'hi', '', String(unread), type, mention, 'text', '', '', '', agent); for (const [id, , , , muted] of chats) home.push('setChatMuted', id, String(muted)); home.push('clearChatsDone');
    const all = () => [...d.querySelectorAll('#chats-view .c-chatlist-item')], until = async (is) => { for (let i = 0; i < 100 && !is(); i++) await sleep(60); await sleep(120); }; await until(() => all().length === chats.length && all().some((r) => r.dataset.muted !== undefined));
    const got = {}, chip = (id) => d.querySelector('.c-chip[data-filter="' + id + '"]'), num = (id) => { const m = /\d+/.exec([...chip(id).querySelectorAll('[class*="badge"], [class*="count"]')].map((n) => n.textContent).join(' ')); return m ? Number(m[0]) : 0; };
    for (const id of ['unread', 'groups', 'agents']) { const n = num(id); chip(id).click(); await until(() => all().length < chats.length); const rows = all(); got[id] = [n, rows.filter((r) => r.dataset.unread !== undefined).length, rows.length, rows.filter((r) => r.dataset.muted !== undefined).length].join(); }
    chip('all').click(); got.tab = (/\d+/.exec(d.querySelector('.c-bottomnav__item[data-id="chats"]').textContent) || [''])[0];
    row('U1', 'a number is what the list behind it marks as unread (number, unread rows, rows, muted rows)', got, { unread: '5,5,5,3', groups: '2,2,3,1', agents: '1,1,2,1', tab: '6' });
  }
  {
    const body = (f, from) => { const t = stripCode(readFileSync(join(root, f), 'utf8')); return t.slice(t.indexOf(from), t.indexOf(from) + 1400); };
    row('R1', 'a picked file is read whole', { restore: /_data = AuditRules\.readAll\(fileData\.stream\);/.test(body('Spixi/Pages/Launch/LaunchPage.xaml.cs', 'async void onSelectFile()')), app: /_data = AuditRules\.readAll\(fileData\.stream\);/.test(body('Spixi/Pages/MiniApps/AppNewPage.xaml.cs', 'PickedApp? picked)> pickAppFileCore()')) }, { restore: true, app: true });
  }
  home.W.close();
}
