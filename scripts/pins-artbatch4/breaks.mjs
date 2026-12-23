/* artbatch4 — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-artbatch4/breaks.mjs [<break id> …]
 * The method of pins-artbatch3/breaks-look.mjs: ONE temp copy of the tree, a CONTROL of all four modules first (0 red); per break ONE
 * replacement in ONE source file (`find` stands `n` times, default 1; all are replaced), bundle + shells, ONE pin module, the file put back.
 * PASS = the red rows are exactly the keys of `red`; for a-final the false clauses too, for the older modules a word that the red row prints.
 * The modules: a-final (new) and the three whose value rows moved with the sent colour (their floors did not move: v5 to v8 prove it).
 * LIMITS: the set is the one written here. The smoke rows that moved (the #1066 row, and the two rows that read the layout line, #774 and Session O ⑥) are not run by it. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FINAL = 'pins-artbatch4/a-final', TOK = 'pins-photo1b/g-tokens', APP = 'pins-s17/c-appearance', N1 = 'pins-s20g/c-n1';
const TK = 'src/styles/tokens.css', JS = 'src/components/settings-screens.js', CSS = 'src/styles/components/settings-screens.css';
const sent = (v) => '--surface-bubble-sent: ' + v + ';', grad = (v) => '--gradient-bubble-sent: ' + v + ';';
const LAY = 'for (const c of [c2, c4, c5]) if (c) right.append(c);', H = 'height: clamp(264px, calc(100vh - 368px), 640px);';
const COL = "  c1.append(label((strings.bubbleColour || 'Bubble colour'), colLab), colours,\n    label((strings.bubbleCorners || 'Bubble corners'), cornersId), cornersRow);";
const both = (o, ...k) => k.flatMap((x) => o.map((f) => x + f)), PD = ['Phone', 'Desk'];
const BREAKS = [
  /* the colours: one old value back */
  { id: 'v1-old-iris', file: TK, find: sent('#4A38AB'), to: sent('#4B30B7'), red: { F1: ['gradient'] } },
  { id: 'v2-old-mist-tile', file: TK, find: grad('#244B8D'), n: 2, to: grad('#1C4A95'), red: { F1: ['flat'] } },
  { id: 'v3-old-ocean', file: TK, find: grad('#2A7194'), to: grad('#18729A'), red: { F1: ['ocean'] } },
  { id: 'v4-aurora-to-light', file: TK, find: sent('#6639A2'), to: sent('#7844BB'), red: { F1: ['aurora'] } },
  /* the older modules: the value rows, and the floors that did not move */
  { id: 'v5-tokens-value', pin: TOK, file: TK, find: '--surface-card-sent: #2C213E;', to: '--surface-card-sent: #2D1F41;', says: ['dark:aurora'] },
  { id: 'v6-tokens-floor', pin: TOK, file: TK, find: sent('#2A7194'), to: sent('#2F7CA2'), says: ['dark:ocean', 'F2'] },
  { id: 'v7-auto', pin: APP, file: TK, find: sent('#9E3164'), to: sent('#A52564'), says: ['dusk'] },
  { id: 'v8-ask', pin: N1, file: TK, find: sent('#244B8D'), n: 2, to: sent('#1C3A6E'), says: ['"ask":false'] },
  /* the bubble controls in the preview card */
  { id: 'm1-back-in-old-card', file: JS, find: COL, to: COL.replace('c1.append(', "const c3 = card('');\n  c3.append("), then: [LAY, LAY.replace('c2,', 'c2, c3,')], red: { F2: both(PD, 'order', 'onlyThere', 'live'), F3: both(PD, 'cards') } },
  { id: 'm2-corners-elsewhere', file: JS, find: 'cornersId), cornersRow);', to: 'cornersId));', then: ['  const c2 = groundSec || card(\'\');', "  const c2 = groundSec || card('');\n  c2.append(cornersRow);"], red: { F2: both(PD, 'order', 'onlyThere', 'labels', 'live'), F3: both(PD, 'oneCard') } },
  { id: 'm3-above-preview', file: JS, find: "  c1.append(label((strings.bubbleColour || 'Bubble colour'), colLab), colours,", to: "  c1.prepend(label((strings.bubbleColour || 'Bubble colour'), colLab), colours,", red: { F2: both(PD, 'order') } },
  { id: 'm4-label-lost', file: JS, find: "colours.setAttribute('aria-labelledby', colLab);", to: "colours.setAttribute('aria-labelledby', 'gone');", red: { F2: both(PD, 'labels') } },
  { id: 'm5-dead-colour', file: JS, find: "    setSent(preview, colourCurrent !== 'auto' ? colourCurrent : '');", to: '', red: { F2: both(PD, 'live') } },
  /* one card for Canvas and Background */
  { id: 'c1-two-cards', file: JS, find: "  const c2 = groundSec || card('');", to: "  const c2 = card('');", then: [LAY, LAY.replace('[c2,', '[groundSec, c2,')], red: { F3: both(PD, 'oneCard', 'sevenAndTiles', 'cards') } },
  { id: 'c2-background-first', file: JS, find: "  c2.append(label((strings.patternStyle || 'Background')), styleGroup);", to: "  c2.prepend(label((strings.patternStyle || 'Background')), styleGroup);", red: { F3: both(PD, 'oneCard') } },
  { id: 'c3-theme-first', file: JS, find: LAY, to: LAY.replace('c2, c4', 'c4, c2'), red: { F3: both(PD, 'cards') } },
  /* the pinned column */
  { id: 'h1-old-height', file: CSS, find: H, to: 'height: clamp(420px, 64vh, 640px);', red: { F4: ['rule', 'fits', 'fourMessages'] } },
  { id: 'h2-too-high', file: CSS, find: H, to: H.replace('368', '340'), red: { F4: ['fits'] } },
  { id: 'h3-floor-too-high', file: CSS, find: H, to: H.replace('264', '300'), red: { F4: ['fits'] } },
  { id: 'h4-floor-too-low', file: CSS, find: H, to: H.replace('264', '200'), red: { F4: ['fourMessages'] } },
  { id: 'h5-always-pinned', file: CSS, find: '@media (max-height: 631px) { .c-settings-appearance__body[data-cols] .c-settings-appearance__col--a { position: static; } }\n', to: '', red: { F4: ['fits', 'scrollsBelow'] } },
  { id: 'h6-pinned-too-low', file: CSS, find: '(max-height: 631px)', to: '(max-height: 500px)', red: { F4: ['fits'] } },
  { id: 'h7-cut-at-the-foot', file: CSS, find: '  justify-content: flex-end;            /* bigger text', to: '  /* bigger text', red: { F4: ['foot'] } },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'artbatch4-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const build = () => { for (const x of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + x + '.mjs'); if (r.status) throw new Error(x + ' failed: ' + (r.stderr || r.stdout).slice(-300)); } };
