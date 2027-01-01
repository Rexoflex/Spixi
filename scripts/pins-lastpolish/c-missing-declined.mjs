/* "Missing a payment?" and the page "Declined requests" on the built pages (jsdom), and the languages of their words. LIMITS: as in a-address.mjs. */
import { aKit } from '../pins-s11/a-kit.mjs';
import { ME, PEER } from './a-address.mjs';
export default async function (h) {
  const { ok, sleep, root, join, readFileSync, readdirSync } = h, K = aKit(h), J = JSON.stringify;
  const row = (id, text, r) => ok(Object.values(r).every((v) => v === true), 'lastpolish (' + id + '): ' + text + ' — ' + J(r));
  const s = await K.boot('index.html', { wait: 900 });
  try {
    const { d, W } = s, S = W.Spixi, sent = [], day = 1780315200;   // 1 June 2026, 12:00 UTC: the same day in each zone where this runs
    const open = (scan, lang) => { const x = S.openMissingTxSheet({ host: d.body, scan, onExplorer: (t) => sent.push(t), ...(lang ? { strings: W.SpixiStrings.get(lang) } : {}) }), c = x.querySelector('.c-misstx__card'), t = (n) => (x.querySelector(n) || {}).textContent;
      return { x, state: c ? c.dataset.state : 'no card', line: !!x.querySelector('.c-misstx__line'), ring: !!x.querySelector('.c-scanring'), marks: [...x.querySelectorAll('.c-misstx__marks > *')].map((n) => n.textContent).join('|'), head: t('.c-misstx__head'), sub: t('.c-misstx__sub'), body: t('.c-misstx__body'), title: t('h2'), btn: t('.c-soft-sheet__actions .c-button') }; };
    const a = open({ state: 'done', percent: 100, since: day }), zero = open({ state: 'done', since: 0 }), none = open({ state: 'done' });
    row('C1', 'after the check: the time line with the day of the first block, and "Checked from … until now"', { title: a.title === 'Missing a payment?' && a.x.getAttribute('aria-label') === a.title, line: a.line && !a.ring, marks: a.marks === 'Older|June 1, 2026|Now', head: a.head === 'Checked from June 1, 2026 until now', sub: a.sub === 'A new payment can take a few minutes to show.',
      body: a.body === 'Older payments are not in the list, but they count in your balance. ixiscope shows all of them.', btn: a.btn === 'See all on ixiscope', close: (() => { const x = open(null).x; x.querySelector('.c-soft-sheet__close').click(); return !x.hasAttribute('data-open'); })(), noPromise: !/up to date|all payments|every payment/i.test(a.x.textContent) });
    row('C2', 'without the day of the first block no day stands there', { zero: zero.head === 'Checked until now' && zero.marks === 'Older||Now', none: none.head === 'Checked until now' && !/\d/.test(none.x.textContent) });
    const st = open({ state: 'unknown' }), ch = open({ state: 'scanning', percent: 41.6 }), hi = open({ state: 'scanning', percent: 150 }), lo = open({ state: 'scanning', percent: -5 }), no = open(null);
    row('C3', 'starting and checking keep their words, in the same card; before the first report there is no card', { start: st.ring && !st.line && st.head === 'Starting the check' && st.sub === 'This usually takes a few moments.', check: ch.ring && ch.head === 'Checking the blockchain' && ch.sub === '42% of new blocks checked', ends: hi.sub.startsWith('100%') && lo.sub.startsWith('0%'), no: no.state === 'no card' && no.body === a.body });
    const b = a.x.querySelector('.c-soft-sheet__actions .c-button'); b.click(); b.click();
    const loc = open({ state: 'done', since: day }, 'de-de'); W.SpixiStrings.get('en-us');
    row('C4', 'the button opens the address on ixiscope, one time; the day is written in the language of the app', { once: J(sent) === '[null]', de: loc.head === 'Geprüft vom 1. Juni 2026 bis jetzt' });
  } catch (e) { ok(false, 'lastpolish (C) threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } finally { s.close(); }
  const p = await K.boot('settings.html', { wait: 900 });
  try {
    const { d, W } = p, view = () => [...d.querySelectorAll('.c-settings')].pop();
    p.push('setCaps', 'ignoredRequests'); p.push('setAddress', ME); p.push('setIgnoredRequests', ''); await sleep(200);
    const way = [...d.querySelectorAll('button.c-settings__row')].find((n) => /Declined requests/.test(n.textContent)); if (way) way.click(); await sleep(400);
    const e = view().querySelector('.c-empty-state');
    row('C5', 'nobody declined: the shared empty state with its own picture, a title and one line', { way: !!way, art: !!e && !!e.querySelector('svg[data-illo="declinedEmpty"]'), title: !!e && e.querySelector('h2').textContent === 'No declined requests', line: !!e && /^When you decline a contact request, it appears here\./.test(e.querySelector('p').textContent), noRow: !view().querySelector('.c-settings__ignored-row') });
    const evil = '1<img src=x onerror=alert(1)>AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
    p.push('setIgnoredRequests', [PEER, evil].join()); await sleep(300);
    const rows = [...view().querySelectorAll('.c-settings__ignored-row')], btn = rows[0].querySelector('.c-button'), n0 = p.sent.length; btn.click(); btn.click(); await sleep(50);
    row('C6', 'with people: one line, a row for each with the address cut in the middle, and "Allow again", also in its spoken name, which sends the whole address one time', { rows: rows.length === 2, text: rows[0].querySelector('.c-settings__ignored-addr').textContent === PEER.slice(0, 9) + '…' + PEER.slice(-6), inert: !view().querySelector('img[src="x"]'),
      note: view().querySelector('.c-settings__ignored-note').textContent === 'New requests from these people are ignored. They are not told.', word: btn.textContent.trim() === 'Allow again' && btn.getAttribute('aria-label') === 'Allow again ' + PEER, sent: J(p.sent.slice(n0)) === J(['ixian:unignore:' + PEER]), noOld: !/unblock/i.test(view().outerHTML), noEmpty: !view().querySelector('.c-empty-state') });
  } catch (e) { ok(false, 'lastpolish (C5) threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } finally { p.close(); }
  const KEYS = ['addrLine', 'addrLinePeer', 'addrSafe', 'allowAgain', 'declinedEmptyBody', 'declinedEmptyTitle', 'declinedNote', 'missingPayAll', 'missingPayBody', 'missingPayChecked', 'missingPayCheckedFrom', 'missingPayNew', 'missingPayNow', 'missingPayOlder', 'missingPayTitle'];
  const dir = join(root, 'src/strings'), en = JSON.parse(readFileSync(join(dir, 'en-us.json'), 'utf8')), bad = [], langs = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en-us.json');
  for (const f of langs) { const t = JSON.parse(readFileSync(join(dir, f), 'utf8')); for (const k of KEYS) if (!t[k] || t[k] === en[k] || /\{date\}/.test(en[k]) !== /\{date\}/.test(t[k])) bad.push(f + ' ' + k);
    const draft = JSON.parse(readFileSync(join(dir, 'draft', f), 'utf8')); for (const k of KEYS) if (draft[k] !== t[k]) bad.push(f + ' ' + k + ' is not the text written for it'); }
  row('C7', 'the words are there in each of the ' + langs.length + ' other languages, with the day in its place, and claim nothing about money or servers', { langs: langs.length === 13, all: bad.length === 0 || bad.join(), claims: !KEYS.some((k) => /\bmoney\b|server|anonym/i.test(en[k])) });
}
