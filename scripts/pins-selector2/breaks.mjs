/* The list under the title: the deliberate-break runner. BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-selector2/breaks.mjs [<break id> …]
 * The engine: pins-agt/break-lab.mjs. Each break changes one text in one file of a copy of the tree, builds the pages and runs b-panel;
 * the red rows and their failing keys must be exactly the planned ones. A regression that is not written here is not covered. */
import { runBreaks } from '../pins-agt/break-lab.mjs';
const P = 'src/components/title-panel.js', C = 'src/components/chat-channels.js', T = 'src/components/chat-threads.js', CHAT = 'src/shells/chat.html', TOAST = 'src/components/toast.js', AC = 'src/components/agent-chat.js';
const b = (id, file, why, find, replace, red) => ({ id, kind: 'page', file, why, find, replace, red });
runBreaks([
  b('back', CHAT, 'Back leaves the chat under the open list', '      if (titlePanel.close()) return;\n      const dismiss', '      const dismiss', { Q1: ['back', 'gone', 'shutAgain'] }),
  b('told', CHAT, 'C# does not hear of the list', 'onChange: () => syncChatOverlay() }', 'onChange: () => {} }', { Q1: ['told'] }),
  b('expanded', P, 'the title does not say that the list is open', "if (t && t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', String(!!now));", '', { Q1: ['says'] }),
  b('field-over', P, 'the message field comes over the dim too early', "root.dataset.titlePanel = 'closing';", 'delete root.dataset.titlePanel;', { Q1: ['shutAgain'] }),
  b('never-loads', P, 'an answer that is late shows nothing', 'timer: setTimeout(show, PANEL_SHOW_MS)', 'timer: 0', { Q1: ['waits'] }),
  b('on-row', P, 'a key opens the list with no row chosen', 'focus(here || stops()[0] || box);', 'focus(box);', { Q2: ['arrows', 'onRow'], Q3: ['focus'], Q7: ['focus'] }),
  b('trap', P, 'the focus leaves the list', "document.addEventListener('focusin', onFocus);", '', { Q2: ['escape', 'inside'] }),
  b('title-focus', P, 'the focus is lost at the close', 'if (back && title()) focus(title());', '', { Q2: ['escape'], Q4: ['focus'], Q5: ['key'] }),
  b('markup', P, 'a name goes into the page as markup', "const n = panelEl(tag, cls, text); n.dir = 'auto'; return n;", "const n = panelEl(tag, cls); n.innerHTML = text; n.dir = 'auto'; return n;", { Q3: ['names', 'note', 'picks'], Q11: ['text'] }),
  b('point', C, 'a channel does not say that something waits', "dot: unread === 'True'", "dot: unread === 'yes'", { Q3: ['waits'] }),
  b('here', C, 'the open channel is not marked', 'markTitlePanelRow(row, n === at.index);', '', { Q3: ['focus', 'here'] }),
  b('twice', C, 'a channel stands there two times', 'if (was) was.replaceWith(row); else list.append(row);', 'list.append(row);', { Q3: ['here', 'names', 'waits'] }),
  b('ends', CHAT, 'the move plays again when the messages are shown again', 'if (e.target === box) delete box.dataset.comes;', '', { Q8: ['ends', 'once'] }),
  b('bar-anew', P, 'a bar that is made anew says that the list is shut', "wrap.setAttribute('aria-expanded', String(!!now));", "wrap.setAttribute('aria-expanded', 'false');", { Q4: ['connecting', 'count', 'offline'] }),
  b('key-field', CHAT, 'the field takes the focus after a pick with a key', 'if (!titlePanel.keysOnTitle) focusComposer();', 'focusComposer();', { Q5: ['key'] }),
  b('mouse-title', P, 'a mouse counts as a key', 'keys = e.detail === 0; }, true);', 'keys = true; }, true);', { Q5: ['mouse'] }),
  b('fresh-field', T, 'after "New thread" the focus is on the title', '      onNew();\n', '', { Q5: ['fresh', 'stays'] }),
  b('card', CHAT, 'a thread has the security notice', "threads.shown ? 'thread' : ", '', { Q6: ['first', 'goes', 'thread'] }),
  b('first-page', CHAT, 'the first page stays over the messages', "if (!order.length) frag.append(threads.firstPage", 'frag.append(threads.firstPage', { Q6: ['goes', 'thread'] }),
  b('pair', CHAT, 'the two notices of a blind group fall apart', "    secure.setAttribute('data-followed', '');", '', { Q6: ['blind'] }),
  b('way-back', T, 'a new thread has no way back to the main chat', ' && rows[0].n === shown;', ';', { Q7: ['wayBack'] }),
  b('why', T, 'a list with one row', "const alone = !at && ", 'const alone = false && ', { Q7: ['focus', 'why'] }),
  b('comes-first', CHAT, 'the first messages of the page move', 'streamComes = firstRenderDone;', 'streamComes = true;', { Q8b: ['first'] }),
  b('comes-always', CHAT, 'every render moves the messages', '{ streamComes = false; delete box', '{ delete box', { Q8: ['once'] }),
  b('comes-never', CHAT, 'the messages of another thread stand there at once', "void box.offsetWidth; box.dataset.comes = '';", '', { Q8: ['comes'], Q8b: ['comes'] }),
  b('toast-now', CHAT, 'the line comes at once', ', whenSeen: true });', ' });', { Q9: ['anew', 'behind', 'notYet', 'seen', 'stays', 'waits'] }),
  b('toast-gap', TOAST, 'the time runs while the page is away', 'gap > TOAST_BREAK_MS || document.hidden ? ms : left - gap', 'left - gap', { Q9: ['anew'] }),
  b('app-list', CHAT, 'the list says "App"', "s2.appInvite || 'App invite'", "s2.app || 'App'", { Q10: ['list'] }),
  b('app-quote', 'src/components/message-bubble.js', 'a quote says "App"', "strings.appInvite || 'App invite'", "strings.app || 'App'", { Q10: ['quote'] }),
  b('name-clean', AC, 'the name of the contact ends its isolate', '  const n = cleanName(name);\n  if (!n) return', "  const n = String(name || '');\n  if (!n) return", { Q11: ['clean'] }),
  b('name-long', AC, 'a name without end', 'capGraphemes(n, 60) || n', 'n', { Q11: ['short'] }),
  b('agents', 'src/components/chats-shell.js', 'an empty view of the agents says "No chats yet"', "    case 'agents': return strings.chatsEmptyAgents || 'No agent chats yet';\n", '', { Q12: ['agents'] }),
  b('torch-eye', 'src/components/scan-shell.js', 'the torch is an eye', "icon('torch', { size: 24 })", "icon('eye', { size: 24 })", { Q13: ['off', 'on', 'sign'] }),
  b('torch-light', 'src/styles/components/scan-shell.css', 'a torch that is off gives light', "svg > path:last-child { display: none; }", 'svg > path:last-child { }', { Q13: ['off'] }),
  b('text', 'src/strings/de-de.json', 'a language has no text', '"threadFirst": "Was kommt als Nächstes?"', '"threadFirst": "What’s next?"', { Q14: ['all'] }),
  b('gap', AC, 'two spaces after a full-width stop', "/[\\u3002\\uFF0E]$/.test(now) ? '' : ' '", "' '", { Q14: ['noSpace'] }),
], { pins: ['pins-selector2/b-panel', /^ {2}✗ selector2 (Q\d+b?) .*failing: (\[[^\]]*\])$/gmu], page: ['pins-selector2/b-panel', /^ {2}✗ selector2 (Q\d+b?) .*failing: (\[[^\]]*\])$/gmu] });
