'use strict';
// THE USE LAW (lane vault-use-law — design q-043 D1 「用途，不给值」, D2's audit line, D7's daily-failure card; the owner
// 2026-10-20: ① there is no `vibespace-vault get` — an agent gets a PURPOSE and a RECEIPT, never an entry's bytes). No route,
// no CLI verb, no broadcast answers an entry's bytes to a BEARER (an agent's vsst_, a job's jbt_, an automation key); only
// the owner's cookie doors reveal, behind 验证是你 (scripts/test-vault-law.mjs ⑧ is the census). This file is the use's
// SHAPE, its AUDIT LINE and its DAILY FAILURE COUNT; the engine's `noteUse` (src/server/vault-engine.js) is the ONE writer.
//   · THE ONE SHAPE of a use — `useOf` → { at, by, door, conv }: WHO (`by`: human · agent · job · automation · system — the
//     Vault window's «last used» reads the same field), through WHICH door (a store's own read is `store`, the Vault window
//     `vault-window`, the attach child's `link-token`, a person's door by its name …), for WHICH conversation (`conv`: the
//     session's conversation key / `job-<id>`; null for a person or the hub).
//   · THE AUDIT LINE — `useLine` → { at, event: 'vault-use', entry, purpose, by, door, conv, actor, outcome, receipt, ip, grant }: a
//     CLOSED key set (whatever else a door hands the writer is dropped — a value can never ride along), every field a
//     bounded one-line string or null. Written for every use by a BEARER (`BEARERS`), allowed or refused; a person's doors
//     keep their own lines (vault-reveal, vault-unlock-failed …) and the hub's own store reads write none (one line per read
//     would drown the file — the window's «last used» says them).
//   · THE DAILY FAILURE COUNT (D7) — `createFailures`: failed uses per ACTOR × ENTRY over a rolling day; the 20th in 24 h
//     FIRES once (the hub files ONE For-you item naming the actor and the entry — src/server/vault-hooks.js) and the same
//     pair fires again only a day later. What the vault's own state refused (locked, not set up) and the pace are not the
//     actor's failure — never counted (the lock's own item names who it stopped). Bounded: ≤ 200 pairs × ≤ 20 instants.
//   · AN AGENT'S OWN RECEIPTS (lane vault-manual-and-lock, design D4 — `vibespace-vault uses`): `usesOf(text, conv)` reads the
//     audit file's tail back — the `vault-use` lines of ONE conversation (its `conv`), newest first, each the line's own closed
//     fields (entry, purpose, when, door, outcome, receipt). A line never holds a value, and another conversation's are skipped.
//   · THE COUNTS (lane vault-use-grants — the Vault window's «used 12× by 3 conversations»): `countsOf(text)` over the same tail —
//     per entry, the uses that OPENED (outcome ok) and how many conversations made them, and the same per GRANT (`grant` = the
//     vault-use grant's id, src/vault-use-grant.js, when a standing approval admitted the use — the run door writes it); a
//     person's delete of an agent's entry (its `vault-agent-secret-deleted` line names the reference) ENDS that reference's count
//     (B-3fb5: a value an agent mints again under the name starts at 0).
// PURE: imports nothing (scripts/test-architecture.mjs PURE set).

const BY = Object.freeze(['human', 'agent', 'job', 'automation', 'system']);
const BEARERS = Object.freeze(['agent', 'job', 'automation']);   // the law's subjects: a token, not a person on the page
const VAULT_ENTRY = 'vault';        // the second password itself (a person's unlock / setup / change / 验证是你)
const CONTENTS_ENTRY = 'contents';  // the stored values as a list (the Vault window's list and reveal doors)
const FAIL_PER_DAY = 20;            // design q-043 §2 T7: ≥ 20 failures in a day ⇒ the owner's card
const DAY_MS = 864e5;
const MAX_PAIRS = 200;
const LINE_KEYS = Object.freeze(['at', 'event', 'entry', 'purpose', 'by', 'door', 'conv', 'actor', 'outcome', 'receipt', 'ip', 'grant']);
const GRANT_ID_RE = /^vg-[0-9a-f]{8}$/;   // lane vault-use-grants: the vault-use grant that admitted the use (src/vault-use-grant.js grantIdOf)
const DOOR_RE = /^[a-z][a-z0-9-]{0,39}$/;
const OUTCOME_RE = /^[a-z][a-z0-9_:-]{0,59}$/;
const RECEIPT_RE = /^vr-[0-9a-f]{8,32}$/;
/** 主开发 r7849: what a use line and the day's count KEEP for a caller's entry that does NOT exist (nothing it typed is kept — a value
 *  may stand where a name belongs), and for one a locked vault cannot look up. Fixed words, never the caller's. */
