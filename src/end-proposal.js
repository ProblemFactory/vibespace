/**
 * end-proposal.js — PURE (CJS, imports nothing — the client bundle draws the card from it): THE PROPOSAL CARD (lane login-request-card, majordomo piece 3b).
 * The owner, 2026-11-16: an agent that may NOT end a conversation can at least PROPOSE the end to the person on a card. 主开发's piece
 * (2026-11-17 03:59Z): ONE card per proposer in For-you (a second proposal refreshes it), a row per conversation from the SAME builder
 * as conversations.list, rows with nothing running pre-selected, busy or unknown rows not; the press is the person's own Terminate and
 * ends only what the card showed truthfully — each row judged again at the press; the answer goes back to the proposer at its next
 * turn, free. No clock: a proposal never ends anything by itself, and nothing here reads the time except to stamp a row's drawing.
 */
'use strict';

// THE action type, spelled ONCE (its two kinds: action.kind 'end' | 'wake')
const TYPE = 'end-proposal';
const isProposal = (a) => !!a && typeof a === 'object' && a.type === TYPE;   // the press and the row ask this test
const MAX_TARGETS = 20;   // one card's rows (For-you's card holds 64 entries; twenty conversations is a page a person reads)
const WHY_MAX = 300;      // «one sentence of why» — the same bound piece 7's propose-wake judges (src/agent-routes.js proposeWake)
const KEY_RE = /^[\w.:-]{1,200}$/;   // the automation table's own id shape (src/automation-keys.js ID_RE)

/** The verb's targets → { ok, targets } | { ok:false, code:'bad_args', why }: an array, or ONE string of ids split on commas /
 *  blanks (the CLI's one positional); each an id the table takes; duplicates folded; 1..MAX_TARGETS. */
function targetsOf(raw) {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\s,]+/) : null;
  if (!list) return { ok: false, code: 'bad_args', why: 'targets: one or more conversation ids or keys (a list, or one string split on commas)' };
  const out = [];
  for (const t of list) {
    const s = typeof t === 'string' ? t.trim() : '';
    if (!s) continue;
    if (!KEY_RE.test(s)) return { ok: false, code: 'bad_args', why: `targets: «${s.slice(0, 40)}» is not a conversation id or key` };
    if (!out.includes(s)) out.push(s);
  }
  if (!out.length) return { ok: false, code: 'bad_args', why: 'targets: name at least one conversation' };
  if (out.length > MAX_TARGETS) return { ok: false, code: 'bad_args', why: `targets: at most ${MAX_TARGETS} conversations on one card` };
  return { ok: true, targets: out };
}

/** THE ROW the card draws, from a conversations.list row (the one builder): its key, name, idle stamp, memory, and the verdict's
 *  busy CODES with the counts a person's words need. `n` = the count a reason names (background tasks, held prompts, asks, jobs). `run` = the
 *  window it runs in as it is drawn: the press ends THAT run and no later one of the same conversation (row B-ce17, 主开发 r16864). */
function drawnRow(row) {
  const r = row && typeof row === 'object' ? row : {};
  const v = Array.isArray(r.busy) ? { busy: r.busy } : { busy: [{ code: 'facts_unknown' }] };   // the list builder's own verdict (shapeRow carries `busy`); a row without one is unknown — never ticked (this module requires nothing: the client bundle draws the card)
  const n = (code) => {
    if (code === 'background') return Array.isArray(r.background) ? r.background.length : null;
    if (code === 'held') return Number.isFinite(r.heldPrompts) ? r.heldPrompts : null;
    if (code === 'asks') return Number.isFinite(r.asks) ? r.asks : null;
    if (code === 'job') return r.jobs && Array.isArray(r.jobs.items) ? r.jobs.items.filter((x) => !x || x.wakeGrant !== true).length : null;   // the jobs and schedules WITHOUT the person's grant (piece 7's reason)
    return null;
  };
  const busy = (v.busy || []).map((b) => { const c = String(b.code), k = n(c); return k !== null ? `${c}:${k}` : c; });   // FLAT strings «code» / «code:n» (a For-you card nests 4 deep at most)
  return { key: String(r.key || ''), name: typeof r.name === 'string' ? r.name.slice(0, 120) : '', ended: r.state === 'ended',
    idleSince: typeof r.idleSince === 'number' || typeof r.idleSince === 'string' ? r.idleSince : null,
    memBytes: Number.isFinite(r.memBytes) ? r.memBytes : null, busy, pick: !busy.length && r.state !== 'ended', run: typeof r.id === 'string' && r.id ? r.id : null };
}

