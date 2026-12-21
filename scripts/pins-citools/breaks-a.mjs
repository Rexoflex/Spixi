/* citools a — the deliberate-break runner of a-csh-output.mjs. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-citools/breaks-a.mjs
 * The pin module runs over a temp root that holds only the two files it reads (scripts/run-csh.mjs, redesign-ci.yml). A
 * CONTROL runs first on the unedited copies (0 red). Then ONE replacement per break (`find` stands exactly once); PASS = the
 * red rows are exactly `red` and the first red row's text holds `says` (the reason). The tree itself is never written.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pin from './a-csh-output.mjs';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CSH = 'scripts/run-csh.mjs', YML = '.github/workflows/redesign-ci.yml';
const BREAKS = [
  { id: 'e1', file: CSH, why: 'the old print-then-exit: the process ends before the pipe took the whole output', find: 'process.exitCode = main();', replace: 'process.exit(main());',
    red: ['a1', 'a3'], says: '✗ line false, sum line false, exit 1' },
  { id: 'e2', file: CSH, why: 'the default child buffer (1 MiB)', find: ', maxBuffer: 1 << 28', replace: '', red: ['a2'], says: '✗ line false, sum line false, exit 1' },
  { id: 'e3', file: CSH, why: 'a run with no sum line exits 0', find: "out.slice(-2000)); return 1; }", replace: "out.slice(-2000)); return 0; }", red: ['a3'], says: '"noSumCode":false,"noSumWhole":true' },
  { id: 'e3x', file: CSH, why: 'the old exit in the no-sum branch only: a long build error is cut', find: "out.slice(-2000)); return 1; }", replace: "out.slice(-2000)); process.exit(1); }", red: ['a3'], says: '"noSumCode":true,"noSumWhole":false' },
  { id: 'e4', file: CSH, why: 'a missing Ixian-Core exits 1', find: "(check it out beside the Spixi repo). This gate is NOT passed.'); return 3; }", replace: "(check it out beside the Spixi repo). This gate is NOT passed.'); return 1; }",
    red: ['a3'], says: '"noCore":false' },
  { id: 'n1', file: YML, why: 'the annotations hold the last 5 lines only', find: '            if [ "$f" = "csh" ]; then grep', replace: '            if false; then grep', red: ['a4'], says: '"named":false,"summary":true' },
  { id: 'n2', file: YML, why: 'no job summary', find: '        summary csh "$O_CSH"\n', replace: '', red: ['a4'], says: '"named":true,"summary":false' },
  { id: 'n3', file: YML, why: 'the job summary is written for a step that passed too', find: '          if [ "$2" != "failure" ] && [ "$2" != "cancelled" ]; then return 0; fi\n', replace: '', red: ['a4'], says: '"quiet":false' },
];

/* the pin over a temp root with one edit → the red rows [{ id, text }] */
async function redRows(edit) {
  const root = mkdtempSync(join(tmpdir(), 'citools-break-'));
  try {
    for (const rel of [CSH, YML]) {
      let text = readFileSync(join(tree, rel), 'utf8');
      if (edit && edit.file === rel) {
        const n = text.split(edit.find).length - 1;
        if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + rel + ' (must be exactly once)');
        text = text.replace(edit.find, () => edit.replace);
      }
      mkdirSync(dirname(join(root, rel)), { recursive: true });
      writeFileSync(join(root, rel), text);
    }
    const red = [];
    let rows = 0;
    await pin({ root, readFileSync, join, ok: (c, text) => { rows += 1; if (!c) red.push({ id: (/^citools (a\d)/.exec(text) || [])[1], text }); } });
    if (rows !== 4) throw new Error('the pin gave ' + rows + ' rows, not 4');
    return red;
  } finally { rmSync(root, { recursive: true, force: true }); }
}

if (process.platform === 'win32') { console.log('breaks-a: the pin is skipped on win32'); process.exitCode = 1; }
else {
  const control = await redRows(null);
  console.log(control.length ? 'CONTROL FAILED: ' + control.map((r) => r.text).join('\n') : 'CONTROL: 0 red');
  let good = 0;
  for (const b of BREAKS) {
    let line, pass = false;
    try {
      const red = await redRows(b);
      pass = JSON.stringify(red.map((r) => r.id)) === JSON.stringify(b.red) && red[0].text.includes(b.says);
      line = (pass ? 'red for exactly its reason' : 'MISMATCH') + ' — red ' + (red.map((r) => r.id + r.text.slice(r.text.lastIndexOf(' — '))).join(' · ') || 'none');
    } catch (e) { line = 'ERROR ' + e.message; }
    if (pass) good += 1;
    console.log('BREAK ' + b.id + ' (' + b.why + '): ' + line);
  }
  console.log('\nBREAKS: ' + good + '/' + BREAKS.length + ' red for exactly their reason' + (control.length ? ' (the control FAILED)' : ''));
  process.exitCode = good === BREAKS.length && !control.length ? 0 : 1;
}
