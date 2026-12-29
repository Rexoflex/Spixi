/* The deliberate breaks of c-list.mjs (L…) and c-info.mjs (I…). BY HAND, not a pin, not in the smoke:
 *   node scripts/pins-ag1/breaks-c.mjs [<break id> …]
 * ONE temp copy of the tree (node_modules linked), a CONTROL first (0 red), then per break ONE replacement (`find` stands exactly once),
 * the bundle and the shells built, the pin, the file put back. PASS = the red rows are exactly `red`. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const L = 'pins-ag1/c-list', I = 'pins-ag1/c-info', C = 'src/components/', HOME = 'src/shells/home.html', INFO = 'src/shells/contact_details.html';
const BREAKS = [
  { id: 'l1-mark-always', pin: L, file: C + 'avatar.js', find: "const want = agent ? 'c-agent-mark' : (online", to: "const want = true ? 'c-agent-mark' : (online", red: ['1', '2', '4', '7', '8', '9', '11'] },
  { id: 'l2-topbar-forgets', pin: L, file: C + 'topbar.js', find: 'agent: !!identity.agent,', to: 'agent: false,', red: ['3'] },
  { id: 'l3-row-says-agent', pin: L, file: C + 'chatlist-item.js', find: "  if (agent && agentOffline && !online && !typing) {", to: "  el.dataset.agentRow = String(agent);\n  if (agent && agentOffline && !online && !typing) {", red: ['2'] },
  { id: 'l4-label-while-online', pin: L, file: C + 'chatlist-item.js', find: 'agentOffline && !online && !typing)', to: 'agentOffline && !typing)', red: ['4'] },
  { id: 'l5-online-tick-keeps', pin: L, file: HOME, find: 'if (c.online) c.agentOffline = false;', to: '', red: ['4'] },
  { id: 'l6-label-last', pin: L, file: C + 'chatlist-item.js', find: 'line.prepend(off,', to: 'line.append(off,', red: ['4', '5'] },
  { id: 'l7-chip-always', pin: L, file: C + 'chats-header.js', find: "agents > 0 ? '' : 'none'", to: "agents >= 0 ? '' : 'none'", red: ['7', '8'] },
  { id: 'l8-chip-counts-all', pin: L, file: HOME, find: 'c.agent && isUnreadChat(c)', to: 'c.agent', red: ['6', '7'] },
  { id: 'l9-filter-shows-all', pin: L, file: C + 'chats-shell.js', find: "case 'agents': return !!chat.agent;", to: "case 'agents': return true;", red: ['6', '7'] },
  { id: 'l10-no-slide', pin: L, file: C + 'chats-header.js', find: "if (f.id === 'agents') revealChip(chip);", to: '', red: ['6'] },
  { id: 'l11-no-fallback-lone', pin: L, file: HOME, find: "if (!chatsFlushing && state.filter === 'agents') leaveRequestsFilterIfEmpty();", to: '', red: ['7'] },
  { id: 'l12-old-row-stays', pin: L, file: HOME, find: "chat.agent = /^agent(-offline)?$/.test(agent);", to: "if (agent) chat.agent = /^agent(-offline)?$/.test(agent);", red: ['7', '9'] },
  { id: 'l13-loose-word', pin: L, file: HOME, find: '/^agent(-offline)?$/.test(agent)', to: '/^agent/i.test(agent)', red: ['11'] },
  { id: 'l14-cache-forgets', pin: L, file: C + 'chats-shell.js', find: 'setAvatarBadge(hit.el, c);', to: 'setAvatarBadge(hit.el, { online: c.online });', red: ['9'] },
  { id: 'l15-name-as-html', pin: L, file: C + 'chatlist-item.js', find: 'nameEl.textContent = displayName;', to: 'nameEl.innerHTML = displayName;', red: ['10'] },
  { id: 'l16-label-while-typing', pin: L, file: C + 'chatlist-item.js', find: 'agentOffline && !online && !typing)', to: 'agentOffline && !online)', red: ['12'] },
  { id: 'l17-empty-agents', pin: L, file: C + 'chats-shell.js', find: "    case 'agents': return strings.chatsEmptyAgents || 'No agent chats yet';\n", to: '', red: ['13'] },
  { id: 'i1-row-without-push', pin: I, file: C + 'chat-info.js', find: '  if (agentChat) setChatInfoAgent(', to: "  agentChat = agentChat || '0'; if (agentChat) setChatInfoAgent(", red: ['1'] },
  { id: 'i10-any-kind', pin: I, file: C + 'chat-info.js', find: "el && el.dataset.kind === 'contact' ? el.querySelector", to: "el ? el.querySelector", red: ['8'] },
  { id: 'i2-below-danger', pin: I, file: C + 'chat-info.js', find: 'danger.before(wrap)', to: 'danger.after(wrap)', red: ['2'] },
  { id: 'i3-no-description', pin: I, file: C + 'chat-info.js', find: "sw.setAttribute('aria-describedby', help.id);", to: "sw.setAttribute('aria-describedby', title.id);", red: ['3'] },
  { id: 'i4-tick-writes', pin: I, file: C + 'avatar.js', find: 'if (has && has.classList.contains(want)) return;', to: '', red: ['4'] },
  { id: 'i5-line-without-word', pin: I, file: C + 'chat-info.js', find: '    if (agent) t = [', to: '    if (false) t = [', red: ['4'] },
  { id: 'i6-tap-tells-twice', pin: I, file: C + 'chat-info.js', find: "      if (onAgentChat) onAgentChat(next ? '1' : '0');", to: "      if (onAgentChat) { onAgentChat(next ? '1' : '0'); onAgentChat(next ? '1' : '0'); }", red: ['5'] },
  { id: 'i11-focus-lost', pin: I, file: C + 'chat-info.js', find: 'body.focus({ preventScroll: true });', to: '', red: ['5'] },
  { id: 'i7-push-is-not-the-truth', pin: I, file: C + 'chat-info.js', find: "row.querySelector('[role=\"switch\"]').setAttribute('aria-checked', String(on));", to: "const now = row.querySelector('[role=\"switch\"]'); if (!now.hasAttribute('aria-checked')) now.setAttribute('aria-checked', String(on));", red: ['4', '5'] },
  { id: 'i8-rebuild-forgets', pin: I, file: INFO, find: 'agentChat: state.agentChat, onAgentChat,', to: "agentChat: '', onAgentChat,", red: ['5'] },
  { id: 'i9-verb', pin: I, file: INFO, find: "(v === '1' ? 'on' : 'off')", to: "(v === '1' ? 'off' : 'on')", red: ['6'] },
];
const only = process.argv.slice(2), picked = only.length ? BREAKS.filter((b) => only.includes(b.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'ag1-breaks-c-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) {
  if (!f || !existsSync(join(tree, f))) continue;
  mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f));
}
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const run = (pin) => {
  for (const s of ['build-demo-bundle', 'build-shells']) { const b = node('scripts/' + s + '.mjs'); if (b.status) throw new Error(s + ' failed: ' + (b.stderr || b.stdout).slice(-300)); }
  const r = node('scripts/run-pins.mjs', pin), out = r.stdout || ''; if (!/RESULT pass=/.test(out)) throw new Error('no RESULT: ' + (out + r.stderr).slice(-300));
  return out.split('\n').filter((x) => /^\s*✗/.test(x)).map((x) => ({ tag: (/\((\d+)\)/.exec(x) || ['', '?'])[1], text: x.trim() }));
};
for (const pin of new Set(picked.map((b) => b.pin))) { const red = run(pin); if (red.length) { console.log('CONTROL RED ' + JSON.stringify(red)); process.exit(1); } }
console.log('control: green');
let good = 0;
for (const b of picked) {
  const p = join(tmp, b.file), was = readFileSync(p, 'utf8'), n = was.split(b.find).length - 1; let why = '', red = [];
  if (n !== 1) why = 'find stands ' + n + ' times';
  else {
    writeFileSync(p, was.replace(b.find, () => b.to));
    try { red = run(b.pin); if (red.map((x) => x.tag).join() !== b.red.join()) why = 'red rows: ' + red.map((x) => x.tag).join() + ' (planned: ' + b.red.join() + ')'; } catch (e) { why = e.message; }
    writeFileSync(p, was);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + b.id + (why ? ' — ' + why : ' — red: ' + b.red.join()));
  for (const x of red) console.log('       ' + x.tag + ' ' + x.text.slice(x.text.lastIndexOf('— ')).slice(0, 300));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
