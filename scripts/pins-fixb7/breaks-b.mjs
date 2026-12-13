/* The Chats filter chip edge fade (pins-fixb7/b-chips) — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-fixb7/breaks-b.mjs [<break id> ...]  [--dry]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core`
 * linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE source file (`find` must
 * stand exactly once), the rebuild the pin needs (the pin reads the BUILT home shell, index.html), the run, and everything is put back.
 *   rebuild 'bundle' - the edit is in src/components: `build-demo-bundle`, then `build-shells home`;
 *   rebuild 'home'   - the edit is in a stylesheet or the shell: `build-shells home`.
 *   After each break the source AND everything a build writes (the html folder, src/demo/spixi.iife.js, legal-docs.js) are put back
 *   from a stash taken before the first break.
 * A red row is read as its id (`★ fixb7 <id> ...`) and the key list after `failing: `. PASS = the red rows AND their failing keys
 * are exactly `red`. Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * `--dry` checks only that every `find` stands exactly once.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. The red sets were TRACED by reading the
 *   pin and the source, then OBSERVED; a break that turns several keys red says so in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const JS = 'src/components/chats-header.js', CSS = 'src/styles/components/chats-header.css';
const HTML = 'Spixi/Resources/Raw/html', STASHED_FILES = ['src/demo/spixi.iife.js', 'src/components/legal-docs.js'];
const PINS = ['pins-fixb7/b-chips'];

const BREAKS = [
  { id: 'j1', file: JS, rebuild: 'bundle', why: 'the right fade is always on when the row overflows (also at the far end)',
    find: 'r: max - hiddenLeft > padR + 1 }', replace: 'r: true }',
    red: { f4: ['end', 'nearEnd'], f5: ['start'], f8: ['bandEdge', 'bandNone', 'endInPad'] } },
  { id: 'j2', file: JS, rebuild: 'bundle', why: 'the left fade is on at the start of the row (a negative threshold)',
    find: 'l: hiddenLeft > padL + 1,', replace: 'l: hiddenLeft > -1,',
    red: { f2: ['nearStart', 'start'], f4: ['backToStart'], f5: ['end'], f6: ['observer', 'resize', 'scroll'], f7: ['fadeOn'], f8: ['bandEdge', 'bandNone', 'startInPad'] } },
  { id: 'j3', file: JS, rebuild: 'bundle', why: 'no slack for a sub-pixel rest position (the left fade at 1 px)',
    find: 'l: hiddenLeft > padL + 1,', replace: 'l: hiddenLeft > padL,',
    red: { f2: ['nearStart'] } },
  { id: 'j16', file: JS, rebuild: 'bundle', why: 'the row padding is ignored (a fully visible chip in the 16 px band is dimmed)',
    find: 'parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0', replace: '0, 0',
    red: { f8: ['bandEdge', 'bandNone', 'endInPad', 'startInPad'] } },
  { id: 'j4', file: JS, rebuild: 'bundle', why: 'the page direction is ignored (a right-to-left row read as left-to-right)',
    find: 'rtl ? max + scrollLeft : scrollLeft', replace: 'scrollLeft',
    red: { f5: ['middle', 'start'] } },
  { id: 'j5', file: JS, rebuild: 'bundle', why: 'the row does not follow its scroll',
    find: "  chipsRow.addEventListener('scroll', fade, { passive: true });\n", replace: '',
    red: { f6: ['scroll'] } },
  { id: 'j6', file: JS, rebuild: 'bundle', why: 'the row does not follow the window size',
    find: "  window.addEventListener('resize', fade);\n", replace: '',
    red: { f6: ['resize'] } },
  { id: 'j7', file: JS, rebuild: 'bundle', why: 'the observer does not watch the chips (a locale label or a count that changes a chip is not seen)',
    find: '    for (const c of chips) ro.observe(c);\n', replace: '',
    red: { f6: ['observesEveryChip'] } },
  { id: 'j8', file: JS, rebuild: 'bundle', why: 'the observer does not watch the row',
    find: '    ro.observe(chipsRow);\n', replace: '',
    red: { f6: ['observer', 'observesRow'] } },
  { id: 'j9', file: JS, rebuild: 'bundle', why: 'the observer callback does nothing',
    find: 'new ResizeObserver(fade)', replace: 'new ResizeObserver(() => {})',
    red: { f6: ['observer'] } },
  { id: 'j10', file: JS, rebuild: 'bundle', why: 'the counts path does not re-read the row (the Requests chip appears and the fade stays off)',
    find: '  if (row) syncChipFade(row);', replace: '',
    red: { f7: ['fadeOn'] } },
  { id: 'j11', file: JS, rebuild: 'bundle', why: 'a "More" button is appended to the row (a new box and a new control)',
    find: 'chipsRow.append(...chips);', replace: "chipsRow.append(...chips, document.createElement('button'));",
    red: { n1: ['onlyChips'] } },
  { id: 'j12', file: JS, rebuild: 'bundle', why: 'the row reads a new string key',
    find: "strings.filterChats || 'Filter chats'", replace: "strings.filterChats || strings.moreChips || 'Filter chats'",
    red: { n2: ['keys'] } },
  { id: 'j13', file: JS, rebuild: 'bundle', why: 'a chip leaves the tab order',
    find: '      chip.dataset.filter = f.id;\n', replace: '      chip.dataset.filter = f.id;\n      chip.tabIndex = -1;\n',
    red: { r1: ['noTabindexMinus'] } },
  { id: 'j14', file: JS, rebuild: 'bundle', why: 'a chip that takes keyboard focus is not scrolled in (a half-visible chip stays under the fade)',
    find: "    if (kbd) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });\n", replace: '',
    red: { r3: ['nearestBothAxes', 'oneCallPerChip'] } },
  { id: 'j15', file: JS, rebuild: 'bundle', why: 'every focus scrolls the chip in, a tap included (the chip moves under the finger)',
    find: "    if (kbd) e.target.scrollIntoView(", replace: "    if (true) e.target.scrollIntoView(",
    red: { r3: ['noCallOldEngine', 'notOnPointerFocus'] } },
  { id: 's1', file: CSS, rebuild: 'home', why: 'the row no longer scrolls sideways',
    find: 'overflow-x: auto;', replace: 'overflow-x: hidden;',
    red: { r1: ['scrolls'] } },
  { id: 's2', file: CSS, rebuild: 'home', why: 'the row keeps no room for the fade when a focused chip is scrolled into view',
    find: '.c-chats-header__filters { scroll-padding-inline: var(--spacing-24); }\n', replace: '',
    red: { r2: ['equalsFade', 'padding'] } },
  { id: 's3', file: CSS, rebuild: 'home', why: 'the fade rule adds padding (the row grows)',
    find: '  --chips-fade-r: 0px;\n', replace: '  --chips-fade-r: 0px;\n  padding-bottom: 4px;\n',
    red: { n1: ['maskOnly', 'sameBox'] } },
  { id: 's4', file: CSS, rebuild: 'home', why: 'the prefixed mask line is gone (a WebView that needs -webkit- shows no fade)',
    find: '  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--chips-fade-l), #000 calc(100% - var(--chips-fade-r)), transparent);   /* sanctioned: mask stops */\n', replace: '',
    red: { p1: ['webkitMask'] } },
  { id: 's5', file: CSS, rebuild: 'home', why: 'the right fade has no width',
    find: '.c-chats-header__filters.is-fade-r { --chips-fade-r: var(--spacing-24); }', replace: '.c-chats-header__filters.is-fade-r { --chips-fade-r: 0px; }',
    red: { p1: ['rightWidth'], r2: ['equalsFade'] } },
  { id: 's6', file: CSS, rebuild: 'home', why: 'the fade is painted over the chips by an overlay element of the row',
    find: '.c-chats-header__filters.is-fade-l { --chips-fade-l: var(--spacing-24); }', replace: '.c-chats-header__filters.is-fade-l { --chips-fade-l: var(--spacing-24); }\n.c-chats-header__filters::after { content: ""; }',
    red: { n1: ['noPseudo'] } },
];

