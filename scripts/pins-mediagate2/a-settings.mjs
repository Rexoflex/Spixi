/* ==== mediagate2 a-settings — Settings › Privacy "Load pictures and GIFs" shows C#'s word, and a pick sends it back ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/settings.html in jsdom, through the shell's own pushes
 * (executeUiCommand, base64 arguments: setCaps, setPhotoAutoDl, openScreen, setLockEnabled, setNickname, and for s13 / s14 C#'s
 * park and re-present: onExitRequest, setLastBackup, setIgnoredRequests, setCapDev, onRepresented) and real clicks on the row, the sheet, the switch and the
 * hub's App lock switch. The page store is an in-memory localStorage the kit installs before the shell parses; "empty store" = no key.
 * The outgoing commands are captured at the Location href setter. The word is C#'s text, appended to a caps list as C#
 * appends it (",mediaAutoOn" / ",mediaAutoOff").
 *   s1 Off word        — empty store + `mediaAutoOff`: the row shows Off, the store stays empty (the shell writes no key
 *                        for a word), nothing is sent.
 *   s2 a pick sends it — word Off: a pick in "Download photos automatically" sends `…:0` with the key absent, with the key
 *                        'on', and after another writer removed the key (the key is not read, not written).
 *   s3 the user's flip — word Off: the flip On sends `…:1` and writes 'on'; from then the word is On (a pick sends `…:1`, a
 *                        rebuilt screen shows On); the flip Off sends `…:0`, writes 'off', and a pick sends `…:0`.
 *   s4 On word         — `mediaAutoOn` + the key 'off': the row shows On (C#'s value), a pick sends `…:1`, the key stays.
 *   s5 before setCaps  — no setCaps yet: the row shows Off with the key absent and with the key 'on'; there is no
 *                        auto-download row; a flip writes the key and sends nothing (no `photoAutoDl` cap).
 *   s6 neither word    — a list with neither word: the key decides as before the word — absent → On and a pick sends `…:1`;
 *                        the flip Off writes 'off' and sends `…:0`; a key another writer removed reads On again (`…:1`);
 *                        the key 'off' → Off and `…:0`.
 *   s7 a mounted screen — a Privacy screen mounted before the word shows the word when it arrives, in place (the same
 *                        node), in both directions; after the move to On a tap sends the user's new value (`…:0`, the
 *                        key 'off', the row Off); the same moves in pane mode (`?pane=1`, the screen in the detail pane);
 *                        no other switch of the screen moves.
 *   s8 the list only   — the word is read from the setCaps ARGUMENT: `SPIXI_ENV.capabilities.mediaAutoOn` with no setCaps
 *                        → Off; with a list of neither word the key decides whatever SPIXI_ENV.capabilities holds.
 *   s9 lists           — a list with both words (either order) is Off; a later list without a word undoes neither an Off
 *                        nor an On.
 *   s10 a store that throws — On word → On and `…:1` (a failed flip sends nothing and leaves the word); Off word → Off and
 *                        `…:0`; neither word → On and `…:1` (as before the word); no setCaps → Off.
 *   s11 the scope of the move — (a) with the HUB mounted (after setLockEnabled('True'): its App lock switch is On) and then
 *                        with the Notifications screen mounted (its first switch "Allow notifications" is On), the lists
 *                        `,mediaAutoOff` and `,mediaAutoOn` move NO switch of the document: every `.c-settings__switch`
 *                        keeps its aria-checked, and no aria-checked write changes a value (a MutationObserver over the
 *                        document, so a write that a later rebuild hides is seen too); phone and pane mode; the word was
 *                        taken (a Privacy screen opened after it shows On over the page key 'off'); `capsKept` — after the lists the lock
 *                        push again (the same value) rebuilds the hub, and the NEW hub still holds its Notifications row
 *                        (the lists reset no cap; a missing row is that key, not a throw). (b) the old path of a
 *                        MOUNTED row: Privacy opened with no list (Off), then a list with neither word → the row equals the
 *                        page key in place (the same switch node): absent → On, 'off' → Off, 'on' → On (pane mode: absent →
 *                        On), and a tap of the row goes from that value (`…:0` from On, `…:1` from Off; the screen was built
 *                        before the photoAutoDl cap, so it has no auto-download row to pick in).
 *   s12 the re-present — a Privacy screen mounted with the word On (from a full list), then the ONE-word list `,mediaAutoOff`
 *                        (as C#'s resendSettingsWord sends it, with its leading comma) → the row shows Off in place and a pick
 *                        sends `…:0` (the empty store would read On; the shell writes no key); the reverse: Off (the page key
 *                        'off') then `,mediaAutoOn` → On in place and a pick sends `…:1`, the key stays 'off'; `listSendsNothing` (both
 *                        halves) — the one-word list itself sends nothing (a pick sends the word, the list does not).
 *   s13 the parked document — C#'s real order on a document that PARKED (each loaded as C#'s onLoad pushes: the list, then
 *                        the backup stamp and the Declined list): onExitRequest → `ixian:back` (a second request sends
 *                        nothing: `back`); while parked the SAME stamp (setLastBackup), the SAME Declined list
 *                        (setIgnoredRequests), the word alone, then setCapDev('0') (onRepresentedNative's order) — the parked document
 *                        sends nothing (`quiet`), and the hub does not rebuild (`p1.parked`: the dev cap of the first
 *                        list is revoked, so a document that is not latched would replace its hub) — then onRepresented.
 *                        P1 (the hub on screen at the park): On (store empty) → `,mediaAutoOff` → Privacy opened after
 *                        the re-present shows Off and a pick sends `…:0`, no key; P1r: Off + the key 'off' →
 *                        `,mediaAutoOn` → On, `…:1`, the key stays. P2 / P2r: Privacy mounted BEFORE the exit — the word
 *                        moves the row in place while parked (`inPlace`), onRepresented REBUILDS the screen (`rebuilt`: a
 *                        new node) and it shows the word; a pick sends it. The CONTROL (`ctl` / `ctlr`: the same order with
 *                        NO re-sent list) shows the old word and a pick sends it (`…:1` / `…:0`) — the re-sent list is
 *                        what changes the value, not the re-present itself; `ctl` holds the page key 'off' OPPOSITE to its
 *                        word On, so a re-present that drops the word for the key is red in the control too (break t19).
 *   s14 a warm hub      — a document that is NOT parked with the hub on screen (settingsApply on): `,mediaAutoOff` keeps
 *                        the SAME hub node (`sameHub`) and sends nothing; after an App lock tap (`ixian:lock:on`; onLock
 *                        sets dirtyLock and waits for C#'s echo) `,mediaAutoOn` sends no `ixian:apply:`, shows no
 *                        "Settings saved" toast and keeps the hub; a list with the word AND another cap
 *                        (`,mediaAutoOff,encpass`) rebuilds the hub and flushes (`ixian:apply:Ana`, one toast) — on a
 *                        second document after the same tap; the empty list '' rebuilds and flushes too, on a third (the
 *                        base path; each document is dirty by its own tap, so a fault of one phase does not move another).
 *                        `realOn` / `realOff` — C#'s LOAD list in its order with the word LAST (LOAD_LIST + `,mediaAutoOn` /
 *                        `,mediaAutoOff`), each on its own dirty document: a new hub node, `ixian:apply:Ana`, one toast (a
 *                        rule that reads only the last name is break t24). `warm` — the warm path's real order on a document
 *                        that never exited (the same stamp, the same Declined list, `,mediaAutoOff`, setCapDev('0'),
 *                        onRepresented, then three settles): the hub on screen is the SAME node and nothing is sent;
 *                        `warm.phone` / `warm.pane` — the same order with Privacy mounted (phone; the detail pane of
 *                        ?pane=1): the row moves in place at the word, nothing is sent, after onRepresented the row shows Off
 *                        and a pick sends `…:0`.
 * LIMITS: jsdom lays nothing out; "shows" = the switch's aria-checked. The row's label is the English string. C#'s half
 *   (which word, when it is sent, the write of the copy) is csh MediaWordTests and pin a-cs; the real WebView's store and
 *   the real push order are the walk's. s5's "no auto-download row" holds only for a document whose caps come from setCaps
 *   (C# sets no SPIXI_ENV). Promise, message and network waits of the page are not driven. s11 (a) covers the screens it
 *   mounts (the hub, Notifications) and the switches they hold in this build; a screen it does not mount is not covered. s12 / s13
 *   hold what the shell does with the one-word list (s13 in C#'s order of SpixiContentPage's re-present, phone mode only: the
 *   park is narrow-only; the pane's exit heal is not driven); that C# sends it on each re-present is pin a-cs k6 (text); not walked (no walk route changes the copy while Account is
 *   parked); the WebView order is the BE review's. The word-only rule (`words.some(isWord) && words.every(…)`) is pinned for
 *   the lists C# sends: its two load-list shapes with the word LAST (s14 realOn / realOff) and its one-word lists `,mediaAutoOn` /
 *   `,mediaAutoOff` (SpixiFlags.cs:1159; s12–s14). Other word-only shapes (both words with no other cap, a word with empty
 *   entries in the middle) are not sent by C# and not pinned. LOAD_LIST is an Android build's list without the flag-gated caps
 *   (whatsnew, topsurface, moments, addrhelp) and the dev cap. s14 `warm` sends setCapDev('0') to a document without the dev
 *   cap (a no-op, as on a phone not in dev mode); a revoked dev cap rebuilds the hub, as before this batch.
 * Deliberate breaks (#802): scripts/pins-mediagate2/breaks-a.mjs — one edit each (the BUILT settings.html, or the source
 *   and a rebuild). */
