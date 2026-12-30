/* A photo in full screen: which photo each action takes. The BUILT chat.html in jsdom; the verbs that go out. Breaks: breaks.mjs.
 *   V1 album: the page, the keys and the small pictures turn; Reply, React, Share, Save, Delete name the photo on the screen · V2 Delete: the question of the chat first, "no" sends
 *   nothing; then the next photo, after the last one the photo before it, after the only one the view closes; a photo that goes while its question stands takes the question away; another photo that
 *   goes leaves this one · V3 a group: the person of THIS photo, "You" on mine; a bot room: no Delete on another person's photo without the admin right; a blind group: no address · V4 a GIF, a photo that is
 *   not loaded, a photo that is gone, an album with both · V5 the capabilities of the platform · V6 the answers · V7 Details · V8 a second tap, a reaction from outside, my reaction · V9 the bars do not
 *   close, the stage does; Escape takes the panel first; the focus goes back to the photo, also when its row was made anew; the texts of a stranger are text · V10 the log is made anew: a photo
 *   that is still there stays in the view, one that is not leaves it; another chat closes the view; a repeated place in an album: ten ids at most.
 * LIMITS: no layout, no picture decode, no gallery, no share window: Chrome (docs/review-brief-bub2.md) and the walk hold those. */
import { photoKit } from './kit.mjs';
export default async function (h) {
  const { ok } = h, K = photoKit(h), J = JSON.stringify;
  const album = (o = {}, ids = ['b00', 'b01', 'b02', 'b03']) => ids.map((id, i) => K.photo(id, { i, n: ids.length, done: 1, ...o }));
  const ALL = ['b00', 'b01', 'b02', 'b03'];
  const ACT = /savePhoto|sharePhoto|deleteMessage|:react:|openfile|acceptfile/;
  {
    const s = await K.open([...album({ cap: 'ca' }), K.text('ca', { text: 'The cabin' }), K.photo('d01', { done: 1 })]); await s.show(...ALL, 'd01');
    s.tap('b01'); await s.wait(80);
    const got = { open: await s.out(/viewImage/), at: s.t('.c-mviewer__count'), caption: s.t('.c-mviewer__caption'), acts: s.acts() };
    s.key('ArrowRight'); got.right = s.t('.c-mviewer__count') + await s.out(/viewImage/); s.act('save'); got.save = await s.out(ACT);
    s.q('.c-mviewer__strip').children[0].click(); got.small = s.t('.c-mviewer__count') + await s.out(/viewImage/);
    await s.wait(1050); s.act('share'); got.share = await s.out(ACT);
    s.key('ArrowLeft'); got.edge = s.t('.c-mviewer__count') + await s.out(/./);
    s.key('ArrowRight'); s.key('ArrowRight'); s.key('ArrowRight'); await s.out(/./); s.act('react'); [...s.v().querySelectorAll('.c-msgmenu__react')][1].click(); got.react = await s.out(ACT);
    s.key('ArrowLeft'); await s.out(/./); s.act('reply'); await s.wait(80); got.reply = s.acts() + ' ' + (s.d.querySelector('.c-composer') && s.W.Spixi.getComposerContext(s.d.querySelector('.c-composer')) || {}).replyId; await s.out(/./);
    s.tap('d01'); await s.wait(80); got.alone = await s.out(/viewImage/) + ' ' + s.t('.c-mviewer__count') + s.q('.c-mviewer__strip').hidden; await s.wait(1000); s.act('save'); got.saveAlone = await s.out(ACT);
    ok(J(got) === J({ open: 'ixian:viewImage:b01', at: ' · 2 of 4', caption: 'The cabin', acts: 'reply,react,share,save,delete', right: ' · 3 of 4ixian:viewImage:b02', save: 'ixian:savePhoto:b02', small: ' · 1 of 4ixian:viewImage:b00', share: 'ixian:sharePhotos:b00', edge: ' · 1 of 4', react: 'ixian:contextAction:react:b03:1', reply: 'closed b02', alone: 'ixian:viewImage:d01 true', saveAlone: 'ixian:savePhoto:d01' }),
      'bub2 (V1): in an album each action takes the photo on the screen — ' + J(got));
    s.W.close();
  }
  {
    const s = await K.open([...album(), K.photo('d01', { done: 1 })]); await s.show(...ALL, 'd01'); s.tap('b01'); await s.wait(80); await s.out(/./);
    const got = {};
    s.act('delete'); await s.wait(80); got.asks = (s.modal() ? s.modal().querySelector('.c-modal__title, h2').textContent : 'no question') + await s.out(ACT); s.no(); await s.wait(260); got.no = await s.out(ACT) + !!s.modal() + s.t('.c-mviewer__count');
    s.act('delete'); await s.wait(80); s.yes(); got.yes = await s.out(ACT); s.push('deleteMessage', 'b01'); await s.wait(260); got.next = s.t('.c-mviewer__count'); s.act('save'); got.now = await s.out(ACT);
    s.act('delete'); await s.wait(80); s.push('deleteMessage', 'b00'); await s.wait(260); got.other = !!s.modal() + s.t('.c-mviewer__count'); s.push('deleteMessage', 'b02'); await s.wait(260); got.goes = !!s.modal() + s.t('.c-mviewer__count') + s.q('.c-mviewer__strip').hidden + await s.out(ACT);
    s.act('delete'); await s.wait(80); s.yes(); got.last = await s.out(ACT); s.push('deleteMessage', 'b03'); await s.wait(260); got.closed = s.acts();
    s.tap('d01'); await s.wait(80); s.push('deleteMessage', 'd01'); await s.wait(260); got.alone = s.acts() + !!s.d.querySelector('.c-scrim[data-open]');
    ok(J(got) === J({ asks: 'Delete this message?', no: 'false · 2 of 4', yes: 'ixian:contextAction:deleteMessage:b01', next: ' · 2 of 3', now: 'ixian:savePhoto:b02', other: 'true · 1 of 2', goes: 'falsetrue', last: 'ixian:contextAction:deleteMessage:b03', closed: 'closed', alone: 'closedfalse' }),
      'bub2 (V2): Delete asks, takes one photo, and the view goes on or closes — ' + J(got));
    s.W.close();
  }
  {
    const got = {}, ana = { addr: 'addrAna', nick: 'Ana' }, bob = { addr: 'addrBob', nick: 'Bob' };
    const s = await K.open([K.photo('e01', { done: 1, ...ana }), K.photo('e02', { done: 1, ...bob }), K.photo('e03', { done: 1, me: 1 }), ...album(bob)], { group: true }); await s.show('e01', 'e02', 'e03', ...ALL);
    for (const id of ['e01', 'e02', 'e03', 'b02']) { s.tap(id); await s.wait(80); got[id] = s.t('.c-mviewer__name') + '|' + s.acts(); await s.shut(); }
    s.W.close();
    for (const [name, mode] of [['bot', ['3', '0', '', 'False', '', '', 'False']], ['admin', ['3', '0', '', 'True', '', '', 'False']], ['blind', ['2', '0', '', 'False', '', '', 'True']]]) {
      const b = await K.open([K.photo('e01', { done: 1, addr: 'addrAnaLongAddress0123456789', nick: name === 'blind' ? '' : 'Ana' }), K.photo('e03', { done: 1, me: 1 })], { before: (x) => x.push('setChatMode', ...mode) }); await b.show('e01', 'e03');
      b.tap('e01'); await b.wait(80); got[name] = b.t('.c-mviewer__name') + '|' + b.acts() + '|' + /addrAnaLong/.test(b.v().outerHTML); await b.shut(); b.tap('e03'); await b.wait(80); got[name] += '|' + b.acts(); b.W.close();
    }
    const all = 'reply,react,share,save,delete', none = 'reply,react,share,save';
    ok(J(got) === J({ e01: 'Ana|' + all, e02: 'Bob|' + all, e03: 'You|' + all, b02: 'Bob|' + all, bot: 'Ana|' + none + '|false|' + all, admin: 'Ana|' + all + '|false|' + all, blind: 'Hidden member|' + all + '|false|' + all }), 'bub2 (V3): the person of this photo, and Delete by the rule of the chat — ' + J(got));
  }
  {
    const s = await K.open([K.text('g01', { text: 'https://media.tenor.com/abc/x.gif' }), K.photo('d02'), K.photo('d03', { done: 1, gone: 1 }), K.photo('b00', { i: 0, done: 1 }), K.photo('b01', { i: 1 }), K.photo('b02', { i: 2, done: 1, gone: 1 }), K.photo('b03', { i: 3, done: 1 })]); await s.show('d03', ...ALL);
    const got = {};
    s.row('g01').querySelector('.c-mbubble').click(); await s.wait(80);
    if (!s.v()) { s.row('g01').querySelector('.c-mbubble').click(); await s.wait(80); }
    if (!s.v()) { for (const i of s.row('g01').querySelectorAll('img')) i.dispatchEvent(new s.W.Event('load')); s.row('g01').querySelector('.c-mbubble').click(); await s.wait(80); }
    got.gif = s.acts() + ' menu:' + (s.menu() !== null) + ' ' + await s.out(/viewImage|savePhoto/); await s.shut();
    s.tap('d02'); await s.wait(80); got.notLoaded = s.acts(); await s.out(/./); s.tap('d03'); await s.wait(80); got.gone = s.acts() + (await s.out(ACT));
    s.tap('b03'); await s.wait(80); got.album = s.t('.c-mviewer__count'); s.menu()[0].click(); got.saveAll = await s.out(ACT);
    ok(J(got) === J({ gif: 'reply,react,delete menu:false ', notLoaded: 'closed', gone: 'closed', album: ' · 2 of 2', saveAll: 'ixian:savePhotos:b00,b03' }), 'bub2 (V4): a GIF has no file; a photo that is not loaded or gone opens no view and is in none — ' + J(got));
    s.W.close();
  }
  {
    const got = {};
    for (const [name, caps] of [['android', ',savePhoto,savePhotos,sharePhotos'], ['android9', ',savePhoto,sharePhotos'], ['iphone', ',sharePhotos'], ['old', ',savePhoto'], ['none', '']]) {
      const s = await K.open(album(), { caps: 'reply,edit,voice,media' + caps }); await s.show(...ALL); s.tap('b00'); await s.wait(80); await s.out(/./);
      const m = s.menu(); got[name] = s.acts() + ' / ' + m.map((b) => b.textContent).join(); m[0].click(); got[name] += ' / ' + await s.out(ACT); s.W.close();
    }
    const four = 'b00,b01,b02,b03';
    ok(J(got) === J({ android: 'reply,react,share,save,delete / Save all photos (4),Details / ixian:savePhotos:' + four, android9: 'reply,react,share,save,delete / Share all photos (4),Details / ixian:sharePhotos:' + four, iphone: 'reply,react,share,delete / Share all photos (4),Details / ixian:sharePhotos:' + four, old: 'reply,react,save,delete / Details / ', none: 'reply,react,delete / Details / ' }),
      'bub2 (V5): only what the platform can do is offered — ' + J(got));
  }
  {
    const got = [];
    for (const a of [['photosDone', 'save', '1', '0'], ['photosDone', 'save', '4', '0'], ['photosDone', 'save', '3', '1'], ['photosDone', 'save', '0', '4'], ['photosDone', 'share', '0', '1'], ['savePhotoFailed'], ['photosDone', 'share', '2', '0'], ['photosDone', 'share', '2', '1']]) { const s = await K.open(album()); s.push(...a); await s.wait(80); got.push(s.toast()); s.W.close(); }
    ok(J(got) === J(['Photo saved', 'Photos saved (4)', 'Saved: 3. Not saved: 1.', 'Saved: 0. Not saved: 4.', 'Sharing did not work.', 'The photo could not be saved.', '', '']), 'bub2 (V6): one answer, with the number that did not work — ' + J(got));
  }
  {
    const s = await K.open([K.photo('d01', { done: 1, name: 'IMG_d01.<b>x</b>.jpg' }), K.photo('d02', { done: 1, size: '0' })]); await s.show('d01', 'd02'); const got = {};
    for (const id of ['d01', 'd02']) { s.tap(id); await s.wait(80); const m = s.menu(); m[m.length - 1].click(); await s.wait(80); const f = s.d.querySelector('.c-photo-facts'); got[id] = m.length + ' ' + [...f.querySelectorAll('dt')].map((x) => x.textContent) + ' | ' + f.querySelector('dd').textContent + ' ' + f.querySelectorAll('b').length + ' ' + s.v().contains(f); if (id === 'd01') got.size = f.querySelectorAll('dd')[1].textContent; await s.shut(); got[id] += ' ' + !!s.d.querySelector('.c-photo-facts'); }
    ok(J(got) === J({ d01: '1 File name,Size,Date | IMG_d01.<b>x</b>.jpg 0 true false', size: '2.3 MB', d02: '1 File name,Date | IMG_d02.jpg 0 true false' }), 'bub2 (V7): Details: name, size (when it is known), date — ' + J(got));
    s.W.close();
  }
  {
    const s = await K.open(album()); await s.show(...ALL); s.tap('b00'); await s.wait(80); await s.out(/./); const got = {}, sign = () => s.q('[data-act="react"] .c-mviewer__sign').textContent;
    s.act('save'); s.act('save'); s.menu()[0].click(); got.once = await s.out(ACT); await s.wait(1050); s.act('save'); got.later = await s.out(ACT);
    got.sign = sign(); const react = async () => { s.act('react'); await s.wait(80); return [...s.v().querySelectorAll('.c-mviewer__pop[data-open] .c-msgmenu__react')]; };
    const row = await react(); got.row = row.length; row[0].click(); got.mine = sign() + s.q('[data-act="react"]').getAttribute('aria-label') + (s.v().querySelector('.c-mviewer__pop[data-open]') === null); await s.out(/./);
    const again = await react(); again[0].click(); got.again = again.length + (await s.out(ACT)) + again[0].getAttribute('aria-pressed'); s.key('Escape'); await s.wait(80);
    s.key('ArrowRight'); got.other = sign(); s.push('addReactions', 'b01', 'like:🔥:1;', 'like:🔥;', ''); await s.wait(80); got.pushed = sign();
    ok(J(got) === J({ once: 'ixian:savePhoto:b00,ixian:savePhotos:b00,b01,b02,b03', later: 'ixian:savePhoto:b00', sign: '', row: 6, mine: '👍React, 👍true', again: '1true', other: '', pushed: '🔥' }), 'bub2 (V8): the same request two times in a second is one, another one goes out; one reaction per person, the sign of this photo — ' + J(got));
    s.W.close();
  }
  {
    const s = await K.open(album({ nick: '<img src=x>' }), { group: true }); await s.show(...ALL); s.tile('b00').focus(); s.tap('b00'); await s.wait(400); const got = {}, down = (el) => { const E = s.W.PointerEvent || s.W.MouseEvent; for (const t of ['pointerdown', 'pointerup']) { const e = new E(t, { bubbles: true, cancelable: true, button: 0, clientX: 5, clientY: 5 }); if (e.pointerId === undefined) Object.defineProperties(e, { pointerId: { value: 1 }, isPrimary: { value: true } }); el.dispatchEvent(e); } el.click(); };
    got.dark = s.v().dataset.theme + s.v().getAttribute('role') + s.v().getAttribute('aria-modal'); got.label = s.v().getAttribute('aria-label').replace(/Today, .*M/, 'T'); got.text = s.q('.c-mviewer__name').querySelectorAll('img').length + s.t('.c-mviewer__name');
    got.names = [...s.v().querySelectorAll('button')].filter((b) => !b.hidden && !(b.getAttribute('aria-label') || b.textContent.trim())).length;
    for (const c of ['.c-mviewer__bar', '.c-mviewer__foot', '.c-mviewer__acts', '.c-mviewer__who']) down(s.q(c)); await s.wait(80); got.bars = s.acts() !== 'closed';
    s.menu(); await s.wait(80); s.key('Escape'); await s.wait(300); got.esc1 = !!s.q('.c-mviewer__pop[data-open]') + ',' + (s.acts() !== 'closed'); s.key('Escape'); await s.wait(300); got.esc2 = s.acts() + ' ' + (s.d.activeElement.getAttribute('aria-label') || '').includes('b00');
    s.tap('b00'); await s.wait(700); down(s.q('.c-mviewer__stage')); await s.wait(300); got.stage = s.acts();
    s.tap('b01'); await s.wait(80); s.push('addReactions', 'b01', 'like:👍:1;', '', ''); await s.wait(80); s.key('Escape'); await s.wait(700); got.back = (s.d.activeElement.getAttribute('aria-label') || '').includes('b01');
    ok(J(got) === J({ dark: 'darkdialogtrue', label: 'Image, <img src=x>, T, 1 of 4', text: '0<img src=x>', names: 0, bars: true, esc1: 'false,true', esc2: 'closed true', stage: 'closed', back: true }), 'bub2 (V9): the bars never close it, the stage does; Escape takes the panel first — ' + J(got));
    s.W.close();
  }
  {
    const got = {}, s = await K.open(album()); await s.show(...ALL); s.tap('b01'); await s.wait(80); const flush = (...rows) => { s.push('clearMessages', 'false'); for (const r of rows) s.push(...r); s.push('messagesDone'); };
    flush(...album().filter((a) => a[1] !== 'b00')); await s.wait(300); got.same = s.t('.c-mviewer__name') + s.t('.c-mviewer__count'); s.act('delete'); await s.wait(80); flush(...album().slice(2)); await s.wait(300); got.next = !!s.modal() + s.t('.c-mviewer__count'); await s.out(/./);
    flush(); await s.wait(300); got.empty = s.acts() + (await s.out(ACT)); flush(...album()); await s.show(...ALL); s.tap('b00'); await s.wait(80); got.again = s.t('.c-mviewer__count'); s.push('onChatScreenReady', 'addrOther'); await s.wait(300); got.other = s.acts(); got.errs = K.noErr(s.errs); s.W.close();
    const m = await K.open(Array.from({ length: 12 }, (_, i) => K.photo('c' + String(i).padStart(2, '0'), { i: i % 10, n: 10, done: 1 }))); await m.show(...Array.from({ length: 12 }, (_, i) => 'c' + String(i).padStart(2, '0'))); m.tap('c00'); await m.wait(80); const line = m.menu()[0]; got.many = line.textContent; line.click(); got.ids = (await m.out(/savePhotos/)).split(',').length; m.W.close();
    ok(J(got) === J({ same: 'addrPeer · 1 of 3', next: 'false · 1 of 2', empty: 'closed', again: ' · 1 of 4', other: 'closed', errs: true, many: 'Save all photos (10)', ids: 10 }), 'bub2 (V10): the view follows the log and never stands over another chat — ' + J(got));
  }
}
