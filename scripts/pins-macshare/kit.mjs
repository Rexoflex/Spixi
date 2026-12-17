/* The readers shared by the pins of the three Mac repairs (pins-macshare, pins-macsign, pins-macscan). */
import { createHash } from 'node:crypto';

export const norm = (t) => t.replace(/\s+/g, ' ').trim();
export const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
export const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
export const failing = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);

/* The brace block that follows the ONE occurrence of `sig` ('' when it is absent or not unique). */
export const body = (t, sig) => {
  if (count(t, sig) !== 1) return '';
  const o = t.indexOf('{', t.indexOf(sig) + sig.length);
  for (let k = o, d = 0; o >= 0 && k < t.length; k++) {
    const c = t[k];
    if (c === '"' || c === "'") { for (k++; k < t.length && t[k] !== c; k++) if (t[k] === '\\') k++; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
  }
  return '';
};

/* The text a build WITHOUT MACCATALYST compiles of every `#if MACCATALYST … [#else …] #endif`; any other directive stays, an `#elif`
 * after a Mac leg too, with its body (it is code of another platform).
 * `mac` collects the lines of the Mac legs. */
export const withoutMac = (t, mac = []) => {
  const out = [], stack = [];
  for (const l of t.split('\n')) {
    const s = l.trim();
    if (/^#\s*if\b/.test(s)) { const m = /^#\s*if\s+MACCATALYST$/.test(s); stack.push(m ? 'mac' : 'other'); if (m) continue; }
    else if (/^#\s*elif\b/.test(s) && stack.length) stack[stack.length - 1] = 'other';
    else if (/^#\s*else\b/.test(s) && stack.at(-1) === 'mac') { stack[stack.length - 1] = 'not'; continue; }
    else if (/^#\s*endif\b/.test(s)) { const top = stack.pop(); if (top === 'mac' || top === 'not') continue; }
    if (stack.includes('mac')) mac.push(l); else out.push(l);
  }
  return out.join('\n');
};

/* Every C# file of the app, comments stripped: [path, text]. */
export const csTexts = ({ root, stripCode, readFileSync, readdirSync, join }) => {
  const files = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) files.push(p); } };
  walk('Spixi');
  return files.map((f) => [f, stripCode(readFileSync(join(root, f), 'utf8'))]);
};

/* The two facts of a switch class of SpixiFlags.cs: its own key, and no reader of the class outside Mac code. */
export const switchFacts = (texts, cls, key) => {
  const MAC_DIR = 'Spixi/Platforms/MacCatalyst/', FLAGS = 'Spixi/Utils/SpixiFlags.cs';
  const all = texts.map(([, t]) => t).join('\n');
  return {
    keyOnce: count(all, '"' + key + '"') === 1,
    oneClass: count(all, 'public static class ' + cls + '\n') === 1,
    onlyMacReads: texts.every(([f, t]) => f === FLAGS ? count(t, new RegExp('\\b' + cls + '\\b', 'g')) === 1 : f.startsWith(MAC_DIR) || !withoutMac(t).includes(cls)),
  };
};
