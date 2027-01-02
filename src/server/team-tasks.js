'use strict';
/**
 * THE TASKS OF A TEAM (the owner's word of 2026-12-29: the task is its main line) — ORCH: the one writer of a team's task book, what an agent and the person do with a task, and who hears of it. What a line means and who may do what: PURE src/team-task-book.js.
 *
 * ONE FILE A TEAM, `team-tasks.ndjson` in the group's own folder of old words (src/task-groups.js sideFile), appended and never written over: it goes with the group, whose delete waits for a write that is on its way. A line goes through THE ONE APPENDER (src/device-audit.js journal, the store writer's thread).
 *   READ ONCE, off the hub's loop, as somebody asks or as VibeSpace starts; until then an act is refused by name (`not_ready`) and nothing is written. A read that failed is no empty book: it is read again, and every act is refused meanwhile. A line that cannot be read is passed over, and counted.
 *   AN ACT IS JUDGED AND LAID IN ONE TURN OF THE LOOP, so two at once cannot both have a task.
 * WHO HEARS OF IT. Whoever is given something, and whoever gets something back, reads it as a message of whoever did it (src/server/groups-engine.js sendToAgent): at its next turn, or at once with `--wake`, which has the pace and the ceiling of any message.
 * WHAT WAS HANDED IN WAKES NOBODY BY ITSELF. One line waits for whoever judges it, and is that one's at its next turn, whatever began it; a newer one takes its place.
 *   ONE TURN FOR ALL OF IT (the lead's word, r19911): where the line lies unread, whoever judges rests, and NOBODY OF THE TEAM WORKS ANY MORE, VibeSpace begins one turn there, once an hour a team at the most. It passes the one gate as `team-handed` and is counted there: on hold, at a limit, or where the person is asked first,
 *   the gate says no and the line waits. That it was begun, and for which tasks, stands in the book BEFORE it is asked for, and in the team's Activity log.
 *   NOBODY WORKS ANY MORE is the programs' own word (the hub's one look at who runs, ./list-told.js), never the end of a turn: one of them says behind it that it rests, and with helpers at work that is minutes later. It is looked at a moment after that, and once as the hub starts.
 *   NOT BEGUN IS NOT TOLD: what the gate refused is written down with the reason (`untold`), what was handed in is news still, and the same gate is asked again an hour later, also behind a start of the hub, or as soon as what refused it is over (`chance`): a hold, a limit, a setting.
 */
const fs = require('fs');
const BOOK = require('../team-task-book.js');
const LAB = require('../team-labels.js');
const TREE = require('../team-tree.js');
const { sameConversation, conversationOf } = require('../task-membership.js');
const TR = require('../team-record.js');
const SB = require('./stored-by.js');
const { sentUnanswered } = require('../delivery-wake.js');
const SA = require('../spend-authorizer.js');

const FILE = 'team-tasks.ndjson', WAKE_MS = 3600e3, READ_MS = 15e3, AGAIN_MS = 30e3, REST_MS = 4000, SLOT = 'team-handed';
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const errWord = (e) => String((e && (e.code || e.name)) || 'an error');

/**
 * @param {object} o
 * @param {string} o.dataDir
 * @param {() => object|null} o.tasks         the Task Group store
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object, id: string) => string|null} o.keyOf
 * @param {(s: object) => string} o.turnOf    does its turn run (src/server/turn-facts.js)
 * @param {(key: string) => string|null} o.nameOf
 * @param {((list: object[]) => object[])|null} o.namesNow   what a conversation is called by now (src/server/groups-hold.js), for one whose id changed while this file was not read
 * @param {(what: object) => Promise<object>} o.send   a message from one agent to another
 * @param {object|null} o.roads               { waits(key, text|null, set), unread(key), wakes(key, text) }: roadsOver(deliver)
 */
