#!/usr/bin/env node
// ROW B-43ba ROAD (i) — THE HELLO OVER THE REAL MUX: test-device-unit-cure's legs that run a DeviceManager against fake agents over
// the real Mux, MOVED WORD FOR WORD into a file of their own (主开发 r10774: that suite's QUIET alone reading at dfffa6fc6 was
// 9272 / 9283 ms, past the 8 s line; every leg unchanged, each row stated from its own QUIET reading). Legs:
//   ④b THE HELLO END TO END (r10402 (C) R5, R6; r10430; r10606; r10774): the read IN FRONT of the ok, the update in the release's
//      place; a hold counts no try; the asked road (one card carrying cure, the read after its Allow; denied: nothing run; a machine
//      not read: no flag); after any wait a continuation acts only on a handshake still open (the line dies during the read or the
//      cure's second line: nothing of that handshake acts), and the agent's own refusal is taken by its name; each scene that says
//      nothing followed names its event, with its red.
//   ④c L5 (r10606): a restore and a create DURING the window on the stream road, the read and the cure each answered at its bound
//      (scaled), both back, none shown stopped, the window printed; its reds (a hold that never opens the link; a conversation ended
//      right after it opened).
// The helpers are the ones these legs use, copied from test-device-unit-cure.mjs as they stand there (answer and its constants).
// Run: node scripts/test-device-unit-cure-mux.mjs
import './scratch.mjs';
import fs from 'node:fs';
import net from 'node:net';
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker, gateOf } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const UC = require('../src/device-unit-cure.js');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const tmp = scratch('unit-cure-mux'); fs.mkdirSync(tmp, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 25) { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }

const ROOT = '/home/u/.vibespace/agentd', KEY = 'agentd', UNIT = UC.unitOf(KEY), FPATH = `/home/u/.config/systemd/user/${UNIT}`, NODE = '/home/u/.vibespace/node/bin/node';
const vars = { key: KEY, root: ROOT, node: NODE };
const FORM_B = UC.render(UC.ACCEPTED_FORMS[1].text, vars);
function answer({ root = ROOT, key = KEY, cg = `0::/user.slice/user-1000.slice/user@1000.service/app.slice/${UNIT}`, kill = 'control-group', fragment = FPATH, file = FORM_B, link = false, noRoot = false, silent = null, noManager = false } = {}) {
  if (noRoot) return 'VS-CURE NO-ROOT\n';
  const L = [`VS-CURE ROOT ${root}`, `VS-CURE KEY ${key}`, `VS-CURE PATH ${FPATH}`];
  if (cg) L.push(`VS-CURE CG ${cg}`);
  if (noManager) L.push('VS-CURE NO-MANAGER');
  if (silent !== null) L.push(`VS-CURE SHOW-FAILED ${silent}`);
  else L.push(`VS-CURE SHOW KillMode=${kill}`, 'VS-CURE SHOW Restart=always', `VS-CURE SHOW FragmentPath=${fragment}`, 'VS-CURE SHOW DropInPaths=');
  if (link) L.push('VS-CURE LINK');
  else if (file === null) L.push('VS-CURE NO-FILE');
  else return L.join('\n') + '\nVS-CURE FILE-BEGIN\n' + file + 'VS-CURE-FILE-END\n';
  return L.join('\n') + '\n';
}

