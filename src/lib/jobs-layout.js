/**
 * jobs-layout.js — PURE (imports nothing, DOM-free): the Background Work
 * panel's TRIAGE arithmetic (docs/design-background-work.md §13, owner-
 * approved 2026-09-14). Like user-todos-layout.js, every decision the panel
 * used to make inline — twice, in two copies — lives here once:
 *
 *   attentionOf(job)                    'awaiting' | 'unacked-failure' | 'acked-failure' | null
 *   badgeCounts(jobs)                   the ONE counter the rail badge + both summaries read
 *   badgeText(counts)                   {text, tone} for the rail badge
 *   familyOf(name)                      the NAME FAMILY rule (a pure string function with a table test)
 *   foldTasks(tasks, {expanded, sessionNames})  owner session → name family → rows
 *   pruneFolds(folds, layout)           the persisted fold map, minus keys no group holds
 *   listToDraw(answer, {whole, folds, stands})   the hub's list with every row a page is about to draw told whole (row B-9a2a);
 *   drawnHeads(jobs, folds) · withWhole(jobs, asked, rows)   its two halves
 *   heldText(digest, {t})               the held-notification sentence, words by the device's own t()
 *   deliveryReasonWords(line, {t})      a Delivery-log line's reason in a person's words (a parked held line; a line that fell at once)
 *   memoryChip(job, t) · memoryEndWords(job, t) · memorySourceWords(job, t) · memoryWords(mb) · memoryFieldValue(job) ·
 *   memorySetValue(job, typed) · memoryCapWords(cap, t) · memoryEffectiveWords(job, t) · nodeHeapWords(job, t) · budgetWords(job, t) ·
 *   budgetRefusalPersonWords(budget, t, {create}) · runLeftWords(run, t)
 *                                       the memory bound's chip, its named end / park, where it comes from (lane jobs-memory-bound);
 *                                       what a run's job left running (round 5)
 *   termOwedNote(job, t, compact)       a stop, a time limit or a marker whose stop signal did not go: the card's standing words (r15478)
 *   publishBlockedNote(job, t)          a service's publish the Ports list refused (held; the port a person's), the card's words (r3228)
 *
 * The client READS `job.ack` (the server computes it over the full record —
 * the snapshot's journal is truncated) and never derives acknowledgement.
 */

const ATTENTION_FAILED = new Set(['failed', 'missed', 'unverified']);
const RUNNING = new Set(['up', 'starting']);

/** What the badge counts a snapshot as. A parked SERVICE (state failed) can
 *  never be acknowledged — it needs a start — so it stays an unacked failure. */
export function attentionOf(j) {
  if (!j) return null;
  if (j.state === 'awaiting-user') return 'awaiting';
  if (!ATTENTION_FAILED.has(j.state)) return null;
  if ((j.kind || 'task') !== 'task') return 'unacked-failure';
  return j.ack && j.ack.acked ? 'acked-failure' : 'unacked-failure';
}

/** The states a ✓ / "Mark all seen" can acknowledge (the same predicate the panel's
 *  row-expand ping used since design §13 rule 1c): a terminal ONE-SHOT the user
 *  has not seen. A service, a running job, an archived record or an already
 *  acknowledged one is never in the batch (2.369.121, owner: 批量已读). */
export const ACKABLE_STATES = Object.freeze(['failed', 'missed', 'unverified', 'interrupted', 'done']);
export function isAckable(j) {
  return !!j && (j.kind || 'task') === 'task' && !j.archived && ACKABLE_STATES.includes(j.state) && !(j.ack && j.ack.acked);
}
/** The ids a batch acknowledgement would change — nothing else is sent. */
export function ackableIds(jobs) { return (jobs || []).filter(isAckable).map((j) => j.id); }

/** THE counter (rule 2): attention = awaiting-user + UNACKNOWLEDGED failures
 *  (red); acknowledged failures are a grey count; running is the calm number. */
export function badgeCounts(jobs) {
  const c = { attention: 0, awaiting: 0, unackedFailed: 0, ackedFailed: 0, failed: 0, running: 0, total: 0 };
  for (const j of jobs || []) {
    c.total++;
    if (RUNNING.has(j.state)) c.running++;
    const a = attentionOf(j);
    if (a === 'awaiting') c.awaiting++;
    else if (a === 'unacked-failure') c.unackedFailed++;
    else if (a === 'acked-failure') c.ackedFailed++;
  }
  c.failed = c.unackedFailed + c.ackedFailed;
  c.attention = c.awaiting + c.unackedFailed;
  return c;
}

/** The rail badge: red `N!` while anything is unacknowledged, amber `N?`
 *  while somebody is awaited, else the running count, else nothing. */
export function badgeText(c) {
  if (!c) return { text: '', tone: null };
  if (c.unackedFailed > 0) return { text: c.attention + '!', tone: 'danger' };
  if (c.awaiting > 0) return { text: c.awaiting + '?', tone: 'warn' };
  return { text: c.running ? String(c.running) : '', tone: null };
}

