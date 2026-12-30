/* ==== revfix13 a-cs (P179) — the answer to a payment request is kept; the words after a throw in a send
 * SOURCE TEXT, comment-stripped. The rule ArrivalGuard.change runs in the C# harness (scripts/csh/RevFix13Tests.cs); the whole path with the real Core and the real SPayments.cs runs by
 * hand (pay-run.mjs beside this file). This module holds the call sites that the cloud gates cannot compile:
 *   r1 mark   — one home for the answer (answerRequest): the mark by ArrivalGuard.change on channel 0, then the card, then the message; nothing else in SPayments writes a row.
 *   r2 again  — after the native confirm the request is looked up in the list that Core holds now (in the whole chat when a load left it out); no wait stands between that look and the send.
 *   r3 words  — both callers say from which point the payment can be out, directly before the one send, and take the words after a throw from textAfterThrow; a request takes the payment
 *               that Core queued in this send as its answer.
 *   r4 texts  — the 14 language files hold the page's own sendNoAnswer text under wallet-send-noanswer-text, one time.
 *   r5 asker  — the asker's side notes the answer before it asks for the write.
 *   r7 rule   — ArrivalGuard.change and openRow hold their steps in this order: the look under the list's lock, the change, the note, the write, the look again (what no run can show: a lock, an order).
 *   r6 card   — the answer goes to the card again behind a page of older rows in flight, or behind its rows that are queued.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name or a second partial is not seen.
 * Deliberate breaks (#802): scripts/pins-revfix13/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim(), raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => norm(stripCode(raw(f)));
  const count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j).trim(); };
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ revfix13 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const SP = rd('Spixi/Utils/SPayments.cs'), CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), ST = rd('Spixi/Network/StreamProcessor.cs');
  const sign = cut(SP, 'public static async void handleSignSend(', 'private static string textAfterThrow('), pay = cut(SP, 'public static async void handlePayRequest(', 'public static void declineRequest('),
    decline = cut(SP, 'public static void declineRequest(', 'public static async Task<bool> confirmTip('), answer = cut(SP, 'private static void answerRequest(', 'public static async void handlePayRequest(');

  const CHANGE = 'CoreMessageWriter.arrivals.change(friend.walletAddress.ToString(), 0, id, () => rowsWith(friend, id), isOpenRequest, m => m.message = ":" + (payment == null ? ":" + m.message : txid), CoreMessageWriter.nowMs, CoreMessageWriter.instance)';
  row('r1', 'the mark, the card and the message of an answer have one home, and the mark is made by ArrivalGuard.change', {
    change: count(answer, CHANGE) === 1 && answer.indexOf(CHANGE) < answer.indexOf('page.updateRequestFundsStatus(') && answer.indexOf('page.updateRequestFundsStatus(') < answer.indexOf('CoreStreamProcessor.sendMessage('),
    openRow: SP.includes('private static bool isOpenRequest(FriendMessage m) => m.type == FriendMessageType.requestFunds && !m.localSender && !m.message.StartsWith(":") && m.message != "";'),
    oneHome: count(SP, '.message = ') === 1 && !SP.includes('requestWriteMessages') && count(SP, 'updateRequestFundsStatus(') === 1 && count(SP, 'requestFundsResponse') === 1,
    callers: count(SP, 'answerRequest(') === 4 && count(pay, 'answerRequest(page, friend, requestMsg.id, transaction);') === 1 && count(decline, 'answerRequest(page, friend, requestMsg.id, null);') === 1,
  });

  const LOOK = 'if (CoreMessageWriter.arrivals.openRow(rowsWith(friend, requestMsg.id), requestMsg.id, isOpenRequest) == null) { Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "gone", ""); return; }', SEND = 'Node.sendTransactionFrom(from, to, amount, null);';
  const between = cut(pay, LOOK, SEND);
  const rows = cut(SP, 'private static List<FriendMessage>? rowsWith(', 'private static void answerRequest('), order = ['friend.getMessages(0);', 'beforeReread(address, 0, ', 'friend.getMessages(0, int.MaxValue);', 'afterReread(address, 0, rows, '].map((x) => rows.indexOf(x));
  row('r2', 'after the native confirm the request is looked up again, and a request with an answer is not paid; a row that a load left out is read from the file', {
    deeper: order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])) && count(SP, 'rowsWith(') === 3,
    after: pay.indexOf('await confirmAndAuth(') > 0 && pay.indexOf('await confirmAndAuth(') < pay.indexOf(LOOK), noWait: between !== '' && !/\bawait\b/.test(between),
  });

  row('r3', 'after a throw in a send the user is told to look in the wallet; before the send the texts are the old ones', {
    words: SP.includes('private static string textAfterThrow(bool sendBegan) => sendBegan ? SpixiLocalization._SL("wallet-send-noanswer-text") : "";') && count(SP, 'textAfterThrow(') === 3,
    wallet: count(SP, 'sendBegan = true;') === 1 && sign.includes('sendBegan = true; Transaction transaction = ' + SEND) && sign.includes('bool sendBegan = false; try {') && sign.includes('"signSendResult", "fail", textAfterThrow(sendBegan)'),
    request: count(pay, 'before = queuedPayments();') === 1 && pay.includes('before = queuedPayments(); Transaction transaction = ' + SEND) && pay.includes('List<PendingTransaction>? before = null; try {') && pay.includes('"payRequestResult", msgIdHex, "fail", textAfterThrow(before != null)'),
    known: pay.includes('Transaction? queued = before == null ? null : queuedPayments().Except(before).Select(p => p.transaction) .FirstOrDefault(tx => tx.toList.TryGetValue(friend.walletAddress, out var entry) && entry.amount == amount); if (queued != null) { answerRequest(page, friend, requestMsg!.id, queued); }')
      && pay.indexOf('Transaction? queued =') > pay.indexOf('catch (Exception ex)') && pay.indexOf('Transaction? queued =') < pay.indexOf('textAfterThrow('),
    oneSend: count(sign, SEND) === 1 && count(pay, SEND) === 1 && count(SP, 'sendTransactionFrom(') === 2 && !SP.includes('addTransaction('),
  });

  const langs = readdirSync(join(root, 'Spixi/Resources/Raw/lang')).filter((f) => /^[a-z]{2}-[a-z]{2}\.txt$/.test(f)).map((f) => f.slice(0, 5)), wrong = langs.filter((l) => {
    const line = raw('Spixi/Resources/Raw/lang/' + l + '.txt').split('\n').filter((x) => /^wallet-send-noanswer-text\s*=/.test(x)), page = /^ {2}sendNoAnswer: "([^"\\]+)",$/m.exec(raw('src/strings/' + l + '.js'));
    return line.length !== 1 || !page || line[0].trim() !== 'wallet-send-noanswer-text = ' + page[1];
  });
  row('r4', 'the app and the page say it with the same words, in 14 languages' + (wrong.length ? ' ' + JSON.stringify(wrong) : ''), { fourteen: langs.length === 14, same: wrong.length === 0 });

  const asker = cut(ST, 'case SpixiMessageCode.requestFundsResponse:', 'case SpixiMessageCode.fileHeader:'), NOTE = 'CoreMessageWriter.arrivals.note(friend.walletAddress.ToString(), 0, msg, CoreMessageWriter.nowMs(), true);';
  row('r5', "the asker's side notes the answer before the write", { noted: count(asker, NOTE + ' IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, 0);') === 1 && asker.indexOf(NOTE) > asker.indexOf('if (msg == null)') });

  const AG = rd('Spixi/Utils/ArrivalGuard.cs');
  row('r7', 'the steps of the rule stand in their order, and the look holds the lock of the list', {
    change: AG.includes('TMsg? noted = null; List<TMsg>? written = null; while (true) { List<TMsg>? rows = list(); TMsg? row = openRow(rows, id, m => true); if (row == null) return noted != null; if (open(row)) { set(row); note(address, channel, row, nowMs(), isUpdate: true); noted = row; } else if (ReferenceEquals(rows, written) || !ReferenceEquals(row, noted)) return noted != null; else markDirty(address, channel); beforeReread(address, channel, writer); written = rows; } }'),
    look: AG.includes('if (list == null) return null; lock (list) { return list.Find(m => sameId(idOf(m), id) && open(m)); }'),
  });

  row('r6', 'the card gets the answer again behind a page of older rows in flight', {
    late: count(CH, 'public void updateRequestFundsStatus(byte[] msg_id, byte[]? txid, string status) { if (HistcsFlags.LoadMoreOffUi && olderBusy.held) olderLatePushes.Enqueue(() => updateRequestFundsStatus(msg_id, txid, status)); else if (HistcsFlags.LoadMoreOffUi && Volatile.Read(ref olderPostsPending) > 0) olderPostBehind(() => updateRequestFundsStatus(msg_id, txid, status));') === 1,
  });
}
