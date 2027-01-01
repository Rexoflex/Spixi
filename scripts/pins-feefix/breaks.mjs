/* The deliberate breaks of the pins of this folder and of PaymentAmountsTests: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-feefix/breaks.mjs [<break id> …]
 * One temp copy of the tree; a CONTROL first (0 red); then per break ONE change (each `find` stands exactly once), the pages built, the run, the file put back. PASS = the red rows are exactly the planned ones. A
 * regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOME = 'src/shells/home.html', RULE = 'Spixi/Utils/PaymentAmounts.cs', PAGE = 'Spixi/Pages/Home/HomePage.xaml.cs', CHAT = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', INFO = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs', PAID = 'Spixi/Pages/Wallet/WalletSentPage.xaml.cs', NODE = 'Spixi/Meta/Node.cs';
const b = (pin) => (id, file, find, to, ...red) => ({ id, pin, file, find, to, red }), a = b('a-wallet'), c = b('b-cs'), r = b('csh');
const ONE = 'one_person_of_several_receivers_sees_his_own_part', LESS = 'a_relay_gets_a_hundredth_when_the_fee_is_less', SENT = 'a_sent_payment_shows_what_the_receiver_gets_with_0_1_and_2_relays', SMALL = 'a_payment_of_exactly_a_relay_fee_is_still_the_receivers', RELAY = 'a_receiver_who_is_a_relay_node_too_is_the_receiver', MINI = 'the_payment_of_a_mini_app_has_up_to_three_relays';
const MANY = 'several_receivers_count_together', NAME = 'a_name_that_is_registered_has_no_relays', GOT = 'a_received_payment_shows_what_came_to_this_wallet_and_no_fee', TIP = 'a_tip_shows_what_was_typed_and_its_mark_fits', TEXT = 'the_fee_as_text_has_no_zeros_at_its_end_and_none_is_empty';
const BREAKS = [
  r('relays-in-the-amount', RULE, 'if (isRelay(tx, index++, entry.Key, entry.Value))', 'if (index++ < 0)', SENT, SMALL, RELAY, MINI, LESS, MANY, TIP, ONE),
  r('the-first-output-too', RULE, '&& index > 0 && index >=', '&& index >=', SMALL),
  r('two-relays-at-most', RULE, 'MaxRelays = 3;', 'MaxRelays = 2;', MINI, MANY),
  r('no-end-to-the-relays', RULE, ' && index >= tx.toList.Count - MaxRelays', '', MANY),
  r('any-sum-is-a-relay', RULE, '                && entry.amount == relayFee\n', '', MANY, ONE),
  r('only-the-small-sum', RULE, 'IxiNumber relayFee = tx.fee > ConsensusConfig.transactionDustLimit ? tx.fee : ', 'IxiNumber relayFee = ', MINI),
  r('only-the-fee', RULE, 'tx.fee > ConsensusConfig.transactionDustLimit ? tx.fee : ConsensusConfig.transactionDustLimit;', 'tx.fee;', LESS),
  r('a-contact-is-a-relay', RULE, ' && !isContact(address)', '', MANY),
  r('an-own-address-is-a-relay', RULE, '&& !isMine(address) && ', '&& ', MANY),
  r('a-tag-is-a-relay', RULE, '                && entry.data == null && entry.dataChecksum == null\n', '', MANY),
  r('a-name-has-relays', RULE, 'return tx.type == (int)Transaction.Type.Normal', 'return tx.type >= 0', NAME),
  r('no-fee-of-the-network', RULE, '            fee += tx.fee;\n', '', SENT, SMALL, RELAY, MINI, LESS, MANY, NAME, TIP),
  r('received-counts-all', RULE, 'tx.toList.Where(x => isMine(x.Key))', 'tx.toList', GOT),
  r('received-has-a-fee', RULE, 'return (amount, fee);\n            }\n            fee', 'return (amount, tx.fee);\n            }\n            fee', GOT),
  r('zeros-in-the-fee', RULE, ".TrimEnd('0').TrimEnd('.')", '', TEXT),
  r('a-round-fee-loses-its-zeros', RULE, ".TrimEnd('0').TrimEnd('.')", ".TrimEnd('0', '.')", TEXT),
  r('a-fee-of-nothing', RULE, 'return fee > 0 ? ', 'return fee >= 0 ? ', TEXT),
  r('the-sum-for-one-person', RULE, 'tx.toList.TryGetValue(person, out var entry) ? entry.amount : of(tx, true).amount', 'of(tx, true).amount', ONE),
  c('the-list', PAGE, 'PaymentAmounts.of(tx, sent);', 'PaymentAmounts.of(tx, true);', 'F1'),
  c('the-request-card', CHAT, 'PaymentAmounts.of(transaction, !message.localSender)', 'PaymentAmounts.of(transaction, message.localSender)', 'F1'),
  c('the-payment-card', CHAT, 'amount = PaymentAmounts.of(transaction, message.localSender).amount.ToString();', 'amount = transaction.amount.ToString();', 'F1'),
  c('the-tip-question', CHAT, 'shownForTip.amount, shownForTip.fee)', 'txForTip.amount, txForTip.fee)', 'F1'),
  c('the-tip-mark', CHAT, '"tip:" + shownForTip.amount.ToString()', '"tip:" + txForTip.amount.ToString()', 'F1'),
  c('the-contact-page', INFO, 'PaymentAmounts.sentTo(transaction, friend.walletAddress)', 'transaction.amount', 'F1'),
  c('the-details', PAID, 'PaymentAmounts.feeText(shown.fee)', 'ctransaction.fee.ToString()', 'F2'),
  c('no-address', PAGE, 'confirmed, address, PaymentAmounts.feeText(shown.fee));', 'confirmed);', 'F2'),
  c('the-filter', PAGE, '(sent ? 2 : 1)', '(sent ? 1 : 2)', 'F2'),
  c('a-day-for-each-height', NODE, ' && CoreConfig.bakedBlockHeight == 5967000 ?', ' ?', 'F3'),
  c('no-time-in-the-push', PAGE, 'walletCreatedHere ? "1" : "0", Node.startBlockTime.ToString());', 'walletCreatedHere ? "1" : "0");', 'F3'),
  a('by-the-name', HOME, '(r.address ? c.address === r.address : !!r.nick && c.name === r.nick)', '(r.nick ? c.name === r.nick : c.address === r.address)', 'W1', 'W2'),
  a('the-first-of-two', HOME, 'return r.address || hits.length === 1 ?', 'return true ?', 'W3'),
  a('the-fee-is-not-masked', HOME, "tx.fee = walletHidden ? '' : r.fee;", 'tx.fee = r.fee;', 'W2'),
  a('the-address-is-not-masked', HOME, "tx.address = walletHidden ? '' : r.address;", 'tx.address = r.address;', 'W2'),
  a('the-name-is-not-masked', HOME, 'tx.name = walletHidden ? WALLET_MASK : r.name;', 'tx.name = r.name;', 'W2'),
  a('a-join-under-the-mask', HOME, 'if (walletHidden || !tx || !tx._raw) return tx;', 'if (!tx || !tx._raw) return tx;', 'W2'),
  a('a-face-under-the-mask', HOME, 'if (walletHidden || !r) return { unknown: true };', 'if (!r) return { unknown: true };', 'W2'),
  a('a-flip-leaves-the-new-rows', HOME, 'walletState.txs.concat(walletIncoming ? walletIncoming.txs : []).forEach(dressTx);', 'walletState.txs.forEach(dressTx);', 'W2'),
  a('no-fee', HOME, "fee: fee ? groupAmountDisplay(fee) + ' IXI' : '',", "fee: '',", 'W1', 'W2', 'W4'),
  a('a-fee-of-its-own', HOME, "fee: fee ? groupAmountDisplay(fee) + ' IXI' : '',", "fee: groupAmountDisplay(fee || '0') + ' IXI',", 'W3', 'W4'),
  a('a-stranger-is-doubted', HOME, 'const txTextUnsure = (r) => !r.sure && ', 'const txTextUnsure = (r) => ', 'W4'),
  a('a-new-contact-is-a-stranger', HOME, 'if (r.address && !(r.sure && r.nick)) return', 'if (r.address) return', 'W4'),
  a('an-underscore', HOME, '/^[A-Za-z0-9]+$/.test(cp)', '/^\\w+$/.test(cp)', 'W5'),
  a('no-start-time', HOME, 'Object.assign(scanProgressState(scanProgress), { since: scanSince });', 'scanProgressState(scanProgress);', 'W6'),
  a('any-text-is-a-time', HOME, "scanSince = /^\\d{1,12}$/.test(String(since)) ? Number(since) : 0;", 'scanSince = Number(since);', 'W6'),
  a('any-tab', HOME, "      if (!['chats', 'wallet', 'apps'].includes(navId)) return;   // no view for it here: the page stays as it is\n", '', 'W7'),
];
const wanted = process.argv.slice(2), list = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (wanted.length && list.length !== wanted.length) { console.error('breaks: an unknown id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'feefix-')), copy = join(top, 'spixi'); process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
mkdirSync(copy);
for (const rel of spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 }).stdout.toString('utf8').split('\0').filter(Boolean)) { if (rel.startsWith('node_modules') || !existsSync(join(tree, rel))) continue; mkdirSync(dirname(join(copy, rel)), { recursive: true }); copyFileSync(join(tree, rel), join(copy, rel)); }
symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules')); symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
const node = (...a) => { const r = spawnSync(process.execPath, a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return { out: String(r.stdout || '') + String(r.stderr || ''), code: r.status }; };
const pinRun = (mod) => { const { out } = node('scripts/run-pins.mjs', '--root', copy, mod); if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('no RESULT line: ' + out.slice(-600)); return out; };
const pins = (mod) => () => [...pinRun('pins-feefix/' + mod).matchAll(/^ {2}✗ feefix \((\w+)\)/gmu)].map((x) => x[1]);
const RUN = {
  'a-wallet': pins('a-wallet'), 'b-cs': pins('b-cs'),
  csh: () => { const { out } = node('scripts/run-csh.mjs'); if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-600)); return [...out.matchAll(/^ {2}✗ (?:\w+\.)?(\w+)/gmu)].map((x) => x[1]); },
};
const build = (file) => { if (!file.startsWith('src/')) return; for (const s of ['build-demo-bundle', 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.code !== 0) throw new Error(s + ': ' + r.out.slice(-300)); } };
const J = (x) => JSON.stringify([...x].sort());
let good = 0, clean = true;
for (const pin of new Set(list.map((b) => b.pin))) { const red = RUN[pin](); if (red.length) clean = false; console.log((red.length ? 'CONTROL FAILED ' : 'CONTROL ') + pin + ' red ' + J(red)); }
for (const b of list) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8'); let line;
  try { let now = text; for (const [find, to] of [[b.find, b.to], ...(b.and ? [b.and] : [])]) { const n = now.split(find).length - 1; if (n !== 1) throw new Error('`find` stands ' + n + ' times'); now = now.split(find).join(to); } writeFileSync(file, now); build(b.file); const red = RUN[b.pin](), pass = J(red) === J(b.red); if (pass) good++; line = (pass ? 'red as planned ' : 'MISMATCH, planned ' + J(b.red) + ', red ') + J(red); } catch (e) { line = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ': ' + line);
}
console.log('\nBREAKS: ' + good + '/' + list.length + (clean ? '' : ' (a control FAILED)')); process.exit(good === list.length && clean ? 0 : 1);
