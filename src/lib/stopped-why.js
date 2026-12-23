// THE WHY OF A STOPPED SESSION (lane dead-socket-keeps-chat-meta — the owner's 2026-10-30 incident: a session whose process
// ended while the server was down vanished at the next boot). The boot now keeps it STOPPED (src/server/boot-restore.js
// retireDeadSocket → /api/sessions' row: `stopReason: 'dead-socket-at-boot'`, the name / cwd / account it had), and every
// door that shows it says the same sentence: the sidebar's card, the read-only window's resume bar, the resume-all offer,
// the window's stopped tile. PURE but for t().
import { t } from './i18n.js';
import { stampAt } from './page-time.js';

const seen = new Map(); // backend:id → {reason, at} — the rows a door read before the sidebar had its list (the boot's restore)
const keyOf = (backend, id) => `${backend || 'claude'}:${id}`;
const rowFor = (rows, backend, id) => (rows || []).find((s) => s && (s.backend || 'claude') === (backend || 'claude') && (s.backendSessionId || s.sessionId) === id) || null;

/** Remember the stopped rows' reasons from a /api/sessions list (layout restoreState reads one at boot). */
export function noteStoppedRows(rows) {
  for (const r of rows || []) if (r && r.status === 'stopped' && r.stopReason) seen.set(keyOf(r.backend, r.backendSessionId || r.sessionId), { reason: r.stopReason, at: r.stoppedAt || null, endedBy: r.endedBy || null, afterError: r.afterError || null, mayRun: r.mayRun || null, byItself: r.byItself || null });
}
/** B-882d's wider gap (主开发 r9145 / r9147 (4)): HOW A PROCESS THAT ENDED BY ITSELF ENDED, in ONE sentence — the row's why line, the window's
 *  resume bar and, from the 'exited' frame's `ended`, the live window (exitedLineOf): its exit code; the signal BY ITS NAME only (never
 *  explained, never guessed); or «how is not known» when its wrapper left no pair (an old wrapper still running from before the update
 *  included), its record did not parse, or its record could not be saved. Exit code 0 has a form of its own — the fact, no fault's tone (very
 *  often a person's own «exit»). A wrapper STILL RUNNING when the teardown's bounded wait ran out (`notKnown: 'running'`) has a form of its own
 *  that states no end as fact (主开发 r9208 (5)). The CLI's own line, when the classifier matched one, follows after « — », as the live window drew it. `b` =
 *  the record's `byItself` {at, code | signal | notKnown, detail?}; its time in the viewer's zone. */
export function byItselfSentence(b, fallbackAt = null) {
  const x = b && typeof b === 'object' ? b : {};
  const at = Number(x.at) > 0 ? Number(x.at) : (Number(fallbackAt) > 0 ? Number(fallbackAt) : 0);
  const time = at ? stampAt(at) : '—';
  const signal = typeof x.signal === 'string' && /^SIG[A-Z0-9]{1,12}$/.test(x.signal) ? x.signal : null;
  const code = Number.isInteger(x.code) ? x.code : null;
  const head = signal ? t('Ended by itself at {time}: it was killed by {signal}.', { time, signal })
    : code === 0 ? t('Its program exited at {time} with exit code 0.', { time })
      : code !== null ? t('Ended by itself at {time}: exit code {code}.', { time, code: String(code) })
        : x.notKnown === 'running' ? t('Stopped at {time} while its wrapper was still running; whether its program ended is not known.', { time })   // r9208 (5): no end stated as fact
        : x.notKnown === 'torn' ? t('Ended by itself at {time}; how is not known (its wrapper\'s record could not be read).', { time })
          : x.notKnown === 'unwritten' ? t('Ended by itself at {time}; how is not known (its record could not be saved).', { time })
            : t('Ended by itself at {time}; how is not known (its wrapper left no record).', { time });
  const detail = typeof x.detail === 'string' ? x.detail.replace(/[\x00-\x1f\x7f]+/g, ' ').trim().slice(0, 300) : '';
  return detail ? `${head} — ${detail}` : head;
}
/** WHY A PAIRED MACHINE'S TERMINAL IS OVER (主开发 r16484), the overlay's sentence for the 'exited' frame's `over`: one word of src/spawn/dial-hold.js
 *  OVER. Each says what the machine's own line in that window says (WORDS there; the overlay has its own Resume, so «from the sidebar» is left
 *  out). '' for no word and for one this page does not know: it draws «the process exited», as before. */
