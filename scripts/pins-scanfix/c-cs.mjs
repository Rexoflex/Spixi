/* The places where C# itself writes the name of a contact and that no harness compiles: each one goes through MemberNameRule.shown. Breaks: breaks.mjs.
 *   C1 the questions (SConfirm.textsFor: remove, leave, kick, ban) · the payment question (SPayments.recipientDisplay) · the payment that a mini app asks for (MiniAppPage) · the senders of Downloads (DownloadsIndex): the name
 *      through the rule, and in these files `nickname` stands nowhere else
 * LIMITS: source text without comments, not the compiled code; the pages that other files push a nickname to have the rule themselves (a-names.mjs). The rule and the other callers run in scripts/csh (ScanfixTests.cs). */
export default async function ({ ok, root, readFileSync, join, stripCode }) {
  const cs = (f) => stripCode(readFileSync(join(root, 'Spixi', f), 'utf8')), J = JSON.stringify, count = (t, re) => (t.match(re) || []).length;
  const pay = cs('Utils/SPayments.cs'), app = cs('Pages/MiniApps/MiniAppPage.xaml.cs'), down = cs('Utils/DownloadsIndex.cs');
  const got = {
    question: /SafetyRules\.confirmTexts\(verb, MemberNameRule\.shown\(name\), fallback, SpixiLocalization\._SL, alsoLeaveGroups, owner\);/.test(cs('Utils/SConfirm.cs')),
    payment: /string nick = displayName\(MemberNameRule\.shown\(f\.nickname\)\);\s*if \(nick\.Length > 0\)\s*\{\s*return nick \+ "\\n" \+ addr;/.test(pay) && count(pay, /\.nickname\b/g) === 1,
    app: /string nick = tx\.toList\.Keys\.First\(\)\.ToString\(\);\s*string name = SafetyRules\.dialogName\(MemberNameRule\.shown\(friend\?\.nickname\), ""\);\s*if \(name != ""\)\s*\{\s*nick = name \+ " \(" \+ nick \+ "\)";/.test(app) && count(app, /\.nickname\b/g) === 1,
    downloads: /string nick = f\.nickname \?\? "", label = nick == "" \|\| MemberNameRule\.shown\(nick\) != "" \? nick : AddAgainRules\.shortAddress\(f\.walletAddress\.ToString\(\)\);/.test(down) && count(down, /\.nickname\b/g) === 1,
  };
  ok(Object.values(got).every((v) => v === true), 'scanfix (C1): C# writes the name of a contact by the one rule — ' + J(got));
}
