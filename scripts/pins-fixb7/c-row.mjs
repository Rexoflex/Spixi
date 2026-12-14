/* ==== fixb7 c-row — the OneSignal row is out of v1: the built Settings page shows it only with C#'s `pushProvider` cap ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/settings.html (with the built spixi.bundle.js and spixi.strings.js it loads)
 * in jsdom, through the shell's own paths: the user agent the shell's pushPlatform() reads (Android / iPhone), C#'s pushes through
 * executeUiCommand with base64 arguments (setCaps with C#'s list, then the seed setNotifPushProvider only where C# sends it) and a
 * real click on the hub's Notifications row. Boot, waits and the row runner are the kit of pins-mediagate2 (every wait is a
 * CONDITION with an upper limit; a wait that runs out is a red key, not a throw). The list is C#'s load list of an Android build
 * (SettingsPage.onLoad) with and without `pushProvider` — C# gives the cap only with the switch PushRowFlags ON (pin c-cs c5).
 *   r1 no cap (v1) — on android AND ios, the list without `pushProvider` and no seed: the Notifications screen is built (its
 *                    "Allow notifications" switch is there) and shows NO OneSignal card (`.c-settings-notifs__push`), no switch
 *                    labelled "Instant delivery via OneSignal", no push note, and the screen's text does not name OneSignal.
 *   r2 a stray seed — the list without `pushProvider` and a seed `setNotifPushProvider` False, then True (an older C# copy): still
 *                    no OneSignal card, switch or note — the cap alone decides.
 *   r3 nothing sent — r1's screen: a tap on every switch it shows sends no `ixian:notifPushProvider:` (the verb has no row to come
 *                    from); the taps do send their own verbs (so the taps ran).
 *   r4 the cap (switch ON) — on android AND ios, the list WITH `pushProvider` and the seed: the OneSignal card shows its switch,
 *                    labelled "Instant delivery via OneSignal" (its aria-label, and the card's text), aria-checked = the seed (False → false,
 *                    True → true), and its note.
 * LIMITS: jsdom lays nothing out; "shows" = the node is in the screen. The label is the English string the shell loads. That C#
 *   sends the cap and the seed only with the switch ON, and refuses the verb with it OFF, is pin c-cs (source text) and csh
 *   PushRowTests (the rules); the page's own code (src/components/settings-screens.js, the `capabilities.pushProvider &&
 *   onPushProvider` test) is unchanged by this batch, so the base build is the build under test. Not walked here.
 * Deliberate breaks (#802): scripts/pins-fixb7/breaks-c.mjs (a break of the built bundle in a copy). */
import { aKit } from '../pins-mediagate2/a-kit.mjs';

const LABEL = 'Instant delivery via OneSignal';
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
};
/* C#'s load list of an Android build (SettingsPage.onLoad, the order it builds): the fixed caps, paymentAuth, [pushProvider], the
   Privacy caps, rate, hints, photoPreviews */
const LIST = (push) => 'settingsApply,backupInline,downloadsInline,encpass,encpassInline,globalNotifications,ignoredRequests,callRingtone,paymentAuth'
  + (push ? ',pushProvider' : '') + ',readReceipts,typing,hideOnline,photoAutoDl,rate,hints,photoPreviews';

export default async function (h) {
  const { boot, need, settle, row } = aKit(h);
  const T = '★ fixb7 c-row';

  /* the Notifications screen of the built shell for (platform, cap, seeds): the parts this pin reads */
  const screen = async (keep, platform, cap, seeds) => {
    const s = keep(await boot('settings.html'));
    Object.defineProperty(s.W.navigator, 'userAgent', { configurable: true, get: () => UA[platform] });
    s.push('setCaps', LIST(cap));
    s.push('setNotifEnabled', 'True');
    for (const v of seeds) s.push('setNotifPushProvider', v);
    await need('the hub row of Notifications', () => s.d.querySelector('[data-setting-key="notifications"]'));
    s.d.querySelector('[data-setting-key="notifications"]').click();
    await need('the Notifications screen', () => s.d.querySelector('.c-settings-notifs'));
    await settle(s);
    const scr = s.d.querySelector('.c-settings-notifs');
    const switches = scr ? [...scr.querySelectorAll('.c-settings__switch')] : [];
    const push = switches.find((x) => x.getAttribute('aria-label') === LABEL) || null;
    return {
      s, scr, switches, push,
      card: scr ? scr.querySelector('.c-settings-notifs__push') : null,
      note: scr ? scr.querySelector('.c-settings-notifs__push-note') : null,
      allow: switches.some((x) => x.getAttribute('aria-label') === 'Allow notifications'),
      text: scr ? scr.textContent : '',
    };
  };
  const none = (v) => !v.card && !v.push && !v.note && !/OneSignal/.test(v.text);

  await row(T + ' r1 — no pushProvider cap (the switch OFF, v1): on android and ios the Notifications screen shows no OneSignal card, switch or note', async (r, keep) => {
    for (const p of ['android', 'ios']) {
      const v = await screen(keep, p, false, []);
      r[p + 'Built'] = !!v.scr && v.allow;
      r[p + 'NoRow'] = none(v);
    }
  });

  await row(T + ' r2 — no cap and a stray seed (False, then True): still no OneSignal card, switch or note', async (r, keep) => {
    for (const p of ['android', 'ios']) {
      const v = await screen(keep, p, false, ['False', 'True']);
      r[p + 'Built'] = !!v.scr && v.allow;
      r[p + 'NoRow'] = none(v);
    }
  });

  await row(T + ' r3 — no cap: a tap on every switch of the screen sends no ixian:notifPushProvider: (each tap sends its own verb)', async (r, keep) => {
    const v = await screen(keep, 'android', false, []);
    const from = v.s.sent.length;
    for (const sw of v.switches) { sw.click(); await settle(v.s); }
    const sent = v.s.sent.slice(from);
    r.tapped = v.switches.length >= 2 && sent.length >= v.switches.length;
    r.noVerb = !sent.some((c) => c.startsWith('ixian:notifPushProvider:'));
  });

  await row(T + ' r4 — the pushProvider cap (the switch ON): on android and ios the OneSignal card shows its switch (the seed\'s state) and its note', async (r, keep) => {
    for (const p of ['android', 'ios']) {
      for (const seed of ['False', 'True']) {
        const v = await screen(keep, p, true, [seed]);
        r[p + seed + 'Card'] = !!v.card && !!v.push && !!v.note && v.card.contains(v.push);
        r[p + seed + 'Label'] = !!v.push && v.push.getAttribute('aria-label') === LABEL && v.card.textContent.includes(LABEL);
        r[p + seed + 'State'] = !!v.push && v.push.getAttribute('aria-checked') === (seed === 'True' ? 'true' : 'false');
      }
    }
  });
}
