#!/usr/bin/env node
// test-exit-rejudge — THE AUTHORITY-CHANGE CENSUS (lane-pairing verify-r3, 2026-09-28). A conversation's reach to a
// machine's network (`use`) or commands (`run`) can be WITHDRAWN by more than the machine's "Who can use it" PATCH:
// two verify rounds found one writer at a time that did not re-judge (a Task Group change, a dead conversation, an
// import …), each leaving an OPEN connection carrying bytes or an "ask me each time" request waiting. The closure:
// every such writer ends in ONE re-judge (src/exit-proxy.js `rejudgeAll`) and this suite is
//   ① THE CENSUS, grep-derived over the tree: every method of src/hosts.js that writes a record's reach facts calls
//     `this._reachChanged(` (server.js → rejudgeAll); every src/task-groups.js method that moves membership calls
//     `this._notify()` (onChange → rejudgeAll); every `activeSessions.delete(` is preceded by `onSessionEnd`; every
//     write of a live session's reach facts (its conversation key, its fork flag, its cwd, its spawn group) is
//     followed by `broadcastActiveSessions()` (→ rejudgeAll), `adoptCapturedId` through each caller; the exit
//     manager's own writers (setAccess / onSessionEnd / onMachineUnpaired) call rejudgeAll and nothing else drops a
//     pair; + planted writers in patched TEXTS (a control per rule: each is caught);
//   ② ONE RUNTIME LEG PER EVENT on the REAL ExitProxyManager with a live forward over an echo "device SOCKS", the REAL
//     HostManager / TaskGroupManager / UserTodoManager in a scratch dir, wired exactly as server.js wires them: the
//     open connection stops carrying bytes, the waiting ask settles by name (its For-you item resolved `revoked` /
//     `conversation-gone`), the row (`view().usedBy`) no longer lists it — and the events that must NOT withdraw
//     (a re-pair, another holder) withdraw nothing;
//   ③ CONTROL: a copy of the manager whose re-judge judges nobody — the session-fact legs go red.
// Zero network beyond loopback, zero vendor calls. Run: node scripts/test-exit-rejudge.mjs
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCR = scratch('exitrejudge');
fs.mkdirSync(SCR, { recursive: true });
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
const T0 = Date.now();
process.setMaxListeners(64); // every world's stores register their own exit flush (≈ 1 per store × 18 worlds)

let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? '\n    ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// r1563 (B-7e49 slice 1, lane bl-tests-e): THE TREE ONCE A RUN — the census and each of its six planted controls called TEXTS(),
// which walked src/ again and read every file from disk; now the listing and every text are this suite's own memo. TEXTS()
// still returns NEW objects (a plant writes into them); only the strings are shared. A missing file still throws (not kept).
const TEXT = new Map();
const read = (rel) => { if (!TEXT.has(rel)) TEXT.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); return TEXT.get(rel); };

