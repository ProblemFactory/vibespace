'use strict';
/**
 * AN UNEXPECTED EXIT IS RESUMED ONCE, BY ITSELF (B-f698) — the ORCH half; the
 * rule is PURE in src/exit-facts.js (`unexpectedExitVerdict`, over the same
 * facts the "[session] exited" line prints).
 *
 * 2026-09-24 08:11Z three conversations with work in flight died together and
 * nobody knew for six hours. Owner 2026-10-02: a chat conversation that exits
 * while it is working, without a kill the user or VibeSpace asked for, is
 * resumed ONCE by itself — NOTHING is sent into it (no continue), so no turn
 * is billed — and the owner gets ONE For-you item naming the conversation and
 * the time; a second unexpected exit (within RESPAWN_ONCE_MS) only notifies.
 *
 * HOW IT IS RESUMED: by the same resume a sidebar Resume runs — a CLIENT's
 * `resumeSession` (src/lib/session-lifecycle.js `_respawnAfterExit`), because
 * the conversation's resume settings (model, permission mode, account, pool
 * pin, output style, window place) live in the client; a server-built create
 * would resume it with other settings. Exactly ONE client is asked (every
 * client acting would race duplicate resumes — the pool cold restart's rule):
 * one that had the conversation open, else any open one. With no client open
 * the respawn WAITS (ticked every `tickMs`) for the first one to connect, at
 * most `pendMaxMs`.
 *
 * THE ONE ITEM is filed when the outcome is KNOWN, never ahead of it: a live
 * session carries the conversation again ⇒ "… was restarted; say continue if
 * you need it"; no live session `landMs` after the ask ⇒ "restarting it did
 * not work"; no client within `pendMaxMs` ⇒ "no VibeSpace window was open";
 * a second exit ⇒ "exited unexpectedly again … not restarted". The item is
 * worded per device (`i18n`), origin `agent`, under the conversation's own key.
 *
 * A RESUME ANSWERS IT (lane exit-item-heal, owner 2026-10-03): after the 15:45
 * freeze three "… resume it if you need it" items sat in For you for hours
 * although all three conversations were resumed minutes after the reboot. An
 * item whose only ask is "resume it" is answered the moment the conversation
 * is live again, whoever resumed it: `healResumed` resolves it `resumed`.
 */
const fs = require('fs');
const path = require('path');
const { unexpectedExitVerdict, RESPAWN_ONCE_MS } = require('../exit-facts.js');
const { readPpid, readChildPids } = require('../cli-identity.js');
const { addressableId, forkWaitingOn, liveForkPending, memberNameOf } = require('../claude-lock-capture.js');
const { saysFor, nobodyOf } = require('../window-reach.js');

const WS_OPEN = 1;
const RESPAWNED_MAX = 500; // conversation ids remembered for the once-rule (oldest fall off)
let deps = null;
const respawnedAt = new Map(); // conversation id → when VibeSpace asked for its respawn
const pending = new Map();     // conversation id → the respawn waiting for a client / for its landing
let ticker = null;
let healed = new WeakMap();  // live session → the conversation key its ONE heal pass ran for (an id adopted later ⇒ a new pass)

function install({ userTodos = null, sessionKeyFor = null, activeSessions = null, clients = () => [], log = console, buffersDir = null,
  now = () => Date.now(), tickMs = 5000, landMs = 60 * 1000, pendMaxMs = RESPAWN_ONCE_MS, accounts = null } = {}) {
  deps = { userTodos, sessionKeyFor, activeSessions, clients, log, buffersDir, now, tickMs, landMs, pendMaxMs, accounts };
  respawnedAt.clear(); pending.clear(); healed = new WeakMap();
  if (ticker) { clearInterval(ticker); ticker = null; }
}

