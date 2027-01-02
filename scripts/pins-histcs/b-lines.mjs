/* ==== histcs · B — "load older messages" in C#: its log lines, its keys, no new bridge surface. Contract docs/contract-histcs.md § 3 / § 4.
 *
 * LIMITS: a SOURCE pin. It reads the TEXT of SingleChatPage.xaml.cs and the names in the other C# files; it catches no alias of a logger, no
 * call through reflection or a delegate, no identifier written with a `\u` escape, no raw string literal, and nothing of the run time.
 * Comments are masked first (comments → spaces, newlines and strings kept); the bracket walks use a mask that also blanks the strings.
 * KEYS (each ONE `ok`):
 *   b2 nolog  — the count of `Logging.` and `sendUiCommand(` in the file and in loadMessages(); the region of loadMoreIn and its members holds
 *               exactly the flags line and four type-only warns (the older page, the late push, two of olderPostBehind): the argument is the
 *               exception TYPE, no `.Message`, `.StackTrace`, `.ToString(`, `+ e`, `$"`
 *   b3 keys   — the two preference keys and the two line words are in SpixiFlags.cs only, the two switch properties also in the chat page,
 *               none in a page file
 *   b4 bridge — the 56 push names, the number of push calls and of `"ixian:` literals; the region names no bridge call, holds two
 *               `Task.Run(` and two posts to the main thread (olderPostMarker, olderPostBehind)
 * BREAKS: a `Logging.info("older " + n)` in olderMayPush, `e.Message` in a warn, a `Logging.warn` in loadMessages → b2; a key in another file or
 *   in a page → b3; a new push in loadMoreIn, a third `Task.Run(` or post in the region, a push name changed → b4.
 */
import { readFileSync as readBytes } from 'node:fs';   // the file as it is on disk

const count = (t, s) => t.split(s).length - 1;
const norm = (x) => x.replace(/\s+/g, ' ').trim();

/* comments -> spaces (newlines kept); strings and char literals kept (strings = false) or their CONTENTS blanked too (strings = true) */
export const mask = (t, strings = false) => {
  const out = t.split('');
  const n = t.length;
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  const str = (i, verbatim, interp) => {
    const open = i;
    i++;
    const done = (e) => { if (strings) blank(open + 1, Math.max(open + 1, e - 1)); return e; };
    while (i < n) {
      const c = t[i];
      if (verbatim) {
        if (c === '"') { if (t[i + 1] === '"') { i += 2; continue; } return done(i + 1); }
      } else {
        if (c === '\\') { i += 2; continue; }
        if (c === '"') return done(i + 1);
        if (c === '\n') return done(i);
      }
      if (interp && c === '{') { if (t[i + 1] === '{') { i += 2; continue; } i = code(i + 1, true); continue; }
      i++;
    }
    return done(i);
  };
  const code = (i, hole) => {
    let depth = 0;
    while (i < n) {
      const c = t[i], d = t[i + 1];
      if (c === '/' && d === '/') { let e = t.indexOf('\n', i); if (e < 0) e = n; blank(i, e); i = e; continue; }
      if (c === '/' && d === '*') { let e = t.indexOf('*/', i + 2); e = e < 0 ? n : e + 2; blank(i, e); i = e; continue; }
      if (c === '\'') { const m = /^'(?:\\.[^']*|[^'\\\n])'/.exec(t.slice(i, i + 12)); if (m && strings) blank(i + 1, i + m[0].length - 1); i += m ? m[0].length : 1; continue; }
      if (c === '"') { i = str(i, false, false); continue; }
      if (c === '@' && d === '"') { i = str(i + 1, true, false); continue; }
      if (c === '$' && d === '"') { i = str(i + 1, false, true); continue; }
      if ((c === '$' && d === '@' || c === '@' && d === '$') && t[i + 2] === '"') { i = str(i + 2, true, true); continue; }
      if (hole) { if (c === '{') depth++; else if (c === '}') { if (depth === 0) return i + 1; depth--; } }
      i++;
    }
    return i;
  };
  code(0, false);
  return out.join('');
};
/* the brace-matched block that follows `sig`: found on the string-blanked mask, returned from the comment mask (same length) */
const span = (code, bare, sig, from = 0) => {
  const at = bare.indexOf(sig, from); if (at < 0) return { at: -1, end: -1, text: '' };
  const o = bare.indexOf('{', at + sig.length); if (o < 0) return { at, end: -1, text: '' };
  let d = 0;
  for (let k = o; k < bare.length; k++) { if (bare[k] === '{') d++; else if (bare[k] === '}' && --d === 0) return { at, open: o, end: k + 1, text: code.slice(o, k + 1) }; }
  return { at, end: -1, text: '' };
};

