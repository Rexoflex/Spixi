# Handoff — artbatch2, 2026-12-22

## 0 · State
- `work/artbatch2` from `work/artbuild2` @ `b84c454b`, the base `redesign/frontend` @ `bdb7d571` (docsb5) merged in (`M` = `aba8a916`; six record files, both sides stay). DECISIONS #2701–#2707 · L425–L426 · no packet. **A TEST build, the final branch of the art train (rulings 2600, 2607): ONE walk, `docs/walk-artbuild2.md`; not merged before it.**
- Numbers: `smoke test CLEAN — 8377 pass` (8356 + 21 new rows, none retired) · CSH `pass=1336 fail=0` · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0 · 43 deliberate breaks red (36 of the new pins, 7 of the changed ones); one of them, `f14-right-click`, turns two later rows red too (review brief § 3). Review: CLEAN at round 3 (0 MAJOR in every round; the one MINOR of the last round, a break of a pin, is recorded).
- Size: app C# +0 (65,832), switches 67; script lines of the three items about +105 against `M` (format bar +58). C# UNCOMPILED: none. Pages: #2705.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The format bar | `format-bar.js`, `format-bar.css` (`composer.js`: one comment) | #2701 |
| Dunes, the dark pattern colours | `generate-chat-pattern.mjs` → `chat-pattern.css`, `tokens.css`, `settings-screens.js`, the ladders in `chat.html`, `settings.html`; `message-bubble.css` (the ground takes the glow) | #2702 |
| The small pieces | `message-bubble.css`, `tokens.css` (two link tokens), `base.css`, `wallet-send.css`, `wallet-receive.css`, `contact-row.css`, `overlay.js`, `home.html`, `launch-shell.js` (two lines), `illustrations-s17.js` | #2703 |

The received bubble in dark, phone width, `left corners / upper right corner` (means of 160 px; #262A32 against the ground):
| | Mist | Iris | Spixi | Meadow | Aurora | Dusk | Ocean |
|---|---|---|---|---|---|---|---|
| Contours, before | 1.32 / 1.33 | 1.33 / 1.34 | 1.28 / 1.29 | 1.26 / 1.27 | 1.23 / 1.24 | 1.29 / 1.30 | 1.22 / 1.24 |
| Contours | 1.20 / 1.19 | 1.19 / 1.17 | 1.19 / 1.13 | 1.17 / 1.08 | 1.14 / 1.00 | 1.22 / 1.13 | 1.16 / 1.04 |
| Waves | 1.22 / 1.20 | 1.21 / 1.18 | 1.21 / 1.14 | 1.19 / 1.09 | 1.15 / 1.01 | 1.23 / 1.13 | 1.17 / 1.04 |
| Dunes | 1.28 / 1.25 | 1.31 / 1.24 | 1.26 / 1.21 | 1.24 / 1.19 | 1.22 / 1.17 | 1.27 / 1.22 | 1.20 / 1.16 |

## 2 · Welcome slide 2 and the name of Dunes (13 AI drafts; new keys `slide2Title3`, `slide2Copy3`, `patternDunes`)
| | Title | Text · Dunes |
|---|---|---|
| en-us | Encrypted. Only they can read it. | Post-quantum encrypted on your device and sent peer to peer. |
| de-de | Verschlüsselt. Nur die andere Person kann es lesen. | Post-Quanten-verschlüsselt auf deinem Gerät und Peer-to-Peer gesendet. · Dünen |
| es-co | Cifrado. Solo la otra persona puede leerlo. | Cifrado poscuántico en tu dispositivo y enviado de par a par. · Dunas |
| fr-fr | Chiffré. Seul votre contact peut le lire. | Chiffrement post-quantique sur votre appareil, envoi de pair à pair. · Dunes |
| sr-sp | Šifrovano. Samo primalac može da pročita. | Postkvantno šifrovano na vašem uređaju i poslato direktno. · Dine |
| sl-si | Šifrirano. Prebere lahko le prejemnik. | Postkvantno šifrirano na vaši napravi in poslano neposredno. · Sipine |
| ru-ru | Зашифровано. Прочитать может только получатель. | Постквантовое шифрование на вашем устройстве и передача напрямую между участниками. · Дюны |
| pt-br | Criptografado. Só a outra pessoa pode ler. | Criptografia pós-quântica no seu dispositivo e envio ponto a ponto. · Dunas |
| it-it | Crittografato. Può leggerlo solo l'altra persona. | Crittografia post-quantistica sul tuo dispositivo e invio peer to peer. · Dune |
| id-id | Terenkripsi. Hanya penerima yang bisa membacanya. | Terenkripsi pasca-kuantum di perangkat Anda dan dikirim peer-to-peer. · Bukit pasir |
| lt-lt | Užšifruota. Perskaityti gali tik gavėjas. | Postkvantiškai užšifruojama jūsų įrenginyje ir siunčiama tiesiogiai. · Kopos |
| cn-cn | 已加密。只有对方能阅读。 | 后量子加密在您的设备上完成，并以点对点方式发送。 · 沙丘 |
| ja-jp | 暗号化。読めるのは相手だけ。 | 端末上でポスト量子暗号化し、ピアツーピアで送信。 · 砂丘 |
| sq-al | E enkriptuar. Vetëm marrësi mund ta lexojë. | Enkriptohen post-kuantik në pajisjen tuaj dhe dërgohen drejtpërdrejt. · Duna |

## 3 · Pins (nothing retired; no floor and no behaviour check is weaker)
New: `artbatch2/a-format-bar` 8 rows, `b-patterns` 5, `c-small` 8, `breaks.mjs` (36 breaks, two of them for `artbuild2/a-welcome` (4), which holds three more cases).
| Module | Old → new |
|---|---|
| `s20/f-bar` | absolute above the composer → a row of the composer |
| `s17/c-appearance` | opacity `× 1.25` → `× --chat-pattern-k`, 1.25 for Contours in light; `patternDunes` in the names |
| `s17/k-sparkle-swap` | two bent stars in "Translated with AI" → none in any drawing (sharper) |
| `s11/a-hints` | the slot before the list → before the search |
| `s20f/l-slides`, `fixb5/c-slide4`, `s9/b2-copy` | the new keys; the second sentence is the title |
| smoke | the three ladder spellings (W5 three rows, GATE 62 (b)); four rows of the list of the backgrounds: + dunes; #560: the lists of Send and Receive = the glass of Contacts (was the flat card); #345: 715 and 1,015; `leanfollow/a-notices`: one entry; `on1/ring-geometry.json` captured again (the six form states are the same) |

## 4 · Not checked, and for whoever comes next
- The system text menu itself: only the A52s and the iPhone show it (cards A-FORMAT, I-FORMAT). WebKitGTK 2.52.6: Shift + arrows, a double click, a script select-all and the bold button work (`selectionchange` comes on the field and bubbles). Not tested: finger handles, a keyboard that keeps a word in composition (A-FORMAT 6), an Android WebView older than Chrome 100, a Windows touch screen.
- Settings: the fourth background tile stands alone in a second row (three per row, `settings-screens.css`, out of this batch).
- When a tip shows is not changed: none in the first 3 days, at most one in 7 days, 4 seconds after the first state; "a feature that is already used" needs a fact that only C# has.
