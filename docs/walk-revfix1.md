# Walk — revfix1 (Delete account says "the wallet goes" in Italian, Indonesian, Lithuanian, Chinese and Japanese)

The same cards are the page "Spixi walk — revfix1" (https://claude.ai/artifact/RVxdm6TfNFeZn1YTz4cweP; one card per row, numbered steps, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

**NOT YET: do these two cards only on the build of the train.** A build of today still shows the old texts, and the cards fail. `work/revfix1` is the first batch of chain B of the review fix train; there is no build step here. The last batch of the train gives the ONE build for all cards, and the main chat tells you when it is there. This batch changes texts only: no C#, no page logic, no switch.

★ **No card deletes an account.** The red button in the confirm deletes this account AND its wallet. In every language press the OTHER button (its word is printed at each step). **You pressed the red one by mistake: a password or fingerprint window opens, and one touch of the sensor is enough to delete.** Do not touch the fingerprint sensor, type nothing, draw no pattern. On the phone press **Back**, then close Spixi from the list of open apps (an alert and a password form can show before that: type nothing there). On Windows close the Spixi window. Then start Spixi again. Your test accounts stay (L149): never Delete account, never `adb uninstall`, never `pm clear`.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`.

★ The meaning of every new text, in English:
- The card: "Removes everything from this device: wallet, contacts, chats, files and settings."
- The confirm: "Delete this account?" and "Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen."
- The old texts of these five languages said: only contacts, history and your picture go, "your wallet is kept". That was false.

You do not have to read the five languages: compare the shape of the text with the printed one, most of all the word for **wallet** in the card text (Italian **portafoglio**, Indonesian **dompet**, Lithuanian **piniginę**, Chinese **钱包**, Japanese **ウォレット**).

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### W-WORDS — Windows: the five languages name the wallet  (`revfix1` · switch: none)

In English every card says: "Removes everything from this device: wallet, contacts, chats, files and settings." and the confirm says: "**Delete this account?**" and "Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen."

1. Open SPIXI.sln and press **Ctrl+F5** (the train's build). Click **Account**.
   You should see: Account opens, in English. The row with the globe is **Language**, the row with the red bin (lower down) is **Delete data…**.
2. Click the row with the globe (**Language**) and choose **Italiano** (Italian). Go back to Account if the list of languages stays open. Then click the row with the red bin (**Elimina dati…**), then the red card **Elimina Account**. Read, then press **Annulla** (the button that is not red), and go back to Account.
   You should see, on the card **Elimina Account**: "Rimuove tutto da questo dispositivo: portafoglio, contatti, chat, file e impostazioni."
   In the confirm: "**Eliminare questo account?**" and "Portafoglio, contatti, cronologia delle chat, file e impostazioni vengono rimossi da questo dispositivo. Senza il file di backup E la password nessuno può recuperare l’account. Spixi ti chiede di confermare con il PIN, poi mostra la schermata di benvenuto."
3. Click the row with the globe (**Lingua**) and choose **Bahasa Indonesia** (Indonesian). Go back to Account if the list of languages stays open. Then click the row with the red bin (**Hapus data…**), then the red card **Hapus akun saya**. Read, then press **Batalkan** (the button that is not red), and go back to Account.
   You should see, on the card **Hapus akun saya**: "Menghapus semuanya dari perangkat ini: dompet, kontak, obrolan, file, dan pengaturan."
   In the confirm: "**Hapus akun ini?**" and "Dompet, kontak, riwayat obrolan, file, dan pengaturan Anda akan dihapus dari perangkat ini. Tanpa file cadangan DAN kata sandi Anda, tidak ada yang dapat memulihkan akun ini. Spixi meminta Anda mengonfirmasi dengan PIN, lalu menampilkan layar selamat datang."
4. Click the row with the globe (**Bahasa**) and choose **Lietuvių** (Lithuanian). Go back to Account if the list of languages stays open. Then click the row with the red bin (**Ištrinti duomenis…**), then the red card **Ištrinti paskyrą**. Read, then press **Atšaukti** (the button that is not red), and go back to Account.
   You should see, on the card **Ištrinti paskyrą**: "Pašalina viską iš šio įrenginio: piniginę, kontaktus, pokalbius, failus ir nustatymus."
   In the confirm: "**Ištrinti šią paskyrą?**" and "Jūsų piniginė, kontaktai, pokalbių istorija, failai ir nustatymai bus pašalinti iš šio įrenginio. Be atsarginės kopijos failo IR slaptažodžio niekas negalės atkurti paskyros. Spixi paprašys patvirtinti PIN kodu, tada parodys pasveikinimo ekraną."
5. Click the row with the globe (**Kalba**) and choose **中文** (Chinese). Go back to Account if the list of languages stays open. Then click the row with the red bin (**删除数据…**), then the red card **永久删除账户**. Read, then press **取消** (the button that is not red), and go back to Account.
   You should see, on the card **永久删除账户**: "从此设备中删除所有内容：钱包、联系人、聊天、文件和设置。"
   In the confirm: "**删除此账户？**" and "您的钱包、联系人、聊天记录、文件和设置将从此设备中删除。如果没有您的备份文件以及密码（两者缺一不可），任何人都无法恢复此账户。Spixi 会要求您输入 PIN 码确认，然后显示欢迎界面。"
6. Click the row with the globe (**语言**) and choose **日本語** (Japanese). Go back to Account if the list of languages stays open. Then click the row with the red bin (**データを削除…**), then the red card **アカウントを完全に削除**. Read, then press **キャンセル** (the button that is not red), and go back to Account.
   You should see, on the card **アカウントを完全に削除**: "このデバイスからすべてを削除します：ウォレット、連絡先、チャット、ファイル、設定。"
   In the confirm: "**このアカウントを削除しますか？**" and "ウォレット、連絡先、チャット履歴、ファイル、設定がこのデバイスから削除されます。バックアップファイルとパスワードの両方がそろっていないと、誰もアカウントを復元できません。Spixi は PIN での確認を求め、その後ようこそ画面を表示します。"
7. Click the row with the globe (**言語**) and choose **English**.
   You should see: Account is in English again. The account, its chats and its wallet are still there.

Result: Pass / Fail / N/A · note:

### A-WORDS — A52s: the five languages name the wallet  (`revfix1` · switch: none)

In English every card says: "Removes everything from this device: wallet, contacts, chats, files and settings." and the confirm says: "**Delete this account?**" and "Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen."

1. Open Spixi on the A52s (the train's build). Tap **Account**.
   You should see: Account opens, in English. The row with the globe is **Language**, the row with the red bin (lower down) is **Delete data…**.
2. Tap the row with the globe (**Language**) and choose **Italiano** (Italian). Go back to Account if the list of languages stays open. Then tap the row with the red bin (**Elimina dati…**), then the red card **Elimina Account**. Read, then press **Annulla** (the button that is not red), and go back to Account.
   You should see, on the card **Elimina Account**: "Rimuove tutto da questo dispositivo: portafoglio, contatti, chat, file e impostazioni."
   In the confirm: "**Eliminare questo account?**" and "Portafoglio, contatti, cronologia delle chat, file e impostazioni vengono rimossi da questo dispositivo. Senza il file di backup E la password nessuno può recuperare l’account. Spixi ti chiede di confermare con il PIN, poi mostra la schermata di benvenuto."
3. Tap the row with the globe (**Lingua**) and choose **Bahasa Indonesia** (Indonesian). Go back to Account if the list of languages stays open. Then tap the row with the red bin (**Hapus data…**), then the red card **Hapus akun saya**. Read, then press **Batalkan** (the button that is not red), and go back to Account.
   You should see, on the card **Hapus akun saya**: "Menghapus semuanya dari perangkat ini: dompet, kontak, obrolan, file, dan pengaturan."
   In the confirm: "**Hapus akun ini?**" and "Dompet, kontak, riwayat obrolan, file, dan pengaturan Anda akan dihapus dari perangkat ini. Tanpa file cadangan DAN kata sandi Anda, tidak ada yang dapat memulihkan akun ini. Spixi meminta Anda mengonfirmasi dengan PIN, lalu menampilkan layar selamat datang."
4. Tap the row with the globe (**Bahasa**) and choose **Lietuvių** (Lithuanian). Go back to Account if the list of languages stays open. Then tap the row with the red bin (**Ištrinti duomenis…**), then the red card **Ištrinti paskyrą**. Read, then press **Atšaukti** (the button that is not red), and go back to Account.
   You should see, on the card **Ištrinti paskyrą**: "Pašalina viską iš šio įrenginio: piniginę, kontaktus, pokalbius, failus ir nustatymus."
   In the confirm: "**Ištrinti šią paskyrą?**" and "Jūsų piniginė, kontaktai, pokalbių istorija, failai ir nustatymai bus pašalinti iš šio įrenginio. Be atsarginės kopijos failo IR slaptažodžio niekas negalės atkurti paskyros. Spixi paprašys patvirtinti PIN kodu, tada parodys pasveikinimo ekraną."
5. Tap the row with the globe (**Kalba**) and choose **中文** (Chinese). Go back to Account if the list of languages stays open. Then tap the row with the red bin (**删除数据…**), then the red card **永久删除账户**. Read, then press **取消** (the button that is not red), and go back to Account.
   You should see, on the card **永久删除账户**: "从此设备中删除所有内容：钱包、联系人、聊天、文件和设置。"
   In the confirm: "**删除此账户？**" and "您的钱包、联系人、聊天记录、文件和设置将从此设备中删除。如果没有您的备份文件以及密码（两者缺一不可），任何人都无法恢复此账户。Spixi 会要求您输入 PIN 码确认，然后显示欢迎界面。"
6. Tap the row with the globe (**语言**) and choose **日本語** (Japanese). Go back to Account if the list of languages stays open. Then tap the row with the red bin (**データを削除…**), then the red card **アカウントを完全に削除**. Read, then press **キャンセル** (the button that is not red), and go back to Account.
   You should see, on the card **アカウントを完全に削除**: "このデバイスからすべてを削除します：ウォレット、連絡先、チャット、ファイル、設定。"
   In the confirm: "**このアカウントを削除しますか？**" and "ウォレット、連絡先、チャット履歴、ファイル、設定がこのデバイスから削除されます。バックアップファイルとパスワードの両方がそろっていないと、誰もアカウントを復元できません。Spixi は PIN での確認を求め、その後ようこそ画面を表示します。"
7. Tap the row with the globe (**言語**) and choose **English**.
   You should see: Account is in English again. The account, its chats and its wallet are still there.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- The three texts in all 14 languages, the packaged file, the 40 replaced texts: `scripts/pins-revfix1/a-danger.mjs` (12 deliberate breaks: `breaks-a.mjs`).
- The other 25 corrected texts are in the status doc of the session, with the old text and the new text. 11 of them are native texts that no screen shows today.
