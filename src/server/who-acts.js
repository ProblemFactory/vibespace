'use strict';
// WHO ACTS NOW (the book of decisions, src/trail.js) — ORCH: the one place where an author is minted, and what it is carried in. A door never says who; a store that changes something asks `now()`.
//   · MINTED, NEVER TYPED: an author is made here from what came with the request, the socket or the caller, frozen, and known again by that object alone (`minted`): one that was written down by hand is refused by the book
//     (src/server/trail.js). What is still owed carries it along as plain words (`kept`), and gets it back through its shape (`again`).
//   · CARRIED by the request's own chain (AsyncLocalStorage), as the grants store carries its acts. A CONTEXT IS OVER once the answer is sent, or the socket message's handler has settled: a timer that a press began would name the
//     presser for ever. Over, or none: `unknown`, with the door where one is known. What the store writer's thread tells back stands in another act's chain, so whoever writes a line asks AT THE ACT, never at its landing.
//   · A WORD OF THE HUB'S OWN WINS OVER THE CONTEXT (HUB_WORDS): what VibeSpace does by itself inside somebody's request is not that one's. Every other word a writer hands on is one of the doors' own (DOOR_WORDS): it says who the
//     DOOR takes it for, the rules of the grants read it, and the book does not.
const { AsyncLocalStorage, AsyncResource } = require('async_hooks');
const { authorOf } = require('../trail.js');
const { Auth } = require('../auth.js');
const WO = require('../write-origin.js');
const { sameToken } = require('../pairing-token.js');
const { viewerLabel } = require('../desktop-viewers.js');

/** the words by which a writer of the grants says that it is the hub's own act → its rule (src/trail.js RULES) */
const HUB_WORDS = Object.freeze({
  'window-went-on': 'window-went-on', 'window-restarted': 'left-out-along', keeper: 'window-went-on', 'copy-known': 'copy-known', 'id-change': 'id-change', 'sign-in-notice': 'id-change',
  'machine-removed': 'machine-removed', link: 'account-begins', 'ended:gone': 'gone-for-good', 'ended:system': 'gone-for-good', 'access-ended': 'access-ended', system: 'time-over', hub: 'job-gone', vault: 'key-gone', rollback: 'rolled-back',
  boot: 'start-completes', migration: 'migration', 'migration-check': 'migration',
});
/** …of these the act is whoever's that presses, where somebody does, and the word says how: a machine is removed by a person, or it is gone from the list as that is read */
const PRESSED = Object.freeze(['machine-removed']);
/** …and the doors' own words: a person (`user`, with the sign-in's handle behind it), the vault's card and the sign-in card, a file of settings put back, one of a team, an agent, an agent's own window, what was ticked for a start */
const DOOR_WORDS = /^(?:(?:ended:)?(?:user|owner|human|unknown)(?::\S*)?|import|team|agent(?::\S*)?|self-open|request|start(?::\S*)?)$/;
/** …and one that is neither: nobody has said yet whose act that is, so the book counts it (src/server/trail.js health) and test-architecture is red on one that stands in the code */
const wordKnown = (w) => !w || Object.prototype.hasOwnProperty.call(HUB_WORDS, w) || DOOR_WORDS.test(w);

const ALS = new AsyncLocalStorage(), MINTED = new WeakSet();
const mint = (by) => { const a = Object.freeze(authorOf(by)); MINTED.add(a); return a; };
const UNKNOWN = mint({ kind: 'unknown' }), nobody = (said) => (said ? mint({ kind: 'unknown', said: String(said) }) : UNKNOWN);
/** was this author made here? */
const minted = (by) => !!by && MINTED.has(by);

/** what the hub knows its callers by, handed once at its start: { sessions(): Map id → session, idOf(session): its own conversation, jobs(), ownerOf(job): that conversation, signIn(): is one asked for here, login(handle): that
 *  sign-in's record | null: there is none | undefined: not to be told here } */
let deps = {};
const wire = (d) => { deps = { ...deps, ...d }; };
const ask = (name, ...a) => { try { return typeof deps[name] === 'function' ? deps[name](...a) : undefined; } catch { return undefined; } };

