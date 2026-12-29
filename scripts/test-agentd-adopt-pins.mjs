#!/usr/bin/env node
// THE DEVICE AGENT'S ADOPTION — THE SOURCE-TEXT LEG (fast, text only — lane lg-text-legs-3, B-94d3 part three). MOVED VERBATIM
// from the heavy scripts/test-agentd-adopt.mjs, whose real daemons stay there: the legacy fallback recognises claude / codex
// cmdlines. It reads the file it pins BY NAME, so ci.mjs's affected rule selects this suite on a change of it.
// Run: node scripts/test-agentd-adopt-pins.mjs
import { scratch } from './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');

let failed = 0;
const check = (name, cond, extra) => { if (typeof name !== 'string') throw new TypeError(`check(): the name is a ${typeof name} — swapped arguments (B-1747: a swap is a crash, never a green leg)`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};

console.log('— legacy meta (no startTime) still adopts via the CLI-name fallback —');
{
  // 'sleep' matches neither argv0 'sh' nor claude|codex — the honest outcome
  // for an UNKNOWN legacy child is refusing to claim it (synthesize), but a
  // claude/codex cmdline (the only real remote-chat children) must adopt.
  // Emulate by checking the regex directly against a claude-style cmdline:
  const src = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf8');
  check('legacy fallback recognizes claude/codex cmdlines', /\(\^\|\[\/\\s\]\)\(claude\|codex\)/.test(src), '');
}

// B-0bd4 U0 (主开发 r6725): THE AGENT'S BIRTH ROAD AND ITS KILL ANSWER. The agent records the birth by ONE road (PI.birthToken —
// Windows: the process's creation time) at the spawn and proves it at the signal; liveness polls never read a Windows birth; a kill
// asked with an id ANSWERS (kill-result) and the hub's client awaits it — an older agent's silence stays today's road. The agent's
// real kill over a real daemon is the heavy test-agentd-adopt's; here its text and the client's real method over a stand-in link.
console.log('— B-0bd4 U0: the birth road at the spawn and the signal, the kill that answers, the client that awaits it —');
{
  const AG = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf8');
  const CL = fs.readFileSync(path.join(repo, 'src/agentd/client.js'), 'utf8');
  const bodyOf = (src, head) => { const i = src.indexOf(head); if (i < 0) return ''; const j = src.indexOf('\n  },', i); return src.slice(i, j); };
  const pins = (ag) => {
    const alive = bodyOf(ag, '  _childAlive(m, seen) {'), proven = bodyOf(ag, '  _childProven(m, given) {'), kill = bodyOf(ag, '  kill(sid) {'), verdict = bodyOf(ag, '  _birthVerdict(m, seen) {');   // r7364: each takes the press's verdict
    return {
      spawn: /const born = PI\.birthOf\(child\.pid\);\n\s*this\._rec\.write\(sid, \{ childPid: child\.pid, startedAt, cmd: \[cmd, \.\.\.\(args \|\| \[\]\)\], startTime: born\.token, \.\.\.\(born\.unread \? \{ birth: 'unread' \} : \{\}\) \}\);/.test(ag),   // U1: the birth by the one road, an unread one said
      // U1 cure (r6991): the signal proves the birth by the ONE judge (a Windows birth by U0's one read of its creation time)
      proven: proven.includes('const v = given !== undefined ? given : this._birthVerdict(m);') && proven.includes("return v === 'same' || v === 'zombie';")
        && verdict.includes("if (String(m.startTime)[0] === 'w') { const b = PI.birthToken(m.childPid);") && verdict.includes("return PI.tokenVerdict(m.childPid, m.startTime, '', seen ? { seen } : undefined);"),
      poll: alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") > 0 && alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") < alive.indexOf('this._birthVerdict(m, seen)') && !alive.includes('birthToken'),
      answer: kill.includes("return { ok: false, why: this._rec.read(sid).state === 'none' ? 'no-session' : 'unread' };") && kill.includes("out = { ok: false, why: !m.startTime ? 'unprovable' : b === 'pid-recycled' ? 'recycled' : b === 'gone' ? 'gone' : 'unread', ...(b === 'unknown' && seen.differs ? { differs: true } : {}), pid: m.childPid };") && /\n    return out;$/.test(kill),
      handler: ag.includes("if (msg.op === 'kill-pipe-session') { let r = { ok: false, why: 'error' }; try { r = pipeSessions.kill(msg.sid) || r; } catch { } if (msg.id != null) mux.control({ op: 'kill-result', id: msg.id, ...r }); return; }"),
      caps: /'probe-sandbox' \/\*[^*]*\*\/, 'kill-result' \/\*[^*]*\*\/, 'usage-scan'/.test(ag),   // the pick form: the release's probe-sandbox keeps its pinned place after producer-bounds
    };
  };
  const P = pins(AG);
  check('the spawn records the birth by the one road (PI.birthToken); the signal proves it by the same road', P.spawn && P.proven, JSON.stringify(P));
  check('a liveness poll never reads a Windows birth (a \'w\' record answers on kill 0, before any start read)', P.poll, JSON.stringify(P));
  check('kill ANSWERS — no-session / gone / unprovable / recycled / unread / ok — and the handler replies kill-result only when asked with an id', P.answer && P.handler, JSON.stringify(P));
  check('the hello names kill-result, right after producer-bounds', P.caps, JSON.stringify(P));
  check('the client routes kill-result to its pending ask (the same list as cmd-result)', /m\.op === 'cmd-result'[^\n]*m\.op === 'kill-result'[^\n]*\) \{\n\s*const r = pending\.get\(m\.id\);/.test(CL));
  // CONTROLS: the release's lines fail these pins
  // the two plants below are the release's own lines (its spawn's pidStartTime, its silent handler): the control's copy
  const rel = AG.replace("startTime: born.token, ...(born.unread ? { birth: 'unread' } : {}) });", 'startTime: pidStartTime(child.pid) });')   // stale-pins: kept
    .replace("if (String(m.startTime || '')[0] === 'w') return true;", '')
    .replace("if (msg.op === 'kill-pipe-session') { let r = { ok: false, why: 'error' }; try { r = pipeSessions.kill(msg.sid) || r; } catch { } if (msg.id != null) mux.control({ op: 'kill-result', id: msg.id, ...r }); return; }", "if (msg.op === 'kill-pipe-session') { try { pipeSessions.kill(msg.sid); } catch { } return; }");   // stale-pins: kept
  const R = pins(rel);
  check('CONTROL: the release\'s spawn (pidStartTime: no Windows birth), its poll and its silent handler fail the pins', rel !== AG && !R.spawn && !R.poll && !R.handler, JSON.stringify(R));

  // THE CLIENT'S REAL METHOD over a stand-in link (its connect only): an older agent → the frame, no id, {ok: null}; a new one → an id,
  // its answer; no answer within the bound → {ok: null, why: 'no-answer'}; a lost link → {ok: null, why: 'link-lost'} — never «stopped»
  const { DeviceManager } = require('../src/agentd/client.js');
  const link = (caps) => { const sent = []; return { sent, info: { capabilities: caps }, nextId: 7, pending: new Map(), mux: { control: (m) => sent.push(m) } }; };
  const dmOn = (conn) => { const d = Object.create(DeviceManager.prototype); d.connect = async () => conn; return d; };
  const tick = () => new Promise((r) => setImmediate(r));
  const c0 = link(['probe']);
  const r0 = await dmOn(c0).killPipeSession('s-0');
  check('an older agent (no kill-result): the frame goes with no id, and the answer is {ok: null} — as before', r0.ok === null && !r0.why && c0.sent.length === 1 && c0.sent[0].op === 'kill-pipe-session' && c0.sent[0].sid === 's-0' && !('id' in c0.sent[0]) && c0.pending.size === 0, JSON.stringify({ r0, sent: c0.sent }));
  const asked = async (answer) => { const c = link(['probe', 'kill-result']); const p = dmOn(c).killPipeSession('s-1'); await tick(); const f = c.sent[0] || {}; const cb = c.pending.get(f.id); if (cb) { c.pending.delete(f.id); cb(answer(f.id)); } const r = await p; return { r, f, left: c.pending.size }; };   // as the client's router: the ask taken out, then answered
  const a1 = await asked((id) => ({ op: 'kill-result', id, ok: false, why: 'unprovable', pid: 4321 }));
  const a2 = await asked((id) => ({ op: 'kill-result', id, ok: true }));
  const a3 = await asked(() => ({ error: 'device link lost', linkLost: true }));
  check('a new agent: the ask carries an id; a refusal comes back whole ({ok: false, why: unprovable, pid}); ok → {ok: true}; a lost link → {ok: null, why: link-lost}',
    a1.f.id === 7 && a1.f.sid === 's-1' && a1.r.ok === false && a1.r.why === 'unprovable' && a1.r.pid === 4321 && a2.r.ok === true && !a2.r.why && a3.r.ok === null && a3.r.why === 'link-lost' && [a1, a2, a3].every((a) => a.left === 0), JSON.stringify([a1, a2, a3].map((a) => a.r)));
  const c4 = link(['kill-result']);
  const hold = setInterval(() => { }, 1000);   // the client's bound timer is unref'd (in the hub the loop is held by the hub): the suite holds its own loop across the wait
  let r4; try { r4 = await dmOn(c4).killPipeSession('s-4', { waitMs: 30 }); } finally { clearInterval(hold); }
  check('no answer within the bound → {ok: null, why: no-answer}, its ask cleared', r4.ok === null && r4.why === 'no-answer' && c4.pending.size === 0, JSON.stringify(r4));
}

