/**
 * AGENT ROUTES — THE STATUS / TODOS FAMILY (decoupling wave 2b, lane dc-seams-server, 2026-10-05; review
 * rv-server-core M8: setupAgentRoutes was one 2 133-line function holding 44 routes). POST /api/agent/user-todo (vibespace-ask),
 * GET/POST /api/session-status, POST /api/agent/session-status (vibespace-status) and its history.
 * MOVED VERBATIM out of src/agent-routes.js's setupAgentRoutes (same column, so `git diff
 * --color-moved` shows a move): the closure it lived in arrives as `c`; setupAgentRoutes calls
 * register(app, c) at the very spot the lines stood, so every route registers on the same app in
 * the same order.
 */
const { sameToken } = require('../pairing-token.js'); // B-8dda: every vsst_ lookup compares in constant time
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands
const standing = require('../server/window-standing.js');   // row B-0848: which conversation a window is, now
const { liveForkPending } = require('../claude-lock-capture.js');
const { cardUrlOf } = require('../card-address.js'); // B-3dc8 U1 (r6400 item 12): THE ONE DOOR — the card's address in the filing's answer
const OF = require('../server/owner-facts.js'); // lane agent-context-owner-facts (B-7960 b): the tray's label + current place, for the add answer
const CN = require('../foryou-actions.js'); // PURE (lane chat-needs-you-card): THE For-you action registry — the agent's ONE line after a filing (the card in its chat + the tray)
const IO = require('../inbox-origin.js'); // PURE: WHO filed an item — `via: 'ask'` marks the route's own (lane artifacts-by-intent r7)
const TEAM = require('../server/team-questions.js'), TQ = require('../team-question.js');   // row B-5418: a question of a member lies with its lead
const cliText = require('../agent-cli-text.js'); // lane cli-one-text-arg (PURE): the stored question / detail, counted for the echo of the CLI (sent: N characters)

// WHOSE ASK IS THIS (lane artifacts-by-intent r7) — ONE answer, the route's own, for the route and for every reader of a
// conversation's asks (the Artifacts rebuild: server.js hands asksOf to src/server/artifact-registry.js): the KEY the route
// files and lists under, and the ITEM the route filed (IO.isAsk — `via: 'ask'`, never a producer's record of a tool call
// filed under the same key: a parked permission, a helper's approval, an unexpected exit).
function askKey(s, id, sessionStatusKey) {
  // verify r5 (channel-withdraw): a BORROWED id (a pending fork) is not a key an item may be filed under — the item
  // stayed under the PARENT's key for good (nothing re-keys `claude:<parent>` to the fork's own id later) and the
  // owner's reply was typed into the parent. The placeholder key migrates to the fork's OWN key at its next ask.
  const key = liveForkPending(s) ? `webui:${id}` : sessionStatusKey(s, id);
  return key;
}
/** Every ask this conversation filed that the store keeps — open or answered — under its key or the placeholder
 *  `webui:<id>` an early ask (and a pending fork's) waits under; a store without the read answers none. */
function asksOf(store, s, id, sessionStatusKey) {
  if (!store || typeof store.idsWhere !== 'function' || typeof store.get !== 'function') return [];
  const keys = new Set([askKey(s, id, sessionStatusKey), `webui:${id}`]);
  return store.idsWhere((i) => IO.isAsk(i) && keys.has(i.sessionKey)).map((x) => store.get(x)).filter(Boolean);
}