// HH:MM on this server's clock — the owner's words ("… exited unexpectedly at HH:MM")
function hhmm(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

// the item's words — English t() keys the client words per device (i18nKey = the extraction marker)
const i18nKey = (s) => s;
const TEXTS = Object.freeze({
  respawned: i18nKey('"{name}" exited unexpectedly at {time} and was restarted; say continue if you need it'),
  again: i18nKey('"{name}" exited unexpectedly again at {time} and was not restarted (it restarts by itself once); resume it if you need it'),
  failed: i18nKey('"{name}" exited unexpectedly at {time}; restarting it did not work — resume it if you need it'),
  'no-window': i18nKey('"{name}" exited unexpectedly at {time}; no VibeSpace window was open to restart it — resume it if you need it'),
  'fork-waits': i18nKey('"{name}" exited unexpectedly at {time} and was not restarted: its fork "{fork}" still waits for its first message — send the fork one, or end it, then resume "{name}"'),   // row B-34bd (主开发 r16098 (d))
  'no-conversation': i18nKey('"{name}" exited unexpectedly at {time}, before it had a conversation to resume'),
});
// the items a resume answers — `no-conversation` had nothing to resume, so it stays
const HEALS = Object.freeze(['failed', 'no-window', 'again', 'respawned', 'fork-waits']);
const HEAL_KEYS = new Set(HEALS.map((o) => TEXTS[o]));
const fill = (s, p) => s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m));

function file(entry, outcome, more = null) {
  const { userTodos, log } = deps || {};
  if (!userTodos || !entry.key) return null;
  const params = { name: entry.name, time: hhmm(entry.exitedAt), ...(more || {}) };
  const text = fill(TEXTS[outcome], params);
  try {
    const item = userTodos.add(entry.key, {
      origin: 'agent', by: 'agent', urgency: outcome === 'respawned' ? 'normal' : 'high', sessionName: entry.name, text,
      detail: `Exit record: ${entry.record.trim()}\n`
        + (outcome === 'respawned' ? 'It was resumed with nothing sent into it, so no turn was billed; it waits for you.' : 'Nothing was sent into it.'),
      i18n: { text: { key: TEXTS[outcome], params } },
    });
    log?.log?.(`[unexpected-exit] ${entry.deadId} "${entry.name}": ${outcome} — filed in For you`);
    return item;
  } catch (e) { log?.warn?.(`[unexpected-exit] ${entry.deadId}: For-you item not filed — ${e && e.message}`); return null; }
}

/** row B-34bd (主开发 r16098 (d)): a fork of it waits for its first message: the hub starts nothing of this conversation beside it, so no page is asked for a restart
 *  that would be refused, and the item names that fork → the item's params, or null */
function heldByFork(entry) { const f = forkWaitingOn(deps.activeSessions, entry.cid, entry.deadId); return f ? { fork: f.name || String(entry.cid).slice(0, 8) } : null; }
/** A live session other than the dead one carries the conversation again. */
function liveCarrier(entry) {
  for (const [sid, s] of deps.activeSessions || []) {
    if (sid !== entry.deadId && addressableId(s) === entry.cid) return sid;   // row B-34bd: never its waiting fork, which shows its id: For you said it was started again
  }
  return null;
}
/** row B-f271: …OR IT WAS STARTED AGAIN AND GOES ON UNDER ANOTHER ID: that session says itself whom it carries on (src/copied-from.js). Not seen, a page was asked to start the earlier one beside
 *  it, or For you said that starting it again did not work → [its webui id, the session] | null */
function goesOnAs(entry) {
  return require('./delivery-wake.js').carrierOver({ activeSessions: deps.activeSessions })(`${entry.target.backend}:${entry.cid}`, entry.exitedAt);
}
/** …and the key its item goes by: the one it has NOW, where the pass that takes such an item away looks (healResumed) */
function keyOfNow([sid, s], entry) { try { return deps.sessionKeyFor(s, sid) || entry.key; } catch { return entry.key; } }
/** the ids a session's conversation had before this run of it (src/copied-from.js) */
const earlierIds = (session) => (Array.isArray(session.copiedFrom) ? session.copiedFrom.map((x) => { const s = String(x); return s.slice(s.lastIndexOf(':') + 1); }) : []);
/** row B-f271: when VibeSpace last asked for a restart of this conversation: under the id it has, or, before this run of it began, under one it was copied from. («It restarts by itself once» goes by the
 *  conversation; an ask of after its beginning was for whoever has that earlier id by now) */