const MISSING_ENTRY = 'an entry that does not exist';
const UNREAD_ENTRY = 'an entry the vault could not look up';
/** 主开发 r7849: a caller's `vault://` address → the secrets-store entry it names (a string) | null (another store's) | undefined (no
 *  address of the grammar) — the two forms of src/vault-run.js REF_BODY / AGENT_BODY, read here so the engine and the card's words
 *  never load the run's module (scripts/test-vault-failing-words.mjs pins the two reads to agree). */
const ADDR_REF = /^vault:\/\/([a-z][a-z0-9-]{0,31})\/([\w.~:@+%-]{1,720})\/([\w.:-]{1,160})$/;
const ADDR_AGENT = /^vault:\/\/(agent:[A-Za-z0-9._:-]{1,128}\/[A-Za-z0-9._-]{1,64})$/;
function addressedSecret(s) {
  const t = String(s == null ? '' : s);
  const a = ADDR_AGENT.exec(t); if (a) return a[1];
  const m = ADDR_REF.exec(t); if (!m) return undefined;
  if (m[1] !== 'secrets') return null;
  try { return decodeURIComponent(m[2]); } catch { return undefined; }
}
/** THE ONE TABLE (主开发 r8282 / r8286): every outcome word any door hands the ONE use writer (src/server/vault-engine.js noteUse), each a
 *  row — [class, reason]. The classes:
 *    'left'      the value was handed out: NEVER counted (and the FACT «left» from a door is never counted, whatever its word);
 *    'counts'    a refusal that is the actor's: the daily failure count (D7) — the card names the entry and the word;
 *    'not_actor' not the actor's failure: the hub's own state, the vault's, the pace, a person's pending act.
 *  A word with no row is red in test-vault-engine's census of the tree's own callers (and, should one ever ride unread, counts — today's
 *  rule for a refusal). Two families by their shape: every «refused:<code>» (the hub's own wrapper refused the hand-over) and every word
 *  holding «vault_locked» (the vault's state) are not the actor's. */
