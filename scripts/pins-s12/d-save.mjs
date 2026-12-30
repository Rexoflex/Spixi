/* ==== S12 D — ★ #1266 / #1267: the viewer's Save on Windows — the PROBE + the CANDIDATE (C#) ====
 * WALK #1266: on Windows the viewer's Save sent `ixian:savePhoto:<id>` 8× and C# logged and showed nothing (Android
 * works). C# is UNCOMPILED here and MAUI / WinUI-bound: these pins read the source (stripCode — comments out) and pin
 * the touched bodies WHOLE (whitespace-normalised, the S11 g-cs.mjs rule — any one-token edit fails). The pure half
 * (S11MediaRules.savePhotoLine · saveOutcome) is EXECUTED by the C# harness (scripts/csh/S12SaveTests.cs).
 *   PROBE     · onSavePhoto names every exit ONCE — `[P1] savephoto r=parse|nomsg|notfile|nopath|lookup|start|fail`
 *               (noteSavePhoto: dev builds only, a known code only — never the id, the name or a path);
 *   OBSERVED  · each platform's task is observed (observeSavePhoto → r=ok|cancel|fail, an exception's TYPE); re-based (small2): a failure is told to the page (saveFailed);
 *   CANDIDATE · Windows SFileOperations.saveAs: a share-tolerant open (FileShare.ReadWrite | Delete), FileSaver on the
 *               UI thread (marshalled when off it — the BackupPage.xaml.cs:210 shape), a cancel = no toast, a failure =
 *               its TYPE logged + the toast kept, IOException or UnauthorizedAccessException on the open → its TYPE + fail (D2 #46 R1-MINOR-2); `share` keeps its Task<Task<bool>>
 *               shape (the log export) and is true only for SaveOk; the backup calls shareBackup (revfix10, P170).
 * Deliberate breaks: see the S12 D report. */