function lastRespawn(session, cid) {
  const began = Number(session.createdAt) || 0, earlier = earlierIds(session).map((id) => respawnedAt.get(id) || 0).filter((at) => at <= began);
  return Math.max(respawnedAt.get(cid) || 0, ...earlier) || null;
}
const isOpen = (ws) => !!ws && ws.readyState === WS_OPEN && typeof ws.send === 'function';
function pickClient(entry) {
  for (const ws of entry.preferred) if (isOpen(ws)) return ws;
  for (const ws of deps.clients() || []) if (isOpen(ws)) return ws;
  return null;
}

/** 主开发 r3132 (c): the accounts list UNREAD — the resume road would refuse (accounts_unread), so the ONE shot is NOT spent on that
 *  refusal: no client is asked and the wait does not run out; the first tick after the lift asks (the list's ONE fact) */
function accountsHeld() { const a = deps && deps.accounts; if (!a || typeof a.held !== 'function') return null; try { return a.held() || null; } catch { return { code: 'held-unknown' }; } }
function tick() {
  if (!deps) return;
  const t = deps.now();
  const listHeld = accountsHeld();
  for (const [cid, entry] of [...pending]) {
    { const on = goesOnAs(entry); if (on) { pending.delete(cid); file({ ...entry, key: keyOfNow(on, entry) }, 'respawned'); continue; } }   // first: where the earlier id was opened again too, that is another one
    if (liveCarrier(entry)) { pending.delete(cid); file(entry, 'respawned'); continue; }
    if (entry.handAt) { if (t - entry.handAt >= deps.landMs) pending.delete(cid); continue; }   // somebody ended it since: no page is asked, and where no run follows there is nothing to say
    if (listHeld && !entry.askedAt) { if (!entry.heldSaid) { entry.heldSaid = true; deps.log?.log?.(`[unexpected-exit] ${entry.deadId} "${entry.name}": its resume waits — the accounts list could not be read; asked once it reads`); } entry.waitFrom = t; continue; }
    if (entry.askedAt) {
      if (t - entry.askedAt >= deps.landMs) { pending.delete(cid); const held = heldByFork(entry); file(entry, held ? 'fork-waits' : 'failed', held); }
      continue;
    }
    { const held = heldByFork(entry); if (held) { pending.delete(cid); respawnedAt.delete(cid); file(entry, 'fork-waits', held); continue; } }   // no page was asked: its one restart is not spent
    const ws = pickClient(entry);
    if (ws) {
      try {
        ws.send(JSON.stringify({ type: 'unexpected-exit-respawn', session: entry.target }));
        entry.askedAt = t;
        deps.log?.log?.(`[unexpected-exit] ${entry.deadId} "${entry.name}": a client was asked to resume ${cid}`);
      } catch { /* the next tick tries another */ }
    } else if (t - (entry.waitFrom || entry.exitedAt) >= deps.pendMaxMs) { pending.delete(cid); file(entry, 'no-window'); }   // the wait counts from the lift when the list was unread (its exit time stays the item's)
  }
  if (pending.size && !ticker) { ticker = setInterval(tick, deps.tickMs); ticker.unref?.(); }
  if (!pending.size && ticker) { clearInterval(ticker); ticker = null; }
}

/** A RESUME ANSWERS THE ITEM — the active-sessions publish's call (server.js activeSessionsPayload: every create,
 *  resume and restore is published through it, a fresh client's first list included). ONE pass per live session
 *  and conversation key: each OPEN item of ours under the conversation's key, filed BEFORE this session started, is
 *  resolved `resumed` with the session's start as the fact. Read off the STORE, never `pending` (gone after a
 *  restart); found by the stored words' KEY (`i18n.text.key`), never by words; a pending fork still carrying its
 *  parent's id answers nothing (addressableId). → the ids resolved */
function healResumed() {
  if (!deps || !deps.userTodos || !deps.activeSessions || !deps.sessionKeyFor) return [];
  const out = [];
  for (const [sid, s] of deps.activeSessions) {
    if (!s || !addressableId(s)) continue;
    let key = null;
    try { key = deps.sessionKeyFor(s, sid); } catch { }
    if (!key || healed.get(s) === key) continue;
    if (deps.userTodos && deps.userTodos.isHeldUnread?.()) break;   // B-44f3: For you held unread — «gone» is unread there: keep nothing marked healed (the pass after the read heals)
    healed.set(s, key);
    const startedAt = Number(s.createdAt) || 0;
    let ids = [];
    try {
      ids = deps.userTodos.forSession(key).filter((it) => it.origin === 'agent' && HEAL_KEYS.has(it.i18n && it.i18n.text && it.i18n.text.key)
        && Number(it.createdAt) < startedAt).map((it) => it.id);
      if (ids.length) ids = deps.userTodos.resolveAnswered(ids, 'resumed', { resumedAt: startedAt });
    } catch (e) { deps.log?.warn?.(`[unexpected-exit] ${sid}: For-you items not resolved — ${e && e.message}`); continue; }
    if (!ids.length) continue;
    deps.log?.log?.(`[unexpected-exit] ${sid} "${s.name || key}": running again (resumed ${hhmm(startedAt)}) — ${ids.length} For-you item(s) resolved`);
    out.push(...ids);
  }
  return out;
}

