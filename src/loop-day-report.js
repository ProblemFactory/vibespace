'use strict';
/**
 * THE MAIN LOOP'S HOUR, IN ONE LINE (lane hub-loop-stalls, unit «loop-day-report», 2026-11-16) — PURE, imports nothing.
 * A measurement release reads what the hub's main loop did per hour and per day WITHOUT opening the page: on a fleet pod
 * the journal is all there is. So once an hour (and once at exit) the ORCH half (src/server/loop-day-report.js) folds what
 * it kept in memory into ONE line of a fixed shape a grep can count:
 *   [loop-hour] hour=<UTC hour>Z span=<s> held=<s> holds=<n> longest=<s> boot-held=<s> boot-holds=<n> lost-holds=<n>
 *     no-ours-holds=<n> no-ours-held=<s> busy=<%>
 *     top="<cause> <s>; …" engines="interface <%>; vault; channels; money; workspace; machines; conversation; <split>* <%>; …; native; outside"
 *     census-ticks=<n> busy-ticks=<n> held-ticks=<n> idle-ticks=<n> stopped-ticks=<n> not-sampled=<n> via-helper=<n> deep=<n>
 *     census-asks=<n> census-paid=<s> hub-up=<h> hub-heap=<MB>/<MB> hub-rss=<MB> cli=<n>/<MB> wrapper=<n>/<MB> browser=<n>/<MB>
 *     agentd=<n>/<MB> other=<n>/<MB> procs-by=<service|container|tree> conversations=<n> turn-running=<n> turn-waiting=<n>
 *     idle-under-1h=<n> idle-1-2h=<n> idle-2-4h=<n> idle-over-4h=<n> turn-unknown=<n> ages-read=<n>/<n> browsers-ready=<n> browsers-idle-1h=<n>
 *     page-sockets=<n> device-links=<n> ws-in=<n> ws-out=<n> parsed=<M chars> creates=<n> resumes=<n> writes=<n> write-max=<s>
 *     thread-entry-builds="<cause> <n>; …" thread-entry-askers="<asker> <n>; …" thread-entry-ms=<sum>/<longest>
 *     thread-index-makes="<cause> <n>; …" thread-index-askers="<asker> <n>; …" thread-index-ms=<sum>/<longest> thread-warms=<n> thread-line=<n> thread-late=<n> thread-slice=<ms> thread-standing=<n>/<n>
 *     log-set-reads=<n> log-set-wait-ms=<sum>/<longest> log-reads=<n> log-read-ms=<sum>/<longest> side-set-reads=<n> side-set-ms=<sum>/<longest> side-page-reads=<n> side-page-ms=<sum>/<longest>
 *     vault-direct-starts=<n> program-starts=<starter|direct-since-<minute>Z|?>
 * vault-direct-starts = the hour's job starts the jobs engine made ITSELF by design (B-91aa's remainder, 主开发 r4591 (A)): a VAULT job's
 * wrapper (its values ride the hub's own pipe on fd 3), counted by the starter's `directJobs`; every other job starts through the starter
 * thread-… = WHAT A CHANNEL'S THREADS COST THE LOOP (B-54e3, 主开发 r16155 B: read for a day before the index's own cut is ruled). An ENTRY =
 * the newest records of one conversation, read off the loop and viewed (src/server/channel-places.js); an INDEX = made over them. Each is
 * counted by its cause and by who asked, fixed words alone (THREAD_WORDS; anything else is «other», so a mistyped word shows), «none» when the
 * hour had none; ms = the loop's time of its slices together, whole milliseconds, their sum over the hour and the largest one's (never one
 * hold: thread-slice is the longest of those; the parse of the read's windows runs between two reads and is in no count). thread-warms = the
 * most logs read for it at once; thread-line = the most builds waiting and in work; thread-late = who waited past the bound and was answered
 * without; thread-standing = the entries that stand and the records they hold, at the cut
 * log-set-… log-read-… side-set-… side-page-… = THE READS OF A CHANNEL CONVERSATION'S FILES (主开发 r16194; LOG_READS): the last three HELD THE LOOP, read and
 * parse together: log-set = the set a writer judges by, made from the log's newest 8,000 records (a conversation's first message since the
 * start, or since its set was let go) — the one that is read OFF the loop since the appends' cure: its field says «wait»: what that message
 * waited, never a hold, and no part of a sum of the others; log-read = every other synchronous read of a message log (the count of the unread after a mark-read, a
 * push or one's own message; one message by its id); side-set = the side log's newest
 * 2 MiB (the place patches' first ask, a trim's or a compaction's fold without its rewrite; one that a log-read asks is in its
 * time too); side-page = the same window for the messages asked (a reaction told, a recheck, one message's facts)
 * WHO RULES FROM THESE FIELDS (主开发 r16205): a log-read is 64 KiB, one window or 8,000 records, and a log that is not there is one too — so
 * go by the sum and the longest, never by a mean. Never add the fields together: a side window asked inside a log-read is in side-set-ms and
 * in log-read-ms. And log-read-ms is not all a page's log costs: the parse of a tail read off the loop (a window's page, an older page, a
 * thread entry), on the loop between two reads, is in no count
 * EACH FIELD COUNTS WHAT ITS NAME SAYS: held / holds / longest / top = the hour's holds of a second or more AFTER the boot (an hour
 * no watchdog watched prints «?» — never a clean hour); boot-held / boot-holds = the boot's own, apart; lost-holds = holds the
 * watchdog's ring dropped before the hour's book read them; no-ours-holds / no-ours-held = the hour's holds whose
 * row came from a sample with NO FRAME OF OURS (the stack ended in the runtime, or was cut before a frame of the tree — never the
 * measuring wrapper's line: src/loop-hold.js instrumentTrim), counted apart and booked in top under «(no frame of ours)»; busy = the loop's utilization between the two cuts (the runtime's own
 * event-loop measure — a DIFFERENT instrument from the census's busy-ticks below, so the two need not agree). ENGINES = each
 * FUTURE OWNER's share of the census's BUSY ticks (src/loop-census.js: the owner of the nearest frame of an owned file), then each
 * SPLIT file's own share («<short>*»: one file that holds two owners' work today — booked under its own name, never guessed onto
 * one owner; src/loop-census.js SPLIT, in its order), «native»
 * the ticks with no JavaScript frame, «outside» the ticks whose stack holds no owned file — they add to 100 % up to rounding (each
 * share is rounded to a whole percent on its own); THEY LEAVE OUT HELD TIME: a tick inside a hold is a held tick (the census does
 * not ask then) and its seconds are named by the holds (held, top — or boot-held / boot-holds for the boot's own hold). The census's ticks add up: census-ticks = busy + held + idle + stopped + not-sampled; via-helper = busy ticks booked on an
 * owner through a shared helper; deep = busy ticks whose sample's frame list was full (an owner may lie beyond it).
 * census-asks / census-paid = the census's own cost: its asks, and the main thread's time PAID for them — each ask's own run
 * (measured live) + the inspector's dispatch of the ask (DISPATCH_MS a piece, measured: src/loop-census.js). hub-up = the hub's
 * own uptime in hours (an idle age can never be older than the record it is read from — see below). procs-by = how the hub's
 * processes were told apart (src/server/loop-day-report.js howOf); conversations = the hub's live conversation records (a
 * read-only view is one too — a record carries no mark that tells it apart); turn-running … turn-unknown = the live conversations
 * by their turn and, idle, by the age of their OUTPUT FILE (its mtime — it survives a restart of the hub), read by ONE pass ended at
 * its time-out: a pass that did not finish prints the four idle ages «?»; ages-read = how many conversations that pass read of how
 * many (at exit nothing is read: the ages are «?»); browsers-ready /
 * browsers-idle-1h = the keeper's live browsers and those with no command for over an hour.
 * ([loop-exit] = the same shape over the part of the hour before the stop; nothing is read at exit — the engines print «?»
 * and the process table is the last one the hour read; the idle ages print «?».) COUNTS AND CODE PATHS ONLY: a hold's cause is a
 * code location of the hub's own (`src/…:line`, `server.js:line`) or ONE of the hold verdict's fixed words — anything else
 * prints «(other)», so no path under a data directory, no account, no conversation name, no content can reach the line.
 * A value never read prints «?» (never 0): an hour whose census did not answer says `engines=? sampled=?`.
 */

