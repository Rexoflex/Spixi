; The installer of Spixi and of Spixi Next for Windows, a script for Inno Setup (https://jrsoftware.org/isinfo.php).
; scripts/device/spixi-next.ps1 -Step windows-setup builds the app and runs this script. By hand, and what the installer writes: docs/windows-installer.md.
;   /DEdition=Next or Spixi    which of the two apps
;   /DAppDir=<folder>          the built app: Spixi.exe with the .NET runtime and the pages beside it
;   /DAppVersion=<text>        the version that Windows shows
;   /DIconFile=<file.ico>      the icon of the installer
;   /DSign                     signs Spixi.exe, the installer and the uninstaller with the sign tool "spixi" of the command line

#if Ver < EncodeVer(7, 1, 1)
  #error This script needs Inno Setup 7.1.1 or newer
#endif
#if !Defined(Edition) || !Defined(AppDir) || !Defined(AppVersion) || !Defined(IconFile)
  #error Edition, AppDir, AppVersion and IconFile are needed, see the head of this file
#endif

; The two apps differ in these two lines and in the icon. Name is also the name of the account folder in Documents.
#if Edition == "Next"
  #define Id "com.ixilabs.spixi.next"
  #define Name "Spixi Next"
#elif Edition == "Spixi"
  #define Id "com.ixilabs.spixi"
  #define Name "Spixi"
#else
  #error Edition is Next or Spixi
#endif

[Setup]
AppId={#Id}
AppName={#Name}
AppVersion={#AppVersion}
AppPublisher=Ixian
AppPublisherURL=https://www.spixi.io
; For one user, with no question for an administrator: %LOCALAPPDATA%\Programs is the folder of Windows for such apps.
PrivilegesRequired=lowest
DefaultDirName={userpf}\{#Name}
UsePreviousAppDir=no
DisableDirPage=yes
DisableProgramGroupPage=yes
SetupArchitecture=x64
MinVersion=10.0.17763
; Windows would close a running app by itself. Here the user closes it: AskToClose below.
CloseApplications=no
; A cancel while the files are copied would leave a mix of the old and the new version.
AllowCancelDuringInstall=no
; The app that the last page starts would inherit this guard, and then it could not open a Documents folder that lies behind a junction.
; The guard is for an installer that writes, with administrator rights, where others can write too. This one writes into the folder of its user.
RedirectionGuard=no
WizardStyle=modern
SetupIconFile={#IconFile}
UninstallDisplayIcon={app}\Spixi.exe
UninstallDisplayName={#Name}
Compression=lzma2/max
SolidCompression=yes
#ifdef Sign
SignTool=spixi
#endif

[Messages]
ConfirmUninstall=Remove %1 from this PC?%n%nYour account stays: if you made one, it is in your Documents, in the folder "{#Name}".
UninstalledAll=%1 was removed.%n%nYour account was not: if you made one, it is still in your Documents, in the folder "{#Name}".
UninstalledMost=%1 was removed, but for some files that were not part of it or are in use.%n%nYour account was not removed: if you made one, it is still in your Documents, in the folder "{#Name}".

[Tasks]
Name: desktopicon; Description: "Put an icon on the desktop"; Flags: unchecked

[Files]
; ignoreversion: two builds can have the same version number, and without it the old Spixi.dll would stay.
; A file that a newer version no longer has stays until the uninstall. Nothing uses it: .NET loads what Spixi.deps.json names, and the app opens its pages by name.
; An ixian.cfg beside Spixi.exe is made by hand and can name another account folder: it is never put there and never replaced.
Source: "{#AppDir}\*"; DestDir: "{app}"; Excludes: "\Spixi.exe,\ixian.cfg,*.pdb"; Flags: ignoreversion recursesubdirs
Source: "{#AppDir}\Spixi.exe"; DestDir: "{app}"; Flags: ignoreversion signonce

[Icons]
Name: "{userprograms}\{#Name}"; Filename: "{app}\Spixi.exe"; WorkingDir: "{app}"
Name: "{userdesktop}\{#Name}"; Filename: "{app}\Spixi.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\Spixi.exe"; WorkingDir: "{app}"; Description: "Start {#Name}"; Flags: nowait postinstall skipifsilent; Check: HasWebView2
Filename: "https://developer.microsoft.com/microsoft-edge/webview2/"; Description: "Open the page of Microsoft now"; Flags: shellexec nowait postinstall skipifsilent; Check: not HasWebView2

; There is no InstallDelete and no UninstallDelete section: only files that this installer wrote are ever removed.

[Code]
const
  WebView2 = 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';

// The app draws every page with Microsoft Edge WebView2. Windows 11 has it, and most PCs with Windows 10.
function HasWebView2: Boolean;
var
  Version: String;
begin
  Result := (RegQueryStringValue(HKLM32, WebView2, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0'))
    or (RegQueryStringValue(HKCU, WebView2, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0'));
end;

// Windows lets nobody write to the file of a running program. This sees only the Spixi.exe of this folder, not the other app and not an unpacked copy.
function AppRuns: Boolean;
var
  Exe: String;
begin
  Exe := ExpandConstant('{app}\Spixi.exe');
  Result := False;
  if FileExists(Exe) then
    try
      TFileStream.Create(Exe, fmOpenReadWrite or fmShareDenyNone).Free;
    except
      Result := True;
    end;
end;

// True when the app is closed, False when the user cancels. With /SUPPRESSMSGBOXES nobody is asked, and the answer is Cancel.
function AskToClose: Boolean;
begin
  Result := not AppRuns;
  while not Result do begin
    if SuppressibleMsgBox('{#Name} is open. Close its window, wait a moment, then try again.', mbInformation, MB_RETRYCANCEL, IDCANCEL) = IDCANCEL then
      exit;
    Result := not AppRuns;
  end;
end;

// The folder is a fixed one: with /DIR= on the command line the program could land in the folder of an account or of the other app.
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if CompareText(WizardDirValue, ExpandConstant('{userpf}\{#Name}')) <> 0 then
    Result := '{#Name} can only be installed in ' + ExpandConstant('{userpf}\{#Name}') + '. Nothing was changed.'
  else if not AskToClose then
    Result := '{#Name} is open. Nothing was changed.';
end;

// This comes after the question of the uninstaller and before the first file is removed.
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if (CurUninstallStep = usUninstall) and not AskToClose then
    Abort;
end;

procedure CurPageChanged(CurPageID: Integer);
begin
  if (CurPageID = wpFinished) and not HasWebView2 then
    WizardForm.FinishedLabel.Caption := '{#Name} is installed, but this PC has no Microsoft Edge WebView2, and without it the app shows nothing. '
      + 'Get the "Evergreen Bootstrapper" from the page of Microsoft, run it, then start {#Name} from the start menu.';
end;