// ── the NAME FAMILY rule (rule 3) ────────────────────────────────────────
// Strip, until nothing changes: a trailing ` run` (the cron child's name),
// `-r<n>`, `-v<n>[.n…]`, `-<n>[.n…]` and a bare version tail `-<n>.<n>…`.
// A name that would strip to nothing keeps its original spelling.
const FAMILY_TAILS = [/\s+run$/i, /-r\d+$/i, /-v\d+(?:\.\d+)*$/i, /-\d+(?:\.\d+)*$/];
export function familyOf(name) {
  const orig = String(name || '').trim();
  let s = orig;
  for (let i = 0; i < 8; i++) {
    let next = s;
    for (const re of FAMILY_TAILS) next = next.replace(re, '');
    next = next.trim();
    if (next === s) break;
    s = next;
  }
  return s || orig;
}

/** A FAMILY'S FOLD KEY carries no words (lane-redact verify r6): the fold map is persisted in the server's user state
 *  (`jobsPanelFolds`), broadcast to every client and exported with the config — a family is a job's NAME, and a
 *  "Clear content…" of the job never reached a key spelled with it. The key is a digest of the family (FNV-1a, 32 bit):
 *  stable across renders and devices, the same for every job of the family, no word in it. */
export function familyKey(family) {
  let h = 0x811c9dc5;
  const s = String(family || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return 'f:' + h.toString(16).padStart(8, '0');
}
/** A fold key this build writes: a session key (`s:<id>` / `w:<id>` / `manual`) or `<session key>|f:<8 hex>` — an older
 *  build's `<session key>|<family>` holds a job's name and is dropped at load (verify r6). */
export const isFoldKey = (k) => /^(?:s:[^|]*|w:[^|]*|manual)(?:\|f:[0-9a-f]{8})?$/.test(String(k));

const latestAt = (j) => Number((j.run && (j.run.endedAt || j.run.startedAt)) || j.createdAt || 0);
const shortId = (s) => String(s).slice(0, 8);

/** Rule 3. `tasks` = the one-shot snapshots (kind task) in API order;
 *  `expanded` = the user's persisted fold map {groupKey: bool}, applied AFTER
 *  the defaults; `sessionNames` = {conversationId|sessionId → display name}
 *  from the sidebar's own session map. Returns
 *  { sessions: [{key, label:{kind:'name'|'short'|'manual', text}, groups:[…]}], groups: [flat] }
 *  where a group is {key, sessionKey, family, jobs, count, running, awaiting,
 *  failedUnacked, failedAcked, latestAt, defaultExpanded, expanded}. */
export function foldTasks(tasks, { expanded = {}, sessionNames = {} } = {}) {
  const sessions = new Map();
  for (const j of tasks || []) {
    const os = j.ownerSession || {};
    const cid = os.conversationId || null, sid = os.sessionId || null;
    const sessionKey = cid ? 's:' + cid : sid ? 'w:' + sid : 'manual';
    let sess = sessions.get(sessionKey);
    if (!sess) {
      const named = (cid && sessionNames[cid]) || (sid && sessionNames[sid]) || null;
      const label = named ? { kind: 'name', text: String(named) } : cid || sid ? { kind: 'short', text: shortId(cid || sid) } : { kind: 'manual', text: 'manual' };
      sess = { key: sessionKey, label, groups: new Map(), latestAt: 0, count: 0, running: 0, awaiting: 0, failedUnacked: 0, ackable: [] };
      sessions.set(sessionKey, sess);
    }
    const family = familyOf(j.name);
    const gkey = sessionKey + '|' + familyKey(family); // a digest, never the name (the fold map is persisted and broadcast)
    let g = sess.groups.get(gkey);
    if (!g) { g = { key: gkey, sessionKey, family, jobs: [], count: 0, running: 0, awaiting: 0, failedUnacked: 0, failedAcked: 0, latestAt: 0 }; sess.groups.set(gkey, g); }
    g.jobs.push(j); g.count++; sess.count++;
    if (RUNNING.has(j.state)) { g.running++; sess.running++; }
    const a = attentionOf(j);
    if (a === 'awaiting') { g.awaiting++; sess.awaiting++; } else if (a === 'unacked-failure') { g.failedUnacked++; sess.failedUnacked++; } else if (a === 'acked-failure') g.failedAcked++;
    if (isAckable(j)) sess.ackable.push(j.id); // the session header's "Mark all seen" batch (2.369.121)
    const at = latestAt(j);
    if (at > g.latestAt) g.latestAt = at;
    if (at > sess.latestAt) sess.latestAt = at;
  }
  const out = [];
  const flat = [];
  for (const sess of [...sessions.values()].sort((a, b) => b.latestAt - a.latestAt)) {
    const groups = [...sess.groups.values()].sort((a, b) => b.latestAt - a.latestAt);
    for (const g of groups) {
      g.defaultExpanded = g.running > 0 || g.awaiting > 0 || g.failedUnacked > 0;
      g.expanded = Object.prototype.hasOwnProperty.call(expanded || {}, g.key) ? !!expanded[g.key] : g.defaultExpanded;
      flat.push(g);
    }
    // SESSION FOLD (2.369.121, owner: 按会话折叠): a whole session's rows fold
    // behind its header; expanded by default (today's look), the user's
    // persisted choice keyed by the session key applies after.
    const expandedSess = Object.prototype.hasOwnProperty.call(expanded || {}, sess.key) ? !!expanded[sess.key] : true;
    out.push({ key: sess.key, label: sess.label, groups, latestAt: sess.latestAt, count: sess.count, running: sess.running, awaiting: sess.awaiting, failedUnacked: sess.failedUnacked, ackable: sess.ackable, expanded: expandedSess, defaultExpanded: true });
  }
  return { sessions: out, groups: flat };
}

/** The two folds one task stands in: its owner session's, and its name's group there (a press that asks for one job opens both). */
export const foldKeysOf = (j) => foldTasks([j]).sessions.flatMap((s) => [s.key, ...s.groups.map((g) => g.key)]);

/** The persisted fold map must not outlive its groups: keep only the keys
 *  the current layout still holds (a stale key would grow user state without
 *  bound). Returns a NEW object. */
export function pruneFolds(folds, layout) {
  const live = new Set([...(layout && layout.groups || []).map((g) => g.key), ...(layout && layout.sessions || []).map((s) => s.key)]); // group keys AND session keys (2.369.121)
  const out = {};
  for (const [k, v] of Object.entries(folds || {})) if (live.has(k)) out[k] = !!v;
  return out;
}

/** row B-9a2a: the hub tells an ended task as a HEAD (`head: true`: what its folded line, the counts and the ✓ read), and a card draws more than that.
 *  → the ids of the heads that stand in an open group of an open session under these folds: the page asks for these whole before it draws. */
export function drawnHeads(jobs, folds) {
  const open = foldTasks((jobs || []).filter((j) => j.kind === 'task'), { expanded: folds || {} }).sessions.filter((s) => s.expanded).flatMap((s) => s.groups.filter((g) => g.expanded));
  return open.flatMap((g) => g.jobs).filter((j) => j.head).map((j) => j.id);
}
/** …the list with those told whole, each in its place; one asked for and not told is gone since. A row told whole is no head, whatever it says. */
export function withWhole(jobs, asked, rows) {
  const got = new Map((rows || []).map((r) => [r.id, { ...r, head: undefined }])), want = new Set(asked);
  return (jobs || []).filter((j) => !want.has(j.id) || got.has(j.id)).map((j) => got.get(j.id) || j);
}
/** …and the two together: `r` = the hub's answer to ?heads=1; `whole(ids)` asks for these whole (WHOLE_AT_ONCE at the most, the hub's own bound) and answers
 *  as it did; `folds()` = the fold map now; `stands()`: is this still the render that asked? → the answer with a list to draw, a refusal as it came, or null
 *  (the render went). A row told whole can stand in another group than its head did, and open that one: asked again until no drawn row is a head. */
export const WHOLE_AT_ONCE = 200;
export async function listToDraw(r, { whole, folds = () => null, stands = () => true }) {
  let jobs = r.jobs || [];
  for (let ids = drawnHeads(jobs, folds()); ids.length; ids = drawnHeads(jobs, folds())) {
    const parts = Array.from({ length: Math.ceil(ids.length / WHOLE_AT_ONCE) }, (_, i) => ids.slice(i * WHOLE_AT_ONCE, (i + 1) * WHOLE_AT_ONCE));
    const told = await Promise.all(parts.map((p) => whole(p)));
    if (!stands()) return null;
    const not = told.findIndex((a) => !a || a.error);
    if (not >= 0) return told[not];
    jobs = withWhole(jobs, ids, told.flatMap((a) => a.jobs || []));
  }
  return { ...r, jobs };
}

/** B-ef83 unit 2 (c) (主开发 r4606 / r4668): a Delivery-log line's reason in a PERSON's words, en / zh / ja by the device's own t().
 *  A PARKED held line (its journal line carries the verdict's code `heldWhy`; the agent-facing reason keeps it) reads that it is
 *  asked again once the hold clears — true only while it is parked. A line that FELL at once to the stash (`fell`) says its words
 *  wait for the conversation's next turn — nothing asks it again. Else the line's own reason, as before. → string */
export function deliveryReasonWords(line, { t } = {}) {
  const tr = typeof t === 'function' ? t : (s) => String(s);
  if (!line) return '';
  if (line.heldWhy === 'payer-unknown' && line.parked) return tr('Not woken yet — VibeSpace cannot tell now which account this conversation would be billed to; it asks again by itself once it can');   // B-b189
  if ((line.heldWhy === 'picture-next' || line.heldWhy === 'overage-unproven') && line.parked) return tr('Not woken yet — turns nobody typed go one at a time on one account; this one goes by itself once the one before it has answered');   // B-54e3 c3a
  if (['hour-cap', 'day-cap', 'instance-cap'].includes(line.heldWhy) && line.parked) return tr('Not woken yet — the limit for turns nobody typed is used up; it goes by itself, together with whatever else waits for that conversation');   // row B-8c64
  if (line.heldWhy && line.parked) return tr('Not woken yet — VibeSpace could not judge its spending limits just now; it asks again once that clears');
  if (line.fell) return tr('Not woken — the retry park was full; its words wait in the stash for its next turn');
  return line.reason ? String(line.reason) : '';
}
/** The held-notification sentence (5b ①): STRUCTURE in, the device's own
 *  words out. `digest` = the server's heldDigest ({total, byConversation});
 *  `cid` narrows it to one conversation (the chat status-bar chip). */
export function heldText(digest, { t, cid = null } = {}) {
  const tr = typeof t === 'function' ? t : (s, p) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p && p[k] !== undefined ? p[k] : `{${k}}`));
  if (!digest) return '';
  let count = 0, reason = null, sent = 0;   // `sent`: those whose frame was never answered for — the digest's own kind (job-model heldDigest)
  if (cid) { const e = digest.byConversation && digest.byConversation[cid]; if (!e) return ''; count = e.count; reason = e.reason; sent = Number((e.kinds || {}).unanswered) || 0; }
  else {
    count = Number(digest.total) || 0;
    // the most common kind across conversations names the sentence
    const tally = {};
    for (const e of Object.values(digest.byConversation || {})) for (const [k, n] of Object.entries(e.kinds || {})) tally[k] = (tally[k] || 0) + n;
    sent = tally.unanswered || 0; delete tally.unanswered;
    const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
    if (top) reason = Object.values(digest.byConversation || {}).map((e) => e.reason).find((r) => r && r.kind === top[0] && r.unanswered !== true) || { kind: top[0] };
  }
  if (!count) return '';
  const head = count === 1 ? tr('1 notification held') : tr('{n} notifications held', { n: count });
  const kind = (reason && reason.kind) || 'not-reachable';
  let why;
  // sent and never answered for: no resume and no look sends it again by itself (jobs.js noteUnanswered) — said of those alone, by their count, beside the others' own sentence
  if (sent >= count) why = count === 1 ? tr('it was sent and no answer came back, so the agent may have it already; it goes with the conversation’s next prompt or a hand-over') : tr('they were sent and no answer came back, so the agent may have them already; they go with the conversation’s next prompt or a hand-over');
  else if (kind === 'spend-cap') {
    const who = (reason && reason.identity) || tr('this account');
    const cap = reason && reason.cap != null ? reason.cap : null;
    const scope = reason && reason.capUnset === true ? tr('no limit is set for turns nobody typed — set a number')   // B-0a33 (3)
      : reason && reason.why === 'day-cap' ? tr('{who}’s daily ceiling{cap} reached', { who, cap: cap != null ? ` (${cap})` : '' })
      : reason && reason.why === 'instance-cap' ? tr('the instance ceiling{cap} reached', { cap: cap != null ? ` (${cap})` : '' })
      : tr('{who}’s hourly ceiling{cap} reached', { who, cap: cap != null ? ` (${cap})` : '' });
    why = scope + '; ' + tr('delivered with the conversation’s next prompt') + ' · ' + tr('Settings → Spending');
  } else if (kind === 'rate-floor') why = tr('the 30 s per-conversation floor is pacing them; delivered with the conversation’s next prompt');
  else if (kind === 'off') why = tr('auto-notify is off for this conversation');
  else if (kind === 'wrapper-no-steer') why = tr('this session’s agent predates notification steering, so a delivery now would queue a billed turn; delivered with the conversation’s next prompt') + ' · ' + tr('Restart this session to receive notifications without a billed turn');
  else if (kind === 'not-running') why = tr('the conversation was not running; delivered when it next resumes or with its next prompt');
  else if (kind === 'hub-stopping') why = tr('they came as VibeSpace was stopping; delivered when the conversation next runs');
  else if (kind === 'machine-away') why = tr('the machine this conversation runs on cannot be reached; delivered when it replies');   // B-2566's remainder
  else if (kind === 'machine-unpaired') why = tr('its machine was unpaired while these waited; open the conversation to read them');   // r1277 (6): never «when it replies»; r1397 (6): true once paired again
  else if (kind === 'groups-unread') why = tr("VibeSpace cannot read its Task Groups right now — these wait for the Task Groups store; judged at the conversation’s next turn once it reads");   // THE STORE HELD UNREAD (lane bl-windows): its own words on the strip
  else if (kind === 'retrying') why = tr('the agent did not accept it at once; posted again when its turn ends');
  else if (kind === 'not-reachable') why = tr('the agent did not accept it (busy or unreachable); delivered with the conversation’s next prompt or a hand-over');
  else why = tr('the conversation has no live inbox right now; delivered when it next resumes');
  const some = !sent || sent >= count ? '' : ' · ' + (sent === 1 ? tr('1 of them was sent and no answer came back, so the agent may have it already; that one goes with the conversation’s next prompt or a hand-over') : tr('{n} of them were sent and no answer came back, so the agent may have them already; those go with the conversation’s next prompt or a hand-over', { n: sent }));
  return `${head} — ${why}${some}`;
}

