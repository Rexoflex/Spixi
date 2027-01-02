/* ==== The installer for Windows: installer/windows/spixi.iss and the step windows-setup of scripts/device/spixi-next.ps1.
 *   w1 names    each edition has the app id of the project and, as its name, the account folder that the app uses on Windows: the texts of the uninstaller name it.
 *   w2 account  the installer has no way to delete, run or close anything by itself: no such section, no such call, no entry for the start of Windows.
 *   w3 setup    for one user, without an administrator, in one fixed folder; Windows closes nothing, and nobody can cancel in the middle of the files; each file is
 *                replaced whatever its version number, and ixian.cfg is never packed.
 *   w4 asks     an update and an uninstall both stop while the app is open, the uninstall after its own question, and /SUPPRESSMSGBOXES gives the answer "Cancel".
 *   w5 script   the step packs the .NET runtime, looks for Inno Setup before the build, builds only from a commit that holds the installer, and loads nothing.
 * LIMITS (source text): no installer is made here. eval.mjs makes and runs them by hand, under Wine. Deliberate breaks: breaks.mjs. */
import { count, failing } from '../pins-macshare/kit.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';
import { EDITION, editionConsts } from '../lib/app-edition.mjs';

export default async function ({ ok, root, readFileSync, existsSync, join }) {
  const rd = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n') : '');
  const row = (id, text, f) => { let o; try { o = f(); } catch (e) { o = { ['threw ' + e.message]: false }; } const bad = failing(o); ok(bad.length === 0, '★ winsetup ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const raw = rd('installer/windows/spixi.iss'), iss = raw.replace(/^\s*(;|\/\/).*$/gm, ''), ps = rd('scripts/device/spixi-next.ps1').replace(/^\s*#.*$/gm, '');
  const csproj = stripXmlComments(rd('Spixi/Spixi.csproj')), targets = stripXmlComments(rd('Spixi/SpixiNext.targets')), edition = rd(EDITION);
  const part = (name) => (new RegExp('^\\[' + name + '\\]\\n([\\s\\S]*?)(?=^\\[\\w+\\]|(?![\\s\\S]))', 'm').exec(iss) || ['', ''])[1], lines = (name) => part(name).split('\n').filter((l) => l.trim());
  const set = (key) => (new RegExp('^' + key + '=(.*)$', 'm').exec(part('Setup')) || [])[1];
  const body = (head) => (new RegExp('^function ' + head + '[\\s\\S]*?^end;', 'm').exec(iss) || [''])[0];

  row('w1', 'the two editions: the id and the account folder of the app', () => {
    const of = (word) => { const m = new RegExp('Edition == "' + word + '"\\n\\s*#define Id "([^"]+)"\\n\\s*#define Name "([^"]+)"').exec(iss) || []; return m[1] + '|' + m[2]; };
    const id = (t) => (/<ApplicationId>([^<]+)</.exec(t) || [])[1], folder = (...w) => editionConsts(edition, ['WINDOWS', ...w]).DataFolder;
    return {
      next: of('Next') === id(targets) + '|' + folder('SPIXI_NEXT'), spixi: of('Spixi') === id(csproj) + '|' + folder(), key: set('AppId') === '{#Id}', place: set('DefaultDirName') === '{userpf}\\{#Name}',
      texts: ['ConfirmUninstall', 'UninstalledAll', 'UninstalledMost'].every((k) => new RegExp('^' + k + '=.*account.*Documents, in the folder "\\{#Name\\}"', 'm').test(part('Messages'))),
    };
  });
  row('w2', 'nothing is deleted, run or closed but by the user', () => ({
    sections: (iss.match(/^\[\w+\]$/gm) || []).join('') === '[Setup][Messages][Tasks][Files][Icons][Run][Code]',
    calls: !/\b(DelTree|DeleteFile|RemoveDir|RenameFile|SaveStringToFile|RegDelete\w*|RegWrite\w*|Exec\w*|ShellExec\w*|Download\w*|external|TerminateProcess|taskkill)\b/i.test(part('Code')),
    run: lines('Run').length === 2 && lines('Run').every((l) => /Flags: [^;]*\bpostinstall\b[^;]*\bskipifsilent\b/.test(l)),
    start: !/startup/i.test(iss),
    flags: !/deleteafterinstall|uninsremovereadonly|restartreplace/i.test(iss),
  }));
  row('w3', 'for one user, and an update replaces each file', () => ({
    user: set('PrivilegesRequired') === 'lowest' && !/PrivilegesRequiredOverridesAllowed/.test(iss),
    closes: set('CloseApplications') === 'no',
    whole: set('AllowCancelDuringInstall') === 'no',
    guard: set('RedirectionGuard') === 'no',
    folder: set('UsePreviousAppDir') === 'no' && set('DisableDirPage') === 'yes' && /if CompareText\(WizardDirValue, ExpandConstant\('\{userpf\}\\\{#Name\}'\)\) <> 0 then\s+Result := '/.test(body('PrepareToInstall')),
    windows: !!set('MinVersion') && csproj.includes('<TargetPlatformMinVersion Condition="$([MSBuild]::GetTargetPlatformIdentifier(\'$(TargetFramework)\')) == \'windows\'">' + set('MinVersion') + '.0<'),
    files: lines('Files').length === 2 && lines('Files').every((l) => /Flags: ignoreversion\b/.test(l) && /DestDir: "\{app\}"/.test(l)),
    cfg: lines('Files')[0].includes('Excludes: "\\Spixi.exe,\\ixian.cfg,*.pdb"'),
    desktop: lines('Tasks').length === 1 && /Flags: unchecked$/.test(lines('Tasks')[0]),
  }));
  row('w4', 'an open app is asked for, never ended', () => ({
    install: /if not AskToClose then\s+Result := '/.test(body('PrepareToInstall')),
    uninstall: /procedure CurUninstallStepChanged[^]*?if \(CurUninstallStep = usUninstall\) and not AskToClose then\s+Abort;/.test(iss),
    loop: /while not Result do begin/.test(body('AskToClose')) && /MB_RETRYCANCEL, IDCANCEL\) = IDCANCEL then\s+exit;\s+Result := not AppRuns;/.test(body('AskToClose')),
    test: body('AppRuns').includes("ExpandConstant('{app}\\Spixi.exe')") && body('AppRuns').includes('fmOpenReadWrite'),
  }));
  row('w5', 'the step of the build script', () => {
    const step = (/^ {2}'windows-setup' \{\n([\s\S]*?)^ {2}\}/m.exec(ps) || ['', ''])[1];
    return {
      ascii: raw.length > 1000 && /^[\x0A\x0D\x20-\x7E]*$/.test(raw),
      runtime: step.includes("Windows-App '-Setup.exe' @('-p:SelfContained=true', ('-p:TargetFrameworks=' + $winTfm))") && step.includes('{ Runtime-Check }'),
      first: step.trimStart().startsWith('$iscc = Inno-Setup; $sign = Sign-Command'),
      commit: ps.includes('status --porcelain -- Spixi scripts installer '),
      loads: !/Invoke-WebRequest|Invoke-RestMethod|WebClient|Start-BitsTransfer|winget|curl|choco/i.test(ps),
      one: count(ps, 'Windows-App ') === 2 && count(ps, "'installer\\windows\\spixi.iss'") === 1,
    };
  });
}