/** a person's device, as a line has it: «Chrome, Windows» */
const deviceWords = (ua) => (ua ? viewerLabel(ua).replace(' · ', ', ') : '');
const personOf = (id, ua) => mint({ kind: 'person', id, name: deviceWords(ua) });
/** the live conversation of a session, by its own id, or its window's name where it has none yet */
const agentOf = (id, s, more = {}) => mint({ kind: 'agent', id: String(ask('idOf', s) || `webui:${id}`), name: s && s.name, ...more });
function bearerOf(token) {
  const sessions = () => ask('sessions') || [];
  if (token.startsWith('vsst_')) { for (const [id, s] of sessions()) if (s && sameToken(token, s.agentToken)) return agentOf(id, s); return nobody('a session token that no conversation has'); }
  const jm = ask('jobs'), job = jm && typeof jm.jobByToken === 'function' ? jm.jobByToken(token) : null, cid = job ? ask('ownerOf', job) : null;
  if (!job && jm && typeof jm.tokenHeldAnswer === 'function' && jm.tokenHeldAnswer(token)) return nobody('a job token, while the jobs cannot be read');
  if (!job || !cid) return nobody(job ? 'a job whose conversation is not known' : 'a job token that no job has');
  for (const [id, s] of sessions()) if (String(ask('idOf', s) || '') === String(cid)) return agentOf(id, s, { job: String(job.id) });
  return mint({ kind: 'agent', id: String(cid), job: String(job.id) });
}
/** WHO ASKS, of one request under /api. A token first: whoever hands one is not the page, whatever else came with it */
function ofReq(req) {
  const h = (req && req.headers) || {}, head = /^Bearer\s+(\S+)/i.exec(String(h.authorization || '')), token = head ? head[1] : String((req && req.body && req.body.token) || '');
  if (/^(?:vsst_|jbt_)/.test(token)) return bearerOf(token);
  if (WO.pressBearer(h)) { const id = ask('keyOf', token); return id ? mint({ kind: 'key', id: String(id) }) : nobody('a token of another kind'); }
  if (ask('signIn') === true) { const handle = Auth.signInHandle(req), rec = handle ? ask('login', handle) : null; return handle && rec !== null ? personOf(handle, (rec && rec.ua) || h['user-agent']) : nobody('no sign-in'); }
  // nobody signs in here: the page of this very VibeSpace is the person's, and a call with no page behind it is nobody's
  return WO.pageVerdict(h, WO.ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) })).ok ? personOf('local', h['user-agent']) : nobody('no page behind it');
}
/** …of one page's socket, as its handshake proved it (src/ws-handler.js) */
function ofWs(ws) {
  if (!ws || ws._personPage !== true) return nobody('no page behind it');
  const id = String(ws._actBy || '').replace(/^human:/, '') || 'local', rec = id === 'local' ? null : ask('login', id);
  return personOf(id, (rec && rec.ua) || ws._pageUa);
}
/** …a paired frontend of the person's own (src/routes/frontend-door.js): the person, that frontend as the device */
const ofFrontend = (row) => mint({ kind: 'person', id: `frontend:${row.id}`, name: row.name });
/** …VibeSpace itself, by one of its rules */
const hub = (rule) => mint({ kind: 'hub', id: rule });
/** …the agent program itself, where nobody pressed */
const program = (id, s) => mint({ kind: 'program', id: String(ask('idOf', s) || `webui:${id}`) });