/** A USER's kill through a pid door (the System panel's signal — sysinfo-wiring signalProc; /api/kill-pid) marks
 *  every session whose process tree it hits — the wrapper (meta.pid), its CLI (meta.childPid) or a child of it, the
 *  dtach master above the wrapper — so the exit record names the actor (verify r1: the panel's SIGTERM of a WORKING
 *  conversation's CLI read as a crash and was respawned). → how many sessions were marked.
 *  `refreshOnly` (verify r2, the panel's CONT): a signal sent to a STOPPED process is delivered only when it is
 *  continued — STOP, TERM, then CONT a minute later killed it with a mark long stale, read as a crash and respawned —
 *  so a CONT re-stamps a mark the session already carries and marks nothing new. */
function markAskedByPid(pid, by, { refreshOnly = false } = {}) {
  const n = Number(pid);
  if (!deps || !deps.activeSessions || !Number.isInteger(n) || n <= 1) return 0;
  let marked = 0;
  for (const [id, s] of deps.activeSessions) {
    let meta = null;
    try { if (deps.buffersDir) meta = JSON.parse(fs.readFileSync(path.join(deps.buffersDir, id + '.json'), 'utf8')); } catch { }
    const wrapper = meta && Number(meta.pid), cli = (meta && Number(meta.childPid)) || (s && s._childPid);
    const tree = new Set([wrapper, cli].filter((p) => Number.isInteger(p) && p > 1));
    try { if (cli) for (const c of readChildPids(cli)) tree.add(c); } catch { }
    try { const up = wrapper ? readPpid(wrapper) : null; if (up && up > 1 && up !== process.pid) tree.add(up); } catch { }
    if (s && tree.has(n) && !(refreshOnly && !s._exitAsked)) { s._exitAsked = { by: refreshOnly ? s._exitAsked.by : by, at: deps.now() }; marked++; }
  }
  return marked;
}

/** row B-f271: IT WAS STARTED AGAIN, went on under another id or its own, AND HAS ENDED BEFORE THE LOOK. Where this end is unexpected too, one item says so (`told`), and the entry of the earlier one goes: a minute later it
 *  would say that starting it again did not work. Else the entry waits on under the id this run ended under (its item is looked for there: healResumed), and goes by what comes: an end that says nothing by itself leaves
 *  it to say that, for it is the truth; after one that somebody asked for (`hand`) it says that it was restarted where a run follows, as behind a Restart, and nothing where none does (tick). (An end of after this run began
 *  is of whoever opened that id again: it stays) */
function startedAndEnded(session, id, cid, { told = false, hand = false } = {}) {
  for (const c of [cid, ...earlierIds(session)]) {
    const was = pending.get(c); if (!was || was.exitedAt > (Number(session.createdAt) || 0)) continue;
    pending.delete(c); if (told || pending.has(cid)) continue;
    pending.set(cid, { ...was, cid, deadId: id, key: keyOfNow([id, session], was), target: { ...was.target, serverId: id, backendSessionId: cid }, handAt: hand ? deps.now() : was.handAt || 0 });
  }
}
/** …and Terminate says it itself: its door takes the session off the list before any teardown asks here (src/ws-handler.js) */
function endedByHand(session, id) { const cid = deps && session && !liveForkPending(session) ? session.claudeSessionId || session.backendSessionId : null; if (cid) startedAndEnded(session, id, cid, { hand: true }); }

/** The teardown's call (src/server/session-stdout.js), after the exit line:
 *  judge the exit and, when it is unexpected, respawn once or notify. */