const VERDICTS = Object.freeze([   // src/loop-hold.js V — the hold verdict's fixed words (test-loop-day-report pins the copy)
  'not running (stopped, frozen or blocked)', 'waiting for a CPU', 'in the kernel (blocked)', 'in the kernel (on the CPU)',
  'JavaScript', 'garbage collection', 'native code or garbage collection', 'on the CPU in user mode — JavaScript or native code, not sampled',
  'not sampled, and no scheduler facts', 'not in JavaScript when asked (its kernel state unread)',
  'on the CPU — JavaScript or native code, no sample of that part', 'not in JavaScript when asked (running or waiting for a CPU)',
  'JavaScript and native code (a tie of their samples)',   // r116 (b): a tie's fixed word
  'not known (its asks were answered late: JavaScript off the CPU, or native code)',   // r5837: late asks its own run cannot judge
]);
const NO_CAUSE = '(no cause recorded)';
const NO_OURS = '(no frame of ours)';   // 主开发 12:20Z: a hold whose row had no frame of the tree — apart, never a verdict's word
const OTHER = '(other)';
const TOP_N = 3;
const KIDS = Object.freeze(['cli', 'wrapper', 'browser', 'agentd', 'other']);
const ENGINES = Object.freeze(['interface', 'vault', 'channels', 'money', 'workspace', 'machines', 'conversation']);   // src/loop-census.js OWNERS, in its order
const HOUR_MS = 3600000;
const ENGINE_FIELDS = Object.freeze([...ENGINES, 'native', 'outside']);
const SHORT_RE = /^[a-z][a-z0-9-]{0,39}$/;   // a split file's short name (src/loop-census.js SPLIT `short`)
const AGES = Object.freeze(['turn-running', 'turn-waiting', 'idle-under-1h', 'idle-1-2h', 'idle-2-4h', 'idle-over-4h', 'turn-unknown']);

