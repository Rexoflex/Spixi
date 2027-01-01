/* ==== feefix b — the C# places that show a payment ask ONE rule (PaymentAmounts.of; its tests: scripts/csh/PaymentAmountsTests.cs) ====
 *   F1  each place asks it, with the right direction, and no page shows the sum of the outputs or adds outputs by itself.
 *   F2  the wallet push ends with the address of the other side and the fee; the details page gives the same two.
 *   F3  the time of the start block stands beside the height that Node.start uses, belongs to that height, and reaches the page.
 * LIMITS: it reads the text of the C# (comments out, white space collapsed); a sum with other names is not seen. DELIBERATE BREAKS:
 * scripts/pins-feefix/breaks.mjs. */
export default async function ({ ok, root, stripCode, readFileSync, readdirSync, join }) {
  const row = (id, what, bad) => ok(bad.length === 0, 'feefix (' + id + '): ' + what + ' — ' + JSON.stringify(bad));
  const code = (f) => stripCode(readFileSync(join(root, f), 'utf8')).replace(/\s+/g, ' ');
  const red = (o) => Object.keys(o).filter((k) => !o[k]), n = (t, x) => t.split(x).length - 1;
  const home = code('Spixi/Pages/Home/HomePage.xaml.cs'), chat = code('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), info = code('Spixi/Pages/Contacts/ContactDetails.xaml.cs');
  const paid = code('Spixi/Pages/Wallet/WalletSentPage.xaml.cs'), node = code('Spixi/Meta/Node.cs');
  const pages = [], walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const f = d + '/' + e.name; if (e.isDirectory()) walk(f); else if (e.name.endsWith('.cs')) pages.push([f, code(f)]); } };
  walk('Spixi/Pages');
  row('F1', 'each place that shows a payment asks the one rule', [...red({
    list: n(home, 'PaymentAmounts.of(') === 1 && home.includes('bool sent = IxianHandler.getWalletStorage().isMyAddress(tx.pubKey);') && home.includes('var shown = PaymentAmounts.of(tx, sent);'),
    requestCard: n(chat, 'amount = PaymentAmounts.of(transaction, !message.localSender).amount.ToString();') === 1,
    paymentCard: n(chat, 'amount = PaymentAmounts.of(transaction, message.localSender).amount.ToString();') === 1,
    tip: chat.includes('var shownForTip = PaymentAmounts.of(tx, true);') && chat.includes('SPayments.confirmTip(this, tipPayee, shownForTip.amount, shownForTip.fee)') && chat.includes('"tip:" + shownForTip.amount.ToString()') && n(chat, 'PaymentAmounts.of(') === 3,
    contact: info.includes('IxiNumber amount = outgoing ? PaymentAmounts.sentTo(transaction, friend.walletAddress) : PaymentAmounts.of(transaction, false).amount;'),
    details: n(paid, 'PaymentAmounts.of(') === 1 && paid.includes('var shown = PaymentAmounts.of(ctransaction, sent);'),
  }), ...pages.filter(([, t]) => /\b(?:c?transaction|tx|txForTip)\.amount\.ToString|entry\.Value\.amount|toList\.TakeLast|calculateReceivedAmount/i.test(t)).map(([f]) => f)]);
  row('F2', 'the address of the other side and the fee go with the payment', red({
    other: home.includes('Address other = sent ? tx.toList.First().Key : tx.pubKey; string address = other.ToString(); string tx_text = FriendList.getFriend(other)?.nickname ?? address;'),
    push: n(home, '"addPaymentActivity", tx.getTxIdString(), sent ? "0" : "1", tx_text, time, amount_string, fiat_amount_string, confirmed, address, PaymentAmounts.feeText(shown.fee));') === 1,
    filter: home.includes('if (transactionFilter == (sent ? 2 : 1)) { return; }'),
    details: paid.includes('Address other = sent ? ctransaction.toList.First().Key : ctransaction.pubKey;') && paid.includes('"setData", shown.amount.ToString(), PaymentAmounts.feeText(shown.fee), time,')
      && paid.includes('"addEntry", other.ToString(), username, user_avatar, Utils.amountToHumanFormatString(shown.amount), Utils.amountToHumanFormatString(shown.amount * Node.fiatPrice), time, sent ? "send" : "receive", confirmed);')
      && paid.includes('if (!sent) { Utils.sendUiCommand(this, "setReceivedMode"); }'),
  }));
  row('F3', 'the time of the start block belongs to the height of the start', red({
    one: /public static long startBlockTime => IxianHandler\.networkType == NetworkType\.main && CoreConfig\.bakedBlockHeight == \d+ \? \d{10} : 0;/.test(node) && n(node, 'startBlockTime') === 1,
    height: node.includes('block_height = CoreConfig.bakedBlockHeight;'),
    push: home.includes('walletCreatedHere ? "1" : "0", Node.startBlockTime.ToString());'),
  }));
}
