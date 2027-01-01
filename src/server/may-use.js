'use strict';
/**
 * WHAT A CONVERSATION MAY USE — ORCH (unit what-it-may-use, 2026-11-17; the owner: «话说现在似乎没办法根据对话看到它到底有
 * 什么channel之类的权限？»). ONE read for Session Properties' «What it may use» section: the conversation's FACTS (the keys the
 * doors name it by, its Task Groups, its machine, whether it has an agent at all) and every door's answer for them, shaped by
 * PURE src/may-use-model.js. This module judges NOTHING itself: each door answers through its own lister, beside its own
 * verdict (browser-keeper admitsFor, automation-engine mayUseFor, channels-engine mayUseFor, exit-proxy mayUseFor,
 * window-targets-engine mayUseFor, browser-logins mayUseFor, vault-use-grants mayUseFor; vault-job's PURE approvedBy over
 * the jobs it owns).
 *
 *  · ITS FACTS (cure r1, SHOULD a: a stopped conversation is read from the rows the sessions route KEPT — no sweep per read; a
 *    sweep only when it kept none, never while discovery is paused, then said: list_paused) — LIVE: the keys the live doors build (its conversation id — claude-lock-capture addressableId —, webui:<id>,
 *    its browser key), its groups by the Task Group store's groupsForSession({sessionKey, cwd, hostId, initialGroupIds}) (the
 *    crosswalk taskIdsFor uses). NOT LIVE: its STORED facts — the sessions list's own row for its key (its conversation id,
 *    folder, machine, mode), its browser key from the durable binding (data/browser-env/bindings.json), its groups by the
 *    same groupsForSession over its key and folder; never a webui key. The group store unreadable ⇒ `groupsUnreadable`:
 *    every group-dependent answer says «unknown», never «none».
 *  · ITS COST IS STATED AND BOUNDED (主开发's law): every door reads prepared rows and the resources' own lists — no walk of
 *    the channel conversations, no rule per conversation —; each part is timed (`ms`), and the whole answer is held under
 *    BUDGET_MS of the loop by scripts/test-may-use.mjs at the owner's size (200 000 channel conversation rows, a few hundred
 *    grants). A door that throws answers its part as unknown, named; the rest stands.
 *  · A PERSON'S VIEW: the route answers the owner's cookie only — an agent's (or a job's, or a key's) bearer is refused
 *    `human_only` by THE person verdict (src/routes/vault.js personVerdict), names and purposes only, never a value.
 *
 * WHAT ITS START STILL OWES IT stands over those answers (row B-604a): what a person ticked in the form and is not given yet, or is only offered (`ticks`: src/server/start-ticks.js). The view carries it (`ticked`), and a
 * person's Give or No on one of them is the one act of this route: POST /api/may-use/ticked { key, webuiId?, kind, id, act }.
 *
 * create({...}) → { factsOf(key, {webuiId}), viewFor(key, {webuiId}), mount(app) }; GET /api/may-use?key=<sessionKey>[&webuiId=]
 */
const M = require('../may-use-model.js');
const CF = require('../caller-facts.js');   // row B-f7b2: who the conversation is, by the one builder every door asks
const VJ = require('../vault-job.js');
const BL = require('../browser-login.js');
const BUDGET_MS = 50;
/** B-5b8a (主开发 r7479): CAN THIS CONVERSATION MEET THE SIGN-IN NOTICE AT ALL — its backend's harness declares the notice's hook
 *  (inject.localHooks, a PreToolUse hook: B-1bdf unit 1's, the one local hook the hub registers in its OWN machine's settings;
 *  src/server/harness-config-sync.js thisMachine). Read from the harness registry by the backend's id — never a spelled backend;
 *  an id it does not know, or a registry that throws, ⇒ false. A remote conversation is decided by the caller (the hook is the
 *  hub's own machine's; the plan shipped to a paired machine never carries it). */
