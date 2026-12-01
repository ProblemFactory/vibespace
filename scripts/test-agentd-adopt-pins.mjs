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
    const alive = bodyOf(ag, '  _childAlive(m) {'), proven = bodyOf(ag, '  _childProven(m) {'), kill = bodyOf(ag, '  kill(sid) {'), verdict = bodyOf(ag, '  _birthVerdict(m) {');
    return {
      spawn: /const born = PI\.birthOf\(child\.pid\);\n\s*fs\.writeFileSync\(P2\.meta, JSON\.stringify\(\{ childPid: child\.pid, startedAt: Date\.now\(\), cmd: \[cmd, \.\.\.\(args \|\| \[\]\)\], startTime: born\.token, \.\.\.\(born\.unread \? \{ birth: 'unread' \} : \{\}\) \}\)\);/.test(ag),   // U1: the birth by the one road, an unread one said
      // U1 cure (r6991): the signal proves the birth by the ONE judge (a Windows birth by U0's one read of its creation time)
      proven: proven.includes('const v = this._birthVerdict(m);') && proven.includes("return v === 'same' || v === 'zombie';")
        && verdict.includes("if (String(m.startTime)[0] === 'w') { const b = PI.birthToken(m.childPid);") && verdict.includes("return PI.tokenVerdict(m.childPid, m.startTime, '');"),
      poll: alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") > 0 && alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") < alive.indexOf('this._birthVerdict(m)') && !alive.includes('birthToken'),
      answer: kill.includes("if (!m) return { ok: false, why: 'no-session' };") && kill.includes("out = { ok: false, why: !m.startTime ? 'unprovable' : b === 'pid-recycled' ? 'recycled' : 'unread', pid: m.childPid };") && /\n    return out;$/.test(kill),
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
  const rel = AG.replace("startTime: born.token, ...(born.unread ? { birth: 'unread' } : {}) }));", 'startTime: pidStartTime(child.pid) }));')   // stale-pins: kept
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
  const PIreal = require('../src/proc-identity.js');
  const REL = 'Mon Nov 30 09:15:02 2026', CUTC = 'Mon Nov 30 17:15:02 2026', OTHER = 'Mon Nov 30 09:15:07 2026';
  const LCT = process.env.LC_TIME;
  process.env.LC_TIME = 'en_US.UTF-8';   // the reader's own way carries LC_TIME (psOwnEnv); the C / UTC way never does (psBirthEnv)
  const pidStartTimeNow = () => 'u' + CUTC;   // the agent's own start read NOW: the new form
  const objText = (src) => { const a = src.indexOf('const pipeSessions = {'), b = src.indexOf('\n};', a); return a >= 0 && b > a ? src.slice(a + 'const pipeSessions = '.length, b + 2) : 'null'; };
  const keeperText = (src) => { const a = src.indexOf('const mergedState = async (sid) => {'), b = src.indexOf('\n};', a); return a >= 0 && b > a ? src.slice(a + 'const mergedState = '.length, b + 2) : 'null'; };
  const piOf = (relText) => {
    const io = { procfs: false, read: () => { const e = new Error('no procfs here'); e.code = 'ENOENT'; throw e; }, ps: (cmd, args, o) => ({ status: 0, stdout: ((o && o.env && o.env.LC_TIME) ? relText : CUTC) + '\n' }) };
    return { ...PIreal, tokenVerdict: (p, t, b) => PIreal.tokenVerdict(p, t, b, io), birthToken: pidStartTimeNow };
  };
  const scene = (src, relText, meta) => {
    const dir = scratch('agentd-k3'); fs.mkdirSync(dir, { recursive: true });
    const sid = 's-k3'; fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify(meta)); fs.writeFileSync(path.join(dir, sid + '.out'), '');
    const signals = [], ticks = [], logs = [];
    const proc = { kill: (pid, sig) => { signals.push([pid, sig]); return true; }, env: {}, platform: 'darwin', pid: 1 };
    const noSpawn = (m) => { throw new Error('the scene spawns nothing (' + m + ')'); };
    const o = new Function('fs', 'path', 'PI', 'pidStartTime', 'pidCmdline', 'SESS_DIR', 'log', 'process', 'require', 'spawnEnv', 'AR', 'setInterval', 'setTimeout', 'clearInterval', 'return ' + objText(src))(
      fs, path, piOf(relText), pidStartTimeNow, () => '', dir, (l) => logs.push(l), proc, noSpawn, undefined, undefined, (fn) => { ticks.push(fn); return { unref() { } }; }, () => ({ unref() { } }), () => { });
    const read = () => ({ meta: JSON.parse(fs.readFileSync(path.join(dir, sid + '.json'), 'utf8')), out: fs.readFileSync(path.join(dir, sid + '.out'), 'utf8') });
    return { o, sid, signals, ticks, read, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
  };
  const pMeta = { childPid: 4242, startedAt: Date.now() - 60000, cmd: ['stand-in-cli'], startTime: 'p' + REL };
  const run = (src, relText) => {
    const S = scene(src, relText, pMeta);
    const opened = S.o.open({ sid: S.sid, cmd: 'stand-in-cli', args: [], cwd: '/', env: {} });   // an existing meta: nothing is spawned
    for (const t of S.ticks) t();   // the adopt watcher's poll, once
    const after = S.read(), alive = S.o.stat(S.sid).alive, k = S.o.kill(S.sid);
    const r = { opened, exited: after.meta.exited, crashed: !!after.meta.crashed, exitLines: (after.out.match(/_remote_exit/g) || []).length, alive, kill: k, outcome: PIreal.killAnswerOutcome(k), terms: S.signals.filter(([, s]) => s === 'SIGTERM').length };
    S.done();
    return r;
  };
  try {
    const same = run(AG, REL), other = run(AG, OTHER);
    check('a meta the release wrote (\'p\', read the release\'s way EQUAL): the open ADOPTS — no exit written, no crash, the poll writes none, the stat says alive — and a Terminate signals it (the judge says same)',
      same.opened && same.opened.existing === true && same.exited === undefined && !same.crashed && same.exitLines === 0 && same.alive === true && same.kill.ok === true && same.terms === 1, JSON.stringify(same));
    check('the same meta whose text read the release\'s way DIFFERS (unknown): adopted, never ended; a Terminate answers «unread» — never «recycled», never told «stopped» — and nothing is signalled',
      other.exited === undefined && other.exitLines === 0 && other.alive === true && other.kill.ok === false && other.kill.why === 'unread' && other.outcome !== 'stopped' && other.terms === 0, JSON.stringify(other));
    // RED: the U1 tip's equality planted back (the liveness, the proof, the answer)
    const rel = AG
      .replace("    if (m.startTime) {   // B-0bd4 U1 cure (r6991): the one judge — 'unknown' (its pid answers, its birth not comparable now) is ALIVE\n      const v = this._birthVerdict(m);\n      if (v === 'same' || v === 'zombie' || v === 'unknown') return true;\n      if (v === 'gone' || v === 'pid-recycled') return false;\n    }",
        '    if (m.startTime) {\n      const cur = pidStartTime(m.childPid);\n      if (cur) return cur === m.startTime;\n    }')   // stale-pins: kept — the U1 tip's line, put back by the control
      .replace("    const v = this._birthVerdict(m);\n    this._birthRead.set(m, v);\n    return v === 'same' || v === 'zombie';", '    const birth = PI.birthToken(m.childPid);\n    this._birthRead.set(m, birth);\n    return birth === m.startTime;')   // stale-pins: kept
      .replace("b === 'pid-recycled' ? 'recycled' : 'unread'", "b ? 'recycled' : 'unread'");   // stale-pins: kept
    const rs = run(rel, REL), ro = run(rel, OTHER);
    check('RED CONTROL: the U1 tip\'s equality — the live release-born child is ended as a crash at the open, and a Terminate reads «recycled», told «stopped» with nothing signalled',
      rel !== AG && rs.crashed && rs.exited === 143 && rs.exitLines === 1 && ro.kill.why === 'recycled' && ro.outcome === 'stopped' && ro.terms === 0, JSON.stringify({ rs, ro }));
    // THE MINTING GUARD (the skeptic's should (2)): the adopt never writes a birth over one the spawn recorded «unread»
    const mint = (src) => { const S = scene(src, REL, { childPid: 4343, startedAt: Date.now(), cmd: ['stand-in-cli'], startTime: '', birth: 'unread' }); S.o._adopt(S.sid, S.read().meta); const m = S.read().meta; S.done(); return m; };
    const kept = mint(AG), minted = mint(AG.replace("if (!m.startTime && m.birth !== 'unread') {", 'if (!m.startTime) {'));   // stale-pins: kept — the guard removed
    check('the adopt never MINTS a birth over one its spawn recorded «unread» (the record stays birthless: never signalled, never guessed later); RED: without the guard it writes the pid\'s start of now',
      kept.startTime === '' && kept.birth === 'unread' && minted.startTime === 'u' + CUTC, JSON.stringify({ kept, minted }));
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

console.log(failed ? `\n${failed} FAILED` : '\nagentd adoption text pins passed');

process.exit(failed ? 1 : 0);
