/* The notice row and its Developer row: the deliberate-break runner of pins-honesttick/a-shell (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-honesttick/breaks-a.mjs [<break id> ...]      (--dry: only check that every `find` stands exactly once)
 * A temp tree holds a COPY of what a-shell reads (scripts/, Spixi/Resources/Raw/html/; `node_modules` linked) — the real shells are never touched.
 * A CONTROL runs first on the unedited copy (0 red). Then, per break: one or two replacements in ONE BUILT shell of the copy (`find` must stand
 * exactly once), `node scripts/run-pins.mjs --root <copy> pins-honesttick/a-shell`, and the file is put back. A red row is read as its id
 * (`* honesttick <id> ...`) and the key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`.
 * Prints `BREAKS: k/n red for exactly their reason`; exit 1 unless the control and every selected break are as planned.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. The breaks edit the BUILT shell (the source
 *   is the same text; the pipeline is the lead's gate, not this runner's). A break that turns several keys of one row red says so in `red`. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHAT = 'Spixi/Resources/Raw/html/chat.html', DEV = 'Spixi/Resources/Raw/html/dev.html';
const PIN = ['pins-honesttick/a-shell'];

const ID_RE = '/^08[0-9a-f]{16}$/';
const NOTE = "const note = (x) => OPEN_FAIL_ID.test(x) && !!(model.get(x) || {}).eventChip;";
const DEDUP = "let prev = '';\n    for (const x of ids) { if (skip.has(x)) continue; if (note(x) && note(prev)) skip.add(x); else prev = x; }";
const OLD_DEDUP = "for (let i = 1; i < ids.length; i++) if (note(ids[i]) && note(ids[i - 1])) skip.add(ids[i]);";   // the first version: the previous id of the log
const PLAN_CALL = "const gplan = planPhotoGroups(ids);\n    gridCells = new Map();";
const WHOLE = "const whole = matched && matched.words || String(rec.text || '');";
const LINE = "line.textContent = parts ? (parts[0] + display + parts[1]) : whole;";
const DEV_ROW = "['openfail', 'Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row \"A message could not be opened.\" — flagOpenFail (next start)'],\n";

const BREAKS = [
  /* ── a1: the chip ── */
  { id: 'g1', file: CHAT, why: 'the notice draws the heart-handshake glyph of the accepted chip, not the lock', edits: [["glyph: 'lock'", "glyph: 'heart-handshake'"]],
    red: { a1: ['lock'] } },
  { id: 'w1', file: CHAT, why: 'the chip shows the row\'s stored text, not our words', edits: [[WHOLE, "const whole = String(rec.text || '');"]],
    red: { a1: ['fromSL', 'lightWords', 'darkWords', 'fallback', 'notStored'], a2: ['chips', 'hostile', 'noStoredText'], a4: ['onlyTheControl'], a5: ['albumOneChip', 'otherChipBetween', 'totalChips'], a8: ['delFirst', 'innerChips', 'seamChips', 'updNoElement', 'updWords'] } },   // a4 / a5 / a8 count the chips that hold OUR words (updNoElement: the stored text is in the log)
  { id: 'w2', file: CHAT, why: 'the words ignore the dictionary (the en-us words are a constant)', edits: [["words: (window.SL && window.SL.openFailedLine) || 'A message could not be opened.'", "words: 'A message could not be opened.'"]],
    red: { a1: ['fromSL'] } },
  { id: 'w3', file: CHAT, why: 'the en-us fallback says something else', edits: [["|| 'A message could not be opened.' };", "|| 'A message cannot be opened.' };"]],
    red: { a1: ['fallback'] } },
  { id: 'c1', file: CHAT, why: 'the notice shows no chip at all: the id gate matches no id', edits: [[ID_RE, '/^zz$/']],
    red: { a1: ['darkOneChip', 'darkWords', 'fallback', 'fromSL', 'lightOneChip', 'lightWords', 'lock', 'rowIsChip', 'notStored'], a2: ['chips', 'hostile', 'noStoredText'], a4: ['onlyTheControl'], a5: ['albumOneChip', 'liveSecondNot', 'otherChipBetween', 'secondAndThirdNot', 'totalChips'], a8: ['delBetween', 'delFirst', 'delStart', 'innerChips', 'innerInserted', 'innerOrder', 'innerShown', 'seamChips', 'seamShown', 'updHidden', 'updNoElement', 'updWords'] } },   // the notice rows are bubbles: a row of a skipped id exists

  /* ── a2: the stored text is data ── */
  { id: 'h1', file: CHAT, why: 'the stored text goes into innerHTML (a hostile row makes an element)',
    edits: [[WHOLE, "const whole = String(rec.text || '');"], [LINE, "line.innerHTML = parts ? (parts[0] + display + parts[1]) : whole;"]],
    red: { a1: ['fromSL', 'lightWords', 'darkWords', 'fallback', 'notStored'], a2: ['chips', 'hostile', 'noElement', 'noStoredText'], a4: ['onlyTheControl'], a5: ['albumOneChip', 'otherChipBetween', 'totalChips'], a8: ['delFirst', 'innerChips', 'seamChips', 'updNoElement', 'updWords'] } },   // as w1, and noElement

  /* ── a3 / a4: the id is the whole gate ── */
  { id: 'i1', file: CHAT, why: 'the words under any id draw the chip (the gate reads the text too)', edits: [["if (OPEN_FAIL_ID.test(String(id))) return {", "if (OPEN_FAIL_ID.test(String(id)) || t === 'A message could not be opened.') return {"]],
    red: { a3: ['sixteenByte'], a4: ['bubbles', 'noChipOfTheseIds', 'onlyTheControl'] } },
  { id: 'i2', file: CHAT, why: 'the id gate has no end anchor (08 + 17 hex passes)', edits: [[ID_RE, '/^08[0-9a-f]{16}/']],
    red: { a4: ['bubbles', 'noChipOfTheseIds', 'onlyTheControl'] } },
  { id: 'i3', file: CHAT, why: 'the id gate takes upper-case hex', edits: [[ID_RE, '/^08[0-9a-fA-F]{16}$/']],
    red: { a4: ['bubbles', 'noChipOfTheseIds', 'onlyTheControl'] } },
  { id: 'i4', file: CHAT, why: 'the id gate takes 15 to 17 hex characters', edits: [[ID_RE, '/^08[0-9a-f]{15,17}$/']],
    red: { a4: ['bubbles', 'noChipOfTheseIds', 'onlyTheControl'] } },
  { id: 'i5', file: CHAT, why: 'the id gate is only the first byte (08)', edits: [[ID_RE, '/^08/']],
    red: { a4: ['bubbles', 'noChipOfTheseIds', 'onlyTheControl'] } },

  /* ── a5: one notice per run ── */
  { id: 'r1', file: CHAT, why: 'a notice right after a notice is drawn again (no dedup)', edits: [[DEDUP, '']],
    red: { a5: ['albumOneChip', 'liveSecondNot', 'secondAndThirdNot', 'totalChips', 'otherChipBetween'], a8: ['delBetween', 'innerChips', 'innerOrder', 'innerShown', 'seamChips', 'seamShown', 'updHidden', 'updWords'] } },   // a8: every second notice of a run is drawn again
  { id: 'r2', file: CHAT, why: 'every notice after any row is hidden (the dedup does not look at the row before)', edits: [[DEDUP, "for (let i = 1; i < ids.length; i++) if (note(ids[i])) skip.add(ids[i]);"]],
    red: { a1: ['darkOneChip', 'darkWords', 'fallback', 'fromSL', 'lightOneChip', 'lightWords', 'lock', 'rowIsChip'], a2: ['chips', 'hostile'], a4: ['onlyTheControl'], a5: ['albumOneChip', 'firstDrawn', 'totalChips', 'afterNormalRows', 'otherChipBetween'], a8: ['delStart', 'innerChips', 'innerOrder', 'innerShown', 'seamChips', 'seamShown', 'updWords'] } },   // the stored texts are not in the log (the rows are hidden), so notStored / noStoredText stay green
  { id: 'r3', file: CHAT, why: 'any event chip counts as the row before (a notice after the "connected" line is hidden)', edits: [[NOTE, "const note = (x) => !!(model.get(x) || {}).eventChip;"]],
    red: { a5: ['otherChipBetween'] } },
  { id: 'r4', file: CHAT, why: 'only the first notice of the whole log is drawn', edits: [[DEDUP, "for (let i = 1; i < ids.length; i++) if (note(ids[i]) && ids.slice(0, i).some(note)) skip.add(ids[i]);"]],
    red: { a2: ['chips', 'hostile'], a5: ['afterNormalRows', 'firstDrawn', 'otherChipBetween', 'totalChips'], a8: ['delStart', 'innerChips', 'innerInserted', 'innerOrder', 'innerShown'] } },

  { id: 'r5', file: CHAT, why: 'the skip compares with the previous id of the log, not the previous DRAWN row (the album case [P1, N1, P2, N2])', edits: [[DEDUP, OLD_DEDUP]],
    red: { a5: ['albumOneChip'] } },
  { id: 'r6', file: CHAT, why: 'the two skip lines moved out of planPhotoGroups into renderLogNow only (the older-insert path no longer skips)',
    edits: [[DEDUP, ''], [PLAN_CALL, "const gplan = planPhotoGroups(ids);\n    { const note = (x) => OPEN_FAIL_ID.test(x) && !!(model.get(x) || {}).eventChip; let prev = ''; for (const x of ids) { if (gplan.skip.has(x)) continue; if (note(x) && note(prev)) gplan.skip.add(x); else prev = x; } }\n    gridCells = new Map();"]],
    red: { a8: ['innerChips', 'innerOrder', 'innerShown', 'seamChips', 'seamShown'] } },   // the insert path draws N1 and N2 side by side; the full render (a1-a7) is unchanged

  /* ── a7: a page error ── */
  { id: 'e1', file: CHAT, why: 'the notice branch throws (a page error, the rows still draw)', edits: [["if (OPEN_FAIL_ID.test(String(id))) return {", "if (OPEN_FAIL_ID.test(String(id)) && setTimeout(() => { null.x; }, 0)) return {"]],
    red: { a7: ['none'] } },

  /* ── a6: the Developer row ── */
  { id: 'd1', file: DEV, why: 'the openfail row is gone from the dev shell (ten digits no longer fit: no table row at all)', edits: [[DEV_ROW, '']],
    red: { a6: ['aria', 'label', 'row', 'sendsItsVerb', 'switch', 'tenRows', 'tenth', 'tenthOff', 'tenthOn'] } },
  { id: 'd2', file: DEV, why: 'the label of the row does not say "(next start)"', edits: [["flagOpenFail (next start)'],", "flagOpenFail'],"]],
    red: { a6: ['aria', 'label'] } },
  { id: 'd3', file: DEV, why: 'the label does not name its key', edits: [["— flagOpenFail (next start)'],", "(next start)'],"]],
    red: { a6: ['aria', 'label'] } },
  { id: 'd4', file: DEV, why: 'the row reads the digit of the first row', edits: [['SWITCH_ROWS.forEach(([name, label], i) => rows.push([name, label, flagsDevRows[i]]));', 'SWITCH_ROWS.forEach(([name, label], i) => rows.push([name, label, flagsDevRows[name === \'openfail\' ? 0 : i]]));']],
    red: { a6: ['sendsItsVerb', 'tenthOff', 'tenthOn'] } },
  { id: 'd5', file: DEV, why: 'the openfail row stands before addagain', edits: [[DEV_ROW, ''], ["    ['addagain', ", "    " + DEV_ROW.trim() + "\n    ['addagain', "]],
    red: { a6: ['sendsItsVerb', 'tenth', 'tenthOff', 'tenthOn'] } },
];

