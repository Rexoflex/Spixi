/* artbatch3 — the deliberate-break runner of the welcome drag (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-artbatch3/breaks-welcome.mjs [<break id> …]
 * The manner of pins-artbatch2/breaks.mjs: ONE temp copy of the tree (tracked + untracked-not-ignored files; `node_modules` linked), a
 * CONTROL first (0 red), then per break ONE replacement in ONE source file (`find` must stand exactly once), the build, the pin module, and
 * the file is put back. PASS = the red rows are exactly `red` (plus, where a break must reach further, the ones named in `also`); `key` = a
 * clause that the red row must print as false. Prints `BREAKS: k/n red for exactly their reason`; exit 1 otherwise.
 * a… – f… = the rows of a-welcome-drag.mjs. n… = the breaks ① ⑤ ⑥ ⑦ ⑩ ⑪ ⑫ ⑬ ⑭ ⑯ of pins-artbuild2/a-welcome.mjs (the number is theirs) whose code
 * or reading changed; r… = the new reading itself (landPlace): a drag that moves no layer, and layers that do not agree on one place.
 * LIMITS: the set is the one written here. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LS = 'src/components/launch-shell.js', LF = 'src/styles/components/launch-form.css';
const D = 'pins-artbatch3/a-welcome-drag', W = 'pins-artbuild2/a-welcome';
const DRAG = '    dragScenes(p);\n', SPEED = "-p * (el.style.getPropertyValue('--f') || 1)", REDUCED = '    if (reduced) return;\n    const dx';
const WILL = '.wl-m, .c-launch__track { will-change: transform; }', LOST = "  car.addEventListener('lostpointercapture', dropDrag);\n", LEAVE = 'if (endDrag()) go(st.slide); scenes.setAttribute';
const BREAKS = [
  /* (a) what a drag writes */
  { id: 'a1-p-in-drag', pin: D, file: LS, find: DRAG, to: DRAG + "    scenes.style.setProperty('--p', String(p));\n", red: ['(a)'], key: 'pSteady' },
  { id: 'a2-other-var', pin: D, file: LS, find: DRAG, to: DRAG + "    car.style.setProperty('--q', String(p));\n", red: ['(a)'], key: 'noVar' },
  { id: 'a3-other-element', pin: D, file: LS, find: DRAG, to: DRAG + "    scenes.dataset.at = String(p);\n", red: ['(a)'], key: 'onlyLayers' },
  /* (b) the speeds */
  { id: 'b1-one-speed', pin: D, file: LS, find: SPEED, to: '-p', red: ['(b)'], key: 'same' },
  { id: 'b2-sheet-speed', pin: D, file: LF, find: 'calc(var(--p) * var(--f, 1) * var(--w) * -1)', to: 'calc(var(--p) * var(--w) * -1)', red: ['(b)'], key: 'same' },
  /* (c) the rest */
  { id: 'c1-not-cleared', pin: D, file: LS, find: "    for (const el of layers) el.style.transform = '';\n", to: '', red: ['(c)'], key: 'release' },
  { id: 'c2-lost-capture', pin: D, file: LS, find: LOST, to: '', red: ['(c)'], key: 'lostCapture' },
  { id: 'c3-leave', pin: D, file: LS, find: LEAVE, to: 'scenes.setAttribute', red: ['(c)'], key: 'left' },
  { id: 'c4-short', pin: D, file: LS, find: '{ if (moved) go(st.slide); return; }', to: 'return;', red: ['(c)'], key: 'shortRelease' },
  /* (d) reduced motion */
  { id: 'd1-reduced', pin: D, file: LS, find: REDUCED, to: '    const dx', red: ['(d)'], key: 'nothing' },
  /* (e) will-change */
  { id: 'e1-out', pin: D, file: LF, find: WILL, to: '', red: ['(e)'], key: 'moving' },
  { id: 'e2-too-wide', pin: D, file: LF, find: WILL, to: '.wl-m, .wl-who, .c-launch__track { will-change: transform; }', red: ['(e)'], key: 'nothingElse' },
  { id: 'e3-track-out', pin: D, file: LF, find: WILL, to: '.wl-m { will-change: transform; }', red: ['(e)'], key: 'moving' },
  /* (f) what a drag leaves behind */
  { id: 'f1-listener', pin: D, file: LS, find: "      v.setAttribute('data-drag', '');\n", to: "      v.setAttribute('data-drag', '');\n      v.addEventListener('transitionend', () => {});\n", red: ['(f)'], key: 'twoDrags' },
  { id: 'f2-frame', pin: D, file: LS, find: DRAG, to: DRAG + '    requestAnimationFrame(() => {});\n', red: ['(f)'], key: 'twoDrags' },
  { id: 'f3-timer', pin: D, file: LS, find: DRAG, to: DRAG + '    setTimeout(() => {}, 9000);\n', red: ['(f)'], key: 'moveNoTimer' },
  { id: 'f4-interval', pin: D, file: LS, find: DRAG, to: DRAG + '    if (!st.dragT) st.dragT = setInterval(() => {}, 9000);\n', red: ['(f)'], key: 'twoDrags' },
  /* the breaks of artbuild2 against the new reading */
  { id: 'n1-raw', pin: W, file: LS, find: 'Math.max(0, Math.min(defs.length - 1, raw))', to: 'raw', red: ['(4)'], key: 'ends' },
  { id: 'n5-go', pin: W, file: LS, find: '    moveScenes(st.slide);\n', to: '', red: ['(3)'], also: ['(4)', '(6)', '(7)'] },
  { id: 'n6-reduced', pin: W, file: LS, find: REDUCED, to: '    const dx', red: ['(6)'], key: 'fingerStill' },
  { id: 'n7-leave', pin: W, file: LS, find: 'if (st.leaveWelcome) st.leaveWelcome();', to: '', red: ['(7)'], key: 'dragEnded' },
  { id: 'n10-wide', pin: W, file: LS, find: 'Math.max(-side, Math.min(side, dx)) * (past', to: 'dx * (past', red: ['(4)'], key: 'wide' },
  { id: 'n11-buttons', pin: W, file: LS, find: '    if (e.buttons === 0) { dropDrag(e); return; }', to: '', red: ['(4)'], also: ['(6)'], key: 'lostRelease' },
  { id: 'n12-right-button', pin: W, file: LS, find: 'if (e.isPrimary === false || e.button) return;', to: 'if (e.isPrimary === false) return;', red: ['(4)'], key: 'rightButton' },
  { id: 'n13-lost-capture', pin: W, file: LS, find: LOST, to: '', red: ['(4)'], key: 'lostCapture' },
  { id: 'n14-new-press', pin: W, file: LS, find: '    if (endDrag()) go(st.slide);                 // a press whose release was lost\n    drag = {', to: '    drag = drag || {', red: ['(4)'], key: 'newPress' },
  { id: 'n16-reduced-first', pin: W, file: LS, find: "    if (e.buttons === 0) { dropDrag(e); return; }   // the release did not reach the page\n    if (reduced) return;\n", to: '    if (reduced) return;\n    if (e.buttons === 0) { dropDrag(e); return; }\n', red: ['(6)'], key: 'lostRelease' },
  /* the new reading itself */
  { id: 'r1-old-write', pin: W, file: LS, find: DRAG, to: '    moveScenes(p);\n', red: ['(4)'], key: 'follows' },
  { id: 'r2-one-speed', pin: W, file: LS, find: SPEED, to: '-p', red: ['(4)'], key: 'follows' },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'artbatch3-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const build = () => { for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.status) throw new Error(s + ' failed: ' + (r.stderr || r.stdout).slice(-300)); } };
const run = (pin) => { const r = node('scripts/run-pins.mjs', pin); const out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300)); return out.split('\n').filter((l) => /^\s*✗/.test(l)); };
const tagOf = (l) => (/\((?:\d|[a-f])\)/.exec(l) || ['?'])[0];
let good = 0;
build();
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + pin + ': ' + red[0].slice(0, 300)); process.exit(1); } }
console.log('control: green');
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8');
  let why = '';
  if (was.split(b.find).length !== 2) why = 'find stands ' + (was.split(b.find).length - 1) + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try {
      build();
      const red = run(b.pin), tags = red.map(tagOf);
      const row = red.find((l) => tagOf(l) === b.red[0]) || '';
      if (!b.red.every((t) => tags.includes(t))) why = 'not red: ' + b.red + ' (red: ' + tags + ')';
      else if (tags.some((t) => !b.red.includes(t) && !(b.also || []).includes(t))) why = 'more red than planned: ' + tags;
      else if (b.key && !new RegExp('"' + b.key + '":(?:false|\\{)').test(row)) why = 'the clause ' + b.key + ' is not the red one: ' + row.slice(-300);
    } catch (e) { why = e.message; }
    writeFileSync(p, was);   // the next break builds both, so a build in between is not needed
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
