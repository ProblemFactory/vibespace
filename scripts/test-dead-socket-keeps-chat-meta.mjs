#!/usr/bin/env node
// A CONVERSATION THE PRODUCT CAN RESUME IS NEVER FORGOTTEN BY A BOOT (lane dead-socket-keeps-chat-meta — the owner's
// 2026-10-30 incident: a local antigravity chat whose CLI died at 01:58 had a dead dtach socket at the 05:00 boot, and
// boot-restore's retireDeadSocket DELETED its meta — its window, sidebar row, name, folder and account link were gone though
// the conversation, resumable, was intact in the account's store). In-process, fast; every fixture synthetic:
//   §1 THE HOOK — every chat harness's descriptor answers the resumable id (store.resumeIdOf: claude's session uuid, codex's
//      thread, agy's conversation uuid, an ACP session); a store-less harness (shell) has none; a backend no harness answers
//      for keeps its generic id (it cannot be asked — never deleted on a guess)
//   §2 THE DEAD SOCKET — the REAL boot-restore over a scratch data dir (fake fuser / pgrep: every socket dead): the incident's
//      shape (a local agy chat with its account, name, folder) and a claude chat are kept STOPPED (<sock>.json.stopped:
//      status, stoppedAt, stopReason 'dead-socket-at-boot', every field kept); a shell and an id-less session are deleted; a
//      codex thread whose rollout is gone is deleted once its harness answered; a remote one is an orphan as before; the boot
//      trace's facts line says «4 stopped (kept: cw-…), 2 deleted (nothing to resume: cw-…)»
//   §3 THE READ-BACK — the kept metas are /api/sessions rows (stoppedSessions): stopped, why, name, folder, mode, account; the
//      NEXT boot reads them back from disk (a 2.369.365 copy with no reason too); a live session of the conversation
//      consumes its copy; a newer stop of a conversation supersedes the older copy
//   §4 THE RE-PROBE takes the same road — a socket the boot could not ask, settled dead by the re-probe, is kept the same way
//   §5 THE MERGE (routes/sessions mergeKeptStopped, PURE): a harness's own stopped row takes why / when / name / account; a
//      live row is untouched; a conversation no harness lists gets the meta's own row
//   §6 ANTIGRAVITY'S STORE.DISCOVER — each account root's index (conversation_summaries.db, synthetic): one row per top-level
//      conversation with its title, last-written time, folder and ACCOUNT; a sub-agent's row is no conversation; a running
//      one is live; the index read by a child ≤ once per root per CHECK_MS and again when it changed; never its preview
//   §7 THE DOORS (client): the sentence in zh + ja; the card, the resume bar, the tile and the resume-all offer say it; a
//      resume nobody gave an account goes to the account its row names
//   §8 THE BORROWED ID (r2) — a pending fork's copy never supersedes, nor is consumed through, its parent's (on ONE boot)
//   §9 THE HELD ACCOUNT (r2) — a resume that states no account goes to its row's, server-side, from every door (B-a5a4: a
//      kept agy meta naming none ran on the machine's own login — resumed there)
//   §10 B-a5a4 (the r2 reviewer's nine follow-ups): a deleted account on an account-bound harness refused; the seam before
//      the first sweep; ONE refusal sentence; a pending fork's copy swept by the next boot; item (2) (its remainder, 2.369.412):
//      a resume that RAN — its turn ended WELL — consumes its copy at once (a failed resume's error result keeps it: r1 lost it)
//   §11 B-a5a4 follow-up: ONE precedence for «which account holds it» (the page's merge rule, on a copy); the refusal names
//      that account; the Resume switch offers no account the server refuses; the rescue reads the server's message; the
//      deleted-account refusal DRIVEN through the real create (the error arrives, nothing spawns); the seam's wiring
// RED on 43d0f8d2d (2.369.364) and on d5b99bade (the 2.369.365 cut): every section by name (no hook, no reason, no
// read-back, no facts line, no agy discover, no words). No count is pinned here — the suite prints its own.
//   §12 (主开发 r6507 / r6510) THE RE-ATTACH LADDER's END — boot-restore's two run-time parts: the rungs through the hub's starter
//      (both must answer; RED: ownedP's answer alone reads a silent fuser as nobody), and the STOPPED record kept with its own reason
//      «process-gone», NOTHING removed (the socket inode for inode, the live record) and nothing started; no delivery resumes it
//      (RED: the boot's reason would); a shell keeps nothing; the NEXT hub start takes the boot's own dead-socket road as before
//   §14 (主开发 r16662, r16668) «NO TRANSCRIPT» COUNTS ONLY WHERE THE TRANSCRIPTS' FOLDER WAS READ — not there (a home not mounted yet), empty,
//      past the look's bound, gone or come between the look and the question, or not where this hub's agents write (each one's own variable; one that names the usual home changes nothing): every copy stays (RED:
//      the folder not asked — a start takes them all, the ones that have a transcript too; each of the two looks left out); a later start
//      asks again, once, one at a time, and a conversation that never spoke leaves the list then (RED: ended records alone asked — its row
//      stood for good), begun when its first list is whole, a paired machine's record never; the re-attach ladder's end by the same road, and a record
//      kept anew meanwhile is not that answer's to take. A wait of this suite that ran out says so on its own line (scripts/lib/timed-out.mjs)
//   §15 (row B-89ee) WHAT A RUN FOUND DEAD AT THE START STILL OWED ITS CONVERSATION — the account, the model, the effort, the mode, the name picked for it land then, as those of a run that ends do
//      (RED: the release's retire saves none and says nothing); never on another conversation; where a paired machine's window may come back, only what is surely its own; a record that stands says that they landed once the list is on disk
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { scratchDir, scratchHome, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { markTimedOut } from './lib/timed-out.mjs';
import { NONE_BODY } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : J(extra)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const section = async (title, fn) => { console.log('— ' + title); try { await fn(); } catch (e) { ok(false, title + ' — threw', e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e)); } };
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
// THE PRODUCT REMOVES A KEPT COPY OFF THE LOOP (src/server/boot-restore.js: unlinkKept's fs.unlink, the fork sweep's fs.promises.unlink —
// neither awaited by the list it answers), so «the copy goes» is a bounded poll on THAT file's absence, never a fixed wait (主开发 r8755:
// §10 (9) red in a 1207-row gate's UTC zone, its rows and its sentence right, the fork's file still there 30 ms on; green alone)
const goneWithin = async (f, ms = 5000) => { const until = Date.now() + ms; while (fs.existsSync(f) && Date.now() < until) await tick(20); return !fs.existsSync(f) || ranOut(ms, `${path.basename(f)} goes`); };
/** a wait of this suite whose bound ran out SAYS SO (scripts/lib/timed-out.mjs), past quiet() too, which gathers the product's own lines: a disk that stands still is no verdict on the product. → false, what the wait read last */
const ranOut = (ms, what) => markTimedOut(false, ms, what, { say: REAL.log });
/** server.js's turn-end entry (`const noteTurnEnd = …` at its top level) as a function over STAND-INS: its own source, cut out by
 *  acorn and run in a scope where the pool engine, the delivery ladder, the consume and console are recorders, and any other
 *  name it reaches is a recorder too (another unit may add a step: the law still reads). → ({consume, deliverThrows}) → {calls,
 *  warns, threw, S, M} | null (no such declaration) */
function serverTopOf(src) {
  try { return require('acorn').parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true }).body; } catch { return null; }
}
function turnEndEntryOf(src) {
  const body = serverTopOf(src);
  if (!body) return null;
  const inits = [];
  for (const n of body) if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id && d.id.name === 'noteTurnEnd' && d.init) inits.push(d.init);
  return inits.length === 1 ? entryRunner(src.slice(inits[0].start, inits[0].end)) : null;   // declared ONCE at the top level, or no law to read
}
/** the runner over an entry's TEXT (server.js's own, or a planted one — the law's red control) */
function entryRunner(text) {
  return ({ consume = () => Promise.resolve(null), deliverThrows = false } = {}) => {
    const calls = [], warns = [], S = { id: 'turn-end-stand-in' }, M = { type: 'result', subtype: 'success' };
    const stubs = {
      noteTurnEndEngine: (...a) => { calls.push(['engine', ...a]); },
      deliver: { noteTurnEnd: (...a) => { calls.push(['deliver', ...a]); if (deliverThrows) throw new Error('deliver down'); } },
      consumeKeptOf: (...a) => { calls.push(['consume', ...a]); const r = consume(); if (r && typeof r.catch === 'function') r.catch(() => { }); return r; },   // handled here first: an entry that dropped its own .catch fails by name, never as an unhandled rejection
      console: { warn: (...a) => { warns.push(a.map(String).join(' ')); }, log() { }, error() { } },
    };
    const scope = new Proxy(stubs, { has: (t, k) => typeof k === 'string' && (k in t || !(k in globalThis)), get: (t, k) => (typeof k !== 'string' ? undefined : k in t ? t[k] : (...a) => { calls.push(['other:' + k, ...a]); }) });
    const fn = new Function('scope', 'with (scope) { return (' + text + '); }')(scope);
    let threw = null;
    try { fn(S, M); } catch (e) { threw = e; }
    return { calls, warns, threw, S, M };
  };
}
const REAL = { log: console.log, warn: console.warn };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const UUID = (n) => `a9e10000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const CID = (n) => `c0ffee0${n}-0000-4000-8000-000000000000`;
const HOME = scratchHome('dsk-home', fs);
process.env.HOME = HOME; // before the transcript worker exists: it inherits the env it is born with
for (const k of ['CODEX_HOME', 'CLAUDE_CONFIG_DIR']) delete process.env[k];   // whoever runs this suite may keep an agent's files elsewhere: here they are under HOME (r16668)
const BRm = require(path.join(REPO, 'src/server/boot-restore.js'));
const HARN = require(path.join(REPO, 'src/harnesses'));
const SS = require(path.join(REPO, 'src/session-store.js'));

/** A scratch data dir + fake fuser / pgrep (`body` = their shell line) first on PATH. */
function world(tag, body = NONE_BODY) {
  const d = scratchDir('dsk-' + tag);
  const bin = path.join(d, 'bin'); fs.mkdirSync(bin, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  const W = { d, bin, SOCK: path.join(d, 'sockets'), META: path.join(d, 'meta'), BUF: path.join(d, 'buffers') };
  for (const x of [W.SOCK, W.META, W.BUF]) fs.mkdirSync(x, { recursive: true });
  W.add = (n, meta) => { const sock = `cw-${n}-${1793300000000 + n}`; fs.writeFileSync(path.join(W.SOCK, sock), ''); fs.writeFileSync(path.join(W.META, sock + '.json'), J({ webuiSessionId: 'sess-' + sock.slice(3), createdAt: 1793300000000, ...meta })); return sock; };
  W.json = (f) => { try { return JSON.parse(fs.readFileSync(path.join(W.META, f), 'utf8')); } catch { return null; } };
  return W;
}
function api(W, { notes = [], active = new Map(), BRx = BRm, more = {} } = {}) {   // BRx: a boot-restore copy (a section's red); more: what a section hands create besides
  const meta = (s) => { try { return JSON.parse(fs.readFileSync(path.join(W.META, s + '.json'), 'utf8')); } catch { return {}; } };
  return BRx.create({ rootDir: W.d, PORT: 0, BUFFERS_DIR: W.BUF, META_DIR: W.META, SOCKETS_DIR: W.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: () => {}, setupSessionPty: () => {},
    readSessionMeta: meta, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(W.META, s + '.json'), J(m)), deleteSessionMeta: (s) => { try { fs.unlinkSync(path.join(W.META, s + '.json')); } catch {} },
    broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: (l) => notes.push(l), ...more });
}
const quiet = async (fn) => { const lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { await fn(); } finally { console.log = REAL.log; console.warn = REAL.warn; } return lines; };
const withPath = async (W, fn) => { const p0 = process.env.PATH; process.env.PATH = W.bin + ':' + p0; try { return await fn(); } finally { process.env.PATH = p0; } };
/** the store writer holds nothing more of this world's records: a copy whose «no» came while it was being written is taken away again by then (r16653) */
const landed = async (W, ms = 10000) => { const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), owes = () => SW.stats().some((r) => String(r.file).startsWith(W.META + path.sep)); for (const t0 = Date.now(); owes() && Date.now() - t0 < ms;) await tick(5); return !owes() || ranOut(ms, 'the store writer holds nothing more of this world'); };
/** a conversation that SPOKE has its transcript: a later start asks for it (§14), and takes the copy of one that never did */
const spokeToCodex = (id, cwd) => { const d = path.join(HOME, '.codex', 'sessions', '2026', '12', '19'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `rollout-2026-12-19T00-00-00-${id}.jsonl`), J({ timestamp: '2026-12-19T00:00:00.000Z', type: 'session_meta', payload: { id, cwd } }) + '\n'); };
const spoke = (id, cwd) => { const d = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir(cwd)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, id + '.jsonl'), J({ type: 'user', sessionId: id, cwd, timestamp: '2026-10-30T09:00:00.000Z', message: { role: 'user', content: 'hello' } }) + '\n'); };
const AGY_META = { name: 'Kiln notes', cwd: '/srv/u/kiln-study', backend: 'antigravity', mode: 'chat', backendSessionId: UUID(1), accountId: 'agy-e0e0e0e0e0e0', taskIds: ['T-9'], effort: 'high' };

await section('§1 THE HOOK — the resumable id is each harness\'s own answer (store.resumeIdOf), never one generic rule', async () => {
  const rows = HARN.list().filter((h) => HARN.isBuiltin ? HARN.isBuiltin(h.id) : true);
  const chat = rows.filter((h) => h.kind === 'chat'), noStore = rows.filter((h) => !h.store);
  ok(chat.length >= 4 && verdictOf(chat.every((h) => typeof h.store?.resumeIdOf === 'function')), `§1 every chat harness declares store.resumeIdOf (${chat.map((h) => h.id).join(', ')})`, chat.map((h) => [h.id, typeof h.store?.resumeIdOf]));
  ok(noStore.length >= 1 && verdictOf(noStore.every((h) => h.kind !== 'chat')), `§1 a harness with NO store has nothing to resume — proven by its row (${noStore.map((h) => h.id).join(', ')}: store null, terminal only)`);
  const of = (backend, m) => BRm.resumeIdOf({ backend, ...m });
  ok(of('claude', { claudeSessionId: CID(1), backendSessionId: CID(2) }) === CID(1) && of('claude', { backendSessionId: CID(2) }) === CID(2), '§1 claude: its session uuid (claudeSessionId — spawn.conversationIdField), else the generic twin');
  ok(of('codex', { backendSessionId: 'thr-1', claudeSessionId: 'x' }) === 'thr-1', '§1 codex: the thread id (never a claude field)');
  ok(of('antigravity', { backendSessionId: UUID(1) }) === UUID(1) && of('antigravity', { backendSessionId: 'not-a-uuid' }) === null, '§1 antigravity: the conversation uuid `--conversation` takes — anything else is no id');
  ok(of('opencode', { backendSessionId: 'ses_abc' }) === 'ses_abc', '§1 an ACP harness (opencode): the session the wrapper loads');
  ok(of('shell', { backendSessionId: 'x' }) === null && of('claude', {}) === null, '§1 a shell, and a session that never learned its id: nothing to resume');
  ok(of('plugin-x', { backendSessionId: 'p-1' }) === 'p-1', '§1 a backend no registered harness answers for keeps its generic id — it cannot be asked, so it is never deleted on a guess');
});

let W2 = null, socks = {};
await section('§2 THE DEAD SOCKET — a local session that names a conversation is kept STOPPED, with everything it had', async () => {
  const W = W2 = world('boot');
  const pdir = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir('/srv/u/ledger')); fs.mkdirSync(pdir, { recursive: true });
  fs.mkdirSync(path.join(HOME, '.codex', 'sessions', '2026'), { recursive: true });   // r16668: «no rollout» counts only where Codex's folder was read
  fs.writeFileSync(path.join(pdir, CID(1) + '.jsonl'), J({ type: 'user', sessionId: CID(1), cwd: '/srv/u/ledger', timestamp: '2026-10-30T09:00:00.000Z', message: { role: 'user', content: 'hello' } }) + '\n');
  socks = {
    labChat: W.add(1, { ...AGY_META, permissionMode: 'plan', startedByKey: true, savedAtStart: { id: UUID(1), permission: 'plan', effort: '', account: '' } }),
    ledgerChat: W.add(2, { name: 'Ledger', cwd: '/srv/u/ledger', backend: 'claude', mode: 'chat', claudeSessionId: CID(1), accountId: 'acct-x' }),
    goneThread: W.add(3, { name: 'Gone thread', cwd: '/srv/u/x', backend: 'codex', mode: 'chat', backendSessionId: 'thr-gone-1' }),
    plainTerm: W.add(4, { name: 'shell', cwd: '/srv/u', backend: 'shell', mode: 'terminal' }),
    noIdChat: W.add(5, { name: 'never spoke', cwd: '/srv/u', backend: 'claude', mode: 'chat' }),
    remoteChat: W.add(6, { name: 'remote one', cwd: '/srv/r', backend: 'claude', mode: 'chat', claudeSessionId: CID(6), host: 'h-1' }),
    acpChat: W.add(7, { name: 'ACP one', cwd: '/srv/a', backend: 'opencode', mode: 'chat', backendSessionId: 'ses_7' }),
  };
  const notes = [];
  const A = api(W, { notes });
  const lines = await withPath(W, () => quiet(async () => { await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); await landed(W); }));
  W2.api = A; W2.notes = notes;
  const k = W.json(socks.labChat + '.json.stopped');
  ok(gateOf(k) && k.status === 'stopped' && k.stopReason === 'dead-socket-at-boot' && typeof k.stoppedAt === 'number' && !fs.existsSync(path.join(W.META, socks.labChat + '.json')),
    '§2 THE INCIDENT\'S SHAPE: a local antigravity chat whose socket died is kept STOPPED — status, stoppedAt, stopReason «dead-socket-at-boot» (2.369.364: deleted; .365: kept, no status / reason)', k);
  ok(gateOf(k) && k.name === AGY_META.name && k.cwd === AGY_META.cwd && k.accountId === AGY_META.accountId && k.backendSessionId === UUID(1) && J(k.taskIds) === J(['T-9']) && k.effort === 'high' && k.mode === 'chat',
    '§2 …with its name, folder, ACCOUNT, conversation, groups and effort — kept for the resume (no harness locate deletes it: agy\'s store names no file)', k);
  // 主开发 r16359: …and what a restart of that very run reads (its mode, who started it, what was saved as it began), by the restart's own reader; the control: a record that never held them says nothing
  const ranWith = (m) => require(path.join(REPO, 'src/resume-continuity.js')).keptRunValues(m, { id: m && m.webuiSessionId, at: m && m.createdAt }), ran = ranWith(k), bare = ranWith(W.json(socks.ledgerChat + '.json.stopped'));
  ok(gateOf(ran.run) && ran.run.permission === 'plan' && ran.run.byKey === true && ran.run.saved.permission === 'plan' && ran.run.saved.id === UUID(1) && bare.run === null, '§2 …the boot\'s copy says what the run ran with: its mode, that a key started it, what was saved as it began', { ran, bare });
  const c = W.json(socks.ledgerChat + '.json.stopped');
  ok(gateOf(c) && c.status === 'stopped' && c.stopReason === 'dead-socket-at-boot' && c.claudeSessionId === CID(1), '§2 a claude chat whose transcript exists: kept the same way', c);
  ok(W.json(socks.acpChat + '.json.stopped')?.stopReason === 'dead-socket-at-boot', '§2 an ACP agent\'s session (opencode) too — its store has no file to locate, and «cannot tell» never deletes (2.369.365\'s settle read locate\'s null as «no transcript» and deleted this one and the agy one seconds after the boot kept them)');
  ok(!W.json(socks.goneThread + '.json.stopped') && !W.json(socks.goneThread + '.json'), '§2 a codex thread whose rollout is gone: kept first, deleted once its harness answered «no transcript» (off the loop — .365\'s settle, asked with the hook\'s id)');
  ok(verdictOf([socks.plainTerm, socks.noIdChat].every((s) => !W.json(s + '.json') && !W.json(s + '.json.stopped'))), '§2 a shell and a session that never learned its id — NOTHING to resume — are deleted as before');
  ok(gateOf(W.json(socks.remoteChat + '.json.orphan')) && !W.json(socks.remoteChat + '.json.stopped'), '§2 a remote session is still an orphan for the re-adopt (B-1525, unchanged)');
  const fact = notes.find((l) => /^dead sockets: /.test(l)) || '';
  const keptNamed = (fact.match(/kept: ([^)]*)\)/) || [])[1] || '', delNamed = (fact.match(/nothing to resume: ([^)]*)\)/) || [])[1] || '';
  ok(gateOf(/^dead sockets: 3 stopped \(kept: cw-[^)]*\), 3 deleted \(nothing to resume: cw-[^)]*\)$/.test(fact)) && J(keptNamed.split(', ').sort()) === J([socks.labChat, socks.ledgerChat, socks.acpChat].sort()) && verdictOf([socks.plainTerm, socks.noIdChat, socks.goneThread].every((s) => delNamed.includes(s))),
    `§2 THE FACTS LINE (the boot trace's notes, ⚙ Diagnostics), said once the kept copies were looked for — the codex thread its harness answered «no transcript» for is said DELETED, never kept (r2): «${fact}»`, notes);
  ok(verdictOf(lines.some((l) => l.includes(`↳ local session meta kept as stopped (antigravity ${UUID(1).slice(0, 8)}…`))), '§2 the journal says which meta was kept');
});

await section('§3 THE READ-BACK — the kept metas are /api/sessions rows, and the NEXT boot reads them back', async () => {
  const W = W2;
  const rows = await W.api.stoppedSessions();
  const r = rows.find((x) => x.backendSessionId === UUID(1));
  ok(gateOf(r) && r.backend === 'antigravity' && r.sessionId === UUID(1) && r.status === 'stopped' && r.stopReason === 'dead-socket-at-boot' && r.name === AGY_META.name && r.cwd === AGY_META.cwd && r.mode === 'chat' && r.accountId === AGY_META.accountId && typeof r.stoppedAt === 'number' && r.kept === socks.labChat,
    '§3 the incident\'s session is a STOPPED row with why, when, its name, folder, mode and account (the sidebar\'s card, the window\'s history, the resume-all offer read it)', r);
  ok(rows.length === 3 && gateOf(rows.some((x) => x.backendSessionId === CID(1) && x.backend === 'claude')) && verdictOf(rows.some((x) => x.backendSessionId === 'ses_7')), '§3 …and the claude and ACP ones; the codex one its harness deleted is not listed', rows.map((x) => x.backend + ':' + x.backendSessionId));
  const B = api(W);
  const rows2 = await B.stoppedSessions();
  ok(rows2.length === 3 && J(rows2.map((x) => x.backendSessionId).sort()) === J(rows.map((x) => x.backendSessionId).sort()) && rows2.find((x) => x.backendSessionId === UUID(1))?.accountId === AGY_META.accountId,
    '§3 THE NEXT BOOT reads them back from disk (a fresh boot-restore over the same data dir, no socket at all)', rows2);
  // the manager design's piece 4: the resume verb judges ONE ended conversation by its kept record (the instance's own keptRecordOf)
  const kr = await W.api.keptRecordOf('claude:' + CID(1)), ka = await W.api.keptRecordOf('antigravity:' + UUID(1)), kn = await W.api.keptRecordOf('claude:nobody');
  ok(gateOf(kr) && kr.sockFile === socks.ledgerChat && kr.id === CID(1) && gateOf(kr.meta) && kr.meta.cwd === '/srv/u/ledger' && gateOf(ka) && ka.sockFile === socks.labChat && kn === null,
    '§3 piece 4: ONE conversation\'s kept record by its key — {sockFile, meta, id} for the claude and the antigravity ones, null for none', { kr: kr && kr.sockFile, ka: ka && ka.sockFile, kn });
  const kb = await B.keptRecordOf('claude:' + CID(1));
  const RLs = require(path.join(REPO, 'src/server/resume-line.js'));
  const F = RLs.keptFacts(kb, null);
  ok(gateOf(kb) && kb.sockFile === socks.ledgerChat && F.kept === true && F.mode === 'chat' && F.goal === 'unknown' && F.cwd === '/srv/u/ledger' && RLs.sidecarNameOf(kb) !== null,
    '§3 piece 4: the NEXT boot reads it back (its kept copies loaded first); its facts — kept, chat, its folder, the goal UNKNOWN with no wrapper sidecar here (never «none»)', { kb: kb && kb.sockFile, F });
  const old = 'cw-7-1793000000007'; spoke(CID(7), '/srv/u/old'); spokeToCodex('thr-8', '/srv/u/x');
  fs.writeFileSync(path.join(W.META, old + '.json.stopped'), J({ backend: 'claude', claudeSessionId: CID(7), name: 'Kept by .365', cwd: '/srv/u/old', mode: 'chat', stoppedAt: 1793000000000 }));
  const rows3 = await api(W).stoppedSessions();
  const o = rows3.find((x) => x.backendSessionId === CID(7));
  ok(gateOf(o) && o.status === 'stopped' && o.stopReason === 'dead-socket-at-boot' && o.name === 'Kept by .365', '§3 a copy 2.369.365 kept (stoppedAt, no status, no reason) reads back the same — its only producer was a dead socket', o);
  const active = new Map([['sess-live', { backend: 'antigravity', backendSessionId: UUID(1), name: 'Kiln notes' }]]);
  const rows4 = await api(W, { active }).stoppedSessions();
  const gone4 = await goneWithin(path.join(W.META, socks.labChat + '.json.stopped'));
  ok(!rows4.some((x) => x.backendSessionId === UUID(1)) && gone4, '§3 a conversation a live session runs again CONSUMES its copy (the resume took it — the row is the live one now)', { rows: rows4.map((x) => x.backendSessionId), copyGone: gone4 });
  const a = 'cw-8-1793000000008', b = 'cw-9-1793000000009';
  fs.writeFileSync(path.join(W.META, a + '.json.stopped'), J({ backend: 'codex', backendSessionId: 'thr-8', name: 'older', stoppedAt: 1000 }));
  fs.writeFileSync(path.join(W.META, b + '.json.stopped'), J({ backend: 'codex', backendSessionId: 'thr-8', name: 'newer', stoppedAt: 2000 }));
  const rows5 = await api(W).stoppedSessions();
  const goneA = await goneWithin(path.join(W.META, a + '.json.stopped'));
  ok(rows5.filter((x) => x.backendSessionId === 'thr-8').length === 1 && rows5.find((x) => x.backendSessionId === 'thr-8').name === 'newer' && goneA,
    '§3 two stops of one conversation: the newer copy is the row, the older one goes', { rows: rows5.filter((x) => x.backendSessionId === 'thr-8'), olderGone: goneA });
});

