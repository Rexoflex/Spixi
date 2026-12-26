/* The sub-line: agent or not × known offline × online × last seen known or not × connecting. Breaks: breaks-b.mjs. */
import { agentKit } from './b-kit.mjs';
export default async function (h) {
  const { ok } = h;
  const K = agentKit(h);
  const CONN = 'Connecting to Ixian S2...';
  const s = await K.boot({ pre: (x) => { x.W.SL = { ...(x.W.SL || {}), agentOfflineSeen: 'Offline, {seen}', agentOffline: 'Offline (agent)' }; } });
  const seenAt = K.NOW - 4000, seen = s.W.Spixi.formatLastSeen(seenAt, s.W.SL);
  const bad = [];
  let n = 0;
  for (const agent of ['1', '0', 'ask']) for (const off of ['1', '0']) for (const online of [true, false]) for (const last of [true, false]) for (const connecting of [false, true]) {
    s.push('setAgentChat', agent, off);
    s.push('setOnlineStatus', online ? 'Online' : 'Offline', online ? '' : last ? String(seenAt) : '0');
    s.push('showWarning', connecting ? CONN : '');
    await s.wait(25);
    const today = online ? 'Online' : last ? seen : '';
    const want = connecting ? CONN : agent === '1' && off === '1' && !online ? (last ? 'Offline, ' + seen : 'Offline (agent)') : today;
    n += 1;
    if (s.sub() !== want) bad.push([agent, off, online, last, connecting, s.sub(), want].join('/'));
  }
  ok(n === 48 && bad.length === 0 && /last seen/i.test(seen), 'ag1 B (S1): the sub-line of all ' + n + ' cases: "Offline, last seen …" in an agent chat that is known to be offline, today\'s text elsewhere, "Connecting…" over both — ' + JSON.stringify(bad.slice(0, 4)));
  s.close();
}
