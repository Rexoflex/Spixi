# Walk — pushfreeze (no push call stops the app; "Send log" with every part)

The same cards are the private page "Spixi walk — pushfreeze" (https://claude.ai/artifact/JmAaV2TGa2f7NVU2HvxX6b; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

★ **NOT YET: this needs the build of the review fix train.** The branch is **`work/pushfreeze`**, a batch of a train. There is no build card here: the last batch of the train gives the ONE build. ★ **But card A-OLD is for the OLD build: do it BEFORE you put the train's build on the A52s.**

New here: on Android the app no longer waits for the push service at its start or while you use it. On a Wi-Fi with no way out it opens at once. The push part of the app has a newer version (6.2.5). "Send log" gives one zip with every part of the log. No switch.

Only TEST accounts (L149): never your own account, never Delete account, never `adb uninstall`, never `pm clear`, never "Force stop" (a phone gets no push for an app that was stopped so). ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. The label texts are the English ones.

Do the cards in this order. Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### A-OLD — Android, the OLD build: how long does it stand still?  (`pushfreeze` · switch: none · BEFORE the train's build)

This card measures the fault. It has no Fail: if the app does not stand still, mark N/A.

1. The A52s is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-pf.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $n = $null -ne $z.GetEntry("assets/licenses/onesignal-kmp-sdk.MIT.txt"); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } elseif ($p) { "build=OLD" } else { "no app found" }
   ```
   You should see: **build=OLD**. **build=NEW**: mark this card N/A and go on with A-NEW.
2. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after A-BACK). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
3. On the A52s: close Spixi from the list of open apps (swipe it away). Run this line. It empties the log of the phone.
   ```
   adb -d logcat -c
   ```
   You should see: No text.
4. Tap the icon of Spixi and count the seconds until the lock or the chats show. Unlock if it asks. Then tap a chat at once, and count again until it opens.
   You should see: Write both numbers in the note. The fault: a white or a frozen screen for about 10 seconds or longer, or "Spixi isn't responding".
5. Run this line.
   ```
   adb -d logcat -d -s ActivityTaskManager | findstr /C:"Displayed com.ixilabs.spixi.dev"
   ```
   You should see: One line that ends with a time, for example **+1s250ms**. Write it in the note.

Result: Pass / Fail / N/A · note:

### A-NEW — Android, the new build: the app opens at once on a Wi-Fi with no way out  (`pushfreeze` · switch: none · the train's build)

1. The A52s is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-pf.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $n = $null -ne $z.GetEntry("assets/licenses/onesignal-kmp-sdk.MIT.txt"); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } elseif ($p) { "build=OLD" } else { "no app found" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after A-BACK). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
3. On the A52s: close Spixi from the list of open apps (swipe it away). Run this line. It empties the log of the phone.
   ```
   adb -d logcat -c
   ```
   You should see: No text.
4. Tap the icon of Spixi and count the seconds until the lock or the chats show. Unlock if it asks. Then open a chat, go back, and open Account.
   You should see: The app opens as on a good network, your chats are there, and each tap has its answer at once. No white screen that stays, no "Spixi isn't responding". (Was A-OLD N/A? Then a Pass here shows only that nothing broke. Write that in the note.)
5. Run this line.
   ```
   adb -d logcat -d -s ActivityTaskManager | findstr /C:"Displayed com.ixilabs.spixi.dev"
   ```
   You should see: One line that ends with a time. It is not longer than on a good network (about 1 to 4 seconds). Write it in the note.
6. Wait one minute with Spixi open. Then run this line.
   ```
   adb -d logcat -d | findstr /C:"push waits" /C:"push goes on" /C:"observabilityModule="
   ```
   You should see: One line with **observabilityModule=otel (SDK_CUSTOM_LOGGING=false)**. **SDK_CUSTOM_LOGGING=true**: write it in the note, it is the question about the push service. A line **push waits: …** can be there or not; both are good.
7. Go to the Home screen and leave the phone alone for 10 minutes, on the same Wi-Fi. Then run this line. It lists why Android ended Spixi the last times.
   ```
   adb -d shell dumpsys activity exit-info com.ixilabs.spixi.dev | findstr /C:"timestamp=" /C:"reason="
   ```
   You should see: The lines come in pairs: first the time, below it the reason. No pair with **(ANR)** whose time is after the start of this card. (Other reasons do not count here; write them in the note.)

Result: Pass / Fail / N/A · note:

### A-PUSH — Android: a push comes to the killed, the closed and the open app; mute; the tap  (`pushfreeze` · switch: none · the train's build)

The Motorola has a second test account that is a contact of the account on the A52s.

1. The A52s is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-pf.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $n = $null -ne $z.GetEntry("assets/licenses/onesignal-kmp-sdk.MIT.txt"); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } elseif ($p) { "build=OLD" } else { "no app found" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Both phones on a good network (turn the hotspot off; turn **Mobile data** or Wi-Fi on again on both). Run this line. It takes back only the permission for notifications, so that Spixi asks again.
   ```
   adb -d shell pm revoke com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-set; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-fixed
   ```
   You should see: No text. (Red text: go on, and in the next step the question does not come.)
3. On the A52s open Spixi and unlock it.
   You should see: The question of Android if Spixi may send you notifications, ONE time. Tap **Allow**.
4. Wait 30 seconds, then go to the Home screen (do not swipe Spixi away). Wait one minute. Run this line. It ends the process of the app the way Android does it.
   ```
   adb -d shell am kill com.ixilabs.spixi.dev; $r = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }
   ```
   You should see: **killed**.
5. **Killed app.** From the Motorola send the message **one** to the A52s. Wait up to one minute.
   You should see: One notification from Spixi on the A52s, with its name for the contact as before (no second one for the same message).
6. Tap the notification. Unlock if it asks.
   You should see: The chat with that contact opens, and the message **one** is there.
7. **Closed app.** Go to the Home screen and turn the screen off. Send **two** from the Motorola.
   You should see: One notification within one minute.
8. **Open app.** Open Spixi and stay on the list of chats. Send **three**.
   You should see: The chat goes to the top with **three**. No notification of a second app or a second row for it.
9. **Mute.** Open the chat, tap its name, tap **Mute**. Go to the Home screen. Send **four**.
   You should see: No notification. In Spixi the message **four** is there. Tap **Unmute** at the end.

Result: Pass / Fail / N/A · note:

### A-BACK — Android: a missed message comes when the network is back  (`pushfreeze` · switch: none · the train's build)

A-NEW comes first: it shows how to make the Wi-Fi with no way out.

1. The A52s is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-pf.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $n = $null -ne $z.GetEntry("assets/licenses/onesignal-kmp-sdk.MIT.txt"); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } elseif ($p) { "build=OLD" } else { "no app found" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after A-BACK). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
3. On the A52s: close Spixi from the list of open apps, open it again and unlock it. Leave it open. On the Motorola: turn the hotspot off and **Mobile data** on. Then send the message **five** to the A52s at once. (The A52s has no network now.)
   You should see: The A52s shows no Wi-Fi (it joined another one: turn its Wi-Fi off). Spixi still answers each tap.
4. On the A52s turn **Mobile data** on. Go to the Home screen. Wait up to two minutes. Then open Spixi.
   You should see: The message **five** is there (with or without a notification before).
5. Go to the Home screen again. Send **six** from the Motorola.
   You should see: One notification within one minute: push works again without a new start of the app.

Result: Pass / Fail / N/A · note:

### S-LOG — Phone and Windows: "Send log" gives one zip with every part  (`pushfreeze` · switch: none · the train's build)

The files hold your log: keep them on this PC, send them to nobody. On Windows your TEST account.

1. The A52s is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-pf.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $n = $null -ne $z.GetEntry("assets/licenses/onesignal-kmp-sdk.MIT.txt"); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } elseif ($p) { "build=OLD" } else { "no app found" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. On the A52s: Account › Developer. Tap **Send log**.
   You should see: The share sheet opens with the file **spixi-log.zip** (before: spixi-log.txt). Close it: send nothing.
3. On the PC: close Spixi. Press **Ctrl+F5**. Account › Developer. Click **Send log**. In the window **Save as** choose the folder Documents and click **Save**.
   You should see: The name is **spixi-log** or **spixi-log.zip**, and the type below it is **.zip**. No error. (**.txt** = the old build: stop.)
4. Run this line. It lists what is in the zip.
   ```
   Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead("$env:USERPROFILE\Documents\spixi-log.zip"); $z.Entries | ForEach-Object { $_.Name + "  " + $_.Length }; "parts=" + $z.Entries.Count; $z.Dispose()
   ```
   You should see: **ixian.log**, **ixian.0.log** and more names of this form, each with a size of more than 0, and **parts=** 2 or more. (Only one part: start Spixi one more time and do step 3 again, over the same file.)
5. Run this line. It deletes this one file.
   ```
   Remove-Item "$env:USERPROFILE\Documents\spixi-log.zip"; "left=" + (Test-Path "$env:USERPROFILE\Documents\spixi-log.zip")
   ```
   You should see: **left=False**.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### I-PUSH — iPhone: push with the new version of its push part  (`pushfreeze` · switch: none · Apple later)

A test account. The code of the iPhone is not changed; only the version of the push part is.

1. Build and start Spixi from this branch on the iPhone. If Xcode or the build says that the signature of OneSignal changed: that is known (a new identity of the maker), accept it once.
   You should see: The app starts and shows the chats of the test account.
2. Account › Developer. Tap **Send log**.
   You should see: The share sheet opens with **spixi-log.zip**: the build is new. (**spixi-log.txt** = the old build: stop.) Close it: send nothing.
3. Go to the Home screen and lock the iPhone. Send a message from another test account.
   You should see: One notification with the text and the name as before. Tap it: the chat opens.
4. Swipe Spixi away from the list of open apps. Send another message.
   You should see: One notification.
5. Open the chat, tap its name, tap **Mute**. Lock the iPhone. Send a third message.
   You should see: The same as in the build before (a muted chat shows no notification). Tap **Unmute** at the end.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- **An SDK that never answers**: `scripts/pins-pushfreeze/push-run.mjs` runs the real `SPushService.cs` and the real .NET source of OneSignal with a native SDK that never comes back: the main thread and the start of the node go on, in milliseconds. The tree before stands still in the same run.
- **The order** (handlers, consent, start, permission, tag), an SDK that fails, a sweep that comes too late: the same run and `PushWorkerTests`.
- **A part of the log that cannot be read**: `LogPartsTests`.