// B-0bd4 U1 CURE (主开发 r6991 — K3 INSIDE THE DEVICE AGENT): its three birth checks (the liveness, the proof before a signal, the
// keeper check) go through the ONE judge. The agent's REAL pipe-session object and keeper check, built from its own source text with
// stand-ins for what they touch outside: a scratch folder for the records, process.kill answered by the scene (NOTHING is signalled —
// the scene records what would have been), and the birth read by the REAL judge (PI.tokenVerdict) over stand-in readers: a machine with
// no procfs (a Mac) whose ps answers one start read the release's way (this reader's own locale and zone) and the C locale + UTC way
console.log('— B-0bd4 U1 cure: a meta the release wrote (an earlier \'p\' birth) is adopted and never ended; a Terminate is never told «stopped» unproven —');
{
  const AG = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf8');
  const PIreal = require('../src/proc-identity.js'), ARreal = require('../src/agentd/attach-roads.js'), SRECreal = require('../src/agentd/session-record.js');
  const REL = 'Mon Nov 30 09:15:02 2026', CUTC = 'Mon Nov 30 17:15:02 2026', OTHER = 'Mon Nov 30 09:15:07 2026';
  const LCT = process.env.LC_TIME;
  process.env.LC_TIME = 'en_US.UTF-8';   // the reader's own way carries LC_TIME (psOwnEnv); the C / UTC way never does (psBirthEnv)
  const pidStartTimeNow = () => 'u' + CUTC;   // the agent's own start read NOW: the new form
  const objText = (src) => { const a = src.indexOf('const pipeSessions = {'), b = src.indexOf('\n};', a); return a >= 0 && b > a ? src.slice(a + 'const pipeSessions = '.length, b + 2) : 'null'; };
  const keeperText = (src) => { const a = src.indexOf('const mergedState = async (sid) => {'), b = src.indexOf('\n};', a); return a >= 0 && b > a ? src.slice(a + 'const mergedState = '.length, b + 2) : 'null'; };
  const psCalls = { n: 0 };
  const piOf = (relText) => {
    // r7364: `relText` null = ps finds no such pid (gone); false = every ps fails (unread); psCalls counts every ps the judge runs
    const io = { procfs: false, read: () => { const e = new Error('no procfs here'); e.code = 'ENOENT'; throw e; }, ps: (cmd, args, o) => { psCalls.n++; const rt = typeof relText === 'function' ? relText() : relText; return rt === null ? { status: 1, stdout: '' } : rt === false ? { status: null, stdout: '', error: Object.assign(new Error('ps failed'), { code: 'EIO' }) } : { status: 0, stdout: ((o && o.env && o.env.LC_TIME) ? rt : CUTC) + '\n' }; } };
    return { ...PIreal, tokenVerdict: (p, t, b, x) => PIreal.tokenVerdict(p, t, b, x && x.seen ? { ...io, seen: x.seen } : io), birthToken: pidStartTimeNow };
  };
  const scene = (src, relText, meta) => {
    const dir = scratch('agentd-k3'); fs.mkdirSync(dir, { recursive: true });
    const sid = 's-k3'; fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify(meta)); fs.writeFileSync(path.join(dir, sid + '.out'), '');
    const signals = [], ticks = [], logs = [], timeouts = [];   // r7364: the scene keeps its timers (the second step is driven by hand)
    const proc = { kill: (pid, sig) => { signals.push([pid, sig]); return true; }, env: {}, platform: 'darwin', pid: 1 };
    const noSpawn = (m) => { throw new Error('the scene spawns nothing (' + m + ')'); };
    const o = new Function('fs', 'path', 'PI', 'pidStartTime', 'pidCmdline', 'SESS_DIR', 'log', 'process', 'require', 'spawnEnv', 'AR', 'SREC', 'setInterval', 'setTimeout', 'clearInterval', 'return ' + objText(src))(
      fs, path, piOf(relText), pidStartTimeNow, () => '', dir, (l) => logs.push(l), proc, noSpawn, undefined, ARreal, SRECreal, (fn) => { ticks.push(fn); return { unref() { } }; }, (fn) => { timeouts.push(fn); return { unref() { } }; }, () => { });
    const read = () => ({ meta: JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')), out: fs.readFileSync(path.join(dir, sid + '.out'), 'utf8') });
    return { o, sid, signals, ticks, timeouts, read, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
  };
  const pMeta = { childPid: 4242, startedAt: Date.now() - 60000, cmd: ['stand-in-cli'], startTime: 'p' + REL };
  const landed = async (o) => { for (const t0 = Date.now(); o._rec.owed && Date.now() - t0 < 10000;) await new Promise((r) => setTimeout(r, 5)); };   // the record is written beside the loop (row B-a89e)
  const run = async (src, relText) => {
    const S = scene(src, relText, pMeta);
    const opened = S.o.open({ sid: S.sid, cmd: 'stand-in-cli', args: [], cwd: '/', env: {} });   // an existing meta: nothing is spawned
    for (const t of S.ticks) t();   // the adopt watcher's poll, once
    await landed(S.o);
    const after = S.read(), alive = S.o.stat(S.sid).alive, k = S.o.kill(S.sid);
    const r = { opened, exited: after.meta.exited, crashed: !!after.meta.crashed, exitLines: (after.out.match(/_remote_exit/g) || []).length, alive, kill: k, outcome: PIreal.killAnswerOutcome(k), terms: S.signals.filter(([, s]) => s === 'SIGTERM').length };
    S.done();
    return r;
  };
  try {
    const same = await run(AG, REL), other = await run(AG, OTHER);
    check('a meta the release wrote (\'p\', read the release\'s way EQUAL): the open ADOPTS — no exit written, no crash, the poll writes none, the stat says alive — and a Terminate signals it (the judge says same)',
      same.opened && same.opened.existing === true && same.exited === undefined && !same.crashed && same.exitLines === 0 && same.alive === true && same.kill.ok === true && same.terms === 1, JSON.stringify(same));
    check('the same meta whose text read the release\'s way DIFFERS (unknown): adopted, never ended; a Terminate answers «unread» — never «recycled», never told «stopped» — and nothing is signalled',
      other.exited === undefined && other.exitLines === 0 && other.alive === true && other.kill.ok === false && other.kill.why === 'unread' && other.outcome !== 'stopped' && other.terms === 0, JSON.stringify(other));
    // RED: the U1 tip's equality planted back (the liveness, the proof, the answer)
    const rel = AG
      .replace("    if (m.startTime) {   // B-0bd4 U1 cure (r6991): the one judge — 'unknown' (its pid answers, its birth not comparable now) is ALIVE\n      const v = this._birthVerdict(m, seen);\n      if (seen) seen.v = v;\n      if (v === 'same' || v === 'zombie' || v === 'unknown') return true;\n      if (v === 'gone' || v === 'pid-recycled') return false;\n    }",
        '    if (m.startTime) {\n      const cur = pidStartTime(m.childPid);\n      if (cur) return cur === m.startTime;\n    }')   // stale-pins: kept — the U1 tip's line, put back by the control
      .replace("    const v = given !== undefined ? given : this._birthVerdict(m);\n    this._birthRead.set(m, v);\n    return v === 'same' || v === 'zombie';", '    const birth = PI.birthToken(m.childPid);\n    this._birthRead.set(m, birth);\n    return birth === m.startTime;')   // stale-pins: kept
      .replace("b === 'pid-recycled' ? 'recycled' : b === 'gone' ? 'gone' : 'unread'", "b ? 'recycled' : 'unread'");   // stale-pins: kept
    const rs = await run(rel, REL), ro = await run(rel, OTHER);
    check('RED CONTROL: the U1 tip\'s equality — the live release-born child is ended as a crash at the open, and a Terminate reads «recycled», told «stopped» with nothing signalled',
      rel !== AG && rs.crashed && rs.exited === 143 && rs.exitLines === 1 && ro.kill.why === 'recycled' && ro.outcome === 'stopped' && ro.terms === 0, JSON.stringify({ rs, ro }));
    // row B-a89e: a start that was never told («starting», no number): its record is all that keeps a second program away, so the age sweep passes it by; an agent that leaves takes it away where nothing began
    const told = (src, act, st) => { const S = scene(src, REL, { starting: true, startedAt: 1000 }), f = path.join(path.dirname(S.o._paths(S.sid).meta), `${S.sid}.json`); fs.utimesSync(f, 1, 1); if (st) S.o._starting.set(S.sid, st); S.o[act](); const stays = fs.existsSync(f); S.done(); return stays; };
    const sweepRed = AG.replace('(!m.childPid && m.exited === undefined) || this._childAlive(m)', 'this._childAlive(m)'), leaveRed = AG.replace('for (const [sid, st] of this._starting) if (!st.ran)', 'for (const [sid, st] of this._starting) if (false)');
    check('a start that was never told is not swept, however old; an agent that leaves before its program began takes the record along, and leaves the one whose program runs. RED each', told(AG, 'sweep') && !told(sweepRed, 'sweep') && !told(AG, 'leave', { ran: false }) && told(AG, 'leave', { ran: true }) && told(leaveRed, 'leave', { ran: false }) && sweepRed !== AG && leaveRed !== AG, JSON.stringify([told(AG, 'sweep'), told(sweepRed, 'sweep'), told(AG, 'leave', { ran: false }), told(AG, 'leave', { ran: true }), told(leaveRed, 'leave', { ran: false })]));
    // B-0bd4 U1 FOLLOW (主开发 r7364): ONE judge at a Terminate's press, the second step read again at ITS signal; a process GONE
    // between the two looks answers «gone»; a start READ in the earlier form that DIFFERS rides as `differs` beside «unread»
    const killOnly = (src, relText, step, stepText) => {   // r7511: `stepText` — what the start reads at the second step (it may have changed)
      let cur = relText;
      const S = scene(src, () => cur, pMeta); psCalls.n = 0;
      const k = S.o.kill(S.sid), n = psCalls.n;
      if (stepText !== undefined) cur = stepText;
      let n2 = 0; if (step && S.timeouts[0]) { psCalls.n = 0; S.timeouts[0](); n2 = psCalls.n; }   // the SIGKILL step, 2.5 s later
      const terms = S.signals.filter(([, x]) => x === 'SIGTERM').length, kills = S.signals.filter(([, x]) => x === 'SIGKILL').length;
      S.done();
      return { k, n, n2, terms, kills, outcome: PIreal.killAnswerOutcome(k) };
    };
    const one = killOnly(AG, REL, true), twice = killOnly(AG.replace('if (!this._childProven(m, seen.v)) {', 'if (!this._childProven(m)) {'), REL);   // stale-pins: kept — the form's second judge
    check(`a Terminate of a record in the earlier form judges ONCE at its press (${one.n} process-table reads, the SIGTERM sent) and its second step reads the proof AGAIN at its own signal (${one.n2} reads, the SIGKILL sent) — RED: the form's second judge at the press reads ${twice.n}`,
      one.n === 2 && one.k.ok === true && one.terms === 1 && one.n2 === 2 && one.kills === 1 && twice.n === 4 && twice.k.ok === true, JSON.stringify({ one, twice }));
    const gone = killOnly(AG, null), goneRed = killOnly(AG.replace("b === 'gone' ? 'gone' : ", ''), null);   // stale-pins: kept — the form's mapping
    check(`a process GONE between the two looks (its pid answered, then no process holds it) answers «gone» — the outcome table reads it ${gone.outcome} — and nothing is signalled; RED: the form answered «${goneRed.k.why}»`,
      gone.k.ok === false && gone.k.why === 'gone' && gone.outcome === 'stopped' && gone.terms === 0 && goneRed.k.why === 'unread' && goneRed.outcome !== 'stopped', JSON.stringify({ gone, goneRed }));
    const diff = killOnly(AG, OTHER), unread = killOnly(AG, false), diffRed = killOnly(AG.replace('seen ? { seen } : undefined', 'undefined'), OTHER);   // stale-pins: kept — no one asks the judge
    check('a start READ in the earlier form that DIFFERS answers «unread» WITH differs (an older hub still refuses on «unread»; a newer one says the start differs); a ps that read nothing answers «unread» with no differs; nothing is signalled — RED: the form carried no differs',
      diff.k.why === 'unread' && diff.k.differs === true && diff.terms === 0 && unread.k.why === 'unread' && !('differs' in unread.k) && unread.terms === 0 && diffRed.k.why === 'unread' && !('differs' in diffRed.k), JSON.stringify({ diff, unread, diffRed }));
    // r7511 (1): THE START CHANGES between the first signal and the step 2.5 s later (the pid is another program by then): the step
    // reads the proof AGAIN and sends NO second signal — RED: a copy whose step skips the proof (the count of reads alone guards nothing)
    const moved = killOnly(AG, REL, true, OTHER), blind = killOnly(AG.replace('if (this._childProven(m)) ', ''), REL, true, OTHER);   // stale-pins: kept — the step without its proof (its condition cut; the call stays the agent's own text)
    check(`the pid's start CHANGES before the second step: the SIGTERM went at the press, the step reads the start again (${moved.n2} reads) and sends NO SIGKILL — RED: a step without its proof sends ${blind.kills}`,
      moved.k.ok === true && moved.terms === 1 && moved.n2 === 2 && moved.kills === 0 && blind.kills === 1, JSON.stringify({ moved, blind }));
    // THE MINTING (the skeptic's should (2); B-0bd4 U2, 主开发 r6855): the adopt writes NO birth — over one its spawn said «unread», nor
    // into an older agent's birthless record
    const mint = (src, meta) => { const S = scene(src, REL, meta); S.o._adopt(S.sid, S.read().meta); const m = S.read().meta; S.done(); return m; };
    const UNREAD = { childPid: 4343, startedAt: Date.now(), cmd: ['stand-in-cli'], startTime: '', birth: 'unread' }, OLDER = { childPid: 4343, startedAt: Date.now(), cmd: ['stand-in-cli'] };
    const ADOPT = '    if (this._own.has(m.childPid) || this._adoptWatch.has(sid)) return;';
    const RELEASE_MINT = AG.replace(ADOPT, '    try { if (!m.startTime) { const st = pidStartTime(m.childPid); if (st) { m.startTime = st; fs.writeFileSync(this._paths(sid).meta, JSON.stringify(m)); } } } catch { }\n' + ADOPT);
    const kept = mint(AG, UNREAD), older = mint(AG, OLDER), minted = mint(RELEASE_MINT, OLDER);   // stale-pins: kept — the release's mint planted back
    check('the adopt MINTS NO birth — over one its spawn said «unread», nor into an older agent\'s birthless record (B-0bd4 U2: never signalled, never guessed later); RED: the release\'s mint writes the pid\'s start of now',
      RELEASE_MINT !== AG && kept.startTime === '' && kept.birth === 'unread' && !older.startTime && minted.startTime === 'u' + CUTC, JSON.stringify({ kept, older, minted }));
    // THE KEEPER CHECK: a keeper the release started ('p') is ALIVE while its text read the release's way is equal
    const keeper = async (src, relText) => {
      const fsK = { promises: { readFile: async () => JSON.stringify({ keeperPid: 5151, keeperStart: 'p' + REL }) } };
      const f = new Function('pipeSessions', 'fs', 'path', 'process', 'os', 'PI', 'pidStartTime', 'return ' + keeperText(src))({ _meta: () => null, _childAlive: () => false }, fsK, path, { env: { VIBESPACE_KEEPER_DIR: '/nowhere' } }, { homedir: () => '/nowhere' }, piOf(relText), pidStartTimeNow);
      return f('s-keeper');
    };
    const kSame = await keeper(AG, REL), kOther = await keeper(AG, OTHER);
    const kRel = await keeper(AG.replace("PI.tokenVerdict(Number(km.keeperPid), String(km.keeperStart), '') === 'same'", 'pidStartTime(Number(km.keeperPid)) === km.keeperStart'), REL);   // stale-pins: kept — the U1 tip's equality
    check('the agent\'s keeper check: a keeper the release started is ALIVE (equal read the release\'s way), unknown when its text differs; RED: the equality reads it unknown', kSame === 'alive' && kOther === 'unknown' && kRel === 'unknown', JSON.stringify({ kSame, kOther, kRel }));
  } finally { if (LCT === undefined) delete process.env.LC_TIME; else process.env.LC_TIME = LCT; }
}

// B-0bd4 U1 FOLLOW (主开发 r7364) — THE HUB's half: the agent's `differs` reaches the hub (the client keeps it) and is said in its own
// words; ONE PRESS, ONE REFUSAL in every timing — the hub's killPressAsk, lifted from its own text and driven frame by frame (each next
// frame AFTER the previous ask settled: the hub's finally clears the in-flight ask), against the form's in-flight-only sharing
console.log('— B-0bd4 U1 follow: the start that differs is said so; one press, one refusal in every timing —');
{
  const W = fs.readFileSync(path.join(repo, 'src/ws-handler.js'), 'utf8'), SL = fs.readFileSync(path.join(repo, 'src/lib/session-lifecycle.js'), 'utf8');
  const PIreal = require('../src/proc-identity.js');
  const { DeviceManager } = require('../src/agentd/client.js');
  const c = { sent: [], info: { capabilities: ['kill-result'] }, nextId: 3, pending: new Map(), mux: { control: (m) => c.sent.push(m) } };
  const d = Object.create(DeviceManager.prototype); d.connect = async () => c;
  const pr = d.killPipeSession('s-d'); await new Promise((r) => setImmediate(r));
  const f = c.sent[0] || {}; const cb = c.pending.get(f.id); if (cb) { c.pending.delete(f.id); cb({ op: 'kill-result', id: f.id, ok: false, why: 'unread', differs: true, pid: 77 }); }
  const got = await pr;
  const dw = PIreal.differsWords('night build', 'paired-mac', 77), nw = PIreal.notReadWords('night build', 'paired-mac');
  check(`the client keeps the agent's differs (${JSON.stringify(got)}), and its words say the start DIFFERS — never «could not be read»`,
    got.ok === false && got.why === 'unread' && got.differs === true && got.pid === 77 && /the start of pid 77 differs from the recorded one/.test(dw.text) && /if it still runs there, end it on that machine\.$/.test(dw.text) && /«night build» on paired-mac/.test(dw.text) && !/could not be read/.test(dw.text) && dw.i18n.key !== nw.i18n.key, JSON.stringify({ got, dw }));
  check('the hub says the differing start in those words, and «not read» only without it (the same notice key: one said a press)',
    W.includes("const w = ans.differs ? PI.differsWords(nm, where, ans.pid) : PI.notReadWords(nm, where); try { ctx.serverNotice?.(`kill-not-read:${ids.host}:${ids.conv}`, w.text,"));
  // r7511 (5): an OLDER device agent's reply carries no differs — the hub says the NOT-READ words (the hub's own choice, lifted from its text
  // and run over the client's real answer); RED: a choice that takes «unread» for «differs» says the differing words to an older agent
  {
    const c2 = { sent: [], info: { capabilities: ['kill-result'] }, nextId: 5, pending: new Map(), mux: { control: (m) => c2.sent.push(m) } };
    const d2 = Object.create(DeviceManager.prototype); d2.connect = async () => c2;
    const pr2 = d2.killPipeSession('s-old'); await new Promise((r) => setImmediate(r));
    const f2 = c2.sent[0] || {}; const cb2 = c2.pending.get(f2.id); if (cb2) { c2.pending.delete(f2.id); cb2({ op: 'kill-result', id: f2.id, ok: false, why: 'unread', pid: 78 }); }
    const oldAns = await pr2;
    const chooseText = (W.match(/const w = (ans\.differs \? PI\.differsWords\(nm, where, ans\.pid\) : PI\.notReadWords\(nm, where\));/) || [])[1] || '';
    const choose = chooseText ? new Function('ans', 'PI', 'nm', 'where', 'return ' + chooseText + ';') : null;
    const wrong = new Function('ans', 'PI', 'nm', 'where', 'return ans.why === \'unread\' ? PI.differsWords(nm, where, ans.pid) : PI.notReadWords(nm, where);');
    const wOld = choose && choose(oldAns, PIreal, 'night build', 'paired-mac'), wNew = choose && choose(got, PIreal, 'night build', 'paired-mac'), wRed = wrong(oldAns, PIreal, 'night build', 'paired-mac');
    check(`an OLDER agent's reply (no differs: ${JSON.stringify(oldAns)}) gets the NOT-READ words; a newer one's differs gets the differing words with its pid — RED: a choice that takes «unread» for «differs» says «${String(wRed.text).slice(0, 60)}…» to the older agent`,
      !!choose && !('differs' in oldAns) && /its start could not be read/.test(wOld.text) && /the start of pid 77 differs/.test(wNew.text) && /differs from the recorded one/.test(wRed.text), JSON.stringify({ oldAns, wOld: wOld && wOld.text, wNew: wNew && wNew.text }));
  }
  // r7570: THE PID IN THE WORDS IS A DEVICE's INPUT — the client keeps it only as a positive safe integer; a long text or a negative number
  // reaches neither the notice nor the journal (the journal line reads the client's answer); RED: the shaper without its bound hands it on
  {
    const CLs = fs.readFileSync(path.join(repo, 'src/agentd/client.js'), 'utf8');
    const shapeText = (CLs.match(/function killAnswerOf\(m\) \{[\s\S]*?\n\}\n/) || [''])[0];
    const looseText = shapeText.replace('Number.isSafeInteger(m.pid) && m.pid > 0 ? m.pid : null', 'm.pid || null');
    const loose = shapeText && looseText !== shapeText ? new Function(looseText + 'return killAnswerOf;')() : null;
    const LONG = '9'.repeat(5000);
    const askWith = async (pid) => {
      const c = { sent: [], info: { capabilities: ['kill-result'] }, nextId: 9, pending: new Map(), mux: { control: (m) => c.sent.push(m) } };
      const d = Object.create(DeviceManager.prototype); d.connect = async () => c;
      const pr = d.killPipeSession('s-pid'); await new Promise((r) => setImmediate(r));
      const f = c.sent[0] || {}; const cb = c.pending.get(f.id); if (cb) { c.pending.delete(f.id); cb({ op: 'kill-result', id: f.id, ok: false, why: 'unread', differs: true, pid }); }
      return pr;
    };
    const aLong = await askWith(LONG), aNeg = await askWith(-5), aOk = await askWith(4242);
    const chooseT = (W.match(/const w = (ans\.differs \? PI\.differsWords\(nm, where, ans\.pid\) : PI\.notReadWords\(nm, where\));/) || [])[1] || '';
    const pick = chooseT ? new Function('ans', 'PI', 'nm', 'where', 'return ' + chooseT + ';') : null;
    const say = (a) => (pick ? pick(a, PIreal, 'night build', 'paired-mac').text : '');
    const journalReadsAnswer = W.includes("REFUSED by the agent (${ans.why}${ans.differs ? ', its start read and differing' : ''}${ans.pid ? ', pid ' + ans.pid : ''})");
    const redAns = loose ? loose({ ok: false, why: 'unread', differs: true, pid: LONG }) : null;
    check(`a reply's pid is a DEVICE's input: a long text and a negative number are dropped by the client, the words say «pid ?» and the journal line reads only that answer; a positive integer is kept (${aOk.pid}) — RED: the shaper without its bound hands ${String(redAns && redAns.pid).length} characters on and the words print them`,
      !!pick && !('pid' in aLong) && !('pid' in aNeg) && aOk.pid === 4242 && /pid \? differs/.test(say(aLong)) && !say(aLong).includes(LONG) && /pid \? differs/.test(say(aNeg)) && /pid 4242 differs/.test(say(aOk)) && journalReadsAnswer
      && !!redAns && say(redAns).includes(LONG), JSON.stringify({ aLong: Object.keys(aLong), aNeg, aOk, neg: say(aNeg) }));
  }
  const kText = (W.match(/function killPressAsk\(pre, press, ask\) \{[\s\S]*?\n\}\n/) || [''])[0];
  const KPA = kText ? new Function(kText + 'return killPressAsk;')() : null;
  const formAsk = (pre, press, ask) => { const asker = !pre._killAsk; if (asker) pre._killAsk = ask(); return { asker, asking: pre._killAsk }; };   // the form's road: in flight only
  const drive = (kpa, frames) => {
    const pre = {}; let asks = 0, said = 0;
    for (const p of frames) { const { asker, asking } = kpa(pre, p, () => { asks++; return Promise.resolve({ ok: false, why: 'unread' }); }); if (asker) said++; if (pre._killAsk === asking) pre._killAsk = null; }
    return { asks, said, kept: pre._killPresses ? pre._killPresses.size : 0 };
  };
  const late = KPA && drive(KPA, ['p1x9', 'p1x9', 'p1x9']), again = KPA && drive(KPA, ['p1x9', 'q2y8']), older = KPA && drive(KPA, ['', '']);
  const many = KPA && drive(KPA, ['a001', 'a002', 'a003', 'a004', 'a005', 'a006', 'a007', 'a008', 'a009']), red = drive(formAsk, ['p1x9', 'p1x9']);
  check(`ONE PRESS, ONE REFUSAL in every timing: a press's later frames, each AFTER its ask settled, ask nothing and say nothing (${late && late.asks} ask, ${late && late.said} said); a NEW press asks and says again (${again && again.said}); an older page with no press id keeps the in-flight sharing (${older && older.said} said for two settled frames); the last 8 presses kept (${many && many.kept}) — RED: the form's sharing said it ${red.said} times`,
    !!KPA && late.asks === 1 && late.said === 1 && again.asks === 2 && again.said === 2 && older.said === 2 && many.kept === 8 && red.said === 2, JSON.stringify({ late, again, older, many, red }));
  check('the page names its press on BOTH frames of a Terminate (and the re-sent one is that same frame)',
    !/'press0'/.test(SL) && /const press = Math\.random\(\)\.toString\(36\)\.slice\(2, 12\);[^\n]*\n\s*if \(backendSessionId\) this\.ws\.send\(\{ type: 'kill', sessionId: webuiId, backendSessionId, press, \.\.\.tree \}\);\n\s*const msg = \{ type: 'kill', sessionId: webuiId, press, \.\.\.tree \};/.test(SL));
  check('the hub reads the press id only in its own form (4 to 16 lowercase letters and digits) and hands it to killPressAsk', W.includes("const press = typeof data.press === 'string' && /^[a-z0-9]{4,16}$/.test(data.press) ? data.press : '';\n        const { asker, asking } = killPressAsk(pre, press, () =>"));
}

console.log(failed ? `\n${failed} FAILED` : '\nagentd adoption text pins passed');

process.exit(failed ? 1 : 0);