function onExit(session, id, facts, { midTurn = false } = {}) {
  if (!deps || !session) return null;
  if (facts && facts.refusedAnew === true) { resumeNow(session, id); return { unexpected: false, action: null, why: 'refused-anew' }; }
  const t = deps.now();
  // row B-8656: a chat that was cleared a moment ago, and ended before what the one before it was left out of was saved for the new one, holds no id yet: it is the new one that is started again, and never the one that was cleared
  const waits = !session.claudeSessionId && !session.backendSessionId && saysFor(session) ? nobodyOf(session) : null, next = (waits && waits.named) || null;
  const cid = liveForkPending(session) ? null : session.claudeSessionId || session.backendSessionId || next;   // row B-34bd: a fork that waits for its first message shows its SOURCE's id: a page was asked to restart that one
  const v = unexpectedExitVerdict({ mode: session.mode, backend: session.backend || 'claude', midTurn, facts, remote: !!session.host, conversationId: cid,
    respawnedAt: cid ? lastRespawn(session, cid) : null, askedBy: facts && facts.askedBy, now: t });
  if (cid) startedAndEnded(session, id, cid, { told: v.unexpected, hand: !!(facts && facts.askedBy) });
  if (!v.unexpected) return v;
  let key = null;
  try { key = next ? `${session.backend || 'claude'}:${next}` : deps.sessionKeyFor ? memberNameOf(session, id, deps.sessionKeyFor) : null; } catch { }   // a waiting fork's item is its own (`webui:<id>`), never its source's
  const given = (next && waits.name) || session.name || null, name = given || session.webuiName || cid || id;   // (`waits.name`: one typed by hand goes along with it)
  const entry = { cid, deadId: id, exitedAt: t, key, name, askedAt: 0,
    record: `code=${facts && facts.code != null ? facts.code : '-'}${(facts && facts.suffix) || ''}`,
    preferred: session.clients && typeof session.clients.keys === 'function' ? [...session.clients.keys()] : [],
    target: { serverId: id, backend: session.backend || 'claude', backendSessionId: cid, cwd: session.cwd || null, name: given, host: session.host || null, mode: session.mode } };
  deps.log?.log?.(`[unexpected-exit] ${id} "${name}" exited while working (${entry.record.trim()}) — ${v.action === 'respawn' ? 'restarting it once' : 'notify only (' + v.why + ')'}`);
  if (v.action === 'notify') { if (cid) pending.delete(cid); file(entry, v.why === 'again' ? 'again' : 'no-conversation'); return v; } // a respawn still pending is superseded: ONE item says it
  respawnedAt.delete(cid); respawnedAt.set(cid, t);
  if (respawnedAt.size > RESPAWNED_MAX) respawnedAt.delete(respawnedAt.keys().next().value);
  pending.set(cid, entry);
  tick();
  return v;
}

/** row B-853f: A START UNDER A CONVERSATION'S OWN ID THAT ENDED AT ONCE (src/server/conversation-ops.js refusedAnew) is done once more as the resume that it stood for: one page is asked, nobody presses, and there is nothing to tell. No page is there: its row stands as one that ended, and
 *  a Resume brings it back → was one asked */
function resumeNow(session, id) {
  const cid = deps && session ? session.claudeSessionId || session.backendSessionId : null; if (!cid) return false;
  const ws = pickClient({ preferred: session.clients && typeof session.clients.keys === 'function' ? [...session.clients.keys()] : [] }); if (!ws) return false;
  ws.send(JSON.stringify({ type: 'unexpected-exit-respawn', session: { serverId: id, backend: session.backend || 'claude', backendSessionId: cid, cwd: session.cwd || null, name: session.name || null, host: session.host || null, mode: session.mode } }));
  deps.log?.log?.(`[session] ${id}: ${String(cid).slice(0, 8)} was started under its own id and ended at once, so a client was asked to resume it`); return true;
}

/** a page was asked to bring this conversation back, and has not yet: a start that nobody pressed, so it ends no program (row B-de11: src/ws-create.js) */
const asked = (cid) => { const e = pending.get(String(cid || '')); return !!(e && e.askedAt); };

module.exports = { asked, install, onExit, resumeNow, endedByHand, tick, markAskedByPid, healResumed, TEXTS, HEALS };
