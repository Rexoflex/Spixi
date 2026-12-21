/* ==== S8 PICKS (P-V) — ★ #1239 R1 THE RECORDING BAR: trash (Discard) · dot · "0:07 / 0:30" · the LIVE WAVE · ➤ ====
 * On the BUILT chat.html (jsdom), driven only through C#'s pushes (voiceRec + the NEW voiceRecLevel):
 *   · the ✕ is the trash "Discard recording" (the verb is still ixian:voicerec:cancel); the timer keeps "m:ss / 0:30"
 *   · voiceRecLevel(n): one bar per push at the END (the oldest leaves the start, the count stays), rounded + clamped to
 *     0..100; a non-number is dropped; a level for a stopped / closed bar changes nothing; no level ever leaves as a verb
 *   · the wave is decorative (aria-hidden) and NOT red: the newest bars resolve to the strong tier, the oldest to the
 *     quiet one (light 600 / 300, dark 300 / 600); stopped = neutral ink; the dot stays the error red
 *   · the last 5 s: data-near, "3 s left" over the wave's leading end, the TIMER in the warning colour — the dot stays
 *     the error red (★ #46 r1 NIT: the universal "recording" sign); before: nothing
 * ★ artbuild (ruling 2600) RE-BASE (Damir's pick B; against #1239 R1 for the look only): the bar wears the SENT bubble's colour. The wave tiers are
 *   white at 1 / .86 / .62, the dot is white (it still pulses), the last 5 s turn the time into a white chip with the sent colour as its ink
 *   (was the warning colour), stopped = the wave and the dot at 60 % white. New clause timeAA: the time and the hint hold ≥ 4.5 : 1 on every sent
 *   colour (7 canvases + 6 picks, light + dark), recording, stopped and in the chip. Every behaviour clause is unchanged.
 * Deliberate breaks (S8 picks hand-back): the state check in setComposerRecLevel dropped → stoppedIgnores ·
 *   the clamp dropped → clamped · REC_NEAR_MS = the max → near · the trash name back to cancelRecording → discard ·
 *   the voiceRecLevel handler's digits test inverted → levels · the newest tier rule dropped → tiers */
