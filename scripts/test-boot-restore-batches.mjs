#!/usr/bin/env node
// THE RESTORE'S REGISTRATION IN BATCHES (B-cd4b unit 3, lane bl-loop-a, 2026-11-21; 主开发 r688 / r844). A hub restart registers
// every survivor in the live set (src/server/boot-restore.js restoreSessions: its meta, its sidecar, its ring read, its session
// built) — ~1.3 ms a survivor on the first test machine, 105 ms at 80, the 250 ms boot law alone near 190. A restore of up to
// REGISTER_BATCH (32) registers in its one turn, as it always did; a bigger one registers 32 a turn, each batch AHEAD of every other
// queued turn (src/server/loop-turns.js `first`), so the listen step's rest (asked by server.js right after restoreSessions returns)
// runs only once the live set is whole — and the front holds every new connection until that turn has run (test-tls-demux §6).
// In-process over a scratch data dir (the same stand-in sockets as test-boot-probes ⑤: adopted alive, never probed). The split of
// test-boot-probes (r844 item 3: it stands 0.9 s under the fast tier's bound): the unit's legs live here.
//   ① 80 survivors: 32 in the live set when restoreSessions returns; a step asked right after it (the listen step's rest) finds
//     all 80; the registration in 3 turns, said in the restore's own line; the first attach after the step.
//     RED: the batches asked at the BACK of the queue ⇒ the step runs before the last batch (survivors missing from the live set);
//     RED: the bound taken away (one batch of all) ⇒ all 80 in the restore's one turn.
//   ② 20 survivors: all registered when restoreSessions returns (a small restore is what it always was).
//   ③ loop-turns `first`: a job asked first from inside a running job runs before the jobs already queued; RED: `first` ignored.
//   ⑦ THE ONE-PASS BACKFILL (r1487, box row 54): five chat survivors' billing sources written back although a feed armed inside the
//     attach loop (the wrapper's hold's gate: its 3 s bound) cut every buffer before the backfill ran; RED: the backfill reading the
//     buffer then ⇒ none written.
//   ⑧ r10118 (lane lg-store-writes) THE BOOT READS NO RECORD ON THE LOOP — the probe reads each survivor's record OFF the loop (the
//     same verdict, in socket order) and the restore takes it in hand: its dial-bridge pass, its dedup pass, the registration and a held
//     member read nothing on the loop. A slow disk is PLANTED (a stall placed in one record's read, never load): the registration's
//     order and verdicts (a torn record listed unread) are today's; no read runs on the loop; THE PLANTED STALL WAITS OFF THE LOOP — the
//     loop turns during it: an immediate armed at its start runs before it ends (r10424: proved by the loop's turns, never by a clock
//     under another machine's load). r10424 THE PROBE's STARTS YIELD: each of its program starts COUNTED by its loop turn (none of the
//     programs there: each start fails at once) — at most four asks (eight starts) a turn; the count is LAZY (r10457): one turn mark armed
//     at a start, nothing spins. The loop's longest hold (the boot trace's own tick) is PRINTED, never judged (r10457). r10686 (lane
//     hub-loop-stalls): the pass is ONE WALK now — one start for the ten (fuser not there: no answer, no second rung).
//     RED: the release's road (the probe's read on the loop, nothing in hand) ⇒ the same order, every record read 4 times on the loop, no
//     turn during the stall; today's pass planted back ⇒ one start a survivor (its first rung no answer, no second: r10889 T1), the count
//     growing with the survivors; and with no turn between its asks ⇒ one turn holds all
//     its starts (the hold grows with the count).
//   ⑨ r10140 THE DEVICE PIPE SESSIONS' RESTORE READS ITS FOLDER OFF THE LOOP — a real meta folder holds a hundred thousand records and
//     more (a class); create()'s scan read and parsed every one in one turn before the listen. A SMALL folder through the SEAM
//     (pipeScanReads 8, onPipeScanTurn): 40 records, 3 of them pipe sessions ⇒ no loop turn handles more than 8, no record is read
//     synchronously, none re-opened (r10230). RED: the release's road (every record read synchronously, all in one turn).
//   ⑨b r10230 getHosts null during create, the device set right after it: no pipe session re-opened at a start, ONE line by count
//     and the first names with the unread and unparsed records; no start calls the re-open (r10319: server.js never names it). RED: the
//     scan re-opening what it reaches (3 re-opened); one call planted in server.js or in the scan.
//   ⑦ (r10208) the backfill with the store's patch reads no record on the loop (RED: its read back ⇒ 5). ⑩ every synchronous record
//     read left in boot-restore.js, each with its road (RED: a new one). ⑪ the REAL off-loop reader: the one read's verdict; a write
//     handed over while its read is out ⇒ read again (RED: the stale record). ⑫ a durable patch is on disk when it answers (RED: paced).
//   ⑬ B-7e2d's follow (主开发 r15077) A SECOND PROGRAM UNDER ONE PAIRED CODEX TERMINAL — the real dial bridge and device client over a
//     stand-in device, the attach's own words, the command as the dial road writes it: the attach's loopback dead with the hub alive, the
//     hub restarted, the attach before the registration ⇒ the ended program's thread let go (memory, record durable), the device asked
//     again, the new one's thread adopted. RED: the bridge without its word (twice), the registration that does not ask, the let-go that
//     asks nobody. A command that names another thread (a fork's) lets the adopted one go. THE ORDER (r15081): the record loses the id
//     before the device is asked (RED: the ask not waiting for the write), and a hub that ends between comes back with no id and asks.
//     CONTROLS: a resumed terminal keeps its thread; a program HELD on its machine and attached again (B-fb3d: the way back's own words,
//     the real client's word; RED: `existing` not looked at, or not said) and a refused open let nothing go. An answer about the ended
//     program that comes after the open is dropped (RED: adopted).
//     r15104: the recapture the let-go asks for the hub's life is declared outside the start's own scope (RED: a planted copy inside).
//     Its three finds: the start's groups are owed the next thread and the thread let go is named, in memory and record, over a hub
//     restart too (RED: no mark at the let-go, none after the restart, the record's word not read back).
//     B-fb3d (r15172): the holder's id (an earlier window's) and the machine's device id come back through the record after a hub restart —
//     all that the look for a held program, its Terminate and the sweep's protection go by. RED: a restore that does not read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { NONE_FAKE, todaysPass } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
const ROOT = scratch('boot-restore-batches');
const M = mutantCopies('boot-restore-batches', REPO);
// ⑧ r10424: each program start of the boot probe COUNTED by its loop turn — child_process.execFile wrapped HERE; ⑧ loads src/server/tls.js
// afresh (runChild takes execFile at its load). It records only while ⑧'s scene asks (TURNS.on) and always calls the real one.
// THE COUNT IS LAZY (主开发 r10457: a chain of immediates that never stops is a busy core in every gate): a start ARMS one turn mark (an
// immediate) unless one is armed; the mark counts the turn in the next check phase, AHEAD of the drains' own turns (each asked after its
// ask's starts) — so the starts of one uninterrupted run share a count and the next run's starts read the next. Nothing runs when nothing
// starts (a turn with no start is not counted: two runs could only read as ONE, a red's direction, never a green's)
const CPm = require('node:child_process'), execFile0 = CPm.execFile, TURNS = { on: false, n: 0, starts: [], armed: false };
const turnMark = () => { if (TURNS.armed) return; TURNS.armed = true; setImmediate(() => { TURNS.armed = false; TURNS.n++; }); };
CPm.execFile = function (...a) { if (TURNS.on) { TURNS.starts.push(TURNS.n); turnMark(); } return execFile0.apply(this, a); };
const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const LT = require(path.join(REPO, 'src/server/loop-turns.js'));
const brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
const ltSrc = fs.readFileSync(path.join(REPO, 'src/server/loop-turns.js'), 'utf8');
const CEIL_MS = 15000;   // the ceiling of a wait for a fact (r18302): it ends a run that never gets there, and judges nothing
const logged = async (fn) => { const lines = [], log = console.log, warn = console.warn; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return { r: await fn(), lines }; } finally { console.log = log; console.warn = warn; } };

