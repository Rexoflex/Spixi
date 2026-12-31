/* ==== freezeprep b — a LONE clearEntries on the transaction-details shell, executed on the BUILT shell ====
 *
 * What it proves (BEHAVIOUR; nothing here reads source text): Spixi/Resources/Raw/html/wallet_sent.html is loaded in jsdom and driven
 * with real pushes through window.executeUiCommand (base64 arguments, the way C# pushes them). C# pushes a LONE clearEntries on every
 * unchanged 1 Hz re-poll; it must reset the staging buffer only (the entries AND the received flag) — never the committed model, never
 * the painted card. "On screen" means the card (.tx-cap) is in the page and neither it nor an ancestor is hidden.
 *   (i)   a burst (clearEntries, addEntry, setData) paints the amount and the counterparty; then three lone clearEntries, a pause of
 *         1.1 s (one re-poll period) → the card is still on screen with both;
 *   (ii)  #288 F5: with the wallet hidden, a burst, a lone clearEntries, then the "Show amounts" eye (a re-render from the committed
 *         model) → the amount, the counterparty, the fee and the transaction id are shown, not a blank card;
 *   (iii) the entries buffer IS reset: after a lone clearEntries, an addEntry of ANOTHER counterparty + setData shows that
 *         counterparty and the old one is gone (a clearEntries that resets nothing would carry the stale entry into the next burst);
 *   (iv)  the received flag IS reset: a received burst (setReceivedMode) reads "Received from" and "+"; then a lone clearEntries and a
 *         SEND burst in the same pane read "Sent to" and "-", not "Received from" and "+".
 * Each property runs in its own window; a page error in a window fails its row: a jsdomError, and an error that the native
 * dispatcher catches and only logs (`executeUiCommand dispatch failed` / `executeUiCommand: not a function`, src/bridge/native.js),
 * so a pushed command that throws cannot pass as a no-op. It does not prove: the C# side (which
 * pushes, and when), the card's layout, or any device behaviour. The break proofs are data in scripts/pins-freezeprep/breaks-ab.mjs,
 * run by breaks.mjs (b1 the card is emptied · b2 the committed model is reset · b3 clearEntries does nothing · b4 the received flag
 * is not reset · b5 the committed data is reset · b6 the card is hidden). */
