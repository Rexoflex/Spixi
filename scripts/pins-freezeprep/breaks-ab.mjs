/* freezeprep — the deliberate breaks of builder-a's pins (rows a1 a2 a3 · b1 b2 b3 b4 b5 b6). Data only; the runner is breaks.mjs.
 * Row shape: { id, file, find, replace, rebuild: 'bundle' | 'shells' | 'both' | null, built, expectRed: [<row label prefix> …] }
 *   file     the file edited in the temp copy (relative to the tree root)
 *   find     the text to replace; it must occur EXACTLY ONCE in `file` (else the break errors)
 *   rebuild  'bundle' = node scripts/build-demo-bundle.mjs · 'shells' = node scripts/build-shells.mjs · 'both' = bundle, then shells
 *   built    the generated file that must differ from the committed one after the rebuild (a break that does not change it proves nothing)
 *   expectRed  the row label prefixes that must be red; every other row of the run must be green
 * A break is a REAL regression of the code under test, not an edit of the pin. */
const REC = 'src/components/wallet-receive.js';
const SHELL = 'src/shells/wallet_sent.html';
const BUILT_SHELL = 'Spixi/Resources/Raw/html/wallet_sent.html';
const A_ROWS = [
  'freezeprep the Receive strip with 51 contacts',
  'freezeprep the Receive strip typed down',
  'freezeprep the Receive strip with 120 contacts',
];
const A_PAST = 'freezeprep the Receive strip typed past the cap';
const B_KEEP = 'freezeprep a lone clearEntries keeps the rendered card';
const B_RERENDER = 'freezeprep a re-render after a lone clearEntries';
const B_RESET = 'freezeprep a clearEntries resets the staged buffer';
const B_RECEIVED = 'freezeprep a clearEntries resets the received flag';
const CLEAR = 'clearEntries() { staging.entries = []; staging.received = false; },';

export const BREAKS_AB = [
  // a1: the cap drops to 49 → 49 rows (not 50) with 51 contacts, 49 at the boundary, 49 with 120
  { id: 'a1', file: REC, find: '    const cap = 50;\n', replace: '    const cap = 49;\n',
    rebuild: 'bundle', built: 'src/demo/spixi.iife.js', expectRed: A_ROWS },
  // a2: the "{n} more" note block is removed
  { id: 'a2', file: REC,
    find: `    if (list.length > cap) {
      const more = document.createElement('p');
      more.className = 'c-wallet-receive__none';
      more.setAttribute('role', 'note');
      more.textContent = (strings.moreContacts || '{n} more. Keep typing to narrow it down')
        .split('{n}').join(String(list.length - cap));
      rows.append(more);
    }
`,
    replace: '', rebuild: 'bundle', built: 'src/demo/spixi.iife.js', expectRed: [A_ROWS[0], A_ROWS[1], A_ROWS[2]] },
  // a3: the search looks only at the first 50 contacts → typing the name of the 51st finds nothing
  { id: 'a3', file: REC, find: 'const list = contacts.filter((c) => !needle',
    replace: 'const list = contacts.slice(0, needle ? 50 : contacts.length).filter((c) => !needle',
    rebuild: 'bundle', built: 'src/demo/spixi.iife.js', expectRed: [A_PAST] },
  // b1: a lone clearEntries also empties the committed model AND repaints the card → the card goes blank (and so does a later re-render)
  { id: 'b1', file: SHELL, find: CLEAR, replace: 'clearEntries() { staging.entries = []; staging.received = false; model.entries = []; render(); },',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_KEEP, B_RERENDER] },
  // b2: a lone clearEntries resets the committed model without repainting → the card stays until the next render (the eye)
  { id: 'b2', file: SHELL, find: CLEAR, replace: 'clearEntries() { staging.entries = []; staging.received = false; model.entries = []; },',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_RERENDER] },
  // b3: clearEntries does nothing → the staged buffer is never reset: the next burst carries the old entry and the old received flag
  { id: 'b3', file: SHELL, find: CLEAR, replace: 'clearEntries() {},',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_RESET, B_RECEIVED] },
  // b4: clearEntries resets the entries but not the received flag → a send burst after a received one reads "Received from" and "+"
  { id: 'b4', file: SHELL, find: CLEAR, replace: 'clearEntries() { staging.entries = []; },',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_RECEIVED] },
  // b5: a lone clearEntries resets the committed data (txid, fee) without repainting → the next render (the eye) has no txid and no fee
  { id: 'b5', file: SHELL, find: CLEAR, replace: 'clearEntries() { staging.entries = []; staging.received = false; model.data = {}; },',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_RERENDER] },
  // b6: a lone clearEntries hides the painted card without removing it → the card is in the page but not on screen
  { id: 'b6', file: SHELL, find: CLEAR,
    replace: "clearEntries() { staging.entries = []; staging.received = false; const c = document.querySelector('.tx-cap'); if (c) c.hidden = true; },",
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_KEEP] },
  // b7: a lone clearEntries throws inside the native dispatcher, which only logs it → every row that pushes clearEntries fails on the logged page error
  { id: 'b7', file: SHELL, find: CLEAR, replace: 'clearEntries() { staging.entries = []; staging.received = false; staging.pending.length = 0; },',
    rebuild: 'shells', built: BUILT_SHELL, expectRed: [B_KEEP, B_RERENDER, B_RESET, B_RECEIVED] },
];