/** One busy entry → { code, n } — a flat «code» / «code:n» string, or an object { code, n }. */
const busyOf = (b) => (typeof b === 'string' ? { code: b.split(':')[0], ...(/:\d+$/.test(b) ? { n: Number(b.slice(b.lastIndexOf(':') + 1)) } : {}) } : { code: String(b && b.code || ''), ...(b && Number.isFinite(b.n) ? { n: b.n } : {}) });
const codesOf = (d) => (d && Array.isArray(d.busy) ? d.busy.map((b) => busyOf(b).code) : []);

/** THE PRESS'S JUDGEMENT of one row: what the card DREW against the row NOW (the same builder, read at the press). →
 *  { verdict: 'end' } — nothing runs now that the card did not show (the person saw what is cut off);
 *  { verdict: 'changed', added:[codes], row } — something runs now that the card did not show: NOT ended, drawn again. So is a conversation STARTED
 *  AGAIN since (`now.again`: it stands in another window than the one its card drew): another run, whatever runs in it;
 *  { verdict: 'unplaced', row } — which window it runs in cannot be told (`now.unplaced`): nothing is ended for it, at any press;
 *  { verdict: 'ended' } — it ended meanwhile (said, not an error); { verdict: 'gone' } — no row by that key any more. */
function pressVerdict(drawn, now) {
  if (!now) return { verdict: 'gone' };
  if (now.state === 'ended') return { verdict: 'ended' };
  const was = new Set(codesOf(drawn));
  const fresh = drawnRow(now);
  if (now.unplaced) return { verdict: 'unplaced', row: fresh };
  const added = [...(now.again ? ['started_again'] : []), ...codesOf(fresh).filter((c) => !was.has(c))];
  const before = (code) => (drawn.busy || []).map(busyOf).find((x) => x.code === code) || {};
  const grew = (fresh.busy || []).map(busyOf).filter((b) => was.has(b.code) && Number.isFinite(b.n) && Number.isFinite(before(b.code).n) && before(b.code).n < b.n).map((b) => b.code);
  if (added.length || grew.length) return { verdict: 'changed', added: [...added, ...grew], row: fresh };
  return { verdict: 'end' };
}

/** WHAT WOULD BE CUT OFF, in the person's words (i18n KEYS + params; the screen words them): one line per busy code. */
const CUT_WORDS = Object.freeze({
  turn: 'A turn is running — it is cut off.',   // ui-words: the person's own words, said through t() by the card
  background: '{n} background tasks stop.',   // ui-words: the person's own words, said through t() by the card
  held: '{n} held prompts are dropped.',   // ui-words: the person's own words, said through t() by the card
  asks: '{n} open questions close unanswered.',   // ui-words: the person's own words, said through t() by the card
  goal: 'Its goal loop stops.',   // ui-words: the person's own words, said through t() by the card
  continue: 'The continue armed after a usage limit is dropped.',   // ui-words: the person's own words, said through t() by the card
  timer: 'It set a timer — whether one is still due cannot be seen.',   // ui-words: the person's own words, said through t() by the card
  browser: 'A person is using its browser.',   // ui-words: the person's own words, said through t() by the card
  handover: 'A hand-over to it is in flight.',   // ui-words: the person's own words, said through t() by the card
  job: '{n} jobs or schedules of it could not resume it.',   // ui-words: the person's own words, said through t() by the card
  turn_unknown: 'Unknown — a terminal conversation says nothing of its turn.',   // ui-words: the person's own words, said through t() by the card
  unknown: 'Unknown — VibeSpace cannot see whether something runs in it.',   // ui-words: the person's own words, said through t() by the card
});
function cutOffWords(busy) {
  const out = [];
  for (const x of Array.isArray(busy) ? busy : []) {
    const b = busyOf(x), code = b.code;
    const key = CUT_WORDS[code] ? code : /_unknown$/.test(code) ? 'unknown' : null;
    if (!key) continue;
    const words = { key: CUT_WORDS[key], ...(Number.isFinite(b.n) ? { params: { n: b.n } } : {}) };
    if (!out.some((w) => w.key === words.key)) out.push(words);
  }
  return out;
}