export function heldOverText(word) {
  switch (word) {
    case 'ended': return t('The program in this window ended while its machine was not connected; nothing was started again.');
    case 'endedBare': return t('The program in this window ended when the connection to its machine was lost: that machine has no dtach. Nothing was started again. Once dtach is installed there, new terminals keep running when the connection drops.');
    case 'gone': return t('No program of this window was found on the machine: it ended, or never started, while the connection was lost; nothing was started again.');
    case 'unstarted': return t('The connection to the machine was lost before the program in this window had started; nothing was started again.');
    case 'stopped': return t('This window was ended before its program had started; nothing was started.');
    case 'unchecked': return t('The connection to the machine was lost, and VibeSpace could not make sure that the program in this window ended: it may still run there. Nothing was started again. A conversation still running there is listed in the sidebar: end it there, then resume it.');
    case 'noRoad': return t('This window cannot reach its program on the machine any more. A conversation still running there is listed in the sidebar: end it there, then resume it. Anything else left there is ended.');
    default: return '';
  }
}
/** THE READ-ONLY WINDOW's NOTE (chat-view's resume bar): the stop's sentence, then «Session is read-only.» — a space between them, but none
 *  after a sentence that ends in the ideographic full stop «。» (主开发 r9208 (7): zh's «…。会话为只读。»; ja's sentences end in the same
 *  stop); an en sentence keeps its space. No sentence: the read-only words alone. */
export function readOnlyNote(why) {
  const ro = t('Session is read-only.');
  if (!why) return ro;
  return /。$/.test(why) ? `${why}${ro}` : `${why} ${ro}`;
}
/** THE LIVE WINDOW's line for an 'exited' frame (chat-view): a frame carrying `ended` (a local process that ended BY ITSELF — the hub's ONE
 *  record) says the row's sentence; one without it (an end someone asked for, a remote session, an OLDER hub) draws what it drew before:
 *  «Session ended.», the classifier's CLI line after it. */
export function exitedLineOf(msg) {
  const m = msg && typeof msg === 'object' ? msg : {};
  if (m.ended && typeof m.ended === 'object') return byItselfSentence(m.ended);
  return m.detail ? `${t('Session ended.')} — ${m.detail}` : t('Session ended.');
}
/** The sentence for a stop reason — '' for none (a conversation simply not running) or one this build does not word.
 *  `ended` (lane end-obeys-verdict, majordomo piece 3): an end on purpose says WHO and when — an agent by its name, a person
 *  «by hand» (the row's endedBy + stoppedAt). */