// ── ④b THE HELLO, END TO END over the real Mux: a fake agent that says its platform and version, answers run-cmd as scripted ──
console.log('④b the hello end to end (the real Mux): the read IN FRONT of the ok, the update in the release\'s place');
{
  const { DeviceManager } = require('../src/agentd/client.js');
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
  const SIG = require('../src/agentd-signature.js');
  const sb = path.join(tmp, 'signed-bundle.js'); fs.writeFileSync(sb, 'module.exports = { VERSION: "9.9.9" };\n');
  { const k = SIG.generateKeyPair({ crypto }); fs.writeFileSync(path.join(tmp, 'signed-bundle.manifest.json'), JSON.stringify(SIG.sign(k.privateKeyPem, fs.readFileSync(sb), '9.9.9', { crypto }))); }   // a throwaway release key: the push is this hub's to make
  let n = 0;
  const QUIET_LOOK_MS = 200;   // r10774: the look after a named event after which nothing can follow (its reds below are caught inside it)
  const e2e = async ({ platform = 'linux', from = '2.369.100', answers = [], actGate = null, settleMs = 1500, dm: extra = {}, DM = DeviceManager, quiet = null } = {}) => {
    const ops = [], acts = [], facts = [], runs = [];
    const srv = net.createServer((sock) => {
      const mux = new Mux(sock, {
        onControl: (m) => {
          ops.push(m.op);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: from, capabilities: [], platform });
          if (m.op === 'run-cmd') { runs.push(m); const a = answers.shift(); mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout: a == null ? '' : a, stderr: '', timedOut: false }); }
          if (m.op === 'upgrade') mux.control({ op: 'upgrade-failed', code: 'test', error: 'not here' });
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const s = await new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => res(c)); c.on('error', rej); });
    const dm = new DM({ dataDir: path.join(tmp, `e2e-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, onAct: (l) => acts.push(l), onUnitCure: (f) => facts.push(f), machine: 'box1', ...(actGate ? { actGate } : {}), ...extra });
    let connected = null;
    // 主开发 r10774: EVERY WAIT ENDS ON ITS OWN EVENT, under the bound it has today — the connect's own end, or the push SEEN by the fake
    // agent (a push the fake refuses fails the hello and the manager's loop then retries a dead stream: its 2500 ms was all wait)
    await Promise.race([dm.connect().then(() => { connected = true; }, () => { connected = false; }), until(() => ops.includes('upgrade'), 2500)]);
    // A SCENE THAT SAYS «NOTHING FOLLOWED» names (`quiet`) the event after which nothing can follow by the product's own road, waits for
    // it (or a push) under the settle it had, then looks QUIET_LOOK_MS more; its RED (a copy whose push does follow) is caught there
    if (quiet) { await until(() => ops.includes('upgrade') || quiet(ops), settleMs); await until(() => ops.includes('upgrade'), QUIET_LOOK_MS); }
    else await until(() => ops.includes('upgrade'), settleMs);
    try { dm.stop(); } catch { } try { s.destroy(); } catch { } srv.close();
    return { ops, acts, facts, runs, connected };
  };
  const curedBack = 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=process\nVS-CURE SHOW Restart=always\n';   // r10969 C1: the read-back's cured asks Restart=always
  const a = await e2e({ answers: ['VS-CURE NO-ROOT\n'] });
  ok(a.ops.join() === 'hello,run-cmd,upgrade' && a.facts[0].state === 'fine' && a.acts.some((l) => l.op === 'run-cmd' && l.by === 'system:unit-cure' && l.ok === true), 'a Linux agent: the read through its run-cmd IN FRONT of the ok (one act line, system:unit-cure), then the push in the release\'s place — before any ok', { ops: a.ops, facts: a.facts });
  ok(a.connected !== true, '…and no link opens on that line: the fake agent refuses the bundle, and the push\'s own refusal branch ends the hello, as ever');
  const c = await e2e({ answers: [answer({ cg: `0::/user.slice/user@1000.service/app.slice/${UNIT}` }), curedBack] });
  ok(c.ops.join() === 'hello,run-cmd,run-cmd,upgrade' && c.facts[0].state === 'cured' && c.runs.length === 2 && gateOf(String(c.runs[1].args[1]).includes("\nU='vibespace-device-agentd.service'")), 'inside its unit, a released form: read, CURED, read back — all before the ok — then the push', { ops: c.ops, facts: c.facts });
  // «nothing followed»: the event is the hello's ok — a hold opens the link (client.js _tryOnce: `if (v.act === 'hold') openLink()`), and
  // on the hello road pushNow is never called after openLink
  const okSent = (o) => o.includes('ok');
  const h = await e2e({ answers: [answer({ file: 'a person\'s own text\nExecStart=x\n' })], quiet: okSent });
  ok(h.ops.join() === 'hello,run-cmd,ok' && h.connected === true && h.facts[0].state === 'held' && h.facts[0].why === 'text', 'a person\'s edit: read, NO push — the link opens on the agent as it is (the ok after the read), the update waits', { ops: h.ops, facts: h.facts });
  const d = await e2e({ platform: 'darwin' });
  ok(d.ops.join() === 'hello,upgrade' && d.facts.length === 0, 'a macOS agent: the push before the ok, as before — nothing read', d.ops);
  const o = await e2e({ from: '2.150.0' });
  ok(o.ops.join() === 'hello,upgrade' && o.facts.length === 0, 'a Linux agent older than the installer\'s first unit: never read, the push as before (r10421 (4))', o.ops);
  const nmE = await e2e({ answers: [answer({ cg: null, noManager: true, silent: 'sh: 1: systemctl: not found', file: null })] });
  ok(nmE.ops.join() === 'hello,run-cmd,upgrade' && nmE.facts[0].state === 'fine' && nmE.facts[0].why === 'no-manager', 'THE MUST end to end (r10606): a Linux agent on a machine with no service manager and no group line — read once, the update PUSHED in the release\'s place', { ops: nmE.ops, facts: nmE.facts });
  // A HOLD COUNTS NO TRY (r10606): four held hellos in a row on one machine's ledger — each read, none pushed, no try, never «giving up»
  const LG = new Map(), ledger = { get: (k) => LG.get(k), set: (k, v) => LG.set(k, v) }, stuck = [], held4 = [];
  for (let i = 0; i < 4; i++) held4.push(await e2e({ answers: [answer({ file: 'a person\'s own text\nExecStart=x\n' })], quiet: okSent, dm: { upgradeLedger: ledger, onUpgradeStuck: (...a) => stuck.push(a) } }));
  ok(held4.every((x) => x.ops.join() === 'hello,run-cmd,ok' && x.facts[0].state === 'held') && [...LG.values()].every((v) => !v.tries) && stuck.length === 0, 'A HOLD COUNTS NO TRY: four held hellos in a row — each read, none pushed, no try on the ledger, never «giving up» (the fourth is read as the first)', { ops: held4.map((x) => x.ops.join()), ledger: [...LG.entries()], stuck });
  // THE ASKED UPDATE (r10421 (2)): ONE consent — the update's own card first (its request carries `cure`), and its Allow covers the read
  const asked = [];
  const answered = [];   // r10774: the gate's answer — on a denial client.js _askUpgrade returns before any send: nothing can follow it
  const askGate = (answer2) => ({ verdict: () => ({ verdict: 'ask' }), check: async (req) => { asked.push(req); await sleep(50); answered.push(req); return answer2; } });
  const k1 = await e2e({ answers: ['VS-CURE NO-ROOT\n'], actGate: askGate({ ok: true, ask: 'allowed', answeredBy: 'human:0123456789ab' }) });
  const readLine = k1.acts.find((l) => l.op === 'run-cmd');
  ok(k1.ops.join() === 'hello,ok,run-cmd,upgrade' && asked.length === 1 && asked[0].op === 'upgrade' && asked[0].cure === true && !!readLine && readLine.ask === 'allowed' && readLine.answeredBy === 'human:0123456789ab', 'an ASKED update: the link opens, ONE card (the update\'s, carrying cure), its Allow covers the read — nothing run before it — then the push; the read\'s act line carries that answer', { ops: k1.ops, asked, readLine });
  const nK2 = answered.length;
  const k2 = await e2e({ answers: ['VS-CURE NO-ROOT\n'], actGate: askGate({ ok: false, code: 'hub_act_denied', ask: 'denied' }), quiet: () => answered.length > nK2 });
  ok(k2.ops.join() === 'hello,ok' && k2.runs.length === 0, 'the update denied: nothing run on the machine, no push', k2.ops);
  // THE REDS OF «NOTHING FOLLOWED» (主开发 r10774): copies in which the push DOES follow those events — the same short look catches each
  const QSRC = read('src/agentd/client.js');
  const MQ = mutantCopies('unit-cure-quiet', REPO);
  const HoldPush = MQ.load('src/agentd/client.js', anchored(QSRC, "if (v.act === 'hold') openLink(); else pushNow(); },", "if (v.act === 'hold') { openLink(); pushNow(); } else pushNow(); },", 'a hold that pushes after its ok'), 'hold-then-push').DeviceManager;
  const hR = await e2e({ DM: HoldPush, answers: [answer({ file: 'a person\'s own text\nExecStart=x\n' })], quiet: okSent });
  const DenyPush = MQ.load('src/agentd/client.js', anchored(QSRC, '— the agent stays at ${from}`); return;', '— the agent stays at ${from}`);', 'a denied update that pushes anyway'), 'deny-then-push').DeviceManager;
  const nKR = answered.length;
  const kR = await e2e({ DM: DenyPush, answers: ['VS-CURE NO-ROOT\n'], actGate: askGate({ ok: false, code: 'hub_act_denied', ask: 'denied' }), quiet: () => answered.length > nKR });
  ok(hR.ops.includes('upgrade') && kR.ops.includes('upgrade'), `RED (a hold that pushes after its ok; a denied update that pushes anyway): the ${QUIET_LOOK_MS} ms look after the named event catches each push (${hR.ops.join()} · ${kR.ops.join()})`, { hR: hR.ops, kR: kR.ops });
  // the ASKED road for a machine that is not read (r10606): macOS; an agent older than the first unit — no flag, no command
  const askedN = asked.length;
  const k3 = await e2e({ platform: 'darwin', actGate: askGate({ ok: true, ask: 'allowed', answeredBy: 'human:0123456789ab' }) });
  const k4 = await e2e({ from: '2.150.0', actGate: askGate({ ok: true, ask: 'allowed', answeredBy: 'human:0123456789ab' }) });
  ok(k3.ops.join() === 'hello,ok,upgrade' && k4.ops.join() === 'hello,ok,upgrade' && k3.runs.length === 0 && k4.runs.length === 0 && asked.length === askedN + 2 && asked.slice(askedN).every((r) => r.op === 'upgrade' && !('cure' in r)), 'the ASKED update of a machine that is not read (macOS; older than the first unit): its card carries NO cure flag (the card without the added sentence), nothing run, the push as before', { k3: k3.ops, k4: k4.ops, req: asked.slice(askedN) });
  ok(gateOf(read('src/agentd/client.js').includes("const cure = this._transport.kind !== 'local' && UC.asksFirst(platform) && !UC.predatesUnit(from);")), 'pin: the asked road\'s one decision of the flag (as the hello\'s: a road not local, Linux, not older than the first unit)');
  const P = require('../src/hub-act-policy.js');
  const st1 = P.standingOf({ by: 'system:device-upgrade', machine: 'box1', kind: 'upgrade', cure: true }), st0 = P.standingOf({ by: 'system:device-upgrade', machine: 'box1', kind: 'upgrade' });
  ok(gateOf(st1.detail.includes("Before it updates, the hub checks and fixes the agent's service setting so that the update does not end the machine's conversations.")) && !st0.detail.includes('Before it updates') && st1.text === st0.text && st1.i18n.detail.length === 3 && st0.i18n.detail.length === 2, 'the update\'s card says it in ONE sentence, only for an update that carries cure; its title unchanged (the same standing item)', st1.detail);
  // r10430 THE LAW: AFTER ANY WAIT, A CONTINUATION ACTS ONLY ON A HANDSHAKE STILL OPEN; the send before the ok ENDS WITH ITS LINE; the
  // agent's own refusal is taken by its name. Each scene: a fake agent whose line DIES during the read (or the cure's second line);
  // the hub's own loop dials again and the second agent is already at the version — its link must be left alone
  const dial = async (DM, plan, { waitAfter = 150, onNext = null } = {}) => {
    const conns = [];
    let cur = null;
    const srv = net.createServer((sock) => {
      const me = { ops: [], i: conns.length }; conns.push(me);
      const beh = plan[Math.min(me.i, plan.length - 1)];
      let runs = 0;
      const mux = new Mux(sock, {
        onControl: (m) => {
          me.ops.push(m.op);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: beh.from, capabilities: [], platform: 'linux' });
          if (m.op === 'run-cmd') beh.run(m, mux, sock, ++runs);
          if (m.op === 'upgrade') mux.control({ op: 'upgrade-failed', code: 'test', error: 'not here' });
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const next = () => new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => { cur = c; res(c); }); c.on('error', rej); });
    await next();
    if (onNext) onNext(next);
    const facts = [], begun = [], acts = [];
    const dm = new DM({ dataDir: path.join(tmp, `dial-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => cur }, onAct: (l) => acts.push(l), onUnitCure: (f) => facts.push(f), onUpgradeBegin: (a, b) => begun.push([a, b]), machine: 'box1' });
    const t0 = Date.now();
    let conn = null; try { conn = await Promise.race([dm.connect(), sleep(6000).then(() => null)]); } catch { conn = null; }
    const ms = Date.now() - t0;
    // r10774: its own event — a link the hub opened is the hub's «ok» SEEN by a fake agent (_tryOnce sends it before connect resolves,
    // its bytes may still be in flight; a refusal's row fact comes BEFORE it, so the fact alone does not end this wait)
    if (conn !== null) await until(() => conns.some((c) => c.ops.includes('ok')), 2000);
    // r10774: its own event — the dead handshake's read ENDED WITH ITS LINE (its act line «link-lost»: _sendBeforeOk's end at the
    // handshake's fail) or a row fact written (the red's late timer) — under the wait it had; then QUIET_LOOK_MS more for anything later
    await until(() => acts.some((l) => l.op === 'run-cmd' && l.code === 'link-lost') || facts.length > 0, waitAfter);
    await until(() => facts.length > 0 || begun.length > 0, QUIET_LOOK_MS);
    const live = dm._conn;
    const tries = dm._ledgerRead('9.9.9').tries;
    try { dm.stop(); } catch { } try { cur.destroy(); } catch { } srv.close();
    return { conns, facts, begun, acts, conn, live, tries, ms, next };
  };
  // the first agent's line DIES at its `at`-th run (1: the read, 2: the cure's second line); the hub's next socket is made first (its loop
  // dials again after its back-off), and that agent is already at the version
  const atVersion = { from: '9.9.9', run: () => { } };
  const scene = (DM, at, opts = {}) => {
    const holder = {};
    const first = { from: '2.369.100', run: (m, mux, sock, k) => {
      if (k < at) { mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout: answer({ cg: `0::/user.slice/user@1000.service/app.slice/${UNIT}` }), stderr: '', timedOut: false }); return; }
      (holder.next ? holder.next() : Promise.resolve()).then(() => sock.destroy(), () => sock.destroy());
    } };
    return dial(DM, [first, atVersion], { ...opts, onNext: (f) => { holder.next = f; } });
  };
  const judgeDied = (r) => r.conn !== null && !!r.live && !!r.live.info && r.live.info.daemonVersion === '9.9.9' && r.facts.length === 0 && r.begun.length === 0 && r.tries === 0 && !r.conns[0].ops.includes('ok') && !r.conns[0].ops.includes('upgrade') && r.acts.some((l) => l.op === 'run-cmd' && l.code === 'link-lost');
  const d1 = await scene(DeviceManager, 1);
  ok(judgeDied(d1) && d1.conns[0].ops.join() === 'hello,run-cmd' && d1.conns[1].ops.join() === 'hello,ok', 'r10430: the line DIES during the read — the read ends WITH it (its act line «link-lost»), no link opened on it, no try counted, no update begun, no row fact; the hub\'s next dial opens its own link, left alone', { conns: d1.conns, facts: d1.facts, tries: d1.tries, acts: d1.acts.map((l) => [l.op, l.code]) });
  const d2 = await scene(DeviceManager, 2);
  ok(judgeDied(d2) && d2.conns[0].ops.join() === 'hello,run-cmd,run-cmd' && d2.conns[1].ops.join() === 'hello,ok', 'r10430: the line DIES during the cure\'s second line — the same: nothing of that handshake acts, the next dial\'s link left alone', { conns: d2.conns, facts: d2.facts, tries: d2.tries });
  // THE REDS: a copy of the client WITHOUT the law (no gate, the read ending only by its own timer — shortened here to 300 ms)
  const MM = mutantCopies('unit-cure-client', REPO);
  const csrc = read('src/agentd/client.js');
  let m1 = anchored(csrc, 'then((v) => { if (settled) return; this._saidUnitCure(v,', 'then((v) => { this._saidUnitCure(v,', 'the continuation\'s guard taken away');
  m1 = anchored(m1, '(e) => { if (settled) return; this._saidUnitCure({', '(e) => { this._saidUnitCure({', 'the failure branch\'s guard taken away');
  m1 = anchored(m1, "off = gate && gate.onEnd ? gate.onEnd(() => { done(); said({ ok: false, code: 'link-lost' }); reject(lost()); }) : null;", 'off = null;', 'the read no longer ends with its line');
  m1 = anchored(m1, '{ waitMs: ms + this._unitCureMs.wait, gate }', '{ waitMs: 300, gate }', 'its wait shortened');
  const RED1 = MM.load('src/agentd/client.js', m1, 'no-law').DeviceManager;
  const r1 = await scene(RED1, 1, { waitAfter: 1200 });
  ok(!judgeDied(r1) && r1.facts.length > 0, 'RED (the law taken away): the read\'s late timer writes a row fact for a decided handshake (and opens a link on its dead line) — the leg above is red on it', { facts: r1.facts, live: r1.live && r1.live.info && r1.live.info.daemonVersion });
  // the agent's OWN refusal (its list changed since the greeting): op-refused under the read's id — taken by its name, at once
  const refuses = { from: '2.369.100', run: (m, mux) => mux.control({ op: 'op-refused', id: m.id, code: 'op-not-allowed', flag: 'run', error: 'this machine\'s allow list leaves run off' }) };
  const f1 = await dial(DeviceManager, [refuses]);
  ok(f1.conn !== null && f1.facts.length === 1 && f1.facts[0].why === 'commands-off' && f1.conns[0].ops.join() === 'hello,run-cmd,ok', 'the agent\'s own refusal of the read is taken BY ITS NAME — commands off, the link opens as it is (never read as silence)', { facts: f1.facts, ms: f1.ms, ops: f1.conns[0].ops });
  let m2 = anchored(csrc, "(m.op === 'cmd-result' || m.op === 'op-refused') && m.id === id", "m.op === 'cmd-result' && m.id === id", 'the refusal no longer taken');
  m2 = anchored(m2, '{ waitMs: ms + this._unitCureMs.wait, gate }', '{ waitMs: 300, gate }', 'its wait shortened');
  const RED2 = MM.load('src/agentd/client.js', m2, 'refusal-as-silence').DeviceManager;
  const f2 = await dial(RED2, [refuses]);
  ok(f2.facts.length === 1 && f2.facts[0].why === 'door', 'RED (the refusal not taken): it is read as the door\'s silence — the leg above is red on it', { facts: f2.facts, ms: f2.ms });
  ok(f1.ms < f2.ms, 'the refusal is taken AT ONCE: its hello ends before the red copy\'s, which waits out its whole wait (a control measured in this run)', { refusal: f1.ms, red: f2.ms });
  // THE PINS (R5): every door that makes a running agent update itself is reached only past the read's verdict on Linux
  const src = read('src/agentd/client.js');
  const calls = (re) => (src.match(re) || []).length;
  ok(gateOf(src.includes("const cureFirst = held !== 'deny' && this._transport.kind !== 'local' && UC.asksFirst(msg.platform) && !UC.predatesUnit(msg.daemonVersion)")) && gateOf(src.includes('this._cureBeforeOk(mux, msg, pol, gate).then((v) => { if (settled) return; this._saidUnitCure(v, msg.daemonVersion, expected); if (v.act === \'hold\') openLink(); else pushNow(); }'))
    && calls(/this\._upgrade\(mux/g) === 2 && calls(/pushNow\(\)/g) === 2 && calls(/this\._askUpgrade\(/g) === 1 && gateOf(src.includes('return (cureNow ? this._unitCure(')),
  'R5: the hello\'s push (pushNow, after the read when cureFirst) and the allowed ask (after its read) are the only two pushes; the read runs before either');
  // ── ④c L5 (r10606): A RESTORE AND A CREATE DURING THE WINDOW, on the stream road with stand-ins. The read and the cure each answered
  // AT ITS BOUND (scaled here: read 300 ms, cure 600 ms — the product's are 4 s and 8 s, each answer waited 1 s more), then the push and
  // the agent's re-dial at the version: both conversations come back on the new link, none shown stopped; a held machine: both back on
  // the agent as it is. The window is printed. RED: a copy whose hold never opens the link — both lost
  const BOUNDS = { read: 200, cure: 400, wait: 100 };
  // THE WINDOW's WORST CASE (r10606 L5) at the product's bounds, against the shortest bound a create waits on a machine with
  const B0 = new DeviceManager({ dataDir: path.join(tmp, 'bounds'), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream' } })._unitCureMs;
  const askMs = Number((/^const ASK_MS = (\d+);/m.exec(read('src/server/remote-cli.js')) || [])[1]), worst = B0.read + B0.wait + B0.cure + B0.wait;
  ok(askMs > 0 && worst <= askMs + 2000 && gateOf(read('src/hosts.js').includes("const dm = await this.deviceBounded(h.id, 15000);\n        // B-9644 (r12253 item 21): a Windows machine's home is its hello's own") && read('src/hosts.js').includes("        out = String((await dm.runCmd('sh', ['-c', 'echo \"$HOME\"']")), `L5: the window's worst case at the product's bounds (${B0.read} + ${B0.wait} + ${B0.cure} + ${B0.wait} = ${worst} ms) fits inside the CLI-location ask's ${askMs + 2000} ms and the create folder's 15 s`, { B0, askMs });
  const windowScene = async (DM, { hold = false, boundMs = 5000, endAfterOpen = false } = {}) => {
    const seen = [];
    let cur = null, nextConn = null, accepts = 0, t1 = 0, tOpen = 0;
    const srv = net.createServer((sock) => {
      const i = accepts++, from = i === 0 ? '2.369.100' : '9.9.9';
      let k = 0;
      const mux = new Mux(sock, {
        onControl: (m) => {
          seen.push([i, m.op]);
          if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: from, capabilities: [], platform: 'linux' });
          if (m.op === 'run-cmd') {
            k += 1; if (k === 1) t1 = Date.now();
            const out = k === 1 ? answer({ cg: `0::/user.slice/user@1000.service/app.slice/${UNIT}`, ...(hold ? { file: 'a person\'s own text\nExecStart=x\n' } : {}) }) : 'VS-CURE WRITTEN\nVS-CURE RELOADED\nVS-CURE SHOW KillMode=process\nVS-CURE SHOW Restart=always\n';
            setTimeout(() => mux.control({ op: 'cmd-result', id: m.id, code: 0, stdout: out, stderr: '', timedOut: false }), (k === 1 ? BOUNDS.read : BOUNDS.cure) - 40);   // each answered at its bound
          }
          if (m.op === 'upgrade') nextConn().then(() => mux.control({ op: 'upgrade-done', version: '9.9.9' }));   // it lands and re-execs: the next agent dials at the version
          if (m.op === 'ok' && !tOpen) tOpen = Date.now();
          if (m.op === 'open-pipe-session' || m.op === 'attach-pipe-session') {
            mux.control({ op: 'pipe-session-open', chan: m.chan, pid: 4000 + i * 10 + (m.op === 'attach-pipe-session' ? 1 : 0), existing: m.op === 'attach-pipe-session' });
            if (endAfterOpen && m.op === 'open-pipe-session') mux.control({ op: 'session-exit', chan: m.chan, code: 0 });   // the red: ended right after it opened
          }
        },
        onData: (chan, buf) => mux.credit(chan, buf.length), onDead: () => { },
      });
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    nextConn = () => new Promise((res, rej) => { const c = net.connect(srv.address().port, '127.0.0.1'); c.on('connect', () => { cur = c; res(c); }); c.on('error', rej); });
    await nextConn();
    const facts = [];
    const dm = new DM({ dataDir: path.join(tmp, `win-${++n}`), bundlePath: sb, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => cur }, onUnitCure: (f) => facts.push(f), machine: 'box1' });
    dm._unitCureMs = { ...BOUNDS };
    dm.connect().catch(() => { });
    await until(() => t1 > 0, 3000);   // the read has begun: the hello is answered, its ok not sent — the window is open
    const stopped = [];
    const conv = (sid, cmd) => dm.openPipeSession(cmd ? { sid, cmd, args: ['-c', 'true'] } : { sid }).then(async (h) => { h.onExit = (c) => stopped.push([sid, c]); h.onClose = () => stopped.push([sid, 'close']); const r = await h.ready; return { sid, pid: r.pid, existing: !!r.existing }; });
    const both = await Promise.race([Promise.allSettled([conv('vs-restore-1'), conv('vs-create-1', 'sh')]), sleep(boundMs).then(() => null)]);
    const tBack = Date.now();
    // «none shown stopped» (r10774): the event is both conversations' own open answered (each `ready` resolved above); the look after
    // it is QUIET_LOOK_MS, and its red (endAfterOpen: a session ended right after it opened) is caught inside it
    await until(() => stopped.length > 0, QUIET_LOOK_MS);
    const stoppedBefore = stopped.slice();   // judged BEFORE the scene's own end: its stop ends every session (an exit each), by design
    try { dm.stop(); } catch { } try { cur.destroy(); } catch { } srv.close();
    const opsOf = (i) => seen.filter(([j]) => j === i).map(([, op]) => op);
    return { both, stopped: stoppedBefore, facts, ops0: opsOf(0), ops1: opsOf(1), windowMs: (tOpen || tBack) - t1 };
  };
  const judgeBack = (r, onConn) => !!r.both && r.both.every((x) => x.status === 'fulfilled' && x.value.pid > 0) && r.stopped.length === 0 && r[onConn].includes('open-pipe-session') && r[onConn].includes('attach-pipe-session');
  const wp = await windowScene(DeviceManager);
  console.log(`  · L5 window, pushed: from the read's start to the link opened at the version ${wp.windowMs} ms (the read ${BOUNDS.read} ms and the cure ${BOUNDS.cure} ms each answered at its bound, the push, the 700 ms re-exec wait, the re-dial); at the product's bounds: at most 4 + 1 + 8 + 1 = 14 s before the push`);
  ok(judgeBack(wp, 'ops1') && wp.ops0.join() === 'hello,run-cmd,run-cmd,upgrade' && wp.ops1[0] === 'hello' && wp.facts[0].state === 'cured' && wp.windowMs >= BOUNDS.read + BOUNDS.cure - 100, 'L5 (r10606): a RESTORE and a CREATE asked DURING the window (the read and the cure each slow to its bound, then the push): both come back on the agent at the version, none shown stopped', { both: wp.both, stopped: wp.stopped, ops0: wp.ops0, ops1: wp.ops1, ms: wp.windowMs });
  const wh = await windowScene(DeviceManager, { hold: true });
  console.log(`  · L5 window, held: from the read's start to the link opened on the agent as it is ${wh.windowMs} ms`);
  ok(judgeBack(wh, 'ops0') && wh.ops0.slice(0, 3).join() === 'hello,run-cmd,ok' && wh.ops1.length === 0 && wh.facts[0].state === 'held', 'L5: the same on a HELD machine — the read slow to its bound, then the link opens on the agent as it is: both back, none stopped', { both: wh.both, stopped: wh.stopped, ops0: wh.ops0 });
  const MW = mutantCopies('unit-cure-window', REPO);
  const RW = MW.load('src/agentd/client.js', anchored(csrc, "if (v.act === 'hold') openLink(); else pushNow(); },", "if (v.act === 'hold') return; else pushNow(); },", 'a hold that never opens the link'), 'hold-no-link').DeviceManager;
  const wr = await windowScene(RW, { hold: true, boundMs: 1000 });
  ok(!judgeBack(wr, 'ops0') && wr.both === null, 'RED (a hold that never opens the link): the restore and the create never come back — the legs above see a window that loses them', { both: wr.both, ops0: wr.ops0 });
  const wx = await windowScene(DeviceManager, { hold: true, endAfterOpen: true });
  ok(!judgeBack(wx, 'ops0') && wx.stopped.length > 0, `RED (a conversation ended right after it opened): the ${QUIET_LOOK_MS} ms look after both came back shows it stopped (${JSON.stringify(wx.stopped)})`, { stopped: wx.stopped });
}
report();
