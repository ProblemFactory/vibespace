'use strict';
// THE MOVE A PERSON PRESSES — ITS JUDGE (row B-4373 step two, slice 1a; 主开发 r10991 / r10992 / r10995 / r10996): ONE STOPPED conversation
// of an account-bound harness (Antigravity) moved from the account whose store holds it to another signed-in account of the same harness on
// this instance, by its two items (src/../data/bin/agy-handover.js renames, never copies). ONE press = ONE call of move():
//   1. the source is the account the hub names for it (routes/sessions heldAccountOfNow — the holder record first, r10995 (a)); the target
//      another named account of the same harness, signed in (its sign-in file STAT'ed, never read), carrying the product's mark;
//   2. the conversation STOPPED: no live session of it, no resume of it in flight (ws-create resumeInFlight), its last wrapper's side
//      file (data/session-buffers/<webui id>.json) names both identities (wrapper + CLI) — the child proves them gone, never a signal;
//   3. a usage read of the SOURCE running ⇒ the move WAITS for it inside the read door's own bound, then checks afresh; past it ⇒ refused
//      by name; a read only OWED yields (after-turn-read keeps it owed while a 'moving' row names the account — r10992 Q3);
//   4. the holder record's 'moving' row DURABLE (law 2) — then the live/in-flight check AGAIN (a resume that began meanwhile; one that
//      begins after reads 'moving' at the account seam and is refused by name) — then the child's MOVE;
//   5. landed ⇒ the row 'held' on the target (durable), the kept stopped record FOLLOWS through its own writer (boot-restore followHolder,
//      r10995 (b)); nothing under the target and a check failed ⇒ the row back on the source, said; anything under the target and the
//      move cut ⇒ the row stays 'moving', said (FINISH at the next start: recover()).
// Nothing spawns a conversation, nothing is sent to one. THE MACHINE's OWN LOGIN (r10992 Q1) is refused by name in 1a: its not-running
// proof (every process of the user, a CLI started by hand) costs more than a small part — it is slice 1b's.
const fs = require('fs');
const path = require('path');

const CHILD = path.join(__dirname, '..', '..', 'data', 'bin', 'agy-handover.js');
const CHILD_MS = 30000;             // the child's bound (its gate waits ≤ 8 s; a large rename is one call)
const GATE_WAIT_MS = 8000;          // the child's wait for the last wrapper and CLI to be gone (r10991)
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MACHINE_LOGIN = 'subscription';

/** THE WORDS (the page says them in the reader's language: en / zh / ja carry the same keys). `{from}` / `{to}` = the accounts' names. */
const WORDS = Object.freeze({
  moved: 'Now on {to}.',
  stays: 'It stays on {from}.',
  'not-movable': 'Only an Antigravity conversation can be moved between accounts.',
  'not-an-id': 'That is not a conversation id.',
  'source-unknown': 'Which account holds this conversation cannot be told, so it was not moved.',
  'same-account': 'It is already on {to}.',
  'target-unknown': 'That account is not one of this instance\'s Antigravity accounts.',
  'target-signed-out': '{to} is not signed in.',
  'machine-login': 'Moving to or from this machine\'s own Antigravity login comes in a later version.',
  running: 'It is running — stop it, then move it.',
  'side-file-unproven': 'Its last start left no record of its program, so it cannot be proven stopped.',
  'usage-read-running': 'A usage reading of {from} is running and did not end in time — try again in a minute.',
  'move-in-progress': 'A move of it is already in progress.',
  'side-file': 'A file beside its database is left from its last run. Resume it on {from} and end it without sending anything, then move it.',
  'index-not-read': 'Its folder\'s index cannot be read, so its sub-agents cannot be told.',
  'sub-agent-not-indexed': 'A sub-agent its history names is not in its folder\'s index, so it cannot be moved whole.',
  'too-many-children': 'It has more sub-agents than one move carries.',
  'children-too-deep': 'Its sub-agents nest deeper than one move carries.',
  'different-storage': 'The two accounts keep their files on different storage, so nothing was moved.',
  'target-holds': '{to} already holds files of this conversation.',
  'no-database': '{from} holds no database of this conversation.',
  'not-durable': 'The record of the move could not be written, so nothing was moved.',
  unfinished: 'The move was cut partway. Press Switch billing again to finish it; until then it cannot be resumed.',
  'settled-back': 'The move that was cut is undone.',
  'finished-first': 'An unfinished move to {to} was settled first — press again to move it to {named}.',
  failed: 'The move did not happen.',
});
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? String(p[k]) : m));