function create({ dataDir, tasks, sessions = () => [], keyOf = () => null, turnOf = () => 'idle', nameOf = () => null, namesNow = null, send = async () => no('not_ready', 'the message groups are not up yet'), roads = null, writer = null, now = () => Date.now(), wakeMs = WAKE_MS, restMs = REST_MS, readFile = (f) => fs.promises.readFile(f, 'utf8'), log = () => { } }) {
  const W = () => writer || require('../store-writer.js').storeWriter(), mask = (t) => require('../agent-output-belt.js').maskForSink(t, { dataDir, message: true }), books = new Map(), looks = new Map(), busy = new Set(); let stopped = false, beside = null;
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  const fileOf = (T) => { const tk = tasks(); return (tk && tk.sideFile(T, FILE)) || null; };
  const name = (key) => nameOf(key) || '', line = (t, max = 200) => require('../peer-text.js').toAgentText(String(t == null ? '' : t), { kind: 'line', max });

  // ── the book of one team ──
  /** → { T, state: 'reading' | 'data' | 'unreadable', B, q, asked } */
  function bookOf(T) {
    if (books.has(T)) return books.get(T);
    const file = fileOf(T); if (!file) return null; const b = { file, T, state: 'reading', B: BOOK.fresh(), q: null, asked: null, odd: 0, mended: false }; books.set(T, b);
    /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
    function askTasks(o) { return W().dirty(file, { name: 'team-tasks.write', ...o }); }
    b.q = require('../device-audit.js').journal({ file, bound: Infinity, ask: askTasks, durable: () => W().durable(file), log, unread: 'wait', atStop: 'again' });
    b.asked = read(b); return b;
  }
  async function read(b) {
    let a; const SR = require('../store-read.js'); try { a = SR.storeAnswer({ text: await readFile(b.file) }, { parse: (t) => t }); } catch (error) { a = SR.storeAnswer({ error }); }
    if (a.state === 'unreadable') { if (b.state !== 'unreadable') log(`${b.T}: its tasks could not be read (${a.code}): nothing is written there until they are`); b.state = 'unreadable'; const t = setTimeout(() => { if (!stopped && books.get(b.T) === b) b.asked = read(b); }, AGAIN_MS); t.unref?.(); return b; }
    const text = a.state === 'data' ? a.value : '', rows = text.split('\n').filter(Boolean); let later = 0; for (const l of rows.map(BOOK.readLine)) if (l) { BOOK.lay(b.B, l); if (l.later) later++; } else b.odd++;
    if (later) log(`${b.T}: ${later} line${later === 1 ? '' : 's'} of its tasks ${later === 1 ? 'is' : 'are'} of a later VibeSpace: kept as ${later === 1 ? 'it stands' : 'they stand'}, and passed over`);
    b.torn = text.length > 0 && !text.endsWith('\n'); if (b.odd) log(`${b.T}: ${b.odd} line${b.odd === 1 ? '' : 's'} of its tasks could not be read, and ${b.odd === 1 ? 'is' : 'are'} passed over`);
    b.state = 'data'; settle(b.T); soon(b.T); return b;
  }
  /** …as it can be worked with now → { ok, b } | a refusal by name */
  async function ready(T) {
    const b = teamOf(T) ? bookOf(T) : null; let bell = null; if (!b) return no('no_team', 'that Task Group is no team');
    if (b.state !== 'data') { await Promise.race([b.asked, new Promise((r) => { bell = setTimeout(r, READ_MS); bell.unref?.(); })]); clearTimeout(bell); }
    return b.state === 'data' ? { ok: true, b } : no('not_ready', b.state === 'unreadable' ? 'the tasks of this team could not be read from the disk now: nothing was done, and they are read again by themselves' : 'the tasks of this team are still being read: nothing was done, ask again in a moment');
  }
  /** LINES, AS THEY WERE JUDGED, IN THIS VERY TURN: numbered, laid, and handed to the writer */
  function write(b, lines) {
    const at = now(); for (const l of lines) { const x = { n: b.B.n + 1, at, ...l }; BOOK.lay(b.B, x); b.q.append((b.torn ? '\n' : '') + JSON.stringify(x) + '\n', { keep: true, act: true }); b.torn = false; }
    if (lines.length) { changed.forEach((fn) => { try { fn(b.T); } catch (e) { log(`${b.T}: its page was not told (${(e && e.code) || 'an error'})`); } }); }
  }
  const changed = new Set();
  const landed = async (b) => ((await b.q.whenWritten().catch(() => false)) ? {} : { notOnDisk: true });

  // ── who is who ──
  /** the team as the rules ask it (src/team-task-book.js), or null: it is none any more */
  function teamOf(T) {
    const tk = store(), team = tk && tk.ledOf(T); if (!team) return null; const raw = tk.get(T), here = Array.isArray(raw.sessions) ? raw.sessions : [], at = (k) => here.find((x) => sameConversation(x, k)) || null;
    const tree = team.labels ? LAB.treeOf(team, here, sameConversation) : null, labels = tree ? { above: (key) => LAB.leadsOver(tree, key), lidOf: (key) => LAB.lidOf(tree, key), leadsOf: (lid) => TREE.pathOf(tree, lid).map((id) => TREE.leadOf(tree, id)).filter(Boolean), labelName: (lid) => (TREE.byId(tree, lid) || {}).name || '', labels: tree.labels } : {};
    return { T, raw, lead: at(team.lead), here, ...labels, opened: (key) => team.members.filter((m) => m.by && sameConversation(m.by, key)).map((m) => at(m.key)).filter(Boolean) };
  }
  /** THE ROW OF THE BACKLOG THAT A TASK CAME FROM: of the team itself, or of a group above it → { group, row } | null */
  function rowAt(T, id) { const tk = store(); if (!tk) return null; for (const group of [T, ...tk.parentsOf(T)]) { const row = ((tk.get(group) || {}).backlog || []).find((x) => x.id === id); if (row) return { group, row }; } return null; }
  /** …it is done once its task is taken by whoever leads, or by the person. One that somebody closed or reopened meanwhile stays as that one left it */
  function rowsDone(T, its, by) {
    const out = []; for (const x of its) { const hit = x.row && x.state === 'done' ? rowAt(T, x.row) : null; if (!hit || (hit.row.status || 'open') !== 'open') continue;
      try { store().update(hit.group, { backlogRow: { id: x.row, expect: { status: 'open' }, set: { status: 'done', resolvedBy: by === BOOK.YOU ? 'user' : by, resolvedAt: now() } } }); out.push(x.row); } catch (e) { log(`${T}: the row ${x.row} was not marked done with its task (${(e && e.code) || 'an error'})`); } }
    return out;
  }
  /** …and a task that was taken and is sent back has its row open again, where nobody touched that row since */
  function rowsBack(T, its, was) { for (const x of its) { const hit = x.row && was.has(x.id) ? rowAt(T, x.row) : null; if (!hit || hit.row.status !== 'done' || hit.row.resolvedBy !== was.get(x.id)) continue; try { store().update(hit.group, { backlogRow: { id: x.row, expect: { status: 'done' }, set: { status: 'open', resolvedBy: null, resolvedAt: null } } }); } catch (e) { log(`${T}: the row ${x.row} was not opened again with its task (${(e && e.code) || 'an error'})`); } } }
  const liveOf = (key) => { for (const [id, s] of sessions()) { const k = keyOf(s, id); if (k && sameConversation(k, key)) return s; } return null; };
  const runs = (key) => { const s = liveOf(key); return !!s && turnOf(s) === 'running'; };

  /** WHAT MOVED IN THE TEAM ITSELF: a chat that was cleared goes on under another name, and whoever is here no more leaves what it had */
  function settle(T) {
    const b = books.get(T), team = b && b.state === 'data' ? teamOf(T) : null; if (!team || !(b.B.tasks.size || b.B.notes.size) || team.raw.archived) return; const out = [], goneOn = new Map(store().ledOf(T).members.filter((m) => m.goneOn).map((m) => [m.key, m.goneOn]));
    const named = new Set([...b.B.notes.keys(), ...BOOK.open(b.B).flatMap((x) => [...x.have.filter((w) => !w.gone).map((w) => w.key), ...(x.giver && x.giver !== BOOK.YOU ? [x.giver] : [])])]);
    for (const key of named) { let k = key; for (let i = 0; i < 20 && goneOn.has(k); i++) k = goneOn.get(k); if (!team.here.includes(k)) k = nowOf(k, b.B, team) || k; if (k !== key && team.here.includes(k)) out.push({ did: 'moved', by: BOOK.YOU, from: key, to: k }); }   // (an id that changed while this file was not read, or while the Task Groups were not: by the list of the changed ids, before it is said that anybody left)
    write(b, out); write(b, BOOK.leaves(b.B, team.here)); write(b, BOOK.comes(b.B, team.here)); if (b.B.tasks.size) { tellJudges(T); tellGivers(T); }
  }
  /** what that one is called now, where the list of the changed ids says so and that one is here → its key | null */
  function nowOf(key, B, team) { const i = key.indexOf(':'), at = Math.max(0, ...BOOK.open(B).flatMap((x) => x.life.filter((y) => y.who && y.who.key === key).map((y) => y.at))), is = i > 0 ? SB.doersNow(namesNow, [{ id: key.slice(i + 1), at }])[0] : null; return is && is.id ? team.here.find((k) => sameConversation(k, `${key.slice(0, i)}:${is.id}`)) || null : null; }
  /** an id that changed (src/server/task-groups-wiring.js followIdChange: behind the move of the Task Groups, and before they tell) */
  function renamed(from, to) { for (const b of books.values()) if (b.state === 'data' && (b.B.notes.has(from) || [...b.B.tasks.values()].some((x) => x.have.some((w) => w.key === from) || x.giver === from))) write(b, [{ did: 'moved', by: BOOK.YOU, from, to }]); }

  // ── who hears of it ──
  const short = (x) => `${x.id} "${line(x.name, 120)}"`;
  /** what whoever judges reads, once for all that lies with it */
  function judgeText(B, key, team) {
    const l = BOOK.waitsFor(B, key, team); if (!l.length) return null; const shown = l.slice(0, 12);
    return `Handed in, and yours to judge: ${shown.map((x) => `${short(x)} by "${line(name(x.have[0] && x.have[0].key) || (x.have[0] && x.have[0].name) || '', 80)}"`).join('; ')}${l.length > shown.length ? `; and ${l.length - shown.length} more` : ''}. Read what came of them in one look: vibespace-team why ${shown.map((x) => x.id).join(',')}. Then vibespace-team task accept <n>, or vibespace-team task back <n> "<what is missing>".`;
  }
  /** THE LINE THAT WAITS FOR WHOEVER JUDGES, as it stands now; none where nothing lies there any more */
  const filed = new Map();   // team → { key: what its line says }: left again only where it says something else
  const marksOf = (T, l) => l.map((x) => `${T}:${x.id}:${x.inN}`);
  function tellJudges(T) {
    const b = books.get(T), team = b && b.state === 'data' ? teamOf(T) : null; if (!team || !roads) return; const had = filed.get(T) || new Map(); filed.set(T, had);
    for (const key of new Set([...team.here.filter((k) => BOOK.waitsFor(b.B, k, team).length), ...had.keys()])) {
      const set = team.here.includes(key) ? marksOf(T, BOOK.waitsFor(b.B, key, team)) : [], is = set.join(' '); if ((had.get(key) || '') === is) continue;
      try { if (roads.waits(key, set.length ? judgeText(b.B, key, team) : null, set.length ? set : (had.get(key) || '').split(' ')) !== false) { if (is) had.set(key, is); else had.delete(key); } } catch (e) { log(`${T}: what was handed in was not left for ${key} (${(e && e.code) || 'an error'})`); }
    }
  }
  /** WHO GIVES OUT WHAT NOBODY HAS, as the team stands now: whoever leads the label it was put to, or the nearest above that, else whoever leads the team → a key | null */
  const givesOut = (x, team) => (x.lid && team.leadsOf && team.leadsOf(x.lid)[0]) || team.lead || null, isLoose = (x) => x.state === 'none' && !x.have.length;
  /** …and whom that falls to now hears it with its next turn: another one leads that label or the team, or the label is gone. `b.knows`: who had it last, by task; one that is seen for the first time (a hub that began) was told of it then */
  function tellGivers(T) {
    const b = books.get(T), team = b && b.state === 'data' ? teamOf(T) : null; if (!team || !roads || !roads.lies) return; const knows = b.knows || (b.knows = new Map()), to = new Map(), before = new Map();
    for (const x of BOOK.open(b.B)) { if (!isLoose(x)) { knows.delete(x.id); continue; } const key = givesOut(x, team), had = knows.get(x.id); if (!key) { if (had === undefined) knows.set(x.id, ''); continue; } if (had === key) continue; knows.set(x.id, key); before.set(x.id, had); if (had !== undefined) to.set(key, [...(to.get(key) || []), x]); }
    for (const [key, l] of to) { const shown = l.slice(0, 12), n = shown.map((x) => x.id).join(','); let left = false; try { left = roads.lies(key, `${shown.map(short).join('; ')}${l.length > shown.length ? `; and ${l.length - shown.length} more` : ''}: nobody has ${l.length > 1 ? 'them, and they are' : 'it, and it is'} yours to give out now. vibespace-team why ${n} says what it is; then vibespace-team task give ${n} --to <member>.`) !== false; } catch (e) { log(`${T}: what lies with nobody was not left for ${key} (${(e && e.code) || 'an error'})`); } if (!left) for (const x of l) knows.set(x.id, before.get(x.id)); }   // (it could not be kept for that one: the next look tries again)
  }
  /** ONE TURN FOR ALL THAT WAITS, where nobody works any more (the head of this file) → what was done (for the suites) */
  async function look(T, { over = null } = {}) {
    const b = books.get(T), team = b && b.state === 'data' ? teamOf(T) : null; if (stopped || !team || !roads || team.raw.archived || busy.has(T)) return null;
    const judges = team.here.filter((k) => BOOK.newsFor(b.B, k, team).length); if (!judges.length) return null; if (!restsNow(T, team)) return { rests: false }; if (!rested.has(T)) rested.set(T, steady()) /* (the clock of the hour comes here by itself: a turn may have ended in this very second, and nobody saw it yet) */; const left = rested.get(T) + restMs - steady(); if (left > 0) { soon(T, { over, ms: left }); return { rests: 'just' }; }
    // once an hour: behind a turn that was begun, and behind one that the gate refused; what refused it is over (`over`: whose refusal): that is a chance at once
    const last = Math.max(0, ...[...b.B.told].map(([k, t]) => Math.max(t.woke, over && over.has(k) ? 0 : t.no || 0))), due = last + wakeMs, no1 = (k) => (b.B.told.get(k) || {}).no || 0, lifted = (k) => (over && over.has(k) ? 1 : 0); if (now() < due) { again(T, due - now()); return { due }; }
    const free = judges.filter((k) => liveOf(k) && roads.unread(k)).sort((x, y) => (lifted(y) - lifted(x)) || (no1(x) - no1(y))) /* (of several the one whose refusal is over, then the one that was not refused, or the longest ago: one at its limit keeps nobody else's waiting) */, key = free.find((k) => !TR.heldOf(team.raw.led, team.here, [k], now())); if (!key) return free.length ? { held: true } : null;   // (on hold: it is not asked for at all, and its end is heard: `chance`)
    const news = BOOK.newsFor(b.B, key, team), text = judgeText(b.B, key, team), ids = news.map((x) => x.id); busy.add(T);
    try {
      write(b, [{ did: 'told', by: 'hub', to: key, t: ids, woke: true }]); const none = (why, places = null) => { write(b, [{ did: 'untold', by: 'hub', to: key, why, ...(Array.isArray(places) && places.length ? { places: places.map(String).slice(0, 4) } : {}) }]); again(T, wakeMs); return { to: key, turn: false, why }; };
      if ((await landed(b)).notOnDisk) return none('not_on_disk');   // (a turn that no record tells of could be begun again)
      const still = teamOf(T); if (!still || !roads.unread(key)) return { to: key, turn: false }; if (still.here.some((k) => runs(k))) { write(b, [{ did: 'untold', by: 'hub', to: key, why: 'works' }]); return { to: key, turn: false, why: 'works' }; }
      const set = marksOf(T, BOOK.waitsFor(b.B, key, still)); roads.waits(key, null, set); let went = null, threw = false; try { went = await roads.wakes(key, text); } catch (e) { threw = true; log(`${T}: the turn for what was handed in was not begun (${(e && e.code) || 'an error'})`); }
      if (!went || !went.ok) { roads.waits(key, text, set); return threw || sentUnanswered(went) ? { to: key, turn: false } : none(String((went && (went.why || went.code || went.refused)) || 'no answer').slice(0, 80), went && went.places); }   // (sent, and nobody can say whether it was read: that one may have been a turn, and is not asked for again)
      const tk = store(); if (tk) tk.addProgress(T, { note: `[team] VibeSpace began a turn of "${line(name(key) || key, 80)}" for what was handed in and waited: ${ids.length === 1 ? 'task' : 'tasks'} ${ids.join(', ')}` }); return { to: key, turn: true, ids };
    } finally { busy.delete(T); }
  }
  /** a later look: one clock a team, never a loop */
  function again(T, ms) { if (stopped || looks.has(T)) return; const t = setTimeout(() => { looks.delete(T); look(T).catch((e) => log(`${T}: ${(e && e.code) || 'an error'}`)); }, Math.max(1000, ms)); t.unref?.(); looks.set(T, t); }
  /** LOOKED AT A MOMENT LATER, once for all that moved meanwhile: a message that was just handed over begins its turn first */
  const resting = new Map(), rested = new Map(), steady = () => performance.now();   // team → its clock · since when nobody works there
  function restsNow(T, team) { if (team.here.some((k) => runs(k))) { rested.delete(T); return false; } return true; }
  function soon(T, { over = null, ms = restMs } = {}) {
    const b = books.get(T); if (stopped || !b || b.state !== 'data' || !BOOK.open(b.B).some((x) => x.state === 'waits')) return; const team = teamOf(T); if (team && restsNow(T, team) && !rested.has(T)) rested.set(T, steady()); const had = resting.get(T); if (had) { for (const k of over || []) had.over.add(k); return; }
    const one = { over: new Set(over || []), t: null }; one.t = setTimeout(() => { resting.delete(T); look(T, { over: one.over }).catch((e) => log(`${T}: what was handed in could not be looked at (${(e && e.code) || 'an error'})`)); }, ms); one.t.unref?.(); resting.set(T, one);
  }
  /** SOMEBODY BEGAN OR ENDED TO WORK, by the programs' own word (the hub's one look at who runs, ./list-told.js over ./turn-facts.js): not by the end of a turn, for a program says that it rests a while behind that, and only then does nobody work any more */
  function turnsMoved() { for (const T of books.keys()) soon(T); }
  /** WHAT KEPT A TURN FROM BEING BEGUN IS OVER: the gate says which of its reasons lifted and where (src/server/spend-guard.js onGateFree), for every account and every conversation of this hub. It is a chance for the one that was refused for that very reason, and there */
  function chance({ whys = [], places = null } = {}) {
    for (const [T, b] of books) { if (b.state !== 'data') continue; const over = [...b.B.told].filter(([, t]) => t.no && whys.includes(t.why) && (!Array.isArray(places) || (t.places.length > 0 && SA.liftCovers(places, t.places)))).map(([k]) => k); if (over.length) soon(T, { over }); }
  }
  /** …and a hold that ended: whoever is held is not asked for at all, so nobody was refused there */
  const moved = (T) => soon(T);

  /** A WORD FOR ONESELF (src/team-task-book.js notePlan): in the file of the tasks, masked as all of it → { ok, notes } */
  async function note(T, by, { text = '', done = null } = {}) { const r = await ready(T); if (!r.ok) return r; if (!text && done === null) return { ok: true, notes: BOOK.notesOf(r.b.B, by) }; const p = BOOK.notePlan(r.b.B, by, { text: mask(String(text || '')), done }); if (!p.ok) return p; write(r.b, [p.line]); return { ok: true, notes: BOOK.notesOf(r.b.B, by), ...(await landed(r.b)) }; }
  /** may that one give this task to somebody it is about to open → { ok } | a refusal */
  async function taskFor(T, by, n) { const r = await ready(T); if (!r.ok) return r; const i = BOOK.idsOf(r.b.B, n); if (!i.ok) return i; if (i.ids.length !== 1) return no('bad_args', 'one task is given with an opening; the others with vibespace-team task give'); const x = r.b.B.tasks.get(i.ids[0]); return !BOOK.mayShape(x, by, teamOf(T)) ? no('no_right', `task ${x.id} is not yours to give`) : BOOK.ENDS.includes(x.state) ? no('over', `task ${x.id} is over already`) : { ok: true, name: x.name }; }
  /** …and has the person's new one a place here, as it is written → { ok } | the refusal that `new` would answer. Asked before one is opened for it */
  async function mayNew(T, { text = '', lid = null } = {}) { const r = await ready(T); if (!r.ok) return r; const team = teamOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const p = BOOK.plan(r.b.B, 'new', { by: BOOK.YOU, team, names: name, text: mask(String(text || '')), lid }); return p.ok ? { ok: true } : p; }
  const notesOf = (T, key) => { const b = books.get(T); return b && b.state === 'data' ? BOOK.notesOf(b.B, key) : []; };
  /** a message from whoever acts to a member. The person's goes by `says`, which its door hands in */
  async function tell(by, to, text, { wake = false, says = null } = {}) {
    if (by === to) return {}; let r = null;
    try { r = by === BOOK.YOU ? (says ? await says(to, text) : null) : await send({ from: conversationOf(by), to: conversationOf(to), text, wake, plain: true }); } catch (e) { r = no(errWord(e), 'the message groups gave no answer'); }
    if (!r || !r.ok) return { untold: line((r && (r.why || r.error)) || 'nobody could tell it', 300) }; return [r.woke, r.queued, r.later].some((l) => Array.isArray(l) && l.length) || r.starting || r.sent ? { woke: true } : {};
  }

  // ── what is done with a task ──
  const VERB = Object.freeze({ new: 'new', give: 'give', add: 'give', take: 'take', off: 'off', in: 'in', accept: 'accept', back: 'back', later: 'later', again: 'again', drop: 'drop' });
  /** `by`: who acts (a key of the list, or YOU). All or nothing → { ok, … } | a refusal */
  async function act(T, by, verb, { ids: said = null, to = null, lid = null, text = '', why = '', till = '', row = null, wake = false, says = null } = {}) {
    if (!Object.hasOwn(VERB, verb)) return no('bad_args', `there is no act "${line(verb, 40)}"`);
    const r = await ready(T); if (!r.ok) return r; const { b } = r, team = teamOf(T); if (!team) return no('no_team', 'that Task Group is no team'); if (by !== BOOK.YOU && !team.here.includes(by)) return no('not_in_team', 'this conversation is not in that team');
    if (team.raw.archived) return no('team_put_away', 'this team is put away: bring it back first'); if (lid !== null && !(team.labels || []).some((l) => l.id === lid && !l.away)) return no('no_label', 'there is no such label in this team');
    if (row !== null) { const hit = rowAt(T, row); if (!hit) return no('no_row', `there is no row ${line(row, 40)} in the backlog of this team, nor of a group above it`); if (BOOK.open(b.B).some((x) => x.row === row)) return no('row_taken', `task ${BOOK.open(b.B).find((x) => x.row === row).id} is of that row already`); if (!String(text || '').trim()) text = `${hit.row.text || ''}${hit.row.detail ? `\n\n${hit.row.detail}` : ''}`.slice(0, BOOK.TEXT_MAX); }
    let ids = []; if (verb !== 'new') { const i = BOOK.idsOf(b.B, said); if (!i.ok) return i; ids = i.ids; }
    const p = BOOK.plan(b.B, VERB[verb], { by, team, names: name, ids, to, text: mask(String(text || '')), why: mask(String(why || '')), till: mask(String(till || '')), row, join: verb === 'add', lid }); if (!p.ok) return p;
    const taken = new Map(verb === 'back' ? ids.map((id) => b.B.tasks.get(id)).filter((x) => x.state === 'done').map((x) => { const l = x.life[x.life.length - 1].who || {}; return [x.id, l.you ? 'user' : l.key]; }) : []);   // (…by whom it was taken)
    const had = new Map(verb === 'give' ? ids.map((id) => [id, b.B.tasks.get(id).have.filter((w) => !w.gone && w.key !== to).map((w) => w.key)]) : []);   // (…and who had it until now)
    write(b, p.lines); const done = p.id ? [p.id] : ids, its = done.map((id) => b.B.tasks.get(id)), begun = p.lines.filter((l) => l.did === 'begun'), rows = verb === 'accept' && (by === BOOK.YOU || by === team.lead) ? rowsDone(T, its, by) : []; if (taken.size) rowsBack(T, its, taken); tellJudges(T); if (verb === 'in') soon(T);
    const out = { ok: true, ...(lid && team.labelName ? { label: team.labelName(lid) } : {}), tasks: its.map((x) => ({ id: x.id, name: x.name, state: x.state })), ...(p.id ? { id: p.id } : {}), ...(rows.length ? { rows } : {}) };
    // …whoever it is about hears of it, in one message
    const told = {}; const hear = async (key, words, { stops = false } = {}) => { if (key && key !== by && team.here.includes(key)) told[key] = stops && by === BOOK.YOU && !runs(key) && roads && roads.leaves ? (roads.leaves(key, words) ? {} : { untold: 'it could not be left for its next turn' }) : await tell(by, key, words, { wake, says }); };   // (`stops`: there is nothing to do. The person's word to one that works goes into its turn; to one that rests it waits for the next one, for no turn is worth hearing that nothing is wanted)
    const names1 = (l) => l.map((w) => line(name(w.key) || w.name || 'another one', 80)).join(' and '), lies = (x, n = 1) => `${n > 1 ? 'they' : 'it'} ${x.have.length ? `${n > 1 ? 'are' : 'is'} with ${names1(x.have)} now` : `${n > 1 ? 'lie' : 'lies'} with ${x.lid && team.labelName && team.labelName(x.lid) ? `"${line(team.labelName(x.lid), 80)}"` : 'nobody'} now`}`;
    // (the one it was taken from first: else two go on with the same work)
    for (const key of new Set([...had.values()].flat())) { const its1 = its.filter((x) => (had.get(x.id) || []).includes(key)); await hear(key, `${its1.map((x) => `Task ${x.id} "${x.name}"`).join(', ')} ${its1.length === 1 ? 'is' : 'are'} not yours any more: ${lies(its1[0], its1.length)}${why ? ` (${BOOK.nameOf(why)})` : ''}. Leave it as it stands.`, { stops: true }); }
    // WHAT LIES WITH NOBODY is given out by whoever leads the label it was put to, else by whoever leads the team: one of them alone hears of it, or two would give it out
    const loose = new Map(), knows = b.knows || (b.knows = new Map()); for (const x of its) if (isLoose(x)) { const key = givesOut(x, team); if (!key) { if (!knows.has(x.id)) knows.set(x.id, ''); continue; } knows.set(x.id, key); if (key !== by && (['new', 'off', 'again'].includes(verb) || (verb === 'give' && !to))) loose.set(key, [...(loose.get(key) || []), x]); }
    for (const [key, l] of loose) { const n = l.map((x) => x.id).join(','), at = (x) => (x.lid && team.labelName && team.labelName(x.lid) ? ` of "${line(team.labelName(x.lid), 80)}"` : ''); await hear(key, `${l.map((x) => (verb === 'new' || (verb === 'give' && its.length === 1) ? `Task ${x.id}${at(x)}, which nobody has yet:\n${x.text}` : `Task ${x.id}${at(x)} "${x.name}" lies with nobody now.`)).join('\n')}\n${why ? `Why: ${BOOK.nameOf(why)}\n` : ''}${l.length > 1 ? 'They are' : 'It is'} yours to give out: vibespace-team task give ${n} --to <member>. All of it: vibespace-team why ${n}.`); }
    if (to && ['new', 'give', 'add'].includes(verb)) {
      const mine = its.map((x) => (verb === 'new' || its.length === 1 ? `Task ${x.id} is yours:\n${x.text}` : `Task ${x.id}: ${x.name}`)).join('\n'), line1 = BOOK.inHand(b.B, to).find((x) => !done.includes(x.id)), because = why ? `\nWhy it comes to you: ${BOOK.nameOf(why)}` : '';
      await hear(to, `${mine}${because}${line1 ? `\nTask ${line1.id} is in your hand: this waits in line behind it.` : ''}\nAll of it: vibespace-team why ${done.join(',')}. When it is done: vibespace-team hand-in ${done[0]} "<what came of it>".`);
    }
    if (verb === 'back') for (const x of its) for (const w of x.have) await hear(w.key, `Task ${x.id} came back to you${x.state === 'work' ? '' : ', first in your line'}: ${x.life.filter((y) => y.why === 'back').pop().word || 'it is to be looked at again'}\nIt is: ${x.name}. Hand it in again when it is right: vibespace-team hand-in ${x.id} "<what came of it>".`);
    if (verb === 'off') await hear(to, `${its.map((x) => `Task ${x.id} "${x.name}"`).join(', ')} is not yours any more${its.some((x) => x.have.length) ? `: ${lies(its.find((x) => x.have.length))}` : ''}${why ? ` (${BOOK.nameOf(why)})` : ''}. Leave it as it stands.`, { stops: true });
    if (verb === 'again') for (const x of its) for (const w of x.have) await hear(w.key, `Task ${x.id} "${x.name}" is taken up again: ${x.state === 'work' ? 'it is in your hand' : 'it waits in your line'}. All of it: vibespace-team why ${x.id}.`);
    if (['later', 'drop', 'give'].includes(verb)) for (const l of p.lines.filter((y) => ['later', 'dropped'].includes(y.did))) { const x = b.B.tasks.get(String(l.t)); for (const w of x.have) await hear(w.key, `Task ${x.id} "${x.name}" is ${l.did === 'later' ? `put off${l.till ? ` till ${l.till}` : ''}` : 'not wanted any more'}${l.why ? `: ${l.why}` : ''}. Leave it as it stands.`, { stops: true }); }
    const next = begun.filter((l) => l.to === by).map((l) => b.B.tasks.get(String(l.t))).find((x) => !done.includes(x.id)), judge = verb === 'in' && its[0] ? BOOK.judgeOf(its[0], team) : null;
    const heard = to || [...loose.keys()][0]; return { ...out, ...(heard && told[heard] ? { told: told[heard] } : {}), ...(next ? { next: { id: next.id, name: next.name } } : {}), ...(judge ? { judge: judge === BOOK.YOU ? { user: true } : { key: judge, name: name(judge) } } : {}), ...(await landed(b)) };
  }

  // ── what is asked ──
  /** …of one or several, whole: everybody of the team may */
  async function why(T, said) { const r = await ready(T); if (!r.ok) return r; const i = BOOK.idsOf(r.b.B, said); if (!i.ok) return i; const team = teamOf(T); return !team ? no('no_team', 'that Task Group is no team') : { ok: true, tasks: i.ids.map((id) => BOOK.wholeOf(r.b.B.tasks.get(id), team, name)) }; }
  /** for `show`: what one has in hand and in line, and what waits for it; null: this team has no task, and nothing is said of any */
  function standing(T, key) {
    const b = books.get(T), team = b && b.state === 'data' ? teamOf(T) : null; if (!team || !b.B.tasks.size) return null; const said = (x) => ({ id: x.id, name: x.name, since: x.since }), over = team.above ? (x) => key === team.lead || (x.lid && team.leadsOf(x.lid).includes(key)) || x.giver === key : () => key === team.lead, leads = key === team.lead || (!!team.labels && team.labels.some((l) => l.lead === key)), all = BOOK.open(b.B).filter(over);
    return { hand: BOOK.inHand(b.B, key).map(said), line: BOOK.inLine(b.B, key).map(said), judge: BOOK.waitsFor(b.B, key, team).map((x) => ({ ...said(x), by: (x.have[0] && (name(x.have[0].key) || x.have[0].name)) || '' })), ...(leads ? { left: all.filter((x) => x.state === 'left').map((x) => ({ ...said(x), by: x.left.name })), free: all.filter((x) => x.state === 'none' && !x.have.length).map(said), later: all.filter((x) => x.state === 'later').map((x) => ({ ...said(x), till: x.till })) } : {}) };
  }
  /** THE TASK A CONVERSATION IS AT, for the turn log: what it has in hand → { id, name, group } | { id: 'several' } | null */
  function taskOf(key) { const tk = store(), T = tk ? tk.teamsWith(key)[0] : null, b = T && books.get(T); if (!b || b.state !== 'data') return null; const k = (tk.get(T).sessions || []).find((x) => sameConversation(x, key)), l = k ? BOOK.inHand(b.B, k) : []; return l.length === 1 ? { id: l[0].id, name: l[0].name, group: T } : l.length ? { id: 'several' } : null; }
  /** the list as the page draws it. `q`: { tz, day, q, who } */
  async function list(T, q = {}) {
    const r = await ready(T); if (!r.ok) return r; const { B } = r.b, team = teamOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const row = (x) => BOOK.rowOf(x, team, name), days = BOOK.daysOf(B, q.tz), word = String(q.q || '').trim().toLowerCase();
    if (q.day) return { ok: true, tasks: ((days.find((d) => d.day === q.day) || {}).tasks || []).map(row) };
    if (q.label && !(team.labels || []).some((l) => l.id === q.label)) return no('no_label', 'there is no such label in this team');
    if (word || q.who || q.label) { const under = (x) => x.lid || (x.have[0] && team.lidOf ? team.lidOf(x.have[0].key) : null), hit = (x) => (q.label ? TREE.isIn({ labels: team.labels }, under(x), q.label) : q.who ? x.have.some((w) => w.key === q.who || w.name === q.who) : x.id === word || `${x.name}\n${x.text}`.toLowerCase().includes(word) || x.have.some((w) => (name(w.key) || w.name).toLowerCase().includes(word))); return { ok: true, tasks: BOOK.open(B).filter(hit).map((x) => x.id), days: days.map((d) => ({ day: d.day, tasks: d.tasks.filter(hit).map(row) })).filter((d) => d.tasks.length), ended: [] }; }
    return { ok: true, at: now(), lead: team.lead, tasks: BOOK.open(B).map(row), large: [], days: days.map((d) => ({ day: d.day, n: d.tasks.length })), labels: (team.labels || []).filter((l) => !l.away).map((l) => ({ id: l.id, done: Object.fromEntries([1, 7, 30].map((n) => [n, [...B.tasks.values()].filter((x) => x.state === 'done' && x.lid && TREE.isIn({ labels: team.labels }, x.lid, l.id) && x.since > now() - n * 864e5).length])) })), ended: 0 };
  }
  /** what that one did last → { id, name } | null: the newest task that was ever in its hand */
  function lastOf(T, key) { const b = books.get(T); if (!b || b.state !== 'data') return null; let at = -1, hit = null; for (const x of b.B.tasks.values()) for (const y of x.life) if (y.who && y.who.key === key && ['work', 'waits', 'done'].includes(y.s) && y.n > at) { at = y.n; hit = x; } return hit ? { id: hit.id, name: hit.name } : null; }
  async function one(T, id) { const r = await why(T, id); return r.ok ? { ok: true, id: r.tasks[0].task.id, ...r.tasks[0] } : r; }

  /** AT EACH CHANGE OF THE GROUPS, and as VibeSpace starts: every team's book is read, so that the first turn of a member is already of its task */
  function sweep() { const tk = store(); if (!tk || stopped) return; if (!beside) beside = tk.besideArchive({ busy: (T) => !!books.get(T) && books.get(T).q.pending().length > 0, gone: (T) => { const b = books.get(T); if (b) { books.delete(T); W().forget(b.file); } } }); const there = new Set(tk.teams({ all: true })); for (const T of [...books.keys()]) if (!there.has(T)) { books.delete(T); rested.delete(T); } for (const T of tk.teams()) { const b = bookOf(T); if (b && b.state === 'data') settle(T); } }
  function stop() { stopped = true; if (beside) beside(); for (const t of looks.values()) clearTimeout(t); looks.clear(); for (const r of resting.values()) clearTimeout(r.t); resting.clear(); }
  return { act, note, taskFor, mayNew, notesOf, tell, why, standing, taskOf, lastOf, list, one, sweep, renamed, turnsMoved, chance, moved, look, stop, onChange: (fn) => { changed.add(fn); return () => changed.delete(fn); }, fileOf };
}