await section('§4 THE RE-PROBE takes the same road — a socket the boot could not ask, settled dead later, is kept STOPPED', async () => {
  const W = world('reprobe');
  const flag = path.join(W.d, 'dead-now');
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(W.bin, b), `#!/bin/sh\nif [ -f "${flag}" ]; then\n${NONE_BODY}\nfi\nexec sleep 3\n`, { mode: 0o755 });
  const sock = W.add(1, { ...AGY_META, backendSessionId: UUID(4), name: 'Asked later' });
  const notes = [], active = new Map();
  const A = api(W, { notes, active });
  const cap0 = process.env.VIBESPACE_PROBE_CAP_MS; process.env.VIBESPACE_PROBE_CAP_MS = '400';
  try {
    await withPath(W, () => quiet(async () => { await A.probeSockets(); A.restoreSessions(); }));
    const pend = A.probePending();
    ok(gateOf(pend.has(sock)) && active.size === 1, '§4 the boot had no answer for it: adopted ALIVE, probe-pending (B-92a4 — a non-answer is never a kill)', [...pend.keys()]);
    fs.writeFileSync(flag, '');
    await withPath(W, () => quiet(async () => { await A.reprobePending(); await A.stoppedSettled(); }));
    const k = W.json(sock + '.json.stopped');
    ok(gateOf(k) && k.status === 'stopped' && k.stopReason === 'dead-socket-at-boot' && k.name === 'Asked later' && k.accountId === AGY_META.accountId && active.size === 0,
      '§4 the re-probe settles it dead: retireDeadSocket\'s ONE road — kept STOPPED with its materials, the adopted session gone', k);
    ok(verdictOf(notes.some((l) => l === `dead sockets (re-probe 1): 1 stopped (kept: ${sock}), 0 deleted`)), '§4 the re-probe\'s facts line says what it kept', notes.filter((l) => /dead sockets/.test(l)));
    ok(verdictOf((await A.stoppedSessions()).some((x) => x.backendSessionId === UUID(4))), '§4 …and it is read back as a stopped row');
  } finally { if (cap0 === undefined) delete process.env.VIBESPACE_PROBE_CAP_MS; else process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
});

await section('§4b THE DATA DRIVE HANGS (主开发 r18896) — the late retire of a paired machine\'s run is not begun and nobody waits; it is asked on until the drive answers', async () => {
  const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), own = SW.longestOutMs, BR = 'src/server/boot-restore.js', LAST = 120000, cap0 = process.env.VIBESPACE_PROBE_CAP_MS;
  // four worlds side by side, one storage: `reads` = the dead run's own file does not answer either
  const M4 = mutantCopies('dsk-drive-hangs', REPO), S4 = read(BR), bin = world('reprobe-hangs-bin'), flag = path.join(bin.d, 'dead-now'), readOwn = fs.promises.readFile, mine = new Set(); let lift = () => { }; const hung = new Promise((r) => { lift = r; });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin.bin, b), `#!/bin/sh\nif [ -f "${flag}" ]; then\n${NONE_BODY}\nfi\nexec sleep 3\n`, { mode: 0o755 });
  const make = (tag, BRx = BRm, { reads = false } = {}) => {
    const W = world('reprobe-hangs-' + tag), notes = [], active = new Map(), A = api(W, { notes, active, BRx, more: { deadFactsBoundMs: 60 } });
    const far = W.add(1, { name: 'There', cwd: '/srv/r', backend: 'claude', mode: 'chat', claudeSessionId: CID(5), host: 'h-1' }), here = reads ? null : W.add(2, { ...AGY_META, backendSessionId: UUID(5), name: 'Here' });
    if (reads) mine.add(path.join(W.BUF, W.json(far + '.json').webuiSessionId + '.json'));
    const look = () => ({ far: ['.json', '.json.orphan'].filter((x) => W.json(far + x)).join(), asked: A.probePending().has(far), here: here ? ['.json', '.json.stopped'].filter((x) => W.json(here + x)).join() : '', active: active.size });
    return { tag, d: W.d, A, look, out: {}, lines: () => notes.filter((l) => /^re-probe \d/.test(l)).map((l) => l.split(':')[0]), gaveUp: () => notes.filter((l) => /gave up/.test(l)).length };
  };
  const worlds = { g: make('now'), r: make('red', M4.load(BR, anchored(S4, '&& !dm.orphanedAt && driveHangs()) {', '&& !dm.orphanedAt && false) {', 'the drive not asked'), 'drive-not-asked')), rw: make('reads', BRm, { reads: true }), rr: make('reads-red', M4.load(BR, anchored(S4, 'if (f === null) { factsCut = true; p.cut = true; p.held = driveHangs();', 'if (f === null) { factsCut = true; p.cut = true;', 'a cut read is not held'), 'cut-read-not-held'), { reads: true }), hs: make('hold-stays', M4.load(BR, anchored(S4, '    p.held = false;   // this ask says anew', '    // this ask says anew', 'the last hold stays'), 'hold-stays')) };
  const each = (fn) => withPath(bin, () => quiet(() => Promise.all(Object.values(worlds).map(fn)))), pass = async (w) => { await w.A.reprobePending(); await w.A.stoppedSettled(); };
  /** passes side by side → how often each of these worlds armed the ladder's longest wait (a red's own copy is told by its file in the call) */
  const armedAll = async (ws) => { const n = ws.map(() => 0), st = globalThis.setTimeout; globalThis.setTimeout = (fn, ms, ...a) => { if (ms === LAST) { const at = new Error().stack, i = ws.length < 2 ? 0 : ws.findIndex((w) => (w.tag === 'now' ? !/dsk-drive-hangs/.test(at) : at.includes(w.tag))); n[i]++; } return st(fn, ms, ...a); }; try { await withPath(bin, () => quiet(() => Promise.all(ws.map(pass)))); } finally { globalThis.setTimeout = st; } return n; };
  const armed = async (w) => (await armedAll([w]))[0];
  const askedOf = new Set(); let passes = null; process.env.VIBESPACE_PROBE_CAP_MS = '400';
  try {
    await each(async (w) => { await w.A.probeSockets(); w.A.restoreSessions(); });
    fs.promises.readFile = (f, ...a) => (mine.has(path.resolve(String(f))) ? hung.then(() => readOwn.call(fs.promises, f, ...a)) : readOwn.call(fs.promises, f, ...a));
    fs.writeFileSync(flag, ''); SW.longestOutMs = (under) => { askedOf.add(under); return 1000; };
    await each(async (w) => { await pass(w); w.out.held = w.look(); for (let i = 0; i < 4; i++) await pass(w); });   // the ladder's five tries
    for (const w of Object.values(worlds)) { const n = await armed(w); w.out.on = { ...w.look(), armed: n }; }
    passes = worlds.g.lines(); SW.longestOutMs = () => 999;   // the write has ended…
    worlds.rw.out.ends = { armed: await armed(worlds.rw), gaveUp: worlds.rw.gaveUp(), again: await armed(worlds.rw), said: worlds.rw.gaveUp() };   // …and the run's own file does not answer still: the ladder ends here, said once
    fs.unlinkSync(flag); const [n1, n2] = await armedAll([worlds.g, worlds.hs]); worlds.g.out.silent = { armed: n1, gaveUp: worlds.g.gaveUp() }; worlds.hs.out.silent = { armed: n2, gaveUp: worlds.hs.gaveUp() }; fs.writeFileSync(flag, '');   // …or the probe itself has no answer: no word of the drive
    lift(); for (const w of Object.values(worlds)) { const n = await armed(w); w.out.back = { ...w.look(), armed: n }; w.out.gaveUp = w.gaveUp(); }
  } finally { SW.longestOutMs = own; fs.promises.readFile = readOwn; lift(); if (cap0 === undefined) delete process.env.VIBESPACE_PROBE_CAP_MS; else process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
  const [g, r, rw, rr, hs] = Object.values(worlds).map((w) => w.out);
  const HELD = { far: '.json', asked: true, here: '.json.stopped', active: 1 }, WANT = { held: HELD, on: { ...HELD, armed: 1 }, back: { far: '.json.orphan', asked: false, here: '.json.stopped', active: 0, armed: 0 }, gaveUp: 0 };
  const { silent, ...g0 } = g, { ends, ...rw0 } = rw;
  ok(J(g0) === J({ ...WANT, gaveUp: 1 }), '§4b a write has had no answer for a second: the paired machine\'s run stays as it is and is asked on, past the last try; one of this computer is retired all the same; and once the drive answers it is kept for its machine as ever', g);
  ok(J([...askedOf].sort()) === J(Object.values(worlds).filter((w) => !/red$/.test(w.tag)).map((w) => w.d).sort()), '§4b …and the writer is asked of the data folder alone: a file in a storage\'s own folder says nothing of it', [...askedOf]);
  ok(J(passes) === J(['re-probe 1/5', 're-probe 2/5', 're-probe 3/5', 're-probe 4/5', 're-probe 5/5', 're-probe 6, past its 5 tries']), '§4b a look past the last try is counted as that in the journal, never as the sixth of five', passes);
  ok(r.held.far === '.json.orphan' && !r.held.asked, '§4b RED CONTROL (the writer not asked): its record is written and renamed in place while the drive hangs', r);
  const RD = { ...HELD, here: '' };
  ok(J(silent) === J({ armed: 0, gaveUp: 1 }) && J(hs.silent) === J({ armed: 1, gaveUp: 0 }), '§4b the write has ended and the probe itself has no answer: the ladder ends as ever, and says so; RED (the last hold stays): it is asked for ever, though nothing hangs', { silent, red: hs.silent });
  ok(J(ends) === J({ armed: 0, gaveUp: 1, again: 0, said: 1 }), '§4b the write has ended and the run\'s own file does not answer still: the ladder ends there, behind its last try, and says so once', ends);
  ok(J(rw0) === J({ held: RD, on: { ...RD, armed: 1 }, back: { ...WANT.back, here: '' }, gaveUp: 1 }), '§4b the drive answers no read either, so nothing is known of how the run ended: asked on as long as that lasts, then kept for its machine', rw);
  ok(rr.on.armed === 0 && rr.gaveUp === 1, '§4b RED CONTROL (a read that was cut is given up): after the last try nobody asks again, though the drive comes back', rr);
});

await section('§5 THE MERGE — routes/sessions mergeKeptStopped (PURE): the kept meta over a harness\'s own rows', async () => {
  const { mergeKeptStopped } = require(path.join(REPO, 'src/routes/sessions.js'));
  const kept = []; // one push per row (a literal array of backend-keyed rows reads as a harness table to test-harness-add-census)
  kept.push({ backend: 'claude', sessionId: CID(1), backendSessionId: CID(1), status: 'stopped', stopReason: 'dead-socket-at-boot', stoppedAt: 5, name: 'Ledger', cwd: '/srv/u/ledger', mode: 'chat', accountId: 'acct-x', kept: 'cw-2-x' });
  kept.push({ backend: 'codex', sessionId: 'thr-l', backendSessionId: 'thr-l', status: 'stopped', stopReason: 'dead-socket-at-boot', stoppedAt: 6, name: 'kept name', accountId: 'acct-c', kept: 'cw-3-x' });
  kept.push({ backend: 'opencode', sessionId: 'ses_1', backendSessionId: 'ses_1', status: 'stopped', stopReason: 'dead-socket-at-boot', stoppedAt: 7, name: 'ACP one', cwd: '/srv/a', mode: 'chat', accountId: null, kept: 'cw-4-x' });
  const rows = [];
  rows.push({ backend: 'claude', sessionId: CID(1), backendSessionId: CID(1), status: 'stopped', name: '', cwd: '/srv/u/ledger', startedAt: 9 });
  rows.push({ backend: 'codex', sessionId: 'thr-l', backendSessionId: 'thr-l', status: 'live', name: 'running', startedAt: 8, webuiId: 'sess-1' });
  mergeKeptStopped(rows, kept);
  const c = rows.find((r) => r.backendSessionId === CID(1)), x = rows.find((r) => r.backendSessionId === 'thr-l'), o = rows.find((r) => r.backendSessionId === 'ses_1');
  ok(c.stopReason === 'dead-socket-at-boot' && c.stoppedAt === 5 && c.name === 'Ledger' && c.accountId === 'acct-x' && c.startedAt === 9, '§5 a harness\'s own STOPPED row takes why, when, the name the person knew and the account', c);
  ok(!x.stopReason && x.name === 'running' && !x.accountId, '§5 a LIVE row is the conversation running — the kept meta adds nothing', x);
  ok(gateOf(o) && o.status === 'stopped' && o.stopReason === 'dead-socket-at-boot' && o.sessionKey === 'opencode:ses_1' && rows.length === 3, '§5 a conversation no harness lists (an ACP agent\'s) is listed from the meta alone, keyed', o);
});

await section('§6 ANTIGRAVITY\'S STORE.DISCOVER — the account store\'s conversations, titled and dated, each with its account', async () => {
  const D = require(path.join(REPO, 'src/agy-discover.js'));
  const AS = require(path.join(REPO, 'src/agy-store.js'));
  const dd = scratchDir('dsk-agy-data');
  const mkIndex = (home, rows, { agent = true } = {}) => {   // agent: false = the index of a program before the agent_name column (the shape measured at 1.4.x)
    const root = path.join(home, '.gemini', 'antigravity-cli'); fs.mkdirSync(root, { recursive: true });
    const db = new DatabaseSync(path.join(root, AS.SUMMARIES));
    db.exec("CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))");
    if (agent && !db.prepare(AS.COLUMNS_SQL).all().some((c) => c.name === 'agent_name')) db.exec("ALTER TABLE conversation_summaries ADD COLUMN agent_name text NOT NULL DEFAULT ''");
    const ins = db.prepare('INSERT OR REPLACE INTO conversation_summaries (conversation_id, title, preview, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?,?)');
    const named = agent ? db.prepare('UPDATE conversation_summaries SET agent_name = ? WHERE conversation_id = ?') : null;
    db.exec('BEGIN');
    for (const r of rows) { ins.run(r.id, r.title, 'PREVIEW-NEVER-READ', r.at, J(['file://' + encodeURI(r.cwd)]), r.parent || '', r.depth || 0, r.at); if (r.agent) named.run(r.agent, r.id); }
    db.exec('COMMIT');
    db.close();
  };
  const acct = path.join(dd, 'agy-subs', 'agy-e0e0e0e0e0e0');
  mkIndex(acct, [{ id: UUID(1), title: 'Kiln glaze study', at: '2026-10-30 08:58:46.926677824+00:00', cwd: '/srv/u/kiln study' },
    { id: UUID(2), title: '', at: '2026-10-21 23:15:38.095028728+00:00', cwd: '/srv/u/kiln study', depth: 1 },
    { id: UUID(3), title: 'Older one', at: '2026-10-21 14:47:51.257754886+00:00', cwd: '/srv/u/other' },
    { id: UUID(21), title: 'Check part 1 of 8', at: '2026-10-21 13:00:00.000000000+00:00', cwd: '/srv/u/other', agent: 'self' },   // a workflow's worker as reported (fb-17e12f6c47): depth 0, no parent
    { id: UUID(22), title: 'Branched from the study', at: '2026-10-21 12:00:00.000000000+00:00', cwd: '/srv/u/other', parent: UUID(1) },   // r15150: depth 0 and a parent named — a conversation a person may have branched
    { id: UUID(23), title: 'Night review', at: '2026-10-21 11:00:00.000000000+00:00', cwd: '/srv/u/other', agent: 'night-review' }]);   // a person's, with a named agent
  mkIndex(HOME, [{ id: UUID(5), title: 'On the machine login', at: '2026-10-29 10:00:00.000000000+00:00', cwd: '/srv/u/m' },
    { id: UUID(24), title: 'Its sub-agent', at: '2026-10-29 09:00:00.000000000+00:00', cwd: '/srv/u/m', parent: UUID(5), depth: 1 }], { agent: false });
  fs.mkdirSync(path.join(dd, 'agy-subs', 'not-an-account'), { recursive: true });
  let runs = 0; const runChild = (...a) => { runs++; return D.runIndexChild(...a); };
  const active = new Map([['sess-live-3', { backend: 'antigravity', backendSessionId: UUID(3), name: 'Running', mode: 'chat' }]]);
  D._cache.clear();
  const t0 = 1793400000000;
  const rows = await D.discover({ activeSessions: active, harnessId: 'antigravity', dataDir: dd, now: t0, runChild });
  const r1 = rows.find((r) => r.backendSessionId === UUID(1));
  ok(gateOf(r1) && r1.backend === 'antigravity' && r1.sessionId === UUID(1) && r1.status === 'stopped' && r1.name === 'Kiln glaze study' && r1.startedAt === Date.parse('2026-10-30T08:58:46.926Z') && r1.cwd === '/srv/u/kiln study' && r1.accountId === 'agy-e0e0e0e0e0e0',
    '§6 THE RECOVERY DOOR: the owner\'s kind of conversation is a STOPPED row named by its title, dated by its last write, in its folder, under its ACCOUNT (the sidebar\'s Resume goes there)', r1);
  ok(!rows.some((r) => r.backendSessionId === UUID(2)), '§6 a sub-agent\'s row (nesting_depth 1) is no conversation of its own');
  const r3 = rows.find((r) => r.backendSessionId === UUID(3));
  ok(gateOf(r3) && r3.status === 'live' && r3.webuiId === 'sess-live-3' && r3.webuiName === 'Running', '§6 a conversation a session runs is LIVE, with its webui id (as codex\'s rows)', r3);
  const r5 = rows.find((r) => r.backendSessionId === UUID(5));
  ok(gateOf(r5) && r5.accountId === 'subscription' && r5.name === 'On the machine login', '§6 the machine\'s own login root is listed too — its account named the create\'s way («subscription» = the CLI\'s own login), so a resume goes to THAT store, never the default (r2)', r5);
  ok(rows[0].backendSessionId === UUID(1) && runs === 1, `§6 newest first; ONE child for every root whose index was not read yet (${runs})`);
  ok(!/preview/i.test(AS.summarySql([{ name: 'preview' }, { name: 'agent_name' }])) && !J(rows).includes('PREVIEW-NEVER-READ'), '§6 the index is asked for a list row only — never a preview, never a transcript');
  // WHOSE ROW IT IS (主开发 r15139 / r15150, report fb-17e12f6c47: every worker of an Antigravity workflow stood in the sidebar as a stopped conversation)
  const listed = (list, n) => list.some((r) => (r.backendSessionId || r.id) === UUID(n));
  ok(!listed(rows, 21) && listed(rows, 23), '§6 a row whose agent is «self» (depth 0, no parent) is a sub-agent\'s; one with any OTHER agent\'s name is a conversation', rows.map((r) => r.name));
  ok(listed(rows, 22), '§6 a row of depth 0 that NAMES A PARENT stays listed, as before: it may be a conversation a person branched, and hiding it would lose it', rows.map((r) => r.name));
  ok(listed(rows, 5) && !listed(rows, 24), '§6 an index without the agent_name column (an older program\'s) reads as before: its conversations listed, its sub-agent not', rows.map((r) => r.name));
  {
    const CHILD = path.join(REPO, 'data/bin/agy-summaries.js'), ST = read('src/agy-store.js'), SUM = read('data/bin/agy-summaries.js'), MA = mutantCopies('dsk-agy-own-row', REPO);
    const readBy = async (child, home) => { const r = await D.runIndexChild(process.execPath, [child, home], 10000); try { return JSON.parse(r.out)[home]; } catch { return `no answer (${r.code})`; } };
    const childOf = (tag, from, to, what) => MA.write('data/bin/agy-summaries.js', anchored(SUM, "require(path.join(__dirname, '..', '..', 'src', 'agy-store.js'))", `require(${J(MA.write('src/agy-store.js', anchored(ST, from, to, what), `${tag}-store`))})`, 'the child over a copy of the rule'), tag);
    const full = path.join(dd, 'full');   // 500 workers newer than the one conversation: the statement's own cut
    mkIndex(full, [{ id: UUID(30), title: 'The conversation', at: '2026-10-01 00:00:00.000000000+00:00', cwd: '/srv/u/w' }, ...Array.from({ length: 500 }, (_, i) => ({ id: UUID(1000 + i), title: `Part ${i}`, at: '2026-10-02 00:00:00.000000000+00:00', cwd: '/srv/u/w', agent: 'self' }))]);
    const all = await readBy(CHILD, full), names = (x) => (Array.isArray(x) ? x.map((r) => r.title).slice(0, 8) : x);
    ok(Array.isArray(all) && all.length === 1 && listed(all, 30), '§6 the rule is IN the statement: 500 workers newer than a conversation do not push it past the cut', names(all));
    const COLS = "const ruleColumns = (table) => Object.keys(OWN_ROW).filter((c) => c === 'nesting_depth' || (table || []).some((x) => x && x.name === c));";
    const byDepth = await readBy(childOf('depth-only', COLS, "const ruleColumns = () => ['nesting_depth'];", 'the release\'s rule: the depth alone'), acct);
    ok(Array.isArray(byDepth) && listed(byDepth, 21) && listed(byDepth, 1), '§6 RED: by the depth alone (the release\'s rule) the worker is a conversation of its own', names(byDepth));
    const byParent = await readBy(childOf('parent-too', 'const OWN_ROW = { ', "const OWN_ROW = { parent_conversation_id: \"COALESCE(parent_conversation_id, '') = ''\", ", 'a named parent hides a row too'), acct);
    ok(Array.isArray(byParent) && !listed(byParent, 22) && listed(byParent, 1) && listed(byParent, 23), '§6 RED: with a named parent hiding a row too, the branched conversation is gone from the list', names(byParent));
    const after = await readBy(childOf('after-cut', "WHERE ${ruleColumns(table).map((c) => OWN_ROW[c]).join(' AND ')}", 'WHERE nesting_depth = 0', 'the rule after the statement alone'), full);   // stale-pins: kept — the release's clause planted in the red copy
    ok(Array.isArray(after) && after.length === 0, '§6 RED: with the rule after the statement alone the conversation is gone from the list', names(after));
    const unasked = await readBy(childOf('unasked', COLS, 'const ruleColumns = () => Object.keys(OWN_ROW);', 'the columns not asked first'), HOME);
    ok(unasked === null, '§6 RED: with the columns not asked first an older index gives no list at all', names(unasked));
    // AN EMPTY CELL HIDES NOTHING: an index whose two columns may be NULL (the vendor's own are NOT NULL as measured) lists each such row, by the statement as by the row
    const loose = path.join(dd, 'loose'), looseRoot = path.join(loose, '.gemini', 'antigravity-cli'); fs.mkdirSync(looseRoot, { recursive: true });
    { const db = new DatabaseSync(path.join(looseRoot, AS.SUMMARIES)); db.exec('CREATE TABLE conversation_summaries (conversation_id text, title text, last_modified_time datetime, workspace_uris text, nesting_depth integer, agent_name text)');
      const put = db.prepare("INSERT INTO conversation_summaries VALUES (?, ?, '2026-10-21 13:00:00+00:00', '[]', ?, ?)");
      put.run(UUID(40), 'No agent said', 0, null); put.run(UUID(41), 'No depth said', null, ''); put.run(UUID(42), 'A worker', null, 'self'); put.run(UUID(43), 'A sub-agent', 1, null); db.close(); }
    const free = await readBy(CHILD, loose);
    ok(Array.isArray(free) && listed(free, 40) && listed(free, 41) && !listed(free, 42) && !listed(free, 43), '§6 an empty cell hides no conversation: a row with no agent said and one with no depth said stay listed; «self» and a depth above nought do not', names(free));
    const noName = await readBy(childOf('null-name', "COALESCE(agent_name, '') <> ", 'agent_name <> ', 'an empty agent name compared as it is'), loose), noDepth = await readBy(childOf('null-depth', 'COALESCE(nesting_depth, 0) <= 0', 'nesting_depth = 0', 'an empty depth compared as it is'), loose);   // stale-pins: kept — the release's clause planted in the red copy
    ok(Array.isArray(noName) && !listed(noName, 40) && listed(noName, 41) && Array.isArray(noDepth) && !listed(noDepth, 41) && listed(noDepth, 40), '§6 RED: with either cell compared as it is, the row that leaves it empty is gone from the list', { noName: names(noName), noDepth: names(noDepth) });
    const wide = await readBy(childOf('any-agent', 'row.agent_name === SELF_AGENT', "str(row.agent_name) !== ''", 'any agent\'s name'), acct);
    ok(Array.isArray(wide) && !listed(wide, 23) && listed(wide, 1), '§6 RED: by any agent\'s name a person\'s conversation with a named agent is hidden', names(wide));
  }
  await D.discover({ activeSessions: active, harnessId: 'antigravity', dataDir: dd, now: t0 + 1000, runChild });
  await D.discover({ activeSessions: active, harnessId: 'antigravity', dataDir: dd, now: t0 + D.CHECK_MS + 1, runChild });
  ok(runs === 1, `§6 within CHECK_MS nothing is looked at; past it, an UNCHANGED index is not read again (children: ${runs})`);
  await tick(20);
  mkIndex(acct, [{ id: UUID(6), title: 'Brand new', at: '2026-10-31 01:00:00.000000000+00:00', cwd: '/srv/u/n' }]);
  const rows2 = await D.discover({ activeSessions: active, harnessId: 'antigravity', dataDir: dd, now: t0 + 2 * D.CHECK_MS + 2, runChild });
  ok(runs === 2 && verdictOf(rows2.some((r) => r.backendSessionId === UUID(6) && r.name === 'Brand new')), `§6 an index that CHANGED is read again — one child (${runs})`);
  ok(typeof HARN.get('antigravity').store.discover === 'function', '§6 the descriptor\'s store.discover is wired (routes/sessions iterates it like claude\'s and codex\'s)');
  const src = read('src/agy-discover.js').replace(/\/\/.*$/gm, '');
  ok(!/node:sqlite|DatabaseSync/.test(src) && verdictOf(/agy-summaries\.js/.test(src)), '§6 the hub never opens the db — data/bin/agy-summaries.js does, as a child (test-architecture §73)');
  D._cache.clear();
});

