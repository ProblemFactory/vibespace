/**
 * incident.js — FREEZE THE SCENE (2.239.0, the admin's correction to 2.238.0:
 * "他为了修复这个问题可能自己跑去机器里试图 resume、kill，现场就被破坏了").
 *
 * The panic button's value is not the UI timeline — it is that everything a
 * user's own troubleshooting DESTROYS is copied out first:
 *   · session metas + wrapper metas (clobbered by every kill/respawn)
 *   · dtach socket + process table (a kill erases the whole tree)
 *   · claude lock files (deleted on exit) — LOCAL and on every referenced host
 *   · transcript IDENTITY: size + mtime + sha256 (a manual `--resume` of a
 *     live id double-writes or forks; the hash proves divergence afterwards)
 *   · remote process table (the "is it actually still running" question that
 *     took a whole investigation to answer for userN's session)
 * Everything here is READ-ONLY and bounded: child processes with timeouts (a
 * hung mount must never wedge a capture — §2.108.3), size-capped file copies,
 * per-host probe caps, and every step individually try/caught so a dead host
 * degrades the bundle instead of failing it.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');

// The harness registry names where each harness's conversations live
// (store.locate / store.remoteFind) — the freeze iterates it instead of
// knowing any backend (B-8ebb). Lazy: incident.js stays importable alone.
const listHarnesses = () => require('./harnesses').list();
/** Every registered harness's declared incident SCENE (`store.scene`, dc-twins M4): `process` (its word in the process
 *  table), `locks` (the $HOME-relative dir of lock files the CLI deletes on exit), `listings` ([label, dir, max]) and
 *  `version` (the CLI's name for `--version`). captureLocal and the remote script read the SAME rows — a harness is
 *  captured by declaring them, never by an edit here. */
function scenes() {
  let hs = [];
  try { hs = listHarnesses(); } catch { hs = []; }
  return hs.filter((h) => h.store && h.store.scene && typeof h.store.scene === 'object').map((h) => ({ id: h.id, ...h.store.scene }));
}
const reWord = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MAX_HOSTS = 6;
const MAX_CIDS = 12;
// per session-meta / wrapper-meta file: copied WHOLE up to this ceiling, and
// above it trimmed as DATA into valid JSON (inc-mudv05ja-n5rv — the 64 KiB byte
// cap froze every meta carrying taskRecords (2.369.140) unparseable)
const META_COPY_MAX = 2 * 1024 * 1024;
const META_PARSE_MAX = 16 * 1024 * 1024; // above this a meta is not parsed (a sync parse on the server loop) — marker + raw tail
const BUF_TAIL = 256 * 1024;          // per session buffer tail
const TRANSCRIPT_TAIL = 512 * 1024;   // per local transcript tail
const TERMINAL_TAIL = 64 * 1024;      // per terminal-mode session: the last raw PTY bytes (2.369.118)

function sh(cmd, args, timeoutMs = 8000) {
  return new Promise((resolve) => {
    try {
      execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024, killSignal: 'SIGKILL' },
        (err, stdout, stderr) => resolve(String(stdout || '') + (err && stderr ? '\n[stderr] ' + stderr : '')));
    } catch (e) { resolve('[failed] ' + e.message); }
  });
}

function statOf(fp) {
  try {
    const st = fs.statSync(fp);
    return { size: st.size, mtime: new Date(st.mtimeMs).toISOString(), mode: (st.mode & 0o777).toString(8), uid: st.uid };
  } catch (e) { return { error: e.code || e.message }; }
}

function sha256Head(fp, bytes = 0) {
  try {
    const h = crypto.createHash('sha256');
    const fd = fs.openSync(fp, 'r');
    try {
      const st = fs.fstatSync(fd);
      const len = bytes ? Math.min(bytes, st.size) : st.size;
      const CH = 1024 * 1024;
      const buf = Buffer.alloc(Math.min(CH, len || 1));
      let pos = 0;
      while (pos < len) {
        const n = fs.readSync(fd, buf, 0, Math.min(CH, len - pos), pos);
        if (n <= 0) break;
        h.update(buf.subarray(0, n));
        pos += n;
      }
      return h.digest('hex');
    } finally { fs.closeSync(fd); }
  } catch (e) { return 'err:' + (e.code || e.message); }
}

