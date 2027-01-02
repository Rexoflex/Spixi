/* The deliberate breaks of a-setup.mjs and of eval.mjs. BY HAND (kind eval needs what eval.mjs needs):
 *   node scripts/pins-winsetup/breaks.mjs [<id> ...] [--dry]  (pins-macshare/break-kit.mjs) */
import { runBreaks } from '../pins-macshare/break-kit.mjs';

const ISS = 'installer/windows/spixi.iss', PS = 'scripts/device/spixi-next.ps1';
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const E = (id, file, why, find, replace, red) => ({ id, kind: 'eval', file, why, find, replace, red });
const LAST = '; There is no InstallDelete';

runBreaks('pins-winsetup/a-setup', 'winsetup', [
  P('a1', ISS, 'Next takes the entry of Spixi', '#define Id "com.ixilabs.spixi.next"', '#define Id "com.ixilabs.spixi"', { w1: ['next'] }),
  P('a2', 'Spixi/Meta/AppEdition.cs', 'the account of Next moves', 'DataFolder = "Spixi Next";', 'DataFolder = "SpixiNext";', { w1: ['next'] }),
  P('a3', ISS, 'the last sentence names no folder', 'UninstalledAll=%1 was removed.%n%nYour account was not: if you made one, it is still in your Documents, in the folder "{#Name}".', 'UninstalledAll=%1 was removed.', { w1: ['texts'] }),
  P('b1', ISS, 'the uninstaller deletes the account', LAST, '[UninstallDelete]\nType: filesandordirs; Name: "{userdocs}\\{#Name}"\n' + LAST, { w2: ['sections'] }),
  P('b2', ISS, 'the code deletes a folder', '    Abort;', "    Abort;\n  DelTree(ExpandConstant('{userdocs}\\{#Name}'), True, True, True);", { w2: ['calls'] }),
  P('b3', ISS, 'the app starts with Windows', '; WorkingDir: "{app}"; Tasks: desktopicon', '; WorkingDir: "{app}"; Tasks: desktopicon\nName: "{userstartup}\\{#Name}"; Filename: "{app}\\Spixi.exe"', { w2: ['start'] }),
  P('b4', ISS, 'a silent run starts the app', 'Description: "Start {#Name}"; Flags: nowait postinstall skipifsilent', 'Flags: nowait', { w2: ['run'] }),
  P('c1', ISS, 'an administrator is asked', 'PrivilegesRequired=lowest', 'PrivilegesRequired=admin', { w3: ['user'] }),
  P('c2', ISS, 'Windows closes the app', 'CloseApplications=no', 'CloseApplications=force', { w3: ['closes'] }),
  P('c3', ISS, 'the app inherits the guard', 'RedirectionGuard=no', 'RedirectionGuard=yes', { w3: ['guard'] }),
  P('c4', ISS, 'a cancel in the middle', 'AllowCancelDuringInstall=no', '', { w3: ['whole'] }),
  P('d1', ISS, 'an uninstall of an open app', '(CurUninstallStep = usUninstall) and not AskToClose', 'False', { w4: ['uninstall'] }),
  P('d2', PS, 'an installer that is in no commit', '-- Spixi scripts installer ', '-- Spixi scripts ', { w5: ['commit'] }),
  P('d3', PS, 'Inno Setup is looked for after the build', "    $iscc = Inno-Setup; $sign = Sign-Command\n", '', { w5: ['first'] }),
  E('e1', ISS, 'the version number decides', 'Excludes: "\\Spixi.exe,\\ixian.cfg,*.pdb"; Flags: ignoreversion recursesubdirs', 'Excludes: "\\Spixi.exe,\\ixian.cfg,*.pdb"; Flags: recursesubdirs', ['update: the new files, also with the same version number']),
  E('e2', ISS, 'ixian.cfg is packed', '\\ixian.cfg,', '', ['install: Spixi Next', 'install: Spixi beside it', 'update: the new files, also with the same version number', 'uninstall: only what was installed']),
  E('e3', ISS, 'an update of an open app', 'else if not AskToClose then', 'else if False then', ['open: an update stops and changes nothing']),
  E('e6', ISS, 'an uninstall of an open app', '(CurUninstallStep = usUninstall) and not AskToClose', 'False', ['open: an uninstall stops and changes nothing']),
  E('e7', ISS, 'any folder', "if CompareText(WizardDirValue, ExpandConstant('{userpf}\\{#Name}')) <> 0 then", 'if False then', ['install: another folder is refused', 'open: an update stops and changes nothing', 'open: an uninstall stops and changes nothing', 'open: the other app is not asked', 'update: the new files, also with the same version number', 'uninstall: only what was installed', 'uninstall: Spixi']),
  E('e4', ISS, 'one entry for both apps', '#define Id "com.ixilabs.spixi.next"', '#define Id "com.ixilabs.spixi"', ['install: Spixi Next', 'install: Spixi beside it', 'uninstall: only what was installed']),
  E('e5', ISS, 'the account is deleted', LAST, '[UninstallDelete]\nType: filesandordirs; Name: "{userdocs}\\{#Name}"\n' + LAST, ['uninstall: only what was installed', 'uninstall: Spixi']),
  E('f1', PS, 'the PC needs .NET', "'-p:SelfContained=true', ", '', ['script: Spixi Next', 'script: the SHA-256 fits', 'script: what it made installs', 'script: Spixi', 'script: a runtime that is not whole', 'script: Inno Setup fails']),
  E('f2', PS, 'a failed Inno Setup is not seen', '$code -eq 0 -and (Test-Path $made)', '$true', ['script: Inno Setup fails']),
]);