import { aKit, KEY } from './a-kit.mjs';

const LABEL = 'Load pictures and GIFs';
/* C#'s backup stamp (unix seconds) and Declined list, pushed at load and again, the SAME, on a re-present (s13, s14) */
const STAMP = '1764000000', IGN = 'AbcDeclined1';
/* a part of C#'s settings list (SettingsPage.onLoad); the word follows it as C# appends it */
const CAPS = 'settingsApply,photoPreviews,readReceipts,typing,hideOnline,photoAutoDl';
/* C#'s whole load list in its order (SettingsPage.xaml.cs:261-316, an Android build: the fixed caps and paymentAuth /
   pushProvider / rate; the flag-gated whatsnew, topsurface, moments, addrhelp and the dev cap left out); the word follows it */
const LOAD_LIST = 'settingsApply,backupInline,downloadsInline,encpass,encpassInline,globalNotifications,ignoredRequests,callRingtone,paymentAuth,pushProvider,readReceipts,typing,hideOnline,photoAutoDl,rate,hints,photoPreviews';

export default async function (h) {
  const { boot, need, until, settle, row } = aKit(h);
  const T = '★ mediagate2';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* caps === undefined → NO setCaps push at all */
  const open = async (keep, { caps, store, env } = {}) => {
    const s = keep(await boot('settings.html', { store, env }));
    if (caps !== undefined) { s.push('setCaps', caps); s.push('setPhotoAutoDl', 'off'); }
    await settle(s);
    return s;
  };
  const media = (s) => [...s.d.querySelectorAll('.c-settings-privacy .c-settings__switch')].find((x) => x.getAttribute('aria-label') === LABEL) || null;
  const isOn = (s) => { const m = media(s); return m ? m.getAttribute('aria-checked') === 'true' : null; };
  const autoRow = (s) => s.d.querySelector('.c-settings-privacy [data-pref="photoAutoDl"]');
  const dl = (s, from) => s.sent.slice(from).filter((c) => c.startsWith('ixian:photoAutoDl:'));
  const openPrivacy = async (s) => {
    const hubRow = s.d.querySelector('[data-setting-key="privacy"]');
    if (!hubRow) throw new Error('no Privacy row on the hub');
    hubRow.click();
    await need('the Privacy screen with its media switch', () => media(s));
  };
  /* C# asks for the Privacy screen again: the shell builds a new screen from its state */
  const rebuild = async (s) => {
    const old = media(s);
    s.push('openScreen', 'privacy');
    await need('a rebuilt Privacy screen', () => old && !old.isConnected && media(s));
  };
  /* a pick in the "Download photos automatically" sheet, then C#'s echo → the photoAutoDl commands the pick sent */
  const pick = async (s, value, text) => {
    const r = autoRow(s);
    if (!r) throw new Error('no auto-download row');
    const n0 = s.sent.length;
    r.querySelector('button.c-settings__row').click();
    await need('the option sheet', () => s.d.querySelectorAll('.c-settings__opt').length === 3);
    [...s.d.querySelectorAll('.c-settings__opt')].find((o) => o.textContent.trim() === text).click();
    await settle(s);
    const got = dl(s, n0);
    s.push('setPhotoAutoDl', value);   // C#'s echo of the stored setting: it resolves the pick and the sheet closes
    await need('the option sheet to close', () => s.d.querySelectorAll('.c-settings__opt').length === 0);
    return got;
  };
  const flip = async (s) => { const n0 = s.sent.length; media(s).click(); await settle(s); return dl(s, n0); };
  const quiet = (s) => s.errs.length === 0;

  await row(T + ' s1 Off word: an EMPTY page store + a setCaps list with `mediaAutoOff` → the Privacy row "Load pictures and GIFs" shows Off, the store stays empty (the shell writes no key for a word) and no ixian:photoAutoDl is sent', async (r, keep) => {
    const s = await open(keep, { caps: CAPS + ',mediaAutoOff' });
    await openPrivacy(s);
    r.rowOff = isOn(s) === false;
    r.autoRow = !!autoRow(s);
    r.storeEmpty = s.store.size === 0;
    r.nothingSent = dl(s, 0).length === 0;
    r.noErr = quiet(s);
  });

  await row(T + ' s2 a pick sends the word: with `mediaAutoOff`, a pick in "Download photos automatically" sends ixian:photoAutoDl:<pick>:0 — with the key absent, with the key \'on\', and after another writer removed the key; the pick writes no key', async (r, keep) => {
    const a = await open(keep, { caps: CAPS + ',mediaAutoOff' });
    await openPrivacy(a);
    r['absent.sends0'] = same(await pick(a, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r['absent.noKey'] = a.store.size === 0;
    const b = await open(keep, { caps: CAPS + ',mediaAutoOff', store: new Map([[KEY, 'on']]) });
    await openPrivacy(b);
    r['keyOn.rowOff'] = isOn(b) === false;
    r['keyOn.sends0'] = same(await pick(b, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r['keyOn.keyKept'] = b.store.get(KEY) === 'on';
    b.store.delete(KEY);   // another writer of the page store (a cleared store)
    r['removed.sends0'] = same(await pick(b, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:0']);
    r['removed.noKey'] = !b.store.has(KEY);
    r.noErr = quiet(a) && quiet(b);
  });

  await row(T + ' s3 the user\'s flip: with `mediaAutoOff`, the flip On sends ixian:photoAutoDl:<setting>:1 and writes \'on\'; from then the word is On (a pick sends …:1, a rebuilt screen shows On); the flip Off sends …:0, writes \'off\', a pick sends …:0 and a rebuilt screen shows Off', async (r, keep) => {
    const s = await open(keep, { caps: CAPS + ',mediaAutoOff' });
    await openPrivacy(s);
    r.startsOff = isOn(s) === false;
    r['on.sends1'] = same(await flip(s), ['ixian:photoAutoDl:off:1']);
    r['on.writesKey'] = s.store.get(KEY) === 'on';
    r['on.rowOn'] = isOn(s) === true;
    r['on.pickSends1'] = same(await pick(s, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    await rebuild(s);
    r['on.rebuiltOn'] = isOn(s) === true;
    r['off.sends0'] = same(await flip(s), ['ixian:photoAutoDl:always:0']);
    r['off.writesKey'] = s.store.get(KEY) === 'off';
    r['off.pickSends0'] = same(await pick(s, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:0']);
    await rebuild(s);
    r['off.rebuiltOff'] = isOn(s) === false;
    r.noErr = quiet(s);
  });

  await row(T + ' s4 On word: `mediaAutoOn` + the page key \'off\' → the row shows On (C#\'s value, not the key), a pick sends ixian:photoAutoDl:<pick>:1, and the key stays \'off\'', async (r, keep) => {
    const s = await open(keep, { caps: CAPS + ',mediaAutoOn', store: new Map([[KEY, 'off']]) });
    await openPrivacy(s);
    r.rowOn = isOn(s) === true;
    r.sends1 = same(await pick(s, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    r.keyKept = s.store.get(KEY) === 'off' && s.store.size === 1;
    r.noErr = quiet(s);
  });

  await row(T + ' s5 before setCaps: with no setCaps yet the row shows Off — with the key absent and with the key \'on\'; there is no auto-download row, and a flip writes the key and sends no ixian:photoAutoDl (no cap)', async (r, keep) => {
    const a = await open(keep, {});
    await openPrivacy(a);
    r['absent.rowOff'] = isOn(a) === false;
    r['absent.noAutoRow'] = !autoRow(a);
    r['absent.flipSendsNothing'] = same(await flip(a), []) && dl(a, 0).length === 0;
    r['absent.flipWritesKey'] = a.store.get(KEY) === 'on';
    const b = await open(keep, { store: new Map([[KEY, 'on']]) });
    await openPrivacy(b);
    r['keyOn.rowOff'] = isOn(b) === false;
    r.noErr = quiet(a) && quiet(b);
  });

  await row(T + ' s6 neither word: a setCaps list with neither word (an older exe, or the switch OFF) → the key decides as before the word: absent → On and a pick sends …:1; the flip Off writes \'off\' and sends …:0; a key another writer removed reads On again (…:1); the key \'off\' → Off and …:0', async (r, keep) => {
    const a = await open(keep, { caps: CAPS });
    await openPrivacy(a);
    r['absent.rowOn'] = isOn(a) === true;
    r['absent.pickSends1'] = same(await pick(a, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    r['absent.flipSends0'] = same(await flip(a), ['ixian:photoAutoDl:always:0']);
    r['absent.flipWritesKey'] = a.store.get(KEY) === 'off';
    await rebuild(a);
    r['absent.rebuiltOff'] = isOn(a) === false;
    a.store.delete(KEY);   // another writer of the page store
    r['removed.pickSends1'] = same(await pick(a, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:1']);
    await rebuild(a);
    r['removed.rebuiltOn'] = isOn(a) === true;
    const b = await open(keep, { caps: CAPS, store: new Map([[KEY, 'off']]) });
    await openPrivacy(b);
    r['keyOff.rowOff'] = isOn(b) === false;
    r['keyOff.pickSends0'] = same(await pick(b, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r.noErr = quiet(a) && quiet(b);
  });

  await row(T + ' s7 a mounted screen: a Privacy screen mounted BEFORE the word shows the word when it arrives, in place (the same switch node) — Off → `mediaAutoOn` → On, then a tap sends ixian:photoAutoDl:off:0, writes \'off\' and shows Off → `mediaAutoOn` → On → `mediaAutoOff` → Off; the same in pane mode (?pane=1); from a list with neither word too, and no other switch of the screen moves', async (r, keep) => {
    /* the moves on one document whose Privacy screen is open and that has had no setCaps yet; keys under `pre` */
    const moves = async (s, pre) => {
      const m0 = media(s);
      r[pre + 'off'] = isOn(s) === false;
      s.push('setCaps', CAPS + ',mediaAutoOn');
      await settle(s);
      r[pre + 'thenOn'] = isOn(s) === true;
      r[pre + 'sameNode'] = m0.isConnected && media(s) === m0;
      r[pre + 'tapSends0'] = same(await flip(s), ['ixian:photoAutoDl:off:0']);
      r[pre + 'tapKeyOff'] = s.store.get(KEY) === 'off';
      r[pre + 'tapRowOff'] = isOn(s) === false && media(s) === m0;
      s.push('setCaps', ',mediaAutoOn');
      await settle(s);
      r[pre + 'againOn'] = isOn(s) === true && media(s) === m0;
      s.push('setCaps', ',mediaAutoOff');
      await settle(s);
      r[pre + 'thenOff'] = isOn(s) === false && media(s) === m0;
    };
    const a = await open(keep, {});
    await openPrivacy(a);
    await moves(a, 'wait.');
    const pn = keep(await boot('settings.html', { query: 'pane=1' }));
    await settle(pn);
    r['pane.mode'] = !!pn.d.querySelector('.sd-detail') && !!pn.d.querySelector('.sd-master');
    await openPrivacy(pn);
    r['pane.inDetail'] = !!media(pn) && !!media(pn).closest('.sd-detail');
    await moves(pn, 'pane.');
    const b = await open(keep, { caps: CAPS });
    await openPrivacy(b);
    const others = () => [...b.d.querySelectorAll('.c-settings-privacy .c-settings__switch')].filter((x) => x !== media(b)).map((x) => x.getAttribute('aria-label') + '=' + x.getAttribute('aria-checked'));
    const n0 = media(b), o0 = others();
    r['none.on'] = isOn(b) === true && o0.length >= 4;
    b.push('setCaps', ',mediaAutoOff');
    await settle(b);
    r['none.thenOff'] = isOn(b) === false && media(b) === n0;
    r['none.othersStay'] = same(others(), o0);
    r.noErr = quiet(a) && quiet(b) && quiet(pn);
  });

  await row(T + ' s8 the list only: `SPIXI_ENV.capabilities.mediaAutoOn` with no setCaps → the row shows Off; with a list of neither word the key decides whatever SPIXI_ENV.capabilities holds (mediaAutoOn + key \'off\' → Off and …:0; mediaAutoOff + empty store → On and …:1) — the word is read from the setCaps argument only', async (r, keep) => {
    const a = await open(keep, { env: { mediaAutoOn: true } });
    await openPrivacy(a);
    r.envSeen = a.W.SPIXI_ENV.capabilities.mediaAutoOn === true;
    r['envOnNoList.rowOff'] = isOn(a) === false;
    const b = await open(keep, { caps: CAPS, env: { mediaAutoOn: true }, store: new Map([[KEY, 'off']]) });
    await openPrivacy(b);
    r['envOnListNone.rowOff'] = isOn(b) === false;
    r['envOnListNone.sends0'] = same(await pick(b, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    const c = await open(keep, { caps: CAPS, env: { mediaAutoOff: true } });
    await openPrivacy(c);
    r['envOffListNone.rowOn'] = isOn(c) === true;
    r['envOffListNone.sends1'] = same(await pick(c, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    r.noErr = quiet(a) && quiet(b) && quiet(c);
  });

  await row(T + ' s9 lists: a list that holds both words (either order) is Off; after Off a later list without a word changes nothing (still Off, a pick sends …:0); after On (with the key \'off\') a later list without a word keeps On (a pick sends …:1)', async (r, keep) => {
    const a = await open(keep, { caps: CAPS + ',mediaAutoOn,mediaAutoOff' });
    await openPrivacy(a);
    r.bothOnFirst = isOn(a) === false;
    const b = await open(keep, { caps: 'mediaAutoOff, mediaAutoOn ,' + CAPS });
    await openPrivacy(b);
    r.bothOffFirst = isOn(b) === false;
    b.push('setCaps', CAPS);
    await settle(b);
    await rebuild(b);
    r['later.keepsOff'] = isOn(b) === false;
    r['later.offSends0'] = same(await pick(b, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    const c = await open(keep, { caps: CAPS + ',mediaAutoOn', store: new Map([[KEY, 'off']]) });
    c.push('setCaps', CAPS);
    await settle(c);
    await openPrivacy(c);
    r['later.keepsOn'] = isOn(c) === true;
    r['later.onSends1'] = same(await pick(c, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    r.noErr = quiet(a) && quiet(b) && quiet(c);
  });

  await row(T + ' s10 a store that throws: the page store throws on every read and write → On word: the row shows On, a pick sends …:1, a flip fails back (still On) and sends nothing · Off word: Off and …:0 · neither word: On and …:1 (as before the word) · no setCaps: Off', async (r, keep) => {
    const on = await open(keep, { caps: CAPS + ',mediaAutoOn', store: 'throw' });
    await openPrivacy(on);
    r['on.rowOn'] = isOn(on) === true;
    r['on.sends1'] = same(await pick(on, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    r['on.flipSendsNothing'] = same(await flip(on), []);
    r['on.flipFailsBack'] = isOn(on) === true;
    r['on.wordKept'] = same(await pick(on, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:1']);
    const off = await open(keep, { caps: CAPS + ',mediaAutoOff', store: 'throw' });
    await openPrivacy(off);
    r['off.rowOff'] = isOn(off) === false;
    r['off.sends0'] = same(await pick(off, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    const none = await open(keep, { caps: CAPS, store: 'throw' });
    await openPrivacy(none);
    r['neither.rowOn'] = isOn(none) === true;
    r['neither.sends1'] = same(await pick(none, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    const wait = await open(keep, { store: 'throw' });
    await openPrivacy(wait);
    r['noList.rowOff'] = isOn(wait) === false;
  });

  await row(T + ' s11 the scope of the move: with the HUB mounted (App lock On after setLockEnabled(\'True\')) and then the Notifications screen mounted, the lists `,mediaAutoOff` and `,mediaAutoOn` move no `.c-settings__switch` of the document (each keeps its aria-checked; no aria-checked write changes a value), phone and pane mode, and the word was taken; the old path of a MOUNTED row: Privacy opened with no list (Off), then a list with neither word → the row equals the page key in place (absent → On, \'off\' → Off, \'on\' → On; pane: absent → On) and a tap goes from that value; after the lists a rebuilt hub still holds its Notifications row (capsKept: no cap was reset)', async (r, keep) => {
    const hubOf = (s) => s.d.querySelector('.c-settings--hub');
    const states = (s) => [...s.d.querySelectorAll('.c-settings__switch')].map((x) => x.getAttribute('aria-label') + '=' + x.getAttribute('aria-checked'));
    /* every aria-checked write on a switch that changes its value, while the document is watched */
    const watch = (s) => {
      const w = [];
      new s.W.MutationObserver((ms) => { for (const m of ms) { const x = m.target; if (x.classList && x.classList.contains('c-settings__switch') && m.oldValue !== x.getAttribute('aria-checked')) w.push(x.getAttribute('aria-label') + ':' + m.oldValue + '>' + x.getAttribute('aria-checked')); } })
        .observe(s.d, { subtree: true, attributes: true, attributeFilter: ['aria-checked'], attributeOldValue: true });
      return w;
    };
    const lists = async (s, pre) => {
      const before = states(s), w = watch(s);
      for (const [k, list] of [['off', ',mediaAutoOff'], ['on', ',mediaAutoOn']]) {
        s.push('setCaps', list);
        await settle(s);
        r[pre + k + 'Kept'] = before.length > 0 && same(states(s), before);
      }
      r[pre + 'noWrite'] = w.length === 0;
    };
    for (const [mode, query] of [['phone', ''], ['pane', 'pane=1']]) {
      const s = keep(await boot('settings.html', { query, store: new Map([[KEY, 'off']]) }));
      s.push('setCaps', CAPS + ',globalNotifications');
      s.push('setLockEnabled', 'True');
      await settle(s);
      r[mode + '.hub'] = states(s).includes('App lock=true') && !media(s);
      await lists(s, mode + '.hub.');
      /* the lists left the caps alone: the lock push again (the same value: a rebuild, nothing else) builds a NEW hub, and
         that hub still holds its Notifications row (the cap globalNotifications of the first list). A missing row is this
         key, not a throw; the rest of the mode is then skipped. */
      const h0 = hubOf(s);
      s.push('setLockEnabled', 'True');
      await need('a rebuilt hub (' + mode + ')', () => hubOf(s) && hubOf(s) !== h0);
      const nRow = s.d.querySelector('.c-settings--hub [data-setting-key="notifications"]');
      r[mode + '.capsKept'] = !!nRow;
      if (!nRow) continue;
      nRow.click();
      await need('the Notifications screen (' + mode + ')', () => states(s).some((x) => x.startsWith('Allow notifications=')));
      r[mode + '.notif'] = states(s).includes('Allow notifications=true') && !media(s);
      await lists(s, mode + '.notif.');
      s.push('openScreen', 'privacy');
      await need('the Privacy screen (' + mode + ')', () => media(s));
      r[mode + '.wordTaken'] = isOn(s) === true;
      r[mode + '.noErr'] = quiet(s);
    }
    for (const [name, store, query, want] of [['absent', new Map(), '', true], ['keyOff', new Map([[KEY, 'off']]), '', false], ['keyOn', new Map([[KEY, 'on']]), '', true], ['paneAbsent', new Map(), 'pane=1', true]]) {
      const s = keep(await boot('settings.html', { query, store }));
      await settle(s);
      await openPrivacy(s);
      const m0 = media(s);
      r['old.' + name + '.waitOff'] = isOn(s) === false;
      s.push('setCaps', CAPS);
      await settle(s);
      r['old.' + name + '.key'] = isOn(s) === want;
      r['old.' + name + '.sameNode'] = m0.isConnected && media(s) === m0;
      /* the screen was built before the photoAutoDl cap, so it has no auto-download row (it keeps its node); a tap of the row
         goes from the value it shows and now tells C# (the cap is there) */
      r['old.' + name + '.tapSends'] = same(await flip(s), ['ixian:photoAutoDl:off:' + (want ? '0' : '1')]);
      r['old.' + name + '.noErr'] = quiet(s);
    }
  });

  await row(T + ' s12 the re-present: a Privacy screen mounted with the word On (a full list, the store empty), then the ONE-word list `,mediaAutoOff` (as resendSettingsWord sends it) → Off in place, a pick sends ixian:photoAutoDl:<setting>:0 and no key is written; the reverse (Off with the page key \'off\', then `,mediaAutoOn`) → On in place, a pick sends …:1, the key stays \'off\'; the list itself sends nothing (listSendsNothing, both halves)', async (r, keep) => {
    const a = await open(keep, { caps: CAPS + ',mediaAutoOn' });
    await openPrivacy(a);
    const a0 = media(a);
    r['a.on'] = isOn(a) === true;
    const an = a.sent.length;
    a.push('setCaps', ',mediaAutoOff');
    await settle(a);
    r['a.listSendsNothing'] = a.sent.length === an;
    r['a.thenOff'] = isOn(a) === false;
    r['a.sameNode'] = a0.isConnected && media(a) === a0;
    r['a.sends0'] = same(await pick(a, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r['a.noKey'] = a.store.size === 0;
    const b = await open(keep, { caps: CAPS + ',mediaAutoOff', store: new Map([[KEY, 'off']]) });
    await openPrivacy(b);
    const b0 = media(b);
    r['b.off'] = isOn(b) === false;
    const bn = b.sent.length;
    b.push('setCaps', ',mediaAutoOn');
    await settle(b);
    r['b.listSendsNothing'] = b.sent.length === bn;
    r['b.thenOn'] = isOn(b) === true;
    r['b.sameNode'] = b0.isConnected && media(b) === b0;
    r['b.sends1'] = same(await pick(b, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:1']);
    r['b.keyKept'] = b.store.get(KEY) === 'off' && b.store.size === 1;
    r.noErr = quiet(a) && quiet(b);
  });

  await row(T + ' s13 the parked document: C#\'s real order on a document that PARKED (onExitRequest → ixian:back; a second request sends nothing; a cap change while parked rebuilds nothing) — the word alone, setCapDev(\'0\'), onRepresented: Privacy opened after it shows the re-sent word and a pick sends it (On → `,mediaAutoOff` → Off and …:0, no key; Off with the key \'off\' → `,mediaAutoOn` → On and …:1, the key stays); with Privacy mounted BEFORE the exit the row moves in place while parked and the screen onRepresented rebuilds shows the word; the parked document sends nothing; the CONTROL (the same order with no re-sent list; one control with the page key opposite to its word) shows the old word and a pick sends it; the re-present also pushes the same backup stamp and Declined list first, as onRepresentedNative does', async (r, keep) => {
    const hubOf = (s) => s.d.querySelector('.c-settings--hub');
    /* the park: HomePage asks the pane to close; the shell answers ixian:back and latches */
    const park = async (s, pre) => {
      const n0 = s.sent.length;
      s.push('onExitRequest');
      await need('ixian:back (' + pre + ')', () => s.sent.slice(n0).includes('ixian:back'));
      s.push('onExitRequest');
      await settle(s);
      r[pre + 'back'] = same(s.sent.slice(n0), ['ixian:back']);
    };
    /* C#'s onLoad pushes after its setCaps (SettingsPage.xaml.cs:316-319): the backup stamp and the Declined list */
    const loaded = async (opts) => { const s = await open(keep, opts); s.push('setLastBackup', STAMP); s.push('setIgnoredRequests', IGN); await settle(s); return s; };
    /* C#'s re-present (SpixiContentPage: onRepresentedNative, then onRepresented; SettingsPage.xaml.cs:1452-1470): the SAME
       stamp (pushBackupStatus), the SAME Declined list (pushIgnoredRequests), the word alone (resendSettingsWord; none for the
       control), then setCapDev; `quiet` = the parked document sent nothing */
    const represent = async (s, pre, word) => {
      const n0 = s.sent.length;
      s.push('setLastBackup', STAMP);
      s.push('setIgnoredRequests', IGN);
      if (word) s.push('setCaps', word);
      s.push('setCapDev', '0');
      await settle(s);
      r[pre + 'quiet'] = s.sent.length === n0;
      return () => { s.push('onRepresented'); return settle(s); };
    };
    /* the auto-download pick, when the screen has the row (a missing row is a false key, not a throw) */
    const pickIf = async (s, value, text) => (autoRow(s) ? pick(s, value, text) : ['<no auto-download row>']);
    const LIST_ON = CAPS + ',dev,mediaAutoOn', LIST_OFF = CAPS + ',dev,mediaAutoOff';

    /* P1 — the hub on screen at the park; Privacy opened after the re-present */
    const p1 = await loaded({ caps: LIST_ON });
    const h0 = hubOf(p1);
    await park(p1, 'p1.');
    const shown1 = await represent(p1, 'p1.', ',mediaAutoOff');
    r['p1.parked'] = !!h0 && hubOf(p1) === h0;   // setCapDev('0') revoked the dev cap: a document that is not latched rebuilds its hub
    await shown1();
    await openPrivacy(p1);
    r['p1.off'] = isOn(p1) === false;
    r['p1.sends0'] = same(await pickIf(p1, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r['p1.noKey'] = !p1.store.has(KEY);
    const p1r = await loaded({ caps: LIST_OFF, store: new Map([[KEY, 'off']]) });
    await park(p1r, 'p1r.');
    await (await represent(p1r, 'p1r.', ',mediaAutoOn'))();
    await openPrivacy(p1r);
    r['p1r.on'] = isOn(p1r) === true;
    r['p1r.sends1'] = same(await pickIf(p1r, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:1']);
    r['p1r.keyKept'] = p1r.store.get(KEY) === 'off';

    /* the CONTROL — no re-sent list: the parked document keeps the old word, and a pick would send it. `ctl` holds the page
       key 'off' OPPOSITE to its word On, so a re-present that forgot the word (the key decides) turns the control itself red */
    const c = await loaded({ caps: LIST_ON, store: new Map([[KEY, 'off']]) });
    await park(c, 'ctl.');
    await (await represent(c, 'ctl.', ''))();
    await openPrivacy(c);
    r['ctl.staleOn'] = isOn(c) === true;
    r['ctl.sends1'] = same(await pickIf(c, 'always', 'Always'), ['ixian:photoAutoDl:always:1']);
    const cr = await loaded({ caps: LIST_OFF, store: new Map([[KEY, 'off']]) });
    await park(cr, 'ctlr.');
    await (await represent(cr, 'ctlr.', ''))();
    await openPrivacy(cr);
    r['ctlr.staleOff'] = isOn(cr) === false;
    r['ctlr.sends0'] = same(await pickIf(cr, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:0']);

    /* P2 — Privacy mounted BEFORE the exit: the row moves in place while parked; onRepresented rebuilds the screen */
    const p2 = await loaded({ caps: LIST_ON });
    await openPrivacy(p2);
    const m2 = media(p2);
    r['p2.on'] = isOn(p2) === true;
    await park(p2, 'p2.');
    const shown2 = await represent(p2, 'p2.', ',mediaAutoOff');
    r['p2.inPlace'] = isOn(p2) === false && media(p2) === m2;
    await shown2();
    r['p2.rebuilt'] = !m2.isConnected && !!media(p2) && media(p2) !== m2;
    r['p2.off'] = isOn(p2) === false;
    r['p2.sends0'] = same(await pickIf(p2, 'always', 'Always'), ['ixian:photoAutoDl:always:0']);
    r['p2.noKey'] = !p2.store.has(KEY);
    const p2r = await loaded({ caps: LIST_OFF, store: new Map([[KEY, 'off']]) });
    await openPrivacy(p2r);
    const m2r = media(p2r);
    r['p2r.off'] = isOn(p2r) === false;
    await park(p2r, 'p2r.');
    const shown2r = await represent(p2r, 'p2r.', ',mediaAutoOn');
    r['p2r.inPlace'] = isOn(p2r) === true && media(p2r) === m2r;
    await shown2r();
    r['p2r.rebuilt'] = !m2r.isConnected && !!media(p2r) && media(p2r) !== m2r;
    r['p2r.on'] = isOn(p2r) === true;
    r['p2r.sends1'] = same(await pickIf(p2r, 'wifi', 'Wi-Fi only'), ['ixian:photoAutoDl:wifi:1']);
    r['p2r.keyKept'] = p2r.store.get(KEY) === 'off';
    r.noErr = [p1, p1r, c, cr, p2, p2r].every(quiet);
  });

  await row(T + ' s14 a warm hub: a document that is NOT parked, with the hub on screen (settingsApply on) — the list `,mediaAutoOff` keeps the SAME hub node and sends nothing; after the App lock tap (dirty, waiting for C#\'s echo) the list `,mediaAutoOn` sends no ixian:apply:, shows no "Settings saved" toast and keeps the hub; a list with the word AND another cap (`,mediaAutoOff,encpass`) rebuilds the hub and flushes (ixian:apply:<nick>, the toast) — on a second document after the same tap; the empty list \'\' does the same on a third; C#\'s load list with the word LAST (`mediaAutoOn`, `mediaAutoOff`) does the same, each on its own dirty document; the warm path\'s real order (the same stamp, the same Declined list, the word alone, setCapDev(\'0\'), onRepresented) keeps the hub node and sends nothing, and with Privacy mounted (phone, pane) moves the row in place and a pick sends the new word', async (r, keep) => {
    const hubOf = (s) => s.d.querySelector('.c-settings--hub');
    const lock = (s) => [...s.d.querySelectorAll('.c-settings--hub .c-settings__switch')].find((x) => x.getAttribute('aria-label') === 'App lock') || null;
    const applies = (s, from) => s.sent.slice(from).filter((x) => x.startsWith('ixian:apply:'));
    const toasts = (s) => [...s.d.querySelectorAll('.c-toast')].filter((x) => /Settings saved/.test(x.textContent)).length;
    /* a document with the hub on screen, its nick 'Ana' and the lock Off (C#'s boot value) */
    const warm = async () => {
      const s = await open(keep, { caps: CAPS });
      s.push('setNickname', 'Ana');
      s.push('setLockEnabled', 'False');
      await need('the hub with its App lock row', () => lock(s));
      await settle(s);
      return s;
    };
    /* the App lock tap: ixian:lock:on, and the document is dirty until C#'s echo */
    const tap = async (s, pre) => {
      const n = s.sent.length;
      lock(s).click();
      await settle(s);
      r[pre + 'tap'] = same(s.sent.slice(n), ['ixian:lock:on']);
    };
    const s = await warm();
    const h0 = hubOf(s);
    let n = s.sent.length;
    s.push('setCaps', ',mediaAutoOff');
    await settle(s);
    r.sameHub = hubOf(s) === h0 && h0.isConnected;
    r.nothingSent = s.sent.length === n;
    await tap(s, 'dirty.');
    n = s.sent.length;
    s.push('setCaps', ',mediaAutoOn');
    await settle(s);
    r['dirty.noApply'] = applies(s, n).length === 0;
    r['dirty.noToast'] = toasts(s) === 0;
    r['dirty.sameHub'] = hubOf(s) === h0 && h0.isConnected;
    /* the word with another cap, on a second document: the base path (a rebuild, the flush) */
    const c = await warm();
    const c0 = hubOf(c);
    await tap(c, 'cap.');
    n = c.sent.length;
    c.push('setCaps', ',mediaAutoOff,encpass');
    await need('a rebuilt hub (word + encpass)', () => hubOf(c) && hubOf(c) !== c0);
    await settle(c);
    r['cap.apply'] = same(applies(c, n), ['ixian:apply:Ana']);
    r['cap.toast'] = toasts(c) === 1;
    /* the empty list, on a third document: the base path too */
    const e = await warm();
    const e0 = hubOf(e);
    await tap(e, 'empty.');
    n = e.sent.length;
    e.push('setCaps', '');
    await need('a rebuilt hub (empty list)', () => hubOf(e) && hubOf(e) !== e0);
    await settle(e);
    r['empty.apply'] = same(applies(e, n), ['ixian:apply:Ana']);
    r['empty.toast'] = toasts(e) === 1;
    /* review round 4 (1): C#'s LOAD list in its own order with the word LAST (SettingsPage.xaml.cs:261-316) takes the base path
       — a rebuild and the flush — with `mediaAutoOn` and with `mediaAutoOff`, each on its own document made dirty by its own tap.
       A rule that read only the LAST name ("a list that ends in a word is the word alone") is red here (break t24). */
    const real = [];
    for (const [k, word] of [['realOn.', ',mediaAutoOn'], ['realOff.', ',mediaAutoOff']]) {
      const x = await warm();
      real.push(x);
      const x0 = hubOf(x);
      await tap(x, k);
      n = x.sent.length;
      x.push('setCaps', LOAD_LIST + word);
      r[k + 'newHub'] = await until(() => hubOf(x) && hubOf(x) !== x0);
      await settle(x);
      r[k + 'apply'] = same(applies(x, n), ['ixian:apply:Ana']);
      r[k + 'toast'] = toasts(x) === 1;
    }
    /* review round 4 (2): the WARM path's real order on a document that never exited (C#'s onRepresentedNative, then the base
       class's onRepresented): the SAME stamp, the SAME Declined list, the word alone, setCapDev('0') (no dev cap: a no-op),
       onRepresented — then a few frames. The hub on screen keeps its node (no rebuild one frame after onRepresented) and
       nothing is sent; with Privacy mounted (phone, and the detail pane of ?pane=1) the row moves in place at the word and a
       pick after onRepresented sends the new word. */
    const reOrder = async (x, word) => { x.push('setLastBackup', STAMP); x.push('setIgnoredRequests', IGN); x.push('setCaps', word); x.push('setCapDev', '0'); };
    const frames = async (x) => { for (let i = 0; i < 3; i += 1) await settle(x); };
    const w = await warm();
    w.push('setLastBackup', STAMP);
    w.push('setIgnoredRequests', IGN);
    await frames(w);
    const w0 = hubOf(w);
    n = w.sent.length;
    await reOrder(w, ',mediaAutoOff');
    w.push('onRepresented');
    await frames(w);
    r['warm.sameHub'] = !!w0 && hubOf(w) === w0 && w0.isConnected;
    r['warm.quiet'] = w.sent.length === n;
    const warmP = [];
    for (const [k, query] of [['warm.phone.', ''], ['warm.pane.', 'pane=1']]) {
      const x = keep(await boot('settings.html', { query }));
      warmP.push(x);
      x.push('setCaps', CAPS);
      x.push('setPhotoAutoDl', 'off');
      x.push('setNickname', 'Ana');
      x.push('setLastBackup', STAMP);
      x.push('setIgnoredRequests', IGN);
      await frames(x);
      await openPrivacy(x);
      const m0 = media(x);
      r[k + 'on'] = isOn(x) === true && (!query || !!m0.closest('.sd-detail'));   // the empty store under a list of neither word
      n = x.sent.length;
      await reOrder(x, ',mediaAutoOff');
      await settle(x);
      r[k + 'inPlace'] = isOn(x) === false && media(x) === m0;
      x.push('onRepresented');
      await frames(x);
      r[k + 'quiet'] = x.sent.length === n;
      r[k + 'off'] = isOn(x) === false;
      r[k + 'sends0'] = same(autoRow(x) ? await pick(x, 'always', 'Always') : ['<no auto-download row>'], ['ixian:photoAutoDl:always:0']);
    }
    r.noErr = [s, c, e, ...real, w, ...warmP].every(quiet);
  });
}
