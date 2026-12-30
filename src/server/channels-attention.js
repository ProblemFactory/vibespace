'use strict';
/**
 * THE FIRST SCREEN'S JUDGED ROWS (lane decision-attention, D2 of docs/design-decision-api.zh.md §2.3 / §2.4) — ORCH,
 * created by the channels engine (src/server/channels-engine.js), which hands it the rows it draws.
 *
 *  · THE CANDIDATES: a first-screen row no FACT tag claims (PURE `FO.judgeCandidate` — the facts are free and
 *    stronger: a fact-tagged row is never sent, not once), its newest message inside 24 h and not the owner's own, of
 *    an account not marked "never judge" (`rec.judge === 'never'`), not labeled by the person for that message, and
 *    not already judged under the SAME memo material (use · row · lastAt · rubric v · the person's block · the examples);
 *  · THE CALLS: ONE record per call (D1's probe, 2026-10-12: five records in one call changed the needs_now verdicts
 *    — agreement 12/20 — for a 9 % token saving), every rubric question in that one call, through D1's engine
 *    `judge('attention', …)` — the ONE caller, its memo (a redraw, a reopen, a restart never re-bill), its budget, its
 *    walls. A QUEUE, at most CONCURRENCY in flight, every row asked AGAIN as it is now right before its call, and once more by the
 *    engine when the call's reservation is on disk (`stands`: a row handed over in that write is not sent); a refusal that holds for every row (no key, a switch off, the
 *    day's budget, the hour's cap, a backoff) empties the queue — the next read queues again;
 *  · ASYNC: the rows are drawn first; a verdict is patched in by ONE partial broadcast of its row (`notify([key])`) —
 *    the first screen never waits on a judgment (the scale law);
 *  · THE VERDICT a row keeps: `{p, clauses, rubricV, lastAt, source}` (PURE `M.judgedOf`); the row's `judged` view adds
 *    the CURRENT threshold (the setting `decision.threshold`) and the person's label — the tag is `FO.judgedTag`'s;
 *  · THE EXAMPLES: data/decision-examples.json (0600, tmp + rename; THIS module is its ONE writer) — a "needs" / "not"
 *    on a judged row is a labeled example (`M.exampleOf`: the record's digest ≤ 200 characters, the label, the clauses,
 *    when), the newest 200 kept, the newest 12 in every input; a "not" drops the tag at once (the label wins), and the
 *    examples hash in the memo material means the next scan judges again with it. A label leaves this hub only while its
 *    ACCOUNT may be judged (`givenNow`: the judgments', both drafts' and the memo key's one door — row B-6a35, 主开发 r17907);
 *  · THE DRAFT ("Draft from my recent decisions"): D1's catalogue asked of the newest labeled examples (one call each,
 *    memoised), `M.criteriaProposal` PROPOSES lines for the person's own block — never applied by itself;
 *  · THE TEXT-MODEL DRAFT (lane rule-learning, design q-037 P0 — 「从我的判定起草」, only on an OpenRouter row with a key):
 *    `learnDraft` hands the text model (D1's `textModel`, src/server/text-model-client.js) ONLY what the judge already
 *    saw — `M.examplesForInput` (the digests, ≤ 60) + the block — through PURE `RL.buildLearnInput`, and answers the
 *    normalized PROPOSAL + the card's table; nothing is written here (the card's Save goes through the settings door);
 *  · THE FACTS (lane decision-attention-facts): each record carries a facts line FIRST (PURE `M.attentionFacts` — counts,
 *    kinds, ages, never a name) from the engine's `facts()` — taken ONCE per scan (a drain from the first queued row
 *    until the queue is empty and nothing flies), each row's read at its call after the facts are current (B-0f37: the
 *    duplicate-inbox map is kept current by the index's touch hook, built once in slices after a start) — and the tail's
 *    own flags (an @ of the owner: the at-you rule's `FO.atYouOf` / `FO.mentionsSelf`; a reply to the owner's
 *    message; the newest mail's `automated` level). The facts are input, NOT memo material: they move with every read,
 *    so a row is judged again on a new message, never on a new read. The body is what the reader has not read
 *    (`tailOf(v, {since: readAt, limit: 12})`), mail trimmed; `matters` is asked only when the person's block is
 *    non-empty;
 *  · IMPLICIT LABELS (the switch `decision.implicitLabels`, OFF by default — nothing is written while it is off): at
 *    most once an hour (the examples hash is memo material: a batch of new examples re-judges the candidates once,
 *    not per example), a verdict the owner answered within 24 h ⇒ a "needs" example, a listed one left unopened and
 *    unanswered for 24 h ⇒ "not" (`M.implicitLabel`), `source: 'implicit'`; the person's own labels win, go first and
 *    are never replaced by one. A verdict's `at` is when it landed (a memo answer after a restart starts it again).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const M = require('../decision-model.js');
const { accountOfKey } = require('../channel-record.js');   // a key's account by its whole id, split in one place
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // 主开发 r3005 (the content stores): decision-examples.json under the store-read law
const EX_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.examples === undefined || Array.isArray(v.examples));
const FO = require('../channel-focus.js');
const RL = require('../rule-learning.js');   // lane rule-learning: the block drafter's input + its proposal (PURE)

const CONCURRENCY = 3;          // calls in flight at most
const PER_HOUR = 60;            // attention calls an hour at most (design §2.4)
const QUEUE_MAX = 500;
const KICK_MS = 200;            // a burst of reads queues ONE drain
const VERDICTS_MAX = 5000;
const DRAFT_EXAMPLES = 30;
const LEARN_EVERY_MS = 3600e3;   // the implicit-label pass, at most once an hour
// a refusal no other row would escape — the queue is emptied, the next read queues again (+ the row stops: a refused
// key, plan or request shape — lane decision-vendor-hygiene)
const STOP = Object.freeze(['plugin-off', 'feature-off', 'no-key', 'daily-budget', 'per-hour', 'backoff', 'over-ceiling', ...M.ROW_STOPS]);
const hash16 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);

function create({ dataDir, decision = null, serverSetting = () => undefined, now = () => Date.now(), tailOf = () => [], notify = () => { },
  accountNever = () => false, accountsSaid = () => null, viewNow = null, log = console, policy = () => null, facts = () => () => ({}), factsOff = () => { }, rowState = () => null, writer = null } = {}) {
  const FILE = path.join(dataDir, 'decision-examples.json');
  // THE STORE-READ LAW (主开发 r3005, the content stores; src/store-read-hold.js). The release read ANY failure as «no label» and the
  // person's next Needs / Not wrote over the file: every label taught to the attention judge gone. HELD: a label is refused by name
  // (labels_unread), the hourly implicit pass and the rule draft wait, the judge runs with no examples (as on a first day) — nothing
  // is written over the file, it is read again off the loop. Torn bytes are kept aside once per content, then it starts empty. NO
  // REMOVER reads its silence: an example leaves only by the EXAMPLES_KEPT bound inside this store.
  const hold = HOLD.create({
    file: FILE, valid: EX_SHAPE, code: 'labels_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read the labels you taught right now (${h.code}); it reads them again by itself every few minutes. No label is lost: nothing is written over them, and a new Needs / Not label waits until it reads`,
    log: (s) => { try { log.warn('[attention] ' + s); } catch { } },
    onLift: (v) => { examples = fromDoc(v); },
  });
  let examples = readExamples();
  const verdicts = new Map();   // row key → {p, clauses, rubricV, lastAt, source, mk}
  const queue = new Map();      // row key → the rowView it was queued with
  const flying = new Set();     // row keys whose call is in flight (a read meanwhile must not queue them again — one call per row)
  let inFlight = 0, timer = null, lastWhy = null;
  const stats = { calls: 0, memo: 0, refused: 0, scans: 0, implicit: 0, factsHalf: 0 };
  let scanFacts = null;   // the engine's facts of THIS scan (built once at its first call, dropped when the scan ends)
  let learnedAt = -Infinity;
  // lane attention-policy: the owner's readout — "today: judged N · M needed you" (the local day, counted where a verdict lands)
  let today = { day: null, judged: 0, hits: 0 };
  const todayNow = () => { const day = M.dayOf(now(), new Date(now()).getTimezoneOffset()); if (today.day !== day) today = { day, judged: 0, hits: 0 }; return today; };
  // lane attention-policy: a fact whose rule the owner switched off claims nothing — the judge may see that row
  const pol = () => { try { return policy() || null; } catch { return null; } };

  function fromDoc(j) { return (Array.isArray(j && j.examples) ? j.examples : []).filter((x) => x && typeof x.key === 'string' && M.VERDICTS.includes(x.verdict)).slice(0, M.EXAMPLES_KEPT); }
  function readExamples() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: EX_SHAPE });
    return hold.start(a0) === 'data' ? fromDoc(a0.value) : [];
  }
  // B-574d slice «channels-small-stores» (lane nl-journals, 主开发 r4939): THE STORE WRITER (src/store-writer.js — its thread does the temp,
  // the write, the SYNC and the rename). The implicit learning is a TICK's save: handed only (off the loop, the bytes made at the write).
  // B-574d family 4, slice S-channels (lane lg-providers, 主开发 r12116 / r12121): A PERSON's label AWAITS its landing, it never holds
  // the loop for it (one writer for the file, never a second road beside it) — the writer's durable() REPLY ROAD (landLabel): `then`
  // ONCE, inside the writer's own settle (at the hub's stop, inside the exit's flush), within the bound its synchronous flush had (R1:
  // the writer's sync bound, a third of the stop grace). false when it is not on disk — the label is kept in memory and written again
  // by the writer. Held: nothing written.
  const SW = () => writer || require('../store-writer.js').storeWriter();
  /** the file handed to the writer → true; false: nothing handed (held, or its first write's second name: nothing written over it) */
  // r12388 (2) (主开发's class hunt — in the release too): THE FIRST LANDING after a start that read the file «not there» (a storage that
  // answered late) is an EXCLUSIVE create (the hold's mark, as the sibling stores land): a file that appeared meanwhile — every label the
  // person taught — is never written over by a list of one; the writer meets it (EEXIST) and the store holds «appeared», reads it again
  // off the loop and adopts it (onLift)
  function save() {
    if (!hold.writable('a label')) return false;   // held: nothing written over it (a label is refused by name before)
    SW().dirty(FILE, { name: 'decision-examples.write', mode: 0o600, ...hold.firstLanding(), produce: () => JSON.stringify({ v: 1, examples }), onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); } });
    return true;
  }
  /** a PERSON's label on disk → `then(landed)` ONCE, inside the writer's own settle (a durable() that threw: not on disk). A save not
   *  handed (the store refuses its write without being held: its first write's second name) is NOT landed (r12387); nor is a writer with
   *  no reply road (r12122 (2)): «landed» is never a default. */
  function landLabel(then) {
    let said = false;
    const end = (ok) => { if (said) return; said = true; then(ok === true); };
    if (!save()) { end(false); return; }
    const W = SW();
    if (typeof W.durable !== 'function') { end(false); return; }
    let bound = null;
    try { bound = typeof W.flushDeadline === 'function' ? W.flushDeadline() - W.flushDeadline(0) : null; } catch { bound = null; }
    // the answer road first (inside the writer's settle); its promise too (a writer that answers only by its promise) — whichever first, once
    try { const pr = W.durable(FILE, { ...(Number.isFinite(bound) && bound > 0 ? { timeoutMs: bound } : {}), press: true, answer: end }); if (pr && typeof pr.then === 'function') pr.then(end, () => end(false)); } catch { end(false); }
  }
  const setting = (k) => { try { return serverSetting(k); } catch { return undefined; } };
  // B-dfa4 (the owner's hub, every hold over a second for five hours: the plugin's settings rebuilt once PER INDEXED
  // CONVERSATION per walk — 11.6 s in 3 holds, from firstRead / attnCount / the focus filter / clockCensus / attentionTail):
  // WHAT CANNOT CHANGE INSIDE ONE SYNCHRONOUS WALK IS READ ONCE PER WALK. A walk is a SCOPE its caller marks
  // (`walk(fn)`: fn runs synchronously, the judge's switch and threshold are read once inside it and dropped when it
  // returns or throws); every read outside a walk is fresh — a settings write and a read in the same tick see the write
  // (the first cure kept them to the next microtask: a write between two reads of one tick was missed — the suite's
  // threshold and feature-off legs, red on the test machine)
  let walkDepth = 0, walkKept = null;
  const walkRead = () => {
    if (walkDepth && walkKept) return walkKept;
    const v = { on: onNow(), threshold: M.attentionThreshold(setting('decision.threshold')) };
    if (walkDepth) walkKept = v;
    return v;
  };
  function walk(fn) {
    walkDepth++;
    try { return fn(); } finally { walkDepth--; if (!walkDepth) walkKept = null; }
  }
  const threshold = () => walkRead().threshold;
  const userBlock = () => M.userBlockOf(setting('decision.attentionBlock'));
  const hasBlock = () => userBlock().trim() !== '';
  /** Is the attention use switched on (the plugin + its feature)? The key and the budget are the engine's to judge. */
  function onNow() {
    try { const s = decision && typeof decision.settings === 'function' ? decision.settings() : null; return !!(s && s.pluginOn && s.features && s.features.attention); } catch { return false; }
  }
  function on() { return walkRead().on; }
  /** WHICH LABELS MAY LEAVE (row B-6a35, 主开发 r17907): a label holds its row's title and the first line of its message, so «never judge
   *  this account» is asked of it too, by every road it leaves by: a judgment's examples, both drafts, and the memo's key. A label stays on
   *  the disk and goes nowhere while its account says never, is no longer here (or another came under its id since: the label is older than
   *  its link), or cannot be told. `accountsSaid` → each account's whole id → since when it is here, or null for never. As it
   *  stands when asked: one look at the accounts for a whole list */
  function mayLeave() {
    let said = null;
    try { said = accountsSaid(); } catch { said = null; }
    return (x) => { const id = said && x ? accountOfKey(x.key, said) : null, since = id === null ? null : said.get(id); return Number.isFinite(since) && (Number(x.at) || 0) >= since; };
  }
  const givenNow = () => examples.filter(mayLeave());
  const memoParts = (key, lastAt, given) => ({ id: key, lastAt, userBlock: hash16(userBlock()), examples: hash16(JSON.stringify(M.examplesForInput(given))) });
  const labelOf = (key, lastAt) => { const x = examples.find((e) => e.key === key); return x && x.lastAt === lastAt ? x.verdict : null; };

  /** The row's `judged` view (null: nothing to say) — the verdict on THIS message, the current threshold, the label. */
  function judgedFor(en, rec = null) {
    if (!en || !en.key || (rec ? rec.judge === 'never' : accountNever(en.adapterId))) return null;
    if (!decision || !on()) return null;   // lane attention-policy: the judge's switch off (「只用固定规则」) ⇒ no judged row stays listed
    const lastAt = Number(en.lastAt) || 0;
    const label = labelOf(en.key, lastAt);
    const v = verdicts.get(en.key);
    const base = v && v.lastAt === lastAt ? v : null;
    if (!base && !label) return null;
    return { p: base ? base.p : null, clauses: base ? base.clauses : [], source: label === 'needs' ? 'you' : 'judge', rubricV: M.RUBRIC.version, lastAt, threshold: threshold(), ...(label ? { label } : {}) };
  }
  const viewOf = (en, rec = null) => { const j = judgedFor(en, rec); return j ? { judged: j } : {}; };
  /** B-dfa4 cut 2: every row key the judge holds a verdict or a label for — `judgedFor` is null for any other row (the
   *  engine's kept first read reads exactly these fresh each time, never every row). Empty while the judge is off. */
  function judgedKeys() {
    if (!decision || !on()) return [];
    const out = new Set(verdicts.keys());
    for (const e of examples) if (e && typeof e.key === 'string' && e.key) out.add(e.key);
    return [...out];
  }

  /** The rows a read built: queue the candidates (cheap — no I/O here; the drain runs after a short delay). */
  function note(views) {
    if (!decision || !on()) { try { factsOff(); } catch { } return 0; }   // B-0f37 follow (r5106 (1)): the judge off keeps no facts map
    const t = now();
    learn(t);
    let n = 0, given = null;   // the labels that may leave: one look a walk
    for (const v of Array.isArray(views) ? views : []) {
      if (!v || !v.key || queue.has(v.key) || flying.has(v.key) || queue.size >= QUEUE_MAX) continue;
      if (accountNever(v.adapterId) || !FO.judgeCandidate(v, t, pol())) continue;
      const lastAt = Number(v.lastAt) || 0;
      if (labelOf(v.key, lastAt)) continue;
      const have = verdicts.get(v.key);
      if (have && have.lastAt === lastAt && have.mk === M.memoMaterial('attention', memoParts(v.key, lastAt, given || (given = givenNow())))) continue;
      queue.set(v.key, v); n++;
    }
    if (queue.size && !timer) { timer = setTimeout(() => { timer = null; drain(); }, KICK_MS); if (timer.unref) timer.unref(); }
    return n;
  }
  function drain() {
    while (inFlight < CONCURRENCY && queue.size) {
      const [key, v] = queue.entries().next().value;
      queue.delete(key);
      inFlight++; flying.add(key);
      judgeOne(v).catch((e) => log.warn?.(`[decision] attention: ${e && e.message}`)).finally(() => { inFlight--; flying.delete(key); drain(); if (!queue.size && !inFlight) scanFacts = null; });
    }
  }
  /** The engine's facts of THIS scan — taken at its first call, dropped when it ends; B-0f37 (lane bl-loop-a, 主开发 r5035): the
   *  engine's view reads the index AT THE CALL (its duplicate-inbox map kept current by the index's touch hook) — a row a later
   *  poll queued is judged with the facts of its own moment, never the scan's first. */
  function scanOf() {
    if (!scanFacts) { try { scanFacts = facts() || (() => ({})); } catch { scanFacts = () => ({}); } stats.scans++; }
    return scanFacts;
  }
  function rowFacts(v) {
    const f = scanOf();
    try { return f(v) || {}; } catch { return {}; }
  }
  /** B-0f37: the facts CURRENT before a row is read — the engine's map may be landing (built in slices after a start, walked
   *  again after a whole-map touch): a provider with `ready()` is awaited; one without answers at once */
  function factsReady() {
    const f = scanOf();
    if (typeof f.ready !== 'function') return null;
    try { return Promise.resolve(f.ready()).catch(() => false); } catch { return null; }
  }
  /** The row's facts line: the scan's facts `c` + the tail's own flags (an @ of the owner, a reply to them, the newest
   *  mail's `automated` level) — never a name. */
  function factsFor(v, tail, c) {
    const t = now(), line = Number(c.readAt) || 0;
    const shown = line > 0 && tail.some((r) => Number(r.at) > line) ? tail.filter((r) => Number(r.at) > line) : tail.slice(-M.TAIL_SENT);
    const newest = [...tail].reverse().find((r) => r && !r.self) || null;
    const ctx = { ...c, now: t, mentioned: FO.atYouOf(v, t) > 0 || shown.some((r) => r && r.atYou), replyToSelf: shown.some((r) => r && r.toSelf), automated: newest ? newest.automated || null : null };
    return { line: M.attentionFacts(v, ctx), ctx };
  }
  async function judgeOne(queued) {
    // B-0f37: the facts current FIRST (a wait, never a paid call), then the row and its facts read in one synchronous run
    // r5106 (2): a map the engine knows is HALF (its walks kept meeting whole-map touches) is never read as current — the row is not
    // judged now (no paid call; a later read queues it again, and its wait walks the map again)
    { const w = factsReady(); if (w && (await w) === 'half') { stats.factsHalf++; return; } }
    // THE ROW AS IT IS NOW, asked again right before the call: a row queued by an earlier read may since have been
    // handed to an agent, answered by the owner or labeled (the census caught a hand-over landing between the two)
    const v = typeof viewNow === 'function' ? viewNow(queued.key) : queued;
    const lastAt = Number(v && v.lastAt) || 0;
    const judged = (x) => !!x && FO.judgeCandidate(x, now(), pol()) && !labelOf(x.key, lastAt);
    if (!judged(v) || accountNever(v.adapterId)) return;
    const given = givenNow(), mp = memoParts(v.key, lastAt, given);
    const block = hasBlock();
    const c = rowFacts(v), since = Number(c.readAt) || 0;
    let tail = [];
    try { tail = tailOf(v, { since, limit: since > 0 ? M.UNREAD_SENT : M.TAIL_SENT }) || []; } catch { tail = []; }
    const f = factsFor(v, tail, c);
    const parts = { rubric: M.rubricText({ hasBlock: block }), userBlock: userBlock(), examples: M.examplesForInput(given), ...M.attentionRecord(v, tail, f.line, { since: f.ctx.readAt, unread: f.ctx.unread, mail: !!f.ctx.mail }) };
    const r = await decision.judge('attention', parts, { questions: M.rubricQuestions({ hasBlock: block }), memo: mp, accountNever: () => accountNever(v.adapterId), stands: () => judged(typeof viewNow === 'function' ? viewNow(v.key) : v) && given.every(mayLeave()), perHour: PER_HOUR });
    if (r && r.why === M.RECORD_GONE) { if (!given.every(mayLeave())) queue.set(v.key, v); return; }   // handed over, answered or labeled while the call was being reserved: as if it had been so before; a label's account set to never in it: asked again without that label
    if (!r || !r.ok) { lastWhy = r ? r.why : 'no-answer'; stats.refused++; if (STOP.includes(lastWhy)) queue.clear(); return; }
    lastWhy = null;
    if (r.memo) stats.memo++; else stats.calls++;
    const j = M.judgedOf(r.answers, lastAt, { hasBlock: block });
    verdicts.delete(v.key);
    verdicts.set(v.key, { ...(j || { p: null, clauses: [], rubricV: M.RUBRIC.version, lastAt, source: 'judge' }), mk: M.memoMaterial('attention', mp), at: now() });
    while (verdicts.size > VERDICTS_MAX) verdicts.delete(verdicts.keys().next().value);
    const hit = !!(j && FO.judgedTag({ ...j, threshold: threshold() }, lastAt));
    const d = todayNow(); d.judged++; if (hit) d.hits++;
    if (hit) notify([v.key]);
  }

  /** "Needs" / "Not" on a judged row: a labeled example (the ONE write), the row re-drawn once it is on disk (or said not on disk).
   *  → a promise of the answer; `reply(answer)` (the route's) is called ONCE with it — a refusal at once, a label inside the writer's
   *  own settle (S-channels: at the hub's stop inside the exit's flush, where a promise's .then never runs). */
  function label(key, lastAt, verdict, view, { reply = null } = {}) {
    let out = null;
    const p = new Promise((r) => { out = r; });
    const say = (a) => { out(a); if (reply) { try { reply(a); } catch (e) { try { log.warn(`[attention] a label's answer could not be sent (${(e && e.message) || e})`); } catch { } } } return p; };
    if (hold.held()) return say({ ok: false, code: 'labels_unread', error: hold.words(), status: 503 });   // r3005: held — refused by name
    if (!M.VERDICTS.includes(verdict)) return say({ ok: false, code: 'bad-request', error: 'label must be needs or not' });
    if (!view) return say({ ok: false, code: 'not-found', error: 'no such conversation' });
    const at = Number(lastAt) || Number(view.lastAt) || 0;
    let tail = [];
    try { tail = tailOf(view) || []; } catch { tail = []; }
    const v = verdicts.get(key);
    const ex = M.exampleOf({ ...M.attentionRecord(view, tail), key, lastAt: at }, verdict, v && v.lastAt === at ? v.clauses : [], now());
    examples = M.addExample(examples, ex);
    const n = examples.length;   // what THIS label made (a press meanwhile answers its own)
    // S-channels: the row re-drawn and the answer AFTER the landing, in today's order (the notice, then the answer); between the hand
    // and the landing another label, the tick's implicit pass or a second page's press may run — each hands the newest state, each
    // answers by its own version (an older write landing never stands for it)
    landLabel((landed) => {
      try { notify([key]); } catch (e) { try { log.warn(`[attention] the labeled row was not re-drawn (${(e && e.message) || e})`); } catch { } }
      // r12488 (主开发's short round on the follow — THE MUST): A LABEL WHOSE LANDING MET A HELD STORE IS NOT KEPT. Where the landing missed
      // AND the store is held at the answer (the first landing met a file that APPEARED: the writer tells the store first, store-writer.js
      // appearedHere), the lift adopts the file (onLift) and this label leaves memory — nobody writes it: the answer is the hold's own
      // refusal by name (nothing was written over the labels; press again once they are read), never «kept and written again»
      if (!landed && hold.held()) say({ ok: false, code: 'labels_unread', status: 503, label: verdict, error: `${hold.words()} — this label was not kept: press it again once the labels are read` });
      // B-574d: a label not on disk is said BY NAME (not-durable — the page words it): kept in memory, the writer writes it again
      else if (!landed) say({ ok: false, code: 'not-durable', status: 503, notOnDisk: true, label: verdict, examples: n, error: 'the label was made, but data/decision-examples.json is not on disk yet (the storage did not write it) — it is kept and written again' });
      else say({ ok: true, label: verdict, examples: n });
    });
    return p;
  }

  /** IMPLICIT LABELS (the switch, off by default): at most once an hour, every kept verdict asked `M.implicitLabel`
   *  against the row as it is now (`rowState`: readAt, selfAt) — one example per verdict, the person's own label wins. */
  function learn(t = now()) {
    if (hold.held()) return 0;   // r3005: held — no implicit label into an unread list
    if (setting('decision.implicitLabels') !== true || t - learnedAt < LEARN_EVERY_MS) return 0;
    learnedAt = t;
    let n = 0;
    for (const [key, v] of verdicts) {
      if (v.learned || !(Number(v.at) > 0) || v.p === null) continue;
      if (examples.some((x) => x.key === key && x.source !== 'implicit')) { v.learned = true; continue; }
      let row = null;
      try { row = rowState(key); } catch { row = null; }
      if (!row) continue;
      const verdict = M.implicitLabel(v, row, t, threshold());
      if (!verdict) { if (t - v.at >= M.IMPLICIT_MS) v.learned = true; continue; }
      v.learned = true;
      const view = typeof viewNow === 'function' ? viewNow(key) : null;
      if (!view) continue;
      let tail = [];
      try { tail = tailOf(view, { since: 0, limit: M.TAIL_SENT }) || []; } catch { tail = []; }
      examples = M.addExample(examples, M.exampleOf({ ...M.attentionRecord(view, tail), key, lastAt: v.lastAt }, verdict, v.clauses, t, { source: 'implicit' }));
      n++;
    }
    if (n) { stats.implicit += n; save(); }
    return n;
  }

  /** "Draft from my recent decisions": the catalogue over the newest labeled examples → PROPOSED lines (never applied). */
  async function draft() {
    if (hold.held()) return { ok: false, code: 'labels_unread', why: 'labels-unread', error: hold.words(), read: 0 };   // r3193 MUST (4): never «label a few rows first» from a held list
    const list = givenNow().slice(0, DRAFT_EXAMPLES);
    if (!list.some((x) => x.verdict === 'needs') || !list.some((x) => x.verdict === 'not')) return { ok: false, why: 'need-both-labels', read: list.length };
    if (!decision) return { ok: false, why: 'plugin-off', read: 0 };
    const answers = new Array(list.length).fill(null);
    let calls = 0, stopped = null, next = 0;
    const one = async () => {
      while (next < list.length && !stopped) {
        const i = next++, ex = list[i];
        const r = await decision.judge('attention', { body: ex.snippet }, { questions: M.criteriaQuestions(), memo: { id: `criteria:${ex.key}`, lastAt: ex.lastAt, userBlock: 'catalogue', examples: hash16(ex.snippet) }, stands: () => mayLeave()(ex), perHour: PER_HOUR });
        if (r && r.why === M.RECORD_GONE) continue;   // its account set to never since the press: left out from there on
        if (!r || !r.ok) { stopped = r ? r.why : 'no-answer'; return; }
        if (!r.memo) calls++;
        answers[i] = r.answers;
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, one));
    const used = list.filter((_, i) => answers[i]), got = answers.filter(Boolean);
    if (!got.length) return { ok: false, why: stopped || 'need-both-labels', read: 0 };
    const p = M.criteriaProposal(used, got);
    return { ok: true, read: used.length, calls, lines: p.lines, text: p.text, applied: false, ...(p.why ? { why: p.why } : {}), ...(stopped ? { stopped } : {}) };
  }

  /** lane rule-learning: is the text-model drafter there? (an OpenRouter row with a key, the plugin on) → {exists, why, …}. */
  function learnAvailable() {
    const tm = decision && decision.textModel;
    return tm && typeof tm.available === 'function' ? tm.available() : { exists: false, why: 'no-key' };
  }
  /** 「从我的判定起草」 (lane rule-learning): the text model PROPOSES the block from the person's verdicts — the input is ONLY
   *  what the judge already saw (the examples' digests + the block, never a body); NEVER written here. */
  async function learnDraft() {
    if (hold.held()) return { ok: false, code: 'labels_unread', why: 'labels-unread', error: hold.words() };   // r3005: the examples are unread
    const av = learnAvailable();
    if (!av.exists) return { ok: false, code: 'not-found', why: av.why };
    const given = givenNow(), sent = M.examplesForInput(given, RL.LEARN.examplesMax, { clauses: true });
    if (!sent.length) return { ok: false, why: 'no-examples', read: 0 };
    const block = userBlock();
    const input = RL.buildLearnInput({ block, examples: sent, rubricHits: sent.map((x) => x.clauses) });
    const r = await decision.textModel.complete({ use: 'learn', messages: input.messages, schema: RL.LEARN_SCHEMA, est: input.est, stands: () => given.every(mayLeave()) });
    if (r && r.why === M.RECORD_GONE) return learnDraft();   // a label's account set to never while the draft was being booked: drafted without it
    if (!r || !r.ok) return { ok: false, why: r ? r.why : 'no-answer', read: input.examples.length, ...(r && r.status ? { status: r.status } : {}) };
    // the card's table is built on the STORED block, whole — a block already over 1 500 keeps its tail and is said (lane
    // rule-learning-fix-r2 F6); the model saw only the judge's read of it (`shown` = those lines)
    const stored = String(setting('decision.attentionBlock') ?? '');
    const proposal = RL.normalizeProposal(r.answer, { block: stored, examples: input.examples, shown: input.lines.length });
    if (!proposal.ok) return { ok: false, why: proposal.why, read: input.examples.length };
    return { ok: true, applied: false, model: r.model, label: r.label, usd: r.usd, zdr: true, read: input.examples.length, counts: input.counts, dropped: input.dropped, est: input.est,
      examples: input.examples, table: RL.diffTable(stored, proposal), note: proposal.note };
  }

  const status = () => ({ on: !!decision && on(), queued: queue.size, inFlight, ...stats, why: lastWhy, examples: examples.length, threshold: threshold(), today: { ...todayNow() } });
  return { heldWords: () => hold.words(), _hold: hold, note, viewOf, judgedFor, judgedKeys, walk, label, draft, learnAvailable, learnDraft, status, learn, on: () => !!decision && on(), examples: () => examples.slice(), idle: () => !queue.size && !inFlight && !timer, file: FILE };
}

module.exports = { create, CONCURRENCY, PER_HOUR, STOP, LEARN_EVERY_MS };
