# P127 · THE AMOUNT OF A SCANNED PAYMENT QR IS TAKEN WHOLE OR NOT AT ALL (batch fixb6, item 1)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (payment code: which amount the send page shows after a scan; nothing that parses, signs or broadcasts changes) | none touched; the native confirm and `SPayments.handleSignSend` are unchanged | no new verb, no new push, no new shape: `quickScanResult` carries `addr` · `addr:ixi` · `addr:send:<plain amount>` · `addr:send:0.` (a subset of the base's set); one cap word `qrAmountStrict` on the home `setCaps` push | `Fixb6Flags.QrAmountStrict` (`flagQrAmountStrict`, absent = ON; a stored 0 acts only in dev mode); OFF = the base path, byte for byte | 5 min |

**Look here first:** `Spixi/Utils/QrAmountRule.cs` (30 code lines: `isStrictAmount`, `strictScanPayload`, `Refused`) · the two
push lines of `HomePage.xaml.cs` (`quickScanForSend`, `processQRResult`): `<var> = QrAmountRule.strictScanPayload(<var>,
Fixb6Flags.QrAmountStrict);` in front of the unchanged `Utils.sendUiCommand(this, "quickScanResult", Utils.safeScanPayload(<var>));`
· `src/components/money.js` `foreignAmount` · `src/components/wallet-send.js` `_seedForeign` and the two seed sites.

**DECISIONS:** #1973 (3) (the defect) · #1312 / #1478 (its own switch, the old path as the fallback) · #1321 (packet + gate row).

## What and why
A payment QR is `addr:send:<amount>`; a stranger prints it. The shell seeded the keypad through `sanitizeAmount`, the
KEYSTROKE filter, which keeps the digits of any text: `1e5` → 15, `-5` → 5, `5 IXI` → 5, 9 decimals → cut to 8. C#
(`Utils.safeScanPayload`) already dropped a sign, an exponent or a separator, but it forwarded 30 digits, 9 decimals and
`007`, and a dropped tail left no trace: the page opened with no amount and no reason. The user confirms what the page
shows, so a changed amount is a wrong payment that the native confirm repeats faithfully.

**The rule (one, in JS and in C#).** An amount from outside the keypad is taken only when its WHOLE text is: ASCII digits,
1 to 15 integer digits (the keypad's cap, `amount-pad.js` `PAD_INT_MAX`) with no leading zero but the single `0`, then
optionally `.` and 1 to 8 digits (the chain's precision). The taken text is the input text itself. Everything else is
refused: a sign, an exponent, a unit, a space, `,`, full-width digits, a second dot, `007`, `.5`, `5.`, an empty text, more
digits. **Nothing is repaired** (no cut, no strip, no canonical rewrite): a refused amount gives NO amount and one
sentence, "This QR code's amount could not be read. Enter the amount yourself." (locale key `qrAmountUnread`).
The leading-zero forms are refused, not canonicalised: then the function is the identity on what it takes, and "the
number is unchanged" is "the text is unchanged". Spixi's own receive QR carries no amount (`addr:ixi`), so only QRs
of other makers can meet this.

## The diff in words (app C# +30 code lines in one new file, `HomePage.xaml.cs` three lines edited in place, +0; src +30: `money.js` +3, `wallet-send.js` +26, `home.html` +1)
- C#: before `safeScanPayload`, `strictScanPayload` leaves every payload as it is, but a `send:` tail whose amount is not
  plain becomes `send:0.` — the fixed text `Refused`. `safeScanPayload` and `isPlainAmount` are untouched (smoke GATE 30
  still slices and runs them). **Why `0.`:** the shell must learn that an amount was there, and the frozen
  grammar has no room for a marker. `0.` is a text that `safeScanPayload` forwards today, that the strict rule
  refuses (a dot with no digit after it), and whose value is zero for every reader on the path (`sanitizeAmount`, `toUnits`,
  `IxiNumber`), so the shell needs no marker logic: it applies the same rule and finds no amount. With the switch ON
  C# forwards only `addr`, `addr:ixi`, `addr:send:<plain amount>` and `addr:send:0.` — a subset of the base's set.
- Shell: with the cap, the scan handler sets `_strictSeed`; the two seed functions give everything after `send:` to
  `_seedForeign`: a plain amount goes into the keypad as it is, any other text empties the keypad and shows the sentence
  under the amount (gone at the first key or when the compose returns to step 1). The sentence is written only when the
  amount step is on screen (a scan lands on step 1 first), so a screen reader announces it (pin b8). Without the cap the
  base statement runs.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| The page shows an amount the QR did not carry | whole-text grammar; the taken text is the input; refused → no amount | pin `a-qr-amount` a1, b1–b3, b8 (the sentence written on screen, never for a scan with no amount); property `QTOOLS M5` (any text → null or the same text) |
| The keypad, the fee query, the review sheet and the send command differ | a taken text is a fixed point of `sanitizeAmount`, `canonicalAmount` and the keypad's set | pin a3, b5 (QR text = keypad = `ixian:feeQuery` = sheet = the one `ixian:signSend`; a text with trailing fraction zeros, `12.50`, is sent as `12.5`: the same number of units, a different text) |
| C# and the shell read the rule differently | one grammar; the C# text is executed beside the JS function | pin c3 (table + 3,000 generated texts); csh `QrAmountTests` (9 tests on the real class) |
| The refused text is read as an amount | its value is zero everywhere; the rule refuses it | csh `the_refused_text_is_refused_and_zero`; pin b2, c2 |
| The switch OFF differs from the base | OFF returns the same string object; the two sliced C# bodies and `sanitizeAmount` are the base's (SHA-256); the base seed statement stands behind `else` | pin c1, c5, b6; csh `off_gives_back_the_payload_itself` |
| A third push skips the rule | GATE 30's walk (every push wraps `safeScanPayload`); two callers of `strictScanPayload`, no other | pin c4 (source text; it counts the pushes of `HomePage.xaml.cs` only — a third push in another file would still meet the shell's rule, which refuses a loose amount on its own) |

**Limits.** ⚠ C# UNCOMPILED here: `HomePage.xaml.cs` (the three edited lines), `QrAmountRule.cs` inside the app (it compiles and
runs in csh). Not changed and still loose, for the BE engineer's eye: the LAST parse before signing, `new IxiNumber(string)`
(`Ixian-Core/Utils/IxiNumber.cs:67`; cuts decimals past 8, reads `1.2.3` as 1.2, takes a sign and outer spaces) — it
cannot change what this path sends (the shell emits digits with at most 8 decimals), but it is also the parse of a peer's
payment request (`SPayments.handlePayRequest`, the request text is the peer's; the sheet opens only for `^\d+(\.\d+)?$`, and the native confirm and the payment use ONE `IxiNumber`, so the confirm shows what is paid) and of a mini app's `sendPayment` (legacy, packet P61 (3): for two or more recipients the mini-app confirm shows only the first recipient and its amount, no fee). Neither is changed by this batch (a question for Damir in the session's status doc). A new exe with an OLD built shell (an incremental build that did not repackage `Raw/html`, #320) seeds `0.` into the keypad loosely: the keypad shows `0.` and the next digit makes `0.5`, visible on the keypad, the sheet and the confirm; a matched package cannot reach it. A screen reader's reading of the sentence and the note's look were not
checked on a device. Stage 2 deletes the `else` seed statements, the cap test and the `strict` parameter.