import { kit } from './v-kit.mjs';
export default async function (h) {
  const { ok } = h;
  const K = kit(h);
  const { sleep } = K;
  try {
    const s = await K.open();
    const { W, d, push } = s;
    const r = {};
    const bar = () => d.querySelector('.c-composer__rec');
    const bars = () => [...d.querySelectorAll('.c-composer__rec-wave > .c-composer__rec-bar')];
    const hOf = (b) => b.style.getPropertyValue('--rec-h');
    push('voiceRec', 'recording', '0');
    await sleep(30);
    const b = bar();
    const cancel = b && b.querySelector('.c-composer__rec-cancel');
    r.discard = !!cancel && cancel.getAttribute('aria-label') === 'Discard recording';
    r.timer = !!b && b.querySelector('.c-composer__rec-time').textContent === '0:00 / 0:30';
    const wave = b && b.querySelector('.c-composer__rec-wave');
    r.waveHidden = !!wave && wave.getAttribute('aria-hidden') === 'true';
    const n0 = bars().length;
    r.manyBars = n0 >= 120;
    r.flatAtStart = bars().every((x) => hOf(x) === '' || hOf(x) === '0');
    /* the levels: one bar each at the END, in order */
    const first = bars()[0];
    const before = s.sent.length;
    for (const v of ['10', '50', '100', '250', '-5', 'abc', '', '37.6', 'NaN']) push('voiceRecLevel', v);
    await sleep(20);
    const tail = bars().slice(-6).map(hOf);
    r.levels = JSON.stringify(tail) === JSON.stringify(['10', '50', '100', '100', '0', '38']);
    r.clamped = tail[3] === '100' && tail[4] === '0';
    r.countKept = bars().length === n0 && bars()[0] !== first;
    r.noVerb = s.sent.slice(before).filter((c) => /level|voicerec/i.test(c)).length === 0;
    /* tiers: the newest bar = the strong tier, the oldest = the quiet one; never the error red */
    const bgOf = (x) => W.getComputedStyle(x).getPropertyValue('background') + W.getComputedStyle(x).getPropertyValue('background-color');
    const all = bars();
    r.tiers = /--rec-wave-new/.test(bgOf(all[all.length - 1])) && /--rec-wave-old/.test(bgOf(all[0])) && /--rec-wave-mid/.test(bgOf(all[all.length - 20]));
    r.notRed = all.every((x) => !/error/.test(bgOf(x)));
    /* ★ artbuild: the tiers the bars READ, in both themes (was the primary ramp 600/300 · 300/600), on the sent colour */
    const de = d.documentElement, themeWas = de.getAttribute('data-theme');
    const inTheme = (th, fn) => { if (th === 'dark') de.setAttribute('data-theme', 'dark'); else de.removeAttribute('data-theme'); const v = fn(); if (themeWas) de.setAttribute('data-theme', themeWas); else de.removeAttribute('data-theme'); return v; };
    const flat = (v) => String(v || '').replace(/\s+/g, '').replace(/\b0\./g, '.');
    const tier = (n) => flat(W.getComputedStyle(b).getPropertyValue(n));
    r.themeTiers = ['light', 'dark'].every((th) => inTheme(th, () => tier('--rec-wave-new') === '#fff' && tier('--rec-wave-mid') === 'rgba(255,255,255,.86)' && tier('--rec-wave-old') === 'rgba(255,255,255,.62)'));
    r.sentGround = ['light', 'dark'].every((th) => inTheme(th, () => /^var\(--surface-bubble-sent\)/.test(W.getComputedStyle(b).getPropertyValue('background').trim())));
    const dotOf = () => W.getComputedStyle(b.querySelector('.c-composer__rec-dot'));
    const white = (v) => /^(#fff(fff)?|rgb\(255,255,255\))/.test(flat(v));
    const dotWhite = () => white(dotOf().getPropertyValue('background')) || white(dotOf().getPropertyValue('background-color'));
    r.dotWhite = dotWhite() && /rec-ring-w/.test(dotOf().animationName + ' ' + dotOf().animation);
    /* ★ artbuild timeAA: the ink of `el` over the sent colour (or over its own white chip), every sent colour × theme */
    const rgba = (v) => { v = flat(v); let m = /^#([0-9a-f]{3})$/i.exec(v); if (m) return [...m[1]].map((x) => parseInt(x + x, 16)).concat(1); m = /^#([0-9a-f]{6})$/i.exec(v); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
      m = /^rgba?\(([\d.]+),([\d.]+),([\d.]+)(?:,([\d.]+))?\)/.exec(v); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
    const lum = (c) => { const g = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * g(c[0]) + 0.7152 * g(c[1]) + 0.0722 * g(c[2]); };
    const cr = (x, y) => { const [p, q] = [lum(x), lum(y)].sort((u, v) => v - u); return (p + 0.05) / (q + 0.05); };
    const minInk = (el) => {
      const was = ['data-theme', 'data-chat-ground', 'data-chat-sent'].map((a) => [a, de.getAttribute(a)]);
      let min = 99, n = 0;
      for (const th of ['light', 'dark']) for (const [g, c] of [...['flat', 'gradient', 'blue', 'green', 'aurora', 'dusk', 'ocean'].map((x) => [x, '']), ...['blue', 'violet', 'teal', 'pink', 'orange', 'graphite'].map((x) => ['flat', x])]) {
        if (th === 'dark') de.setAttribute('data-theme', 'dark'); else de.removeAttribute('data-theme');
        de.setAttribute('data-chat-ground', g); if (c) de.setAttribute('data-chat-sent', c); else de.removeAttribute('data-chat-sent');
        const res = (v) => { let x = String(v || '').trim(); for (let i = 0; i < 6; i++) { const m = /^var\((--[\w-]+)\)/.exec(x); if (!m) break; x = W.getComputedStyle(el).getPropertyValue(m[1]).trim(); } return rgba(x); };   // on the element: the bar redefines --surface-composer-pill
        const cs = W.getComputedStyle(el), ground = res('var(--surface-bubble-sent)');
        const own = res(cs.getPropertyValue('background-color')) || res(cs.getPropertyValue('background')), ink = res(cs.getPropertyValue('color'));
        if (!ground || !ink) return 0;
        const under = own && own[3] === 1 ? own : ground;
        min = Math.min(min, cr(ink.slice(0, 3).map((x, i) => x * ink[3] + under[i] * (1 - ink[3])), under)); n++;
      }
      for (const [a, v] of was) { if (v === null) de.removeAttribute(a); else de.setAttribute(a, v); }
      return n === 26 ? Math.round(min * 100) / 100 : 0;
    };
    const timeEl = b.querySelector('.c-composer__rec-time'), aa = { recording: minInk(timeEl) };
    /* the last 5 s */
    const hint = b.querySelector('.c-composer__rec-hint');
    push('voiceRec', 'recording', '7000');
    await sleep(20);
    r.notNearAt7 = !b.hasAttribute('data-near') && hint.textContent === '' && W.getComputedStyle(hint).display === 'none';
    push('voiceRec', 'recording', '27000');
    await sleep(20);
    r.near = b.hasAttribute('data-near') && hint.textContent === '3 s left' && hint.getAttribute('aria-hidden') === 'true'
      && b.querySelector('.c-composer__rec-time').textContent === '0:27 / 0:30'
      && /--surface-bubble-sent/.test(W.getComputedStyle(timeEl).getPropertyValue('color'))   /* ★ artbuild: a white chip, the sent colour as its ink (was --text-warning; the dot was --icon-error) */
      && white(W.getComputedStyle(timeEl).getPropertyValue('background'))
      && dotWhite();
    aa.chip = minInk(timeEl); aa.hint = minInk(hint);
    /* stopped: frozen — a level changes nothing, the near hint goes, the bars go neutral */
    push('voiceRec', 'stopped', '30000');
    await sleep(20);
    const snap = bars().map(hOf).join(',');
    push('voiceRecLevel', '90');
    await sleep(20);
    r.stoppedIgnores = bars().map(hOf).join(',') === snap;
    r.stoppedNotNear = !b.hasAttribute('data-near') && hint.textContent === '';
    r.stoppedQuiet = /rgba\(255,255,255,\.6\)/.test(flat(bgOf(bars()[bars().length - 1])));   /* ★ artbuild: was --icon-neutral-03 on the grey bar */
    aa.stopped = minInk(timeEl);
    r.timeAA = Object.values(aa).every((x) => x >= 4.5);
    r.chipGoes = !white(W.getComputedStyle(timeEl).getPropertyValue('background'));
    /* closed: no bar, a level is harmless */
    push('voiceRec', 'idle', '0');
    await sleep(20);
    push('voiceRecLevel', '55');
    await sleep(20);
    r.closedHarmless = !bar();
    /* the trash still sends the one cancel verb */
    push('voiceRec', 'recording', '1000');
    await sleep(500);
    const b2 = s.sent.length;
    bar().querySelector('.c-composer__rec-cancel').click();
    await sleep(20);
    r.cancelVerb = JSON.stringify(s.sent.slice(b2).filter((c) => /^ixian:voice/.test(c))) === JSON.stringify(['ixian:voicerec:cancel']);
    r.noErr = K.noErr(s.errs);
    ok(Object.values(r).every((x) => x === true),
      '★★ S8 picks (#1239 R1) RECORDING BAR on the built chat shell: the trash "Discard recording" (still ixian:voicerec:cancel), "m:ss / 0:30" kept; voiceRecLevel = one bar at the END per push (rounded, clamped 0..100, a non-number dropped, the count kept, no verb out); the wave is aria-hidden and NOT red (newest = the strong tier, oldest = the quiet tier); artbuild (ruling 2600): the bar wears the sent colour, white tiers 1 / .86 / .62, a white pulsing dot; the last 5 s → data-near + "3 s left" + the time on a white chip (not at 0:07); stopped = frozen, 60 % white, a level ignored; the time and the hint ≥ 4.5 : 1 on all 13 sent colours × 2 themes in every state; closed = harmless — ' + JSON.stringify(aa) + ' '
      + JSON.stringify(r));
    s.dom.window.close();
  } catch (e) { ok(false, 'S8 picks v-rec THREW: ' + (e && e.stack || e)); }
}
