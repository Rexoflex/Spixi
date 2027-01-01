// PaymentAmounts.of (Spixi/Utils/PaymentAmounts.cs), EXECUTED: the amount and the fee that the app shows for a payment. The outputs stand in
// the order of Node.prepareTransactionFrom and MiniAppActionHandler.processSendPayment: the receivers, then the relay nodes.
// DELIBERATE BREAKS: scripts/pins-feefix/breaks.mjs.
using System;
using System.Collections.Generic;
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

namespace IXICore
{
    public partial class Transaction   // the fields that PaymentAmounts reads (Core Transaction/Transaction.cs)
    {
        public class ToEntry { public IxiNumber amount = 0; public byte[]? data, dataChecksum; }
        public enum Type : int { Normal = 0, RegName = 4 }
        public int type;
        public IxiNumber fee = 0;
        public IDictionary<Address, ToEntry> toList = new Dictionary<Address, ToEntry>();   // it keeps the order of the outputs, as the one of Core
    }
}
namespace IXICore.Meta
{
    public static class ConsensusConfig { public static readonly IxiNumber transactionDustLimit = new IxiNumber("0.01000000"); }
}

[TestClass]
public class PaymentAmountsTests
{
    private const string Me = "Me", Friend = "Mia";

    /** `outputs` = "address amount" with an optional third word "tag". */
    private static Transaction tx(string fee, params string[] outputs)
    {
        var t = new Transaction { fee = new IxiNumber(fee) };
        foreach (string o in outputs)
        {
            string[] p = o.Split(' ');
            t.toList.Add(new Address(p[0]), new Transaction.ToEntry { amount = new IxiNumber(p[1]), dataChecksum = p.Length > 2 ? new byte[] { 1 } : null });
        }
        return t;
    }

    /** `run` with the wallet of Me and one contact. */
    private static void asMe(Action run)
    {
        var wallet = IxianHandler.wallet;
        var lookup = FriendList.lookup;
        try
        {
            IxianHandler.wallet = new WalletStorage(new Address(Me));
            FriendList.lookup = a => a.ToString() == Friend ? new Friend() : null;
            run();
        }
        finally { IxianHandler.wallet = wallet; FriendList.lookup = lookup; }
    }

    private static void shows(Transaction t, bool sent, string amount, string fee, string why)
    {
        asMe(() =>
        {
            var got = PaymentAmounts.of(t, sent);
            Assert.AreEqual(amount + " · " + fee, got.amount.ToString() + " · " + got.fee.ToString(), why);
            if (sent)
            {
                IxiNumber paid = t.fee;
                foreach (var e in t.toList.Values) paid += e.amount;
                Assert.AreEqual(paid.ToString(), (got.amount + got.fee).ToString(), "the two together are what the wallet pays: " + why);
            }
        });
    }

    [TestMethod] public void a_sent_payment_shows_what_the_receiver_gets_with_0_1_and_2_relays()
    {
        shows(tx("0.01", "Bob 1"), true, "1.00000000", "0.01000000", "no relay");
        shows(tx("0.01", "Bob 1", "R1 0.01"), true, "1.00000000", "0.02000000", "one relay");
        shows(tx("0.01", "Bob 1", "R1 0.01", "R2 0.01"), true, "1.00000000", "0.03000000", "two relays");
        shows(tx("0.01", Friend + " 1", "R1 0.01", "R2 0.01"), true, "1.00000000", "0.03000000", "to a contact");
    }

    [TestMethod] public void a_payment_of_exactly_a_relay_fee_is_still_the_receivers()
    {
        shows(tx("0.01", "Bob 0.01"), true, "0.01000000", "0.01000000", "no relay");
        shows(tx("0.01", "Bob 0.01", "R1 0.01", "R2 0.01"), true, "0.01000000", "0.03000000", "two relays");
    }

    [TestMethod] public void a_receiver_who_is_a_relay_node_too_is_the_receiver()
    {
        // prepareTransactionFrom leaves this node out of its relays: one output for it, the first one
        shows(tx("0.01", "R1 1", "R2 0.01"), true, "1.00000000", "0.02000000", "the receiver is the relay R1");
    }

