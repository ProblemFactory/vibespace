#!/usr/bin/env node
// test-exit-cost — B-48a4 (the owner's incident inc-mwlgtu4o-uosz, 2026-11-18: about 1.5 exit commands a second for ten minutes held
// the hub's main loop 200 s in an hour; one command took 15–19 s to answer). THE LAW: A COMMAND THROUGH A MACHINE'S EXIT COSTS THE HUB'S
// MAIN LOOP NO SYNCHRONOUS FILE CALL ON THE DATA DIR. Measured on a scratch hub of 2.369.408 with a stand-in machine: 6 such calls a
// command (the two audit writers — mkdirSync + statSync + appendFileSync each), 7 with a page open (GET /api/hosts read the public key
// file at every call), hosts.json renamed once a minute per machine — each a FUSE round trip on the owner's data mount.
//   ① the REAL ExitProxyManager over a REAL HostManager (a scratch data dir; the device link a stand-in that writes the act line through
//      hosts.noteAct, as src/agentd/client.js _act does): 40 commands — each with its save of hosts.json (setLastRun, the throttle's
//      window opened each time) — and 40 key reads (the route's keyInfo) ⇒ ZERO synchronous fs calls on the data dir between the first
//      and the last (a counter over every fs …Sync, outer calls only — loop-blame's rule); once written every line is on disk — in
//      order, once each — and hosts.json carries the LAST run (every save of the file is the store writer's: the latest state last)
//   ② RED CONTROLS, the same drive with today's lines compiled back in at their real paths (Module._compile, never src/): the exit
//      audit's synchronous block ⇒ 3 a command, the device audit's ⇒ 3 an act, keyInfo's read ⇒ 1 a call, hosts.js _save's
//      writeFileSync + renameSync ⇒ 2 a save
//   ③ THE ONE APPENDER (src/device-audit.js journal) over a stand-in writer: in order across bursts; a batch is at most half the bound
//      and produce() is never null while a line is queued (the hub's exit flush writes the queue — a stop loses nothing); a failed append
//      keeps its lines for the retry (the writer says the failure); the queue's bound drops the oldest unwritten lines (said once) and
//      never one an append in flight carries; ONE journal per file; the reader judges the queued lines first, a line on disk AND still
//      queued (landed, its answer not back) once, and a queued id inside another line's text hides nothing
//   ③b NO LINE TWICE (B-574d, 主开发 r15081), over a real file whose writer's answer is placed: an append not answered true is looked up in
//      the file's end first — (a) landed whole (RED the release's journal: three lines twice); (b) torn; (c) nothing landed beside an equal
//      line; (d) the ring rolled by it; (e) an end that cannot be read: an audit writes again, a money file waits; (f) at a stop; (g) a
//      storage that hangs holds one thread; (h) refused before a byte was handed on; (i) an act, and the owner's step over the file; (j) a
//      rewriter's first step: settled in this turn, or told no (RED: taken for a stop, a line twice); (k) the owner's word for the file
//   ④ THE RING ON THE WRITER'S THREAD (the real store writer): 400 device acts at a 64 KiB bound ⇒ no synchronous call on the data dir,
//      the live file and .1 each at most the bound, the newest line live; a stop's synchronous flush writes every queued line
//   ⑤ U3 + (B) — THE MEMBERSHIP ASKED EXACTLY WHEN IT CAN DECIDE: a grant that names no group asks it ONCE a command (asked by the
//      user or not); a grant that names a group asks it at each verdict, so a removal no store write announces (a folder gone, a mount
//      dropped) is REFUSED during the ask and RECORDED during the run; RED CONTROLS: the judge's walk alone misses both; every verdict
//      walking again ⇒ 3 asks a command
//   ⑧ (B) THE CENSUS: over every grant that names no group (all modes × every list of the grant model's other principal kinds × six
//      callers), the verdict is the same under every membership (groups, none, an unreadable store); a list naming a group is decided
//      by it; the run's two later verdicts ask again exactly then (pin)
//   ⑦ THE CURE (the readers' SHOULDs on the taken unit): (a) a save the store writer cannot make durable says why (whyNotDurable) and the
//      person-act doors await it (pins); (b) a migration's reshape is ON DISK before its ledger says done; (c) a rotation's rename the storage
//      refuses keeps the ring recording; (d) generateKey reads the key fresh (the kept facts dropped); (e) a removal from the group DURING
//      the user's ask is refused at the stillGranted verdict; (f) THE CHECKPOINT CURE (2.369.412): the dial-token migration renames its
//      legacy file only once hosts.json holds the hashes (read AT the rename), and a flush that left the file keeps it — renamed in this
//      process once the writer says it is on disk; (g) a reshape the writer left is a FAILED migration (the REAL runner stamps no ledger;
//      the exit's deferred flush and a silent writer too); (h) THE MEETING with B-f276's HELD hosts store: the save asks the writer
//      nothing while held, a write queued before a hold never lands the held, empty list, and a held store is never «landed» nor
//      «on disk» — each with its red control
//   ⑥ U3 — THE AMPLIFIER LAW (a slow hub is never sent more requests because it is slow): the REAL CLI `vibespace-exit run` against a
//      stand-in hub that answers the run only after the 1 s note was said ⇒ ONE request; RED CONTROL: today's note (a copy outside the
//      tree, scripts/mutant-copy.mjs), side by side ⇒ a second request, GET /api/agent/exit (causal: the hub answers its run after it)
// Run: node scripts/test-exit-cost.mjs
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// THE COUNTER — installed before any src module is loaded: every fs …Sync, OUTER calls only, whose path lies in `watch`
let watch = null, depth = 0;
const seen = [];
for (const k of Object.keys(fs)) {
  if (!k.endsWith('Sync') || typeof fs[k] !== 'function') continue;
  const orig = fs[k];
  fs[k] = function (...a) {
    if (depth > 0) return orig.apply(this, a);
    depth++;
    try { return orig.apply(this, a); }
    finally {
      depth--;
      const p = typeof a[0] === 'string' ? path.resolve(a[0]) : null;
      if (watch && p && (p === watch || p.startsWith(watch + '/'))) seen.push(`${k} ${path.relative(watch, p) || '.'}`);
    }
  };
}
const countDuring = async (dir, fn) => { seen.length = 0; watch = dir; try { await fn(); } finally { watch = null; } const out = seen.slice(); seen.length = 0; return out; };
const tally = (rows) => { const t = {}; for (const r of rows) t[r] = (t[r] || 0) + 1; return t; };