export default async function ({ ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep }) {
  const built = join(root, 'Spixi/Resources/Raw/html/wallet_sent.html');
  const html = readFileSync(built, 'utf8');
  const b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
  const mount = async () => {
    const errs = [];
    const vc = new VirtualConsole();
    // the shell's bridge sends ixian: commands by navigating, which jsdom reports as "not implemented"; every other page error counts
    vc.on('jsdomError', (e) => { if (!/^Not implemented: navigation/.test(String(e.message))) errs.push(String(e.message)); });
    // the dispatcher catches a throwing pushed command and only console.errors it: that counts as a page error too
    vc.on('error', (...a) => { const m = a.map((x) => (x && x.message) || String(x)).join(' '); if (/^executeUiCommand/.test(m)) errs.push(m); });
    const dom = new JSDOM(html, {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
      url: 'file://' + built, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* best effort */ }
      },
    });
    await sleep(1500);
    const W = dom.window, doc = W.document;
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map(b64));
    const burst = (txid, name, amt, received) => {
      push('clearEntries');
      if (received) push('setReceivedMode');
      push('addEntry', 'addrOf' + name, name, 'img/spixiavatar.png', amt, '1.00', '1700000000', received ? 'receive' : 'send', 'true');
      push('setData', amt, '0.01', '1700000000', txid, 'true');
    };
    const card = () => doc.querySelector('.tx-cap');
    const onScreen = (el) => {
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
        if (n.hasAttribute('hidden') || W.getComputedStyle(n).display === 'none') return false;
      }
      return !!el;
    };
    const cardText = () => (card() ? card().textContent : '');
    const seen = (t) => onScreen(card()) && cardText().includes(t);
    const pageErrors = () => errs.length ? ' · PAGE ERRORS: ' + JSON.stringify(errs).slice(0, 200) : '';
    return { dom, doc, push, burst, seen, cardText, errs, pageErrors };
  };

  // (i) a lone clearEntries keeps the painted card
  {
    const m = await mount();
    try {
      m.push('setHideBalance', 'False');
      m.burst('TXA', 'Alice', '111.11'); await sleep(100);
      const before = m.seen('111.11') && m.seen('Alice');
      for (let i = 0; i < 3; i++) m.push('clearEntries');
      await sleep(1100);                                   // one re-poll period (1 Hz) after the last lone clearEntries
      const after = m.seen('111.11') && m.seen('Alice');
      ok(before && after && !m.errs.length,
        'freezeprep a lone clearEntries keeps the rendered card — the amount and the counterparty are on screen after the burst: ' + before + ' · and 1.1 s after three lone clearEntries: ' + after + m.pageErrors());
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }

  // (ii) #288 F5: a re-render after a lone clearEntries still has the data
  {
    const m = await mount();
    try {
      m.push('setHideBalance', 'True');
      m.burst('TXB', 'Alice', '222.22'); await sleep(100);
      const eye = () => m.doc.querySelector('.tx-reveal button');
      const masked = !m.seen('222.22') && !!eye();
      m.push('clearEntries'); await sleep(60);
      if (eye()) eye().click();
      await sleep(60);
      const revealed = m.seen('222.22') && m.seen('Alice') && m.seen('0.01 IXI') && m.seen('TXB') && !eye();
      ok(masked && revealed && !m.errs.length,
        'freezeprep a re-render after a lone clearEntries (the "Show amounts" eye on a hidden wallet) shows the amount, the counterparty, the fee and the transaction id, not a blank card (#288 F5) — masked with the eye before: ' + masked + ' · revealed with the data after the eye: ' + revealed + m.pageErrors());
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }

  // (iii) the staged entries ARE reset by a clearEntries
  {
    const m = await mount();
    try {
      m.push('setHideBalance', 'False');
      m.burst('TXC', 'Alice', '333.33'); await sleep(100);
      const first = m.seen('Alice');
      m.push('clearEntries');
      m.push('addEntry', 'addrOfBob', 'Bob', 'img/spixiavatar.png', '444.44', '1.00', '1700000100', 'send', 'true');
      m.push('setData', '444.44', '0.01', '1700000100', 'TXD', 'true');
      await sleep(100);
      const bob = m.seen('Bob') && m.seen('444.44');
      const noOld = !m.cardText().includes('Alice') && !m.cardText().includes('333.33');
      ok(first && bob && noOld && !m.errs.length,
        'freezeprep a clearEntries resets the staged buffer — after it, the next burst shows its own counterparty and amount and nothing of the old one — first burst shown: ' + first + ' · new counterparty and amount shown: ' + bob + ' · old one gone: ' + noOld + m.pageErrors());
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }

  // (iv) the staged received flag IS reset by a clearEntries
  {
    const m = await mount();
    try {
      m.push('setHideBalance', 'False');
      m.burst('TXE', 'Alice', '555.55', true); await sleep(100);
      const recv = m.seen('Received from') && m.seen('+555.55') && !m.cardText().includes('Sent to');
      m.push('clearEntries');
      m.burst('TXF', 'Bob', '666.66', false); await sleep(100);
      const sent = m.seen('Sent to') && m.seen('\u2212666.66') && !m.cardText().includes('Received from') && !m.cardText().includes('+666.66');
      ok(recv && sent && !m.errs.length,
        'freezeprep a clearEntries resets the received flag — after a received burst, a lone clearEntries and a SEND burst in the same pane read "Sent to" and "-", not "Received from" and "+" — received burst read "Received from" and "+": ' + recv + ' · send burst read "Sent to" and "-": ' + sent + m.pageErrors());
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }
}