// ── a scratch data dir: sockets, metas (session-stdout's file shape), buffers + sidecars (as test-boot-probes) ──
const dataDir = (tag) => { const d = path.join(ROOT, tag); for (const x of ['sockets', 'meta', 'buffers']) fs.mkdirSync(path.join(d, x), { recursive: true }); return d; };
function instance(BRm, d, { onAttach = null, extra = {} } = {}) {   // extra: r10208, more deps (the store's patch)
  const reads = { n: 0 };
  const SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  const metaFile = (x) => path.join(META, x + '.json');
  const activeSessions = new Map(), attached = [];
  const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: (id, sp, s, o) => { if (onAttach) onAttach(id, s, o); attached.push(id); s.pty = null; }, setupSessionPty: () => { },
    readSessionMeta: (x) => { reads.n++; try { return JSON.parse(fs.readFileSync(metaFile(x), 'utf8')); } catch { return {}; } },
    writeSessionMeta: (x, m) => fs.writeFileSync(metaFile(x), JSON.stringify(m)), deleteSessionMeta: (x) => { try { fs.unlinkSync(metaFile(x)); } catch { } },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
    getHosts: () => null, getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: () => { } }), note: () => { }, ...extra });
  const add = (n) => {
    const sock = `cw-${n}-${1760480000000 + n * 1000}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(metaFile(sock), JSON.stringify({ webuiSessionId: id, name: `shell ${n}`, cwd: '/srv/work/app', backend: 'shell', mode: 'terminal', createdAt: 1760480000000 + n * 1000 }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ mode: 'terminal' })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    return { sock, id };
  };
  return { api, activeSessions, attached, add, reads };
}
const RESTORED = (n) => new RegExp(`^\\[boot-restore\\] ${n} survivor\\(s\\): registered in \\d+ ms; attached in \\d+ batch\\(es\\) of ≤ \\S+ \\(\\d+ ms, the longest batch \\d+ ms\\)(.*)$`);

try {
  console.log('① 80 survivors: registered 32 a turn, ahead of the listen step\'s rest; the step finds the live set whole');
  const run = async (BRm, tag, N = 80) => {
    const order = [];
    const X = instance(BRm, dataDir(tag), { onAttach: (id) => order.push('attach') });
    for (let i = 0; i < N; i++) X.add(500 + i);
    let atStep = null;
    const t = await logged(async () => { X.api.restoreSessions(); return X.activeSessions.size; });
    LT.turn(() => { atStep = X.activeSessions.size; order.push('step'); });   // the listen step's rest, as server.js asks it (hub.turn)
    const lines = [];
    const log0 = console.log, warn0 = console.warn; console.log = console.warn = (...a) => lines.push(a.join(' '));
    try { const tEnd = Date.now() + CEIL_MS; while (!(atStep !== null && lines.concat(t.lines).some((l) => RESTORED(N).test(l))) && Date.now() < tEnd) await new Promise((r) => setTimeout(r, 5)); }
    finally { console.log = log0; console.warn = warn0; }
    const said = lines.concat(t.lines).map((l) => RESTORED(N).exec(l)).find(Boolean);
    return { atReturn: t.r, atStep, live: X.activeSessions.size, said: said ? said[0] : null, turnsSaid: said ? said[1] : null, firstAttachAfterStep: order.indexOf('step') >= 0 && order.indexOf('attach') > order.indexOf('step'), attached: X.attached.length };
  };
  const g = await run(BR, 'g80');
  ok(g.atReturn === 32 && g.atStep === 80 && g.live === 80 && /; registered in 3 turns of ≤ 32 \(the longest \d+ ms\)$/.test(g.turnsSaid || '') && g.firstAttachAfterStep && g.attached === 80,
    `80 survivors: ${g.atReturn} in the live set when restoreSessions returns, ${g.atStep} when the step asked after it runs; «${g.said}»; the first attach after the step, all ${g.attached} attached`, g);
  const back = anchored(brSrc, "loopTurn(() => step('restore-batch', oneBatch), { first: true });", "loopTurn(() => step('restore-batch', oneBatch));", 'b-cd4b-reg-back');
  const r1 = await run(require(M.write('src/server/boot-restore.js', back, 'cd4b-reg-back')), 'r80back');
  ok(r1.atStep !== null && r1.atStep < 80, `RED: the batches asked at the back of the queue ⇒ the step runs with ${r1.atStep} of 80 in the live set`, r1);
  const all = anchored(brSrc, 'const REGISTER_BATCH = 32;', 'const REGISTER_BATCH = Infinity;', 'b-cd4b-reg-one-pass');
  const r2 = await run(require(M.write('src/server/boot-restore.js', all, 'cd4b-reg-one-pass')), 'r80all');
  ok(r2.atReturn === 80, `RED: the bound taken away ⇒ all ${r2.atReturn} registered in the restore's one turn`, r2);

  console.log('② 20 survivors: all registered when restoreSessions returns (a small restore is what it always was)');
  const s20 = await run(BR, 'g20', 20);
  ok(s20.atReturn === 20 && s20.live === 20 && s20.turnsSaid === '', `20 survivors: ${s20.atReturn} at the return, the line says no turns («${s20.said}»)`, s20);

  console.log('③ loop-turns `first`: a job asked first from inside a running job runs ahead of the jobs already queued');
  const seq = (T) => new Promise((resolve) => { const seen = []; const push = (x) => { seen.push(x); if (seen.length === 3) resolve(seen.join()); }; T.turn(() => { push('A'); T.turn(() => push('C'), { first: true }); }); T.turn(() => push('B')); });
  const q1 = await seq(LT);
  const q1r = await seq(require(M.write('src/server/loop-turns.js', anchored(ltSrc, '  if (first) queue.unshift(fn); else queue.push(fn);', '  queue.push(fn);', 'b-cd4b-turn-first-ignored'), 'cd4b-turn-first-ignored')));
  ok(q1 === 'A,C,B' && q1r === 'A,B,C', `asked first from inside A, C runs before B, queued earlier (${q1}); RED \`first\` ignored ⇒ ${q1r}`, { q1, q1r });

  console.log('④ an EXACT multiple of 32 (its follow, r1050): 64 survivors — all registered before the step, all attached, the line said');
  const m64 = await run(BR, 'g64', 64);
  ok(m64.atReturn === 32 && m64.atStep === 64 && m64.live === 64 && m64.attached === 64 && /; registered in \d+ turns of ≤ 32 \(the longest \d+ ms\)$/.test(m64.turnsSaid || ''),
    `64 survivors: ${m64.atReturn} at the return, ${m64.atStep} when the step runs, all ${m64.attached} attached — «${m64.said}» (the last turn finds the end: near empty)`, m64);

  console.log('⑤ THE TODO PILL (its follow, r1050): a survivor whose sidecar holds no todos shows none — never the previous survivor\'s');
  {
    // 20 survivors (one turn), half with todos in their sidecar: every one WITHOUT shows none, whatever the folder's order. RED: the
    // function-wide `var` back ⇒ a survivor without todos carries the one read before it (20 interleaved: certain but 1 in 184 756)
    const todosRun = async (BRm, tag) => {
      const X = instance(BRm, dataDir(tag)); const ids = [];
      for (let i = 0; i < 20; i++) { const a = X.add(700 + i); ids.push(a.id); if (i % 2 === 0) fs.writeFileSync(path.join(ROOT, tag, 'buffers', a.id + '.json'), JSON.stringify({ mode: 'terminal', todos: [{ status: 'completed', content: 'one' }, { status: 'in_progress', content: `step ${i}` }] })); }
      await logged(async () => X.api.restoreSessions());
      return ids.map((id, i) => ({ i, todos: (X.activeSessions.get(id) || {})._todos || null }));
    };
    const g5 = await todosRun(BR, 'todo-g');
    // B-5a4d (lane bl-keys-misc): the read is ONE function a survivor now (wrapperReadAtRestore — the pipe re-open shares it), so a
    // function-wide `var` cannot carry any more; the same fault in that shape is the todos' variable at MODULE scope, set only when a
    // sidecar holds todos — planted here
    const carry = anchored(anchored(brSrc, "  let wrapperTodos = null;   // unit 3's follow (r1050): block-scoped — a sidecar with no todos shows none, never the PREVIOUS survivor's (a `var` carried it)\n", '', 'b-cd4b-todos-let'), 'function wrapperReadAtRestore(id, meta, sockPath) {\n', 'let wrapperTodos = null;   /* MUTANT: the read\'s todos at MODULE scope — set only when a sidecar holds some */\nfunction wrapperReadAtRestore(id, meta, sockPath) {\n', 'b-cd4b-todos-module');   // stale-pins: kept (the red plants the old shape)
    const r5 = await todosRun(require(M.write('src/server/boot-restore.js', carry, 'cd4b-todos-module')), 'todo-r');
    ok(g5.every((x) => (x.i % 2 === 0) === !!x.todos) && g5.filter((x) => x.todos).every((x) => x.todos.current === `step ${x.i}`), 'every survivor shows its OWN todos — none where its sidecar holds none', g5);
    ok(r5.some((x) => x.i % 2 === 1 && !!x.todos), `RED: the todos' variable at MODULE scope (the shape of the function-wide \`var\` once the read is one function) ⇒ a survivor without todos shows another's (${r5.filter((x) => x.i % 2 === 1 && x.todos).length} of 10)`, r5);
  }

  console.log('⑥ A RETIRE IS COUNTED (its follow, r1050): 40 dead sockets (a machine restart) — 32 retired in the restore\'s turn, the rest after');
  {
    // every socket dead: a fake fuser and pgrep that find no process (exit 1), the probes answer dead; each retire unlinks its socket
    // (a sync meta write and a rename for a remote one) — real work, counted in its batch. RED: a retire not counted ⇒ all 40 in one turn
    const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
    for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(BIN, b), NONE_FAKE, { mode: 0o755 });
    const PATH0 = process.env.PATH; process.env.PATH = BIN + ':' + PATH0;
    try {
      const deadRun = async (BRm, tag) => {
        const X = instance(BRm, dataDir(tag)); for (let i = 0; i < 40; i++) X.add(800 + i);
        const SOCK = path.join(ROOT, tag, 'sockets'), left = () => fs.readdirSync(SOCK).filter((f) => f.startsWith('cw-')).length;
        const t = await logged(async () => { await X.api.probeSockets(); X.api.restoreSessions(); return left(); });
        await logged(async () => { const tEnd = Date.now() + CEIL_MS; while (left() > 0 && Date.now() < tEnd) await new Promise((r) => setTimeout(r, 5)); });   // the later batches' retire lines («✗ Dead socket») kept out of the suite's own output
        return { atReturn: t.r, after: left(), live: X.activeSessions.size };
      };
      const g6 = await deadRun(BR, 'dead-g');
      const uncounted = anchored(brSrc, '    if (!socketAlive) { retireDeadSocket(sockFile, socketPath, undefined, undefined, metaAt(sockFile)); yield; continue; }', '    if (!socketAlive) { retireDeadSocket(sockFile, socketPath, undefined, undefined, metaAt(sockFile)); continue; }', 'b-cd4b-retire-uncounted');   // stale-pins: kept (the red plants the old shape)
      const r6 = await deadRun(require(M.write('src/server/boot-restore.js', uncounted, 'cd4b-retire-uncounted')), 'dead-r');
      ok(g6.atReturn === 8 && g6.after === 0 && g6.live === 0, `40 dead sockets: ${40 - g6.atReturn} retired in the restore's turn (${g6.atReturn} left at its return), all after its turns`, g6);
      ok(r6.atReturn === 0, `RED: a retire not counted ⇒ all 40 retired in the restore's one turn (${r6.atReturn} left)`, r6);
    } finally { process.env.PATH = PATH0; }
  }
  console.log('⑦ THE ONE-PASS BACKFILL (r1487, box row 54): a small restore\'s billing sources are written back whatever is fed after the attach');
  {
    // FIVE chat survivors (one turn, one attach batch: the one-pass road), each ring ending in turns whose init says its billing source.
    // Each fake attach arms, as the wrapper's hold's gate does, a 3 s timer that feeds 800 KB of records with NO billing source into the
    // session's buffer and cuts it as the claude consumer does (750 K → 500 K) — armed inside the attach loop, BEFORE finish() arms the
    // backfill's, so it fires first. RED: the backfill reading the buffer then (the shape before) ⇒ no source written
    const FEED = '{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"' + 'x'.repeat(2000) + '"}]}}\n';
    const chatRun = async (BRm, tag, withPatch = false) => {
      const patch = async (x, more) => { const f = path.join(ROOT, tag, 'meta', x + '.json'); const cur = JSON.parse(await fs.promises.readFile(f, 'utf8')); fs.writeFileSync(f, JSON.stringify({ ...cur, ...more })); return true; };   // r10208: the store's patch (an async read, then the write)
      const feeds = [], patches = []; let turned = null; const backfilled = new Promise((r) => { turned = r; });
      const ex = { onBackfilled: () => turned(true), ...(withPatch ? { patchSessionMeta: (x, more) => { const p = patch(x, more); patches.push(p); return p; } } : {}) };
      const X = instance(BRm, dataDir(tag), { extra: ex, onAttach: (id, s) => { const t = setTimeout(() => { let b = s.buffer; while (b.length < 800000 + s.buffer.length) b += FEED; s.buffer = b.length > 750000 ? b.slice(-500000) : b; feeds.push(id); }, 3000); feeds.timers = (feeds.timers || []).concat(t); } });
      const d = path.join(ROOT, tag), ids = [];
      for (let i = 0; i < 5; i++) {
        const sock = `cw-${900 + i}-${1760490000000 + i * 1000}`, id = 'sess-' + sock.slice(3), cid = `7a11ce00-0000-4000-8000-${String(900 + i).padStart(12, '0')}`;
        fs.writeFileSync(path.join(d, 'sockets', sock), '');
        fs.writeFileSync(path.join(d, 'meta', sock + '.json'), JSON.stringify({ webuiSessionId: id, name: `chat ${i}`, cwd: '/srv/work/app', backend: 'claude', mode: 'chat', claudeSessionId: cid, createdAt: 1760490000000 + i * 1000 }));
        fs.writeFileSync(path.join(d, 'buffers', id + '.json'), JSON.stringify({ mode: 'chat' }));
        let ring = ''; while (ring.length < 300000) ring += '{"type":"system","subtype":"init","session_id":"' + cid + '","apiKeySource":"none"}\n' + FEED.repeat(20);
        fs.writeFileSync(path.join(d, 'buffers', id + '.buf'), ring);
        ids.push({ id, sock });
      }
      X.api.restoreSessions();
      const at0 = X.reads.n;   // r10208: the synchronous reads from here on are the finish's (the backfill)
      const billed = () => ids.filter((x) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'meta', x.sock + '.json'), 'utf8')).apiKeySource === 'none'; } catch { return false; } }).length;
      // THE END IS TWO FACTS, never a time after the start (r18302: at a load of 68 a clock 3.4 s after it closed before any patch had
      // landed): the backfill's own turn has run (its witness, onBackfilled; a RED that writes nothing has that turn too), and every
      // patch that turn asked for has answered. The buffers were fed before it: their timers are of the same 3 s and armed first
      let bound = null; const ran = await Promise.race([backfilled, new Promise((r) => { bound = setTimeout(() => r(false), CEIL_MS); })]); clearTimeout(bound);
      const fedBefore = feeds.length; await Promise.allSettled(patches);
      for (const t of feeds.timers || []) clearTimeout(t);
      return { turned: ran, live: X.activeSessions.size, attached: X.attached.length, fed: fedBefore, patched: patches.length, billed: billed(), of: ids.length, syncAfter: X.reads.n - at0 };
    };
    const before = anchored(brSrc, "      const src = billingRead.has(s) ? billingRead.get(s) : lastApiKeySource(typeof s.buffer === 'string' ? s.buffer : '');", "      const src = lastApiKeySource(typeof s.buffer === 'string' ? s.buffer : '');", 'r1487-backfill-reads-buffer');   // stale-pins: kept (the red plants the old shape)
    const BRr = require(M.write('src/server/boot-restore.js', before, 'r1487-backfill-reads-buffer'));
    const BFSYNC = "if (patchSessionMeta) patchSessionMeta(s.sockName, { apiKeySource: src }).catch(() => { }); else ";
    const BRs = require(M.write('src/server/boot-restore.js', anchored(brSrc, BFSYNC, '', 'r10208-backfill-reads-on-loop'), 'r10208-backfill-reads-on-loop'));
    const { r: [g7, r7, p7, s7] } = await logged(() => Promise.all([chatRun(BR, 'bill-g'), chatRun(BRr, 'bill-r'), chatRun(BR, 'bill-p', true), chatRun(BRs, 'bill-s', true)]));   // the base and its RED at once (each waits the backfill's 3 s turn), ONE capture of the restores' lines
    ok(g7.turned && g7.live === 5 && g7.attached === 5 && g7.fed === 5 && g7.billed === 5, `5 chat survivors (the one-pass road): every billing source written back (${g7.billed} of ${g7.of}) although every buffer was fed 800 KB and cut before the backfill (${g7.fed} fed)`, g7);
    ok(r7.turned && r7.fed === 5 && r7.billed === 0, `RED: the backfill reading the buffer after the attach (the shape before) ⇒ ${r7.billed} of ${r7.of} written (the feed came first: ${r7.fed})`, r7);
    // r10208: THE BACKFILL READS NO RECORD ON THE LOOP — with the store's patch it is patched off the loop
    ok(p7.turned && p7.patched === 5 && p7.billed === 5 && p7.syncAfter === 0, `r10208 the backfill with the store's patch: every source written back (${p7.billed} of ${p7.of}), ${p7.syncAfter} record(s) read on the loop after the registration`, p7);
    ok(s7.turned && s7.patched === 0 && s7.billed === 5 && s7.syncAfter >= 5, `r10208 RED (the backfill's read back on the loop): ${s7.syncAfter} record(s) read on the loop after the registration`, s7);
  }

  console.log('⑧ r10118 the boot reads no record on the loop: the probe reads them off it, the restore takes them in hand (a slow disk planted)');
  {
    const BT = require(path.join(REPO, 'src/server/boot-trace.js')), SMV = require(path.join(REPO, 'src/server/session-meta-verdict.js'));
    const STALL = BT.HOLD_MS + 20, nap = new Int32Array(new SharedArrayBuffer(4));
    delete require.cache[require.resolve(path.join(REPO, 'src/server/tls.js'))];   // r10424: the probe's runChild loads afresh, over the counted execFile
    const scene8 = async (BRm, tag) => {
      const d = dataDir(tag), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
      const metaFile = (x) => path.join(META, x + '.json');
      const socks = [];
      for (let n = 0; n < 10; n++) {
        const sock = `cw-${800 + n}-${1760480000000 + n * 1000}`, id = 'sess-' + sock.slice(3); socks.push(sock);
        fs.writeFileSync(path.join(SOCK, sock), '');
        fs.writeFileSync(metaFile(sock), n === 4 ? '{"webuiSessionId":"' + id + '","na' : JSON.stringify({ webuiSessionId: id, name: `shell ${n}`, cwd: '/srv/work/app', backend: 'shell', mode: 'terminal', createdAt: 1760480000000 + n * 1000 }));
        fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ mode: 'terminal' })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
      }
      const SLOW = socks[2];   // THE PLANTED SLOW DISK: this one record's read stalls (never load)
      const verdict = (x) => { try { return JSON.parse(fs.readFileSync(metaFile(x), 'utf8')); } catch (e) { if (e && e.code === 'ENOENT') return {}; SMV.mark(x, { code: 'corrupt', torn: true }); return SMV.unreadMeta({ code: 'corrupt' }); } };   // a torn record MARKED, as the store's own verdict marks it (r10208: metaAt reads an UNREAD one again only once its mark is gone)
      // r10424 / r10457: did the loop turn during each wait of the planted stall — ONE immediate armed at its start, read at its end (off the
      // loop it has run; a wait on the loop gives it no turn)
      let onLoop = 0; const stallTurned = [];
      const armTurn = () => { const t = { ran: false }; setImmediate(() => { t.ran = true; }); return t; };
      const readOnLoop = (x) => { onLoop++; if (x === SLOW) { const t = armTurn(); Atomics.wait(nap, 0, 0, STALL); stallTurned.push(t.ran); } return verdict(x); };
      const readOff = async (x) => { if (x === SLOW) { const t = armTurn(); await new Promise((r) => setTimeout(r, STALL)); stallTurned.push(t.ran); } return { m: verdict(x), seq: 0 }; };
      const activeSessions = new Map();
      const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
        activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: (id, sp, s) => { s.pty = null; }, setupSessionPty: () => { },
        readSessionMeta: readOnLoop, readSessionMetaOff: readOff, owedMeta: () => undefined, metaSeqOf: () => 0,
        writeSessionMeta: (x, m) => fs.writeFileSync(metaFile(x), JSON.stringify(m)), deleteSessionMeta: () => { },
        broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
        getHosts: () => null, getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: () => { } }), note: () => { } });
      // the boot trace's own measure: a tick every TICK_MS, a hold = the gap past it
      let last = performance.now(), maxHold = 0;
      const tick = setInterval(() => { const t = performance.now(); maxHold = Math.max(maxHold, t - last - BT.TICK_MS); last = t; }, BT.TICK_MS);
      const path0 = process.env.PATH, cap0 = process.env.VIBESPACE_PROBE_CAP_MS;
      process.env.PATH = path.join(d, 'no-bin'); process.env.VIBESPACE_PROBE_CAP_MS = '1500';   // the probe's own questions fail at once: no program starts
      TURNS.starts = []; TURNS.on = true;
      try { await api.probeSockets(); } finally { process.env.PATH = path0; if (cap0 === undefined) delete process.env.VIBESPACE_PROBE_CAP_MS; else process.env.VIBESPACE_PROBE_CAP_MS = cap0; }
      const atRestore = onLoop;
      api.restoreSessions();
      await new Promise((r) => setTimeout(r, 4 * BT.TICK_MS));
      clearInterval(tick); TURNS.on = false;
      const perTurn = new Map(); for (const t of TURNS.starts) perTurn.set(t, (perTurn.get(t) || 0) + 1);
      const rows = [...activeSessions.entries()];
      return { order: rows.map(([k]) => k).join(' '), unread: rows.filter(([, s]) => s._metaUnread).map(([k]) => k).join(' '), names: rows.map(([, s]) => s.name).join('|'), live: rows.length, onLoop, atRestore, maxHold: Math.round(maxHold), torn: socks[4], starts: TURNS.starts.length, maxStarts: Math.max(0, ...perTurn.values()), turnsWithStarts: perTurn.size, stallTurned };
    };
    const offSrc = "    const offRead = readSessionMetaOff || (async (x) => ({ m: readSessionMeta(x), seq: null }));";
    const BRr = require(M.write('src/server/boot-restore.js', anchored(brSrc, offSrc, "    const offRead = async (x) => ({ m: readSessionMeta(x), seq: null });   // RED: the release's road — the probe's read on the loop, nothing in hand", 'r10118-meta-on-loop'), 'r10118-meta-on-loop'));
    // r10686 (lane hub-loop-stalls): the boot's pass is ONE WALK now — today's pass (one fuser a survivor, then its pgrep) planted back is
    // the count's RED, and the same pass with no turn between its asks the RED of r10424's yield (the law it was written for)
    const TP = todaysPass(brSrc);
    ok(TP.found, 'the RED copies: the one walk\'s block and its place in the race are each found once (scripts/lib/probe-walk-fakes.mjs todaysPass)', { found: TP.found });
    const BRt = require(M.write('src/server/boot-restore.js', TP.text, 'r10686-todays-pass'));
    const BRy = require(M.write('src/server/boot-restore.js', anchored(TP.text, '{ try { await a(); } catch { } await askTurn(); } };', '{ try { await a(); } catch { } } };', 'r10424-no-ask-turn'), 'r10424-no-ask-turn'));
    const { r: [g8, r8, t8, y8] } = await logged(async () => [await scene8(BR, 'meta-off'), await scene8(BRr, 'meta-on'), await scene8(BRt, 'todays-pass'), await scene8(BRy, 'no-turn')]);
    ok(g8.live === 10 && g8.order === r8.order && g8.names === r8.names && g8.unread === g8.torn && r8.unread === r8.torn, `the registration's order and verdicts are today's with a slow disk planted: ${g8.live} survivors in the same order, the torn record ${g8.torn} listed unread on both roads`, { g8, r8 });
    ok(g8.onLoop === 0, `NO RECORD READ ON THE LOOP: the probe read each off it and the restore took it in hand — ${g8.onLoop} read(s) on the loop (the dial-bridge pass, the dedup pass, the registration)`, g8);
    ok(g8.stallTurned.length === 1 && g8.stallTurned[0] === true, `THE PLANTED STALL WAITS OFF THE LOOP: the loop turned during its ${STALL} ms — an immediate armed at its start ran before it ended (${g8.stallTurned.join(', ')}; never a clock)`, g8);
    ok(g8.starts === 1 && g8.maxStarts <= 2 * 4, `THE PROBE's STARTS: ${g8.starts} program start for ten survivors — ONE walk (r10686; fuser not there: no answer for any, so no second rung), over ${g8.turnsWithStarts} loop turn(s)`, g8);
    // r10889 T1 (the follow): the planted pass asks through today's ownedP — a first rung with no answer asks no second rung (law 1 in every
    // asker), so its count is ONE a survivor here (fuser not there), still growing with the survivors where the walk's is one
    ok(t8.starts === 10 && t8.maxStarts <= 4, `RED (today's pass planted back): ${t8.starts} program starts — one a survivor (its first rung no answer: no second, r10889 T1), the count growing with the survivors; at most ${t8.maxStarts} in one turn (r10424's four asks a turn)`, t8);
    ok(y8.starts === 10 && y8.maxStarts === y8.starts, `RED (today's pass with no turn between its asks): ONE loop turn held all ${y8.maxStarts} of its ${y8.starts} starts — the hold grows with the count`, y8);
    console.log(`  · the boot's own measure, PRINTED, never judged (r10457: the law is judged by the starts a turn): the loop's longest hold ${g8.maxHold} ms (the boot trace's tick; its hold line ${BT.HOLD_MS} ms, the boot's law 250 ms); today's pass ${t8.maxHold} ms; with no turn between its asks ${y8.maxHold} ms`);
    ok(r8.onLoop >= 4 * 10 && r8.stallTurned.length >= 1 && r8.stallTurned.every((x) => x === false), `RED (the release's road: the probe's read on the loop, nothing in hand) ⇒ ${r8.onLoop} reads on the loop (${r8.atRestore} by the probe, the rest by the restore's passes); the loop never turned during the planted stall (${r8.stallTurned.join(', ')}; a hold of ${r8.maxHold} ms, printed)`, r8);
  }

  console.log('⑨ r10140 the device pipe sessions\' restore reads its folder off the loop, at most its bound a turn (a small folder through the seam)');
  {
    const scan9 = async (reads, tag, BRm = BR) => {
      const d = dataDir(tag), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
      const pipes = [];
      for (let n = 0; n < 40; n++) {
        const sock = `cw-${900 + n}-${1760480000000 + n * 1000}`, pipe = n % 13 === 5;
        if (pipe) pipes.push('sess-' + sock.slice(3));
        fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify(pipe ? { agentdPipe: true, backend: 'claude', mode: 'chat', cwd: '/srv/work/app', name: `pipe ${n}`, createdAt: 1760480000000 + n * 1000 }
          : { webuiSessionId: 'sess-' + sock.slice(3), name: `kept ${n}`, cwd: '/srv/work/app', backend: 'shell', mode: 'terminal', createdAt: 1760480000000 + n * 1000 }));
      }
      fs.writeFileSync(path.join(META, 'notes.txt'), 'not a record');
      const turns = [], opened = [];
      let syncReads = 0; const rfs = fs.readFileSync;
      fs.readFileSync = function (f, ...a) { if (String(f).startsWith(META + path.sep)) syncReads++; return rfs.call(this, f, ...a); };
      try {
        BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: 'none',
          activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
          readSessionMeta: (x) => { try { return JSON.parse(rfs(path.join(META, x + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: () => { }, deleteSessionMeta: () => { },
          broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
          getHosts: () => ({ device: async () => ({ openPipeSession: async (o) => { opened.push(o.sid); return { pid: noProcessPid(1), sid: o.sid, ready: new Promise(() => { }), write() { }, resize() { }, kill() { } }; } }) }),
          getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: () => { } }), note: () => { }, pipeScanReads: reads, onPipeScanTurn: (n) => turns.push(n) });
        const t0 = Date.now(); while (turns.reduce((a, b) => a + b, 0) < 40 && Date.now() - t0 < CEIL_MS) await new Promise((r) => setTimeout(r, 5));   // r10230: until every record is HANDLED (none is re-opened)
        await new Promise((r) => setTimeout(r, 20));
      } finally { fs.readFileSync = rfs; }
      return { turns: turns.join(','), max: Math.max(0, ...turns), handled: turns.reduce((a, b) => a + b, 0), opened: opened.sort().join(' '), want: pipes.sort().join(' '), syncReads };
    };
    const REL = (src) => anchored(anchored(src, "  const reads = Math.min(64, Math.max(1, Math.floor(Number(pipeScanReads)) || 8));", '  const reads = Infinity;', 'r10230-release-one-turn'),
      "    const got = await Promise.all(batch.map((mf) => fs.promises.readFile(path.join(META_DIR, mf), 'utf-8').then((t) => [mf, t], (e) => [mf, e && e.code === 'ENOENT' ? undefined : null])));   // gone since the listing (ENOENT): not «could not be read»",
      "    const got = batch.map((mf) => { try { return [mf, fs.readFileSync(path.join(META_DIR, mf), 'utf-8')]; } catch { return [mf, null]; } });", 'r10230-release-sync-reads');
    const BRrel = require(M.write('src/server/boot-restore.js', REL(brSrc), 'r10230-release-road'));
    const { r: [g9, r9] } = await logged(async () => [await scan9(8, 'pipe-scan'), await scan9(8, 'pipe-scan-red', BRrel)]);
    ok(g9.handled === 40 && g9.max <= 8 && g9.opened === '' && g9.syncReads === 0, `a folder of 40 records (3 pipe sessions) through the seam's bound of 8: ${g9.handled} handled in turns of [${g9.turns}] (never more than 8 a turn), none read synchronously (${g9.syncReads}), none re-opened (r10230)`, g9);
    ok(r9.max === 40 && r9.syncReads >= 40, `RED (the release's road: every record read synchronously, all in ONE turn) ⇒ ${r9.syncReads} synchronous reads, one turn of ${r9.max} — as a hundred thousand records would be`, r9);
  }

  console.log('⑨b r10230 getHosts null during create, the device set right after: no pipe session is re-opened at a start — one line says them by count and first names');
  {
    // getHosts answers null DURING create (server.js declares `hosts` only later) and the object right after it; the device is set at
    // once after the create, so a road that re-opens what the scan reaches re-opens every pipe record (the RED below)
    const order9b = async (BRm, tag, comes = 0) => {   // `comes`: how many re-opens a RED waits for (a fact)
      const d = dataDir(tag), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
      const pipes = [];
      for (let n = 0; n < 12; n++) {
        const sock = `cw-${950 + n}-${1760480000000 + n}`, pipe = n % 4 === 1;
        if (pipe) pipes.push(sock);
        fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify(pipe ? { agentdPipe: true, backend: 'claude', mode: 'chat', cwd: '/srv/work/app', name: `pipe ${n}` } : { webuiSessionId: 'sess-' + sock.slice(3), name: `kept ${n}`, backend: 'shell', mode: 'terminal' }));
      }
      fs.writeFileSync(path.join(META, 'cw-990-1.json'), '{"agentdPipe":true,"backend":"cla');   // a pipe record torn mid-write
      fs.mkdirSync(path.join(META, 'cw-991-1.json'));   // a record that cannot be read (EISDIR)
      let declared = false, deviceSet = false; const opened = [], said = [];
      const hostsObj = { isLocal: (id) => id == null, async device() { if (!deviceSet) throw new Error('local device daemon is not available'); return { openPipeSession: async (o) => { opened.push(o.sid); return { pid: noProcessPid(1), sid: o.sid, ready: new Promise(() => { }), write() { }, resize() { }, kill() { } }; } }; } };
      const warn0 = console.warn, log0 = console.log; console.warn = (...a) => said.push(a.join(' ')); console.log = () => { };
      let turns = 0;
      try {
        BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: 'none',
          activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
          readSessionMeta: (x) => { try { return JSON.parse(fs.readFileSync(path.join(META, x + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: () => { }, deleteSessionMeta: () => { },
          broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { },
          getHosts: () => (declared ? hostsObj : null), getDialBridge: () => null, getExitProxy: () => ({ onSessionEnd: () => { } }), note: () => { }, onPipeScanTurn: () => { turns++; } });
        declared = true; deviceSet = true;   // server.js declares `hosts`; the device is set (at once: the tip's road re-opened all it reached)
        const t0 = Date.now(); while (!said.some((l) => /daemon pipe session/.test(l)) && Date.now() - t0 < CEIL_MS) await new Promise((r) => setTimeout(r, 5));
        await new Promise((r) => setTimeout(r, 60));   // a re-open that must not come has this long to show itself
        while (opened.length < comes && Date.now() - t0 < CEIL_MS) await new Promise((r) => setTimeout(r, 5));
      } finally { console.warn = warn0; console.log = log0; }
      const lines = said.filter((l) => /daemon pipe session/.test(l));
      return { opened: opened.length, pipes: pipes.length, lines: lines.length, line: lines.join(' | ').slice(0, 400) };
    };
    const g9b = await order9b(BR, 'pipe-order');
    ok(g9b.opened === 0 && g9b.lines === 1 && /3 daemon pipe session\(s\) NOT re-opened at a start \(cw-951-1760480000001, cw-955-1760480000005, cw-959-1760480000009\)/.test(g9b.line.replace(/\((cw-[^)]*)\)/, (m, x) => '(' + x.split(', ').sort().join(', ') + ')')) && /1 record\(s\) could not be read \(cw-991-1\.json\)/.test(g9b.line) && /1 pipe record\(s\) could not be parsed \(cw-990-1\.json\)/.test(g9b.line),
      `in the server's own order, none of ${g9b.pipes} pipe sessions is re-opened at a start, and ONE line says them, with what could not be read or parsed: «${g9b.line}»`, g9b);
    const HALF = anchored(brSrc, '      if (meta && meta.agentdPipe) note(pipes, mf.slice(0, -5));', '      if (meta && meta.agentdPipe) { note(pipes, mf.slice(0, -5)); reopenPipeSession(mf.slice(0, -5), meta); }', 'r10230-half-alive');
    const r9b = await order9b(require(M.write('src/server/boot-restore.js', HALF, 'r10230-half-alive')), 'pipe-order-red', 3);
    // r10319: NO START CALLS THE RE-OPEN — server.js never names it, and boot-restore.js names it only where it is defined and exported
    const callsOf = (brText, srvText) => ({ server: (srvText.match(/reopenPipeSession/g) || []).length, restore: (brText.replace(/^\s*\/\/.*$/gm, '').match(/reopenPipeSession\(/g) || []).length });
    const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const pin0 = callsOf(brSrc, SRV), pin1 = callsOf(brSrc, SRV + '\n  try { reopenPipeSession(sockFile, meta); } catch { }\n'), pin2 = callsOf(HALF, SRV);
    ok(pin0.server === 0 && pin0.restore === 1, `no start calls the re-open: server.js names it ${pin0.server} times; boot-restore.js calls it ${pin0.restore} time(s) — its definition only`, pin0);
    ok(pin1.server === 1 && pin2.restore === 2, `RED (one call planted): in server.js the pin counts ${pin1.server}; in the scan (the half-alive road) ${pin2.restore}`, { pin1, pin2 });
    ok(r9b.opened === 3, `RED (the tip's half-alive road: the scan re-opens what it reaches once the device stands) ⇒ ${r9b.opened} re-opened at a start — which ones would be their place in the folder against the listen`, r9b);
  }

  console.log('⑩ r10208 every synchronous read of a record left in boot-restore.js, each with its road and why — a NEW one is red');
  {
    const SITES = [
      ["writeSessionMeta(sockFile, { ...(readSessionMeta(sockFile) || meta), heldPoolOrigin: 'no-start' })", 'persistNoStart: the reader its caller hands in (the restore and the pipe scan hand their record in hand)'],
      ["else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), ...adopted }", "the capture's adopt: a caller of create with no patch"],
      ['(async (x) => ({ m: readSessionMeta(x), seq: null }))', 'the probe: a caller of create with no off-loop reader'],
      ['inHandMeta !== undefined ? inHandMeta : readSessionMeta(sockFile)', "a dead socket's retire: the deferred re-probe's own read, after the listen"],
      ['dm = sockFile ? readSessionMeta(sockFile) : null', "keepGoneStopped: a stopped record's keep, after the boot"],
      ['m = readSessionMeta(sockFile); } catch { } return', "the deferred re-probe's rows, after the listen"],
      ['    return readSessionMeta(sockFile);', "the restore's metaAt: a record with none in hand, ONE read, counted in the restore's line"],
      ['else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), ...ch }', 'recaptureIds: a caller of create with no patch'],
      ['else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), apiKeySource: src })', 'the backfill: a caller of create with no patch'],
    ];
    const census = (src) => {
      const hit = SITES.map(() => 0), fresh = [];
      src.split('\n').forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '');
        for (const _ of code.matchAll(/(?<![\w.])readSessionMeta\(/g)) { const k = SITES.findIndex(([snip]) => code.includes(snip)); if (k >= 0) hit[k]++; else fresh.push(`line ${i + 1}: ${line.trim().slice(0, 180)}`); }
      });
      return { fresh, missing: SITES.filter((_, k) => hit[k] !== 1).map(([snip, why]) => `${why} (${hit[SITES.findIndex((x) => x[1] === why)]})`) };
    };
    const c0 = census(brSrc);
    ok(c0.fresh.length === 0 && c0.missing.length === 0, `${SITES.length} synchronous reads of a record left, each on its road (no boot road reads one with the off-loop deps given): ${c0.fresh.length ? 'NEW: ' + c0.fresh.join(' | ') : 'none new'}${c0.missing.length ? ' · NOT ONCE: ' + c0.missing.join(' | ') : ''}`, c0);
    const c1 = census(anchored(brSrc, "if (patchSessionMeta) patchSessionMeta(s.sockName, { apiKeySource: src }).catch(() => { }); else ", '', 'r10208-census-new-read'));
    ok(c1.fresh.length === 1 && /apiKeySource/.test(c1.fresh[0]), `RED (the backfill's read back on the loop): the census names it — ${c1.fresh.join(' | ')}`, c1);
  }

  console.log('⑪ r10208 the REAL off-loop reader (session-stdout): the same verdict as the one read; a write handed over while its read is out ⇒ read again');
  {
    const SSP = path.join(REPO, 'src/server/session-stdout.js'), SMV = require(path.join(REPO, 'src/server/session-meta-verdict.js'));
    const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
    const ssOf = (mod, tag) => {
      const tmp = path.join(ROOT, tag), META = path.join(tmp, 'meta'); fs.mkdirSync(META, { recursive: true }); fs.mkdirSync(path.join(tmp, 'buf'), { recursive: true });
      return { META, so: require(mod).create({ rootDir: tmp, BUFFERS_DIR: path.join(tmp, 'buf'), META_DIR: META, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(tmp, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: new Map(), engine: new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true }), checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn() }) };
    };
    // a HELD read: the record's bytes taken when the read is ASKED, handed back only when the leg lets them go (a write lands meanwhile)
    const crossed = async (mod, tag) => {
      const { so, META } = ssOf(mod, tag);
      fs.writeFileSync(path.join(META, 'cw-11-1.json'), JSON.stringify({ webuiSessionId: 'sess-11-1', name: 'before' }));   // left by the hub before (B-54e3, 主开发 r15710: a record THIS hub wrote is answered from memory — no read to cross)
      const real = fs.promises.readFile; let release; const gate = new Promise((r) => { release = r; });
      fs.promises.readFile = async function (f, ...a) { const t = fs.readFileSync(f, ...a); await gate; return t; };
      try {
        const out = so.readSessionMetaOff('cw-11-1');
        so.writeSessionMeta('cw-11-1', { webuiSessionId: 'sess-11-1', name: 'after' });
        release();
        const got = await out;
        return { name: got && got.m && got.m.name, onLoop: !!(got && got.onLoop) };
      } finally { fs.promises.readFile = real; }
    };
    const { so: so1, META: M1 } = ssOf(SSP, 'real-off');
    fs.writeFileSync(path.join(M1, 'cw-12-1.json'), JSON.stringify({ webuiSessionId: 'sess-12-1', name: 'whole', cwd: '/srv/work' }));
    fs.writeFileSync(path.join(M1, 'cw-13-1.json'), '{"webuiSessionId":"sess-13-1","na');
    const wOff = await so1.readSessionMetaOff('cw-12-1'), wOn = so1.readSessionMeta('cw-12-1');
    const tOff = await so1.readSessionMetaOff('cw-13-1'), tOn = so1.readSessionMeta('cw-13-1');
    ok(JSON.stringify(wOff.m) === JSON.stringify(wOn) && SMV.isUnread(tOff.m) && SMV.isUnread(tOn), `the same verdict as the one synchronous read: a whole record (${JSON.stringify(wOff.m && wOff.m.name)}) and a torn one (UNREAD on both roads)`, { wOff, wOn });
    const g11 = await crossed(SSP, 'real-crossed');
    ok(g11.name === 'after', `a write handed over while the read was out ⇒ read again: the record «${g11.name}»${g11.onLoop ? ' (by the one synchronous read, said)' : ''}`, g11);
    const ssSrc = fs.readFileSync(SSP, 'utf8');
    const blind = M.write('src/server/session-stdout.js', anchored(ssSrc, "    if ((metaSeq.get(fp) || 0) === seq && !pendingMeta.has(fp)) return { m: metaVerdict(sockName, fp, read), seq };", "    return { m: metaVerdict(sockName, fp, read), seq };", 'r10208-off-read-blind'), 'r10208-off-read-blind');
    const r11 = await crossed(blind, 'real-crossed-red');
    ok(r11.name === 'before', `RED (the write count not looked at): the stale record «${r11.name}» handed in`, r11);

    console.log('⑫ r10208 a durable patch writes durable: the record is on disk when its patch answers');
    const durableRun = async (mod, tag) => {
      const { so, META } = ssOf(mod, tag);
      so.writeSessionMeta('cw-14-1', { webuiSessionId: 'sess-14-1', name: 'first' });   // its first record (here and now)
      const okd = await so.patchSessionMeta('cw-14-1', { name: 'adopted' }, { durable: true });
      let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(path.join(META, 'cw-14-1.json'), 'utf8')).name; } catch { }
      return { okd, onDisk };
    };
    const g12 = await durableRun(SSP, 'durable-g');
    ok(g12.okd === true && g12.onDisk === 'adopted', `the capture's adopt (a durable patch): on disk when it answers («${g12.onDisk}»)`, g12);
    const paced = M.write('src/server/session-stdout.js', anchored(ssSrc, "  if (!durable && durablePatches.size && durablePatches.has(path.join(META_DIR, sockName + '.json'))) durable = true;", '', 'r10208-durable-mark-unread'), 'r10208-durable-mark-unread');
    const r12 = await durableRun(paced, 'durable-r');
    ok(r12.okd === true && r12.onDisk === 'first', `RED (the mark not read by the write): the patch answers before its write is on disk («${r12.onDisk}»)`, r12);
  }

  console.log('⑬ B-7e2d\'s follow (主开发 r15077) A NEW PROGRAM UNDER A PAIRED CODEX TERMINAL LETS THE ENDED ONE\'S THREAD GO — the real bridge, the real device client, a stand-in device');
  {
    const BRG = 'src/dial-session-bridge.js', CSP = 'src/codex-session-store.js';
    const { Mux, PROTO_VERSION } = require(path.join(REPO, 'src/agentd/mux.js')), { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
    const { buildRemoteExec } = require(path.join(REPO, 'src/remote-shell.js')), CS = require(path.join(REPO, CSP)), bridgeLib = require(path.join(REPO, BRG));
    const bgSrc = fs.readFileSync(path.join(REPO, BRG), 'utf8'), csSrc = fs.readFileSync(path.join(REPO, CSP), 'utf8');
    const A = '15077000-0000-4000-8000-00000000000a', B = '15077000-0000-4000-8000-00000000000b', ID = 'sess-930-1760480930000', SOCKF = 'cw-930-1760480930000', TOK = 'attach-fixture-' + 'secret', GROUPS = ['T-150770-one', 'T-150770-two'];   // the Task Groups the terminal was started in
    // the command as the dial road writes it into the attach's config (src/spawn/dial.js terminal: `sh -lc <buildRemoteExec …>`)
    const shq = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
    const cfgOf = (...words) => ({ cmd: 'sh', args: ['-lc', buildRemoteExec({ cwd: '/srv/work/app', shq, parts: ['codex', ...words.map(shq)] })] });
    const NEW = cfgOf('--ask-for-approval', 'on-request'), RESUMED = cfgOf('resume', '--ask-for-approval', 'on-request', A), FORK = cfgOf('fork', '--ask-for-approval', 'on-request', '15077000-0000-4000-8000-0000000000f0');
    const HOLD = require(path.join(REPO, 'src/spawn/dial-hold.js')), WAYBACK = HOLD.againSpec({ sid: ID });
    const until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 2)); } return !!f(); };
    // THE STAND-IN DEVICE: each link a pair of in-memory ends (a dropped one is dialled anew); it opens the command it is handed, holds ONE
    // program under a conversation's id (its thread null until its first prompt), ends its programs with the link, and answers codex-own-thread
    const device = (DM = DeviceManager) => {
      const dev = { opens: [], own: new Map(), asks: 0, kills: 0, refuse: false, holder: true, link: null };
      const dial = () => {
        const a = new EventEmitter(), b = new EventEmitter();
        a.write = (d) => { const x = Buffer.from(d); setImmediate(() => b.emit('data', x)); return true; }; b.write = (d) => { const x = Buffer.from(d); setImmediate(() => a.emit('data', x)); return true; };
        const D = new Mux(b, { heartbeat: false, onData: () => { }, onControl: (m) => {
          if (m.op === 'hello') { D.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: 'fake-device', platform: 'linux', arch: 'x64', nodeVersion: process.version, capabilities: ['codex-own-thread'] }); return; }
          if (m.op === 'open-session') {
            if (dev.refuse) { D.control({ op: 'session-error', chan: m.chan, error: 'the program did not start' }); return; }
            const prog = { sid: m.sid, chan: m.chan, thread: null }; dev.opens.push(prog); dev.own.set(m.sid, prog);
            D.control({ op: 'session-open', chan: m.chan, pid: noProcessPid(930 + dev.opens.length) });
            // the way back's own text on that machine (src/spawn/dial-hold.js AGAIN): its holder's word where the program lives, else its sentence and its end
            if (JSON.stringify(m.args) === JSON.stringify(WAYBACK.args)) { if (dev.holder) D.data(m.chan, Buffer.from(HOLD.HELD_WORD)); else { D.data(m.chan, Buffer.from(HOLD.WORDS.ended)); D.control({ op: 'session-exit', chan: m.chan, code: HOLD.EXIT_ENDED }); } }
            return;
          }
          if (m.op === 'kill-session') { for (const [sid, p] of dev.own) if (p.chan === m.chan) dev.own.delete(sid); dev.kills++; D.control({ op: 'session-exit', chan: m.chan, code: 0 }); return; }   // the bridge ends the program of an attach that is gone
          if (m.op === 'codex-own-thread') { dev.asks++; const p = dev.own.get(m.sid); D.control({ op: 'codex-own-thread-result', id: m.id, ...(!p ? { state: 'not-held' } : p.thread ? { state: 'own', threadId: p.thread, kind: 'primary' } : { state: 'none' }) }); }
        } });
        dev.link = { a, b }; return a;
      };
      dev.drop = () => { const l = dev.link; dev.own.clear(); l.a.emit('close'); l.b.emit('close'); };   // the link is gone: the device ends what it opened over it
      const lib = { DeviceManager: DM }; dev.dm = new lib.DeviceManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'dm-')), bundlePath: path.join(ROOT, 'no-bundle.js'), version: '0.0.0', transport: { kind: 'stream', getStream: dial, hostToken: 'device-fixture-' + 'secret' }, log: () => { } });
      return dev;
    };
    // the attach's own words on the bridge's port (src/agentd/attach-cli.js), tried again until the port answers, as its wrapper does
    const attach = async (port, cfg, hold = null) => {
      let sock = null;
      await until(() => { if (sock && !sock.destroyed) return sock.readyState === 'open'; sock = net.connect(port, '127.0.0.1'); sock.on('error', () => { }); return false; });
      const ctl = [], M1 = new Mux(sock, { heartbeat: false, onControl: (m) => ctl.push(m), onData: (c, x) => M1.credit(c, x.length) });
      M1.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: TOK }); await until(() => ctl.some((m) => m.op === 'hello-ack'));
      M1.control({ op: 'open-session', chan: 1, cmd: cfg.cmd, args: cfg.args, cols: 80, rows: 24, cwd: '/srv/work/app', env: {}, ...(hold ? { hold } : {}) });
      const answered = await until(() => ctl.some((m) => m.op === 'session-open' || m.op === 'session-error' || m.op === 'session-exit'));
      return { sock, ctl, answered, open: ctl.some((m) => m.op === 'session-open'), over: ctl.some((m) => m.op === 'session-exit' && m.code === HOLD.EXIT_ENDED) };
    };
    // the restore's own long timers (its ladder, its passes) are HELD; its 4 s recapture is handed back, run by the scene
    const heldPasses = (run) => { const st = globalThis.setTimeout, held = []; globalThis.setTimeout = (fn, ms, ...a) => (ms >= 2000 ? (held.push({ fn, ms }), { unref() { }, ref() { } }) : st(fn, ms, ...a)); try { run(); } finally { globalThis.setTimeout = st; } return held.filter((h) => h.ms === 4000).map((h) => h.fn); };
    /** what is known of a session's start (row B-16eb): what it owes its groups, whose conversation it shows */
    const startOf = (s) => ({ owes: s._birthBind || null, not: s._begunNot || null, begun: s._begunId || null });
    // THE SCENE: a hub that started with NO survivor opens the terminal; its CLI's thread A is adopted (record and all); then `how` —
    //   live: the attach's loopback to the bridge dies, the hub lives (its attach ends with a code of its own, so its wrapper comes back) ·
    //   restart: a new hub over the same data registers the survivor, then the attach comes ·
    //   late: the attach comes BEFORE the survivor is registered · between: as live, and the hub ends after the id was let go and before its
    //   device was asked. The second program is asked twice before a prompt is typed; the prompt makes B. `slow`: the record's write that
    //   loses the id is held by the scene while the clock moves on
    const scene = async (tag, how, cfg, { lib = bridgeLib, BRm = BR, DM = DeviceManager, kept = false, refused = false, slow = false, holder = null, record = {} } = {}) => {   // holder: the id its program is held under on its machine (an earlier window's) · record: what its record holds besides
      const alive = how === 'live' || how === 'between'; let gate = null;
      const d = dataDir(tag), dev = device(DM), recF = path.join(d, 'meta', SOCKF + '.json'), rec = () => JSON.parse(fs.readFileSync(recF, 'utf8')), patches = [], socks = [];
      const clk = { t: 0, q: [] }, arm0 = CS.armCodexWitness, ask0 = CS.deviceOwnThreadAsk;
      CS.armCodexWitness = (o) => arm0({ ...o, schedule: (fn) => { clk.q.push(fn); return null; }, now: () => clk.t }); CS.deviceOwnThreadAsk = (o) => ask0({ ...o, now: () => clk.t });   // the witness on the scene's clock
      let bridge = null, X = null, told = 0;
      const hub = () => {
        clk.q.length = 0;   // a hub that ended asks nothing more
        X = instance(BRm, d, { extra: { getHosts: () => ({ connectedDevice: () => dev.dm }), getDialBridge: () => bridge, broadcastActiveSessions: () => { told++; },
          patchSessionMeta: async (sock, p, o) => { patches.push({ id: p.backendSessionId, durable: !!(o && o.durable) }); if (slow && p.backendSessionId === null) await new Promise((r) => { gate = r; }); fs.writeFileSync(recF, JSON.stringify({ ...rec(), ...p })); return true; } } });
        bridge = new lib.DialSessionBridge({ deviceForDial: async () => dev.dm, hostTokenFor: () => TOK, log: () => { }, onProgram: X.api.dialProgramOpened });
      };
      const S = () => X.activeSessions.get(ID) || {}, idNow = () => S().backendSessionId || null;
      const step = async () => { clk.t += 6000; const due = clk.q.splice(0); for (const f of due) f(); if (due.length) await until(() => clk.q.length > 0 || S()._codexWitness === undefined); };
      try {
        return (await logged(async () => {
          hub(); heldPasses(() => X.api.restoreSessions());
          const T = { _webuiId: ID, backend: 'codex', mode: 'terminal', host: 'h1', _agentdSession: true, _dialDeviceId: 'd1', sockName: SOCKF, name: 'paired', cwd: '/srv/work/app', createdAt: 1760480930000, backendSessionId: cfg === RESUMED ? A : null, claudeSessionId: null, _initialGroupId: GROUPS[0], _initialGroupIds: GROUPS };
          X.activeSessions.set(ID, T);
          const port = await bridge.ensure({ sid: ID, deviceId: 'd1' });
          fs.writeFileSync(path.join(d, 'sockets', SOCKF), ''); fs.writeFileSync(path.join(d, 'buffers', ID + '.json'), JSON.stringify({ mode: 'terminal' })); fs.writeFileSync(path.join(d, 'buffers', ID + '.buf'), '$ ');
          const a1 = await attach(port, cfg); socks.push(a1.sock);
          const first = idNow();   // the first open lets nothing go: a new terminal has no id, a resumed one's command names it
          if (dev.opens[0]) dev.opens[0].thread = A;
          T.backendSessionId = A;   // as its create adopts it (src/ws-create.js adoptCodexThread), its record with it
          fs.writeFileSync(recF, JSON.stringify({ webuiSessionId: ID, name: 'paired', cwd: T.cwd, backend: 'codex', mode: 'terminal', host: 'h1', agentdSession: true, dialDeviceId: 'd1', bridgePort: port, createdAt: T.createdAt, backendSessionId: A, claudeSessionId: null, taskId: GROUPS[0], taskIds: GROUPS, ...(holder ? { keeperSid: holder } : {}), ...record }));
          let passes = [], asRead = null;
          let ended = true;
          if (alive) { a1.sock.destroy(); ended = await until(() => dev.kills >= 1); }   // the bridge heard its loopback die and ended the program on the device
          else { bridge.close(ID); dev.drop(); a1.sock.destroy(); hub(); }   // a new hub: nothing in memory, the record on disk
          if (how === 'restart') { passes = heldPasses(() => X.api.restoreSessions()); asRead = startOf(S()); }
          if (how === 'late') await bridge.ensure({ sid: ID, deviceId: 'd1', port });
          dev.refuse = refused; dev.holder = kept !== 'gone'; told = 0;
          // `kept` (B-fb3d, 主开发 r15109): the terminal's program is held on its machine — the attach that comes back sends the way back's own
          // words (src/spawn/dial-hold.js, src/agentd/attach-cli.js), and the REAL client's answer says `existing` at the holder's word; 'gone': the
          // program ended meanwhile (r15117)
          const a2 = kept ? await attach(port, WAYBACK, { sid: ID, resumable: true, again: true }) : await attach(port, cfg); socks.push(a2.sock);
          const out = { first, ended, answered: a2.answered, open: a2.open, over: a2.over, opens: dev.opens.length, asRead };
          if (how === 'late') passes = heldPasses(() => X.api.restoreSessions());
          Object.assign(out, { registered: X.activeSessions.has(ID), ids: [S().keeperSid || null, S()._dialDeviceId || null], afterOpen: idNow(), recAfterOpen: rec().backendSessionId, told });
          if (how === 'between') {   // the record lost the id; this hub ends before its device was asked, and the next one starts from the record
            const asked = dev.asks; bridge.close(ID); dev.drop(); a2.sock.destroy(); hub(); passes = heldPasses(() => X.api.restoreSessions());
            const back = { asked, registered: X.activeSessions.has(ID), id: idNow() }, a3 = await attach(port, cfg); socks.push(a3.sock);
            Object.assign(out, { back: { ...back, open: a3.open } });
          }
          for (const f of passes) f();
          if (!slow) await until(() => clk.q.length > 0 || S()._codexWitness === undefined);   // the let-go arms the device's ask when its record's write has answered: the clock moves on after it (step() waits the same way)
          if (slow) {
            await step(); await step();
            out.held = { formed: !!gate, asks: dev.asks, rec: rec().backendSessionId, why: CS.codexIdWhy(S()) === CS.CID_NOT_MATCHED };
            if (gate) gate(); await until(() => clk.q.length > 0);
          }
          await step(); await step();
          Object.assign(out, { beforePrompt: idNow(), asksBeforePrompt: dev.asks, owes: S()._birthBind || null, letGo: S()._letGoThreads || null });
          const p = dev.own.get(ID); if (p) p.thread = cfg === RESUMED ? A : B;
          for (let i = 0; i < 3 && idNow() !== B; i++) await step();
          return Object.assign(out, { end: idNow(), recEnd: rec().backendSessionId, recLetGo: rec().letGoThreads || null, asks: dev.asks, patches, holdsA: [...X.activeSessions.values()].some((s) => s.backendSessionId === A || s.claudeSessionId === A) });
        }).then(({ r, lines }) => ({ ...r, said: lines.filter((l) => l.includes(`codex thread ${A} let go`)).length })));
      } finally {
        CS.armCodexWitness = arm0; CS.deviceOwnThreadAsk = ask0;
        for (const s of socks) { try { s.destroy(); } catch { } } try { bridge.close(ID); } catch { } try { dev.dm.stop?.(); } catch { }
      }
    };
    const formed = (x) => x.answered && x.registered && x.ended && x.open && x.opens === 2;
    // 主开发 r15104 (a) (b): what the let-go leaves — the start's groups owed the next thread, and the thread let go named, in memory and record
    const OWED = JSON.stringify({ groupId: GROUPS[0], groupIds: GROUPS, by: null, follows: `codex:${A}` }), owed = (x) => JSON.stringify(x.owes) === OWED && JSON.stringify([x.letGo, x.recLetGo]) === JSON.stringify([[A], [A]]);
    const cured = (x) => formed(x) && x.first === null && x.afterOpen === null && x.recAfterOpen === null && x.beforePrompt === null && x.asksBeforePrompt >= 1 && x.end === B && x.recEnd === B && !x.holdsA && x.said === 1 && owed(x) && JSON.stringify(x.patches) === JSON.stringify([{ id: null, durable: true }, { id: B, durable: true }]);
    const asTrain = (x) => formed(x) && x.afterOpen === A && x.end === A && x.recEnd === A && x.asks === 0 && x.patches.length === 0 && x.owes === null && x.letGo === null && x.recLetGo === null;
    const noWord = require(M.write(BRG, anchored(bgSrc, '            if (ready.existing !== true) this._programOpened(sid, { cmd: msg.cmd, args: msg.args });\n', '', 'r15077-bridge-no-word'), 'r15077-bridge-no-word'));
    const live = await scene('reopen-live', 'live', NEW), liveR = await scene('reopen-live-red', 'live', NEW, { lib: noWord });
    ok(cured(live) && live.told >= 1, `THE ATTACH'S LOOPBACK DIED, THE HUB ALIVE (a hub that started with no survivor): the second program's command names no thread ⇒ A let go at its open (memory and record, durable, every page told), its device asked again (${live.asksBeforePrompt} asks before the prompt: none held), its first prompt's thread adopted — nothing live holds A any more`, live);
    ok(asTrain(liveR), 'RED (the bridge that says no word of a new program — the train\'s road): the same scene ends with A on a terminal that runs B, the device never asked again', liveR);
    const rst = await scene('reopen-restart', 'restart', NEW), rstR = await scene('reopen-restart-red', 'restart', NEW, { lib: noWord });
    ok(cured(rst), 'THE HUB RESTARTED, the survivor registered with A from its record, then the attach came: let go, asked again, B adopted', rst);
    ok(asTrain(rstR), 'RED (the same bridge without its word): the restarted hub keeps A for the terminal that runs B — its recapture asks only for a conversation with no id', rstR);
    const noAsk = require(M.write('src/server/boot-restore.js', anchored(brSrc, "    if (letGoThread(id, session, dialBridge.openedProgram?.(id)) && inHand) Object.assign(inHand.patch, letGoPatchOf(session));", '', 'r15077-registration-no-ask'), 'r15077-registration-no-ask'));
    const late = await scene('reopen-late', 'late', NEW), lateR = await scene('reopen-late-red', 'late', NEW, { BRm: noAsk });
    ok(cured(late), 'THE ATTACH CAME BEFORE THE SURVIVOR WAS REGISTERED: its registration asks the bridge which command it opened — A let go there, the restore\'s own pass asks its device, B adopted', late);
    ok(asTrain(lateR), 'RED (a registration that does not ask the bridge): the open went by unheard — A stays', lateR);
    const noArm = await scene('reopen-no-arm', 'live', NEW, { BRm: require(M.write('src/server/boot-restore.js', anchored(brSrc, '    delete s._codexWitness;\n    recaptureIds(5, id);\n', '    delete s._codexWitness;\n', 'r15077-let-go-asks-nobody'), 'r15077-let-go-asks-nobody')) });
    ok(formed(noArm) && noArm.afterOpen === null && noArm.asks === 0 && noArm.end === null, 'RED (a let-go that asks nobody): A let go and its device never asked — no id at all', noArm);
    // r15104: what the let-go asks lives as long as the hub, so it is declared OUTSIDE the start's own scope (inside, its closure kept every
    // survivor's folded buffer for the hub's life) — and that scope hands no function of its own to a name outside it
    const RECAP = "const recaptureIds = idRecapture();\n", scopeKept = (src) => { const a = src.indexOf('\nfunction restoreSessionsBody() {\n'), body = a < 0 ? '' : src.slice(a, src.indexOf('\n}\n', a)); return { read: body.length > 20000 && body.includes('recaptureIds(5, id)'), inside: /\b(?:const|let|function\*?) (?:idRecapture|recaptureIds|adoptRestoredThread|restorePicks)\b/.test(body) }; };
    const sk = scopeKept(brSrc), skR = scopeKept(anchored(brSrc, '\nfunction restoreSessionsBody() {\n', '\nfunction restoreSessionsBody() {\n  ' + RECAP, 'r15104-recapture-inside'));
    ok(brSrc.split('\n' + RECAP).length === 2 && sk.read && !sk.inside && skR.read && skR.inside, 'THE START\'S SCOPE IS LET GO: the id recapture is declared once, outside restoreSessionsBody, which only asks it; RED (declared inside, planted): caught', { sk, skR });
    const ctl = await scene('reopen-resumed', 'live', RESUMED), ctlR = await scene('reopen-resumed-restart', 'restart', RESUMED);
    ok([ctl, ctlR].every((x) => x.first === A && x.said === 0 && asTrain(x)), 'CONTROL (a terminal started as a resume of A): its second program\'s command names A ⇒ A stays, with the hub alive and over a restart — no write, no ask', { ctl, ctlR });
    const fork = await scene('reopen-fork', 'live', FORK);
    ok(cured(fork), 'A COMMAND THAT NAMES ANOTHER THREAD (a terminal started as a fork — refused at the create today, the rule read on its command): the adopted thread is not the one it names ⇒ let go, the third one adopted', fork);
    // r15081: THE RECORD LOSES THE ID BEFORE THE DEVICE IS ASKED AGAIN
    const armNow = require(M.write('src/server/boot-restore.js', anchored(brSrc, '  lost.then(() => {\n', '  Promise.resolve().then(() => {\n', 'r15081-ask-before-the-record'), 'r15081-ask-before-the-record'));
    const slow = await scene('reopen-slow', 'live', NEW, { slow: true }), slowR = await scene('reopen-slow-red', 'live', NEW, { slow: true, BRm: armNow });
    ok(formed(slow) && slow.held.formed && slow.afterOpen === null && slow.held.asks === 0 && slow.held.rec === A && slow.held.why && slow.asksBeforePrompt >= 1 && slow.end === B && slow.recEnd === B, 'THE ORDER: while the record\'s write is out the device is not asked (its record still names A) and the refusal says «not matched yet»; once it answered the device is asked, B adopted', slow);
    ok(formed(slowR) && slowR.held.formed && slowR.held.rec === A && slowR.held.asks >= 1, `RED (the ask not waiting for the write): the device asked ${slowR.held.asks} time(s) while the record still names A`, slowR);
    const btw = await scene('reopen-between', 'between', NEW);
    ok(btw.open && btw.registered && btw.afterOpen === null && btw.back.asked === 0 && btw.back.registered && btw.back.id === null && btw.back.open && btw.opens === 2 && btw.asksBeforePrompt >= 1 && btw.end === B && btw.recEnd === B && btw.said === 1 && owed(btw), 'A HUB THAT ENDS BETWEEN THE TWO comes back with NO id — never the old one — and asks: B adopted; the start\'s groups are owed B again (its record says so) and the thread let go is still named', btw);
    // 主开发 r15104: what is left after the let-go, each half's red — the mark at the let-go, the mark after a restart, the record's word
    const cutBR = (a, b, tag) => require(M.write('src/server/boot-restore.js', anchored(brSrc, a, b, tag), tag));
    const noMark = await scene('reopen-no-mark', 'live', NEW, { BRm: cutBR("  s._birthBind = birthBindOwed(s);   // its start's groups took the thread that ended: they are owed the next one\n", '', 'r15104-no-mark') });
    const noBack = await scene('reopen-no-mark-back', 'between', NEW, { BRm: cutBR('    Object.assign(session, startBack(session, meta));   // 主开发 r15104 (a), row B-16eb', '    // 主开发 r15104 (a), row B-16eb', 'r15104-no-mark-back') });
    const noWordKept = await scene('reopen-no-letgo-word', 'between', NEW, { BRm: cutBR('      _letGoThreads: letGoThreadsOf(meta.letGoThreads),', '      _letGoThreads: null,', 'r15104-no-letgo-word') });
    ok(noMark.end === B && noMark.owes === null && JSON.stringify(noMark.letGo) === JSON.stringify([A]), 'RED (a let-go that arms no mark — the train): B is adopted and no group of the start is owed it', noMark);
    ok(noBack.end === B && noBack.owes === null && JSON.stringify(noBack.letGo) === JSON.stringify([A]), 'RED (a restore that does not read it back): the hub that ended between comes back and owes nothing', noBack);
    ok(noWordKept.end === B && noWordKept.letGo === null && JSON.stringify(noWordKept.owes) === OWED, 'RED (the record\'s word not read back): the thread let go is forgotten, so a saved window of it is one of the new conversation again (row B-16eb: the mark is in the record by itself and still names it)', noWordKept);
    // row B-16eb: WHAT A RECORD HOLDS OF A START COMES BACK BY THE REAL RESTORE — terminals of this computer, and one of a paired machine (the scene, over its restart). (The two other roads, a pipe of this
    // computer opened again and an ssh keeper's, read it by the same line: test-older-conversation-start ⑤ counts the three)
    const DEBT = { groupId: GROUPS[0], groupIds: GROUPS, by: null }, OLDER = { id: A, is: 'older', why: 'before', groups: GROUPS }, TYPED = { id: null, is: 'older', why: 'typed', groups: [] }, HALF = { startOwes: { groupId: GROUPS[1], groupIds: [GROUPS[1]], by: null }, begunNot: { ...OLDER, groups: [GROUPS[0]] } };
    const KEPT = [{ backendSessionId: 't-owes', startOwes: DEBT }, { backendSessionId: A, startOwes: null, begunNot: OLDER }, { startOwes: DEBT, begunNot: TYPED }, { backendSessionId: 't-own', startOwes: null, begunId: 't-own' }], LEFT = [{ owes: DEBT, not: null, begun: null }, { owes: null, not: OLDER, begun: null }, { owes: DEBT, not: TYPED, begun: null }, { owes: null, not: null, begun: 't-own' }];
    const startsBack = async (tag, BRm) => {
      const d = dataDir(tag), X = instance(BRm, d), ids = KEPT.map((more, i) => { const { sock, id } = X.add(i + 1), f = path.join(d, 'meta', sock + '.json'); fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(fs.readFileSync(f, 'utf8')), taskId: GROUPS[0], taskIds: GROUPS, ...more })); return id; });
      return (await logged(async () => { X.api.restoreSessions(); return ids.map((id) => startOf(X.activeSessions.get(id) || {})); })).r;
    };
    const unread = (tag) => cutBR('    Object.assign(session, startBack(session, meta));   // 主开发 r15104 (a), row B-16eb', '    // 主开发 r15104 (a), row B-16eb', tag), text = JSON.stringify;
    const here = await startsBack('starts-back', BR), hereR = await startsBack('starts-back-red', unread('b16eb-not-read-back'));
    ok(text(here) === text(LEFT) && hereR[0].owes === null && hereR[1].not === null, 'WHAT A START STILL OWES ITS GROUPS, and whose conversation its window shows, are read back from the record by the restore itself: owed, older, known older before it has an id, its own (RED: the line that reads them is not there: nothing is owed, and the older one is a member again)', { here, hereR });
    const far = await scene('starts-back-far', 'restart', RESUMED, { record: HALF }), farR = await scene('starts-back-far-red', 'restart', RESUMED, { record: HALF, BRm: unread('b16eb-not-read-back-far') });
    ok(text([far.asRead.owes, far.asRead.not]) === text([HALF.startOwes, HALF.begunNot]) && farR.asRead.owes === null && farR.asRead.not === null, '…and of a terminal of a paired machine, half settled: the one group it still owes, the other that its older conversation did not join (RED as above)', { far: far.asRead, farR: farR.asRead });
    const keepCut = require(M.write(BRG, anchored(bgSrc, 'if (ready.existing !== true) this._programOpened(', 'this._programOpened(', 'r15077-kept-as-new'), 'r15077-kept-as-new'));
    const CLP = 'src/agentd/client.js', noKept = require(M.write(CLP, anchored(fs.readFileSync(path.join(REPO, CLP), 'utf8'), 'resolveReady({ pid: handle.pid, existing: true });', 'resolveReady({ pid: handle.pid });', 'r15109-client-no-word'), 'r15109-client-no-word')).DeviceManager;
    const keep = await scene('reopen-kept', 'live', NEW, { kept: true }), keepR = await scene('reopen-kept-red', 'live', NEW, { kept: true, lib: keepCut }), keepC = await scene('reopen-kept-client-red', 'live', NEW, { kept: true, DM: noKept }), over = await scene('reopen-kept-gone', 'live', NEW, { kept: 'gone' }), ref = await scene('reopen-refused', 'live', NEW, { refused: true });
    ok(asTrain(keep) && keep.said === 0, 'A HELD PROGRAM ATTACHED AGAIN KEEPS ITS THREAD (B-fb3d met: the way back\'s own words, the real bridge and the real client, over a device that answers a pid alone and the holder\'s own word): nothing let go; the same terminal opened anew, above, lets it go', keep);
    ok(over.answered && over.over && !over.open && over.registered && over.afterOpen === A && over.recEnd === A && over.said === 0 && over.asks === 0 && over.patches.length === 0, 'A WAY BACK WHOSE HOLDER IS GONE (r15117) ends by name, never answered as open: no new program is told, and the ended conversation keeps its own thread — a Resume names it', over);
    ok(formed(keepC) && keepC.said === 1 && keepC.afterOpen === null, 'RED (the client\'s answer without its word): the living program\'s own thread is let go at its reattach', keepC);
    ok(formed(keepR) && keepR.said === 1 && keepR.afterOpen === null, 'RED (the answer\'s `existing` not looked at): the kept program\'s own thread is let go', keepR);
    // B-fb3d (r15172): BOTH IDS COME BACK THROUGH THE SESSION RECORD — written by the create (src/ws-create.js), read by the restore
    const noIds = require(M.write('src/server/boot-restore.js', anchored(anchored(brSrc, '      keeperSid: meta.keeperSid || null,\n', '', 'r15172-no-holder'), '      _dialDeviceId: meta.dialDeviceId || null,\n', '', 'r15172-no-device'), 'r15172-no-ids'));
    const ids = await scene('reopen-held-ids', 'restart', NEW, { kept: true, holder: 'sess-929-1760480929000' }), idsR = await scene('reopen-held-ids-red', 'restart', NEW, { kept: true, holder: 'sess-929-1760480929000', BRm: noIds });
    const wcs = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
    ok(ids.registered && ids.open && JSON.stringify(ids.ids) === '["sess-929-1760480929000","d1"]' && idsR.registered && JSON.stringify(idsR.ids) === '[null,null]' && wcs.includes('            keeperSid: session.keeperSid || null,\n            dialDeviceId: session._dialDeviceId || null,\n'), 'A HELD TERMINAL OVER A HUB RESTART: its record names the holder (an earlier window\'s id) and the machine\'s device, and the restored session has both; RED (a restore that reads neither, a copy): a program no Terminate and no Resume of this hub finds again', { ids: ids.ids, red: idsR.ids });
    ok(ref.answered && !ref.open && ref.opens === 1 && ref.afterOpen === A && ref.recEnd === A && ref.patches.length === 0, 'CONTROL (the device refuses the open): no new program, nothing let go', ref);
    // an answer about the program BEFORE the last open, still out when it opened, is never adopted (its thread is A's); the next ask adopts
    const race = async (Lib) => {
      const s = {}, q = []; let answer = null; const turnOf = () => new Promise((r) => setImmediate(r));
      Lib.armCodexWitness({ id: 'w', session: s, activeSessions: new Map([['w', s]]), wrapperOf: () => null, ownAsync: () => new Promise((r) => { answer = r; }), onAdopt: (t) => { s.backendSessionId = t; return true; }, schedule: (fn) => { q.push(fn); return null; }, now: () => 0, log: () => { } });
      q.shift()(); await turnOf(); Lib.noteProgramOpened(s); answer({ threadId: A }); await turnOf();
      const crossed = s.backendSessionId || null;
      if (q.length) { q.shift()(); await turnOf(); answer({ threadId: B }); await turnOf(); }
      return { crossed, then: s.backendSessionId || null };
    };
    const rc = await race(CS), rcR = await race(M.load(CSP, anchored(csSrc, "        if (v && v.threadId && PROGRAMS_OPENED.get(session) !== programs) { next(); return; }", '', 'r15077-late-answer'), 'r15077-late-answer'));
    ok(rc.crossed === null && rc.then === B && rcR.crossed === A, `an answer whose ask began before the last open is dropped, the next one adopted (${JSON.stringify(rc)}); RED (not compared): the ended program's thread adopted again (${JSON.stringify(rcR)})`, { rc, rcR });
    const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), wir = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    ok(srv.includes('  sessionWordOf, keepBegins, keepSettles, dialProgramOpened,') && srv.includes('jobsWiring, openRoads, whenRoadsKnown, dialProgramOpened,') && wir.includes('whenRoadsKnown = null, dialProgramOpened = null,') && wir.includes('  onProgram: dialProgramOpened,'),
      'the wiring: server.js hands the restore\'s own dialProgramOpened to the module that makes the dial bridge, and the bridge takes it as onProgram');
    ok(srv.includes('keepSettles, dialProgramOpened, dialProgramBack,') && srv.includes('whenRoadsKnown, dialProgramOpened, dialProgramBack,') && wir.includes('dialProgramOpened = null, dialProgramBack = null,') && wir.split('  onBack: dialProgramBack,').length === 2,
      '…and dialProgramBack beside it, taken as onBack: a terminal that is back on the program its machine held is asked about again (row B-8656)');
    const SAYS = 'letGo: s._letGoThreads || undefined', lists = { live: srv.split(SAYS).length - 1, active: fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8').split(SAYS).length - 1 };
    ok(lists.live === 1 && lists.active === 1, 'the wiring (r15104 (b)): both lists a page matches its saved windows against — the live list (server.js) and GET /api/active — say the threads let go', lists);
  }
} catch (e) { fail++; console.error('  ✗ threw: ' + ((e && e.stack) || e)); }

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
