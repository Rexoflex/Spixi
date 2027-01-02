/* The installer for Windows, RUN. BY HAND, not a pin: it needs Wine with Inno Setup 7.1.1 in it, PowerShell 7 and `dotnet` (no workload, no network).
 *   WINEPREFIX=<prefix> DISPLAY=<a display> [PWSH=<pwsh>] node scripts/pins-winsetup/eval.mjs
 *   install   installer/windows/spixi.iss, compiled by the real compiler for both apps; the installers then install, update and uninstall, silent. Spixi.exe is
 *             the notepad of Wine. In each case the account folders, an unpacked copy and the files of the user are compared byte for byte.
 *   script    scripts/device/spixi-next.ps1 -Step windows-setup in a small git copy. Stand-ins: `dotnet` (it writes an output folder), `cmd`, the list of
 *             installed apps. The compiler is the real one.
 * One run at a time: it looks for the open app in the list of all processes.
 * LIMIT: Wine is not Windows: the looks, SmartScreen, a signature and the app itself are for the walk. Nothing of the prefix is kept but the compiler. Exit 0 = every case held. */
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), prefix = process.env.WINEPREFIX || '', pwsh = process.env.PWSH || 'pwsh';
const users = join(prefix, 'drive_c', 'users'), user = existsSync(users) && readdirSync(users).filter((u) => u !== 'Public')[0];
if (!user) { console.error('no Wine prefix: set WINEPREFIX'); process.exit(2); }
const home = join(users, user), iscc = join(home, 'AppData/Local/Programs/Inno Setup 7/ISCC.exe');
for (const d of ['Documents', 'Desktop', 'AppData/Local']) if (!realpathSync(join(home, d)).startsWith(realpathSync(prefix) + '/')) { console.error(d + ' of the prefix is a link to a real folder: unlink it, this test deletes there'); process.exit(2); }
if (!existsSync(iscc)) { console.error('no Inno Setup 7 in the prefix'); process.exit(2); }
const top = realpathSync(mkdtempSync(join(tmpdir(), 'win setup Ž ')));   // a space and another letter in each path
const env = { ...process.env, WINEDEBUG: '-all', LC_ALL: 'C.UTF-8', NO_COLOR: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' };
const wine = (...a) => spawnSync('wine', a, { env, encoding: 'utf8' }).status;
const win = (p) => 'Z:' + p.replace(/\//g, '\\');
const put = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, bad = 0;
const say = (name, got, want) => { const good = JSON.stringify(got) === JSON.stringify(want); n += 1; if (!good) bad += 1; console.log((good ? '✓ ' : '✗ ') + name + ' → ' + JSON.stringify(got) + (good ? '' : '   wanted ' + JSON.stringify(want))); };
const list = (dir) => existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => statSync(join(dir, f)).isFile()).map((f) => f.replace(/\\/g, '/')).sort() : [];
const sums = (...dirs) => dirs.map((d) => list(d).map((f) => f + ' ' + createHash('sha256').update(readFileSync(join(d, f))).digest('hex')));

const programs = join(home, 'AppData/Local/Programs'), menu = join(home, 'AppData/Roaming/Microsoft/Windows/Start Menu/Programs');
const APPS = { Next: { name: 'Spixi Next', id: 'com.ixilabs.spixi.next', icon: 'Spixi/Resources/AppIcon/next/orange/appicon_windows.ico' }, Spixi: { name: 'Spixi', id: 'com.ixilabs.spixi', icon: 'Spixi/Platforms/Windows/appicon_windows.ico' } };
const at = (a) => join(programs, APPS[a].name), docs = (a) => join(home, 'Documents', APPS[a].name), settings = (a) => join(home, 'AppData/Local/Ixian', APPS[a].id);
const unpacked = join(home, 'Desktop', 'Spixi unpacked'), mine = [docs('Next'), docs('Spixi'), settings('Next'), settings('Spixi'), unpacked];
const clean = () => { for (const d of [at('Next'), at('Spixi'), ...mine]) rmSync(d, { recursive: true, force: true }); for (const a of ['Next', 'Spixi']) rmSync(join(menu, APPS[a].name + '.lnk'), { force: true }); };
const entry = (a) => { const t = spawnSync('wine', ['reg', 'query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\' + APPS[a].id + '_is1'], { env, encoding: 'utf8' }); return t.status === 0 ? (/DisplayName\s+REG_SZ\s+(.*?)\r?\n/.exec(t.stdout) || [])[1] : 'none'; };
const silent = (file, ...more) => wine(file, '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', ...more);
const uninstall = async (a) => { const code = silent(join(at(a), 'unins000.exe')); await sleep(1500); return code; };   // the uninstaller removes itself a moment later
const compile = (a, app, version, out) => wine(iscc, '/Qp', '/DEdition=' + a, '/DAppDir=' + win(app), '/DAppVersion=' + version, '/DIconFile=' + win(join(root, APPS[a].icon)), '/O' + win(top), '/F' + out, win(join(root, 'installer/windows/spixi.iss')));

/* ---- install ---- */
const one = join(top, 'one'), two = join(top, 'two'), FILES = ['Spixi.dll', 'Spixi.exe', 'html/chat.html', 'unins000.dat', 'unins000.exe'];
for (const [dir, word] of [[one, 'first'], [two, 'second']]) {
  put(join(dir, 'html/chat.html'), word); put(join(dir, 'Spixi.pdb'), 'x'); put(join(dir, 'ixian.cfg'), 'userFolder = other');
  cpSync(join(prefix, 'drive_c/windows/system32/notepad.exe'), join(dir, 'Spixi.exe'));
  cpSync(join(prefix, 'drive_c/windows/system32/version.dll'), join(dir, 'Spixi.dll'));   // a file with a version number, the same in both builds
  writeFileSync(join(dir, 'Spixi.dll'), Buffer.concat([readFileSync(join(dir, 'Spixi.dll')), Buffer.from(word)]));
}
clean();
for (const d of mine) { put(join(d, 'spixi.wal'), 'wallet of ' + d); put(join(d, 'html/chat.html'), 'page of ' + d); }
const before = JSON.stringify(sums(...mine)), same = () => JSON.stringify(sums(...mine)) === before, read = (f) => (existsSync(f) ? readFileSync(f).toString('latin1') : 'none'), shown = (a) => read(join(at(a), 'html/chat.html')), dll = (a) => (/(first|second|none)$/.exec(read(join(at(a), 'Spixi.dll'))) || [])[1];
say('compile: both apps', [compile('Next', one, '1', 'n1'), compile('Next', two, '1', 'n2'), compile('Spixi', one, '1', 's1')], [0, 0, 0]);
say('compile: another edition is refused', compile('Next', one, '1', 'x') === 0 && wine(iscc, '/Qp', '/DEdition=Other', '/DAppDir=' + win(one), '/DAppVersion=1', '/DIconFile=x', win(join(root, 'installer/windows/spixi.iss'))) !== 0, true);
say('install: Spixi Next', { code: silent(join(top, 'n1.exe')), files: list(at('Next')), entry: entry('Next'), menu: existsSync(join(menu, 'Spixi Next.lnk')), desktop: existsSync(join(home, 'Desktop/Spixi Next.lnk')), same: same() }, { code: 0, files: FILES, entry: 'Spixi Next', menu: true, desktop: false, same: true });
say('install: Spixi beside it', { code: silent(join(top, 's1.exe')), files: list(at('Spixi')), entry: [entry('Spixi'), entry('Next')], menu: existsSync(join(menu, 'Spixi.lnk')), same: same() }, { code: 0, files: FILES, entry: ['Spixi', 'Spixi Next'], menu: true, same: true });
say('install: another folder is refused', { refused: silent(join(top, 'n2.exe'), '/DIR=C:\\users\\' + user + '\\Documents\\Spixi Next') !== 0, shown: shown('Next'), same: same() }, { refused: true, shown: 'first', same: true });
put(join(at('Next'), 'ixian.cfg'), 'of the user');
const app = spawn('wine', [join(at('Next'), 'Spixi.exe')], { env, stdio: 'ignore', detached: true }); await sleep(3000);
const open = () => spawnSync('pgrep', ['-f', 'Programs.Spixi Next.Spixi.exe'], { encoding: 'utf8' }).stdout.trim() !== '';
say('open: an update stops and changes nothing', { was: open(), refused: silent(join(top, 'n2.exe')) !== 0, shown: shown('Next'), open: open(), same: same() }, { was: true, refused: true, shown: 'first', open: true, same: true });
say('open: an uninstall stops and changes nothing', { refused: (await uninstall('Next')) !== 0, files: list(at('Next')).length, open: open(), same: same() }, { refused: true, files: FILES.length + 1, open: true, same: true });
say('open: the other app is not asked', { code: silent(join(top, 's1.exe')), open: open(), same: same() }, { code: 0, open: true, same: true });
spawnSync('pkill', ['-f', 'Programs.Spixi Next.Spixi.exe']); await sleep(1500); app.unref();
say('update: the new files, also with the same version number', { code: silent(join(top, 'n2.exe')), shown: shown('Next'), dll: dll('Next'), cfg: read(join(at('Next'), 'ixian.cfg')), same: same() }, { code: 0, shown: 'second', dll: 'second', cfg: 'of the user', same: true });
say('uninstall: only what was installed', { code: await uninstall('Next'), left: list(at('Next')), entry: [entry('Next'), entry('Spixi')], menu: [existsSync(join(menu, 'Spixi Next.lnk')), existsSync(join(menu, 'Spixi.lnk'))], other: list(at('Spixi')).length, same: same() }, { code: 0, left: ['ixian.cfg'], entry: ['none', 'Spixi'], menu: [false, true], other: FILES.length, same: true });
say('uninstall: Spixi', { code: await uninstall('Spixi'), folder: existsSync(at('Spixi')), entry: entry('Spixi'), same: same() }, { code: 0, folder: false, entry: 'none', same: true });
clean();

/* ---- script ---- */
const sh = (cwd, ...a) => spawnSync(a[0], a.slice(1), { cwd, env, encoding: 'utf8' }), repo = join(top, 'tree', 'Spixi'), core = join(top, 'tree', 'Ixian-Core'), bin = join(top, 'bin'), out = join(top, 'tree', 'Claude outputs', '_transfer');
for (const p of ['.gitignore', 'scripts/device/spixi-next.ps1', 'installer/windows/spixi.iss', 'Spixi/Spixi.csproj', 'Spixi/SpixiNext.targets', 'Spixi/Resources/Raw', ...Object.values(APPS).map((a) => a.icon)]) cpSync(join(root, p), join(repo, p), { recursive: true });
put(join(core, 'x'), 'x');
for (const d of [repo, core]) { sh(d, 'git', 'init', '-q'); sh(d, 'git', 'add', '-A'); sh(d, 'git', '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'x'); }
for (const a of ['Next', 'Spixi']) {   // what the script reads in Spixi.dll: the app id, the folder behind "the personal folder", the name for Windows
  const d = join(top, 'dll' + a); mkdirSync(d); cpSync(join(root, 'scripts/csh/nuget.config'), join(d, 'nuget.config'));
  put(join(d, 'p.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><TargetFramework>net$(BundledNETCoreAppTargetFrameworkVersion)</TargetFramework><AssemblyName>Spixi</AssemblyName><AssemblyTitle>' + APPS[a].name + '</AssemblyTitle></PropertyGroup></Project>');
  put(join(d, 'a.cs'), '[assembly: System.Reflection.AssemblyMetadata("Microsoft.Maui.ApplicationModel.AppInfo.PackageName", "' + APPS[a].id + '")]\npublic class X { public static string D = System.IO.Path.Combine(System.Environment.GetFolderPath(System.Environment.SpecialFolder.Personal), "' + APPS[a].name + '"); }\n');
  const r = sh(d, 'dotnet', 'build', '-c', 'Release', '-o', join(d, 'made')); if (r.status) { console.error(r.stdout); process.exit(2); }
}
const tool = (name, text) => { put(join(bin, name), '#!/bin/bash\n' + text); chmodSync(join(bin, name), 0o755); };
tool('cmd', 'd="${@: -1}"; d="${d:4}"; rm -rf "${d//\\\\//}"\n');
tool('dotnet', `echo "$@" > "${top}/calls.txt"; D=$(dirname "$2"); w=x64; n=Spixi; [[ "$*" == *SpixiNext=true* ]] && w=Next && n=Next
T=net10.0-windows10.0.19041.0; B="$D/bin/$w/Release/$T/win-x64"; O="$D/obj/$w/Release/$T/win-x64"; mkdir -p "$B" "$O/spixi-strip/html"; echo stripped > "$O/spixi-strip/html/spixi.tokens.css"
cp "${top}/dll$n/made/Spixi.dll" "$B/Spixi.dll"; cp "$B/Spixi.dll" "$B/Spixi.exe"; echo x > "$B/Spixi.pdb"
k=frameworks; if [[ "$*" == *SelfContained=true* ]]; then k=includedFrameworks; for f in hostfxr hostpolicy coreclr System.Private.CoreLib; do [ "$DROP" = $f ] || echo x > "$B/$f.dll"; done; fi
printf '{ "runtimeOptions": { "%s": [ { "name": "Microsoft.NETCore.App", "version": "10.0.1" } ] } }' $k > "$B/Spixi.runtimeconfig.json"
echo "gate (O-35): passed"; echo "Spixi store-release gate (O-35): passed"; [ $n = Next ] && echo "Spixi Next gate: passed - com.ixilabs.spixi.next, build 1, $T."; exit \${FAIL:-0}\n`);
for (const f of ['LICENSE.txt', 'ThirdPartyNotices.txt']) put(join(bin, f), f);
tool('ISCC.exe', `a=(); for x in "$@"; do case "$x" in /tmp/*) x="Z:$x";; /O/*) x="/OZ:\${x#/O}";; /D*=/*) x="\${x%%=*}=Z:\${x#*=}";; esac; a+=("$x"); done; [ -n "$NOSETUP" ] && exit 2; exec wine "${iscc}" "\${a[@]}"\n`);
put(join(top, 'run.ps1'), `param([string]$App, [string]$Inno)
[void](New-PSDrive -Name HKCU -PSProvider FileSystem -Root '${top}/reg' -Scope Global); $global:v = $Inno
function global:Get-ItemProperty($Path) { [pscustomobject]@{ DisplayVersion = $global:v; InstallLocation = '${bin}/' } }
& '${repo}/scripts/device/spixi-next.ps1' -Step windows-setup -App $App\n`);
const key = join(top, 'reg/Software/Microsoft/Windows/CurrentVersion/Uninstall/Inno Setup 7_is1'); mkdirSync(key, { recursive: true }); mkdirSync(join(top, 'user'));
const step = (a, more = {}, version = '7.1.1') => {
  rmSync(join(top, 'calls.txt'), { force: true });
  const r = spawnSync(pwsh, ['-NoProfile', '-File', join(top, 'run.ps1'), a, version], { env: { ...env, PATH: bin + ':' + env.PATH, USERPROFILE: join(top, 'user'), ...more }, encoding: 'utf8' });
  const res = existsSync(join(out, 'spixi-next-windows-setup.txt')) ? readFileSync(join(out, 'spixi-next-windows-setup.txt'), 'utf8') : '';
  return { line: ((/RESULT=.*/.exec(res) || [r.stderr])[0]).replace(/[0-9a-f]{8}-Setup/, 'COMMIT-Setup').slice(0, 74), made: list(out).filter((f) => f.startsWith(APPS[a].name.replace(' ', '-') + '-0')).length, built: existsSync(join(top, 'calls.txt')), screen: r.stdout.trim().split('\n').pop() };
};
const first = step('Next'), calls = read(join(top, 'calls.txt'));
say('script: Spixi Next', { ...first, screen: / - not signed$/.test(first.screen), own: calls.includes(' -p:SelfContained=true -p:TargetFrameworks=net10.0-windows10.0.19041.0') && calls.includes(' -p:SpixiNext=true ') }, { line: 'RESULT=PASS Spixi-Next-0.9.22-1-COMMIT-Setup.exe', made: 2, built: true, screen: true, own: true });
say('script: the SHA-256 fits', sh(out, 'bash', '-c', 'sha256sum -c *.sha256').status, 0);
{ const f = list(out).find((x) => /^Spixi-Next.*exe$/.test(x)) || 'none', code = silent(join(out, f)), got = list(at('Next')); say('script: what it made installs', { code, pdb: got.some((x) => x.endsWith('.pdb')), texts: ['dotnet-LICENSE.txt', 'dotnet-ThirdPartyNotices.txt', 'coreclr.dll', 'html/chat.html'].every((x) => got.includes(x)), removed: await uninstall('Next') }, { code: 0, pdb: false, texts: true, removed: 0 }); }
{ const r = step('Spixi'); say('script: Spixi', { line: r.line, made: r.made, next: /SpixiNext/.test(read(join(top, 'calls.txt'))), kept: list(out).filter((f) => f.startsWith('Spixi-Next-')).length }, { line: 'RESULT=PASS Spixi-0.9.22-COMMIT-Setup.exe', made: 2, next: false, kept: 2 }); }
const no = (name, r, line, built = true) => say('script: ' + name, { line: r.line.slice(0, line.length), made: r.made, built: r.built }, { line, made: 0, built });
no('a failed build leaves no installer', step('Next', { FAIL: '1' }), 'RESULT=FAIL the build failed');
no('a runtime that is not whole', step('Next', { DROP: 'coreclr' }), 'RESULT=FAIL the .NET runtime is not complete: no coreclr.dll');
no('Inno Setup fails', step('Next', { NOSETUP: '1' }), 'RESULT=FAIL Inno Setup made no installer');
no('an older Inno Setup', step('Next', {}, '7.0.2'), 'RESULT=STOP this step needs Inno Setup 7.1.1', false);
rmSync(key, { recursive: true }); no('no Inno Setup', step('Next'), 'RESULT=STOP this step needs Inno Setup 7.1.1', false); mkdirSync(key);
put(join(top, 'user/spixi-windows-signing.txt'), 'certificate=x\n'); no('half a signing file', step('Next'), 'RESULT=STOP spixi-windows-signing.txt needs the two lines', false); rmSync(join(top, 'user/spixi-windows-signing.txt'));
rmSync(top, { recursive: true, force: true });
console.log('EVAL: ' + (bad ? bad + ' case(s) missed' : n + '/' + n + ' cases held'));
process.exit(bad ? 1 : 0);