const run = (...pins) => { const r = node('scripts/run-pins.mjs', ...pins), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300)); return out.split('\n').filter((x) => /^\s*✗/.test(x)); };
/* the red rows of a-final: tag → the clauses printed as false */
const clauses = (lines) => { const red = {}; for (const l of lines) { const t = (/\((F\d)\)/.exec(l) || ['', '?'])[1], o = /— (\{[^{}]*\})/.exec(l); red[t] = o ? Object.entries(JSON.parse(o[1])).filter(([, v]) => v !== true).map(([k]) => k) : ['?']; } return red; };
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
build();
{ const red = run(FINAL, TOK, APP, N1); if (red.length) { console.log('CONTROL RED: ' + red.join('\n').slice(0, 1500)); process.exit(1); } console.log('control: green'); }
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'); let why = '';
  const n = was.split(b.find).length - 1;
  if (n !== (b.n || 1) || (b.then && was.split(b.then[0]).length !== 2)) why = 'find stands ' + n + ' times';
  else {
    let text = was.split(b.find).join(b.to); if (b.then) text = text.replace(b.then[0], () => b.then[1]);
    writeFileSync(p, text);
    try { build(); const lines = run(b.pin || FINAL);
      if (text === was) why = 'nothing changed';
      else if (b.says) { if (!lines.length) why = 'green'; else for (const w of b.says) if (!lines.some((l) => l.includes(w))) why = 'no red row says ' + w; if (process.env.SHOW) console.log(lines.map((l) => l.slice(0, 700)).join('\n')); }
      else { const red = clauses(lines);
        if (!same(Object.keys(red), Object.keys(b.red))) why = 'red rows: ' + JSON.stringify(red);
        else for (const t of Object.keys(b.red)) if (!same(red[t], b.red[t])) why = t + ' is red for ' + red[t] + ' (planned: ' + b.red[t] + ')'; }
    } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
