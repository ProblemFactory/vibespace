// Background Work window + rail panel + Interaction Panel window (2.342.x,
// docs/design-background-work.md §9). XSS LAW: every job-record string is
// agent-/process-controlled and synced to all clients — EVERYTHING renders via
// textContent; agent markup NEVER touches our DOM (panel md → sanitizeHtml, src/lib/safe-html.js).
import { fillUrgentLine } from './urgent-line.js';
import { railRow } from './rail-row.js'; // lane ui-phone-and-fit M2: THE RAIL ROW
import { escHtml, fetchJson, showConfirmDialog, showToast, createModalShell, showContextMenu, stateLanded, markTyped } from './utils.js';
import { clearRecords, isCleared, clearedText } from './record-clear-ui.js'; // "Clear content…" (2026-09-28): a job's menu + the cleared sentence
import { CLEARED_TEXT } from '../record-clear.js'; // PURE: a family of cleared jobs is named by the stored key — worded here
import { grantByWords } from './wake-grant-rows.js'; // the manager design's piece 7: who allowed a job's grant, and when
import { t } from './i18n.js';
import { storageRefusalText } from './mount-page-verdicts.js'; // 主开发 r8170 (10): a start refused for its storage — the one page sentence
import { showUnlock } from './vault-unlock.js'; // lane vault-job-approval: a job waiting for the vault offers the unlock
import { takeBackJob } from './vault-job-row.js'; // …and its card's ✕ on an approved entry = the Vault row's (take back + stop)
import { stampAt as when, clockOf, ago, stampAt, durationMark, markAgo } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { valueWord, stopWaitsWords } from './value-words.js'; // lane ui-language: a job's state / access / end / start in words (the walk's jobs-2 / jobs-6)
import { marked } from 'marked';
import { sanitizeHtml } from './safe-html.js';
import { mountDiagrams } from './mermaid-render.js'; // lane chat-mermaid: a panel's ```mermaid fence draws
import { registerWindowType } from './window-types.js';
import { nameOrGone } from './plain-words.js'; // lane ui-plain-words M2a: a gone conversation / group is named in words, its id in the tooltip
import { badgeCounts, foldTasks, foldKeysOf, pruneFolds, listToDraw, heldText, ackableIds, isFoldKey, publishBlockedNote, termOwedNote, memoryChip, hubBoundNote, memoryEndWords, memorySourceWords, memoryWords, memoryFieldValue, memorySetValue, memoryCapWords, memoryEffectiveWords, nodeHeapWords, budgetWords, budgetRefusalPersonWords, runLeftWords, runReachWords, deliveryReasonWords } from './jobs-layout.js';
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box

const GLYPH = { 'awaiting-user': '⚑', failed: '✖', unverified: '?', missed: '✖', up: '●', starting: '◌', waiting: '◌', down: '○', scheduled: '◷', interrupted: '⚠', done: '✔' }; // text glyphs only — emoji ban
const SEV = { failed: 'bad', missed: 'bad', unverified: 'bad', 'awaiting-user': 'warn', interrupted: 'warn', up: 'ok', starting: 'ok', waiting: 'warn', scheduled: 'idle', down: 'idle', done: 'idle' };
const KIND_ICON = {
  service: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="6.5" cy="7" r=".9" fill="currentColor"/><circle cx="6.5" cy="17" r=".9" fill="currentColor"/></svg>',
  task: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 5l10 7-10 7z"/></svg>',
  cron: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
};

// B-f276 cure r1: the list's error in the person's words — while jobs.json cannot be read the panel says why, never an empty list
// row B-1ec1 slice C (主开发 r14721 point 5, r14731 (b) (c)): the archive's FIRST read held, or an owed write's (`first`: no For-you item, no
// timer of its own) says the sentence without what is not true of it — and keeps what is: the file's name, «No record is lost»
const listErrorText = (r) => (!r ? t('VibeSpace did not answer') : r.code === 'records-unread' ? (r.first ? t('The job records cannot be read right now — {file} in VibeSpace\'s data folder could not be read ({why}). No record is lost: nothing is written over it.', { why: r.why || '', file: r.file || 'jobs-archive.json' }) : r.file ? t('The archived jobs cannot be read right now — {file} in VibeSpace\'s data folder could not be read ({why}). VibeSpace reads it again every few minutes; For you says what to check.', { why: r.why || '', file: r.file }) : t('The job records cannot be read right now ({why}). VibeSpace reads them again every few minutes; For you says what to check.', { why: r.why || '' })) : r.error);
// 主开发 r16091: an answer that is NOT what was asked for — a refusal, a hold, or none at all (fetchJson's null) — is said as what it is, never drawn as «none»
const answered = (r) => !!r && !r.error;
function sayRed(box, text) { const e = document.createElement('div'); e.className = 'jobs-empty jobs-not-known'; e.style.color = 'var(--red)'; e.textContent = text; box.appendChild(e); }
/** ONE job's answer that holds no job, said in the box — unless it is the hub's own «no such job» → was it «not known» */
function saidJobNotKnown(box, a) {
  if (a && (!a.error || a.error === 'no such job')) return false;
  sayRed(box, listErrorText(a));
  return true;
}

// expanded-card state survives the jobs-updated full re-render (2.357.0
// sidebar unification — the rail panel is THE surface now, so it must not
// collapse what the user opened every time the engine broadcasts)
const EXPANDED = new Set();
/** WHAT A PERSON TYPED IN A JOB'S CARD STANDS OVER A PUSH (r18451): every change of any job draws the list anew. The half filled answer (job id
 *  → { version, set: block id → the words typed, a tick, the PLACE of a choice; before: the words typed for an earlier question, `of` that version }: the
 *  person's own, never the job's words) and the typed memory bound are kept here until they are sent; the card a person is typing in is never taken off
 *  the page (`relist`). */
const ANSWERS = new Map();
const BOUNDS = new Map();
const clearOf = (j) => String(Math.max(Number(j && j.clearedAt) || 0, Number(j && j.reclearedAt) || 0) || '');   // when the job's content was cleared last ('' = never): a clear is news once
const noAnswer = (r) => (!r || r.error ? (r && r.error) || t('server unreachable') : '');   // a press the hub refused or never answered: said, and what was typed stands
/** the box somebody is at in this list: the one the caret is in, or the one a microphone listens for (a press on it does not move the caret) */
const inUse = (root) => { const box = document.activeElement; return box && root.contains(box) && box.matches('textarea, input:not([type=checkbox])') ? box : root.querySelector('.jobs-detail .voice-btn.recording, .jobs-detail .voice-btn.waiting'); };
/** Draw a list anew round the card somebody types in. `make(into, held)` fills the new list; the card `held` opens no detail there: it keeps the one on
 *  the page, under its new head (its log and facts wait until the box is left). `jobs` = the list as it is now, null: not read. A job CLEARED since its
 *  card was drawn, or a list not read (it may be cleared), holds nothing: its words leave the screen with the clear. */
function relist(root, jobs, make) {
  for (const j of jobs || []) if (ANSWERS.has(j.id) && ANSWERS.get(j.id).cleared !== clearOf(j)) ANSWERS.delete(j.id);   // cleared since
  const box = inUse(root), own = box ? box.closest('.jobs-detail') : null;
  const card = own && own.parentNode.parentNode === root ? own.parentNode : null, id = card && card.dataset.job;
  const held = card && (jobs || []).some((j) => j.id === id && clearOf(j) === card.dataset.clear) ? id : null;
  // the headings it stands under, the nearest first: its family, its conversation, its section
  const under = []; for (let h = held ? card.previousElementSibling : null, on = true; h && on; h = h.previousElementSibling) {
    if (h.matches('.jobs-sec-head')) { if (h.dataset.kind) under.push(`.jobs-sec-head[data-kind="${CSS.escape(h.dataset.kind)}"]`); on = false; }
    else if (h.dataset.session) under.push(`.jobs-sess-head[data-session="${CSS.escape(h.dataset.session)}"]`);
    else if (h.dataset.group && !under.length) under.push(`.jobs-group[data-group="${CSS.escape(h.dataset.group)}"]`);
  }
  const into = document.createDocumentFragment();
  make(into, held);
  if (!held) { root.replaceChildren(into); return; }
  card._told?.(jobs.find((j) => j.id === id));
  for (const n of [...root.childNodes]) if (n !== card) n.remove();
  const twin = [...into.children].find((x) => x.dataset.job === id);
  if (!twin) {   // its group is folded now: the card stays while it is typed in, under the nearest heading that is still there
    const at = under.reduce((found, sel) => found || into.querySelector(sel), null);
    while (into.firstChild) { const n = into.firstChild; root.insertBefore(n, card); if (n === at) break; }
    root.appendChild(into); return;
  }
  while (into.firstChild !== twin) root.insertBefore(into.firstChild, card);
  twin.remove(); root.appendChild(into);
  for (const n of [...card.childNodes]) if (n !== own) n.remove();
  card.className = twin.className + ' jobs-open'; card.oncontextmenu = twin.oncontextmenu;
  card.prepend(...twin.childNodes);
}
// a unit name or a crontab line from outside the registry, at a narrow column (lane ui-phone-and-fit pick 1, test-ui-fit-chrome's
// third claim: «snap.snapd-desktop-integration.…service» was cut inside «snapd» at the 200 px rail): it breaks at its OWN joints —
// after . / _ @ : (a hyphen already is one) — and inside a run only when the run alone is wider than the line
const escLine = (line) => { const e = document.createElement('div'); e.className = 'jobs-esc-line'; for (const part of String(line).split(/(?<=[./_@:])/)) e.append(part, document.createElement('wbr')); return e; };

// ── TRIAGE state (design §13, 2026-09-14) ─────────────────────────────────
// The user's fold choices live in user state (`jobsPanelFolds`, PATCH
// merge-only like desktopAppRecents), are loaded ONCE per page and kept in
// step with other clients through the user-state-updated broadcast. The
// archive list is fetched only when its row is clicked.
let FOLDS = null;
let FOLDS_READ = false;   // B-225b R4: FOLDS holds the hub's map (a landed read, or its broadcast) — written whole only then
let foldsWired = false;
let ARCHIVE_OPEN = false;
// ONLY this build's keys (lane-redact verify r6): an older build keyed a family's fold by the job's NAME — a copy of a
// record's words in the server's user state the job's clear never reached. Such keys are dropped when the map is read
// (the family's fold falls back to its default once) and the cleaned map is written back, once per page.
const foldsOf = (m) => { const out = {}; let dropped = 0; for (const [k, v] of Object.entries(m && typeof m === 'object' ? m : {})) { if (isFoldKey(k)) out[k] = !!v; else dropped++; } return { folds: out, dropped }; };
let foldsCleaned = false;
async function loadFolds(app) {
  if (!foldsWired) {
    foldsWired = true;
    app.ws.onGlobal((msg) => { if (msg.type === 'user-state-updated' && msg.state && msg.state.jobsPanelFolds && typeof msg.state.jobsPanelFolds === 'object') { FOLDS_READ = true; FOLDS = foldsOf(msg.state.jobsPanelFolds).folds; layOpened(); } });
  }
  if (FOLDS && FOLDS_READ) return FOLDS;
  const st = await fetchJson('/api/user-state');
  if (!stateLanded(st)) return FOLDS || {};   // B-225b R4: no map read (a held list) — the view's own folds, nothing written
  const { folds, dropped } = foldsOf(st.jobsPanelFolds);
  FOLDS = folds; FOLDS_READ = true; layOpened();
  if (dropped && !foldsCleaned) { foldsCleaned = true; fetch('/api/user-state', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jobsPanelFolds: KEPT }) }).catch(() => {}); }
  return FOLDS;
}
/** row B-9a2a: THE PANEL'S LIST. The hub tells an ended task by its head alone (a list can hold thousands, a page draws few of them); those that stand in an
 *  open group are asked for whole before anything is drawn (listToDraw), so every card is drawn as ever. `stands`: is this still the render that asked? An
 *  answer after a newer one, or for a panel that went, is dropped (null). → the hub's answer, its refusal, or null. */
