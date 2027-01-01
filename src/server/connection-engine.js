'use strict';
// THE CONNECTION ENGINE (row B-2565 «Connections», unit U2 — lane bl-tests-chrome, 主开发 r6815 / r6825). The hub runs the person's
// DECLARED tool for three things only, each on an EVENT, never on a timer:
//   · A STATUS READ — the card's «Check now», the end of a sign-in, and (the agent unit's) an agent-reported failure, at most one a
//     minute a connection: a captured run through the hub's starter (src/server/child-starter.js), read by the declared rule
//     (src/connection-model.js readStatus); the reading is kept through the store's own runtime door, never a request's.
//   · THE SIGN-IN CHILD, on the person's press: ONE direct start from the hub (a press, never a timer — scripts/start-triggers.mjs
//     'press', as the release's own sign-in), stdin closed, its two pipes read line by line while it waits. The FIRST line the
//     declared approval form reads (connection-model approvalOf) and whose address passes linkVerdict gives the link and the code.
//     HELD BY ITS HANDLE: one child a connection; the person's «Stop» and VibeSpace's own one-hour bound end it by that handle only
//     (SIGTERM, then SIGKILL after a grace) — never a pid, never a pattern. A hub restart leaves its child an orphan that is NEVER
//     signalled: the card says its end was not seen.
//   · THE AFTER-SIGN-IN COMMANDS, in their declared order, once a sign-in is APPROVED — the child's OWN exit 0 AND THEN one reading
//     that says signed in (主开发 r6825 (c): a status read alone never says approved).
// THE LAWS (r6825): the link, the code and the tool's lines live IN MEMORY ONLY — the store's runtime part of its mirror (pages with
// the owner's cookie only; no file) — never the data folder, a journal line or the For-you store (its item holds hub words and the
// connection's id). A press of «Open the approval page» is the person's own navigation: the hub fetches nothing from that address.
// THE COMMAND is found by the person's login shell (src/server/cli-cmd.js askShell, through the starter): nothing found is
// `tool_not_found` with the card, before any start. THE ENV: serviceEnv with the egress names, HOME and the XDG config / data / state /
// cache names kept by name, the declared plain names BY VALUE through THE ONE RULE for a declared name (CM.declaredValues, 主开发
// r10800 R2 — what the write accepts every run carries); PATH from the login shell's answer.
const CM = require('../connection-model.js');
const { serviceEnv } = require('../agent-env.js');
const { isPress } = require('../write-origin.js');   // U5: the attended wake is selected on the person's press, never on a flag

const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the page words the card through t()
const SIGN_IN_BOUND_MS = 60 * 60e3;   // VibeSpace's OWN bound on a sign-in child it started (r6825 (a)): one hour — never the tool's period
const RUN_BOUND_MS = 60e3;            // one captured run (a status read, an after-sign-in command): the hub's bound
const STOP_GRACE_MS = 5000;           // a stop: SIGTERM, then SIGKILL after this grace — by the held handle only
const AGENT_READ_MS = 60e3;           // an agent-reported failure (the agent unit's): one reading a minute a connection at most
const KEEP_LINES = 8;                 // the tool's last lines, kept IN MEMORY for the card
const LINE_MAX = CM.LIMITS.word * 4;  // one line of the tool, cut to this
const XDG_KEEP = Object.freeze(['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME']);
const CARD_TYPE = 'connection-sign-in';   // the For-you row (src/foryou-actions.js): ONE item a connection
const INBOX_KEY = 'connections';
const RESOLVED_SIGNED_IN = 'signed-in';
const RESOLVED_GONE = 'gone';   // r7006: the connection was removed — its card closed by the tray's own road, never left open and false
/** the phases a sign-in passes; those a child was alive in are «not seen» after a restart */
const ALIVE = Object.freeze(['waiting', 'reading', 'after']);
const WORDS = Object.freeze({
  needed: { text: i18nKey('{label}: signed out — sign in'), detail: i18nKey('Its last reading says it is signed out. Open it to sign in.') },
  missing: { text: i18nKey('{label}: «{command}» was not found by your login shell'), detail: i18nKey('Nothing was started. Install the tool, or correct the command in the connection.') },
  shell: { text: i18nKey('{label}: your login shell did not answer'), detail: i18nKey('Nothing was started. Open it to try again.') },
  waiting: { text: i18nKey('{label}: waiting for your approval'), detail: i18nKey('Open it for the approval page and the code. What the page asks is the vendor’s, not VibeSpace’s.') },
  ended: { text: i18nKey('{label}: the sign-in ended — renew again'), detail: i18nKey('Open it for what the tool said.') },
  notSeen: { text: i18nKey('{label}: VibeSpace restarted during this sign-in — its end was not seen'), detail: i18nKey('Open it to check the connection or to sign in again.') },
  // U3 (主开发 r10733): an agent's report through the connection door — the hub's words, never the command's
  asked: { text: i18nKey('{label}: «{conversation}» asks you to renew the sign-in'), detail: i18nKey('It asked through VibeSpace’s command. Open it to check the connection or to renew.') },
  askedOut: { text: i18nKey('{label}: signed out — «{conversation}» asks you to sign in'), detail: i18nKey('Its last reading says it is signed out. Open it to sign in.') },
  // U5 (主开发 r11263 / r11266): the wake after an approval — the hub's words, never the tool's
  woken: { text: i18nKey('{label}: signed in — not every waiting conversation was woken'), detail: i18nKey('Woken: {woken}. At their next turn: {next}. Still waiting: {stays}. Not counted by your press: {later}.') },
  endedWaiting: { text: i18nKey('{label}: the sign-in ended — renew again'), detail: i18nKey('Open it for what the tool said. The waiting conversations were not woken: they wait for the next sign-in.') },
  joined: { text: i18nKey('{label}: waiting for your approval'), detail: i18nKey('Your second press joined the sign-in already running: it wakes the conversations the first press counted. Open it for the approval page and the code.') },
});
// r11381 (2): the card's detail accounts for its headline where a waiter's leaving or put-back could not be written (the row's own words)
const UNWRITTEN_WORDS = i18nKey('Not woken because VibeSpace could not write the waiting list: {n}.');

