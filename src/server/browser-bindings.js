'use strict';
/**
 * THE CONVERSATION → BROWSER KEY BINDING, IN A STORE THAT OUTLIVES THE WEBUI
 * SESSION (docs/design-agent-browser-v2.zh.md §3.2.1, P0 r5) — ORCH.
 *
 * WHY THIS FILE EXISTS. §3.2.1's continuity ladder promises that a RESUMED
 * conversation keeps its browser key (`vs-<browserKey>` survives resume), and
 * rounds 1–4 recovered that key from `data/session-meta` — the join
 * `reading-repair._sessionKeyMap` already offered. That join reads exactly the
 * files the product's OWN Terminate → Resume flow deletes: ws-handler's kill
 * case and session-stdout's pty-exit path both UNLINK the meta file (with an
 * in-memory tombstone only), so every resume of a STOPPED conversation found
 * nothing, minted a new key, warned `resume-unknown` and orphaned the previous
 * namespace's daemon and chromium until the idle timeout — MEASURED on a real
 * worktree server (session 1 `bk-c4de4a0c`, ws kill ⇒ 0 meta files name the
 * conversation, resume ⇒ `bk-fa78e54c`). The rung fired only while the
 * previous webui session's meta still existed, i.e. never in the flow it was
 * written for.
 *
 * THE FIX IS A RECORD WHOSE LIFETIME IS THE CONVERSATION'S, not the session's:
 * `data/browser-env/bindings.json` = `{ v: 1, byConversation: { <sid>: { key,
 * at } } }`, written at the ONE meta choke point (`session-stdout.
 * writeSessionMeta` — every producer of a meta record passes through it, so a
 * conversation id that arrives late through an init frame or a lock file is
 * bound the moment the record carries both facts), never deleted by a kill,
 * and consulted FIRST by `browser-env.priorKeyFor` (the meta join stays as the
 * second rung for a store that predates this file).
 *
 * A RECORD MAY NOT BIND THE CONVERSATION IT WAS FORKED FROM (r6, the round-5
 * verifier's HIGH, reproduced end to end). A claude fork is created with
 * `claudeSessionId` = the PARENT's id (ws-create resumes the parent with
 * `--fork-session`; the fork's own id is announced by the CLI's init frame
 * later and adopted then), and a codex fork the same way (the wrapper's
 * `thread/fork` reports the new thread id in a later `wrapper_meta`). Both
 * mint a NEW browser key (D15). So the fork's FIRST meta write carries
 * {<parent id>, <fork key>} — and r5's hook, which asked only "does this
 * record carry a conversation id and a key", bound the PARENT to the FORK's
 * browser. Measured on a real worktree server: resume X → `bk-46105b3b`, kill,
 * fork X → `bk-7f667dbf`, and 500 ms later `bindings[X].key` = `bk-7f667dbf`;
 * kill the fork, resume X → the parent's process carries the FORK's
 * `AGENT_BROWSER_SESSION` (two conversations on one browser — `close --all`
 * from either closes the other's tabs, the incident P0 exists to stop, D15
 * reversed), the parent's own daemon + chromium orphaned under its old
 * namespace, and NOT ONE journal line (rung 1 answered confidently). Note the
 * claim r5 made here — "a fork binds under ITS OWN new id" — was true of the
 * ADOPTION write and false of every write before it; and `forkRequested` is
 * not the fact to ask, because it stayed `true` in the file after a claude
 * adoption (the adoption write spread the old record and never re-listed it —
 * re-listed `false` since the fork-group round 2, but older records keep it)
 * and stays `true` for ever on a codex or opencode fork (nothing clears it).
 *
 * TWO LAYERS, each with its own control (test-browser-profiles §⑳,
 * test-browser-continuity §②):
 *   ① THE RULE, at the choke point: the record SAYS which conversation it was
 *     forked from (`forkSourceId`, written by ws-create's first meta write and
 *     carried by every later write's spread — `data.forkedFromId || data.
 *     resumeId` under `data.fork`, harness-neutral: an opencode fork is minted
 *     BEFORE the spawn so its record names the fork's own id ≠ the source and
 *     binds at once, exactly as today), and `bindableIdOf(meta)` answers ''
 *     while the record's conversation id IS that source. After the harness
 *     adopts the fork's own id the record names a different id and binds it.
 *   ② THE BELT, in the store: a binding is written ONCE per conversation. A
 *     different key for a conversation that already has one is REFUSED and
 *     journalled (once per pair; counted as `browser-binding-move-refused`).
 *     A refusal is never a lost binding: the conversation keeps the key it
 *     had.
 *
 * A KEY IS BOUND TO THE CONVERSATION IT WAS DECIDED FOR (r7, the round-6
 * verifier's MEDIUM — the IMPLICIT fork). A `claude --resume X` whose
 * conversation is LOCKED by another live claude silently forks to a NEW id Y
 * (claude's own double-writer protection; codex/ACP can re-mint on resume
 * too), and the consumers ADOPT it: the record now names Y beside the key K
 * that `browserKeyFor` decided for X, and r6's rule — which asks only "is
 * this the conversation you were forked FROM" — bound Y → K. Two
 * conversations on one browser for ever, with no fork flag and no journal
 * line. So the origin meta write also states `browserKeyFor` = the
 * conversation the key was DECIDED for (a resume's resumeId; a fork NEVER —
 * its key belongs to the id the harness will announce; a new session NONE —
 * the first announced id is the one), `bindableIdOf` refuses any other id,
 * and the store's belt refuses to bind a NEW conversation to a key already
 * bound to a different one (`browser-binding-share-refused`, once per pair).
 * The choke point SAYS it once per (session, id): the running process keeps
 * the browser it spawned with (a spawn env is immutable) and Y's next resume
 * mints its own key instead of inheriting X's cookies.
 *
 * SHAPE RULES. The key is `claudeSessionId || backendSessionId` — the same
 * rule `_sessionKeyMap` uses, so the two rungs can never disagree about which
 * id a conversation is filed under. Bounded: `MAX_BINDINGS` newest
 * conversations survive a prune, because the file is read on every resume and
 * a conversation that has not been resumed in a thousand others is not the one
 * being resumed now. Atomic (tmp + rename), 0600 like every file its sibling
 * module writes. The recorder keeps a change-detection cache so the ~dozens of
 * meta writes a session makes per turn cost NO disk write once the binding is
 * on disk; the reader re-reads the file per lookup (one resume = one read).
 */
const fs = require('fs');
const path = require('path');

