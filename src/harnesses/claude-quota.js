'use strict';
// CLAUDE QuotaSignalSource (harness S4, docs/design-harness-plugins.md §2.4):
// how the claude harness reports quota, in one object the engine reaches
// through the harness registry (never a backend-id branch). Contract:
//   normalize(raw, nowMs)      → {fiveHour, sevenDay, scopedWeekly, …} | null
//   signalFromStream(record)   → a typed wall/quota signal | null
//   probe                      → capsOf(id).quotaProbe rung name | null
//   classifyAuthFailure(info)  → boolean
//   classifyServeFailure(info) → {kind: 'lapsed' | 'auth', why} | null   (SERVE_CENSUS below)
// SHARED tier: pure parsers over what the CLI already emitted — nothing here
// may ever ORIGINATE a vendor call (§ban-safety; test-vendor-whitelist).
//
// The three claude reading shapes and their parsers (all moved/bound here so
// the registry is the single source; usage-routes re-exports the names):
//   • `claude -p /usage` panel TEXT       → parseCliUsageText   (2.327.0, moved verbatim)
//   • GET /api/oauth/usage JSON           → parseOAuthUsage     (usage-routes _parseUsage, moved verbatim)
//   • get_usage control payload           → ClaudeCodeAdapter.parseGetUsageResponse (adapter, unchanged)
const { capsOf } = require('../backend-caps.js');
// PURE, and required HERE rather than beside the typed producers below because
// the two parsers at the top of this file mark their own enumeration with it
// (r6, `markScopedEnumeration`).
const quotaModel = require('../quota-model.js');
const { ClaudeCodeAdapter } = require('../adapters/claude-code.js');
const { parseRateLimitEvent } = require('../rate-limit-capture.js');
const { classifyAuthFailure } = require('../auth-failure-words.js'); // the pool's own classifier, moved (主开发 r10755): the device bundle carries it without the pool's decisions

