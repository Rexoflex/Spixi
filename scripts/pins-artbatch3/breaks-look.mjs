/* artbatch3 — the deliberate-break runner of b-look.mjs. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-artbatch3/breaks-look.mjs [<break id> …]
 * ONE temp copy of the tree (tracked + untracked-not-ignored files; `node_modules` linked). A CONTROL runs first (0 red). Then, per
 * break: ONE replacement in ONE source file (`find` must stand exactly once), build-shells, the pin module, and the file is put back
 * (the next build writes every page again). PASS = the red rows are exactly the keys of `red`, and the clauses that each row prints as
 * false are exactly the ones named there. Prints `BREAKS: k/n red for exactly their reason`; exit 1 otherwise.
 * LIMITS: the set is the one written here. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN = 'pins-artbatch3/b-look', BT = 'src/styles/components/button.css', GC = 'src/styles/components/glass-card.css', TK = 'src/styles/tokens.css';
const REST = '.c-button[data-type="tonal"] { background: var(--_tb); color: var(--_tb-ink); }';
const HOV = '  .c-button[data-type="tonal"]:hover { background: var(--_tb-hover); }';
const ACT = '.c-button[data-type="tonal"]:active { background: var(--_tb-pressed); }';
const CARD = '  .c-glass-card[data-variant="update"] ';
const ADDRESS = '%3Crect%20x%3D%22-4000%22%20y%3D%22-999%22%20width%3D%224420%22%20height%3D%22940%22%20fill%3D%22%232a1a80%22%2F%3E';
const BREAKS = [
  /* the button */
  { id: 't1-raised', file: BT, find: REST, to: REST + '\n.c-button[data-type="tonal"]:not(:disabled) { box-shadow: 0 4px 10px -5px #3050bd; }', red: { L1: ['shadowRest', 'shadowHover', 'shadowPressed', 'pages'] } },
  { id: 't2-gradient', file: BT, find: REST, to: REST + '\n.c-button[data-type="tonal"]:not(:disabled) { background-image: linear-gradient(to bottom, #fff, transparent); }', red: { L1: ['imageRest', 'pages'] } },   // the fills of hover and pressed come later and take it off
  { id: 't3-dark-only', file: BT, find: REST, to: REST + '\n[data-theme="dark"] .c-button[data-type="tonal"] { box-shadow: inset 0 1px 0 #fff; }', red: { L1: ['shadowRest', 'shadowHover', 'shadowPressed', 'pages'] } },
  { id: 't4-hover-shadow', file: BT, find: HOV, to: HOV.replace(' }', ' box-shadow: 0 2px 6px #3050bd; }'), red: { L1: ['shadowHover', 'shadowPressed', 'pages'] } },
  { id: 't5-pressed-inset', file: BT, find: ACT, to: ACT.replace(' }', ' box-shadow: inset 0 2px 3px #3050bd; }'), red: { L1: ['shadowPressed', 'pages'] } },
  { id: 't6-pressed-image', file: BT, find: ACT, to: '.c-button[data-type="tonal"]:active { background: linear-gradient(var(--_tb-pressed), var(--_tb)); }', red: { L1: ['imagePressed', 'pages'], L2: ['lightPressSeen', 'darkPressSeen'] } },
  { id: 't7-before', file: BT, find: REST, to: REST + '\n.c-button[data-type="tonal"]::before { content: ""; box-shadow: inset 0 1px 0 #fff; }', red: { L1: ['shadowRest', 'shadowHover', 'shadowPressed', 'pages'] } },
  { id: 't8-one-page', file: 'src/shells/scan.html', find: '</style>', first: true, to: '.c-button[data-type="tonal"] { box-shadow: 0 1px 2px #000; }\n</style>', red: { L1: ['pages'] } },
  { id: 't9-topbar', file: 'src/styles/components/topbar.css', find: '  flex: 0 1 auto;                         /* yields only after the 62% row cap bites */', to: '  flex: 0 1 auto; box-shadow: 0 1px 2px #000;', red: { L1: ['shadowRest', 'shadowHover', 'shadowPressed'] } },
  { id: 't10-no-press', file: BT, find: ACT, to: '.c-button[data-type="tonal"]:active { background: var(--_tb-hover); }', red: { L2: ['lightPressSeen', 'darkPressSeen'] } },
  { id: 't11-no-hover', file: BT, find: HOV, to: '', red: { L2: ['lightHoverSeen', 'darkHoverSeen'] } },
  { id: 't12-dark-press', file: TK, find: '--surface-button-tonal-pressed: var(--primary-900);', to: '--surface-button-tonal-pressed: var(--primary-800);', red: { L2: ['darkPressSeen'] } },
  /* the update card, under 360 px */
  { id: 'n1-title-wide', file: GC, find: CARD + '.c-glass-card__title { padding-right: 32px; }   /* clear of the X */', to: '', red: { L3: ['titleClearsX'] } },
  { id: 'n2-title-on-x', file: GC, find: CARD + '.c-glass-card__title { padding-right: 32px; }   /* clear of the X */', to: CARD + '.c-glass-card__title { padding-right: 12px; }', red: { L3: ['titleClearsX'] } },
  { id: 'n3-text-84', file: GC, find: CARD + '.c-glass-card__text { padding-right: 0; }', to: '', red: { L3: ['textFull'] } },
  { id: 'n4-link-on-peek', file: GC, find: CARD + '.c-glass-card__link { max-width: calc(100% - 56px); }   /* clear of the peek */', to: CARD + '.c-glass-card__link { max-width: 100%; }', red: { L3: ['linkClearsPeek'] } },
  { id: 'n5-no-room', file: GC, find: '    padding-bottom: var(--spacing-20);', to: '    padding-bottom: 0;', red: { L3: ['textAbovePeek'] } },
  { id: 'n6-no-strip', file: GC, find: 'background: var(--upd-art) right bottom / 100% 52px no-repeat,', to: 'background: var(--upd-art) right bottom / 100% 100% no-repeat,', red: { L3: ['strip'] } },
  { id: 'n7-until-340', file: GC, find: '@media (max-width: 359px) {', to: '@media (max-width: 340px) {', red: { L3: ['titleClearsX', 'textFull', 'textAbovePeek', 'strip'] } },
  /* from 360 px */
  { id: 'w1-from-400', file: GC, find: '@media (max-width: 359px) {', to: '@media (max-width: 399px) {', red: { L4: ['title84', 'text84', 'link', 'full', 'bottom'] } },
  { id: 'w2-title', file: GC, find: '.c-glass-card[data-variant="update"] .c-glass-card__title, .c-glass-card[data-variant="update"] .c-glass-card__text { padding-right: 84px; }', to: '.c-glass-card[data-variant="update"] .c-glass-card__text { padding-right: 84px; }', red: { L4: ['title84'] } },
  { id: 'w3-text', file: GC, find: '.c-glass-card[data-variant="update"] .c-glass-card__title, .c-glass-card[data-variant="update"] .c-glass-card__text { padding-right: 84px; }', to: '.c-glass-card[data-variant="update"] .c-glass-card__title { padding-right: 84px; }', red: { L4: ['text84'] } },
  { id: 'w4-picture', file: GC, find: 'background: #2a1a80 var(--upd-art) right bottom / 100% 100% no-repeat; }', to: 'background: #2a1a80 var(--upd-art) right bottom / 100% 52px no-repeat; }', red: { L4: ['full'] } },
  { id: 'w5-link', file: GC, find: '.c-glass-card[data-variant="update"] .c-glass-card__link { max-width: calc(100% - 76px); }', to: '', red: { L4: ['link'] } },
  /* the picture */
  { id: 'p1-address', file: GC, find: ADDRESS, to: ADDRESS + '%3Cimage%20href%3D%22https%3A%2F%2Fexample.org%2Fa.png%22%2F%3E', red: { L5: ['noAddress'] } },
  { id: 'p2-twice', file: GC, find: '--upd-art: url(', copy: true, red: { L3: ['strip'], L5: ['once', 'onlyThis'] } },
  { id: 'p3-old-figure', file: GC, find: '.c-glass-card[data-variant="update"] .c-glass-card__body[class]::after, .c-glass-card[data-variant="update"] .c-glass-card__body[class]::before,\n', to: '', red: { L5: ['onlyThis'] } },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'artbatch3-look-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const build = () => { const r = node('scripts/build-shells.mjs'); if (r.status) throw new Error('build-shells failed: ' + (r.stderr || r.stdout).slice(-300)); };