function create({ dataDir, accounts, activeSessions, harnessOf = (id) => require('../harnesses').get(id),
  holders = () => require('./conversation-holders.js').shared(),
  heldNow = (backend, id) => require('../routes/sessions').heldAccountOfNow(backend, id),
  inFlight = (backend, id) => require('../ws-create.js').resumeInFlight(backend, id),
  keptOf = (key) => require('./boot-restore.js').keptRecordOf(key),
  follow = (key, to) => require('./boot-restore.js').followHolder(key, to),
  usageDoor = null, usageBoundMs = null,   // the wait for a running read: the read door's own bound (TIMEOUT_MS) unless a suite names a shorter one
  run = (bin, args, opts) => require('./child-starter').childStarter().run(bin, args, opts),
  readJson = async (f) => { try { return JSON.parse(await fs.promises.readFile(f, 'utf8')); } catch (e) { return e && e.code === 'ENOENT' ? undefined : null; } },
  stat = (f) => fs.promises.stat(f),
  log = console } = {}) {
  if (!dataDir) throw new Error('conversation-move: dataDir is required');
  const nameOf = (id) => { if (id === MACHINE_LOGIN) return 'this machine\'s login'; let a = null; try { a = accounts && accounts.get(id); } catch { a = null; } return (a && a.name) || id; };
  /** a refusal: its English sentence (`said`, the journal's) and its PARTS (`{key, params}` — the page says each in the reader's language) */
  const running = new Set();   // r11084: '<backend>:<id>' while a move of it RUNS in this hub — «already in progress» is said only then (cleared in a finally)
  const refuse = (code, p = {}, extra = {}) => {
    const parts = [{ key: WORDS[code] || WORDS.failed, params: p }, ...(p.from && code !== 'same-account' && code !== 'unfinished' ? [{ key: WORDS.stays, params: p }] : [])];
    return { ok: false, code, said: parts.map((x) => fill(x.key, x.params)).join(' '), parts, ...extra };
  };
  const liveOf = (backend, id) => { for (const [, s] of activeSessions || []) if (s && (s.backend || 'claude') === backend && !s.host && s.backendSessionId === id) return true; return false; };
  /** a named account's root under this hub (the harness's own folder of account homes) + its mark → { root, mark } | null */
  function rootOf(backend, accountId) {
    const h = harnessOf(backend);
    const sub = h && h.creds && h.creds.subsDirName;
    if (!sub || !/^[a-z]+-[0-9a-f]{6,32}$/.test(String(accountId || ''))) return null;
    return { root: path.join(dataDir, sub, accountId), mark: require('../harnesses/antigravity.js').ACCOUNT_MARK };
  }
  /** the identities of the conversation's last wrapper (its side file) → { wrapper, cli } | { unproven } | { none } */
  async function idsOf(backend, id) {
    let rec = null; try { rec = await keptOf(`${backend}:${id}`); } catch { rec = null; }
    const m = rec && (rec.meta || rec);
    const wid = m && typeof m.webuiSessionId === 'string' && /^[A-Za-z0-9._-]+$/.test(m.webuiSessionId) && !m.webuiSessionId.includes('..') ? m.webuiSessionId : null;
    if (!wid) return { none: true };
    const side = await readJson(path.join(dataDir, 'session-buffers', wid + '.json'));
    if (side === undefined) return { none: true };   // no side file: no wrapper of it is known to this hub
    if (!side || !Number.isInteger(side.pid) || (side.childPid != null && !Number.isInteger(side.childPid))) return { unproven: true };
    const wrapper = { pid: side.pid, start: String(side.pidStart || ''), boot: String(side.pidBoot || '') };
    const cli = Number.isInteger(side.childPid) ? { pid: side.childPid, start: String(side.childStart || ''), boot: String(side.childBoot || '') } : null;
    if (!wrapper.start || (cli && !cli.start)) return { unproven: true };
    return { wrapper, cli };
  }
  async function child(mode, a) {
    let r = null;
    try { r = await run(process.execPath, [CHILD, mode, JSON.stringify(a)], { timeoutMs: CHILD_MS, capture: true, maxBuffer: 64 * 1024, wholeEnv: true, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8' } }); } catch { r = null; }
    const line = r && typeof r.stdout === 'string' ? r.stdout.trim().split('\n').pop() : '';
    let o = null; try { o = line ? JSON.parse(line) : null; } catch { o = null; }
    return o && typeof o === 'object' ? o : null;   // null = no answer (not started, past its bound, killed): what happened is NOT known
  }

  /** ONE PRESS. → { ok: true, from, to, said } | { ok: false, code, said }. One move of a conversation at a time in this hub (r11084). */
  async function move({ backend, id, to } = {}) {
    const k = `${String(backend || '')}:${String(id || '').toLowerCase()}`;
    if (running.has(k)) return refuse('move-in-progress');
    running.add(k);
    try { return await press({ backend, id, to }); } finally { running.delete(k); }
  }
  async function press({ backend, id, to } = {}) {
    const h = harnessOf(backend);
    // movable: an account-bound harness whose accounts are HOME roots under the hub (its creds name their folder and sign-in file)
    if (!h || !h.store || h.store.accountBound !== true || !(h.creds && h.creds.subsDirName && h.creds.authFile)) return refuse('not-movable');
    const conv = String(id || '').toLowerCase();
    if (!ID_RE.test(conv)) return refuse('not-an-id');
    const CH = holders();
    if (!CH) return refuse('failed');
    // r10992 Q4: a RUNNING conversation is refused by name FIRST — before the seam is asked (a live conversation has no stopped row there)
    if (liveOf(backend, conv) || inFlight(backend, conv)) return refuse('running');
    // r11084: a 'moving' row NO running move holds (a cut move) is SETTLED by this press, by the row's OWN direction, in this life
    let cut = null; try { cut = CH.rowOf(backend, conv); } catch { cut = null; }
    if (cut && cut.state === 'moving') return settle(backend, conv, cut, String(to || ''));
    let held = null; try { held = await heldNow(backend, conv); } catch { held = null; }
    if (held && held.code === 'conversation-moving') return refuse('move-in-progress');   // the seam names a move of it in flight: a second press
    if (held && held.refuse) return { ok: false, code: held.code || 'source-unknown', said: held.refuse, parts: [{ key: held.refuse, params: held.params || {} }] };
    const from = held && held.accountId ? String(held.accountId) : null;
    if (!from) return refuse('source-unknown');
    const target = String(to || '');
    const P = { from: nameOf(from), to: nameOf(target) };
    if (target === from) return refuse('same-account', P);
    if (from === MACHINE_LOGIN || target === MACHINE_LOGIN) return refuse('machine-login', P);
    let ta = null; try { ta = accounts && accounts.get(target); } catch { ta = null; }
    if (!ta || (ta.backend || 'claude') !== backend) return refuse('target-unknown', P);
    const src = rootOf(backend, from), dst = rootOf(backend, target);
    if (!src || !dst) return refuse('target-unknown', P);
    try { await stat(path.join(dst.root, h.creds.authFile)); } catch { return refuse('target-signed-out', P); }   // STAT'ed, never read
    const ids = await idsOf(backend, conv);
    if (ids.unproven) return refuse('side-file-unproven', P);
    // r10992 Q3: a usage read of the SOURCE running — wait for it inside the read door's own bound, then look afresh
    const reading = usageDoor && typeof usageDoor.readingNow === 'function' ? usageDoor.readingNow(from) : null;
    if (reading) {
      const bound = Number.isFinite(usageBoundMs) ? usageBoundMs : (require('./cli-usage-door.js').TIMEOUT_MS || 30000);
      let t = null;
      await Promise.race([Promise.resolve(reading).catch(() => null), new Promise((r) => { t = setTimeout(r, bound); })]);
      clearTimeout(t);
      if (usageDoor.readingNow(from)) return refuse('usage-read-running', P);
    }
    // law 2: the 'moving' row on disk BEFORE anything moves
    const begun = await CH.beginMove(backend, conv, { from, to: target, wrapper: ids.wrapper || null, cli: ids.cli || null });
    if (!begun.ok) return refuse(begun.code === 'move_in_progress' ? 'move-in-progress' : begun.code === 'not_durable' ? 'not-durable' : 'failed', P);
    // a resume that began between the first look and the row: refused here (one after the row reads 'moving' and is refused by name)
    if (liveOf(backend, conv) || inFlight(backend, conv)) { await CH.back(backend, conv, { said: 'it was resumed before the move began' }); return refuse('running', P); }
    const a = { id: conv, from: { account: from, root: src.root, own: false }, to: { account: target, root: dst.root, own: false }, mark: src.mark, ids: { wrapper: ids.wrapper || null, cli: ids.cli || null }, waitMs: GATE_WAIT_MS };
    const r = await child('MOVE', a);
    if (r && r.ok && r.moved) {
      const landed = await CH.land(backend, conv);
      if (!landed) { log.warn(`[conversation-move] ${backend}:${conv}: its files are under ${target}, but the record of the landing is not on disk — it stays «moving», finished at the next start`); return refuse('unfinished', P); }
      let followed = false; try { followed = await follow(`${backend}:${conv}`, target); } catch { followed = false; }
      if (!followed) log.warn(`[conversation-move] ${backend}:${conv}: its kept record still names ${from} (the holder record names ${target}, and it outranks the kept record)`);
      log.log(`[conversation-move] ${backend}:${conv}: moved ${from} → ${target}`);
      return { ok: true, from, to: target, said: fill(WORDS.moved, P), parts: [{ key: WORDS.moved, params: P }] };
    }
    if (!r || r.step === 'move' || r.step === 'verify' || r.under === 'some') {   // cut partway, or not known: forward only, at the next start
      const why = r ? `${r.code}: ${r.said}` : 'the hand-over gave no answer';
      await CH.sayMoving(backend, conv, why);
      log.warn(`[conversation-move] ${backend}:${conv}: the move ${from} → ${target} is not finished (${why}) — it stays «moving»`);
      return refuse('unfinished', P);
    }
    await CH.back(backend, conv, { said: `${r.code}: ${r.said}` });   // nothing under the target: it stays where it was
    return refuse(WORDS[r.code] ? r.code : 'failed', P, r.code ? { cause: r.code } : {});
  }

  /** r11084 — A CUT MOVE SETTLED BY THE PERSON's NEXT PRESS: the same child FINISH with the same checks and gate, by the row's OWN direction
   *  (whatever target the press names: that one is said, and pressed again); forward ⇒ landed «Now on {to}.»; nothing under the target ⇒
   *  back on the source «It stays on {from}.»; still cut (the gate holds, no answer) ⇒ it stays moving, said with the way out. */
  async function settle(backend, conv, row, named) {
    const CH = holders();   // the record (press() asked it already: a settle is reached only with one)
    const P = { from: nameOf(row.from), to: nameOf(row.to), named: nameOf(named) };
    const first = named && named !== row.to ? [{ key: WORDS['finished-first'], params: P }] : [];
    const answer = (ok, code, parts, extra = {}) => ({ ok, code, said: parts.map((x) => fill(x.key, x.params)).join(' '), parts, settled: true, ...extra });
    const src = rootOf(backend, row.from), dst = rootOf(backend, row.to);
    if (!src || !dst) { await CH.sayMoving(backend, conv, 'an account of the move is gone'); return answer(false, 'unfinished', [...first, { key: WORDS.unfinished, params: P }]); }
    const r = await child('FINISH', { id: conv, from: { account: row.from, root: src.root, own: false }, to: { account: row.to, root: dst.root, own: false }, mark: src.mark, ids: { wrapper: row.wrapper, cli: row.cli }, waitMs: GATE_WAIT_MS });
    if (r && r.ok && r.moved) {
      if (!(await CH.land(backend, conv))) return answer(false, 'unfinished', [...first, { key: WORDS.unfinished, params: P }]);
      try { await follow(`${backend}:${conv}`, row.to); } catch { }
      log.log(`[conversation-move] ${backend}:${conv}: the cut move ${row.from} → ${row.to} finished by a press`);
      return answer(true, 'moved', [...first, { key: WORDS.moved, params: P }], { from: row.from, to: row.to });
    }
    if (r && !r.ok && r.under === 'none' && r.step == null) {
      await CH.back(backend, conv, { said: `${r.code}: ${r.said}` });
      log.log(`[conversation-move] ${backend}:${conv}: the cut move ${row.from} → ${row.to} went back by a press (${r.code})`);
      return answer(false, 'settled-back', [...first, { key: WORDS['settled-back'], params: P }, { key: WORDS.stays, params: P }]);
    }
    await CH.sayMoving(backend, conv, r ? `${r.code}: ${r.said}` : 'the hand-over gave no answer');
    return answer(false, 'unfinished', [...first, { key: WORDS.unfinished, params: P }]);
  }

  /** THE BOOT's RECOVERY (memo unit 7 (7)): every 'moving' row — FINISH (forward only once anything stands under the target); a first-run
   *  check that fails with nothing under the target ⇒ back on the source, said; a gate that holds ⇒ it stays 'moving', said */
  async function recover() {
    const CH = holders();
    if (!CH) return [];
    let rows = []; try { rows = CH.moving(); } catch { return []; }
    const out = [];
    for (const row of rows) {
      const [backend, conv] = [row.key.slice(0, row.key.indexOf(':')), row.key.slice(row.key.indexOf(':') + 1)];
      const src = rootOf(backend, row.from), dst = rootOf(backend, row.to);
      if (!src || !dst) { await CH.sayMoving(backend, conv, 'an account of the move is gone'); out.push({ key: row.key, state: 'moving' }); continue; }
      const r = await child('FINISH', { id: conv, from: { account: row.from, root: src.root, own: false }, to: { account: row.to, root: dst.root, own: false }, mark: src.mark, ids: { wrapper: row.wrapper, cli: row.cli }, waitMs: GATE_WAIT_MS });
      if (r && r.ok && r.moved) { if (await CH.land(backend, conv)) { try { await follow(row.key, row.to); } catch { } } out.push({ key: row.key, state: 'held', on: row.to }); continue; }
      if (r && !r.ok && r.under === 'none' && r.step == null) { await CH.back(backend, conv, { said: `${r.code}: ${r.said}` }); out.push({ key: row.key, state: 'held', on: row.from }); continue; }
      await CH.sayMoving(backend, conv, r ? `${r.code}: ${r.said}` : 'the hand-over gave no answer');
      out.push({ key: row.key, state: 'moving' });
    }
    if (out.length) log.log(`[conversation-move] the boot's recovery: ${out.map((x) => `${x.key} ${x.state}${x.on ? ' on ' + x.on : ''}`).join('; ')}`);
    return out;
  }

  return { move, recover, WORDS };
}

let _shared = null;
function configure(opts) { _shared = create(opts); return _shared; }
function shared() { return _shared; }
module.exports = { create, configure, shared, WORDS, CHILD };
