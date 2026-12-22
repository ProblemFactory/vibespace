// scripts/lib/msg-retry-held-world.mjs — THE ONE WORLD of test-msg-retry-held's two suites (主开发 r11063 / r11130, lane bl-tests-a: the
// split of a row past nine seconds): test-msg-retry-held (① to ⑫: the store read and the park's write) and test-msg-retry-held-stamp
// (⑬ to ⑮: the stamp law). Every line below is the old suite's own, moved word for word: the deliverer under test and its source, the
// scratch root and the mutant copies, the clock's start, the two conversations, the stand-in error and the turn, THE ONE DELIVERER OVER A
// SCRATCH data/ (world — its clock takes the park's landing through scripts/lib/park-landing.mjs after each fired timer) and the cut.
// One line changed: REPO's URL climbs one more folder (this file stands in scripts/lib). Each suite builds its own scratch root at its
// load, and keeps its own count of the folders it makes (`k`, `ws`) beside the world's (`w`).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from '../mutant-copy.mjs';
import { spellLanding, spellWatch } from './park-landing.mjs';   // 主开发 r10825 / r10947: the park's landing after each fired timer, ONE text — only while a stamp spell stands open
import { scratchDir, anchored } from '../scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
const ROOT = scratchDir('mr-held');
const DELIVER0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const DSRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8');
const MUT = mutantCopies('mr-held', REPO);
const T0 = 1_790_000_000_000;
const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'aaaaaaaa-0000-4000-8000-000000000002';
const stand = (code) => Object.assign(new Error(`${code}: stand-in`), { code });
const tick = () => new Promise((z) => setImmediate(z));

let wn = 0;
/** one deliverer over a scratch data/: `failBoot` = the start's read fails by that code, `asideFails` = the start's set-aside refused */
function world(DL = DELIVER0, { text = null, failBoot = null, asideFails = false, dir = null, posts = null, c: c0 = null, dead = [], writer = null, landings = true, stampLandMs = null, inbox = { n: 1 }, spend = null, sessions = null } = {}) {   // B-574d (主开发 r15177): a stamp's own bound, off the loop; `inbox.n` = which inbox a conversation has NOW (its CLI started again), `inbox.fail` = the answer every post gets; `spend` = {asked, noted, given} the money gate's calls; `sessions` = the running sessions (a wrapper's queue: a conversation with no inbox here)
  const dataDir = dir || path.join(ROOT, `w${++wn}`); fs.mkdirSync(dataDir, { recursive: true });
  const file = path.resolve(path.join(dataDir, 'msg-retry.json'));
  if (text != null) fs.writeFileSync(file, text);
  const c = c0 || { now: T0, timers: [] }, logs = [];
  const realRead = fs.readFileSync, realRename = fs.renameSync;
  let boots = 0;
  if (failBoot) fs.readFileSync = function (p, ...a) { if (!boots && path.resolve(String(p)) === file) { boots++; throw stand(failBoot); } return realRead.call(this, p, ...a); };
  if (asideFails) fs.renameSync = function (a, b) { if (path.resolve(String(a)) === file) throw stand('EACCES'); return realRename.call(this, a, b); };
  let d;
  try {
    d = DL.create({ dataDir, activeSessions: sessions || new Map(), serverSetting: () => undefined, log: (...a) => logs.push(a.join(' ')), ...(writer ? { writer } : {}), ...(stampLandMs ? { stampLandMs } : {}),
      peerMsg: { findPeer: (cid) => (dead.includes(cid) ? null : { name: cid, socketPath: '/dev/null', inbox: inbox.n }),   // `dead`: ENDED conversations (no inbox — a wake owed to one goes to the resume line)
                 postToPeer: async (peer, text) => { if (inbox.fail) return { ...inbox.fail }; if (!posts) return { ok: false }; posts.push({ cid: peer.name, text, inbox: peer.inbox }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
      ...(spend ? { authorizeSpend: (q) => { spend.asked.push(q.cid); return { ok: true, identity: { key: 'acct', name: 'Stand-in' }, hold: `h${spend.asked.length}`, reason: q.reason }; }, noteSpend: (x) => spend.noted.push(x.hold), releaseSpend: (x) => spend.given.push(x.hold) } : {}),
      retryClock: { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } } });
  } finally { fs.readFileSync = realRead; fs.renameSync = realRename; }
  const spellOpen = spellWatch(logs);   // r10947: the deliverer's own words, read for a stamp spell
  const park = (cid, key) => d.parkOwedWake(cid, { producer: 'test-held', key, retryInMs: 60_000, text: 'a wake held for the pace', meta: { k: key } });
  const settle = async () => { for (let i = 0; i < 4; i++) { const p = d._retryReading(); if (p) await p; await tick(); } };
  const onDisk = () => (fs.existsSync(file) ? realRead(file, 'utf8') : null);
  const asides = () => fs.readdirSync(dataDir).filter((f) => f.startsWith('msg-retry.json.corrupt-')).length;
  /** the manual clock moved to `to`, every timer fired in its order, each attempt settled */
  const advanceTo = async (to) => { for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > to) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await d.settleRetries(2000); if (landings) await spellLanding(d, file, writer, spellOpen, { what: 'the main clock' }); await tick(); } c.now = to; await d.settleRetries(2000); if (landings) await spellLanding(d, file, writer, spellOpen, { what: 'the main clock' }); await tick(); };   // r10825: the park's landing (`landings: false` = a leg whose writer refuses on purpose)
  return { d, c, file, dataDir, logs, park, settle, onDisk, asides, advanceTo };
}
const cut = (src, from, to, why, tag) => MUT.load('src/server/conversation-deliver.js', anchored(src, from, to, why), tag);

export { require, REPO, ROOT, DELIVER0, DSRC, MUT, T0, A, B, stand, tick, world, cut };