await section('§7 THE DOORS — every surface says why, and a resume goes to the account its row names', async () => {
  const W = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const row = { backend: 'antigravity', backendSessionId: UUID(1), sessionId: UUID(1), status: 'stopped', stopReason: 'dead-socket-at-boot', accountId: 'agy-e0e0e0e0e0e0' };
  const SENT = 'Its process ended while the server was down.';
  ok(W.stoppedWhyOf(row) === SENT && W.stoppedWhyOf({ ...row, status: 'live' }) === '' && W.stoppedWhyOf({ ...row, stopReason: undefined }) === '' && W.stoppedWhyOf({ ...row, stopReason: 'other' }) === '',
    '§7 THE SENTENCE: a stopped row a boot kept says why; a live one, a plain stopped one and an unknown reason say nothing');
  ok(W.stoppedWhyFor('antigravity', UUID(1), [row]) === SENT && W.stoppedWhyFor('antigravity', UUID(1), [{ ...row, status: 'live' }]) === '', '§7 a conversation\'s sentence comes from its row');
  W.noteStoppedRows([{ ...row, backendSessionId: UUID(9), sessionId: UUID(9) }]);
  ok(W.stoppedWhyFor('antigravity', UUID(9), []) === SENT, '§7 …or from the boot\'s own list (layout restoreState) before the sidebar has one');
  ok(W.keptAccountOf([row], 'antigravity', UUID(1)) === 'agy-e0e0e0e0e0e0' && W.keptAccountOf([{ ...row, accountId: null }], 'antigravity', UUID(1)) === undefined && W.keptAccountOf([{ ...row, status: 'live' }], 'antigravity', UUID(1)) === undefined,
    '§7 the account a resume goes to: the row\'s (a kept meta\'s, the agy index\'s root); none named = the old default road');
  const RAO = typeof W.resumeAccountOf === 'function' ? W.resumeAccountOf : () => '(no resumeAccountOf)'; // a base without it fails these legs BY NAME
  ok(RAO(undefined, [row], 'antigravity', UUID(1)) === 'agy-e0e0e0e0e0e0' && RAO('agy-ffffffffffff', [row], 'antigravity', UUID(1)) === 'agy-ffffffffffff' && RAO('', [row], 'antigravity', UUID(1)) === 'agy-e0e0e0e0e0e0' && RAO(null, [], 'antigravity', UUID(1)) === undefined,
    '§7 THE ONE ACCOUNT (r2, minor 1): the saved config\'s pick, else the row\'s, else the default — resumeAccountOf');
  W.noteStoppedRows([{ ...row, backendSessionId: UUID(8), sessionId: UUID(8), stoppedAt: 1111 }]);
  ok(W.stoppedWhyFor('antigravity', UUID(8), [{ ...row, backendSessionId: UUID(8), sessionId: UUID(8), stopReason: undefined, stoppedAt: 1111 }]) === SENT,
    '§7 the remembered reason still words the stop it was read for (same stoppedAt, a row that lost its reason)');
  ok(W.stoppedWhyFor('antigravity', UUID(8), [{ ...row, backendSessionId: UUID(8), sessionId: UUID(8), stopReason: undefined, stoppedAt: 2222 }]) === '',
    '§7 A LATER STOP for another reason is never worded «ended while the server was down» (r2, minor 2: the boot\'s reason is for ITS stop only)');
  ok(W.stoppedWhyFor('antigravity', UUID(8), [{ ...row, backendSessionId: UUID(8), sessionId: UUID(8), status: 'live' }]) === '' && W.stoppedWhyFor('antigravity', UUID(8), []) === '',
    '§7 …and a conversation seen running again has spent it: the page forgets the boot\'s reason');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [SENT, 'Resume interrupted sessions?', '{n} sessions were interrupted (the server or a machine restarted) and reopened as read-only history. Resume all of them now?', '{n} of them stopped because their process ended while the server was down.', 'Resume all {n}'];
  ok(verdictOf(keys.every((k) => zh.includes(J(k) + ':') && ja.includes(J(k) + ':'))), '§7 every new word has its zh and ja entry', keys.filter((k) => !zh.includes(J(k) + ':') || !ja.includes(J(k) + ':')));
  const card = read('src/lib/session-card.js'), cv = read('src/lib/chat-view.js'), lay = read('src/lib/layout.js'), lc = read('src/lib/session-lifecycle.js');
  const body = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i)); };
  ok(verdictOf(/\$\{stoppedWhyOf\(s\) \? `<div class="session-card-sub session-card-why"/.test(card)), '§7 WIRING: the sidebar\'s card prints the sentence under a stopped row');
  ok(verdictOf(/stoppedWhyFor\(spec\.backend, spec\.backendSessionId, this\.app\?\.sidebar\?\._allSessions\)/.test(body(cv, '  _showResumeBar() {'))), '§7 WIRING: the read-only window\'s resume bar says it before «Session is read-only.»');
  ok(gateOf(/stoppedWhyFor\(/.test(body(lay, '  _paintPlaceholder(win) {'))) && gateOf(/t\('\{n\} of them stopped because their process ended while the server was down\.'/.test(body(lay, '  async _offerResumeAll(stopped) {'))) && verdictOf(/noteStoppedRows\(allSessions\)/.test(lay)),
    '§7 WIRING: the window\'s stopped tile and the resume-all offer say it (the boot\'s list noted first)');
  ok(verdictOf(/accountId: accountId !== undefined && \(landed \|\| !\(accountBound\(backend\) && !hostId\)\) \? accountId : resumeAccountOf\(accountId !== undefined \? accountId : savedCfg\.account, this\.sidebar\?\._allSessions, backend, targetBackendId, \{ bound: accountBound\(backend\) && !hostId \}\)/.test(body(lc, '  resumeSession('))),
    '§7 WIRING: resumeSession — ONE place for every door (the card, its click, the resume bar, the tile, resume-all) — falls back to the row\'s account, never the harness default; for an account-bound harness a pick a door passes is only a pick (主开发 r11158: the row first), but the account a move has just landed it on, which the list may not name yet (r15289)');
  ok(verdictOf(/pinned: \{ account: \(its \? account : resumeAccountOf\(saved\.account, this\.sidebar\?\._allSessions, backend, backendSessionId(?:, \{ bound: accountBound\(backend\) && !hostId \})?\)\) \|\| ''/.test(body(lc, '  _resumeAccountVerdict('))),
    '§7 WIRING (r2, minor 1): the Resume press\'s verdict — and the create-failure re-check, which asks the same verdict — judges THAT account, not the default');
  const RA = require(path.join(REPO, 'src/resume-account.js'));
  const kRow = { backend: 'claude', backendSessionId: CID(3), sessionId: CID(3), status: 'stopped', stopReason: 'dead-socket-at-boot', accountId: 'sub-aaaaaaaaaaaa' };
  const accts = [{ id: 'sub-aaaaaaaaaaaa', name: 'Kept one', type: 'subscription', backend: 'claude', loggedIn: false, loginState: { state: 'wiped' } }, { id: 'sub-bbbbbbbbbbbb', name: 'Default one', type: 'subscription', backend: 'claude', loggedIn: true }];
  const v = RA.resumeAccountVerdict({ pinned: { account: RAO(undefined, [kRow], 'claude', CID(3)) || '', backend: 'claude' }, accounts: accts, defaults: { defaultAccountId: 'sub-bbbbbbbbbbbb' } });
  ok(gateOf(v) && v.ok === false && gateOf(v.account) && v.account.id === 'sub-aaaaaaaaaaaa' && verdictOf((v.doors || []).some((d) => d.kind === 'relogin' && d.accountId === 'sub-aaaaaaaaaaaa')),
    '§7 A SIGNED-OUT KEPT ACCOUNT is refused IN THE BAR with its doors (sign in again / switch) — never a create failing into a bare toast', v);
});

await section('§8 THE BORROWED ID (r2, major 1) — a pending fork\'s copy never supersedes, nor is consumed through, its parent\'s', async () => {
  const W = world('fork');
  const pdir = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir('/srv/u/fork')); fs.mkdirSync(pdir, { recursive: true });
  fs.writeFileSync(path.join(pdir, CID(2) + '.jsonl'), J({ type: 'user', sessionId: CID(2), cwd: '/srv/u/fork', timestamp: '2026-10-30T09:00:00.000Z', message: { role: 'user', content: 'hi' } }) + '\n');
  const parent = W.add(11, { name: 'Parent', cwd: '/srv/u/fork', backend: 'claude', mode: 'chat', claudeSessionId: CID(2), accountId: 'acct-parent' });
  const fork = W.add(12, { name: 'Fork of parent', cwd: '/srv/u/fork', backend: 'claude', mode: 'chat', claudeSessionId: CID(2), forkRequested: true, forkSourceId: CID(2), accountId: 'acct-fork' });
  const dupOld = W.add(13, { ...AGY_META, backendSessionId: UUID(7), name: 'Second window', createdAt: 1793300000200 });
  const dupNew = W.add(14, { ...AGY_META, backendSessionId: UUID(7), name: 'First window', createdAt: 1793300000100 });
  const notes = [], live8 = new Map();   // B-a5a4 (9): the legs below ask THIS boot (a next boot sweeps the pending fork's copy)
  const A = api(W, { notes, active: live8 });
  const liveAs = (m) => { live8.clear(); for (const [k, v] of m) live8.set(k, v); };
  await withPath(W, () => quiet(async () => { await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); }));
  ok(W.json(parent + '.json.stopped')?.name === 'Parent' && W.json(fork + '.json.stopped')?.name === 'Fork of parent',
    '§8 a parent and its PENDING fork both dead: BOTH copies stay (acceptance r1: the fork\'s superseded the parent\'s — one copy, the fork\'s name and account)');
  const rows = await A.stoppedSessions();
  const mine = rows.filter((x) => x.backendSessionId === CID(2));
  ok(mine.length === 2 && J(mine.map((x) => x.name).sort()) === J(['Fork of parent', 'Parent']) && J(mine.map((x) => x.accountId).sort()) === J(['acct-fork', 'acct-parent']) && mine.find((x) => x.name === 'Fork of parent').forkPending === true && !mine.find((x) => x.name === 'Parent').forkPending,
    '§8 …two kept rows, two names, two accounts — the fork\'s says forkPending (its id is its PARENT\'s, borrowed)', mine);
  const { mergeKeptStopped } = require(path.join(REPO, 'src/routes/sessions.js'));
  const listed = mergeKeptStopped([], rows).filter((x) => x.backendSessionId === CID(2));
  ok(listed.length === 1 && listed[0].name === 'Parent' && listed[0].accountId === 'acct-parent',
    '§8 …and the sidebar\'s row of that conversation is the PARENT\'s, its name and its account (a pending fork names no conversation of its own)', listed);
  const pendingLive = new Map([['sess-fork', { backend: 'claude', claudeSessionId: CID(2), _forkRequested: true, _forkSourceId: CID(2), name: 'Fork of parent' }]]);
  liveAs(pendingLive); const rowsP = await A.stoppedSessions();
  await tick(50);
  ok(gateOf(rowsP.some((x) => x.backendSessionId === CID(2) && x.name === 'Parent')) && verdictOf(fs.existsSync(path.join(W.META, parent + '.json.stopped'))),
    '§8 a LIVE pending fork does not consume its stopped parent\'s copy (addressableId: a borrowed id is nobody\'s address)', rowsP.map((x) => x.name));
  const owner = new Map([['sess-p', { backend: 'claude', claudeSessionId: CID(2), name: 'Parent' }]]);
  liveAs(owner); const rowsO = await A.stoppedSessions();
  const goneP = await goneWithin(path.join(W.META, parent + '.json.stopped'));
  ok(!rowsO.some((x) => x.name === 'Parent') && goneP && verdictOf(fs.existsSync(path.join(W.META, fork + '.json.stopped'))),
    '§8 the PARENT running again consumes its own copy — never the fork\'s (keyed by its socket)', { rows: rowsO.map((x) => x.name), parentGone: goneP });
  ok(W.json(dupOld + '.json.stopped')?.name === 'Second window' && !W.json(dupNew + '.json.stopped'),
    '§8 two copies of ONE conversation from one boot (one stop instant): the later-CREATED session\'s stays, whichever socket the readdir met first');
  const fact = notes.find((l) => /^dead sockets: /.test(l)) || '';
  ok(fact === `dead sockets: 3 stopped (kept: ${parent}, ${fork}, ${dupOld}), 0 deleted, 1 superseded (by a newer copy of the same conversation: ${dupNew})`,
    `§8 THE FACTS LINE names the superseded copy as such, never «kept» (r2, minor 3): «${fact}»`, notes);
  try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
});

await section('§9 THE HELD ACCOUNT (r2, major 2) — a resume that states no account goes to its row\'s, SERVER-SIDE, from every door', async () => {
  const RS0 = require(path.join(REPO, 'src/routes/sessions.js'));
  const RS = { ...RS0, heldAccountOf: RS0.heldAccountOf || (() => '(no heldAccountOf)'), _noteSweptRows: RS0._noteSweptRows || (() => { }) }; // a base without them fails BY NAME
  const kept = (accountId, backend = 'antigravity', id = UUID(1)) => ({ backend, sessionId: id, backendSessionId: id, status: 'stopped', stopReason: 'dead-socket-at-boot', name: 'Kiln notes', cwd: '/srv/u/kiln-study', mode: 'chat', accountId, kept: 'cw-1-x' });
  const rowsOf = (...k) => RS.mergeKeptStopped([], k);
  ok(J(RS.heldAccountOf('antigravity', UUID(1), rowsOf(kept('agy-e0e0e0e0e0e0')))) === J({ accountId: 'agy-e0e0e0e0e0e0' }), '§9 heldAccountOf: a kept agy row names its account ⇒ that account');
  ok(verdictOf(/no transcript of this conversation was found on this machine/.test((RS.heldAccountOf('antigravity', UUID(1), rowsOf(kept(null))) || {}).refuse || '')), '§9 …an agy row naming none ⇒ REFUSED by name (a KEPT meta\'s row names \'subscription\' since B-a5a4 — §10 (4)) (store.accountBound — the default\'s store does not hold it)');
  ok(RS.heldAccountOf('claude', CID(1), rowsOf(kept(null, 'claude', CID(1)))) === null && RS.heldAccountOf('antigravity', UUID(1), [{ ...kept('agy-e0e0e0e0e0e0'), status: 'live' }]) === null && RS.heldAccountOf('antigravity', UUID(1), []) === null,
    '§9 …a claude row naming none, a live row, no row ⇒ nothing said (the default, as before)');
  ok(HARN.get('antigravity').store.accountBound === true && HARN.list().filter((h) => h.store && h.store.accountBound).map((h) => h.id).join() === 'antigravity',
    '§9 store.accountBound is a descriptor fact (antigravity only), never a backend branch');
  // the REAL create (src/ws-create.js) behind the REAL For-you reopen (src/server/inbox-reopen.js): the account it resolves
  const d = scratchDir('dsk-held');
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  const registry = createAdapterRegistry({ chatWrapper: '/nonexistent/c.js', codexChatWrapper: '/nonexistent/x.js', acpWrapper: '/nonexistent/a.js', acpCommands: { antigravity: '/nonexistent/agy' }, ptyWrapper: '/nonexistent/p.js', buffersDir: d });
  const asked = [], noop = () => undefined;
  let throwWith = 'probe-stop';
  const accounts = new Proxy({ async resolveForStart(...a) { return this.resolveForSpawn(...a); }, resolveForSpawn: (id, b) => { asked.push([id, b]); throw new Error(throwWith); }, get: (id) => ({ id, name: id }) }, { get: (t, k) => (k in t ? t[k] : noop) });   // r2: every account this world names exists (named by its id)
  const ctx = new Proxy({ adapterRegistry: registry, activeSessions: new Map(), WS_OPEN: 1, sessionCounterRef: { value: 1 }, hosts: null, accounts, os: require('os'), fs, path,
    SOCKETS_DIR: d, BUFFERS_DIR: path.join(d, 'buffers'), NODE_CMD: process.execPath, cliCmds: { forSpawn: async (b, c) => c }, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null,
    integrationEnabled: () => true, harnessDeclares: () => false, harnessSpawnSettings: () => ({}) }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handleCreate = require(path.join(REPO, 'src/ws-create.js')).createWsCreateHandler({ ctx, agentEnv: () => ({}), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
    execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
  const reopenOf = (rows) => { RS._noteSweptRows(rows); return require(path.join(REPO, 'src/server/inbox-reopen.js')).create({ getOpenConversation: () => (spec, by, { ws }) => handleCreate(ws, spec, new Set()),
    activeSessions: new Map(), discover: async (key) => rows.find((r) => r.sessionKey === key) || null, readUserState: () => ({}), log: () => { } }); };
  const item = { sessionKey: 'antigravity:' + UUID(1), sessionName: 'Kiln notes' };
  const withCwd = (k) => ({ ...k, cwd: d });
  let r = null;
  await quiet(async () => { r = await reopenOf(rowsOf(withCwd(kept('agy-e0e0e0e0e0e0')))).reopen(item); });
  ok(J(asked) === J([['agy-e0e0e0e0e0e0', 'antigravity']]), '§9 THE FOR-YOU REPLY reopens a kept agy conversation ON ITS ACCOUNT: the create resolves the row\'s account (acceptance r1: none — the default\'s store, a NEW conversation adopted)', { asked, r });
  asked.length = 0;
  r = null; await quiet(async () => { r = await reopenOf(rowsOf(withCwd(kept(null)))).reopen(item); });
  ok(gateOf(r) && r.ok === false && r.why === 'no transcript of this conversation was found on this machine — it cannot be reopened here' && asked.length === 0,
    '§9 …an agy row naming no account is refused with the OLD words — and nothing is spawned', { r, asked });
  asked.length = 0;
  const sent = [];
  RS._noteSweptRows(rowsOf(withCwd(kept('agy-e0e0e0e0e0e0'))));
  await quiet(async () => { await handleCreate({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', backend: 'antigravity', mode: 'chat', cwd: d, resume: true, resumeId: UUID(1), reqId: 'r-auto' }, new Set()); });
  ok(J(asked) === J([['agy-e0e0e0e0e0e0', 'antigravity']]), '§9 …and every other door that states none (an automation\'s open, a page\'s plain create) — the ONE seam is the create itself', asked);
  asked.length = 0;
  const sentPick = [];
  await quiet(async () => { await handleCreate({ readyState: 1, send: (t) => sentPick.push(JSON.parse(t)) }, { type: 'create', backend: 'antigravity', mode: 'chat', cwd: d, resume: true, resumeId: UUID(1), accountId: 'agy-ffffffffffff', reqId: 'r-pick' }, new Set()); });
  ok(asked.length === 0 && verdictOf(sentPick.some((m) => m.type === 'error' && m.code === 'resume-account-bound' && m.i18n && m.i18n.key === RS0.BOUND_ELSEWHERE && m.accountId === 'agy-e0e0e0e0e0e0' && m.message === RS0.BOUND_ELSEWHERE.replace('{name}', 'agy-e0e0e0e0e0e0'))),
    '§9 B-a5a4 r1 (1): an account the door STATES that is not the one the agy row names is REFUSED by name (the store of agy-ffff… does not hold it; the Resume bar\'s switch offered it) — nothing spawned', { asked, sentPick });
  asked.length = 0;
  await quiet(async () => { await handleCreate({ readyState: 1, send: () => { } }, { type: 'create', backend: 'antigravity', mode: 'chat', cwd: d, resume: true, resumeId: UUID(1), accountId: 'agy-e0e0e0e0e0e0', reqId: 'r-same' }, new Set()); });
  ok(J(asked) === J([['agy-e0e0e0e0e0e0', 'antigravity']]), '§9 …the account its row names, stated, goes as stated', asked);
  // NO ROW NAMES IT, THE REAL CREATE (fb-17e12f6c47's follow): the store of the machine's own login holds its files ⇒ resumed there by name; held nowhere ⇒ refused by name, and nothing is spawned
  { const own = path.join(HOME, '.gemini', 'antigravity-cli', 'conversations'); fs.mkdirSync(own, { recursive: true }); fs.writeFileSync(path.join(own, UUID(61) + '.db'), '');
    const went = {}, no62 = []; RS._noteSweptRows([]);
    for (const n of [61, 62]) { asked.length = 0; await quiet(async () => { await handleCreate({ readyState: 1, send: (t) => { const m = JSON.parse(t); if (n === 62 && m.type === 'error') no62.push(m.code); } }, { type: 'create', backend: 'antigravity', mode: 'chat', cwd: d, resume: true, resumeId: UUID(n), reqId: 'r-files-' + n }, new Set()); }); went[n] = asked.map((x) => x[0] ?? null); }
    ok(J(went[61]) === J(['subscription']) && J(went[62]) === J([]) && J(no62) === J(['resume-holder-unknown']), '§9 …a conversation no row names is resumed on the account whose store holds its files, through the real create; one that no store holds is refused by name, and nothing is spawned', { went, no62 });
    // …AND THE FOR-YOU REPLY TO SUCH A ONE (round 422): the list has no row of it and this harness has no lookup by folder, so the reopen said «no
    // transcript» before the create was ever asked. The account stores are asked first; held nowhere ⇒ the old words, and nothing is asked
    const NONE_HERE = require(path.join(REPO, 'src/inbox-reopen.js')).NO_TRANSCRIPT_HERE;
    const replyTo = async (n, IRM = null, more = {}) => { asked.length = 0; RS._noteSweptRows([]); let o = null;
      const mk = { getOpenConversation: () => (spec, by, { ws }) => handleCreate(ws, spec, new Set()), activeSessions: new Map(), discover: async () => null, readUserState: () => ({}), log: () => { } };
      await quiet(async () => { o = await (IRM || require(path.join(REPO, 'src/server/inbox-reopen.js'))).create({ ...mk, ...more }).reopen({ sessionKey: 'antigravity:' + UUID(n), sessionName: 'Kiln notes', cwd: d }); });
      return { o, asked: asked.map((x) => x[0] ?? null) }; };
    const one = await replyTo(61), none = await replyTo(62);
    ok(J(one.asked) === J(['subscription']), '§9 …a For-you reply to it reopens it on the account whose store holds it', one);
    ok(none.asked.length === 0 && none.o.ok === false && none.o.why === NONE_HERE, '§9 …a reply to one no store holds is refused in the old words, and no create is sent', none);
    const IRS = read('src/server/inbox-reopen.js'), ASK = "      else if (bound && (await askHeld()) && !held.host && !held.nobody && (held.accountId || held.code)) entry = { cwd: item.cwd, located: true };\n";
    const redOne = await replyTo(61, mutantCopies('dsk-reply-unasked', REPO).load('src/server/inbox-reopen.js', anchored(IRS, ASK, '', 'the stores not asked'), 'stores-not-asked'));
    ok(redOne.asked.length === 0 && redOne.o.ok === false && redOne.o.why === NONE_HERE, '§9 RED: the stores not asked, a reply to a conversation that stands on this machine is told there is no transcript of it', redOne);
    // a copy under an account's own folder too ⇒ the CREATE says the refusal, with its key; an account the person chose for it goes, as at every
    // other door. The stand-in is the lookup's data folder alone (the real one is this tree's data/, which a suite never writes)
    const ST = HARN.get('antigravity').store, H0 = ST.holders, d2 = scratchDir('dsk-reply-two'), copy = path.join(d2, 'agy-subs', 'agy-ababababab61', '.gemini', 'antigravity-cli', 'conversations');
    fs.mkdirSync(copy, { recursive: true }); fs.writeFileSync(path.join(copy, UUID(61) + '.db'), '');
    let twice = null, chosen = null;
    try { ST.holders = (id) => require(path.join(REPO, 'src/agy-discover.js')).holdersOf(id, d2);
      twice = await replyTo(61); chosen = await replyTo(61, null, { readUserState: () => ({ sessionConfigs: { ['antigravity:' + UUID(61)]: { account: 'agy-ababababab61' } } }) }); } finally { ST.holders = H0; }
    ok(twice.asked.length === 0 && twice.o.ok === false && !!twice.o.i18n && twice.o.i18n.params.n === 2 && Array.isArray(twice.o.i18n.params.names) && twice.o.why === '2 accounts each hold a copy of this conversation, so it cannot be told which one to resume it on; nothing was started.' && J(chosen.asked) === J(['agy-ababababab61']),
      '§9 …two stores hold a copy: the reply is refused by name (the names in the page\'s part alone); with an account chosen for the conversation it is reopened there', { twice, chosen }); }
  // §11 (4) THE DELETED ACCOUNT, DRIVEN (the follow-up — it had a source pin alone): the row names agy-dddd…, the accounts store
  // no longer knows it ⇒ the REAL create answers resume-account-gone by name and spawns nothing (never the default's store)
  asked.length = 0; throwWith = 'unknown account: agy-dddddddddddd';
  const sentGone = [], live = ctx.activeSessions.size;
  RS._noteSweptRows(rowsOf(withCwd(kept('agy-dddddddddddd'))));
  await quiet(async () => { await handleCreate({ readyState: 1, send: (t) => sentGone.push(JSON.parse(t)) }, { type: 'create', backend: 'antigravity', mode: 'chat', cwd: d, resume: true, resumeId: UUID(1), accountId: 'agy-dddddddddddd', reqId: 'r-gone' }, new Set()); });
  const errsGone = sentGone.filter((m) => m.type === 'error');
  ok(J(asked) === J([['agy-dddddddddddd', 'antigravity']]) && errsGone.length === 1 && errsGone[0].code === 'resume-account-gone' && errsGone[0].message === RS0.ACCT_GONE_BOUND && !sentGone.some((m) => m.type === 'created') && ctx.activeSessions.size === live,
    '§11 (4) a resume whose row\'s account was DELETED (agy) is refused resume-account-gone through the real create — the one error, nothing spawned, no degrade to the default login', { asked, sentGone, live: ctx.activeSessions.size });
  throwWith = 'probe-stop';
  RS._noteSweptRows(null);
  try { fs.rmSync(d, { recursive: true, force: true }); } catch { }
});

await section('§10 B-a5a4 — the r2 reviewer\'s follow-ups: a deleted account on an account-bound harness, the seam before the first sweep, the copy consumed when the resume ran a turn, one sentence, a pending fork\'s copy swept', async () => {
  const RS = require(path.join(REPO, 'src/routes/sessions.js'));
  const IR = require(path.join(REPO, 'src/inbox-reopen.js'));
  // (6) ONE sentence: the PURE reopen module owns it, the seam reads it
  const RSRC = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8');
  ok(IR.NO_TRANSCRIPT_HERE === 'no transcript of this conversation was found on this machine — it cannot be reopened here' && gateOf(/const \{ NO_TRANSCRIPT_HERE \} = require\('\.\.\/inbox-reopen\.js'\);/.test(RSRC)) && !RSRC.includes("'no transcript of this conversation was found"),
    '§10 (6) the refusal is ONE constant (src/inbox-reopen.js) — routes/sessions reads it, spells it nowhere');
  // (1) a deleted account on a harness whose conversation lives in its account's own store is REFUSED, never degraded
  ok(gateOf(RS.acctGoneOf('antigravity')) && RS.acctGoneOf('antigravity').refuse === RS.ACCT_GONE_BOUND && RS.acctGoneOf('claude') === null,
    '§10 (1) acctGoneOf: an account-bound harness (antigravity) ⇒ refused by name; claude ⇒ no rule of its own: the create refuses an account picked for the conversation by name (row B-8604) and degrades the one a restart goes on from alone');
  const WSRC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok(verdictOf(/const gone = \(\(\) => \{ try \{ return require\('\.\/routes\/sessions'\)\.acctGoneOf\(backend\); \} catch \{ return null; \} \}\)\(\);\n\s*if \(gone && gone\.refuse\) \{ ws\.send\(JSON\.stringify\(\{ type: 'error', reqId: data\.reqId, code: 'resume-account-gone'/.test(WSRC)),
    '§10 (1) WIRING: the deleted-account branch asks acctGoneOf BEFORE it degrades');
  // (3) the seam before the first sweep reads the kept copies themselves
  const keptRow = { backend: 'antigravity', sessionId: UUID(5), backendSessionId: UUID(5), status: 'stopped', accountId: 'agy-e0e0e0e0e0e0', kept: 'cw-5-x' };
  const h3 = await RS.heldAccountOfNow('antigravity', UUID(5), { rows: null, stopped: async () => [keptRow] });
  const h3b = await RS.heldAccountOfNow('antigravity', UUID(5), { rows: [], stopped: async () => [keptRow] });
  const h3c = await RS.heldAccountOfNow('antigravity', UUID(5), { rows: [{ ...keptRow, accountId: 'agy-0123456789ab' }], stopped: async () => [keptRow] });
  const h3d = await RS.heldAccountOfNow('antigravity', UUID(5), { rows: [keptRow], stopped: () => new Promise(() => { }), boundMs: 30 });
  ok(J(h3) === J({ accountId: 'agy-e0e0e0e0e0e0' }) && J(h3b) === J(h3) && J(h3d) === J(h3) && verdictOf(/held = await require\('\.\/routes\/sessions'\)\.heldAccountOfNow\(backend, data\.resumeId, \{ accounts \}\);/.test(WSRC)),
    '§10 (3) the seam reads the kept copies AS THEY STAND, over the last sweep\'s rows (none yet, an empty one); a read-back that hangs is bounded — the sweep\'s rows then', { h3, h3b, h3d });
  ok(J(h3c) === J({ accountId: 'agy-0123456789ab' }), '§10 (3) …a sweep\'s STOPPED row naming its own account keeps it (the page\'s merge rule — §11 (1))', h3c);
  // (1) r1: an account the door STATES on an account-bound harness, not the row's, is refused (the seam's helper)
  const be = await RS.boundElsewhereOf('antigravity', UUID(5), 'agy-ffffffffffff', { rows: [], stopped: async () => [keptRow] });
  const be2 = await RS.boundElsewhereOf('antigravity', UUID(5), 'agy-e0e0e0e0e0e0', { rows: [], stopped: async () => [keptRow] });
  const be3 = await RS.boundElsewhereOf('claude', CID(5), 'sub-ffffffffffff', { rows: [{ ...keptRow, backend: 'claude', sessionId: CID(5), backendSessionId: CID(5), accountId: 'sub-aaaaaaaaaaaa' }], stopped: async () => [] });
  ok(gateOf(be) && be.refuse === RS.BOUND_ELSEWHERE && be.accountId === 'agy-e0e0e0e0e0e0' && be2 === null && be3 === null, '§10 (1) boundElsewhereOf: agy, another account stated ⇒ refused; the row\'s own ⇒ goes; claude (not account-bound) ⇒ never overridden', { be, be2, be3 });
  // (7) NO ROW NAMES IT (fb-17e12f6c47's follow): the list leaves a sub-agent's row out, a page may still hold it open — its own files say the account
  {
    const D = require(path.join(REPO, 'src/agy-discover.js')), dd = scratchDir('dsk-by-files'), X = UUID(51), own = path.join(HOME, '.gemini', 'antigravity-cli', 'conversations'), A = 'agy-e0e0e0e0e0e0', O = 'agy-ffffffffffff';
    const put = (dir, id) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, id + '.db'), ''); }, under = (a) => path.join(dd, 'agy-subs', a, '.gemini', 'antigravity-cli', 'conversations');
    const none = { rows: [], stopped: async () => [] }, real = (x) => D.holdersOf(x, dd), seam = (holders, o = none, b = 'antigravity', id = X, Mod = RS) => Mod.heldAccountOfNow(b, id, { ...o, holders });
    put(under(A), X); fs.mkdirSync(under(O), { recursive: true }); put(own, UUID(52)); put(under(A), UUID(53)); put(under(O), UUID(53));
    const f = { one: await seam(real), login: await seam(real, none, 'antigravity', UUID(52)), nobody: await seam(real, none, 'antigravity', UUID(54)), two: await seam(real, none, 'antigravity', UUID(53)) };
    ok(J(f.one) === J({ accountId: A }) && J(f.login) === J({ accountId: 'subscription' }), '§10 (7) a conversation no row names: the account whose store holds its files (the machine\'s own login too)', f);
    const NOBODY = "No account's store on this machine holds this conversation — it is not resumed on another account.", stated = await RS.boundElsewhereOf('antigravity', UUID(54), A, { ...none, holders: real }), lone = mutantCopies('dsk-nobody', REPO).load('src/routes/sessions.js', anchored(RSRC, " : { ...no('resume-holder-unknown', HOLDERS_NONE, {}), nobody: true };", ' : null;', 'nobody holds it, and nothing is said'), 'nobody-unsaid');
    ok(gateOf(f.nobody) && f.nobody.refuse === NOBODY && f.nobody.code === 'resume-holder-unknown' && f.nobody.i18n.key === NOBODY && gateOf(stated) && stated.refuse === NOBODY && stated.code === 'resume-holder-unknown' && ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].every((x) => read(x).includes(J(NOBODY) + ':'))
      && await seam(real, none, 'antigravity', UUID(54), lone) === null && await lone.boundElsewhereOf('antigravity', UUID(54), A, { ...none, holders: real }) === null, '§10 (7) …every store read and none holds it (its account was deleted here): refused by name, whether an account is stated or not, never begun anew on another login. RED (nothing said): both go', { nobody: f.nobody, stated });
    // 主开发 r15207: the page's sentence names the accounts (its key + params), an agent's reply and the journal read the count alone (`refuse`)
    const COUNT = '2 accounts each hold a copy of this conversation, so it cannot be told which one to resume it on; nothing was started.', MANY = '{n} accounts each hold a copy of this conversation ({names}), so it cannot be told which one to resume it on; nothing was started.';
    put(own, UUID(55)); put(under(A), UUID(55)); put(under(O), UUID(55));
    const ACC = { get: (id) => (id === A ? { id, name: 'Kiln study' } : null) }, three = await seam(real, { ...none, accounts: ACC }, 'antigravity', UUID(55));
    ok(gateOf(f.two) && f.two.code === 'resume-two-holders' && f.two.refuse === COUNT && f.two.i18n.key === MANY && f.two.i18n.params.n === 2 && J(f.two.holders) === J([A, O])
      && ['src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].every((x) => read(x).includes(J(MANY) + ':')), '§10 (7) …two stores each hold a copy ⇒ refused by name; the sentence an agent and the journal read carries the count alone', f.two);
    const SWn = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
    ok(J(three.i18n.params) === J({ n: 3, names: [{ word: 'Google login' }, 'Kiln study', { word: 'Unknown account' }] }) && J(three.i18n.names) === J(['names']) && !three.refuse.includes('Kiln study') && J(SWn.i18nParams(three.i18n)) === J({ n: 3, names: 'Google login, Kiln study, Unknown account' }),
      '§10 (7) …the page\'s sentence names them: a person\'s own name as it is, the machine\'s login and an account this hub does not know by a word, never an id', three);
    const neither = await RS.boundElsewhereOf('antigravity', UUID(53), 'agy-0123456789ab', { ...none, holders: real, accounts: ACC }), oneOf = await RS.boundElsewhereOf('antigravity', UUID(53), O, { ...none, holders: real, accounts: ACC });
    ok(gateOf(neither) && neither.code === 'resume-two-holders' && neither.refuse === MANY && neither.message === COUNT && J(neither.names) === J(['names']) && oneOf === null && read('src/ws-create.js').includes('...(wrong.names ? { names: wrong.names } : {})'),
      '§10 (7) …an account a door states that is neither of the two is refused the same way (it would start a new conversation there); one of the two goes', { neither, oneOf });
    const unread = await seam(async () => ({ holders: [A], unread: [O] })), late = await seam(async () => ({ holders: [], unread: ['bound'], timedOut: true })), threw = await seam(async () => { throw new Error('no lookup'); });
    ok(gateOf(unread) && unread.code === 'resume-holder-unknown' && /1 of the account stores could not be read; nothing was started\. Try again in a moment\.$/.test(unread.refuse) && gateOf(late) && late.code === 'resume-holder-unknown' && /did not answer in time/.test(late.refuse) && threw === null, '§10 (7) …a store that could not be read, or in time ⇒ refused by name, though another holds a copy (what was not read is not «none»)', { unread, late, threw });
    let asks = 0; const count = async () => { asks++; return { holders: [O], unread: [] }; };
    const row = await seam(count, { rows: [{ ...keptRow, sessionId: X, backendSessionId: X }], stopped: async () => [] }), cl = await seam(count, none, 'claude', CID(5));
    ok(J(row) === J({ accountId: A }) && cl === null && asks === 0, '§10 (7) …a row that names its account is asked first and the files are not looked at; claude (not account-bound) is never asked', { row, cl, asks });
    const wrong = await RS.boundElsewhereOf('antigravity', X, O, { ...none, holders: real }), right = await RS.boundElsewhereOf('antigravity', X, A, { ...none, holders: real });
    ok(gateOf(wrong) && wrong.refuse === RS.BOUND_ELSEWHERE && wrong.accountId === A && right === null, '§10 (7) …an account the door states that does not hold it is refused, naming the one that does; the right one goes', { wrong, right });
    const ROWS = "  return (await heldRowNow(backend, id, opts)) || heldByFiles(backend, id, holders, opts.accounts);";
    const red = await seam(real, none, 'antigravity', X, mutantCopies('dsk-by-files', REPO).load('src/routes/sessions.js', anchored(RSRC, ROWS, '  return heldRowNow(backend, id, opts);', 'the rows alone'), 'rows-alone'));
    ok(red === null, '§10 (7) RED: by the rows alone nothing is said, and the resume went to the default login, whose store does not hold it', red);
  }
  // (4) r1: the KEPT row of an agy meta that named no account says 'subscription' (one account for the seam AND the page's verdict)
  {
    const W4 = world('acct4'); spoke(CID(6), '/srv/u/own');
    fs.writeFileSync(path.join(W4.META, 'cw-4-1.json.stopped'), J({ webuiSessionId: 'sess-4-1', backend: 'antigravity', mode: 'chat', name: 'Own login', cwd: '/srv/u/own', backendSessionId: UUID(6), accountId: null, status: 'stopped', stoppedAt: 1793300000600, stopReason: 'dead-socket-at-boot' }));
    fs.writeFileSync(path.join(W4.META, 'cw-4-2.json.stopped'), J({ webuiSessionId: 'sess-4-2', backend: 'claude', mode: 'chat', name: 'Claude own', cwd: '/srv/u/own', claudeSessionId: CID(6), status: 'stopped', stoppedAt: 1793300000600, stopReason: 'dead-socket-at-boot' }));
    let rows4 = [];
    await quiet(async () => { rows4 = await api(W4).stoppedSessions(); });
    const agy = rows4.find((x) => x.name === 'Own login'), cl = rows4.find((x) => x.name === 'Claude own');
    ok(gateOf(agy) && agy.accountId === 'subscription' && gateOf(cl) && cl.accountId === null && J(RS.heldAccountOf('antigravity', UUID(6), rows4)) === J({ accountId: 'subscription' }),
      '§10 (4) a kept agy meta that named no account: its ROW says \'subscription\' (the machine\'s own login) — the seam and the page\'s verdict read ONE account; a claude meta\'s null stays null', { agy: agy && agy.accountId, cl: cl && cl.accountId });
    try { fs.rmSync(W4.d, { recursive: true, force: true }); } catch { }
  }
  // (5) + the words: the create-failure rescue serves every chat harness; a server sentence is said in the reader's words
  const LSRC = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8');
  ok(gateOf(/if \(sessionMode === 'chat' && resumeId && (?:!fork && )?!\/\^sess-\\d\/\.test\(resumeId\)\) \{/.test(LSRC)) && verdictOf(/\(msg\.message \? t\(msg\.message\) : ''\)/.test(LSRC)),
    '§10 (5) the failed-resume rescue (and its account re-check) is no longer claude\'s alone; (1) the refusal reaches the page translated (t(msg.message))');
  // (2) A RESUME THAT RAN CONSUMES ITS COPY AT ONCE: a turn that ended WELL (server.js's ONE turn-end entry) takes the copy, with no
  // /api/sessions sweep between — never a FAILED resume's end (r1 lost a failed resume's copy), never a pending fork's borrowed id
  {
    const WC = world('consume2');
    const k2 = (n, o) => ({ webuiSessionId: 'sess-2-' + n, backend: 'claude', mode: 'chat', name: 'Resumed ' + n, cwd: '/srv/u/two', status: 'stopped', stoppedAt: 1793300000700, stopReason: 'dead-socket-at-boot', accountId: 'sub-old-' + n, ...o });
    const put = (n, o) => fs.writeFileSync(path.join(WC.META, `cw-2-${n}.json.stopped`), J(k2(n, o)));
    for (const n of [3, 5, 6, 8, 9]) spoke(CID(n), '/srv/u/two'); spokeToCodex('thr-25', '/srv/u/two');
    put(1, { claudeSessionId: CID(8) }); put(2, { claudeSessionId: CID(9) });
    put(4, { backend: 'antigravity', claudeSessionId: undefined, backendSessionId: UUID(8), accountId: 'agy-0a0a0a0a0a0a' });
    put(5, { backend: 'codex', backendSessionId: 'thr-25', accountId: 'acct-c25' });
    const kept = (n) => fs.existsSync(path.join(WC.META, `cw-2-${n}.json.stopped`));
    const nextBoot = async () => { let r = []; await quiet(async () => { r = await api(WC).stoppedSessions(); }); return r; };
    // the CLI's own answer to a resume it cannot load (scripts/test-resume-breaker.mjs's stub — that suite's breaker reads it):
    // a stream-json error RESULT on stdout, then exit 1 — a «turn end» for the stdout consumer
    const FAILED = { type: 'result', subtype: 'error_during_execution', is_error: true, errors: ['No conversation found with session ID: ' + CID(8)] };
    const RAN = { type: 'result', subtype: 'success', is_error: false, session_id: CID(8) };
    const claudeS = { backend: 'claude', claudeSessionId: CID(8), backendSessionId: CID(8), name: 'Resumed 1' };
    const agyS = (stop) => ({ backend: 'antigravity', backendSessionId: UUID(8), _promptStopReason: stop });
    const forkLive = { backend: 'claude', claudeSessionId: CID(9), _forkRequested: true, _forkSourceId: CID(9), name: 'A fork of 2' };
    // CONTROL first (rule (b)): before any turn end, with no sweep, a next boot lists the stale rows, the old accounts on them
    const pre = await nextBoot();
    ok(gateOf(pre.some((x) => x.backendSessionId === CID(8) && x.accountId === 'sub-old-1')) && gateOf(pre.some((x) => x.backendSessionId === UUID(8))) && gateOf(pre.some((x) => x.backendSessionId === 'thr-25')) && verdictOf(kept(1)),
      '§10 (2) CONTROL: before any turn end and with no sweep, the copies stand — a next boot lists the old rows (the old accounts on them): the stale rows this cure removes are really there', pre.map((x) => x.name));
    const A2 = api(WC, { active: new Map([['sess-c', claudeS], ['sess-f', forkLive]]) });
    // a FAILED resume's end and an ACP prompt ended in 'error' — then another harness's session with the same id and a live pending
    // fork — while every copy still stands
    const gFail = await A2.consumeKeptOf(claudeS, FAILED), gAgyErr = await A2.consumeKeptOf(agyS('error'));
    const gOther = await A2.consumeKeptOf({ backend: 'codex', backendSessionId: CID(8) }), gFork = await A2.consumeKeptOf(forkLive, RAN);
    const mid = await nextBoot();
    ok(gFail === null && gAgyErr === null && gateOf(kept(1)) && gateOf(kept(4)) && gateOf(mid.some((x) => x.backendSessionId === CID(8) && x.accountId === 'sub-old-1' && x.name === 'Resumed 1')) && verdictOf(mid.some((x) => x.backendSessionId === UUID(8) && x.accountId === 'agy-0a0a0a0a0a0a')),
      '§10 (2) a FAILED resume keeps its copy: the CLI\'s error result («No conversation found…», is_error) and an ACP prompt ended in \'error\' consume nothing — the next boot still lists each row with its name and its account', { gFail, gAgyErr, mid: mid.map((x) => [x.name, x.accountId]) });
    ok(gOther === null && gFork === null && gateOf(kept(1)) && verdictOf(kept(2)), '§10 (2) another harness\'s session carrying the same id, and a live pending fork (a borrowed id), consume nothing', { gOther, gFork });
    // turns that ended WELL: a claude success result, an ACP end_turn, codex's task_complete (its one call — no record)
    const gRan = await A2.consumeKeptOf(claudeS, RAN), gAgy = await A2.consumeKeptOf(agyS('end_turn')), gCodex = await A2.consumeKeptOf({ backend: 'codex', backendSessionId: 'thr-25' });
    const after = await nextBoot();
    ok(gRan === 'cw-2-1' && gAgy === 'cw-2-4' && gCodex === 'cw-2-5' && !kept(1) && !kept(4) && !kept(5) && !after.some((x) => [CID(8), UUID(8), 'thr-25'].includes(x.backendSessionId)) && verdictOf(after.some((x) => x.backendSessionId === CID(9) && x.name === 'Resumed 2')),
      '§10 (2) a resume that RAN — its turn ended well (claude success, ACP end_turn, codex task_complete) — consumes its conversation\'s copy at once: the next boot lists no stale row for it; the untouched conversation\'s stays', { gRan, gAgy, gCodex, after: after.map((x) => x.name) });
    // PURE: the one predicate
    ok(gateOf(BRm.turnRan(RAN, claudeS)) && !BRm.turnRan(FAILED, claudeS) && !BRm.turnRan({ type: 'result', subtype: 'error_max_turns', is_error: false }, claudeS) && gateOf(BRm.turnRan(null, { backend: 'codex' }))
        && !BRm.turnRan(null, agyS('error')) && !BRm.turnRan(null, agyS('cancelled')) && gateOf(BRm.turnRan(null, agyS('end_turn'))) && verdictOf(BRm.turnRan(undefined, null)),
      '§10 (2) turnRan (PURE): a claude result proves the resume only as a success; an ACP prompt only when it ended neither in \'error\' nor \'cancelled\' (agy can cancel before its agent answered); codex\'s task_complete (no record) does');
    // the WIRING, as the LAWS it holds — by behaviour, never one line's text (another unit rewrites these lines around them:
    // the .412 block's third checkpoint went red on an exact pin of codex's call)
    // (a) server.js's ONE turn-end entry — ITS OWN SOURCE, read out of server.js and run over stand-ins: the delivery steps
    //     first and unchanged (the pool engine gets the session and the record, the ladder the session), the consume LAST with
    //     the record; a consume that throws or rejects is warned by name and skips nothing before it; a ladder that throws
    //     skips the consume no more than before
    const entry = turnEndEntryOf(read('server.js'));
    ok(typeof entry === 'function', '§10 (2) ANCHOR: server.js declares its turn-end entry `noteTurnEnd` once, at the top level (the law below runs its own source)');
    if (typeof entry === 'function') {
      const e1 = entry(), e2 = entry({ consume: () => { throw new Error('consume down'); } }), e3 = entry({ consume: () => Promise.reject(new Error('consume rejected')) }), e4 = entry({ deliverThrows: true });
      await tick(0);
      const kinds = (e) => e.calls.map((c) => c[0]);
      // the delivery steps (whatever their order — test-notify-retry pins that) ran with their arguments as before; the consume is LAST
      const steps = (e) => { const c = e.calls; const en = c.find((x) => x[0] === 'engine'), dl = c.find((x) => x[0] === 'deliver'), co = c[c.length - 1];
        return !!en && en[1] === e.S && en[2] === e.M && !!dl && dl[1] === e.S && !!co && co[0] === 'consume' && co[1] === e.S && co[2] === e.M && c.filter((x) => x[0] === 'consume').length === 1; };
      ok(gateOf(steps(e1)) && !e1.threw && !e1.warns.length, '§10 (2) LAW: the turn-end entry runs the pool engine (session, record) and the delivery ladder (session), and the kept-copy consume LAST with the record', kinds(e1));
      ok(gateOf(steps(e2)) && !e2.threw && gateOf(e2.warns.some((w) => w.includes('[kept] turn-end consume failed: consume down'))) && gateOf(steps(e3)) && !e3.threw && verdictOf(e3.warns.some((w) => w.includes('[kept] turn-end consume failed: consume rejected'))),
        '§10 (2) LAW: a consume that THROWS or REJECTS is warned by name and skips nothing before it — the engine and the ladder ran, nothing escapes the entry', { e2: [kinds(e2), e2.warns], e3: e3.warns });
      ok(gateOf(steps(e4)) && !e4.threw && verdictOf(e4.warns.some((w) => w.includes('deliver down'))), '§10 (2) LAW: a ladder that throws is warned and the consume still runs last (it skips nothing after it either)', [kinds(e4), e4.warns]);
      // RED CONTROL (rule (b)): the same runner over a PLANTED entry that consumes first and guards nothing — the law sees both
      const bad = entryRunner('(s, m) => { consumeKeptOf(s, m); noteTurnEndEngine(s, m); deliver.noteTurnEnd(s); }');
      const b1 = bad(), b2 = bad({ consume: () => { throw new Error('consume down'); } });
      ok(!steps(b1) && !!b2.threw && !b2.calls.some((x) => x[0] === 'engine'), '§10 (2) LAW RED CONTROL: a planted entry that consumes FIRST fails the order, and its unguarded throw skips the engine and escapes', [kinds(b1), kinds(b2), String(b2.threw)]);
    }
    // the consume the entry calls IS boot-restore's: server.js destructures consumeKeptOf from boot-restore's create, at its top level
    const TOP = serverTopOf(read('server.js')) || [], SVsrc = read('server.js');
    const wired = TOP.some((n) => n.type === 'VariableDeclaration' && n.declarations.some((d) => d.id && d.id.type === 'ObjectPattern' && d.id.properties.some((p) => p.key && p.key.name === 'consumeKeptOf' && p.value && p.value.name === 'consumeKeptOf')
      && d.init && /^require\('\.\/src\/server\/boot-restore\.js'\)\.create\(/.test(SVsrc.slice(d.init.start, d.init.end))));
    ok(verdictOf(wired), '§10 (2) WIRING: server.js takes consumeKeptOf from boot-restore\'s own create (a merge that drops it leaves every turn end a caught ReferenceError — nothing consumed, said only as a warning)');
    // (b) the consumers hand each turn end as their harness ends it — driven, records in, the engine stand-in's view out
    const sinks = () => ({ feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
    const seenA = [], sA = { backend: 'opencode', backendSessionId: 'ses_a5a4', buffer: '', clients: new Map() };
    let feedA = null;
    require(path.join(REPO, 'src/server/stdout/acp-events.js')).create({ engine: { noteTurnEnd: (s) => seenA.push(s._promptStopReason) } }).attach(sA, 'pA', { onData: (cb) => { feedA = cb; } }, sinks());
    const ACP_ENDS = ['error', 'end_turn', 'cancelled', 'max_tokens', 'refusal'];
    for (const stop of ACP_ENDS) feedA(J({ type: 'acp', kind: 'prompt_end', stopReason: stop, ts: new Date().toISOString() }) + '\n');
    ok(J(seenA) === J(ACP_ENDS) && J(ACP_ENDS.map((x) => BRm.turnRan(null, { _promptStopReason: x }))) === J([false, true, false, true, true]) && verdictOf(BRm.turnRan(null, { _promptStopReason: null })),
      '§10 (2) ACP: each prompt_end is a turn end whose stop is STAMPED on the session before the entry sees it — error and cancelled prove no resume, end_turn / max_tokens / refusal ran (the conversation answered), an end naming none counts as ran', seenA);
    const seenC = [], sC = { backend: 'codex', backendSessionId: 'thr-a5a4', buffer: '', clients: new Map(), mode: 'chat' };
    let feedC = null;
    let endsC = 0;
    require(path.join(REPO, 'src/server/stdout/codex-events.js')).create({ engine: { noteTurnEnd: () => { endsC++; } } }).attach(sC, 'pC', { onData: (cb) => { feedC = cb; } }, sinks());
    for (const t of ['task_started', 'turn_aborted', 'task_failed', 'task_complete']) { feedC(J({ type: 'event_msg', payload: { type: t } }) + '\n'); seenC.push(endsC); }
    ok(J(seenC) === J([0, 1, 1, 2]) && gateOf(BRm.turnRan({ type: 'event_msg', payload: { type: 'task_complete' } }, sC)) && verdictOf(BRm.turnRan(undefined, sC)) && !BRm.turnRan({ type: 'event_msg', payload: { type: 'turn_aborted' } }, sC),
      '§10 (2) codex: task_complete AND an aborted turn are turn ends (B-60a0 U4: an aborted one ends its per-turn state at its own record, as the claude reader ends every result) — but only task_complete proves the resume ran (turnRan refuses an aborted record, as the claude interrupted result); a failed turn calls nothing — the copy stays', seenC);
    const seenL = [], stub = () => { };
    const CL = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js')).create({
      activeSessions: new Map(), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub,
      noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
      engine: new Proxy({ _vsuPending: new Map(), armWorkflowUsageWatcher: stub, kickPoolEval: stub, markLimitBanner: stub, maybeRepinLockedModel: stub, maybeStopOnFallback: stub, notePoolAuthFailure: stub, modelsMatch: () => false,
        noteServedModel: stub, noteModelFallback: stub, noteSessionProduced: stub, noteTurnEnd: (s, r) => seenL.push(r), recordRateLimitEvent: stub, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub } },
        { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }),
    });
    const ptyL = { data: null, onData(cb) { ptyL.data = cb; }, onExit: stub };
    const sL = { mode: 'chat', backend: 'claude', cwd: '/srv/u/two', sockName: 'cw-a5a4-l', buffer: '', createdAt: Date.now(), _normalizer: { processLive: stub, listeners: [] } };
    await quiet(async () => {
      CL.attach(sL, 'pL', ptyL, { feedLive: stub, broadcastActiveSessions: stub, readSessionMeta: () => ({}), writeSessionMeta: stub, updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub, broadcastToSession: stub });
      ptyL.data(J(FAILED) + '\n'); ptyL.data(J(RAN) + '\n');
    });
    ok(seenL.length === 2 && gateOf(seenL[0]) && seenL[0].is_error === true && J(seenL[0].errors) === J(FAILED.errors) && gateOf(seenL[1]) && seenL[1].subtype === 'success' && !BRm.turnRan(seenL[0], sL) && verdictOf(BRm.turnRan(seenL[1], sL)),
      '§10 (2) claude: every result is a turn end that hands its OWN record — a failed resume\'s error result reaches the entry as such (turnRan refuses it), a success proves the resume', seenL.map((r) => r && [r.subtype, r.is_error]));
    ok(verdictOf(read('scripts/test-resume-breaker.mjs').includes("process.stdout.write(JSON.stringify({ type: 'result', subtype: 'error_during_execution', is_error: true, errors: [msg] }) + '\\\\n');")),
      '§10 (2) the failed-resume record above is the stub\'s own (test-resume-breaker: what the CLI answers to a resume it cannot load)');
    // (c) the consume's own failure is SAID (主开发's first should): an unlink refused for a reason other than «already gone» is warned
    //     by name — the copy forgotten here, the file left, the next boot lists it again; a copy already gone is no news
    put(6, { claudeSessionId: CID(6) }); put(7, { claudeSessionId: CID(5) }); put(8, { claudeSessionId: CID(3) });
    const A6 = api(WC);
    // a session on a PAIRED machine ends a turn well: its address names no machine, the copy is this machine's — nothing consumed;
    // the same conversation run HERE consumes it
    const SSH = { backend: 'claude', claudeSessionId: CID(3), host: 'gpu-box-1' }, DIAL = { backend: 'claude', claudeSessionId: CID(3), host: 'h-dial-1', _dialDeviceId: 'dev-1' };
    const gPaired = [await A6.consumeKeptOf(SSH, RAN), await A6.consumeKeptOf(DIAL, RAN)];
    const swept = await api(WC, { active: new Map([['sess-ssh', SSH], ['sess-dial', DIAL]]) }).stoppedSessions();   // the SWEEP road, the same predicate
    const keptPaired = kept(8) && swept.some((x) => x.backendSessionId === CID(3));
    const gHere = await A6.consumeKeptOf({ backend: 'claude', claudeSessionId: CID(3), host: 'local' }, RAN);
    ok(J(gPaired) === J([null, null]) && gateOf(keptPaired) && gHere === 'cw-2-8' && !kept(8) && gateOf(BRm.pairedSession(SSH)) && gateOf(BRm.pairedSession(DIAL)) && !BRm.pairedSession({ host: 'local' }) && !BRm.pairedSession({ backend: 'claude' }),
      '§10 (2) a session on a PAIRED machine (an ssh session\'s host, a dial session\'s host + device) consumes nothing — at a turn end OR in the sweep: the kept copy is this machine\'s socket and the address names no machine; the same conversation run here (host local) consumes it', { gPaired, gHere });
    await A6.stoppedSessions();
    fs.unlinkSync(path.join(WC.META, 'cw-2-7.json.stopped'));   // gone before its consume: ENOENT
    const realUnlink = fs.unlink;
    fs.unlink = (f, cb) => (String(f).endsWith('cw-2-6.json.stopped') ? cb(Object.assign(new Error('resource busy'), { code: 'EBUSY' })) : realUnlink(f, cb));
    let g6 = null, g7 = null;
    let said = [];
    try { said = await quiet(async () => { g6 = await A6.consumeKeptOf({ backend: 'claude', claudeSessionId: CID(6) }, RAN); g7 = await A6.consumeKeptOf({ backend: 'claude', claudeSessionId: CID(5) }, RAN); }); } finally { fs.unlink = realUnlink; }
    const next6 = await nextBoot();
    ok(g6 === 'cw-2-6' && g7 === 'cw-2-7' && gateOf(kept(6)) && gateOf(said.some((l) => l.includes('[kept] cw-2-6: its stopped copy could not be removed (EBUSY) — it stays on disk and the next boot reads it again'))) && !said.some((l) => l.includes('cw-2-7'))
        && verdictOf(next6.some((x) => x.backendSessionId === CID(6))),
      '§10 (2) an unlink the disk refuses (EBUSY) is WARNED by name — the copy forgotten, the file left, the next boot lists it again; a copy already gone (ENOENT) says nothing', { g6, g7, said });
    fs.rmSync(path.join(WC.META, 'cw-2-6.json.stopped'), { force: true });
    // MUTANTS RED — each plant proven first: the guard, spelled once; the consume, spelled once
    const BS2 = read('src/server/boot-restore.js'), GUARD = '  if (!turnRan(rec, session)) return null;\n';
    const TAKE = '  keptStopped.delete(k);\n';
    ok(BS2.split(GUARD).length === 2 && BS2.split(TAKE).length === 2, '§10 (2) ANCHORS: the turn-end guard and the consume, each spelled once (the controls below plant there)');
    if (BS2.split(GUARD).length === 2 && BS2.split(TAKE).length === 2) {
      const MM = mutantCopies('dead-socket-a5a4-2', REPO);
      const mk = (M3, live) => M3.create({ rootDir: WC.d, PORT: 0, BUFFERS_DIR: WC.BUF, META_DIR: WC.META, SOCKETS_DIR: WC.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
        activeSessions: live, sessionCounterRef: { value: 0 }, attachToDtach: () => {}, setupSessionPty: () => {}, readSessionMeta: () => ({}), writeSessionMeta: () => {}, deleteSessionMeta: () => {},
        broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => {} });
      put(3, { claudeSessionId: CID(7) });
      const s3 = { backend: 'claude', claudeSessionId: CID(7), backendSessionId: CID(7) };
      const gu = await mk(MM.load('src/server/boot-restore.js', editAnchor(BS2, GUARD, '', "src/server/boot-restore.js"), 'turn-end-unguarded'), new Map()).consumeKeptOf(s3, { ...FAILED, errors: ['No conversation found with session ID: ' + CID(7)] });
      const afterU = await nextBoot();
      ok(gu === 'cw-2-3' && !afterU.some((x) => x.backendSessionId === CID(7)), 'MUTANT RED: a consume without the turnRan guard takes a FAILED resume\'s copy (r1\'s loss again: its name and account gone)', { gu, rows: afterU.map((x) => x.name) });
      put(3, { claudeSessionId: CID(7) });
      const gm = await mk(MM.load('src/server/boot-restore.js', editAnchor(BS2, TAKE, '  return null;\n', "src/server/boot-restore.js"), 'turn-end-takes-nothing'), new Map()).consumeKeptOf(s3, { ...RAN, session_id: CID(7) });
      const afterM = await nextBoot();
      ok(gm === null && verdictOf(afterM.some((x) => x.backendSessionId === CID(7) && x.accountId === 'sub-old-3')), 'MUTANT RED: a boot-restore whose turn end takes nothing leaves the ended resume\'s stale row (and its old account) for the next boot', afterM.map((x) => x.name));
    }
    try { fs.rmSync(WC.d, { recursive: true, force: true }); } catch { }
  }
  // (9) a pending fork's copy an earlier boot kept is swept by the next boot; the parent's stays
  const W = world('fork9');
  const pf = { webuiSessionId: 'sess-9-1', backend: 'claude', mode: 'chat', name: 'Fork never named', cwd: '/srv/u/fork', claudeSessionId: CID(4), forkRequested: true, forkSourceId: CID(4), status: 'stopped', stoppedAt: 1793300000500, stopReason: 'dead-socket-at-boot' };
  const pp = { webuiSessionId: 'sess-9-2', backend: 'claude', mode: 'chat', name: 'Its parent', cwd: '/srv/u/fork', claudeSessionId: CID(4), status: 'stopped', stoppedAt: 1793300000400, stopReason: 'dead-socket-at-boot' };
  spoke(CID(4), '/srv/u/fork');
  fs.writeFileSync(path.join(W.META, 'cw-9-1.json.stopped'), J(pf)); fs.writeFileSync(path.join(W.META, 'cw-9-2.json.stopped'), J(pp));
  const notes = [];
  let rows9 = [];
  await quiet(async () => { rows9 = await api(W, { notes }).stoppedSessions(); await tick(30); });
  const gone9 = await goneWithin(path.join(W.META, 'cw-9-1.json.stopped'));
  ok(!rows9.some((x) => x.name === 'Fork never named') && gateOf(rows9.some((x) => x.name === 'Its parent')) && gone9 && gateOf(fs.existsSync(path.join(W.META, 'cw-9-2.json.stopped'))) && gateOf(notes.some((l) => /^kept copies: a pending fork's copy swept \(nothing to resume: cw-9-1\)/.test(l))) && !notes.some((l) => /^dead sockets: /.test(l)),
    '§10 (9) the NEXT boot sweeps a pending fork\'s kept copy (its own id never arrived — nothing resumes it, nothing consumed it), says so; its parent\'s copy stays', { rows: rows9.map((x) => x.name), notes, forkCopyGone: gone9, parentCopyKept: fs.existsSync(path.join(W.META, 'cw-9-2.json.stopped')) });
  const BSRC = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const SWEEP = "      if (restoredForkPending(m)) { fs.promises.unlink(path.join(META_DIR, f)).catch((err) => saidUnlinkFailure(sockFile, err)); say(`kept copies: a pending fork's copy swept (nothing to resume: ${sockFile})`); continue; }\n";
  ok(BSRC.split(SWEEP).length === 2, '§10 (9) ANCHOR: the sweep, spelled once');
  try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
});

await section('§11 B-a5a4 follow-up (主开发\'s reading of b4e2af305): one precedence, the account named, no door that always refuses, the rescue on the server\'s message', async () => {
  const RS = require(path.join(REPO, 'src/routes/sessions.js'));
  const RSRC = read('src/routes/sessions.js');
  const M = mutantCopies('dead-socket-keeps-chat-meta', REPO);
  // (1) ONE PRECEDENCE FOR ONE QUESTION: the seam answers what the page's merge (mergeKeptStopped) answers for the same rows,
  // over the sweep's rows AS DISCOVERED (r2: a merged row's account may be an older copy's). agy: the row names the account root
  // that lists it (B), the kept copy an older A ⇒ B, as the page says
  const ka = (accountId, o = {}) => ({ backend: 'antigravity', sessionId: UUID(7), backendSessionId: UUID(7), status: 'stopped', stopReason: 'dead-socket-at-boot', accountId, kept: 'cw-7-x', ...o });
  const sweep = [ka('agy-bbbbbbbbbbbb', { kept: undefined, stopReason: undefined })], keptA = [ka('agy-aaaaaaaaaaaa')];
  const pageSays = (rows, k, id) => { const m = RS.mergeKeptStopped(rows.map((r) => ({ ...r })), k).find((r) => r.backendSessionId === id); return m && m.status === 'stopped' ? m.accountId : null; };
  const seamOf = (Mod, rows, k = keptA, backend = 'antigravity', id = UUID(7)) => Mod.heldAccountOfNow(backend, id, { rows, stopped: async () => k });
  const s1 = await seamOf(RS, sweep);
  ok(gateOf(s1) && s1.accountId === 'agy-bbbbbbbbbbbb' && s1.accountId === pageSays(sweep, keptA, UUID(7)) && sweep[0].kept === undefined && sweep[0].stopReason === undefined,
    '§11 (1) ONE PRECEDENCE: the seam bills the account the page\'s merge names (the agy row\'s own root, B) — never the kept copy\'s A; the sweep\'s rows are merged on a COPY (untouched)', { s1, page: pageSays(sweep, keptA, UUID(7)), sweep0: sweep[0] });
  // the readers' claude scene (r2): a claude row carries no account of its own; a sweep merged an older copy (B) into it, the copy
  // kept since names A — over the DISCOVERED row the seam says A, as the page's next merge does; over the merged row B would win
  const kr = (accountId, o = {}) => ({ backend: 'claude', sessionId: CID(7), backendSessionId: CID(7), status: 'stopped', stopReason: 'dead-socket-at-boot', accountId, kept: 'cw-7-x', ...o });
  const discovered = [kr(null, { kept: undefined, stopReason: undefined })], keptNow = [kr('sub-aaaaaaaaaaaa')];
  const mergedOld = RS.mergeKeptStopped(discovered.map((r) => ({ ...r })), [kr('sub-bbbbbbbbbbbb')]);
  const s3 = await seamOf(RS, discovered, keptNow, 'claude', CID(7)), s3m = await seamOf(RS, mergedOld, keptNow, 'claude', CID(7));
  ok(gateOf(s3) && s3.accountId === 'sub-aaaaaaaaaaaa' && s3.accountId === pageSays(discovered, keptNow, CID(7)) && gateOf(s3m) && s3m.accountId === 'sub-bbbbbbbbbbbb',
    '§11 (1) r2: over the DISCOVERED claude row the seam takes the copy kept now (A, the page\'s next merge); over an already merged row the older copy (B) would win — so the sweep hands the seam its rows BEFORE the merge', { s3, s3m });
  // B-891e (the sweep's rows are built in its worker): the order lives in sessions-assemble — the stopped rows kept AS DISCOVERED,
  // then the kept copies merged — and the route hands the held keys' discovered rows to the seam (out.heldDisc)
  const ASM = fs.readFileSync(path.join(REPO, 'src/sessions-assemble.js'), 'utf8'), iD = ASM.indexOf('(discovered.get(k) || discovered.set(k, []).get(k)).push(seamFieldsOf(r))'), iM = ASM.indexOf('try { mergeKeptStopped(sessions, kept); }', Math.max(0, iD));
  ok(iD > 0 && iM > iD && gateOf(RSRC.includes('  const swept = rows === undefined ? _sweptStopped : rows;')) && verdictOf(RSRC.includes('_sweptStopped = Array.isArray(out.heldDisc) ? out.heldDisc : null;')), 'WIRING (§11 (1) r2/r3): the sweep keeps its rows as discovered BEFORE the merge, and the seam reads them by default (the held keys\' ones, handed back by the sweep)');
  // r3: the SWEEP's own order, driven — sweepMerge hands the seam the rows AS DISCOVERED, then merges the copies in
  RS.sweepMerge(discovered.map((r) => ({ ...r })), [kr('sub-bbbbbbbbbbbb')]);
  const s4 = await RS.heldAccountOfNow('claude', CID(7), { stopped: async () => keptNow });
  const SWM = '  _heldRows = rows; _sweptStopped = discovered;';
  ok(RSRC.split(SWM).length === 2, 'ANCHOR: what the sweep hands the seam, spelled once');
  const Mw = M.load('src/routes/sessions.js', editAnchor(RSRC, SWM, '  _heldRows = rows; _sweptStopped = rows;', "src/routes/sessions.js"), 'swept-merged');
  Mw.sweepMerge(discovered.map((r) => ({ ...r })), [kr('sub-bbbbbbbbbbbb')]);
  const s4m = await Mw.heldAccountOfNow('claude', CID(7), { stopped: async () => keptNow });
  ok(gateOf(s4) && s4.accountId === 'sub-aaaaaaaaaaaa' && gateOf(s4m) && s4m.accountId === 'sub-bbbbbbbbbbbb', '§11 (1) r3: THE SWEEP DRIVEN — after a sweep that merged an older copy (B), the seam takes the copy kept now (A); MUTANT RED: the sweep handing its MERGED rows ⇒ B (the delta read\'s scene)', { s4, s4m });
  // r3: a read-back that hangs past its bound ⇒ the sweep's MERGED rows answer, never the discovered row alone
  const s5 = await RS.heldAccountOfNow('claude', CID(7), { stopped: () => new Promise(() => { }), boundMs: 30 });
  ok(gateOf(s5) && s5.accountId === 'sub-bbbbbbbbbbbb', '§11 (1) r3: the kept copies cannot be read in time ⇒ the sweep\'s merged rows (the copy as of the sweep) — never the discovered claude row alone (no account: the default login)', s5);
  RS._noteSweptRows(null);
  const s2 = await seamOf(RS, [ka('agy-bbbbbbbbbbbb', { status: 'live', kept: undefined })]);
  ok(gateOf(s2) && s2.accountId === 'agy-aaaaaaaaaaaa', '§11 (1) …a stale snapshot\'s LIVE row is no fact about now: the kept copy answers (the page shows the conversation live — no Resume there)', s2);
  const MERGE = '  return heldAccountOf(backend, id, mergeKeptStopped(stoppedRows, Array.isArray(kept) ? kept : [])) || ownLoginOf(backend, Array.isArray(kept) ? kept : [], accounts);';
  ok(RSRC.split(MERGE).length === 2, 'ANCHOR: the seam\'s merge, spelled once');
  const m1 = await seamOf(M.load('src/routes/sessions.js', editAnchor(RSRC, MERGE, '  return heldAccountOf(backend, id, [...(Array.isArray(kept) ? kept : []), ...(rows || [])]);', "src/routes/sessions.js"), 'kept-first'), sweep);
  ok(gateOf(m1) && m1.accountId === 'agy-aaaaaaaaaaaa', 'MUTANT RED: the kept rows first (the tip\'s) ⇒ the seam bills A while the page names B', m1);
  // (2) the refusal NAMES the account that holds it — its row's name; the machine's own login in the harness's billing word
  const kg = { backend: 'antigravity', sessionId: UUID(8), backendSessionId: UUID(8), status: 'stopped', accountId: 'agy-e0e0e0e0e0e0', kept: 'cw-8-x' };
  const accts = { get: (id) => (id === 'agy-e0e0e0e0e0e0' ? { id, name: 'Kiln notes' } : null) };
  const n1 = await RS.boundElsewhereOf('antigravity', UUID(8), 'agy-ffffffffffff', { rows: [], stopped: async () => [kg], accounts: accts });
  const n2 = await RS.boundElsewhereOf('antigravity', UUID(8), 'agy-ffffffffffff', { rows: [], stopped: async () => [{ ...kg, accountId: 'subscription' }], accounts: accts });
  ok(gateOf(n1) && !n1.words && gateOf(n2) && gateOf(n2.words) && n2.words.join() === 'name' && verdictOf(read('src/ws-create.js').includes('...(wrong.words ? { words: wrong.words } : {})')),
    '§11 cure 2: the machine\'s login is named in its billing WORD and marked `words` (the page says it in the reader\'s language); a person\'s own account name is never translated', { n1: n1 && n1.words, n2: n2 && n2.words });
  const SWp = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const ip = SWp.i18nParams({ params: { name: 'Kiln notes', other: 3 }, words: ['missing'] });
  ok(typeof SWp.i18nParams === 'function' && J(ip) === J({ name: 'Kiln notes', other: 3 }) && J(SWp.i18nParams({})) === J({}) && verdictOf(/for \(const k of \(i && Array\.isArray\(i\.words\) \? i\.words : \[\]\)\) if \(typeof p\[k\] === 'string'\) p\[k\] = t\(p\[k\]\);/.test(read('src/lib/stopped-why.js'))),
    '§11 cure 2: i18nParams says only the params named in `words` through t(), the rest as they are');
  ok(gateOf(n1) && n1.params.name === 'Kiln notes' && n1.message === 'this conversation lives in the store of the account «Kiln notes» — it can be resumed only on that account' && gateOf(n2) && n2.params.name === 'Google login' && verdictOf(/\{name\}/.test(RS.BOUND_ELSEWHERE)),
    '§11 (2) the refusal names the account that holds the conversation ({name}: its row\'s name; the machine\'s login in agy\'s billing word)', { n1, n2 });
  const n3 = await RS.boundElsewhereOf('antigravity', UUID(8), 'agy-ffffffffffff', { rows: [], stopped: async () => [{ ...kg, accountId: 'agy-dddddddddddd' }], accounts: accts });
  const n4 = await RS.boundElsewhereOf('antigravity', UUID(8), 'agy-ffffffffffff', { rows: [], stopped: async () => [kg], accounts: { get: () => { throw new Error('the store is busy'); } } });
  ok(gateOf(n4) && n4.code === undefined && n4.refuse === RS.BOUND_ELSEWHERE, 'r3: an accounts store that THROWS says nothing about the holder (never «deleted») — the refusal names it as it can', n4);
  ok(gateOf(n3) && n3.code === 'resume-account-gone' && n3.message === RS.ACCT_GONE_BOUND && !n3.params, '§11 (2) r2: the account that holds it was DELETED ⇒ the deleted-account sentence (resume-account-gone), never «resume it on» an account that is gone', n3);
  // r2: the ONE account a resume goes to — an account-bound harness resumes on the account that HOLDS it, whatever the saved pick says
  const SWm = await import(pathToFileURL(path.join(REPO, 'src/lib/stopped-why.js')).href);
  const hrow = { backend: 'antigravity', backendSessionId: UUID(8), sessionId: UUID(8), status: 'stopped', accountId: 'agy-e0e0e0e0e0e0' };
  ok(SWm.resumeAccountOf('agy-ffffffffffff', [hrow], 'antigravity', UUID(8), { bound: true }) === 'agy-e0e0e0e0e0e0' && SWm.resumeAccountOf('agy-ffffffffffff', [hrow], 'antigravity', UUID(8)) === 'agy-ffffffffffff'
    && SWm.resumeAccountOf('agy-ffffffffffff', [], 'antigravity', UUID(8), { bound: true }) === 'agy-ffffffffffff' && SWm.resumeAccountOf(undefined, [{ ...hrow, accountId: 'subscription' }], 'antigravity', UUID(8), { bound: true }) === 'subscription',
    '§11 (2) r2: bound ⇒ the row\'s account over a stale saved pick (a logged-in stale pick had no bar and no door — refused on every press); no row ⇒ the saved pick; not bound ⇒ as before; the machine\'s own login held ⇒ it', '');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  ok(gateOf(zhSays(RS.BOUND_ELSEWHERE).includes('{name}') && ZH.includes(`  "${RS.BOUND_ELSEWHERE}": ${JSON.stringify(zhSays(RS.BOUND_ELSEWHERE))},`)) && verdictOf(JA.includes(`  "${RS.BOUND_ELSEWHERE}": "この会話はアカウント「{name}」自身の保存先にあります — そのアカウントでのみ再開できます",`)),
    '§11 (2) …in zh and ja, the name kept as {name}');
  // (2) the Resume bar's switch offers no account the server refuses: a conversation held by ONE account's own store
  const RA = require(path.join(REPO, 'src/resume-account.js')), RASRC0 = read('src/resume-account.js');
  const sub = (id, name, o = {}) => ({ id, name, backend: 'antigravity', type: 'subscription', loggedIn: true, ...o });
  const roster = [sub('agy-aaaaaaaaaaaa', 'A', { loggedIn: false, loginState: { state: 'logged-out' } }), sub('agy-bbbbbbbbbbbb', 'B'), sub('agy-cccccccccccc', 'C')];
  const sw = (Mod, heldBy, account = 'agy-aaaaaaaaaaaa') => { const v = Mod.resumeAccountVerdict({ pinned: { account, backend: 'antigravity', heldBy }, accounts: roster, loginStates: null, defaults: { machineLogin: { loggedIn: true } } }); const d = (v.doors || []).find((x) => x.kind === 'switch'); return v.ok ? 'ok' : (d ? d.to.map((x) => x.id).join() : '(none)'); };
  const free = sw(RA, undefined), held = sw(RA, 'agy-aaaaaaaaaaaa'), stale = sw(RA, 'agy-bbbbbbbbbbbb');
  // cure 2: the EMPTY switch of a held conversation says why (another account cannot help) — never «add one in Manage agents»
  const vOf = (heldBy) => RA.resumeAccountVerdict({ pinned: { account: 'agy-aaaaaaaaaaaa', backend: 'antigravity', heldBy }, accounts: roster, loginStates: null, defaults: { machineLogin: { loggedIn: true } } });
  const wHeld = RA.resumeAccountWords(vOf('agy-aaaaaaaaaaaa')), wFree = RA.resumeAccountWords({ ...vOf(undefined), doors: [{ kind: 'switch', to: [] }] });
  ok(vOf('agy-aaaaaaaaaaaa').held === true && wHeld.none === 'This conversation lives in this account’s own store — no other account can run it.' && gateOf(/Log in to A again|Open A in Manage agents/.test(wHeld.relogin || ''))
    && wFree.none === 'No other account can run it right now — add one in Manage agents.' && RA.resumeAccountWords(vOf('agy-bbbbbbbbbbbb')).none === null,
    '§11 cure 2: a held conversation whose own account is logged out says another account cannot help (its re-login door stays); a free one keeps «add one in Manage agents»; a stale pick still offers the holder', { wHeld, wFree });
  // cure 3 (主开发's words on d7654c726): no door that always refuses — the words decide whether the switch is DRAWN (PURE)
  const gone = (Mod, heldBy = 'agy-dddddddddddd') => { const v = Mod.resumeAccountVerdict({ pinned: { account: 'agy-dddddddddddd', backend: 'antigravity', heldBy }, accounts: roster, loginStates: null, defaults: { machineLogin: { loggedIn: true } } }); return { v, w: Mod.resumeAccountWords(v) }; };
  const doorsOf = (Mod) => ({ held: Mod.resumeAccountWords(vOf('agy-aaaaaaaaaaaa')).switchDoor, free: Mod.resumeAccountWords({ ...vOf(undefined), doors: [{ kind: 'switch', to: [] }] }).switchDoor, stale: Mod.resumeAccountWords(vOf('agy-bbbbbbbbbbbb')).switchDoor, gone: gone(Mod).w.switchDoor });
  const D3 = doorsOf(RA), G3 = gone(RA), G3free = gone(RA, null);   // null, never undefined: undefined takes the default (held)
  ok(D3.held === false && D3.free === true && D3.stale === true && D3.gone === false && vOf('agy-bbbbbbbbbbbb').held === undefined && vOf('agy-aaaaaaaaaaaa').held === true,
    '§11 cure 3: a HELD conversation with nothing to offer gets NO switch door (held, and held by a deleted account); a free one and a stale pick keep theirs; `held` only when the pinned account IS the holder', { D3, staleHeld: vOf('agy-bbbbbbbbbbbb').held });
  ok(G3free.v.why === 'missing-account' && G3free.v.held === undefined && G3free.w.sentence === 'The account this conversation resumes on was removed, so it can’t resume until you pick another.' && G3free.w.switchDoor === true,
    '§11 cure 3 r2 (the other side): a NOT-held conversation whose account was deleted keeps «…until you pick another» and its switch door', G3free.w);
  ok(G3.v.why === 'missing-account' && G3.v.held === true && G3.w.sentence === 'The account this conversation lived in was removed — the conversation stays in that account’s own store, so no other account can resume it.' && G3.w.none === null && G3.w.relogin === null,
    '§11 cure 3 r2: a held conversation whose account was DELETED says so once — never «until you pick another», no second line, no door', G3.w);
  const BAR = read('src/lib/resume-account-bar.js');
  ok(gateOf(BAR.includes('  if (words.switchDoor) doors.append(swBtn);')) && gateOf(BAR.includes('  bar.append(note, ...(doors.childElementCount ? [doors] : []), pick);')) && BAR.split('doors.append(swBtn)').length === 2,
    'WIRING (cure 3): the bar draws the switch door only when the words say so (one append), and no empty door row');
  const SD = '    switchDoor: !(v.held && empty),\n';
  ok(RASRC0.split(SD).length === 2, 'ANCHOR: the switch door\'s decision, spelled once');
  const MD = doorsOf(M.load('src/resume-account.js', editAnchor(RASRC0, SD, '    switchDoor: true,\n', "src/resume-account.js"), 'door-always'));
  ok(MD.held === true && MD.gone === true, 'MUTANT RED: the switch door always drawn (the release\'s) ⇒ a held conversation gets a door that always refuses', MD);
  ok(gateOf(free.includes('agy-bbbbbbbbbbbb')) && gateOf(free.includes('subscription')) && held === '' && stale === 'agy-bbbbbbbbbbbb',
    '§11 (2) the switch: a harness that is not account-bound offers the others (as before); held by the pinned account ⇒ nothing to switch to (its re-login door stays); a stale on-resume account ⇒ ONLY the account that holds it', { free, held, stale });
  const RASRC = read('src/resume-account.js'), HB = '(heldBy && a.id !== heldBy) || ';
  ok(RASRC.split(HB).length === 2, 'ANCHOR: the switch\'s held-by filter, spelled once');
  const mh = sw(M.load('src/resume-account.js', editAnchor(RASRC, HB, '', "src/resume-account.js"), 'switch-any'), 'agy-aaaaaaaaaaaa');
  ok(verdictOf(mh.includes('agy-bbbbbbbbbbbb')), 'MUTANT RED: no held-by filter ⇒ the switch offers B to a conversation A holds (a door the server always refuses)', mh);
  // the page passes heldBy for an account-bound harness alone — the caps row the page reads IS the descriptor's fact
  const CAPS = require(path.join(REPO, 'src/backend-caps.js'));
  ok(gateOf(HARN.list().every((h) => !!(h.store && h.store.accountBound === true) === (CAPS.capsOf(h.id).accountBound === true))) && CAPS.capsOf('antigravity').accountBound === true,   // !!: a harness with no store (shell) is «not bound»
    '§11 (2) backend-caps accountBound (the page\'s) agrees with every descriptor\'s store.accountBound (the server\'s) — one fact, two tiers');
  const LSRC = read('src/lib/session-lifecycle.js');
  ok(gateOf(/heldBy: accountBound\(backend\) && !hostId \? keptAccountOf\(this\.sidebar\?\._allSessions, backend, backendSessionId\) : undefined \}/.test(LSRC))
    && (LSRC.match(/\{ bound: accountBound\(backend\) && !hostId \}\)/g) || []).length === 2
    && verdictOf(/\(msg\.i18n && msg\.i18n\.key \? t\(msg\.i18n\.key, i18nParams\(msg\.i18n\)\) : ''\) \|\| \(msg\.message \? t\(msg\.message\) : ''\)/.test(LSRC)),
    'WIRING (§11 (2)): the Resume verdict and the create both resume an account-bound harness on the held account (a host\'s resume aside); a sentence with a name is said from its key + params');
  ok(gateOf(read('src/server/inbox-reopen.js').includes("return { ok: false, why, ...(err && require('../window-standing.js').WAITS_FOR_WINDOW.includes(err.code) ? { code: err.code, ...(err.inId ? { inId: err.inId } : {}) } : {}), ...(err && err.i18n && err.i18n.key ? { i18n: err.i18n } : {}) };"))
    && gateOf(read('src/routes/user-todos-reply.js').includes("fail(res, 'resume_failed', (o && o.why) || 'the conversation could not be reopened', o && o.i18n ? { i18n: o.i18n } : null)"))
    && verdictOf(read('src/lib/user-todos-actions.js').includes("const why = r && r.code === 'bad_image' && r.picture ? pictureRefusalText([r.picture], t) : r && r.words && r.words.key ? t(r.words.key, r.words.params || {}) : r && r.i18n && r.i18n.key ? t(r.i18n.key, i18nParams(r.i18n)) : r && r.error ? t(r.error) : t('server unreachable');")),   // (bl-chat-b restack-411: the line also words a refused picture by its harness's numbers and a reopen's words first; the i18n road unchanged)
    'WIRING (§11 (2) r2): a For-you reply\'s refusal keeps its key + params from the create to the page (a zh / ja page says it in the reader\'s words)');
  ok(gateOf(read('src/server/inbox-reopen.js').includes("try { held = await require('../routes/sessions').heldAccountOfNow(conv.backend, conv.id); } catch { held = null; }"))
    && verdictOf(read('src/server/inbox-reopen.js').includes('if (held && held.accountId) spec.data.accountId = held.accountId;')),
    'WIRING (§11 (2) r3): the For-you reopen of an account-bound conversation goes to the account that holds it, over a stale saved pick (as the page does)');
  // (3) the rescue tests the SERVER's message — a zh/ja row for an «Account error: …» sentence never silences the bar
  ok(gateOf(/if \(\(msg\.code === 'resume-account-gone' \|\| \/\^Account error: \/\.test\(String\(msg\.message \|\| ''\)\)\) && this\.resumeAccountCheck\) \{/.test(LSRC)) && !/\/\^Account error: \/\.test\(text\)/.test(LSRC),
    '§11 (3) the failed-resume rescue\'s account re-check reads msg.message (and, for a removed account, the refusal\'s code: row B-8604), never its translation');
  // the seam's wiring: setup hands stoppedSessions to the seam — a create before the first sweep reads the copies with no opts
  let wired = null;
  try {
    RS.setup({ activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => [], BUFFERS_DIR: '/nonexistent', PERMISSION_MODES: [], hosts: null, serverSetting: () => null, stoppedSessions: async () => [kg] });
    RS._noteSweptRows(null);
    wired = await RS.heldAccountOfNow('antigravity', UUID(8));
  } catch (e) { wired = { threw: String(e && e.message) }; }
  ok(J(wired) === J({ accountId: 'agy-e0e0e0e0e0e0' }), '§11 WIRING: setup({ stoppedSessions }) is what the seam reads with no opts (the line dropped ⇒ null)', wired);
});

