/* ==== mediagate2 a-cs — C# gives its copy of "Load pictures and GIFs" to the Settings page and tells the open chat pages a change ====
 * SOURCE PIN (#1735) — LIMITS: SettingsPage.xaml.cs, SettingsPage.MediaWord.cs and SingleChatPage.MediaWord.cs are MAUI-bound
 * and UNCOMPILED here (csh compiles Spixi/Utils/SpixiFlags.cs and Spixi/Meta/SAutoDownload.cs: MediaWordTests runs the real
 * MediaWordFlags.read / of / flagsLine / settingsWord / resendWord, MediaAutoFlags.capWord, and the reader
 * SAutoDownload.loadPicturesRead with the old getter and setter over an absent, a stored and a throwing store). The keys hold the comment-stripped TEXT with whitespace collapsed, not
 * bindings: a shadow member or type of the same name, a `#define`, a csproj `Compile Remove`, reflection, an overload picked
 * by the compiler, a word built from pieces, or a call reached through another member is not seen (the diff review and the
 * Windows compile hold those). k2 `reader` holds the reader's text; its behaviour is run in csh. k1's line limits are upper limits (the two page files may shrink). k3's `docField` holds
 * the text between two statements of onLoad, not the thread the page runs on. k6 holds the call's PLACE in onRepresentedNative,
 * the text before it and the body of resendSettingsWord; it cannot prove that the two calls before it return (an exception
 * thrown by BackupPage.pushBackupStatus or pushIgnoredRequests leaves the method before the call — the base class catches it
 * and logs its type — and is not seen in text), nor that the base class runs onRepresentedNative on every re-present of the
 * parked page, that the push reaches a loaded document, or its order at run time against a pick the user makes (not walked: no walk route changes the copy while Account is parked;
 * the WebView order is the BE review's). k4 walks Spixi/**.cs; it sees the shapes
 * `SAutoDownload.loadPictures =`, `onMediaWordChanged`, `MediaWordFlags.<name>` and the two key literals only. What the two
 * shells do with the word is pins a-settings and a-chat; the VALUE of the copy at run time is the walk's.
 *   k1 two lines  — SettingsPage.xaml.cs: in onLoad the statement before the ONE setCaps push of the page is
 *                   `caps += mediaWordCap();`, after the dev cap and before `HomePage.pushWhatsNewTo(this);`; the
 *                   `ixian:photoAutoDl:` branch stores the setting and calls `writeLoadPictures(autoDlPictures);` in place of
 *                   the direct write; each name once; no direct write of the copy is left; the file has at most 2,286 lines.
 *   k2 Settings partial — the whole code text of SettingsPage.MediaWord.cs: mediaWordCap is
 *                   MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, the copy as read); resendSettingsWord sends
 *                   `mediaWordCap()` alone on "setCaps" only when it is not "", in try / catch, its catch logging the
 *                   exception TYPE only (the ONE log call and the ONE push of the file); writeLoadPictures reads the
 *                   copy, writes it, reads it BACK, computes the ONE word MediaWordFlags.resendWord(Resend, before, after,
 *                   AutoWord) and gives that word to every chat page only when it is not ""; both read the copy through
 *                   SAutoDownload.loadPicturesRead only (the old getter is named once, as the write's target); no
 *                   preference and no file in it, no other push and no other log. The reader: SAutoDownload.loadPicturesRead is a getter that returns
 *                   `Preferences.Default.Get(KEY_LOAD_PICTURES, true)` and, in its catch, logs the exception TYPE only and
 *                   returns null (an unknown copy), declared once, KEY_LOAD_PICTURES = "photoAutoDlLoadPictures".
 *   k3 chat partial — the whole code text of SingleChatPage.MediaWord.cs: onMediaWordChanged(string word) sends the word it
 *                   is given on "setCaps" only for a live page with a conversation whose document field is set and a word
 *                   that is not ""; it reads no copy and names no switch; inside try / catch; the catch logs the exception
 *                   TYPE only.
 *                   SingleChatPage.xaml.cs names none of it and has at most 10,685 lines; its onLoad is not async, sets
 *                   `selfAvatarDoc = true;` once, before its setCaps push, with no `await` between; no other statement of
 *                   Spixi/ assigns the field.
 *   k4 one door   — over every C# file of Spixi/: onMediaWordChanged is named in the two partials only (declared once,
 *                   called once; the chat partial's two hits are its declaration and the text of its own failure log); the switches MediaWordFlags.SettingsWord / .Resend are read in the Settings partial only,
 *                   once each; MediaWordFlags and its two key literals are named only in SpixiFlags.cs, the Settings partial
 *                   and the Developer rows' two files (SwitchRowRules.cs, DevPage.xaml.cs, DevPage.Dev.cs, when they exist); the copy is
 *                   assigned only in LaunchPage.xaml.cs and the Settings partial, once each; the Settings partial and the
 *                   chat partial hold exactly one "setCaps" literal each (the Settings one inside resendSettingsWord).
 *   k5 block      — the MediaWordFlags class follows MediaAutoFlags directly: its two keys; read() makes three reads
 *                   (devMode, each key with the default 1) and a throwing store gives 3 (both ON); of() goes through
 *                   S16PassRules.effectiveFlag for each bit; settingsWord is `MediaAutoFlags.capWord(switchOn, copy == true)`
 *                   and resendWord is `resendOn && (before == null || before != after) ? MediaAutoFlags.capWord(autoWordOn,
 *                   after == true) : ""` over `bool?` reads (an unknown copy is Off); ONE log call (`Logging.info(flagsLine(state))`), fixed
 *                   words and two bits; no preference write, no file, no push. csh.csproj compiles the real SpixiFlags.cs
 *                   and the real SAutoDownload.cs, and MediaWordTests.cs (read through the same comment strip as every
 *                   other key: a `// [TestMethod]` is not counted, break k5g) holds ≥ 22 tests (the count of review round 2) and calls
 *                   both word rules, the reader, the old getter and the setter; the five tests of the real
 *                   SAutoDownload.cs stand BY NAME, once each, each under its [TestMethod]:
 *                   reader_a_throwing_store_is_unknown, old_getter_a_throwing_store_is_on_inherited, reader_absent_is_on,
 *                   reader_stored_value, setter_stores_the_value (a renamed or dropped one is red here, not only in the
 *                   count; that each test asserts what its name says is the test's own text and csh's run).
 *   k6 re-present — SettingsPage.xaml.cs: onRepresentedNative (its body found by brace matching) calls
 *                   `resendSettingsWord();` once, on the line of `pushIgnoredRequests();`; over every C# file of Spixi/ the
 *                   name stands only in the page (that one call) and the partial (its declaration and the text of its own
 *                   failure log): no other caller, so onLoad does not send it twice; the method's one assignment of the word
 *                   is `string word = mediaWordCap();` and its one push is `if (word.Length > 0) Utils.sendUiCommand(this,
 *                   "setCaps", word);` (nothing with the switch OFF); the page still holds ONE `mediaWordCap(` and ONE
 *                   "setCaps" (k1 sendOnce); `prefix` — the body's text from its `{` to the call is exactly
 *                   `{ BackupPage.pushBackupStatus(this); exitLatchTick = 0; pushIgnoredRequests(); resendSettingsWord();`
 *                   and `noExit` — no `return`, `throw` or `goto` stands in that span (a statement that leaves the method
 *                   before the call is red). `noExit` is a belt behind `prefix`: `prefix` fixes the whole span, so
 *                   `noExit` cannot be red while `prefix` is green; it is kept so that a re-based `prefix` keeps the rule.
 * DELIBERATE BREAKS (#802): scripts/pins-mediagate2/breaks-a.mjs — k1a–b, k2a–g, k3a–e, k4a–b, k5a–g, k6a–e (and p6w for
 * pins-mediagate/b-page), one edit each in a full copy of the tree.
 * Re-based for the fail-closed word (2026-12-06, after a look at the diff of the two partials, SAutoDownload.cs and the
 * MediaWordFlags block): k2 / k3 / k5 hold the new text, k2 also holds the reader; every rule above is kept.
 * Re-based for the re-present (2026-12-06, review round 2, after a look at the diff of the two Settings files and SAutoDownload.cs:
 * the partial gains resendSettingsWord, the page's onRepresentedNative line gains its call, the reader is reformatted): k2 `whole`
 * holds the new text, `quiet` is split into `quiet` (no preference, file or other push) / `oneLog` / `onePush` (the only value
 * sent is the fixed word, the only log value a TYPE), k4 `pushes` counts the one "setCaps" of the partial inside the new method;
 * the rule is unchanged; k6 is new. */
