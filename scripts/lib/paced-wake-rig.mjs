// scripts/lib/paced-wake-rig.mjs — THE ONE RIG of the three paced suites (test-paced-wake-retry, test-paced-wake-retry-rounds,
// test-paced-wake-retry-held), moved WHOLE out of each (主开发 r10825: the three held it byte for byte), so its settle takes the park's
// landing BY CONSTRUCTION through the one helper (scripts/lib/park-landing.mjs). The REAL deliverer + groups engine over one data
// folder, a scripted post, a recording guard, ONE manual clock for the park (`shared`: two rigs over the same clock and folder).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spellLanding, spellWatch, PARK_LANDING_MS } from './park-landing.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GE0 = require(path.join(REPO, 'src/server/groups-engine.js'));
const DELIVER0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
/** the rig over the suite's own scratch folder `ROOT`, its clock's start `T0` and its roster's names `NAMES` → rig(name, options) */
export function pacedRig({ ROOT, T0, NAMES }) {
  let seq = 0;
  return function rig(name, { refuse = new Set(), peerOf = null, post = null, guard = null, hosts = null, GE = GE0, DELIVER = DELIVER0, dir = null, shared = null, heldRetry = null, writer = null, engine = {} } = {}) {   // engine: more of its options ({tailsBytes: 1}: it keeps ONE group's log in memory, the last asked); writer: a planted one under the park alone (scripts/lib/park-landing.mjs heldParkWriter)
    const dataDir = dir || path.join(ROOT, name + '-' + (++seq));
    fs.mkdirSync(dataDir, { recursive: true });
    const c = shared || { now: T0, timers: [] };
    const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
    const sessions = new Map();
    const roster = Object.entries(NAMES).map(([cid, n]) => ({ cid, name: n, groups: ['tg1'], reachability: null }));
    for (const r of roster) sessions.set('w-' + r.name, { claudeSessionId: r.cid, backendSessionId: r.cid, name: r.name, mode: 'chat', backend: 'claude', _isStreaming: false, _turnStateSeen: true });
    const R = { c, dataDir, sessions, posts: [], cards: [], auths: [], notes: [], releases: [], logs: [], answers: [], refuse, hostPosts: [], audit: [] };
    const log = (...a) => R.logs.push(a.join(' '));
    const quiet = { info: log, warn: log, log };
    R.deliver = DELIVER.create({
      dataDir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log, renderBatch: AR.renderMsgStash, ...(writer ? { writer } : {}),
      peerMsg: {
        findPeer: peerOf || ((cid) => ({ name: cid, socketPath: '/dev/null' })),
        postToPeer: post || (async (peer, text) => { const a = R.answers.length ? R.answers.shift() : { ok: true, phase: 'written' }; const out = typeof a === 'function' ? await a(text) : a; if (out.ok) R.posts.push({ cid: peer.name, text }); return out; }),
        postChannelEvent: async () => ({ ok: false }),
      },
      getHosts: () => hosts, getConvIndex: () => (hosts ? { ownerHost: () => 'h1' } : null),
      emitPeerCard: (cid, card) => { R.cards.push({ cid, ...card }); return true; },
      authorizeSpend: (q) => { R.auths.push({ reason: q.reason, cid: q.cid }); if (guard) return guard.authorize(q); return refuse.has(q.cid) ? { ok: false, why: 'hour-cap', detail: 'hour cap reached', limits: { perIdentityHour: 1 } } : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: 'h' + R.auths.length }; },
      noteSpend: (q) => { R.notes.push(q); if (guard) guard.note(q); }, releaseSpend: (q) => { R.releases.push(q); if (guard) guard.release(q); },
    });
    R.store = createChannelStore({ dir: path.join(dataDir, 'channels'), log: quiet, ...(heldRetry ? { heldRetry } : {}) });
    R.todos = new UserTodoManager({ dataDir, now: () => c.now });
    R.eng = GE.create({ ...engine, store: R.store, deliver: R.deliver, broadcast: () => { }, now: () => c.now, paceClock: () => c.now, roster: () => roster, groupSetting: () => 'none', log: quiet, userTodos: R.todos });
    // 主开发 r10825: THE SETTLE TAKES THE PARK's LANDING, by construction (scripts/lib/park-landing.mjs): after the posts in flight settle,
    // WHILE A STAMP SPELL STANDS OPEN (r10947: the narrower form), its landing and the landing's own turns — a frame whose claim stamp missed its bound (three seconds off the loop since r15177)
    // was put back, and the landing re-arms it at this same instant (the clock's loop below fires it) — under the helper's named bound
    const parkFile = path.join(dataDir, 'msg-retry.json'), spellOpen = spellWatch(R.logs);   // r10947: the landing waited ONLY while a stamp spell stands open
    R.settle = async () => { for (let i = 0; i < 2; i++) { await R.deliver.settleRetries(2000); await spellLanding(R.deliver, parkFile, writer, spellOpen, { what: 'the paced rig\'s settle' }); if (!i) await sleep(1); } };
    /** move the clock to `to`, firing every timer in its order */
    R.advanceTo = async (to) => {
      for (;;) {
        c.timers.sort((x, y) => x.at - y.at);
        const t = c.timers[0];
        if (!t || t.at > to) break;
        c.timers.shift();
        c.now = Math.max(c.now, t.at);
        t.fn();
        await R.settle();
      }
      c.now = to;
      await R.settle();
    };
    R.at = (ms) => R.advanceTo(T0 + ms);
    /** 主开发 r15976 (lane bl-fleet) — THIS PROCESS DIES WITH A POST ON THE WIRE, at `ms`. The due wake's post is taken and never answered. The
     *  deliverer lands an entry's stamp BEFORE its post leaves, so a post that is taken is a stamp on the disk: that fact is waited for, never a
     *  number of milliseconds. (Three scenes waited 5 ms; on a test machine at load 69 the stamp was not there yet, the next process read a wake
     *  nobody had stamped and sent it.) A timer is fired only while no attempt is in flight, so no second conversation posts first. Nothing of
     *  this process runs after it: `shared` = the clock the next one takes over */
    R.diesPosting = async (ms) => {
      let taken = false;
      R.answers.push(() => { taken = true; return new Promise(() => { }); });
      c.now = T0 + ms;
      for (const end = Date.now() + PARK_LANDING_MS; !taken && Date.now() < end;) {
        c.timers.sort((x, y) => x.at - y.at);
        if (!R.deliver.retryInFlightCount() && c.timers.length && c.timers[0].at <= c.now) c.timers.shift().fn();
        await spellLanding(R.deliver, parkFile, writer, spellOpen, { what: 'a process that dies with a post on the wire' });
      }
      if (!taken) throw new Error(`NOT FORMED: no post was on the wire when the process died (${PARK_LANDING_MS / 1000} s)`);
      if (!/"inflight":/.test(fs.readFileSync(parkFile, 'utf-8'))) throw new Error('NOT FORMED: a post is on the wire and its stamp is not on the disk');
      c.timers.length = 0;
    };
    R.group = async (nm, by, members) => { const r = await R.eng.create({ by, name: nm, members, quiet: true }); if (!r.ok) throw new Error('create: ' + JSON.stringify(r)); return r.group.id; };
    R.say = (gid, from, text, extra = {}) => R.eng.post({ group: gid, from, text, mayWake: R.eng.pacerFor(from), ...extra });
    R.owed = (cid) => R.deliver.retryPeek(cid).filter((e) => e.held && e.held.why === 'paced');
    R.turn = async (cid) => { const rep = R.eng.reportsForTurn(cid, { budget: 4000 }); await R.eng.commitReports(cid, rep.marks); await R.settle(); return rep; };
    R.close = () => { try { R.deliver.closeRetries(); R.deliver.flush(); } catch { } try { R.store.close(); } catch { } };
    return R;
  };
}
