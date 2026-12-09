/* ==== bgpause b-note — the note under "Instant delivery via OneSignal" says the same true thing on both platforms when the push is off ====
 * What it proves, on the BUILT Spixi/Resources/Raw/html/settings.html (with the built spixi.bundle.js and spixi.strings.js it loads)
 * in jsdom, through the shell's own paths: the user agent that the shell's pushPlatform() reads (Android / iPhone), C#'s pushes
 * through executeUiCommand with base64 arguments (setCaps with globalNotifications + pushProvider, then setNotifPushProvider), and a
 * real click on the hub's Notifications row. The note is read from the screen the shell built. Boot, waits and the row runner are
 * the kit of pins-mediagate2 (every wait is a CONDITION with an upper limit; a wait that runs out is a red key, not a throw).
 *   b1 push OFF   — `platform` android AND ios: the note exists, its text is the SAME on both, it holds "New messages appear when
 *                   you open Spixi" and "not deleted by this switch", and does not hold "checks for new messages itself".
 *   b2 push ON    — the note is the "on" text, word for word, on both platforms (the ruling does not change it).
 *   b3 no key left — no file of Spixi/Resources/Raw/html, src/strings or src/demo holds the retired key `notifPushProviderOffAndroid`.
 * LIMITS: the platform is the user agent of the jsdom window, not a device; the pin does not prove what the app does in the
 * background (that no background fetch or wake-up is promised with the push off is the C# side's fact, read in the contract, not here); it reads the
 * English strings the shell loads, not every locale's wording (b3 only proves the retired key is gone from every locale file);
 * the hand-picked "on" text is a literal here, so a deliberate wording change of that note re-bases this row. */
import { aKit } from '../pins-mediagate2/a-kit.mjs';

const OFF = 'Off: nothing more is sent to OneSignal and this device is unsubscribed there. New messages appear when you open Spixi. The record OneSignal already holds is not deleted by this switch.';
const ON = 'On: OneSignal wakes this device the moment a message arrives. OneSignal receives a push token for this device and sees its IP address. It never sees your messages or your contacts.';
const RETIRED = 'notifPushProviderOffAndroid';
const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
};

export default async function (h) {
  const { boot, need, settle, row } = aKit(h);
  const { ok, root, join, readFileSync, readdirSync } = h;
  const T = '★ bgpause';

  /* the note text of the Notifications screen the built shell shows for (platform, push state); null = no note */
  const noteOf = async (keep, platform, push) => {
    const s = keep(await boot('settings.html'));
    Object.defineProperty(s.W.navigator, 'userAgent', { configurable: true, get: () => UA[platform] });
    s.push('setCaps', 'globalNotifications,pushProvider');
    s.push('setNotifPushProvider', push ? 'True' : 'False');
    await need('the hub row of Notifications', () => s.d.querySelector('[data-setting-key="notifications"]'));
    s.d.querySelector('[data-setting-key="notifications"]').click();
    await need('the push note of the Notifications screen', () => (s.d.querySelector('.c-settings-notifs__push-note') || {}).textContent);
    await settle(s);
    const n = s.d.querySelector('.c-settings-notifs__push-note');
    return n ? n.textContent : null;
  };

  await row(T + ' b1 — push OFF: the note is the same on android and ios, it says new messages appear when Spixi is opened', async (r, keep) => {
    const a = await noteOf(keep, 'android', false), i = await noteOf(keep, 'ios', false);
    r.hasBoth = !!a && !!i;
    r.same = a === i;
    r.opens = /New messages appear when you open Spixi/.test(a || '') && /New messages appear when you open Spixi/.test(i || '');
    r.kept = /not deleted by this switch/.test(a || '') && /unsubscribed there/.test(a || '');
    r.noPolling = !/checks for new messages itself/.test(a || '') && !/checks for new messages itself/.test(i || '');
    r.exact = a === OFF;
  });

  await row(T + ' b2 — push ON: the note is the unchanged "on" text on android and ios', async (r, keep) => {
    const a = await noteOf(keep, 'android', true), i = await noteOf(keep, 'ios', true);
    r.android = a === ON;
    r.ios = i === ON;
  });

  {
    const hits = [];
    let files = 0;
    const walk = (rel) => {
      for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
        const p = rel + '/' + e.name;
        if (e.isDirectory()) { walk(p); continue; }
        if (!e.isFile()) continue;
        if (/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|mp3|ogg|wav)$/i.test(e.name)) continue;
        files += 1;
        if (readFileSync(join(root, p), 'utf8').includes(RETIRED)) hits.push(p);
      }
    };
    for (const d of ['Spixi/Resources/Raw/html', 'src/strings', 'src/demo']) walk(d);
    ok(files > 0 && hits.length === 0, T + ' b3 — no built or generated file holds the retired key ' + RETIRED + ' (' + files + ' files read) — failing: ' + JSON.stringify(hits.slice(0, 5)));
  }
}
