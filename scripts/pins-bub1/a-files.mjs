/* bub1, what waits for a tap or is on its way: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks.mjs.
 *   F1 the file card, every state that C# sends × direction: the lead, the ONE line, what a tap sends (one time for two taps where it is one action), and
 *      nothing where nothing can be done: an offer loads · my file that nobody took yet is taken back by the round button only · a running one has no
 *      tap · a file that is here opens · F2 the ticks: the same card node, the ring and the per cent, the way back gone at the first tick, "Paused", then the
 *      file's own sign; the names for a screen reader · F3 a voice file that is not here: the arrow, "Tap to load · 84 KB", the size only when it is known, the tap, on the button or on the words, is
 *      C#'s voiceplay; here = play and the length · F4 a photo that waits: one round button and the size on a calm ground or on the sender's preview,
 *      ONE accept, the same square from the first frame to the last · F5 a GIF: no address on the picture before the tap (no request), the site alone in
 *      words and name; the tap gives the picture its address.
 * LIMITS: no layout and no picture load in jsdom: the heights and the look are measured in Chrome (docs/review-brief-bub1.md). `failed` is a state that C# never sends: component only. */
import { bubKit } from './kit.mjs';
export default async function (h) {
  const { ok, sleep } = h, K = bubKit(h), GIF = 'https://media.tenor.com/abcDEF123/dance.gif?itemid=77';
  const seen = (s, id) => { const c = s.row(id).querySelector('.c-fbubble'), l = c.querySelector('.c-fbubble__lead'); return [l.classList.contains('c-round') ? s.glyph(l) + ':' + l.dataset.tone : 'sign:' + l.textContent, c.querySelector('.c-fbubble__meta').textContent].join(' | '); };
  {
    const s = await K.open([K.file('a1'), K.file('a2', { pct: 42, transfer: 'live:42' }), K.file('a3', { done: 1, pct: 100 }), K.file('b1', { me: 1 }), K.file('b2', { me: 1, pct: 42 }), K.file('b3', { me: 1, done: 1, pct: 100 }), K.file('a4', { size: '' })]);
    const look = Object.fromEntries(['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'a4'].map((id) => [id, seen(s, id)]));
    const taps = {};
    for (const id of ['a1', 'a2', 'a3', 'b1', 'b2', 'b3']) { const from = s.sent.length, c = s.row(id).querySelector('.c-fbubble'); c.click(); c.click(); await sleep(350); taps[id] = s.sent.slice(from).filter((x) => /file/.test(x)).join('+'); }
    const back = [...s.d.querySelectorAll('#messages .c-fbubble__cancel')].map((b) => b.closest('[data-msgid]').dataset.msgid).join();
    const x = s.row('b1').querySelector('.c-fbubble__cancel'), from = s.sent.length, name = x && x.getAttribute('aria-label');
    if (x) { x.click(); x.click(); } await sleep(350);
    const cancel = s.sent.slice(from).filter((v) => /deleteMessage/.test(v)).join('+');
    ok(look.a1 === 'download:fill | 2.3 MB · Tap to load' && look.a4 === 'download:fill | Tap to load' && look.a2 === 'download:tonal | 42% · keep Spixi open' && look.a3 === 'sign:PDF | PDF · 2.3 MB'
      && look.b1 === 'x:tonal | Waiting · keep Spixi open' && look.b2 === 'arrow-up-right:tonal | 42% · keep Spixi open' && look.b3 === 'sign:PDF | PDF · 2.3 MB'
      && taps.a1 === 'ixian:acceptfile:fa1' && taps.a3 === 'ixian:openfile:fa3' && taps.b3 === 'ixian:openfile:fb3' && !taps.a2 && !taps.b1 && !taps.b2
      && back === 'b1' && name === 'Cancel sending report.pdf' && cancel === 'ixian:contextAction:deleteMessage:b1',
    'bub1 (F1): the file card says and does one thing in each state, in both directions — ' + JSON.stringify({ look, taps, back, name, cancel }));
    s.W.close();
  }
  {
    const s = await K.open([K.file('a1'), K.file('b1', { me: 1 }), K.file('a5', { pct: 20, transfer: 'paused:20' })]);
    const card = () => s.row('b1').querySelector('.c-fbubble'), was = card(), out = [seen(s, 'b1') + was.getAttribute('aria-label')];
    const paused = seen(s, 'a5') + ' ' + s.row('a5').querySelector('.c-fbubble').getAttribute('aria-label') + ' ' + s.row('a5').querySelector('[role="progressbar"]').getAttribute('aria-label');
    let named = '';
    for (const p of ['0', '30', '61']) { s.push('updateFile', 'fb1', p, 'False'); await sleep(40); named = card().getAttribute('aria-label'); const l = card().querySelector('[role="progressbar"]'); out.push([seen(s, 'b1'), l.getAttribute('aria-valuenow'), l.querySelector('.c-ring__arc').getAttribute('stroke-dasharray'), !!s.row('b1').querySelector('.c-fbubble__cancel')].join(' ')); }
    s.push('updateFile', 'fa5', '21', 'False'); await sleep(40);
    const live = seen(s, 'a5');
    s.push('updateFile', 'fb1', '100', 'True'); await sleep(60);
    const end = [seen(s, 'b1'), card().getAttribute('aria-label'), card().disabled, !!card().querySelector('.c-ring, [role="progressbar"]')].join(' ');
    const S = s.W.Spixi, f = S.createFileBubble({ name: 'x.pdf', state: 'progress', progress: 5, size: 1000, strings: {}, onRetry: () => { tries += 1; } }); let tries = 0;
    s.d.body.append(f); S.setFileProgress(f, 5, { state: 'failed' }); const fc = f.querySelector('.c-fbubble'); fc.click();
    let taken = 0; const offer = S.createFileBubble({ name: 'y.pdf', state: 'offer', strings: {}, onAccept: () => { taken += 1; } }).querySelector('.c-fbubble'); offer.click(); offer.disabled = false; offer.click();
    const failed = [s.glyph(fc.querySelector('.c-fbubble__lead')), fc.querySelector('.c-fbubble__lead').dataset.tone, fc.querySelector('.c-fbubble__meta').textContent, tries].join();
    ok(card() === was && out[0] === 'x:tonal | Waiting · keep Spixi openSending report.pdf, 2.3 MB, Waiting' && named === 'Sending report.pdf, 2.3 MB' && out[1] === 'arrow-up-right:tonal | 0% · keep Spixi open 0 0 100 false' && out[2] === 'arrow-up-right:tonal | 30% · keep Spixi open 30 30 100 false'
      && out[3] === 'arrow-up-right:tonal | 61% · keep Spixi open 61 61 100 false' && /^sign:PDF \| PDF · 2\.3 MB Open report\.pdf, 2\.3 MB(, \w+)? false false$/.test(end)
      && paused === 'download:tonal | Paused · 20% Paused report.pdf, 20% Paused' && live === 'download:tonal | 21% · keep Spixi open' && taken === 1 && failed === 'rotate-clockwise-2,error,Transfer failed · Tap to retry,1',
    'bub1 (F2): the ticks run in place, in the same card: the ring, the per cent, no way back after the first one, then the file\'s own sign — ' + JSON.stringify({ named, taken, out, end, paused, live, failed }));
    s.W.close();
  }
  {
    const s = await K.open([K.file('a1', { voice: '1', name: 'v.ogg', size: '86016' }), K.file('a2', { voice: '1', name: 'v.ogg', size: '' }), K.file('a3', { voice: '1', name: 'v.ogg', done: 1, pct: 100 }), K.text('a4', { text: 'x', voice: '18000' })]);
    const v = (id) => { const w = s.row(id).querySelector('.c-voice'), p = w.querySelector('.c-voice__play'); return [s.glyph(p), w.querySelector('.c-voice__time').textContent, p.getAttribute('aria-label')].join(' | '); };
    const look = ['a1', 'a2', 'a3', 'a4'].map(v); s.row('a1').querySelector('.c-voice__play').click(); s.row('a1').querySelector('.c-voice__play').click(); s.row('a2').querySelector('.c-voice__time').click(); s.row('a4').querySelector('.c-voice__time').click(); await sleep(350);
    const tap = s.verbs(/voice|accept/).join('+');
    s.push('voiceState', 'a1', 'loading', '0', '0'); await sleep(30); const spin = !!s.row('a1').querySelector('.c-voice__spin') && !s.row('a1').querySelector('.c-voice').hasAttribute('data-away');
    s.push('updateFile', 'fa1', '100', 'True'); s.push('voiceState', 'a1', 'stopped', '0', '9000'); s.push('voiceInfo', 'a1', '9000', '10,20'); await sleep(80);
    const here = v('a1');
    ok(look[0] === 'download | Tap to load · 84 KB | Play voice message, Tap to load · 84 KB' && look[1] === 'download | Tap to load | Play voice message, Tap to load' && look[2] === 'player-play |  | Play voice message'
      && look[3] === 'player-play | 0:18 | Play voice message, 0:18' && tap === 'ixian:voiceplay:a1+ixian:voiceplay:a2' && spin && here === 'player-play | 0:09 | Play voice message, 0:09',
    'bub1 (F3): a voice file that is not here shows the arrow and its size, the tap is the same as before, the length comes with the file — ' + JSON.stringify({ look, tap, spin, here }));
    s.W.close();
  }
  {
    const s = await K.open([K.file('a1', { name: 'p.jpg' }), K.file('a2', { name: 'q.jpg' })], { caps: 'reply,media,photoTileLite,mediaAutoOn' });
    const tile = (id) => s.row(id).querySelector('.c-mbubble');
    const look = (id) => { const t = tile(id), o = t.querySelector('.c-mbubble__overlay'); return [t.dataset.file, t.hasAttribute('data-pv'), t.querySelectorAll('.c-round').length, s.glyph(o), (o.querySelector('.c-mbubble__note') || {}).textContent, !!t.querySelector('.c-mbubble__preview'), !!t.querySelector('.c-mbubble__file'), t.style.aspectRatio, t.getAttribute('aria-label')].join('|'); };
    s.push('setOfferPreview', 'a2', K.JPG); await sleep(40);
    const one = look('a1'), two = look('a2');
    tile('a1').click(); tile('a1').click(); await sleep(200); const tap = s.verbs(/acceptfile/).join('+');
    const box = [tile('a1').style.aspectRatio];
    s.push('updateFile', 'fa1', '40', 'False'); await sleep(60); box.push(tile('a1').style.aspectRatio);
    const run = [tile('a1').dataset.file, tile('a1').hasAttribute('data-pv'), tile('a1').querySelector('.c-mbubble__ring .c-ring__arc').getAttribute('stroke-dasharray')].join();
    s.push('updateFile', 'fa1', '100', 'True'); await sleep(60); box.push(tile('a1').style.aspectRatio);
    const end = [tile('a1').dataset.file, tile('a1').hasAttribute('data-pv')].join();
    ok(one === 'offer|true|1|download|2.3 MB|false|false|1 / 1|Download p.jpg, 2.3 MB' && two === 'offer|true|1|download|2.3 MB|true|false|1 / 1|Download q.jpg, 2.3 MB' && tap === 'ixian:acceptfile:fa1'
      && run === 'progress,true,40 100' && end === 'complete,false' && new Set(box).size === 1,
    'bub1 (F4): a photo that waits is one round button and its size, with and without a preview, in the square that the picture takes — ' + JSON.stringify({ one, two, tap, run, end, box }));
    s.W.close();
  }
  {
    const s = await K.open([K.text('a1', { text: GIF }), K.text('a2', { text: 'https://i.giphy.com/abcdefg.gif', me: 1 })]);
    const t = s.row('a1').querySelector('.c-mbubble'), img = t.querySelector('.c-mbubble__img'), site = t.querySelector('.c-mbubble__site');
    const before = [img.hasAttribute('src'), t.querySelectorAll('img').length, t.dataset.state, site.textContent, site.hidden, t.getAttribute('aria-label'), s.row('a2').querySelector('.c-mbubble__site').textContent];
    const leak = s.row('a1').outerHTML.includes('abcDEF123') || s.row('a1').outerHTML.includes('media.tenor');
    const edge = s.rules(t); t.click(); const after = [img.getAttribute('src'), t.dataset.state, site.hidden];
    ok(before.join('|') === 'false|1|idle|Tap to load · tenor.com|false|Tap to load, GIF, tenor.com|Tap to load · giphy.com' && !leak && after.join('|') === GIF + '|loading|true'
      && /inset 0(px)? 0(px)? 0(px)? 1px var\(--outline-neutral-03\)/.test(edge) && /--chat-accent-tonal/.test(edge),
    'bub1 (F5): a GIF asks no server before the tap and says only the site; the tap gives it the address — ' + JSON.stringify({ before, leak, after }));
    s.W.close();
  }
}
