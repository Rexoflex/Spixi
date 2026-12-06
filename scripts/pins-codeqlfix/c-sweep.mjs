/* ==== codeqlfix c — a source-text sweep of the test scripts for the two patterns the batch removed ====
 *
 * What it reads (TEXT, not behaviour): scripts/smoke-test.mjs and every .mjs under scripts/pins-<name>/ (any depth; not fixtures, not
 * scripts/pins-codeqlfix, and not pins-mediagate / pins-memlean, which another session owns):
 *   3a  no file holds the one-pass comment strip `.replace(/<!--[\s\S]*?-->/g` (a strip goes through stripXmlComments);
 *   3b  scripts/smoke-test.mjs holds no `execSync(` call: a shell command line is built from paths, the scripts start with
 *       execFileSync(process.execPath, [script, …]). Lines that start with `//`, `/*` or `*` are comments and are not read;
 *   3c  the sweep read at least MIN_FILES files, so a changed folder layout cannot turn 3a and 3b into an empty loop.
 * It does not prove: that a strip written another way (a different regex, a loop of a `split('<!--')`, a `replaceAll`) is safe, that
 * a call site passes the right text into the helper (a-strip runs the helper itself), or that no other shell call exists
 * (`spawnSync` with a shell option, a template command). A hit in a string literal counts like a hit in code.
 * The break proofs are data in scripts/pins-codeqlfix/breaks.mjs (a planted strip in a pin file → 3a · a planted `execSync(` → 3b). */
import { sourceFiles } from './source-files.mjs';

const ONE_PASS = '.replace(/<!--[\\s\\S]*?-->/g';
const EXEC = /(?<![A-Za-z0-9_])execSync\s*\(/;
const MIN_FILES = 100;

export default async function (h) {
  const { ok, root, readFileSync, join } = h;
  const files = sourceFiles(h, { otherSession: false });
  const strips = [];
  let execHits = 0;
  for (const f of files) {
    const text = readFileSync(join(root, f), 'utf8');
    const n = text.split(ONE_PASS).length - 1;
    if (n) strips.push(f + ' ×' + n);
    if (f === 'scripts/smoke-test.mjs') {
      for (const line of text.split('\n')) if (!/^\s*(\/\/|\/\*|\*)/.test(line) && EXEC.test(line)) execHits++;
    }
  }
  ok(strips.length === 0, '★ codeqlfix 3a: no one-pass comment strip is left in ' + files.length + ' script files (' + strips.length + ' files hold one' + (strips.length ? ': ' + strips.slice(0, 4).join(', ') + ' …' : '') + ')');
  ok(execHits === 0, '★ codeqlfix 3b: scripts/smoke-test.mjs holds no execSync( call (' + execHits + ' found)');
  ok(files.length >= MIN_FILES && files.includes('scripts/smoke-test.mjs'), '★ codeqlfix 3c: the sweep read ' + files.length + ' script files, the smoke among them (at least ' + MIN_FILES + ')');
}
