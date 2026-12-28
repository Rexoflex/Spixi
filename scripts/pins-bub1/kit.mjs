/* bub1: the shared words of the pins. NOT a pin module. The BUILT chat.html in jsdom (pins-s9/b1-kit.mjs), C#'s pushes, the verbs that go out. */
import { b1Kit } from '../pins-s9/b1-kit.mjs';
export function bubKit(h) {
  const K = b1Kit(h), T = K.T0, ME = 'addrMe';
  let n = 0;
  const file = (id, o = {}) => ['addFile', id, o.me ? ME : (o.addr || 'addrPeer'), o.nick || '', '', 'f' + id, o.name || 'report.pdf', String(T + (++n)), o.me ? 'True' : 'False', 'False', 'False', String(o.pct || 0), o.done ? 'True' : 'False', 'False', 'True', o.transfer || '', '1', o.voice || '', '', '', o.size ?? '2411724'];
  const pay = (id, o) => ['addPaymentRequest', id, o.tx || '', o.me ? ME : (o.addr || 'addrPeer'), o.nick || '', '', '', o.amount || '25', '', '', String(T + (++n)), o.me ? 'True' : '', 'True', 'True', o.view || 'True', o.kind || 'payment', o.st || 'completed', o.fiat || '', 'False'];
  const call = (id, o) => ['addCall', id, o.text, o.dec ? 'True' : 'False', String(T + (++n)), o.me ? 'True' : 'False', o.missed ? 'True' : 'False', String(o.secs || 0), o.mine ? 'True' : 'False', o.live ? 'True' : 'False', o.theirs ? 'True' : 'False'];
  const app = (id, o = {}) => ['addAppRequest', id, 'app1', o.name || 'Chess', o.img || 'img/app-noicon.jpg', o.me ? ME : 'addrPeer', '', '', String(T + (++n)), o.me ? 'True' : 'False', 'True', 'True', o.st || '', o.url || ''];
  const text = (id, o) => [o.me ? 'addMe' : 'addThem', id, o.me ? ME : (o.addr || 'addrPeer'), o.nick || (o.me ? 'Me' : 'Ana'), '', o.text, String(T + (++n)), 'True', 'True', 'True', 'False', o.fail ? 'True' : 'False', '', o.reply || '', '', '', '', o.voice || ''];
  const open = async (items, o = {}) => {
    const s = await K.open({ rows: false, caps: 'reply,edit,voice,media,payRequest,resend,mediaAutoOff', ...o, hist: (x) => { for (const a of items) x.push(...a); } });
    s.row = (id) => K.rowOf(s.d, id);
    s.glyph = (el) => { const g = el && el.querySelector('svg:not(.c-ring)'); if (!g) return ''; for (const k of GLYPHS) if (s.W.SpixiIcons.icon(k).innerHTML === g.innerHTML) return k; return '?'; };
    s.verbs = (re) => s.sent.filter((c) => re.test(c));
    s.cs = (el, p, pseudo) => s.W.getComputedStyle(el, pseudo).getPropertyValue(p).trim();
    /* the text of every rule that matches (jsdom does not expand a shorthand that holds var()) */
    s.rules = (el, pseudo = '') => { const out = []; const walk = (rs) => { for (const r of rs) { if (r.cssRules && !r.selectorText) { if (!/^@media/.test(r.cssText)) walk(r.cssRules); continue; } if (!r.selectorText) continue; for (const q of r.selectorText.split(/,(?![^(]*\))/)) { const t = q.trim(); if (pseudo ? !t.endsWith(pseudo) : /::/.test(t)) continue; try { if (el.matches(pseudo ? t.slice(0, -pseudo.length) : t)) out.push(r.style.cssText); } catch (e) { /* a selector jsdom does not know */ } } } }; for (const sh of s.d.styleSheets) { try { walk(sh.cssRules); } catch (e) { /* no rules */ } } return out.join(' '); };
    return s;
  };
  return { ...K, T, file, pay, call, app, text, open, openRaw: K.open };
}
const GLYPHS = ['download', 'x', 'arrow-up-right', 'arrow-down-left', 'rotate-clockwise-2', 'clock-hour-10', 'wallet', 'phone', 'phone-incoming', 'phone-outgoing', 'phone-x', 'phone-off', 'check', 'rocket', 'player-play', 'player-pause', 'microphone', 'dots'];
