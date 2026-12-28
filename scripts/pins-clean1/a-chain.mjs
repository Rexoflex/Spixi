/* ==== clean1 a-chain — ContactDetails: each word of the page goes to the method that holds its work
 * SOURCE TEXT, comment-stripped. The work of 18 words of ContactDetails.onNavigating stands in named methods, and the pins of that work read the method
 * (pins-safety/c-confirm, pins-fixb3/b-delete-history, pins-s5/viewer, pins-s6, pins-photo1a/b-store, pins-s14/a2-container-ride, four places of the
 * smoke). This module holds the other half, so that a rule of a method is still a rule of the word:
 *   c1 chain — the branch of each of the 18 words is its test and ONE call of its method, with the text that the word carries (cut by the length of
 *              the SAME word) or with nothing; each method is declared one time and called one time in the file.
 * LIMITS (#1735): text, not compiled code: a second partial of the class, or a method that is called through a delegate, is not seen. The pin reads
 * each branch, not what stands BEFORE it: an earlier test of the chain, or a return before the chain, that takes the address of a word is not seen
 * (the same as before the move: the spans of the older pins began at the test of their branch). That, and that the body of each method is the work of
 * before, is the proof scripts/pins-clean1/dispatch-run.mjs, by hand.
 * Deliberate breaks (#802): scripts/pins-clean1/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const CD = stripCode(readFileSync(join(root, 'Spixi/Pages/Contacts/ContactDetails.xaml.cs'), 'utf8')).replace(/\s+/g, ' ').replace(/\bif\(/g, 'if (');   // one inherited test is written `if(`
  const count = (t, s) => t.split(s).length - 1;
  const cut = (w) => 'current_url.Substring("' + w + '".Length)';
  /* [the test, the method, its argument in the branch, its parameter] */
  const ROWS = [
    ['current_url.StartsWith("ixian:removecontact:", StringComparison.Ordinal)', 'askRemoveContact', cut('ixian:removecontact:') + '.Trim()', 'string leaveArg'],
    ['current_url.Equals("ixian:removehistory", StringComparison.Ordinal)', 'askRemoveHistory', '', ''],
    ['current_url.StartsWith("ixian:openChat:", StringComparison.Ordinal)', 'openSharedGroupChat', cut('ixian:openChat:') + '.Trim()', 'string target'],
    ['current_url.StartsWith("ixian:sharedShow:", StringComparison.Ordinal)', 'showSharedItemInChat', cut('ixian:sharedShow:'), 'string token'],
    ['current_url.StartsWith("ixian:sharedOpen:", StringComparison.Ordinal)', 'openSharedItem', cut('ixian:sharedOpen:'), 'string token'],
    ['current_url.Equals("ixian:sharedGroups", StringComparison.Ordinal)', 'pushSharedGroups', '', ''],
    ['current_url.StartsWith("ixian:sharedView:", StringComparison.Ordinal)', 'viewSharedItem', cut('ixian:sharedView:'), 'string token'],
    ['current_url.StartsWith("ixian:sharedDeleteLocal:", StringComparison.Ordinal)', 'deleteSharedItemLocal', cut('ixian:sharedDeleteLocal:'), 'string token'],
    ['current_url.StartsWith("ixian:sharedShowInDownloads:", StringComparison.Ordinal)', 'showSharedItemInDownloads', cut('ixian:sharedShowInDownloads:'), 'string token'],
    ['current_url.Equals("ixian:call", StringComparison.Ordinal)', 'placeCall', '', ''],
    ['current_url.Equals("ixian:chat", StringComparison.Ordinal)', 'openOwnChat', '', ''],
    ['current_url.Equals("ixian:leave", StringComparison.Ordinal)', 'askLeave', '', ''],
    ['current_url.StartsWith("ixian:enableNotifications")', 'enableNotifications', '', ''],
    ['current_url.StartsWith("ixian:disableNotifications")', 'disableNotifications', '', ''],
    ['current_url.StartsWith("ixian:kick:")', 'askKick', cut('ixian:kick:'), 'string kickArg'],
    ['current_url.StartsWith("ixian:ban:")', 'askBan', cut('ixian:ban:'), 'string banArg'],
    ['current_url.Contains("ixian:txdetails:")', 'openTransaction', 'current_url', 'string current_url'],
    ['current_url.Contains("ixian:userdefinednick:")', 'onUserDefinedNick', 'current_url', 'string current_url'],
  ];
  const bad = [];
  for (const [test, method, arg, param] of ROWS) {
    const branch = 'if (' + test + ') { ' + method + '(' + arg + '); }';
    if (count(CD, branch) !== 1) bad.push(method + ':branch');
    if (count(CD, 'private void ' + method + '(' + param + ') {') !== 1) bad.push(method + ':declared');
    if ((CD.match(new RegExp('(?<![\\w])' + method + '\\(', 'g')) || []).length !== 2) bad.push(method + ':calls');   // the declaration and the one call
  }
  ok(bad.length === 0, '★ clean1 c1 ContactDetails: the branch of each of 18 words is its test and one call of its method (the text of the word cut by the length of the same word, or nothing), and no other place calls the method — failing: ' + JSON.stringify(bad));
}