    [TestMethod] public void the_payment_of_a_mini_app_has_up_to_three_relays()
    {
        shows(tx("0.01", "Bob 5", "R1 0.01", "R2 0.01", "R3 0.01"), true, "5.00000000", "0.04000000", "one receiver");
        shows(tx("0.015", "Bob 5", "Leo 2", "R1 0.015", "R2 0.015", "R3 0.015"), true, "7.00000000", "0.06000000", "a relay gets the fee when it is more than 0.01");
    }

    [TestMethod] public void a_relay_gets_a_hundredth_when_the_fee_is_less()
    {
        shows(tx("0.005", "Bob 5", "R1 0.01"), true, "5.00000000", "0.01500000", "as prepareTransactionFrom pays it");
    }

    [TestMethod] public void one_person_of_several_receivers_sees_his_own_part()
    {
        var t = tx("0.01", "Bob 5", "Leo 2", "R1 0.01");
        Address of(string who) { foreach (var a in t.toList.Keys) if (a.ToString() == who) return a; return new Address(who); }
        asMe(() =>
        {
            Assert.AreEqual("2.00000000", PaymentAmounts.sentTo(t, of("Leo")).ToString());
            Assert.AreEqual("5.00000000", PaymentAmounts.sentTo(t, of("Bob")).ToString());
            Assert.AreEqual("7.00000000", PaymentAmounts.sentTo(t, of("Ana")).ToString(), "a person who is not in the payment: the amount of all receivers");
        });
    }

    [TestMethod] public void several_receivers_count_together()
    {
        shows(tx("0.01", "Bob 5", "Leo 2", "Ana 3"), true, "10.00000000", "0.01000000", "no relay");
        shows(tx("0.01", "Bob 5", "Leo 2", "R1 0.01", "R2 0.01"), true, "7.00000000", "0.03000000", "two relays");
        shows(tx("0.01", "Bob 5", "Leo 0.01", "R1 0.01", "R2 0.01", "R3 0.01"), true, "5.01000000", "0.04000000", "a receiver before the last three is no relay");
        shows(tx("0.01", "Bob 5", Friend + " 0.01"), true, "5.01000000", "0.01000000", "a contact is no relay");
        shows(tx("0.01", "Bob 5", Me + " 0.01"), true, "5.01000000", "0.01000000", "an own address is no relay");
        shows(tx("0.01", "Bob 5", "Leo 0.01 tag"), true, "5.01000000", "0.01000000", "an output with a tag is no relay");
        // the limit that the function names: nothing in the payment tells this receiver from a relay
        shows(tx("0.01", "Bob 5", "Leo 0.01"), true, "5.00000000", "0.02000000", "a last receiver with exactly the relay sum");
    }

    [TestMethod] public void a_name_that_is_registered_has_no_relays()
    {
        var t = tx("0.01", "Pool 500", "App 0.01");
        t.type = (int)Transaction.Type.RegName;
        shows(t, true, "500.01000000", "0.01000000", "the second output pays the app");
    }

    [TestMethod] public void a_received_payment_shows_what_came_to_this_wallet_and_no_fee()
    {
        shows(tx("0.01", Me + " 0.01", "R1 0.01", "R2 0.01"), false, "0.01000000", "0.00000000", "one receiver");
        shows(tx("0.01", "Bob 5", Me + " 2", "R1 0.01"), false, "2.00000000", "0.00000000", "one of two receivers");
        shows(tx("0.01", "Bob 5", "R1 0.01"), false, "0.00000000", "0.00000000", "a payment that this wallet did not get");
    }

    [TestMethod] public void a_tip_shows_what_was_typed_and_its_mark_fits()
    {
        shows(tx("0.01", "Ana 1.5 tag", "R1 0.01", "R2 0.01"), true, "1.50000000", "0.03000000", "a tip with two relays");
        Assert.IsTrue(("tip:" + new IxiNumber("99999999999.99999999").ToString()).Length <= 32, "Core refuses a reaction text over 32 characters");
    }

    [TestMethod] public void the_fee_as_text_has_no_zeros_at_its_end_and_none_is_empty()
    {
        Assert.AreEqual("0.03", PaymentAmounts.feeText(new IxiNumber("0.03")));
        Assert.AreEqual("0.015", PaymentAmounts.feeText(new IxiNumber("0.015")));
        Assert.AreEqual("10", PaymentAmounts.feeText(new IxiNumber("10")));
        Assert.AreEqual("", PaymentAmounts.feeText(new IxiNumber("0")));
    }
}
