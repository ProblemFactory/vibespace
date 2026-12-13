#!/usr/bin/env node
// THE MOVE, PROVED BY THE PRODUCT's OWN RESUME (row B-4373 step two, slice 1a — 主开发 r10995 (c), r10996, r11011): the scene of the
// r10996 walk (record 2026-12-10, a6e6e7016-20261210023638-box: a hand cure + a restart lands the Resume on the new account) with the
// PRODUCT's press (POST /api/accounts/conversation-move) in the place of the hand's edits — and the OLD folder's index LEFT AS IT IS.
// A real hub (the release's hub-boot) on a plain copy of this tree with its own data folder; STAND-INS ONLY: the agy is a stand-in
// (ANTIGRAVITY_CMD, VS_NO_REAL_CLI=1) that answers «conversation "<id>" not found» and exits 1 unless conversations/<id>.db stands under
// ITS home, and writes that home down; the accounts S (old) and T (new) are named Antigravity accounts of the release's AccountManager.
//   SCENE: A (a row in S's index, with ONE SUB-AGENT A1 — its own two items, its index row naming A), B (in NO index), C (a control);
//          each resumed once on S and ended by a person's Terminate (the hub's own kept records name S).
//   ① THE PRESS: A and B moved to T by the route (a person's cookie door) — «Now on …»; A1 carried with A; S's index still lists A;
//      the kept records of A and B name T (they FOLLOWED, their own writer); a conversation ANSWERING (C live, a turn open) is refused
//      «answering» before anything is ended, and stays live (r11718 U2: an IDLE live one is moved — ⑦).
//   ② THE RESUME: A and B stating NO account start on T (the stand-in finds them there); stating S is refused NAMING T; stating T
//      starts on T. The list shows A and B ONCE each, on T, though S's index still lists A; C stays on S.
//   ③ A RESTART (the kept records loaded again): the list and the no-account Resume of A and B, again on T.
//   ⑥ r11718 U1: a person's Terminate of a conversation whose CLI ignores SIGTERM and its input's end ends BOTH the CLI and its wrapper
//      within the bound (the wrapper waits for its CLI and kills it at its own bound; the hub's end waits the harness's stated bound).
//   ⑤ THE SECOND MOVE (r11246): A pressed back to S moves whole with A1 though T holds no index (the stand-in writes none — it does
//      not model the vendor's indexing): the set A's landing recorded carries A1; A resumes on S. ④ THE START's RECOVERY follows.
//   ⑦ r11718 U2: THE PRESS ON AN IDLE LIVE CONVERSATION end to end (E live on S, idle): «Now on …» with T named for the page's tail; its CLI
//      and wrapper gone, the kept side file removed by the judge, E whole under T; the resume on T finds it. (① C, ANSWERING: «answering».)
// RED CONTROL (the record not asked — tonight's road): a second copy whose seam never asks the holder record (routes/sessions holderOf
// answers nothing): after the same press, A's Resume stating no account starts on S and the stand-in says «not found», and the list shows
// A on S (the old folder's index row wins).
// Heavy: a real hub, dtach, the real wrappers. Run: node scripts/test-agy-move-resume.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { freePort, vncEnv, ownerPageHeaders } from './scratch.mjs';   // §113: the scratch import first, after node's own
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const WebSocket = require('ws');
const { ok, report } = checker();
const DTACH = ['/usr/bin/dtach', '/usr/local/bin/dtach', '/bin/dtach'].find((p) => fs.existsSync(p));
if (!DTACH) { console.log('SKIP — no dtach on this machine'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 150) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 >= ms) return null; await sleep(step); } };
const VNC_ENV = await vncEnv();
const ROOT = mintRoot('agy-move-resume');
const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const alive = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return st.slice(st.lastIndexOf(')') + 2)[0] !== 'Z'; } catch { return false; } };
const storeOf = (root) => path.join(root, '.gemini', 'antigravity-cli');
const itemsOf = (root, id) => ({ db: path.join(storeOf(root), 'conversations', id + '.db'), brain: path.join(storeOf(root), 'brain', id) });
const whole = (root, id) => fs.existsSync(itemsOf(root, id).db) && fs.existsSync(itemsOf(root, id).brain);
const none = (root, id) => !fs.existsSync(itemsOf(root, id).db) && !fs.existsSync(itemsOf(root, id).brain);

