#!/usr/bin/env node
/**
 * generate-chat-pattern.mjs — emit the chat background pattern TILE as a
 * data-URI CSS mask so it can take per-theme token ink (CLAUDE.md "pattern
 * premium treatment"). A data-URI mask is CORS-clean even on file:// —
 * external mask URLs fail silently there (see message-bubble.css note).
 *
 * Emits THREE tiles, all synthesized here (no asset is read): Waves (`contours`), Contours (`rings`), Dunes (`dunes`, #2702).
 *
 * ★★ #997 (Damir 2026-09-28, the premium polish round): CONTOURS replace the data matrix —
 *   picked from three candidates rendered on Mist, the brand gradient and the dark canvas
 *   (constellation · fine lattice · contours). The matrix synth and its URI are RETIRED; a
 *   stored 'matrix' (or any retired style) falls through to 'contours' in all three pre-paint
 *   ladders (#690), the same fall-through every earlier retirement used.
 *
 * ★ RETIREMENTS, each on Damir's explicit ruling:
 *   · TRIANGLES synth and the LINE-ART export — E1, 2026-08-29 (#690).
 *   · DOODLES export (src/assets/images/chat-bg-doodles.svg) and LIVE FLOW canvas —
 *     #835, 2026-09-09 ("we will remove the dodole and just keep matrix and no pattern
 *     canvas"). #835 retired the SELECTOR and left the doodles URI emitted, because the
 *     generator's drift guard owned the asset and gutting it was a pipeline change, not
 *     a dial. #857 then measured it: 233 KB of a 252 KB generated sheet — 94% — shipped
 *     in every shell that links chat-pattern.css and selectable by nothing. Session W
 *     (#866) is that pipeline change: the asset is no longer READ, the URI is no longer
 *     EMITTED, and the drift guard went with the asset it guarded. The three retired
 *     asset files (chat-bg-doodles.svg · chat-bg-pattern.svg · doodle-pattern-aug.svg)
 *     stay on disk unreferenced unless Damir removes them — deleting artwork is his call.
 *   A stored pref naming ANY retired style falls through to 'contours' (was 'matrix' until #997) in all three
 *   pre-paint ladders (chat.html head script · chat.html live re-resolve ·
 *   settings.html readChatPrefs — the #690 three-ladder rule), because none of them
 *   matches a block below. Retiring a style silently re-skins whoever chose it, and
 *   the fall-through is what makes that survivable.
 *
 * Reads  nothing — the tile is synthesized (deterministic PRNG, byte-identical on every machine)
 * Writes src/styles/chat-pattern.css            (generated — do not edit)
 *
 * SELECTION CONTRACT (W5): the style rides the INHERITED custom properties
 * --chat-pattern-uri / --chat-pattern-size / --chat-pattern-tile, switched by
 * a `data-chat-pattern` attribute. Because they inherit, the SAME attribute
 * works on :root (the app-wide pref, set pre-paint) and on an individual
 * .c-chat-canvas (the settings swatch tiles, which must each show a different
 * style at once). Never key the styles off a descendant selector — the preview
 * swatches would be unreachable.
 *
 * The generated file owns the pattern PAINT (ink + mask); message-bubble.css
 * owns the layer structure (position/opacity). If this file is missing the
 * canvas fail-softs to gradient-only — never a solid ink rectangle.
 *
 * Encoding: URL-encoded utf-8 (not base64) — the path-data alphabet survives
 * encodeURIComponent nearly untouched, so the payload stays ≈1.05× the SVG
 * vs 1.33× for base64. Double quotes become apostrophes (valid XML) so the
 * URI can sit inside url("…").
 *
 * Re-run: node scripts/generate-chat-pattern.mjs
 */
import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'src/styles/chat-pattern.css');

