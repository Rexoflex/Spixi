/* codeqlfix — the list of script files that the source-text sweeps (b-escape row 2c, c-sweep rows 3a–3c) read: scripts/smoke-test.mjs
 * and every .mjs under scripts/pins-<name>/ (any depth), except fixture folders and this batch's own folder (its files name the
 * patterns they hunt). `otherSession: false` also leaves out the two folders of another session (pins-mediagate, pins-memlean). */
const SKIP_DIRS = new Set(['fixtures', 'node_modules']);
const OTHER_SESSION = new Set(['pins-mediagate', 'pins-memlean']);

export function sourceFiles({ root, readdirSync, join }, { otherSession }) {
  const out = ['scripts/smoke-test.mjs'];
  const walk = (rel) => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
      const next = rel + '/' + e.name;
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(next); }
      else if (e.name.endsWith('.mjs')) out.push(next);
    }
  };
  for (const e of readdirSync(join(root, 'scripts'), { withFileTypes: true })) {
    if (!e.isDirectory() || !e.name.startsWith('pins-') || e.name === 'pins-codeqlfix') continue;
    if (!otherSession && OTHER_SESSION.has(e.name)) continue;
    walk('scripts/' + e.name);
  }
  return out.sort();
}
