/* The readers of Spixi/Pages/Dev/DevPage.Dev.cs that several pin modules share. `flagSwitch(text, name, key)` holds, for one name of
 * the table FlagSwitches, the rule that each name's own branch had before the table: `ixian:devflash:<name>:` (exact, with its colon)
 * stores SpixiFlags.<key> ONLY with dev mode on and S16PassRules.parseFlagTail ("0" / "1"), in a try that logs the exception TYPE only,
 * before the generic `ixian:devflash:` branch, and then echoes with pushFlagsDev. → {} when all hold, else the failing keys.
 * LIMITS: source text (the caller strips the comments); the rule is EXECUTED in scripts/csh/DevPageTests.cs. */
export const PAGE_F = 'Spixi/Pages/Dev/DevPage.xaml.cs', DEV_F = 'Spixi/Pages/Dev/DevPage.Dev.cs';
export const CATCHALL = 'else if (current_url.StartsWith("ixian:devflash:", StringComparison.Ordinal))';
const TABLE_SIG = 'else if (flagSwitchKey(current_url, out string flagKey, out string flagTail))';
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const count = (t, s) => t.split(s).length - 1;

/* the text from `sig` to the brace that closes its first block (string and char literals skipped) */
export function block(t, sig) {
  const i = t.indexOf(sig); if (i < 0) return '';
  const o = t.indexOf('{', i + sig.length); if (o < 0) return '';
  for (let k = o, d = 0; k < t.length; k++) {
    const c = t[k];
    if (c === '"' || c === "'") { for (k++; k < t.length && t[k] !== c; k++) if (t[k] === '\\') k++; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
  }
  return '';
}
/* the table as [[name, key], …], in its order: each pair of a plain string and a key without parentheses, of
 * any class (a key of SpixiFlags without its class name). Another form is not read, or is read wrongly: a-fence d compares the whole table text. */
export const tableOf = (t) => [...block(t, 'private static readonly (string Name, string Key)[] FlagSwitches =').matchAll(/\(\s*"([^"]*)"\s*,\s*([^()]*?)\s*\)/g)].map((m) => [m[1], m[2].replace(/^SpixiFlags\./, '')]);

const BRANCH = '{ try { if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(flagTail, out int value)) { Preferences.Default.Set(flagKey, value); } } '
  + 'catch (Exception ex) { Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name); } pushFlagsDev(); }';
const LOOKUP = '{ int i = Array.FindIndex(FlagSwitches, s => url.StartsWith("ixian:devflash:" + s.Name + ":", StringComparison.Ordinal)); '
  + 'key = i < 0 ? "" : FlagSwitches[i].Key; tail = i < 0 ? "" : url.Substring("ixian:devflash:".Length + FlagSwitches[i].Name.Length + 1); return i >= 0; }';
export function flagSwitch(t, name, key) {
  const rows = tableOf(t).filter(([n]) => n === name);
  const r = {
    pair: rows.length === 1 && rows[0][1] === key,
    beforeCatchAll: count(t, TABLE_SIG) === 1 && count(t, CATCHALL) === 1 && t.indexOf(TABLE_SIG) < t.indexOf(CATCHALL),
    branch: norm(block(t, TABLE_SIG)) === BRANCH,
    lookup: norm(block(t, 'private static bool flagSwitchKey(string url, out string key, out string tail)')) === LOOKUP,
  };
  return Object.fromEntries(Object.entries(r).filter(([, v]) => !v));
}
export const flagSwitchOk = (t, name, key) => Object.keys(flagSwitch(t, name, key)).length === 0;
