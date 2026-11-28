using System;

namespace SPIXI
{
    /* The amount of a scanned payment QR (`addr:send:<amount>`), under the switch QrAmountStrict: the amount
     * is taken only when its WHOLE text is a plain amount, and it is then forwarded character for character. Any other
     * amount text is replaced by the fixed text Refused, so the send page opens with no amount and says why. Nothing here
     * repairs a number: no digit is cut, added or moved.
     * Plain = ASCII digits only: 1 to MaxIntDigits integer digits (the keypad's cap) with no leading zero except the single
     * "0", then optionally '.' and 1 to MaxDecimals digits. The same rule as foreignAmount in src/components/money.js.
     * Refused is a text that Utils.safeScanPayload forwards and that this rule refuses, and its value is zero for every
     * reader, so the shell needs no second marker: it applies the same rule and finds no amount.
     * Pure: no flag read, no log, no MAUI type (the harness runs this file: scripts/csh/QrAmountTests.cs). */
    public static class QrAmountRule
    {
        public const int MaxIntDigits = 15;
        public const int MaxDecimals = 8;
        public const string Refused = "0.";

        public static bool isStrictAmount(string amount)
        {
            if (string.IsNullOrEmpty(amount)) return false;
            int dot = amount.IndexOf('.');
            int ints = dot < 0 ? amount.Length : dot;
            int decs = dot < 0 ? 0 : amount.Length - dot - 1;
            if (ints < 1 || ints > MaxIntDigits || (ints > 1 && amount[0] == '0')) return false;
            if (dot >= 0 && (decs < 1 || decs > MaxDecimals)) return false;
            for (int i = 0; i < amount.Length; i++)
                if (i != dot && (amount[i] < '0' || amount[i] > '9')) return false;
            return true;
        }

        /** The scanned payload before Utils.safeScanPayload bounds it. strict false: the payload itself. strict true: a
         *  `send:` tail whose amount is not plain becomes `send:` + Refused; every other payload is the payload itself. */
        public static string strictScanPayload(string payload, bool strict)
        {
            if (!strict || string.IsNullOrEmpty(payload)) return payload;
            int sep = payload.IndexOf(':');
            if (sep < 0 || !payload.Substring(sep + 1).StartsWith("send:", StringComparison.Ordinal)) return payload;
            string amount = payload.Substring(sep + 1 + "send:".Length);
            return isStrictAmount(amount) ? payload : payload.Substring(0, sep) + ":send:" + Refused;
        }
    }
}
