/* ==== The Developer row of the unobserved task exception switch — the dev shell, EXECUTED on the BUILT
 * Spixi/Resources/Raw/html/dev.html in jsdom (the approach of pins-mediagate2/b-dev). C#'s pushes go through the shell's own
 * executeUiCommand with base64 arguments (DevPage's order: setCaps, setFlashDev, setFlagsDev, setFlagsDevS20, setFlagsDevS20G,
 * setFlagsDevV1, setFlagsDevSafety); the outgoing `ixian:` commands are caught at the Location href setter. The boot is a
 * CONDITION wait with a generous limit; a boot or a send that does not come in time is a red row, never a throw.
 *   e1 shown     — setFlagsDevSafety with a ten-digit second argument shows the row `unobservedlimit` as the SEVENTH
 *                  table row of the flags card (right after `invskipblock`, right before `netpause`, then `addagain` and the last row `openfail`), a button
 *                  with role switch; its label is exactly
 *                  LABEL (it names flagUnobservedRateLimit and says it acts at the next start) and its aria-label is the label.
 *   e2 position  — the row's aria-checked comes from the 7th value of the second argument, and only from it:
 *                  "1,1,1,1,1,1,0,1,1,1" → false with the nine other rows true; "0,0,0,0,0,0,1,0,0,0" → true with the nine other rows false.
 *   e3 tap       — a tap on the row flips it at once and sends exactly ONE `ixian:devflash:unobservedlimit:<1|0>` (the new
 *                  state, 1 = ON); a second tap sends the other value.
 *   e4 bad second — after a good ten-value push each time, a second argument with nine or eleven values, a value other than
 *                  0 | 1 ("2", "x", an empty value) or no second argument shows no row of the table (one 0 | 1 per row of
 *                  SWITCH_ROWS, exactly).
 *   e5 no error  — no page error.
 * Re-based by merge train 5 (with bgpause's eighth row `netpause`): eight digits, the row is the seventh of eight (no longer the
 *   last), "only it" covers the seven other rows; the rule of each row is unchanged.
 * renewkeys re-base: nine digits (addagain the ninth and last row, after netpause), "only it" covers the eight other rows, eight and ten
 *   values are the bad lengths; the rule of each row is unchanged.
 * honesttick re-base: ten digits (openfail the tenth and last row, after addagain), "only it" covers the nine other rows, nine and eleven
 *   values are the bad lengths; the rule of each row is unchanged.
 * train7 re-base: eleven digits (pushrow of fixb7 the eleventh and last row, after openfail), "only it" covers the ten other rows,
 *   ten and twelve values are the bad lengths; the rule of each row is unchanged.
 * Twenty-one digits (the last rows are phonefont, seennow, agentwork, albumgeo, avatarheal): twenty and twenty-two values are the bad lengths; no rule changed.
 * LIMITS: jsdom lays nothing out (the row is not measured or seen); the label is compared as text; C#'s side (the 7th value
 *   is the stored flagUnobservedRateLimit, absent = 1; the verb stores it in dev mode only) is csh SwitchRowTests and
 *   pins-mediagate2/b-cs. Deliberate breaks (#802): scripts/pins-idlefix/breaks-b.mjs. */
const NAME = 'unobservedlimit';
const LABEL = 'Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)';
const OTHERS = ['mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'netpause', 'addagain', 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal']; // renewkeys re-base: the ninth row; honesttick re-base: the tenth row; train7 re-base: the eleventh row (pushrow of fixb7)
const BOOT_MS = 60000, STEP_MS = 10000;

