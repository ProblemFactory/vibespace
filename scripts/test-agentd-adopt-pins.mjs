#!/usr/bin/env node
// THE DEVICE AGENT'S ADOPTION — THE SOURCE-TEXT LEG (fast, text only — lane lg-text-legs-3, B-94d3 part three). MOVED VERBATIM
// from the heavy scripts/test-agentd-adopt.mjs, whose real daemons stay there: the legacy fallback recognises claude / codex
// cmdlines. It reads the file it pins BY NAME, so ci.mjs's affected rule selects this suite on a change of it.
// Run: node scripts/test-agentd-adopt-pins.mjs
import './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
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
    const alive = bodyOf(ag, '  _childAlive(m) {'), proven = bodyOf(ag, '  _childProven(m) {'), kill = bodyOf(ag, '  kill(sid) {');
    return {
      spawn: /const born = PI\.birthOf\(child\.pid\);\n\s*fs\.writeFileSync\(P2\.meta, JSON\.stringify\(\{ childPid: child\.pid, startedAt: Date\.now\(\), cmd: \[cmd, \.\.\.\(args \|\| \[\]\)\], startTime: born\.token, \.\.\.\(born\.unread \? \{ birth: 'unread' \} : \{\}\) \}\)\);/.test(ag),   // U1: the birth by the one road, an unread one said
      proven: proven.includes('const birth = PI.birthToken(m.childPid);') && proven.includes('return birth === m.startTime;'),
      poll: alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") > 0 && alive.indexOf("if (String(m.startTime || '')[0] === 'w') return true;") < alive.indexOf('pidStartTime(') && !alive.includes('birthToken'),
      answer: kill.includes("if (!m) return { ok: false, why: 'no-session' };") && kill.includes("out = { ok: false, why: !m.startTime ? 'unprovable' : b ? 'recycled' : 'unread', pid: m.childPid };") && /\n    return out;$/.test(kill),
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

console.log(failed ? `\n${failed} FAILED` : '\nagentd adoption text pins passed');

process.exit(failed ? 1 : 0);
