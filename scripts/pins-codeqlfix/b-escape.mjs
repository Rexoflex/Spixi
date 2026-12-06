/* ==== codeqlfix b — the full RegExp escape E, EXECUTED, and the text of it in the scripts ====
 *
 * What it proves (BEHAVIOUR for 2a / 2b; TEXT for 2c):
 *   2a  E = `s.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&')`: for a fixed list and 400 seeded random strings of the characters
 *       `\ ^ $ . * + ? ( ) [ ] { } | - /`, a few letters, a space and `0`, `new RegExp('^' + E(s) + '$')` matches s and matches none
 *       of the variants made by changing one character of s (one seeded variant per position); this file's own function carries the
 *       exact source text that 2c counts;
 *   2b  the old partial escapes (`-` only, `.` only, `.()` only) fail on a backslash or a dot: the pattern they build matches a text
 *       other than s, so the full escape is not a style change;
 *   2c  the exact source text of E stands in at least E_SITES_MIN places of scripts/smoke-test.mjs and every .mjs file under scripts/pins-<name>/
 *       (fixtures and scripts/pins-codeqlfix not read).
 * It does not prove: that each of those sites feeds E's output into a pattern without `u` / `v` flags and outside a character class
 * (the build of each site was read once; a site written another way, or a new partial escape, escapes the count), nor that no partial
 * escape is left (a text sweep for those has too many false hits). A count is a floor, not a list.
 * The break proofs are data in scripts/pins-codeqlfix/breaks.mjs. */
import { sourceFiles } from './source-files.mjs';

const E_SRC = ".replace(/[\\\\^$.*+?()[\\]{}|-]/g, '\\\\$&')";
const E_SITES_MIN = 39;
const E = (s) => s.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&');
const seeded = (seed) => () => {            // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default async function (h) {
  const { ok, root, readFileSync } = h;
  const ALPHABET = '\\^$.*+?()[]{}|-/abcxyzAB 0';
  const fixed = ['a\\b', 'a.b', '(x)', '[a]', '{1}', 'a|b', 'a-b', '^$', '\\', '\\\\', '.*+?', 'a\\.b', '\\d', '[\\]]', 'a/b', '-', ']', 'x'];
  const rnd = seeded(20261204);
  const all = [...fixed];
  for (let i = 0; i < 400; i++) {
    let s = '';
    for (let k = 1 + Math.floor(rnd() * 9); k > 0; k--) s += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
    all.push(s);
  }
  let notSelf = 0, matchesOther = 0, others = 0;
  for (const s of all) {
    let re;
    try { re = new RegExp('^' + E(s) + '$'); } catch (e) { notSelf++; continue; }
    if (!re.test(s)) notSelf++;
    for (let i = 0; i < s.length; i++) {
      const c = ALPHABET[(ALPHABET.indexOf(s[i]) + 1 + Math.floor(rnd() * (ALPHABET.length - 1))) % ALPHABET.length];
      if (c === s[i]) continue;
      others++;
      if (re.test(s.slice(0, i) + c + s.slice(i + 1))) matchesOther++;
    }
  }
  ok(notSelf === 0 && matchesOther === 0 && others > 1000,
    '★ codeqlfix 2a: over ' + all.length + ' strings the escaped pattern matches the string itself (' + notSelf + ' do not) and none of ' + others + ' one-character variants (' + matchesOther + ' do)');
  ok(String(E).includes(E_SRC), '★ codeqlfix 2a: the escape this pin runs is the exact source text that row 2c counts in the scripts');

  // the old partial escapes, each written with split / join or a map: the same output as its `.replace` form
  const old = [['/-/g → \\-', (s) => s.split('-').join('\\-'), 'a\\b', 'a\\b'], ['/-/g → \\-', (s) => s.split('-').join('\\-'), 'a.b', 'axb'],
    ['/\\./g → \\.', (s) => s.split('.').join('\\.'), 'a\\.b', 'a\\xb'],
    ['/[.()]/g → \\$&', (s) => [...s].map((c) => ('.()'.includes(c) ? '\\' + c : c)).join(''), 'a|b.c', 'ab']];
  for (const [what, partial, s, other] of old) {
    const reOld = new RegExp('^' + partial(s) + '$');
    const wrong = !reOld.test(s) || reOld.test(other);
    ok(wrong, '★ codeqlfix 2b: the partial escape ' + what + ' on ' + JSON.stringify(s) + ' builds a pattern that ' + (reOld.test(s) ? 'also matches ' + JSON.stringify(other) : 'misses the text itself'));
  }

  const files = sourceFiles(h, { otherSession: true });
  let sites = 0;
  for (const f of files) sites += readFileSync(h.join(root, f), 'utf8').split(E_SRC).length - 1;
  ok(sites >= E_SITES_MIN, '★ codeqlfix 2c: the exact text of the full escape stands ' + sites + ' times in ' + files.length + ' script files (at least ' + E_SITES_MIN + ')');
}
