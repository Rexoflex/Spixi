/* bub1, the look that a rule can prove: the BUILT chat.html in jsdom (the rules that match) and numbers that are computed. Breaks: breaks.mjs.
 *   Q1 every quote (text, photo, voice, file, GIF; received and sent): a straight 4 px line that is its own part, no side border, round corners on all
 *      sides, at most two lines of text, a soft ground of the person's colour, never the black one · Q2 the name of the quoted person on that soft
 *      ground, 12 colours × every received bubble × both themes, and my own bubble's white on the box of the quote for every colour that can be picked: ≥ 4.5 : 1 ·
 *      Q3 the line over the message field is as thick, and straight · R1 one ring and one circle for all: the parts are made in one place, and every bubble with a
 *      ring or a circle has that one; reduced motion stops the ring · R2 the inks on the round button hold 3 : 1 for every colour that can be picked ·
 *      R3 the small signs that a name must carry: all decoration is hidden from a screen reader, all buttons are named.
 * LIMITS: jsdom has no layout; the grounds of Q2 and R2 are read from the token sheet (hex values and one level of a ramp name). Heights, widths and wraps are measured in Chrome (the review brief). */
import { bubKit } from './kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join, stripCode, stripCssComments } = h, K = bubKit(h);
  const css = (f) => stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8')), src = (f) => stripCode(readFileSync(join(root, 'src/components', f), 'utf8'));
  const hex = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v = Math.round(v) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hsl = (H, S, L) => { S /= 100; L /= 100; const a = S * Math.min(L, 1 - L), f = (n) => { const k = (n + H / 30) % 12; return 255 * (L - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
  const tokens = css('tokens.css'), ramp = (n) => { const m = new RegExp('--' + n + ':\\s*(#[0-9a-fA-F]{6})').exec(tokens); return m && m[1]; };
  const values = (text, name) => [...text.matchAll(new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6}|var\\(--([\\w-]+)\\))', 'g'))].map((m) => (m[2] ? ramp(m[2]) : m[1])).filter(Boolean);
  const s = await K.open([K.text('t1', { text: 'A long text of two lines that somebody wrote' }), K.file('t2', { me: 1, done: 1, pct: 100 }), K.text('t3', { text: 'x', voice: '18000' }), K.text('t4', { text: 'https://media.tenor.com/abc/x.gif' }), K.file('t5', { name: 'p.jpg', done: 1, pct: 100 }),
    ...['t1', 't2', 't3', 't4', 't5'].flatMap((t, i) => [K.text('q' + i, { text: 'answer', reply: t }), K.text('w' + i, { text: 'answer', reply: t, me: 1 })])]);
  {
    const quotes = [...s.d.querySelectorAll('#messages .c-bubble__reply')], seen = quotes.map((q) => {
      const r = s.rules(q), line = s.rules(q, '::before'), t = s.rules(q.querySelector('.c-bubble__reply-text')), sent = q.closest('.c-bubble-row').dataset.direction === 'sent';
      return [/border-radius: var\(--radius-8\)/.test(r), /border: 0/.test(r) && !/border-inline-start|border-left/.test(r), /width: var\(--spacing-4\)/.test(line) && /inset-block: 0/.test(line) && /background: var\(--reply-line\)/.test(line), /-webkit-line-clamp: 2/.test(t) && !/nowrap/.test(t),
        /background: hsla\(var\(--reply-h, 220\), var\(--sender-label-s\), var\(--reply-label-l\), 0\.12\)/.test(r) && !/received-quote/.test(r), sent === /--reply-line: var\(--text-bubble-sent\)/.test(r)].map(Number).join('');
    });
    const wide = ramp('x') === null && /--spacing-4:\s*4px/.test(tokens), others = [css('agent.css'), css('components/message-bubble.css')].join('\n').split('}').filter((b) => /c-bubble__reply\b(?!-)[^{]*\{/.test(b) && /received-quote|border-inline-start/.test(b.split('{')[1])).length;
    ok(quotes.length === 10 && seen.every((x) => x === '111111') && wide && !others, 'bub1 (Q1): ten quotes, one look: a straight line in a box with round corners, two lines of text, a soft ground — ' + JSON.stringify({ n: quotes.length, seen: [...new Set(seen)], wide, others }));
  }
  {
    const mb = css('components/message-bubble.css'), agent = css('agent.css'), H = s.W.Spixi.IDENTITY_HUES, low = []; let min = 99, grounds = 0;
    const light = [...new Set(['#ffffff', ...values(agent, 'surface-agent-answer').filter((x) => lum(hex(x)) > 0.5)])], dark = [...new Set([...values(tokens, 'surface-bubble-received'), ...values(agent, 'surface-bubble-received')].filter((x) => lum(hex(x)) < 0.1))];
    for (const [pre, S, G] of [['', 62, light], ['[data-theme="dark"] ', 70, dark]]) for (let i = 0; i < 12; i++) {
      const at = mb.indexOf('\n' + pre + '.c-bubble__sender[data-idhue="' + i + '"], ' + pre + '.c-bubble__reply[data-idhue="' + i + '"] {'), L = Number((/--reply-label-l: (\d+)%/.exec(mb.slice(at, at + 260)) || [])[1]);
      for (const g of G) { const c = hsl(H[i], S, L), v = at < 0 || !L ? 0 : cr(c, mix(c, hex(g), 0.12)); grounds++; min = Math.min(min, v); if (!(v >= 4.5)) low.push([pre ? 'dark' : 'light', i, g, v.toFixed(2)].join(' ')); }
    }
    const blocks = tokens.split('}').filter((b) => /--surface-bubble-sent: #/.test(b)), sent = blocks.map((b) => [values(b, 'surface-bubble-sent')[0], /--surface-bubble-sent-quote: rgba\(0, 0, 0, 0\.14\)/.test(b)]);
    const own = sent.map(([c, deep]) => [c, cr([255, 255, 255], deep ? mix([0, 0, 0], hex(c), 0.14) : mix([255, 255, 255], hex(c), 0.12))]).filter(([, v]) => v < 4.5).map(([c, v]) => c + ' ' + v.toFixed(2)), wash = /--surface-wash-on-hero: rgba\(255, 255, 255, 0\.12\)/.test(tokens) && /--surface-bubble-sent-quote: var\(--surface-wash-on-hero\);/.test(tokens) && /background: var\(--surface-bubble-sent-quote\);/.test(mb);
    ok(light.length > 1 && dark.length > 1 && !low.length && sent.length > 8 && !own.length && wash, 'bub1 (Q2): the quoted person\'s name reads on its soft ground, and my own bubble\'s ink on its wash — ' + JSON.stringify({ grounds, min: min.toFixed(2), low, sent: sent.length, own }));
  }
  {
    const line = /\.c-composer__ctx-info \{[^}]*border-inline-start: 4px solid/.test(css('components/composer.css'));
    ok(line, 'bub1 (Q3): the line of the reply over the message field is 4 px, as in the quote');
  }
  {
    const files = readdirSync(join(root, 'src/components')).filter((f) => /\.js$/.test(f)), circles = files.filter((f) => /bubble|composer|txlist/.test(f) && /createElementNS/.test(src(f))), dots = files.filter((f) => /'c-marked__dot'/.test(src(f)));
    const S = s.W.Spixi, box = s.d.createElement('div'); box.className = 'messages'; s.d.body.append(box); const add = (n) => { box.append(n); return n; };
    const ring = [add(S.createFileBubble({ name: 'a.pdf', state: 'progress', progress: 40, strings: {} })), add(S.createImageFileBubble({ name: 'a.jpg', state: 'progress', progress: 40, strings: {} })), add(S.createMessageBubble({ direction: 'sent', voice: { durMs: 5000, sending: 'inline' }, strings: {} }))].map((n) => n.querySelectorAll('.c-ring > .c-ring__arc').length + ':' + (n.querySelector('.c-ring') || { dataset: {} }).dataset.mode);
    const mark = [add(S.createPaymentBubble({ role: 'sent', status: 'completed', amount: '1', strings: {} })), add(S.createCallBubble({ title: 'x', strings: {}, onCallBack() {} })), add(S.createAppBubble({ name: 'x', state: 'joined', strings: {} })), add(S.createMessageBubble({ voice: { durMs: 5000, who: { name: 'A' } }, strings: {} })), add(S.createTxItem({ name: 'x', face: { name: 'A' }, amount: '1', strings: {} }))].map((n) => n.querySelectorAll('.c-marked > .c-marked__dot').length);
    const mb = css('components/message-bubble.css'), still = /@media \(prefers-reduced-motion: reduce\) \{\s*\.c-ring\[data-mode="turn"\] \{ animation: none; \}\s*\.c-ring\[data-mode="turn"\] \.c-ring__arc \{ stroke-dasharray: 100 0; \}/.test(mb);
    ok(circles.join() === 'bubble-parts.js' && dots.join() === 'avatar.js' && ring.join() === '1:pct,1:pct,1:turn' && mark.join() === '1,1,1,1,1' && still, 'bub1 (R1): one ring and one circle, made in one place, for every bubble and the transaction list — ' + JSON.stringify({ circles, dots, ring, mark, still }));
    const deco = [...box.querySelectorAll('.c-marked, svg')].filter((n) => !n.closest('[aria-hidden="true"], [role="img"], [role="progressbar"], button[aria-label], .c-txlist-item')).length, noName = [...s.d.querySelectorAll('#messages button, .messages button')].filter((b) => !(b.getAttribute('aria-label') || b.textContent.trim())).length;
    ok(!deco && !noName, 'bub1 (R3): the signs are hidden from a screen reader or named, every button has a name — ' + JSON.stringify({ deco, noName }));
  }
  {
    const low = [], W = [255, 255, 255], K0 = [0, 0, 0], sheet = [26, 28, 31]; let n = 0;
    /* tokens.css --chat-accent*: light: white on the colour, the colour on 16 % of it over white · dark: the lift of the colour toward white on 38 % of it over the sheet */
    const mixes = /--chat-accent-tonal: color-mix\(in srgb, var\(--surface-bubble-sent\) 16%, #FFFFFF\)/.test(tokens) && /--chat-accent-tonal: color-mix\(in srgb, var\(--surface-bubble-sent\) 38%, #1A1C1F\)/.test(tokens) && /--chat-accent-ink-sent: color-mix\(in srgb, var\(--surface-bubble-sent\), #000000 22%\)/.test(tokens) && /--chat-accent-ink: color-mix\(in srgb, var\(--surface-bubble-sent\), #FFFFFF 50%\)/.test(tokens);
    for (const c of new Set(values(tokens, 'surface-bubble-sent'))) {
      const q = hex(c);
      for (const [name, a, b, need] of [['white on the fill', W, q, 4.5], ['light, received', q, mix(q, W, 0.16), 3], ['light, sent', mix(K0, q, 0.22), mix(q, W, 0.16), 3], ['dark', mix(W, q, 0.5), mix(q, sheet, 0.38), 3]]) { const v = cr(a, b); n++; if (!(v >= need)) low.push(c + ' ' + name + ' ' + v.toFixed(2)); }
    }
    const round = /\.c-round \{[^}]*background: var\(--chat-accent-fill\);\s*color: var\(--chat-accent-on\)/.test(css('components/message-bubble.css')) && /\.c-round\[data-tone="tonal"\] \{ background: var\(--chat-accent-tonal\); color: var\(--chat-accent-ink-recv\); \}/.test(css('components/message-bubble.css'));
    ok(!low.length && n > 40 && mixes && round, 'bub1 (R2): the sign on the round button reads for every colour of the chat — ' + JSON.stringify({ n, low, mixes, round }));
  }
  s.W.close();
}
