/* ==== S11 B (#1262) — THE LAUNCH ART: welcome 1–4 + restore, inline, dark set, one entrance per slide ====
 * On the BUILT intro.html (launch.html → LaunchPage; jsdom):
 *   · the four slides draw welcome1…welcome4 IN ORDER (W1 round 3 · W2 round 1 · W3 round 3 · W4 round 1) and the
 *     restore hero draws restore (round 3) — decorative svgs, no <img>, no images/onboarding path left in the bundle
 *     ★ S20F W-5 re-base (#1425): the order is now welcome2 · welcome1 · welcome3 · welcome4 (the ID card leads); the
 *     retry hero (W-8, #1426) draws restore too — its own build
 *     ★ artbuild2 (ruling 2606) RE-BASE: the slides hold text only; the four scenes stand in ONE layer behind them (illustrations.js
 *     welcomeLayer; pins-artbuild2/a-welcome.mjs). The heroes are unchanged. RETIRED: "one entrance per slide" (the paused rule of an
 *     off-screen slide): no slide has a drawing any more; the layer's one entrance is a-welcome (7).
 *   · the art sits under the launch dark pin (closest [data-theme] = dark) and the BUILT token sheet's dark block
 *     carries the dark --il-* set, so the pinned subtree resolves the dark drawing
 * Deliberate breaks: see the S11 B report. */
import { b2Kit } from '../pins-s9/b2-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, stripCssComments } = h;
  const { boot } = b2Kit(h);
  let s = null;
  try {
    s = await boot('intro.html');
    const { d } = s;
    const deco = (x) => !!x && x.getAttribute('aria-hidden') === 'true' && x.getAttribute('focusable') === 'false' && x.children.length > 1;
    const slides = [...d.querySelectorAll('.c-launch__slide')];
    const layer = d.querySelector('.c-launch__welcome > .wl');
    const arts = layer ? [...layer.querySelectorAll('.wl-props > svg')] : [];
    const hero = d.querySelector('.c-launch__hero > svg.c-launch__hero-illo');
    const names = [slides.length, arts.length, d.querySelectorAll('.c-launch__carousel svg').length, layer && layer.getAttribute('data-illo')];
    const bundle = readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.bundle.js'), 'utf8');
    const lsCode = h.stripCode(readFileSync(join(root, 'src/components/launch-shell.js'), 'utf8'));
    const retryHero = d.querySelector('[data-launch-view="retry"] .c-launch__hero > svg.c-launch__hero-illo');
    ok(slides.length === 4 && JSON.stringify(names) === '[4,4,0,"welcomeLayer"]' && layer.getAttribute('aria-hidden') === 'true' && arts.every((x) => x.children.length > 1)
       && !d.querySelector('.c-launch__carousel img') && deco(hero) && hero.getAttribute('data-illo') === 'restore'
       && deco(retryHero) && retryHero.getAttribute('data-illo') === 'restore' && retryHero !== hero
       && !/images\/onboarding\//.test(lsCode) && !/base \+ '[\w-]+\.png'/.test(bundle),
      '★ S11 B (#1262) → ★ S20F (#1425): the welcome draws its four scenes in one decorative layer, no drawing in a slide (artbuild2), and the restore + retry heroes draw restore — inline, decorative, no <img>, no onboarding PNG path left — ' + JSON.stringify(names));

    const pin = (x) => { const t = x && x.closest('[data-theme]'); return t ? t.dataset.theme : null; };
    const tok = stripCssComments(readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.tokens.css'), 'utf8'));
    const darkBlocks = [...tok.matchAll(/(?:^|\})\s*\[data-theme="dark"\]\s*\{([^}]*)\}/g)].map((m) => m[1]).join('\n');
    ok([...arts, hero].every((x) => pin(x) === 'dark') && /--il-glow:\s*#6c63ff;/.test(darkBlocks) && /--il-screen:\s*#15171c;/.test(darkBlocks),
      '★ S11 B: the launch art lives under the launch DARK pin and the built dark token block carries the dark --il-* set — the pinned subtree draws the dark set in both app themes');

    ok(s.errs.length === 0, '★ S11 B: the launch shell raised no page error — ' + JSON.stringify(s.errs.slice(0, 3)));
  } catch (e) {
    ok(false, '★ S11 B b-launch threw: ' + e.message);
  } finally { if (s) { try { s.dom.window.close(); } catch (_) {} s = null; } }
}
