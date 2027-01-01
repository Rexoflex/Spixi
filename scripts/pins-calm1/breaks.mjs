/* The deliberate breaks of pins-calm1: each one changes one place in a copy of the tree, builds, and the pin must be red in the named row for
 * the named clause, and in no other row. By hand: node scripts/pins-calm1/breaks.mjs [id …] */
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, symlinkSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
const tree = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN = 'pins-calm1/a-weights', C = 'src/styles/components/', T = 'src/styles/tokens.css', M = 'font-weight: var(--font-weight-medium);';
const W = 'weights: no text', K = 'weights: bold that', G = 'weights: no tag', H = 'titles', U = 'unread', L = 'calm1 wordmark';
const b = (id, file, find, to, row, key, also = []) => ({ id, file, find, to, row, key, also });
const BREAKS = [
  /* a token */
  b('a-heavy-token', C + 'button.css', M, 'font-weight: var(--font-weight-semibold);', W, 'over'),
  b('a-name-that-lies', T, '--font-weight-medium: 500;', '--font-weight-medium: 600;', W, 'medium'),
  b('a-role-token', T, '  --row-time-size: 12px;', '  --row-time-size: 12px;\n  --row-strong: var(--font-weight-bold);', W, 'tokens'),
  b('a-weight-token-with-a-number', T, '  --row-time-size: 12px;', '  --row-time-size: 12px;\n  --row-weight: 650;', W, 'tokens'),
  b('a-number-behind-a-token', C + 'badge.css', M, '--b: 600; font-weight: var(--b);', W, 'over'),
  b('a-heavy-fallback', C + 'badge.css', M, 'font-weight: var(--no-such, 700);', W, 'over'),
  /* a number, a word */
  b('a-number', C + 'badge.css', M, 'font-weight: 650;', W, 'over'),
  b('a-word', C + 'badge.css', M, 'font-weight: bolder;', W, 'over'),
  b('a-number-in-a-page', 'src/shells/chat.html', '.chat-app-picker__name { ' + M, '.chat-app-picker__name { font-weight: 600;', W, 'over'),
  b('inside-a-media-rule', C + 'badge.css', '.c-badge {', '@media (min-width: 1px) { .c-x { font-weight: 600; } }\n.c-badge {', W, 'over'),
  b('an-axis', C + 'badge.css', M, M + ' font-variation-settings: "wght" 640;', W, 'over'),
  b('in-capitals', C + 'badge.css', M, 'FONT-WEIGHT: 700;', W, 'over'),
  b('a-sum', C + 'badge.css', M, 'font-weight: calc(var(--font-weight-medium) + 200);', W, 'over'),
  b('a-token-that-nobody-sets', C + 'badge.css', M, 'font-weight: var(--set-by-a-script);', W, 'over'),
  b('beside-a-nested-rule', C + 'badge.css', M, 'font-weight: 700; .c-x { color: red; }', W, 'over'),
  b('regular-is-not-400', T, '--font-weight-regular: 400;', '--font-weight-regular: 450;', W, 'regular'),
  /* the shorthand */
  b('the-shorthand', C + 'format-bar.css', '  font: var(--font-weight-medium) var(--font-size-body-sm)', '  font: var(--font-weight-semibold) var(--font-size-body-sm)', W, 'over'),
  b('the-shorthand-with-a-number', C + 'format-bar.css', '  font: var(--font-weight-medium) var(--font-size-body-sm)', '  font: 600 var(--font-size-body-sm)', W, 'over'),
  /* a page and a script */
  b('a-style-attribute', 'src/shells/empty_detail.html', '<h1 class="empty__title', '<h1 style="font-weight: 700" class="empty__title', W, 'scripts'),
  b('a-script', 'src/components/badge.js', 'export function createBadge', "export const heavy = (n) => { n.style.fontWeight = '700'; };\nexport function createBadge", W, 'scripts'),
  b('a-style-attribute-in-single-quotes', 'src/shells/empty_detail.html', '<h1 class="empty__title', "<h1 style='font-weight: 700' class=\"empty__title", W, 'scripts'),
  ...[['a-script-css-text', "n.style.cssText = 'color: red; font-weight:700'"], ['a-script-attribute', "n.setAttribute('style', 'font-weight: 700')"], ['a-script-shorthand', "n.style.setProperty('font', '700 12px serif')"], ['a-script-sheet', "n.textContent = '.c-badge { font-weight: 700; }'"]]
    .map(([id, code]) => b(id, 'src/components/badge.js', 'export function createBadge', 'export const heavy = (n) => { ' + code + '; };\nexport function createBadge', W, 'scripts')),
  /* what stays bold */
  b('a-message-loses-its-bold', C + 'format-bar.css', '.c-fmt-b { font-weight: var(--font-weight-semibold); }', '.c-fmt-b { ' + M + ' }', K, '.c-fmt-b'),
  b('an-agent-loses-its-bold', 'src/styles/agent.css', '.c-agent-md strong { font-weight: var(--font-weight-semibold); }', '.c-agent-md strong { ' + M + ' }', K, '.c-agent-md strong'),
  b('a-heading-loses-its-bold', 'src/styles/agent.css', 'font-family: var(--font-primary); font-weight: var(--font-weight-semibold); }', 'font-family: var(--font-primary); }', K, '.c-agent-md__h1'),
  b('a-table-head-loses-its-bold', 'src/styles/agent.css', 'background: var(--surface-neutral-04); font-weight: var(--font-weight-semibold); }', 'background: var(--surface-neutral-04); }', K, '.c-agent-md th'),
  b('a-later-rule-hides-the-bold', C + 'message-bubble.css', '.c-fmt-b .c-bubble__mention, .c-agent-md', '.c-bubble__text .c-fmt-b { font-weight: 400; }\n.c-fmt-b .c-bubble__mention, .c-agent-md', K, 'person'),
  b('a-later-rule-hides-a-heading', C + 'message-bubble.css', '.c-fmt-b .c-bubble__mention, .c-agent-md', '.c-agent-md > .c-agent-md__h1 { font-weight: 400; }\n.c-fmt-b .c-bubble__mention, .c-agent-md', K, 'agent'),
  b('a-link-in-a-bold-text', C + 'message-bubble.css', '.c-fmt-b .c-bubble__mention, .c-agent-md', '.c-bubble__link { font-weight: 400; }\n.c-fmt-b .c-bubble__mention, .c-agent-md', K, 'person'),
  b('a-name-in-a-bold-text', C + 'message-bubble.css', '.c-fmt-b .c-bubble__mention, .c-agent-md', '.c-agent-md', K, 'person'),
  b('a-name-in-a-heading', C + 'message-bubble.css', '.c-agent-md strong .c-bubble__mention, .c-agent-md__h1 .c-bubble__mention,', '.c-agent-md strong .c-bubble__mention,', K, 'agentInside'),
  b('a-name-in-plain-text', C + 'message-bubble.css', '.c-bubble__mention {\n  ' + M, '.c-bubble__mention {', K, 'plainName'),
  b('a-tag-is-bold', 'src/styles/base.css', 'b, strong, th { ' + M + ' }', 'b, th { ' + M + ' }', G, 'src/styles/base.css'),
  /* the titles on a picture, the unread chat, the wordmark */
  b('no-shade', C + 'settings-app.css', '0 0 8px var(--ab-scrim), 0 0 8px var(--ab-scrim);', '0 0 8px var(--ab-scrim);', H, 'shade'),
  b('a-pale-picture', T, '--dc-a: #6f84f2;', '--dc-a: #c3ccff;', H, '--dc-a light'),
  b('a-pale-picture-in-dark', T, '--ab-band-from: #24509e;', '--ab-band-from: #b9d0ff;', H, '--ab-band-from dark'),
  b('unread-stays-grey', C + 'chatlist-item.css', ':not([data-type="call-missed"]) { color: var(--text-neutral-01); }', ':not([data-type="call-missed"]) { color: var(--text-neutral-02); }', U, 'text'),
  b('a-missed-call-loses-its-red', C + 'chatlist-item.css', '[data-unread] .c-excerpt:not([data-type="call-missed"]) { color: var(--text-neutral-01)', '[data-unread] .c-excerpt { color: var(--text-neutral-01)', U, 'missed'),
  b('the-sender-is-lighter', C + 'chatlist-item.css', '.c-chatlist-item[data-unread] .c-excerpt { ' + M, '.c-chatlist-item[data-unread] .c-excerpt__sender { font-weight: var(--font-weight-regular); }\n.c-chatlist-item[data-unread] .c-excerpt { ' + M, U, 'group'),
  b('one-line-rows-in-full-ink', C + 'chatlist-item.css', '[data-row-density="dense"] .c-chatlist-item[data-unread] .c-excerpt:not([data-type="call-missed"]) { color: var(--text-neutral-02); }', '[data-row-density="dense"] .c-chatlist-item[data-unread] .c-excerpt:not([data-type="call-missed"]) { color: var(--text-neutral-01); }', U, 'oneLine'),
  b('a-read-chat-in-full-ink', C + 'chatlist-item.css', '\n.c-chatlist-item[data-unread] .c-excerpt:not(', '\n.c-chatlist-item .c-excerpt:not(', U, 'read'),
  b('the-wordmark-is-not-bold', C + 'topbar.css', 'font-weight: var(--font-weight-bold);', M, L, 'word', [K]),
  b('the-wordmark-in-the-font-of-the-app', C + 'topbar.css', '  font-family: var(--font-display);\n', '', L, 'word'),
  b('connecting-is-bold', C + 'topbar.css', '  font-family: var(--font-secondary);\n  ' + M, '  font-family: var(--font-secondary);', L, 'connecting'),
];
const only = process.argv.slice(2), picked = only.length ? BREAKS.filter((x) => only.includes(x.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'calm1-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const f of execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')) if (f && existsSync(join(tree, f))) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); }
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const build = (file) => { for (const s of [...(/\.js$/.test(file) ? ['build-demo-bundle'] : []), 'build-shells']) { const r = node('scripts/' + s + '.mjs'); if (r.status) throw new Error(s + ' failed: ' + (r.stderr || r.stdout).slice(-300)); } };
const red = () => { const r = node('scripts/run-pins.mjs', PIN), o = r.stdout || ''; if (!/RESULT pass=/.test(o)) throw new Error('no RESULT: ' + (o + r.stderr).slice(-300)); return o.split('\n').filter((l) => /^\s*✗/.test(l)); };
{ const r = red(); if (r.length) { console.log('CONTROL RED: ' + r[0].slice(0, 400)); process.exit(1); } console.log('control: green'); }
let good = 0;
for (const x of picked) {
  const p = join(tmp, x.file), was = readFileSync(p, 'utf8'); let why = '';
  if (was.split(x.find).length !== 2) why = 'the text stands ' + (was.split(x.find).length - 1) + ' times';
  else {
    writeFileSync(p, was.replace(x.find, () => x.to));
    try {
      build(x.file); const r = red(), row = r.find((l) => l.includes(x.row)) || '', other = r.filter((l) => l !== row && !x.also.some((t) => l.includes(t)));
      if (!row) why = 'not red: ' + x.row + ' — ' + r.join(' | ').slice(0, 300);
      else if (other.length) why = 'another row is red: ' + other[0].slice(0, 300);
      else if (!row.includes('"' + x.key + '":') || row.includes('"' + x.key + '":true')) why = 'the clause ' + x.key + ' is not red: ' + row.slice(-300);
    } catch (e) { why = e.message; }
    writeFileSync(p, was); build(x.file);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + x.id + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
