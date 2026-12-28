/**
 * "Working" and Stop on the page of an agent chat. C# says what the thread on the page does (setAgentWork); this file shows it: the
 * line at the end of the log, the round button of the message field (composer.js), and the line that a stop leaves. The label is the
 * agent's word and reaches the page as a text node only.
 *
 * createAgentWork({ getLog, getComposer, getStrings, send, say, paint, onLine }) → {
 *   on                       the line "Working" stands in the log: it takes the place of the typing pill
 *   setAgentWork(on, thread, line, label, stop, note, after)
 *       on "1" = there is a state, else nothing is shown · line "1" = the line · stop "1" = the button is Stop, "2" = it stops now ·
 *       note = how the last stop ended ("stopped", "silent" = no answer to it, "" = none), after = the id of the row that it stands behind
 *   keep()                   puts the lines back after a render
 * }
 * paint(fn) runs fn, then lets the shell place the lines (keep) and hold the end of the log. onLine() runs when the line comes.
 * say(text) = the live region of the page: "working" is said once for each turn, not at every sign of the agent.
 */
import { icon } from './icons.js';
import { setComposerStop } from './composer.js';

const workEl = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };

export function createAgentWork({ getLog, getComposer, getStrings, send, say, paint, onLine }) {
  let line = null, note = null;          // the two nodes
  let after = '', now = '0', said = false;
  let thread = '';

  const words = () => {
    const strings = getStrings() || {};
    return { working: strings.agentWorking || 'Working', stopping: strings.agentStopping || 'Stopping…', stopped: strings.agentStopped || 'Stopped', silent: strings.agentStopSilent || 'Stop sent. The agent did not answer.' };
  };
  function makeLine() {
    const sign = workEl('span', 'c-agent-work__sign', ...[0, 1, 2].map(() => workEl('span', 'c-typing__dot')), icon('hourglass-empty', { size: 20 }));
    sign.setAttribute('aria-hidden', 'true');
    return workEl('div', 'c-agent-work', sign, workEl('span', 'c-agent-work__words'));
  }
  function fill(text, label) {
    const at = line.lastElementChild;
    if (at.textContent === (label ? text + ' · ' + label : text)) return;
    at.replaceChildren(text);
    if (label) { const b = document.createElement('bdi'); b.textContent = label; at.append(' · ', b); }
  }
  /* a photo of an album is a row inside its grid: the line stands behind the whole of it */
  function place() {
    const log = getLog();
    let at = [...log.querySelectorAll('[data-msgid]')].find((r) => r.dataset.msgid === after);
    while (at && at.parentNode !== log) at = at.parentNode;
    if (at) at.after(note); else if (after) note.remove(); else log.append(note);
  }

  return {
    get on() { return !!line; },
    setAgentWork(on, n, showLine, label, stop, how, behind) {
      const w = words(), was = now, on1 = on === '1', text = !on1 ? '' : how === 'stopped' ? w.stopped : how === 'silent' ? w.silent : '';
      if (!on1 || n !== thread) said = false;
      const lineOn = on1 && showLine === '1';
      thread = on1 ? n : '';
      now = on1 ? stop : '0';
      paint(() => {
        if (!lineOn && line) { line.remove(); line = null; }
        if (lineOn) {
          if (!line) { line = makeLine(); onLine(); }
          fill(now === '2' ? w.stopping : w.working, now === '2' ? '' : label);
        }
        if (note) note.remove();
        note = text ? workEl('p', 'c-agent-note', icon('player-stop-filled', { size: 20 }), workEl('span', '', text)) : null;
        after = behind || '';
      });
      const c = getComposer();
      if (c) setComposerStop(c, now === '1' || now === '2' ? now : '', () => send('ixian:agentstop:' + thread));
      if (now === '2') { if (was !== '2') say(w.stopping); }
      else if (lineOn && !said) { said = true; say(w.working); }
      else if (was === '2' && text) say(text);
      if (!lineOn && now === '0') said = false;
    },
    keep() {
      if (note) place();
      if (line && getLog().lastElementChild !== line) getLog().append(line);
    },
  };
}