/** the roads of the line that waits for whoever judges, over the delivery ladder: one place in what waits for it, and a turn behind the gate */
const cidIn = (key) => key.slice(key.indexOf(':') + 1), belted = (text) => require('../peer-text.js').toAgentText(text);
const roadsOver = (deliver) => ({
  /** a word of the person's that waits for the next turn there, whoever begins that */
  leaves: (key, text) => { const r = deliver.stashFor(cidIn(key), { source: 'agent', kind: 'notification', fromName: 'VibeSpace teams', text: belted(`The user says: ${text}`) }); return !r || r.stored !== false; },
  /** …and a word of the hub's own that waits for it too */
  lies: (key, text) => { const r = deliver.stashFor(cidIn(key), { source: 'agent', kind: 'notification', fromName: 'VibeSpace teams', text: belted(text) }); return !r || r.stored !== false; },
  waits: (key, text, set) => { const r = deliver.stashSlot(cidIn(key), SLOT, text === null ? null : { source: 'agent', fromName: 'VibeSpace teams', text: belted(text) }, { set, forget: text === null }); return !r || r.filed !== false; },
  unread: (key) => { const cid = cidIn(key); return deliver.stashPeek(cid, { memory: true }).some((e) => e && e.slot === SLOT); },
  wakes: (key, text) => deliver.deliverToConversation(cidIn(key), belted(text), { fromName: 'VibeSpace teams', kind: 'notification', spendReason: 'team-handed' }),
});

let installed = null;
const install = (one) => { installed = one || null; return installed; }, current = () => installed;
module.exports = { create, roadsOver, install, current, SLOT, WAKE_MS };
