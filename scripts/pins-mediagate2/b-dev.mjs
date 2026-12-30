/* ==== The Developer rows of the runtime switches — the dev shell, EXECUTED on the BUILT Spixi/Resources/Raw/html/dev.html in jsdom.
 * C#'s pushes go through the shell's own executeUiCommand with base64 arguments (DevPage's order: setCaps, setFlashDev,
 * setFlagsDev, setFlagsDevS20, setFlagsDevS20G, setFlagsDevV1, setFlagsDevSafety); the outgoing `ixian:` commands are caught
 * at the Location href setter. The boot is a CONDITION wait (the push handlers exist, the screen body is built, ixian:onload
 * was sent) with a generous limit; a boot or a send that does not come in time is a red row, never a throw out of the module.
 *   d1 before        — after the boot and the flag pushes up to setFlagsDevV1, no row of the ten names exists.
 *   d2 one argument  — setFlagsDevSafety with ONE argument: the six safety rows with their states, none of the ten new rows.
 *   d3 two arguments — the second argument "1,0,1,0,0,1,0,1,1,1": ten new rows in the card of the safety rows, after them, in the
 *                      order of SwitchRowRules.Rows, each `aria-checked` from its digit; each label names its key and says
 *                      it acts at the next start (the aria-label is the label); the flagMediaAutoWord row says it is not the
 *                      voice and paste row (`mediagate`); the safety rows keep their states.
 *   d4 taps          — a tap on each new row sends exactly `ixian:devflash:<name>:<1|0>` (the new state, 1 = ON) and flips it
 *                      at once (optimistic); one command per tap.
 *   d5 bad second    — "0,1", the NINE values "1,1,1,1,1,1,1,1,1", "2,1,1,1,1,1,1,1,1,1", the ELEVEN values "1,1,1,1,1,1,1,1,1,1,1", "" and a later ONE-argument push after a good one: no new row,
 *                      the six safety rows still shown with their states.
 *   d6 no error      — no page error in either boot.
 * Re-based by idlefix item 2: a seventh row (unobservedlimit, flagUnobservedRateLimit) — the names, the keys and the digit counts
 *   take seven; every rule is unchanged (pins-idlefix/b-dev holds the seventh row's own label and verb).
 * Re-based: the table has seven rows (the network pause row last, its label names flagNetPause); the good argument has seven values and
 * six values are a bad argument now; rules unchanged.
 * Merge train 5: both re-bases together — eight rows (unobservedlimit seventh, netpause eighth); the good argument has eight
 *   values, seven and nine values are bad arguments (one below, one above); rules unchanged.
 * renewkeys re-base: nine rows (addagain ninth, its label names flagAddAgain); the good argument has nine values, eight and ten values
 *   are bad arguments; rules unchanged.
 * honesttick re-base: ten rows (openfail tenth, its label names flagOpenFail); the good argument has ten values, nine and eleven values
 *   are bad arguments; rules unchanged.
 * train7 re-base: eleven rows (pushrow of fixb7 eleventh, its label names flagPushRow); the good argument has eleven values, ten and
 *   twelve values are bad arguments; rules unchanged; the row texts keep their words.
 * LIMITS: jsdom lays nothing out (no row is measured or seen); the labels are compared as text; C#'s side (which values it
 *   sends) is b-cs and csh SwitchRowTests. Deliberate breaks (#802): scripts/pins-mediagate2/breaks-b.mjs. */
const NAMES = ['mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'unobservedlimit', 'netpause', 'addagain', 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal']; // renewkeys re-base: the ninth row; honesttick re-base: the tenth row; train7 re-base: the eleventh (pushrow of fixb7), appended last
const KEYS = ['flagMediaAutoWord', 'flagMediaSettingsWord', 'flagMediaWordResend', 'flagMemCollect', 'flagCacheTrim', 'flagInvSkipBlock', 'flagUnobservedRateLimit', 'flagNetPause', 'flagAddAgain', 'flagOpenFail', 'flagPushRow', 'flagAgentLook', 'flagAgentFormat', 'flagAgentField', 'flagEveryThread', 'flagAgentThreads', 'flagPhoneFont', 'flagSeenNow', 'flagAgentWork', 'flagD2AlbumGeo', 'flagAvatarHeal']; // renewkeys re-base: the ninth key; honesttick re-base: the tenth key; train7 re-base: the eleventh
const SAFETY = ['safeappid', 'safestorage', 'safepick', 'nativeconfirm', 'historylock', 'winappmarker'];
const BOOT_MS = 60000, STEP_MS = 10000;