export default async function (h) {
  const { ok, root, readFileSync, join, stripCode } = h;
  const rd = (p) => readFileSync(join(root, p), 'utf8');
  const bodyOf = (sc, head) => {
    const at = sc.indexOf(head);
    if (at < 0) return '';
    let i = sc.indexOf('{', at + head.length - 1);
    if (i < 0) return '';
    const start = i;
    let depth = 0;
    for (; i < sc.length; i++) {
      const c = sc[i];
      if (c === '"' || c === "'") { for (i++; i < sc.length && sc[i] !== c; i++) { if (sc[i] === '\\') i++; } continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) return sc.slice(start, i + 1); }
    }
    return '';
  };
  const norm = (x) => x.replace(/\s+/g, ' ').trim();
  const whole = (body, expected) => body.length > 0 && norm(body) === norm(expected);
  const count = (t, re) => (t.match(re) || []).length;
  const cs = stripCode(rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'));
  const photos = stripCode(rd('Spixi/Pages/Chat/SingleChatPage.Photos.cs'));
  const win = stripCode(rd('Spixi/Platforms/Windows/SFileOperations.cs'));
  const rules = stripCode(rd('Spixi/Utils/S11MediaRules.cs'));
  const bp = stripCode(rd('Spixi/Pages/Settings/BackupPage.xaml.cs'));
  const r = {};

  /* PROBE — onSavePhoto and what it calls, WHOLE; the same file runs in the harness (scripts/csh/PhotoViewTests.cs) */
  r.onSave = [['private string? photoFile(string hexId, out string name, out string reason)', `{ name = ""; reason = "nomsg"; try { FriendMessage? fm = friend?.getMessage(selectedChannel, Crypto.stringToHash(hexId)); if (fm == null) return null; reason = "notfile"; if (fm.type != FriendMessageType.fileHeader || !(fm.completed || fm.localSender) || !SharedItems.parseFileHeader(fm.message, out name, out _) || !SharedItems.isImageName(name)) return null; reason = "nopath"; return SharedItems.localPathOf(fm); } catch (Exception e) { Logging.warn("savePhoto lookup failed: " + e.GetType().Name); reason = "lookup"; return null; } }`],
    ['private void onSavePhoto(string tail)', `{ string reason = "parse", name = ""; string? path = S11MediaRules.parseSavePhoto(tail, out string hexId) ? photoFile(hexId, out name, out reason) : null; noteSavePhoto(path == null ? reason : "start"); if (path != null) _ = savePhotoTo(path, name); }`],
    ['private async Task savePhotoTo(string path, string name)', `{ string outcome; try { outcome = await SFileOperations.savePhoto(path, name); } catch (OperationCanceledException) { outcome = S11MediaRules.SaveCancel; } catch (Exception e) { Logging.warn("savePhoto failed: " + e.GetType().Name); outcome = S11MediaRules.SaveFail; } noteSavePhoto(outcome); }`],
    ['private void noteSavePhoto(string code)', `{ if (S11MediaRules.saveFailed(code)) Utils.sendUiCommand(this, "savePhotoFailed"); else if (code == S11MediaRules.SaveGallery) Utils.sendUiCommand(this, "photosDone", "save", "1", "0"); if (!P1Perf.enabled) { return; } string? line = S11MediaRules.savePhotoLine(code); if (line != null) { P1Perf.line(line); } }`]]
    .every(([head, want]) => whole(bodyOf(photos, head), want));
  r.observe = count(photos, /SFileOperations\.savePhoto\(/g) === 1 && count(photos, /noteSavePhoto\(/g) === 3 && count(cs + photos, /SFileOperations\.(saveAs|saveFile|share)\(/g) === 0;

  /* CANDIDATE — Windows SFileOperations, WHOLE */
  r.share = whole(bodyOf(win, 'public static async Task<Task<bool>> share(string filepath, string title)'), `{
      string outcome = await saveAs(filepath);
      return Task.FromResult(outcome == S11MediaRules.SaveOk); }`);
  r.saveAs = whole(bodyOf(win, 'public static async Task<string> saveAs(string filepath, bool callerTells = false)')   /* re-based (revfix10, P170): a backup is read whole first and has no toast, its caller tells it */, `{
      try { string fileName = Path.GetFileName(filepath);
        using FileStream fileStream = new FileStream(filepath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        using MemoryStream whole = new MemoryStream(); if (callerTells) { fileStream.CopyTo(whole); whole.Position = 0; } Stream source = callerTells ? whole : fileStream;
        FileSaverResult fileSaverResult = MainThread.IsMainThread
          ? await FileSaver.Default.SaveAsync(fileName, source, CancellationToken.None)
          : await MainThread.InvokeOnMainThreadAsync(async () => await FileSaver.Default.SaveAsync(fileName, source, CancellationToken.None));
        string outcome = S11MediaRules.saveOutcome(fileSaverResult.IsSuccessful, fileSaverResult.Exception is OperationCanceledException);
        if (outcome == S11MediaRules.SaveFail) {
          Logging.warn("share failed: " + (fileSaverResult.Exception?.GetType().Name ?? "none"));
          if (!callerTells) try { await Toast.Make("The file was not saved. Error: " + (fileSaverResult.Exception?.Message ?? "")).Show(CancellationToken.None); }
          catch (Exception e) { Logging.warn("share toast failed: " + e.GetType().Name); } }
        return outcome; }
      catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { Logging.warn("share failed: " + e.GetType().Name); return S11MediaRules.SaveFail; } }`)
    && !/File\.OpenRead\(/.test(win) && !/\.Exception\.Message/.test(win);
  /* re-based (revfix10, P170): the backup takes the three words of saveAs, with no toast */
  r.backup = /public static Task<string> shareBackup\(string filepath, string title\) => saveAs\(filepath, true\);/.test(win) && count(bp, /string outcome = await SFileOperations\.shareBackup\(/g) === 2;
  /* small2: each platform's savePhoto gives its answer; the page has no #if */
  r.photo = win.includes('public static Task<string> savePhoto(string filepath, string name) => saveAs(filepath, true);')
    && ['iOS', 'MacCatalyst'].every((p) => rd('Spixi/Platforms/' + p + '/SFileOperations.cs').includes('public static Task<string> savePhoto(string filepath, string name) => shareWithAnswer(filepath, name);'))
    && rd('Spixi/Platforms/Android/SFileOperations.cs').includes('public static Task<string> savePhoto(string filepath, string name)');
  /* every log line in the touched C# = a fixed text + an exception TYPE (never a message, an id, a name or a path) */
  const logs = [photos,
    bodyOf(win, 'public static async Task<string> saveAs(string filepath, bool callerTells = false)')].join('\n').match(/Logging\.\w+\([^;]*\);/g) || [];
  r.logsTypeOnly = logs.length === 7 && logs.every((l) => l === 'Logging.warn("photos: the ids were refused");' || /^Logging\.warn\("[^"]+" \+ (?:e\.GetType\(\)\.Name|\(fileSaverResult\.Exception\?\.GetType\(\)\.Name \?\? "none"\))\);$/.test(l));

  /* the pure half: whole, and the harness runs it */
  r.rules = whole(bodyOf(rules, 'public static string saveOutcome(bool successful, bool cancelled)'), `{ return successful ? SaveOk : (cancelled ? SaveCancel : SaveFail); }`)
    && whole(bodyOf(rules, 'public static string? savePhotoLine(string? code)'), `{ if (code == null || Array.IndexOf(savePhotoCodes, code) < 0) { return null; } return "savephoto r=" + code; }`)
    /* ★ S12 D2 (#46 R1-NIT-5): the whitelist array is PRIVATE; callers get a read-only wrapper */
    && /private static readonly string\[\] savePhotoCodes = \{ "parse", "nomsg", "notfile", "nopath", "lookup", "start", SaveOk, SaveCancel, SaveFail, SaveGallery \};/.test(rules)
    && /public static readonly IReadOnlyList<string> SavePhotoCodes = Array\.AsReadOnly\(savePhotoCodes\);/.test(rules)
    && !/public static readonly string\[\]/.test(bodyOf(rules, 'public static class S11MediaRules'))
    && /public const string SaveOk = "ok";\s*public const string SaveCancel = "cancel";\s*public const string SaveFail = "fail";/.test(rules);
  r.csh = /<Compile Include="\.\.\/\.\.\/Spixi\/Utils\/S11MediaRules\.cs" \/>/.test(rd('scripts/csh/csh.csproj'))
    && /SingleChatPage\.Photos\.cs" \/>/.test(rd('scripts/csh/csh.csproj')) && /\[TestClass\]\s*public class S12SaveTests/.test(rd('scripts/csh/S12SaveTests.cs'));
  ok(Object.values(r).every((x) => x === true),
    '★ S12 D (#1266 / #1267) Windows Save: onSavePhoto names every exit once (`[P1] savephoto r=parse|nomsg|notfile|nopath|lookup|start|fail`, a known code only); Windows keeps the saveAs task and observes it (r=ok|cancel|fail, an exception TYPE); saveAs opens share-tolerant, runs FileSaver on the UI thread, toasts nothing on a cancel, logs a failure\'s TYPE only; share keeps Task<Task<bool>>, the backup calls shareBackup (bodies WHOLE) — ' + JSON.stringify(r));
}