/** THE DRAWING A PRESS ANSWERS (主开发's cure, law 4 — a press acts only on what the person saw): a short stable signature of the
 *  card (its why and rows); the page sends the one it drew, the hub compares it with the card it holds — a card changed since is
 *  redrawn, never acted on. FNV-1a over the card's JSON (the same on both sides: this module is the client's and the hub's). */
function cardSig(card) {
  const s = JSON.stringify(card && typeof card === 'object' ? { why: card.why || '', rows: Array.isArray(card.rows) ? card.rows : [] } : null);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

/** WHAT A PRESS DID, in the person's words (i18n KEYS + params, as above): every outcome once, with its true reason (law 5) — a job whose wake choice was not
 *  stored by WHY it was not (round 690: «refused» gave no reason). `r` = the door's answer, of either kind of card. */
const PRESS_WORDS = Object.freeze([
  ['terminated', '{n} terminated'],   // ui-words: the person's own words, said through t() by the page
  ['kept', '{n} kept as they are'],   // ui-words: the person's own words, said through t() by the page
  ['changed', '{n} changed since the card was drawn — not terminated'],   // ui-words: the person's own words, said through t() by the page
  ['failed', '{n} could not be terminated'],   // ui-words: the person's own words, said through t() by the page
  ['ended', '{n} had already ended'],   // ui-words: the person's own words, said through t() by the page
  ['granted', '{n} jobs may now wake their conversation'],   // ui-words: the person's own words, said through t() by the page
  ['withdrawn', '{n} jobs may no longer wake their conversation'],   // ui-words: the person's own words, said through t() by the page
  ['unchanged', '{n} jobs kept as they are'],   // ui-words: the person's own words, said through t() by the page
  ['gone', '{n} jobs no longer exist'],   // ui-words: the person's own words, said through t() by the page
  ['moved', '{n} jobs belong to another conversation now — not written'],   // ui-words: the person's own words, said through t() by the page
  ['notBack', '{n} jobs kept the wake choice of this press — it could not be put back; check them in the Jobs panel'],   // ui-words: the person's own words, said through t() by the page
].map(Object.freeze));
const REFUSED_WORDS = Object.freeze({
  busy: '{n} jobs not written: an earlier change of them still waits for the storage',   // ui-words: the person's own words, said through t() by the page
  not_now: '{n} jobs not written: the storage did not answer in time',   // ui-words: the person's own words, said through t() by the page
  unread: '{n} jobs not written: the list of jobs could not be read',   // ui-words: the person's own words, said through t() by the page
  other: '{n} jobs not written: their wake choice could not be stored ({code})',   // ui-words: the person's own words, said through t() by the page
  // …and once behind them, where to choose again: a wake card with such a job stays open, an ended row's card does not (r16865)
  onCard: 'choose again on this card or in the Jobs panel',   // ui-words: the person's own words, said through t() by the page
  inPanel: 'choose again in the Jobs panel',   // ui-words: the person's own words, said through t() by the page
});
function pressWords(r) {
  const list = (k) => (r && Array.isArray(r[k]) ? r[k] : []), out = [], add = (key, n, more = {}) => { const same = out.find((w) => w.key === key && w.params.code === more.code); if (same) same.params.n += n; else out.push({ key, params: { n, ...more } }); }; let left = 0;
  for (const [k, key] of PRESS_WORDS) if (list(k).length) add(key, list(k).length);
  for (const x of list('refused')) {
    const code = String((x && x.refused) || 'failed'), k = /^(jobs_unread|records-unread)$/.test(code) ? 'unread' : code === 'busy' || code === 'not_now' ? code : 'other';
    if (code === 'not_found') add(PRESS_WORDS.find(([w]) => w === 'gone')[1], 1); else { add(REFUSED_WORDS[k], 1, k === 'other' ? { code } : {}); left++; }
  }
  if (left) add(REFUSED_WORDS[r.open === true && Array.isArray(r.unchanged) ? 'onCard' : 'inPanel'], left);   // (`unchanged` = the wake card's answer)
  return out;
}

/** The answer the proposer reads at its next turn (agent-facing English, the tree's rule for verb answers) — EVERY outcome with
 *  its true reason (law 5): an end that FAILED is a failure with its code, never «something started in it». */
function answerText({ terminated = [], kept = [], changed = [], failed = [], ended = [], granted = [], withdrawn = [], notBack = [], refused = [] } = {}) {
  const list = (a) => a.map((r) => `${r.name || r.key} (${r.key})`).join(', ');
  // a job by its name with its id beside it; one whose name is not known (cleared, or gone) by its id, once
  const job = (r, more = '') => (r.name && r.name !== r.id ? `${r.name} (${r.id}${more ? `; ${more}` : ''})` : `${r.id}${more ? ` (${more})` : ''}`), jobs = (a) => a.map((r) => job(r)).join(', ');
  const parts = [];
  const doubted = (a) => a.map((r) => `${r.name || r.key} (${r.key}${r.why ? `; ${r.why}` : ''})`).join(', ');   // row B-ce17 (d): `why` = that its program is gone was not confirmed
  if (terminated.length) parts.push(`terminated: ${doubted(terminated)}`);
  if (kept.length) parts.push(`kept: ${list(kept)}`);
  const anew = changed.filter((r) => (r.added || []).includes('started_again')), began = changed.filter((r) => !anew.includes(r));
  if (anew.length) parts.push(`not ended — it was started again after the card was drawn: ${doubted(anew)}`);   // r16865: the run the card drew is over, this one is another
  if (began.length) parts.push(`not ended — something started in it after the card was drawn: ${list(began)}`);
  if (failed.length) parts.push(`not ended — the end failed: ${failed.map((r) => `${r.name || r.key} (${r.key}; ${r.failed || 'failed'}${r.why ? `: ${r.why}` : ''})`).join(', ')}`);   // B-f276 (r5074 (2)): a held engine's own words
  if (ended.length) parts.push(`already ended: ${doubted(ended)}`);
  if (granted.length) parts.push(`its jobs that may now wake it after the end: ${jobs(granted)}`);
  if (withdrawn.length) parts.push(`its jobs that may no longer wake it: ${jobs(withdrawn)}`);
  if (notBack.length) parts.push(`not ended, and what the person ticked for its jobs could not be put back: ${notBack.map((r) => job(r, `it ${r.grant ? 'may' : 'may not'} wake it after an end; ${r.why || 'failed'}`)).join(', ')}`);   // row B-ce17 (a)
  if (refused.length) parts.push(`what the person ticked for these jobs was not stored: ${refused.map((r) => job(r, r.refused || 'refused')).join(', ')}`);   // row B-ce17: of a conversation that had ended already
  return `The person answered your proposal to end conversations — ${parts.join('; ') || 'nothing to do'}.`;
}

/** The wake card's answer to its proposer (agent-facing English) — each job with the conversation it wakes, every outcome said. */
function wakeAnswerText({ granted = [], withdrawn = [], unchanged = [], gone = [], moved = [], refused = [] } = {}) {
  const list = (a) => a.map((r) => `${r.name || r.id} (${r.id}${r.owner && r.owner.key ? `, wakes ${r.owner.key}` : ''})`).join(', ');
  const parts = [];
  if (granted.length) parts.push(`may now wake the conversation it belongs to after it is ended: ${list(granted)}`);
  if (withdrawn.length) parts.push(`may no longer wake it: ${list(withdrawn)}`);
  if (unchanged.length) parts.push(`kept as they were: ${list(unchanged)}`);
  if (gone.length) parts.push(`no longer exist (removed since the card was drawn): ${list(gone)}`);
  if (moved.length) parts.push(`not written — it now belongs to another conversation than the card showed: ${list(moved)}`);
  if (refused.length) parts.push(`not written — refused: ${refused.map((r) => `${r.name || r.id} (${r.id}; ${r.refused || 'refused'})`).join(', ')}`);
  return `The person answered your proposal about waking jobs — ${parts.join('; ') || 'nothing to do'}.`;
}

/** The refusal a proposal meets when the person already declined exactly these (law 8 — told once, nothing filed). */
function declinedText(kind, names, at) {
  const when = Number.isFinite(at) ? new Date(at).toISOString().slice(0, 16).replace('T', ' ') + 'Z' : 'before';
  return kind === 'wake'
    ? `the person kept these jobs as they are at ${when}: ${names.join(', ')} — nothing was filed; propose again only when something about them differs`
    : `the person kept these conversations at ${when}: ${names.join(', ')} — nothing was filed; propose again only when something about them differs (what runs in one)`;
}

module.exports = { TYPE, isProposal, busyOf, MAX_TARGETS, WHY_MAX, targetsOf, drawnRow, pressVerdict, CUT_WORDS, cutOffWords, PRESS_WORDS, REFUSED_WORDS, pressWords, cardSig, answerText, wakeAnswerText, declinedText };