import { norm, bodyOf, exprOf } from '../pins-imgurl/b-page.mjs';

export const SP_F = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', SPW_F = 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs';
export const SCP_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SCW_F = 'Spixi/Pages/Chat/SingleChatPage.MediaWord.cs';
export const FLAGS_F = 'Spixi/Utils/SpixiFlags.cs', LAUNCH_F = 'Spixi/Pages/Launch/LaunchPage.xaml.cs', SAD_F = 'Spixi/Meta/SAutoDownload.cs';
const DEV_FILES = ['Spixi/Pages/Dev/DevPage.xaml.cs', 'Spixi/Pages/Dev/DevPage.Dev.cs', 'Spixi/Utils/SwitchRowRules.cs'];   // the Developer rows may name the keys
const SP_MAX = 2286, SCP_MAX = 10685;

const SEND = 'caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);';
const VERB = 'else if (current_url.StartsWith("ixian:photoAutoDl:", StringComparison.Ordinal)) { if (S11ChatRules.parseAutoDownloadVerb(current_url.Substring("ixian:photoAutoDl:".Length), out string autoDl, out bool autoDlPictures)) '
  + '{ SAutoDownload.setting = autoDl; writeLoadPictures(autoDlPictures); } Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting); }';
const CAP_SIG = 'private static string mediaWordCap()', CAP_EXPR = '=> MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);';
const WRITE_SIG = 'private static void writeLoadPictures(bool value)';
const WRITE_BODY = '{ bool? before = SAutoDownload.loadPicturesRead; SAutoDownload.loadPictures = value; '
  + 'string word = MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPicturesRead, MediaAutoFlags.AutoWord); '
  + 'if (word.Length > 0) foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged(word); }';
