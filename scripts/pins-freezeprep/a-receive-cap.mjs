/* ==== freezeprep (pins-a) — the Receive contact strip's cap (50 rows) and its "{n} more" note, executed ====
 *
 * What it proves (BEHAVIOUR, by execution; nothing here reads source text): the demo page src/demo/wallet.html is loaded in jsdom with
 * the bundle it ships (src/demo/spixi.iife.js); the REAL `window.Spixi.createWalletReceive` of that bundle is mounted with 51
 * contacts and `onSendRequest` (without it the strip is omitted). Then:
 *   · 51 contacts → exactly 50 contact rows (.c-wallet-receive__contact) AND one trailing note (class c-wallet-receive__none,
 *     role=note) whose text says "1 more";
 *   · the search typed down to exactly 50 matches → 50 rows and NO note (the boundary: a cap below 50 or a note at list.length >= cap
 *     fails here); typed down further → fewer rows and no note; cleared again → 50 rows and the "1 more" note again;
 *   · 120 contacts → 50 rows and the note counts the tail (70 more).
 * It does not prove: the layout or the scroll of the strip, the Receive quick action's route into it (the demo's own showReceive
 * wires 7 contacts), the localized wording of the note (the English default is asserted), or any real-device behaviour. The break
 * proofs live in scripts/pins-freezeprep/breaks.mjs (a1 cap 49 · a2 note removed).
 * Replaces the stale smoke row that expected 5 rows (the cap is 50 since 2026-07-29). */
export default async function ({ ok, load, sleep }) {
  const dom = await load('wallet.html');
  try {
    const W = dom.window, d = W.document;
    const strip = (contacts) => {
      const el = W.Spixi.createWalletReceive({
        address: '425HqzWpMkV3dTgJnS85CQen', contacts, strings: W.Spixi.getStrings(),
        onSendRequest: () => true,
      });
      d.body.append(el);
      return el;
    };
    const rowsEl = (el) => el.querySelector('.c-wallet-receive__contacts');
    const nRows = (el) => rowsEl(el).querySelectorAll('.c-wallet-receive__contact').length;
    const notes = (el) => [...rowsEl(el).querySelectorAll('.c-wallet-receive__none')];
    const type = (el, q) => {
      const input = el.querySelector('.c-wallet-receive__ask input');
      input.value = q;
      input.dispatchEvent(new W.Event('input', { bubbles: true }));
    };
    const pad = (i) => String(i).padStart(3, '0');
    // 50 names that all contain "pal" + one that does not; the addresses hold no "pal" (the search also matches addresses)
    const roster = (n) => Array.from({ length: n }, (_, i) => (i < 50
      ? { name: 'Pal ' + pad(i), address: 'ADDR' + pad(i) + 'XQ' }
      : { name: 'Zed ' + pad(i), address: 'ADDR' + pad(i) + 'XQ' }));

    const el51 = strip(roster(51));
    await sleep(20);
    const rows51 = nRows(el51), notes51 = notes(el51);
    const note51 = notes51[0];
    ok(rows51 === 50 && notes51.length === 1 && !!note51 && note51.getAttribute('role') === 'note'
      && /^1 more\b/.test(note51.textContent.trim()) && note51 === rowsEl(el51).lastElementChild,
      'freezeprep the Receive strip with 51 contacts shows exactly 50 rows and ONE trailing note (role=note) saying "1 more" — rows: ' + rows51 + ' · notes: ' + notes51.length + ' · text: ' + JSON.stringify(note51 ? note51.textContent.trim() : null));

    type(el51, 'pal');                                   // 50 matches: the cap's boundary
    const rows50 = nRows(el51), notes50 = notes(el51).length;
    type(el51, 'pal 01');                                // 10 matches (Pal 010..Pal 019)
    const rows10 = nRows(el51), notes10 = notes(el51).length;
    type(el51, '');                                      // the whole roster again
    const rowsBack = nRows(el51), notesBack = notes(el51);
    ok(rows50 === 50 && notes50 === 0 && rows10 === 10 && notes10 === 0
      && rowsBack === 50 && notesBack.length === 1 && /^1 more\b/.test(notesBack[0].textContent.trim()),
      'freezeprep the Receive strip typed down to 50 matches or fewer shows every match and NO "more" note; cleared, the 50 rows and the "1 more" note return — 50 matches: ' + rows50 + ' rows / ' + notes50 + ' notes · 10 matches: ' + rows10 + ' rows / ' + notes10 + ' notes · cleared: ' + rowsBack + ' rows / ' + notesBack.length + ' notes');

    const el120 = strip(roster(120));
    await sleep(20);
    const rows120 = nRows(el120), notes120 = notes(el120);
    ok(rows120 === 50 && notes120.length === 1 && /^70 more\b/.test(notes120[0].textContent.trim()),
      'freezeprep the Receive strip with 120 contacts shows 50 rows and the note counts the tail (70 more) — rows: ' + rows120 + ' · note: ' + JSON.stringify(notes120[0] ? notes120[0].textContent.trim() : null));
  } finally {
    try { dom.window.close(); } catch (e) { /* best effort */ }
  }
}