const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // r3585 (B-f276 family's leftover): a failed or torn read engages the family's hold
const GO = require('../browser-goes-on.js');   // PURE (row B-8656): a browser that goes along with the conversation begun in its window
const FILE_NAME = 'bindings.json';
const DIR_REL = 'browser-env';           // the same directory browser-env.js owns (its ENV_DIR)
const MAX_BINDINGS = 4096;
const FILE_MODE = 0o600;
const KEY_RE = /^bk-[0-9a-f]{8}$/;
const REFUSAL_METRIC = 'browser-binding-move-refused';
const SHARE_METRIC = 'browser-binding-share-refused';   // r7: a NEW conversation offered a key another one holds
const IMPLICIT_FORK_METRIC = 'browser-binding-implicit-fork'; // r7: the harness announced an id the key was not decided for
// ── r3585: THE STORE-READ LAW for the bindings (the family's leftover, its second file) ──
// The healthy road (browser-stores): the file is read ONCE a process into the one document every instance shares (session-stdout's,
// the keeper's, the kept store's …; DOCS below). A read that FAILS or bytes that do not parse ENGAGE ONE HOLD for the file,
// shared by every instance (HELD below): while it stands no call reads the file again on the hub's loop — each answers «unknown» as
// r3054 made it (nothing ends, nothing is written over it, readers show no rows) — and the helper reads it again OFF the loop. LIFTED
// with a list: that list is the document, with no restart. LIFTED with NO list (torn bytes kept aside once, or the file gone after
// a failed read): the map is REBUILT from the conversations' own records (data/session-meta/*.json: browserKey + the conversation it
// was decided for — the resume's rung 2), read by ONE child with a bound, never on the loop. r3786: a binding the records cannot give (a
// conversation that ended) is made again from its kept folder's NOTE by the kept store's reconcile (restoreFromNotes, only into an empty
// place) — nothing of it waits in memory (an offer refused while held is not kept: the note is the fact). A rebuild that does not finish
// holds the file again — never «rebuilt empty».
const BINDINGS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !!v.byConversation && typeof v.byConversation === 'object' && !Array.isArray(v.byConversation);
const HELD = new Map();   // file → { hold, dataDir, rebuilding, recovered } — one per file, every instance's
// B-574d «browser-stores» (lane nl-migrations, 主开发 r5101): THE ONE DOCUMENT of a file across every instance of this process —
// MEMORY-AUTHORITATIVE. The file is read ONCE (the store-read law below: unknown ⇒ held, never «empty»), every call reads the
// document, and every change hands the file to the store writer (src/store-writer.js: off the loop, whole, synced; an ACT, rank 0).
// The file was this store's own database — every call read it again and record rewrote it whole from those bytes — so a write that
// lands later would have let the next record drop the last one (a lost update) and the refusals judge old bytes; the document is
// what every reader and every refusal now judges. file → { state: 'ok' | 'absent', doc }
const DOCS = new Map();
const writerOf = () => require('../store-writer.js').storeWriter();
// Row B-8656 (主开发 r18314 / r18328): THE ONE LAWFUL MOVE. The belts below refuse a key that has a holder, and a conversation that has a key. A conversation BEGUN in a window takes the
// window's browser along, and says so in the window's own record, step by step (src/browser-goes-on.js): `goesOn` follows those steps, after the record is on the disk, and again at a start of
// the hub. The start's judge and the rebuild from the records follow the same steps. file → { gone: followed in this run (the judge's list may be older), owed: not followed yet, the file is unread }
const STEPS = new Map();
const stepsOf = (file) => { let s = STEPS.get(file); if (!s) STEPS.set(file, s = { gone: [], owed: [] }); return s; };
const STEPS_MAX = 1024;
/** the steps that the records of a start name, the windows' among each other in the order they were taken */
const stepsIn = (rows) => rows.flatMap((row) => (Array.isArray(row) ? GO.dueOf(row[6]) : [])).sort((a, b) => a.at - b.at);
/** …and which conversation the key of such a row is bound to: the one its record names, or, while nobody has spoken to that one yet, the one its browser has not left (row B-8656) → { key, sid } */
function rowBinds(row) {
  const key = String(row[0] || ''), open = GO.openOf(row[6]);
  return { key, sid: open && open.key === key ? open.from : bindableIdOf({ browserKey: row[0], claudeSessionId: row[1] || undefined, backendSessionId: row[2] || undefined, forkSourceId: row[3] || undefined, browserKeyFor: row[4] || undefined }) };
}
/** the steps that `r` says stand now, whatever hung on them before (`had`) */
const stood = (went, r) => went.filter((w) => r.keys.some((k) => k.key === w.key && (k.is === 'moved' || k.is === 'stands'))).map(({ had: _had, ...w }) => w);
/** the document with those steps followed (it is changed in place: every instance reads the one) → GO.follow's answer */
function followIn(doc, went) { const r = GO.follow(doc, went); if (r.changed) { doc.byConversation = r.byConversation; if (Object.keys(r.before).length) doc.before = r.before; else delete doc.before; } return r; }
/** …and the start's judge, by the same steps: what the records said before them is over */
function followJudge(J, went) { for (const k of GO.follow({ byConversation: {} }, went).keys) { if (k.is !== 'moved') continue; for (const w of went) if (w.key === k.key && J.bySid.get(w.from) === k.key) J.bySid.delete(w.from); J.byKey.set(k.key, k.to); J.bySid.set(k.to, k.key); } }
const LIFT_LISTENERS = new Map();   // r3786: file → Set of fns heard after the file's lift (read again, or rebuilt) — the kept store's reconcile
/** r3786: hear `file`'s lifts → the function that stops hearing them */
function onLift(file, fn) {
  if (typeof fn !== 'function') return () => { };
  const f = String(file || ''); let s = LIFT_LISTENERS.get(f); if (!s) { s = new Set(); LIFT_LISTENERS.set(f, s); }
  s.add(fn);
  return () => { const x = LIFT_LISTENERS.get(f); if (x) { x.delete(fn); if (!x.size) LIFT_LISTENERS.delete(f); } };
}
const liftHeard = (file) => { for (const fn of [...(LIFT_LISTENERS.get(file) || [])]) { try { fn(); } catch { } } };
const META_TIMEOUT_MS = 30 * 1000;
/** the child's script: every data/session-meta/*.json's binding facts → [[browserKey, claudeSessionId, backendSessionId, forkSourceId, browserKeyFor, mtimeMs, the steps its browser took]]. One whose window has no
 *  browser in hand, and that says where one went, is listed too, with no key (row B-8656) */
