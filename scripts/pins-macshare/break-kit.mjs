/* The runner of the deliberate breaks of the three Mac repairs (#802): pins-macshare/breaks.mjs, pins-macsign/breaks.mjs, pins-macscan/breaks.mjs.
 * ONE temp copy of the tree (`node_modules` and `../Ixian-Core` linked); the tree itself is never written. A CONTROL runs first (0 red). Then, per break: ONE
 * replacement in ONE file (`find` must stand exactly once; `add` = a new file instead), the run of the pin module (kind pins), of the C#
 * harness (kind csh) or of the eval.mjs beside the pin module (kind eval), and the file is put back. PASS = the red rows AND their failing keys (the red
 * tests; the missed cases) are exactly `red`. Exit 1 unless the control and every selected break are as planned. `--dry`: only the finds.
 * LIMIT: the break set is the one written in the caller; a regression nobody wrote there is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sorted = (o) => JSON.stringify(Array.isArray(o) ? o.slice().sort() : Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()])));

export function runBreaks(mod, label, breaks) {
  const args = process.argv.slice(2), wanted = args.filter((x) => x !== '--dry');
  const selected = wanted.length ? breaks.filter((b) => wanted.includes(b.id)) : breaks;
  if (new Set(breaks.map((b) => b.id)).size !== breaks.length || wanted.some((w) => !breaks.some((b) => b.id === w))) { console.error('a break id is used twice or is unknown'); process.exit(2); }
  const stands = (dir, b) => b.add ? (existsSync(join(dir, b.file)) ? 0 : 1) : readFileSync(join(dir, b.file), 'utf8').split(b.find).length - 1;
  if (args.includes('--dry')) {
    const bad = selected.filter((b) => stands(tree, b) !== 1);
    for (const b of bad) console.log('DRY ' + b.id + ': `find` does not stand exactly once in ' + b.file);
    console.log('DRY: ' + (selected.length - bad.length) + '/' + selected.length);
    process.exit(bad.length ? 1 : 0);
  }
  const top = mkdtempSync(join(tmpdir(), 'mac-break-')), copy = join(top, 'spixi');
  process.on('exit', () => rmSync(top, { recursive: true, force: true }));
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  for (const rel of list.stdout.toString('utf8').split('\0').filter((r) => r && !r.startsWith('node_modules/') && existsSync(join(tree, r)))) {
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(join(tree, rel), join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
  const run = (a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout) + String(r.stderr); };
  const red = {
    pins: () => {
      const out = run(['scripts/run-pins.mjs', '--root', copy, mod]);
      if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-500));
      return Object.fromEntries([...out.matchAll(/^ {2}✗ (.*)$/gm)].map((m) => [(new RegExp('^★ ' + label + ' (\\w+) ').exec(m[1]) || [])[1] || m[1].slice(0, 60), JSON.parse((/failing: (\[[^\]]*\])/.exec(m[1]) || ['', '["?"]'])[1])]));
    },
    csh: () => {
      const out = run(['scripts/run-csh.mjs']);
      if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-500));
      return [...out.matchAll(/^ {2}✗ (?:\w+\.)?(\w+)/gm)].map((m) => m[1]);
    },
    eval: () => {
      const out = run(['scripts/' + mod.split('/')[0] + '/eval.mjs']);
      if (!/^EVAL: /m.test(out)) throw new Error('the evaluation did not run: ' + out.slice(-500));
      return [...out.matchAll(/^✗ (.*?) → /gm)].map((m) => m[1]);
    },
  };
  let control = true;
  for (const k of new Set(selected.map((b) => b.kind || 'pins'))) {
    const got = red[k](), clean = Object.keys(got).length === 0;
    control = control && clean;
    console.log('CONTROL ' + k + ': ' + (clean ? '0 red' : 'RED ' + sorted(got)));
  }
  let good = 0;
  for (const b of selected) {
    const file = join(copy, b.file), was = b.add ? null : readFileSync(file);
    try {
      if (stands(copy, b) !== 1) throw new Error('`find` does not stand exactly once');
      writeFileSync(file, b.add || was.toString('utf8').split(b.find).join(b.replace));
      const got = sorted(red[b.kind || 'pins']()), pass = got === sorted(b.red);
      if (pass) good += 1;
      console.log('BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason ' : 'MISMATCH, planned ' + sorted(b.red) + ' got ') + got);
    } catch (e) { console.log('BREAK ' + b.id + ': ERROR ' + e.message); }
    finally { if (b.add) rmSync(file, { force: true }); else writeFileSync(file, was); }
  }
  console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (control ? '' : ' (the control FAILED)'));
  process.exit(good === selected.length && control ? 0 : 1);
}
