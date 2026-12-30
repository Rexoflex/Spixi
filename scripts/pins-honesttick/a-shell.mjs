/* ==== honesttick a-shell — the notice row "A message could not be opened.": BEHAVIOUR on the BUILT shells (jsdom) ====
 * C# stores the notice under a 9-byte id whose hex is `08` + 16 lowercase hex characters (type standard, not a local sender) and the
 * chat shell gets it by the normal addThem push. The shell draws it as the EXISTING event chip (the id-07 group line's chip), gated on
 * the id ALONE, glyph `lock`; the words are the shell's own string `openFailedLine` (en-us fallback `A message could not be opened.`),
 * never the row's stored text. A notice whose previous DRAWN row is a notice is not drawn a second time.
 * Hosts, both the BUILT files of Spixi/Resources/Raw/html (the lead regenerates them before this runs):
 *   chat — chat.html (booted as pins-s7b/s1-boot.mjs boots it: pushes by executeUiCommand with base64 arguments, a 1:1 with Bob);
 *   dev  — dev.html (the Developer row `openfail`, the model of pins-renewkeys/a-card.mjs a10-a12).
 *   a1 chip        — a notice id draws exactly ONE `.chat-event__chip` between a received and a sent bubble; its text is exactly the ruled
 *                    words; it holds a `lock` glyph (not the heart-handshake of the "accepted" chip); no bubble row carries the id; the same in
 *                    the light and the dark theme (data-theme on the root); the words follow window.SL.openFailedLine (a changed dictionary
 *                    changes the next render; a dictionary without the key gives the en-us words); window.SL of the built shell holds the
 *                    ruled words as the key openFailedLine
 *   a2 hostile     — the stored text is hostile markup, another sentence, or empty: no element is made from it, the chip text is still
 *                    exactly the ruled words, and none of the stored text is anywhere in the log
 *   a3 id gate     — the ruled words under an ordinary 16-byte id draw a normal bubble, not a chip
 *   a4 id shapes   — the ruled words under a one-byte id other than 07 (09, 08, 06, 0a), `08` + 15 hex, `08` + 17 hex, `09` + 16 hex,
 *                    `08` + 16 characters that are not all lower-case hex (upper case, a g) draw no chip: each is a bubble; the control
 *                    (a real notice id in the same chat) draws its chip
 *   a5 one per run — a second notice right after the first adds no second chip (static load AND live), a third as well; a notice after a
 *                    normal row (received or sent) does; a notice after another event chip (the id-01 "connected" line) does
 *                    ... and the album case: log [P1, N1, P2, N2] with P1 and P2 one photo album draws the album and ONE chip (the skip
 *                    compares with the last DRAWN row, not the previous id of the log)
 *   a8 other paths — the cap `olderInsert` (the app default): an older page [N1, N2] opened over [M, N3] draws N1 and N3, not N2 (the insert
 *                    path ran: the old row element is the same); an older page [M0, N1] over [N2, M] draws N1 not N2 (the seam); the
 *                    delete of the row between two notices hides the second, the delete of the first shows the second again; an update push
 *                    to a notice (hostile text) and to a hidden notice: our words, no element, the hidden one stays hidden
 *   a6 dev row     — setFlagsDevSafety with a ten-digit second argument shows the row `openfail` as the TENTH table row, right after
 *                    `addagain`, a switch button; its label is exactly LABEL (names flagOpenFail) = its aria-label; its state is the 10th
 *                    digit, and only it; a tap flips it at once and sends exactly ONE `ixian:devflash:openfail:<1|0>`, a second tap the other
 *                    (train7 re-base: eleven digits; pushrow of fixb7 is the eleventh row after openfail; every rule is unchanged)
 *   a7 no error    — no page error in any of the runs
 * LIMITS: jsdom lays nothing out and computes no colour: the dark look of the chip (and its contrast) is the render of the two PNGs of
 *   docs/renders/openfail/, not this module; the theme is the data-theme attribute and the shell's own pushed setTheme. "Not drawn" is read
 *   as "no element of that row in #messages" (the model keeps the row). The glyph is compared as the SVG the shell's own icon set gives for
 *   `lock`. The C# side (which id C# writes, when) is the csh tests and b-cs. The Developer position is read from the attributes the
 *   component sets. Deliberate breaks (#802): scripts/pins-honesttick/breaks-a.mjs. */
