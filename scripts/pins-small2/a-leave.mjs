/* ==== small2 a-leave — leaving the app waits for no request, the end of the node for 1 s at most, and a message that the run cannot take stays on the push server
 * SOURCE TEXT, comment-stripped. What it does is RUN with the real Ixian-Core in scripts/pins-small2/leave-run.mjs, by hand (packet P180); this module holds that the text which ran is the text of
 * the app, and what that run does not see:
 *   a1 loops — pause() waits for nothing and disposes nothing; resume() lets each loop begin after the one before it; stop() is the one that waits, with a limit, after pause(); both loops are tasks.
 *   a2 steps — a pass asks for the stop after the fetch and after the price request, which takes the token.
 *   a3 gate  — receiveData looks before and after the work, only for a message with no endpoint; an app that is not in front writes in between; the conditions of the look.
 *   a4 lanes — every fetch of the app stands behind the one question, Node.fetchMayBegin(): the node takes messages now (not: a start began), and the run is noted, on the thread of the fetch,
 *              before the question; a stop makes the runs differ.
 *   a5 marks — a chat whose write was refused stays marked for the next write.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name or a second partial is not seen. Deliberate breaks: breaks.mjs. */
import { readdirSync as list } from 'node:fs';
export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim(), count = (t, s) => t.split(s).length - 1;
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ small2 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const block = (t, sig) => { const i = t.indexOf(sig); if (i < 0 || count(t, sig) !== 1) return ''; let d = 0; for (let k = t.indexOf('{', i); k < t.length; k++) { if (t[k] === '"') { for (k++; t[k] !== '"'; k++) if (t[k] === '\\') k++; continue; } if (t[k] === '{') d++; else if (t[k] === '}' && --d === 0) return t.slice(i, k + 1); } return ''; };
  const cs = (d) => list(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(obj|bin)$/.test(e.name) ? [] : cs(d + '/' + e.name)) : /\.cs$/i.test(e.name) ? [d + '/' + e.name] : []));
  const ND = rd('Spixi/Meta/Node.cs'), SP = rd('Spixi/Network/StreamProcessor.PushServer.cs'), SW = rd('Spixi/Network/StreamProcessor.cs');
  const pause = block(ND, 'public static void pause()'), resume = block(ND, 'public static void resume()'), stop = block(ND, 'static private void stop()'), loop = block(ND, 'static private async Task mainLoop(CancellationToken ct)');
  row('a1', 'the loops end without a wait at leaving, and begin one after the other', {
    pause: pause.includes('ctsLoop.Cancel(); ctsLoop = null; } }') && !/Wait|GetResult|Dispose|Sleep|Join/.test(pause),
    resume: resume.includes('CancellationToken ct = ctsLoop.Token; mainLoopTask = mainLoopTask.ContinueWith(_ => mainLoop(ct), TaskScheduler.Default).Unwrap(); updateUITask = updateUITask.ContinueWith(_ => updateUILoop(ct), TaskScheduler.Default).Unwrap(); } }'),
    once: resume.includes('if (!running || ctsLoop != null) { return; }') && count(ND, 'mainLoop(') === 2 && count(ND, 'updateUILoop(') === 2,
    stop: stop.includes('pause(); if (!Task.WaitAll(new[] { mainLoopTask, updateUITask }, LOOP_END_MS))') && ND.includes('private const int LOOP_END_MS = 1000;'),
    tasks: ND.includes('static private async Task updateUILoop(CancellationToken ct)') && loop !== '' && !/async void/.test(ND),
  });
  const price = block(ND, 'private static void updateIxiPrice(CancellationToken ct)'), asks = 'if (ct.IsCancellationRequested) break;';
  row('a2', 'a pass asks for the stop between its steps', {
    fetch: loop.indexOf('Monitor.Exit(pushFetchLock);') < loop.indexOf(asks) && loop.indexOf(asks) < loop.indexOf('updateFriendStatuses();') && loop.indexOf('Monitor.Exit(pushFetchLock);') > 0,
    price: loop.includes('updateIxiPrice(ct); ' + asks) && count(loop, asks) === 2,
    token: price.includes('client.PostAsync(Config.priceServiceUrl, httpContent, ct).Result') && price.indexOf('if (ct.IsCancellationRequested) return;') < price.indexOf('lastPriceUpdate =') && price.includes('if (ct.IsCancellationRequested) return;'),
  });
  row('a3', 'a message that this run of the node cannot take stays on the push server', {
    receive: block(SP, 'public override ReceiveDataResponse? receiveData(') === 'public override ReceiveDataResponse? receiveData(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification = true, bool alert = true) { if (endpoint != null) { return receive(bytes, endpoint, fireLocalNotification, alert); } keepOnServerWhenStopped(); ReceiveDataResponse? rdr = receive(bytes, endpoint, fireLocalNotification, alert); if (!App.isInForeground) { CoreMessageWriter.writeArrivalsNow(); } keepOnServerWhenStopped(); return rdr; }',
    look: block(SP, 'private void keepOnServerWhenStopped()').startsWith('private void keepOnServerWhenStopped() { if (!takesMessages || !Node.fetchIsOfThisRun) { throw new OperationCanceledException(')
      && SP.includes('internal bool takesMessages { get { return running && IxianHandler.status != NodeStatus.stopping && IxianHandler.status != NodeStatus.stopped; } }'),
    only: count(SW, 'base.receiveData(') === 1 && count(SP, ' receive(bytes,') === 2 && SW.includes('partial class StreamProcessor : CoreStreamProcessor') && SW.includes('private ReceiveDataResponse? receive(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification, bool alert) {'),
  });
  const lanes = cs('Spixi').map((f) => [f, rd(f)]).filter(([, t]) => t.includes('OfflinePushMessages.fetchPushMessages('));
  row('a4', 'every fetch asks if the node takes messages now, and notes the run that it belongs to', {
    lanes: lanes.map(([f]) => f).sort().join() === 'Spixi/Meta/Node.cs,Spixi/Platforms/Android/SPushService.cs,Spixi/Platforms/iOS/SPushService.cs' && lanes.every(([, t]) => count(t, 'OfflinePushMessages.fetchPushMessages(') === 1),
    asks: lanes.every(([, t]) => { const i = t.search(/if \((Config\.enablePushNotifications && IxianHandler\.wallets\.Count > 0 && |SPIXI\.Meta\.Node\.)fetchMayBegin\(\)\) \{/), b = i < 0 ? '' : block(t.slice(i), t.slice(i, t.indexOf('{', i)));
      return count(t, 'fetchMayBegin()') === (t === ND ? 2 : 1) && count(b, 'OfflinePushMessages.fetchPushMessages(') === 1; }),
    runs: ND.includes('private static volatile int stops = 0; [ThreadStatic] private static int fetchStops;') && ND.includes('internal static bool fetchMayBegin() { fetchStops = stops; return streamProcessor != null && streamProcessor.takesMessages; }') && ND.includes('internal static bool fetchIsOfThisRun { get { return fetchStops == stops; } }')
      && stop.includes('running = false; stops++;') && count(ND, 'stops++') === 1,
  });
  row('a5', 'a chat whose write was refused stays marked for the next write', {
    add: ND.includes('catch (Exception) { CoreMessageWriter.arrivals.markDirty(wallet_address.ToString(), channel); throw; }'),
    write: /requestWriteMessages\(new Address\(address\), channel\); \} catch \(Exception e\) \{ arrivals\.markDirty\(address, channel\); Logging/.test(rd('Spixi/Utils/CoreMessageWriter.cs')),
  });
}
