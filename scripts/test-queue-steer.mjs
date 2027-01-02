#!/usr/bin/env node
// QUEUED vs STEERED input (owner ask 2026-09-06: "codex has two send modes —
// a message sent during a turn is QUEUED, with a control to convert it to
// STEERED, which injects it at the agent's next reply"). This suite owns the
// GENERIC framework rows; the wrapper↔app-server behaviour lives in
// test-codex-p2-wrapper (real wrapper vs a stub app-server) and
// test-acp-harness (real acp-wrapper vs a mock ACP agent).
//
//   ① CAPABILITY, never a backend id: backend-caps `inputModes`
//      {queue, steer, queueOps} per harness, mirrored by the client's
//      BACKEND_META caps row, internally consistent (steer ⇒ queue+queueOps).
//   ② ADAPTER VERB `formatQueueOp({op,id})`: each adapter formats the frames it
//      can honour and REFUSES the rest WITH A REASON (the accept-and-ignore
//      failure of 2.361.4 is what we are avoiding).
//   ③ ws 'queue-op' VALIDATION against TWO gates — the harness caps row AND
//      the RUNNING wrapper's own sidecar advert (a session spawned before this
//      release satisfies the row and drops the frame: 2.361.1/2.364.1) —
//      coded, never silent, and never a session-scoped error that would flip a
//      live window read-only (inc-mt2arppw). The scoped-refusal codes are an
//      EXPLICIT set: 'ended-during-attach' is coded AND fatal, and must keep
//      taking the view-only rescue.
//   ④ NORMALIZER: queue_changed → a `meta` op (session state, NOT a transcript
//      message) + the bubble chip; multi-queue semantics (steering N injects
//      ONLY N, the others keep their order); the failure sentences.
//   ⑤ CLIENT: a DOM-free render of the queue strip from the REAL ChatInput
//      (markup + escaping + which controls each capability set offers).
//   ⑥ THE LIVE SURFACE: the REAL wrapper against a REAL `codex app-server`
//      (no turn started, nothing billed) — every other row here is written
//      against a shape WE wrote down, and the design this was built from
//      assumed a `thread/queue/remove` that does not exist on 0.153.4. A
//      renamed method or param must fail HERE, not in a fleet report.
//      Evidence-SKIPs (with the reason) without the binary or a login.
//   ⑦ FUNCTIONAL client: chat-view is DOM-free at import, so a REAL
//      normalizer-produced bubble drives the REAL _steerQueuedMessage into a
//      REAL ws frame (the round-1 blocker was a join on a field nobody wrote —
//      every grep-level pin passed), and _onSessionError is driven for both
//      meanings of a per-session `error`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ONBOARDED_SOURCE, withoutVendorKeys, VENDOR_KEY_ENV, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses, CSP_REPORTS_ENV, freePort } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
// B-1279 (主开发 r9490): a Chrome of this suite THROUGH THE ONE SCRUB (keeper-record-ends driverEnv over the vendor-key scrub): its own
// folder the run's root and its TMPDIR, its HOME under it; the session names, the vendor keys and the runner's own names dropped
const chromeScrub = (root) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [root], tmp: root, home: path.join(root, 'chrome-home') });
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
// A SUITE ENDS WHAT IT STARTS (主开发 r1108 — the integrator's watcher found a «vibespace-device» of this suite alive after it ended): the
// scratch hub starts its own device agent, detached into its own session by design (src/agentd/client.js — «a server restart never
// touches the daemon»; it never ends itself), so the hub's kill never reaches it. Every process rooted in the suite's folders (its HOME,
// its tree — scripts/scratch.mjs endRootedProcesses) is ended, WAITED for (bounded), and any still alive is said by name
const endRootsAndSay = (roots, ms = 5000) => {
  const pids = new Set();
  const live = (p) => { try { const s = fs.readFileSync(`/proc/${p}/stat`, 'latin1'); return s.slice(s.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };
  for (let pass = 0; pass < 2; pass++) {   // a second pass catches a child forked meanwhile
    for (const r of roots) { try { for (const p of endRootedProcesses(r)) pids.add(p); } catch (e) { console.error(`  ! the end refused ${r}: ${e.message}`); } }
    const until = Date.now() + ms;
    while ([...pids].some(live) && Date.now() < until) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);   // a bounded wait for their END (no CPU spent)
  }
  for (const p of [...pids].filter(live)) { let c = '?'; try { c = fs.readFileSync(`/proc/${p}/comm`, 'utf8').trim(); } catch { } console.error(`  ! still alive after the suite's end: pid ${p} (${c}) rooted in ${roots.join(', ')}`); }
};
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
// lane claude-md-diet (B-23e7): the per-file / per-incident index lines moved out of CLAUDE.md into the kb INDEX heads
const indexHead = (f) => ((t) => (t.split(/^## INDEX\b.*$/m)[1] || '').split(/^## /m)[0])(read(f));
// Every pre-fix copy of src/lib/chat-view.js is written OUTSIDE the tree
// (scripts/mutant-copy.mjs: this process's scratch dir as `.mjs`, every
// relative import rewritten to the real file's URL, so the copy's module graph
// is exactly a sibling's); ⑮ measures that while they exist.
const MUTQ = mutantCopies('queue-steer', REPO);


console.log('— ① the capability row (backend-caps ⇄ client META)');
{
  const { BACKEND_CAPS, capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const { BACKEND_META } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const { chatHarnessIds, HARNESSES } = require(path.join(REPO, 'src/harnesses/index.js'));
  const { QUEUE_VERBS, deriveInputModes } = require(path.join(REPO, 'src/backend-caps.js'));
  const shape = (queue, verbs) => JSON.stringify({ queue, steer: verbs.includes('steer'), queueOps: verbs.length > 0, queueVerbs: verbs });
  for (const id of Object.keys(BACKEND_CAPS)) {
    const m = BACKEND_CAPS[id].inputModes;
    ok(`${id}: declares a queueVerbs TABLE ⊆ the closed set (a typo'd verb is not a capability)`, gateOf(Array.isArray(m?.queueVerbs)) && verdictOf(m.queueVerbs.every((v) => QUEUE_VERBS.includes(v))), m);
    // THE DERIVATION LAW: the booleans are a VIEW of the table, never a second
    // place to edit — a row whose steer disagrees with its list is the exact
    // two-sources-of-truth bug the table replaced.
    ok(`${id}: steer === queueVerbs.includes('steer') (derived, not declared)`, m.steer === m.queueVerbs.includes('steer'), m);
    ok(`${id}: queueOps === (queueVerbs.length > 0)`, m.queueOps === (m.queueVerbs.length > 0), m);
    // A harness that can steer must also be able to queue and to enumerate:
    // steering means "take THIS queued item and inject it", which needs both.
    ok(`${id}: steer ⇒ queue + queueOps (a steer names a queued item)`, !m.steer || (gateOf(m.queue) && verdictOf(m.queueOps)), m);
    ok(`${id}: queueOps ⇒ queue (nothing to operate on otherwise)`, !m.queueOps || verdictOf(m.queue), m);
  }
  ok('deriveInputModes IS the law (the same function the client mirror uses), and it drops a verb outside the closed set', JSON.stringify(deriveInputModes({ queue: true, queueVerbs: ['steer', 'teleport'] })) === shape(true, ['steer']));
  ok('codex serves ALL SEVEN verbs (add/list/delete/update/reorder/start + turn/steer, every shape dumped from the 0.153.4 schema)', JSON.stringify(capsOf('codex').inputModes) === JSON.stringify({ ...JSON.parse(shape(true, ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'])), frameRemove: 'handed-back' }), capsOf('codex').inputModes);   // B-f3d9 (主开发 r10865): its row declares that a frame's remove hands the words back. From when a picked mode holds is the RUNNING wrapper's word (B-b79a), never the row's
  ok('opencode (ACP v1) removes/reorders/edits its own local queue but cannot steer, and cannot start one early (that queue only exists while a prompt runs)', JSON.stringify(capsOf('opencode').inputModes) === shape(true, ['remove', 'reorder', 'edit']), capsOf('opencode').inputModes);
  // lane claude-steer-inject (2.369.361): «no steer — the CLI takes no input into a running turn» was MEASURED false on 2.1.308
  // (a frame written mid-tool is taken into the turn at the next tool result) — the row gains steer / steer-all and the
  // owner's ruling «A» makes the hand-over plain Enter's door (`enterDoor`)
  ok("claude (2.369.354 → 2.369.361): its WRAPPER owns the mid-turn queue — remove / reorder / edit on its own array, STEER / STEER-ALL hand a held frame to the running turn, NO run-now / run-all (a held frame goes the moment the turn ends); plain Enter's door = steer", JSON.stringify(capsOf('claude').inputModes) === shape(true, ['remove', 'steer', 'steer-all', 'reorder', 'edit']).replace(/\}$/, ',"enterDoor":"steer"}'), capsOf('claude').inputModes);
  ok('shell (terminal-only) has no input queue at all', JSON.stringify(capsOf('shell').inputModes) === shape(false, []));
  ok('an unknown backend gets the all-false NO_CAPS row (never codex\'s by accident)', JSON.stringify(capsOf('gemini').inputModes) === shape(false, []));
  // the client gates its chrome on META; a drifted copy would offer a control
  // the server refuses (or hide one it would honour) — the S7 twin rule
  for (const id of Object.keys(BACKEND_META)) {
    const server = capsOf(id).inputModes, client = BACKEND_META[id].caps?.inputModes;
    if (!BACKEND_META[id].caps) continue;   // shell carries no caps object
    ok(`${id}: client META caps.inputModes deep-equals the server row (no drift)`, JSON.stringify(client) === JSON.stringify(server), { client, server });
  }
  ok('every CHAT harness answers queueState() on its normalizer (one question, one answer everywhere)',
    verdictOf(chatHarnessIds().every((id) => typeof new HARNESSES[id].Normalizer('q').queueState === 'function')),
    chatHarnessIds().filter((id) => typeof new HARNESSES[id].Normalizer('q').queueState !== 'function'));
  ok('claude\'s queueState() is empty until its wrapper publishes (a wrapper spawned before 2.369.354 never does)', new HARNESSES.claude.Normalizer('q').queueState().length === 0 && new HARNESSES.claude.Normalizer('q').queuePublished() === false);
}

console.log('— ② the adapter verb (formatQueueOp)');
{
  const { BackendAdapter } = require(path.join(REPO, 'src/adapters/base.js'));
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  ok('base.js DECLARES formatQueueOp (a harness that never implements it refuses, it does not crash on a missing method)', typeof BackendAdapter.prototype.formatQueueOp === 'function');
  const reg = createAdapterRegistry({ claudeCmd: 'claude', codexCmd: 'codex', codexSandboxSupported: true, chatWrapper: '/w/chat', codexChatWrapper: '/w/codex', acpWrapper: '/w/acp', acpCommands: { opencode: '/usr/bin/opencode' }, ptyWrapper: '/w/pty', buffersDir: '/b' });
  const threw = (fn) => { try { fn(); return null; } catch (e) { return e.message; } };
  const acpAdapter = () => reg.get('opencode');
  const cx = reg.get('codex');
  ok('codex steer → the queue-op frame with the item id', JSON.parse(cx.formatQueueOp({ op: 'steer', id: 'q1' })).type === 'queue-op' && JSON.parse(cx.formatQueueOp({ op: 'steer', id: 'q1' })).op === 'steer' && JSON.parse(cx.formatQueueOp({ op: 'steer', id: 'q1' })).id === 'q1');
  ok('codex remove → the same frame shape', JSON.parse(cx.formatQueueOp({ op: 'remove', id: 'q2' })).op === 'remove');
  ok('codex steer-all needs no id', JSON.parse(cx.formatQueueOp({ op: 'steer-all' })).op === 'steer-all');
  ok('codex: an id-requiring op without an id is REFUSED (never a frame the wrapper would answer with "gone")', verdictOf(/needs an item id/.test(threw(() => cx.formatQueueOp({ op: 'steer' })) || '')));
  ok('codex: an unknown op is refused by name', verdictOf(/unknown queue op "teleport"/.test(threw(() => cx.formatQueueOp({ op: 'teleport', id: 'q' })) || '')));
  // THE VERB TABLE IS A PROMISE: every verb a harness DECLARES must have a
  // construction branch here, and every verb it does NOT declare must be
  // refused. "Declared but unbuildable" is the 2.361.4 accept-and-ignore
  // failure made structurally impossible.
  {
    const { QUEUE_VERBS, capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
    const args = { remove: { id: 'q1' }, steer: { id: 'q1' }, 'steer-all': {}, reorder: { id: 'q1', afterId: 'q2' }, edit: { id: 'q1', text: 'hi' }, 'run-now': { id: 'q1' }, 'run-all': {} };
    for (const [backend, id] of [['codex', 'codex'], ['opencode', 'opencode'], ['claude', 'claude'], ['antigravity', 'antigravity']]) {
      const declared = capsOf(id).inputModes.queueVerbs;
      const a = reg.get(backend);
      for (const verb of QUEUE_VERBS) {
        const out = (() => { try { return JSON.parse(a.formatQueueOp({ op: verb, ...args[verb] })); } catch (e) { return { _throw: e.message }; } })();
        if (declared.includes(verb)) ok(`${id}: declares '${verb}' AND builds its frame`, out.type === 'queue-op' && out.op === (verb === 'remove' ? 'remove' : verb), out);
        else ok(`${id}: does not declare '${verb}' ⇒ the adapter REFUSES it with a reason`, typeof out._throw === 'string' && out._throw.length > 20, out);
      }
    }
  }
  // the relative vocabulary (§2.1 decision 1): the ws layer never speaks the
  // app-server's absolute shapes
  ok('codex reorder carries the RELATIVE anchor', verdictOf((() => { const f = JSON.parse(cx.formatQueueOp({ op: 'reorder', id: 'q1', afterId: 'q2' })); return f.op === 'reorder' && f.id === 'q1' && f.afterId === 'q2'; })()));
  ok('…and afterId null MEANS the front of the queue (a position, carried as such)', JSON.parse(cx.formatQueueOp({ op: 'reorder', id: 'q1', afterId: null })).afterId === null);
  ok('…while a MISSING anchor is refused (the wrapper cannot guess where it goes)', verdictOf(/needs an anchor/.test(threw(() => cx.formatQueueOp({ op: 'reorder', id: 'q1' })) || '')));
  ok('…and an item cannot be anchored to itself', verdictOf(/anchor an item to itself/.test(threw(() => cx.formatQueueOp({ op: 'reorder', id: 'q1', afterId: 'q1' })) || '')));
  ok('codex edit carries the new TEXT only (the wrapper rebuilds the whole input)', verdictOf((() => { const f = JSON.parse(cx.formatQueueOp({ op: 'edit', id: 'q1', text: 'new words' })); return f.op === 'edit' && f.id === 'q1' && f.text === 'new words' && !('input' in f); })()));
  ok('…and an empty edit is refused here (never a frame that would blank a queued message)', verdictOf(/needs the new message text/.test(threw(() => cx.formatQueueOp({ op: 'edit', id: 'q1', text: '   ' })) || '')));
  // THE ONE THAT MUST NOT DEGRADE: thread/queue/start with no id DRAINS the
  // whole queue, so a lost id has to be an error, never a silent run-all.
  ok('RUN-NOW WITHOUT AN ID THROWS (a lost id must never become a drain)', verdictOf(/needs an item id/.test(threw(() => cx.formatQueueOp({ op: 'run-now' })) || '')), threw(() => cx.formatQueueOp({ op: 'run-now' })));
  ok('…and run-all is its OWN verb, a different frame (never run-now minus its id)', JSON.parse(cx.formatQueueOp({ op: 'run-all' })).op === 'run-all' && JSON.parse(cx.formatQueueOp({ op: 'run-all' })).id === null);
  ok('opencode reorder/edit build frames in the SAME relative vocabulary', JSON.parse(acpAdapter().formatQueueOp({ op: 'reorder', id: 'p1', afterId: null })).afterId === null && JSON.parse(acpAdapter().formatQueueOp({ op: 'edit', id: 'p1', text: 'x' })).text === 'x');
  ok('opencode REFUSES run-now/run-all with the structural reason (its queue only exists while a prompt runs)', verdictOf(/one prompt at a time/.test(threw(() => acpAdapter().formatQueueOp({ op: 'run-now', id: 'p1' })) || '')), threw(() => acpAdapter().formatQueueOp({ op: 'run-now', id: 'p1' })));
  const acp = reg.get('opencode');
  ok('opencode remove → a frame', JSON.parse(acp.formatQueueOp({ op: 'remove', id: 'q1' })).op === 'remove');
  {
    const msg = threw(() => acp.formatQueueOp({ op: 'steer', id: 'q1' })) || '';
    ok('opencode STEER is refused WITH THE REASON and what happens instead', gateOf(/no steer/i.test(msg)) && verdictOf(/runs after this turn|after this turn|remove it/i.test(msg)), msg);
  }
  {
    // 2.369.354: the queue is the WRAPPER's — the acp frame vocabulary verbatim; run-now refused HERE, with the reason (steer too
    // until 2.369.361 — lane claude-steer-inject: it now hands a held row to the running turn)
    const cl = reg.get('claude');
    ok('claude remove / reorder (afterId null = the front) / edit → the SAME frames as the ACP wrapper reads', JSON.stringify(JSON.parse(cl.formatQueueOp({ op: 'remove', id: 'q1' }))) === JSON.stringify({ type: 'queue-op', op: 'remove', id: 'q1' })
      && JSON.parse(cl.formatQueueOp({ op: 'reorder', id: 'q1', afterId: null })).afterId === null && JSON.parse(cl.formatQueueOp({ op: 'edit', id: 'q1', text: 'x' })).text === 'x');
    const msg = threw(() => cl.formatQueueOp({ op: 'steer', id: 'q1' })) || '';
    ok('claude STEER (2.369.361 — was refused «takes no input into a running turn», MEASURED false on 2.1.308) → the frame that hands a held row to the running turn; steer-all → the codex shape (id null)', !msg && cl.formatQueueOp({ op: 'steer', id: 'q1' }) === JSON.stringify({ type: 'queue-op', op: 'steer', id: 'q1' }) && cl.formatQueueOp({ op: 'steer-all' }) === JSON.stringify({ type: 'queue-op', op: 'steer-all', id: null }), msg);
    ok('claude run-now is refused with its reason (a held frame goes the moment the turn ends)', verdictOf(/as soon as the current turn ends/.test(threw(() => cl.formatQueueOp({ op: 'run-now', id: 'q1' })) || '')));
    ok('claude formats the resync ASK (its wrapper serves queue-resync)', cl.formatQueueResync() === JSON.stringify({ type: 'queue-resync' }));
  }
  ok('shell inherits the base refusal (a terminal has no input queue)', verdictOf(/no input-queue operations/.test(threw(() => reg.get('shell').formatQueueOp({ op: 'remove', id: 'x' })) || '')));
}

console.log('— ③ the ws case gates on the caps row AND the running wrapper');
{
  // (③ the ws case's source-text legs — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  {
    const { QUEUE_EDIT_MAX_CHARS, QUEUE_OP_MAX_BYTES } = require(path.join(REPO, 'src/server/wrapper-files.js'));
    const wrapperCap = Number(/const QUEUE_EDIT_MAX_CHARS = (\d+);/.exec(read('data/bin/codex-chat-wrapper.js'))?.[1]);
    ok(`…and the server's cap IS the wrapper's own (${QUEUE_EDIT_MAX_CHARS} = ${wrapperCap}) — refusing at a limit the wrapper does not share would refuse edits it would have accepted`,
      QUEUE_EDIT_MAX_CHARS === 20000 && wrapperCap === QUEUE_EDIT_MAX_CHARS, { QUEUE_EDIT_MAX_CHARS, wrapperCap });
    ok('…and the transport ceiling is the SAME 64KiB the chat-input typing path (src/server/user-input.js) treats as the shredding threshold', QUEUE_OP_MAX_BYTES === 64 * 1024 && verdictOf(/stdinPayload\.length > 64 \* 1024/.test(read('src/server/user-input.js')))); // THE typing path moved out of the ws case (design-user-inbox-reply D1.1)
  }
  // (③ finding 3 + gate ② — source-text legs — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  {
    // (the verb-less advert's source pin — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    const { wrapperCaps } = require(path.join(REPO, 'src/server/wrapper-files.js'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qcaps-'));
    fs.writeFileSync(path.join(dir, 'sess-old.json'), JSON.stringify({ caps: { inputQueue: true } }));
    fs.writeFileSync(path.join(dir, 'sess-new.json'), JSON.stringify({ caps: { inputQueue: true, queueVerbs: ['remove', 'reorder'] } }));
    fs.writeFileSync(path.join(dir, 'sess-none.json'), JSON.stringify({ caps: { frameFile: true } }));
    ok('…proven against a REAL sidecar file: old build ⇒ the legacy three', JSON.stringify(wrapperCaps(dir, 'sess-old', '/x').queueVerbs) === JSON.stringify(['remove', 'steer', 'steer-all']));
    ok('…a build that NAMES its verbs ⇒ exactly those', JSON.stringify(wrapperCaps(dir, 'sess-new', '/x').queueVerbs) === JSON.stringify(['remove', 'reorder']));
    ok('…and a wrapper with no queue at all ⇒ none', JSON.stringify(wrapperCaps(dir, 'sess-none', '/x').queueVerbs) === '[]' && wrapperCaps(dir, 'sess-none', '/x').inputQueue === false);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  // (③ the client's queue writers, the strip wiring and the wrappers' Stop — source-text legs — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
}

console.log('— ④ the normalizer: session state + chips + multi-queue semantics');
{
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const mm = new CodexMessageManager('q');
  const ops = []; mm.onOp((o) => ops.push(o));
  const user = (text, msgId) => mm.processLive({ timestamp: new Date().toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: msgId, content: [{ type: 'input_text', text }] } });
  const ev = (type, payload) => mm.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type, ...payload } });
  user('one', 'm1'); user('two', 'm2');
  ev('queue_changed', { items: [{ id: 'q1', msgId: 'm1', preview: 'one', ts: 1, kind: 'user' }, { id: 'q2', msgId: 'm2', preview: 'two', ts: 2, kind: 'user' }], turn_id: 't1' });
  const metaOps = ops.filter((o) => o.op === 'meta' && o.subtype === 'queue');
  ok("queue_changed is a {op:'meta', subtype:'queue'} op carrying the WHOLE queue", metaOps.length === 1 && metaOps[0].items.length === 2, metaOps);
  ok('…and NOTHING enters the transcript (session state, not a message)', mm.messages.filter((m) => m.role === 'system').length === 0 && mm.messages.length === 2, mm.messages.map((m) => m.role));
  ok('queueState() is the attach payload', mm.queueState().length === 2);
  ok("both bubbles wear a 'queued' chip, delivered as edit ops", gateOf(mm.messages.every((m) => m.queueState === 'queued')) && ops.filter((o) => o.op === 'edit' && o.fields?.queueState === 'queued').length === 2);
  // MULTI-QUEUE SEMANTICS: steering #2 injects ONLY #2; #1 keeps its place.
  ev('queue_op_result', { op: 'steer', id: 'q2', msg_id: 'm2', ok: true });
  ev('queue_changed', { items: [{ id: 'q1', msgId: 'm1', preview: 'one', ts: 1, kind: 'user' }], turn_id: 't1' });
  ok("the steered bubble becomes 'steered'; the other stays 'queued' and keeps its place", mm.messages[1].queueState === 'steered' && mm.messages[0].queueState === 'queued' && mm.queueState().length === 1 && mm.queueState()[0].msgId === 'm1');
  ok('a steered item is not in the queue any more (it never runs twice)', !mm.queueState().some((i) => i.msgId === 'm2'));
  // it LEFT the queue with no steer/remove ⇒ it RAN ⇒ the chip clears
  ev('queue_changed', { items: [], turn_id: null });
  ok("a queued item that simply RUNS loses its chip (a bubble never claims to be queued forever)", mm.messages[0].queueState === null && mm.messages[1].queueState === 'steered', mm.messages.map((m) => m.queueState));
  // removal
  user('three', 'm3');
  ev('queue_changed', { items: [{ id: 'q3', msgId: 'm3', preview: 'three', ts: 3, kind: 'user' }] });
  ev('queue_op_result', { op: 'remove', id: 'q3', msg_id: 'm3', ok: true });
  ok("a removed bubble wears 'removed'", mm.messages[2].queueState === 'removed');
  // a queued message with NO bubble of its own (a peer message) still SPEAKS
  const mm2 = new CodexMessageManager('q2');
  mm2.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queued_input', msg_id: '', turn_id: 't1' } });
  ok('queued_input with no bubble to stamp falls back to the visible system card (never silent)', verdictOf(mm2.messages.some((m) => m.role === 'system' && /Queued — runs after the current turn/.test(m.content[0].text))), mm2.messages);
  // WRAPPER SKEW, normalizer side (round-1 review): a codex session spawned
  // BEFORE this release emits `queued_input` (it has since 2.369.20) and never
  // a `queue_changed`. Stamping a chip there paints a 'Queued' badge that can
  // never clear and never be acted on — so with no published queue we keep the
  // old system card, which at least states the truth.
  const mm4 = new CodexMessageManager('q4');
  ok('a wrapper that has published no queue is not treated as one that has', mm4.queuePublished() === false);
  mm4.processLive({ timestamp: new Date().toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: 'z1', content: [{ type: 'input_text', text: 'later' }] } });
  mm4.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queued_input', msg_id: 'z1', turn_id: 't9' } });
  ok('PRE-RELEASE WRAPPER: queued_input keeps the old system card and stamps NO dead chip', mm4.messages.find((m) => m.role === 'user')?.queueState == null && verdictOf(mm4.messages.some((m) => m.role === 'system' && /Queued — runs after the current turn/.test(m.content[0].text))), mm4.messages.map((m) => [m.role, m.queueState]));
  mm4.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [{ id: 'zq', msgId: 'z1', preview: 'later', kind: 'user' }] } });
  ok('…and the moment the wrapper DOES publish a queue, the chip appears and queuePublished() flips', mm4.queuePublished() === true && mm4.messages.find((m) => m.role === 'user')?.queueState === 'queued');
  // the failure sentences: every one says what happens to the message NOW
  const F = CodexMessageManager.queueOpFailureText;
  ok('review/compact turn: refused, and the message still runs when the turn ends', gateOf(/Cannot steer during a review turn/.test(F({ op: 'steer', reason: 'not-steerable', kind: 'review' }))) && verdictOf(/runs when this turn ends/.test(F({ op: 'steer', reason: 'not-steerable', kind: 'review' }))));
  ok('compact turn is named as such', verdictOf(/compact turn/.test(F({ op: 'steer', reason: 'not-steerable', kind: 'compact' }))));
  ok('the turn ended between click and RPC: "it will simply run next"', gateOf(/simply run next/.test(F({ op: 'steer', reason: 'turn-mismatch' }))) && verdictOf(/simply run next/.test(F({ op: 'steer', reason: 'no-active-turn' }))));
  ok('gone: it already ran', verdictOf(/already ran/.test(F({ op: 'remove', reason: 'gone' }))));
  ok('an unclassified failure still carries the server\'s own words', verdictOf(/Could not steer the queued message: boom/.test(F({ op: 'steer', reason: 'error', detail: 'boom' }))));
  ok('a steer whose queued copy could NOT be deleted warns about the double run', verdictOf((() => { const m3 = new CodexMessageManager('q3'); m3.processLive({ timestamp: '', type: 'event_msg', payload: { type: 'queue_op_result', op: 'steer', id: 'q', msg_id: '', ok: true, reason: 'steered-not-dequeued' } }); return m3.messages.some((x) => /may run a second time/.test(x.content?.[0]?.text || '')); })()));
  // ACP normalizer: same ops, same chips
  const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const am = new AcpMessageManager('a'); const aops = []; am.onOp((o) => aops.push(o));
  am.processLive({ ts: new Date().toISOString(), type: 'acp', kind: 'user', msgId: 'a1', content: [{ type: 'text', text: 'hello' }] });
  am.processLive({ ts: new Date().toISOString(), type: 'acp', kind: 'queue_changed', items: [{ id: 'p1', msgId: 'a1', preview: 'hello', ts: 1, kind: 'user' }] });
  ok('ACP: queue_changed → the SAME meta op + the SAME chip (one client path for both harnesses)', gateOf(aops.some((o) => o.op === 'meta' && o.subtype === 'queue' && o.items.length === 1)) && am.messages.find((m) => m.role === 'user')?.queueState === 'queued' && am.queueState().length === 1);
  am.processLive({ ts: new Date().toISOString(), type: 'acp', kind: 'queue_op_result', op: 'remove', id: 'p1', msg_id: 'a1', ok: true });
  ok("ACP: a removed entry's bubble wears 'removed'", am.messages.find((m) => m.role === 'user')?.queueState === 'removed');
  ok('ACP: the user bubble carries its webui msgId too (one join, both harnesses)', am.messages.find((m) => m.role === 'user')?.webuiMsgId === 'a1');
  ok("the meta op CARRIES the wrapper's advert, so a window created before the sidecar existed turns its controls on", gateOf(aops.some((o) => o.op === 'meta' && o.subtype === 'queue' && o.supported === true)) && verdictOf(ops.some((o) => o.op === 'meta' && o.subtype === 'queue' && o.supported === true)));
  ok('every CHAT normalizer answers queuePublished() (the same question everywhere; a fresh claude normalizer says not yet — its wrapper has not spoken)', gateOf([mm, am].every((n) => typeof n.queuePublished === 'function')) && require(path.join(REPO, 'src/message-manager.js')).MessageManager.prototype.queuePublished() === false);
}

// ⑨ THE Alt+Enter STEER CHORD (2026-09-07 owner ask: "顺便加入一个queue的快捷键,
// 不支持queue的就不显示"). The PURE caps→surfaces decision first: it is the
// ONE thing the chord, the hint, the ≤768px button and Session Properties all
// read, so a wrong answer here is wrong on four surfaces at once.
console.log('— ⑨a the PURE send-mode predicate (caps → {showHint, allowSteerChord})');
{
  const { composerSendModes } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const m = (id) => composerSendModes(capsOf(id).inputModes);
  const cx = m('codex');
  ok('codex (queue+steer+queueOps): both segments AND the chord', cx.showHint === true && cx.queueSegment === true && cx.steerSegment === true && cx.allowSteerChord === true, cx);
  const oc = m('opencode');
  ok('opencode (queue+queueOps, NO steer): the hint mentions Enter only, and Alt+Enter is not a chord', oc.showHint === true && oc.queueSegment === true && oc.steerSegment === false && oc.allowSteerChord === false, oc);
  const cl = m('claude');
  ok('claude (2.369.361 — two doors, lane claude-steer-inject): Enter HANDS it to the running turn, Alt+Enter HOLDS it — both segments, the HOLD chord (never the steer one)', cl.showHint === true && cl.enterDoor === 'steer' && cl.altDoor === 'queue' && cl.queueSegment === true && cl.steerSegment === true && cl.allowSteerChord === false && cl.allowHoldChord === true && cl.steerOnEnter === true, cl);
  const sh = m('shell');
  ok('shell (no input queue at all): nothing', sh.showHint === false && sh.allowSteerChord === false, sh);
  ok('an unknown backend / missing caps object is the all-false row (never codex\'s by accident)', verdictOf([composerSendModes(undefined), composerSendModes(null), composerSendModes({}), m('gemini')].every((r) => r.showHint === false && r.allowSteerChord === false)));
  // the chord is the SAME fact as the steer segment: a chord that silently
  // degraded to a plain send would be worse than no chord at all
  // lane claude-steer-inject: the chord is the SECOND key's door — steer (codex) or hold (claude, whose Enter steers) — and
  // each chord is the same fact as that door; the steer segment is the harness row's steer, on whichever key carries it
  ok('each chord is the SAME fact as the second key\'s door on every declared harness (one fact, never two): allowSteerChord ⇔ altDoor steer, allowHoldChord ⇔ altDoor queue', verdictOf(Object.keys(require(path.join(REPO, 'src/backend-caps.js')).BACKEND_CAPS).every((id) => m(id).allowSteerChord === (m(id).altDoor === 'steer') && m(id).allowHoldChord === (m(id).altDoor === 'queue'))));
  ok('…and the steer door (segment or chord) is never offered without the harness row saying steer', verdictOf(Object.keys(require(path.join(REPO, 'src/backend-caps.js')).BACKEND_CAPS).every((id) => m(id).steerSegment === capsOf(id).inputModes.steer && (!m(id).allowSteerChord || capsOf(id).inputModes.steer))));
  // it reads the LIVE intersection, so no wrapper advert ⇒ nothing offered
  ok('the all-false intersection chat-view returns without a wrapper advert yields no hint and no chord', composerSendModes({ queue: false, steer: false, queueOps: false }).showHint === false);
}

console.log('— ⑤ the client strip (DOM-free render of the REAL ChatInput)');
{
  const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-')), 'chat-input.mjs');
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/chat-input.js')], bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
  const noop = () => {};
  // chat-input now imports agent-meta (the PURE composerSendModes lives with
  // the other caps helpers), and agent-meta installs a backend-icon
  // MutationObserver at import when `window` exists — the browser-emulating
  // stub below owes it the constructor (the test-search-card-title idiom).
  class NoopObserver { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
  for (const k of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) { try { Object.defineProperty(globalThis, k, { value: NoopObserver, configurable: true, writable: true }); } catch {} }
  const mkEl = () => ({ className: '', dataset: {}, _html: '', classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} }, set innerHTML(v) { this._html = v; }, get innerHTML() { return this._html; }, appendChild() {}, append() {}, querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}, setAttribute() {}, getAttribute() { return null; }, focus() {} });
  for (const [k, v] of Object.entries({ addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: noop, getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1024, innerHeight: 768, location: { origin: 'http://test', href: 'http://test/', hostname: 'test', protocol: 'http:' } })) {
    try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch {}
  }
  globalThis.window = globalThis;
  globalThis.document = { createElement: mkEl, getElementById: () => null, body: mkEl(), documentElement: mkEl(), head: mkEl(), addEventListener: noop, removeEventListener: noop, querySelector() { return null; }, querySelectorAll() { return []; }, createTextNode: (t) => ({ textContent: t }) };
  try { Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', userAgent: 'node' }, configurable: true, writable: true }); } catch {}
  globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const { ChatInput } = await import(out);
  const { deriveInputModes: derive } = require(path.join(REPO, 'src/backend-caps.js'));
  const items = [
    { id: 'q1', msgId: 'm1', preview: 'first one', text: 'first one', ts: 1, kind: 'user' },
    { id: 'q2', msgId: '', preview: 'ping', ts: 2, kind: 'peer', from: 'session B' },
  ];
  // B-f3d9 U3's follow (主开发 r10778, ONE gate — src/queue-chips.js queueRowSteerable): a peer's frame takes no ⚡ and joins no «Steer
  // all», so «Steer all» is shown over a second line of the person's own
  const MINE2 = { id: 'q3', msgId: 'm3', preview: 'second of mine', text: 'second of mine', ts: 3, kind: 'user' };
  const CODEX_CAPS = derive({ queue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'] });
  const full = ChatInput.queueStripHtml(items, CODEX_CAPS);
  ok('the strip heads with the count and what happens next', verdictOf(/2 queued — runs after this turn/.test(full)), full.slice(0, 200));
  ok('one row per item, each carrying its app-server id', (full.match(/class="chat-queue-item"/g) || []).length === 2 && gateOf(/data-queue-id="q1"/.test(full)) && verdictOf(/data-queue-id="q2"/.test(full)));
  ok('a steer button on the person\'s row where the harness can steer — a peer\'s frame takes none (B-f3d9 U3\'s follow: ONE gate) — and a remove button on every row', (full.match(/data-queue-op="steer"/g) || []).length === 1 && gateOf(/data-queue-op="steer" data-queue-id="q1"/.test(full)) && (full.match(/data-queue-op="remove"/g) || []).length === 2);
  ok('"Steer all" appears only when MORE THAN ONE row may be steered (a peer\'s frame is not counted)', gateOf(/data-queue-op="steer-all"/.test(ChatInput.queueStripHtml([...items, MINE2], CODEX_CAPS))) && !/data-queue-op="steer-all"/.test(full) && !/data-queue-op="steer-all"/.test(ChatInput.queueStripHtml([items[0]], CODEX_CAPS)));
  ok('a peer message is LISTED and LABELLED (hiding it would misstate what runs next)', verdictOf(/class="chat-queue-from">session B</.test(full)));
  const noSteer = ChatInput.queueStripHtml(items, derive({ queue: true, queueVerbs: ['remove'] }));
  ok('a harness that cannot steer offers ONLY remove — no steer button, no Steer all', !/data-queue-op="steer/.test(noSteer) && (noSteer.match(/data-queue-op="remove"/g) || []).length === 2);
  ok('rows are keyboard-reachable (tabindex) so Enter can steer a focused one', verdictOf(/class="chat-queue-item" tabindex="0"/.test(full)));
  ok('icons are SVG, never a glyph (§17)', gateOf(/<svg/.test(full)) && !/[✕✖×⚡]/.test(full), full.slice(0, 120));
  // XSS: a preview is message text and syncs to EVERY client
  const evil = '<img src=x onerror=alert(1)>" onmouseover="y';
  const xss = ChatInput.queueStripHtml([{ id: evil, msgId: '', preview: evil, text: evil, kind: 'peer', from: evil }], CODEX_CAPS, { [evil]: { state: 'refused', title: evil } });
  ok('XSS: preview, sender, id AND a refusal reason are escaped everywhere they land (text + attributes)', !xss.includes('<img src=x') && !/onmouseover="y/.test(xss) && gateOf(xss.includes('&lt;img')) && (xss.match(/&quot;/g) || []).length >= 2, xss.slice(0, 300));

  // ── ⑨ THE VERB TABLE DRIVES THE CONTROLS (design-harness-features §2.1) ──
  // Every control is rendered from `caps.queueVerbs` — the harness table
  // INTERSECTED with what the running wrapper serves — so a rendered control
  // is one the server will honour.
  const CTRL = { remove: 'data-queue-op="remove"', steer: 'data-queue-op="steer"', 'steer-all': 'data-queue-op="steer-all"', reorder: 'data-queue-drag=', edit: 'data-queue-op="edit"', 'run-now': 'data-queue-op="run-now"', 'run-all': 'data-queue-op="run-all"' };
  for (const verb of Object.keys(CTRL)) {
    const withIt = ChatInput.queueStripHtml(verb === 'steer-all' ? [...items, MINE2] : items, derive({ queue: true, queueVerbs: [verb] }));
    const without = ChatInput.queueStripHtml(items, derive({ queue: true, queueVerbs: ['remove'].filter((v) => v !== verb) }));
    // 'steer-all' needs >1 row the person may steer to show (B-f3d9 U3's
    // follow: the peer's frame is not one — MINE2 is); every other verb
    // renders per row.
    ok(`'${verb}' declared ⇒ its control is rendered`, verdictOf(withIt.includes(CTRL[verb])), withIt.slice(0, 260));
    ok(`'${verb}' NOT declared ⇒ NO such control anywhere (never a button whose frame the ws layer refuses)`, !without.includes(CTRL[verb]), without.slice(0, 260));
  }
  {
    const codex = ChatInput.queueStripHtml(items, CODEX_CAPS);
    // PEER ITEMS: rewriting another agent's words would misattribute them (the
    // wrapper refuses it too — the control is hidden because it MEANS it).
    const rows = codex.split('class="chat-queue-item"').slice(1);
    ok('the PEER row carries no edit control (its words are not yours to rewrite)', rows.length === 2 && !rows[1].includes('data-queue-op="edit"'), rows[1]?.slice(0, 300));
    ok('…while your own row does', verdictOf(rows[0].includes('data-queue-op="edit"')));
    // …and neither does an item the wrapper did NOT send the full text for:
    // the 120-char preview would silently truncate the message on save.
    const noText = ChatInput.queueStripHtml([{ id: 'q9', msgId: 'm9', preview: 'a very long message…', kind: 'user' }], CODEX_CAPS);
    ok('an item whose FULL text the wrapper did not publish offers no edit control (editing a truncated preview would cut the message down)', !noText.includes('data-queue-op="edit"'), noText.slice(0, 300));
    ok('the peer row is still LISTED and labelled, and still removable/movable', gateOf(rows[1].includes('session B')) && gateOf(rows[1].includes('data-queue-op="remove"')) && verdictOf(rows[1].includes('data-queue-drag=')));
    ok('"Run all now" is a HEADER control, distinct from per-row "Run this one now"', gateOf(/chat-queue-head[\s\S]*?data-queue-op="run-all"/.test(codex)) && (codex.match(/data-queue-op="run-now"/g) || []).length === 2);
    ok('every new control is an SVG icon, never a ✎ / ▶ / ⠿ glyph (§17)', !/[✎▶⠿⇅↑↓]/.test(codex), (codex.match(/[✎▶⠿⇅↑↓]/g) || []).join(''));
    ok('the drag handle names its KEYBOARD equivalent (a pointer-only control is half a control)', verdictOf(/title="[^"]*Alt\+Up[^"]*"/.test(codex)), /title="[^"]*Alt[^"]*"/.exec(codex)?.[0]);
  }
  {
    // ROW STATE: pending while an op is in flight, refused WITH the reason on
    // the row (the system card scrolls away; the control the user pressed
    // must speak for itself).
    const st = new Map([['q1', { state: 'pending', title: '' }], ['q2', { state: 'refused', title: 'A turn is already running.' }]]);
    const html = ChatInput.queueStripHtml(items, CODEX_CAPS, st);
    ok('a row with an op in flight is marked pending', verdictOf(/data-queue-id="q1" data-queue-state="pending"/.test(html)), html.slice(0, 400));
    ok('a refused row is marked AND carries its reason', verdictOf(/data-queue-state="refused" title="A turn is already running\."/.test(html)));
    // ROUND-4 VERIFIER, finding 1: EDIT MODE IS ITS OWN ARGUMENT. It used to
    // be a third `rowState` value — the state every dispatch and every
    // refusal overwrites — so the ONE on-screen signal that an edit is open
    // was erased by any op touching that row (a batch verb marks EVERY row).
    const editingHtml = ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q1');
    ok('an editing row says so, and its edit control becomes a cancel', gateOf(/data-queue-editing="1"/.test(editingHtml)) && verdictOf(/data-queue-op="edit-cancel"/.test(editingHtml)), editingHtml.slice(0, 400));
    ok('…and the hint under the strip comes from the SAME fact', gateOf(/class="chat-queue-editing"/.test(editingHtml)) && verdictOf(/send to save/.test(editingHtml)));
    const bothHtml = ChatInput.queueStripHtml(items, CODEX_CAPS, new Map([['q1', { state: 'pending', title: 'x' }]]), 'q1');
    ok('finding 1: a row carries BOTH its op state and its edit mode — neither renders through the other', gateOf(/data-queue-state="pending" data-queue-editing="1"/.test(bothHtml)) && gateOf(/data-queue-op="edit-cancel"/.test(bothHtml)) && verdictOf(/class="chat-queue-editing"/.test(bothHtml)), bothHtml.slice(0, 400));
    const refusedEditing = ChatInput.queueStripHtml(items, CODEX_CAPS, new Map([['q1', { state: 'refused', title: 'The agent could not be reached.' }]]), 'q1');
    ok('…a REFUSED edit that is open again shows the reason AND the editing marker', gateOf(/data-queue-state="refused" data-queue-editing="1" title="The agent could not be reached\."/.test(refusedEditing)) && verdictOf(/data-queue-op="edit-cancel"/.test(refusedEditing)), refusedEditing.slice(0, 400));
    ok('negative control: no editingId ⇒ no editing marker, no cancel control, no hint, whatever the op state says', !/data-queue-editing/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, new Map([['q1', { state: 'editing', title: '' }]]))) && !/edit-cancel/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, new Map([['q1', { state: 'editing', title: '' }]]))) && !/class="chat-queue-editing"/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, new Map([['q1', { state: 'editing', title: '' }]]))));
    ok('negative control: an editingId naming a row that is NOT in the queue paints nothing (a stale id is not a hint)', !/data-queue-editing/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q404')) && !/class="chat-queue-editing"/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q404')));
    // MERGE DEFECT (r2 verifier, finding 2): master's collapse (2.369.60) omits
    // the whole `.chat-queue-body`, and the edit's ✕ lives on a ROW — so a
    // collapsed strip used to leave the user in a mode whose row is invisible,
    // whose cancel is gone and whose Send silently still means "save". The
    // AUTO collapse is suppressed while editing (pinned on the live object
    // below), and the collapse the user DID ask for keeps the mode finishable
    // by putting the cancel on the always-drawn hint line.
    const collapsedEditing = ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q1', { collapsed: true });
    ok('a COLLAPSED strip with an open edit still says an edit is open', gateOf(/class="chat-queue-editing"/.test(collapsedEditing)) && verdictOf(/send to save/.test(collapsedEditing)), collapsedEditing.slice(0, 400));
    ok('…and the cancel control is still REACHABLE, naming the row being edited (the body — and every row control in it — is gone)', !/chat-queue-body/.test(collapsedEditing) && !/class="chat-queue-item"/.test(collapsedEditing) && verdictOf(/data-queue-op="edit-cancel" data-queue-id="q1"/.test(collapsedEditing)), collapsedEditing.slice(0, 600));
    ok('negative control: an EXPANDED strip puts the cancel on the row and does NOT duplicate it onto the hint line (one edit, one way out)', (ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q1').match(/data-queue-op="edit-cancel"/g) || []).length === 1);
    ok('negative control: a collapsed strip with NO edit open carries no cancel at all', !/edit-cancel/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, null, { collapsed: true })));
    // …and the fallback obeys the SAME editability predicate as the row it
    // stands in for: a PEER row is never editable (rewriting another agent's
    // words misattributes them), so a stale editingId naming one must not
    // conjure a control the expanded strip would never have drawn.
    ok('negative control: a collapsed strip whose editingId names a PEER row draws the hint but NO cancel (the row would not have offered one either)',
      gateOf(/class="chat-queue-editing"/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q2', { collapsed: true })))
      && !/edit-cancel/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q2', { collapsed: true }))
      && !/edit-cancel/.test(ChatInput.queueStripHtml(items, CODEX_CAPS, null, 'q2')));
    ok('negative control: a harness without the `edit` verb gets no cancel in a collapsed strip either',
      !/edit-cancel/.test(ChatInput.queueStripHtml(items, derive({ queue: true, queueVerbs: ['remove', 'reorder'] }), null, 'q1', { collapsed: true })));
    // …and the collapsed markup that made the defect possible is otherwise
    // unchanged (master's own contract: header + chevron, no rows).
    ok('the collapsed strip is header-only with a chevron that says it is collapsed', verdictOf(/class="chat-queue-toggle" aria-expanded="false"/.test(collapsedEditing)));
  }
  // ── B-d963: THE OLD-WRAPPER SKEW, on the strip. A wrapper started before
  // the verb table queues every Background Work notification as a billed turn
  // (the owner saw two). When the view knows THIS process does not steer
  // notifications (`notifSteerMissing`, derived in chat-view from its own
  // advert) and a queued row IS a notification, the strip says what to do and
  // marks those rows' ✕ as the suggested action (removing one re-stashes it
  // for the next prompt — the wrapper hands a removed peer item back).
  {
    const LEGACY = derive({ queue: true, queueVerbs: ['remove', 'steer', 'steer-all'] });
    const skewItems = [
      { id: 'q1', msgId: 'm1', preview: 'mine', text: 'mine', kind: 'user' },
      { id: 'q2', msgId: '', preview: '[VibeSpace Background Work] task nightly: done', kind: 'peer', from: 'Background Work · nightly' },
      { id: 'q3', msgId: '', preview: 'ping', kind: 'peer', from: 'session B' },
    ];
    const HINT = 'Restart this session to receive notifications without a billed turn';
    const html = ChatInput.queueStripHtml(skewItems, { ...LEGACY, notifSteerMissing: true });
    ok('B-d963: an old wrapper + a queued notification ⇒ the strip carries the restart hint line', gateOf(/class="chat-queue-skew"/.test(html)) && verdictOf(html.includes(HINT)), html.slice(0, 600));
    const rowOf = (h, id) => (h.match(new RegExp(`<div class="chat-queue-item"[^>]*data-queue-id="${id}"[\\s\\S]*?</div>`)) || [''])[0];
    ok('…the notification row is MARKED and its ✕ is the suggested action (removable by default)', gateOf(/data-queue-notif="1"/.test(rowOf(html, 'q2'))) && verdictOf(/chat-queue-btn-remove chat-queue-btn-suggest/.test(rowOf(html, 'q2'))), rowOf(html, 'q2'));
    ok("…while a person's message and your own are NOT marked", !/data-queue-notif/.test(rowOf(html, 'q1')) && !/data-queue-notif/.test(rowOf(html, 'q3')) && !/chat-queue-btn-suggest/.test(rowOf(html, 'q3')));
    ok('…and the hint survives a COLLAPSED strip (it lives outside the scrolling body)', verdictOf(ChatInput.queueStripHtml(skewItems, { ...LEGACY, notifSteerMissing: true }, null, null, { collapsed: true }).includes(HINT)));
    ok('NEGATIVE CONTROL: a wrapper that steers notifications gets no hint and no marks', !ChatInput.queueStripHtml(skewItems, LEGACY).includes(HINT) && !/data-queue-notif/.test(ChatInput.queueStripHtml(skewItems, LEGACY)));
    ok('NEGATIVE CONTROL: an old wrapper with NO notification queued gets no hint (nothing to act on)', !ChatInput.queueStripHtml([skewItems[0], skewItems[2]], { ...LEGACY, notifSteerMissing: true }).includes(HINT));
    // (the skew hint's i18n + CSS pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  }
  {
    // EVERY op's outcome has to REACH the strip, including the BATCH verbs
    // that name no item (run-all / steer-all): the dispatch marks every row
    // pending, so a result the client cannot join to a row leaves the whole
    // strip spinning. Driven through the REAL normalizer.
    const { CodexMessageManager: CMM } = require(path.join(REPO, 'src/codex-message-manager.js'));
    const { AcpMessageManager: AMM } = require(path.join(REPO, 'src/acp-message-manager.js'));
    const cm = new CMM('batch'); const cops = []; cm.onOp((o) => cops.push(o));
    cm.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_op_result', op: 'run-all', id: '', ok: false, reason: 'busy', detail: 'a turn is running' } });
    const res = cops.filter((o) => o.op === 'meta' && o.subtype === 'queue-result');
    ok("a BATCH result (no id) still reaches the client as a queue-result meta op", res.length === 1 && res[0].id === '' && res[0].ok === false && res[0].reason === 'busy' && verdictOf(/already running/.test(res[0].text || '')), res);
    const cm2 = new CMM('batch2'); const cops2 = []; cm2.onOp((o) => cops2.push(o));
    cm2.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_op_result', op: 'reorder', id: 'q1', msg_id: 'm1', ok: true } });
    ok('…and a per-item success does too (the row must stop spinning even when nothing else changes)', verdictOf(cops2.some((o) => o.subtype === 'queue-result' && o.id === 'q1' && o.ok === true)));
    ok('…while a successful reorder/edit stamps NO chip (the bubble is still your queued message; the strip is the confirmation)', !cops2.some((o) => o.op === 'edit' && o.fields?.queueState));
    const am = new AMM('batch3'); const aops = []; am.onOp((o) => aops.push(o));
    am.processLive({ ts: new Date().toISOString(), type: 'acp', kind: 'queue_op_result', op: 'reorder', id: 'p1', msg_id: 'a1', ok: true });
    ok('ACP emits the same queue-result meta op (one client path, both harnesses)', verdictOf(aops.some((o) => o.op === 'meta' && o.subtype === 'queue-result' && o.id === 'p1' && o.ok === true)), aops);
    ok('…and does NOT stamp a removed/steered chip for a reorder (only a removal changes what a bubble means)', !aops.some((o) => o.op === 'edit' && o.fields?.queueState));
  }

  // ⑨b THE HINT LINE, from the REAL ChatInput's own PURE composer.
  const { composerSendModes: modesOf } = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const { capsOf: srvCaps } = require(path.join(REPO, 'src/backend-caps.js'));
  const hint = (id) => ChatInput.sendHintHtml(modesOf(srvCaps(id).inputModes));
  ok('codex: BOTH segments, separated', gateOf(/Enter queues/.test(hint('codex'))) && gateOf(/Alt\+Enter injects now/.test(hint('codex'))) && verdictOf(/chat-send-hint-sep/.test(hint('codex'))), hint('codex'));
  ok('opencode: the queue segment only — the line never teaches a key that does nothing here', gateOf(/Enter queues/.test(hint('opencode'))) && !/Alt\+Enter/.test(hint('opencode')) && !/chat-send-hint-sep/.test(hint('opencode')), hint('opencode'));
  // lane claude-steer-inject (2.369.361): claude's two doors — Enter's first, then the second key's (on a .354 wrapper the
  // live intersection leaves «Enter queues» alone: scripts/test-claude-steer.mjs §1/§2)
  ok('claude: «Enter sends now · Alt+Enter queues until the turn ends» — Enter\'s door first, then the second key\'s; never a key that does nothing here', verdictOf(/^<span[^>]*>Enter sends now<\/span><span class="chat-send-hint-sep">·<\/span><span[^>]*>Alt\+Enter queues until the turn ends<\/span>$/.test(hint('claude'))), hint('claude'));
  ok('shell: the hint is EMPTY markup (and _updateSendModes never unhides it)', hint('shell') === '');
  ok('the hint carries no raw glyph icon and every phrase is a t() key (zh+ja pinned below)', !/[⚡✕]/.test(hint('codex')));

  // …and the capability plumbing, on the REAL prototype (chat-view's own
  // DOM-free idiom): the chord is a CAPABILITY answer — never "is there text",
  // which would make the hint and the `when` flicker per keystroke — and it
  // needs a RUNNING TURN.
  const mkCI = (over = {}) => Object.assign(Object.create(ChatInput.prototype), { _isStreaming: false, _queueCaps: { queue: false, steer: false, queueOps: false } }, over);
  const cxCaps = srvCaps('codex').inputModes;
  ok('IDLE codex session: no turn ⇒ no chord (Enter is an ordinary send)', mkCI({ _queueCaps: cxCaps }).steerChordAllowed === false);
  ok('…and mid-turn the chord is live', mkCI({ _queueCaps: cxCaps, _isStreaming: true }).steerChordAllowed === true);
  ok('opencode mid-turn: queue but no steer ⇒ still no chord', mkCI({ _queueCaps: srvCaps('opencode').inputModes, _isStreaming: true }).steerChordAllowed === false);
  ok('claude mid-turn: no STEER chord — its second key HOLDS (lane claude-steer-inject: Enter itself hands the message over)', mkCI({ _queueCaps: srvCaps('claude').inputModes, _isStreaming: true }).steerChordAllowed === false && mkCI({ _queueCaps: srvCaps('claude').inputModes, _isStreaming: true }).holdChordAllowed === true);
  ok('a session whose caps have not arrived yet (the late-capability ordering) offers no chord', mkCI({ _isStreaming: true }).steerChordAllowed === false);
  // (the chord-never-reads-the-textarea pin — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

  // steerNow: the ONE send path, then the msgId handed on. Drive the REAL
  // method with _send stubbed to the contract it now has (msgId | null).
  {
    let sends = 0, handed = null;
    const ci = mkCI({ _queueCaps: cxCaps, _isStreaming: true, _send: () => { sends++; return 'm-42'; }, _onSteerSend: (id) => { handed = id; } });
    ok('THE CHORD SENDS ON THE ORDINARY PATH and hands its msgId on (no second wire shape)', ci.steerNow() === true && sends === 1 && handed === 'm-42');
    // THE TWO NON-STRING ANSWERS, each with the value the MERGED `_send` can
    // actually produce (r2 verifier: this leg stubbed `null`, a value the
    // three-valued contract can never return, so `true` — the one state the
    // merge INVENTED — was unpinned and the assert passed only because
    // `typeof null !== 'string'`).
    const empty = mkCI({ _queueCaps: cxCaps, _isStreaming: true, _send: () => false, _onSteerSend: () => { handed = 'NO'; } });
    handed = null;
    ok('an empty composer / a disconnected socket / an attachment-less bail (all `_send() === false`) reports NO steerable send — a pending steer that can only time out is a lie', empty.steerNow() === false && handed === null);
    const tookBox = mkCI({ _queueCaps: cxCaps, _isStreaming: true, _send: () => true, _onSteerSend: () => { handed = 'NO'; } });
    handed = null;
    ok('`_send() === true` (a /goal or a queued-message edit TOOK the box without producing a queueable message) reports NO steerable send and hands no id', tookBox.steerNow() === false && handed === null);
    // NEGATIVE CONTROL for both: the ONLY answer that steers is a string id —
    // a `typeof r === 'string'` that decayed to a truthiness test would steer
    // the `true` above (naming no item) and pass every assert around it.
    let handedId = null;
    const real = mkCI({ _queueCaps: cxCaps, _isStreaming: true, _send: () => 'm-99', _onSteerSend: (id) => { handedId = id; } });
    ok('…and the positive control still steers on a STRING id (the guard is `typeof`, not truthiness)', real.steerNow() === true && handedId === 'm-99');
    const cant = mkCI({ _queueCaps: srvCaps('claude').inputModes, _isStreaming: true, _send: () => { sends++; return 'x'; } });
    ok('steerNow() where the second key is not the steer door (claude: Enter steers, Alt+Enter holds) sends NOTHING at all', cant.steerNow() === false && sends === 1);
  }
  // (_send's merged contract, at the source — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
}

console.log('— ⑦ FUNCTIONAL client: a normalizer-produced bubble → a real queue-op, and the error split');
{
  // chat-view.js is DOM-free at IMPORT (the trim-guard suite relies on the
  // same property), so the decisions run here for real instead of by grep.
  // A minimal document stub only exists for showToast, whose text is captured.
  const created = [];
  // The stub carries just enough tree for applyQueueChip to be IDEMPOTENT the
  // way the real DOM makes it: ':scope > .chat-queue-chip' finds the previous
  // chip and prev.remove() detaches it (a no-op remove() would let the chips
  // double and hide exactly the bug this leg exists for).
  const mkEl = () => {
    const e = {
      className: '', id: '', textContent: '', style: {}, dataset: {}, children: [], _parent: null,
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute() {}, append() {},
      appendChild(c) { this.children.push(c); if (c && typeof c === 'object') c._parent = this; return c; },
      remove() { const p = this._parent; if (!p) return; const i = p.children.indexOf(this); if (i >= 0) p.children.splice(i, 1); this._parent = null; },
      addEventListener() {}, removeEventListener() {},
      querySelector(sel) {
        const m = /^:scope > \.([\w-]+)$/.exec(String(sel || ''));
        if (!m) return null;
        return this.children.find((c) => String(c?.className || '').split(/\s+/).includes(m[1])) || null;
      },
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), offsetParent: null,
      get firstChild() { return this.children[0] || null; },
    };
    created.push(e); return e;
  };
  globalThis.document = { createElement: mkEl, getElementById: () => null, body: mkEl(), documentElement: mkEl(), addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
  const toasts = () => created.filter((e) => e.className === 'global-toast-body').map((e) => e.textContent);

  const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));

  // THE BLOCKER round 1 found: the chip's join used msg.webuiMsgId, which
  // nothing ever wrote — the webui id lived ONLY in the normalizer's private
  // userMessageIds map, which never leaves the server. Every chip click
  // answered "That message is no longer queued". Drive the REAL pair.
  const mm = new CodexMessageManager('fn');
  const now = new Date().toISOString();
  mm.processLive({ timestamp: now, type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: 'm7', content: [{ type: 'input_text', text: 'hello' }] } });
  mm.processLive({ timestamp: now, type: 'event_msg', payload: { type: 'queue_changed', items: [{ id: 'q7', msgId: 'm7', preview: 'hello', ts: 1, kind: 'user' }], turn_id: 't1' } });
  const bubble = mm.messages.find((x) => x.role === 'user');
  ok('the normalizer stamps the webui msgId ON the message (a server-only side map is not an identity the client can join on)', bubble?.webuiMsgId === 'm7', bubble);
  ok('…and it is the id the chip joins on', ChatView.prototype._msgIdOf.call(null, bubble) === 'm7');

  let sent = [], notices = [];
  const mkView = (over = {}) => Object.assign(Object.create(ChatView.prototype), {
    sessionId: 'sess-9', ws: { send: (m) => sent.push(m) },
    _readOnly: false, _disconnected: false, _chatInput: null,
    _queue: mm.queueState(), _queueSupported: true,
    _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
    _renderers: { appendSystem: (txt) => notices.push(txt) },
    _hideTyping() {}, _telemDetail: (x) => String(x || ''),
    _tryViewOnlyRescue: () => { rescued++; return true; }, _setReadOnly() { readOnlyed++; },
  }, over);
  let rescued = 0, readOnlyed = 0;

  sent = []; notices = [];
  ChatView.prototype._steerQueuedMessage.call(mkView(), bubble);
  ok('THE FIX, END TO END: clicking a queued bubble\'s chip sends the queue-op for THAT item', sent.length === 1 && sent[0].type === 'queue-op' && sent[0].op === 'steer' && sent[0].id === 'q7' && sent[0].sessionId === 'sess-9', { sent, notices });
  ok('…and says nothing wrong about the message', notices.length === 0, notices);

  sent = []; notices = [];
  const other = { id: 'x', role: 'user', webuiMsgId: 'm-gone' };
  ChatView.prototype._steerQueuedMessage.call(mkView(), other);
  ok('a bubble that is NOT in the queue any more is told so, and nothing is sent', sent.length === 0 && verdictOf(notices.some((n) => /no longer queued/.test(n))), { sent, notices });

  sent = []; notices = [];
  ChatView.prototype._steerQueuedMessage.call(mkView({ _queueSupported: false }), bubble);
  ok('a session whose RUNNING wrapper never advertised a queue offers nothing (the skew gate, client side)', sent.length === 0 && notices.length === 0);

  sent = []; notices = [];
  const before = toasts().length;
  ChatView.prototype._sendQueueOp.call(mkView({ _disconnected: true }), 'remove', 'q7');
  ok('a strip button on a DISCONNECTED window sends nothing and TOASTS (it used to silently do nothing)', sent.length === 0 && toasts().length === before + 1 && verdictOf(/not live/.test(toasts().slice(-1)[0] || '')), toasts().slice(-1));
  sent = []; notices = [];
  ChatView.prototype._steerQueuedMessage.call(mkView({ _readOnly: true }), bubble);
  ok('…and a read-only window blames the SOCKET, not the message', sent.length === 0 && !notices.some((n) => /no longer queued/.test(n)), notices);

  // THE MAJOR round 1 found: "any coded error is a scoped refusal" quietly
  // regressed 'ended-during-attach' (ws-handler, after the history rebuild) —
  // its session IS gone, so it must keep the view-only rescue + Resume bar.
  notices = []; rescued = 0; readOnlyed = 0;
  ChatView.prototype._onSessionError.call(mkView(), { type: 'error', sessionId: 'sess-9', code: 'queue-op-unsupported', scope: 'action', message: 'nope' });
  ok('a scoped refusal renders in chat and leaves the window ALONE (inc-mt2arppw)', rescued === 0 && readOnlyed === 0 && verdictOf(notices.some((n) => /nope/.test(n))), { notices, rescued, readOnlyed });
  notices = []; rescued = 0; readOnlyed = 0;
  ChatView.prototype._onSessionError.call(mkView(), { type: 'error', sessionId: 'sess-9', code: 'ended-during-attach', message: 'Session sess-9 ended while its history was loading' });
  ok("THE REGRESSION GUARD: 'ended-during-attach' still takes the view-only rescue (never a live-looking empty window)", rescued === 1 && notices.length === 0, { notices, rescued });
  notices = []; rescued = 0; readOnlyed = 0;
  ChatView.prototype._onSessionError.call(mkView(), { type: 'error', sessionId: 'sess-9', message: 'Session not found' });
  ok('a code-LESS error is the attach failure it always was', rescued === 1);
  notices = []; rescued = 0; readOnlyed = 0;
  ChatView.prototype._onSessionError.call(mkView({ _tryViewOnlyRescue: () => false }), { type: 'error', sessionId: 'sess-9', code: 'ended-during-attach', message: 'gone' });
  ok('…and when even the rescue cannot work, the window says so and goes read-only', readOnlyed === 1 && verdictOf(notices.some((n) => /gone/.test(n))));

  // ── ROUND-2 VERIFIER, finding 3 (client half): a ws-layer refusal is the ONE
  // outcome that never arrives as a `queue-result` meta op, so the row the
  // strip marked pending had nothing to end it — one click on a verb this
  // wrapper does not serve left a spinner on the row forever.
  {
    const results = [];
    const view = mkView({ _chatInput: { setQueueOpResult: (...a) => results.push(a) } });
    ChatView.prototype._onSessionError.call(view, { type: 'error', sessionId: 'sess-9', code: 'queue-op-unsupported', scope: 'action', op: 'run-now', id: 'q7', message: 'This session\'s agent is an older build.' });
    ok(`finding 3: a ws refusal ENDS the row's pending state, carrying its reason (${JSON.stringify(results)})`, results.length === 1 && results[0][0] === 'q7' && results[0][1] === false && verdictOf(/older build/.test(results[0][2] || '')), results);
    results.length = 0;
    ChatView.prototype._onSessionError.call(view, { type: 'error', sessionId: 'sess-9', code: 'queue-op-unsupported', scope: 'action', op: 'run-all', id: null, message: 'A turn is running.' });
    ok('…and a BATCH verb (no id) ends every pending row, which is what an empty id already means to the strip', results.length === 1 && results[0][0] === '');
    results.length = 0;
    ChatView.prototype._onSessionError.call(view, { type: 'error', sessionId: 'sess-9', code: 'input-rejected', message: 'too big' });
    ok('…and an unrelated scoped refusal touches no queue row', results.length === 0, results);
  }

  // ── ROUND-2 VERIFIER, finding 4: "no verb list" is UNKNOWN on the payload
  // path and "the pre-table three" on the in-band path — reading it as "serves
  // nothing" made the intersection empty and hid the ENTIRE strip from a
  // session the server was happily serving remove/steer/steer-all for
  // (kb-api's documented behaviour, inverted).
  {
    const { LEGACY_QUEUE_VERBS } = require(path.join(REPO, 'src/backend-caps.js'));
    const mkFresh = (served) => Object.assign(Object.create(ChatView.prototype), {
      sessionId: 'sess-legacy', ws: { send() {} }, _readOnly: false, _disconnected: false,
      _chatInput: null, _disposed: false, _messages: [], _elements: new Map(), _queue: [],
      _queueSupported: false, _queueVerbsServed: served, _queueChipRaf: 0,
      _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
    });
    const legacy = JSON.stringify([...LEGACY_QUEUE_VERBS]);
    ok('the legacy verb list has ONE definition, in the PURE module both ends import (server mapping ⇄ client mapping)',
      legacy === JSON.stringify(['remove', 'steer', 'steer-all'])
      && require(path.join(REPO, 'src/server/wrapper-files.js')).LEGACY_QUEUE_VERBS === LEGACY_QUEUE_VERBS
      && gateOf(/import \{[^}]*\bLEGACY_QUEUE_VERBS\b[^}]*\} from '\.\.\/backend-caps\.js';/.test(read('src/lib/chat-view.js')))
      && !/const LEGACY_QUEUE_VERBS\s*=/.test(read('src/lib/chat-view.js')));
    // THE REPRODUCTION: the create payload says "nothing known" and then a
    // pre-verb-table wrapper publishes a queue with no `verbs`.
    const v1 = mkFresh(null);
    ChatView.prototype._onMeta.call(v1, { op: 'meta', subtype: 'queue', supported: true, items: [] });
    ok(`finding 4: a verb-LESS publication yields the legacy three, never an empty strip (${JSON.stringify(v1._queueCaps().queueVerbs)})`, JSON.stringify(v1._queueCaps().queueVerbs) === legacy && v1._queueCaps().queueOps === true);
    // …and the shape the OLD server sent (an empty ARRAY for "unknown") must
    // not survive as a filter either.
    const v2 = mkFresh([]);
    ChatView.prototype._onMeta.call(v2, { op: 'meta', subtype: 'queue', supported: true, items: [] });
    ok('…and an inherited empty list does not silently keep filtering everything out', JSON.stringify(v2._queueCaps().queueVerbs) === legacy);
    // NEGATIVE CONTROL: a publication that DOES name verbs is still obeyed to
    // the letter (the mapping is for the verb-less case only).
    const v3 = mkFresh(null);
    ChatView.prototype._onMeta.call(v3, { op: 'meta', subtype: 'queue', supported: true, items: [], verbs: ['remove', 'reorder'] });
    ok('…while a wrapper that NAMES its verbs is intersected exactly as before', JSON.stringify(v3._queueCaps().queueVerbs) === JSON.stringify(['remove', 'reorder']));
    const v4 = mkFresh(null);
    ChatView.prototype._onMeta.call(v4, { op: 'meta', subtype: 'queue', supported: true, items: [], verbs: [] });
    ok('…and a wrapper that explicitly serves NOTHING still gets no controls (an empty list is a real answer)', JSON.stringify(v4._queueCaps().queueVerbs) === '[]');
  }

  // ── B-d963: the view knows whether THIS wrapper steers notifications — from
  // its own in-band publication (a named verb list is the proof, no list = a
  // pre-verb-table build) or the attach payload's `queueNotifSteer` (true /
  // false / null = unknown). `notifSteerMissing` = the harness lane is 'steer'
  // AND this process said it cannot; unknown is never a hint.
  {
    const mk = (backend = 'codex') => Object.assign(Object.create(ChatView.prototype), {
      sessionId: 'sess-skew', ws: { send() {} }, _readOnly: false, _disconnected: false,
      _chatInput: null, _disposed: false, _messages: [], _elements: new Map(), _queue: [],
      _queueSupported: false, _queueVerbsServed: null, _queueNotifSteer: null, _queueChipRaf: 0,
      _getSessionIds: () => ({ backend }), winInfo: { backend },
    });
    const a = mk();
    ChatView.prototype._onMeta.call(a, { op: 'meta', subtype: 'queue', supported: true, items: [] });
    ok('B-d963: a verb-LESS in-band publication (a pre-2.369.63 wrapper) ⇒ notifSteerMissing', a._queueCaps().notifSteerMissing === true, a._queueCaps());
    const b = mk();
    ChatView.prototype._onMeta.call(b, { op: 'meta', subtype: 'queue', supported: true, items: [], verbs: ['remove', 'steer', 'steer-all', 'reorder'] });
    ok('…a publication NAMING steer ⇒ not missing', b._queueCaps().notifSteerMissing === false);
    const c = mk();
    ChatView.prototype._applyLiveMeta.call(c, { queueSupported: true, queueVerbs: ['remove', 'steer', 'steer-all'], queueNotifSteer: false });
    ok("…the attach payload's queueNotifSteer:false (the sidecar's verb-less advert) ⇒ missing", c._queueCaps().notifSteerMissing === true, c._queueCaps());
    const d = mk();
    ChatView.prototype._applyLiveMeta.call(d, { queueSupported: true, queueVerbs: ['remove', 'steer', 'steer-all'], queueNotifSteer: null });
    ok('NEGATIVE CONTROL: unknown (null) is never a hint', d._queueCaps().notifSteerMissing === false);
    const e = mk();
    ChatView.prototype._applyLiveMeta.call(e, { queueSupported: true, queueVerbs: ['remove', 'steer', 'steer-all'] });
    ok('NEGATIVE CONTROL: an older server that sends no queueNotifSteer key is not a hint either', e._queueCaps().notifSteerMissing === false);
    const f = mk('opencode');
    ChatView.prototype._onMeta.call(f, { op: 'meta', subtype: 'queue', supported: true, items: [], verbs: ['remove', 'reorder', 'edit'] });
    ok("NEGATIVE CONTROL: a harness whose notification lane is not 'steer' (ACP: stash) never shows it — gated on the caps row, never a backend id", f._queueCaps().notifSteerMissing === false);
    // (the attach payload's queueNotifSteer pin — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  }

  // ── THE MAJOR round 2 found: THE CHIP IS RENDERED BEFORE THE CAPABILITY
  // ARRIVES. `_queueSupported` starts false; loadHistory renders EVERY message
  // and only then calls `_applyLiveMeta` (which carries the attach payload's
  // `queueSupported`), and on a live session the wrapper's baseline
  // `queue_changed` lands after the first bubbles too. A chip built in that
  // window got onSteer=null ⇒ permanently `disabled`, and nothing re-rendered
  // it — so after ANY history load the 'Queued' chip was dead and its click
  // sent nothing. Drive the REAL renderer + REAL view methods.
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const chipsOf = (el) => (el?.children || []).filter((c) => /\bchat-queue-chip\b/.test(String(c?.className || '')));
  const chipOf = (el) => chipsOf(el)[0] || null;
  const flush = () => new Promise((r) => setTimeout(r, 40));   // the rAF coalescing window
  // A dead chip must FAIL the assert below, not crash the suite on `undefined()`
  const clickChip = (el) => { const c = chipOf(el); if (typeof c?.onclick === 'function') c.onclick({ stopPropagation() {} }); };
  const mkQueuedView = () => {
    const out = [];
    const view = Object.assign(Object.create(ChatView.prototype), {
      sessionId: 'sess-q', ws: { send: (m) => out.push(m) },
      _readOnly: false, _disconnected: false, _chatInput: null, _disposed: false, _statusBar: null,
      _messages: [], _elements: new Map(), _queue: [], _queueSupported: false, _queueChipRaf: 0,
      _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
    });
    // The REAL renderer, wired to the view exactly as ChatView wires it.
    view._renderers = new ChatRenderers({
      ws: view.ws, sessionId: view.sessionId, app: null, backend: 'codex', compact: false,
      messageList: mkEl(), onQueueChipClick: (m) => view._steerQueuedMessage(m),
      getQueueCaps: () => view._queueCaps(),
    });
    // …and a bubble rendered while the capability is still the constructor
    // default — the loadHistory ordering, reproduced.
    const el = view._renderers.renderUserMsg(bubble);
    view._messages.push(bubble); view._elements.set(bubble.id, el);
    view._queue = mm.queueState();
    return { view, el, out };
  };

  {
    const { view, el, out } = mkQueuedView();
    ok('a bubble rendered BEFORE the capability lands still SHOWS its queued chip', chipOf(el)?.dataset?.queueState === 'queued', chipsOf(el).map((c) => c.className));
    ok('…and THAT chip is inert — the exact state the bug shipped in', chipOf(el).disabled === true && typeof chipOf(el).onclick !== 'function');
    // THE ATTACH PATH: `attached.queueSupported` arrives after loadHistory
    ChatView.prototype._applyLiveMeta.call(view, { queueSupported: true, queue: mm.queueState() });
    await flush();
    ok('THE FIX (attach path): the capability flipping false→true re-applies the rendered chips', !!chipOf(el) && !chipOf(el).disabled && typeof chipOf(el).onclick === 'function', { disabled: chipOf(el)?.disabled });
    ok('…and exactly ONE chip is on the bubble (a re-application replaces, it never doubles)', chipsOf(el).length === 1, chipsOf(el).length);
    clickChip(el);
    ok('…and clicking it sends the REAL steer for THAT queue item', out.length === 1 && out[0].type === 'queue-op' && out[0].op === 'steer' && out[0].id === 'q7' && out[0].sessionId === 'sess-q', out);
    // …and the reverse flip must make it inert again: a control that cannot
    // work must never look live (the wrapper advert can go away on re-attach).
    ChatView.prototype._applyLiveMeta.call(view, { queueSupported: false });
    await flush();
    ok('a flip true→false makes the chips inert again (no control that would send a frame nobody serves)', chipOf(el).disabled === true && chipsOf(el).length === 1);
  }
  {
    // THE LIVE PATH: same ordering, different messenger — the wrapper's own
    // baseline `queue_changed` (op meta subtype 'queue', supported:true).
    const { view, el, out } = mkQueuedView();
    ok('LIVE ordering: a chip rendered before the wrapper published its queue is inert too', chipOf(el).disabled === true);
    ChatView.prototype._onMeta.call(view, { op: 'meta', subtype: 'queue', supported: true, items: mm.queueState() });
    await flush();
    ok("THE FIX (live path): the wrapper's baseline queue_changed re-applies the chips", !chipOf(el).disabled && typeof chipOf(el).onclick === 'function');
    clickChip(el);
    ok('…and that chip steers for real as well', out.length === 1 && out[0].op === 'steer' && out[0].id === 'q7', out);
  }

  // ── ⑨c THE CHORD'S SECOND HALF, functionally: send → queued → steer.
  // A steer NAMES A QUEUED ITEM (there is no "send this text as a steer" verb
  // anywhere), so the conversion has to survive the round trip through the
  // harness — and the one thing the user may never be lied about is "we never
  // got the id back".
  {
    const mkSteerView = (over = {}) => {
      const out = [];
      const notes = [];
      const view = Object.assign(Object.create(ChatView.prototype), {
        sessionId: 'sess-chord', ws: { send: (m) => out.push(m) },
        _readOnly: false, _disconnected: false, _disposed: false, _chatInput: null,
        _queue: [], _queueSupported: true, _pendingSteers: new Map(),
        _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
        _renderers: { appendSystem: (txt) => notes.push(txt) },
      }, over);
      // THE TURN IS ARMED THROUGH THE REAL METHOD, never by a hand-set flag
      // (round-2 verifier): what the silence guard compares is the turn's
      // IDENTITY, and a fixture that assigns `_typingSince` itself cannot
      // produce one — nor can it produce the sequence that actually happens.
      ChatView.prototype._showTyping.call(view, 'thinking...');
      return { view, out, notes };
    };
    {
      const { view, out } = mkSteerView();
      ChatView.prototype._steerAfterSend.call(view, 'm-99');
      ok('the chord parks the msgId and sends NOTHING yet (the item has no id until the harness publishes it)', out.length === 0 && verdictOf(view._pendingSteers.has('m-99')));
      ChatView.prototype._setQueue.call(view, [{ id: 'q99', msgId: 'm-99', preview: 'do it now', kind: 'user' }]);
      ok('THE CONVERSION: the queue_changed carrying that msgId fires the ORDINARY queue-op steer for its id (no second wire shape)', out.length === 1 && out[0].type === 'queue-op' && out[0].op === 'steer' && out[0].id === 'q99', out);
      ok('…and the pending entry is cleared, so a later queue update can never steer it twice', view._pendingSteers.size === 0);
      ChatView.prototype._setQueue.call(view, [{ id: 'q99', msgId: 'm-99', preview: 'do it now', kind: 'user' }]);
      ok('…proven: a repeat of the same queue publishes nothing more', out.length === 1, out);
    }
    {
      const { view, out } = mkSteerView();
      ChatView.prototype._steerAfterSend.call(view, 'm-1');
      ChatView.prototype._steerAfterSend.call(view, 'm-2');
      ok('two chords in a row park BOTH msgIds (a single pending slot would silently drop the first)', view._pendingSteers.size === 2);
      ChatView.prototype._setQueue.call(view, [{ id: 'qa', msgId: 'm-1' }, { id: 'qb', msgId: 'm-2' }]);
      ok('…and both are converted, in queue order', out.length === 2 && out[0].id === 'qa' && out[1].id === 'qb', out);
    }
    {
      const { view, out } = mkSteerView({ _queue: [{ id: 'qz', msgId: 'm-z' }] });
      ChatView.prototype._steerAfterSend.call(view, 'm-z');
      ok('a queue update that LANDED FIRST is converted immediately (the chord re-checks on arrival)', out.length === 1 && out[0].id === 'qz', out);
    }
    {
      const { view, out } = mkSteerView({ _queueSupported: false });
      ChatView.prototype._steerAfterSend.call(view, 'm-x');
      ok('a session that cannot steer parks nothing at all', view._pendingSteers.size === 0 && out.length === 0);
    }
    {
      const { view } = mkSteerView();
      ChatView.prototype._steerAfterSend.call(view, 'm-lost');
      ok('the wait is BOUNDED (a timer, not a leak)', !!view._pendingSteers.get('m-lost'));
      ChatView.prototype._clearPendingSteers.call(view);
      ok('…and _clearPendingSteers empties it (dispose calls it — no orphaned callback into a closed window)', view._pendingSteers.size === 0);
      ok('the wait outlasts a wrapper round trip', ChatView.STEER_CHORD_WAIT_MS >= 5000);
    }
    // NO SILENT FAILURE, and no false alarm either: the timeout speaks ONLY
    // while the turn is still running. Driven for REAL with the wait shrunk
    // (the ⑧ idiom — the shipped value is pinned above).
    {
      const realWait = Object.getOwnPropertyDescriptor(ChatView, 'STEER_CHORD_WAIT_MS');
      Object.defineProperty(ChatView, 'STEER_CHORD_WAIT_MS', { get: () => 30, configurable: true });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const still = mkSteerView();                 // the turn is STILL running
      const ended = mkSteerView();                 // it ended and nothing followed
      const ranOwn = mkSteerView();                // it ended and THE MESSAGE became the next turn
      const gone = mkSteerView({ _disposed: true });
      const epochAtSend = ranOwn.view._turnEpoch;
      for (const v of [still, ended, ranOwn, gone]) ChatView.prototype._steerAfterSend.call(v.view, 'm-lost');
      // the turn simply ends (real method, not a hand-set flag)
      ChatView.prototype._hideTyping.call(ended.view);
      // …and THE ROUND-2 MAJOR's sequence: the wrapper was idle, so it ran the
      // message as its OWN turn — which is the ONLY way this timer survives to
      // fire at all (a busy wrapper queues, and a queued item drains the
      // pending entry). The turn ends, the next one starts.
      ChatView.prototype._noteTurnBoundary.call(ranOwn.view); // what the turn_complete meta op does first
      ChatView.prototype._hideTyping.call(ranOwn.view);
      ChatView.prototype._showTyping.call(ranOwn.view, 'thinking...');
      await wait(150);
      ok('THE HONEST TIMEOUT: the id never came and the turn is STILL running ⇒ the window SAYS the injection did not happen (never a user believing it did)', still.notes.length === 1 && verdictOf(/could not be injected into the running turn/.test(still.notes[0])), still.notes);
      ok('…and NOT when the turn ended meanwhile — the message then runs next, immediately, which is what "now" asked for (a false alarm is its own failure)', ended.notes.length === 0, ended.notes);
      ok('THE ROUND-2 MAJOR: the turn ended and THE MESSAGE ITSELF became the next turn (the only shape that lets this timer fire) ⇒ still silent — the window may not apologise for a message the agent is visibly running', ranOwn.notes.length === 0, ranOwn.notes);
      ok('NEGATIVE CONTROL: on that very view the OLD guard (`_typingSince` truthiness) HELD at fire time, so the shipped code would have posted the false notice — what saves it is that the TURN IDENTITY changed', !!ranOwn.view._typingSince === true && (ranOwn.view._turnEpoch || 0) !== epochAtSend, { typingSince: !!ranOwn.view._typingSince, epochAtSend, now: ranOwn.view._turnEpoch });
      ok('…and a disposed view says nothing into a closed window', gone.notes.length === 0);
      ok('…and nothing was sent on the wire in any of the four (a steer with no id is not a frame)', still.out.length === 0 && ended.out.length === 0 && ranOwn.out.length === 0 && gone.out.length === 0);
      // THE OTHER HALF of the same guard: a turn does not "change" because the
      // harness relabelled it. If the epoch advanced on every stream label the
      // honest apology would be silenced by a single "running Bash".
      {
        const repaint = mkSteerView();
        const e0 = repaint.view._turnEpoch || 0; // a fresh view has seen no boundary yet (round 3: the epoch is stamped by turn_complete, not by the arm)
        ChatView.prototype._steerAfterSend.call(repaint.view, 'm-lost');
        ChatView.prototype._showTyping.call(repaint.view, 'running Bash');
        ChatView.prototype._showTyping.call(repaint.view, 'thinking...');
        ok('a LABEL REPAINT is not a new turn (the epoch never moves on a label)', (repaint.view._turnEpoch || 0) === e0, { e0, now: repaint.view._turnEpoch });
        await wait(150);
        ok('…so the still-running apology survives a relabelled turn (the fix silences the NEXT turn, never this one)', repaint.notes.length === 1 && verdictOf(/could not be injected/.test(repaint.notes[0])), repaint.notes);
        ChatView.prototype._hideTyping.call(repaint.view);
        ChatView.prototype._showTyping.call(repaint.view, 'thinking...');
        ok('…and a hide→show INSIDE the turn (permission answer, reconnect) is NOT a new identity either (round 3)', (repaint.view._turnEpoch || 0) === e0, repaint.view._turnEpoch);
        ChatView.prototype._noteTurnBoundary.call(repaint.view);
        ok('…only the REAL boundary (the turn_complete meta op) advances it', repaint.view._turnEpoch === e0 + 1, repaint.view._turnEpoch);
      }
      // ROUND 3: the flag dropping and re-arming inside ONE turn (a permission
      // resolve hides the line, the next label re-arms it) must NOT silence the
      // honest apology — the message is still un-injected in the SAME turn.
      {
        const mid = mkSteerView();
        ChatView.prototype._steerAfterSend.call(mid.view, 'm-lost');
        ChatView.prototype._hideTyping.call(mid.view);
        ChatView.prototype._showTyping.call(mid.view, 'thinking...');
        await wait(150);
        ok('a hide/re-arm inside the same turn keeps the apology (no turn_complete ⇒ same turn ⇒ still un-injected)', mid.notes.length === 1 && verdictOf(/could not be injected/.test(mid.notes[0])), mid.notes);
      }
      // (the apology's i18n pin — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
      // …and a CONVERSION inside the window cancels the timer: no apology for
      // something that worked (the pending entry is the timer's own guard)
      const won = mkSteerView();
      ChatView.prototype._steerAfterSend.call(won.view, 'm-ok');
      ChatView.prototype._setQueue.call(won.view, [{ id: 'qok', msgId: 'm-ok' }]);
      await wait(150);
      ok('a steer that DID land never apologises afterwards (the timer is cleared with the pending entry)', won.out.length === 1 && won.out[0].op === 'steer' && won.notes.length === 0, { out: won.out, notes: won.notes });
      if (realWait) Object.defineProperty(ChatView, 'STEER_CHORD_WAIT_MS', realWait);
    }
  }

  // ── ⑨d THE CONTRIBUTED COMMAND + ITS PER-VIEW KEYBINDING ──
  {
    const C = await import(path.join(REPO, 'src/lib/contributions.js'));
    const { STEER_NOW_COMMAND } = await import(path.join(REPO, 'src/lib/chat-view.js'));
    const cv = read('src/lib/chat-view.js');
    ok("the chord is a CONTRIBUTED command with a stable id ('chat.steerNow') — a plugin can see it, rebind it and run it", STEER_NOW_COMMAND === 'chat.steerNow' && verdictOf(C.hasCommand('chat.steerNow')));
    // (the command's registered-once pin — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    ok('it carries a title and an SVG icon (a menu or palette can render it)', !!C.commandTitle('chat.steerNow', {}) && verdictOf(/<svg/i.test(C.getCommand('chat.steerNow').icon || '')));
    ok("the command's `when` is false when nothing resolves (a chord pressed outside every chat window does nothing)", C.getCommand('chat.steerNow').when({}) === false && C.getCommand('chat.steerNow').when({ event: {} }) === false);
    const fakeView = { steerComposerText: () => 'RAN', _canSteerComposer: () => true };
    const deadView = { steerComposerText: () => false, _canSteerComposer: () => false };
    ok('…and true for a ctx.view that says it can steer', C.getCommand('chat.steerNow').when({ view: fakeView }) === true);
    ok('…and FALSE for one that cannot (the surface disappears, it does not misfire)', C.getCommand('chat.steerNow').when({ view: deadView }) === false);
    ok('runCommand routes to THAT view — one verb for keyboard, button and plugin alike', C.runCommand('chat.steerNow', { view: fakeView }) === 'RAN');
    ok('…and a view that cannot steer answers honestly instead of throwing (runCommand never consults `when`, VS Code semantics)', C.runCommand('chat.steerNow', { view: deadView }) === false);
    // (the keybinding's source pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    // …and it really binds: a synthetic Alt+Enter resolves to it through the
    // REAL matcher, while the two send keys it must not touch do not.
    const kb = C.registerKeybinding({ key: 'alt+enter', command: 'chat.steerNow', when: (ctx) => !!ctx.view });
    const ev = { key: 'Enter', altKey: true, ctrlKey: false, metaKey: false, shiftKey: false, target: {} };
    ok('a synthetic Alt+Enter resolves to the command through the real matcher', C.resolveKeybinding(ev, { view: fakeView })?.command === 'chat.steerNow');
    ok('…and plain Enter / Ctrl+Enter / Cmd+Enter / Alt+Shift+Enter do NOT — every existing send key keeps its meaning',
      !C.resolveKeybinding({ ...ev, altKey: false }, { view: fakeView })
      && !C.resolveKeybinding({ ...ev, altKey: false, ctrlKey: true }, { view: fakeView })
      && !C.resolveKeybinding({ ...ev, altKey: false, metaKey: true }, { view: fakeView })
      && !C.resolveKeybinding({ ...ev, shiftKey: true }, { view: fakeView }));
    ok('…and a ctx whose view cannot steer resolves to nothing (the `when` chain, both halves)', !C.resolveKeybinding(ev, { view: deadView }));
    kb();
  }
}

console.log('— wiring + docs pins');
{
  const ci = read('scripts/ci.mjs');
  ok('this suite runs in the release gate', verdictOf(/'test-queue-steer'/.test(ci)));
  // (the wiring + docs pins (the release-gate row above stays: it names this heavy suite) — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
}

console.log('— ⑥ the REAL wrapper against the REAL `codex app-server` (evidence-SKIP without the binary)');
{
  // THE POINT of this leg: every other assertion in the file is written against
  // a shape WE wrote down. The design this feature was built from assumed a
  // `thread/queue/remove` that does not exist on 0.153.4 — a method/param name
  // is exactly the kind of fact only the live surface can settle, and a future
  // codex that renames one must fail HERE, not in a fleet report. No turn is
  // started, so nothing is billed.
  const { spawnSync, spawn } = await import('node:child_process');
  // B-ddb9 (lane bl-scratch, 2026-11-17): VS_NO_REAL_CLI=1 — the real codex is not run here, not even for its --version
  const which = process.env.VS_NO_REAL_CLI === '1' ? { status: null, noRealCli: true } : spawnSync('codex', ['--version'], { encoding: 'utf8' });
  if (which.status !== 0) {
    console.log(which.noRealCli ? '  SKIP: VS_NO_REAL_CLI=1 — the real `codex app-server` is not run here' : `  SKIP: no working \`codex\` on PATH (${(which.error?.message || which.stderr || '').trim().slice(0, 80)})`);
  } else {
    const ver = (which.stdout || '').trim();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-real-'));
    // A SCRATCH CODEX_HOME (lane hook-root-guard, B-c77a): this leg ran the real
    // app-server on the AMBIENT home, and the owner's ~/.codex/config.toml
    // carried 676 `[projects."/tmp/vs-qs-real-…"] trust_level = "trusted"`
    // tables from it (2026-10-01; 692 in all). A thread needs no login
    // (measured on 0.159.3: thread/start answers on a logged-out home), so
    // nothing this leg proves needs the owner's home. test-architecture §50b.
    const codexHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-home-'));
    const buf = path.join(dir, 's.buf'), sidecar = path.join(dir, 's.json');
    const w = spawn(process.execPath, [path.join(REPO, 'data/bin/codex-chat-wrapper.js'), buf, sidecar, 'codex', 'app-server'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      // no ambient API key (B-5f0b): this leg starts no turn, and a key must
      // not be the thing that would make one billable if a future codex did
      env: { ...withoutVendorKeys(process.env), CODEX_HOME: codexHome, CODEX_WEBUI_CWD: dir, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1' },
    });
    let out = '', werr = '';
    w.stdout.on('data', (d) => { out += d; }); w.stderr.on('data', (d) => { werr += d; });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const events = () => out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const queues = () => events().filter((e) => e.type === 'event_msg' && e.payload?.type === 'queue_changed').map((e) => e.payload);
    const results = () => events().filter((e) => e.type === 'event_msg' && e.payload?.type === 'queue_op_result').map((e) => e.payload);
    const sc = () => { try { return JSON.parse(fs.readFileSync(sidecar, 'utf8')); } catch { return null; } };
    const waitFor = async (pred, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (pred()) return true; await sleep(200); } return pred(); };
    const up = await waitFor(() => !!sc()?.threadId, 40000);
    if (!up) {
      // not logged in / app-server unavailable: SKIP WITH THE EVIDENCE, never a
      // silent pass and never a red for something this box cannot do
      console.log(`  SKIP: \`codex app-server\` (${ver}) never reached a thread — ${(werr || 'no stderr').trim().slice(0, 140)}`);
      try { w.kill('SIGKILL'); } catch {}
    } else {
      ok(`${ver}: the wrapper publishes a BASELINE queue read from a real thread/queue/list (a wrong method or param name fails here)`, verdictOf(await waitFor(() => queues().length > 0, 20000)), events().map((e) => e.type + ':' + (e.payload?.type || '')).slice(-10));
      ok('…empty on a fresh thread, and mirrored into the sidecar with caps.inputQueue', queues().slice(-1)[0]?.items?.length === 0 && gateOf(Array.isArray(sc()?.queue)) && sc()?.caps?.inputQueue === true, { last: queues().slice(-1)[0], caps: sc()?.caps });
      w.stdin.write(JSON.stringify({ type: 'queue-op', op: 'remove', id: 'not-a-real-id' }) + '\n');
      ok("a queue-op for an id the real server does not have answers reason:'gone' (never a hang, never a fake success)", verdictOf(await waitFor(() => results().some((r) => r.op === 'remove' && r.reason === 'gone'), 20000)), results());
      const log = (() => { try { return fs.readFileSync(path.join(dir, 'codex-chat-wrapper.log'), 'utf8'); } catch { return ''; } })();
      ok('the wrapper log carries NO RPC-shape complaint (a renamed method would land here verbatim)', !/thread\/queue\/list failed|Invalid request|unknown variant/.test(log), log.slice(-400));
      try { w.kill('SIGTERM'); } catch {}
      await sleep(400);
    }
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(codexHome, { recursive: true, force: true }); } catch {}
  }
}

// ⑩ THE VERB TABLE AGAINST THE REAL `codex app-server` (0.153.4).
// WHY a second real leg: ⑥ proves the wrapper talks to a real server; this one
// proves the four NEW verbs' PARAMETER NAMES and SEMANTICS, using the wrapper's
// OWN pure order/input builders (extracted from the file, so there is no twin
// to drift) against the server that will actually answer them.
// NOTHING IS BILLED AND NOTHING IS EVEN ATTEMPTED: the app-server runs on a
// THROWAWAY, LOGGED-OUT CODEX_HOME. The queue verbs are server-side
// bookkeeping and need no API at all — and the one turn the app-server starts
// BY ITSELF (measured 2026-09-07: an add on an idle thread drains immediately)
// dies on a 401 with no account attached. We never send turn/start or
// thread/queue/start, and the leg ASSERTS that at the end.
console.log('— ⑩ the four new verbs against a REAL codex app-server (isolated, logged-out CODEX_HOME — nothing billed)');
{
  const { spawnSync, spawn } = await import('node:child_process');
  // B-ddb9 (lane bl-scratch, 2026-11-17): VS_NO_REAL_CLI=1 — the real codex is not run here, not even for its --version
  const which = process.env.VS_NO_REAL_CLI === '1' ? { status: null, noRealCli: true } : spawnSync('codex', ['--version'], { encoding: 'utf8' });
  if (which.status !== 0) {
    console.log(which.noRealCli ? '  SKIP: VS_NO_REAL_CLI=1 — the real `codex app-server` is not run here' : `  SKIP: no working \`codex\` on PATH (${(which.error?.message || which.stderr || '').trim().slice(0, 80)})`);
  } else {
    const ver = (which.stdout || '').trim();
    // The wrapper's OWN pure builders, lifted out of the file it ships in (it
    // cannot be require()d — importing it would spawn codex).
    const wsrc = read('data/bin/codex-chat-wrapper.js');
    const lift = (name) => {
      const m = new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n\\}`).exec(wsrc);
      if (!m) throw new Error(`could not lift ${name}() from the wrapper`);
      return m[0];
    };
    const builders = new Function('asArray', `${lift('reorderedIds')}\n${lift('replaceQueuedText')}\nreturn { reorderedIds, replaceQueuedText };`)((v) => (Array.isArray(v) ? v : []));
    ok('the wrapper\'s order/input builders are PURE enough to lift and drive directly (no twin in this test)', typeof builders.reorderedIds === 'function' && typeof builders.replaceQueuedText === 'function');

    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qv-home-'));
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qv-cwd-'));
    // A home with NO account — and no ambient API key either: a leaked
    // OPENAI_API_KEY/CODEX_API_KEY would let the server's own idle drain bill
    // a real turn (the fake CODEX_HOME only removes the login, not env keys).
    const spawnEnv = { ...withoutVendorKeys({ ...process.env, OPENAI_API_KEY: 'sk-planted', CODEX_API_KEY: 'planted' }), CODEX_HOME: home };
    ok('the real-app-server leg spawns with NO ambient API key (a fake home removes the login; only the env strip removes a key — planted keys prove the strip)', !VENDOR_KEY_ENV.some((k) => k in spawnEnv));
    const srv = spawn('codex', ['app-server'], { stdio: ['pipe', 'pipe', 'pipe'], env: spawnEnv });
    let buf = '', rid = 0, stderr = '';
    const pend = new Map(); const notes = []; const sentMethods = []; let turnDone = null;
    srv.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        if (!line.trim()) continue;
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.id !== undefined && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); continue; }
        if (m.method) notes.push(m.method);
        if (m.method === 'turn/completed') turnDone = m.params?.turn || m.params || {};
      }
    });
    srv.stderr.on('data', (d) => { stderr += d; });
    const rpc = (method, params) => new Promise((res) => {
      const id = ++rid;
      sentMethods.push(method);
      pend.set(id, res);
      srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      setTimeout(() => { if (pend.has(id)) { pend.delete(id); res({ timeout: true }); } }, 20000);
    });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const init = await rpc('initialize', { clientInfo: { name: 'vibespace-test', title: 'vibespace', version: '1' }, capabilities: { experimentalApi: true } });
      srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'initialized', params: {} }) + '\n');
      const th = await rpc('thread/start', { cwd });
      const threadId = th?.result?.thread?.id;
      if (!threadId) {
        console.log(`  SKIP: \`codex app-server\` (${ver}) never started a thread — ${(stderr || 'no stderr').trim().slice(0, 140)}`);
      } else {
        ok(`${ver}: the queue verbs are gated on the experimentalApi capability the wrapper asks for (a future gate change fails HERE)`, !!init?.result, init?.error);
        // The wrapper's own initialize must carry it, or every queue verb 404s
        ok('…and the wrapper asks for exactly that capability', verdictOf(/await request\('initialize', \{ clientInfo, capabilities: \{ experimentalApi: true \} \}/.test(wsrc)));
        // FOUR adds: the first drains into the (doomed, unauthenticated) turn
        // the server starts by itself, leaving three queued to work with.
        const added = [];
        for (const label of ['alpha', 'beta', 'gamma', 'delta']) {
          const a = await rpc('thread/queue/add', { threadId, input: [{ type: 'text', text: label }], clientUserMessageId: 'cid-' + label });
          if (a?.result?.queuedSubmission?.id) added.push({ id: a.result.queuedSubmission.id, label });
        }
        ok('thread/queue/add answers {queuedSubmission:{id,input,clientUserMessageId}} for every add', added.length === 4, added.map((x) => x.label));
        await sleep(600);
        // PAGING IS REAL: limit + the opaque nextCursor, followed to the end —
        // exactly what listQueueAll does (a wrong param name fails here).
        const page1 = await rpc('thread/queue/list', { threadId, limit: 1 });
        ok('thread/queue/list takes `limit` and answers an opaque `nextCursor` (the wrapper pages on THIS)', gateOf(Array.isArray(page1?.result?.data)) && page1.result.data.length === 1 && typeof page1.result.nextCursor === 'string', page1?.result);
        const walked = [...page1.result.data];
        let cursor = page1.result.nextCursor, guard = 0;
        while (cursor && guard++ < 10) {
          const pg = await rpc('thread/queue/list', { threadId, cursor, limit: 1 });
          walked.push(...(pg?.result?.data || []));
          cursor = pg?.result?.nextCursor || null;
        }
        const whole = await rpc('thread/queue/list', { threadId });
        const wholeIds = (whole?.result?.data || []).map((q) => q.id);
        ok('…and a cursor walk to the END sees exactly what an unpaged list sees (a truncated walk would be a different queue)', JSON.stringify(walked.map((q) => q.id)) === JSON.stringify(wholeIds), { walked: walked.length, whole: wholeIds.length });
        ok('an add on an IDLE thread is DRAINED by the server itself, so three of the four are still queued (this is why run-now/run-all can only matter on a resumed thread)', wholeIds.length === 3, wholeIds.length);
        if (wholeIds.length >= 3) {
          // REORDER: the wrapper's own relative→absolute translation, sent as
          // the app-server's full-order array.
          const moved = wholeIds[2], anchorId = null;   // to the FRONT
          const order = builders.reorderedIds(wholeIds, moved, anchorId);
          const r = await rpc('thread/queue/reorder', { threadId, queuedSubmissionIds: order });
          ok('thread/queue/reorder accepts {threadId, queuedSubmissionIds} — the FULL order the wrapper computed from a relative move', !r?.error, r?.error?.message);
          const after = await rpc('thread/queue/list', { threadId });
          ok('…and the queue really comes back in that order', JSON.stringify((after?.result?.data || []).map((q) => q.id)) === JSON.stringify(order), { got: (after?.result?.data || []).map((q) => q.id), want: order });
          // …and a PARTIAL order is REFUSED (measured: not a silent delete —
          // which is why listQueueAll pages to the end for the op to WORK).
          const partial = await rpc('thread/queue/reorder', { threadId, queuedSubmissionIds: order.slice(0, 2) });
          ok('a full-order array that is NOT the whole queue is REFUSED (a truncated page would break the op, never silently drop items)', verdictOf(/every queued submission exactly once/i.test(partial?.error?.message || '')), partial);
          // EDIT: the wrapper's exclusion rebuild, with an attachment that must
          // survive the round trip.
          const target = (after?.result?.data || [])[0];
          const mixed = [{ type: 'text', text: 'old words', text_elements: [{ byteRange: { start: 0, end: 3 } }] }, { type: 'mention', name: 'notes', path: '/tmp/notes.md' }];
          const input = builders.replaceQueuedText(mixed, 'brand new words');
          const u = await rpc('thread/queue/update', { threadId, queuedSubmissionId: target.id, input });
          ok('thread/queue/update accepts {threadId, queuedSubmissionId, input} — the WHOLE input array', !u?.error, u?.error?.message);
          const after2 = await rpc('thread/queue/list', { threadId });
          const back = (after2?.result?.data || []).find((q) => q.id === target.id);
          ok('…and the edited text comes back, with the mention still there and the stale text_elements cleared', JSON.stringify(back?.input) === JSON.stringify([{ type: 'text', text: 'brand new words', text_elements: [] }, { type: 'mention', name: 'notes', path: '/tmp/notes.md' }]), back?.input);
          // …and an id the server has drained is NOT FOUND, which the wrapper
          // classifies as 'gone' rather than a bare error.
          const missing = await rpc('thread/queue/update', { threadId, queuedSubmissionId: added[0].id, input: [{ type: 'text', text: 'x' }] });
          ok("an update on an already-drained id answers 'not found' (the wrapper reports that as reason 'gone', i.e. it ran)", gateOf(/not found/i.test(missing?.error?.message || '')) && verdictOf(/if \(\/not found\/i\.test\(m\)\) return \{ reason: 'gone' \}/.test(wsrc)), missing?.error);
          // CLEAN UP: delete everything we queued (never `start` it).
          for (const q of (after2?.result?.data || [])) await rpc('thread/queue/delete', { threadId, queuedSubmissionId: q.id });
          const end = await rpc('thread/queue/list', { threadId });
          ok('every queued item is deletable, and the queue ends empty', (end?.result?.data || []).length === 0, end?.result);
        }
        // THE SAFETY ASSERT: this leg never asks for inference.
        ok('THE LEG NEVER STARTS A TURN: no turn/start and no thread/queue/start was sent (only the server\'s own idle drain, which a logged-out home cannot bill)', !sentMethods.includes('turn/start') && !sentMethods.includes('thread/queue/start'), sentMethods.join(','));
        // …and if the server DID drain one into a turn, that turn must have
        // failed on the missing login — the evidence that nothing was spent.
        // The drain's death is ASYNCHRONOUS (a network round trip that a loaded
        // gate machine makes slow — the .69 gate saw turn/started with the error
        // still in flight): wait for a terminal signal, bounded, before judging.
        const sawDeath = () => notes.includes('error') || /401 Unauthorized|Unauthorized/i.test(stderr) || !!turnDone;
        for (let w = 0; notes.includes('turn/started') && !sawDeath() && w < 60; w++) await sleep(250);
        const turnStatus = turnDone?.status || turnDone?.turn?.status || null;
        ok('…and any turn the server started by itself died unauthenticated (401 / an error notification / a non-completed turn): zero tokens, on a home with no account — the ONLY failing shape is a turn that COMPLETED', !notes.includes('turn/started') || ((gateOf(notes.includes('error')) || gateOf(/401 Unauthorized|Unauthorized/i.test(stderr)) || turnStatus !== 'completed') && turnStatus !== 'completed'), { notes: [...new Set(notes)], turnStatus, pending: notes.includes('turn/started') && !sawDeath(), stderr: stderr.slice(-200) });
      }
    } catch (e) {
      ok('the real-app-server verb leg ran', false, String(e.message || e).slice(0, 300));
    } finally {
      try { srv.kill('SIGKILL'); } catch { }
      try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
      try { fs.rmSync(cwd, { recursive: true, force: true }); } catch { }
    }
  }
}

// ⑧ THE STOP BUTTON, ONE SHOT (round-3 review). Stop is not instantaneous: the
// codex wrapper empties the app-server queue BEFORE it interrupts and that
// sweep is capped at ~6s against a wedged app-server (and claude's §11
// delayed-fallback SIGINT trails the protocol interrupt by 2s). A second click
// in that window is a second `interrupt` frame. The wrapper coalesces them
// now, but the button must also stop inviting the click — and it must not be
// possible to WEDGE it: the pending state ends on the turn ending or on its own
// fallback timer. Driven in a REAL browser because the failure was a DOM one:
// showTyping re-renders the whole status line on every label change, which
// handed back a fresh, clickable Stop mid-flight.
console.log('— ⑧ the Stop button is one-shot while an interrupt is in flight');
{
  // (⑧'s source half — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) {
    console.log('  SKIP: no chrome/chromium on this box — the DOM half of ⑧ did not run');
  } else {
    const http = await import('node:http');
    const net = await import('node:net');
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const WebSocket = require('ws');
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // freePort is scratch.mjs's — 主开发 r14070: the helper's pick (scratch.mjs: the band, claimed for this process's life)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vs-stopbtn-${process.pid}-`));
    const bundle = path.join(tmp, 'chat-input.iife.js');
    const stub = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'bv' })); b.onLoad({ filter: /.*/, namespace: 'bv' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/chat-input.js')], bundle: true, format: 'iife', globalName: 'VS', platform: 'browser', target: 'es2022', outfile: bundle, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] });
    const js = fs.readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script');
    const css = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8').replace(/<\/style/gi, '<\\/style');
    const html = `<!doctype html><meta charset="utf-8"><title>stop</title><style>${css}</style><body></body><script>${js}</script>`;
    const port = await freePort(), cdpPort = await freePort();
    const srv = http.createServer((_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(port, '127.0.0.1');
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--no-sandbox', '--disable-gpu',
      '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${tmp}/chrome`, 'about:blank'], { env: chromeScrub(tmp), stdio: 'ignore' });
    let ws = null;
    try {
      let target = null;
      for (let i = 0; i < 120 && !target; i++) {
        try { target = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((x) => x.type === 'page'); } catch {}
        if (!target) await sleep(250);
      }
      if (!target) throw new Error('chrome never exposed a CDP page target');
      ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
      await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
      let seq = 0; const pend = new Map();
      ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
      const evaljs = async (expr) => {
        const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
        if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
        return r.result?.result?.value;
      };
      await cdp('Runtime.enable'); await cdp('Page.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
      for (let i = 0; i < 80; i++) { if (await evaljs('!!(window.VS && window.VS.ChatInput)').catch(() => false)) break; await sleep(150); }
      // A REAL ChatInput in a REAL document: the bug lived in innerHTML +
      // querySelector, which no element stub reproduces.
      const built = await evaljs(`(() => {
        window.__n = 0;
        const ci = new VS.ChatInput({ send(){} }, 'sess-stop', { onSend(){}, onInterrupt: () => { window.__n++; } });
        document.body.appendChild(ci.element);
        window.__ci = ci;
        return !!ci.element.querySelector('.chat-stream-status');
      })()`);
      ok('a real ChatInput mounts in a real document', built === true);
      const state = () => evaljs(`(() => {
        const b = document.querySelector('.chat-interrupt-btn');
        return b ? { text: b.textContent, disabled: !!b.disabled, pending: b.classList.contains('chat-interrupt-pending'), n: window.__n, cursor: getComputedStyle(b).cursor } : { none: true, n: window.__n };
      })()`);
      // a TRUSTED click through the browser's own hit test — a disabled button
      // must not even receive it (btn.click() would bypass that question)
      const clickStop = async () => {
        const r = await evaljs(`(() => { const b = document.querySelector('.chat-interrupt-btn'); const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
        for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
        await sleep(80);
      };
      await evaljs(`window.__ci.showTyping('thinking...'); true`);
      let s = await state();
      ok('the live Stop button is enabled and says Stop', gateOf(s.text.includes('Stop')) && !s.disabled && !s.pending, s);
      await clickStop();
      s = await state();
      ok('clicking it sends ONE interrupt and the button goes pending: disabled + "Stopping…"', s.n === 1 && s.disabled === true && s.pending === true && verdictOf(/Stopping/.test(s.text)), s);
      await clickStop();
      s = await state();
      ok('a SECOND click inside the window sends nothing — the ~6s wedged-server window cannot produce a duplicate interrupt frame', s.n === 1, s);
      // THE REGRESSION: the status line repaints on every label change
      await evaljs(`window.__ci.showTyping('still thinking…'); true`);
      s = await state();
      ok('a label repaint does NOT hand the button back (showTyping re-applies the pending state)', s.disabled === true && gateOf(/Stopping/.test(s.text)) && s.n === 1, s);
      await clickStop();
      ok('…and the button under that repaint is still inert', (await state()).n === 1);
      // TURN END re-arms it
      await evaljs(`window.__ci.hideTyping(); window.__ci.showTyping('thinking...'); true`);
      s = await state();
      ok('the turn ending gives the live button back (enabled, labelled Stop)', !s.disabled && !s.pending && verdictOf(s.text.includes('Stop')), s);
      await clickStop();
      ok('…and it can stop the NEXT turn', (await state()).n === 2);
      // THE FALLBACK TIMER: shortened here, its real value is pinned above
      await evaljs(`window.__ci.hideTyping();
        Object.defineProperty(VS.ChatInput, 'STOP_PENDING_MS', { get: () => 400, configurable: true });
        window.__ci.showTyping('thinking...'); true`);
      await clickStop();
      ok('pending again', (await state()).disabled === true);
      await sleep(700);
      s = await state();
      ok('the fallback timer re-arms a Stop whose turn never ended — the button can never stay dead', !s.disabled && !s.pending && verdictOf(s.text.includes('Stop')), s);
      await clickStop();
      ok('…and that re-armed button really works', (await state()).n === 4);
      // the two-step compaction Stop keeps its confirm AND gets the pending state
      await evaljs(`window.__ci.hideTyping(); window.__ci.showTyping('Compacting context…', 'compacting'); true`);
      await clickStop();
      s = await state();
      ok('a compaction Stop still ARMS first (no interrupt on the first click)', s.n === 4 && gateOf(/Cancel compaction/.test(s.text)) && !s.disabled, s);
      await clickStop();
      s = await state();
      ok('…and the confirming click both interrupts and goes pending', s.n === 5 && s.disabled === true && verdictOf(/Stopping/.test(s.text)), s);
    } catch (e) {
      ok('the browser leg ran', false, String(e.message || e).slice(0, 300));
    } finally {
      try { ws?.close(); } catch {}
      try { chrome.kill('SIGKILL'); } catch {}
      try { srv.close(); } catch {}
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
    }
  }
}

// ⑨e THE CHORD IN A REAL BROWSER. Everything above decides; this proves the
// keystroke ARRIVES. The failure it exists to catch is a DOM one: the
// plain-Enter branch tests only `!e.shiftKey`, so before this change Alt+Enter
// WAS a send — a chord that quietly did the other thing. And the ≤768px
// measurement is the owner's standing rule for any UI change (2026-09-07).
console.log('— ⑨e the chord in a REAL browser (trusted keystrokes) + the 375×667 measurement');
{
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p2) => fs.existsSync(p2));
  if (!CHROME) {
    console.log('  SKIP: no chrome/chromium on this box — the DOM half of ⑨ did not run');
  } else {
    const http = await import('node:http');
    const net = await import('node:net');
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const WebSocket = require('ws');
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // freePort is scratch.mjs's — 主开发 r14070: the helper's pick (scratch.mjs: the band, claimed for this process's life)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vs-chord-${process.pid}-`));
    const bundle = path.join(tmp, 'chord.iife.js');
    const stub = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'bv' })); b.onLoad({ filter: /.*/, namespace: 'bv' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    // TWO surfaces of the SAME capability in ONE page (and one chrome): the
    // composer (⑨e) and the Session Properties row that documents it (⑨f).
    const entry = path.join(tmp, 'entry.js');
    fs.writeFileSync(entry, `export { ChatInput } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-input.js'))};\nexport { openSessionProps } from ${JSON.stringify(path.join(REPO, 'src/lib/session-props.js'))};\n`);
    await esbuild.build({ entryPoints: [entry], bundle: true, format: 'iife', globalName: 'VS', platform: 'browser', target: 'es2022', outfile: bundle, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] });
    const js = fs.readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script');
    const css = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8').replace(/<\/style/gi, '<\\/style');
    const base = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8').replace(/<\/style/gi, '<\\/style');
    // A chat window shell so the input area is laid out the way it ships:
    // a column flex box, the composer at the bottom.
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>chord</title>` +
      `<style>${base}</style><style>${css}</style>` +
      `<style>html,body{margin:0;height:100%}#host{position:fixed;inset:0;display:flex;flex-direction:column}#list{flex:1;min-height:0}</style>` +
      `<body><div id="host" class="chat-view"><div id="list"></div></div><script>${js}</script>`;
    const port = await freePort(), cdpPort = await freePort();
    const srv = http.createServer((_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(port, '127.0.0.1');
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--no-sandbox', '--disable-gpu',
      '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${tmp}/chrome`, 'about:blank'], { env: chromeScrub(tmp), stdio: 'ignore' });
    let ws = null;
    try {
      let target = null;
      for (let i = 0; i < 120 && !target; i++) {
        try { target = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((x) => x.type === 'page'); } catch { }
        if (!target) await sleep(250);
      }
      if (!target) throw new Error('chrome never exposed a CDP page target');
      ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
      await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
      let seq = 0; const pend = new Map();
      ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
      const evaljs = async (expr) => {
        const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
        if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
        return r.result?.result?.value;
      };
      await cdp('Runtime.enable'); await cdp('Page.enable');
      const setViewport = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 768 });
      await setViewport(1280, 800);
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
      for (let i = 0; i < 80; i++) { if (await evaljs('!!(window.VS && window.VS.ChatInput)').catch(() => false)) break; await sleep(150); }

      // A REAL ChatInput in a REAL document, wired the way ChatView wires it:
      // onSteerChord stands in for runCommand('chat.steerNow') (the routing
      // itself is pinned in ⑨d) and onSteerSend for _steerAfterSend.
      const mount = async (caps) => evaljs(`(() => {
        document.querySelectorAll('.chat-input-area').forEach((e) => e.remove());
        window.__sent = []; window.__chord = 0; window.__steerSends = [];
        const ci = new VS.ChatInput({ send: (m) => window.__sent.push(m) }, 'sess-chord', {
          onSend(){}, onInterrupt(){},
          onSteerChord: () => { window.__chord++; ci.steerNow(); },
          onSteerSend: (id) => window.__steerSends.push(id),
        });
        document.getElementById('host').appendChild(ci.element);
        ci.setQueue([], ${JSON.stringify(caps)});
        window.__ci = ci;
        return !!document.querySelector('.chat-input-area');
      })()`);
      const type = async (text) => evaljs(`(() => { const ta = document.querySelector('.chat-input'); ta.focus(); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return ta.value; })()`);
      // TRUSTED keystrokes through the browser's own pipeline — a synthetic
      // KeyboardEvent would bypass exactly the branch order under test.
      const key = async (mods = 0) => {
        const common = { windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', modifiers: mods };
        await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...common });
        await cdp('Input.dispatchKeyEvent', { type: 'char', ...common });
        await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...common });
        await sleep(60);
      };
      const ALT = 1, CTRL = 2;
      const state = () => evaljs(`(() => {
        const hint = document.querySelector('.chat-send-hint');
        const btn = document.querySelector('.chat-steer-btn');
        const cs = (el) => el ? getComputedStyle(el).display : null;
        return { sent: window.__sent.length, chord: window.__chord, steers: window.__steerSends.slice(),
                 text: document.querySelector('.chat-input').value,
                 hintDisplay: cs(hint), hintText: hint ? hint.textContent : null,
                 btnDisplay: cs(btn) };
      })()`);

      const codexCaps = require(path.join(REPO, 'src/backend-caps.js')).capsOf('codex').inputModes;
      const claudeCaps = require(path.join(REPO, 'src/backend-caps.js')).capsOf('claude').inputModes;

      // ── DESKTOP, a codex session mid-turn ──
      ok('a real ChatInput mounts with codex caps', (await mount(codexCaps)) === true);
      let st = await state();
      ok('IDLE: no hint (the chord only exists while a turn runs)', st.hintDisplay === 'none' && st.chord === 0, st);
      await evaljs(`window.__ci.showTyping('thinking...'); true`);
      st = await state();
      ok('MID-TURN: the hint is VISIBLE and names both keys', st.hintDisplay !== 'none' && gateOf(/Enter queues/.test(st.hintText)) && verdictOf(/Alt\+Enter injects now/.test(st.hintText)), st);
      ok('…and the ≤768px bolt button is NOT shown on a desktop viewport (CSS owns WHERE, JS owns WHETHER)', st.btnDisplay === 'none', st);

      await type('steer me');
      await key(ALT);
      st = await state();
      ok('THE CHORD: a trusted Alt+Enter runs the steer verb and sends the composer text ONCE', st.chord === 1 && st.sent === 1 && st.steers.length === 1, st);
      const frames = await evaljs('JSON.stringify(window.__sent)');
      ok('…as the ORDINARY chat-input frame (no invented "steer" wire shape) carrying the text', gateOf(/"type":"chat-input"/.test(frames)) && gateOf(/steer me/.test(frames)) && !/"type":"steer"/.test(frames), frames.slice(0, 200));
      ok('…and the msgId handed to the host is the frame\'s own (the id that will name the queued item)', st.steers[0] === JSON.parse(frames)[0].msgId, { steers: st.steers, frames: frames.slice(0, 160) });
      ok('…and the composer is cleared, exactly like an ordinary send', st.text === '', st);

      // plain Enter still QUEUES (an ordinary send), Ctrl+Enter still sends
      await type('plain enter');
      await key(0);
      st = await state();
      ok('PLAIN ENTER still sends (queued) and is NOT a steer', st.sent === 2 && st.chord === 1 && st.steers.length === 1, st);
      await evaljs(`window.__ci._expanded = true; true`);
      await type('ctrl enter');
      await key(CTRL);
      st = await state();
      ok('CTRL+ENTER still means send/queue — the chord did not redefine it', st.sent === 3 && st.chord === 1 && st.steers.length === 1, st);
      await evaljs(`window.__ci._expanded = false; true`);

      // ── DESKTOP, a claude session mid-turn (2.369.361, lane claude-steer-inject — the owner's ruling «A»): «Enter sends now
      // · Alt+Enter queues until the turn ends»; Alt+Enter is the HOLD chord (an unstamped send), plain Enter hands over ──
      ok('a real ChatInput mounts with claude caps', (await mount(claudeCaps)) === true);
      await evaljs(`window.__ci.showTyping('thinking...'); true`);
      st = await state();
      ok('CLAUDE: the hint says «Enter sends now · Alt+Enter queues until the turn ends»; no steer bolt (its second key holds)', st.hintDisplay !== 'none' && gateOf(/Enter sends now/.test(st.hintText)) && gateOf(/Alt\+Enter queues until the turn ends/.test(st.hintText)) && st.btnDisplay === 'none', st);
      const lastSent = async () => { const j = await evaljs('JSON.stringify(window.__sent[window.__sent.length - 1] || null)'); return j ? JSON.parse(j) : null; };
      await type('alt on claude');
      await key(ALT);
      st = await state();
      const altFrame = await lastSent();
      ok('CLAUDE: Alt+Enter is the HOLD chord — ONE ordinary send WITHOUT the hand-over stamp (the wrapper holds it), and nothing claims a steer', st.chord === 0 && st.steers.length === 0 && st.sent === 1 && !!altFrame && !('steer' in altFrame), { st, altFrame });
      await type('enter on claude');
      await key(0);
      st = await state();
      const enterFrame = await lastSent();
      ok('CLAUDE: plain Enter sends WITH the hand-over stamp (steer:true — the CLI\'s own default: the agent reads it at its next tool call)', st.sent === 2 && st.chord === 0 && !!enterFrame && enterFrame.steer === true, { st, enterFrame });

      // ── ≤768px MEASUREMENT (375×667), the owner's standing rule ──
      await setViewport(375, 667);
      await sleep(120);
      ok('a real ChatInput mounts with codex caps at 375×667', (await mount(codexCaps)) === true);
      await evaljs(`window.__ci.showTyping('thinking...'); true`);
      await type('phone steer');
      await sleep(80);
      const m = await evaljs(`(() => {
        const area = document.querySelector('.chat-input-area');
        const btn = document.querySelector('.chat-steer-btn');
        const send = document.querySelector('.chat-send-btn');
        const ta = document.querySelector('.chat-input');
        const hint = document.querySelector('.chat-send-hint');
        const r = (el) => { const q = el.getBoundingClientRect(); return { x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height), right: Math.round(q.right), bottom: Math.round(q.bottom) }; };
        const lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
        return { vw: innerWidth, vh: innerHeight, area: r(area), btn: r(btn), send: r(send), ta: r(ta),
                 btnDisplay: getComputedStyle(btn).display, hintDisplay: getComputedStyle(hint).display,
                 rows: +(r(ta).h / lh).toFixed(2), lh,
                 areaScrollW: area.scrollWidth, areaClientW: area.clientWidth,
                 docScrollW: document.documentElement.scrollWidth };
      })()`);
      ok(`375×667: the bolt button IS shown (${m.btnDisplay}) and the keyboard hint is not (${m.hintDisplay}) — a phone has no Alt key`, m.btnDisplay !== 'none' && m.hintDisplay === 'none', m);
      ok(`…and it sits BESIDE Send, on the same row (btn ${m.btn.x}..${m.btn.right} @y${m.btn.y}, send @${m.send.x} y${m.send.y})`, m.btn.right <= m.send.x + 2 && Math.abs(m.btn.bottom - m.send.bottom) <= 24, m);
      ok(`…the button is a real touch target (${m.btn.w}×${m.btn.h} ≥ 32×32)`, m.btn.w >= 32 && m.btn.h >= 32, m.btn);
      ok(`…the textarea still shows a full line at its 44-px phone minimum (${m.rows} rows, ${m.ta.h}px at line-height ${m.lh}; lane phone-chat-composer: one line, grows to six)`, m.ta.h >= 44 - 1 && m.rows >= 1.5, m);
      ok(`…and NOTHING overflows: the input area does not scroll sideways (${m.areaScrollW} ≤ ${m.areaClientW}) and neither does the page (${m.docScrollW} ≤ ${m.vw})`, m.areaScrollW <= m.areaClientW + 1 && m.docScrollW <= m.vw + 1, m);
      ok(`…everything stays inside the viewport (send right edge ${m.send.right} ≤ ${m.vw})`, m.send.right <= m.vw && m.btn.x >= 0 && m.area.bottom <= m.vh + 1, m);
      // the button runs the SAME verb
      await evaljs(`document.querySelector('.chat-steer-btn').click(); true`);
      st = await state();
      ok('the touch button runs the SAME verb as the chord (one command, two faces)', st.chord === 1 && st.steers.length === 1 && st.sent === 1, st);
      // …and it disappears with the turn
      await evaljs(`window.__ci.hideTyping(); true`);
      ok('…and it disappears when the turn ends', (await evaljs(`getComputedStyle(document.querySelector('.chat-steer-btn')).display`)) === 'none');

      // ── ⑨f SESSION PROPERTIES: ONE 'Config overrides' header, however many
      //    of its rows are LAZY (round-2 verifier's minor). `section()`
      //    APPENDS a header every time it is called, and the panel's
      //    `cfgSec || section(...)` idiom called it once PER LAZY ROW — which
      //    was invisible while exactly one such row existed and printed the
      //    header TWICE the moment the send-modes row joined it (codex with
      //    no saved override = the common case). Driven through the REAL
      //    openSessionProps in the REAL document: nothing here is a
      //    transcription of the lines under test.
      await setViewport(1280, 800);
      const props = async (backend, cfg) => evaljs(`(() => {
        document.querySelectorAll('.props-host').forEach((e) => e.remove());
        const s = { sessionId: 'sp-' + ${JSON.stringify(backend)}, backend: ${JSON.stringify(backend)}, cwd: '/w', name: 'N', status: 'live', webuiMode: 'chat' };
        const cfg = ${JSON.stringify(cfg || {})};
        const host = document.createElement('div');
        host.className = 'props-host';
        document.body.appendChild(host);
        const win = { id: 'w-props', content: host, onClose: null };
        const app = {
          wm: { windows: new Map(), createWindow: () => win, focusWindow() {}, setTitle() {} },
          ws: { onGlobal() {}, offGlobal() {} },
          settings: { get: () => false },
          _accounts: { accounts: [] },
          sidebar: {
            _allSessions: [s], _tasks: [], _hostsData: { hosts: [] },
            _getSessionStateKey: (x) => x.sessionId,
            getCustomName: () => '', getSessionStatus: () => null,
            getSessionConfig: () => cfg, setSessionConfig() {},
            _getSessionTasks: () => [], _getSessionTaskGroups: () => [],
          },
        };
        VS.openSessionProps(app, s, {});
        window.__propsHost = host;
        return window.__readProps();
      })()`);
      // ONE probe, used by every row below AND by its own sensitivity check.
      await evaljs(`window.__readProps = () => {
        const host = window.__propsHost;
        const secs = [...host.querySelectorAll('.task-detail-section')];
        const cfgSecs = secs.filter((x) => (x.querySelector('.task-detail-label') || {}).textContent === 'Config overrides');
        return {
          headers: cfgSecs.length,
          rows: cfgSecs.map((x) => [...x.querySelectorAll('.session-detail-label')].map((e) => e.textContent)),
          allSections: secs.map((x) => (x.querySelector('.task-detail-label') || {}).textContent),
        };
      }; true`);

      let sp = await props('codex', {});
      ok('THE ROUND-2 MINOR: a codex session with NO saved override renders exactly ONE "Config overrides" header', sp.headers === 1, sp);
      ok('…and BOTH lazy rows live inside that one section (a second header would have split them)', sp.headers === 1 && gateOf(sp.rows[0].includes('Response style')) && verdictOf(sp.rows[0].includes('Sending during a turn')), sp.rows);
      // NEGATIVE CONTROL for the PROBE itself: it must be able to SEE two.
      const dup = await evaljs(`(() => {
        const host = window.__propsHost;
        const first = [...host.querySelectorAll('.task-detail-section')].find((x) => (x.querySelector('.task-detail-label') || {}).textContent === 'Config overrides');
        const clone = first.cloneNode(true); host.appendChild(clone);
        const seen = window.__readProps().headers; clone.remove();
        return { seen, after: window.__readProps().headers };
      })()`);
      ok('NEGATIVE CONTROL: the probe counts headers — inject a duplicate section and it reports 2 (the assert above is not vacuous)', dup.seen === 2 && dup.after === 1, dup);

      sp = await props('codex', { model: 'opus' });
      ok('…and with a saved override the EAGER header is REUSED, never re-created: one section, all three rows', sp.headers === 1 && verdictOf(['Saved', 'Response style', 'Sending during a turn'].every((r) => sp.rows[0].includes(r))), sp);

      sp = await props('opencode', {});
      ok('opencode: only the send-modes row is lazy here, and it still gets exactly one header', sp.headers === 1 && gateOf(sp.rows[0].includes('Sending during a turn')) && !sp.rows[0].includes('Response style'), sp);

      sp = await props('claude', {});
      ok('claude (2.369.354 — its wrapper holds a mid-turn message): one header for the response style AND the "Sending during a turn" row', sp.headers === 1 && gateOf(sp.rows[0].includes('Response style')) && verdictOf(sp.rows[0].includes('Sending during a turn')), sp);

      sp = await props('shell', {});
      ok('shell: no row wants it ⇒ the section is never created at all (the lazy header stays lazy)', sp.headers === 0 && !sp.allSections.includes('Config overrides'), sp);

      // ≤768px (the owner's standing rule for any UI change): the panel is the
      // same window on a phone — one header, both rows, no sideways overflow.
      await setViewport(375, 667);
      await sleep(120);
      sp = await props('codex', {});
      ok('375×667: still ONE header with both rows (the duplicate was a phone bug too — twice the vertical cost on the smallest screen)', sp.headers === 1 && gateOf(sp.rows[0].includes('Response style')) && verdictOf(sp.rows[0].includes('Sending during a turn')), sp);
      const pm = await evaljs(`(() => {
        const root = window.__propsHost.querySelector('.session-props');
        const sec = [...root.querySelectorAll('.task-detail-section')].find((x) => (x.querySelector('.task-detail-label') || {}).textContent === 'Config overrides');
        const r = (el) => { const q = el.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), right: Math.round(q.right) }; };
        return { vw: innerWidth, root: r(root), sec: r(sec), rootScrollW: root.scrollWidth, rootClientW: root.clientWidth, secScrollW: sec.scrollWidth, secClientW: sec.clientWidth };
      })()`);
      ok(`…and nothing overflows sideways at 375px (root ${pm.rootScrollW} ≤ ${pm.rootClientW}, section ${pm.secScrollW} ≤ ${pm.secClientW}, right edge ${pm.sec.right} ≤ ${pm.vw})`, pm.rootScrollW <= pm.rootClientW + 1 && pm.secScrollW <= pm.secClientW + 1 && pm.sec.right <= pm.vw + 1, pm);
    } catch (e) {
      ok('the browser leg ran', false, String(e.message || e).slice(0, 400));
    } finally {
      try { ws?.close(); } catch { }
      try { chrome.kill('SIGKILL'); } catch { }
      try { srv.close(); } catch { }
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
    }
  }
}

// ⑪ THE CONTROLS IN A REAL BROWSER (trusted CDP input). The strip's markup is
// already pinned DOM-free in ⑤, but a drag handle is not markup: it is pointer
// capture, rAF-coalesced moves, midpoint hit-testing and a per-drag
// AbortController. The frame it produces — and its `afterId` — can only be
// proven by actually dragging. The edit control is here for the same reason:
// "open the text in the input, send saves it" is three DOM states.
console.log('— ⑪ drag-reorder / edit / run-all in a REAL browser (trusted pointer input)');
{
  const CHROME2 = ['/usr/bin/google-chrome',  '/usr/bin/google-chrome-stable',  '/usr/bin/chromium',  '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME2) {
    console.log('  SKIP: no chrome/chromium on this box — the DOM half of ⑪ did not run');
  } else {
    const http = await import('node:http');
    const net = await import('node:net');
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const WebSocket = require('ws');
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // freePort is scratch.mjs's — 主开发 r14070: the helper's pick (scratch.mjs: the band, claimed for this process's life)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vs-qverbs-${process.pid}-`));
    const bundle = path.join(tmp, 'chat-input.iife.js');
    const stub = { name: 'stub-build-version',  setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version',  namespace: 'bv' })); b.onLoad({ filter: /.*/, namespace: 'bv' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    // ONE module instance for the component AND the draft channel it writes
    // to: `saveDraft` is a no-op until a StateSync exists, so a second bundle
    // would give the test its own dead singleton and every draft assertion
    // below would pass vacuously. The virtual entry re-exports both halves of
    // the REAL modules (round-3 verifier's evidence used a real StateSync).
    const vEntry = { name: 'virtual-entry',  setup(b) {
      b.onResolve({ filter: /^vs-entry$/ }, () => ({ path: 'vs-entry',  namespace: 'vse' }));
      b.onLoad({ filter: /.*/, namespace: 'vse' }, () => ({
        contents: `export { ChatInput } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-input.js'))};\n`
          + `export { initStateSync, getStateSync, saveDraft, loadDraft, showToast } from ${JSON.stringify(path.join(REPO, 'src/lib/utils.js'))};\n`,
        resolveDir: REPO, loader: 'js' }));
    } };
    await esbuild.build({ entryPoints: ['vs-entry'], bundle: true, format: 'iife',  globalName: 'VS',  platform: 'browser',  target: 'es2022',  outfile: bundle, logLevel: 'silent',  loader: { '.css': 'text' }, plugins: [stub, vEntry] });
    const js = fs.readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script');
    const css = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8').replace(/<\/style/gi, '<\\/style');
    const html = `<!doctype html><meta charset="utf-8"><title>queue verbs</title><style>${css}
      body { margin: 0; background: #111; color: #eee; }
      /* the strip is normally inside a sized window — give the rows real height
         so the drag's midpoint hit-test has geometry to work with */
      .chat-queue-item { height: 26px; }
    </style><body></body><script>${js}</script>`;
    const port = await freePort(), cdpPort = await freePort();
    const srv = http.createServer((_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(port, '127.0.0.1');
    const chrome = spawn(CHROME2, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new',  `--remote-debugging-port=${cdpPort}`,  '--no-first-run',  '--no-sandbox',  '--disable-gpu', 
      '--disable-dev-shm-usage',  '--disable-background-timer-throttling',  `--user-data-dir=${tmp}/chrome`,  'about:blank'], { stdio: 'ignore' });
    let ws = null;
    try {
      let target = null;
      for (let i = 0; i < 120 && !target; i++) {
        try { target = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((x) => x.type === 'page'); } catch { }
        if (!target) await sleep(250);
      }
      if (!target) throw new Error('chrome never exposed a CDP page target');
      ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
      await new Promise((r, j) => { ws.on('open',  r); ws.on('error',  j); });
      let seq = 0; const pend = new Map();
      ws.on('message',  (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
      const evaljs = async (expr) => {
        const r = await cdp('Runtime.evaluate',  { expression: expr, awaitPromise: true, returnByValue: true });
        if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
        return r.result?.result?.value;
      };
      await cdp('Runtime.enable'); await cdp('Page.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate',  { url: `http://127.0.0.1:${port}/` });
      for (let i = 0; i < 80; i++) { if (await evaljs('!!(window.VS && window.VS.ChatInput)').catch(() => false)) break; await sleep(150); }

      const { capsOf: caps11 } = require(path.join(REPO, 'src/backend-caps.js'));
      const CODEX_VERBS = JSON.stringify(caps11('codex').inputModes);
      const OPENCODE_VERBS = JSON.stringify(caps11('opencode').inputModes);
      const CLAUDE_VERBS = JSON.stringify(caps11('claude').inputModes);
      // A REAL StateSync over a fake socket: `saveDraft`/`loadDraft` are the
      // draft channel this control is forbidden to borrow (round-2 finding 5)
      // and required to fall back to when a rewrite loses its row (round-3) —
      // both are unobservable without one. 主开发 r11526 (1): this page has no hub,
      // so ITS STORE's READ IS ANSWERED HERE with a true empty whole state — every
      // draft leg below runs on a READ store, as on a person's page (a read that
      // fails is held UNREAD since row B-96af: nothing would be sent, and the
      // put-back legs would meet the unread road instead of their own).
      const syncReady = await evaljs(`(async () => {
        window.__stateSets = [];
        const realFetch = window.__realFetch = window.fetch.bind(window);
        const isSync = (u) => String(u && u.url ? u.url : u).startsWith('/api/sync/');
        // the premise's CONTROL first: the store's read left WITHOUT a reply
        let hang = null;
        window.fetch = (u, o) => (isSync(u) ? new Promise((r) => { hang = r; }) : realFetch(u, o));
        VS.initStateSync({ onGlobal(){}, onStateChange(){}, send(){} });
        const c = VS.getStateSync().stores.drafts;
        window.__premiseControl = { unread: !!c.unread, reading: !!c.reading, saw: !!c.saw };
        // THE PAGE A PERSON HAS: the read answered with a true empty whole state
        window.fetch = (u, o) => (isSync(u) ? Promise.resolve(new Response(JSON.stringify({ data: {}, version: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } })) : realFetch(u, o));
        if (hang) hang(new Response(JSON.stringify({ data: {}, version: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } }));   // the control's own read ends too (its StateSync is left behind)
        await VS.initStateSync({ onGlobal(){}, onStateChange(){}, send: (m) => window.__stateSets.push(m) });
        const s = VS.getStateSync().stores.drafts;
        window.__premise = { unread: !!s.unread, reading: !!s.reading, saw: !!s.saw };
        return !!VS.getStateSync();
      })()`);
      ok('a REAL StateSync backs the draft channel (saveDraft is a silent no-op without one — every draft assert below would pass vacuously)', syncReady === true);
      const premise = await evaljs('({ now: window.__premise, control: window.__premiseControl })');
      const isRead = (p) => !!p && p.unread === false && p.reading === false && p.saw === true;
      ok(`r11526 (1) PREMISE: this page's drafts store is READ — neither unread nor reading — as on a person's page (its read answered with a true empty whole state) (${JSON.stringify(premise.now)})`, isRead(premise.now));
      ok(`NEGATIVE CONTROL (the store's read left without a reply): the same premise is red — the store is still reading (${JSON.stringify(premise.control)})`, !isRead(premise.control) && premise.control.reading === true);
      const built = await evaljs(`(() => {
        window.__ops = []; window.__sent = [];
        const ci = new VS.ChatInput({ send(f){ window.__sent.push(f); } }, 'sess-verbs',  { onSend(){}, onInterrupt(){}, onQueueOp: (op, id, extra) => window.__ops.push({ op, id, extra }) });
        document.body.appendChild(ci.element);
        window.__ci = ci;
        window.__items = [
          { id: 'q1',  msgId: 'm1',  preview: 'first',  text: 'first',  kind: 'user' },
          { id: 'q2',  msgId: 'm2',  preview: 'second',  text: 'second',  kind: 'user' },
          { id: 'q3',  msgId: '',  preview: 'ping',  kind: 'peer',  from: 'session B' },
        ];
        ci.setQueue(window.__items, ${CODEX_VERBS});
        return document.querySelectorAll('.chat-queue-item').length;
      })()`);
      ok(`a real ChatInput renders the three queued rows (${built})`, built === 3);

      // THE DRAG: press the FIRST row's grip, move past the SECOND row's
      // midpoint, release. Trusted CDP input, so pointer capture, the rAF
      // coalescing and the midpoint hit-test all run for real.
      const gripBox = (n) => evaljs(`(() => { const g = document.querySelectorAll('.chat-queue-grip')[${n}]; const r = g.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; })()`);
      const rowBox = (n) => evaljs(`(() => { const g = document.querySelectorAll('.chat-queue-item')[${n}]; const r = g.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, mid: r.top + r.height/2 }; })()`);
      const ops = () => evaljs('window.__ops');
      {
        const from = await gripBox(0), row2 = await rowBox(1);
        await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: from.x, y: from.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        // two moves: one small (proves the >3px gate), one past row 2's midpoint
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: from.x, y: from.y + 2, button: 'left',  pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: from.x, y: row2.mid + 3, button: 'left',  pointerType: 'mouse' });
        await sleep(120);   // let the rAF-coalesced apply() run
        const marked = await evaljs(`(() => ({ dragging: !!document.querySelector('.chat-queue-dragging'), after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null }))()`);
        ok(`the drag paints where it would land (dragging + drop-after q2): ${JSON.stringify(marked)}`, marked.dragging === true && marked.after === 'q2');
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: from.x, y: row2.mid + 3, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await sleep(120);
        const sent = await ops();
        ok(`THE DRAG SENDS A REORDER for the dragged row (${JSON.stringify(sent)})`, sent.length === 1 && sent[0].op === 'reorder' && sent[0].id === 'q1');
        ok(`…with the RELATIVE anchor it was dropped behind (afterId=${JSON.stringify(sent[0].extra)})`, sent[0].extra?.afterId === 'q2');
        const cleaned = await evaljs(`(() => ({ dragging: !!document.querySelector('.chat-queue-dragging'), after: !!document.querySelector('.chat-queue-drop-after'), pending: document.querySelector('[data-queue-state="pending"]')?.dataset.queueId || null }))()`);
        ok('the drag chrome is gone on release', cleaned.dragging === false && cleaned.after === false);
        ok('and the row shows the op is in flight (a control that looks idle after a click is the silent failure)', cleaned.pending === 'q1');
      }
      // DROP AT THE FRONT: afterId null is a POSITION, not a missing argument.
      {
        await evaljs('window.__ops = []; window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
        const from = await gripBox(2), row0 = await rowBox(0);
        await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: from.x, y: from.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: from.x, y: row0.top - 6, button: 'left',  pointerType: 'mouse' });
        await sleep(120);
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: from.x, y: row0.top - 6, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await sleep(120);
        const sent = await ops();
        ok(`dropping above the first row means the FRONT, sent as afterId null (${JSON.stringify(sent)})`, sent.length === 1 && sent[0].op === 'reorder' && sent[0].id === 'q3' && sent[0].extra?.afterId === null);
      }
      // ── ROUND-2 VERIFIER, finding 2: A REPUBLISH DURING THE DRAG. Every
      // `queue_changed` rebuilds `strip.innerHTML`, so the rows a closure
      // captured at pointerdown are DETACHED — and a detached node's rect is
      // all zeros, so the midpoint test said "below every row" and the drop
      // landed the item silently at the END of the queue. The trigger is
      // ordinary: a peer message, another client, an item leaving.
      {
        await evaljs('window.__ops = []; window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
        const from = await gripBox(0), row2 = await rowBox(1);
        await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: from.x, y: from.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: from.x, y: row2.mid + 4, button: 'left',  pointerType: 'mouse' });
        await sleep(120);
        // …a peer queues a message MID-DRAG (the real 1s window)
        const during = await evaljs(`(() => {
          window.__ci.setQueue([...window.__items, { id: 'q4',  msgId: '',  preview: 'a peer just queued this',  kind: 'peer',  from: 'session C' }], ${CODEX_VERBS});
          return { rows: document.querySelectorAll('.chat-queue-item').length, after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null };
        })()`);
        ok(`the republish lands (4 rows) and the drop indicator is REPAINTED on the new rows (${JSON.stringify(during)})`, during.rows === 4 && during.after === 'q2');
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: from.x, y: row2.mid + 4, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await sleep(120);
        const sent = await ops();
        ok(`finding 2: the drop still lands WHERE IT WAS DROPPED after a mid-drag republish (${JSON.stringify(sent)})`, sent.length === 1 && sent[0].op === 'reorder' && sent[0].id === 'q1' && sent[0].extra?.afterId === 'q2');
        // …and the dragged row LEAVING the queue mid-drag sends nothing at all
        // (there is nothing left to reorder; sending would earn a 'gone').
        await evaljs('window.__ops = []; window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
        const g0 = await gripBox(0), r2 = await rowBox(1);
        await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: g0.x, y: g0.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: g0.x, y: r2.mid + 4, button: 'left',  pointerType: 'mouse' });
        await sleep(120);
        await evaljs(`window.__ci.setQueue(window.__items.slice(1), ${CODEX_VERBS});`);
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: g0.x, y: r2.mid + 4, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await sleep(120);
        ok('…and a row that LEFT the queue mid-drag sends no reorder at all', (await ops()).length === 0);
        await evaljs('window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
      }
      // ── THE MERGE'S OWN DEFECT (r2 verifier, finding 1): master's AUTO
      // COLLAPSE (2.369.60) firing MID-DRAG. Neither side has this alone —
      // master had no drag, the branch never collapsed. Crossing
      // QUEUE_COLLAPSE_AT while a pointer drag runs emitted ZERO
      // `.chat-queue-item` nodes; the live drag's repaint then hit-tested an
      // EMPTY row list, so its `let afterId = null` survived untouched — and
      // `null` is not "no answer" in this protocol, it MEANS the front of the
      // queue — and the release dispatched `reorder <id> afterId:null`. The
      // trigger is the exact scenario the collapse feature was built for (the
      // owner's 25 queued Background Work notifications).
      {
        const mk8 = `(() => {
          window.__ops = [];
          window.__items8 = Array.from({ length: 8 }, (_, i) => ({ id: 'q' + (i + 1),  msgId: 'm' + (i + 1),  preview: 'item ' + (i + 1), text: 'item ' + (i + 1), kind: 'user' }));
          window.__items9 = [...window.__items8, { id: 'q9',  msgId: '',  preview: 'a job notification',  kind: 'peer',  from: 'jobs' }];
          window.__ci._queueCollapsed = undefined;
          window.__ci.setQueue(window.__items8, ${CODEX_VERBS});
          return { rows: document.querySelectorAll('.chat-queue-item').length, collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed') };
        })()`;
        const start8 = await evaljs(mk8);
        ok(`AT the threshold the strip is still open (${JSON.stringify(start8)})`, start8.rows === 8 && start8.collapsed === false);
        // …and the feature itself still works when nothing is in flight: the
        // 9th item collapses the strip with no user action. (POSITIVE CONTROL
        // for master's 2.369.60 — the fix suppresses the auto collapse ONLY
        // while a live mode owns the rows.)
        const auto9 = await evaljs(`(() => {
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});
          const out = { rows: document.querySelectorAll('.chat-queue-item').length, collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed') };
          window.__ci._queueCollapsed = undefined;
          window.__ci.setQueue(window.__items8, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`past it, with NOTHING in flight, the 9th item still auto-collapses the strip (master's feature, unbroken): ${JSON.stringify(auto9)}`, auto9.rows === 0 && auto9.collapsed === true);

        // THE DEFECT'S SCENARIO: drag q3 past q5's midpoint, then a 9th item
        // arrives (a job notification — no user action at all).
        const dragAcross = async (mutate) => {
          await evaljs(`(() => { window.__ops = []; window.__ci._queueCollapsed = undefined; window.__ci.setQueue(window.__items8, ${CODEX_VERBS}); })()`);
          const grip = await evaljs(`(() => { const g = document.querySelectorAll('.chat-queue-grip')[2]; const r = g.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; })()`);
          const row5 = await rowBox(4);
          await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: grip.x, y: grip.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
          await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: grip.x, y: row5.mid + 3, button: 'left',  pointerType: 'mouse' });
          await sleep(120);
          const painted = await evaljs(`(() => ({ after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null, dragging: !!document.querySelector('.chat-queue-dragging') }))()`);
          const during = mutate ? await evaljs(mutate) : null;
          await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: grip.x, y: row5.mid + 3, button: 'left',  clickCount: 1, pointerType: 'mouse' });
          await sleep(120);
          const sent = await ops();
          await evaljs(`(() => { window.__ci._queueDrag = null; window.__ci._queueCollapsed = undefined; window.__ci.setQueue(window.__items8, ${CODEX_VERBS}); })()`);
          return { painted, during, sent };
        };
        const republish9 = `(() => {
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});
          return { rows: document.querySelectorAll('.chat-queue-item').length, collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null, dragAfter: (window.__ci._queueDrag ? String(window.__ci._queueDrag.afterId) : 'NO-DRAG') };
        })()`;
        const crossed = await dragAcross(republish9);
        ok(`the drag paints where it would land before the republish (${JSON.stringify(crossed.painted)})`, crossed.painted.dragging === true && crossed.painted.after === 'q5');
        ok(`finding 1: crossing QUEUE_COLLAPSE_AT mid-drag does NOT collapse the rows out from under the drag (${JSON.stringify(crossed.during)})`,
          crossed.during.rows === 9 && crossed.during.collapsed === false);
        ok('…the drop indicator is still on the row it will land behind, and the drag still holds that anchor', crossed.during.after === 'q5' && crossed.during.dragAfter === 'q5');
        ok(`…and the release sends the landing the user aimed at, not the FRONT (${JSON.stringify(crossed.sent)})`,
          crossed.sent.length === 1 && crossed.sent[0].op === 'reorder' && crossed.sent[0].id === 'q3' && crossed.sent[0].extra?.afterId === 'q5');

        // NEGATIVE CONTROL A: the identical drag whose mid-drag republish does
        // NOT cross the threshold — the value that must not depend on it.
        const notCrossed = await dragAcross(`(() => { window.__ci.setQueue([...window.__items8], ${CODEX_VERBS}); return { rows: document.querySelectorAll('.chat-queue-item').length, collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null, dragAfter: (window.__ci._queueDrag ? String(window.__ci._queueDrag.afterId) : 'NO-DRAG') }; })()`);
        ok(`negative control: an 8→8 republish mid-drag lands identically (${JSON.stringify(notCrossed.sent)})`,
          notCrossed.during.rows === 8 && notCrossed.during.collapsed === false && notCrossed.sent.length === 1 && notCrossed.sent[0].extra?.afterId === 'q5');

        // THE BELT, on the ONE collapse the guard deliberately leaves alone:
        // the user's OWN chevron. That render really is rowless, and the drag
        // must keep the last REAL answer instead of falling back to `null`.
        const explicit = await dragAcross(`(() => {
          window.__ci._queueCollapsed = true;
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});
          return { rows: document.querySelectorAll('.chat-queue-item').length, collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), after: document.querySelector('.chat-queue-drop-after')?.dataset.queueId || null, dragAfter: (window.__ci._queueDrag ? String(window.__ci._queueDrag.afterId) : 'NO-DRAG') };
        })()`);
        ok(`an EXPLICIT collapse mid-drag really does empty the rows (${JSON.stringify(explicit.during)})`, explicit.during.rows === 0 && explicit.during.collapsed === true);
        ok('…and the belt keeps the drag on its last REAL anchor instead of answering `null`', explicit.during.dragAfter === 'q5');
        ok(`…so the drop still lands where it was aimed (${JSON.stringify(explicit.sent)})`, explicit.sent.length === 1 && explicit.sent[0].extra?.afterId === 'q5');

        // NEGATIVE CONTROL B — THE DEFECT ITSELF, REPRODUCED through the real
        // `finish()`, the real landing math and the real dispatch: the ONLY
        // thing neutered is the belt (the drag's repaint is swapped for a
        // verbatim copy of the pre-fix body, which hit-tests whatever
        // `liveRows()` returns and stores the result unconditionally).
        const unbelted = await dragAcross(`(() => {
          const strip = document.querySelector('.chat-queue-strip');
          window.__ci._queueDrag.apply = () => {                 // the PRE-FIX body, verbatim
            const d = window.__ci._queueDrag; d.raf = 0;
            let afterId = null;
            const rows = [...strip.querySelectorAll('.chat-queue-item')];
            for (const row of rows) {
              if (row.dataset.queueId === d.id) continue;
              const r = row.getBoundingClientRect();
              if (d.y > r.top + r.height / 2) afterId = row.dataset.queueId;
            }
            d.afterId = afterId;
          };
          window.__ci._queueCollapsed = true;                    // …and the guard, off
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});
          return { rows: document.querySelectorAll('.chat-queue-item').length, dragAfter: (window.__ci._queueDrag ? String(window.__ci._queueDrag.afterId) : 'NO-DRAG') };
        })()`);
        ok(`negative control: with the belt neutered and the guard off, the rowless render answers \`null\` (${JSON.stringify(unbelted.during)})`, unbelted.during.rows === 0 && unbelted.during.dragAfter === 'null');
        ok(`…and THAT is a silent "move to the FRONT of the queue" — the defect, reproduced (${JSON.stringify(unbelted.sent)})`,
          unbelted.sent.length === 1 && unbelted.sent[0].op === 'reorder' && unbelted.sent[0].id === 'q3' && unbelted.sent[0].extra?.afterId === null);
      }
      // ── r2 verifier, finding 2: THE SAME AUTO COLLAPSE WHILE A QUEUED
      // MESSAGE IS OPEN FOR EDITING. It deletes the ✕ that ends the edit and
      // the row's `data-queue-editing` marker while `_editingQueueId` stays
      // set and Send silently still means "save the edit" — with no user
      // action at all (an ordinary job notification / peer message).
      {
        const opened = await evaljs(`(() => {
          window.__ops = [];
          window.__ci._queueCollapsed = undefined;
          window.__ci.setQueue(window.__items8, ${CODEX_VERBS});
          document.querySelector('textarea').value = 'a draft I was typing';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const row = document.querySelector('[data-queue-id="q2"]');
          return { editing: window.__ci._editingQueueId, cancel: !!document.querySelector('[data-queue-op="edit-cancel"]'), marker: row?.dataset.queueEditing || null, box: document.querySelector('textarea').value };
        })()`);
        ok(`an edit is open on a row of an 8-item queue (${JSON.stringify(opened)})`, opened.editing === 'q2' && opened.cancel === true && opened.marker === '1' && opened.box === 'item 2');
        const arrived = await evaljs(`(() => {
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});
          const row = document.querySelector('[data-queue-id="q2"]');
          return { collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), rows: document.querySelectorAll('.chat-queue-item').length, editing: window.__ci._editingQueueId, cancel: !!document.querySelector('[data-queue-op="edit-cancel"]'), marker: row?.dataset.queueEditing || null, hint: !!document.querySelector('.chat-queue-editing'), box: document.querySelector('textarea').value };
        })()`);
        ok(`finding 2: a 9th item arriving during an open edit does NOT collapse the mode's own controls away (${JSON.stringify(arrived)})`,
          arrived.collapsed === false && arrived.rows === 9 && arrived.marker === '1' && arrived.cancel === true && arrived.hint === true && arrived.editing === 'q2' && arrived.box === 'item 2');
        // THE ONE COLLAPSE THE GUARD LEAVES ALONE — the user's own chevron —
        // must still leave the mode finishable BY POINTER: the ✕ moves onto
        // the always-drawn hint line, and clicking it really ends the edit.
        const chevron = await evaljs(`(() => {
          document.querySelector('.chat-queue-toggle').click();
          const cancel = document.querySelector('[data-queue-op="edit-cancel"]');
          return { collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), rows: document.querySelectorAll('.chat-queue-item').length, hint: !!document.querySelector('.chat-queue-editing'), cancelInHint: !!document.querySelector('.chat-queue-editing [data-queue-op="edit-cancel"]'), cancelId: cancel?.dataset.queueId || null, editing: window.__ci._editingQueueId };
        })()`);
        ok(`the user's own chevron still collapses the strip while editing (${JSON.stringify(chevron)})`, chevron.collapsed === true && chevron.rows === 0 && chevron.editing === 'q2');
        ok('…and the ✕ that ends the edit rides the hint line, naming the row being edited', chevron.hint === true && chevron.cancelInHint === true && chevron.cancelId === 'q2');
        const ended = await evaljs(`(() => {
          document.querySelector('.chat-queue-editing [data-queue-op="edit-cancel"]').click();
          const out = { editing: window.__ci._editingQueueId, box: document.querySelector('textarea').value, ops: window.__ops.length, hint: !!document.querySelector('.chat-queue-editing') };
          window.__ci._queueCollapsed = undefined;
          document.querySelector('textarea').value = '';
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`…and it really ends the edit, restoring the borrowed draft and sending no frame (${JSON.stringify(ended)})`, ended.editing === null && ended.box === 'a draft I was typing' && ended.ops === 0 && ended.hint === false);

        // THE GUARD'S SCOPE, pinned from BOTH sides. It is deliberately
        // `_queueDrag || _editingQueueId` and NOT "anything edit-shaped": a
        // save already IN FLIGHT (`_pendingEdit` — `_send` closed the mode when
        // it dispatched) owns no control the user has to reach, it answers by
        // itself, so master's auto collapse still fires there; and when the
        // answer is the NORMAL refusal the row goes back INTO edit mode, whose
        // render re-expands the strip — so the narrow guard strands nobody,
        // while widening it would hold the strip open for up to 20 s on an
        // arrival the user never caused.
        const inFlight = await evaljs(`(() => {
          window.__ops = [];
          window.__ci._queueCollapsed = undefined;
          window.__ci.setDisconnected(false);
          window.__ci.setQueue(window.__items8, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = 'a draft I was typing';
          VS.saveDraft('chat', 'sess-verbs', 'a draft I was typing');
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          ta.value = 'item 2, rewritten';
          window.__ci._send();                                     // the MODE closes here; the save is on the wire
          const armed = { editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit, state: document.querySelector('[data-queue-id="q2"]')?.dataset.queueState || null };
          window.__ci.setQueue(window.__items9, ${CODEX_VERBS});   // …and the 9th item arrives, with no user action
          return { armed, ops: window.__ops.map((f) => f.op), collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), rows: document.querySelectorAll('.chat-queue-item').length, box: ta.value };
        })()`);
        ok(`a saved edit is IN FLIGHT and its MODE is already closed (${JSON.stringify(inFlight.armed)}, ops ${JSON.stringify(inFlight.ops)})`,
          inFlight.armed.editing === null && inFlight.armed.pending === true && inFlight.armed.state === 'pending' && inFlight.ops.join() === 'edit');
        ok(`negative control for the guard's SCOPE: there the 9th item still auto-collapses — only the collapse a LIVE mode would lose its controls to is suppressed (${JSON.stringify({ collapsed: inFlight.collapsed, rows: inFlight.rows })})`,
          inFlight.collapsed === true && inFlight.rows === 0 && inFlight.box === 'item 2, rewritten');
        const answered = await evaljs(`(() => {
          window.__ci.setQueueOpResult('q2', false, 'The agent could not be reached.');
          const row = document.querySelector('[data-queue-id="q2"]');
          const out = { collapsed: document.querySelector('.chat-queue-strip').classList.contains('chat-queue-collapsed'), rows: document.querySelectorAll('.chat-queue-item').length, editing: window.__ci._editingQueueId, cancel: !!document.querySelector('[data-queue-op="edit-cancel"]'), marker: row?.dataset.queueEditing || null, state: row?.dataset.queueState || null, box: document.querySelector('textarea').value };
          document.querySelector('[data-queue-op="edit-cancel"]')?.click();
          window.__ci._queueCollapsed = undefined;
          document.querySelector('textarea').value = '';
          VS.saveDraft('chat', 'sess-verbs', '');
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`…and the refusal that hands the rewrite back re-OPENS the mode, which re-expands the strip: nobody is stranded by the narrow guard (${JSON.stringify(answered)})`,
          answered.editing === 'q2' && answered.collapsed === false && answered.rows === 9 && answered.cancel === true && answered.marker === '1' && answered.state === 'refused' && answered.box === 'item 2, rewritten');
      }
      // A PRESS THAT DOES NOT MOVE IS NOT A DRAG (a no-op reorder still costs
      // an RPC, a republish and a pending flash).
      {
        await evaljs('window.__ops = []; window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
        const from = await gripBox(0);
        await cdp('Input.dispatchMouseEvent',  { type: 'mousePressed',  x: from.x, y: from.y, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseMoved',  x: from.x, y: from.y + 1, button: 'left',  pointerType: 'mouse' });
        await cdp('Input.dispatchMouseEvent',  { type: 'mouseReleased',  x: from.x, y: from.y + 1, button: 'left',  clickCount: 1, pointerType: 'mouse' });
        await sleep(120);
        ok('a press that never moves sends nothing', (await ops()).length === 0);
        // …and the per-drag listeners really are gone (a per-render controller
        // would have torn them down MID-drag; a leaked one moves rows later).
        const leaked = await evaljs(`(() => { const before = window.__ops.length; document.dispatchEvent(new PointerEvent('pointermove',  { clientY: 9999 })); return window.__ops.length - before; })()`);
        ok('and no listener survives the release', leaked === 0);
      }
      // KEYBOARD: Alt+Down on a focused row is the same relative frame.
      {
        await evaljs('window.__ops = []; window.__ci.setQueue(window.__items, ' + CODEX_VERBS + ');');
        const moved = await evaljs(`(() => {
          const row = document.querySelectorAll('.chat-queue-item')[0];
          row.focus();
          row.dispatchEvent(new KeyboardEvent('keydown',  { key: 'ArrowDown',  altKey: true, bubbles: true }));
          return window.__ops;
        })()`);
        ok(`Alt+Down on a focused row sends the SAME relative frame as the drag (${JSON.stringify(moved)})`, moved.length === 1 && moved[0].op === 'reorder' && moved[0].id === 'q1' && moved[0].extra?.afterId === 'q2');
        const up = await evaljs(`(() => {
          window.__ops = [];
          const row = document.querySelectorAll('.chat-queue-item')[1];
          row.focus();
          row.dispatchEvent(new KeyboardEvent('keydown',  { key: 'ArrowUp',  altKey: true, bubbles: true }));
          return window.__ops;
        })()`);
        ok(`Alt+Up moves the second row to the FRONT (${JSON.stringify(up)})`, up.length === 1 && up[0].id === 'q2' && up[0].extra?.afterId === null);
        const edge = await evaljs(`(() => {
          window.__ops = [];
          const row = document.querySelectorAll('.chat-queue-item')[0];
          row.focus();
          row.dispatchEvent(new KeyboardEvent('keydown',  { key: 'ArrowUp',  altKey: true, bubbles: true }));
          return window.__ops;
        })()`);
        ok('and the first row cannot move above itself', edge.length === 0);
      }
      // EDIT: open → the FULL text lands in the textarea → send saves it.
      {
        const opened = await evaljs(`(() => {
          window.__ops = [];
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          document.querySelector('.chat-input-area textarea, textarea').value = 'a draft I was typing';
          const wasState = document.querySelector('[data-queue-id="q2"]')?.dataset.queueState || null;
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const ta = document.querySelector('textarea');
          const row = document.querySelector('[data-queue-id="q2"]');
          return { text: ta.value, ops: window.__ops.length, wasState, state: row?.dataset.queueState || null, mark: row?.dataset.queueEditing || null, cancel: !!document.querySelector('[data-queue-op="edit-cancel"][data-queue-id="q2"]'), hint: !!document.querySelector('.chat-queue-editing') };
        })()`);
        ok(`the edit control OPENS the queued text (no frame yet — editing is a local mode): ${JSON.stringify(opened)}`, opened.text === 'second' && opened.ops === 0);
        // …and edit mode is its OWN mark (round-4): opening an editor is not an
        // op, so the marker/cancel/hint appear WITHOUT the row's op state
        // moving at all — here it still carries the mark the reorder above
        // left on it, and the two coexist.
        ok('the row says it is being edited, and the strip says how to finish', opened.mark === '1' && opened.cancel === true && opened.hint === true);
        ok(`…and opening it left the row's OP state exactly as it was (${JSON.stringify({ was: opened.wasState, now: opened.state })})`, opened.state === opened.wasState);
        const saved = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'second, rewritten';
          window.__ci._send();
          return { ops: window.__ops, text: ta.value, state: document.querySelector('[data-queue-id="q2"]')?.dataset.queueState };
        })()`);
        ok(`sending SAVES the edit as an edit frame, never as a new message (${JSON.stringify(saved.ops)})`, saved.ops.length === 1 && saved.ops[0].op === 'edit' && saved.ops[0].id === 'q2' && saved.ops[0].extra?.text === 'second, rewritten');
        // ROUND-2 MAJOR (finding 1): the rewrite used to be thrown away HERE —
        // the draft was restored before the frame was even sent, and nothing
        // held the typed text when the answer came back ok:false. It now stays
        // in the box (and in `_pendingEdit`) until the result proves it landed.
        ok(`the typed rewrite STAYS in the box while the save is unanswered (${JSON.stringify(saved.text)})`, saved.text === 'second, rewritten');
        ok('the row shows the save is in flight', saved.state === 'pending');
        const okd = await evaljs(`(() => {
          window.__ci.setQueueOpResult('q2',  true, '');
          return { text: document.querySelector('textarea').value, state: document.querySelector('[data-queue-id="q2"]')?.dataset.queueState || null, pending: !!window.__ci._pendingEdit };
        })()`);
        ok(`…and ONLY the ok result puts the borrowed draft back (${JSON.stringify(okd)})`, okd.text === 'a draft I was typing' && okd.state === null && okd.pending === false);
        // A REFUSAL WHOSE ROW IS STILL QUEUED: the rewrite is handed back INTO
        // edit mode (Send retries, Esc restores the draft), with the reason on
        // the row — nothing the user typed is spent on the refusal.
        const refusedLive = await evaljs(`(() => {
          window.__ops = [];
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'first, rewritten';
          window.__ci._send();
          window.__ci.setQueueOpResult('q1',  false, 'The agent could not be reached.');
          const row = document.querySelector('[data-queue-id="q1"]');
          return { text: ta.value, state: row?.dataset.queueState, mark: row?.dataset.queueEditing || null, title: row?.getAttribute('title'), editing: window.__ci._editingQueueId };
        })()`);
        ok(`A REFUSED EDIT KEEPS THE REWRITE (${JSON.stringify(refusedLive)})`, refusedLive.text === 'first, rewritten');
        ok('…and, the row still being queued, puts the user back in edit mode with the reason on it', refusedLive.mark === '1' && refusedLive.state === 'refused' && refusedLive.editing === 'q1' && verdictOf(/could not be reached/.test(refusedLive.title || '')));
        await evaljs(`(() => { document.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',  { key: 'Escape',  bubbles: true })); })()`);
        // …and THE NORMAL RACE: the item ran while you were typing, so the row
        // is GONE. The republish is the answer, the text becomes the draft, and
        // a toast says where it went (finding your own words in the input with
        // no explanation is the silent failure wearing a full textarea).
        const refusedGone = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'second, rewritten again';
          window.__ci._send();
          window.__ci.setQueue([window.__items[0], window.__items[2]], ${CODEX_VERBS});
          return { text: ta.value, pending: !!window.__ci._pendingEdit, toast: document.getElementById('global-toasts')?.textContent || '' };
        })()`);
        // lane stop-refills-composer: the pre-edit draft is no longer thrown away for the rewrite — it stays BELOW it
        ok(`…and a rewrite whose ROW LEFT THE QUEUE survives too — first, with the pre-edit draft kept below it (${JSON.stringify(refusedGone.text)})`, refusedGone.text === 'second, rewritten again\n\na draft I was typing' && refusedGone.pending === false);
        ok(`…with a toast saying where the text went (${JSON.stringify(refusedGone.toast.slice(0, 90))})`, verdictOf(/kept in the input/.test(refusedGone.toast)));
        await evaljs(`(() => { document.querySelector('textarea').value = 'a draft I was typing'; window.__ci.setQueue(window.__items, ${CODEX_VERBS}); })()`);
        // …and a refusal ends the pending state ON THE ROW, with the reason.
        // A BATCH verb marks EVERY row pending; its id-less result must end
        // that — a strip left spinning is the failure the state exists to show.
        const batch = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          document.querySelector('[data-queue-op="run-all"]').click();
          const during = [...document.querySelectorAll('.chat-queue-item')].map((r) => r.dataset.queueState || null);
          window.__ci.setQueueOpResult('',  false, 'A turn is already running.');
          const after = [...document.querySelectorAll('.chat-queue-item')].map((r) => r.dataset.queueState || null);
          return { during, after, op: window.__ops.slice(-1)[0] };
        })()`);
        ok(`"Run all now" marks every row pending and sends the id-less verb (${JSON.stringify(batch.op)})`,  gateOf(batch.during.every((x) => x === 'pending')) && batch.op.op === 'run-all' && batch.op.id === null, batch);
        ok('…and its result — which names no item — ends the pending state of ALL of them',  verdictOf(batch.after.every((x) => x === null)), batch.after);
        const refused = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          window.__ci.setQueueOpResult('q2',  false, 'That message was sent by another agent.');
          const row = document.querySelector('[data-queue-id="q2"]');
          return { state: row?.dataset.queueState, title: row?.getAttribute('title') };
        })()`);
        ok(`a refusal marks the row and KEEPS the reason on it (${JSON.stringify(refused)})`, refused.state === 'refused' && verdictOf(/another agent/.test(refused.title || '')));
        // Esc puts everything back.
        const escaped = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = 'my draft';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const during = ta.value;
          ta.dispatchEvent(new KeyboardEvent('keydown',  { key: 'Escape',  bubbles: true }));
          return { during, after: ta.value, state: document.querySelector('[data-queue-id="q1"]')?.dataset.queueState || null };
        })()`);
        ok(`Esc cancels the edit and restores the draft (${JSON.stringify(escaped)})`, escaped.during === 'first' && escaped.after === 'my draft' && escaped.state === null);
      }
      // ── ROUND-2 VERIFIER, finding 3 (client half): the row is marked pending
      // BEFORE the frame is dispatched, and two live paths send NOTHING — the
      // view's liveness choke point (disconnected / read-only) and a ws-layer
      // refusal. Neither produces a result, and the republish does not clear a
      // row that never left the queue, so one click left a spinner forever.
      {
        const undone = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const prev = window.__ci._onQueueOp;
          window.__ci._onQueueOp = () => false;      // _sendQueueOp refused: nothing went out
          document.querySelector('[data-queue-op="run-now"][data-queue-id="q1"]').click();
          const after = document.querySelector('[data-queue-id="q1"]')?.dataset.queueState || null;
          window.__ci._onQueueOp = prev;
          document.querySelector('[data-queue-op="run-now"][data-queue-id="q1"]').click();
          const sentToo = document.querySelector('[data-queue-id="q1"]')?.dataset.queueState || null;
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return { after, sentToo };
        })()`);
        ok(`finding 3: a dispatch that sends NOTHING undoes its own pending mark (${JSON.stringify(undone)})`, undone.after === null);
        ok('…and the positive control still marks the row (the state only lies when nothing was sent)', undone.sentToo === 'pending');
        const batchUndone = await evaljs(`(() => {
          const prev = window.__ci._onQueueOp;
          window.__ci._onQueueOp = () => false;
          document.querySelector('[data-queue-op="run-all"]').click();
          const states = [...document.querySelectorAll('.chat-queue-item')].map((r) => r.dataset.queueState || null);
          window.__ci._onQueueOp = prev;
          return states;
        })()`);
        ok(`…including the batch verb, which marked EVERY row (${JSON.stringify(batchUndone)})`, verdictOf(batchUndone.every((x) => x === null)));
        const editUndone = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          document.querySelector('textarea').value = 'a draft I was typing';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'never left the client';
          const prev = window.__ci._onQueueOp;
          window.__ci._onQueueOp = () => false;
          window.__ci._send();
          window.__ci._onQueueOp = prev;
          const out = { text: ta.value, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit, state: document.querySelector('[data-queue-id="q1"]')?.dataset.queueState || null, mark: !!document.querySelector('[data-queue-id="q1"][data-queue-editing]') };
          ta.dispatchEvent(new KeyboardEvent('keydown',  { key: 'Escape',  bubbles: true }));
          return out;
        })()`);
        ok(`…and an edit that never left the client puts the user straight back in edit mode with the text (${JSON.stringify(editUndone)})`, editUndone.text === 'never left the client' && editUndone.editing === 'q1' && editUndone.pending === false && editUndone.state === null && editUndone.mark === true);
      }
      // ── ROUND-2 VERIFIER, finding 5: EDIT MODE BORROWS THE TEXTAREA, NOT THE
      // DRAFT CHANNEL. Typing a rewrite used to persist the QUEUED MESSAGE as
      // this session's draft (and sync it to every other client), while this
      // box went back to showing the real draft; the reverse bit too — an
      // incoming draft sync overwrote the rewrite mid-edit.
      // SCOPE (lane stop-refills-composer): this is about the COMPOSER's own
      // autosave of the edit box. A Stop while a row is being edited DOES put
      // that row's ORIGINAL queued text into the draft — the server's put-back,
      // by design (owner 2026-10-24) — and the abandon path keeps the rewrite
      // above it (the ⑪ put-back leg below drives both).
      {
        const drafts = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = 'my real draft';
          ta.dispatchEvent(new Event('input',  { bubbles: true }));
          const normal = window.__ci._draftTimer !== null;              // the ordinary path DOES save
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          ta.value = 'first, being rewritten';
          ta.dispatchEvent(new Event('input',  { bubbles: true }));
          const whileEditing = window.__ci._draftTimer;                 // …and edit mode does NOT
          // an incoming draft sync from ANOTHER client must not touch the rewrite
          window.__ci._draftSyncHandler('a draft from another client');
          const kept = ta.value, stashed = window.__ci._editDraftBefore;
          ta.dispatchEvent(new KeyboardEvent('keydown',  { key: 'Escape',  bubbles: true }));
          return { normal, whileEditing, kept, stashed, afterEsc: ta.value };
        })()`);
        ok(`finding 5: the debounced draft save is armed normally and SKIPPED while editing a queued message (${JSON.stringify({ normal: drafts.normal, whileEditing: drafts.whileEditing })})`, drafts.normal === true && drafts.whileEditing === null);
        // …and the OTHER door into the same leak: a debounce armed by the last
        // keystroke BEFORE the pencil was clicked would fire ~300ms later and
        // read the textarea after the queued message landed in it.
        const armedBefore = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = 'still typing my draft';
          ta.dispatchEvent(new Event('input',  { bubbles: true }));   // 300ms autosave armed
          const armed = window.__ci._draftTimer !== null;
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const out = { armed, afterOpen: window.__ci._draftTimer, stashed: window.__ci._editDraftBefore, box: ta.value };
          ta.dispatchEvent(new KeyboardEvent('keydown',  { key: 'Escape',  bubbles: true }));
          return out;
        })()`);
        ok(`…and opening the editor DISARMS the autosave the last keystroke armed (${JSON.stringify(armedBefore)})`, armedBefore.armed === true && armedBefore.afterOpen === null && armedBefore.stashed === 'still typing my draft' && armedBefore.box === 'first');
        ok(`…and another client's draft sync lands on the STASHED draft, never on the rewrite (${JSON.stringify(drafts)})`, drafts.kept === 'first, being rewritten' && drafts.stashed === 'a draft from another client' && drafts.afterEsc === 'a draft from another client');
      }
      // ── ROUND-3 VERIFIER, finding 1: THE GUARD COMPARED THE WRONG STRING.
      // `_send` trims before it dispatches, and `_pendingEdit` stored only the
      // TRIMMED payload, while _resolvePendingEdit compared it against the RAW
      // textarea. Any rewrite ending in a space or a newline — i.e. every
      // multi-line one — therefore took the "the user typed something else"
      // early return on EVERY outcome, silently disarming the round-2 MAJOR
      // fix and resurrecting the round-1 spinner. The pending state now
      // carries `raw` (what is in the BOX) and only that may be compared.
      {
        const setup = (draft) => `(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          window.__ci._pendingSend = null;
          window.__ci.setDisconnected(false);
          document.getElementById('global-toasts')?.replaceChildren();
          window.__ops = []; window.__sent = [];
          const ta = document.querySelector('textarea');
          ta.value = ${JSON.stringify(String(draft))};
          VS.saveDraft('chat', 'sess-verbs', ${JSON.stringify(String(draft))});
          return true;
        })()`;
        const rowState = (id) => `(document.querySelector('[data-queue-id="` + id + `"]')?.dataset.queueState || null)`;

        // (a) THE OK OUTCOME. The measured consequence of the bail-out was not
        // just "the draft did not come back": the rewrite stayed in the box, so
        // the NEXT Send posted the queued message a second time as a new chat
        // message, and the real draft was gone forever.
        await evaljs(setup('my real draft'));
        const okNl = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'line one\\nline two\\n';
          window.__ci._send();
          const frame = window.__ops[0];
          window.__ci.setQueueOpResult('q1', true, '');
          const afterOk = { box: ta.value, pending: !!window.__ci._pendingEdit, state: ` + rowState('q1') + ` };
          window.__ci._send();                       // the very next Send
          return { frame, afterOk, sent: window.__sent.map((f) => f.text), draft: VS.loadDraft('chat', 'sess-verbs') };
        })()`);
        ok(`a multi-line rewrite still goes on the wire TRIMMED (the payload was never the bug): ${JSON.stringify(okNl.frame)}`, okNl.frame?.op === 'edit' && okNl.frame?.extra?.text === 'line one\nline two');
        ok(`finding 1(a): the ok result puts the pre-edit draft back even when the rewrite ended in a newline (${JSON.stringify(okNl.afterOk)})`, okNl.afterOk.box === 'my real draft' && okNl.afterOk.pending === false && okNl.afterOk.state === null);
        ok(`…so the queued message is NOT posted a second time as a new chat message (${JSON.stringify(okNl.sent)})`, okNl.sent.length === 1 && okNl.sent[0] === 'my real draft');

        // (b) REFUSED, ROW STILL QUEUED ⇒ straight back into edit mode.
        await evaljs(setup('my real draft'));
        const refusedWs = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'rewrite trailing space ';
          window.__ci._send();
          window.__ci.setQueueOpResult('q1', false, 'The agent could not be reached.');
          const out = { box: ta.value, editing: window.__ci._editingQueueId, state: ` + rowState('q1') + `, title: document.querySelector('[data-queue-id="q1"]')?.getAttribute('title') || '', mark: !!document.querySelector('[data-queue-id="q1"][data-queue-editing]'), hint: !!document.querySelector('.chat-queue-editing') };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          return out;
        })()`);
        ok(`finding 1(b): a refusal of a rewrite ending in a SPACE still hands it back into edit mode (${JSON.stringify(refusedWs)})`, refusedWs.box === 'rewrite trailing space ' && refusedWs.editing === 'q1' && verdictOf(/could not be reached/.test(refusedWs.title)));
        ok(`…and the row shows BOTH facts — the refusal AND that the edit is open again (round-4) (${JSON.stringify({ state: refusedWs.state, mark: refusedWs.mark, hint: refusedWs.hint })})`, refusedWs.state === 'refused' && refusedWs.mark === true && refusedWs.hint === true);

        // (c) THE ROW IS GONE ⇒ draft + toast. Without the fix the rewrite
        // lived only in a volatile textarea: closing the window lost it.
        await evaljs(setup('my real draft'));
        const goneWs = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'gone-row rewrite\\n';
          window.__ci._send();
          window.__ci.setQueue([window.__items[0], window.__items[2]], ${CODEX_VERBS});
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '', pending: !!window.__ci._pendingEdit };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`finding 1(c): a rewrite ending in a newline whose ROW LEFT THE QUEUE is persisted as the draft, not just left in a volatile box (${JSON.stringify(goneWs)})`, goneWs.box === 'gone-row rewrite\n\n\nmy real draft' && goneWs.draft === goneWs.box && gateOf(/kept in the input/.test(goneWs.toast)) && goneWs.pending === false); // lane stop-refills-composer: the rewrite (its newline intact) first, the pre-edit draft below it

        // (d) THE SPINNER. The socket-death and 20s paths write no row state
        // at all, so a bail-out left the row 'pending' with no result ever
        // coming — the round-1 finding-3 lie, resurrected by the skew.
        await evaljs(setup('my real draft'));
        const deadSock = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'disconnected rewrite\\n';
          window.__ci._send();
          const during = ` + rowState('q1') + `;
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          window.__ci.setDisconnected(false);
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});     // the reconnect republish
          const out = { during, after: ` + rowState('q1') + `, box: ta.value, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          return out;
        })()`);
        ok(`finding 1(d): a dead socket ENDS the row's pending state for a whitespace-carrying rewrite too — no exit from _resolvePendingEdit may leave a spinner (${JSON.stringify(deadSock)})`, deadSock.during === 'pending' && deadSock.after !== 'pending' && deadSock.pending === false && deadSock.box === 'disconnected rewrite\n' && deadSock.editing === 'q1');

        // NEGATIVE CONTROL for (a)–(d): the guard is not simply gone. A user
        // who really did type something ELSE keeps their words — and the row
        // still stops spinning.
        await evaljs(setup('my real draft'));
        const changedMind = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'rewrite\\n';
          window.__ci._send();
          ta.value = 'I changed my mind entirely';        // the user typed something ELSE
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          window.__ci.setDisconnected(false);
          const out = { box: ta.value, state: ` + rowState('q1') + `, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: text the user typed AFTER the send is never overwritten by either outcome (${JSON.stringify(changedMind)})`, changedMind.box === 'I changed my mind entirely' && changedMind.editing === null && changedMind.pending === false);
        ok('…and that bail-out ALSO ends the row state (the guard may protect the text, never the spinner)', changedMind.state !== 'pending', changedMind);

        // ── ROUND-3 VERIFIER, finding 2: THE SAME RACE, BEFORE SEND. The row
        // being edited leaving the queue while the user is still TYPING went
        // through `_cancelQueueEdit({silent:true})`, which overwrites the
        // textarea with the pre-edit draft — no save, no toast, the words are
        // simply gone. This window (seconds of typing) is far larger than the
        // post-Send one finding 1 covers.
        await evaljs(setup('my real draft'));
        const typingLost = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'ten seconds of typing that must not vanish';    // NOT sent
          window.__ci.setQueue([window.__items[1], window.__items[2]], ${CODEX_VERBS});
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '', editing: window.__ci._editingQueueId };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`finding 2: a republish that DRAINS the row being edited keeps the in-progress rewrite (${JSON.stringify(typingLost.box)})`, typingLost.box === 'ten seconds of typing that must not vanish\n\nmy real draft' && typingLost.editing === null); // lane stop-refills-composer: + the pre-edit draft below it
        ok(`…persists it as the draft and says where it went (${JSON.stringify({ draft: typingLost.draft, toast: typingLost.toast.slice(0, 80) })})`, typingLost.draft === typingLost.box && verdictOf(/kept in the input/.test(typingLost.toast)));

        // NEGATIVE CONTROL 1: an UNTOUCHED editor is not a rewrite — the row
        // vanishing there restores the pre-edit draft silently, exactly as
        // before (a toast for every drained queue would be noise).
        await evaljs(setup('my real draft'));
        const untouched = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const opened = document.querySelector('textarea').value;
          window.__ci.setQueue([window.__items[1], window.__items[2]], ${CODEX_VERBS});
          const out = { opened, box: document.querySelector('textarea').value, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: an untouched editor whose row is drained restores the pre-edit draft, silently (${JSON.stringify(untouched)})`, untouched.opened === 'first' && untouched.box === 'my real draft' && untouched.draft === 'my real draft' && untouched.toast === '');

        // NEGATIVE CONTROL 2: a republish that KEEPS the edited row must not
        // touch the edit at all (peer messages republish constantly).
        await evaljs(setup('my real draft'));
        const kept = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'still rewriting';
          window.__ci.setQueue([window.__items[0], window.__items[2], { id: 'q9', msgId: '', preview: 'a peer just queued this', kind: 'peer', from: 'session C' }], ${CODEX_VERBS});
          const out = { box: ta.value, editing: window.__ci._editingQueueId, toast: document.getElementById('global-toasts')?.textContent || '' };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: a republish that keeps the edited row changes nothing (${JSON.stringify(kept)})`, kept.box === 'still rewriting' && kept.editing === 'q1' && kept.toast === '');

        // NEGATIVE CONTROL 3: the USER abandoning the edit (Esc) is still the
        // plain restore — the fix must not turn every cancel into a toast.
        await evaljs(setup('my real draft'));
        const escRewrite = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite the user themself abandons';
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          return { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
        })()`);
        ok(`negative control: Esc still restores the draft over a rewrite, with no toast (${JSON.stringify(escRewrite)})`, escRewrite.box === 'my real draft' && escRewrite.draft === 'my real draft' && escRewrite.toast === '');

        // ── THE SAME CLASS, TWO PATHS THE TWO FINDINGS LEFT OPEN. Both are
        // "typed words exist ONLY in a textarea": law ② switches the debounced
        // autosave OFF for the whole edit, so the "your draft is already saved"
        // that covers ordinary typing does not hold here.
        // (i) THE BAIL-OUT ITSELF. The guard that protects text the user typed
        // AFTER the send returns without persisting it — the store still holds
        // the pre-edit draft, so that text died with the window.
        await evaljs(setup('my real draft'));
        const bailDraft = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'rewrite\\n';
          window.__ci._send();
          ta.value = 'the words I typed while it was saving';
          window.__ci.setQueueOpResult('q1', true, '');
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), pending: !!window.__ci._pendingEdit };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`the bail-out PERSISTS the text it protects — the edit is over, so the draft channel belongs to the box again (${JSON.stringify(bailDraft)})`, bailDraft.box === 'the words I typed while it was saving' && bailDraft.draft === 'the words I typed while it was saving' && bailDraft.pending === false);

        // NEGATIVE CONTROL: the ordinary ok outcome must NOT push the rewrite
        // into the draft store — the pre-edit draft is what comes back, in the
        // box AND in the store (law ②: edit mode borrows the textarea only).
        await evaljs(setup('my real draft'));
        const okDraft = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'first, rewritten once more\\n';
          window.__ci._send();
          window.__ci.setQueueOpResult('q1', true, '');
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs') };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: a save that LANDED leaves the pre-edit draft in the store, never the rewrite (${JSON.stringify(okDraft)})`, okDraft.box === 'my real draft' && okDraft.draft === 'my real draft');

        // (ii) THE VIEW TORN DOWN MID-EDIT (window closed, tab swapped, view
        // replaced). Its own ChatInput on its own session id, so disposing it
        // cannot disturb the rest of this suite.
        const disposeCase = await evaljs(`(() => {
          const mk = (sid) => {
            const ci = new VS.ChatInput({ send(){} }, sid, { onSend(){}, onInterrupt(){}, onQueueOp: () => true });
            document.body.appendChild(ci.element);
            ci.setQueue([{ id: 'd1', msgId: 'md1', preview: 'queued', text: 'the queued message', kind: 'user' }], ${CODEX_VERBS});
            const ta = ci.element.querySelector('textarea');
            ta.value = 'the draft I had';
            VS.saveDraft('chat', sid, 'the draft I had');
            return { ci, ta };
          };
          const out = {};
          // typed, never sent ⇒ the words are kept
          { const { ci, ta } = mk('sess-dispose-a');
            ci.element.querySelector('[data-queue-op="edit"][data-queue-id="d1"]').click();
            ta.value = 'a rewrite the closing window must not eat';
            ci.dispose(); ci.element.remove();
            out.typed = VS.loadDraft('chat', 'sess-dispose-a'); }
          // NEGATIVE CONTROL 1: an untouched editor is not a rewrite
          { const { ci } = mk('sess-dispose-b');
            ci.element.querySelector('[data-queue-op="edit"][data-queue-id="d1"]').click();
            ci.dispose(); ci.element.remove();
            out.untouched = VS.loadDraft('chat', 'sess-dispose-b'); }
          // NEGATIVE CONTROL 2: the frame is already OUT and the box still holds
          // exactly it ⇒ the text is on its way into the queued message;
          // stashing a copy would leave the user their own queue item as a draft.
          { const { ci, ta } = mk('sess-dispose-c');
            ci.element.querySelector('[data-queue-op="edit"][data-queue-id="d1"]').click();
            ta.value = 'a rewrite already on the wire';
            ci._send();
            out.sentPending = !!ci._pendingEdit;
            ci.dispose(); ci.element.remove();
            out.sent = VS.loadDraft('chat', 'sess-dispose-c'); }
          // ── ROUND-4 VERIFIER, finding 2: THE IN-FLIGHT WINDOW IS THE SAME
          // UNPROTECTED WINDOW. The input listener disarms the autosave for
          // _editingQueueId OR _pendingEdit, so keystrokes typed AFTER Send —
          // for as long as the result takes, up to the 20s fallback — also
          // live only in the textarea; dispose looked at _editingQueueId
          // alone and let them die with the window.
          { const { ci, ta } = mk('sess-dispose-d');
            ci.element.querySelector('[data-queue-op="edit"][data-queue-id="d1"]').click();
            ta.value = 'a rewrite already on the wire';
            ci._send();
            ta.value = 'and the words I kept typing while it saved';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            out.armedWhilePending = ci._draftTimer;      // the premise: still disarmed
            ci.dispose(); ci.element.remove();
            out.inFlight = VS.loadDraft('chat', 'sess-dispose-d'); }
          // NEGATIVE CONTROL (instance-level neuter): the PRE-FIX rule —
          // "stash only while _editingQueueId is set" — loses exactly that text.
          { const { ci, ta } = mk('sess-dispose-e');
            ci.element.querySelector('[data-queue-op="edit"][data-queue-id="d1"]').click();
            ta.value = 'a rewrite already on the wire';
            ci._send();
            ta.value = 'and the words I kept typing while it saved';
            ci._unstashedEditText = function () {
              if (this._editingQueueId && this._textarea) {
                const typed = this._textarea.value;
                if (typed.trim() && typed !== this._editOriginalText) return typed;
              }
              return null;
            };
            ci.dispose(); ci.element.remove();
            out.neuteredInFlight = VS.loadDraft('chat', 'sess-dispose-e'); }
          return out;
        })()`);
        ok(`a view torn down mid-edit keeps the UNSENT rewrite (edit mode holds the autosave off, so nothing else would have) (${JSON.stringify(disposeCase.typed)})`, disposeCase.typed === 'a rewrite the closing window must not eat');
        ok(`negative control: an untouched editor leaves the real draft in the store (${JSON.stringify(disposeCase.untouched)})`, disposeCase.untouched === 'the draft I had');
        ok(`negative control: a rewrite already ON THE WIRE is not stashed as the draft (${JSON.stringify({ pending: disposeCase.sentPending, draft: disposeCase.sent })})`, disposeCase.sentPending === true && disposeCase.sent === 'the draft I had');
        ok(`finding 2 (premise): the debounced autosave stays DISARMED while a save is in flight, so those keystrokes are nowhere but the box (${JSON.stringify(disposeCase.armedWhilePending)})`, disposeCase.armedWhilePending === null);
        ok(`finding 2: a view torn down DURING the in-flight window keeps what the box holds beyond the sent payload (${JSON.stringify(disposeCase.inFlight)})`, disposeCase.inFlight === 'and the words I kept typing while it saved');
        ok(`negative control: the PRE-FIX dispose rule ("only while _editingQueueId is set") loses exactly that text (${JSON.stringify(disposeCase.neuteredInFlight)})`, disposeCase.neuteredInFlight === 'the draft I had');

        // ── ROUND-4 VERIFIER, finding 1: THE EDITING INDICATOR LIVED IN THE
        // TRANSIENT OP STATE. The edit→cancel control, the row's marker and
        // the "send to save, Esc to cancel" hint were all derived from
        // `_queueRowState`, which every dispatch and every result overwrites:
        // a BATCH verb marks EVERY row pending (including the one being
        // edited) and a refusal on that row marks it refused, so the only
        // on-screen sign that the textarea holds a queued message vanished
        // while the rewrite was still in it — and the pencil came back over a
        // live edit. Edit mode is now `_editingQueueId`, rendered
        // independently; a row shows BOTH facts.
        const editMarks = `({
          marker: !!document.querySelector('[data-queue-id="q1"][data-queue-editing]'),
          cancel: !!document.querySelector('[data-queue-op="edit-cancel"][data-queue-id="q1"]'),
          pencil: !!document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]'),
          hint: !!document.querySelector('.chat-queue-editing'),
          state: document.querySelector('[data-queue-id="q1"]')?.dataset.queueState || null,
        })`;
        await evaljs(setup('my real draft'));
        const marks = await evaljs(`(() => {
          const snap = () => (${editMarks});
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite that must stay visible as an edit';
          const opened = snap();
          window.__ci.setQueueOpResult('q2', false, 'That message is not yours to rewrite.');
          const otherRefused = snap();
          const otherMarked = document.querySelector('[data-queue-id="q2"]')?.dataset.queueState || null;
          document.querySelector('[data-queue-op="run-all"]').click();      // marks EVERY row
          const batch = snap();
          window.__ci.setQueueOpResult('', false, 'A turn is already running.');
          const batchDone = snap();
          window.__ci.setQueueOpResult('q1', false, 'A turn is already running.');
          const ownRefused = snap();
          const out = { opened, otherRefused, otherMarked, batch, batchDone, ownRefused, box: ta.value, editing: window.__ci._editingQueueId };
          document.querySelector('[data-queue-op="edit-cancel"][data-queue-id="q1"]').click();
          out.afterCancel = { box: ta.value, editing: window.__ci._editingQueueId, marker: !!document.querySelector('[data-queue-editing]'), hint: !!document.querySelector('.chat-queue-editing') };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        const shows = (m) => m && m.marker === true && m.cancel === true && m.pencil === false && m.hint === true;
        ok(`finding 1: a refusal on ANOTHER row leaves the editing marker, the cancel control and the hint alone (${JSON.stringify(marks.otherRefused)})`, gateOf(shows(marks.otherRefused)) && marks.otherRefused.state === null && marks.otherMarked === 'refused');
        ok(`…a BATCH verb marks every row pending WITHOUT erasing the edit — the row carries both (${JSON.stringify(marks.batch)})`, gateOf(shows(marks.batch)) && marks.batch.state === 'pending');
        ok(`…and so does its result, and a refusal on the EDITED row itself (${JSON.stringify({ batchDone: marks.batchDone, ownRefused: marks.ownRefused })})`, gateOf(shows(marks.batchDone)) && marks.batchDone.state === null && gateOf(shows(marks.ownRefused)) && marks.ownRefused.state === 'refused');
        ok(`…with the rewrite untouched in the box the whole way through (${JSON.stringify({ box: marks.box, editing: marks.editing })})`, marks.box === 'a rewrite that must stay visible as an edit' && marks.editing === 'q1');
        ok(`…and the control the user CAN see still ends the edit (${JSON.stringify(marks.afterCancel)})`, marks.afterCancel.box === 'my real draft' && marks.afterCancel.editing === null && marks.afterCancel.marker === false && marks.afterCancel.hint === false);

        // NEGATIVE CONTROL (instance-level neuter): put the PRE-FIX derivation
        // back — edit mode readable only out of the op state — and the same
        // sequence reproduces the defect, including its damage: the pencil
        // returns and one click replaces the rewrite with the queued message.
        await evaljs(setup('my real draft'));
        const neutered = await evaljs(`(() => {
          const snap = () => (${editMarks});
          const orig = VS.ChatInput.queueStripHtml;
          VS.ChatInput.queueStripHtml = (items, caps, rowState) => {
            let derived = null;
            if (rowState && typeof rowState.forEach === 'function') rowState.forEach((v, k) => { if (v?.state === 'editing') derived = k; });
            return orig(items, caps, rowState, derived);
          };
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          window.__ci._queueRowState.set('q1', { state: 'editing', title: '' });   // what _beginQueueEdit used to write
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite that must stay visible as an edit';
          window.__ci._renderQueue();
          const opened = snap();
          document.querySelector('[data-queue-op="run-all"]').click();
          const batch = snap();
          if (batch.pencil) document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const damage = ta.value;
          VS.ChatInput.queueStripHtml = orig;
          window.__ci._queueRowState.clear();
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return { opened, batch, damage };
        })()`);
        ok(`negative control: the pre-fix derivation renders the same marker while nothing has touched the row (${JSON.stringify(neutered.opened)})`, verdictOf(shows(neutered.opened)));
        ok(`…and LOSES it the moment a batch verb marks the row — the defect, reproduced (${JSON.stringify(neutered.batch)})`, neutered.batch.marker === false && neutered.batch.hint === false && neutered.batch.cancel === false && neutered.batch.pencil === true);
        ok(`…and the pencil it brings back replaces the live rewrite with the queued message (${JSON.stringify(neutered.damage)})`, neutered.damage === 'first');

        // ── ROUND-4 VERIFIER, finding 3: OPENING A SECOND ROW'S EDITOR. The
        // guard called `_cancelQueueEdit({silent:true})`, which restores the
        // pre-edit draft OVER the textarea — the same unrecoverable loss as
        // finding 2 of round 3, through a control the user clicks on purpose.
        await evaljs(setup('my real draft'));
        const switched = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite of the FIRST row';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const after = { box: ta.value, editing: window.__ci._editingQueueId, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '', marker: document.querySelector('[data-queue-editing]')?.dataset.queueId || null };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const afterEsc = ta.value;
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return { after, afterEsc };
        })()`);
        ok(`finding 3: switching to another row's editor opens it (${JSON.stringify({ box: switched.after.box, editing: switched.after.editing, marker: switched.after.marker })})`, switched.after.box === 'second' && switched.after.editing === 'q2' && switched.after.marker === 'q2');
        ok(`…and the abandoned rewrite is kept as the draft, out loud (${JSON.stringify({ draft: switched.after.draft, toast: switched.after.toast.slice(0, 80) })})`, switched.after.draft === 'the rewrite of the FIRST row' && verdictOf(/kept as this session/.test(switched.after.toast)));
        ok(`…so cancelling the new edit hands it straight back (${JSON.stringify(switched.afterEsc)})`, switched.afterEsc === 'the rewrite of the FIRST row');

        // NEGATIVE CONTROL 1: an UNTOUCHED editor is not a rewrite — switching
        // rows there is the plain silent restore it always was.
        await evaljs(setup('my real draft'));
        const switchClean = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const ta = document.querySelector('textarea');
          const after = { box: ta.value, editing: window.__ci._editingQueueId, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          const afterEsc = ta.value;
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return { after, afterEsc };
        })()`);
        ok(`negative control: switching out of an UNTOUCHED editor is silent and keeps the real draft (${JSON.stringify(switchClean)})`, switchClean.after.box === 'second' && switchClean.after.draft === 'my real draft' && switchClean.after.toast === '' && switchClean.afterEsc === 'my real draft');

        // NEGATIVE CONTROL 2 (instance-level neuter): the pre-fix rule was
        // "always cancel", i.e. `_rewriteInBox()` answering null for everything.
        await evaljs(setup('my real draft'));
        const switchNeutered = await evaljs(`(() => {
          const orig = window.__ci._rewriteInBox;
          window.__ci._rewriteInBox = () => null;
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite of the FIRST row';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci._rewriteInBox = orig;
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: the pre-fix "always cancel" destroys the rewrite silently — the defect, reproduced (${JSON.stringify(switchNeutered)})`, switchNeutered.box === 'second' && switchNeutered.draft === 'my real draft' && switchNeutered.toast === '');

        // …and the SIBLING guard is unchanged: while a save is in flight the
        // box is not free, so a second editor is REFUSED (never silently).
        await evaljs(setup('my real draft'));
        const whilePending = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite on the wire';
          window.__ci._send();
          document.querySelector('[data-queue-op="edit"][data-queue-id="q2"]').click();
          const out = { box: ta.value, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setQueueOpResult('q1', true, '');
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`…and a second editor DURING a save is refused out loud, box untouched (${JSON.stringify(whilePending)})`, whilePending.box === 'a rewrite on the wire' && whilePending.editing === null && whilePending.pending === true && verdictOf(/still saving/.test(whilePending.toast)));

        // ── ROUND-5 VERIFIER (MAJOR): A PROGRAMMATIC SEND FIRED WHILE AN
        // EDITOR IS OPEN. `sendText` is the path every in-chat action button
        // takes (Compact now, the design request): it wrote its text straight
        // into the textarea and called `_send` — which, in edit mode, SAVES
        // the box as an `edit` op. One click therefore rewrote the queued
        // message to "/compact", never ran the action, and destroyed the
        // rewrite (law ② keeps it out of the draft store for the whole edit,
        // so it lived nowhere else). The guard is the sibling of
        // _beginQueueEdit's: refuse OUT LOUD, touch nothing.
        await evaljs(setup('my real draft'));
        const actionWhileEditing = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite I am still typing';
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit,
            ops: window.__ops.map((o) => o.op + ':' + (o.extra?.text ?? '')), sent: window.__sent.map((f) => f.text),
            toast: document.getElementById('global-toasts')?.textContent || '' };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`round-5: an action fired during an open edit is REFUSED, and says so (${JSON.stringify({ answer: actionWhileEditing.answer, toast: actionWhileEditing.toast.slice(0, 90) })})`,
          actionWhileEditing.answer === false && verdictOf(/Finish or cancel the queued-message edit/.test(actionWhileEditing.toast)));
        ok(`…NOTHING went on the wire — no queue-op frame, no chat message (${JSON.stringify({ ops: actionWhileEditing.ops, sent: actionWhileEditing.sent })})`,
          actionWhileEditing.ops.length === 0 && actionWhileEditing.sent.length === 0);
        ok(`…and the box is untouched: the rewrite is still there and the row is still being edited (${JSON.stringify({ box: actionWhileEditing.box, editing: actionWhileEditing.editing })})`,
          actionWhileEditing.box === 'the rewrite I am still typing' && actionWhileEditing.editing === 'q1' && actionWhileEditing.pending === false);

        // …and the OTHER half of "the editor owns the box": the save is already
        // on the wire (`_pendingEdit`). The rewrite is in the box waiting for a
        // result that may hand it back — an action written over it is the same
        // loss with a frame already gone.
        await evaljs(setup('my real draft'));
        const actionWhilePending = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite on the wire';
          window.__ci._send();
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value, pending: !!window.__ci._pendingEdit,
            ops: window.__ops.map((o) => o.op + ':' + (o.extra?.text ?? '')), sent: window.__sent.map((f) => f.text),
            toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setQueueOpResult('q1', true, '');
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`…an action fired while the SAVE is in flight is refused the same way (${JSON.stringify({ answer: actionWhilePending.answer, box: actionWhilePending.box, sent: actionWhilePending.sent })})`,
          actionWhilePending.answer === false && actionWhilePending.box === 'a rewrite on the wire' && actionWhilePending.sent.length === 0 && verdictOf(/Finish or cancel the queued-message edit/.test(actionWhilePending.toast)));
        ok(`…and the ONLY frame out is the user's own edit, carrying the user's own words (${JSON.stringify(actionWhilePending.ops)})`,
          actionWhilePending.ops.length === 1 && actionWhilePending.ops[0] === 'edit:a rewrite on the wire');

        // NEGATIVE CONTROL (instance-level neuter): the pre-fix body, verbatim.
        await evaljs(setup('my real draft'));
        const actionNeutered = await evaljs(`(() => {
          window.__ci.sendText = function (text) {           // the pre-fix body
            if (!this._textarea) return;
            this._textarea.value = String(text || '');
            this._send();
          };
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite I am still typing';
          window.__ci.sendText('/compact');
          const out = { box: ta.value, editing: window.__ci._editingQueueId, pending: !!window.__ci._pendingEdit,
            ops: window.__ops.map((o) => o.op + ':' + (o.extra?.text ?? '')), sent: window.__sent.map((f) => f.text),
            toast: document.getElementById('global-toasts')?.textContent || '' };
          delete window.__ci.sendText;
          window.__ci.setQueueOpResult('q1', true, '');
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          return out;
        })()`);
        ok(`negative control: the pre-fix sendText turns the ACTION into an edit of the queued message — the defect, reproduced (${JSON.stringify(actionNeutered.ops)})`,
          actionNeutered.ops.length === 1 && actionNeutered.ops[0] === 'edit:/compact');
        ok(`…the action never reaches the agent and the rewrite is gone from the box (${JSON.stringify({ sent: actionNeutered.sent, box: actionNeutered.box, toast: actionNeutered.toast })})`,
          actionNeutered.sent.length === 0 && actionNeutered.box === '/compact' && actionNeutered.toast === '');

        // POSITIVE CONTROL: with NO edit open the action goes out exactly as
        // before — and (same audit) it spends nothing of the user's: a
        // half-typed prompt comes back to the box AND to the draft store,
        // which `_send` had just pinned to the action's own text.
        await evaljs(setup('a half-typed prompt'));
        const actionNormally = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'),
            sent: window.__sent.map((f) => f.text), ops: window.__ops.length };
          window.__ci.hideTyping();
          window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`positive control: with no edit open the action IS sent (${JSON.stringify({ answer: actionNormally.answer, sent: actionNormally.sent, ops: actionNormally.ops })})`,
          actionNormally.answer === true && actionNormally.sent.length === 1 && actionNormally.sent[0] === '/compact' && actionNormally.ops === 0);
        ok(`…and the half-typed prompt it wrote over is handed back to the box AND the draft store (${JSON.stringify({ box: actionNormally.box, draft: actionNormally.draft })})`,
          actionNormally.box === 'a half-typed prompt' && actionNormally.draft === 'a half-typed prompt');

        // A REFUSED send (dead socket) must reach the caller too, or the
        // Compact button disables itself over a send that never happened.
        await evaljs(setup('a half-typed prompt'));
        const actionOffline = await evaljs(`(() => {
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const ta = document.querySelector('textarea');
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value, sent: window.__sent.map((f) => f.text),
            toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`…a send REFUSED by a dead socket answers false as well, with the typed prompt back in the box (${JSON.stringify(actionOffline)})`,
          actionOffline.answer === false && actionOffline.sent.length === 0 && actionOffline.box === 'a half-typed prompt' && verdictOf(/Disconnected/.test(actionOffline.toast)));

        // THE DRAFT SLOT GOES WITH THE TEXT THAT CAME BACK: `_send` arms
        // `_pendingSend` for the ACTION and `confirmDelivery()` clears the
        // store on the first inbound frame — which would have deleted the
        // user's prompt from the store moments after it was handed back.
        await evaljs(setup('a half-typed prompt'));
        const actionSlot = await evaljs(`(() => {
          window.__ci.sendText('/compact');
          const armed = !!window.__ci._pendingSend;
          window.__ci.confirmDelivery();                 // the server answered
          const out = { armed, draft: VS.loadDraft('chat', 'sess-verbs'), box: document.querySelector('textarea').value };
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`…and the action releases the draft slot, so the delivery echo cannot clear the user's prompt out of the store (${JSON.stringify(actionSlot)})`,
          actionSlot.armed === false && actionSlot.draft === 'a half-typed prompt' && actionSlot.box === 'a half-typed prompt');

        // NEGATIVE CONTROL: leave the slot armed (the pre-fix state) AND put
        // the pre-fix UNCONDITIONAL clear back — since round-6 it takes both
        // neuters to reproduce the loss, which is exactly what the second
        // defence is for.
        await evaljs(setup('a half-typed prompt'));
        const slotNeutered = await evaljs(`(() => {
          window.__ci.confirmDelivery = function () {         // the pre-fix body
            if (!this._pendingSend) return;
            this._pendingSend = null;
            VS.saveDraft('chat', this._sessionId, '');
          };
          window.__ci.sendText('/compact');
          window.__ci._pendingSend = { text: '/compact' };   // as _send left it
          window.__ci.confirmDelivery();
          const out = { draft: VS.loadDraft('chat', 'sess-verbs'), box: document.querySelector('textarea').value };
          delete window.__ci.confirmDelivery;
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`negative control: with the slot still armed AND the pre-fix unconditional clear, the delivery echo takes the draft — the box is the only copy again (${JSON.stringify(slotNeutered)})`,
          slotNeutered.draft === '' && slotNeutered.box === 'a half-typed prompt');

        // …and with only ONE of the two neutered the prompt survives: the
        // text-aware clear is the belt for a slot that legitimately STAYS
        // armed, which is now the normal case (round-6 hands OLDER slots back).
        await evaljs(setup('a half-typed prompt'));
        const slotArmedAware = await evaljs(`(() => {
          window.__ci.sendText('/compact');
          window.__ci._pendingSend = { text: '/compact' };   // as _send left it
          window.__ci.confirmDelivery();                     // …the REAL one
          const out = { draft: VS.loadDraft('chat', 'sess-verbs'), box: document.querySelector('textarea').value };
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`round-6: an armed slot whose text the store no longer holds cannot clear it (${JSON.stringify(slotArmedAware)})`,
          slotArmedAware.draft === 'a half-typed prompt' && slotArmedAware.box === 'a half-typed prompt');

        // POSITIVE CONTROL for the same guard: the deferred clear must still
        // DO its job — an ordinary send whose text the store still holds is
        // cleared by the echo, which is the whole reason the slot exists.
        await evaljs(setup(''));
        const plainClear = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'an ordinary message';
          window.__ci._send();
          const before = VS.loadDraft('chat', 'sess-verbs');
          window.__ci.confirmDelivery();
          const out = { before, after: VS.loadDraft('chat', 'sess-verbs'), slot: window.__ci._pendingSend };
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`positive control: the deferred draft clear still fires for an ordinary send (${JSON.stringify(plainClear)})`,
          plainClear.before === 'an ordinary message' && plainClear.after === '' && plainClear.slot === null);

        // …and the user's pending ATTACHMENTS are not folded into the action's
        // frame (`_send` builds an image message whenever any are pending).
        await evaljs(setup(''));
        const actionAttachments = await evaljs(`(() => {
          window.__ci._attachments = [{ base64: 'aGk=', mediaType: 'image/png', dataUrl: 'data:image/png;base64,aGk=', name: 'shot.png' }];
          window.__ci._renderAttachments();
          const answer = window.__ci.sendText('/compact');
          const out = { answer, sent: window.__sent.map((f) => f.text), kept: window.__ci._attachments.length,
            chips: document.querySelectorAll('.chat-attach-item').length };
          window.__ci._attachments = []; window.__ci._renderAttachments();
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`…and pending attachments are NOT spent by the action — it sends a plain text frame (${JSON.stringify(actionAttachments.sent)})`,
          actionAttachments.sent.length === 1 && actionAttachments.sent[0] === '/compact');
        ok(`…and they are still pending afterwards, chip and all (${JSON.stringify({ kept: actionAttachments.kept, chips: actionAttachments.chips })})`,
          actionAttachments.kept === 1 && actionAttachments.chips === 1);

        // ── ROUND-6 VERIFIER (MAJOR): THE WRITER THAT LANDS LATE. The round-5
        // audit enumerated everyone who writes the textarea — and missed the
        // one that does it through a LOCAL alias AFTER an await. An upload
        // started BEFORE the pencil was clicked finishes DURING the edit, and
        // its paths were inserted into the box the queued message owns: Send
        // then saved a rewrite the user never typed. `_stashUploadedPaths`
        // now lands them where that message's own draft lives.
        await evaljs(setup('my real draft'));
        const uploadDuringEdit = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite I am still typing';
          window.__ci._insertUploadedPaths('/home/u/proj', [{ name: 'shot.png' }]);   // the upload lands NOW
          const out = { box: ta.value, editing: window.__ci._editingQueueId, stash: window.__ci._editDraftBefore,
            draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
          ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          out.afterEsc = ta.value;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`round-6: an upload landing during an OPEN edit leaves the rewrite alone (${JSON.stringify({ box: uploadDuringEdit.box, editing: uploadDuringEdit.editing })})`,
          uploadDuringEdit.box === 'the rewrite I am still typing' && uploadDuringEdit.editing === 'q1');
        ok(`…the paths go to the stash AND the store, and the toast says so (${JSON.stringify({ stash: uploadDuringEdit.stash, draft: uploadDuringEdit.draft, toast: uploadDuringEdit.toast.slice(0, 60) })})`,
          uploadDuringEdit.stash === 'my real draft /home/u/proj/shot.png ' && uploadDuringEdit.draft === 'my real draft /home/u/proj/shot.png '
          && verdictOf(/went to your draft/.test(uploadDuringEdit.toast)));
        ok(`…so cancelling the edit hands the box back WITH them (${JSON.stringify(uploadDuringEdit.afterEsc)})`,
          uploadDuringEdit.afterEsc === 'my real draft /home/u/proj/shot.png ');

        // NEGATIVE CONTROL (instance-level neuter): the pre-fix body writes the
        // box, so the paths end up inside the queued message the next Send
        // saves — the user's rewrite silently gains text they typed nowhere.
        await evaljs(setup('my real draft'));
        const uploadNeutered = await evaljs(`(() => {
          window.__ci._insertUploadedPaths = function (cwd, uploaded) {   // the pre-fix body
            const tops = new Set();
            for (const f of uploaded) { const first = (f.name || '').split('/')[0]; if (first) tops.add(first); }
            const text = [...tops].map((n) => cwd + '/' + n).join(' ');
            const ta = this._textarea;
            const before = ta.value;
            ta.value = before + (before ? ' ' : '') + text + ' ';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          };
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'the rewrite I am still typing';
          window.__ci._insertUploadedPaths('/home/u/proj', [{ name: 'shot.png' }]);
          const box = ta.value;
          window.__ci._send();                       // Send SAVES the box as the edit
          const out = { box, op: window.__ops[0]?.extra?.text ?? null, toast: document.getElementById('global-toasts')?.textContent || '' };
          delete window.__ci._insertUploadedPaths;
          window.__ci.setQueueOpResult('q1', true, '');
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`negative control: the pre-fix writer puts the uploaded path INTO the queued message, silently (${JSON.stringify(uploadNeutered)})`,
          uploadNeutered.box === 'the rewrite I am still typing /home/u/proj/shot.png '
          && uploadNeutered.op === 'the rewrite I am still typing /home/u/proj/shot.png' && uploadNeutered.toast === '');

        // …and the OTHER half, which is worse: the save is already on the wire.
        // `_resolvePendingEdit` compares the box against the frame's `raw` and
        // reads any difference as "the user typed something else" — so an
        // upload landing here disarmed EVERY outcome (round-3's whole family):
        // the ok result never put the draft back, a refusal never re-opened
        // the editor, a gone row never handed the rewrite over.
        await evaljs(setup('my real draft'));
        const uploadDuringSave = await evaljs(`(() => {
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite on the wire';
          window.__ci._send();
          window.__ci._insertUploadedPaths('/home/u/proj', [{ name: 'shot.png' }]);   // …lands mid-flight
          const mid = { box: ta.value, stash: window.__ci._pendingEdit?.draftBefore ?? null,
            draft: VS.loadDraft('chat', 'sess-verbs'), toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setQueueOpResult('q1', true, '');       // the save landed
          const after = { box: ta.value, pending: !!window.__ci._pendingEdit };
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return { mid, after };
        })()`);
        ok(`round-6: an upload landing DURING the save does not touch the box the frame is being compared against (${JSON.stringify(uploadDuringSave.mid)})`,
          uploadDuringSave.mid.box === 'a rewrite on the wire' && uploadDuringSave.mid.stash === 'my real draft /home/u/proj/shot.png '
          && uploadDuringSave.mid.draft === 'my real draft /home/u/proj/shot.png ');
        ok(`…so the ok result still puts the pre-edit draft back, now carrying the paths (${JSON.stringify(uploadDuringSave.after)})`,
          uploadDuringSave.after.box === 'my real draft /home/u/proj/shot.png ' && uploadDuringSave.after.pending === false);

        // NEGATIVE CONTROL: same moment, pre-fix writer — the box no longer
        // matches `raw`, so the ok outcome silently does nothing and the
        // pre-edit draft is gone.
        await evaljs(setup('my real draft'));
        const saveNeutered = await evaljs(`(() => {
          window.__ci._insertUploadedPaths = function (cwd, uploaded) {   // the pre-fix body
            const ta = this._textarea;
            ta.value = ta.value + ' ' + cwd + '/' + uploaded[0].name + ' ';
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          };
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          const ta = document.querySelector('textarea');
          ta.value = 'a rewrite on the wire';
          window.__ci._send();
          window.__ci._insertUploadedPaths('/home/u/proj', [{ name: 'shot.png' }]);
          window.__ci.setQueueOpResult('q1', true, '');
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs') };
          delete window.__ci._insertUploadedPaths;
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`negative control: with the box changed under it the ok result takes the bail-out — the pre-edit draft never comes back (${JSON.stringify(saveNeutered)})`,
          saveNeutered.box === 'a rewrite on the wire /home/u/proj/shot.png ' && saveNeutered.draft === 'a rewrite on the wire /home/u/proj/shot.png ');

        // ── ROUND-6 (MINOR): AN OLDER UNCONFIRMED SEND SURVIVES THE ACTION.
        // `_send` OVERWRITES `_pendingSend`, so releasing "this call's slot"
        // by nulling the field threw away the dead-socket protection of a
        // message the USER had sent seconds earlier.
        await evaljs(setup(''));
        const olderSlot = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();                          // the USER's send — unconfirmed
          const armedUser = window.__ci._pendingSend?.text ?? null;
          ta.value = 'a half-typed prompt';             // …and they keep typing
          const answer = window.__ci.sendText('/compact');
          const mid = { answer, armedUser, slot: window.__ci._pendingSend?.text ?? null,
            box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), sent: window.__sent.map((f) => f.text) };
          window.__ci.confirmDelivery();                // the server answers on the socket
          mid.afterEcho = { slot: window.__ci._pendingSend?.text ?? null, draft: VS.loadDraft('chat', 'sess-verbs'), box: ta.value };
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return mid;
        })()`);
        ok(`round-6: the action releases ITS slot back to the older unconfirmed send, not to nothing (${JSON.stringify({ armedUser: olderSlot.armedUser, slot: olderSlot.slot, sent: olderSlot.sent })})`,
          olderSlot.answer === true && olderSlot.armedUser === 'a message the user just sent'
          && olderSlot.slot === 'a message the user just sent' && olderSlot.sent.length === 2);
        ok(`…and the delivery echo does not clear a store that now holds the user's restored prompt (${JSON.stringify(olderSlot.afterEcho)})`,
          olderSlot.afterEcho.slot === null && olderSlot.afterEcho.draft === 'a half-typed prompt' && olderSlot.afterEcho.box === 'a half-typed prompt');

        // …and the protection it kept is REAL: with the box free, the dead
        // socket hands the user's own message back and says so.
        await evaljs(setup(''));
        const olderSlotDead = await evaljs(`(() => {
          window.__ci._sentAwaiting.clear(); window.__ci._inDoubt = null;   // 主开发 r11715: the page made clean first — no earlier scene's send ever lands in this harness (no hub echoes its create), a person's page holds them landed: this scene judges its own send alone
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();
          ta.value = 'a half-typed prompt';
          window.__ci.sendText('/compact');
          ta.value = '';                                // the user sends/clears the box
          window.__ci.setDisconnected(true);            // …then the socket dies: the words WAIT for the hub's word (主开发 r11684 S3: this scene lets the resume judge)
          const atDrop = { box: ta.value, line: /waiting to learn whether your last message was sent/.test(window.__ci._streamStatus?.textContent || '') };
          const puts = window.__ci.judgeLostSends({ named: new Set(window.__ci.doubtIds()), taken: [], reachMs: 600000 }).map((id) => window.__ci.refusedSend(id));   // the resume's answer: none taken — the view gives each back by the refusal's road
          const out = { atDrop, puts, box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`…a dead socket WAITS for the hub's word (the box empty, the composer's own line says so); the resume answering «not taken» gives back the USER's unconfirmed message, not the action's — once, by the refusal's road (主开发 r11684 S3: the scene that lets the resume judge) (${JSON.stringify(olderSlotDead)})`,
          olderSlotDead.atDrop.box === '' && gateOf(olderSlotDead.atDrop.line) && JSON.stringify(olderSlotDead.puts) === '["restored"]' && verdictOf(olderSlotDead.box === 'a message the user just sent'));

        // 主开发 r11782 (4): THE ORDER LAW IN THE REAL PAGE — two sends kept at one drop, typing in the box since, the resume's answer none
        // taken: the view's own judgement (src/lib/chat-view.js _judgeLostSends, lifted into the page: this page carries the composer alone)
        // over the page's REAL composer, its real box and its real draft store. The box: the sends in the order sent, the typing last.
        // Each stands where the time in its own id puts it (row B-fea9), whichever comes back first: so the two sends have two times here, given to their ids. (One press sends one message; two in one millisecond, as a page's own loop makes them, are no
        // person's.) Both lie in the past, as a send's time does by the time it is judged: one that lay ahead was not judged at all and came back by another road, so each scene says whom the judgement gave back, and in which order. NEGATIVE CONTROL (oldest first, and that place is not looked for: each in front, the release's order): the box reads them backwards
        const JUDGE_SRC = (() => { const cv = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'); const a = cv.indexOf('  _judgeLostSends(msg) {'); return cv.slice(a, cv.indexOf('\n  }\n', a) + 4); })();
        const orderScene = (judgeSrc, inFront = false) => `(() => {
          window.__ci._sentAwaiting.clear(); window.__ci._inDoubt = null;   // the page made clean first (no earlier scene's send lands here)
          const ta = document.querySelector('textarea');
          const clock = Date.now, t0 = clock(), given = []; try {
          Date.now = () => t0 - 1000; ta.value = 'the first message'; window.__ci._send();
          Date.now = () => t0 - 999; ta.value = 'the second message'; window.__ci._send(); } finally { Date.now = clock; }
          if (${inFront}) window.__ci._amongThoseBack = () => null;   // (the composer's own from here on; the scene's end takes it off again)
          window.__ci.setDisconnected(true);                // the socket dies: the second waits, both stand in doubt
          ta.value = 'what I typed since';
          const V = new Function('return class { ' + ${JSON.stringify('@@JUDGE@@')} + ' }')();
          const v = Object.assign(new V(), { _chatInput: window.__ci, ws: { reopenedIds: () => new Set() }, _awaitingNamed: { attachId: 7, ids: new Set(window.__ci.doubtIds()) },
            _giveRefusedBack(m) { given.push(window.__ci._sentAwaiting.get(m.msgId)?.text); window.__ci.refusedSend(m.msgId); } });
          v._judgeLostSends({ attachId: 7, queue: [], taken: [], takenReachMs: 600000 });
          const out = { box: ta.value, draft: VS.loadDraft('chat', 'sess-verbs'), given: given.join(', ') }; delete window.__ci._amongThoseBack;
          window.__ci.setDisconnected(false); window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`.replace(JSON.stringify('@@JUDGE@@'), () => JSON.stringify(judgeSrc));
        await evaljs(setup(''));
        const orderLaw = await evaljs(orderScene(JUDGE_SRC));
        ok(`r11782 (4) THE ORDER LAW in the real page — two sends given back at one judgement stand in the box in the order they were sent, the typing last (${JSON.stringify(orderLaw)})`,
          orderLaw.given === 'the second message, the first message' && orderLaw.box === 'the first message\n\nthe second message\n\nwhat I typed since' && verdictOf(orderLaw.draft === orderLaw.box));
        const OLDEST_FIRST = editAnchor(JUDGE_SRC, '.reverse())', ')', 'src/lib/chat-view.js');
        await evaljs(setup(''));
        const orderAnyway = await evaljs(orderScene(OLDEST_FIRST));
        ok(`…and whichever of them comes back first (here the oldest, as a Stop gives them back) (${JSON.stringify(orderAnyway)})`, orderAnyway.given === 'the first message, the second message' && orderAnyway.box === orderLaw.box && verdictOf(orderAnyway.draft === orderAnyway.box));
        await evaljs(setup(''));
        const orderNeutered = await evaljs(orderScene(OLDEST_FIRST, true));
        ok(`negative control: the release's order (oldest first, each in front: its place among those that stand is not looked for) — the box reads them backwards (${JSON.stringify(orderNeutered)})`,
          orderNeutered.given === orderAnyway.given && orderNeutered.box === 'the second message\n\nthe first message\n\nwhat I typed since');

        // …and when the box is NOT free the notice has to change with it: a
        // sentence that says "the text was restored to the input" over an
        // input holding something else reports a rescue that did not happen,
        // and the user reads it as "my message is safe in the box" (round-6).
        await evaljs(setup(''));
        const deadBoxBusy = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();
          ta.value = 'the next thing I am typing';       // they kept drafting
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const out = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        // 主开发 r11684 M2: a WAIT's end never puts the words nowhere — over the next thing typed they land IN FRONT of it, said
        ok(`round-6 + r11684 M2: an occupied box keeps what was typed, takes the words IN FRONT of it, and the notice says so instead of claiming a restore (${JSON.stringify(deadBoxBusy)})`,
          deadBoxBusy.box === 'a message the user just sent\n\nthe next thing I am typing' && gateOf(/may not have been sent/.test(deadBoxBusy.toast))
          && gateOf(/in front of what you typed since/.test(deadBoxBusy.toast)) && !/was restored to the input/.test(deadBoxBusy.toast));

        // NEGATIVE CONTROL: the pre-fix release (null) — the same dead socket
        // now has nothing to hand back, and says nothing at all.
        await evaljs(setup(''));
        const olderSlotNeutered = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();
          ta.value = 'a half-typed prompt';
          window.__ci.sendText('/compact');
          window.__ci._pendingSend = null;              // as the pre-fix release left it
          ta.value = '';
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const out = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`negative control: with the slot cleared the user's unconfirmed message vanishes with the socket, silently (${JSON.stringify(olderSlotNeutered)})`,
          olderSlotNeutered.box === '' && !/may not have been sent/.test(olderSlotNeutered.toast));

        // ── ROUND-6 (MINOR): THE BAIL-OUT FROM AN EMPTY BOX. `_send` refuses a
        // dead socket before it clears anything, so the ACTION's own text was
        // left sitting in the input whenever there was no typed prompt to
        // restore over it — one Enter away from being posted as a message.
        await evaljs(setup(''));
        const emptyBail = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = '';
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value, sent: window.__sent.map((f) => f.text),
            toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`round-6: a dead-socket bail-out from an EMPTY box leaves the box empty, not holding the action (${JSON.stringify(emptyBail)})`,
          emptyBail.answer === false && emptyBail.box === '' && emptyBail.sent.length === 0 && verdictOf(/Disconnected/.test(emptyBail.toast)));

        // NEGATIVE CONTROL: the pre-fix restore, gated on `keptText.trim()`.
        await evaljs(setup(''));
        const emptyBailNeutered = await evaljs(`(() => {
          window.__ci.sendText = function (text) {           // the pre-fix body
            if (!this._textarea) return false;
            if (this._editingQueueId || this._pendingEdit) return false;
            const keptText = this._textarea.value;
            const prevPendingSend = this._pendingSend;
            this._textarea.value = String(text || '');
            const sent = this._send() !== false;
            if (keptText.trim()) {
              this._textarea.value = keptText;
              if (this._pendingSend && this._pendingSend !== prevPendingSend) this._pendingSend = null;
              VS.saveDraft('chat', this._sessionId, keptText);
            }
            return sent;
          };
          const ta = document.querySelector('textarea');
          ta.value = '';
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const answer = window.__ci.sendText('/compact');
          const out = { answer, box: ta.value };
          delete window.__ci.sendText;
          window.__ci.setDisconnected(false);
          window.__ci._pendingSend = null;
          return out;
        })()`);
        ok(`negative control: the gated restore leaves the action's own text in the user's input (${JSON.stringify(emptyBailNeutered)})`,
          emptyBailNeutered.answer === false && emptyBailNeutered.box === '/compact');


        // ── ROUND-7 VERIFIER (MAJOR): THE ACTION FIRED FROM AN EMPTY BOX.
        // Round-6 put BOTH halves of "the action spends nothing of the user's"
        // — the slot hand-back and the store restore — INSIDE
        // `if (keptText.trim())`, so neither ran in the ORDINARY state of an
        // in-chat action button: an empty input. The whole round-6 fix was
        // therefore live only for the rarer case (an action fired over a
        // half-typed prompt) and dead for the common one.
        const R6_SEND_TEXT = `function (text) {                  // the round-6 body, verbatim
            if (!this._textarea) return false;
            if (this._editingQueueId || this._pendingEdit) return false;
            const keptText = this._textarea.value;
            const keptAttachments = this._attachments;
            const prevPendingSend = this._pendingSend;
            if (keptAttachments.length) { this._attachments = []; this._renderAttachments(); }
            this._textarea.value = String(text || '');
            const sent = this._send() !== false;
            if (keptAttachments.length) { this._attachments = keptAttachments; this._renderAttachments(); }
            this._textarea.value = keptText;
            if (keptText.trim()) {
              this._autoSize?.();
              this._pendingSend = prevPendingSend || null;
              VS.saveDraft('chat', this._sessionId, keptText);
            }
            return sent;
          }`;
        const emptyBoxScenario = (neuter) => `(() => {
          ${neuter ? 'window.__ci.sendText = ' + R6_SEND_TEXT + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();                          // the USER's send — unconfirmed, store pinned to it
          const afterUserSend = { slot: window.__ci._pendingSend?.text ?? null, draft: VS.loadDraft('chat', 'sess-verbs'), box: ta.value };
          const answer = window.__ci.sendText('/compact');   // …the action, over the EMPTY box it left
          const out = { answer, afterUserSend, slot: window.__ci._pendingSend?.text ?? null,
            draft: VS.loadDraft('chat', 'sess-verbs'), box: ta.value, sent: window.__sent.map((f) => f.text) };
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();            // …and then the socket dies
          out.afterDead = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          ${neuter ? 'delete window.__ci.sendText;' : ''}
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const emptyBoxOlder = await evaljs(emptyBoxScenario(false));
        ok(`round-7 (setup): the user's own send arms the slot and pins the store, leaving the box empty (${JSON.stringify(emptyBoxOlder.afterUserSend)})`,
          emptyBoxOlder.afterUserSend.slot === 'a message the user just sent' && emptyBoxOlder.afterUserSend.draft === 'a message the user just sent' && emptyBoxOlder.afterUserSend.box === '');
        ok(`round-7: an action fired from an EMPTY box hands the OLDER send its slot back (${JSON.stringify({ answer: emptyBoxOlder.answer, slot: emptyBoxOlder.slot, sent: emptyBoxOlder.sent.length })})`,
          emptyBoxOlder.answer === true && emptyBoxOlder.slot === 'a message the user just sent' && emptyBoxOlder.sent.length === 2);
        ok(`…and puts the STORE back to the user's pinned message instead of leaving it pinned to '/compact' (${JSON.stringify(emptyBoxOlder.draft)})`,
          emptyBoxOlder.draft === 'a message the user just sent');
        ok(`…so the dead socket restores the USER's message, under the sentence that describes it (${JSON.stringify(emptyBoxOlder.afterDead)})`,
          emptyBoxOlder.afterDead.box === 'a message the user just sent' && verdictOf(/restored to the input/.test(emptyBoxOlder.afterDead.toast)));

        // NEGATIVE CONTROL: the round-6 body — the gate the fix sat inside.
        await evaljs(setup(''));
        const emptyBoxOlderNeutered = await evaljs(emptyBoxScenario(true));
        ok(`negative control: with the release inside the trim gate the action KEEPS the slot and the pin — the user's own send loses both (${JSON.stringify({ slot: emptyBoxOlderNeutered.slot, draft: emptyBoxOlderNeutered.draft })})`,
          emptyBoxOlderNeutered.slot === '/compact' && emptyBoxOlderNeutered.draft === '/compact');
        ok(`…and the dead socket types the ACTION into the user's input, claiming their message was restored (${JSON.stringify(emptyBoxOlderNeutered.afterDead)})`,
          emptyBoxOlderNeutered.afterDead.box === '/compact' && verdictOf(/restored to the input/.test(emptyBoxOlderNeutered.afterDead.toast)));

        // …and the OTHER half of the same defect, with NO older send at all:
        // the action armed the slot for ITSELF, so a later disconnect typed
        // `/compact` into an empty input under a restore notice about a
        // message the user never sent.
        const aloneScenario = (neuter) => `(() => {
          ${neuter ? 'window.__ci.sendText = ' + R6_SEND_TEXT + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = '';
          const answer = window.__ci.sendText('/compact');
          const out = { answer, slot: window.__ci._pendingSend?.text ?? null,
            draft: VS.loadDraft('chat', 'sess-verbs'), box: ta.value, sent: window.__sent.map((f) => f.text) };
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          out.afterDead = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          ${neuter ? 'delete window.__ci.sendText;' : ''}
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const actionAlone = await evaljs(aloneScenario(false));
        ok(`round-7: with no older send the action arms NOTHING and leaves the store empty (${JSON.stringify({ slot: actionAlone.slot, draft: actionAlone.draft, sent: actionAlone.sent })})`,
          actionAlone.answer === true && actionAlone.slot === null && actionAlone.draft === '' && actionAlone.sent.length === 1);
        ok(`…so a later disconnect says nothing and writes nothing — there was no user message to lose (${JSON.stringify(actionAlone.afterDead)})`,
          actionAlone.afterDead.box === '' && actionAlone.afterDead.toast === '');

        await evaljs(setup(''));
        const actionAloneNeutered = await evaljs(aloneScenario(true));
        ok(`negative control: the round-6 body arms the slot for the ACTION ITSELF (${JSON.stringify({ slot: actionAloneNeutered.slot, draft: actionAloneNeutered.draft })})`,
          actionAloneNeutered.slot === '/compact' && actionAloneNeutered.draft === '/compact');
        ok(`…and the disconnect types '/compact' into the user's empty input under a toast saying their message was restored (${JSON.stringify(actionAloneNeutered.afterDead)})`,
          actionAloneNeutered.afterDead.box === '/compact' && verdictOf(/restored to the input/.test(actionAloneNeutered.afterDead.toast)));

        // ── ROUND-7 (MINOR): "NOTHING TO RESTORE" IS ITS OWN STATE. The
        // discriminator was `!!text && !box.trim()`, so a send with no text of
        // its own — an image with no words, `_pendingSend.text === ''` — fell
        // into the "the input already had text, so it was left alone" branch
        // and told that to a user whose input was empty.
        const ATTACH = `[{ base64: 'aGk=', mediaType: 'image/png', dataUrl: 'data:image/png;base64,aGk=', name: 'shot.png' }]`;
        const PREFIX_ANNOUNCE = `function (text, { restoredMsg, keptMsg }) {   // the pre-fix two-way body
            const restored = !!text && !this._textarea.value.trim();
            if (restored) { this._textarea.value = text; this._textarea.dispatchEvent(new Event('input', { bubbles: true })); }
            VS.showToast(restored ? restoredMsg : keptMsg, { type: 'error' });
          }`;
        const attachOnlyScenario = (neuter) => `(() => {
          ${neuter ? 'window.__ci._announceUnsent = ' + PREFIX_ANNOUNCE + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = '';
          window.__ci._attachments = ${ATTACH};
          window.__ci._renderAttachments();
          window.__ci._send();                          // an image with no words
          const out = { slotText: window.__ci._pendingSend?.text ?? null, sent: window.__sent.length };
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          out.box = ta.value;
          out.toast = document.getElementById('global-toasts')?.textContent || '';
          window.__ci.setDisconnected(false);
          ${neuter ? 'delete window.__ci._announceUnsent;' : ''}
          window.__ci._attachments = []; window.__ci._renderAttachments();
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const attachOnlyDead = await evaljs(attachOnlyScenario(false));
        ok(`round-7: an attachments-only send really does carry text '' (${JSON.stringify({ slotText: attachOnlyDead.slotText, sent: attachOnlyDead.sent })})`,
          attachOnlyDead.slotText === '' && attachOnlyDead.sent === 1);
        ok(`…and the dead socket says "may not have been sent" WITHOUT claiming either a restore or an occupied input (${JSON.stringify(attachOnlyDead)})`,
          attachOnlyDead.box === '' && gateOf(/may not have been sent/.test(attachOnlyDead.toast))
          && !/already had text/.test(attachOnlyDead.toast) && !/restored to the input/.test(attachOnlyDead.toast));

        await evaljs(setup(''));
        const attachOnlyNeutered = await evaljs(attachOnlyScenario(true));
        ok(`negative control: the two-way discriminator tells a user with an EMPTY input that it "already had text" (${JSON.stringify(attachOnlyNeutered)})`,
          attachOnlyNeutered.box === '' && verdictOf(/already had text/.test(attachOnlyNeutered.toast)));

        // POSITIVE CONTROL for the same helper: the two states it already had
        // are unchanged — a free box is still restored into, an occupied one
        // is still left alone with the sentence that says so (pinned above in
        // `olderSlotDead` / `deadBoxBusy`, re-asserted here through the helper
        // itself so a future edit of it cannot quietly collapse the three).
        await evaljs(setup(''));
        const helperStates = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          const seen = [];
          ta.value = '';
          seen.push(window.__ci._announceUnsent('rescued text', { restoredMsg: 'R', keptMsg: 'K', noneMsg: 'N' }));
          const restoredBox = ta.value;
          ta.value = 'the user is typing';
          seen.push(window.__ci._announceUnsent('rescued text', { restoredMsg: 'R', keptMsg: 'K', noneMsg: 'N' }));
          const keptBox = ta.value;
          ta.value = '';
          seen.push(window.__ci._announceUnsent('', { restoredMsg: 'R', keptMsg: 'K', noneMsg: 'N' }));
          const out = { seen, restoredBox, keptBox, noneBox: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`round-7: the helper's three outcomes, each with the write it is allowed to make (${JSON.stringify(helperStates)})`,
          JSON.stringify(helperStates.seen) === JSON.stringify(['restored', 'kept', 'none'])
          && helperStates.restoredBox === 'rescued text' && helperStates.keptBox === 'the user is typing' && helperStates.noneBox === ''
          && gateOf(/R/.test(helperStates.toast)) && gateOf(/K/.test(helperStates.toast)) && verdictOf(/N/.test(helperStates.toast)));

        // ── ROUND-7 (MINOR): THE TWO /goal TWINS SAID "RESTORED" REGARDLESS.
        // Both already guarded the restore on a free box; only the sentence
        // was unconditional, which is the same lie the send notice had.
        const goalDeadScenario = (busy, neuter) => `(() => {
          ${neuter ? 'window.__ci._announceUnsent = ' + PREFIX_ANNOUNCE.replace('{ restoredMsg, keptMsg }', '{ restoredMsg }').replace('VS.showToast(restored ? restoredMsg : keptMsg', 'VS.showToast(restoredMsg') + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = '/goal ship the queue verbs';
          window.__ci._send();                          // /goal is intercepted: _pendingGoal armed
          const armed = !!window.__ci._pendingGoal;
          ta.value = ${JSON.stringify(busy ? 'the next thing I am typing' : '')};
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          const out = { armed, box: ta.value, pendingGoal: !!window.__ci._pendingGoal,
            toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          ${neuter ? 'delete window.__ci._announceUnsent;' : ''}
          clearTimeout(window.__ci._goalTimer); window.__ci._goalTimer = null; window.__ci._pendingGoal = null;
          window.__ci._clearPending(); window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const goalDeadFree = await evaljs(goalDeadScenario(false, false));
        ok(`positive control: a dead socket with a FREE box still restores the /goal command and says so (${JSON.stringify(goalDeadFree)})`,
          goalDeadFree.armed === true && goalDeadFree.box === '/goal ship the queue verbs' && gateOf(/restored to the input/.test(goalDeadFree.toast)) && goalDeadFree.pendingGoal === false);
        await evaljs(setup(''));
        const goalDeadBusy = await evaljs(goalDeadScenario(true, false));
        ok(`round-7: with the box occupied the /goal notice stops claiming a restore (${JSON.stringify(goalDeadBusy)})`,
          goalDeadBusy.box === 'the next thing I am typing' && gateOf(/the input already had text, so your command was left alone/.test(goalDeadBusy.toast))
          && !/restored to the input/.test(goalDeadBusy.toast));
        await evaljs(setup(''));
        const goalDeadNeutered = await evaljs(goalDeadScenario(true, true));
        ok(`negative control: the pre-fix twin announces a restore over the user's own words (${JSON.stringify(goalDeadNeutered)})`,
          goalDeadNeutered.box === 'the next thing I am typing' && verdictOf(/restored to the input/.test(goalDeadNeutered.toast)));

        // …and the SECOND twin, the 10 s silence. The timer is captured and
        // fired by hand so the REAL callback body runs without a 10 s wait.
        const goalTimeoutScenario = (busy) => `(() => {
          const realST = window.setTimeout;
          let fire = null;
          window.setTimeout = (fn, ms) => { if (ms === 10000) { fire = fn; return 0; } return realST(fn, ms); };
          window.__ci._markGoalPending('/goal ship the queue verbs');
          window.setTimeout = realST;
          const captured = typeof fire === 'function';
          const ta = document.querySelector('textarea');
          ta.value = ${JSON.stringify(busy ? 'the next thing I am typing' : '')};
          fire();                                       // the 10s silence, deterministically
          const out = { captured, box: ta.value, pendingGoal: !!window.__ci._pendingGoal,
            toast: document.getElementById('global-toasts')?.textContent || '' };
          clearTimeout(window.__ci._goalTimer); window.__ci._goalTimer = null; window.__ci._pendingGoal = null;
          window.__ci._clearPending(); window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const goalTimeoutFree = await evaljs(goalTimeoutScenario(false));
        ok(`positive control: the 10 s fallback still restores into a free box (${JSON.stringify(goalTimeoutFree)})`,
          goalTimeoutFree.captured === true && goalTimeoutFree.box === '/goal ship the queue verbs'
          && gateOf(/Your command was restored to the input/.test(goalTimeoutFree.toast)) && goalTimeoutFree.pendingGoal === false);
        await evaljs(setup(''));
        const goalTimeoutBusy = await evaljs(goalTimeoutScenario(true));
        ok(`round-7: …and with the box occupied it says THAT instead (${JSON.stringify(goalTimeoutBusy)})`,
          goalTimeoutBusy.box === 'the next thing I am typing'
          && gateOf(/The input already had text, so your command was left alone/.test(goalTimeoutBusy.toast))
          && !/restored to the input/.test(goalTimeoutBusy.toast));

        // ── ROUND-7 (MINOR): A SEND WITH NO TEXT OF ITS OWN COULD NEVER CLEAR
        // THE STORE AGAIN. The round-6 text-aware clear compares the store
        // against `pending.text`, and an attachments-only send pins nothing —
        // so text the user DELETED inside the 300 ms debounce window (whose
        // autosave `_send` cancels) stayed in the store forever and came back
        // as the draft of the next window on this session.
        const zombieScenario = (neuter) => `(() => {
          ${neuter ? `window.__ci.confirmDelivery = function () {          // the round-6 body
            const pending = this._pendingSend;
            if (!pending) return;
            this._pendingSend = null;
            const stored = VS.loadDraft('chat', this._sessionId);
            if (stored && stored !== pending.text) return;
            VS.saveDraft('chat', this._sessionId, '');
          };` : ''}
          const ta = document.querySelector('textarea');
          ta.value = '';                                // the user DELETES the draft…
          ta.dispatchEvent(new Event('input', { bubbles: true }));   // …arming the 300ms autosave
          const armed = window.__ci._draftTimer !== null;
          window.__ci._attachments = ${ATTACH};
          window.__ci._renderAttachments();
          window.__ci._send();                          // …which _send cancels, pinning nothing
          const before = VS.loadDraft('chat', 'sess-verbs');
          window.__ci.confirmDelivery();                // the server answers on the socket
          const out = { armed, before, after: VS.loadDraft('chat', 'sess-verbs'), slot: window.__ci._pendingSend };
          const probe = new VS.ChatInput({ send(){} }, 'sess-verbs', { onSend(){}, onInterrupt(){} });
          out.reopened = probe.element.querySelector('textarea').value;
          probe.dispose();
          ${neuter ? 'delete window.__ci.confirmDelivery;' : ''}
          window.__ci._attachments = []; window.__ci._renderAttachments();
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup('text I deleted inside the debounce window'));
        const zombie = await evaljs(zombieScenario(false));
        ok(`round-7 (setup): the deletion's autosave is armed and then cancelled by the send, so the store still holds the deleted text (${JSON.stringify({ armed: zombie.armed, before: zombie.before })})`,
          zombie.armed === true && zombie.before === 'text I deleted inside the debounce window');
        ok(`round-7: the delivery echo of an attachments-only send clears what the send DISPLACED (${JSON.stringify({ after: zombie.after, slot: zombie.slot })})`,
          zombie.after === '' && zombie.slot === null);
        ok(`…so a window reopened on this session comes up EMPTY, not holding text the user deleted (${JSON.stringify(zombie.reopened)})`, zombie.reopened === '');

        await evaljs(setup('text I deleted inside the debounce window'));
        const zombieNeutered = await evaljs(zombieScenario(true));
        ok(`negative control: comparing against \`text\` alone makes the clear a permanent no-op for a send with no text (${JSON.stringify(zombieNeutered.after)})`,
          zombieNeutered.after === 'text I deleted inside the debounce window');
        ok(`…and the next window on this session opens holding the deleted text (${JSON.stringify(zombieNeutered.reopened)})`,
          zombieNeutered.reopened === 'text I deleted inside the debounce window');

        // NEGATIVE CONTROL FOR THE FIX ITSELF: `storeBefore` must not become a
        // licence to empty the draft channel. Words typed AFTER the send match
        // neither the pin nor what it displaced, and survive.
        await evaljs(setup('text I deleted inside the debounce window'));
        const typedAfter = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = '';
          window.__ci._attachments = ${ATTACH};
          window.__ci._renderAttachments();
          window.__ci._send();
          VS.saveDraft('chat', 'sess-verbs', 'brand new words, typed after the send');   // the 300ms autosave
          window.__ci.confirmDelivery();
          const out = { after: VS.loadDraft('chat', 'sess-verbs') };
          window.__ci._attachments = []; window.__ci._renderAttachments();
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`round-7: words typed AFTER the send are still not the echo's to delete (${JSON.stringify(typedAfter)})`,
          typedAfter.after === 'brand new words, typed after the send');

        // ── ROUND-8 VERIFIER (MAJOR): `sendText` HAS TWO KINDS OF CALLER.
        // Round-7 made the release unconditional — correct for an ACTION
        // (`Compact now` is product-authored text that owns nothing), wrong for
        // the DESIGN REQUEST, whose payload is built around a brief the USER
        // typed into a dropdown that closes the moment the send is accepted.
        // With the slot released, a send that died in a half-open socket took
        // the brief with it and said nothing; round 6 (whose release sat inside
        // the trim gate the dropdown's empty box never enters) had restored it.
        const R7_SEND_TEXT = `function (text) {                 // the round-7 body, verbatim
            if (!this._textarea) return false;
            if (this._editingQueueId || this._pendingEdit) return false;
            const keptText = this._textarea.value;
            const keptAttachments = this._attachments;
            const prevPendingSend = this._pendingSend;
            const prevDraft = VS.loadDraft('chat', this._sessionId);
            if (keptAttachments.length) { this._attachments = []; this._renderAttachments(); }
            this._textarea.value = String(text || '');
            const sent = this._send() !== false;
            if (keptAttachments.length) { this._attachments = keptAttachments; this._renderAttachments(); }
            this._textarea.value = keptText;
            this._pendingSend = prevPendingSend || null;
            if (keptText.trim()) {
              this._autoSize?.();
              VS.saveDraft('chat', this._sessionId, keptText);
            } else {
              VS.saveDraft('chat', this._sessionId, prevDraft);
            }
            return sent;
          }`;
        const DESIGN_MSG = '[VibeSpace design request] a dark pricing page for my side project';
        // ONE scenario, BOTH callers, the same empty box: the only difference
        // is the flag, so the leg proves what the flag is for.
        const twoCallers = (neuter) => `(() => {
          ${neuter ? 'window.__ci.sendText = ' + R7_SEND_TEXT + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = '';                                // an action button's box, and the dropdown's
          window.__ci.sendText('/compact');             // ① the ACTION caller (no flag = the default)
          const afterAction = { slot: window.__ci._pendingSend?.text ?? null, draft: VS.loadDraft('chat', 'sess-verbs') };
          const answer = window.__ci.sendText(${JSON.stringify(DESIGN_MSG)}, { carriesUserText: true });   // ② the DESIGN caller
          const out = { answer, afterAction, slot: window.__ci._pendingSend?.text ?? null,
            draft: VS.loadDraft('chat', 'sess-verbs'), box: ta.value, sent: window.__sent.length };
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();            // …the frame went into a half-open socket
          out.afterDead = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          ${neuter ? 'delete window.__ci.sendText;' : ''}
          ta.value = '';
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          VS.saveDraft('chat', 'sess-verbs', '');
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup(''));
        const twoCallersFixed = await evaljs(twoCallers(false));
        ok(`round-8: the ACTION still arms nothing from an empty box — the default is unchanged (${JSON.stringify(twoCallersFixed.afterAction)})`,
          twoCallersFixed.afterAction.slot === null && twoCallersFixed.afterAction.draft === '');
        ok(`round-8: …while the design request KEEPS the slot its send armed, because the brief is the user's (${JSON.stringify({ answer: twoCallersFixed.answer, slot: twoCallersFixed.slot, sent: twoCallersFixed.sent })})`,
          twoCallersFixed.answer === true && twoCallersFixed.slot === DESIGN_MSG && twoCallersFixed.sent === 2 && twoCallersFixed.box === '');
        ok(`round-8: …so a half-open socket hands the brief back with a notice instead of losing it (${JSON.stringify({ box: twoCallersFixed.afterDead.box.slice(0, 46), toast: twoCallersFixed.afterDead.toast.slice(0, 60) })})`,
          twoCallersFixed.afterDead.box === DESIGN_MSG && verdictOf(/restored to the input/.test(twoCallersFixed.afterDead.toast)));

        // NEGATIVE CONTROL: the round-7 body — one release for both callers.
        await evaljs(setup(''));
        const twoCallersNeutered = await evaljs(twoCallers(true));
        ok(`negative control: the round-7 release drops the design request's slot AND its pin (${JSON.stringify({ slot: twoCallersNeutered.slot, draft: twoCallersNeutered.draft })})`,
          twoCallersNeutered.slot === null && twoCallersNeutered.draft === '');
        ok(`…so the user's brief vanishes with the socket, with zero trace — the defect, reproduced (${JSON.stringify(twoCallersNeutered.afterDead)})`,
          twoCallersNeutered.afterDead.box === '' && twoCallersNeutered.afterDead.toast === '');

        // …and the OLDER send still wins over a user-authored payload: it is the
        // user's too, it is older, and it is what this send displaced.
        await evaljs(setup(''));
        const designOverOlder = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'a message the user just sent';
          window.__ci._send();                          // the USER's send — unconfirmed
          const answer = window.__ci.sendText(${JSON.stringify(DESIGN_MSG)}, { carriesUserText: true });
          const out = { answer, slot: window.__ci._pendingSend?.text ?? null, draft: VS.loadDraft('chat', 'sess-verbs') };
          window.__ci.setDisconnected(true); window.__ci.dropDoubt();
          out.afterDead = { box: ta.value, toast: document.getElementById('global-toasts')?.textContent || '' };
          window.__ci.setDisconnected(false);
          ta.value = '';
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          VS.saveDraft('chat', 'sess-verbs', '');
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`round-8: with an older unconfirmed send in flight the OLDER one keeps the slot and the pin (${JSON.stringify({ slot: designOverOlder.slot, draft: designOverOlder.draft })})`,
          designOverOlder.answer === true && designOverOlder.slot === 'a message the user just sent' && designOverOlder.draft === 'a message the user just sent');
        ok(`…and it is the one the dead socket restores (${JSON.stringify(designOverOlder.afterDead)})`,
          designOverOlder.afterDead.box === 'a message the user just sent' && verdictOf(/restored to the input/.test(designOverOlder.afterDead.toast)));

        // ── ROUND-8 (MINOR): THE `storeBefore` ARM IS FOR A SEND WITH NO TEXT.
        // Round-7 let ANY send clear the store when the value it displaced is
        // back there — but a send that pinned its own text can only prove
        // delivery of THAT, and a reappearing pre-send value (re-typed,
        // recalled with ArrowUp, re-pasted, or handed back by `sendText`) is
        // words that were never sent, sitting where the pin demonstrably is not.
        const R7_CONFIRM = `function () {                        // the round-7 body, verbatim
            const pending = this._pendingSend;
            if (!pending) return;
            this._pendingSend = null;
            const stored = VS.loadDraft('chat', this._sessionId);
            if (stored && stored !== pending.text && stored !== pending.storeBefore) return;
            VS.saveDraft('chat', this._sessionId, '');
          }`;
        const reappearScenario = (neuter) => `(() => {
          ${neuter ? 'window.__ci.confirmDelivery = ' + R7_CONFIRM + ';' : ''}
          const ta = document.querySelector('textarea');
          ta.value = 'a message I am sending now';
          window.__ci._send();                          // pins its own text; storeBefore = the draft it displaced
          const pinned = VS.loadDraft('chat', 'sess-verbs');
          const slot = { text: window.__ci._pendingSend?.text ?? null, storeBefore: window.__ci._pendingSend?.storeBefore ?? null };
          VS.saveDraft('chat', 'sess-verbs', 'the words I had drafted');   // the user types them again
          window.__ci.confirmDelivery();                // the server answers on the socket
          const out = { pinned, slot, after: VS.loadDraft('chat', 'sess-verbs') };
          ${neuter ? 'delete window.__ci.confirmDelivery;' : ''}
          ta.value = '';
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          VS.saveDraft('chat', 'sess-verbs', '');
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`;
        await evaljs(setup('the words I had drafted'));
        const reappear = await evaljs(reappearScenario(false));
        ok(`round-8 (setup): the send pins its own text and records what it displaced (${JSON.stringify(reappear)})`,
          reappear.pinned === 'a message I am sending now' && reappear.slot.text === 'a message I am sending now'
          && reappear.slot.storeBefore === 'the words I had drafted');
        ok(`round-8: the echo of a TEXT-carrying send does not delete a reappearing pre-send draft (${JSON.stringify(reappear.after)})`,
          reappear.after === 'the words I had drafted');
        await evaljs(setup('the words I had drafted'));
        const reappearNeutered = await evaljs(reappearScenario(true));
        ok(`negative control: the unscoped \`storeBefore\` arm empties the draft channel — the defect, reproduced (${JSON.stringify(reappearNeutered.after)})`,
          reappearNeutered.after === '');

        // …and the case the arm EXISTS for is untouched: a send with no text of
        // its own still clears what it displaced (the round-7 zombie draft).
        await evaljs(setup('text I deleted inside the debounce window'));
        const pinlessStillClears = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = '';
          window.__ci._attachments = ${ATTACH};
          window.__ci._renderAttachments();
          window.__ci._send();                          // an image with no words: pins nothing
          const slot = { text: window.__ci._pendingSend?.text ?? null, storeBefore: window.__ci._pendingSend?.storeBefore ?? null };
          window.__ci.confirmDelivery();
          const out = { slot, after: VS.loadDraft('chat', 'sess-verbs') };
          window.__ci._attachments = []; window.__ci._renderAttachments();
          window.__ci.hideTyping(); window.__ci._pendingSend = null;
          VS.saveDraft('chat', 'sess-verbs', '');
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          return out;
        })()`);
        ok(`round-8: the pinless (attachments-only) send still clears what it displaced — the scoping kept its own case (${JSON.stringify(pinlessStillClears)})`,
          pinlessStillClears.slot.text === '' && pinlessStillClears.slot.storeBefore === 'text I deleted inside the debounce window'
          && pinlessStillClears.after === '');

        await evaljs(`(() => { window.__ci.setQueue(window.__items, ${CODEX_VERBS}); document.querySelector('textarea').value = ''; window.__ci._pendingSend = null; document.getElementById('global-toasts')?.replaceChildren(); })()`);
      }
      // THE HEADER CONTROL is per harness, from the verb table — codex has
      // run-all, an ACP harness does not, and claude (2.369.354) gets the ACP answer.
      {
        const codexHead = await evaljs(`(() => { window.__ci.setQueue(window.__items, ${CODEX_VERBS}); return { runAll: !!document.querySelector('[data-queue-op="run-all"]'), steerAll: !!document.querySelector('[data-queue-op="steer-all"]'), runNow: document.querySelectorAll('[data-queue-op="run-now"]').length, grips: document.querySelectorAll('.chat-queue-grip').length }; })()`);
        ok(`codex: the header carries "Run all now" AND "Steer all", every row a run-now and a grip (${JSON.stringify(codexHead)})`, gateOf(codexHead.runAll) && gateOf(codexHead.steerAll) && codexHead.runNow === 3 && codexHead.grips === 3);
        const acpHead = await evaljs(`(() => { window.__ci.setQueue(window.__items, ${OPENCODE_VERBS}); return { runAll: !!document.querySelector('[data-queue-op="run-all"]'), steerAll: !!document.querySelector('[data-queue-op="steer-all"]'), runNow: document.querySelectorAll('[data-queue-op="run-now"]').length, grips: document.querySelectorAll('.chat-queue-grip').length, edits: document.querySelectorAll('[data-queue-op="edit"]').length }; })()`);
        ok(`an ACP harness gets NO run-all / steer-all / run-now (${JSON.stringify(acpHead)})`, !acpHead.runAll && !acpHead.steerAll && acpHead.runNow === 0);
        ok('…but it does get the reorder grips and the edit controls it really serves (peer excluded)', acpHead.grips === 3 && acpHead.edits === 2, JSON.stringify(acpHead));
        const claudeHead = await evaljs(`(() => { window.__ci.setQueue(window.__items, ${CLAUDE_VERBS}); const s = document.querySelector('.chat-queue-strip'); return { hidden: s.classList.contains('hidden'), runAll: !!document.querySelector('[data-queue-op="run-all"]'), steerAll: !!document.querySelector('[data-queue-op="steer-all"]'), runNow: document.querySelectorAll('[data-queue-op="run-now"]').length, steers: document.querySelectorAll('[data-queue-op="steer"]').length, grips: document.querySelectorAll('.chat-queue-grip').length, edits: document.querySelectorAll('[data-queue-op="edit"]').length, removes: document.querySelectorAll('[data-queue-op="remove"]').length }; })()`);
        // lane claude-steer-inject (2.369.361): claude's wrapper serves steer / steer-all — the ⚡ per held row hands it to the
        // running turn, «inject all» in the header; still no run-all / run-now
        ok(`claude (2.369.361): the strip shows grips, ✎ edit (peer excluded), ✕ remove, a ⚡ per row of the person's (B-f3d9 U3's follow: the peer's frame takes none — ONE gate) and «inject all» — and NO run-all / run-now (${JSON.stringify(claudeHead)})`, !claudeHead.hidden && !claudeHead.runAll && gateOf(claudeHead.steerAll) && claudeHead.runNow === 0 && claudeHead.steers === 2 && claudeHead.grips === 3 && claudeHead.edits === 2 && claudeHead.removes === 3);
      }
      // STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer, owner 2026-10-24): the server's draft op carries
      // `prepended`; the REAL ChatInput over the REAL StateSync lands only its prefix, in front of the LIVE box
      {
        const KEY = 'chat:sess-verbs';
        const putBack = (value, prepended, version) => `VS.getStateSync()._applyOp('drafts', { type: 'state-sync', store: 'drafts', op: 'set', key: ${JSON.stringify(KEY)}, value: ${JSON.stringify(value)}, version: ${version}, prepended: ${prepended} })`;
        // (a) over unsaved typing, focused, a selection inside it: every typed character kept, the caret shifted, ONE save
        const landed = await evaljs(`(() => {
          window.__ci.setQueue([], ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;
          ta.value = 'typed after Stop'; ta.focus(); ta.setSelectionRange(5, 9);
          window.__stateSets.length = 0;
          ${putBack('Q one\n\nold saved', 7, 900)};
          return { box: ta.value, sel: [ta.selectionStart, ta.selectionEnd], sets: window.__stateSets.filter((m) => m.type === 'state-set').map((m) => m.value), timer: window.__ci._draftTimer };
        })()`);
        ok(`⑪ put-back: the prefix lands IN FRONT of the unsaved box, the caret shifted by it, and ONE save of the merged box (${JSON.stringify(landed)})`, landed.box === 'Q one\n\ntyped after Stop' && landed.sel[0] === 12 && landed.sel[1] === 16 && landed.sets.length === 1 && landed.sets[0] === landed.box && landed.timer === null);
        // (b) nothing unsaved (the box held exactly what the store had): the box shows the value, NO save at all
        const idle = await evaljs(`(() => {
          const ta = document.querySelector('textarea');
          ta.value = 'base'; clearTimeout(window.__ci._draftTimer); window.__ci._draftTimer = null;   // the box holds exactly the stored draft
          window.__stateSets.length = 0;
          ${putBack('Q two\n\nbase', 7, 902)};
          return { box: ta.value, sets: window.__stateSets.filter((m) => m.type === 'state-set').length };
        })()`);
        ok(`⑪ put-back: an idle box (it held the stored draft) shows the merged value and saves NOTHING — no autosave storm across clients (${JSON.stringify(idle)})`, idle.box === 'Q two\n\nbase' && idle.sets === 0);
        // (c) an edit open on a dropped row: the put-back lands on the STASH, then the row goes (the emptied republish)
        // and the abandon path keeps the rewrite FIRST, the stash (the put-back, the original text in it) below it
        const abandon = await evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = '';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          ta.value = 'first, rewritten';
          ${putBack('first\n\nsecond\n\n', 15, 904)};
          const whileOpen = { box: ta.value, stash: window.__ci._editDraftBefore };
          window.__stateSets.length = 0;
          window.__ci.setQueue([], ${CODEX_VERBS});
          return { whileOpen, box: ta.value, saved: window.__stateSets.filter((m) => m.type === 'state-set').map((m) => m.value).pop() || null, editing: window.__ci._editingQueueId };
        })()`);
        ok(`⑪ put-back while editing: it lands on the edit's stash, never over the rewrite (${JSON.stringify(abandon.whileOpen)})`, abandon.whileOpen.box === 'first, rewritten' && abandon.whileOpen.stash === 'first\n\nsecond\n\n');
        ok(`⑪ …and when the row leaves, the rewrite is kept FIRST with the stash below it — box and draft agree (${JSON.stringify({ box: abandon.box, saved: abandon.saved })})`, abandon.box === 'first, rewritten\n\nfirst\n\nsecond\n\n' && abandon.saved === abandon.box && abandon.editing === null);
        await evaljs(`(() => { document.getElementById('global-toasts')?.replaceChildren(); })()`);
        // (d) OP-AWARE: a pending edit (its frame is out) answered by a Stop's `remove ok:true` for the same row keeps the
        // rewrite — before, it resolved as "saved" and the box went back to the pre-edit draft (the rewrite lost)
        const opAware = async (verb) => evaljs(`(() => {
          window.__ci.setQueue(window.__items, ${CODEX_VERBS});
          const ta = document.querySelector('textarea');
          ta.value = 'the draft before';
          document.querySelector('[data-queue-op="edit"][data-queue-id="q1"]').click();
          ta.value = 'first, edited';
          window.__ci._send();
          const pending = !!window.__ci._pendingEdit;
          window.__ci.setQueueOpResult('q1', true, '', ${JSON.stringify(verb)});
          const after = { pending, box: ta.value, editing: window.__ci._editingQueueId };
          window.__ci.setQueue([], ${CODEX_VERBS});
          after.final = ta.value;
          return after;
        })()`);
        const viaRemove = await opAware('remove');
        ok(`⑪ a pending edit answered by Stop's remove ok:true keeps the rewrite (the gone outcome — merged with the stash when the row leaves) (${JSON.stringify(viaRemove)})`, viaRemove.pending === true && viaRemove.box === 'first, edited' && viaRemove.editing === 'q1' && verdictOf(viaRemove.final.startsWith('first, edited')));
        const viaEdit = await opAware('edit');
        ok(`⑪ CONTROL: the edit's OWN ok result still means saved — the box goes back to the pre-edit draft (${JSON.stringify(viaEdit)})`, viaEdit.pending === true && viaEdit.box === 'the draft before' && viaEdit.editing === null);
        // (e) 主开发 r11526 (2) + r11530 — THE OTHER STATE, where the real composer meets the real class (built ONCE, here): a page whose
        // drafts' FIRST read failed (held unread, B-96af), the person typed, a Stop puts the queue back. The read is pulled at once; it
        // fails — the queue strip says where the messages are, the box holds only the typed text; at the join the put-back stands in
        // front, once, the caret moved by it, and the sentence is gone
        const other = await evaljs(`(async () => {
          const realFetch = window.__realFetch, isSync = (u) => String(u && u.url ? u.url : u).startsWith('/api/sync/');
          let answer = null, asked = 0;
          window.fetch = (u, o) => { if (!isSync(u)) return realFetch(u, o); asked++; return Promise.resolve(answer ? new Response(JSON.stringify(answer), { status: 200, headers: { 'Content-Type': 'application/json' } }) : new Response('<!doctype html><p>no hub here', { status: 404, headers: { 'Content-Type': 'text/html' } })); };
          await VS.initStateSync({ onGlobal(){}, onStateChange(){}, send: (m) => window.__stateSets.push(m) });   // its FIRST read fails
          const sync = VS.getStateSync(), s = sync.stores.drafts;
          const atStart = { unread: !!s.unread, failed: !!(s.unread && s.unread.failed), saw: !!s.saw };
          clearTimeout(s.reaskT); s.reaskT = null;   // the leg says when reads come (the page's own step would ask again in 5 s)
          const host = document.createElement('div'); document.body.appendChild(host);
          const ci2 = new VS.ChatInput({ send(){} }, 'sess-other', { onSend(){}, onInterrupt(){}, onQueueOp(){} });
          host.appendChild(ci2.element);
          ci2.setQueue([{ id: 'o1', msgId: 'mo1', preview: 'queued one', text: 'queued one', kind: 'user' }], ${CODEX_VERBS});
          const ta = ci2.element.querySelector('textarea'), strip = ci2.element.querySelector('.chat-queue-strip'), line = ci2.element.querySelector('.chat-queue-kept');   // r11558 T5: the line is its own node beside the strip
          ta.value = 'typed while unread'; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
          clearTimeout(ci2._draftTimer); ci2._draftTimer = null; VS.saveDraft('chat', 'sess-other', ta.value);   // its 300 ms autosave, now
          const typedKept = !!(s.typedWhileUnread && s.typedWhileUnread.get('chat:sess-other') === 'typed while unread');
          ci2.setQueue([], ${CODEX_VERBS});   // Stop: the queue's row goes …
          const askedBefore = asked;
          sync._applyOp('drafts', { type: 'state-sync', store: 'drafts', op: 'set', key: 'chat:sess-other', value: ${JSON.stringify('queued one\n\n')}, version: 7, prepended: 12 });   // … and the hub's put-back arrives
          await new Promise((r) => setTimeout(r, 80));   // the pulled read answers: a failure (no hub here)
          const whileFailed = { pulled: asked - askedBefore, box: ta.value, shown: !line.classList.contains('hidden'), said: (line.textContent || '').trim() };
          // r11558 T4: a composer of this conversation made AFTER the mark is set (a second window opened later) shows it at its FIRST draw
          const host2 = document.createElement('div'); document.body.appendChild(host2);
          const ci2b = new VS.ChatInput({ send(){} }, 'sess-other', { onSend(){}, onInterrupt(){}, onQueueOp(){} });
          host2.appendChild(ci2b.element);
          const line2 = ci2b.element.querySelector('.chat-queue-kept');
          const secondWindow = { shown: !!line2 && !line2.classList.contains('hidden'), said: line2 ? (line2.textContent || '').trim() : '' };
          host2.remove();
          // r11536 (3): a row queued while the sentence stands — both show; when it leaves, the sentence stands alone again
          ci2.setQueue([{ id: 'o2', msgId: 'mo2', preview: 'queued since', text: 'queued since', kind: 'user' }], ${CODEX_VERBS});
          const withRow = { rows: strip.querySelectorAll('.chat-queue-item').length, rowText: (strip.textContent || '').trim(), said: (line.textContent || '').trim(), shown: !line.classList.contains('hidden'), sameNode: ci2.element.querySelector('.chat-queue-kept') === line };
          ci2.setQueue([], ${CODEX_VERBS});
          const rowGone = { rows: strip.querySelectorAll('.chat-queue-item').length, shown: !line.classList.contains('hidden'), said: (line.textContent || '').trim(), sameNode: ci2.element.querySelector('.chat-queue-kept') === line };
          answer = { data: { 'chat:sess-other': ${JSON.stringify('queued one\n\n')} }, version: 7 };   // the hub's whole state, when a read can bring it
          await sync.init('drafts');   // the store asked again, as its next step does
          await new Promise((r) => setTimeout(r, 80));
          const joined = { box: ta.value, sel: [ta.selectionStart, ta.selectionEnd], shown: !line.classList.contains('hidden') };
          host.remove();
          return { atStart, typedKept, whileFailed, secondWindow, withRow, rowGone, joined };
        })()`);
        const SAID11 = 'The queued messages are kept: they come back into the box, in front of what you typed, as soon as your saved drafts can be read';
        ok(`⑪ (e) r11526 (2) / r11530 the other state: a page whose drafts' first read failed, the person typed (kept on the page), a Stop puts the queue back — ONE read pulled at once; it fails: the queue strip says where the messages are, the box holds only the typed text (${JSON.stringify({ atStart: other.atStart, typedKept: other.typedKept, whileFailed: other.whileFailed })})`,
          other.atStart.unread && other.atStart.failed && !other.atStart.saw && other.typedKept && other.whileFailed.pulled === 1 && other.whileFailed.box === 'typed while unread' && other.whileFailed.shown && other.whileFailed.said.includes(SAID11));
        ok(`⑪ (e) r11536 (3) a row queued while the sentence stands: the row AND the sentence show; when the row leaves, the sentence stands alone (${JSON.stringify({ withRow: other.withRow, rowGone: other.rowGone })})`,
          other.withRow.rows === 1 && other.withRow.rowText.includes('queued since') && other.withRow.shown && other.withRow.said.includes(SAID11) && other.rowGone.rows === 0 && other.rowGone.shown && other.rowGone.said.includes(SAID11));
        ok(`⑪ (e) r11558 T5 the line is ONE node that lives while the state lasts — the same node through a row queued and gone (a screen reader says it once) (${JSON.stringify({ withRow: other.withRow.sameNode, rowGone: other.rowGone.sameNode })})`, other.withRow.sameNode === true && other.rowGone.sameNode === true);
        ok(`⑪ (e) r11558 T4 a composer of the conversation made AFTER the mark is set (a second window opened later) shows the line at its FIRST draw (${JSON.stringify(other.secondWindow)})`, other.secondWindow.shown && other.secondWindow.said.includes(SAID11));
        ok(`⑪ (e) …at the join the put-back stands IN FRONT of the typed text, once, ONE blank line between (r11558 T7), the caret moved by it, and the sentence is gone (${JSON.stringify(other.joined)})`,
          other.joined.box === 'queued one\n\ntyped while unread' && other.joined.box.split('queued one').length === 2 && other.joined.sel[0] === 30 && other.joined.sel[1] === 30 && !other.joined.shown);
        // (f) 主开发 r11558 T6 — A PUT-BACK NEWER THAN A RE-ASKED READ's REPLY, arriving while that read is out, through the real composer: the
        // join takes it as the kept op; replayed after the snapshot with its prefix length (the road before this cure) it lands the words in
        // the box TWICE. The cure: an op of a key typed here is decided by the join, never replayed. And a box that begins with those very words keeps them, once (row B-fea9: src/queue-putback.js landDraft), so the replay below does no harm any more
        // either: the red control is that rule's copy without this guard
        const twice = await evaljs(`(async () => {
          const realFetch = window.__realFetch, isSync = (u) => String(u && u.url ? u.url : u).startsWith('/api/sync/');
          let reply = null, release = null;
          window.fetch = (u, o) => { if (!isSync(u)) return realFetch(u, o); if (reply) { const a = reply; return new Promise((r) => { release = () => r(new Response(JSON.stringify(a), { status: 200, headers: { 'Content-Type': 'application/json' } })); }); } return Promise.resolve(new Response('<!doctype html><p>no hub here', { status: 404, headers: { 'Content-Type': 'text/html' } })); };
          await VS.initStateSync({ onGlobal(){}, onStateChange(){}, send: (m) => window.__stateSets.push(m) });   // its first read fails
          const sync = VS.getStateSync(), s = sync.stores.drafts; clearTimeout(s.reaskT); s.reaskT = null;
          const host = document.createElement('div'); document.body.appendChild(host);
          const ci3 = new VS.ChatInput({ send(){} }, 'sess-twice', { onSend(){}, onInterrupt(){}, onQueueOp(){} });
          host.appendChild(ci3.element);
          const ta = ci3.element.querySelector('textarea');
          ta.value = 'hello'; clearTimeout(ci3._draftTimer); ci3._draftTimer = null; VS.saveDraft('chat', 'sess-twice', ta.value);   // typed here while unread (the hub's own draft is «hello» too)
          reply = { data: { 'chat:sess-twice': 'hello' }, version: 8 };   // the re-asked read's reply — OLDER than the put-back below
          const out = sync.init('drafts');   // the store asked again: its read is OUT
          await new Promise((r) => setTimeout(r, 30));
          const op = { type: 'state-sync', store: 'drafts', op: 'set', key: 'chat:sess-twice', value: ${JSON.stringify('Q twice\n\nhello')}, version: 9, prepended: 9 };
          sync._applyOp('drafts', { ...op });   // a Stop's put-back, NEWER than that reply, while it is out
          if (release) release(); await out; await new Promise((r) => setTimeout(r, 80));
          const box = ta.value;
          sync._applyOp('drafts', { ...op });   // the replay that the road before this cure made after the snapshot
          const replayed = ta.value; host.remove();
          return { box, times: box.split('Q twice').length - 1, replayed, op };
        })()`);
        ok(`⑪ (f) r11558 T6 a put-back NEWER than a re-asked read's reply, arriving while it is out, stands in the box ONCE — the join decides the kept op, which is never replayed after the snapshot (${JSON.stringify({ box: twice.box, times: twice.times })})`, twice.times === 1 && twice.box === 'Q twice\n\nhello');
        const LANDS = 'src/queue-putback.js', unguarded = MUTQ.load(LANDS, editAnchor(fs.readFileSync(path.join(REPO, LANDS), 'utf8'), 'if (whole && (cur === whole || cur.startsWith(prefix))) return {', 'if (false) return {', LANDS), 'lands-twice'), again = unguarded.landDraft({ current: twice.box, incoming: twice.op.value, prepended: twice.op.prepended });
        ok(`…and replayed all the same it stands there once: the box has those very words at its head already (${JSON.stringify(twice.replayed)})`, twice.replayed === twice.box);
        ok(`RED CONTROL (that replay, on a copy of the landing rule without this guard): the prefix lands again — the words TWICE in the box (${JSON.stringify(again)})`, again.value.split('Q twice').length - 1 === 2);
        await evaljs(`(() => { window.__ci.setQueue(window.__items, ${CODEX_VERBS}); document.querySelector('textarea').value = ''; document.getElementById('global-toasts')?.replaceChildren(); })()`);
      }
    } catch (e) {
      ok('the browser leg of ⑪ ran', false, String(e.message || e).slice(0, 400));
    } finally {
      try { ws?.close(); } catch { }
      try { chrome.kill('SIGKILL'); } catch { }
      try { srv.close(); } catch { }
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
    }
  }
}

// ⑫ HISTORY HYGIENE (no commit of the branch carries conflict markers — a clean final tree hides an unbisectable middle) — MOVED to the fast scripts/test-branch-markers.mjs — lane bl-chat-c, 主开发 r7328: it judges git history and needs no browser; its range is read from the head's own history (from the cut of the version it stands on), never from a remote ref whose staleness set this suite's seconds

// ⑨ THE STEER-ALL BUBBLES (owner 2026-09-07: "我刚才在那个codex session里全给插入
// 了，但是我只能看到我最后插入的一条消息"). Twenty-five queued submissions were
// steered into the running turn and ONE bubble appeared — the only one this
// wrapper had typed. The queue belongs to the THREAD and survives a
// Terminate+Resume; the app-server's own carrier for an inherited submission
// entering the turn (`item/completed {item:{type:'userMessage', clientId}}`)
// had no branch in the wrapper. This leg owns the REBUILD half: what those
// records must render to after a reload. (The LIVE half — the real wrapper
// against a stub app-server that hands it an inherited queue — is
// test-codex-p2-wrapper ⑥.)
console.log('— ⑨ steered messages: one bubble each, live and after a reload');
{
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
  const { mergeCodexRecords, recordFingerprint, userTwinKeys, userRecordIdentity, codexRecordIdentity, userContentKey, retractionIdOf } = require(path.join(REPO, 'src/codex-session-store.js'));
  const rollout = fs.readFileSync(path.join(REPO, 'scripts/fixtures/codex-steer-all-rollout.jsonl'), 'utf8')
    .split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
  const userRecs = rollout.filter((r) => r.type === 'response_item' && r.payload.type === 'message' && r.payload.role === 'user');
  const twins = rollout.filter((r) => r.type === 'event_msg' && r.payload.type === 'item_completed' && r.payload.item?.type === 'UserMessage');

  // THE FIXTURE IS THE SHAPE, not a convenience: a redacted copy of the owner's
  // 07:38:44-45 window (keys, ordering, ~40ms cadence).
  ok('the fixture is the rollout shape: 12 consecutive user records in ONE turn, each with its item_completed UserMessage twin', userRecs.length === 12 && twins.length === 12, `${userRecs.length}/${twins.length}`);
  ok('…and NOT ONE `user_message` event for them — the queued path emits one, the steered path does not, which is why that carrier could not be reused',
    !rollout.some((r) => r.type === 'event_msg' && r.payload.type === 'user_message'));
  ok('every twin carries the submission\'s clientId (the ONLY identity the steered path publishes)', verdictOf(twins.every((r) => typeof r.payload.item.client_id === 'string' && r.payload.item.client_id)));

  const bodies = (mm) => mm.messages.filter((m) => m.role === 'user').map((m) => (m.content || []).map((c) => c.text || '').join(''));
  const feed = (records) => { const mm = new CodexMessageManager('rb'); for (const r of records) mm.processLive(r); return mm; };

  // (a) THE ROLLOUT ALONE — a reload of a session whose buffer has rotated away
  {
    const mm = feed(mergeCodexRecords(rollout, []));
    const b = bodies(mm);
    ok(`ROLLOUT ALONE: 12 user records → 12 bubbles (${b.length})`, b.length === 12, JSON.stringify(b.map((x) => x.slice(0, 22))));
    ok('in queue order, each exactly once', verdictOf(b.every((x, i) => x.includes(`steered message ${i + 1} `))), JSON.stringify(b.map((x) => x.slice(0, 26))));
    ok('the developer hooks message after each one is never a bubble', !b.some((x) => /developer message/.test(x)));
    // THE ROUTING PIN: the twin is a DECIDED skip in the normalizer, not a
    // silent drop — a kind that is neither routed nor listed fires telemetry.
    ok('`item_completed:UserMessage` is an EXPLICIT skip in the normalizer (its response_item already rendered the bubble) — never an unknown record',
      gateOf(CodexMessageManager.ITEM_COMPLETED_SKIPPED_TYPES.has('UserMessage')) && ![...CodexMessageManager._seenUnknownRecords].some((k) => /UserMessage/i.test(k)),
      JSON.stringify([...CodexMessageManager._seenUnknownRecords]));
  }

  // (b) THE REAL REBUILD: the wrapper's own bubbles (written when each steer
  // landed, carrying `webui_queue_id`) PLUS codex's copies of the same twelve.
  const ourCopies = userRecs.map((r, i) => ({
    timestamp: new Date(Date.parse(r.timestamp) - 42000).toISOString(),   // the steers landed 42s before the commits (measured)
    type: 'response_item',
    payload: { type: 'message', role: 'user', content: r.payload.content, webui_queue_id: `inh-${i + 1}` },
  }));
  {
    const merged = mergeCodexRecords(rollout, ourCopies);
    const mm = feed(merged);
    const b = bodies(mm);
    ok(`REBUILD: 24 records for 12 messages → 12 bubbles (${b.length})`, b.length === 12, JSON.stringify(b.map((x) => x.slice(0, 22))));
    ok('still in queue order', verdictOf(b.every((x, i) => x.includes(`steered message ${i + 1} `))), JSON.stringify(b.map((x) => x.slice(0, 26))));
    const users = mm.messages.filter((m) => m.role === 'user');
    ok('the surviving copy is OURS, so every bubble keeps the queue id its chip joins on', verdictOf(users.every((m, i) => m.webuiMsgId === `inh-${i + 1}`)), JSON.stringify(users.map((m) => m.webuiMsgId)));
    // NEGATIVE CONTROL — the shipped-before algorithm: the fingerprint kept
    // `webui_queue_id` inside the payload, so ours and codex's copy of one
    // message were strangers.
    const preFixFp = (r, turn) => {
      if (r.type === 'response_item' && r.payload?.type === 'message' && r.payload.role === 'user' && r.payload.webui_queue_id) {
        const moved = { ...r.payload, webui_queue_id: undefined, kept_queue_id: r.payload.webui_queue_id };
        return recordFingerprint({ ...r, payload: moved }, turn);   // = the key a NON-stripped marker produced
      }
      return recordFingerprint(r, turn);
    };
    ok('the control only differs where the fix does: for a record with no webui marker it IS the shipped fingerprint',
      preFixFp(rollout[2], 't') === recordFingerprint(rollout[2], 't'));
    const preFixMerge = (hist, live) => {
      const seen = new Set(); const out = []; let turn = 'prelude';
      for (const r of [...hist, ...live].map((x, i) => ({ x, i, t: Date.parse(x.timestamp) || 0 })).sort((p, q) => (p.t - q.t) || (p.i - q.i)).map((p) => p.x)) {
        if (r.type === 'turn_context') turn = r.payload?.turn_id || turn;
        const fp = preFixFp(r, turn);
        if (fp && seen.has(fp)) continue;
        if (fp) seen.add(fp);
        out.push(r);
      }
      return out;
    };
    const before = bodies(feed(preFixMerge(rollout, ourCopies)));
    ok(`NEGATIVE CONTROL: without the marker strip the same 24 records render 24 bubbles — every steered message twice (${before.length})`, before.length === 24, before.length);
  }

  // (c) THE ID-KEYED TWIN — the second defect the owner's own session carried:
  // every message TYPED here rendered twice after a reload (3/3 in the live
  // buffer + rollout of the owner's own thread), because our copy keys on
  // the webui msgId and codex's on its content.
  const typed = (n, text, extra = {}) => ({ timestamp: new Date(Date.parse('2026-09-07T09:00:00.000Z') + n).toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: `m-${n}`, content: [{ type: 'input_text', text }], ...extra } });
  const codexCopy = (n, text, turn = 'turn-A') => ({ timestamp: new Date(Date.parse('2026-09-07T09:00:10.000Z') + n).toISOString(), type: 'response_item', payload: { type: 'message', id: `msg_c${n}`, role: 'user', content: [{ type: 'input_text', text }], internal_chat_message_metadata_passthrough: { turn_id: turn } } });
  const tc = (id, atMs) => ({ timestamp: new Date(Date.parse('2026-09-07T09:00:00.000Z') + atMs).toISOString(), type: 'turn_context', payload: { turn_id: id } });
  {
    const mm = feed(mergeCodexRecords([tc('turn-A', -1000), codexCopy(1, 'run the tests again')], [typed(1, 'run the tests again')]));
    ok('A TYPED message and codex\'s own commit copy are ONE bubble after a reload (they used to be two — measured on the owner\'s real session)', bodies(mm).length === 1, JSON.stringify(bodies(mm)));
    ok('…and the surviving copy is ours, so the Queued/Steered chip still joins', mm.messages.find((m) => m.role === 'user')?.webuiMsgId === 'm-1');
    // the QUEUED path puts the two copies in DIFFERENT turns (ours at send
    // time, codex's in the turn that drained it) — a turn-scoped content key
    // would not have collided, which is why the claim is turn-independent
    const drained = mergeCodexRecords([tc('turn-A', -1000), tc('turn-B', 5000), codexCopy(2, 'and deploy it', 'turn-B')], [typed(2, 'and deploy it')]);
    ok('the DRAINED path too: our copy in the turn it was typed in, codex\'s in the turn that ran it → still ONE bubble', bodies(feed(drained)).length === 1, JSON.stringify(bodies(feed(drained))));
  }
  // (d) NO COALESCING: two DISTINCT submissions of the SAME text are two
  // messages — the reason the claim is COUNTED and the id key is not simply
  // replaced by the content key.
  {
    const recs = mergeCodexRecords([tc('turn-A', -1000), codexCopy(3, 'go on'), codexCopy(4, 'go on')], [typed(3, 'go on'), typed(4, 'go on')]);
    const mm = feed(recs);
    ok('two identical-text sends inside one turn stay TWO bubbles (n claims in, n twins consumed)', bodies(mm).length === 2, JSON.stringify(bodies(mm)));
    ok('…each keeping its own id', mm.messages.filter((m) => m.role === 'user').map((m) => m.webuiMsgId).join(',') === 'm-3,m-4');
  }
  // (e) FORWARD ONLY. A codex-side record that arrives BEFORE any claim must
  // survive: letting a late claim swallow an earlier record would DELETE an old
  // message from history the moment its text was typed again after the buffer
  // had rotated away.
  {
    const early = { ...codexCopy(5, 'same words twice'), timestamp: '2026-09-07T08:00:00.000Z' };
    const mm = feed(mergeCodexRecords([tc('turn-A', -1000), early, codexCopy(6, 'same words twice')], [typed(6, 'same words twice')]));
    ok('an OLD codex-side bubble whose text is typed again later is never deleted (the claim looks forward only)', bodies(mm).length === 2, JSON.stringify(bodies(mm)));
  }
  // (e2) A FALSY webui id is not an identity: the wrapper writes
  // `webui_msg_id: msg.msgId || ''`, so a frame that arrives without a msgId
  // produced a copy that keyed on a payload codex's copy could never match.
  {
    const empty = { timestamp: '2026-09-07T09:20:00.000Z', type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: '', content: [{ type: 'input_text', text: 'no msgid here' }] } };
    const theirs = { timestamp: '2026-09-07T09:20:00.400Z', type: 'response_item', payload: { type: 'message', id: 'msg_e', role: 'user', content: [{ type: 'input_text', text: 'no msgid here' }], internal_chat_message_metadata_passthrough: { turn_id: 'turn-A' } } };
    ok('an empty webui id keys exactly like the bare record — one bubble, not two', bodies(feed(mergeCodexRecords([tc('turn-A', -1000), theirs], [empty]))).length === 1);
  }

  // (f) REGRESSION GUARDS on the two neighbours of this rule.
  {
    const text = 'Message from session "beta" (via vibespace-msg) — please quote this back';
    const mine = { timestamp: '2026-09-07T09:10:00.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }], webui_peer: { name: 'beta', body: 'please quote this back' } } };
    const theirs = { timestamp: '2026-09-07T09:10:00.500Z', type: 'response_item', payload: { type: 'message', id: 'msg_peer', role: 'user', content: [{ type: 'input_text', text }], internal_chat_message_metadata_passthrough: { turn_id: 'turn-peer' } } };
    const users = feed(mergeCodexRecords([theirs], [mine])).messages.filter((m) => m.role === 'user');
    ok('a delivered peer message is still ONE labelled card after a rebuild', users.length === 1 && users[0].originKind === 'peer-message' && users[0].peerFrom === 'beta', JSON.stringify(users.map((m) => [m.originKind, m.peerFrom])));
    // …and an INHERITED item is not "typed here": most of the owner's 25 were
    // agent-to-agent messages, so peer detection still runs on our new record.
    const inheritedPeer = feed([{ timestamp: '2026-09-07T09:11:00.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Message from session "gamma" (via vibespace-msg) — inherited peer' }], webui_queue_id: 'inh-peer' } }]).messages.find((m) => m.role === 'user');
    ok('a steered INHERITED peer message keeps its labelled card AND carries the queue id (a webui_msg_id would have made it an anonymous "You" bubble)',
      inheritedPeer?.originKind === 'peer-message' && inheritedPeer.webuiMsgId === 'inh-peer', JSON.stringify([inheritedPeer?.originKind, inheritedPeer?.webuiMsgId]));
  }
  // (g) WHAT EACH COPY IS KEYED BY. Round 1 keyed the inherited bubble on its
  // CONTENT so codex's copy would collapse onto it — which silently deleted the
  // second of two same-text steers (round 2, (j1) below). Every user record is
  // now keyed by the id of the SUBMISSION it carries — ours by the webui/queue
  // id, codex's by its own `msg_…` — and the ours↔codex pair is retired by the
  // content CLAIM instead. The marker still stays out of the NORMALIZER's id
  // hash, so live and rebuilt agree whichever copy survives.
  {
    const marked = { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'x' }], webui_queue_id: 'inh-9', webui_queue_via: 'steered' } };
    const bare = { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'x' }] } };
    const codexOwn = { type: 'response_item', payload: { type: 'message', id: 'msg_1', role: 'user', content: [{ type: 'input_text', text: 'x' }] } };
    const marked2 = { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'x' }], webui_queue_id: 'inh-10', webui_queue_via: 'steered' } };
    ok('merge fingerprint: an inherited bubble keys by the app-server cid — a SUBMISSION id, never its text',
      recordFingerprint(marked, 't') === 't:response_item:user:inh-9' && recordFingerprint(marked, 't') !== recordFingerprint(marked2, 't'),
      [recordFingerprint(marked, 't'), recordFingerprint(marked2, 't')]);
    ok('…and codex\'s own copy keys by the id IT minted, in its own namespace', recordFingerprint(codexOwn, 't') === 't:response_item:user#codex:msg_1' && recordFingerprint(bare, 't') !== recordFingerprint(codexOwn, 't'));
    ok('codexRecordIdentity: codex\'s id when it has one, empty for the pre-0.15x records that carry none (they keep the content key)',
      codexRecordIdentity(codexOwn.payload) === 'msg_1' && codexRecordIdentity(bare.payload) === '');
    ok('normalizer recordKey: both copies mint the SAME message id, so live and rebuilt agree whichever survives', CodexMessageManager.recordKey(marked) === CodexMessageManager.recordKey(bare) && CodexMessageManager.recordKey(codexOwn) === CodexMessageManager.recordKey(bare));
    ok('userRecordIdentity names every SUBMISSION-id spelling — webui_queue_id included (it IS the cid a previous wrapper minted)',
      userRecordIdentity(marked.payload) === 'inh-9' && userRecordIdentity({ webui_msg_id: 'm1' }) === 'm1' && userRecordIdentity({ client_msg_id: 'c1' }) === 'c1' && userRecordIdentity(bare.payload) === '');
    ok('userTwinKeys: ours-vs-codex is decided by OUR markers, never by codex\'s fields', userTwinKeys(marked).ours === true && userTwinKeys(bare).ours === false && userTwinKeys(codexOwn).ours === false);
    // `late` = "the app-server had already persisted its own copy when this
    // record was written" — ONE reader-facing marker, set by every producer of
    // ours that writes after the commit (the drained item/completed twin, the
    // idle peer path). The forensic `webui_queue_via` label is NOT the contract:
    // reading it would have made the rule queue-only, and the peer idle path
    // (measured by test-peer-msg-card) doubles the moment it is.
    ok('…and `late` is decided by webui_after_commit, not by which producer\'s label a record carries',
      userTwinKeys(marked).late === false
      && userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'user', content: [], webui_queue_id: 'i', webui_queue_via: 'drained', webui_after_commit: true } }).late === true
      && userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'user', content: [], webui_peer: { name: 'b' }, webui_after_commit: true } }).late === true
      && userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'user', content: [], webui_queue_id: 'i', webui_queue_via: 'drained' } }).late === false
      && userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: 'm', content: [] } }).late === false && userTwinKeys(bare).late === false);
    // COMPAT RUNG: a PEER copy is late-capable with or without the marker —
    // every wrapper shipped before it wrote the idle-path record (which lands
    // after turn/start committed codex's copy) unmarked, and those buffers live
    // on inside sessions that are running right now. The queue bubble needs no
    // such rung: no unmarked one was ever released.
    ok('…and an UNMARKED peer copy is late-capable anyway (a running wrapper\'s buffer predates the marker)',
      userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'user', content: [], webui_peer: { name: 'b' } } }).late === true);
    ok('…and a non-user record is not its business', userTwinKeys({ type: 'response_item', payload: { type: 'message', role: 'assistant', content: [] } }) === null && userTwinKeys({ type: 'event_msg', payload: {} }) === null);
  }


  // (h2) A STEER LANDS MID-STREAM, so its bubble must not close the reply it
  // was steered INTO. Finalizing there cut the agent's message in two — the
  // 2.368.16 fragmentation the peer branch already avoids — and a steer-all
  // would have done it once per item. A TYPED record finalizes where no turn
  // runs: it begins one. While one runs it went into it, or waits behind it, and
  // closes nothing either (主开发 r19400; test-codex-said-once ⑦).
  {
    const midStream = (marker, runs = true) => {
      const mm = new CodexMessageManager('mid');
      const at = () => new Date().toISOString();
      if (runs) { mm.processLive({ timestamp: at(), type: 'turn_context', payload: { turn_id: 't1', model: 'm' } }); mm.processLive({ timestamp: at(), type: 'event_msg', payload: { type: 'task_started', turn_id: 't1' } }); }   // (in the order the wrapper writes them)
      mm.processLive({ timestamp: at(), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'm1', delta: 'first half ' } });
      mm.processLive({ timestamp: at(), type: 'response_item', payload: { type: 'message', role: 'user', ...marker, content: [{ type: 'input_text', text: 'steered mid-stream' }] } });
      mm.processLive({ timestamp: at(), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'm1', delta: 'second half' } });
      return mm.messages.filter((m) => m.role === 'assistant');
    };
    const inh = midStream({ webui_queue_id: 'inh-1' });
    ok('a steered bubble does NOT fragment the streaming reply it was injected into (2.368.16 class)', inh.length === 1 && (inh[0].content || []).map((c) => c.text).join('') === 'first half second half', JSON.stringify(inh.map((m) => (m.content || []).map((c) => c.text).join(''))));
    ok('…nor does a line the person typed into the running turn; one that BEGINS a turn still finalizes the open streams', midStream({ webui_msg_id: 'm-1' }).length === 1 && midStream({ webui_msg_id: 'm-1' }, false).length === 2);
  }

  // (i) IN A REAL BROWSER: the same messages, rendered by the REAL renderer
  // into a REAL document. The owner's report is a COUNT of what is on screen,
  // so the last hop is measured rather than argued — nothing between the
  // normalizer and the DOM merges two bubbles into one.
  {
    const CHROME9 = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
    if (!CHROME9) {
      console.log('  SKIP: no chrome/chromium on this box — the DOM half of ⑨ did not run');
    } else {
      // the LIVE shape: the wrapper's twelve records, then the steer results
      // that chip them — exactly the frames the ws layer feeds the client.
      const live = new CodexMessageManager('live');
      for (const r of ourCopies) live.processLive(r);
      for (let i = 1; i <= 12; i++) live.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_op_result', op: 'steer', id: `iq${i}`, msg_id: `inh-${i}`, ok: true, batch: 'steer-all' } });
      const liveUsers = live.messages.filter((m) => m.role === 'user');
      ok('LIVE (normalizer): twelve steered bubbles, each chipped by its queue_op_result',
        liveUsers.length === 12 && liveUsers.filter((m) => m.queueState === 'steered').length === 12, JSON.stringify(liveUsers.map((m) => [m.webuiMsgId, m.queueState])));

      const http = await import('node:http');
      const net = await import('node:net');
      const { spawn } = await import('node:child_process');
      const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
      const WebSocket = require('ws');
      const sleep9 = (ms) => new Promise((r) => setTimeout(r, ms));
      // freePort is scratch.mjs's — 主开发 r14070: the helper's pick (scratch.mjs: the band, claimed for this process's life)
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vs-steerdom-${process.pid}-`));
      const bundle = path.join(tmp, 'renderers.iife.js');
      const bvStub = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'bv' })); b.onLoad({ filter: /.*/, namespace: 'bv' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
      await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/chat-renderers.js')], bundle: true, format: 'iife', globalName: 'VS', platform: 'browser', target: 'es2022', outfile: bundle, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [bvStub] });
      const js = fs.readFileSync(bundle, 'utf8').replace(/<\/script/gi, '<\\/script');
      const css = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8').replace(/<\/style/gi, '<\\/style');
      const html = `<!doctype html><meta charset="utf-8"><title>steer</title><style>${css}</style><body><div id="list"></div></body><script>${js}</script>`;
      const port = await freePort(), cdpPort = await freePort();
      const srv = http.createServer((_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); }).listen(port, '127.0.0.1');
      const chrome = spawn(CHROME9, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--no-sandbox', '--disable-gpu',
        '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${tmp}/chrome`, 'about:blank'], { env: chromeScrub(tmp), stdio: 'ignore' });
      let cws = null;
      try {
        let target = null;
        for (let i = 0; i < 120 && !target; i++) {
          try { target = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((x) => x.type === 'page'); } catch {}
          if (!target) await sleep9(250);
        }
        if (!target) throw new Error('chrome never exposed a CDP page target');
        cws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
        await new Promise((r, j) => { cws.on('open', r); cws.on('error', j); });
        let seq = 0; const pend = new Map();
        cws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
        const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cws.send(JSON.stringify({ id, method, params })); });
        const evaljs = async (expr) => {
          const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
          if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
          return r.result?.result?.value;
        };
        await cdp('Runtime.enable'); await cdp('Page.enable');
        await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
        for (let i = 0; i < 80; i++) { if (await evaljs('!!(window.VS && window.VS.ChatRenderers)').catch(() => false)) break; await sleep9(150); }
        const out = await evaljs(`(() => {
          const list = document.getElementById('list');
          const msgs = ${JSON.stringify(liveUsers)};
          const r = new VS.ChatRenderers({ ws: { send() {} }, sessionId: 'sess-steer', app: null, backend: 'codex', compact: false,
            messageList: list, onQueueChipClick: () => {}, getQueueCaps: () => ({ queue: true, steer: true, queueOps: true }) });
          for (const m of msgs) { const el = r.renderUserMsg(m); if (el) list.appendChild(el); }
          const bubbles = [...list.querySelectorAll(':scope > .chat-msg')];
          // B-f3d9 U3 (record 3656, 主开发 r10543 line 4): A FRAME's CARD WEARS ITS QUEUE STATE FROM ITS FIRST DRAW — a state mark only, no
          // press, no acts (src/lib/chat-renderers.js _frameChip, applyQueueChip: the card's own originKind 'peer-message'). The leg judges
          // EACH bubble by its kind (主开发 r11176), never the list's whole count: a «You» bubble wears exactly one Steered chip, the
          // person's; a frame card exactly one chip of the frame's kind, which cannot be pressed and carries no acts
          const judge = (root) => {
            const you = [...root.querySelectorAll(':scope > .chat-msg-user')], frames = [...root.querySelectorAll(':scope > .chat-peer-message')];
            const chipsOf = (b) => [...b.querySelectorAll('.chat-queue-chip')];
            const youOk = you.filter((b) => { const c = chipsOf(b); return c.length === 1 && c[0].dataset.queueState === 'steered' && !c[0].classList.contains('chat-queue-chip-frame') && /Steered/.test(c[0].textContent || ''); }).length;
            const frameOk = frames.filter((b) => { const c = chipsOf(b); return c.length === 1 && c[0].classList.contains('chat-queue-chip-frame') && c[0].dataset.queueState === 'steered' && c[0].disabled === true && typeof c[0].onclick !== 'function' && !b.querySelector('.chat-undelivered-acts'); }).length;
            return { you: you.length, youOk, frames: frames.length, frameOk, ok: you.length === 10 && frames.length === 2 && youOk === 10 && frameOk === 2 };
          };
          // its reds, PLANTED in a copy of the drawn list (the drawn list itself untouched)
          const planted = (fn) => { const c = list.cloneNode(true); fn(c); return judge(c); };
          const chipIn = (c, kind) => c.querySelector(':scope > ' + kind + ' .chat-queue-chip');
          return {
            bubbles: bubbles.length,
            plain: list.querySelectorAll(':scope > .chat-msg-user').length,
            peers: list.querySelectorAll(':scope > .chat-peer-message').length,
            chips: list.querySelectorAll('.chat-queue-chip').length,
            steeredChips: [...list.querySelectorAll('.chat-queue-chip')].filter((c) => c.dataset.queueState === 'steered').length,
            chipText: (list.querySelector('.chat-queue-chip')?.textContent || '').trim(),
            texts: bubbles.map((b) => (b.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40)),
            bodies: bubbles.map((b) => (b.textContent || '').replace(/\\s+/g, ' ').trim()),
            visible: bubbles.filter((b) => getComputedStyle(b).display !== 'none').length,
            judged: judge(list),
            reds: {
              youNone: planted((c) => chipIn(c, '.chat-msg-user').remove()),
              youTwo: planted((c) => { const x = chipIn(c, '.chat-msg-user'); x.parentElement.appendChild(x.cloneNode(true)); }),
              frameNone: planted((c) => chipIn(c, '.chat-peer-message').remove()),
              framePressed: planted((c) => { const x = chipIn(c, '.chat-peer-message'); x.disabled = false; x.onclick = () => {}; }),
            },
          };
        })()`);
        ok(`BROWSER: twelve steered messages are twelve bubbles on screen (${out?.bubbles})`, !!out && out.bubbles === 12, JSON.stringify(out?.texts));
        ok('ten "You" bubbles and the two agent-to-agent ones as labelled peer cards — inherited items are not all "typed here"', out.plain === 10 && out.peers === 2, JSON.stringify([out.plain, out.peers]));
        ok('all twelve are actually displayed', out.visible === 12, String(out.visible));
        ok('no two bubbles carry the same text — nothing merged them', new Set(out.texts).size === 12, JSON.stringify(out.texts));
        // a peer card leads with its sender head, so the ORDER is read from the
        // body — the two agent-to-agent items sit in their queue positions too
        ok('and they are in queue order (peer cards included, read from the body under their sender head)',
          verdictOf(out.bodies.every((t2, i) => t2.includes(`steered message ${i + 1} `))), JSON.stringify(out.texts));
        ok(`every "You" bubble wears exactly one Steered chip, the person's (${out.judged.youOk}/${out.judged.you}); each agent-to-agent card exactly one chip of the frame's kind — a state mark: no press, no acts (${out.judged.frameOk}/${out.judged.frames}; B-f3d9 U3, record 3656: a frame's card wears its queue state from its first draw) — "${out.chipText}"`,
          gateOf(out.judged.you === 10 && out.judged.frames === 2) && verdictOf(out.judged.ok && /Steered/.test(out.chipText)), JSON.stringify(out.judged));
        ok(`RED, both ways, each planted in a copy of the drawn list: a "You" bubble with no chip (${!out.reds.youNone.ok}) or with two (${!out.reds.youTwo.ok}); a frame card with no chip (${!out.reds.frameNone.ok}) or with one that can be pressed (${!out.reds.framePressed.ok})`,
          verdictOf(!out.reds.youNone.ok && !out.reds.youTwo.ok && !out.reds.frameNone.ok && !out.reds.framePressed.ok), JSON.stringify(out.reds));
      } catch (e) {
        ok('the ⑨ browser leg ran', false, String(e.message || e).slice(0, 300));
      } finally {
        try { cws?.close(); } catch {}
        try { chrome.kill('SIGKILL'); } catch {}
        try { srv.close(); } catch {}
        try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
      }
    }
  }

  // ((h) the wrapper side, by construction — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

  // (j) ROUND 2 — the defects an adversarial verifier reproduced against (a)-(h)
  // above, each with a NEGATIVE CONTROL that runs the same scenario through the
  // shipped code MINUS the clause that fixes it. The controls are patched copies
  // of the REAL modules, never hand-written imitations: an imitation agrees with
  // whatever I believe the old code did (2.369.44 lesson), and every patch here
  // asserts it matched, so a control that silently patched nothing is red.
  {
    const patchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-steer-ctl-'));
    let ctlSeq = 0;
    const loadPatched = (rel, patches) => {
      let src = read(rel).replace(/require\('\.\/([^']+)'\)/g, (m, p) => `require(${JSON.stringify(path.join(REPO, 'src', p))})`);
      for (const [from, to] of patches) {
        if (!src.includes(from)) throw new Error(`negative control did not match in ${rel}: ${String(from).slice(0, 70)}`);
        src = src.replace(from, to);
      }
      const file = path.join(patchDir, `ctl-${++ctlSeq}-` + path.basename(rel));
      fs.writeFileSync(file, src);
      return require(file);
    };
    // how the several tellings of one conversation are merged stands in src/codex-merge.js, and the store hands it on: a fault is sown there, and what comes of it is read at the store's own door, as the hub reads it
    const mergeBy = (patches) => {
      const at = `require(${JSON.stringify(path.join(REPO, 'src', 'codex-merge.js'))})`; loadPatched('src/codex-merge.js', patches);
      return loadPatched('src/codex-session-store.js', [[at, `require(${JSON.stringify(path.join(patchDir, `ctl-${ctlSeq}-codex-merge.js`))})`]]);
    };
    const T = Date.parse('2026-09-07T09:00:00.000Z');
    const turn = (id, ms) => ({ timestamp: new Date(T + ms).toISOString(), type: 'turn_context', payload: { turn_id: id } });
    const mine = (extra, text, ms) => ({ timestamp: new Date(T + ms).toISOString(), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text }], ...extra } });
    const theirs = (id, text, ms, tid = 'turn-A') => ({ timestamp: new Date(T + ms).toISOString(), type: 'response_item', payload: { type: 'message', ...(id ? { id } : {}), role: 'user', content: [{ type: 'input_text', text }], internal_chat_message_metadata_passthrough: { turn_id: tid } } });
    const bubbles = (records) => { const mm = new CodexMessageManager('r2'); for (const r of records) mm.processLive(r); return mm.messages.filter((m) => m.role === 'user').map((m) => (m.content || []).map((c) => c.text || '').join('')); };
    const steered = (cid, text, ms) => mine({ webui_queue_id: cid, webui_queue_via: 'steered' }, text, ms);
    const drained = (cid, text, ms) => mine({ webui_queue_id: cid, webui_queue_via: 'drained', webui_after_commit: true }, text, ms);

    // (j1) THE MAJOR: two INHERITED items with the SAME text steered into one
    // turn. Live they are two bubbles; round 1 keyed the bubble on its CONTENT,
    // so the rebuild dropped the second — a steered message deleted, and live
    // and reload disagreeing, in the scenario this whole section exists for.
    // ('continue', 'go on', identical agent-to-agent notices — a 25-item queue
    // makes this ordinary.)
    {
      const live = [steered('inh-1', 'go on', 1000), steered('inh-2', 'go on', 1100)];
      const rollout = [turn('turn-A', 0), theirs('msg_1', 'go on', 43000), theirs('msg_2', 'go on', 43100)];
      ok('LIVE: two same-text steers are two bubbles', bubbles(live).length === 2, bubbles(live));
      ok('REBUILD: …and still two after a reload, each once', bubbles(mergeCodexRecords(rollout, live)).length === 2, bubbles(mergeCodexRecords(rollout, live)));
      const users = (() => { const mm = new CodexMessageManager('r2'); for (const r of mergeCodexRecords(rollout, live)) mm.processLive(r); return mm.messages.filter((m) => m.role === 'user'); })();
      ok('…both keeping their own queue id, so each chip joins its own row', users.map((m) => m.webuiMsgId).join(',') === 'inh-1,inh-2', users.map((m) => m.webuiMsgId));
      // NEGATIVE CONTROL — the shipped store with round 1's keying restored:
      // every user record keyed by CONTENT (the queue id out of the
      // submission-id list, codex's own id not in the key, the two producers
      // sharing one namespace). It deletes the second steered message.
      const contentKeyed = [
        ["  return payload.webui_msg_id || payload.webuiMsgId || payload.client_msg_id || payload.clientMsgId\n    || payload.webui_queue_id || payload.webuiQueueId || '';",
          "  return payload.webui_msg_id || payload.webuiMsgId || payload.client_msg_id || payload.clientMsgId || '';"],
        ["      const codexId = codexRecordIdentity(payload);\n      if (codexId) return `${turnId}:response_item:user#codex:${codexId}`;", ''],
        ['      return `${turnId}:response_item:user#${userRecordIsOurs(payload) ? \'ours\' : \'codex\'}:${userContentKey(payload) || \'\'}`;', ''],
      ];
      const ctl = mergeBy(contentKeyed);
      ok('NEGATIVE CONTROL: with round 1\'s content keying the same records rebuild to ONE bubble', bubbles(ctl.mergeCodexRecords(rollout, live)).length === 1, bubbles(ctl.mergeCodexRecords(rollout, live)));
    }

    // (j2) THE SAME LOSS WITH NO BUFFER AT ALL — codex's own records. A user
    // submission's identity is the id its producer minted, never its text:
    // MEASURED on the local rollout corpus (89 files, 572 user records), the
    // turn-scoped content key deleted 133 real messages on reload, every
    // collision carrying a different `id` AND a different `create_time` — 133
    // distinct submissions, zero genuine duplicates.
    {
      const rollout = [turn('turn-A', 0), theirs('msg_1', 'X', 1000), theirs('msg_2', 'Y', 1100), theirs('msg_3', 'X', 1200)];
      ok('ROLLOUT ALONE: two distinct submissions of the same text in one turn stay two bubbles, in order', bubbles(mergeCodexRecords(rollout, [])).join('|') === 'X|Y|X', bubbles(mergeCodexRecords(rollout, [])));
      const ctl = mergeBy([[
        "      const codexId = codexRecordIdentity(payload);\n      if (codexId) return `${turnId}:response_item:user#codex:${codexId}`;",
        '',
      ]]);
      ok("NEGATIVE CONTROL: without codex's own id in the key, the third record is deleted on reload", ctl.mergeCodexRecords(rollout, []).filter((r) => r.payload?.role === 'user').length === 2, bubbles(ctl.mergeCodexRecords(rollout, [])));
      // …and a fork replay (the SAME record in two files, sharing codex's id)
      // must still collapse — the reason the key may not simply become "content
      // plus position". Real fork chains reuse the parent's ids (measured 4/4
      // and 9/9 on local rollouts).
      const parent = [turn('turn-A', 0), theirs('msg_1', 'X', 1000)];
      ok('…while a fork replaying its parent record (same id, two files) is still ONE bubble', bubbles(mergeCodexRecords(parent, [theirs('msg_1', 'X', 1000)])).length === 1);
    }

    // (j3) WHICH PRODUCER WROTE OUR COPY decides how the pair is retired,
    // because they sit on opposite sides of codex's own record in time. A steer
    // lands ~42s before the commit (ours claims, codex's copy consumes); a
    // DRAINED item is only ever announced by the item/completed twin, which
    // arrives after codex has already persisted its record — so that copy of
    // ours yields instead, or the bubble doubles.
    {
      const rollout = [turn('turn-A', 0), theirs('msg_1', 'do it', 5000)];
      ok('DRAIN: codex\'s record first, our late twin 1ms later → ONE bubble', bubbles(mergeCodexRecords(rollout, [drained('inh-1', 'do it', 5001)])).length === 1);
      ok('NEGATIVE CONTROL: the same records with our copy marked \'steered\' (a producer-blind marker) → TWO', bubbles(mergeCodexRecords(rollout, [steered('inh-1', 'do it', 5001)])).length === 2);
      ok('…and a drained bubble whose codex record has not been flushed yet still renders (it yields only to a copy that EXISTS)',
        bubbles(mergeCodexRecords([turn('turn-A', 0)], [drained('inh-1', 'do it', 5001)])).length === 1);
      ok('…and it never yields to an identical message from ANOTHER turn (the pair is always inside the turn that committed it)',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_0', 'do it', 1000), turn('turn-B', 20000), theirs('msg_1', 'do it', 25000)], [drained('inh-1', 'do it', 25001)])).length === 2);
      ok('STEER keeps its 42s-early claim: ours survives with its chip, codex\'s commit copy is dropped',
        verdictOf((() => { const mm = new CodexMessageManager('r2'); for (const r of mergeCodexRecords([turn('turn-A', 0), theirs('msg_1', 'do it', 43000)], [steered('inh-1', 'do it', 1000)])) mm.processLive(r); const u = mm.messages.filter((m) => m.role === 'user'); return u.length === 1 && u[0].webuiMsgId === 'inh-1'; })()));
    }

    // (j4) THE CLAIM LEDGER vs THE DUPLICATE CHECK. A claim that is never
    // retired DELETES an unrelated message later — the failure the forward-only
    // rule exists to prevent, arriving through the back door.
    {
      const live = [steered('inh-1', 'run the tests', 1000), mine({ webui_msg_id: 'm1' }, 'run the tests', 1100)];
      const rollout = [turn('turn-A', 0), theirs('msg_1', 'run the tests', 43000), theirs('msg_2', 'run the tests', 43100),
        turn('turn-B', 90000), theirs('msg_3', 'run the tests', 91000, 'turn-B')];
      ok('a codex-only message in a LATER turn survives a rebuild that also carries two copies of ours', bubbles(mergeCodexRecords(rollout, live)).length === 3, bubbles(mergeCodexRecords(rollout, live)));
      // The structural reason: ours and codex's copies never share a fingerprint
      // namespace, so `seen` can only ever collapse one producer's own record.
      const ourBare = { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'q' }], webui_msg_id: '' } };
      const theirBare = { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'q' }] } };
      ok('…and with NEITHER side carrying an id, the two producers still key apart (a duplicate is a fact only within one producer)',
        recordFingerprint(ourBare, 't') !== recordFingerprint(theirBare, 't') && gateOf(/user#ours:/.test(recordFingerprint(ourBare, 't'))) && verdictOf(/user#codex:/.test(recordFingerprint(theirBare, 't'))),
        [recordFingerprint(ourBare, 't'), recordFingerprint(theirBare, 't')]);
      ok('…yet that pair is still ONE bubble after a rebuild — the claim retires it, not a shared key',
        bubbles(mergeCodexRecords([turn('turn-A', 0), { ...theirBare, timestamp: new Date(T + 5000).toISOString() }], [{ ...ourBare, timestamp: new Date(T + 1000).toISOString() }])).length === 1);
      // The pre-0.15x shape is the one place a "duplicate" is INFERRED from
      // content; there the inferred duplicate must still retire the claim it
      // stands for, or the leak deletes the later message.
      const legacy = (text, ms, tid = 'turn-A') => theirs(null, text, ms, tid);
      const legacyRollout = [turn('turn-A', 0), legacy('ship it', 9000), legacy('ship it', 9100), turn('turn-B', 60000), legacy('ship it', 61000, 'turn-B')];
      const legacyLive = [mine({ webui_peer: { name: 'b', body: 'ship it' } }, 'ship it', 1000), mine({ webui_msg_id: 'm1' }, 'ship it', 1100)];
      ok('LEGACY (id-less records): a claim standing for a content-inferred duplicate is retired, so no message is deleted',
        bubbles(mergeCodexRecords(legacyRollout, legacyLive)).length === 3, bubbles(mergeCodexRecords(legacyRollout, legacyLive)));
      const ctl4 = mergeBy([[
        '      const dup = userTwinKeys(record);\n      if (dup && !dup.ours && !codexRecordIdentity(record.payload || {})) {\n        const at = claimAt(dup.contentKey);\n        if (at >= 0) consume(dup.contentKey, at);\n      }\n',
        '',
      ]]);
      ok('NEGATIVE CONTROL: without that retirement the leaked claim eats the turn-B message', ctl4.mergeCodexRecords(legacyRollout, legacyLive).filter((r) => r.payload?.role === 'user').length === 2);
      // …and an EXACT duplicate (same codex id in two sources) must NOT eat a
      // claim: there the duplicate is a fact, and consuming one would render a
      // later distinct submission twice.
      ok('an id-carrying duplicate leaves the ledger alone (2 sends of one text → 2 bubbles, not 3)',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_1', 'go', 9000), theirs('msg_1', 'go', 9000), theirs('msg_2', 'go', 30000)],
          [mine({ webui_msg_id: 'm1' }, 'go', 1000), mine({ webui_msg_id: 'm2' }, 'go', 1100)])).length === 2);
    }

    // (j5) A BUBBLE THAT DOES NOT CLOSE THE TURN'S STREAMS MUST NOT HIDE THEM
    // from the finalizer either. The inherited record deliberately skips
    // _finalizeStreaming (it lands mid-turn), but it was still a hard `break` in
    // that function's backward scan, so a reply left open when the turn ended
    // stayed 'streaming' forever — a phantom spinner on a dead, read-only
    // conversation. Every attach runs this path.
    {
      const deadTurn = (marker) => [
        { timestamp: new Date(T).toISOString(), type: 'event_msg', payload: { type: 'task_started', turn_id: 't1' } },
        { timestamp: new Date(T + 100).toISOString(), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'm1', delta: 'half a reply' } },
        marker('inh-1', 'steer one', 200), marker('inh-2', 'steer two', 300), marker('inh-3', 'steer three', 400),
      ];
      const statuses = (records, Manager = CodexMessageManager) => { const mm = new Manager('dead'); mm.convertHistory(records); return mm.messages.map((m) => `${m.role}:${m.status}`); };
      ok('a reply the wrapper never closed is COMPLETE after a rebuild, not a phantom spinner', statuses(deadTurn(steered)).join(',') === 'assistant:complete,user:complete,user:complete,user:complete', statuses(deadTurn(steered)));
      ok('…exactly as it already was for a typed send', statuses(deadTurn((id, text, ms) => mine({ webui_msg_id: id }, text, ms))).join(',') === 'assistant:complete,user:complete,user:complete,user:complete');
      const ctl5 = loadPatched('src/codex-message-manager.js', [[
        "      if (m.role === 'user' && m.originKind !== 'peer-message' && !m.midTurn) break;",
        "      if (m.role === 'user' && m.originKind !== 'peer-message') break;",
      ], [
        '    for (const id of [...this.streamingAgentMessages.values(), ...(includeReasoning ? this.streamingReasoningMessages.values() : [])]) {',
        '    for (const id of []) {',
      ]]);
      ok('NEGATIVE CONTROL: without the mid-turn exemption, and the open ones closed by name, the same records leave the reply streaming forever', statuses(deadTurn(steered), ctl5.CodexMessageManager)[0] === 'assistant:streaming');
      // …and the exemption must not resurrect the fragmentation it replaced:
      // a steered bubble still does NOT close the reply it was injected into.
      const midStream = (marker) => {
        const mm = new CodexMessageManager('mid');
        mm.processLive({ timestamp: new Date(T).toISOString(), type: 'event_msg', payload: { type: 'task_started', turn_id: 't1' } });
        mm.processLive({ timestamp: new Date(T + 10).toISOString(), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'm1', delta: 'first half ' } });
        mm.processLive(marker('inh-1', 'steered mid-stream', 20));
        mm.processLive({ timestamp: new Date(T + 30).toISOString(), type: 'event_msg', payload: { type: 'agent_message_delta', item_id: 'm1', delta: 'second half' } });
        return mm.messages.filter((m) => m.role === 'assistant');
      };
      ok('the steered bubble still does not fragment the reply it was injected into (2.368.16 class)', midStream(steered).length === 1 && (midStream(steered)[0].content || []).map((c) => c.text).join('') === 'first half second half');
      ok('…and the flag rides only the inherited bubble, never a typed one', verdictOf((() => {
        const mm = new CodexMessageManager('flag');
        mm.processLive(steered('inh-1', 'a', 0)); mm.processLive(mine({ webui_msg_id: 'm1' }, 'b', 10));
        const u = mm.messages.filter((m) => m.role === 'user');
        return u[0].midTurn === true && !u[1].midTurn;
      })()));
    }

    // ((j6) the producer census — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

    // (j8) ROUND 3 — THE TWIN THAT COULD NEVER COLLAPSE: an ATTACHMENT. The
    // two producers of our own user record spelled the content differently —
    // handleInput hand-rolled `[...attachments, text]` while what codex
    // PERSISTS is what `encodeUserInput` SENT, i.e. text first — so every
    // message with an image rendered TWICE after a reload, in the one branch
    // round 2's comment claimed was "BYTE-IDENTICAL to codex's own rollout
    // copy". MEASURED on the local corpus (97 rollout files, 5489 user
    // records): 0 records start with an `input_image`, every `input_text`
    // block is exactly {type,text}, and 34 of the 40 `input_image` blocks
    // carry a third key `detail` that only codex writes.
    {
      const IMG = 'data:image/png;base64,iVBORw0KGgo=';
      const IMG2 = 'data:image/png;base64,ZZZBORw0KGgo=';
      const imgOurs = (id, text, url, ms, order = 'codex') => ({
        timestamp: new Date(T + ms).toISOString(), type: 'response_item',
        payload: { type: 'message', role: 'user', webui_msg_id: id,
          content: order === 'codex'
            ? [{ type: 'input_text', text }, { type: 'input_image', image_url: url }]
            : [{ type: 'input_image', image_url: url }, { type: 'input_text', text }] },
      });
      const imgTheirs = (id, text, url, ms, extra = {}) => ({
        timestamp: new Date(T + ms).toISOString(), type: 'response_item',
        payload: { type: 'message', id, role: 'user',
          content: [{ type: 'input_text', text }, { type: 'input_image', image_url: url, ...extra }],
          internal_chat_message_metadata_passthrough: { turn_id: 'turn-A' } },
      });
      const roll = [turn('turn-A', 0), imgTheirs('msg_i1', 'look at this', IMG, 5000, { detail: 'auto' })];
      ok('an IMAGE + text message is ONE bubble after a reload (both producers now spell the content the same way, and codex\'s own `detail` is out of the key)',
        bubbles(mergeCodexRecords(roll, [imgOurs('m-i1', 'look at this', IMG, 1000)])).length === 1,
        bubbles(mergeCodexRecords(roll, [imgOurs('m-i1', 'look at this', IMG, 1000)])));
      ok('the text-only control on the identical scaffold is unchanged', bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_i0', 'look at this', 5000)], [mine({ webui_msg_id: 'm-i0' }, 'look at this', 1000)])).length === 1);
      // NEGATIVE CONTROL ① — the ORDER: the hand-rolled attachments-first
      // spelling the wrapper used before this round, against the same codex
      // copy. Two bubbles: this is the defect, reproduced.
      ok('NEGATIVE CONTROL: our copy written attachments-FIRST (the old spelling) never collapses — two bubbles for one message',
        bubbles(mergeCodexRecords(roll, [imgOurs('m-i1', 'look at this', IMG, 1000, 'ours')])).length === 2);
      // NEGATIVE CONTROL ② — `detail`: the same records through a store whose
      // block normalisation is patched out.
      const ctl8 = mergeBy([[
        '  if (Array.isArray(bare.content)) bare.content = bare.content.map(normalizeUserContentBlock);\n', '',
      ]]);
      ok('NEGATIVE CONTROL: without normalising the image block, codex\'s own `detail` alone splits the pair',
        bubbles(ctl8.mergeCodexRecords(roll, [imgOurs('m-i1', 'look at this', IMG, 1000)])).length === 2);
      // …and the normalisation must not COLLAPSE two different images: only
      // the fields codex adds are dropped, never the ones that identify it.
      ok('two sends of the same caption with DIFFERENT images stay two bubbles',
        bubbles(mergeCodexRecords([turn('turn-A', 0), imgTheirs('msg_i2', 'same caption', IMG, 5000, { detail: 'auto' }), imgTheirs('msg_i3', 'same caption', IMG2, 5100, { detail: 'auto' })],
          [imgOurs('m-i2', 'same caption', IMG, 1000), imgOurs('m-i3', 'same caption', IMG2, 1100)])).length === 2);
      ok('userContentKey: an image block is compared on {type,image_url}, and a different url is a different key',
        userContentKey({ type: 'message', role: 'user', content: [{ type: 'input_image', image_url: IMG, detail: 'auto' }] })
          === userContentKey({ type: 'message', role: 'user', content: [{ type: 'input_image', image_url: IMG }] })
        && userContentKey({ type: 'message', role: 'user', content: [{ type: 'input_image', image_url: IMG }] })
          !== userContentKey({ type: 'message', role: 'user', content: [{ type: 'input_image', image_url: IMG2 }] }));
      // ((j8) the two content-spelling wiring pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    }

    // (j9) ROUND 3 — A CLAIM WHOSE TWIN NEVER ARRIVES. Our copy is written
    // BEFORE the submission reaches the app-server, so there are sends that
    // never become a user message at all: a wrapper-served slash command
    // (/compact, /review, /model, /effort — answered by the wrapper itself), an
    // RPC that throws, and a queued item Stop or the user removes before it
    // runs. Round 2 retired a claim only when a DUPLICATE codex record was
    // short-circuited by `seen`; a claim whose twin never existed leaked, and
    // the leaked claim later DELETED a legitimate codex-only record of the same
    // text — round-2 finding ④ through a second back door.
    // THE RULE (round 4): EVERY such case says so OUT OF LINE — the
    // `webui_user_retracted` event, which names the submission by identity (the
    // text can be megabytes of data URL). Round 3 also had a write-time
    // declaration (`webui_no_commit`) for the case the wrapper knows in
    // advance, and it was INERT: a typed message has TWO copies of ours — the
    // wrapper's and the SERVER's preview (CodexAdapter._buildUserPreview →
    // session.buffer, ws-handler) — under the same webui_msg_id, the preview
    // lands FIRST and therefore wins the fingerprint, so the claim was always
    // made under the UNMARKED record. Only a marker on EVERY copy could have
    // worked, and only the wrapper knows which texts are its own slash
    // commands. An id names the submission, and both copies carry the id.
    {
      const noCommit = (id, text, ms) => mine({ webui_msg_id: id, webui_no_commit: true }, text, ms);
      const retract = (id, ms, reason = 'thread/queue/add failed: boom') => ({ timestamp: new Date(T + ms).toISOString(), type: 'event_msg', payload: { type: 'webui_user_retracted', msg_id: id, reason } });
      // ① the slash command, ON THE PRODUCTION SCAFFOLD: the server's preview
      // record (built here by the REAL adapter from one real client frame, as
      // ws-handler builds it) + the wrapper's own copy + the retraction, in
      // turn A; a codex-only '/compact' of the same text in turn B (another
      // client, or the same words after the buffer rotated). Both must render.
      const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
      const preview = (id, text, ms) => ({ ...CodexAdapter._buildUserPreview(text, id), timestamp: new Date(T + ms).toISOString() });
      const slashRoll = [turn('turn-A', 0), turn('turn-B', 60000), theirs('msg_s1', '/compact', 91000, 'turn-B')];
      const slashOurs = [preview('m-s1', '/compact', 900), mine({ webui_msg_id: 'm-s1' }, '/compact', 1000), retract('m-s1', 1010, 'served by the wrapper as a slash command')];
      ok('a wrapper-served /compact never reaches the app-server, so its claim is WITHDRAWN — a later codex-only record of the same text survives',
        bubbles(mergeCodexRecords(slashRoll, slashOurs)).length === 2,
        bubbles(mergeCodexRecords(slashRoll, slashOurs)));
      ok('…and the two copies of ours are still ONE bubble (the preview wins the fingerprint, the wrapper\'s copy folds into it)',
        bubbles(mergeCodexRecords([turn('turn-A', 0)], slashOurs)).length === 1,
        bubbles(mergeCodexRecords([turn('turn-A', 0)], slashOurs)));
      ok('NEGATIVE CONTROL (data): drop the retraction and the leaked claim deletes the turn-B message',
        bubbles(mergeCodexRecords(slashRoll, slashOurs.slice(0, 2))).length === 1);
      // THE ROUND-4 FINDING ITSELF, reproduced against ROUND 3's OWN READER
      // (rebuilt here by patch, so the claim is what r3 shipped). Same code,
      // two scaffolds: r3's leg (wrapper record only) is green, and the
      // production one (the server preview in front of it) deletes the turn-B
      // message — the marker is unreachable because it is not on the copy that
      // claims. A write-time declaration cannot work while a second producer
      // writes the same submission first.
      const ctl9a = mergeBy([[
        '    claims: ours,\n', '    claims: ours && payload.webui_no_commit !== true,\n',
      ]]);
      const r3bubbles = (records) => { const mm = new CodexMessageManager('r3-reader'); for (const r of records) mm.processLive(r); return mm.messages.filter((m) => m.role === 'user').map((m) => (m.content || []).map((c) => c.text || '').join('')); };
      ok('round 3\'s reader, on round 3\'s scaffold (wrapper record only): the marker works — 2 bubbles',
        r3bubbles(ctl9a.mergeCodexRecords(slashRoll, [noCommit('m-s1', '/compact', 1000)])).length === 2);
      ok('THE FINDING: round 3\'s reader on the PRODUCTION scaffold (server preview first) — the marker is inert and the turn-B message is deleted',
        r3bubbles(ctl9a.mergeCodexRecords(slashRoll, [preview('m-s1', '/compact', 900), noCommit('m-s1', '/compact', 1000)])).length === 1,
        r3bubbles(ctl9a.mergeCodexRecords(slashRoll, [preview('m-s1', '/compact', 900), noCommit('m-s1', '/compact', 1000)])));
      // ② the send whose RPC threw, retracted out of line — the SAME scenario
      // an arbitrarily long time later (turn A → turn Z), because the claim
      // ledger is turn-independent by design.
      const farRoll = [turn('turn-A', 0), turn('turn-Z', 600000), theirs('msg_z1', 'continue', 900000, 'turn-Z')];
      const failed = [mine({ webui_msg_id: 'm-f1' }, 'continue', 1000), retract('m-f1', 1500)];
      ok('a send whose RPC threw is RETRACTED, so the codex-only "continue" in a much later turn survives',
        bubbles(mergeCodexRecords(farRoll, failed)).length === 2, bubbles(mergeCodexRecords(farRoll, failed)));
      ok('NEGATIVE CONTROL (data): the same records WITHOUT the retraction event — the leaked claim eats the turn-Z message',
        bubbles(mergeCodexRecords(farRoll, [failed[0]])).length === 1);
      const ctl9b = mergeBy([[
        '    const retractedId = retractionIdOf(record);\n    if (retractedId) {\n      const key = oursByIdentity.get(retractedId);\n      const at = key ? userClaims.get(key).findIndex((c) => c.id === retractedId) : -1;\n      if (at >= 0) userClaims.get(key).splice(at, 1);\n    }\n', '',
      ]]);
      ok('NEGATIVE CONTROL (code): a store that ignores the retraction event deletes it too',
        ctl9b.mergeCodexRecords(farRoll, failed).filter((r) => r.payload?.role === 'user').length === 1);
      // ③ THE RETRACTION IS NOT A BLANKET OFF-SWITCH. It withdraws ONE claim,
      // by identity; everything else about the pair rule stands.
      ok('a normal send still collapses with codex\'s commit copy (the retraction only touches the record it names)',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_n1', 'ship it', 5000), theirs('msg_n2', 'other', 5100)],
          [mine({ webui_msg_id: 'm-n1' }, 'ship it', 1000), mine({ webui_msg_id: 'm-n2' }, 'other', 1100), retract('m-n2', 1200)])).length === 3);
      ok('…a retraction naming an id we never emitted is a no-op',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_u1', 'unrelated', 5000)], [mine({ webui_msg_id: 'm-u1' }, 'unrelated', 1000), retract('nobody', 1500)])).length === 1);
      // …and the ledger may not go NEGATIVE: two DIFFERENT retractions naming
      // one record (a remove that raced the Stop sweep, say — same id, two
      // reasons, so `seen` cannot fold them) must withdraw ONE claim, leaving
      // the next legitimate send's claim intact. (An identical retraction from
      // two sources is folded by the fingerprint before it is ever counted.)
      ok('…and two retractions of one record never go negative — the next send\'s twin still collapses',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_d2', 'twice', 30000)],
          [mine({ webui_msg_id: 'm-d1' }, 'twice', 1000), retract('m-d1', 1100, 'removed from the queue before it ran'), retract('m-d1', 1200, 'dropped by Stop before it ran'), mine({ webui_msg_id: 'm-d2' }, 'twice', 2000)])).length === 2,
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_d2', 'twice', 30000)],
          [mine({ webui_msg_id: 'm-d1' }, 'twice', 1000), retract('m-d1', 1100, 'removed from the queue before it ran'), retract('m-d1', 1200, 'dropped by Stop before it ran'), mine({ webui_msg_id: 'm-d2' }, 'twice', 2000)])));
      ok('…and the SAME retraction arriving from two sources is folded by the fingerprint, not counted twice',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_e2', 'echo', 30000)],
          [mine({ webui_msg_id: 'm-e1' }, 'echo', 1000), retract('m-e1', 1100), retract('m-e1', 1100), mine({ webui_msg_id: 'm-e2' }, 'echo', 2000)])).length === 2);
      // ④ THE BUBBLE STAYS. A retraction is a fact about the CLAIM ledger, not
      // about the message: the user really did send that text, and the
      // task_failed notice is what reports the failure.
      ok('the retracted message keeps its own bubble (the record is never dropped)',
        bubbles(mergeCodexRecords([turn('turn-A', 0)], [mine({ webui_msg_id: 'm-b1' }, 'never landed', 1000), retract('m-b1', 1500)])).join('') === 'never landed');
      ok('…and the retraction event itself renders NOTHING — a NAMED skip, never an unknown record',
        gateOf(CodexMessageManager.SKIPPED_EVENT_TYPES.has('webui_user_retracted'))
        && ![...CodexMessageManager._seenUnknownRecords].some((k) => /webui_user_retracted/.test(k)),
        JSON.stringify([...CodexMessageManager._seenUnknownRecords]));
      // ⑤ THE PURE FUNCTIONS. Round 4: EVERY copy of ours claims, and only the
      // retraction withdraws — there is no write-time exemption left, because
      // no producer can make one on the copy the merge actually reads.
      ok('userTwinKeys: every copy of OURS claims, codex\'s copy never does',
        userTwinKeys(mine({ webui_msg_id: 'm' }, 'x', 0)).claims === true
        && userTwinKeys(preview('m', 'x', 0)).claims === true
        && userTwinKeys(preview('m', 'x', 0)).ours === true
        && userTwinKeys(theirs('msg_x', 'x', 0)).claims === false);
      ok('retractionIdOf names the event and nothing else',
        retractionIdOf(retract('m-1', 0)) === 'm-1' && retractionIdOf({ type: 'event_msg', payload: { type: 'queue_op_result' } }) === ''
        && retractionIdOf(mine({ webui_msg_id: 'm' }, 'x', 0)) === '' && retractionIdOf(null) === '');
      // THE LEGACY MARKER stays out of every key. Nothing writes it any more,
      // but wrappers are long-lived (dtach survives an update — 2.361.1), so a
      // record from a round-3 wrapper must still key like the same message
      // without it, or those buffers double every typed message on reload.
      ok('the legacy `webui_no_commit` marker is stripped from the merge fingerprint, the twin content key AND the normalizer\'s record key',
        recordFingerprint(noCommit('m-k', 'x', 0), 't') === recordFingerprint(mine({ webui_msg_id: 'm-k' }, 'x', 0), 't')
        && userTwinKeys(noCommit('m-k', 'x', 0)).contentKey === userTwinKeys(mine({ webui_msg_id: 'm-k' }, 'x', 0)).contentKey
        && userTwinKeys(noCommit('m-k', 'x', 0)).contentKey === userTwinKeys(theirs('msg_k', 'x', 0)).contentKey
        && CodexMessageManager.recordKey(noCommit('m-k', 'x', 0)) === CodexMessageManager.recordKey(mine({ webui_msg_id: 'm-k' }, 'x', 0)));
      ok('…and an r3-era buffer still collapses with codex\'s commit copy (the marker no longer suppresses the claim, so the pair retires normally)',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_l1', 'legacy', 30000)], [noCommit('m-l1', 'legacy', 1000)])).length === 1);
      // ((j9) the no-writer pin + ⑥ the wiring pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    }

    // (j9b) ROUND 5 / MERGE REVIEW — THE SIXTH PATH: the `edit` verb. Master
    // brought `thread/queue/update` (rewrite a queued message's text); the
    // chain brought the claim ledger. Neither half is wrong alone, and the
    // merge of the two deletes messages: our bubble — and the SERVER's preview
    // twin under the same id, which is the copy that CLAIMS — was written when
    // the user pressed Enter and says the PRE-EDIT text, codex commits the NEW
    // text, so nothing can ever retire that claim, and a claim no twin
    // consumes deletes an unrelated codex-only record of the same words later.
    // THE DIFFERENCE FROM THE OTHER FIVE: this submission really does RUN. It
    // just runs with different words, which is the same fact for the ledger.
    {
      const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
      const preview = (id, text, ms) => ({ ...CodexAdapter._buildUserPreview(text, id), timestamp: new Date(T + ms).toISOString() });
      const retract = (id, ms, reason) => ({ timestamp: new Date(T + ms).toISOString(), type: 'event_msg', payload: { type: 'webui_user_retracted', msg_id: id, reason } });
      // turn-A: we type 'ping', it queues, we rewrite it to 'ping harder', and
      // codex commits the REWRITTEN text. turn-B: the same PRE-EDIT words
      // arrive again as a codex-only record (another client, or the same words
      // after the buffer rotated). All three must render.
      const roll = [turn('turn-A', 0), theirs('msg_edited', 'ping harder', 30000, 'turn-A'), turn('turn-B', 60000), theirs('msg_other', 'ping', 90000, 'turn-B')];
      const oursEdited = [preview('m-e', 'ping', 900), mine({ webui_msg_id: 'm-e' }, 'ping', 1000), retract('m-e', 1100, 'edited before it ran')];
      ok('an EDITED queued message withdraws its claim — the rebuild shows what you typed, what actually ran, and the unrelated later record',
        JSON.stringify(bubbles(mergeCodexRecords(roll, oursEdited))) === JSON.stringify(['ping', 'ping harder', 'ping']),
        JSON.stringify(bubbles(mergeCodexRecords(roll, oursEdited))));
      ok('NEGATIVE CONTROL (data): drop the edit\'s retraction and the leaked claim DELETES the turn-B message',
        bubbles(mergeCodexRecords(roll, oursEdited.slice(0, 2))).length === 2,
        JSON.stringify(bubbles(mergeCodexRecords(roll, oursEdited.slice(0, 2)))));
      // …and the wrapper only speaks when the text really CHANGED: a save that
      // rewrites nothing still commits the submission as written, so its claim
      // is good and withdrawing it would manufacture a duplicate for nothing.
      const rollSame = [turn('turn-A', 0), theirs('msg_same', 'ping', 30000, 'turn-A')];
      ok('a NO-OP save keeps the claim, so our copy and codex\'s commit are still ONE bubble',
        bubbles(mergeCodexRecords(rollSame, [preview('m-n', 'ping', 900), mine({ webui_msg_id: 'm-n' }, 'ping', 1000)])).length === 1);
      ok('NEGATIVE CONTROL (data): retract a no-op save anyway and the same conversation renders the message TWICE',
        bubbles(mergeCodexRecords(rollSame, [preview('m-n', 'ping', 900), mine({ webui_msg_id: 'm-n' }, 'ping', 1000), retract('m-n', 1100, 'edited before it ran')])).length === 2);
      // ((j9b) ⑥ the edit branch's wiring pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
    }

    // (j10) ROUND 3, THE SAME RULE FOR THE ONE PRODUCER THAT MINTED NO ID: the
    // QUEUED peer copy. Round 2's major — "two same-text submissions in one
    // turn collapse into one bubble" — was fixed for the steered/typed
    // producers by keying on the id, but the peer record carried none, so two
    // identical agent-to-agent notices inside one turn still lost one on
    // reload. It has an id available all along: the app-server cid it was
    // queued under, carried as the same SECOND-CLASS `webui_queue_id` (it must
    // not be `webui_msg_id`, which suppresses the peer card).
    {
      const peerRec = (cid, body, ms) => ({
        timestamp: new Date(T + ms).toISOString(), type: 'response_item',
        payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `Message from session "beta" (via vibespace-msg) — ${body}` }], webui_peer: { name: 'beta', body }, ...(cid ? { webui_queue_id: cid } : {}) },
      });
      const two = mergeCodexRecords([turn('turn-A', 0)], [peerRec('peer-1', 'done', 1000), peerRec('peer-2', 'done', 1100)]);
      ok('two peer messages with the SAME text inside one turn stay two labelled cards',
        bubbles(two).length === 2 && verdictOf((() => { const mm = new CodexMessageManager('pr'); for (const r of two) mm.processLive(r); return mm.messages.filter((m) => m.originKind === 'peer-message').length === 2; })()),
        bubbles(two));
      ok('NEGATIVE CONTROL: the same two records with no submission id (the shipped peer shape) collapse to one — the round-1 major, still open for that producer',
        bubbles(mergeCodexRecords([turn('turn-A', 0)], [peerRec('', 'done', 1000), peerRec('', 'done', 1100)])).length === 1);
      ok('…and the queued peer copy still collapses with codex\'s own commit copy of it',
        bubbles(mergeCodexRecords([turn('turn-A', 0), theirs('msg_p1', 'Message from session "beta" (via vibespace-msg) — done', 30000)], [peerRec('peer-1', 'done', 1000)])).length === 1);
      ok('…and a Stop that drops it retracts by that id, so a later codex-only copy of the same text survives',
        bubbles(mergeCodexRecords([turn('turn-A', 0), turn('turn-B', 60000), theirs('msg_p2', 'Message from session "beta" (via vibespace-msg) — done', 90000, 'turn-B')],
          [peerRec('peer-1', 'done', 1000), { timestamp: new Date(T + 1500).toISOString(), type: 'event_msg', payload: { type: 'webui_user_retracted', msg_id: 'peer-1', reason: 'dropped by Stop before it ran' } }])).length === 2);
    }

    // (j7) THE ROUTING PIN stays: neither reader may go back to dropping the
    // app-server's own carrier in silence.
    ok('`item_completed:UserMessage` is still an EXPLICIT skip in the normalizer, and the wrapper still routes `userMessage`',
      gateOf(CodexMessageManager.ITEM_COMPLETED_SKIPPED_TYPES.has('UserMessage')) && verdictOf(/if \(type === 'userMessage'\)/.test(read('data/bin/codex-chat-wrapper.js'))));
    try { fs.rmSync(patchDir, { recursive: true, force: true }); } catch {}
  }
}
// ── ⑬ THE QUEUE ACROSS A RESTART (2026-09-09, the ghost-row incident) ──────
// A codex session's strip showed a message that had been steered away 58
// minutes and one server restart earlier; clicking ✕ on it answered "no longer
// queued — it already ran" and painted the row RED, where it stayed.
//
// Three separable defects, one per sub-leg:
//   a. the server's post-restart `queue: []` is a GUESS — the queue's only
//      channel is a stdout record and stdout is a RING, so the rebuilt
//      normalizer has never seen a publication;
//   b. the attach payload never said which it was — `[]` looked like a fact,
//      and nothing asked the one process that knows;
//   c. the same-epoch RECONNECT never applied the payload's live half at all,
//      so a strip survived every reconnect no matter what the server said; and
//      a 'gone' verdict MARKED the row instead of removing it.
//
// HONEST BOUNDARY: which of that window's reconnects it actually took at 05:20
// is not recoverable from the artifacts, so (c) is asserted as a REACHABLE
// CLASS, not as the chain — the delivery-stall watchdog calls `_reattach()`
// with the epoch already current, and any reconnect without a server restart
// is same-epoch by definition. What the artifacts DO say is measured in (a).
console.log('— ⑬ the queue across a restart: a guess says so, and the wrapper is asked');
{
  const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));

  // (⑬a the ring, in both wrappers — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  // …so the SAME records, minus the publication the ring dropped, rebuild into
  // a normalizer whose `[]` is indistinguishable from a real empty queue.
  {
    const now = new Date().toISOString();
    const rec = (payload) => ({ timestamp: now, type: 'event_msg', payload });
    const bubble = { timestamp: now, type: 'response_item', payload: { type: 'message', role: 'user', webui_msg_id: 'mq', content: [{ type: 'input_text', text: 'queued words' }] } };
    const publication = rec({ type: 'queue_changed', items: [{ id: 'qA', msgId: 'mq', preview: 'queued words', ts: 1, kind: 'user' }], turn_id: 't1', verbs: ['remove', 'steer'] });
    const mmFull = new CodexMessageManager('restart-full');
    await mmFull.convertHistoryAsync([bubble, publication]);
    ok('BEFORE the ring drops it: a rebuild that still sees the publication knows the queue (1 row)',
      mmFull.queuePublished() === true && mmFull.queueState().length === 1, JSON.stringify(mmFull.queueState()));
    const mmRung = new CodexMessageManager('restart-rung');
    await mmRung.convertHistoryAsync([bubble]);   // the publication scrolled out
    ok('AFTER: the same conversation without it reports an EMPTY queue and knows it never heard one — `queuePublished()` is the ONLY thing separating a fact from a guess',
      mmRung.queuePublished() === false && mmRung.queueState().length === 0,
      JSON.stringify({ published: mmRung.queuePublished(), state: mmRung.queueState() }));
    ok('…and that guess is BYTE-IDENTICAL to a genuinely empty queue (which is why the payload has to say which one it is)',
      JSON.stringify(mmRung.queueState()) === JSON.stringify(new CodexMessageManager('empty').queueState()));
  }

  // ⑬b THE ATTACH DECISION, executed. The advert block is lifted out of the
  // real ws-handler source and RUN (the suite's `queueVerbRefusal` idiom) —
  // a regex alone cannot show that a rebuilt normalizer answers `queueKnown:false`.
  {
    const src = read('src/ws-handler.js');
    const body = /const queueAdvert = \(\(\) => \{([\s\S]*?)\n              \}\)\(\);/.exec(src);
    ok('the attach handler computes the queue advert in ONE named block (queueAdvert)', !!body);
    const { LEGACY_QUEUE_VERBS } = require(path.join(REPO, 'src/backend-caps.js'));
    const { notificationSteerOf } = require(path.join(REPO, 'src/server/wrapper-files.js'));
    const advertFn = new Function('wcapsAttach', 'session', 'LEGACY_QUEUE_VERBS', 'notificationSteerOf', body[1]);
    const advert = (w, sess, L) => advertFn(w, sess, L, notificationSteerOf);
    const SEVEN = ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'];
    const sidecar = { inputQueue: true, queueVerbs: SEVEN, queueResync: true };
    const nothing = { inputQueue: false, queueVerbs: [] };
    const mmLive = new CodexMessageManager('adv-live');
    mmLive.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [], turn_id: 't1', verbs: SEVEN } });
    const mmCold = new CodexMessageManager('adv-cold');   // rebuilt: never saw one
    const live = advert(sidecar, { _normalizer: mmLive }, LEGACY_QUEUE_VERBS);
    const cold = advert(sidecar, { _normalizer: mmCold }, LEGACY_QUEUE_VERBS);
    const bare = advert(nothing, { _normalizer: null }, LEGACY_QUEUE_VERBS);
    // B-d963, executed on the same lifted block: the attach payload's
    // queueNotifSteer from the sidecar (the real wrapperCaps shape), the
    // in-band publication, or unknown.
    {
      const { wrapperCaps } = require(path.join(REPO, 'src/server/wrapper-files.js'));
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-skew-'));
      const side = (caps) => { fs.writeFileSync(path.join(dir, 'sess-9.json'), JSON.stringify({ pid: 1, caps })); return wrapperCaps(dir, 'sess-9', path.join(dir, 'cw-9')); };
      const oldSide = side({ peerMessage: true, frameFile: true, threadScoped: true, inputQueue: true, responseStyle: true });
      const newSide = side({ peerMessage: true, inputQueue: true, queueVerbs: SEVEN }), modeSide = side({ peerMessage: true, inputQueue: true, queueVerbs: SEVEN, modeFrom: 'next-message' });
      fs.rmSync(dir, { recursive: true, force: true });
      ok('B-d963: a verb-LESS sidecar (the sess-13 advert) ⇒ queueNotifSteer:false on the attach payload', advert(oldSide, { _normalizer: mmCold }, LEGACY_QUEUE_VERBS).queueNotifSteer === false, JSON.stringify(advert(oldSide, { _normalizer: mmCold }, LEGACY_QUEUE_VERBS)));
      ok('…a sidecar naming steer ⇒ true', advert(newSide, { _normalizer: mmCold }, LEGACY_QUEUE_VERBS).queueNotifSteer === true);
      ok('…a REMOTE wrapper (no local sidecar) that published a verb list naming steer ⇒ true', advert(nothing, { _normalizer: mmLive }, LEGACY_QUEUE_VERBS).queueNotifSteer === true);
      const mmOld = new CodexMessageManager('adv-old');
      mmOld.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [], turn_id: 't1' } });
      ok('…a remote publication with NO verb list (a pre-verb-table build) ⇒ false', advert(nothing, { _normalizer: mmOld }, LEGACY_QUEUE_VERBS).queueNotifSteer === false);
      ok('…and a wrapper never heard from ⇒ null (unknown, never a hint)', bare.queueNotifSteer === null, JSON.stringify(bare));
      // B-b79a: from when on a mode picked holds is the same process's word: in its file, or in a list of its queue where there is none yet
      const mmMode = new CodexMessageManager('adv-mode'), listed = (more) => mmMode.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [], turn_id: 't1', verbs: SEVEN, ...more } }), from = (wc, mm) => advert(wc, { _normalizer: mm }, LEGACY_QUEUE_VERBS).queueModeFrom;
      listed({ mode_from: 'next-message' }); const words = [from(modeSide, mmCold), from(nothing, mmMode), from(newSide, mmLive), bare.queueModeFrom]; listed({}); words.push(from(newSide, mmMode));
      ok('B-b79a: from when on a picked mode holds: by the side file, by the list; a wrapper that says nothing ⇒ null', JSON.stringify(words) === JSON.stringify(['next-message', 'next-message', null, null, null]), words);
    }
    ok('a wrapper this server HAS heard publish ⇒ the queue is a FACT (queueKnown true)',
      live.queueSupported === true && live.queueKnown === true, JSON.stringify(live));
    ok('THE RESTART SHAPE: the sidecar still adverts the controls, but the rebuilt normalizer heard nothing ⇒ queueKnown FALSE (the payload stops presenting a guess as a fact)',
      cold.queueSupported === true && cold.queueKnown === false, JSON.stringify(cold));
    ok('…and the CONTROLS are unaffected — "we do not know the rows" is not "you may not act" (the verbs come from the wrapper\'s own file)',
      JSON.stringify(cold.queueVerbs) === JSON.stringify(SEVEN), JSON.stringify(cold));
    ok('a harness with no queue surface at all answers KNOWN — there is nothing to be ignorant of, and an "unknown" there would suppress nothing',
      bare.queueSupported === false && bare.queueKnown === true, JSON.stringify(bare));
    // (⑬b the attach ask's source pins — MOVED to the fast scripts/test-queue-steer-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  }

  // ⑬c THE CLIENT. Driven through the REAL `_reattach` with a fake ws, because
  // the defect IS that branch: the same-epoch reconnect applied `chatStatus`
  // and nothing else, so the strip kept rows the server no longer knew about.
  {
    const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
    const ROW = { id: 'qGhost', msgId: 'mq', preview: 'the steered message', text: 'the steered message', kind: 'user' };
    const SEVEN = ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'];
    // The payload a server that has just RESTARTED sends on re-attach: the
    // same epoch (nothing forces a full reset), the controls still advertised,
    // and a queue it is honest about not knowing.
    const attached = (over = {}) => ({
      type: 'attached', sessionId: 'sess-ghost', normEpoch: 7,
      chatStatus: {}, isStreaming: false,
      queue: [], queueKnown: false, queueSupported: true, queueVerbs: SEVEN, queueNotifSteer: true, ...over,
    });
    const drive = async (CV, payload) => {
      const strip = { items: null, caps: null };
      let handler = null;
      const view = Object.assign(Object.create(CV.prototype), {
        sessionId: 'sess-ghost', _normEpoch: 7, _readOnly: false, _disconnected: false, _disposed: false,
        _queue: [ROW], _queueSupported: true, _queueVerbsServed: SEVEN.slice(), _queueNotifSteer: true, _messages: [], _elements: new Map(),
        _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
        _chatInput: { setQueue: (items, caps) => { strip.items = items; strip.caps = caps; }, setDisconnected() {}, setQueueOpResult() {} },
        _renderers: { appendSystem() {} },
        ws: { send() {}, onGlobal: (h) => { handler = h; }, offGlobal() {} },
        _statusBar: { setResponseStyleLive() {}, setTurnState() {}, setAutoResume() {}, setSpawnOrigin() {} },
        applyStatus() {}, _onServerStreamLabel() {}, _hideTyping() {}, _reattachCatchUp() {},
        _onToolsInProgress() {}, _drainPendingSteers() {}, _refreshQueueChips() {}, _applyQueueChipsNow() {},
      });
      CV.prototype._reattach.call(view, false);
      ok('CONTROL: the re-attach armed its `attached` handler on the socket', typeof handler === 'function');
      handler(payload);
      await new Promise((r) => setTimeout(r, 60));
      // DISARM the ladder this drive armed: `_reattach` leaves a 20s
      // `checkOrRetry` timer behind, and its first line is a generation check —
      // bump the generation and it stands down instead of declaring these
      // half-built views dead 20 seconds later (which it did, inside ⑭'s
      // minute, as `this._chatInput.setReadOnly is not a function`).
      view._reattachGen = (view._reattachGen || 0) + 1;
      return { view, strip };
    };
    {
      const { view, strip } = await drive(ChatView, attached());
      ok(`THE FIX: a re-attach whose queue the server does not know CLEARS the strip (${view._queue.length} rows) — a row nobody can act on is the one state that produces a wrong action`,
        view._queue.length === 0 && gateOf(Array.isArray(strip.items)) && strip.items.length === 0,
        JSON.stringify({ view: view._queue, strip: strip.items }));
      ok('…and the CONTROLS stay on (the wrapper still serves them; the rows come back one round trip later)',
        !!strip.caps && strip.caps.queueOps === true && strip.caps.steer === true, JSON.stringify(strip.caps));
    }
    {
      // A payload that DOES know its queue re-states it — the "unknown" branch
      // must not be a blanket clear, or the answer would never render.
      const { view, strip } = await drive(ChatView, attached({ queue: [ROW], queueKnown: true }));
      ok('NEGATIVE CONTROL: a KNOWN queue on the same path renders its rows (the branch is about ignorance, not about clearing)',
        view._queue.length === 1 && strip.items.length === 1 && strip.items[0].id === 'qGhost', JSON.stringify(strip.items));
    }
    {
      // …and an OLD server (no `queueKnown` on the wire) is read as KNOWN —
      // the behaviour this branch always had.
      const p = attached({ queue: [ROW] }); delete p.queueKnown;
      const { view } = await drive(ChatView, p);
      ok('a payload from before the field is read as KNOWN (a missing key never means "unknown")', view._queue.length === 1);
    }
    // PRE-FIX CONTROL: the product source with ONLY the same-epoch
    // `_applyLiveMeta(msg)` removed. The row survives the re-attach — the
    // incident, reproduced from the real module.
    {
      const cvSrc = read('src/lib/chat-view.js');
      const LINE = '      this._applyLiveMeta(msg);\n';
      const at = cvSrc.indexOf('      if (msg.chatStatus) this.applyStatus(msg.chatStatus);');
      ok('the pre-fix control patches the REAL line (present in the same-epoch branch of _reattach)',
        at > 0 && cvSrc.indexOf(LINE, at) > at);
      const cut = cvSrc.slice(0, at) + cvSrc.slice(at).replace(LINE, '');
      ok('CONTROL: exactly one line was removed', cut.length === cvSrc.length - LINE.length);
      // the copy's relative imports resolve to the REAL files (MUTQ rewrites
      // them to absolute URLs), so it is the product module minus one line.
      const copy = MUTQ.write('src/lib/chat-view.js', cut, 'prefix');
      try {
        const { ChatView: Pre } = await import(copy);
        const { view, strip } = await drive(Pre, attached());
        ok(`PRE-FIX: the same re-attach leaves the ghost row on the strip (${view._queue.length} row, the composer was never even told) — the reported shape`,
          view._queue.length === 1 && strip.items === null,
          JSON.stringify({ view: view._queue.map((r) => r.id), strip: strip.items }));
      } finally { /* MUTQ's scratch dir is removed at exit */ }
    }
    // ⑬c′ 'gone' REMOVES the row. The wrapper is authoritative about absence,
    // and its own follow-up `refreshQueue()` cannot correct us (publishQueue
    // dedups on the wrapper's own fingerprint — by its lights nothing changed),
    // so a marker here is permanent.
    {
      const mkView = (over = {}) => {
        const strip = { items: null, results: [] };
        const v = Object.assign(Object.create(ChatView.prototype), {
          sessionId: 'sess-ghost', _queue: [ROW], _queueSupported: true, _queueVerbsServed: SEVEN.slice(), _queueNotifSteer: true,
          _messages: [], _elements: new Map(), _disposed: false,
          _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
          _chatInput: { setQueue: (items) => { strip.items = items; }, setQueueOpResult: (...a) => strip.results.push(a) },
          _renderers: { appendSystem() {} }, _drainPendingSteers() {}, _refreshQueueChips() {},
        }, over);
        return { v, strip };
      };
      {
        const { v, strip } = mkView();
        ChatView.prototype._onMeta.call(v, { op: 'meta', subtype: 'queue-result', queueOp: 'remove', id: 'qGhost', ok: false, reason: 'gone', text: 'That message is no longer queued — it already ran.' });
        ok("a 'gone' verdict REMOVES the row (the wrapper listed its queue and the item was not in it)",
          v._queue.length === 0 && !!strip.items && strip.items.length === 0, JSON.stringify({ q: v._queue, strip: strip.items }));
        ok('…and the result still reaches the strip, so the row it was about ends its pending state either way',
          strip.results.length === 1 && strip.results[0][1] === false, JSON.stringify(strip.results));
      }
      {
        const { v, strip } = mkView();
        ChatView.prototype._onMeta.call(v, { op: 'meta', subtype: 'queue-result', queueOp: 'steer', id: 'qGhost', ok: false, reason: 'turn-ended', text: 'The turn ended before the message could be steered — it stays queued and will simply run next.' });
        ok('NEGATIVE CONTROL: every OTHER refusal keeps the row — the message really is still queued, and deleting it would be the opposite lie',
          v._queue.length === 1 && strip.items === null, JSON.stringify(v._queue));
      }
      {
        // …and the COMPOSER's own half of the same rule, on the REAL ChatInput:
        // a refusal may only MARK a row the strip still renders. `_dropQueueRow`
        // runs first, so by the time the result lands the row is gone — and a
        // `refused` marker for a row nobody renders is state that outlives its
        // subject (it is what would paint red if that id ever came back).
        const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
        const mkInput = (queue) => Object.assign(Object.create(ChatInput.prototype), {
          _queue: queue, _queueRowState: new Map(), _editingQueueId: null, _pendingEdit: null,
          _renderQueue() { }, _updateSendModes() { }, _resolvePendingEdit() { }, _abandonEditOfDroppedRow() { },
        });
        const dropped = mkInput([]);
        ChatInput.prototype.setQueueOpResult.call(dropped, 'qGhost', false, 'That message is no longer queued — it already ran.');
        ok('a refusal for a row the strip no longer holds marks NOTHING (the ✕ that answered `gone` left no red state behind)',
          dropped._queueRowState.size === 0, JSON.stringify([...dropped._queueRowState]));
        const still = mkInput([ROW]);
        ChatInput.prototype.setQueueOpResult.call(still, 'qGhost', false, 'The turn ended before the message could be steered.');
        ok('POSITIVE TWIN: the same refusal on a row that IS still there marks it refused, with its sentence (the marker is not being disabled — it is being scoped)',
          still._queueRowState.get('qGhost')?.state === 'refused' && verdictOf(/turn ended/.test(still._queueRowState.get('qGhost')?.title || '')), JSON.stringify([...still._queueRowState]));
      }
      {
        // The bubble chip is the same claim on another surface: a queue the
        // server states authoritatively retires chips it does not list.
        const { v } = mkView({ _messages: [{ id: 'm1', role: 'user', webuiMsgId: 'mq', queueState: 'queued' }, { id: 'm2', role: 'user', webuiMsgId: 'other', queueState: 'steered' }] });
        ChatView.prototype._setQueue.call(v, []);
        ok("an authoritative queue retires a 'Queued' chip it does not list (the chip is a claim about the queue too)", v._messages[0].queueState === null);
        ok("…and leaves a 'steered'/'removed' chip alone — those describe what HAPPENED, not what is pending", v._messages[1].queueState === 'steered');
      }
      {
        // THE REACHABLE SHAPE of the unknown branch — an empty list the server
        // does NOT vouch for (its post-restart payload, byte for byte). The
        // rows go (there are none), the INFERENCE does not: retiring the chip
        // would assert this message left a queue nobody can see.
        const { v, strip } = mkView({ _messages: [{ id: 'm1', role: 'user', webuiMsgId: 'mq', queueState: 'queued' }] });
        ChatView.prototype._setQueue.call(v, [], { known: false });
        ok('NEGATIVE CONTROL: an UNKNOWN queue retires no chip — we did not learn the item left, we learned we do not know',
          v._messages[0].queueState === 'queued', JSON.stringify(v._messages[0]));
        ok('…and the rows are applied all the same (the flag gates the INFERENCE, not the list — an unknown queue IS the empty list on the wire)',
          gateOf(Array.isArray(strip.items)) && strip.items.length === 0, JSON.stringify(strip.items));
      }
      {
        // …and the KNOWN twin of the very same call, so the gate is falsifiable
        // in BOTH directions (one flag, one behaviour, two measurements).
        const { v } = mkView({ _messages: [{ id: 'm1', role: 'user', webuiMsgId: 'mq', queueState: 'queued' }] });
        ChatView.prototype._setQueue.call(v, [], { known: true });
        ok('POSITIVE TWIN: the SAME empty list, stated as a FACT, does retire the chip', v._messages[0].queueState === null);
      }
    }
  }
}

// ── ⑬d THE DEFERRED PAYLOAD IS A STALE ONE (2026-09-09 r2) ────────────────
// The MIRROR HALF, found by round 1's verifier. A window that stayed OPEN
// across the restart never reaches ⑬c's same-epoch branch: a restart always
// changes `normEpoch` (boot-restore stamps `Date.now()`), so `_reattach`
// DEFERS the whole payload by `Math.random() * 500` ms — 2.338.0's render
// stagger, which exists so N windows do not re-render their tails in one tick.
// The resync that the SAME attach asked for is answered by the wrapper in
// ~10ms. So the payload's `queueKnown:false` placeholder lands LAST and wipes
// the answer it provoked.
//
// PERMANENT for that window, which is what makes it the ghost's mirror rather
// than a blink: the ask is self-limiting, so the server — which by then holds
// the row and hands it to the NEXT attach as a FACT — never asks again. A
// message that will really run sits on the wire, in the server, and nowhere on
// screen: no row to steer, remove or edit.
//
// FIXED BY RECENCY, never by "known beats unknown": the rows the placeholder
// has to clear are themselves a KNOWN list (the pre-restart client's), and
// clearing them is the whole of ⑬c. Both directions are measured here, and the
// same rule turns out to cover a second instance of the class — see the
// known-vs-known twin at the end.
console.log('— ⑬d the deferred restart payload cannot overwrite the answer it asked for');
{
  const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
  const cvSrc = read('src/lib/chat-view.js');
  const SEVEN = ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'];
  const REAL = { id: 'qReal', msgId: 'mq', preview: 'the real pending message', text: 'the real pending message', kind: 'user' };

  // ── THE PATCHED COPIES' HYGIENE (r3; placement since batch r1) ──────────
  // The pre-fix controls below are copies of src/lib/chat-view.js. They used
  // to be SIBLINGS of the real one (src/lib/.chat-view.{,stale-,gone-}prefix-*,
  // gitignored + swept by PID liveness) — a SIGKILL stranded one and every src/
  // scanner running beside this suite read a second chat-view. They are
  // written outside the tree now (MUTQ, ⑮ measures it); what remains here is
  // the sweep of what a PRE-FIX run stranded — and ONLY for PIDs that are GONE:
  // this suite can legitimately run twice in one worktree, and deleting a LIVE
  // run's module mid-import is worse than litter. The sweep's two verdicts are
  // driven on a scratch dir (never by writing into src/ to prove it).
  const { spawn } = await import('node:child_process');
  const LEGACY_RE = /^\.chat-view\.(?:stale-|gone-)?prefix-(\d+)[-.]/;
  sweepLegacy(REPO, ['src/lib'], LEGACY_RE);
  {
    const deadPid = 4294967290;   // above pid_max: GONE
    const live = spawn(process.execPath, ['-e', 'setTimeout(()=>{},30000)'], { stdio: 'ignore' });
    const dir = path.join(MUTQ.dir, 'sweep-fixture');
    fs.mkdirSync(dir, { recursive: true });
    const dead = path.join(dir, `.chat-view.stale-prefix-${deadPid}-sweep.js`);
    const alive = path.join(dir, `.chat-view.stale-prefix-${live.pid}-sweep.js`);
    try {
      fs.writeFileSync(dead, '// stranded by a SIGKILLed run\n');
      fs.writeFileSync(alive, '// a CONCURRENT run is importing this\n');
      sweepLegacy(dir, ['.'], LEGACY_RE);
      ok('the legacy sweep removes a stranded copy whose PID is GONE', !fs.existsSync(dead));
      ok('NEGATIVE CONTROL: it SPARES a LIVE run\'s copy — this suite can legitimately run twice in one worktree, and deleting a live import is worse than the litter', verdictOf(fs.existsSync(alive)));
    } finally {
      try { live.kill('SIGKILL'); } catch { }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  /** A patched copy of the view (outside the tree, MUTQ). Every
   *  replacement is COUNTED and the count is asserted by the caller — an
   *  unpatched "control" is not a control. */
  const preModule = (edits) => {
    let src = cvSrc, hits = 0;
    for (const [from, to] of edits) {
      if (!src.includes(from)) return { err: 'needle missing: ' + from.slice(0, 80) };
      src = src.split(from).join(to); hits++;
    }
    const f = MUTQ.write('src/lib/chat-view.js', src, 'stale-prefix');
    return { file: f, hits, src };
  };
  const GHOST = { id: 'qGhost', msgId: 'mg', preview: 'the steered message', text: 'the steered message', kind: 'user' };

  // ── the chain, pinned where this leg stops executing it ──────────────────
  // The drive below runs the REAL `_reattach` and the REAL `_fullViewReset`;
  // only `loadHistory` is stubbed (it is a DOM renderer). These pins are the
  // two links that stub replaces, so "the payload reaches _applyLiveMeta" is
  // read off the product rather than assumed — and ⑭ then runs the whole thing.
  ok('the deferred reset hands the WHOLE payload to loadHistory (never a key-by-key copy)',
    verdictOf(/_fullViewReset\(msg\) \{[\s\S]*?this\.loadHistory\(msg\.messages \|\| \[\], msg\.totalCount \|\| 0, msg\.isStreaming, msg\);/.test(cvSrc)));
  ok('…and loadHistory hands that meta to `_applyLiveMeta` (the link the stub stands in for)',
    verdictOf(/\n    this\._applyLiveMeta\(meta\);\n/.test(cvSrc)));
  ok('the re-attach STAMPS the payload with its arrival BEFORE the epoch branch defers it (a stamp taken inside the timer would be the bug)',
    verdictOf((() => {
      const stamp = cvSrc.indexOf("if (typeof msg.__rxTick !== 'number') msg.__rxTick = performance.now();");
      // 2.369.191 (lane S1, B-63f1 ②): the deferral moved into `_armViewReset` (which also holds the ops of
      // the window); the stamp must still precede the hand-off, and the armed timer still rebuilds from the
      // snapshot it holds after the product's own 0–500 ms jitter
      const defer = cvSrc.indexOf('        this._armViewReset(msg);\n        return;');
      const armed = /_armViewReset\(msg\) \{[\s\S]*?this\._resetTimer = setTimeout\(\(\) => \{[\s\S]*?if \(m && !this\._holdPicture\?\.\(m\)\) this\._fullViewReset\(m\);[^\n]*\n\s*\}, this\._resetJitterMs\(\)\);/.test(cvSrc)
        && /_resetJitterMs\(\) \{ return Math\.random\(\) \* RESET_JITTER_MS; \}/.test(cvSrc);
      return stamp > 0 && defer > stamp && armed;
    })()));
  ok('…and `_applyLiveMeta` reads THAT stamp for the queue, with its own `in meta` test (absent ⇒ now, which is the truth for every synchronous caller — and what test-auto-resume\'s carries-the-key sweep demands of every key read there)',
    gateOf(/const rxTick = \('__rxTick' in meta\) \? Number\(meta\.__rxTick\) : NaN;/.test(cvSrc))
    && gateOf(/const rxAt = Number\.isFinite\(rxTick\) \? rxTick : performance\.now\(\);/.test(cvSrc))
    && verdictOf(/at: rxAt,\n/.test(cvSrc)));

  const payload = (over = {}) => ({
    type: 'attached', sessionId: 'sess-open', normEpoch: 99,
    chatStatus: {}, isStreaming: false, messages: [], totalCount: 0,
    queue: [], queueKnown: false, queueSupported: true, queueVerbs: SEVEN, queueNotifSteer: true, ...over,
  });

  // ONE drive: a live window, a REAL `_reattach`, an epoch that CHANGED, and a
  // stagger PINNED to a chosen point of the product's own 0-500ms range (the
  // defect is an ordering race — sampling it would make the control flaky and
  // the assertion meaningless). `answer` is the wrapper's publication arriving
  // on the ordinary meta-op path, exactly as the resync's answer does.
  const drive = async (CV, { seedKnown = null, over = {}, answer = null, answerAt = 10, stagger = 0.99 }) => {
    const strip = { items: null, calls: [], ops: [] };
    let handler = null;
    const view = Object.assign(Object.create(CV.prototype), {
      sessionId: 'sess-open', _normEpoch: 7, _readOnly: false, _disconnected: false, _disposed: false,
      _queue: [], _queueSupported: true, _queueVerbsServed: SEVEN.slice(), _queueNotifSteer: true, _messages: [], _elements: new Map(),
      _renderedMsgIds: new Set(), _total: 0, _canPaginate: false, _newMsgCount: 0,
      _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
      // `caps` is recorded beside the row count because the ADVERT reaches the
      // strip through it: ChatInput renders `queueOps ? this._queue : []`, so
      // "rows survived" and "rows are rendered" are two different questions.
      _chatInput: { setQueue: (items, caps) => { strip.items = items; strip.calls.push((items || []).length); strip.ops.push({ n: (items || []).length, ops: !!caps?.queueOps }); }, setDisconnected() { }, setQueueOpResult() { } },
      _renderers: { appendSystem() { } },
      ws: { send() { }, onGlobal: (h) => { handler = h; }, offGlobal() { } },
      _statusBar: { setResponseStyleLive() { }, setTurnState() { }, setAutoResume() { }, setSpawnOrigin() { }, setOutputStyle() { }, setOutputStylePending() { } },
      applyStatus() { }, _onServerStreamLabel() { }, _hideTyping() { }, _reattachCatchUp() { },
      _onToolsInProgress() { }, _drainPendingSteers() { }, _refreshQueueChips() { }, _applyQueueChipsNow() { },
      // the ONE stub: loadHistory is a DOM renderer. Its queue-relevant act is
      // the `_applyLiveMeta(meta)` pinned above, and that is what it does here.
      loadHistory(_m, _t, _s, meta) { this._applyLiveMeta(meta); },
      _messageList: { querySelectorAll: () => [] }, _resetGapAfterJump() { },
    });
    // The pre-restart client's rows, applied through the REAL `_setQueue` as a
    // KNOWN list — seeding `_queue` by hand would leave the guard's own state
    // unset and the clearing direction untested.
    if (seedKnown) CV.prototype._setQueue.call(view, seedKnown, { known: true });
    const realRandom = Math.random;
    Math.random = () => stagger;
    try {
      CV.prototype._reattach.call(view, false);
      if (typeof handler !== 'function') throw new Error('the re-attach armed no `attached` handler');
      handler(payload(over));
    } finally { Math.random = realRandom; }
    if (answer) setTimeout(() => { try { CV.prototype._onMeta.call(view, { op: 'meta', subtype: 'queue', supported: true, verbs: SEVEN, items: answer }); } catch { } }, answerAt);
    await new Promise((r) => setTimeout(r, Math.max(answerAt, stagger * 500) + 300));
    // Stand the 20s no-reply ladder down (⑬c's note: it declares these
    // half-built views dead inside ⑭'s minute otherwise).
    view._reattachGen = (view._reattachGen || 0) + 1;
    return {
      ids: (view._queue || []).map((r) => String(r?.id || '')), strip: strip.calls, stripOps: strip.ops,
      // THE ADVERT SIDE (r3): `_queueSupported` is what `_queueCaps()` reads,
      // and `queueOps` is what the composer gates the rows on.
      supported: view._queueSupported, queueOps: CV.prototype._queueCaps.call(view).queueOps,
    };
  };

  // The PRE-FIX module: the real source with ONLY the recency guard removed
  // (the stamp still flows, so what is being measured is "last executed wins"
  // — the behaviour every path had before this round).
  const GUARD = '    if ((this._queueStatedAt || 0) > at) return;\n';
  ok('the pre-fix control patches a REAL line of the product source', verdictOf(cvSrc.includes(GUARD)));
  const preRows = preModule([[GUARD, '']]);
  ok('CONTROL: exactly one line was removed', preRows.hits === 1 && preRows.src.length === cvSrc.length - GUARD.length, preRows.err || '');
  let Pre = null;
  // "CAN THIS BE MEASURED" IS ITSELF AN ASSERT (test-stdout-registry r7ⓐ): a
  // control whose needle went missing must be ONE LOUD RED, never
  // `import(undefined)` — that throws MODULE_NOT_FOUND and takes every
  // remaining assert in this file with it (measured, while mutation-testing
  // this very arm).
  if (!preRows.file) { ok('⑬d cannot run: the rows pre-fix control was not built — ' + preRows.err, false); }
  else {
    ({ ChatView: Pre } = await import(preRows.file));

    // ── ① THE DEFECT: the answer arrives at 10ms, the reset at ~495ms ───────
    {
      const now = await drive(ChatView, { answer: [REAL], answerAt: 10, stagger: 0.99 });
      ok('THE FIX: a restart payload applied ~495ms after it arrived does NOT overwrite the wrapper\'s answer — the real pending row is still on the strip',
        now.ids.join(',') === 'qReal', JSON.stringify(now));
      const pre = await drive(Pre, { answer: [REAL], answerAt: 10, stagger: 0.99 });
      ok('PRE-FIX: the same frames, the same order — the row is applied and then WIPED by the stale guess (the strip goes 1 → 0 and stays there)',
        pre.ids.length === 0 && JSON.stringify(pre.strip) === '[1,0]', JSON.stringify(pre));
    }
    // ── ② …and it really is an ORDERING race, not a broken placeholder ──────
    {
      const now = await drive(ChatView, { answer: [REAL], answerAt: 200, stagger: 0.01 });
      const pre = await drive(Pre, { answer: [REAL], answerAt: 200, stagger: 0.01 });
      ok('CONTROL: with the reset FIRST and the answer second, both copies are right — which is why 1-in-N runs looked fine and the bug survived round 1',
        now.ids.join(',') === 'qReal' && pre.ids.join(',') === 'qReal', JSON.stringify({ now, pre }));
    }
    // ── ③ THE GHOST IS STILL CLEARED (the direction "known wins" would break) ─
    {
      const now = await drive(ChatView, { seedKnown: [GHOST], answer: null, stagger: 0.99 });
      ok('THE ⑬c FIX IS INTACT: a pre-restart KNOWN row, an unknown payload and NO answer — the ghost still goes (recency, not "known beats unknown")',
        now.ids.length === 0, JSON.stringify(now));
      const pre = await drive(Pre, { seedKnown: [GHOST], answer: null, stagger: 0.99 });
      ok('…identically in the pre-fix copy, so ① measured the guard and not a placeholder this round disabled',
        pre.ids.length === 0, JSON.stringify(pre));
    }
    // ── ④ the rule itself, both directions, on the ONE writer ───────────────
    {
      const mk = () => Object.assign(Object.create(ChatView.prototype), {
        _queue: [], _queueSupported: true, _queueVerbsServed: SEVEN.slice(), _queueNotifSteer: true, _messages: [], _elements: new Map(),
        _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
        _chatInput: { setQueue() { } }, _drainPendingSteers() { }, _refreshQueueChips() { },
      });
      const older = mk();
      ChatView.prototype._setQueue.call(older, [GHOST], { known: true, at: 1000 });
      ChatView.prototype._setQueue.call(older, [], { known: false, at: 2000 });
      ok('a placeholder that arrived AFTER the known list clears it (the incident\'s own shape, stated as a rule)', older._queue.length === 0);
      const newer = mk();
      ChatView.prototype._setQueue.call(newer, [REAL], { known: true, at: 2000 });
      ChatView.prototype._setQueue.call(newer, [], { known: false, at: 1000 });
      ok('NEGATIVE CONTROL: a placeholder that arrived BEFORE it is ignored — one flag, one rule, two measurements',
        newer._queue.map((r) => r.id).join(',') === 'qReal', JSON.stringify(newer._queue));
    }
    // ── ⑤ THE KNOWN-vs-KNOWN TWIN, which the same rule closes ───────────────
    // Not the reported shape, and reachable: the payload can know its queue
    // (any attach after the wrapper has published) while the user steers the
    // row away INSIDE the 500ms stagger. "Last executed wins" then restores a
    // message the wrapper has already sent — a ghost row again, from the other
    // side. Nothing here is special-cased for it; it is the same comparison.
    {
      const now = await drive(ChatView, { over: { queue: [GHOST], queueKnown: true }, answer: [], answerAt: 10, stagger: 0.99 });
      ok('a steer that empties the queue inside the stagger window is NOT undone by the deferred payload\'s older rows',
        now.ids.length === 0, JSON.stringify(now));
      const pre = await drive(Pre, { over: { queue: [GHOST], queueKnown: true }, answer: [], answerAt: 10, stagger: 0.99 });
      ok('PRE-FIX: the same frames put the steered row BACK on the strip (the second instance of the class, measured)',
        pre.ids.join(',') === 'qGhost', JSON.stringify(pre));
    }
    // ── ⑥ THE ADVERT HAS THE SAME RACE, AND THE SAME OUTCOME (r3) ──────────
    // Round 2 gave the recency rule to the queue ROWS and left the line above
    // them — the ADVERT — judged by "whatever ran last". That is not a lesser
    // fact: `_queueCaps()` collapses to NO_QUEUE_CAPS when `_queueSupported`
    // is false, and ChatInput._renderQueue then does
    // `const items = this._queueCaps.queueOps ? this._queue : []` and HIDES the
    // strip. So a stale `queueSupported:false` reproduces r2's own outcome
    // exactly — a real pending message the wrapper holds, present in `_queue`,
    // rendered NOWHERE — with the r2 guard intact and looking green.
    //
    // REACHABLE wherever the payload's advert is a NO. r1's admission ("the
    // advert comes from the running wrapper's sidecar and does not change
    // under a restart") is true only for a LOCAL session with a readable
    // sidecar; ws-handler names the other case where it asks ("or REMOTE — its
    // sidecar lives on ITS machine"), and the 2.339.2 resolution-failure class
    // is a third. There the advert falls back to the IN-BAND publication,
    // which a restart resets ⇒ the payload says false while the wrapper's own
    // publication, arriving in ~10ms against the stagger, says true.
    //
    // The payload here is not hand-written: it is what the REAL `queueAdvert`
    // block answers (⑬b's lift idiom) for the REAL `wrapperCaps` of a session
    // with no local sidecar and a REBUILT normalizer.
    {
      const { wrapperCaps } = require(path.join(REPO, 'src/server/wrapper-files.js'));
      const { LEGACY_QUEUE_VERBS } = require(path.join(REPO, 'src/backend-caps.js'));
      const { CodexMessageManager } = require(path.join(REPO, 'src/codex-message-manager.js'));
      const noSidecarDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-nosidecar-'));
      const wc = wrapperCaps(noSidecarDir, 'sess-remote-1', null);
      try { fs.rmSync(noSidecarDir, { recursive: true, force: true }); } catch { }
      ok('the REAL wrapperCaps answers no-sidecar for a session whose wrapper wrote none here (a REMOTE session; ws-handler names this case where it asks)',
        wc.inputQueue === false && wc.queueResync === false && wc.reason === 'no-sidecar', JSON.stringify(wc));
      const body = /const queueAdvert = \(\(\) => \{([\s\S]*?)\n              \}\)\(\);/.exec(read('src/ws-handler.js'));
      ok('…and the advert block is still liftable (same needle ⑬b uses)', !!body);
      const { notificationSteerOf } = require(path.join(REPO, 'src/server/wrapper-files.js'));
      const advertFn = new Function('wcapsAttach', 'session', 'LEGACY_QUEUE_VERBS', 'notificationSteerOf', body[1]);
      const remoteAdvert = advertFn(wc, { _normalizer: new CodexMessageManager('adv-remote-rebuilt') }, LEGACY_QUEUE_VERBS, notificationSteerOf);
      ok('THE PAYLOAD THIS ARM DRIVES IS THE PRODUCT\'S OWN: no sidecar + a rebuilt normalizer ⇒ queueSupported FALSE (the advert a running wrapper is about to contradict)',
        remoteAdvert.queueSupported === false && remoteAdvert.queueVerbs === null, JSON.stringify(remoteAdvert));

      // The wrapper's own publication carries supported:true + the SAME verbs
      // the pre-restart view already holds ⇒ a NO-CHANGE call. That is why the
      // guard must sit ABOVE `_setQueueSupported`'s no-change early return.
      const now = await drive(ChatView, { over: remoteAdvert, answer: [REAL], answerAt: 10, stagger: 0.99 });
      ok('THE FIX: the 500ms-old advert does NOT retract the running wrapper\'s — the row is on the strip AND the composer is given controls for it',
        now.ids.join(',') === 'qReal' && now.supported === true && now.queueOps === true
        && verdictOf(now.stripOps.every((c) => c.ops === true)), JSON.stringify(now));
      const preAdvert = preModule([['    if ((this._queueAdvertStatedAt || 0) > at) return;\n    this._queueAdvertStatedAt = at;\n', '']]);
      ok('the advert pre-fix control patches REAL lines of the product source', preAdvert.hits === 1, preAdvert.err || '');
      // Same rule as the rows control above: a control that was not built is
      // ONE LOUD RED and the arms that need it are SKIPPED, never an
      // `import(undefined)` that kills the rest of the file.
      if (!preAdvert.file) { ok('⑥ cannot compare against the pre-fix advert: the control was not built — ' + preAdvert.err, false); }
      else {
        const { ChatView: PreAdvert } = await import(preAdvert.file);
        const pre = await drive(PreAdvert, { over: remoteAdvert, answer: [REAL], answerAt: 10, stagger: 0.99 });
        ok('PRE-FIX: the r2 guard keeps the row in `_queue` (green) while the stale advert flips the capability — `queueOps:false` ⇒ ChatInput renders ZERO rows and hides the strip',
          pre.ids.join(',') === 'qReal' && pre.supported === false && pre.queueOps === false
          && JSON.stringify(pre.stripOps.map((c) => c.ops)) === '[true,false]', JSON.stringify(pre));
        // NEGATIVE CONTROL: the same frames in the other order. An ordering race
        // is only a race if the other order is correct in BOTH copies.
        const nowC = await drive(ChatView, { over: remoteAdvert, answer: [REAL], answerAt: 200, stagger: 0.01 });
        const preC = await drive(PreAdvert, { over: remoteAdvert, answer: [REAL], answerAt: 200, stagger: 0.01 });
        ok('CONTROL: reset FIRST and the answer second — both copies end with the capability the wrapper stated (so ① measures the guard, not a payload this arm broke)',
          nowC.supported === true && nowC.queueOps === true && preC.supported === true && preC.queueOps === true,
          JSON.stringify({ nowC, preC }));
      }
      // …and the rule's own two directions on the ONE writer, with the SEPARATE
      // stamp: `_dropQueueRow` stamps the ROWS at `now` from a purely local
      // inference, and sharing one clock would let it censor a later advert.
      {
        const mk = () => Object.assign(Object.create(ChatView.prototype), {
          _queue: [], _queueSupported: true, _queueVerbsServed: SEVEN.slice(), _queueNotifSteer: true, _messages: [], _elements: new Map(),
          _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
          _chatInput: { setQueue() { } }, _drainPendingSteers() { }, _refreshQueueChips() { },
        });
        const older = mk();
        ChatView.prototype._setQueueSupported.call(older, true, SEVEN, { at: 2000 });
        ChatView.prototype._setQueueSupported.call(older, false, null, { at: 1000 });
        ok('an advert that arrived BEFORE the newest one is ignored', older._queueSupported === true);
        const newer = mk();
        ChatView.prototype._setQueueSupported.call(newer, true, SEVEN, { at: 1000 });
        ChatView.prototype._setQueueSupported.call(newer, false, null, { at: 2000 });
        ok('NEGATIVE CONTROL: one that arrived AFTER it applies — one rule, two measurements', newer._queueSupported === false);
        const sep = mk();
        ChatView.prototype._setQueue.call(sep, [REAL], { known: true, at: 3000 });   // rows stamped LATE
        ChatView.prototype._setQueueSupported.call(sep, false, null, { at: 2000 });  // advert older than the ROWS
        ok('SEPARATE STAMPS: a ROW statement never censors an ADVERT statement (`_dropQueueRow` stamps rows at `now` from a local inference — one clock would refuse the next payload\'s advert for no reason)',
          sep._queueSupported === false, JSON.stringify({ supported: sep._queueSupported, rows: sep._queue.length }));
      }
    }
  }
}

// ── ⑭ THE SAME QUESTION, END TO END: a real server, a real wrapper, a REAL
//     RESTART and a real browser (2026-09-09) ────────────────────────────────
// ⑬ measures every piece of the restart against a shape WE wrote down. This
// leg writes none of it down: a worktree server spawns the REAL
// codex-chat-wrapper under dtach against a stub app-server, a queued message is
// steered away, the wrapper's 800KB stdout ring is then ROLLED by a long agent
// reply (the production mechanism, not a truncation we perform), the server is
// SIGKILLed and booted again — and the questions are asked of the artifacts
// that survive: the buffer file, the `attached` payload, the wrapper's answer,
// and the strip in a headless browser.
//
// TWO directions, because the guess is wrong BOTH ways:
//   A steered its message away  ⇒ the wrapper's queue is EMPTY and the strip
//     must end EMPTY (the ghost row is what the report was about);
//   B left its message queued   ⇒ the wrapper's queue holds a REAL row and the
//     server's post-restart `[]` hides it until the resync lands.
// The NEGATIVE CONTROL is a boot of the same server with the ask gated off
// (one condition, asserted to have been patched) against the SAME running
// wrappers: nothing corrects either session, ever.
console.log('— ⑭ a REAL restart: worktree server + real wrapper + stub app-server + headless chrome');
{
  const { spawn, execFileSync } = await import('node:child_process');
  const { scratch, freePorts } = await import('./scratch.mjs');
  const { gitEnvFrom } = await import('./git-env.mjs');
  const WebSocket = require('ws');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 20000, step = 100) => {
    const t0 = Date.now();
    for (;;) {
      let v; try { v = await fn(); } catch { v = null; }
      if (v) return v;
      if (Date.now() - t0 > ms) return null;
      await sleep(step);
    }
  };
  const CHROME14 = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  // The ONE sanitized git environment (scripts/git-env.mjs): this suite runs
  // inside somebody else's git process — the pre-push hook exports GIT_DIR and
  // GIT_INDEX_FILE, and a worktree add obeys every one of them.
  const GIT_ENV = gitEnvFrom(process.env);
  // PER-PROCESS scratch + FREE ports (2.369.76): this box hosts ~160 checkouts
  // and the heavy tier is not the only thing running on it.
  const ROOT = scratch('qsteer-restart');
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(ROOT, { recursive: true });
  const wt = path.join(ROOT, 'wt');
  const fakeHome = path.join(ROOT, 'home');
  const stubPath = path.join(ROOT, 'codex-stub');
  const cwdOf = (n) => path.join(ROOT, 'cwd-' + n);
  for (const d of [fakeHome, cwdOf('a'), cwdOf('b'), cwdOf('c')]) fs.mkdirSync(d, { recursive: true });
  const [PORT, CDP_PORT] = await freePorts(2);

  // The stub `codex`. Only the app-server surface the wrapper actually calls,
  // plus two CONTROL FILES in the session's own cwd (one stub per session, so
  // each obeys only its own half of the test):
  //   flood → a long agent reply into the OPEN turn: this is what rolls the
  //           wrapper's ring in production, and the leg refuses to fake it;
  //   drain → the app-server drops its queue WITHOUT notifying (it drains its
  //           own queue when a turn ends), which is how a client legitimately
  //           ends up holding a row the wrapper no longer has.
  const STUB = `#!/usr/bin/env node
'use strict';
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.153.4-stub\\n'); process.exit(0); }
const fs = require('fs'), path = require('path');
const CWD = process.env.CODEX_WEBUI_CWD || process.cwd();
const flood = path.join(CWD, 'flood'), drain = path.join(CWD, 'drain');
const TID = 'th-' + path.basename(CWD) + '-0000-0000-0000-000000000000';
const send = (o) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\\n');
const note = (method, params) => send({ method, params });
const changed = () => note('thread/queue/changed', { threadId: TID });
const BIG = 'x'.repeat(40000);
let buf = '', turns = 0, qseq = 0, queue = [], activeTurn = null;
setInterval(() => {
  let f = false, d = false;
  try { fs.unlinkSync(flood); f = true; } catch { }
  try { fs.unlinkSync(drain); d = true; } catch { }
  if (d) queue = [];
  if (f && activeTurn) for (let i = 0; i < 40; i++) note('item/completed', { threadId: TID, turnId: activeTurn, item: { type: 'agentMessage', id: 'flood-' + Date.now() + '-' + i, text: BIG } });
}, 100);
process.stdin.setEncoding('utf8');
process.stdin.on('end', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) !== -1) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id === undefined || !m.method) continue;
    if (m.method === 'thread/start') { send({ id: m.id, result: { thread: { id: TID } } }); continue; }
    if (m.method === 'turn/start') {
      const tid = 'turn-' + (++turns); activeTurn = tid;
      send({ id: m.id, result: { turn: { id: tid } } });
      note('turn/started', { turn: { id: tid } });
      continue;
    }
    if (m.method === 'thread/queue/add') {
      const q = { id: 'q' + (++qseq), input: m.params.input, clientUserMessageId: m.params.clientUserMessageId };
      queue.push(q); send({ id: m.id, result: { queuedSubmission: q } }); changed(); continue;
    }
    if (m.method === 'thread/queue/list') { send({ id: m.id, result: { data: queue.slice(), nextCursor: null } }); continue; }
    if (m.method === 'thread/queue/delete') {
      const at = queue.findIndex((q) => q.id === m.params.queuedSubmissionId);
      if (at < 0) { send({ id: m.id, result: { deleted: false } }); continue; }
      queue.splice(at, 1); send({ id: m.id, result: { deleted: true } }); changed(); continue;
    }
    if (m.method === 'turn/interrupt') { const e = activeTurn; activeTurn = null; send({ id: m.id, result: {} }); note('turn/completed', { turn: { id: e }, status: 'interrupted' }); continue; }
    send({ id: m.id, result: {} });
  }
});
`;
  fs.writeFileSync(stubPath, STUB, { mode: 0o755 });

  // The worktree: HEAD checked out, then the WORKING TREE's code overlaid
  // (2.335.1 — a worktree checks out HEAD, so a pre-commit run would otherwise
  // test the PREVIOUS release). data/ is ONLY the tracked agent tools; the
  // repo's data/ is PRODUCTION (#127 class).
  execFileSync('git', ['-C', REPO, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', env: GIT_ENV });
  for (const f of ['src', 'public', 'server.js', 'package.json']) {
    execFileSync('rm', ['-rf', path.join(wt, f)]);
    execFileSync('cp', ['-r', path.join(REPO, f), path.join(wt, f)]);
  }
  execFileSync('rm', ['-rf', path.join(wt, 'data')]);
  fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
  execFileSync('cp', ['-r', path.join(REPO, 'data/bin'), path.join(wt, 'data/bin')]);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));

  const BUFDIR = path.join(wt, 'data', 'session-buffers');
  const WSH = path.join(wt, 'src', 'ws-handler.js');
  const WSH_PRISTINE = fs.readFileSync(WSH, 'utf8');
  let srv = null, chrome = null, cleaned = false, srvLog = () => '';
  const sids = [];
  const cleanup = () => {
    if (cleaned) return; cleaned = true;
    // Every wrapper this leg started lives in dtach and OUTLIVES the server by
    // design — that is the property under test, so the teardown is explicit:
    // each sidecar names its own pid, inside our own scratch dir.
    try {
      for (const f of fs.readdirSync(BUFDIR)) {
        if (!f.endsWith('.json')) continue;
        try { const pid = JSON.parse(fs.readFileSync(path.join(BUFDIR, f), 'utf8'))?.pid; if (pid) process.kill(pid, 'SIGKILL'); } catch { }
      }
    } catch { }
    try { chrome?.kill('SIGKILL'); } catch { }
    try { srv?.kill('SIGKILL'); } catch { }
    endRootsAndSay([ROOT]);   // the hub's device agent (one per HOME, kept across the restarts) — before its root goes
    try { execFileSync('git', ['-C', REPO, 'worktree', 'remove', '--force', wt], { stdio: 'ignore', env: GIT_ENV }); } catch { }
    try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  };
  process.on('exit', cleanup);
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

  // B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
  // vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
  // names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
  const Q_TMP = path.join(ROOT, 'tmp'), Q_XDG = path.join(ROOT, 'xr'); for (const d of [Q_TMP, Q_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const boot = async () => {
    srv = spawn(process.execPath, ['server.js'], {
      cwd: wt,
      env: { ...driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [ROOT, fakeHome], tmp: Q_TMP, xdg: Q_XDG }), ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: fakeHome, CODEX_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    srv.stdout.on('data', (d) => { out += d; });
    srv.stderr.on('data', (d) => { out += d; });
    srvLog = () => out;                        // the CURRENT boot's log (`mk` runs against three of them)
    const up = await until(async () => { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { return false; } }, 60000, 250);
    return { up, log: () => out };
  };
  const restart = async () => {
    try { srv.kill('SIGKILL'); } catch { }
    await sleep(800);
    return boot();
  };
  // ONE socket per question, every frame kept: the resync's answer arrives as
  // an ordinary broadcast op AFTER the `attached` payload, so the assertion is
  // about a conversation, not a single reply.
  const openWs = async () => {
    const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    const frames = [];
    await new Promise((res, rej) => { w.on('open', res); w.on('error', rej); });
    w.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
    return { w, frames, send: (o) => w.send(JSON.stringify(o)), close: () => { try { w.close(); } catch { } } };
  };
  const queueOps = (frames, sid) => frames.filter((f) => f.type === 'msg' && f.sessionId === sid && f.op === 'meta' && f.subtype === 'queue');
  const sidecar = (sid) => { try { return JSON.parse(fs.readFileSync(path.join(BUFDIR, sid + '.json'), 'utf8')); } catch { return null; } };
  const bufferFile = (sid) => { try { return fs.readFileSync(path.join(BUFDIR, sid + '.buf'), 'utf8'); } catch { return ''; } };

  const boot1 = await boot();
  ok('⑭ setup: an isolated worktree server is up (its own data/, a fake HOME, a stub `codex` — never the production checkout)', !!boot1.up, boot1.log().slice(-600));

  if (!boot1.up) {
    ok('⑭ ran', false, 'the worktree server never answered — the rest of ⑭ did not run');
  } else {
    // ── the sessions, driven through the REAL create/chat-input/queue-op path ──
    const mk = async (name, { steer }) => {
      const c = await openWs();
      c.send({ type: 'create', backend: 'codex', mode: 'chat', cwd: cwdOf(name), reqId: 'mk-' + name });
      const created = await until(() => c.frames.find((f) => f.type === 'created'), 60000);
      ok(`${name}: a codex chat session is created through the real spawn path (real wrapper under dtach, stub app-server)`, !!created, srvLog().slice(-600));
      if (!created) return null;
      const sid = created.sessionId; sids.push(sid);
      ok(`${name}: the RUNNING wrapper adverts caps.queueResync in the sidecar it writes`,
        !!(await until(() => sidecar(sid)?.caps?.queueResync === true, 30000)), JSON.stringify(sidecar(sid)?.caps));
      c.send({ type: 'attach', sessionId: sid });
      await until(() => c.frames.find((f) => f.type === 'attached' && f.sessionId === sid), 60000);
      // a turn, so the next message QUEUES instead of starting one
      c.send({ type: 'chat-input', sessionId: sid, text: 'start a turn', msgId: `${name}-go` });
      ok(`${name}: a turn is running (the queue only exists while one is)`, !!(await until(() => sidecar(sid)?.activeTurnId, 30000)), JSON.stringify(sidecar(sid)?.activeTurnId));
      c.send({ type: 'chat-input', sessionId: sid, text: `the ${name} message`, msgId: `${name}-q` });
      const withRow = await until(() => queueOps(c.frames, sid).slice(-1).find((o) => (o.items || []).length === 1), 30000);
      ok(`${name}: it QUEUES and the wrapper publishes the row`, !!withRow, JSON.stringify(queueOps(c.frames, sid).map((o) => (o.items || []).length)));
      const rowId = withRow?.items?.[0]?.id || null;
      if (steer) {
        c.send({ type: 'queue-op', sessionId: sid, op: 'steer', id: rowId });
        ok(`${name}: STEERED — the wrapper's queue is now EMPTY and it says so`,
          !!(await until(() => queueOps(c.frames, sid).slice(-1).find((o) => (o.items || []).length === 0), 30000)),
          JSON.stringify(queueOps(c.frames, sid).map((o) => (o.items || []).length)));
      }
      return { sid, rowId, c };
    };
    const A = await mk('a', { steer: true });
    const B = await mk('b', { steer: false });

    // ── THE RING, ROLLED FOR REAL ────────────────────────────────────────────
    // A long agent reply into the open turn. The wrapper writes every record to
    // its 800KB buffer and drops the HEAD, so the queue publication scrolls out
    // of the very file a restarted server rebuilds from. Measured on the file,
    // never assumed.
    if (A && B) {
      for (const s of ['a', 'b']) fs.writeFileSync(path.join(cwdOf(s), 'flood'), '1');
      const rolled = await until(() => [A, B].every((s) => bufferFile(s.sid).length > 400000 && !bufferFile(s.sid).includes('queue_changed')), 90000, 250);
      ok('THE RING ROLLED: after a long reply neither buffer file carries a `queue_changed` any more — the record a restarted server would have learned from is GONE',
        !!rolled, JSON.stringify([A, B].map((s) => ({ bytes: bufferFile(s.sid).length, queueRecords: (bufferFile(s.sid).match(/queue_changed/g) || []).length }))));
      A.c.close(); B.c.close();
    }

    // ── THE NEGATIVE CONTROL FIRST: the same wrappers, a server that does not ask ──
    // One condition gated off (asserted to have been patched), the SAME dtach
    // wrappers still holding both queues. Nothing corrects either session.
    if (A && B) {
      const patched = WSH_PRISTINE.replace('if (!queueAdvert.queueKnown && session.pty && wcapsAttach.queueResync',
        'if (false && !queueAdvert.queueKnown && session.pty && wcapsAttach.queueResync');
      ok('PRE-FIX control: the ask is gated off in the worktree copy of the REAL ws-handler (the patch hit)', patched !== WSH_PRISTINE);
      fs.writeFileSync(WSH, patched);
      const b2 = await restart();
      ok('PRE-FIX control: the server boots again and the dtach wrappers survived it (that survival is the whole premise)', !!b2.up, b2.log().slice(-600));
      if (b2.up) {
        for (const [name, S] of [['a', A], ['b', B]]) {
          const c = await openWs();
          c.send({ type: 'attach', sessionId: S.sid });
          const att = await until(() => c.frames.find((f) => f.type === 'attached' && f.sessionId === S.sid), 60000);
          ok(`PRE-FIX ${name}: the rebuilt normalizer reports an EMPTY queue and knows it never heard one (queueKnown false) — the guess`,
            !!att && (att.queue || []).length === 0 && att.queueKnown === false, JSON.stringify({ queue: att?.queue, known: att?.queueKnown }));
          await sleep(6000);
          ok(`PRE-FIX ${name}: …and NOTHING corrects it — no publication ever arrives, so waiting is not a fix`,
            queueOps(c.frames, S.sid).length === 0, JSON.stringify(queueOps(c.frames, S.sid)));
          c.close();
        }
      }
      fs.writeFileSync(WSH, WSH_PRISTINE);
    }

    // ── THE FIX, on the same wrapper processes ───────────────────────────────
    const b3 = (A && B) ? await restart() : null;
    if (b3) ok('the fixed server boots against the SAME running wrappers (nothing about the sessions changed — only the server did)', !!b3.up, b3.log().slice(-600));
    const attachAndWait = async (S) => {
      const c = await openWs();
      c.send({ type: 'attach', sessionId: S.sid });
      const att = await until(() => c.frames.find((f) => f.type === 'attached' && f.sessionId === S.sid), 60000);
      const answer = await until(() => queueOps(c.frames, S.sid).slice(-1)[0], 30000);
      return { c, att, answer };
    };
    if (b3?.up) {
      {
        const { c, att, answer } = await attachAndWait(A);
        ok('A (steered away): the attach payload says the queue is a GUESS — `queue: []` with queueKnown FALSE, controls still on',
          !!att && (att.queue || []).length === 0 && att.queueKnown === false && att.queueSupported === true && verdictOf((att.queueVerbs || []).includes('steer')),
          JSON.stringify({ queue: att?.queue, known: att?.queueKnown, supported: att?.queueSupported, verbs: att?.queueVerbs }));
        ok('…and the WRAPPER answers within the round trip with an authoritative EMPTY publication (the answer a rebuilt normalizer cannot produce for itself)',
          !!answer && gateOf(Array.isArray(answer.items)) && answer.items.length === 0 && answer.supported === true, JSON.stringify(answer));
        const c2 = await openWs();
        c2.send({ type: 'attach', sessionId: A.sid });
        const att2 = await until(() => c2.frames.find((f) => f.type === 'attached' && f.sessionId === A.sid), 60000);
        ok('…so the NEXT attach states it as a FACT (queueKnown true) — the ask is self-limiting, not one frame per attach',
          att2?.queueKnown === true, JSON.stringify({ known: att2?.queueKnown, queue: att2?.queue }));
        c.close(); c2.close();
      }
      {
        const { c, att, answer } = await attachAndWait(B);
        ok('B (still queued): the same guess on the wire — and here it is the OPPOSITE error, a real pending message the server cannot see',
          !!att && (att.queue || []).length === 0 && att.queueKnown === false, JSON.stringify({ queue: att?.queue, known: att?.queueKnown }));
        ok('…and the wrapper hands the REAL row back, so the strip comes back rather than staying empty for ever',
          !!answer && (answer.items || []).length === 1 && verdictOf(/the b message/.test(JSON.stringify(answer.items))), JSON.stringify(answer));
        c.close();
      }
    }

    // ── THE BROWSER ─────────────────────────────────────────────────────────
    if (!CHROME14) {
      console.log('  SKIP: no chrome/chromium on this box — the DOM half of ⑭ did not run');
    } else if (!read('public/bundle.js').includes('queueKnown')) {
      ok('the built bundle carries this change (run `npm run build` — the DOM half tests the BUILT client, not the source)', false);
    } else if (b3?.up && A && B) {
      const profile = path.join(ROOT, 'chrome');
      chrome = spawn(CHROME14, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--no-sandbox', '--disable-gpu',
        '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
      let cws = null;
      try {
        const target = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'), 40000, 250);
        if (!target) throw new Error('chrome never exposed a CDP page target');
        cws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
        await new Promise((r, j) => { cws.on('open', r); cws.on('error', j); });
        let seq = 0; const pend = new Map();
        cws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
        const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cws.send(JSON.stringify({ id, method, params })); });
        const evaljs = async (expr) => {
          const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
          if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
          return r.result?.result?.value;
        };
        await cdp('Runtime.enable'); await cdp('Page.enable');
        await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
        const ready = await until(() => evaljs('!!(window.app && window.app.ready && window.app.wm)').catch(() => false), 60000, 300);
        await evaljs('window.app.ready.then(() => true)').catch(() => { });
        ok('BROWSER: the real client is loaded against the live worktree server', !!ready);
        // ONE window per session, and each strip is read from ITS OWN container
        // (a document-wide query finds another window's first).
        const openWin = async (sid, label, cwd) => evaljs(`(async () => {
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          const win = window.app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(label)}, ${JSON.stringify(cwd)}, { mode: 'chat', backend: 'codex' });
          for (let i = 0; i < 100; i++) { if (window.app.sessions.get(win.id)?._container) break; await sleep(200); }
          const v = window.app.sessions.get(win.id);
          window.__q = window.__q || {};
          window.__q[${JSON.stringify(sid)}] = v;
          return !!v;
        })()`);
        const strip = (sid) => evaljs(`(() => {
          const v = window.__q[${JSON.stringify(sid)}];
          if (!v || !v._container) return { rows: -1, red: -1, texts: [] };
          const rows = [...v._container.querySelectorAll('.chat-queue-item')];
          return { rows: rows.length, red: v._container.querySelectorAll('.chat-queue-item[data-queue-state="refused"]').length,
                   texts: rows.map((r) => (r.querySelector('.chat-queue-preview')?.textContent || '').trim()) };
        })()`);
        ok('BROWSER: session A is open', (await openWin(A.sid, 'A', cwdOf('a'))) === true);
        ok('BROWSER: session B is open', (await openWin(B.sid, 'B', cwdOf('b'))) === true);
        // A: the ghost is what this whole change removes — the strip ends EMPTY.
        const aEnd = await until(async () => { const s = await strip(A.sid); return s && s.rows === 0 ? s : null; }, 30000, 250);
        ok('BROWSER A: the strip is EMPTY — that message left the queue an hour and one restart ago, and nothing on screen claims otherwise',
          !!aEnd && aEnd.rows === 0 && aEnd.red === 0, JSON.stringify(await strip(A.sid)));
        // B: the answer ARRIVES — "show nothing until the wrapper speaks" is a
        // round trip, not a permanent loss.
        const bEnd = await until(async () => { const s = await strip(B.sid); return s && s.rows === 1 ? s : null; }, 40000, 250);
        ok('BROWSER B: the REAL queued row is back on the strip within the round trip (the server never knew it — the wrapper did)',
          !!bEnd && bEnd.rows === 1 && gateOf(/the b message/.test(bEnd.texts.join(' '))) && bEnd.red === 0, JSON.stringify(await strip(B.sid)));

        // ── 'gone': the row LEAVES, and is never painted red ────────────────
        // A queue the app-server drained WITHOUT telling the wrapper is how a
        // client legitimately holds a row that no longer exists. The user
        // clicks ✕ on it — a real DOM click, through the real ws.
        const C = await mk('c', { steer: false });
        if (C) {
          const rec = await openWs();            // a recorder, so the REAL verdict frame can be replayed below
          rec.send({ type: 'attach', sessionId: C.sid });
          await until(() => rec.frames.find((f) => f.type === 'attached' && f.sessionId === C.sid), 60000);
          ok('BROWSER: session C is open', (await openWin(C.sid, 'C', cwdOf('c'))) === true);
          ok('BROWSER C: its queued row is on the strip',
            !!(await until(async () => { const s = await strip(C.sid); return s && s.rows === 1 ? s : null; }, 30000, 250)), JSON.stringify(await strip(C.sid)));
          fs.writeFileSync(path.join(cwdOf('c'), 'drain'), '1');   // the app-server drains its own queue, silently
          await sleep(1500);
          ok('BROWSER C: the row is STILL on screen after the app-server dropped it silently — a real client holding a row nobody can act on',
            (await strip(C.sid)).rows === 1, JSON.stringify(await strip(C.sid)));
          const reds = [];
          const clicked = await evaljs(`(() => {
            const v = window.__q[${JSON.stringify(C.sid)}];
            const b = v._container.querySelector('.chat-queue-item [data-queue-op="remove"]');
            if (!b) return false; b.click(); return true;
          })()`);
          ok('BROWSER C: the ✕ on that row is clicked (a real DOM click through the real ws)', clicked === true);
          const gone = await until(async () => { const s = await strip(C.sid); reds.push(s.red); return s.rows === 0 ? s : null; }, 30000, 150);
          ok('BROWSER C: the row DISAPPEARS — the wrapper is authoritative about absence, so `gone` removes it', !!gone, JSON.stringify(await strip(C.sid)));
          ok('…and it is never painted REFUSED on the way out (the red ghost is the state the report was about)',
            reds.length > 0 && verdictOf(reds.every((n) => n === 0)), JSON.stringify(reds));
          const verdict = rec.frames.filter((f) => f.type === 'msg' && f.sessionId === C.sid && f.op === 'meta' && f.subtype === 'queue-result').slice(-1)[0];
          ok("THE WIRE: the wrapper's verdict really is `gone` (ok:false) — the client is not guessing",
            !!verdict && verdict.ok === false && verdict.reason === 'gone', JSON.stringify(verdict));
          rec.close();
          // …and THAT frame, given to the PRE-FIX client, paints the row red and
          // keeps it: both halves are judged on the SAME bytes off the wire.
          if (verdict) {
            const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
            const cvSrc = read('src/lib/chat-view.js');
            const LINE = "      if (op.ok === false && op.reason === 'gone') this._dropQueueRow(op.id);\n";
            ok('PRE-FIX control: the drop is a real line of the product source', verdictOf(cvSrc.includes(LINE)));
            const copy = MUTQ.write('src/lib/chat-view.js', editAnchor(cvSrc, LINE, '', "src/lib/chat-view.js"), 'gone-prefix');
            try {
              const { ChatView: Pre } = await import(copy);
              const drive = (CV) => {
                const seen = { items: null, results: [] };
                const v = Object.assign(Object.create(CV.prototype), {
                  sessionId: C.sid, _queue: [{ id: verdict.id, msgId: 'mq', preview: 'the c message' }], _queueSupported: true,
                  _queueVerbsServed: ['remove', 'steer'], _messages: [], _elements: new Map(), _disposed: false,
                  _getSessionIds: () => ({ backend: 'codex' }), winInfo: { backend: 'codex' },
                  _chatInput: { setQueue: (items) => { seen.items = items; }, setQueueOpResult: (...a) => seen.results.push(a) },
                  _renderers: { appendSystem() { } }, _drainPendingSteers() { }, _refreshQueueChips() { },
                });
                CV.prototype._onMeta.call(v, verdict);
                return { v, seen };
              };
              const pre = drive(Pre), now = drive(ChatView);
              ok('PRE-FIX: the SAME frame leaves the row in place and marks it REFUSED — the red ghost, reproduced from the product source',
                pre.v._queue.length === 1 && pre.seen.items === null && pre.seen.results[0]?.[1] === false, JSON.stringify({ q: pre.v._queue, strip: pre.seen.items }));
              ok('FIXED: the same frame removes it', now.v._queue.length === 0 && (now.seen.items || []).length === 0, JSON.stringify(now.v._queue));
            } finally { /* MUTQ's scratch dir is removed at exit */ }
          }
        }

        // ── ⑭b THE WINDOW THAT STAYED OPEN ACROSS THE RESTART ──────────────
        // Everything above opens FRESH windows AFTER the reboot, so the payload
        // is applied the moment it lands and always wins. The reported shape is
        // the other one: the window was already open, a restart always changes
        // `normEpoch`, and that branch DEFERS the payload behind 2.338.0's
        // 0-500ms render stagger — while the resync that same attach asked for
        // is answered in ~10ms. Two arms of ONE experiment, differing in one
        // file: the same live sessions, the same real wrappers, the same real
        // restart, the same pinned stagger, and the SAME sequence of calls into
        // the client — only the outcome differs.
        const ESBUILD = path.join(REPO, 'node_modules/.bin/esbuild');
        const CVW = path.join(wt, 'src', 'lib', 'chat-view.js');
        const CVW_PRISTINE = fs.existsSync(CVW) ? fs.readFileSync(CVW, 'utf8') : '';
        const GUARD14 = '    if ((this._queueStatedAt || 0) > at) return;\n';
        // 2.369.191 (lane S1, B-63f1 ②): a SECOND layer now removes this race — the ops of the stagger
        // window are HELD and drained after the slab, so the answer can no longer land before the stale
        // payload. The old layer's control must strip the new layer too (else it reproduces nothing), the
        // recency guard is proven on its own with the hold removed, and the whole product runs last.
        const HOLD14 = '    if (this._resetPending) { this._holdResetOp(op); return; }\n';
        if (!fs.existsSync(ESBUILD)) {
          ok('⑭b: esbuild is available to rebuild the worktree bundle (the arms differ by ONE source line, so each needs its own build)', false, ESBUILD);
        } else if (!CVW_PRISTINE.includes(GUARD14) || CVW_PRISTINE.split(HOLD14).length !== 2) {
          ok('⑭b: the recency guard and the reset hold are real lines of the worktree copy of chat-view.js (the hold exactly once)', false, CVW);
        } else {
          // The page must run the bytes we just built, not a cached bundle.
          await cdp('Network.enable');
          await cdp('Network.setCacheDisabled', { cacheDisabled: true });
          const buildBundle = () => execFileSync(ESBUILD, ['src/client.js', '--bundle', '--outfile=public/bundle.js',
            '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css'], { cwd: wt, stdio: 'pipe' });
          const sidJson = (s) => JSON.stringify(s);
          // ONE arm: reload the page onto the freshly built bundle, re-open both
          // windows, wait for the strips to reach their pre-restart truth,
          // instrument `_setQueue` (a pass-through recorder — the ONE writer is
          // where the two arms diverge), PIN the stagger to the top of the
          // product's own range, and then really SIGKILL the server.
          const arm = async (label, expectGuard) => {
            await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
            await until(() => evaljs('!!(window.app && window.app.ready && window.app.wm)').catch(() => false), 60000, 300);
            await evaljs('window.app.ready.then(() => true)').catch(() => { });
            // EXACTLY ONE window per session. The layout autosave re-opens the
            // windows the earlier phase left behind, and the ask is
            // SELF-LIMITING: whichever view attaches first gets `queueKnown:
            // false`, provokes the resync and turns the fact on — every other
            // view then receives a payload that already KNOWS, so the branch
            // under test never runs in the one this arm is instrumenting (the
            // first run of this leg measured exactly that, and read it as "the
            // deferred payload never happened"). Only ids THIS leg created are
            // closed — never a heuristic sweep of somebody's workspace.
            const closed = await evaljs(`(() => {
              const mine = ${JSON.stringify(sids)};
              const ids = [];
              for (const [winId, v] of window.app.sessions) if (v && mine.includes(v.sessionId)) ids.push(winId);
              for (const id of ids) { try { window.app.wm.closeWindow(id); } catch (e) { } }
              return ids.length;
            })()`);
            await sleep(400);
            await openWin(A.sid, 'A', cwdOf('a'));
            await openWin(B.sid, 'B', cwdOf('b'));
            const views = await evaljs(`(() => {
              const n = {};
              for (const [, v] of window.app.sessions) if (v && v.sessionId) n[v.sessionId] = (n[v.sessionId] || 0) + 1;
              return n;
            })()`);
            ok(`⑭b ${label}: exactly ONE window per session (${closed} restored duplicates closed) — the resync ask is self-limiting, so a second view would answer this arm's question instead`,
              views?.[A.sid] === 1 && views?.[B.sid] === 1, JSON.stringify(views));
            const settled = await until(async () => ((await strip(B.sid)).rows === 1 ? true : null), 60000, 250);
            ok(`⑭b ${label}: both windows are open and B's real queued row is on the strip BEFORE the restart`,
              !!settled && (await strip(A.sid)).rows === 0, JSON.stringify({ a: await strip(A.sid), b: await strip(B.sid) }));
            // ROLL THE RING AGAIN — the premise, re-established rather than
            // assumed. Every resync since the first roll wrote a FRESH
            // `queue_changed` into that stdout, so by now the next rebuild
            // would see one and the payload would be a FACT: the first run of
            // this leg measured exactly that (one `known:true` call, no
            // placeholder, both arms "passing" for the wrong reason). Same
            // production mechanism as above: a long agent reply into the open
            // turn, measured on the buffer file.
            for (const s of ['a', 'b']) fs.writeFileSync(path.join(cwdOf(s), 'flood'), '1');
            const rerolled = await until(() => [A, B].every((s) => !bufferFile(s.sid).includes('queue_changed')), 120000, 250);
            ok(`⑭b ${label}: the ring is rolled again — neither buffer carries a \`queue_changed\`, so the reboot below really does rebuild a normalizer that has never heard one`,
              !!rerolled, JSON.stringify([A, B].map((s) => ({ bytes: bufferFile(s.sid).length, queueRecords: (bufferFile(s.sid).match(/queue_changed/g) || []).length }))));
            // WHICH CODE IS THE PAGE RUNNING? Read it off the loaded prototype —
            // a caching question must never be answered by hoping.
            const guardInPage = await evaljs(`(() => { const v = window.__q[${sidJson(B.sid)}];
              return /_queueStatedAt \\|\\| 0\\) > at/.test(String(Object.getPrototypeOf(v)._setQueue)); })()`);
            ok(`⑭b ${label}: the loaded client ${expectGuard ? 'HAS' : 'does NOT have'} the recency guard (read off the prototype the page is running)`,
              guardInPage === expectGuard, String(guardInPage));
            const armed = await evaljs(`(() => {
              window.__calls = {};
              for (const sid of [${sidJson(A.sid)}, ${sidJson(B.sid)}]) {
                const v = window.__q[sid];
                if (!v) return 'no view for ' + sid;
                window.__calls[sid] = [];
                const orig = v._setQueue.bind(v);
                v._setQueue = function (items, opts) {
                  window.__calls[sid].push({ n: (items || []).length, known: !opts || opts.known !== false });
                  return orig(items, opts);
                };
              }
              window.__realRandom = Math.random; Math.random = () => 0.99;
              return Math.random() === 0.99 ? 'ok' : 'the stagger pin did not take';
            })()`);
            ok(`⑭b ${label}: \`_setQueue\` is instrumented and the 0-500ms stagger is PINNED near its top (the defect is an ordering race — sampling it would make this control a coin toss)`,
              armed === 'ok', String(armed));
            const b4 = await restart();
            ok(`⑭b ${label}: the server was SIGKILLed and booted again — the browser window never closed`, !!b4.up, b4.log().slice(-400));
            // both the answer AND the deferred payload have run
            await until(async () => ((await evaljs(`(window.__calls[${sidJson(B.sid)}] || []).length >= 2`)) === true ? true : null), 90000, 200);
            await sleep(2500);   // …and then the whole stagger window again, so what is read is the STEADY state
            const calls = await evaljs('JSON.parse(JSON.stringify(window.__calls))');
            const end = { a: await strip(A.sid), b: await strip(B.sid) };
            await evaljs('Math.random = window.__realRandom; true');
            return { calls: calls || {}, end };
          };

          // ARM 1 — PRE-FIX: the real worktree source with the guard line AND
          // the reset hold (the later layer, 2.369.191) removed, built into the
          // bundle the page loads.
          fs.writeFileSync(CVW, CVW_PRISTINE.replace(GUARD14, '').replace(HOLD14, ''));
          ok('⑭b PRE-FIX: exactly two lines were removed from the worktree copy of the product source (the recency guard and the reset hold)',
            fs.readFileSync(CVW, 'utf8').length === CVW_PRISTINE.length - GUARD14.length - HOLD14.length);
          buildBundle();
          const pre14 = await arm('PRE-FIX', false);
          const bCallsPre = pre14.calls[B.sid] || [];
          ok('⑭b PRE-FIX: the wrapper ANSWERED first (a known list with the real row) and the stale payload followed with its `queueKnown:false` placeholder — the order the incident produces',
            bCallsPre.length >= 2 && bCallsPre[0].known === true && bCallsPre[0].n === 1 && verdictOf(bCallsPre.some((c) => c.known === false && c.n === 0)),
            JSON.stringify(bCallsPre));
          ok('⑭b PRE-FIX: …and the strip ends EMPTY — a message that will really run, held by the wrapper, stated on the wire, and NOWHERE on screen (no row to steer, remove or edit; the ask is self-limiting, so nothing asks again)',
            pre14.end.b.rows === 0, JSON.stringify(pre14.end));

          // ARM 2 — FIXED (the recency layer ALONE): the guard restored, the
          // reset hold still removed — the race's order is the incident's, and
          // the guard alone keeps the row.
          fs.writeFileSync(CVW, CVW_PRISTINE.replace(HOLD14, ''));
          buildBundle();
          const fix14 = await arm('FIXED', true);
          const bCallsFix = fix14.calls[B.sid] || [];
          ok('⑭b FIXED: the SAME two calls arrive in the SAME order — the deferred payload really did run, it was not skipped',
            bCallsFix.length >= 2 && bCallsFix[0].known === true && bCallsFix[0].n === 1 && verdictOf(bCallsFix.some((c) => c.known === false && c.n === 0)),
            JSON.stringify(bCallsFix));
          ok('⑭b FIXED: …and the row is STILL THERE in the steady state — a payload half a second old cannot overwrite the answer it asked for',
            fix14.end.b.rows === 1 && gateOf(/the b message/.test(fix14.end.b.texts.join(' '))) && fix14.end.b.red === 0, JSON.stringify(fix14.end));

          // ARM 3 — THE PRODUCT (both layers, the file restored): the hold
          // drains the answer AFTER the slab, so the stale payload runs first
          // and the answer lands last — the row is there either way.
          fs.writeFileSync(CVW, CVW_PRISTINE);
          buildBundle();
          const both14 = await arm('PRODUCT', true);
          const bCallsBoth = both14.calls[B.sid] || [];
          ok('⑭b PRODUCT: the reset hold ORDERS the two calls — the held payload first, the wrapper\'s answer drained after the slab it post-dates',
            bCallsBoth.length >= 2 && bCallsBoth.findIndex((c) => c.known === false && c.n === 0) >= 0 && bCallsBoth.findIndex((c) => c.known === false && c.n === 0) < bCallsBoth.findIndex((c) => c.known === true && c.n === 1),
            JSON.stringify(bCallsBoth));
          ok('⑭b PRODUCT: …and the row is there in the steady state',
            both14.end.b.rows === 1 && gateOf(/the b message/.test(both14.end.b.texts.join(' '))) && both14.end.b.red === 0, JSON.stringify(both14.end));
          ok('⑭b EVERY ARM: session A — whose message really did leave the queue — ends EMPTY either way (the fix is about recency, not about keeping whatever was on screen)',
            pre14.end.a.rows === 0 && fix14.end.a.rows === 0 && both14.end.a.rows === 0, JSON.stringify({ pre: pre14.end.a, fix: fix14.end.a, both: both14.end.a }));
        }
      } catch (e) {
        ok('the ⑭ browser leg ran', false, String(e.message || e).slice(0, 400));
      } finally {
        try { cws?.close(); } catch { }
        try { chrome?.kill('SIGKILL'); } catch { }
        chrome = null;
      }
    }
    // Kill the sessions we started (their wrappers outlive the server by design).
    try {
      const k = await openWs();
      for (const sid of sids) k.send({ type: 'kill', sessionId: sid });
      await sleep(1500);
      k.close();
    } catch { }
  }
  cleanup();
  process.removeListener('exit', cleanup);
}


// ── ⑯ CLAUDE: THE WRAPPER OWNS THE MID-TURN QUEUE (lane claude-wrapper-queue, 2.369.354) ──
// The REAL data/bin/chat-wrapper.js over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — the turn shape
// measured on 2.1.308: running → result → idle per frame; it QUEUES a mid-turn frame itself and runs it after an
// interrupt). Every declared verb driven against a held row, the refusals, the resync, the drain order, a frame
// VibeSpace typed, a frame with an image held WHOLE, and Stop's order law — then nothing runs after it.
console.log('— ⑯ claude: the wrapper holds a mid-turn frame (remove / reorder / edit / a steer naming a row that left / resync / drain / Stop)');
{
  const { spawn } = require('child_process');
  const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
  const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
  const sleep16 = (ms) => new Promise((r) => setTimeout(r, ms));
  const until16 = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep16(20); } return fn(); };
  const dir16 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-qs-claude-'));
  const cap = path.join(dir16, 'cli-got.jsonl');
  const w = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(dir16, 's.buf'), path.join(dir16, 's.json'), process.execPath, path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs')],
    { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STUB_CAPTURE: cap, STAND_IN_LONG_MS: '4000', VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
  const recs = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
  const got = () => (fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  const gotTexts = () => got().filter((f) => f.type === 'user').map((f) => (Array.isArray(f.message.content) ? f.message.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ') : f.message.content));
  const lastQueue = () => [...recs].reverse().find((r) => r.type === 'queue_changed') || null;
  const results = (op) => recs.filter((r) => r.type === 'queue_op_result' && (!op || r.op === op));
  const send = (line) => w.stdin.write(line + '\n');
  const running = () => recs.filter((r) => r.type === 'system' && r.state === 'running').length;
  try {
    await until16(() => fs.existsSync(path.join(dir16, 's.json')) && !!lastQueue());
    const side = JSON.parse(fs.readFileSync(path.join(dir16, 's.json'), 'utf8'));
    // (five verbs since 2.369.361 — steer / steer-all hand a held row to the running turn, and 'steer' in this hello is the
    // hand-over door's advert: lane claude-steer-inject — and since its acceptance r2 only once the CLI has said a state
    // word: at boot the hello names the .354 three)
    const FIVE = JSON.stringify(['remove', 'steer', 'steer-all', 'reorder', 'edit']), THREE = JSON.stringify(['remove', 'reorder', 'edit']);
    ok('⑯ the sidecar adverts the queue (inputQueue, the .354 three until the CLI proves its state words, queueResync) and the BASELINE publication is an empty queue with its verbs', side.caps?.inputQueue === true && JSON.stringify(side.caps.queueVerbs) === THREE && side.caps.queueResync === true && lastQueue().items.length === 0 && JSON.stringify(lastQueue().verbs) === THREE, side.caps);
    send(ad.formatChatInput('LONG-1 the running turn', 'm-1').stdinPayload);
    await until16(() => running() >= 1);
    await until16(() => JSON.stringify(lastQueue()?.verbs) === FIVE);
    const side2 = JSON.parse(fs.readFileSync(path.join(dir16, 's.json'), 'utf8'));
    ok('⑯ …the CLI\'s first state word proves it: the sidecar AND a fresh publication name the five (the hand-over door)', JSON.stringify(side2.caps?.queueVerbs) === FIVE && JSON.stringify(lastQueue().verbs) === FIVE, { sidecar: side2.caps?.queueVerbs, inBand: lastQueue()?.verbs });
    // an image paste (the client's own frame shape) is held WHOLE; a typed text; a frame VibeSpace typed (auto-resume)
    const IMG = 'iVBORw0KGgo' + 'A'.repeat(400);
    send(ad.formatChatInput(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: IMG } }, { type: 'text', text: 'what is in this picture' }] } }), 'm-img').stdinPayload);
    send(ad.formatChatInput('typed second', 'm-2').stdinPayload);
    send(ad.formatChatInput('continue', 'm-auto', { origin: 'auto-resume' }).stdinPayload);
    await until16(() => (lastQueue()?.items || []).length === 3);
    const q0 = lastQueue();
    ok('⑯ three frames sent mid-turn are HELD — the CLI got only the running one', q0.items.length === 3 && gotTexts().length === 1, { items: q0.items, cli: gotTexts() });
    ok('⑯ each row names its bubble (the frame\'s webui_msg_id), its preview ([image] for the picture), and only a PERSON\'s row offers the edit text', JSON.stringify(q0.items.map((i) => [i.msgId, i.kind, typeof i.text])) === JSON.stringify([['m-img', 'user', 'string'], ['m-2', 'user', 'string'], ['m-auto', 'system', 'undefined']]) && verdictOf(/^\[image\] what is in this picture$/.test(q0.items[0].preview)), q0.items);
    ok('⑯ queued_input names each held bubble (the chip\'s join)', JSON.stringify(recs.filter((r) => r.type === 'queued_input').map((r) => r.msg_id)) === JSON.stringify(['m-img', 'm-2', 'm-auto']));
    const [rImg, r2, rAuto] = q0.items.map((i) => i.id);
    // reorder: the typed one to the FRONT (afterId null), then the picture after the auto row
    send(ad.formatQueueOp({ op: 'reorder', id: r2, afterId: null }));
    await until16(() => results('reorder').length === 1);
    send(ad.formatQueueOp({ op: 'reorder', id: rImg, afterId: rAuto }));
    await until16(() => results('reorder').length === 2);
    ok('⑯ reorder: afterId null = the front, an anchor = right after it', JSON.stringify(lastQueue().items.map((i) => i.msgId)) === JSON.stringify(['m-2', 'm-auto', 'm-img']) && verdictOf(results('reorder').every((r) => r.ok)), lastQueue().items.map((i) => i.msgId));
    send(ad.formatQueueOp({ op: 'reorder', id: r2, afterId: 'q-gone' }));
    await until16(() => results('reorder').length === 3);
    ok('⑯ reorder onto an anchor that left the queue puts the row BACK and says anchor-gone', results('reorder')[2].ok === false && results('reorder')[2].reason === 'anchor-gone' && JSON.stringify(lastQueue().items.map((i) => i.msgId)) === JSON.stringify(['m-2', 'm-auto', 'm-img']));
    // edit: the picture's words change, the picture stays; the auto row is not the person's to rewrite
    send(ad.formatQueueOp({ op: 'edit', id: rImg, text: 'describe it in one line' }));
    send(ad.formatQueueOp({ op: 'edit', id: rAuto, text: 'something else' }));
    await until16(() => results('edit').length === 2);
    ok('⑯ edit rewrites the first text block only (the image stays — BY EXCLUSION, the acp/codex rule)', results('edit')[0].ok === true && lastQueue().items.find((i) => i.id === rImg).text === 'describe it in one line' && verdictOf(/^\[image\] describe it in one line$/.test(lastQueue().items.find((i) => i.id === rImg).preview)));
    ok('⑯ a frame VibeSpace typed (webui_origin) is not-editable', results('edit')[1].ok === false && results('edit')[1].reason === 'not-editable');
    // the verbs this harness does NOT serve are reported, never silent (the adapter refuses them first; this is the
    // arm for a frame that reaches the wrapper anyway). STEER IS SERVED since 2.369.361 (lane claude-steer-inject — it hands
    // a held row to the running turn: scripts/test-claude-steer.mjs ②③④); here it names a row that left: gone, honestly
    send(JSON.stringify({ type: 'queue-op', op: 'steer', id: 'q-left' }));
    send(JSON.stringify({ type: 'queue-op', op: 'run-now', id: r2 }));
    send(JSON.stringify({ type: 'queue-op', op: 'remove', id: 'q-nobody' }));
    await until16(() => results().length >= 8);
    ok('⑯ run-now ⇒ not-startable, a steer / remove naming a row that is not held ⇒ gone — each a result, nothing changed', results('steer')[0]?.reason === 'gone' && results('run-now')[0]?.reason === 'not-startable' && results('remove').find((r) => r.id === 'q-nobody')?.reason === 'gone' && lastQueue().items.length === 3);
    // resync: the same queue, stated again (an empty one too, below)
    const nQ = recs.filter((r) => r.type === 'queue_changed').length;
    send(ad.formatQueueResync());
    await until16(() => recs.filter((r) => r.type === 'queue_changed').length === nQ + 1);
    ok('⑯ queue-resync re-states the WHOLE queue, out loud (a rebuilt server\'s `queue: []` is a guess)', JSON.stringify(lastQueue().items.map((i) => i.msgId)) === JSON.stringify(['m-2', 'm-auto', 'm-img']));
    ok('⑯ none of the queue verbs ever reached the CLI', !got().some((f) => f.type === 'queue-op' || f.type === 'queue-resync'));
    // remove the auto row; then the DRAIN: one frame per turn end, in the strip's order
    send(ad.formatQueueOp({ op: 'remove', id: rAuto }));
    await until16(() => lastQueue().items.length === 2);
    await until16(() => gotTexts().length === 3, 8000);
    const order = gotTexts();
    ok('⑯ the drain: when the running turn ends, ONE held frame goes; the next waits for the end of the turn it started — in the strip\'s order', JSON.stringify(order) === JSON.stringify(['LONG-1 the running turn', 'typed second', 'describe it in one line']), order);
    const imgFrame = got().find((f) => f.type === 'user' && Array.isArray(f.message.content) && f.message.content.some((b) => b.type === 'image'));
    ok('⑯ the picture reached the CLI WHOLE (its base64 untouched, the edited words beside it)', !!imgFrame && imgFrame.message.content.find((b) => b.type === 'image').source.data === IMG);
    await until16(() => lastQueue().items.length === 0);
    // Stop's order law: a new running turn + two held (one the person's, one VibeSpace's)
    send(ad.formatChatInput('LONG-2 a second long turn', 'm-3').stdinPayload);
    await until16(() => gotTexts().length === 4);
    send(ad.formatChatInput('held, then Stop', 'm-4').stdinPayload);
    send(ad.formatChatInput('/compact', 'm-5', { origin: 'dispatch' }).stdinPayload);
    await until16(() => lastQueue().items.length === 2);
    const atStop = recs.length;
    send(ad.formatInterrupt());
    await until16(() => got().some((f) => f.type === 'control_request'));
    await sleep16(300);
    const after = recs.slice(atStop).filter((r) => r.type !== '_stdin_ack').map((r) => r.type + (r.reason ? ':' + r.reason : ''));
    const iRes = after.indexOf('queue_op_result:stopped'), iDrop = after.indexOf('queue_dropped'), iQ = after.indexOf('queue_changed'), iCtl = after.indexOf('control_response');
    ok('⑯ Stop: a stopped result PER held row → ONE queue_dropped → the emptied queue_changed — all before the CLI answers the interrupt', after.filter((t) => t === 'queue_op_result:stopped').length === 2 && iRes === 0 && iDrop > iRes && iQ > iDrop && iCtl > iQ, after);
    const drop = recs.find((r) => r.type === 'queue_dropped');
    ok('⑯ …the put-back carries the PERSON\'s row only (a dispatch\'s /compact is dropped, never put into the composer)', gateOf(drop) && drop.items.length === 1 && drop.items[0].msgId === 'm-4' && drop.items[0].text === 'held, then Stop', drop);
    ok('⑯ …and NOTHING ran after Stop: neither held frame ever reached the CLI', gotTexts().length === 4 && !gotTexts().includes('held, then Stop') && !gotTexts().includes('/compact'), gotTexts());
    // A BACKGROUND HELPER (measured on 2.1.308): the turn that launched it ends in `result`, but the session stays
    // 'running' — no idle — until the helper ends, and the CLI takes a new prompt at once. The gate ends the turn at its
    // result, so a message typed while the helper works goes to the CLI at once (never held behind background work)
    await until16(() => [...recs].reverse().find((r) => r.type === 'system' && r.subtype === 'session_state_changed')?.state === 'idle', 6000);
    const bgMark = recs.length;
    send(ad.formatChatInput('BGAGENT-1 launch a background helper', 'm-bg').stdinPayload);
    await until16(() => recs.slice(bgMark).some((r) => r.type === 'result'));
    await sleep16(200);
    const stillRunning = !recs.slice(bgMark).some((r) => r.type === 'system' && r.state === 'idle');
    const nQueued = recs.filter((r) => r.type === 'queued_input').length;
    const sentAt = Date.now();
    send(ad.formatChatInput('typed while the helper works', 'm-during').stdinPayload);
    const reached = await until16(() => gotTexts().includes('typed while the helper works'), 1500);
    ok('⑯ a background helper keeps the session running past the turn\'s result (no idle) — and a message typed then reaches the CLI at once, never held behind the helper', gateOf(stillRunning) && gateOf(reached) && Date.now() - sentAt < 1500 && recs.filter((r) => r.type === 'queued_input').length === nQueued, { stillRunning, reached, ms: Date.now() - sentAt });
    // …and the turn the CLI starts by itself when the helper ends (its notification — an init, no state change) closes
    // the gate again: a message typed during it IS held, and goes when that turn ends
    await until16(() => gotTexts().length >= 6 && recs.slice(bgMark).filter((r) => r.type === 'system' && r.subtype === 'init').length >= 3, 8000);
    await until16(() => recs.slice(bgMark).some((r) => r.type === 'system' && r.state === 'idle'), 8000);
    ok('⑯ …and once the helper ends, its notification turn runs and only THEN the session says idle (the stand-in\'s measured shape)', verdictOf(recs.slice(bgMark).some((r) => r.type === 'system' && r.state === 'idle')));
  } finally {
    try { w.kill('SIGKILL'); } catch { }
    fs.rmSync(dir16, { recursive: true, force: true });
  }
}

// ── ⑮ THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('— ⑮ the patched copies never touch the tree');
for (const r of copiesCensus(MUTQ.files, MUTQ.dir, REPO, { minCopies: 3 })) ok('⑮ ' + r.name, verdictOf(r.pass), r.detail);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