// ── THE MEMORY BOUND (lane jobs-memory-bound, F6 of B-7f9e) — the card's words over the snapshot's facts: memoryMb (THE
// LADDER's answer for the next run) · memoryBound (the rung the latest run measured: {mb, by, why}) · run.cause (oom-bound /
// oom) · parkedFor. `t` is the device's translator, handed in (PURE). A size reads the same in every language.
export function memoryWords(mb) {
  const n = Math.max(0, Math.floor(Number(mb) || 0));
  return n < 1024 ? `${n} MB` : `${Math.round((n / 1024) * 10) / 10} GB`;
}
const runsNow = (j) => j.state === 'up' || j.state === 'starting' || j.state === 'awaiting-user'; // the run's own bound is the one in force
/** 主开发 r15478: A STOP STILL OWED — the run's `termOwed` fact {cause, why, tries} in the reader's language, for as long as it stands: no stop
 *  signal has gone, why, how often it was looked at, and the way out (Stop tries at once; the command forces it: it works in the shell of a
 *  VibeSpace conversation alone, said; r15508 (e): so is what a forced stop cannot do, and that a restart forgets it). '' when nothing is owed */
export function termOwedNote(j, t, compact = false) {
  const o = j && j.run && !j.run.endedAt && j.run.termOwed;
  if (!o) return '';
  if (compact) return o.cause === 'force' ? t('Not stopped yet: no kill signal has been sent (looks so far: {n})', { n: o.tries }) : t('Not stopped yet: no stop signal has been sent (looks so far: {n})', { n: o.tries });
  const why = o.why === 'refused' ? t('this machine refused it') : o.why === 'nokill' ? t('this machine\'s older system cannot end all of the job\'s processes in one step, so VibeSpace ends them another way in a few seconds') : o.why === 'record' ? t('its process record has not been read yet') : o.why === 'unread' ? t('its process could not be read just now') : t('this machine\'s list of programs does not answer');
  const what = o.cause === 'limit' ? t('Its time limit passed and could not be enforced. No stop signal has been sent: {why}.', { why })
    : o.cause === 'until' ? t('Its marker was seen, but the job could not be ended. No stop signal has been sent: {why}.', { why })
      : o.cause === 'force' ? t('The forced stop has not gone yet. No kill signal has been sent: {why}.', { why })
        : t('Not stopped yet. No stop signal has been sent: {why}.', { why });
  return [what,
    t('VibeSpace keeps trying by itself (looks so far: {n}). Press Stop to try at once. To force it, run this in the shell of a VibeSpace conversation: {cmd}', { n: o.tries, cmd: `vibespace-job stop ${j.id} --force` }),
    o.why === 'list' ? t('A forced stop reads the same list: where it never answers, end the job by hand on this machine.') : '',
    o.cause === 'stop' || o.cause === 'force' ? t('A restart of VibeSpace forgets this stop.') : ''].filter(Boolean).join(' ');
}
/** r3228 (round whu7689zw): a service's publish the Ports list REFUSED, in the card's words — the list held (unread: published by
 *  itself when it reads), or the port's row a person's (never taken) — '' otherwise. The card draws it (src/lib/jobs-panel.js). */