/** B-54e3 (主开发 r16155 B): the words of the thread fields, each list in the line's order — an entry's causes, an index's, and who asks */
const THREAD_WORDS = Object.freeze({
  entry: Object.freeze(['first', 'pushed-out', 'trim', 'cleared', 'name-given', 'account-changed', 'other']),
  index: Object.freeze(['entry', 'append', 'place', 'older-page', 'page', 'other']),   // over a new entry · after an append · after a widened place · after an older page landed · for one page with records outside the entry (thrown away)
  by: Object.freeze(['page', 'older', 'around', 'agent', 'thread', 'walk', 'chips', 'place-rules', 'send', 'redraw', 'other']),
});

const TIE = VERDICTS.find((v) => v.endsWith('(a tie of their samples)'));   // r116 (b) / r147: a tie books under its fixed word, never its JavaScript frame
/** a hold's CAUSE: a tie's fixed word (alone or a part of two); else the hub's own code location in its frame (`src/x.js:12`), else
 *  its verdict (one of the fixed words) */
function causeOf({ verdict = null, frame = null, noOurs = false } = {}) {
  if (noOurs === true) return NO_OURS;
  if (typeof verdict === 'string' && verdict.split(', then ').includes(TIE)) return TIE;   // its JavaScript sample's frame names half the hold at most — the tie is the cause (alone, or a part of two)
  const m = typeof frame === 'string' ? /(?:^|[\s(])((?:src\/[\w./-]+|server\.js):\d+)(?=[)\s]|$)/.exec(frame) : null;
  if (m && !m[1].includes('..')) return m[1];
  if (typeof verdict === 'string' && verdict) return VERDICTS.includes(verdict) ? verdict : OTHER;
  return NO_CAUSE;
}
/** an empty hour from `fromMs` (wall clock) */
function newHour(fromMs, { watched = true } = {}) { return { fromMs, watched: !!watched, holds: 0, heldMs: 0, longestMs: 0, by: {}, boot: { holds: 0, heldMs: 0 }, noOurs: { holds: 0, heldMs: 0 }, lost: null }; }
/** a hold (ms, and its verdict / frame) into the hour */
function holdAdd(h, { ms, verdict = null, frame = null, boot = false, noOurs = false } = {}) {
  if (!h || !(Number(ms) >= 0)) return h;
  if (boot) { h.boot.holds++; h.boot.heldMs += ms; return h; }   // the boot's own hold: apart, never the hour's
  const c = causeOf({ verdict, frame, noOurs });
  h.holds++; h.heldMs += ms; if (ms > h.longestMs) h.longestMs = ms;
  if (noOurs === true) { if (!h.noOurs) h.noOurs = { holds: 0, heldMs: 0 }; h.noOurs.holds++; h.noOurs.heldMs += ms; }
  h.by[c] = (h.by[c] || 0) + ms;
  return h;
}
/** the top causes, the larger first (a tie by name) */
const topOf = (by, n = TOP_N) => Object.entries(by || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([cause, ms]) => ({ cause, ms }));

