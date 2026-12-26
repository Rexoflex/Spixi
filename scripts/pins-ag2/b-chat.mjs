/* The chat page with an agent's formatted answers: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks-b.mjs.
 *   C1 only a received text of an agent chat with the switch reaches the module; every other text is the one of every chat ·
 *   C2 "edited" · C3 an answer that grows: its row alone, and when not · C4 the reader's place · C5 the state changes while the
 *   page is open · C6 a tap on a link, Copy of code · C7 the quote of an answer · C8 a row that grew over the limit for links, and
 *   back, is the row of a full draw; the focus, the button to the end and the way to the end while it grows.
 * A group never gets the third argument: that is C# (AgentChatRules.canBe, csh). The test for a render that is due saves work only: no pin.
 * LIMITS: jsdom has no layout: C4 uses a model of the heights. The time for each part was measured in Chrome. */
import { formatKit, ANSWER } from './b-kit.mjs';
export default async function (h) {
  const { ok } = h;
  const K = formatKit(h), { txt, T, NOW, update, row, body } = K;
  const SIGNS = '# T\n**a** *b* `c`\n- x\n\n| a | b |\n|---|---|\n| 1 | 2 |\n[l](https://e.co) https://d.co @Bob';
  const ITEMS = [txt('m0', true, T, SIGNS), txt('m1', false, T + 5, SIGNS), txt('m2', false, T + 6, '👍'), txt('m3', false, T + 7, 'https://media.tenor.com/abc/x.gif')];
  const md = (s) => [...s.d.querySelectorAll('.c-agent-md')].map((n) => n.closest('[data-msgid]').dataset.msgid).join();
  {
    const out = {}, texts = {};
    for (const [name, o] of [['agent', { state: '1' }], ['switch off', { state: '1', fmt: '' }], ['other word', { state: '1', fmt: 'on' }], ['normal', { state: null }], ['question', { state: 'ask' }], ['zero', { state: '0' }]]) {
      const s = await K.boot({ ...o, items: ITEMS }); out[name] = md(s); texts[name] = ['m0', 'm1', 'm2'].map((id) => body(s, id).innerHTML);
      if (name === 'normal') { const x = s.d.createElement('span'); x.append(s.W.Spixi.renderFormat('**a** *b*')); out.base = texts.normal[1].includes(x.innerHTML.slice(0, 20)); }
      s.push('addThem', ...txt('m9', false, NOW, '**n**').a); await s.wait(); out[name] += '|' + (body(s, 'm9').querySelector('.c-agent-md') ? 1 : 0) + s.errs.length; s.close();
    }
    ok(out.agent === 'm1|10' && ['switch off', 'other word', 'normal', 'question', 'zero'].every((k) => out[k] === '|00') && out.base === true && texts.normal[0] === texts.agent[0] && texts.normal[2] === texts.agent[2] && ['switch off', 'question', 'zero'].every((k) => texts[k].join() === texts.normal.join()) && texts.agent[1] !== texts.normal[1],
      'ag2 B (C1): only a received text of an agent chat with the third argument "1" is formatted; a sent row, an emoji, a picture, a normal chat and the switch off have the text of every chat — ' + JSON.stringify(out));
  }
  {
    const out = {};
    for (const [name, o] of [['agent', { state: '1' }], ['off', { state: '1', fmt: '' }], ['normal', { state: null }]]) {
      const s = await K.boot({ ...o, items: [txt('m0', true, T, 'mine'), txt('m1', false, T + 5, 'one')] }), said = (id) => /edited/i.test(row(s, id).querySelector('.c-bubble__meta').textContent);
      update(s, 'm0', 'mine 2', { me: 'False' }); update(s, 'm1', 'one two'); await s.wait(); out[name] = [said('m0'), said('m1'), body(s, 'm1').textContent].join(); s.close();
    }
    ok(out.agent === 'true,false,one two' && out.off === 'true,false,one two' && out.normal === 'true,true,one two', 'ag2 B (C2): a received text of an agent chat never says "edited"; my own text and every other chat keep the word — ' + JSON.stringify(out));
  }
  {
    const base = [txt('m0', true, T, 'go'), txt('m1', false, T + 5, 'one'), txt('m2', false, T + 6, 'last')], out = {};
    const run = async (name, { more, ...o }, act, text = '# one\n\ntwo') => { const s = await K.boot({ items: base, state: '1', ...o }); if (act) { act(s); await s.wait(); } const n = s.W.__p1bFull, was = row(s, 'm1'), kept = body(s, 'm1').firstElementChild; if (more) s.push('updateMessage', 'm1', text, 'True', 'True', 'True', ...more, ...['False', '', '', '', '', ''].slice(more.length - 1)); else update(s, 'm1', text); await s.wait(); out[name] = [s.W.__p1bFull - n, row(s, 'm1') === was, !!kept && row(s, 'm1').contains(kept), ((body(s, 'm1') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 8), s.errs.length].join(); s.close(); };
    await run('agent', {}); await run('off', { fmt: '' }); await run('normal', { state: null });
    await run('quoted', { items: [...base, txt('m3', true, T + 9, 'why?', { replyTo: 'm1' })] });
    await run('select', {}, (s) => row(s, 'm2').dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })));
    await run('emoji', {}, null, '👍'); await run('sign', {}, null, 'ℹ️'); await run('paid', { more: ['True'] }); await run('quote', { more: ['False', 'False', '1', '', 'Ana', 'hi'] }); await run('picture', {}, null, 'https://media.tenor.com/abc/x.gif');
    /* a render is due in the same moment: the model is right after it */
    const s = await K.boot({ items: base, state: '1' }); s.push('addThem', ...txt('m8', false, NOW, 'x').a); update(s, 'm1', 'late'); await s.wait(); const due = body(s, 'm1').textContent === 'late' && !!row(s, 'm8');
    /* the tab order of the log holds for what came in */
    update(s, 'm1', 'a [l](https://e.co)\n\n```\nx\n```'); await s.wait(); const tabs = [...row(s, 'm1').querySelectorAll('a, button, pre')].map((n) => n.tabIndex).join(); s.close();
    const full = (k, t) => out[k] === '1,false,false,' + t + ',0';
    ok(out.agent === '0,true,true,onetwo,0' && full('off', '# one tw') && full('normal', '# one tw') && full('quoted', 'onetwo') && full('paid', 'onetwo') && out.quote.startsWith('1,false,false,') && full('emoji', '👍') && full('sign', 'ℹ️') && out.picture.startsWith('1,false,false') && out.select === '1,false,false,onetwo,0' && due && tabs === '-1,-1,-1',
      'ag2 B (C3): a longer answer changes its own row in place; the log is drawn again when a message quotes it, when it is paid or gets a quote, in select mode, for another kind of row, with the switch off and in a normal chat — ' + JSON.stringify({ ...out, due, tabs }));
  }
  {
    const items = Array.from({ length: 30 }, (_, i) => txt('r' + i, i % 4 === 0, T + i, 'row ' + i)).concat(txt('g', false, T + 90, 'start')), out = {};
    for (const [name, up, state] of [['end', 0, '1'], ['little', 200, '1'], ['far', 900, '1'], ['normal, little', 200, null]]) {
      const s = await K.boot({ state, items }); K.geom(s, { heightOf: (n) => (n.dataset && n.dataset.msgid === 'g' ? 40 + n.querySelector('.c-bubble__text').textContent.length : 0) });
      s.d.dispatchEvent(new s.W.Event('wheel')); s.box.scrollTop = 1e6; s.box.scrollTop -= up; const at = s.box.scrollTop, gaps = [];
      for (let i = 1; i <= 6; i++) { update(s, 'g', 'start ' + 'word '.repeat(20 * i)); await s.wait(30); gaps.push(s.box.scrollHeight - s.box.scrollTop - s.box.clientHeight); }
      out[name] = [s.box.scrollTop === at, Math.max(...gaps) < 1]; s.close();
    }
    ok(out.end.join() === 'false,true' && out.little.join() === 'true,false' && out.far.join() === 'true,false' && out['normal, little'].join() === 'false,true', 'ag2 B (C4): while an answer grows, the reader at the end stays at the end and a reader who is a little or far up keeps the place; a normal chat is as before — ' + JSON.stringify(out));
  }
  {
    const s = await K.boot({ state: '1', items: [txt('m1', false, T, '# a', { })] }), look = () => [md(s), /edited/i.test(row(s, 'm1').textContent), row(s, 'm1').hasAttribute('data-agent-text')].join();
    update(s, 'm1', '# b'); await s.wait(); const a = look();
    s.push('setAgentChat', '0', '0'); await s.wait(); const b = look();
    s.push('setAgentChat', '1', '0', '1'); await s.wait(); const c = look(); const n = s.W.__p1bFull;
    s.push('setAgentChat', '1', '1', '1'); await s.wait();
    ok(a === 'm1,false,true' && b === ',true,false' && c === a && s.W.__p1bFull === n, 'ag2 B (C5): the switch of the chat changes every row at once, "offline" draws no row again — ' + JSON.stringify([a, b, c]));
    s.close();
  }
  {
    const s = await K.boot({ state: '1', items: [txt('m1', false, T, 'see [the bank](https://evil.example.com/a?b=1)\n\n```sh\nrm -rf x\n```')] }), copied = []; let answer = true;
    s.W.__spixiNativeCopy = (t) => { copied.push(t); return s.W.Promise.resolve(answer); };
    const a = row(s, 'm1').querySelector('.c-bubble__link'), n = s.sent.length, modal = () => s.d.querySelector('.c-modal');
    a.click(); const shown = modal() && modal().textContent.includes('https://evil.example.com/a?b=1'), quiet = !s.sent.slice(n).some((x) => !/chatoverlay/.test(x));
    const press = (last) => { const all = modal() ? [...modal().querySelectorAll('button')] : []; const b = last ? all.pop() : all[0]; if (b) b.click(); }; press(true); await s.wait(500); const sent = s.sent.slice(n).filter((x) => !/chatoverlay/.test(x)).join();
    const b = row(s, 'm1').querySelector('.c-agent-md__copy'), word = () => [b.textContent, row(s, 'm1').querySelector('[role="status"]').textContent].join('/');
    b.click(); await s.wait(); const yes = word(); answer = false; b.click(); await s.wait(); const no = word(), toast = /Couldn/.test(s.d.body.textContent);
    ok(shown && quiet && sent === 'ixian:openLink:https://evil.example.com/a?b=1' && copied.join('|') === 'rm -rf x|rm -rf x' && yes === 'Copied/Copied' && no === 'Copy/' && toast,
      'ag2 B (C6): a link asks with the whole address before anything goes out; Copy takes the code alone and never claims a copy that failed — ' + JSON.stringify({ shown, quiet, sent, copied, yes, no, toast }));
    s.close();
  }
  {
    const s = await K.boot({ state: '1', items: [txt('m1', false, T, '# T **a** _b_ [l](https://e.co) | c |'), txt('m2', true, T + 5, 'why?', { replyTo: 'm1' })] });
    const quote = row(s, 'm2').querySelector('.c-bubble__reply-text').textContent;
    ok(quote === '# T *a* b [l](https://e.co) | c |', 'ag2 B (C7): a quote of an answer is the plain text with the marks of every chat taken out: the words stay — ' + JSON.stringify(quote));
    s.close();
  }
  {
    const LINK = '\n\nsee https://a.example.com now', long = ANSWER + '\n\n' + 'word '.repeat(900) + LINK, out = {};
    const same = (x) => x.replace(/agent-md-\d+/g, 'N').replace(/ (?:class=""|tabindex="-?\d"|data-rove-off="\d?")/g, '');
    for (const [name, from, to, links] of [['up', ANSWER, long, 0], ['down', long, ANSWER + LINK, 4], ['short', 'x', ANSWER + LINK, 4]]) {
      const s = await K.boot({ state: '1', items: [txt('m1', false, T, from)] }), n = s.W.__p1bFull; update(s, 'm1', to); await s.wait();
      const grown = same(body(s, 'm1').innerHTML), inPlace = s.W.__p1bFull === n; s.push('addThem', ...txt('m9', false, NOW, 'x').a); await s.wait();
      out[name] = [inPlace, s.W.__p1bFull > n, grown === same(body(s, 'm1').innerHTML), body(s, 'm1').querySelectorAll('.c-bubble__link').length === links].join(); s.close();
    }
    /* the focus was on a link of the last paragraph */
    const s = await K.boot({ state: '1', items: [txt('m1', false, T, 'a\n\nhttps://e.co')] }); row(s, 'm1').querySelector('.c-bubble__link').focus(); update(s, 'm1', 'a\n\nhttps://e.co and'); await s.wait(); out.focus = s.d.activeElement === row(s, 'm1'); s.close();
    /* a reader a little way up: the button to the end comes with the growth; its tap takes the reader along */
    const items = Array.from({ length: 30 }, (_, i) => txt('r' + i, i % 4 === 0, T + i, 'row ' + i)).concat(txt('g', false, T + 90, 'start')), g = await K.boot({ state: '1', items });
    K.geom(g, { heightOf: (n) => (n.dataset && n.dataset.msgid === 'g' ? 40 + n.querySelector('.c-bubble__text').textContent.length : 0) }); g.d.dispatchEvent(new g.W.Event('wheel')); g.box.scrollTop = 1e6; g.box.scrollTop -= 100; g.box.dispatchEvent(new g.W.Event('scroll'));
    const stl = g.d.querySelector('.c-scroll-latest'), gap = () => g.box.scrollHeight - g.box.scrollTop - g.box.clientHeight, before = stl.hasAttribute('data-visible');
    update(g, 'g', 'start ' + 'word '.repeat(60)); await g.wait(); out.button = [before, stl.hasAttribute('data-visible')].join();
    g.box.scrollTo = () => {}; stl.click(); update(g, 'g', 'start ' + 'word '.repeat(80)); await g.wait(); out.along = gap() < 1;
    g.box.scrollTop -= 100; stl.click(); g.d.dispatchEvent(new g.W.Event('wheel')); update(g, 'g', 'start ' + 'word '.repeat(100)); await g.wait(); out.free = gap() > 100; g.close();
    ok(['up', 'down', 'short'].every((k) => out[k] === 'true,true,true,true') && out.focus && out.button === 'false,true' && out.along && out.free, 'ag2 B (C8): a row that grew over the limit for links, or shrank under it, is the row of a full draw; the focus stays in the row; the button to the end appears, and its tap goes on to the end of a longer answer, until the reader moves the log — ' + JSON.stringify(out));
  }
}
