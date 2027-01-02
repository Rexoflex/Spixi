/* Spixi/Meta/AppEdition.cs as one build compiles it: the constants and the members that are left when its #if lines are answered with the
 * given words. Known shapes only: #if with words, && and !, #else, #endif; any other directive throws (a pin failure, never a silent "false"). */
export const EDITION = 'Spixi/Meta/AppEdition.cs';
export function editionText(text, words) {
  const out = [], on = [];
  for (const line of text.split(/\r?\n/)) {
    const s = line.trim();
    if (!s.startsWith('#')) { if (on.every(Boolean)) out.push(line); continue; }
    const m = /^#(if|else|endif)\b\s*(.*)$/.exec(s);
    if (!m) throw new Error('unknown directive: ' + s);
    if (m[1] === 'if') on.push(m[2].split('&&').map((t) => t.trim()).every((t) => {
      if (!/^!?[A-Z_]+$/.test(t)) throw new Error('unknown condition: ' + s);
      return t[0] === '!' ? !words.includes(t.slice(1)) : words.includes(t);
    }));
    else if (m[1] === 'else') on.push(!on.pop());
    else on.pop();
  }
  if (on.length) throw new Error('an #if has no #endif');
  return out.join('\n');
}
/** name → value of each string constant; a constant that names another one has its value. */
export function editionConsts(text, words) {
  const c = {};
  for (const m of editionText(text, words).matchAll(/public const string (\w+) = (?:"([^"]*)"|(\w+));/g)) {
    if (m[1] in c) throw new Error(m[1] + ' stands two times');
    c[m[1]] = m[2] ?? c[m[3]];
  }
  return c;
}
/** The folder name of the account on Android, one value for Spixi and for Spixi Next; undefined when they differ or Config.cs does not use it. */
export function androidDataFolder(edition, config) {
  if (!/spixiUserFolder = Path\.Combine\(System\.Environment\.GetFolderPath\(System\.Environment\.SpecialFolder\.Personal\), AppEdition\.DataFolder\);/.test(config)) return undefined;
  const a = editionConsts(edition, ['ANDROID']).DataFolder;
  return a === editionConsts(edition, ['ANDROID', 'SPIXI_NEXT']).DataFolder ? a : undefined;
}