const L = 'left', C = 'counts', N = 'not_actor';
const HUB = 'the hub\'s own failure, not the actor\'s', ASKING = 'a person\'s pending act is nobody\'s failure';
const OUTCOME_ROWS = Object.freeze({
  // the value was handed out
  ok: [L, 'the value was handed out'],
  filled: [L, 'the browser fill typed the value into the page'],
  'generated-and-filled': [L, 'the browser fill typed a value it generated into the page'],
  ran: [L, 'the child ran with the value (the run door writes it as ok)'],
  'filled-unconfirmed': [L, 'the fill typed the value and the page moved on before it could be checked (B-33da)'],
  'filled-unconfirmed-other-site': [L, 'the fill typed the value and the page moved on to another site (B-33da)'],
  'filled-wiped': [L, 'the fill typed the value, then wiped it: verified (B-33da)'],
  // not the actor's failure
  paced: [N, 'the pace'],
  busy: [N, 'the hub is busy'],
  error: [N, 'the hub\'s own error'],
  vault_not_set_up: [N, 'the vault\'s state'],
  vault_locked: [N, 'the vault\'s state'],
  ask_expired: [N, 'the owner\'s silence (60 s)'],
  ask_unfiled: [N, 'the hub\'s For-you store'],
  caller_gone: [N, 'the agent\'s own cancel'],
  owner_unread: [N, HUB],   // rows B-c902, B-fdab: whose a value or a login is was not known just then
  spawn_failed: [N, HUB], run_unanswered: [N, HUB], restore_failed: [N, HUB], not_written: [N, HUB], store_held: [N, HUB], storage_blocked: [N, HUB],
  too_many_runs: [N, HUB], run_path_unsafe: [N, HUB], tool_not_sealed: [N, HUB], git_not_on_seal: [N, HUB],
  ask_pending: [N, ASKING], ask_changed: [N, ASKING], ask_redrawn: [N, ASKING], ask_saving: [N, ASKING], request_pending: [N, ASKING], request_quiet: [N, ASKING],
  device_road_later: [N, 'the road is not there yet'],
  // a refusal that is the actor's
  human_only: [C, 'a bearer knocked on a person\'s door'],
  not_granted: [C, 'the site was not granted'],
  wrong_password: [C, 'a wrong second password'],
  no_link: [C, 'no link for that host'],
  failed: [C, 'the act failed with nothing handed out (a door that knows a part went out says «left»)'],
  file_missing: [C, 'the entry\'s file is missing'], file_moved: [C, 'the entry\'s file moved'], file_damaged: [C, 'the entry\'s file is damaged'], file_unreadable: [C, 'the entry\'s file cannot be read'],
  bad_flag: [C, 'the request'], bad_reference: [C, 'the request'], bad_env_name: [C, 'the request'], duplicate_name: [C, 'the request'],
  no_command: [C, 'the request'], cmd_too_long: [C, 'the request'], no_reference: [C, 'the request'],
  template_unread: [C, 'the request'], template_too_long: [C, 'the request'], template_refused: [C, 'the request'], hidden_chars: [C, 'the request'], card_too_long: [C, 'the request'],
  env_refused: [C, 'the request'], argv_refused: [C, 'the request'],
  tool_prints_secrets: [C, 'the tool'], tool_wraps_another: [C, 'the tool'], tool_has_its_own_door: [C, 'the tool'], tool_not_found: [C, 'the tool'], tool_required: [C, 'the tool'],
  entry_has_its_own_door: [C, 'the entry'], entry_unknown: [C, 'the entry'], entry_not_runnable: [C, 'the entry'], entry_too_short_to_mask: [C, 'the entry'],
  grant_expired: [C, 'the grant'], use_not_granted: [C, 'the grant'], owner_not_shown: [C, 'not shown to be its own (row B-c902)'], run_not_admitted: [C, 'the grant'],
  file_needs_file: [C, 'the request'], file_too_large_for_a_run: [C, 'the request'], job_no_use: [C, 'the request'], cwd_refused: [C, 'the request'],
  unauthorized: [C, 'the caller'], ask_denied: [C, 'the owner said no'],
  two_hosts: [C, 'the command'], bad_host: [C, 'the command'], url_userinfo: [C, 'the command'], command_has_hosts: [C, 'the command'],
  standing_bad_host: [C, 'the command'], standing_bad_tool: [C, 'the command'], command_unreadable: [C, 'the command'], command_not_pinnable: [C, 'the command'],
  purpose_required: [C, 'the request'], purpose_too_long: [C, 'the request'], scope_required: [C, 'the request'],
  too_many_requests: [C, 'the request'], too_many_askers: [C, 'the request'], request_too_large: [C, 'the request'],
});
const OUTCOME_PREFIXES = Object.freeze({ 'refused:': [N, 'the hub\'s own wrapper refused the hand-over: no program got the value'] });
/** a word's row → { word, cls, why } | null (no row) */
function outcomeRow(x) {
  const o = outcomeOf(x);
  const r = Object.prototype.hasOwnProperty.call(OUTCOME_ROWS, o) ? OUTCOME_ROWS[o] : null;
  if (r) return { word: o, cls: r[0], why: r[1] };
  for (const [p, pr] of Object.entries(OUTCOME_PREFIXES)) if (o.startsWith(p)) return { word: o, cls: pr[0], why: pr[1] };
  if (o.includes('vault_locked')) return { word: o, cls: N, why: 'the vault\'s state' };
  return null;
}
const USES_MAX = 50;                // vibespace-vault uses: the newest lines of one conversation (lane vault-manual-and-lock)
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

/** THE ONE SHAPE: a use record from what a door says (`u` = { by, door, conv } or a bare `by`), stamped `at`. */
function useOf(u, at = null) {
  const o = u && typeof u === 'object' ? u : { by: u };
  const t = Number(at != null ? at : o.at);
  return {
    at: Number.isFinite(t) && t > 0 ? t : null,
    by: BY.includes(o.by) ? o.by : 'system',
    door: DOOR_RE.test(String(o.door || '')) ? String(o.door) : null,
    conv: o.conv == null || o.conv === '' ? null : clean(o.conv, 160) || null,
  };
}
/** An outcome is 'ok' or a refusal's code — anything else is 'error' (a free sentence never rides as an outcome). */
const outcomeOf = (x) => (x == null || x === true ? 'ok' : OUTCOME_RE.test(String(x)) ? String(x) : 'error');
/** Does this outcome count toward the actor's daily failures? By THE ONE TABLE's class (only 'counts' does; a word with no row counts, as
 *  a refusal always did) — and NEVER when the door says the value LEFT (`left: true`: the fill typed it, the child ran with it, the
 *  keys were sent), whatever the word (主开发 r8282 (1)). */
const counts = (x, { left = false } = {}) => { if (left === true) return false; const r = outcomeRow(x); return r ? r.cls === C : true; };   // r8282 (1): a use that handed the value out is NEVER counted, whatever its word