// ════════════════════════════════ ① THE CENSUS ════════════════════════════════
/** The 2-space-indented methods of a class file: [{name, line, body}] (header to the next header). */
function methodsOf(src) {
  const lines = src.split('\n'), out = [];
  const HEAD = /^ {2}(?:async\s+|static\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/;
  lines.forEach((l, i) => { const m = HEAD.exec(l); if (m && !['if', 'for', 'while', 'switch', 'catch', 'function'].includes(m[1])) out.push({ name: m[1], line: i + 1 }); });
  return out.map((m, k) => ({ ...m, body: lines.slice(m.line - 1, (out[k + 1] ? out[k + 1].line : lines.length + 1) - 1).join('\n') }));
}
/** ONE place for every census rule — texts in, violations out (so a control can feed planted texts). */
function census(T) {
  const v = [];
  // C1 — a host record's reach facts: its `exit`, the record itself (replaced / removed / reshaped)
  const HOST_WRITE = /\.exit\s*=(?!=)|delete\s+[\w.]+\.exit\b|this\._state\.hosts\s*=(?!=)|this\._state\.hosts\.(?:splice|pop|shift)\(|\bfn\(this\._state\)/;
  const HOST_EXEMPT = {
    constructor: 'boot: nothing is lent yet', _load: 'boot: nothing is lent yet',
    setLastRun: 'lifts a pre-migration record through migrateExitAccess — the same verdict by construction (test-exit-reach pins the rule), then writes lastRun only',
  };
  for (const m of methodsOf(T.hosts)) if (HOST_WRITE.test(m.body) && !HOST_EXEMPT[m.name] && !/this\._reachChanged\(/.test(m.body)) v.push(`hosts.js ${m.name}() writes a record's reach facts without this._reachChanged(…)`);
  // C2 — Task Group membership: the tasks map, a group's sessions / folders / archived
  const TASK_WRITE = /this\._state\.tasks\[[^\]]*\]\s*=(?!=)|delete\s+this\._state\.tasks\[|\.sessions\s*=(?!=)|\.sessions\.(?:push|splice|pop|shift)\(|\.folders\s*=(?!=)|\.archived\s*=(?!=)|this\._state\s*=(?!=)|this\._setLeft\(|this\._placeFollows\(/;   // row B-34bd: + who was taken out (`left`, one writer); row B-5418: + the lead's place that is put away with its team (its callers notify)
  const TASK_EXEMPT = { constructor: 'boot', _load: 'boot', _migrateGroups: 'boot (the constructor\'s one-time migration)', _afterLoad: 'boot (the constructor\'s own body, moved whole by lane bl-windows — a held store\'s late load notifies in readAgain)', _placeFollows: 'a step of its callers\' own change: each is judged by its call (TASK_WRITE), and notifies once for both groups' };
  for (const m of methodsOf(T.tasks)) if (TASK_WRITE.test(m.body) && !TASK_EXEMPT[m.name] && !/this\._notify\([^)]*\)/.test(m.body)) v.push(`task-groups.js ${m.name}() moves membership without this._notify()`);   // lane task-group-fanout: _notify(ids) names the groups
  // «make room» 2026-11-17: moved whole out of server.js: the store is built in src/server/task-groups-wiring.js createStore — server.js hands it the exitProxy getter
  if (!/const tasks = new TaskGroupManager\(\{[\s\S]{0,900}?onChange: \(ch\) => \{[\s\S]{0,400}?exitProxy\(\)\.rejudgeAll\(/.test(T.tgw) || !/task-groups-wiring\.js'\)\.createStore\(\{[^}\n]*\bexitProxy: \(\) => exitProxy\b/.test(T.server)) v.push('server.js: the TaskGroupManager onChange does not call exitProxy.rejudgeAll (src/server/task-groups-wiring.js createStore, or the getter server.js hands it)');
  if (!/\nhosts\.onReachChange = \(why\) => exitProxy\.rejudgeAll\(/.test(T.server)) v.push('server.js: hosts.onReachChange is not exitProxy.rejudgeAll');
  // C3 — the conversation's END: every removal from the live map tells the manager first
  for (const [file, src] of Object.entries(T.sessionFiles)) {
    const lines = src.split('\n');
    lines.forEach((l, i) => { if (/\bactiveSessions\.delete\(/.test(l) && !/^\s*\/\//.test(l)) { const pre = lines.slice(Math.max(0, i - 2), i).join('\n'); if (!/onSessionEnd\?*\.?\(/.test(pre)) v.push(`${file}:${i + 1} removes a session from the live map without onSessionEnd right before`); } });
  }
  // C4 — a live session's own reach facts (its conversation key, its fork flag, its cwd, its spawn group)
  // …and row B-0848's two files, which server.js hands THE ONE (`broadcast`, and `cut` = exitProxy.rejudgeAll): the one that asks which conversation a terminal runs calls either in the function that writes, and the
  // one write that stands elsewhere (conversation-ops beginsHere: the terminal's own next conversation) has one caller there, followed by the same
  const STANDING = 'src/server/window-standing.js', OPS = 'src/server/conversation-ops.js', standing = T.sessionFiles[STANDING] || '', RINGS = /\bcut\(\);|\bfinish\(id, s\);/, restOf = (lines, i) => `\n${lines.slice(i + 1).join('\n')}`.split('\n  }\n')[0];
  const handed = /\n  function finish\(id, s\) \{[^\n]*\bbroadcast\(\); \}/.test(standing) && /\bcut: \(\) => exitProxy\.rejudgeAll\(/.test(standing) && /window-standing\.js'\)\.wire\(\{[^\n]*\bbroadcast: broadcastActiveSessions\b[^\n]*\bexitProxy\b/.test(T.server);
  const callsOf = Object.entries(T.sessionFiles).flatMap(([f, src]) => src.split('\n').map((l, i) => (/\bbeginsHere\(/.test(l) && !/function beginsHere\(/.test(l) && !/^\s*(?:\/\/|\*)/.test(l) ? [f, src.split('\n'), i] : null)).filter(Boolean)), begins = callsOf.length === 1 && callsOf[0][0] === STANDING && RINGS.test(restOf(callsOf[0][1], callsOf[0][2]));
  const byHand = (file, lines, i) => handed && (file === STANDING ? RINGS.test(restOf(lines, i)) : file === OPS && begins && lines.slice(Math.max(0, i - 2), i).some((x) => /function beginsHere\(/.test(x)));
  const FACT = /\b(?:session|s|sess)\.(?:claudeSessionId|backendSessionId|_forkRequested|_initialGroupId|cwd)\s*=(?!=)/;
  for (const [file, src] of Object.entries(T.sessionFiles)) {
    const lines = src.split('\n');
    const inAdopt = (i) => file === 'src/claude-lock-capture.js' && /function adoptCapturedId\(/.test(lines.slice(Math.max(0, i - 12), i + 1).join('\n'));
    lines.forEach((l, i) => {
      if (!FACT.test(l) || /^\s*\/\//.test(l)) return;
      if (inAdopt(i) || byHand(file, lines, i)) return; // its callers are checked below · handed THE ONE by server.js
      const ahead = lines.slice(i + 1, i + 81).join('\n');
      if (!/broadcastActiveSessions\(\)/.test(ahead)) v.push(`${file}:${i + 1} moves a live session's reach fact without broadcastActiveSessions() within 80 lines`);
    });
    lines.forEach((l, i) => {
      if (!/\badoptCapturedId\(/.test(l) || /function adoptCapturedId|require\(|^\s*\/\//.test(l)) return;
      if (!/broadcastActiveSessions\(\)/.test(lines.slice(i + 1, i + 31).join('\n'))) v.push(`${file}:${i + 1} adopts a captured id without broadcastActiveSessions() within 30 lines`);
    });
  }
  // …and row B-8656's file calls it by the name of the part it is handed (`listChanged`)
  if (!/\n  const broadcastActiveSessions = \(\) => \{ try \{ if \(typeof D\(\)\.listChanged === 'function'\) D\(\)\.listChanged\(\); \}/.test(T.sessionFiles['src/server/claude-there.js'] || '') || !/\n {4}listChanged: broadcastActiveSessions,/.test(T.sessionFiles['src/ws-handler.js'] || '')) v.push("src/server/claude-there.js is not handed THE ONE (ws-handler's listChanged)");
  if (!/function broadcastActiveSessions\(\) \{[^\n]*\n\s*try \{ exitProxy\.rejudgeAll\('sessions'\); \} catch \{ \}/.test(T.server)) v.push('server.js: broadcastActiveSessions does not call exitProxy.rejudgeAll');
  // C5 — the exit manager's own writers end in THE ONE re-judge; nothing else drops a pair
  const X = methodsOf(T.exit);
  for (const n of ['setAccess', 'onSessionEnd', 'onMachineUnpaired']) { const m = X.find((x) => x.name === n); if (!m || !/this\.rejudgeAll\(/.test(m.body)) v.push(`exit-proxy.js ${n}() does not end in this.rejudgeAll(…)`); }
  for (const m of X) if (/this\._dropCred\(/.test(m.body) && !['rejudgeAll', '_credOk', '_dropCred'].includes(m.name)) v.push(`exit-proxy.js ${m.name}() drops a pair outside the re-judge`);
  for (const m of X) if (/'revoked'\)/.test(m.body) && /this\._asks\.values\(\)/.test(m.body) && m.name !== 'rejudgeAll') v.push(`exit-proxy.js ${m.name}() runs a second ask re-judge loop`);
  // C6 — a machine's un-pairing tells the manager (the routes; before its record goes)
  if (!/exitProxy\.onMachineUnpaired\(/.test(T.dialPairing)) v.push('dial-pairing.js unpairDialDevice does not call exitProxy.onMachineUnpaired');
  // (B-dfaf's cure round, law 9: the route keeps removeHost's answer — each mount's machine side — `const { machineSides, again } = await removeHost(…)`)
  // (lane ui-needs-a-button, verifier #3: the removal is ONE function, removeHost — DELETE /api/hosts/:id and a machine replaced by
  // POST /api/hosts `replaces` both go through it)
  if (!/try \{ exitProxy\.onMachineUnpaired\(h\.id\); \} catch \{ \}\s*\n\s*hosts\.remove\(h\.id\);/.test(T.exitRoutes) || !/app\.delete\('\/api\/hosts\/:id'[^\n]*\n(?:\s*if \(hosts\.unreadWords && hosts\.unreadWords\(\)\) return res\.status\(503\)[^\n]*\n)?[^\n]*\n\s*(?:const (?:machineSides|\{ machineSides, again \}) = )?await removeHost\(hosts\.get\(req\.params\.id\)(?:, \{ by: DAU\.byOfReq\(req\) \})?\);/.test(T.exitRoutes)) v.push('exit-routes.js DELETE /api/hosts/:id (removeHost) does not call exitProxy.onMachineUnpaired before hosts.remove');
  return v;
}
let SESSION_FILES = null;
const sessionFileList = () => SESSION_FILES || (SESSION_FILES = (() => {
  const out = ['server.js'];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = path.join(d, e.name); if (e.isDirectory()) { if (r !== path.join('src', 'lib')) walk(r); } else if (e.name.endsWith('.js')) out.push(r); } };
  walk('src');
  return out;
})());
const TEXTS = () => ({
  hosts: read('src/hosts.js'), tasks: read('src/task-groups.js'), server: read('server.js'), tgw: read('src/server/task-groups-wiring.js'), exit: read('src/exit-proxy.js'),
  dialPairing: read('src/server/dial-pairing.js'), exitRoutes: read('src/server/exit-routes.js'),
  sessionFiles: Object.fromEntries(sessionFileList().map((f) => [f, read(f)])),
});
console.log('① the census');
{
  const T = TEXTS();
  const v = census(T);
  ok(v.length === 0, `every writer that can withdraw reach names THE ONE re-judge (${Object.keys(T.sessionFiles).length} files scanned)`, v);
  // the census is not vacuous: it FOUND the writers it judges
  const hostW = methodsOf(T.hosts).filter((m) => /this\._reachChanged\(/.test(m.body)).map((m) => m.name).sort();
  ok(JSON.stringify(hostW) === JSON.stringify(['_loadAnswer', 'importBundle', 'remove', 'reshapeStore', 'setExitAccess']), 'hosts.js: the five record writers found (_loadAnswer — a held hosts.json read again mid-life, the B-f276 remainder — importBundle, remove, reshapeStore, setExitAccess)', hostW);
  const taskW = methodsOf(T.tasks).filter((m) => /this\._notify\([^)]*\)/.test(m.body)).length;
  ok(taskW >= 6, `task-groups.js: ${taskW} membership writers found, each notifying`);
  const dels = Object.entries(T.sessionFiles).flatMap(([f, s]) => s.split('\n').map((l, i) => (/\bactiveSessions\.delete\(/.test(l) && !/^\s*\/\//.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));
  ok(dels.length >= 2, `the conversation's end: ${dels.length} removal sites found (${dels.join(', ')})`);
  const facts = Object.entries(T.sessionFiles).flatMap(([f, s]) => s.split('\n').map((l, i) => (/\b(?:session|s|sess)\.(?:claudeSessionId|backendSessionId|_forkRequested|_initialGroupId|cwd)\s*=(?!=)/.test(l) && !/^\s*\/\//.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));
  ok(facts.length >= 10 && new Set(facts.map((x) => x.split(':')[0])).size >= 5, `a live session's reach facts: ${facts.length} write sites in ${new Set(facts.map((x) => x.split(':')[0])).size} files found`, facts);
  // CONTROLS: a planted writer per rule is caught
  const plant = (k, from, to) => { const T2 = TEXTS(); if (k.includes('/')) { T2.sessionFiles[k] = T2.sessionFiles[k].replace(from, to); } else T2[k] = T2[k].replace(from, to); return census(T2); };
  let c = plant('hosts', '\n  setLastRun(id, rec) {', '\n  sneak(id) {\n    this.get(id).exit = { use: { mode: \'nobody\' } };\n    this._save();\n  }\n  setLastRun(id, rec) {');
  ok(verdictOf(c.some((x) => /hosts\.js sneak\(\)/.test(x))), 'CONTROL C1: a planted hosts.js method rewriting `exit` without _reachChanged is caught', c);
  c = plant('tasks', '\n  bind(id, sessionKey, {', '\n  sneakUnbind(id, key) {\n    const t = this.get(id);\n    t.sessions.splice(t.sessions.indexOf(key), 1);\n    this._save();\n  }\n  bind(id, sessionKey, {');
  ok(verdictOf(c.some((x) => /task-groups\.js sneakUnbind\(\)/.test(x))), 'CONTROL C2: a planted Task Group unbind without _notify is caught', c);
  c = plant('tasks', '\n  bind(id, sessionKey, {', '\n  sneakMark(id, key) {\n    const t = this.get(id);\n    this._setLeft(t, leftWith(t.left, [key], { by: \'person\', at: 1 }));\n    this._save();\n  }\n  bind(id, sessionKey, {');
  ok(verdictOf(c.some((x) => /task-groups\.js sneakMark\(\)/.test(x))), 'CONTROL C2 (row B-34bd): a planted writer of who was taken out, without _notify, is caught', c);
  c = plant('src/ws-handler.js', 'try { getExitProxy()?.onSessionEnd?.(session, data.sessionId); } catch { }', 'try { } catch { }');
  ok(verdictOf(c.some((x) => /src\/ws-handler\.js:\d+ removes a session/.test(x))), 'CONTROL C3: the kill path without onSessionEnd is caught', c);
  c = plant('src/server/stdout/acp-events.js', '              session.claudeSessionId = null;', '              session.claudeSessionId = null;\n' + '\n'.repeat(90) + '              session.backendSessionId = msg.sessionId + "x";');
  ok(verdictOf(c.some((x) => /acp-events\.js:\d+ moves a live session's reach fact/.test(x))), 'CONTROL C4: a planted key write with no broadcast after it is caught', c);
  c = plant('server', "  try { exitProxy.rejudgeAll('sessions'); } catch { }", '  ;');
  ok(verdictOf(c.some((x) => /broadcastActiveSessions does not call/.test(x))), 'CONTROL C4b: broadcastActiveSessions without the re-judge is caught', c);
  c = plant('src/server/window-standing.js', '    try { cut(); } catch { }', '    ;');
  ok(verdictOf(c.some((x) => /window-standing\.js:\d+ moves a live session's reach fact/.test(x))), 'CONTROL C4c: a terminal that stops being its conversation without the re-judge is caught', c);
  c = plant('src/server/window-standing.js', '    const patch = ops.beginsHere(s, x, { first: n.first === true });', '    ops.beginsHere(s, x); return;\n  }\n  function never() {\n    const patch = {};');
  ok(verdictOf(c.some((x) => /conversation-ops\.js:\d+ moves a live session's reach fact/.test(x))), 'CONTROL C4c: …and one that goes on with its own next conversation without it', c);
  c = plant('src/ws-handler.js', '\n    listChanged: broadcastActiveSessions,', '\n    listChanged: () => { },');
  ok(verdictOf(c.some((x) => /claude-there\.js is not handed THE ONE/.test(x))), 'CONTROL C4d: a terminal on a paired machine whose conversation is learned without the re-judge is caught', c);
  c = plant('exit', "    await this.rejudgeAll('access-changed').done;", "    for (const k of [...this._asks.values()]) { if (k.hostId === hostId) this._settleAsk(k, 'denied', 'revoked'); }");
  ok(gateOf(c.some((x) => /setAccess\(\) does not end in this\.rejudgeAll/.test(x))) && verdictOf(c.some((x) => /setAccess\(\) runs a second ask re-judge loop/.test(x))), 'CONTROL C5: a setAccess with its own loop instead of THE ONE re-judge is caught', c);
}

// ════════════════════════════════ ② ONE RUNTIME LEG PER EVENT ════════════════════════════════
const { ExitProxyManager } = require('../src/exit-proxy.js');
const { HostManager } = require('../src/hosts.js');
const { TaskGroupManager } = require('../src/task-groups.js');
const { UserTodoManager } = require('../src/user-todos.js');
const { adoptCapturedId } = require('../src/claude-lock-capture.js');
const GM = require('../src/grant-model.js');
const GS = require('../src/server/grants-store.js');
// B-3dbd (r6533, lane lg-providers): every wait of this suite ends on its FACT under a generous bound (FACT_MS) whose expiry is a NAMED
// harness line, never a silent read of whatever is there — the echo of the bytes, the close of a cut, the judgement an event wired, the
// ask's settle (was: a write, sleep 120, read; a 1000 ms close; the ask raced against sleep(1000)). `echoDelay` places a late echo AT WILL
const FACT_MS = 20000;
let echoDelay = 0;
const harness = (what) => ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never the leg's verdict)`);
const echoPort = await new Promise((r) => { const s = net.createServer((c) => c.on('data', (d) => { const out = Buffer.concat([Buffer.from('EX:'), d]); if (echoDelay) setTimeout(() => { try { c.write(out); } catch { } }, echoDelay); else c.write(out); })); s.listen(0, '127.0.0.1', () => r(s.address().port)); s.unref(); });
let runs = 0;
const mkDevice = () => ({
  async serveSocks() { return { port: echoPort }; },
  async tcpForward(port) { const sock = net.connect(port, '127.0.0.1'); const h = { onData: null, onClose: null, write: (b) => sock.write(b), close: () => sock.destroy() }; sock.on('data', (b) => h.onData?.(b)); sock.on('close', () => h.onClose?.()); sock.on('error', () => h.onClose?.()); return h; },
  async unserveSocks() { return { closed: true }; },
  async runCmd() { runs++; return { code: 0, stdout: 'ran', stderr: '', truncated: false, timedOut: false }; },
});
const credsOf = (url) => { const m = /^socks5h:\/\/([^:]+):([^@]+)@127\.0\.0\.1:(\d+)$/.exec(url); return m && { user: m[1], pass: m[2], port: Number(m[3]) }; };
const openConn = (port, c) => new Promise((resolve) => { const s = net.connect(port, '127.0.0.1', () => s.write(Buffer.from([0x05, 1, 0x02]))); let st = 0, got = ''; s.on('data', (d) => { if (st === 0) { st = 1; s.write(Buffer.concat([Buffer.from([0x01, c.user.length]), Buffer.from(c.user), Buffer.from([c.pass.length]), Buffer.from(c.pass)])); } else if (st === 1) { st = 2; resolve({ s, got: () => got }); } else got += d; }); s.on('error', () => {}); const t = setTimeout(() => { if (st < 2) harness('the SOCKS pair\'s greeting'); resolve({ s, got: () => got }); }, FACT_MS); if (t.unref) t.unref(); });
/** The bytes' FACT: `msg` written, then its echo (the connection carried it) OR the connection's close (it did not) — whichever comes. */
const echoOrClose = (o, msg) => new Promise((res) => {
  if (o.s.destroyed) return res('closed');
  let t = null;
  const done = (v) => { clearTimeout(t); o.s.off('data', onData); o.s.off('close', onClose); res(v); };
  const onData = () => { if (o.got().includes('EX:' + msg)) done('echo'); }, onClose = () => done('closed');
  o.s.on('data', onData); o.s.once('close', onClose);
  t = setTimeout(() => done('late'), FACT_MS);
  try { o.s.write(msg); } catch { done('closed'); }
});
const talk = async (o, msg) => { const v = await echoOrClose(o, msg); if (v === 'late') harness(`the echo of «${msg}» or the connection's close`); return v === 'echo' ? o.got() : ''; };
/** The release's talk (a write, sleep 120, read) — kept for the control of the late echo only */
const talkByClock = async (o, msg) => { if (o.s.destroyed) return ''; o.s.write(msg); await sleep(120); return o.s.destroyed ? '' : o.got(); };
const closed = (o, what = 'the connection\'s close') => new Promise((res) => { if (o.s.destroyed) return res(true); let t = null; o.s.once('close', () => { clearTimeout(t); res(true); }); t = setTimeout(() => { harness(what); res(false); }, FACT_MS); });
const auth = (port, c) => new Promise((resolve) => { const s = net.connect(port, '127.0.0.1', () => s.write(Buffer.from([0x05, 1, 0x02]))); let st = 0; s.on('data', (d) => { if (st === 0) { st = 1; s.write(Buffer.concat([Buffer.from([0x01, c.user.length]), Buffer.from(c.user), Buffer.from([c.pass.length]), Buffer.from(c.pass)])); } else { s.destroy(); resolve(d[1]); } }); s.on('error', () => resolve(-1)); setTimeout(() => { s.destroy(); resolve(-2); }, 1500); });

/** A world wired EXACTLY as server.js wires it. */
let wn = 0;
function world(Mgr = ExitProxyManager, dir = path.join(SCR, `w${++wn}`)) {
  fs.mkdirSync(dir, { recursive: true });
  const sessions = new Map();
  const hosts = new HostManager({ dataDir: dir });
  hosts.deviceBounded = async () => mkDevice(); hosts.dialOnline = () => true;
  let ex = null;
  const tasks = new TaskGroupManager({ dataDir: dir, onChange: () => { try { ex.rejudgeAll('task-groups'); } catch { } } });
  const todos = new UserTodoManager({ dataDir: dir, onChange: () => {}, expirySweepMs: 0 });
  const grants = GS.create({ dataDir: dir });   // lane grants-unify: THE store the lists live in
  const sessionStatusKey = (s, id) => { const b = s?.backendSessionId || s?.claudeSessionId; return b ? `${s.backend || 'claude'}:${b}` : `webui:${id}`; };
  ex = new Mgr({ hosts, grants, userTodos: todos, sessionsMap: () => sessions, log: () => {}, groupsOf: (s, id) => tasks.memberIds({ sessionKey: sessionStatusKey(s, id), cwd: s.cwd, hostId: s.host || null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }), lineageOf: (ids) => tasks.grantGroupsOf(ids).inherited });   // + the lineage, as server.js wires it (lane lg-group-parents U3a)
  // B-3dbd (r6533): THE JUDGEMENT AN EVENT WIRED is a fact — every road (the hooks below, onSessionEnd, onMachineUnpaired, setAccess)
  // goes through rejudgeAll; each call's `done` is kept, so a leg waits for the judgement after its event, never a clock
  const judge0 = ex.rejudgeAll.bind(ex); ex._judged = []; ex._judgedRead = []; ex._judgedOut = [];
  // 主开发 r7968: per judgement, whether it READ each live session's Task Group membership (taken in the judgement's own turn, as its
  // verdicts take it). B-55dc's member facts read a moved cwd's realpath OFF the loop; while that is unread a judgement keeps
  // everything, so a leg waits for the judgement that read it, never merely the first one after its event
  ex.rejudgeAll = (...a) => {
    const judged = new Set();   // the sessions the judgement itself consults: the live holders and the waiting asks (no read it would not start)
    for (const [, live] of ex._live || []) for (const u of live.users || []) judged.add(u);
    for (const k of (ex._asks && ex._asks.values ? ex._asks.values() : [])) judged.add(k.sessionId);
    const read = new Map([...judged].filter((k) => sessions.has(k)).map((k) => { let unread = false; try { unread = !!ex.ctxFor(sessions.get(k), k).unread; } catch { unread = false; } return [k, !unread]; }));
    const o = judge0(...a); ex._judged.push(o && o.done ? o.done : Promise.resolve()); ex._judgedRead.push(read); ex._judgedOut.push(o || null); return o;
  };
  hosts.onReachChange = (why) => ex.rejudgeAll(`hosts-${why}`);          // server.js (A-r3a)
  grants.onChange(({ door }) => { if (door === 'exit') { try { ex.rejudgeAll('grants'); } catch { } } });   // server.js (lane grants-unify)
  const broadcastActiveSessions = () => { try { ex.rejudgeAll('sessions'); } catch { } }; // server.js (the census's C4)
  const kill = (id) => { ex.onSessionEnd(sessions.get(id), id); sessions.delete(id); broadcastActiveSessions(); }; // ws-handler + session-stdout order
  const unpair = (hid) => { ex.onMachineUnpaired(hid); hosts.remove(hid); };                                         // exit-routes DELETE order
  return { dir, sessions, hosts, tasks, todos, grants, ex, broadcastActiveSessions, kill, unpair };
}
// lane grants-unify: both lists as rows of the ONE store (a `<backend>:<cid>` key in the ONE spelling), the ask on the record
const grantBoth = (w, hid, who) => { const to = who.map((p) => GM.fromSessionPrincipal(p)); w.grants.setMany([{ door: 'exit', resource: `${hid}:use`, to }, { door: 'exit', resource: `${hid}:run`, to }]); w.hosts.setExitAccess(hid, { ask: true, updatedAt: 1 }); };
/** Arm a leg: session `id` holds an OPEN connection through the machine and a waiting ask on it. */
async function arm(w, hid, id, { ask = true } = {}) {
  const S = w.sessions.get(id);
  const r = await w.ex.use(S, id, 'Box');
  const cr = credsOf(r.url);
  const o = await openConn(r.localPort, cr);
  const carried = (await talk(o, 'one')).includes('EX:one');
  let p = null, item = null;
  const box = {};   // the ask's settle, read after the judgement (B-3dbd r6533: was raced against sleep(1000))
  if (ask) {
    p = w.ex.run(S, id, 'Box', 'id').then((v) => (box.r = { v }), (e) => (box.r = { e }));
    let k = null; const t0 = Date.now();
    while (!(k = w.ex.listAsks().find((a) => a.sessionId === id)) && Date.now() - t0 < FACT_MS) await sleep(5);   // the ask FILED — its fact
    if (!k) harness('the ask to be filed');
    item = k && (w.todos.snapshot().open || []).find((it) => it.action && it.action.askId === k.askId);
  }
  return { o, cr, port: r.localPort, carried, p, item, box };
}
/** What the leg saw after the event. */
async function outcome(w, hid, id, a, { mark = 0, expect = 'withdrawn' } = {}) {
  // B-3dbd (r6533): the judgement the event wired — a withdrawal REQUIRES one (its fact, bounded and named); a kept leg's event may
  // wire none (a re-pair writes no reach), so it awaits one only if it started — then the bytes' fact: the echo, or the close of a cut
  await new Promise((r) => setImmediate(r));
  if (expect === 'withdrawn') {
    // 主开发 r7968: THE DECIDING judgement — one after the event that READ the session's membership (a session gone from the map has
    // none to read). The folder rule's moved cwd is read off the loop: the event's own judgement keeps everything while it is unread
    // («nobody loses anything on an answer still being read», B-55dc) and the read's landing wires the next. Six box-zone reds of
    // the cwd leg read the facts between the two (the first judgement awaited, the landing still in flight on a loaded machine).
    const t0 = Date.now(), decided = () => (w.ex._judgedRead || []).slice(mark).some((m) => m.get(id) !== false);
    while (!decided() && Date.now() - t0 < FACT_MS) await sleep(5);
    if (!decided()) harness(w.ex._judged.length <= mark ? 'the judgement the event wired (no re-judge ran after it)' : 'a judgement after the event that READ the session\'s membership (the moved cwd\'s read never landed, or landed and wired no re-judge)');
  }
  await Promise.all(w.ex._judged.slice(mark));
  await new Promise((r) => setImmediate(r));   // the settles the judgement made reach their handlers
  const v = await echoOrClose(a.o, 'two');
  if (v === 'late') harness('the echo of «two» or the connection\'s close');
  const cut = v === 'closed', after = v === 'echo' ? a.o.got() : '';
  const r = a.p ? (a.box.r || { waiting: true }) : null;
  // 主开发 r7972: every fact in ONE turn — the item's resolvedBy taken HERE (todos.get hands the live item: read after the re-pair's
  // await below it was the six reds' «revoked» beside a still-listed ask: the deciding judgement landed during that round trip)
  const it = a.item ? w.todos.get(a.item.id) : null, resolvedBy = it ? it.resolvedBy : null;
  let usedBy = null; try { usedBy = w.ex.view(hid).usedBy; } catch { usedBy = { use: [], run: [], gone: true }; }
  const pair = await auth(a.port, a.cr);
  // 主开发 r8967 (1): the facts NAME their asks — the hosted red read an item «revoked» beside a still-filed ask; a recurrence says which
  return { cut, bytes: after.includes('EX:two'), code: r ? (r.e ? r.e.code : r.waiting ? 'waiting' : 'ran') : null, resolvedBy, listed: usedBy.use.some((u) => u.sessionId === id), asks: usedBy.run.filter((k) => k.sessionId === id).length, pair, itemAsk: a.item && a.item.action ? a.item.action.askId : null, askIds: usedBy.run.filter((k) => k.sessionId === id).map((k) => k.askId) };
}
const withdrawn = (x, askCode, resolvedBy) => x.cut && !x.bytes && (askCode === null || (x.code === askCode && x.resolvedBy === resolvedBy)) && !x.listed && x.asks === 0 && x.pair !== 0;
async function leg(name, { setup, event, askCode = 'not_granted', resolvedBy = 'revoked', ask = true, Mgr, expect = 'withdrawn' }) {
  const w = world(Mgr);
  const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  const id = await setup(w, hid);
  const a = await arm(w, hid, id, { ask });
  const pre = a.carried && (!ask || !!a.item);
  const mark = w.ex._judged.length;
  await event(w, hid, id);
  const x = await outcome(w, hid, id, a, { mark, expect });
  const res = expect === 'withdrawn' ? pre && withdrawn(x, ask ? askCode : null, resolvedBy) : pre && !x.cut && x.bytes && x.listed;
  try { a.o.s.destroy(); } catch { }
  for (const k of w.ex.listAsks()) { try { w.ex.answerAsk(k.askId, { answer: 'deny', by: 'user' }); } catch { } }
  if (a.p) await Promise.race([a.p, sleep(200)]);
  for (const [k] of w.ex._live) await w.ex.stop(k);
  w.todos.stop();
  return { name, ok: res, pre, x };
}
const S = (key, extra = {}) => ({ name: 'agent', backend: 'claude', claudeSessionId: key, cwd: '/x', ...extra });
const EVENTS = [
  ['the machine row\'s "Who can use it" PATCH', {
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w, hid) => w.ex.setAccess(hid, { use: { mode: 'nobody' }, run: { mode: 'nobody', ask: false } }) }],
  ['a Task Group membership change (unbind)', {
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', sessions: ['claude:c1'] }); w.g = g; w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'w1'; },
    event: (w) => w.tasks.unbind(w.g.id, 'claude:c1') }],
  ['a Task Group DELETE', {
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', sessions: ['claude:c1'] }); w.g = g; w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'w1'; },
    event: (w) => w.tasks.remove(w.g.id) }],
  ['a Task Group archive', {
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', sessions: ['claude:c1'] }); w.g = g; w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'w1'; },
    event: (w) => w.tasks.update(w.g.id, { archived: true }) }],
  ['the folder rule: the group\'s folders edited', {
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', folders: [{ path: '/work/a', recursive: true }] }); w.g = g; w.sessions.set('w1', S('c1', { cwd: '/work/a/x' })); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'w1'; },
    event: (w) => w.tasks.update(w.g.id, { folders: [] }) }],
  ['the folder rule: the session\'s cwd moves (codex / ACP thread cwd)', {
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', folders: [{ path: '/work/a', recursive: true }] }); w.sessions.set('w1', { name: 'cx', backend: 'codex', backendSessionId: 'T1', cwd: '/work/a/x' }); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'w1'; },
    event: (w) => { w.sessions.get('w1').cwd = '/elsewhere'; w.broadcastActiveSessions(); } }],
  ['a codex thread change (the conversation key moves)', {
    setup: (w, hid) => { w.sessions.set('w1', { name: 'cx', backend: 'codex', backendSessionId: 'T1', cwd: '/x' }); grantBoth(w, hid, [{ kind: 'session', id: 'codex:T1' }]); return 'w1'; },
    event: (w) => { const s = w.sessions.get('w1'); s.backendSessionId = 'T2'; s.claudeSessionId = null; w.broadcastActiveSessions(); } }],
  ['a pending fork\'s adoption (its parent\'s explicit group was its only grant)', { ask: false,
    setup: (w, hid) => { const g = w.tasks.create({ title: 'G', sessions: ['claude:P'] }); w.sessions.set('wf', { name: 'fork', backend: 'claude', claudeSessionId: 'P', backendSessionId: 'P', _forkRequested: true, _forkSourceId: 'P', cwd: '/x' }); grantBoth(w, hid, [{ kind: 'group', id: g.id }]); return 'wf'; },
    event: (w) => { adoptCapturedId(w.sessions.get('wf'), 'F2'); w.broadcastActiveSessions(); } }],
  ['the conversation\'s END — killed (onSessionEnd BEFORE it leaves the map)', { askCode: 'conversation_gone', resolvedBy: 'conversation-gone',
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w, hid, id) => w.kill(id) }],
  ['the conversation\'s END — its process exited (the stdout exit path, same order)', { askCode: 'conversation_gone', resolvedBy: 'conversation-gone',
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w, hid, id) => { w.ex.onSessionEnd(w.sessions.get(id), id); w.sessions.delete(id); } }],
  ['the conversation resumed ELSEWHERE (the old webui session ends; the new one holds nothing of it)', { askCode: 'conversation_gone', resolvedBy: 'conversation-gone',
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w, hid, id) => { w.sessions.set('w2', S('c1')); w.kill(id); } }],
  ['the machine un-paired (onMachineUnpaired, then its record removed)', {
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w, hid) => w.unpair(hid) }],
  ['Settings → Import config narrowing the machine\'s lists (A-r3a)', {
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w) => { const recs = JSON.parse(JSON.stringify(w.hosts.exportBundle().hosts)); recs[0].exit = { use: { mode: 'nobody' }, run: { mode: 'nobody', ask: false }, updatedAt: 2 }; const b = { hosts: recs, keys: {} }; w.hosts.importBundle(b); w.ex.importLists(b); } }],   // persistence.js's order (lane grants-unify: an older bundle's lists mapped into the store)
  ['Settings → Import config without the machine (a rename by import is the same write)', {
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w) => w.hosts.importBundle({ hosts: [], keys: {} }) }],
];
console.log('② one runtime leg per event (the REAL manager + stores, a live forward, a waiting ask)');
for (const [name, spec] of EVENTS) {
  const r = await leg(name, spec);
  ok(verdictOf(r.ok), `${name} ⇒ the open connection stops carrying bytes, ${spec.ask === false ? '' : `the ask settles ${spec.askCode || 'not_granted'} (item ${spec.resolvedBy || 'revoked'}), `}the row no longer lists it, its pair is refused`, r);
}
// B-3dbd (r6533): THE LATE ECHO PLACED AT WILL — the machine's end answers 200 ms late (a stall in the talk's own window): the leg's talk
// waits for that fact; the release's talk (a write, sleep 120, read) reads on before it and calls a live connection dead — the clock's verdict
{
  echoDelay = 200;
  const w = world(ExitProxyManager);
  const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]);
  const a = await arm(w, hid, 'w1', { ask: false });
  const byClock = (await talkByClock(a.o, 'three')).includes('EX:three');
  echoDelay = 0;
  ok(gateOf(a.carried) && !byClock, 'B-3dbd (r6533): an echo placed 200 ms late — the leg\'s talk waits for it and reads the connection LIVE; CONTROL: the release\'s talk (a write, sleep 120, read) reads on before it and calls the same live connection dead', { carried: a.carried, byClock });
  a.o.s.destroy(); for (const [k] of w.ex._live) await w.ex.stop(k); w.todos.stop();
}
// the events that must NOT withdraw
{
  const r = await leg('a re-pair of the machine (a rotated dial token)', { expect: 'kept', ask: false,
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]); return 'w1'; },
    event: (w) => { const d = w.hosts.add({ name: 'Mac', transport: 'dial', deviceId: 'mac1' }); w.hosts.setDialToken('mac1', 'ab'.repeat(32)); w.hosts.setDialToken('mac1', 'cd'.repeat(32)); return d; } });
  ok(verdictOf(r.ok), 'a RE-PAIR withdraws nothing: the machine keeps its lists (the device link is what a rotation cuts — B8-r2), the connection is kept', r);
  const r2 = await leg('another holder\'s conversation ends', { expect: 'kept', ask: false,
    setup: (w, hid) => { w.sessions.set('w1', S('c1')); w.sessions.set('w9', S('c9')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }, { kind: 'session', id: 'claude:c9' }]); return 'w1'; },
    event: (w) => w.kill('w9') });
  ok(verdictOf(r2.ok), 'another conversation ending withdraws nothing from this one', r2);
}
// the grant's own expiry: there is none — a stored grant carries no clock (the reader drops it); the ASK's 60 s is the one clock
{
  const E = require('../src/exit-reach.js');
  const acc = E.exitAccessOf({ exit: { use: { mode: 'everyone', expiresAt: 1, until: 1 }, run: { mode: 'nobody', expiresAt: 1 } } });
  ok(!('expiresAt' in acc.use) && !('until' in acc.use) && !('expiresAt' in acc.run), 'a grant has no expiry of its own: the reader drops any clock a record carries (nothing to census)');
  const timers = new Map(); let tid = 0;
  const w = world(ExitProxyManager);
  w.ex.timers = { set: (fn) => { const i = ++tid; timers.set(i, fn); return i; }, clear: (i) => timers.delete(i) };
  const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]);
  const a = await arm(w, hid, 'w1');
  for (const fn of [...timers.values()]) fn();
  let tx = null; const x = await Promise.race([a.p, new Promise((r) => { tx = setTimeout(() => { harness('the expired ask\'s settle'); r({ waiting: true }); }, FACT_MS); })]); clearTimeout(tx);
  ok(gateOf(x.e) && x.e.code === 'ask_expired' && w.todos.get(a.item.id).resolvedBy === 'ask-expired' && w.ex.view(hid).usedBy.run.length === 0, 'the ask\'s own 60 s expiry settles it (ask_expired, the item resolved ask-expired, the row lists no ask)', { code: x.e && x.e.code, by: w.todos.get(a.item.id).resolvedBy });
  a.o.s.destroy(); for (const [k] of w.ex._live) await w.ex.stop(k); w.todos.stop();
}
// the ask answered by another client
{
  const w = world(ExitProxyManager);
  const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]);
  const a = await arm(w, hid, 'w1');
  const askId = w.ex.listAsks()[0].askId;
  const r0 = runs;
  const first = w.ex.answerAsk(askId, { answer: 'allow', by: 'user' });
  let second; try { second = w.ex.answerAsk(askId, { answer: 'deny', by: 'user' }); } catch (e) { second = e.code; }
  const x = await a.p;
  ok(first.state === 'allowed' && second === 'ask_settled' && gateOf(x.v) && runs === r0 + 1 && w.todos.get(a.item.id).resolvedBy === 'allowed', 'the ask answered by ANOTHER client: the first answer runs once, the second hears ask_settled, the item says allowed', { first, second, runs: runs - r0, by: w.todos.get(a.item.id).resolvedBy });
  a.o.s.destroy(); for (const [k] of w.ex._live) await w.ex.stop(k); w.todos.stop();
}
// a HUB RESTART: the process that lent the machine is gone — its forward, its pairs and its waiting asks with it; the
// sessions come back (restoreSessions) holding the old url, which opens nothing; the dead process's ask item resolves
{
  const dir = path.join(SCR, 'restart'); fs.mkdirSync(dir, { recursive: true });
  const w = world(ExitProxyManager, dir);
  const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  // r2969 / r2976 (主开发; placed by reading: work/place-exit-rejudge.md of lane bl-machines-b): the scene is a hub whose machine was
  // added long before it died — ON DISK. hosts.json is written through the store writer: an URGENT write (its _save asks durable()),
  // queued on the writer's one thread behind the process's other stores' writes, then its IO; the death below runs no code (no exit
  // flush), so the leg waits for the scene's machine writes to land — a fact; before, a loaded gate's second world read hosts.json
  // before the first one's write landed and started with no machines
  w.sessions.set('w1', S('c1')); grantBoth(w, hid, [{ kind: 'session', id: 'claude:c1' }]);
  const landed = await w.hosts.persisted();   // its read: after the machine's own access write too (grantBoth's setExitAccess)
  const a = await arm(w, hid, 'w1');
  // the process dies: its listening socket and every connection with it; nothing settles (no code runs)
  const live = w.ex._live.get(hid); for (const s of live.sockets) s.destroy(); live.server.close();
  for (const k of w.ex._asks.values()) { try { w.ex.timers.clear(k.timer); } catch { } }
  w.todos.stop();
  const cut = await closed(a.o, 'the dead process\'s connection to close');
  // the new process over the SAME data dir; restoreSessions brings w1 back under the same id
  const w2 = world(ExitProxyManager, dir);
  w2.sessions.set('w1', S('c1'));
  const n = w2.ex.reconcileAsks();
  const it = w2.todos.get(a.item.id);
  const refused = await auth(a.port, a.cr); // the old port is closed (ECONNREFUSED) — or, were it reused, the pair is unknown
  ok(gateOf(cut) && n === 1 && it.status === 'done' && it.resolvedBy === 'ask-expired' && w2.ex.listAsks().length === 0 && !w2.ex._live.size && refused !== 0 && w2.ex._credOk(hid, a.cr.user, a.cr.pass) === false,
    'a HUB RESTART: the open connection died with the process, the dead ask\'s item resolves ask-expired at boot, nothing is lent, the old pair opens nothing', { cut, n, by: it && it.resolvedBy, refused });
  const r2 = await w2.ex.use(w2.sessions.get('w1'), 'w1', 'Box').catch((e) => ({ error: String((e && e.message) || e) }));   // a refusal is a named cross, never an unhandled crash
  ok(landed === true && !r2.error && credsOf(r2.url).pass !== a.cr.pass, '…a `use` after the restart mints a NEW pair (never the old one) — the machine on disk before its hub died', { landed, error: r2.error });
  for (const [k] of w2.ex._live) await w2.ex.stop(k); w2.todos.stop();
}

// r2969 RED, made by STATE (never load): the machine's write still QUEUED when its hub dies — a writer whose write never lands — and
// no wait: the next life over the same folder starts with no machines, and the use is refused BY NAME (the gates' crash, at will)
{
  const dir = path.join(SCR, 'restart-held'); fs.mkdirSync(dir, { recursive: true });
  const w = world(ExitProxyManager, dir);
  w.hosts._storeWriter = { dirty() { }, durable: () => new Promise(() => { }), whyNotDurable: () => ({ why: 'queued' }) };   // its write queued, never landed
  w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
  const guard = await Promise.race([w.hosts.persisted().then(() => 'landed'), new Promise((r) => setTimeout(() => r('pending'), 50))]);   // its read: the GUARD pinned too — the wait the leg relies on is still pending while its write is queued
  const w2 = world(ExitProxyManager, dir); w2.sessions.set('w1', S('c1'));
  const r = await w2.ex.use(w2.sessions.get('w1'), 'w1', 'Box').then((x) => x, (e) => ({ error: String((e && e.message) || e) }));
  ok(guard === 'pending' && !!r.error && gateOf(/no machine matches/.test(r.error)) && !w2.hosts.list().some((h) => h.name === 'Box'),
    'RED (by state): the machine\'s write still queued when its hub dies — its wait still pending, the next life has no «Box» and the use is refused by name; the restart leg above waits for the landing', { guard, ...r });
  w.todos.stop(); w2.todos.stop();
}

// 主开发 r7972: THE FOLDER RULE UNDER A HELD READ, placed by a hold and never by load. This world has no SafeFs, so B-55dc's member
// facts read a moved cwd's realpath through fs.promises.realpath: the leg holds that ONE read (its own path only, restored after).
// UNDER THE HOLD the judgement keeps everything, by the law «nobody loses anything on an answer still being read»: the connection
// carries bytes, the ask waits and is listed, AND ITS FOR-YOU ITEM IS STILL OPEN. Then each ending is its own leg: the read
// released «no longer a member» (ENOENT: no realpath) withdraws in ONE judgement (the holder dropped and the ask settled revoked
// by the same call: the connection cut, the item revoked); released «still a member» (the realpath inside the group's folder)
// everything stands, the item open.
async function heldCwdLeg(ending) {
  const HELD = '/elsewhere', tag = ending === 'gone' ? '«no longer a member»' : '«still a member»';
  let release = null, asked = 0;
  const held = new Promise((r) => { release = r; });
  const real0 = fs.promises.realpath;
  fs.promises.realpath = function (p, ...rest) { if (p === HELD) { asked++; return held.then((v) => (v instanceof Error ? Promise.reject(v) : v)); } return real0.call(this, p, ...rest); };
  const w = world();
  let a = null;
  try {
    const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
    const g = w.tasks.create({ title: 'G', folders: [{ path: '/work/a', recursive: true }] });
    w.sessions.set('w1', { name: 'cx', backend: 'codex', backendSessionId: 'T1', cwd: '/work/a/x' }); grantBoth(w, hid, [{ kind: 'group', id: g.id }]);
    const id = 'w1';
    a = await arm(w, hid, id, { ask: true });
    const askId = a.item && a.item.action ? a.item.action.askId : null;
    const mark = w.ex._judged.length;
    w.sessions.get(id).cwd = HELD; w.broadcastActiveSessions();
    // THE PREMISE, witnessed: the read was asked and is held, and a judgement after the event ran with the membership UNREAD
    const t0 = Date.now(), heldJudged = () => w.ex._judgedRead.slice(mark).some((m) => m.get(id) === false);
    while (!(heldJudged() && asked > 0) && Date.now() - t0 < FACT_MS) await sleep(5);
    const formed = a.carried && !!a.item && heldJudged() && asked > 0;
    ok(formed, `held cwd ${tag}: the premise — the moved cwd's realpath read asked and HELD, a judgement after the event ran with the membership unread${formed ? '' : ' — NOT FORMED'}`, { carried: a.carried, item: !!a.item, asked, unreadJudged: heldJudged() });
    if (!formed) return;
    await Promise.all(w.ex._judged.slice(mark)); await new Promise((r) => setImmediate(r));
    const view = () => { try { return w.ex.view(hid).usedBy; } catch { return { use: [], run: [] }; } };
    const stateOf = async (msg) => {
      const v = await echoOrClose(a.o, msg); if (v === 'late') harness(`the echo of «${msg}» or the connection's close`);
      const it = w.todos.get(a.item.id), u = view(), r = a.box.r || { waiting: true };
      return { cut: v === 'closed', bytes: v === 'echo' && a.o.got().includes('EX:' + msg), item: it ? (it.status === 'open' ? 'open' : `${it.status}/${it.resolvedBy}`) : 'gone', code: r.e ? r.e.code : r.waiting ? 'waiting' : 'ran', listed: u.use.some((x) => x.sessionId === id), asks: u.run.filter((k) => k.sessionId === id).length };
    };
    const under = await stateOf('held');
    ok(!under.cut && under.bytes && under.item === 'open' && under.code === 'waiting' && under.listed && under.asks === 1, `held cwd ${tag}: UNDER THE HOLD nothing is lost — the connection carries bytes, the ask waits and is listed, ITS FOR-YOU ITEM IS STILL OPEN, the row lists the session`, under);
    const mark2 = w.ex._judged.length;
    release(ending === 'gone' ? Object.assign(new Error(`ENOENT: no such file or directory, realpath '${HELD}'`), { code: 'ENOENT' }) : '/work/a/x');
    const t1 = Date.now(), decided = () => w.ex._judgedRead.slice(mark2).findIndex((m) => m.get(id) === true);
    while (decided() < 0 && Date.now() - t1 < FACT_MS) await sleep(5);
    if (decided() < 0) { harness(`the judgement the released read wired (${tag})`); return; }
    await Promise.all(w.ex._judged.slice(mark2)); await new Promise((r) => setImmediate(r));
    const out = w.ex._judgedOut[mark2 + decided()] || { stopped: [], settled: [] };
    if (ending === 'gone') {
      if (!(await closed(a.o, `the connection's close after the released read (${tag})`))) return;
      const after = await stateOf('gone');
      const one = out.stopped.some((x) => x.sessionId === id) && out.settled.includes(askId);
      ok(after.cut && !after.bytes && after.item === 'done/revoked' && after.code === 'not_granted' && !after.listed && after.asks === 0 && one, `held cwd released ${tag} ⇒ ONE judgement withdraws: the holder dropped and the ask settled by the same call, the connection cut, the ask not_granted, the item revoked, the row no longer lists it`, { ...after, oneJudgement: one });
    } else {
      const after = await stateOf('kept');
      ok(!after.cut && after.bytes && after.item === 'open' && after.code === 'waiting' && after.listed && after.asks === 1 && !out.settled.includes(askId) && !out.stopped.some((x) => x.sessionId === id), `held cwd released ${tag} (its realpath inside the group's folder) ⇒ everything stands: the connection carries bytes, the ask waits, the item open, the row lists it`, after);
    }
  } finally {
    fs.promises.realpath = real0;
    try { release(Object.assign(new Error('the leg ended'), { code: 'ENOENT' })); } catch { }
    try { if (a) a.o.s.destroy(); } catch { }
    for (const k of w.ex.listAsks()) { try { w.ex.answerAsk(k.askId, { answer: 'deny', by: 'user' }); } catch { } }
    if (a && a.p) await Promise.race([a.p, sleep(200)]);
    for (const [k] of w.ex._live) await w.ex.stop(k);
    w.todos.stop();
  }
}
console.log('②b the folder rule under a HELD read of the moved cwd (主开发 r7972): nothing lost under the hold, then each ending');
await heldCwdLeg('gone');
await heldCwdLeg('member');
// ════════════════════════════════ ③ CONTROL ════════════════════════════════
console.log('③ control (a patched copy)');
{
  const M = mutantCopies('exitrejudge', REPO);
  const src = read('src/exit-proxy.js');
  const patched = editAnchor(editAnchor(src, "        for (const sid of new Set([...live.users, ...(live.bySession ? live.bySession.keys() : [])])) {", '        for (const sid of []) {', "src/exit-proxy.js"),
    "        const kwhy = !s ? 'conversation-gone' : (endedH.has(k.hostId) || (() => { const c = this.ctxFor(s, k.sessionId); return this._endsOn(E.exitVerdict(this.access(k.hostId), 'run', c), c); })()) ? 'revoked' : null;", '        const kwhy = null;', "src/exit-proxy.js");
  ok(patched !== src && patched.split('for (const sid of [])').length === 2 && verdictOf(patched.includes('const kwhy = null;')), '(the control patch applies: a re-judge that judges nobody)');
  const { ExitProxyManager: Dead } = M.load('src/exit-proxy.js', patched, 'judgesnobody');
  const picks = EVENTS.filter(([n]) => /cwd moves|codex thread change|Import config narrowing|Task Group DELETE/.test(n));
  for (const [name, spec] of picks) {
    const r = await leg(name, { ...spec, Mgr: Dead });
    ok(!r.ok && verdictOf(r.x.bytes), `CONTROL: with a re-judge that judges nobody "${name}" leaves the open connection carrying bytes — the leg above goes red`, r);
  }
}

// ── ④ 主开发 r8967 (2): THE WINDOW'S BOUND — a holder kept on a membership not read is read again BY THE HUB ITSELF (1 s doubling to
// 60 s) and WITHDRAWN 60 s after the re-judge that first kept it, by its own reason; all by the suite's clock seam (never a real minute):
// the proxy's `now` and `timers` and a member-facts reader on the same clock, its realpath answers scripted
console.log('④ r8967 (2): a holder kept on a membership still being read — read again by itself, withdrawn at the bound by its own word');
{
  const MF = require('../src/member-facts.js');
  async function unreadScene(tag, { plan, plan2 = ['fail'], second = false, Mgr = ExitProxyManager }) {
    const w = world(Mgr);
    let T = 1e9; const due = []; const T0x = 1e9;
    w.ex.now = () => T;
    w.ex.timers = { set: (fn, ms) => { const h = { at: T + Math.max(0, Number(ms) || 0), fn, live: true }; due.push(h); return h; }, clear: (h) => { if (h) h.live = false; } };
    const cards = []; w.ex.emitCard = (sess, card) => { cards.push(card); return true; };
    // the moved cwd's realpath answers by the plan (a failure: the reader's timeout, a fact UNKNOWN); every other path reads as itself.
    // r9081: a plan is a list by try, or a function of the time since the first holder's move (ms → step); a step { after, then } is a
    // read still OUT for `after` ms of the scene's clock; '/elsewhere2' (the second holder's move) answers by plan2
    let tries = 0, tries2 = 0, Tm = null;
    const late = () => Object.assign(new Error('the reader timed out'), { safeFsTimeout: true });
    const stepOf = (pl, n) => (typeof pl === 'function' ? pl(T - (Tm == null ? T : Tm)) : pl[Math.min(n, pl.length - 1)]);
    const reader = { call: (op, { path: p }) => {
      if (op === 'stat') return Promise.resolve({ isDirectory: true, isFile: false });
      if (p !== '/elsewhere' && p !== '/elsewhere2') return Promise.resolve({ path: p });
      const step = p === '/elsewhere' ? stepOf(plan, tries++) : stepOf(plan2, tries2++);
      if (step && typeof step === 'object') return new Promise((res, rej) => { due.push({ at: T + step.after, live: true, fn: () => (step.then === 'fail' ? rej(late()) : res({ path: step.then })) }); });
      return step === 'fail' ? Promise.reject(late()) : Promise.resolve({ path: step });
    } };
    w.tasks._mfacts = MF.create({ reader: () => reader, fallback: null, onMoved: (op, p, v) => w.tasks._memberMoved(op, p, v), now: () => T });
    const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
    const advanceTo = async (target) => {
      for (let n = 0; ; n++) {   // bounded: a timer that re-arms itself without end is a NAMED red here, never a hung suite
        if (n > 2000) { ok(false, `④ ${tag}: the scene's timers re-armed without end before ${target - T0x} ms — a self-arming timer that never settles`); break; }
        const next = due.filter((h) => h.live && h.at <= target).sort((a, b) => a.at - b.at)[0]; if (!next) break; T = Math.max(T, next.at); next.live = false; next.fn(); await turns();
      }
      T = target; await turns();
    };
    const hid = w.hosts.add({ name: 'Box', user: 'u', host: 'box.invalid' });
    const g = w.tasks.create({ title: 'G', folders: [{ path: '/work/a', recursive: true }] });
    w.sessions.set('w1', { name: 'cx', backend: 'codex', backendSessionId: 'T1', cwd: '/work/a/x' });
    grantBoth(w, hid, [{ kind: 'group', id: g.id }]);
    try { w.ex.ctxFor(w.sessions.get('w1'), 'w1'); } catch { } await turns();   // the start cwd read FIRST (a use on a still-read answer is refused)
    const a = await arm(w, hid, 'w1', { ask: false });
    let b = null;
    if (second) {   // r9081 (1): a SECOND holder of the same machine, a member now — its folder moves later (moveSecond)
      w.sessions.set('w2', { name: 'cy', backend: 'codex', backendSessionId: 'T2', cwd: '/work/a/x2' });
      try { w.ex.ctxFor(w.sessions.get('w2'), 'w2'); } catch { } await turns();
      b = await arm(w, hid, 'w2', { ask: false });
    }
    const T0 = T; Tm = T;
    w.sessions.get('w1').cwd = '/elsewhere'; w.broadcastActiveSessions(); await turns();
    const liveOf = (sid) => { const lv = w.ex._live.get(hid); return !!(lv && lv.users.has(sid)); };
    const live = () => liveOf('w1');
    const moveSecond = async () => { w.sessions.get('w2').cwd = '/elsewhere2'; w.broadcastActiveSessions(); await turns(); };
    return { w, hid, a, b, T0, cards, advanceTo, live, liveOf, moveSecond, tries: () => tries, tries2: () => tries2, timers: () => due.filter((h) => h.live).length, row: () => w.ex.publicExit(w.ex._raw(hid)) };
  }
  const stopsOf = (w) => (w.ex._judgedOut || []).flatMap((o) => (o && o.stopped) || []);
  const end = (sc) => { try { sc.a.o.s.destroy(); } catch { } try { if (sc.b) sc.b.o.s.destroy(); } catch { } for (const [k] of sc.w.ex._live) { try { sc.w.ex.stop(k); } catch { } } sc.w.todos.stop(); };
  // r9081 (3): the row's note through the PAGE's own function (src/lib/sidebar-mounts.js exitEndedWords — its body read from the file,
  // the words as the English dictionary has them)
  const endedWords = (() => { const SM = read('src/lib/sidebar-mounts.js'), i = SM.indexOf('export function exitEndedWords('); if (i < 0) throw new Error('GONE: exitEndedWords');
    const body = SM.slice(i + 'export '.length, SM.indexOf('\n}\n', i) + 2); const tr = (k, v) => String(k).replace(/\{(\w+)\}/g, (m, n) => (v && v[n] != null ? String(v[n]) : m));
    return new Function('tr', body + '; return exitEndedWords;')(tr); })();
  // (i) THE READ FAILS FOR GOOD: kept up to the bound — read again by itself meanwhile — withdrawn AT it by its own word
  {
    const sc = await unreadScene('fails', { plan: ['fail'] });
    const key1 = [...sc.w.ex._unreadSince.keys()][0], since0 = sc.w.ex._unreadSince.get(key1);
    await sc.advanceTo(sc.T0 + 59000);
    const keptAt59 = sc.live(), triesAt59 = sc.tries(), readsAt59 = sc.w.ex._unreadReads, sinceAt59 = sc.w.ex._unreadSince.get(key1);
    ok(since0 === sc.T0 && sinceAt59 === since0 && triesAt59 >= 4,
      `④ r9081 (3): a read that LANDS UNREAD AGAIN never restarts the clock — ${triesAt59} failed landings, the bound still counted from the first keep`, JSON.stringify({ since0, sinceAt59, T0: sc.T0, triesAt59 }));
    await sc.advanceTo(sc.T0 + 60000);
    const gone = !sc.live(), st = stopsOf(sc.w).filter((x) => x.sessionId === 'w1');
    const v = gone ? await echoOrClose(sc.a.o, 'two') : 'kept';
    const pair = await auth(sc.a.port, sc.a.cr);
    const row = sc.row();
    ok(keptAt59 && triesAt59 >= 4 && readsAt59 >= 4,
      `④ the read failing for good: the holder is KEPT up to the bound (59 s: kept), and meanwhile the hub READ AGAIN BY ITSELF with no other ask anywhere — ${readsAt59} re-judge(s) of its own, ${triesAt59} read(s) of the moved cwd`, JSON.stringify({ keptAt59, triesAt59, readsAt59 }));
    ok(gone && v === 'closed' && pair !== 0 && st.length === 1 && st[0].why === 'folder-unread',
      '④ …and AT the bound (60 s after the re-judge that first kept it) it is WITHDRAWN: the forward stopped, the holder dropped, the pair refused — by its own reason (folder-unread), never a person\'s revoke', JSON.stringify({ gone, v, pair, st }));
    ok(sc.cards.length === 1 && /its folder could not be read|folder could not be read/.test(sc.cards[0].text) && !!(row && row.ended && row.ended.why === 'folder-unread'),
      '④ …said ONCE: the agent\'s one card (its words: the folder could not be read) and the machine row\'s note (publicExit ended) — no For-you item', JSON.stringify({ cards: sc.cards.length, row: row && row.ended }));
    ok(sc.w.ex._unreadTimer == null && sc.w.ex._unreadSince.size === 0 && sc.w.ex._unreadPlan.size === 0,
      '④ r9081 (3): the hub\'s own read-again timer is LET GO at the withdrawal (no holder kept)', JSON.stringify({ timer: sc.w.ex._unreadTimer != null, since: sc.w.ex._unreadSince.size }));
    // r9081 (3): THE ROW's NOTE, drawn by the page's own words function and TAKEN AWAY at the machine's next use (the folder reads again)
    const drawn = endedWords({ exit: row });
    sc.w.sessions.get('w1').cwd = '/work/a/x'; sc.w.broadcastActiveSessions(); await sc.advanceTo(sc.T0 + 60500);
    let again = null; try { again = await sc.w.ex.use(sc.w.sessions.get('w1'), 'w1', 'Box'); } catch (e) { again = { e: e.code || e.message }; }
    const after = endedWords({ exit: sc.row() });
    ok(drawn === 'cx: its borrowed network was ended — its folder could not be read' && !!(again && again.url) && after === '',
      '④ r9081 (3): the machine row\'s note DRAWN by sidebar-mounts exitEndedWords («cx: its borrowed network was ended — its folder could not be read») and TAKEN AWAY at the machine\'s next use', JSON.stringify({ drawn, again: again && (again.e || !!again.url), after }));
    end(sc);
  }
  // (ii) THE READ LANDS AS A MEMBER inside the bound: kept, never dropped in between, and the bound's clock gone
  {
    const sc = await unreadScene('member', { plan: ['fail', '/work/a/y'] });
    await sc.advanceTo(sc.T0 + 30000);
    const at30 = sc.live();
    await sc.advanceTo(sc.T0 + 61000);
    const v = await echoOrClose(sc.a.o, 'two');
    ok(at30 && sc.live() && v === 'echo' && sc.w.ex._unreadSince.size === 0 && sc.w.ex._unreadTimer == null && !stopsOf(sc.w).some((x) => x.sessionId === 'w1') && sc.cards.length === 0,
      '④ the read LANDING AS A MEMBER inside the bound (a symlinked cwd into the folder): kept at 30 s and past 61 s, the connection still carrying bytes, never dropped in between — the bound\'s clock gone, and its timer let go (r9081 (3))', JSON.stringify({ at30, now: sc.live(), v, since: sc.w.ex._unreadSince.size, cards: sc.cards.length }));
    end(sc);
  }
  // (iii) THE READ LANDS AS NOT A MEMBER: cut at the landing, long before the bound (the folder rule's ordinary end, no folder-unread)
  {
    const sc = await unreadScene('notmember', { plan: ['fail', '/elsewhere'] });
    await sc.advanceTo(sc.T0 + 1500);
    const gone = !sc.live(), st = stopsOf(sc.w).filter((x) => x.sessionId === 'w1');
    ok(gone && st.length === 1 && !st[0].why && sc.cards.length === 0,
      '④ the read LANDING AS NOT A MEMBER: cut at the landing (the retry 1 s on), never kept to the bound — the folder rule\'s own end, not folder-unread', JSON.stringify({ gone, st, cards: sc.cards.length }));
    end(sc);
  }
  // ── 主开发 r9081 (1): EACH HOLDER ITS OWN STEPS, AND NO HOLDER CUT ON A READ THAT WAS NEVER ANSWERED ──
  // (iv) a second holder kept forty seconds into the first's window, its folder landing as a member at 61 s: kept (its own steps read
  // it); the first, failing for good, withdrawn at its own bound
  const twoHolders = async (tag, Mgr) => {
    const sc = await unreadScene(tag, { plan: ['fail'], plan2: (ms) => (ms < 61000 ? 'fail' : '/work/a/y'), second: true, Mgr });
    await sc.advanceTo(sc.T0 + 40000); await sc.moveSecond();
    await sc.advanceTo(sc.T0 + 60000);
    const firstGone = !sc.live();
    await sc.advanceTo(sc.T0 + 101000);
    const st2 = stopsOf(sc.w).filter((x) => x.sessionId === 'w2');
    const v2 = sc.liveOf('w2') ? await echoOrClose(sc.b.o, 'two') : 'gone';
    const o = { firstGone, second: sc.liveOf('w2'), v2, st2, tries2: sc.tries2() };
    end(sc); return o;
  };
  // (v) one holder whose folder reads again at 32 s (its reader's own back-off next reads at 63 s, past the bound)
  const at32 = async (tag, Mgr) => {
    const sc = await unreadScene(tag, { plan: (ms) => (ms < 32000 ? 'fail' : '/work/a/y'), Mgr });
    await sc.advanceTo(sc.T0 + 61000);
    const st = stopsOf(sc.w).filter((x) => x.sessionId === 'w1');
    const v = sc.live() ? await echoOrClose(sc.a.o, 'two') : 'gone';
    const o = { live: sc.live(), v, st, tries: sc.tries(), since: sc.w.ex._unreadSince.size, timer: sc.w.ex._unreadTimer != null };
    end(sc); return o;
  };
  // (vi) the last read still OUT at the bound: asked at 55 s, it lands at 61 s as a member
  const slowLast = async (tag, Mgr) => {
    const sc = await unreadScene(tag, { plan: (ms) => (ms < 55000 ? 'fail' : { after: 6000, then: '/work/a/y' }), Mgr });
    await sc.advanceTo(sc.T0 + 60000);
    const at60 = sc.live();
    await sc.advanceTo(sc.T0 + 62000);
    const st = stopsOf(sc.w).filter((x) => x.sessionId === 'w1');
    const v = sc.live() ? await echoOrClose(sc.a.o, 'two') : 'gone';
    const o = { at60, live: sc.live(), v, st };
    end(sc); return o;
  };
  {
    const o4 = await twoHolders('two', ExitProxyManager);
    ok(o4.firstGone && o4.second && o4.v2 === 'echo' && o4.st2.length === 0,
      '④ r9081 (1): EACH HOLDER ITS OWN STEPS — a second holder kept 40 s into the first\'s window, its folder landing as a member at 61 s, is KEPT past its own bound (101 s), bytes flowing; the first, failing for good, withdrawn at its own (60 s)', JSON.stringify(o4));
    const o5 = await at32('at32', ExitProxyManager);
    ok(o5.live && o5.v === 'echo' && o5.st.length === 0 && o5.since === 0 && !o5.timer,
      '④ r9081 (1): ONE holder whose folder reads again at 32 s is KEPT — its last read, asked in the five seconds before the bound PAST its reader\'s back-off (next at 63 s), lands as a member; the clock and its timer gone', JSON.stringify(o5));
    const o6 = await slowLast('slow', ExitProxyManager);
    ok(o6.at60 && o6.live && o6.v === 'echo' && o6.st.length === 0,
      '④ r9081 (1): the withdrawal is JUDGED ON THE LAST READ\'s ANSWER — still out at the bound (asked at 55 s, landing at 61 s as a member), the holder is kept through the bound, never cut on a read never answered', JSON.stringify(o6));
  }
  // (vii) r9081 (3)(4): THE MACHINE UNPAIRED — a kept holder's timer let go with it, and the row's note of an earlier withdrawal goes too
  {
    const sc = await unreadScene('unpair', { plan: ['fail'], plan2: ['fail'], second: true });
    await sc.advanceTo(sc.T0 + 40000); await sc.moveSecond();
    await sc.advanceTo(sc.T0 + 60000);   // the first withdrawn (the row's note stands), the second kept on its own steps
    const before = { note: endedWords({ exit: sc.row() }), kept: sc.liveOf('w2'), timer: sc.w.ex._unreadTimer != null };
    sc.w.ex.onMachineUnpaired(sc.hid);
    const after = { note: endedWords({ exit: sc.row() }), kept: sc.liveOf('w2'), timer: sc.w.ex._unreadTimer != null, since: sc.w.ex._unreadSince.size, plans: sc.w.ex._unreadPlan.size, timersLive: sc.timers() };
    ok(!!before.note && before.kept && before.timer && after.note === '' && !after.kept && !after.timer && after.since === 0 && after.plans === 0,
      '④ r9081 (3)(4): the machine UNPAIRED — the kept holder dropped with its timer LET GO, and the row\'s note of the earlier withdrawal taken away with it', JSON.stringify({ before, after }));
    end(sc);
  }
  // (viii) r9081 (3): NOTHING AT A HUB START — a manager just made, a conversation whose folder is not read, no holder: no timer, no word
  {
    const w = world(); let set = 0; w.ex.timers = { set: () => { set++; return {}; }, clear: () => { } };
    const cards = []; w.ex.emitCard = (sess, card) => { cards.push(card); return true; };
    w.sessions.set('w9', { name: 'cz', backend: 'codex', backendSessionId: 'T9', cwd: '/elsewhere' });
    const out = w.ex.rejudgeAll('hub-start');
    ok(set === 0 && w.ex._unreadTimer == null && w.ex._unreadSince.size === 0 && w.ex._ended.size === 0 && out.stopped.length === 0 && cards.length === 0,
      '④ r9081 (3): NOTHING AT A HUB START — no holder, no read-again timer, nothing withdrawn, no card, no row note', JSON.stringify({ set, stopped: out.stopped.length, cards: cards.length }));
    w.todos.stop();
  }
  // THE REDS of r9081 (1): each leg above on a copy without its rule
  {
    const M2 = mutantCopies('exitrejudge-r9081', REPO);
    const src = read('src/exit-proxy.js');
    const noAnswer = editAnchor(src, '              else if (t - since >= UNREAD_HOLD_MS && !asked.reading) { end = true; unreadEnd = true; }', '              else if (t - since >= UNREAD_HOLD_MS) { end = true; unreadEnd = true; }', 'src/exit-proxy.js');
    const oneStep = editAnchor(noAnswer, 'this._unreadPlan.set(ukey, { gap: UNREAD_BACKOFF_MS, nextAt: t + UNREAD_BACKOFF_MS, lastAsked: false });', 'this._unreadPlan.set(ukey, [...this._unreadPlan.values()][0] || { gap: UNREAD_BACKOFF_MS, nextAt: t + UNREAD_BACKOFF_MS, lastAsked: false });', 'src/exit-proxy.js');
    const noLast = editAnchor(src, 'MF.asking(() => this.ctxFor(s, owner), { again: last })', 'MF.asking(() => this.ctxFor(s, owner), { again: false })', 'src/exit-proxy.js');
    const { ExitProxyManager: Release } = M2.load('src/exit-proxy.js', oneStep, 'release-steps');
    const { ExitProxyManager: NoLast } = M2.load('src/exit-proxy.js', noLast, 'no-last-read');
    const { ExitProxyManager: NoAnswer } = M2.load('src/exit-proxy.js', noAnswer, 'not-on-its-answer');
    const r4 = await twoHolders('red-two', Release);
    ok(!r4.second && r4.st2.length === 1 && r4.st2[0].why === 'folder-unread',
      'RED (the release: a later holder on the first one\'s steps, withdrawn in the same call that starts its read): the second holder, its folder readable since 61 s, is WITHDRAWN at its bound — leg (iv) is red on it', JSON.stringify(r4));
    const r5 = await at32('red-at32', NoLast);
    ok(!r5.live && r5.st.length === 1 && r5.st[0].why === 'folder-unread',
      'RED (no last read past the back-off): the folder that reads again at 32 s is WITHDRAWN at 60 s — leg (v) is red on it', JSON.stringify(r5));
    const r6 = await slowLast('red-slow', NoAnswer);
    ok(!r6.at60 && r6.st.length === 1 && r6.st[0].why === 'folder-unread',
      'RED (withdrawn while its last read is out): cut at the bound on a read never answered — leg (vi) is red on it', JSON.stringify(r6));
  }
  // RED: the release's rule (no bound) — the same failing read still carries bytes past the bound
  {
    const M = mutantCopies('exitrejudge-unread', REPO);
    const src = read('src/exit-proxy.js');
    const rel = editAnchor(src, "              else if (t - since >= UNREAD_HOLD_MS && !asked.reading) { end = true; unreadEnd = true; }   // judged on the read's ANSWER, never while it is out\n", '', 'src/exit-proxy.js');
    ok(rel !== src, '(the release\'s rule applies: no bound on a membership not read)');
    const { ExitProxyManager: Unbound } = M.load('src/exit-proxy.js', rel, 'unbound');
    const sc = await unreadScene('red', { plan: ['fail'], Mgr: Unbound });
    await sc.advanceTo(sc.T0 + 61000);
    const v = sc.live() ? await echoOrClose(sc.a.o, 'two') : 'gone';
    ok(sc.live() && v === 'echo', 'RED CONTROL (the release: kept on a membership not read with no bound): the same failing read still carries bytes 61 s on — the legs above are red on it', JSON.stringify({ live: sc.live(), v }));
    end(sc);
  }
}

console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`} — ${Date.now() - T0} ms`);
process.exit(fail ? 1 : 0);
