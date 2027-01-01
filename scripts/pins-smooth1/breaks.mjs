/* The deliberate breaks of pins-smooth1: each one changes one place in a copy of the tree, builds, and its pin must be red in the named row for the
 * named clause, and in no other row. By hand: node scripts/pins-smooth1/breaks.mjs [id …]
 * The pictures of the motion have their own proof: frames.mjs --html <the html folder of the base> misses every part. */
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, symlinkSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
const tree = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const A = 'pins-smooth1/a-motion', N = 'pins-smooth1/b-names', U = 'src/components/unfold.js', C = 'src/styles/components/';
const b = (id, pin, file, find, to, row, key, also = []) => ({ id, pin, file, find, to, row, key, also });
const BREAKS = [
  b('from-the-full-height', A, U, "height: '0px', opacity: 0, marginTop: '-'", "height: '9px', opacity: 0, marginTop: '-'", '(1)', 'opens'),
  b('styles-stay', A, U, "    unfolding.delete(part);\n    settle();", '    unfolding.delete(part);', '(1)', 'auto'),
  b('closing-takes-taps', A, U, 'part.inert = !open;', 'part.inert = false;', '(1)', 'closing'),
  b('from-zero-again', A, U, 'const now = run ? unfoldFrame(part) : null;', 'const now = null;', '(1)', 'middle'),
  b('old-end-counts', A, U, 'if (unfolding.get(part) !== a) return;', '', '(1)', 'middle'),
  b('cut-text-to-nothing', A, U, '  if (!shut) return none;', '  return none;', '(1)', 'cut', ['(4)']),
  b('two-times-for-a-swap', A, U, 'open || swap ?', 'open ?', '(1)', 'swap', ['(4)']),
  b('reduced-motion-moves', A, U, "\n  && !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)", '', '(2)', 'reduced'),
  b('needs-animate', A, U, "typeof part.animate === 'function'\n  && !", '!', '(2)', 'old'),
  b('scroller-stands', A, U, 'if (box && off) box.scrollTop += off;', '', '(3)', 'up'),
  b('one-frame-only', A, U, 'if (unfolding.size) requestAnimationFrame(hold);', '', '(3)', 'frame'),
  b('steps-not-held', A, 'src/components/settings-app.js', 'keepInPlace(head, () => {', '((x, f) => f())(head, () => {', '(3)', 'steps'),
  b('steps-jump', A, 'src/components/settings-app.js', 'unfold(it.region, open, { swap, done:', "it.region.hidden = !open; ((x) => x.done())({ done:", '(4)', 'step', ['(3)']),
  b('steps-not-together', A, 'src/components/settings-app.js', 'setOpen(o, false, opening);', 'setOpen(o, false);', '(4)', 'swap'),
  b('payments-jump', A, 'src/components/chat-info.js', 'unfold(list, open);', 'list.hidden = !open;', '(4)', 'payments'),
  b('read-more-jumps', A, 'src/components/apps-details.js', "unfold(desc, open, { shut: (on) => desc.toggleAttribute('data-clamped', on) });", "desc.toggleAttribute('data-clamped', !open);", '(4)', 'more'),
  b('advanced-native', A, 'src/components/apps-details.js', '      e.preventDefault();\n      advOpen', '      advOpen', '(4)', 'advOpen'),
  b('link-field-jumps', A, 'src/components/apps-add.js', 'if (field && field.hidden) unfold(field, true, { done: seen });', 'if (field && field.hidden) field.hidden = false;', '(4)', 'link'),
  b('receipt-jumps', A, 'src/components/wallet-shell.js', 'keepInPlace(toggle, () => unfold(details, open));', 'details.hidden = !open;', '(4)', 'receipt'),
  b('app-names-strong', N, C + 'apps-item.css', 'font-weight: var(--font-weight-medium)', 'font-weight: var(--font-weight-semibold)', 'names: the name', 'app-item__name'),
  b('payments-strong', N, C + 'txlist-item.css', 'letter-spacing: var(--tracking-body-lg);\n  font-weight: var(--font-weight-medium);', 'letter-spacing: var(--tracking-body-lg);\n  font-weight: var(--font-weight-semibold);', 'names: the name', 'payments'),
  b('a-number-of-its-own', N, C + 'contacts-shell.css', '  font-size: var(--font-size-body-md);\n  font-weight: var(--font-weight-medium);', '  font-size: var(--font-size-body-md);\n  font-weight: 500;', 'names: the name', 'contacts__name'),
  b('amounts-strong', N, C + 'txlist-item.css', 'line-height: var(--line-height-label-lg);\n  letter-spacing: var(--tracking-label-lg);\n  font-weight: var(--font-weight-medium)', 'line-height: var(--line-height-label-lg);\n  letter-spacing: var(--tracking-label-lg);\n  font-weight: var(--font-weight-semibold)', 'names: titles', 'txlist-item__amount'),
  b('unread-strong', N, C + 'chatlist-item.css', '.c-chatlist-item[data-unread] .c-excerpt { font-weight', '.c-chatlist-item[data-unread] .c-chatlist-item__name { font-weight: var(--font-weight-semibold); }\n.c-chatlist-item[data-unread] .c-excerpt { font-weight', 'names: titles', 'unread'),
  b('wide-digits-in-a-list', N, C + 'chip.css', '.c-chip__count { flex: none;', '.c-chip__count { font-variant-numeric: tabular-nums; flex: none;', 'digits', 'where'),
  b('a-timer-shakes', N, 'src/styles/base.css', '.c-callbar__state, ', '', 'digits', 'runs'),
  b('thread-names-strong', N, C + 'title-panel.css', 'line-height: var(--line-height-body-md); font-weight: var(--font-weight-medium); }\n.c-titlepanel__line', 'line-height: var(--line-height-body-md); font-weight: var(--font-weight-semibold); }\n.c-titlepanel__line', 'names: the name', 'titlepanel__name'),
  b('the-class-is-back-in-a-page', N, 'src/shells/chat.html', "'chat-mention-fab__badge'", "'chat-mention-fab__badge u-tabular'", 'digits', 'noClass'),
  b('the-class-is-back', N, 'src/components/txlist-item.js', "'c-txlist-item__time'", "'c-txlist-item__time u-tabular'", 'digits', 'noClass'),
];
const only = process.argv.slice(2), picked = only.length ? BREAKS.filter((x) => only.includes(x.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'smooth1-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) if (f && existsSync(join(tree, f))) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const build = (file) => { for (const s of [...(/\.js$/.test(file) ? ['build-demo-bundle'] : []), 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.status) throw new Error(s + ' failed: ' + (r.stderr || r.stdout).slice(-300)); } };
const red = (pin) => { const r = node('scripts/run-pins.mjs', pin), o = r.stdout || ''; if (!/RESULT pass=/.test(o)) throw new Error('no RESULT: ' + (o + r.stderr).slice(-300)); return o.split('\n').filter((l) => /^\s*✗/.test(l)); };
for (const pin of new Set(picked.map((x) => x.pin))) { const r = red(pin); if (r.length) { console.log('CONTROL RED ' + pin + ': ' + r[0].slice(0, 300)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const x of picked) {
  const p = join(tmp, x.file), was = readFileSync(p, 'utf8'); let why = '';
  if (was.split(x.find).length !== 2) why = 'the text stands ' + (was.split(x.find).length - 1) + ' times';
  else {
    writeFileSync(p, was.replace(x.find, () => x.to));
    try {
      build(x.file); const r = red(x.pin), row = r.find((l) => l.includes(x.row)) || '', other = r.filter((l) => l !== row && !x.also.some((t) => l.includes(t)));
      if (!row) why = 'not red: ' + x.row + ' — ' + r.join(' | ').slice(0, 300);
      else if (other.length) why = 'another row is red: ' + other[0].slice(0, 400);
      else if (!row.includes('"' + x.key + '":false')) why = 'the clause ' + x.key + ' is not red: ' + row.slice(-300);
    } catch (e) { why = e.message; }
    writeFileSync(p, was); build(x.file);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + x.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
