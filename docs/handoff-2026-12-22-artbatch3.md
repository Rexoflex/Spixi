# Handoff — artbatch3, 2026-12-22

## 0 · State
- `work/artbatch3` from `work/artbatch2` @ `af7224fd` (the base `redesign/frontend` @ `bdb7d571` is inside). DECISIONS #2721–#2726 · L427–L428 · no packet. **A TEST build of the art train: no switch, no pull request, not merged.** Next in the train (ruling 2693): the switch batch, then ONE pull request.
- Numbers: `smoke test CLEAN — 8395 pass` (8377 + 18 new rows, none retired) · CSH `pass=1336 fail=0` · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. App C# +0, bridge +0. Review: CLEAN at round 3 (one MAJOR in round 1, a break runner that did not follow the CSS, and one in round 2, a walk step for the wrong platform; both fixed).

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The flat tonal button | `button.css` (the relief block is out) | #2721 |
| The weaker glass | `tokens.css` (`--nt-*`); two rules for a card on the dark sheet (`contacts-shell.css`, `wallet-shell.css`) | #2721 |
| Chat info on the glass | `chat-info.css` (the last block), new `--nt-*` answer tokens | #2722 |
| The dark bubble and grounds | `tokens.css` (the seven dark blocks, four desktop pattern levels) | #2721 |
| The update card under 360 px | `glass-card.css` (the last block) | #2721 |
| The title of slide 2 | `launch-shell.js`, `src/strings/**` | #2723 |
| The welcome swipe | `launch-shell.js` (`dragScenes`), `launch-form.css` (`will-change`) | #2724 |

The received bubble `#1D2026` against the painted ground, phone, `the lower of the two left corners / upper right` (means of 160 px of the ground alone):
| Canvas | Contours | Waves | Dunes | None |
|---|---|---|---|---|
| Mist | 1.17 / 1.17 | 1.18 / 1.17 | 1.16 / 1.13 | 1.19 / 1.19 |
| Iris | 1.21 / 1.20 | 1.21 / 1.20 | 1.20 / 1.16 | 1.22 / 1.22 |
| Spixi | 1.18 / 1.18 | 1.19 / 1.19 | 1.18 / 1.15 | 1.20 / 1.20 |
| Meadow | 1.17 / 1.16 | 1.17 / 1.17 | 1.17 / 1.14 | 1.19 / 1.19 |
| Aurora | 1.15 / 1.14 | 1.16 / 1.14 | 1.15 / 1.13 | 1.17 / 1.18 |
| Dusk | 1.19 / 1.18 | 1.19 / 1.19 | 1.18 / 1.15 | 1.20 / 1.21 |
| Ocean | 1.15 / 1.15 | 1.15 / 1.15 | 1.14 / 1.12 | 1.17 / 1.17 |

## 2 · The title of welcome slide 2 (13 AI drafts, key `slide2Title4`; the text under it is unchanged)
| | Title | | Title |
|---|---|---|---|
| en-us | Encrypted chats. | pt-br | Chats criptografados. |
| de-de | Verschlüsselte Chats. | it-it | Chat crittografate. |
| es-co | Chats cifrados. | id-id | Obrolan terenkripsi. |
| fr-fr | Discussions chiffrées. | lt-lt | Užšifruoti pokalbiai. |
| sr-sp | Šifrovani razgovori. | cn-cn | 加密聊天。 |
| sl-si | Šifrirani klepeti. | ja-jp | 暗号化されたチャット。 |
| ru-ru | Зашифрованные чаты. | sq-al | Biseda të enkriptuara. |

## 3 · Pins
#2726 has the list. No row retired, no floor lower. 107 breaks in three runners, each red for its own reason (the runners of the look and of the glass in two parts: six breaks had to follow the final sheet and were run again).

## 4 · Not checked, and for whoever comes next
- **For the switch batch:** #2724 says what the old path of the welcome is (one call in `pointermove`, one CSS rule).
- The old look stays in the cover "Show all" of the shared items, on the page "Request sent" and for the first paint of Chat info in light (files outside this batch).
- The reply quote inside the darker bubble is `#040406`, almost black (the 1.25 rule of the quote). The code block and the reaction chips stand nearer to the bubble (1.14 and 1.06 : 1); their text and emoji read well.
- Two notes of the sitting are not built: less colour in the sent bubbles (values and contrasts prepared: the status doc) and a button that is "better than before".
- An older fault, not changed: a second drag that starts while the first still settles jumps to the slide (the drag starts from `st.slide`, not from the place on the screen).
- Two cards of the winstore sheet ride on this walk (W-GATE8, W-GATE9; ruling 2699, a note of the main chat). They test nothing of this batch.
- Not tested: WebKit, a real WebView of the app, a Windows touch screen. The swipe is measured in Chrome 151 on the A52s.
