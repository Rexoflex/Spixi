/* ==== clean8 a-chain — SettingsPage: each of eight words of the page goes to the method that holds its work
 * SOURCE TEXT, comment-stripped. The work of 8 words of SettingsPage.onNavigating stands in named methods, and the pins of that work read the
 * method. This module holds the other half, so that a rule of a method is still a rule of the word:
 *   c1 chain — the branch of each of the 8 words is its test and ONE call of its method, with nothing, with the whole address, with the text that the
 *              word carries (cut by the length of the SAME word), or with the file name of the SAME word (downloadNameFromUrl); each method is
 *              declared one time and called one time in the file.
 * LIMITS (#1735): text, not compiled code: a second partial of the class (SettingsPage.Forget.cs, SettingsPage.MediaWord.cs are not read), or a method
 * that is called through a delegate, is not seen. The pin reads each branch, not what stands BEFORE it: an earlier test of the chain, or a return before
 * the chain, that takes the address of a word is not seen. That, and that the body of each method is the work of before, is the proof
 * scripts/pins-clean1/dispatch-run.mjs --file Spixi/Pages/Settings/SettingsPage.xaml.cs --class SettingsPage, by hand.
 * Deliberate breaks (#802): scripts/pins-clean8/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const SP = stripCode(readFileSync(join(root, 'Spixi/Pages/Settings/SettingsPage.xaml.cs'), 'utf8')).replace(/\s+/g, ' ');
  const count = (t, s) => t.split(s).length - 1;
  const cut = (w) => 'current_url.Substring("' + w + '".Length)';
  const name = (w) => 'downloadNameFromUrl(e.Url, current_url, "' + w + '")';
  /* [the test, the method, its argument in the branch, its parameter] */
  const ROWS = [
    ['current_url.Equals("ixian:dev", StringComparison.Ordinal)', 'openDevPage', '', ''],
    ['current_url.StartsWith("ixian:landtab:", StringComparison.Ordinal)', 'landOnTabThenExit', 'current_url', 'string current_url'],
    ['current_url.Equals("ixian:rating:yes", StringComparison.Ordinal)', 'openStorePage', '', ''],
    ['current_url.StartsWith("ixian:aboutLink:", StringComparison.Ordinal)', 'openAboutLink', 'current_url', 'string current_url'],
    ['current_url.StartsWith("ixian:openDownload:", StringComparison.Ordinal)', 'openDownload', name('ixian:openDownload:'), 'string file_name'],
    ['current_url.StartsWith("ixian:showDownloadInChat:", StringComparison.Ordinal)', 'showDownloadInChat', name('ixian:showDownloadInChat:'), 'string file_name'],
    ['current_url.StartsWith("ixian:deleteDownload:", StringComparison.Ordinal)', 'deleteDownload', name('ixian:deleteDownload:'), 'string file_name'],
    ['current_url.StartsWith("ixian:paymentAuth:", StringComparison.Ordinal)', 'switchPaymentAuth', cut('ixian:paymentAuth:'), 'string status'],
  ];
  const bad = [];
  for (const [test, method, arg, param] of ROWS) {
    const branch = 'if (' + test + ') { ' + method + '(' + arg + '); }';
    if (count(SP, branch) !== 1) bad.push(method + ':branch');
    if (count(SP, 'private void ' + method + '(' + param + ') {') !== 1) bad.push(method + ':declared');
    if ((SP.match(new RegExp('(?<![\\w])' + method + '\\s*\\(', 'g')) || []).length !== 2) bad.push(method + ':calls');   // the declaration and the one call
  }
  ok(bad.length === 0, '★ clean8 c1 SettingsPage: the branch of each of 8 words is its test and one call of its method (nothing, the whole address, the text of the word cut by the length of the same word, or the file name of the same word), and no other place calls the method — failing: ' + JSON.stringify(bad));
}
