'use strict';
/**
 * CHANNELS RAW API — THE ORCHESTRATOR (B-2198, docs/design-channel-raw-api.md; the fence is PURE src/channel-api.js).
 * `POST /api/agent/channels/api` (src/agent-routes.js) hands a call here: the credential → the TIER (the engine's
 * `apiTierFor`, asked again after EVERY await — a revoke lands mid-call) → the fence → the budget (the grant's own
 * per-minute / per-day counts, then the account's vendor meter) → the bearer (the adapter's, or a storage mount's lent
 * OAuth token — D3) → the ONE fetch (`vendorFetch`: the credential's DECLARED hosts only, a redirect never followed by
 * itself — each target judged by the fence like the call, B-fc37 —, 30 s, bounded) → the answer
 * through secret-shapes' redaction and the peer-text belt → the audit ring (data/channels/<cred>/api.ndjson — never a
 * body; ONE line at each run / refuse / decide point, read back by `auditTail` as a bounded tail of THAT credential's
 * lines — the API access dialog's log) and the chat's call row (the caller's touchChannel). A write under `write-ask` and every SENSITIVE call is a
 * PROPOSAL: the frozen bytes (method, host, path, query, headers, body digest) are what the user's Approve runs.
 * The vendor facts are the credential's DECLARED row (`cred.api`: the adapter's, handed by the engine; a mount's, by
 * src/mounts.js `oauthApiRows`) — this file names no vendor (test-architecture), adding an integration never edits it.
 */
const fs = require('fs');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): channels/api-proposals.json under the store-read law
const path = require('path');
const crypto = require('crypto');
const { isUtf8 } = require('buffer');   // B-4f7e's follow (主开发 r9584 (1)): a whole body's UTF-8 test, no string built
const F = require('../channel-api.js');
const G = require('../channel-api-group.js');
const WIN = require('../channel-api-window.js');
const GM = require('../grant-model.js');   // B-96a4: a view names living Task Groups alone
const SB = require('./stored-by.js'), { namesNow, whenNames } = require('./groups-hold.js');   // row B-8e40: whose a filed call is, by what its conversation is called now
const W = require('../api-call-words.js');   // r5809: the hour's notice says the call in its own words   // r5809: the hour window's one writer and reader   // r5730 / r5731 (lane bl-proposals): one press for many — the cover's ONE judge
const { toAgentText } = require('../peer-text.js');
const HC = require('../hidden-chars.js');   // B-1e09 (r14130 M8): a card shows what runs — the vault run door's own helper
const { redactSecrets, REDACTED } = require('../secret-shapes.js');

const AUDIT_RING_BYTES = 16 * 1024 * 1024;
const TAIL_LINES = 2000;                 // the log's read window: the newest lines of the file (lane channel-api-log-blank)…
const TAIL_BYTES = 4 * 1024 * 1024;      // …read backwards from its end, never the whole 16 MB ring
const PROPOSALS_KEEP = 200;
const TOKEN_KEYS = /^(access_token|refresh_token|id_token|tenant_access_token|app_access_token|user_access_token|client_secret|authorization|password|secret)$/i;

