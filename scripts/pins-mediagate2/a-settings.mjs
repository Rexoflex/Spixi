/* ==== mediagate2 a-settings — Settings › Privacy "Load pictures and GIFs" shows C#'s word, and a pick sends it back ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/settings.html in jsdom, through the shell's own pushes
 * (executeUiCommand, base64 arguments: setCaps, setPhotoAutoDl, openScreen) and real clicks on the row, the sheet and the
 * switch. The page store is an in-memory localStorage the kit installs before the shell parses; "empty store" = no key.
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
 * LIMITS: jsdom lays nothing out; "shows" = the switch's aria-checked. The row's label is the English string. C#'s half
 *   (which word, when it is sent, the write of the copy) is csh MediaWordTests and pin a-cs; the real WebView's store and
 *   the real push order are the walk's. s5's "no auto-download row" holds only for a document whose caps come from setCaps
 *   (C# sets no SPIXI_ENV). Promise, message and network waits of the page are not driven.
 * Deliberate breaks (#802): scripts/pins-mediagate2/breaks-a.mjs — one edit each (the BUILT settings.html, or the source
 *   and a rebuild). */
import { aKit, KEY } from './a-kit.mjs';

const LABEL = 'Load pictures and GIFs';
/* a part of C#'s settings list (SettingsPage.onLoad); the word follows it as C# appends it */
const CAPS = 'settingsApply,photoPreviews,readReceipts,typing,hideOnline,photoAutoDl';

export default async function (h) {
  const { boot, need, settle, row } = aKit(h);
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
}