/* —— shared: SVG → CSS-url()-safe data URI ——————————————————————————————— */
function toDataUri(rawSvg) {
  const svg = rawSvg
    .replace(/"/g, "'")        // url("…") wrapper owns the double quotes
    .replace(/\s{2,}/g, ' ')   // collapse indentation runs
    .replace(/>\s+</g, '><');  // strip inter-tag whitespace
  const encoded = encodeURIComponent(svg)
    // revert characters that are legal inside a quoted CSS url() — keeps the
    // payload readable and ~28% smaller than base64
    .replace(/%20/g, ' ')
    .replace(/%3D/g, '=')
    .replace(/%3A/g, ':')
    .replace(/%2F/g, '/')
    .replace(/%27/g, "'");
  return `url("data:image/svg+xml,${encoded}")`;
}

/* —— Contours (synthesized — #997, Damir's pick) ——————————————————————————————
 * ★ #1058 (Damir 2026-09-29: "slightly denser … don't flatten the curves"): FIVE lines per
 * tile, 48px bands (was four, 60px), SAME amplitude — flat, not diagonal (a 14° diagonal was
 * rendered and declined). Seed 3 measured: every line stays inside the tile (y 10.7…229.5)
 * and the closest two lines never come nearer than 15.4px. The 60px band text below is #997's.
 * 320×240. Four soft 0.6px lines per tile; each is a sum of two x-PERIODIC sines (period =
 * the tile width, so the tile is seamless horizontally) and stays inside its own 60px band
 * (amplitude ≤ 18 + 6.3 < 30, so no line crosses the top or bottom edge — seamless
 * vertically by construction). All alpha lives INSIDE the mask (stroke-opacity .7), so the
 * ink token alone decides the colour. Deterministic PRNG: byte-identical on every machine.
 */
/* ★★ S17 C (#1334, Damir 2026-10-11 19:13: "the waves seem more visible in the render … just rework current waves so it
   fits"): the CONTOURS tile is REDRAWN as the render's Waves (docs/renders/whats-new/parts-f/appear.js) — sixteen long
   flowing lines, one every 20 px, each its own amplitude (5 ± 4 px) and phase; the wavelength (200) divides the tile width
   (400) and the line step (20) divides its height (320), so the tile repeats with NO seam (BUTT caps: round caps at x = 0 and
   x = 400 overlapped into a visible vertical seam on the swatch). 1.3 px, full stroke: the
   opacity ladder (--chat-pattern-alpha-*) and the per-canvas ink (--chat-pattern-ink) stay the only dials. The id stays
   'contours' (every stored pref keeps working); the LABEL is "Waves" (patternStyleContours). Was: five soft lines per
   320 × 240 tile, 0.6 px at 70 % (#997). It is still ONE tiled mask, decoded once — the chat-open cost rule (15:12). */
const CONTOURS = { w: 400, h: 320, lines: 16, step: 20, x: 8, lineW: 1.3 };   // ★ values file 21:24: a point every 8 units (was 10)
const num = (v) => String(Math.round(v * 10) / 10);   // trim float noise (0.1 px is below a device pixel at 1×)

function buildContoursSvg() {
  const o = CONTOURS;
  let d = '';
  for (let i = 0; i < o.lines; i++) {
    const y0 = 10 + i * o.step, A = 5 + 4 * Math.sin(i * 0.9), ph = i * 0.55;
    for (let x = 0; x <= o.w; x += o.x) {
      const y = y0 + A * Math.sin((x / 200) * 2 * Math.PI + ph);
      d += (x ? 'L' : 'M') + num(x) + ' ' + num(y);
    }
  }
  return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" fill="none" xmlns="http://www.w3.org/2000/svg">`
    + `<path d='${d}' stroke='black' stroke-width='${o.lineW}' stroke-linecap='butt' stroke-linejoin='round'/></svg>`;
}

/* ★★ S17 C (#1335, Damir 19:22 "add it, name 'Contours'"): RINGS — the render's topographic contours, a NEW style id
   'rings' (label "Contours", patternRings). Five centres × seven wobbly rings; every ring that crosses a tile edge is
   drawn again on the far side (the wrapped copy), so the tile repeats with NO seam. Same ink, same ladder, one mask. */
const RINGS = { w: 400, h: 320, lineW: 0.9, maxW: 220, centres: [[60, 70], [300, 40], [200, 210], [360, 260], [40, 280]], rings: 7 };
function buildRingsSvg() {
  const o = RINGS;
  let r0 = 7;
  const rnd = () => { r0 = (r0 * 9301 + 49297) % 233280; return r0 / 233280; };
  const shapes = [];
  for (const [cx, cy] of o.centres) {
    for (let k = 1; k <= o.rings; k++) {
      const R = k * 16 + rnd() * 6;
      const pts = [];
      for (let a = 0; a < 360; a += 20) {
        const t = (a * Math.PI) / 180, rr = R * (1 + 0.12 * Math.sin(3 * t + k) + 0.06 * Math.cos(5 * t));
        pts.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]);
      }
      shapes.push(pts);
    }
  }
  /* smooth: a closed Catmull-Rom curve through the points; relative "s" segments (the first handle of each is the mirror of the
     last one), 0.1 px, measured from the rounded pen point so that nothing adds up. A ring wider than maxW is left out. */
  const f1 = (v) => { const x = v.toFixed(1).replace(/\.0$/, '').replace(/^(-?)0\./, '$1.'); return x === '-0' ? '0' : x; };
  const ring = (raw, dx, dy) => {
    const p = raw.map((q) => [q[0] + dx, q[1] + dy]), n = p.length, xs = p.map((q) => q[0]);
    if (Math.max(...xs) - Math.min(...xs) > o.maxW) return '';
    const h = (i) => [(p[(i + 1) % n][0] - p[(i - 1 + n) % n][0]) / 6, (p[(i + 1) % n][1] - p[(i - 1 + n) % n][1]) / 6];
    let x = +p[0][0].toFixed(1), y = +p[0][1].toFixed(1), d = 'M' + f1(x) + ' ' + f1(y);
    for (let i = 0; i < n; i++) {
      const c = p[(i + 1) % n], b = h(i), e = h((i + 1) % n), nx = +(c[0] - x).toFixed(1), ny = +(c[1] - y).toFixed(1);
      d += (i ? 's' : 'c' + f1(b[0]) + ' ' + f1(b[1]) + ' ') + [c[0] - e[0] - x, c[1] - e[1] - y, nx, ny].map(f1).join(' ');
      x = +(x + nx).toFixed(1); y = +(y + ny).toFixed(1);
    }
    return (d + 'z').replace(/ -/g, '-');
  };   // 0.1 px, as the render (integers read angular)
  let d = '';
  for (const pts of shapes) {
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const sx = [0], sy = [0];
    if (Math.min(...xs) < 0) sx.push(o.w);
    if (Math.max(...xs) > o.w) sx.push(-o.w);
    if (Math.min(...ys) < 0) sy.push(o.h);
    if (Math.max(...ys) > o.h) sy.push(-o.h);
    for (const dx of sx) for (const dy of sy) d += ring(pts, dx, dy);
  }
  return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" fill="none" xmlns="http://www.w3.org/2000/svg">`
    + `<path d='${d}' stroke='black' stroke-width='${o.lineW}' stroke-linejoin='round'/></svg>`;
}
const ringsSize = `${RINGS.w}px ${RINGS.h}px`;
const ringsUri = toDataUri(buildRingsSvg());

