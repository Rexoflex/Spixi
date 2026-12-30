# Walk — revfix8 (texts that were not true)

★ **NOT YET: this needs the joined build.** The branch is `work/revfix8`; there is no build card and no page here: the batch that joins the train gives the ONE build, the check "build=NEW" and the page. The cards are in the form of "Spixi walk · train 10".

4 cards, about 18 minutes in all (an estimate). No switch. **No card sends IXI, and no card leaves a group:** each step about a leave ends with **Cancel**.

Only TEST accounts (L149): Windows and the A52s, contacts of each other. Never `adb uninstall`, never `pm clear`, never Delete account. Spixi is set to **English**; only the last card changes the language of Windows.
**Two groups:** **TextOwn**, made on Windows with the A52s in it; **TextMember**, made on the A52s with Windows in it. If you have such groups from an older walk, take them.

## Cards

### READ — The English texts, old beside new  (`revfix8` · about 6 minutes · no device)

1. Read the table. Say for each number if the new text is good. A better word: write it in the note with the number.
   You should see: each new text is plain and says what happens.

| # | Where | Old | New |
|---|---|---|---|
| 1 | Chat info › Leave group (a member) | You’ll stop receiving messages. Rejoining needs a new invite. | You stop receiving its messages. Your copy of the chat is removed from this device. |
| 2 | Leave a group that you own (three places in the pages, and the window of the app) | the text for members | You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members. |
| 3 | Remove a contact with shared groups | You leave the ticked groups first. Their chats are removed from this device. Then the contact is removed. | You leave the ticked groups first. Their chats are removed from this device. Then the contact is removed. A group that you own is removed for all its members. |
| 4 | The window of the app: leave a group | You will stop getting messages from this group. | You will stop getting messages from this group. Your copy of the chat is removed from this device. |
| 5 | The window of the app: remove a contact with shared groups | You also leave the groups you share with this contact ({0}). | You also leave the groups you share with this contact ({0}). A group that you own is removed for all its members. |
| 6 | Mini app, its details | Runs securely inside Spixi. Nothing leaves your device without your permission. | Runs inside Spixi. It can send data to other people and services. It cannot pay without your OK. |
| 7 | Wide window, no chat open | Enjoy encrypted conversations … keeping your privacy intact. | Chats with your contacts are end-to-end encrypted. Your chat history is stored on this device. |
| 8 | First file of a contact: "Download photos automatically?" | Photos from your contacts download when they arrive, up to 10 MB each. You can change this in Settings › Privacy. | Then photos from your contacts download when they arrive, up to 10 MB each. You turn it on in Account › Privacy. |
| 9 | What’s new, privacy | … You find all three in Settings › Privacy. | Hide read receipts, typing and your online status. You find all three in Account › Privacy. |
| 10 | Account, the row Notifications | Sounds, previews and badges | Sounds and ringtone |
| 11 | Wallet › Receive, a search with no result | No contact matches “{q}”. You can paste their address instead. | No one in this list matches “{q}”. |
| 12 | Copy of messages failed | Couldn’t copy. Select the address text instead | Couldn’t copy the messages. (one message: Couldn’t copy this message.) |
| 13 | Message info in a group | Nobody has seen this yet | No read receipts yet |
| 14 | Top of a public room | Encrypted. Peer-to-peer. Yours alone. / Messages are end-to-end encrypted… | **Public room** / This is a public room. Messages here are not end-to-end encrypted. The people who run it can read them. |
| 15 | Restore, under the password | no text | After a restore, older transactions may not show in the list. That does not change your balance. |
| 16 | Tip in a chat | Ready for quantum computers | Post-quantum chat encryption |
| 17 | The question before a restore, title | Replace the contacts on this device? | Restore on this device? |
| 18 | The question before a restore, text | … Restore replaces them with the contacts in the backup. A copy of the current contacts is kept in the Spixi data folder. | This device still has contacts from an account whose wallet file is missing. An account backup replaces them with its own contacts, and a copy of the current ones is kept in the Spixi data folder. A wallet file alone does not change them. |
| 19 | Menu of a chat that is being set up | Cancel handshake | gone: it did nothing |
| 20 | New account: a password with "your nickname:" in it | refused with a wrong reason | accepted |
Result: Pass / Fail / N/A · note:

