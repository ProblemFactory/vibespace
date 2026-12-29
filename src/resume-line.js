'use strict';
/**
 * THE ONE LINE OF RESUMES NOBODY PRESSED — PURE (the manager design's piece 4, 主开发 2026-11-17; design int359/majordomo «The
 * verbs», conversations.resume). Every resume nobody pressed — the automation verb `conversations.resume` now, deliveries that
 * resume their addressee later — waits its turn on ONE line, and at most MAX_STARTS of them start at a time: a resume runs the
 * page's own create on the hub (a pre-resume read, a continuity check, a CLI spawn), so ten at once would be the storm lane
 * resume-all-paced cured for a person's «Resume all». The constant stands until one resume's hold of the loop is measured.
 *
 * The arithmetic only — the ORCH twin (src/server/resume-line.js) holds the one line of the hub and runs the starts. An entry is
 * `{ id, target, by }`: `target` the conversation key (`backend:conversation id` — the list's key), `by` who asked (an automation
 * key id). A target already running or waiting JOINS it (one resume per conversation — inbox-reopen's in-flight map is the one
 * dedupe below it). One asker's waiting entries beyond PER_ASKER_MAX are refused by name (`line_full`, with the count).
 * No idle clock: an entry starts when a start before it ENDED — or when one start passed its bound (START_BOUND_MS, 主开发's must
 * 4: a start that never answers would hold its place for ever; the ORCH line frees it and says so).
 * The line paces the resumes NOBODY PRESSED; a person's own resumes never enter it (a page paces its own).
 * A RESUME WHOSE ASKER WAS TOLD «QUEUED» IS NOT DROPPED BECAUSE A FILE COULD NOT BE READ AT ITS TURN (主开发 r16842 C1): it is judged once more there, and where that
 * says only that something is not known now (`unreadNow`) it RESTS in line, gives back what it holds, lets the next ones pass, and is judged again AGAIN_MS later. A start of
 * its own (a wake's `payload.run`) does not join one that rests: it goes by itself. TWO STARTS OF ONE CONVERSATION NEVER RUN AT ONCE: while that one runs, the one that rested waits on.
 */
const MAX_STARTS = 2;       // at most two starts at a time (piece 4's constant — until a resume's loop hold is measured)
const PER_ASKER_MAX = 10;   // one asker's WAITING resumes beyond this are refused by name
const START_BOUND_MS = 180 * 1000;   // ONE start's bound: twice the create's own known bound (conversation-ops OPEN_TIMEOUT_MS, 90 s) — the discovery read before it, then the create

const AGAIN_MS = 60 * 1000;   // …and one that could not be judged at its turn is judged again after this, as a held wake is
const UNREAD_CODES = Object.freeze(['store_unread', 'TASK_GROUPS_UNREAD', 'not_ready']);
/** does this refusal say no more than that something could not be read now? */
const unreadNow = (r) => !!r && r.ok === false && UNREAD_CODES.includes(r.code);
/** a start that the disk did not answer in time (whom it bills, which machine it is on: src/ws-create.js, row B-04b2): nothing was started, and the next try asks that disk anew */
const DISK_WAITS = Object.freeze(['accounts-wait', 'home-wait']), diskWaits = (r) => !!r && r.ok === false && DISK_WAITS.includes(r.code);
/** does it rest in line? Not known now, or (`rests`) what it had given back while it rested is another's by now */
const restsNow = (r) => unreadNow(r) || (!!r && r.ok === false && r.rests === true);

function emptyLine() { return { running: [], waiting: [] }; }

/** Put `entry` in line. → {ok:true, position (0 = starts now or running), joined?:true} | {ok:false, code:'line_full', count} */
function enqueue(line, entry, { perAskerMax = PER_ASKER_MAX } = {}) {
  const own = !!entry.payload && typeof entry.payload.run === 'function', same = (e) => e.target === entry.target && !(own && e.rests);
  const r = line.running.find(same);
  if (r) return { ok: true, joined: true, id: r.id, position: 0 };
  const w = line.waiting.find(same);
  if (w) return { ok: true, joined: true, id: w.id, position: positionOf(line, w.id) };
  const mine = line.waiting.filter((e) => e.by === entry.by).length;
  if (entry.by != null && mine >= perAskerMax) return { ok: false, code: 'line_full', count: mine };
  line.waiting.push({ id: entry.id, target: entry.target, by: entry.by == null ? null : entry.by, payload: entry.payload || null });
  return { ok: true, id: entry.id, position: positionOf(line, entry.id) };
}

/** The entries that may start NOW (moved from waiting to running): while fewer than maxStarts run, the first waiting that does not rest and whose conversation no other start brings back just now. */
function takeStartable(line, { maxStarts = MAX_STARTS } = {}) {
  const out = [];
  while (line.running.length < maxStarts) {
    const i = line.waiting.findIndex((x) => !x.rests && !line.running.some((e) => e.target === x.target)); if (i < 0) break;
    const [e] = line.waiting.splice(i, 1);
    line.running.push(e);
    out.push(e);
  }
  return out;
}

