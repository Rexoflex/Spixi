/** Times, dates and sizes of files in the language of the app. In the chats list: today the time, then "Yesterday",
 * the day of the week, the date, and the year when it is another one. */
import { getStrings } from './strings-runtime.js';
/** The language for every Intl call, from the page. A wrong `lang` would make every call throw, so it is tested. */
export function docLocale() {
  const lang = document.documentElement.lang;
  if (!lang) return undefined;
  try { Intl.getCanonicalLocales(lang); return lang; } catch { return undefined; }
}

/** The clock of the DEVICE, 12 or 24 hours. C# sends it ('h23' | 'h12') and the page puts it on <html
 * data-hour-cycle>; the language alone would show "04:42 PM" on a phone that is set to 24 hours. Without it the
 * language decides. */
export function timeOpts(extra) {
  const hc = document.documentElement.dataset.hourCycle;
  const opts = Object.assign({ hour: '2-digit', minute: '2-digit' }, extra || {});
  if (hc === 'h23' || hc === 'h12') opts.hourCycle = hc;
  /* "9:05 AM" and not "09:05 AM"; a clock of 24 hours keeps two digits. An `hour` of the caller stays. */
  if (!(extra && extra.hour) && /^h1[12]$/.test(opts.hourCycle || localeHourCycle())) opts.hour = 'numeric';
  return opts;
}
/* the clock that a language has by itself */
let hcMemo = null;
function localeHourCycle() {
  const loc = docLocale() || '';
  if (hcMemo && hcMemo.loc === loc) return hcMemo.hc;
  let hc = '';
  try {
    const ro = new Intl.DateTimeFormat(loc || undefined, { hour: 'numeric' }).resolvedOptions();
    hc = ro.hourCycle || (ro.hour12 === true ? 'h12' : (ro.hour12 === false ? 'h23' : ''));
  } catch (e) { hc = ''; }
  hcMemo = { loc, hc };
  return hc;
}

const CLOCK_SKEW_MS = 60 * 60 * 1000;

/** The name of a day, for the list and for the lines between the days in a chat. A day in the future (the sender's
 * clock is wrong) shows its date: a time alone would look like today. todayLabel null = the caller handles today. */
export function dayBucketLabel(ts, strings = getStrings(), now = Date.now(), todayLabel = null) {
  const d = new Date(ts);
  if (isNaN(d)) return ''; // no date
  const n = new Date(now);
  const locale = docLocale();
  const startOfDay = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(n) - startOfDay(d)) / 86400000);
  if (dayDiff === 0 || (dayDiff < 0 && d - n < CLOCK_SKEW_MS)) return todayLabel; // today, or a clock that is a little fast over midnight
  if (dayDiff === 1) return strings.yesterday || 'Yesterday';
  if (dayDiff > 0 && dayDiff < 7) return d.toLocaleDateString(locale, { weekday: 'long' });
  if (d.getFullYear() === n.getFullYear()) {
    return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' });
  }
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatChatTimestamp(ts, strings = getStrings(), now = Date.now()) {
  const bucket = dayBucketLabel(ts, strings, now, null);
  if (bucket !== null) return bucket; // '' too, for no date
  return new Date(ts).toLocaleTimeString(docLocale(), timeOpts());
}

/** The time of a transaction, "20 Mar, 9:15". It never gets old, so nothing has to write it anew. */
export function formatTxTimestamp(ts, now = Date.now()) {
  const d = new Date(ts);
  if (isNaN(d)) return ''; // no date
  const locale = docLocale();
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  const date = d.toLocaleDateString(locale, sameYear
    ? { day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString(locale, timeOpts({ hour: 'numeric' }));
  return date + ', ' + time;
}

let activeStop = null; // one at a time: a new one stops the last

/** One clock for all times on the page: calls `cb` each minute while the page is visible, at midnight, and when the
 * page shows again, because timers stand still while it is hidden. Returns a function that stops it. */
export function startTimestampTicker(cb) {
  if (activeStop) activeStop();

  let minuteTimeout, minuteInterval, midnightTimer;
  const tick = () => { if (!document.hidden) cb(); };

  // from the next full minute on
  minuteTimeout = setTimeout(() => {
    tick();
    minuteInterval = setInterval(tick, 60000);
  }, 60000 - (Date.now() % 60000));

  const scheduleMidnight = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    return setTimeout(() => { cb(); midnightTimer = scheduleMidnight(); }, next - now);
  };
  midnightTimer = scheduleMidnight();

  const onVisibility = () => { if (!document.hidden) cb(); };
  document.addEventListener('visibilitychange', onVisibility);

  const stop = () => {
    clearTimeout(minuteTimeout);
    clearInterval(minuteInterval);
    clearTimeout(midnightTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    if (activeStop === stop) activeStop = null;
  };
  activeStop = stop;
  return stop;
}

/* "Last seen" of a contact, in three steps: under an hour, under 7 days, longer ago. `epochSec` comes from C#
 * (PresenceDisplay.lastSeenEpoch); 0 or nothing = not known = ''. A time in the future counts as now. */
export function formatLastSeen(epochSec, strings = getStrings(), now = Date.now()) {
  const sec = Number(epochSec);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const ageMin = Math.max(0, Math.floor((now - sec * 1000) / 60000));
  if (ageMin < 60) return strings.lastSeenJustNow || 'last seen just now';
  if (ageMin < 7 * 24 * 60) return strings.lastSeenRecently || 'last seen recently';
  return strings.lastSeenLongAgo || 'last seen a long time ago';
}

/** The units of a size, in the language of the app: 512 B, 12 KB, 3.4 MB. 0 gives ''; steps of 1024. */
function sizeUnits(strings) {
  return [strings.unitB || 'B', strings.unitKB || 'KB', strings.unitMB || 'MB', strings.unitGB || 'GB'];
}
/* which unit: { v, u } with u 0 B, 1 KB, 2 MB, 3 GB */
function sizeStep(b) {
  let v = b; let u = 0;
  while (v >= 1024 && u < 3) { v /= 1024; u += 1; }
  return { v, u };
}
function sizeNumber(v, u) {
  try { return new Intl.NumberFormat(docLocale(), { maximumFractionDigits: u === 0 || v >= 10 ? 0 : 1 }).format(v); }
  catch (e) { return u === 0 ? String(Math.round(v)) : (v < 10 ? v.toFixed(1) : String(Math.round(v))); }
}
export function formatFileSize(bytes, strings = getStrings()) {
  const b = Number(bytes);
  if (!Number.isFinite(b) || b <= 0) return '';
  const { v, u } = sizeStep(b);
  return sizeNumber(v, u) + ' ' + sizeUnits(strings || {})[u];
}