async function askJobs(app, stands) {
  const [r] = await Promise.all([fetchJson('/api/jobs?heads=1'), loadFolds(app)]);
  if (!stands()) return null;
  if (!answered(r)) return r;
  unfoldWanted(r.jobs || []);
  return listToDraw(r, { stands, folds: () => FOLDS, whole: (ids) => fetchJson(`/api/jobs?ids=${encodeURIComponent(ids.join(','))}`) });
}
/** A PRESS THAT ASKED FOR ONE JOB (a name on the sheet of a resumed conversation, a For-you notice, a service's card, Session Properties): its card is open and IN SIGHT wherever it stands, in the rail's list and in
 *  the window a phone has: the folded group it is in is opened (row B-ae0a: an ended task was drawn nowhere, and nothing said so), and the archive's list where it stands there. One that no list holds is said (sayIfGone).
 *  It is shown anew for a moment, for opening it is news that draws the list again; it is over at the person's next press in the list, and after a minute in which no list came. */
let WANTED = null;   // { id, end, till: shown, and anew until then; asked: what the hub said of it }
const SHOWN_MS = 4000, WANT_MS = 60000, OPENED = new Set();   // OPENED: the folds such a press opened, on this page till the person folds them
let KEPT = null;     // the person's own folds, as the hub has them: these alone are written there. FOLDS = as they are drawn, with OPENED over them
function layOpened() { KEPT = FOLDS; if (OPENED.size) FOLDS = { ...(KEPT || {}), ...Object.fromEntries([...OPENED].map((k) => [k, true])) }; }
const want = (id) => { if (id) { EXPANDED.add(id); WANTED = { id: String(id), end: Date.now() + WANT_MS, till: 0, asked: null }; } };
/** the person's own press on «Archived»: whoever closes it goes on, and it is not opened again for what was asked for before */
const turnArchive = () => { WANTED = null; ARCHIVE_OPEN = !ARCHIVE_OPEN; };
/** the one that is asked for still, or null; one that was never shown does not stand open the next time either */
function wanted() { const w = WANTED; if (w && Date.now() > (w.till || w.end)) { if (!w.till) EXPANDED.delete(w.id); WANTED = null; } return WANTED; }
function unfoldWanted(jobs) {
  const w = wanted(), j = w && !w.till ? jobs.find((x) => x.id === w.id) : null; if (!j || j.kind !== 'task') return;
  for (const k of foldKeysOf(j)) OPENED.add(k); FOLDS = KEPT; layOpened();
}
async function showWanted(root, jobs, again) {
  const w = wanted(); if (!w) return;
  const el = root.querySelector(`[data-job="${CSS.escape(w.id)}"]`);
  if (el) { if (!w.till || !inUse(root)) el.scrollIntoView({ block: 'center' }); el.classList.add('jobs-focus'); w.till ||= Date.now() + SHOWN_MS; return; }
  const focusId = w.id, open = ARCHIVE_OPEN, job = await (w.asked ||= sayIfGone(focusId, jobs));   // (asked once; a list that is drawn anew meanwhile waits for the same answer)
  if (job && job.archived && !open && wanted() === w && root.isConnected) { ARCHIVE_OPEN = true; again?.(); }
}
/** BATCH "Mark all seen" (2.369.121, owner: 批量已读): ONE request for every
 *  ackable id (a terminal one-shot not yet seen); the server acknowledges them
 *  all with one save + one broadcast, so the badge and every open panel repaint
 *  once. Never sent for an empty list. */
function seenAllButton(ids, refresh, { compact = false } = {}) {
  if (!ids || !ids.length) return null;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'jobs-btn jobs-seen-all';
  b.textContent = compact ? `✓ ${ids.length}` : `✓ ${t('Mark all seen')} (${ids.length})`;
  b.title = t('Acknowledge every finished job here that you have not looked at yet — the red count drops, nothing is deleted');
  b.onclick = async (ev) => {
    ev.stopPropagation();
    b.disabled = true;
    const r = await fetchJson('/api/jobs/seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) });
    if (!r || r.error) showToast(t('Could not mark them seen') + (r?.error ? `: ${r.error}` : ''), { type: 'error' });
    refresh?.();
  };
  return b;
}
/** persist ONE toggle (a family group OR a whole session — both carry key +
 *  expanded): the map is pruned to the keys that still exist, so a fold can
 *  never outlive its group/session and grow user state without bound */
function setFold(g, layout) {
  WANTED = null; OPENED.delete(g.key); FOLDS = pruneFolds({ ...(KEPT || FOLDS || {}), [g.key]: !g.expanded }, layout); layOpened();
  if (!FOLDS_READ) return;   // B-225b R4: the map was never read (a held list) — this fold is the view's only, never written WHOLE over the hub's
  fetch('/api/user-state', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jobsPanelFolds: KEPT }) }).catch(() => {});
}
/** conversation id / webui id → the sidebar's own display name for the session */
function sessionNameMap(app) {
  const out = {};
  const sb = app.sidebar;
  for (const s of (sb && sb._allSessions) || []) {
    let custom = null; try { custom = sb.getCustomName ? sb.getCustomName(s) : null; } catch { custom = null; }
    const cwdFolder = s.cwd ? String(s.cwd).replace(/\/+$/, '').split('/').pop() : '';
    const name = custom || s.name || s.webuiName || cwdFolder || '';
    if (!name) continue;
    if (s.backendSessionId && !s.early?.fork) out[s.backendSessionId] = name;   // row B-34bd: a waiting fork shows its source's id
    if (s.webuiId) out[s.webuiId] = name;
  }
  return out;
}
/** the summary line (rule 2): running · N failed · M seen · K awaiting you · H held */
function summaryText(counts, held) {
  const parts = [`${counts.running} ${t('running')}`];
  if (counts.failed) parts.push(`${counts.failed} ${t('failed')}` + (counts.ackedFailed ? ` · ${counts.ackedFailed} ${t('seen')}` : ''));
  if (counts.awaiting) parts.push(`${counts.awaiting} ${t('awaiting you')}`);
  if (held && held.total) parts.push(`${held.total} ${t('held')}`);
  return parts.join(' · ');
}

/** Focus the sidebar-native jobs panel (optionally on one job). Returns false
 *  when there is no rail (mobile / activityRail off) so callers fall back to
 *  the window. NOTE _railGo collapses on re-click of the active tab — the
 *  already-active case draws the panel anew instead, in place. */
export function focusJobsPanel(app, jobId) {
  const sb = app.sidebar;
  if (!sb?._railEl || !sb.listEl) return false;
  want(jobId);
  if (sb._activeTab !== 'jobs') sb._railShow('jobs');   // the rail's one show door (never the re-click's collapse; a collapsed sidebar opens)
  else {
    if (!sb.isOpen) sb.toggle(true);
    const p = sb.listEl.querySelector('.rail-panel-jobs');
    if (p?._jobsRedraw) p._jobsRedraw(); else { p?.remove(); sb._renderRailPanel(); }   // drawn anew in the panel that stands: the box a person is at is not taken away (r18451)
  }
  return true;
}

/** row B-dffb: a For-you notice can outlive its job (an agent removed it). A press that came from one, over a list without it, asks
 *  the hub for that ONE job and says «not found» where the hub knows none (an archived job, or a schedule's run, is answered) → the job, or null */
async function sayIfGone(id, jobs) {
  if (jobs.some((j) => j.id === id)) return null;
  const a = await fetchJson(`/api/jobs/${id}`);
  if (a?.error === 'no such job') showToast(t('Job not found'));
  return a?.job || null;
}

function stateLine(j) {
  const run = j.run || {};
  const bits = [valueWord('job-state', j.state, t)];
  if (run.diskWait && !run.endedAt) bits.push(t('waiting for the disk'));   // 主开发 r10007: no running time before the spawn
  else if (run.ranFrom && !run.endedAt) bits.push(durationMark(Date.now() - run.ranFrom));   // r10129 (R6): the run's clock, the server's one rule (ranFrom) — no spawn, no time
  else if (run.endedAt) bits.push(markAgo(run.endedAt));
  if (run.exit !== null && run.exit !== undefined) bits.push(t('exit code {n}', { n: run.exit }));
  if (j.nextFireAt) bits.push(t('next') + ' ~' + durationMark(j.nextFireAt - Date.now()));
  if (j.timePassed && !['done', 'missed'].includes(j.state)) bits.push(t('its time has passed'));   // B-f576: why no Resume stands on it
  const memEnd = memoryEndWords(j, t); // lane jobs-memory-bound: an end by the bound (or the park it led to) is named
  if (memEnd) bits.push(memEnd);
  const left = runLeftWords(run, t, (ms) => stampAt(ms)); // round 5: what the job left running — stopped (a task's), kept (a service's)
  if (left) bits.push(left);
  const reach = runReachWords(run, t);   // B-1217: what its stop could not look at
  if (reach) bits.push(reach);
  return bits.join(' · ');
}