/** A start ENDED (created, refused, failed — any end): its place frees. → the line */
function finished(line, id) {
  line.running = line.running.filter((e) => e.id !== id);
  return line;
}

/** its turn came and it could not be judged: back to the end of the line, where it rests until `rested` → the line */
function putBack(line, id) {
  const e = line.running.find((x) => x.id === id);
  if (e) { finished(line, id); e.rests = true; line.waiting.push(e); }
  return line;
}
function rested(line, id) { const e = line.waiting.find((x) => x.id === id); if (e) e.rests = false; return line; }

/** Where an entry stands: 0 running, n ≥ 1 the n-th waiting (those that rest before it let it pass, and are not counted), -1 not in line */
function positionOf(line, id) {
  if (line.running.some((e) => e.id === id)) return 0;
  const i = line.waiting.findIndex((e) => e.id === id);
  return i < 0 ? -1 : line.waiting.slice(0, i).filter((e) => !e.rests).length + 1;
}

/** A RESUME NOBODY PRESSED MUST NOT START A TURN NOBODY PRESSED (主开发's ruling, 2026-11-17 02:23Z; the cure round's must 1). From the
 *  conversation's KEPT RECORD (`facts`: goal 'active' | 'none' | 'unknown' — 'none' only when a record STATED it — queue (the count
 *  of a queue really READ, or null: on a row that continues by itself an unread queue refuses — queue_unknown), timerMark true | null, mode 'chat' | 'terminal' | null, archived) and its harness's declared row (`harness`:
 *  `resumeContinues` — 'goal': a resume continues an active goal by itself; 'nothing': read to start nothing; and `headless`: the
 *  harness has a chat road, the only one the headless resume runs). A row that declares neither value is refused whatever the
 *  goal says. → {ok:true} | {ok:false, code, why}. A person's own press is not judged here. */
const DECLARED = new Set(['nothing', 'goal']);
function resumeVerdict(facts = {}, harness = {}) {
  const f = facts || {}, h = harness || {};
  const door = 'a person can resume it from its window';
  if (f.archived) return { ok: false, code: 'archived', why: 'that conversation is archived — un-archiving it is the person\'s' };
  if (h.headless === false || f.mode === 'terminal') return { ok: false, code: 'needs_a_page', why: h.headless === false ? 'this harness has no chat road — it resumes only in a window a person opens' : 'it ran in a terminal window — it resumes only in a window a person opens' };
  if (!DECLARED.has(h.resumeContinues)) return { ok: false, code: 'harness_unread', why: `this harness has not declared what its resume does by itself — ${door}` };
  if (f.goal === 'active') return { ok: false, code: 'goal_active', why: `resuming it would continue its goal — a billed turn; ${door}` };
  if (f.timerMark === true) return { ok: false, code: 'timer_marked', why: `it set a CLI timer, and whether that timer is still due cannot be seen — resuming it could start a billed turn; ${door}` };
  if (f.queue == null && h.resumeContinues === 'goal') return { ok: false, code: 'queue_unknown', why: `its kept record does not say its thread's queue was read, and this harness runs what waits there by itself when resumed — a billed turn nobody typed; ${door}` };
  if (Number.isInteger(f.queue) && f.queue > 0) return { ok: false, code: 'queue_kept', why: `${f.queue} message${f.queue === 1 ? '' : 's'} still wait${f.queue === 1 ? 's' : ''} in its thread's queue, and a resume could run them — a billed turn nobody typed; ${door}` };
  if (f.goal !== 'none' && h.resumeContinues === 'goal') return { ok: false, code: 'goal_unknown', why: `its kept record does not state whether a goal is active, and this harness continues an active goal by itself when resumed — a billed turn; ${door}` };
  return { ok: true };
}

/** The harness half of the verdict from its capability row (src/backend-caps.js capsOf): its declared `resumeContinues`, and
 *  `headless` — a chat stream to parse (the headless resume starts chat only; a terminal-only harness has none). `midSession` (piece
 *  7, 主开发 2026-11-20 04:07Z): its row names a lane that takes a message mid-session (peerDelivery, never 'stash-only') — only a
 *  DELIVERY reads it (src/delivery-wake.js deliveryResumeVerdict: it resumes only a kind it can hand its words to). */
function harnessRowOf(caps) {
  const c = caps || {};
  return { resumeContinues: c.resumeContinues, headless: !c.terminalOnly && !!c.streamProtocol, midSession: !!c.peerDelivery && c.peerDelivery !== 'stash-only' };
}

