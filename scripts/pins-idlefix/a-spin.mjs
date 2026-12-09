/* ==== idlefix a-spin — the boot spinner of the chat page turns 8 times, and 8 more at attach ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/chat.html in jsdom, through the shell's own pushes
 * (executeUiCommand with base64 arguments, as C# sends them; C#'s order: onChatScreenReady, setChatMode, setCaps,
 * clearMessages, the rows, messagesDone, onChatScreenLoaded):
 *   sa blank page    — a booted document that got no push (the pre-warmed blank page): no CSS rule that runs `infinite`
 *                      matches an element of it, in the mobile and the desktop form, for every value of the root
 *                      attributes below; the spinner is on screen and its rule is `chat-boot-spin 0.8s linear 8`; no
 *                      other rule that matches the spinner node sets an `animation` / `animation-*` property; nothing
 *                      restarts the spinner in the blank page (the node read at boot is the same connected object after
 *                      the wait, and no child list and no attribute under #messages changed); `restartBootSpinner(`
 *                      stands exactly twice in the code of the built shell (its definition and the one call in
 *                      onChatScreenReady).
 *   sb restart       — onChatScreenReady(<address>) before the first render puts a NEW spinner node of the same class in
 *                      the same place, synchronously (checked when the push returns, before any timer or frame); after
 *                      the first render the same push leaves every child node of #messages as it was (the same objects,
 *                      compared when the push returns — a render the handler queues for a later frame is not compared);
 *                      with an empty address the spinner is the same node.
 *   sc first render  — the first render removes the `.chat-boot` node: C#'s order, the order after a second attach push,
 *                      and the 500 ms fallback of an attach with no history pushes.
 *   sd reduced motion — a `@media (prefers-reduced-motion: reduce)` block holds a rule for `.chat-boot__spinner` with
 *                      `animation: none` (or `animation-name: none`), and it wins the cascade: its selector is exactly
 *                      the spinner rule's selector (the same specificity), it comes AFTER the spinner rule in CSSOM order,
 *                      and no animation-family declaration of the spinner rule (`animation`, `animation-*`, their
 *                      `-webkit-` forms) has the priority `important`.
 * LIMITS (source-text / CSSOM pin, #1735): jsdom computes no animation and no layout, so "runs infinite" is read from
 *   the declarations of the rules (`animation`, `animation-iteration-count`, their -webkit- forms), not from a running
 *   animation; a rule whose `@media` / `@supports` condition is false still counts (every block is walked);
 *   a `display:none` or `visibility:hidden` ancestor is not considered — a match counts even when nothing is painted;
 *   before matching, pseudo-elements (::before, ::after, …, the -webkit- / -moz- pseudos) and the dynamic pseudo-classes
 *   :hover :active :focus :focus-visible :focus-within are removed from a selector (so a rule matches MORE often than in
 *   the browser, never less); a selector jsdom cannot parse fails the row with its text. The root attributes varied:
 *   data-theme (light, dark), data-platform (none, android, ios, maccatalyst, windows), data-p1 (absent, present),
 *   data-chat-ground (its seven values), data-chat-pattern (contours, rings); other root attributes and other states of
 *   the page (a state a script sets later) are not varied. Coverage: the count of `infinite` declarations in the text of
 *   every <style> element and linked stylesheet (comments stripped) must equal the count read from the CSSOM — a rule
 *   jsdom's parser dropped turns the row red instead of passing unseen. Inline `style` attributes are checked for an
 *   `infinite` animation (the attribute text; a value a script sets through `el.style` that jsdom drops is not seen);
 *   SVG <animate> / <animateTransform> / <animateMotion> / <set> with repeatCount="indefinite" are checked;
 *   `Element.prototype.animate` is watched by a getter (it is undefined in jsdom, as before): any read of it in the blank
 *   page fails the row; a Web Animation started another way, a canvas, a video and a GIF are not seen. That the browser
 *   restarts the CSS animation of a new element is the engine's rule (CSS Animations Level 1), not a row here: sb proves
 *   the new node, the render pair and the walk prove the ring.
 *   RESTART WATCH (sa): the wait after boot is 7 s, so a timer restart in the blank page with a period up to about 7 s
 *   (counted from the load event) is seen; a longer period, or a restart after a later event, is not. The watch is a
 *   MutationObserver on #messages (childList, attributes, subtree) from the return of the boot to the end of the sweep, plus the
 *   identity of the node read at boot. The call count is source text: `restartBootSpinner(` in the built shell with its
 *   comments stripped (stripCode) — a call through an alias or a computed name is not counted (the watch still sees a
 *   restart that runs in the blank page). OTHER ANIMATION RULES (sa): every style rule of the CSSOM (all blocks walked)
 *   whose selector (stripped as above) matches the spinner node in the blank page, for every root-attribute value, and
 *   that sets a property named `animation` / `animation-*` / `-webkit-animation*` — other than the spinner rule and the
 *   reduced-motion rule — fails the row; a rule that matches only in another state of the page is not seen. CASCADE (sd):
 *   the order and the equal selector are read from the CSSOM; jsdom computes no cascade, so a rule of higher specificity
 *   elsewhere that sets `animation` is the job of the OTHER ANIMATION RULES check of sa, not of sd.
 *   NO BREAK FOR THE HELPER'S `!firstRenderDone` GUARD: after the first render no spinner node exists, so a helper
 *   without that guard behaves the same and no pin can see it; sb proves the behaviour (the log children keep their
 *   identity after the first render), not the guard.
 *   MERGE TRAIN 5 (ruling 2387, the two recorded gaps of review round 2): the watch of sa also observes attributes, so a
 *   restart IN PLACE (a class or style toggle on the spinner or an ancestor under #messages) is seen; sd refuses the
 *   priority `important` on every animation-family declaration of the spinner rule, the -webkit- form included. NOT seen
 *   by the watch: a restart by a class or style toggle ABOVE #messages (on <body> or <html>) or by an edit of a stylesheet
 *   (no mutation under #messages); the call count and the OTHER ANIMATION RULES check stay the guard there.
 * Deliberate breaks (#802): scripts/pins-idlefix/breaks-a.mjs — one edit each in the BUILT chat.html (one in src/ + build). */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { aKit, LIMIT } from '../pins-mediagate2/a-kit.mjs';

