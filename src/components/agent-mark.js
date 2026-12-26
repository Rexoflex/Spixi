/** The agent mark: the robot head that takes the place of the presence dot (avatar.js setAvatarBadge, agent.css). */
import { getStrings } from './strings-runtime.js';

const AGENT_MARK_HEAD = 'M10.5 6V3.9A2.6 2.6 0 1 1 13.5 3.9V6H16A5 5 0 0 1 21 11V11.5H21.5A2.5 2.5 0 0 1 24 14V17A2.5 2.5 0 0 1 21.5 19.5H21A4.5 4.5 0 0 1 16.5 24H7.5A4.5 4.5 0 0 1 3 19.5H2.5A2.5 2.5 0 0 1 0 17V14A2.5 2.5 0 0 1 2.5 11.5H3V11A5 5 0 0 1 8 6Z';

export function createAgentMark(strings = getStrings()) {
  const el = document.createElement('span');
  el.className = 'c-agent-mark';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', strings.agentLabel || 'Agent');
  const part = (tag, attrs) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  const svg = part('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(
    part('path', { d: AGENT_MARK_HEAD, class: 'c-agent-mark__ring' }),
    part('path', { d: AGENT_MARK_HEAD, class: 'c-agent-mark__head' }),
    part('circle', { cx: 8.6, cy: 14.6, r: 2.4, class: 'c-agent-mark__eye' }),
    part('circle', { cx: 15.4, cy: 14.6, r: 2.4, class: 'c-agent-mark__eye' }),
  );
  el.append(svg);
  return el;
}
