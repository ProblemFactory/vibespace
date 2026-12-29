'use strict';
// INCIDENT-CAPTURE WIRING (decomposition #4): server console ring + scene
// assembler + routes. Extracted verbatim; late-bound deps arrive as getters
// (hosts/noConvoRef are created after this point in boot order). ORCH tier.
const fs = require('fs');
const path = require('path');
const inc = require('../incident.js'); // the block references `inc.captureLocal` — keep the original binding name
const { placesOf, placeText, addressText, wholeRuns } = require('../journal-place.js');   // B-ae8c the path half (主开发 r11933): what leaves names no person's place, and (r15452 (5)) no address
const { redactSecrets } = require('../secret-shapes.js');          // …and no hidden value (the existing reader, nothing new in it)

function create({ app, rootDir, getActiveSessions, getHosts, getNoConvoRef, readLayouts, sysinfo , listLayoutHistory, getDesktop = null }) {
  const activeSessions = new Proxy({}, { get: (_, k) => { const m = getActiveSessions(); const v = m[k]; return typeof v === 'function' ? v.bind(m) : v; } });
  const hosts = new Proxy({}, { get: (_, k) => { const h = getHosts(); if (!h) return undefined; const v = h[k]; return typeof v === 'function' ? v.bind(h) : v; } });
  const noConvoRef = new Proxy({}, { get: (_, k) => { const r = getNoConvoRef(); if (!r) return undefined; const v = r[k]; return typeof v === 'function' ? v.bind(r) : v; } });
// ── Incident capture ("panic button", 2.238.0): the client posts its ring
// buffers + state snapshot; the server adds ITS OWN scene (sessions digest,
// sysinfo history slice, in-memory console ring, hosts digest) and writes
// data/incidents/<id>/bundle.json. The user relays only the short id; the
// admin reads the bundle later — the scene survives the timezone gap.
const _srvConsoleRing = [], RING_LINE = 500;   // a kept line's bound: what leaves drops the run this cut may have split
for (const _lvl of ['log', 'warn', 'error']) {
  const _orig = console[_lvl].bind(console);
  console[_lvl] = (...args) => {
    try {
      _srvConsoleRing.push({ t: Date.now(), l: _lvl, m: args.map((a) => (a instanceof Error ? (a.stack || a.message) : typeof a === 'string' ? a : JSON.stringify(a))).join(' ').slice(0, RING_LINE) });
      if (_srvConsoleRing.length > 600) _srvConsoleRing.splice(0, _srvConsoleRing.length - 600);
    } catch {}
    _orig(...args);
  };
}
const INCIDENTS_DIR = path.join(rootDir, 'data', 'incidents');
// B-ae8c (主开发 r11929 / r11933, lane bl-ci): THE RING THAT LEAVES IN A BUNDLE. Its lines are masked when a bundle is made (a press,
// rare), never in the console wrapper: the hidden-value shapes (src/secret-shapes.js) and then the places (src/journal-place.js:
// home, the data folder, the install, longest first). The machine's journal keeps the whole line. The real paths are read once,
// off the loop, here. The bundle's FROZEN files (process lines, metas, terminal and transcript tails) are not this door's (r11494 (3)).
let _places = placesOf({ home: require('os').homedir(), install: rootDir });
{ const real = { home: [], data: [] }, home = require('os').homedir(), data = path.join(rootDir, 'data'); let left = 2;
  const land = () => { if (--left === 0) _places = placesOf({ home, install: rootDir, real }); };
  fs.realpath(home, (e, r) => { if (!e && r) real.home.push(r); land(); });
  fs.realpath(data, (e, r) => { if (!e && r) real.data.push(r); land(); }); }
const _outward = (m) => { try { return addressText(placeText(redactSecrets(wholeRuns(m, RING_LINE)).text, _places)); } catch { return '[a journal line the door could not read]'; } };
function _incidentServerState() {
  const out = { t: Date.now(), version: (() => { try { return require(require('path').join(rootDir, 'package.json')).version; } catch { return ''; } })(), uptimeS: Math.round(process.uptime()), rssMB: Math.round(process.memoryUsage().rss / 1048576) };
  try {
    out.sessions = [...activeSessions.entries()].map(([id, s]) => ({
      id, mode: s.mode, backend: s.backend, host: s.host || null,
      cid: s.claudeSessionId || s.backendSessionId || null, name: (s.name || '').slice(0, 40),
      streaming: !!s._isStreaming, historyLoaded: !!s._historyLoaded, clients: s.clients?.size ?? 0,
      remoteState: s._remoteState || null, agentd: !!s.agentdSession,
    }));
  } catch (e) { out.sessions = 'failed: ' + e.message; }
  try { out.sysinfoHistory = sysinfo.history(30 * 60 * 1000); } catch {}
  try { out.hosts = (hosts?.list?.() || []).map((h) => ({ id: h.id, name: h.name, transport: h.dialTokenHash ? 'dial' : 'ssh' })); } catch {}
  out.console = _srvConsoleRing.slice(-400);
  out.console = out.console.map((e) => ({ ...e, m: _outward(e.m) }));   // B-ae8c: what leaves is masked, line by line
  // lane hub-loop-stalls: what held the main loop — the last holds, the since-start table, the loop's utilization (the formatter's words only)
  try { out.loopHolds = require('./sync-fs-witness.js').create().holds()?.report({ maxBytes: 64 * 1024 }) || null; } catch { }   // ≤ 64 KB of JSON (LH.boundReport)
  // The "conversation disappeared" class (2.238.1): what the RESUME BREAKER
  // currently blocks and what remote DISCOVERY last believed — both were
  // load-bearing in the userN incident and neither survives anywhere else.
  try { out.resumeBreakers = [...noConvoRef.map.entries()].map(([cid, at]) => ({ cid, agoS: Math.round((Date.now() - at) / 1000) })); } catch {}
  // LAYOUT state + rollback points (2.296.0): for a layout-destroying bug the
  // window→desktop mapping IS the evidence, and the history index tells a
  // responder whether an intact pre-damage state still exists (it makes the
  // difference between "restore in one click" and hand-editing layouts.json).
  try {
    const lay = (readLayouts ? readLayouts() : {}) || {};
    out.layout = {
      desktops: (lay.desktopMeta || []).map((m) => ({ id: m.id, name: m.name })),
      windowsPerDesktop: Object.fromEntries(Object.entries(lay.desktops || {}).map(([dk, v]) => [dk, ((v?.autoSave || {}).windows || []).length])),
      // window→desktop with its session id: the exact table needed to put a
      // flattened layout back, and small enough to always include
      windows: Object.entries(lay.desktops || {}).flatMap(([dk, v]) => (((v?.autoSave || {}).windows) || []).map((w) => ({
        desk: dk, id: w.id, type: w.type,
        sid: w.openSpec?.backendSessionId || w.openSpec?.serverId || null,
        title: String(w.title || '').slice(0, 40),
      }))).slice(0, 300),
    };
    out.layoutHistory = ((listLayoutHistory ? listLayoutHistory() : []) || []).slice(0, 40);
  } catch (e) { out.layout = e && e.code === 'store_unread' ? { held: e.held || null } : 'failed: ' + e.message; }   // B-225b R8: a HELD layouts.json is recorded as held (never «failed», never an empty desktop)
  // DESKTOP (2.369.118, userW's "Desktop disconnected" bundle carried nothing about
  // the picture server or the bridge): the singleton's last known state, every
  // desktop-app session and the stream bridge's counters.
  try {
    const d = getDesktop ? getDesktop() : null;
    if (d) {
      out.desktop = {};
      try { const f = d.vnc.singletonFacts(); out.desktop.singleton = { running: f.running, display: f.display, port: f.port, atFile: !!f.sock }; } catch (e) { out.desktop.singleton = 'failed: ' + e.message; }
      try { out.desktop.apps = d.keeper.listApps().slice(0, 40); } catch (e) { out.desktop.apps = 'failed: ' + e.message; }
      try { out.desktop.streams = d.stream.stats(); } catch (e) { out.desktop.streams = 'failed: ' + e.message; }
    } else out.desktop = null;
  } catch (e) { out.desktop = 'failed: ' + e.message; }
  try {
    const dc = JSON.parse(fs.readFileSync(path.join(rootDir, 'data', 'remote-sessions-cache.json'), 'utf8'));
    out.discoveryCache = Object.fromEntries(Object.entries(dc.hosts || dc || {}).map(([hid, v]) => {
      const list = Array.isArray(v?.sessions) ? v.sessions : Array.isArray(v) ? v : [];
      return [hid, { count: list.length, ids: list.slice(0, 40).map((x) => String(x.sessionId || x.id || '').slice(0, 8)) }];
    }));
  } catch {}
  return out;
}
// Which conversations + hosts does this incident touch? Everything the
// FREEZE needs to target: live sessions, the client's visible session list,
// and any id currently blocked by the resume breaker (the disappeared class).
function _incidentTargets(clientSnapshot) {
  const cids = new Set(), hostIds = new Set(), terminalIds = new Set();
  try {
    for (const [id, s] of activeSessions) {
      if (s.claudeSessionId) cids.add(s.claudeSessionId);
      if (s.backendSessionId) cids.add(s.backendSessionId);
      if (s.host) hostIds.add(s.host);
      if (s.mode === 'terminal' && !s.host) terminalIds.add(String(id)); // raw PTY tail (2.369.118)
    }
  } catch {}
  // the client's own terminal windows: ids are file names under data/session-buffers, so only the session-id shape is ever a target
  const idOk = (x) => typeof x === 'string' && /^[\w.-]+$/.test(x) && !x.includes('..');
  try { for (const w of (clientSnapshot?.windows || [])) if (w?.type === 'terminal' && idOk(w?.spec?.backendSessionId) && !w.spec.hostId) terminalIds.add(w.spec.backendSessionId); } catch {}
  try {
    for (const s of (clientSnapshot?.sessions || []).slice(0, 60)) {
      if (s?.id) cids.add(s.id);
      if (s?.host) hostIds.add(s.host);
    }
  } catch {}
  try { for (const cid of noConvoRef.map.keys()) cids.add(cid); } catch {}
  return { cids: [...cids].filter(Boolean), hostIds: [...hostIds].filter(Boolean), terminalIds: [...terminalIds].filter(Boolean) };
}
/** THE FREEZE OFF THE MAIN THREAD (lane vault-slow-load addendum): captureLocal + env.json in a one-worker SafeFs
 *  (src/server/incident-freeze-worker.js), started for this capture and closed after it — the loop keeps answering pages
 *  while a scene with gigabyte transcripts is copied and hashed. → the worker's {ms, pruned, where}. */
function freezeOffLoop(payload) {
  const { SafeFs } = require('../safe-fs.js');
  const pool = new SafeFs({ workerPath: path.join(__dirname, 'incident-freeze-worker.js'), name: 'incident-freeze', poolSize: 1,   /* B-3b03: no inline road — a worker that cannot start refuses the freeze by name */ timeouts: { freeze: 10 * 60 * 1000 } });
  return pool.call('freeze', payload).finally(() => { try { pool.close(); } catch { } });
}
app.post('/api/incident', async (req, res) => {
  try {
    const id = 'inc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const dir = path.join(INCIDENTS_DIR, id);
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(path.join(dir, 'bundle.json'), JSON.stringify({
      id, at: new Date().toISOString(), note: String(req.body?.note || '').slice(0, 2000),
      clientVersion: String(req.body?.version || ''), client: { rings: req.body?.rings, snapshot: req.body?.snapshot },
      server: _incidentServerState(),
    }, null, 1));
    // ── FREEZE THE SCENE (2.239.0) ──────────────────────────────────────
    // The user WILL now go troubleshoot — ssh in, resume, kill — and destroy
    // every volatile fact (process tree, locks, metas, transcript state).
    // Copy it all out first. Runs async so the id comes back instantly; a
    // `env.json.pending` marker tells a later reader the capture was cut off
    // (server killed mid-freeze) rather than empty by design.
    const targets = _incidentTargets(req.body?.snapshot);
    await fs.promises.writeFile(path.join(dir, 'env.json.pending'), JSON.stringify({ startedAt: new Date().toISOString(), targets }, null, 1));
    (async () => {
      try {
        const inc = require('../incident.js');
        // lane vault-slow-load addendum: the local freeze (+ env.json + the prune) runs in its own worker — never the loop
        const frozen = await freezeOffLoop({ dir, dataDir: path.join(rootDir, 'data'), cids: targets.cids, terminalIds: targets.terminalIds, targets });
        if (hosts && targets.hostIds.length) {
          const remote = await inc.captureRemote({ hosts, hostIds: targets.hostIds, cids: targets.cids, by: require('../routes/vault.js').pressOfReq(req) });
          await fs.promises.writeFile(path.join(dir, 'remote.json'), JSON.stringify(remote, null, 1));
        }
        await fs.promises.rm(path.join(dir, 'env.json.pending'), { force: true });
        console.log(`[incident] ${id}: scene frozen (${targets.cids.length} conversations, ${targets.hostIds.length} hosts) in ${frozen && frozen.ms} ms ${frozen && frozen.where === 'worker' ? 'off the main thread' : 'on the main thread (no worker)'}`);
      } catch (e) {
        console.warn('[incident] async freeze failed:', e.message); // NEVER swallow — a silent catch hid a missing binding for one release
        try { fs.writeFileSync(path.join(dir, 'env-error.txt'), String(e.stack || e.message)); } catch {}
        console.error(`[incident] ${id}: freeze failed:`, e.message);
      }
    })();
    // prune: newest 30 kept — before the answer, through the async fs (a recursive rm of frozen tails is not the loop's)
    try {
      const all = (await fs.promises.readdir(INCIDENTS_DIR)).filter((d) => d.startsWith('inc-')).sort();
      for (const d of all.slice(0, Math.max(0, all.length - 30))) await fs.promises.rm(path.join(INCIDENTS_DIR, d), { recursive: true, force: true });
    } catch {}
    console.log(`[incident] captured ${id}${req.body?.note ? ` (a note of ${String(req.body.note).length} characters)` : ''}`);   // B-ae8c: the note's size, never its words — they stay in the bundle
    res.json({ id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/incident/:id/append', (req, res) => {
  try {
    const id = String(req.params.id || '');
    if (!/^inc-[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'bad id' });
    const dir = path.join(INCIDENTS_DIR, id);
    if (!fs.existsSync(dir)) return res.status(404).json({ error: 'unknown incident' });
    fs.writeFileSync(path.join(dir, 'followup.json'), JSON.stringify({
      at: new Date().toISOString(), client: { rings: req.body?.rings, snapshot: req.body?.snapshot }, server: _incidentServerState(),
    }, null, 1));
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get('/api/incidents', (req, res) => {
  try {
    const out = [];
    for (const d of (fs.existsSync(INCIDENTS_DIR) ? fs.readdirSync(INCIDENTS_DIR) : []).sort().reverse().slice(0, 30)) {
      try { const b = JSON.parse(fs.readFileSync(path.join(INCIDENTS_DIR, d, 'bundle.json'), 'utf8')); out.push({ id: b.id, at: b.at, note: b.note }); } catch {}
    }
    res.json({ incidents: out });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
  return { _srvConsoleRing };
}
module.exports = { create };
