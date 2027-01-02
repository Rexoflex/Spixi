/* ==== Spixi Next: a second app beside Spixi (-p:SpixiNext=true), and Spixi as it is without the property (packet P188).
 *   n1 spixi     Meta/AppEdition.cs without SPIXI_NEXT gives the names, the key, the folder and the pages of Spixi, on all four platforms.
 *   n2 next      with SPIXI_NEXT each of them is another one, the store page names the app id of SpixiNext.targets, and IsStoreSpixi is false.
 *   n3 folder    the folder has a name of its own on Windows only: on Android both builds use the one that the backup rules and provider_paths.xml name.
 *   n4 uses      each place that differs asks AppEdition; no other C# file has the word SPIXI_NEXT or the id of Spixi Next.
 *   n5 project   Spixi.csproj names Spixi Next in one Import with its condition; SpixiNext.targets sets properties and items only with SpixiNext true.
 *   n6 manifest  SpixiNext.package.xml is Package.appxmanifest with the app id and the three names changed, and nothing else.
 *   n7 icon      each pick has its five files, the mark is the one of Spixi, the .ico has the seven sizes, and the pick is one word of SpixiNext.targets.
 *   n8 script    spixi-next.ps1 is plain ASCII, gives the password to the build by the name of a variable only, never uninstalls and never clears data, and the
 *                developer words that it looks for stand in the developer code of the app.
 * LIMITS (source text): neither MSBuild nor a C# compiler runs here. eval.mjs runs both by hand (it needs dotnet): the values of the four targets, each
 *   refusal of the gate, AppEdition compiled for each build. What the MAUI build makes of the manifest is read in the built files by
 *   scripts/device/spixi-next.ps1. Deliberate breaks: breaks.mjs. */
import { count, csTexts, failing, norm } from '../pins-macshare/kit.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';
import { EDITION, androidDataFolder, editionConsts, editionText } from '../lib/app-edition.mjs';

