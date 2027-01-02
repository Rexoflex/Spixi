/* One app for a developer and for the stores: the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-final1/breaks.mjs [<break id> …]
 * The engine: pins-agt/break-lab.mjs. Each break changes one text in one file of a copy of the tree and runs a-same (a page: after a build);
 * the red rows and their failing keys must be exactly the planned ones. A regression that is not written here is not covered. */
import { runBreaks } from '../pins-agt/break-lab.mjs';
const DEV = 'Spixi/Pages/Dev/DevPage.xaml.cs', PROJ = 'Spixi/Spixi.csproj', SRC = 'src/shells/dev.html', CHAT = 'src/shells/chat.html', BUILT = 'Spixi/Resources/Raw/html/index.html', CS = 'Spixi/Utils/PhoneFontRules.cs';
const p = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const b = (id, file, why, find, replace, red) => ({ id, kind: 'page', file, why, find, replace, red });
const A = ['pins-final1/a-same', /^ {2}✗ final1 (a\d+) .*failing: (\[[^\]]*\])$/gmu];
runBreaks([
  p('fence', CS, 'code for a developer build only', 'namespace SPIXI;\n', 'namespace SPIXI;\n\n#if SPIXI_DEV_COEXIST\ninternal static class OnlyThere { }\n#endif\n', { a1: ['none'] }),
  p('asset', PROJ, 'the developer build gets a value of its own', '\t\t<ApplicationTitle Condition="\'$(SpixiDevCoexist)\' == \'true\'', '\t\t<Nullable Condition="\'$(SpixiDevCoexist)\' == \'true\'">disable</Nullable>\n\t\t<ApplicationTitle Condition="\'$(SpixiDevCoexist)\' == \'true\'', { a1: ['noMore'] }),
  p('not-dev', PROJ, 'a value for every other build only', '\t\t<ApplicationTitle Condition="\'$(SpixiDevCoexist)\' == \'true\'', '\t\t<Nullable Condition="\'$(SpixiDevCoexist)\' != \'true\'">disable</Nullable>\n\t\t<ApplicationTitle Condition="\'$(SpixiDevCoexist)\' == \'true\'', { a1: ['noMore'] }),
  p('same-id', PROJ, 'the developer build replaces the app of the store', '>com.ixilabs.spixi.dev</ApplicationId>', '>com.ixilabs.spixi</ApplicationId>', { a1: ['idAndName', 'noMore'] }),
  p('speed', CS, 'a speed mark in the C#', '    public const string Family = ', '    public const string Mark = "[CDPERF]";\n    public const string Family = ', { a2: ['cs'], a5: ['cs'] }),
  p('built', BUILT, 'a mark in a built page only', '</head>', '<meta data-p1="*SL{SpixiP1}"></head>', { a2: ['built'] }),
  p('verb', DEV, 'the page answers one more word', 'else if (current_url.Equals("ixian:back", StringComparison.Ordinal))', 'else if (current_url.Equals("ixian:fill", StringComparison.Ordinal)) { }\n            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))', { a3: ['verbs'] }),
  p('push', DEV, 'the page is told one more thing', '            updateScreen();\n', '            Utils.sendUiCommand(this, "setFlags", "1");\n            updateScreen();\n', { a3: ['pushes'] }),
  p('part', CS, 'a second file of the page', 'namespace SPIXI;\n', 'namespace SPIXI;\n\npublic partial class DevPage { }\n', { a3: ['oneFile'] }),
  p('group', CS, 'a log line of a new group', '    public const string Family = ', '    public const string Mark = "[SPEED-X] x";\n    public const string Family = ', { a5: ['cs'] }),
  b('source', CHAT, 'a mark in a page source', '</head>', '<meta data-p1="*SL{SpixiP1}"></head>', { a2: ['built', 'src'] }),
  b('switch', SRC, 'a switch on the Developer page', '    root.replaceChildren(devEl);\n', '    root.replaceChildren(devEl);\n    root.insertAdjacentHTML(\'beforeend\', \'<button role="switch" aria-checked="true">Fast</button>\');\n', { a4: ['before', 'buttons', 'nothingElse'] }),
  b('no-send', SRC, 'Send log is never offered', "if (!had && bridge.cap('sendlog')) buildDev();", '', { a4: ['buttons'] }),
  b('no-log', SRC, 'the log is not shown', "setLog(text) { lastLog = text || ''; setDevLog(devEl, lastLog); }", "setLog(text) { lastLog = text || ''; }", { a4: ['log'] }),
], { pins: A, page: A });