import { s1Kit } from '../pins-s7b/s1-boot.mjs';

const WORDS = 'A message could not be opened.';
const N = (k) => '08' + String(k).padStart(16, '0').replace(/[^0-9a-f]/g, 'a');   // a notice id: 08 + 16 lower-case hex
const ID16 = (k) => String(k).repeat(32).slice(0, 32);                            // an ordinary 16-byte id (32 hex)
const HOSTILE = '<img src=x onerror="window.__pwn=1"><b>pwn</b>';

/* the dev shell */
const DEV_NAME = 'openfail';
const DEV_LABEL = 'Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)';
const DEV_OTHERS = ['mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'unobservedlimit', 'netpause', 'addagain', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal'];   // train7 re-base: the eleventh row pushrow (fixb7) is one of the others
const BOOT_MS = 60000, STEP_MS = 10000;

export default async function (h) {
  const { ok, sleep, root, join, readFileSync, JSDOM, VirtualConsole } = h;
  const k = s1Kit(h);
  const { boot, rowOf } = k;
  const T = '★ honesttick ';
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([key]) => key);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const until = async (cond, ms = 4000) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 > ms) return false;
      await sleep(20);
    }
  };
  const T0 = Math.floor(Date.now() / 1000) - 3600;

  /* a 1:1 with Bob: `rows` = [kind, id, text] in the order of the log (each a minute later); kind them (received) · me (sent) */
  const chat = async (rows, { theme = 'light', live = [] } = {}) => {
    const s = await boot();
    const { push, W, d } = s;
    if (theme === 'dark') { push('setTheme', 'dark'); await sleep(250); }
    push('onChatScreenReady', 'addrPeer');
    push('setChatMode', '0', '0', '', 'False');
    push('setCaps', 'reply,edit');
    push('clearMessages', 'false');
    let at = 0;
    const add = (kind, id, text) => {
      at += 60;
      if (kind === 'me') push('addMe', id, 'addrMe', 'Me', '', text, String(T0 + at), 'True', 'True', 'True', 'False', 'False');
      else push('addThem', id, 'addrPeer', 'Bob', '', text, String(T0 + at), 'True', 'True', 'True', 'False', 'False');
    };
    for (const [kind, id, text] of rows) add(kind, id, text);
    push('messagesDone');
    push('onChatScreenLoaded');
    await sleep(400);
    for (const [kind, id, text] of live) { add(kind, id, text); await sleep(250); }
    return s;
  };
  const chips = (d) => [...d.querySelectorAll('#messages .chat-event__chip')];
  const words = (d) => chips(d).filter((c) => c.textContent.trim() === WORDS);
  const bubbleWith = (d, text) => [...d.querySelectorAll('#messages .c-bubble')].filter((b) => b.textContent.includes(text));
  const lockSvg = (W) => { try { return W.SpixiIcons.icon('lock', { size: 16 }).outerHTML; } catch (e) { return null; } };
  const heartSvg = (W) => { try { return W.SpixiIcons.icon('heart-handshake', { size: 16 }).outerHTML; } catch (e) { return null; } };
  const errsAll = [];
  const close = (s) => { try { errsAll.push(...s.errs); s.dom.window.close(); } catch (e) { /* none */ } };

  /* ───────────── a1: the chip, light and dark ───────────── */
  const a1 = {};
  for (const theme of ['light', 'dark']) {
    const r = {};
    let s = null;
    try {
      s = await chat([['them', 'aa01', 'hello from Bob'], ['them', N(1), 'stored text of the row'], ['me', 'aa02', 'my own words']], { theme });
      const { W, d } = s;
      const cs = chips(d);
      const rw = rowOf(d, N(1));
      const chip = cs[0];
      r.themeSet = theme === 'dark' ? d.documentElement.dataset.theme === 'dark' : d.documentElement.dataset.theme !== 'dark';
      r.oneChip = cs.length === 1 && !!rw && rw.contains(chip);
      r.words = !!chip && chip.textContent.trim() === WORDS;
      r.rowIsChip = !!rw && rw.classList.contains('chat-event') && !rw.querySelector('.c-bubble');
      r.lock = !!chip && !!chip.querySelector('svg') && lockSvg(W) !== null && chip.querySelector('svg').outerHTML === lockSvg(W) && lockSvg(W) !== heartSvg(W);
      r.bubblesAround = bubbleWith(d, 'hello from Bob').length === 1 && bubbleWith(d, 'my own words').length === 1;
      r.notStored = !d.getElementById('messages').textContent.includes('stored text of the row');
      r.slKey = !!W.SL && W.SL.openFailedLine === WORDS;
      /* the words follow the dictionary: a changed SL changes the next render of the chip */
      W.SL = Object.assign({}, W.SL, { openFailedLine: 'Dictionary words.' });
      s.push('addThem', 'aa03', 'addrPeer', 'Bob', '', 'one more', String(T0 + 600), 'True', 'True', 'True', 'False', 'False');
      await sleep(300);
      r.fromSL = chips(d).length === 1 && chips(d)[0].textContent.trim() === 'Dictionary words.';
      /* a dictionary without the key: the en-us words */
      const sl2 = Object.assign({}, W.SL); delete sl2.openFailedLine; W.SL = sl2;
      s.push('addThem', 'aa04', 'addrPeer', 'Bob', '', 'and another', String(T0 + 660), 'True', 'True', 'True', 'False', 'False');
      await sleep(300);
      r.fallback = chips(d).length === 1 && chips(d)[0].textContent.trim() === WORDS;
    } catch (e) { r.threw = String(e && e.message); }
    finally { if (s) close(s); }
    a1[theme] = r;
  }

  /* ───────────── a2 · a3 · a4 · a5 live ───────────── */
  const r2 = {}, r3 = {}, r4 = {}, r5 = {};
  let s2 = null;
  try {
    s2 = await chat([
      ['them', 'aa01', 'hello'], ['them', N(2), HOSTILE],
      ['me', 'aa02', 'mine'], ['them', N(3), 'Totally different sentence'],
      ['them', 'aa03', 'between'], ['them', N(4), ''],
      ['them', 'aa04', 'last'],
    ]);
    const { W, d } = s2;
    const ws = words(d);
    r2.chips = chips(d).length === 3 && ws.length === 3;
    r2.hostile = [2, 3, 4].every((i) => { const rw = rowOf(d, N(i)); const c = rw && rw.querySelector('.chat-event__chip'); return !!c && c.textContent.trim() === WORDS; });
    r2.noElement = d.querySelectorAll('#messages img').length === 0 && d.querySelectorAll('#messages b').length === 0 && W.__pwn === undefined
      && chips(d).every((c) => c.querySelectorAll('*').length === c.querySelectorAll('svg, svg *, span').length);
    r2.noStoredText = !d.getElementById('messages').textContent.includes('pwn') && !d.getElementById('messages').textContent.includes('Totally different');
  } catch (e) { r2.threw = String(e && e.message); }
  finally { if (s2) close(s2); }

  let s3 = null;
  try {
    const shapes = [
      ['09', 'one byte 09'], ['08', 'one byte 08'], ['06', 'one byte 06'], ['0a', 'one byte 0a'],
      ['08' + '0123456789abcde', '08 + 15 hex'], ['08' + '0123456789abcdef0', '08 + 17 hex'], ['09' + '0123456789abcdef', '09 + 16 hex'],
      ['08' + '0123456789ABCDEF', '08 + 16 upper-case hex'], ['08' + '0123456789abcdeg', '08 + 16 with a g'],
    ];
    const rows = [['them', 'aa01', 'hello']];
    for (const [id] of shapes) rows.push(['them', id, WORDS], ['me', 'x' + id, 'between ' + id]);
    rows.push(['them', ID16('c'), WORDS], ['me', 'aa09', 'then a control'], ['them', N(9), 'control notice']);
    s3 = await chat(rows);
    const { d } = s3;
    const rw16 = rowOf(d, ID16('c'));
    r3.sixteenByte = !!rw16 && !!rw16.querySelector('.c-bubble') && !rw16.querySelector('.chat-event__chip') && rw16.querySelector('.c-bubble').textContent.includes(WORDS);
    r4.noChipOfTheseIds = shapes.every(([id]) => { const rw = rowOf(d, id); return !!rw && !rw.querySelector('.chat-event__chip') && !!rw.querySelector('.c-bubble'); });
    r4.onlyTheControl = words(d).length === 1 && !!rowOf(d, N(9)) && rowOf(d, N(9)).contains(words(d)[0]);
    r4.bubbles = bubbleWith(d, WORDS).length === shapes.length + 1;
  } catch (e) { r3.threw = String(e && e.message); r4.threw = r3.threw; }
  finally { if (s3) close(s3); }

  let s5 = null;
  try {
    /* log: bubble, N1 N2 N3, sent bubble, N4 — then live: N5 (right after N4), a bubble, N6 */
    s5 = await chat([
      ['them', 'aa01', 'first'], ['them', N(11), 'x'], ['them', N(12), 'x'], ['them', N(13), 'x'], ['me', 'aa02', 'mine'], ['them', N(14), 'x'],
    ], { live: [['them', N(15), 'x'], ['them', 'aa03', 'a bubble'], ['them', N(16), 'x']] });
    const { d } = s5;
    const shown = (i) => !!rowOf(d, N(i));
    r5.firstDrawn = shown(11) && shown(14) && shown(16);
    r5.secondAndThirdNot = !shown(12) && !shown(13);
    r5.liveSecondNot = !shown(15);
    r5.totalChips = chips(d).length === 3 && words(d).length === 3;
    r5.afterNormalRows = shown(14) && shown(16);
  } catch (e) { r5.threw = String(e && e.message); }
  finally { if (s5) close(s5); }

  let s6 = null;
  try {
    /* a notice, the id-01 "connected" chip, a notice: another event row between → both notices are drawn */
    s6 = await chat([['them', N(21), 'x'], ['them', '01', 'You are now connected with Bob.'], ['them', N(22), 'x'], ['them', N(23), 'x']]);
    const { d } = s6;
    r5.otherChipBetween = !!rowOf(d, N(21)) && !!rowOf(d, N(22)) && !rowOf(d, N(23)) && chips(d).length === 3 && words(d).length === 2;
  } catch (e) { r5.threw = String(e && e.message); }
  finally { if (s6) close(s6); }


  /* the other paths of the skip (a8, a5 album): the log pushed as ONE addMessages batch; an older page by 'prepend' */
  const itemOf = (kind, id, text, at) => (kind === 'me'
    ? { f: 'addMe', a: [id, 'addrMe', 'Me', '', text, String(T0 + at), 'True', 'True', 'True', 'False', 'False'] }
    : { f: 'addThem', a: [id, 'addrPeer', 'Bob', '', text, String(T0 + at), 'True', 'True', 'True', 'False', 'False'] });
  const photoItem = (id, at, gid, idx, cnt) => ({ f: 'addFile', a: [id, 'addrPeer', 'Bob', '', 'f' + id, 'IMG_' + id + '.jpg', String(T0 + at), 'False', 'True', 'True', '100', 'True', 'False', 'True', '', '1', '', gid + '|' + idx + '|' + cnt + '|', '', '1000'] });
  const openItems = async (caps, items, photos = false) => {
    const s = await boot();
    s.push('onChatScreenReady', 'addrPeer');
    s.push('setChatMode', '0', '0', '', 'False');
    s.push('setCaps', caps);
    if (photos) s.push('setPhotoPreviews', 'True');
    s.push('clearMessages', 'true');
    s.push('addMessages', JSON.stringify({ strs: [], items }), 'append');
    s.push('messagesDone');
    s.push('onChatScreenLoaded');
    await sleep(500);
    return s;
  };
  const older = async (s, items) => {
    s.push('addMessages', JSON.stringify({ strs: [], items }), 'prepend');
    s.push('messagesDone', 'false');
    await sleep(400);
  };
  const has = (d, id) => !!rowOf(d, id);
  const r8 = {};
  const CAPS = 'reply,edit,olderInsert';
  let s8 = null;
  try {
    /* the inner case: the older page [N1, N2] over [M, N3] — through the insert path (the old row element is kept) */
    s8 = await openItems(CAPS, [itemOf('them', 'bb00', 'm', 1000), itemOf('them', N(33), 'x', 1060)]);
    const keep = rowOf(s8.d, 'bb00');
    await older(s8, [itemOf('them', N(31), 'x', 900), itemOf('them', N(32), 'x', 960)]);
    const d = s8.d;
    r8.innerShown = has(d, N(31)) && !has(d, N(32)) && has(d, N(33)) && has(d, 'bb00');
    r8.innerChips = chips(d).length === 2 && words(d).length === 2;
    r8.innerInserted = !!keep && rowOf(d, 'bb00') === keep;
    r8.innerOrder = [...d.querySelectorAll('#messages [data-msgid]')].map((n) => n.dataset.msgid).join() === [N(31), 'bb00', N(33)].join();
  } catch (e) { r8.threw = String(e && e.message); }
  finally { if (s8) close(s8); }

  try {
    /* the seam: the older page [M0, N1] over [N2, M] — N1 is drawn, N2 (right after it) is not */
    s8 = await openItems(CAPS, [itemOf('them', N(42), 'x', 1000), itemOf('them', 'bb01', 'after', 1060)]);
    await older(s8, [itemOf('them', 'aa00', 'old', 900), itemOf('them', N(41), 'x', 960)]);
    const d = s8.d;
    r8.seamShown = has(d, 'aa00') && has(d, N(41)) && !has(d, N(42)) && has(d, 'bb01');
    r8.seamChips = chips(d).length === 1 && words(d).length === 1;
  } catch (e) { r8.threw = String(e && e.message); }
  finally { if (s8) close(s8); }

  try {
    /* a delete of the row between two notices: the second is hidden; a delete of the first: the second shows again */
    s8 = await openItems('reply,edit', [itemOf('them', N(51), 'x', 1000), itemOf('them', 'bb02', 'mid', 1060), itemOf('them', N(52), 'x', 1120)]);
    const d = s8.d;
    r8.delStart = has(d, N(51)) && has(d, 'bb02') && has(d, N(52)) && chips(d).length === 2;
    s8.push('deleteMessage', 'bb02'); await sleep(250);
    r8.delBetween = has(d, N(51)) && !has(d, 'bb02') && !has(d, N(52)) && chips(d).length === 1;
    s8.push('deleteMessage', N(51)); await sleep(250);
    r8.delFirst = !has(d, N(51)) && has(d, N(52)) && chips(d).length === 1 && words(d).length === 1;
  } catch (e) { r8.threw = String(e && e.message); }
  finally { if (s8) close(s8); }

  try {
    /* an update push to a notice (hostile text) and to a hidden notice: our words, no element, the hidden one stays hidden */
    s8 = await openItems('reply,edit', [itemOf('them', 'bb03', 'm', 1000), itemOf('them', N(61), 'x', 1060), itemOf('them', N(62), 'x', 1120)]);
    const { W, d } = s8;
    s8.push('updateMessage', N(61), HOSTILE, 'True', 'True', 'True', 'False', 'False', '1', '', 'Q', 'quoted');
    s8.push('updateMessage', N(62), HOSTILE, 'True', 'True', 'True', 'False', 'False');
    await sleep(300);
    const c = rowOf(d, N(61)) && rowOf(d, N(61)).querySelector('.chat-event__chip');
    r8.updWords = !!c && c.textContent.trim() === WORDS && chips(d).length === 1 && has(d, 'bb03');
    r8.updNoElement = d.querySelectorAll('#messages img').length === 0 && d.querySelectorAll('#messages b').length === 0 && W.__pwn === undefined
      && !d.getElementById('messages').textContent.includes('pwn');
    r8.updHidden = !has(d, N(62));
  } catch (e) { r8.threw = String(e && e.message); }
  finally { if (s8) close(s8); }

  try {
    /* the album: [P1, N1, P2, N2], P1 and P2 one album — the album and ONE chip (N2 follows the drawn N1, not P2) */
    const gid = '0123456789abcdef';
    s8 = await openItems('reply,edit,media', [photoItem('cc01', 1000, gid, 0, 2), itemOf('them', N(71), 'x', 1060), photoItem('cc02', 1120, gid, 1, 2), itemOf('them', N(72), 'x', 1180)], true);
    const d = s8.d;
    r5.albumDrawn = has(d, 'cc01') && !has(d, 'cc02');
    r5.albumOneChip = has(d, N(71)) && !has(d, N(72)) && chips(d).length === 1 && words(d).length === 1;
  } catch (e) { r5.threw = String(e && e.message); }
  finally { if (s8) close(s8); }

  /* ───────────── a6: the dev shell ───────────── */
  const e1 = {}, e2 = {}, e3 = {};
  const devErrs = [], devSent = [];
  let dom = null;
  try {
    const html = join(root, 'Spixi/Resources/Raw/html/dev.html');
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) devErrs.push(m); });
    dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((x) => x.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { const x = String(v); if (/^ixian:/.test(x)) devSent.push(x); } });
      },
    });
    const W = dom.window, d = W.document;
    const ready = await until(() => typeof W.executeUiCommand === 'function' && typeof W.setFlagsDevSafety === 'function'
      && d.querySelector('#dev-root .c-settings__body') && devSent.includes('ixian:onload'), BOOT_MS);
    const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    const btn = (n) => d.querySelector('.c-dev-flags [data-flag="' + n + '"]');
    const state = (n) => { const b = btn(n); return b ? b.getAttribute('aria-checked') : 'absent'; };
    const SAFE = '1,0,1,1,0,1';
    if (!ready) {
      for (const o of [e1, e2, e3]) o.boot = 'the dev shell did not boot within ' + BOOT_MS + ' ms';
    } else {
      push('setCaps', 'sendlog'); push('setFlashDev', '1,1,1'); push('setFlagsDev', '1,1,1,1');
      push('setFlagsDevS20', '1'); push('setFlagsDevS20G', '1'); push('setFlagsDevV1', '1,1');
      await until(() => btn('v1hints'), STEP_MS);

      /* the shown row: tenth, after addagain, a switch with the label */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1');
      e1.row = await until(() => btn(DEV_NAME), STEP_MS);
      const all = [...d.querySelectorAll('.c-dev-flags [data-flag]')].map((b) => b.dataset.flag);
      /* train7 re-base: openfail is still the tenth, after addagain; pushrow of fixb7 follows it as the eleventh */
      e1.tenth = all[all.length - 12] === DEV_NAME && all[all.length - 11] === 'pushrow' && all[all.length - 10] === 'agentlook' && all[all.length - 9] === 'agentformat' && all[all.length - 8] === 'agentfield' && all[all.length - 5] === 'phonefont' && all[all.length - 13] === 'addagain' && all[all.length - 14] === 'netpause';
      e1.tenRows = DEV_OTHERS.concat([DEV_NAME]).every((n) => all.includes(n)) && all.filter((n) => DEV_OTHERS.concat([DEV_NAME]).includes(n)).length === 21;   // train7 re-base: eleven rows (the key name stays)
      const b = btn(DEV_NAME);
      const rowEl = b && b.closest('[data-row="switch"]');
      const l = rowEl && rowEl.querySelector('.c-settings__row-label');
      e1.label = !!l && l.textContent === DEV_LABEL;
      e1.aria = !!b && b.getAttribute('aria-label') === DEV_LABEL;
      e1.switch = !!b && b.getAttribute('role') === 'switch' && b.type === 'button';

      /* the state is the 10th digit, and only it */
      e2.off = state(DEV_NAME) === 'false' && DEV_OTHERS.every((n) => state(n) === 'true');
      push('setFlagsDevSafety', SAFE, '0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0');
      await until(() => state(DEV_NAME) === 'true', STEP_MS);
      e2.on = state(DEV_NAME) === 'true' && DEV_OTHERS.every((n) => state(n) === 'false');

      /* from false, tap twice */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1');
      await until(() => state(DEV_NAME) === 'false', STEP_MS);
      const taps = [];
      for (const want of ['1', '0']) {
        const x = btn(DEV_NAME);
        if (!x) { taps.push('missing'); break; }
        const n0 = devSent.length;
        x.click();
        const flipped = x.getAttribute('aria-checked') === String(want === '1');
        const came = await until(() => devSent.length > n0, STEP_MS);
        await sleep(30);
        const got = devSent.slice(n0);
        if (!came) taps.push(want + ':no send within ' + STEP_MS + ' ms');
        else if (!(flipped && got.length === 1 && got[0] === 'ixian:devflash:' + DEV_NAME + ':' + want)) taps.push(want + ':' + JSON.stringify({ flipped, got }));
      }
      e3.sendsItsVerb = taps.length === 0 || taps.join(' ');
    }
  } catch (e) {
    for (const o of [e1, e2, e3]) if (!Object.keys(o).length) o.threw = String(e && e.message);
  } finally {
    try { if (dom) dom.window.close(); } catch (e) { /* none */ }
  }

  /* ───────────── the rows ───────────── */
  const L = a1.light || {}, D = a1.dark || {};
  const both = (key) => L[key] === true && D[key] === true;
  row('a1', 'the notice id (08 + 16 hex) draws exactly ONE event chip between a received and a sent bubble, the text is exactly "' + WORDS + '", a lock glyph, no bubble — in the light AND the dark theme; the words follow window.SL.openFailedLine, and the built dictionary holds them', {
    ran: !L.threw && !D.threw,
    lightTheme: L.themeSet === true, darkTheme: D.themeSet === true,
    lightOneChip: L.oneChip === true, darkOneChip: D.oneChip === true,
    lightWords: L.words === true, darkWords: D.words === true,
    rowIsChip: both('rowIsChip'), lock: both('lock'), bubblesAround: both('bubblesAround'), notStored: both('notStored'),
    slKey: both('slKey'), fromSL: both('fromSL'), fallback: both('fallback'),
  });
  row('a2', 'a hostile stored text (markup with an onerror), another sentence and an empty text under the notice id: no element is made from it, the chip text is still exactly the ruled words, none of the stored text is in the log', {
    ran: !r2.threw, chips: r2.chips === true, hostile: r2.hostile === true, noElement: r2.noElement === true, noStoredText: r2.noStoredText === true,
  });
  row('a3', 'the ruled words under an ordinary 16-byte id draw a normal bubble, not a chip', { ran: !r3.threw, sixteenByte: r3.sixteenByte === true });
  row('a4', 'the ruled words under a one-byte id other than 07 (09, 08, 06, 0a), 08 + 15 hex, 08 + 17 hex, 09 + 16 hex, 08 + 16 upper-case hex and 08 + 16 with a g draw no chip (each a bubble); the control notice id in the same chat draws its chip', {
    ran: !r4.threw, noChipOfTheseIds: r4.noChipOfTheseIds === true, bubbles: r4.bubbles === true, onlyTheControl: r4.onlyTheControl === true,
  });
  row('a5', 'a notice right after a notice adds no second chip (the log AND a live row; a third as well); a notice after a normal row (received or sent) does; a notice after another event chip (the id-01 line) does; in an album log [P1, N1, P2, N2] the album and ONE chip are drawn', {
    ran: !r5.threw, firstDrawn: r5.firstDrawn === true, secondAndThirdNot: r5.secondAndThirdNot === true, liveSecondNot: r5.liveSecondNot === true,
    totalChips: r5.totalChips === true, afterNormalRows: r5.afterNormalRows === true, otherChipBetween: r5.otherChipBetween === true,
    albumDrawn: r5.albumDrawn === true, albumOneChip: r5.albumOneChip === true,
  });
  row('a8', 'the other paths of the skip: with the cap olderInsert an older page [N1, N2] over [M, N3] and [M0, N1] over [N2, M] draw one chip of each pair (the inner case through the insert path); the delete of the row between two notices hides the second, the delete of the first shows it again; an update push to a notice (hostile text) keeps our words and makes no element, and a hidden notice stays hidden', {
    ran: !r8.threw, innerShown: r8.innerShown === true, innerChips: r8.innerChips === true, innerInserted: r8.innerInserted === true, innerOrder: r8.innerOrder === true,
    seamShown: r8.seamShown === true, seamChips: r8.seamChips === true,
    delStart: r8.delStart === true, delBetween: r8.delBetween === true, delFirst: r8.delFirst === true,
    updWords: r8.updWords === true, updNoElement: r8.updNoElement === true, updHidden: r8.updHidden === true,
  });
  row('a6', 'the BUILT dev shell: a ten-digit second argument of setFlagsDevSafety shows the row `openfail` as the tenth table row (after addagain), a switch button whose label and aria-label are the fixed label naming flagOpenFail; its state is the 10th value only; a tap flips it at once and sends exactly ONE ixian:devflash:openfail:<1|0>, the second tap the other', {
    ran: !e1.boot && !e1.threw, row: e1.row === true, tenth: e1.tenth === true, tenRows: e1.tenRows === true, label: e1.label === true, aria: e1.aria === true, switch: e1.switch === true,
    tenthOff: e2.off === true, tenthOn: e2.on === true, sendsItsVerb: e3.sendsItsVerb === true,
  });
  const noErr = errsAll.length === 0 && devErrs.length === 0;
  row('a7', 'no page error in the chat runs or the dev run' + (noErr ? '' : ' ' + JSON.stringify(errsAll.concat(devErrs)).slice(0, 300)), { none: noErr });
}
