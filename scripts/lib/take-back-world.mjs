// scripts/lib/take-back-world.mjs — THE ONE WORLD of the two take-back suites (B-0ec4; the split of a row near ten seconds, 主开发 r15546 (h)):
// test-message-take-back (① to ④: the verdict, whose it is, on its way, a frame in the queue) and test-message-take-back-parked (⑤ to ⑦: the
// parked wakes, what hangs on a message, what is kept and sent of it). Every line below is the old suite's own, moved word for word: the
// modules under test, the scratch root and the red copies, the conversations, the turns and the facts waited for, a leg, and ONE HUB (`world`).
// One line changed: REPO climbs one more folder (this file stands in scripts/lib)
import { scratchDir, anchored } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { checker } from './check.mjs';
import { pacedRig } from './paced-wake-rig.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const G = require(path.join(REPO, 'src/channel-groups.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const QW = require(path.join(REPO, 'src/server/queued-wakes.js'));
const ROOT = scratchDir('take-back');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const MUT = mutantCopies('take-back', REPO);
/** a patched copy of a module: ONE named edit, its anchor there exactly once (scratch.mjs anchored) */
const red = (rel, from, to, tag) => MUT.load(rel, anchored(read(rel), from, to, `${rel}: ${tag}`), tag);

const CLAIM_MS = require(path.join(REPO, 'src/turn-carry.js')).LIMITS.claimBoundMs;
const T0 = 1_790_000_000_000;
const cidOf = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, C, X, Z] = [1, 2, 3, 4, 9].map(cidOf);
const NAMES = { [A]: 'alpha', [B]: 'beta', [C]: 'gamma', [X]: 'xray' };   // Z is in no roster: a conversation nobody knows
const rigOf = pacedRig({ ROOT, T0, NAMES });
const turns = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** a fact awaited under a counted ceiling (never a wall clock); a scene that does not form is red by its own name. After many empty turns each
 *  step leaves the disk some room: what is awaited may stand behind a write, and a loop with nothing to do turns faster than any disk */
async function until(pred, what) { for (let i = 0; i < 8000; i++) { const v = pred(); if (v) return v; await new Promise((r) => { if (i < 2000) setImmediate(r); else setTimeout(r, 1); }); } throw new Error('NOT FORMED: ' + what); }
/** a leg that throws is a red line by name, never the end of the run */
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} — the scene did not form`, String((e && e.stack) || e).slice(0, 700)); } };

/** ONE hub. `be` = xray is a chat of that agent IN A TURN whose wrapper queues what it is sent (its verbs in its sidecar); without it xray
 *  is a Claude chat whose inbox takes a post at once. `onRemove(id)` = the stand-in wrapper's hand for a «remove» */
function world(name, { be = null, verbs = ['remove'], ...o } = {}) {
  const W = rigOf(name, { ...(be ? { peerOf: (cid) => (cid === X ? null : { name: cid, socketPath: '/dev/null' }) } : {}), ...o });
  Object.assign(W, { frames: [], removes: [], onRemove: null, left: [] });
  if (be) {
    fs.mkdirSync(path.join(W.dataDir, 'session-buffers'), { recursive: true });
    fs.writeFileSync(path.join(W.dataDir, 'session-buffers', 'w-xray.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode: 'chat', backend: be, threadId: X, caps: { peerMessage: true, notificationSteer: false, queueVerbs: verbs } }));
    W.sessions.set('w-xray', { backend: be, backendSessionId: X, mode: 'chat', name: 'xray', host: null, socketPath: path.join(W.dataDir, 'cw-w-xray'), _isStreaming: true, _turnStateSeen: true, _turnOpenedAt: T0 - 60e3,
      pty: { write: (f) => { const m = JSON.parse(String(f)); if (m.type === 'queue-op') { W.removes.push(m.id); if (m.op === 'remove' && W.onRemove) W.onRemove(m.id); } else W.frames.push(m); } } });
  }
  W.row = (gid, rec, member = X) => G.deliveryOf(W.eng.get(gid), rec, { log: [rec] }).find((x) => x.member === member) || null;
  W.state = (gid, rec, member = X) => { const r = W.row(gid, rec, member); return r ? r.state : 'no-row'; };
  // the units the guard holds: every stamp, minus the reservations given back by their ids
  W.charged = () => { const back = new Set(W.releases.map((r) => r && r.reservation).filter(Boolean)); return W.notes.filter((n) => !n.carried && !n.ended && !(n.reservation && back.has(n.reservation))).length; };
  W.returned = () => W.releases.filter((r) => r && r.reservation).length;
  W.post = async (gid, from, text, extra = {}) => { W.c.now += 1000; const r = await W.eng.post({ group: gid, from, text, ...extra }); if (!r.ok) throw new Error('post: ' + JSON.stringify(r)); return r; };
  W.pair = async (from = A) => { W.c.now += 1000; const r = await W.eng.sendToAgent({ from, to: X, text: 'hello', wake: false }); if (!r.ok) throw new Error('pair: ' + JSON.stringify(r)); return r.group.id; };
  W.turnOf = async (cid) => { const rep = W.eng.reportsForTurn(cid, { budget: 4000 }); await W.eng.commitReports(cid, rep.marks); return rep; };
  /** a --wake into the running turn: written, listed by the wrapper under `id`, answered «queued» */
  W.queued = async (gid, from, text, id) => { const r = await W.post(gid, from, text, { wake: true }); W.left.push(id); W.list(); W.deliver.settleRpcDelivery(X, { ok: true, mode: 'queued' }); await turns(); return r.message; };
  W.list = () => W.deliver.noteQueueItems(X, W.left.map((id) => ({ id })), { fresh: true });
  /** the wrapper's «remove», as data/bin/agy-wrapper.js answers it: the words handed back, its answer, the queue as it stands */
  W.giveBack = (id, text) => { W.left = W.left.filter((x) => x !== id); const ours = W.deliver.noteHandedBack(X, text, 'removed from the queue before it was delivered'); W.deliver.noteQueueOp(X, { op: 'remove', id, ok: true }); W.list(); return ours; };
  /** …and when its turn began first: the item left, a turn started, «gone» */
  W.startsFirst = (id) => { W.left = W.left.filter((x) => x !== id); W.deliver.noteTurnEnded(X); W.list(); W.deliver.noteTurnStarted(X); W.deliver.noteQueueOp(X, { op: 'remove', id, ok: false, reason: 'gone' }); };
  W.onDisk = () => { try { return JSON.parse(fs.readFileSync(path.join(W.dataDir, 'msg-queued.json'), 'utf8')).entries; } catch { return null; } };
  return W;
}
const statesOf = (r) => (r.messages || []).map((m) => m.of.map((x) => `${x.name}:${x.state}${x.why ? '/' + x.why : ''}`).join(',')).join(' | ');
const textsSeen = async (W, gid, by) => (await W.eng.readPage({ by, group: gid })).records.map((r) => r.text);

export { REPO, ok, report, read, G, GE, DELIVER, QW, ROOT, MUT, red, CLAIM_MS, T0, A, B, C, X, Z, NAMES, turns, until, leg, world, statesOf, textsSeen };
