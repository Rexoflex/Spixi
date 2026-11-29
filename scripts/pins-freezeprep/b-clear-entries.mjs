/* ==== freezeprep (pins-a) — a LONE clearEntries on the transaction-details shell, executed on the BUILT shell ====
 *
 * What it proves (BEHAVIOUR; nothing here reads source text): Spixi/Resources/Raw/html/wallet_sent.html is loaded in jsdom and driven
 * with real pushes through window.executeUiCommand (base64 arguments, the way C# pushes them). C# pushes a LONE clearEntries on every
 * unchanged 1 Hz re-poll; it must reset the staging buffer only — never the committed model, never the painted card.
 *   (i)   a burst (clearEntries, addEntry, setData) paints the amount and the counterparty; then three lone clearEntries (with the
 *         time between re-polls) → the card still shows both;
 *   (ii)  #288 F5: with the wallet hidden, a burst, a lone clearEntries, then the "Show amounts" eye (a re-render from the committed
 *         model) → the amount and the counterparty are shown, not a blank card;
 *   (iii) the buffer IS reset: after a lone clearEntries, an addEntry of ANOTHER counterparty + setData shows that counterparty and
 *         the old one is gone (a clearEntries that resets nothing would carry the stale entry into the next burst).
 * Each property runs in its own window. It does not prove: the C# side (which pushes, and when), the card's layout, or any device
 * behaviour. The break proofs live in scripts/pins-freezeprep/breaks.mjs (b1 the card is emptied · b2 the committed model is reset ·
 * b3 clearEntries does nothing). Replaces the stale smoke row that read the source for `model.entries = []`. */
export default async function ({ ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep }) {
  const built = join(root, 'Spixi/Resources/Raw/html/wallet_sent.html');
  const html = readFileSync(built, 'utf8');
  const b64 = (v) => Buffer.from(String(v), 'utf8').toString('base64');
  const mount = async () => {
    const dom = new JSDOM(html, {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
      url: 'file://' + built, virtualConsole: new VirtualConsole(),
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* best effort */ }
      },
    });
    await sleep(1500);
    const W = dom.window, doc = W.document;
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map(b64));
    const burst = (txid, name, amt) => {
      push('clearEntries');
      push('addEntry', 'addrOf' + name, name, 'img/spixiavatar.png', amt, '1.00', '1700000000', 'send', 'true');
      push('setData', amt, '0.01', '1700000000', txid, 'true');
    };
    const seen = (t) => doc.body.textContent.includes(t);
    return { dom, doc, push, burst, seen };
  };

  // (i) a lone clearEntries keeps the painted card
  {
    const m = await mount();
    try {
      m.push('setHideBalance', 'False');
      m.burst('TXA', 'Alice', '111.11'); await sleep(100);
      const before = m.seen('111.11') && m.seen('Alice');
      let after = true;
      for (let i = 0; i < 3; i++) { m.push('clearEntries'); await sleep(60); after = after && m.seen('111.11') && m.seen('Alice'); }
      ok(before && after,
        'freezeprep a lone clearEntries keeps the rendered card — the amount and the counterparty are on screen after the burst: ' + before + ' · and after three lone clearEntries: ' + after);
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
      const revealed = m.seen('222.22') && m.seen('Alice') && !eye();
      ok(masked && revealed,
        'freezeprep a re-render after a lone clearEntries (the "Show amounts" eye on a hidden wallet) shows the amount and the counterparty, not a blank card (#288 F5) — masked with the eye before: ' + masked + ' · revealed with the data after the eye: ' + revealed);
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }

  // (iii) the staging buffer IS reset by a clearEntries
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
      const noOld = !m.seen('Alice') && !m.seen('333.33');
      ok(first && bob && noOld,
        'freezeprep a clearEntries resets the staged buffer — after it, the next burst shows its own counterparty and amount and nothing of the old one — first burst shown: ' + first + ' · new counterparty and amount shown: ' + bob + ' · old one gone: ' + noOld);
    } finally { try { m.dom.window.close(); } catch (e) { /* best effort */ } }
  }
}
