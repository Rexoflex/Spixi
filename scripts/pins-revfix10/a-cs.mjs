/* ==== revfix10 a-cs (P170) — "Backed up" only for a file that was written; a new account has no old date; the system backup's list; Android 7
 * SOURCE TEXT, comment-stripped. The rules, the copy, the date and the list run in the C# harness (scripts/csh/RevFix10Tests.cs); the pages run with the real
 * Ixian-Core in scripts/pins-revfix3/flow-run.mjs, by hand. This module holds the call sites that the cloud gates cannot compile:
 *   s1 stamp    — the date is written in one function, called two times: behind "written" and behind the user's yes; the text of a failure is one key; the alert waits for a page, and the wait has an end.
 *   s2 android  — Save of a backup waits for the picker AND the copy: its own request code, the copy's result goes to the waiting save (or, after a restart,
 *                 to the same rule), the document that could not be filled is removed.
 *   s3 others   — Windows: the three words of saveAs, no toast, the whole file read before the saver empties its target; iPhone: unknown; Mac: the end of the choice.
 *   s4 photo    — Save of a photo is the call of before: its own code, its own path, the same copy.
 *   s5 date     — an account that comes onto the device (created, restored, a bare wallet file) starts with no date; the date is read by its account.
 *   s6 list     — iPhone and Mac: the one list, after the app is made (the log of this run and Core's folders are there), no other list.
 *   s7 version  — the lowest Android is 24, one time in the project.
 *   s8 words    — the new key is in all 14 language files; the English equals the text in the code.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name or a second partial is not seen.
 * Deliberate breaks (#802): scripts/pins-revfix10/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j).trim(); };
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ revfix10 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const P = 'Spixi/Platforms/', BP = rd('Spixi/Pages/Settings/BackupPage.xaml.cs'), OA = rd('Spixi/Pages/Launch/LaunchPage.OldAccount.cs'), MA = rd(P + 'Android/MainActivity.cs'),
    AF = rd(P + 'Android/SFileOperations.cs'), WF = rd(P + 'Windows/SFileOperations.cs'), IF = rd(P + 'iOS/SFileOperations.cs'), MF = rd(P + 'MacCatalyst/SFileOperations.cs');

  const decide = cut(BP, 'internal static async Task recordBackupIfSaved(string outcome, string account) {', 'CancellationTokenSource mine');
  row('s1', 'the date is stored behind "written" or a yes, nowhere else', {
    rule: decide === 'internal static async Task recordBackupIfSaved(string outcome, string account) { switch (BackupSaveRules.after(outcome)) { case BackupSaveRules.Then.Stamp: recordBackup(account); return; case BackupSaveRules.Then.Nothing: Logging.info("backup: the share was cancelled - no stamp"); return; case BackupSaveRules.Then.AlertAndForget: forgetDate(); goto case BackupSaveRules.Then.Alert; case BackupSaveRules.Then.Alert: Logging.warn("backup: the file was not saved - no stamp"); alertBackupFailed("settings-backup-notsaved-text", NotSavedText); return; }',
    twoCalls: count(BP, 'recordBackup(') === 3 && BP.includes('if (saved) { recordBackup(account); }'),
    oneWriter: count(BP, 'Preferences.Default.Set(LAST_BACKUP_PREF') === 2 && count(BP, 'Preferences.Default.Set(LAST_BACKUP_PREF, BackupSaveRules.stamp(Clock.getTimestamp(), account));') === 1,
    sameAccount: BP.includes('private static void recordBackup(string account) { try { if (account != openAccount()) { Logging.info("backup: another account is open now - no stamp"); return; } Preferences.Default.Set('),
    atTheTap: count(BP, 'string account = openAccount(); string outcome = await SFileOperations.shareBackup(') === 2 && count(BP, 'await recordBackupIfSaved(outcome, account);') === 2,
    alertWaits: BP.includes('int waited = 0; while (Application.Current?.MainPage == null || (Application.Current as App)?.isAppLockActive == true || SConfirm.isOpen) { if (') && BP.includes('} await Task.Delay(500); waited += 500; } await Application.Current.MainPage.DisplayAlert('),
    alertEnds: BP.includes('private const int AlertWaitMs = 15 * 60 * 1000;') && BP.includes('{ if (waited >= AlertWaitMs) { Logging.warn("backup: the alert was dropped (no page, a lock or a question for too long)"); return; } await Task.Delay(500);'),
  });

  const save = cut(AF, 'private static async Task<string> saveBackup(string filepath, string title) {', 'public static void shareFile('), end = cut(MA, 'private void endBackupSave(int code, bool picked, Android.Net.Uri? uri) {', 'private static long documentSize(');
  row('s2', 'Android: Save of a backup ends with the copy, and the copy\'s result is read', {
    sheet: AF.includes('{ Task<string>? saving = null; bool chosen = await share(filepath, title, () => saving = saveBackup(filepath, title)); return saving != null ? await saving : chosen ? SPIXI.BackupSaveRules.Unknown : SPIXI.S11MediaRules.SaveCancel; }'),
    instead: AF.includes('if (saveInstead != null) saveInstead(); else saveFile(filepath, title); return true; } return false; }'),
    waits: save.includes('int code = SPIXI.BackupSaveRules.begin(wallet ? null : System.IO.File.ReadAllBytes(filepath), out SPIXI.BackupSaveRules.Save save); try { saveFile(filepath, title, code: code); } catch (Exception) { SPIXI.BackupSaveRules.take(code); throw; } return await save.end.Task; }'),
    kind: save.includes('bool wallet = Path.GetFileName(filepath) == SPIXI.Meta.Config.walletFile;'),
    branch: MA.includes('else if (BackupSaveRules.isSave(requestCode)) { endBackupSave(requestCode, resultCode == Result.Ok, intent?.Data); }'),
    cancel: end.includes('BackupSaveRules.Save? save = BackupSaveRules.take(code); if (!picked) { save?.end.TrySetResult(S11MediaRules.SaveCancel); return; }'),
    copy: end.includes('string outcome = BackupSaveRules.copy( () => save?.data ?? (BackupSaveRules.isWalletFile(code) ? File.ReadAllBytes(Path.Combine(SPIXI.Meta.Config.spixiUserFolder, SPIXI.Meta.Config.walletFile)) : null), mode => files!.OpenOutputStream(uri!, mode), () => documentSize(files!, uri!),'),
    removes: end.includes('() => Android.Provider.DocumentsContract.DeleteDocument(files!, uri!), out string why);') && count(MA, 'DeleteDocument(') === 1,
    result: end.includes('if (save != null) save.end.TrySetResult(outcome); else _ = BackupPage.recordBackupIfSaved(outcome, account); }); }') && end.indexOf('string account = BackupPage.openAccount();') > 0 && end.indexOf('string account = BackupPage.openAccount();') < end.indexOf('Task.Run(') && count(end, 'TrySetResult(') === 2,
    codes: rd('Spixi/Utils/BackupSaveRules.cs').includes('private static int made = Random.Shared.Next(Codes / 2);'),
    log: count(end, 'Logging.') === 1 && end.includes('Logging.warn("backup: the file could not be written (" + why + ")");'),
  });

  row('s3', 'Windows, iPhone and Mac answer with the same words', {
    windows: WF.includes('public static Task<string> shareBackup(string filepath, string title) => saveAs(filepath, true);') && WF.includes('if (!callerTells) try'),
    wholeFirst: WF.includes('if (callerTells) { fileStream.CopyTo(whole); whole.Position = 0; } Stream source = callerTells ? whole : fileStream;') && count(WF, 'SaveAsync(fileName, source, CancellationToken.None)') === 2,
    iphone: IF.includes('static async Task<string> shareWithAnswer(string filepath, string title) { await share(filepath, title); return SPIXI.BackupSaveRules.Unknown; }'),   // re-based (small2): the body has a name for its two callers
    twoCallers: [IF, MF].every((t) => t.includes('public static Task<string> shareBackup(string filepath, string title) => shareWithAnswer(filepath, title);')),
    mac: MF.includes('static async Task<string> shareWithAnswer(string filepath, string title) { Task shared = share(filepath, title); await shared; return shared is Task<string> choice ? choice.Result : SPIXI.BackupSaveRules.Unknown; }') && MF.includes('IXICore.Meta.Logging.info(SPIXI.MacSaveRules.logLine(choice, result)); return SPIXI.MacSaveRules.backupAnswer(choice, result); }'),
  });

  row('s4', 'Save of a photo has its own code and its own answer, beside those of a backup', {   // re-based (small2)
    call: count(rd('Spixi/Pages/Chat/SingleChatPage.Photos.cs'), 'outcome = await SFileOperations.savePhoto(path, name);') === 1 && AF.includes('saveFile(filepath, name, SPIXI.S11MediaRules.imageMimeOf(name), end: end); return end.Task;'),
    path: AF.includes('if (code == MainActivity.SaveFileId) MainActivity.SaveFile = (filepath, end);') && (MA.match(/\bSaveFile\b/g) || []).length === 2,
    code: AF.includes('string mimeType = "application/octet-stream", int code = MainActivity.SaveFileId, TaskCompletionSource<string>? end = null)') && MA.includes('public const int SaveFileId = 1001;'),
  });

  const put = cut(OA, 'private static RestoreMoves.Result putInPlace(', 'return moveResult;');
  row('s5', 'a new account starts with no date', {
    create: OA.includes('if (Node.generateWallet(pass)) { BackupPage.forgetDate(); return true; }'),
    replace: put.endsWith('if (moveResult == RestoreMoves.Result.Done) BackupPage.forgetDate();') && count(OA, 'BackupPage.forgetDate()') === 2,
    bareFile: count(rd('Spixi/Pages/Launch/LaunchPage.xaml.cs'), 'File.Move(source_path, target_filepath); BackupPage.forgetDate();') === 1,
    forget: BP.includes('try { Preferences.Default.Remove(LAST_BACKUP_PREF); } catch (Exception ex)'),
    read: BP.includes('public static long lastBackupTimestamp() { try { string stored = Preferences.Default.Get(LAST_BACKUP_PREF, "0"), account = openAccount(); long date = BackupSaveRules.dateOf(stored, account); if (date > 0 && account != "" && !stored.Contains(\' \')) { Preferences.Default.Set(LAST_BACKUP_PREF, BackupSaveRules.stamp(date, account)); } return date; } catch (Exception) { return 0; } }') && BP.includes('return IxianHandler.getWalletList().Count > 0 ? IxianHandler.getWalletStorage().getPrimaryAddress().ToString() : "";'),
  });

  const apple = ['iOS', 'MacCatalyst'].map((p) => cut(rd(P + p + '/AppDelegate.cs'), 'public override bool FinishedLaunching(', 'private void prepareStorage()'));
  row('s6', 'iPhone and Mac leave out the names of the one list', {
    called: apple.every((t) => t.includes('prepareStorage();') && t.endsWith('bool launched = base.FinishedLaunching(app, options); SystemBackupList.applyApple(); return launched; }')),
    one: ['iOS', 'MacCatalyst'].every((p) => !/IsExcludedFromBackup/.test(rd(P + p + '/AppDelegate.cs'))),
    marks: rd('Spixi/Utils/SystemBackupList.cs').includes('apply(SPIXI.Meta.Config.spixiUserFolder, path => { using var url = Foundation.NSUrl.FromFilename(path); return url.SetResource(Foundation.NSUrl.IsExcludedFromBackupKey, Foundation.NSNumber.FromBoolean(true), out Foundation.NSError _); })'),
  });

  const proj = readFileSync(join(root, 'Spixi/Spixi.csproj'), 'utf8');
  row('s7', 'Android 7 (API 24) is the lowest version', {
    number: count(proj, "== 'android'\">24.0</SupportedOSPlatformVersion>") === 1 && !/23\.0<\/Supported/.test(proj),
    alone: !/minSdkVersion|uses-sdk/.test(readFileSync(join(root, P + 'Android/AndroidManifest.xml'), 'utf8')),
  });

  const dir = join(root, 'Spixi/Resources/Raw/lang'), K = 'settings-backup-notsaved-text';
  const val = (t) => [...t.matchAll(new RegExp('^' + K + ' = (.+)$', 'gm'))].map((m) => m[1].trim());
  const texts = readdirSync(dir).filter((f) => /^[a-z]{2}-[a-z]{2}\.txt$/.test(f)).map((f) => val(readFileSync(join(dir, f), 'utf8'))), en = val(readFileSync(join(dir, 'en-us.txt'), 'utf8'))[0];
  row('s8', 'the new text is in every language, and the code says the same', {
    all: texts.length === 14 && texts.every((t) => t.length === 1 && t[0].length > 20 && !t[0].includes('"')) && new Set(texts.map((t) => t[0])).size === 14,
    english: count(BP, 'private const string NotSavedText = "' + en + '";') === 1,
  });
}
