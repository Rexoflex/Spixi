# The installer for Windows

One file that a person clicks: it installs Spixi, or Spixi Next, for that person, with no question for an administrator. The .NET runtime is inside. `installer/windows/spixi.iss` is the whole installer, a script for [Inno Setup](https://jrsoftware.org/isinfo.php).

## Make it
You need a Windows PC that builds the app (`README.md`, "Build Instructions"; Ixian-Core lies beside this repository), and Inno Setup 7.1.1 or a newer 7 from its [official page](https://jrsoftware.org/isdl.php). Close Visual Studio, and run this in the folder of the repository:
```
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\spixi-next.ps1 -Step windows-setup
```
This makes Spixi Next; with `-App Spixi` it makes Spixi. The result is in `Claude outputs\_transfer` beside the repository: the installer, a `.sha256` file, and a text file with each check. The app is built from a commit: with changed files in this repository the step stops. Changed files in Ixian-Core are only reported (`coreChanged`): do not give such a file away. The first build gets the .NET runtime from nuget.org, as each build gets its packages.

## What it writes, and where
| | Spixi Next | Spixi |
|---|---|---|
| The program | `%LOCALAPPDATA%\Programs\Spixi Next` | `%LOCALAPPDATA%\Programs\Spixi` |
| Start menu; desktop only when picked | Spixi Next | Spixi |
| Entry in "Installed apps" (`HKCU`, Uninstall) | `com.ixilabs.spixi.next_is1` | `com.ixilabs.spixi_is1` |
| **The account, written by the app, never by the installer** | `Documents\Spixi Next` | `Documents\Spixi` |
| Settings and password store, written by the app | `%LOCALAPPDATA%\Ixian\com.ixilabs.spixi.next` | `%LOCALAPPDATA%\Ixian\com.ixilabs.spixi` |
| Page store, written by the app | `%LOCALAPPDATA%\Spixi Next\WebView2` | `%LOCALAPPDATA%\Spixi\WebView2` |

- **Update:** run the newer installer. It replaces the program and touches nothing that the app wrote. It does not look for the newer one: an old installer puts the old program back. Did it stop part-way (a file was held by another program): run it again.
- **Uninstall:** it removes the files that the installer wrote, and nothing else. The account stays, and the last message says where. To remove the account too, use **Delete account** in the app first.
- **The app is open:** both ask to close it and wait. They never end it. A run with `/VERYSILENT /SUPPRESSMSGBOXES` asks nobody and stops with an error code.
- **A Spixi that was unpacked from a zip** stays as it is. The program is then there two times, and both use the one account folder. Start the installed one, and delete the unpacked folder when you like: no account is in it, unless an `ixian.cfg` in it names another account folder.
- Start it with a double-click, not "as administrator": it is for the user who runs it. The folder is fixed, another one is refused. Nothing starts with Windows, and the installer sends nothing and loads nothing.
- **WebView2:** the app needs Microsoft Edge WebView2. Windows 11 has it, and most PCs with Windows 10. Where it is missing, the last page says so and opens the page of Microsoft.

## Sign it
Put `spixi-windows-signing.txt` into your user folder, outside the repository:
```
certificate=<the name of the certificate in the certificate store of Windows>
timestamp=<the address of the time server of its issuer>
```
The step then signs `Spixi.exe`, the installer and the uninstaller with `signtool` of the Windows SDK, and checks the first two. Without the file the result says "not signed", and Windows warns at the first start.

## Parts of others in the file
- **The .NET runtime,** with the two licence texts of the .NET SDK beside the program. [Most of it is MIT; `coreclr.dll` and some files of its window part have terms of Microsoft](https://github.com/dotnet/core/blob/main/license-information-windows.md).
- **The Windows App SDK of Microsoft,** as in the zip. Read the terms of Microsoft before you give the file to the public: they ask something of whoever gives these files away.
- **The libraries of the app:** their texts are in the folder `licenses` beside the program. **Inno Setup:** its [licence](https://github.com/jrsoftware/issrc/blob/main/license.txt) lets anybody give an installer away; its makers ask companies to buy a licence.