const READER_SIG = 'public static bool? loadPicturesRead';
const READER_BODY = '{ get { try { return Preferences.Default.Get(KEY_LOAD_PICTURES, true); } '
  + 'catch (Exception e) { Logging.error("SAutoDownload.loadPicturesRead get failed: " + e.GetType().Name); return null; } } }';
const RESEND_SIG = 'private void resendSettingsWord()';
const RESEND_BODY = '{ try { string word = mediaWordCap(); if (word.Length > 0) Utils.sendUiCommand(this, "setCaps", word); } '
  + 'catch (System.Exception e) { IXICore.Meta.Logging.warn("resendSettingsWord failed: " + e.GetType().Name); } }';
const SPW_TEXT = 'using SPIXI.Meta; namespace SPIXI; public partial class SettingsPage { ' + CAP_SIG + ' ' + CAP_EXPR + ' ' + RESEND_SIG + ' ' + RESEND_BODY + ' ' + WRITE_SIG + ' ' + WRITE_BODY + ' }';
const REP_SIG = 'protected internal override void onRepresentedNative()', REP_CALL = 'pushIgnoredRequests(); resendSettingsWord();';
const REP_HEAD = '{ BackupPage.pushBackupStatus(this); exitLatchTick = 0; ' + REP_CALL;
const HEAR_SIG = 'public void onMediaWordChanged(string word)';
const HEAR_BODY = '{ try { '
  + 'if (!isDisposed && friend != null && selfAvatarDoc && word.Length > 0) Utils.sendUiCommand(this, "setCaps", word); } '
  + 'catch (System.Exception e) { IXICore.Meta.Logging.warn("onMediaWordChanged failed: " + e.GetType().Name); } }';
