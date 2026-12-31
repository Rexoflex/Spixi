using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System.Linq;

namespace SPIXI
{
    /** The amount and the fee that the app shows for a payment: in the wallet list, the details, the payment cards of a chat,
     *  the chat info and the question of a tip. For display only: nothing here is signed or sent.
     *  A payment has one output for each receiver, the receivers first (Node.prepareTransactionFrom, MiniAppActionHandler.processSendPayment),
     *  and behind them one output for each relay node that passes it on. `Transaction.amount` is the sum of all outputs. */
    public static class PaymentAmounts
    {
        // The most relay outputs that the app adds: two for its own payments, three for the ones of a mini app.
        private const int MaxRelays = 3;

        /** A payment of this wallet (`sent`): the amount is what all receivers get together, the fee is everything else that the
         *  wallet pays, so the two are always `tx.amount + tx.fee`. A payment to this wallet: the amount is what this wallet gets,
         *  with no fee, because the other side pays it. */
        public static (IxiNumber amount, IxiNumber fee) of(Transaction tx, bool sent)
        {
            IxiNumber amount = 0;
            IxiNumber fee = 0;
            if (!sent)
            {
                foreach (var entry in tx.toList.Where(x => isMine(x.Key)))
                {
                    amount += entry.Value.amount;
                }
                return (amount, fee);
            }
            fee += tx.fee;
            int index = 0;
            foreach (var entry in tx.toList)
            {
                if (isRelay(tx, index++, entry.Key, entry.Value))
                {
                    fee += entry.Value.amount;
                }
                else
                {
                    amount += entry.Value.amount;
                }
            }
            return (amount, fee);
        }

        /** What one person gets of a payment of this wallet: his own output, which differs from the amount of `of` when the payment
         *  has several receivers. */
        public static IxiNumber sentTo(Transaction tx, Address person)
        {
            return tx.toList.TryGetValue(person, out var entry) ? entry.amount : of(tx, true).amount;
        }

        /** The fee as text for a page, with no zeros at its end; "" = there is no fee to show. */
        public static string feeText(IxiNumber fee)
        {
            return fee > 0 ? fee.ToString().TrimEnd('0').TrimEnd('.') : "";
        }

        /** An output is a relay fee only when everything about it says so: a normal payment, not the first output, one of the last
         *  three, exactly the sum that a relay gets, no tag and no data, and neither an own address nor the one of a contact. In each
         *  other case it counts as sent to a person. The transaction does not name its relays: a last receiver who is no contact and
         *  gets exactly that sum cannot be told from a relay. */
        private static bool isRelay(Transaction tx, int index, Address address, Transaction.ToEntry entry)
        {
            IxiNumber relayFee = tx.fee > ConsensusConfig.transactionDustLimit ? tx.fee : ConsensusConfig.transactionDustLimit;
            return tx.type == (int)Transaction.Type.Normal
                && index > 0 && index >= tx.toList.Count - MaxRelays
                && entry.amount == relayFee
                && entry.data == null && entry.dataChecksum == null
                && !isMine(address) && !isContact(address);
        }

        private static bool isContact(Address address)
        {
            lock (FriendList.friends)   // the list changes on other threads, and the lookup walks it
            {
                return FriendList.getFriend(address) != null;
            }
        }

        private static bool isMine(Address address)
        {
            return IxianHandler.getWalletStorage().isMyAddress(address);
        }
    }
}
