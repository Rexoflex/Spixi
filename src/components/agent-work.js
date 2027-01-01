/** "Working" and Stop in a chat with an agent: the line at the end of the log, the round button of the message field,
 * and the line after a stop. The label is a word of the agent: a text node only.
 * createAgentWork({ getLog, getRow, getComposer, getStrings, send, say, paint, onLine }) → { on, setAgentWork(on,
 * thread, line, label, stop, note, after), keep() }. C# calls setAgentWork: on "1" = something shows; stop "1" = the
 * button stops it, "2" = it is stopping; note = how the last stop ended ("stopped" | "silent" | ""); after = the row
 * above the line. keep() puts the lines back after a drawing. say(text) goes to a screen reader, one time for each
 * turn. */
import { icon } from './icons.js';
import { setComposerStop } from './composer.js';

const workEl = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };

export function createAgentWork({ getLog, getRow, getComposer, getStrings, send, say, paint, onLine }) {
  let line = null, note = null;          // the two lines
  let after = '', now = '0', said = false;
  let thread = '';

  const words = () => {
    const strings = getStrings() || {};
    return { working: strings.agentWorking || 'Working', stopping: strings.agentStopping || 'Stopping…', stopped: strings.agentStopped || 'Stopped', silent: strings.agentStopSilent || 'No response. It may still be working.' };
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
  function place() {
    const log = getLog(), at = after && getRow(after);
    if (at && at.parentNode === log) at.after(note); else if (after) note.remove(); else log.append(note);
  }

  return {
    get on() { return !!line; },
    setAgentWork(on, n, showLine, label, stop, how, behind) {
      const w = words(), was = n === thread ? now : '', on1 = on === '1', text = !on1 ? '' : how === 'stopped' ? w.stopped : how === 'silent' ? w.silent : '';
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
