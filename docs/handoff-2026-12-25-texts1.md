# Handoff — texts1, 2026-12-25

## 0 · State
- `work/texts1` from `work/revfix1` @ `46c8151b`, with `redesign/frontend` @ `ba5f58ea` merged in (documents only). A batch of chain B of the review fix train. DECISIONS #2921–#2923 · L446 · no packet · no switch · no C#.
- Numbers: `smoke test CLEAN — 8425 pass` (8421 of `work/revfix1` + 4 new rows, none retired) · CSH not run (no C# changed) · `size-check` PASS · both `--check` gates · `gate-diff` MISSING 0. Review: `docs/review-brief-texts1.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| 385 corrected or new texts in 13 languages | `src/strings/draft/`, `Spixi/Resources/Raw/lang/` + the built files | #2921 |
| The own word for "ban" in es, fr, ja, sr, id, lt, sl | the same | #2922 |
| How to send a correction | `README.md`, "Translations" | #2921 |
| Pins, 17 breaks | `scripts/pins-texts1/` | #2921 |

## 2 · For whoever comes next
- **Which file feeds a text:** `scripts/build-locales.mjs` takes the native text (`lang/<code>.txt`) when its English is the same without case and punctuation; else the draft. sq-al: only the draft. One native line can feed two or three keys (`chat-context-ban-user` = `ban` + `banTitle`).
- **A new ban text** uses the word of #2922; `pins-texts1` t3 goes red when it says "block". Add its key to the pin.
- **`banTitle` + a name:** the code writes the title as word + name + "?". In Lithuanian it reads "Uždrausti prieigą Jonas?": clear, not good grammar. A `{name}` in the key would repair it in every language (page code).
- **`removeContactTitle`:** the page adds the name only to the English fallback, so every translated title shows without the name (de "Entfernen "). Page code, not a text.
- **Open (#2923):** 40 texts behind `NO_REUSE` (34 were listed); fourteen keys in English in it, id, lt, cn, ja, `keepRequest` and `keepInvite` first; the alert `group-limit-title` + `group-limit-text` in English in 12 languages.
- **Left on purpose (taste, or right):** the formal address of one Spanish text and the informal one of one French text; 你 and 您 in Chinese; two Serbian words for password; the Chinese word for "kick" (移除).
- **Seen, not in the scope:** Indonesian says "Bot" for "Group" in five native texts and in `groupInfo`; the Japanese "kick" has three words (退会させる, 退出させる on the button of the native dialog, 削除); a payment request is "prašymas" and "užklausa" in Lithuanian; Russian says "gift" for a tip in the native tip dialog; `groundBlueGradient` in Indonesian lost the word "Spixi" (`verify-locales` says so, on the base too).
- **The full smoke needs `dotnet` 10 (as in CI) and `Ixian-Core` at the pin beside the clone.** With the SDK 8 one row of `pins-s1proof/b-cases` is red (its compiler reads `..` as one token); without `../Ixian-Core` two rows are red.
- **A `lang/*.txt` changes:** `pins-honesttick/b-cs` b9 holds a hash of each file; re-base it.

## 3 · Owed
The walk `docs/walk-texts1.md` (Windows, A52s) on the ONE build of the train's last batch.
