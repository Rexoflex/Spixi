/* ==== S20 Q — J4 (#1440, the v3 doc's I4 — Damir confirms at the build render): the app cards, the header row gone ====
 * Through the REAL component in the built chat.html (jsdom):
 *   · no "App invite" / "App session" header on ANY state (no .c-tcard__head / title, the words absent);
 *   · ★ bub1 (re-based): a waiting invite is a cover with the app's sign over it, then the name and the line that says who, with the time at its end, then
 *     the two buttons; every other state is one row (the sign with the small circle · the words · one round button when there is one action);
 *   · every state keeps its buttons and handlers: invite Decline + Join · invited Cancel + Launch app · missing Decline +
 *     Get app · in-session End session + Resume · joined Open again (the round button); declined / canceled / ended (and a joined card with
 *     no handler) have none.
 * Deliberate breaks: the header put back → noHeader · the sub BEFORE the name → layout · Join wired to onDecline → handlers. */
import { b1Kit } from '../pins-s9/b1-kit.mjs';
export default async function (h) {
  const { ok, sleep } = h;
  const K = b1Kit(h);
  const r = {};
  const got = {};
  try {
    const s = await K.open({ rows: false });
    try {
      const { W, d } = s;
      const S = W.Spixi;
      await sleep(100);
      const host = d.createElement('div'); d.body.append(host);
      const calls = [];
      const hd = (n) => () => calls.push(n);
      const all = { onJoin: hd('join'), onDecline: hd('decline'), onCancel: hd('cancel'), onLaunch: hd('launch'), onGet: hd('get'), onResume: hd('resume'), onEnd: hd('end'), onOpenAgain: hd('again') };
      const STATES = ['invite', 'invited', 'missing', 'in-session', 'joined', 'declined', 'canceled', 'ended'];
      const rows = {};
      for (const st of STATES) { rows[st] = S.createAppBubble({ name: 'Blitz Chess', state: st, timestamp: Date.now(), strings: {}, ...all }); host.append(rows[st]); }
      const joinedBare = S.createAppBubble({ name: 'Blitz Chess', state: 'joined', direction: 'sent', timestamp: Date.now(), strings: {} });
      host.append(joinedBare);
      r.noHeader = Object.values(rows).concat(joinedBare).every((row) => !row.querySelector('.c-tcard__head, .c-tcard__title') && !/App invite|App session/.test(row.textContent));
      /* buttons + handlers per state: click each, record what fired */
      const EXPECT = { invite: 'Decline>decline,Join>join', invited: 'Cancel>cancel,Launch app>launch', missing: 'Decline>decline,Get app>get', 'in-session': 'End session>end,Resume>resume', joined: 'Open again>again' };
      const seen = {};
      for (const st of STATES) {
        seen[st] = [...rows[st].querySelectorAll('button')].map((b) => { calls.length = 0; b.click(); return (b.textContent.trim() || b.getAttribute('aria-label')) + '>' + calls.join('+'); }).join(',');
      }
      got.seen = seen;
      r.handlers = Object.entries(EXPECT).every(([st, v]) => seen[st] === v) && ['declined', 'canceled', 'ended'].every((st) => seen[st] === '' && !!rows[st].querySelector('.c-tcard > .c-tcard__row'))
        && !joinedBare.querySelector('button') && /You joined this app/.test(joinedBare.textContent);
      /* the layout of the full card */
      const card = rows.invite.querySelector('.c-tcard');
      const first = (n) => [...n.children].map((c) => c.className.split(' ')[0]);
      const kids = first(card);
      const cs = (el) => W.getComputedStyle(el);
      const rootVar = (v, k = 0) => { const m = /^var\((--[\w-]+)\)$/.exec(String(v || '').trim()); if (!m || k > 8) return String(v || '').trim(); return rootVar(W.getComputedStyle(d.documentElement).getPropertyValue(m[1]).trim(), k + 1); };   // jsdom keeps var() — resolve through the root (#46 r1 MINOR-6 tokens)
      got.kids = kids; got.col = first(card.querySelector('.c-tcard__col')); got.line = first(card.querySelector('.c-tcard__sub')); got.row = first(rows.invited.querySelector('.c-tcard'));
      got.sizes = [cs(card.querySelector('.c-tcard__app-icon')).width, cs(card.querySelector('.c-tcard__sub')).fontSize, cs(card.querySelector('.c-tcard__app-name')).fontSize, cs(card.querySelector('.c-tcard__app-name')).fontWeight].map((v) => rootVar(v));
      got.invitedSub = (rows.invited.querySelector('.c-tcard__subtext') || {}).textContent;
      r.layout = kids.join() === 'c-tcard__cover,c-tcard__col,c-tcard__actions' && got.col.join() === 'c-tcard__app-name,c-tcard__sub' && got.line.join() === 'c-tcard__subtext,c-tcard__time'
        && got.row.join() === 'c-tcard__row,c-tcard__actions' && got.sizes.join() === 'var(--tcard-sign, 46px),14px,18px,500' && got.invitedSub === 'Invite sent';
      r.noErr = K.noErr(s.errs);
    } finally { s.W.close(); }
  } catch (e) { r.err = e.message; }
  ok(Object.values(r).every((v) => v === true),
    '★★ S20 Q J4 (#1440) the app cards: no "App invite" / "App session" header on any state; a waiting invite = the cover, the name, the line with the time, the buttons (bub1); every state keeps its buttons and handlers (invite · invited · missing · in-session · joined) and a settled one is one row — '
    + JSON.stringify({ r, got }));
}
