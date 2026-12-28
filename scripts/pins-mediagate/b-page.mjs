/* ==== mediagate b — C# gives the value of "Load pictures and GIFs" to the chat page as a word of the existing setCaps list ====
 * SOURCE PIN (#1735) — LIMITS: SingleChatPage.xaml.cs is MAUI-bound and UNCOMPILED here (csh compiles Spixi/Utils/SpixiFlags.cs
 * only: MediaAutoTests runs the real MediaAutoFlags.capWord / read / flagsLine). The keys hold the comment-stripped TEXT, not
 * bindings: a shadow member or type of the same name, a `#define`, a csproj `Compile Remove`, reflection, an overload picked by
 * the compiler, a word built from pieces ("mediaAuto" + "Off"), or a second push reached through another member is not seen
 * (the diff review and the Windows compile hold those). What the shell does with the word is pin a (pins-mediagate/a-shell).
 * The mirror's VALUE at run time (SAutoDownload.loadPictures, written by the Settings verb and the new-account default) is the
 * walk's. b2 sees two shapes only: an assignment written `SAutoDownload.loadPictures =` outside the two known writers, and the
 * key literal `photoAutoDlLoadPictures` outside SAutoDownload.cs. A write through another name, an alias, reflection, or a
 * Preferences call whose key is built from pieces is not seen (the diff review holds those).
 *   b1 site     — onLoad: the statement after `caps += SpixiFlags.Photo1bChatCaps;` is `caps += mediaOriginCaps() +
 *                 MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures);`, then the setCaps push; once in
 *                 the page; before onLoad's first `loadMessages(` (the history); the page holds ONE "setCaps" literal.
 *   b2 one door — over every C# file of Spixi/: `MediaAutoFlags` is named only in SpixiFlags.cs, (twice, on the one line) in
 *                 SingleChatPage.xaml.cs and in the Settings word partial SettingsPage.MediaWord.cs (the switch AutoWord it
 *                 passes to the re-send rule); one exemption: Spixi/Utils/SwitchRowRules.cs may name it ONCE, as
 *                 `MediaAutoFlags.AutoWordKey` (the Developer row's store key: no read of the switch, no word);
 *                 the words mediaAutoOn / mediaAutoOff stand in a string literal only in SpixiFlags.cs;
 *                 the key "flagMediaAutoWord" only in SpixiFlags.cs; `SAutoDownload.loadPictures =` (a write of the mirror)
 *                 only in SettingsPage.MediaWord.cs and LaunchPage.xaml.cs, once each; the literal `photoAutoDlLoadPictures` in
 *                 exactly one file, SAutoDownload.cs, once.
 *   b3 block    — the MediaAutoFlags class: capWord is `!switchOn ? "" : loadPictures ? ",mediaAutoOn" : ",mediaAutoOff"`; the
 *                 block reads two preferences (devMode, its own key), writes none, logs ONE line (`Logging.info(flagsLine(b))`),
 *                 pushes nothing, and flagsLine is fixed words + one bit; only the MediaWordFlags class follows it in the namespace,
 *                 then exactly the UnobservedFlags class, then exactly the NetPauseFlags class (merge train 5: the `last` key requires both).
 *   b4 harness  — csh.csproj compiles the REAL Spixi/Utils/SpixiFlags.cs; scripts/csh/MediaAutoTests.cs holds ≥ 7 tests.
 * DELIBERATE BREAKS (#802): scripts/pins-mediagate/breaks.mjs (p1 … p4), one edit each in a full copy of the tree.
 * Re-based for the Developer rows (2026-12-04): b2 `namers` also allows Spixi/Utils/SwitchRowRules.cs when it names MediaAutoFlags ONCE,
 * as `MediaAutoFlags.AutoWordKey` (the row's store key: no read of the switch, no word); rule unchanged.
 * Re-based: b3 `last` — MediaWordFlags follows MediaAutoFlags and is COMPLETE (its closing brace is followed by the namespace's, or by the whole
 * NetPauseFlags class and then the namespace's); nothing else stands between or after; rule unchanged. Merge train 5: the tail is now
 * exactly the whole UnobservedFlags class, then the whole NetPauseFlags class, then the namespace's brace.
 * Re-based for the fail-closed word (2026-12-06, after a look at the diff): the chat partial SingleChatPage.MediaWord.cs no
 * longer names MediaAutoFlags (it sends the word the Settings partial gives it), so b2 `namers` drops it from the closed
 * list — a tighter door; rule unchanged. */
