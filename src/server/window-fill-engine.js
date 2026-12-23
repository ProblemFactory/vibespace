'use strict';
/**
 * THE FILL ENGINE — row B-47aa U1 (ORCH over PURE src/window-fill.js). ONE open fill a window; the agent's ask, the person's
 * panel (its rows, their edits), the person's PRESS (the vault read at the press, ONE typing into the focused box over the
 * stdin keys road), and the end (Done, the panel or the window closed, the card cleared, the asker's conversation ended) →
 * ONE sentence into the asking conversation.
 *
 * THE SPAN (主开发 r6159 (C), r6256 M1): from the person's FIRST press — marked on the record BEFORE anything is awaited — to
 * the end, every agent verb on that window answers window_paused (the window engine's `fillSpanStart`, which lets the agent's
 * cancelled injection SETTLE before the person's typing starts); every end lifts it, whatever the record's state says, and only
 * after an aborted typing and its release pass have settled; the agent's withdraw is refused from the first press on. Nothing
 * typed is kept here past the press (the value lives only for the one typing, its Buffer zeroed); no journal line, broadcast,
 * For-you item or receipt carries a value, a length or which row — the journal says a fill opened and how many rows it ended with.
 *
 * EVERY PRESS (r6256 (1)) is judged by the tree's one verdict of a person's press at its door — write-origin `ownerPageWhy`
 * (no bearer, the strict page verdict: the rule a press is minted on; a door mints none — test-spend-paths §2b refuses a press
 * no attended site reaches) — and the engine takes only that door's word, `byPress: true`; anything else is `not_pressed`.
 *
 * Injected: `windows` { infoOf(handle) → {id,label,app,origin,ownsDisplay,remote}|null, reach(handle, facts) (throws
 * not_exposed), isRealDesktop(handle), isRemote(handle), fillSpanStart(handle, {purpose}) (may answer a promise: the agent's
 * cancelled acts settled), fillSpanEnd(handle, {purpose}), typeValue(handle, text, {signal}) → the keys road's answer };
 * `vault` { secretGet, noteUse }; `logins` { recordOf(text) } (src/browser-login.js); `totp` { view(who, name) } (the owner's own
 * road — paced, and its own audit line notes the code's use); `todos` (the For-you store: add / get / setStatus / onStatus);
 * `sessionLive(sessionId)` → false once the asking conversation has ended (unknown is live); `announce(sessionId, text,
 * {conversationKey, handle})`; `log`, `now`, `rand`, `sweepMs` (the asker-ended sweep's tick while a fill is open; 0 = none).
 */
const crypto = require('crypto');
const F = require('../window-fill.js');

const named = (code, why, extra = {}) => Object.assign(new Error(why || code), { code, ...extra });
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs) — the For-you card words it with t() (zh + ja in src/lib/i18n-*.js)
// r6436 (5): the card's sentence in the person's language (the English `text` stays the store's dedupe key)
const CARD_ONE = i18nKey('Type into «{label}» from the vault? 1 row proposed');
const CARD_MANY = i18nKey('Type into «{label}» from the vault? {n} rows proposed');
const SWEEP_MS = 5000;
const NOT_PRESSED = 'a row is typed, edited and handed back only by the person\'s own press on the fill panel — this request is not one';
const byTheirPress = (o) => !!o && o.byPress === true;   // the person's door judged the press (ownerPageWhy) and says so — a word, never a press
const FILL_CHANGED = 'the window\'s fill is not the one this page showed (the agent asked again, or the page is older) — nothing was done; reload the page';   // r6462 / r6467 (d): true for every page, an old one too

