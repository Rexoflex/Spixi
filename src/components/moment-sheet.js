/** The sheets that explain something at the moment when it first matters, each one time. showMomentSheet({ id, host,
 * strings, ctx, onClose }) → the sheet, or null for an unknown id; onClose(choice) runs one time when it is gone,
 * 'dismiss' for every quiet way out. The names in `ctx` come from other people: textContent only.
 * C# decides whether one shows. setMoments {seen, apps, lang, session, …} comes at the start; the page asks with
 * ixian:moment:<id>[:<arg>]; C# answers momentAnswer(id, arg, "1"|"0", caps) and has stored "seen" BEFORE it says
 * "1". No answer within ASK_WAIT_MS, or no state at all: the action of the user simply goes on.
 * createMomentClient({ bridge, onSessionEnd }) → { setState, pending, sessionTaken, seen, ask, answer, … }. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { illoMoment } from './illustrations.js';
import { createButton } from './button.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';

/* `ixihelp` = "What is IXI?", at the first look at the Wallet. */
/* `addrhelp` = "How people find you", at the first look at the Account page. */
export const MOMENT_IDS = ['lang', 'autodl', 'offline', 'firstixi', 'mic', 'app', 'pay', 'ixihelp', 'addrhelp'];
const MO_ART_OF = { lang: 'ai', autodl: 'autodl', offline: 'offline', firstixi: 'firstixi', mic: 'mic', app: 'app', pay: 'pay', ixihelp: 'pay', addrhelp: 'addr' };
/* What an app may do, with the words of the page of an app. */
const MO_CAP_ORDER = ['Storage', 'MultiUser', 'Authentication', 'TransactionSigning', 'RegisteredNamesManagement'];
const MO_CAP_GLYPH = { Storage: 'database', MultiUser: 'users', Authentication: 'user-circle', TransactionSigning: 'key', RegisteredNamesManagement: 'at' };

let moSeq = 0;
const moFill = (tpl, map) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (Object.prototype.hasOwnProperty.call(map, k) ? String(map[k]) : m));

function moCapLabel(c, strings) {
  switch (c) {
    case 'Storage': return strings.cap_Storage || 'Local storage';
    case 'MultiUser': return strings.cap_MultiUser || 'Multi-user';
    case 'Authentication': return strings.cap_Authentication || 'Sign in as you';
    case 'TransactionSigning': return strings.cap_TransactionSigning || 'Sign transactions';
    case 'RegisteredNamesManagement': return strings.cap_RegisteredNamesManagement || 'Manage names';
    default: return '';
  }
}
function moCapExplain(c, strings) {
  switch (c) {
    case 'Storage': return strings.capx_Storage || 'Can save data on your device so it remembers things between sessions.';
    case 'MultiUser': return strings.capx_MultiUser || 'Runs shared sessions so you can use this app together with friends.';
    case 'Authentication': return strings.capx_Authentication || 'Can prove who you are to this app using your Spixi identity, without a password.';
    case 'TransactionSigning': return strings.capx_TransactionSigning || 'Can ask you to approve IXI payments. You always confirm each one yourself.';
    case 'RegisteredNamesManagement': return strings.capx_RegisteredNamesManagement || 'Can read and manage your registered Ixian names.';
    default: return '';
  }
}