async function scenario(tag, edit = null) {
  const R = path.join(ROOT, tag), WT = path.join(R, 't'), HOME = path.join(R, 'home'), BIN = path.join(R, 'bin'), WORK = path.join(R, 'work');
  for (const d of [path.join(WT, 'data'), BIN, WORK, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(HOME, x))]) fs.mkdirSync(d, { recursive: true });
  for (const f of ['src', 'public', 'server.js', 'package.json']) execFileSync('cp', ['-r', path.join(REPO, f), path.join(WT, f)]);
  execFileSync('cp', ['-r', path.join(REPO, 'data', 'bin'), path.join(WT, 'data', 'bin')]);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(WT, 'node_modules'));
  if (edit) {
    const f = path.join(WT, edit.file), src = fs.readFileSync(f, 'utf8');
    ok(src.split(edit.from).length === 2, `RED CONTROL's anchor stands once in ${edit.file}`, edit.from.slice(0, 120));
    fs.writeFileSync(f, src.replace(edit.from, edit.to));
  }
  const DATA = path.join(WT, 'data'), META = path.join(DATA, 'session-meta');
  // the stand-in agy
  const REC = path.join(R, 'stand-in-starts.jsonl'), STUB = path.join(BIN, 'agy');
  const IGNORE = path.join(R, 'stand-in-ignores-term');   // r11718 U1: present at a stand-in's start ⇒ it ignores its input's end, SIGTERM and SIGHUP (only SIGKILL ends it)
  fs.writeFileSync(STUB, `#!${process.execPath}
'use strict';
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2);
if (a.includes('--version')) { process.stdout.write('1.4.3\\n'); process.exit(0); }
const i = a.indexOf('--conversation'); const id = i >= 0 ? a[i + 1] : null;
if (!id) process.exit(0);
const found = (() => { try { return fs.statSync(path.join(process.env.HOME || '/nonexistent', '.gemini', 'antigravity-cli', 'conversations', id + '.db')).isFile(); } catch { return false; } })();
fs.appendFileSync(${JSON.stringify(REC)}, JSON.stringify({ pid: process.pid, home: process.env.HOME || null, id, found }) + '\\n');
if (!found) { process.stderr.write('conversation "' + id + '" not found\\n'); process.exit(1); }
const stubborn = fs.existsSync(${JSON.stringify(IGNORE)});
process.stdin.on('data', () => {}); process.stdin.on('end', () => { if (!stubborn) process.exit(0); }); process.stdin.on('error', () => {});
process.on('SIGTERM', () => { if (!stubborn) process.exit(0); }); process.on('SIGHUP', () => { if (!stubborn) process.exit(0); });
setInterval(() => {}, 60000);
`, { mode: 0o755 });
  const starts = () => { try { return fs.readFileSync(REC, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  // the two named accounts, by the release's own AccountManager on the hub's data folder
  const prev = process.env.HOME; process.env.HOME = HOME;
  const am = new AccountManager({ dataDir: DATA });
  const mk = (name) => { const x = am.createHomeSubscription('antigravity', { name }); fs.mkdirSync(path.dirname(path.join(x.dir, H8.TOKEN_REL)), { recursive: true }); fs.writeFileSync(path.join(x.dir, H8.TOKEN_REL), 'STAND-IN-LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(x.id); return { id: x.id, dir: x.dir, name }; };
  const S = mk('Move S (old)'), T = mk('Move T (new)');
  process.env.HOME = prev;
  await until(() => { try { const ids = JSON.parse(fs.readFileSync(path.join(DATA, 'accounts.json'), 'utf8')).accounts.map((x) => x.id); return ids.includes(S.id) && ids.includes(T.id); } catch { return false; } }, 15000);   // the file holds both (no wait on a sleep)
  for (const x of [S, T]) for (const d of ['conversations', 'brain']) fs.mkdirSync(path.join(storeOf(x.dir), d), { recursive: true });
  const homeOf = (h) => { const r = (p) => { try { return fs.realpathSync(p); } catch { return p; } }; return r(h) === r(S.dir) ? 'S' : r(h) === r(T.dir) ? 'T' : 'other'; };
  // the conversations: A (indexed, one sub-agent A1), B (no index), C (control)
  const C = { A: 'a0e1a000-0000-4000-8000-00000000000a', A1: 'a1e1a100-0000-4000-8000-0000000000a1', B: 'b0e1b000-0000-4000-8000-00000000000b', C: 'c0e1c000-0000-4000-8000-00000000000c', D: 'd0e1d000-0000-4000-8000-00000000000d', E: 'e0e1e000-0000-4000-8000-00000000000e' };   // E: r11718 U2's live press (⑦)
  const cwdOf = (k) => { const d = path.join(WORK, k); fs.mkdirSync(d, { recursive: true }); return d; };
  for (const [k, id] of Object.entries(C)) {
    const it = itemsOf(S.dir, id);
    const db = new DatabaseSync(it.db); db.exec('CREATE TABLE stand_in (k TEXT)'); db.close();
    fs.mkdirSync(path.join(it.brain, '.system_generated', 'logs'), { recursive: true });
    if (k === 'A') { fs.mkdirSync(path.join(it.brain, '.system_generated', 'subagents'), { recursive: true }); fs.writeFileSync(path.join(it.brain, '.system_generated', 'subagents', C.A1 + '.json'), JSON.stringify({ conversationId: C.A1 })); }
  }
  const INDEX_S = path.join(storeOf(S.dir), 'conversation_summaries.db');
  { const db = new DatabaseSync(INDEX_S);
    db.exec("CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))");
    const ins = db.prepare('INSERT INTO conversation_summaries (conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?)');
    ins.run(C.A, 'Move A', '2026-12-10 01:00:00.000000000+00:00', JSON.stringify(['file://' + cwdOf('A')]), '', 0, '2026-12-10 01:00:00.000000000+00:00');
    ins.run(C.A1, 'Move A1 (sub)', '2026-12-10 01:00:01.000000000+00:00', '[]', C.A, 1, '2026-12-10 01:00:01.000000000+00:00');
    ins.run(C.C, 'Move C', '2026-12-10 00:00:00.000000000+00:00', JSON.stringify(['file://' + cwdOf('C')]), '', 0, '2026-12-10 00:00:00.000000000+00:00');
    db.close(); }
  const indexed = () => { const db = new DatabaseSync(INDEX_S, { readOnly: true }); const r = db.prepare('SELECT conversation_id FROM conversation_summaries').all().map((x) => x.conversation_id); db.close(); return r; };
  const keptOf = (id) => { let names = []; try { names = fs.readdirSync(META); } catch { } return names.filter((f) => f.endsWith('.json.stopped')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(META, f), 'utf8')); } catch { return null; } }).filter((m) => m && m.backendSessionId === id); };

  let hubN = 0;
  async function boot() {
    hubN++;
    const port = await freePort(), tmp = path.join(R, `tmp-${hubN}`); fs.mkdirSync(tmp, { recursive: true });
    const env = { ...strippedEnv(), ...VNC_ENV, HOME, TMPDIR: tmp, ANTIGRAVITY_CMD: STUB, VS_NO_REAL_CLI: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_AGENTD_ROOT: path.join(R, 'agentd'), VIBESPACE_NODE_MODULES: path.join(REPO, 'node_modules') };
    delete env.CLAUDE_CODE_CHILD_SESSION; delete env.CLAUDECODE;
    const hub = startHub({ root: ROOT, tree: WT, port, env, log: `${tag}-hub-${hubN}` });
    if (!(await hub.waitForLog(/Ready\./, 120000)) || !(await hub.ready({ ms: 60000 }))) throw new Error(`[${tag}] hub start ${hubN} not ready\n${hub.log().slice(-3000)}`);
    const base = `http://127.0.0.1:${port}`, msgs = [];
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: ownerPageHeaders(base) });
    ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
    await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
    return { hub, base, ws, msgs };
  }
  async function halt(h) { try { h.ws.close(); } catch { } h.hub.stop(); await until(() => { try { process.kill(h.hub.pid, 0); return false; } catch { return true; } }, 15000); }
  async function list(h) {
    let body = null; try { body = await (await fetch(`${h.base}/api/sessions?rebuild=1`, { signal: AbortSignal.timeout(60000) })).json(); } catch { return null; }
    const rows = (body && Array.isArray(body.sessions) ? body.sessions : []).filter((r) => r && r.backend === 'antigravity');
    const of = (id) => rows.filter((r) => (r.backendSessionId || r.sessionId) === id).map((r) => `${r.status}:${r.accountId === S.id ? 'S' : r.accountId === T.id ? 'T' : r.accountId}`);
    return { A: of(C.A), B: of(C.B), C: of(C.C) };
  }
  let reqN = 0;
  /** one Resume through the hub's real door; a live one is left live when `keep`, else ended by a person's Terminate → the answer */
  async function resume(h, id, acct, { keep = false } = {}) {
    await list(h);   // the page's list, fresh, before its press
    const reqId = `${tag}-${++reqN}`, n0 = starts().length;
    h.ws.send(JSON.stringify({ type: 'create', backend: 'antigravity', mode: 'chat', cwd: cwdOf(Object.keys(C).find((k) => C[k] === id)), name: 'Move ' + id.slice(0, 4), resume: true, resumeId: id, backendSessionId: id, cols: 100, rows: 30, reqId, ...(acct ? { accountId: acct.id } : {}) }));
    const first = await until(() => h.msgs.find((m) => m.reqId === reqId && (m.type === 'created' || m.type === 'error')), 30000);
    if (!first) return { answer: 'none' };
    if (first.type === 'error') return { refused: first.code, message: first.message, named: first.accountId === T.id ? 'T' : first.accountId === S.id ? 'S' : first.accountId };
    const st = await until(() => starts().slice(n0).find((x) => x.id === id), 30000);
    if (!st) return { created: first.sessionId, standIn: null };
    const out = { sid: first.sessionId, home: homeOf(st.home), found: st.found, pid: st.pid };
    const liveIds = () => { const m = h.msgs.filter((x) => x.type === 'active-sessions').pop(); return m && Array.isArray(m.sessions) ? m.sessions.map((x) => x.id) : null; };
    if (!st.found) { await until(() => !alive(st.pid), 10000); await until(() => { const l = liveIds(); return !!l && !l.includes(first.sessionId); }, 15000); return out; }
    // its side file names the CLI's birth (the next press reads it) — a wait on that effect, never a sleep
    await until(() => { try { const m = JSON.parse(fs.readFileSync(path.join(DATA, 'session-buffers', first.sessionId + '.json'), 'utf8')); return m.childPid === st.pid && !!m.childStart; } catch { return false; } }, 10000);
    if (keep) return out;
    const t0 = Date.now();
    h.ws.send(JSON.stringify({ type: 'kill', sessionId: first.sessionId }));
    await until(() => !alive(st.pid), 20000);
    await until(() => keptOf(id).some((m) => Number(m.stoppedAt) >= t0 - 5), 15000);
    return out;
  }
  async function press(h, id, to) {
    try { const r = await fetch(`${h.base}/api/accounts/conversation-move`, { method: 'POST', headers: { ...ownerPageHeaders(h.base), 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: 'antigravity', id, to: to.id }), signal: AbortSignal.timeout(60000) }); return { status: r.status, ...(await r.json()) }; }
    catch (e) { return { error: e.message }; }
  }
  return { S, T, C, boot, halt, list, resume, press, starts, indexed, keptOf, DATA, itemsOf, IGNORE };
}

