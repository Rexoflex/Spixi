# Walk — texts1 (the corrected texts in Italian, Indonesian, Slovenian and Lithuanian)

The same cards are the page "Spixi walk — texts1" (https://claude.ai/artifact/D6i363Ktkwr6FSs6ApqNwb; one card per row, numbered steps, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

**NOT YET: this needs the build of the review fix train.** A build of today still shows the old texts, and the cards fail. `work/texts1` is a batch of chain B of the train; there is no build step here. The last batch of the train gives the ONE build for all cards, and the main chat tells you when it is there. This batch changes texts only: no C#, no page logic, no switch.

★ **No card deletes, sends or bans.** One step per language opens the window **Delete chat?** of a group, only to read it. Take a TEST group (no group: write it in the note and go on). Its red button deletes the chat of that group from this device at once, with no second question. Tick nothing, and press the button that is not red (its word is printed at the step). On the page for a request, type no amount.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. The test phone: never `adb uninstall`, never `pm clear`, never Delete account.

You do not have to know the four languages: compare the shape of the text with the printed one. Each step says what the text means in English. You know a better word in one of them: write it in the note.

★ After you choose a language that is not English, a small window about the AI translation opens over Account, in the new language (once per language). That is right. Press its one button and go on: Italian **Ho capito**, Indonesian **Saya mengerti**, Slovenian **Razumem**, Lithuanian **Supratau** (I understand).

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### W-TEXTS — Windows: Italian and Indonesian  (`texts1` · switch: none)

1. Open SPIXI.sln and press **Ctrl+F5** (the train's build). Click **Account**.
   You should see: Account opens, in English. The row with the globe is **Language**.
2. Click the row with the globe (**Language**) and choose **Italiano** (Italian). Press **Ho capito** in the small window. Go back to Account. Read the row with the key, **Cambia la password di Spixi**.
   You should see, under the name of the row: "Sblocca Spixi e il tuo portafoglio" (Unlocks Spixi and your wallet)
3. Open the chat of a contact, open its chat info and click the address under the name. Read, then close the window.
   You should see: "Questo è l’indirizzo di questo contatto sulla rete Ixian. Scansiona il codice o copia l’indirizzo per inviare IXI." (This is their address on the Ixian network. Scan the code or copy the address to send IXI.)
4. In the list of chats, right-click a test group and click **Elimina chat**. Read the text under the three lines. Tick nothing. Press **Annulla** (the button that is not red).
   You should see, under the three lines: "Tutti i membri del gruppo vengono avvisati che lo hai lasciato, anche se in questo momento sono offline." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
5. Click **Account**, the row with the globe (**Lingua**), and choose **Bahasa Indonesia** (Indonesian). Press **Saya mengerti** in the small window. Go back to Account and click the row with the key, **Ubah kata sandi Spixi**. Read the names of the first two fields. Type nothing. Go back.
   You should see: "Kata sandi saat ini" (Current password) and "Kata sandi baru" (New password)
6. In the list of chats, right-click the test group and click **Hapus obrolan**. Read the text under the three lines. Tick nothing. Press **Batalkan** (the button that is not red).
   You should see, under the three lines: "Semua orang di grup diberi tahu bahwa Anda keluar, meskipun saat ini mereka sedang offline." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
7. Click **Akun**, the row with the globe (**Bahasa**), and choose **English**.
   You should see: Account is in English again.

Result: Pass / Fail / N/A · note:

### A-TEXTS — A52s: Slovenian and Lithuanian  (`texts1` · switch: none)

1. Open Spixi on the A52s (the train's build). If a window asks for a backup, press **Not now** and write it in the note. Tap **Account**, the row with the globe (**Language**), and choose **Slovenščina** (Slovenian). The list closes by itself. Press **Razumem** in the small window. Stay on Account.
   You should see: Account is in Slovenian.
2. Open **Denarnica** and tap **Pošlji**. Read the line above the list of contacts. Choose nobody. Go back.
   You should see, above the list: "Pošlji prejemniku" (Send to)
3. In **Denarnica**, tap a payment that you sent to a contact. Read the small line above the name, then close it.
   You should see, above the name: "Poslano prejemniku" (Sent to)
4. Open **Klepeti** (the list of chats) and wait 10 seconds. Only if the window that asks for a backup comes up: read its text, then press **Ne zdaj** (Not now). It comes at most once in 30 days, mostly right after Spixi opens. It came up in English in step 1, or it does not come now: write that in the note and go on.
   You should see: "Spixi je popolnoma decentraliziran. Vaši podatki ostanejo samo na vaši napravi. Da bodo vaši stiki na varnem in boste pozneje lahko obnovili vse, zdaj ustvarite varnostno kopijo." (Spixi is fully decentralized - your data stays on your device only. To keep your contacts safe and restore everything later, create a backup now.)
5. Tap **Račun**, the row with the globe (**Jezik**), and choose **Lietuvių** (Lithuanian). The list closes by itself. Press **Supratau** in the small window. Read the row with the book, **Kaip naudotis Spixi**.
   You should see, under the name of the row: "Pokalbiai, mokėjimai ir programėlės" (Chats, payments and apps)
6. Open **Piniginė** and tap **Gauti** (Receive, the arrow that points down). Tick one contact in the list and tap **Tęsti (1)**: this sends nothing. Read the small line under the amount. Type no amount. Go back two times.
   You should see, under the amount: "Prašymas yra žinutė. IXI nepervedami, kol nesumokama." (A request is a message. Nothing moves until they pay.)
7. In the list of chats, press and hold a test group and tap **Ištrinti pokalbį**. Read the text under the three lines. Tick nothing. Press **Atšaukti** (the button that is not red).
   You should see, under the three lines: "Visiems grupės nariams pranešama, kad išėjote, net jei jie šiuo metu neprisijungę." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
8. Tap **Paskyra**, the row with the globe (**Kalba**), and choose **English**.
   You should see: Account is in English again.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- No danger text in English in five languages, the word for "ban" in seven, the five native error texts, the parameters of the 385 changed texts: `scripts/pins-texts1/a-texts.mjs` (17 deliberate breaks: `breaks-a.mjs`).
- Every changed text was read against its English by one writer and by one fresh reader (`docs/review-brief-texts1.md` § 3). The new and the old text of each: `git diff` of `src/strings/draft/` and `Spixi/Resources/Raw/lang/`.
