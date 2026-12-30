/* revfix14 — a held text in the chats list and in its thread; free text that arrives as it was typed. The BUILT pages in jsdom beside a model of C#. Breaks: breaks.mjs.
 *   h1 the chats list shows no sent text that waits for its answer as a draft, and still shows the user's own words behind it, a draft of an older build, and a draft with a sign of its own
 *   h2 a text that was sent in a thread, and whose page closed before the answer: on another thread it stays out of the field and in the saved draft, whatever that thread holds (the same words
 *      too); on its own thread it goes when its row is there, else it comes back to the field, once
 *   h3 a mark of an older build, with no channel, settles on the thread that is there, as before
 *   h4 a contact that does not know threads: C# puts the words in the main chat, and the main chat answers them
 *   h5 a bot room: the channel that was tapped counts for the send, the one that C# named for the answer; a refused text of a channel that is no longer there waits for it; the same words in two channels: the refused
 *      one comes back in its own channel, the sent one never
 *   h6 while the rows of the thread before are still on the page, they answer nothing
 *   h7 a send right after a tap on another thread, before C# opened it, and a send in a room whose type or channel C# has not named yet: the page does not know the channel and marks none; such a text settles where it
 *      is looked for first, as before, and a refused one comes back at once
 *   h8 "Delete history" on another page takes a text along that waits for its thread
 *   e1 a group name and an app address (Home and the page of the desktop) reach C# as typed: C# decodes each verb one time as a form (`+` = a space, %XX = its sign)
 * THE MODEL OF C#: one verb after the other; a chat verb gives addMe + clearInput in the thread that C# shows, or nothing when it is refused; `ixian:selectChannel:n` gives setSelectedChannel and the rows of n.
 * LIMITS: C#'s side is read, not run (ThreadRules.wordsTo runs in csh); that a WebView gives a verb to C# unchanged is the platform's. With the Developer switch of the agent threads OFF, C# sends to the thread on the
 *   page also for a contact that does not know threads; the page cannot see that switch and marks the main chat. */