const META_SRC = "const fs=require('fs'),p=require('path');const d=process.argv[1];let n=[];try{n=fs.readdirSync(d)}catch(e){if(e&&e.code==='ENOENT'){process.stdout.write('[]');process.exit(0)}process.stderr.write(String((e&&e.code)||'unreadable'));process.exit(3)}const o=[];const s=(v)=>typeof v==='string'?v.slice(0,200):'';for(const x of n){if(!x.endsWith('.json'))continue;try{const f=p.join(d,x);const m=JSON.parse(fs.readFileSync(f,'utf8'));const k=m&&(m.browserKey||m.browserKeyOwed),q=v=>v&&typeof v==='object'?{profileId:s(v.profileId),origin:s(v.origin),at:v.at,by:s(v.by)}:v;if(typeof k==='string'||(m&&Array.isArray(m.browserWent)&&m.browserWent.length))o.push([s(k),s(m.claudeSessionId),s(m.backendSessionId),s(m.forkSourceId),s(m.browserKeyFor),fs.statSync(f).mtimeMs,(Array.isArray(m.browserWent)?m.browserWent:[]).slice(-32).map(w=>({key:s(w&&w.key),from:s(w&&w.from),to:s(w&&w.to),at:w&&w.at,had:w&&w.had,waits:!!w&&w.waits===true,pick:q(w&&w.pick),cap:w&&w.cap}))])}catch(e){}}process.stdout.write(JSON.stringify(o))";
/** THE ONE WRITER of the file (every instance's record, and the rebuild): its folder 0700, the file 0600, tmp + rename */
/** the document handed to the store writer (its bytes made AT the write: a burst of records is one write) → its landing (true / false).
 *  Never over a HELD file (EHELD: nothing is written over a file that could not be read). A failed landing keeps the document in
 *  memory and the writer retries (said once by the writer's own words). */
function handWrite(file, obj, log = console) {
  DOCS.set(file, { state: 'ok', doc: obj });
  const W = writerOf();   // its folder: made 0700 on the writer's thread where it is missing (`makeDir`); one that stands is set to it by a hub's first start of a conversation (browser-env's ensureDirs) — nothing on the loop (row B-f36a)
  W.dirty(file, { name: 'browser-bindings.write', rank: 0, mode: FILE_MODE, makeDir: true,
    produce: () => {
      const H = HELD.get(file); if (H && H.hold.held()) throw Object.assign(new Error(`${FILE_NAME} is held (its read failed) — nothing is written over it until it reads`), { code: 'EHELD' });
      const d = DOCS.get(file), doc = d ? d.doc : obj, J = JUDGES.get(file);
      // its read (2/8): a binding made before the start's records are read is NOT ON DISK until they judge it — never the next start's
      // document (a kill before then: the conversation's own record gives its key back, rung 2)
      if (J && J.state !== 'ok' && J.early.size) { const by = { ...doc.byConversation }; for (const sid of J.early) delete by[sid]; return JSON.stringify({ ...doc, byConversation: by }, null, 2); }
      return JSON.stringify(doc, null, 2);
    },
    onWritten: (ok, e) => { /* r12716 (2): a DROP is the writer's own line, once an episode */ if (!ok && !(e && e.code === 'EDROPPED')) { try { log.warn?.(`[browser] could not write ${FILE_NAME}: ${(e && (e.code || e.name)) || 'an error'} — kept in memory, the store writer retries`); } catch { } } } });
  return W.durable(file);
}
/** the hold of `file` (made once, at its first failed or torn read) */
function heldOf(file, { dataDir, log, listMetas, execFileImpl }) {
  let H = HELD.get(file);
  if (H) return H;
  H = { hold: null, dataDir, rebuilding: null, recovered: null, log, listMetas, execFileImpl, gen: 0 };
  H.hold = HOLD.create({
    file, valid: BINDINGS_SHAPE, code: 'bindings_unread', aside: (mark) => file + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read which browser belongs to which conversation right now (${h.code}); it reads it again by itself every few minutes. Nothing ends and nothing is written over it until it reads`,
    log: (s) => { try { log.warn?.('[browser] ' + s); } catch { } },
    onLift: (v, facts) => { if (!v) Promise.resolve(rebuildBindings(file, H, (facts && facts.setAside) || null)).then((ok) => { if (ok) { payOwed(file, log); liftHeard(file); } }, () => { }); else { DOCS.set(file, { state: 'ok', doc: v }); payOwed(file, log); liftHeard(file); } },   // r3786: the kept store reconciles from the notes after a lift; browser-stores: the document read again
  });
  HELD.set(file, H);
  return H;
}
/** the steps that waited for the file, followed now that it reads (row B-8656): before anybody else hears that it does */
function payOwed(file, log) {
  const S = stepsOf(file), d = DOCS.get(file); if (!S.owed.length || !d) return;
  const went = S.owed.splice(0), all = went.flatMap((x) => x.went), r = followIn(d.doc, all); S.gone = [...S.gone, ...stood(all, r)].slice(-STEPS_MAX);
  if (r.changed) { const H = HELD.get(file); if (H) H.gen++; handWrite(file, d.doc, log).catch(() => { }); }
  for (const x of went) for (const key of new Set(x.went.map((w) => w.key))) { const k = r.keys.find((y) => y.key === key); if (k && x.heard) { try { x.heard(k); } catch { } } }
}
function listMetaFacts(H) {
  const dir = path.join(H.dataDir, 'session-meta');
  if (typeof H.listMetas === 'function') { try { return Promise.resolve(H.listMetas(dir)).catch((e) => ({ ok: false, why: String((e && e.code) || 'failed') })); } catch (e) { return Promise.resolve({ ok: false, why: String((e && e.code) || 'failed') }); } }
  return new Promise((resolve) => {
    try {
      (H.execFileImpl || require('child_process').execFile)(process.execPath, ['-e', META_SRC, dir], { timeout: META_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, windowsHide: true, env: require('../agent-env.js').serviceEnv(process.env) }, (err, stdout) => {   // r3786 (hold 9): the allowlisted environment
        if (err) return resolve({ ok: false, why: err.killed ? 'the records\' listing passed its bound' : String(err.code || 'failed') });
        try { const a = JSON.parse(String(stdout || '[]')); resolve(Array.isArray(a) ? { ok: true, rows: a } : { ok: false, why: 'no listing' }); } catch { resolve({ ok: false, why: 'no listing' }); }
      });
    } catch (e) { resolve({ ok: false, why: String((e && e.code) || 'spawn failed') }); }
  });
}
function pruneDoc(doc) {
  const e = Object.entries(doc.byConversation);
  if (e.length > MAX_BINDINGS) { e.sort((a, b) => (b[1].at || 0) - (a[1].at || 0)); doc.byConversation = Object.fromEntries(e.slice(0, MAX_BINDINGS)); }
  return doc;
}
/** THE REBUILD from the conversations' own records: each record's key bound to the conversation it may bind (bindableIdOf — a fork
 *  source or an implicit fork binds nothing), the first holder keeping a key (record()'s rule) */
function rebuildBindings(file, H, copy) {
  if (H.rebuilding && H.rebuilding.busy) return H.rebuilding.busy;
  H.rebuilding = { since: (H.rebuilding && H.rebuilding.since) || Date.now(), copy: copy || (H.rebuilding && H.rebuilding.copy) || null, busy: null };
  const r0 = H.rebuilding;
  r0.busy = (async () => {
    const r = await listMetaFacts(H);
    if (!r || !r.ok) {
      try { H.log.warn?.(`[browser] the conversations' records could not be listed to rebuild ${FILE_NAME} (${(r && r.why) || 'failed'}) — it stays HELD: nothing ends and nothing is written; it is tried again at its next read`); } catch { }
      H.rebuilding = null;
      H.hold.start({ state: 'unreadable', error: { code: 'rebuild-unfinished' } });
      return false;
    }
    const at = Date.now(), byKey = new Map();
    for (const row of r.rows) {
      if (!Array.isArray(row)) continue;
      const { key, sid } = rowBinds(row), t = Math.round(Number(row[5])) || at;
      if (!sid || !KEY_RE.test(key)) continue;
      const prev = byKey.get(key);
      if (!prev || t < prev.at) byKey.set(key, { sid, at: t });   // r3717: the FIRST holder keeps a key (record()'s rule)
    }
    const byConversation = {};
    for (const [key, v] of byKey) if (!byConversation[v.sid] || v.at < byConversation[v.sid].at) byConversation[v.sid] = { key, at: v.at };   // a conversation keeps its first key
    const doc = { v: 1, byConversation };
    followIn(doc, stepsIn(r.rows));   // row B-8656: a browser that went along is the last conversation's, whichever record is the older one
    pruneDoc(doc);   // bounded as record() bounds it
    // browser-stores: the rebuilt document is the store's from now on; ITS LANDING is waited for — a rebuild that did not land holds the
    // file again (never «rebuilt» over bytes still torn on disk)
    let landed = false; try { landed = await handWrite(file, doc, H.log); } catch (e) { landed = false; }
    if (!landed) {
      try { H.log.warn?.(`[browser] the rebuilt ${FILE_NAME} could not be written (not landed) — it stays HELD`); } catch { }
      DOCS.delete(file); H.rebuilding = null; H.hold.start({ state: 'unreadable', error: { code: 'rebuild-unwritten' } }); return false;
    }
    H.gen++;   // r3717: every instance's memory of «already recorded» is cleared (a binding the rebuild dropped is offered again)
    H.recovered = { n: Object.keys(doc.byConversation).length, copy: r0.copy ? path.basename(String(r0.copy)) : null, at };
    H.rebuilding = null;
    try { H.log.warn?.(`[browser] ${FILE_NAME} was rebuilt from the conversations' records: ${H.recovered.n} binding(s)${H.recovered.copy ? ` — the damaged copy is kept as ${H.recovered.copy}` : ''}`); } catch { }
    return true;
  })().finally(() => { r0.busy = null; });
  return r0.busy;
}

