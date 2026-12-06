/* ==== mediagate2 a-cs — C# gives its copy of "Load pictures and GIFs" to the Settings page and tells the open chat pages a change ====
 * SOURCE PIN (#1735) — LIMITS: SettingsPage.xaml.cs, SettingsPage.MediaWord.cs and SingleChatPage.MediaWord.cs are MAUI-bound
 * and UNCOMPILED here (csh compiles Spixi/Utils/SpixiFlags.cs only: MediaWordTests runs the real MediaWordFlags.read / of /
 * flagsLine / resendWord and MediaAutoFlags.capWord). The keys hold the comment-stripped TEXT with whitespace collapsed, not
 * bindings: a shadow member or type of the same name, a `#define`, a csproj `Compile Remove`, reflection, an overload picked
 * by the compiler, a word built from pieces, or a call reached through another member is not seen (the diff review and the
 * Windows compile hold those). k1's line limits are upper limits (the two page files may shrink). k3's `docField` holds
 * the text between two statements of onLoad, not the thread the page runs on. k4 walks Spixi/**.cs; it sees the shapes
 * `SAutoDownload.loadPictures =`, `onMediaWordChanged`, `MediaWordFlags.<name>` and the two key literals only. What the two
 * shells do with the word is pins a-settings and a-chat; the VALUE of the copy at run time is the walk's.
 *   k1 two lines  — SettingsPage.xaml.cs: in onLoad the statement before the ONE setCaps push of the page is
 *                   `caps += mediaWordCap();`, after the dev cap and before `HomePage.pushWhatsNewTo(this);`; the
 *                   `ixian:photoAutoDl:` branch stores the setting and calls `writeLoadPictures(autoDlPictures);` in place of
 *                   the direct write; each name once; no direct write of the copy is left; the file has at most 2,286 lines.
 *   k2 Settings partial — the whole code text of SettingsPage.MediaWord.cs: mediaWordCap is the word of
 *                   (MediaWordFlags.SettingsWord, the copy); writeLoadPictures reads the copy, writes it, reads it BACK, and
 *                   calls every chat page only when MediaWordFlags.resendWord(Resend, before, after, AutoWord) is not "";
 *                   no log, no preference, no push, no file in it.
 *   k3 chat partial — the whole code text of SingleChatPage.MediaWord.cs: onMediaWordChanged sends the ONE word
 *                   capWord(AutoWord, the copy) on "setCaps" only for a live page with a conversation whose document field
 *                   is set and a word that is not ""; inside try / catch; the catch logs the exception TYPE only.
 *                   SingleChatPage.xaml.cs names none of it and has at most 10,685 lines; its onLoad is not async, sets
 *                   `selfAvatarDoc = true;` once, before its setCaps push, with no `await` between; no other statement of
 *                   Spixi/ assigns the field.
 *   k4 one door   — over every C# file of Spixi/: onMediaWordChanged is named in the two partials only (declared once,
 *                   called once); the switches MediaWordFlags.SettingsWord / .Resend are read in the Settings partial only,
 *                   once each; MediaWordFlags and its two key literals are named only in SpixiFlags.cs, the Settings partial
 *                   and the Developer rows' two files (SwitchRowRules.cs, DevPage.xaml.cs, when they exist); the copy is
 *                   assigned only in LaunchPage.xaml.cs and the Settings partial, once each; the Settings partial holds no
 *                   "setCaps" literal and the chat partial exactly one.
 *   k5 block      — the MediaWordFlags class follows MediaAutoFlags directly: its two keys; read() makes three reads
 *                   (devMode, each key with the default 1) and a throwing store gives 3 (both ON); of() goes through
 *                   S16PassRules.effectiveFlag for each bit; resendWord is `resendOn && before != after ?
 *                   MediaAutoFlags.capWord(autoWordOn, after) : ""`; ONE log call (`Logging.info(flagsLine(state))`), fixed
 *                   words and two bits; no preference write, no file, no push. csh.csproj compiles the real SpixiFlags.cs
 *                   and MediaWordTests.cs holds ≥ 12 tests.
 * DELIBERATE BREAKS (#802): scripts/pins-mediagate2/breaks-a.mjs (k1a … k5b), one edit each in a full copy of the tree. */
import { norm, bodyOf, exprOf } from '../pins-imgurl/b-page.mjs';

export const SP_F = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', SPW_F = 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs';
export const SCP_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SCW_F = 'Spixi/Pages/Chat/SingleChatPage.MediaWord.cs';
export const FLAGS_F = 'Spixi/Utils/SpixiFlags.cs', LAUNCH_F = 'Spixi/Pages/Launch/LaunchPage.xaml.cs';
const DEV_FILES = ['Spixi/Pages/Dev/DevPage.xaml.cs', 'Spixi/Utils/SwitchRowRules.cs'];   // the Developer rows may name the keys
const SP_MAX = 2286, SCP_MAX = 10685;