function register(app, c) {
const { activeSessions, sessionStatus, userTodos, sessionStatusKey, clearAsAgent, agentSession, toolOn, toolDisabled, bookkept, handoverItems, serverSetting = () => undefined, cardBase = () => '' } = c;
app.post('/api/agent/user-todo', async (req, res) => {
  const hit = agentSession(req, res);
  if (!hit) return;
  if (!toolOn('Ask')) return toolDisabled(res, 'vibespace-ask');
  const [s, id] = hit;
  const key = askKey(s, id, sessionStatusKey); // the ONE key rule (a pending fork files under its placeholder) — asksOf reads by it
  const { add, list, resolve, show, clear } = req.body || {};
  // B-44f3: For you held unread — every verb of the ask needs the list (an empty one is unread, never «nothing open»): refused by name
  if (typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread()) return res.status(503).json({ error: userTodos.unreadRefusal(add ? 'filing this ask' : list ? 'listing your items' : resolve ? 'closing an item' : show ? 'showing an item' : clear ? 'clearing an item' : 'vibespace-ask'), code: 'todos-unread' });
  if (!key.startsWith('webui:')) { standing.current().early(id); userTodos.rekey(`webui:${id}`, key); } // migrate early items once the real id exists (row B-0848: …to whom they were made for)
  try {
    if (list) return res.json({ success: true, sessionKey: key, items: userTodos.forSession([key, `webui:${id}`]).filter((i) => !CN.onScreen(i)) });   // (row B-1c52: the reminder of a terminal that waits is VibeSpace's own, and no question of this agent)
    // `vibespace-ask clear <id>` ("Clear content…", 2026-09-28): an item THIS session filed itself —
    // its words become the one cleared sentence; the owner clears anything from the For-you window
    if (clear) return clearAsAgent(hit, { kind: 'todo', id: String(clear) }, res);
    if (resolve) { const item = userTodos.resolveByAgent(key, resolve); bookkept(s); return res.json({ success: true, item }); }
    if (show) { const it = userTodos.getForSession([key, `webui:${id}`], String(show)); return it ? res.json({ success: true, item: it }) : res.status(404).json({ error: `no item ${String(show).slice(0, 40)} in this session` }); } // `vibespace-ask show <id>`: one item of THIS session whatever its status (a reply's quote cuts a long detail and points here)
    if (add && add.text) {
      // lane foryou-attachments: `--artifact <path|/p/id>…` — vibespace-msg's hand-over argument shape (handoverItems), judged
      // AT SUBMIT for OPENABILITY (owner 2026-10-09 21:42Z, binding): ANY attachment the owner could not open ⇒ the WHOLE ask
      // is refused (422, one line per bad one, naming the fix) and NOTHING is filed — the agent fixes it and asks once
      const items = handoverItems(add);
      let artifacts = null;
      if (items.length) {
        const reg = require('../server/artifact-registry.js');
        const MAX = require('../user-todos.js').ARTIFACTS_MAX;
        const sfs = req.app.locals.safeFs;
        const fsCall = sfs ? (op, p) => sfs.call(op, p) : async () => { throw require('../safe-fs').noWorkerRefusal('the file pool'); };   // B-3b03: no pool ⇒ refused by name, never the op in-main
        const j = items.length > MAX ? { bad: [{ item: '', why: 'too-many', error: `${items.length} attachments — at most ${MAX} per item; attach the rest to a second item` }] }
          : await reg.judgeAsk({ session: s, items, fsCall, remote: req.app.locals.getRemoteFs?.() || null });
        if (j.bad.length) return res.status(422).json({ code: 'bad-artifact', refused: j.bad, error: `nothing was filed — ${j.bad.length} attachment${j.bad.length > 1 ? 's' : ''} would not open for the user: ${j.bad.map((b) => b.error).join(' | ')}` });
        artifacts = j.artifacts;
      }
      // lane controls-that-lie (naive study round 4, R1): `--grant browser:<label|id>` — an ask that names a GRANT carries the
      // grant ITSELF as its action, resolved here from the keeper's own list (never the agent's words): the tray draws the
      // owner's real control («Let this conversation use …»), which writes «Who can use it» and THEN answers the agent. A
      // family with another road, an unknown / ambiguous / temporary profile ⇒ refused by name, NOTHING filed (PURE src/ask-grant.js)
      let grantFields = null;
      if (add.grant != null) {
        const AG = require('../ask-grant.js');
        const g = AG.parseGrantSpec(add.grant);
        if (!g.ok) return res.status(400).json({ error: g.error, code: g.code });
        if (s.host && s.host !== 'local') return res.status(400).json({ error: '--grant browser: this conversation runs on another machine — the Agent browser runs on the VibeSpace machine only; nothing was filed', code: 'bad-grant' });
        let k = null;
        try { k = require('../server/browser-keeper.js').keeper(); } catch { k = null; }
        if (!k || typeof k.list !== 'function') return res.status(503).json({ error: '--grant browser: the Agent browser is not available on this instance; nothing was filed', code: 'grant-unavailable' });
        const tg = AG.browserGrantTarget((k.list() || {}).profiles, g.ref);
        if (!tg.ok) return res.status(tg.code === 'grant-not-found' ? 404 : 409).json({ error: tg.error, code: tg.code });
        { const no = s._browserKey && typeof k.onListRefuses === 'function' ? k.onListRefuses(tg.profile.id, s._browserKey) : null, why = no && AG.firstElsewhere(g.ref, no); if (why) return res.status(403).json({ error: why, code: no.code }); }   // rows B-1c15, B-5418: no card whose «Allow» could give nothing
        grantFields = AG.grantItemFields(tg.profile);
      }
      // lane setting-doors pick 2 (主开发's GO 2026-11-15): `--propose <row>=<value> [--until …]` — the ask carries ONE change of ONE row
      // as its action, built HERE from the schema's own facts (PURE src/ask-setting.js), never the agent's words: a row off the closed
      // list, a value out of range, a RAISE with no «until», a bound out of 5 min – 48 h ⇒ refused by name with the row's link, NOTHING
      // filed. One ask, one action: never with --grant
      let proposeFields = null;
      if (add.propose != null) {
        if (grantFields) return res.status(400).json({ error: 'one ask carries one action — --grant or --propose, not both; nothing was filed', code: 'propose-bad' });
        const AS = require('../ask-setting.js');
        const key0 = String(add.propose).split('=')[0].trim();
        // r3104 (a) (lane bl-loop-b): THE HOLDS UNREAD — while data/setting-holds.json cannot be read the store's list reads EMPTY (holdOf:
        // null for every row), so a change of a ceiling is never judged as «no hold» (a lasting value above a raise's «before»): refused
        // by the hold's own words, nothing filed
        const shUnread = AS.isProposable(key0) && req.app.locals.settingHolds && typeof req.app.locals.settingHolds.unreadWords === 'function' ? req.app.locals.settingHolds.unreadWords() : null;
        if (shUnread) return res.status(503).json({ error: `${shUnread}. Nothing was filed — ask again once it reads`, code: 'setting_holds_unread' });
        const held = AS.isProposable(key0) && req.app.locals.settingHolds && typeof req.app.locals.settingHolds.holdOf === 'function' ? req.app.locals.settingHolds.holdOf(key0) : null;   // law A: a live hold's «before» is the row's lasting value
        const v = AS.askVerdict({ propose: add.propose, until: add.until }, { present: AS.isProposable(key0) ? serverSetting(key0) : undefined, tzOffsetMin: Number.isFinite(Number(add.tzOffsetMin)) ? Number(add.tzOffsetMin) : undefined, lasting: held ? held.lasting : undefined });
        if (!v.ok) return res.status(400).json({ error: v.error, code: v.code });
        proposeFields = { action: v.action };
      } else if (add.until != null) return res.status(400).json({ error: '--until goes with --propose <row>=<value>; nothing was filed', code: 'propose-bad' });
      // row B-5418: a member of a team whose lead did not give it the right `ask` asks its LEAD: the question lies there (src/server/team-questions.js). An ask that carries an act is a button of the person's own, and stays theirs
      const asks = TEAM.current(), goes = asks.put(key, { urgency: add.urgency, act: !!(grantFields || proposeFields) });
      let item = userTodos.add(key, { text: add.text, ...(goes && goes.lies ? { lies: goes.lies } : {}), detail: add.detail, urgency: add.urgency, by: 'agent', origin: 'agent', via: IO.ASK_VIA, sessionName: s.name || null, kind: add.kind || null, options: add.options == null ? null : add.options, artifacts, cwd: s.cwd || null, hostId: s.host && s.host !== 'local' ? s.host : null, ...(grantFields || proposeFields || {}) });
      require('../server/artifact-registry.js').presentAsk(s, item.artifacts, { id: item.id, said: [item.text, item.detail] }); // the conversation's Artifacts list shows them (the one writer) — and every /p/ link the ask's words carry (lane artifacts-by-intent r4: a page an ask names is put in front of the person) // kind: 'notice' = FYI only (vibespace-ask --notice); options = one-click answers (--options "A|B|C") — both validated by the store, a bad shape refused by name
      bookkept(s);
      const cuts = { ...(item.textCut ? { textCut: item.textCut } : {}), ...(item.detailCut ? { detailCut: item.detailCut } : {}), ...(item.artifactsCut ? { artifactsCut: item.artifactsCut } : {}), ...(item.existing ? { existing: true } : {}) };
      const told = goes ? await asks.asked(item, goes) : null; if (told) item = { ...told.item, ...cuts };
      const where = item.lies ? { goes: { with: item.lies.with, words: TQ.filedWith(item, told || {}) } } : {};
      if (TQ.withLead(item)) {   // the person sees none of it, so the answer says nothing of the tray
        const ack = { success: true, item, ...where, chars: cliText.chars(item.text), ...(item.detail ? { detailChars: cliText.chars(item.detail) } : {}) };
        return require('../user-todos.js').replyOnDisk(userTodos, res, () => res.json(ack), () => res.status(503).json({ ...ack, success: false, code: 'todos-not-on-disk', error: require('../user-todos.js').NOT_ON_DISK }));
      }
      // B-3dc8 U1 (r6400 item 12): the card's own address — the instance's address record (never this request's Host: an agent's CLI
      // sends a loopback one), else the relative path, said (`relative: true`); an agent that reaches the person elsewhere hands it on
      const card = cardUrlOf((() => { try { return cardBase(); } catch { return ''; } })(), 'foryou', item.id);
      const ack = { success: true, item, ...where, ...(card ? { card } : {}), chars: cliText.chars(item.text), ...(item.detail ? { detailChars: cliText.chars(item.detail) } : {}), tray: (({ name, phrase }) => ({ name, phrase }))(OF.tray()), ...(item.existing ? {} : { filed: CN.filedLine(item, item.id, OF.tray()) }), ...(proposeFields ? { proposed: require('../ask-setting.js').proposedLine(item.action) } : {}) };   // lane cli-one-text-arg: what the store KEPT (a question past 500 is cut) · B-7960 b: WHERE it landed in the hub's words (its label + current place)
      // B-0248 (lane bl-loop-b, 主开发 r3320): AN AGENT's ASK IS ON DISK BEFORE ITS ACKNOWLEDGEMENT (the store writer's durable) — a write
      // that is not answers 503 by its code with the store's words: the agent is never told «filed» for an ask memory alone holds
      return require('../user-todos.js').replyOnDisk(userTodos, res, () => res.json(ack), () => res.status(503).json({ ...ack, success: false, code: 'todos-not-on-disk', error: require('../user-todos.js').NOT_ON_DISK }));   // r3658: under the CLI's budget, answered inside the exit's flush
    }
    res.status(400).json({ error: 'pass {add:{text,...}} | {list:true} | {resolve:"id or text"} | {show:"id"} | {clear:"id"}' });
  } catch (e) { res.status(e && e.code === 'todos-unread' ? 503 : 400).json({ error: e.message, ...(e && e.code === 'todos-unread' ? { code: e.code } : {}) }); }
});
app.get('/api/session-status', (req, res) => res.json({ statuses: sessionStatus.snapshot(), ...(typeof sessionStatus.syncMark === 'function' ? sessionStatus.syncMark() : {}), ...(typeof sessionStatus.heldWords === 'function' && sessionStatus.heldWords() ? { unread: sessionStatus.heldWords(), code: 'status_unread' } : {}) }));   // r3005: held — an empty board says why   // lane task-group-fanout: + {epoch, seq} — where this answer sits in the broadcast order
// User set/override/clear from the UI (cookie-authed like every route)
app.post('/api/session-status', (req, res) => {
  const { sessionKey, state, urgency, reason, clear } = req.body || {};
  if (!sessionKey || typeof sessionKey !== 'string') return res.status(400).json({ error: 'sessionKey required' });
  try {
    const rec = clear ? sessionStatus.clear(sessionKey, 'user') : sessionStatus.setByUser(sessionKey, { state, urgency, reason });
    // round 2 (law B): the person's override / clear is on disk before the answer (the loop never waits for it)
    Promise.resolve(typeof sessionStatus.persisted === 'function' ? sessionStatus.persisted() : true).then((ok) => (ok === false ? res.status(503).json({ error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', code: 'not-durable', status: rec }) : res.json({ success: true, status: rec })), () => res.json({ success: true, status: rec }));
  } catch (e) { res.status(e && e.code === 'status_unread' ? 503 : 400).json({ error: e.message, ...(e && e.code === 'status_unread' ? { code: e.code } : {}) }); }   // r3005: held — refused by name
});
// Agent endpoint — authenticated ONLY by the per-session token spawned into
// the agent's env (VIBESPACE_SESSION_TOKEN); exempt from cookie auth in
// auth.middleware. The token scopes writes to the agent's own session.
app.post('/api/agent/session-status', (req, res) => {
  const token = agentTokenOf(req);
  if (!token || !token.startsWith('vsst_')) return res.status(401).json({ error: 'missing session token' });
  let found = null, foundId = null;
  for (const [id, s] of activeSessions) { if (sameToken(token, s.agentToken)) { found = s; foundId = id; break; } }
  if (!found) return res.status(401).json({ error: 'unknown session token' });
  if (!toolOn('Status')) return toolDisabled(res, 'vibespace-status');
  const key = sessionStatusKey(found, foundId);
  // migrate an early webui:<id> record once the real backend id exists
  if (!key.startsWith('webui:')) { standing.current().early(foundId); sessionStatus.rekey(`webui:${foundId}`, key); }
  // r3104 (a): held — `--show` reads no «no status» and a waiting state hears no «needs --reason»: every verb answers the hold's words
  if (typeof sessionStatus.isHeldUnread === 'function' && sessionStatus.isHeldUnread()) return res.status(503).json({ error: sessionStatus.heldWords(), code: 'status_unread' });
  const { state, urgency, reason, detail, clear, show } = req.body || {};
  // Waiting states are USELESS on the board without a reason the user can act
  // on — reject them (the error text teaches the fix at the point of use).
  // Grace: a follow-up tweak (e.g. bumping --urgency) on a record that already
  // carries a reason for the SAME state passes without re-sending it.
  const WAITING = new Set(['blocked', 'needs-input', 'review']);
  if (!show && !clear && WAITING.has(state) && (!String(reason || '').trim() || !String(detail || '').trim())) {
    const existing = sessionStatus.get(key);
    const existingComplete = existing && existing.state === state
      && String(existing.reason || '').trim() && String(existing.detail || '').trim();
    if (!existingComplete) {
      return res.status(400).json({ error: `"${state}" needs BOTH a one-line --reason (what you're waiting on) AND --detail (full context: options, what you tried, your recommendation) — e.g. vibespace-status ${state} --reason "waiting for the API key" --detail "Deploy needs OPENAI_API_KEY; .env and 1Password checked, not there. Recommend the user paste it in chat." [--urgency high]. Then say it in chat and mirror it with vibespace-ask.` });
    }
  }
  try {
    // row B-5418: a member that waits, waits for its lead (src/server/team-questions.js): the board says so, and what it wrote here is put to that lead where no question of its own stands beside it
    const asks = TEAM.current(), goes = !show && !clear && TEAM.WAITS.includes(state) ? asks.put(key, { urgency }) : null;
    const rec = show ? sessionStatus.get(key)
      : clear ? sessionStatus.clear(key, 'agent')
      : sessionStatus.setByAgent(key, { state, urgency, reason, detail, ...(goes && goes.lies ? { lies: goes.lies } : {}) });
    const put = show ? Promise.resolve(null) : asks.board(key, rec, goes, { name: found.name || null, cwd: found.cwd || null }).catch(() => null);
    if (!show) bookkept(found);
    // round 2 (law B): the agent's own report is on disk before the answer
    const said = (item) => { const l = rec && rec.lies; return { sessionKey: key, status: rec, ...(l ? { goes: { with: l.with, words: TQ.waitsWith(l, item) } } : {}) }; };
    Promise.all([!show && typeof sessionStatus.persisted === 'function' ? sessionStatus.persisted() : true, put]).then(([ok, item]) => (ok === false ? res.status(503).json({ error: 'Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.', code: 'not-durable', ...said(item) }) : res.json({ success: true, ...said(item) })), () => res.json({ success: true, ...said(null) }));
  } catch (e) { res.status(e && e.code === 'status_unread' ? 503 : 400).json({ error: e.message, ...(e && e.code === 'status_unread' ? { code: e.code } : {}) }); }   // r3005: held — refused by name
});
// Status-change history for the expanded card's timeline. Accepts a comma
// list of keys (backend:id + webui:<serverId> placeholder) — first hit wins;
// `key` names the one it came from (a "Clear content…" on an entry addresses
// the entry by that key and its `at`).
app.get('/api/session-status/history', (req, res) => {
  const keys = String(req.query.sessionKey || '').split(',').filter(Boolean);
  if (typeof sessionStatus.isHeldUnread === 'function' && sessionStatus.isHeldUnread()) return res.json({ history: [], key: keys[0] || null, unread: sessionStatus.heldWords(), code: 'status_unread' });   // r3104 (a): an empty timeline is UNREAD, said
  for (const k of keys) {
    const h = sessionStatus.history(k);
    if (h.length) return res.json({ history: h, key: k });
  }
  res.json({ history: [], key: keys[0] || null });
});
}

module.exports = { register, askKey, asksOf };
