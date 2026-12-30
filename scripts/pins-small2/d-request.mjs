/* ==== small2 d-request — the sheet of a payment request says "Requested" only when the app has answered
 *   q1 chat, q2 contact — on the BUILT page: after the tap the sheet waits; "ok" → "Requested"; "fail" → free again with no text, and the next tap sends again; an answer that nobody waits for, a
 *      second answer: nothing; an app that does not name the capability: "Requested" at the tap, as before.
 *   q3 C# (SOURCE TEXT, comment-stripped) — one body for the three pages; the two pages with a sheet get one answer in every case and name the capability; each refusal has an alert and gives false;
 *      true stands after the send; the wallet page takes the same body.
 * LIMITS (#1735): jsdom; the C# is text, not compiled code: an alias or a helper with another name is not seen. Deliberate breaks: breaks.mjs. */
import { pageKit } from '../pins-pages1/kit.mjs';
export default async function (h) {
  const { ok, root, stripCode, readFileSync, join, sleep } = h, { boot, named, addr } = pageKit(h);
  const row = (id, what, o) => { const bad = Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ small2 ' + id + ' ' + what + ' — failing: ' + JSON.stringify(bad)); };
  const peer = addr(3);
  const open = {
    async chat(caps) {
      const s = await boot('chat.html', { mobile: true });
      s.push('setCaps', caps); s.push('onChatScreenReady', peer); s.push('setNickname', 'Ana'); s.push('setChatMode', '0', '0.00000000', '', 'False'); s.push('messagesDone'); s.push('onChatScreenLoaded');
      await sleep(300);
      return { s, tap: async () => { s.d.querySelector('.c-composer__attach, [aria-label="Attach"], [aria-label="Add"]').click(); await sleep(500); named(s, 'Request').click(); } };
    },
    async contact(caps) {
      const s = await boot('contact_details.html', { mobile: true });
      s.push('setContext', 'contact'); s.push('setAddress', peer); s.push('setNickname', 'Ana'); s.push('setCaps', caps);
      await sleep(500);
      return { s, tap: async () => { named(s, 'Request').click(); } };
    },
  };
  for (const [id, page] of [['q1', 'chat'], ['q2', 'contact']]) {
    const r = {};
    for (const answers of [true, false]) {
      const { s, tap } = await open[page]('composeSend,composeRequest' + (answers ? ',requestAnswer' : ''));
      try {
        s.push('sendRequestResult', 'ok', '');   // nobody waits
        await tap(); await sleep(300);
        const sheet = s.d.querySelector('.c-tipsheet[data-kind="request"]') || s.d.querySelector('.c-tipsheet'), field = sheet.querySelector('.c-tipsheet__custom');
        [...sheet.querySelectorAll('button')].find((b) => /custom/i.test(b.textContent))?.click();
        field.value = '2.5'; field.dispatchEvent(new s.W.Event('input', { bubbles: true })); await sleep(30);
        const go = [...sheet.querySelectorAll('button')].pop(), sent = () => s.sent.filter((v) => v === 'ixian:sendrequest:' + peer + ':2.5').length, says = () => /Requested/.test(go.textContent), err = sheet.querySelector('.c-tipsheet__error--send');
        go.click(); await sleep(60);
        if (!answers) { r.before = sent() === 1 && says(); continue; }
        r.waits = sent() === 1 && !says() && field.disabled;
        s.push('sendRequestResult', 'fail', ''); await sleep(30);
        r.free = !says() && !field.disabled && err.hidden && !go.disabled;
        s.push('sendRequestResult', 'ok', ''); await sleep(30); r.once = !says();
        go.click(); await sleep(60); r.again = sent() === 2 && !says();
        s.push('sendRequestResult', 'ok', ''); await sleep(30); r.done = says();
        r.noErr = s.errs.length === 0;
      } finally { s.W.close(); }
    }
    row(id, 'the request sheet of the ' + page + ' page waits for the answer', r);
  }

  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8')).replace(/\s+/g, ' ').trim(), count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a), k = t.indexOf(b, i + a.length); return i < 0 || k < 0 ? '' : t.slice(i, k); };
  const SP = rd('Spixi/Utils/SPayments.cs'), CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), CD = rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs'), HM = rd('Spixi/Pages/Home/HomePage.xaml.cs');
  const body = cut(SP, 'public static bool sendRequest(', 'public static string insufficientText()'), refused = body.split('return false;').slice(0, -1);
  row('q3', 'one body answers for the three pages', {
    push: SP.includes('public static void handleSendRequest(SpixiContentPage page, Friend friend, string payload) { Utils.sendUiCommand(page, "sendRequestResult", sendRequest(page, friend, payload) ? "ok" : "fail", ""); }') && count(SP, 'sendRequestResult') === 1,
    order: count(body, 'return true;') === 1 && body.includes('CoreStreamProcessor.transactionRequest(friend_message.id, friend, _amount, null, null); return true; } catch (Exception ex)') && !/\breturn;/.test(body),
    guards: body.includes('if (friend == null || friend.bot || friend.type != FriendType.Normal || !friend.approved || friend.state != FriendState.Approved)') && body.includes('if (!friend.walletAddress.ToString().Equals(addr, StringComparison.Ordinal))') && body.includes('if (_amount == 0 || _amount < (long)0)') && body.includes('if (amount_split.Length > 2)'),
    alerts: refused.length === 7 && refused.slice(1).every((t) => t.includes('page.displaySpixiAlert(')),
    before: ['walletAddress.ToString().Equals', '_amount < (long)0', 'amount_split.Length > 2'].every((t) => body.indexOf(t) > 0 && body.indexOf(t) < body.indexOf('Node.addMessageWithType(')),
    caps: count(CH, 'caps += ",requestAnswer";') === 1 && count(CD, '+ ",requestAnswer");') === 1 && !HM.includes('requestAnswer'),
    calls: count(CH, 'SPayments.handleSendRequest(this, friend,') === 1 && count(CD, 'SPayments.handleSendRequest(this, friend,') === 1 && count(HM, 'if (!SPayments.sendRequest(this, contact, request)) { return; }') === 1,
    one: count(SP + CH + CD + HM, 'transactionRequest(') === 1 && count(SP + CH + CD + HM, 'FriendMessageType.requestFunds, friend.walletAddress') === 1,
    log: !/ex\.Message|\+ ex\)/.test(body) && body.includes('(known: " + (friend != null) + ", approved: " + friend?.approved + ", state: " + friend?.state + ", type: " + friend?.type + ", bot: " + friend?.bot + ")"'),
  });
}