const ID = 'com.ixilabs.spixi', NEXT_ID = ID + '.next', ICONS = 'Spixi/Resources/AppIcon/', PICKS = ['night', 'orange', 'sign'];
const SPIXI = { Name: 'Spixi', WindowsInstanceKey: 'SpixiDesktopApp', AndroidStorePage: 'https://play.google.com/store/apps/details?id=' + ID + '&reviewId=0',
  UpdateHelpPage: 'https://www.spixi.io/download.html', DataFolder: 'Spixi' };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, existsSync, join, stripCode } = h;
  const rd = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8').replace(/^\uFEFF/, '') : '');
  const row = (id, text, f) => { let o; try { o = f(); } catch (e) { o = { ['threw ' + e.message]: false }; } const bad = failing(o); ok(bad.length === 0, '★ next1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const edition = rd(EDITION), targets = stripXmlComments(rd('Spixi/SpixiNext.targets')), csproj = stripXmlComments(rd('Spixi/Spixi.csproj'));
  const of = (...words) => editionConsts(edition, words);

  row('n1', 'Spixi keeps its names, key, folder and pages', () => ({
    windows: same(of('WINDOWS'), SPIXI),
    android: same(of('ANDROID'), SPIXI),
    apple: same(of('IOS'), SPIXI) && same(of('MACCATALYST'), SPIXI),
    store: /public static bool IsStoreSpixi => true;/.test(editionText(edition, ['WINDOWS'])),
    about: /public static string aboutVersion\(string version\) => version;/.test(editionText(edition, ['WINDOWS'])),
  }));
  row('n2', 'Spixi Next has its own', () => {
    const w = of('WINDOWS', 'SPIXI_NEXT'), t = editionText(edition, ['WINDOWS', 'SPIXI_NEXT']);
    return {
      each: Object.keys(SPIXI).every((k) => w[k] && w[k] !== SPIXI[k]) && Object.keys(w).length === Object.keys(SPIXI).length,
      name: w.Name === 'Spixi Next' && targets.includes('<ApplicationTitle>' + w.Name + '</ApplicationTitle>') && targets.includes('<AssemblyTitle>' + w.Name + '</AssemblyTitle>'),
      id: w.AndroidStorePage === 'https://play.google.com/store/apps/details?id=' + NEXT_ID && targets.includes('<SpixiNextId>' + NEXT_ID + '</SpixiNextId>') && targets.includes('<ApplicationId>$(SpixiNextId)</ApplicationId>'),
      notStore: /public static bool IsStoreSpixi => false;/.test(t),
      about: /aboutVersion\(string version\) => version\.Replace\("spixi-", "spixi-Spixi-Next-"\);/.test(t),
    };
  });
  row('n3', 'the folder: apart on Windows, and on Android the one that the backup rules name', () => {
    const android = androidDataFolder(edition, rd('Spixi/Meta/Config.cs')), xml = (f) => stripXmlComments(rd('Spixi/Platforms/Android/Resources/xml/' + f));
    const files = ['backup_rules.xml', 'data_extraction_rules.xml'].flatMap((f) => [...xml(f).matchAll(/domain="file" path="([^"]+)"/g)].map((m) => m[1]));
    return {
      windows: of('WINDOWS', 'SPIXI_NEXT').DataFolder === 'Spixi Next' && of('WINDOWS').DataFolder === 'Spixi',
      android: android === 'Spixi',
      rules: files.length > 50 && files.every((p) => p.startsWith('Documents/' + android + '/')),
      shared: xml('provider_paths.xml').includes('path="Documents/' + android + '/Downloads/"'),
    };
  });
  row('n4', 'each difference is asked of AppEdition, and stands nowhere else', () => {
    const cs = csTexts({ root, stripCode, readFileSync, readdirSync, join }), txt = (p) => (cs.find(([f]) => f === p) || ['', ''])[1];
    const one = (p, s) => count(txt(p), s) === 1, home = norm(txt('Spixi/Pages/Home/HomePage.xaml.cs'));
    return {
      readers: cs.length > 100,
      config: one('Spixi/Meta/Config.cs', 'SpecialFolder.Personal), AppEdition.DataFolder);') && one('Spixi/Meta/Config.cs', 'updateHelpUrl = AppEdition.UpdateHelpPage;') && one('Spixi/Meta/Config.cs', 'ratingAndroidUrl = AppEdition.AndroidStorePage;'),
      window: one('Spixi/Platforms/Windows/App.xaml.cs', 'AppInstance.FindOrRegisterForKey(AppEdition.WindowsInstanceKey);') && one('Spixi/Utils/DtTitleBarRules.cs', 'Title = SPIXI.Meta.AppEdition.Name;'),
      pageStore: one('Spixi/Utils/WebViewStoreRules.cs', 'Path.Combine(localAppData!, SPIXI.Meta.AppEdition.DataFolder, "WebView2")'),
      launcher: one('Spixi/Platforms/Android/MainActivity.cs', '[Activity(Label = SPIXI.Meta.AppEdition.Name,'),
      oldWallet: /private void movePersonalFiles\(\) \{ if \(!AppEdition\.IsStoreSpixi\) return;/.test(norm(txt('Spixi/App.xaml.cs'))),
      update: count(cs.map(([, t]) => t).join('\n'), 'UpdateVerify.start();') === 2 && one('Spixi/Meta/Node.cs', 'if (AppEdition.IsStoreSpixi) UpdateVerify.start();')
        && /if \(!UpdateVerify\.ready && !UpdateVerify\.error\) \{ return false;[^]*UpdateVerify\.start\(\);/.test(home),   // the second start waits for a first answer, and with no first start there is none
      rating: /private void checkForRating\(\) \{ if \(AppEdition\.IsStoreSpixi && \(/.test(home),
      about: one('Spixi/Pages/Settings/SettingsPage.xaml.cs', '"setVersion", AppEdition.aboutVersion(Config.version));'),
      nowhereElse: cs.filter(([f, t]) => f !== EDITION && /SPIXI_NEXT|spixi\.next/.test(t)).length === 0,
    };
  });
  row('n5', 'the project: one Import with its condition, and nothing acts without SpixiNext=true', () => {
    const imp = `<Import Project="SpixiNext.targets" Condition="'$(SpixiNext)' != '' or $(DefineConstants.Contains('SPIXI_NEXT'))" />`;
    const on = "'$(SpixiNext)' == 'true'", blocks = [...targets.matchAll(/^\t<(PropertyGroup|ItemGroup|Target)\b([^>]*)>/gm)];
    const gate = (/<Target Name="SpixiNextGate"[^>]*>([\s\S]*?)<\/Target>/.exec(targets) || ['', ''])[1];
    return {
      gateOnlyTests: count(gate, '<Error ') === 16 && count(gate, '<Message ') === 1 && count(gate, /<\w/g) === 17,
      oneImport: count(csproj, imp) === 1 && !/SpixiNext|SPIXI_NEXT/.test(csproj.replace(imp, '')),
      last: norm(csproj).endsWith(norm(imp) + ' </Project>'),
      blocks: blocks.length === 10 && blocks.every((b) => b[2].includes('Condition="' + on) || b[2].includes('Name="SpixiNextGate"')),
      gateFirst: /<Target Name="SpixiNextGate" BeforeTargets="SpixiStoreReleaseGate;SpixiStripReleaseHtml;PrepareForBuild">/.test(targets),
      folders: targets.includes('<OutputPath>bin\\Next\\$(Configuration)\\</OutputPath>') && targets.includes('<IntermediateOutputPath>obj\\Next\\$(Configuration)\\</IntermediateOutputPath>'),
    };
  });
  row('n6', 'the Windows manifest of Spixi Next is the one of Spixi with another id and name', () => {
    const was = rd('Spixi/Platforms/Windows/Package.appxmanifest'), now = rd('Spixi/Platforms/Windows/SpixiNext.package.xml');
    let t = was, each = true;
    for (const [a, b] of [['Name="' + ID + '"', 'Name="' + NEXT_ID + '"'], ['<DisplayName>Spixi<', '<DisplayName>Spixi Next<'], ['DisplayName="Spixi"', 'DisplayName="Spixi Next"'], ['ShortName="Spixi"', 'ShortName="Spixi Next"']]) { each = each && count(t, a) === 1; t = t.replace(a, b); }
    return { each, same: was !== '' && t === now, taken: count(targets, '<_MauiAppxManifest Include="Platforms\\Windows\\SpixiNext.package.xml" />') === 1, tested: /AfterTargets="_MauiGetAssemblyAttributesFromAppxManifest"/.test(targets) };
  });
  row('n7', 'the icon: three picks, the mark of Spixi, one word to change', () => {
    const marks = (s) => JSON.stringify([...stripXmlComments(s).matchAll(/ d="([^"]+)"/g)].map((m) => m[1])), dir = (p) => ICONS + 'next/' + p + '/';
    const sizes = (p) => { const b = readFileSync(join(root, p)), n = b.readUInt16LE(4); return Array.from({ length: n }, (_, i) => b[6 + 16 * i] || 256); };
    return {
      picks: same(readdirSync(join(root, ICONS + 'next')).sort(), PICKS),
      pick: PICKS.includes((/<SpixiNextIcon>(\w+)<\/SpixiNextIcon>/.exec(targets) || [])[1]),
      mark: marks(rd(ICONS + 'appiconfg.svg')).length > 500 && PICKS.every((p) => marks(rd(dir(p) + 'appiconfg.svg')) === marks(rd(ICONS + 'appiconfg.svg')) && marks(rd(dir(p) + 'appicon_ios.svg')) === marks(rd(ICONS + 'appicon_ios.svg')) && marks(rd(dir(p) + 'appicon_windows.svg')) === marks(rd(ICONS + 'appicon_windows.svg'))),
      ground: PICKS.every((p) => /<rect width="1024" height="1024" fill="#/.test(rd(dir(p) + 'appicon.svg')) && !/ d="/.test(stripXmlComments(rd(dir(p) + 'appicon.svg')))),
      differs: PICKS.every((p) => stripXmlComments(rd(dir(p) + 'appicon_windows.svg')) !== stripXmlComments(rd(ICONS + 'appicon_windows.svg'))),
      ico: PICKS.every((p) => same(sizes(dir(p) + 'appicon_windows.ico'), [16, 24, 32, 48, 64, 128, 256])),
      names: ['appicon.svg" ForegroundFile="$(SpixiNextIconDir)appiconfg.svg"', 'appicon_windows.svg"', 'appicon_ios.svg"'].every((s) => count(targets, 'Include="$(SpixiNextIconDir)' + s) === 1),
    };
  });
  row('n8', 'the build script: the key stays out of every text, and its marks are real ones', () => {
    const ps = rd('scripts/device/spixi-next.ps1'), dev = csTexts({ root, stripCode, readFileSync, readdirSync, join }).map(([, t]) => t).join('\n');
    const words = (/foreach \(\$w in @\(([^)]*)\)\)/.exec(ps) || ['', ''])[1].split(',').map((w) => w.trim().replace(/^'|'$/g, ''));
    return {
      ascii: ps.length > 5000 && /^[\x09\x0A\x0D\x20-\x7E]*$/.test(ps),
      password: count(ps, 'Pass=env:') === 2 && /Read-Host '[^']*' -AsSecureString/.test(ps) && !/-storepass(?!:env)|PlainText/.test(ps),
      keeps: !/uninstall\b(?!s)|pm clear/.test(ps.replace(/^#.*$/gm, '')),
      marks: words.length === 4 && words.every((w) => dev.includes(w)),
      id: count(ps, "$id = '" + NEXT_ID + "'") === 1,
    };
  });
}