const SCW_TEXT = 'namespace SPIXI; public partial class SingleChatPage { ' + HEAR_SIG + ' ' + HEAR_BODY + ' }';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  const rd = (f) => stripCode(raw(f));
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const lines = (f) => raw(f).split('\n').length - 1;   // the count of line ends, as `wc -l` gives it
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const T = '★ mediagate2';
  const SP = rd(SP_F), SPW = rd(SPW_F), SCP = rd(SCP_F), SCW = rd(SCW_F), FLAGS = rd(FLAGS_F), SAD = rd(SAD_F);
  const nSP = norm(SP), nSPW = norm(SPW), nSCW = norm(SCW);
  const WRITE = /SAutoDownload\s*\.\s*loadPictures\s*=(?!=)/g;

  /* ── k1 · the two edited lines of the Settings page ── */
  const spLoad = norm(bodyOf(SP, 'private void onLoad()'));
  const k1 = {
    send: count(spLoad, 'caps += ",dev"; } ' + SEND + ' HomePage.pushWhatsNewTo(this);') === 1,
    sendOnce: count(nSP, 'mediaWordCap(') === 1 && count(nSP, '"setCaps"') === 1,
    verb: count(nSP, VERB) === 1,
    writeOnce: count(nSP, 'writeLoadPictures(') === 1,
    noDirectWrite: count(SP, WRITE) === 0,
    lines: lines(SP_F) > 0 && lines(SP_F) <= SP_MAX,
  };
  ok(F(k1).length === 0, T + ' k1 two lines: in SettingsPage.onLoad the statement before the ONE setCaps push is `caps += mediaWordCap();` (after the dev cap, before HomePage.pushWhatsNewTo); the ixian:photoAutoDl: branch calls `writeLoadPictures(autoDlPictures);` in place of the direct write; each name once, no direct write of the copy left, the file has at most ' + SP_MAX + ' lines (now ' + lines(SP_F) + ') — failing: ' + JSON.stringify(F(k1)));

  /* ── k2 · the Settings partial ── */
  const OLD_GET = /\bSAutoDownload\s*\.\s*loadPictures\b(?!\s*=(?!=))/g, READ = /\bSAutoDownload\s*\.\s*loadPicturesRead\b/g;
  const capX = exprOf(SPW, CAP_SIG), writeB = bodyOf(SPW, WRITE_SIG), resendB = bodyOf(SPW, RESEND_SIG);
  const k2 = {
    cap: norm(capX) === CAP_EXPR,
    write: norm(writeB) === WRITE_BODY,
    resend: norm(resendB) === RESEND_BODY,
    whole: nSPW === SPW_TEXT,
    capReader: capX.length > 0 && count(capX, READ) === 1 && count(capX, OLD_GET) === 0,
    writeReader: writeB.length > 0 && count(writeB, READ) === 2 && count(writeB, OLD_GET) === 0 && count(writeB, WRITE) === 1,
    /* the reader's name stands twice in SAutoDownload.cs: its declaration and the text of its own failure log */
    reader: norm(bodyOf(SAD, READER_SIG)) === READER_BODY && count(SAD, /\bstatic\s+bool\s*\?\s*loadPicturesRead\b/g) === 1 && count(SAD, /\bloadPicturesRead\b/g) === 2
      && count(SAD, 'private const string KEY_LOAD_PICTURES = "photoAutoDlLoadPictures";') === 1,
    quiet: SPW.length > 0 && !/\bPreferences\b|sendBuiltCommand|executeUiCommand|\bFile\b|\bDirectory\b/.test(SPW),
    /* the ONE log call of the file: in resendSettingsWord's catch, a fixed text and the exception TYPE */
    oneLog: count(SPW, /\bLogging\b/g) === 1 && count(resendB, 'IXICore.Meta.Logging.warn("resendSettingsWord failed: " + e.GetType().Name);') === 1
      && !/\.\s*(?:Message|ToString|StackTrace|InnerException)\b|\+\s*e\s*[);]/.test(SPW),
    /* the ONE push of the file: the fixed word, inside resendSettingsWord */
    onePush: count(SPW, /\bsendUiCommand\b/g) === 1 && count(resendB, 'Utils.sendUiCommand(this, "setCaps", word);') === 1,
  };
  ok(F(k2).length === 0, T + ' k2 Settings partial: SettingsPage.MediaWord.cs is exactly mediaWordCap (MediaWordFlags.settingsWord of the switch SettingsWord and the copy), resendSettingsWord (mediaWordCap() alone on "setCaps" only when it is not "", the catch logging the exception TYPE: the file\'s one push and one log) and writeLoadPictures (read the copy, write it, read it back, compute the ONE word MediaWordFlags.resendWord(Resend, before, after, AutoWord) and give it to each chat page only when it is not ""); both read the copy through SAutoDownload.loadPicturesRead only; no preference or file; the reader returns Preferences.Default.Get(KEY_LOAD_PICTURES, true) and, in its catch, logs the exception TYPE and returns null — failing: ' + JSON.stringify(F(k2)));

  /* ── k3 · the chat partial, and the page it leaves alone ── */
  const scLoad = bodyOf(SCP, 'private void onLoad()');
  const docAt = scLoad.indexOf('selfAvatarDoc = true;'), pushAt = scLoad.indexOf('Utils.sendUiCommand(this, "setCaps", caps);');
  const k3 = {
    hear: norm(bodyOf(SCW, HEAR_SIG)) === HEAR_BODY,
    whole: nSCW === SCW_TEXT,
    noRead: SCW.length > 0 && !/\bSAutoDownload\b|\bMediaAutoFlags\b|\bMediaWordFlags\b|\bPreferences\b/.test(SCW),
    typeOnly: count(SCW, /\bLogging\s*\./g) === 1 && !/e\s*\.\s*(?:Message|ToString|StackTrace)|\+\s*e\s*[);]/.test(SCW),
    onePush: count(SCW, '"setCaps"') === 1 && count(SCW, /sendUiCommand|sendBuiltCommand/g) === 1,
    pageUntouched: !/onMediaWordChanged|MediaWordFlags/.test(SCP) && lines(SCP_F) > 0 && lines(SCP_F) <= SCP_MAX,
    docField: count(SCP, 'private void onLoad()') === 1 && !/async\s+void\s+onLoad\s*\(/.test(SCP) && count(scLoad, 'selfAvatarDoc = true;') === 1
      && docAt > 0 && pushAt > docAt && !/\bawait\b/.test(scLoad.slice(docAt, pushAt)),
  };
  ok(F(k3).length === 0, T + ' k3 chat partial: SingleChatPage.MediaWord.cs is exactly onMediaWordChanged(string word) — the word it is given (it reads no copy, names no switch) on "setCaps" only for a live page with a conversation, a set document field and a word that is not "", in try / catch, the catch logging the exception TYPE only; SingleChatPage.xaml.cs names none of it (at most ' + SCP_MAX + ' lines, now ' + lines(SCP_F) + '), and its onLoad (not async) sets selfAvatarDoc once, before its setCaps push, with no await between — failing: ' + JSON.stringify(F(k3)));

  /* ── k4 · one door ── */
  const csAll = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csAll.push(p); } };
  walk('Spixi');
  const code = Object.fromEntries(csAll.map((f) => [f, rd(f)]));
  const filesWith = (re) => csAll.filter((f) => re.test(code[f])).sort();
  const total = (re) => csAll.reduce((n, f) => n + count(code[f], re), 0);
  const hearers = filesWith(/\bonMediaWordChanged\b/), namers = filesWith(/\bMediaWordFlags\b/);
  const keyFiles = filesWith(/"flagMediaSettingsWord"|"flagMediaWordResend"/);
  const switchReaders = filesWith(/\bMediaWordFlags\s*\.\s*(?:SettingsWord|Resend)\b(?!Key)/).filter((f) => f !== FLAGS_F);
  const writers = filesWith(/SAutoDownload\s*\.\s*loadPictures\s*=(?!=)/), fieldWrites = total(/\bselfAvatarDoc\s*=(?!=)/g);
  const allowed = [FLAGS_F, SPW_F, ...DEV_FILES];
  const k4 = {
    /* the chat partial's two hits: the declaration and the text of its own failure log ("onMediaWordChanged failed: ") */
    hearers: same(hearers, [SCW_F, SPW_F].sort()) && count(SCW, /\bonMediaWordChanged\b/g) === 2 && count(SPW, /\bonMediaWordChanged\b/g) === 1,
    switches: same(switchReaders, [SPW_F]) && count(SPW, /\bMediaWordFlags\s*\.\s*SettingsWord\b(?!Key)/g) === 1 && count(SPW, /\bMediaWordFlags\s*\.\s*Resend\b(?!Key)/g) === 1,
    namers: namers.includes(FLAGS_F) && namers.includes(SPW_F) && namers.every((f) => allowed.includes(f)),
    keys: keyFiles.includes(FLAGS_F) && keyFiles.every((f) => f === FLAGS_F || DEV_FILES.includes(f)) && count(FLAGS, '"flagMediaSettingsWord"') === 1 && count(FLAGS, '"flagMediaWordResend"') === 1,
    copyWriters: same(writers, [LAUNCH_F, SPW_F].sort()) && total(WRITE) === 2,
    pushes: count(SPW, '"setCaps"') === 1 && count(resendB, '"setCaps"') === 1 && count(SCW, '"setCaps"') === 1,
    docFieldWrites: fieldWrites === 2 && count(SCP, /\bselfAvatarDoc\s*=(?!=)/g) === 2 && /private bool selfAvatarDoc = false;/.test(SCP),
  };
  ok(F(k4).length === 0, T + ' k4 one door: over ' + csAll.length + ' C# files of Spixi/ — onMediaWordChanged is declared in the chat partial and called in the Settings partial only; the two switches are read in the Settings partial only, once each; MediaWordFlags and its key literals are named only in SpixiFlags.cs, the Settings partial and the Developer rows\' files; the copy is assigned only by LaunchPage and the Settings partial (once each); the Settings partial holds one "setCaps" (inside resendSettingsWord) and the chat partial one; selfAvatarDoc is assigned only by its declaration (false) and onLoad (true) — failing: ' + JSON.stringify(F(k4))
    + ' ' + JSON.stringify({ hearers, namers, keyFiles, switchReaders, writers, fieldWrites }));

  /* ── k5 · the block ── */
  const block = bodyOf(FLAGS, 'public static class MediaWordFlags'), nB = norm(block);
  const autoBlock = bodyOf(FLAGS, 'public static class MediaAutoFlags');
  const autoEnd = autoBlock ? FLAGS.indexOf(autoBlock) + autoBlock.length : -1, at = FLAGS.indexOf('public static class MediaWordFlags');
  const proj = raw('scripts/csh/csh.csproj');
  /* the tests through the same comment strip as every other key (review round 4): a `// [TestMethod]` in front of a test is
     not an attribute, so it is neither counted nor taken as the test's own (break k5g) */
  const tests = rd('scripts/csh/MediaWordTests.cs');
  /* the five tests of review round 2 over the real SAutoDownload.cs, each by name, once, under its [TestMethod] */
  const SAD_TESTS = ['reader_a_throwing_store_is_unknown', 'old_getter_a_throwing_store_is_on_inherited', 'reader_absent_is_on', 'reader_stored_value', 'setter_stores_the_value'];
  const k5 = {
    found: block.length > 200 && count(FLAGS, /\bclass\s+MediaWordFlags\b/g) === 1,
    after: autoEnd > 0 && at > autoEnd && FLAGS.slice(autoEnd, at).trim() === '',
    keys: nB.includes('public const string SettingsWordKey = "flagMediaSettingsWord";') && nB.includes('public const string ResendKey = "flagMediaWordResend";'),
    bits: nB.includes('public static bool SettingsWord => (bits() & 1) != 0;') && nB.includes('public static bool Resend => (bits() & 2) != 0;'),
    reads: count(nB, 'Preferences.Default.Get(') === 3 && nB.includes('try { return of(Preferences.Default.Get("devMode", false), Preferences.Default.Get(SettingsWordKey, 1), Preferences.Default.Get(ResendKey, 1)); } catch (Exception) { return 3; }'),
    of: norm(exprOf(block, 'internal static int of(bool dev, int word, int resend)')) === '=> (S16PassRules.effectiveFlag(dev, word) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, resend) ? 2 : 0);',
    settingsWord: norm(exprOf(block, 'public static string settingsWord(bool switchOn, bool? copy)')) === '=> MediaAutoFlags.capWord(switchOn, copy == true);',
    resend: norm(exprOf(block, 'public static string resendWord(bool resendOn, bool? before, bool? after, bool autoWordOn)')) === '=> resendOn && (before == null || before != after) ? MediaAutoFlags.capWord(autoWordOn, after == true) : "";',
    line: norm(exprOf(block, 'public static string flagsLine(int b)')) === '=> "[FLAGS] mediaword settings=" + (b & 1) + " resend=" + (b >> 1 & 1);',
    oneLog: count(nB, /\bLogging\s*\./g) === 1 && nB.includes('{ try { Logging.info(flagsLine(state)); } catch (Exception) { } }'),
    noWrite: !/Preferences\s*\.\s*Default\s*\.\s*(?:Set|Remove|Clear)\b/.test(block) && !/\bFile\b|\bDirectory\b/.test(block),
    noPush: !/sendUiCommand|sendBuiltCommand|executeUiCommand/.test(block),
    harness: count(proj, '<Compile Include="../../Spixi/Utils/SpixiFlags.cs" />') === 1 && count(proj, '<Compile Include="../../Spixi/Meta/SAutoDownload.cs" />') === 1 && count(tests, '[TestMethod]') >= 22
      && SAD_TESTS.every((n) => count(tests, new RegExp('\\[TestMethod\\]\\s*public void ' + n + '\\(\\)', 'g')) === 1 && count(tests, new RegExp('\\b' + n + '\\b', 'g')) === 1)
      && /SAutoDownload\.loadPicturesRead\b/.test(tests) && /SAutoDownload\.loadPictures = /.test(tests)
      && /MediaWordFlags\.read\(\)/.test(tests) && /MediaWordFlags\.of\(/.test(tests) && /MediaWordFlags\.flagsLine\(/.test(tests) && /MediaWordFlags\.resendWord\(/.test(tests) && /MediaWordFlags\.settingsWord\(/.test(tests),
  };
  ok(F(k5).length === 0, T + ' k5 block: MediaWordFlags follows MediaAutoFlags directly — the keys flagMediaSettingsWord / flagMediaWordResend; read() makes three reads (devMode, each key with the default 1) and a throwing store gives both ON; of() uses S16PassRules.effectiveFlag per bit; settingsWord is `MediaAutoFlags.capWord(switchOn, copy == true)` and resendWord is `resendOn && (before == null || before != after) ? MediaAutoFlags.capWord(autoWordOn, after == true) : ""` (an unknown copy is Off); ONE log call (flagsLine: fixed words + two bits); no preference write, file or push; csh compiles the real SpixiFlags.cs and SAutoDownload.cs, and MediaWordTests.cs holds ≥ 22 tests calling both word rules, the reader and the setter, among them by name reader_a_throwing_store_is_unknown, old_getter_a_throwing_store_is_on_inherited, reader_absent_is_on, reader_stored_value and setter_stores_the_value — failing: ' + JSON.stringify(F(k5)));

  /* ── k6 · the re-present ── */
  const repB = bodyOf(SP, REP_SIG);
  /* the body from its `{` to the call: nothing in that span can leave the method in the text (no return, no throw, no goto) */
  const repTo = repB.indexOf('resendSettingsWord();') >= 0 ? repB.slice(0, repB.indexOf('resendSettingsWord();') + 'resendSettingsWord();'.length) : '';
  const callLines = repB.split('\n').filter((l) => l.includes('pushIgnoredRequests();')).map((l) => norm(l));
  const namedIn = filesWith(/\bresendSettingsWord\b/);
  const k6 = {
    call: repB.length > 0 && count(norm(repB), REP_CALL) === 1 && count(repB, /\bresendSettingsWord\s*\(/g) === 1,
    callLine: same(callLines, [REP_CALL]),
    /* the page: the one call; the partial: the declaration and the text of its own failure log ("resendSettingsWord failed: ") */
    onlyCaller: same(namedIn, [SP_F, SPW_F].sort()) && count(SP, /\bresendSettingsWord\b/g) === 1 && count(SPW, /\bresendSettingsWord\b/g) === 2
      && count(SPW, RESEND_SIG) === 1 && count(norm(bodyOf(SP, 'private void onLoad()')), 'resendSettingsWord') === 0,
    fixedWord: count(resendB, /\bword\s*=(?!=)/g) === 1 && count(norm(resendB), 'string word = mediaWordCap();') === 1,
    guard: count(norm(resendB), 'if (word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);') === 1,
    prefix: norm(repTo) === REP_HEAD,
    noExit: repTo.length > 0 && !/\b(?:return|throw|goto)\b/.test(repTo),
  };
  ok(F(k6).length === 0, T + ' k6 re-present: SettingsPage.onRepresentedNative calls `resendSettingsWord();` once, on the line of `pushIgnoredRequests();`; no other C# file of Spixi/ and no other place of the page names it (onLoad does not); its one word is `string word = mediaWordCap();` and it is sent on "setCaps" only when `word.Length > 0` (the page keeps ONE mediaWordCap( and ONE "setCaps": k1 sendOnce); the body from its `{` to the call is exactly `BackupPage.pushBackupStatus(this); exitLatchTick = 0; pushIgnoredRequests(); resendSettingsWord();` (no return, throw or goto before the call) — failing: ' + JSON.stringify(F(k6)) + ' ' + JSON.stringify({ namedIn, callLines }));
}
