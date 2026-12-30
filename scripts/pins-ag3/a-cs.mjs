/* The message field of an agent chat, C#: what the harness cannot compile (SAgentChat.cs) and what must stay absent, as SOURCE
 * TEXT: comments out, white space collapsed. The rule of the fourth argument and the switch run in scripts/csh/AgentChatTests.cs.
 *   a1 push    — SAgentChat.args gives chatArgs the two switches in the order (formatting, field); chatArgs has this one caller, and
 *                `args` is what goes out and what the latch holds, so a page gets the push again when only a later argument changes.
 *   a2 switch  — the flag is read in SpixiFlags.init, once, right after AgentFormatFlags; its value is read at one place of the app,
 *                the push.
 *   a3 alone   — the words of the switch stand in three C# files only (the class, the row, the push), so in no cap word, page file or
 *                preference code. The verb of the Developer row runs in SwitchRowTests.cs.
 *   a4 row     — dev.html: the row stands as the last one before the two of the threads and the phone's font, once; its label names the key and "next start"; the names are those of
 *                SwitchRowRules.Rows, in that order.
 *   a5 undo    — pins-ag1/undo.mjs takes the switch out of its two files whole, and it does not take out a class that somebody
 *                puts behind it: older pins hold the rest of these files by a hash.
 * LIMITS: text, not behaviour; SAgentChat.cs is compiled only by the app build; a3 reads names in the text, not names built at run
 * time; a reader of the switch through an alias or by reflection is not seen. What the page does with the argument is not read here.
 * Breaks: breaks-a.mjs. */
import { readdirSync } from 'node:fs';
import { agentBack } from '../pins-ag1/undo.mjs';

export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ');
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ ag3 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const AG_F = 'Spixi/Utils/SAgentChat.cs', RU_F = 'Spixi/Utils/AgentChatRules.cs', SF_F = 'Spixi/Utils/SpixiFlags.cs', SR_F = 'Spixi/Utils/SwitchRowRules.cs';
  const AG = rd(AG_F), FLAGS = rd(SF_F), files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const code = Object.fromEntries(files.filter((f) => /agentfield|chatArgs/i.test(raw(f))).map((f) => [f, rd(f)]));
  const where = (re) => files.flatMap((f) => (code[f] ? (code[f].match(re) || []).map(() => f) : [])).sort();
  const only = (re, ...want) => JSON.stringify(where(re)) === JSON.stringify(want.sort());

  row('a1', 'the push: the two switches go into chatArgs in their order, from one caller, and the latch holds all that goes out', {
    args: AG.includes('page is SingleChatPage ? AgentChatRules.chatArgs(state(f), shown(f) && offline(f), AgentFormatFlags.On, AgentFieldFlags.On) : ['),
    order: rd(RU_F).includes('public static string[] chatArgs(string state, bool offline, bool format, bool field)'),
    oneCaller: only(/\bchatArgs\(/g, AG_F, RU_F),
    latch: AG.includes('string[] now = args(page, f); if (AgentChatRules.changed(ref sent, string.Join(",", now))) Utils.sendUiCommand(page, "setAgentChat", now);'),
  });

  row('a2', 'the switch: read once at the start, after the switch of the formatting; its value is asked at the push only', {
    init: count(FLAGS, 'AgentFormatFlags.read(); AgentFieldFlags.read(); EveryThreadFlags.read(); AgentThreadFlags.read(); PhoneFontFlags.read(); SeenNowFlags.read(); AgentWorkFlags.read(); AlbumGeoFlags.read(); AvatarHealFlags.read(); bool dev = false;') === 1 && only(/AgentFieldFlags\.read\(/g, SF_F),
    oneReader: only(/AgentFieldFlags\s*\.\s*On\b/g, AG_F),
  });

  const known = [AG_F, SF_F, SR_F], elsewhere = [...new Set(where(/agentfield/gi))].filter((f) => !known.includes(f));
  row('a3', 'no other C# file names the switch: ' + JSON.stringify(elsewhere), { filesRead: files.length > 250, elsewhere: elsewhere.length === 0 });

  const dev = (/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1];
  const devRows = [...dev.matchAll(/\['([a-z0-9]+)', '([^']*)'\]/g)].map((m) => [m[1], m[2]]), last = devRows[devRows.length - 8] || ['', ''];
  const names = [...(/Rows = \{([\s\S]*?)\};/.exec(rd(SR_F)) || ['', ''])[1].matchAll(/\("([a-z0-9]+)", /g)].map((m) => m[1]);
  row('a4', 'the Developer row: the last one before the two of the threads, that of the font, that of the read state, that of the work and that of the album, its label names the key', {
    last: last[0] === 'agentfield' && devRows.filter(([n]) => n === 'agentfield').length === 1,
    label: last[1].includes('— flagAgentField (next start)'),
    sameNames: names.length === 21 && JSON.stringify(devRows.map(([n]) => n)) === JSON.stringify(names),
  });

  const back = agentBack(raw(SF_F)), more = raw(SF_F).replace(/\n\}\n$/, '\n\n    /* Another switch. */\n    public static class OtherFlags\n    {\n    }\n}\n');
  row('a5', 'the undo of the older pins takes the switch out whole, and keeps a class that stands behind it', {
    whole: !/agent(?:field|format|look)/i.test(back) && /public static class PushRowFlags[\s\S]*\n {4}\}\n\}\n$/.test(back) && !/agent(?:field|format|look)/i.test(agentBack(raw(SR_F))),
    behind: more !== raw(SF_F) && agentBack(more).includes('public static class AgentFieldFlags') && agentBack(more).includes('public static class OtherFlags'),
  });
}
