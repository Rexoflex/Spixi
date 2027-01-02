/* ==== THE LOG LINE OF A QUESTION FOR A MOMENT SHEET ==== (C#, source text; the rules run in scripts/csh/S17MomentTests.cs, AskLine_*)
 * Logged in answerAsync AFTER decide() and BEFORE the answer, from askLine(id, d, why(...)), at most MaxAskLines for a process, so that
 * a page that asks without end cannot flood the log. The line holds literals, Ids[i] (the fixed set, read again by its index, never the
 * id of the caller), decisionWord(d) and WhyWords[k]; `arg` (a code of a language, an id of an app) never reaches a log call.
 * Breaks: the log without the MaxAskLines cap → askPlace; askLine with `id` → askShape. */

/* the body of the first `{ … }` after `sig` (brace-matched), C# comments stripped */
function body(src, sig) {
  const at = src.indexOf(sig);
  if (at < 0) return '';
  const open = src.indexOf('{', at);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(open + 1, i).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '); }
  }
  return '';
}

export default async function (h) {
  const { ok, readFileSync, join, root } = h;
  const rd = (f) => readFileSync(join(root, f), 'utf8');

  /* —— (b) SOURCE: the log line of a question —— */
  const b = {};
  try {
    const SM = rd('Spixi/Meta/SMoments.cs');
    const RU = rd('Spixi/Utils/S17MomentRules.cs');
    /* the ask line: after decide, before the answer push, built by askLine from why() */
    const ans = body(SM, 'private static async Task answerAsync(');
    /* ★ re-based by S20 S (#1379 G): decide / why take the install-moment bit (atInstall) as a sixth argument */
    const iDecide = ans.indexOf('S17MomentRules.decide(id, seen, sessionMoment, sessionCard, eligible, atInstall)');
    const iLine = ans.indexOf('string askLine = S17MomentRules.askLine(id, d, S17MomentRules.why(id, seen, sessionMoment, sessionCard, eligible, atInstall));');
    const iLog = ans.search(/if \(askLine\.Length > 0 && askLines < S17MomentRules\.MaxAskLines\)[^\n]*\s*\{\s*askLines\+\+;\s*Logging\.info\(askLine\);\s*\}/);
    const iPush = ans.indexOf('"momentAnswer"');
    b.askPlace = iDecide > 0 && iLine > iDecide && iLog > iLine && iPush > iLog && iLog < ans.indexOf('markSeen(id, arg);');
    /* `arg` (a code / an app id) never reaches a log call anywhere in SMoments */
    b.noArgLogged = !/Logging\.\w+\([^;]*\barg\b/.test(SM.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''));
    const al = body(RU, 'public static string askLine(string id, Decision d, Why w)');
    const ret = (/return ("\[MOMENTS\] ask id="[^;]*);/.exec(al) || [])[1] || '';
    const parts = ret.split('+').map((x) => x.trim());
    b.askShape = parts.length === 6 && parts.every((p) => /^"[^"\\]*"$/.test(p) || p === 'Ids[i]' || p === 'decisionWord(d)' || p === 'WhyWords[k]')
      && /int i = Array\.IndexOf\(Ids, id\);/.test(al) && /if \(i < 0 \|\| k < 0 \|\| k >= WhyWords\.Length\) return "";/.test(al);
    b.cap100 = /public const int MaxAskLines = 100;/.test(RU);
    b.words = /private static readonly string\[\] WhyWords = \{ "seen", "wait", "session", "card", "ok" \};/.test(RU)
      && /public static string decisionWord\(Decision d\) => d == Decision\.Grant \? "grant" : d == Decision\.Consume \? "consume" : "refuse";/.test(RU)
      && /public static readonly string\[\] Ids = \{ "lang", "autodl", "offline", "firstixi", "mic", "app", "pay", "ixihelp", "addrhelp" \};/.test(RU);   // ★ V1A-M re-base: + ixihelp (M1, csh V1AMTests) · ★ S20I re-base: + addrhelp (P32, csh S20ITests)
    b.csh = /public void AskLine_WhyMatchesDecide_FixedWordsOnly\(\)/.test(rd('scripts/csh/S17MomentTests.cs'));
  } catch (er) { b.err = er.message; }
  ok(Object.values(b).every((x) => x === true),
    '★ S18 D3 (P28): C# — the `[MOMENTS] ask id=… d=… why=…` line is logged after decide() and before the answer, from literals + the FIXED id set only (no code, no app id) — ' + JSON.stringify(b));
}