export function publishBlockedNote(j, t) {
  // B-73c4: its public address is still up (the relay's removal not confirmed) — kept in Ports, where a person retries it; never an agent's to remove
  if (j && j.publishStillUp && !j.publishedUrl) return t('Its public address is still up — it is kept in Ports until the relay confirms its removal.');
  if (!j || !j.publish || j.publishedUrl) return '';
  if (j.publishState === 'held') return t('Not published yet: the list of forwards could not be read. It is published by itself when it reads.');
  if (j.publishState === 'refused' && j.publishRefusal === 'another-service') return t('Not published: port {port} is forwarded for another service that is still running. Stop that one, or give this service another port.', { port: (j.ports || [])[0] });   // r3287: the row is another live service's
  if (j.publishState === 'refused') return t('Not published: port {port} is already forwarded by hand in the Ports panel. Publish it there, or remove that forward and start the service again.', { port: (j.ports || [])[0] });
  return '';
}
/** «4 GB · cgroup» / «4 GB · rlimit» / «unbounded — this host cannot enforce a bound» — '' from a hub that says nothing; a
 *  bound a limit lowered says so (round 3), and WHICH limit (round 4 — the one that contains the job): «6 GB · rlimit · capped
 *  by the instance’s 8 GB limit» · «24 GB · cgroup · capped by the user slice’s 32 GB limit». A live run's are its own proof's. */
