/* The deliberate breaks of b-field, c-row and d-hover. BY HAND, not a pin, not in the smoke:  node scripts/pins-ag3/breaks-b.mjs [<break id> …]
 * The runner is the one of pins-ag2/breaks-b.mjs: one temp copy of the tree, a CONTROL first (0 red), then per break ONE replacement
 * (`find` stands exactly once), the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const F = 'src/components/agent-field.js', C = 'src/components/composer.js', A = 'src/components/agent-chat.js', T = 'src/components/attach-sheet.js', CSS = 'src/styles/agent.css', COPY = 'src/styles/components/format-bar.css', CHAT = 'src/shells/chat.html';
const b = (id, file, find, to, ...red) => ({ id, pin: 'b-field', file, find, to, red });
const BREAKS = [
  /* who has the form */
  b('form-for-every-agent-chat', A, "on && fld === '1'", 'on', 'A1', 'A2', 'A5'),
  b('form-for-every-push', A, "on && fld === '1'", "fld === '1'", 'A1'),
  b('more-lines-for-all', C, 'line * 5 + pad', 'line * 7 + pad', 'A1', 'A2'),
  b('limit-in-the-script', F, "input.style.height = input.scrollHeight + 'px';", "input.style.height = Math.min(input.scrollHeight, 120) + 'px';", 'A1', 'A2', 'A5'),
  b('form-made-again', F, 'if (!el || on === agentFields.has(el)) return;', 'if (!el) return; if (agentFields.has(el)) { agentFields.get(el).stop(); agentFields.delete(el); if (!on) return; }', 'A1', 'A2'),
  b('hook-left-behind', F, 'delete el.dataset.agentField;', '', 'A2', 'P4'),
  b('button-left-behind', F, '      size.remove();\n', '', 'A2'),
  /* the button */
  b('button-from-line-3', F, 'const LARGE_FROM_LINES = 4;', 'const LARGE_FROM_LINES = 3;', 'A3'),
  b('no-state', F, "size.setAttribute('aria-pressed', String(!!slot));", '', 'A3'),
  b('no-name', F, "size.setAttribute('aria-label', strings.largeField || 'Large message field');", '', 'A3'),
  b('one-icon', F, "icon(slot ? 'arrows-minimize' : 'arrows-maximize'", "icon('arrows-maximize'", 'A3'),
  b('press-takes-the-focus', F, "size.addEventListener('mousedown', (e) => e.preventDefault());", '', 'A3'),
  b('button-before-the-text', F, 'input.after(size);', 'input.before(size);', 'A3'),
  /* one text element */
  b('text-written-again', F, 'const showCaret = () => {', 'const showCaret = () => { input.value = String(input.value);', 'A4'),
  b('focus-taken', F, '    showCaret();\n    /* the field grows', '    showCaret(); input.focus();\n    /* the field grows', 'A4', 'P7'),
  b('copy-left-in-the-field', F, '    copy.remove();\n', '', 'A3', 'A4'),
  b('cursor-out-of-view', F, '    if (end > input.scrollTop + input.clientHeight) input.scrollTop = end - input.clientHeight;\n    else if', '    if (end - line >= input.scrollTop) return; if', 'A5'),
  b('cursor-above-the-view', F, 'else if (end - line < input.scrollTop) input.scrollTop = end - line;', '', 'A5'),
  b('no-measure-after-a-turn', F, 'if (input.offsetWidth !== width) { width = input.offsetWidth; fit(); }', '', 'A5'),
  b('observer-left-behind', F, '      if (watch) watch.disconnect();\n', '', 'A5'),
  b('log-not-told', F, "    emitComposerShift(el, 'open', { ms, easing });\n", '', 'A5', 'P1'),
  b('no-edge', F, "input.dataset.agentMore = up && down ? 'both' : up ? 'top' : 'bottom'", "input.dataset.agentMore = 'top'", 'A5'),
  /* the paths */
  b('large-after-a-send', C, '    shrinkComposer(el);   // after the text is out, so that the messages move one time\n', '', 'P1', 'P2'),
  b('small-before-the-text-is-out', C, "    if (!editClosed) input.value = '';\n    shrinkComposer(el);", "    shrinkComposer(el); if (!editClosed) input.value = '';\n", 'P1'),
  b('no-height-after-a-recording', C, "    formOf(el).fit(field.querySelector('.c-composer__input'));", '', 'P4'),
  b('recording-over-the-large-field', C, '    shrinkComposer(el);   // the bar has the height of the small field\n', '', 'P4'),
  b('enter-in-the-large-field', F, 'const onEscape = (e) => {', "const onEscape = (e) => { if (slot && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); return; }", 'P1'),
  b('small-after-a-refusal', C, 'export function setComposerContext(el, ctx) {', 'export function setComposerContext(el, ctx) { shrinkComposer(el);', 'P2', 'P3', 'P5', 'P6'),
  b('back-not-told', CHAT, "      || isFieldLarge(composerEl)\n", '', 'P5', 'S2'),
  b('back-told-late', CHAT, "attributeFilter: ['data-ctx', 'data-agent-field']", "attributeFilter: ['data-ctx']", 'P5', 'S2'),
  b('back-takes-the-reply-first', CHAT, 'return shrinkComposer(composerEl) || (!!composerEl && cancelComposerContext(composerEl, { refocus: false }));', 'return (!!composerEl && cancelComposerContext(composerEl, { refocus: false })) || shrinkComposer(composerEl);', 'P5'),
  b('escape-of-a-composition', F, ' || e.isComposing', '', 'P6'),
  b('escape-of-a-composition-in-webkit', F, ' || e.keyCode === 229', '', 'P6'),
  b('escape-under-a-dialog', F, 'document.body.dataset.overlayOpen !== undefined || ', '', 'P6'),
  b('escape-of-another-surface', F, '    if (e.target !== document.body && !slot.parentElement.contains(e.target)) return;\n', '', 'P6'),
  b('escape-after-the-photos', F, "document.addEventListener('keydown', onEscape, true);", "el.addEventListener('keydown', onEscape, true);", 'P6'),
  b('escape-under-a-menu', F, ' || menuOverField()', '', 'P6'),
  b('escape-before-the-format-bar', F, ' || el.dataset.fmtOpen !== undefined', '', 'P6'),
  b('escape-before-the-tray', F, ' || el.dataset.trayOpen !== undefined', '', 'P6'),
  b('escape-takes-the-reply-too', F, '    e.stopPropagation();\n', '', 'P6'),
  b('focus-under-the-field', F, "document.addEventListener('focusin', onFocus);", '', 'P7'),
  b('press-beside-the-text', F, "  field.addEventListener('mousedown', onBox);\n", '', 'P7'),
  b('button-keeps-the-focus-on-a-computer', F, "if (e.detail && document.documentElement.hasAttribute('data-desktop')) toText();", '', 'P7'),
  b('button-calls-the-keyboard', F, "if (e.detail && document.documentElement.hasAttribute('data-desktop')) toText();", 'toText();', 'A4', 'P7'),
  b('button-calls-the-keyboard-at-a-tap', F, "e.detail && document.documentElement.hasAttribute('data-desktop')", 'e.detail', 'P7'),
  b('focus-goes-with-the-button', F, "    if (held && !on && !field.hasAttribute('data-agent-size')) toText();", '', 'P7'),
  b('large-into-another-chat', CHAT, "      shrinkComposer(composerEl);\n      endReplyHold();\n", "      endReplyHold();\n", 'P8', 'S2'),
  b('jump-under-the-field', CHAT, "onChatScreenLoaded runs it\n      if (shrinkComposer(composerEl)) stopLogSlide();   // the row is measured below: at rest\n", "onChatScreenLoaded runs it\n", 'P8', 'S2'),
  b('tray-slides-under-the-large-field', T, 'isFieldLarge(composerEl) ? 0 : ', '', 'P9'),
  b('tray-of-a-large-field-slides', T, '  if (!(dy > 0)) { end(); return true; }', '', 'P9'),
  /* the look */
  b('no-half-of-the-height', CSS, 'var(--agent-free) / 2', 'var(--agent-free) / 1', 'S1'),
  b('tray-not-counted', CSS, 'calc(var(--agent-free) - var(--agent-tray, 0px) - var(--agent-chrome))', '100vh', 'S1'),
  b('twelve-lines-on-a-phone', CSS, '--agent-lines: 7;', '--agent-lines: 12;', 'S1'),
  b('rule-for-every-chat', CSS, '.c-composer[data-agent-field][data-rec] { align-items: center; }', '.c-composer[data-rec] { align-items: center; }', 'S1'),
  b('a-verb-of-its-own', F, 'const LARGE_FROM_LINES = 4;', "const LARGE_FROM_LINES = 4; const VERB = 'ixian:field';", 'S2'),
  /* the row of an agent's text */
  { ...b('row-to-the-edge', CSS, '  margin-inline: var(--agent-edge);\n  align-items: flex-start;', '  align-items: flex-start;', 'R1'), pin: 'c-row' },
  { ...b('text-moved', CSS, '  --bubble-row-inset: var(--spacing-12);\n  --agent-edge', '  --agent-edge', 'R1'), pin: 'c-row' },
  { ...b('a-second-rule-over-it', CSS, "[data-agent-text]:focus-visible { border-radius", "[data-agent-text]:focus-visible { margin-inline: 0; border-radius", 'R1'), pin: 'c-row' },
  { ...b('circle-with-its-own-place', CSS, "[data-agent-text]::before { margin-top: 0; }", "[data-agent-text]::before { margin-top: 0; margin-inline-start: 4px; }", 'R2'), pin: 'c-row' },
  /* the buttons under the mouse and pressed */
  { ...b('hover-stays-on-a-phone', COPY, '@media (hover: hover) and (pointer: fine) { .c-code-copy:hover { background: var(--surface-press-row); } }', '.c-code-copy:hover { background: var(--surface-press-row); }', 'H1'), pin: 'd-hover' },
  { ...b('a-later-ground', COPY, '.c-code-copy:active { background: var(--surface-press-row-hover); }', '.c-code-copy:active { background: var(--surface-press-row-hover); }\n.c-code-copy { background: none; }', 'H1'), pin: 'd-hover' },
  { ...b('press-before-the-hover', COPY, '@media (hover: hover) and (pointer: fine) { .c-code-copy:hover { background: var(--surface-press-row); } }\n.c-code-copy:active { background: var(--surface-press-row-hover); }', '.c-code-copy:active { background: var(--surface-press-row-hover); }\n@media (hover: hover) and (pointer: fine) { .c-code-copy:hover { background: var(--surface-press-row); } }', 'H1'), pin: 'd-hover' },
  { ...b('no-hover-on-the-line', CSS, '@media (hover: hover) and (pointer: fine) { .c-agent-asked__pill:hover { background-image: linear-gradient(var(--surface-press-row), var(--surface-press-row)); } }', '', 'H1'), pin: 'd-hover' },
  { ...b('press-as-weak-as-the-hover', COPY, '.c-code-copy:active { background: var(--surface-press-row-hover); }', '.c-code-copy:active { background: var(--surface-press-row); }', 'H1'), pin: 'd-hover' },
  { ...b('aa-with-no-press', CSS, ', .c-composer[data-agent-field] .c-fmtbar-toggle[aria-pressed="false"]:active { background-color', ' { background-color', 'H2'), pin: 'd-hover' },
  { ...b('no-ring-on-copy', COPY, 'cursor: pointer; touch-action: manipulation; }', 'cursor: pointer; touch-action: manipulation; outline: none; }', 'H3'), pin: 'd-hover' },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'ag3-breaks-b-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const x of ['scripts/build-demo-bundle.mjs', 'scripts/build-shells.mjs']) { const b = node(x); if (b.status) throw new Error(x + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', 'pins-ag3/' + pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\(([A-Z]\d+)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good += 1;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 300));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