export function stoppedWhyText(reason, row = null) {
  // B-87fd (主开发 r5961): the POOL's restart keeps a restart's record (its endedBy kind 'restart') — the server was up; its resume did not start
  if (reason === 'dead-socket-at-boot') return row && row.endedBy && row.endedBy.kind === 'restart' ? t('Its pool restarted it to move it to another account, and its resume did not start.') : t('Its process ended while the server was down.');
  if (reason === 'process-gone') return t('Its process ended outside VibeSpace.');   // r6510: the re-attach ladder's end (src/server/boot-restore.js STOP_PROCESS_GONE)
  if (reason === 'exited-by-itself') return byItselfSentence(row && row.byItself, row && row.stoppedAt);   // B-882d's wider gap: how it ended by itself, and when
  // B-882d (主开发 r7701 (3)): an Antigravity conversation that stopped after the vendor's error — what happens next, from ITS RECORD: a first
  // stop (count 1, not yet started by a delivery) may be started once by a message waiting for it; one already started, or stopped again
  // before any turn of it ended well, waits for the person's Resume; a count the record does not state promises nothing
  if (reason === 'exited-after-error') {
    const a = row && row.afterError && typeof row.afterError === 'object' ? row.afterError : null;
    const error = String((a && a.error) || '').slice(0, 300);
    if (a && Number.isInteger(a.count) && a.count >= 2) return t('Stopped again after the vendor\'s error before any turn of it ended well — only your Resume starts it.');
    if (a && a.started === true) return t('May have started once after the vendor\'s error; how that run ended is not known — only your Resume starts it.');   // r7701 fresh read 6 / r7847 (c): marked — its start may never have run (the hub ended between the mark and the start)
    if (a && a.count === 1) return t('Stopped after the vendor\'s error: «{error}». A message waiting for it may start it once.', { error });
    return t('Stopped after the vendor\'s error: «{error}». Resume it to continue.', { error });
  }
  if (reason === 'ended') {
    const by = row && row.endedBy && typeof row.endedBy === 'object' ? row.endedBy : null;
    const time = row && row.stoppedAt ? stampAt(Number(row.stoppedAt)) : '';
    if (by && by.kind === 'agent' && by.forced === true) return t('Ended mid-task by «{name}» at {time}.', { name: String(by.name || '?'), time });   // a forced end: the worker was cut
    if (by && by.kind === 'agent' && by.name) return t('Terminated by «{name}» at {time}.', { name: String(by.name), time });
    return t('Terminated by hand at {time}.', { time });
  }
  // B-0bd4 U2 (主开发 r7574 (b)): THE MAY-RUN MARK — not stopped: the keeper could not prove the CLI's process (no birth, or not read)
  // and signalled nothing; the words agree with the writer sweep's refused Resume (src/writer-sweep.js SWEEP_BLOCK_KEY) and TEACH THE WAY
  // (主开发 r7640 (1)): the machine, the pid, what a person runs there to see it and end it, then «press Resume again»
  if (reason === 'may-run') {
    const k = row && row.mayRun && typeof row.mayRun === 'object' ? row.mayRun : null;
    const machine = String((k && k.machine) || (row && row.host) || t('its machine'));
    return k && k.pid ? t("Not stopped: pid {pid} on {machine} may still be running this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone. If {machine} is gone for good, so is this conversation's transcript, and nothing can resume it.", { pid: String(k.pid), machine })
      : t("Not stopped: this conversation's agent CLI may still be running on {machine} — on {machine}, look among its processes (for example with «ps -ef»), and only if one is this conversation's agent CLI, end it. Then press Resume again. If {machine} is gone for good, so is this conversation's transcript, and nothing can resume it.", { machine });
  }
  return '';
}
/** The sentence for a session row (the sidebar's card): only a STOPPED row says why. */
export function stoppedWhyOf(row) {
  return row && row.status === 'stopped' ? stoppedWhyText(row.stopReason, row) : '';
}
/** The sentence for a conversation (a window's resume bar, its tile, the resume-all offer): its row in `rows`, else what a
 *  door saw listed. */
/** The stop REASON itself (lane end-obeys-verdict, 主开发's must 4): what a reader that COUNTS must ask — the Resume-all offer counts
 *  only what a restart ended (`dead-socket-at-boot`), never an end on purpose (`ended`). Same rule as stoppedWhyFor: the row's own
 *  reason, else the remembered one only for THAT stop. → the reason string, or null. */
export function stoppedReasonFor(backend, id, rows) {
  if (!id) return null;
  const k = keyOf(backend, id), r = rowFor(rows, backend, id), was = seen.get(k);
  if (r && r.status !== 'stopped') return null;
  if (r) return r.stopReason || (was && was.at && r.stoppedAt === was.at ? was.reason : null) || null;
  return was ? was.reason || null : null;
}
/** B-87fd (主开发 r5961): was this stop the POOL's restart (a restart's record, endedBy kind 'restart')? Never counted as «ended while the
 *  server was down». The row's own record, else the remembered one. */
