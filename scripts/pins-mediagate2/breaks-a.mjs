/* mediagate2 item A — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-mediagate2/breaks-a.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> <pins>`; a red row is read as its id (`★ mediagate2 <id> …`; `★ mediagate <id> …` for p6w) and the
 *                 key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (MediaWordTests.<name>) and no
 *                 other test is red.
 * The shell breaks edit the BUILT Spixi/Resources/Raw/html/<shell>.html (the pins read the built files; no generator runs) —
 * but for `build: true`: the edit is in src/, `node scripts/build-shells.mjs` runs in the copy before the pin, and the source
 * and the built shell are put back after it (the proof that the pin follows the source through the build).
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several
 * rows red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SET_BUILT = 'Spixi/Resources/Raw/html/settings.html', SET_SRC = 'src/shells/settings.html', CHAT_BUILT = 'Spixi/Resources/Raw/html/chat.html';
const SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', SPW = 'Spixi/Pages/Settings/SettingsPage.MediaWord.cs';
const SCP = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SCW = 'Spixi/Pages/Chat/SingleChatPage.MediaWord.cs';
const FLAGS = 'Spixi/Utils/SpixiFlags.cs', LAUNCH = 'Spixi/Pages/Launch/LaunchPage.xaml.cs', SAD = 'Spixi/Meta/SAutoDownload.cs';
const TESTS = 'scripts/csh/MediaWordTests.cs';
const S = ['pins-mediagate2/a-settings'], C = ['pins-mediagate2/a-chat'], K = ['pins-mediagate2/a-cs'];
const p = (prefix, keys) => keys.map((k) => prefix + k);
const CLOSED = ['tenorTap', 'giphyTap', 'noIcon', 'noRemote'], OPENED = ['tenorLoads', 'giphyLoads', 'iconSet'];
const FLIP_LINE = "if (mediaWord === 'on' || mediaWord === 'off') mediaWord = next ? 'on' : 'off';";
const WORD_LINE = "mediaWord = words.includes('mediaAutoOff') ? 'off' : (words.includes('mediaAutoOn') ? 'on' : (mediaWord === 'wait' ? 'none' : mediaWord));";
const S3_NO_WORD = ['on.sends1', 'on.pickSends1', 'on.rebuiltOn', 'off.writesKey'];
/* s7: after the move to On the tap's Off does not become the word, so the tap still sends …:1 (both document forms) */
const S7_TAP = ['wait.tapSends0', 'pane.tapSends0'];
/* s11 (b): the old path of a MOUNTED row — the cases whose page key reads On (absent, 'on', absent in pane mode) */
const OLD_ON = ['old.absent', 'old.keyOn', 'old.paneAbsent'];
const S11_KEY_TAP = OLD_ON.flatMap((c) => [c + '.key', c + '.tapSends']);
const S11_WAIT = OLD_ON.map((c) => c + '.waitOff');
const MOVE_LINE = "const mediaSwitch = (paneMode ? detailWrap : root).querySelector('.c-settings-privacy .c-settings__switch');";
const SET_LINE = "if (mediaSwitch) mediaSwitch.setAttribute('aria-checked', String(mediaRowOn()));";
const WORDS_LINE = "const words = String(list || '').split(',').map((c) => c.trim());";
/* s13: every key that reads the re-sent word in the parked document (the hub at the park, Privacy mounted before it, both directions) */
const S13_WORD = ['p1.off', 'p1.sends0', 'p1r.on', 'p1r.sends1', 'p2.inPlace', 'p2.off', 'p2.sends0', 'p2r.inPlace', 'p2r.on', 'p2r.sends1'];
/* s14 (review round 4): the warm path's real order with Privacy mounted, phone and pane — every key that reads the word there */
const WARM_P = (keys) => ['warm.phone.', 'warm.pane.'].flatMap((m) => keys.map((k) => m + k));
const READER_GET = 'Preferences.Default.Get(KEY_LOAD_PICTURES, true);\n                }\n                catch (Exception e)\n                {\n                    Logging.error("SAutoDownload.loadPicturesRead';

