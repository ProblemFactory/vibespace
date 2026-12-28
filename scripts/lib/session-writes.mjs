// THE SESSION's FIELD WRITES, ANY RECEIVER — the schema suite's detector (design-account-hardening §4.4f, moved here verbatim from
// scripts/test-session-schema.mjs by lane bl-chat-a, 主开发 r11211 W4, so test-card-lines §7 derives the session's fields from the SAME
// scan). `forms: 'all'` also reads a bracket write («x['_f'] =»), Object.assign(x, {_f: …}) and a spread ({ ...x, _f: … }).
import fs from 'node:fs';
import path from 'node:path';

/** the files the hub's session fields are written in (REPO: the tree) */
export function hubFiles(REPO) {
  return [
  'server.js', 'src/ws-handler.js', 'src/ws-create.js', 'src/normalizers.js', // normalizers: the rebuild gate writes _rebuildQueue/_rebuildPromise (2.369.16)
  'src/routes/sessions.js', 'src/agent-routes.js', 'src/usage-routes.js',
  'src/harnesses/codex-quota.js', // the live quota read's waiters (_codexLimitsWaiters) moved here from the pool engine (lane dc-pool-quota)
  'src/copied-from.js', // row B-98ea unit 3 (主开发 r11278 P2): the copied-from list's writer, called by the three stdout parsers (_forkAdopted)
  'src/mode-reach.js', // the commands of Codex that run now and which of them a person said yes to (_cmdYes), called by its stdout parser (主开发 r17094)
  ...fs.readdirSync(path.join(REPO, 'src/server')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/' + f),
  ...fs.readdirSync(path.join(REPO, 'src/server/stdout')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/stdout/' + f), // S5: the per-protocol stdout consumers (owner 'stdout')
  ];
}

// THE DETECTOR READS ANY RECEIVER (design-account-hardening §4.4f, 2026-09-08).
// It used to match `session._x =` / `sess._x =` only — and the live session
// object is passed around as `s`, `s2`, `sessionObj`, … everywhere, so eight
// real fields were invisible to it, including `s._lastStopNudge`: the sole
// rate limiter on the largest measured automatic spender in the product (550
// Stop-nudge mini-turns in 3 days on this instance). A blackboard guard that
// only sees one spelling of the blackboard is not a guard.
//
// Widening to "any identifier" also catches receivers that are NOT sessions
// (ws clients, plugin records, the `data` payload of a create), so those are
// an ALLOWLIST WITH A REASON, in the shape every other census in this repo
// uses: an entry that stops matching anything FAILS too, so the list cannot
// quietly grow stale around a field that became a session field.
export const NON_SESSION = [
  { recv: 'global', why: 'the two global telemetry hooks (__vsEvent/__vsMetric) — the process, not a session' },
  { recv: 'wss', why: 'the WebSocket SERVER (heartbeat pulse/timer) — src/server/ws-heartbeat.js' },
  { recv: 'ws', why: 'one WebSocket CLIENT connection (liveness), not the session it is attached to' },
  { recv: 'client', why: 'the same client connection under its other local name (heartbeat misses)' },
  { recv: 'rec', why: 'a PLUGIN registry record (crash timer / content-type warning) — src/server/plugin-loader.js' },
  { recv: 'dm', why: 'a DeviceManager handle (dial pairing stream), not a session' },
  { recv: 'locals', why: "express app.locals (the login-wake floor) — src/server/account-usage-routes.js" },
  { recv: 'out', why: 'a response payload being assembled (the __global__ usage key), not a session' },
  { recv: 'p', why: 'a workflow PHASE row while titles are being merged — src/routes/sessions.js' },
  { recv: 'h', why: 'a workflow-watcher handle (announced-once latch) — src/server/usage-pool-engine.js' },
  { recv: 'data', why: 'the ws CREATE payload (spawn-time hints: _placementModelHint, _effOutputStyle) — it is consumed at spawn and never stored on the session' },
  { recv: 'spawnAccount', why: 'the resolved ACCOUNT record for one spawn (_hostSubReady), not a session' },
  { recv: 'this', files: ['src/codex-session-store.js'], why: 'a class instance\'s OWN field (src/codex-session-store.js: its transcript reader and wrapper-meta classes) — a live session is a plain object, never `this`' },
  { recv: 'mm', files: ['src/server/history-floor.js', 'src/normalizers.js', 'src/server/card-lines.js', 'src/server/short-load.js'], why: 'the conversation\'s LIST (a MessageManager): at its floor\'s cut its _headCut, the count of the cards that left its front, and its _leftRows, one row of each (and in front of those the rows of what stands above a list that begins inside its file); at a load its _load, where its cards\' records begin. Rows of the list\'s own fields (src/server/card-lines.js), never a session\'s' },
  { recv: 'fresh', why: 'the helper viewer\'s VIEW being built from disk (a MessageManager, src/ws-handler.js): its _heldIds, the ids it read, goes with the view (the helper watch, 主开发 r7440), not a session' },
];

/** → { writes: field → Set(file) (SESSION fields), others: receiver → Set(field) (the allowlisted non-session receivers) } */
export function sessionWrites(REPO, files, { forms = 'assign', extra = [] } = {}) {
  const writes = new Map(), others = new Map(), allow = [...NON_SESSION, ...extra];
  const note = (recv, field, f) => {
    // 主开发 r11372 (3): an entry with `files` holds only there
    if (allow.some((n) => n.recv === recv && (!Array.isArray(n.files) || n.files.includes(f)))) { if (!others.has(recv)) others.set(recv, new Set()); others.get(recv).add(field); return; }
    if (!writes.has(field)) writes.set(field, new Set());
    writes.get(field).add(f);
  };
  for (const f of files) {
    let src = '';
    try { src = fs.readFileSync(path.join(REPO, f), 'utf-8'); } catch { continue; }
    for (const m of src.matchAll(/\b([A-Za-z_$][\w$]*)\._([A-Za-z0-9_]+)\s*(?:\|\||&&|\?\?|[-+])?=[^=]/g)) note(m[1], '_' + m[2], f);   // row B-0848: «||=», «??=», «+=» are writes too (three fields had no row)
    if (forms !== 'all') continue;
    for (const m of src.matchAll(/\b([A-Za-z_$][\w$]*)\[\s*['"`](_[A-Za-z0-9_]+)['"`]\s*\]\s*=[^=]/g)) note(m[1], m[2], f);
    for (const m of src.matchAll(/Object\.assign\(\s*([A-Za-z_$][\w$]*)\s*,\s*\{([^{}]*)\}/g)) for (const k of m[2].matchAll(/(?:^|,)\s*(_[A-Za-z0-9_]+)\s*(?::|,|$)/g)) note(m[1], k[1], f);
    for (const m of src.matchAll(/\{\s*\.\.\.\s*([A-Za-z_$][\w$]*)\s*,([^{}]*)\}/g)) for (const k of m[2].matchAll(/(?:^|,)\s*(_[A-Za-z0-9_]+)\s*(?::|,|$)/g)) note(m[1], k[1], f);
  }
  return { writes, others };
}