/** The LAST `cap` bytes of a file (a terminal buffer's recent screen). */
function copyTail(src, dest, cap) {
  try {
    const st = fs.statSync(src);
    const n = Math.min(st.size, cap);
    const fd = fs.openSync(src, 'r');
    try {
      const buf = Buffer.alloc(n);
      // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW): read to the length asked at its start; a
      // frozen copy never holds zeros for bytes it did not read — short, NO file is written and the bundle says so by name
      let got = 0;
      while (got < n) { const k = fs.readSync(fd, buf, got, n - got, st.size - n + got); if (!(k > 0)) break; got += k; }
      if (got < n) return { error: 'short-read', read: got, asked: n };
      fs.writeFileSync(dest, buf);
      return { bytes: n, truncatedFrom: st.size > cap ? st.size : null };
    } finally { fs.closeSync(fd); }
  } catch (e) { return { error: e.code || e.message }; }
}
function copyCapped(src, dest, cap) {
  try {
    const st = fs.statSync(src);
    const fd = fs.openSync(src, 'r');
    try {
      const start = st.size > cap ? st.size - cap : 0;
      const buf = Buffer.alloc(Math.min(cap, st.size));
      // r7522 (4): read to the length asked at its start (as copyTail); short, NO file is written and the bundle says so by name —
      // never a short copy beside a whole one with no mark
      let n = 0;
      while (n < buf.length) { const k = fs.readSync(fd, buf, n, buf.length - n, start + n); if (!(k > 0)) break; n += k; }
      if (n < buf.length) return { error: 'short-read', read: n, asked: buf.length };
      fs.writeFileSync(dest, buf);
      return { bytes: n, truncatedFrom: st.size > cap ? st.size : null };
    } finally { fs.closeSync(fd); }
  } catch (e) { return { error: e.code || e.message }; }
}

/** A JSON file frozen WHOLE up to `ceiling` bytes; above it a VALID JSON
 *  trimmed as data, never a byte-truncated file (inc-mudv05ja-n5rv: the 64 KiB
 *  byte cap cut exactly the metas of sessions with workflows — 40 taskRecords ≈
 *  97 KB — into unparseable halves). Trim ladder: the LARGEST top-level array
 *  keeps its newest records (halving until the file fits), then the next; a
 *  non-array field too big to fit is dropped. `_frozenTrimmed` names every
 *  field touched and the original size. An unparseable file over the ceiling
 *  becomes `{_frozenTrimmed: {unparseable}, rawTail}` — the tail as a string.
 *  `asker` false: who asked for a start (the book of decisions' author, beside what that start still owes) stays here: its place says null. */