/** The desktop of the row that shows conversation `sessionKey` (`backend:id`) in the hub's layouts (data/layouts.json: each desktop's
 *  autoSave window list) → {id, name} — the first in the desktops' own order — or null: no row anywhere, so no page makes a window
 *  for it (the hub never picks a desktop). Read only. */
function rowDesktopOf(layouts, sessionKey) {
  const key = String(sessionKey || ''), at = key.indexOf(':');
  if (at <= 0 || !layouts || typeof layouts !== 'object') return null;
  const backend = key.slice(0, at), id = key.slice(at + 1);
  const desks = (layouts.desktops && typeof layouts.desktops === 'object') ? layouts.desktops : {};
  const meta = Array.isArray(layouts.desktopMeta) ? layouts.desktopMeta : [];
  const order = [...meta.map((m) => m && m.id).filter((d) => d && Object.hasOwn(desks, d)), ...Object.keys(desks).filter((d) => !meta.some((m) => m && m.id === d))];
  const shows = (w) => {
    if (!w || typeof w !== 'object') return false;
    const o = (w.openSpec && typeof w.openSpec === 'object') ? w.openSpec : {};
    const cid = w.backendSessionId || w.claudeSessionId || o.backendSessionId || o.claudeSessionId || null;
    return cid === id && (w.backend || o.backend || 'claude') === backend;
  };
  for (const d of order) {
    const wins = desks[d] && desks[d].autoSave && Array.isArray(desks[d].autoSave.windows) ? desks[d].autoSave.windows : [];
    if (wins.some(shows)) { const m = meta.find((x) => x && x.id === d); return { id: d, name: (m && typeof m.name === 'string' && m.name) || null }; }
  }
  return null;
}

/** WHAT A CONVERSATION WAS OPENED WITH (主开发 r16227 (4)): `{ named, is }` — the permission mode its opening named ('' = none), and the mode its program then said it was in. A
 *  program may have a word of its own for «none named» (OpenCode: «build»), and brings a conversation back in the mode of its last message. So the fact is the OPENING's and
 *  every later start carries it on, a person's too: read off the last start alone, a mode a person switched to before it would pass for the opening's own.
 *  `is`: null = its start has not said yet; '' = it said no word, or was moved before it said one, and the question is closed for good (Antigravity writes its start's record
 *  late, and once more after a switch: a mode picked meanwhile is no word of the opening's; a restart of the hub closes it too, src/server/boot-restore.js). `named` null = the opening is not known. `unsaid: true` = this start brought it
 *  back with none named and its program has not said the mode since: it may be in one nobody wrote down.
 *  `named`: what this start names; `again`: it resumes or forks a conversation, whose fact is `prior`. A start that names a mode is a new beginning, except where it names the
 *  opening's own word (a key's resume does).
 *  `ofTeam: true` = whoever may in a TEAM opened it (row B-5418). Said at its opening, it stands on every later start; a fork is another conversation, and none of the team's */
function openedAs({ named = null, again = false, prior = null, ofTeam = false, fork = false, folder = undefined, apart = undefined, asks = undefined } = {}) {
  const f = { ...openedFact({ named, again, prior }), ...(ofTeam || (again && !fork && prior && prior.ofTeam === true) ? { ofTeam: true } : {}) }, its = folder !== undefined ? folder : again && !fork && prior && prior.folder ? prior.folder : null, away = apart !== undefined ? apart : again && !fork && prior ? prior.apart : null;
  const kept = again && !fork && prior && prior.asks ? prior.asks : null, each = asks === undefined ? kept : asks || (kept ? 'kept' : null);
  return { ...f, ...(its ? { folder: its } : {}), ...(typeof away === 'string' ? { apart: away } : {}), ...(each ? { asks: each } : {}) };   // `folder`: 'without' what its folder brings, or 'with' it on the person's word (src/server/folder-door.js); undefined: nobody judged that at this start, and the run before says it. `apart`: this run is without them, on whoever's word, and which of the folder's own instructions is not read either ('' none). `asks`: a key opened it that asks at each step, also where a file allows it: { tools, but }, what this run was started with (src/server/asks-said.js rulesFor), or 'kept': this run asks for nothing by itself (a person's own, a terminal), and the next chat that a key starts does (主开发 r19337)
}
/** what a run asks about by itself → { tools: [name], but: [rule] } | null: it does not (`fact`: what its conversation was opened with) */
const asksOf = (fact) => (fact && fact.asks && typeof fact.asks === 'object' && Array.isArray(fact.asks.tools) ? { tools: fact.asks.tools, but: Array.isArray(fact.asks.but) ? fact.asks.but : [] } : null);
/** …and about every command: what a rule that allows them would change nothing of (the page: src/lib/chat-view.js) */
const asksCommands = (fact) => { const a = asksOf(fact); return !!a && a.tools.includes('Bash'); };
/** does a conversation run without what its folder brings → the instructions that are not read either ('' none) · null: it does not */
const apartOf = (fact) => (!fact ? null : typeof fact.apart === 'string' ? fact.apart : fact.folder === 'without' ? '' : null);
function openedFact({ named, again, prior }) {
  const was = again && prior && prior.named === '' && typeof prior.is === 'string' && prior.is ? { named: '', is: prior.is } : null;
  if (typeof named === 'string' && named) return was && was.is === named ? was : { named, is: null };
  return again ? { ...(was || { named: null, is: null }), unsaid: true } : { named: '', is: null };
}
/** …its program says which mode it is in (`atStart`: in its start's own record, not at a later change) → the fact after that; the same one where that says nothing new */
function openedSaid(fact, mode, atStart) {
  if (!fact || typeof mode !== 'string') return fact;
  const { unsaid, ...f } = fact;
  if (f.named === '' && f.is === null && (atStart || mode)) return { ...f, is: atStart ? mode : '' };
  return unsaid && (atStart || mode) ? f : fact;
}
/** …the opening's own word, where it is in that mode still or nobody said another (`mode`: the one it was last known in, null = none), else '' */
const openedIn = (fact, mode) => (fact && fact.named === '' && typeof fact.is === 'string' && (!mode || mode === fact.is) ? fact.is : '');

