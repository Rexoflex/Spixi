/* One app for a developer and for the stores: the code is the same, only the app id and the name differ.
 *   a1 word     no C# file of Spixi/ names a build word of a developer build; in Spixi.csproj the property SpixiDevCoexist gives the
 *               app id, the app name and no file, resource or other value.
 *   a2 marks    no C# file, page source or built page holds a speed mark, its marker for C#, or a verb that fills an account or sets a switch.
 *   a3 page     DevPage answers four words (onload, sendlog, back, file:) and sends two (setCaps, setLog).
 *   a4 screen   the built Developer page, run: with the cap it shows Back, Copy log and Send log and the text of the log, and it has no other
 *               button, no switch and no field.
 *   a5 log      the C# has the named groups of log lines below and no other one, and a page writes no named group.
 * LIMITS: a1 to a3 read source text with its comments out (a1 also the comments): they guard against a mistake, not against an author who hides a
 *   word. Nothing is compiled here. Deliberate breaks: breaks.mjs. */
import { count, csTexts, failing } from '../pins-macshare/kit.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const MARKS = ['[P1]', '[CDPERF]', '[PHOTO]', 'data-p1', 'SpixiP1', 'P1Perf', 'ixian:devseed', 'ixian:devunseed', 'ixian:devflash', 'ixian:devmoments', 'setFlagsDev'];
/* What a log line of a support case can be about: each group stands here, so that a new one is added on purpose. */
const GROUPS = 'ADDAGAIN APNSDIAG ARRIVALS AVATARHEAL CHATS CONFIRM CRASH CRASHDIAG DEFAULTS DIVIDER EXCERPTDIAG FLAGS HANDOFF INFOPANE MACSAVE MACSCAN MOMENTS NOTIFDIAG OPENFAIL RESTORE RESTOREDIAG SAFEAREA SCANDIAG SPEAKER SPUSH-APP THEME TITLEBAR UNREAD WALLETPASS WVSTORE';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join, JSDOM, VirtualConsole, sleep } = h;
  const rd = (f) => readFileSync(join(root, f), 'utf8');
  const files = (d, kinds) => readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(d + '/' + e.name, kinds) : kinds.test(e.name) ? [d + '/' + e.name] : []));
  const row = (id, text, r) => { const f = failing(r); ok(f.length === 0, 'final1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(f)); };

  const cs = csTexts({ root, stripCode, readFileSync, readdirSync, join });
  {
    const proj = stripXmlComments(rd('Spixi/Spixi.csproj'));
    const gives = [...proj.matchAll(/<(\w+)([^>]*Condition="[^"]*SpixiDevCoexist\)' [!=]= 'true'[^"]*"[^>]*)>([^<]*)</g)].filter((m) => m[1] !== 'Error').map((m) => m[1] + '=' + m[3]);
    const may = ['ApplicationId=com.ixilabs.spixi.dev', 'ApplicationTitle=Spixi Dev', 'DefineConstants=$(DefineConstants);SPIXI_DEV_COEXIST'];
    row('a1', 'word: the C# has no word of a developer build, and the property gives the app id and the name', {
      many: cs.length > 250,
      none: cs.every(([f]) => !/DEV_COEXIST/.test(rd(f))),
      idAndName: may.slice(0, 2).every((x) => gives.includes(x)),
      noMore: gives.every((x) => may.includes(x)),
    });
  }
  {
    const held = (list) => list.flatMap(([f, t]) => MARKS.filter((m) => t.includes(m)).map((m) => f + ' ' + m));
    const pages = files('src', /\.(js|html|css)$/).map((f) => [f, rd(f)]), built = files('Spixi/Resources/Raw/html', /\.(js|html|css)$/).map((f) => [f, rd(f)]);
    row('a2', 'marks: no speed mark and no verb of a test tool in the C#, the sources or the built pages', {
      many: pages.length > 60 && built.length > 25,
      cs: held(cs).length === 0, src: held(pages).length === 0, built: held(built).length === 0,
    });
    const groups = (list, re) => [...new Set(list.flatMap(([, t]) => [...t.matchAll(re)].map((m) => m[1])))].sort().join(' ');
    row('a5', 'log: the named groups of log lines', {
      cs: groups(cs, /"\[([A-Z][A-Z0-9_-]+)\]/g) === GROUPS,
      pages: groups(pages.map(([f, t]) => [f, stripCode(t)]), /['"`]\[([A-Z][A-Z0-9_-]+)\]/g) === '',
    });
  }
  {
    const page = (cs.find(([f]) => f === 'Spixi/Pages/Dev/DevPage.xaml.cs') || ['', ''])[1];
    const verbs = [...page.matchAll(/(?:StartsWith|Equals)\("([^"]*)"/g)].map((m) => m[1]).sort().join(' '), pushes = [...page.matchAll(/sendUiCommand\(this, "(\w+)"/g)].map((m) => m[1]).sort().join(' ');
    row('a3', 'page: the four words of the Developer page and the two that it sends', {
      oneFile: cs.filter(([, t]) => /partial class DevPage\b/.test(t)).length === 1,
      verbs: verbs === 'file: ixian:back ixian:onload ixian:sendlog',
      pushes: pushes === 'setCaps setLog' && count(page, 'sendUiCommand(') === 2,
    });
  }
  {
    const r = { loads: false };
    const went = [], vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) went.push('ERROR ' + e.message.slice(0, 80)); });
    const file = join(root, 'Spixi/Resources/Raw/html/dev.html');
    const dom = new JSDOM(readFileSync(file, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + file, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        w.HTMLCanvasElement.prototype.getContext = () => null;
      },
    });
    try {
      const w = dom.window, d = w.document;
      for (let i = 0; i < 100 && typeof w.executeUiCommand !== 'function'; i++) await sleep(50);
      r.loads = typeof w.executeUiCommand === 'function' && went.length === 0;
      if (r.loads) {
        const root2 = d.getElementById('dev-root'), names = () => [...root2.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.textContent).trim());
        r.before = names().length === 2;
        w.setCaps('sendlog'); w.setLog('one line of the log');
        r.buttons = names().length === 3 && names().some((n) => /send/i.test(n)) && names().some((n) => /copy/i.test(n));
        r.log = root2.textContent.includes('one line of the log');
        r.nothingElse = root2.querySelectorAll('[role="switch"], input, select, textarea, a[href]').length === 0;
        r.noPushMore = typeof w.setFlagsDev === 'undefined';
      }
    } finally { dom.window.close(); }
    row('a4', 'screen: the Developer page shows the log with Back, Copy and Send, and no switch', { ...r, errors: went.length === 0 });
  }
}