const BREAKS = [
  /* ── the settings shell (pin a-settings) ── */
  { id: 't1', kind: 'pins', pins: S, file: SET_BUILT, why: 'an Off word shows On and is sent as On',
    find: "function mediaRowOn() { return mediaWord === 'none' ? mediaAutoloadPref() : mediaWord === 'on'; }", replace: "function mediaRowOn() { return mediaWord === 'none' ? mediaAutoloadPref() : mediaWord !== 'wait'; }",
    /* s3: the row starts On, so the first flip is an Off (key 'off', switch Off) that still reads On (…:1, a rebuilt screen On);
       s7: the tap's Off word is sent as On (…:1), and the last Off word shows On (both document forms) */
    red: { s1: ['rowOff'], s2: ['absent.sends0', 'keyOn.rowOff', 'keyOn.sends0', 'removed.sends0'], s3: ['startsOff', 'on.writesKey', 'on.rowOn', 'off.sends0', 'off.pickSends0', 'off.rebuiltOff'],
      s7: ['wait.tapSends0', 'wait.thenOff', 'pane.tapSends0', 'pane.thenOff', 'none.thenOff'], s9: ['bothOnFirst', 'bothOffFirst', 'later.keepsOff', 'later.offSends0'], s10: ['off.rowOff', 'off.sends0'],
      /* s12: the re-sent Off shows On and a pick sends …:1; the Off document of the reverse half shows On before its On */
      s12: ['a.thenOff', 'a.sends0', 'b.off'],
      /* s13: the re-sent Off shows On (in place, after the re-present) and a pick sends …:1; the Off documents (P2r before its
         On, the reverse CONTROL) show On, and the CONTROL's pick sends …:1 */
      s13: ['p1.off', 'p1.sends0', 'p2.inPlace', 'p2.off', 'p2.sends0', 'p2r.off', 'ctlr.staleOff', 'ctlr.sends0'],
      /* s14 (round 4): the warm path's Off shows On in place and after onRepresented, and a pick sends …:1 (phone, pane) */
      s14: WARM_P(['inPlace', 'off', 'sends0']) } },
  { id: 't2', kind: 'pins', pins: S, file: SET_BUILT, why: 'a pick sends the stored key, not the word (the route that raised the copy)',
    find: "(mediaRowOn() ? '1' : '0')", replace: "(mediaAutoloadPref() ? '1' : '0')",
    red: { s2: ['absent.sends0', 'keyOn.sends0', 'removed.sends0'], s4: ['sends1'], s9: ['later.offSends0', 'later.onSends1'], s10: ['off.sends0'], s12: ['a.sends0', 'b.sends1'],
      /* s13: the picks after the re-present send the key (empty → …:1, 'off' → …:0); the CONTROL's key equals its old word */
      s13: ['p1.sends0', 'p1r.sends1', 'p2.sends0', 'p2r.sends1',
        /* round 4: the control `ctl` holds the key 'off' under its word On, so its pick sends the key (…:0) */
        'ctl.sends1'],
      /* s14 (round 4): the warm path's pick after the Off word sends the empty key (…:1) */
      s14: WARM_P(['sends0']) } },
  { id: 't3', kind: 'pins', pins: S, file: SET_BUILT, why: "the user's flip does not become the word",
    find: FLIP_LINE, replace: '',
    red: { s3: S3_NO_WORD, s7: S7_TAP } },
  { id: 't4', kind: 'pins', pins: S, file: SET_BUILT, why: 'before the first setCaps the stored key decides (not closed)',
    find: "let mediaWord = 'wait';", replace: "let mediaWord = 'none';",
    red: { s5: ['absent.rowOff', 'absent.flipWritesKey', 'keyOn.rowOff'], s7: ['wait.off', 'pane.off'], s8: ['envOnNoList.rowOff'], s10: ['noList.rowOff'], s11: S11_WAIT } },
  { id: 't5', kind: 'pins', pins: S, file: SET_BUILT, why: 'a list with neither word reads Off (the old path is lost)',
    find: "(mediaWord === 'wait' ? 'none' : mediaWord));", replace: "(mediaWord === 'wait' ? 'off' : mediaWord));",
    /* s6: the row starts Off, so the flip is an On (…:1, key 'on', a rebuilt screen On); the key 'off' half reads Off either way */
    red: { s6: ['absent.rowOn', 'absent.pickSends1', 'absent.flipSends0', 'absent.flipWritesKey', 'absent.rebuiltOff'], s7: ['none.on'], s8: ['envOffListNone.rowOn', 'envOffListNone.sends1'], s10: ['neither.rowOn', 'neither.sends1'],
      /* s11: a mounted row under a list of neither word reads Off, and its tap goes from Off (…:1) */
      s11: S11_KEY_TAP,
      /* s14 (round 4): the warm documents start under a list of neither word with an empty store, so they read Off before the word */
      s14: WARM_P(['on']) } },
  { id: 't6', kind: 'pins', pins: S, file: SET_BUILT, why: 'a mounted Privacy screen is not told the word',
    find: SET_LINE, replace: '',
    /* s7: the switch stays Off under the On word, so the tap flips it to On (…:1, key 'on', row On) and the last Off word leaves it On (both document forms) */
    red: { s7: ['wait.thenOn', 'wait.tapSends0', 'wait.tapKeyOff', 'wait.tapRowOff', 'wait.thenOff', 'pane.thenOn', 'pane.tapSends0', 'pane.tapKeyOff', 'pane.tapRowOff', 'pane.thenOff', 'none.thenOff'],
      /* s11: the mounted row stays Off under a list of neither word (its tap goes from Off); s12: the re-sent word does not move the row (a pick still sends the word) */
      s11: S11_KEY_TAP, s12: ['a.thenOff', 'b.thenOn'],
      /* s13: the row mounted before the park does not move while parked; the screen onRepresented rebuilds shows the word */
      s13: ['p2.inPlace', 'p2r.inPlace'],
      /* s14 (round 4): the warm path's mounted row does not move at the word; the screen onRepresented rebuilds shows it */
      s14: WARM_P(['inPlace']) } },
  { id: 't7', kind: 'pins', pins: S, file: SET_BUILT, why: 'the On word is read from the capability table, not from the list',
    find: "(words.includes('mediaAutoOn') ? 'on' : ", replace: "(bridge.cap('mediaAutoOn') ? 'on' : ",
    /* s9: the table still holds mediaAutoOn from the earlier list with both words, so a later list without a word reads On */
    red: { s8: ['envOnListNone.rowOff', 'envOnListNone.sends0'], s9: ['later.keepsOff', 'later.offSends0'] } },
  { id: 't8', kind: 'pins', pins: S, file: SET_BUILT, why: 'On wins when a list holds both words',
    find: "words.includes('mediaAutoOff') ? 'off' : (words.includes('mediaAutoOn') ? 'on' : ", replace: "words.includes('mediaAutoOn') ? 'on' : (words.includes('mediaAutoOff') ? 'off' : ",
    red: { s9: ['bothOnFirst', 'bothOffFirst', 'later.keepsOff', 'later.offSends0'] } },
  { id: 't9', kind: 'pins', pins: S, file: SET_BUILT, why: 'a later list without a word undoes the word',
    find: "(mediaWord === 'wait' ? 'none' : mediaWord));", replace: "'none');",
    red: { s9: ['later.keepsOff', 'later.offSends0', 'later.keepsOn', 'later.onSends1'] } },
  { id: 't10', kind: 'pins', pins: S, file: SET_BUILT, why: 'the row is built from the stored key (the row before this change)',
    find: 'mediaAutoload: mediaRowOn(),', replace: 'mediaAutoload: mediaAutoloadPref(),',
    /* every built screen shows the key (absent or a throwing store = On); the sends still carry the word. s3: the row starts On, so both
       flips go the other way (Off first: …:0, key 'off', a rebuilt screen Off; then On: …:1, key 'on', a rebuilt screen On) */
    red: { s1: ['rowOff'], s2: ['keyOn.rowOff'], s3: ['startsOff', 'on.sends1', 'on.writesKey', 'on.rowOn', 'on.pickSends1', 'on.rebuiltOn', 'off.sends0', 'off.writesKey', 'off.pickSends0', 'off.rebuiltOff'],
      s4: ['rowOn'], s5: ['absent.rowOff', 'absent.flipWritesKey', 'keyOn.rowOff'], s7: ['wait.off', 'pane.off'], s8: ['envOnNoList.rowOff'], s9: ['bothOnFirst', 'bothOffFirst', 'later.keepsOff', 'later.keepsOn'], s10: ['off.rowOff', 'noList.rowOff'],
      /* s11: a Privacy screen built before any list shows the key (absent / 'on' = On); the screen opened after the On word shows the key 'off' */
      s11: [...S11_WAIT, 'phone.wordTaken', 'pane.wordTaken'],
      /* s13: a screen built after the re-present shows the key (empty → On, 'off' → Off); the in-place moves and the picks keep the word */
      s13: ['p1.off', 'p1r.on', 'p2.off', 'p2r.on',
        /* round 4: the control `ctl` (word On, key 'off') builds its screen from the key: Off */
        'ctl.staleOn'],
      /* s14 (round 4): the screen onRepresented rebuilds on the warm path shows the empty key (On); the in-place move and the pick keep the word */
      s14: WARM_P(['off']) } },
  { id: 't11', kind: 'pins', pins: S, file: SET_BUILT, why: 'a flip whose key write failed still changes the word and is sent',
    find: '} catch (e) { ctrl.fail(); return; }', replace: '} catch (e) { ctrl.fail(); }',
    red: { s10: ['on.flipSendsNothing', 'on.wordKept'] } },
  { id: 't12', kind: 'pins', pins: S, file: SET_BUILT, why: 'the shell writes the stored key from an Off word (a new automatic write)',
    find: WORD_LINE, replace: WORD_LINE + " try { if (mediaWord === 'off') localStorage.setItem(MEDIA_AUTOLOAD_KEY, 'off'); } catch (e) {}",
    red: { s1: ['storeEmpty'], s2: ['absent.noKey', 'keyOn.keyKept'], s12: ['a.noKey'], s13: ['p1.noKey', 'p2.noKey'] } },
  { id: 't13', kind: 'pins', pins: S, file: SET_SRC, build: true, built: SET_BUILT, why: "the SOURCE loses the flip's word, then the shells are rebuilt",
    find: FLIP_LINE, replace: '',
    red: { s3: S3_NO_WORD, s7: S7_TAP } },
  { id: 't14', kind: 'pins', pins: S, file: SET_BUILT, why: 'in pane mode the word moves a switch outside the detail pane (the mounted row is not told)',
    find: MOVE_LINE, replace: "const mediaSwitch = (paneMode ? masterWrap : root).querySelector('.c-settings-privacy .c-settings__switch');",
    red: { s7: ['pane.thenOn', 'pane.tapSends0', 'pane.tapKeyOff', 'pane.tapRowOff', 'pane.thenOff'], s11: ['old.paneAbsent.key', 'old.paneAbsent.tapSends'],
      /* s14 (round 4): the warm path's pane row does not move in place (the screen onRepresented rebuilds shows the word) */
      s14: ['warm.pane.inPlace'] } },
  { id: 't15', kind: 'pins', pins: S, file: SET_BUILT, why: 'the word moves the FIRST switch of the document, whatever screen holds it (the scope of the in-place move is lost)',
    find: MOVE_LINE, replace: "const mediaSwitch = (paneMode ? detailWrap : root).querySelector('.c-settings__switch');",
    /* s11: phone — the hub's App lock is written Off and stays Off until the On list (a word-only list rebuilds no hub since
       review round 3) and the Notifications screen's "Allow notifications" is turned Off (it keeps its node); pane — the hub is
       outside the detail pane, the Notifications screen is not. The On list writes the same value back. The Privacy screen's
       first switch IS the media switch. */
    red: { s11: ['phone.hub.offKept', 'phone.hub.noWrite', 'phone.notif.offKept', 'phone.notif.noWrite', 'pane.notif.offKept', 'pane.notif.noWrite'] } },
  { id: 't16', kind: 'pins', pins: S, file: SET_BUILT, why: 'a mounted row is told the word only (the page key of the old path is lost in place)',
    find: SET_LINE, replace: "if (mediaSwitch) mediaSwitch.setAttribute('aria-checked', String(mediaWord === 'on'));",
    red: { s11: S11_KEY_TAP } },
  /* ── review round 3: the parked document (s13), the warm hub (s14), the list sends nothing (s12), the caps are kept (s11) ── */
  { id: 't17', kind: 'pins', pins: S, file: SET_BUILT, why: 'a parked document (exiting) ignores every setCaps list',
    find: WORDS_LINE, replace: 'if (exiting) return; ' + WORDS_LINE,
    /* the row moves nowhere while parked, and the screen built after onRepresented shows the OLD word (a pick sends it) */
    red: { s13: S13_WORD } },
  { id: 't18', kind: 'pins', pins: S, file: SET_BUILT, why: 'a parked document does not take the word (the list is read, the word is not)',
    find: WORD_LINE, replace: 'if (!exiting) ' + WORD_LINE,
    red: { s13: S13_WORD } },
  { id: 't19', kind: 'pins', pins: S, file: SET_BUILT, why: 'the re-present forgets the word (the page key decides again)',
    find: 'onRepresented() {', replace: "onRepresented() { mediaWord = 'none';",
    /* P1 / P2: the empty store reads On; P1r / P2r: the key 'off' reads Off. The in-place moves come before onRepresented and
       hold. Round 4: the control `ctl` holds the key 'off' OPPOSITE to its word On, so it reads Off and its pick sends …:0 (red
       in the control itself); `ctlr` (word Off, key 'off') reads the key as its word does and stays green. s14: the warm
       path's documents (empty store) read On after onRepresented and a pick sends …:1 (phone, pane) */
    red: { s13: ['p1.off', 'p1.sends0', 'p1r.on', 'p1r.sends1', 'p2.off', 'p2.sends0', 'p2r.on', 'p2r.sends1', 'ctl.staleOn', 'ctl.sends1'],
      s14: WARM_P(['off', 'sends0']) } },
  { id: 't20', kind: 'pins', pins: S, file: SET_BUILT, why: 'a list of the word alone rebuilds the hub and flushes a save (the round-3 fix undone)',
    find: 'if (words.some(isWord) && words.every((c) => !c || isWord(c))) return;', replace: '',
    /* round 4: the warm path's word-only list queues a rebuild that lands after onRepresented (`warm.sameHub`); the load
       lists of realOn / realOff take the base path either way */
    red: { s14: ['sameHub', 'dirty.noApply', 'dirty.noToast', 'dirty.sameHub', 'warm.sameHub'] } },
  { id: 't21', kind: 'pins', pins: S, file: SET_BUILT, why: 'a one-word list sends the auto-download setting with the new word (the list itself sends)',
    find: WORD_LINE, replace: WORD_LINE + " if (words.filter(Boolean).length === 1 && bridge.cap('photoAutoDl')) sendAutoDl(state.photoAutoDl);",
    /* s14 round 4: the warm path's one-word list sends too (the hub document and the two Privacy documents hold photoAutoDl) */
    red: { s12: ['a.listSendsNothing', 'b.listSendsNothing'], s13: ['p1.quiet', 'p1r.quiet', 'p2.quiet', 'p2r.quiet'], s14: ['nothingSent', 'warm.quiet', ...WARM_P(['quiet'])] } },
  { id: 't22', kind: 'pins', pins: S, file: SET_BUILT, why: 'a one-word list deletes every cap first',
    find: WORDS_LINE, replace: WORDS_LINE + ' if (words.filter(Boolean).length === 1) for (const k of Object.keys(bridge.capabilities)) delete bridge.capabilities[k];',
    /* s11: the rebuilt hub has no Notifications row. s13: the parked lists are one word, so the screen built after the re-present
       has no auto-download row (the photoAutoDl cap is gone) and no pick is made — a missing row is a false key, not a throw */
    red: { s11: ['phone.capsKept', 'pane.capsKept'], s13: ['p1.sends0', 'p1r.sends1', 'p2.sends0', 'p2r.sends1'],
      /* s14 round 4: the same on the warm path — the screen onRepresented rebuilds has no auto-download row, so no pick is made */
      s14: WARM_P(['sends0']) } },
  { id: 't23', kind: 'pins', pins: S, file: SET_BUILT, why: 'a parked document rebuilds its hub on a push (the latch no longer stops a rebuild) — the proof of s13 `parked`',
    find: "if (exiting || rebuildQueued) return;          // no rebuild once the page is exiting (flicker guard, #199)\n    rebuildQueued = true;\n    requestAnimationFrame(() => { rebuildQueued = false; if (!exiting) rebuildHub(); });",
    replace: "if (rebuildQueued) return;\n    rebuildQueued = true;\n    requestAnimationFrame(() => { rebuildQueued = false; rebuildHub(); });",
    red: { s13: ['p1.parked'] } },
  /* ── review round 4: C#'s load list with the word LAST takes the base path (s14 realOn / realOff) ── */
  { id: 't24', kind: 'pins', pins: S, file: SET_BUILT, why: 'a list that ENDS in a word is read as the word alone (C#\'s load list, the word last, skips the rebuild and the flush)',
    find: 'if (words.some(isWord) && words.every((c) => !c || isWord(c))) return;', replace: 'if (isWord(words[words.length - 1])) return;',
    red: { s14: ['realOn.newHub', 'realOn.apply', 'realOn.toast', 'realOff.newHub', 'realOff.apply', 'realOff.toast'] } },
  /* ── the chat shell (pin a-chat) ── */
  { id: 'h1', kind: 'pins', pins: C, file: CHAT_BUILT, why: 'a re-sent Off is not taken by an open document (On → Off)',
    find: "words.includes('mediaAutoOff') ? 'off' : ", replace: "(mediaWord === 'wait' && words.includes('mediaAutoOff')) ? 'off' : ",
    red: { c1: [...CLOSED, 'oneRender', 'staysClosed'] } },
  { id: 'h2', kind: 'pins', pins: C, file: CHAT_BUILT, why: 'a re-sent On is not taken by an open document (Off → On)',
    find: "(words.includes('mediaAutoOn') ? 'on' : ", replace: "((mediaWord === 'wait' && words.includes('mediaAutoOn')) ? 'on' : ",
    red: { c2: [...OPENED, 'oneRequestEach', 'oneRender'] } },
  { id: 'h3', kind: 'pins', pins: C, file: CHAT_BUILT, why: 'every re-sent word re-renders the log, whether or not the gate changed',
    find: '|| autoBefore !== mediaAutoloadOn()) && firstRenderDone) renderLog();', replace: '|| true) && firstRenderDone) renderLog();',
    red: { c3: ['on.noRebuild', 'on.noNewRequest', 'off.noRebuild'], c4: ['off.noRebuild', 'on.noRebuild'] } },
  { id: 'h4', kind: 'pins', pins: C, file: CHAT_BUILT, why: 'a changed gate renders the log a second time, one task later',
    find: '|| autoBefore !== mediaAutoloadOn()) && firstRenderDone) renderLog();', replace: '|| autoBefore !== mediaAutoloadOn()) && firstRenderDone) { renderLog(); setTimeout(renderLog, 0); }',
    red: { c1: ['oneRender'], c2: ['oneRequestEach', 'oneRender'] } },
  { id: 'h5', kind: 'pins', pins: C, file: CHAT_BUILT, why: "the page key 'off' is not honoured under a re-sent On",
    find: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'off'; } catch (_) { return true; }", replace: "localStorage.getItem(MEDIA_AUTOLOAD_KEY) !== 'offf'; } catch (_) { return true; }",
    /* the On document is open at first; the re-sent Off then closes it and the re-sent On opens it again (a rebuild each, requests) */
    red: { c4: ['closedFirst', 'off.noRebuild', 'on.noRebuild', ...p('end.', CLOSED), 'noRequest'] } },
  { id: 'h6', kind: 'pins', pins: C, file: CHAT_BUILT, why: 'a document is not closed before its first setCaps',
    find: "if (mediaWord === 'wait' || mediaWord === 'off') return false;", replace: "if (mediaWord === 'waitt' || mediaWord === 'off') return false;",
    /* the history loads before any list, so every "0 requests" of the Off half is lost too */
    red: { c5: [...p('before.', CLOSED), 'before.noRequest', 'off.early', 'off.ownList', 'on.closedBefore'] } },
  /* ── the C# text (pin a-cs) ── */
  { id: 'k1a', kind: 'pins', pins: K, file: SP, why: 'the Settings page does not append the word',
    find: 'caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);', replace: 'Utils.sendUiCommand(this, "setCaps", caps);',
    red: { k1: ['send', 'sendOnce'] } },
  { id: 'k1b', kind: 'pins', pins: K, file: SP, why: 'the verb writes the copy directly (no open chat page hears it)',
    find: 'writeLoadPictures(autoDlPictures);', replace: 'SAutoDownload.loadPictures = autoDlPictures;',
    red: { k1: ['verb', 'writeOnce', 'noDirectWrite'], k4: ['copyWriters'] } },
  { id: 'k2a', kind: 'pins', pins: K, file: SPW, why: 'the copy is not read back after the write',
    find: 'before, SAutoDownload.loadPicturesRead, MediaAutoFlags.AutoWord)', replace: 'before, value, MediaAutoFlags.AutoWord)',
    red: { k2: ['write', 'whole', 'writeReader'] } },
  { id: 'k2b', kind: 'pins', pins: K, file: SPW, why: 'the settings word does not ask its switch',
    find: 'MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);', replace: 'MediaWordFlags.settingsWord(true, SAutoDownload.loadPicturesRead);',
    red: { k2: ['cap', 'whole'], k4: ['switches'] } },
  { id: 'k2c', kind: 'pins', pins: K, file: SPW, why: 'the re-send does not ask its switch',
    find: 'MediaWordFlags.resendWord(MediaWordFlags.Resend, before,', replace: 'MediaWordFlags.resendWord(true, before,',
    red: { k2: ['write', 'whole'], k4: ['switches'] } },
  { id: 'k2d', kind: 'pins', pins: K, file: SPW, why: 'the settings word reads the old getter (a failed read would show On)',
    find: 'MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);', replace: 'MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPictures);',
    red: { k2: ['cap', 'whole', 'capReader'] } },
  { id: 'k2e', kind: 'pins', pins: K, file: SPW, why: 'the copy before the write is read with the old getter (a failed read is not unknown)',
    find: 'bool? before = SAutoDownload.loadPicturesRead;', replace: 'bool? before = SAutoDownload.loadPictures;',
    red: { k2: ['write', 'whole', 'writeReader'] } },
  { id: 'k2f', kind: 'pins', pins: K, file: SAD, why: 'the reader returns On when the read throws (not unknown)',
    find: 'return null;', replace: 'return true;',
    red: { k2: ['reader'] } },
  { id: 'k2g', kind: 'pins', pins: K, file: SPW, why: "the re-present's catch logs the exception's message (a value)",
    find: '"resendSettingsWord failed: " + e.GetType().Name', replace: '"resendSettingsWord failed: " + e.Message',
    red: { k2: ['resend', 'whole', 'oneLog'] } },
  { id: 'k3a', kind: 'pins', pins: K, file: SCW, why: 'the chat page sends without the document check',
    find: '&& selfAvatarDoc && word.Length > 0)', replace: '&& word.Length > 0)',
    red: { k3: ['hear', 'whole'] } },
  { id: 'k3b', kind: 'pins', pins: K, file: SCW, why: "the catch logs the exception's message (a value)",
    find: 'e.GetType().Name', replace: 'e.Message',
    red: { k3: ['hear', 'whole', 'typeOnly'] } },
  { id: 'k3c', kind: 'pins', pins: K, file: SCP, why: 'onLoad becomes async (an await could stand between the field and the push)',
    find: 'private void onLoad()', replace: 'private async void onLoad()',
    red: { k3: ['docField'] } },
  { id: 'k3d', kind: 'pins', pins: K, file: SCW, why: 'a list with an empty word is sent (it would end the wait of a document with no word)',
    find: '&& selfAvatarDoc && word.Length > 0)', replace: '&& selfAvatarDoc)',
    red: { k3: ['hear', 'whole'] } },
  { id: 'k3e', kind: 'pins', pins: K, file: SCW, why: 'the chat page reads the copy itself in place of the word it is given',
    find: 'if (!isDisposed && friend != null', replace: 'word = MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SPIXI.Meta.SAutoDownload.loadPictures); if (!isDisposed && friend != null',
    red: { k3: ['hear', 'whole', 'noRead'] } },
  { id: 'k4a', kind: 'pins', pins: K, file: LAUNCH, why: 'a second caller of the re-send',
    find: 'SAutoDownload.loadPictures = false;', replace: 'SAutoDownload.loadPictures = false; foreach (var p in Utils.getChatPages()) p.onMediaWordChanged(",mediaAutoOff");',
    red: { k4: ['hearers'] } },
  { id: 'k4b', kind: 'pins', pins: K, file: SCP, why: 'the document field is reset by a second statement',
    find: 'selfAvatarDoc = true;', replace: 'selfAvatarDoc = true; selfAvatarDoc = false;',
    red: { k4: ['docFieldWrites'] } },
  { id: 'k6a', kind: 'pins', pins: K, file: SP, why: 'a parked page shown again is not told the word (the call left onRepresentedNative)',
    find: 'pushIgnoredRequests(); resendSettingsWord();', replace: 'pushIgnoredRequests();',
    /* prefix / noExit: the span from the body's `{` to the call does not exist without the call */
    red: { k6: ['call', 'callLine', 'onlyCaller', 'prefix', 'noExit'] } },
  { id: 'k6b', kind: 'pins', pins: K, file: SP, why: 'onLoad sends the word twice (a second caller)',
    find: 'pushIgnoredRequests();               // the list of declined requests', replace: 'pushIgnoredRequests(); resendSettingsWord();               // the list of declined requests',
    red: { k6: ['onlyCaller'] } },
  { id: 'k6c', kind: 'pins', pins: K, file: SPW, why: 'an empty word is sent (the switch OFF would end the old path)',
    find: 'if (word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);', replace: 'Utils.sendUiCommand(this, "setCaps", word);',
    red: { k2: ['resend', 'whole'], k6: ['guard'] } },
  { id: 'k6d', kind: 'pins', pins: K, file: SPW, why: 'the re-present sends a constant word, not the copy as read',
    find: 'string word = mediaWordCap();', replace: 'string word = ",mediaAutoOn";',
    red: { k2: ['resend', 'whole'], k6: ['fixedWord'] } },
  { id: 'k6e', kind: 'pins', pins: K, file: SP, why: 'the re-present leaves onRepresentedNative before the call (a return in front of it)',
    find: 'exitLatchTick = 0;   // a page that is shown again may exit again', replace: 'exitLatchTick = 0; if (isPaneMode) return;   // a page that is shown again may exit again',
    red: { k6: ['prefix', 'noExit'] } },
  { id: 'k5f', kind: 'pins', pins: K, file: TESTS, why: 'a test of the real SAutoDownload.cs is renamed (the count of tests holds)',
    find: 'public void reader_absent_is_on()', replace: 'public void reader_absent_reads_on()',
    red: { k5: ['harness'] } },
  { id: 'k5g', kind: 'pins', pins: K, file: TESTS, why: 'the attribute of a test of the real SAutoDownload.cs is commented out (the name and its text stand; csh no longer runs it)',
    find: '    [TestMethod]\n    public void reader_absent_is_on()', replace: '    // [TestMethod]\n    public void reader_absent_is_on()',
    red: { k5: ['harness'] } },
  { id: 'k5e', kind: 'pins', pins: K, file: FLAGS, why: 'two unknown reads count as "no change" (an unknown copy is not re-sent as Off)',
    find: '(before == null || before != after)', replace: '(before != after)',
    red: { k5: ['resend'] } },
  { id: 'k5a', kind: 'pins', pins: K, file: FLAGS, why: 'the re-send rule does not ask its switch',
    find: 'resendOn && (before == null || before != after) ?', replace: '(before == null || before != after) ?',
    red: { k5: ['resend'] } },
  { id: 'k5b', kind: 'pins', pins: K, file: FLAGS, why: 'a throwing store logs the exception message and turns both OFF',
    find: 'catch (Exception) { return 3; }', replace: 'catch (Exception e) { Logging.error("mediaword " + e.Message); return 0; }',
    red: { k5: ['reads', 'oneLog'] } },
  { id: 'k5c', kind: 'pins', pins: K, file: FLAGS, why: 'the settings word reads an unknown copy as On',
    find: 'MediaAutoFlags.capWord(switchOn, copy == true);', replace: 'MediaAutoFlags.capWord(switchOn, copy != false);',
    red: { k5: ['settingsWord'] } },
  { id: 'k5d', kind: 'pins', pins: K, file: TESTS, why: 'the harness loses a test of the word rules',
    find: '    [TestMethod]\n    public void settings_word_unknown_copy_is_off()', replace: '    public void settings_word_unknown_copy_is_off()',
    red: { k5: ['harness'] } },
  /* ── a re-based pin keeps its rule: MediaAutoFlags has a closed list of namers, and the chat partial is no longer on it (pins-mediagate/b-page b2) ── */
  { id: 'p6w', kind: 'pins', pins: ['pins-mediagate/b-page'], file: SCW, why: 'the chat partial names MediaAutoFlags again (it reads the chat word\'s switch itself)',
    find: 'if (!isDisposed && friend != null', replace: 'if (MediaAutoFlags.AutoWord && !isDisposed && friend != null',
    red: { b2: ['namers'] } },
  /* ── the C# rule, executed (csh MediaWordTests) — the two tests over unknown reads walk the whole rule (switches, change,
     read-back), so every fault of resendWord turns them red as well ── */
  { id: 'c1', kind: 'csh', file: FLAGS, why: 'the word is sent again when the copy did NOT change',
    find: 'resendOn && (before == null || before != after) ?', replace: 'resendOn && (before == null || before == after) ?',
    red: ['resend_nothing_when_the_copy_did_not_change', 'resend_word_is_the_new_copy', 'resend_reads_both_switches', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c2', kind: 'csh', file: FLAGS, why: 'the re-send does not ask its switch',
    find: 'resendOn && (before == null || before != after) ?', replace: '(before == null || before != after) ?',
    red: ['resend_nothing_with_its_switch_off', 'resend_word_is_the_new_copy', 'resend_reads_both_switches', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c3', kind: 'csh', file: FLAGS, why: 'the word sent again is the OLD copy',
    find: 'MediaAutoFlags.capWord(autoWordOn, after == true) : "";', replace: 'MediaAutoFlags.capWord(autoWordOn, before == true) : "";',
    red: ['resend_word_is_the_new_copy', 'resend_reads_both_switches', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c4', kind: 'csh', file: FLAGS, why: 'an absent settings-word key reads 0',
    find: 'Preferences.Default.Get(SettingsWordKey, 1)', replace: 'Preferences.Default.Get(SettingsWordKey, 0)',
    red: ['flags_absent_is_on', 'flags_stored_zero_acts_only_in_dev_mode', 'flags_own_switches'] },
  { id: 'c5', kind: 'csh', file: FLAGS, why: 'a stored 0 acts outside dev mode',
    find: 'return of(Preferences.Default.Get("devMode", false),', replace: 'return of(true,',
    red: ['flags_stored_zero_acts_only_in_dev_mode'] },
  { id: 'c6', kind: 'csh', file: FLAGS, why: 'the [FLAGS] line carries a whole number',
    find: '" resend=" + (b >> 1 & 1);', replace: '" resend=" + (b >> 1);',
    red: ['flags_line_text'] },
  { id: 'c7', kind: 'csh', file: FLAGS, why: 'a throwing store turns both switches OFF',
    find: 'catch (Exception) { return 3; }', replace: 'catch (Exception) { return 0; }',
    red: ['flags_a_throwing_store_is_on'] },
  { id: 'c8', kind: 'csh', file: FLAGS, why: 'a word is sent again although the chat word has none (its switch OFF)',
    find: 'MediaAutoFlags.capWord(autoWordOn, after == true) : "";', replace: 'MediaAutoFlags.capWord(true, after == true) : "";',
    red: ['resend_nothing_without_a_word', 'resend_word_is_the_new_copy', 'resend_reads_both_switches', 'resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c9', kind: 'csh', file: FLAGS, why: 'an absent re-send key reads 0',
    find: 'Preferences.Default.Get(ResendKey, 1)', replace: 'Preferences.Default.Get(ResendKey, 0)',
    red: ['flags_absent_is_on', 'flags_stored_zero_acts_only_in_dev_mode', 'flags_own_switches', 'flags_read_lazily_one_line'] },
  { id: 'c10', kind: 'csh', file: FLAGS, why: 'the settings word reads an unknown copy as On (fails open)',
    find: 'MediaAutoFlags.capWord(switchOn, copy == true);', replace: 'MediaAutoFlags.capWord(switchOn, copy != false);',
    red: ['settings_word_unknown_copy_is_off'] },
  { id: 'c11', kind: 'csh', file: FLAGS, why: 'the re-sent word reads an unknown read-back as On (fails open)',
    find: 'MediaAutoFlags.capWord(autoWordOn, after == true) : "";', replace: 'MediaAutoFlags.capWord(autoWordOn, after != false) : "";',
    red: ['resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  { id: 'c12', kind: 'csh', file: FLAGS, why: 'two unknown reads count as "no change" (nothing is sent when neither read is known)',
    find: '(before == null || before != after)', replace: '(before != after)',
    red: ['resend_unknown_read_sends_off_or_a_known_on_read_back', 'resend_never_on_without_a_read_back_of_on'] },
  /* ── the reader, the old getter and the setter, executed (csh MediaWordTests over the REAL SAutoDownload.cs) ── */
  { id: 'c13', kind: 'csh', file: SAD, why: 'the reader returns Off on a throwing store (a known value, not unknown)',
    find: 'return null;', replace: 'return false;',
    red: ['reader_a_throwing_store_is_unknown'] },
  { id: 'c14', kind: 'csh', file: SAD, why: 'the reader reads another key of the class',
    find: READER_GET, replace: READER_GET.replace('KEY_LOAD_PICTURES', 'KEY_SETTING'),
    red: ['reader_stored_value'] },
  { id: 'c15', kind: 'csh', file: SAD, why: 'the setter stores the value under another key',
    find: 'Preferences.Default.Set(KEY_LOAD_PICTURES, value);', replace: 'Preferences.Default.Set(KEY_SETTING, value);',
    red: ['setter_stores_the_value'] },
  { id: 'c16', kind: 'csh', file: SAD, why: 'the old getter turns Off on a throwing store (the recorded inherited fail-open changes unseen)',
    find: 'return true;', replace: 'return false;',
    red: ['old_getter_a_throwing_store_is_on_inherited'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'mediagate2-break-a-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ mediagate2? (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → the red test names of MediaWordTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^MediaWordTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, others: lines.filter((l) => !/^MediaWordTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    const pins = [...new Set(selected.filter((b) => b.kind === 'pins').flatMap((b) => b.pins))];
    if (pins.length) { const c = runPins(pins); notes.push(pins.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  const builtBefore = b.build ? readFileSync(join(copy, b.built)) : null;
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (b.build) {
      const g = run(['scripts/build-shells.mjs']);
      if (g.status !== 0) throw new Error('build-shells failed (exit ' + g.status + '): ' + (String(g.stderr) + String(g.stdout)).slice(-400));
      if (readFileSync(join(copy, b.built)).equals(builtBefore)) throw new Error('the rebuilt ' + b.built + ' did not change');
    }
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.mine, b.red.slice().sort()) && got.others.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan) && Object.keys(plan).length > 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); if (builtBefore) writeFileSync(join(copy, b.built), builtBefore); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