import { photo1bKit } from '../pins-photo1b/a-kit.mjs';
import { aKit } from '../pins-s11/a-kit.mjs';
const J = JSON.stringify, KEY = 'spixi.draft.addrPeer', END = '\u2063', DIG = '\u2060\u2061\u2062\u2064';
export default async function (h) {
  const { ok, sleep } = h, K = photo1bKit(h), A = aKit(h), T = K.NOW - 600;
  const row = (id, text, got, want) => { const bad = Object.keys(want).filter((k) => J(got[k]) !== J(want[k])); return ok(bad.length === 0, 'revfix14 ' + id + ' ' + text + ' — ' + J(got) + ' — failing: ' + J(bad)); };
  const signs = (n) => n.toString(4).replace(/\d/g, (d) => DIG[d]), plain = (d) => (d == null ? null : d.replace(/[\u2060-\u2062\u2064]/g, '').split(END).join('~'));

  /* one page of the chat: `store` = the rows of each thread, kept over the pages */
  const page = async ({ kind = '2', on = 0, bot = false, store = {}, draft = null, refuse = () => false, dead = false, showMore = 'false' }) => {
    const s = await K.boot({ wait: 900, storage: true, beforeParse(w) { w.localStorage.setItem('spixi.chat.pattern', '1'); if (draft != null) w.localStorage.setItem(KEY, draft); } });
    s.shown = on; s.dead = dead; let nr = 0, read = 0;
    const rows = (n) => store[n] || (store[n] = []);
    const named = () => { if (bot) s.push('setSelectedChannel', String(s.shown), '', 'room' + s.shown); else if (kind !== '0') s.push('setThreads', kind, String(s.shown), s.shown ? 'T' + s.shown : '', '0', '1'); };
    const load = () => { s.push('clearMessages', showMore); s.push('addMessages', J({ strs: [], items: [K.txt('h' + s.shown, false, T, 'hello ' + s.shown), ...rows(s.shown)] }), 'append'); s.push('messagesDone'); s.push('onChatScreenLoaded'); };
    s.go = async (n) => { s.shown = n; named(); load(); await sleep(150); };
    s.name = (n) => { s.shown = n; named(); };
    s.load = load;
    s.push('onChatScreenReady', 'addrPeer'); s.push('setChatMode', bot ? '3' : '0', '0', '', 'False'); s.push('setCaps', 'reply,edit,voice,media,olderInsert'); named(); load(); await sleep(150);
    const timer = setInterval(() => {
      while (!s.dead && read < s.sent.length) {
        const verb = s.sent[read++]; let m = /^ixian:chat:(.*)$/s.exec(verb);
        if (m) {
          const t = decodeURIComponent(m[1]); if (refuse(t, s.shown)) continue;
          if (!bot && kind === '1' && s.shown) { s.shown = 0; named(); load(); }   // toWords
          const now = Math.floor(Date.now() / 1000), id = 'bb' + s.shown + ++nr; rows(s.shown).push(K.txt(id, true, now, t));
          s.push('addMe', id, 'addrMe', 'Me', '', t, String(now), 'False', 'False', 'False', 'False', 'False', '', '', '', '', '', '', ''); s.push('clearInput');
        } else if ((m = /^ixian:cdping:(\d{1,16})$/.exec(verb))) s.push('cdpong', m[1]);
        else if ((m = /^ixian:(?:selectChannel|threads:open):(\d+)$/.exec(verb))) { s.shown = Number(m[1]); named(); load(); }
      }
    }, 5);
    const end = s.close; s.close = () => { clearInterval(timer); setTimeout(end, 400); };
    const inp = s.d.querySelector('.c-composer__input'); s.v = () => inp.value; s.saved = () => s.W.localStorage.getItem(KEY); s.at = () => [s.v(), plain(s.saved())];
    s.tap = (t) => { inp.value = t; inp.dispatchEvent(new s.W.Event('input')); s.d.querySelector('.c-composer__action').click(); };
    s.shut = () => { s.W.dispatchEvent(new s.W.Event('pagehide')); const d = s.saved(); s.close(); return d; };
    return s;
  };
  const sentAndShut = async (o, t) => { const s = await page({ ...o, dead: true }); s.tap(t); return s.shut(); };

  const now = Math.floor(Date.now() / 1000), late = now + 60;
  {
    const P = 'AAAheldRow11111111111111111111111111111111111111111', s = await A.boot('index.html', { wait: 1500 });
    const shows = async (draft) => {
      if (draft == null) s.W.localStorage.removeItem('spixi.draft.' + P); else s.W.localStorage.setItem('spixi.draft.' + P, draft);
      s.push('addChats', J({ strs: [], items: [{ f: 'addChat', a: [P, 'Ada', String(now - 9), '', 'False', 'last words', '', '0', '', 'False', 'text', '', 'False', ''] }] })); await sleep(150);
      const e = s.d.querySelector('.c-chatlist-item[data-address="' + P + '"] .c-excerpt'); return e ? [/draft/i.test(e.outerHTML), e.textContent.includes('last words'), /mine|ok|sent/.exec(e.textContent.replace('last words', '')) ? RegExp.lastMatch : ''].join() : 'no row';
    };
    const held = await sentAndShut({ on: 5 }, 'sent words'), two = held + held;
    const got = { none: await shows(null), held: await shows(held), two: await shows(two), behind: await shows(held + 'mine'), old: await shows('sent words ' + signs(now) + END), plain: await shows('mine'), own: await shows('ok' + END + ' see you') };
    s.close();
    row('h1', 'the chats list shows no sent text as a draft', got, { none: 'false,true,', held: 'false,true,', two: 'false,true,', behind: 'true,false,mine', old: 'false,true,', plain: 'true,false,mine', own: 'true,false,ok' });
  }
  {
    const held = await sentAndShut({ on: 5 }, 'pay me'), got = { mark: new RegExp('^pay me [' + DIG + ']{16}' + signs(5) + END + '$').test(held) };
    const was = K.txt('m5', true, late, 'pay me'), next = async (store, on, ...then) => { const s = await page({ on, store, draft: held }); const r = [s.at()]; for (const n of then) { await s.go(n); r.push(s.at()); } s.close(); return r; };
    got.there = await next({ 5: [was] }, 0, 5); got.notThere = await next({}, 0, 7, 5, 0, 5); got.sameWords = await next({ 0: [was] }, 0, 5); got.own = await next({ 5: [was] }, 5);
    row('h2', 'a held text is answered by its own thread only', got, { mark: true, there: [['', 'pay me ~'], ['', null]], notThere: [['', 'pay me ~'], ['', 'pay me ~'], ['pay me', 'pay me'], ['pay me', 'pay me'], ['pay me', 'pay me']], sameWords: [['', 'pay me ~'], ['pay me', 'pay me']], own: [['', null]] });
  }
  {
    const old = 'older ' + signs(now) + END, got = {};
    let s = await page({ on: 5, draft: old }); got.back = s.at(); s.close();
    s = await page({ on: 5, draft: old, store: { 5: [K.txt('o5', true, late, 'older')] } }); got.there = s.at(); s.close();
    s = await page({ kind: '0', draft: old, showMore: 'true' }); const keeps = s.saved() === old; s.close(); got.keeps = keeps;   // no answer yet: the mark stays as it was
    row('h3', 'a mark without a channel settles as before', got, { back: ['older', 'older'], there: ['', null], keeps: true });
  }
  {
    const held = await sentAndShut({ kind: '1', on: 5 }, 'to the main chat'), was = K.txt('m0', true, late, 'to the main chat'), got = { mark: new RegExp('^to the main chat [' + DIG + ']{16}' + signs(0) + END + '$').test(held) };
    let s = await page({ kind: '1', on: 5, draft: held, store: { 0: [was] } }); got.five = s.at(); await s.go(0); got.main = s.at(); s.close();
    s = await page({ kind: '1', on: 5 }); s.tap('live'); await sleep(1500); got.live = [...s.at(), s.sent.filter((c) => /^ixian:chat:/.test(c)).length, s.shown]; s.close();
    row('h4', 'words to a contact that does not know threads are answered by the main chat', got, { mark: true, five: ['', 'to the main chat ~'], main: ['', null], live: ['', null, 1, 0] });
  }
  {
    const got = {}, pick = async (s, n) => { s.push('addChannelToSelector', String(n), 'room' + n, '', 'False'); await sleep(20); s.d.querySelector('.c-topbar__identity-wrap').click(); await sleep(60); s.push('addChannelToSelector', String(n), 'room' + n, '', 'False'); await sleep(30); const b = [...s.d.querySelectorAll('.c-titlepanel[data-open] .c-titlepanel__row')].find((x) => x.textContent.includes('room' + n)); if (b) b.click(); return !!b; };
    let s = await page({ bot: true, on: 1, refuse: (t, n) => n === 1 }); s.tap('ok'); await sleep(60); await s.go(2); s.tap('ok'); await sleep(1500);
    got.two = [...s.at(), s.sent.filter((c) => c === 'ixian:chat:ok').length]; await s.go(1); got.back = s.at(); s.close();
    s = await page({ bot: true, on: 1, dead: true }); got.picked = await pick(s, 3); s.tap('after the tap'); const held = s.shut(); got.mark = held.endsWith(signs(3) + END) && /[\u2060-\u2064]{18}$/.test(held);
    s = await page({ bot: true, on: 1, draft: held }); got.one = s.at(); s.dead = true; await pick(s, 3); s.push('messagesDone', 'false'); await sleep(100); got.tapped = s.at(); s.dead = false; await sleep(250); got.three = s.at(); s.close();
    row('h5', 'a bot room: each text belongs to its channel', got, { two: ['', 'ok ~', 2], back: ['ok', 'ok'], picked: true, mark: true, one: ['', 'after the tap ~'], tapped: ['', 'after the tap ~'], three: ['after the tap', 'after the tap'] });
  }
  {
    const held = await sentAndShut({ on: 5 }, 'mine'), s = await page({ on: 0, draft: held, store: { 5: [K.txt('m5', true, late, 'mine')] } }), got = {};
    s.name(5); s.push('messagesDone', 'false'); await sleep(100); got.oldRows = s.at(); s.load(); await sleep(150); got.newRows = s.at(); s.close();
    const main = await sentAndShut({ on: 0 }, 'main'), p = await page({ on: 0, draft: main, showMore: 'true' }); p.name(5); p.push('messagesDone', 'false'); await sleep(100); got.wrongField = p.at(); p.close();   // the rows of the main chat say "not sent" while the page is in thread 5
    row('h6', 'the rows of the thread before answer nothing', got, { oldRows: ['', 'mine ~'], newRows: ['', null], wrongField: ['', 'main ~'] });
  }
  {
    const got = {}, NONE = /^\S+ [\u2060-\u2062\u2064]{16}\u2063$/, was = K.txt('q5', true, late, 'quick');
    let s = await page({ on: 0, dead: true }); s.d.querySelector('.c-topbar__identity-wrap').click(); await sleep(60); s.push('addThreads', J([{ n: 0, name: '', unread: 0, own: false, ts: T, kind: '', text: 'x' }, { n: 5, name: 'Five', unread: 0, own: true, ts: T, kind: '', text: 'y' }]), '0', '0'); await sleep(30);
    const tap = s.d.querySelector('.c-titlepanel__row[data-n="5"]'); if (tap) tap.click(); await sleep(60); got.asked = s.sent.includes('ixian:threads:open:5'); s.tap('quick'); const held = s.shut(); got.none = NONE.test(held);
    s = await page({ on: 5, draft: held, store: { 5: [was] } }); got.there = s.at(); await s.go(0); got.main = s.at(); s.close();
    s = await page({ on: 0 }); s.d.querySelector('.c-topbar__identity-wrap').click(); await sleep(60); s.push('addThreads', J([{ n: 5, name: 'Five', unread: 0, own: true, ts: T, kind: '', text: 'y' }]), '0', '0'); await sleep(30); s.d.querySelector('.c-titlepanel__row[data-n="5"]').click(); await sleep(200); s.dead = true; s.tap('then'); got.after = s.shut().endsWith(signs(5) + END);
    const fresh = async (s) => { s.d.querySelector('.c-topbar__identity-wrap').click(); await sleep(60); s.push('addThreads', J([{ n: 0, name: '', unread: 0, own: false, ts: T, kind: '', text: 'x' }]), '0', '0'); await sleep(30); s.d.querySelector('.c-titlepanel [data-act="new"]').click(); await sleep(30); return s.sent.filter((c) => c === 'ixian:threads:new').length; };
    s = await page({ on: 0, dead: true }); got.newAsked = await fresh(s); s.tap('quick'); got.newNone = NONE.test(s.shut());
    s = await page({ on: 0, dead: true }); s.push('setThreads', '2', '9', '', '0', '1'); s.push('clearMessages', 'false'); s.push('messagesDone'); await sleep(60); await fresh(s); s.tap('again'); got.newTwice = s.shut().endsWith(signs(9) + END);   // on a new thread C# stays there and says nothing
    s = await K.boot({ wait: 900, storage: true, beforeParse(w) { w.localStorage.setItem('spixi.chat.pattern', '1'); } }); s.push('onChatScreenReady', 'addrPeer'); await sleep(50);
    const inp = s.d.querySelector('.c-composer__input'); inp.value = 'early'; inp.dispatchEvent(new s.W.Event('input')); s.d.querySelector('.c-composer__action').click(); await sleep(1200);
    s.push('setChatMode', '3', '0', '', 'False'); s.push('setSelectedChannel', '1', '', 'room1'); got.cold = NONE.test(s.W.localStorage.getItem(KEY)); s.push('cdpong', (/\d{16}/.exec(s.sent.filter((c) => /^ixian:cdping:\d{16}$/.test(c)).pop()) || [''])[0]); await sleep(60); got.back = [inp.value, s.W.localStorage.getItem(KEY)]; s.close();
    row('h7', 'a text whose channel is not known settles as before', got, { asked: true, none: true, there: ['', null], main: ['', null], after: true, newAsked: 1, newNone: true, newTwice: true, cold: true, back: ['early', 'early'] });
  }
  {
    const held = await sentAndShut({ on: 5 }, 'secret'), s = await page({ on: 0, draft: held }), got = { waits: s.at() }, st = s.W.localStorage;
    const says = (key) => { const e = new s.W.Event('storage'); Object.defineProperties(e, { key: { value: key }, newValue: { value: null } }); s.W.dispatchEvent(e); };
    says('spixi.draft.addrOther'); s.W.dispatchEvent(new s.W.Event('pagehide')); got.other = plain(st.getItem(KEY)); st.removeItem(KEY); says(KEY); s.W.dispatchEvent(new s.W.Event('pagehide')); got.gone = st.getItem(KEY); s.close();
    row('h8', 'a deleted history takes a waiting text along', got, { waits: ['', 'secret ~'], other: 'secret ~', gone: null });
  }
  {
    const form = (v) => decodeURIComponent(v.replace(/\+/g, ' ').replace(/%(?![0-9a-f]{2})/gi, '%25')), NAME = 'Mum+Dad 100% %41 & C++: 5/2 Žiga 🎉', URL1 = 'https://host.example/my%2Bapp/a%20b+c.spixi?v=1+2&w=%C5%BE#x', got = {};
    const last = (s, p) => { const v = s.sent.filter((c) => c.startsWith(p)).pop(); return v == null ? null : form(v).slice(p.length); };
    const fetches = async (s, add) => { add.querySelector('.c-apps-add__method[data-method="link"]').click(); const i = add.querySelector('.c-apps-add__input'); i.value = URL1; i.dispatchEvent(new s.W.Event('input', { bubbles: true })); add.querySelector('.c-apps-add__field > .c-button').click(); await sleep(30); return last(s, 'ixian:fetch:'); };
    let s = await A.boot('index.html', { wait: 1500 }); const d = s.d, people = [0, 1, 2].map((i) => ['G' + i + 'member' + 'x'.repeat(43), 'Person ' + i]);
    s.push('addContacts', J({ strs: [], items: people.map(([a, n]) => ({ f: 'addContact', a: [a, n, '', 'False', '0', 'contact', ''] })) })); await sleep(200); d.getElementById('fab').click(); await sleep(400);
    [...d.querySelectorAll('.c-contacts__action')].find((b) => /Create group/.test(b.textContent)).click(); await sleep(100); for (const [a] of people) d.querySelector('.c-contacts__row[data-address="' + a + '"]').click();
    d.querySelector('.c-contacts .c-topbar__actions button').click(); await sleep(400); d.querySelector('.c-contacts-group__name').value = NAME; d.querySelector('.c-contacts-group .c-contacts__footer .c-button').click(); await sleep(60);
    got.group = last(s, 'ixian:creategroup:'); s.close();
    s = await A.boot('index.html', { wait: 1500 }); s.d.querySelector('.c-bottomnav__item[data-id="apps"]').dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(60);
    [...s.d.querySelectorAll('#apps-topbar button')].find((b) => /Add app/.test(b.textContent || '')).click(); await sleep(120); got.home = await fetches(s, s.d.querySelector('.wallet-takeover .c-apps-add')); s.close();
    s = await A.boot('app_new.html', { wait: 1400 }); got.page = await fetches(s, s.d.querySelector('#add-scroll .c-apps-add')); s.close();
    row('e1', 'a group name and an app address arrive as typed', got, { group: '0' + NAME + ':|' + people.map(([a]) => a).join('|'), home: URL1, page: URL1 });
  }
}