/** The texts of one sheet: { title, body, buttons: [[type, label, value]] }. */
export function momentCopy(id, ctx = {}, strings = getStrings()) {
  const name = String(ctx.name || '');
  switch (id) {
    case 'lang': return {
      title: strings.momentAiTitle || 'Translated with AI',
      body: strings.languageAiNote || 'Some text in this language was translated with AI and can contain errors. Tell us if you find one.',
      buttons: [['fill', strings.momentUnderstand || 'I understand', 'ok']],
    };
    case 'autodl': return {
      title: strings.momentAutoDlTitle || 'Download photos automatically?',
      body: strings.momentAutoDlBody || 'Then photos from your contacts download when they arrive, up to 10 MB each. You turn it on in Account › Privacy.',
      /* The chat never changes a setting. The button opens the settings, where the user decides. */
      buttons: [['fill', strings.momentOpenSettings || 'Open Settings', 'settings'], ['text', strings.backupNudgeSkip || 'Not now', 'dismiss']],
    };
    case 'offline': return {
      title: moFill(strings.momentOfflineTitle || 'Waiting for {name}', { name }),
      body: moFill(strings.momentOfflineBody || 'Files come directly from {name}’s device. The download continues by itself when {name} is online again.', { name }),
      buttons: [['fill', strings.ok || 'OK', 'ok']],
    };
    case 'firstixi': return {
      title: strings.momentFirstIxiTitle || 'You received your first IXI',
      body: strings.momentFirstIxiBody || 'Your wallet is only on this device. A backup is one file, locked with your password, that brings it back on a new phone.',
      buttons: [['fill', strings.backupNudgeCta || 'Back up now', 'backup'], ['text', strings.later || 'Later', 'dismiss']],
    };
    case 'mic': return {
      title: strings.momentMicTitle || 'Send voice messages',
      body: strings.momentMicBody || 'To record, Spixi needs your microphone. Your phone asks you next. Spixi uses it only while you record.',
      buttons: [['fill', strings.continue || 'Continue', 'continue'], ['text', strings.backupNudgeSkip || 'Not now', 'dismiss']],
    };
    case 'app': {
      const invited = ctx.invitedBy ? moFill(strings.momentAppInvited || '{name} invited you to this app.', { name: String(ctx.invitedBy) }) + ' ' : '';
      return {
        title: moFill(strings.momentAppTitle || 'Before you open {app}', { app: String(ctx.app || '') }),
        body: invited + (strings.momentAppBody || 'It runs inside Spixi. Only open apps from people you trust.'),
        buttons: [['fill', strings.open || 'Open', 'open'], ['text', strings.cancel || 'Cancel', 'dismiss']],
      };
    }
    case 'pay': return {
      title: strings.momentPayTitle || 'Before you pay',
      body: strings.momentPayBody || 'Payments cannot be undone. Check the contact and the amount on the next screen. The small network fee goes to the Ixian network, not to Spixi.',
      buttons: [['fill', strings.continue || 'Continue', 'continue']],
    };
    /* "Show my address" opens the sheet with the address, on the home page */
    case 'ixihelp': return {
      title: strings.momentIxiHelpTitle || 'What is IXI?',
      body: strings.momentIxiHelpBody || 'IXI is the Ixian network’s token. Friends can send you IXI: share your address with them. Payments cannot be undone.',
      buttons: [['fill', strings.momentShowAddress || 'Show my address', 'address'], ['text', strings.whatsNewGotIt || 'Got it', 'dismiss']],
    };
    /* the same on the Account page */
    case 'addrhelp': return {
      title: strings.momentAddrHelpTitle || 'How people find you',
      body: strings.momentAddrHelpBody || 'Spixi uses no phone numbers. People add you with your Ixian address. Share it, or let them scan your QR code. You find it in My address.',
      buttons: [['fill', strings.momentShowAddress || 'Show my address', 'address'], ['text', strings.whatsNewGotIt || 'Got it', 'dismiss']],
    };
    default: return null;
  }
}

/** What an app may do, as rows: known names only. */
export function momentCaps(caps) {
  const list = Array.isArray(caps) ? caps : String(caps || '').split(',');
  const have = list.map((c) => String(c).trim());
  return MO_CAP_ORDER.filter((c) => have.indexOf(c) >= 0);
}

export function showMomentSheet({ id, host, strings = getStrings(), ctx = {}, onClose } = {}) {
  const copy = momentCopy(id, ctx, strings);
  if (!copy) return null;

  const content = document.createElement('div');
  content.className = 'c-moment';
  content.dataset.moment = id;

  const artBox = document.createElement('div');
  artBox.className = 'c-moment__art';
  const art = illoMoment(MO_ART_OF[id], { className: 'c-moment__illo', hello: 'Hello', greet: strings.momentHello || 'Hello' });
  if (art) artBox.append(art);

  const title = document.createElement('h3');
  title.className = 'c-moment__title';
  title.textContent = copy.title;
  moSeq += 1;
  title.id = 'c-moment-t' + moSeq;
  content.append(artBox, title);

  const caps = id === 'app' ? momentCaps(ctx.caps) : [];
  if (caps.length) {
    content.dataset.caps = '';
    const list = document.createElement('ul');
    list.className = 'c-moment__caps';
    for (const c of caps) {
      const li = document.createElement('li');
      li.className = 'c-moment__cap';
      li.dataset.cap = c;
      const tile = document.createElement('span');
      tile.className = 'c-moment__cap-tile';
      tile.setAttribute('aria-hidden', 'true');
      tile.append(icon(MO_CAP_GLYPH[c] || 'apps'));
      const txt = document.createElement('span');
      txt.className = 'c-moment__cap-text';
      const b = document.createElement('b');
      b.textContent = moCapLabel(c, strings);
      const sm = document.createElement('small');
      sm.textContent = moCapExplain(c, strings);
      txt.append(b, sm);
      li.append(tile, txt);
      list.append(li);
    }
    content.append(list);
  }

  const body = document.createElement('p');
  body.className = 'c-moment__body';
  body.textContent = copy.body;
  body.id = 'c-moment-b' + moSeq;
  content.append(body);

  let choice = null;
  const btns = document.createElement('div');
  btns.className = 'c-moment__btns';
  for (const [type, label, value] of copy.buttons) {
    const b = createButton({ label, type, size: 56, width: 'full' });
    b.dataset.value = value;
    b.addEventListener('click', () => {
      if (choice) return;                         // one choice, whatever is tapped
      choice = value;
      closeSheet(sheet);
    });
    btns.append(b);
  }
  content.append(btns);

  let closed = false;
  const sheet = createSheet({
    content, host, strings,
    onDismiss: () => {
      if (closed) return;
      closed = true;
      try { if (onClose) onClose(choice || 'dismiss'); } catch (e) { /* a throw of the page must not stop the end */ }
    },
  });
  sheet.classList.add('c-moment__sheet');
  sheet.dataset.moment = id;
  /* the title names the sheet, the text describes it */
  sheet.removeAttribute('aria-label');
  sheet.setAttribute('aria-labelledby', title.id);
  sheet.setAttribute('aria-describedby', body.id);
  openSheet(sheet);
  return sheet;
}

