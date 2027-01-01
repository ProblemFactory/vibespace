'use strict';
/**
 * A MEMBER STOPS FOR A PERMISSION: IT LIES WITH ITS LEAD, OR WITH THE PERSON (主开发 r19889, row B-5418). ORCH: whom it goes to says PURE src/team-approval.js, what is kept of it PURE src/team-asks-kept.js (in the team's record), the words PURE src/team-approval-words.js. Of questions that an agent files itself: src/server/team-questions.js,
 * whose road to the lead this one takes.
 *   look     what a conversation waits for now, beside its rows: each request of a member is judged once, as it comes, and has a row with the one it lies with. A row whose request is over goes
 *   tell     what came for one lead within a breath is ONE message of that member to it, and wakes it once; its pace, its bounds and its cost are an urgent question's, and the member is who began that turn. Not heard: the person's, at once. WHAT STANDS AT A LIMIT IS NOT WAITED FOR, though the message groups would keep that wake for later: its member stands still. WHAT IS HELD BACK FOR SECONDS AND GOES
 *            BY ITSELF (src/wake-heard.js: the pace between two, the line on one account) LIES WITH THE LEAD MEANWHILE: a minute, in which the lead is in no turn, and it is the person's (not_told), once. That it came is read from the lead's next turn, whoever began that: it has the message. A message that its lead has not read is taken back once nobody waits for its answer any more: a wake for nothing is a turn that somebody pays for
 *   sweep    what lies with a lead is judged anew every ten seconds while there is any, and as that minute is over: the lead's turn that had it is over, or it has rested for a minute, or half an hour has passed, or it may not do that itself any more: the person's. It starts no turn
 *   answer   the lead's word. ALL OF IT IS JUDGED ONCE MORE at that moment, for the request that stands there then. In this order: the answer's row is ON THE DISK, then the frame goes to the program. The other way round a hub that stops between the two would hear that program say «accepted» and take it for the person's
 *   pressed  the person answered: over for everybody. A No of theirs is kept: whatever that member asks for in that turn is the person's, and that very step for good
 *   gave     was the yes to this request a lead's? Whoever hears a program say «accepted» asks here (src/mode-reach.js noteCommand)
 * What the person had before them never goes to a lead: a row with the person stays with the person, and so does a request that stands in For you already (one of before this was there, or of a conversation that is put into a team while it waits).
 * A ROW THAT GOES WITH ITS MEMBER OR ITS TEAM (taken out, put away) says nothing to anybody, so what lay with a lead is remembered (`had`): the next team judges its request anew, and where there is none it is the person's, in For you too.
 * WHILE A REQUEST IS BEING JUDGED it waits for nobody, two seconds at the most: the files of settings are read for it, and every list would say «waits for you» and take it back.
 */
const crypto = require('crypto');
const TA = require('../team-approval.js');
const LAB = require('../team-labels.js');
const KEPT = require('../team-asks-kept.js');
const W = require('../team-approval-words.js');
const CEILING = require('../team-ceiling.js');
const PT = require('../peer-text.js');
const { usedFor } = require('../trail-team.js');   // the book of decisions: by which right an act in a team is done
const { hearing } = require('../wake-heard.js');
const { chipAsksOf } = require('../helper-ask.js');
const { createMessageManager, addAsksObserver } = require('../normalizers.js');
const { turnOf } = require('./turn-facts.js');
const HEARD = require('../harnesses/asks-heard.js');   // how each program writes a request, and whether its No takes words along
const { toolAllowlistCaps } = require('../backend-caps.js');
const { sameConversation, conversationOf } = require('../task-membership.js');

const TELL_MS = 1500, TICK_MS = 10 * 1000, REST_MS = 60 * 1000, UNTOLD_MS = 60 * 1000, HEAR_MS = 60 * 1000, GRACE_MS = 2 * 60 * 1000, JUDGED_MS = 2000;
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more }), errWord = (e) => String((e && (e.code || e.name)) || 'an error'), hash = (v, n) => crypto.createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, n);
const newId = () => `perm-${crypto.randomBytes(4).toString('hex')}`, addressed = (key) => typeof key === 'string' && !!key && !key.startsWith('webui:');