const SCP_F = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', FLAGS_F = 'Spixi/Utils/SpixiFlags.cs';
const SIG_ONLOADMORE = 'private void onLoadMore()';
const B2_MARK = '/* Load-more sends ONLY the older slice.';   /* as in a-path: the first words of the comment above HistoryAnchor */

/* FROZEN from the base 338d30f4 (counted over the comment-masked code of SingleChatPage.xaml.cs with this module's mask; see the header) */
const BASE = {
  logging: 180, sendUi: 87, ixianLiterals: 104, taskRun: 17, literalPushCalls: 86, mainPost: 20,
  loadMessages: { logging: 4, sendUi: 7 },
  pushNames: ['addApp', 'addChannelToSelector', 'addContact', 'addMessages', 'addReactions', 'callRefused', 'cancelInviteResult', 'chatBack', 'clearApps', 'clearInput', 'clearMessages',
    'deleteMessage', 'fileNotice', 'hideBackButton', 'jumpToMessage', 'leaveGroupResult', 'mediaDropped', 'mediaError', 'mediaPicked', 'messagesDone', 'onChatScreenLoaded', 'onChatScreenReady',
    'payRequestResult', 'setAvatar', 'setAvatarFor', 'setCaps', 'setChannelSelectorStatus', 'setChatMode', 'setFileThumb', 'setGroupOwner', 'setNickname', 'setOfferPreview', 'setOnlineStatus',
    'setPhotoPreviews', 'setReadReceipts', 'setSelectedChannel', 'setSelfAvatar', 'setSelfNick', 'setTipResult', 'setUnreadIndicator', 'showCallButton', 'showRequestSentModal', 'showUserTyping',
    'showWarning', 'undoRequestResult', 'updateFile', 'updateFileTicks', 'updateGroupChatNicks', 'updateMessage', 'updatePaymentRequestStatus', 'updateTransactionStatus', 'viewerImage', 'voiceInfo',
    'voiceRec', 'voiceRecLevel', 'voiceState'],
};

/* the argument text of the call whose `(` is at `open` (parentheses balanced on the string-blanked mask), read from the comment mask */
const argsAt = (code, bare, open) => {
  let d = 0;
  for (let k = open; k < bare.length; k++) {
    if (bare[k] === '(') d++;
    else if (bare[k] === ')' && --d === 0) return { text: norm(code.slice(open + 1, k)), end: k + 1 };
  }
  return { text: '<<unbalanced>>', end: -1 };
};

