/* The shared words of the pins of the album and of the photo in full screen. NOT a pin module. The BUILT chat.html in jsdom (pins-bub1/kit.mjs). */
import { bubKit } from '../pins-bub1/kit.mjs';
export function photoKit(h) {
  const K = bubKit(h), GID = 'abcdefabcdefabcd';
  let n = 0;
  /* addFile of a photo; o.i = its place in the album, o.n = how many the sender named, o.cap = the id of the caption */
  const photo = (id, o = {}) => ['addFile', id, o.me ? 'addrMe' : (o.addr || 'addrPeer'), o.nick || '', '', 'f' + id, o.name || 'IMG_' + id + '.jpg', String(K.T + 100 + (++n)), o.me ? 'True' : 'False', 'True', 'True', o.done ? '100' : '0', o.done ? 'True' : 'False', 'False', 'True', o.transfer || '', o.gone ? '0' : '1', o.voice || '', o.i === undefined ? '' : [o.gid || GID, o.i, o.n || 4, o.cap || ''].join('|'), '', String(o.size ?? 2411724)];
  const CAPS = 'reply,edit,voice,media,savePhoto,savePhotos,sharePhotos,albumGeo';
  const open = async (items, o = {}) => {
    const s = await K.open(items.filter((a) => a[0] !== 'thumb'), { caps: CAPS, ...o });
    /* C#'s preview of a photo, and its load (jsdom loads no picture) */
    s.show = async (...ids) => { for (const id of ids) s.push('setFileThumb', id, K.JPG); for (const i of s.d.querySelectorAll('.c-mbubble img')) i.dispatchEvent(new s.W.Event('load')); await h.sleep(60); };
    s.wait = (ms) => h.sleep(ms);
    s.v = () => [...s.d.querySelectorAll('.c-mviewer')].filter((v) => v.dataset.open !== undefined).pop() || null;
    s.q = (sel) => { const v = s.v(); return v && v.querySelector(sel); };
    s.t = (sel) => { const e = s.q(sel); return e && !e.hidden && !e.closest('[hidden]') ? e.textContent : ''; };
    s.acts = () => (s.v() ? [...s.v().querySelectorAll('.c-mviewer__act')].filter((b) => !b.hidden).map((b) => b.dataset.act).join() : 'closed');
    s.act = (id) => s.q('[data-act="' + id + '"]').click();
    s.key = (key) => { (s.d.activeElement || s.d.body).dispatchEvent(new s.W.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };
    s.menu = () => { const b = s.q('.c-mviewer__dots'); if (!b || b.hidden) return null; b.click(); return [...s.v().querySelectorAll('.c-mviewer__item')]; };
    s.shut = async () => { if (s.v()) s.v().close(); await h.sleep(320); };
    s.modal = () => s.d.querySelector('.c-modal[data-open]');
    s.yes = () => { if (s.modal()) [...s.modal().querySelectorAll('button')].pop().click(); };
    s.no = () => { if (s.modal()) s.modal().querySelector('button').click(); };
    /* a tap on the photo `id`: a row of its own, or a cell of an album */
    s.tile = (id) => [...s.d.querySelectorAll('#messages .c-mbubble')].find((b) => (b.getAttribute('aria-label') || '').includes('IMG_' + id + '.')) || (s.row(id) && s.row(id).querySelector('.c-mbubble, .c-fbubble'));
    s.tap = (id) => s.tile(id).click();
    /* the verbs since the last question (the bridge sends one per macrotask) */
    s.out = async (re) => { await h.sleep(40); const l = s.sent.filter((x) => re.test(x)); s.sent.length = 0; return l.join(); };
    s.grid = () => { const g = s.d.querySelector('.c-mgrid'); return g ? { n: g.dataset.n, cells: g.querySelectorAll('.c-mgrid__cell').length, places: g.querySelectorAll('.c-mgrid__place').length, load: g.dataset.load || '', text: (g.querySelector('.c-mgrid__load') || { textContent: '' }).textContent } : null; };
    s.g = () => { const g = s.grid(); return g ? [g.n, g.cells, g.places, g.load, g.text].join() : 'none'; };
    s.toast = () => { const t = [...s.d.querySelectorAll('.c-toast')].pop(); return t ? t.textContent.trim() : ''; };
    return s;
  };
  return { ...K, photo, open, CAPS, GID };
}
