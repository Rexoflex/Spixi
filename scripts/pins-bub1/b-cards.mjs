/* bub1, the cards with a face or an app's sign: the BUILT chat.html in jsdom, C#'s pushes. Breaks: breaks.mjs.
 *   P1 the payment card, every state that C# sends × request or payment × direction: the circle (glyph, tone), the label with the state where the label does not say it, a tick with a name when it is
 *      done, the time in the last line and at the end; the face is the other person's; a payment that nobody can be named for has the plain disc · P2 in a group the face is the
 *      person of this payment, also after a later picture; Pay sends nothing twice (q-pay holds the guards) · C1 the call card: glyph, tone, the words of a missed call, ONE
 *      call for two taps, no button on a call that I declined and on no card while a call runs · A1 the invite: open = the cover and two buttons; after the answer small, with the circle; one action = one round button with
 *      its name, two = two buttons; every action sends what it sent · A2 the colours of the cover: the name's rule without a picture; the picture's own from the
 *      picture that the sign has loaded, no second one; a picture that cannot be read keeps the name's colour.
 * LIMITS: jsdom has no canvas: A2 gives it one that answers fixed points. The look is measured in Chrome. */
import { bubKit } from './kit.mjs';
export default async function (h) {
  const { ok, sleep } = h, K = bubKit(h), PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', PNG2 = PNG.replace('ErkJggg==', 'ErkJgAAA');
  const lead = (s, id) => { const m = s.row(id).querySelector('.c-tcard .c-marked'), d = m.querySelector('.c-marked__dot'); return s.glyph(d) + ':' + (d.dataset.tone || '-'); };
  const face = (s, id) => { const m = s.row(id).querySelector('.c-tcard .c-marked'), i = m.querySelector('.c-avatar img'); return i ? i.getAttribute('src') : (m.querySelector('.c-avatar__initials') || { textContent: m.querySelector('.c-tcard__medallion') ? 'disc' : m.querySelector('.c-avatar') ? 'glyph' : '?' }).textContent; };
  {
    const s = await K.open([K.pay('r1', { kind: 'request', st: 'pending' }), K.pay('r2', { me: 1, kind: 'request', st: 'pending' }), K.pay('r3', { kind: 'request', st: 'declined', tx: 'x3' }), K.pay('r4', { me: 1, kind: 'request', st: 'declined', tx: 'x4' }), K.pay('r5', { me: 1, kind: 'request', tx: 'x5' }), K.pay('r6', { kind: 'request', tx: 'x6' }),
      K.pay('p1', { tx: 'y1', fiat: '30.87' }), K.pay('p2', { me: 1, tx: 'y2' }), K.pay('p3', { me: 1, st: 'declined', tx: 'y3' }), K.pay('p4', { st: 'pending', tx: 'y4' }), K.pay('p5', { me: 1, st: 'pending', tx: 'y5' })], { before: (x) => { x.push('setNickname', 'Ana'); x.push('setAvatar', PNG); } });
    const look = (id) => { const c = s.row(id).querySelector('.c-tcard'), sub = c.querySelector('.c-tcard__sub'), t = c.querySelector('.c-tcard__tick'); return [lead(s, id), c.querySelector('.c-tcard__label').textContent, t ? t.getAttribute('role') + '=' + t.getAttribute('aria-label') : '', [...sub.children].map((x) => x.className.split(' ')[0].slice(9)).join('+'), [...c.querySelectorAll('.c-button')].map((b) => b.textContent.trim()).join('/')].join(' | '); };
    const want = { r1: 'wallet:- | Requested |  | time | Decline/Pay 25 IXI', r2: 'clock-hour-10:wait | You requested · Pending |  | time | Cancel request', r3: 'x:- | You declined |  | time | ', r4: 'x:- | Request declined |  | time | ', r5: 'arrow-down-left:in | Paid you | img=Completed | time+tick | ',
      r6: 'arrow-up-right:- | You paid | img=Completed | time+tick | ', p1: 'arrow-down-left:in | Sent you | img=Completed | subtext+time+tick | ', p2: 'arrow-up-right:- | You sent | img=Completed | time+tick | ', p3: 'x:bad | You sent · Declined |  | time | ', p4: 'clock-hour-10:wait | Sent you · Pending |  | time | ', p5: 'clock-hour-10:wait | You sent · Pending |  | time | ' };
    const bad = Object.keys(want).filter((id) => look(id) !== want[id]).map((id) => id + ': ' + look(id)), faces = new Set(Object.keys(want).map((id) => face(s, id)));
    const names = [s.row('p1').querySelector('.c-tcard__hit').getAttribute('aria-label'), s.row('p3').querySelector('.c-tcard').getAttribute('aria-label') || s.row('p3').querySelector('.c-tcard__hit').getAttribute('aria-label'), s.row('r3').querySelector('.c-tcard').getAttribute('aria-label')].join(' / ');
    const over = /pointer-events: none/.test(s.rules(s.row('p1').querySelector('.c-tcard__row'))) && !/pointer-events: none/.test(s.rules(s.row('r1').querySelector('.c-tcard__actions')));   // the face and the words lie over the Details layer: a tap goes through them
    s.push('setAvatar', PNG2); await sleep(120); const later = face(s, 'p2');
    s.push('setAvatar', ''); await sleep(120); s.push('setNickname', 'Zoe'); await sleep(120); const renamed = face(s, 'p2');
    ok(!bad.length && faces.size === 1 && faces.has(PNG) && later === PNG2 && renamed === 'Z' && over && /^Sent you, \+25 IXI, \$30\.87, Completed, Details \/ You sent, 25 IXI, Declined(, Details)? \/ You declined, 25 IXI$/.test(names),
      'bub1 (P1): the payment card shows who, which way and what state, in every state that C# sends — ' + JSON.stringify({ over, renamed, bad, faces: [...faces].map((x) => x.slice(-12)), later: later === PNG2, names }));
    s.W.close();
  }
  {
    const s = await K.open([K.pay('g1', { addr: 'addrAna', nick: 'Ana', tx: 'z1' }), K.pay('g2', { addr: 'addrCene', nick: 'Cene', tx: 'z2' }), K.pay('g3', { me: 1, tx: 'z3' })], { group: true, before: (x) => x.push('setAvatarFor', 'addrAna', PNG) });
    const was = ['g1', 'g2', 'g3'].map((id) => face(s, id)); s.push('setAvatarFor', 'addrCene', PNG2); await sleep(120);
    const now = ['g1', 'g2', 'g3'].map((id) => face(s, id)), one = s.row('g1').querySelectorAll('.c-avatar').length;
    ok(was.join() === [PNG, 'C', 'disc'].join() && now.join() === [PNG, PNG2, 'disc'].join() && one === 1, 'bub1 (P2): in a group the face is the person of this payment; my own payment into a group names nobody — ' + JSON.stringify([was, now].map((l) => l.map((x) => x.slice(-8))).concat(one)));
    s.W.close();
  }
  {
    const items = [K.call('c1', { text: 'Incoming call', secs: 252 }), K.call('c2', { me: 1, text: 'Outgoing call', secs: 60 }), K.call('c3', { text: 'Missed call', dec: 1, missed: 1 }), K.call('c4', { me: 1, text: 'No answer', dec: 1 }), K.call('c5', { text: 'Declined', dec: 1, mine: 1 }), K.call('c6', { me: 1, text: 'Call declined', dec: 1, theirs: 1 })];
    const s = await K.open(items, { before: (x) => { x.push('setNickname', 'Ana'); x.push('showCallButton', ''); } });
    const look = (id) => { const c = s.row(id).querySelector('.c-tcard'), b = c.querySelector('button.c-round'); return [lead(s, id), face(s, id), c.querySelector('.c-tcard__title').textContent, b ? s.glyph(b) + '=' + b.getAttribute('aria-label') : '-'].join(' | '); };
    const got = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map(look), cb = 'phone=Call back', red = s.rules(s.row('c3').querySelector('.c-tcard__title')), b = s.row('c3').querySelector('button.c-round');
    b.click(); b.click(); await sleep(300); const tap = s.verbs(/callback|ixian:call/).join('+');
    s.push(...K.call('c7', { text: 'Incoming call', live: 1 })); await sleep(150); const live = s.d.querySelectorAll('#messages button.c-round').length;
    ok(got.join('\n') === ['phone-incoming:in | A | Incoming call | ' + cb, 'phone-outgoing:- | A | Outgoing call | ' + cb, 'phone-x:bad | A | Missed call | ' + cb, 'phone-x:- | A | No answer | ' + cb, 'phone-off:- | A | You declined | -', 'phone-off:- | A | Call declined | ' + cb].join('\n')
      && /color: var\(--text-error\)/.test(red) && tap === 'ixian:callback' && live === 0, 'bub1 (C1): the call card: the sign in the circle, the words, one round button that calls one time — ' + JSON.stringify({ got, tap, live }));
    s.W.close();
  }
  {
    const s = await K.open([K.app('a1'), K.app('a2', { st: 'Missing', url: 'https://x.example/app' }), K.app('a3', { me: 1 }), K.app('a4', { st: 'Joined' }), K.app('a5', { st: 'Minimized' }), K.app('a6', { st: 'Declined' }), K.app('a7', { me: 1, st: 'Declined' }), K.app('a8', { st: 'Missing' }), K.app('a9'), K.app('b1'), K.app('b2', { me: 1 }), K.app('b3', { me: 1 })]);
    const look = (id) => { const c = s.row(id).querySelector('.c-tcard'), b = c.querySelector('button.c-round'); return [c.querySelector('.c-tcard__cover') ? 'cover' : lead(s, id), b ? 'round ' + s.glyph(b) + '=' + b.getAttribute('aria-label') + '=' + b.title : [...c.querySelectorAll('.c-button')].map((x) => x.textContent.trim()).join('/'), c.getAttribute('aria-label')].join(' | '); };
    const got = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'].map(look), want = ['cover | Decline/Join | Chess, Invited you to join', 'cover | Decline/Get app | Chess, Invited you to join', 'clock-hour-10:wait | Cancel/Launch app | Chess, Invite sent', 'check:in | round rocket=Open again=Open again | Chess, You joined this app',
      'player-play:in | round player-play=Resume=Resume | Chess, In session', 'x:- |  | Chess, You declined this invite', 'x:- |  | Chess, Your invite was declined', 'cover | Decline | Chess, Invited you to join'];
    const tap = async (id, sel) => { const from = s.sent.length, b = [...s.row(id).querySelectorAll(sel)].pop() || { click() {} }; b.click(); b.click(); await sleep(400); return s.sent.slice(from).filter((x) => /App:|appDecline|cancelInvite/.test(x)).join('+'); };
    const taps = [await tap('a4', 'button.c-round'), await tap('a5', 'button.c-round'), await tap('a2', '.c-button'), await tap('a9', '.c-button'), await tap('b1', '.c-button:first-child'), await tap('b2', '.c-button'), await tap('b3', '.c-button:first-child')].join(' '), asks = !!s.d.querySelector('.c-modal');   // Cancel asks first, as before
    const nm = s.rules(s.row('a1').querySelector('.c-tcard__app-name')), hue = [s.row('a1').querySelector('.c-tcard__cover').dataset.hue, s.row('a1').querySelector('.c-tcard__app-icon').dataset.hue];
    ok(got.join('\n') === want.join('\n') && taps === 'ixian:joinApp:app1 ixian:joinApp:app1 ixian:installApp:https%3A%2F%2Fx.example%2Fapp ixian:joinApp:app1 ixian:appDecline:b1 ixian:joinApp:app1 ' && asks && /-webkit-line-clamp: 2/.test(nm) && /overflow: hidden/.test(nm) && hue[0] === hue[1],
      'bub1 (A1): an open invite has the cover, the others are small; one action is one round button, two are two — ' + JSON.stringify({ bad: got.filter((x, i) => x !== want[i]), taps, hue }));
    s.W.close();
  }
  {
    const s = await K.open([]), W = s.W, made = []; const mk = W.Image; W.Image = function () { made.push(1); return new mk(); };
    const run = (point) => {
      W.HTMLCanvasElement.prototype.getContext = () => ({ drawImage(i) { run.of = i; }, getImageData() { if (!point) throw new W.Error('tainted'); return { data: Array.from({ length: 256 }, (_, k) => point[k % 4]) }; } });
      const r = W.Spixi.createAppBubble({ name: 'Chess', iconUrl: PNG, state: 'invite', strings: {}, onJoin() {} }); s.d.body.append(r); const img = r.querySelector('.c-tcard__app-icon img'); img.dispatchEvent(new W.Event('load'));
      return [r.querySelector('.c-tcard__cover').style.getPropertyValue('--av-c1'), run.of === img, r.querySelectorAll('img').length].join('|');
    };
    const got = [run([200, 40, 40, 255]), run([120, 120, 120, 255]), run(null)], small = W.Spixi.createAppBubble({ name: 'Chess', iconUrl: PNG, state: 'joined', strings: {}, onJoin() {} }).querySelectorAll('.c-tcard__cover').length;
    ok(got.join(' ') === 'rgb(200,40,40)|true|1 |true|1 |true|1' && !made.length && !small, 'bub1 (A2): the cover takes the colours of the app\'s own picture without a second one, else the colour of the name — ' + JSON.stringify(got));
    s.W.close();
  }
}
