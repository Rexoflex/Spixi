/* ==== revfix3 a-cs — an old account's files, the password change, the backup (SOURCE TEXT; comment-stripped) ====
 * The rules run in the C# harness (scripts/csh/RevFix3Tests.cs); the pages run with the real Ixian-Core in flow-run.mjs, by hand. This module holds the
 * call sites that the cloud gates cannot compile:
 *   r1 create    — the question stands before anything is made: onCreateAccount asks when an old account is on the device, and only the answer yes starts
 *                  the replace, while no wallet is loaded; one wallet is made at a time.
 *   r2 restore   — the backup opens with its password (verifyWallet), THEN the question, THEN the moves; one flag for one staged file, set in one place.
 *   r3 no delete — the new code has no delete of the wallet file: every File.Delete, File.Move, File.Copy and file write of the new code is one of the
 *                  statements below; the copy is flushed and read back.
 *   r4 node      — generateWallet never writes over a file; a staged wallet is read back before it is put in place, and then knows its place; the user hears
 *                  "Nothing was changed" only when it is so.
 *   r5 password  — both hosts read the result of the ONE change; the store write comes after it; no page calls writeWallet itself.
 *   r6 confirm   — the change reads writeWallet's result and opens the file on the disk before it says yes.
 *   r7 backup    — the catch returns false; a missing contacts folder is an empty list; the wallet file's export says a failure too.
 *   r8 folder    — the contacts folder is made in the one way to Home, before Home.
 *   r9 start     — a cut-off replace is taken back before the page shows; a cut-off password change opens with the old password; the copy goes after a success.
 *   r10 kept     — a stash that takes or holds a wallet file is kept, also with the switch S20G off; the wipe takes the side file.
 *   r11 words    — the seven new keys are in all 14 language files; en-us equals the texts in the code; no text sends a locked-out user to Account.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name or a second partial is not seen. The behaviour is the harness's and the flow run's.
 * Deliberate breaks (#802): scripts/pins-revfix3/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j); };
  const inOrder = (t, ...s) => { let at = -1; return s.every((x) => { at = t.indexOf(x, at + 1); return at >= 0; }); };
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ revfix3 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const XP = rd('Spixi/Pages/Launch/LaunchPage.xaml.cs'), OA = rd('Spixi/Pages/Launch/LaunchPage.OldAccount.cs'), LP = XP + ' ' + OA, RM = rd('Spixi/Utils/RestoreMoves.cs'), PC = rd('Spixi/Utils/WalletPassChange.cs'), ND = rd('Spixi/Meta/Node.cs'),
    EP = rd('Spixi/Pages/Settings/EncryptionPassword.xaml.cs'), SP = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), BP = rd('Spixi/Pages/Settings/BackupPage.xaml.cs');
  const OLD = 'S20GRules.oldAccountOnDevice(Config.spixiUserFolder, Config.walletFile)';

  const create = cut(XP, 'public void onCreateAccount(string nick, string pass)', 'private void createAccount('), ask = cut(OA, 'private async void askThenReplace(bool create, Action replace)', 'private void restoreOverOldAccount(');
  row('r1', 'Create asks before anything is made, and only a yes puts the old account aside', {
    asks: OA.includes('private static bool oldAccountOnDevice => ' + OLD + ';') && create.trim().endsWith('if (oldAccountOnDevice) { askThenReplace(true, () => createAccount(nick, pass, true)); return; } createAccount(nick, pass, false); }'),
    twoCalls: count(LP, 'createAccount(nick, pass, ') === 2 && count(LP, 'replaceWithNewAccount(pass, out nothingChanged)') === 1 && count(LP, 'Node.generateWallet(') === 1 && XP.includes('if (makeWallet(replaceOld, pass, out bool nothingChanged)) {'),
    oneAtATime: inOrder(cut(OA, 'private bool makeWallet(', 'private static void putTornFileAside()'), 'lock (walletGate) { if (IxianHandler.getWalletList().Count > 0) return false; if (replaceOld) return replaceWithNewAccount(pass, out nothingChanged); bool clean = !oldAccountOnDevice;', 'if (Node.generateWallet(pass)) { BackupPage.forgetDate(); return true; }', 'if (clean) putTornFileAside(); return false;'),
    onlyYes: inOrder(ask, 'bool yes = false;', 'yes = ask != null && await ask;', 'runFencedVerb(create ? "ixian:create:" : "ixian:restore:", () => { if (yes && IxianHandler.getWalletList().Count == 0) replace(); else Utils.sendUiCommand(this, "removeLoadingOverlay"); });') && count(ask, 'replace()') === 1 && count(ask, 'yes = ') === 2,
    avatar: inOrder(cut(LP, 'public async Task onChangeAvatarAsync(', 'private void showCreateFailed('), 'if (oldAccountOnDevice) { pickedAvatar = image_bytes;', 'return; }', 'new FileStream(file_path'),
  });

  const acc = cut(LP, 'private RestoreOutcome restoreAccountFile(', 'private static bool isPlainRelativeEntry('), bare = cut(XP, 'private bool restoreWalletFile(', 'private void proceed('), sel = cut(LP, 'private async void onSelectFile()', 'private static void applyRestorePrefs(');
  const WIPE = 'if (oldAccountConfirmed) Utils.sendUiCommand(this, "wipeLocalState");';
  row('r2', 'Restore: the backup opens, then the question, then the moves; one question for one staged file; the pages forget the old account', {
    account: inOrder(acc, 'if (!ws.verifyWallet(tmpWalletFile, pass)) {', 'bool replaceOld = oldAccountOnDevice;', 'if (replaceOld && !oldAccountConfirmed) { Directory.Delete(tmpDirectory, true); return RestoreOutcome.AskFirst; }', 'putInPlace(tmpDirectory, replaceOld, out string? moveFail)', WIPE, 'applyRestorePrefs(pass);', 'pushNewAccountPageDefaults();'),
    walletFile: inOrder(bare, 'if (!ws.verifyWallet(source_path, pass)) {', 'if (oldAccountOnDevice) { if (!oldAccountConfirmed) { askThenReplace(false, () => restoreOverOldAccount(pass)); return false; } if (!replaceWithWalletFile(source_path)) { return false; } } else { File.Move(source_path, target_filepath); BackupPage.forgetDate(); }', WIPE, 'applyRestorePrefs(pass);', 'pushNewAccountPageDefaults();'),
    askOnce: count(LP, 'RestoreOutcome.AskFirst') === 2,
    dispatch: LP.includes('case RestoreOutcome.AskFirst: askThenReplace(false, () => restoreOverOldAccount(pass)); return true;'),
    oneFlag: count(LP, 'oldAccountConfirmed = true;') === 1 && LP.includes('private void restoreOverOldAccount(string pass) { oldAccountConfirmed = true;') && count(LP, 'oldAccountConfirmed = false;') === 2 && sel.includes('restoreReplaceConfirmed = false; oldAccountConfirmed = false;'),
    asked: count(LP, 'putInPlace(scratch, true, out fail)') === 1 && count(LP, 'putInPlace(') === 3 && count(LP, 'replaceOldAccount(') === 3 && count(LP, 'RestoreMoves.apply(') === 1 && count(LP, 'RestoreMoves.plan(') === 1,
  });

  const deletes = (t) => [...t.matchAll(/File\.Delete\(((?:[^()]|\([^()]*\))*)\)/g)].map((m) => m[1]).sort().join(' · ');
  const calls = (t) => [...t.matchAll(/File\.(?:Move|Copy|Replace|WriteAll\w+)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g)].map((m) => m[0]).sort().join(' · ');
  row('r3', 'no delete of the wallet file in the code that puts an account aside or changes the password', {
    launch: deletes(LP) === ['source_path', 'source_path', 'strayZip', 'zipPath'].join(' · '),
    moves: deletes(RM) === 'copy · mark · mark' && RM.includes('if (copy != null && (old == null || holds(items[items.Count - 1].dst, old))) File.Delete(copy);'),
    change: deletes(PC) === 'sideFile(walletFile)',
    pages: deletes(EP) === '' && !/deleteWallet\(/.test(LP + EP + RM + PC),
    movesOf: calls(OA) === ['File.Copy(source_path, Path.Combine(scratch, Config.walletFile))', 'File.Move(file, Path.Combine(kept, Config.walletFile))', 'File.WriteAllBytes(Path.Combine(scratch, RestoreMoves.OwnAvatarEntry), pickedAvatar)'].join(' · ')
      && calls(PC) === ['File.Move(side, walletFile, true)', 'File.Move(side, walletFile, true)', 'File.Move(side, walletFile, true)'].join(' · ')
      && calls(RM) === ['File.Move(from, to)', 'File.Move(it.src, it.dst, true)', 'File.WriteAllBytes(Path.Combine(stash, Settled), Array.Empty<byte>())', 'File.WriteAllBytes(absent[absent.Count - 1], Array.Empty<byte>())'].join(' · '),
    copy: RM.includes('byte[] data = File.ReadAllBytes(from); using (var f = new FileStream(to, FileMode.Create, FileAccess.Write)) { f.Write(data, 0, data.Length); f.Flush(true); } if (!holds(to, data)) throw new IOException("the copy is not whole"); return data;')
      && count(RM, 'FileMode.Create') === 1 && RM.includes('new FileStream(file, FileMode.Open, FileAccess.ReadWrite)) f.Flush(true);') && RM.includes('if (last >= 0 && items[last].swap) flushFile(items[last].src);'),
    folders: [...(LP + RM).matchAll(/Directory\.Delete\(([\w.]+)/g)].every((m) => ['tmpDirectory', 'scratch', 'stashDir', 'it.dst'].includes(m[1])) && count(RM, 'Directory.Delete(it.dst, false)') === 1 && count(RM, 'Directory.Delete(it.dst') === 1,
  });

  const g1 = cut(ND, 'static public bool generateWallet(string pass) {', 'static public void connectToNetwork()'), g2 = cut(OA, 'private bool replaceWithNewAccount(', 'private bool replaceWithWalletFile('), over = cut(OA, 'private static bool replaceOldAccount(', 'private bool replaceWithNewAccount(');
  row('r4', 'a new wallet is never written over a wallet file', {
    refuses: g1.includes('if (IxianHandler.getWalletList().Count == 0 && !' + OLD + ') { WalletStorage ws') && count(ND, 'ws.generateWallet(') === 1,
    readBack: inOrder(g2, 'new StagedWallet(Path.Combine(scratch, Config.walletFile))', 'return wallet.generateWallet(pass) && new WalletStorage(wallet.filename).verifyWallet(wallet.filename, pass);', 'return done && wallet!.installedAt('),
    thenMoves: over.includes('done = fill(scratch) && putInPlace(scratch, true, out fail) == RestoreMoves.Result.Done;') && over.includes('nothingChanged = !done && !rollbackIncomplete(fail) && !RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashFolder, Config.walletFile);'),
    scratch: over.includes('if (Directory.Exists(scratch)) Directory.Delete(scratch, true); Directory.CreateDirectory(scratch);') && over.includes('try { Directory.Delete(scratch, true); } catch (Exception) { } if (!done)'),
    installed: OA.includes('public bool installedAt(string file) { filename = file; try { backup(); }') && OA.includes('return IxianHandler.addWallet(this); }'),
    picked: g2.includes('if (pickedAvatar != null) File.WriteAllBytes('),
    says: OA.includes('nothingChanged ? SpixiLocalization._SL("intro-oldaccount-failed-text") ?? OldAccountStays : SpixiLocalization._SL("intro-restore-file-writeerror-text")') && OA.includes('out bool nothingChanged)) { try { File.Delete(source_path); } catch (Exception) { } return true; } tellNotRestored(nothingChanged); return false; }')
      && XP.includes('nothingChanged ? SpixiLocalization._SL("intro-oldaccount-failed-text") ?? OldAccountStays : SpixiLocalization._SL("intro-new-walleterror-text")') && XP.includes('showCreateFailed(nothingChanged);'),
    released: OA.includes('oldAccountConfirmed = true; if (!onRestore(pass)) Utils.sendUiCommand(this, "removeLoadingOverlay"); }'),
  });

  const host = (t, end) => cut(t, 'StartsWith("ixian:changepass:"', end), sHost = host(SP, 'Equals("ixian:backup"'), eHost = host(EP, 'internal static bool changeWalletPassword('), change = cut(EP, 'internal static bool changeWalletPassword(', 'protected override bool OnBackButtonPressed()');
  row('r5', 'both hosts read the result of the one password change, and only a yes moves the stored password', {
    settings: sHost.includes('if (!EncryptionPassword.changeWalletPassword(split_url[1], split_url[2])) { encResult = "2"; } else { WalletPassStore.write(split_url[2]); encResult = "1"; }') && count(sHost, 'WalletPassStore.write(') === 1,
    page: eHost.includes('current_ok = true; if (changeWalletPassword(split_url[1], split_url[2])) { WalletPassStore.write(split_url[2]); pass_changed = true; }') && count(eHost, 'WalletPassStore.write(') === 1,
    pageSays: inOrder(eHost, 'if (pass_changed)', 'else if (current_ok)', '_SL("settings-encryption-notchanged-text")', 'else {', '_SL("settings-encryption-invalidpassword-current-text")'),
    noOther: count(SP + EP + LP + BP, 'writeWallet') === 1 && change.includes('WalletPassChange.run(wallet.filename, oldPass, newPass, wallet.writeWallet, (file, pass) => new WalletStorage(file).verifyWallet(file, pass), out string? why)'),
    log: count(change, 'Logging.') === 1 && !/Logging\.\w+\([^;]*(oldPass|newPass|filename)/.test(change),
  });

  const run = cut(PC, 'public static bool run(', 'public static bool takeBack(');
  row('r6', 'the password change is confirmed from the disk', {
    copyFirst: run.indexOf('RestoreMoves.copyWhole(walletFile, side);') > 0 && run.indexOf('RestoreMoves.copyWhole(walletFile, side);') < run.indexOf('write(newPass)') && run.includes('catch (Exception) { drop(walletFile); throw; }'),
    resultRead: run.includes('if (!write(newPass)) why = "write"; else if (!tryOpen(opens, walletFile, newPass)) why = "check"; else RestoreMoves.flushFile(walletFile);'),
    yes: run.includes('if (why == null) { drop(walletFile); return true; }') && count(run, 'return true;') === 1,
    back: inOrder(run, 'try { write(oldPass); } catch (Exception) { }', 'GC.Collect(); GC.WaitForPendingFinalizers();', 'File.Move(side, walletFile, true); return false;'),
  });

  const backup = cut(BP, 'public static async Task<BackupResult> backupAccount()', 'protected override void OnDisappearing()'), exp = cut(BP, 'public static async Task backupWallet()', 'public static async Task<BackupResult> backupAccount()');
  row('r7', 'a backup that failed says so, and no contacts folder is no failure', {
    /* re-based (clean8): backupAccount answers one of three words in place of true / false and the flag backupThrew; the rule is the same: an exception is no backup, and its alert has its own text */
    catchFalse: backup.includes('catch (Exception ex) { Logging.error("Exception backing up account: " + ex.ToString()); return BackupResult.Failed; } return BackupResult.Made; }') && count(backup, 'return BackupResult.Made;') === 1,
    text: inOrder(BP, 'public static void alertBackupNotMade(SpixiContentPage page, BackupResult result)', 'result == BackupResult.Failed ? SpixiLocalization._SL("settings-backup-failed-text") ?? BackupFailedText : SpixiLocalization._SL("settings-backup-refused-text")') && !BP.includes('backupThrew') && count(backup, 'return BackupResult.Failed;') === 1 && count(backup, 'return BackupResult.Refused;') === 1,
    folder: backup.includes('Directory.Exists(root_path) ? Directory.GetDirectories(root_path) : Array.Empty<string>()') && !backup.includes('EnumerateDirectories'),
    walletFile: inOrder(exp, 'catch (Exception ex)', 'alertBackupFailed("settings-backup-failed-text", BackupFailedText); } }', 'private static void alertBackupFailed(string key, string english)', 'MainPage.DisplayAlert(SpixiLocalization._SL("settings-backup-refused-title")', '_SL(key) ?? english'),   // re-based (revfix10, P170): the alert takes its text
  });

  const home = cut(LP, 'private void goHome() {', 'removePage(this);');
  row('r8', 'the contacts folder is made in the one way to Home', {
    before: inOrder(home, 'Directory.CreateDirectory(Path.Combine(Config.spixiUserFolder, "Acc"));', 'HomePage.Instance(true)'),
    oneWay: count(LP, 'HomePage.Instance(') === 1 && count(LP, 'goHome();') === 5,
  });

  const ctor = cut(XP, 'public LaunchPage(string bootView)', 'private void loadIntro()'), proceed = cut(XP, 'private void proceed(string pass)', 'private void goHome()');
  row('r9', 'what a stopped run left is put right at the next start', {
    undo: inOrder(ctor, 'takeBackCutOffReplace();', 'loadIntro();') && OA.includes('if (IxianHandler.getWalletList().Count == 0 && RestoreMoves.undoInterrupted(Config.spixiUserFolder, stashFolder, IxianHandler.localStorage.getOwnAvatarPath(false), Config.walletFile))'),
    takeBack: inOrder(proceed, 'takeBackCutOffReplace();', 'bool wallet_decrypted = Node.loadWallet(pass) || (WalletPassChange.takeBack(walletPath, pass, (file, p) => new WalletStorage(file).verifyWallet(file, p)) && Node.loadWallet(pass));', 'if (wallet_decrypted == false)', 'WalletPassChange.drop(walletPath); WalletPassStore.write(pass);') && count(LP, 'WalletPassChange.drop(') === 1,
  });

  const put = OA.slice(OA.indexOf('private static RestoreMoves.Result putInPlace('));
  row('r10', 'the old account is kept, whatever the switch says, and Delete account takes all of it', {
    keep: inOrder(put, 'RestoreMoves.undoInterrupted(', 'if (RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashDir, Config.walletFile)) { moveFail = RestoreMoves.RollbackIncomplete; return RestoreMoves.Result.Failed; }', 'bool keepPrev = SpixiFlags.S20G || replaceOld || File.Exists(Path.Combine(stashDir, Config.walletFile));', 'RestoreMoves.apply(moves, stashDir, keepPrev, out moveFail)', 'if (moveResult == RestoreMoves.Result.Done) keepPreviousContacts(stashDir);'),
    belt: RM.includes('foreach (var it in items) keepStash |= it.swap;'),
    order: inOrder(cut(RM, 'public static Result apply(IReadOnlyList<Item> items, string stashDir, bool keepStash', 'public static bool undoInterrupted('), 'old = copyWhole(items[last].dst, copy);', 'for (int i = 0;', 'if (i == last && copy != null) { File.Move(it.src, it.dst, true); settle(stashDir); continue; }', 'File.WriteAllBytes(absent[absent.Count - 1], Array.Empty<byte>());', 'movePath(it.src, it.dst, it.dir);'),
    wipe: SP.includes('WipeRest.namedFiles(Config.spixiUserFolder, Config.walletFile,') && rd('Spixi/Utils/WipeRest.cs').includes('walletFile + ".tmp.zip", WalletPassChange.sideFile(walletFile) }'),   // re-based (revfix14): the list stands in WipeRest
  });

  const dir = join(root, 'Spixi/Resources/Raw/lang'), raw = LP + ' ' + BP + ' ' + EP;
  const val = (t, k) => ((t.match(new RegExp('^' + k + ' = (.+)$', 'm')) || [])[1] || '').trim();
  const KEYS = ['intro-oldaccount-title', 'intro-oldaccount-create-text', 'intro-oldaccount-create-confirm', 'intro-oldaccount-restore-text', 'intro-oldaccount-failed-text', 'settings-encryption-notchanged-text', 'settings-backup-failed-text'];
  const texts = readdirSync(dir).filter((f) => /^[a-z]{2}-[a-z]{2}\.txt$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8')), en = readFileSync(join(dir, 'en-us.txt'), 'utf8');
  const fallback = (k) => raw.includes('_SL("' + k + '") ?? "' + val(en, k) + '"') || (raw.includes('_SL("' + k + '") ??') && raw.includes('= "' + val(en, k) + '";'));
  row('r11', 'the new texts are in every language, and the code says the same', {
    all: texts.length === 14 && texts.every((t) => KEYS.every((k) => val(t, k).length > 2 && !val(t, k).includes('"'))),
    translated: texts.filter((t) => t !== en).every((t) => KEYS.every((k) => val(t, k) !== val(en, k))),
    english: KEYS.every((k) => val(en, k) && fallback(k)),
    noDeadEnd: count(LP, '_SL("intro-restore-walletexists-text")') === 1 && LP.indexOf('_SL("intro-restore-walletexists-text")') < LP.indexOf('string password = split[1];'),
  });
}