await section('§12 THE RE-ATTACH LADDER\'s END (主开发 r6507 / r6510) — boot-restore\'s two run-time parts: the rungs through the hub\'s starter (both must answer), and the STOPPED record kept with NOTHING removed and nothing started', async () => {
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const CS = require(path.join(REPO, 'src/server/child-starter.js'));
  const DW = require(path.join(REPO, 'src/delivery-wake.js'));
  const MUTX = mutantCopies('dsk-ladder', REPO);
  const W = world('ladder');
  const sock = W.add(31, { name: 'Ledger two', cwd: '/srv/u/ledger', backend: 'claude', mode: 'chat', claudeSessionId: CID(3), accountId: 'acct-y', taskIds: ['T-31'], effort: 'high' });
  const shell = W.add(32, { name: 'a shell', cwd: '/srv/u', backend: 'shell', mode: 'terminal' });
  const sp = path.join(W.SOCK, sock), liveMeta = path.join(W.META, sock + '.json');
  const pdir3 = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir('/srv/u/ledger')); fs.mkdirSync(pdir3, { recursive: true });   // its transcript exists: the copy's own locate keeps it
  fs.writeFileSync(path.join(pdir3, CID(3) + '.jsonl'), J({ type: 'user', sessionId: CID(3), cwd: '/srv/u/ledger', timestamp: '2026-11-30T09:00:00.000Z', message: { role: 'user', content: 'hello' } }) + '\n');
  const before = { ino: fs.statSync(sp).ino, bytes: fs.readFileSync(sp).toString('hex'), meta: fs.readFileSync(liveMeta, 'utf8') };
  const started = [];
  const active = new Map();
  const A = BRm.create({ rootDir: W.d, PORT: 0, BUFFERS_DIR: W.BUF, META_DIR: W.META, SOCKETS_DIR: W.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: (...a) => started.push(['attach', a[0]]), setupSessionPty: (...a) => started.push(['setup', a[1]]),
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(W.META, s + '.json'), 'utf8')); } catch { return null; } },
    writeSessionMeta: (s, m) => fs.writeFileSync(path.join(W.META, s + '.json'), J(m)), deleteSessionMeta: (s) => { try { fs.unlinkSync(path.join(W.META, s + '.json')); } catch {} },
    broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => {} });
  const parts = OPS.provide({});
  ok(typeof parts.socketOwnedNow === 'function' && typeof parts.keepGoneStopped === 'function', '§12 boot-restore PROVIDES its two parts through conversation-ops (no line of server.js): socketOwnedNow, keepGoneStopped');
  // (c) THE RUNGS, through the hub's starter (a fake starter answers as each tool would; nothing is spawned)
  let table = {};
  const asked = [];
  CS.setChildStarter({ run: async (bin, args) => { asked.push(bin); const a = table[bin]; return typeof a === 'function' ? a(args) : a || { code: 1, stdout: '' }; } });
  const ask = async (t) => { table = t; asked.length = 0; return parts.socketOwnedNow(sp); };
  try {
    const none = await ask({ fuser: { code: 1, stdout: '' }, pgrep: { code: 1, stdout: '' } });
    const ownerF = await ask({ fuser: { code: 0, stdout: ' 4242' } });
    const ownerG = await ask({ fuser: { code: 1, stdout: '' }, pgrep: { code: 0, stdout: '5151\n' } });
    active.set('s-own', { pty: { pid: 6161 } });
    const onlyOwn = await ask({ fuser: { code: 1, stdout: '' }, pgrep: { code: 0, stdout: '6161\n' } });
    active.delete('s-own');
    const silentF = await ask({ fuser: { timedOut: true }, pgrep: { code: 1, stdout: '' } });
    const silentG = await ask({ fuser: { code: 1, stdout: '' }, pgrep: { code: 2, stdout: '' } });
    ok(none === false && ownerF === true && ownerG === true && onlyOwn === false && silentF === null && silentG === null && verdictOf(asked.every((b) => b === 'fuser' || b === 'pgrep')),
      '§12 THE RUNGS (the restore\'s own ownedP, through the hub\'s starter): both tools\' clean «none» ⇒ nobody (false); fuser naming a holder, or pgrep naming a process that is not one of this hub\'s own attach clients ⇒ owned (true); pgrep naming only this hub\'s own attach client ⇒ nobody; a fuser with NO answer, or a pgrep with no answer ⇒ NO answer (null) — never «gone»',
      { none, ownerF, ownerG, onlyOwn, silentF, silentG });
    // RED: the release's two rungs (ownedP let pgrep's «none» stand after a silent fuser — r10889 T1 carried law 1 into ownedP itself) read a
    // silent fuser + pgrep's «none» as nobody — the ladder would END a session on it
    const BRX = require(MUTX.write('src/server/boot-restore.js', editAnchor(read('src/server/boot-restore.js'), 'if (noAnswer(r) && !(missingFirst && programMissing(r))) return null; if (!rung2) return false;', 'if (!rung2) return noAnswer(r) ? null : false;', 'src/server/boot-restore.js'), 'ladder-release-two-rungs'));
    const AX = BRX.create({ rootDir: W.d, PORT: 0, BUFFERS_DIR: W.BUF, META_DIR: W.META, SOCKETS_DIR: W.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => {}, setupSessionPty: () => {}, readSessionMeta: () => null, writeSessionMeta: () => {}, deleteSessionMeta: () => {}, broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => {} });
    void AX; table = { fuser: { timedOut: true }, pgrep: { code: 1, stdout: '' } };
    const redSilent = await OPS.provide({}).socketOwnedNow(sp);
    ok(redSilent === false, '§12 RED CONTROL (a copy: the release\'s two rungs — pgrep\'s «none» standing after a silent fuser): a fuser with no answer and pgrep\'s «none» read NOBODY — a live session the ladder could end', redSilent);
    api(W);   // the real instance provides its parts again (a later create replaces the copy's)
  } finally { CS.setChildStarter(null); }
  // (1) THE RECORD — the session left the live list first (the stopped list's live check reads it), then the record is kept
  const A2 = A; void A2;
  const BRa = BRm.create({ rootDir: W.d, PORT: 0, BUFFERS_DIR: W.BUF, META_DIR: W.META, SOCKETS_DIR: W.SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: (...a) => started.push(['attach', a[0]]), setupSessionPty: (...a) => started.push(['setup', a[1]]),
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(W.META, s + '.json'), 'utf8')); } catch { return null; } },
    writeSessionMeta: (s, m) => fs.writeFileSync(path.join(W.META, s + '.json'), J(m)), deleteSessionMeta: (s) => { try { fs.unlinkSync(path.join(W.META, s + '.json')); } catch {} },
    broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => {} });
  let r = null, rShell = null;
  const lines = await quiet(async () => {
    r = OPS.provide({}).keepGoneStopped({ id: 'sess-31', session: { sockName: sock } });
    rShell = OPS.provide({}).keepGoneStopped({ id: 'sess-32', session: { sockName: shell } });
    await BRa.stoppedSettled();
    for (let i = 0; i < 100 && !fs.existsSync(path.join(W.META, sock + '.json.stopped')); i++) await tick(10);
  });
  const k = W.json(sock + '.json.stopped');
  const rows = await BRa.stoppedSessions();
  const row = (rows || []).find((x) => x && (x.backendSessionId === CID(3) || x.sessionId === CID(3) || x.claudeSessionId === CID(3)));
  const after = { ino: fs.statSync(sp).ino, bytes: fs.readFileSync(sp).toString('hex'), meta: fs.existsSync(liveMeta) ? fs.readFileSync(liveMeta, 'utf8') : null };
  ok(gateOf(r) && r.kept === true && gateOf(k) && k.status === 'stopped' && k.stopReason === 'process-gone' && typeof k.stoppedAt === 'number' && k.name === 'Ledger two' && k.accountId === 'acct-y' && J(k.taskIds) === J(['T-31']) && k.effort === 'high' && k.claudeSessionId === CID(3),
    '§12 (1) THE END IS RECORDED STOPPED as the boot\'s dead-socket road records it — `<sock>.json.stopped` with status, stoppedAt, its NAME, ACCOUNT, GROUPS and effort — under its OWN reason «process-gone»', { r, k });
  ok(after.ino === before.ino && after.bytes === before.bytes && after.meta === before.meta,
    '§12 (e) …and NOTHING IS REMOVED: the socket file is the one that stood (inode for inode, byte for byte) and the live record is as it was', { before: { ino: before.ino }, after: { ino: after.ino, metaKept: after.meta === before.meta } });
  ok(!!row && row.stopReason === 'process-gone' && started.length === 0,
    '§12 (e) …it is a STOPPED ROW now (the stopped list reads it: Resume is one press) and NOTHING WAS STARTED (no attach, no pty, no resume)', { row: row && { stopReason: row.stopReason, name: row.name }, started });
  const how = DW.endedHow(k), rule = DW.endedRule(how, [{ jobId: 'j-1', granted: false }]);
  const howRed = DW.endedHow({ ...k, stopReason: 'dead-socket-at-boot' }), ruleRed = DW.endedRule(howRed, []);
  ok(how.kind === 'unknown' && rule.ok === false && rule.code === 'ended_unknown' && ruleRed.ok === true && ruleRed.rule === 'restart',
    '§12 (e) …and NO DELIVERY resumes it by itself (src/delivery-wake.js endedRule: «process-gone» is not a restart — it waits for a person). RED: the boot\'s own reason on the same record — a delivery would resume it', { how, rule, ruleRed });
  ok(gateOf(rShell) && rShell.kept === false && rShell.why === 'no-conversation' && !W.json(shell + '.json.stopped') && verdictOf(fs.existsSync(path.join(W.META, shell + '.json'))),
    '§12 a record that names no conversation (a shell) keeps nothing — as the boot\'s road keeps none for it — and its record is not touched', rShell);
  ok(verdictOf(lines.some((l) => l.includes(`${sock}: its process is gone (the re-attach ladder's end) — recorded as stopped`))), '§12 the journal says which record was kept and that nothing was removed or started', lines);
  // (g) A HUB START AFTER SUCH AN END takes the boot's own dead-socket road, as before (fake tools: every socket dead)
  const next = api(W);
  await withPath(W, () => quiet(async () => { await next.probeSockets(); next.restoreSessions(); await next.stoppedSettled(); }));
  for (let i = 0; i < 100 && fs.existsSync(sp); i++) await tick(10);
  const k2 = W.json(sock + '.json.stopped');
  // B-882d's wider gap (主开发 r9147 (2)): that road keeps what the hub SAW — the ladder's «process-gone» — never its own «dead-socket-at-boot»
  // over it (which a delivery reads as a restart and resumes by itself); the files go as before
  const how2 = gateOf(k2) ? DW.endedHow(k2) : null;
  ok(!fs.existsSync(sp) && !fs.existsSync(liveMeta) && gateOf(k2) && k2.stopReason === 'process-gone' && k2.name === 'Ledger two' && !!how2 && how2.kind === 'unknown',
    '§12 (g) the NEXT hub start takes the boot\'s own dead-socket road for the files (the dead socket and the live record go once its stopped copy landed — that road, and only it, removes a dead socket) and KEEPS the run-time reason «process-gone»: no delivery resumes it after the start either (B-882d\'s wider gap)', { sockLeft: fs.existsSync(sp), metaLeft: fs.existsSync(liveMeta), k2, how2 });
  // (7) the words: the stopped row's reason and the exited notice, in en / zh / ja
  const WHY = read('src/lib/stopped-why.js'), CV = read('src/lib/chat-view.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const KEYS = ['Its process ended outside VibeSpace.', 'Session ended — its process ended outside VibeSpace; it answered none of five reconnects.', '{n} message(s) you sent here never reached it — send them again after Resume.'];
  ok(gateOf(WHY.includes("if (reason === 'process-gone') return t('Its process ended outside VibeSpace.');")) && gateOf(CV.includes("} else if (msg.reason === 'process_gone') {")) && gateOf(KEYS.slice(1).every((k) => CV.includes(`t('${k}'`))) && verdictOf([ZH, JA].every((D) => KEYS.every((k) => D.includes(`  "${k}": "`)))),
    '§12 (7) THE WORDS: the stopped row says «Its process ended outside VibeSpace.», the chat window\'s exited notice says the process ended and what never reached it — each through t(), in en, zh and ja', KEYS.filter((k) => ![ZH, JA].every((D) => D.includes(`  "${k}": "`))));
  try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
});

