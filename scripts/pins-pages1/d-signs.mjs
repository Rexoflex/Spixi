/* pages1, part C, the signs that said what is not so. The BUILT pages and the bundle in jsdom. Breaks: breaks.mjs.
 *   S1 a payment has no clock on its row in the list; a sent message has its sign · S2 the Backup button says "Backed up" only for a newer date of C#
 *   S3 Send log never says "Sent" · S4 the torch button is there only for a camera with a light; a dark picture is no broken camera
 *   S5 a nickname that looks like an address is no name, in the row and on the card · S6 a day in the future shows its date; the time of a request card
 *      moves on with the rows · S7 Copy link of an app says "Copied" only when it was · S8 the time left starts again after a gap
 *   S9 another backup file clears the error of the file before · S10 the search of the wallet finds a contact by the address, with the guards of the row
 *   S11 "Use max" is asked again when the balance has changed · S12 a photo is a data address in the call, the profile and the payment: nothing remote loads
 *   S13 the unlock field is empty after the page was hidden · S14 a sent request ends on the Chats list, in the home page and from the native page
 * LIMITS: S14's native half is source text (the order of two calls); the camera library of S4 is a model. */
import { pageKit, addr } from './kit.mjs';
export default async function (h) {
  const { root, readFileSync, join, stripCode, sleep } = h, P = pageKit(h), { row, NOW } = P, text = (n) => (n ? n.textContent.trim() : '');
  const s = await P.home({ chats: [[addr(12), 'Payer', String(NOW - 500), '', 'false', 'You sent 5 IXI', 'text', '0', '', 'False', 'payment', '', 'False'].map(String)] }), W = s.W, d = s.d, S = W.Spixi;
  const at = (i) => d.querySelector('.c-chatlist-item[data-address="' + addr(i) + '"]');
  {
    const status = (r) => !!r && !!r.querySelector('.c-status-icon');
    s.push('addChat', addr(12), 'Payer', String(NOW), '', 'false', 'You sent 5 IXI', 'default', '0', '', 'False', 'payment', '', 'False'); s.push('addChat', addr(2), 'Person 2', String(NOW), '', 'false', 'mine', 'default', '0', '', 'False', 'text', '', 'False'); await sleep(80);
    const waits = !!at(12) && !status(at(12)); s.push('addChat', addr(12), 'Payer', String(NOW), '', 'false', 'You asked for 5 IXI', 'failed', '0', '', 'False', 'payment', '', 'False'); await sleep(80);
    row('S1', 'no clock on the row of a payment, one on a message that waits; what did not go out stays red', { payment: waits, message: status(at(2)), failed: !!at(12).querySelector('.c-status-icon[data-tone="failed"]') });
  }
  {
    const is = (n) => /Backed up/.test(n.textContent), page = {}; for (const f of ['settings_backup.html', 'settings.html']) { const p = await P.boot(f, { mobile: true }); if (f === 'settings.html') { p.push('setCaps', 'backupInline'); await sleep(60); [...p.d.querySelectorAll('button, [role="button"]')].find((n) => /^Backup/.test(text(n))).click(); await sleep(400); } p.push('setLastBackup', '1700000000'); await sleep(60); const go = p.d.querySelector('.c-settings-backup__cta');
      go.click(); await sleep(60); const out = p.sent.includes('ixian:backupAccount'); p.push('setLastBackup', '1700000000'); await sleep(60); const no = !is(p.d.querySelector('.c-settings-backup__cta')); p.push('setLastBackup', '1700000900'); await sleep(60); page[f] = (out && no && is(p.d.querySelector('.c-settings-backup__cta'))) || JSON.stringify([out, no]); p.W.close(); }
    const b = S.createSettingsBackup({ status: { at: 100 }, host: d.body, onBackup() {}, onExportWallet() {} }); d.body.append(b); const cta = b.querySelector('.c-settings-backup__cta'), exp = [...b.querySelectorAll('button')].pop();
    cta.click(); await sleep(1300); const tap = is(cta); S.setBackupScreenStatus(b, { at: 100 }); const cancel = is(cta); S.setBackupScreenStatus(b, { at: 160 }); await sleep(20); const done = is(cta);
    const c = S.createSettingsBackup({ status: { at: 100 }, host: d.body, onBackup() {}, onExportWallet() {} }); d.body.append(c); S.setBackupScreenStatus(c, { at: 200 }); const other = is(c.querySelector('.c-settings-backup__cta'));
    [...c.querySelectorAll('button')].pop().click(); S.setBackupScreenStatus(c, { at: 260 }); await sleep(20);
    row('S2', '"Backed up" is the answer to a newer date', { ...page, tap: !tap, cancel: !cancel, done, other: !other, exported: is([...c.querySelectorAll('button')].pop()) && !is(c.querySelector('.c-settings-backup__cta')), exp: !!exp }); b.remove(); c.remove();
  }
  {
    const p = await P.boot('dev.html', { mobile: true }); p.push('setCaps', 'sendlog'); p.push('setLog', 'a line'); await sleep(80); const send = [...p.d.querySelectorAll('button')].find((n) => /send log/i.test(n.textContent)); if (send) send.click(); const seen = []; for (let i = 0; i < 15; i++) { seen.push([send, ...p.d.querySelectorAll('.c-toast, [aria-live], [role="status"], [role="alert"]')].map(text).join('|')); await sleep(100); }
    row('S3', 'Send log claims nothing', { there: !!send, verb: p.sent.some((x) => /log/i.test(x)), quiet: !!send && !seen.some((x) => /Sent/.test(x)) && /send log/i.test(send.textContent) }); p.W.close();
  }
  {
    const page = stripCode(readFileSync(join(root, 'src/bridge/scan-page.js'), 'utf8')), v = (o) => { const x = S.createScanView({ state: 'scanning', onTorch() {}, onDecode() {}, onCancel() {}, ...o }); const t = x.querySelector('.c-scan__torch') || [...x.querySelectorAll('button')].find((n) => /torch|light/i.test(n.getAttribute('aria-label') || '')); return [x, t]; };
    const [x, t] = v({ hasTorch: false }), none = !!t && t.hidden; if (S.setScanTorch) S.setScanTorch(x, true); const has = !!t && !t.hidden, dead = /dead:([^\n]*)/.exec(page);
    /* the real camera path over a model of the library: a light at once, one that the system tells later, none, and a page that is gone before the second look */
    let light = false; const live = []; W.Html5Qrcode = class { static getCameras() { return W.Promise.resolve([{ id: 'a', label: 'camera2 0, facing back' }]); } start() { live.push(this); return W.Promise.resolve(); } stop() { return W.Promise.resolve(); } getRunningTrackCameraCapabilities() { return { torchFeature: () => ({ isSupported: () => light }), zoomFeature: () => ({ isSupported: () => false }) }; } getRunningTrackCapabilities() { return {}; } applyVideoConstraints() { return W.Promise.resolve(); } };
    const cam = async (first, later, gone) => { light = first; const box = d.createElement('div'); d.body.append(box); const m = S.mountScanPage ? S.mountScanPage({ host: box, strings: {} }) : null; m.el.querySelector('.c-scan__card .c-button').click(); await sleep(120); const b = m.el.querySelector('.c-scan__torch'), one = !b.hidden; light = later; if (gone) m.el.querySelector('.c-scan__cancel, .c-topbar button, button[aria-label="Back"]').click(); await sleep(900); const two = !b.hidden; box.remove(); return [one, two].map(Number).join(''); };
    const cams = [await cam(true, true), await cam(false, true), await cam(false, false), await cam(false, true, true)];
    row('S4', 'the torch and the dark picture', { none, has, camera: cams.join() === '11,01,00,00' || cams.join(), dark: !!dead && !/black/.test(dead[1]) });
  }
  {
    const other = addr(7), r = S.createChatItem({ name: other, address: addr(3), timestamp: NOW * 1000 }), c = S.createContactRequest({ nick: other, address: addr(3), timestamp: NOW * 1000 }), short = addr(3).slice(0, 6), good = S.createContactRequest({ nick: 'Boris', address: addr(3) });
    row('S5', 'a nickname that is an address', { row: !r.textContent.includes(other.slice(0, 8)) && r.textContent.includes(short), card: !c.textContent.includes(other.slice(0, 8)) && c.textContent.includes(short), name: /Boris/.test(good.textContent) });
    const day = 86400000, now = new Date(2026, 5, 10, 23, 30).getTime(), L = (ms) => S.dayBucketLabel(ms, {}, now, 'TODAY');
    const card = S.createContactRequest({ nick: 'B', address: addr(3), timestamp: Date.now() }), time = card.querySelector('.c-contact-request__time'), was = text(time), box = d.createElement('div'); box.append(card); if (time.dataset.ts) time.dataset.ts = String(Date.now() - day); S.refreshTimestamps(box);
    row('S6', 'a day in the future, and the time on a card', { future: /1[23]/.test(L(now + 3 * day)) && L(now + 3 * day) !== 'TODAY', skew: L(now + 40 * 60000) === 'TODAY', today: L(now - 3600000) === 'TODAY', week: L(now - 3 * day) === 'Sunday', yesterday: L(now - day) === 'Yesterday', card: was !== text(time) && /yesterday/i.test(text(time)) });
  }
  {
    const say = async (ans) => { const host = d.createElement('div'); d.body.append(host); const a = S.createAppDetails({ app: { name: 'Chess', url: 'https://a.example.com/x' }, host, onCopyUrl: () => ans }); host.append(a); const b = [...a.querySelectorAll('button')].find((n) => /copy link/i.test(n.textContent + (n.getAttribute('aria-label') || ''))); if (b) b.click(); await sleep(40); const t = [...d.querySelectorAll('.c-toast')].map(text).join('|'); d.querySelectorAll('.c-toast').forEach((n) => n.remove()); host.remove(); return t; };
    const yes = await say(Promise.resolve(true)), no = await say(Promise.resolve(false)); row('S7', 'Copy link of an app', { yes: /Copied/.test(yes) || yes, no: (/Couldn/.test(no) && !/Copied/.test(no)) || no, page: /onCopyUrl: \(url\) => copyText\(url\)/.test(readFileSync(join(root, 'src/shells/app_details.html'), 'utf8')) });
  }
  {
    const real = W.Date.now, p = S.createScanProgress({}); let t = real(); W.Date.now = () => t; const line = () => /About/.test(text(p)); let shown = false;
    for (let i = 0; i < 70; i++) { S.setScanProgress(p, { current: 1000 + i * 50, target: 90000, origin: 1000 }); t += 5000; shown = line(); }
    const before = shown; t += 600000; S.setScanProgress(p, { current: 4600, target: 90000, origin: 1000 }); const after = line(); for (let i = 1; i < 70; i++) { t += 5000; S.setScanProgress(p, { current: 4600 + i * 50, target: 90000, origin: 1000 }); } const again = line(); W.Date.now = real;
    row('S8', 'the time left after a sleep', { before, after: !after, again });
  }
  {
    let ctrl = null; const l = S.createLaunchShell({ view: 'restore', onRestore(p, c) { ctrl = c; }, onSelectFile() {} }); d.body.append(l); S.setLaunchFile(l, 'a.spixi');
    const v = l.querySelector('[data-launch-view="restore"]') || l, pw = v.querySelector('input[type="password"]'), wrong = () => /didn.t open the backup/.test(v.textContent), go = () => { pw.value = 'x'; pw.dispatchEvent(new W.Event('input', { bubbles: true })); v.querySelector('.c-launch__footer button').click(); if (ctrl) ctrl.fail('wrong'); };
    go(); const first = wrong(); S.setLaunchFile(l, 'b.spixi'); const second = wrong(); go(); row('S9', 'another backup file, no error of the one before', { first, second: !second, again: wrong(), name: /b\.spixi/.test(v.textContent) }); l.remove();
  }
  {
    const find = async (q) => { const i = d.querySelector('#wallet-view input[type="search"], #wallet-view input'); i.value = q; i.dispatchEvent(new W.Event('input', { bubbles: true })); await sleep(250); return [...d.querySelectorAll('#wallet-view .c-txlist-item')].map((n) => n.dataset.txid).join(); };
    const pay = (id, who) => s.push('addPaymentActivity', id, '1', who, String(NOW), '5', '0', 'true');
    s.push('addContact', addr(6), addr(1), '', 'true', '0', 'friend', ''); s.push('clearPaymentActivity', 'all'); pay('tx1', 'Person 1'); pay('tx2', 'Person 2'); pay('tx3', 'Stranger'); d.querySelector('.c-bottomnav__item[data-id="wallet"]').click(); await sleep(300);
    const all = await find(''), one = await find(addr(2)), part = await find(addr(2).slice(-6).toLowerCase()), name = await find('person 1'), none = await find(addr(11));
    row('S10', 'the search of the wallet by the address of a contact', { all: all.split(',').length === 3 || all, one: one === 'tx2' || one, part: part === 'tx2' || part, name: name === 'tx1' || name, none: none === '' || none });
  }
  {
    const asked = [], w = S.createWalletSend({ contacts: [], balance: null, fee: null, host: d.body, lockedRecipient: { name: 'Ana', address: addr(3) }, onQuote: (a, m) => asked.push(m), onSend() {} }); d.body.append(w);
    const q = (o) => S.setSendQuote(w, { address: addr(3), ...o }), max = () => { const b = [...w.querySelectorAll('button')].find((n) => text(n) === 'Max'); if (!b || b.disabled) return 'off'; b.click(); const m = d.querySelector('.c-modal'), t = /have: ([\d.,]+)/.exec(text(m)); [...m.querySelectorAll('button')].find((n) => /cancel/i.test(n.textContent)).click(); return t ? t[1] : text(m); };
    q({ balance: '100', amount: '0', max: '99.5' }); const a = max(); await sleep(400); asked.length = 0; q({ balance: '40', amount: '7', fee: '0.5' }); const n = asked.filter((x) => x === '0').length, b = max(); await sleep(400); q({ balance: '40', amount: '0', max: '39.5' }); const c = max(); await sleep(400); asked.length = 0; q({ balance: '40', amount: '7', fee: '0.5' });
    row('S11', '"everything you have" follows the balance', { a: a === '99.5' || a, asked: n === 1, old: b !== '99.5' || b, c: c === '39.5' || c, quiet: !asked.includes('0') }); w.remove();
  }
  {
    const JPG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', BAD = ['https://e.example.com/a.png', '//e.example.com/a.png', '\\\\e.example.com\\a.png', 'http://e.example.com/a.png'], res = {};
    const pages = { call: ['call.html', (p, v) => p.push('setCallUi', 'ring', 'Ana', v, 'x', '0', 's1', addr(3))], profile: ['contact_details.html', (p, v) => { p.push('setAddress', addr(3)); p.push('setNickname', 'Ana'); p.push('setSharedGroups', addr(3)); p.push('setAvatar', v); }],
      payment: ['wallet_sent.html', (p, v) => { p.push('clearEntries'); p.push('addEntry', addr(3), 'Ana', v, '5', '0', '10:00', 'Sent', 'true'); p.push('setData', '5', '0.1', '10:00', 'tx1', 'true'); p.push('setHideBalance', 'False'); }] };
    for (const [k, [file, push]] of Object.entries(pages)) {
      const p = await P.boot(file, { mobile: true }), src = () => [...p.d.querySelectorAll('img')].map((n) => n.getAttribute('src') || '').filter((x) => !/^img\//.test(x)).join(); push(p, JPG); await sleep(700); const good = src().includes(JPG), bad = [];
      for (const v of BAD) { push(p, v); await sleep(700); if (/example/.test(src() + p.d.body.innerHTML)) bad.push(v); }
      res[k] = (good && !bad.length) || JSON.stringify([good, bad]); p.W.close();
    }
    row('S12', 'a photo is a data address', res);
  }
  {
    let hidden = false; Object.defineProperty(d, 'hidden', { configurable: true, get: () => hidden }); const l = S.createLockScreen({ onUnlock() {} }); d.body.append(l); const i = l.querySelector('input'); i.value = 'secret'; i.dispatchEvent(new W.Event('input', { bubbles: true }));
    d.dispatchEvent(new W.Event('visibilitychange')); const kept = i.value === 'secret'; hidden = true; d.dispatchEvent(new W.Event('visibilitychange')); const gone = i.value === ''; hidden = false; i.value = 'again'; l.remove(); hidden = true; d.dispatchEvent(new W.Event('visibilitychange')); hidden = false;
    row('S13', 'the unlock field is empty after the page was hidden', { kept, gone });
  }
  {
    const land = async (ok) => { d.querySelector('.c-bottomnav__item[data-id="wallet"]').click(); s.push('landOnTab', 'contacts'); await sleep(60); const o = d.querySelector('.contacts-takeover'); P.named(s, 'Add contact', o).click(); await sleep(300); const t = [...d.querySelectorAll('.c-sheet button, .c-sheet [role="button"]')].find((n) => /paste/i.test(n.textContent)); if (t) t.click(); await sleep(400);
      const i = o.querySelector('.c-contacts-add__input'); i.value = addr(15); i.dispatchEvent(new W.Event('input', { bubbles: true })); s.push('onValidAddress', addr(15)); await sleep(60); [...o.querySelectorAll('.c-contacts-add button')].find((n) => /send request/i.test(n.textContent)).click(); await sleep(60); s.push('onRequestResult', ok, ok === '1' ? '' : 'No.'); await sleep(200);
      return [!!d.querySelector('.contacts-takeover'), d.querySelector('#chats-view').hidden, d.querySelector('.c-bottomnav__item[aria-current]').dataset.id].join(); };
    d.querySelector('.c-chip[data-filter="groups"]').click(); const yes = await land('1'), all = d.querySelectorAll('#chats-view .c-chatlist-item').length > 3; const no = await land('0');
    const cs = stripCode(readFileSync(join(root, 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs'), 'utf8')), fn = cs.slice(cs.indexOf('void finishSent(')).split('OnBackButtonPressed')[0];
    row('S14', 'a sent request ends on the Chats list, a refused one stays', { yes: yes === 'false,false,chats' || yes, all, no: /^true/.test(no) || no, native: /if \(pickSucceeded != null\)\s*\{[^}]*\}\s*else\s*\{\s*popPageAsync\(\);\s*HomePage\.InstanceOrNull\(\)\?\.landOnTab\("chats"\);\s*\}/.test(fn) });
  }
  W.close();
}