const T0 = 1699963440;
const SPIN = '.chat-boot__spinner';
const ROOT_VARIANTS = {
  'data-theme': ['light', 'dark'],
  'data-platform': [null, 'android', 'ios', 'maccatalyst', 'windows'],
  'data-p1': [null, ''],
  'data-chat-ground': ['flat', 'gradient', 'green', 'blue', 'aurora', 'dusk', 'ocean'],
  'data-chat-pattern': ['contours', 'rings'],
};
/* a key of the row: no character that ends the failing-key list of the breaks runner */
const keyOf = (s) => String(s).replace(/\s+/g, ' ').replace(/\[/g, '(').replace(/\]/g, ')').replace(/["\\]/g, "'").slice(0, 140);
/* the selector list split at its top-level commas */
const splitTop = (s) => {
  const out = []; let depth = 0, cur = '', q = null;
  for (const ch of String(s)) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth += 1; else if (ch === ')' || ch === ']') depth -= 1;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
const PSEUDO_EL = /::?(?:before|after|first-line|first-letter|placeholder|selection|marker|backdrop|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)(?:\([^)]*\))?/gi;
const DYNAMIC = /:(?:hover|active|focus-visible|focus-within|focus)(?![\w-])/gi;
const matchable = (sel) => {
  let s = sel.replace(PSEUDO_EL, '').replace(DYNAMIC, '').replace(/:not\(\s*\)/g, '').trim();
  if (!s || /[>+~]$/.test(s)) s = (s + ' *').trim();
  return s;
};
const ANIM_PROPS = ['animation', '-webkit-animation', 'animation-iteration-count', '-webkit-animation-iteration-count'];
const INF_TEXT = /(?:^|[;{\s])(?:-webkit-)?animation(?:-iteration-count)?\s*:[^;{}]*\binfinite\b/gi;
const norm = (v) => String(v || '').replace(/\s+/g, ' ').trim();

/* every style rule of the document's sheets: { rule, media: [condition texts] } — @media / @supports / @import walked, @keyframes not */
function styleRules(d) {
  const out = [];
  const walk = (rules, media) => {
    for (const r of rules || []) {
      const kind = (r.constructor && r.constructor.name) || '';
      if (r.type === 7 || /Keyframes/.test(kind)) continue;
      if (r.type === 3 && r.styleSheet) { walk(r.styleSheet.cssRules, media); continue; }
      if (typeof r.selectorText === 'string' && r.style) out.push({ rule: r, media, at: out.length });
      if (r.cssRules && typeof r.selectorText !== 'string') walk(r.cssRules, [...media, norm(r.media ? r.media.mediaText : r.conditionText || kind)]);
    }
  };
  for (const sh of d.styleSheets) walk(sh.cssRules, []);
  return out;
}
const infiniteDecls = (st) => ANIM_PROPS.filter((p) => /\binfinite\b/i.test(st.getPropertyValue(p) || ''));
/* the names of the animation properties a rule sets */
const animNames = (st) => { const n = []; for (let i = 0; i < st.length; i++) if (/^(?:-webkit-)?animation(?:-|$)/i.test(st[i])) n.push(st[i]); return n; };
const isReduced = (x) => x.media.some((m) => /prefers-reduced-motion:\s*reduce/i.test(m));
/* the spinner rule (top level, the exact selector, an animation) and the reduced-motion rule of it */
const spinRules = (rules) => rules.filter((x) => x.media.length === 0 && norm(x.rule.selectorText) === SPIN && norm(x.rule.style.getPropertyValue('animation')));
const reducedRules = (rules) => rules.filter((x) => isReduced(x) && splitTop(x.rule.selectorText).some((sel) => norm(sel) === SPIN)
  && (norm(x.rule.style.getPropertyValue('animation')) === 'none' || norm(x.rule.style.getPropertyValue('animation-name')) === 'none'));

export default async function (h) {
  const { root, join, JSDOM, VirtualConsole, stripCssComments, stripCode, sleep } = h;
  const { until, need, settle, row, b64 } = aKit(h);
  const T = '★ idlefix';
  const HTML = join(root, 'Spixi/Resources/Raw/html/chat.html');

  /* the boot of a-kit, plus: console errors of the page are errors of the row (the dispatcher logs a throwing push to
     console.error), and a getter on Element.prototype.animate records every read (the value stays undefined, as in jsdom) */
  const boot = async (query) => {
    const errs = [], sent = [], animateReads = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    vc.on('error', (...a) => errs.push('console.error: ' + a.map(String).join(' ').slice(0, 200)));
    const dom = new JSDOM(readFileSync(HTML, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + HTML + (query ? '?' + query : ''), virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        Object.defineProperty(w.Element.prototype, 'animate', { configurable: true, get() { animateReads.push(this.localName || '?'); return undefined; } });
        const sym = Object.getOwnPropertySymbols(w.location).find((s) => s.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + HTML; }, set(v) { const c = String(v); if (/^ixian:/.test(c)) sent.push(c); } });
        const store = new Map();
        Object.defineProperty(w, 'localStorage', { configurable: true, value: { getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null), setItem: (k, v) => { store.set(String(k), String(v)); },
          removeItem: (k) => { store.delete(String(k)); }, clear: () => store.clear(), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } } });
      },
    });
    const W = dom.window, d = W.document;
    const s = { dom, W, d, errs, sent, animateReads, push: (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x)))) };
    const ready = await until(() => sent.includes('ixian:onload') && d.readyState === 'complete' && typeof W.executeUiCommand === 'function' && typeof W.onChatScreenReady === 'function');
    if (!ready) { try { W.close(); } catch (e) { /* best effort */ } throw new Error('the built chat.html did not send ixian:onload and expose executeUiCommand within ' + LIMIT + ' ms'); }
    return s;
  };
  const box = (s) => s.d.getElementById('messages');
  const spinner = (s) => s.d.querySelector('#messages > .chat-boot > ' + SPIN);
  const text = (id, dt) => ['addThem', id, 'addrPeer', 'Ana', '', 'words ' + id, String(T0 + dt), 'True', 'True', 'True', 'False', 'False'];
  const ROWS = [text('m1', 0), text('m2', 60)];
  const painted = (s) => ROWS.every((r) => s.d.querySelector('#messages [data-msgid="' + r[1] + '"]'));
  /* C#'s order after the attach push (onChatScreenReady is sent by the caller) */
  const burst = (s) => {
    s.push('setChatMode', '0', '0', '', 'False');
    s.push('setCaps', 'tipResult,composeSend,reply,edit,media');
    s.push('clearMessages', 'false');
    for (const r of ROWS) s.push(r[0], ...r.slice(1));
    s.push('messagesDone');
    s.push('onChatScreenLoaded');
  };

  /* a blank document of one form, with its restart watch: the spinner node read at boot and every child-list change
     under #messages from here to the end of the sweep */
  const watch = async (keep, query) => {
    const s = keep(await boot(query));
    s.sp0 = spinner(s);
    s.logChanges = 0;
    new s.W.MutationObserver((ms) => { s.logChanges += ms.length; }).observe(box(s), { childList: true, attributes: true, subtree: true });
    return s;
  };
  /* the blank-page sweep of one document form: → the keys it adds to r */
  const sweep = async (r, s, form) => {
    await settle(s);
    const d = s.d, el = d.documentElement;
    r[form + '.spinnerShown'] = !!spinner(s) && box(s).children.length === 1;
    /* coverage: the `infinite` declarations of the text against the ones the CSSOM holds */
    const texts = [...d.querySelectorAll('style')].map((e) => e.textContent);
    for (const l of d.querySelectorAll('link[rel~="stylesheet"]')) {
      try { texts.push(readFileSync(fileURLToPath(new s.W.URL(l.getAttribute('href'), d.URL).href), 'utf8')); } catch (e) { r[form + '.linkRead(' + keyOf(l.getAttribute('href')) + ')'] = false; }
      r[form + '.linkSheet(' + keyOf(l.getAttribute('href')) + ')'] = !!l.sheet && l.sheet.cssRules.length > 0;
    }
    const inText = texts.reduce((n, t) => n + (stripCssComments(t).match(INF_TEXT) || []).length, 0);
    const rules = styleRules(d);
    const inf = rules.filter((x) => infiniteDecls(x.rule.style).length);
    const inCssom = inf.reduce((n, x) => n + infiniteDecls(x.rule.style).length, 0);
    r[form + '.coverage'] = inText > 0 && inText === inCssom;
    if (inText !== inCssom) r[form + '.coverage(text ' + inText + ' cssom ' + inCssom + ')'] = false;
    /* every infinite rule against every element, for every value of the root attributes */
    const keys = Object.keys(ROOT_VARIANTS);
    const saved = keys.map((k) => el.getAttribute(k));
    const combos = keys.reduce((acc, k) => acc.flatMap((c) => ROOT_VARIANTS[k].map((v) => ({ ...c, [k]: v }))), [{}]);
    const hits = new Set(), bad = new Set(), other = new Set();
    const sp = spinner(s), own = new Set([...spinRules(rules), ...reducedRules(rules)].map((x) => x.rule));
    const animRules = rules.filter((x) => !own.has(x.rule) && animNames(x.rule.style).length);
    for (const c of combos) {
      for (const k of keys) { if (c[k] == null) el.removeAttribute(k); else el.setAttribute(k, c[k]); }
      for (const x of animRules) {
        for (const sel of splitTop(x.rule.selectorText)) {
          try { if (sp && sp.matches(matchable(sel))) other.add(sel); } catch (e) { bad.add(sel); }
        }
      }
      for (const x of inf) {
        for (const sel of splitTop(x.rule.selectorText)) {
          const m = matchable(sel);
          try { if (d.querySelector(m)) hits.add(sel); } catch (e) { bad.add(sel); }
        }
      }
    }
    keys.forEach((k, i) => { if (saved[i] == null) el.removeAttribute(k); else el.setAttribute(k, saved[i]); });
    r[form + '.noInfinite'] = hits.size === 0 && bad.size === 0;
    for (const sel of hits) r[form + '.infinite(' + keyOf(sel) + ')'] = false;
    for (const sel of bad) r[form + '.unparsed(' + keyOf(sel) + ')'] = false;
    r[form + '.noOtherAnim'] = other.size === 0 && !!sp;
    for (const sel of other) r[form + '.otherAnim(' + keyOf(sel) + ')'] = false;
    r[form + '.ruleCount'] = inf.length > 0;
    /* inline animations, SMIL, Element.animate */
    const inline = [...d.querySelectorAll('[style]')].filter((e) => /animation[^;]*\binfinite\b/i.test(e.getAttribute('style') || '')
      || ANIM_PROPS.some((p) => /\binfinite\b/i.test(e.style.getPropertyValue(p) || '')));
    r[form + '.noInlineInfinite'] = inline.length === 0;
    const smil = [...d.querySelectorAll('animate, animateTransform, animateMotion, set')].filter((e) => /indefinite/i.test(e.getAttribute('repeatCount') || '') || /indefinite/i.test(e.getAttribute('repeatDur') || ''));
    r[form + '.noSmilIndefinite'] = smil.length === 0;
    r[form + '.animateUnread'] = s.animateReads.length === 0;
    r[form + '.noErr'] = s.errs.length === 0;
    r[form + '.noLogMutation'] = s.logChanges === 0;
    r[form + '.sameSpinner'] = !!s.sp0 && spinner(s) === s.sp0 && s.sp0.isConnected;
    return rules;
  };

  await row(T + ' sa blank page: a booted chat document that got NO push (mobile and desktop form, every value of the root attributes) — no CSS rule that runs `infinite` matches any of its elements (CSSOM of the built shell, @media / @supports walked, every infinite declaration of the text found in the CSSOM), no inline / SMIL / Element.animate loop; the spinner is shown and its rule is exactly `chat-boot-spin 0.8s linear 8` (8 turns of 0.8 s); no other rule that matches the spinner node sets an animation property; nothing restarts the spinner in the blank page within 7 s (the same node, no change under #messages); `restartBootSpinner(` stands only at its definition and its one call in onChatScreenReady', async (r, keep) => {
    const m = await watch(keep, 'mobile=1'), dk = await watch(keep, 'desktop=1');
    await sleep(7000);                    // the restart watch: longer than a restart period up to about 7 s (the head)
    const rules = await sweep(r, m, 'mobile');
    await sweep(r, dk, 'desktop');
    const own = spinRules(rules);
    r.spinRuleOnce = own.length === 1;
    const st = own.length ? own[own.length - 1].rule.style : null;
    r.spin8 = !!st && norm(st.getPropertyValue('animation')) === 'chat-boot-spin 0.8s linear 8'
      && !norm(st.getPropertyValue('animation-iteration-count')) && !norm(st.getPropertyValue('animation-duration'));
    /* the call sites, source text of the built shell (comments stripped): the definition and the one call in onChatScreenReady */
    const code = stripCode(readFileSync(HTML, 'utf8'));
    const ocr = code.slice(code.indexOf('    onChatScreenReady(address) {'), code.indexOf('\n    },', code.indexOf('    onChatScreenReady(address) {')));
    r.callSites = (code.match(/restartBootSpinner\(/g) || []).length === 2 && (code.match(/function restartBootSpinner\(address\) \{/g) || []).length === 1
      && (ocr.match(/restartBootSpinner\(address\);/g) || []).length === 1;
  });

  await row(T + ' sb restart: onChatScreenReady(<address>) before the first render replaces the spinner by a NEW node of the same class in the same place, synchronously (when the push returns); after the first render the push leaves every child of #messages the same object; with an empty address the spinner is the same node', async (r, keep) => {
    const s = keep(await boot('mobile=1'));
    await settle(s);
    const boot0 = s.d.querySelector('#messages > .chat-boot'), sp0 = spinner(s);
    r.startsWithSpinner = !!boot0 && !!sp0 && box(s).children.length === 1;
    s.push('onChatScreenReady', 'addrPeer');
    const sp1 = spinner(s);                               // read when the push returns: no timer, no frame ran
    r.syncReplaced = !!sp1 && sp1 !== sp0;
    r.sameClass = !!sp1 && sp1.className === 'chat-boot__spinner' && sp1.localName === 'span' && sp1.attributes.length === 1;
    r.oldGone = !!sp0 && !sp0.isConnected;
    r.samePlace = !!sp1 && sp1.parentNode === boot0 && boot0.childNodes.length === 1 && box(s).childNodes.length === 1 && box(s).firstChild === boot0;
    r.noErr = s.errs.length === 0;

    const e = keep(await boot('mobile=1'));
    await settle(e);
    const e0 = spinner(e);
    e.push('onChatScreenReady', '');
    r['empty.same'] = !!e0 && spinner(e) === e0 && e0.isConnected;
    e.push('onChatScreenReady', null);
    r['null.same'] = !!e0 && spinner(e) === e0 && e0.isConnected;
    r['empty.noErr'] = e.errs.length === 0;

    const p = keep(await boot('mobile=1'));
    p.push('onChatScreenReady', 'addrPeer');
    burst(p);
    await need('the history painted', () => painted(p));
    await settle(p);
    const before = [...box(p).childNodes];
    p.push('onChatScreenReady', 'addrPeer');
    const after = [...box(p).childNodes];               // read when the push returns
    r['done.noBoot'] = !p.d.querySelector('.chat-boot');
    r['done.sameChildren'] = before.length > 0 && before.length === after.length && before.every((n, i) => n === after[i]);
    r['done.noErr'] = p.errs.length === 0;
  });

  await row(T + ' sc first render: the first render removes the `.chat-boot` node — C#\'s order of pushes, the same after a second attach push, and the 500 ms fallback of an attach with no history push', async (r, keep) => {
    const a = keep(await boot('mobile=1'));
    a.push('onChatScreenReady', 'addrPeer');
    burst(a);
    await need('the history painted', () => painted(a));
    r['csOrder.gone'] = !a.d.querySelector('.chat-boot');
    const b = keep(await boot('mobile=1'));
    b.push('onChatScreenReady', 'addrPeer');
    await settle(b);
    b.push('onChatScreenReady', 'addrPeer');
    burst(b);
    await need('the history painted', () => painted(b));
    r['twice.gone'] = !b.d.querySelector('.chat-boot');
    const c = keep(await boot('mobile=1'));
    c.push('onChatScreenReady', 'addrPeer');
    r['fallback.gone'] = await until(() => !c.d.querySelector('.chat-boot'), 3000);
    r.noErr = a.errs.length === 0 && b.errs.length === 0 && c.errs.length === 0;
  });

  await row(T + ' sd reduced motion: a `@media (prefers-reduced-motion: reduce)` block of the built chat shell holds a rule for `.chat-boot__spinner` with `animation: none` (or `animation-name: none`) that wins the cascade: the same selector as the spinner rule, AFTER it in CSSOM order, and no animation-family declaration of the spinner rule (the -webkit- form too) is `!important`', async (r, keep) => {
    const s = keep(await boot('mobile=1'));
    const rules = styleRules(s.d);
    const hit = reducedRules(rules), spin = spinRules(rules);
    r.reducedRule = hit.length >= 1;
    const last = hit.length ? hit[hit.length - 1] : null, sr = spin.length ? spin[spin.length - 1] : null;
    r.sameSelector = !!last && norm(last.rule.selectorText) === SPIN;
    r.reducedAfter = !!last && !!sr && last.at > sr.at;
    r.notImportant = !!sr && sr.rule.style.getPropertyPriority('animation') !== 'important' && !/!\s*important/i.test(sr.rule.style.getPropertyValue('animation'))
      && spin.every((x) => animNames(x.rule.style).every((n) => x.rule.style.getPropertyPriority(n) !== 'important' && !/!\s*important/i.test(x.rule.style.getPropertyValue(n))));   // merge train 5 (2387): every animation-family declaration, the -webkit- form too
    r.noErr = s.errs.length === 0;
  });
}