await section('§13 THE FORK FACTS OF A DEAD SOCKET (主开发 r13787 (1)) — the boot\'s copy takes the builder\'s answer to who mints', async () => {
  // A TERMINAL Codex session an older release made under the fork word (its spawn is the vendor's resume of the source: no minter) and a Codex
  // CHAT fork whose own id never came, both dead when the hub starts (each thread's rollout exists: the copies' own locate keeps them). The
  // terminal one's copy keeps no fork word and no source — its record is filed by its id, as its run-time end is — its chain kept; the chat
  // fork's keeps its facts (its own socket's record, pending). RED (the release's copy, the live meta spread whoever mints): the terminal
  // session's record filed under its socket, pending — never the conversation's
  const THR_T = 'c0d3c0d3-0000-4000-8000-00000000d0a1', THR_C = 'c0d3c0d3-0000-4000-8000-00000000d0a2';
  const rdir = path.join(HOME, '.codex', 'sessions', '2026', '12', '19'); fs.mkdirSync(rdir, { recursive: true });
  for (const t of [THR_T, THR_C]) fs.writeFileSync(path.join(rdir, `rollout-2026-12-19T00-00-00-${t}.jsonl`), J({ timestamp: '2026-12-19T00:00:00.000Z', type: 'session_meta', payload: { id: t, cwd: '/srv/u/fk' } }) + '\n');
  const BR_TXT = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const RELEASE = mutantCopies('dsk-fork-facts', REPO).load('src/server/boot-restore.js', anchored(BR_TXT, ": { ...forkFactsKeptOf(dm), status: 'stopped', stoppedAt: deadAt,", ": { ...dm, status: 'stopped', stoppedAt: deadAt,", 'r13787 (1): the release\'s copy'), 'release-copy');
  const scene = async (BRx, tag) => {
    const W = world('ff-' + tag);
    const term = W.add(41, { name: 'A terminal «fork» (the source resumed)', cwd: '/srv/u/fk', backend: 'codex', mode: 'terminal', backendSessionId: THR_T, forkRequested: true, forkSourceId: THR_T, forkedFrom: ['thr-older'], accountId: 'acct-t' });
    const chat = W.add(42, { name: 'A chat fork that never landed', cwd: '/srv/u/fk', backend: 'codex', mode: 'chat', backendSessionId: THR_C, forkRequested: true, forkSourceId: THR_C, accountId: 'acct-c' });
    const A = api(W, { BRx });
    await withPath(W, () => quiet(async () => { await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); }));
    const kt = W.json(term + '.json.stopped'), kc = W.json(chat + '.json.stopped');
    const rec = await A.keptRecordOf(`codex:${THR_T}`), rows = await A.stoppedSessions();
    const rowOf = (sock) => rows.find((r) => r.kept === sock) || null;
    const out = { kept: !!kt, termFacts: kt ? { req: kt.forkRequested === true, src: kt.forkSourceId || null, chain: kt.forkedFrom || null, acct: kt.accountId || null, reason: kt.stopReason } : null,
      byId: !!(rec && rec.sockFile === term), termPending: !!(rowOf(term) && rowOf(term).forkPending), chatFacts: kc ? { req: kc.forkRequested === true, src: kc.forkSourceId || null } : null, chatPending: !!(rowOf(chat) && rowOf(chat).forkPending) };
    try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
    return out;
  };
  const a = await scene(BRm, 'now'), r = await scene(RELEASE, 'release');
  ok(!!(a.kept && a.termFacts && !a.termFacts.req && !a.termFacts.src && J(a.termFacts.chain) === J(['thr-older']) && a.termFacts.acct === 'acct-t' && a.termFacts.reason === 'dead-socket-at-boot' && a.byId && !a.termPending),
    '§13 a TERMINAL Codex session under the fork word, dead at the start: its copy keeps no fork word nor source (its chain, account and reason as they were), filed by its conversation\'s id, no pending mark — as its run-time end files it', a);
  ok(!!(a.chatFacts && a.chatFacts.req && a.chatFacts.src === THR_C && a.chatPending),
    '§13 …and a Codex CHAT fork whose own id never came keeps its facts: its own socket\'s record, pending (the builder\'s answer: the adapter mints there)', a);
  ok(!!(r.kept && r.termFacts && r.termFacts.req && r.termFacts.src === THR_T && !r.byId && r.termPending),
    '§13 RED (the release\'s copy, the live meta spread whoever mints): the terminal session\'s record filed under its socket and pending — never its conversation\'s', r);
});