console.log('THE FIXED TREE');
{
  const W = await scenario('fixed');
  const { S, T, C } = W;
  let h = await W.boot();
  for (const id of [C.A, C.B, C.C]) await W.resume(h, id, S);   // the hub's own kept records name S
  ok([C.A, C.B, C.C].every((id) => W.keptOf(id).length === 1 && W.keptOf(id)[0].accountId === S.id), 'the scene: one kept record each, naming S', [C.A, C.B, C.C].map((id) => W.keptOf(id).map((m) => m.accountId)));
  console.log('① THE PRESS');
  const pa = await W.press(h, C.A, T);
  ok(pa.status === 200 && pa.ok === true && pa.said === `Now on ${T.name}.`, 'A: the route answers «Now on Move T (new).»', pa);
  const pb = await W.press(h, C.B, T);
  ok(pb.status === 200 && pb.ok === true, 'B (in no index): moved too', pb);
  ok(whole(T.dir, C.A) && whole(T.dir, C.A1) && whole(T.dir, C.B) && none(S.dir, C.A) && none(S.dir, C.A1) && none(S.dir, C.B), 'A with its sub-agent A1, and B, stand whole under T, nothing of them under S', { A: whole(T.dir, C.A), A1: whole(T.dir, C.A1), B: whole(T.dir, C.B) });
  ok(W.indexed().includes(C.A) && W.indexed().includes(C.A1), 'S\'s index still lists A and A1 (the vendor\'s index is never written)', W.indexed());
  ok([C.A, C.B].every((id) => W.keptOf(id).length === 1 && W.keptOf(id)[0].accountId === T.id), 'the kept records of A and B name T: they FOLLOWED the move', [C.A, C.B].map((id) => W.keptOf(id).map((m) => m.accountId)));
  const live = await W.resume(h, C.C, null, { keep: true });
  ok(live.home === 'S' && live.found === true, 'C resumed and left live (on S)', live);
  // r11718 U2: an IDLE live conversation is moved now (⑦); one ANSWERING is refused before anything is ended — C is given a turn the
  // stand-in never ends (its wrapper's side file says the turn runs: the effect waited on, never a sleep)
  h.ws.send(JSON.stringify({ type: 'chat-input', sessionId: live.sid, text: 'a turn the stand-in never ends', msgId: 'm-c-turn' }));
  const turning = await until(() => { try { return JSON.parse(fs.readFileSync(path.join(W.DATA, 'session-buffers', live.sid + '.json'), 'utf8')).streaming === true; } catch { return false; } }, 15000);
  const pc = await W.press(h, C.C, T);
  ok(!!turning && pc.status === 409 && pc.ok === false && pc.code === 'answering', 'a conversation ANSWERING now: refused «answering» before anything is ended (r11718 U2; RED at 19e75d0bd: «running» for any live one)', { turning, pc });
  ok(alive(live.pid) && whole(S.dir, C.C) && none(T.dir, C.C), 'C stays live and stays on S', { alive: alive(live.pid) });
  h.ws.send(JSON.stringify({ type: 'kill', sessionId: live.sid })); await until(() => !alive(live.pid), 20000);
  console.log('② THE RESUME');
  for (const [k, id] of [['A', C.A], ['B', C.B]]) {
    const n = await W.resume(h, id, null);
    ok(n.home === 'T' && n.found === true, `${k} stating NO account starts on T and finds it there`, n);
    const s = await W.resume(h, id, S);
    ok(s.refused === 'resume-account-bound' && s.named === 'T' && String(s.message).includes(T.name), `${k} stating S is refused NAMING T`, s);
    const t = await W.resume(h, id, T);
    ok(t.home === 'T' && t.found === true, `${k} stating T starts on T`, t);
  }
  const l = await W.list(h);
  ok(!!l && l.A.length === 1 && l.A[0] === 'stopped:T' && l.B.length === 1 && l.B[0] === 'stopped:T' && l.C.length === 1 && l.C[0] === 'stopped:S', 'the list: A once on T (though S\'s index lists it), B once on T, C on S', l);
  await W.halt(h);
  console.log('③ A RESTART');
  h = await W.boot();
  const l2 = await W.list(h);
  ok(!!l2 && JSON.stringify(l2.A) === '["stopped:T"]' && JSON.stringify(l2.B) === '["stopped:T"]', 'after a restart the list again shows A and B once, on T', l2);
  for (const [k, id] of [['A', C.A], ['B', C.B]]) { const n = await W.resume(h, id, null); ok(n.home === 'T' && n.found === true, `after a restart ${k} stating no account starts on T`, n); }
  let holders = null; try { holders = JSON.parse(fs.readFileSync(path.join(W.DATA, 'conversation-holders.json'), 'utf8')); } catch { holders = null; }
  ok(!!holders && [C.A, C.B].every((id) => holders.rows[`antigravity:${id}`] && holders.rows[`antigravity:${id}`].state === 'held' && holders.rows[`antigravity:${id}`].holder === T.id), 'the holder record on disk: A and B held on T', holders);
  console.log('⑤ THE SECOND MOVE (r11246): A back to S with A1 — T holds no index at all (the stand-in, like a CLI that never reached A1 there, writes none)');
  ok(!!holders && JSON.stringify(holders.rows[`antigravity:${C.A}`].set) === JSON.stringify([C.A1]), 'A\'s row records the sub-agent its landing carried (r11244 A)', holders && holders.rows[`antigravity:${C.A}`]);
  const back = await W.press(h, C.A, S);
  ok(back.status === 200 && back.ok === true && whole(S.dir, C.A) && whole(S.dir, C.A1) && none(T.dir, C.A) && none(T.dir, C.A1), 'the press moves A back to S WHOLE, A1 with it, by the set its landing recorded (RED at 42b8cf504: refused — T\'s index cannot tell its sub-agents)', { back, S: [whole(S.dir, C.A), whole(S.dir, C.A1)], T: [none(T.dir, C.A), none(T.dir, C.A1)] });
  const nb = await W.resume(h, C.A, null);
  ok(nb.home === 'S' && nb.found === true, 'A stating no account starts on S again, and finds it there', nb);
  await W.halt(h);
  console.log('④ THE START\'s RECOVERY (r11128): a planted «moving» row, its move cut after the first rename, settles at the start');
  fs.renameSync(W.itemsOf(S.dir, C.D).brain, W.itemsOf(T.dir, C.D).brain);   // the cut: D's brain over, its database not yet
  { const f = path.join(W.DATA, 'conversation-holders.json'); const doc = JSON.parse(fs.readFileSync(f, 'utf8'));
    doc.rows[`antigravity:${C.D}`] = { holder: S.id, from: S.id, to: T.id, state: 'moving', wrapper: null, cli: null, at: Date.now(), landedAt: null, said: 'planted by the suite: a move cut after its first rename' };
    fs.writeFileSync(f, JSON.stringify(doc)); }
  h = await W.boot();
  const settled = await until(() => { try { const r = JSON.parse(fs.readFileSync(path.join(W.DATA, 'conversation-holders.json'), 'utf8')).rows[`antigravity:${C.D}`]; return r && r.state === 'held' ? r : null; } catch { return null; } }, 60000);
  ok(!!settled && settled.holder === T.id && whole(T.dir, C.D) && none(S.dir, C.D), 'the start\'s recovery ran FINISH forward: D held on T, whole under T, nothing under S', { settled, T: whole(T.dir, C.D), S: none(S.dir, C.D) });
  const nd = await W.resume(h, C.D, null);
  ok(nd.home === 'T' && nd.found === true, 'D stating no account starts on T after the recovery', nd);
  console.log('⑥ r11718 U1 (the memo\'s unit 6): a person\'s Terminate of a conversation whose CLI IGNORES the polite signal ends BOTH, within the bound');
  fs.writeFileSync(W.IGNORE, '1');
  const stubborn = await W.resume(h, C.C, null, { keep: true });
  fs.rmSync(W.IGNORE, { force: true });
  let wpid = null; try { wpid = JSON.parse(fs.readFileSync(path.join(W.DATA, 'session-buffers', stubborn.sid + '.json'), 'utf8')).pid; } catch { wpid = null; }
  const t0 = Date.now();
  h.ws.send(JSON.stringify({ type: 'kill', sessionId: stubborn.sid }));
  const bothGone = await until(() => !alive(stubborn.pid) && !(wpid > 0 && alive(wpid)), 15000, 100);
  const ms = Date.now() - t0;
  ok(stubborn.found === true && stubborn.pid > 0 && wpid > 0 && !!bothGone && ms <= 11000,
    '⑥ the CLI that ignores SIGTERM and its input\'s end, and its wrapper, are BOTH gone within the bound after a person\'s Terminate — no program left (RED at 966ab8050: the hub ends the wrapper at 2 s, the wrapper had already left its CLI, and the CLI outlives the end)',
    { cli: stubborn.pid, wrapper: wpid, ms, cliAlive: stubborn.pid > 0 && alive(stubborn.pid), wrapperAlive: wpid > 0 && alive(wpid) });
  console.log('⑦ r11718 U2: THE PRESS ON AN IDLE LIVE CONVERSATION, end to end — the person\'s own end with its files kept, both programs proven gone, moved, and the resume a page\'s tail sends lands on T');
  const le = await W.resume(h, C.E, S, { keep: true });
  const sideE = path.join(W.DATA, 'session-buffers', le.sid + '.json');
  let ewpid = null; try { ewpid = JSON.parse(fs.readFileSync(sideE, 'utf8')).pid; } catch { ewpid = null; }
  const pe = await W.press(h, C.E, T);
  ok(le.found === true && le.home === 'S' && pe.status === 200 && pe.ok === true && pe.live === true && pe.restartOn === T.id && pe.said === `Now on ${T.name}.`,
    '⑦ an IDLE live conversation on S: the press answers «Now on Move T (new).» and names T for the page\'s own tail (RED at 19e75d0bd: «running», nothing moved)', pe);
  ok(le.pid > 0 && !alive(le.pid) && ewpid > 0 && !alive(ewpid) && !fs.existsSync(sideE) && whole(T.dir, C.E) && none(S.dir, C.E),
    '⑦ its CLI and its wrapper both gone, the kept side file removed by the judge, E whole under T and nothing of it under S', { cli: le.pid > 0 && alive(le.pid), wrapper: ewpid > 0 && alive(ewpid), side: fs.existsSync(sideE), T: whole(T.dir, C.E), S: none(S.dir, C.E) });
  const ne = await W.resume(h, C.E, T);
  ok(ne.home === 'T' && ne.found === true, '⑦ the page\'s tail (a resume on the answer\'s account, nothing sent) starts it on T and finds it there', ne);
  await W.halt(h);
}

console.log('RED CONTROL: the seam never asks the holder record (tonight\'s road)');
{
  const W = await scenario('control', { file: 'src/routes/sessions.js', from: 'function holderOf(backend, id) {\n', to: 'function holderOf(backend, id) {\n  return null;   // RED CONTROL: the record not asked\n' });
  const { S, T, C } = W;
  const h = await W.boot();
  await W.resume(h, C.A, S);
  const pa = await W.press(h, C.A, T);
  ok(pa.ok === true && whole(T.dir, C.A), 'control: the press moves A\'s files to T', pa);
  const n = await W.resume(h, C.A, null);
  ok(n.home === 'S' && n.found === false, 'control: A stating no account starts on S and the stand-in says «not found» — the defect, reproduced', n);
  const l = await W.list(h);
  ok(!!l && l.A.length === 1 && l.A[0] === 'stopped:S', 'control: the list shows A on S (the old folder\'s index row wins)', l);
  await W.halt(h);
}

report();