/** B-2c5c (4c), 主开发 r4564: a job that runs VibeSpace itself says what its memory bound does to VibeSpace — TRUE TO THE RUNG its latest
 *  run's bound record names (`memoryBound` {by, why}: a scope stopped whole only on the cgroup rung with OOMPolicy=stop; ONE process
 *  in a scope without it; each process's own limit on RLIMIT_DATA); the soft sentence when no record says; '' for none */
export function hubBoundNote(j, t, compact = false) {
  if (!j || !j.runsHub) return '';
  const b = j.memoryBound;
  // r4673: THE RUNG LAW's twin of src/job-model.js boundRungOf (this module imports nothing) — one law, held by test-hub-handed-drop ③'s
  // parity leg (the same records fed to both); a record with no finite size is 'unknown' in both
  const sized = !!b && typeof b.mb === 'number' && Number.isFinite(b.mb) && b.mb >= 1;   // = job-model's finiteMb(mb) > 0 (it floors)
  const rung = !b ? 'unknown' : (b.by === 'none' || b.mb === 0) ? 'none' : !sized ? 'unknown' : b.by === 'cgroup' ? (/OOMPolicy=stop/.test(String(b.why || '')) ? 'whole' : 'process') : b.by === 'rlimit-data' ? 'own' : 'unknown';
  if (rung === 'none') return '';
  if (compact) return rung === 'whole' ? t('Runs VibeSpace: its memory bound ends it whole.') : t('Runs VibeSpace: its memory bound can end it.');
  if (rung === 'whole') return t('This job runs VibeSpace itself: when VibeSpace and its conversations pass this memory bound, they all end together.');
  if (rung === 'process') return t('This job runs VibeSpace itself: past this memory bound the kernel stops one of its processes, which can be VibeSpace or a conversation.');
  if (rung === 'own') return t('This job runs VibeSpace itself: each of its processes has this memory bound as its own limit, and one that passes it gets no more memory — VibeSpace too.');
  return t('This job runs VibeSpace itself: its memory bound can end VibeSpace and the conversations it started.');
}
export function memoryChip(j, t) {
  if (!j || j.memoryMb === undefined || j.memoryMb === null) return '';
  const b = j.memoryBound, live = !!(b && b.mb && runsNow(j));
  if (!j.memoryMb && !live) return t('unbounded — set by the owner');
  if (b && b.by === 'none' && b.mb) return t('unbounded — this host cannot enforce a bound');
  if (b && b.by === 'cgroup' && !b.mb && runsNow(j)) return t('unbounded (the owner set 0) · in its own scope'); // round 5: never «0 MB · cgroup»
  const mb = live ? b.mb : j.memoryMb, cap = live ? b.cap : j.memoryCap;
  const capped = cap && cap.limitMb ? ` · ${memoryCapWords(cap, t)}` : '';
  return (b && b.by !== 'none' ? `${memoryWords(mb)} · ${b.by === 'cgroup' ? 'cgroup' : 'rlimit'}` : memoryWords(mb)) + capped;
}
/** the limit that lowered a bound, named (round 4): the instance (a container's own root), the user slice, or a cgroup by its
 *  name (the hub's own unit …) */