await section('§14 (主开发 r16662, r16668) «NO TRANSCRIPT» COUNTS ONLY WHERE THE TRANSCRIPTS\' FOLDER WAS READ — on every road that asks; and a later start asks again, once, one at a time', async () => {
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), ask0 = CX.transcriptWorkerCall, { SafeFs } = require(path.join(REPO, 'src/safe-fs.js')), OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
  const NEVER = (n) => `c0ffee1${n}-0000-4000-8000-000000000000`, projects = path.join(HOME, '.claude', 'projects'), rollouts = path.join(HOME, '.codex', 'sessions');
  // every transcript asked for, and every look at a folder of them: whose, how many at once; `mute` = no answer comes, `held` = each waits for its turn, `goes` / `comes` = the home leaves before that answer, or comes behind it, `told` = what happens between a look and its answer, `instant` = a look and a question are answered with nothing in between
  const A = { ids: [], now: 0, most: 0, looks: [], out: new Map(), together: 0, mute: false, hangs: false, held: null, goes: false, comes: false, told: null, instant: false };
  const away = () => { for (const d of [projects, rollouts]) fs.renameSync(d, d + '.away'); }, home = () => { for (const d of [projects, rollouts]) if (fs.existsSync(d + '.away')) { fs.rmSync(d, { recursive: true, force: true }); fs.renameSync(d + '.away', d); } };
  CX.transcriptWorkerCall = async (op, p, ...a) => {
    if (op !== 'locate') return ask0(op, p, ...a);
    A.ids.push(p.id); A.most = Math.max(A.most, ++A.now);
    try {
      if (A.instant) return [NEVER(3), NEVER(6)].includes(p.id);
      if (A.mute) await new Promise(() => { });
      if (A.held) await new Promise((r) => A.held.push(r));
      if (A.goes) away();
      const r = await ask0(op, p, ...a); if (A.comes) home(); return r;
    } finally { A.now--; }
  };
  // THE FILE DOOR as server.js hands it, a real pool; `hangs`: the look holds its worker past the deadline the product gave it
  const T0 = process.env.VIBESPACE_SAFEFS_TEST; process.env.VIBESPACE_SAFEFS_TEST = '1';
  const pool = new SafeFs({ poolSize: 1, name: 'dsk-door' }), stuck = new SafeFs({ poolSize: 1, name: 'dsk-stuck' });
  const door = { call: async (op, p, o) => { A.looks.push([op, p.path, o.timeoutMs]); if (A.instant) return { entries: [{ isDirectory: true }] }; const n = (A.out.get(p.path) || 0) + 1; A.out.set(p.path, n); A.together = Math.max(A.together, n); try { return await (A.hangs ? stuck.call('__sleep', { ms: 60000 }, o) : pool.call(op, p, o)); } finally { if (A.told) await A.told(); A.out.set(p.path, A.out.get(p.path) - 1); } } };
  const looking = () => [...A.out.values()].some((n) => n > 0), fresh = () => { A.ids = []; A.now = 0; A.most = 0; A.looks = []; A.out = new Map(); A.together = 0; };
  const until = async (is, ms = 10000) => { for (const t0 = Date.now(); !is() && Date.now() - t0 < ms;) await tick(5); return is() || ranOut(ms, String(is).replace('() => ', '')); };
  const copies = (W) => fs.readdirSync(W.META).filter((f) => f.endsWith('.json.stopped')).map((f) => f.split('-')[1]).sort().join();
  const ids = (rows) => rows.map((r) => r.backendSessionId.slice(0, 8)).sort().join(), asked = () => A.ids.map((x) => x.slice(0, 8)).sort().join();
  const M14 = mutantCopies('dsk-asked-again', REPO), BR = 'src/server/boot-restore.js', BS = read(BR), FIRST = '    if (!(await transcriptRootRead(meta.backend))) return null;\n', BEHIND = '    if (!(await transcriptRootRead(meta.backend, { behind: true }))) return null;\n';
  const noFirst = anchored(BS, FIRST, '', 'no look before'), noBehind = anchored(BS, BEHIND, '', 'no look behind');
  const unasked = M14.load(BR, anchored(noFirst, BEHIND, '', 'no look at all'), 'folder-unasked');
  const ALL = 'c0ffee11,c0ffee12,c0ffee13,c0ffee14,c0ffee15,c0ffee16', FOUR = 'c0ffee11,c0ffee12,c0ffee13,c0ffee16', LEFT = 'c0ffee13,c0ffee14,c0ffee15,c0ffee16', worlds = [];
  const DEAD = {
    1: { name: 'Never spoke', cwd: '/srv/u/n', backend: 'claude', mode: 'chat', claudeSessionId: NEVER(1), accountId: 'acct-x' }, 2: { name: 'Never spoke either', cwd: '/srv/u/n', backend: 'claude', mode: 'chat', claudeSessionId: NEVER(2) },
    3: { name: 'Spoke', cwd: '/srv/u/s', backend: 'claude', mode: 'chat', claudeSessionId: NEVER(3), accountId: 'acct-y' }, 6: { name: 'Spoke to Codex', cwd: '/srv/u/s', backend: 'codex', mode: 'chat', backendSessionId: NEVER(6) }, 7: { name: 'Never spoke to Codex', cwd: '/srv/u/n', backend: 'codex', mode: 'chat', backendSessionId: NEVER(7) },
  };
  /** dead chats: 1 and 2 of conversations that never spoke, 3 and 6 that have their transcript */
  const dead = (tag, ns = [1, 2, 3, 6]) => { const W = world('asked-' + tag); worlds.push(W); for (const n of ns) W.add(n, DEAD[n]); return W; };
  /** a start over it: every socket dead, each conversation retired and asked for, to the writer's last word on its copies; `ends`: that start ends when this is so */
  const start = async (W, { BRx = BRm, more = {}, ends = null } = {}) => {
    fresh();
    const said = await withPath(W, () => quiet(async () => { const b = api(W, { BRx, more: { safeFs: () => door, ...more } }); await b.probeSockets(); b.restoreSessions(); if (ends) await until(ends); else { await b.stoppedSettled(); await landed(W); } }));
    const lines = said.filter((l) => / was not read \(/.test(l));
    return { copies: copies(W), asked: asked(), looks: A.looks.length, together: A.together, tails: [...new Set(lines.map((l) => l.split(': none of its ')[1]))], said: lines.map((l) => l.replace(/^\[boot-restore\] the folder of |: none of its .*$/g, '')).sort() };
  };
  const twin = (W, tag) => { const T = world('asked-' + tag); worlds.push(T); fs.cpSync(W.META, T.META, { recursive: true }); return T; };
  /** a later start over the kept copies: its first list; every question it asks over, the unlinks too (stoppedSettled); its list again */
  const later = async (T, { BRx = BRm } = {}) => {
    fresh(); let first = [], again = [];
    await quiet(async () => {
      const b = api(T, { BRx, more: { safeFs: () => door } }); first = await b.stoppedSessions(); await tick(0);
      await b.stoppedSettled(); await landed(T);
      again = await b.stoppedSessions(); await tick(0);
    });
    return { first: ids(first), again: ids(again), copies: copies(T), asked: asked(), looks: A.looks.length, most: A.most };
  };
  try {
    spoke(NEVER(3), '/srv/u/s'); spokeToCodex(NEVER(6), '/srv/u/s');
    // (a) THE START'S OWN LOOK, before the home is mounted
    const red1 = dead('away-red'), redCx = dead('away-codex'), W1 = dead('away'), Wb = dead('bare'), Wh = dead('hung'), W4 = dead('there');
    away();
    let r1 = null, rCx = null, k1 = null, bare = null;
    try {
      r1 = await start(red1, { BRx: unasked });
      rCx = await start(redCx, { BRx: M14.load(BR, anchored(BS, 'if (!st || st.locateIsProof !== true) return', "if (id === 'codex' || !st || st.locateIsProof !== true) return", 'Codex believed'), 'codex-believed') });
      k1 = await start(W1);
      fs.mkdirSync(projects); fs.mkdirSync(rollouts); bare = await start(Wb);
    } finally { home(); }
    ok(r1.copies === '' && r1.asked === FOUR, '§14 (a) RED (the folder not asked, as before): a start before the home is mounted takes every dead conversation\'s copy, the ones that have a transcript too', r1);
    ok(rCx.copies === '1,2,3', '§14 (a) RED: a copy that looks for Claude\'s folder alone keeps those, and takes the Codex one that has its rollout', rCx);
    ok(k1.copies === '1,2,3,6' && k1.asked === '' && k1.looks >= 2 && k1.together === 1 && J(k1.said) === J(["claude's transcripts was not read (ENOENT)", "codex's transcripts was not read (ENOENT)"]),
      '§14 (a) the transcripts\' folders are not there: every copy stays, no transcript is asked for, one look at a time a folder, said once each', k1);
    ok(k1.tails.length === 1 && / while that is so; the next start asks again, but not for one that may still run, that ended after an error of its vendor, or a fork /.test(k1.tails[0]), '§14 (a) …and that line says no more than is done: «while that is so», and which records the next start does not ask for ((b), §10)', k1.tails);
    ok(bare.copies === '1,2,3,6' && bare.asked === '' && J(bare.said) === J(["claude's transcripts was not read (it holds no folder)", "codex's transcripts was not read (it holds no folder)"]), '§14 (a) …they are there and hold nothing: the same', bare);
    A.hangs = true; const hung = await start(Wh, { more: { rootLookMs: 60 } }); A.hangs = false;
    ok(hung.copies === '1,2,3,6' && hung.asked === '' && hung.looks >= 2 && hung.said.length === 2 && hung.said.some((l) => l.endsWith(' (no answer in its time)')) && hung.said.every((l) => / \((?:no answer in its time|the file door ended the look)\)$/.test(l)), '§14 (a) …they do not answer within the look\'s bound (a worker held past its deadline, the other look behind it): not known, every copy stays; said by a closed word, never by the error\'s own sentence', hung);
    const there = await start(W4);
    ok(there.copies === '3,6' && there.asked === FOUR && !there.said.length && [projects, rollouts].every((d) => A.looks.some((l) => l[1] === d)) && A.looks.every(([op, d, ms]) => op === 'readdirNames' && [projects, rollouts].includes(d) && ms === 20000), '§14 (a) the folders read: the two that never spoke go, the two that spoke stay; each look is the file door\'s, with its bound', { ...there, looks: A.looks });
    // the home that leaves, or comes, BETWEEN the look and the question
    const go = async (tag, src, moves) => { const W = dead(tag, [3]); if (moves.comes) away(); Object.assign(A, moves); try { return await start(W, src ? { BRx: M14.load(BR, src, tag) } : {}); } finally { Object.assign(A, { goes: false, comes: false }); home(); } };
    const gone = await go('goes', null, { goes: true }), goneRed = await go('goes-red', noBehind, { goes: true }), come = await go('comes', null, { comes: true }), comeRed = await go('comes-red', noFirst, { comes: true });
    ok(gone.copies === '3' && gone.asked === 'c0ffee13' && come.copies === '3' && come.asked === '', '§14 (a) a home that leaves between the look and the question, and one that comes: the «no» is not believed, the copy stays', { gone, come });
    ok(goneRed.copies === '' && comeRed.copies === '' && goneRed.asked === 'c0ffee13' && comeRed.asked === 'c0ffee13', '§14 (a) RED: with no look behind the «no», and with none before the question, that copy goes', { goneRed, comeRed });
    // …and the look behind a «no» is one begun after it: another conversation's, out since before the home left, is no proof (its answer is held here)
    const older = async (tag, BRx) => {
      const Wl = dead(tag, [1, 3]), sock = (n) => fs.readdirSync(Wl.SOCK).find((f) => f.split('-')[1] === String(n)), keep = (n) => OPS.provide({}).keepGoneStopped({ id: 'sess-' + n, session: { sockName: sock(n) } }), late = []; fresh(); A.held = [];
      try {
        await quiet(async () => {
          const b = api(Wl, { BRx, more: { safeFs: () => door } }); keep(3); await until(() => A.held.length === 1);
          A.told = () => new Promise((r) => late.push(r)); keep(1); await until(() => late.length === 1); A.told = null;
          away(); A.held[0](); await until(() => !A.now); await tick(20); late[0](); await until(() => A.held.length === 2); A.held[1]();
          await b.stoppedSettled(); await landed(Wl);
        });
      } finally { A.held = null; A.told = null; home(); }
      return { copies: copies(Wl), asked: asked(), looks: A.looks.length };
    };
    const old = await older('older-look', BRm), oldRed = await older('older-look-red', M14.load(BR, anchored(BS, '  if (look && behind) return look.then(() => transcriptRootRead(backend));\n', '', 'any look will do'), 'older-look-red'));
    ok(old.copies === '1,3' && old.asked === 'c0ffee11,c0ffee13', '§14 (a) a look that was out before the «no» was made is no proof of it: that copy waits for a look of its own, and stays', old);
    ok(oldRed.copies === '1' && oldRed.asked === 'c0ffee11,c0ffee13', '§14 (a) RED: a copy that takes the look already out loses the conversation that spoke', oldRed);
    // a terminal Codex session under the old fork word (its copy drops the word, §13), which never spoke: its row goes with its copy
    const fork = async (tag, BRx, ladder = false) => { const Wf = world('asked-' + tag); worlds.push(Wf); const k8 = Wf.add(8, { name: 'A terminal «fork» that never spoke', cwd: '/srv/u/n', backend: 'codex', mode: 'terminal', backendSessionId: NEVER(8), forkRequested: true, forkSourceId: NEVER(8) }); fresh(); let rows = null; await withPath(Wf, () => quiet(async () => { const b = api(Wf, { BRx, more: { safeFs: () => door } }); if (ladder) OPS.provide({}).keepGoneStopped({ id: 'sess-8', session: { sockName: k8 } }); else { await b.probeSockets(); b.restoreSessions(); } await b.stoppedSettled(); await landed(Wf); rows = ids(await b.stoppedSessions()); })); return { copies: copies(Wf), asked: asked(), rows }; };
    const fk = await fork('fork-word', BRm), fkRed = await fork('fork-word-red', M14.load(BR, anchored(BS, 'settleStopped(sockFile, stopped, kept, cid);', 'settleStopped(sockFile, stopped, dm, cid);', 'asked by the live meta'), 'fork-word-red'));
    ok(fk.copies === '' && fk.rows === '' && fkRed.copies === '' && fkRed.rows === 'c0ffee18' && fk.asked === 'c0ffee18', '§14 (a) a copy that dropped a fork word takes its row along when it goes (RED: asked by the live meta, the row stays without its copy)', { fk, fkRed });
    const fkEnd = await fork('fork-ladder', BRm, true), fkEndRed = await fork('fork-ladder-red', M14.load(BR, anchored(BS, 'const p = locateOrDrop(sockFile, file, kept, cid);', 'const p = locateOrDrop(sockFile, file, dm, cid);', 'the ladder asks by the live meta'), 'fork-ladder-red'), true);
    ok(fkEnd.copies === '' && fkEnd.rows === '' && fkEnd.asked === 'c0ffee18' && fkEndRed.copies === '' && fkEndRed.rows === 'c0ffee18', '§14 (a) …the same at the re-attach ladder\'s end: asked by the record it KEPT (RED: by the live meta, the row stays without its copy)', { fkEnd, fkEndRed });
    // agents of this hub that write under another home (their own variable): the folder looked in is not theirs; the variable that names the usual home changes nothing
    const told = async (tag, claude, codex, BRx = BRm) => { const Wo = dead(tag, [1, 7]); Object.assign(process.env, { CLAUDE_CONFIG_DIR: claude, CODEX_HOME: codex }); try { return await start(Wo, { BRx }); } finally { delete process.env.CLAUDE_CONFIG_DIR; delete process.env.CODEX_HOME; } };
    const other = await told('other-home', path.join(HOME, 'elsewhere', 'cl'), path.join(HOME, 'elsewhere', 'cx')), usual = [path.join(HOME, '.claude'), path.join(HOME, '.codex') + path.sep], same = await told('same-home', ...usual);
    const sameRed = await told('same-home-red', ...usual, M14.load(BR, anchored(BS, "if (other && path.resolve(other) !== path.join(os.homedir(), at[1].split('/')[0])) return", 'if (other) return', 'any variable another home'), 'same-home-red'));
    ok(other.copies === '1,7' && other.asked === '' && J(other.said) === J(["claude's transcripts was not read (CLAUDE_CONFIG_DIR names another home)", "codex's transcripts was not read (CODEX_HOME names another home)"]), '§14 (a) Claude and Codex told to write under another home (CLAUDE_CONFIG_DIR, CODEX_HOME): what is not in the usual folder is not «none»', other);
    ok(same.copies === '' && same.asked === 'c0ffee11,c0ffee17' && !same.said.length && sameRed.copies === '1,7' && sameRed.asked === '', '§14 (a) …told to write where they write anyway: the folder counts as read, and the two that never spoke go (RED: any variable taken for another home, they stay for good)', { same, sameRed });
    const handed = read('server.js').split("require('./src/server/boot-restore.js').create({")[1].split("}); bootTrace.span('restore-probes'");
    ok(handed.length === 2 && handed[0].includes(' safeFs: () => app.locals.safeFs,'), '§14 (a) WIRING: server.js hands boot-restore the hub\'s own file door');
    // (b) THE LATER START asks again: what (a) kept, and the copies of a start that ended before an answer came
    A.mute = true; const W = dead('ended-first'), cut = await start(W, { ends: () => A.ids.length === 4 && copies(W) === '1,2,3,6' && !fs.readdirSync(W.SOCK).length }); A.mute = false; await landed(W);
    ok(cut.asked === FOUR && cut.copies === '1,2,3,6', '§14 (b) PREMISE: the start that kept the four copies asked for each transcript and ended before an answer came', cut);
    // …and two records that decide a start (never asked for), as an earlier start left them
    for (const [n, m] of [[4, { stopReason: 'may-run', mayRun: { pid: 4242, why: 'no-birth', at: 1 } }], [5, { stopReason: 'exited-after-error', afterError: { count: 1, error: 'x' } }]])
      fs.writeFileSync(path.join(W.META, `cw-${n}-1793300000010.json.stopped`), J({ webuiSessionId: 'sess-' + n, backend: 'claude', mode: 'chat', name: 'Decides ' + n, cwd: '/srv/u/n', claudeSessionId: NEVER(n), status: 'stopped', stoppedAt: 1793300000500, ...m }));
    const alone = twin(W, 'red'), shut = twin(W, 'shut'), shutRed = twin(W, 'shut-red');
    const r = await later(alone, { BRx: M14.load(BR, anchored(BS, 'new Set([STOP_ENDED, STOP_DEAD_SOCKET, ...RUN_TIME_REASONS])', 'new Set([STOP_ENDED])', 'ended records alone'), 'ended-alone') });
    ok(r.first === ALL && r.again === ALL && r.copies === '1,2,3,4,5,6' && r.asked === '', '§14 (b) RED (ended records alone asked, as before): no later start asks, and the two that never spoke stand in the list for good', r);
    const t = await later(W);
    ok(t.first === ALL && t.asked === FOUR && t.most === 1 && t.copies === '3,4,5,6' && t.again === LEFT,
      '§14 (b) the next start lists them all, asks for each transcript once, one at a time, and the two that never spoke go, copy and row; those that spoke stay, and so do a may-run mark and an exit after the vendor\'s error (never asked)', t);
    const back = await later(W1);
    ok(back.first === FOUR && back.asked === FOUR && back.copies === '3,6' && back.again === 'c0ffee13,c0ffee16', '§14 (b) …the copies the start in (a) kept without its folder are asked the same way once the home is there', back);
    // …and the questions begin when every kept record is in memory: over a look and a question answered with nothing in between, the first list is whole all the same
    const T1 = dead('whole'), T2 = dead('whole-red'), T3 = world('asked-paired'), T4 = world('asked-paired-red'); worlds.push(T3, T4);
    for (const T of [T1, T2]) for (const f of fs.readdirSync(T.META)) fs.renameSync(path.join(T.META, f), path.join(T.META, f + '.stopped'));
    A.instant = true; let whole = null, wholeRed = null;
    try { whole = await later(T1); wholeRed = await later(T2, { BRx: M14.load(BR, anchored(BS, 'asks.push(() => locateOrDrop(sockFile, file, m, id));', 'endedSettle = endedSettle.then(() => locateOrDrop(sockFile, file, m, id)).catch(() => null);', 'asked while the records are read'), 'whole-red') }); } finally { A.instant = false; }
    ok(whole.first === FOUR && whole.copies === '3,6' && whole.again === 'c0ffee13,c0ffee16' && whole.asked === FOUR, '§14 (b) the first list is whole: no question is asked before every kept record is in memory, however soon it is answered', whole);
    ok(wholeRed.first.length < FOUR.length && wholeRed.copies === '3,6' && wholeRed.asked === FOUR, '§14 (b) RED: a copy that asks while it reads the records loses a row before the first list is made', wholeRed);
    // a paired machine's conversation: this machine's folders cannot hold its transcript, so neither a later start nor the ladder's end asks for it
    const paired = { ...DEAD[1], claudeSessionId: NEVER(9), host: 'h-1', status: 'stopped', stopReason: 'dead-socket-at-boot', stoppedAt: 1793300000500 };
    for (const T of [T3, T4]) fs.writeFileSync(path.join(T.META, 'cw-9-1793300000009.json.stopped'), J(paired));
    const far = await later(T3), farRed = await later(T4, { BRx: M14.load(BR, anchored(BS, '(m.stopReason || STOP_DEAD_SOCKET) && !m.host)', '(m.stopReason || STOP_DEAD_SOCKET))', 'a paired machine asked for here'), 'paired-red') });
    ok(far.first === 'c0ffee19' && far.copies === '9' && far.asked === '' && !far.looks && far.again === 'c0ffee19', '§14 (b) a paired machine\'s record is never asked for here: it stays, and no folder is looked at for it', far);
    ok(farRed.copies === '' && farRed.asked === 'c0ffee19', '§14 (b) RED: asked for here, a paired machine\'s record goes for want of a transcript this machine cannot hold', farRed);
    let none = null, noneRed = null;
    away(); try { none = await later(shut); noneRed = await later(shutRed, { BRx: unasked }); } finally { home(); }
    ok(none.looks === 4 && none.asked === '' && none.copies === '1,2,3,4,5,6' && none.again === ALL, '§14 (b) the folder is not there at the later start either: every copy stays for the next one', none);
    ok(noneRed.copies === '4,5' && noneRed.asked === FOUR, '§14 (b) RED: with the folder not asked, one start before the home is mounted takes every copy an earlier one kept', noneRed);
    // (c) THE RE-ATTACH LADDER'S END (a process gone while the hub runs) asks by the same road
    const ends = async (tag, BRx, meta = DEAD[3]) => { const W5 = world('asked-' + tag), k5 = W5.add(3, meta); worlds.push(W5); fresh(); await quiet(async () => { const b = api(W5, { BRx, more: { safeFs: () => door } }); OPS.provide({}).keepGoneStopped({ id: 'sess-3', session: { sockName: k5 } }); await b.stoppedSettled(); await landed(W5); }); return { copies: copies(W5), asked: asked() }; };
    let end = null, endRed = null;
    away(); try { endRed = await ends('ladder-red', unasked); end = await ends('ladder', BRm); } finally { home(); }
    ok(end.copies === '3' && end.asked === '' && endRed.copies === '' && endRed.asked === 'c0ffee13', '§14 (c) the re-attach ladder\'s end without the folder keeps its record too (RED: the folder not asked, it goes)', { end, endRed });
    const farEnd = await ends('ladder-paired', BRm, { ...DEAD[1], host: 'h-1' }), farEndRed = await ends('ladder-paired-red', M14.load(BR, anchored(BS, 'if (!kept.host) { const p = locateOrDrop(', '{ const p = locateOrDrop(', 'the ladder asks for a paired machine'), 'ladder-paired-red'), { ...DEAD[1], host: 'h-1' });
    ok(farEnd.copies === '3' && farEnd.asked === '' && farEndRed.copies === '' && farEndRed.asked === 'c0ffee11', '§14 (c) …and a paired machine\'s record is kept there unasked, by the end\'s own guard (RED: without it, it goes)', { farEnd, farEndRed });
    // …and a record that socket is given ANEW while its question is out is not that answer's to take
    const twice = async (tag, BRx, taken = false) => {
      const W6 = dead(tag, [1]), k6 = fs.readdirSync(W6.SOCK)[0], keep = () => OPS.provide({}).keepGoneStopped({ id: 'sess-1', session: { sockName: k6 } }); fresh(); A.held = []; let mid = null;
      await quiet(async () => {
        const b = api(W6, { BRx, more: { safeFs: () => door } }); keep(); await until(() => A.held.length === 1); keep(); await until(() => A.held.length === 2); await landed(W6);
        const n = A.looks.length; A.held[0](); await until(() => A.looks.length > n && !looking() && A.now === 1 && (!taken || !copies(W6))); await tick(20); await landed(W6); mid = { copies: copies(W6), rows: ids(await b.stoppedSessions()) };
        A.held[1](); await b.stoppedSettled(); await landed(W6);
      });
      A.held = null; return { mid, copies: copies(W6) };
    };
    const anew = await twice('anew', BRm), anewRed = await twice('anew-red', M14.load(BR, anchored(BS, '    if (now && now !== was && now.sockFile === sockFile) return null;', '    ', 'whichever record stands'), 'anew-red'), true);
    ok(anew.mid.copies === '1' && anew.mid.rows === 'c0ffee11' && anew.copies === '', '§14 (c) a record kept anew while the first one\'s question is out stays at that answer, and goes at its own', anew);
    ok(anewRed.mid.copies === '', '§14 (c) RED: a copy that takes whichever record stands there takes the newer one at the older one\'s answer', anewRed);
    // …nor one that is on its way to the disk at that very answer: its session is ended on purpose between the look and what it says
    const during = async (tag, BRx) => {
      const W7 = dead(tag, [1]), k7 = fs.readdirSync(W7.SOCK)[0]; fresh(); A.held = []; let said = null, rows = null, last = null;
      try {
        await quiet(async () => {
          const b = api(W7, { BRx, more: { safeFs: () => door } }); OPS.provide({}).keepGoneStopped({ id: 'sess-1', session: { sockName: k7 } }); await until(() => A.held.length === 1); await landed(W7);
          A.told = () => { A.told = null; said = b.keepEnded(k7, DEAD[1], { kind: 'person', actorId: null, name: null }); };
          A.held[0](); await b.stoppedSettled(); last = await said; await landed(W7); rows = (await b.stoppedSessions()).map((r) => r.stopReason).join();
        });
      } finally { A.held = null; A.told = null; }
      return { begun: !!said, last: !!last, copies: copies(W7), rows };
    };
    const onWay = await during('on-its-way', BRm), onWayRed = await during('on-its-way-red', M14.load(BR, anchored(BS, "    if (keepsUnsettled.get(sockFile) === 'pending') return null;", '    ', 'the record on its way not seen'), 'on-its-way-red'));
    ok(onWay.begun && onWay.last && onWay.copies === '1' && onWay.rows === 'ended', '§14 (c) a record of an end on purpose, on its way to the disk at that answer, is not that answer\'s to take', onWay);
    ok(onWayRed.begun && onWayRed.copies === '', '§14 (c) RED: a copy that does not see it takes the record of that end from the disk', onWayRed);
  } finally {
    CX.transcriptWorkerCall = ask0; home(); pool.close(); stuck.close(); if (T0 === undefined) delete process.env.VIBESPACE_SAFEFS_TEST; else process.env.VIBESPACE_SAFEFS_TEST = T0;
    for (const T of worlds) fs.rmSync(T.d, { recursive: true, force: true });
  }
});

