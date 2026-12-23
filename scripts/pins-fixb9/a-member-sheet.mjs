/* fixb9 item 1 — the member sheet of a message row takes the relation from the member list when the row has none (ruling 2609).
 * Behaviour on the BUILT chat.html in jsdom: C#'s pushes make a room (addThem carries a relation, addFile does not; addContact is the
 * member list), the avatar of a row is clicked, the sheet on glass and the `ixian:` commands are read.
 * The word of the list is checked against the vocabulary two times (addContact, the sheet): taking ONE check away changes nothing (S2).
 * Breaks: breaks.mjs (a1 to a5). LIMITS: jsdom draws nothing; the pushes are made here, not by C# (that C# sends the relation as the
 * fifth argument of addContact is read in (S6) as source text). A BOT room never asks for the list (#619), so there a photo row of a
 * contact still offers the request: (S5) states it as it is. */
import { photo1bKit } from '../pins-photo1b/a-kit.mjs';
export default async function (h) {
  const { ok, root, readFileSync, join, stripCode } = h;
  const K = photo1bKit(h);
  const T = K.NOW - 9000;
  const ME = [
    ['Cora', 'contact'], ['Pia', 'pending'], ['Ina', 'pending-in'], ['Sam', 'self'], ['Nora', 'none'], ['Vera', ''], ['Xeno', 'friend<b>'],
  ];
  /* one photo row per member (no relation on the row), then two text rows whose own relation differs from the list */
  const items = ME.map(([n], i) => K.photo('p' + n, false, T + i * 400, 'IMG_' + i + '.jpg', '', { addr: 'addr' + n, nick: n }));
  items.push(K.photo('pGone', false, T + 3000, 'IMG_9.jpg', '', { addr: 'addrGone', nick: 'Gone' }));   // a sender who is not in the list
  const text = (id, n, rel, ts) => { const t = K.txt(id, false, ts, 'hello', { addr: 'addr' + n, nick: n }); t.a[11] = rel; return t; };
  items.push(text('tCora', 'Cora', 'none', T + 3400), text('tNora', 'Nora', 'contact', T + 3800));
  const room = async (type, { blind = 'False', admin = 'False', masked = false } = {}) => {
    const s = await K.boot({ wait: 900 });
    s.push('onChatScreenReady', 'addrRoom');
    s.push('setChatMode', type, '0', '', admin, 'True', '', blind);
    s.push('setCaps', 'reply,edit,voice,media');
    s.push('clearMessages', 'false');
    s.push('addMessages', JSON.stringify({ strs: [], items }), 'append');
    s.push('messagesDone');
    s.push('onChatScreenLoaded');
    if (type !== '3') for (const [n, rel] of ME) s.push('addContact', masked ? '[Unknown]' : 'addr' + n, n, 'img/spixiavatar.png', '1', masked ? '' : rel);
    await K.sleep(150);
    return s;
  };
  const sheet = (s, id) => {
    for (const x of s.d.querySelectorAll('.c-member')) x.remove();
    const b = s.W.__p1bRows.get(id).querySelector('.c-bubble-row__avatar-btn');
    if (!b) return { none: true };
    b.click();
    const m = [...s.d.querySelectorAll('.c-member')].pop();
    if (!m) return { none: true };
    const req = [...m.querySelectorAll('button.c-member__request')].pop() || null;
    return { ask: !!req, req, badge: (m.querySelector('.c-member__relation') || { textContent: '' }).textContent.trim(), view: !!m.querySelector('.c-member__view'), words: m.textContent };
  };
  const brief = (x) => (x.none ? 'no sheet' : (x.ask ? 'ASK' : 'no ask') + (x.badge ? ' "' + x.badge + '"' : '') + (x.view ? ' view' : ''));
  const reqs = (s) => s.sent.filter((c) => /^ixian:sendContactRequest:/.test(c));

  const g = await room('1', { admin: 'True' });
  try {
    const r = Object.fromEntries(ME.map(([n]) => [n, sheet(g, 'p' + n)]));
    r.Gone = sheet(g, 'pGone');
    const say = JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, brief(v)])));
    ok(!r.Cora.ask && r.Cora.badge === 'In your contacts' && r.Cora.view && !r.Pia.ask && r.Pia.badge === 'Request sent' && !r.Ina.ask && r.Ina.badge === 'Request received' && !r.Sam.none && !r.Sam.ask && !r.Sam.badge,
      'fixb9 (S1): the avatar of a PHOTO row (no relation on the row) — a member whom the list calls contact, pending, pending-in or self gets no request button; a contact gets the badge and View profile — ' + say);
    ok(r.Nora.ask && r.Vera.ask && r.Xeno.ask && r.Gone.ask,
      'fixb9 (S2): the request button stays for a member who is not a contact: list relation none, empty, a word outside the vocabulary (validated, not trusted), and a sender who is not in the list — ' + say);
    const tc = sheet(g, 'tCora'), tn = sheet(g, 'tNora');
    ok(tc.ask && !tn.ask && tn.badge === 'In your contacts',
      'fixb9 (S3): a relation on the ROW wins over the list, in both directions — ' + JSON.stringify([brief(tc), brief(tn)]));
    const n0 = reqs(g).length, kick0 = /Remove from group|Ban from group/.test(r.Nora.words);
    sheet(g, 'pNora').req.click();
    await K.sleep(700);
    const again = sheet(g, 'pNora');
    ok(n0 === 0 && reqs(g).join() === 'ixian:sendContactRequest:addrNora' && !again.ask && again.badge === 'Request sent' && !kick0,
      'fixb9 (S4): opening the sheets sent no request; one tap sends the one direct verb for that address, and the next open says "Request sent" (the latch); a private group offers no kick or ban — ' + JSON.stringify([reqs(g), brief(again), kick0]));
  } finally { g.close(); }

  const b = await room('2', { blind: 'True', masked: true });
  const f = await room('1', { blind: 'True' });   // a masked group: even if a list relation came with an address, the sheet stays blind
  const bot = await room('3', { admin: 'True' });
  try {
    const all = [b, f].flatMap((s) => ['pCora', 'pNora', 'pGone', 'tCora'].map((id) => sheet(s, id)));
    const bs = sheet(bot, 'pCora');
    ok(all.every((x) => !x.ask && !x.badge && !x.view) && reqs(b).length + reqs(f).length === 0 && bs.ask && /Remove from group/.test(bs.words) && /Ban from group/.test(bs.words)
      && !bot.sent.some((c) => /^ixian:loadContacts/.test(c)),
      'fixb9 (S5): a blind room gives no request button and no relation from any row (its rows open no sheet at all; the guard inside the sheet is the belt behind that); a bot room keeps its request (#623), kick and ban, and does not ask for the member list (#619) — ' + JSON.stringify([all.map(brief), brief(bs)]));
  } finally { b.close(); f.close(); bot.close(); }

  const cs = stripCode(readFileSync(join(root, 'Spixi/Pages/Chat/SingleChatPage.xaml.cs'), 'utf8'));
  ok(/string relation = relBlind \? "" : contactRelationFor\(contactAddress\);\s*Utils\.sendUiCommand\(this, "addContact",\s*address, nick, avatar, role\.ToString\(\), relation\);/.test(cs),
    'fixb9 (S6): C# sends the relation of each member as the fifth argument of addContact (empty in a masked group) — the source of the fallback (source text)');
}
