'use strict';
// WHO MAY SAY «URGENT», HOW OFTEN IT WAS SAID, AND WHAT WAS NOT HEARD (row B-8c64, the owner 2026-12-29; 主开发 r19430 to r19432). ONE module for every sender: a job, a schedule, an
// agent's message. The words are src/urgent-model.js; the gate that lets such a turn go past the limits src/spend-authorizer.js; the road conversation-deliver.js goesUrgent.
//  · WHOEVER SENDS MAY SAY IT. Two switches are the person's: one for everybody (Settings → Spending, spend.urgentPasses) and one press for one conversation and its jobs, offered by the item below. With
//    either off the notice goes as an ordinary one and its sender is told in the answer. Nobody is refused.
//  · IT IS COUNTED TO BE SEEN: the spend ledger keeps for a day what each conversation and its jobs called urgent, and what that started (spend-guard urgentSaid, urgentToday). Past thirty in an hour from
//    one of them ONE item stands in For you; nothing is held for it.
//  · WHAT CANNOT GO IN IS SHOWN: at once where that is known at once (its conversation does not run, its account cannot serve, a limit of 0), else after a minute. ONE item a sender and a conversation, which later
//    ones renew while it stands open; it raises the notice of an arrival on every open page, says why and since when. Once it was heard or put away, the next one is news again: an item of its own.
//  · «IT WAS HEARD» IS SAID AT A DELIVERY ALONE: the ladder's word that it went in, the jobs engine's that its owner was given it, the group's mark, the turn that took it out of a program's queue. One that fell off a full
//    list stands on and says so; one that nobody waits for any more (taken back, its member left) closes by another word, and so does one whose word a person took away: it goes on as an ordinary notice, which is none of this file's.
const U = require('../urgent-model.js');
const SA = require('../spend-authorizer.js');
const belt = require('../agent-output-belt.js');   // a job's words on their way into For you, as every one of an agent's
const { toAgentText: agentText } = require('../peer-text.js');

const UNHEARD = 'urgent-unheard';
const ENDS = ['heard', 'over', 'taken', 'taken-away'];   // by what this file closes an item; any other end is a person's
const MANY = 'urgent-many';
const LOOK_MS = 20 * 1000, MANY_AGAIN_MS = 60 * 60 * 1000, MANY_RENEW_MS = 60 * 1000, OPEN_CAP = 200;
let one = null;   // the process's own (jobs-wiring installs it): the groups engine and the jobs engine ask here
let endedOf = null;   // who names a conversation that does not run: cid → { sessionKey, name } (mounts-plugins-wiring endedKeyOf, by namesOfEnded)
const namesOfEnded = (fn) => { endedOf = typeof fn === 'function' ? fn : null; };
const FREE = Object.freeze({ ok: true });
/** may this sender call it urgent? `by` = { cid: the conversation it comes from, from: 'job:<id>' | 'group:<id>', name } → { ok } | { ok: false, why: 'all' | 'sender' } */
const may = (by) => (one ? one.may(by) : FREE);
/** …it did: counted → { today, hour, turns, most } */
const said = (by) => (one ? one.said(by) : null);
/** is that one shown to a person now? (what its sender is told) */
const isShown = (id) => !!(one && id && one.isShown(id));

