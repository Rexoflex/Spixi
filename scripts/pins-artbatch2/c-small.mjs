/* ==== artbatch2 item 3 (rulings 2682 (1) (2), 2607; DECISIONS #2703) — the small pieces ====
 *  (1) names in a group: two tones per identity hue, weight 500; EVERY tone and every mix between them ≥ 4.55 : 1 on the light received bubble
 *      and ≥ 5.9 : 1 on the received bubble of every dark canvas; by the cascade: a name in a bubble takes the light pair, any name in
 *      dark the dark pair, a light name on the canvas (above a big emoji, above a file) keeps its old colour; the fallback is a plain colour
 *  (2) a link ≥ 4.5 : 1 on the received bubbles, the card, the sheet and the screen, both themes, rest and hover; the Owner chip wins
 *      over badge.css and its text is ≥ 4.5 : 1 in both themes
 *  (3) "Budget 2027.xlsx": the space at the cut of a file name stays (a zero-width mark holds it) and the name never draws a second line (nowrap)
 *  (4) the lists of Send and Receive wear the Account glass, the address sign the family ramp (its white ink ≥ 3 : 1, a glyph)
 *  (5) overlay.js: a <use href> of a drawing is not a control — the first focus of a sheet goes to its first button; a link is one
 *  (6) the tips, in the BUILT index.html on the phone and on desktop: the slot stands BEFORE the search in the document (focus order =
 *      look, no CSS order); a tip that the user closes collapses and is then removed, the two bridge messages go at once, in their
 *      order, one time; reduced motion removes it at once; the update card stands alone (an open tip gives way, none comes beside it)
 *  (7) the welcome says the title and the text in 14 languages; no text says money, no servers, anonymous or forward secrecy (S8)
 *      ★ artbatch3 RE-BASE (his pick A of 2026-12-22): the title is "Encrypted chats." under the new key slide2Title4; slide2Title3 joins the
 *      check that no old key is left. (S9) per language: the title has no claims word and does not say that only one person can read. The
 *      word lists are per language and closed (a synonym that is not in a list is not caught); the 14 titles that stood here before
 *      ("Encrypted. Only they can read it.") are the test of the lists: each one must still be caught
 * Deliberate breaks (breaks.mjs): one tone of hue 1 lighter → (1) · --text-link back to info-300 on light → (2) · the mark out → (3) · white-space: pre → (3) ·
 *  [href] back → (5) · the slot after the header → (6) · card.remove() at once → (6) · !!updateCard out of hintBlocked → (6). */