export function memoryCapWords(cap, t) {
  const size = memoryWords(cap && cap.limitMb), of = cap && cap.of;
  if (!of || of === 'instance') return t('capped by the instance’s {size} limit', { size });
  return of === 'user slice' ? t('capped by the user slice’s {size} limit', { size }) : t('capped by {name}’s {size} limit', { name: of, size });
}
/** BESIDE the properties field, read-only (round 4): the bound the next run gets and the limit that lowered the stored one —
 *  «effective 6 GB · the instance’s limit 8 GB»; '' when nothing lowers it (the field itself always shows what is STORED) */
export function memoryEffectiveWords(j, t) {
  const c = j && j.memoryCap;
  if (!c || !c.limitMb) return '';
  const size = memoryWords(c.limitMb);
  const lim = !c.of || c.of === 'instance' ? t('the instance’s limit {size}', { size }) : c.of === 'user slice' ? t('the user slice’s limit {size}', { size }) : t('{name}’s limit {size}', { name: c.of, size });
  return `${t('effective {size}', { size: memoryWords(j.memoryMb) })} · ${lim}`;
}
/** B-d73c: THE HEAP A JOB'S NODE GETS, beside the Memory bound (the snapshot's `nodeHeap`, src/job-model.js nodeHeapOf): a job
 *  that names its memory gives Node 75% of it; its own NODE_OPTIONS naming a heap win; a job that names none keeps Node's own
 *  default — said, with the door that changes it (this very field). '' when unbounded or from an older hub */
export function nodeHeapWords(j, t) {
  const h = j && j.nodeHeap;
  if (!h || !h.mb) return '';
  const size = memoryWords(h.mb);
  if (h.by === 'own') return t('If this job runs a Node program, its heap is {size} — set by the job’s own options', { size });
  if (h.by === 'bound') return t('If this job runs a Node program, its heap is {size} — 75% of the job’s bound', { size });
  if (h.by === 'node-default') return t('If this job runs a Node program, Node’s own default heap under this bound is about {size} — set the memory bound here to give it 75% of the bound', { size });
  return '';
}
/** B-b14a: THE BUDGET'S FACT beside the Memory bound and on the chip's title (the snapshot's `memoryBudget`: numbers only — a
 *  viewer may see none of the holders): the instance's budget for running jobs and what they use, or that it is not judged
 *  right now; '' on a machine with no limit (nothing changes there) */
