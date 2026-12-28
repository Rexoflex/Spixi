/* The look of an agent chat (section B of src/styles/agent.css) and the page that is not one. Breaks: breaks-b.mjs.
 * LIMIT: jsdom paints nothing. Pixels and contrast were measured in Chrome. */
import { agentKit } from './b-kit.mjs';
export default async function (h) {
  const { ok, root, stripCssComments, readFileSync, join } = h;
  const K = agentKit(h);
  const css = readFileSync(join(root, 'src/styles/agent.css'), 'utf8');
  const rulesOf = (text) => [...text.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, '$1')
    .matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sels: m[1].split(',').map((x) => x.trim()), decl: m[2].trim() }));
  const rules = rulesOf(stripCssComments('/*' + css.slice(css.indexOf('B · the chat page'), css.indexOf('C · the mark')) + '*/'));
  /* the whole file: each selector needs an agent hook of its own; free are only the two rules that define the ground token */
  const token = /^:root(?:\[data-theme="dark"\])? --surface-agent-answer: [^;]+;$/;
  const all = rulesOf(stripCssComments(css)), hooked = (x) => /\[data-agent(?:-chat|-text|-field|-large|-size|-more)?(?:=[^\]]*)?\]|\.c-agent-|\[data-mode="stop"\]|\[data-stopping\]|\[data-type="working"\]/.test(x.replace(/:not\([^)]*\)/g, ''));
  const free = all.filter((r) => !token.test(r.sels.join() + ' ' + r.decl)).flatMap((r) => r.sels).filter((x) => !hooked(x));
  const bare = (x) => x.replace(/::?(?:before|after|focus-visible|active)/g, '');
  const look = rules.flatMap((r) => r.sels).filter((x) => !/\.c-agent-ask/.test(x));

  /* (L1) every rule of the look matches the agent chat only */
  {
    const s = await K.boot({ state: '1' });
    s.root.setAttribute('data-desktop', '');
    s.box.setAttribute('data-selecting', ''); for (const r of s.box.querySelectorAll('[data-msgid]')) { r.dataset.selected = ''; if (!r.querySelector('.c-bubble-row__more')) r.append(Object.assign(s.d.createElement('button'), { className: 'c-bubble-row__more' })); }
    s.W.Spixi.addReactions(s.d.querySelector('[data-msgid="m1"]'), { reactions: [{ emoji: '❤️', count: 1 }] });
    s.d.querySelector('[data-msgid="m2b"]').dataset.logEnd = ''; s.d.querySelector('[data-msgid="m2"]').dataset.mentionPulse = '';
    s.d.querySelector('[data-msgid="m1"] .c-bubble').prepend(Object.assign(s.d.createElement('div'), { className: 'c-bubble__reply' }));
    const hits = () => look.filter((x) => s.d.querySelector(bare(x)));
    const on = hits(); s.root.removeAttribute('data-agent-chat'); const off = hits();
    ok(all.length > rules.length + 10 && !free.length && look.length > 15 && on.length === look.length && off.length === 0, 'ag1 B (L1): each of the ' + look.length + ' selectors of the look finds its part in an agent chat and nothing without the attribute; every selector of the file needs an agent hook — free: ' + JSON.stringify(free) + ' idle: ' + JSON.stringify(look.filter((x) => !on.includes(x))) + ' leaking: ' + JSON.stringify(off));
    s.close();
  }
  /* (L2) the soft bubble is for a received text only, and comes and goes with the state */
  {
    const s = await K.boot({ state: '1' });
    const soft = () => [...s.d.querySelectorAll('[data-agent-text]')].map((n) => n.dataset.msgid).join();
    const out = { load: soft() };
    s.push('addThem', ...K.txt('m9', false, K.NOW, 'new').a); await s.wait(); out.message = soft();
    s.push('setAgentChat', '0', '0'); out.off = soft();
    s.push('setAgentChat', '1', '0'); out.on = soft();
    ok(out.load === 'm1,m2,m2b' && out.message === 'm1,m2,m2b,m9' && out.off === '' && out.on === 'm1,m2,m2b,m9', 'ag1 B (L2): the received texts take the soft bubble; sent, payment and lone emoji rows do not — ' + JSON.stringify(out));
    s.close();
  }
  /* (L3) no pattern there only, and the stored choice is not touched */
  {
    const s = await K.boot({});
    const canvas = s.d.querySelector('.c-chat-canvas');
    const none = () => rules.some((r) => /--chat-pattern-opacity:\s*0\s*;/.test(r.decl) && /--chat-pattern-glow:\s*none/.test(r.decl) && r.sels.some((x) => canvas.matches(x)));
    const own = () => [s.root.getAttribute('data-chat-pattern'), s.root.getAttribute('data-chat-ground'), s.root.style.getPropertyValue('--chat-pattern-opacity'), s.W.localStorage.getItem('spixi.chat.pattern')].join('|');
    const was = own(), before = none(), n = s.writes.length;
    s.push('setAgentChat', '1', '0'); const during = none(), same = own() === was;
    s.push('setAgentChat', '0', '0');
    const wrote = s.writes.slice(n).filter((k) => /^spixi\.chat\./.test(k));
    ok(!before && during && !none() && same && own() === was && wrote.length === 0 && /alpha-1\)\|1$/.test(was), 'ag1 B (L3): an agent chat has no pattern, and the stored pattern is neither written nor changed — ' + JSON.stringify({ before, during, was, wrote }));
    s.close();
  }
  /* (L4) C# that never pushes: no attribute, no node, no mark, today's sub-line */
  {
    const s = await K.boot({});
    s.push('setOnlineStatus', 'Offline', String(K.NOW - 4000)); await s.wait();
    const found = s.d.querySelectorAll('[data-agent-chat], [data-agent-text], [class*="c-agent-"]').length;
    ok(found === 0 && s.sub() === s.W.Spixi.formatLastSeen(K.NOW - 4000, {}) && s.bars.every((b) => b.agent !== true) && s.errs.length === 0, 'ag1 B (L4): with no push the page has no agent attribute, node or avatar flag — ' + found + ' ' + s.sub() + ' ' + s.errs.join());
    s.close();
  }
  /* (L5) the avatar flag follows the state */
  {
    const s = await K.boot({}), flag = async (v) => { s.push('setAgentChat', v, '0'); await s.wait(); return s.bars[s.bars.length - 1].agent === true; };
    const n = s.bars.length, on = await flag('1'), painted = s.bars.length > n, ask = await flag('ask');
    ok(on && painted && !ask, 'ag1 B (L5): "1" repaints the top bar with agent: true, the question does not — ' + JSON.stringify({ on, painted, ask }));
    s.close();
  }

  /* the cascade of the built page (its own <style> blocks and the linked sheets, in document order): the winner of a property on an
     element, by specificity. jsdom applies no media query, so `reduced` picks the reduced-motion blocks. */
  const winner = (s, el, props, reduced) => {
    let best = null, n = 0;
    const spec = (sel) => { const x = sel.replace(/:not\(([^)]*)\)/g, ' $1'), k = (re) => (x.match(re) || []).length; return k(/#[\w-]+/g) * 1e6 + (k(/\.[\w-]+/g) + k(/\[[^\]]+\]/g) + k(/(?<!:):(?!:)[\w-]+/g)) * 1e3 + k(/(?:^|[\s>+~])[a-z][\w-]*/gi); };
    const walk = (list) => { for (const r of list) {
      if (r.cssRules && r.media) { const m = r.media.mediaText; if (reduced && /prefers-reduced-motion:\s*reduce/.test(m)) walk(r.cssRules); continue; }
      if (!r.selectorText || !r.style) continue;
      const v = props.map((p) => r.style.getPropertyValue(p)).find(Boolean); if (!v) continue;
      for (const sel of r.selectorText.split(/,(?![^(]*\))/)) { let hit = false; try { hit = el.matches(sel.trim()); } catch (e) { /* a pseudo-element */ } if (hit) { const at = [spec(sel), n++]; if (!best || at[0] >= best.at[0]) best = { at, v }; } }
    } };
    for (const sh of s.d.styleSheets) walk(sh.cssRules);
    return best ? best.v : '';
  };
  /* (L6) the photos of an album are rows inside a row: the look does not touch them */
  {
    const photos = [0, 1, 2].map((i) => K.photo('p' + i, false, K.T + 5, 'IMG_' + i + '.jpg', '0123456789abcdef|' + i + '|3|'));
    const s = await K.boot({ state: '1', items: [K.txt('m1', false, K.T, 'Here they are.'), ...photos] });
    const cells = [...s.d.querySelectorAll('.c-mgrid .c-bubble-row[data-direction="received"]')];
    const onCells = all.flatMap((r) => r.sels).map(bare).filter((x) => cells.some((c) => c.matches(x)));
    ok(cells.length === 3 && !onCells.length, 'ag1 B (L6): in an album of a received group no rule of agent.css matches one of its ' + cells.length + ' photo rows — ' + JSON.stringify(onCells));
    s.close();
  }
  /* (L7) the highlight of a jump leaves the ground opaque; the ring stands on the row, not on the text */
  {
    const s = await K.boot({ state: '1' });
    const row = s.d.querySelector('[data-msgid="m2"]'), text = row.querySelector('.c-bubble');
    row.setAttribute('data-mention-pulse', '');
    const out = {};
    for (const reduced of [false, true]) {
      const get = (el, ...p) => winner(s, el, p, reduced), shade = reduced ? get(row, 'box-shadow') : /@keyframes c-agent-jump\s*\{([\s\S]*?)100%/.exec(stripCssComments(css))[1];
      out[reduced ? 'reduced' : 'motion'] = {
        ground: get(row, 'background', 'background-color').includes('--surface-agent-answer'), radius: get(row, 'border-radius') === 'var(--radius-20)',
        run: get(row, 'animation-name', 'animation') === (reduced ? 'none' : 'c-agent-jump'), wash: /inset 0 0 0 100vmax var\(--surface-select-row\)/.test(shade) && /inset 0 0 0 var\(--outline-width-2\) var\(--outline-select-ring\)/.test(shade),
        frames: !/background/.test(/@keyframes c-agent-jump\s*\{[\s\S]*?\n\}/.exec(stripCssComments(css))[0]),
        text: get(text, 'animation-name', 'animation') === 'none' && get(text, 'box-shadow') === 'none' };
    }
    ok(Object.values(out).every((o) => Object.values(o).every(Boolean)), 'ag1 B (L7): the wash of a jump lies over the opaque ground and its ring on the row, with motion and without — ' + JSON.stringify(out));
    s.close();
  }
  /* (L8) the newest message keeps the height of a reaction free */
  {
    const s = await K.boot({ state: '1', items: [K.txt('m1', false, K.T, 'One'), K.txt('m2', false, K.T + 5, 'Two')] });
    s.W.Spixi.addReactions(s.d.querySelector('[data-msgid="m2"]'), { reactions: [{ emoji: '❤️', count: 1 }] });
    const of = (id, cls) => winner(s, s.d.querySelector('[data-msgid="' + id + '"] ' + cls), ['min-height'], false);
    const end = of('m2', '.c-bubble__meta'), pill = of('m2', '.c-reactions__pill'), older = of('m1', '.c-bubble__meta');
    ok(!!pill && end === pill && !older, 'ag1 B (L8): the last line of the newest message is as high as a reaction, an older one is not — ' + JSON.stringify({ end, pill, older }));
    s.close();
  }
  /* (L9) select mode makes each soft bubble higher (a model: +24 px); the reader keeps the place when it starts and when it ends */
  {
    const items = Array.from({ length: 60 }, (_, i) => K.txt('r' + i, i % 4 === 0, K.T + i * 400, 'row ' + i));
    const out = {};
    for (const [name, state, at] of [['end', '1', 1e6], ['up', '1', 900], ['cut at the top', '1', 900], ['normal chat', null, 900]]) {
      const s = await K.boot({ state, items });
      K.geom(s, { heightOf: (n) => (n.dataset && n.dataset.direction === 'received' ? 60 + (s.box.dataset.selecting !== undefined ? 24 : 0) : 0) });
      s.box.scrollTop = at; await s.wait();
      const top = (n) => n.getBoundingClientRect().top, gap = () => s.box.scrollHeight - s.box.scrollTop - s.box.clientHeight;
      const cut = name === 'cut at the top';
      const row = [...s.box.querySelectorAll('[data-direction="received"]')].filter((n) => (cut ? top(n) + n.getBoundingClientRect().height > 100 : top(n) > 500 && top(n) < 800))[cut ? 'shift' : 'pop']();
      if (cut) { s.box.scrollTop += top(row) - 80; await s.wait(); }
      const seen = cut ? row.nextElementSibling : row;   // the first row whose start is in view
      const see = () => [Math.round(top(seen)), gap() < 1, s.box.scrollTop], a = see();
      row.dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })); await s.wait(20);
      const b = see(), was = s.box.dataset.selecting !== undefined;
      s.d.body.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await s.wait(20);
      const c = see();
      out[name] = { ok: was && s.box.dataset.selecting === undefined && (name === 'end' ? a[1] && b[1] && c[1] : name !== 'normal chat' ? (!cut || top(row) < 100) && a[0] === b[0] && b[0] === c[0] && !b[1] : a[2] === b[2] && b[2] === c[2] && b[0] > a[0]), before: a, in: b, after: c };
      s.close();
    }
    ok(Object.values(out).every((o) => o.ok), 'ag1 B (L9): select mode keeps the end of the log or the pressed row in its place (the next one when the pressed row is cut at the top), at its start and at its end; a normal chat is not touched — ' + JSON.stringify(out));
  }
  /* (L10) Calm: the pale colours only in an agent chat with the default canvas and no picked bubble colour; the composer and the root do not take them */
  {
    const part = rulesOf(stripCssComments('/*' + css.slice(css.indexOf('D · Calm'), css.indexOf('/* ═══ E')))).flatMap((r) => r.sels), calm = [...new Set([...part, ...all.flatMap((r) => r.sels).filter((x) => /\[data-chat-ground/.test(x))])];
    /* the page of this pin has no quote, voice, code or file: each selector must carry the whole hook as text */
    const loose = calm.filter((x) => !x.startsWith(':root[data-agent-chat][data-chat-ground="flat"]:not([data-chat-sent])'));
    const shell = readFileSync(join(root, 'src/shells/chat.html'), 'utf8'), ids = (n) => [...new RegExp('const ' + n + ' = \\[([^\\]]*)\\]').exec(shell)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const grounds = ids('CHAT_GROUND_IDS'), sents = ids('CHAT_SENT_IDS');
    const s = await K.boot({ state: '1' }), log = s.d.querySelector('.messages'), canvas = s.d.querySelector('.c-chat-canvas');
    const start = [s.root.getAttribute('data-chat-ground'), s.root.hasAttribute('data-chat-sent')].join();
    const set = (agent, ground, sent, theme) => { for (const [k, v] of [['data-agent-chat', agent ? '' : null], ['data-chat-ground', ground], ['data-chat-sent', sent], ['data-theme', theme]]) v === null ? s.root.removeAttribute(k) : s.root.setAttribute(k, v); };
    const hits = () => calm.filter((x) => [s.root, ...s.d.querySelectorAll('*')].some((n) => n.matches(bare(x)))).length;
    const got = () => [winner(s, canvas, ['--gradient-chat']), winner(s, log, ['--surface-agent-answer']), winner(s, log, ['--surface-bubble-sent'])].map((x) => x.trim()).join(' ');
    const out = {}, leak = [];
    for (const theme of ['light', 'dark']) {
      set(true, 'flat', null, theme); out[theme] = got();
      for (const g of grounds) for (const c of [null, ...sents]) for (const agent of [true, false]) if (!(agent && g === 'flat' && c === null)) { set(agent, g, c, theme); if (hits()) leak.push([theme, agent, g, c].join()); }
    }
    set(true, 'flat', null, 'light');
    const outside = calm.filter((x) => [...s.d.querySelectorAll('*')].some((n) => n.matches(bare(x)) && n !== canvas && !n.closest('.messages')) || s.root.matches(bare(x)));
    ok(start === 'flat,false' && grounds.length === 7 && sents.length === 6 && part.length > 10 && !loose.length && !leak.length && !outside.length && out.light === '#FBFCFD #F1F3F6 #DCE7FB' && out.dark === 'var(--neutral-900) var(--neutral-800) #1D2C48',
      'ag1 B (L10): the calm colours stand in an agent chat on the default colours only, on the canvas and in the message log only — ' + JSON.stringify({ start, out, leak: leak.slice(0, 5), leaks: leak.length, outside, loose }));
    /* (L11) the contrast of the own text, its time and its three status signs, from the values of the file and the tokens (WCAG 2). Links, mentions, code, voice and
       the cards were measured in Chrome, not here. */
    const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8'), low = {};
    const hex = (v, n = 0) => { const m = /^var\((--[\w-]+)\)$/.exec(v.trim()); return m && n < 6 ? hex(winner(s, log, [m[1]]) || winner(s, s.root, [m[1]]) || (new RegExp(m[1] + ':\\s*([^;]+);').exec(stripCssComments(tokens)) || ['', ''])[1], n + 1) : v.trim(); };
    const lum = (v) => { const m = /^#([0-9a-f]{6})$/i.exec(v); if (!m) return NaN; const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return Math.round((x + 0.05) / (y + 0.05) * 100) / 100; };
    let good = true;
    for (const theme of ['light', 'dark']) {
      set(true, 'flat', null, theme); const v = (n) => winner(s, log, [n]), own = v('--surface-bubble-sent');
      const text = ['--text-bubble-sent', '--text-bubble-sent-meta'].map((n) => ratio(v(n), own)), sign = ['--icon-bubble-delivered', '--icon-bubble-read', '--icon-bubble-failed'].map((n) => ratio(v(n), own));
      const step = [ratio(winner(s, canvas, ['--gradient-chat']), v('--surface-agent-answer')), ratio(winner(s, canvas, ['--gradient-chat']), own)];
      low[theme] = { text, sign, step }; good = good && text.every((x) => x >= 4.5) && sign.every((x) => x >= 3) && step.every((x) => x >= 1.07) && v('--bubble-meta-opacity-sent') === '1';
    }
    ok(good, 'ag1 B (L11): on the pale own bubble the text and its time have 4.5:1 and the status signs 3:1, and an answer and a bubble stand out from the canvas — ' + JSON.stringify(low));
    s.close();
  }
}
