/* revfix14 (P185) — the call sites that the cloud gates cannot compile (SOURCE TEXT, comment-stripped). The rules run in csh (RevFix14Tests.cs), the pages in b-held.mjs.
 *   d1 mute    — the fact "the contact list was loaded" is read before the look-up, and only a contact that is not found in a list that was never loaded asks the stored mute
 *   d2 wipe    — Delete account: the named files after the shutdown; the copies of the wallet file directly after the delete of the wallet file; one call each, in the user folder, the log has the type only
 *   d3 names   — the last account backup has one name in the three places that write, delete and wipe it
 *   d4 words   — the English question before a restore says "the old account", in the language file and in the fallback
 *   d5 seams   — no app code sets the test seam of WipeRest
 * LIMITS (#1735): text, not compiled code: an alias or a helper with another name is not seen. Breaks: breaks.mjs. */
export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8')).replace(/\s+/g, ' ');
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); return ok(bad.length === 0, '★ revfix14 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const NP = rd('Spixi/Meta/SNotificationPrefs.cs'), ST = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), WR = rd('Spixi/Utils/WipeRest.cs'), OA = rd('Spixi/Pages/Launch/LaunchPage.OldAccount.cs');
  row('d1', 'without the contact list the stored mute of the address decides', {
    order: NP.includes('bool listLoaded = FriendList.contactsLoaded; Friend? friend = FriendList.getFriend(sender); if (friend == null && !listLoaded && isContactMuted(sender.ToString())) { return false; } if (friend == null)'),
    once: count(NP.slice(NP.indexOf('public static bool shouldDisplayRawPush(')), 'contactsLoaded') === 1,
  });
  const wipe = ST.slice(ST.indexOf('private void wipeEverything()'), ST.indexOf('private void pushPrivacySwitches()')), at = (s) => wipe.indexOf(s);
  const NAMED = 'WipeRest.namedFiles(Config.spixiUserFolder, Config.walletFile, type => Logging.error("wipe: restore leftover threw: " + type));', COPIES = 'WipeRest.walletCopies(Config.spixiUserFolder, Config.walletFile, type => Logging.error("wipe: a copy of the wallet file threw: " + type));';
  row('d2', 'Delete account takes the files beside the wallet file, and its copies directly after it', {
    named: count(ST, 'WipeRest.namedFiles(') === 1 && at(NAMED) > at('IxianHandler.shutdown();') && at(NAMED) < at('ws.deleteWallet()'),
    copies: count(ST, 'WipeRest.walletCopies(') === 1 && wipe.includes('catch (Exception ex) { Logging.error("wipe: deleteWallet threw: " + ex.GetType().Name); } ' + COPIES + ' try { IxianHandler.wallets.Clear(); }'),
  });
  const NAME = '"spixi.account.backup.ixi"';
  row('d3', 'the last account backup has one name', { writes: count(rd('Spixi/Pages/Settings/BackupPage.xaml.cs'), 'Path.Combine(Config.spixiUserFolder, ' + NAME + ')') === 1, start: count(rd('Spixi/Meta/Node.cs'), NAME) === 1, wipes: count(WR, NAME) === 1 });
  const SAYS = 'If you restore this backup, the old account is put aside and Spixi cannot open it again from here.';
  row('d4', 'the question before a restore names the old account', { file: readFileSync(join(root, 'Spixi/Resources/Raw/lang/en-us.txt'), 'utf8').includes('intro-oldaccount-restore-text = ' + SAYS), fallback: OA.includes('_SL("intro-oldaccount-restore-text") ?? "' + SAYS) });
  row('d5', 'the test seam is set by no app code', { wipe: count(WR, 'beforeDelete') === 3 && !ST.includes('beforeDelete') });
}