// B-574d «browser-stores» commit 2 (主开发 r5101): THE KEPT LAW AT A START — a row that had not LANDED at a kill (the hub killed between a
// record and its landing) is not in the file the next start reads, while the conversations' OWN records (their session metas: a key
// and the conversation it was decided for — the resume's rung 2) still name it. The refusals (a move, a share, a fork's record of
// another's name) judge those records too: read ONCE a start, off the loop (the rebuild's own child, bounded), at the first new
// binding of the start. A binding made while they are still read is judged when they answer — one that hands a conversation another
// conversation's browser (or moves one off its own) is taken out of the document and said, before any resume reads it. No holder is
// handed another holder's. file → { state: 'reading' | 'ok' | 'failed', byKey: key → sid, bySid: sid → key, early: Set(sid), at, done }
const JUDGES = new Map();
const JUDGE_RETRY_MS = 60 * 1000;
const EARLY_MAX = 4096;
function judgeOf(file, opts) {
  let J = JUDGES.get(file);
  if (J && (J.state !== 'failed' || Date.now() - J.at < JUDGE_RETRY_MS)) return J;
  J = { state: 'reading', byKey: new Map(), bySid: new Map(), early: J ? J.early : new Set(), at: Date.now(), done: null };
  JUDGES.set(file, J);
  const H = heldOf(file, opts), log = opts.log || console;
  J.done = listMetaFacts(H).then((r) => {
    if (!r || !r.ok) { J.state = 'failed'; J.at = Date.now(); retryJudge(file, opts); try { log.warn?.(`[browser] the conversations' records could not be read for this start's binding refusals (${(r && r.why) || 'failed'}) — the refusals judge ${FILE_NAME} alone meanwhile; read again within ${JUDGE_RETRY_MS / 1000} s`); } catch { } return false; }
    const firstAt = new Map();
    for (const row of r.rows) {
      if (!Array.isArray(row)) continue;
      const { key, sid } = rowBinds(row), t = Number(row[5]) || 0;
      if (!sid || !KEY_RE.test(key)) continue;
      if (!J.byKey.has(key) || t < firstAt.get(key)) { J.byKey.set(key, sid); firstAt.set(key, t); }   // the FIRST holder keeps a key (the rebuild's rule)
      if (!J.bySid.has(sid)) J.bySid.set(sid, key);
    }
    J.state = 'ok';
    followJudge(J, [...stepsIn(r.rows), ...stepsOf(file).gone]);   // row B-8656: by the records' own steps, and those of this run (this list may be of before them)
    judgeEarly(file, J, log);
    return true;
  }, () => { J.state = 'failed'; J.at = Date.now(); retryJudge(file, opts); return false; });
  return J;
}
/** its read (2/8): a listing that failed is read again by a timer (not only at the next new binding) — the bindings made meanwhile
 *  wait for it, off the disk */
