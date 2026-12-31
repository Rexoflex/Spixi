/* pages1, part C, the looks that a rule can prove: the style sheets, the BUILT pages in jsdom, numbers that are computed. Breaks: breaks.mjs.
 *   L1 the dark ink of the second line and of a received message reads (4.5 : 1) on every ground it can stand on, also pressed or under the mouse
 *   L2 every class with a pointer cursor reacts to a mouse: a hover of its own, the class u-hover, or a word in the list below that says why not
 *   L3 the wash of u-hover is for a mouse only and leaves a disabled button alone · L4 Copy stands on every code block, received and mine, in every
 *      chat, and copies the code alone · L5 a contact with no shared group has no such section, one with groups has it; the corner of a media tile is 12
 *   L6 a long name of a caller, the size of a big amount, the buttons of a long dialog: the rules that hold them in view
 *   L7 the words of a quote in my own light bubble of an agent chat read on the box of that quote
 * LIMITS: L2 reads source text (a class in a string of src, a selector); a new way to write it is a red row, and a hover that nobody sees would pass.
 * L6 is the text of rules; what a page of 320 to 640 px paints is layout.mjs, by hand in Chromium. */
import { pageKit, addr } from './kit.mjs';
import { formatKit } from '../pins-ag2/b-kit.mjs';
export default async function (h) {
  const { root, readFileSync, readdirSync, join, stripCssComments, stripCode, sleep } = h, P = pageKit(h), { row } = P;
  const css = (f) => stripCssComments(readFileSync(join(root, 'src/styles', f), 'utf8')), parts = readdirSync(join(root, 'src/styles/components')).filter((f) => /\.css$/.test(f));
  const sheets = ['base.css', 'agent.css', ...parts.map((f) => 'components/' + f)], all = sheets.map(css).join('\n');
  const rules = (t) => [...t.matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => [x.trim(), m[2]]));
  const hex = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), over = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const tokens = css('tokens.css'), words = (t) => Object.fromEntries([...t.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const block = (sel) => Object.assign({}, ...rules(tokens).filter(([x]) => x === sel).map(([, d]) => words(d)));
  const light = block(':root'), dark = { ...light, ...block('[data-theme="dark"]') };
  const value = (set, n) => { let v = set[n]; for (let i = 0; i < 9 && /^var\(/.test(v || ''); i++) v = set[/--([\w-]+)/.exec(v)[1]]; return v || ''; };
  {
    const GROUNDS = ['screen', 'topbar', 'card', 'card-raised', 'card-hover', 'card-pressed', 'sheet', 'sheet-card', 'sheet-card-hover', 'sheet-card-pressed', 'menu', 'input', 'input-sheet', 'account-row-hover', 'account-row-selected', 'account-row-pressed',
      'select-row-gap', 'bubble-received', 'bubble-received-quote', 'composer-pill', 'interactive-hover', 'interactive-pressed', 'interactive-selected', 'interactive-hover-sheet', 'interactive-pressed-sheet', 'settings-card', 'settings-card-sheet', 'notice-card', 'card-sent'];
    const canvases = [...new Set([...tokens.matchAll(/--surface-bubble-received:\s*(#[0-9a-fA-F]{6})/g), ...css('agent.css').matchAll(/--surface-bubble-received:\s*(#[0-9a-fA-F]{6})/g)].map((m) => m[1]).filter((x) => lum(hex(x)) < 0.2))];
    const wash = [/rgba\(237, 240, 242, ([\d.]+)\)/.exec(dark['surface-press-row-hover'] || '')].map((m) => (m ? +m[1] : 1))[0], low = []; let n = 0;
    for (const ink of ['text-neutral-02', 'text-bubble-received']) for (const [g, rest] of [...GROUNDS.map((x) => [value(dark, 'surface-' + x), !/hover|pressed/.test(x)]), ...canvases.map((x) => [x, true])]) {
      if (!/^#[0-9a-f]{6}$/i.test(g)) { low.push('no colour ' + g); continue; }
      for (const t of rest ? [0, wash] : [0]) { const v = cr(hex(value(dark, ink)), over([237, 240, 242], hex(g), t)); n++; if (v < 4.5) low.push([ink, g, t, v.toFixed(2)].join(' ')); }
    }
    row('L1', 'the dark ink reads on every ground', { all: low.length === 0 || low.join(' · '), n: n > 80, softer: value(dark, 'text-neutral-02') === '#A9ADB4' && value(dark, 'text-bubble-received') === '#DCE0E4' });
  }
  {
    const NO_HOVER = {
      'a picture or a face is its own sign': ['c-bubble-row__avatar-btn', 'c-settings__avatar', 'c-contacts-group__avatar', 'c-launch__photo', 'c-chat-info__media-thumb', 'c-mbubble', 'c-shared__tile', 'c-theme-pick__tile'],
      'a switch or a check moves, it has no ground': ['c-contacts-group__switch', 'c-settings__switch'],
      'a dot, a colour or a slider': ['c-launch__dot', 'c-whatsnew__dot', 'c-settings-appearance__colour', 'c-settings-appearance__dot', 'c-settings-appearance__line'],
      'only a finger opens it': ['c-swipe__action'], 'the whole line that goes by a tap': ['c-toast'],
      'the round button beside it reacts': ['c-voice__time', 'c-wallet-hero__balance', 'c-wallet-hero__compactbal'],
      'no element has it': ['c-settings__qr-toggle', 'c-addr-sheet__short'],
    };
    const quiet = new Set(Object.values(NO_HOVER).flat()), js = readdirSync(join(root, 'src/components')).filter((f) => /\.js$/.test(f)).map((f) => stripCode(readFileSync(join(root, 'src/components', f), 'utf8'))).join('\n')
      + readdirSync(join(root, 'src/shells')).filter((f) => /\.html$/.test(f)).map((f) => readFileSync(join(root, 'src/shells', f), 'utf8')).join('\n');
    const last = (sel) => { const m = sel.split(/[\s>+~]+/).filter(Boolean).pop().match(/\.(c-[\w-]+)/g); return m ? m.map((x) => x.slice(1)) : []; };
    const hovered = new Set(rules(all).filter(([x]) => /:hover/.test(x)).flatMap(([x]) => x.split(/[\s>+~]+/).filter((y) => /:hover/.test(y)).flatMap((y) => (y.match(/\.(c-[\w-]+)/g) || []).map((z) => z.slice(1)))));
    const washed = (c) => new RegExp("['\"` ]" + c + "(?: [\\w-]+)* u-hover|['\"` ]" + c + "['\"`][^\\n]*u-hover").test(js);
    const pointer = [...new Set(rules(all).filter(([, d]) => /cursor:\s*pointer/.test(d)).flatMap(([x]) => { const l = last(x); return l.length ? [l.join('.')] : []; }))];
    const still = pointer.filter((k) => !k.split('.').some((c) => hovered.has(c) || washed(c) || quiet.has(c))), old = [...quiet].filter((c) => !pointer.some((k) => k.split('.').includes(c)));
    row('L2', 'every class with a pointer cursor reacts to a mouse or says why not', { none: still.length === 0 || still.join(' '), n: pointer.length > 90, list: old.length === 0 || 'not a pointer class: ' + old.join(' ') });
    const at = /@media \(hover: hover\) and \(pointer: fine\) \{\s*:root \.u-hover:not\(:disabled\):hover \{ background-image: linear-gradient\(var\(--surface-press-row-hover\), var\(--surface-press-row-hover\)\); \}\s*\}/.test(css('base.css'));
    row('L3', 'the wash of u-hover', { at, one: (all.match(/\.u-hover\b/g) || []).length === 1 });
  }
  {
    const K = formatKit(h), res = {}, code = 'adb shell dumpsys | grep version', text = 'Run:\n```\n' + code + '\n```\nand **tell** me';
    for (const agent of [false, true]) {
      const s = await K.boot({ items: [], pre(x) { if (agent) x.push('setAgentChat', '1', '0', '1', '1'); } }), T = String(Math.floor(Date.now() / 1000));
      s.push('addThem', 'c1', 'addrPeer', 'Ana', '', text, T, 'True', 'True', 'True', 'False', 'False'); s.push('addMe', 'c2', 'addrMe', 'Me', '', text, T, 'True', 'True', 'True', 'False', 'False', '', '', '', '', ''); await sleep(200);
      for (const id of ['c1', 'c2']) {
        const b = s.d.querySelectorAll('[data-msgid="' + id + '"] .c-code-copy'), k = (agent ? 'agent ' : '') + id;
        if (b.length !== 1) { res[k] = b.length + ' buttons'; continue; }
        s.sent.length = 0; let clip = ''; s.W.navigator.clipboard = { writeText: async (t) => { clip = t; } };
        const name = b[0].getAttribute('aria-label') || b[0].textContent; b[0].click(); await sleep(60);
        const v = s.sent.filter((x) => /copytext/.test(x)).map((x) => Buffer.from(decodeURIComponent(x.split(':').pop()).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        res[k] = (b[0].tagName === 'BUTTON' && /copy/i.test(name) && [...v, clip].filter(Boolean).every((x) => x === code) && (v.length > 0 || clip === code)) || JSON.stringify([name, v, clip]);
      }
      s.W.close();
    }
    row('L4', 'Copy on a code block', res);
  }
  {
    const res = {};
    for (const [name, args] of [['none', []], ['groups', ['Hiking', addr(4), 'Chess', addr(5)]]]) {
      const s = await P.boot('contact_details.html', { mobile: true }); s.push('setAddress', addr(3)); s.push('setNickname', 'Marko'); s.push('setSharedGroups', addr(3), ...args); await sleep(900);
      const t = s.d.querySelector('.c-chat-info') ? s.d.querySelector('.c-chat-info').textContent : ''; res[name] = /Marko/.test(t) && (args.length ? /both in/i.test(t) && /Hiking/.test(t) : !/both in/i.test(t)); s.W.close();
    }
    const tile = rules(css('components/shared-items.css')).filter(([x]) => x === '.c-shared__tile').map(([, d]) => d).join(';');
    row('L5', 'shared groups and the media tiles', { ...res, corner: /border-radius: var\(--radius-12\)/.test(tile) });
  }
  {
    const of = (f, sel) => rules(css(f)).filter(([x]) => x === sel).map(([, d]) => d).join(';'), CO = 'components/call-overlay.css', O = 'components/overlay.css';
    const clamp = (d) => /-webkit-line-clamp: 2/.test(d) && /overflow: hidden/.test(d), pad = stripCode(readFileSync(join(root, 'src/components/amount-pad.js'), 'utf8'));
    row('L6', 'long words stay in their place', {
      caller: clamp(of('components/call-screen.css', '.c-callin__name')) && clamp(of('components/call-screen.css', '.c-callscreen__name')), member: clamp(of('components/member-sheet.css', '.c-member__name-text')),
      callScrolls: /overflow: hidden auto/.test(css(CO)), dialog: /max-height/.test(of(O, '.c-modal')) && /overflow-y: auto/.test(of(O, '.c-modal')), buttons: /position: sticky/.test(of(O, '.c-modal__actions')) && /bottom: /.test(of(O, '.c-modal__actions')),
      amount: /scrollWidth|getBoundingClientRect|offsetWidth|clientWidth/.test(pad) && /style\.fontSize/.test(pad) && /ResizeObserver/.test(pad),
    });
  }
  {
    const r = rules(css('agent.css')).filter(([x]) => /not\(\[data-theme="dark"\]\) \.c-bubble-row\[data-direction="sent"\] \.c-bubble__reply$/.test(x)).map(([, d]) => d).join(';'), t = /--surface-bubble-sent-quote: rgba\(255, 255, 255, ([\d.]+)\)/.exec(r);
    const own = rules(css('agent.css')).filter(([x]) => /data-chat-ground="flat"\]:not\(\[data-chat-sent\]\) \.messages$/.test(x)).map(([, d]) => words(d)).reduce((a, b) => ({ ...a, ...b }), {}), set = { ...light, ...own };
    const ground = value(set, 'surface-bubble-sent'), ink = value(set, 'text-bubble-sent'), good = /^#/.test(ground) && /^#/.test(ink);
    row('L7', 'the quote in my own light bubble of an agent chat', { box: !!t || r, reads: !!t && good && cr(hex(ink), over([255, 255, 255], hex(ground), +t[1])) >= 4.5 || [ground, ink].join(), seen: !!t && good && cr(over([255, 255, 255], hex(ground), +t[1]), hex(ground)) > 1.05 });
  }
}