export function stoppedByPoolFor(backend, id, rows) {
  if (!id) return false;
  // (主开发 r6039 (4)) the mark of THIS stop only, as the reason's own reader takes it (stoppedReasonFor): a stopped row with the restart's
  // reason, its own mark — else the remembered one only when it belongs to this stop (its time)
  if (stoppedReasonFor(backend, id, rows) !== 'dead-socket-at-boot') return false;
  const r = rowFor(rows, backend, id), was = seen.get(keyOf(backend, id));
  const by = r ? (r.stopReason ? r.endedBy : (was && was.at && r.stoppedAt === was.at ? was.endedBy : null)) : (was && was.endedBy);
  return !!(by && typeof by === 'object' && by.kind === 'restart');
}
export function stoppedWhyFor(backend, id, rows) {
  if (!id) return '';
  const k = keyOf(backend, id), r = rowFor(rows, backend, id), was = seen.get(k);
  if (r && r.status !== 'stopped') { seen.delete(k); return ''; } // it runs again: the boot's reason is spent
  // the row's own reason first; the remembered one only for THAT stop (r2: a later stop for another reason is never worded
  // «ended while the server was down» for the page's life)
  if (r) return stoppedWhyText(r.stopReason || (was && was.at && r.stoppedAt === was.at ? was.reason : null), r.stopReason ? r : { stoppedAt: was && was.at, endedBy: was && was.endedBy, afterError: was && was.afterError, mayRun: was && was.mayRun, byItself: was && was.byItself });
  return stoppedWhyText(was ? was.reason : null, was ? { stoppedAt: was.at, endedBy: was.endedBy, afterError: was.afterError, mayRun: was.mayRun, byItself: was.byItself } : null);
}
/** The account a conversation's row names (a kept meta's, the agy index's account root) — a resume nobody gave an account
 *  goes there, never to the harness's default (the conversation lives in that account's store). undefined = no row says. */
export function keptAccountOf(rows, backend, id) {
  const r = rowFor(rows, backend, id);
  return r && r.status !== 'live' && typeof r.accountId === 'string' && r.accountId ? r.accountId : undefined;
}
/** B-a5a4 cure 2: a server sentence's params with its interface WORDS (`words`: the param names that hold one — the machine's
 *  login in the billing word) said in the reader's language; any other param as it is (a person's own account name). */
export function i18nParams(i) {
  const p = { ...((i && i.params) || {}) };
  for (const k of (i && Array.isArray(i.words) ? i.words : [])) if (typeof p[k] === 'string') p[k] = t(p[k]);
  // `names` = the params that hold a LIST of names (主开发 r15207): a person's own account names as they are, `{ word }` an interface word
  for (const k of (i && Array.isArray(i.names) ? i.names : [])) if (Array.isArray(p[k])) p[k] = p[k].map((x) => (x && typeof x === 'object' ? t(x.word) : String(x))).join(t(', '));
  // B-4373 unit C (主开发 r10031 R3): `instants` = the param names that hold an INSTANT (ms) — said in the page's own near-date words
  // (its clock, and its day when it is not today), never a raw time string
  for (const k of (i && Array.isArray(i.instants) ? i.instants : [])) if (Number(p[k]) > 0) p[k] = stampAt(Number(p[k]), { words: true });
  return p;
}
/** THE ONE ACCOUNT A RESUME GOES TO (r2 — the Resume press's verdict, the create, the create-failure re-check all read
 *  THIS): a harness that keeps a conversation in ONE account's own store (`bound`) ⇒ the account its row names first; else
 *  the conversation's saved config names one ⇒ it; else its row's (keptAccountOf); undefined ⇒ the harness default
 *  (the server's seam then asks the same row, src/routes/sessions.js heldAccountOf). */
export function resumeAccountOf(savedAccount, rows, backend, id, { bound = false } = {}) {
  // B-a5a4 follow-up r2: a harness whose conversation lives in ONE account's own store (`bound`) resumes on the account that holds
  // it — a stale saved pick (logged in or not) was refused by the server on every press with nothing to pick
  if (bound) { const held = keptAccountOf(rows, backend, id); if (held) return held; }
  return savedAccount !== undefined && savedAccount !== null && savedAccount !== '' ? savedAccount : keptAccountOf(rows, backend, id);
}