const SEND = 'caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);';
const VERB = 'else if (current_url.StartsWith("ixian:photoAutoDl:", StringComparison.Ordinal)) { if (S11ChatRules.parseAutoDownloadVerb(current_url.Substring("ixian:photoAutoDl:".Length), out string autoDl, out bool autoDlPictures)) '
  + '{ SAutoDownload.setting = autoDl; writeLoadPictures(autoDlPictures); } Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting); }';
const CAP_SIG = 'private static string mediaWordCap()', CAP_EXPR = '=> MediaAutoFlags.capWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPictures);';
const WRITE_SIG = 'private static void writeLoadPictures(bool value)';
const WRITE_BODY = '{ bool before = SAutoDownload.loadPictures; SAutoDownload.loadPictures = value; '
  + 'if (MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPictures, MediaAutoFlags.AutoWord).Length == 0) return; '
  + 'foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged(); }';
const SPW_TEXT = 'using SPIXI.Meta; namespace SPIXI; public partial class SettingsPage { ' + CAP_SIG + ' ' + CAP_EXPR + ' ' + WRITE_SIG + ' ' + WRITE_BODY + ' }';
const HEAR_SIG = 'public void onMediaWordChanged()';
const HEAR_BODY = '{ try { string word = MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SPIXI.Meta.SAutoDownload.loadPictures); '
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
  const SP = rd(SP_F), SPW = rd(SPW_F), SCP = rd(SCP_F), SCW = rd(SCW_F), FLAGS = rd(FLAGS_F);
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
  const k2 = {
    cap: norm(exprOf(SPW, CAP_SIG)) === CAP_EXPR,
    write: norm(bodyOf(SPW, WRITE_SIG)) === WRITE_BODY,
    whole: nSPW === SPW_TEXT,
    quiet: SPW.length > 0 && !/\bLogging\b|\bPreferences\b|sendUiCommand|sendBuiltCommand|\bFile\b|\bDirectory\b/.test(SPW),
  };
  ok(F(k2).length === 0, T + ' k2 Settings partial: SettingsPage.MediaWord.cs is exactly mediaWordCap (the word of MediaWordFlags.SettingsWord and the copy) and writeLoadPictures (read the copy, write it, read it back, and call each chat page only when MediaWordFlags.resendWord(Resend, before, after, AutoWord) is not ""); no log, preference, push or file — failing: ' + JSON.stringify(F(k2)));

  /* ── k3 · the chat partial, and the page it leaves alone ── */
  const scLoad = bodyOf(SCP, 'private void onLoad()');
  const docAt = scLoad.indexOf('selfAvatarDoc = true;'), pushAt = scLoad.indexOf('Utils.sendUiCommand(this, "setCaps", caps);');
  const k3 = {
    hear: norm(bodyOf(SCW, HEAR_SIG)) === HEAR_BODY,
    whole: nSCW === SCW_TEXT,
    typeOnly: count(SCW, /\bLogging\s*\./g) === 1 && !/e\s*\.\s*(?:Message|ToString|StackTrace)|\+\s*e\s*[);]/.test(SCW),
    onePush: count(SCW, '"setCaps"') === 1 && count(SCW, /sendUiCommand|sendBuiltCommand/g) === 1,
    pageUntouched: !/onMediaWordChanged|MediaWordFlags/.test(SCP) && lines(SCP_F) > 0 && lines(SCP_F) <= SCP_MAX,
    docField: count(SCP, 'private void onLoad()') === 1 && !/async\s+void\s+onLoad\s*\(/.test(SCP) && count(scLoad, 'selfAvatarDoc = true;') === 1
      && docAt > 0 && pushAt > docAt && !/\bawait\b/.test(scLoad.slice(docAt, pushAt)),
  };
  ok(F(k3).length === 0, T + ' k3 chat partial: SingleChatPage.MediaWord.cs is exactly onMediaWordChanged — the word capWord(AutoWord, the copy) on "setCaps" only for a live page with a conversation, a set document field and a word that is not "", in try / catch, the catch logging the exception TYPE only; SingleChatPage.xaml.cs names none of it (at most ' + SCP_MAX + ' lines, now ' + lines(SCP_F) + '), and its onLoad (not async) sets selfAvatarDoc once, before its setCaps push, with no await between — failing: ' + JSON.stringify(F(k3)));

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
    hearers: same(hearers, [SCW_F, SPW_F].sort()) && count(SCW, /\bonMediaWordChanged\b/g) === 2 && count(SPW, /\bonMediaWordChanged\b/g) === 1,
    switches: same(switchReaders, [SPW_F]) && count(SPW, /\bMediaWordFlags\s*\.\s*SettingsWord\b(?!Key)/g) === 1 && count(SPW, /\bMediaWordFlags\s*\.\s*Resend\b(?!Key)/g) === 1,
    namers: namers.includes(FLAGS_F) && namers.includes(SPW_F) && namers.every((f) => allowed.includes(f)),
    keys: keyFiles.includes(FLAGS_F) && keyFiles.every((f) => f === FLAGS_F || DEV_FILES.includes(f)) && count(FLAGS, '"flagMediaSettingsWord"') === 1 && count(FLAGS, '"flagMediaWordResend"') === 1,
    copyWriters: same(writers, [LAUNCH_F, SPW_F].sort()) && total(WRITE) === 2,
    pushes: count(SPW, '"setCaps"') === 0 && count(SCW, '"setCaps"') === 1,
    docFieldWrites: fieldWrites === 2 && count(SCP, /\bselfAvatarDoc\s*=(?!=)/g) === 2 && /private bool selfAvatarDoc = false;/.test(SCP),
  };
  ok(F(k4).length === 0, T + ' k4 one door: over ' + csAll.length + ' C# files of Spixi/ — onMediaWordChanged is declared in the chat partial and called in the Settings partial only; the two switches are read in the Settings partial only, once each; MediaWordFlags and its key literals are named only in SpixiFlags.cs, the Settings partial and the Developer rows\' files; the copy is assigned only by LaunchPage and the Settings partial (once each); the Settings partial pushes nothing and the chat partial holds one "setCaps"; selfAvatarDoc is assigned only by its declaration (false) and onLoad (true) — failing: ' + JSON.stringify(F(k4))
    + ' ' + JSON.stringify({ hearers, namers, keyFiles, switchReaders, writers, fieldWrites }));

  /* ── k5 · the block ── */
  const block = bodyOf(FLAGS, 'public static class MediaWordFlags'), nB = norm(block);
  const autoBlock = bodyOf(FLAGS, 'public static class MediaAutoFlags');
  const autoEnd = autoBlock ? FLAGS.indexOf(autoBlock) + autoBlock.length : -1, at = FLAGS.indexOf('public static class MediaWordFlags');
  const proj = raw('scripts/csh/csh.csproj'), tests = raw('scripts/csh/MediaWordTests.cs');
  const k5 = {
    found: block.length > 200 && count(FLAGS, /\bclass\s+MediaWordFlags\b/g) === 1,
    after: autoEnd > 0 && at > autoEnd && FLAGS.slice(autoEnd, at).trim() === '',
    keys: nB.includes('public const string SettingsWordKey = "flagMediaSettingsWord";') && nB.includes('public const string ResendKey = "flagMediaWordResend";'),
    bits: nB.includes('public static bool SettingsWord => (bits() & 1) != 0;') && nB.includes('public static bool Resend => (bits() & 2) != 0;'),
    reads: count(nB, 'Preferences.Default.Get(') === 3 && nB.includes('try { return of(Preferences.Default.Get("devMode", false), Preferences.Default.Get(SettingsWordKey, 1), Preferences.Default.Get(ResendKey, 1)); } catch (Exception) { return 3; }'),
    of: norm(exprOf(block, 'internal static int of(bool dev, int word, int resend)')) === '=> (S16PassRules.effectiveFlag(dev, word) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, resend) ? 2 : 0);',
    resend: norm(exprOf(block, 'public static string resendWord(bool resendOn, bool before, bool after, bool autoWordOn)')) === '=> resendOn && before != after ? MediaAutoFlags.capWord(autoWordOn, after) : "";',
    line: norm(exprOf(block, 'public static string flagsLine(int b)')) === '=> "[FLAGS] mediaword settings=" + (b & 1) + " resend=" + (b >> 1 & 1);',
    oneLog: count(nB, /\bLogging\s*\./g) === 1 && nB.includes('{ try { Logging.info(flagsLine(state)); } catch (Exception) { } }'),
    noWrite: !/Preferences\s*\.\s*Default\s*\.\s*(?:Set|Remove|Clear)\b/.test(block) && !/\bFile\b|\bDirectory\b/.test(block),
    noPush: !/sendUiCommand|sendBuiltCommand|executeUiCommand/.test(block),
    harness: count(proj, '<Compile Include="../../Spixi/Utils/SpixiFlags.cs" />') === 1 && count(tests, '[TestMethod]') >= 12
      && /MediaWordFlags\.read\(\)/.test(tests) && /MediaWordFlags\.of\(/.test(tests) && /MediaWordFlags\.flagsLine\(/.test(tests) && /MediaWordFlags\.resendWord\(/.test(tests),
  };
  ok(F(k5).length === 0, T + ' k5 block: MediaWordFlags follows MediaAutoFlags directly — the keys flagMediaSettingsWord / flagMediaWordResend; read() makes three reads (devMode, each key with the default 1) and a throwing store gives both ON; of() uses S16PassRules.effectiveFlag per bit; resendWord is `resendOn && before != after ? MediaAutoFlags.capWord(autoWordOn, after) : ""`; ONE log call (flagsLine: fixed words + two bits); no preference write, file or push; csh compiles the real SpixiFlags.cs and MediaWordTests.cs holds ≥ 12 tests — failing: ' + JSON.stringify(F(k5)));
}