function retryJudge(file, opts) { const t = setTimeout(() => { const J = JUDGES.get(file); if (J && J.state === 'failed') judgeOf(file, opts); }, JUDGE_RETRY_MS + 1000); if (t && t.unref) t.unref(); }
/** the records' verdict on (sid, key): '' (none against it) | the conversation whose key it is (a share) | 'move:<key>' (sid's own) */
function judgedAgainst(J, sid, key) {
  if (!J || J.state !== 'ok') return '';
  const holder = J.byKey.get(key); if (holder && holder !== sid) return holder;
  const own = J.bySid.get(sid); if (own && own !== key) return 'move:' + own;
  return '';
}
/** the bindings made while the records were read, judged now: one against them is taken out (said), its conversation offered again */
function judgeEarly(file, J, log) {
  const d = DOCS.get(file);
  if (!d || !J.early.size) { J.early.clear(); return; }
  const hadEarly = J.early.size;
  const out = [];
  for (const sid of J.early) { const v = d.doc.byConversation[sid]; if (!v) continue; const why = judgedAgainst(J, sid, String(v.key)); if (why) { delete d.doc.byConversation[sid]; out.push([sid, String(v.key), why]); } }
  J.early.clear();
  if (!out.length) { if (hadEarly) handWrite(file, d.doc, log).catch(() => { }); return; }   // judged and kept: now on disk
  const H = HELD.get(file); if (H) H.gen++;   // every instance's «already recorded» forgotten (r3717's road)
  for (const [sid, key, why] of out) { try { log.warn?.(`[browser] a binding made at this start before the conversations' records were read was taken back: conversation ${sid.slice(0, 8)} → ${key} — ${why.startsWith('move:') ? `its own record names ${why.slice(5)}` : `that key is conversation ${why.slice(0, 8)}'s by its record`} (a row that had not landed at the last stop); no holder is handed another holder's`); } catch { } }
  handWrite(file, d.doc, log).catch(() => { });
}

/** The one rule for "which id is this conversation filed under" — shared in
 *  spirit with `reading-repair._sessionKeyMap` (claude first, then the
 *  backend's own id), spelled here so a meta record can be asked directly. */
function conversationIdOf(meta) {
  if (!meta || typeof meta !== 'object') return '';
  const sid = meta.claudeSessionId || meta.backendSessionId;
  return typeof sid === 'string' && sid ? sid : '';
}

/** The id a meta record may BIND (r6): its conversation id, unless that id is
 *  the one the session was asked to fork FROM. A claude/codex fork carries the
 *  PARENT's id until the harness announces the fork's own, so the record names
 *  a conversation that is not this session's — and a binding written from it
 *  would move the parent onto the fork's browser. `forkSourceId` is the
 *  record's own statement; a record that makes none binds as before. */
function bindableIdOf(meta) {
  const sid = conversationIdOf(meta);
  if (!sid) return '';
  const src = meta.forkSourceId;
  if (typeof src === 'string' && src && src === sid) return '';
  // r7: the key was DECIDED for one conversation; a record that names another
  // (an implicit fork adopted by the consumer) may not bind it to that key.
  const decided = keyDecidedFor(meta);
  if (decided && decided !== sid) return '';
  return sid;
}

/** THE KEY A RECORD NAMES (row B-d63b): the one its session browses with, or the one its start owes the conversation (a live session's: src/server/browser-key.js `keyOf`; the child's script above has its
 *  own copy, for it loads nothing) */
const keyOfRecord = (meta) => (meta && (meta.browserKey || meta.browserKeyOwed)) || null;

/** The conversation a record's browser key was DECIDED for (r7): ws-create's
 *  origin write states it for a RESUME (`browserKeyFor` = resumeId) and every
 *  later write spreads it. '' when the record makes no statement — a new
 *  session (its first announced id is the one) or a fork (its key belongs to
 *  the id the harness will announce; `forkSourceId` guards the parent). */
function keyDecidedFor(meta) {
  const v = meta && typeof meta === 'object' ? meta.browserKeyFor : '';
  return typeof v === 'string' && v ? v : '';
}
/** A KEY DECIDED FOR NO CONVERSATION (主开发 r15104 (c)): a resume whose conversation's own key another live session still used got a new
 *  one for this run. Its record states this word as `browserKeyFor`, so no road binds the new key (the choke point, the start's records,
 *  the rebuild — all judge by bindableIdOf): the conversation keeps its own key, and its next resume after the other session has ended
 *  gets that one back. Never a conversation's id (a space stands in it). */
const KEY_FOR_NONE = 'no conversation';

function create({ dataDir, log = console, listMetas = null, execFileImpl = null } = {}) {
  if (!dataDir) throw new Error('browser-bindings: dataDir required');
  const dir = path.join(dataDir, DIR_REL);
  const file = path.join(dir, FILE_NAME);
  // Change-detection cache for the RECORDER: sid → key last known in the document (as
  // written by this process). A miss means "read the document and compare".
  const known = new Map();
  // Refusals already journalled, `sid\0key` — the fork session that would have
  // moved a binding writes its meta dozens of times per turn, and one line per
  // pair says everything the next one would.
  const refused = new Set();
  // Implicit forks already journalled, `tag\0sid` (r7) — the adopted record is
  // re-written dozens of times per turn and says the same thing each time.
  const announced = new Set();
  let knownGen = 0;   // r3717: the file's generation `known` was filled at
  const notKept = (key) => { try { return require('./browser-kept-note.js').isNotKept(key); } catch { return false; /* the module says its own */ } };
  const opts = { dataDir, log, listMetas, execFileImpl };   // r3585: the hold's and the rebuild's (shared per file)

  // r3054 (主开发 — the kept browsers' second door): UNKNOWN IS NOT EMPTY. The file's read in three states: 'ok' (its rows),
  // 'absent' (no file: a fresh instance — truly empty) and 'unknown' (a read that FAILED, or bytes that do not parse or are not the
  // store's shape). `readAll` keeps answering what a READER may show (unknown ⇒ no rows: a name, a resume's rung 1, the fresh-key
  // rule); every road that ENDS by «no binding names it» asks `boundKeys` (unknown ⇒ a throw), and nothing is WRITTEN over it.
  function readState() {
    // r3585: HELD — no read of a file that failed on the hub's loop (the helper reads it again off the loop); a rebuild in flight: unknown
    { const H = HELD.get(file); if (H && (H.hold.held() || H.rebuilding)) return { state: 'unknown', kind: H.hold.held() ? String(H.hold.held().code) : 'rebuilding' }; }
    { const d = DOCS.get(file); if (d) return { state: d.state, all: d.doc }; }   // browser-stores: the ONE document, read once
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
      if (e && e.code === 'ENOENT') { const d0 = { state: 'absent', doc: { v: 1, byConversation: {} } }; DOCS.set(file, d0); return { state: 'absent', all: d0.doc }; }
      heldOf(file, opts).hold.start(SR.storeAnswer({ error: e }, { valid: BINDINGS_SHAPE }));   // r3585: the hold engaged (read again off the loop)
      return { state: 'unknown', kind: String((e && e.code) || 'read-failed') };
    }
    try { const raw = JSON.parse(text); if (BINDINGS_SHAPE(raw)) { DOCS.set(file, { state: 'ok', doc: raw }); return { state: 'ok', all: raw }; } } catch { }
    heldOf(file, opts).hold.start(SR.storeAnswer({ text }, { valid: BINDINGS_SHAPE }));   // r3585: torn bytes — kept aside once off the loop, then rebuilt from the records
    return { state: 'unknown', kind: 'unparsable' };
  }
  function readAll() { const r = readState(); return r.all || { v: 1, byConversation: {} }; }
  // said ONCE per kind of failure (the error's code, or «unparsable»), the file's base name only
  const unknownSaid = new Set();
  function sayUnknown(kind) {
    if (unknownSaid.has(kind)) return;
    unknownSaid.add(kind);
    try { log.warn?.(`[browser] ${FILE_NAME} could not be read (${kind}) — no browser binding is written while it is unknown; each is offered again at its conversation's next record, and nothing ends by «no binding names it»`); } catch { }
  }
  function writeAll(obj) { handWrite(file, obj, log).catch(() => { }); }   // browser-stores: the document changed, its file handed to the writer
  function prune(byConversation, protect = null) {
    const entries = Object.entries(byConversation);
    if (entries.length <= MAX_BINDINGS) return byConversation;
    // r3961 (4): the keys a kept folder's note names (`protect`, the reconcile's) are kept first — the bound evicts the oldest OTHER bindings
    const kept = (e) => !!(protect && e[1] && protect.has(String(e[1].key)));
    entries.sort((a, b) => (Number(kept(b)) - Number(kept(a))) || ((b[1].at || 0) - (a[1].at || 0)));
    return Object.fromEntries(entries.slice(0, MAX_BINDINGS));
  }
  /** The belt (r6): a bound conversation keeps its key. Journalled once per
   *  (conversation, offered key), counted, never written. */
  function refuseMove(sid, cur, key) {
    const tag = sid + '\0' + key;
    if (!refused.has(tag)) {
      refused.add(tag);
      try { log.warn?.(`[browser] refused to move the browser binding of conversation ${sid.slice(0, 8)} from ${cur.key} to ${key} — a conversation's browser key is written once; the record that offered ${key} describes another conversation (a fork's, before its own id was announced) or a bug, and the parent keeps its browser`); } catch { }
      try { global.__vsMetric?.(REFUSAL_METRIC, 1); } catch { }
    }
    return false;
  }
  /** The belt's other half (r7): a key is bound to ONE conversation. A NEW
   *  conversation offered a key another one already holds is refused —
   *  journalled once per (conversation, key), counted, never written. */
  function refuseShare(sid, holder, key) {
    const tag = sid + '\0' + key;
    if (!refused.has(tag)) {
      refused.add(tag);
      try { log.warn?.(`[browser] refused to bind conversation ${sid.slice(0, 8)} to browser key ${key} — that key is already the browser of conversation ${holder.slice(0, 8)}; a key belongs to the conversation it was decided for (the record that offered it was adopted from an implicit fork or is a bug), and ${sid.slice(0, 8)} will mint its own key when it is next resumed`); } catch { }
      try { global.__vsMetric?.(SHARE_METRIC, 1); } catch { }
    }
    return false;
  }
  function holderOf(byConversation, key) {
    for (const [sid, v] of Object.entries(byConversation)) if (v && v.key === key) return sid;
    return '';
  }

  /**
   * SAY that a record named a conversation its key was not decided for (r7,
   * the implicit fork): once per (session tag, conversation), counted. Called
   * by the choke point when `bindableIdOf` answered '' — the fork-source case
   * is expected and transient (the harness announces the fork's id next), so
   * only the `browserKeyFor` mismatch is journalled. Returns true on the
   * first announcement.
   */
  function noteUnbound(meta, tag) {
    const sid = conversationIdOf(meta);
    const decided = keyDecidedFor(meta);
    if (!sid || !decided || decided === sid || decided === KEY_FOR_NONE || GO.openOf(meta && meta.browserWent)) return false;   // no conversation: said at the create (ws-create), never an implicit fork · nor is one that its window's browser waits to go along with (row B-8656)
    const k = String(tag || '') + '\0' + sid;
    if (announced.has(k)) return false;
    announced.add(k);
    try { log.warn?.(`[browser] ${tag || 'session'}: the harness announced conversation ${sid.slice(0, 8)} while its browser key ${String(keyOfRecord(meta) || '')} was decided for ${decided.slice(0, 8)} (an implicit fork — the resumed conversation was locked elsewhere, so the harness minted a new one). ${sid.slice(0, 8)} is NOT bound to that key: this process keeps the browser it spawned with, and the next resume of ${sid.slice(0, 8)} mints its own`); } catch { }
    try { global.__vsMetric?.(IMPLICIT_FORK_METRIC, 1); } catch { }
    return true;
  }

  /**
   * Bind `conversationId` → `key`. Returns true when the file was written,
   * false when nothing changed (or the inputs are not a conversation + key, or
   * the conversation is already bound to a DIFFERENT key — refused, r6 — or
   * the key is already another conversation's — refused, r7).
   * Never throws: a binding that cannot be written is journalled, and the
   * session it describes goes on — the meta write it rides is not held up.
   */
  function record(conversationId, key, { at = Date.now() } = {}) {
    const sid = typeof conversationId === 'string' ? conversationId : '';
    if (!sid || !KEY_RE.test(String(key || ''))) return false;
    // r4099: a key a door handed PAST the kept reconcile's bound is NOT KEPT — it takes no binding (the conversation's place stays empty for
    // its own folder's note); the note module holds the list (this process)
    if (notKept(key)) return false;
    { const H0 = HELD.get(file), g = H0 ? H0.gen : 0; if (g !== knownGen) { known.clear(); knownGen = g; } }   // r3717: a rebuild / a lift's write clears it
    if (known.get(sid) === key) return false;
    try {
      // r3054 (2): NOTHING IS WRITTEN OVER AN UNREAD FILE — the record (and the prune it carries) writes nothing when its own read
      // is unknown; `known` stays unset, so the conversation's next record offers the binding again
      const rs = readState();
      if (rs.state === 'unknown') {
        sayUnknown(rs.kind);
        // r3786 (LAW 5): nothing of the offer waits in memory — the conversation's next record offers it again, and a kept browser's
        // conversation is in its folder's NOTE (src/server/browser-kept-note.js join, at this same choke point), made again from it
        return false;
      }
      const all = rs.all;
      const cur = all.byConversation[sid];
      if (cur && cur.key === key) { known.set(sid, key); return false; }
      if (cur && KEY_RE.test(String(cur.key || '')) && cur.key !== key) return refuseMove(sid, cur, key);
      const holder = holderOf(all.byConversation, String(key));
      if (holder && holder !== sid) return refuseShare(sid, holder, String(key));
      // browser-stores commit 2: THE START'S RECORDS judge it too (a row not landed at the last stop); made while they are read: judged when they answer
      const J = judgeOf(file, opts), against = judgedAgainst(J, sid, String(key));
      if (against.startsWith('move:')) return refuseMove(sid, { key: against.slice(5) }, key);
      if (against) return refuseShare(sid, against, String(key));
      if (J.state !== 'ok' && J.early.size < EARLY_MAX) J.early.add(sid);
      all.byConversation[sid] = { key: String(key), at };
      all.byConversation = prune(all.byConversation);
      writeAll(all);
      known.set(sid, key);
      return true;
    } catch (e) {
      try { log.warn?.(`[browser] could not record the browser key for conversation ${sid.slice(0, 8)}: ${e && e.message} — a later resume of it will mint a new key`); } catch { }
      return false;
    }
  }

  /**
   * THE STEPS OF A WINDOW'S RECORD FOLLOWED (row B-8656): the browser goes along to the conversation begun in its window, and the one before keeps none. Asked once that record is on the disk,
   * and at a start of the hub for every record that names a step; asked again it changes nothing. `heard(row)`: told what became of a step that has to wait, for the file is unread.
   * → GO.follow's rows, one a key ({ key, is: 'moved' | 'stands' | 'anothers' | 'has-own' | 'new', to, holder }), or [{ …, is: 'unread' }]
   */
  function goesOn(steps, { heard = null } = {}) {
    const went = GO.stepsOf(steps).filter((w) => !notKept(w.key)); if (!went.length) return [];   // (of one window, or of all the windows of a start)
    const rs = readState(), S = stepsOf(file);
    if (rs.state === 'unknown') { sayUnknown(rs.kind); S.owed = [...S.owed, { went, heard }].slice(-STEPS_MAX); return GO.follow({}, went).keys.map((k) => ({ ...k, is: 'unread', holder: '' })); }
    const r = followIn(rs.all, went), done = stood(went, r);
    S.gone = [...S.gone, ...done].slice(-STEPS_MAX); const J = JUDGES.get(file); if (J && J.state === 'ok') followJudge(J, done);
    if (r.changed) { for (const w of went) { known.delete(w.from); known.delete(w.to); if (J) { J.early.delete(w.from); } } const H = HELD.get(file); if (H) H.gen++; rs.all.byConversation = prune(rs.all.byConversation); writeAll(rs.all); }
    for (const k of r.keys) if (k.is === 'moved') { try { log.log?.(`[browser] ${k.key} goes along with its window: it is the browser of conversation ${k.to.slice(0, 8)} now${k.holder ? `, no more of ${k.holder.slice(0, 8)}` : ''}`); } catch { } }
    return r.keys;
  }
  /** `key` goes along to this conversation by the steps `went` of the record that names both, and has not been moved yet: the choke point offers no binding for it and writes no note (`goesOn` moves it once that record is on the disk) */
  function onItsWay(conversationId, key, went) {
    const l = GO.wentOf(went).filter((w) => w.key === key), holder = l.length ? conversationOf(key) : '';
    return l.length > 0 && l[l.length - 1].to === conversationId && holder !== conversationId && (!holder || GO.onItsWay(went, key, holder, conversationId));
  }
  /** the parts of the browsers' records that are this conversation's (GO.spansOf): the browsers it has or had, each from when and until when */
  const spansOf = (conversationId) => GO.spansOf(readAll(), String(conversationId || ''));
  /** has this conversation given its browser to one begun in its window, and has none since? */
  const gaveAway = (conversationId) => { const l = spansOf(conversationId); return l.length > 0 && l.every((x) => x.until !== null); };
  /** …and what a person had picked for it, as that stood when it was left (GO.leftPick) → { key, pick?, cap? } | null */
  const leftPick = (conversationId) => GO.leftPick(readAll(), String(conversationId || ''));

  /** The bound key for a conversation, or '' — read off the ONE DOCUMENT every
   *  instance shares (browser-stores: memory-authoritative; the file is its copy on disk). */
  function lookup(conversationId) {
    const sid = typeof conversationId === 'string' ? conversationId : '';
    if (!sid) return '';
    const cur = readAll().byConversation[sid];
    return cur && KEY_RE.test(String(cur.key || '')) ? String(cur.key) : '';
  }

  /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED: none is bound to a browser any more → the keys of those that were theirs; null: the file is unread (its caller keeps the debt) */
  function dropConversation(ids) {
    const rs = readState(); if (rs.state === 'unknown') { sayUnknown(rs.kind); return null; }
    const keys = []; for (const id of ids) { const b = rs.all.byConversation[id]; if (b) { if (KEY_RE.test(String(b.key || ''))) keys.push(String(b.key)); delete rs.all.byConversation[id]; known.delete(id); } }
    if (keys.length) writeAll(rs.all);
    return keys;
  }
  /** THE REVERSE READ ("Who can use it", 2026-09-27): the conversation a key is bound to, or '' — a STOPPED
   *  conversation's chip in the Agent browser panel is named by the client from its own session rows through this
   *  id. One file read per call; `conversationsByKey()` = the whole map, read ONCE (a panel with many rows). */
  function conversationsByKey() {
    const out = new Map();
    for (const [sid, v] of Object.entries(readAll().byConversation)) if (v && KEY_RE.test(String(v.key || '')) && !out.has(String(v.key))) out.set(String(v.key), sid);
    return out;
  }
  function conversationOf(key) { const b = bindingOf(key); return b ? b.conversationId : ''; }
  /** …and when it was bound (row B-34bd: that tells the conversation that went on under another id from the old id opened again) → { conversationId, at } | null */
  function bindingOf(key) {
    const k = String(key || '');
    if (!KEY_RE.test(k)) return null;
    for (const [sid, v] of Object.entries(readAll().byConversation)) if (v && v.key === k) return { conversationId: sid, at: Number(v.at) || 0 };
    return null;
  }

  /** r3054 (1): every bound key for a road that ENDS by «no binding names it» (the kept store's sweep) — a THROW when the file is
   *  UNKNOWN (a failed read, torn bytes), so the caller's guard ends NOTHING that pass; an absent file is truly empty. */
  function boundKeys() {
    const rs = readState();
    if (rs.state === 'unknown') { sayUnknown(rs.kind); throw Object.assign(new Error(`${FILE_NAME} could not be read (${rs.kind})`), { code: 'bindings_unknown' }); }
    const out = new Set();
    for (const v of Object.values(rs.all.byConversation)) if (v && KEY_RE.test(String(v.key || ''))) out.add(String(v.key));
    return out;
  }
  /** 'ok' | 'absent' | 'unknown' — the file's read now (r3054: a one-shot step that would MOVE by «no binding names it» waits). */
  function state() { return readState().state; }
  /**
   * r3786 (hold 2): BINDINGS MADE AGAIN FROM THE KEPT FOLDERS' NOTES — `[[conversation, key, firstAt]]` in the caller's order (r3961: the
   * rebuild's own rule, the first key first), each stamped `at` (now), ONLY INTO AN EMPTY PLACE: no
   * binding names that conversation AND none names that key (record()'s own belts; never over a binding that stands). One read, one
   * write. → { made, movedOn (the conversation is bound to ANOTHER key: it moved on), taken (the key is another conversation's),
   * already } | { unknown: true } (the file unread: nothing is written over it)
   */
  function restoreFromNotes(pairs, { at = Date.now(), protect = null } = {}) {
    const rs = readState();
    if (rs.state === 'unknown') { sayUnknown(rs.kind); return { unknown: true }; }
    const all = rs.all, out = { made: 0, movedOn: 0, taken: 0, already: 0 };
    for (const p of Array.isArray(pairs) ? pairs : []) {
      const sid = Array.isArray(p) && typeof p[0] === 'string' ? p[0] : '', key = Array.isArray(p) ? String(p[1] || '') : '';
      if (!sid || !KEY_RE.test(key)) continue;
      const cur = all.byConversation[sid];
      if (cur && cur.key === key) { out.already++; continue; }
      if (cur && KEY_RE.test(String(cur.key || ''))) { out.movedOn++; continue; }
      if (holderOf(all.byConversation, key)) { out.taken++; continue; }
      { const J = judgeOf(file, opts), against = judgedAgainst(J, sid, key); if (against.startsWith('move:')) { out.movedOn++; continue; } if (against) { out.taken++; continue; } if (J.state !== 'ok' && J.early.size < EARLY_MAX) J.early.add(sid); }   // browser-stores commit 2
      all.byConversation[sid] = { key, at: Math.round(Number(at)) || Date.now() }; out.made++;   // r3961 (4): stamped NOW (the folder's first time is old: the bound would evict it at once)
    }
    if (!out.made) return out;
    try { all.byConversation = prune(all.byConversation, protect); writeAll(all); known.clear(); }
    catch (e) { try { log.warn?.(`[browser] the bindings made again from the kept folders' notes could not be written (${(e && e.code) || 'failed'}) — they are made again at the next reconcile`); } catch { } return { unknown: true }; }
    return out;
  }
  /** r3585: the file's hold facts ({ file, code, since } — null: it reads) and this run's rebuild ({ n, copy, at }: a count and the copy's base name) */
  function heldFacts() { const H = HELD.get(file); if (!H) return null; const h = H.hold.held(); return h ? { file: h.file, code: h.code, since: h.since } : H.rebuilding ? { file: FILE_NAME, code: 'rebuilding', since: H.rebuilding.since } : null; }
  function recoveredFacts() { const H = HELD.get(file); return H && H.recovered ? { ...H.recovered } : null; }

  /** Every bound key (for a sweeper that wants to know which keys a stopped
   *  conversation could still come back for). r3054: an UNKNOWN file names none here — kept for the fresh-key rule, whose other
   *  rungs (the env directory, the scratch profile, the meta, the kept store) name every key with a browser on disk; a road that
   *  ENDS asks `boundKeys`. */
  function keys() {
    const out = new Set();
    for (const v of Object.values(readAll().byConversation)) if (v && KEY_RE.test(String(v.key || ''))) out.add(String(v.key));
    return out;
  }

  /** How many distinct (conversation, key) offers this instance refused — moves
   *  (r6) and shares (r7) — the production census of the shapes the choke-point
   *  rule exists to stop. */
  function refusals() { return refused.size; }
  /** How many (session, conversation) implicit-fork announcements were journalled (r7). */
  function implicitForks() { return announced.size; }

  return { record, dropConversation, goesOn, onItsWay, spansOf, gaveAway, leftPick, lookup, conversationOf, bindingOf, conversationsByKey, keys, boundKeys, state, refusals, implicitForks, noteUnbound, conversationIdOf, bindableIdOf, keyDecidedFor, file, dir, MAX_BINDINGS,
    restoreFromNotes, heldFacts, recoveredFacts, landed: () => landedNow(file), judged: () => { const J = JUDGES.get(file); return J && J.done ? J.done : Promise.resolve(null); }, _hold: () => (HELD.get(file) || {}).hold || null, _rebuild: () => { const H = HELD.get(file); return H ? rebuildBindings(file, H, null) : Promise.resolve(false); } };   // r3585
}

/** the file's owed write ON DISK now (a named, bounded wait of the store writer — a suite's read of the file, a caller that must) →
 *  true: on disk (or nothing owed); false: not landed */
function landedNow(file) { try { const W = writerOf(); if (!W.pending(file)) return true; const r = W.flushSync([file]); return !r.deferred && !r.left.some((x) => x.file === file); } catch { return false; } }
/** a NEW PROCESS's view of `file` (suites: the next start after a kill) — the document forgotten, read again at its next call */
function _forgetDocument(file) { DOCS.delete(file); JUDGES.delete(file); STEPS.delete(file); }   // …and the start's records read again
module.exports = { create, onLift, landedNow, _forgetDocument, BINDINGS_SHAPE, conversationIdOf, bindableIdOf, keyOfRecord, keyDecidedFor, KEY_FOR_NONE, FILE_NAME, DIR_REL, MAX_BINDINGS, REFUSAL_METRIC, SHARE_METRIC, IMPLICIT_FORK_METRIC };