async function jobAction(app, j, act, refresh) {
  if (act === 'panel') return openInteractWindow(app, j.id); // redirects to the rail panel when it exists
  if (act === 'rm' && !(await showConfirmDialog({ title: t('Remove job'), message: t('Remove {name} and its run history?', { name: isCleared(j) ? clearedText() : j.name }), confirmText: t('Remove'), danger: true }))) return; // a cleared job's name is the sentence in this device's words (lane-redact verify r5 — the belt)
  const r = await fetchJson(`/api/jobs/${j.id}/${act}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  if (act === 'rm' && r?.logsPending) showToast(t('Removed. Its log files are still being deleted in the background.')); // lane job-logs-sweep: the record is gone; the remover finishes off the main thread (never beside an error)
  if (act === 'rm' && r?.logsKept === 'running') showToast(t('Removed. One of its runs is still running; its log files are deleted 14 days after it ends.')); // round 2: the ✕'s promise is true or not made
  if (act === 'rm' && r?.logsKept === 'unjudgeable') showToast(t('Removed. One of its runs could not be checked; its log files are deleted once VibeSpace can tell it has ended.'));
  if (r?.code === 'hub-is-main') r.error = r.unread ? t('VibeSpace could not tell whether this job holds the running VibeSpace (this machine did not list its processes): it is not stopped here') : t('This job is the running VibeSpace: it is not stopped here');   // 主开发 r13809: «not read» said as itself   // B-2c5c: the job IS this VibeSpace — its stop refused by name, in the reader's language
  if (r?.error && r.code === 'memory-budget' && r.budget) r.error = budgetRefusalPersonWords(r.budget, t);   // B-b14a: the press is attended — who uses what, and the recipe
  if (r?.error && r.code === 'ports_unread' && act === 'rm') r.error = r.stopped ? t("Stopped, not removed: the list of forwards could not be read, so this service's public address could not be taken down yet. Remove it once the list of forwards reads.") : t("Not removed: the list of forwards could not be read, so this service's public address could not be taken down. Stop it now; remove it once the list of forwards reads.");   // r3327: a stopped or archived service: «stop it now» is no step   // r3287: a service's removal while the list of forwards is unread — what to do, in the reader's language
  if (r?.error && r.code === 'no-identity') r.error = t('Not started: this machine does not tell VibeSpace when a program started, and without that VibeSpace could not stop this job safely. Nothing was started — run the job on a machine that does (any Linux machine does).');   // B-8e39 (r11752 M4): what is missing and what the person can do
  if (r?.error && r.code === 'time-passed') r.error = t('Not scheduled again: its time has passed. Make a new one with {button}, or ask its conversation for a new time.', { button: t('New') });   // B-f576
  if (r?.error && r.code === 'not-on-disk') r.error = t('Not started: its run could not be saved first (the storage is slow or failing) — nothing was started. Start it again once the storage answers.');   // by its code (lane lg-store-writes, the moved2 cure 2): a start refused because its run could not be saved first
  // B-0248 step 3 (r1908 (3)): the ✕ of an archived row answers at its landing — its three refusals by code, in the reader's language
  if (act === 'rm' && r?.error && r.code === 'being-removed') r.error = t('Being removed: its removal is not saved yet. It finishes by itself, and the row goes once it is saved.');
  if (act === 'rm' && r?.error && r.code === 'live') r.error = t('This job is in the jobs list now, not the archive: remove it there.');
  if (act === 'rm' && r?.error && r.code === 'not-durable') r.error = t('Not removed yet: the storage has not saved the removal in time. It finishes by itself once the storage answers.');
  // 主开发 r7317 (5): a press on a job whose folder's storage is down — refused at once, in the reader's language, with the storage's door
  if (r?.error && r.code === 'storage_down' && r.storage) {
    const name = r.storage.name || '';
    showToast(storageRefusalText(r.storage, t), { type: 'error', action: { label: t('Show in Remote'), run: () => app._openMountsAt?.(name) } });   // r8170 (10): one sentence, a storage being connected says so
    refresh?.();
    return;
  }
  if (!r?.error && r?.code === 'waiting-disk') showToast(t('Not started yet: waiting for the disk — it starts once, when the storage answers.'));   // 主开发 r10007: the wait told, never a silent «starting»
  { const w = stopWaitsWords(r, j.id, t); if (w) showToast(w); }   // a Stop that waits, or whose signal did not go (row B-1ec1 slice A, 主开发 r14118 S1; r15478) — never a press that looks taken
  if (r?.error) showToast(r.error, { type: 'error' });
  refresh?.();
}
/** THE ROW'S VERBS — one table: the row's buttons and its menu (right-click / long-press) draw the same acts (lane
 *  ui-controls-and-bugs, the walk's jobs-14: the menu offered only «Clear content…» beside a row with Stop / Start / ✕).
 *  → [{ act, label (the words), glyph (the compact button), cls }] */
export function rowVerbs(j) {
  const out = [];
  if (j.pendingPanel) out.push({ act: 'panel', label: t('Open panel'), glyph: '⚑', cls: 'jobs-btn-warn' });
  if (['up', 'starting', 'awaiting-user', 'waiting'].includes(j.state) || (j.kind === 'cron' && j.desiredUp && j.state === 'scheduled')) out.push({ act: 'stop', label: t('Stop'), glyph: '■', cls: '' });
  // B-f576: a one-time schedule whose time is past cannot be started (the engine refuses it): no Resume, and a stopped one can be removed
  // the start verb's WORD says what it does to THIS row (the UI walk's jobs-5: a failed export task and a stopped server both
  // said «启动»): a task that ran is run again, a cron that is off resumes, a service starts — the same act
  const startWord = j.kind === 'cron' && !j.desiredUp ? t('Resume') : j.kind === 'task' && ['failed', 'missed'].includes(j.state) ? t('Run again') : t('Start');
  if (!j.timePassed && (['down', 'failed', 'missed'].includes(j.state) || (j.kind === 'cron' && !j.desiredUp))) out.push({ act: 'start', label: startWord, glyph: '▸', cls: 'jobs-btn-ok' });
  if (['done', 'interrupted', 'failed', 'missed'].includes(j.state) || (j.timePassed && j.state === 'down')) out.push({ act: 'rm', label: t('Remove'), glyph: '✕', cls: '' });
  return out;
}
/** THE ROW'S MENU (right-click / long-press): the row's own verbs first (rowVerbs — the same table its buttons draw), then
 *  «Clear content…» (live AND archived rows: the registry and the archive both hold the record). */
export function rowMenuItems(app, j, refresh, { archived = false } = {}) {
  const verbs = archived ? [] : rowVerbs(j).map((v) => ({ label: v.label, action: () => jobAction(app, j, v.act, refresh) }));
  return [...verbs, ...(verbs.length ? [{ separator: true }] : []), { label: t('Clear content…'), action: () => { clearRecords([{ kind: 'job', id: j.id, at: j.createdAt, words: isCleared(j) ? clearedText() : j.name }]).then((r) => { if (r && r.ok) refresh?.(); }); } }];
}
function actionButtons(app, j, refresh, { compact } = {}) {
  const mk = (face, act, cls = '', word = '') => {
    const b = document.createElement('button');
    b.className = 'jobs-btn ' + cls;
    b.textContent = face;
    // a glyph face (the rail's compact row, the window's ✕) says its verb's word — the same word the window draws
    if (word && word !== face) { b.title = word; b.setAttribute('aria-label', word); }
    b.onclick = (ev) => { ev.stopPropagation(); jobAction(app, j, act, refresh); };
    return b;
  };
  // the compact rail row keeps no ✕ (its menu has Remove); the window's ✕ stays a glyph
  return rowVerbs(j).filter((v) => !(compact && v.act === 'rm')).map((v) => mk(compact || v.act === 'rm' ? v.glyph : v.label, v.act, v.cls, v.label));
}

/** shared list renderer — the window (rich) and the rail panel (compact).
 *  TRIAGE (design §13): the Tasks section folds by owner session → name
 *  family (renderTaskSection); Services and Cron keep their flat rows. */
/** 主开发 r16091: how many archived one-shots the hub says — a number, or null: NOT KNOWN (its archive not read yet, or held). null is never
 *  taken for nought: the Archived row stands without a figure, and the list is not called empty */
const archivedOf = (r) => (r.archivedCount === null ? null : r.archivedCount || 0);

function renderList(app, root, jobs, { compact, refresh, archivedCount = 0, held = null }) {
  const sections = [['service', t('Services'), KIND_ICON.service], ['task', t('Tasks'), KIND_ICON.task], ['cron', t('Cron'), KIND_ICON.cron]];
  for (const [kind, label, icon] of sections) {
    const list = jobs.filter((j) => j.kind === kind);
    const hasArchive = kind === 'task' && archivedCount !== 0;   // null: not known — its row stands
    if (compact && !list.length && !hasArchive) continue;
    const h = document.createElement('div');
    h.className = 'jobs-sec-head'; h.dataset.kind = kind;
    h.innerHTML = icon; // static SVG constant, not user data
    const hl = document.createElement('span'); hl.textContent = ` ${label}`;
    const hc = document.createElement('span'); hc.className = 'jobs-sec-count';
    const up = list.filter((j) => ['up', 'starting', 'scheduled', 'awaiting-user'].includes(j.state)).length;
    hc.textContent = list.length ? `${up}/${list.length}` : '0';
    h.append(hl, hc);
    root.appendChild(h);
    if (!list.length && !hasArchive) { const e = document.createElement('div'); e.className = 'jobs-empty'; e.textContent = t('none'); root.appendChild(e); continue; }
    if (kind === 'task') { renderTaskSection(app, root, list, { compact, refresh, archivedCount, held }); continue; }
    for (const j of list) renderCard(app, root, j, { compact, refresh, held });
  }
}

/** The Tasks section (rule 3): owner session → name family → rows. A group
 *  row is a BUTTON (keyboard-reachable, aria-expanded); expanded by default
 *  when it holds a running job, an awaiting-user job or an UNACKNOWLEDGED
 *  failure, else collapsed; the user's persisted folds apply AFTER that.
 *  Inside an expanded group the rows keep today's renderer (renderCard). */
function renderTaskSection(app, root, list, { compact, refresh, archivedCount, held = null }) {
  const layout = foldTasks(list, { expanded: FOLDS || {}, sessionNames: sessionNameMap(app) });
  for (const sess of layout.sessions) {
    // SESSION HEADER = a fold button (2.369.121, owner: 按会话折叠 + 批量已读):
    // chevron · name · ×count · attention chips · "Mark all seen" · age.
    const sh = document.createElement('button');
    sh.type = 'button';
    sh.className = 'jobs-sess-head' + (sess.expanded ? ' jobs-sess-open' : '') + (sess.failedUnacked ? ' jobs-sess-attn' : '');
    sh.setAttribute('aria-expanded', sess.expanded ? 'true' : 'false');
    sh.dataset.session = sess.key;
    const schev = document.createElement('span'); schev.className = 'jobs-group-chev'; schev.textContent = sess.expanded ? '▾' : '▸';
    const sname = document.createElement('span'); sname.className = 'jobs-sess-name' + (sess.label.kind === 'short' ? ' jobs-sess-gone' : ''); sname.textContent = sess.label.kind === 'manual' ? t('created by you') : sess.label.kind === 'short' ? goneWords(sess) : sess.label.text; // closure F14: short words + what tells two apart (its last activity), wrapped, never cut
    if (sess.label.kind === 'short') sh.title = t('session {id} (no longer listed)', { id: sess.label.text });
    const scnt = document.createElement('span'); scnt.className = 'jobs-group-count'; scnt.textContent = `×${sess.count}`;
    sh.append(schev, sname, scnt);
    const schip = (cls, text) => { const s = document.createElement('span'); s.className = 'jobs-group-chip ' + cls; s.textContent = text; sh.appendChild(s); };
    if (sess.running) schip('jobs-group-run', `${sess.running} ${t('running')}`);
    if (sess.awaiting) schip('jobs-group-ask', `${sess.awaiting} ${t('awaiting you')}`);
    if (sess.failedUnacked) schip('jobs-group-bad', `${sess.failedUnacked} ${t('failed')}`);
    const ssp = document.createElement('span'); ssp.style.flex = '1';
    sh.appendChild(ssp);
    const seenBtn = seenAllButton(sess.ackable, refresh, { compact });
    if (seenBtn) sh.appendChild(seenBtn);
    const sage = document.createElement('span'); sage.className = 'jobs-group-age'; sage.textContent = sess.latestAt ? markAgo(sess.latestAt) : '';
    sh.appendChild(sage);
    sh.onclick = () => { setFold(sess, layout); refresh?.(); };
    root.appendChild(sh);
    if (!sess.expanded) continue;
    for (const g of sess.groups) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jobs-group' + (g.expanded ? ' jobs-group-open' : '') + (g.failedUnacked ? ' jobs-group-attn' : '');
      btn.setAttribute('aria-expanded', g.expanded ? 'true' : 'false');
      btn.dataset.group = g.key;
      const chev = document.createElement('span'); chev.className = 'jobs-group-chev'; chev.textContent = g.expanded ? '▾' : '▸';
      const fam = document.createElement('span'); fam.className = 'jobs-group-name' + (g.family === CLEARED_TEXT ? ' rc-cleared' : ''); fam.textContent = g.family === CLEARED_TEXT ? clearedText() : g.family;
      const cnt = document.createElement('span'); cnt.className = 'jobs-group-count'; cnt.textContent = `×${g.count}`;
      btn.append(chev, fam, cnt);
      const chip = (cls, text) => { const s = document.createElement('span'); s.className = 'jobs-group-chip ' + cls; s.textContent = text; btn.appendChild(s); };
      if (g.running) chip('jobs-group-run', `${g.running} ${t('running')}`);
      if (g.awaiting) chip('jobs-group-ask', `${g.awaiting} ${t('awaiting you')}`);
      if (g.failedUnacked) chip('jobs-group-bad', `${g.failedUnacked} ${t('failed')}`);
      if (g.failedAcked) chip('jobs-group-seen', `${g.failedAcked} ${t('seen')}`);
      const sp = document.createElement('span'); sp.style.flex = '1';
      const age = document.createElement('span'); age.className = 'jobs-group-age'; age.textContent = g.latestAt ? markAgo(g.latestAt) : '';
      btn.append(sp, age);
      btn.onclick = () => { setFold(g, layout); refresh?.(); };
      root.appendChild(btn);
      if (g.expanded) for (const j of g.jobs) renderCard(app, root, j, { compact, refresh, held });
    }
  }
  if (archivedCount !== 0) renderArchivedRow(app, root, archivedCount, { compact, refresh });
}

/** "Archived · N" at the foot of Tasks (rule 5; "Archived" alone while N is null, not known — r16091): NO fetch until clicked; an
 *  archived row keeps ✕ only, which deletes it for good behind the usual
 *  confirm dialog. */
function renderArchivedRow(app, root, n, { compact, refresh }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'jobs-group jobs-archived-toggle' + (ARCHIVE_OPEN ? ' jobs-group-open' : '');
  btn.setAttribute('aria-expanded', ARCHIVE_OPEN ? 'true' : 'false');
  const chev = document.createElement('span'); chev.className = 'jobs-group-chev'; chev.textContent = ARCHIVE_OPEN ? '▾' : '▸';
  const lab = document.createElement('span'); lab.className = 'jobs-group-name'; lab.textContent = n === null ? t('Archived') : `${t('Archived')} · ${n}`;
  btn.append(chev, lab);
  btn.onclick = () => { turnArchive(); refresh?.(); };
  root.appendChild(btn);
  if (!ARCHIVE_OPEN) return;
  const box = document.createElement('div'); box.className = 'jobs-archived-list';
  root.appendChild(box);
  fetchJson('/api/jobs?archived=1').then((r) => {
    if (!box.isConnected) return;
    if (!answered(r)) return sayRed(box, listErrorText(r));   // row B-1ec1 slice C: a held archive in the person's words
    const rows = r.jobs || [];
    for (const j of rows) renderCard(app, box, j, { compact, refresh, archived: true });
    if (!rows.length) { const e = document.createElement('div'); e.className = 'jobs-empty'; e.textContent = t('none'); box.appendChild(e); }
    showWanted(box, rows);
  });
}

/** ONE card — the renderer every row shares. An ARCHIVED row keeps ✕ only. */
/** closure F14: a gone conversation's group header — «已结束的对话 · 11/13 14:02» (its last job's time tells two apart); the id is the tooltip. */
function goneWords(sess) {
  let when = '';
  try { when = sess.latestAt ? stampAt(sess.latestAt) : ''; } catch { when = ''; } // closure 2 (item 4): ui-language's ONE time formatter (page-time.js)
  return when ? t('Ended conversation · {when}', { when }) : t('Ended conversation');
}

function renderCard(app, root, j, { compact, refresh, archived = false, held = null }) {
  const el = document.createElement('div');
  el.className = 'jobs-card jobs-sev-' + (SEV[j.state] || 'idle') + (archived ? ' jobs-card-archived' : '');
  const l1 = document.createElement('div'); l1.className = 'jobs-card-l1';
  const dot = document.createElement('span'); dot.className = 'jobs-dot'; dot.textContent = GLYPH[j.state] || '·';
  const name = document.createElement('span'); name.className = 'jobs-name' + (isCleared(j) ? ' rc-cleared' : ''); name.textContent = isCleared(j) ? clearedText() : j.name;
  const st = document.createElement('span'); st.className = 'jobs-state'; st.textContent = stateLine(j) + (archived ? ` · ${t('archived')}` : '');
  // lane ui-phone-and-fit M2 (the walk: «dev- / server», «failed / · 4d / 前 · / exit=1» in the rail): the line is THE RAIL ROW —
  // the name and its state read whole, the buttons keep theirs (and drop to the next line when the column is narrow)
  railRow({ row: l1, lead: dot, main: [name, st], controls: archived ? [rmButton(app, j, refresh)] : actionButtons(app, j, refresh, { compact }) });
  el.appendChild(l1);
  // a FAILED row says why (rule 4): the exit code rides stateLine, the last
  // non-empty log line is the actionable fact — shown in the compact rail too
  const ended = ['failed', 'missed', 'interrupted'].includes(j.state) && !!j.run;
  const lastLine = ended && j.run.lastLine ? j.run.lastLine : ended && j.run.lastLineNot ? t('Its last line could not be read') : '';   // 主开发 r11030 (1): not read is never an empty row
  // B-2c5c (r1263): a job whose main is (or was) VibeSpace itself says so on its card, compact too — a service no longer wanted up
  // because a restart would start a second VibeSpace, and (4c) a VibeSpace running under this job's memory bound (it ends WITH its
  // conversations when it passes the bound)
  const hubNote = j.hubMainDown && j.state === 'down' && !j.desiredUp ? (compact ? t('Not restarted: it ran VibeSpace itself.') : t('Not restarted by itself: its main process was VibeSpace itself, and a restart would start a second one. Start it again if you mean to.'))
    : j.runsHub && /^\d/.test(memoryChip(j, t) || '') ? hubBoundNote(j, t, compact) : '';   // r1610: the compact rail takes a short form; r4564: true to the run's rung (jobs-layout hubBoundNote)
  const pubNote = publishBlockedNote(j, t);   // r3228: a publish the Ports list refused — said on the card
  // r5305's should (lane bl-proposals): a run whose process record was found TORN keeps its mark on the card while it is live (the
  // event that said it scrolls away; this does not), compact too
  const tornNote = j.run && j.run.tornRecord ? (compact ? t('Its process record is torn: Stop it to end that run') : t('Its process record is torn: VibeSpace cannot tell whether that run still runs — Stop it to end that run')) : '';
  const owedNote = termOwedNote(j, t, compact);   // 主开发 r15478: a stop whose signal did not go, said for as long as it stands
  if (!compact || j.progress || lastLine || hubNote || pubNote || tornNote || owedNote) {
    const l2 = document.createElement('div'); l2.className = 'jobs-card-l2';
    if (lastLine) { const ll = document.createElement('span'); ll.className = 'jobs-lastline'; ll.textContent = lastLine; ll.title = j.run.lastLine ? lastLine : String(j.run.lastLineNot || lastLine); l2.appendChild(ll); }
    if (hubNote) { const hn = document.createElement('span'); hn.className = 'jobs-note'; hn.textContent = hubNote; l2.appendChild(hn); }
    if (pubNote) { const pn = document.createElement('span'); pn.className = 'jobs-note'; pn.textContent = pubNote; l2.appendChild(pn); }
    if (tornNote) { const tn = document.createElement('span'); tn.className = 'jobs-note'; tn.textContent = tornNote; l2.appendChild(tn); }
    if (owedNote) { const on = document.createElement('span'); on.className = 'jobs-note'; on.textContent = owedNote; l2.appendChild(on); }
    if (j.progress) { const pg = document.createElement('span'); pg.className = 'jobs-chip jobs-chip-prog'; pg.textContent = j.progress; l2.appendChild(pg); }
    if (j.runsCount > 1) { const rc = document.createElement('span'); rc.className = 'jobs-chip'; rc.textContent = '×' + j.runsCount; l2.appendChild(rc); }
    for (const p of j.ports || []) { const c = document.createElement('span'); c.className = 'jobs-chip'; c.textContent = ':' + p; l2.appendChild(c); }
    // lane jobs-memory-bound: the bound and the rung that holds it — «4 GB · cgroup» / «4 GB · rlimit» / «unbounded — …»
    const memText = !compact && j.kind !== 'cron' ? memoryChip(j, t) : '';
    if (memText) { const mc = document.createElement('span'); mc.className = 'jobs-chip jobs-chip-mem' + (/^\d/.test(memText) ? '' : ' jobs-chip-mem-none'); mc.textContent = memText; mc.title = [j.memoryBound?.why || '', budgetWords(j, t)].filter(Boolean).join(' · '); l2.appendChild(mc); }   // B-b14a: the budget's fact on the chip's title
    if (j.publishedUrl) { const u = document.createElement('button'); u.className = 'jobs-chip jobs-chip-url'; u.textContent = '↗ ' + j.publishedUrl.replace(/^https?:\/\//, ''); u.onclick = (ev) => { ev.stopPropagation(); app.openBrowser?.(j.publishedUrl) || window.open(j.publishedUrl); }; l2.appendChild(u); }
    for (const g of (j.owner?.groups || []).slice(0, 2)) { const c = document.createElement('span'); c.className = 'jobs-chip jobs-chip-grp'; c.textContent = nameOrGone('group', g, ((app.sidebar && app.sidebar._tasks) || []).find((x) => x && x.id === g)?.title); c.title = g; l2.appendChild(c); }
    if (!compact && j.context?.payload) { const cx = document.createElement('span'); cx.className = 'jobs-ctx'; cx.textContent = j.context.payload.split('\n')[0].slice(0, 90); l2.appendChild(cx); }
    if (l2.childNodes.length) el.appendChild(l2);
  }
  const vx = vaultLine(app, j, { compact });   // lane vault-job-approval: what it uses from the vault, and — waiting — the door that ends the wait
  if (vx) el.appendChild(vx);
  // one interaction everywhere (owner verdict 2.357.0: a click that
  // spawned a WINDOW from the sidebar was jarring): expand inline, in
  // the rail panel and the fallback window alike
  el.dataset.job = j.id; el.dataset.clear = clearOf(j);
  // the row's menu (right-click / long-press): Clear content… — live AND archived rows (the registry and
  // the archive both hold the record); the one confirm dialog, then the jobs-updated broadcast repaints
  el.oncontextmenu = (ev) => {
    // offered on a cleared job too: a job that ran again after a clear has new words (its runs' last lines)
    ev.preventDefault(); ev.stopPropagation();
    showContextMenu(ev.clientX, ev.clientY, rowMenuItems(app, j, refresh, { archived }));
  };
  el.onclick = () => {
    WANTED = null;   // the person goes on: nothing scrolls back to what was asked for before
    if (el.classList.contains('jobs-open')) { EXPANDED.delete(j.id); BOUNDS.delete(j.id); el.classList.remove('jobs-open'); el.querySelector('.jobs-detail')?.remove(); }
    else { EXPANDED.add(j.id); expandDetail(app, el, j, refresh); }
  };
  root.appendChild(el);
  if (EXPANDED.has(j.id) && j.id !== held) expandDetail(app, el, j, refresh);
}
/** lane vault-job-approval (design-vault-service-secret L2): a job's vault values on its card — «Uses from the vault: <the
 *  entries' Vault names>» (the person's list carries them: `vaultUses`; never the reference alone) — and, while it WAITS, what
 *  for and the ONE door that ends the wait, in the viewer's language (the hub's `waitWords` are the agent's sentence, never
 *  drawn here): the vault locked ⇒ «waiting for the vault to be unlocked» + Unlock…; an approval ⇒ «waiting for your
 *  approval» + Open For you (its card is there). → the row | null */
function vaultLine(app, j, { compact = false } = {}) {
  const uses = Array.isArray(j.vaultUses) ? j.vaultUses.filter((x) => x && typeof x === 'object') : [];
  const waits = j.state === 'waiting' && (j.waitFor === 'vault' || j.waitFor === 'approval') ? j.waitFor : null;
  if (!waits && !uses.length) return null;
  const row = document.createElement('div'); row.className = 'jobs-card-vault';
  if (uses.length) {   // the rail's compact card too (the pictures: the rail is where a person sees their jobs) — the chips wrap
    const head = document.createElement('span'); head.className = 'jobs-vault-head'; head.textContent = t('Uses from the vault:');
    row.appendChild(head);
    for (const x of uses) {
      const u = document.createElement('span'); u.className = 'jobs-chip jobs-chip-vault';
      const label = String(x.label || x.name || '');
      u.textContent = label; u.title = `${String(x.name || '')} ← ${String(x.ref || '')}`;
      row.appendChild(u);
    }
    // THE JOB CARD'S ✕ (stage L3's F1, 主开发 r2528 (d)): ONE, after its secrets — it takes back ALL of the job's approvals and stops it
    // (one secret's own ✕ is on its Vault row); a schedule's run: its schedule's card has it
    if (uses.some((x) => x.approved === true && typeof x.id === 'string') && !j.cronParent) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'jobs-vault-x'; b.textContent = '✕';
      b.title = t('Take back all its secrets — the job stops now'); b.setAttribute('aria-label', b.title);
      const id = String(j.id), name = isCleared(j) ? clearedText() : String(j.name || j.id);
      b.onclick = (ev) => { ev.stopPropagation(); takeBackJob(null, id, name, null); };
      row.appendChild(b);
    }
  }
  if (waits) {
    const w = document.createElement('span'); w.className = 'jobs-vault-wait';
    w.textContent = waits === 'vault' ? t('waiting for the vault to be unlocked') : t('waiting for your approval — its card is in For you');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'jobs-btn jobs-vault-door';
    b.textContent = waits === 'vault' ? t('Unlock…') : t('Open For you');
    const card = (uses.find((x) => typeof x.card === 'string' && x.card) || {}).card;   // THE card (主开发 r850 item 4: «Open For you» opens the job's own item, never the whole tray)
    b.onclick = (ev) => { ev.stopPropagation(); if (waits === 'vault') showUnlock({ opener: 'person' }); else if (app && typeof app.openInbox === 'function') app.openInbox(card ? { itemId: card } : {}); };
    row.append(w, b);
  }
  return row;
}
function rmButton(app, j, refresh) { const b = document.createElement('button'); b.className = 'jobs-btn'; b.textContent = '✕'; b.onclick = (ev) => { ev.stopPropagation(); jobAction(app, j, 'rm', refresh); }; return b; }

/** the wake grant door's refusals in the page's words, by code (the hub's are English) — null: its own words stand */
function grantRefusalWords(r) {
  if (r && r.code === 'not_now' && r.behind) return t('Not made: the storage has not taken the last change of the jobs yet, so this change was not tried — nothing was changed. Ask again once it answers.');   // nothing was tried
  if (r && r.code === 'not_now') return t('Not saved in time: the storage did not answer, so the change was put back. If the storage takes it late, this row shows what holds after the next read. Ask again once it answers.');   // tried, not landed in time, put back — the storage may still take it late
  if (r && r.code === 'busy') return t('Not saved: an earlier change of this is still waiting for the storage — this one was not made. Ask again once that one answers.');
  return (r && r.error) || null;
}

async function expandDetail(app, el, j, refresh) {
  el.classList.add('jobs-open');
  // the user OPENED the row (triage §13 rule 1c): a terminal one-shot is now
  // acknowledged; the server's broadcast repaints the badge and the group
  if (j.kind === 'task' && !j.archived && ['failed', 'missed', 'unverified', 'interrupted', 'done'].includes(j.state)) fetchJson(`/api/jobs/${j.id}/seen`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const d = document.createElement('div');
  d.className = 'jobs-detail';
  d.onclick = (e) => e.stopPropagation();
  el.appendChild(d);
  const r = await fetchJson(`/api/jobs/${j.id}?tail=60`);
  const job = r?.job; if (!job) { if (!saidJobNotKnown(d, r)) sayRed(d, t('Job not found')); return; }   // r16091, r16110: a held archive, or a job that is gone, says so in the open card
  // pending interaction answers INLINE (2.357.0 — no more hunting for a
  // separate window); a jobs-updated broadcast rebuilds the panel, so a
  // one-shot form render here is always fresh
  if (job.interaction?.pending) {
    const fw = document.createElement('div'); fw.className = 'jobs-inline-panel';
    d.appendChild(fw);
    renderPanelBlocks(app, fw, job.id, job.interaction.pending, { cleared: clearOf(job), onAnswered: refresh });
  }
  const meta = document.createElement('div'); meta.className = 'jobs-meta';
  meta.textContent = `${job.id} · ${t('created')} ${stampAt(job.createdAt)} · ${(job.owner?.groups || []).join(', ') || t('no group')}`;
  d.appendChild(meta);
  if (job.context?.payload) { const c = document.createElement('pre'); c.className = 'jobs-payload'; c.textContent = job.context.payload; d.appendChild(c); }
  const acc = document.createElement('div'); acc.className = 'jobs-access';
  for (const dim of ['view', 'control']) {
    const lbl = document.createElement('span'); lbl.textContent = t(dim === 'view' ? 'view' : 'control') + ':';
    const sel = document.createElement('select'); sel.className = 'toolbar-select';
    for (const v of ['session', 'group', 'all']) { const o = document.createElement('option'); o.value = v; o.textContent = valueWord('job-access', v, t); if ((job.access || {})[dim] === v) o.selected = true; sel.appendChild(o); }
    sel.onchange = async () => { const r2 = await fetchJson(`/api/jobs/${j.id}/access`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [dim]: sel.value }) }); if (r2?.error) showToast(r2.error, { type: 'error' }); };
    acc.append(lbl, sel);
  }
  const lock = document.createElement('button'); lock.className = 'jobs-btn';
  const setL = () => { lock.textContent = (job.access?.lockedBy === 'user' ? '🔒 ' : '🔓 ') + t(job.access?.lockedBy === 'user' ? 'locked by you' : 'agents may change'); };
  setL();
  lock.onclick = async () => { const r2 = await fetchJson(`/api/jobs/${j.id}/access`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lock: job.access?.lockedBy !== 'user' }) }); if (!r2?.error) { job.access = r2.access; setL(); } };
  acc.appendChild(lock);
  // "Clear content…" (verify r2: the verb had no visible door, only the card's right-click) — the
  // one confirm dialog; the jobs-updated broadcast repaints. Offered on a cleared job too: a job
  // that ran again after a clear has new words (its runs' last lines)
  const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'jobs-btn jobs-clear';
  clr.textContent = t('Clear content…');
  clr.onclick = (ev) => { ev.stopPropagation(); clearRecords([{ kind: 'job', id: j.id, at: j.createdAt, words: isCleared(j) ? clearedText() : j.name }]).then((r) => { if (r && r.ok) refresh?.(); }); };
  acc.appendChild(clr);
  d.appendChild(acc);
  // lane jobs-memory-bound: THE BOUND, editable where the job is — a size (8G · 512M · a number of MB), empty = back to the
  // default (your setting, else the cluster's, else 4 GB), 0 = unbounded; it applies from the job's next run
  const memRow = document.createElement('div'); memRow.className = 'jobs-access jobs-memory';
  const memLbl = document.createElement('span'); memLbl.textContent = t('Memory bound') + ':';
  const memIn = document.createElement('input'); memIn.className = 'jobs-memory-input'; memIn.size = 8;
  memIn.value = BOUNDS.has(job.id) ? BOUNDS.get(job.id) : memoryFieldValue(job); // the STORED bound exactly — never a rounded one Set would write back, never the effective one
  memIn.oninput = () => { if (memIn.value === memoryFieldValue(job)) BOUNDS.delete(job.id); else BOUNDS.set(job.id, memIn.value); };   // typed back to what is stored: nothing of the person's is left in it
  memIn.placeholder = (job.memoryAskedMb ?? job.memoryMb) ? memoryWords(job.memoryAskedMb ?? job.memoryMb) : t('unbounded'); // what an empty field asks: the ladder's
  const bound = el._told = (now) => { if (!now.head) Object.assign(job, { memoryMb: now.memoryMb, memoryAskedMb: now.memoryAskedMb, memorySource: now.memorySource }); };   // what a landed Set answers, or a later list says while this card stays under the hand: Set compares with that
  const memSet = document.createElement('button'); memSet.className = 'jobs-btn'; memSet.textContent = t('Set');
  const memFact = document.createElement('span'); memFact.className = 'jobs-memory-fact';
  memFact.textContent = `${memorySourceWords(job, t)}${job.memoryBound ? ' · ' + (memoryChip(job, t) || '') : ''} · ${t('from its next run')}`;
  memSet.onclick = async () => {
    const typed = memIn.value, value = memorySetValue(job, typed);
    if (value === null) { BOUNDS.delete(job.id); showToast(t('Memory bound: {size}', { size: job.memoryMb ? memoryWords(job.memoryMb) : t('unbounded') })); return; } // unchanged: nothing is written
    const r2 = await fetchJson(`/api/jobs/${j.id}/memory`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value }) });
    const no = noAnswer(r2); if (no) showToast(no, { type: 'error' }); else { bound(r2); if (memIn.isConnected && memIn.value !== typed) memIn.oninput(); else if (BOUNDS.get(job.id) === typed) BOUNDS.delete(job.id); showToast(t('Memory bound: {size}', { size: r2.memoryMb ? memoryWords(r2.memoryMb) : t('unbounded') }) + (r2.memoryCap?.limitMb ? ' · ' + memoryCapWords(r2.memoryCap, t) : '')); refresh?.(); } // the effective bound, and the limit that lowered the asked one
  };
  // round 4: beside the stored value, read-only — the bound the next run gets and the limit that lowers it («effective 6 GB ·
  // the instance’s limit 8 GB»)
  const memEff = document.createElement('span'); memEff.className = 'jobs-memory-fact';
  memEff.textContent = memoryEffectiveWords(job, t);
  // B-d73c: the heap the job's Node gets — 75% of a bound the job names, its own NODE_OPTIONS' heap, or Node's own default (said)
  const memHeap = document.createElement('span'); memHeap.className = 'jobs-memory-fact jobs-memory-heap';
  memHeap.textContent = nodeHeapWords(job, t);
  // B-b14a: the instance's budget for running jobs — where the person decides this job's bound
  const memBudget = document.createElement('span'); memBudget.className = 'jobs-memory-fact jobs-memory-budget';
  memBudget.textContent = budgetWords(job, t);
  memRow.append(memLbl, memIn, memSet, memFact, memEff, memHeap, memBudget);
  d.appendChild(memRow);
  // the manager design's piece 7: THE PERSON'S GRANT — this job or schedule may resume its conversation after that conversation
  // was ended on purpose (default no; said once here and it holds). Written through the person's own door (a press on this
  // page — an agent's token is refused by name); a cron's runs ride their parent's, so only the parent's row offers it.
  if (!job.cronParent && job.owner?.createdBy !== 'user') {
    const gr = document.createElement('label'); gr.className = 'jobs-access jobs-wake-grant';
    const gcb = document.createElement('input'); gcb.type = 'checkbox'; gcb.checked = job.wakesEndedOwner === true;
    const gl = document.createElement('span'); gl.textContent = t('May resume its conversation after that conversation was ended on purpose');
    gcb.onchange = async () => {
      // ONE ACT AT A TIME (主开发 2026-11-20 08:50Z): the tick is not pressable while its own request is out — a second press inside
      // the waiting window would be a second act on the same grant (the hub's door refuses it by name: busy)
      gcb.disabled = true;
      let r2 = null;
      try { r2 = await fetchJson(`/api/jobs/${j.id}/wake-grant`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grant: gcb.checked }) }); } finally { gcb.disabled = false; }
      if (!r2 || r2.error) { showToast(grantRefusalWords(r2) || t('Save failed'), { type: 'error' }); gcb.checked = !gcb.checked; }
    };
    gr.append(gcb, gl);
    const gw = grantByWords(job.wakesEndedOwner === true ? job.wakeGrantBy : null);   // who allowed it, and when
    if (gw) { const gws = document.createElement('span'); gws.className = 'jobs-memory-fact'; gws.textContent = gw; gr.appendChild(gws); }
    d.appendChild(gr);
  }
  // owner auto-notify state (2.344.0): which lane told (or will tell) the
  // owner conversation about this job, and when it last happened
  {
    const nr = document.createElement('div'); nr.className = 'jobs-meta';
    const ln = job.lastNotify;
    const lastTxt = !ln ? t('nothing sent yet')
      : (ln.lane === 'message' || ln.lane === 'channel') && ln.ok ? t('messaged the owner conversation {ago}', { ago: ago(ln.ts) })
      : ln.lane === 'stash' ? t('queued for the owner conversation’s next resume ({ago})', { ago: ago(ln.ts) })
      : ln.lane === 'off' ? t('skipped — auto-notify is off ({source})', { source: ln.source || 'global' })
      : ln.lane === 'suppressed' ? t('suppressed by the rate floor')
      : t('nothing sent yet');
    const ov = job.notify === 'on' ? ' · ' + t('forced ON for this job') : job.notify === 'off' ? ' · ' + t('forced OFF for this job') : '';
    nr.textContent = t('Auto-notify') + ': ' + lastTxt + ov;
    d.appendChild(nr);
  }
  if (job.urgentToday) { const ur = document.createElement('div'); ur.className = 'jobs-meta jobs-urgent'; fillUrgentLine(ur, job.urgentToday); d.appendChild(ur); }   // row B-8c64: what its conversation and that one's jobs called urgent today, and the person's press
  // lane job-notify-user: whether the job ALSO puts a copy in your For you tray (`--notify-user`) — the snapshot's
  // one-reader answer, said as what the flag DOES for this kind (r2: «yes» for a service was false — nothing tells at a
  // service's end, so a service has no such row); beside it, what reaches you whatever the flag — only what the engine
  // does for THAT kind (r3: «Asks, missed times and parks always reach you» was drawn on every kind, but a park exists
  // only for a service, a notify cron never asks, and a missed fire files a notice only for an --at time with catch-up
  // off — the CLI never turns it off, so a missed fire is caught up when the server is back, never a notice)
  {
    const yes = !!job.notifyUser;
    const when = job.kind === 'service' ? null
      : job.kind === 'task' ? (yes ? t('Tells you in For you when it ends: yes') : t('Tells you in For you when it ends: no'))
        : job.actionType === 'notify' ? (yes ? t('Tells you in For you when it fires: yes') : t('Tells you in For you when it fires: no'))
          : (yes ? t('Tells you in For you when each run ends: yes') : t('Tells you in For you when each run ends: no'));
    if (when) { const fu = document.createElement('div'); fu.className = 'jobs-meta jobs-notify-user'; fu.textContent = when; d.appendChild(fu); }
    const missed = job.kind !== 'cron' ? null : job.schedule && job.schedule.at && job.catchUp === 'none' ? t('A missed time reaches you in For you') : t('A missed time is caught up when the server is back — never a notice');
    const always = job.kind === 'task' ? t('Its asks reach you in For you')
      : job.kind === 'service' ? (job.restart === 'never' ? t('Its asks reach you in For you') : t('Its asks and a park reach you in For you'))   // r4: --restart never never parks
        : job.actionType === 'notify' ? missed : t("Each run's asks reach you in For you") + ' · ' + missed;
    const aw = document.createElement('div'); aw.className = 'jobs-meta jobs-notify-always';
    aw.textContent = always;
    d.appendChild(aw);
  }
  // delivery journal (2.361.5, owner ask): every delivery ATTEMPT with lane +
  // outcome — the monitoring view for "did my reminder actually reach anyone".
  if (Array.isArray(job.notifyLog) && job.notifyLog.length) {
    const dl = document.createElement('div'); dl.className = 'jobs-meta';
    dl.textContent = t('Delivery log') + ':';
    d.appendChild(dl);
    for (const e of job.notifyLog.slice(-6).reverse()) {
      const row = document.createElement('div'); row.className = 'jobs-run';
      // lane notify-retry: a PARKED attempt (the agent did not accept it at once — retried at its turn end and on a
      // schedule) and a delivery that came after retries say so in words, never as raw fields
      const retryWords = e.parked ? ' · ' + (e.retries ? t('retrying ({n} so far, {phase}, {busy})', { n: e.retries, phase: e.phase || '?', busy: e.busy === true ? t('agent busy') : e.busy === false ? t('agent idle') : t('turn state unknown') }) : t('parked for retry ({phase}, {busy})', { phase: e.phase || '?', busy: e.busy === true ? t('agent busy') : e.busy === false ? t('agent idle') : t('turn state unknown') })) + (e.nextAt || e.retryAt ? ' · ' + t('next attempt {at}', { at: clockOf(e.nextAt || e.retryAt) }) : '')
        : e.ok && e.retries ? ' · ' + t('after {n} retries', { n: e.retries }) + (e.via && e.via !== 'message' ? ' · ' + (e.via === 'prompt' ? t('rode the next prompt') : t('handed over')) : '') : '';
      row.textContent = `${clockOf(e.ts, { seconds: true })} · ${e.lane}${e.sub ? ' (subscriber)' : ''} · ${e.ok ? '✓' : '✗'}${e.to ? ' → ' + e.to : ''}${e.reason || e.heldWhy ? ' — ' + deliveryReasonWords(e, { t }) : ''}${retryWords}`;
      d.appendChild(row);
    }
  }
  for (const run of (job.runs || []).slice(-6).reverse()) {
    const rr = document.createElement('div'); rr.className = 'jobs-run';
    const left = [runLeftWords(run, t, (ms) => stampAt(ms)), runReachWords(run, t)].filter(Boolean).join(' · '); // round 5: what it left running; B-1217: what its stop could not look at
    rr.textContent = `${stampAt(run.startedAt)} · ${run.endedAt ? (run.ranFrom ? durationMark(run.endedAt - run.ranFrom) : run.unconfirmed ? '—' : t('not started')) : run.diskWait ? t('waiting for the disk') : t('running')} · ${run.exit != null ? t('exit code {n}', { n: run.exit }) : '—'}${run.cause ? ' ' + valueWord('job-cause', run.cause, t) : ''} (${valueWord('job-trigger', run.trigger, t)})${left ? ' · ' + left : ''}`;
    d.appendChild(rr);
  }
  if (job.logTail) { const lt = document.createElement('pre'); lt.className = 'jobs-log'; lt.textContent = job.logTail; d.appendChild(lt); }
  // a cleared job's run log is WITHHELD, and says so (never an empty space that reads "no output")
  else if (job.logWithheld) { const lw = document.createElement('div'); lw.className = 'jobs-meta rc-cleared jobs-log-withheld'; lw.textContent = t('The log is hidden — this job’s content was cleared'); d.appendChild(lw); }
  // 主开发 r11030 (1): a tail that could not be read SAYS so (its cause in the hint) — never an empty space that reads «no output»
  else if (job.logNotRead) { const ln = document.createElement('div'); ln.className = 'jobs-meta jobs-log-notread'; ln.textContent = t('The log could not be read just now — open it again'); ln.title = String(job.logNotRead); d.appendChild(ln); }
}

function openCreateDialog(app, onDone) {
  // one subject: one new job being written
  const { body, dialog, close, raised } = createModalShell({ id: 'job-new-dialog', title: t('New background job'), minWidth: 440, escapeToClose: true, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  const f = {};
  const field = (label, el) => { const w = document.createElement('div'); w.className = 'jobs-form-row'; const l = document.createElement('label'); l.textContent = label; w.append(l, el); body.appendChild(w); return el; };
  const inp = (ph = '') => { const i = document.createElement('input'); i.placeholder = ph; return i; };
  f.name = field(t('Name'), inp('dev-server'));
  f.cmd = field(t('Command'), inp('npm run dev'));
  f.cwd = field(t('Working directory'), inp(app.cwd || ''));
  f.kind = field(t('Type'), (() => { const s2 = document.createElement('select'); for (const [v, l] of [['task', t('Task (runs once)')], ['service', t('Service (kept running)')], ['cron', t('Scheduled')]]) { const o = document.createElement('option'); o.value = v; o.textContent = l; s2.appendChild(o); } return s2; })());
  f.sched = field(t('Schedule (cron "41 9 * * *" / every 30m / at 2026-09-05 06:00)'), inp(''));
  f.ctx = field(t('Context brief (shown at every poll)'), inp(''));
  // its action row (lane dialog-yield r2: the shell returns no okBtn — openCreateDialog threw «Cannot set properties of
  // undefined» since its first day, and the dialog stood with no button); Cancel left, the primary right (§17)
  const foot = document.createElement('div'); foot.className = 'dialog-footer';
  const cancelBtn = document.createElement('button'); cancelBtn.type = 'button'; cancelBtn.className = 'btn-cancel'; cancelBtn.textContent = t('Cancel');
  const okBtn = document.createElement('button'); okBtn.type = 'button'; okBtn.className = 'btn-create';
  foot.append(cancelBtn, okBtn); dialog.appendChild(foot);
  cancelBtn.onclick = () => close();
  okBtn.textContent = t('Create');
  okBtn.onclick = async () => {
    const kind = f.kind.value;
    const schedRaw = f.sched.value.trim();
    let schedule = null;
    if (schedRaw) {
      const evm = /^every\s+(.+)$/i.exec(schedRaw); const atm = /^at\s+(.+)$/i.exec(schedRaw);
      schedule = evm ? { everyMs: (parseFloat(evm[1]) || 30) * (schedRaw.includes('h') ? 3600e3 : 60e3), jitterPct: 20 } : atm ? { at: new Date(atm[1]).getTime() } : { cron: schedRaw };
    }
    const task = { cmd: { argv: ['sh', '-c', f.cmd.value], cwd: f.cwd.value || undefined }, restart: 'on-failure' };
    const body2 = { kind: schedule ? 'cron' : kind, name: f.name.value || 'job', context: f.ctx.value ? { payload: f.ctx.value } : null, access: { view: 'group', control: 'session' }, ...(schedule ? { schedule, action: { type: 'spawn-task', task } } : task) };
    okBtn.disabled = true;   // one press is one job (row B-574d (c), 主开发 r19493): while the storage held the answer, a second press made a second one
    let r = null; try { r = await fetchJson('/api/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body2) }); } finally { okBtn.disabled = false; }
    if (r?.error && r.code === 'memory-budget' && r.budget) r.error = budgetRefusalPersonWords(r.budget, t, { create: true });   // B-b14a: nothing was created
    if (r?.error && r.code === 'time-passed') r.error = t('Not created: that time has already passed. Give a time to come.');   // B-f576
    if (r?.error && r.code === 'no-identity') r.error = t('Not started: this machine does not tell VibeSpace when a program started, and without that VibeSpace could not stop this job safely. Nothing was started — run the job on a machine that does (any Linux machine does).');   // B-8e39 (r11752 M4): created, never started — what is missing, what to do
    if (r?.error && r.code === 'storage_down' && r.storage) return showToast(storageRefusalText(r.storage, t), { type: 'error', action: { label: t('Show in Remote'), run: () => app._openMountsAt?.(r.storage.name) } });   // 主开发 r8170 (4), its read: nothing was created
    if (r?.error) return showToast(r.error, { type: 'error' });
    if (r?.code === 'waiting-disk') showToast(t('Not started yet: waiting for the disk — it starts once, when the storage answers.'));   // 主开发 r10007 (MUST TWO): created, NOT started
    close(); onDone?.();
  };
}

export function openJobsWindow(app, opts = {}) {
  // sidebar-native since 2.357.0 (owner verdict: the window duplicated the
  // rail panel) — every entry point lands on the rail panel when it exists;
  // the window remains only for mobile / activityRail-off
  if (!opts.forceWindow && focusJobsPanel(app, opts.focusJobId)) return null;
  want(opts.focusJobId);
  for (const [, w] of app.wm.windows) if (w.type === 'jobs') { app.wm.revealWindow(w.id, { replay: !!opts.syncId }); if (opts.focusJobId) w._jobsRender?.(); return w; }
  const winInfo = app.wm.createWindow({ title: t('Background Work'), type: 'jobs', syncId: opts.syncId, openSpec: { action: 'openJobs' }, width: 760, height: 540 });
  const shell = document.createElement('div'); shell.className = 'jobs-win';
  const bar = document.createElement('div'); bar.className = 'jobs-toolbar btn-bar'; // THE BUTTON BAR (lane ui-phone-and-fit #59: «新建» squeezed one character per line on a phone)
  const summary = document.createElement('span'); summary.className = 'jobs-summary btn-bar-text';
  const sp = document.createElement('span'); sp.style.display = 'none'; // (the summary's flex basis takes the room the spacer made)
  const btnNew = document.createElement('button'); btnNew.className = 'jobs-btn jobs-btn-ok'; btnNew.textContent = '＋ ' + t('New');
  btnNew.onclick = () => openCreateDialog(app, () => render());
  const btnRefresh = document.createElement('button'); btnRefresh.className = 'jobs-btn'; btnRefresh.textContent = '⟳';
  const seenSlot = document.createElement('span'); seenSlot.className = 'jobs-seen-slot btn-bar-group'; // the window-wide "Mark all seen" (2.369.121), filled per render
  bar.append(summary, sp, seenSlot, btnNew, btnRefresh);
  const root = document.createElement('div'); root.className = 'jobs-body';
  shell.append(bar, root);
  winInfo.content.appendChild(shell);

  // the LATEST render paints (lane-redact verify r5): a list fetched before a clear must not land after the one fetched
  // after it — every jobs-updated, the 30 s tick and ⟳ start a render, and their answers can arrive out of order
  let renderSeq = 0;
  async function render(fresh) {   // fresh === true: a person's Refresh (B-323e r1381 (3))
    const seq = ++renderSeq;
    const r = await askJobs(app, () => seq === renderSeq);
    if (seq !== renderSeq) return;
    if (!answered(r)) return relist(root, null, (into) => sayRed(into, listErrorText(r)));
    const jobs = r.jobs || [];
    const counts = badgeCounts(jobs);
    summary.textContent = summaryText(counts, r?.held);
    summary.title = r?.held && r.held.total ? heldText(r.held, { t }) : '';
    summary.classList.toggle('jobs-summary-held', !!(r?.held && r.held.total));
    seenSlot.textContent = '';
    const seenAll = seenAllButton(ackableIds(jobs), render);
    if (seenAll) seenSlot.appendChild(seenAll);
    relist(root, jobs, (into, held) => renderList(app, into, jobs, { compact: false, refresh: render, archivedCount: archivedOf(r), held }));
    showWanted(root, jobs, render);
    const esc = await fetchJson('/api/jobs-escapes' + (fresh === true ? '?fresh=1' : ''));
    if (seq !== renderSeq) return;
    if (esc && (esc.systemd?.length || esc.crontab?.length)) {
      const h = document.createElement('div'); h.className = 'jobs-sec-head jobs-sec-esc'; h.textContent = t('Outside the registry (read-only)');
      root.appendChild(h);
      for (const line of [...(esc.systemd || []), ...(esc.crontab || [])]) root.appendChild(escLine(line));
    }
    if (esc && esc.unread && esc.unread.length) { const u = document.createElement('div'); u.className = 'jobs-empty jobs-esc-unread'; u.textContent = t('Outside the registry: not read just now — ⟳ reads it again'); root.appendChild(u); }   // B-323e (r1381 (3)): a read that got no answer says so
  }
  btnRefresh.onclick = () => render(true);
  const off = app.ws.onGlobal((msg) => { if (msg.type === 'jobs-updated') render(); });
  const tick = setInterval(() => { if (!document.hidden) render(); }, 30000);
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { off?.(); } catch { } clearInterval(tick); });
  winInfo._jobsRender = render; render();
  return winInfo;
}

/** THE primary Background Work surface (2.357.0 unification): full list with
 *  inline expand + inline interaction forms, toolbar (summary / New / ⟳),
 *  registry escapes. Live updates come from sidebar-rail's jobs-updated
 *  panel rebuild (renders-once guard) — EXPANDED keeps cards open across it. */
openJobsWindow.renderRail = (app, c) => {
  const bar = document.createElement('div'); bar.className = 'jobs-rail-bar btn-bar'; // THE BUTTON BAR (lane ui-phone-and-fit M2)
  const summary = document.createElement('span'); summary.className = 'jobs-summary btn-bar-text';
  const btnNew = document.createElement('button'); btnNew.className = 'jobs-btn jobs-btn-ok'; btnNew.textContent = '＋ ' + t('New');
  const btnRefresh = document.createElement('button'); btnRefresh.className = 'jobs-btn'; btnRefresh.textContent = '⟳';
  bar.append(summary, btnNew, btnRefresh);
  const root = document.createElement('div'); root.className = 'jobs-rail-list';
  c.append(bar, root);
  let renderSeq = 0;   // the LATEST render paints, as in the window: the panel stands over a push now
  async function render(fresh) {   // fresh === true: a person's Refresh (B-323e r1381 (3))
    const seq = ++renderSeq, stands = () => c.isConnected && seq === renderSeq;
    const r = await askJobs(app, stands);
    if (!stands()) return;
    if (!answered(r)) { summary.textContent = summary.title = ''; return relist(root, null, (into) => sayRed(into, listErrorText(r))); }   // (no count above a list not read)
    const jobs = r.jobs || [];
    const counts = badgeCounts(jobs);
    summary.textContent = summaryText(counts, r?.held);
    summary.title = r?.held && r.held.total ? heldText(r.held, { t }) : '';
    summary.classList.toggle('jobs-summary-held', !!(r?.held && r.held.total));
    if (!jobs.length && archivedOf(r) === 0) { const e = document.createElement('div'); e.className = 'jobs-empty'; e.textContent = t('No background jobs yet — agents register them with vibespace-job'); root.replaceChildren(e); showWanted(root, jobs, render); return; }
    relist(root, jobs, (into, held) => renderList(app, into, jobs, { compact: true, refresh: render, archivedCount: archivedOf(r), held }));
    showWanted(root, jobs, render);
    const esc = await fetchJson('/api/jobs-escapes' + (fresh === true ? '?fresh=1' : ''));
    if (!stands()) return;
    if (esc && (esc.systemd?.length || esc.crontab?.length)) {
      const h = document.createElement('div'); h.className = 'jobs-sec-head jobs-sec-esc'; h.textContent = t('Outside the registry (read-only)');
      root.appendChild(h);
      for (const line of [...(esc.systemd || []), ...(esc.crontab || [])]) root.appendChild(escLine(line));
    }
    if (esc && esc.unread && esc.unread.length) { const u = document.createElement('div'); u.className = 'jobs-empty jobs-esc-unread'; u.textContent = t('Outside the registry: not read just now — ⟳ reads it again'); root.appendChild(u); }   // B-323e (r1381 (3)): a read that got no answer says so
  }
  btnNew.onclick = () => openCreateDialog(app, render);
  btnRefresh.onclick = () => render(true);
  // a push draws the list anew in the panel that stands (sidebar-rail). A clear (`gone`: the jobs it names) takes what is drawn off the page at once,
  // before the list answers; only the card somebody types in stays, unless it is one of them
  c._jobsRedraw = (gone) => {
    if (Array.isArray(gone)) for (const n of [...root.children]) if (gone.includes(n.dataset.job) || !(n.dataset.job && n.contains(inUse(root)))) n.remove();
    render();
  };
  render();
};

/** Shared interaction-panel form renderer (2.357.0 extraction): one
 *  implementation behind the inline card detail AND the fallback window.
 *  `pending` = job.interaction.pending; renders blocks + submits answers. */
function renderPanelBlocks(app, root, jobId, pending, { cleared = '', onAnswered } = {}) {
  const version = pending.version;
  const p = pending.panel;
  const title = document.createElement('div'); title.style.cssText = 'font-weight:600;font-size:13px'; title.textContent = p.title || ''; if (title.textContent) root.appendChild(title);
  const values = {};
  // what was answered so far in THIS question stands. The job's next one (its version moved) starts empty, whether it reads the same or not: what was typed for
  // the one before stands over it as words to read and copy, never in a box nor in what a press sends. A clear since then takes all
  const kept = ANSWERS.get(jobId), was = kept && kept.cleared === cleared ? kept : null, same = !!was && was.version === version, set = same ? was.set : {};
  const left = !was || same ? '' : Object.values(was.set).filter((w) => typeof w === 'string' && w.trim()).join('\n'), before = left || (was && was.before) || '', of = left ? was.version : was && was.of;
  ANSWERS.set(jobId, { version, set, before, of, cleared });
  if (before) {
    const l = document.createElement('div'), w = document.createElement('pre'); l.className = 'jobs-meta'; l.textContent = t('What you had typed for the question before this one:');
    w.className = 'jobs-payload'; w.textContent = before; root.prepend(l, w);
  }
  for (const b of p.blocks || []) {
      if (b.type === 'md') { const el = document.createElement('div'); el.className = 'markdown-preview'; el.innerHTML = sanitizeHtml(marked.parse(String(b.text || ''))); mountDiagrams(el); root.appendChild(el); }
      else if (b.type === 'image') { const img = document.createElement('img'); img.style.cssText = 'max-width:100%;border-radius:var(--radius-sm)'; img.src = '/api/file/raw?path=' + encodeURIComponent(b.path); root.appendChild(img); }
      else if (b.type === 'progress') { const pr = document.createElement('progress'); pr.max = 100; pr.value = Number(b.value) || 0; pr.style.width = '100%'; root.appendChild(pr); }
      else if (b.type === 'input' || b.type === 'textarea') {
        const w = document.createElement('div');
        if (b.label) { const l = document.createElement('div'); l.textContent = b.label; l.style.cssText = 'font-size:11px;color:var(--text-dim);margin-bottom:2px'; w.appendChild(l); }
        const inp = document.createElement(b.type === 'input' ? 'input' : 'textarea');
        inp.placeholder = b.placeholder || ''; inp.style.cssText = 'width:100%;box-sizing:border-box';
        if (typeof set[b.id] === 'string') inp.value = values[b.id] = set[b.id];
        if (inp.value) markTyped(inp);   // the person's own words, carried into the rebuilt box: they still hold a stale page's reload
        inp.oninput = () => { values[b.id] = set[b.id] = inp.value; };
        w.appendChild(b.type === 'textarea' ? voiceField(inp, attachDictation(inp)) : inp); root.appendChild(w);
      }
      else if (b.type === 'choice') {
        const w = document.createElement('div');
        if (b.label) { const l = document.createElement('div'); l.textContent = b.label; l.style.cssText = 'font-size:11px;color:var(--text-dim)'; w.appendChild(l); }
        const sel = document.createElement('select'); sel.className = 'toolbar-select';
        for (const o of b.options) { const op = document.createElement('option'); op.value = o; op.textContent = o; sel.appendChild(op); }
        values[b.id] = (same && b.options[set[b.id]]) || b.default || b.options[0]; sel.value = values[b.id];
        sel.onchange = () => { values[b.id] = sel.value; set[b.id] = sel.selectedIndex; };
        w.appendChild(sel); root.appendChild(w);
      }
      else if (b.type === 'checkbox') {
        const w = document.createElement('label'); w.style.cssText = 'display:flex;gap:6px;align-items:center';
        const cb = document.createElement('input'); cb.type = 'checkbox'; if (same && typeof set[b.id] === 'boolean') cb.checked = values[b.id] = set[b.id]; cb.onchange = () => { values[b.id] = set[b.id] = cb.checked; };
        const l = document.createElement('span'); l.textContent = b.label || b.id;
        w.append(cb, l); root.appendChild(w);
      }
      else if (b.type === 'buttons') {
        const w = document.createElement('div'); w.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:4px';
        for (const o of b.options) {
          const btn = document.createElement('button');
          btn.className = 'jobs-btn' + (o.style === 'primary' ? ' jobs-btn-ok' : '');
          btn.textContent = o.label || o.id;
          btn.onclick = async () => {
            const r2 = await fetchJson(`/api/jobs/${jobId}/answer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers: { ...values, button: o.id, version } }) });
            // r6 D-F5: an answer names its panel (`version`, which only grows per job); a panel the job no longer waits on
            // is refused by name (stale-panel) — the toast says so and the form re-reads the panel the job DOES wait on
            const no = noAnswer(r2); if (no) { showToast(no, { type: 'error' }); if (r2 && (r2.code === 'stale-panel' || r2.code === 'no-pending-panel')) onAnswered?.(); return; }
            const now = ANSWERS.get(jobId); if (now?.version === version) ANSWERS.delete(jobId); else if (now?.of === version) now.before = '';   // (a newer question's words, typed meanwhile, stand)
            if (!btn.isConnected) return;   // the next question is drawn in its place already
            root.textContent = '';
            const okEl = document.createElement('div'); okEl.className = 'empty-hint'; okEl.textContent = t('Submitted — the job continues.');
            root.appendChild(okEl);
            onAnswered?.();
          };
          w.appendChild(btn);
        }
        root.appendChild(w);
      }
  }
}

