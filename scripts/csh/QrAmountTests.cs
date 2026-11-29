// The amount of a scanned payment QR under the switch Fixb6Flags.QrAmountStrict (contract-fixb6 § 3b, packet P127) —
// EXECUTED: the REAL Spixi/Utils/QrAmountRule.cs (isStrictAmount, strictScanPayload, Refused) and, in one test, the REAL
// Fixb6Flags.read() over the stubbed Preferences.
// Shown here: the grammar (ASCII digits, 1–15 integer digits with no leading zero but the single "0", optionally '.' and
// 1–8 digits; every other text refused, nothing repaired); both switch states of the step that runs before
// Utils.safeScanPayload — OFF gives back the SAME string object for every payload, ON gives back the same object or
// `<addr>:send:0.` and never a third text — over the payloads of smoke GATE 30 and a generated set.
// NOT shown: Utils.safeScanPayload / isPlainAmount (Utils.cs is MAUI-bound; smoke GATE 30 executes that pair, and
// scripts/pins-fixb6/a-qr-amount executes it AFTER this rule, both cut from the source text); the two call lines of
// HomePage.xaml.cs (uncompiled here; the same pin holds their text); the shell (the same pin, on the built page).
// The expected values are written out per row, not computed by the rule's own expression. loosePlain below is the test's
// own statement of what Utils.isPlainAmount accepts (digits, at most one '.', a digit, at most 32 chars).
// DELIBERATE BREAKS (one mutation each in a full copy, then node scripts/run-csh.mjs; the red tests in brackets, as observed):
//   c1 isStrictAmount `ints > MaxIntDigits` → `ints > MaxIntDigits + 1` [every_other_text_is_refused, the_integer_cap_is_15_digits,
//      on_gate30_payloads]
//   c2 isStrictAmount `decs > MaxDecimals` → `decs > MaxDecimals + 1` [every_other_text_is_refused, the_decimal_cap_is_8_digits,
//      on_gate30_payloads]
//   c3 isStrictAmount `amount[i] > '9'` → `amount[i] > 'z'` [every_other_text_is_refused, on_gate30_payloads,
//      on_is_the_payload_or_the_refused_text, the_flag_feeds_the_rule]
//   c4 strictScanPayload `if (!strict ||` → `if (strict ||` [off_gives_back_the_payload_itself, on_gate30_payloads,
//      on_is_the_payload_or_the_refused_text, the_flag_feeds_the_rule]
//   c5 Refused `"0."` → `"0"` [the_refused_text_is_refused_and_zero, on_gate30_payloads, on_is_the_payload_or_the_refused_text,
//      the_flag_feeds_the_rule]
//   c6 isStrictAmount `(ints > 1 && amount[0] == '0')` → `(ints > 2 && amount[0] == '0')` [every_other_text_is_refused,
//      on_is_the_payload_or_the_refused_text]
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class QrAmountTests
{
    private const string A = "MEET4Zq9xKfbeaJyPRRnBBWDCDwsN1rMkHfmS4pWn4B6sg";
    private const string R = A + ":send:0.";

    private static readonly string[] Plain =
    {
        "0", "5", "10", "12.5", "12.50", "0.5", "0.0", "100.0", "0.00000001", "0.0000001", "1.12345678",
        "999999999999999", "999999999999999.99999999", "123456789012345",
    };

    private static readonly string?[] NotPlain =
    {
        null, "", " ", ".", "0.", "5.", ".5", "007", "00", "00.5", "01", "1e5", "1E5", "5e", "-5", "+5", "- 5", "5 IXI", "5IXI", " 5", "5 ",
        "\t5", "5\n", "5\r\n", "1,5", "1,000.5", "1 000", "1_000", "1'000", "0x10", "5.5.5", "1..5", "5:1", "1:extra", "NaN", "Infinity",
        "１２", "１", "٣", "5٣", "1 5", "1 5", "1​", "‎5", "½", "1.5\u0000",
        "1234567890123456", "0000000000000001", "999999999999999999999999999999", "1.123456789", "0.000000000", "0.123456789012",
    };

    private static bool loosePlain(string s)
    {
        return s.Length > 0 && s.Length <= 32 && s.All(c => (c >= '0' && c <= '9') || c == '.') && s.Count(c => c == '.') <= 1 && s.Any(c => c != '.');
    }

    [TestMethod]
    public void plain_amounts_are_taken()
    {
        foreach (string s in Plain) Assert.IsTrue(QrAmountRule.isStrictAmount(s), "refused a plain amount: " + s);
    }

    [TestMethod]
    public void every_other_text_is_refused()
    {
        foreach (string? s in NotPlain) Assert.IsFalse(QrAmountRule.isStrictAmount(s!), "took a text that is not a plain amount: [" + s + "]");
    }

    [TestMethod]
    public void the_integer_cap_is_15_digits()
    {
        Assert.AreEqual(15, QrAmountRule.MaxIntDigits);
        Assert.IsTrue(QrAmountRule.isStrictAmount(new string('9', 15)), "15 digits");
        Assert.IsFalse(QrAmountRule.isStrictAmount(new string('9', 16)), "16 digits");
        Assert.IsTrue(QrAmountRule.isStrictAmount(new string('9', 15) + ".5"), "15 digits and a decimal");
        Assert.IsFalse(QrAmountRule.isStrictAmount("1" + new string('0', 15) + ".5"), "16 digits and a decimal");
    }

    [TestMethod]
    public void the_decimal_cap_is_8_digits()
    {
        Assert.AreEqual(8, QrAmountRule.MaxDecimals);
        Assert.IsTrue(QrAmountRule.isStrictAmount("1." + new string('1', 8)), "8 decimals");
        Assert.IsFalse(QrAmountRule.isStrictAmount("1." + new string('1', 9)), "9 decimals");
        Assert.IsFalse(QrAmountRule.isStrictAmount("1."), "a dot and no decimal");
    }

    [TestMethod]
    public void the_refused_text_is_refused_and_zero()
    {
        Assert.AreEqual("0.", QrAmountRule.Refused);
        Assert.IsFalse(QrAmountRule.isStrictAmount(QrAmountRule.Refused), "the rule must refuse its own refused text");
        Assert.IsTrue(loosePlain(QrAmountRule.Refused), "Utils.safeScanPayload must forward it");
        Assert.IsTrue(QrAmountRule.Refused.All(c => c == '0' || c == '.'), "its value is zero for every reader");
    }

    /** The payloads of smoke GATE 30, and some more. */
    private static readonly string?[] Payloads =
    {
        A, A + ":ixi", A + ":send:12.50", A + ":send:0.0000001", A + ":send:007", A + ":send:+1", A + ":send:-1", A + ":send:1e3",
        A + ":send:1,5", A + ":send:1.2.3", A + ":send:", A + ":send:" + new string('9', 33), A + ":ixi:evil", A + ":javascript:alert(1)",
        A + ":send:1:extra", A + ":garbage", "", null, A + ":send", A + ":SEND:5", A + ":send:5", A + ":send:5 IXI", A + ":send:１２", ":send:5", ":",
    };

    [TestMethod]
    public void off_gives_back_the_payload_itself()
    {
        foreach (string? p in Payloads)
            Assert.IsTrue(ReferenceEquals(p, QrAmountRule.strictScanPayload(p!, false)), "switch OFF changed a payload: [" + p + "]");
    }

    [TestMethod]
    public void on_gate30_payloads()
    {
        var want = new Dictionary<string, string>
        {
            { A, A }, { A + ":ixi", A + ":ixi" }, { A + ":send:12.50", A + ":send:12.50" }, { A + ":send:0.0000001", A + ":send:0.0000001" },
            { A + ":send:5", A + ":send:5" }, { ":send:5", ":send:5" },
            { A + ":send:007", R }, { A + ":send:+1", R }, { A + ":send:-1", R }, { A + ":send:1e3", R }, { A + ":send:1,5", R },
            { A + ":send:1.2.3", R }, { A + ":send:", R }, { A + ":send:" + new string('9', 33), R }, { A + ":send:1:extra", R },
            { A + ":send:5 IXI", R }, { A + ":send:１２", R }, { A + ":send:1.123456789", R }, { A + ":send:" + new string('9', 16), R },
            { A + ":send:0.", R },
            { A + ":ixi:evil", A + ":ixi:evil" }, { A + ":javascript:alert(1)", A + ":javascript:alert(1)" }, { A + ":garbage", A + ":garbage" },
            { A + ":send", A + ":send" }, { A + ":SEND:5", A + ":SEND:5" }, { ":", ":" }, { "", "" },
        };
        foreach (var kv in want) Assert.AreEqual(kv.Value, QrAmountRule.strictScanPayload(kv.Key, true), "payload [" + kv.Key + "]");
        Assert.IsTrue(QrAmountRule.strictScanPayload(null!, true) == null, "null stays null");
    }

    [TestMethod]
    public void on_is_the_payload_or_the_refused_text()
    {
        string[] bits = { "0", "1", "5", "9", ".", ",", "-", "+", "e", " ", ":", "send:", "ixi", "１", "x", "00", "12.5", "\n" };
        uint seed = 20261128;
        int same = 0, refused = 0;
        for (int n = 0; n < 4000; n++)
        {
            string tail = "";
            seed = seed * 1664525 + 1013904223;
            int len = (int)(seed >> 28);
            for (int k = 0; k < len; k++) { seed = seed * 1664525 + 1013904223; tail += bits[(seed >> 16) % bits.Length]; }
            string p = (n % 5 == 0 ? A + ":send:" : A + ":") + tail;
            string got = QrAmountRule.strictScanPayload(p, true);
            string amount = p.StartsWith(A + ":send:", StringComparison.Ordinal) ? p.Substring((A + ":send:").Length) : null!;
            bool plain = amount != null && Plain.Contains(amount) || amount != null && System.Text.RegularExpressions.Regex.IsMatch(amount, "\\A(?:0|[1-9][0-9]{0,14})(?:\\.[0-9]{1,8})?\\z");
            if (amount == null || plain) { Assert.IsTrue(ReferenceEquals(p, got), "a payload with no refused amount changed: [" + p + "]"); same++; }
            else { Assert.AreEqual(R, got, "a refused amount was not replaced by the fixed text: [" + p + "]"); refused++; }
        }
        Assert.IsTrue(same > 500 && refused > 500, "the generated set holds both classes: " + same + " / " + refused);
    }

    [TestMethod]
    public void the_flag_feeds_the_rule()
    {
        var p = Preferences.Default;
        var found = new Dictionary<string, string>(p.d);
        try
        {
            p.d.Clear();
            Assert.AreEqual(R, QrAmountRule.strictScanPayload(A + ":send:1e3", (Fixb6Flags.read() & 1) != 0), "absent = ON");
            p.Set("devMode", true);
            p.Set(Fixb6Flags.QrAmountStrictKey, 0);
            Assert.AreEqual(A + ":send:1e3", QrAmountRule.strictScanPayload(A + ":send:1e3", (Fixb6Flags.read() & 1) != 0), "a stored 0 in dev mode = OFF");
            p.Set("devMode", false);
            Assert.AreEqual(R, QrAmountRule.strictScanPayload(A + ":send:1e3", (Fixb6Flags.read() & 1) != 0), "a stored 0 outside dev mode = ON");
        }
        finally
        {
            p.d.Clear();
            foreach (var kv in found) p.d[kv.Key] = kv.Value;
        }
    }
}