export default async function (h) {
  const { ok, root, join, readFileSync, JSDOM, VirtualConsole, sleep } = h;
  const T = '★ devrows';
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

  const boot = async () => {
    const errs = [], sent = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const dom = new JSDOM(readFileSync(html, 'utf8'), {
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
    const seed = () => {
      push('setCaps', 'sendlog');
      push('setFlashDev', '1,1,1');
      push('setFlagsDev', '1,1,1,1');
      push('setFlagsDevS20', '1');
      push('setFlagsDevS20G', '1');
      push('setFlagsDevV1', '1,1');
    };
    const flags = () => [...d.querySelectorAll('.c-dev-flags [data-flag]')];
    const named = (list) => flags().filter((b) => list.includes(b.dataset.flag));
    const state = (n) => { const b = d.querySelector('.c-dev-flags [data-flag="' + n + '"]'); return b ? b.getAttribute('aria-checked') : 'absent'; };
    return { dom, W, d, push, seed, flags, named, state, sent, errs, ready };
  };
  const close = (s) => { try { if (s) s.dom.window.close(); } catch (e) { /* none */ } };
  const SAFE_ARG = '1,0,1,1,0,1', SAFE_WANT = SAFE_ARG.split(',').map((x) => String(x === '1'));
  const safetyKept = (s) => SAFETY.every((n, i) => s.state(n) === SAFE_WANT[i]);

  /* —— boot 1: d1 … d4 —— */
  const d1 = {}, d2 = {}, d3 = {}, d4 = {};
  let s = null, errs1 = null;
  try {
    s = await boot();
    if (!s.ready) {
      for (const o of [d1, d2, d3, d4]) o.boot = 'the dev shell did not boot within ' + BOOT_MS + ' ms';
    } else {
      s.seed();
      d1.flagsCard = await until(() => s.d.querySelector('.c-dev-flags [data-flag="v1hints"]'), STEP_MS);
      d1.noRow = s.named(NAMES).length === 0;

      s.push('setFlagsDevSafety', SAFE_ARG);
      d2.safetyRows = await until(() => s.named(SAFETY).length === 6, STEP_MS);
      d2.safetyStates = safetyKept(s);
      d2.noRow = s.named(NAMES).length === 0;

      const DIG = '1,0,1,0,0,1,0,1,1,1,0,1,0,1,1,0,1,1,1,1,1', // honesttick re-base: ten values; train7 re-base: eleven values (pushrow of fixb7 eleventh)
         want = DIG.split(',').map((x) => String(x === '1'));
      s.push('setFlagsDevSafety', SAFE_ARG, DIG);
      d3.rows = await until(() => s.named(NAMES).length === NAMES.length, STEP_MS);
      const all = s.flags().map((b) => b.dataset.flag);
      const mine = all.filter((n) => NAMES.includes(n));
      d3.order = JSON.stringify(mine) === JSON.stringify(NAMES);
      d3.afterSafety = all.indexOf(NAMES[0]) > all.indexOf('winappmarker') && all.indexOf('winappmarker') >= 0
        && JSON.stringify(all.slice(all.indexOf('winappmarker') + 1)) === JSON.stringify(NAMES);
      d3.oneCard = s.d.querySelectorAll('.c-dev-flags').length === 1;
      d3.states = NAMES.every((n, i) => s.state(n) === want[i]);
      const labelOf = (n) => { const b = s.d.querySelector('.c-dev-flags [data-flag="' + n + '"]'); const row = b && b.closest('[data-row="switch"]'); const l = row && row.querySelector('.c-settings__row-label'); return { text: l ? l.textContent : '', aria: b ? b.getAttribute('aria-label') : '' }; };
      d3.labels = NAMES.every((n, i) => { const l = labelOf(n); return l.text.includes(KEYS[i]) && /next start/.test(l.text) && l.aria === l.text; });
      d3.notMediaGate = /not the voice and paste row/.test(labelOf('mediaautoword').text);
      d3.switches = s.named(NAMES).every((b) => b.getAttribute('role') === 'switch' && b.type === 'button');
      d3.safetyKept = safetyKept(s);

      const taps = [];
      for (const n of NAMES) {
        const b = s.d.querySelector('.c-dev-flags [data-flag="' + n + '"]');
        if (!b) { taps.push(n + ':missing'); continue; }
        const before = b.getAttribute('aria-checked');
        const next = before === 'true' ? '0' : '1';
        const verb = 'ixian:devflash:' + n + ':' + next;
        const n0 = s.sent.length;
        b.click();
        const flipped = b.getAttribute('aria-checked') === String(next === '1');
        const came = await until(() => s.sent.length > n0, STEP_MS);
        await sleep(30);
        const got = s.sent.slice(n0);
        if (!came) taps.push(n + ':no send within ' + STEP_MS + ' ms');
        else if (!(flipped && got.length === 1 && got[0] === verb)) taps.push(n + ':' + JSON.stringify({ flipped, got, verb }));
      }
      d4.eachSendsItsVerb = taps.length === 0 || taps.join(' ');
    }
    errs1 = s.errs.slice();
  } catch (e) {
    for (const o of [d1, d2, d3, d4]) if (!Object.keys(o).length) o.threw = String(e && e.message);
  } finally {
    close(s);
  }
  ok(F(d1).length === 0, T + ' d1 no row of the ten names before C# sends their positions — failing: ' + JSON.stringify(F(d1)) + (d1.boot ? ' ' + d1.boot : ''));
  ok(F(d2).length === 0, T + ' d2 a ONE-argument setFlagsDevSafety shows the six safety rows with their states and none of the ten new rows — failing: ' + JSON.stringify(F(d2)));
  ok(F(d3).length === 0, T + ' d3 the second argument "1,0,1,0,0,1,0,1,1,1": ten new rows in the flags card after the safety rows, in the SwitchRowRules order, each aria-checked from its digit, each label names its key and says "next start", the flagMediaAutoWord row is not the voice and paste row — failing: ' + JSON.stringify(F(d3)));
  ok(F(d4).length === 0, T + ' d4 a tap on each new row flips it at once and sends exactly ixian:devflash:<name>:<1|0> (one command) — failing: ' + JSON.stringify(F(d4)) + (typeof d4.eachSendsItsVerb === 'string' ? ' ' + d4.eachSendsItsVerb : ''));

  /* —— boot 2: d5 —— */
  const d5 = {};
  let s2 = null, errs2 = null;
  try {
    s2 = await boot();
    if (!s2.ready) d5.boot = 'the dev shell did not boot within ' + BOOT_MS + ' ms';
    else {
      s2.seed();
      await until(() => s2.d.querySelector('.c-dev-flags [data-flag="v1hints"]'), STEP_MS);
      const bad = {};
      /* honesttick re-base: ten values are good now; nine (one below) and eleven (one above) are bad, with the 2 among ten */
      /* train7 re-base: eleven values are good now; ten (one below) and twelve (one above) are bad, with the 2 among eleven */
      for (const w of ['0,1', '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '']) {
        /* a good push first, so the bad one has something to change: the wait is for the rows to go, not for the safety rows */
        s2.push('setFlagsDevSafety', SAFE_ARG, '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1');
        const shown = await until(() => s2.named(NAMES).length === NAMES.length, STEP_MS);
        s2.push('setFlagsDevSafety', SAFE_ARG, w);
        bad[JSON.stringify(w)] = shown && await until(() => s2.named(NAMES).length === 0, STEP_MS) && safetyKept(s2);
      }
      d5.badSecond = Object.values(bad).every(Boolean) || JSON.stringify(bad);
      s2.push('setFlagsDevSafety', SAFE_ARG, '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1');
      d5.goodFirst = await until(() => s2.named(NAMES).length === NAMES.length, STEP_MS);
      s2.push('setFlagsDevSafety', SAFE_ARG);
      d5.oneArgLater = await until(() => s2.named(NAMES).length === 0, STEP_MS) && safetyKept(s2);
    }
    errs2 = s2.errs.slice();
  } catch (e) {
    d5.threw = String(e && e.message);
  } finally {
    close(s2);
  }
  ok(F(d5).length === 0, T + ' d5 a bad second argument ("0,1", nine values, "2,1,1,1,1,1,1,1,1,1", eleven values, "") and a later one-argument push show no new row; the safety rows stay with their states — failing: ' + JSON.stringify(F(d5)) + (typeof d5.badSecond === 'string' ? ' ' + d5.badSecond : '') + (d5.boot ? ' ' + d5.boot : ''));

  const d6 = { boot1: Array.isArray(errs1) && errs1.length === 0, boot2: Array.isArray(errs2) && errs2.length === 0 };
  ok(F(d6).length === 0, T + ' d6 no page error in either boot — failing: ' + JSON.stringify(F(d6)) + ' ' + JSON.stringify([errs1, errs2]).slice(0, 300));
}

