/* The engine of the deliberate-break runners of pins-agt and pins-ag4 (breaks.mjs in each). BY HAND, not a pin.
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control runs first on the
 * unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file is put back. `pins` and `page` =
 * [the pin module, the form of a red row: its id and its failing keys]. Exit 0 only when the control and every selected break are as planned. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function runBreaks(BREAKS, { pins, page }) {
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
  if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
  const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

  const top = mkdtempSync(join(tmpdir(), 'break-lab-'));
  const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
  process.on('exit', cleanup);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
  const copy = join(top, 'spixi');
  mkdirSync(copy);
  {
    const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
    if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
    for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
      if (rel === 'node_modules' || rel.startsWith('node_modules/') || !existsSync(join(tree, rel))) continue;
      mkdirSync(dirname(join(copy, rel)), { recursive: true });
      copyFileSync(join(tree, rel), join(copy, rel));
    }
    symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
    symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
  }
  const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout || '') + String(r.stderr || ''); };
  const rows = (mod, re) => {
    const out = run(['scripts/run-pins.mjs', '--root', copy, mod]);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(re)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
  };
  const runners = {
    csh() {
      const out = run(['scripts/run-csh.mjs']);
      if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
      return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
    },
    pins: () => rows(...pins),
    page: (file) => {
      if (file) for (const s of ['build-demo-bundle', 'build-shells']) { const r = spawnSync(process.execPath, ['scripts/' + s + '.mjs'], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(s + ': ' + String(r.stderr).slice(-400)); }
      return rows(...page);
    },
  };
  const planned = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : red);

  let controlOk = true;
  for (const kind of new Set(selected.map((b) => b.kind))) {
    const red = runners[kind](), none = Object.keys(red).length === 0;
    if (!none) controlOk = false;
    console.log((none ? 'CONTROL: ' : 'CONTROL FAILED: ') + kind + ' red ' + JSON.stringify(red));
  }
  let good = 0;
  for (const b of selected) {
    const file = join(copy, b.file), text = readFileSync(file, 'utf8');
    let verdict = 'ERROR';
    try {
      const n = text.split(b.find).length - 1;
      if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file);
      writeFileSync(file, text.split(b.find).join(b.replace));
      const got = JSON.stringify(runners[b.kind](b.file));
      const pass = got === planned(b.red) && Object.keys(b.red).length > 0;   // a break that nothing sees is no pass
      if (pass) good += 1;
      verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
    } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
    console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
  }
  console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
  process.exit(good === selected.length && controlOk ? 0 : 1);
}