// ── `claude -p /usage` output parser (2.327.0, user-verified channel) ──
// The CLI's own /usage panel is the ONLY quota source that carries ALL THREE
// buckets (5h + 7d + model-scoped weeklies) without a live chat session and
// without this server touching the vendor API — the CLI makes the fetch as
// the first party, exactly like the user typing /usage. Text format pinned by
// scripts/test-cli-usage-parse.mjs against a captured real output; any parse
// failure returns null and the ladder falls through to the token read.
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
function zonedEpoch(y, mon, d, h, min, tz) {
  // epoch for wall-clock (y,mon,d,h,min) IN tz: guess as UTC, then correct by
  // the zone's offset at that instant (second pass absorbs DST boundaries)
  let t = Date.UTC(y, mon, d, h, min);
  for (let i = 0; i < 2; i++) {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false })
        .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
      const asIf = Date.UTC(+p.year, +p.month - 1, +p.day, p.hour === '24' ? 0 : +p.hour, +p.minute);
      t += Date.UTC(y, mon, d, h, min) - asIf;
    } catch { return null; }
  }
  return Math.floor(t / 1000);
}
function _parseCliResetTime(when, tz, nowMs) {
  // "Aug 12, 12:20am" / "Aug 13, 2am"
  const m = /^(\w{3})\w*\s+(\d{1,2}),\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(String(when).trim());
  if (!m || !(m[1].toLowerCase() in MONTHS)) return null;
  const mon = MONTHS[m[1].toLowerCase()];
  let h = +m[3] % 12; if (/pm/i.test(m[5])) h += 12;
  const now = new Date(nowMs || Date.now());
  let y = now.getUTCFullYear();
  let t = zonedEpoch(y, mon, +m[2], h, +(m[4] || 0), tz);
  if (t == null) return null;
  // resets are always in the future ≤ ~8 days out; a January reset read in
  // late December belongs to NEXT year
  if (t * 1000 < (nowMs || Date.now()) - 6 * 3600e3) t = zonedEpoch(y + 1, mon, +m[2], h, +(m[4] || 0), tz);
  return t;
}
// THE «CURRENT SESSION» ROW THAT NAMES NO LIMIT (lane no-5h-window): the vendor may print the row with a WORD instead
// of `N% used` once it lifts an account's 5-hour limit. A CLOSED list — a word on it says «no 5h limit»; any other
// non-percentage text in that row is format drift and claims nothing (the reading still lands, the 5h window is kept).
// No live panel of a lifted account has been measured yet: the owner's own panel replaces this guess when it arrives.
const SESSION_NO_LIMIT_RE = /^Current session\b:?\s*(?:[-—–]\s*)?(?:no(?:\s+5[- ]?hour)?\s+limit|unlimited|none|not applicable|n\/a|removed|lifted)\b/i;
function parseCliUsageText(text, nowMs) {
  const s = String(text || '');
  const line = (re) => re.exec(s);
  const bucket = (m) => m && {
    utilization: Math.min(1, Math.max(0, (+m[1]) / 100)),
    ...(m[2] && m[3] ? { resetsAt: _parseCliResetTime(m[2], m[3], nowMs) || undefined } : {}),
  };
  const fiveHour = bucket(line(/^Current session:\s+(\d+)% used(?:\s*·\s*resets\s+(.+?)\s+\(([\w/_+-]+)\))?/m));
  const sevenDay = bucket(line(/^Current week \(all models\):\s+(\d+)% used(?:\s*·\s*resets\s+(.+?)\s+\(([\w/_+-]+)\))?/m));
  if (!fiveHour && !sevenDay) return null; // API-key mode / format drift — not a subscription usage panel
  // «NO 5h LIMIT» (lane no-5h-window, 2026-10-30): an Ultra account the vendor lifted the 5-hour limit from prints
  // its weekly row and NO «Current session» row. That panel ENUMERATED the plan's windows and found no 5h one —
  // unless a `Current session` line IS printed in a shape the bucket regex could not read (format drift: the
  // claim is lost, never the reading — the r6 rule of the scoped count below).
  const sessionLine = /^Current session\b.*$/m.exec(s);
  const absent5h = !fiveHour && !!sevenDay && (!sessionLine || SESSION_NO_LIMIT_RE.test(sessionLine[0]));
  const scopedWeekly = [];
  for (const m of s.matchAll(/^Current week \(([^)]+)\):\s+(\d+)% used(?:\s*·\s*resets\s+(.+?)\s+\(([\w/_+-]+)\))?/gm)) {
    if (/^all models$/i.test(m[1])) continue;
    scopedWeekly.push({ name: m[1], utilization: Math.min(1, Math.max(0, (+m[2]) / 100)),
      ...(m[3] && m[4] ? { resetsAt: _parseCliResetTime(m[3], m[4], nowMs) || undefined } : {}) });
  }
  // DID THIS PARSE SEE EVERY MODEL CAP THE PANEL PRINTED? (r6.) Count the
  // `Current week (…)` lines with a LOOSER regex than the one that reads them:
  // a line whose `N% used` half the bucket regex could not match is a cap this
  // read lost, and losing one silently is what makes an "authoritative" list a
  // lie. Format drift therefore costs the right to retire (and nothing else) —
  // the parse itself still degrades exactly as it always has.
  let printed = 0;
  for (const m of s.matchAll(/^Current week \(([^)]+)\):/gm)) if (!/^all models$/i.test(m[1])) printed++;
  // Every entry is a `Current week (<model>)` line: the panel NAMES each cap it
  // prints (B-9f4b — the right to retire needs a NAMED cap, `authoritativeScopesOf`).
  return quotaModel.markWindowEnumeration(quotaModel.markScopedEnumeration(
    { fiveHour: fiveHour || undefined, sevenDay: sevenDay || undefined, scopedWeekly, fetchedAt: nowMs || Date.now() },
    printed === scopedWeekly.length, scopedWeekly.length), absent5h ? ['5h'] : []);
}

