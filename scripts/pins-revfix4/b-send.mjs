/* revfix4, a sent text is held until C# answers: the BUILT chat.html in jsdom beside a model of C#. Breaks: breaks.mjs.
 *   S1 a refused text comes back to the field and into the saved draft, once, and nothing is sent twice · S2 an accepted one never comes
 *      back; the page asks nothing when the answer is quick; words typed after the tap stay (clearInput empties nothing); a draft that held it is
 *      clean again · S3 quick sends: exactly the refused ones come back, those of one question in their order, also two times the same words, and a text that is
 *      quote-shaped (C# shows its body) · S4 a slow app: nothing comes back however late the answer is, also a text
 *      that was tapped after the question, or between two questions; a question that got lost is asked again · S5 a refused reply has its reply target again; without
 *      the message, or with another reply open, the text alone; the focus stays where the user is · S6 it stands above the words typed since, and the caret stays in them; an open edit takes it into its
 *      draft · S7 the page closes before the answer: the next page of that chat gives back what has no row, by words AND time, one row for one text; a
 *      history that does not go back to the tap gives nothing back until an older page, or a full reload, answers; a draft of an older build stays as it is · S8 another chat's page never has it · S9 an older
 *      message with the same words, loaded while the text waits, is no answer; a link that C# sends by itself (the GIF key) is none, and the row of a text of signs without a look is none; a text that cannot
 *      be sent stays in the field, once · S10 an edit that waits for its answer ends with the update, also when its row is gone.
 *   C3 C#: onSend is one straight run (store, clearInput), a refusal returns before it; the question is answered in every build.
 * THE MODEL OF C#: it takes the verbs of the page one after the other; `ixian:chat` (or chatreply) gives addMe + clearInput, or nothing when it
 * refuses; `ixian:cdping:<n>` gives cdpong(<n>). `busy` = the time in which it takes no verb, from the first message on.
 * LIMITS: if C# would show an ordinary text in other words (no case is known) and several sends wait, the page takes the oldest one as answered. That a WebView keeps the order of the verbs and of the pushes is C#'s and the platform's, not shown here. */