function create({ windows, vault, logins, totp, todos = null, keyOf = () => null, sessionLive = null, announce = () => {}, broadcast = null, log = console, now = Date.now, rand = () => crypto.randomBytes(4).toString('hex'), sweepMs = SWEEP_MS } = {}) {
  const fills = new Map();    // handle → the open record (one a window)
  const typing = new Map();   // handle → { ac, rowId, done } — the ONE typing running there (a press at a time); `done` settles
                              //   with its answer once its child AND its release pass have ended
  const closing = new Map();  // handle → { purpose, sessionId } — an end in progress (it waits for a typing to settle)
  const ended = new Map();    // purpose → { sessionId, sentence } — the last 64 ended fills, read by their asker alone
  const lastEnd = new Map();  // handle → the last end's answer (r6326 (4): a second Done answers as done) — dropped at a new ask
  const lastId = new Map();   // handle → the id of the last fill that left this window, however its end went (r6467 (e))
  let timer = null;
  const say = (line) => { try { log.log?.(line); } catch { /* */ } };
  // the owner's live views are told THAT a window's fill changed — its handle only (never a row, a value or a length); the pane
  // reads its rows through the person's door
  const changed = (h) => { try { broadcast?.({ type: 'window-fill-updated', handle: h }); } catch { /* */ } };
  // r6256 (4): the asker's conversation ENDED — known only as «not live» (an unanswerable look is live: nothing ends on unknown)
  const askerGone = (rec) => { if (typeof sessionLive !== 'function' || !rec || !rec.sessionId) return false; try { return sessionLive(rec.sessionId) === false; } catch { return false; } };
  const vaultLocked = () => { try { return typeof vault.state === 'function' && vault.state() !== 'unlocked'; } catch { return false; } };
  const vaultNotSetUp = () => { try { return typeof vault.state === 'function' && vault.state() === 'not_set_up'; } catch { return false; } };
  const displayRefusal = (h) => { const info = windows.infoOf(h); return info ? F.displayVerdict(h, info) : { code: 'not-found', why: `no window ${h}` }; };

  /** THE AGENT ASKS. → `{ok, purpose, answer}`; a refusal by name (thrown) with its recipe. */
  function ask(facts, { handle, rows = [], plains = [], why = '' } = {}) {
    const h = String(handle || '');
    if (windows.isRemote(h)) throw named('fill_ask_remote', `${h} is a paired machine's window — a fill types only into a window on this VibeSpace's own displays`);
    if (windows.isRealDesktop(h)) throw named('fill_ask_real_desktop', `${h} is a window on the user's own desktop — no fill panel there; ask the user to type it themselves`);
    const info = windows.infoOf(h);
    if (!info) throw named('not-found', `no window ${h} — \`vibespace-window list\` names the windows shared with you`);
    windows.reach(h, facts);   // not_exposed FIRST (r6326 (3)): a conversation with no grant learns nothing of the window's kind
    const d = F.displayVerdict(h, info);   // r6256 M3: only THAT window — a display the app owns, on this machine
    if (d) throw named(d.code, d.why);
    const cur = fills.get(h);
    if (cur && F.isOpen(cur)) throw named('fill_ask_open', `a fill of ${h} is already waiting for the user (purpose ${cur.id}) — wait for its sentence`);
    if (closing.has(h)) throw named('fill_ask_open', `the last fill of ${h} is ending — ask again once its sentence came`);
    let id = `wf-${rand()}`;
    if (lastId.get(h) === id) id = `wf-${rand()}`;   // r6467 (e): never the id of the fill that just ended here (an old page's post would name it)
    const r = F.askRecord({ id, handle: h, label: info.label, app: info.app, sessionId: facts.sessionId || null, conversationKey: keyOf(facts.sessionId) || null, why, specs: rows, plains, at: now() });
    if (!r.ok) throw named(r.code, r.why);
    const rec = r.rec;
    fills.set(h, rec);
    lastEnd.delete(h);   // a new fill on the window: a later Done answers for it, not for the last one
    if (todos && typeof todos.add === 'function' && rec.conversationKey) {
      try {
        // the card names the window and the agent's words (its why) — never a row's value; its door opens the window's live view
        const r = todos.add(rec.conversationKey, { origin: 'server', by: 'agent', urgency: 'normal', sessionName: rec.label, text: `Type into «${rec.label}» from the vault? ${rec.rows.length} row${rec.rows.length === 1 ? '' : 's'} proposed`, i18n: { text: rec.rows.length === 1 ? { key: CARD_ONE, params: { label: rec.label } } : { key: CARD_MANY, params: { label: rec.label, n: rec.rows.length } } }, detail: rec.why || null, action: { type: 'window-fill', handle: h, purpose: rec.id } });   // (= F.ACTION_TYPE; the registry's census reads the literal)
        rec.itemId = (r && (r.id || (r.item && r.item.id))) || null;
      } catch { rec.itemId = null; }
    }
    say(`[window-fill] ${h}: an agent asked for a fill (purpose ${rec.id}) — the user sees it on the window's live view`);
    ensureSweep();
    changed(h);
    return { ok: true, purpose: rec.id, rows: rec.rows.length, answer: F.askAnswer(rec) };
  }
  /** The person's panel. */
  function state(handle) { const rec = fills.get(String(handle || '')); return rec && F.isOpen(rec) ? F.personView(rec) : null; }
  /** 主开发 r6462 — A PRESS TYPES A ROW OF THE FILL THE PERSON WAS SHOWN, OR NOTHING: every person's post names the fill its panel
   *  showed; judged BEFORE anything else (the lock, any vault read, any row) — another fill open on the window, or no id at all
   *  (an older page still open), is refused fill_changed, never guessed. No fill open: the road's own answer (fill_done) stands. */
  function fillCheck(h, how) {
    const want = how && typeof how.fill === 'string' ? how.fill : '';
    if (!F.ID_RE.test(want)) return { ok: false, code: 'fill_changed', why: FILL_CHANGED };
    const rec = fills.get(h);
    if (rec && F.isOpen(rec) && rec.id !== want) return { ok: false, code: 'fill_changed', why: FILL_CHANGED };
    return null;
  }
  function edit(handle, op, how = {}) {
    if (!byTheirPress(how)) return { ok: false, code: 'not_pressed', why: NOT_PRESSED };
    const h = String(handle || '');
    const fc = fillCheck(h, how); if (fc) return fc;   // r6462: an add / a move typed for another fill is refused — nothing changes
    const r = F.editRows(fills.get(h), op || {});
    if (!r.ok) return r;
    fills.set(h, r.rec);
    changed(h);
    return { ok: true, view: F.personView(r.rec) };
  }

  /** THE VALUE OF ONE ROW, read AT THE PRESS for the one typing — `{ok, value: Buffer}` | a refusal before anything is typed. */
  function valueOf(rec, row) {
    if (row.kind === 'plain') return { ok: true, value: Buffer.from(String(row.value), 'utf8') };
    // 主开发 r6441 (A): the lock is checked FIRST — no vault read, so no hub notice (the panel says it in the person's language and
    // opens the unlock right there)
    if (vaultNotSetUp()) return { ok: false, code: 'vault_not_set_up' };   // r6451 (c): said by its own name, never «locked: unlock»
    if (vaultLocked()) return { ok: false, code: 'vault_locked' };
    if (row.kind === 'code' || (row.kind === 'login' && row.field === 'code')) {
      let name = row.kind === 'code' ? row.entry.slice('totp:'.length) : null;
      if (!name) {
        const L = readLogin(row.entry);
        if (!L.ok) return L;
        name = L.rec.totpName || '';
        if (!name) return { ok: false, code: 'no_code', why: 'this login has no paired two-step code' };
      }
      const c = totp.view(`window-fill:${rec.handle}`, name);
      if (!c || !c.ok) return { ok: false, code: (c && c.code) || 'unreadable', why: 'the two-step code could not be made' };
      return { ok: true, value: Buffer.from(String(c.code), 'utf8') };
    }
    if (row.kind === 'login') {
      const L = readLogin(row.entry);
      if (!L.ok) return L;
      // r6256 M5: the ACCOUNT row types the vault's own account name, read from the entry at the press — never the agent's text
      if (row.field === 'account') return L.rec.username ? { ok: true, value: Buffer.from(String(L.rec.username), 'utf8') } : { ok: false, code: 'not_found', why: 'this login keeps no account name' };
      const pw = L.rec.current && L.rec.current.password;
      if (!pw) return { ok: false, code: 'no_secret', why: 'this login keeps no secret word' };
      return { ok: true, value: Buffer.from(pw, 'utf8') };
    }
    if (row.kind === 'secret') {
      const g = vault.secretGet(row.entry);
      if (!g || !g.ok) return { ok: false, code: /vault_locked/.test(String(g && g.code)) ? 'vault_locked' : 'unreadable', why: 'the entry could not be read' };
      if (!g.value) return { ok: false, code: 'not_found', why: 'no such entry in the vault' };
      return { ok: true, value: g.value };
    }
    return { ok: false, code: 'fill_ask_row', why: 'an unknown row' };
  }
  function readLogin(entry) {
    const g = vault.secretGet(entry);
    if (!g || !g.ok) return { ok: false, code: /vault_locked/.test(String(g && g.code)) ? 'vault_locked' : 'unreadable', why: 'the login could not be read' };
    if (!g.value) return { ok: false, code: 'not_found', why: 'no such login in the vault' };
    let text;
    try { text = g.value.toString('utf8'); } finally { try { g.value.fill(0); } catch { /* */ } }
    const rec = logins.recordOf(text);
    text = null;
    return rec ? { ok: true, rec } : { ok: false, code: 'unreadable', why: 'the entry is not a website login' };
  }
  /** ONE row's value, read and JUDGED — `{ok, value: Buffer}` | `{ok:false, code}` (nothing typed, no use noted). r6326 (5): asked
   *  BEFORE the record opens, so a first press refused here (a locked vault, a value with a control character, an entry not there)
   *  starts no span and leaves the agent's withdraw as it was. The caller zeroes the Buffer. */
  function readJudged(rec, row) {
    const val = valueOf(rec, row);
    if (!val.ok) return { ok: false, code: val.code };
    let text = null;
    try { text = val.value.toString('utf8'); } catch { text = null; }
    // r6256 M4: a stored value holding a tab, a line break or any control character is refused BY NAME before anything is typed
    const cv = F.valueVerdict(text);
    text = null;
    if (!cv.ok) { try { val.value.fill(0); } catch { /* */ } return { ok: false, code: cv.code }; }
    return { ok: true, value: val.value };
  }
  /** ONE row's typing of a value already judged, its use noted → `{ result, shown }` (`shown`: the account name the vault typed —
   *  the person's panel shows what was typed; never a secret). The answer carries no words of the keys road. */
  async function typeOne(rec, row, pre, signal) {
    let text = null;
    try {
      if (signal.aborted) return { result: { ok: false, code: 'fill_done' }, shown: null };
      text = pre.value.toString('utf8');
      let r;
      try { r = await windows.typeValue(rec.handle, text, { signal }); } catch (e) { r = { ok: false, partial: true, code: (e && e.code) || 'inject_failed' }; }
      // r6256 (3): nothing of the keys road's own answer goes on (its words, its bound, its release) — typed, not known, or a code; and
      // the one fact of the MACHINE (r16355 (3)): it cannot prepare keys, the same for every value
      const bare = r && r.unprepared ? { unprepared: true } : {};
      const result = r && r.ok ? { ok: true, ...bare } : { ok: false, partial: !!(r && (r.partial || r.cancelled)), code: String((r && r.code) || 'inject_failed'), ...bare };
      // the use, noted ONCE: a two-step code's is the owner's totp.view line (r6256 (7)); a person's use moves only the person's
      // own Vault window's «last used» (no agent road reads it: vault-use writes a line for a bearer's use alone)
      if (row.entry && row.kind !== 'code' && !(row.kind === 'login' && row.field === 'code')) {
        try { vault.noteUse(row.entry, { by: 'human', door: 'window-fill', conv: rec.conversationKey }, { outcome: result.ok ? 'ok' : 'failed', ...(!result.ok && result.partial ? { left: true } : {}), purpose: `typed into the window «${rec.label}» by the user's press (purpose ${rec.id})` }); } catch { /* the use's own */ }
      }
      return { result, shown: row.kind === 'login' && row.field === 'account' ? text : null };
    } finally { text = null; }
  }

  /** THE PERSON's PRESS — ONE typing of ONE row into the focused box. → `{ok, view, result: {state, code?}}` (never a value). */
  async function typeRow(handle, rowId, how = {}) {
    if (!byTheirPress(how)) return { ok: false, code: 'not_pressed', why: NOT_PRESSED };   // r6256 (1): the door's verdict, its word
    const h = String(handle || '');
    const fc = fillCheck(h, how); if (fc) return fc;   // r6462: BEFORE the lock, any vault read and any row — another fill's «r1» is never typed
    let rec = fills.get(h);
    const v = F.pressVerdict(rec, rowId);
    if (!v.ok) return v;
    if (typing.has(h)) return { ok: false, code: 'fill_busy', why: 'a row is being typed — press again when it ends' };
    if (askerGone(rec)) { void end(h, 'asker-ended', { cut: false }); return { ok: false, code: 'fill_done', why: 'the conversation that asked has ended — the fill ended with it' }; }
    const d = displayRefusal(h);   // r6256 M3: at the press too — nothing typed, the span not started
    if (d) { rec = F.afterPress(rec, rowId, { ok: false, code: d.code }, { at: now() }); fills.set(h, rec); changed(h); return { ok: true, view: F.personView(rec), result: { state: 'failed', code: d.code } }; }
    let settle = null;
    const t = { ac: new AbortController(), rowId, done: new Promise((r) => { settle = r; }) };
    typing.set(h, t);   // from here: a second press is fill_busy, the status says «typing», the end waits for this typing to settle
    let out = { result: { ok: false, code: 'fill_done' }, shown: null };
    let pre = null;
    try {
      pre = readJudged(rec, v.row);   // r6326 (5): the value judged BEFORE the record opens
      if (!pre.ok) out = { result: { ok: false, code: pre.code }, shown: null };
      else {
        if (v.opens) {
          rec = F.openRecord(rec, { at: now() });   // r6256 M1: the span is ON THE RECORD before any await
          fills.set(h, rec);
          say(`[window-fill] ${h}: the user's first press — the agent's verbs on this window answer window_paused until the fill ends (purpose ${rec.id})`);
          await windows.fillSpanStart(h, { purpose: rec.id });   // r6256 (2): the agent's cancelled injection settles first
        }
        if (!t.ac.signal.aborted) out = await typeOne(rec, v.row, pre, t.ac.signal);
      }
    } catch (e) { out = { result: { ok: false, partial: true, code: (e && e.code) || 'inject_failed' }, shown: null }; }
    finally { if (pre && pre.ok) { try { pre.value.fill(0); } catch { /* */ } } typing.delete(h); settle(out); }
    rec = fills.get(h);
    if (!rec || !F.isOpen(rec)) return { ok: false, code: 'fill_done', why: 'the fill ended while the row was typed' };   // the end wrote the row
    rec = F.afterPress(rec, rowId, out.result, { at: now(), shown: out.shown });
    fills.set(h, rec);
    changed(h);
    const row = F.rowById(rec, rowId);
    return { ok: true, view: F.personView(rec), result: { state: row ? row.state : 'unknown', code: row && row.state !== 'typed' ? row.why : null } };
  }

  /** THE END — Done, the panel closed, the window gone, the card cleared, the asker gone, the agent withdrew (before any press).
   *  The pause lifts (always, once a running typing has settled) and ONE sentence goes back. Never throws. `cut: false` (the
   *  asker's conversation ended — r6326 (1)): a typing in flight is NOT aborted — the end waits for it to finish, then ends. */
  async function end(handle, how = 'done', { cut = true } = {}) {
    const h = String(handle || '');
    const rec = fills.get(h);
    if (!rec || !F.isOpen(rec)) return { ok: false, code: 'fill_done', why: 'no open fill on this window' };
    fills.delete(h);   // no press, edit or second end reaches it from here
    lastId.set(h, rec.id);
    let finish = null;
    closing.set(h, { purpose: rec.id, sessionId: rec.sessionId, done: new Promise((r) => { finish = r; }) });
    let lifted = false, answer = { ok: false, code: 'fill_end_failed', why: 'the fill could not end cleanly' };
    // r6256 M1: the lift is UNCONDITIONAL; r6326 (2): it stands in the finally too, so no throw before it leaves the window paused
    const lift = async () => { if (lifted) return; lifted = true; try { await windows.fillSpanEnd(h, { purpose: rec.id }); } catch { /* the window may be gone */ } };
    try {
      let cur = rec;
      const t = typing.get(h);
      if (t) {
        if (cut) { try { t.ac.abort(); } catch { /* */ } }
        const out = await t.done;   // r6256 (2): the killed child AND its release pass have ended (or, uncut, the typing finished)
        if (out && out.result) cur = F.afterPress(cur, t.rowId, out.result, { at: now(), shown: out.shown });
      }
      await lift();   // r6256 M1: UNCONDITIONAL — here, before the sentence says the agent's verbs run again
      if (rec.itemId && todos && typeof todos.get === 'function') { try { const it = todos.get(rec.itemId); if (it && it.status === 'open') todos.setStatus(rec.itemId, 'done', F.HOWS.includes(how) ? how : 'done'); } catch { /* the person cleared it */ } }   // r6487 (2): resolved BY its end — whose act it was (the row's end words say it)
      const fin = F.endRecord(cur, how, { at: now() });
      const sentence = F.sentenceOf(fin);
      ended.set(rec.id, { sessionId: rec.sessionId, sentence });
      while (ended.size > 64) ended.delete(ended.keys().next().value);
      try { announce(rec.sessionId, sentence, { conversationKey: rec.conversationKey, handle: h, purpose: rec.id }); } catch { /* the conversation may be gone */ }
      say(`[window-fill] ${h}: the fill ended (${fin.how}) with ${F.typedCount(fin)} row(s) typed (purpose ${rec.id})`);
      changed(h);
      answer = { ok: true, how: fin.how, typed: F.typedCount(fin) };
      lastEnd.set(h, { ...answer, purpose: rec.id });
      return answer;
    } catch (e) {
      say(`[window-fill] ${h}: the fill's end stopped part-way — ${e && e.message} (purpose ${rec.id})`);
      return answer;
    } finally { await lift(); closing.delete(h); finish(answer); if (!fills.size) stopSweep(); }
  }
  /** The person's Done / Close on the panel — their press alone. r6326 (4): a second Done (two devices at once) is answered AS DONE:
   *  an end in progress answers when it has, an end already made answers its own words (`already: true`) — never «could not end». */
  const personEnd = async (handle, how, by = {}) => {
    if (!byTheirPress(by)) return { ok: false, code: 'not_pressed', why: NOT_PRESSED };
    const h = String(handle || '');
    const fc = fillCheck(h, by); if (fc) return fc;   // r6462: a Done pressed on another fill's panel never ends this one
    if (!openOn(h)) {
      const c = closing.get(h);
      if (c && c.done && c.purpose === by.fill) { const r = await c.done; return r && r.ok ? { ...r, already: true } : r; }
      const last = lastEnd.get(h);
      if (last && last.purpose === by.fill) { const { purpose: _p, ...said } = last; return { ...said, already: true }; }
    }
    return end(h, how === 'closed' ? 'closed' : 'done');
  };
  const windowGone = (handle) => end(handle, 'window-gone');
  const viewerClosed = (handle) => end(handle, 'closed');
  /** Is a fill open on this handle (the window engine asks — its gaps: list / attach / watch / detach). */
  const openOn = (handle) => { const rec = fills.get(String(handle || '')); return rec && F.isOpen(rec) ? { purpose: rec.id, state: rec.state } : null; };

  // r6256 (4): THE ASK ENDS WITH ITS ASKER — the sweep (and every press) reads the conversation; the card CLEARED by the person
  // (✓ / ✕ / «mark all seen» — any door but the fill's own close) ends it too
  function sweep() {
    let n = 0;
    for (const [h, rec] of [...fills]) if (F.isOpen(rec) && askerGone(rec)) { void end(h, 'asker-ended', { cut: false }); n++; }   // r6326 (1): never cuts a typing
    return n;
  }
  function ensureSweep() { if (!timer && typeof sessionLive === 'function' && Number(sweepMs) > 0) { timer = setInterval(() => { try { sweep(); } catch { /* the next tick */ } }, Number(sweepMs)); timer.unref?.(); } }
  function stopSweep() { if (timer) { clearInterval(timer); timer = null; } }
  if (todos && typeof todos.onStatus === 'function') {
    todos.onStatus((it, ev) => {
      try {
        if (!it || !it.action || it.action.type !== F.ACTION_TYPE || !ev || ev.status === 'open' || ev.by === 'agent' || F.HOWS.includes(ev.by)) return;   // r6487 (2): the engine's own end write (by its end) is no person's clearing
        for (const [h, rec] of fills) if (rec.itemId && rec.itemId === it.id) { void end(h, 'cleared'); return; }
      } catch { /* a listener never throws into the store */ }
    });
  }

  /** The ASKER's look at its own fill — `{state:'waiting'|'typing'|'ended', sentence?}`; another session's purpose is not-found.
   *  «typing» from the first press's START (r6256 (3): no length by timing) until the end has lifted the pause. */
  function statusFor(purpose, sessionId) {
    const p = String(purpose || '');
    const e = ended.get(p);
    if (e) return e.sessionId === sessionId ? { ok: true, state: 'ended', sentence: e.sentence } : null;
    for (const c of closing.values()) if (c.purpose === p) return c.sessionId === sessionId ? { ok: true, state: 'typing' } : null;
    for (const [h, rec] of fills) if (rec.id === p) return rec.sessionId === sessionId ? { ok: true, state: rec.state === 'open' || typing.has(h) ? 'typing' : 'waiting' } : null;
    return null;
  }
  /** The agent withdraws its own ask — before the person's first press only. */
  async function withdraw(purpose, sessionId) {
    for (const [h, rec] of fills) {
      if (rec.id !== String(purpose || '') || rec.sessionId !== sessionId) continue;
      // r6256 M1: the span is the PERSON's from their FIRST press, whatever the state says — only their Done (or their closing) ends it
      if (rec.state === 'open' || typing.has(h)) return { ok: false, code: 'window_paused', why: 'the user is typing into the window — the fill ends by their Done; you get one sentence then' };
      return end(h, 'withdrawn');
    }
    return { ok: false, code: 'not-found', why: 'no open fill of yours with that purpose' };
  }
  return { ask, state, edit, typeRow, end, personEnd, windowGone, viewerClosed, openOn, statusFor, withdraw, sweep, shutdown: stopSweep, _fills: fills };
}

module.exports = { create, SWEEP_MS };