const { ExitProxyManager } = require(path.join(REPO, 'src/exit-proxy.js'));
const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
const DAU = require(path.join(REPO, 'src/device-audit.js'));
const DA = require(path.join(REPO, 'src/device-acts.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));

const { ok, report } = checker();   // THE ONE ASSERTION HELPER (scripts/lib/check.mjs): the condition first, a boolean — a swap throws
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const SCR = scratch('exitcost');
fs.mkdirSync(SCR, { recursive: true });
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
const tick = () => new Promise((r) => setImmediate(r));
const until = async (is, ms = 5000) => { const end = Date.now() + ms; while (!is() && Date.now() < end) await new Promise((r) => setTimeout(r, 2)); return !!is(); };   // a look at a file's end answers off the loop

/** a module compiled at its REAL path with `from` → `to` (a red control: today's line back in) */
const compileAt = (rel, pairs) => {
  const file = path.join(REPO, rel);
  let src = fs.readFileSync(file, 'utf8');
  for (const [from, to] of pairs) { if (src.split(from).length !== 2) throw new Error(`the control's anchor moved in ${rel} — update this suite: ${from.slice(0, 80)}`); src = src.replace(from, to); }
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file);
  return m.exports;
};

/** THE WORLD: a scratch data dir with one dial machine on record, a REAL HostManager, a REAL ExitProxyManager, one conversation */
let wn = 0;
async function world({ Mgr = ExitProxyManager, HM = HostManager, byGroup = false, ask = false } = {}) {
  const dataDir = path.join(SCR, 'w' + (++wn)); fs.mkdirSync(path.join(dataDir, 'ssh'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'hosts.json'), JSON.stringify({ hosts: [{ id: 'host-dial-standin', name: 'standin', transport: 'dial', deviceId: 'standin', createdAt: 1 }] }));
  fs.writeFileSync(path.join(dataDir, 'ssh', 'id_ed25519.pub'), 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIStandInKeyOnly vibespace\n');
  const hm = new HM({ dataDir });
  hm.dialOnline = () => true;
  const acts = [], gate = { p: null };
  const member = new Set(['A']);   // the conversations in Task Group G (by claudeSessionId)
  let groupAsks = 0;
  const dm = {
    status: () => ({ info: { capabilities: ['run-shell'], platform: 'linux' } }),
    // the stand-in device link: its act line goes through hosts.noteAct, as src/agentd/client.js _act → onAct does
    runShell: async (line, opts) => { acts.push(line); if (gate.p) await gate.p; hm.noteAct('host-dial-standin', DA.lineOf({ at: Date.now(), payload: { op: 'run-cmd', shell: line }, by: opts.by, ok: true, ms: 1 })); return { code: 0, stdout: 'ok\n', stderr: '', timedOut: false, signal: null, truncated: false, interpreter: 'sh' }; },
  };
  hm.deviceBounded = async () => dm;
  const grants = GS.create({ dataDir });
  const sessions = new Map([['wa', { name: 'agent A', backend: 'claude', claudeSessionId: 'A', cwd: '/w/a' }]]);
  const cards = [], bc = [];
  const mgr = new Mgr({ hosts: hm, grants, log: () => {}, dataDir, sessionsMap: () => sessions, bcastAll: (m) => bc.push(m), emitCard: (s, c) => { cards.push(c); return true; },
    groupsOf: (sess) => { groupAsks++; return member.has(sess.claudeSessionId) ? [{ id: 'G' }] : []; } });
  await mgr.setAccess('host-dial-standin', { run: byGroup ? { mode: 'only', who: [{ kind: 'group', id: 'G' }], ask: !!ask } : { mode: 'everyone', ask: !!ask } });
  return { dataDir, hm, mgr, dm, acts, sessions, cards, bc, gate, member, asks: () => groupAsks, resetAsks: () => { groupAsks = 0; } };
}
const N = 40;
const drive = async (w) => {
  for (let i = 0; i < N; i++) {
    const r = await w.mgr.run(w.sessions.get('wa'), 'wa', 'standin', 'true #' + i);
    if (!r || r.code !== 0) throw new Error('a command did not run: ' + JSON.stringify(r).slice(0, 200));
    w.hm.keyInfo();   // the route GET /api/hosts reads it at every call (a page's re-fetch after hosts-updated)
  }
};

// ═══ ① ═══
console.log('① the exit road costs the main loop no synchronous call on the data dir');
{
  const w = await world();
  w.hm.keyInfo();   // the key's facts are read ONCE (then kept); the window starts after it
  await w.mgr.run(w.sessions.get('wa'), 'wa', 'standin', 'warm');
  await w.mgr.auditWritten(); await w.hm.deviceAudit.whenWritten(); await w.hm.persisted();
  const rows = await countDuring(w.dataDir, async () => {
    for (let i = 0; i < N; i++) {
      if (w.hm._throttle) w.hm._throttle.clear();   // the run ledger's 60 s window opened: EVERY command saves hosts.json
      const r = await w.mgr.run(w.sessions.get('wa'), 'wa', 'standin', 'true #' + i);
      if (!r || r.code !== 0) throw new Error('a command did not run: ' + JSON.stringify(r).slice(0, 200));
      w.hm.keyInfo();   // the route GET /api/hosts reads it at every call (a page's re-fetch after hosts-updated)
    }
  });
  ok(rows.length === 0 && w.acts.length === N + 1, `${N} commands (each with its hosts.json save) + ${N} key reads ⇒ ${rows.length} synchronous fs calls on the data dir (${w.acts.length} runs reached the stand-in machine)`, tally(rows));
  ok(w.bc.filter((m) => m.type === 'exit-audit' && m.line && m.line.verb === 'run').length === N + 1 && w.cards.length === N + 1, 'every command still says itself: one exit-audit frame and one card each', { frames: w.bc.length, cards: w.cards.length });
  const queued = w.mgr.auditTail({ hostId: 'host-dial-standin', limit: 100 }).filter((l) => l.verb === 'run').map((l) => l.cmd);
  ok(queued.length === N + 1 && queued[0] === 'warm' && queued[N] === 'true #' + (N - 1), `the history reads every run at once, written or not (${queued.length}, oldest first)`, queued.slice(-3));
  ok(await w.mgr.auditWritten() && await w.hm.deviceAudit.whenWritten(), 'both appenders say every line is on disk');
  const lines = fs.readFileSync(path.join(w.dataDir, 'exit-audit.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.verb === 'run');
  ok(lines.length === N + 1 && new Set(lines.map((l) => l.id)).size === N + 1 && lines.every((l, i) => l.cmd === (i === 0 ? 'warm' : 'true #' + (i - 1))), `exit-audit.jsonl holds every run in order, once each (${lines.length})`);
  const actLines = fs.readFileSync(path.join(w.dataDir, 'device-audit.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(actLines.length === N + 1 && new Set(actLines.map((l) => l.id)).size === N + 1, `device-audit.jsonl holds every act once (${actLines.length})`);
  const st = fs.statSync(path.join(w.dataDir, 'device-audit.jsonl'));
  ok((st.mode & 0o777) === 0o600, `the device audit keeps its mode 0600 (${(st.mode & 0o777).toString(8)})`);
  ok(await w.hm.persisted(), 'hosts.json: the store writer says the saved state is on disk');
  const last = JSON.parse(fs.readFileSync(path.join(w.dataDir, 'hosts.json'), 'utf8')).hosts.find((h) => h.id === 'host-dial-standin').exit.lastRun.cmd;
  ok(last === 'true #' + (N - 1), `…and it is the LAST run (${last}) — one writer of the file, the latest state last`);
}

// ═══ ② ═══
console.log('② RED CONTROLS — today\'s lines back in');
{
  const EP = compileAt('src/exit-proxy.js', [[
    "      try { this._auditJournal().append(JSON.stringify(rec) + '\\n', { id: rec.id }); }\n      catch (e) { this.log(`audit line not queued: ${e.message}`); }",
    "      try {\n        fs.mkdirSync(this.dataDir, { recursive: true });\n        const f = path.join(this.dataDir, AUDIT_FILE), text = JSON.stringify(rec) + '\\n';\n        let size = 0; try { size = fs.statSync(f).size; } catch { }\n        if (size > 0 && size + Buffer.byteLength(text) > this.auditMaxBytes) { try { fs.renameSync(f, f + '.1'); } catch (e) { this.log(`audit not rotated: ${e.message}`); } }\n        fs.appendFileSync(f, text);\n      } catch (e) { this.log(`audit line not written: ${e.message}`); }",   // stale-pins: kept — today's exit audit, compiled back in as the red control
  ]]);
  const w1 = await world({ Mgr: EP.ExitProxyManager }); w1.hm.keyInfo();
  await w1.mgr.run(w1.sessions.get('wa'), 'wa', 'standin', 'warm'); await w1.hm.deviceAudit.whenWritten(); await w1.hm.persisted();
  const r1 = tally(await countDuring(w1.dataDir, () => drive(w1)));
  ok(r1['appendFileSync exit-audit.jsonl'] === N && r1['statSync exit-audit.jsonl'] === N && r1['mkdirSync .'] === N, `CONTROL (RED): the exit audit's synchronous block ⇒ 3 calls a command (${JSON.stringify(r1)})`);
  const DAm = compileAt('src/device-audit.js', [[
    "    if (jr) { try { jr.append(JSON.stringify(rec) + '\\n', { id: rec.id }); } catch (e) { log(`[device-audit] line not queued: ${e.message}`); } }   // B-48a4: off the main loop (journal)",
    "    if (dataDir) {\n      try {\n        fs.mkdirSync(dataDir, { recursive: true });\n        const f = path.join(dataDir, AUDIT_FILE), text = JSON.stringify(rec) + '\\n';\n        let size = 0; try { size = fs.statSync(f).size; } catch { }\n        if (size > 0 && size + Buffer.byteLength(text) > bound) { try { fs.renameSync(f, f + '.1'); } catch (e) { log(`[device-audit] not rotated: ${e.message}`); } }\n        fs.appendFileSync(f, text, { mode: 0o600 });\n      } catch (e) { log(`[device-audit] line not written: ${e.message}`); }\n    }",   // stale-pins: kept — today's device audit, compiled back in as the red control
  ]]);
  const d2 = path.join(SCR, 'd2'); fs.mkdirSync(d2, { recursive: true });
  const st2 = DAm.create({ dataDir: d2 });
  const r2 = tally(await countDuring(d2, async () => { for (let i = 0; i < N; i++) st2.append(DA.lineOf({ at: Date.now(), hostId: 'h', payload: { op: 'run-cmd', shell: 'x' }, by: 'system:x', ok: true })); }));
  ok(r2['appendFileSync device-audit.jsonl'] === N && r2['statSync device-audit.jsonl'] === N, `CONTROL (RED): the device audit's synchronous block ⇒ 3 calls an act (${JSON.stringify(r2)})`);
  const HMk = compileAt('src/hosts.js', [[
    "    const priv = path.join(this._sshDir, 'id_ed25519');\n    if (this._key) return { ...this._key.v };",
    "    const priv = path.join(this._sshDir, 'id_ed25519');\n    try { return { exists: true, path: priv, publicKey: fs.readFileSync(priv + '.pub', 'utf-8').trim() }; } catch { return { exists: false, path: priv, publicKey: null }; }",
  ]]);
  const w3 = await world({ HM: HMk.HostManager });
  const r3 = tally(await countDuring(w3.dataDir, async () => { for (let i = 0; i < N; i++) w3.hm.keyInfo(); }));
  ok(r3['readFileSync ssh/id_ed25519.pub'] === N, `CONTROL (RED): keyInfo reading the key file at every call ⇒ ${r3['readFileSync ssh/id_ed25519.pub']} reads for ${N} calls`);
  const HMs = compileAt('src/hosts.js', [[
    "    const W = this._storeWriter || require('./store-writer.js').storeWriter();\n    // law 2 — the bytes are made AT the write (lazily): a write queued before a hold must never land the held, EMPTY list. The\n    // producer refuses while held: the writer keeps the write owed and retries it, and once the file reads again it writes the\n    // state READ (the file's own machines), never the empty one\n    W.dirty(this._file, { name: 'hosts.write', produce: () => { if (this._unread) throw Object.assign(new Error('hosts.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' }); return JSON.stringify(this._state, null, 2); } });\n    W.durable(this._file).catch(() => { });",   // the meeting with B-f276: the store writer's save with the held producer
    "    const tmp = this._file + '.tmp';\n    fs.writeFileSync(tmp, JSON.stringify(this._state, null, 2));\n    fs.renameSync(tmp, this._file);",   // stale-pins: kept — today's hosts.js _save, compiled back in as the red control
  ]]);
  const w4 = await world({ HM: HMs.HostManager }); w4.hm.keyInfo();
  await w4.mgr.run(w4.sessions.get('wa'), 'wa', 'standin', 'warm'); await w4.mgr.auditWritten(); await w4.hm.deviceAudit.whenWritten();
  const r4 = tally(await countDuring(w4.dataDir, async () => { w4.hm._throttle.clear(); await w4.mgr.run(w4.sessions.get('wa'), 'wa', 'standin', 'true'); }));
  ok(r4['writeFileSync hosts.json.tmp'] === 1 && r4['renameSync hosts.json.tmp'] === 1, `CONTROL (RED): hosts.js _save writing on the main loop ⇒ a write + a rename of hosts.json per save (${JSON.stringify(r4)})`);
  for (const w of [w1, w3, w4]) { await w.mgr.auditWritten(); await w.hm.deviceAudit.whenWritten(); }
}

// ═══ ③ ═══
console.log('③ the one appender (src/device-audit.js journal) over a stand-in writer');
{
  /** a stand-in of THE STORE WRITER: the journal's ask is kept, `step(ok)` performs ONE write the way the writer's thread does
   *  (the produced append lands on `disk`, or fails) and answers onWritten */
  const standin = () => {
    const st = { opts: null, asks: 0, disk: '', writes: [] };
    const ask = (o) => { st.opts = o; st.asks++; };
    const step = (good = true, onDisk = null) => { const b = st.opts && st.opts.produce(); if (b === null || typeof b === 'symbol') return b; st.writes.push(Buffer.byteLength(b.append)); if (good) { st.disk += b.append; if (onDisk) onDisk(b.append); } st.opts.onWritten(good); return b; };
    return { st, ask, step, durable: async () => true };
  };
  const L = (i) => JSON.stringify({ i, pad: 'x'.repeat(80) }) + '\n';
  const said = [];
  const S = standin();
  const jr = DAU.journal({ file: path.join(SCR, 'nowhere-a.jsonl'), bound: 1000, ask: S.ask, durable: S.durable, log: (m) => said.push(m) });
  for (let i = 0; i < 3; i++) jr.append(L(i), { id: 'a' + i });
  S.step();
  for (let i = 3; i < 5; i++) jr.append(L(i), { id: 'a' + i });
  S.step();
  ok(S.st.disk === [0, 1, 2, 3, 4].map(L).join('') && jr.pending().length === 0, 'in order across two bursts, each burst one append');
  for (let i = 5; i < 20; i++) jr.append(L(i), { id: 'a' + i });
  let nulls = 0; S.st.writes.length = 0;
  for (let k = 0; k < 20 && jr.pending().length; k++) if (S.step() === null) nulls++;
  ok(nulls === 0 && S.st.writes.every((b) => b <= 500) && S.st.writes.length >= 3 && S.st.disk === Array.from({ length: 20 }, (_, i) => L(i)).join(''), `a batch is at most half the bound (${S.st.writes.join(' + ')} B) and produce() is never null while a line is queued — the exit flush writes the queue`);
  ok(DAU.journal({ file: path.join(SCR, 'nowhere-a.jsonl'), ask: () => { } }) === jr, 'ONE journal per file: a second manager on the same data dir gets the same one');
  const F = standin(); const saidF = [];
  const jf = DAU.journal({ file: path.join(SCR, 'nowhere-f.jsonl'), ask: F.ask, durable: F.durable, log: (m) => saidF.push(m) });
  jf.append(L(1), { id: 'f1' }); jf.append(L(2), { id: 'f2' });
  // B-574d (r15081): a failed append is asked about first (the file's end: here no file, nothing stands) — the writer is asked again after it
  for (let k = 0; k < 3; k++) { const n = F.st.asks; F.step(false); await until(() => F.st.asks > n); }
  ok(jf.pending().length === 2 && saidF.length === 0 && F.st.asks >= 4, `a failed append keeps its lines and asks the writer again (${jf.pending().length} kept; the failure is the writer's to say — the journal adds no second voice)`);
  F.step(true);
  ok(F.st.disk === L(1) + L(2) && jf.pending().length === 0, '…and the append that lands writes them in order');
  const B = standin(); const saidB = [];
  const jb = DAU.journal({ file: path.join(SCR, 'nowhere-b.jsonl'), ask: B.ask, durable: B.durable, log: (m) => saidB.push(m) });
  const MB = 'y'.repeat(1024 * 1024 - 20);
  jb.append(JSON.stringify({ n: 0, MB }) + '\n', { id: 'b0' });
  const inFlight = B.st.opts.produce();   // the writer took line 0 and never answers (a storage that hangs)
  for (let n = 1; n <= 6; n++) jb.append(JSON.stringify({ n, MB }) + '\n', { id: 'b' + n });
  const left = jb.pending().map((t) => JSON.parse(t).n);
  ok(!!(inFlight && left[0] === 0 && left.length < 7 && left[left.length - 1] === 6 && saidB.filter((m) => /oldest unwritten lines are dropped/.test(m)).length === 1), `past the queue's bound (${DAU.QUEUE_MAX / 1048576} MB) the oldest unwritten lines go — never the one in flight, never the newest — said once (left ${left.join(',')})`);
  // B-f7a6: the lines DROPPED past the bound are COUNTED for a person (the machine's Activity list), with the last drop's time
  const lostB = typeof jb.lost === 'function' ? jb.lost() : null;
  ok(!!(lostB && lostB.total === 7 - left.length && lostB.total > 0 && Number.isFinite(lostB.lastAt)), `B-f7a6: every dropped line is counted (${lostB && lostB.total} dropped, ${left.length} kept of 7) with the last drop's time`, lostB);
  B.st.opts.onWritten(true);   // the line in flight lands: «written again» (the journal's own `dropped` resets)
  ok(!!(lostB && jb.lost().total === lostB.total && saidB.some((m) => /written again/.test(m))), 'B-f7a6: the count SURVIVES the journal\'s «written again» reset — since the hub started, not since the last stall', jb.lost());
  {
    // RED CONTROL: the journal with its count cut (a patched copy, its requires pointed at this tree) — the plant first (lines WERE
    // dropped past the bound), then the count reads none
    const DSRC = fs.readFileSync(path.join(REPO, 'src/device-audit.js'), 'utf8'), CUT = ' lostTotal++; lostAt = Date.now();';
    let C = null;
    if (DSRC.split(CUT).length === 2) {
      const f = path.join(SCR, 'device-audit.nocount.cjs');
      fs.writeFileSync(f, editAnchor(DSRC, CUT, '', "src/device-audit.js").replace(/require\('\.\//g, `require('${path.join(REPO, 'src')}/`));
      try { C = require(f); } catch { C = null; }
    }
    const BC = standin();
    const jc = C ? C.journal({ file: path.join(SCR, 'nowhere-ctl.jsonl'), ask: BC.ask, durable: BC.durable, log: () => { } }) : null;
    if (jc) { jc.append(JSON.stringify({ n: 0, MB }) + '\n', { id: 'c0' }); BC.st.opts.produce(); for (let n = 1; n <= 6; n++) jc.append(JSON.stringify({ n, MB }) + '\n', { id: 'c' + n }); }
    const keptC = jc ? jc.pending().length : 7;
    ok(!!jc && keptC < 7, 'CONTROL B-f7a6 proves its plant first: past the bound, lines WERE dropped from the copy\'s queue', keptC);
    ok(!!jc && jc.lost().total === 0, 'CONTROL B-f7a6 (the count cut): the drops are invisible — the person would read nothing (red)', jc && jc.lost());
  }
  // the reader: the queued lines first (the newest), a line on disk AND still queued read once, a queued id inside a text hides nothing
  const dir = path.join(SCR, 'tail'); fs.mkdirSync(dir, { recursive: true });
  const T = { opts: null };
  const store = DAU.create({ dataDir: dir, writer: { dirty: (f, o) => { T.opts = o; }, durable: async () => true } });
  const recs = [];
  for (let i = 0; i < 3; i++) recs.push(store.append(DA.lineOf({ at: 1000 + i, hostId: 'h1', payload: { op: 'run-cmd', shell: 'echo ' + i }, by: 'system:x', ok: true })));
  const sl = typeof store.lost === 'function' ? store.lost() : null;
  const dir2 = path.join(SCR, 'tail-lost'); fs.mkdirSync(dir2, { recursive: true });
  const store2 = DAU.create({ dataDir: dir2, writer: { dirty: () => { }, durable: async () => true } });   // a writer that never takes a line
  const jr2 = DAU.journal({ file: store2.file });   // the SAME journal (one per file)
  for (let n = 0; n < 6; n++) jr2.append(JSON.stringify({ n, MB }) + '\n', { id: 's' + n });
  const sl2 = store2.lost();
  ok(!!(sl && sl.total === 0 && sl.lastAt === null && sl2 && sl2.total > 0 && sl2.total === jr2.lost().total), 'B-f7a6: the audit store hands its journal\'s count on — none on a quiet store, every drop on a flooded one', { sl, sl2 });
  {
    const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8');
    ok(/const lost = typeof hosts\.deviceAudit\.lost === 'function' \? hosts\.deviceAudit\.lost\(\) : null;[^\n]*\n\s*res\.json\(\{ machine: \{ id: h\.id, name: h\.name \|\| h\.id \}, acts: [^\n]*\.\.\.\(lost && lost\.total > 0 \? \{ lost \} : \{\}\) \}\);/.test(ER), 'B-f7a6: the Activity list\'s route answers the dropped count beside the acts (only when lines were dropped)');
    // the words, in-process: the REAL src/lib/device-acts-dialog.js bundled over stubbed i18n / page-time / utils
    const esbuild = require('esbuild');
    const stubs = { 'i18n.js': "export const t = (s, p) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m)); export const deviceLocale = () => 'en';",
      'page-time.js': "export const stampAt = (at) => 'AT:' + at;", 'utils.js': "export function createModalShell() { return {}; } export function showToast() { } export function escHtml(x) { return String(x); } export function heldWordsOf() { return null; }" };   // the seam with ui-plain-words: plain-words.js (device-acts-dialog's nameOrGone) takes escHtml from utils.js
    let dm = null;
    try {
      const out = await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/device-acts-dialog.js')], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent',
        plugins: [{ name: 'stubs', setup(b) { b.onResolve({ filter: /^\.\/(i18n|page-time|utils)\.js$/ }, (a) => ({ path: path.basename(a.path), namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: stubs[a.path], loader: 'js' })); } }] });
      const f = path.join(SCR, 'device-acts-dialog.cjs'); fs.writeFileSync(f, out.outputFiles[0].text); dm = require(f);
    } catch { dm = null; }
    const w3 = dm ? dm.lostLine({ total: 3, lastAt: 1700000000000 }) : null, w1 = dm ? dm.lostLine({ total: 1, lastAt: 1700000000000 }) : null;
    ok(!!dm && w3 === 'Since the hub started, this VibeSpace’s record (shared by all machines) dropped 3 lines, the last at AT:1700000000000: they could not be written in time and may be from any machine — this list may miss some'
      && w1 === 'Since the hub started, this VibeSpace’s record (shared by all machines) dropped 1 line, at AT:1700000000000: it could not be written in time and may be from any machine — this list may miss it'
      && dm.lostLine({ total: 0, lastAt: null }) === '' && dm.lostLine(null) === '' && dm.lostLine(undefined) === '',
      'B-f7a6: the lists say how many lines the record dropped and when — one line said as one (none ⇒ nothing said)', { w3, w1 });
    const XP = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf8'), XD = fs.readFileSync(path.join(REPO, 'src/lib/exit-runs-dialog.js'), 'utf8');
    ok(/auditLost\(\) \{ return this\._jr \? this\._jr\.lost\(\) : \{ total: 0, lastAt: null \}; \}/.test(XP)
      && /const lostE = typeof exitProxy\.auditLost === 'function' \? exitProxy\.auditLost\(\) : null;[^\n]*\n\s*res\.json\(\{ machine: [^\n]*runs: exitProxy\.runsOf\([^\n]*\.\.\.\(lostE && lostE\.total > 0 \? \{ lost: lostE \} : \{\}\) \}\);/.test(ER)
      && /import \{ lostLine \} from '\.\/device-acts-dialog\.js';/.test(XD) && /const lostText = lostLine\(d\.lost\); if \(lostText\) body\.appendChild\(el\('p', 'agents-note exit-runs-lost', lostText\)\);/.test(XD),
      'B-f7a6: the COMMANDS list too — the exit audit\'s own journal count (exitProxy.auditLost), its route\'s answer, its dialog\'s line in the same words');
    const DD = fs.readFileSync(path.join(REPO, 'src/lib/device-acts-dialog.js'), 'utf8');
    ok(/lostNote\.textContent = lostLine\(d\.lost\); lostNote\.hidden = !lostNote\.textContent;/.test(DD) && /body\.append\(note, lostNote, bar, list, empty\)/.test(DD), 'B-f7a6: the dialog draws that line under its note on every load (hidden when nothing was dropped)');
  }
  const q1 = store.tail({ hostId: 'h1' });
  ok(q1.length === 3 && q1[0].at === 1002, 'the queued lines are read (newest first) before any reaches the disk', q1.map((r) => r.at));
  fs.appendFileSync(path.join(dir, DAU.AUDIT_FILE), JSON.stringify({ at: 999, hostId: 'h1', op: 'run-cmd', layer: 'act', by: 'system:x', summary: `echo "id":"${recs[0].id}"`, id: 'feedfacecafe' }) + '\n');
  ok(store.tail({ hostId: 'h1' }).length === 4, 'a line on disk whose TEXT holds a queued line\'s id is still read (its own id is its last field)');
  let midRead = null;
  const b = T.opts.produce(); fs.appendFileSync(path.join(dir, DAU.AUDIT_FILE), b.append); midRead = store.tail({ hostId: 'h1' }); T.opts.onWritten(true);   // landed, the answer not back yet
  ok(!!(midRead && midRead.length === 4 && new Set(midRead.map((r) => r.id)).size === 4), `a line on disk and still queued is read ONCE (${midRead && midRead.length} of 4)`);
  const after = store.tail({ hostId: 'h1' });
  ok(after.length === 4 && after[0].at === 1002, 'after the answer the lines are read from the file', after.map((r) => r.at));
  // B-e6c1: a record's OWN id is a TOP-LEVEL field — an older line with no top-level id never answers a nested one
  const LEG_FIRST = '{"at":1,"kind":"run","payload":{"id":"nested-1"}}', OWN_FIRST = '{"at":1,"id":"own-1","payload":{"id":"nested-1"}}';
  const LEG_LAST = '{"op":"run-cmd","payload":{"x":1,"id":"nested-2"},"at":2}', OWN_LAST = '{"op":"run-cmd","payload":{"id":"nested-2"},"at":2,"id":"own-2"}';
  ok(DAU.idIn(OWN_FIRST, 'first') === 'own-1' && DAU.idIn(LEG_FIRST, 'first') === null && DAU.idIn(OWN_LAST, 'last') === 'own-2' && DAU.idIn(LEG_LAST, 'last') === null,
    'B-e6c1: the own id is read only at the TOP level — the exit audit\'s first field, the device audit\'s last — and an older line with only a nested id answers none', [DAU.idIn(LEG_FIRST, 'first'), DAU.idIn(LEG_LAST, 'last')]);
  {
    // THE EXIT READER (the row's road): lines from before the exit audit had ids (0e7dc5b4f) carry NESTED ones — an access
    // change's `changed` names its who list ({kind, id}) — so two such lines naming one group read as ONE; now both are read
    const OLD = (at) => JSON.stringify({ at, origin: 'exit', hostId: 'host-dial-standin', machine: 'standin', verb: 'access-changed', by: { key: 'k', name: '' }, ok: true, changed: { run: { mode: 'only', who: [{ kind: 'group', id: 'G' }] } }, summary: 'old ' + at }) + '\n';
    const plantOld = async (w) => { await w.mgr.auditWritten(); fs.appendFileSync(path.join(w.dataDir, 'exit-audit.jsonl'), OLD(1000) + OLD(1001)); };
    const oldRead = (w) => w.mgr.auditTail({ hostId: 'host-dial-standin', limit: 100, filter: (l) => l.verb === 'access-changed' && l.at < 5000 }).map((l) => l.at);
    const wo = await world(); await plantOld(wo);
    const got = oldRead(wo);
    ok(got.length === 2 && got[0] === 1000 && got[1] === 1001, `B-e6c1: two older exit lines (no top-level id) naming one group are BOTH read by auditTail (${got.length} of 2)`, got);
    // RED CONTROL: exit-proxy compiled with the release's idIn (the first "id":" anywhere) — the SHIPPED reader, the plant first
    const EPo = compileAt('src/exit-proxy.js', [["idIn = require('./device-audit.js').idIn;",
      "idIn = (raw, own = 'last') => { const k = '\"id\":\"', i = own === 'first' ? raw.indexOf(k) : raw.lastIndexOf(k); if (i < 0) return null; const j = raw.indexOf('\"', i + k.length); return j > i ? raw.slice(i + k.length, j) : null; };"]]);
    const wr = await world({ Mgr: EPo.ExitProxyManager }); await plantOld(wr);
    const onDisk = fs.readFileSync(path.join(wr.dataDir, 'exit-audit.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.verb === 'access-changed' && l.at < 5000);
    ok(onDisk.length === 2 && onDisk[0].summary !== onDisk[1].summary && onDisk.every((l) => !('id' in l) && l.changed.run.who[0].id === 'G'), 'CONTROL B-e6c1 proves its plant first: two different older exit lines on disk, no top-level id, one nested group id');
    const gotR = oldRead(wr);
    ok(gotR.length === 1, `CONTROL B-e6c1 (the release's idIn in the shipped reader): the second older line is read as the first and dropped (${gotR.length} of 2, red)`, gotR);
    for (const w of [wo, wr]) { await w.mgr.auditWritten(); await w.hm.deviceAudit.whenWritten(); }
  }
}

// ═══ ③b ═══
console.log('③b no line twice (B-574d, 主开发 r15081): an append not answered true is looked up in the file\'s end first');
{
  /** THE WRITER over a REAL file, one write a `step`: `land` = how much of the append reaches the file (true whole, false nothing, a number
   *  of bytes: a torn one), `answer` = what the hub hears. The ring rolls by the thread's own rule (a file with bytes, past the bound). */
  const dir3 = path.join(SCR, 'twice'); fs.mkdirSync(dir3, { recursive: true });
  const DEAD = Object.assign(new Error('the writer\'s thread ended'), { code: 'ETHREAD' });
  const fileWriter = (name) => {
    const file = path.join(dir3, name), st = { opts: null, asks: 0, urgent: 0 };
    const ask = (o) => { st.opts = o; st.asks++; if (o.urgent) st.urgent++; };
    const put = (b, land) => {
      if (land === false) return;
      let size = 0; try { size = fs.statSync(file).size; } catch { /* no file yet */ }
      if (size > 0 && size + Buffer.byteLength(b.append) > st.opts.rotateAt) fs.renameSync(file, file + '.1');
      fs.appendFileSync(file, land === true ? b.append : Buffer.from(b.append).subarray(0, land));
    };
    const step = ({ land = true, answer = land === true, err = answer ? null : DEAD, sync = false } = {}) => { const b = st.opts.produce({ sync }); if (b === null || typeof b === 'symbol') return b; put(b, land); st.opts.onWritten(answer, err); return b; };
    const text = (f = file) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
    return { file, st, ask, step, text, durable: async () => true };
  };
  const LN = (i, pad = 40) => JSON.stringify({ i, pad: 'x'.repeat(pad) }) + '\n';
  const of = (mod, name, o = {}) => { const W = fileWriter(name), said = [], told = []; const jr = mod.journal({ file: W.file, bound: 1e6, ask: W.ask, durable: W.durable, log: (m) => said.push(m), ...o }); return { ...W, said, told, jr, add: (i, a = {}) => jr.append(LN(i), { landed: (x) => told.push([i, x.first, x.bytes]), ...a }) }; };
  const answered = (J, n) => until(() => J.st.asks > n);   // the end is read, the writer asked again

  // (a) LANDED WHOLE, NEVER ANSWERED — and the release's journal beside it (its failed append goes again at once)
  const landedNotAnswered = async (mod, name) => {
    const J = of(mod, name); for (let i = 0; i < 2; i++) J.add(i); J.step();
    for (let i = 2; i < 5; i++) J.add(i);
    const n = J.st.asks; J.step({ land: true, answer: false });
    const early = J.st.opts.produce(); await answered(J, n);   // asked again before the end is read: not ready
    const last = typeof early === 'symbol' ? J.step() : (J.st.opts.onWritten(false, DEAD), J.step());
    return { J, early, last };
  };
  const a = await landedNotAnswered(DAU, 'landed.jsonl');
  ok(typeof a.early === 'symbol' && a.last === null && a.J.text() === [0, 1, 2, 3, 4].map((i) => LN(i)).join('') && a.J.jr.pending().length === 0,
    'three lines land and their answer never comes: until the file\'s end is read the batch waits, then nothing of it is written again — each line once, none owed', { early: String(a.early), text: a.J.text() });
  ok(JSON.stringify(a.J.told) === JSON.stringify([[0, true, LN(0).length * 2], [1, false, LN(0).length * 2], [2, true, LN(0).length * 3], [3, false, LN(0).length * 3], [4, false, LN(0).length * 3]])
    && a.J.said.filter((m) => /3 of its 3 lines stand on disk — not written again/.test(m)).length === 1, 'each line\'s owner is told once that it is on disk — by the answer or by the look — and the look is said', { told: a.J.told, said: a.J.said });
  const REL = compileAt('src/device-audit.js', [['{ doubt = w; look(); return; }', '{ /* the release: the lines go again */ }']]);
  const rel = await landedNotAnswered(REL, 'landed-rel.jsonl');
  const twice = (rel.J.text() || '').split('\n').filter(Boolean).map((l) => JSON.parse(l).i);
  ok(twice.filter((i) => i === 2).length === 2 && twice.filter((i) => i === 4).length === 2, `CONTROL (RED), the release's journal: the same loss of an answer writes the three lines twice (${twice.join(',')})`, twice);

  // (b) A TORN APPEND: two lines whole, half of the third, then the thread is gone
  const T3 = of(DAU, 'torn.jsonl'); T3.add(0); T3.step();
  for (let i = 1; i < 5; i++) T3.add(i);
  let n = T3.st.asks; T3.step({ land: LN(1).length * 2 + 20 }); await answered(T3, n); T3.step();
  ok(T3.text() === LN(0) + LN(1) + LN(2) + LN(3).slice(0, 20) + '\n' + LN(3) + LN(4) && T3.jr.pending().length === 0, 'a torn append: its two whole lines are not written again, the torn half is closed by a line end, the two others follow whole and in order', T3.text());

  // (b2) A WRITE CUT JUST BEFORE A LINE END (r15162 (d)): the record itself stands — it is not written again, its line end alone is owed,
  // and goes first; that write cut in its turn (the line end lands, the rest does not) owes the rest alone
  const cutAtEnd = async (mod, name) => {
    const J = of(mod, name); J.add(0); J.step(); for (let i = 1; i < 4; i++) J.add(i);
    let k = J.st.asks; J.step({ land: LN(1).length * 2 - 1 }); await answered(J, k);
    const owed = J.jr.pending().length, told = J.told.map(([i]) => i).join();
    k = J.st.asks; J.step({ land: 1 }); await answered(J, k); J.step();
    return { owed, told, ids: J.text().split('\n').filter(Boolean).map((l) => JSON.parse(l).i).join(), whole: J.text().endsWith('\n'), left: J.jr.pending().length, end: J.told.map(([i]) => i).join(), text: J.text() };
  };
  const ce = await cutAtEnd(DAU, 'cut-at-end.jsonl'), ceR = await cutAtEnd(compileAt('src/device-audit.js', [["    if (cut) q[n].rest = '\\n';   //", '    //']]), 'cut-at-end-red.jsonl');
  ok(ce.owed === 2 && ce.told === '0,1' && ce.text === [0, 1, 2, 3].map((i) => LN(i)).join('') && ce.left === 0 && ce.end === '0,1,2,3', `a write cut just before a line end: that record is not written again, its line end goes first (${ce.ids}), its owner told once the line is whole`, ce);
  ok(ceR.ids.split(',').filter((i) => i === '2').length === 2, `CONTROL (RED), a journal that takes it for a torn line: the record stands twice (${ceR.ids})`, ceR);
  // (b2b) THE LINE THAT STANDS IS MARKED BEFORE THE LANDED LINES ARE TOLD (round 422): a landed line's own step queues more than the queue
  // may hold — what is dropped is a line that does not stand, and the new one is written
  const cutThenFull = async (mod, name) => {
    const J = of(mod, name, { bound: 1e7 }), big = LN(9, 4 * 1024 * 1024); J.add(0); J.step();
    J.add(1, { landed: () => J.jr.append(big, { landed: () => J.told.push([9]) }) }); J.add(2); J.add(3);
    const k = J.st.asks; J.step({ land: LN(1).length * 2 - 1 }); await answered(J, k); J.step();
    return { ids: J.text().split('\n').filter(Boolean).map((l) => JSON.parse(l).i).join(), told: J.told.map(([i]) => i).join(), left: J.jr.pending().length, lost: J.jr.lost().total };
  };
  const cf = await cutThenFull(DAU, 'cut-then-full.jsonl'), cfR = await cutThenFull(compileAt('src/device-audit.js', [["    if (cut) q[n].rest = '\\n';   //", '    //'], ["    land(n);\n  }\n  function look() {", "    land(n);\n    if (cut && q.length) q[0].rest = '\\n';\n    if (q.length && q[0].rest) lead = '';\n  }\n  function look() {"]]), 'cut-then-full-red.jsonl');
  ok(cf.ids === '0,1,2,9' && cf.told === '0,2,9' && cf.left === 0 && cf.lost === 1, `the queue filled by a landed line's own step while the next line stands without its end: that one is kept (its end goes first), the oldest line NOT on disk is the one dropped and counted, the new line is written (${cf.ids})`, cf);
  ok(cfR.ids === '0,1,2' && cfR.told.endsWith('9') && cfR.left === 0, `CONTROL (RED), the mark set after the landed lines were told: it falls on the new line, which is told as written and is not in the file (${cfR.ids})`, cfR);
  // (b3) AN ACT ASKS FOR THE WRITER'S NEXT WRITE AGAIN after one that failed (r15162 (d)); a plain line's again is plain
  const actAgain = async (mod, name) => {
    const J = of(mod, name); J.add(0, { act: true }); const u = [J.st.urgent];
    let k = J.st.asks; J.step({ land: false }); await answered(J, k); u.push(J.st.urgent);
    J.step({ land: false, err: Object.assign(new Error('x'), { code: 'EFOLDER' }) }); u.push(J.st.urgent); J.step();
    J.add(1); k = J.st.asks; J.step({ land: false }); await answered(J, k); u.push(J.st.urgent); J.step();
    return { u: u.join(), text: J.text() };
  };
  const ag = await actAgain(DAU, 'act-again.jsonl'), agR = await actAgain(compileAt('src/device-audit.js', [['ask(q.some((x) => x.act) ? { ...opts, urgent: true } : opts)', 'ask(opts)']]), 'act-again-red.jsonl');
  ok(ag.u === '1,2,3,3' && ag.text === LN(0) + LN(1), `an act whose write failed asks again as an act, at the look's answer and at once alike; a plain line's again is plain (${ag.u})`, ag);
  ok(agR.u === '1,1,1,1', `CONTROL (RED), asked again plainly: the act waits the writer's pace (${agR.u})`, agR);

  // (c) NOTHING LANDED, and the line before is EQUAL byte for byte: what stands is the earlier one, this one is owed
  const E = of(DAU, 'equal.jsonl'); E.add(7); E.step(); E.add(7);
  n = E.st.asks; E.step({ land: false }); await answered(E, n);
  const owedE = E.jr.pending().length; E.step();
  ok(owedE === 1 && E.text() === LN(7) + LN(7), 'a line equal to the one before it, its append failed with nothing written: not taken for it — written, twice as it was said twice', E.text());

  // (d) THE RING ROLLED BY THE VERY APPEND, its answer lost
  const R3 = of(DAU, 'ring.jsonl', { bound: 200 }); R3.add(0); R3.step(); R3.add(1); R3.step(); R3.add(2); R3.step(); R3.add(3);
  const before = R3.text(); n = R3.st.asks; R3.step({ land: true, answer: false }); await answered(R3, n);
  ok(before === [0, 1, 2].map((i) => LN(i)).join('') && R3.step() === null && R3.text() === LN(3) && R3.text(R3.file + '.1') === before, 'the ring rolled by that append: the line stands at the new file\'s start — not written again', { live: R3.text(), old: R3.text(R3.file + '.1') });

  // (e) AN END THAT CANNOT BE READ: an audit writes its lines again, a money file waits and reads again (a copy with short waits)
  const FAST = compileAt('src/device-audit.js', [['LOOK_AGAIN_MS = 5000;', 'LOOK_AGAIN_MS = 15;']]), HUNG = compileAt('src/device-audit.js', [['LOOK_MS = 10000, LOOK_AGAIN_MS = 5000;', 'LOOK_MS = 60, LOOK_AGAIN_MS = 15;']]);
  const open0 = fs.promises.open; let closed = null, tries = 0;   // closed: 'EIO' refuses, 'hang' never answers — these files only (a hang those of (g) alone: a look of the scene before it may still be out)
  fs.promises.open = function (p, ...r) { if (closed && String(p).startsWith(dir3) && (closed !== 'hang' || /hang-\d/.test(p))) { tries++; return closed === 'hang' ? new Promise((_, no) => { hangs.push(no); }) : Promise.reject(Object.assign(new Error('refused'), { code: closed })); } return open0.call(this, p, ...r); };
  const hangs = [];
  try {
    const au = of(FAST, 'unread-audit.jsonl'), mo = of(FAST, 'unread-money.jsonl', { unread: 'wait' });
    for (const J of [au, mo]) { J.add(0); J.step(); J.add(1); }
    closed = 'EIO';
    n = au.st.asks; au.step({ land: true, answer: false }); await answered(au, n); au.step();
    ok((au.text() || '').split('\n').filter((l) => l && JSON.parse(l).i === 1).length === 2 && au.said.some((m) => /could not be read \(EIO\) — its line written again/.test(m)), 'an AUDIT whose file\'s end cannot be read: the line goes again (twice is the smaller harm), said', { text: au.text(), said: au.said });
    tries = 0; n = mo.st.asks; mo.step({ land: true, answer: false }); await until(() => tries >= 3);
    const waits = mo.st.opts.produce(), asked = mo.st.asks; closed = null; await answered(mo, asked);
    ok(typeof waits === 'symbol' && asked === n && mo.step() === null && mo.text() === LN(0) + LN(1) && mo.jr.pending().length === 0 && mo.said.filter((m) => /could not be read/.test(m)).length === 1, `a MONEY file: its line waits while the end cannot be read (${tries} looks, said once), and once it is read stands — not written again`, { text: mo.text(), said: mo.said });

    // (f) A STOP cannot wait: the synchronous flush reads the end in its own turn
    const S1 = of(FAST, 'stop.jsonl', { unread: 'wait' }); S1.add(0); S1.step(); S1.add(1); S1.add(2); S1.step({ land: LN(1).length, answer: false });
    S1.step({ sync: true });
    ok(S1.text() === [0, 1, 2].map((i) => LN(i)).join('') && S1.jr.pending().length === 0, 'at a stop: the line that stands is not written again, the one that does not is', S1.text());
    const openS = fs.openSync;
    const atStop = async (name, o) => {
      const J = of(FAST, name, { unread: 'wait', ...o }); J.add(0); J.step(); J.add(1); closed = 'EIO'; J.step({ land: true, answer: false });
      fs.openSync = function (p, ...r) { if (String(p) === J.file && typeof r[0] === 'number' && (r[0] & 3) === fs.constants.O_RDONLY) throw Object.assign(new Error('refused'), { code: 'EIO' }); return openS.call(this, p, ...r); };
      let last; try { last = J.step({ sync: true }); } finally { fs.openSync = openS; closed = null; }
      return { last, ones: (J.text() || '').split('\n').filter((l) => l && JSON.parse(l).i === 1).length, lost: J.jr.lost().total, left: J.jr.pending().length, said: J.said.filter((m) => /at the stop \(EIO\)/.test(m)).length };
    };
    const go = await atStop('stop-again.jsonl', { atStop: 'again' }), leave = await atStop('stop-leave.jsonl', { atStop: 'leave' });
    ok(go.ones === 2 && go.lost === 0 && go.said === 1 && leave.ones === 1 && leave.last === null && leave.lost === 1 && leave.left === 0 && leave.said === 1, 'at a stop whose read fails the owner\'s word decides: «again» writes the line a second time, «leave» does not and counts it — both said', { go, leave });

    // (g) A STORAGE THAT NEVER ANSWERS THE LOOK holds one thread, never two: past the bound it is «not read», the next look is refused at once
    const h1 = of(HUNG, 'hang-1.jsonl'), h2 = of(HUNG, 'hang-2.jsonl');
    for (const J of [h1, h2]) J.add(0);
    closed = 'hang'; tries = 0; const n1 = h1.st.asks, n2 = h2.st.asks;
    h1.step({ land: false }); h2.step({ land: false }); await answered(h1, n1); await answered(h2, n2);
    ok(tries === 1 && h1.said.some((m) => /ESTEPTIME/.test(m)) && h2.said.some((m) => /ESTEPHELD/.test(m)), `two files' looks at a storage that hangs: ONE call out (${tries}), the first past its bound, the second refused at once`, { h1: h1.said, h2: h2.said });
    closed = null; for (const no of hangs.splice(0)) no(new Error('late')); await tick();
    const h3 = of(HUNG, 'hang-3.jsonl', { unread: 'wait' });   // «wait»: a read slower than this copy's 60 ms is read again, never a verdict
    h3.add(0); n = h3.st.asks; h3.step({ land: true, answer: false }); await answered(h3, n);
    ok(h3.step() === null && h3.text() === LN(0), 'the hung call answers late: the next look runs again', h3.said);
  } finally { fs.promises.open = open0; }

  // (h) TOLD BEFORE A BYTE WAS HANDED ON (another folder under the name, a queued batch dropped with the thread): no look, the lines go at once
  const P3 = of(DAU, 'before.jsonl'); P3.add(0);
  const asks0 = P3.st.asks; P3.step({ land: false, err: Object.assign(new Error('x'), { code: 'EFOLDER' }) }); const asks1 = P3.st.asks;
  P3.step({ land: false, err: Object.assign(new Error('x'), { code: 'EDROPPED', posted: false }) }); const asks2 = P3.st.asks; P3.step();
  ok(asks1 === asks0 + 1 && asks2 === asks1 + 1 && P3.text() === LN(0), 'an append refused before a byte was handed on: asked again in the same turn, no look at the file', { asks0, asks1, asks2 });

  // (i) AN ACT, AND THE OWNER'S STEP OVER THE FILE (an archive's roll): no append while it runs, the queued lines go to the file after it
  let open3 = null, rolls = 0;
  const G3 = of(DAU, 'roll.jsonl', { roll: () => { rolls++; return new Promise((r) => { open3 = r; }); } });
  G3.add(0); G3.add(1, { act: true }); const urgent = G3.st.urgent; G3.step(); await until(() => open3);
  G3.add(2); const held = G3.st.opts.produce(); fs.renameSync(G3.file, G3.file + '.shard'); n = G3.st.asks; open3(true); await answered(G3, n);
  const g2 = G3.step({ land: true, answer: false }); await until(() => typeof G3.st.opts.produce() !== 'symbol');
  ok(urgent === 1 && typeof held === 'symbol' && rolls === 1 && !!g2 && G3.text(G3.file + '.shard') === LN(0) + LN(1) && G3.text() === LN(2) && G3.jr.pending().length === 0, 'an act asks for the writer\'s next write; while the owner moves the file the queued line waits, then begins the new one — and a lost answer there writes nothing twice', { urgent, held: String(held), rolls, live: G3.text() });

  // (j) A REWRITER's FIRST STEP (a repair, a migration: it reads the file and replaces it in ONE turn): every queued line is on disk in this
  // turn, or it is told no — a line landing after its read would be gone with the old bytes. What it replaced is forgotten after it
  fs.mkdirSync(path.join(dir3, 'kept'), { recursive: true });
  const K1 = of(DAU, 'kept/one.jsonl', { unread: 'wait', flush: () => K1.step({ sync: true }) }), K2 = of(DAU, 'kept/two.jsonl', { flush: () => K2.step({ sync: true }) });
  K1.add(0); K1.step(); K1.add(1); K1.add(2); K2.add(5);
  const all = DAU.settleNow(path.join(dir3, 'kept')), settled = [K1.text(), K2.text()];
  fs.writeFileSync(K1.file, LN(9)); DAU.rewrote(K1.file);
  K1.add(3); n = K1.st.asks; K1.step({ land: true, answer: false }); await answered(K1, n);
  ok(all === true && settled[0] === [0, 1, 2].map((i) => LN(i)).join('') && settled[1] === LN(5) && K1.jr.rewrites() === 1 && K2.jr.rewrites() === 0 && K1.step() === null && K1.text() === LN(9) + LN(3),
    'the files of one folder settled in this turn, whole and in order; one of them replaced by its owner: a lost answer after it still writes nothing twice', { all, settled, live: K1.text(), rewrites: [K1.jr.rewrites(), K2.jr.rewrites()] });
  const K3 = of(DAU, 'refused.jsonl', { flush: () => K3.step({ sync: true, land: false }) }); K3.add(0);
  ok(K3.jr.settleNow() === false && K3.jr.pending().length === 1 && K3.text() === null, 'a storage that refuses the line: the rewriter is told no, the line stays queued');
  const rewriter = async (mod, name) => {   // a MONEY file: the line stands, its answer is lost and the file's end cannot be read in this turn
    const J = of(mod, name, { unread: 'wait', flush: () => J.step({ sync: true }) }); J.add(0); J.step(); J.add(1); J.step({ land: true, answer: false });
    const open1 = fs.openSync; fs.openSync = function (p, ...r) { if (String(p) === J.file && typeof r[0] === 'number' && (r[0] & 3) === fs.constants.O_RDONLY) throw Object.assign(new Error('refused'), { code: 'EIO' }); return open1.call(this, p, ...r); };
    let yes; try { yes = J.jr.settleNow(); } finally { fs.openSync = open1; }
    const left = J.jr.pending().length; await until(() => J.jr.pending().length === 0);
    return { yes, left, text: J.text() };
  };
  const NOSTOP = compileAt('src/device-audit.js', [["if (err && settling && unread === 'wait') return LATER; ", '']]);
  const rw = await rewriter(DAU, 'settle-unread.jsonl'), rwRed = await rewriter(NOSTOP, 'settle-unread-red.jsonl');
  ok(rw.yes === false && rw.left === 1 && rw.text === LN(0) + LN(1), 'a money file whose end cannot be read in the rewriter\'s turn: told no, nothing written again — the look off the loop finds the line', rw);
  ok(rwRed.yes === true && rwRed.text.split('\n').filter((l) => l && JSON.parse(l).i === 1).length === 2, 'CONTROL (RED): a rewriter\'s flush taken for a stop writes the line twice', rwRed);

  // (k) THE OWNER's WORD for the file is what the journal's lines say (a name can hold a person's address), never its path
  const W1 = of(DAU, 'someone-at-example.jsonl', { word: 'the usage anchors' }); W1.add(0); n = W1.st.asks; W1.step({ land: true, answer: false }); await answered(W1, n);
  ok(W1.said.length === 1 && W1.said[0].startsWith('[audit] the usage anchors: ') && !W1.said[0].includes('someone'), 'a journal line names the file by its owner\'s word, never by its path', W1.said);
}

// ═══ ④ ═══
console.log('④ the ring on the writer\'s thread (the real store writer)');
{
  const dirR = path.join(SCR, 'ring'); fs.mkdirSync(dirR, { recursive: true });
  const ring = DAU.create({ dataDir: dirR, maxBytes: 64 * 1024 });
  const rowsR = await countDuring(dirR, async () => { for (let i = 0; i < 400; i++) ring.append(DA.lineOf({ at: 5000 + i, hostId: 'h', payload: { op: 'run-cmd', cmd: 'echo', args: ['x'.repeat(200), String(i)] }, by: 'system:x', ok: true, ms: 1 })); });
  ok(await ring.whenWritten(), 'the 400 lines are on disk once the appender says so');
  const live = fs.statSync(path.join(dirR, DAU.AUDIT_FILE)).size, old = fs.statSync(path.join(dirR, DAU.AUDIT_FILE + '.1')).size;
  const newest = JSON.parse(fs.readFileSync(path.join(dirR, DAU.AUDIT_FILE), 'utf8').trim().split('\n').pop());
  ok(rowsR.length === 0 && live <= 64 * 1024 && old <= 64 * 1024 && newest.at === 5399, `400 acts at a 64 KiB bound: ${rowsR.length} synchronous calls on the data dir, the ring rotated on the writer's thread (live ${live} B + .1 ${old} B), the newest line live`, tally(rowsR));
  const dirS = path.join(SCR, 'stop'); fs.mkdirSync(dirS, { recursive: true });
  const stop = DAU.create({ dataDir: dirS, maxBytes: 64 * 1024 });
  for (let i = 0; i < 50; i++) stop.append(DA.lineOf({ at: 7000 + i, hostId: 'h', payload: { op: 'run-cmd', shell: 'x' }, by: 'system:x', ok: true }));
  for (let k = 0; k < 10; k++) SW.storeWriter().flushSync([path.join(dirS, DAU.AUDIT_FILE)]);   // a stop's synchronous flush, as the exit does
  const onDisk = fs.readFileSync(path.join(dirS, DAU.AUDIT_FILE), 'utf8').trim().split('\n').length;
  ok(onDisk === 50, `a stop's flush writes every queued line (${onDisk} of 50) — produce() never answers «nothing» while lines wait`);
}

// ═══ ⑤ ═══
console.log('⑤ U3 + (B) — the Task Group membership is asked exactly when it can decide');
{
  /** one command: `byGroup` = the run list names Task Group G (else everyone); `during(w)` runs while the device holds the run (the
   *  gate); `duringAsk(w)` while the user's ask is open (a stand-in ask that does not settle itself) */
  const one = async (Mgr, { byGroup = false, ask = false, during = null, duringAsk = null } = {}) => {
    const w = await world({ Mgr, byGroup, ask: ask || !!duringAsk });
    let answer = null;
    if (ask) w.mgr._ask = async () => 'allowed';
    if (duringAsk) w.mgr._ask = () => new Promise((r) => { answer = r; });
    let open = null;
    if (during) w.gate.p = new Promise((r) => { open = r; });
    w.resetAsks();
    const p = w.mgr.run(w.sessions.get('wa'), 'wa', 'standin', 'true').then((v) => ({ v }), (e) => ({ e }));
    if (duringAsk) { for (let i = 0; i < 20 && !answer; i++) await tick(); await duringAsk(w); answer('allowed'); }
    if (during) { for (let i = 0; i < 20 && w.acts.length === 0; i++) await tick(); await during(w); open(); }
    const r = await p;
    await w.mgr.auditWritten(); await w.hm.deviceAudit.whenWritten();
    return { asks: w.asks(), ran: w.acts.length, code: r.e && r.e.code, revoked: !!(r.v && r.v.revokedDuringRun), card: String((w.cards.at(-1) || {}).text || '') };
  };
  // a removal from G that NO store write announces (a Context folder gone on disk, a mount dropped): the walk answers otherwise, no re-judge
  const silent = async (w) => { w.member.delete('A'); };
  const plain = await one(ExitProxyManager), asked = await one(ExitProxyManager, { ask: true });
  ok(plain.ran === 1 && plain.asks === 1 && asked.ran === 1 && asked.asks === 1, `a grant that names no group: the membership asked ONCE a command (${plain.asks}×), asked by the user or not (${asked.asks}×) — it cannot decide the verdict (⑧)`, { plain, asked });
  const grp = await one(ExitProxyManager, { byGroup: true });
  ok(grp.ran === 1 && grp.asks === 3, `a grant that names a group: asked at each verdict (${grp.asks}×: the judge, the verdict before the run, the record after it)`, grp);
  const goneRun = await one(ExitProxyManager, { byGroup: true, during: silent }), goneAsk = await one(ExitProxyManager, { byGroup: true, duringAsk: silent });
  ok(goneRun.ran === 1 && goneRun.revoked && /\(access was removed while it ran\)/.test(goneRun.card) && goneAsk.code === 'not_granted' && goneAsk.ran === 0,
    `a removal no store write announces — during the run it is RECORDED (revokedDuringRun ${goneRun.revoked}), during the user's ask it is REFUSED (${goneAsk.code}, ${goneAsk.ran} run)`, { goneRun, goneAsk });
  const EPj = compileAt('src/exit-proxy.js', [   // the judge's walk alone (never asked again — U3's first form)
    ["    const ctxNow = this._ctxAgain(session, sessionId, j.ctx, accNow.run);", "    const ctxNow = j.ctx;"],
    ["    const ctxAfter = this._ctxAgain(session, sessionId, ctxNow, accAfter.run);", "    const ctxAfter = ctxNow;"],
  ]);
  const jRun = await one(EPj.ExitProxyManager, { byGroup: true, during: silent }), jAsk = await one(EPj.ExitProxyManager, { byGroup: true, duringAsk: silent });
  ok(!jRun.revoked && jAsk.ran === 1, `CONTROL (RED): the judge's walk alone ⇒ the removal is neither recorded (revokedDuringRun ${jRun.revoked}) nor refused (the command ran: ${jAsk.ran})`);
  // B-55dc ⋈ B-48a4 (lg-text-legs-3, the -moved2 meeting): the context B-48a4 asks AGAIN after the run is judged by B-55dc's law — a
  // membership still being READ when the run ends is NO revocation (the holder is re-judged at the store's signal); a removal still is
  // (above). RED: B-48a4's line alone (the plant proves itself: compileAt refuses an anchor that is not there exactly once)
  const reading = async (w) => { w.mgr.groupsOf = () => { const a = []; Object.defineProperty(a, 'unread', { value: true, enumerable: false }); return a; }; };
  const readRun = await one(ExitProxyManager, { byGroup: true, during: reading });
  const EPu = compileAt('src/exit-proxy.js', [["    const revokedDuringRun = this._endsOn(E.exitVerdict(accAfter, 'run', ctxAfter), ctxAfter);", "    const revokedDuringRun = !E.exitVerdict(accAfter, 'run', ctxAfter).ok;"]]);   // stale-pins: kept — the RED control PLANTS B-48a4's line alone (the text the meeting replaced)
  const readRed = await one(EPu.ExitProxyManager, { byGroup: true, during: reading });
  ok(readRun.ran === 1 && !readRun.revoked && readRed.ran === 1 && readRed.revoked,
    `B-55dc ⋈ B-48a4: a membership still being READ when the run ends is NOT recorded as a revocation (revokedDuringRun ${readRun.revoked}); RED CONTROL: B-48a4's line alone records it (${readRed.revoked})`, { readRun, readRed });
  const EP3 = compileAt('src/exit-proxy.js', [   // today's: every verdict walks again
    ["    if (namesGroup) return this.ctxFor(session, sessionId);", "    if (namesGroup || true) return this.ctxFor(session, sessionId);"],
  ]);
  const today = await one(EP3.ExitProxyManager);
  ok(today.ran === 1 && today.asks === 3, `CONTROL (RED): every verdict walking again ⇒ ${today.asks} membership asks for a grant that names no group`);
}

// ═══ ⑥ ═══
console.log('⑥ U3 — the amplifier law: a slow hub is never sent more requests because it is slow');
{
  const http = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  // the stand-in hub: each CLI by its own token; a run is answered only AFTER the CLI's 1 s note was said (`release`) or the old
  // note's list request was answered — causal, never a race with the clock (cap 8 s)
  const logs = new Map(), held = new Map();
  const answerRun = (tok) => { const h = held.get(tok); if (!h || h.done) return; h.done = true; clearTimeout(h.cap); h.res.writeHead(200, { 'content-type': 'application/json' }); h.res.end(JSON.stringify({ machine: 'standin', code: 0, stdout: 'ok\n', stderr: '', ms: 1300, timedOut: false, truncated: false, interpreter: 'sh', line: '# ran on standin — exit 0, 1.3 s (recorded)' })); };
  const srv = http.createServer((req, res) => {
    const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/, '');
    if (!logs.has(tok)) logs.set(tok, []);
    logs.get(tok).push(`${req.method} ${req.url.split('?')[0]}`);
    if (req.method === 'POST' && req.url.startsWith('/api/agent/exit/run')) { req.resume(); held.set(tok, { res, done: false, cap: setTimeout(() => answerRun(tok), 8000) }); return; }
    if (req.url.startsWith('/api/agent/exit')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ exits: [{ id: 'host-dial-standin', name: 'standin', grants: { run: true, runAsk: true } }] })); setTimeout(() => answerRun(tok), 50); return; }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const api = `http://127.0.0.1:${srv.address().port}`;
  const home = path.join(SCR, 'cli-home'); fs.mkdirSync(home, { recursive: true });
  const NOTE = /# waiting for the user's approval \(up to 60 s\) if the machine asks… — an approval card in this conversation and in the For-you tray/;
  const runCli = (file, tok) => new Promise((resolve) => {
    const c = spawn(process.execPath, [file, 'run', 'standin', '--', 'true'], { env: { PATH: path.dirname(process.execPath) + ':/usr/bin:/bin', HOME: home, VIBESPACE_API: api, VIBESPACE_SESSION_TOKEN: tok }, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = '', out = '';
    const kill = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 20000);   // our own child, by its handle
    c.stdout.on('data', (d) => { out += d; });
    c.stderr.on('data', (d) => { err += d; if (NOTE.test(err)) answerRun(tok); });   // the note said ⇒ the hub answers the run
    c.on('close', (code) => { clearTimeout(kill); resolve({ code, err, out }); });
  });
  const M = mutantCopies('exitcost', REPO);
  const cliSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-exit'), 'utf8');
  const NEW = `    const waitNote = setTimeout(() => console.error("# waiting for the user's approval (up to 60 s) if the machine asks… — an approval card in this conversation and in the For-you tray"), 1000);\n`;
  const OLD = "    const waitNote = setTimeout(async () => {\n      try {\n        const res = await CC.call(api + '/api/agent/exit', { headers: { Authorization: 'Bearer ' + token }, onExpiry: 'throw' });\n        const { exits } = res.ok ? await res.json() : { exits: [] };\n        const r0 = String(machine || '').toLowerCase();\n        const hit = (exits || []).filter((e) => !r0 || e.id === machine || String(e.name).toLowerCase().includes(r0));\n        if (hit.some((e) => e.grants && e.grants.runAsk)) console.error(\"# waiting for the user's approval (up to 60 s)… Filed for you: an approval — answer it on the card in this conversation or in the For-you tray\");\n      } catch { }\n    }, 1000);\n";
  if (cliSrc.split(NEW).length !== 2) throw new Error("the control's anchor moved in data/bin/vibespace-exit — update this suite");
  const copy = M.write('data/bin/vibespace-exit', editAnchor(cliSrc, NEW, OLD, "data/bin/vibespace-exit"), 'oldnote');
  const TA = 'vsst_' + 'a'.repeat(24), TB = 'vsst_' + 'b'.repeat(24);
  const [now, old] = await Promise.all([runCli(path.join(REPO, 'data/bin/vibespace-exit'), TA), runCli(copy, TB)]);   // side by side: one wait, not two
  const nowAsked = logs.get(TA) || [], oldAsked = logs.get(TB) || [];
  ok(now.code === 0 && nowAsked.length === 1 && nowAsked[0] === 'POST /api/agent/exit/run' && NOTE.test(now.err) && /ok/.test(now.out), `a call that outlives a second sends ONE request (${nowAsked.join(', ')}) and still says its note`, now.err.slice(0, 300));
  ok(old.code === 0 && oldAsked.length === 2 && oldAsked.includes('GET /api/agent/exit'), `CONTROL (RED): today's note asks the hub to word itself ⇒ ${oldAsked.length} requests for one command (${oldAsked.join(', ')})`);
  srv.close();
}

// ═══ ⑦ ═══
console.log('⑦ the cure — the readers\' SHOULDs');
{
  // (a) not durable ⇒ the words, and the person-act doors await it
  const wa = await world();
  wa.hm._storeWriter = { dirty: () => { }, durable: async () => false, whyNotDurable: () => ({ why: 'queued', ahead: 2 }), flushSync: () => ({ written: [], left: [] }) };
  wa.hm._save();
  const pa = await wa.hm.persisted(), why = wa.hm.whyNotDurable();
  const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8'), MPW = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(!!(pa === false && why && why.why === 'queued' && (ER.match(/if \(await notDurable\(res, [^\n]*?\)\) return;/g) || []).length === 5 && (MPW.match(/typeof hosts\.persisted === 'function' && !\(await hosts\.persisted\([^\n]*?\)\)/g) || []).length === 3),
    'a save the writer cannot make durable says why; the doors that take a person\'s act on a machine (add, remove, the rename PATCH — the machine rename U2, the exit-access PATCH, Forget / Let in a device key — lane lg-remote-hardening; the pairing mint, the graduation and Remove dial-out — lg-remote-hardening) answer only once it is on disk', { pa, why });
  // (b) a migration's reshape on disk before its ledger says done (read in the same tick: no wait)
  const wb = await world(); await wb.hm.persisted();
  wb.hm.reshapeStore((st) => { st.hosts[0].name = 'reshaped'; return { n: 1 }; });
  const nb = JSON.parse(fs.readFileSync(path.join(wb.dataDir, 'hosts.json'), 'utf8')).hosts[0].name;
  const HMr = compileAt('src/hosts.js', [["    if (!this._flushLanded()) throw new Error('data/hosts.json is not on disk yet", "    if (false) throw new Error('data/hosts.json is not on disk yet"]]);
  const wbc = await world({ HM: HMr.HostManager }); await wbc.hm.persisted();
  wbc.hm.reshapeStore((st) => { st.hosts[0].name = 'reshaped'; return { n: 1 }; });
  const nbc = JSON.parse(fs.readFileSync(path.join(wbc.dataDir, 'hosts.json'), 'utf8')).hosts[0].name;
  ok(nb === 'reshaped' && nbc !== 'reshaped', `a migration's reshape is on disk before its ledger stamps (read at once: «${nb}»); CONTROL (RED): without the flush the file still says «${nbc}»`);
  await wbc.hm.persisted();
  // (c) a rotation's rename refused ⇒ the ring keeps recording (the worker's own job, a stand-in fs refusing the rename)
  const { writeJob } = require(path.join(REPO, 'src/store-writer-worker.js'));
  const fc = path.join(SCR, 'ring-refused.jsonl'); fs.writeFileSync(fc, 'x'.repeat(2000) + '\n');
  const refusing = new Proxy(fs, { get: (t, k) => (k === 'renameSync' ? () => { throw Object.assign(new Error('refused'), { code: 'EACCES' }); } : t[k]) });
  let thrown = null; try { writeJob({ file: fc, append: true, parts: [Buffer.from('new line\n')], rotateAt: 1000 }, refusing); } catch (e) { thrown = e; }
  const WKr = compileAt('src/store-writer-worker.js', [["        try { fs.renameSync(m.file, m.rotateTo || m.file + '.1'); } catch {", "        { fs.renameSync(m.file, m.rotateTo || m.file + '.1'); } if (0) {"]]);
  let thrownC = null; try { WKr.writeJob({ file: fc, append: true, parts: [Buffer.from('control line\n')], rotateAt: 1000 }, refusing); } catch (e) { thrownC = e; }
  ok(!!(!thrown && fs.readFileSync(fc, 'utf8').endsWith('new line\n') && thrownC && thrownC.code === 'EACCES'), `a rotation's rename the storage refuses keeps the ring recording past its bound; CONTROL (RED): without the fallback the append fails (${thrownC && thrownC.code})`);
  // (d) generateKey reads the key fresh: the kept facts are dropped
  const wd = await world();
  const k1 = wd.hm.keyInfo().publicKey;
  fs.writeFileSync(path.join(wd.dataDir, 'ssh', 'id_ed25519.pub'), 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIStandInKeyTwo vibespace\n');
  const kept = wd.hm.keyInfo().publicKey, made = (await wd.hm.generateKey()).publicKey, after = wd.hm.keyInfo().publicKey;
  ok(kept === k1 && /KeyTwo/.test(made) && /KeyTwo/.test(after), 'the key\'s facts are kept between calls, and generateKey reads the key fresh (a key placed meanwhile is never overwritten — ssh-keygen would ask)', { k1, kept, made, after });
  // …and with no folder there yet (a hub that never made its key): generateKey makes it, its owner's alone, and the pair in it (the real ssh-keygen)
  const makeKey = async (HM) => {
    const w = await world({ HM }), dir = path.join(w.dataDir, 'ssh');
    fs.rmSync(dir, { recursive: true, force: true });
    const r = await w.hm.generateKey().then((v) => ({ v }), (e) => ({ e: String((e && e.message) || e).slice(0, 120) }));
    const mode = (f) => { try { return (fs.statSync(f).mode & 0o777).toString(8); } catch { return null; } };
    return { e: r.e || null, exists: !!(r.v && r.v.exists), pub: !!(r.v && /^ssh-ed25519 \S+ vibespace$/.test(r.v.publicKey || '')), dir: mode(dir), key: mode(path.join(dir, 'id_ed25519')) };
  };
  const mk = await makeKey(HostManager);
  const mkX = await makeKey(compileAt('src/hosts.js', [["    await KF.ownFolder(this._sshDir);\n", '']]).HostManager);
  ok(!mk.e && mk.exists && mk.pub && mk.dir === '700' && mk.key === '600' && !!mkX.e && !mkX.exists && mkX.dir === null, `generateKey where data/ssh is not there yet: the folder is made (${mk.dir}), the key in it (${mk.key}); CONTROL (RED): without the folder's making the press fails («${mkX.e}»)`, { mk, mkX });
  // (e) a removal from the group DURING the user's ask is refused at the stillGranted verdict (the ask stand-in does not settle itself)
  const askRemoval = async (Mgr) => {
    const w = await world({ Mgr, byGroup: true, ask: true });
    let answer; w.mgr._ask = () => new Promise((r) => { answer = r; });
    const p = w.mgr.run(w.sessions.get('wa'), 'wa', 'standin', 'true').then((v) => ({ v }), (e) => ({ e }));
    for (let i = 0; i < 20 && !answer; i++) await tick();
    w.member.delete('A'); w.mgr.rejudgeAll('task-groups'); answer('allowed');
    const r = await p; await w.mgr.auditWritten(); await w.hm.deviceAudit.whenWritten();
    return { code: r.e && r.e.code, ran: w.acts.length };
  };
  const refused = await askRemoval(ExitProxyManager);
  const EPn = compileAt('src/exit-proxy.js', [["    const ctxNow = this._ctxAgain(session, sessionId, j.ctx, accNow.run);", "    const ctxNow = j.ctx;"]]);
  const ranC = await askRemoval(EPn.ExitProxyManager);
  ok(refused.code === 'not_granted' && refused.ran === 0 && ranC.ran === 1, `a removal from the group during the user's ask ⇒ refused (${refused.code}, ${refused.ran} run); CONTROL (RED): the membership as judged ⇒ the command ran (${ranC.ran})`);
  // (f) the checkpoint's red (heavy test-machine-migrate, 2.369.412 block 1): the dial-token migration renames its legacy file only
  // once the hashes ARE on disk — read the file at the rename itself (the moment a kill would lose them)
  const migrate = async (HMx) => {
    const w = await world({ HM: HMx }); await w.hm.persisted();
    const legacy = path.join(w.dataDir, 'agentd', 'dial-tokens.json'); fs.mkdirSync(path.dirname(legacy), { recursive: true });
    fs.writeFileSync(legacy, JSON.stringify({ standin: 'a'.repeat(64), 'paired-only': 'b'.repeat(64) }));
    const real = fs.renameSync; let atRename = null;
    fs.renameSync = function (from, to) { if (from === legacy) { try { atRename = JSON.parse(fs.readFileSync(path.join(w.dataDir, 'hosts.json'), 'utf8')); } catch { atRename = null; } } return real.apply(this, arguments); };
    let ok1;
    try { ok1 = w.hm.migrateDialTokenFile(legacy); } finally { fs.renameSync = real; }
    const has = (st, id, h) => !!(st && Array.isArray(st.hosts) && st.hosts.some((x) => x.id === id && x.dialTokenHash === h));
    await w.hm.persisted();
    return { ok1, renamed: !fs.existsSync(legacy), onDisk: has(atRename, 'host-dial-standin', 'a'.repeat(64)) && has(atRename, 'host-dial-paired-only', 'b'.repeat(64)) };
  };
  const mf = await migrate(HostManager);
  const HMf = compileAt('src/hosts.js', [["    if (!this._flushLanded()) {\n      console.warn('[hosts] dial-token migration", "    if (false) {\n      console.warn('[hosts] dial-token migration"]]);
  const mfc = await migrate(HMf.HostManager);
  ok(mf.ok1 === true && mf.renamed && mf.onDisk && mfc.renamed && !mfc.onDisk, `the dial-token migration renames its legacy file only once both hashes are ON DISK (at the rename: ${mf.onDisk}); CONTROL (RED): without the flush the legacy file is renamed while hosts.json lacks them (${mfc.onDisk}) — a kill there locks every paired daemon out`);
  // (f2) its read (S1 + S2): a flush that LEFT hosts.json ⇒ the legacy file is KEPT at return, and renamed IN THIS PROCESS once the
  // writer says the state is on disk (an unpair before the next boot is never undone by a rerun) — a writer stand-in that leaves it
  const keptOf = async (HMx) => {
    const w = await world({ HM: HMx }); await w.hm.persisted();
    let land = null; const landed = new Promise((r) => { land = r; });
    w.hm._storeWriter = { dirty: () => { }, durable: () => landed, whyNotDurable: () => null, flushSync: (names) => ({ written: [], left: (names || []).map((f) => ({ name: 'hosts.write', file: f, why: 'held' })) }) };
    const legacy = path.join(w.dataDir, 'agentd', 'dial-tokens.json'); fs.mkdirSync(path.dirname(legacy), { recursive: true });
    fs.writeFileSync(legacy, JSON.stringify({ standin: 'a'.repeat(64) }));
    const ret = w.hm.migrateDialTokenFile(legacy), keptAtReturn = fs.existsSync(legacy), held = w.hm.dialTokenHash('standin') === 'a'.repeat(64);
    land(true); for (let i = 0; i < 50 && fs.existsSync(legacy); i++) await new Promise((r) => setTimeout(r, 10));
    return { ret, keptAtReturn, held, renamedLater: !fs.existsSync(legacy) && fs.existsSync(legacy + '.migrated') };
  };
  const kf = await keptOf(HostManager);
  const HMk2 = compileAt('src/hosts.js', [["    if (!this._flushLanded()) {\n      console.warn('[hosts] dial-token migration", "    if (!this.flushThrottled() && false) {\n      console.warn('[hosts] dial-token migration"]]);
  const kfc = await keptOf(HMk2.HostManager);
  ok(kf.ret === false && kf.keptAtReturn && kf.held && kf.renamedLater && kfc.ret === true && !kfc.keptAtReturn, `a flush that LEFT hosts.json: the legacy file is kept at return (${kf.keptAtReturn}, the hash held in memory), renamed in this process once the writer says it is on disk (${kf.renamedLater}); CONTROL (RED: the answer ignored): renamed at once (kept ${kfc.keptAtReturn}) while the file is not on disk`);
  // (g) the census of the class (2.369.412): a reshape the writer LEFT (held past its bound, or a failed write) is no migration done —
  // the REAL runner over a writer stand-in that leaves hosts.json: the ledger is NOT stamped (it runs again at the next boot)
  const { runMigrations } = require(path.join(REPO, 'src/migration-runner.js'));
  const stampOf = async (HMx, tag) => {
    const w = await world({ HM: HMx }); await w.hm.persisted();
    w.hm._storeWriter = { dirty: () => { }, durable: async () => false, whyNotDurable: () => null, flushSync: (names) => ({ written: [], left: (names || []).map((f) => ({ name: 'hosts.write', file: f, why: 'its write was still held by the storage at the bound' })) }) };
    const ledgerPath = path.join(w.dataDir, `migrations-${tag}.json`);
    const res = runMigrations({ ledgerPath, migrations: [{ id: 'standin-reshape', run: () => w.hm.reshapeStore((st) => { st.hosts[0].name = 'reshaped'; return { n: 1 }; }) }], log: () => { }, warn: () => { } });
    let led = null; try { led = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')); } catch { }
    return { status: res[0] && res[0].status, stamped: !!(led && led.applied && led.applied['standin-reshape']) };
  };
  const sg = await stampOf(HostManager, 'g');
  // its read (N2): the other «not on disk» answers — the exit's deferred flush, a writer that answers nothing — are failed runs too
  const sgOf = async (flush, tag) => { const w = await world(); await w.hm.persisted(); w.hm._storeWriter = { dirty: () => { }, durable: async () => false, whyNotDurable: () => null, flushSync: flush }; const lp = path.join(w.dataDir, `migrations-${tag}.json`); const res = runMigrations({ ledgerPath: lp, migrations: [{ id: 'standin-reshape', run: () => w.hm.reshapeStore(() => ({ n: 0 })) }], log: () => { }, warn: () => { } }); return res[0] && res[0].status; };
  const sgd = await sgOf(() => ({ written: [], left: [], deferred: true }), 'gd'), sgn = await sgOf(() => undefined, 'gn'), sgo = await sgOf((names) => ({ written: [], left: [{ name: 'other', file: '/elsewhere/other.json', why: 'held' }] }), 'go');
  const HMg = compileAt('src/hosts.js', [["    if (!this._flushLanded()) throw new Error('data/hosts.json is not on disk yet", "    if (!this.flushThrottled() && false) throw new Error('data/hosts.json is not on disk yet"]]);
  const sgc = await stampOf(HMg.HostManager, 'gc');
  ok(sgd === 'failed' && sgn === 'failed' && sgo === 'ran', `the exit's deferred flush (${sgd}) and a writer that answers nothing (${sgn}) are not «on disk» either; another store's held write is not this file's (${sgo})`);
  ok(sg.status === 'failed' && !sg.stamped && sgc.status === 'ran' && sgc.stamped, `a reshape the writer LEFT: the migration counts as failed (${sg.status}) and the ledger is NOT stamped (${sg.stamped}) — it runs again at the next boot; CONTROL (RED: the flush's answer ignored): «${sgc.status}», stamped (${sgc.stamped}) over a file not on disk`);
  // (h) THE MEETING with bl-jobs' HELD hosts store (B-f276; 主开发 23:21Z): a hosts.json the process cannot read HOLDS the store.
  // Law 1: a save is refused BEFORE anything is queued (the writer is never asked). Law 2: a write queued before a hold never lands
  // the held, EMPTY list — its producer refuses while held (the writer keeps it owed). Law 3: «landed» is false while held, so the
  // dial migration keeps its legacy file — each with its RED control
  const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  const heldBody = JSON.stringify({ hosts: [{ id: 'host-dial-standin', name: 'standin', transport: 'dial', deviceId: 'standin', dialTokenHash: 'c'.repeat(64), createdAt: 1 }] });
  const unplants = [];
  const heldOf = (HMx) => {
    const d = path.join(SCR, 'held' + (++wn)); fs.mkdirSync(d, { recursive: true });
    const F = path.join(d, 'hosts.json');
    if (asRoot) fs.mkdirSync(F); else { fs.writeFileSync(F, heldBody); fs.chmodSync(F, 0o000); }   // the read FAILS (EACCES / EISDIR), as bl-jobs' own suite plants it
    unplants.push(() => { try { if (asRoot) fs.rmdirSync(F); else fs.chmodSync(F, 0o644); } catch { } });
    const H = new HMx({ dataDir: d });
    H._hold.stop();   // no read-again timer in a suite (2b: the hold is the family helper's)
    return { H, d, F };
  };
  const asked = (H) => { const a = []; H._storeWriter = { dirty: (f) => a.push(f), durable: async () => true, whyNotDurable: () => null, flushSync: () => ({ written: [], left: [] }) }; return a; };
  try {
    const law1 = (HMx) => { const { H } = heldOf(HMx); const a = asked(H); const r = H._save(); return { held: !!H.held && H.held(), r, asked: a.length }; };
    const l1 = law1(HostManager);
    const HM1 = compileAt('src/hosts.js', [["    if (!this._hold.writable('a hosts.json write')) return false;", "    if (false) return false;"]]);   // 2b: the guard asks the helper's hold
    const l1c = law1(HM1.HostManager);
    ok(l1.held === true && l1.r === false && l1.asked === 0 && l1c.asked === 1, `law 1: a HELD store's save is refused before anything is queued (the writer asked ${l1.asked} times); CONTROL (RED, the check gone): the writer is asked (${l1c.asked}) — a write of the held, empty list is owed`);
    const law2 = async (HMx) => {
      const w = await world({ HM: HMx }); await w.hm.persisted();
      let produce = null; w.hm._storeWriter = { dirty: (f, o) => { produce = o.produce; }, durable: async () => true, whyNotDurable: () => null, flushSync: () => ({ written: [], left: [] }) };
      w.hm._save();   // queued while the store reads fine
      w.hm._hold.start({ state: 'unreadable', code: 'EACCES', why: 'the read failed' }); w.hm._hold.stop(); w.hm._state = { hosts: [] };   // then a hold (its own road — 2b: the helper's start, its timer stopped; a hold begins only at a start, over an EMPTY list, as the boot's held branch leaves it)
      let bytes = null, code = null; try { bytes = produce(); } catch (e) { code = e && e.code; }
      return { bytes, code };
    };
    const l2 = await law2(HostManager);
    const HM2 = compileAt('src/hosts.js', [["produce: () => { if (this._unread) throw Object.assign(", "produce: () => { if (false) throw Object.assign("]]);
    const l2c = await law2(HM2.HostManager);
    ok(l2.code === 'EHELD' && l2.bytes === null && typeof l2c.bytes === 'string' && JSON.parse(l2c.bytes).hosts.length === 0, `law 2: a write queued BEFORE a hold refuses at its write (${l2.code}) — never the held, empty list; CONTROL (RED, the producer's check gone): it would write «${String(l2c.bytes).replace(/\s+/g, '')}»`);
    const law3 = async (HMx) => {
      const { H, d } = heldOf(HMx); asked(H);
      const legacy = path.join(d, 'agentd', 'dial-tokens.json'); fs.mkdirSync(path.dirname(legacy), { recursive: true }); fs.writeFileSync(legacy, JSON.stringify({ standin: 'c'.repeat(64) }));
      let migrated = null; try { migrated = H.migrateDialTokenFile(legacy); } catch (e) { migrated = e && e.code; }
      return { landed: H._flushLanded(), persisted: await H.persisted(), why: H.whyNotDurable(), legacyKept: fs.existsSync(legacy), migrated };
    };
    const l3 = await law3(HostManager);
    const HM3 = compileAt('src/hosts.js', [["  _flushLanded() { if (this._unread) return false; const r", "  _flushLanded() { const r"], ["  persisted({ press = false } = {}) { if (this._unread) return Promise.resolve(false); return", "  persisted({ press = false } = {}) { return"], ["  whyNotDurable() { if (this._unread) return { why: 'held', code: this._unread.code }; const W", "  whyNotDurable() { const W"]]);   // stale-pins: kept (law 3's control plants the pre-meeting lines in a compiled copy)
    const l3c = await law3(HM3.HostManager);
    ok(l3.landed === false && l3.persisted === false && !!l3.why && l3.why.why === 'held' && l3.legacyKept && l3c.landed === true && l3c.persisted === true, `law 3: a HELD store is never «landed» (${l3.landed}) nor «on disk» (persisted ${l3.persisted}, why «${l3.why && l3.why.why}») — the legacy file is kept (${l3.legacyKept}; here the hold's own lookup refuses first, «${l3.migrated}»); CONTROL (RED, the three held checks gone — the landing, persisted, whyNotDurable): a flush that wrote nothing reads as landed (${l3c.landed}) and on disk (${l3c.persisted})`);
  } finally { for (const u of unplants) u(); }
}

// ═══ ⑧ ═══
console.log('⑧ (B) — THE CENSUS: the membership decides a verdict only through a group named in the lists');
{
  const E = require(path.join(REPO, 'src/exit-reach.js'));
  const GMk = require(path.join(REPO, 'src/grant-model.js'));
  // every principal kind the grant model knows, but the group: the lists a grant may hold without one
  const kinds = GMk.PRINCIPAL_KINDS || ['everyone', 'group', 'conversation'];
  ok(kinds.includes('group') && kinds.every((k) => ['everyone', 'group', 'conversation'].includes(k)), `the grant model's principal kinds are the census's (${kinds.join(', ')}) — a new kind is red here until the census reads it`);
  const P = [{ kind: 'conversation', key: 'A' }, { kind: 'conversation', key: 'B' }, { kind: 'everyone' }];
  const subsets = (xs) => xs.reduce((acc, x) => acc.concat(acc.map((a) => [...a, x])), [[]]);
  const ctxs = [];
  for (const keys of [['A'], ['B'], ['C']]) for (const fork of [false, true]) ctxs.push({ conversationKeys: keys, forkPending: fork });
  const memberships = [{ groupIds: [] }, { groupIds: ['G'] }, { groupIds: ['G', 'H'] }, { groupIds: [], unreadable: true }, { groupIds: ['H'], unreadable: true }];
  let shapes = 0, differs = 0;
  for (const mode of ['everyone', 'only', 'nobody']) for (const who of subsets(P)) for (const except of subsets(P.slice(0, 2))) for (const c of ctxs) {
    const access = E.exitAccessOf({ exit: { ask: false } }, { run: [{ door: 'exit', resource: 'h:run', to: mode === 'everyone' ? [{ kind: 'everyone' }, ...who] : mode === 'nobody' ? [] : who, except }], use: [] });
    if (!access || access.mode === 'unknown') continue;
    shapes++;
    const seen = new Set(memberships.map((m) => JSON.stringify(E.exitVerdict(access, 'run', { ...c, ...m }))));
    if (seen.size !== 1) differs++;
  }
  ok(shapes > 200 && differs === 0, `over ${shapes} grants that name no group × 6 callers: the verdict is the SAME under ${memberships.length} memberships (groups, none, an unreadable store) — ${differs} shape(s) differ`);
  const gAccess = E.exitAccessOf({ exit: { ask: false } }, { run: [{ door: 'exit', resource: 'h:run', to: [{ kind: 'group', id: 'G' }], except: [] }], use: [] });
  const gDiff = new Set(memberships.map((m) => JSON.stringify(E.exitVerdict(gAccess, 'run', { conversationKeys: ['A'], ...m })))).size;
  const exceptG = E.exitAccessOf({ exit: { ask: false } }, { run: [{ door: 'exit', resource: 'h:run', to: [{ kind: 'everyone' }], except: [{ kind: 'group', id: 'G' }] }], use: [] });
  const eDiff = new Set(memberships.map((m) => JSON.stringify(E.exitVerdict(exceptG, 'run', { conversationKeys: ['A'], ...m })))).size;
  ok(gDiff > 1 && eDiff > 1, `…and a list that names a group (in to: ${gDiff} verdicts; in except: ${eDiff}) is decided by the membership — the census sees the difference it guards`);
  const PX = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf8');
  ok(/const namesGroup = !!grantNow && \[\.\.\.\(Array\.isArray\(grantNow\.who\) \? grantNow\.who : \[\]\), \.\.\.\(Array\.isArray\(grantNow\.except\) \? grantNow\.except : \[\]\), \.\.\.\(grantNow\.places \|\| \[\]\)\]\.some\(\(e\) => e && \(e\.kind === 'group' \|\| GM\.ofTeam\(e\)\)\);/.test(PX)
    && (PX.match(/this\._ctxAgain\(session, sessionId, /g) || []).length === 3, 'the run\'s two verdicts after the judge — and use\'s one after its await (B-36d1, 主开发 r5918 (3)) — ask the membership again exactly when the lists they read name a group (to or except), or a place in a team, which is a group\'s too');
}

// 主开发 r14809 (11) / r14810 — THE HOST-KEY PIN's REFUSAL (a door that read the code on the release) reads «the field, else the code»:
// the store writer's OWN answer for a CODED failure (no forPerson) shows the code and never the message; for a failure with NO code its
// message (bounded at 240), as the release did. RED: 96eacbdb4's writer form (the field set for a coded failure too, in a copy) — the
// coded failure's message shown at the door, wider than the release
console.log('⑧ r14810 the host-key pin\'s refusal: the field, else the code (parity with the release)');
{
  const MSG = ['', 'made', 'up', 'data', 'hosts', 'a message of the storage'].join('/');
  const answerOf = async (SWm, err) => {
    const d = path.join(SCR, 'k' + (++wn)); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, 'k.json');
    const W = SWm.create({ log: { warn() { } } });
    try { W.dirty(f, { name: 'k.write', produce: () => { throw err(); }, debounceMs: 0, urgent: true }); await W.durable(f, { timeoutMs: 3000 }); return W.whyNotDurable(f); } finally { try { W.stop(); } catch { } }
  };
  const refusalOf = async (ans) => {
    const w = await world(); await w.hm.persisted();
    w.hm._storeWriter = { dirty: () => { }, durable: async () => false, whyNotDurable: () => ans, flushSync: () => ({ written: [], left: [] }) };
    const h = w.hm._state.hosts[0];
    try { await w.hm._landedOrUndo(h, { hostKeys: h.hostKeys }, 'pinned'); return null; } catch (e) { return String(e && e.message); }
  };
  const SWr = require(path.join(REPO, 'src/store-writer.js'));
  const codedErr = () => Object.assign(new Error(MSG), { code: 'EIO' }), plainErr = () => new Error(MSG);
  const coded = await refusalOf(await answerOf(SWr, codedErr)), plain = await refusalOf(await answerOf(SWr, plainErr));
  ok(!!coded && /hosts\.json is not on disk \(EIO\)/.test(coded) && !coded.includes(MSG) && !!plain && plain.includes(MSG),
    'the host-key pin\'s refusal: a CODED failure shows its code (EIO) and not the message; a failure with NO code shows the message (as the release did)', { coded, plain });
  const SWold = compileAt('src/store-writer.js', [['const forPersonOf = (e) => { if (e && e.code) return {}; const m', 'const forPersonOf = (e) => { const m']]);
  const codedR = await refusalOf(await answerOf(SWold, codedErr));
  ok(!!codedR && codedR.includes(MSG), 'RED (96eacbdb4\'s form, in a copy: the field set for a coded failure too): the coded failure\'s message is shown at the door — wider than the release', codedR);
}

report();
