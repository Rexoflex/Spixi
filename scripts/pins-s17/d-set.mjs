/* ==== S17 D (#1331) — THE BACKUP DRAWING IS HELD AFTER ITS ENTRANCE ====
 * On the BUILT index.html bundle (jsdom): the entrance pieces of the backup art are il-* classes, so watchEntrance holds it
 * (data-held) after the entrance.
 * ★ artbuild (ruling 2600): the rows LESS SHINE and THE CALM CHEST held the look of the old drawings and are retired with them.
 * Deliberate break: the il- prefix dropped from the pieces → no data-held. */
import { b2Kit } from '../pins-s9/b2-kit.mjs';
export default async function (h) {
  const { ok, sleep } = h;
  const { boot } = b2Kit(h);
  let s = null;
  try {
    s = await boot('index.html');
    const { W } = s;
    const S = W.Spixi;
    /* ★ artbuild (ruling 2600): the two rows LESS SHINE (the gloss sheets) and THE CALM CHEST (the two-clip body) are RETIRED — the art pack has no gloss sheet
       (`<x>Gl` / `chgl`) and another backup drawing. The behaviour row below (held after the entrance) stays. */
    const c = S.illoBackup();

    /* held after the entrance: jsdom runs no CSS animation, so drive the events watchEntrance listens to */
    const host = s.d.createElement('div'); s.d.body.append(host); host.append(c);
    const pieces = [...c.querySelectorAll('[class]')].filter((e) => e.getAttribute('class').split(/\s+/).some((k) => /^il-/.test(k) && k !== 'il-ground'));
    for (const p of pieces) p.dispatchEvent(new W.Event('animationstart', { bubbles: true }));
    for (const p of pieces) p.dispatchEvent(new W.Event('animationend', { bubbles: true }));
    await sleep(20);
    ok(pieces.length >= 2 && c.hasAttribute('data-held'),   // artbuild2: was 5 — the new backup drawing enters in two pieces
     
      '★ S17 D (#1331): the backup art is HELD after its entrance — every il-* piece counted by watchEntrance, data-held on the root once each ended (illo.css then pins the end frames; the slow float keeps running) — pieces ' + pieces.length);
  } catch (e) {
    ok(false, '★ S17 D threw: ' + e.message);
  } finally { if (s) { try { s.dom.window.close(); } catch (_) {} s = null; } }
}
