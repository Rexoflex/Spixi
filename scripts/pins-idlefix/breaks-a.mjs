/* idlefix item 1 — the deliberate-break runner of pin a-spin (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-idlefix/breaks-a.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` linked
 * beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE file (`find` must
 * stand exactly once), the run of `node scripts/run-pins.mjs --root <copy> pins-idlefix/a-spin`, and the file is put back.
 * A red row is read as its id (`★ idlefix <id> …`) and the key list after `failing: `. PASS = the red rows AND their failing
 * keys are exactly `red`.
 * The breaks edit the BUILT Spixi/Resources/Raw/html/chat.html (the pin reads the built file; no generator runs) — but for
 * `build: true`: the edit is in src/, `node scripts/build-shells.mjs` runs in the copy before the pin, and the source and the
 * built shell are put back after it (the proof that the pin follows the source through the build).
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * Merge train 5 (ruling 2387): a9 (an in-place restart, seen by the attribute watch of sa) and d4 (a -webkit-animation with
 *   !important in the spinner rule, refused by sd).
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several
 * keys or rows red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILT = 'Spixi/Resources/Raw/html/chat.html', SRC = 'src/shells/chat.html';
const PIN = ['pins-idlefix/a-spin'];
const RULE8 = 'animation: chat-boot-spin 0.8s linear 8;';
const REDUCED = '@media (prefers-reduced-motion: reduce) { .chat-boot__spinner { animation: none; } }';
const CALL = '      restartBootSpinner(address);          //';
const BOTH = (keys) => ['mobile.', 'desktop.'].flatMap((f) => keys.map((k) => f + k));
const SPIN_RED = ['spin8', ...BOTH(['noInfinite', 'infinite(.chat-boot__spinner)'])];
const SPIN_RULE = '  .chat-boot__spinner {\n    width: 28px; height: 28px; border-radius: 50%;\n    border: 3px solid var(--border-subtle, rgba(128,128,128,0.22));\n    border-top-color: var(--icon-accent, #1892ce);\n    animation: chat-boot-spin 0.8s linear 8;\n  }\n  @keyframes chat-boot-spin { to { transform: rotate(360deg); } }\n';
const SIGNAL = '\n    armFirstPaintFallback();\n';
const RESTARTED = BOTH(['noLogMutation', 'sameSpinner']);

const BREAKS = [
  /* ── sa: the blank page runs no endless animation; the spinner runs 8 turns ── */
  { id: 'a1', file: BUILT, why: 'the spinner runs `infinite` again (the blank page draws frames for ever)',
    find: RULE8, replace: 'animation: chat-boot-spin 0.8s linear infinite;',
    red: { sa: SPIN_RED } },
  { id: 'a2', file: SRC, build: true, built: BUILT, why: 'the SOURCE runs the spinner `infinite`, then the shells are rebuilt',
    find: RULE8, replace: 'animation: chat-boot-spin 0.8s linear infinite;',
    red: { sa: SPIN_RED } },
  { id: 'a3', file: BUILT, why: 'an endless rule inside an @media block matches the blank page (the sweep walks @media)',
    find: REDUCED, replace: REDUCED + '\n  @media (min-width: 1px) { .chat-boot { animation: chat-boot-spin 1s linear infinite; } }',
    red: { sa: BOTH(['noInfinite', 'infinite(.chat-boot)']) } },
  { id: 'a4', file: BUILT, why: 'an endless rule on a :hover pseudo-element of the spinner box (the sweep strips :hover and ::after before matching)',
    find: REDUCED, replace: REDUCED + '\n  .chat-boot:hover::after { animation: chat-boot-spin 1s linear infinite; }',
    red: { sa: BOTH(['noInfinite', 'infinite(.chat-boot:hover::after)']) } },
  { id: 'a5', file: BUILT, why: 'the spinner runs 9 turns (not exactly 8)',
    find: RULE8, replace: 'animation: chat-boot-spin 0.8s linear 9;',
    red: { sa: ['spin8'] } },
  /* review round 1: a restart in the blank page, a second call site, another animation rule on the spinner node */
  { id: 'a6', file: BUILT, why: 'a timer restarts the spinner in the blank page (setInterval of 6 s in signalReady)',
    find: SIGNAL, replace: "\n    armFirstPaintFallback(); setInterval(() => restartBootSpinner('x'), 6000);\n",
    red: { sa: [...RESTARTED, 'callSites'] } },
  { id: 'a6b', file: BUILT, why: 'a 1 s timer in signalReady clones the spinner node itself (no helper call: only the restart watch sees it)',
    find: SIGNAL, replace: "\n    armFirstPaintFallback(); setInterval(() => { const n = box.querySelector('.chat-boot__spinner'); if (n) n.replaceWith(n.cloneNode(false)); }, 1000);\n",
    red: { sa: RESTARTED } },
  { id: 'a7', file: BUILT, why: 'a second call site of the helper (onChatScreenLoaded)',
    find: 'onChatScreenLoaded() {', replace: 'onChatScreenLoaded() { restartBootSpinner(identity.address);',
    red: { sa: ['callSites'] } },
  { id: 'a8', file: BUILT, why: 'a more specific rule gives the spinner node another iteration count',
    find: REDUCED, replace: REDUCED + '\n  #messages .chat-boot__spinner { animation-iteration-count: 1000000; }',
    red: { sa: BOTH(['noOtherAnim', 'otherAnim(#messages .chat-boot__spinner)']) } },
  /* ── sb: the restart at attach ── */
  { id: 'b1', file: BUILT, why: 'onChatScreenReady no longer restarts the spinner (the call is gone; sa `callSites` counts the missing call)',
    find: CALL, replace: '      //',
    red: { sa: ['callSites'], sb: ['oldGone', 'syncReplaced'] } },
  { id: 'b2', file: BUILT, why: 'the restart waits for a timer (not synchronous; sa `callSites` reads the call as no longer the plain statement)',
    find: CALL, replace: '      setTimeout(() => restartBootSpinner(address), 0);          //',
    red: { sa: ['callSites'], sb: ['oldGone', 'syncReplaced'] } },
  { id: 'b3', file: BUILT, why: 'the restart ignores an empty address (a page with no peer restarts its spinner)',
    find: 'const s = address && !firstRenderDone ?', replace: 'const s = !firstRenderDone ?',
    red: { sb: ['empty.same', 'null.same'] } },
  /* ── sc: the first render removes the boot node ── */
  { id: 'c1', file: BUILT, why: 'the render keeps the boot node beside the rows (the swap no longer removes it); sb `done.noBoot` reads the same fault',
    find: 'box.replaceChildren(frag);', replace: "box.replaceChildren(...box.querySelectorAll('.chat-boot'), frag);",
    red: { sb: ['done.noBoot'], sc: ['csOrder.gone', 'fallback.gone', 'twice.gone'] } },
  /* ── sd: reduced motion ── */
  { id: 'd1', file: BUILT, why: 'the reduced-motion rule of the spinner is gone (its selector and its order cannot be read either)',
    find: REDUCED, replace: '',
    red: { sd: ['reducedAfter', 'reducedRule', 'sameSelector'] } },
  { id: 'd2', file: BUILT, why: 'the reduced-motion line stands ABOVE the spinner rule (present, but the cascade runs the animation)',
    find: SPIN_RULE + '  ' + REDUCED + '\n', replace: '  ' + REDUCED + '\n' + SPIN_RULE,
    red: { sd: ['reducedAfter'] } },
  { id: 'd3', file: BUILT, why: 'the spinner animation is !important (the reduced-motion rule cannot win)',
    find: RULE8, replace: 'animation: chat-boot-spin 0.8s linear 8 !important;',
    red: { sd: ['notImportant'] } },
  /* merge train 5 (ruling 2387): the two recorded gaps of review round 2, one break each */
  { id: 'a9', file: BUILT, why: 'a 1 s timer in signalReady toggles a class on the spinner with a reflow (the attribute mutation of an in-place restart: the same node, no child-list change; only the attribute watch sees it)',
    find: SIGNAL, replace: "\n    armFirstPaintFallback(); setInterval(() => { const n = box.querySelector('.chat-boot__spinner'); if (n) { n.classList.add('chat-boot__restart'); void n.offsetWidth; n.classList.remove('chat-boot__restart'); } }, 1000);\n",
    red: { sa: BOTH(['noLogMutation']) } },
  { id: 'd4', file: BUILT, why: 'the spinner rule adds a -webkit-animation with !important (an alias that beats the reduced-motion rule)',
    find: RULE8, replace: RULE8 + ' -webkit-animation: chat-boot-spin 0.8s linear 8 !important;',
    red: { sd: ['notImportant'] } },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'idlefix-break-a-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  if (existsSync(join(tree, '..', 'Ixian-Core'))) symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins() {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...PIN]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ idlefix (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
try {
  const c = runPins();
  if (Object.keys(c.red).length || !c.rows) controlOk = false;
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + PIN.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (controlOk ? '' : ' ' + JSON.stringify(c.red)));
} catch (e) { controlOk = false; console.log('CONTROL FAILED: ERROR ' + e.message); }

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  const builtBefore = b.build ? readFileSync(join(copy, b.built)) : null;
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (b.build) {
      const g = run(['scripts/build-shells.mjs']);
      if (g.status !== 0) throw new Error('build-shells failed (exit ' + g.status + '): ' + (String(g.stderr) + String(g.stdout)).slice(-400));
      if (readFileSync(join(copy, b.built)).equals(builtBefore)) throw new Error('the rebuilt ' + b.built + ' did not change');
    }
    const got = sortRed(runPins().red), plan = sortRed(b.red);
    pass = same(got, plan) && Object.keys(plan).length > 0;
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); if (builtBefore) writeFileSync(join(copy, b.built), builtBefore); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
