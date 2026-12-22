/* artbatch3 — the deliberate-break runner of c-glass.mjs and of the title rows (S8) (S9) of pins-artbatch2/c-small.mjs. BY HAND, not a
 * pin and not part of the smoke:
 *   node scripts/pins-artbatch3/breaks-glass.mjs [<break id> …]
 * ONE temp copy of the tree (tracked + untracked-not-ignored files; `node_modules` linked). A CONTROL runs first (0 red in each pin). Then,
 * per break: ONE replacement in ONE source file (`find` must stand exactly once), build-shells, the pin module, and the file is put back
 * (the next build writes every page again). PASS = the red rows are exactly the keys of `red`, and the clauses that each row prints as
 * not true are exactly the ones named there. Prints `BREAKS: k/n red for exactly their reason`; exit 1 otherwise.
 * LIMITS: the set is the one written here. The guards that only say "the page was found" (found, enough, sixteen) have no break. The
 * dictionaries are changed as they are read by the pin (src/strings/<code>.json), the generators of the strings do not run. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GLASS = 'pins-artbatch3/c-glass', TITLE = 'pins-artbatch2/c-small';
const CI = 'src/styles/components/chat-info.css', TK = 'src/styles/tokens.css', SI = 'src/styles/components/shared-items.css', LS = 'src/components/launch-shell.js';
/* one more rule at the end of chat-info.css · one replacement */
const add = (css) => ({ file: CI, end: css });
const swap = (file, find, to) => ({ file, find, to });
const HOVERS = ['rowHover', 'memberHover', 'sharedHover', 'paymentHover', 'titleHover', 'actionHover', 'tileHover'];
const ALL = HOVERS.concat(HOVERS.map((x) => x.replace('Hover', 'Pressed')));
const hover = (cls) => swap(CI, '  .c-chat-info__' + cls + ':hover { background: var(--surface-card-hover); }', '');
const press = (cls) => swap(CI, '.c-chat-info__' + cls + ':active { background: var(--surface-card-pressed); }', '.c-chat-info__' + cls + ':active { background: var(--surface-card-hover); }');
const DARK = '[data-theme="dark"] ', LIGHT = '[data-theme="light"] ';
const BREAKS = [
  /* (G1) the same tokens; three times a value is changed only on Chat info, under the same name */
  { id: 'g1-ground', ...swap(CI, '.c-chat-info { --surface-screen: var(--surface-settings-ground); }', ''), red: { G1: ['ground'] } },
  { id: 'g1-surface', ...add(DARK + '.c-chat-info__card { --nt-surface: #1d1f26; }'), red: { G1: ['surface'] } },
  { id: 'g1-light', ...add(DARK + '.c-chat-info__qa { --nt-half-a: #1d2028; }'), red: { G1: ['lights'] } },
  { id: 'g1-shadow', ...add(DARK + '.c-chat-info__card { --nt-shadow: 0 1px 2px rgba(0, 0, 0, .24); }'), red: { G1: ['edgeShadow'] } },
  { id: 'g1-radius', ...swap(CI, '  --outline-on-card: var(--nt-line);\n  border-radius: var(--radius-16);', '  --outline-on-card: var(--nt-line);\n  border-radius: var(--radius-12);'), red: { G1: ['radius'] } },
  /* (G2) the answer, control by control */
  { id: 'g2-row-hover', ...hover('setting'), red: { G2: ['rowHover'] } },
  { id: 'g2-row-press', ...press('setting'), red: { G2: ['rowPressed'] } },
  { id: 'g2-member-hover', ...hover('member'), red: { G2: ['memberHover'] } },
  { id: 'g2-member-press', ...press('member'), red: { G2: ['memberPressed'] } },
  { id: 'g2-title-hover', ...hover('txs-toggle'), red: { G2: ['titleHover'] } },
  { id: 'g2-title-press', ...press('txs-toggle'), red: { G2: ['titlePressed'] } },
  { id: 'g2-action-hover', ...hover('row--action'), red: { G2: ['actionHover'] } },
  { id: 'g2-action-press', ...press('row--action'), red: { G2: ['actionPressed'] } },
  { id: 'g2-option-hover', ...hover('sd-option'), red: { G2: ['optionHover'] } },
  { id: 'g2-option-press', ...press('sd-option'), red: { G2: ['optionPressed'] } },
  { id: 'g2-tile-hover', ...add('@media (hover: hover) and (pointer: fine) { .c-chat-info__qa:hover { background: var(--nt-surface); } }\n.c-chat-info__qa:active { background: var(--surface-card-pressed); }'), red: { G2: ['tileHover'] } },
  { id: 'g2-tile-press', ...add('.c-chat-info__qa:active { background: var(--surface-card-hover); }'), red: { G2: ['tilePressed'] } },
  { id: 'g2-shared-hover', ...swap(SI, '.c-shared__row:hover, .c-shared__all:hover { background: var(--surface-card-hover); }', ''), red: { G2: ['sharedHover'] } },
  { id: 'g2-payment-hover', ...add('@media (hover: hover) and (pointer: fine) { .c-chat-info__txs-list .c-txlist-item:hover:not([aria-current]) { background-color: var(--surface-card); } }'), red: { G2: ['paymentHover', 'paymentPressed'] } },   // the wash of the press stands on the hover
  { id: 'g2-payment-press', ...swap(TK, '--nt-press-row-hover: rgba(13, 17, 24, .10);', '--nt-press-row-hover: rgba(13, 17, 24, .04);'), red: { G2: ['paymentPressed'] } },
  { id: 'g2-finger', ...swap(TK, '--surface-press-row: rgba(13, 17, 24, 0.05);', '--surface-press-row: rgba(13, 17, 24, 0.02);'), red: { G2: ['finger'] } },
  { id: 'g2-finger-still', ...swap(CI, '@media (hover: hover) and (pointer: fine) { .c-chat-info__card { --surface-press-row-hover: var(--nt-press-row-hover); } }', '.c-chat-info__card { --surface-press-row-hover: rgba(127, 127, 127, .04); }\n@media (hover: hover) and (pointer: fine) { .c-chat-info__card { --surface-press-row-hover: var(--nt-press-row-hover); } }'), red: { G2: ['fingerStill'] } },
  { id: 'g2-address-hover', ...swap(TK, '--nt-ground-hover: #e5e9ec;', '--nt-ground-hover: #eceff1;'), red: { G2: ['addressHover'] } },
  { id: 'g2-address-press', ...swap(TK, '--nt-ground-pressed: var(--neutral-200);', '--nt-ground-pressed: #e3e7ea;'), red: { G2: ['addressPressed'] } },
  { id: 'g2-old-step', ...swap(TK, '--nt-hover: #2c3039;', '--nt-hover: var(--neutral-600);'), red: { G2: [...HOVERS] } },   // the step of the flat card, too small on the lighter glass
  /* (G3) words, signs, field, line */
  { id: 'g3-word', ...add('.c-chat-info__member-name { color: #8a8f98; }'), red: { G3: ['words', 'hoverWords'] } },
  { id: 'g3-hover-word', ...add(LIGHT + '.c-chat-info__member-name { color: #6a717c; }'), red: { G3: ['hoverWords'] } },
  { id: 'g3-error', ...add(LIGHT + '.c-chat-info__row--action[data-tone="error"] .c-chat-info__row-label { color: #c94a4a; }'), red: { G3: ['hoverWords'] } },
  { id: 'g3-sign', ...add(LIGHT + '.c-chat-info__qa > .c-chat-info__qa-glyph { color: #9aa4f0; }'), red: { G3: ['signs', 'hoverSigns'] } },
  { id: 'g3-hover-sign', ...add(LIGHT + '.c-chat-info__qa > .c-chat-info__qa-glyph { color: #8a8f98; }'), red: { G3: ['hoverSigns'] } },
  { id: 'g3-ground', ...add(LIGHT + '.c-chat-info__label { color: #8a8f98; }'), red: { G3: ['groundWords'] } },
  { id: 'g3-address', ...add(LIGHT + 'button.c-chat-info__hero-addr { color: #666d78; }'), red: { G3: ['addressHover'] } },
  { id: 'g3-failed', ...add(LIGHT + '.c-chat-info__card .c-txlist-item[data-type="failed"] .c-txlist-item__amount { color: #6f7681; }'), red: { G3: ['failed'] } },
  { id: 'g3-field', ...swap(CI, '--surface-input: var(--surface-input-on-settings-card); }', '--surface-input: var(--nt-surface); }'), red: { G3: ['field'] } },
  { id: 'g3-field-hover', ...add('@media (hover: hover) and (pointer: fine) { .c-chat-info__card .c-search-field:hover { background: var(--nt-surface); } }'), red: { G3: ['fieldHover'] } },
  { id: 'g3-line', ...swap(CI, '  --outline-on-card: var(--nt-line);', '  --outline-on-card: var(--nt-surface);'), red: { G3: ['hairline'] } },
  { id: 'g3-line-heavy', ...swap(TK, '--nt-line: var(--neutral-200);', '--nt-line: var(--neutral-300);'), red: { G3: ['hairline'] } },
  /* (G4) the container glass */
  { id: 'g4-own-colour', ...swap('src/styles/components/wallet-shell.css', '  box-shadow: inset 0 1px 0 var(--nt-top), var(--nt-shadow);', '  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .03), var(--nt-shadow);'), red: { G4: ['tokens'] } },
  { id: 'g4-strong-light', ...swap(TK, '--nt-half-a: #1c1f27;', '--nt-half-a: #22273c;'), red: { G2: ALL, G3: ['fieldHover'], G4: ['near'] } },   // the glass of the first build: every answer is weaker on its light
  { id: 'g4-light-tint', ...swap(TK, '--nt-half-a: #fdfdff;', '--nt-half-a: #fbfbff;'), red: { G4: ['near'] } },
  { id: 'g4-edge', ...swap(TK, '--nt-top: rgba(255, 255, 255, .03);', '--nt-top: rgba(255, 255, 255, .09);'), red: { G4: ['edge'] } },
  { id: 'g4-shadow', ...swap(TK, '--nt-shadow: 0 6px 16px -12px rgba(0, 0, 0, .45),', '--nt-shadow: 0 12px 26px -14px rgba(0, 0, 0, .7),'), red: { G4: ['shadow'] } },
  { id: 'g4-apart', ...swap(TK, '--nt-shadow: 0 5px 14px -10px rgba(40, 60, 130, .16), 0 0 2px rgba(20, 24, 40, .07), 0 1px 2px rgba(20, 24, 40, .05);', '--nt-shadow: 0 5px 14px -10px rgba(40, 60, 130, .16);'), red: { G4: ['apart', 'onSheet'] } },
  { id: 'g4-sheet', ...swap('src/styles/components/contacts-shell.css', '[data-theme="dark"] .c-contacts-addsheet__item { --nt-surface: var(--surface-sheet-card);', '[data-theme="dark"] .c-contacts-addsheet__none { --nt-surface: var(--surface-sheet-card);'), red: { G4: ['onSheet'] } },
  /* (G5) */
  { id: 'g5-glass', ...swap('src/styles/components/apps-details.css', '  box-shadow: inset 0 1px 0 var(--nt-top), var(--nt-shadow);', '  box-shadow: inset 0 1px 0 var(--nt-top), var(--nt-shadow); mask-image: url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'/%3E");'), red: { G5: ['glass'] } },
  { id: 'g5-info', ...add('.c-chat-info__label { list-style-image: url("data:image/gif;base64,R0lGODlhAQABAAAAACw="); }'), red: { G5: ['info'] } },
  { id: 'g5-import', file: 'src/shells/app_details.html', find: '<style>', first: true, to: '<style>@import "x.css";', red: { G5: ['noImport'] } },
  /* the title of welcome slide 2 */
  { id: 't1-only-one', pin: TITLE, ...swap('src/strings/de-de.json', '"slide2Title4": "Verschlüsselte Chats."', '"slide2Title4": "Nur ihr könnt es lesen."'), red: { S9: ['de-de'] } },
  { id: 't2-quantum', pin: TITLE, ...swap('src/strings/ja-jp.json', '"slide2Title4": "暗号化されたチャット。"', '"slide2Title4": "量子暗号化チャット。"'), red: { S9: ['ja-jp'] } },
  { id: 't3-old-key', pin: TITLE, ...swap('src/strings/fr-fr.json', '"slide2Title4":', '"slide2Title3": "x", "slide2Title4":'), red: { S8: ['fr-fr.json:old'] } },
  { id: 't4-fallback', pin: TITLE, ...swap(LS, "strings.slide2Title4 || 'Encrypted chats.'", "strings.slide2Title4 || 'Encrypted. Only they can read it.'"), red: { S8: [] } },
];
const only = process.argv.slice(2);
const picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'artbatch3-glass-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const build = () => { const r = node('scripts/build-shells.mjs'); if (r.status) throw new Error('build-shells failed: ' + (r.stderr || r.stdout).slice(-300)); };
/* the red rows: tag → the clauses printed as false */
const run = (pin) => { const r = node('scripts/run-pins.mjs', pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  const red = {}; for (const l of out.split('\n').filter((x) => /^\s*✗/.test(x))) { const t = (/\(([GS]\d)\)/.exec(l) || ['', '?'])[1], o = /— (\{[^{}]*\})/.exec(l), a = /— (\[[^\[\]]*\])/.exec(l); red[t] = o ? Object.entries(JSON.parse(o[1])).filter(([, v]) => v !== true).map(([k]) => k) : a ? JSON.parse(a[1]) : ['?']; } return red; };
const same = (a, b) => [...a].sort().join() === [...b].sort().join();
build();
for (const pin of new Set(picked.map((b) => b.pin || GLASS))) { const red = run(pin); if (Object.keys(red).length) { console.log('CONTROL RED ' + pin + ': ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'); let why = '';
  const n = b.end ? 1 : was.split(b.find).length - 1;
  if (b.first ? n < 1 : n !== 1) why = 'find stands ' + n + ' times';
  else {
    const text = b.end ? was.trimEnd() + '\n' + b.end + '\n' : was.replace(b.find, () => b.to);
    writeFileSync(p, text);
    try { build(); const red = run(b.pin || GLASS);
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