import { aKit } from '../pins-s11/a-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';
export default async function (h) {
  const { ok, sleep, readFileSync, readdirSync, join, root, stripCssComments, JSDOM } = h;
  const K = aKit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o));
  const src = (p) => readFileSync(join(root, p), 'utf8');
  const rgb = (x) => { const m = /^#([0-9a-f]{6})$/i.exec(String(x).trim()); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); const q = /^rgb\((\d+), ?(\d+), ?(\d+)\)$/.exec(String(x).trim()); return q ? q.slice(1).map(Number) : null; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mb = stripCssComments(src('src/styles/components/message-bubble.css'));

  try {
    const s = await K.boot('chat.html', { wait: 800 });
    const d = s.d, R = d.documentElement, C = cascade(s.W);
    const tokOf = (el, n) => s.W.getComputedStyle(el).getPropertyValue(n).trim();
    const res = (n) => { let v = tokOf(R, n); for (let i = 0; i < 8 && /^var\(/.test(v); i++) v = tokOf(R, /^var\((--[\w-]+)/.exec(v)[1]); return v; };
    /* (1) */
    const low = { light: [99, ''], dark: [99, ''] };
    const bub = { light: [], dark: [] };
    for (const th of ['light', 'dark']) for (const g of ['flat', 'gradient', 'blue', 'green', 'aurora', 'dusk', 'ocean']) { R.setAttribute('data-theme', th); R.setAttribute('data-chat-ground', g); const v = res('--surface-bubble-received'); if (!bub[th].includes(v)) bub[th].push(v); }
    let pairs = 0;
    for (let i = 0; i < 12; i++) {
      const m = new RegExp('\\.c-bubble__sender\\[data-idhue="' + i + '"\\] \\{ --name-la: (#\\w{6}); --name-lb: (#\\w{6}); --name-da: (#\\w{6}); --name-db: (#\\w{6}); \\}').exec(mb);
      if (!m) continue; pairs++;
      for (const [th, a, b] of [['light', m[1], m[2]], ['dark', m[3], m[4]]]) for (let k = 0; k <= 10; k++) {
        const x = rgb(a), y = rgb(b), c = x.map((v, j) => Math.round(v + (y[j] - v) * k / 10));
        for (const g of bub[th]) { const q = cr(c, rgb(g)); if (q < low[th][0]) low[th] = [+q.toFixed(3), i + ':' + k + ' on ' + g]; }
      }
    }
    const mk = (html) => { const w = d.createElement('div'); w.innerHTML = html; d.body.append(w); return w; };
    const w1 = mk('<div class="c-bubble-row" data-direction="received"><div class="c-bubble"><button class="c-bubble__sender" data-idhue="4" data-has-role="">A<span class="c-badge c-bubble__role" data-type="info" data-weight="tonal">Owner</span></button><p class="c-bubble__text">x</p></div></div>'
      + '<div class="c-bubble-row" data-direction="received"><div class="c-bubble" data-emoji-only=""><span class="c-bubble__sender" data-idhue="4">B</span></div></div>'
      + '<div class="c-bubble-row" data-direction="received"><span class="c-bubble__sender c-bubble__sender--tile" data-idhue="4">C</span></div>');
    const [inB, onE, onT] = w1.querySelectorAll('.c-bubble__sender');
    const chip = w1.querySelector('.c-badge');
    const look = (th) => { R.setAttribute('data-theme', th); return [inB, onE, onT].map((e) => C.win(e, 'color') + '|' + C.win(e, '--name-a')); };
    const L = look('light'), D = look('dark');
    const plain = /^hsl\(var\(--sender-h/;
    const r1 = { pairs: pairs === 12, light: low.light[0] >= 4.55, dark: low.dark[0] >= 5.9,
      inBubble: L[0] === 'var(--name-a)|var(--name-la)', canvasKeeps: plain.test(L[1]) && plain.test(L[2]), darkAll: D.every((x) => x === 'var(--name-a)|var(--name-da)'),
      medium: [inB, onE, onT].every((e) => /--font-weight-medium/.test(C.win(e, 'font-weight'))),
      clip: /@supports \(\(-webkit-background-clip: text\) or \(background-clip: text\)\) \{[\s\S]*?-webkit-text-fill-color: transparent;[\s\S]*?\.c-bubble__sender\[data-idhue\] > \* \{ -webkit-text-fill-color: currentColor; \}[\s\S]*?forced-colors: active/.test(mb),
      reply: !/--name-[ab]/.test((mb.match(/\.c-bubble__reply[^{]*\{[^}]*\}/g) || []).join('')) };
    ok(all(r1), '★ artbatch2 (S1): a group name has two tones of the person\'s hue; every tone and mix holds 4.55 : 1 on the light bubble (lowest ' + low.light.join(' ') + ') and 5.9 : 1 on the dark one (lowest ' + low.dark.join(' ') + '); in light a name on the canvas keeps its colour; an old engine gets the plain first tone' + rep(r1));
    /* (2) */
    const links = {}; let linkOk = true;
    for (const th of ['light', 'dark']) { R.setAttribute('data-theme', th); R.setAttribute('data-chat-ground', 'flat');
      const grounds = [...bub[th], ...['--surface-card', '--surface-sheet', '--surface-screen', '--nt-half-a', '--nt-half-b', '--nt-surface'].map(res)].filter((v) => rgb(v));
      for (const t of ['--text-link', '--text-link-hover']) { const c = rgb(res(t)); const q = grounds.map((g) => (c ? cr(c, rgb(g)) : 0)); links[th + t.slice(6)] = +Math.min(...q).toFixed(2); if (!c || grounds.length < 5 || Math.min(...q) < 4.5) linkOk = false; } }
    const chips = {};
    for (const th of ['light', 'dark']) { R.setAttribute('data-theme', th); const a = rgb(C.win(chip, 'color')), b = rgb(C.win(chip, 'background-color') || C.win(chip, 'background')); chips[th] = a && b ? +cr(a, b).toFixed(2) : 0; }
    ok(linkOk && chips.light >= 4.5 && chips.dark >= 4.5, '★ artbatch2 (S2): links and the Owner chip are indigo, ≥ 4.5 : 1 on every ground where they stand — ' + JSON.stringify({ links, chips }));
    w1.remove();
    /* (3) */
    const f = mk('<span class="c-fname"><span class="c-fname__stem">Budget </span><span class="c-fname__tail">2027.xlsx</span></span>');
    const ws = [...f.firstChild.children].map((e) => C.win(e, 'white-space'));
    const mark = /\.c-fname__stem::after, \.c-fname__tail::before \{ content: '\\200B'; \}/.test(stripCssComments(src('src/styles/base.css')));
    ok(ws.join() === 'nowrap,nowrap' && mark, '★ artbatch2 (S3): "Budget 2027.xlsx" keeps its space at the cut of the name (a zero-width mark after the stem and before the tail), and a name never draws a second line (nowrap on both parts, a line feed in a received name too) — ' + JSON.stringify({ ws, mark }));
    s.close();
  } catch (e) { ok(false, '★ artbatch2 (S1–S3) threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }

  /* (4) */
  try {
    const glass = (p, sel) => { const t = stripCssComments(src(p)); const i = t.indexOf('\n' + sel + ' {'); const b = i < 0 ? '' : t.slice(i, t.indexOf('}', i)); return /--nt-half-a/.test(b) && /--nt-half-b/.test(b) && /--nt-surface/.test(b) && /--nt-top/.test(b) && /--nt-shadow/.test(b) && !/--surface-card/.test(b); };
    const cg = stripCssComments(src('src/styles/components/contact-row.css')).match(/\.c-contact-row__glyph \{([^}]*)\}/)[1];
    const ramp = [...(/--nt-ramp: ([^;]*);/.exec(src('src/styles/tokens.css'))[1]).matchAll(/#[0-9a-f]{6}/gi)].map((m) => cr(rgb(m[0]), [255, 255, 255]));
    const r = { send: glass('src/styles/components/wallet-send.css', '.c-wallet-send__list'), recv: glass('src/styles/components/wallet-receive.css', '.c-wallet-receive__contacts'), addr: glass('src/styles/components/wallet-receive.css', '.c-wallet-receive__addrcard'),
      glyph: /background: var\(--nt-ramp\)/.test(cg) && /color: #FFFFFF/i.test(cg), ink: ramp.length === 2 && Math.min(...ramp) >= 3 };
    ok(all(r), '★ artbatch2 (S4): the lists of Send and Receive have the glass of the Account groups; the address sign stands on the family ramp, white on it ≥ 3 : 1 (' + ramp.map((x) => x.toFixed(2)).join(' / ') + ')' + rep(r));
  } catch (e) { ok(false, '★ artbatch2 (S4) threw: ' + e.message); }

  /* (5) */
  try {
    const s = await K.boot('index.html', { wait: 900 });
    const d = s.d;
    const mk = (first) => { const c = d.createElement('div'); c.innerHTML = '<svg viewBox="0 0 4 4"><defs><circle id="q9" r="1"/></defs><use href="#q9"/></svg>' + first + '<button type="button" id="b9">Go</button>'; return c; };
    const S = s.W.Spixi; const got = [];
    const list = /return \[\.\.\.el\.querySelectorAll\(\s*'([^']*)'/.exec(src('src/components/overlay.js'))[1];
    for (const first of ['', '<a href="#x" id="a9">Link</a>']) {
      const c = mk(first); const el = S.createSheet({ title: '', content: c }); d.body.append(el); S.openSheet(el);
      await sleep(60);
      const last = c.querySelector('#b9'); last.focus();
      d.dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));   // the trap: from the last control to the first
      got.push(d.activeElement ? (d.activeElement.id || d.activeElement.localName) : '');
      got.push([...c.querySelectorAll(list)].map((n) => n.id || n.localName).join('+'));
      if (S.closeSheet) S.closeSheet(el); await sleep(30); el.remove();
    }
    s.close();
    ok(got[1] === 'b9' && got[3] === 'a9+b9' && got[0] !== 'use' && got[2] !== 'use', '★ artbatch2 (S5): the <use href> of a drawing is not a control of a sheet; a real link and a button are — ' + JSON.stringify(got));
  } catch (e) { ok(false, '★ artbatch2 (S5) threw: ' + e.message); }

  /* (6) */
  const DAY = 86400000, TS = 20;
  const state = () => JSON.stringify({ firstSeen: Date.now() - 10 * DAY, lastShown: 0, done: [], off: false, now: Date.now() });
  const tipRun = async ({ desktop = false, reduce = false, anim = true } = {}) => {
    const s = await K.boot('index.html', { timeScale: TS, desktop, reduce });
    const anims = [];
    if (anim) s.W.Element.prototype.animate = function (k, o) { anims.push([this.className, k, o]); return { cancel() {}, finished: Promise.resolve() }; };
    s.push('setCaps', 'composeSend,hints,updateHelp'); s.push('setHints', state()); s.push('showWarning', '');
    await sleep(4000 / TS + 70);   // up, and not yet reported (STAND = 150 ms)
    return { s, d: s.d, anims, hint: () => s.d.querySelector('.c-glass-card[data-variant="hint"]'), hints: () => s.sent.filter((x) => /^ixian:hint:/.test(x)).join('|') };
  };
  try {
    const r = {};
    for (const desktop of [false, true]) {
      const n = desktop ? 'desktop' : 'phone';
      const x = await tipRun({ desktop });
      const card = x.hint(), slot = x.d.querySelector('.chats-cards'), search = x.d.querySelector('.c-chats-header');
      r[n + 'Before'] = !!card && card.parentNode === slot && slot.nextElementSibling === search && !cascade(x.s.W).win(slot, 'order');
      x.s.sent.length = 0;
      card.querySelector('.c-glass-card__close').click();
      const a = x.anims.find((q) => /c-glass-card/.test(q[0]));
      r[n + 'Collapses'] = x.hint() === card && !!a && a[1][1].height === '0px' && a[1][1].opacity === 0 && a[2].duration > 100 && a[2].duration <= 300 && card.style.pointerEvents === 'none';
      await sleep(30);   // the bridge sends one command per task
      r[n + 'Sends'] = x.hints() === 'ixian:hint:shown:backup|ixian:hint:done:backup';
      card.querySelector('.c-glass-card__link').blur();
      await sleep(320); r[n + 'Gone'] = !x.hint() && x.hints() === 'ixian:hint:shown:backup|ixian:hint:done:backup';
      x.s.close();
    }
    const y = await tipRun({ reduce: true });
    const yc = y.hint(); yc.querySelector('.c-glass-card__close').click(); r.reducedAtOnce = !y.hint() && y.anims.every((q) => !/c-glass-card/.test(q[0])); y.s.close();
    ok(all(r), '★ artbatch2 (S6): the tip stands before the search in the document on the phone and on desktop; × collapses it and then removes it, `shown` and `done` go at once, in their order, one time; reduced motion removes it at once' + rep(r));
    const u = {};
    const z = await tipRun();
    u.tipFirst = !!z.hint();
    z.s.push('showWarning', 'New version of Spixi (9.9.9) is available. Please update for best experience.'); await sleep(60);
    const cards = () => [...z.d.querySelectorAll('.c-glass-card')].map((c) => c.dataset.variant).join();
    u.alone = cards() === 'update';
    z.s.push('setHints', state()); await sleep(4000 / TS + 200);
    u.staysAlone = cards() === 'update';
    u.beforeSearch = z.d.querySelector('.chats-cards').nextElementSibling === z.d.querySelector('.c-chats-header');
    z.s.close();
    ok(all(u), '★ artbatch2 (S7): the update card stands alone — an open tip gives way to it and no tip comes while it is there' + rep(u));
  } catch (e) { ok(false, '★ artbatch2 (S6) threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }

  /* (7) */
  try {
    const locs = readdirSync(join(root, 'src/strings')).filter((x) => /^[a-z]{2}-[a-z]{2}\.json$/.test(x));
    const en = JSON.parse(src('src/strings/en-us.json'));
    const bad = [];
    const NO = /\bmoney\b|\bgeld|dinero|argent\b|soldi|denaro|dinheiro|novac|denar|деньг|uang\b|pinig|钱|お金|\bpara(?:ja|të)\b|server|сервер|服务器|サーバ|anonym|anónim|anônim|anonim|анонимн|匿名|forward secrecy|segreto in avanti|secreto perfecto|前向保密|前方秘匿/i;
    for (const f of locs) { const j = JSON.parse(src('src/strings/' + f)); for (const k of ['slide2Title4', 'slide2Copy3', 'patternDunes']) { const v = String(j[k] || ''); if (!v.trim() || NO.test(v) || (f !== 'en-us.json' && k !== 'patternDunes' && v === en[k])) bad.push(f + ':' + k); } if (j.slide2Title2 || j.slide2Copy2 || j.slide2Title3) bad.push(f + ':old'); if ((String(j.slide2Copy3).match(/[.。]/g) || []).length !== 1) bad.push(f + ':sentences'); }
    const ls = src('src/components/launch-shell.js');
    ok(locs.length === 14 && bad.length === 0 && en.slide2Title4 === 'Encrypted chats.' && en.slide2Copy3 === 'Post-quantum encrypted on your device and sent peer to peer.' && ls.includes("strings.slide2Title4 || '" + en.slide2Title4 + "'") && !/slide2Title3/.test(ls) && ls.includes("strings.slide2Copy3 || '" + en.slide2Copy3 + "'"),
      '★ artbatch2 (S8): welcome slide 2 says "Encrypted chats." over one sentence, in 14 languages, each its own words, with no claim that the rules refuse — ' + JSON.stringify(bad));
    /* (S9) per language: [the claims words · the words for "only", "nobody" and "read" · the title before (it says "only … can read")].
       A whole word stands between spaces in the first half; the second half is found inside a word too. */
    const L = {
      'en-us': ['money cash', 'server anonym quant secrecy', 'only just nobody alone read reads', 'readable', 'Encrypted. Only they can read it.'],
      'de-de': ['', 'geld server anonym quant secrecy vorwärts', 'nur allein niemand liest lesen lesbar', 'mitles', 'Verschlüsselt. Nur die andere Person kann es lesen.'],
      'es-co': ['', 'dinero servidor anónim anonim cuánt cuant secreto', 'solo sólo solamente únicamente nadie lee', 'leer legible', 'Cifrado. Solo la otra persona puede leerlo.'],
      'fr-fr': ['argent', 'serveur anonym quanti secret persistante', 'seul seule seuls uniquement personne lire lit', 'lisible', 'Chiffré. Seul votre contact peut le lire.'],
      'sr-sp': ['pare', 'novac novč server anonim kvant tajnost', 'samo jedino niko', 'čita', 'Šifrovano. Samo primalac može da pročita.'],
      'sl-si': ['', 'denar strežnik server anonim kvant tajnost', 'le samo edino nihče', 'bere brati', 'Šifrirano. Prebere lahko le prejemnik.'],
      'ru-ru': ['', 'деньг денег сервер аноним квант секретн', 'только лишь никто', 'прочит прочес чита', 'Зашифровано. Прочитать может только получатель.'],
      'pt-br': ['', 'dinheiro servidor anônim anónim anonim quânt quant sigilo', 'só somente apenas ninguém ler lê', 'legível', 'Criptografado. Só a outra pessoa pode ler.'],
      'it-it': ['', 'soldi denaro server anonim quant segretezza', 'solo soltanto unicamente nessuno', 'legg', "Crittografato. Può leggerlo solo l'altra persona."],
      'id-id': ['uang', 'server peladen anonim kuantum kerahasiaan', 'hanya cuma', 'baca', 'Terenkripsi. Hanya penerima yang bisa membacanya.'],
      'lt-lt': ['', 'pinig server anonim kvant slaptum', 'tik vien niekas', 'skait', 'Užšifruota. Perskaityti gali tik gavėjas.'],
      'cn-cn': ['', '钱 货币 服务器 匿名 量子 前向', '', '只 仅 唯 读', '已加密。只有对方能阅读。'],
      'ja-jp': ['', 'お金 金銭 サーバ 匿名 量子 前方秘匿', '', 'だけ のみ しか 読', '暗号化。読めるのは相手だけ。'],
      'sq-al': ['para paratë', 'server anonim kuant fshehtësi', 'vetëm askush', 'lexo', 'E enkriptuar. Vetëm marrësi mund ta lexojë.'],
    };
    const finds = (t, words, parts) => { const low = t.toLowerCase(), ws = low.split(/[^\p{L}]+/u); return words.split(' ').filter((w) => w && ws.includes(w)).concat(parts.split(' ').filter((w) => w && low.includes(w))); };
    const r9 = {};
    for (const f of locs) { const c = f.slice(0, 5), j = JSON.parse(src('src/strings/' + f)), t = String(j.slide2Title4 || ''), q = L[c]; if (!q) { r9[c] = 'no list'; continue; }
      const hit = [...finds(t, q[0], q[1]).map((w) => 'claim ' + w), ...finds(t, q[2], q[3]).map((w) => 'only ' + w)];
      /* the lists live: the title before is caught, twice ("only" and "read"); the word for "quantum" stands in the text below */
      if (finds(q[4], q[2], q[3]).length < 2) hit.push('the "only" list is blind'); if (!finds(String(j.slide2Copy3), q[0], q[1]).length) hit.push('the claims list is blind');
      r9[c] = !t.trim() ? 'no title' : hit.length ? hit.join(', ') : true; }
    ok(Object.keys(r9).length === 14 && all(r9), '★ artbatch3 (S9): the title of welcome slide 2 makes no claim in any of the 14 languages: no money, no servers, no anonymous, no quantum or forward secrecy, and not that only one person can read it' + rep(r9));
  } catch (e) { ok(false, '★ artbatch2 (S8) threw: ' + e.message); }
}