/** THE `vault-use` AUDIT LINE — the closed key set (LINE_KEYS, in that order), never a value. */
function useLine({ at, entry, purpose, use, actor, outcome, receipt, ip, grant } = {}) {
  const u = useOf(use, at);
  const line = {
    at: new Date(u.at || 0).toISOString(),
    event: 'vault-use',
    entry: clean(entry, 200) || null,
    purpose: clean(purpose, 160) || null,
    by: u.by,
    door: u.door,
    conv: u.conv,
    actor: clean(actor, 80) || null,
    outcome: outcomeOf(outcome),
    receipt: RECEIPT_RE.test(String(receipt || '')) ? String(receipt) : null,
    ip: clean(ip, 64) || null,
    grant: GRANT_ID_RE.test(String(grant || '')) ? String(grant) : null,
  };
  return Object.fromEntries(LINE_KEYS.map((k) => [k, line[k]]));
}

/** What an entry IS, in words a person reads (the card's «what») — never a machine's or a key's id. */
function entryLabel(name) {
  const n = String(name || '');
  if (n === VAULT_ENTRY) return 'the second password';
  if (n === CONTENTS_ENTRY) return 'the stored values';
  const kind = n.includes(':') ? n.slice(0, n.indexOf(':')) : '';
  if (kind === 'host') return 'a machine link token';
  if (kind === 'file') return 'a sealed file key';
  if (kind === 'apikey') return 'an automation key';
  if (kind === 'agent') return `the agent secret ${clean(n.slice(n.lastIndexOf('/') + 1), 64)}`;
  const store = /^(?:\.([a-z][a-z-]*)-key|([a-z][a-z-]*)\.key)$/.exec(n);
  if (store) return `the ${(store[1] || store[2]).replace(/^browser-/, '')} store key`;
  return kind ? `the stored secret ${clean(n, 80)}` : clean(n, 80) || 'a stored value';   // a plugin's own entry (the relay's frp:token) by its name — never a branch on a plugin id (test-architecture §78)
}

/** THE DAILY FAILURE COUNT: `note({ key, actor, by, entry, door, outcome, at })` → { n, fire, card } — `fire` once when an
 *  actor × entry pair reaches `threshold` failures inside `windowMs`, then not again for `windowMs`. */
function createFailures({ threshold = FAIL_PER_DAY, windowMs = DAY_MS, maxPairs = MAX_PAIRS } = {}) {
  const rows = new Map();   // `${key}\n${entry}` → { times, firedAt }
  const lastOf = (r) => (r.times.length ? r.times[r.times.length - 1] : 0);
  function note({ key, actor = null, by = null, entry, door = null, outcome = null, at = 0 } = {}) {
    const t = Number(at) || 0;
    const k = `${clean(key, 200)}\n${clean(entry, 200)}`;
    let row = rows.get(k);
    if (!row) {
      if (rows.size >= maxPairs) { let stale = null; for (const [kk, r] of rows) if (!stale || lastOf(r) < lastOf(stale[1])) stale = [kk, r]; if (stale) rows.delete(stale[0]); }
      row = { times: [], firedAt: null };
      rows.set(k, row);
    }
    row.times = row.times.filter((x) => x <= t && t - x < windowMs);
    row.times.push(t);
    if (row.times.length > threshold) row.times.splice(0, row.times.length - threshold);
    const fire = row.times.length >= threshold && !(row.firedAt != null && row.firedAt <= t && t - row.firedAt < windowMs);
    if (fire) row.firedAt = t;
    const n = row.times.length;
    return { n, fire, card: fire ? { actor: clean(actor, 80) || null, by, key: clean(key, 200), entry: clean(entry, 200), door, outcome: outcomeOf(outcome), n, since: row.times[0], at: t } : null };
  }
  return { note, size: () => rows.size };
}

/** THIS conversation's own uses (lane vault-manual-and-lock — design D4, `vibespace-vault uses`): the `vault-use` lines of
 *  `text` (the audit file's tail, one JSON line each) whose `conv` is `conv` → newest first, ≤ `limit`, each
 *  { at, entry, purpose, door, outcome, receipt } — re-checked field by field (a line the file holds is read, never trusted
 *  whole); another conversation's lines and every other event are skipped. */