import { norm, bodyOf, exprOf } from '../pins-imgurl/b-page.mjs';

export const SCP_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', FLAGS_F = 'Spixi/Utils/SpixiFlags.cs';
const ROWS_F = 'Spixi/Utils/SwitchRowRules.cs';
export const CAPS_LINE = 'caps += mediaOriginCaps() + MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures);';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const raw = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  const rd = (f) => stripCode(raw(f));
  const count = (t, s) => (typeof s === 'string' ? t.split(s).length - 1 : (t.match(s) || []).length);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const T = '★ mediagate';
  const SCP = rd(SCP_F), FLAGS = rd(FLAGS_F);
  const nS = norm(SCP);

  /* ── b1 · the call site ── */
  const onLoadN = norm(bodyOf(SCP, 'private void onLoad()'));
  const b1 = {
    site: count(onLoadN, 'caps += SpixiFlags.Photo1bChatCaps; ' + CAPS_LINE + ' Utils.sendUiCommand(this, "setCaps", caps);') === 1,
    once: count(nS, CAPS_LINE) === 1 && count(nS, 'MediaAutoFlags.capWord(') === 1,
    beforeHistory: onLoadN.indexOf(CAPS_LINE) > 0 && onLoadN.indexOf('loadShown(') > 0 && onLoadN.indexOf(CAPS_LINE) < onLoadN.indexOf('loadShown('),
    onePush: count(nS, '"setCaps"') === 1,
  };
  ok(F(b1).length === 0, T + ' b1 site: in SingleChatPage.onLoad the statement after the Photo1bChatCaps line is `' + CAPS_LINE + '`, directly before the ONE setCaps push of the page and before the first loadMessages( of onLoad — failing: ' + JSON.stringify(F(b1)));

  /* ── b2 · one door ── */
  const csAll = [];
  const walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'bin' && e.name !== 'obj') walk(p); } else if (e.name.endsWith('.cs')) csAll.push(p); } };
  walk('Spixi');
  const code = Object.fromEntries(csAll.map((f) => [f, rd(f)]));
  const filesWith = (re) => csAll.filter((f) => re.test(code[f])).sort();
  const namers = filesWith(/\bMediaAutoFlags\b/), wordFiles = filesWith(/"[^"\n]*\bmediaAuto(?:On|Off)\b[^"\n]*"/), keyFiles = filesWith(/flagMediaAutoWord/);
  const writers = csAll.filter((f) => /SAutoDownload\s*\.\s*loadPictures\s*=(?!=)/.test(code[f])).sort();
  const mirrorKeyFiles = csAll.filter((f) => code[f].includes('photoAutoDlLoadPictures')).sort();
  const writes = csAll.reduce((n, f) => n + count(code[f], /SAutoDownload\s*\.\s*loadPictures\s*=(?!=)/g), 0);
  /* ★ re-based for the media word in the Settings page (after a look at the diff: SettingsPage.xaml.cs two lines edited in place, two new
     partials, one block appended to SpixiFlags.cs); every rule unchanged:
     · namers — the Settings partial SettingsPage.MediaWord.cs also names MediaAutoFlags (the switch AutoWord, passed to the re-send
       rule MediaWordFlags.resendWord, which calls capWord); the chat partial sends the word it is given and names none of it
       (pins-mediagate2/a-cs k2 / k3 hold their whole text); still a closed list. SwitchRowRules.cs is exempt only while it names
       MediaAutoFlags ONCE, as `MediaAutoFlags.AutoWordKey`.
     · mirrorWriters — the Settings verb's one write moved, unchanged, to the partial SettingsPage.MediaWord.cs; still two writers, once each.
     · b3 last — the MediaWordFlags block follows MediaAutoFlags as the last type (pins-mediagate2/a-cs k5 holds it); nothing else follows. */
  const WORD_PART = 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs';
  const b2 = {
    namers: JSON.stringify(namers.filter((f) => f !== ROWS_F || !(count(code[f], /\bMediaAutoFlags\b/g) === 1 && code[f].includes('MediaAutoFlags.AutoWordKey'))))
      === JSON.stringify([SCP_F, WORD_PART, FLAGS_F].sort()) && count(SCP, /\bMediaAutoFlags\b/g) === 2,
    words: JSON.stringify(wordFiles) === JSON.stringify([FLAGS_F]),
    key: JSON.stringify(keyFiles) === JSON.stringify([FLAGS_F]) && count(FLAGS, 'flagMediaAutoWord') === 1,
    mirrorWriters: JSON.stringify(writers) === JSON.stringify(['Spixi/Pages/Launch/LaunchPage.xaml.cs', 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs']) && writes === 2,
    mirrorKey: JSON.stringify(mirrorKeyFiles) === JSON.stringify(['Spixi/Meta/SAutoDownload.cs']) && count(code['Spixi/Meta/SAutoDownload.cs'] || '', 'photoAutoDlLoadPictures') === 1,
  };
  ok(F(b2).length === 0, T + ' b2 one door: over ' + csAll.length + ' C# files of Spixi/ — MediaAutoFlags is named only in SpixiFlags.cs, on the one line of SingleChatPage.xaml.cs and in the Settings word partial (and in SwitchRowRules.cs only once, as MediaAutoFlags.AutoWordKey); the words mediaAutoOn / mediaAutoOff and the key flagMediaAutoWord stand only in SpixiFlags.cs; the mirror SAutoDownload.loadPictures is assigned (in the `SAutoDownload.loadPictures =` shape) only by the Settings partial and LaunchPage (once each), and its key literal photoAutoDlLoadPictures stands only in SAutoDownload.cs — failing: ' + JSON.stringify(F(b2))
    + ' ' + JSON.stringify({ namers, wordFiles, keyFiles, writers, writes, mirrorKeyFiles }));

  /* ── b3 · the block ── */
  const block = bodyOf(FLAGS, 'public static class MediaAutoFlags');
  const nB = norm(block);
  const at = FLAGS.indexOf('public static class MediaAutoFlags');
  const wordBlock = bodyOf(FLAGS, 'public static class MediaWordFlags');   // the one type that follows (see the re-base note at b2)
  /* re-based by idlefix item 2: after MediaWordFlags the one class UnobservedFlags may follow as the last type (its own block:
     pins-idlefix/b-cs c5 / c6, csh UnobservedLogTests); nothing else; rule unchanged. */
  const unobsBlock = bodyOf(FLAGS, 'public static class UnobservedFlags');
  const netBlock = bodyOf(FLAGS, 'public static class NetPauseFlags');   // the class after UnobservedFlags (the network pause switch)
  /* renewkeys re-base: after NetPauseFlags exactly the class AddAgainFlags (the "Add again" switch; pins-renewkeys/b-cs b5, csh AddAgainRulesTests), then the namespace's brace; nothing else; rule unchanged. */
  const againBlock = bodyOf(FLAGS, 'public static class AddAgainFlags');
  /* honesttick re-base: after AddAgainFlags exactly the class OpenFailFlags (pins-honesttick/b-cs b6, csh OpenFailRulesTests), then the namespace's brace; rule unchanged. */
  const openFailBlock = bodyOf(FLAGS, 'public static class OpenFailFlags');
  /* train7 re-base: after OpenFailFlags exactly the class PushRowFlags of fixb7 (pins-fixb7/c-cs, csh PushRowTests), then the namespace's brace; rule unchanged. */
  /* syncfix re-base: after PushRowFlags exactly the class ProofStartFlags (pins-syncfix/a-cs f1, csh ProofStartTests), then the three agent classes, then the namespace's brace; rule unchanged. */
  const proofStartBlock = bodyOf(FLAGS, 'public static class ProofStartFlags');
  const pushRowBlock = bodyOf(FLAGS, 'public static class PushRowFlags');   // re-based: the tenth Developer row pushrow (fixb7, ruling 2405); rule unchanged: the PushRowFlags class follows AddAgainFlags
  const agentBlock = bodyOf(FLAGS, 'public static class AgentLookFlags');   // the class after ProofStartFlags (train8: that class stands before the two agent classes) (csh AgentChatTests)
  const formatBlock = bodyOf(FLAGS, 'public static class AgentFormatFlags');   // the class after AgentLookFlags (csh AgentChatTests)
  const everyBlock = bodyOf(FLAGS, 'public static class EveryThreadFlags'), threadBlock = bodyOf(FLAGS, 'public static class AgentThreadFlags');   // the two after AgentFieldFlags (csh ThreadTests)
  const fieldBlock = bodyOf(FLAGS, 'public static class AgentFieldFlags');   // the class after AgentFormatFlags (csh AgentChatTests)
  const fontBlock = bodyOf(FLAGS, 'public static class PhoneFontFlags');   // the class after AgentThreadFlags (csh PhoneFontTests)
  /* merge train 5: both re-bases together — after MediaWordFlags exactly the class UnobservedFlags (idlefix), then exactly
     the class NetPauseFlags (bgpause), then the namespace's brace; nothing else; rule unchanged. */
  const b3 = {
    found: block.length > 200,
    capWord: norm(exprOf(block, 'public static string capWord(bool switchOn, bool loadPictures)')) === '=> !switchOn ? "" : loadPictures ? ",mediaAutoOn" : ",mediaAutoOff";',
    reads: count(nB, 'Preferences.Default.Get(') === 2 && nB.includes('Preferences.Default.Get("devMode", false)') && nB.includes('Preferences.Default.Get(AutoWordKey, 1)')
      && nB.includes('return S16PassRules.effectiveFlag(dev, s) ? 1 : 0;'),
    noWrite: !/Preferences\s*\.\s*Default\s*\.\s*(?:Set|Remove|Clear)\b/.test(block) && !/\bFile\b|\bDirectory\b/.test(block),
    oneLog: count(nB, /\bLogging\s*\./g) === 1 && nB.includes('Logging.info(flagsLine(b))'),
    line: norm(exprOf(block, 'public static string flagsLine(int b)')) === '=> "[FLAGS] mediagate autoword=" + (b & 1);',
    noPush: !/sendUiCommand|sendBuiltCommand|executeUiCommand/.test(block),
    last: at > 0 && block.length > 0 && wordBlock.length > 0
      && unobsBlock.length > 0 && netBlock.length > 0 && againBlock.length > 0 && openFailBlock.length > 0 && pushRowBlock.length > 0 && proofStartBlock.length > 0 && agentBlock.length > 0 && formatBlock.length > 0 && fieldBlock.length > 0 && everyBlock.length > 0 && threadBlock.length > 0 && fontBlock.length > 0
      && FLAGS.slice(FLAGS.indexOf(block, at) + block.length).replace(/\s+/g, '') === ('public static class MediaWordFlags' + wordBlock
        + 'public static class UnobservedFlags' + unobsBlock + 'public static class NetPauseFlags' + netBlock + 'public static class AddAgainFlags' + againBlock + 'public static class OpenFailFlags' + openFailBlock + 'public static class PushRowFlags' + pushRowBlock + 'public static class ProofStartFlags' + proofStartBlock + 'public static class AgentLookFlags' + agentBlock + 'public static class AgentFormatFlags' + formatBlock + 'public static class AgentFieldFlags' + fieldBlock + 'public static class EveryThreadFlags' + everyBlock + 'public static class AgentThreadFlags' + threadBlock + 'public static class PhoneFontFlags' + fontBlock + '}').replace(/\s+/g, ''),
  };
  ok(F(b3).length === 0, T + ' b3 block: MediaAutoFlags — capWord is `!switchOn ? "" : loadPictures ? ",mediaAutoOn" : ",mediaAutoOff"`; the block reads devMode and its own key through S16PassRules.effectiveFlag, writes no preference and no file, logs ONE line (flagsLine: fixed words + one bit), pushes nothing, and only the MediaWordFlags class, then the UnobservedFlags class, then the NetPauseFlags class, then the AddAgainFlags class, then the OpenFailFlags class, then the PushRowFlags class, then the ProofStartFlags class, then the AgentLookFlags class, then the AgentFormatFlags class, then the AgentFieldFlags class, then the PhoneFontFlags class follow it in the namespace — failing: ' + JSON.stringify(F(b3)));

  /* ── b4 · the harness ── */
  const proj = raw('scripts/csh/csh.csproj'), tests = raw('scripts/csh/MediaAutoTests.cs');
  const b4 = {
    compiled: count(proj, '<Compile Include="../../Spixi/Utils/SpixiFlags.cs" />') === 1,
    tests: count(tests, '[TestMethod]') >= 7 && /MediaAutoFlags\.capWord\(/.test(tests) && /MediaAutoFlags\.read\(\)/.test(tests) && /MediaAutoFlags\.flagsLine\(/.test(tests),
  };
  ok(F(b4).length === 0, T + ' b4 harness: csh.csproj compiles the REAL Spixi/Utils/SpixiFlags.cs and scripts/csh/MediaAutoTests.cs holds ≥ 7 tests that call capWord, read and flagsLine — failing: ' + JSON.stringify(F(b4)));
}
