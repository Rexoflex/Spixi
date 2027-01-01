/* "Download photos automatically" works alone; "Load pictures and GIFs" is about pictures from the web. The BUILT pages in jsdom. Breaks: breaks.mjs.
 *   F1 with that switch off, a photo that came by itself and a photo that came after a tap are the same in the chat, alone and in an album: the picture shows and opens · F2 with that switch off a GIF, a picture from a link and
 *      the icon of a mini app load nothing, before and after a photo came by itself; the small preview of an offer is not shown · F3 the small text under the row in 14 languages: the size, no name of another setting; the
 *      row shows it, and it changes with neither switch.
 * The decision and the answers of the verb run in scripts/csh (S11ChatTests.cs); its call site: pins-s11/c-wiring.mjs.
 * LIMITS: jsdom loads no picture; "loads nothing" = no address from the web in the page's pictures and styles. */
import { photoKit } from '../pins-bub2/kit.mjs';
import { b2Kit } from '../pins-s9/b2-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, sleep } = h, K = photoKit(h), J = JSON.stringify;
  const row = (id, words, got, want) => ok(J(got) === J(want), 'walkfix13 (' + id + '): ' + words + ' — ' + J(got));
  const OFF = K.CAPS + ',mediaAutoOff', ON = K.CAPS + ',mediaAutoOn';
  const come = async (s, ids, tapped) => { for (const id of ids) { if (tapped) s.tap(id); s.push('updateFile', 'f' + id, '0', 'False'); s.push('updateFile', 'f' + id, '40', 'False'); s.push('updateFile', 'f' + id, '100', 'True'); } await s.wait(60); for (const id of ids) s.push('setFileThumb', id, K.JPG); for (const id of ids) for (const i of s.tile(id).querySelectorAll('img')) i.dispatchEvent(new s.W.Event('load')); await s.wait(60); };
  const web = (s) => [...s.d.querySelectorAll('img, video, source, image, [style*="url("]')].map((n) => (n.getAttribute('src') || n.getAttribute('href') || n.getAttribute('style') || '')).filter((u) => /^\s*https?:|url\(["']?https?:/i.test(u)).length;
  const looks = (s, id) => s.tile(id).outerHTML.replace(/\s(style|data-enter|id|aria-describedby)="[^"]*"/g, '');
  {
    const got = {};
    for (const [name, items, ids] of [['alone', [K.photo('b00')], ['b00']], ['album', [0, 1, 2].map((i) => K.photo('b0' + i, { i, n: 3 })), ['b00', 'b01', 'b02']]]) {
      const a = await K.open(items, { caps: OFF }), b = await K.open(items, { caps: OFF }), c = await K.open(items, { caps: ON });
      await come(a, ids, false); await come(b, ids, true); await come(c, ids, false);
      const all = (s) => ids.map((id) => looks(s, id)).join('');
      got[name] = [all(a) === all(b), all(a) === all(c), ids.every((id) => a.tile(id).querySelector('img[src^="data:image/jpeg"]')), a.g()].join();
      a.tap(ids[0]); await sleep(60); got[name + 'Opens'] = !!a.v();
      for (const s of [a, b, c]) s.W.close();
    }
    row('F1', 'a photo that came by itself is drawn as one that was tapped, with the other switch off too', got, { alone: 'true,true,true,none', aloneOpens: true, album: 'true,true,true,3,3,0,,', albumOpens: true });
  }
  {
    const GIF = 'https://media.tenor.com/abc/x.gif', PIC = 'https://apps.spixi.io/a/b.png', items = () => [K.text('g1', { text: GIF }), K.text('g2', { text: PIC }), K.app('a1', { img: 'https://apps.spixi.io/icon.png' }), K.photo('b00'), K.photo('b01')];
    const got = {}, s = await K.open(items(), { caps: OFF }), on = await K.open(items(), { caps: ON }), offer = (x) => { x.push('setOfferPreview', 'b01', K.JPG); return !!x.tile('b01').querySelector('img[src^="data:"]'); };
    got.before = web(s); await come(s, ['b00'], false); got.after = web(s); s.push(...K.text('g3', { text: GIF })); await sleep(60); got.again = web(s); got.offer = offer(s); got.on = web(on) >= 3 && offer(on);
    row('F2', 'a picture from the web still waits for a tap', got, { before: 0, after: 0, again: 0, offer: false, on: true });
    s.W.close(); on.W.close();
  }
  {
    const LANG = 'cn-cn de-de en-us es-co fr-fr id-id it-it ja-jp lt-lt pt-br ru-ru sl-si sq-al sr-sp'.split(' '), bad = [];
    for (const l of LANG) { const t = JSON.parse(readFileSync(join(root, 'src/strings/' + l + '.json'), 'utf8')), x = t.photoAutoDlHint || ''; if (!/10 (MB|Mo|МБ)/.test(x) || /GIF|[“”„«»「」"]/.test(x) || x.includes(t.loadMedia) || x.length > 26 || (l !== 'en-us' && x === 'Photos up to 10 MB.')) bad.push(l + ' ' + x); }
    const { boot } = b2Kit(h), s = await boot('settings.html'), got = { bad }; s.push('setCaps', 'readReceipts,typing,hideOnline,photoPreviews,photoAutoDl,mediaAutoOff'); s.push('setPhotoAutoDl', 'always'); await sleep(150);
    [...s.d.querySelectorAll('button.c-settings__row')].find((x) => /^\s*Privacy/.test(x.textContent || '')).click(); await sleep(250);
    const sub = () => s.d.querySelector('[data-pref="photoAutoDl"] .c-settings__row-sub').textContent; got.off = sub(); s.push('setCaps', 'mediaAutoOn'); await sleep(60); got.on = sub(); s.W.close();
    row('F3', 'the text under the row names the size and no other setting', got, { bad: [], off: 'Photos up to 10 MB.', on: 'Photos up to 10 MB.' });
  }
}
