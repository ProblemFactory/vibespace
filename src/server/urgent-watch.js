'use strict';
// WHO MAY SAY «URGENT», HOW OFTEN IT WAS SAID, AND WHAT WAS NOT HEARD (row B-8c64, the owner 2026-12-29; 主开发 r19430 to r19432). ONE module for every sender: a job, a schedule, an
// agent's message. The words are src/urgent-model.js; the gate that lets such a turn go past the limits src/spend-authorizer.js; the road conversation-deliver.js goesUrgent.
//  · WHOEVER SENDS MAY SAY IT. Two switches are the person's: one for everybody (Settings → Spending, spend.urgentPasses) and one press for one conversation and its jobs, offered by the item below. With
//    either off the notice goes as an ordinary one and its sender is told in the answer. Nobody is refused.
//  · IT IS COUNTED TO BE SEEN: the spend ledger keeps for a day what each conversation and its jobs called urgent, and what that started (spend-guard urgentSaid, urgentToday). Past thirty in an hour from
//    one of them ONE item stands in For you; nothing is held for it.
//  · WHAT CANNOT GO IN IS SHOWN: at once where that is known at once (its conversation does not run, its account cannot serve, a limit of 0), else after a minute. ONE item a sender and a conversation, which later
//    ones renew; it raises the notice of an arrival on every open page, says why and since when, and closes by itself once its words were heard.
const U = require('../urgent-model.js');
const belt = require('../agent-output-belt.js');   // a job's words on their way into For you, as every one of an agent's
const { toAgentText: agentText } = require('../peer-text.js');

const UNHEARD = 'urgent-unheard';
const MANY = 'urgent-many';
const LOOK_MS = 20 * 1000, MANY_AGAIN_MS = 60 * 60 * 1000;
let one = null;   // the process's own (jobs-wiring installs it): the groups engine and the jobs engine ask here
const FREE = Object.freeze({ ok: true });
/** may this sender call it urgent? `by` = { cid: the conversation it comes from, from: 'job:<id>' | 'group:<id>', name } → { ok } | { ok: false, why: 'all' | 'sender' } */
const may = (by) => (one ? one.may(by) : FREE);
/** …it did: counted → { today, hour, turns, most } */
const said = (by) => (one ? one.said(by) : null);