const DRY = process.argv.includes('--dry');
const wanted = process.argv.slice(2).filter((x) => x !== '--dry');
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-a: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + ids.join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
const count = (text, find) => text.split(find).length - 1;

if (DRY) {
  let bad = 0;
  for (const b of selected) {
    const text = readFileSync(join(tree, b.file), 'utf8');
    for (const [find] of b.edits) { const n = count(text, find); if (n !== 1) { bad += 1; console.log('DRY ' + b.id + ': `find` stands ' + n + ' times in ' + b.file + ': ' + find.slice(0, 80)); } }
  }
  console.log('DRY: ' + (selected.length - bad) + ' of ' + selected.length + ' breaks have every find standing exactly once' + (bad ? ' (' + bad + ' bad finds)' : ''));
  process.exit(bad ? 1 : 0);
}

const top = mkdtempSync(join(tmpdir(), 'honesttick-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(join(copy, 'Spixi/Resources/Raw'), { recursive: true });
cpSync(join(tree, 'scripts'), join(copy, 'scripts'), { recursive: true });
cpSync(join(tree, 'Spixi/Resources/Raw/html'), join(copy, 'Spixi/Resources/Raw/html'), { recursive: true });
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));

const run = () => spawnSync(process.execPath, ['scripts/run-pins.mjs', '--root', copy, ...PIN], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));
function runPins() {
  const r = run();
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ honesttick (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}

let controlOk = true;
try {
  const c = runPins();
  console.log('CONTROL: ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (Object.keys(c.red).length ? ' ' + JSON.stringify(c.red) : ''));
  if (Object.keys(c.red).length || !c.rows) controlOk = false;
} catch (e) { controlOk = false; console.log('CONTROL ERROR ' + e.message); }

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    let t = text;
    for (const [find, replace] of b.edits) {
      const n = count(t, find);
      if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ': ' + find.slice(0, 80));
      t = t.split(find).join(replace);
    }
    writeFileSync(file, t);
    const got = sortRed(runPins().red), plan = sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