export default async function (h) {
  const { ok, root, readdirSync, existsSync, join } = h;
  const text = (f) => (existsSync(join(root, f)) ? readBytes(join(root, f)).toString('utf8').replace(/^\uFEFF/, '') : '');
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const walk = (dir, keep, skipTop, out = [], top = true) => {
    if (!existsSync(join(root, dir))) return out;
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name;
      if (e.isDirectory()) { if (!(top && skipTop.includes(e.name.toLowerCase()))) walk(rel, keep, skipTop, out, false); }
      else if (keep.test(e.name)) out.push(rel);
    }
    return out;
  };
  const csFiles = walk('Spixi', /\.cs$/i, ['bin', 'obj']);
  const csCode = {};
  for (const f of csFiles) csCode[f] = mask(text(f));
  const webFiles = [...walk('src', /\.(html|js|mjs|css|json)$/i, ['node_modules']), ...walk('Spixi/Resources/Raw/html', /\.(html|js|mjs|css|json)$/i, [])];

  const raw = text(SCP_F);
  const code = mask(raw), bare = mask(raw, true);
  const om = span(code, bare, SIG_ONLOADMORE);
  const b2At = raw.indexOf(B2_MARK);
  const regionOk = om.end > 0 && b2At > om.end;
  const region = regionOk ? code.slice(om.end, b2At) : '';          // loadMoreIn + the new members
  const regionBare = regionOk ? bare.slice(om.end, b2At) : '';
  const lm = span(code, bare, 'public void loadMessages()');
  const lmBare = lm.end > 0 ? bare.slice(lm.open, lm.end) : '';
  const lmCode = lm.text;
  const ctr = (t, re) => (t.match(re) || []).length;

  /* ───────────────────────── b2 — no other new log call ───────────────────────── */
  const logRe = /\bLogging\./g, sendRe = /sendUiCommand\(/g;
  const logsInRegion = [...region.matchAll(/Logging\.(\w+)\(/g)].map((m) => m[0]);
  const warnAts = [...region.matchAll(/Logging\.warn\(/g)].map((m) => m.index);
  const warnTexts = warnAts.map((a) => argsAt(region, regionBare, a + 'Logging.warn'.length).text);   // ★ histcs #46 r3: two warns in the region now
  const warnText = warnTexts.length > 0 ? warnTexts[0] : '';
  const DEFERRED_WARN = '"loadmore: a deferred chat push failed (" + e.GetType().Name + ")"', LATE_WARN = '"loadmore: a late chat push failed (" + e.GetType().Name + ")"';   // ★ histcs #46 r3 / r4: fixed text + the exception TYPE, nothing else
  const b2 = {
    found: regionOk && lm.end > 0,
    fileLoggingCalls: ctr(code, logRe) === BASE.logging + 5,   // ★ histcs #46 r3: + the deferred-push warn (type only) · r4: + the post's own catch in olderPostBehind (the same text) and olderDrainLate's late-push warn
    fileSendUi: ctr(code, sendRe) === BASE.sendUi + 1,   // ★ histcs #46 r4 (S4 MINOR-1): + deleteMessage's repeat of its own push (b4 holds that it is the one call, the same name)
    loadMessagesLogging: ctr(lmCode, logRe) === BASE.loadMessages.logging && ctr(lmCode, sendRe) === BASE.loadMessages.sendUi,
    regionLogs: JSON.stringify(logsInRegion) === JSON.stringify(['Logging.info(', 'Logging.warn(', 'Logging.warn(', 'Logging.warn(', 'Logging.warn(']),   // ★ histcs #46 r3: the flags line, the older page's warn, olderPostBehind's warn · r4 (in this order): the flags line, the older page's warn, olderDrainLate's warn, olderPostBehind's two warns
    regionSendsNothing: ctr(region, sendRe) === 0,
    flagsLineOnce: count(norm(region), 'Logging.info(HistcsFlags.flagsLine(HistcsFlags.LoadMoreOffUi, HistcsFlags.FirstOlderPage50));') === 1,
    warnIsTypeOnly: warnText === '"loadmore: the older page failed (" + e.GetType().Name + ")"' && count(norm(region), '"loadmore: the older page failed ("') === 1,
    warnsInOrder: warnTexts.length === 4,   // ★ histcs #46 r4: the older page's, the late push's, olderPostBehind's two
    deferredWarnIsTypeOnly: warnTexts.length === 4 && warnTexts[2] === DEFERRED_WARN && warnTexts[3] === DEFERRED_WARN && count(norm(region), '"loadmore: a deferred chat push failed ("') === 2   // ★ histcs #46 r3: the argument is the exception TYPE and nothing else · r4: two lines, the same fixed text (the action's catch and the post's own catch, S4 NIT-3 / O5 NIT-2)
      && (() => { const pb = span(region, regionBare, 'void olderPostBehind(Action action)'); return pb.end > 0 && count(pb.text, 'Logging.warn(') === 2 && count(pb.text, 'catch (Exception e)') === 2; })(),   // both inside olderPostBehind, each in a `catch (Exception e)`
    lateWarnIsTypeOnly: warnTexts.length === 4 && warnTexts[1] === LATE_WARN && count(norm(region), '"loadmore: a late chat push failed ("') === 1   // ★ histcs #46 r4 (S4 MINOR-1): the NEW line — the argument is the exception TYPE and nothing else, in olderDrainLate's catch
      && (() => { const dr = span(region, regionBare, 'void olderDrainLate()'); return dr.end > 0 && count(dr.text, 'Logging.warn(') === 1 && count(dr.text, 'catch (Exception e)') === 1 && dr.text.indexOf('Logging.warn(') > dr.text.indexOf('catch (Exception e)'); })(),
    noTextOfAnExceptionOrAString: !/\.Message\b|\.StackTrace|\.ToString\(|\+\s*e\b(?!\s*\.)|\+\s*ex\b(?!\s*\.)|\$"|\.InnerException|\.Data\b/.test(region),
  };
  ok(F(b2).length === 0,
    '★ histcs b2 nolog: no other new log call — SingleChatPage.xaml.cs holds ' + (BASE.logging + 5) + ' `Logging.` calls (the base\'s ' + BASE.logging + ' + the flags line + four type-only warns — the older page\'s, olderPostBehind\'s two (★ #46 r3; r4: the post\'s own catch too) and olderDrainLate\'s (★ #46 r4)) and ' + BASE.sendUi + ' `sendUiCommand(` (unchanged); loadMessages() keeps its ' + BASE.loadMessages.logging + ' Logging and ' + BASE.loadMessages.sendUi + ' push calls; the new region logs exactly `Logging.info(HistcsFlags.flagsLine(HistcsFlags.LoadMoreOffUi, HistcsFlags.FirstOlderPage50))`, the `Logging.warn("loadmore: the older page failed (" + e.GetType().Name + ")")` and (★ #46 r3) the `Logging.warn("loadmore: a deferred chat push failed (" + e.GetType().Name + ")")` of olderPostBehind\'s catch (★ #46 r4: twice — the action\'s catch and the post\'s own catch) and (★ #46 r4) the `Logging.warn("loadmore: a late chat push failed (" + e.GetType().Name + ")")` of olderDrainLate\'s catch (each: the exception TYPE only), with no `.Message`, `.StackTrace`, `.ToString(`, `+ e`, interpolated string — failing: ' + JSON.stringify(F(b2)) + ' got log ' + ctr(code, logRe) + ' send ' + ctr(code, sendRe) + ' region ' + JSON.stringify(logsInRegion) + ' warn ' + JSON.stringify(warnTexts));

  /* ───────────────────────── b3 — the keys stay in C# ───────────────────────── */
  const filesWith = (re) => csFiles.filter((f) => re.test(csCode[f]));
  const countIn = (f, re) => ctr(csCode[f] || '', re);
  const WEB_WORDS = ['flagLoadMoreOffUi', 'flagFirstOlderPage50', 'loadmoreoffui', 'firstpage50', 'LoadMoreOffUi', 'FirstOlderPage50'];
  const leaked = webFiles.filter((f) => { const t = readBytes(join(root, f)).toString('utf8'); return WEB_WORDS.some((w) => t.includes(w)); });
  const sameFiles = (re, want) => JSON.stringify(filesWith(re).sort()) === JSON.stringify(want.slice().sort());
  const b3 = {
    walked: csFiles.length > 100 && csFiles.includes(SCP_F) && csFiles.includes(FLAGS_F) && webFiles.length > 20,
    keyStringsOnlyInFlags: sameFiles(/flagLoadMoreOffUi/, [FLAGS_F]) && sameFiles(/flagFirstOlderPage50/, [FLAGS_F])
      && countIn(FLAGS_F, /flagLoadMoreOffUi/g) === 1 && countIn(FLAGS_F, /flagFirstOlderPage50/g) === 1,
    keyConstantsOnlyInFlags: sameFiles(/(?<![A-Za-z0-9_])LoadMoreOffUiKey(?![A-Za-z0-9_])/, [FLAGS_F]) && sameFiles(/(?<![A-Za-z0-9_])FirstOlderPage50Key(?![A-Za-z0-9_])/, [FLAGS_F]),
    lineWordsOnlyInFlags: sameFiles(/loadmoreoffui/, [FLAGS_F]) && sameFiles(/firstpage50/, [FLAGS_F])
      && countIn(FLAGS_F, /loadmoreoffui=/g) === 1 && countIn(FLAGS_F, /firstpage50=/g) === 1,
    switchPropertiesInTwoFiles: sameFiles(/(?<![A-Za-z0-9_])LoadMoreOffUi(?![A-Za-z0-9_])/, [FLAGS_F, SCP_F]) && sameFiles(/(?<![A-Za-z0-9_])FirstOlderPage50(?![A-Za-z0-9_])/, [FLAGS_F, SCP_F]),
    notInTheWebView: leaked.length === 0,
  };
  ok(F(b3).length === 0,
    '★ histcs b3 keys: the two preference keys are C#-only — `flagLoadMoreOffUi` and `flagFirstOlderPage50` and the [FLAGS] words `loadmoreoffui=` / `firstpage50=` appear once each in Spixi/Utils/SpixiFlags.cs and in no other C# file of Spixi/; the two Key constants only there; the two switch properties (LoadMoreOffUi, FirstOlderPage50) only in SpixiFlags.cs and SingleChatPage.xaml.cs; none of the six words is in any html / js / css / json of src/ or Spixi/Resources/Raw/html — no shell can read or write them, no bridge verb carries them — failing: ' + JSON.stringify(F(b3)) + (leaked.length ? ' web: ' + JSON.stringify(leaked.slice(0, 5)) : ''));

  /* ───────────────────────── b4 — no new bridge surface ───────────────────────── */
  const pushNames = [...code.matchAll(/sendUiCommand\(\s*[A-Za-z_.]+,\s*"([A-Za-z0-9_]+)"/g)].map((m) => m[1]);
  const uniq = [...new Set(pushNames)].sort();
  const b4 = {
    found: regionOk,
    sameNames: JSON.stringify(uniq) === JSON.stringify(BASE.pushNames.slice().sort()) && pushNames.length === BASE.literalPushCalls + 1,   // ★ histcs #46 r4: + ONE call of an existing name (lateRepeatPush)
    /* ★ histcs #46 r4 (S4 MINOR-1): the ONE new push call is deleteMessage's repeat of its OWN push (`deleteMessage`, the same id) inside the lambda queued in olderLatePushes — the page sends it again behind a page in flight; no new name, no new shape */
    lateRepeatPush: (() => { const d = span(code, bare, 'public void deleteMessage(byte[] msg_id, int channel)'); if (d.end < 0) return false; const t = norm(d.text); const q = t.indexOf('olderLatePushes.Enqueue('); return count(t, 'sendUiCommand(') === 2 && q > 0 && count(t, 'olderLatePushes.Enqueue(() => Utils.sendUiCommand(this, "deleteMessage", lateId));') === 1 && t.indexOf('sendUiCommand(') < q && t.lastIndexOf('sendUiCommand(') > q && count(t, 'string lateId = Crypto.hashToString(msg_id);') === 1; })(),
    sameLiterals: count(code, '"ixian:') === BASE.ixianLiterals,
    regionHasNoBridge: !/sendUiCommand|executeUiCommand|evaluateJavascript|EvaluateJavaScriptAsync|\bixian:|SetBinding|\.Source\s*=|Navigate/.test(region),
    twoTaskRuns: count(region, 'Task.Run(') === 2 && ctr(code, /Task\.Run\(/g) === BASE.taskRun + 2   // ★ histcs #46 r3: the schedule lambda + olderPostBehind
      && (() => { const pb = span(region, regionBare, 'void olderPostBehind(Action action)'); return pb.end > 0 && count(pb.text, 'Task.Run(') === 1; })(),
    /* ★ histcs #46 r3 (the delivery order): the region touches the main thread only in olderPostMarker and olderPostBehind — two posts, none elsewhere; the file holds the base's 22 + those two */
    mainThreadPostsOnlyInTwoMembers: count(region, 'MainThread.BeginInvokeOnMainThread(') === 2 && ctr(code, /MainThread\.BeginInvokeOnMainThread\(/g) === BASE.mainPost + 2
      && (() => { const a = span(region, regionBare, 'void olderPostMarker(OlderJob job)'), b = span(region, regionBare, 'void olderPostBehind(Action action)'); return a.end > 0 && b.end > 0 && count(a.text, 'MainThread.BeginInvokeOnMainThread(') === 1 && count(b.text, 'MainThread.BeginInvokeOnMainThread(') === 1; })(),
  };
  ok(F(b4).length === 0,
    '★ histcs b4 bridge: no new bridge verb, push name or push shape (the protocol is frozen) — SingleChatPage.xaml.cs holds the base\'s 56 push names (the literal first arguments of `sendUiCommand(<page>, "<name>"`), ' + BASE.literalPushCalls + ' such calls at the base and ' + BASE.ixianLiterals + ' `"ixian:` literals; the new region (loadMoreIn and its members) names no sendUiCommand / executeUiCommand / evaluateJavascript / `ixian:` and holds exactly two `Task.Run(` (the schedule lambda; ★ #46 r3: olderPostBehind) — ★ #46 r4: the file holds one MORE push call than the base (' + (BASE.literalPushCalls + 1) + ' literal calls, the same 56 names): deleteMessage\'s repeat of its own `deleteMessage` push, queued in olderLatePushes (lateRepeatPush) — the file ' + (BASE.taskRun + 2) + ' — ★ #46 r3: `MainThread.BeginInvokeOnMainThread(` is allowed in the region only in olderPostMarker and olderPostBehind (one each; the file: the base\'s ' + BASE.mainPost + ' + 2) — failing: ' + JSON.stringify(F(b4)) + ' names ' + uniq.length + '/' + BASE.pushNames.length + ' calls ' + pushNames.length + ' (base ' + BASE.literalPushCalls + ' + 1) literals ' + count(code, '"ixian:'));
}