function harnessSignInNotice(backend) {
  try {
    const H = require('../harnesses');
    const h = H.has(backend) ? H.get(backend) : null;
    const hooks = h && h.inject && Array.isArray(h.inject.localHooks) ? h.inject.localHooks : [];
    return hooks.some((x) => !!x && x.event === 'PreToolUse');
  } catch { return false; }
}
const str = (v) => (v === undefined || v === null ? '' : String(v));
/** B-1bdf unit 2a: the notice's facts for a conversation → { signInNotice, signInNoticeThere: null | 'on' | 'off' | 'unknown', signInNoticeWhy } */
function noticeFactsOf(s, backend, live, declares = harnessSignInNotice) {
  let d = false;
  try { d = !!declares(backend); } catch { d = false; }
  if (!(s.hostId || s.host)) return { signInNotice: d, signInNoticeThere: null, signInNoticeWhy: null };
  if (!d) return { signInNotice: false, signInNoticeThere: null, signInNoticeWhy: null };
  const r = live && s._noticeThere && typeof s._noticeThere === 'object' ? s._noticeThere : null;
  if (!r) return { signInNotice: false, signInNoticeThere: 'unknown', signInNoticeWhy: null };
  return r.on === true ? { signInNotice: true, signInNoticeThere: 'on', signInNoticeWhy: null } : { signInNotice: false, signInNoticeThere: 'off', signInNoticeWhy: str(r.why).slice(0, 200) || null };
}
const ms = (t0) => Number(process.hrtime.bigint() - t0) / 1e6;