export function budgetWords(j, t) {
  const b = j && j.memoryBudget;
  if (!b || !b.budgetMb) return '';
  if (b.unmeasured) return t('The instance’s memory budget for jobs: {budget} — not judged right now: the memory of {n} running job(s) could not be read', { budget: memoryWords(b.budgetMb), n: b.unmeasured });
  const fact = t('The instance’s memory budget for jobs: {budget} — {used} in use by {n} running job(s)', { budget: memoryWords(b.budgetMb), used: memoryWords(b.usedMb || 0), n: b.running || 0 });
  return b.askHalf ? `${fact} · ${t('This job names no memory: its start is judged at {ask}, half the budget', { ask: memoryWords(b.askMb) })}` : fact;   // r924: what this job's start is judged with
}
/** B-b14a: THE PERSON'S REFUSAL — a press of Start / Restart, or a create — every holder by name (the person sees every job),
 *  this job's bound and the recipe; `create`: nothing was created */
export function budgetRefusalPersonWords(b, t, { create = false } = {}) {
  const hs = Array.isArray(b && b.holders) ? b.holders : [];
  const holders = hs.slice(0, 4).map((h) => `${String(h.name || h.id).slice(0, 40)} ${memoryWords(h.mb)}`).join(', ') + (hs.length > 4 ? ', …' : '');   // each name bounded like the agent's (round wh9e7xe8i)
  const p = { budget: memoryWords(b.budgetMb), used: memoryWords(b.usedMb), n: hs.length, holders, asked: memoryWords(b.askedMb), room: memoryWords(b.roomMb) };
  const half = b.halved ? ' ' + t('This job names no memory: its start is judged at {ask}, half the budget — it would run under {bound}.', { ask: memoryWords(b.askedMb), bound: memoryWords(b.boundMb) }) : '';   // r924: what it was judged with
  if (create) return (b.roomMb >= 256 ? t('Not created: the instance’s memory budget for jobs is {budget}, and {used} of it is in use by {n} running job(s) ({holders}); this job asks {asked}. Stop one of them, or give this job a memory bound of {room} or less.', p) : t('Not created: the instance’s memory budget for jobs is {budget}, and {used} of it is in use by {n} running job(s) ({holders}); this job asks {asked}. Stop one of them first.', p)) + half;
  return (b.roomMb >= 256 ? t('Not started: the instance’s memory budget for jobs is {budget}, and {used} of it is in use by {n} running job(s) ({holders}); this job asks {asked}. Stop one of them, or lower this job’s memory bound to {room} or less.', p) : t('Not started: the instance’s memory budget for jobs is {budget}, and {used} of it is in use by {n} running job(s) ({holders}); this job asks {asked}. Stop one of them first.', p)) + half;
}
/** WHAT A RUN'S JOB LEFT RUNNING (round 5 — the ruling of 2026-10-27: a job's scope IS the job): a task's were stopped (by
 *  force past the grace), a service's kept while it runs — «left 1 running — stopped; to keep a daemon, run it as a service
 *  job»; round 6: what the engine stopped later says when (`cleared` — this device's clock: «left 1 running — stopped at
 *  14:05», never «kept» once they are gone), and a task's processes that left its group are said, not stopped — unless a STOP ended
 *  them (B-7ca1: `outside`, «· 1 of them outside its group»); '' when it left
 *  nothing */