function create({ getDeliver = () => null, getGuard = () => null, getJobs = () => null, getGroups = () => null, getUserTodos = () => null, activeSessions = new Map(), serverSetting = () => undefined, sessionKeyOf = null, dataDir = null, app = null,
  now = () => Date.now(), schedule = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, unschedule = (t) => clearTimeout(t), log = () => { } } = {}) {
  const waits = new Map();   // what was called urgent and is not in yet: the park entry's id → { cid, from, name, words, since, why, shown, kind, at }
  let timer = null;
  const line = (s, max = 80) => agentText(String(s == null ? '' : s), { kind: 'line', max });
  const sessionOf = (cid) => { for (const [id, s] of activeSessions) if (s && (s.claudeSessionId === cid || s.backendSessionId === cid)) return [id, s]; return null; };
  const nameOf = (cid) => { const x = sessionOf(cid); return line((x && x[1].name) || (cid ? String(cid).slice(0, 8) : '?')); };
  const keyOf = (cid) => { const x = sessionOf(cid); try { return (x && sessionKeyOf && sessionKeyOf(x[1], x[0])) || `${(x && x[1].backend) || 'claude'}:${cid}`; } catch { return `claude:${cid}`; } };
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
  function file(cid, words, more) {
    const t = store(); if (!t) return null;
    try { return t.add(keyOf(cid), { origin: 'server', by: 'agent', kind: 'action', sessionName: nameOf(cid), text: U.english(words.text), detail: words.detail.map(U.english).join('\n'), i18n: words, ...more }); }
    catch (e) { log(`[urgent] an item was not filed: ${(e && (e.code || e.name)) || 'an error'}`); return null; }
  }
  /** past thirty in an hour: said once an hour, and renewed in place while it stands open */
  function fileMany(cid, c) {
    const t = store(), key = `${MANY}:${cid}`; if (!t) return;
    const had = t.idsWhere((i) => i.itemKey === key).map((id) => t.get(id)).filter(Boolean)[0];
    if (had && had.status !== 'open' && now() - (Number(had.resolvedAt || had.createdAt) || 0) < MANY_AGAIN_MS) return;   // a person put it away
    const m = c.most, job = !!m && String(m.from || '').startsWith('job:');
    file(cid, U.manyWords({ conversation: nameOf(cid), n: c.hour, most: m && m.name ? line(m.name) : null, job }), { urgency: 'normal', itemKey: key, action: { type: MANY, cid: String(cid) } });
  }
  /** the one item of a sender and a conversation: what waits there from it now, or none → closed */
  function draw(from, cid) {
    const mine = [...waits.values()].filter((w) => w.from === from && w.cid === cid && w.shown), key = `${UNHEARD}:${from}|${cid}`, t = store(); if (!t) return;
    const open = t.idsWhere((i) => i.itemKey === key && i.status === 'open');
    if (!mine.length) { for (const id of open) { try { t.setStatus(id, 'done', 'heard'); } catch { } } return; }
    const last = mine[mine.length - 1], job = from.startsWith('job:') ? from.slice(4) : null;
    file(cid, U.unheardWords({ name: last.name, job: !!job, to: nameOf(cid), words: last.words, since: Math.min(...mine.map((w) => w.since)), n: mine.length, why: last.why }),
      { urgency: 'high', itemKey: key, ...(job ? { jobId: job } : {}), action: { type: UNHEARD, cid: String(cid), at: last.at || null, why: last.why || null, ...(sessionOf(cid) ? { sessionId: String(sessionOf(cid)[0]) } : {}) } });
  }
  function show(id, why) { const w = waits.get(id); if (!w) return; const was = w.shown && w.why === why; w.why = why; w.shown = true; if (!was) { draw(w.from, w.cid); log(`[urgent] ${w.cid}: something urgent from ${w.from} is not heard yet (${U.whyKey(why)}): shown on every page and in For you`); } }
  function heard(id) { const w = waits.get(id); if (!w) return; waits.delete(id); if (w.shown) draw(w.from, w.cid); }
  /** is it still not told? Its words wait in the park, in the jobs' own store after a fall, or in the group's log behind the member's mark. Not known: it waits */
  function waitsStill(id, w) {
    try {
      const d = getDeliver(); if (d && typeof d.urgentParked === 'function' && d.urgentParked().some((e) => e.id === id)) return true;
      if (w.kind === 'jobs') { const jm = getJobs(); return !jm || !(jm.pendingNotifs instanceof Map) ? true : [...jm.pendingNotifs.values()].some((q) => q.some((n) => n && n.rt === id)); }
      const g = getGroups(); return g && typeof g.unreadAt === 'function' ? g.unreadAt(w.from.slice(6), w.cid, w.at) !== false : true;
    } catch { return true; }
  }
  function look() {
    timer = null; const at = now();
    for (const [id, w] of [...waits]) if (!waitsStill(id, w)) heard(id); else if (!w.shown && at - w.since >= U.UNHEARD_MS) show(id, w.why || 'slow');
    arm();
  }
  function arm() {
    if (timer || !waits.size) return;
    const next = Math.min(...[...waits.values()].map((w) => (w.shown ? LOOK_MS : Math.max(50, w.since + U.UNHEARD_MS - now()))));
    timer = schedule(look, Math.min(LOOK_MS, next));
  }
  function wait(e) {
    const u = e.urgent, words = e.producer === 'jobs' && e.meta && e.meta.ev && typeof e.meta.ev.what === 'string' ? belt.maskForSink(e.meta.ev.what.replace(/^announced: /, ''), { dataDir, message: true }).slice(0, 300) : null;
    waits.set(e.id, { cid: e.cid, from: String(u.from || '?'), name: line(e.producer === 'jobs' ? u.name : u.cid ? nameOf(u.cid) : u.name), words, since: Number(e.firstAt) || now(), why: null, shown: false, kind: e.producer, at: Number(e.meta && e.meta.at) || 0 });
    arm();
  }
  /** the ladder's own word for each of them (conversation-deliver emitRetry) */
  function onPark(ev, cid, e, extra = {}) {
    if (!e || !e.urgent) return false;
    if (ev === 'delivered') heard(e.id);
    else { if (!waits.has(e.id)) wait(e); const w = waits.get(e.id); if (w && e.cid) w.cid = e.cid; if (ev === 'held' || ev === 'fell') { const why = String(extra.kind === 'not-running' ? 'not-running' : extra.why || extra.kind || ''); if (U.atOnce(why)) show(e.id, why); else if (w) w.why = why; } }
    return false;
  }
  /** …and of one that it answered before it was parked: its conversation does not run, or takes no message now */
  function onUnheard(cid, e, why) { if (!e || !e.urgent) return; wait(e); if (U.atOnce(why)) show(e.id, why); else waits.get(e.id).why = why; }
  /** a hub that starts anew: what its park still holds is watched on, and an item of the run before it that nothing stands for closes */
  function start() {
    const d = getDeliver(); if (d && typeof d.onRetry === 'function') d.onRetry(onPark);
    if (d && typeof d.onUnheard === 'function') d.onUnheard(onUnheard);
    for (const e of (d && typeof d.urgentParked === 'function' ? d.urgentParked() : [])) wait(e);
    const t = getUserTodos(), jm = getJobs(), stands = () => { try { itemsOfBefore(); } catch (e) { log(`[urgent] the items of the run before this one could not be judged: ${(e && (e.code || e.name)) || 'an error'}`); } };
    const read = () => { if (t && typeof t.whenRead === 'function' && t.isHeldUnread && t.isHeldUnread()) t.whenRead(stands, 'the urgent notices not heard'); else stands(); };
    if (jm && typeof jm.afterRead === 'function') jm.afterRead(read, { notices: true }); else read();
  }
  /** each item that stands open from the run before: its words wait in the park, in the jobs' own store, or in a group's log behind the member's mark — then it stands on and is watched. None of these: it closes */
  function itemsOfBefore() {
    const s = store(), jm = getJobs(); if (!s) return;
    const kept = []; for (const [cid, q] of (jm && jm.pendingNotifs instanceof Map ? jm.pendingNotifs : [])) for (const n of q) if (n && n.urgent && n.rt) kept.push({ id: n.rt, cid, urgent: n.urgent, producer: 'jobs', firstAt: Number(n.at) || n.ts, meta: { ev: { what: String(n.text || '') } } });
    for (const id of s.idsWhere((i) => String(i.itemKey || '').startsWith(UNHEARD + ':') && i.status === 'open')) {
      const it = s.get(id), k = it && String(it.itemKey).slice(UNHEARD.length + 1), cut = k ? k.lastIndexOf('|') : -1; if (cut < 0) continue;
      const from = k.slice(0, cut), cid = k.slice(cut + 1), a = it.action || {}; for (const e of kept) if (e.cid === cid && String(e.urgent.from) === from && !waits.has(e.id)) wait(e);
      if (from.startsWith('group:') && Number(a.at) > 0) { const w = { cid, from, name: line((it.i18n && it.i18n.text && it.i18n.text.params && it.i18n.text.params.name) || '?'), words: null, since: Number(it.createdAt) || now(), why: null, shown: false, kind: 'groups', at: Number(a.at) }; if (waitsStill(id, w)) waits.set(id, w); }
      const mine = [...waits.values()].filter((w) => w.from === from && w.cid === cid); for (const w of mine) Object.assign(w, { shown: true, why: a.why || w.why });
      if (!mine.length) { try { s.setStatus(id, 'done', 'heard'); } catch { } }
    }
    arm();
  }
  /** THE PERSON'S PRESS: the word is taken away from one conversation and its jobs, or given back → { ok, state: 'off' | 'on' } */
  function set(cid, off) { const g = guard(); if (!g || typeof g.setUrgentOff !== 'function') return { ok: false, state: 'none' }; g.setUrgentOff(String(cid), off === true); log(`[urgent] ${cid}: ${off ? 'no longer urgent' : 'may say urgent again'}, by a person's press`); return { ok: true, state: off ? 'off' : 'on' }; }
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
  return { may: mayOf, said: saidOf, today, onPark, start, set, look, _waits: waits, stop: () => { if (timer) unschedule(timer); timer = null; } };
}
function install(deps) { one = create(deps); return one; }
module.exports = { create, install, may, said, current: () => one, UNHEARD, MANY };