/* ★★ #2702 (ruling 2682 (3)): DUNES — nine wide soft folds, no lines; 480 × 720, no seam. A choice, NOT the default. A
   desktop window is wider than two tiles, so the desktop draws it 2.75 × as large: no repeat shows. */
const DUNES = { w: 480, h: 720, folds: 9, x: 24, fade: 130, ink: [0.9, 0.62, 0.78] };
function buildDunesSvg() {
  const o = DUNES, f = (v) => +v.toFixed(1), TAU = 6.28318;
  const edge = (k) => {   // two x-periodic sines: the tile width is one period, so there is no seam
    const y0 = o.h / o.folds * k, A = 34 + 14 * Math.sin(k * 2.1), ph = k * 1.05, B = 11 + 5 * Math.cos(k * 1.7), pts = [];
    for (let x = 0; x <= o.w; x += o.x) pts.push([x, y0 + A * Math.sin(TAU * x / o.w + ph) + B * Math.sin(2 * TAU * x / o.w + ph * 1.9)]);
    return pts;
  };
  const curve = (p) => p.slice(0, -1).map((b, i) => {
    const n = p.length, a = p[i - 1] || [p[0][0] - o.x, p[n - 2][1]], c = p[i + 1], d = p[i + 2] || [p[n - 1][0] + o.x, p[1][1]];
    return `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }).join('');
  let defs = '', body = '';
  for (let k = 0; k < o.folds; k++) {
    const e = edge(k), ys = e.map((q) => q[1]), top = Math.min(...ys), low = Math.max(...ys);
    for (const dy of [0, -o.h, o.h]) {   // a fold that crosses the top or the bottom is drawn again on the far side
      if (top + dy > o.h || low + dy + o.fade < 0) continue;
      body += `<g transform="translate(0 ${dy})"><path d="M0 ${f(e[0][1])}${curve(e)}V${f(e[e.length - 1][1] + o.fade)}H0Z" fill="url(#d${k})"/></g>`;
    }
    defs += `<linearGradient id="d${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(top)}" x2="0" y2="${f(low + 62)}"><stop stop-color="#000" stop-opacity="${o.ink[k % 3]}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`;
  }
  return `<svg width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" fill="none" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${body}</svg>`;
}
const dunesUri = toDataUri(buildDunesSvg());

const contoursSize = `${CONTOURS.w}px ${CONTOURS.h}px`;
const contoursUri = toDataUri(buildContoursSvg());

/* —— Emit ————————————————————————————————————————————————————————————————— */
const css = `/* GENERATED by scripts/generate-chat-pattern.mjs — DO NOT EDIT.
   Chat background pattern tile as a data-URI mask (CORS-clean on file://) so
   it takes token ink per theme: --chat-pattern-ink (tokens.css).

   W5 style contract — the active tile rides INHERITED custom properties, so
   one \`data-chat-pattern\` attribute works BOTH on :root (the app-wide pref,
   set pre-paint) and on a single .c-chat-canvas (the settings swatch tiles):
     --chat-pattern-uri   the mask image        (contours · rings · dunes)
     --chat-pattern-size  its tile size
     --chat-pattern-tile  block | none

   Source: contours ("Waves"), rings ("Contours") and dunes — synthesized in the generator (${CONTOURS.w}×${CONTOURS.h} · ${RINGS.w}×${RINGS.h})
   ★ RETIRED: triangles and line art (E1, 2026-08-29); doodles and Live flow (#835,
     2026-09-09); the doodles URI itself (#866, Session W — 233 KB nothing could select);
     the DATA MATRIX (#997, 2026-09-28 — replaced by contours, Damir's pick).
   Re-run: node scripts/generate-chat-pattern.mjs */
:root {
  --chat-pattern-uri-contours: ${contoursUri};
  --chat-pattern-size-contours: ${contoursSize};
  --chat-pattern-uri-rings: ${ringsUri};
  --chat-pattern-size-rings: ${ringsSize};
  --chat-pattern-uri-dunes: ${dunesUri};
  --chat-pattern-size-dunes: 480px 720px;

  /* ★★ #997 default style = CONTOURS (Damir, 2026-09-28). An absent pref resolves HERE, and so
     does a pref naming any retired style — 'matrix' (#997), 'triangles' and 'lineart' (#690),
     'doodles' and 'flow' (#835) — because none of them matches a block below. That
     fall-through is what stops a device that stored a retired style from rendering nothing;
     all three pre-paint ladders (#690) also normalise the value on read, so the two
     mechanisms agree. */
  --chat-pattern-uri: var(--chat-pattern-uri-contours);
  --chat-pattern-size: var(--chat-pattern-size-contours);
  --chat-pattern-tile: block;
}
[data-chat-pattern='contours'] {
  --chat-pattern-uri: var(--chat-pattern-uri-contours);
  --chat-pattern-size: var(--chat-pattern-size-contours);
  --chat-pattern-tile: block;
}
/* ★ S17 C (#1335): the rings ("Contours") — a second style; every ladder admits 'rings' */
[data-chat-pattern='rings'] {
  --chat-pattern-uri: var(--chat-pattern-uri-rings);
  --chat-pattern-size: var(--chat-pattern-size-rings);
  --chat-pattern-tile: block;
  --chat-pattern-k: 1.25;   /* "Contours" has the thinner line */
}
/* ★ #2702: Dunes, painted in the canvas's own colours (--chat-paint, tokens.css); no glow with it (the incoming bubble fell to 1.05 : 1) */
:root[data-desktop] { --chat-pattern-size-dunes: 1320px 1980px; }
[data-chat-pattern='dunes'] {
  --chat-pattern-uri: var(--chat-pattern-uri-dunes);
  --chat-pattern-size: var(--chat-pattern-size-dunes);
  --chat-pattern-tile: block;
  --chat-pattern-k: var(--chat-dunes-k);   /* per canvas in dark */
  --chat-pattern-paint: var(--chat-paint);
}
/* the miniatures (Settings): the tile's own 2 : 3 */
.c-settings-swatch .c-settings-swatch__canvas[data-chat-pattern='dunes']::before { -webkit-mask-size: 170px 255px; mask-size: 170px 255px; }
.c-chat-canvas.c-settings-appearance__dot-face[data-chat-pattern='dunes']::before { -webkit-mask-size: 124px 186px; mask-size: 124px 186px; }
/* ★ #2702: Contours and Waves in DARK: the canvas's colours in the lines + a soft glow in two corners. The glow goes with
   the lines: at level 0 (None) its alpha is 0. Waves has the thicker line, so 1.84 = 2.3 / 1.25. */
[data-theme='dark'][data-chat-pattern='contours'],
[data-theme='dark'] [data-chat-pattern='contours'],
[data-theme='dark'][data-chat-pattern='rings'],
[data-theme='dark'] [data-chat-pattern='rings'] {
  --chat-pattern-k: 1.84;
  --chat-pattern-paint: var(--chat-paint);
  --chat-glow-on: min(1, calc(var(--chat-pattern-opacity) * 100));
  --chat-pattern-glow: radial-gradient(120% 60% at 100% 0, rgba(var(--chat-glow-a), calc(var(--chat-glow-on) * .24)), rgba(var(--chat-glow-a), 0) 70%), radial-gradient(120% 60% at 0 100%, rgba(var(--chat-glow-b), calc(var(--chat-glow-on) * .22)), rgba(var(--chat-glow-b), 0) 70%);
}
[data-theme='dark'][data-chat-pattern='rings'],
[data-theme='dark'] [data-chat-pattern='rings'] { --chat-pattern-k: 2.3; }
/* ★ #835 retired the [data-chat-pattern='doodles'] and ='flow' blocks with their styles;
   #866 retired the doodles URI variable that #835 had left emitted. One tile, one block. */
.c-chat-canvas::before {
  display: var(--chat-pattern-tile, block);
  background-color: var(--chat-pattern-ink);
  background-image: var(--chat-pattern-paint, none);
  opacity: calc(var(--chat-pattern-opacity) * var(--chat-pattern-k, 1));   /* the level × the style's own strength (level 0 = off stays off) */
  -webkit-mask-image: var(--chat-pattern-uri);
  mask-image: var(--chat-pattern-uri);
  -webkit-mask-size: var(--chat-pattern-size);
  mask-size: var(--chat-pattern-size);
  -webkit-mask-repeat: repeat;
  mask-repeat: repeat;
}
`;

writeFileSync(OUT, css);
console.log(`✓ ${OUT} written (${(css.length / 1024).toFixed(1)} KB)`);
console.log(`  contours ${CONTOURS.w}×${CONTOURS.h}   ${(contoursUri.length / 1024).toFixed(1)} KB   ★ "Waves" (S17 #1334)`);
console.log(`  dunes    480×720   ${(dunesUri.length / 1024).toFixed(1)} KB   ★ "Dunes" (#2702)`);
console.log(`  rings    ${RINGS.w}×${RINGS.h}   ${(ringsUri.length / 1024).toFixed(1)} KB   ★ "Contours" (S17 #1335)`);