const DRY = process.argv.includes('--dry');
const wanted = process.argv.slice(2).filter((x) => x !== '--dry');
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-b: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-b: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + ids.join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

if (DRY) {
  let bad = 0;
  for (const b of selected) {
    const n = readFileSync(join(tree, b.file), 'utf8').split(b.find).length - 1;
    if (n !== 1) { bad += 1; console.log('DRY ' + b.id + ': `find` stands ' + n + ' times in ' + b.file); }
  }
  console.log('DRY: ' + (selected.length - bad) + '/' + selected.length + ' finds stand exactly once');
  process.exit(bad ? 1 : 0);
}

const top = mkdtempSync(join(tmpdir(), 'fixb7-b-break-'));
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
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

/* the stash of everything a build writes: the html folder of the built shells, the bundle, the legal-docs source */
const stash = join(top, 'stash');
mkdirSync(stash);
cpSync(join(copy, HTML), join(stash, 'html'), { recursive: true });
for (const f of STASHED_FILES) { mkdirSync(dirname(join(stash, f)), { recursive: true }); copyFileSync(join(copy, f), join(stash, f)); }
function unstash() {
  rmSync(join(copy, HTML), { recursive: true, force: true });
  cpSync(join(stash, 'html'), join(copy, HTML), { recursive: true });
  for (const f of STASHED_FILES) copyFileSync(join(stash, f), join(copy, f));
}
function step(args) {
  const r = run(args);
  if (r.status !== 0) throw new Error(args.join(' ') + ' failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
}
function rebuild(what) {
  if (what === 'bundle') step(['scripts/build-demo-bundle.mjs']);
  step(['scripts/build-shells.mjs', 'home']);
}

/* -> { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins() {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...PINS]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ fixb7 (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}

let controlOk = true;
{
  let note;
  try { const c = runPins(); note = PINS[0] + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (Object.keys(c.red).length ? ' ' + JSON.stringify(c.red) : ''); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
  catch (e) { controlOk = false; note = 'ERROR ' + e.message; }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + note);
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    rebuild(b.rebuild);
    const got = sortRed(runPins().red), plan = sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    unstash();
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