/** Fallback window for hosts without the rail (mobile / activityRail off) —
 *  the rail panel is the primary surface (2.357.0). */
export function openInteractWindow(app, jobId, opts = {}) {
  if (!opts.forceWindow && focusJobsPanel(app, jobId)) return null;
  const winInfo = app.wm.createWindow({ title: t('Job input'), type: 'job-interact', syncId: opts.syncId, openSpec: { action: 'openJobInteract', jobId }, width: 420, height: 420 });
  const root = document.createElement('div');
  root.style.cssText = 'height:100%;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px';
  winInfo.content.appendChild(root);
  let renderSeq = 0; // the LATEST render paints (a fetch answered before a clear must not land after the one answered after it)
  let shown = null; // which panel is on the page (its version, the job's last clear): the same one is never drawn over what is typed in it (r18451)
  let notKnown = false; // r16091: the window says «cannot be read» / «did not answer» — any jobs-updated (the archive's landing, a hold's lift) asks again
  async function render() {
    const seq = ++renderSeq;
    const r = await fetchJson(`/api/jobs/${jobId}`);
    if (seq !== renderSeq) return;
    const job = r?.job, pending = job?.interaction?.pending;
    const is = pending ? `${pending.version}|${clearOf(job)}` : null, stays = !!is && is === shown;
    if (!stays) { root.textContent = ''; shown = null; }
    notKnown = !job && saidJobNotKnown(root, r);
    if (!job) { app.wm.setTitle(winInfo.id, t('Job input')); if (!notKnown) root.textContent = t('Job not found'); return; }
    // `winInfo.setTitle?.(…)` was a permanent no-op (the literal has no such
    // member); the MANAGER owns titles — found while fixing the same shape in
    // channel-window.js (channels r3).
    // A CLEARED job's title is the sentence in this device's words (lane-redact verify r5): the title is persisted in
    // data/layouts.json, replayed on every device and copied into an incident's scene snapshot
    app.wm.setTitle(winInfo.id, (isCleared(job) ? clearedText() : job.name) + ' — ' + t('needs your input'));
    if (stays) return;
    if (!pending) { const e = document.createElement('div'); e.className = 'empty-hint'; e.textContent = t('Nothing to answer — the job continues.'); root.appendChild(e); return; }
    shown = is;
    renderPanelBlocks(app, root, jobId, pending, { cleared: clearOf(job), onAnswered: () => { shown = null; setTimeout(render, 2500); } });
  }
  // THE CLEAR IS NEWS HERE (lane-redact verify r5, reproduced in chrome): "Clear content…" broadcasts `jobs-updated
  // {cleared: [ids]}` — no `id` — and a window listening to its own id only kept the job's name in its title (the window,
  // the taskbar, data/layouts.json, an incident's snapshot) and the ask it had dropped (title + markdown) on every device
  const off = app.ws.onGlobal((msg) => { if (msg.type === 'jobs-updated' && (msg.id === jobId || (Array.isArray(msg.cleared) && msg.cleared.includes(jobId)))) render(); else if (notKnown && msg.type === 'jobs-updated') render(); });
  winInfo._listenerCtl?.signal.addEventListener('abort', () => { try { off?.(); } catch { } });
  render();
  return winInfo;
}

// ── WINDOW-TYPE REGISTRATIONS (Plugin Ph1) ── no title-bar icon today (unchanged)
registerWindowType({
  type: 'jobs', label: 'Background Work', singleton: true, icon: '',
  // forceWindow: a REPLAY produces the window it names, never the rail panel (2.369.125 r2, see sidebar-rail.js) — the same ladder, the same class
  action: 'openJobs', replay: (app, spec, { syncId } = {}) => app.openJobs({ syncId, forceWindow: true }),
});
registerWindowType({
  type: 'job-interact', label: 'Job input', icon: '',
  action: 'openJobInteract', replay: (app, spec, { syncId } = {}) => app.openJobInteract(spec.jobId, { syncId, forceWindow: true }),
});