/** a request that waits in a conversation whose history nobody has read since a start of VibeSpace: looked up in what its program said last → { permission } | 'over' | null: not known there */
function fromRing(s, which) {
  const f = HEARD.askIn(s.backend, s.buffer, which); if (!f) return null; if (f.over) return 'over';
  const mm = createMessageManager(s.backend, 'ring', {}); for (const r of f.ask) mm.processLive(r); const p = (mm.messages || []).map((m) => m && m.permission).filter((x) => x && String(x.requestId) === which.rid).pop(); return p ? { permission: p } : null;
}
/** WHAT A CONVERSATION WAITS FOR NOW → [{ rid, call, permission, helper }], the helpers' inside of it too */
function waitingOf(s, rows = []) {
  const mm = s._normalizer, out = [];
  for (const a of chipAsksOf(s)) {
    const rid = String(a.requestId), card = a.kind === 'helper' ? null : (mm.messageIndex && typeof mm.messageIndex.get === 'function' && mm.messageIndex.get(a.msgId)) || (mm.messages || []).find((m) => m && m.id === a.msgId), helper = a.kind === 'helper' ? a.ask || ((typeof mm.helperAskById === 'function' && mm.helperAskById(rid)) || {}).ask : null, p = card ? card.permission : helper;
    if (p && p.requestId != null) out.push({ rid, call: a.toolUseId == null ? null : String(a.toolUseId), permission: p, helper: a.kind === 'helper' ? a.label || 'one without a name' : '' });
  }
  if (!s._historyLoaded) for (const r of rows) if (!out.some((x) => x.rid === r.rid && x.call === r.call)) { const p = fromRing(s, r); if (p && p !== 'over') out.push({ rid: r.rid, call: r.call, permission: p.permission, helper: '' }); else if (!p) out.push({ rid: r.rid, call: r.call, permission: null, helper: '' }); }   // (`permission` null: it may wait still, and nobody here knows what it is)
  return out;
}

/**
 * @param {object} o
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object, id: string) => string|null} o.keyOf   a live one's key
 * @param {(key: string) => string|null} o.nameOf   one by its name
 * @param {(key: string) => object} o.leadFacts   { runs, terminal, limited } of whoever leads (src/server/team-questions.js)
 * @param {(what: object) => Promise<object>} o.go   the road of an urgent question to the lead (the same)
 * @param {(what: { from, group, id }) => Promise} o.takeBack   a message of `from` that nobody has read is taken back (src/server/groups-engine.js takeBack)
 * @param {() => Promise<boolean>} o.fence   does Codex's sandbox work on this machine
 * @param {(s: object, step: object) => Promise<boolean|null>} o.asksFirst   does a rule in the files that count for that conversation ask about this step (src/server/team-line-read.js)
 * @param {(s: object, step: object, named: string[]) => Promise<object|null>} o.touches   what that step names on the disk, and the paths that its program stopped for (the same file) → { guarded, known } | null
 * @param {string} o.dataDir   whose secrets are masked (src/agent-output-belt.js): in what another conversation reads, and in a lead's words before they are kept · `mask`: a suite's own
 * @param {(s: object, key: string) => object|null} o.holdOf   the hold it stands under (src/server/member-holds.js)
 * @param {(s: object, frame: object) => object} o.write   the lead's road to the program (src/server/helper-asks.js answerByLead)
 * @param {(s: object, text: string) => Promise} o.beside   words into the turn that runs there, waking nobody
 * @param {(s: object, asked: object) => void} o.toPerson   it is the person's from now on: For you has it at once
 * @param {(s: object) => void} o.changed   what the pages show of this conversation is another
 * @param {(s: object, rid: string) => boolean} o.inTray   does this request stand in For you already, or was it hidden there by the person · `tray(s)`: For you looks at that conversation again (src/server/main-asks.js, helper-asks.js `sync`)
 * @param {() => Promise} o.begun   all that ran is back on the list
 */