function create({ dataDir, engine, conversations = null, streamIdleMs = null, streamHeadMs = null, streamTotalMs = null, keptIndexMax = null, getMounts = () => null, downloadPlace = null /* row B-b9e9: async ({ target, cwd, folder, file, backups }) → where a storage's download lands, or ({ places, cwd, folder }) → where a command changes something here (channel-download-place.js judge); none handed = no download is a read, and no place is known */, fetchFn = (typeof fetch === 'function' ? fetch : null), now = () => Date.now(), broadcast = () => {}, log = console, writer = null, notice = null, hourFoldMs = 5000, foldTimer = (fn, ms) => setTimeout(fn, ms) /* r5931 (j): the fold's timer, a seam (a suite ends a fold by its effect, never a sleep) */ } = {}) {   // notice: the server's notice to every client (r5809: a call under the hour is SHOWN)
  if (!dataDir) throw new Error('channel-api: dataDir is required');
  const eng = () => (typeof engine === 'function' ? engine() : engine);
  const dir = path.join(dataDir, 'channels');
  const stateFile = path.join(dir, 'api-proposals.json');
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no proposal» and
  // the agent's next proposal wrote over the file: the pending proposals (an Approve found nothing), the decided history and the
  // owner's «always allow» shapes gone. HELD: a new proposal, an Approve / Reject / Resubmit and a shape's revoke are refused by
  // name (api_unread); a write an always-allowed shape would run is ASKED, and the ask refused (the shapes are unread — never
  // «allowed» on an unread list); a read call runs as before; nothing is written over the file; it is read again off the loop.
  // THE LIFT judges every shape read back against the tiers NOW (a tier lowered while held ends it). Torn bytes are kept aside
  // once per content, then it starts empty. A REMOVER reads its silence: the cards' sync (channel-api-cards.js) drops its link
  // rows of proposals the view no longer names — while held it removes nothing (isHeldUnread); after torn bytes its drop is of
  // derived rows only (the For-you items themselves stay).
  const PROPOSALS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.proposals === undefined || (!!v.proposals && typeof v.proposals === 'object' && !Array.isArray(v.proposals))) && (v.shapes === undefined || Array.isArray(v.shapes));
  const hold = HOLD.create({
    file: stateFile, valid: PROPOSALS_SHAPE, code: 'api_unread', aside: (mark) => stateFile + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read its API proposals right now (${h.code}); it reads them again by itself every few minutes. No proposal is lost: nothing is written over them, and new API proposals and their decisions wait until it reads`,
    log: (s) => log.warn('[channel-api] ' + s),
    onLift: (v) => lifted(v),
  });
  let startRead = false;   // r5729: the start READ the record (a body file it does not name is an orphan only then)
  const state = (() => {
    let read; try { read = { text: fs.readFileSync(stateFile, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: PROPOSALS_SHAPE });
    const j = hold.start(a0) === 'data' ? a0.value : {};
    startRead = a0.state === 'data' && !hold.held();   // r5729: a record READ (its bodies' orphans judged only then)
    return { proposals: j.proposals || {}, shapes: Array.isArray(j.shapes) ? j.shapes : [], kept: j.kept && typeof j.kept === 'object' && !Array.isArray(j.kept) ? j.kept : {} };   // B-3774 (b): the kept files' index
  })();
  const heldRefusal = () => ({ ok: false, code: 'api_unread', error: hold.words() });
  const stamps = new Map();        // `${cred}|${principal id}` -> call instants (the grant's budget)
  // r14146 (the smaller points, B-1e09): THE DIRECT RUNS GOING ON NOW, each by its own stop — an access ended (by any writer) ends that
  // conversation's runs as a lock does (directAccessChanged); `card` = the Approve whose run it is (its outcome lands on that card)
  const directRuns = new Set();    // { ctx, cred, ac, card }
  const asking = new Set();        // the callers whose calls are on their way (askerKnown): `onWay`
  const mountTokens = new Map();   // mountId -> { token, until } (a refreshed access token, memory only)
  const refreshing = new Map();    // mountId -> the ONE refresh in flight (single-flight) | { failedUntil } after a refusal (paced)
  // B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): THE STORE WRITER (src/store-writer.js — its thread does the temp,
  // the write, the SYNC and the rename, off the hub's loop; ONE writer for this file). An agent's proposal, the hold's lift and the groups'
  // change signal HAND the file (the bytes made at the write); a PERSON's decision (Approve — its «running» mark before the call and its
  // outcome after —, Reject, Resubmit, a shape's revoke) also LANDS by the writer's own synchronous flush before its answer: false when it
  // is not on disk (kept in memory, written again by the writer). The cards' sync reads this file: it takes the writer's owed bytes first.
  const SW = () => writer || require('../store-writer.js').storeWriter();
  // B-574d family 4, slice S-channels (lane lg-providers, 主开发 r12116 / r12121): A PERSON's PRESS AWAITS ITS LANDING — it never holds the
  // loop for it. save() HANDS the record (an agent's proposal, the hold's lift, the groups' signal, a sweep's ending: handed only); a
  // person's press hands it through land(), which then asks the writer's durable() REPLY ROAD of every file the press names — the record
  // and, B-574d family 2, the rings of `lines` (the credentials whose audit line this press wrote: a person's decision and its line on
  // disk together, or the answer says which is not). `then({ landed, left })` ONCE, inside the writer's own settle (at the hub's stop,
  // inside the exit's flush), once each file has answered: `left` = THIS press's files not on disk (never another press's list),
  // `landed` = the record on disk (or not this press's to write: its hold names a second file — G4, r11562: the rings it named still
  // land, or are said owed). THE BOUND (R1) is the one its synchronous flush had: the writer's sync bound (a third of the stop grace),
  // or what is left of `deadline`. → a promise of the same.
  function save() {
    if (!hold.writable('an API proposal change')) return true;
    try { SW().dirty(stateFile, { name: 'api-proposals.write', makeDir: true, produce: () => JSON.stringify(state) }); } catch (e) { log.warn('[channel-api] the state write was not handed to the store writer:', e && e.message); return false; }
    return true;
  }
  function land({ deadline = null, lines = [] } = {}, then = null) {
    const rings = [...new Set(lines.map((c) => credDir(c)))];
    const writable = hold.writable('an API proposal change');
    let out = null, said = false;
    const p = new Promise((r) => { out = r; });
    const end = (left) => {
      if (said) return; said = true;
      const v = { landed: !writable || !left.includes(stateFile), written: writable && !left.includes(stateFile), left };   // r12387: `written` — the record itself on disk (a store that refuses its write without being held writes nothing: never «landed» for the Approve's mark)
      out(v);
      if (then) { try { then(v); } catch (e) { try { log.warn(`[channel-api] a press's answer could not be sent (${(e && e.message) || e})`); } catch { } } }
    };
    if (writable) { try { SW().dirty(stateFile, { name: 'api-proposals.write', makeDir: true, produce: () => JSON.stringify(state) }); } catch (e) { log.warn('[channel-api] the state write was not handed to the store writer:', e && e.message); end([stateFile, ...rings]); return p; } }
    const files = writable ? [stateFile, ...rings] : rings;
    const W = SW();
    if (!files.length) { end([]); return p; }   // nothing of this press's to land (its hold names a second file, no ring)
    if (typeof W.durable !== 'function') { end(files.slice()); return p; }   // r12122 (2): «LANDED» IS NEVER A DEFAULT — a writer with no reply road asked nothing: NOT landed (an Approve runs nothing)
    let bound = null;
    try { bound = deadline != null ? deadline - W.flushDeadline(0) : W.flushDeadline() - W.flushDeadline(0); } catch { bound = null; }
    if (deadline != null && Number.isFinite(bound) && bound <= 0) { end(files.slice()); return p; }   // a deadline already spent: nothing asked, every file left (the synchronous flush's own answer)
    const left = [];
    let n = files.length;
    for (const f of files) {
      let answered = false;
      const one = (ok) => { if (answered) return; answered = true; if (ok !== true) left.push(f); if (--n === 0) end(left); };
      // the answer road first (inside the writer's settle — at the stop, inside the exit's flush); its promise too (a writer that answers
      // only by its promise: whichever comes first, once); a durable() that threw: not on disk
      try { const pr = W.durable(f, { ...(Number.isFinite(bound) && bound > 0 ? { timeoutMs: bound } : {}), answer: one }); if (pr && typeof pr.then === 'function') pr.then(one, () => one(false)); } catch { one(false); }
    }
    return p;
  }
  // r12388 (1) (主开发's class hunt, wf_ac277fdc-d40): A PERSON's DECISION IS TOLD ONLY AFTER IT HAS LANDED. A Reject, «Deny these n» and a
  // refusal the Approve says mark the card in memory, then await its landing; until that landing has answered, every READER — the agent's
  // wait (proposalFor), the owner's view the cards draw from (their collect, their sync: no For-you item resolved, no receipt) — reads the
  // card as it stood BEFORE the press. The presses' own checks read the card as marked (a second press still meets «not pending»: one
  // decision). Landed: each reader reads the decision once. Not on disk: the decision stays in memory and is written again; its readers
  // are told once a later landing carries it (the writer's durable(), behind it). At the stop: none is told (the next start reads the disk).
  const landingView = new Map();   // proposal id → { status, decidedAt, decidedBy, reason } as before the press
  const beforeOf = (p) => ({ status: p.status, decidedAt: p.decidedAt, decidedBy: p.decidedBy, reason: p.reason });
  const shownOf = (p) => (p && landingView.has(p.id) ? { ...p, ...landingView.get(p.id) } : p);
  const holdViews = (pairs) => { for (const [id, b] of pairs) if (b && !landingView.has(id)) landingView.set(id, b); };
  /** its readers read the decision from here on, so its hour in the owner's list counts from here (row B-46db, F.ownerListed) */
  const viewsGo = (ids) => { for (const id of ids) { landingView.delete(id); const p = state.proposals[id]; if (p && p.endedAt) p.endedAt = now(); } };
  function releaseViews(ids, landed) {
    if (landed) { viewsGo(ids); return; }
    const W = SW();
    if (stopping() || typeof W.durable !== 'function') return;
    // r12488: guarded as land()'s own ask is — a durable() that threw reads «not on disk» (never a press rejected after its landing,
    // never a throw out of the one-second timer)
    let asked = false;
    try { asked = W.durable(stateFile); } catch { asked = false; }
    Promise.resolve(asked).then((ok) => {
      if (ok === true) { viewsGo(ids); try { notifyOwner(ids); } catch { } return; }
      if (!stopping()) { const t = setTimeout(() => releaseViews(ids, false), 1000); if (t.unref) t.unref(); }
    }, () => { });
  }
  /** the hub's stop has begun (the writer's exit): a step that must follow a landing is not begun any more */
  const stopping = () => { try { const W = SW(); return typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null; } catch { return false; } };
  /** the answer's words when a line in the API log is not on disk yet — its journal keeps it for the writer. The follow, G9 (主开发
   *  r11562): EACH CASE ITS OWN TRUE SENTENCE (`what`: it ran, the access was changed, the hour was opened, …) — the code is one */
  const owedOf = (what) => Object.freeze({ logOwed: 'api_log_owed', logOwedWhy: `${what} — its line in the API log is not on disk yet (the storage did not write it in time); it is kept and the store writer writes it` });
  const LOG_OWED = owedOf('it ran');   // a write that reached the vendor (or may have), an approved card's run
  const linesLeft = (left, creds) => creds.some((c) => left.includes(credDir(c)));   // S-channels: by THIS press's own `left`
  // r5729 (lane hub-loop-stalls, the owner's incident — measured by the coordinator on real data): A PERSON's PRESS WRITES A RECORD WHOSE
  // SIZE DOES NOT GROW WITH THE BODIES WAITING. The release kept every frozen body (an upload: up to 1 MiB, base64) INSIDE this file, so
  // every save rewrote megabytes — a press's by the writer's synchronous flush (r5041), on storage that may be slow. A body is now the
  // proposal's OWN FILE (channels/api-bodies/<id>.body, mode 0600): written ONCE, off the loop (its temp, the bytes, the sync, the
  // rename), before the record names it; re-read at the send and checked against the approved digest byte for byte (F.thaw); removed
  // with its proposal. An older record with a body inside still reads, and its body moves to its file once, off the loop (the digest
  // unchanged: a card already drawn stays the card). The press stays durable before it answers (r5041), its record now small
  const bodyDir = path.join(dir, 'api-bodies');
  const bodyPath = (name) => path.join(bodyDir, path.basename(String(name || '')));
  const filing = new Set();   // ids whose body is being written (never an orphan)
  async function keepBody(id, buf) {
    const name = `${id}.body`, file = bodyPath(name), tmp = `${file}.${process.pid}.tmp`;
    try {
      await fs.promises.mkdir(bodyDir, { recursive: true, mode: 0o700 });
      await fs.promises.unlink(tmp).catch(() => {});
      const fh = await fs.promises.open(tmp, 'wx', 0o600);
      let failed = null;
      try { await fh.writeFile(buf); await fh.sync(); } catch (e) { failed = e; }
      try { await fh.close(); } catch (e) { if (!failed) failed = e; }
      if (failed) throw failed;
      await fs.promises.rename(tmp, file);
      return name;
    } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); log.warn(`[channel-api] a proposal's body could not be kept (${(e && e.code) || (e && e.message) || e})`); return null; }
  }
  /** r5733: A PROPOSAL's BODY, BY ITS PROPOSAL — the absolute path of its own file (byte for byte what is sent), or null (an older record
   *  whose body is still inside it, not moved yet; no body). Kept until its proposal leaves the record (PROPOSALS_KEEP: the oldest
   *  beyond the 200 newest that ended over an hour ago go, their files with them). A later reader (lane bl-proposals: the picture, a form's parts) reads it here */
  const bodyFileOf = (id) => { const p = state.proposals[String(id || '')]; return p && p.frozen && p.frozen.bodyFile ? bodyPath(p.frozen.bodyFile) : null; };
  // r5729 (its readers' should): only a MISSING file is «not on disk» (the card ends); any other error of the read (EIO, EMFILE, a slow
  // mount) refuses the press BY NAME and leaves the card pending — a passing error never uses up a person's card
  const readBody = async (name) => { try { return { buf: await fs.promises.readFile(bodyPath(name)) }; } catch (e) { return e && e.code === 'ENOENT' ? { buf: null } : { buf: null, error: (e && e.code) || 'unreadable' }; } };
  const bodyUnread = (code, what) => ({ ok: false, code: 'api_body_unread', status: 503, error: `the request's body could not be read right now (${code}) — nothing ran; ${what}` });
  const dropBodies = (names) => { for (const n of names) if (n) fs.promises.unlink(bodyPath(n)).catch(() => {}); };
  /** r5789 must 1 (lane bl-proposals): a multipart body's PARTS, made in the same pass (F.bodyPartsOf — each text field marked as the
   *  shown text is, a picture by its byte range in the body file); none for any other body */
  const partsFacts = (headers, buf) => { const P = F.bodyPartsOf(headers, buf); return P ? { parts: { more: P.more, parts: P.parts.map((x) => (x.text != null ? { ...x, text: HC.revealHidden(x.text, F.BODY_MARKS) } : x)) } } : {}; };
  /** row B-46db: the shown START of a text body and how much of it that is (`cut`: 0 = the whole). A PERSON's: a character that is not drawn
   *  stands as its code, where the agents' belt takes it out with no word; an agent's own view is belted where it is made (proposalView) */
  const startFacts = (kind, prefix, bytes) => { if (kind) return { shown: null, cut: 0 }; const s = F.shownStartOf(prefix(), bytes); return { shown: s.text, cut: s.cut }; };
  /** …of facts a version before kept (no `cut`): their text went through the agents' belt, which may have changed it with no word ⇒ never
   *  said to be the whole: its length is told, and the fold holds the bytes themselves; a form's text field the same (partOf) */
  const cutOf = (bf) => (bf.cut !== undefined ? bf.cut : bf.shown != null ? bf.shown.length || 1 : 0);   // (0 would say the whole stands there)
  const partOf = (bf, x) => (bf.cut === undefined && x.text != null && x.size > 0 ? { ...x, cut: true, m: x.text.length } : x);
  /** the facts a card draws of a body, made ONCE from its bytes at its filing (or its move): size, kind, the shown text, the sha256;
   *  `signs`: some bytes of a text body are no text, so what is drawn is not every byte of it (row B-46db) */
  const rawFacts = (headers, buf) => { const kind = F.bodyKindOf(headers); return { bytes: buf.length, kind, ...startFacts(kind, () => buf.subarray(0, F.SHOWN_PREFIX_BYTES), buf.length), ...(kind || isUtf8(buf) ? {} : { signs: true }), sha256: crypto.createHash('sha256').update(buf).digest('hex'), ...partsFacts(headers, buf) }; };
  const notOnDisk = (what) => ({ ok: false, code: 'not-durable', status: 503, notOnDisk: true, error: `${what}, but data/channels/api-proposals.json is not on disk yet (the storage did not write it) — it is kept and written again` });
  const credDir = (cred) => path.join(dir, String(cred).replace(/[^A-Za-z0-9._-]/g, '_'), 'api.ndjson');
  /** WHOSE A KEPT «ALWAYS ALLOW» IS (row B-0b74, 主开发 r18092): the conversation's it was said to, by the time it was said. The rule of a call that waits (askersNow, below), asked as it is used: it goes on with that
   *  conversation under each later id, and an earlier id, opened again, has what was said to it since. While the list of those changes cannot be read (the call is refused, `owner_unread`: nobody can be asked then), or where it does not show whose a word is (the person
   *  is asked), it is nobody's. A copy that waits for its own conversation, and a terminal that is nobody just now, ask under their page's name (`copyWaits`, `nobody`: src/agent-routes.js channelPrincipal), and what was said under that name was said to the conversation the page had before: they have none. Nor has an approved call of which nobody can say whose it is (`askerUnsaid`: askerCtx). `at`: when the caller came in, for its id is the one it had then */
  const saidTo = (s) => { const pk = String(s.principal), i = pk.indexOf(':'); return { kind: pk.slice(0, i), id: pk.slice(i + 1), at: s.known || s.at }; };   // (`known`: since when it goes by that id, where it was said under a page's name: askerKnown)
  const holdersNow = (list) => { const who = SB.doersNow(namesNow, list.map(saidTo)); return new Map(list.map((s, i) => [s, who[i]])); };   // (all in one ask)
  const underNow = (s, who) => ({ ...s, principal: `${saidTo(s).kind}:${who.id}` });   // …the word under the id its conversation has now
  const wordsFor = (ctx, cred, at) => { settleWords(); const list = ctx.copyWaits === true || ctx.nobody === true || ctx.askerUnsaid === true ? [] : state.shapes.filter((s) => s.cred === cred && !s.revoked && saidTo(s).kind === ctx.kind); return { list, ...(list.length ? SB.doneBy(namesNow, String(ctx.id), at, list, saidTo) : { own: [], unread: false }) }; };
  /** WHAT HAPPENS TO A WORD WHILE NOBODY CAN SAY WHOSE IT IS (the list not read, or not known yet at a start) is noted on it and judged by that list as soon as it reads (settleWords): `owes` = [{ id, at }], the conversation
   *  that was called `id` at `at` was found without the access, or had it taken away: if the word is that one's, it ends, though the access was given back since. No `id`: a Task Group's access, or every agent's, was
   *  taken; whom it reached under a later id is not known then, so a word whose conversation had moved by `at` ends (one that had not was judged by the id it had): each such time is kept, for it may have moved between two. `revoked`: the person's Revoke, which ends each record of the word; it stays,
   *  shown to nobody and of no effect (for an older hub too: `keptHeld`), until its other half can be found */
  const owe = (s, id, at, each = false) => { if (s.revoked || (s.owes || []).some((o) => o.id === id && (!each || o.at === at))) return; s.owes = [...(s.owes || []), { id, at }]; save(); };
  /** …found by a look at who has access now, under the id the word was said to: that is whoever is called so BEHIND every change the hub has written by then. A change takes the access along in its own millisecond, in which the
   *  old id is still the conversation that has just left it; dated so, a word would end because its access went on with it */
  const oweNow = (s, id = null) => owe(s, id || saidTo(s).id, now() + 1);
  function settleWords() {
    const n = state.shapes.length; if (!state.shapes.some((s) => s.owes || s.revoked)) return;
    const notes = state.shapes.flatMap((s) => (s.owes || []).map((o) => ({ o, id: o.id || saidTo(s).id, at: o.at }))), who = SB.doersNow(namesNow, [...state.shapes.map(saidTo), ...notes]); if (who.some((w) => w.unread)) return;
    const holder = new Map(state.shapes.map((s, i) => [s, who[i]])), then = new Map(notes.map((x, i) => [x.o, who[n + i]])), over = new Map();
    for (const s of state.shapes) if (s.revoked) { const w = holder.get(s); for (const x of [w, ...(w.may || []).map((id) => ({ id }))]) { const k = wordKey(s, x); over.set(k, Math.max(over.get(k) || 0, s.revoked)); } }   // (not shown: whoever it may be)
    const lost = (s, w) => !!w.id && (s.owes || []).some((o) => { const t = then.get(o); return o.id ? t.id === w.id || (t.may || []).includes(w.id) : t.id !== w.id; });
    state.shapes = state.shapes.filter((s) => { const w = holder.get(s), k = wordKey(s, w), ends = !!s.revoked || (over.has(k) && (Number(s.at) || 0) <= over.get(k)) || lost(s, w); delete s.owes; return !ends; });
    save(); if (state.shapes.length !== n) notifyOwner([]);
  }
  /** The call shapes this principal's cards made always-allowed on one credential (the verdict's `shapes`). */
  // a shape KEPT only because its principal's groups were unknown (`keptHeld`) never auto-allows — held or not (the delta reads: a
  // re-widen while held, or after, would run calls with no ask); the store's read drops it (below); the agent asks again
  const shapesOf = (ctx, cred, at) => wordsFor(ctx, cred, at).own.filter((s) => s.keptHeld !== true).map((s) => s.shape);

  /** THE AUDIT RING — one line per call (and per decision), the 16 MB ring rolled once (the exit-run precedent).
   *  B-574d family 2 (lane card-door-in-chat, 主开发 r11417 / r11418) — NO FILE CALL ON THE LOOP: the line is handed to its
   *  credential's JOURNAL (the tree's one appender, src/device-audit.js journal, row B-48a4: the store writer's thread appends it,
   *  in order, one in flight; the ring rolled THERE, before the append, to `api.1.ndjson`), stamped with its OWN id (the tail judges
   *  each record once). WHEN IT IS ON DISK: a call that WRITES at the vendor — and the run of an approved card — answers only once its
   *  line has landed (the call's road waits, bounded; a person's press lands it in its own flush); a read and a refusal ride the
   *  writer's pace — a hard kill (SIGKILL, an OOM kill) may lose those lines, and a WRITE's line too in the window between its
   *  vendor's reply and its landing (its agent then has no answer either; the release's window was the body's read before its
   *  page-cache append — the follow's (4), the kb says both windows). → the ring's file */
  const journaled = new Set();   // the ring files this hub handed a line to (only their journals have a pending part to lend)
  const LANDING_FLOOR_MS = 2000;   // G6: the least a write's landing is given after its vendor's reply
  // the follow, G5 (主开发 r11562): `keep` — a line this file ANSWERS for (a write the vendor ran or may have, a person's press)
  // outlives the pace's lines under the journal's bound; `id` — the line's own id, when its caller keeps it (G2: an approved run's)
  function audit(cred, line, { keep = false, id = null } = {}) {
    const f = credDir(cred);
    journaled.add(f);
    const lid = id || crypto.randomBytes(6).toString('hex');
    try { auditJournal(f).append(JSON.stringify({ ...line, id: lid }) + '\n', { id: lid, keep }); }
    catch (e) { log.warn('[channel-api] an audit line was not queued:', e && e.message); }
    return f;
  }
  const rolledOf = (f) => f.replace(/\.ndjson$/, '.1.ndjson');   // the ring's rolled file: the release's name
  /** a ring file's ONE journal (kept for the hub's life), handed to the store writer under its timed-sync row's name
   *  (src/timed-sync.js 'channel-api-audit.write'); required here, as the other journals' owners require it */
  function auditJournal(f) {
    // G7 (主开发 r11562): ONE ROLLED FILE — the writer rolls the ring to the RELEASE's own name (api.1.ndjson), so every reader (an
    // older hub after a downgrade too) reads the one rolled file and nothing of a person's log is left beside it
    return require('../device-audit.js').journal({ file: f, bound: AUDIT_RING_BYTES, rollTo: rolledOf(f), ask: (o) => SW().dirty(f, { name: 'channel-api-audit.write', ...o }), durable: () => SW().durable(f), log: (m) => log.warn(m) });
  }
  /** 主开发 r11418: A CALL THAT WRITES AT THE VENDOR IS NEVER MISSING FROM THE PERSON's LOG — its line ON DISK before its answer,
   *  awaited on the call's own road (never the loop), bounded by the call's own deadline (F.TIMEOUT_MS): true = landed; false = OWED
   *  (the journal keeps it for the writer; the answer says so by name) */
  // G6 (主开发 r11562): THE BOUND IS THE CALL's OWN — what is LEFT of the call's deadline (`until`, a wall-clock instant: the call's
  // start + F.TIMEOUT_MS), never under LANDING_FLOOR_MS (an answer that came at the very end still gives its landing that chance);
  // with no `until` (a person's tier change) the whole F.TIMEOUT_MS
  async function lineLanded(f, { until = null } = {}) {
    let timer = null;
    const ms = until != null ? Math.max(LANDING_FLOOR_MS, until - Date.now()) : F.TIMEOUT_MS;
    const bound = new Promise((resolve) => { timer = setTimeout(() => resolve(false), ms); if (timer.unref) timer.unref(); });
    try { return await Promise.race([auditJournal(f).whenWritten().catch(() => false), bound]); } finally { clearTimeout(timer); }
  }
  /** every line of `cred` handed so far ON DISK NOW — a reader of the FILE itself (a suite), as exit-proxy's auditWritten */
  const auditWritten = (cred) => auditJournal(credDir(String(cred))).whenWritten();
  /** G5 (主开发 r11562): the lines of `cred`'s ring its journal DROPPED since the hub started (its bound, a storage that did not answer)
   *  → {total, lastAt} — the person's log says it where it is read (as a machine's Commands and Activity lists say theirs) */
  const auditLost = (cred) => { const f = credDir(String(cred)); return journaled.has(f) ? auditJournal(f).lost() : { total: 0, lastAt: null }; };
  /** The newest ≤ TAIL_LINES lines of one ring file, read backwards from its end (≤ TAIL_BYTES) — `whole` = the file's
   *  start was reached (a cut first line is dropped, never half-parsed). */
  function tailRows(f) {
    let fd;
    try { fd = fs.openSync(f, 'r'); } catch { return { rows: [], whole: true }; }
    try {
      const size = fs.fstatSync(fd).size, chunks = [];
      let pos = size, nl = 0;
      while (pos > 0 && size - pos < TAIL_BYTES && nl <= TAIL_LINES) {
        const len = Math.min(64 * 1024, pos, TAIL_BYTES - (size - pos));
        pos -= len;
        const b = Buffer.alloc(len);
        fs.readSync(fd, b, 0, len, pos);
        for (let i = 0; i < len; i++) if (b[i] === 10) nl++;
        chunks.unshift(b);
      }
      let text = Buffer.concat(chunks).toString('utf8');
      if (pos > 0) text = text.slice(text.indexOf('\n') + 1);
      return { rows: text.split('\n').filter(Boolean).slice(-TAIL_LINES).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean), whole: pos === 0 };
    } catch { return { rows: [], whole: true }; } finally { try { fs.closeSync(fd); } catch {} }
  }
  /** THE API LOG the dialog and `api log` read: the last n lines OF THIS credential (PURE `logTail` — never another
   *  credential's), from a bounded tail of its ring; a ring rolled a moment ago lends its newest lines (`.1`). */
  function auditTail(cred, { n = 50, principal = null } = {}) {
    const f = credDir(cred);
    const live = tailRows(f);
    // G7: the ring's ONE rolled file, the release's name — rolled there by the store writer's thread (rollTo), as the release rolled it
    const rolled = () => tailRows(rolledOf(f));
    const rows = live.whole && live.rows.length < TAIL_LINES ? [...rolled().rows.slice(live.rows.length - TAIL_LINES), ...live.rows] : live.rows;
    // B-574d family 2: the journal's lines not known on disk yet are the NEWEST — judged after the file's, each record ONCE by its id
    // (a line that landed whose answer is not back, a roll between two reads)
    const seen = new Set(rows.map((r) => r && r.id).filter(Boolean));
    const queued = (journaled.has(f) ? auditJournal(f).pending() : []).map((t) => { try { return JSON.parse(t); } catch { return null; } }).filter((r) => r && !(r.id && seen.has(r.id)));
    return F.logTail([...rows, ...queued], { cred: String(cred), n, principal });
  }

  /** The storage mounts' lent credentials: one `[vendor, row]` per vendor whose raw-API row the mounts DECLARE. */
  const mountRows = () => { const m = getMounts(); const rows = m && typeof m.oauthApiRows === 'function' ? m.oauthApiRows() : null; return m && typeof m.oauthClientsFor === 'function' && rows ? Object.entries(rows) : []; };
  const mountLent = () => mountRows().flatMap(([vendor, row]) => getMounts().oauthClientsFor(vendor).map((x) => ({ x, vendor, row })));
  /** A credential id → its kind + declared row + bearer + meter. A Channels account id (the engine hands its adapter's
   *  row), or `mount:<id>` (a storage mount's lent client — D3; its row is the mounts' declaration). */
  /** B-1e09 (主开发 r14128): the storages an agent may use DIRECTLY (rclone over the storage's own remote) — every top-level record
   *  rclone runs, key-less: {mountId, name, type, backend (a custom one's rclone kind), paced, oneAtATime} */
  const directStorages = () => { const m = getMounts(); try { const l = m && typeof m.directStorages === 'function' ? m.directStorages() : null; return Array.isArray(l) ? l : []; } catch { return []; } };   // no mounts here (a world without them): none, never a throw
  // a storage credential's source word — its own line (test-mount-argv ⑫ reads a 'mount' cell beside a word spelling rclone as a hand-built argv)
  const MOUNT_SOURCE = 'mount';
  const directOf = (id) => directStorages().find((s) => `mount:${s.mountId}` === id) || null;
  /** the rclone road a storage credential carries (the remote's name every child knows it by; the flags of its pace) */
  const rcloneRoad = (d) => (d ? { rclone: { name: 'VS', ...(d.backend ? { kind: d.backend } : {}) }, paced: d.paced || [], oneAtATime: !!d.oneAtATime } : {});
  function credentialOf(cred) {
    const id = String(cred || '');
    if (id.startsWith('mount:')) {
      const lent = mountLent().find(({ x }) => `mount:${x.mountId}` === id);
      const direct = directOf(id);
      if (!lent && !direct) return null;
      if (lent) {
        const { x, vendor, row } = lent;
        return { id, kind: `mount-${vendor}`, api: row, label: x.name || x.mountId, source: MOUNT_SOURCE, bearer: () => mountBearer(x.mountId, vendor, row), gate: () => null, charge: () => {}, rateLimited: () => {}, ...rcloneRoad(direct) };
      }
      // B-1e09: a storage with no declared API row — its ONE road is rclone (no bearer, no vendor row: an http call is refused as for any)
      return { id, kind: 'mount-rclone', api: null, label: direct.name, source: MOUNT_SOURCE, mountId: direct.mountId, bearer: () => null, gate: () => null, charge: () => {}, rateLimited: () => {}, ...rcloneRoad(direct) };
    }
    const e = eng();
    return e && typeof e.apiCredential === 'function' ? e.apiCredential(id) : null;
  }
  function allCreds() {
    const e = eng();
    const out = (e && typeof e.apiAccounts === 'function' ? e.apiAccounts() : []).map((a) => ({ id: a.id, kind: a.kind, label: a.label, source: 'channels' }));
    const direct = new Map(directStorages().map((d) => [`mount:${d.mountId}`, d]));
    for (const { x, vendor } of mountLent()) out.push({ id: `mount:${x.mountId}`, kind: `mount-${vendor}`, label: x.name || x.mountId, source: MOUNT_SOURCE, roads: direct.has(`mount:${x.mountId}`) ? ['http', 'rclone'] : ['http'] });
    for (const [id, d] of direct) if (!out.some((c) => c.id === id)) out.push({ id, kind: 'mount-rclone', label: d.name, source: MOUNT_SOURCE, roads: ['rclone'] });   // B-1e09
    return out;
  }
  /** B-1e09: a storage's remote AS RCLONE NAMES IT (decrypted at the ask: null while the vault is locked) — the agent writes its paths with it */
  const remoteOf = (cred) => { const m = getMounts(); const id = String(cred || '').replace(/^mount:/, ''); try { return m && typeof m.directRemote === 'function' ? m.directRemote(id) : null; } catch { return null; } };
  /** THE TIER, now. Every agent answer asks it first and again after every await. */
  const tierNow = (ctx, cred) => { const e = eng(); return e && typeof e.apiTierFor === 'function' ? e.apiTierFor(ctx, cred) : { tier: 'none', perDay: null }; };
  const NOT_GRANTED = () => ({ ok: false, code: 'api_not_granted', error: 'this conversation has no API access to that credential (or there is no such credential) — `vibespace-channels api creds` lists yours; the user grants more in Channels → the account → API access…' });
  // B-a64a's third part (lane lg-providers, 主开发 r9196 / r9269): WHILE TASK GROUPS ARE HELD UNREAD a call that reads no tier is refused BY
  // NAME (src/channel-api.js groupsUnreadNow) — the SAME for any credential id (no oracle while the membership cannot be read), never the
  // revoke's word; past GROUPS_UNREAD_BOUND_MS of ONE conversation's unread spell, its own closed code (groupsUnreadBound) that tells an
  // agent to stop trying. Nothing is loosened: every such act was refused at once before, and still is. The clock is read at calls only,
  // in memory (no timer; a hub start carries none); the store's read ends every spell (offShapeLift below)
  const groupsHeldNow = () => require('./groups-hold.js').held();
  // row B-96a4: a row that would give more waits on what this conversation's groups are: one group's folder (`reading`), or a running
  // conversation's list that could not be read at this ask (`unread`); `waits` = the tier that row would give
  const waitsOn = (t) => !!(t && t.unknown === true && t.waits && (t.reading || t.unread));
  // …and a tier that lets a standing approval stand: it holds one now, or cannot be told; where it waits on one group's folder, only if the
  // row that waits would hold one (a row lowered to Read ends it, whatever that folder says)
  const mayStand = (t, keep = ['write-ask', 'write-auto', 'write-all']) => keep.includes(t.tier) || (t.unknown === true && (!t.reading || keep.includes(t.waits)));
  const anyRowWaits = (ctx) => { const own = tierNow(ctx, ''); if (!own.reading && !own.unread) return false; const e = eng(); return [...new Set((e && typeof e.apiJudged === 'function' ? e.apiJudged() : e && typeof e.apiGrants === 'function' ? e.apiGrants() : []).map((g) => g && g.scope && g.scope.id).filter(Boolean))].some((c) => waitsOn(tierNow(ctx, c))); };
  const unreadSince = new Map();   // conversation id → the first call of its unread spell that read no tier (at most 5000; the oldest leave)
  // `ran` (r9318 (1)): the tier asked AGAIN after the vendor answered — the same code, the words of a call that DID reach the vendor
  const noTier = (ctx, { ran = false } = {}) => {
    const k = String((ctx && ctx.id) || '');
    // row B-96a4: a group that may be ITS OWN still being read is an unread spell too, once a row of ANY credential waits on that folder: then the same
    // answer for any id (its clock is this conversation's alone). No row waits on it ⇒ it is judged as if the group were not there: not granted
    if (!groupsHeldNow() && !anyRowWaits(ctx)) { unreadSince.delete(k); const no = NOT_GRANTED(); return ctx && ctx.forkOf ? { ...no, error: `${no.error}; ${GM.COPY_WORDS.either}` } : no; }   // row B-f7b2: the same words for any credential id, so both reasons in one
    if (!unreadSince.has(k)) { if (unreadSince.size >= 5000) unreadSince.delete(unreadSince.keys().next().value); unreadSince.set(k, now()); }
    const r = now() - unreadSince.get(k) >= F.GROUPS_UNREAD_BOUND_MS ? F.groupsUnreadBound() : F.groupsUnreadNow();
    return ran ? { ...r, error: F.GROUPS_UNREAD_WITHHELD, withheld: true } : r;
  };
  // row B-f7b2: A COPY THAT WAITS READS AS ITS GROUPS AND EVERYONE MAY; a call that needs the user's word files nothing, for its card and its receipt would go by a name it is about to lose. (One that waits for nothing, a terminal on a paired machine, keeps its page's name: its card stands under its window)
  const COPY_WAITS = Object.freeze({ ok: false, code: 'fork_pending', error: 'this call needs the user\'s approval, and this conversation is a copy: until this copy\'s own conversation is known nothing is filed for it. Nothing was sent. It becomes known by itself: try again in a moment' });
  // B-a64a's follow (主开发 r9318 (2)): A SHAPE NEVER OUTLIVES A NOT-MEMBER READ, a stopped conversation included. The store read's prune
  // judges a conversation that is not running by the groups RECORDED on its shape, so a removal while it was stopped is not seen there;
  // its OWN call is: a KNOWN tier below Read + write (the store read, nothing unknown) on a credential a Task Group row decides ends ITS
  // shapes on that credential, saved and pushed as the prune does. Left (the kb says it): a conversation re-added before it ever calls again
  const endOwnShapes = (ctx, cred, tr) => {
    if (groupsHeldNow() || hold.held() || !tr || mayStand(tr) || (ctx && ctx.groupsUnreadable === true)) return;
    if (!groupDecides(cred)) return;
    const w = wordsFor(ctx, cred, now()); if (w.unread) for (const s of w.list) oweNow(s, String(ctx.id));   // row B-0b74: judged once the list reads
    if (!w.own.length) return;
    state.shapes = state.shapes.filter((s) => !w.own.includes(s)); save(); notifyOwner([]);
  };

  /** A mount's bearer: the stored access token while fresh, else ONE refresh with the mount's own client at the row's
   *  declared token endpoint (`refresh`). */
  async function mountBearer(mountId, vendor, row) {
    const c = mountTokens.get(mountId);
    if (c && c.until > now() + 60e3) return c.token;
    const m = getMounts();
    if (!m || typeof m.oauthTokenOf !== 'function') throw Object.assign(new Error('storage mounts are not available'), { code: 'api_cred_expired' });
    const t = m.oauthTokenOf(mountId, { vendor });
    const exp = Date.parse(t.token.expiry || '') || 0;
    if (t.token.access_token && exp > now() + 60e3) { mountTokens.set(mountId, { token: t.token.access_token, until: exp }); return t.token.access_token; }
    if (!t.token.refresh_token) throw Object.assign(new Error('the mount\'s token expired and holds no refresh token — sign the mount in again'), { code: 'api_cred_expired' });
    // ONE refresh per mount at a time, and none for a minute after a refused one — an agent never drives the token endpoint (verify r1 M4)
    const fl = refreshing.get(mountId);
    if (fl && fl.then) return fl;
    if (fl && fl.failedUntil > now()) throw Object.assign(new Error('the mount\'s token could not be refreshed a moment ago — the user re-authorizes the mount'), { code: 'api_cred_expired' });
    const p = refreshMount(mountId, t, row).then((tok) => { refreshing.delete(mountId); return tok; }, (e) => { refreshing.set(mountId, { failedUntil: now() + 60e3 }); throw e; });
    refreshing.set(mountId, p);
    return p;
  }
  async function refreshMount(mountId, t, row) {
    if (!row || !row.refresh) throw Object.assign(new Error('the mount\'s token expired and its row declares no token endpoint — sign the mount in again'), { code: 'api_cred_expired' });
    const body = new URLSearchParams({ client_id: t.clientId, client_secret: t.clientSecret, refresh_token: t.token.refresh_token, grant_type: 'refresh_token' }).toString();
    const r = await vendorFetch(row.refresh, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body }, { hosts: [], refresh: row.refresh });
    let j = null; try { j = JSON.parse(Buffer.from(await r.arrayBuffer()).toString('utf8')); } catch {}
    if (!r.ok || !j || !j.access_token) throw Object.assign(new Error(`the mount's token could not be refreshed (HTTP ${r.status}) — the user re-authorizes the mount`), { code: 'api_cred_expired' });
    mountTokens.set(mountId, { token: String(j.access_token), until: now() + Number(j.expires_in || 3600) * 1000 });
    return String(j.access_token);
  }

  /** THE ONE FETCH SITE (test-vendor-whitelist §14): https to a host the credential's DECLARED row names (`row.hosts`, or
   *  its `refresh` endpoint for a mount's token), `redirect: 'manual'` (a Location is judged by the fence, never followed
   *  blind), 30 s. */
  function vendorFetch(url, init, row, signal = null) {
    const u = new URL(url);
    const hosts = new Set([...((row && row.hosts) || []), ...(row && row.refresh ? [new URL(row.refresh).host] : [])]);
    if (u.protocol !== 'https:' || !hosts.has(u.host)) throw Object.assign(new Error(`${u.host} is not a vendor API host`), { code: 'api_host_refused' });
    if (!fetchFn) throw Object.assign(new Error('no fetch on this server'), { code: 'api_unavailable' });
    return fetchFn(url, { ...init, redirect: 'manual', signal: signal || AbortSignal.timeout(F.TIMEOUT_MS) });   // B-3774 (b): a streamed read's own signal (its head within 30 s, then its idle bound)
  }
  async function readBounded(res) {
    const chunks = []; let n = 0; let truncated = false;
    if (res.body && typeof res.body.getReader === 'function') {
      const rd = res.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > F.RESPONSE_MAX) { truncated = true; chunks.push(Buffer.from(value).subarray(0, value.length - (n - F.RESPONSE_MAX))); try { await rd.cancel(); } catch {} break; } chunks.push(Buffer.from(value)); }
    } else chunks.push(Buffer.from(await res.arrayBuffer()));
    const b = F.boundResponse(Buffer.concat(chunks));
    return { body: b.body, bytes: truncated ? Math.max(n, b.bytes) : b.bytes, truncated: truncated || b.truncated };
  }

  /** THE ANSWER'S BELT: token-named keys REDACTED, every string through secret-shapes then the peer-text belt. */
  function beltValue(v, depth = 0) {
    if (typeof v === 'string') return toAgentText(redactSecrets(v).text, { max: Math.max(1, v.length) });
    if (!v || typeof v !== 'object' || depth > 64) return v;
    if (Array.isArray(v)) return v.map((x) => beltValue(x, depth + 1));
    const o = {};
    for (const [k, x] of Object.entries(v)) o[toAgentText(k, { kind: 'line', max: 200 })] = TOKEN_KEYS.test(k) && typeof x === 'string' ? REDACTED : beltValue(x, depth + 1);
    return o;
  }
  /** B-4f7e (主开发 r9509; feedback fb-071e2c0565: a spreadsheet saved with --out was written broken): THE BYTES A VENDOR SENT ARE NEVER
   *  CHANGED ON THEIR WAY TO A FILE. An answer is TEXT by its media type's own structure only — the type before any «;», lower-cased:
   *  text/*, a subtype json or ending +json, xml or ending +xml, javascript, x-www-form-urlencoded (no type at all reads as text, as
   *  before) — never by a substring of the whole string (every Office Open XML type holds the letters «xml»: xlsx, docx and pptx were
   *  decoded as text and written back broken). A body judged text whose bytes are not valid UTF-8 is handed as BYTES, never decoded
   *  with losses (only a tail cut by the answer's own bound may end inside a character). */
  // B-4f7e's follow (主开发 r9584 (2)): THE BELT's REACH — subtypes text by long use that the structural rule does not name, kept text by
  // a CLOSED list (the kb's, kb-features beside the door): never by letting the UTF-8 test decide an unknown type (a small binary that
  // happens to be valid text would be changed on its way to a file)
  const TEXT_SUBTYPES = new Set(['x-ndjson', 'ndjson', 'jsonl', 'json-seq', 'x-json', 'json5', 'yaml', 'x-yaml', 'csv', 'sql', 'graphql', 'x-javascript', 'ecmascript']);
  /** What the type itself says: true (text by its structure or the closed list), false (bytes), null (no type at all). */
  function typedText(contentType) {
    const m = String(contentType || '').split(';')[0].trim().toLowerCase();
    if (!m) return null;
    const i = m.indexOf('/'), type = i < 0 ? m : m.slice(0, i), sub = i < 0 ? '' : m.slice(i + 1);
    return type === 'text' || sub === 'json' || sub.endsWith('+json') || sub === 'xml' || sub.endsWith('+xml') || sub === 'javascript' || sub === 'x-www-form-urlencoded' || TEXT_SUBTYPES.has(sub);
  }
  /** r9584 (1): THE LAST BYTE — a whole body is UTF-8 or not, to its last byte; only a body the answer's own bound cut may end inside a
   *  character (the streaming form, for it alone). */
  function utf8Body(buf, truncated) {
    if (!truncated) return isUtf8(buf);
    try { new TextDecoder('utf-8', { fatal: true }).decode(buf, { stream: true }); return true; } catch { return false; }
  }
  function textAnswer(contentType, buf, truncated = false) { return typedText(contentType) !== false && utf8Body(buf, truncated); }
  function beltBody(buf, contentType, truncated = false) {
    if (!textAnswer(contentType, buf, truncated)) return { bodyBase64: buf.toString('base64'), binary: true, ...(typedText(contentType) === true ? { notUtf8: true } : {}) };   // r9584 (3): a type that says text over bytes that are not UTF-8 is said so
    const s = buf.toString('utf8');
    try { return { json: beltValue(JSON.parse(s)) }; } catch {}
    return { text: toAgentText(s.split('\n').map((l) => redactSecrets(l).text).join('\n'), { max: F.RESPONSE_MAX }) };
  }

  /** RUN one vetted request (the agent's own, or a proposal's frozen bytes). Re-asks the tier after each await. A vendor
   *  redirect is never followed by itself (B-fc37): its target is judged by the fence like the call (`F.judgeRedirect`,
   *  the tier asked again just then) and a target it does not clear is sent NOTHING — the refusal names where the vendor
   *  pointed; one the user may still choose lands in `kept.target` (approve keeps it for 重新提交). */
  /** B-1e09 (主开发 r14128 §4): THE STORAGE's DIRECT RUN — the frozen record's path IS the command (parseCommandLine), judged again by
   *  the PURE lists now (a pace newly declared, a class moved), the hub's own flags written FIRST (rcloneArgv), ONE child through the
   *  mounts (runDirect: the storage's remote in its environment, the config sealed, the mark, the bounds, the masker); the tier asked
   *  again after the await (§65c). Every string of the answer through the door's belt. `opts.signal` = the asking call's stop. */
  // r14146 R4: why a run that STARTED was ended, in the agent's words (the card words the same codes itself: src/channel-api-card.js)
  const RCLONE_ENDED_SAYS = Object.freeze({
    bound: `it ran past its bound (${Math.round(F.STREAM_TOTAL_MS / 60e3)} minutes) and was ended`, 'vault-locked': require('../vault-blocked.js').agentWords('the run was ended at the lock (it had started; what it did before stands) — a person unlocks it on this instance\'s page'),
    'output-bound': `its stdout passed ${F.RESPONSE_MAX} bytes, and this command prints its result there, so it was ended at the cut — a file's bytes come by a copy to a local path; a listing by a narrower path or depth`,
    'hub-exit': 'VibeSpace stopped while it ran — it was ended (what it did by then stays done)', 'access-ended': 'the access to this storage was taken away while it ran — it was ended',
    'storage-removed': 'the storage was removed while it ran — it was ended', 'caller-gone': 'the asking call ended — it was ended',
  });
  async function runRclone(ctx, cred, c, req, opts = {}) {
    const M = getMounts();
    if (!M || typeof M.runDirect !== 'function' || !c || !c.rclone) return { ok: false, code: 'api_rclone_refused', error: 'this credential has no rclone road here' };
    const args = F.parseCommandLine(req.path);
    if (!args || !args.length) return { ok: false, code: 'api_rclone_refused', error: 'the command on record could not be read — nothing ran' };
    const v = F.validateRclone(c, args, { paced: c.paced || [] });
    if (!v.ok) return v;
    const mountId = String(cred).replace(/^mount:/, '');
    const pace = (() => { try { return M.directPaceOf(mountId).flags; } catch { return []; } })();   // r14130: one public method by the storage's id
    const argv = F.rcloneArgv(args, { pace, depthAdded: v.depthAdded });
    // the run's OWN stop: the asking call's (caller-gone) and this door's (an access ended) — runDirect ends the group by the reason's code
    const ac = new AbortController(), entry = { ctx, cred, ac, card: opts.card || null };
    const outer = opts.signal && typeof opts.signal.addEventListener === 'function' ? opts.signal : null;
    const onOuter = () => { try { ac.abort(Object.assign(new Error('the asking call ended'), { code: 'caller-gone' })); } catch { } };
    if (outer) { if (outer.aborted) onOuter(); else outer.addEventListener('abort', onOuter, { once: true }); }
    directRuns.add(entry);
    let r;
    // r14162 N3: asked again after the last wait (the folder's), synchronously before the spawn. Row B-e14b: IN FULL, as a call over http is asked (`run`): would the level of NOW still let this very command run with nobody asked (`opts.stands`: an agent's own command).
    // An approved card's hands none: the person said yes to this one command, and its level never was what let it run; only the access taken away stops it
    const mayStart = () => { const { tier } = tierNow(ctx, cred); return tier === 'none' ? noTier(ctx) : typeof opts.stands === 'function' && !opts.stands(tier) ? { code: JUDGE_AGAIN } : typeof opts.modeAgain === 'function' ? opts.modeAgain() : null; };
    try { r = await M.runDirect(mountId, argv, { cwd: opts.cwd || (req.headers && req.headers['x-rclone-cwd']) || null, signal: ac.signal, outMax: F.RESPONSE_MAX, totalMs: F.STREAM_TOTAL_MS, onStart: opts.onStart || null, mayStart, endAtCut: F.RCLONE_RESULT_ON_STDOUT.includes(String(args[0] || '')) }); }
    finally { directRuns.delete(entry); if (outer) { try { outer.removeEventListener('abort', onOuter); } catch { } } }
    const started = !!(r && (r.started === true || r.exitCode != null));
    const ended = r && r.ended ? String(r.ended) : null;
    if (!started) return { ok: false, started: false, code: (r && r.code) || 'api_rclone_failed', error: (r && r.error) || 'the run did not start' };
    const fate = { road: 'rclone', command: args[0], started: true, exitCode: r.exitCode, ...(r.signal ? { signal: r.signal } : {}), ...(ended ? { ended, endedSays: RCLONE_ENDED_SAYS[ended] || `it was ended (${ended})` } : {}), bytes: r.bytes || 0, ms: r.ms || 0 };
    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), ...fate, withheld: true };   // the access taken away during the run: «it ran», its output withheld
    // r14130 M7: A LOCK THAT ENDED THE RUN answers vault_locked BY NAME (and that it had started) — its audit line carries the same code
    if (ended === 'vault-locked') return { ok: false, code: 'vault_locked', error: RCLONE_ENDED_SAYS['vault-locked'], ...fate };
    const belt = (s) => toAgentText(String(s || '').split('\n').map((l) => redactSecrets(l).text).join('\n'), { max: F.RESPONSE_MAX });
    return {
      ok: r.exitCode === 0 && !ended, ...fate,
      stdout: belt(r.stdout), stderr: belt(r.stderr), truncated: !!r.truncated, ...(r.truncated && ended !== 'output-bound' ? { truncatedSays: `stdout past ${F.RESPONSE_MAX} bytes was cut here (the command went on) — for the whole of it: a file's bytes come by a copy or copyto to a local path, a report by one narrower path at a time` } : {}),
      ...(v.depthAdded ? { depthAdded: 1, depthSays: `${args[0]} recurses by default: a depth of one was added (give --max-depth${args[0] === 'tree' ? ' or --level' : ''} for more)` } : {}),
      status: r.exitCode,
    };
  }
  /** r14146: an access changed (a tier save, a revoke, a removal, a Task Group's change — any writer): every direct run whose
   *  conversation no longer holds the storage is ended as a lock ends one (its own stop, code access-ended) */
  function directAccessChanged(change = null) {
    // r14162: a tier that cannot be READ now (Task Groups held, a group's answer unknown) is never «taken away» — the re-ask after the run holds
    for (const e of [...directRuns]) { let none = false; try { const t = tierNow(e.ctx, e.cred); none = t.tier === 'none' && t.unknown !== true && !heldTierUnknown(e.ctx, e.cred); } catch { none = false; } if (none) { try { e.ac.abort(Object.assign(new Error('the access ended'), { code: 'access-ended' })); } catch { } } }
    // row B-5418: …and a list that names a place in a team, or did until this change, had others on it than it names: their «always allow» is judged as at a change of the Task Groups (a Save of the person's judges those whom it names itself: setTiers)
    if (change && [change.row, change.was].some((r) => r && Array.isArray(r.to) && r.to.some(GM.ofTeam))) { placesMoved.add(String(change.resource)); if (!groupsHeldNow()) judgeByGroups(); }
  }
  /** the fate code a direct run's log line carries (r14146 R4: it RAN — exit-N, or ended:<why>; never «refused») */
  const rcloneFateCode = (r) => (r && r.started ? (r.ended ? `ended:${r.ended}` : `exit-${r.exitCode}`) : ((r && r.code) || null));
  /** An agent's own call (row B-0b74): `at` = when it came in, and `stands()` = would it still run with no ask, asked once more when nothing is waited for before it goes out. A Revoke, or a tier made less, that came while the
   *  account's sign-in was read: nothing is sent, and it is judged anew (`JUDGE_AGAIN`: never an answer; `call` and `callRclone` read it, each of its own run). Its place in the budget is given back first (`unstamp`) */
  const JUDGE_AGAIN = 'judge-again';
  const unstamp = (ctx, cred, at) => { const k = `${cred}|${ctx.id}`, l = stamps.get(k) || [], i = l.lastIndexOf(at); stamps.set(k, l.filter((_t, j) => j !== i)); };
  /** row B-e14b: what the agent reads of a storage command that was let in, and whose level went down while it waited to start: that, before the answer it gets by the level of now (`lowered`: for a tool that goes on to wait for the card, and would print its outcome alone) */
  const LOWERED = 'the access your user gives you on this storage was lowered while this command waited to start, so nothing of it ran. Judged anew: ';
  const loweredSays = (a) => (a.ok || a.started || !a.error ? a : { ...a, error: `${LOWERED}${a.error}`, lowered: true });
  async function run(ctx, cred, c, req, kept = null, stream = null, { at = null, stands = null } = {}) {
    if (req && req.method === 'RCLONE') return runRclone(ctx, cred, c, req, stream && typeof stream === 'object' && !stream.bound ? stream : {});   // B-1e09: an approved card's command runs by the same road
    const t0 = now();
    const ac = stream ? new AbortController() : null;   // B-3774 (b): the streamed read's own signal — its head within the call's 30 s
    // r8348 (b): NO CALL WITHOUT A DEADLINE — the head's bound stands over every road of a streamed ask but the kept body (which has its
    // own idle bound): the redirects, the token, and a vendor's ERROR answer read below; cleared in the finally
    const headT = ac ? setTimeout(() => ac.abort(Object.assign(new Error(`timed out after ${Math.round(HEAD_MS / 1000)} s`), { name: 'TimeoutError' })), HEAD_MS) : null;
    if (headT && headT.unref) headT.unref();
    // r8348 (a): A STOP STOPS IT — the asking call's own connection closed (the agent's turn interrupted): the stream ends, nothing kept
    if (ac && stream.signal) { if (stream.signal.aborted) ac.abort(); else stream.signal.addEventListener('abort', () => { try { ac.abort(Object.assign(new Error('the asking call ended'), { code: 'api_stream_stopped' })); } catch { } }, { once: true }); }
    try {
    let token;
    try { token = await c.bearer(); } catch (e) { return { ok: false, code: 'api_cred_expired', error: `the credential cannot be used now (${String((e && e.message) || e).slice(0, 200)}) — the user re-authorizes it in Channels` }; }
    if (tierNow(ctx, cred).tier === 'none') return noTier(ctx);   // the revoke may have landed while the token was read
    if (stands && !stands()) return { ok: false, code: JUDGE_AGAIN };
    let res, cur = req, hops = 0;
    const seen = [F.addressOf(req)];
    try {
      for (;;) {
        c.charge();
        res = await vendorFetch(F.urlOf(cur), { method: cur.method, headers: { ...cur.headers, authorization: `Bearer ${token}` }, body: cur.body || undefined }, F.vendorRowOf(c), ac ? ac.signal : null);
        if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), withheld: true, status: res.status };   // …or while the vendor answered: the answer is withheld (the audit keeps that it ran)
        const location = res.headers.get('location');
        if (!F.REDIRECT_STATUSES.includes(res.status) || !location) break;
        if (res.body && typeof res.body.cancel === 'function') res.body.cancel().catch(() => {});   // the 3xx's own body is never read
        const j = F.judgeRedirect(c, { call: req, req: cur, status: res.status, location, tier: tierNow(ctx, cred).tier, shapes: shapesOf(ctx, cred, at || t0), hops, seen });
        if (!j.ok) { const { target, ...said } = j; if (kept && target) kept.target = target; return { ...said, status: res.status }; }
        hops++; seen.push(F.addressOf(j.req)); cur = j.req;
      }
    } catch (e) { if (stream && stream.signal && stream.signal.aborted) return { ok: false, code: 'api_stream_stopped', error: 'the asking call ended before the file came — nothing was kept' };   // r8367: a close during the wait for the head: «stopped», by name
      return { ok: false, code: (e && e.code && /^api_/.test(e.code)) ? e.code : 'api_vendor_unreachable', error: `the vendor could not be reached (${String((e && e.name === 'TimeoutError' ? 'timed out after 30 s' : e && e.message) || e).slice(0, 200)})` }; }
    if (res.status === 429) c.rateLimited(Number(res.headers.get('retry-after')) || 30);
    if (stream && res.status >= 200 && res.status < 300) { if (headT) clearTimeout(headT); return streamOut(ctx, cred, c, cur, res, stream, token, t0, ac); }   // B-3774 (b): a 2xx body is KEPT, never read into the answer (its own idle bound from here)
    let b;
    try { b = await readBounded(res); }
    catch (e) { if (stream && stream.signal && stream.signal.aborted) return { ...{ ok: false, code: 'api_stream_stopped', error: 'the asking call ended before the file came — nothing was kept' }, status: res.status }; return { ok: false, code: 'api_vendor_unreachable', status: res.status, error: `the vendor's answer stopped coming (${String((e && e.name === 'TimeoutError' ? e.message : e && e.message) || e).slice(0, 200)})` }; }   // r8348 (b): an answer that stops is ended by its deadline and said
    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), withheld: true, status: res.status };
    // the bearer itself never rides an answer — a vendor echo of the request is cut out of ANY body, binary too (verify r1 M5)
    const hdrs = F.responseHeaders(res.headers);
    for (const k of Object.keys(hdrs)) hdrs[k] = hdrs[k].split(token).join(REDACTED);
    // B-4e97: a 403 for a missing scope said, never silent; cure: the challenge line gets the SAME scrub as the answer's headers
    // (the bearer never rides an answer — not even inside a vendor's echo of it in scope=)
    const scopeSays = res.status === 403 ? scopeRefusalOf(c, cur, String(res.headers.get('www-authenticate') || '').split(token).join(REDACTED)) : null;
    return { ok: true, status: res.status, headers: beltValue(hdrs), ...beltBody(scrubToken(b.body, token), res.headers.get('content-type'), b.truncated), bytes: b.bytes, truncated: b.truncated, ms: now() - t0, ...(scopeSays ? { scopeSays } : {}) };
    } finally { if (headT) clearTimeout(headT); }   // r8348 (b): the head's timer never outlives its call
  }
  // ── B-3774 (b), lane lg-providers (主开发 r7855 / r8076): THE STREAMED READ's body — piped into the files door (never whole in
  //    memory, never text toward the model); ONE call: cut, broken, refused or revoked keeps nothing and is never asked again by itself
  const KEPT_INDEX_MAX = Number(keptIndexMax) > 0 ? Number(keptIndexMax) : 5000;   // a constructor value (a suite's small index), never an env knob
  const IDLE_MS = Number(streamIdleMs) > 0 ? Number(streamIdleMs) : F.STREAM_IDLE_MS;   // a constructor value (a suite's short bound), never an env knob
  const HEAD_MS = Number(streamHeadMs) > 0 ? Number(streamHeadMs) : F.TIMEOUT_MS;   // the streamed ask's head deadline (30 s; a suite's short bound)
  const TOTAL_MS = Number(streamTotalMs) > 0 ? Number(streamTotalMs) : F.STREAM_TOTAL_MS;   // the full round's MUST 1: the read's WHOLE bound (a suite's short bound)
  const STOP = Symbol('stop');
  const IDLE = Symbol('idle');
  async function streamOut(ctx, cred, c, cur, res, stream, token, t0, ac) {
    const hdrs = F.responseHeaders(res.headers);
    for (const k of Object.keys(hdrs)) hdrs[k] = hdrs[k].split(token).join(REDACTED);
    const stated = Number(res.headers.get('content-length')) > 0 ? Number(res.headers.get('content-length')) : null;
    const cancel = () => { try { ac.abort(); } catch { } if (res.body && typeof res.body.cancel === 'function') res.body.cancel().catch(() => {}); };
    if (stated != null && stated > stream.bound) { cancel(); return { ...F.streamTooLarge(stream.bound, { stated }), status: res.status }; }   // the vendor's own length past the bound: not one byte read
    // r8367: THE ONE JUDGE's id and link, taken at keep time from the SAME place the chat attachments take theirs (hubKnowledge.linkOf of the
    // hub's own conversation id): the orphan verdict is later asked of chat-attachments' conversationVerdict with exactly these
    let link = null;
    if (stream.sess && conversations && typeof conversations.linkOf === 'function') { try { const l = await conversations.linkOf(stream.sess); link = l ? { backend: l.backend || null, tx: l.tx || null } : null; } catch { link = null; } }
    const named = F.keptNameOf(cur, res.headers);
    const name = beltValue(named.name), mime = beltValue(named.mime);   // the vendor's words (its file name, its type): belted once, here — the index, the answer and every sentence carry the belted form
    let revoked = false, stopped = false, overlong = false, slow = false;
    // r8348 (c): A BODY LONGER THAN IT DECLARED is cut and nothing kept — where the vendor's length is the body's own (no content-encoding:
    // a decoded gzip body is honestly longer than its stated, compressed length; the person's size bounds it there)
    const enc = String(res.headers.get('content-encoding') || '').trim();
    const statedBinds = stated != null && (!enc || /^identity$/i.test(enc));
    // the body, chunk by chunk: a chunk that does not come within its IDLE bound breaks it (a deadline, never a retry); a revoke while
    // it comes ends it; the asking call's own end stops it (r8348 (a)); nothing is kept on any of these roads
    const rd = res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
    const stopP = stream.signal ? new Promise((z) => { if (stream.signal.aborted) z(STOP); else stream.signal.addEventListener('abort', () => z(STOP), { once: true }); }) : null;
    const stopNow = () => { stopped = true; return Object.assign(new Error('the asking call ended before the file came'), { code: 'api_stream_stopped' }); };
    // the full round's MUST 1 (主开发 r9037): the read's WHOLE time is bounded — no wait outlives what is left of it. r9198 (5): counted
    // from the ASK's start (run's t0: the token, the head — one 30 s deadline over every redirect hop — and the link all fall INSIDE it),
    // so the CLI's margin over it (F.STREAM_LAND_MARGIN_MS) is left for the landing alone
    const tAsk = t0;
    const slowNow = () => { slow = true; return Object.assign(new Error(`the read ran past its whole bound (${Math.round(TOTAL_MS / 1000)} s)`), { code: 'api_stream_slow' }); };
    const next = async () => {
      if (stream.signal && stream.signal.aborted) throw stopNow();   // a queued chunk never outruns the stop: the signal is read itself, each turn
      const left = TOTAL_MS - (now() - tAsk);
      if (left <= 0) throw slowNow();
      let it = null;
      // which bound armed the timer is decided HERE: a timer armed by what is left of the whole bound IS its end (the clock read after it
      // can lag the timer by a millisecond — the read is never called «idle» for the whole bound's end)
      const byWhole = left <= IDLE_MS;
      const idle = new Promise((z) => { it = setTimeout(() => z(IDLE), byWhole ? left : IDLE_MS); });   // a live call's deadline holds its process (never unref'd)
      let r;
      try { r = await Promise.race([rd.read(), idle, ...(stopP ? [stopP] : [])]); } catch (e) { if (stream.signal && stream.signal.aborted) r = STOP; else throw e; } finally { clearTimeout(it); }
      if (r === IDLE && (byWhole || now() - tAsk >= TOTAL_MS)) throw slowNow();
      if (r === IDLE) throw Object.assign(new Error(`the vendor sent nothing for ${Math.round(IDLE_MS / 1000)} s`), { code: 'api_stream_idle' });
      if (r === STOP || (stream.signal && stream.signal.aborted)) throw stopNow();
      return r;
    };
    // r8348 (d): AN EMPTY BODY KEEPS NO FILE — its first chunk is read before anything lands
    let first = null;
    if (rd) {
      try { for (;;) { first = await next(); if (first.done || (first.value && first.value.length)) break; } } catch (e) {   // r8367: an empty first chunk reads on to the first bytes or the end
        cancel();
        if (stopped) return { ok: false, code: 'api_stream_stopped', status: res.status, error: 'the asking call ended before the file came — nothing was kept' };
        if (slow) return { ...F.streamTooSlow(TOTAL_MS), status: res.status };
        return { ok: false, code: 'api_stream_broken', status: res.status, error: `the file broke off while it came (${String((e && e.message) || e).slice(0, 200)}) — nothing was kept, and it is not asked again by itself` };
      }
      if (first.done || !(first.value && first.value.length)) { cancel(); return { ok: false, code: 'api_stream_empty', status: res.status, error: 'the vendor answered with no body — nothing was kept' }; }
    }
    // the full round (主开发 r9037, its 204 should): an answer with NO body at all (a 204 / 205) keeps no file either — r8348 (d)'s law
    if (!rd) { cancel(); return { ok: false, code: 'api_stream_empty', status: res.status, error: 'the vendor answered with no body — nothing was kept' }; }
    let got = 0;
    const take = (v) => {
      if (tierNow(ctx, cred).tier === 'none') { revoked = true; throw Object.assign(new Error('the access was taken back while the file came'), { code: 'api_not_granted' }); }
      got += v.length;
      if (statedBinds && got > stated) { overlong = true; throw Object.assign(new Error(`the vendor sent more than the ${stated} bytes it declared`), { code: 'api_stream_overlong' }); }
      return Buffer.from(v);
    };
    async function* body() {
      try {
        yield take(first.value);
        for (;;) {
          const r = await next();
          if (r.done) return;
          if (r.value && r.value.length) yield take(r.value);
        }
      } finally { try { await rd.cancel(); } catch { } try { ac.abort(); } catch { } }
    }
    const at = now(), under = ctx.id;   // the landing's ONE time: its month folder, and the index's (the read finds the file by it) · row B-f7b2: and the one name it lies under: its caller may be called otherwise by its end (askerKnown)
    let k;
    try { k = await eng().apiKeep({ cred, conv: under, id: stream.id, at, name, mime, stated, stream: body(), bound: stream.bound }); }
    catch (e) { k = { ok: false, code: 'api_stream_broken', error: String((e && e.message) || e).slice(0, 200) }; }
    if (!k || !k.ok) cancel();   // a keep that never read the body (refused while held) leaves no socket reading
    if (revoked || tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: true }), withheld: true, status: res.status };
    if (stopped) return { ok: false, code: 'api_stream_stopped', status: res.status, error: 'the asking call ended before the file came — nothing was kept' };
    if (slow) return { ...F.streamTooSlow(TOTAL_MS, { received: got }), status: res.status };
    // the full round's fold (e): a stop that lands AFTER the last chunk — the caller is gone: what landed goes again, nothing is kept for it
    if (k && k.ok && stream.signal && stream.signal.aborted) { await eng().apiFileDrop({ cred, conv: under, id: stream.id, at }).catch(() => null); return { ok: false, code: 'api_stream_stopped', status: res.status, error: 'the asking call ended before the file came — nothing was kept' }; }
    if (!k || !k.ok) {
      const code = (k && k.code) || 'api_stream_broken';
      if (code === 'api_stream_too_large') return { ...F.streamTooLarge(stream.bound, { received: k.received }), status: res.status };
      if (code === 'api_stream_disk') return { ok: false, code, status: res.status, error: 'the disk is nearly full (under the floor this hub keeps free for files fetched by themselves) — nothing was kept; ask again once there is room' };
      if (code === 'api_stream_gone') return { ok: false, code, status: res.status, error: 'the account was removed while the file came — nothing was kept' };
      return { ok: false, code: 'api_stream_broken', status: res.status, error: `the file broke off while it came (${String((k && k.error) || 'it did not land').slice(0, 200)}) — nothing was kept, and it is not asked again by itself` };
    }
    state.kept[stream.id] = { cred, conv: under, ...(ctx.id !== under ? { known: ctx.id } : {}), ...(stream.sess ? { sess: stream.sess, link } : {}), name, mime, bytes: k.bytes, at };   // r8348 / r8367: the hub's OWN conversation id and its link, kept with the file — the one judge reads them
    const ids = Object.keys(state.kept);
    // the full round's fold (b): an entry the index LETS GO takes its file with it (past the bound the oldest go; no file stays where no
    // read and no sweep reaches it)
    // r9198 (3): a LONG read's entry carries the time its body began (its month folder's), so on a full index it can be the oldest — its
    // own landing never lets IT go (its answer says «kept»): the oldest OTHER entries go
    const evicted = [];
    if (ids.length > KEPT_INDEX_MAX) for (const id of ids.filter((x) => x !== stream.id).sort((a, b) => (state.kept[a].at || 0) - (state.kept[b].at || 0)).slice(0, ids.length - KEPT_INDEX_MAX)) { evicted.push([id, state.kept[id]]); delete state.kept[id]; }
    save();
    for (const [id, e] of evicted) await eng().apiFileDrop({ cred: e.cred, conv: e.conv, id, at: e.at }).catch(() => null);
    return { ok: true, status: res.status, headers: beltValue(hdrs), kept: { id: stream.id, name, mime, bytes: k.bytes }, bytes: k.bytes, truncated: false, ms: now() - t0 };
  }
  /** THE AGENT's READ of ITS OWN kept file (the route then serves it by the attachment verb's road): the tier asked before the first await and
   *  after the last; another conversation's id, an unknown one: the uniform not-found; one whose account was removed: SAID by name
   *  (主开发 r8076 (1)) — never «not found», never an empty read. */
  const accountGone = (cred) => { const e = eng(); try { return e && typeof e.apiAccountKnown === 'function' ? !e.apiAccountKnown(String(cred)) : !allCreds().some((x) => x.id === String(cred)); } catch { return false; } };   // a record that cannot be read now is never «removed»
  async function keptFileOf(ctx, cred, id, { sess = null, since = Infinity } = {}) {
    if (tierNow(ctx, cred).tier === 'none') return noTier(ctx);
    if (hold.held()) return heldRefusal();   // the door's own record unread: said by name (api_unread), never «not found»
    const e0 = state.kept[String(id || '')];
    if (!e0 || e0.cred !== String(cred) || !(e0.conv === ctx.id || e0.known === ctx.id || (sess && !e0.known && e0.sess === String(sess) && Number(e0.at) > since))) return { ok: false, code: 'not-found', error: 'no such kept file of yours' };   // its principal id, or the hub's own session key it was kept under (r8348), which speaks for nobody once it is known whose it is, and for nothing kept before `since`: a terminal that went on with another conversation has the same key (主开发 r18191; src/window-standing.js windowSince). The entry's own key stays bare: the orphans' judge asks by it
    if (accountGone(e0.cred)) return { ok: false, code: 'api_file_removed_with_account', error: `«${e0.name}» was removed with its account when the user removed that account — it is no longer on this hub; nothing else removed it` };
    let f = null;
    try { f = await eng().apiFileOf({ cred: e0.cred, conv: e0.conv, id: String(id), at: e0.at, name: e0.name, mime: e0.mime }); } catch { f = null; }
    if (tierNow(ctx, cred).tier === 'none') return noTier(ctx);
    if (accountGone(e0.cred)) return { ok: false, code: 'api_file_removed_with_account', error: `«${e0.name}» was removed with its account when the user removed that account — it is no longer on this hub; nothing else removed it` };
    if (!f) return { ok: false, code: 'api_file_gone', error: `«${e0.name}» is no longer on this hub` };
    return { ok: true, file: f.file, bytes: f.bytes, name: f.name || e0.name, mime: f.mime || e0.mime };
  }
  /** B-3774 (b) (主开发 r8076): the kept files of conversations that NO LONGER EXIST (the hub's own knowledge — its live sessions, its
   *  records; one that cannot be read offers nothing) — listed with the orphans; an entry whose account is gone has no bytes left
   *  (they went with it) and is not counted. → {conversations, files, bytes, ids} */
  async function apiOrphans() {
    const none = (why) => ({ conversations: 0, files: 0, bytes: 0, ids: [], unchecked: 0, ...(why ? { why } : {}) });
    if (hold.held()) return none('held');
    if (!conversations || typeof conversations.knownIds !== 'function') return none('unknown');
    let known;
    try { known = await conversations.knownIds(); } catch { return none('records-unreadable'); }   // THE SAFE SIDE: the records not read whole: nothing listed
    if (!(known instanceof Set)) return none('records-unreadable');
    // r8367: ONE JUDGE — chat-attachments' conversationVerdict, asked with the id and the link the file was kept with (an entry with neither
    // is never listed); 'gone' is listed, 'unchecked' kept and counted
    const judge = require('./chat-attachments.js').conversationVerdict;
    const located = typeof conversations.located === 'function' ? conversations.located : async () => null;
    const ids = []; let unchecked = 0;
    for (const id of Object.keys(state.kept)) {
      const e = state.kept[id];
      if (!e || !e.sess || accountGone(e.cred)) continue;
      const v = await judge(e.sess, { known, link: e.link || null, located });
      if (v === 'gone') ids.push(id); else if (v === 'unchecked') unchecked++;
    }
    const convs = new Set(ids.map((id) => state.kept[id].sess));
    return { conversations: convs.size, files: ids.length, bytes: ids.reduce((n, id) => n + (Number(state.kept[id].bytes) || 0), 0), ids, unchecked };
  }
  /** THE PERSON's SWEEP (a cookie door): acts only on exactly what it named ({files, bytes} as apiOrphans answered); else {changed} */
  async function removeApiOrphans({ files, bytes } = {}) {
    const o = await apiOrphans();
    if (o.files !== Number(files) || o.bytes !== Number(bytes)) return { changed: true, now: { conversations: o.conversations, files: o.files, bytes: o.bytes } };
    let n = 0, b = 0, left = 0;
    for (const id of o.ids) {   // r8367: one by one — each listed entry's OWN file (its message folder), never a conversation's folder
      const e = state.kept[id];
      const r = await eng().apiFileDrop({ cred: e.cred, conv: e.conv, id, at: e.at }).catch(() => ({ removed: false }));
      if (!r || !r.removed) { left++; continue; }
      n++; b += Number(e.bytes) || 0; delete state.kept[id];
    }
    await land();   // S-channels: the person's sweep lands its record before it answers — awaited, never a hold of the loop (a miss said as before: nothing)
    return { conversations: o.conversations, files: n, bytes: b, ...(left ? { left } : {}) };
  }

  /** B-4e97: the ONE line a scope refusal adds — the vendor's own challenge names the scope, else the row's declaration for
   *  the host the call went to (the held token lacks every scope it lists); null when neither says so. */
  function scopeRefusalOf(c, req, challenge) {
    const ins = F.insufficientScopeOf(challenge);
    const host = String((req && req.host) || '').toLowerCase();
    const need = F.reachOf(F.vendorRowOf(c), c && typeof c.scopes === 'function' ? c.scopes() : null).needs.find((n) => n.host === host);
    if (!ins && !need) return null;
    const scopes = ins && ins.scopes.length ? ins.scopes : need ? need.scopes : [];
    // belted like every answer field (the scope names come from the vendor's header — reduced to the token alphabet above)
    return beltValue(`the token lacks the permission this API needs${scopes.length ? ` (${scopes.slice(0, 6).join(' or ')}${scopes.length > 6 ? ' …' : ''})` : ''} — this account's sign-in did not ask for it; whether it asks for more is the user's decision`);
  }
  function scrubToken(buf, token) {
    const t = Buffer.from(String(token || ''));
    if (t.length < 8 || buf.indexOf(t) < 0) return buf;
    const out = []; let i = 0, j;
    while ((j = buf.indexOf(t, i)) >= 0) { out.push(buf.subarray(i, j), Buffer.from(REDACTED)); i = j + t.length; }
    out.push(buf.subarray(i));
    return Buffer.concat(out);
  }

  // r5729 (lane hub-loop-stalls, the owner's incident — measured by the coordinator on real data): THE BODY's FACTS ARE MADE ONCE A
  // FROZEN REQUEST (it never changes): the release decoded the WHOLE frozen body and turned it whole into a string before it cut it to the
  // shown length, for every proposal of every listing, every answer and every cards' sync. Now its size comes from the base64's length,
  // the shown text from a PREFIX decoded and belted once (a body that is not text is its kind and size: nothing belted), and its sha256
  // (the card's tech line) once
  const factsMemo = new WeakMap();
  function bodyFactsOf(f) {
    if (f && f.bodyFile && f.bodyFacts && typeof f.bodyFacts === 'object') return f.bodyFacts;   // made at its filing (or its move)
    if (!f || !f.body) return null;
    let v = factsMemo.get(f);
    if (v) return v;
    const kind = F.bodyKindOf(f.headers), bytes = F.base64Bytes(f.body);
    v = { bytes, kind, ...startFacts(kind, () => Buffer.from(F.shownPrefixOf(f.body), 'base64'), bytes), sha256: null };
    factsMemo.set(f, v);
    return v;
  }
  /** the body's sha256 — made once, when a card first asks (the cards' tech line) */
  function bodyShaOf(f) { const v = bodyFactsOf(f); if (!v) return null; if (!v.sha256 && f.body) v.sha256 = crypto.createHash('sha256').update(Buffer.from(f.body, 'base64')).digest('hex'); return v.sha256; }
  /** THE CARDS' FROZEN FACTS of one proposal, from this module's memory (r5729: the cards read the whole record file per sync before) */
  function frozenFactsOf(id) { const p = state.proposals[String(id || '')]; const f = p && p.frozen; if (!f) return null; const v = bodyFactsOf(f); return { headers: f.headers || {}, bodySha: v ? bodyShaOf(f) : null, bodyBytes: v ? v.bytes : 0, bodyKind: v ? v.kind : null }; }
  /** the principal of a card as a page reads it: the record's group lists may hold marks (an archived group that only leaves out: src/grant-model.js) */
  const shownPrincipal = (q) => (q && typeof q === 'object' ? { ...q, ...Object.fromEntries(['groups', 'inheritedGroups'].filter((k) => Array.isArray(q[k])).map((k) => [k, GM.livingOf(q[k])])) } : q);
  function proposalView(p0, { agent = false, who = null } = {}) {   // `who` (row B-8e40) = the asker now, where the owner's view asked for all of them at once
    const p = shownOf(p0);   // r12388 (1): a card whose person's press is still landing reads as before the press
    const f = p.frozen;
    const bf = bodyFactsOf(f);
    return {
      id: p.id, status: p.status, cred: p.cred, credLabel: p.credLabel, at: p.at, conv: p.conv, ...(!who || who.id === p.conv ? {} : who.id ? { convNow: who.id } : { convUnsaid: who.unread ? 'unread' : 'not-shown' }), principal: agent ? undefined : shownPrincipal(p.principal), ...(p.copyOf && !agent ? { copyOf: p.copyOf } : {}),
      method: f.method, host: f.host, path: f.path, query: f.query, digest: f.digest, sensitive: p.sensitive, offersAlways: p.offersAlways,
      body: bf ? bf.shown : null, bodyBytes: bf ? bf.bytes : 0, ...(bf && bf.kind ? { bodyKind: bf.kind } : {}),
      ...(bf && cutOf(bf) ? { bodyCut: cutOf(bf) } : {}), ...(bf && bf.signs ? { bodySigns: true } : {}),   // row B-46db: only the start stands in `body`: so many of the body's characters
      ...(agent && bf && bf.shown != null ? { body: toAgentText(bf.shown, { max: F.SHOWN_BODY_MAX }) } : {}),
      ...(bf && bf.parts ? { bodyParts: bf.parts.parts.map(({ at, ...y }) => { const x = partOf(bf, y); return agent && x.text != null ? { ...x, text: toAgentText(x.text) } : x; }), ...(bf.parts.more ? { bodyPartsMore: bf.parts.more } : {}) } : {}),   // r5789 must 1: a form drawn by its parts (a picture's byte range stays here)
      decidedAt: p.decidedAt || null, decidedBy: agent ? undefined : p.decidedBy || null, reason: p.reason || null, result: p.result || null, note: p.note || null,
      resubmitOf: p.resubmitOf || null, resubmittedAs: p.resubmittedAs || null,
      ...(p.words ? { words: p.words } : {}),   // r5730 / r5731: the describer's words the hub filed (the card draws them)
      ...(f.method === 'RCLONE' && f.headers && typeof f.headers['x-rclone-cwd'] === 'string' ? { headers: { 'x-rclone-cwd': f.headers['x-rclone-cwd'], ...(typeof f.headers['x-rclone-lands'] === 'string' ? { 'x-rclone-lands': f.headers['x-rclone-lands'] } : {}) } } : {}),   // r14146 R1: a command's card shows the folder it runs in
    };
  }
  /** r5789 must 1 (lane bl-proposals; the design's line 3): A PICTURE PART's BYTES, for the owner's page only (its route) — read from the
   *  proposal's OWN body file (bodyFileOf, never the record), at the range its filing found, and its kind sniffed AGAIN from the bytes read
   *  (PNG / JPEG / GIF / WebP, at most F.PICTURE_MAX). → {ok, kind, buf} | {ok: false, code} (a read that fails is said: api_body_unread) */
  async function pictureOf(id, n) {
    const p = state.proposals[String(id || '')], f = p && p.frozen, P = f && f.bodyFacts && f.bodyFacts.parts;
    const x = P && Array.isArray(P.parts) ? P.parts.find((q) => q && q.n === Number(n)) : null;
    if (!x || !x.picture || !(x.size > 0) || x.size > F.PICTURE_MAX || !Number.isInteger(x.at)) return { ok: false, code: 'not-found' };
    const file = bodyFileOf(id);
    if (!file) return { ok: false, code: 'not-found' };
    let fh = null;
    try {
      fh = await fs.promises.open(file, 'r');
      const buf = Buffer.alloc(x.size), { bytesRead } = await fh.read(buf, 0, x.size, x.at);
      const kind = bytesRead === x.size ? F.pictureKindOf(buf) : null;
      return kind && kind === x.picture ? { ok: true, kind, buf, file: x.file || null } : { ok: false, code: 'not-a-picture' };
    } catch (e) {
      if (e && e.code === 'ENOENT') return { ok: false, code: 'not-found' };
      return { ok: false, code: 'api_body_unread', status: 503 };
    } finally { if (fh) await fh.close().catch((e) => log.warn(`[channel-api] a picture's body file did not close (${(e && e.code) || (e && e.message) || e})`)); }
  }
  /** row B-46db: THE WHOLE TEXT of a body whose card shows the start — or of ONE text field of a form (`part`: its number) —, for the owner's
   *  page only (its route), read when a person asks: the very bytes an Approve sends, checked as it checks them (F.thaw: the digest over
   *  them); any other bytes are not shown. → {ok, text, bytes, signs?: some of them are no text} | {ok: false, code} */
  async function bodyTextOf(id, part = null) {
    if (hold.held()) return { ...heldRefusal(), status: 503 };   // unread, never gone
    const p = state.proposals[String(id || '')], f = p && p.frozen, bf = f ? bodyFactsOf(f) : null;
    if (!bf || (part === null ? bf.kind : !bf.parts)) return { ok: false, code: 'not-found' };
    const rb = f.bodyFile ? await readBody(f.bodyFile) : { buf: null };
    if (rb.error) return { ok: false, code: 'api_body_unread', status: 503 };
    if (f.bodyFile && !rb.buf) return state.proposals[p.id] ? { ok: false, code: 'api_body_gone', status: 410 } : { ok: false, code: 'not-found' };   // (its file goes with its record)
    const req = F.thaw(f, rb.buf);
    if (!req || !req.body) return { ok: false, code: 'api_frozen_mismatch', status: 409 };
    const buf = part === null ? req.body : F.partTextOf(f.headers, req.body, part);
    return buf ? { ok: true, text: buf.toString('utf8'), bytes: buf.length, ...(isUtf8(buf) ? {} : { signs: true }) } : { ok: false, code: 'not-found' };
  }
  const newId = () => `api-${crypto.randomBytes(6).toString('hex')}`;
  const pending = () => Object.values(state.proposals).filter((p) => p.status === 'pending');
  // ── WHOSE A FILED CALL IS NOW (row B-8e40, 主开发 r16934): the law of a draft in the Outbox at this door (kb-file-structure «WHOSE A DRAFT IS NOW»). The record keeps the id it was filed under (`conv`, its log
  // lines, the card it stands on); who may read it back, by whose access it is judged, whose waiting calls are counted and who is told how it ended goes by the id its conversation has NOW, asked as it is used
  const askedBy = (p) => (p.known ? { id: p.known.id, at: p.known.at } : { id: p.conv, at: p.at });   // (`known`: askerKnown below)
  let askersOwed = false;   // somebody was answered «not known just now»: said when the list reads (offNames below)
  const askersNow = (list) => { const who = SB.doersNow(namesNow, list.map(askedBy)); if (who.some((w) => w.unread)) askersOwed = true; return who; }, askerNow = (p) => askersNow([p])[0];
  /** how many of the caller's calls on one credential wait for the user → { n }, or { no } while whose they are cannot be asked: the bound could not be kept, so nothing is filed. `at`: when the call came in, for
   *  the caller's id is the one it had then (a change may land while its body is being kept) */
  function waitingOf(ctx, cred, at) { const w = SB.doneBy(namesNow, String(ctx.id), at, pending().filter((p) => p.cred === cred), askedBy); return w.unread ? { n: 0, no: SB.notShownOwn('unread', 'nothing was filed and nothing ran') } : { n: w.own.length }; }
  /** the recorded asker as its access is judged: its rows moved to the id it has now. Where that is not known or not shown, by the id it was filed under: a «no access» is then no answer (`askerUnsaid`), and what a
   *  press would GIVE (a call allowed always, an hour, a new card) is given to nobody: that id may be another conversation's by now, and so may the words that are kept for it (`askerUnsaid`) */
  const askerCtx = (p) => { const who = askerNow(p), moved = !!who.id && who.id !== p.conv; return { ...judgedCtx(moved ? { ...p.principal, id: who.id } : p.principal), ...(p.fromNobody === true && !p.known ? { nobody: true } : {}), ...(who.id ? {} : { askerUnsaid: true }), ...(p.copyOf && !moved ? { forkOf: p.copyOf } : {}) }; };   // row B-f7b2: + whose copy it is, until it has an id of its own · row B-0b74: + that it was nobody's when it was asked, until its own is known
  const ASKER_UNSHOWN_WORDS = 'This was asked under an id its conversation may no longer have, and nothing shows which one it has now — nothing ran; the card stays. Reject it and let the agent ask again';
  const askerUnsaid = (p) => { const who = askerNow(p); return who.id ? null : who.unread ? { ok: false, code: 'groups_unreadable', error: HELD_TIER_WORDS } : { ok: false, code: 'owner_not_shown', error: ASKER_UNSHOWN_WORDS }; };
  /** row B-f7b2: A COPY THAT WAS SERVED UNDER ITS WINDOW'S NAME HAS ITS OWN CONVERSATION AFTER ALL (src/server/window-standing.js copyKnown). No list says what a window's name became, so its filed calls say it themselves:
   *  `known`, the id they go by from then on, beside the name they were filed under; what was allowed always under that name is its own. Nothing is added: where that was taken back meanwhile there is nothing, and asked
   *  twice the second finds nothing. `first()`: its access, which goes BEFORE its calls and not at all while this store is unread: a card whose asker has no access is withdrawn. → true: done | false: not now, nothing moved here */
  function askerKnown(page, id, first = null) {
    if (hold.held() || (first && !first())) return false;
    // …and what is ON ITS WAY goes by that id from this turn on: a command that runs, a call whose answer is awaited. Its access has moved, so by the earlier name it would be ended, or its answer withheld, as of one that was taken back
    for (const ctx of [...asking, ...[...directRuns].map((e) => e.ctx)]) if (ctx && ctx.kind === 'agent' && ctx.id === page) { ctx.id = id; delete ctx.forkOf; delete ctx.nobody; }   // (…and it is nobody's no more: row B-0b74)
    for (const [k, l] of [...stamps]) if (k.endsWith(`|${page}`)) { const to = `${k.slice(0, -page.length)}${id}`; stamps.delete(k); stamps.set(to, [...(stamps.get(to) || []), ...l].sort((a, b) => a - b)); }   // (its calls of today count on)
    for (const [k, v] of [...hourRan]) if (k.includes(`|${page}|`)) { hourRan.delete(k); hourRan.set(k.replace(`|${page}|`, () => `|${id}|`), v); }   // (and those of an hour that was given it)
    const at = now(), calls = Object.values(state.proposals).filter((p) => p.conv === page && !p.known), files = Object.values(state.kept).filter((e) => e && e.conv === page && !e.known), always = state.shapes.filter((s) => s.principal === `agent:${page}`);
    for (const p of calls) p.known = { id, at };
    for (const e of files) e.known = id;   // (a file kept for it lies where it lay: `conv`)
    // …and what was allowed always, with what was noted on it while the list could not be read (`owes`), a Revoke among it. Asked of the list by the time of this naming (`known`), for the one that had that id before is another; its own time stays, for a Revoke is compared with that.
    // Given to it by its own name too, the two are one word: one line, and one Revoke (wordKey). Nobody asks this for the next conversation of a terminal that let one go: what stands under its name was said to that one (conversation-ops.js `copiesKnown`)
    for (const s of always) { s.principal = `agent:${id}`; delete s.copyOf; s.known = at; for (const o of s.owes || []) if (o.id === page) { o.id = id; o.at = at; } }
    if (calls.length || files.length || always.length) { save(); notifyOwner(calls.map((p) => p.id)); }
    return true;
  }
  /** …of one filed call, for its card: { id } | { unread } | { unshown }; null = no such call */
  const askerOf = (id) => { const p = state.proposals[String(id || '')]; return p ? askerNow(p) : null; };
  // r12488: the badge's count is read through the shown view (shownOf), as the cards are — a Reject still landing counts pending in both
  const notifyOwner = (changed) => { try { broadcast({ type: 'channel-api-updated', changed, pending: Object.values(state.proposals).filter((p) => shownOf(p).status === 'pending').length }); } catch {} };

  /** one call from its first line to its answer: its caller may get another name meanwhile (askerKnown) */
  const onWay = async (ctx, go) => { asking.add(ctx); try { return await go(); } finally { asking.delete(ctx); } };
  // ── THE AGENT'S VERBS (each asks the tier first; `call` again after every await) ──
  /** The credentials this conversation may use (tier ≠ none). */
  function creds(ctx) {
    const list = allCreds().map((c) => ({ ...c, ...tierNow(ctx, c.id) })).filter((c) => c.tier !== 'none');
    const mh = mountsHeldOf();   // B-f276 (r3230's table): mounts.json held — a mount's credentials are UNKNOWN, never «none granted»
    // B-a64a's third part: while Task Groups are held, the credentials held THROUGH one are not listed — said, never a silent shorter list
    return { ok: true, ...(mh ? { mountsHeld: mh } : {}), ...(groupsHeldNow() ? { groupsHeld: 'they cannot be read right now — the credentials this conversation holds through a Task Group are not listed until they read' } : tierNow(ctx, '').reading ? { groupsHeld: 'the folder of one this conversation may belong to is still being read — a credential whose grant leaves that Task Group out is not listed until it is read' } : tierNow(ctx, '').unread ? { groupsHeld: 'the ones this conversation is in could not be read just now — a credential it holds through a Task Group, or whose grant leaves one out, is not listed until they are' } : {}), creds: list.map((c) => ({ id: c.id, kind: c.kind, label: c.label, source: c.source, tier: c.tier, tierSays: F.TIER_SAYS[c.tier] || c.tier, perDay: c.perDay || F.BUDGET_DEFAULT.perDay, perMin: F.BUDGET_DEFAULT.perMin,
      // B-1e09: a storage's roads, and for rclone its remote as rclone names it (the agent writes rclone paths with it: no grammar of ours)
      ...(c.roads ? { roads: c.roads } : {}),
      ...(c.roads && c.roads.includes('rclone') ? { remote: remoteOf(c.id), rcloneUsage: `vibespace-channels api ${c.id} rclone <command> [paths first, then flags] — \`vibespace-channels api docs ${c.id}\` lists the commands by class` } : {}) })) };
  }
  /** The vendor's OWN docs + the fence summary — nothing else is "known" by VibeSpace. */
  function docs(ctx, cred) {
    { const mh = String(cred || '').startsWith('mount:') ? mountsHeldOf() : null; if (mh) return { ok: false, code: 'store-blocked', error: mh }; }   // B-f276 (r3230's table)
    const tr = tierNow(ctx, cred);
    const c = tr.tier !== 'none' && allCreds().some((x) => x.id === cred) ? credentialOf(cred) : null;
    const v = F.vendorRowOf(c);
    // B-1e09: a storage's rclone road — its lists with their reasons, the bounds, two examples and the said limits (and its remote)
    const rc = c && c.rclone ? F.rcloneDocs({ id: cred, rclone: { ...c.rclone, remote: remoteOf(cred) } }, { paced: c.paced || [], oneAtATime: !!c.oneAtATime }) : null;
    if (!v && rc) return { ok: true, cred, tier: tr.tier, tierSays: F.TIER_SAYS[tr.tier] || tr.tier, rclone: rc, budget: { perMin: F.BUDGET_DEFAULT.perMin, perDay: tr.perDay || F.BUDGET_DEFAULT.perDay } };
    if (!v) return tr.tier === 'none' ? noTier(ctx) : NOT_GRANTED();   // r9318 (4): a tier that passed with no vendor row is no unread store
    // B-4e97: the hosts the HELD token reaches; the rest named with the scopes they need (the consent is the owner's)
    const r = F.reachOf(v, c && typeof c.scopes === 'function' ? c.scopes() : null);
    return { ok: true, cred, vendor: v.label, docs: v.docs, hosts: r.reach, ...(r.needs.length ? { needsScope: r.needs, needsScopeSays: 'these hosts need a permission this account\'s sign-in did not ask for — calls there are refused (403); whether its sign-in asks for more is the user\'s decision' } : {}), tier: tr.tier, tierSays: F.TIER_SAYS[tr.tier] || tr.tier, fence: { readByPost: v.readByPost.map(String), ...(v.methodsInPath ? { methodsInPath: true, methodsInPathSays: 'this API names its method in the path: a GET or a HEAD reads only at the paths listed under readByPost too; any other is a write' } : {}), sensitive: v.sensitive.map(String), sensitiveAlso: ['DELETE', `a body over ${F.SENSITIVE_BODY / 1024} KiB`, 'an upload'], budget: { perMin: F.BUDGET_DEFAULT.perMin, perDay: tr.perDay || F.BUDGET_DEFAULT.perDay }, bodyMax: F.BODY_MAX, responseMax: F.RESPONSE_MAX }, ...(rc ? { rclone: rc } : {}) };   // B-1e09: a storage whose vendor lends its own client carries both roads (both lists)
  }
  /** ONE PROPOSAL: the FROZEN request (what the user's Approve runs), the policy, the agent's note; the oldest
   *  beyond PROPOSALS_KEEP that ended over an hour ago are dropped. The caller saves + tells the owner. */
  function fileProposal(ctx, cred, c, req, { cls, sensitive, note = null, why, extra = {}, id, bodyFile = null, at }) {   // `at`: when its conversation asked, under the id it had then (row B-8e40)
    const fz = F.freeze(req);
    const frozen = bodyFile && req.body ? { ...fz, body: null, bodyFile, bodyFacts: rawFacts(req.headers, req.body) } : fz;   // r5729: the body is its own file
    // r5730 / r5731 (lane bl-proposals): the line's words through the registry's contract — the KIND's own describer (its api row's
    // `describe`), asked HERE by the hub alone (never copied from the agent), handed at most 64 KiB of the body; kept only when it is the
    // describer's own answer (the table's words are the view's, at every draw). A view of the frozen request, outside its digest.
    const said = req.method !== 'RCLONE' && c && c.api && typeof c.api.describe === 'function' ? W.describeCall(c.api, { ...req, body: req.body && req.body.length <= 64 * 1024 ? req.body : null, bodyBytes: req.body ? req.body.length : 0, credLabel: c.label }) : null;
    state.proposals[id] = { ...(said && said.row === W.DESCRIBED_ROW ? { words: said } : {}), id, status: 'pending', cred, credLabel: c.label, kind: c.kind, at, conv: ctx.id, principal: { kind: ctx.kind, id: ctx.id, name: ctx.name || null, groups: ctx.groups || [], ...(ctx.inheritedGroups === null ? { inheritedGroups: null } : Array.isArray(ctx.inheritedGroups) && ctx.inheritedGroups.length ? { inheritedGroups: ctx.inheritedGroups } : {}), ...(ctx.groupsUnreadable === true ? { groupsUnreadable: true } : {}) }, ...(ctx.forkOf ? { copyOf: ctx.forkOf } : {}), frozen, sensitive, offersAlways: F.offersAlways({ cls, sensitive, method: req && req.method }) && ctx.nobody !== true, ...(ctx.nobody === true ? { fromNobody: true } : {}), note, why, ...extra };   // (row B-0b74: of a terminal that is nobody just now: «always» would be said to no conversation)
    const keep = Object.values(state.proposals).sort((a, b) => b.at - a.at).slice(PROPOSALS_KEEP).filter((p) => !F.callStays(p, now(), shownOf(p).status));   // r14162: a RUNNING card is never pruned; row B-46db: nor one whose end its cards may still have to tell
    for (const p of keep) delete state.proposals[p.id];
    dropBodies(keep.map((p) => p.frozen && p.frozen.bodyFile));   // r5729: removed with its proposal
    return state.proposals[id];
  }
  /** THE CALL. → the answer, `api_pending` (a proposal filed), or a refusal by name. `touch` = the chat's call row. */
  // B-f276 A2 (主开发 r487): while the channels are PAUSED nothing is fetched or sent on a channels credential — a call and an
  // approval refused BY NAME (store-blocked) before any vendor request; a lent mount's credential is not the channels'
  // B-f276 family unit 2 (round wgbjnr750's MUST — MS1's second road): a `mount:` credential while mounts.json is HELD is UNKNOWN, never
  // «gone»: a person's Approve / Resubmit and an agent's call are refused BY NAME before anything changes (the card stays pending, the
  // press works after the lift) — the sweep's road was cured in commit 2
  const mountsHeldOf = () => { try { const m = getMounts(); return m && typeof m.unreadWords === 'function' ? m.unreadWords() || null : null; } catch { return null; } };
  const pausedOf = (cred) => { if (String(cred || '').startsWith('mount:')) { const w = mountsHeldOf(); return w ? { error: w, code: 'storage_unread' } : null; } const e = eng(); return e && typeof e.pausedState === 'function' ? e.pausedState() : null; };
  /** r5809 (lane bl-proposals): A CALL UNDER THE HOUR IS SHOWN to the person where they are — a notice on every client, NOTHING in For you.
   *  FOLDED, NEVER DROPPED: the first call after a quiet spell is said at once; the calls within `hourFoldMs` after it are counted into ONE
   *  more notice at its end; every notice its own key (the server's notice says a key once). */
  const hourFolds = new Map();
  let hourSeq = 0;
  const hourRan = new Map();   // r5931 (h): the calls each window sent (its key: account, conversation, class, start) — this process's count
  const hourKey = (cred, conv, cls, at) => `${cred}|${conv}|${cls}|${at}`;
  const HOUR_ONE = 'Ran under your hour: {what} ({left} min left). Revoke it in {account}\'s API access.';
  const HOUR_MANY = 'Ran {n} more under your hour through {account} ({left} min left). Revoke it in {account}\'s API access.';
  // r5931 M4: a call the hour SENT is shown whether or not it ended well — one that did not is said at once, alone (never folded)
  const HOUR_FAILED = Object.freeze({
    status: 'Sent under your hour, and the vendor answered {status}: {what} ({left} min left). Revoke it in {account}\'s API access.',
    unreachable: 'Sent under your hour, but no answer came in time — it may have run: {what} ({left} min left). Revoke it in {account}\'s API access.',
    withheld: 'Sent under your hour; its answer was withheld because the access ended meanwhile: {what}. Revoke it in {account}\'s API access.',
  });
  /** r5931 M4: did the call reach (or may it have reached) the vendor? A status or a withheld answer: it did; no answer in time: it may
   *  have; any other refusal of run() came before the one fetch */
  const sentOf = (r) => !!r && (r.ok || r.status != null || r.withheld === true || r.code === 'api_vendor_unreachable');   // r5982 (e): reached (a status, a withheld answer) or MAY have been (no answer in time) — nothing else
  // G3: `owed` — the call's line is not on disk yet: the person reads that too, right after the hour's notice. r11877 S3: FOLDED LIKE ITS
  // SIBLINGS — the first after a quiet spell at once, the owed lines within `hourFoldMs` after it counted into ONE more notice at its end
  // (a storage that does not answer: one notice and its count, never one more notice an upload)
  const HOUR_LOG_OWED = 'Its line in {account}\'s API log is not on disk yet (the storage did not write it); it is kept and written when the storage can.';
  const HOUR_LOG_OWED_MORE = Object.freeze({
    one: 'One more call under your hour: its line in {account}\'s API log is not on disk yet (the storage did not write it); it is kept and written when the storage can.',
    many: '{n} more calls under your hour: their lines in {account}\'s API log are not on disk yet (the storage did not write them); they are kept and written when the storage can.',
  });
  const owedFolds = new Map();
  function hourSaid(ctx, cred, c, req, h, r = { ok: true }, { owed = false } = {}) {
    if (typeof notice !== 'function') return;
    const k = `${cred}|${ctx.id}|${h.cls}`, account = (c && c.label) || cred, left = () => Math.max(1, Math.round((h.until - now()) / 60e3));
    // (g) a notice's key is its own and the server's sent-notices table never keeps it (`keep: false` — it would grow by one a call)
    // B-ae8c step two (A2): the journal's twin — the hour's code (owed, a call, calls, or the failure's why) and its figures (the vendor's
    // status, how many more, the minutes left); never the call's words nor the credential's label (the key holds its id)
    const hourCode = (key) => (key === HOUR_LOG_OWED || key === HOUR_LOG_OWED_MORE.one || key === HOUR_LOG_OWED_MORE.many ? 'owed' : key === HOUR_ONE ? 'call' : key === HOUR_MANY ? 'calls' : (Object.keys(HOUR_FAILED).find((x) => HOUR_FAILED[x] === key) || 'hour'));
    const hourTwin = (key, p = {}) => [hourCode(key), p.status ? `status ${p.status}` : '', p.n ? `${p.n} more` : '', p.left != null ? `${p.left} min left` : ''].filter(Boolean).join(', ');
    const say = (key, params) => { try { notice(`api-hour:${k}:${now()}:${++hourSeq}`, W.fillWords(key, params), { level: 1, i18n: { key, params }, keep: false, journal: hourTwin(key, params) }); } catch (e) { log.warn?.('[channel-api] the hour\'s notice failed:', e && e.message); } };
    const w = W.describeCall(c && c.api, { ...req, credLabel: account });
    const what = W.fillWords(w.text ? w.text.en : w.key, w.params || {});
    const owedSay = () => {
      if (!owed) return;
      const o = owedFolds.get(k);
      if (o) { o.n++; return; }
      say(HOUR_LOG_OWED, { account });
      const fold = { n: 0, timer: foldTimer(() => { owedFolds.delete(k); if (fold.n) say(fold.n === 1 ? HOUR_LOG_OWED_MORE.one : HOUR_LOG_OWED_MORE.many, { n: fold.n, account }); }, hourFoldMs) };
      if (fold.timer && fold.timer.unref) fold.timer.unref();
      owedFolds.set(k, fold);
    };
    // a vendor's 4xx / 5xx reaches the agent as data: for the person it did not end well
    if (!r.ok || Number(r.status) >= 400) { const why = r.withheld ? 'withheld' : r.status ? 'status' : 'unreachable'; say(HOUR_FAILED[why], { what, left: left(), account, ...(why === 'status' ? { status: String(r.status) } : {}) }); return owedSay(); }
    const f = hourFolds.get(k);
    if (f) { f.n++; return owedSay(); }
    say(HOUR_ONE, { what, left: left(), account });
    const fold = { n: 0, timer: foldTimer(() => { hourFolds.delete(k); if (fold.n) say(HOUR_MANY, { n: fold.n, account, left: left() }); }, hourFoldMs) };
    if (fold.timer && fold.timer.unref) fold.timer.unref();
    hourFolds.set(k, fold);
    owedSay();
  }
  /** r5982 (a): THE HOUR DOES NOT COME BACK WHEN ACCESS COMES BACK, by any road (a Task Group left, an exception added): a call judged
   *  WITHOUT the access (no tier, or read only) ends this conversation's windows on the account through the window's own door — never on
   *  a tier that is unknown only because Task Groups are held unread (nothing ends on an unknown) */
  function endHourOf(ctx, cred) {
    try {
      const e = eng();
      if (!e || typeof e.apiEntryOf !== 'function' || typeof e.setApiWindow !== 'function' || heldTierUnknown(ctx, cred)) return;
      const ent = e.apiEntryOf(cred, ctx);
      if (!ent || !Array.isArray(ent.windows) || !ent.windows.length) return;   // the common case: no window, nothing asked
      const tier = tierNow(ctx, cred).tier;
      if (tier !== 'none' && tier !== 'read' || !allCreds().some((x) => x.id === cred)) return;
      Promise.resolve(e.setApiWindow(cred, { kind: 'agent', id: ctx.id }, (entry) => ({ ok: true, entry: G.HOUR.reduce((x, cls) => WIN.close(x, cls), entry) }), { by: 'access-ended' })).catch((err) => log.warn?.('[channel-api] an hour whose access ended did not end:', err && err.message));
    } catch (err) { log.warn?.('[channel-api] an hour whose access ended did not end:', err && err.message); }
  }
  /** B-1e09 (主开发 r14128 §3–§4): AN RCLONE COMMAND on a storage — judged by the PURE lists under the SAME tiers, cards, budget and
   *  audit line as a raw call (the frozen record: method RCLONE, the credential as its host, the command as its path; the caller's
   *  directory rides in a header the digest covers, so an approved card runs where it was asked). A conversation on another machine
   *  is not served yet (device_road_later).
   *  Row B-b9e9 (主开发 r16388): A DOWNLOAD IS WRITTEN ON THIS MACHINE, so the place it lands in decides its class, and the hub judges it
   *  (channel-download-place.js), its --backup-dir with it. Not a read there = a change on every step below: the tier, the card, the kept line.
   *  THE CONVERSATION'S MODE (src/mode-reach.js, by the agent's route): `modeSays(at)` = its refusal where the mode changes nothing; `modeKeeps(at, look)` = the one where its promise is its FOLDER (主开发 r17002 / r17035) and
   *  nobody was asked. There a command that would run WITH NO CARD changes only places inside the conversation's own folder, the temp folder and ~/Downloads, each looked at; one whose words name no place is refused too.
   *  Not by the command's name: under Full trust none of them has a card. Where a card comes, a person's yes counts, as ever */
  async function callRclone(ctx, input, cred, c, tr, line, cameAt) {
    const asked = { method: 'RCLONE', host: cred, path: String((input.rclone || [])[0] || '').slice(0, 60), query: [] };
    if (input.remote === true) { line(asked, { verdict: 'refused', code: 'device_road_later' }); return { ok: false, code: 'device_road_later', error: 'a direct run for a conversation on another machine is not here yet — a run starts for conversations on this machine only' }; }
    const v = F.validateRclone(c, input.rclone, { paced: c.paced || [] });
    if (!v.ok) { line(asked, { verdict: 'refused', code: v.code }); return v; }
    // the asking conversation's mode (src/mode-reach.js, asked by the agent's route): where it changes nothing, a command that changes something ON THIS MACHINE is refused by name, before any place is looked at and before any card
    const at = F.rcloneChangesHere(input.rclone, (c.rclone && c.rclone.name) || 'VS', { kind: (c.rclone && c.rclone.kind) || null });
    const nothing = () => { const no = at.here !== 'nothing' && typeof input.modeSays === 'function' ? input.modeSays(at) : null; return no && { ok: false, code: no.code, error: no.error }; };
    const changesNothing = () => { const no = nothing(); if (no) line(v.req, { verdict: 'refused', code: no.code }); return no; };
    { const no = changesNothing(); if (no) return no; }
    // r14130 M4 (a): a run with NO absolute folder is refused by name — never the hub's own folder (the CLI always hands one; a card carries its own)
    const cwd = typeof input.cwd === 'string' && path.isAbsolute(input.cwd) && input.cwd.length <= 4096 ? input.cwd : null;
    if (!cwd) { line(asked, { verdict: 'refused', code: 'cwd_refused' }); return { ok: false, code: 'cwd_refused', error: 'the run\'s folder is not an absolute path here — run the command from your own folder (the CLI hands it); nothing ran' }; }
    let req = { ...v.req, headers: { 'x-rclone-cwd': cwd } };
    // r14130 M2: NO SHAPE for a command in this unit (a shape over a command line swallows words: one approved command would stand for another)
    let cls = v.cls, unlooked = null, look = null, landsSay = v.form ? ` — this copy is a change by its words: ${v.form}` : '';
    const touch = { op: 'api', adapterId: cred, title: `rclone ${req.path}`.slice(0, 200), kind: c.kind };
    /** one look at places of this machine → the refusal that ends the call here, or null (`look` holds what it said) */
    const looked = async (asks) => {
      // r16409 C5: the budget first (and again below, after the look): a conversation that has spent it costs the hub's file workers nothing
      const spent = F.budgetCheck(stamps.get(`${cred}|${ctx.id}`) || [], now(), { perDay: tr.perDay });
      if (!spent.ok) { line(req, { verdict: 'refused', code: spent.code }); return { ...spent, touch }; }
      try { look = typeof downloadPlace === 'function' ? await downloadPlace({ ...asks, cwd, folder: typeof input.folder === 'string' ? input.folder : null }) : null; } catch { look = null; }
      look = look || { ok: false };
      // the look is an await: the mode and the tier are asked again, and a caller who left files no card
      if (input.signal && input.signal.aborted) { line(req, { verdict: 'refused', code: 'caller-gone' }); return { ok: false, started: false, code: 'caller-gone', error: 'the asking call ended while the places it names were looked at — nothing ran' }; }
      { const no = changesNothing(); if (no) return no; }
      tr = tierNow(ctx, cred);
      if (tr.tier === 'none') { const no = noTier(ctx); line(req, { verdict: 'refused', code: no.code }); return no; }
      return null;
    };
    if (typeof v.lands === 'string') {
      const end = await looked({ target: v.lands, file: v.cmd === 'copyto', backups: v.backups });
      // the card says where the links lead too, in the frozen record (the digest covers it), beside the folder it runs in
      if (look && look.ok !== true) { cls = 'write'; req = { ...req, headers: { ...req.headers, 'x-rclone-lands': look.lands || 'a place that could not be told when it was asked' } }; landsSay = ` — this download is a change: ${look.why || 'where it would land could not be judged now'}`; unlooked = look.busy === true ? look.why : null; }
      if (end) return end;
    }
    // a download with a flag behind its paths that is not read here: by its class a read, and nobody can say what else it writes. In a mode that keeps to its folder it is a change like any other whose words do not say.
    // One with such a flag BEFORE its paths is a change by its words, and there the flag's place is not what would help: the first refusal names the step that is right in this mode (主开发 r17094)
    const untold = at.here !== 'nothing' && !at.places && typeof input.modeKeeps === 'function' && !!input.modeKeeps(at, null);
    if (untold && (cls === 'read' || v.form === F.RCLONE_FORM.order)) { cls = 'write'; landsSay = ` — in your conversation's mode this command is a change: it ${at.why}. ${at.form} Where that cannot be done, tell your user.`; }
    const judged = (tier) => F.verdict({ tier, cls, sensitive: v.sensitive }), runsAt = (tier) => { const x = judged(tier); return x.ok && x.action !== 'propose'; };   // row B-e14b: ONE judgement for every look at the level, here and just before the start
    const runsUnasked = () => runsAt(tr.tier);
    const keeps = (o) => (typeof input.modeKeeps === 'function' && at.here !== 'nothing' && runsUnasked() ? input.modeKeeps(at, o) : null);
    const kept = () => (at.places && look && look.ok === true ? null : keeps(at.places ? look || { ok: false } : null));
    if (keeps()) {
      if (at.places && !look) { const end = await looked({ places: at.places }); if (end) return end; }   // a download's own places were looked at above, all of them
      const no = kept();
      if (no && at.places && look.busy === true) { line(req, { verdict: 'refused', code: 'place_busy' }); return { ok: false, code: 'place_busy', error: `${look.said} — nothing ran`, touch }; }
      if (no) { line(req, { verdict: 'refused', code: no.code }); return { ok: false, code: no.code, error: no.error, touch }; }
    }
    const vd = judged(tr.tier);
    // r16453: no file worker was free, so nothing is known against the place: a refusal to try again, and NO card (the second try runs as a read, and
    // the card left behind would download it once more). Where a change runs without asking, it runs
    if (unlooked && (!vd.ok || vd.action === 'propose')) { line(req, { verdict: 'refused', code: 'place_busy' }); return { ok: false, code: 'place_busy', error: `${unlooked} — nothing ran`, touch }; }
    if (!vd.ok) { line(req, { verdict: 'refused', code: vd.code }); return { ...vd, error: `${vd.error}${landsSay}`, touch }; }
    const bs = F.budgetCheck(stamps.get(`${cred}|${ctx.id}`) || [], now(), { perDay: tr.perDay });
    if (!bs.ok) { line(req, { verdict: 'refused', code: bs.code }); return { ...bs, touch }; }
    if (vd.action === 'propose' && ctx.copyWaits) { line(req, { verdict: 'refused', code: COPY_WAITS.code }); return { ...COPY_WAITS, touch }; }
    if (vd.action === 'propose') {
      // r14130 M8: A CARD SHOWS WHAT RUNS — where a card is to be drawn, a word that holds hidden or direction-changing characters is refused
      // by name (the vault run door's own helper and words); only on this road: such a name still lists and reads
      if ([...input.rclone, ...Object.values(req.headers)].some((x) => HC.hiddenCharsOf(String(x), { max: 1 }).length)) { line(asked, { verdict: 'refused', code: 'hidden_chars' }); return { ok: false, code: 'hidden_chars', error: 'the command holds characters that show differently than they run (control or direction marks) — refused: a card must show what runs', touch }; }
      if (hold.held()) { line(req, { verdict: 'refused', code: 'api_unread' }); return { ...heldRefusal(), touch }; }
      const { n: waiting, no: unsaid } = waitingOf(ctx, cred, cameAt);
      if (unsaid) { line(req, { verdict: 'refused', code: unsaid.code }); return { ...unsaid, touch }; }
      if (F.PENDING_MAX <= waiting) { line(req, { verdict: 'refused', code: 'api_budget' }); return { ok: false, code: 'api_budget', error: `${waiting} of your API proposals on this credential wait for the user already — \`vibespace-channels api proposals\` lists them`, touch }; }
      stamps.set(`${cred}|${ctx.id}`, [...bs.stamps, now()]);
      const id = fileProposal(ctx, cred, c, req, { cls, sensitive: v.sensitive, note: typeof input.why === 'string' && input.why.trim() ? input.why.trim().slice(0, 200) : null, why: vd.why, id: newId(), bodyFile: null, at: cameAt }).id;
      save(); notifyOwner([id]);
      line(req, { verdict: 'proposed', proposal: id });
      return { ok: false, code: 'api_pending', error: `this command waits for the user's approval (${v.sensitive ? `sensitive: ${v.sensitive}; your tier is ${F.TIER_SAYS[tr.tier] || tr.tier} — only Full trust (write-all) runs a sensitive command without asking` : `a change under ${F.TIER_SAYS[tr.tier] || tr.tier}`})${landsSay}`, proposal: proposalView(state.proposals[id]), touch: { ...touch, proposalId: id } };   // the row names its card, as an http call's does: the chat draws it there
    }
    const stamped = now(); stamps.set(`${cred}|${ctx.id}`, [...bs.stamps, stamped]);
    const callAt = Date.now();
    const askStop = input.signal && typeof input.signal.addEventListener === 'function' ? input.signal : null;   // the asking call's own stop
    // the mode once more, where nothing waits any longer: the run's folder is looked at first, and a first run on a storage can wait for its sign-in
    // (a mode in which nothing was held to a folder, narrowed on the way: no place was looked at, so nothing is known against one)
    const modeAgain = () => { const no = nothing(); if (no) return no; if (at.places && !look && keeps()) return { ok: false, code: 'place_busy', error: 'the mode was changed while this command was on its way, and where it writes was not looked at for the new one. Nothing ran: run it again' }; const k = kept(); return k && { ok: false, code: k.code, error: k.error }; };
    const r = await runRclone(ctx, cred, c, req, { cwd, signal: askStop, stands: runsAt, modeAgain });
    // row B-e14b: the level went down while it waited to start, and no longer covers it: nothing ran, and it is judged as a command that comes behind that (refused, or a card). A level made HIGHER meanwhile changes nothing: the look of now lets run what ran before
    // The same where the access was taken away in that wait (which stops it) and given back, narrower or not. A level that is less only because a Task Group cannot be read just now was lowered by nobody, and is not called so
    if (r.code === JUDGE_AGAIN || (r.started !== true && r.code === 'access-ended' && tierNow(ctx, cred).tier !== 'none')) {
      unstamp(ctx, cred, stamped);
      const t = tierNow(ctx, cred), unread = t.unknown === true && !!t.waits, a = await call(ctx, input, cameAt);
      return unread ? a : loweredSays(a);
    }
    const trusted = vd.why === 'write-all' && v.sensitive ? { trust: 'write-all', sensitive: v.sensitive } : {};
    const ran = r.started === true;
    // r14146 R4: a command that STARTED is a line that says it ran (exit-N, or ended:<why> — its bound, the caller leaving, a lock); a
    // change's or a delete's line is KEPT as the http road keeps a write's (below: owed until it is on disk)
    const ranFile = line(req, { verdict: ran ? 'ok' : 'refused', code: rcloneFateCode(r), status: r.exitCode != null ? r.exitCode : null, bytes: r.bytes || 0, ms: r.ms || 0, ...trusted }, cls === 'write' && ran ? { keep: true } : undefined);
    const owed = cls === 'write' && ran && !(await lineLanded(ranFile, { until: F.TIMEOUT_MS + callAt })) ? LOG_OWED : null;
    if (!ran && tierNow(ctx, cred).tier === 'none') { const no = noTier(ctx); return no.code === 'api_not_granted' ? loweredSays(no) : no; }   // row B-e14b: taken away while it waited (Task Groups that do not read now have words of their own)
    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran }), ...(ran ? { started: true, ...(r.ended ? { ended: r.ended } : {}), withheld: true } : {}), ...(owed || {}) };
    return { ...r, ...(owed || {}), touch: { ...touch, ...(trusted.trust ? { trust: 'write-all' } : {}) } };
  }
  async function call(ctx, input = {}, cameAt = null) {
    if (cameAt === null) cameAt = now();   // row B-8e40: the caller has the id it came with as of NOW; a change may land in any wait below. (Never as a default above: the census of who reads a vendor's body, test-vendor-whitelist §14, sees no function whose parameter list holds a call)
    const cred = String(input.cred || '');
    { const pz = pausedOf(cred); if (pz) return { ok: false, code: 'store-blocked', error: pz.error }; }
    const line = (req, extra, o) => audit(cred, F.auditLine({ at: now(), principal: ctx, conv: ctx.id, cred, req, ...extra }), o);
    const asked = () => ({ method: String(input.method || '').toUpperCase().slice(0, 8), host: null, path: String(input.path || '').slice(0, 200), query: [] });
    endHourOf(ctx, cred);   // r5982 (a): the hour of a conversation judged WITHOUT its access ends here (its own statement: the ungranted branch below only logs)
    // a call on a credential this conversation holds no access to is a refused call too — its line in THAT credential's
    // log (the owner sees who asked); an id that names no credential writes nothing (no file for a made-up id), and
    // the agent's answer is the same either way (no existence oracle). The branch only logs (test-vendor-whitelist §14).
    const tr = tierNow(ctx, cred);
    endOwnShapes(ctx, cred, tr);   // r9318 (2): a stopped conversation's shape ends at its own known not-member read
    const c = tr.tier !== 'none' ? credentialOf(cred) : null;
    if (!c) { const no = noTier(ctx); if (tr.tier === 'none' && allCreds().some((x) => x.id === cred)) line(asked(), { verdict: 'refused', code: no.code }); return no; }
    if (Array.isArray(input.rclone)) return callRclone(ctx, input, cred, c, tr, line, cameAt);   // B-1e09: the storage's direct road
    // r14146: an http call on a storage whose ONE road is rclone — the refusal names that road
    if (!c.api && c.rclone) { line(asked(), { verdict: 'refused', code: 'api_cred_unsupported' }); return { ok: false, code: 'api_cred_unsupported', error: `this storage has no http API here — its one road is rclone: vibespace-channels api ${cred} rclone <command> (vibespace-channels api docs ${cred} lists the commands)` }; }
    const v = F.validateRequest(c, input);
    if (!v.ok) { line(asked(), { verdict: 'refused', code: v.code }); return v; }
    const req = v.req;
    // the asking conversation's mode (src/mode-reach.js, asked by the agent's route), where the tool says it saves the answer in a file: refused by name before the budget, a card and the vendor
    { const no = input.saves === true && typeof input.modeSays === 'function' ? input.modeSays({ here: 'saves' }) : null; if (no) { line(req, { verdict: 'refused', code: no.code }); return { ok: false, code: no.code, error: no.error }; } }
    const cls = F.classOf(c, req), sensitive = F.sensitiveOf(c, req), shape = F.shapeOf(req);
    const judged = (tier) => F.verdict({ tier, cls, sensitive, shape, shapes: shapesOf(ctx, cred, cameAt), method: F.listJudged(c, req) ? req.method : null });   // row B-0b74: ONE judgement for the two looks, here and before it goes out (`stands`): a rule that stood in one alone would have it judged again without end
    const vd = judged(tr.tier);   // 主开发 r11562 / r11624 V1: a call its row's LIST judged says where the reads are listed
    const touch = { op: 'api', adapterId: cred, title: `${req.method} ${req.path}`, kind: c.kind };
    // B-3774 (b) (主开发 r7855): THE STREAMED READ — asked by the agent (`stream: true`), judged as every read; refused BY NAME for a write
    // (a call that writes never streams), for a read the judge would propose (never filed as a proposal), and when the person's size
    // for files fetched by themselves is Off; its bound is that size, read now
    const streamAsk = input.stream === true;
    let streamBound = null;
    if (streamAsk) {
      try { streamBound = Number(eng() && typeof eng().apiStreamBound === 'function' ? eng().apiStreamBound() : 0); } catch { streamBound = 0; }
      const sr = (req.method === 'HEAD' ? { ok: false, code: 'api_stream_head', error: 'a HEAD answer has no body to keep as a file — nothing was sent; ask it without --stream' } : null) || (c.source === 'mount' ? { ok: false, code: 'api_stream_mount', error: 'a streamed read keeps its file under a connected Channels account, and a storage mount\'s lent sign-in belongs to no such account — nothing was sent; ask it without --stream (its answer then comes in the reply)' } : null) || F.streamRefusal(cls, streamBound) || (vd.ok && vd.action === 'propose' ? { ok: false, code: 'api_stream_needs_approval', error: 'this read waits for the user\'s approval, and a streamed read is never filed as a proposal — nothing was sent; ask it without --stream (its answer then comes in the reply)' } : null);
      if (sr) { line(req, { verdict: 'refused', code: sr.code }); return { ...sr, touch }; }
    }
    if (!vd.ok) { line(req, { verdict: 'refused', code: vd.code }); return { ...vd, touch }; }
    const bs = F.budgetCheck(stamps.get(`${cred}|${ctx.id}`) || [], now(), { perDay: tr.perDay });
    if (!bs.ok) { line(req, { verdict: 'refused', code: bs.code }); return { ...bs, touch }; }
    // r5809 (lane bl-proposals): «ALLOW <CLASS> FOR 1 HOUR» — a call the judge would propose, of an hour class by what it DOES (the card's own
    // classOf: an override or a delete never is one), RUNS under a LIVE window of THIS conversation on THIS account (its own entry, its one
    // reader): no card, nothing in For you, a notice on every client, its line «by window:<class>»; the budget and the vendor's meter as ever
    let underHour = null;
    if (vd.action === 'propose') {
      const hcls = G.classOf({ method: req.method, headers: req.headers, sensitive: sensitive || null });
      const ent = G.HOUR.includes(hcls) && eng() && typeof eng().apiEntryOf === 'function' ? eng().apiEntryOf(cred, ctx) : null;
      const lw = ent ? WIN.live(ent, hcls, now()) : null;
      // r5931 (a): THE HOUR ADMITS WHAT ITS WORDS NAME — «uploads»: a body carrying at least one FILE part, or an upload path; any other
      // multipart write waits for its card as before (the honest call that is not an upload)
      const uploads = () => hcls !== 'upload' || /(^|\/)uploads?(\/|$)/i.test(req.path) || (((F.bodyPartsOf(req.headers, req.body) || {}).parts) || []).some((x) => x && x.file != null);   // r5982 (d) / (e): asked only under a live window; a path SEGMENT «upload(s)»
      if (lw && uploads()) underHour = { cls: hcls, until: lw.until, at: lw.at };
    }
    if (vd.action === 'propose' && !underHour && ctx.copyWaits) { line(req, { verdict: 'refused', code: COPY_WAITS.code }); return { ...COPY_WAITS, touch }; }
    if (vd.action === 'propose' && !underHour && hold.held()) { line(req, { verdict: 'refused', code: 'api_unread' }); return { ...heldRefusal(), touch }; }   // r3005: held — no proposal filed into an unread list
    if (vd.action === 'propose' && !underHour) {
      // a proposal is a call of the budget, and one conversation keeps at most PENDING_MAX waiting (verify r1 M2)
      const { n: waiting, no: unsaid } = waitingOf(ctx, cred, cameAt);
      if (unsaid) { line(req, { verdict: 'refused', code: unsaid.code }); return { ...unsaid, touch }; }
      if (waiting >= F.PENDING_MAX) { line(req, { verdict: 'refused', code: 'api_budget' }); return { ok: false, code: 'api_budget', error: `${waiting} of your API proposals on this credential wait for the user already — \`vibespace-channels api wait <id>\` until one is decided`, touch }; }
      // r5729: the body is KEPT in its own file before the record names it (off the loop); after that await the tier, the hold and the
      // waiting count are asked again (a revoke, a hold, a second call may have landed meanwhile)
      let bodyFile = null;
      const nid = newId();
      if (req.body && req.body.length) {
        filing.add(nid);
        try { bodyFile = await keepBody(nid, req.body); } finally { filing.delete(nid); }
        if (!bodyFile) { line(req, { verdict: 'refused', code: 'api_body_not_kept' }); return { ok: false, code: 'api_body_not_kept', error: 'the call\'s body could not be kept on disk for the user\'s decision (the storage did not write it) — nothing was filed; call again', touch }; }
        const b2 = F.budgetCheck(stamps.get(`${cred}|${ctx.id}`) || [], now(), { perDay: tierNow(ctx, cred).perDay });   // r5729 (b): the budget asked AGAIN (calls in parallel)
        const w2 = waitingOf(ctx, cred, cameAt), gone = tierNow(ctx, cred).tier === 'none' ? noTier(ctx) : hold.held() ? heldRefusal() : !b2.ok ? b2 : w2.no ? w2.no : w2.n >= F.PENDING_MAX ? { ok: false, code: 'api_budget', error: `${F.PENDING_MAX} of your API proposals on this credential wait for the user already — \`vibespace-channels api wait <id>\` until one is decided` } : null;
        if (gone) { dropBodies([bodyFile]); line(req, { verdict: 'refused', code: gone.code }); return { ...gone, touch }; }
      }
      stamps.set(`${cred}|${ctx.id}`, [...(stamps.get(`${cred}|${ctx.id}`) || bs.stamps), now()]);
      const id = fileProposal(ctx, cred, c, req, { cls, sensitive, note: typeof input.why === 'string' && input.why.trim() ? input.why.trim().slice(0, 200) : null, why: vd.why, id: nid, bodyFile, at: cameAt }).id;
      save(); notifyOwner([id]);
      line(req, { verdict: 'proposed', proposal: id, bodySha: req.body ? crypto.createHash('sha256').update(req.body).digest('hex') : null });
      return { ok: false, code: 'api_pending', error: `this call waits for the user's approval (${sensitive ? `sensitive: ${sensitive}; your tier is ${F.TIER_SAYS[tr.tier] || tr.tier} — only Full trust (write-all) runs a sensitive call without asking` : `a write under "ask each"${F.listJudged(c, req) ? `; ${F.readsSay(req.method)}` : ''}`}) — proposal ${id}; \`vibespace-channels api wait ${id}\` prints the outcome`, proposal: proposalView(state.proposals[id], { agent: true }), touch: { ...touch, proposalId: id } };
    }
    const g = c.gate();
    if (g) { line(req, { verdict: 'refused', code: 'api_budget' }); return { ...g, code: 'api_budget', touch }; }
    const stands = () => { const x = judged(tierNow(ctx, cred).tier); return x.ok && (x.action !== 'propose' || (!!underHour && !!WIN.live(eng().apiEntryOf(cred, ctx), underHour.cls, now()))); };
    const stamped = now(); stamps.set(`${cred}|${ctx.id}`, [...bs.stamps, stamped]);
    const callAt = Date.now();   // G6: the call's own deadline is this instant + F.TIMEOUT_MS (the vendor fetch's)
    // r8348: the stream carries the hub's own session key (the orphans' judge) and the asking call's stop
    const r = await run(ctx, cred, c, req, null, streamAsk ? { bound: streamBound, id: newId(), sess: typeof input.sess === 'string' && input.sess ? input.sess.slice(0, 200) : null, signal: input.signal && typeof input.signal.addEventListener === 'function' ? input.signal : null } : null, { at: cameAt, stands });
    if (r.code === JUDGE_AGAIN) { unstamp(ctx, cred, stamped); return call(ctx, input, cameAt); }   // row B-0b74: what let it run was taken away on the way: nothing was sent, and it is judged as a call that comes behind that
    const trusted = vd.why === 'write-all' && sensitive ? { trust: 'write-all', sensitive } : {};   // 完全信任 · 敏感 on the log line and the chat row
    const sent = sentOf(r), awaited = cls === 'write' && sent;
    if (underHour && sent) { const t1 = now(); for (const [k0, v0] of hourRan) if (!(v0.until > t1)) hourRan.delete(k0); const hk = hourKey(cred, ctx.id, underHour.cls, underHour.at); hourRan.set(hk, { n: ((hourRan.get(hk) || {}).n || 0) + 1, until: underHour.until }); }   // r5931 M4 / (h): every call it sent, counted; r5982 (e): an ended window's count leaves
    const ranFile = line(req, { verdict: r.ok ? 'ok' : r.withheld ? 'withheld' : 'refused', code: r.ok ? null : r.code, status: r.status || null, bytes: r.bytes || 0, ms: r.ms || 0, bodySha: req.body ? crypto.createHash('sha256').update(req.body).digest('hex') : null, ...trusted, redirect: r.ok ? null : r.to ? { to: r.to, why: r.why } : null, ...(underHour ? { by: `window:${underHour.cls}` } : {}) }, { keep: awaited });   // r5809: a call the hour admitted says so; G5: a write's line is KEPT
    // B-574d family 2 (主开发 r11418 / r11498): a WRITE that reached the vendor (or may have) answers only once its line is on disk — the
    // line is written after the vendor's reply, as before; a read (a streamed read among them: a write never streams) rides the writer's pace;
    // the access taken away during the run answers «it ran» (noTier, B-a64a) and carries the owed line too
    const owed = awaited && !(await lineLanded(ranFile, { until: callAt + F.TIMEOUT_MS })) ? LOG_OWED : null;
    // G3 (主开发 r11562): THE HOUR's NOTICE COMES AFTER ITS LINE — said once the line landed, or with the owed word (a kill before the
    // landing never leaves a notice the person saw with no line)
    if (underHour && sent) hourSaid(ctx, cred, c, req, underHour, r, { owed: !!owed });
    if (tierNow(ctx, cred).tier === 'none') return { ...noTier(ctx, { ran: sent }), ...(owed || {}) };
    return { ...r, ...(owed || {}), touch: { ...touch, count: r.status || 0, ...(trusted.trust ? { trust: 'write-all' } : {}) } };
  }
  // G2: an approved card's run whose line its press's flush left — {f, lid} by proposal id, until the journal no longer holds that line
  // (it landed); memory only (an ordered stop lands it; a restart has none owed). r11877 S4: `lineOwedOf(id)` — the agent's receipt
  // message (src/server/channel-api-cards.js, the road when the agent does not wait) reads it too
  const owedRuns = new Map();
  // r11881: A LINE's VERDICT IS READ FROM ITS JOURNAL — still in the pending part (not known on disk), by the line's own id
  const lineHeld = (f, lid) => auditJournal(f).pending().some((t) => t.includes(`"id":"${lid}"`));
  const runLineOwed = (id) => { const o = owedRuns.get(id); if (!o) return false; if (lineHeld(o.f, o.lid)) return true; owedRuns.delete(id); return false; };
  /** One of the caller's OWN proposals (its outcome, for `wait`); another's = the uniform not-found. */
  function proposalFor(ctx, id) {
    if (hold.held()) return heldRefusal();
    const p = state.proposals[String(id || '')], whose = SB.doneByOne(SB.doneBy(namesNow, String(ctx.id), now(), p ? [p] : [], askedBy, () => tierNow(ctx, p.cred).tier !== 'none')), no = SB.notShownOwn(whose);   // row B-8e40
    if (no) return no;
    if (!p || whose !== 'own' || tierNow(ctx, p.cred).tier === 'none') return { ok: false, code: 'not-found', error: 'no such API proposal of yours' };
    return { ok: true, proposal: proposalView(p, { agent: true }), ...(runLineOwed(p.id) ? LOG_OWED : {}) };
  }
  /** This conversation's own audit lines on one credential. */
  function logFor(ctx, cred) {
    if (tierNow(ctx, cred).tier === 'none') return noTier(ctx);
    return { ok: true, lines: auditTail(cred, { n: 20, principal: ctx }) };
  }

  // ── THE OWNER'S VERBS (cookie routes in src/routes/channels.js; an agent bearer is refused there first) ──
  /** the kept words of one account as the person is shown them (row B-0b74): a line each under the id its conversation has now, or `unsaid` where nobody can say whose it is just now ('unread') or at all ('not-shown'): such a
   *  word lets nothing run. One that was said twice, under two ids too, is one line, and its Revoke ends all of it (revokeShape). While the list cannot be read each record is a line of its own: two under one id may be two conversations' */
  const wordKey = (s, who) => JSON.stringify([s.cred, s.shape, saidTo(s).kind, who.id || null, who.id ? null : saidTo(s).id, ...(who.unread ? [s.id] : [])]);
  const wordsShown = (cred, who) => {
    const lines = new Map(), of = state.shapes.filter((s) => s.cred === cred && !s.revoked);
    for (const s of [...of.filter((x) => x.keptHeld === true), ...of.filter((x) => x.keptHeld !== true)]) { const w = who.get(s); lines.set(wordKey(s, w), shownPrincipal({ ...(w.id ? underNow(s, w) : { ...s, unsaid: w.unread ? 'unread' : 'not-shown' }), owes: undefined, known: undefined })); }   // (of two the one that has effect; what is noted on it is the hub's own)
    return [...lines.values()];
  };
  /** row B-46db: a call that waits stands to be read however many came after it, and one that ended until its cards have told it; its status as
   *  its readers are shown it (shownOf: a press whose landing is awaited still waits) */
  const ownerListed = () => F.ownerListed(Object.values(state.proposals), now(), (p) => shownOf(p).status);
  function ownerView() {
    const e = eng();
    const rows = e && typeof e.apiGrants === 'function' ? e.apiGrants() : [];
    // B-f276 family unit 2 (the census's MS1): mounts.json HELD lends no client because it is UNREAD — the view says so (a remover
    // never reads a held store's silence as «the account was removed»)
    const mountsHeld = (() => { try { const m = getMounts(); return !!(m && typeof m.unreadWords === 'function' && m.unreadWords()); } catch { return false; } })();
    const windows = (() => { try { const t = now(); return (e && typeof e.apiWindows === 'function' ? e.apiWindows() : []).filter((w) => w.until > t).map((w) => { const h = hourRan.get(hourKey(w.cred, w.conv, w.cls, w.at)); return { ...w, ran: (h && h.n) || 0 }; }); } catch { return []; } })();   // r5809: the hour windows still open; r5931 (h): the calls each sent (this process's count)
    const holders = holdersNow(state.shapes);
    return { ...(hold.held() ? { held: hold.words(), code: 'api_unread' } : {}), ok: true, ...(mountsHeld ? { mountsHeld: true } : {}), creds: allCreds().map((c) => ({ ...c, grants: rows.filter((g) => g.scope && g.scope.id === c.id).map((g) => ({ principal: g.principal, tier: g.api, perDay: g.perDay || null })), except: e && typeof e.apiExceptOf === 'function' ? e.apiExceptOf(c.id) : [], ...(e && typeof e.apiStampOf === 'function' ? { stamp: e.apiStampOf(c.id) } : {}), shapes: wordsShown(c.id, holders), sensitive: (F.vendorRowOf(credentialOf(c.id)) || { sensitive: [] }).sensitive.map((re) => re.source), ...(c.roads && c.roads.includes('rclone') ? { rcloneSensitive: [...F.RCLONE_SENSITIVE.map((x) => `rclone ${x}`), 'move-not-plainly-in'] } : {}) })), proposals: (() => { const list = ownerListed(), who = askersNow(list); return list.map((p, i) => proposalView(p, { who: who[i] })); })(), windows };
  }
  async function setTiers(cred, list, { by = 'user', except = undefined, removeExcept = [], base = undefined } = {}) {
    const e = eng();
    if (!e || typeof e.setApiGrants !== 'function') return { ok: false, code: 'unavailable', error: 'Channels are not available' };
    if (!allCreds().some((c) => c.id === cred)) { const mh = String(cred || '').startsWith('mount:') ? mountsHeldOf() : null; return mh ? { ok: false, code: 'store-blocked', error: mh } : { ok: false, code: 'not-found', error: 'no such credential' }; }   // B-f276 (r3230's table)
    let rows;
    try { rows = (Array.isArray(list) ? list : []).filter((r) => r && r.tier && r.tier !== 'none').map((r) => F.apiGrant({ principal: r.principal, cred, tier: r.tier, perDay: r.perDay, at: now(), by, allWrite: r.allWrite === true })); }
    catch (err) { return { ok: false, code: /write_all_named_only/.test(err.message) ? 'write_all_named_only' : 'bad-request', error: err.message }; }
    const pk = (g) => `${g.principal.kind}:${g.principal.id}`;
    const standing = (l) => new Map(l.filter((g) => g && g.scope && g.scope.id === cred && F.TIERS.includes(g.api)).map((g) => [pk(g), g])), rowsNow = () => (typeof e.apiGrants === 'function' ? e.apiGrants() : []), leftOut = () => (typeof e.apiExceptOf === 'function' ? e.apiExceptOf(cred) : []).filter(Boolean);
    const was = standing(rowsNow()), wasOut = leftOut(), at0 = now();
    const before = new Set([...was].filter(([, g]) => g.api === 'write-all').map(([k]) => k));
    const r = await e.setApiGrants(cred, rows, { by, except, removeExcept: Array.isArray(removeExcept) ? removeExcept : [], base });   // lane grants-unify: «除了» — the members of a granted Task Group / All agents left out
    // a NEW 完全信任 writes its own line in the credential's API log: who holds it, when, by whom (the dialog shows it)
    let tierLines = 0;
    if (r.ok) for (const g of rows) if (g.api === 'write-all' && !before.has(`${g.principal.kind}:${g.principal.id}`) && ++tierLines) audit(cred, { at: now(), cred, principal: { kind: g.principal.kind, id: g.principal.id, name: g.principal.name || null }, conv: null, method: null, host: null, path: null, verdict: 'granted', tier: 'write-all', by: String(by).slice(0, 64) }, { keep: by === 'user' });
    // …and lowering one (any step down, a removal = none) writes the same-shaped `lowered` line (tier-verify L2)
    if (r.ok) for (const [k, g] of was) { const to = (rows.find((x) => pk(x) === k) || { api: 'none' }).api; if (F.TIERS.indexOf(to) < F.TIERS.indexOf(g.api) && ++tierLines) audit(cred, { at: now(), cred, principal: { kind: g.principal.kind, id: g.principal.id, name: g.principal.name || null }, conv: null, method: null, host: null, path: null, verdict: 'lowered', tier: to, from: g.api, by: String(by).slice(0, 64) }, { keep: by === 'user' }); }
    // a tier below "Read + write" ends that principal's always-allowed shapes — a later re-widen starts asking again (verify r1 M1)
    if (r.ok) {
      const n = state.shapes.length;
      const KEEP = ['write-ask', 'write-auto', 'write-all'];
      // the follow-owed read's must: WHILE Task Groups are held, a shape whose tier falls on an unknown group is kept (B-55dc's law: no
      // drop on an unknown answer); once they read, a tier lowered for any reason ends it — a shape recorded while held included
      // (the delta read: kept for good, a later re-widen auto-allowed with no ask; a drop only means the agent asks again)
      // only a group row (or a group left out of a row) at Read + write or above can lift the tier back — a Read-only group row decides
      // nothing here; a shape kept on the unknown is STAMPED `keptHeld`, and once the store reads the next prune drops it (row B-0b74:
      // in a hub that keeps the list of the ids, a hold makes whose it is unknown too, so it is noted for that list to judge instead: shapeStays, `owe`)
      const heldNow = require('./groups-hold.js').held();
      const has = standing(Array.isArray(r.rows) ? r.rows : rowsNow()), still = (id) => KEEP.includes(tierNow({ kind: 'agent', id, groups: [], inheritedGroups: [], groupsUnreadable: true }, cred).tier);   // (by a row that needs no group read: whoever lost one and holds another has lost nothing)
      const taken = accessTaken(was, has, wasOut, [...leftOut(), ...(Array.isArray(except) ? except : [])], KEEP).filter((id) => id === null || !still(id)).map((id) => ({ id, at: id === null ? now() + 1 : at0 }));
      if (hold.held() && taken.length) takenHeld.push({ cred, taken, own: [...has.values()].filter((g) => KEEP.includes(g.api) && g.principal.kind === 'agent').map((g) => String(g.principal.id)) });
      const mark = { stamped: false, taken, holders: holdersNow(state.shapes) };
      state.shapes = state.shapes.filter((s) => shapeStays(s, cred, heldNow, mark, KEEP));
      const landed = state.shapes.length !== n || mark.stamped ? (by === 'user' ? (await land()).landed : save()) : true;   // B-574d: the OWNER's tier change prunes the shapes — it lands before the answer (a pruned shape never comes back after a crash); S-channels: awaited
      notifyOwner([]);
      if (!landed) return { ...notOnDisk('The access was changed and its always-allowed calls ended'), ...(r.endedWindows ? { endedWindows: r.endedWindows } : {}) };   // r5041 (a): said as a Reject and a revoke say it (not-durable, 503)
    }
    // B-574d family 2: the OWNER's change of a tier is a person's decision — its lines on disk before the answer (the grant landed by
    // the engine's own road first), awaited off the loop, bounded; not landed ⇒ said by name, the journal keeps them
    if (r.ok && tierLines && by === 'user' && !(await lineLanded(credDir(cred)))) return { ...r, ...owedOf('the access was changed') };   // G9: nothing ran — its own sentence
    return r;
  }
  // a RECORDED principal (a shape, a proposal) carries the groups it was filed with — the hold rides it too (主开发 05:42Z (3): at the
  // base the model's own predicate refused these while Task Groups were held unread; a recorded list is judged under the same fact)
  // the follow-owed read: a tier that is `none` ONLY because Task Groups are held (the principal's recorded groups, read as read, would
  // reach it) is UNKNOWN — a card is never used up on it, a shape never dropped on it
  // A RECORDED group list (a proposal's principal, a shape) carries its OWN mark: recorded while Task Groups were held ⇒ its
  // groups are UNKNOWN for good — never «in no group» once the store reads (the follow-owed read's MUST: an approve after the lift
  // judged the held [] as read, and an «All agents except G» row admitted G's agent). It is judged under the hold NOW as well
  // (主开发 05:42Z (3)). An unknown that decides the tier refuses BY NAME, never «no longer holds».
  const markOf = (r) => (r && r.groupsUnreadable === true ? { groupsUnreadable: true } : {});
  const judgedCtx = (pr) => ({ kind: pr.kind, id: pr.id, name: pr.name, groups: pr.groups || [], inheritedGroups: pr.inheritedGroups === null ? null : (pr.inheritedGroups || []), ...markOf(pr), ...require('./groups-hold.js').fact() });   // lane lg-group-parents U3c: + the recorded lineage
  // the unknown DECIDES when any row of the credential is a Task Group's or leaves a Task Group out (the delta read: access that comes
  // THROUGH a group reads the held [] as a known «none» — «no longer holds» there was false too)
  // (row B-5418: …and access by a place in a team, which is another one's by the next change of it)
  const groupDecides = (cred, tiers = null) => { const e = eng(); return !!(e && typeof e.apiPlaced === 'function' && e.apiPlaced(cred, tiers)) || (e && typeof e.apiGrants === 'function' ? e.apiGrants() : []).some((g) => g && g.scope && g.scope.id === cred && (!tiers || tiers.includes(g.api)) && ((g.principal && g.principal.kind === 'group') || (Array.isArray(g.except) && g.except.some((x) => x && x.kind === 'group')))); };
  // row B-96a4: …and so does a row that waits on one group's folder (the engine's tier judge says so: `unknown` beside `reading`)
  const heldTierUnknown = (ctx, cred) => (ctx.groupsUnreadable === true && groupDecides(cred)) || waitsOn(tierNow(ctx, cred));
  /** the tier rule a kept «always allow» shape answers — setTiers' prune and the lift's (r3005). Row B-0b74: judged by the id its conversation has now (`mark.holders`: holdersNow). Not known just now: nothing ends on it;
   *  what the id it was said under holds, and whom the write that asks took an access from (`mark.taken`), is noted for the list to judge (`owe`). Never shown: it lets nothing run, and stays for the person to take away */
  let startOwed = true, liftOwed = false;   // what is owed to the words as soon as the list is known (offNames): each start judges them once, for what the hub before it found while it knew nobody's name it could not always write down; and words that read before that are judged once more
  const takenHeld = [];   // …and by a Save while the file of the words itself could not be read: noted on them as it reads (`lifted`; `own`: who had a row by name then). In memory
  /** …whom a Save of one account's access took it from (row B-0b74): the ids of the conversations it names, and null for a Task Group or every agent (whoever has moved by then may be one of those: dated behind the write). A row made less than Read + write, or held to «this group only»; an
   *  exception that was not there */
  function accessTaken(was, has, wasOut, out, KEEP) {
    const idOf = (x) => (x.kind === 'agent' || x.kind === 'conversation' ? String(x.key || x.id) : null), nameOf = (x) => `${idOf(x) || `${x.kind}:${x.id}`}${x.only === true ? ' only' : ''}`, before = new Set(wasOut.map(nameOf));
    const rows = [...was].filter(([k, g]) => { const h = has.get(k); return KEEP.includes(g.api) && !(h && KEEP.includes(h.api) && (h.principal.only !== true || g.principal.only === true)); }).map(([, g]) => g.principal);
    return [...new Set([...rows, ...out.filter((x) => x && x.kind && !before.has(nameOf(x)))].map(idOf))];
  }
  function shapeStays(s, cred, heldNow, mark, KEEP = ['write-ask', 'write-auto', 'write-all']) {
    if (s.cred !== cred || s.revoked) return true;
    if (!heldNow && s.keptHeld === true) return false;
    const who = mark.holders.get(s); if (!who.id && !who.unread) return true;
    const sc = shapeCtx(who.id ? underNow(s, who) : s), t = tierNow(sc, cred);
    if (who.unread) { mark.stamped = true; if (!(KEEP.includes(t.tier) || (waitsOn(t) && KEEP.includes(t.waits)))) oweNow(s); for (const o of mark.taken || []) owe(s, o.id, o.at, true); return true; }
    if (KEEP.includes(t.tier) || (!heldNow && waitsOn(t) && KEEP.includes(t.waits))) return true;   // row B-96a4: never ended on what is not known — while the row that waits would still hold it; its conversation's own next call, or the next change, judges it
    if (heldNow && sc.groupsUnreadable === true && groupDecides(cred, KEEP)) { if (s.keptHeld !== true) { s.keptHeld = true; mark.stamped = true; } return true; }
    return false;
  }
  /** r3005: the hold lifted — the proposals back (or, torn bytes kept aside, none), every shape judged against the tiers NOW */
  // r5729: AN OLDER RECORD's BODIES MOVE TO THEIR FILES once, off the loop — one at a time (each decoded ONCE), the digest unchanged (a
  // card already drawn stays the card); a record that changed meanwhile is left as it is (moved at the next start). Then the record is
  // handed small. A body file no proposal names (a crash between the body and its record) is removed — only after a record that READ
  let moving = null;
  function moveBodies({ sweep = false } = {}) {
    if (moving) return moving;
    moving = (async () => {
      if (hold.held()) return;
      let moved = 0;
      for (const p of Object.values(state.proposals)) {
        const f = p && p.frozen;
        if (!f || !f.body || f.bodyFile) continue;
        let buf; try { buf = Buffer.from(f.body, 'base64'); } catch { continue; }
        const name = await keepBody(p.id, buf);
        if (!name) continue;
        if (state.proposals[p.id] !== p || p.frozen !== f || hold.held()) { dropBodies([name]); continue; }
        const { body, ...rest } = f;
        p.frozen = { ...rest, body: null, bodyFile: name, bodyFacts: rawFacts(f.headers, buf) };
        moved++;
      }
      if (moved) save();
      if (!sweep || hold.held()) return;
      let list = []; try { list = await fs.promises.readdir(bodyDir); } catch { return; }
      // r5729 (a): each file is judged against the LIVE record at the moment it is removed — a call (or a resubmit) may land its body
      // while this sweep waits on an earlier removal; a hold that began meanwhile stops it
      const namedNow = (n) => Object.values(state.proposals).some((p) => p && p.frozen && p.frozen.bodyFile === n);
      for (const n of list) {
        if (hold.held()) return;
        const id = n.split('.')[0], body = n.replace(/\.\d+\.tmp$/, '');
        if (!(/\.body$/.test(n) || /\.tmp$/.test(n)) || filing.has(id) || namedNow(body)) continue;
        await fs.promises.unlink(bodyPath(n)).catch(() => {});
      }
    })().catch((e) => log.warn(`[channel-api] the proposals' bodies were not moved to their files: ${(e && e.message) || e}`)).finally(() => { moving = null; });
    return moving;
  }
  { const t = setTimeout(() => { if (startRead) moveBodies({ sweep: true }); }, 0); if (t.unref) t.unref(); }
  { const t = setTimeout(() => { if (startRead) { try { endRunningCommandsAtStart(); } catch (e) { log.warn(`[channel-api] a running command card was not ended at the start: ${(e && e.message) || e}`); } } }, 0); if (t.unref) t.unref(); }   // r14146 R3
  /** every kept word by the tiers NOW: at the lift of this file, and once more when the list is known, where it was not yet */
  function judgeWords() {
    const heldNow = require('./groups-hold.js').held(), n = state.shapes.length, mark = { stamped: false, holders: holdersNow(state.shapes) };
    for (const cred of new Set(state.shapes.map((s) => s && s.cred))) state.shapes = state.shapes.filter((s) => shapeStays(s, cred, heldNow, mark));
    if (state.shapes.length !== n || mark.stamped) save();
    if (state.shapes.some((s) => mark.holders.get(s).unread)) liftOwed = true;
  }
  function lifted(v) {
    state.proposals = (v && v.proposals) || {}; state.shapes = v && Array.isArray(v.shapes) ? v.shapes : []; state.kept = v && v.kept && typeof v.kept === 'object' && !Array.isArray(v.kept) ? v.kept : {};
    { const t = setTimeout(() => moveBodies(), 0); if (t.unref) t.unref(); }
    for (const m of takenHeld.splice(0)) for (const s of state.shapes) if (s.cred === m.cred) for (const o of m.taken) { owe(s, o.id, o.at, true); if (o.id === null && !m.own.includes(saidTo(s).id)) owe(s, saidTo(s).id, o.at, true); else if (o.id !== null && o.id === s.copyOf) owe(s, saidTo(s).id, o.at, true); }   // (nobody judged it by the id it had then: without a row of its own it goes with that access; and a copy is left out with the conversation it is made of)
    settleWords(); judgeWords();
    try { notifyOwner(Object.keys(state.proposals)); } catch { }
    try { endRunningCommandsAtStart(); } catch (e) { log.warn(`[channel-api] a running command card was not ended at the lift: ${(e && e.code) || 'an error without a code'}`); }   // r14162
  }
  const HELD_TIER_WORDS = 'Task Groups cannot be read right now, and this access depends on one — nothing ran; the card stays — decide it again once they read';
  const FILED_UNREAD_WORDS = 'This was filed while Task Groups could not be read, and this access depends on one — the agent\'s groups then are unknown, so nothing ran; reject it and let the agent ask again';
  const nowUnread = (t) => !!t && (t.reading === 'now' || t.unread === true);   // row B-96a4: the next press may know more
  const unknownRefusal = (pr) => (pr && pr.groupsUnreadable !== true && (require('./groups-hold.js').held() || nowUnread(tierNow(judgedCtx(pr), ''))) ? { ok: false, code: 'groups_unreadable', error: HELD_TIER_WORDS } : { ok: false, code: 'groups_unknown_filed', error: FILED_UNREAD_WORDS });
  const shapeCtx = (s) => { const i = String(s.principal).indexOf(':'); return { kind: s.principal.slice(0, i), id: s.principal.slice(i + 1), groups: s.groups || [], inheritedGroups: s.inheritedGroups === null ? null : (s.inheritedGroups || []), ...markOf(s), ...require('./groups-hold.js').fact(), ...(s.copyOf ? { forkOf: s.copyOf } : {}) }; };
  /** `digest` = the frozen digest the user's card was drawn from: a record that changed since (a restart over an edited
   *  file) runs nothing (verify r1 M3). */
  async function approve(id, { always = false, by = 'user', digest = null, deadline = null } = {}) {
    if (hold.held()) return heldRefusal();
    const p = state.proposals[String(id || '')];
    if (!p) return { ok: false, code: 'not-found', error: 'no such API proposal' };
    { const pz = pausedOf(p.cred); if (pz) return { ok: false, code: 'store-blocked', error: pz.error }; }   // B-f276: the card stays pending
    if (p.status !== 'pending') return { ok: false, code: 'not-pending', error: `this proposal is ${p.status} already` };
    if (!digest || digest !== (p.frozen && p.frozen.digest)) return { ok: false, code: 'api_frozen_mismatch', error: 'the card you approved is not the request on record — reopen API access… and decide the card again' };
    // r5729: a body kept in its own file is RE-READ (off the loop) and checked against the digest at the send; after that await the
    // hold, the record, its status and the card's digest are asked again (a second press, a lift, an edit may have landed meanwhile)
    let bodyKept = null;
    if (p.frozen && p.frozen.bodyFile) {
      const rb = await readBody(p.frozen.bodyFile);
      if (rb.error) return bodyUnread(rb.error, 'the card is still pending: approve it again once the storage answers');
      bodyKept = rb.buf;
      if (hold.held()) return heldRefusal();
      if (state.proposals[p.id] !== p) return { ok: false, code: 'not-found', error: 'no such API proposal' };
      { const pz = pausedOf(p.cred); if (pz) return { ok: false, code: 'store-blocked', error: pz.error }; }
      if (p.status !== 'pending') return { ok: false, code: 'not-pending', error: `this proposal is ${p.status} already` };
      if (digest !== (p.frozen && p.frozen.digest)) return { ok: false, code: 'api_frozen_mismatch', error: 'the card you approved is not the request on record — reopen API access… and decide the card again' };
    }
    const req = F.thaw(p.frozen, bodyKept);
    let ctx = askerCtx(p);   // the recorded list: its own mark + the hold now (主开发 05:42Z (3)); row B-8e40: by the id its conversation has now
    let c = credentialOf(p.cred);
    // a decided card that runs nothing is a refused call on its log line, like any other (lane channel-api-log-blank)
    const refused = (code) => audit(p.cred, F.auditLine({ at: now(), principal: ctx, conv: p.conv, cred: p.cred, req: req || p.frozen, verdict: 'refused', code, proposal: p.id, by }), { keep: true });
    // the follow, G1's second half (主开发 r11562; the lane's find (2)): a press that ran nothing lands its record AND its refused line
    // in its one flush; whatever was left is SAID — the record not on disk (notOnDisk), the line not on disk (its own owed words)
    const pre = beforeOf(p);   // r12388 (1): the card as it stood before this press (every reader's until a refusal has landed)
    const refusedSaid = async (code, error, before = pre) => { p.endedAt = now(); holdViews([[p.id, before]]); const { landed, left } = await land({ deadline, lines: [p.cred] }); releaseViews([p.id], landed); notifyOwner([p.id]); return { ok: false, code, error, ...(landed ? {} : { notOnDisk: true }), ...(linesLeft(left, [p.cred]) ? owedOf('nothing ran') : {}) }; };   // S-channels: awaited
    if (!req || !c) { p.status = 'failed'; p.reason = !req ? (p.frozen && p.frozen.bodyFile && !bodyKept ? 'the request\'s body is not on disk any more — nothing ran' : 'the frozen request no longer matches its digest — nothing ran') : 'the credential is gone'; refused('api_frozen_mismatch'); return refusedSaid('api_frozen_mismatch', p.reason); }
    // the follow-owed read: Task Groups HELD and the card's access comes through a group — its tier is UNKNOWN: refused BY NAME, the card
    // stays pending (never used up on «no longer holds API access», a false end)
    if (tierNow(ctx, p.cred).tier === 'none' && heldTierUnknown(ctx, p.cred)) return unknownRefusal(p.principal);
    const gives = always && p.offersAlways;
    { const no = gives || tierNow(ctx, p.cred).tier === 'none' ? askerUnsaid(p) : null; if (no) return no; }   // row B-8e40: the id it was filed under has no access, and which it has now is not known: no false end, the card stays pending. «Always» is given to nobody then
    if (tierNow(ctx, p.cred).tier === 'none') { p.status = 'failed'; p.reason = 'the agent no longer holds API access to this credential — nothing ran'; refused('api_not_granted'); return refusedSaid('api_not_granted', p.reason); }
    // r14146 R3: A STORAGE'S COMMAND that would not start now (a locked vault, a busy or limited storage) is refused BEFORE the mark: the
    // card stays pending and can be approved again
    const isRc = !!(req && req.method === 'RCLONE');
    const rcCwd = isRc && req.headers && typeof req.headers['x-rclone-cwd'] === 'string' ? req.headers['x-rclone-cwd'] : null;
    if (isRc) { const no = directNotReady(p.cred, rcCwd); if (no) return { ok: false, code: no.code, error: `${no.error} — the card is still pending: approve it again later` }; }
    const was = { decidedAt: p.decidedAt, decidedBy: p.decidedBy }, shapesBefore = state.shapes.length;
    p.status = 'running'; p.decidedAt = now(); p.decidedBy = by;
    if (gives) state.shapes.push({ id: `shape-${crypto.randomBytes(5).toString('hex')}`, cred: p.cred, principal: `${ctx.kind}:${ctx.id}`, principalName: ctx.name || null, groups: ctx.groups, ...(ctx.inheritedGroups === null ? { inheritedGroups: null } : ctx.inheritedGroups && ctx.inheritedGroups.length ? { inheritedGroups: ctx.inheritedGroups } : {}), ...markOf(p.principal), ...(ctx.forkOf ? { copyOf: ctx.forkOf } : {}), shape: F.shapeOf(req), at: now(), by });   // the shape keeps the list's own mark
    // B-574d: THE RUN'S MARK IS ON DISK BEFORE THE CALL RUNS — else NOTHING runs: a restart would offer the same card again and a second
    // Approve would call the vendor twice. The card goes back to pending, said by name (api_not_recorded).
    // S-channels (B-574d family 4, 主开发 r12116 / r12121 — THE APPROVE SENDS A PERSON'S WORDS TO A VENDOR: ONE PRESS, ONE SEND): the mark's
    // landing is AWAITED, never a hold of the loop (the bound its synchronous flush had, R1). While it waits THE MARK ITSELF keeps the
    // press once — a second Approve (a double press, a second page), a Reject, a press for many and the cards' sweep (a withdrawal, an
    // expiry) all find the card running, not pending, and do nothing to it. On the yes every check this door made before its mark is
    // asked AGAIN (meanwhile an agent's new card may prune it, its account's store may be blocked, its credential removed, Task Groups
    // changed): a check that fails runs NOTHING and says what it says today, the card as that check leaves it. THE STOP while it waits:
    // the call is never begun, and the card is put back to PENDING inside the exit's flush (below, r12122 (3)): the next start reads it
    // pending and one press sends once.
    const shapeAdded = state.shapes.length > shapesBefore ? state.shapes[state.shapes.length - 1] : null, markAt = p.decidedAt;
    const dropShape = () => { if (shapeAdded) state.shapes = state.shapes.filter((x) => x !== shapeAdded); };   // by identity: other presses may move the list meanwhile
    const back = () => { if (p.status === 'running' && p.decidedAt === markAt) { p.status = 'pending'; p.decidedAt = was.decidedAt; p.decidedBy = was.decidedBy; } dropShape(); save(); notifyOwner([p.id]); };
    // r12122 (3): THE STOP while the mark waits — its answer comes INSIDE the exit's flush (the reply road, the writer's own settle): there
    // the card goes back to PENDING and its added shape is dropped, handed to that same flush (its last pass writes what a write's own
    // answer dirtied), so the next start reads it pending and one press sends once — no card says Running where nothing ran
    const marked = await land({ deadline }, () => { if (stopping()) back(); });
    if (stopping()) return { ok: false, code: 'stopping', error: 'VibeSpace is stopping — the Approve did not run; the card is pending again' };   // at a real stop the process ends inside the exit's flush, so no person's page reads it; where the process lives on, a press for many stops on it (STOPPERS)
    if (!marked.landed || !marked.written) {   // r12387: a mark the store refused to write (its first write's second name) is NOT on disk — nothing runs
      back();
      return { ok: false, code: 'api_not_recorded', status: 503, notOnDisk: true, error: 'the Approve could not be recorded — the storage did not write it, so nothing ran; the card is still pending: approve it again once the storage answers' };
    }
    if (hold.held()) { back(); return heldRefusal(); }   // r12122 (1): the hold asked again — it can rise while the hub serves (src/store-read-hold.js appeared(): the file found there after a «not there» start); held: nothing runs, the card back to pending
    if (state.proposals[p.id] !== p) { dropShape(); save(); notifyOwner([]); return { ok: false, code: 'not-found', error: 'no such API proposal' }; }   // pruned meanwhile (an agent's new card drops the oldest decided ones)
    { const pz = pausedOf(p.cred); if (pz) { back(); return { ok: false, code: 'store-blocked', error: pz.error }; } }   // B-f276: the card stays pending
    ctx = askerCtx(p); c = credentialOf(p.cred);
    // r12488: the two refusals after the running mark landed take the card's earlier state AT the refusal (running, as the disk says:
    // nothing moves the card between this line and theirs) — never the copy from before the mark (a reader stepping back to pending
    // while the disk says running)
    const atRefusal = beforeOf(p);
    if (!c) { dropShape(); p.status = 'failed'; p.reason = 'the credential is gone'; refused('api_frozen_mismatch'); return refusedSaid('api_frozen_mismatch', p.reason, atRefusal); }
    if (tierNow(ctx, p.cred).tier === 'none' && heldTierUnknown(ctx, p.cred)) { back(); return unknownRefusal(p.principal); }   // the card stays pending
    { const no = gives || tierNow(ctx, p.cred).tier === 'none' ? askerUnsaid(p) : null; if (no) { back(); return no; } }
    if (tierNow(ctx, p.cred).tier === 'none') { dropShape(); p.status = 'failed'; p.reason = 'the agent no longer holds API access to this credential — nothing ran'; refused('api_not_granted'); return refusedSaid('api_not_granted', p.reason, atRefusal); }
    if (isRc) {
      { const no = directNotReady(p.cred, rcCwd); if (no) { back(); return { ok: false, code: no.code, error: `${no.error} — the card is still pending: approve it again later` }; } }
      // r14146 R3: ONE PRESS, ONE RUN (the mark above); once the mark LANDED the owner's clients are told and the press is ANSWERED; the run
      // ends in the background and then writes the card's outcome, its log line and the owner's notice (rcloneCardEnded)
      const runCtx = ctx, runC = c;
      const pid = p.id;
      runRclone(runCtx, p.cred, runC, req, { card: pid }).then((r) => rcloneCardEnded(pid, r, runCtx, by, req, was), (e) => rcloneCardEnded(pid, { ok: false, started: false, code: 'api_rclone_failed', error: String((e && e.message) || e).slice(0, 200) }, runCtx, by, req, was))
        .catch((e) => log.warn(`[channel-api] a direct run's outcome was not written for ${pid} (${(e && e.code) || 'an error without a code'})`));   // r14162: never silent
      notifyOwner([p.id]);
      return { ok: true, running: true, says: 'it runs; its outcome lands on the card', proposal: proposalView(p) };
    }
    const kept = {};
    const r = await onWay(ctx, () => run(ctx, p.cred, c, req, kept));
    p.status = r.ok ? 'ran' : 'failed'; p.endedAt = now();   // (its end, not the press: its hour in the owner's list)
    p.result = r.ok ? { status: r.status, headers: r.headers, json: r.json, text: r.text, binary: r.binary || false, bytes: r.bytes, truncated: r.truncated, ...(r.scopeSays ? { scopeSays: r.scopeSays } : {}) } : { code: r.code, error: r.error, ...(r.to ? { status: r.status || null, from: r.from, to: r.to, why: r.why, resubmit: r.resubmit === true } : {}) };
    // 重新提交 (B-fc37): the target the vendor pointed at, kept SERVER-side (its query may be signed) for resubmit()
    if (!r.ok && r.resubmit === true && kept.target) p.redirect = { status: r.status, ...kept.target };
    const lid = crypto.randomBytes(6).toString('hex');
    audit(p.cred, F.auditLine({ at: now(), principal: ctx, conv: p.conv, cred: p.cred, req, status: r.status || null, bytes: r.bytes || 0, ms: r.ms || 0, verdict: r.ok ? 'approved' : r.withheld ? 'withheld' : 'refused', code: r.ok ? null : r.code, proposal: p.id, by, redirect: r.ok ? null : r.to ? { to: r.to, why: r.why } : null }), { keep: true, id: lid });
    const { landed, left } = await land({ deadline, lines: [p.cred] }); notifyOwner([p.id]);   // S-channels: awaited (a second press meanwhile finds it ran)
    // G2 (主开发 r11562): the agent WAITING on this card learns its outcome with the owed word while its line is not on disk
    const owedLine = linesLeft(left, [p.cred]);
    if (owedLine) owedRuns.set(p.id, { f: credDir(p.cred), lid });
    // B-574d: the call RAN — its outcome kept in memory and written again when not on disk; G9: `notOnDisk` = THE RECORD left, the owed
    // word = the LOG line left (each said as what it is)
    return { ok: true, proposal: proposalView(p), ...(landed ? {} : { notOnDisk: true, what: 'call-ran' }), ...(owedLine ? LOG_OWED : {}) };
  }
  /** r14146 R3 / R4: AN APPROVED COMMAND's END, in the background — a command that STARTED is «ran» with its exit or why it was ended
   *  (never «Not run», never «refused»); one that met a locked vault, a busy, limited or blocked storage before its start goes back to
   *  PENDING (approve it again); any other that did not start failed «Not run — why». The card's outcome, its log line, the notice. */
  async function rcloneCardEnded(id, r, ctx, by, req, was) {
    const p = state.proposals[id];   // r14162: BY THE CARD's ID — a lifted hold may have replaced the record's object meanwhile
    if (!p || p.status !== 'running') return;
    const started = !!(r && r.started);
    if (!started && ['vault_locked', 'storage_busy', 'storage_limited', 'storage_blocked'].includes(r && r.code)) {
      // back to PENDING, and the card SAYS WHY (the refusal's own words) — approve it again
      p.status = 'pending'; p.decidedAt = was ? was.decidedAt : null; p.decidedBy = was ? was.decidedBy : null; p.result = { notStarted: true, code: r.code, error: r.error || null };
      save(); notifyOwner([id]); return;
    }
    p.status = started ? 'ran' : 'failed'; p.endedAt = now();
    p.result = started ? { road: 'rclone', command: r.command, started: true, exitCode: r.exitCode, ...(r.ended ? { ended: r.ended, endedSays: r.endedSays } : {}), ...(r.withheld ? { withheld: true } : { stdout: r.stdout, stderr: r.stderr }), bytes: r.bytes || 0, truncated: !!r.truncated, ...(r.depthSays ? { depthSays: r.depthSays } : {}) }
      : { code: (r && r.code) || 'api_rclone_failed', error: (r && r.error) || 'the run did not start' };
    if (!started) p.reason = p.result.error;
    const lid = crypto.randomBytes(6).toString('hex');
    audit(p.cred, F.auditLine({ at: now(), principal: ctx, conv: p.conv, cred: p.cred, req, status: r && r.exitCode != null ? r.exitCode : null, bytes: (r && r.bytes) || 0, ms: (r && r.ms) || 0, verdict: started ? 'approved' : 'refused', code: rcloneFateCode(r), proposal: p.id, by }), { keep: true, id: lid });
    const { left } = await land({ lines: [p.cred] }); notifyOwner([p.id]);
    if (linesLeft(left, [p.cred])) owedRuns.set(p.id, { f: credDir(p.cred), lid });
  }
  /** r14146 R3: would a direct run of this storage start now? null, or the refusal by name (the mounts' own pre-spawn facts) */
  function directNotReady(cred, cwd = null) {
    const M = getMounts(), id = String(cred || '').replace(/^mount:/, '');
    if (!M || typeof M.directReadyOf !== 'function') return null;
    try { return M.directReadyOf(id, { cwd }); } catch { return null; }
  }
  /** r14146 R3: A RUNNING COMMAND CARD MET AT A START — its hub stopped while it ran (the exit's flush ends the child and allows no store
   *  write at its start): ended in true words, never «Not run», never left running */
  function endRunningCommandsAtStart() {
    let n = 0;
    for (const p of Object.values(state.proposals || {})) {
      if (!p || p.status !== 'running' || String((p.frozen && p.frozen.method) || p.method || '').toUpperCase() !== 'RCLONE') continue;
      p.status = 'ran'; p.endedAt = now(); p.result = { road: 'rclone', started: true, exitCode: null, ended: 'restart', endedSays: 'ended by a restart of VibeSpace — what it had done by then stays done' };
      audit(p.cred, F.auditLine({ at: now(), principal: p.principal || null, conv: p.conv, cred: p.cred, req: p.frozen || null, verdict: 'approved', code: 'ended:restart', proposal: p.id, by: p.decidedBy || null }), { keep: true });
      n++;
    }
    if (n) { save(); try { notifyOwner(Object.keys(state.proposals)); } catch { } }
    return n;
  }
  /** 重新提交 (B-fc37) — the user's door on an approved card whose run the vendor redirected to a target the fence did not
   *  clear (it would need the user, or is heavier than the call): that target becomes a NEW proposal — its own card,
   *  words, chip and digest, judged like any call of the agent's — so what the user approves next is exactly what runs.
   *  Nothing runs here; once per card; `digest` = the failed card's own (the card the user pressed). */
  async function resubmit(id, { by = 'user', digest = null } = {}) {
    if (hold.held()) return heldRefusal();
    const p0 = state.proposals[String(id || '')];
    // r5729: a body in its own file is re-read first (off the loop); every check below runs after that await
    const rb0 = p0 && p0.frozen && p0.frozen.bodyFile ? await readBody(p0.frozen.bodyFile) : { buf: null };
    if (rb0.error) return bodyUnread(rb0.error, 'nothing filed: press it again once the storage answers');
    const kept0 = rb0.buf;
    if (hold.held()) return heldRefusal();
    const p = state.proposals[String(id || '')];
    if (p !== p0) return { ok: false, code: 'not-found', error: 'no such API proposal' };
    if (!p) return { ok: false, code: 'not-found', error: 'no such API proposal' };
    { const pz = pausedOf(p.cred); if (pz) return { ok: false, code: 'store-blocked', error: pz.error }; }   // (MS1's second road: the resubmit beside the approve)
    if (p.status !== 'failed' || !p.redirect || p.resubmittedAs) return { ok: false, code: 'not-resubmittable', error: p.resubmittedAs ? `this card was resubmitted already (${p.resubmittedAs})` : 'only a card whose run the vendor redirected can be resubmitted' };
    if (!digest || digest !== (p.frozen && p.frozen.digest)) return { ok: false, code: 'api_frozen_mismatch', error: 'the card you pressed is not the request on record — reopen API access… and look again' };
    const orig = F.thaw(p.frozen, kept0), c = credentialOf(p.cred);
    if (!orig || !c) return { ok: false, code: 'api_frozen_mismatch', error: !orig ? (p.frozen.bodyFile && !kept0 ? 'the request\'s body is not on disk any more — nothing filed' : 'the frozen request no longer matches its digest — nothing filed') : 'the credential is gone' };
    const askedAt = now(), ctx = askerCtx(p);   // the recorded list: its own mark + the hold now (主开发 05:42Z (3)); row B-8e40: by the id its conversation has now, and the new card is filed under it, as of now
    return onWay(ctx, async () => {
    const tr = tierNow(ctx, p.cred);
    if (tr.tier === 'none' && heldTierUnknown(ctx, p.cred)) return unknownRefusal(p.principal);   // the follow-owed read: unknown, never «no longer holds»
    { const no = askerUnsaid(p); if (no) return no; }
    if (tr.tier === 'none') return { ok: false, code: 'api_not_granted', error: 'the agent no longer holds API access to this credential — nothing filed' };
    const v = F.retarget(c, orig, p.redirect);
    if (!v.ok) return v;
    const cls = F.classOf(c, v.req), sensitive = F.sensitiveOf(c, v.req);
    const vd = F.verdict({ tier: tr.tier, cls, sensitive, shape: F.shapeOf(v.req), shapes: shapesOf(ctx, p.cred, askedAt) });
    if (!vd.ok) return vd;
    { const near = pending().filter((x) => x.cred === p.cred), who = askersNow(near); if (near.filter((x, i) => String(who[i].id || x.conv) === ctx.id).length >= F.PENDING_MAX) return { ok: false, code: 'api_budget', error: `${F.PENDING_MAX} of this agent's API proposals on the credential wait already — decide one first` }; }
    // r5729: the new card's body is kept in ITS OWN file first (off the loop); the card was not resubmitted meanwhile (asked again)
    const nid = newId();
    let nbf = null;
    if (v.req.body && v.req.body.length) {
      filing.add(nid);
      try { nbf = await keepBody(nid, v.req.body); } finally { filing.delete(nid); }
      if (!nbf) return { ok: false, code: 'api_body_not_kept', error: 'the new card\'s body could not be kept on disk (the storage did not write it) — nothing filed; press it again' };
      if (hold.held() || p.resubmittedAs || state.proposals[p.id] !== p) { dropBodies([nbf]); return hold.held() ? heldRefusal() : { ok: false, code: 'not-resubmittable', error: p.resubmittedAs ? `this card was resubmitted already (${p.resubmittedAs})` : 'no such API proposal' }; }
    }
    const np = fileProposal({ ...ctx, groupsUnreadable: p.principal.groupsUnreadable === true }, p.cred, c, v.req, { cls, sensitive, note: p.note || null, why: 'resubmit', extra: { resubmitOf: p.id }, id: nid, bodyFile: nbf, at: askedAt });   // the new record keeps the OLD list's mark (its groups were recorded then)
    p.resubmittedAs = np.id;
    audit(p.cred, F.auditLine({ at: now(), principal: ctx, conv: p.conv, cred: p.cred, req: v.req, verdict: 'resubmitted', proposal: np.id, by }), { keep: true });
    const { landed, left } = await land({ lines: [p.cred] }); notifyOwner([p.id, np.id]);   // S-channels: awaited (a second resubmit meanwhile finds resubmittedAs)
    // G9 / r11877 S2: THE WORDS NAME WHAT WAS LEFT — the record (notOnDisk), the log line (its own word), or both, as an approval says them
    const owedLine = linesLeft(left, [p.cred]) ? owedOf('the new card was filed') : {};
    if (!landed) return { ...notOnDisk('The new card was filed'), ...owedLine };
    return { ok: true, proposal: proposalView(np), ...owedLine };
    });
  }
  /** r5931 M2: a Reject's MARK (status, who, why, its audit line) — nothing written yet: its caller lands it (one landing a press) */
  function markRejected(id, { reason = null, by = 'user' } = {}) {
    const p = state.proposals[String(id || '')];
    if (!p) return { ok: false, code: 'not-found', error: 'no such API proposal' };
    if (p.status !== 'pending') return { ok: false, code: 'not-pending', error: `this proposal is ${p.status} already` };
    p.status = 'rejected'; p.decidedAt = now(); p.decidedBy = by; p.reason = reason ? String(reason).slice(0, 500) : null; p.endedAt = p.decidedAt;
    audit(p.cred, F.auditLine({ at: now(), principal: p.principal, conv: p.conv, cred: p.cred, req: p.frozen, verdict: 'rejected', proposal: p.id, by }), { keep: by === 'user' });   // G5: a person's Reject is kept (a sweep's rides the pace); r5729: the line names method, host, path, query keys — never a thaw (a whole body decoded) for it
    return { ok: true, p };
  }
  async function reject(id, { reason = null, by = 'user' } = {}) {   // S-channels: async — a sweep's ending (no await) still marks and hands in its caller's turn
    if (hold.held()) return heldRefusal();
    const p0 = state.proposals[String(id || '')], before = p0 && by === 'user' ? beforeOf(p0) : null;   // r12388 (1): read before the mark
    const m = markRejected(id, { reason, by });
    if (!m.ok) return m;
    const p = m.p;
    if (before) holdViews([[p.id, before]]);   // r12388 (1): its readers read it as before until its landing answers
    // r5041 (主开发, MUST 2): ONLY A PERSON's Reject lands by the synchronous flush — the cards' sweep ends a card (expired by the clock,
    // withdrawn when the agent's conversation or access is gone) on a timer or an agent's broadcast: HANDED, like every machine-made write.
    // A restart before that ending lands reads the card pending again, and the next sweep ends it again (the release's rule)
    const { landed, left } = by === 'user' ? await land({ lines: [p.cred] }) : { landed: save(), left: [] };   // S-channels: a person's Reject awaits its landing
    if (before) releaseViews([p.id], landed);
    notifyOwner([p.id]);
    // G9 / r11877 S2: THE WORDS NAME WHAT WAS LEFT — the record (notOnDisk), the log line (its own word), or both, as an approval says them
    const owedLine = by === 'user' && linesLeft(left, [p.cred]) ? owedOf('the card was rejected') : {};
    if (!landed) return { ...notOnDisk('The card was rejected'), ...owedLine };
    return { ok: true, proposal: proposalView(p), ...owedLine };
  }
  /** r5730 / r5731 (the owner's yes, r5735 — lane bl-proposals): ONE PRESS FOR MANY — a card of many's bulk press. WHAT RUNS IS WHAT
   *  WAS SHOWN: src/channel-api-group.js judgeCover over the records (each line still waiting, of the card's conversation and account,
   *  of a class a press may cover, its digest the one drawn), each through the ONE approve door (its own digest check, the body re-read
   *  and checked, its audit line, its receipt), one after another; every other line said by its name (changed, came after the press,
   *  asks alone, another pair's, gone, past the bound), nothing of it decided. `press` = {conv, cred, items: [{id, shown}]}. */
  const coverList = () => Object.values(state.proposals).map((p) => ({ id: p.id, status: p.status, decidedBy: p.decidedBy || null, cred: p.cred, conv: p.conv, sensitive: p.sensitive || null, method: (p.frozen && p.frozen.method) || null, headers: (p.frozen && p.frozen.headers) || null, digest: (p.frozen && p.frozen.digest) || null }));
  const coverFacts = (j) => ({ changed: j.changed, after: j.after, alone: j.alone, gone: j.gone, foreign: j.foreign, over: j.over });
  // r5931 M1: WHAT DID NOT RUN, AND WHY, BY CODE — the press's answer counts the lines it covered that did not run ({n, codes: [{code, n}]},
  // the most first); the page says «n did not run» in the code's words and gives the buttons back
  const notRunOf = (list) => { const by = new Map(); for (const x of list) by.set(x.code, (by.get(x.code) || 0) + 1); return { n: list.length, codes: [...by.entries()].map(([code, n]) => ({ code, n })).sort((a, b) => b.n - a.n) }; };
  const STOPPERS = new Set(['api_not_recorded', 'stopping']);   // r12387: a stop ends a press for many too
  async function approveMany(press, { by = 'user' } = {}) {
    if (hold.held()) return heldRefusal();
    const j = G.judgeCover(press, coverList());
    const shown = new Map((Array.isArray(press && press.items) ? press.items : []).map((it) => [String((it && it.id) || ''), it && it.shown]));
    // r5931 M2 / r5982: ONE PRESS HOLDS THE LOOP FOR STORAGE AT MOST ONE BOUND; TIME SPENT WAITING ON THE VENDOR IS NOT STORAGE's — each
    // flush has its own fresh bound, the loop is given back between lines, and the press STOPS at the first flush that did not land (a
    // stalled storage costs one bound and the press ends there): the rest wait, said
    const ran = [], notRun = [];
    for (let i = 0; i < j.run.length; i++) {
      const id = j.run[i];
      if (i) await new Promise((res) => setImmediate(res));
      const r = await approve(id, { by, digest: shown.get(id) });
      ran.push({ id, ok: !!(r && r.ok), ...(r && !r.ok ? { code: r.code || null } : {}), ...(r && r.notOnDisk ? { notOnDisk: true } : {}), ...(r && r.logOwed ? { logOwed: r.logOwed, logOwedWhy: r.logOwedWhy } : {}) });
      if (!(r && r.ok)) notRun.push({ id, code: (r && r.code) || 'refused' });
      // a flush that left the record OR a ring stops the press (G1/G10: a stalled ring costs one bound, the rest wait, said)
      if (r && (r.notOnDisk || r.logOwed || STOPPERS.has(r.code))) { for (const rest of j.run.slice(i + 1)) notRun.push({ id: rest, code: 'press_stopped' }); break; }
    }
    const owedRow = ran.find((x) => x.logOwed);   // G1 (主开发 r11562): the person's page reads the owed word on the press's answer
    return { ok: true, ran, ...(notRun.length ? { notRun: notRunOf(notRun) } : {}), ...(ran.some((x) => x.notOnDisk) ? { notOnDisk: true, what: ran.some((x) => x.ok && x.notOnDisk) ? 'call-ran' : 'call-not-begun' } : {}), ...(owedRow ? { logOwed: owedRow.logOwed, logOwedWhy: owedRow.logOwedWhy } : {}), ...coverFacts(j) };
  }
  /** …and «Deny these n»: the lines drawn, under the same judge (a line that came after, or changed, is not denied by it). */
  async function denyMany(press, { by = 'user', reason = null } = {}) {   // S-channels: async — its one landing awaited
    if (hold.held()) return heldRefusal();
    const j = G.judgeCover(press, coverList());
    // r5931 M2: every covered line MARKED first, then ONE landing and one notice — not landed is said once, for all of them
    const befores = new Map(by === 'user' ? j.run.map((id) => [id, state.proposals[id]]).filter(([, p]) => p).map(([id, p]) => [id, beforeOf(p)]) : []);   // r12388 (1)
    const denied = j.run.map((id) => { const m = markRejected(id, { reason, by }); return { id, ok: !!m.ok, ...(m.ok ? {} : { code: m.code }) }; });
    const marked = denied.filter((d) => d.ok).map((d) => d.id);
    const creds = marked.map((id) => state.proposals[id] && state.proposals[id].cred).filter(Boolean);   // read at the marks (an agent's new card may prune a denied one meanwhile)
    holdViews(marked.map((id) => [id, befores.get(id)]));   // r12388 (1): told only after the landing
    const { landed, left } = !marked.length ? { landed: true, left: [] } : by === 'user' ? await land({ lines: creds }) : { landed: save(), left: [] };
    if (befores.size) releaseViews(marked, landed);
    if (marked.length) notifyOwner(marked);
    const notRun = denied.filter((d) => !d.ok).map((d) => ({ id: d.id, code: d.code || 'refused' }));
    const owedDeny = by === 'user' && marked.length && linesLeft(left, creds);
    return { ok: true, denied, ...(notRun.length ? { notRun: notRunOf(notRun) } : {}), ...(landed ? {} : { notOnDisk: true }), ...(owedDeny ? owedOf('the cards were denied') : {}), ...coverFacts(j) };
  }
  /** r5730 / r5731 / r5809: «ALLOW <CLASS> FOR 1 HOUR» — the window opened through its ONE door (the engine's setApiWindow over the
   *  conversation's own entry; src/channel-api-window.js open: its end the earlier of the end the card SHOWED and one hour from the
   *  press), then the class's lines the card drew run as a bulk press does. The window refused ⇒ nothing runs, said. A person's. */
  async function openWindow(press, { by = 'user' } = {}) {
    if (hold.held()) return heldRefusal();
    const e = eng(), cls = String((press && press.cls) || ''), conv = String((press && press.conv) || ''), cred = String((press && press.cred) || '');
    if (!e || typeof e.setApiWindow !== 'function') return { ok: false, code: 'unavailable', error: 'Channels are not available' };
    if (!G.HOUR.includes(cls)) return { ok: false, code: 'window_class_not_allowed', error: 'an hour is offered for an upload or a large body only' };
    if (!conv || !allCreds().some((c) => c.id === cred)) return { ok: false, code: 'not-found', error: 'no such account or conversation' };
    const t0 = now();
    // row B-8e40: the hour is the conversation's that goes on, whose calls the card draws. Not known, or not shown: nobody's. Two conversations' by now (the earlier id was opened again and asked for more): which of them the person means is not said
    const drawn = (Array.isArray(press.items) ? press.items : []).map((it) => state.proposals[String((it && it.id) || '')]).filter((p) => p && p.conv === conv), askers = new Set();
    for (const p of drawn) { const no = askerUnsaid(p); if (no) return no; askers.add(askerNow(p).id); }
    if (askers.size > 1) return { ok: false, code: 'window_refused', error: 'the calls on this card are two conversations\' by now, and an hour belongs to one — the hour was not opened and nothing ran; approve them without it' };
    const to = [...askers][0] || conv;
    const w = await require('./trail.js').saying({ how: 'card' }, () => e.setApiWindow(cred, { kind: 'agent', id: to }, (entry) => WIN.open(entry, cls, { now: t0, by, shown: press.until }), { by }));
    if (!w || !w.ok) return { ok: false, code: (w && w.code) || 'window_refused', error: (w && w.error) || 'the hour was not opened — nothing ran', ...(w && w.half ? { grantHalf: w.half } : {}) };
    const hourLid = crypto.randomBytes(6).toString('hex');   // r11881: the hour's line by its OWN id (as an approved run's), its verdict read from its journal
    const hourRing = audit(cred, F.auditLine({ at: t0, principal: { kind: 'agent', id: to }, conv: to, cred, req: { method: '', host: null, path: '', query: [] }, verdict: 'window', code: cls }), { keep: by === 'user', id: hourLid });   // the hour opened: its class on the line (the window's end is in the grants audit)
    const r = await approveMany({ ...press, cls }, { by });
    // B-574d family 2: the hour's line is a person's decision — on disk before the answer, through the press's one landing (save).
    // r11877 S1: ONE STALLED STORAGE, ONE BOUND, ON THE HOUR TOO — where the press's answer already said not on disk or owed, its flush
    // met the bound: the hour's save is not run again (it would flush the same held files a second time, a second bound).
    // r11881: AFTER AN AWAIT, A VERDICT IS READ FROM THE THING ITSELF — the press for many awaited each card's flushes and vendor run, so
    // no list of the LAST flush speaks for the hour's line: it is said owed exactly where that line is still in its journal's pending part
    // (a ring an earlier card's flush landed carried it: not owed, whatever the last flush left)
    const stalled = !!(r && (r.notOnDisk || r.logOwed));
    if (by === 'user' && !stalled) await land({ lines: [cred] });   // S-channels: awaited; its line read from the journal itself below (r11881)
    const hourLeft = by === 'user' && lineHeld(hourRing, hourLid);
    // G1 / G9 (主开发 r11562): a run's own owed word stands (it ran); else the hour's line left is said as what it is — never «it ran»
    return { ...r, window: { cls, until: w.window.until }, ...(!r.logOwed && hourLeft ? owedOf('the hour was opened') : {}) };
  }
  /** …and its REVOKE (the API access dialog): the window taken away through the same door, at once. */
  async function closeWindow(cred, conv, cls, { by = 'user' } = {}) {
    const e = eng();
    if (!e || typeof e.setApiWindow !== 'function') return { ok: false, code: 'unavailable', error: 'Channels are not available' };
    const w = await e.setApiWindow(String(cred), { kind: 'agent', id: String(conv) }, (entry) => ({ ok: true, entry: WIN.close(entry, String(cls)) }), { by });
    return w && w.ok ? { ok: true } : { ok: false, code: (w && w.code) || 'window_refused', error: (w && w.error) || 'the window could not be taken away', ...(w && w.half ? { grantHalf: w.half } : {}) };
  }
  async function revokeShape(id) {   // S-channels: async — its landing awaited (a second revoke meanwhile finds no such shape)
    if (hold.held()) return heldRefusal();
    settleWords(); const who = holdersNow(state.shapes), one = state.shapes.find((s) => s.id === id && !s.revoked), key = one && wordKey(one, who.get(one));
    if (!one) return { ok: false, code: 'not-found', error: 'no such always-allowed shape' };
    if (who.get(one).unread) Object.assign(one, { revoked: now(), keptHeld: true });   // row B-0b74: its other half is found once the list reads (settleWords); nothing of it runs until then
    else state.shapes = state.shapes.filter((s) => wordKey(s, who.get(s)) !== key);   // …the word, whichever of its conversation's ids it was said under
    const { landed } = await land(); notifyOwner([]);
    if (!landed) return notOnDisk('The always-allowed call was revoked');
    return { ok: true };
  }

  // THE STORE READ (groups-hold's change signal): the shapes kept on an unknown end at once — the owner's list never shows one as
  // «always allowed» that no longer applies (the delta read)
  // B-a64a's third part (主开发 r9269 (b)): AND every standing «always allow» of a credential a Task Group row touches is judged with the
  // membership AS READ — a principal the read finds below Read + write (a membership write took it out of the group) ends its shape, as a
  // lowered tier does (verify r1 M1: a re-add asks again; a shape never waits out a removal to allow again by itself). NEVER ON AN UNKNOWN
  // (r9269 (i)): while held, with no engine to ask, or when the read throws or answers `unknown`, every shape is kept as it is; a
  // credential no Task Group row touches is never asked (r9269 (ii)). Only shapes go — a waiting card and an hour window are the person's
  // own and stay (r9269 (iii)); the owner's list is pushed. Each spell of the unread clock ends here too
  const offShapeLift = require('./groups-hold.js').onStoreChange(() => {
    if (groupsHeldNow()) return;
    unreadSince.clear();
    directAccessChanged();   // row B-5418: a command that runs by what a team hands on, or a Task Group has, ends with that
    settleWords(); judgeByGroups();
  });
  /** row B-5418: the credentials whose list lost, or got, a place in a team since the last judging: the one that is gone is named by no row any more */
  const placesMoved = new Set();
  function judgeByGroups() {
    const e = eng();
    if (!e || typeof e.apiTierFor !== 'function') return;
    const KEEP = ['write-ask', 'write-auto', 'write-all']; const decides = (cred) => placesMoved.has(String(cred)) || groupDecides(cred); let holders; try { holders = holdersNow(state.shapes.filter((s) => decides(s.cred))); } catch { return; }
    const stands = (s) => {
      if (s.revoked) return true;
      if (s.keptHeld === true) return false;   // the delta read: a shape kept on an unknown ends at the store's read
      if (!decides(s.cred)) return true;
      const who = holders.get(s); if (!who.id && !who.unread) return true;   // row B-0b74: judged by the id its conversation has now, never ended on one that is not known (below)
      const sc = shapeCtx(who.id ? underNow(s, who) : s);
      if (sc.groupsUnreadable === true || sc.inheritedGroups === null) return true;
      let t; try { t = e.apiTierFor(sc, s.cred); } catch { return true; }
      if (who.unread) { if (t && !mayStand(t, KEEP)) oweNow(s); return true; }
      return !t || mayStand(t, KEEP);
    };
    let kept; try { kept = state.shapes.filter(stands); } catch { return; }
    placesMoved.clear();
    if (kept.length === state.shapes.length) return;
    state.shapes = kept;
    save(); notifyOwner([]);
  }
  /** row B-8e40: the list of the ids that changed may answer otherwise by now (once it is known at a start, then at each change of the Task Group store): the pages and the cards hear of the calls that are another
   *  id's now, and of the end of a time in which nobody could say it (what a card owes its conversation waits for that: src/server/channel-api-cards.js) */
  let askersSaid = '';
  const offNames = whenNames(() => {
    settleWords();   // (row B-0b74: a note, or half a Revoke, may be from before this start)
    if ((startOwed || liftOwed) && !hold.held() && ![...holdersNow(state.shapes).values()].some((w) => w.unread)) {   // row B-0b74: a tier was judged while nobody could say whose the kept words are
      const n = state.shapes.length; if (liftOwed) judgeWords(); if (state.shapes.length !== n) notifyOwner([]);
      judgeByGroups(); startOwed = liftOwed = false;   // (it tells the pages itself)
    }
    const list = Object.values(state.proposals), who = askersNow(list); if (who.some((w) => w.unread)) return;
    const moved = list.filter((p, i) => who[i].id && who[i].id !== p.conv), said = list.flatMap((p, i) => (who[i].id && who[i].id !== p.conv ? [`${p.id} ${who[i].id}`] : [])).join();
    if (said === askersSaid && !askersOwed) return;
    askersSaid = said; askersOwed = false; notifyOwner(moved.map((p) => p.id));
  });
  const close = () => { try { offShapeLift(); } catch { } try { offNames(); } catch { } hold.stop(); };
  return { directAccessChanged, endRunningCommandsAtStart, creds, docs, call: (ctx, input) => onWay(ctx, () => call(ctx, input)), keptFileOf: (ctx, ...a) => onWay(ctx, () => keptFileOf(ctx, ...a)), apiOrphans, removeApiOrphans, proposalFor, logFor, ownerView, frozenFactsOf, moveBodies, bodyFileOf, pictureOf, bodyTextOf, setTiers, approve, approveMany, denyMany, openWindow, closeWindow, resubmit, reject, revokeShape, auditTail, auditWritten, auditLost, askerOf, askerKnown, lineOwedOf: runLineOwed, pending, close, isHeldUnread: () => !!hold.held(), heldWords: () => hold.words(), _hold: hold };
}

module.exports = { create, AUDIT_RING_BYTES, TAIL_LINES, TAIL_BYTES };