export default async function (h) {
  const { ok, root, join, readFileSync, JSDOM, VirtualConsole, sleep } = h;
  const T = '★ idlefix-b';
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
  const html = join(root, 'Spixi/Resources/Raw/html/dev.html');
  const until = async (cond, ms) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 > ms) return false;
      await sleep(20);
    }
  };

  const e1 = {}, e2 = {}, e3 = {}, e4 = {};
  const errs = [], sent = [];
  let dom = null;
  try {
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((s) => s.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { const c = String(v); if (/^ixian:/.test(c)) sent.push(c); } });
      },
    });
    const W = dom.window, d = W.document;
    const ready = await until(() => typeof W.executeUiCommand === 'function' && typeof W.setFlagsDevSafety === 'function'
      && d.querySelector('#dev-root .c-settings__body') && sent.includes('ixian:onload'), BOOT_MS);
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    const btn = (n) => d.querySelector('.c-dev-flags [data-flag="' + n + '"]');
    const state = (n) => { const b = btn(n); return b ? b.getAttribute('aria-checked') : 'absent'; };
    const SAFE = '1,0,1,1,0,1';
    if (!ready) {
      for (const o of [e1, e2, e3, e4]) o.boot = 'the dev shell did not boot within ' + BOOT_MS + ' ms';
    } else {
      push('setCaps', 'sendlog'); push('setFlashDev', '1,1,1'); push('setFlagsDev', '1,1,1,1');
      push('setFlagsDevS20', '1'); push('setFlagsDevS20G', '1'); push('setFlagsDevV1', '1,1');
      await until(() => btn('v1hints'), STEP_MS);

      /* e4: each bad second argument after a good one shows no table row */
      const bad = {};
      /* honesttick re-base: ten values are good; nine (one below) and eleven (one above) are bad */
      /* train7 re-base: eleven values are good; ten (one below) and twelve (one above) are bad */
      for (const w of ['1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,x,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '', null]) {
        push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1');
        const shown = await until(() => btn(NAME), STEP_MS);
        push('setFlagsDevSafety', SAFE, w);
        const gone = await until(() => btn(NAME) === null && OTHERS.every((n) => btn(n) === null) && btn('winappmarker'), STEP_MS);
        bad[JSON.stringify(w)] = shown && gone;
      }
      e4.noRow = Object.values(bad).every(Boolean) || JSON.stringify(bad);

      /* e1 / e2 */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1');
      e1.row = await until(() => btn(NAME), STEP_MS);
      const all = [...d.querySelectorAll('.c-dev-flags [data-flag]')].map((b) => b.dataset.flag);
      /* honesttick re-base: openfail is the tenth and last row now; the row is still right after invskipblock and right before netpause */
      /* train7 re-base: pushrow (fixb7) is the eleventh and last row, after openfail; the row is still right after invskipblock and right before netpause */
      e1.last = all[all.length - 15] === NAME && all[all.length - 16] === 'invskipblock' && all[all.length - 14] === 'netpause' && all[all.length - 13] === 'addagain' && all[all.length - 12] === 'openfail' && all[all.length - 11] === 'pushrow' && all[all.length - 10] === 'agentlook' && all[all.length - 9] === 'agentformat' && all[all.length - 8] === 'agentfield' && all[all.length - 5] === 'phonefont';
      const b = btn(NAME);
      const row = b && b.closest('[data-row="switch"]');
      const l = row && row.querySelector('.c-settings__row-label');
      e1.label = !!l && l.textContent === LABEL;
      e1.aria = !!b && b.getAttribute('aria-label') === LABEL;
      e1.switch = !!b && b.getAttribute('role') === 'switch' && b.type === 'button';
      e2.seventhOff = state(NAME) === 'false' && OTHERS.every((n) => state(n) === 'true');
      push('setFlagsDevSafety', SAFE, '0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0');
      await until(() => state(NAME) === 'true', STEP_MS);
      e2.seventhOn = state(NAME) === 'true' && OTHERS.every((n) => state(n) === 'false');

      /* e3: from false, tap twice */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1');
      await until(() => state(NAME) === 'false', STEP_MS);
      const taps = [];
      for (const want of ['1', '0']) {
        const x = btn(NAME);
        if (!x) { taps.push('missing'); break; }
        const n0 = sent.length;
        x.click();
        const flipped = x.getAttribute('aria-checked') === String(want === '1');
        const came = await until(() => sent.length > n0, STEP_MS);
        await sleep(30);
        const got = sent.slice(n0);
        if (!came) taps.push(want + ':no send within ' + STEP_MS + ' ms');
        else if (!(flipped && got.length === 1 && got[0] === 'ixian:devflash:' + NAME + ':' + want)) taps.push(want + ':' + JSON.stringify({ flipped, got }));
      }
      e3.sendsItsVerb = taps.length === 0 || taps.join(' ');
    }
  } catch (e) {
    for (const o of [e1, e2, e3, e4]) if (!Object.keys(o).length) o.threw = String(e && e.message);
  } finally {
    try { if (dom) dom.window.close(); } catch (e) { /* none */ }
  }
  ok(F(e1).length === 0, T + ' e1 a ten-digit second argument shows the unobservedlimit row seventh (after invskipblock, before netpause, addagain and openfail), a switch button whose label and aria-label are the fixed label naming flagUnobservedRateLimit — failing: ' + JSON.stringify(F(e1)) + (e1.boot ? ' ' + e1.boot : ''));
  ok(F(e2).length === 0, T + ' e2 the row\'s position is the 7th value of setFlagsDevSafety\'s second argument, and only it — failing: ' + JSON.stringify(F(e2)));
  ok(F(e3).length === 0, T + ' e3 a tap flips the row at once and sends exactly ixian:devflash:unobservedlimit:<1|0> (one command per tap) — failing: ' + JSON.stringify(F(e3)) + (typeof e3.sendsItsVerb === 'string' ? ' ' + e3.sendsItsVerb : ''));
  ok(F(e4).length === 0, T + ' e4 a second argument with nine or eleven values, a value other than 0 | 1, or none shows no row of the table — failing: ' + JSON.stringify(F(e4)) + (typeof e4.noRow === 'string' ? ' ' + e4.noRow : ''));
  const e5 = { none: errs.length === 0 };
  ok(F(e5).length === 0, T + ' e5 no page error — failing: ' + JSON.stringify(F(e5)) + ' ' + JSON.stringify(errs).slice(0, 300));
}
