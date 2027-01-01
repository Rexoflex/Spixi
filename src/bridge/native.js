/** The bridge to C#, and nothing else: no component is used here (p1.js writes log lines only).
 * Page to C#: location.href = "ixian:<command>[:<params>]", sent as it is given. C# decodes the whole command ONE
 * time, so the caller encodes a part with free text (encodeURIComponent). Passwords go out as they are, on purpose:
 * C# encrypts the wallet with what it reads (LaunchPage.xaml.cs). Never encode them.
 * C# to page: executeUiCommand(fn, 'base64', …). The texts arrive as they are and are NOT made safe for HTML: a page
 * puts them in with textContent only. `SPIXI_ENV.capabilities` says what this app can do; a name that is missing
 * means no. */

import { p1Sent } from '../components/p1.js';   // temporary, goes out with the other [P1] log lines

/** Base64 to text. A plain text needs no more than atob; only one with a byte above 127 is decoded as UTF-8. The
 * index loop and not Uint8Array.from(bin, cb), which is about 30 times slower on the picture of an app. */
export function b64ToUtf8(b64) {
  const bin = atob(b64);
  const len = bin.length;
  let i = 0;
  for (; i < len; i++) if (bin.charCodeAt(i) > 127) break;
  if (i === len) return bin;                       // plain ASCII: done
  const bytes = new Uint8Array(len);
  for (let j = 0; j < len; j++) bytes[j] = bin.charCodeAt(j);
  return new TextDecoder().decode(bytes);
}

/** emit(command) takes the place of location.href, for tests and the demo pages; win = the window that gets the
 * functions for C#. Returns { send, expose, exposeAll, ready, painted, cap, capabilities, copy }. */
export function createNativeBridge({ emit, win } = {}) {
  const w = win || window;
  /* The commands go out one by one. The WebView takes one navigation at a time: two in the same turn would lose the
   * first. So the first goes at once and each later one in a turn of its own. C# stops every ixian: navigation, so
   * the page stays. */
  const outbox = [];
  let draining = false;
  const drain = () => {
    if (!outbox.length) { draining = false; return; }
    // a throw costs one command and not the ones after it
    try { w.location.href = outbox.shift(); }
    finally { setTimeout(drain, 0); }
  };
  const queued = (command) => {
    outbox.push(command);
    if (!draining) { draining = true; drain(); }
  };
  const sink = emit || queued;
  let readySent = false;
  let paintedSent = false;   // one time, see painted()

  const capabilities = (w.SPIXI_ENV && w.SPIXI_ENV.capabilities) || {};

  const bridge = {
    /** Sends a whole command; it must start with ixian:. */
    send(command) {
      if (typeof command !== 'string' || !command.startsWith('ixian:')) {
        throw new TypeError('bridge.send expects a full "ixian:…" command, got: ' + command);
      }
      sink(command);
      try { p1Sent(command); } catch (e) {}   // temporary, goes out with the other [P1] log lines
    },
    /** Makes a function that C# can call; it gets the decoded texts. */
    expose(name, fn) {
      w[name] = fn;
      return fn;
    },
    exposeAll(map) {
      for (const name of Object.keys(map)) bridge.expose(name, map[name]);
    },
    /** ixian:onload, one time: C# waits for it before it sends anything. */
    ready() {
      if (readySent) return;
      readySent = true;
      bridge.send('ixian:onload');
    },
    /** Tells C# that the page is painted, so that it shows the page now and not after its fixed time (revealDelayMs).
     * A page that never calls this is shown after that time, so the call can only make it earlier.
     * Call it when the data is ON THE SCREEN and not when it arrives: hence the two frames. Too early would show an
     * empty page. Only the first call counts. */
    painted() {
      if (paintedSent) return;
      paintedSent = true;
      const fire = () => { try { bridge.send('ixian:painted'); } catch (e) {} };
      if (typeof w.requestAnimationFrame === 'function') w.requestAnimationFrame(() => w.requestAnimationFrame(fire));
      else fire();
    },
    cap(name) { return !!capabilities[name]; },
    capabilities,
    /** Copies a text through C# (ixian:copytext:<token>:<base64url>, answered with nativeCopyResult): on a Mac and an
     * iPhone a copy by the page does not always reach other apps. Null at once when it is not sent; else a promise
     * of true or false, or null when no answer comes, and clipboard.js then copies in the page.
     * It only writes. The text is never written to a log. */
    copy(text) {
      const s = String(text == null ? '' : text);
      /* Null at once and not as a promise: clipboard.js must copy in the page within the tap of the user, or WebKit
       * refuses. */
      if (!s || s.length > NATIVE_COPY_MAX) return null;
      let payload;
      try { payload = utf8ToB64Url(s); } catch (e) { return null; }
      const token = String(++copySeq);
      return new Promise((resolve) => {
        const timer = w.setTimeout(() => { pendingCopies.delete(token); resolve(null); }, NATIVE_COPY_TIMEOUT_MS);
        pendingCopies.set(token, { resolve, timer });
        try { bridge.send('ixian:copytext:' + token + ':' + payload); }
        catch (e) { w.clearTimeout(timer); pendingCopies.delete(token); resolve(null); }
      });
    },
  };
  /* The answer of C#. Set here, so that every page with a bridge has it before the first copy. An unknown token does
   * nothing. */
  const pendingCopies = new Map();
  w.nativeCopyResult = (token, ok) => {
    const p = pendingCopies.get(String(token));
    if (!p) return;
    pendingCopies.delete(String(token));
    w.clearTimeout(p.timer);
    p.resolve(ok === '1');
  };
  /* The way for clipboard.js, which is a component and does not import the bridge. A page without a bridge copies by
   * itself. */
  w.__spixiNativeCopy = bridge.copy;
  return bridge;
}

/** The longest text for this way, the limit of the message field too; a longer one is copied in the page. */
export const NATIVE_COPY_MAX = 64000;
/** No answer in this time: copy in the page. */
export const NATIVE_COPY_TIMEOUT_MS = 2000;
let copySeq = 0;

/** Text to base64 with the alphabet for URLs: C# decodes the whole URL, and a '+' would become a blank. */
export function utf8ToB64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The function that C# calls for every command to the page. */
export function installExecuteUiCommand(win) {
  const w = win || window;
  w.executeUiCommand = function executeUiCommand(cmd) {
    const args = [];
    try {
      // C# sends null for a value that it does not have, and atob(null) would throw and lose the whole command: so it
      // becomes ''. A text that starts with data: stays as it is; C# sends none, ':' is not in base64.
      for (let i = 1; i < arguments.length; i++) {
        const a = arguments[i];
        if (a == null) { args.push(''); continue; }
        args.push(typeof a === 'string' && a.startsWith('data:') ? a : b64ToUtf8(a));
      }
      if (typeof cmd !== 'function') {
        // eslint-disable-next-line no-console
        console.error('executeUiCommand: not a function', cmd);
        return;
      }
      cmd.apply(null, args);
    } catch (e) {
      // one line in the console: no window for the user, and no throw into C# eslint-disable-next-line no-console
      console.error('executeUiCommand dispatch failed', e);
    }
  };
  return w.executeUiCommand;
}