function create({ store, userTodos = null, serverSetting = () => undefined, starter = () => require('./child-starter.js').childStarter(),
  ask = null, childProcess = require('child_process'), env = process.env, now = Date.now, log = console, boundMs = SIGN_IN_BOUND_MS, graceMs = STOP_GRACE_MS,
  getDeliver = () => null, getAdmits = () => null, heldNow = (c) => require('./member-holds.js').heldNow(null, c),   // U5: the delivery ladder and the door's grant verdict, both built after the engine (lazy)
  timers = { set: (f, ms) => setTimeout(f, ms), clear: (t) => clearTimeout(t) } } = {}) {
  if (!store) throw new Error('connection-engine: store is required');
  const on = () => { try { return serverSetting('connections.cliLogins') === true; } catch { return false; } };
  const askOf = ask || (async (name) => { const C = require('./cli-cmd.js'); const { shell } = await C.loginShellOf(); return C.askShell(name, { shell }); });
  const live = new Map();       // id → the sign-in's live part: { child, phase, verb, startedAt, lines, link, code, refusal, exit, signal, why }
  const reads = new Map();      // id → the one status read in flight (a second asker joins it)
  const agentAt = new Map();    // id → when an agent's report last asked a reading
  const locating = new Map();   // id → the one login-shell ask in flight

  /** A PRESS FOR ALL THAT WAIT DOES NOT END THE HOLD of one of them (src/server/member-holds.js: only a word to it alone does): it is none of the set the press counts, and the gated twin finds it on hold and leaves its words to the end of that */
  const held = (c) => { try { return !!heldNow(c); } catch { return false; } };
  const publicLive = (l) => (l ? { phase: l.phase, verb: l.verb, startedAt: l.startedAt, link: l.link, code: l.code, lines: [...l.lines], refusal: l.refusal, exitCode: l.exitCode, signal: l.signal, why: l.why, whyCode: l.whyCode, whyParams: l.whyParams, after: l.after || null } : null);
  const show = (id) => { try { store.showLive(id, publicLive(live.get(id))); } catch (e) { log.warn(`[connections] the live sign-in could not be shown: ${e && e.message}`); } };

  // ── THE CARD: one For-you item a connection; its words the hub's (the label is the person's), never the tool's ──
  const openItemOf = (id) => { try { return (userTodos && userTodos.idsWhere ? userTodos.idsWhere((i) => i.status === 'open' && i.action && i.action.type === CARD_TYPE && i.action.connection === id) : [])[0] || null; } catch { return null; } };
  /** r10800 R5 — a card the PERSON closed is not filed again by an agent's ask inside this bound; another phase (a changed reading)
   *  ends it. The newest closed card of the connection decides; the engine's and the tray's own closings are never the person's. */
  const QUIET_MS = 10 * 60 * 1000;
  const ENGINE_CLOSE = new Set([RESOLVED_SIGNED_IN, RESOLVED_GONE, 'expired']);
  function closedLately(id, phase) {
    try {
      let last = null;
      for (const iid of userTodos.idsWhere((i) => i.status !== 'open' && i.action && i.action.type === CARD_TYPE && i.action.connection === id)) {
        const it = userTodos.get(iid);
        if (it && (!last || (it.resolvedAt || 0) > (last.resolvedAt || 0))) last = it;
      }
      return !!last && !ENGINE_CLOSE.has(last.resolvedBy) && last.action.phase === phase && now() - (last.resolvedAt || 0) < QUIET_MS;
    } catch { return false; }
  }
  /** → true when a card of this connection STANDS after the act (r10800 R6: what the command tells the agent is true). R5: no redraw,
   *  save or broadcast where the open card already says the same; `agent` — an agent's ask never brings back what the person closed. */
  function card(row, phase, params = {}, { agent = false } = {}) {
    if (!userTodos || typeof userTodos.add !== 'function' || !row) return false;
    const w = WORDS[phase], p = { label: row.label, command: row.command, ...params };
    const fill = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m));
    const filing = { action: { type: CARD_TYPE, connection: row.id, phase }, text: fill(w.text), detail: fill(w.detail), i18n: { text: { key: w.text, params: p }, detail: [{ key: w.detail, params: /\{\w+\}/.test(w.detail) ? p : {} }] } };   // U5: params only for a detail that has its own (the wake's counts)
    if (phase === 'woken' && params.unwritten > 0) { filing.detail = `${filing.detail} ${UNWRITTEN_WORDS.replace('{n}', String(params.unwritten))}`; filing.i18n.detail.push({ key: UNWRITTEN_WORDS, params: { n: params.unwritten } }); }   // r11381 (2)
    try {
      const open = openItemOf(row.id);
      if (open) {
        const it = typeof userTodos.get === 'function' ? userTodos.get(open) : null;
        if (it && it.action && ((it.action.phase === phase && it.text === filing.text && it.detail === filing.detail) || (phase === 'needed' && it.action.phase === 'askedOut'))) return true;   // R5: it says the same (a request's «signed out» card already says what «needed» says)
        userTodos.redrawItem((i) => i.id === open, filing);
        return true;
      }
      if (agent && closedLately(row.id, phase)) return false;   // R5: the person closed it a moment ago
      userTodos.add(INBOX_KEY, { origin: 'login', kind: 'action', urgency: 'normal', by: 'agent', sessionName: 'Connections', itemKey: row.id, ...filing });
      return !!openItemOf(row.id);
    } catch (e) { log.warn(`[connections] the card could not be filed: ${e && e.message}`); return false; }
  }
  /** r7006: EVERY open card of a connection (whatever its phase) — closed through the tray's own road */
  function cardsClosed(id, by) {
    let ids = [];
    try { ids = userTodos && typeof userTodos.idsWhere === 'function' ? userTodos.idsWhere((i) => i.status === 'open' && i.action && i.action.type === CARD_TYPE && i.action.connection === id) : []; } catch { ids = []; }
    for (const iid of ids) { try { userTodos.setStatus(iid, 'done', by); } catch (e) { log.warn(`[connections] a card could not be closed: ${e && e.message}`); } }
    return ids.length;
  }
  function cardDone(id) {
    const open = openItemOf(id);
    if (open) { try { userTodos.setStatus(open, 'done', RESOLVED_SIGNED_IN); } catch (e) { log.warn(`[connections] the card could not be closed: ${e && e.message}`); } }
  }

  // ── WHERE THE COMMAND IS: the person's login shell (one ask a connection in flight) ──
  function locate(row) {
    if (locating.has(row.id)) return locating.get(row.id);
    const p = Promise.resolve().then(() => askOf(row.command)).then((a) => {
      if (a && a.kind === 'path' && a.path) return { path: a.path, shellPath: a.shellPath || null };
      if (a && a.kind === 'none') return { refusal: 'tool_not_found', why: `«${row.command}» was not found by your login shell` };
      return { refusal: 'shell_unanswered', why: `your login shell did not answer (${(a && a.why) || 'no answer'})` };
    }, (e) => ({ refusal: 'shell_unanswered', why: `your login shell did not answer (${(e && e.message) || 'error'})` })).finally(() => locating.delete(row.id));
    locating.set(row.id, p);
    return p;
  }
  /** the run's env: the service list + the egress names and the XDG names BY NAME; the DECLARED plain names BY VALUE, each through THE
   *  ONE RULE for a declared name (CM.declaredValues — 主开发 r10800 R2: what the write accepts every run carries; serviceEnv's keep
   *  shape guards the hub's own list, never the person's declaration); PATH from the shell */
  const keepOf = () => XDG_KEEP.filter((n) => Object.prototype.hasOwnProperty.call(env, n));
  const addOf = (row, shellPath) => ({ ...CM.declaredValues(row, env).values, ...(shellPath ? { PATH: shellPath } : {}) });
  /** ONE captured run through the hub's starter — its whole env BUILT HERE by the lawful builder (spawn-env-census WHOLE_ROWS names
   *  this function): the service list + the egress names, the XDG names and the declared plain names BY NAME, PATH from the shell */
  function capturedRun(file, argv, row, shellPath) {
    const opts = { wholeEnv: true, env: serviceEnv(env, { egress: true, keep: keepOf(row), add: addOf(row, shellPath) }), timeoutMs: RUN_BOUND_MS, capture: true, maxBuffer: CM.LIMITS.answer };
    return Promise.resolve().then(() => starter().run(file, argv, opts));
  }
  const refused = (code, why) => ({ ok: false, code, error: why });
  // row B-f271: A NAME HELD OVER A WAIT IS ASKED ANEW BEFORE IT IS USED — a resume may give a waiting conversation another id meanwhile, and the store's row has that one from then on. `markNow()` goes
  // with the name, `isNow(name, mark)` is what that one is called by the changes since (connections-store mark / calledNow)
  const markNow = () => (typeof store.mark === 'function' ? store.mark() : 0), isNow = (c, mark) => (typeof store.calledNow === 'function' ? store.calledNow(c, mark) : c);

  // r7075 — THE LAW (said once, held at every site below): NOTHING OF A ROW IS ENDED, CLOSED, DROPPED OR FILED BECAUSE THE ROW IS
  // GONE OR CHANGED UNTIL THE STORE ITSELF SAYS SO; AND A STORE THAT COULD NOT BE READ SAYS NOTHING ABOUT ANY ROW. Its sites: the
  // re-checks after each wait (sameRow), the edit (afterEdit — after the store's answer), the remove (afterRemoved — only once the
  // store deleted the row), the restart (notSeen — not while the store is unreadable, never for a row it keeps unread).
  const storeReads = () => { try { return typeof store.readable === 'function' ? store.readable() === true : true; } catch { return false; } };
  // r6944 (U2's round): WHAT LANDS WHILE THE ENGINE WAITS IS SEEN WHEN IT RESUMES — after each wait (the shell's answer, the run,
  // the reading, each after-sign-in command) the row is read again: gone, or changed in what produces a reading ⇒ nothing more
  // starts or runs, and no card is filed for a row that is gone
  const sameRow = (begun) => { if (!storeReads()) return true; const now0 = begun && store.get(begun.id); return !!now0 && CM.readingKept(begun, now0); };   // an unread store says nothing: the run goes on
  const still = (id, l) => live.get(id) === l && sameRow(l.row);
  /** the ended reason as a CODE the page words in its own language (src/lib/connection-sign-in.js), the English beside it */
  const WHY = Object.freeze({ stopped: 'stopped by you', edited: 'the connection was changed', removed: 'the connection was removed', changed: 'the connection changed while it ran',
    bound: 'ended by VibeSpace’s own one-hour bound', exit: 'exit {exitCode}', signal: 'ended by {signal}', not_started: 'it could not be started ({code})',
    reading_signed_out: 'the reading after it says signed out', reading_unknown: 'the reading after it could not tell ({reason})', reading_refused: 'the reading after it was refused ({code})',
    after_failed: 'signed in, but after-sign-in command {step} of {total} failed (exit {exitCode})' });
  const setWhy = (l, code, params = {}) => { l.whyCode = code; l.whyParams = params; l.why = WHY[code].replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined && params[k] !== null ? String(params[k]) : '—')); };

  // r7388 F2: where the login shell did not find the tool (or did not answer), the sign-in dialog SAYS so: a live entry of its own,
  // memory only — phase «not-found», its reason by code — replaced by the next sign-in, dropped by a reading that finds the tool or an edit
  function notFound(row, at) {
    live.set(row.id, { row, child: null, phase: 'not-found', verb: null, startedAt: now(), lines: [], link: null, code: null, refusal: at.refusal, exitCode: null, signal: null, why: at.why, whyCode: at.refusal, whyParams: { command: row.command }, after: null, stopped: false });
    show(row.id);
  }
  const foundAgain = (id) => { const l = live.get(id); if (l && l.phase === 'not-found') { live.delete(id); show(id); } };

  // ── A STATUS READ (an event only; one in flight a connection — `fresh`: never one that began before, r6944) ──
  function read(id, why = 'person', { fresh = false, reader = null } = {}) {
    if (!on()) return Promise.resolve(refused('connections_off', 'Connections are off'));
    const row = store.get(id);
    if (!row) return Promise.resolve(refused('no_such_connection', 'no connection by that id'));
    if (why === 'agent' && reader && reads.has(row.id) && !fresh) { const s = readerSets.get(reads.get(row.id)); if (s) joins(s, reader); }   // r11274 (h) / r11354 S3: a reader joins THAT reading's set
    if (why === 'agent') { const t = agentAt.get(row.id) || 0; if (now() - t < AGENT_READ_MS && reads.has(row.id)) return reads.get(row.id); if (now() - t < AGENT_READ_MS) return Promise.resolve({ ok: true, reading: row.lastReading, kept: true }); agentAt.set(row.id, now()); }
    if (reads.has(row.id) && !fresh) return reads.get(row.id);
    const before = reads.has(row.id) ? reads.get(row.id).catch(() => null) : Promise.resolve();   // a reading that began BEFORE never counts as this one
    const changed = () => refused('connection_changed', 'the connection changed or was removed while VibeSpace read it: nothing was kept');
    const mine = why === 'agent' && reader ? joins([], reader) : [];   // r11354 S3: this reading's own readers (an agent read that begins it)
    const p = before.then(() => locate(row)).then(async (at) => {
      if (!sameRow(row)) return changed();
      if (at.refusal) { notFound(row, at); card(row, at.refusal === 'tool_not_found' ? 'missing' : 'shell', {}, { agent: why === 'agent' }); return refused(at.refusal, at.why); }
      foundAgain(row.id);
      const r = await capturedRun(at.path, row.verbs.status, row, at.shellPath);
      if (!sameRow(row)) return changed();
      const s = r && !r.unknown && !r.timedOut && !r.overflow ? CM.readStatus(row, { exit: r.code, stdout: r.stdout }) : { signedIn: 'unknown', expiresAt: null, account: null, why: r && r.timedOut ? 'the status read passed its bound' : r && r.overflow ? 'the status answer passed its bound' : 'the status read gave no answer' };
      const reading = { signedIn: s.signedIn, expiresAt: s.expiresAt, account: s.account, asOf: now() };
      store.noteReading(row.id, reading);
      const readers = mine;   // r11274 (h): the conversations whose own read THIS reading answers
      if (s.signedIn === false && !live.get(row.id)?.child) card(row, 'needed', {}, { agent: why === 'agent' });
      if (s.signedIn === true && why !== 'sign-in-end') wakeGated(row.id, readers);   // U5 (r11263 (2)): ANOTHER ROAD said signed in — the gated twin
      return { ok: true, reading, why: s.why };
    }).finally(() => { if (reads.get(row.id) === p) reads.delete(row.id); });
    reads.set(row.id, p); readerSets.set(p, mine); if (why === 'sign-in-end') endSets.set(row.id, mine);   // one child a connection: one close's reading at a time
    return p;
  }
  // r11274 (h): A CONVERSATION WHOSE OWN READ SAYS «SIGNED IN» IS NOT WOKEN FOR WHAT IT JUST READ — an agent's read names its reader;
  // the reading it joins or begins answers it inside its own turn, so it leaves the waiters with no delivery (the others: the gated twin)
  const joins = (l, who) => { const id = String(who), mark = markNow(); if (!l.some(([w, m]) => w === id && m === mark)) l.push([id, mark]); return l; };   // row B-f271: by the id it has, as of then (two conversations may have had one id inside one reading)
  const readerSets = new WeakMap(), endSets = new Map();   // r11354 S3: a reading → the readers it answers (kept with the reading, never with the connection); a close's own reading's set

  // ── THE SIGN-IN CHILD (the person's press) ──
  const homeOf = () => (typeof env.HOME === 'string' && env.HOME.startsWith('/') ? env.HOME : undefined);   // its cwd: the HOME it is given, never the hub's own folder
  async function signIn(id, { pressed = null, shown = null } = {}) {
    if (!on()) return refused('connections_off', 'Connections are off');
    const row = store.get(id);
    if (!row) return refused('no_such_connection', 'no connection by that id');
    const was = live.get(row.id);
    // U5 (r11266 (b)): ONE CHILD A CONNECTION — a second press while one stands JOINS it and changes no set (said on the card)
    if (was && (was.child || was.phase === 'starting' || ALIVE.includes(was.phase))) { was.joined = (was.joined || 0) + 1; card(row, 'joined'); return { ok: true, joined: true, verb: was.verb }; }
    const verbName = row.lastReading && row.lastReading.signedIn === false ? 'signIn' : (row.verbs.renew ? 'renew' : 'signIn');
    const l = { row, child: null, phase: 'starting', verb: verbName, startedAt: now(), lines: [], link: null, code: null, refusal: null, exitCode: null, signal: null, why: null, whyCode: null, whyParams: null, after: null, stopped: false, bounded: false, bound: null, grace: null, showQueued: false };
    // U5 (r11263 (1), r11266 (a)): THE SET IS FIXED BY THE HUB AT THE PRESS — of the ids the page posts (what its button counted),
    // those that wait on THIS connection now; any other id is dropped and counted for the card
    const posted = Array.isArray(shown) ? [...new Set(shown.map((c) => String(c)).filter(Boolean))].slice(0, CM.LIMITS.waiters) : [];
    const here = posted.filter((c) => row.waiters.includes(c)); l.droppedAtPress = posted.length - here.length; l.wakeSet = here.filter((c) => !held(c)); l.wakeMark = markNow();
    live.set(row.id, l); show(row.id);
    const at = await locate(row);
    if (!still(row.id, l)) {   // r6944: a remove or an edit landed while the login shell answered — nothing starts
      if (live.get(row.id) === l) { live.delete(row.id); show(row.id); }
      return refused('connection_changed', 'the connection changed or was removed before its sign-in started: nothing was started');
    }
    if (at.refusal) { notFound(row, at); card(row, at.refusal === 'tool_not_found' ? 'missing' : 'shell'); return refused(at.refusal, at.why); }
    let child;
    // THE ONE DIRECT START (scripts/start-triggers.mjs, a 'press' row): the person's press, its env built here by the lawful builder
    try { child = childProcess.spawn(at.path, row.verbs[verbName], { env: serviceEnv(env, { egress: true, keep: keepOf(row), add: addOf(row, at.shellPath) }), cwd: homeOf(), stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { l.phase = 'ended'; setWhy(l, 'not_started', { code: (e && e.code) || 'error' }); show(row.id); card(row, 'ended'); return refused('not_started', l.why); }
    l.child = child; l.phase = 'waiting';
    child.on('error', (e) => { setWhy(l, 'not_started', { code: (e && e.code) || 'error' }); });   // FIRST, before any pipe is touched
    // r6944: ONE mirror broadcast a tick, however fast the tool prints
    const showSoon = () => { if (l.showQueued) return; l.showQueued = true; setImmediate(() => { l.showQueued = false; if (live.get(row.id) === l) show(row.id); }); };
    const onLine = (line) => {
      const text = String(line).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, LINE_MAX);
      if (!text.trim()) return;
      l.lines.push(text); if (l.lines.length > KEEP_LINES) l.lines.shift();
      if (!l.link) { const a = CM.approvalOf(text, row); if (a) { if (a.link) { l.link = a.link; l.code = a.code; l.refusal = null; } else if (!l.code) { l.code = a.code; l.refusal = a.refusal; } } }
      showSoon();
    };
    for (const s of [child.stdout, child.stderr]) {
      if (!s) continue;
      let buf = '';
      s.setEncoding('utf8');
      s.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { onLine(buf.slice(0, i)); buf = buf.slice(i + 1); } if (buf.length > LINE_MAX) { onLine(buf); buf = ''; } });
      s.on('end', () => { if (buf) onLine(buf); buf = ''; });
    }
    l.bound = timers.set(() => { l.bounded = true; endEntry(l); }, boundMs);   // r6944: the ENTRY it was armed for — never a lookup by id a remove has emptied
    child.on('close', (code, signal) => { closed(row.id, l, code, signal, pressed); });   // U5: the press rides its own chain to the close, never kept
    show(row.id); card(row, 'waiting');
    return { ok: true, started: true, verb: verbName };
  }
  const endedPhase = (l) => (l && Array.isArray(l.wakeSet) && l.wakeSet.length ? 'endedWaiting' : 'ended');   // U5 (r11266 (b)): a close that did not sign in wakes nobody — said
  /** end THIS entry's held child BY ITS HANDLE: SIGTERM, then SIGKILL after the grace (never a pid, never a pattern, never a lookup) */
  function endEntry(l) {
    if (!l || !l.child) return false;
    const c = l.child;
    try { c.kill('SIGTERM'); } catch { }
    timers.clear(l.grace);
    l.grace = timers.set(() => { if (l.child === c) { try { c.kill('SIGKILL'); } catch { } } }, graceMs);
    return true;
  }
  /** «Stop this sign-in» — passes while the switch is off too (r6944): it only ends what the hub holds */
  function stop(id) {
    const l = live.get(String(id));
    if (!l || !l.child) return refused('no_sign_in', 'no sign-in of this connection is running');
    l.stopped = true; setWhy(l, 'stopped'); endEntry(l);
    return { ok: true, stopping: true };
  }
  /** a remove or an edit landed while the engine waited: a gone row files nothing; a changed one ends, said once */
  function resumedGone(id, l) {
    if (live.get(id) !== l) return;   // removed: afterRemoved dropped the entry and cleared the mirror once the store said the row is gone
    const row = store.get(id);
    if (!row) { live.delete(id); show(id); return; }
    l.phase = 'ended'; if (!l.whyCode || l.whyCode === 'exit') setWhy(l, l.stopped ? 'edited' : 'changed'); show(id); card(row, 'ended');
  }
  async function closed(id, l, code, signal, pressed = null) {
    timers.clear(l.bound); timers.clear(l.grace);
    l.child = null; l.exitCode = Number.isInteger(code) ? code : null; l.signal = signal || null;
    if (!still(id, l)) return resumedGone(id, l);
    const row = l.row;
    if (l.exitCode === 0 && !l.stopped && !l.bounded) {
      l.phase = 'reading'; show(id);
      const r = await read(id, 'sign-in-end', { fresh: true });   // exit 0 AND THEN a reading that began after it
      if (!still(id, l)) return resumedGone(id, l);
      const readers = endSets.get(id) || null; endSets.delete(id);   // r11274 (h) / r11354 S3: the readers of THIS close's own reading
      if (r && r.ok && r.reading && r.reading.signedIn === true) {
        l.phase = 'after'; show(id);
        l.after = [];
        const steps = row.verbs.afterSignIn || [];
        for (let i = 0; i < steps.length; i++) {
          const at = await locate(row);
          if (!still(id, l)) return resumedGone(id, l);
          const a = at.refusal ? { step: i + 1, exitCode: null, why: at.why, whyCode: at.refusal === 'tool_not_found' ? 'not_found' : 'shell_unanswered' } : await capturedRun(at.path, steps[i], row, at.shellPath).then((x) => ({ step: i + 1, exitCode: x && Number.isInteger(x.code) ? x.code : null, why: x && x.timedOut ? 'passed its bound' : x && x.unknown ? 'no answer' : null, whyCode: x && x.timedOut ? 'run_bound' : x && x.unknown ? 'no_answer' : x && x.signal ? 'signal' : null }));
          if (!still(id, l)) return resumedGone(id, l);
          l.after.push(a); show(id);
          if (a.exitCode !== 0) break;   // a failure stops the rest
        }
        if (l.after.length === steps.length && l.after.every((a) => a.exitCode === 0)) {
          l.phase = 'signed-in'; l.why = null; l.whyCode = null; show(id);
          // U5 (r11266 (b)): THE SIGN-IN READ AS DONE after this press's own child closed — only now its set is woken
          await wakeAfter(id, l, pressed, readers, (res, later) => {
            const it = later && userTodos && typeof userTodos.get === 'function' ? userTodos.get(openItemOf(id)) : null; if (it && it.action && it.action.phase !== 'woken') return;   // round 893: the second word comes up to 75 seconds behind the first: a card that another request opened meanwhile is that one's
            if (res && (res.nextTurn || res.stays || res.unwritten)) {   // r11354 F1: open only when a waiter was NOT woken now — a later one woken is in «woken»
              const r0 = store.get(id); if (r0) card(r0, 'woken', { woken: res.woken, next: res.nextTurn, stays: res.stays, later: res.later, unwritten: res.unwritten }); }
            else cardDone(id);
          });
          return;
        }
        const bad = l.after.find((a) => a.exitCode !== 0);
        l.phase = 'ended'; setWhy(l, 'after_failed', { step: bad.step, total: steps.length, exitCode: bad.exitCode }); show(id); card(row, endedPhase(l)); return;
      }
      // r6944: the reading's OWN reason, never one vague sentence
      if (r && r.ok && r.reading && r.reading.signedIn === false) setWhy(l, 'reading_signed_out');
      else if (r && r.ok) setWhy(l, 'reading_unknown', { reason: r.why || '—' });
      else setWhy(l, 'reading_refused', { code: (r && r.code) || 'unknown' });
      l.phase = 'ended'; show(id); card(row, endedPhase(l)); return;
    }
    l.phase = 'ended';
    if (l.bounded) setWhy(l, 'bound');
    else if (!l.stopped && l.whyCode !== 'not_started') { if (l.signal) setWhy(l, 'signal', { signal: l.signal }); else setWhy(l, 'exit', { exitCode: l.exitCode }); }
    show(id); card(row, endedPhase(l));
  }

  /** an edit that changed what produces a reading ends a running sign-in — judged AFTER the store's answer, on the row as it now
   *  stands (r7006: an edit the store refused never ends the child nor says «the connection was changed» for a row that stands);
   *  a removal: the store removes the grants, then the row — and ONLY once the store says the row is gone does afterRemoved close its
   *  cards, end its sign-in and drop the engine's entry (r7075's law) */
  function afterEdit(id, was) {
    if (!storeReads()) return;   // r7075: an unread store says nothing
    const l = was && live.get(was.id), now0 = was && store.get(was.id);
    if (l && now0 && l.phase === 'not-found') { live.delete(was.id); show(was.id); return; }   // r7388 F2: an edit may have corrected the command
    if (!l || !now0 || !(l.child || l.phase === 'starting' || ALIVE.includes(l.phase))) return;
    if (!CM.readingKept(was, now0)) { l.stopped = true; setWhy(l, 'edited'); endEntry(l); }
  }
  /** r7075: called right after the store's remove (the store deletes the row before its first wait): ONLY once the store says the
   *  row is gone — a remove it refused (its grants, its hold) leaves the cards, the running sign-in and the live entry as they were */
  function afterRemoved(id) {
    id = String(id);
    if (!storeReads() || store.get(id)) return false;
    if (typeof store.keptIds === 'function' && store.keptIds().includes(id)) return false;   // r7123: a row on disk the store keeps unread is no gone row — the restart's answer, here too
    cardsClosed(id, RESOLVED_GONE);   // r7006: every open card of the row — the store has said it is gone
    const l = live.get(id); if (!l) return true;
    l.stopped = true; setWhy(l, 'removed');
    if (l.child) endEntry(l);
    live.delete(String(id)); show(String(id));
    return true;
  }

  // ── A RESTART: a card whose child was alive says its end was not seen; the orphan is never signalled ──
  let skippedPass = false;   // r7123: the restart's pass an unread store skipped (run once at its lift)
  const notSeen = () => {
    try {
      if (!userTodos || typeof userTodos.idsWhere !== 'function') return;
      if (!storeReads()) { skippedPass = true; return; }   // r7075: an unread store says nothing about any row — no card is closed as «gone»
      const keptUnread = new Set(typeof store.keptIds === 'function' ? store.keptIds() : []);
      for (const iid of userTodos.idsWhere((i) => i.status === 'open' && i.action && i.action.type === CARD_TYPE)) {
        const it = userTodos.get(iid), row = it && store.get(it.action.connection);
        if (it && keptUnread.has(it.action.connection)) continue;   // r7075: a row on disk the store keeps unread is no gone row
        if (!row) userTodos.setStatus(iid, 'done', RESOLVED_GONE);   // r7006: a gone row's card, whatever its phase
        else if (ALIVE.includes(it.action.phase)) card(row, 'notSeen');
      }
    } catch (e) { log.warn(`[connections] the last run's sign-in cards could not be read: ${e && e.message}`); }
  };
  if (userTodos && typeof userTodos.whenRead === 'function') userTodos.whenRead(notSeen, "the last run's sign-in cards"); else notSeen();
  // r7123: «…and when it reads, it is asked» — the pass an unread store skipped runs once at its lift, after the tray has read too
  if (typeof store.onLifted === 'function') store.onLifted(() => { if (!skippedPass) return; skippedPass = false; if (userTodos && typeof userTodos.whenRead === 'function') userTodos.whenRead(notSeen, "the start's skipped pass, at the store's lift"); else notSeen(); });

  /** U3 (主开发 r10733; r10800 R3–R6) — AN AGENT's REPORT through the connection door (src/server/connection-door.js; its verdict judged
   *  there): `failed` = its command exited non-zero (that command need not be the tool at all), `request` = it asks the person to look.
   *  ONE status read at most a minute (read 'agent' — the bound is this process's own memory: a restart allows one more read).
   *  A CARD SAYS ONLY WHAT IS KNOWN: after a failed run a card only where the reading SAYS signed out (U2's own words), and the
   *  conversation is noted among the waiters (U5 wakes it after the approval); otherwise none — the agent is told the reading and keeps its
   *  explicit door, request. A request files THE ONE CARD naming the conversation that asks (the hub's own name for it, never agent
   *  text) — «signed out» when the reading says so, and then it waits too (r11422). Never a redraw where the open card says the same; never a card the person just
   *  closed (QUIET_MS). → { ok, state, carded: a card of this connection stands now, waiting } */
  async function agentReport(id, { kind = 'failed', conversation = null, conversationName = null } = {}) {
    const row = store.get(String(id));
    if (!row) return refused('no_such_connection', 'no connection by that id');
    const mark = markNow(), r = await read(row.id, 'agent', { reader: conversation });
    if (conversation) conversation = isNow(String(conversation), mark);   // row B-f271
    const now0 = store.get(row.id);
    if (!now0) return refused('no_such_connection', 'no connection by that id');
    const reading = r && r.ok && r.reading ? r.reading : now0.lastReading;
    const state = reading ? reading.signedIn : 'unknown';
    const phase = kind === 'request' ? (state === false ? 'askedOut' : 'asked') : state === false ? 'needed' : null;
    const l = live.get(row.id), signing = !!(l && (l.child || l.phase === 'starting' || ALIVE.includes(l.phase)));
    if (phase && !signing) card(now0, phase, phase === 'needed' ? {} : { conversation: String(conversationName || conversation || '').slice(0, CM.LIMITS.label) }, { agent: true });
    // r11422 (A1): a REQUEST met by a reading «signed out» waits as a failed run does — the same one writer, once (noteWaiter keeps one)
    const waiting = (kind === 'failed' || kind === 'request') && state === false && !!conversation && typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation) === true;
    if (state === true && conversation && typeof store.takeWaiter === 'function') Promise.resolve(store.takeWaiter(row.id, conversation)).catch(() => null);   // r11274 (h): it has the answer (a kept reading too) — no wake
    return { ok: true, state: state === true ? 'signed in' : state === false ? 'signed out' : 'unknown', carded: !!openItemOf(row.id), waiting };
  }

  /** r11422 (A1): A CALLER THE READING REFUSED WAITS TOO — the door's `approval_needed` (asked only AFTER the grant admitted the
   *  caller) notes it through the one writer, ONCE (a conversation refused ten times is one waiter; the list's bound as it is). The
   *  person is told: the ONE card of this connection stands — the first lapse's, still open, or «signed out — sign in» filed now
   *  (card()'s own rules: never a second card, never a redraw that says the same, never the one the person closed a moment ago).
   *  No reading is made (the reading already says «signed out»: that is why it refused) → { waiting, carded } */
  function noteRefused(id, { conversation = null } = {}) {
    const row = store.get(String(id));
    if (!row || !conversation || typeof store.noteWaiter !== 'function') return { waiting: false, carded: !!(row && openItemOf(row.id)) };
    const waiting = store.noteWaiter(row.id, String(conversation)) === true;
    const l = live.get(row.id), signing = !!(l && (l.child || l.phase === 'starting' || ALIVE.includes(l.phase)));
    if (waiting && !signing && !openItemOf(row.id)) card(row, 'needed', {}, { agent: true });
    return { waiting, carded: !!openItemOf(row.id) };
  }

  // ── U5 (主开发 r11263 / r11266) — THE WAKE AFTER AN APPROVAL ──
  // After a confirmed sign-in each waiter the grant STILL admits is woken ONCE through the delivery ladder with a declared reason:
  // `connection-approved` (ATTENDED) only inside the person's own press — the set its button counted, fixed by the hub at the press,
  // woken from the close of that press's own child after the sign-in read as done; every other wake (a conversation that began to
  // wait after the press, a hub restart in the middle, a sign-in another road confirmed) is the GATED twin `connection-approved-auto`,
  // through the spend guard as every turn nobody typed. NOTHING IS TAKEN AND LOST (r11266 (c)) AND NOTHING DELIVERED TWICE (r11274 (g)):
  // a waiter's leaving is written BEFORE its wake is delivered (not written ⇒ nothing delivered, counted with that cause); a wake
  // neither accepted nor kept for its next turn (the stash) puts it back among the waiters, counted; an accepted one never. A
  // conversation whose own read said signed in leaves with no delivery (r11274 (h)). The result stands on the row (r11266 (d)). The words to the agent are the hub's own — nothing of the tool's.
  const WAKE_FROM = 'VibeSpace connections';
  const wakeText = (row) => `The connection «${row.label}» is signed in again: the person approved its sign-in. A command through it that could not run before can run now.`;
  /** ONE waiter, ONE delivery; the grant read again NOW (r11263 (4)) → { done: 'woken' | 'next-turn' | 'stays', why } */
  async function wakeOne(row, conversation, pressed, { inLine = false } = {}) {   // `inLine`: one of the press's own set that stood behind another one on its account (wakeBeside)
    if (pressed && held(conversation)) { pressed = null; inLine = false; }   // put off since the press
    const called = conversation, mark = markNow(), again = () => { conversation = isNow(called, mark); };   // row B-f271: by its name of now behind each wait
    // B-574d (主开发 r16329): the gated twin waits for the spend ledger's landing HERE, its waiter still on the list on disk — once taken,
    // its words are in memory alone until they are sent or stashed, and a hub that ended in a wait THERE lost the wake for good. A hub that
    // stops takes nobody off the list (the first reading after its start wakes them). The turn before it on its account it has waited for already (wakeBeside)
    if (!isPress(pressed)) { const SG = require('./spend-guard.js'); await SG.whenLedgerHasRoom(); if (SG.hubEnds()) return { done: 'stays', why: 'not_running' }; }
    again();
    let admitted = null;
    try { const a = getAdmits(); admitted = typeof a === 'function' ? a(row.id, conversation) : null; } catch { admitted = null; }
    if (admitted !== true) return { done: 'stays', why: admitted === false ? 'not_granted' : 'not_running' };
    const deliver = (() => { try { return getDeliver(); } catch { return null; } })();
    if (!deliver || typeof deliver.deliverToConversation !== 'function') return { done: 'stays', why: 'no_ladder' };
    // r11274 (g): A WAITER IS NEVER DELIVERED TWICE — its leaving is written BEFORE the delivery, and once delivered (or kept) it is
    // never put back: no later reading (a Check, an agent's read, its own) and no restart delivers to it again for that waiting.
    // Where the leaving cannot be written, nothing is delivered: it stays, counted with that cause.
    const left = typeof store.takeWaiter === 'function' ? await store.takeWaiter(row.id, conversation) : null;
    if (!left || left.ok !== true) return left && left.why === 'not_waiting' ? { done: 'gone' } : { done: 'stays', why: 'not_written' };
    again();   // its leaving was on its way to the disk
    const text = wakeText(row);
    // THE ONE BILLED SITE of this feature (the literals are what the spend census reads): attended only on the person's press
    const paid = isPress(pressed) ? { spendReason: 'connection-approved', ...(inLine ? { inLine: true, atLanding: false, owesLift: true } : {}) } : { spendReason: 'connection-approved-auto', atLanding: false, owesLift: true };   // no landing left to wait for: a refusal goes to the stash at once, as at every hold; one for the turn before it on its account is handed over from there at that lift (B-54e3 c3a)
    let r = null;
    try { r = await deliver.deliverToConversation(conversation, text, { kind: 'notification', ...paid, fromName: WAKE_FROM, cardText: text }); } catch (e) { r = { ok: false, reason: 'delivery threw: ' + (e && e.message) }; }
    if (r && r.ok) return { done: 'woken' };
    // it was let go, and its account has another turn before it by now: back on the list it came from, behind that one
    if (inLine && r && r.refused === 'spend' && require('../spend-authorizer.js').isPictureWhy(r.why) && typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation) === true) return null;
    again();   // (what the delivery took along follows by itself, row B-8893; what is kept from here on is not its)
    // a refusal loses nothing: the words ride that conversation's next turn (r11263 (5)); told nothing and kept nowhere, it waits again
    let st = null;
    try { st = typeof deliver.stashFor === 'function' ? deliver.stashFor(conversation, { source: 'connection-wake', kind: 'notification', fromName: WAKE_FROM, text }) : null; } catch { st = null; }
    // «taken, not on disk» (the stash's `taken` / `kept`): the words wait in memory for that turn — kept, never put back (a later
    // reading would deliver them twice, r11274 (g)); said in the journal, as a restart before its landing loses them
    if (st && st.stored === false && (st.taken || st.kept)) { try { log.warn(`[connections] the wake of ${conversation} waits for its next turn in memory only: ${st.why || 'not on disk'}`); } catch { } }
    if (st && (st.stored !== false || st.taken || st.kept)) return { done: 'next-turn', why: r && r.refused === 'spend' ? 'spend' : 'no_lane' };
    const back = typeof store.noteWaiter === 'function' && store.noteWaiter(row.id, conversation) === true;   // r11266 (c): nothing taken and lost
    if (back) return { done: 'stays', why: 'not_kept' };
    // r11354 S1: the put-back was refused (the store unreadable, the connection gone) — on no list now: counted «not written», never «still waiting»
    try { log.warn(`[connections] the wake of ${conversation} was not delivered and could not be put back among the waiters`); } catch { }
    return { done: 'unlisted', why: 'not_written' };
  }
  const tally = (res, r) => { if (r.done === 'gone') return; if (r.done === 'woken') res.woken++; else if (r.done === 'next-turn') res.nextTurn++; else if (r.done === 'unlisted') res.unwritten++; else { res.stays++; if (r.why === 'not_written') res.unwritten++; } if (r.why && !res.why) res.why = r.why; };
  const freshResult = (gated) => ({ at: now(), gated, woken: 0, nextTurn: 0, stays: 0, later: 0, dropped: 0, unwritten: 0, why: null });
  /** r11274 (h): a waiter whose own read this reading answered leaves with no delivery → true when it was one */
  const answered = async (id, c, readers) => { if (!readers || !readers.some(([who, mark]) => isNow(who, mark) === c)) return false; try { await store.takeWaiter(id, c); } catch { } return true; };
  /** THE GATED TWINS OF ONE LIST, BESIDE EACH OTHER (B-54e3 c3a M4, 主开发 r18187): each waits for the turn before it on its OWN account, still on the list on
   *  disk, so one whose account is free waits behind nobody's. From there on — the gate asked once more, the leaving written, the delivery — they go one after
   *  another (`line`): two of one account are never both let go on one look, the second waits on behind the first one's turn */
  async function wakeBeside(row, list, mark, readers, res, { pressed = null, theirs = null, each = () => { } } = {}) {   // `theirs` (B-574d U2b, 主开发 r18752): of the press's own set, those that stand behind another one: under the press's reason, on the list for as long as that line takes; a hub that ends meanwhile leaves them there
    const SG = require('./spend-guard.js'), by = Date.now() + SG.NEXT_WAIT_MS, stays = (why) => ({ done: 'stays', why });
    let line = Promise.resolve();
    const listed = (c) => { try { const r = store.get(row.id); return !!r && r.waiters.includes(c); } catch { return true; } };
    const pressedOne = async (was) => {
      const d = (() => { try { return getDeliver(); } catch { return null; } })(), c = () => isNow(was, mark);
      if (await answered(row.id, c(), readers)) return null;
      const mayGo = async (ms) => !d || typeof d.whenItsTurn !== 'function' || (await d.whenItsTurn(c(), 'connection-approved', ms, { inLine: true })) !== false;
      for (;;) {
        await mayGo(SG.NEXT_WAIT_MS); if (!SG.hubEnds() && !listed(c())) return null;   // its own read answered it, or the connection is gone
        const goes = line.then(async () => (SG.hubEnds() ? stays('not_running') : await mayGo(0) ? wakeOne(row, c(), pressed, { inLine: true }) : null));
        line = goes.catch(() => null);
        const r = await goes; if (r) return r;
      }
    };
    const one = async (was) => {
      if (theirs && theirs.has(was)) return pressedOne(was);
      const c = () => isNow(was, mark), d = (() => { try { return getDeliver(); } catch { return null; } })();
      if (await answered(row.id, c(), readers)) return null;
      const mayGo = async (ms) => !d || typeof d.whenItsTurn !== 'function' || (await d.whenItsTurn(c(), 'connection-approved-auto', ms)) !== false;
      for (;;) {
        await mayGo(by - Date.now());
        const goes = line.then(async () => (SG.hubEnds() ? stays('not_running') : Date.now() >= by || await mayGo(0) ? wakeOne(row, c(), null) : null));
        line = goes.catch(() => null);
        const r = await goes; if (r) return r;
      }
    };
    const counted = async (was) => { const r = await one(was).catch((e) => { log.warn(`[connections] the wake of a waiter failed: ${(e && e.code) || 'error'}`); return stays('not_written'); }); if (r) { tally(res, r); each(); } };   // as each one ends: one of the press's own may wait minutes for its account
    await Promise.all(list.map(counted));
  }
  /** the press's own wake: its set (fixed at the press) as it stands now, attended; the rest of the waiters by the gated twin */
  async function wakeAfter(id, l, pressed, readers = null, told = () => { }) {   // `told`: the card's own end, from the result as it stands (`later`: said once more, the later ones counted)
    const row = store.get(id);
    if (!row) { told(null); return null; }
    const res = freshResult(false), asNow = () => { l.wakeSet = [...new Set((l.wakeSet || []).map((c) => isNow(c, l.wakeMark)))]; l.wakeMark = markNow(); return l.wakeMark; }, m0 = asNow();   // row B-f271: the set is one of conversations, not of ids
    const set = (l.wakeSet || []).filter((c) => row.waiters.includes(c));   // r11266 (a): at the delivery, those of them still waiting
    res.dropped = l.droppedAtPress || 0;
    // B-574d U2b (主开发 r18702): one press, and the person cannot see how many wait behind it. On an account nobody has proven since a sudden end of the hub the first goes, and
    // the others behind it, each at its turn, still under the press's own reason (主开发 r18752: none of a press is counted)
    const d = (() => { try { return getDeliver(); } catch { return null; } })(), behind = [], many = set.length > 1 && d && typeof d.waitsInLine === 'function';
    for (const was of set) { const c = isNow(was, m0); if (await answered(id, c, readers)) continue; if (many && d.waitsInLine(c)) behind.push(was); else tally(res, await wakeOne(row, c, pressed)); }
    // r11263 (1): a conversation that began to wait after the press (or one the button did not show) is never woken as attended
    const now0 = store.get(id), m1 = asNow();
    const theirs = new Set(behind.map((was) => isNow(was, m0))), later = now0 ? now0.waiters.filter((c) => theirs.has(c) || !(l.wakeSet || []).includes(c)) : [];
    const keep = () => { try { store.noteWake(id, res); } catch (e) { log.warn(`[connections] the wake's result could not be kept: ${(e && (e.code || e.name)) || 'error'}`); } };
    res.later = later.length; keep(); told(res);   // the person's own press has its result, and its card its end, before anybody waits for the later ones: each of those waits for its account, 75 seconds at most (主开发 r18241)
    const each = () => { if (still(id, l)) { keep(); told(res, true); } };   // (another press meanwhile: the result and the card are that one's)
    if (later.length) { const mine = [...theirs].map((c) => ({ id, c, mark: m1 })); for (const p of mine) inPress.add(p); try { await wakeBeside(now0, later, m1, readers, res, { pressed, theirs, each }); } finally { for (const p of mine) inPress.delete(p); } each(); }
    return res;
  }
  /** a reading said signed in by another road (a Check now, an agent's read, a sign-in from the person's own terminal, the first read
   *  after a restart): the waiters by the gated twin — never while a press's own sign-in still stands (its close decides) */
  const gating = new Set(), inPress = new Set();   // `inPress`: { id, c, mark }, a conversation (by its name of now) that a person's press wakes at its turn, an entry a press: no other road takes it from there
  async function wakeGated(id, readers = null) {
    if (gating.has(id)) return null;
    gating.add(id);
    try {
      const row = store.get(id);
      const list = row ? row.waiters.filter((c) => ![...inPress].some((p) => p.id === id && isNow(p.c, p.mark) === c)) : []; if (!list.length) return null;
      const l = live.get(id);
      if (l && (l.child || l.phase === 'starting' || ALIVE.includes(l.phase))) return null;
      const res = freshResult(true), m0 = markNow();
      await wakeBeside(row, list, m0, readers, res);
      if (res.woken || res.nextTurn || res.stays || res.unwritten) { try { store.noteWake(id, res); } catch (e) { log.warn(`[connections] the wake's result could not be kept: ${e && e.message}`); } }
      return res;
    } catch (e) { log.warn(`[connections] the waiters could not be woken: ${e && e.message}`); return null; }
    finally { gating.delete(id); }
  }

  return { read, signIn, stop, afterEdit, afterRemoved, agentReport, noteRefused, wakeGated, live: (id) => publicLive(live.get(String(id))), CARD_TYPE, WAKE_FROM };
}

module.exports = { create, CARD_TYPE, SIGN_IN_BOUND_MS, RUN_BOUND_MS, STOP_GRACE_MS, AGENT_READ_MS, KEEP_LINES };
