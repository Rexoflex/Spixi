/* The date that floats at the top of a chat while the user scrolls: the component in jsdom, with places that the test gives (jsdom lays nothing
 * out), and its seat in the built chat page.
 *   F1  it comes with a scroll of the user (a finger, a wheel, a key, the scroll bar), says the day of the last pill above, and goes one second
 *       after the last scroll event
 *   F2  a scroll of the page itself (a new message, an open chat) does not bring it, and does not keep it; two fingers (the text size) do not bring it
 *   F3  it is gone at once while a real pill stands at its place, above the first day, and in an empty log
 *   F4  it stays right when older messages come, when messages go and after a jump
 *   F5  one look for each frame, whatever the number of scroll events; a look reads date pills only, by halves, and between two pills it
 *       reads none; at rest it reads nothing
 *   F6  hidden from a screen reader, no tap, no blur, and the log itself is not touched
 *   F7  its place: over the log at the inset that the script knows, under the menus, hidden at rest; a date pill has its place in the log itself
 * LIMIT: how smooth it scrolls is measured in a browser (float-measure.mjs in this folder) and on the phone. Breaks: breaks.mjs. */
export default async function (h) {
  const { ok, root, readFileSync, join, load, sleep, stripCssComments } = h, HTML = join(root, 'Spixi/Resources/Raw/html');
  const row = (id, what, r) => ok(Object.values(r).every((v) => v === true), 'lean1 (' + id + '): ' + what + ' — ' + JSON.stringify(r));
  const { W, d } = await (async () => { const dom = await load('components.html'); return { W: dom.window, d: dom.window.document }; })();
  let frames = []; W.requestAnimationFrame = (f) => frames.push(f); const frame = async () => { await sleep(0); const f = frames; frames = []; for (const x of f) x(0); };
  /* a clock of the test for this window, so that a busy machine changes no answer */
  let clock = 1000, timers = []; W.performance.now = () => clock; W.setTimeout = (f, ms = 0) => { timers.push({ at: clock + Math.max(1, ms), f }); return timers.length; };
  const wait = async (ms) => { const end = clock + ms; for (;;) { const t = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; timers = timers.filter((x) => x !== t); clock = Math.max(clock, t.at); t.f(); await sleep(0); } clock = end; await sleep(0); };
  const reads = { sep: 0, other: 0 }, HIGH = 22, EP = W.Element.prototype, rect = EP.getBoundingClientRect;
  EP.getBoundingClientRect = function () { reads.other++; return rect.call(this); };
  for (const k of ['scrollHeight', 'clientHeight', 'clientWidth']) Object.defineProperty(EP, k, { configurable: true, get() { reads.other++; return 0; } });
  /* a log: items of [kind, height]; the place of an item is the sum of the heights above it */
  const make = (items) => {
    const canvas = d.createElement('div'), log = d.createElement('div'); canvas.append(log); d.body.append(canvas);
    const put = (kind, high, text) => { const e = d.createElement('div'); e.className = kind; e.dataset.h = high; if (kind === 'c-datesep') { const p = d.createElement('span'); p.className = 'c-datesep__pill'; p.textContent = text; e.append(p); } else e.textContent = 'x'; return e; };
    const top = (e) => { let y = 0; for (const x of log.children) { if (x === e) return y; y += +x.dataset.h; } return y; };
    Object.defineProperty(W.HTMLElement.prototype, 'offsetTop', { configurable: true, get() { const pill = this.className === 'c-datesep__pill'; reads[pill ? 'sep' : 'other']++; return pill ? top(this.parentElement) + 12 : top(this); } });
    Object.defineProperty(W.HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { reads[this.className === 'c-datesep__pill' ? 'sep' : 'other']++; return HIGH; } });
    for (const i of items) log.append(put(...i));
    let at = 0; Object.defineProperty(log, 'scrollTop', { configurable: true, get: () => at, set: (v) => { at = v; } });
    const el = W.Spixi.createFloatDate({ target: log }); canvas.append(el);
    const fire = (type, o = {}) => { const e = new W.Event(type, { bubbles: true }); Object.assign(e, o); log.dispatchEvent(e); };
    const to = async (y, how = 'touchmove') => { if (how) fire(how); at = y; fire('scroll'); await frame(); };
    return { log, el, put, fire, to, frame, get state() { return el.dataset.state || ''; }, get text() { return el.textContent; }, set at(v) { at = v; } };
  };
  const day = (t, n = 10) => [['c-datesep', 38, t], ...Array.from({ length: n }, () => ['row', 100])];   // one day is 1,038 high

  let s = make([...day('Mon'), ...day('Tue'), ...day('Wed')]);
  const r1 = { before: s.state === '' };
  for (const [how, y, want] of [['touchmove', 300, 'Mon'], ['wheel', 1500, 'Tue'], ['keydown', 2600, 'Wed']]) { await s.to(y, how); r1[how] = s.state === 'on' && s.text === want; await wait(1100); r1[how + 'Goes'] = s.state === 'off'; }
  s.fire('pointerdown', { pointerType: 'mouse' }); await wait(350); await s.to(400, null); r1.bar = s.state === 'on' && s.text === 'Mon';
  await wait(600); await s.to(420, null); await wait(600); r1.stays = s.state === 'on'; await wait(500); r1.oneSecond = s.state === 'off';
  W.dispatchEvent(new W.Event('pointerup'));
  row('F1', 'it comes with a scroll of the user, says the day at the top and goes one second after the last one', r1);
  await wait(320); await s.to(1500, null); const r2 = { quiet: s.state === 'off' }; s.fire('pointerdown', { pointerType: 'touch' }); await s.to(1600, null); r2.tap = s.state === 'off';
  s.fire('touchmove', { touches: [{}, {}] }); await s.to(1500, null); r2.pinch = s.state === 'off';
  s.fire('pointerdown', { pointerType: 'mouse' }); W.dispatchEvent(new W.Event('pointercancel')); await s.to(1600, null); r2.drop = s.state === 'off';
  for (const [name, every, ends, long] of [['kept', 130, true, 3000], ['keptNoEnd', 250, false, 3000], ['keptByFrames', 16, true, 7000]]) {   // the user's scroll, its run-out, then the page's own ones without a pause of one second
    await s.to(1500); for (let i = 0; i < 6; i++) { await wait(200); await s.to(1500 + i, null); } r2[name + 'Run'] = s.state === 'on'; if (ends) s.fire('scrollend');
    for (let t = 0; t < long; t += every) { await wait(every); await s.to(1600 + t / 100, null); } r2[name] = s.state === 'off';
  }
  r2.pageInRunOut = await (async () => { await s.to(1500); for (let i = 0; i < 120; i++) { await wait(16); await s.to(1500 + i, null); if (i === 20) s.fire('scrollend'); } return s.state === 'on'; })(); await wait(1100); r2.thenGoes = s.state === 'off';
  row('F2', 'a scroll of the page itself does not bring it and does not keep it', r2);

  const at = async (y) => { await s.to(y); return s.state + (s.state === 'on' ? ':' + s.text : ''); }, T = 1038 + 12;   // the place of the pill of Tue
  row('F3', 'never beside a real pill of the same place, never above the first day', { on: await at(T - 8) === 'same', below: await at(T - 8 - 25) === 'same', far: await at(T - 8 - 27) === 'on:Mon', back: await at(T - 8) === 'same', above: await at(T - 8 + 25) === 'same', past: await at(T - 8 + 27) === 'on:Tue', head: await (async () => { s.log.prepend(s.put('row', 400)); return at(0); })() === 'off',
    empty: await (async () => { const e = make([]); await e.to(10); return e.state; })() === 'off' });

  s = make([...day('Mon'), ...day('Tue')]); await s.to(1500);
  const r4 = { start: s.text === 'Tue' };
  s.log.prepend(...day('Sun').map((i) => s.put(...i))); s.at = 1500; await s.frame(); r4.older = s.state === 'on' && s.text === 'Mon';   // the same place shows another day now
  s.at = 2538; s.fire('scroll'); await s.frame(); r4.kept = s.text === 'Tue';
  for (const e of [...s.log.children].slice(22, 33)) e.remove(); s.at = 1500; await s.frame(); r4.deleted = s.text === 'Mon';
  await s.to(1500); s.log.children[1].dataset.h = 1800; await wait(50); await s.to(1501); await wait(210); await s.frame(); r4.grownAtTheEnd = s.text === 'Sun'; s.log.children[1].dataset.h = 100; await wait(210);   // no event comes after it
  await s.to(1500); s.log.children[1].dataset.h = 1800; await wait(210); await s.to(1501); r4.grown = s.text === 'Sun'; s.log.children[1].dataset.h = 100; await wait(210);
  await s.to(200); r4.jump = s.text === 'Sun'; s.log.replaceChildren(); await s.frame(); r4.cleared = s.state === 'off';
  row('F4', 'older messages, a delete, a row that grew, a jump and an emptied log: it says the day that is there', r4);

  s = make(Array.from({ length: 128 }, (_, i) => day('Day ' + i, 7)).flat()); reads.sep = 0; reads.other = 0;
  s.fire('touchmove'); for (let i = 0; i < 40; i++) { s.at = 50000 + i; s.fire('scroll'); } const queued = frames.length; await s.frame(); const one = reads.sep; await s.to(50060); const between = reads.sep === one;
  const before = s.log.outerHTML; await s.to(60000); const text = s.text, same = s.log.outerHTML === before; await wait(1100); const rest = reads.sep; s.at = 100; s.fire('scroll'); await s.frame(); s.log.append(s.put('row', 10)); await sleep(0);
  row('F5', 'one look for each frame, by halves, of the date pills only, and none at rest', { one: queued === 1, between, few: one > 0 && one <= 10, pillsOnly: reads.other === 0, right: /^Day \d+$/.test(text), rest: reads.sep === rest && frames.length === 0 });

  const css = stripCssComments(readFileSync(join(HTML, 'chat.html'), 'utf8')), src = readFileSync(join(root, 'src/shells/chat.html'), 'utf8');
  const own = (/\.c-floatdate \.c-datesep__pill \{([^}]*)\}/.exec(css) || [])[1] || '', box = (/\.c-floatdate \{([^}]*)\}/.exec(css) || [])[1] || '';
  row('F6', 'only for the eye, and it changes nothing in the log', { reader: s.el.getAttribute('aria-hidden') === 'true', tap: /pointer-events: none;/.test(box), noBlur: /[^-]backdrop-filter: none;/.test(own) && /-webkit-backdrop-filter: none;/.test(own) && /background: var\(--surface-chat-chip\);/.test(own),
    look: s.el.firstElementChild.className === 'c-datesep__pill', atOnce: /\.c-floatdate\[data-state="on"\],\s*\.c-floatdate\[data-state="same"\] \{ visibility: visible; transition: none; will-change: opacity; \}\s*\.c-floatdate\[data-state="on"\] \{ opacity: 1; \}/.test(css) && !/data-state="same"\][^}]*opacity: 1/.test(css), seat: src.includes("box.closest('.c-chat-canvas').append(stl, createFloatDate({ target: box }));"), log: same });
  const from = css.indexOf('.c-datesep {'), own2 = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((m) => /\.c-datesep(?![\w-])/.test(m[1]) && /(?:^|[;\s])(?:position|transform|contain|translate|filter|will-change)\s*:/.test(m[2])).map((m) => m[1].trim());
  row('F7', 'it stands over the log, at the inset that the script knows, and a date pill has its place in the log itself', { over: /position: absolute;/.test(box) && /z-index: var\(--z-10\);/.test(box), inset: /inset-block-start: var\(--spacing-8\);/.test(box) && /--spacing-8:\s*8px;/.test(css + readFileSync(join(HTML, 'spixi.tokens.css'), 'utf8')) && /const FLOAT_TOP = 8;/.test(readFileSync(join(root, 'src/components/float-date.js'), 'utf8')),
    middle: /inset-inline: 0;/.test(box) && /justify-content: center;/.test(box), atRest: /opacity: 0;\s*visibility: hidden;/.test(box), wins: from >= 0 && css.indexOf('.c-floatdate {') > css.indexOf('.c-chat-canvas > *'), pills: own2.length === 0 || own2.join() });
  W.close();
}