### W-GROUP — The owner reads that the group goes for all  (`revfix8` · switch: none · the joined build · about 5 minutes)

You need: Windows, with **TextOwn** and **TextMember** in Chats. The A52s only made the second group.

1. **Windows:** In **Chats** right-click **TextOwn** and click **Delete chat**. Read the text under the box **Leave group**. Do NOT tick a box. Click **Cancel**.
   You should see: "You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members."
   If it is different: "Everyone in the group is told you left …": mark Fail. Click **Cancel**.
2. **Windows:** Do the same with **TextMember**. Click **Cancel**.
   You should see: "Everyone in the group is told you left, even if they are offline right now."
   If it is different: The text of the owner: mark Fail. Click **Cancel**.
3. **Windows:** Open **TextOwn**, click its name at the top. Go down and click **Leave group**. Read the text. Click **Cancel**.
   You should see: The same text of the owner as in step 1.
4. **Windows:** Open **TextMember**, click its name at the top. Click **Leave group**. Read the text. Stop here with **Cancel** if you ever changed "System confirm before remove, leave, kick, ban" on the Developer page of this PC (it is ON by itself). Then click **Leave**: a window of Windows opens. Read it. In that window click **Cancel**.
   You should see: In the page: "You stop receiving its messages. Your copy of the chat is removed from this device." In the window: "You will stop getting messages from this group. Your copy of the chat is removed from this device." After **Cancel** the group is still there.
   If it is different: No window of Windows opens and the group is gone: mark Fail and write it in the note.

Result: Pass / Fail / N/A · note:

### A-ROOM — A public room says that it is public  (`revfix8` · switch: none · the joined build · about 3 minutes)

You need: a room of a bot in **Chats**, on Windows or on the A52s. You have none: mark N/A.

1. Open the room and scroll up to the first message.
   You should see: **Public room**, and "This is a public room. Messages here are not end-to-end encrypted. The people who run it can read them."
   If it is different: "Encrypted. Peer-to-peer. Yours alone.": mark Fail.
2. Go back. Open the chat with your other test account and scroll up to the first message.
   You should see: **Encrypted. Peer-to-peer. Yours alone.**, as before.

Result: Pass / Fail / N/A · note:

### W-SL — The same texts in Slovenian  (`revfix8` · switch: none · the joined build · about 4 minutes)

1. **Windows:** Go to **Account** › **Language** and choose **Slovenščina**. On the page **Račun** look at the row **Obvestila**.
   You should see: "Zvoki in zvonjenje ob klicu"
2. **Windows:** Open **TextOwn**, click its name at the top. Click the red row **Zapusti skupino**. Read the text. Click **Prekliči**.
   You should see: "Vi ste lastnik te skupine. Če jo zapustite, se skupina in njena sporočila odstranijo z vaše naprave in z naprav vseh članov."
3. **Windows:** Click **Aplikacije** and open the details of one app. Read the line with the shield.
   You should see: "Teče znotraj Spixija. Podatke lahko pošilja drugim osebam in storitvam. Brez vaše potrditve ne more plačati."
4. **Windows:** Go to **Račun** › **Jezik** and choose **English**.
   You should see: The app is in English again.

Result: Pass / Fail / N/A · note:

## What no card shows, and its proof
| What | Proof |
|---|---|
| The note on the restore page, the 14 languages at 320 px | `scripts/pins-revfix8/layout.mjs`, Chromium |
| The question before a restore (only after a lost wallet file) | read in the code; pin u8 |
| A text that shows only after a fault (copy, "Too many members") | `scripts/pins-revfix8/b-pages.mjs`, `a-texts.mjs` |
| The iPhone, the Mac, the tablet | the same pages; no card |