export function runLeftWords(run, t, stamp = null) {
  const l = run && run.left;
  if (!l || !(l.n > 0 || l.escaped > 0)) return '';
  // the instant in the page's one format (the panel hands in page-time's stampAt — this module imports nothing); the fallback
  // is for a PURE caller with no page
  // page-time: a PURE module's fallback when no stamp is handed in
  const hhmm = typeof stamp === 'function' ? stamp : (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const sh = l.short > 0 ? ` · ${t('{n} got less than the full grace', { n: l.short })}` : ''; // round 8: first seen after the stop
  // B-e212 (主开发 r8008): what a process that heard the stop started — its own work in the grace — and of those, what its close ended
  const sp = l.spared > 0 ? ` · ${t('{n} left to finish within the grace', { n: l.spared })}${l.sparedEnded > 0 ? ` · ${t('{n} ended at the grace\'s close', { n: l.sparedEnded })}` : ''}` : '';
  if (l.cleared) return t('left {n} running — stopped at {time}', { n: l.n, time: hhmm(l.cleared) }) + sh + sp;
  if (l.gone) return t('left {n} running — had already ended by {time}', { n: l.n, time: hhmm(l.gone) }); // round 7: nothing was stopped
  if (l.kept) return t('left {n} running — kept: the service’s until it stops or starts again', { n: l.n });
  const esc = l.escaped > 0 ? t('{n} left its group — not stopped; run it as a service job', { n: l.escaped }) : '';
  if (!(l.n > 0)) return esc;
  // round 7: the advice once — beside what left its group, the stopped ones are said plain
  const out = l.outside > 0 ? ` · ${t('{n} of them outside its group', { n: l.outside })}` : '';   // B-7ca1: a task's stop ended what left its group too
  if (esc) return `${l.force ? t('left {n} running — stopped by force', { n: l.n }) : t('left {n} running — stopped', { n: l.n })}${out}${sh}${sp} · ${esc}`;
  return (l.force ? t('left {n} running — stopped by force; to keep a daemon, run it as a service job', { n: l.n }) : t('left {n} running — stopped; to keep a daemon, run it as a service job', { n: l.n })) + out + sh + sp;
}
/** B-1217 (主开发 r5932 (c)): WHAT A RUN's STOP COULD NOT LOOK AT — one sentence a cause, on the run's own line (never an alarm): a
 *  record past its rows or a walk cut at its bound — «could not look at N processes it started»; the machine's last look cut — «could
 *  not check the whole machine for a process that left it at once» (ordinary on a busy machine); '' when it looked at everything */
export function runReachWords(run, t) {
  const r = run && run.reach;
  if (!r) return '';
  const a = [];
  if (r.unseen === 1) a.push(t('its stop could not look at 1 process it started — it may still be running'));   // r6110 (d): one process, as the journal says it
  else if (r.unseen > 1) a.push(t('its stop could not look at {n} processes it started — they may still be running', { n: r.unseen }));
  else if (r.walkCut) a.push(t('its stop could not look at every process it started — some may still be running'));
  if (r.lookCut) a.push(t('its stop could not check the whole machine for a process that left it at once'));
  const dp = Array.isArray(r.doubtPids) && r.doubtPids.length ? r.doubtPids.join(', ') : '', more = dp ? Math.max(0, r.doubt - r.doubtPids.length) : 0;   // r9010 (c): with its numbers (an older record has none); r9097 (4): «and N more» as the log says it
  if (r.doubt === 1 && dp) a.push(t('1 process not stopped (pid {pids}): not proven the job\'s — it may still be running', { pids: dp }));
  else if (r.doubt > 1 && dp && more) a.push(t('{n} processes not stopped (pid {pids} and {more} more): not proven the job\'s — they may still be running', { n: r.doubt, pids: dp, more }));
  else if (r.doubt > 1 && dp) a.push(t('{n} processes not stopped (pid {pids}): not proven the job\'s — they may still be running', { n: r.doubt, pids: dp }));
  else if (r.doubt === 1) a.push(t('1 process not stopped: not proven the job\'s — it may still be running'));   // B-25a2 (r8125 (a); 主开发 r8908 (2))
  else if (r.doubt > 1) a.push(t('{n} processes not stopped: not proven the job\'s — they may still be running', { n: r.doubt }));
  return a.join(' · ');
}
/** the NAMED end the card says beside the state — the park first (it is why the job no longer runs) */
export function memoryEndWords(j, t) {
  if (!j) return '';
  if (j.parkedFor === 'memory') return t('parked: out of memory twice — raise its bound or fix the job');
  const c = j.run && j.run.cause;
  if (c === 'oom-bound') return t('stopped: used more than {size}', { size: memoryWords((j.memoryBound && j.memoryBound.mb) || j.run.memoryMb || j.memoryMb) });
  if (c === 'oom') return t('killed: the instance ran out of memory');
  return '';
}
/** the properties field: the job's OWN stored bound EXACTLY (acceptance round 2 — a rounded 0.1 GB written back changed it):
 *  a whole GB as «4G», anything else in MB («1536M», «1000M»), «0» = unbounded; '' when the job has none (the ladder's). The
 *  STORED value — the asked one — never the effective bound a cap lowered it to (round 4: a stored 16G showed «6G», a stored 0
 *  «6G», and typing 6G wrote nothing); the effective one stands beside it (memoryEffectiveWords) */
export function memoryFieldValue(j) {
  if (!j || j.memorySource !== 'job') return '';
  const mb = Math.max(0, Math.floor(Number(j.memoryAskedMb ?? j.memoryMb) || 0));
  return !mb ? '0' : mb % 1024 === 0 ? `${mb / 1024}G` : `${mb}M`;
}
/** Set: what to write — null when the field still says what is STORED (nothing changes, nothing is written — compared with
 *  the stored value only, never the effective one); '' = back to the ladder (`inherit`) */
export function memorySetValue(j, typed) {
  const v = String(typed == null ? '' : typed).trim();
  return v === memoryFieldValue(j) ? null : (v || 'inherit');
}
/** where the bound comes from, for the properties row */
export function memorySourceWords(j, t) {
  const s = j && j.memorySource;
  return s === 'job' ? t('its own') : s === 'setting' ? t('your setting') : s === 'cluster' ? t('the cluster’s default') : t('the default');
}
