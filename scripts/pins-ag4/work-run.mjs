/* ag4 — "working" and Stop with the REAL Ixian-Core: the bytes of a packet from the wire (encrypted, received and opened by Core) through the app's own line of
 * StreamProcessor into the REAL SAgentWork.cs and SingleChatPage.Work.cs, and what the app gives to Core's queue. By hand:
 *   node scripts/pins-ag4/work-run.mjs [--libs <folder>]      one line for each case; exit 1 when a case is not as it must be. The model and --libs: ../pins-agt/thread-run.mjs
 * The agent is a stand-in: its packets have the bytes that the agent's plugin sends (the protocol hash is written out below, so another hash is red).
 * LIMITS: no WebView, no network, no other device; Core's queue is read before Core encrypts. The rules one by one: scripts/csh/AgentWorkTests.cs. */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
process.exit(spawnSync(process.execPath, [join(here, '..', 'pins-agt', 'thread-run.mjs'), ...process.argv.slice(2), '--cases', join(here, 'run')], { stdio: 'inherit' }).status ?? 1);