function create({ tasks, sessions, keyOf, nameOf = () => null, leadFacts, go, takeBack = async () => { }, fence = async () => false, asksFirst = async () => null, touches = async () => null, dataDir = null, mask = (t) => require('../agent-output-belt.js').maskForSink(t, { dataDir, message: true }), holdOf = () => null, write, beside = async () => { }, toPerson = () => { }, inTray = () => false, tray = () => { }, changed = () => { }, begun = () => Promise.resolve(), now = Date.now, log = () => { }, clock = { set: (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clear: clearTimeout } }) {
  let ready = false, from = now(), timer = null, fenced = false;
  const judging = new Map(), had = new Map(), tried = new WeakMap(), busy = new Set(), soon = new Map(), turns = new Map(), absent = new Map(), sent = new Map(), behind = new Map();   // the requests that are being judged → { at, clock } · what lies with a lead: its id → { T, row } · a conversation → those of its requests that were judged once, whatever came of it · the rows an answer is on its way for · one lead and member → the clock of their message · lead → its last turn's end { opened, at } · rows of one that does not run → since when · a row → the message that told of it { from, group, id, rows } · a row whose message is held back, sent while its lead was in a turn → when that turn ended, 0: not yet
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  const liveOf = (key) => { for (const [id, s] of sessions()) { const k = keyOf(s, id); if (k && sameConversation(k, key)) return { id, s }; } return null; };
  const nameNow = (key) => { const hit = liveOf(key); return (hit && hit.s.name) || nameOf(key) || key; };
  /** the team a conversation is of now, as it is for that one: whoever leads it is the nearest above it, the lead of its label before the team's (src/team-labels.js forOne), as its questions have it */
  const placeOf = (key) => { const tk = store(), T = tk && key ? tk.teamsWith(key)[0] : null, here = T ? tk.get(T).sessions || [] : []; return T ? { T, team: LAB.forOne(tk.ledOf(T), here, key, sameConversation), here, led: tk.get(T).led } : null; };
  /** does `by` lead that one, from any place above it · does it lead anybody */
  const leadsIt = (T, by, key) => { const tk = store(), team = tk && tk.ledOf(T); return !!team && LAB.leadsOne(team, tk.get(T).sessions || [], by, key, sameConversation); };
  const leadsSome = (T, key) => { const tk = store(), team = tk && tk.ledOf(T); return !!team && ((!!team.lead && sameConversation(team.lead, key)) || (team.labels || []).some((l) => !l.away && !!l.lead && sameConversation(l.lead, key))); };
  const rawOf = (T) => { const tk = store(); return tk ? (tk.get(T) || {}).led : null; }, rowsOf = (T) => KEPT.read(rawOf(T)).rows;
  const put = (T, fn) => { try { const tk = store(); return !!tk && tk.writeLed(T, 'what a member waits for', fn); } catch (e) { const cause = errWord(e); log(`${T}: what a member waits for could not be written (${cause})`); return false; } };
  const is = (w, r) => w.rid === r.rid && w.call === r.call;

  // ── THE FACTS ──
  const markOf = (s, w) => hash([s.backend, w.rid, w.call, w.permission.toolName, w.permission.method || null, w.permission.kind || null, w.permission.input || null, w.permission.questions || null, w.permission.asked || null], 32);
  const refusedAs = (permission) => hash(TA.matterOf(permission), 32), openedAt = (s) => (s._turnOpenLate ? 0 : Number(s._turnOpenedAt) || 0);
  function saidNo(led, key, s, permission) { const n = KEPT.noFor(led, key); return n.is.includes(refusedAs(permission)) || (n.at > 0 && !(openedAt(s) > n.at)); }   // (a turn of which nobody knows when it began is taken for the one in which the person said no)
  /** the tool as Claude names it, for the files of settings of either program */
  const stepOf = (p) => ({ tool: p.toolName, command: p.toolName === 'Bash' && p.input ? String(p.input.command || '') : '' });
  /** was the lead refused that tool, or has its program none such, that anybody here knows of */
  function lacks(lead, p) { const pick = lead._toolPick || {}; return (toolAllowlistCaps(lead.backend) || {}).kind === 'tools' ? (Array.isArray(pick.deny) ? pick.deny : []).includes(p.toolName) : /^Web/.test(String(p.toolName)); }
  /** a request as its lead reads it: what the belt for an agent's text changes in it, or takes off it, is not what would run */
  const readBy = (whole) => PT.toAgentText(whole, { kind: 'block', max: TA.WHOLE_MAX + 200 });
  /** all of them but `ruled` and `paths`, which files say: read at once */
  function factsOf(p, key, s, w) {
    const words = w.permission.kind === 'user_input', hit = p.team.lead ? liveOf(p.team.lead) : null, l = hit ? hit.s : null, whole = W.wholeOf(w.permission, { cwd: s.cwd || '', helper: w.helper }), hold = holdOf(s, key), at = p.here.find((k) => sameConversation(k, key));
    return { team: p.team, here: p.here, asker: at || key, program: s.backend, permission: w.permission, whole, words, own: !words && /vibespace-/i.test(JSON.stringify(w.permission.input || '')), away: !!(s.host || (l && l.host)), saidNo: saidNo(p.led, key, s, w.permission), held: !!hold && !hold.by, secret: !!whole && (mask(whole) !== whole || readBy(whole) !== whole), plans: CEILING.inPlan(s), files: null,
      mine: CEILING.stepsOfSession(s, { fence: fenced }), lead: { ...leadFacts(p.team.lead), ...(l ? { plans: CEILING.inPlan(l), lacks: lacks(l, w.permission), bounds: CEILING.stepsOfSession(l, { fence: fenced }) } : {}) } };
  }
  /** by what is known at once. `ruled`, `paths`: as they were read */
  const verdict = (p, key, s, w, ruled = false, paths = { guarded: false, known: true }) => (w.permission ? TA.goesTo({ ...factsOf(p, key, s, w), ruled, paths }) : { with: 'person', lead: p.team.lead, why: 'not_known' });
  /** THE WHOLE VERDICT: the files of settings are asked where all else would let it go to the lead, those that count for the member and those that count for the lead, for its yes is good for what it would do unasked itself. And what the step touches is looked up on the disk */
  async function judged(key, s, w) {
    fenced = (await Promise.resolve(fence()).catch(() => false)) === true; let p = placeOf(key); if (!p) return null; const quick = verdict(p, key, s, w); if (!quick || quick.with !== 'lead' || w.permission.kind === 'user_input') return quick;
    const l = liveOf(p.team.lead), step = stepOf(w.permission), named = (w.permission.asked || {}).paths || [], [paths, ...all] = await Promise.all([Promise.resolve(touches(s, { ...step, input: w.permission.input }, named)).catch(() => null), ...[s, l && l.s].map((x) => (x ? Promise.resolve(asksFirst(x, step)).catch(() => null) : null))]), ruled = all.includes(true) ? true : all.every((x) => x === false) ? false : null;
    p = placeOf(key); return p ? verdict(p, key, s, w, ruled, paths) : null;
  }

  // ── IT COMES, IT WAITS, IT GOES ON ──
  const tagOf = (key, rid, call) => JSON.stringify([key, String(rid), call == null ? null : String(call)]);
  /** a conversation's requests beside its rows. Asked at each change of them (src/normalizers.js addAsksObserver), and by the sweep */
  function look(s) {
    if (!ready || !s) return; let id = s._webuiId; if (!id) for (const [k, x] of sessions()) if (x === s) id = k; const key = keyOf(s, id), p = placeOf(key); if (!p) return;
    const rows = rowsOf(p.T).filter((r) => sameConversation(r.key, key)), waits = waitingOf(s, rows), over = rows.filter((r) => !busy.has(r.id) && !waits.some((w) => is(w, r))); if (over.length && put(p.T, (led) => KEPT.withoutRows(led, over.map((r) => r.id)))) { for (const r of over) unsay(p.T, r.id); changed(s); }
    if (p.team.lead && sameConversation(p.team.lead, key)) return; const once = new Set(waits.map((w) => tagOf(key, w.rid, w.call)).filter((t) => tried.get(s)?.has(t))); tried.set(s, once);
    for (const w of waits) { const tag = tagOf(key, w.rid, w.call); if (!w.permission || judging.has(tag) || rows.some((r) => is(w, r))) continue; once.add(tag); judging.set(tag, { at: now(), clock: clock.set(() => news(s), JUDGED_MS) }); take(key, s, w).catch((e) => { const cause = errWord(e); log(`${p.T}: a member's request could not be judged (${cause}): the person has it`); }).finally(() => { const j = judging.get(tag); if (j) clock.clear(j.clock); judging.delete(tag); news(s); }); }
  }
  /** with whom something lies is another now: For you looks again, and the pages hear it */
  function news(s) { try { tray(s); } catch (e) { const cause = errWord(e); log(`For you did not look at what a member waits for (${cause})`); } changed(s); }
  async function take(key, s, w) {
    const v = await judged(key, s, w), p = placeOf(key), is_ = waitingOf(s).find((x) => is(x, w)); if (!v || !p || !is_ || rowsOf(p.T).some((r) => sameConversation(r.key, key) && is(w, r))) return;
    const theirs = v.with === 'lead' && inTray(s, w.rid), leads = v.with === 'lead' && !theirs, row = { id: newId(), key, rid: w.rid, call: w.call, with: leads ? 'lead' : 'person', lead: v.lead, why: theirs ? 'before_user' : v.why || null, since: now(), mark: markOf(s, is_) };
    if (put(p.T, (led) => KEPT.withRow(led, row)) && leads) { log(`${p.T}: ${row.id} of ${key} lies with its lead`); had.set(row.id, { T: p.T, row }); tellSoon(p.T, key, v.lead); arm(); }
  }
  /** it is the person's from here on, and never comes back */
  function toUser(T, row, why, { note = null } = {}) {
    if (!put(T, (led) => KEPT.withRow(led, { ...row, with: 'person', why, since: now(), from: true, ...(note ? { note } : {}) }))) return false; log(`${T}: ${row.id} went to the person (${why})`); unsay(T, row.id);
    const hit = liveOf(row.key); if (hit) { const w = waitingOf(hit.s, [row]).find((x) => is(x, row)); try { toPerson(hit.s, { ...row, why, note, permission: w ? w.permission : null, helper: w ? w.helper : '' }); } catch (e) { const cause = errWord(e); log(`${T}: ${row.id} is not in For you (${cause})`); } changed(hit.s); } return true;
  }
  /** what lay with a lead and has no row any more, though nobody answered it: its member was taken out, or its team put away */
  function orphans(tk) {
    const rows = new Map(tk.teams().flatMap((T) => rowsOf(T).map((r) => [r.id, { T, row: r }]))), lost = [...had].filter(([id]) => !rows.has(id)); had.clear(); for (const [id, x] of rows) if (x.row.with === 'lead') had.set(id, x);
    for (const [id, { T, row }] of lost) {
      unsay(T, id); const hit = liveOf(row.key), w = hit && waitingOf(hit.s, [row]).find((x) => is(x, row)); if (!w) continue; log(`${T}: ${id} went with its member or its team (left_team)`); if (placeOf(row.key)) { look(hit.s); continue; }
      try { toPerson(hit.s, { ...row, with: 'person', why: 'left_team', permission: w.permission, helper: w.helper }); } catch (e) { const cause = errWord(e); log(`${T}: ${id} is not in For you (${cause})`); } changed(hit.s);
    }
  }
  function tellSoon(T, key, lead) { const tag = JSON.stringify([T, key, lead]); if (soon.has(tag)) return; soon.set(tag, clock.set(() => { soon.delete(tag); tell(T, key, lead).catch((e) => { const cause = errWord(e); log(`${T}: its lead could not be told (${cause})`); }); }, TELL_MS)); }
  async function tell(T, key, lead) {
    const mine = () => rowsOf(T).filter((r) => r.with === 'lead' && !r.told && !r.sent && !busy.has(r.id) && sameConversation(r.key, key) && sameConversation(r.lead, lead)), hit = liveOf(key), rows = mine(); if (!rows.length) return;
    const waits = hit ? waitingOf(hit.s, rows) : [], asks = rows.map((r) => ({ r, w: waits.find((x) => is(x, r)) })).filter((x) => x.w && x.w.permission && markOf(hit.s, x.w) === x.r.mark);
    for (const r of rows) if (!asks.some((x) => x.r.id === r.id)) toUser(T, r, 'not_known'); if (!asks.length) return;
    for (const part of W.parted(asks.map(({ r, w }) => ({ id: r.id, r, words: w.permission.kind === 'user_input', whole: readBy(W.wholeOf(w.permission, { cwd: hit.s.cwd || '', helper: w.helper })) })))) await handed(T, key, lead, mine, part);
  }
  /** …one message of them, and what becomes of it */
  async function handed(T, key, lead, mine, asks) {
    const text = W.toLead(asks), at = now(), its = liveOf(lead), runs = !!its && turnOf(its.s) === 'running', r = addressed(lead) && addressed(key) ? await go({ key, to: lead, text, wake: true, set: true }) : no('no_id', ''), h = hearing(r, at), comes = h.heard === 'soon' && !(h.at !== null && h.at - at > HEAR_MS), still = mine().filter((x) => asks.some((a) => a.r.id === x.id));
    if (r && r.ok && r.group && r.message) { /* (its name in that group's log: no other is known there) */ const m = { from: key, group: r.group.id, id: r.message.vendorId || r.message.id, rows: still.map((x) => x.id) }; for (const x of still) sent.set(x.id, m); }
    if (h.heard !== 'now' && !comes) { log(`${T}: its lead could not be told of ${still.map((x) => x.id).join(', ')} (${h.why || h.by})`); for (const x of still) toUser(T, x, 'not_told'); return; }
    if (comes) { log(`${T}: the word to its lead of ${still.map((x) => x.id).join(', ')} is held back for a moment (${h.by}): it goes by itself`); if (runs) for (const x of still) behind.set(x.id, 0); }
    put(T, (led) => still.reduce((l, x) => KEPT.withRow(l, { ...x, ...(comes ? { sent: at, by: h.by } : { told: now() }) }), led)); arm();
  }
  const turnOfLead = (key) => [...turns].filter(([k]) => sameConversation(k, key)).map(([, x]) => x).pop() || { opened: 0, at: 0 };
  /** HELD BACK ON ITS WAY: has it come since → when | 0. By the lead's next turn, which has the message, and by no second look at the message. The turn that ran there as it was sent is not that one, also where its begin was heard only later */
  function came(row) {
    const t = turnOfLead(row.lead), hit = liveOf(row.lead); if (behind.get(row.id) === 0) { if (!(t.at >= row.sent)) return 0; behind.set(row.id, t.at); }
    const opened = Math.max(t.opened, hit ? openedAt(hit.s) : 0); return opened >= row.sent && opened > (behind.get(row.id) || 0) ? opened : 0;
  }
  /** …and until when is it waited for → the moment | 0: its lead is in a turn, and what comes meanwhile stands behind that one */
  const waitedTill = (row) => { const hit = liveOf(row.lead); return hit && turnOf(hit.s) === 'running' ? 0 : Math.max(row.sent, from, turnOfLead(row.lead).at) + HEAR_MS; };
  /** its lead is asked no more about `id`: the message is taken back, where the lead has not read it and is asked about nothing else in it */
  function unsay(T, id) { behind.delete(id); const m = sent.get(id); if (!m) return; sent.delete(id); if (rowsOf(T).some((r) => r.with === 'lead' && m.rows.includes(r.id) && r.id !== id)) return; for (const x of m.rows) sent.delete(x); Promise.resolve(takeBack({ from: m.from, group: m.group, id: m.id })).catch((e) => { const cause = errWord(e); log(`${T}: a message that nobody waits for was not taken back (${cause})`); }); }
  /** did the lead have it and end without an answer: a turn that began behind the message is over, or it has had none for a minute */
  function endedFor(row) {
    if (!row.told) return false; const hit = liveOf(row.lead), t = turnOfLead(row.lead); if (t.opened >= row.told && t.at >= row.told) return true;
    return !!hit && turnOf(hit.s) !== 'running' && now() - Math.max(row.told, t.at, from) >= REST_MS;
  }
  /** what lies with a lead, judged anew by what is known at once */
  function sweep() {
    const tk = store(); if (!ready || !tk) return; const t = now(), seen = new Set();
    for (const T of tk.teams()) for (const r0 of rowsOf(T)) {
      const hit = liveOf(r0.key); if (!hit) { seen.add(r0.id); if (!absent.has(r0.id)) absent.set(r0.id, t); else if (t - absent.get(r0.id) >= GRACE_MS) put(T, (led) => KEPT.withoutRows(led, [r0.id])); continue; }
      if (r0.with === 'person' || busy.has(r0.id)) continue; look(hit.s); let r = rowsOf(T).find((x) => x.id === r0.id); if (!r || r.with === 'person') continue;
      if (r.sent) { const told = came(r); if (told && put(T, (led) => KEPT.withRow(led, { ...r, told }))) { behind.delete(r.id); r = rowsOf(T).find((x) => x.id === r0.id) || r; } }
      if (r.with === 'answered') { if (t - r.since >= UNTOLD_MS) toUser(T, r, 'not_told'); continue; }   // (its program never said that it heard it)
      const w = waitingOf(hit.s, [r]).find((x) => is(x, r)), p = placeOf(r.key); if (!w) continue; const why = !w.permission || markOf(hit.s, w) !== r.mark ? { why: 'not_known' } : TA.movesOn({ lies: r, now: p && p.T === T ? verdict(p, r.key, hit.s, w) : null, ended: endedFor(r), at: t, same: sameConversation });
      if (why) { toUser(T, r, why.why); continue; } if (r.sent) { const till = waitedTill(r); if (till && t >= till) toUser(T, r, 'not_told'); continue; }
      if (!r.told && t - r.since > UNTOLD_MS) tellSoon(T, r.key, r.lead);   // (a stop of VibeSpace between the row and the message)
    }
    for (const k of [...absent.keys()]) if (!seen.has(k)) absent.delete(k); orphans(tk); arm();
  }
  const anyLies = () => { const tk = store(); return !!tk && tk.teams().some((T) => rowsOf(T).some((r) => r.with !== 'person' || absent.has(r.id))); };
  function arm() {
    if (timer || !ready || !anyLies()) return; const till = store().teams().flatMap(rowsOf).filter((r) => r.sent).map(waitedTill).filter(Boolean);
    timer = clock.set(() => { timer = null; sweep(); }, Math.max(1000, Math.min(TICK_MS, ...till.map((x) => x - now()))));
  }

  // ── WHAT WHOEVER LEADS DOES WITH IT (src/server/team-acts.js has asked that it leads) ──
  function find(T, word) {
    if (!store()) return no('not_ready', 'the Task Groups are not read yet: nothing was done, ask again in a moment'); const q = String(word || '').trim().toLowerCase(), a = KEPT.read(rawOf(T)), row = a.rows.find((r) => r.id === q), said = a.said.find((r) => r.id === q);
    if (row && row.with !== 'answered') return row.with === 'lead' ? { ok: true, row } : no('with_the_user', `${row.id} is before the user, for ${W.WHY_SAID[row.why] || W.WHY_SAID.not_known}: only the user answers it now. Nothing was done`);
    const open = a.rows.filter((r) => r.with === 'lead').map((r) => r.id); return said || row ? no('question_over', `${(said || row).id} was answered already${said ? ', from here' : ', by the user'}: nothing was done`) : no('no_question', `there is no request "${PT.toAgentText(q, { kind: 'line', max: 80 })}" that waits in this team: it was answered by the user, taken back, or never was${open.length ? `. Open are ${open.join(', ')}` : ''}. Nothing was done`);
  }
  const REFUSED = Object.freeze({ asks_other: 'that member asks for something else by now', not_lead: 'another one leads that member, and only that one answers this', with_the_user: 'it is before the user by now', no_question: 'it does not wait any more' });
  /** `yes`: may it take this step · `text`: why not, or the answer to a question in words (`answers`) */
  /** by which right it answers: its place as the one that leads, as the book of decisions has it (src/trail-team.js) */
  const byLead = (T, me) => { const tk = tasks(), g = tk && typeof tk.ledOf === 'function' ? tk.ledOf(T) : null; return g ? usedFor(g, tk.get(T).sessions || [], T, me, 'words') : []; };
  async function answer(T, me, { question, yes = false, text = null, answers = false } = {}) {
    const f = find(T, question); if (!f.ok) return f; const id = f.row.id, said = mask(String(text || '').trim()); if (busy.has(id)) return no('not_ready', 'an answer to it is on its way already: nothing was sent');
    const at = () => { const row = rowsOf(T).find((r) => r.id === id), hit = row && liveOf(row.key), w = hit && waitingOf(hit.s, [row]).find((x) => is(x, row)); return row && w && w.permission ? { row, s: hit.s, w } : null; };
    const first = at(); if (!first) return no('question_over', `${id} does not wait any more: nothing was sent`); const words = first.w.permission.kind === 'user_input';
    if (words !== answers) return no('bad_args', words ? `${id} is a question in words: vibespace-team answer ${id} "..."` : `${id} asks for a step: vibespace-team allow ${id}, or vibespace-team deny ${id} "why"`); if (words && !said) return no('bad_args', 'the answer has no words in it: nothing was sent');
    busy.add(id); let wrote = false; const undo = () => { if (wrote) put(T, (led) => KEPT.withoutSaid(led, id)); wrote = false; };
    try {
      const v = await judged(first.row.key, first.s, first.w), is2 = at(), ask = words || yes, may = is2 ? TA.mayAnswer({ lies: is2.row, by: me, now: v, mark: markOf(is2.s, is2.w), same: sameConversation, yes: ask }) : { ok: false, code: 'no_question' };
      const refuse = (code) => { const row = rowsOf(T).find((r) => r.id === id), mine = Object.hasOwn(REFUSED, code); if (!mine && row && row.with === 'lead') toUser(T, row, code); return no(code === 'no_question' ? 'question_over' : code, `${REFUSED[code] || `this is not yours to allow: ${W.WHY_SAID[code] || W.WHY_SAID.not_known}`}. Nothing was sent${!mine ? ', and it is before the user now' : ''}`); };
      if (!may.ok) return refuse(may.code); const { s, w, row } = is2, name = nameNow(me), one = { id, key: row.key, rid: row.rid, call: row.call, by: me, name, yes: ask, kind: words ? 'words' : 'step', what: W.lineOf(w.permission), text: said || null, at: now() };
      wrote = put(T, (led) => KEPT.withSaid(led, one)); const kept = wrote && (await store().persisted()) !== false; if (!kept) { undo(); const r = rowsOf(T).find((x) => x.id === id); if (r && r.with === 'lead') toUser(T, r, 'not_known'); return no('not_written', 'your answer could not be written down, so it was not sent: it is before the user now'); }
      // the disk took a while: the person may have pressed, the lead's mode may be another
      const last = at(), p = placeOf(row.key), then = last && p ? TA.mayAnswer({ lies: last.row, by: me, now: verdict(p, row.key, last.s, last.w), mark: markOf(last.s, last.w), same: sameConversation, yes: ask }) : { ok: false, code: 'no_question' }; if (!then.ok) { undo(); return refuse(then.code); }
      const q = words ? (w.permission.questions || [])[0] : null, tells = HEARD.whyWithNo(s.backend), sent = write(s, { requestId: w.permission.requestId, approved: ask, record: w.permission, under: byLead(T, me), ...(words ? { answers: { [q.question]: W.answered(name, said) } } : {}), ...(ask ? {} : { denyMessage: W.denied(name, said) }) });
      if (!sent.ok) { undo(); if (sent.code === 'settled') return refuse('no_question'); const r = rowsOf(T).find((x) => x.id === id); if (r && r.with === 'lead') toUser(T, r, 'not_told'); return no('failed', `the answer did not reach its program (${PT.toAgentText(String(sent.why || ''), { kind: 'line', max: 300 })}): it is before the user now`); }
      wrote = false; const waits = at(); if (waits) put(T, (led) => KEPT.withRow(led, { ...waits.row, with: 'answered', since: now() })); arm(); log(`${T}: ${me} ${words ? 'answered' : ask ? 'allowed' : 'did not allow'} ${id}`); if (!ask && !tells) await Promise.resolve(beside(s, W.denied(name, said, { to: W.lineOf(w.permission) }))).catch((e) => { const cause = errWord(e); log(`${T}: why ${id} was not allowed did not reach its member (${cause})`); });
      return { ok: true, question: id, member: row.key, name: PT.toAgentText(nameNow(row.key), { kind: 'line', max: 80 }), ...(words ? { answered: true } : { allowed: ask }) };
    } finally { busy.delete(id); const hit = liveOf(f.row.key); if (hit) { look(hit.s); changed(hit.s); } }
  }
  function pass(T, me, { question, text = null } = {}) {
    const f = find(T, question); if (!f.ok) return f; if (!leadsIt(T, me, f.row.key)) return no('not_lead', `${f.row.id} is of a member that another one leads: nothing was done`); if (busy.has(f.row.id)) return no('not_ready', 'an answer to it is on its way: nothing was done'); const note = String(text || '').trim();
    return toUser(T, f.row, 'passed', { note: note || null }) ? { ok: true, question: f.row.id, member: f.row.key, name: PT.toAgentText(nameNow(f.row.key), { kind: 'line', max: 80 }) } : no('not_written', 'it could not be written down: nothing was done');
  }
  /** what is open in the team, for `show`: whoever leads sees all of it, another one its own → [{ id, from, what, whole?, with, why?, at }] */
  function open(T, me, leads) {
    return rowsOf(T).filter((r) => r.with !== 'answered' && (leads || sameConversation(r.key, me))).map((r) => { const hit = liveOf(r.key), w = hit && waitingOf(hit.s, [r]).find((x) => is(x, r)), p = w && w.permission; return { id: r.id, from: r.key, what: p ? W.lineOf(p) : '', ...(p && p.kind === 'user_input' ? { words: true } : {}), ...(p && r.with === 'lead' ? { whole: readBy(W.wholeOf(p, { cwd: hit.s.cwd || '', helper: w.helper })) } : {}), with: r.with, ...(r.why ? { why: r.why } : {}), at: new Date(r.since).toISOString() }; });
  }

  // ── WHOEVER HEARS A YES, OR A NO ──
  /** THE PERSON ANSWERED, and it went (src/server/helper-asks.js onPressed): over for the lead, also while its program has not said that it heard it. A No is kept */
  function pressed(s, { requestId, approved, record }) {
    const key = keyOf(s, s._webuiId), p = placeOf(key); if (!p) return; const rows = rowsOf(p.T).filter((r) => sameConversation(r.key, key)), w = waitingOf(s, rows).find((x) => x.rid === String(requestId)), row = w && rows.find((r) => is(w, r));
    put(p.T, (led) => { const l = approved ? led : KEPT.withNo(led, key, refusedAs(record), now()); return w ? KEPT.withRow(l, { ...(row || { id: newId(), key, rid: w.rid, call: w.call, lead: p.team.lead, mark: null }), with: 'answered', since: now() }) : l; }); if (row) unsay(p.T, row.id); arm();
  }
  /** was it a lead's → true · false · null: nobody knows */
  function gave(s, rid, call) { const tk = tasks(), key = keyOf(s, s._webuiId); if (!tk) return null; if (!key) return false; if (tk.isHeldUnread()) return null; return tk.teams({ all: true }).some((T) => KEPT.gaveYes((tk.get(T) || {}).led, key, rid, call)); }
  /** where this request lies → { with: 'lead' · 'person' · 'answered', … } | null: it is no member's, or nobody has said yet. `moved`: a lead had it before */
  function lies(s, rid) { const key = keyOf(s, s._webuiId), p = placeOf(key), r = p && rowsOf(p.T).find((x) => x.rid === String(rid) && sameConversation(x.key, key)); return r ? { with: r.with, id: r.id, lead: r.lead, why: r.why, since: r.since, ...(r.from ? { moved: true } : {}), ...(r.note ? { note: r.note } : {}) } : null; }
  const headOf = (s, rid) => tagOf(keyOf(s, s._webuiId), rid, null).slice(0, -5);   // (without the step: who asks here knows the request alone)
  /** is it being judged this moment → { with: 'nobody' } | null */
  function weighed(s, rid) { const head = headOf(s, rid); for (const [tag, j] of judging) if (tag.startsWith(head) && now() - j.at < JUDGED_MS) return { with: 'nobody' }; return null; }
  /** …for For you, which files nothing of what a lead has, or may have in a moment: one that is heard late, after a start of VibeSpace, is due there as it comes. One that was judged and has no row (it could not be written down) is the person's, and is not judged again for this */
  function forTray(s, rid) { const l = lies(s, rid); if (l) return l; const head = headOf(s, rid); if (![...(tried.get(s) || [])].some((t) => t.startsWith(head))) look(s); return lies(s, rid) || weighed(s, rid); }
  /** WHAT OF IT WAITS FOR THE PERSON, of all that it waits for (src/helper-ask.js chipAsksOf) → { asks: those, lead: since when it waits for its lead and for nothing of the person's | 0 }. Whoever tells the person that somebody waits for them asks here: what a lead has is not theirs yet, and what is answered is no more */
  function stands(s) {
    const all = chipAsksOf(s); if (!all.length) return { asks: all, lead: 0 }; const at = new Map(all.map((a) => [a, lies(s, a.requestId) || weighed(s, a.requestId)])), asks = all.filter((a) => (at.get(a) || { with: 'person' }).with === 'person'), led = [...at.values()].filter((x) => x && x.with === 'lead').map((x) => x.since);
    return { asks, lead: !asks.length && led.length ? Math.min(...led) : 0 };
  }
  /** the turn of a row as a page reads it: one that stands still for its lead, or has its answer, goes on without the person */
  const turnFor = (s, turn) => { if (turn !== 'waiting') return turn; const x = stands(s); return !x.asks.length && chipAsksOf(s).length ? 'running' : turn; };
  function turnEnded(s, facts) { const key = keyOf(s, s._webuiId), p = placeOf(key); if (!p || !leadsSome(p.T, key)) return; turns.set(key, { opened: Number(facts && facts.opened) || 0, at: now() }); if (ready && anyLies()) sweep(); }

  Promise.resolve(begun()).then(() => { ready = true; from = now(); sweep(); for (const [, s] of sessions()) look(s); }, () => { ready = true; });
  return { look, sweep, answer, pass, open, pressed, gave, lies, forTray, stands, turnFor, turnEnded, stop: () => { clock.clear(timer); timer = null; for (const t of [...soon.values(), ...[...judging.values()].map((j) => j.clock)]) clock.clear(t); soon.clear(); } };
}

/** where nothing is wired (a suite, a hub that starts): every request is the person's, as ever */
const NONE = Object.freeze({ look: () => { }, sweep: () => { }, answer: async () => no('not_ready', 'the hub is still starting: nothing was done'), pass: () => no('not_ready', 'the hub is still starting: nothing was done'), open: () => [], pressed: () => { }, gave: () => false, lies: () => null, forTray: () => null, stands: (s) => ({ asks: chipAsksOf(s), lead: 0 }), turnFor: (s, turn) => turn, turnEnded: () => { }, stop: () => { } });
let installed = NONE, hung = false;
/** the observer hangs once, and asks whoever is installed then */
const install = (one) => { installed = one || NONE; if (!hung) { hung = true; addAsksObserver((s) => installed.look(s)); } return installed; };
const current = () => installed;
module.exports = { create, install, current, waitingOf, fromRing, TELL_MS, TICK_MS, REST_MS, HEAR_MS, GRACE_MS, JUDGED_MS };