// ── carried ──
/** what a request or a message begins: worked out when a store asks, once */
const begins = (make, via) => ({ make, via, by: null, over: false });
/** who acts now → { by, via }: over, or none, nobody that is known (`said`: the word the writer was handed) */
function now(said = '') {
  const c = ALS.getStore(); if (!c) return { by: nobody(said), via: '' }; if (c.over) return { by: nobody(said), via: c.via ? `after ${c.via}` : '' };
  if (!c.by) { try { c.by = c.make(); } catch (e) { c.by = nobody(`not to be told (${(e && (e.code || e.name)) || 'an error'})`); } }
  return { by: c.by.kind === 'unknown' && said ? nobody(`${said}${c.by.said ? `: ${c.by.said}` : ''}`) : c.by, via: c.via };
}
/** the door that somebody's act goes through now ('': none, or it is over) */
const door = () => { const c = ALS.getStore(); return c && !c.over ? c.via : ''; };
/** the author of what a writer hands on under the word `w`: one of the hub's own wins over whoever is asking (not over a rule that was named round it), any other is the door's and says nothing here → { by, via } */
function byWord(w) {
  const word = String(w || ''), rule = Object.prototype.hasOwnProperty.call(HUB_WORDS, word) ? HUB_WORDS[word] : null, c = ALS.getStore();
  if (PRESSED.includes(rule)) { const at = now(word); if (['person', 'agent', 'key'].includes(at.by.kind)) return at; }
  return rule && !(c && !c.over && c.by && c.by.kind === 'hub') ? { by: hub(rule), via: door() } : now(word);
}
/** `fn` as somebody's act, in a chain of its own that is over as it has settled */
function as(by, fn, via = null) {
  if (!minted(by)) throw Object.assign(new Error('who acts is made by src/server/who-acts.js alone'), { code: 'EWHO' });
  const at = ALS.getStore(); return run({ by, via: via === null ? (at && at.via) || '' : via, over: false, make: null }, fn);
}
/** …and lets go of what it was made from: whatever was begun in that chain (a timer, a socket) keeps the context for as long as it lives, and a whole request with it */
const ends = (c) => { c.over = true; c.make = null; c.by = null; };
/** `fn` as the act of whoever acts now, with an automation key: a conversation's own act, and the key beside it */
function withKey(keyId, fn) { const at = now(); return at.by.kind === 'agent' ? as(mint({ ...at.by, key: String(keyId) }), fn, at.via) : fn(); }
function run(c, fn) {
  const end = () => ends(c); let r; try { r = ALS.run(c, fn); } catch (e) { end(); throw e; }
  if (r && typeof r.then === 'function') r.then(end, end); else end();
  return r;
}
/** A FUNCTION THAT SOMEBODY ELSE'S END WILL CALL (a turn in a line, a landing of the store writer's) runs as whoever hands it over, for as long as that one's own answer is not sent */
const handed = (fn) => AsyncResource.bind(fn);
/** an author that goes along with what is still owed (a record, a note) → plain words (null: nobody that is known, and nothing to say of it), and back: null where they have not the shape of one */
const kept = (by = now().by) => (minted(by) && (by.kind !== 'unknown' || by.said) ? { ...by } : null);
const again = (x) => { try { return x && typeof x === 'object' ? mint(x) : null; } catch { return null; } };

/** the door as a line has it: the first word behind /api, and the second one behind /api/agent. No id, no name of a file */
function viaOf(req) {
  const p = String((req && (req.originalUrl || req.url)) || '').split('?')[0].split('/').filter(Boolean).map((x) => x.replace(/[^\w.-]/g, '').slice(0, 40)); if (p[0] === 'api') p.shift();
  return p[0] === 'agent' && p[1] ? `agent/${p[1]}` : `api/${p[0] || ''}`;
}
/** THE ONE MIDDLEWARE in front of every /api route, behind the gate (server.js) */
function middleware(req, res, next) {
  const c = begins(() => ofReq(req), viaOf(req)), end = () => ends(c);
  res.once('finish', end); res.once('close', end); return ALS.run(c, next);
}
/** …and the one wrap around each message of a page (src/ws-handler.js): over once its handler has settled */
const onMessage = (ws, type, fn) => run(begins(() => ofWs(ws), `ws:${String(type || '').replace(/[^\w-]/g, '').slice(0, 40)}`), fn);

module.exports = { HUB_WORDS, DOOR_WORDS, wordKnown, wire, ofReq, ofWs, ofFrontend, hub, program, nobody, now, door, byWord, as, withKey, handed, kept, again, minted, middleware, onMessage, viaOf };