// GET /api/oauth/usage reply → usage-cache shape (usage-routes `_parseUsage`,
// moved verbatim; the route + device-op consumers bind the same function).
function parseOAuthUsage(u) {
  // Frontend expects utilization as a 0–1 fraction and resetsAt as unix
  // seconds; the endpoint gives a 0–100 percent and an ISO timestamp.
  const toWin = (w) => (w && typeof w === 'object') ? {
    utilization: (typeof w.utilization === 'number' ? w.utilization : 0) / 100,
    status: (typeof w.utilization === 'number' && w.utilization >= 100) ? 'limited' : 'allowed',
    resetsAt: w.resets_at ? Math.floor(Date.parse(w.resets_at) / 1000) || 0 : 0,
  } : { utilization: 0, status: 'unknown', resetsAt: 0 };
  // A WINDOW THE REPLY DID NOT STATE IS NO WINDOW (lane no-5h-window): `toWin(undefined)` used to answer {utilization
  // 0, status 'unknown'} — a window the vendor never stated, which also UNDID a removal (r3: a limits[]-only reply).
  // «Stated» is the CLI's own panel rule (2.1.314: a row is skipped when the limit is absent or its utilization null).
  // The usage endpoint ENUMERATES the plan's windows, so a reply stating the week and no 5-hour window is «no 5h limit».
  const stated = (w) => !!(w && typeof w === 'object' && typeof w.utilization === 'number');
  const absent5h = !stated(u.five_hour) && stated(u.seven_day);
  const fiveHour = stated(u.five_hour) ? toWin(u.five_hour) : undefined;
  const sevenDay = stated(u.seven_day) ? toWin(u.seven_day) : undefined;
  const scopedWeekly = [];
  const haveScoped = new Set();
  // Model caps this parse SAW but could not turn into a bucket (r6). Only a
  // parse that dropped none of them may claim to have enumerated the scope —
  // see quota-model's `markScopedEnumeration`.
  let dropped = 0;
  if (Array.isArray(u.limits)) {
    for (const lim of u.limits) {
      if (lim?.kind !== 'weekly_scoped') continue;
      if (!lim.scope?.model?.display_name) { dropped++; continue; } // a model cap we cannot NAME is a cap we lost
      scopedWeekly.push({
        name: lim.scope.model.display_name,
        utilization: (typeof lim.percent === 'number' ? lim.percent : 0) / 100,
        resetsAt: lim.resets_at ? Math.floor(Date.parse(lim.resets_at) / 1000) || 0 : 0,
        severity: lim.severity || 'normal',
      });
      haveScoped.add(String(lim.scope.model.display_name).toLowerCase());
    }
  }
  // NAMED scoped buckets too (2.305.0, inc-msof8i22): the REST payload can
  // carry a model-scoped weekly as a top-level `seven_day_opus`-style field
  // instead of (or in addition to) a `limits[]` entry. Reading only limits[]
  // made the OPUS cap invisible to the pool's exhaustion test — it stayed on
  // an account whose Opus was spent while a member still had headroom. Any
  // object field with a utilization/percent counts; array entries win on name
  // collision. A `null` field is the vendor stating there is no such limit and
  // is not a drop.
  //
  // A BUCKET WITHOUT A RESET IS STILL A BUCKET (r6). This loop used to require
  // `v.resets_at`, which is the SAME shape the `limits[]` branch above accepts
  // without one — one parser, two answers for one payload shape. And it is the
  // routine shape, not an edge: on this instance's own anchor streams 704 of
  // 5631 scoped readings and 615 of 7978 seven-day readings carry no reset at
  // all (692 of the scoped ones from the ⟳ panel, 3 from this very control
  // channel's array branch). r3/r4 already settled what such a bucket means —
  // a STATED SPEND is decisive and counts, it merely may not name a DEADLINE
  // (`windowState` / `bucketCounts`) — so dropping it turns a fact the vendor
  // stated into ignorance, and the fact it drops is precisely "this model cap
  // is spent".
  for (const [k, v] of Object.entries(u)) {
    if (!/^seven_day_./.test(k) || k === 'seven_day_oauth_apps') continue;
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const pctRaw = typeof v.utilization === 'number' ? v.utilization
      : (typeof v.percent === 'number' ? v.percent : null);
    if (pctRaw == null) { dropped++; continue; } // shaped like a weekly bucket, states no number we can read
    const name = k.replace(/^seven_day_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    if (haveScoped.has(name.toLowerCase())) continue;
    haveScoped.add(name.toLowerCase());
    // THE UNIT IS THE PRODUCER'S FACT, NEVER A GUESS FROM THE VALUE (2.369.99,
    // inc-mu3giy8t-7k36): this endpoint reports PERCENT integers — the plan
    // buckets above and the `limits[]` branch divide by 100 unconditionally —
    // but this loop used to guess (`> 1 ? /100 : as-is`), so a vendor
    // `utilization: 1` (ONE percent) became 1.0 = 100 %, the pool called a
    // brand-new member exhausted and bounced nine conversations off it twice
    // in three minutes. Measured on this instance's 139 control-source scoped
    // readings: every value is an exact hundredth, none is 0.01, ten are 1.0.
    const util = Math.min(1, Math.max(0, pctRaw / 100));
    scopedWeekly.push({
      name, utilization: util,
      resetsAt: v.resets_at ? Math.floor(Date.parse(v.resets_at) / 1000) || Number(v.resets_at) || 0 : 0,
      severity: util >= 1 ? 'exceeded' : (v.severity || 'normal'),
    });
  }
  // extra_usage → spend (B-87fe; guards mirror claude-swap oauth.py:419-441).
  // used_credits/monthly_limit are cents; monthly_limit=null means unlimited
  // (skip the limit, keep spend). All-or-nothing on the three core fields so a
  // partial payload never renders a half-baked spend line.
  let spend = null;
  const eu = u.extra_usage;
  if (eu && eu.is_enabled) {
    const uc = eu.used_credits, ml = eu.monthly_limit, ut = eu.utilization;
    if (uc != null && ut != null) {
      spend = {
        used: Number(uc) / 100,
        limit: ml != null ? Number(ml) / 100 : null, // null = unlimited
        pct: Number(ut),
        currency: eu.currency || 'USD',
        resetsAt: eu.resets_at ? Math.floor(Date.parse(eu.resets_at) / 1000) || 0 : 0,
      };
    }
  }
  return quotaModel.markWindowEnumeration(quotaModel.markScopedEnumeration({
    ...(fiveHour ? { fiveHour } : {}), ...(sevenDay ? { sevenDay } : {}), scopedWeekly, ...(spend ? { spend } : {}),
    overallStatus: ((fiveHour && fiveHour.status === 'limited') || (sevenDay && sevenDay.status === 'limited')) ? 'limited' : 'allowed',
    fetchedAt: Date.now(),
    // Both branches name every entry they keep — a `limits[]` display name or a
    // `seven_day_<model>` key; this parse never infers a cap from a codename
    // (B-9f4b: only a NAMED cap carries the right to retire).
  }, dropped === 0, scopedWeekly.length), absent5h ? ['5h'] : []);
}

// ONE entry over the three claude reading shapes (the harness contract).
// Dispatch is by SHAPE, never by caller: a string is the CLI panel text; an
// object carrying `rate_limits` is the get_usage control payload; an object
// carrying the REST window fields is the OAuth usage reply. Anything else is
// not a claude quota reading → null (never a fabricated bucket).
function normalize(raw, nowMs) {
  if (typeof raw === 'string') return parseCliUsageText(raw, nowMs);
  if (!raw || typeof raw !== 'object') return null;
  if (raw.rate_limits && typeof raw.rate_limits === 'object') return ClaudeCodeAdapter.parseGetUsageResponse(raw);
  if (raw.five_hour || raw.seven_day || Array.isArray(raw.limits)) return parseOAuthUsage(raw);
  return null;
}

// The chat-mode banner regex session-stdout gates on (2.260.0) — the banner
// is a BOOLEAN wall signal (design-wall-machine §1: text is never a data
// source); parseLimitBanner names the bucket for the passive cache mark only.
const LIMIT_BANNER_RE = /You've (?:reached|hit) your .{0,40} limit/;

// Classify one stream-json record. Returns null for anything that is not a
// quota/wall signal.
//   {source:'rate_limit_event', kind:'exhausted'|'reading'|'meta', bucket, scopedName, resetsAtMs, ev}
//   {source:'limit-banner',     kind:'exhausted', bucket, scopedName, resetsAtMs:0, text}
function signalFromStream(record) {
  if (!record || typeof record !== 'object') return null;
  if (record.type === 'rate_limit_event') {
    const ev = parseRateLimitEvent(record);
    if (!ev) return null;
    const kind = ev.status === 'rejected' ? 'exhausted' : (ev.utilization != null ? 'reading' : 'meta');
    return { source: 'rate_limit_event', kind, bucket: ev.kind, scopedName: ev.scopedName || null, resetsAtMs: (Number(ev.resetsAt) || 0) * 1000, ev };
  }
  if (record.type === 'assistant' && Array.isArray(record.message?.content)) {
    for (const b of record.message.content) {
      if (b?.type !== 'text' || typeof b.text !== 'string' || !LIMIT_BANNER_RE.test(b.text)) continue;
      const hit = ClaudeCodeAdapter.parseLimitBanner(b.text);
      if (!hit) continue;
      return { source: 'limit-banner', kind: 'exhausted', bucket: hit.kind, scopedName: hit.name || null, resetsAtMs: 0, text: b.text };
    }
  }
  return null;
}

/** Weekly windows (7-day + model-scoped weekly) reset on a FIXED per-account
 *  anchor: every reset is exactly 7 days after the previous one. When a
 *  reading carries no reset time (the CLI's /usage panel omits it while a
 *  bucket sits at 0%), the next reset is still knowable from the last one we
 *  observed — deterministic, owner-asked 2.369.33. Returns unix seconds of the
 *  first prev + k·period strictly in the future, or null. 5-hour windows are
 *  NOT projectable (they start with the first request), so callers never
 *  pass those here. */
function projectReset(prevResetsAt, periodSec, nowSec) {
  const prev = Number(prevResetsAt) || 0, period = Number(periodSec) || 0;
  if (!prev || period <= 0) return null;
  const now = Number(nowSec) || Math.floor(Date.now() / 1000);
  if (prev > now) return prev;
  const k = Math.floor((now - prev) / period) + 1;
  return prev + k * period;
}
const WEEK_SEC = 7 * 86400;

// ── THE TYPED LIMIT SET (src/quota-model.js) ────────────────────────────────
// Every claude reading shape becomes ONE typed set, so the write path and every
// reader see the same object no matter which of the four channels produced it.
// The claude account holds:
//   • ONE plan limit (`plan`) with a '5h' and a '7d' window,
//   • ONE model-scoped limit PER `scopedWeekly` entry — measured on this
//     instance, exactly one exists (Fable; owner: "除了 fable，没有模型 specific
//     的用量限制的"), but the shape is a LIST because the vendor's payload is,
//   • an `overage` limit when the account carries extra usage (`spend`, from
//     `extra_usage`) or an overage state (`rate_limit_event`'s overage fields).
// `familyOf` is injected by the caller (src/model-family.js) — this file is in
// the SHARED tier and quota-model is PURE, so neither may reach for it.
// (`quotaModel` is required at the top of this file — see the note there.)

const CLAUDE_EXTRA_KEYS = ['orgUuid', 'orgName', 'orgEmail', 'email', 'name', 'planType', 'overallStatus', 'scopedFetchedAt', 'spend', 'corroborated'];

/** One claude reading (any of the four shapes) → a typed LimitSet.
 *  `raw` is either a raw payload `normalize()` understands, or an already
 *  normalized snapshot (the historical cache shape). Returns null when the
 *  payload is not a claude quota reading at all — never a fabricated set. */
function toLimitSet(raw, { identity = null, source = null, nowMs = null, familyOf = null } = {}) {
  const at = Number(nowMs) || Date.now();
  const snap = (raw && typeof raw === 'object' && (raw.fiveHour || raw.sevenDay || Array.isArray(raw.scopedWeekly)))
    ? raw : normalize(raw, at);
  if (!snap) return null;
  const set = quotaModel.fromLegacy(snap, {
    identity, source: source || snap.source || null, fetchedAt: snap.fetchedAt || at,
    limitId: 'plan', familyOf, extraKeys: CLAUDE_EXTRA_KEYS,
  });
  // «NO 5h LIMIT» as the PARSE stated it (lane no-5h-window): the mark rides the parse result only, so a stored
  // snapshot handed in here claims nothing.
  const absent = quotaModel.absentWindowsOf(snap);
  if (absent.length) {
    const i = set.limits.findIndex((l) => l && l.limitId === 'plan');
    if (i >= 0) set.limits[i] = quotaModel.markWindowsAbsent(set.limits[i], absent, snap.fetchedAt || at);
    else set.limits.unshift(quotaModel.markWindowsAbsent(quotaModel.makeLimit({ limitId: 'plan', scope: 'plan', windows: [], source: set.source, fetchedAt: snap.fetchedAt || at }), absent, snap.fetchedAt || at));
  }
  // EXTRA USAGE IS ITS OWN LIMIT, not a footnote on the plan. `spend` is REAL
  // DOLLARS past the subscription allowance: with overage on, utilization stays
  // under 1 while every token is billed, so an account ranked on utilization
  // alone looks like the member with the MOST headroom (design §1.4). Modelling
  // it as a limit is what lets a reader ask about it at all.
  const sp = snap.spend;
  if (sp && typeof sp === 'object' && (Number.isFinite(Number(sp.used)) || Number.isFinite(Number(sp.pct)))) {
    const pct = Number(sp.pct);
    const win = quotaModel.makeWindow({
      kind: 'monthly', minutes: 0,
      // `spend.pct` is PERCENT — parseOAuthUsage stores `extra_usage.utilization`
      // as the endpoint sends it (the same 0-100 scale as five_hour) — so it is
      // clamped, never re-guessed (the retired `pct <= 1 ? pct * 100 : pct` read
      // one percent of overage as a hundred; 2.369.99, same class as above).
      usedPct: Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : null,
      resetsAt: sp.resetsAt, measuredAt: at,
    });
    const i = set.limits.findIndex((l) => l.limitId === 'overage');
    const flags = { ...(i >= 0 ? set.limits[i].flags : {}), used: Number(sp.used), limit: sp.limit == null ? null : Number(sp.limit), currency: sp.currency || 'USD' };
    const lim = quotaModel.makeLimit({ limitId: 'overage', scope: 'overage', name: 'Extra usage', windows: [win], flags, source: set.source, fetchedAt: at });
    if (i >= 0) set.limits[i] = quotaModel.mergeLimit(set.limits[i], lim); else set.limits.push(lim);
  }
  return set;
}

/** ONE parsed `rate_limit_event` → a typed set carrying exactly ONE limit with
 *  exactly ONE window. That is the honest shape: the record names one bucket,
 *  and `mergeLimitSets` is what puts it back beside the others without
 *  disturbing them (the per-bucket `applyTo` this replaces had to hand-preserve
 *  every field it was not writing — five fields have been lost that way). */
function limitSetFromEvent(ev, { identity = null, source = 'rate-limit-event', nowMs = null, familyOf = null } = {}) {
  if (!ev || (ev.kind !== 'fiveHour' && ev.kind !== 'sevenDay' && ev.kind !== 'scoped')) return null;
  const at = Number(nowMs) || Date.now();
  // EVERY LANE THE RECORD STATES (2.1.274 `unifiedWindows`, inc-mubu23bd-5vxi):
  // the representative bucket plus each window the response carried, each on
  // the lane its own name decides — the plan limit gathers the 5h/7d windows,
  // a scoped lane is its own model limit (the un-named model cap under the
  // placeholder id). An older record still yields exactly one bucket.
  // A REJECTION IS A READING OF 100 %, and its window is whatever the record
  // stated — never a guess here. (The bounded `now + 5h/24h` guess the cache
  // writer makes when a rejection states no reset stays in the write path,
  // where the previous value is in hand to prefer first.)
  const { lanesOf } = require('../rate-limit-capture.js');
  const limits = [];
  let plan = null;
  for (const lane of lanesOf(ev)) {
    const usedPct = lane.dead ? 100 : (lane.utilization != null ? Math.max(0, Math.min(1, lane.utilization)) * 100 : null);
    const status = lane.dead ? 'limited' : (lane.status || null);
    const win = quotaModel.makeWindow({ kind: lane.kind === 'fiveHour' ? '5h' : '7d', usedPct, resetsAt: lane.resetsAt, measuredAt: at, status });
    if (lane.kind === 'scoped') {
      const name = String(lane.displayName || lane.scopedName || '');
      const limitId = quotaModel.scopedLimitId(name);
      const placeholder = limitId === quotaModel.MODEL_CAP_PLACEHOLDER.limitId;
      limits.push(quotaModel.makeLimit({
        limitId, name, scope: 'model',
        model: placeholder ? null : name, family: placeholder ? null : (familyOf ? familyOf(name) : null),
        windows: [win], flags: { asOf: at }, source, fetchedAt: at,
      }));
    } else {
      if (!plan) { plan = quotaModel.makeLimit({ limitId: 'plan', scope: 'plan', windows: [], source, fetchedAt: at }); limits.push(plan); }
      plan.windows.push(win);
    }
  }
  if (ev.overage && Object.values(ev.overage).some((v) => v !== undefined)) {
    limits.push(quotaModel.makeLimit({ limitId: 'overage', scope: 'overage', name: 'Extra usage', windows: [], flags: { ...ev.overage, asOf: at }, source, fetchedAt: at }));
  }
  // (a record naming the week and no five_hour lays NO tombstone here — r3: it is one passive witness, counted by
  // the write path; see usage-cache-write `passiveAnswer`)
  return quotaModel.makeLimitSet({ identity, fetchedAt: at, source, limits });
}

// rate_limit_event rawTypes that name the WEEKLY window without its lane (seven_day vs seven_day_opus/sonnet):
// the pool engine defers such a rejection until the lane is known (laneIsProvisional) — moved here from the
// engine (rv-harnesses H2), so the engine asks the session's source instead of naming the harness.
const UNSCOPED_WEEKLY_TYPES = new Set(['seven_day', 'weekly']);
// THE FAMILIES THE VENDOR CAPS OF ITS OWN (主开发 r8302, the unscoped-refusal law). Measured: claude 2.1.267's rate_limit_event
// types name `seven_day_opus` and `seven_day_sonnet` (record-shape.js), and the Fable cap is named by its banner («You've reached
// your Fable limit» — the engine's MEASURED VOCABULARY note). A family outside this list and outside a member's own readings has
// no cap of its own there: an unscoped weekly refusal of it can only be the plan week (usage-pool-engine unscopedLaneVerdict).
const CAP_FAMILIES = new Set(['fable', 'opus', 'sonnet']);
// THE SERVE CENSUS (2026-10-08, lane pool-subscription-lapsed): the CLOSED list of Anthropic sentences that say a
// subscription no longer SERVES Claude Code — a durable member state (account-pool-auto serveAfterFailure), not the
// 10-minute auth mark. Measured with `strings` over the installed CLI 2.1.288 (the facts law), nothing guessed:
//   • 'Your organization has disabled Claude subscription access for Claude Code · Use an Anthropic API key
//     instead, or ask your admin to enable access' — the CLI's words (its error kind `oauth_org_not_allowed`) for an
//     API 401/403 whose message is the second row; the owner's canceled UCI Max answered exactly this (2026-10-08 13:30Z).
//   • 'OAuth authentication is currently not allowed for this organization' — that API message itself (the CLI's
//     own test, hEt), which an error record can carry raw.
// NOT a lapse, deliberately (stay the 10-minute `auth` mark): 'Your account is on hold and can't sign in to Claude
// Code' (account_on_hold — a hold/appeal, not a plan), 'organization has been disabled', OAuth revoked/expired —
// an unknown wording is NEVER promoted to a lapse.
const SERVE_CENSUS = Object.freeze([
  Object.freeze({ kind: 'lapsed', needle: 'has disabled Claude subscription access for Claude Code', cli: '2.1.288' }),
  Object.freeze({ kind: 'lapsed', needle: 'OAuth authentication is currently not allowed for this organization', cli: '2.1.288' }),
]);
function classifyServeFailure(info = {}) {
  const msg = String((info && info.message) || '');
  for (const row of SERVE_CENSUS) if (msg.includes(row.needle)) return { kind: row.kind, why: row.needle };
  return classifyAuthFailure(info) ? { kind: 'auth', why: msg.slice(0, 120) } : null;
}
module.exports = { projectReset, WEEK_SEC, unscopedWeeklyTypes: UNSCOPED_WEEKLY_TYPES, capFamilies: CAP_FAMILIES,
  normalize,
  statesOverage: true, // its limit reports say whether paid overage is in use (`overageStatus`, `isUsingOverage`): src/rate-limit-capture.js books it, src/readings-proof.js waits for it
  predict: 'claude', // its prediction adapter, by name (src/harnesses/predict-adapters.js)
  signalFromStream,
  // THE ROW ITS READS ANSWER TO (lane usage-predict, 2026-11-16 — one row per vendor): every Claude usage read (the ⟳, the popup's
  // refresh, the CLI's background refresh) answers to this instance row; its «off» («never contact Anthropic») refuses them all,
  // a person's press included — src/server/cli-usage-door.js reads it as the vendor's row for any account of this harness
  readsRow: 'accounts.onDemandQuotaRefresh',
  probe: capsOf('claude').quotaProbe, // 'cli-usage': the `claude -p /usage` auto-cli rung (usage-routes refreshViaCliPanel)
  classifyAuthFailure,               // the pool's Anthropic-wording classifier (src/auth-failure-words.js), the same function the pool exports
  classifyServeFailure, SERVE_CENSUS, // a LAPSED subscription (durable) vs a transient auth failure (the 10-min mark)
  // THE RESET-CREDIT SEMANTICS (src/reset-credit.js, design-reset-credits §1): an
  // Anthropic reset REFILLS IN PLACE (the weekly deadline does not move). A fact
  // about the vendor, not a capability — `capsOf('claude').resetCredit` stays
  // false (the CLI offers only the interactive /limit-reset, §ban-safety).
  resetCreditVendor: 'anthropic',
  // THE OVERLOAD ENUM (lane auto-resume-bulk): the values of the assistant record's typed `error` that mean "the model
  // was overloaded" — the CLI fills it from the HTTP status (2.1.308: 529 or `overloaded_error` → "overloaded"; 429 →
  // "rate_limit", a different fact). A turn that ENDS on one is a stop the card marks (src/stopped-by.js stopVerdict).
  overloadErrors: Object.freeze(['overloaded']),
  // THE TYPED PRODUCERS (src/quota-model.js) — the write path takes these.
  // `limitSetFromSnapshot` is the HARNESS-NEUTRAL name the engine dispatches on
  // (`quotaSourceFor(backend).limitSetFromSnapshot`), never a backend-id branch:
  // for claude a normalized snapshot IS one of the shapes toLimitSet accepts.
  toLimitSet, limitSetFromEvent, CLAUDE_EXTRA_KEYS,
  limitSetFromSnapshot: (snap, opts) => toLimitSet(snap, opts),
  // named helpers for current callers / tests
  parseCliUsageText, parseOAuthUsage, LIMIT_BANNER_RE,
};