import { photo1bKit } from '../pins-photo1b/a-kit.mjs';
const END = '\u2063';
export default async function (h) {
  const { ok, root, readFileSync, join, stripCode, sleep } = h, K = photo1bKit(h), T = K.NOW - 600, KEY = 'spixi.draft.addrPeer';
  const open = async ({ refuse = () => false, busy = 0, shown = (t) => t, showMore = 'false', lose = 0, mute = false, items = [K.txt('aa01', false, T, 'hello'), K.txt('aa02', true, T + 1, 'mine')], draft = '', dead = false } = {}) => {
    const s = await K.boot({ wait: 900, storage: true, beforeParse(w) { w.localStorage.setItem('spixi.chat.pattern', '1'); if (draft) w.localStorage.setItem(KEY, draft); } });
    s.push('setNickname', 'Ana'); K.open(s, { items, showMore, caps: 'olderInsert' }); await sleep(120);
    const inp = s.d.querySelector('.c-composer__input'), st = s.W.localStorage;
    let read = 0, free = 0, n = 0; s.refuse = refuse; s.dead = dead;
    const timer = setInterval(() => {   // C#
      while (!s.dead && read < s.sent.length && Date.now() >= free) {
        const verb = s.sent[read];
        if (busy && /^ixian:chat/.test(verb)) { free = Date.now() + busy; busy = 0; return; }
        read++;
        let m = /^ixian:chat:(.*)$/s.exec(verb) || /^ixian:chatreply:[^:]*:(.*)$/s.exec(verb);
        if (m) { const t = decodeURIComponent(m[1]); if (s.refuse(t, n)) { n++; continue; } n++; s.push('addMe', 'bb' + n, 'addrMe', 'Me', '', shown(t), String(Math.floor(Date.now() / 1000)), 'False', 'False', 'False', 'False', 'False', '', '', '', '', shown(t) === t && !/^ixian:chatreply/.test(verb) ? '' : 'x', '', ''); if (!mute) s.push('clearInput'); }
        else if ((m = /^ixian:cdping:(\d{1,16})$/.exec(verb))) { if (m[1].length < 16 || !lose || !lose--) s.push('cdpong', m[1]); }
      }
    }, 5);
    const end = s.close; s.close = () => { clearInterval(timer); setTimeout(end, 400); };   // after the running animations
    s.inp = inp; s.v = () => inp.value; s.draft = () => st.getItem(KEY);
    s.type = (t) => { inp.value = t; inp.dispatchEvent(new s.W.Event('input')); };
    s.tap = (t) => { if (t != null) s.type(t); s.d.querySelector('.c-composer__action').click(); };
    s.chats = () => s.sent.filter((c) => /^ixian:chat(reply)?:/.test(c)).length;
    s.asks = () => s.sent.filter((c) => /^ixian:cdping:\d{16}$/.test(c)).length;   // the page's own speed probe has shorter numbers
    s.ctx = () => { const c = s.d.querySelector('.c-composer__ctx:not([data-closing])'); return c ? c.dataset.kind : ''; };
    return s;
  };
  const menu = async (s, id, label) => {
    const t = s.d.querySelector('[data-msgid="' + id + '"] .c-bubble');
    const e = new s.W.MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 2 }); Object.defineProperty(e, 'pointerType', { value: 'mouse' }); t.dispatchEvent(e);
    t.dispatchEvent(new s.W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await sleep(60);
    const it = [...s.d.querySelectorAll('.c-msgmenu__item')].find((b) => b.textContent.trim() === label); if (it) it.click();
    await sleep(80); return !!it;
  };
  const ASK = 1400;   // the page asks after one second
  {
    const s = await open({ refuse: () => true });
    s.tap('  a long question\nof two lines '); const atTap = s.v(); await sleep(300); const early = s.v(); await sleep(ASK);
    const r = [atTap, early, s.v(), s.draft(), s.chats(), s.asks()]; await sleep(5400); r.push(s.v(), s.asks()); s.close();
    ok(JSON.stringify(r) === JSON.stringify(['', '', 'a long question\nof two lines', 'a long question\nof two lines', 1, 1, 'a long question\nof two lines', 1]), 'revfix4 (S1): a refused text comes back to the field and the draft, one time, and is sent one time — ' + JSON.stringify(r));
  }
  {
    const s = await open();
    s.tap('zero'); s.inp.dispatchEvent(new s.W.Event('blur')); const held = !!s.draft(); await sleep(200); const clean = held && s.draft() === null;
    s.tap('one'); const atTap = s.draft(); s.type('typed after'); await sleep(200); const r = [clean, atTap, s.v(), s.chats()]; await sleep(ASK); r.push(s.v(), s.asks(), s.draft()); s.close();
    ok(JSON.stringify(r) === JSON.stringify([true, null, 'typed after', 2, 'typed after', 0, null]), 'revfix4 (S2): an accepted text does not come back, the page asks nothing, and the words typed after the tap stay — ' + JSON.stringify(r));
  }
  {
    const run = async (o, ...texts) => { const s = await open(o); for (const t of texts) s.tap(t); await sleep(ASK); const r = s.v() + '|' + s.chats() + '|' + (s.draft() || ''); s.close(); return r; };
    const out = {
      first: await run({ refuse: (t) => t === 'A' }, 'A', 'B', 'C'), last: await run({ refuse: (t) => t === 'C' }, 'A', 'B', 'C'), all: await run({ refuse: () => true }, 'A', 'B'), twice: await run({ refuse: (t, n) => n === 0 }, 'A', 'A'),
      quote: await run({ refuse: (t) => t === 'yes', shown: (t) => t.replace(/^> .*\n/, '') }, 'yes', '> Ana: x\nyes'), other: await run({ refuse: (t) => t === 'B', shown: (t) => t + ' (other words)' }, 'A'),
    };
    ok(JSON.stringify(out) === JSON.stringify({ first: 'A|3|A', last: 'C|3|C', all: 'A\nB|2|A\nB', twice: 'A|2|A', quote: 'yes|2|yes', other: '|1|' }), 'revfix4 (S3): of quick sends exactly the refused ones come back, in their order — ' + JSON.stringify(out));
  }
  {
    const s = await open({ busy: 4000 });
    s.tap('sent'); await sleep(1500); const r = [s.v(), /^sent [\u2060-\u2062\u2064]{10,20}\u2063$/.test(s.draft()), s.asks()]; let back = false; const t0 = Date.now(); while (Date.now() - t0 < 5000) { await sleep(50); if (s.v()) back = true; }
    r.push(back, s.v(), s.draft(), s.chats(), s.d.querySelectorAll('[data-msgid="bb1"]').length); s.close();
    const more = async (o, wait, between) => { const x = await open(o); let seen = false; x.tap('A'); await sleep(1600); if (between) x.tap('B'); const t1 = Date.now(); while (Date.now() - t1 < wait) { await sleep(50); if (x.v()) seen = true; } const q = [seen, x.v(), x.chats(), x.draft()].join(); x.close(); return q; };
    r.push(await more({ busy: 2500 }, 2500, true), await more({ busy: 6600 }, 6500, true), await more({ refuse: () => true, lose: 1 }, 5800, false), await more({ mute: true }, 1000, false));
    ok(JSON.stringify(r) === JSON.stringify(['', true, 1, false, '', null, 1, 1, 'false,,2,', 'false,,2,', 'true,A,1,A', 'false,,1,']), 'revfix4 (S4): a slow app: the text waits outside the field, in the saved draft, and never comes back; a lost question is asked again — ' + JSON.stringify(r));
  }
  {
    const out = {};
    let s = await open({ refuse: () => true });
    out.menu = await menu(s, 'aa01', 'Reply'); s.tap('an answer'); out.tap = s.ctx(); await sleep(ASK); out.back = [s.ctx(), s.v()].join();
    s.refuse = () => false; s.tap(); await sleep(100); out.again = s.sent.filter((c) => c === 'ixian:chatreply:aa01:an%20answer').length; out.empty = [s.ctx(), s.v()].join(); s.close();
    s = await open({ refuse: () => true }); await menu(s, 'aa01', 'Reply'); s.tap('x'); s.push('deleteMessage', 'aa01'); await sleep(ASK); out.gone = [s.ctx(), s.v()].join(); s.close();
    s = await open({ refuse: () => true }); await menu(s, 'aa01', 'Reply'); s.tap('x'); await sleep(300); const second = await menu(s, 'aa02', 'Reply'); await sleep(ASK); out.other = [second, s.ctx(), s.v(), s.d.querySelector('.c-composer__ctx:not([data-closing]) .c-composer__ctx-text').textContent].join(); s.close();
    s = await open({ refuse: () => true }); await menu(s, 'aa01', 'Reply'); s.tap('x'); const own = s.d.createElement('input'); s.d.body.append(own); own.focus(); await sleep(ASK); out.focus = [s.ctx(), s.d.activeElement === own].join(); s.close();
    s = await open({ refuse: (t, n) => n === 0 }); await menu(s, 'aa01', 'Reply'); s.tap('ok'); s.tap('ok'); await sleep(ASK); out.twin = [s.ctx(), s.v()].join(); s.close();
    ok(JSON.stringify(out) === JSON.stringify({ menu: true, tap: '', back: 'reply,an answer', again: 2, empty: ',', gone: ',x', other: 'true,reply,x,mine', focus: 'reply,true', twin: 'reply,ok' }), 'revfix4 (S5): a refused reply has its target again; without its message, or beside another reply, the text alone — ' + JSON.stringify(out));
  }
  {
    let s = await open({ refuse: () => true }); s.tap('first'); s.type('typed since'); s.inp.setSelectionRange(5, 6); await sleep(ASK); const above = [s.v(), s.draft()], caret = [s.inp.selectionStart, s.inp.selectionEnd].join(); s.close();
    s = await open({ refuse: () => true }); s.tap('kept'); const did = await menu(s, 'aa02', 'Edit'); await sleep(ASK); const during = [s.ctx(), s.v()].join(); s.d.querySelector('.c-composer__ctx-cancel').click(); await sleep(250); const after = s.v(); s.close();
    ok(above.join('~') === 'first\ntyped since~first\ntyped since' && caret === '11,12' && did && during === 'edit,mine' && after === 'kept', 'revfix4 (S6): the text stands above the words typed since; an open edit gives it back at its end — ' + JSON.stringify([above, caret, did, during, after]));
  }
  {
    const shut = async (o) => { const s = await open({ dead: true }); for (const t of o.texts) s.tap(t); if (o.typed) s.type(o.typed); s.W.dispatchEvent(new s.W.Event('pagehide')); const d = s.draft(); s.close(); return d; };
    const next = async (draft, own = [], o = {}) => { const s = await open({ draft, items: [...(o.late || []).map((at, i) => K.txt('la' + i, false, at, 'late ' + i)), K.txt('aa01', false, o.first || T, 'hello'), ...own.map(([t, at], i) => K.txt('cc' + i, true, at, t))], showMore: o.more ? 'true' : 'false' }); await sleep(100); const r = [s.v(), plain(s.draft())]; if (o.more) { if (o.whole) s.push('clearMessages', 'false'); s.push('addMessages', JSON.stringify({ strs: [], items: o.more }), o.whole ? 'append' : 'prepend'); s.push('messagesDone', ...(o.whole ? [] : ['false'])); await sleep(200); r.push(s.v(), plain(s.draft())); } s.close(); return r; };
    const plain = (d) => (d == null ? null : d.replace(/[\u2060-\u2062\u2064]/g, '').split(END).join('~')), now = Math.floor(Date.now() / 1000);
    const one = await shut({ texts: ['sent?'] }), two = await shut({ texts: ['A', 'B'], typed: 'more' }), same = await shut({ texts: ['ok', 'ok'] }), sign = await shut({ texts: ['a\u2063b'] }), L = now + 60;
    const out = { one: plain(one), two: plain(two), there: await next(one, [['sent?', L]]), notThere: await next(one, [['other', L]]), older: await next(one, [['sent?', now - 5]]), half: await next(two, [['A', L]]), none: await next(two), all: await next(two, [['A', L], ['B', L]]),
      oneForOne: await next(same, [['ok', L]]), sign: await next(sign, [['a\u2063b', L]]), plain: await next('just a draft', [['just a draft', L]]),
      far: await next(one, [], { first: L, more: [K.txt('zz1', true, L - 1, 'sent?')] }), farNot: await next(one, [], { first: L, more: [K.txt('zz1', true, now - 50, 'sent?')] }),
      late: await next(one, [], { first: L, late: [now - 90], more: [K.txt('zz1', true, L - 1, 'sent?')] }), whole: await next(one, [], { first: L, whole: 1, more: [K.txt('zz1', true, L - 1, 'sent?')] }), ownOlder: (await next(one, [['older', now - 90]], { first: L, more: [K.txt('zz1', true, L - 1, 'x')] })).slice(0, 1), old: await next('ok' + END + ' see you', [['ok', T + 9]]) };
    ok(JSON.stringify(out) === JSON.stringify({ one: 'sent? ~', two: 'A ~B ~more', there: ['', null], notThere: ['sent?', 'sent?'], older: ['sent?', 'sent?'], half: ['B\nmore', 'B\nmore'], none: ['A\nB\nmore', 'A\nB\nmore'], all: ['more', 'more'], oneForOne: ['ok', 'ok'], sign: ['', null], plain: ['just a draft', 'just a draft'], far: ['', 'sent? ~', '', null], farNot: ['', 'sent? ~', 'sent?', 'sent?'], late: ['', 'sent? ~', '', null], whole: ['', 'sent? ~', '', null], ownOlder: ['sent?'], old: ['ok' + END + ' see you', 'ok~ see you'] }),
      'revfix4 (S7): a page that closes before the answer: the next one gives back what is not in the history, and nothing that is there — ' + JSON.stringify(out));
  }
  {
    const s = await open({ dead: true, refuse: () => true }); s.tap('for Ana'); s.push('onChatScreenReady', 'addrOther'); s.dead = false; await sleep(ASK);
    const r = [s.v(), s.W.localStorage.getItem('spixi.draft.addrOther'), /^for Ana.*\u2063$/.test(s.draft())]; s.close();
    ok(JSON.stringify(r) === JSON.stringify(['', null, true]), 'revfix4 (S8): a held text stays with its own chat — ' + JSON.stringify(r));
  }
  {
    const out = {};
    for (const [k, load] of [['page', 'prepend'], ['whole', 'append']]) {
      const s = await open({ refuse: () => true, busy: 700, showMore: 'true' }); s.tap('ok'); await sleep(200);
      if (load === 'append') s.push('clearMessages', 'true');
      s.push('addMessages', JSON.stringify({ strs: [], items: [K.txt('zz1', true, T - 900, 'ok')] }), load); s.push('messagesDone', ...(load === 'prepend' ? ['true'] : [])); await sleep(ASK + 300); out[k] = s.v(); s.close();
    }
    let s = await open({ refuse: () => true }); s.tap('refused'); s.push('addMe', 'gif1', 'addrMe', 'Me', '', 'https://media.tenor.com/x.gif', String(Math.floor(Date.now() / 1000)), 'False', 'False', 'False', 'False', 'False', '', '', '', '', '', '', ''); s.push('clearInput'); await sleep(ASK); out.gif = s.v(); s.close();
    s = await open({ refuse: (t) => t === 'A' }); s.tap('A'); s.tap('\u2060'); await sleep(ASK); out.signs = s.v(); s.close();
    s = await open(); let threw = 0; s.W.addEventListener('error', (e) => { threw++; e.preventDefault(); }); s.tap('half \ud83d'); await sleep(ASK); out.half = [s.v() === 'half \ud83d', s.chats(), s.asks()].join(); s.close();
    ok(JSON.stringify(out) === JSON.stringify({ page: 'ok', whole: 'ok', gif: 'refused', signs: 'A', half: 'true,0,0' }), 'revfix4 (S9): an older message with the same words, or a link that C# sent by itself, or a text of signs only, is no answer; a text that cannot be sent stays, once — ' + JSON.stringify(out));
  }
  {
    const out = [];
    for (const gone of [false, true]) {
      const s = await open({ items: [K.txt('aa01', false, T, 'hello'), K.txt('aa02', true, Math.floor(Date.now() / 1000) - 60, 'mine')] }); await menu(s, 'aa02', 'Edit'); s.tap('mine 2'); await sleep(60); const asked = s.sent.some((c) => /^ixian:chatedit:aa02:/.test(c));
      if (gone) s.push('clearMessages', 'false');
      s.push('updateMessage', 'aa02', 'mine 2', 'True', 'True', 'True', 'False', 'False', '1', '', '', '', '', ''); if (gone) s.push('messagesDone'); await sleep(3300); out.push([asked, s.v(), /no longer be edited/.test([...s.d.querySelectorAll('[class*="toast"]')].map((n) => n.textContent).join())].join()); s.close();
    }
    ok(out.join(' ') === 'true,,false true,,false', 'revfix4 (S10): the update for an edit ends the wait, also when the page does not hold the row — ' + out.join(' '));
  }
  {
    const rd = (p) => stripCode(readFileSync(join(root, p), 'utf8')), page = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), base = rd('Spixi/Utils/SpixiContentPage.cs');
    const a = page.indexOf('public void onSend(string str, string reply_to_id_hex = "")'), body = page.slice(a, page.indexOf('sendChatMessage(friend, friend_message, selectedChannel);', a));
    const store = body.indexOf('Node.addMessageWithType('), clear = body.indexOf('sendUiCommand(this, "clearInput")');
    const clock = /friend\.walletAddress, selectedChannel, str, true, null, 0, true, true, spixi_msg_bytes\.Length\)/.test(body);   // no time of its own: Core stamps the row
    const straight = clock && a > 0 && store > 0 && clear > store && !/\bawait\b|Task\.Run|BeginInvoke/.test(body) && page.split('"clearInput"').length === 2;
    /* each refusal: its block ends with a return, before the next step */
    const refusal = /displaySpixiAlert\([^\n]*\);\s*return;\s*\}/.test(body.slice(0, store)) && /if \(friend_message == null\)\s*\{[\s\S]*return;\s*\}\s*$/.test(body.slice(store, clear).replace(/Utils\.\s*$/, '').trimEnd() + '\n');
    const p = base.indexOf('url.StartsWith("ixian:cdping:"'), opens = (base.slice(0, p).match(/^\s*#if\b/gm) || []).length, ends = (base.slice(0, p).match(/^\s*#endif\b/gm) || []).length;
    const pong = p > 0 && opens === ends && /token\.Length <= 16[\s\S]{0,200}sendUiCommand\(this, "cdpong", token\)/.test(base.slice(p, p + 900)) && /friend != null && onNavigatingGlobal\(current_url\)/.test(page);
    ok(straight && refusal && pong, 'revfix4 (C3): C# stores and then says clearInput in one straight run, a refusal returns before that, and it answers the question in every build — ' + [straight, refusal, pong]);
  }
}