const s1 = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)}s` : '?');
const pct = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : '?');
const mb = (b) => (Number.isFinite(b) ? `${Math.round(b / 1048576)}MB` : '?');
const int = (n) => (Number.isFinite(n) ? String(Math.round(n)) : '?');
/** THE READS OF A CONVERSATION'S FILES (主开发 r16194): each counter's name; READ_FIELD = the two fields it is printed under. All HELD THE LOOP but `logSet`: a wait (r16411) */
const LOG_READS = Object.freeze(['logSet', 'logRead', 'sideSet', 'sidePage']);
const READ_FIELD = { logSet: ['log-set-reads', 'log-set-wait-ms'], logRead: ['log-reads', 'log-read-ms'], sideSet: ['side-set-reads', 'side-set-ms'], sidePage: ['side-page-reads', 'side-page-ms'] };

const ms0 = (ms) => (Number.isFinite(ms) ? `${Math.round(ms)}ms` : '?');
/** a tally of fixed words → «first 2; trim 1» (the list's order, nought left out), «none», or «?» when it was never told */
const wordsOf = (list, tally) => (!tally || typeof tally !== 'object' ? '?' : list.filter((w) => tally[w] > 0).map((w) => `${w} ${Math.round(tally[w])}`).join('; ') || 'none');
const threadFields = (name, kind, g) => [`thread-${name}="${wordsOf(THREAD_WORDS[kind], g && g.why)}"`, `thread-${kind}-askers="${wordsOf(THREAD_WORDS.by, g && g.by)}"`, `thread-${kind}-ms=${ms0(g && g.ms)}/${ms0(g && (g.maxMs === null ? 0 : g.maxMs))}`];   // (null = none was made this hour: 0, never «not told»)
const hourOf = (ms) => (Number.isFinite(ms) ? `${new Date(ms).toISOString().slice(0, 13)}Z` : '?');

/** THE ENGINES' SHARES from a census fold (src/loop-census.js censusFold, or null): each owner's share of the BUSY ticks, native's
 *  and outside's — they add to 100 % (rounding aside); the census's ticks by kind (they add to census-ticks), its asks and what it
 *  paid. An hour whose census was PAUSED (or never asked) has no engines to say: «?», never «none» */
function censusWords(c) {
  const none = { words: '?', ticks: null, busy: null, held: null, idle: null, stopped: null, notSampled: null, viaHelper: null, deep: null, asks: null, paidMs: null };
  if (!c || !Array.isArray(c.shares) || !Number.isFinite(c.busyTicks)) return none;
  const by = new Map(c.shares.map((s) => [s.family, s.share]));
  const extra = (k) => (c[k] && Number.isFinite(c[k].share) ? c[k].share : (by.get(k) || 0));
  const ticksOf = (k) => (c[k] && Number.isFinite(c[k].ticks) ? c[k].ticks : null);   // never `t` — the i18n extractor reads t('…') as a word
  const ns = c.notSampled && Number.isFinite(c.notSampled.ticks) ? c.notSampled.ticks : null;
  const p0 = (x) => `${((x || 0) * 100).toFixed(0)}%`;
  // cure r3 (T1): a SPLIT file — one file that holds two owners' work — is a bucket of its own, printed by its short name marked «*»
  // after the seven owners, in the census's list order (src/loop-census.js SPLIT); a short name not of the plain shape never prints
  const splits = c.shares.filter((x) => x && typeof x.family === 'string' && x.family.startsWith('split:') && SHORT_RE.test(x.family.slice(6)))
    .map((x, i) => ({ short: x.family.slice(6), share: x.share, at: Number.isFinite(x.order) ? x.order : 1e6 + i })).sort((a, b) => a.at - b.at);
  const words = c.busyTicks > 0 ? [...ENGINES.map((f) => `${f} ${p0(by.get(f))}`), ...splits.map((x) => `${x.short}* ${p0(x.share)}`), `native ${p0(extra('native'))}`, `outside ${p0(extra('outside'))}`].join('; ') : '?';
  const all = Number.isFinite(c.sampledTicks) && ns != null ? c.sampledTicks + ns : null;
  const cost = c.cost || {};
  return { words, ticks: all, busy: c.busyTicks, held: ticksOf('held'), idle: ticksOf('idle'), stopped: ticksOf('stopped'), notSampled: ns, viaHelper: ticksOf('viaHelper'), deep: ticksOf('deep'),
    asks: Number.isFinite(cost.asks) ? cost.asks : null, paidMs: Number.isFinite(cost.paidMs) ? cost.paidMs : null };
}

/**
 * THE LINE. `rep` = { kind: 'hour' | 'exit', hour: newHour()+holdAdd (+ `lost`), toMs, busy (0..1 | null), engines (a census fold |
 * null), upMs, mem: { heapUsed, heapLimit, rss, kids: { cli: {n, rss}, wrapper, browser, agentd, other, how } | null } | null,
 * turns: { 'turn-running', 'turn-waiting', 'idle-under-1h', 'idle-1-2h', 'idle-2-4h', 'idle-over-4h', 'turn-unknown' } | null,
 * agesRead: { read, total } | null (the age pass: how many conversations it read of how many),
 * browsers: { ready, idle1h } | null, threads: { entries, records } | null (what stands at the cut), sizes: { conversations, pageSockets, deviceLinks, wsIn, wsOut, parsedChars, creates, resumes,
 * writes, writeMaxMs, threadEntries, threadIndexes ({ why, by, ms, maxMs }: src/server/loop-counts.js), threadWarmsMax, threadLineMax, threadLate, threadSliceMaxMs,
 * logSetReads, logSetMs, logSetMaxMs, logRead…, sideSet…, sidePage… } }
 */
/** B-91aa: the starter's state for the line — `starter` (the timer sites' programs start in the small process), `direct-since-<minute>Z`
 *  (the old road in force: they fork the hub again), `?` (not told) */
const startsOf = (st) => (!st || typeof st !== 'object' ? '?' : st.direct ? `direct-since-${Number.isFinite(st.directSince) && st.directSince > 0 ? new Date(st.directSince).toISOString().slice(0, 16) + 'Z' : '?'}` : 'starter');
function line(rep = {}) {
  const h = rep.hour || newHour(null);
  const w = h.watched !== false;
  const top = w ? (topOf(h.by).map((t) => `${t.cause} ${s1(t.ms)}`).join('; ') || 'none') : '?';
  const e = censusWords(rep.engines);
  const m = rep.mem || {}, k = m.kids || null, z = rep.sizes || {}, tu = rep.turns || null, br = rep.browsers || null, ar = rep.agesRead || null;
  const kid = (name) => (k && k[name] ? `${int(k[name].n)}/${mb(k[name].rss)}` : '?/?');
  const span = Number.isFinite(rep.toMs) && Number.isFinite(h.fromMs) ? Math.max(0, rep.toMs - h.fromMs) : null;
  const how = k && ['service', 'container', 'tree'].includes(k.how) ? k.how : '?';
  return [`[loop-${rep.kind === 'exit' ? 'exit' : 'hour'}]`, `hour=${hourOf(h.fromMs)}`, `span=${span == null ? '?' : `${Math.round(span / 1000)}s`}`,
    `held=${w ? s1(h.heldMs) : '?'}`, `holds=${w ? h.holds : '?'}`, `longest=${w ? s1(h.longestMs) : '?'}`,
    `boot-held=${w ? s1(h.boot ? h.boot.heldMs : 0) : '?'}`, `boot-holds=${w ? (h.boot ? h.boot.holds : 0) : '?'}`, `lost-holds=${int(h.lost)}`,
    `no-ours-holds=${w ? (h.noOurs ? h.noOurs.holds : 0) : '?'}`, `no-ours-held=${w ? s1(h.noOurs ? h.noOurs.heldMs : 0) : '?'}`, `busy=${pct(rep.busy)}`, `top="${top}"`,
    `engines="${e.words}"`, `census-ticks=${int(e.ticks)}`, `busy-ticks=${int(e.busy)}`, `held-ticks=${int(e.held)}`, `idle-ticks=${int(e.idle)}`, `stopped-ticks=${int(e.stopped)}`,
    `not-sampled=${int(e.notSampled)}`, `via-helper=${int(e.viaHelper)}`, `deep=${int(e.deep)}`,
    `census-asks=${int(e.asks)}`, `census-paid=${Number.isFinite(e.paidMs) ? `${(e.paidMs / 1000).toFixed(2)}s` : '?'}`,
    `hub-up=${Number.isFinite(rep.upMs) ? `${(rep.upMs / 3600000).toFixed(1)}h` : '?'}`,
    `hub-heap=${mb(m.heapUsed)}/${mb(m.heapLimit)}`, `hub-rss=${mb(m.rss)}`, ...KIDS.map((n) => `${n}=${kid(n)}`), `procs-by=${how}`,
    `conversations=${int(z.conversations)}`, ...AGES.map((a) => `${a}=${int(tu ? tu[a] : null)}`), `ages-read=${int(ar ? ar.read : null)}/${int(ar ? ar.total : null)}`,
    `browsers-ready=${int(br ? br.ready : null)}`, `browsers-idle-1h=${int(br ? br.idle1h : null)}`,
    `page-sockets=${int(z.pageSockets)}`, `device-links=${int(z.deviceLinks)}`,
    `ws-in=${int(z.wsIn)}`, `ws-out=${int(z.wsOut)}`, `parsed=${Number.isFinite(z.parsedChars) ? `${(z.parsedChars / 1e6).toFixed(1)}M` : '?'}`,
    `creates=${int(z.creates)}`, `resumes=${int(z.resumes)}`, `writes=${int(z.writes)}`, `write-max=${s1(z.writeMaxMs)}`,
    ...threadFields('entry-builds', 'entry', z.threadEntries), ...threadFields('index-makes', 'index', z.threadIndexes),   // B-54e3 (主开发 r16155 B)
    `thread-warms=${int(z.threadWarmsMax === null ? 0 : z.threadWarmsMax)}`, `thread-line=${int(z.threadLineMax === null ? 0 : z.threadLineMax)}`, `thread-late=${int(z.threadLate)}`, `thread-slice=${ms0(z.threadSliceMaxMs === null ? 0 : z.threadSliceMaxMs)}`,
    `thread-standing=${int(rep.threads ? rep.threads.entries : null)}/${int(rep.threads ? rep.threads.records : null)}`,
    ...LOG_READS.map((r) => `${READ_FIELD[r][0]}=${int(z[`${r}Reads`])} ${READ_FIELD[r][1]}=${ms0(z[`${r}Ms`])}/${ms0(z[`${r}MaxMs`] === null ? 0 : z[`${r}MaxMs`])}`),   // 主开发 r16194
    `vault-direct-starts=${int(rep.vaultDirect)}`, `program-starts=${startsOf(rep.starter)}`].join(' ');   // B-91aa: the timer sites' programs — «starter», or the old road in force since when
}

const N = '(\\d+|\\?)', S = '(\\d+\\.\\ds|\\?)';
const WORDS_RE = (list) => { const one = `(?:${list.join('|')}) \\d+`; return `(none|\\?|${one}(?:; ${one})*)`; };   // the fixed words alone: nothing else passes the line's own check
const THREAD_RE = (name, kind) => `thread-${name}="${WORDS_RE(THREAD_WORDS[kind])}" thread-${kind}-askers="${WORDS_RE(THREAD_WORDS.by)}" thread-${kind}-ms=(\\d+ms|\\?)\\/(\\d+ms|\\?)`;
const LINE_RE = new RegExp('^\\[loop-(hour|exit)\\] hour=(\\d{4}-\\d\\d-\\d\\dT\\d\\dZ|\\?) span=(\\d+s|\\?)'
  + ` held=${S} holds=${N} longest=${S} boot-held=${S} boot-holds=${N} lost-holds=${N} no-ours-holds=${N} no-ours-held=${S} busy=(\\d+\\.\\d%|\\?) top="[^"]*" engines="[^"]*"`
  + ` census-ticks=${N} busy-ticks=${N} held-ticks=${N} idle-ticks=${N} stopped-ticks=${N} not-sampled=${N} via-helper=${N} deep=${N}`
  + ` census-asks=${N} census-paid=(\\d+\\.\\d\\ds|\\?) hub-up=(\\d+\\.\\dh|\\?)`
  + ' hub-heap=(\\d+MB|\\?)\\/(\\d+MB|\\?) hub-rss=(\\d+MB|\\?)' + KIDS.map((n) => ` ${n}=${N}\\/(\\d+MB|\\?)`).join('') + ' procs-by=(service|container|tree|\\?)'
  + ` conversations=${N}` + AGES.map((a) => ` ${a}=${N}`).join('') + ` ages-read=${N}\\/${N} browsers-ready=${N} browsers-idle-1h=${N}`
  + ` page-sockets=${N} device-links=${N} ws-in=${N} ws-out=${N} parsed=(\\d+\\.\\dM|\\?) creates=${N} resumes=${N} writes=${N} write-max=${S}`
  + ` ${THREAD_RE('entry-builds', 'entry')} ${THREAD_RE('index-makes', 'index')} thread-warms=${N} thread-line=${N} thread-late=${N} thread-slice=(\\d+ms|\\?) thread-standing=${N}\\/${N}`
  + LOG_READS.map((r) => ` ${READ_FIELD[r][0]}=${N} ${READ_FIELD[r][1]}=(\\d+ms|\\?)\\/(\\d+ms|\\?)`).join('')
  + ` vault-direct-starts=${N}` + ' program-starts=(starter|direct-since-\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\dZ|\\?)$');
/** the causes a line may name: a code location of the hub's own, a verdict's fixed words, the three markers */
function causesOk(text) {
  const m = /top="([^"]*)"/.exec(String(text || ''));
  if (!m) return false;
  if (m[1] === 'none' || m[1] === '?') return true;
  return m[1].split('; ').every((p) => { const c = p.replace(/ \d+\.\ds$/, ''); return /^(?:src\/[\w./-]+|server\.js):\d+$/.test(c) || VERDICTS.includes(c) || c === NO_CAUSE || c === OTHER || c === NO_OURS; });
}

/** the engines a line may name: the seven owners in their order, then any split files' own buckets («<short>* <n>%»), then native
 *  and outside — each with a whole percent — or «?» */
function enginesOk(text) {
  const m = /engines="([^"]*)"/.exec(String(text || ''));
  if (!m) return false;
  if (m[1] === '?') return true;
  const parts = m[1].split('; ');
  const k = parts.length - ENGINE_FIELDS.length;
  if (k < 0) return false;
  const want = [...ENGINES.map((f) => new RegExp(`^${f} \\d+%$`)), ...Array(k).fill(/^[a-z][a-z0-9-]{0,39}\* \d+%$/), /^native \d+%$/, /^outside \d+%$/];
  return parts.every((p, i) => want[i].test(p));
}

/** THE DAY (Diagnostics): the hours kept, folded — held, holds, the longest, the busy share weighted by span, the causes */
function dayFold(hours = []) {
  const out = { hours: 0, unwatched: 0, heldMs: 0, holds: 0, longestMs: 0, busy: null, by: {}, boot: { holds: 0, heldMs: 0 }, noOurs: { holds: 0, heldMs: 0 } };
  let busyW = 0, busyS = 0;
  for (const r of hours) {
    const h = r && r.hour; if (!h) continue;
    out.hours++;
    if (h.watched === false) { out.unwatched++; continue; }   // left OUT of the day's sums — the day says how many hours that was
    out.heldMs += h.heldMs; out.holds += h.holds; out.longestMs = Math.max(out.longestMs, h.longestMs);
    if (h.boot) { out.boot.holds += h.boot.holds; out.boot.heldMs += h.boot.heldMs; }
    if (h.noOurs) { out.noOurs.holds += h.noOurs.holds; out.noOurs.heldMs += h.noOurs.heldMs; }
    for (const [c, ms] of Object.entries(h.by || {})) out.by[c] = (out.by[c] || 0) + ms;
    const span = Number.isFinite(r.toMs) && Number.isFinite(h.fromMs) ? r.toMs - h.fromMs : 0;
    if (Number.isFinite(r.busy) && span > 0) { busyW += span; busyS += r.busy * span; }
  }
  out.busy = busyW > 0 ? busyS / busyW : null;
  out.top = topOf(out.by);
  return out;
}

/** the next hour boundary after `ms` (UTC) */
const nextHourAt = (ms) => Math.floor(ms / HOUR_MS) * HOUR_MS + HOUR_MS;

module.exports = { THREAD_WORDS, LOG_READS, VERDICTS, NO_CAUSE, OTHER, NO_OURS, KIDS, ENGINES, ENGINE_FIELDS, AGES, HOUR_MS, causeOf, newHour, holdAdd, topOf, censusWords, line, LINE_RE, causesOk, enginesOk, dayFold, nextHourAt };