/* ——— the side of the page ——— */

export const ASK_WAIT_MS = 1500;   // no answer by then: no sheet, and the action goes on
const MO_LANG_RE = /^[a-z]{2}-[a-z]{2}$/;
const MO_APP_RE = /^[A-Za-z0-9._-]{1,128}$/;

function moValidArg(id, arg) {
  if (id === 'lang') return MO_LANG_RE.test(arg);
  if (id === 'app') return MO_APP_RE.test(arg);
  return arg === '';
}

export const MO_SESSION_MS = 6 * 60 * 60 * 1000;   // the same as SMoments.SessionMs in C#
export function createMomentClient({ bridge, onSessionEnd = null } = {}) {
  let state = null;                               // what setMoments brought; null = no sheets
  const waits = new Map();                        // 'id:arg' → { onYes, onNo, timer, late }
  /* The time in which no second one comes. Its end is known here too (sessionMs from C#), so that the home page can
   * show its own cards again. */
  let sessionTimer = 0;
  let sessionDeadline = 0;   // by the clock of the day: a timer stands still while the phone sleeps
  const endSession = () => {
    clearTimeout(sessionTimer);
    sessionTimer = 0;
    sessionDeadline = 0;
    if (state && state.session) {
      state.session = false;
      /* later and not inside the caller, which may be drawing a card at this moment */
      setTimeout(() => { try { if (onSessionEnd) onSessionEnd(); } catch (e) {} }, 0);
    }
  };
  const armSession = (ms) => {
    clearTimeout(sessionTimer);
    sessionTimer = 0;
    sessionDeadline = 0;
    if (!(ms > 0)) return;
    sessionDeadline = Date.now() + ms;
    sessionTimer = setTimeout(endSession, ms);
  };
  const checkSession = () => { if (sessionDeadline && Date.now() >= sessionDeadline) endSession(); };
  try { if (typeof document === 'object') document.addEventListener('visibilitychange', checkSession); } catch (e) {}

  const key = (id, arg) => id + ':' + arg;
  function on() {
    try { return !!state && !!bridge && bridge.cap('moments'); } catch (e) { return false; }
  }
  function seen(id, arg = '') {
    if (!state) return true;
    if (id === 'app') return state.apps.indexOf(arg) >= 0;
    if (id === 'lang') return state.lang !== arg;            // only the language that waits can ask
    return state.seen.indexOf(id) >= 0;
  }

  return {
    /** setMoments(json); a broken one switches the sheets off. */
    setState(json) {
      let o = null;
      try { o = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { o = null; }
      if (!o || typeof o !== 'object' || !Array.isArray(o.seen) || !Array.isArray(o.apps)) return;
      state = {
        seen: o.seen.filter((x) => MOMENT_IDS.indexOf(x) >= 0),
        apps: o.apps.filter((x) => typeof x === 'string' && MO_APP_RE.test(x)),
        lang: (typeof o.lang === 'string' && MO_LANG_RE.test(o.lang)) ? o.lang : '',
        session: o.session === true,
      };
      const left = Number(o.sessionMs);
      /* sessionMs = the time left; 0 = it ends now; missing (an older app) = the full time */
      if (state.session && o.sessionMs !== undefined && Number.isFinite(left) && left <= 0) { state.session = false; armSession(0); }
      else armSession(state.session && Number.isFinite(left) && left > 0 && left <= MO_SESSION_MS ? Math.round(left) : (state.session ? MO_SESSION_MS : 0));
    },
    get state() { return state; },
    /** Is a question for this one on its way? Then a second tap waits for it. */
    pending(id, arg = '') { return waits.has(key(id, arg)) && !waits.get(key(id, arg)).timedOut; },
    /** True while another one cannot come; the home page then holds its cards back. */
    sessionTaken() { checkSession(); return !!state && state.session; },
    on,
    seen,
    /** Asks C#. `late: true` = a yes after ASK_WAIT_MS still shows the sheet, for one that comes after an action.
     * Without it a late yes is dropped, because the action has gone on. */
    ask(id, arg = '', onYes, onNo, opts = {}) {
      const no = () => { try { if (onNo) onNo(); } catch (e) {} };
      if (MOMENT_IDS.indexOf(id) < 0 || !moValidArg(id, arg) || !on() || seen(id, arg)) { no(); return false; }
      const k = key(id, arg);
      if (waits.has(k)) { no(); return false; }             // one question at a time
      const w = { onYes, onNo, late: !!opts.late, timedOut: false, timer: 0 };
      w.timer = setTimeout(() => {
        w.timedOut = true;
        if (!w.late) waits.delete(k);
        else setTimeout(() => { if (waits.get(k) === w) waits.delete(k); }, 30000);   // one that never gets an answer goes away
        no();
      }, ASK_WAIT_MS);
      waits.set(k, w);
      bridge.send('ixian:moment:' + id + (arg ? ':' + arg : ''));
      return true;
    },
    /** momentAnswer(id, arg, ok, caps) */
    answer(id, arg, ok, caps) {
      const a = String(arg == null ? '' : arg);
      const k = key(String(id), a);
      const w = waits.get(k);
      const yes = String(ok) === '1';
      if (yes && state) {                                     // C# has stored it: this page does not ask again
        if (id === 'app') { if (state.apps.indexOf(a) < 0) state.apps.push(a); }
        else if (id === 'lang') state.lang = '';
        else if (state.seen.indexOf(id) < 0) state.seen.push(id);
        /* These four do not hold another one back, in C# neither (S17MomentRules). */
        if (id !== 'firstixi' && id !== 'lang' && id !== 'ixihelp' && id !== 'addrhelp' && !state.session) { state.session = true; armSession(MO_SESSION_MS); }
      }
      if (!w) return;
      waits.delete(k);
      clearTimeout(w.timer);
      if (w.timedOut) {                                       // the action has gone on already
        if (yes && w.late) { try { if (w.onYes) w.onYes(String(caps || '').split(',').filter(Boolean)); } catch (e) {} }
        return;
      }
      if (yes) { try { if (w.onYes) w.onYes(String(caps || '').split(',').filter(Boolean)); } catch (e) {} }
      else { try { if (w.onNo) w.onNo(); } catch (e) {} }
    },
  };
}

/** For a sheet BEFORE an action (mic, app, pay). Yes: the sheet shows, its main button runs go(), every quiet way out
 * stop(). No, or no answer: go() at once, or `otherwise` instead of it when it is given. */
export function momentBeforeAction(client, { id, arg = '', ctx = {}, ctxFor = null, host, strings = getStrings(), go, stop, otherwise = null } = {}) {
  /* a second tap while the question is on its way stops, so that the page is not left waiting */
  if (client && client.pending(id, arg)) { try { if (stop) stop(); } catch (e) {} return; }
  let done = false;
  const g = () => { if (done) return; done = true; try { if (go) go(); } catch (e) {} };
  const st = () => { if (done) return; done = true; try { if (stop) stop(); } catch (e) {} };
  const o = otherwise ? () => { if (done) return; done = true; try { otherwise(); } catch (e) {} } : g;
  if (!client) { o(); return; }
  client.ask(id, arg, (caps) => {
    const c = ctxFor ? ctxFor(caps) : ctx;
    const sheet = showMomentSheet({ id, host, strings, ctx: c, onClose: (v) => (v === 'dismiss' ? st() : g()) });
    if (!sheet) o();
  }, o);
}

/** For a sheet AFTER an action (lang, autodl, offline, firstixi): a yes, also a late one, calls show(caps), and the
 * page shows it when nothing else is on screen. */
export function momentAfterResult(client, id, arg, show) {
  if (!client) return false;
  return client.ask(id, arg || '', (caps) => { try { show(caps); } catch (e) {} }, null, { late: true });
}