await section('§15 (row B-89ee, 主开发 r17093) WHAT A RUN FOUND DEAD AT THE HUB\'S START STILL OWED ITS CONVERSATION LANDS THEN — the account picked for it, who pays, with the model, the effort, the mode and the name; never on another conversation, and of a paired machine\'s window that may come back only what is surely its own', async () => {
  // The hub ended in the seconds between a start and the landing of its picks (or while the list that holds them could not be written), and so did the run. RED (the release's retire): nothing of
  // them is saved and nothing says so, so the next Resume takes the default account
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), { picksInto } = require(path.join(REPO, 'src/stated-picks.js')), { modeAct } = require(path.join(REPO, 'src/saved-mode.js')), BS = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8'), M15 = mutantCopies('dsk-owed', REPO), BR = 'src/server/boot-restore.js';
  const ID = (n) => `0b89ee00-0000-4000-8000-${String(n).padStart(12, '0')}`, P = { model: 'opus', effort: 'low', permission: 'acceptEdits', account: 'acct-picked' }, KINDS = 'model, effort, permission, account', SAVED = { saved: true };
  const parts = OPS.provide({}), was = Object.fromEntries(['activeSessions', 'savePicks', 'picksLanded', 'getSessionKey', 'tasks', 'listChanged', 'keepPicks'].map((k) => [k, parts[k]]));
  /** one start of the hub over dead runs' records → what the lists hold as it returns and after, what was said, and each record as it is left; `held`: the list cannot be read at that start, and is later */
  const start = async (tag, recs, { BRx = BRm, held = false, before = {}, disk = true } = {}) => {   // disk: does the list reach the disk
    const W = world('owed-' + tag), active = new Map(), st = { sessionConfigs: { ...before }, customNames: {} }, marks = []; let shut = held;
    const socks = recs.map((r, i) => W.add(i + 1, { cwd: '/srv/u/owed', backend: 'claude', mode: 'chat', ...r })), A = api(W, { BRx, active, more: { patchSessionMeta: (sock, patch) => { marks.push(`${socks.indexOf(sock) + 1} ${J(patch.picks)}`); return Promise.resolve(true); } } });
    OPS.provide({ activeSessions: active, tasks: null, listChanged() { }, picksLanded: () => Promise.resolve(disk), getSessionKey: (s) => { const id = s.backendSessionId || s.claudeSessionId; return id ? `${s.backend || 'claude'}:${id}` : null; },
      savePicks: (rows) => { if (shut) return null; let n = 0; for (const r of rows) { const add = picksInto(st, r.key, r); if (add) { Object.assign(st, add); n++; } for (const a of r.modes || []) { st.sessionConfigs[r.key] = modeAct(st.sessionConfigs[r.key] || {}, 0, a, () => false).row; n++; } } return n; } });   // (what was said of a mode, by the rule of the list: src/saved-mode.js)
    const inOrder = (m) => Object.fromEntries(Object.entries(m).sort(([x], [y]) => (x < y ? -1 : 1))), read = () => JSON.parse(J({ config: inOrder(st.sessionConfigs), names: inOrder(st.customNames) })), kept = () => socks.map((s) => W.json(s + '.json.orphan')); let at = null, late = null, early = null;
    const said = await withPath(W, () => quiet(async () => { await A.probeSockets(); A.restoreSessions(); at = read(); await A.stoppedSettled(); await landed(W); early = kept(); if (held) { shut = false; OPS.settlePicks(); late = read(); } await tick(5); await (A.orphansSettled || (() => null))(); }));
    const out = { at, late, said: said.filter((l) => l.includes('[picks]')).map((l) => socks.reduce((t, s, i) => t.replaceAll('sess-' + s.slice(3), `run ${i + 1}`), l)), marks, early: early.map((o) => (o ? J(o.picks) : null)), records: kept().map((o) => (o ? J(o.picks) : null)), noted: kept().map((o) => (o && o.savedAtStart) || null) };
    if (!disk) { OPS.provide({ picksLanded: () => Promise.resolve(true), keepPicks() { } }); OPS.settlePicks(); await tick(5); }   // (what still waits for the disk is this world's, not the next one's)
    try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
    return out;
  };
  const claude = (n, o) => ({ claudeSessionId: ID(n), backendSessionId: ID(n), ...o }), GO = (n, code, kinds) => `[picks] run ${n}: what was stated for this window is not saved with the conversation it shows (${code}): ${kinds}`;
  const WHOLE = { config: { ['claude:' + ID(1)]: P }, names: { ['claude:' + ID(1)]: 'Given name' } }, NONE = { config: {}, names: {} }, same = (a, b) => J(a) === J(b);
  const LOCAL = '    if (!dm.orphanedAt) owedByDead(sockFile, dm, { stands: { sockName: sockFile } });\n', chat = [claude(1, { effort: 'low', picks: { ...P, name: 'Given name' } })];
  const a = await start('chat', chat), aRed = await start('chat-red', chat, { BRx: M15.load(BR, anchored(BS, LOCAL, '', 'the release\'s retire'), 'release') });
  ok(same(a.at, WHOLE) && a.said.length === 0, '§15 a chat that ended with its hub: what was picked for it is saved before the start is over, so before any Resume of it; nothing is said, for nothing is lost', a);
  ok(same(aRed.at, NONE) && aRed.said.length === 0, '§15 RED: the release\'s retire saves none of it and says nothing', aRed);
  // …and its record says so once the list is on disk: where its stopped copy never lands the record stands, and the next start retires that run once more
  const off = await start('chat-off', chat, { disk: false }), bare = await start('chat-bare', chat, { BRx: M15.load(BR, anchored(BS, LOCAL, '    if (!dm.orphanedAt) owedByDead(sockFile, dm);\n', 'its record is not told'), 'untold') });
  ok(same(a.marks, [`1 ${J(SAVED)}`]) && same([off.at, off.marks], [WHOLE, []]) && same([bare.at, bare.marks], [WHOLE, []]), '§15 its record says that they landed once the list is on disk, and not before — RED, the record not told: it owes them still', { a: a.marks, off: off.marks, bare: bare.marks });
  const h = await start('held', chat, { held: true });
  ok(same(h.at, NONE) && same(h.late, WHOLE), '§15 a list that cannot be read at that start: they land as it is read', h);
  // a hand change goes over what was saved before, the start's own picks fill the empty fields only
  const over = await start('over', [claude(1, { picks: { permission: 'acceptEdits', over: ['permission'] } }), claude(2, { picks: { ...P } }), claude(3, { picks: SAVED }), claude(4, {})], { before: { ['claude:' + ID(1)]: { permission: 'default', model: 'sonnet' }, ['claude:' + ID(2)]: { account: 'acct-first' } } });
  ok(same(over.at.config, { ['claude:' + ID(1)]: { permission: 'acceptEdits', model: 'sonnet' }, ['claude:' + ID(2)]: { account: 'acct-first', model: 'opus', permission: 'acceptEdits' } }) && over.said.length === 0, '§15 a change by hand goes over the pick before; a start\'s own fill the empty fields alone (an effort its run never had is not asked for again); a record that owes nothing, or says nothing of it, adds nothing', over);
  // …A PLAN THAT WAS PRESSED THERE (row B-4e07): owed as an act of its own, or as a hub from before that rule has it, over the mode. It lands beside the mode that is saved, and as old as its press
  const PLANS = [claude(1, { picks: { over: [], modes: [{ plan: true, hand: true, at: 5, wall: true }] } }), claude(2, { picks: { permission: 'plan', permissionByHand: 'plan', over: ['permission'], at: { permission: 5 } } })], HAS = { before: { ['claude:' + ID(1)]: { permission: 'default' }, ['claude:' + ID(2)]: { permission: 'default' } } };
  const pl = await start('plans', PLANS, HAS), plr = await start('plans-red', PLANS, { ...HAS, BRx: M15.load(BR, anchored(BS, LOCAL, '', 'the release\'s retire'), 'release-plans') }), BESIDE = { permission: 'default', plan: { at: 5, hand: true } };
  ok(same(pl.at.config, { ['claude:' + ID(1)]: BESIDE, ['claude:' + ID(2)]: BESIDE }) && pl.said.length === 0 && same(plr.at.config, HAS.before), '§15 a plan that such a run owed still, in this hub\'s words or in an older one\'s, stands beside the mode that is saved, with its mark and its time (RED, the release\'s retire: the next start is in the mode beneath)', { pl, plr });
  // WHOSE CONVERSATION: as at every end
  const w = await start('others', [claude(1, { mode: 'terminal', begunNot: { id: ID(1), is: 'older', why: 'typed', groups: [] }, picks: { ...P, name: 'Given name' } }), claude(2, { mode: 'terminal', effort: 'low', picks: { ...P, name: 'Given name' } }), { mode: 'terminal', picks: { account: P.account } },
    { backend: 'codex', backendSessionId: ID(4), forkRequested: true, forkSourceId: ID(4), picks: { account: P.account } }]);
  ok(same(w.at, { config: {}, names: { ['claude:' + ID(2)]: 'Given name' } }) && same([...w.said].sort(), [GO(1, 'older', KINDS + ', name'), GO(2, 'ended', KINDS), '[picks] run 3: what was stated for this window is not saved: it ended before the hub knew its conversation (no-id): account']),
    '§15 …an older conversation brought back in a terminal gets none of it, one nobody can tell gets the name alone, a terminal with no id nothing, each said once by its kinds; a branch that never had a message puts nothing on the conversation it comes from', w);
  // …and as at the end of a Claude terminal whose own program had gone on (row B-0848): one that was nobody owes the conversation it held until that one was proven left; one begun in it that nobody had spoken to yet is left empty, under no name
  const NOBODY = { was: ID(1), named: null, begun: true, older: false, gives: null, waits: false, since: 5, left: false, why: null }, term = [{ mode: 'terminal', begunId: ID(1), nobody: NOBODY, picks: { account: P.account, name: 'Given name' } }, claude(2, { mode: 'terminal', begunId: ID(2), nextWaits: true, picks: { name: 'Given name' } }),
    { mode: 'terminal', nobody: { ...NOBODY, was: ID(3), left: true }, letGoThreads: [ID(3)], picks: { name: 'Given name' } }], LEFT = (n, kinds) => `[picks] run ${n}: what was stated for this window is not saved: it ended before the hub knew its conversation (no-id): ${kinds}`;
  const n = await start('nobody', term), nobodyRed = await start('nobody-red', term, { BRx: M15.load(BR, anchored(BS, 'const st = standingBack(s, dm);', 'const st = {};', 'which standing it was in is not read'), 'standing-unread') });
  ok(same(n.at, { config: { ['claude:' + ID(1)]: { account: P.account } }, names: { ['claude:' + ID(1)]: 'Given name' } }) && same(n.said, [LEFT(3, 'name')]), '§15 a terminal whose program had gone on: what it still owed the conversation it held lands there; what its start gave the next one, that nobody had spoken to, is laid nowhere', n);
  ok(same(nobodyRed.at, { config: {}, names: { ['claude:' + ID(2)]: 'Given name' } }) && [...nobodyRed.said].sort()[0] === LEFT(1, 'account, name'), '§15 RED, its standing not read: the account and the name are lost, and the empty conversation has a name', nobodyRed);
  // A PAIRED MACHINE'S: its record stays. A window that may come back asks for itself, so only what is surely its conversation's own is taken; a run whose window never will (a terminal's) ends here as any run ends
  const NOTED = { id: ID(1), permission: 'default', effort: '', account: '' }, there = { host: 'h-1', keeperSid: 'k-1' }, FORK = { ...there, forkRequested: true, forkSourceId: ID(3), picks: { account: P.account } };
  const far = [claude(1, { ...there, effort: 'low', savedAtStart: NOTED, picks: { ...P, name: 'Given name' } }), claude(2, { ...there, mode: 'terminal', effort: 'low', picks: { ...P, name: 'Its name' } }), claude(3, FORK)], FAR = { ...WHOLE, names: { ...WHOLE.names, ['claude:' + ID(2)]: 'Its name' } };
  const redOf = (from, into, why) => M15.load(BR, anchored(BS, from, into, why), why.replace(/[^a-z]+/gi, '-')), RUN = "_savedAtStart: dm.savedAtStart && typeof dm.savedAtStart === 'object' ? dm.savedAtStart : null, ";
  const f = await start('far', far), fRed = await start('far-red', far, { BRx: redOf('{ sure: mayComeBack(dm), stands:', '{ sure: true, stands:', 'every window may come back') }), nRed = await start('far-noted-red', far, { BRx: redOf(RUN, '', 'the note is not carried') });
  ok(same(f.at, FAR) && same(f.said, [GO(2, 'ended', KINDS)]) && same(f.records, [J(SAVED), J(SAVED), J(FORK.picks)]), '§15 a paired machine\'s chat lands its own; a terminal there, which no pass brings back, gets its name, and what is let go is said; a fork that never had a message puts nothing on the conversation it comes from and keeps what it owes in its record', f);
  ok(same(fRed.at, WHOLE) && fRed.said.length === 0 && fRed.records[1] === J(far[1].picks), '§15 RED, every window taken for one that may come back: the terminal\'s name is lost, and nothing says so', fRed);
  ok(same(f.noted[0], { id: ID(1), permission: P.permission, effort: 'low', account: P.account }) && same(nRed.noted[0], NOTED), '§15 …and its record says what the hub saved: a restart after it came back does not take that for a change the person made since — RED, the note not carried', { f: f.noted[0], red: nRed.noted[0] });
  // …and a terminal there whose program had gone on (row B-8656): the record says that its machine's own agent held it, so it owes the conversation it held, as one of this computer
  const gone = [{ ...term[0], ...there, agentdSession: true }], fn = await start('far-nobody', gone), fnRed = await start('far-nobody-red', gone, { BRx: redOf('_agentdSession: !!dm.agentdSession, createdAt:', 'createdAt:', 'its agent is not read') });
  ok(same(fn.at, { config: { ['claude:' + ID(1)]: { account: P.account } }, names: { ['claude:' + ID(1)]: 'Given name' } }) && fn.said.length === 0 && same(fnRed.at, NONE) && same(fnRed.said, [LEFT(1, 'account, name')]), '§15 a terminal of a paired machine whose program had gone on: what it still owed the conversation it held lands there too; RED, that its agent held it is not read: the account and the name are lost', { fn, fnRed });
  const fOff = await start('far-off', far, { disk: false }), fHeld = await start('far-held', far, { held: true }), ORPH = '{ ...dm, orphanedAt: Date.now() }, { sync: true });', oRed = await start('far-early-red', far, { held: true, BRx: redOf(ORPH, '{ ...dm, picks: { saved: true }, orphanedAt: Date.now() }, { sync: true });', 'marked as it is written') });
  ok(same(fOff.records, far.map((r) => J(r.picks))) && same([fHeld.at, fHeld.late], [NONE, FAR]) && same(fHeld.early, far.map((r) => J(r.picks))) && same(fHeld.records, f.records) && oRed.early[0] === J(SAVED), '§15 …only once the list that holds them is on disk: a hub that ends before that finds them in the record still — RED, marked as the record is written: they are nowhere', { off: fOff.records, held: fHeld.early, red: oRed.early });
  // A RUN WHOSE RE-ATTACHES ALL FAILED (src/server/session-stdout.js endGone) leaves its socket and its record as they are, and the next start of the hub retires it: what landed as it ended does not land again
  const again = async (stands) => {
    const W = world('owed-again' + (stands ? '' : '-red')), active = new Map(), key = 'claude:' + ID(1), st = { sessionConfigs: {}, customNames: {} }, sock = W.add(1, { cwd: '/srv/u/owed', backend: 'claude', ...claude(1, { mode: 'chat', picks: { model: 'haiku', over: ['model'] } }) }), file = path.join(W.META, sock + '.json');
    const A = api(W, { active, more: { patchSessionMeta: (s, patch) => { fs.writeFileSync(path.join(W.META, s + '.json'), J({ ...W.json(s + '.json'), ...patch })); return Promise.resolve(true); } } });
    OPS.provide({ activeSessions: active, tasks: null, listChanged() { }, picksLanded: () => Promise.resolve(true), getSessionKey: (s) => `claude:${s.claudeSessionId}`, savePicks: (rows) => { for (const r of rows) Object.assign(st, picksInto(st, r.key, r) || {}); return rows.length; } });
    await withPath(W, () => quiet(async () => { OPS.noteRun(active, 'sess-' + sock.slice(3), { mode: 'chat', backend: 'claude', claudeSessionId: ID(1), backendSessionId: ID(1), _picks: { model: 'haiku', over: ['model'] } }, stands ? { stands: { sockName: sock } } : {}); OPS.settlePicks(); await tick(5);
      const first = st.sessionConfigs[key].model; st.sessionConfigs = { [key]: { model: 'sonnet' } }; W.first = `${first} ${J(JSON.parse(fs.readFileSync(file, 'utf8')).picks)}`; await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled(); await landed(W); await tick(5); }));
    try { fs.rmSync(W.d, { recursive: true, force: true }); } catch { }
    return `${W.first} ${st.sessionConfigs[key].model}`;
  };
  const g1 = await again(true), g2 = await again(false);
  ok(g1 === `haiku ${J(SAVED)} sonnet` && g2 === `haiku ${J({ model: 'haiku', over: ['model'] })} haiku` && fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8').includes('noteRun(activeSessions, id, session, { stands: { sockName: session.sockName } });'), '§15 a run whose re-attaches all failed: a model pressed in it lands as it ends, its record says so, and the one saved since stands at the hub\'s next start — RED, the record not told: the older press goes over it', { g1, g2 });
  // it never holds the start back: what cannot be taken over is one line, by its code
  const bad = await (async () => { const real = OPS.noteOwed; OPS.noteOwed = () => { throw Object.assign(new Error('a private word'), { code: 'EBAD' }); }; try { return await start('throws', chat); } finally { OPS.noteOwed = real; } })();
  ok(same(bad.at, NONE) && bad.said.length === 1 && bad.said[0].endsWith('what its dead run still owed was not taken over — EBAD'), '§15 one that cannot be taken over is one line by its code, and the start goes on', bad);
  OPS.provide(was);
});

for (const p of [W2 && W2.d]) if (p) try { fs.rmSync(p, { recursive: true, force: true }); } catch {}
try { fs.rmSync(HOME, { recursive: true, force: true }); } catch {}
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