function create({
  activeSessions = new Map(), sessionKeyOf = () => '', addressableId = () => null, storedRow = async () => null, groupsOf = () => [],
  groupName = (g) => (g && (g.title || g.name)) || str(g && g.id), noAgentOf = () => false, browserKeyOf = () => '', grants = null,
  doors = {}, log = () => { }, lineageOf = null,   // lane lg-group-parents: the Task Group store's ONE lineage reader (ids → ancestors)
  groupTitleOf = () => null,   // row B-0848: a Task Group's title by its id (rowName)
  teamWays = () => null,   // row B-5418: (key) => (answer) => by what of its team a conversation has it (src/server/team-press.js ways); null: it is in none
  ticks = null,   // row B-604a: the payer of what was ticked (src/server/start-ticks.js): shown, act
  signInNoticeOf = harnessSignInNotice,   // B-5b8a: backend → can its conversations meet the sign-in notice here (the harness's own declaration)
} = {}) {
  /** A live session for this key (its webui id when the page gave it, else the one whose status key it is). */
  function liveOf(key, webuiId) {
    if (webuiId && activeSessions.get(webuiId)) return { s: activeSessions.get(webuiId), id: webuiId };
    for (const [id, s] of activeSessions) { try { if (sessionKeyOf(s, id) === key) return { s, id }; } catch { } }
    return null;
  }
  async function factsOf(key, { webuiId = '' } = {}) {
    key = str(key);
    if (!key) return { ok: false, code: 'bad_key', error: 'which conversation? (key=<backend>:<id>)' };
    const t0 = process.hrtime.bigint();
    const live = liveOf(key, str(webuiId));
    let row = null, swept = false;
    if (!live) {
      // the sessions route's KEPT rows (a read — no sweep per read); a promise only when it kept none (the one sweep it would run)
      try { const r = storedRow(key); if (r && typeof r.then === 'function') { swept = true; row = await r; } else row = r; } catch (e) { log(`[may-use] the sessions list could not be read for ${key}: ${e && e.message}`); }
      if (row && row.paused) return { ok: false, code: 'list_paused', error: 'the session list is paused (a storage mount does not answer) — what is stored for this conversation cannot be read now' };
    }
    if (!live && !row) return { ok: false, code: 'not_found', error: 'no conversation with that key is live or listed' };
    if (live && live.s._nobody) return live.s.mode === 'chat' ? { ok: false, code: 'window_nobody', chat: true, error: 'this chat went on with a new conversation that is not taken as its own yet: nothing is granted to it now' } : { ok: false, code: 'window_nobody', error: 'this terminal runs a conversation that is not its own: nothing is granted to it now' };   // row B-0848: never everybody's rows
    const s = live ? live.s : row;
    const backend = str(s.backend) || str(key.split(':')[0]) || 'claude';
    const cid = live ? str(addressableId(s)) : str(row.backendSessionId || row.sessionId || key.slice(key.indexOf(':') + 1));
    const bk = live ? str(s._browserKey) : (() => { try { return str(browserKeyOf(cid)); } catch { return ''; } })();
    const { conversationKeys, sessionKeys, forkPending, forkOf } = live ? CF.namesOf(s, live.id, { browserKey: true }) : CF.namesOfStopped({ id: cid, backend, browserKey: bk });
    const place = { sessionKey: (live && str(sessionKeyOf(s, live.id))) || key, cwd: s.cwd || '', hostId: str(s.host || s.hostId) || null, initialGroupId: live ? s._initialGroupId : undefined, initialGroupIds: live ? s._initialGroupIds : undefined };
    let groups = [], groupIds = [], groupsUnreadable = false;   // row B-96a4: `groupIds` = what the doors judge (an archived group's mark among them), `groups` = the living ones, named
    try {
      const said = groupsOf(place) || [];
      groups = said.filter((g) => g && g.id).map((g) => ({ id: str(g.id), name: groupName(g) }));
      groupIds = Array.isArray(said.ids) ? said.ids.map(str) : groups.map((g) => g.id);
    } catch (e) { groupsUnreadable = true; log(`[may-use] ${key}: the Task Group list could not be read (${e && e.message}) — group grants said «unknown»`); }
    // lane lg-group-parents (restack 412): the ancestors of those groups — a parent's row admits the child at every door; a lineage
    // that cannot be read is unreadable too, never «no parents»
    let inheritedGroupIds = [];
    if (!groupsUnreadable && typeof lineageOf === 'function') { try { inheritedGroupIds = (lineageOf(groupIds) || []).map(str); } catch (e) { groupsUnreadable = true; log(`[may-use] ${key}: the Task Groups' parents could not be read (${e && e.message}) — group grants said «unknown»`); } }
    return { ok: true, ms: swept ? null : ms(t0), swept, facts: { key, live: !!live, webuiId: live ? live.id : null, cid, forkPending, forkOf, browserKey: conversationKeys.includes(bk) ? bk : '', conversationKeys, sessionKeys, groups, groupIds, inheritedGroupIds, groupsUnreadable,
      place,   // (by what it is of its Task Groups: src/task-groups.js wayInto, asked by src/server/why.js)
      remote: !!(s.hostId || s.host), host: str(s.hostId || s.host) || null, noAgent: !!noAgentOf(backend), backend,
      // B-5b8a: the «SSH keys» row is drawn where the notice applies — a harness carrying its hook, on this hub's own machine; B-1bdf
      // unit 2a (主开发 r9179): on a PAIRED machine ONLY from that machine's own register receipt (s._noticeThere, kept by the dial / ssh
      // road at the start: src/server/sign-in-notice.js landedOf) — a receipt that says no is «off» («not on there»), none this hub
      // holds is «unknown» («not known there»): never drawn as guarded
      ...noticeFactsOf(s, backend, !!live, signInNoticeOf) } };
  }

  /** Every door's answer for these facts, each part timed; a door that throws answers ONE unknown row naming itself. `only` = the doors of one kind alone (may-use-model DOOR_KIND). */
  function answersOf(f, { only = null } = {}) {
    const answers = [], parts = {};
    let accounts = [];
    const doorFacts = { cid: f.cid, conversationKeys: f.conversationKeys, sessionKeys: f.sessionKeys, groupIds: f.groupIds, inheritedGroupIds: Array.isArray(f.inheritedGroupIds) ? f.inheritedGroupIds : [], groupsUnreadable: f.groupsUnreadable, ...(f.forkPending ? { forkPending: true } : {}), ...(f.forkOf ? { forkOf: f.forkOf } : {}) };
    const part = (which, door, fn) => {
      if (only && M.DOOR_KIND[door] !== only) return;
      const t0 = process.hrtime.bigint();
      try { const r = fn(); if (Array.isArray(r)) answers.push(...r); }
      catch (e) { log(`[may-use] the ${which} part failed: ${e && e.message}`); answers.push({ door, resource: '*', name: '', ok: false, code: 'unknown_shape' }); parts[which] = { ms: ms(t0), failed: true }; return; }
      parts[which] = { ms: ms(t0) };
    };
    const get = (k) => { const d = doors[k]; return typeof d === 'function' ? d() : d || null; };
    if (!f.noAgent) {
      part('channels', 'channel-reach', () => { const c = get('channels'); if (!c || typeof c.mayUseFor !== 'function') return []; const r = c.mayUseFor(doorFacts); accounts = r.accounts || []; return r.answers || []; });
      part('browser', 'browser-profile', () => { if (f.remote) return []; const k = get('browser'); return k && typeof k.admitsFor === 'function' ? k.admitsFor({ browserKey: f.browserKey, conversationKeys: f.conversationKeys, taskIds: f.groupIds, groupsUnreadable: f.groupsUnreadable, forkOf: f.forkOf || null }) : []; });
      part('logins', 'browser-login', () => { const l = get('logins'); return l && typeof l.mayUseFor === 'function' ? l.mayUseFor(doorFacts) : []; });
      part('vault', 'vault-use', () => { const v = get('vaultUse'); return v && typeof v.mayUseFor === 'function' ? v.mayUseFor(doorFacts) : []; });
      part('jobs', 'vault-job', () => vaultJobAnswers(f));
      part('keys', 'automation-key-use', () => { const a = get('automation'); return a && typeof a.mayUseFor === 'function' ? a.mayUseFor(doorFacts) : []; });
      part('exits', 'exit', () => { const x = get('exits'); return x && typeof x.mayUseFor === 'function' ? x.mayUseFor(doorFacts) : []; });
      part('windows', 'window', () => { const w = get('windows'); return w && typeof w.mayUseFor === 'function' ? w.mayUseFor(doorFacts) : []; });
      part('signin', 'sign-in-place', () => signInAnswers(doorFacts));   // B-1bdf (cure r6943): the owner's «Always» on a sign-in notice — seen and taken back here
    }
    return { answers, accounts, parts };
  }
  /** vault-job: the entries a Background Work job THIS conversation owns is approved to use at every start (vault-job.js
   *  approvedBy over the entry's rows — the door's own verdict). */
  function vaultJobAnswers(f) {
    const jm = typeof doors.jobs === 'function' ? doors.jobs() : doors.jobs;
    const st = typeof grants === 'function' ? grants() : grants;
    if (!jm || !jm.jobs || !st || !f.cid) return [];
    const owned = [...jm.jobs.values()].filter((j) => j && j.id && ((j.ownerSession && j.ownerSession.conversationId) || (j.owner && j.owner.conversation && j.owner.conversation.id)) === f.cid);
    if (!owned.length) return [];
    const out = [];
    for (const row of st.rowsOfDoor('vault-job')) {
      for (const j of owned) {
        if (!VJ.approvedBy([row], { keys: [...f.conversationKeys, ...VJ.ownerKeysOf(j)], jobIds: [j.id, j.cronParent].filter(Boolean).map(String) })) continue;
        const m = /^[^:]+:([^#]*)/.exec(str(row.resource));
        const label = str(typeof jm.labelOf === 'function' ? jm.labelOf(j) : j.id);   // THE job label accessor (test-architecture §93 — never the record's name raw)
        out.push({ door: 'vault-job', resource: `${row.resource}|${j.id}`, name: `${m ? m[1] : row.resource} · ${label}`, ok: true, via: 'conversation', detail: { job: label, jobId: str(j.id) } });
      }
    }
    return out;
  }
  /** sign-in-place (B-1bdf unit 1, cure r6943 — «what a person adds, the person can see and take back»): the door's rows judged for
   *  THIS conversation by the grant model's own verdict OVER THE ENGINE's OWN FACTS (the conversation's keys alone — r7031 (2): the
   *  engine never judges a group or everyone here, so neither does the view: what is drawn is what passes) — its own «Always» drawn
   *  with its Take back (the sign-in notice's revoke, the store's one writer); one left out said. */
  function signInAnswers(df) {
    const st = typeof grants === 'function' ? grants() : grants;
    if (!st || typeof st.rowsOfDoor !== 'function') return [];
    const GM = require('../grant-model.js'), SIN = require('./sign-in-notice.js');
    const out = [];
    for (const row of st.rowsOfDoor('sign-in-place')) {
      const v = GM.admits([row], { conversationKeys: df.conversationKeys, forkOf: df.forkOf || null });   // THE ENGINE's own facts (its keys alone — r7031 (2)): what is drawn is what passes
      const base = { door: 'sign-in-place', resource: str(row.resource), name: SIN.storeNameOf(str(row.resource)) };   // U3b: the store's own words, never its id
      if (v.ok) out.push({ ...base, ok: true, via: v.via, ...(v.via === 'group' && v.entry ? { groupId: str(v.entry.id) } : {}) });
      else if (v.code === 'excepted' || v.code === 'groups_unreadable' || v.code === 'unknown_shape') out.push({ ...base, ok: false, code: v.code, ...(v.code === 'excepted' && v.entry ? { except: v.entry } : {}) });
    }
    return out;
  }
  /** WHAT A PERSON KNOWS ONE ROW OF THE GRANTS BY (row B-0848: the list of who is left out there is full) → { kind, name }, or null: the word its window goes by (may-use-model KIND_NAME) and the name that door's own lister gives it in its answer for the
   *  conversation `left`, who stands on that list; an entry of the vault by the Vault window's name of it, for its lister says the reference. '' where there is none, or only the id. The id itself is never handed on */
  function rowName({ door, resource, left = '' } = {}) {
    const res = str(resource), { kind, id } = M.placeOf({ door, resource: res }), word = M.KIND_NAME[door === 'group-visibility' ? 'groups' : kind]; if (!word) return null;
    if (door === 'group-visibility') return { kind: word, name: str(groupTitleOf(res)) };
    if (door === 'vault-use') { const v = typeof doors.vaultUse === 'function' ? doors.vaultUse() : doors.vaultUse; return { kind: word, name: v && typeof v.labelOf === 'function' ? str(v.labelOf(res)).slice(0, 200) : '' }; }
    const cid = /^webui:/.test(left) ? '' : str(left), { answers, accounts } = answersOf({ cid, browserKey: '', conversationKeys: [str(left)], sessionKeys: [cid ? `claude:${cid}` : str(left)], groupIds: [] }, { only: kind });
    const at = accounts.find((a) => `account:${a.id}` === id), hit = at ? { name: at.label } : answers.find((a) => M.placeOf(a).id === id || (a.door === 'browser-login' && a.detail && `${a.detail.origin}#${a.detail.user}` === res));
    const name = str(hit && hit.name); return { kind: word, name: !name || id.endsWith(name) || (hit.detail || {}).keyId === name ? '' : name.slice(0, 200) };
  }
  /** …AND A THING BY ITSELF, as its own window calls it (row B-5418: the line to all open pages that says whose list was changed) → { kind: the word that window goes by, name: '' where there is none to say } | null. `id`: as src/server/team-gives.js has it, a key by its id and a login as origin#user */
  function thingName({ door, id } = {}) {
    const kind = M.KIND_NAME[M.GROUP_DOOR_KIND[door]], s = str(id), at = (k) => (typeof doors[k] === 'function' ? doors[k]() : doors[k]), cut = s.lastIndexOf('#'); if (!kind) return null;
    const by = { 'channel-reach': () => at('channels').thingNow(s).name, 'channel-api': () => at('channels').thingNow(`account:${s}`).name, 'browser-profile': () => at('browser').profile(s).label, 'browser-login': () => `${BL.hostOf(s.slice(0, cut)) || s.slice(0, cut)} · ${s.slice(cut + 1)}`, 'vault-use': () => at('vaultUse').labelOf(s),
      'automation-key-use': () => at('automation').keyNameOf(s), connection: () => at('connections').get(s).label, exit: () => at('exits').nameOf(s.slice(0, s.lastIndexOf(':'))), window: () => at('windows').nameOf(s) };
    let name = ''; try { name = str(by[door]()); } catch { /* it is gone, or its door is not up yet: the word of its window alone */ } return { kind, name: name.slice(0, 200) };
  }
  /** what was ticked for it and is not given: { ticked: { owed, offered, unread? } }, or nothing to say. By its live window, and by its own settings where it has an id */
  function tickedOf(f) {
    if (!ticks) return {};
    const t = ticks.shown({ s: f.webuiId ? activeSessions.get(f.webuiId) || null : null, key: f.cid ? `${f.backend}:${f.cid}` : '' });
    return t.owed.length || t.offered.length || t.unread ? { ticked: t } : {};
  }
  /** A PERSON'S PRESS on one of them → { ok, ticked? } | a refusal by name (`status`: the route's own) */
  async function pressTicked({ key, webuiId = '', kind, id, act } = {}) {
    const no = (status, code, error) => ({ ok: false, status, code, error });
    if (!ticks) return no(503, 'not_ready', 'the server is still starting; try again in a moment');
    if (![key, kind, id, act].every((v) => typeof v === 'string' && v && v.length <= 300) || typeof webuiId !== 'string') return no(400, 'bad_request', 'which conversation, and which of what was ticked for it?');
    const fr = await factsOf(key, { webuiId }); if (!fr.ok) return { ...fr, status: fr.code === 'not_found' ? 404 : 409 };
    const f = fr.facts, meant = key.slice(key.indexOf(':') + 1);
    if (f.live && meant !== f.webuiId && meant !== f.cid) return no(409, 'moved_on', 'this window shows another conversation by now; look at its own rows and press again');   // (the row pressed was drawn for the one before it)
    const r = await ticks.act({ id: f.webuiId || '', s: f.webuiId ? activeSessions.get(f.webuiId) || null : null, key: f.cid ? `${f.backend}:${f.cid}` : '', cid: f.cid, kind, tid: id, act });
    return r.ok ? { ok: true, ticked: { owed: [], offered: [], ...tickedOf(f).ticked } } : { ...r, status: r.code === 'bad_request' ? 400 : 409 };
  }
  async function viewFor(key, opts = {}) {
    const fr = await factsOf(key, opts);
    if (!fr.ok) return fr;
    const t0 = process.hrtime.bigint();
    const { answers, accounts, parts } = answersOf(fr.facts), way = teamWays(fr.facts.key);   // row B-5418: a place in a team lets one in as its own name does: what the list calls «itself» is only what the person gave that one by name
    const of = (a) => { const w = way(a); return !w || w.by === 'user' ? a : w.by === 'group' ? { ...a, via: 'group', groupId: w.id } : w.by === 'everyone' ? { ...a, via: 'everyone' } : { ...a, via: 'team', team: w }; };
    const view = M.viewOf({ facts: fr.facts, answers: way ? answers.map((a) => (a.ok === true && M.VIA[a.via] === 'self' && a.via !== 'own' ? of(a) : a)) : answers,
      accounts: way ? accounts.map((a) => (a.state === 'team' ? { ...a, team: way({ door: 'channel-reach', resource: `account:${a.id}`, name: a.label, ok: true }) } : a)) : accounts });
    // the loop's hold = the facts' own lookup (a sweep's wait is the sessions route's, not this answer's) + every part
    const total = ms(t0) + (fr.ms || 0);
    if (total > BUDGET_MS) log(`[may-use] ${key}: the answer held the loop ${total.toFixed(1)} ms (budget ${BUDGET_MS}) — ${Object.entries(parts).map(([k, v]) => `${k} ${v.ms.toFixed(1)}`).join(', ')}`);
    return { ok: true, view, ...tickedOf(fr.facts), ms: { total, facts: fr.ms == null ? null : Math.round(fr.ms * 10) / 10, swept: fr.swept, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v.ms * 10) / 10])) } };
  }
  function mount(app, { personVerdict }) {
    /** a person's read: who asks, then `of(what was asked)`, then how it is answered */
    const read = (of) => async (req, res) => {
      const pv = personVerdict(req);
      if (!pv.ok) return res.status(403).json({ ok: false, code: pv.code, error: pv.code === 'human_only' ? 'only a person reads what a conversation may use — an agent lists what it may use with its own tools' : 'this answers this instance\'s own page only' });
      try {
        const r = await of(require('../routes/vault.js').askedOf(req));
        if (!r.ok) return res.status(r.code === 'not_found' ? 404 : r.code === 'list_paused' || r.code === 'window_nobody' ? 409 : 400).json(r);
        res.json(r);
      } catch (e) { log(`[may-use] failed: ${e && e.message}`); res.status(500).json({ ok: false, code: 'failed', error: 'what it may use could not be read — try again' }); }
    };
    app.get('/api/may-use', read((a) => viewFor(str(a.key), { webuiId: str(a.webuiId) })));
    app.post('/api/may-use/read', read((a) => viewFor(str(a.key), { webuiId: str(a.webuiId) })));   // the page's road (src/routes/vault.js askedOf)
    app.post('/api/may-use/ticked', async (req, res) => {
      const pv = personVerdict(req);
      if (!pv.ok) return res.status(403).json({ ok: false, code: pv.code, error: pv.code === 'human_only' ? 'only a person gives a conversation what was ticked for it, or lets it go' : 'this answers this instance\'s own page only' });
      try { const { status = 200, ...r } = await pressTicked(req.body || {}); res.status(status).json(r); }
      catch (e) { log(`[may-use] a press on what was ticked failed: ${(e && e.code) || 'an error'}`); res.status(500).json({ ok: false, code: 'failed', error: 'that could not be done; try again' }); }
    });
  }
  return { factsOf, answersOf, rowName, thingName, viewFor, pressTicked, mount };
}

module.exports = { create, BUDGET_MS };