/* the red rows: tag → the clauses printed as false */
const run = () => { const r = node('scripts/run-pins.mjs', PIN), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  const red = {}; for (const l of out.split('\n').filter((x) => /^\s*✗/.test(x))) { const t = (/\((L\d)\)/.exec(l) || ['', '?'])[1], o = /— (\{[^{}]*\})/.exec(l); red[t] = o ? Object.entries(JSON.parse(o[1])).filter(([, v]) => v !== true).map(([k]) => k) : ['?']; } return red; };
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
build();
{ const red = run(); if (Object.keys(red).length) { console.log('CONTROL RED: ' + JSON.stringify(red)); process.exit(1); } console.log('control: green'); }
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'); let why = '';
  const n = was.split(b.find).length - 1;
  if (b.first ? n < 1 : n !== 1) why = 'find stands ' + n + ' times';
  else {
    /* copy: the picture is written a second time, in the rule of the narrow screen */
    const text = b.copy ? was.replace('background: var(--upd-art) right bottom / 100% 52px', () => 'background: ' + /--upd-art: (url\("[^"]*"\))/.exec(was)[1] + ' right bottom / 100% 52px') : was.replace(b.find, () => b.to);
    writeFileSync(p, text);
    try { build(); const red = run();
      if (text === was) why = 'nothing changed';
      else if (!same(Object.keys(red), Object.keys(b.red))) why = 'red rows: ' + JSON.stringify(red);
      else for (const t of Object.keys(b.red)) if (!same(red[t], b.red[t])) why = t + ' is red for ' + red[t] + ' (planned: ' + b.red[t] + ')';
    } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