function usesOf(text, conv, limit = USES_MAX) {
  const c = clean(conv, 160);
  const out = [];
  if (!c) return out;
  const lines = String(text == null ? '' : text).split('\n');
  for (let i = lines.length - 1; i >= 0 && out.length < Math.max(0, Math.min(Number(limit) || 0, USES_MAX)); i--) {
    const l = lines[i];
    if (!l || l.indexOf('"vault-use"') < 0) continue;
    let o = null;
    try { o = JSON.parse(l); } catch { continue; }
    if (!o || typeof o !== 'object' || o.event !== 'vault-use' || o.conv !== c) continue;
    out.push({
      at: typeof o.at === 'string' && Number.isFinite(Date.parse(o.at)) ? o.at.slice(0, 40) : null,
      entry: clean(o.entry, 200) || null,
      purpose: clean(o.purpose, 160) || null,
      door: DOOR_RE.test(String(o.door || '')) ? String(o.door) : null,
      outcome: outcomeOf(o.outcome),
      receipt: RECEIPT_RE.test(String(o.receipt || '')) ? String(o.receipt) : null,
      grant: GRANT_ID_RE.test(String(o.grant || '')) ? String(o.grant) : null,   // lane vault-standing-request: the use says the STANDING grant (a vault-use member — the owner's row) it rode: «by grant · standing»
    });
  }
  return out;
}
/** lane vault-use-grants: THE COUNTS over the audit tail `text` — `vault-use` lines that OPENED (outcome ok), each reference's
 *  count ENDED by a person's delete line naming it (B-3fb5: a value minted again under the name starts at 0) → { <entry>:
 *  { uses, convs, grants: { <grant id>: { uses, convs } } } } (`convs` = how many conversations; a line with no conversation
 *  counts as a use only). Each line re-checked (a line the file holds is read, never trusted whole). lane vault-job-approval
 *  (L2): + `jobs: { <job id>: starts }` — the Background-job starts that were handed the entry (door `service`, its purpose
 *  `Background job <id>` — src/server/vault-job-door.js noteUses), only when there are any («started N×» on the Vault row). */
const JOB_PURPOSE_RE = /^Background job (jb-[0-9a-f]{8})$/;
function countsOf(text) {
  const acc = new Map();
  for (const l of String(text == null ? '' : text).split('\n')) {
    // B-3fb5: a person's DELETE of an agent's entry ends its count — a value an agent mints again under that name starts at 0
    // (the tail is the file's order: the uses before the delete line were the old value's). The line names its reference.
    // Only a line whose EVENT is the delete resets — a use line that merely holds those words (an agent's own purpose) still counts
    if (l && l.indexOf('"vault-agent-secret-deleted"') >= 0) {
      let d = null;
      try { d = JSON.parse(l); } catch { d = null; }
      if (d && typeof d === 'object' && d.event === 'vault-agent-secret-deleted') { if (typeof d.ref === 'string') acc.delete(clean(d.ref, 200)); continue; }
    }
    if (!l || l.indexOf('"vault-use"') < 0) continue;
    let o = null;
    try { o = JSON.parse(l); } catch { continue; }
    if (!o || typeof o !== 'object' || o.event !== 'vault-use' || outcomeOf(o.outcome) !== 'ok') continue;
    const entry = clean(o.entry, 200), conv = clean(o.conv, 160);
    if (!entry) continue;
    let e = acc.get(entry);
    if (!e) acc.set(entry, (e = { uses: 0, convs: new Set(), grants: new Map(), jobs: new Map() }));
    e.uses++; if (conv) e.convs.add(conv);
    const jm = o.door === 'service' ? JOB_PURPOSE_RE.exec(String(o.purpose || '')) : null;
    if (jm) e.jobs.set(jm[1], (e.jobs.get(jm[1]) || 0) + 1);
    if (GRANT_ID_RE.test(String(o.grant || ''))) {
      let g = e.grants.get(o.grant);
      if (!g) e.grants.set(o.grant, (g = { uses: 0, convs: new Set() }));
      g.uses++; if (conv) g.convs.add(conv);
    }
  }
  const out = {};
  for (const [k, e] of acc) out[k] = { uses: e.uses, convs: e.convs.size, grants: Object.fromEntries([...e.grants].map(([id, g]) => [id, { uses: g.uses, convs: g.convs.size }])), ...(e.jobs.size ? { jobs: Object.fromEntries(e.jobs) } : {}) };
  return out;
}

module.exports = { MISSING_ENTRY, UNREAD_ENTRY, addressedSecret, useOf, useLine, outcomeOf, counts, outcomeRow, entryLabel, createFailures, usesOf, countsOf, BY, BEARERS, VAULT_ENTRY, CONTENTS_ENTRY, FAIL_PER_DAY, DAY_MS, LINE_KEYS, USES_MAX, RECEIPT_RE, GRANT_ID_RE };