const ASKER_RE = /"who"\s*:\s*\{\s*"kind"(?:[^"{}]|"(?:[^"\\]|\\.)*")*\}/g;
function copyJsonWhole(src, dest, ceiling = META_COPY_MAX, { asker = true } = {}) {
  try {
    const st = fs.statSync(src), whole = st.size <= ceiling, bare = (t) => (asker ? t : t.replace(ASKER_RE, '"who":null')), text = (asker && whole) || st.size > META_PARSE_MAX ? null : fs.readFileSync(src, 'utf8');
    if (whole && (text === null || bare(text) === text)) { fs.copyFileSync(src, dest); return { bytes: st.size, trimmed: false }; }
    const marker = { originalBytes: st.size, ceiling, dropped: [] };
    let obj = null;
    if (text !== null) { try { obj = JSON.parse(bare(text)); } catch { obj = null; } }
    const size = (o) => Buffer.byteLength(JSON.stringify(o));
    let out;
    if (whole && obj && typeof obj === 'object') out = obj;   // (its size is no reason to trim it: who asked is gone, and that is all)
    else if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      marker.unparseable = true;
      const tailBytes = Math.max(0, Math.floor(ceiling / 4) - 1024);   // escaping may grow a string up to ~×2 (×6 for control bytes); stay well inside
      const fd = fs.openSync(src, 'r');
      let raw = '';
      // r7308: the raw tail read to the length asked at its start; short ⇒ «not read» — no tail of zeros: '' and the marker says it
      try { const n = Math.min(st.size, tailBytes); const buf = Buffer.alloc(n); let got = 0; while (got < n) { const k = fs.readSync(fd, buf, got, n - got, st.size - n + got); if (!(k > 0)) break; got += k; } if (got < n) marker.rawTailUnread = { asked: n, read: got }; else raw = buf.toString('utf8'); } finally { fs.closeSync(fd); }
      out = { _frozenTrimmed: marker, rawTail: bare(raw) };
      while (size(out) > ceiling && out.rawTail.length) out.rawTail = out.rawTail.slice(Math.ceil(out.rawTail.length / 2));
    } else {
      out = { ...obj, _frozenTrimmed: marker };
      const entries = {};   // field → its dropped-record entry
      for (let guard = 0; guard < 200 && size(out) > ceiling; guard++) {
        let big = null, bigBytes = -1;
        for (const [k, v] of Object.entries(out)) {
          if (k === '_frozenTrimmed') continue;
          const b = size(v === undefined ? null : v);
          if (b > bigBytes) { big = k; bigBytes = b; }
        }
        if (big == null) break;
        const v = out[big];
        if (Array.isArray(v) && v.length > 0) {
          const e = entries[big] || (entries[big] = { field: big, from: v.length, kept: v.length });
          const keep = v.length > 1 ? Math.floor(v.length / 2) : 0;
          out[big] = v.slice(v.length - keep);
          e.kept = out[big].length;
          if (!marker.dropped.includes(e)) marker.dropped.push(e);
        } else {
          marker.dropped.push({ field: big, bytes: bigBytes, whole: true });
          delete out[big];
        }
      }
    }
    fs.writeFileSync(dest, JSON.stringify(out)); if (whole && out === obj) return { bytes: st.size, trimmed: false };
    return { bytes: size(out), trimmed: true, truncatedFrom: st.size, dropped: marker.dropped.map((d) => d.field) };
  } catch (e) { return { error: e.code || e.message }; }
}

/** LOCAL scene — everything a kill/respawn/restart would erase. */
async function captureLocal(dir, { dataDir, cids, terminalIds = [] }) {
  const frozen = path.join(dir, 'frozen');
  fs.mkdirSync(frozen, { recursive: true });
  const out = { at: new Date().toISOString(), host: os.hostname(), uptimeS: Math.round(os.uptime()) };

  // process table: the whole session tree (dtach / wrappers / every harness's
  // declared process word / node) — a user's kill erases it and it is THE liveness evidence
  const procRe = new RegExp(['dtach', 'chat-wrapper', 'pty-wrapper', 'interactive-wrapper', ...scenes().filter((s) => s.process).map((s) => reWord(s.process)), 'agentd', 'node server\\.js', 'PID'].join('|'));
  out.processes = (await sh('ps', ['-eo', 'pid,ppid,lstart,etime,rss,stat,args'], 10000))
    .split('\n').filter((l) => procRe.test(l))
    .slice(0, 400).map((l) => l.slice(0, 400));

  // dtach sockets (the session anchors) + buffer/meta files
  const sockDir = path.join(dataDir, 'sockets');
  out.sockets = {};
  try { for (const f of fs.readdirSync(sockDir)) out.sockets[f] = statOf(path.join(sockDir, f)); } catch (e) { out.sockets = { error: e.message }; }

  // FREEZE session metas + wrapper metas verbatim — these are rewritten by
  // every create/kill/id-capture, so a later look sees the post-mortem state
  const metaDir = path.join(dataDir, 'session-meta');
  out.sessionMetas = {};
  try {
    fs.mkdirSync(path.join(frozen, 'session-meta'), { recursive: true });
    for (const f of fs.readdirSync(metaDir).slice(0, 200)) {
      const src = path.join(metaDir, f);
      out.sessionMetas[f] = statOf(src);
      const c = copyJsonWhole(src, path.join(frozen, 'session-meta', f), META_COPY_MAX, { asker: false });
      if (c.trimmed || c.error) out.sessionMetas[f].frozen = c;
    }
  } catch (e) { out.sessionMetas = { error: e.message }; }

  const bufDir = path.join(dataDir, 'session-buffers');
  out.buffers = {};
  try {
    fs.mkdirSync(path.join(frozen, 'buffers'), { recursive: true });
    const names = fs.readdirSync(bufDir);
    for (const f of names.filter((n) => n.endsWith('.json')).slice(0, 200)) {
      copyJsonWhole(path.join(bufDir, f), path.join(frozen, 'buffers', f), META_COPY_MAX); // wrapper meta = streaming/remote state (JSON: whole, or trimmed as data)
    }
    for (const f of names.slice(0, 400)) out.buffers[f] = statOf(path.join(bufDir, f));
  } catch (e) { out.buffers = { error: e.message }; }
  // TERMINAL TAILS (2.369.118): userW's login-terminal report froze the wrapper
  // sidecar only — the raw PTY bytes that showed WHAT the terminal had rendered
  // were swept with the session before anyone looked. The last TERMINAL_TAIL
  // bytes of every terminal-mode session the reporter had open or that was live.
  out.terminalTails = {};
  try {
    fs.mkdirSync(path.join(frozen, 'buffers'), { recursive: true });
    for (const id of [...new Set((terminalIds || []).filter((x) => typeof x === 'string' && /^[\w.-]+$/.test(x) && !x.includes('..')))].slice(0, 20)) {
      out.terminalTails[id] = copyTail(path.join(bufDir, id), path.join(frozen, 'buffers', `${id}.tail`), TERMINAL_TAIL);
    }
  } catch (e) { out.terminalTails = { error: e.message }; }

  // each harness's OWN lock files (`scene.locks`) — deleted the moment a CLI
  // exits, so a user's kill destroys the proof of what was running. Key
  // `<id>Locks` (claude's = `claudeLocks`, the bundle's key since 2.239.0).
  for (const s of scenes()) {
    if (!s.locks) continue;
    const key = s.id + 'Locks', lockDir = path.join(os.homedir(), s.locks);
    out[key] = {};
    try {
      for (const f of fs.readdirSync(lockDir).slice(0, 120)) {
        try { out[key][f] = JSON.parse(fs.readFileSync(path.join(lockDir, f), 'utf8')); }
        catch { out[key][f] = statOf(path.join(lockDir, f)); }
      }
    } catch (e) { out[key] = { error: e.message }; }
  }

  // TRANSCRIPT IDENTITY for every referenced conversation: size+mtime+sha256.
  // A manual `claude --resume` on a live id double-writes or forks — the hash
  // taken NOW is what proves (later) that the file diverged after capture.
  out.transcripts = {};
  const projRoot = path.join(os.homedir(), '.claude', 'projects');
  const cacheRoot = path.join(dataDir, 'remote-jsonl');
  fs.mkdirSync(path.join(frozen, 'transcripts'), { recursive: true });
  for (const cid of (cids || []).slice(0, MAX_CIDS)) {
    if (!/^[\w-]{6,64}$/.test(String(cid))) continue;
    const hits = [];
    try {
      for (const d of fs.readdirSync(projRoot)) {
        const fp = path.join(projRoot, d, cid + '.jsonl');
        if (fs.existsSync(fp)) hits.push(fp);
      }
    } catch {}
    try {
      for (const h of fs.readdirSync(cacheRoot)) {
        const fp = path.join(cacheRoot, h, cid + '.jsonl');
        if (fs.existsSync(fp)) hits.push(fp);
      }
    } catch {}
    // HARNESS STORES (B-8ebb's last row): every registered harness's
    // `store.locate(id)` names where ITS conversation lives — codex rollouts
    // (rollout-*-<tid>.jsonl or .jsonl.zst, local tree or the remote-jsonl
    // cache) join the freeze with the same identity + frozen tail; claude's
    // locate resolves to the path the scan above already found (deduped).
    // Never a codex ternary here — a third harness freezes by registering a
    // store. Iterated through the registry, per harness try/caught.
    const harnessOfPath = new Map();
    try {
      for (const h of listHarnesses()) {
        const locate = h.store && typeof h.store.locateAsync === 'function' ? h.store.locateAsync : h.store && typeof h.store.locate === 'function' ? h.store.locate : null;   // B-a60e remainder: codex's awaited (the rollout index)
        if (!locate) continue;
        let fp = null;
        try { fp = (await locate(cid)) || null; } catch { fp = null; }
        // A NUL-prefixed "path" is an opaque HANDLE, never a real file
        // (transcript-service's DEVICE_HANDLE convention). Spelled as an
        // escape rather than the raw byte it used to be: one control
        // character makes the whole source file binary to grep/ripgrep,
        // and nothing in it can be found by search after that.
        if (!fp || typeof fp !== 'string' || fp.startsWith('\u0000')) continue;
        if (!hits.includes(fp)) { try { if (fs.existsSync(fp)) hits.push(fp); } catch { } }
        if (hits.includes(fp)) harnessOfPath.set(fp, h.id);
      }
    } catch (e) { out.transcriptsHarnessError = String(e.message || e).slice(0, 200); }
    out.transcripts[cid] = hits.map((fp) => {
      // a .jsonl.zst rollout freezes its raw tail (identity evidence: size +
      // mtime + sha256 are what prove later divergence); flagged so a reader
      // knows the tail bytes are compressed, not lines
      const compressed = /\.zst$/i.test(fp);
      const ext = compressed ? '.jsonl.zst' : '.jsonl';
      return {
        path: fp, ...statOf(fp), sha256: sha256Head(fp),
        ...(harnessOfPath.has(fp) ? { harness: harnessOfPath.get(fp) } : {}),
        ...(compressed ? { compressed: true } : {}),
        frozenTail: copyCapped(fp, path.join(frozen, 'transcripts', `${cid}__${path.basename(path.dirname(fp))}.tail${ext}`), TRANSCRIPT_TAIL),
      };
    });
  }

  // storage + fs pressure (a full disk explains a whole class of weirdness)
  out.df = (await sh('df', ['-h', dataDir, os.homedir()], 6000)).slice(0, 2000);
  out.mounts = (await sh('sh', ['-c', 'grep -E "fuse|ceph|nfs" /proc/mounts | head -40'], 6000)).slice(0, 4000);
  return out;
}

/** The remote transcript probe lines, ONE per (conversation × harness) from
 *  each registered harness's `store.remoteFind(id)` ({root, findExpr} — the
 *  same expressions hosts.fetchTranscript uses): claude's `$HOME/.claude/projects
 *  -maxdepth 2 -name "<id>.jsonl"` exactly as before, codex's
 *  `$HOME/.codex/sessions … rollout-*<id>.jsonl(.zst)` now (B-8ebb). A
 *  harness without remoteFind contributes nothing. Ids are pre-validated
 *  ([\\w-]{6,64}) and JSON-quoted inside findExpr by the descriptors. */
function buildRemoteTranscriptProbe(cids) {
  const lines = [];
  let harnesses = [];
  try { harnesses = listHarnesses(); } catch { harnesses = []; }
  for (const cid of cids || []) {
    for (const h of harnesses) {
      let rf = null;
      try { rf = h.store && typeof h.store.remoteFind === 'function' ? h.store.remoteFind(cid) : null; } catch { rf = null; }
      if (!rf || typeof rf.root !== 'string' || typeof rf.findExpr !== 'string') continue;
      lines.push(`for f in $(find ${rf.root} ${rf.findExpr} 2>/dev/null | head -3); do probe_transcript "$f" ${JSON.stringify(h.id)}; done`);
    }
  }
  return lines.join('\n');
}

/** REMOTE scene per host — one bounded read-only probe over the SAME channel
 *  the roster/status probes use (ssh or dial), so it works for both. */
const REMOTE_SCRIPT = (cids, sc = scenes()) => `
probe_transcript() {
  echo "--- $1 [$2]"
  # r6759 (the stat forms): each form asked on its own, taken only when it starts «size=<digit>» (GNU's -f is the file system's form)
  vs_v=$(stat -c 'size=%s mtime=%y' -- "$1" 2>/dev/null); case $vs_v in size=[0-9]*) ;; *) vs_v=$(stat -f 'size=%z mtime=%Sm' -- "$1" 2>/dev/null) ;; esac; case $vs_v in size=[0-9]*) printf '%s\\n' "$vs_v" ;; esac
  echo "lines=$(wc -l < "$1" 2>/dev/null)"
  echo "sha256=$( (sha256sum "$1" 2>/dev/null || shasum -a 256 "$1" 2>/dev/null) | awk '{print $1}')"
  echo "lastts=$(tail -c 20000 "$1" 2>/dev/null | grep -ao '"timestamp":"[^"]*"' | tail -3 | tr '\\n' ' ')"
}
echo "== uptime"; uptime 2>/dev/null | head -1
echo "== whoami"; id -un 2>/dev/null
echo "== claude/dtach/keeper processes"
ps -eo pid,ppid,lstart,etime,rss,args 2>/dev/null | grep -E "${['dtach', 'vibespace-', ...sc.filter((s) => s.process).map((s) => reWord(s.process))].join('|')}" | grep -v grep | head -40 | cut -c1-320
${sc.filter((s) => s.locks).map((s) => `echo "== ${s.id} locks"
for f in $HOME/${s.locks}/*.json; do [ -f "$f" ] && echo "--- $f" && head -c 400 "$f" && echo; done 2>/dev/null | head -80`).join('\n')}
echo "== keeper run dir"; ls -la $HOME/.vibespace/run/ 2>/dev/null | head -20
echo "== agentd"; ls -la $HOME/.vibespace/ 2>/dev/null | head -20
echo "== transcripts"
${buildRemoteTranscriptProbe(cids)}
${sc.flatMap((s) => (s.listings || []).map(([label, dir, max]) => `echo "== ${label}"; ls $HOME/${dir} 2>/dev/null | head -${Number(max) || 20}`)).join('\n')}
echo "== disk"; df -h $HOME 2>/dev/null | tail -2
echo "== versions"; ${sc.filter((s) => s.version).map((s) => `(${s.version} --version 2>/dev/null || echo "${s.version}: not on PATH"); `).join('')}node --version 2>/dev/null
`;

async function captureRemote({ hosts, hostIds, cids, by }) {
  const out = {};
  const ids = [...new Set(hostIds)].filter(Boolean).slice(0, MAX_HOSTS);
  const safeCids = (cids || []).filter((c) => /^[\w-]{6,64}$/.test(String(c))).slice(0, MAX_CIDS);
  await Promise.all(ids.map(async (hid) => {
    const t0 = Date.now();
    try {
      const h = hosts.get?.(hid) || (hosts.list?.() || []).find((x) => x.id === hid);
      if (!h) { out[hid] = { error: 'unknown host' }; return; }
      const text = await hosts._hostShell(h, REMOTE_SCRIPT(safeCids), { timeoutMs: 25000, by });
      out[hid] = { name: h.name, transport: h.transport === 'dial' ? 'dial' : 'ssh', tookMs: Date.now() - t0, probe: String(text).slice(0, 60000) };
    } catch (e) {
      out[hid] = { error: String(e.message || e).slice(0, 300), tookMs: Date.now() - t0 };
    }
  }));
  return out;
}

module.exports = { captureLocal, captureRemote, buildRemoteTranscriptProbe, REMOTE_SCRIPT, copyJsonWhole, copyTail /* r7308: its short-read leg (test-incident) */, copyCapped /* r7522 (4): its short-read leg */, META_COPY_MAX };