/** AN AUTOMATION'S RESUME ATTACHES TO NOTHING THAT RUNS. On a paired machine a conversation's program can run on after this hub lost it; the resume that finds it goes on with it, for a second program
 *  would write the same transcript. That is a person's to do, who sees what runs. An automation's start is judged by the permission mode it NAMES, and what runs already keeps its own, which nobody has
 *  read: so it is refused by name, and nothing is attached or started. `creator` = the start's own creator object, which this side marks (`_byKey`: inbox-reopen, conversation-ops), never a field of
 *  a frame. Asked at each of the three places that find such a program (src/ws-create.js, src/spawn/ssh.js, src/spawn/dial.js) → null (go on) | what the answer's error frame carries */
const STILL_RUNS = 'still_runs_there';
const attachRefusal = (creator, machine) => (creator && creator._byKey === true
  ? { code: STILL_RUNS, message: `its program still runs on ${machine || 'that machine'}, in a permission mode nobody has read, so nothing was started and nothing attached` } : null);

/** …AND IT ENDS NOBODY (row B-de11, 主开发 r16793). Before a start its machine is swept for another program that writes the same conversation, and a person's press ends it. Such a program may be a
 *  person's own, started by hand outside VibeSpace, in the middle of a turn: nobody is behind an automation's start who could say that it may go. So that start's sweep is a look, which signals nobody
 *  (src/writer-sweep.js `look`; src/ws-create.js), and whoever the sweep would have ended refuses it, by the word above. `block` = sweepBlock's answer to a person, `r` = the look's own (`stands`: the ones
 *  it is sure of; the others may write it, and could not be judged) → that answer as it is for a person's start, or the agent's */
const endsNone = (creator) => !!creator && (typeof creator._endsNone === 'boolean' ? creator._endsNone : creator._byKey === true);   // `_endsNone`: the hub's own reopen says it for each start (src/server/inbox-reopen.js): a key's and a wake's end nobody; a person's reply does, to a member of a team too, which goes on as a key's run (`_byKey`) whoever starts it
function strangerRefusal(creator, block, r) {
  if (!block || !endsNone(creator)) return block;
  const { pid, machine } = block.i18n.params, sure = ((r && r.stands) || []).includes(pid);
  return { code: STILL_RUNS, message: `${sure ? `a program that VibeSpace does not know runs this conversation on ${machine} (process ${pid})` : `process ${pid} on ${machine} may still write this conversation, and VibeSpace cannot tell`}, so nothing was ended and nothing started` };
}
/** …and where that look did not answer, nothing is started either: a person's start goes on with a word in its window, and nobody reads this one's. `look`: said of the look, for that code is also said of VibeSpace's own lists that could not be read */
const LOOK_UNREAD = 'store_unread';
const lookUnread = (machine) => ({ code: LOOK_UNREAD, look: true, message: `whether another program runs this conversation on ${machine || 'that machine'} could not be looked at just now, so nothing was ended and nothing started: ask again in a moment` });

module.exports = { STILL_RUNS, attachRefusal, endsNone, strangerRefusal, LOOK_UNREAD, lookUnread, MAX_STARTS, PER_ASKER_MAX, START_BOUND_MS, AGAIN_MS, unreadNow, diskWaits, restsNow, emptyLine, enqueue, takeStartable, finished, putBack, rested, positionOf, resumeVerdict, harnessRowOf, rowDesktopOf, openedAs, apartOf, asksOf, asksCommands, openedSaid, openedIn };