function create({ getDeliver = () => null, getGuard = () => null, getJobs = () => null, getGroups = () => null, getUserTodos = () => null, activeSessions = new Map(), serverSetting = () => undefined, sessionKeyOf = null, keptOf = (key) => require('./boot-restore.js').keptRecordOf(key), dataDir = null, app = null,
  now = () => Date.now(), schedule = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, unschedule = (t) => clearTimeout(t), log = () => { } } = {}) {
  // what was called urgent and is not in yet: the park entry's id → { cid, from, name, words, since, why, shown, kind, at, not before `grace`, `by`: the conversation whose word it is, `qid`: its place in a program's queue, `item`: the item it is shown by, `away`: a person put that one away }
  const waits = new Map();
  const open = new Map();   // `<from>|<cid>` → the key of the item that stands for the two
  const keptNames = new Map();   // a conversation that does not run → the name its last record has (asked once)
  let timer = null, manyAt = new Map();
  const line = (s, max = 80) => agentText(String(s == null ? '' : s), { kind: 'line', max });
  const sessionOf = (cid) => { for (const [id, s] of activeSessions) if (s && (s.claudeSessionId === cid || s.backendSessionId === cid)) return [id, s]; return null; };
  const ended = (cid) => { try { return (endedOf && endedOf(cid)) || null; } catch { return null; } };
  function nameOf(cid) {
    const x = sessionOf(cid), e = x ? null : ended(cid);
    if (e && !e.name) askKept(cid, e.sessionKey);
    return line((x && x[1].name) || (e && require('./called.js').savedName(e.sessionKey)) || (e && e.name) || keptNames.get(cid) || (cid ? String(cid).slice(0, 8) : '?'));
  }
  function askKept(cid, key) {
    if (keptNames.has(cid) || !key) return; if (keptNames.size > 500) keptNames.clear(); keptNames.set(cid, null);
    Promise.resolve().then(() => keptOf(key)).then((k) => { const n = k && k.meta && k.meta.name; if (!n) return; keptNames.set(cid, String(n)); for (const w of new Set([...waits.values()].filter((w1) => w1.cid === cid && w1.shown).map((w1) => w1.from))) draw(w, cid); }).catch(() => { });
  }
  const keyOf = (cid) => { const x = sessionOf(cid); try { return (x && sessionKeyOf && sessionKeyOf(x[1], x[0])) || (!x && (ended(cid) || {}).sessionKey) || `${(x && x[1].backend) || 'claude'}:${cid}`; } catch { return `claude:${cid}`; } };
  const store = () => { const t = getUserTodos(); return t && !(t.isHeldUnread && t.isHeldUnread()) ? t : null; };
  const guard = () => { try { return getGuard(); } catch { return null; } };
  function mayOf(by) {
    if (serverSetting('spend.urgentPasses') === false) return { ok: false, why: 'all' };
    const g = guard(); return g && by && by.cid && typeof g.urgentOff === 'function' && g.urgentOff(by.cid) ? { ok: false, why: 'sender' } : FREE;
  }
  function saidOf(by) {
    const g = guard(); if (!g || typeof g.urgentSaid !== 'function') return null;
    const c = g.urgentSaid(by);
    if (c.hour > U.MANY_AN_HOUR && by && by.cid) fileMany(by.cid, c);
    return c;
  }
  /** `key`: whose section it stands in; an item that stands keeps its own, whatever is known of that conversation since */
  function file(cid, words, more, key = null) {
    const t = store(); if (!t) return null;
    try { return t.add(key || keyOf(cid), { origin: 'server', by: 'agent', kind: 'action', sessionName: nameOf(cid), openCap: OPEN_CAP, text: U.english(words.text), detail: words.detail.map(U.english).join('\n'), i18n: words, ...more }); }
    catch (e) { log(`[urgent] an item was not filed: ${(e && (e.code || e.name)) || 'an error'}`); return null; }
  }
  /** past thirty in an hour: said once an hour, and renewed in place while it stands open */
  function fileMany(cid, c) {
    const t = store(), key = `${MANY}:${cid}`; if (!t) return;
    const had = t.idsWhere((i) => i.itemKey === key).map((id) => t.get(id)).filter(Boolean)[0];
    if (had && had.status !== 'open' && now() - (Number(had.resolvedAt || had.createdAt) || 0) < MANY_AGAIN_MS) return;   // a person put it away
    if (had && had.status === 'open' && now() - (manyAt.get(cid) || 0) < MANY_RENEW_MS) return;   // renewed once a minute, however often it is said
    manyAt.set(cid, now()); if (manyAt.size > 500) manyAt = new Map([...manyAt].slice(-250));
    const m = c.most, job = !!m && String(m.from || '').startsWith('job:');
    file(cid, U.manyWords({ conversation: nameOf(cid), n: c.hour, most: m && m.name ? line(m.name) : null, job }), { urgency: 'normal', itemKey: key, action: { type: MANY, cid: String(cid) } }, had && had.sessionKey);
  }
  const itemOf = (t, key) => (key ? t.idsWhere((i) => i.itemKey === key).map((id) => t.get(id)).filter(Boolean)[0] || null : null);
  /** THE ONE ITEM of a sender and a conversation, for what waits there from it now; none → it closes, by `end`. Its key names the episode: one that was heard or put away is over, and what waits after it is news on every page again.
   *  `file` answers null where the store cannot take it now (its file is not read, it is full): it is asked again at the next look */
  function draw(from, cid, end = 'heard') {
    const t = store(), who = `${from}|${cid}`; if (!t) return;
    const key = open.get(who) || null, it = itemOf(t, key), stands = !!it && it.status === 'open';
    if (key && it && !stands) for (const w of waits.values()) if (w.item === key) w.away = true;   // a person put it away: what it stood for is not shown anew
    const mine = [...waits.values()].filter((w) => w.from === from && w.cid === cid && w.shown && !w.away);
    if (!mine.length) { if (stands) { try { t.setStatus(it.id, 'done', end); } catch { } } open.delete(who); return; }
    const now1 = stands ? key : `${UNHEARD}:${who}|${now().toString(36)}`, last = mine[mine.length - 1], job = from.startsWith('job:') ? from.slice(4) : null, x = sessionOf(cid);
    const filed = file(cid, U.unheardWords({ name: last.name, job: !!job, to: nameOf(cid), words: last.words, since: Math.min(...mine.map((w) => w.since)), n: mine.length, why: last.why }),
      { urgency: 'high', itemKey: now1, ...(job ? { jobId: job } : {}), action: { type: UNHEARD, cid: String(cid), at: Math.max(0, ...mine.map((w) => w.at || 0)) || null, ids: mine.slice(-6).map((w) => w.id).join(' '), n: mine.length, msg: last.msg, why: last.why || null, q: last.qid, by: last.by, ...(x ? { sessionId: String(x[0]) } : {}) } }, stands ? it.sessionKey : null);
    if (!filed || filed.status !== 'open') return;
    open.set(who, now1); for (const w of mine) w.item = now1;
  }
  /** ONE THAT FELL OFF A FULL LIST, UNREAD: nothing of it waits any more and nothing sends it again, so no delivery of another closes what says so. An item of its own a sender and a conversation, which stands until a person has seen it */
  function fell(w) {
    w.lost = true; if (w.away) { waits.delete(w.id); return; }
    const t = store(); if (!t) return;   // asked again at the next look
    const who = `${w.from}|${w.cid}|x`, it = itemOf(t, open.get(who)), stands = !!it && it.status === 'open', key = stands ? it.itemKey : `${UNHEARD}:${who}|${now().toString(36)}`, n = (stands && Number(it.action.n)) || 0, since = Math.min(w.since, (stands && Number(it.action.since)) || w.since), job = w.from.startsWith('job:') ? w.from.slice(4) : null;
    const filed = file(w.cid, U.unheardWords({ name: w.name, job: !!job, to: nameOf(w.cid), words: w.words, since, n: n + 1, why: 'dropped' }), { urgency: 'high', itemKey: key, ...(job ? { jobId: job } : {}), action: { type: UNHEARD, cid: String(w.cid), n: n + 1, since, why: 'dropped' } }, stands ? it.sessionKey : null);
    if (!filed || filed.status !== 'open') return;
    open.set(who, key); waits.delete(w.id); if (w.shown) draw(w.from, w.cid, 'over');
    log(`[urgent] ${w.cid}: something urgent from ${w.from} fell off the full list of what waits there, unread: shown on every page and in For you`);
  }
  /** a person put its item away */
  const isAway = (w) => { if (w.away || !w.item) return w.away; const t = store(), it = t && itemOf(t, w.item); if (it && it.status !== 'open') w.away = true; return w.away; };
  const isShownNow = (id) => { const w = waits.get(id); return !!w && !!w.item && !isAway(w); };
  /** may it be urgent still? A person may have taken the word away since, from its sender or from all */
  const still = (cid) => mayOf({ cid }).ok !== false;
  /** a limit that holds it, by what that limit is: 0, a door shut by hand; left empty, which lets nothing go either; or full (an urgent one passes that) */
  const reason = (why) => { if (!SA.isCapWhy(why)) return why; const L = SA.budgetLimits(serverSetting), shut = ['perIdentityHour', 'perIdentityDay', 'perInstanceDay'].filter((f) => !(Number(L[f]) > 0)); return !shut.length ? 'full' : shut.every((f) => SA.capUnset(L, f)) ? 'unset' : 'zero'; };
  /** …and by what a fall says, or what its words lie there with */
  const heldBy = (h) => (h ? String(h.kind === 'not-running' ? (h.unreachable ? 'machine-away' : 'not-running') : reason(h.why) || h.kind || '') : '');
  function show(id, why) {
    const w = waits.get(id); if (!w || w.away) return; const was = w.item && w.why === why; w.why = why; w.shown = true; if (was) return;
    draw(w.from, w.cid); if (w.item) log(`[urgent] ${w.cid}: something urgent from ${w.from} is not heard yet (${U.whyKey(why)}): shown on every page and in For you`);
  }
  function over(id, end) { const w = waits.get(id); if (!w) return; if (w.item && !w.away && !store()) { w.ended = end; return; } waits.delete(id); if (w.shown) draw(w.from, w.cid, end); }   // (For you cannot be written now: the next look closes it)
  const heard = (id) => over(id, 'heard');
  /** WHAT BECAME OF IT → 'heard' | 'waits' | 'behind' (a program took it and put it behind its turn) | 'dropped' (it fell off a full list, unread) | 'over' (nobody waits for it: taken back, its member left). Its words stand in the park, in the jobs'
   *  own store after a fall, or in the group's log behind the member's mark. Not known: it waits */
  function fateOf(id, w) {
    try {
      const d = getDeliver(); if (d && typeof d.urgentParked === 'function' && d.urgentParked().some((e) => e.id === id)) return 'waits';
      if (w.qid) return w.back ? 'waits' : typeof d.queuedEntries !== 'function' || d.queuedEntries(w.cid).some((e) => String(e.id) === w.qid) ? 'behind' : 'over';   // it has a place in a program's queue, a group's message too: its end is that queue's own word (onCarried, onStash), for the group's mark may have moved with the frame
      if (w.kind === 'groups') { const g = getGroups(), f = g && typeof g.fateAt === 'function' ? g.fateAt(w.from.slice(6), w.cid, w.at, w.msg) : null; return { handed: 'heard', queued: 'behind', dropped: 'dropped', gone: 'over' }[f] || 'waits'; }
      const jm = getJobs(); return !jm || typeof jm.urgentFate !== 'function' ? 'waits' : { told: 'heard', dropped: 'dropped', gone: 'over' }[jm.urgentFate(id)] || 'waits';
    } catch { return 'waits'; }
  }
  function look() {
    timer = null; const at = now();
    for (const [id, w] of [...waits]) {
      if (w.ended) { over(id, w.ended); continue; }
      if (!w.lost && !still(w.by)) { over(id, 'taken-away'); continue; }
      const f = w.lost ? 'dropped' : fateOf(id, w);
      if (f === 'heard') { heard(id); continue; }
      if (f === 'over') { if (++w.gone > 1) over(id, 'over'); continue; }   // (seen twice: its words may be on their way from one keeper to the next)
      w.gone = 0;
      if (f === 'dropped') { fell(w); continue; }
      if (f === 'behind') w.why = 'behind-turn';
      if (w.away) continue;
      if (w.shown ? !w.item : at >= w.grace) show(id, w.why || 'slow'); else if (f === 'behind' && w.shown) draw(w.from, w.cid);
    }
    arm();
  }
  function arm() {
    if (timer || !waits.size) return;
    const next = Math.min(...[...waits.values()].map((w) => (w.shown || w.away ? LOOK_MS : Math.max(50, w.grace - now()))));
    timer = schedule(look, Math.min(LOOK_MS, next));
  }
  /** `grace`: how long it has before a person is told: its minute, from the moment it was said, and after a start of the hub from that start on (its first tries are on their way) */
  function wait(e, { from = 0 } = {}) {
    const u = e.urgent, words = e.producer === 'jobs' && e.meta && e.meta.ev && typeof e.meta.ev.what === 'string' ? belt.maskForSink(e.meta.ev.what.replace(/^announced: /, ''), { dataDir, message: true }).slice(0, 300) : null, since = Number(e.urgentAt) || Number(e.saidAt) || Number(e.firstAt) || now();   // when the word was said (`urgentAt`: it joined an ordinary wake that waited there). Never `firstAt` where the park knows better: a hold moves that one
    waits.set(e.id, { id: e.id, cid: e.cid, by: u.cid || null, from: String(u.from || '?'), name: line(e.producer === 'jobs' ? u.name : u.cid ? nameOf(u.cid) : u.name), words, since, grace: Math.max(since, from) + U.UNHEARD_MS, why: (e.waitsLift ? reason(e.waitsLift.why) : e.why) || null, shown: false, item: null, away: false, gone: 0, kind: e.producer, at: Number(e.meta && e.meta.at) || 0, msg: (e.meta && e.meta.msg) || null, qid: null });
    arm(); return waits.get(e.id);
  }
  /** its conversation goes on under another id: the item under the old one closes, and it stands under the new one */
  function goesWith(w, cid) { if (!cid || cid === w.cid) return; const was = w.cid; w.cid = cid; w.item = null; if (w.shown) { draw(w.from, was, 'over'); draw(w.from, cid); } }
  /** the ladder's own word for each of them (conversation-deliver emitRetry) */
  function onPark(ev, cid, e, extra = {}) {
    if (!e || !e.urgent) return false;
    if (ev === 'delivered' && !extra.queued) heard(e.id);
    else if (e.plain || !still(e.urgent.cid)) onPlain(cid, e);
    else if (ev === 'delivered') { const w = waits.get(e.id) || wait(e); goesWith(w, e.cid); w.qid = extra.queuedId || null; w.why = 'behind-turn'; if (w.shown) draw(w.from, w.cid); if (!w.qid && w.kind !== 'groups') over(e.id, 'taken'); }   // (no place is named for it: nothing would ever say its end)
    else { const had = waits.get(e.id); if (!had || (ev === 'parked' && isAway(had) && Number(e.urgentAt) > had.since)) { waits.delete(e.id); wait(e); } /* (one that a person put away, and another is said now: news again) */ const w = waits.get(e.id); if (w) goesWith(w, e.cid); if (ev === 'held' || ev === 'fell') { const why = heldBy(extra); if (U.atOnce(why)) show(e.id, why); else if (w) w.why = why; } }
    return false;
  }
  /** …it goes on as an ordinary one: a person took the word away */
  function onPlain(cid, e) { if (e && e.id) over(e.id, 'taken-away'); }
  /** …and of one that it answered before it was parked: its conversation does not run, or takes no message now */
  function onUnheard(cid, e, why) { if (!e || !e.urgent || !still(e.urgent.cid)) return; const w = wait(e); if (U.atOnce(why)) show(e.id, why); else w.why = why; }
  /** …and of one that was to join the running turn, was told so, and that its program could only put behind it */
  function onBehind(cid, { id, urgent, ids = [] } = {}) {
    if (!id || !urgent) return; const known = ids.map((x) => waits.get(x)).filter(Boolean);   // a hand-over's: the notices it was made of are watched by name already
    for (const w of known.length ? known : [wait({ id: `q:${id}`, cid, urgent, producer: String(urgent.from).startsWith('group:') ? 'groups' : 'jobs', firstAt: now() })]) { Object.assign(w, { kind: 'queue', qid: String(id), why: 'behind-turn' }); if (w.shown) draw(w.from, w.cid); }
  }
  const ofQueue = (cid, qid) => [...waits.values()].filter((w) => w.qid && w.qid === String(qid));
  function onCarried(cid, pub) { for (const w of ofQueue(cid, pub && pub.id)) heard(w.id); }
  /** it came back out of a program's queue: its words wait for that conversation's next turn, and the stash says when they were read or fell off (their `ref` names their place in the queue) */
  function onHandedBack(cid, pub) {
    const its = inStore(cid);
    for (const w of ofQueue(cid, pub && pub.id)) {
      if (its.some((e) => e.id === w.id)) Object.assign(w, { kind: 'jobs', qid: null }); else w.back = true;
      w.why = 'no-inbox'; if (w.shown) draw(w.from, w.cid);
    }
  }
  function onStash(ev, cid, entries, extra = {}) {
    for (const e of entries || []) { const m = /^queued-wake:(.+)$/.exec(String((e && e.ref) || '')); for (const w of m ? ofQueue(cid, m[1]) : []) if (ev === 'drained') heard(w.id); else if (ev === 'evicted' && !(extra && extra.by === 'person')) { w.lost = true; fell(w); } else if (ev === 'evicted') over(w.id, 'over'); else if (ev === 'dropped') over(w.id, 'over'); }
  }
  /** the urgent notices that wait in the jobs' own store, for one conversation or for all: as the park says them */
  function inStore(of = null) {
    const jm = getJobs(), out = [];
    for (const [cid, q] of (jm && jm.pendingNotifs instanceof Map ? jm.pendingNotifs : [])) if (!of || of === cid) for (const n of q) if (n && n.urgent && n.rt && still(n.urgent.cid)) out.push({ id: n.rt, cid, urgent: n.urgent, producer: 'jobs', firstAt: Number(n.at) || n.ts, why: heldBy(n.held), meta: { ev: { what: String(n.text || '') } } });
    return out;
  }
  /** …and those that lie in the ladder's park */
  const inPark = () => { const d = getDeliver(); return d && typeof d.urgentParked === 'function' ? d.urgentParked() : []; };
  /** a hub that starts anew: what its park still holds is watched on, and an item of the run before it that nothing stands for closes */
  function start() {
    const d = getDeliver(), on = (k, fn) => { if (d && typeof d[k] === 'function') d[k](fn); };
    on('onRetry', onPark); on('onPlain', onPlain); on('onUnheard', onUnheard); on('onUrgentBehind', onBehind); on('onCarried', onCarried); on('onHandedBack', onHandedBack); on('onStash', onStash);
    const from = now(); for (const e of inPark()) if (still(e.urgent.cid)) wait(e, { from });
    const t = getUserTodos(), jm = getJobs(), stands = () => { try { itemsOfBefore(from); } catch (e) { log(`[urgent] the items of the run before this one could not be judged: ${(e && (e.code || e.name)) || 'an error'}`); } };
    const read = () => { if (t && typeof t.whenRead === 'function' && t.isHeldUnread && t.isHeldUnread()) t.whenRead(stands, 'the urgent notices not heard'); else stands(); };
    if (jm && typeof jm.afterRead === 'function') jm.afterRead(read, { notices: true }); else read();
  }
  /** each item of the run before: what it stood for waits in the park, in the jobs' own store, in a program's queue, or in a group's log behind the member's mark. Then it stands on and is watched, and what a person put away stays away. None of
   *  these: it closes, by what became of it. One that says its words fell off a full list stands until a person has seen it. (`away`: of what a person put away alone) */
  function itemsOfBefore(from, { away = false } = {}) {
    const s = store(); for (const e of inStore()) if (!waits.has(e.id)) wait(e, { from }); if (!s) return;
    for (const id of s.idsWhere((i) => String(i.itemKey || '').startsWith(UNHEARD + ':'))) {
      const it = s.get(id), cut = it ? String(it.itemKey).slice(UNHEARD.length + 1).split('|') : [], [who, cid] = cut; if (cut.length < 2) continue;
      const a = it.action || {}, stands = it.status === 'open', ids = String(a.ids || '').split(' ').filter(Boolean);
      if (stands ? away : ENDS.includes(it.resolvedBy)) continue;   // one that this file closed itself nobody put away
      if (a.why === 'dropped') { if (stands) open.set(`${who}|${cid}|x`, it.itemKey); continue; }
      if (stands && !still(a.by)) { try { s.setStatus(id, 'done', 'taken-away'); } catch { } continue; }
      if (stands && !ids.some((x) => waits.has(x)) && (a.q || (who.startsWith('group:') && Number(a.at) > 0))) {   // its words are in no store of this hub: read from the log's mark, or from the queue
        const p = (it.i18n && it.i18n.text && it.i18n.text.params) || {}, w = wait({ id, cid, urgent: { cid: a.by || null, from: who, name: p.name }, producer: who.startsWith('group:') ? 'groups' : 'jobs', firstAt: Number(it.createdAt), meta: { at: Number(a.at), msg: a.msg || null } }, { from });
        Object.assign(w, { name: line(p.name || '?'), ...(a.q ? { qid: String(a.q), ...(w.kind === 'groups' ? {} : { kind: 'queue' }) } : {}) });
        const f = fateOf(id, w); if (f === 'waits' || f === 'behind') ids.push(id); else { waits.delete(id); if (f === 'heard') { try { s.setStatus(id, 'done', 'heard'); } catch { } continue; } }
      }
      const until = stands ? from : Number(it.resolvedAt) || 0, more = Number(a.n) > ids.length;   // (an item names its last few; the others are those of its two that waited then)
      const mine = [...waits.values()].filter((w) => (ids.includes(w.id) || (more && w.from === who && w.cid === cid)) && (stands || w.since <= until));
      for (const w of mine) Object.assign(w, { shown: true, item: it.itemKey }, stands ? { why: a.why || w.why } : { away: true });
      if (stands && mine.length) open.set(`${who}|${cid}`, it.itemKey); else if (stands) { try { s.setStatus(id, 'done', 'over'); } catch { } }
    }
    arm();
  }
  /** THE WORD IS GIVEN BACK, to one conversation or to all: what waits yet as an urgent one is watched again, and shown at once where its reason is known; what a person put away before stays away. (One that was tried meanwhile goes on as an ordinary one) */
  function watchAgain() {
    const from = now(), anew = [...inPark(), ...inStore()].filter((e) => !waits.has(e.id) && still(e.urgent.cid)); if (!anew.length) return;
    for (const e of anew) wait(e, { from });
    if (store()) itemsOfBefore(from, { away: true });
    for (const e of anew) { const w = waits.get(e.id); if (w && U.atOnce(w.why)) show(w.id, w.why); }
  }
  /** the switch for all was turned: off, what waits goes on as ordinary ones and its items close now; on, as above */
  function switched() { if (timer) unschedule(timer); look(); watchAgain(); }
  /** THE PERSON'S PRESS: the word is taken away from one conversation and its jobs, or given back → { ok, state: 'off' | 'on' } */
  function set(cid, off) {
    const g = guard(); if (!g || typeof g.setUrgentOff !== 'function') return { ok: false, state: 'none' }; g.setUrgentOff(String(cid), off === true);
    if (off) for (const w of [...waits.values()]) if (w.by === String(cid) && !w.lost) over(w.id, 'taken-away');   // what lies there goes on as an ordinary one: no alarm any more
    if (!off) watchAgain();
    const t = off ? store() : null, it = t && itemOf(t, `${MANY}:${cid}`); if (it && it.status === 'open') { try { t.setStatus(it.id, 'done', 'taken-away'); } catch { } }   // what that item offered is done, from wherever it was pressed
    log(`[urgent] ${cid}: ${off ? 'no longer urgent' : 'may say urgent again'}, by a person's press`); return { ok: true, state: off ? 'off' : 'on' };
  }
  /** what a conversation and its jobs called urgent in 24 hours, for its line in Session Properties and on a job's card → { cid, n, turns, off } | null: nothing to say */
  function today(cid) {
    const g = guard(); if (!g || !cid || typeof g.urgentToday !== 'function') return null;
    const c = g.urgentToday(cid), off = g.urgentOff(cid); return c.today || c.turns || off ? { cid, n: c.today, turns: c.turns, off } : null;
  }
  if (app && typeof app.get === 'function') app.get('/api/urgent/:cid', (req, res) => { let u = null; try { u = today(String(req.params.cid)); } catch { u = null; } res.json({ urgent: u }); });
  if (app && typeof app.get === 'function') app.get('/api/spend/limits-now', (req, res) => { const g = guard(); let now = null; try { now = g && typeof g.limitsNow === 'function' ? g.limitsNow() : null; } catch { now = null; } res.json({ now }); });   // each limit's row in the settings: what is used, who waits, at what pace
  const pressed = (off) => (req, res) => {
    const w = require('../write-origin.js').ownerPageWhy(req);
    if (w) { const why = 'who may call a notice urgent is changed only by a person\'s press on this VibeSpace\'s own page'; return res.status(403).json({ ok: false, why, error: why }); }
    const r = set(req.params.cid, off); res.json({ ...r, state: r.ok ? 'pass' : 'none' });
  };
  if (app && typeof app.post === 'function') { app.post('/api/urgent/:cid/off', pressed(true)); app.post('/api/urgent/:cid/on', pressed(false)); }
  return { may: mayOf, said: saidOf, isShown: isShownNow, today, onPark, start, set, look, switched, _waits: waits, stop: () => { if (timer) unschedule(timer); timer = null; } };
}
function install(deps) { one = create(deps); return one; }
/** the settings were written (server.js onSettingsWrite): was it the switch for all? */
const noteSettingsWrite = (next, prev) => { const off = (x) => (x || {})['spend.urgentPasses'] === false; if (one && off(next) !== off(prev)) one.switched(); };
module.exports = { create, install, noteSettingsWrite, may, said, isShown, namesOfEnded, current: () => one, UNHEARD, MANY };
