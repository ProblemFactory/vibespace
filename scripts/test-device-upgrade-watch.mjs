#!/usr/bin/env node
// A STUCK DEVICE-AGENT UPGRADE REACHES THE USER (lane device-upgrade-stuck, 2026-10-03). The owner's Windows machine sat
// on agent 2.369.199 after the hub gave up upgrading it (3 attempts, a journal line, an event — `_onUpgradeStuck` was
// never assigned), and every command read "exit 1". src/server/device-upgrade-watch.js is the ONE door every transport
// passes (hosts.onAgentUpgrade): ONE For-you item per (machine, expected version) under origin `machines`, the machine
// row's `agentUpgrade` fact, both retracted when the device reports the version. Over the REAL UserTodoManager and the
// REAL HostManager.list(), in-process. Controls are patched copies (scripts/mutant-copy.mjs).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const DW = require('../src/server/device-upgrade-watch.js');
const { UserTodoManager } = require('../src/user-todos.js');
const { INBOX_ORIGINS } = require('../src/inbox-origin.js');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const SCR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-dus-'));
const WIN = { platform: 'win32', capabilities: ['probe', 'sysinfo'] };
const world = (Watch = DW, dir = fs.mkdtempSync(path.join(SCR, 'w-'))) => {
  const todos = new UserTodoManager({ dataDir: dir });
  let bc = 0;
  const w = Watch.create({ userTodos: todos, dataDir: dir, log: () => {}, bcast: () => { bc++; } });
  const open = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines');
  return { dir, todos, w, open, bc: () => bc };
};

console.log('— PURE: what no longer works, the words —');
ok(DW.lostOf(WIN) === 'commands' && DW.lostOf({ platform: 'win32', capabilities: ['run-shell'] }) === null && DW.lostOf({ platform: 'linux', capabilities: [] }) === null && DW.lostOf({}) === null, 'lostOf: running commands is lost ONLY on a Windows agent without run-shell (unknown ⇒ nothing claimed)');
{
  // device-update unit 3 — THE OWNER's FORM A (主开发 r14914 (2)): the card's words — «X 的代理暂时没能更新到 N»; tried N times, the last
  // try's cause as a sentence, when it tries again by itself and on a connect; at the schedule's end «已停止更新 X 的代理»
  const NEXT = 1_800_000_000_000;
  const it = DW.itemOf({ machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', lost: 'commands', tries: 3, code: 'link-lost', nextAt: NEXT });
  ok(it.text === "WIN-DESK1's agent could not update to 2.369.201 yet", 'FORM A: the title names the machine and the version it could not reach yet', it.text);
  ok(gateOf(/^Tried 3 times\. The last try: the connection dropped during the update\.$/m.test(it.detail)) && gateOf(/^It tries again by itself at \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z, or when the machine next connects after that\.$/m.test(it.detail)) && verdictOf(/running commands \(vibespace-exit run\)/.test(it.detail)),
    '…the body: the tries, the last try\'s cause as a sentence, when it tries again by itself — at its time, or at the first connect AFTER it (round 396 W1: a hello before the time tries nothing); what no longer works', it.detail);
  ok(!/link-lost/.test(JSON.stringify(it)), '…the closed code word is said nowhere in it (text, detail, structure)', it);
  const D = it.i18n.detail, when = D[1] && D[1].params && D[1].params.when;
  ok(gateOf(it.i18n.text.key.includes('{machine}')) && D.length === 3 && D[0].params.tries === 3 && D[0].params.cause.key === DW.CAUSE_WORDS['link-lost'] && gateOf(!!when) && when.at === NEXT && when.key === 'at {time}, or when the machine next connects after that' && when.gone === 'once the machine is connected and free',
    '…and the same words as structure: the cause a words param; the next try an instant clause — the viewer\'s clock while ahead, what it waits for once passed (round 396 W2: never «soon» for hours)', D);
  const fin = DW.itemOf({ machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', lost: null, tries: 6, code: 'transfer-stalled', nextAt: NEXT, final: true });
  ok(fin.text === "Stopped updating WIN-DESK1's agent" && fin.i18n.detail.length === 1 && verdictOf(/^Tried 6 times\. The last try: the machine stopped taking the update part way, its connection stuck\.$/.test(fin.detail)),
    'FORM A: at the schedule\'s end the title says it stopped; the tried line stays, no next try is said', fin);
  ok(!/running commands/.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null }).detail), '…an agent whose loss is unknown claims none');
  ok(gateOf(/The last try: no cause was said\./.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null }).detail)) && verdictOf(/The last try: a reason this VibeSpace does not know\./.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'a-word-of-its-own', nextAt: NEXT }).detail)),
    '…no word written ⇒ «no cause was said»; a word outside the closed list ⇒ «a reason this VibeSpace does not know» — never the word');
  ok(/^It tries again by itself once the machine is connected and free\.$/m.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'link-lost' }).detail) && DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'link-lost' }).i18n.detail[1].params.when.key === 'once the machine is connected and free',
    '…a try still owed with no time written says what it waits for (never a clock it does not have)');
  // round 396 S4 + round 398: a throw of the HUB's OWN that carries a runtime error's code is «a problem of its own» — never a word a device
  // sent (an older device's «ENOSPC» stays its own word: the unknown sentence)
  const causeOf = (code, own) => DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code, own }).i18n.detail[0].params.cause.key;
  ok(gateOf(causeOf('ERR_STREAM_DESTROYED', true) === DW.CAUSE_WORDS.error) && gateOf(causeOf('EIO', true) === DW.CAUSE_WORDS.error) && gateOf(causeOf('ENOSPC', false) === DW.CAUSE_UNKNOWN) && gateOf(causeOf('ERR_STREAM_DESTROYED', false) === DW.CAUSE_UNKNOWN) && verdictOf(causeOf('a-device-word', true) === DW.CAUSE_UNKNOWN && causeOf('Eio', true) === DW.CAUSE_UNKNOWN),
    'S4: the hub\'s own runtime error\'s code (ERR_…, E…) says «this VibeSpace hit a problem of its own»; the same word from a device, or a device\'s own word outside the list, says the unknown sentence');
}

console.log('— the door: one item per (machine, version), the row, self-resolve —');
{
  const { w, todos, open, dir } = world();
  const r1 = w.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', ...WIN });
  const o1 = open();
  ok(gateOf(r1) && gateOf(r1.filed) && o1.length === 1 && o1[0].origin === 'machines' && gateOf(INBOX_ORIGINS.includes(o1[0].origin)) && o1[0].urgency === 'high', 'DUS-W1: a stuck upgrade files ONE For-you item (origin machines, high — commands are lost)', o1);
  ok(JSON.stringify(w.rowOf('host-dial-WIN-DESK1')) === JSON.stringify({ from: '2.369.199', to: '2.369.201', at: w.ledger()['host-dial-WIN-DESK1'].at, lost: 'commands', trying: true }), 'DUS-W2: the row fact {from, to, at, lost} for the machine row\'s line — and `trying` while its item says «yet» (round 396 W5)', w.rowOf('host-dial-WIN-DESK1'));
  w.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', ...WIN }); // the 10-min retry cycle gave up again
  ok(open().length === 1, 'DUS-W3: the same (machine, version) gives up again — still ONE item');
  todos.setStatus(o1[0].id, 'dismissed', 'user');
  w.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', ...WIN });
  ok(open().length === 0, 'DUS-W4: an item the user dismissed is not re-filed for the same version');
  const w2 = DW.create({ userTodos: todos, dataDir: dir, log: () => {} }); // a hub restart: the ledger is on disk
  w2.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', ...WIN });
  ok(open().length === 0 && w2.rowOf('host-dial-WIN-DESK1').to === '2.369.201', 'DUS-W5: after a restart the same give-up files nothing new; the row fact survives');
  w2.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.203', ...WIN });
  ok(open().length === 1 && gateOf(/could not update to 2\.369\.203 yet/.test(open()[0].text)) && w2.rowOf('host-dial-WIN-DESK1').to === '2.369.203', 'DUS-W6: RE-ARMED when a newer expected version fails too', open().map((t) => t.text));
  const id6 = open()[0].id;
  const third = w2.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.204', ...WIN });
  const all = todos._state.items.filter((t) => t.sessionKey === 'machines');
  ok(gateOf(third.filed) && open().length === 1 && all.length === 1 && open()[0].id === id6 && verdictOf(/could not update to 2\.369\.204 yet/.test(open()[0].text)), 'DUS-W7: …ONE item a machine (form A): the newer version takes the machine\'s one item, never a second beside it', all.map((t) => [t.id, t.text, t.status]));
  ok(w2.matched({ hostKey: 'host-dial-WIN-DESK1', version: '2.369.204' }) === true && open().length === 0 && w2.rowOf('host-dial-WIN-DESK1') === null, 'DUS-W8: the device reports the version — the item resolves itself (system) and the row line goes away');
  const done = todos._state.items.find((t) => /could not update to 2\.369\.204 yet/.test(t.text));
  ok(gateOf(done) && done.status === 'done', '…retracted as done (by the watch, not the user)', done);
  ok(w2.matched({ hostKey: 'host-dial-WIN-DESK1', version: '2.369.204' }) === false && w2.stuck({ hostKey: 'x', machine: 'm', from: '<b>', to: '2' }) === null && w2.stuck({ hostKey: 'x', machine: 'm', from: '2', to: '2' }) === null, 'DUS-W9: nothing to resolve ⇒ no-op; a version off the shape or from === to ⇒ nothing filed');
  const lin = world();
  lin.w.stuck({ hostKey: 'ssh-1', machine: 'box', from: '2.369.100', to: '2.369.201', platform: 'linux', capabilities: [] });
  ok(lin.open().length === 1 && lin.open()[0].urgency === 'normal' && !/running commands/.test(lin.open()[0].detail), 'DUS-W10: a Linux agent stuck: the item says nothing it cannot know (normal urgency)', lin.open());
}

console.log('— the /api/hosts row carries it (the REAL HostManager.list) —');
{
  const dir = fs.mkdtempSync(path.join(SCR, 'h-'));
  fs.writeFileSync(path.join(dir, 'hosts.json'), JSON.stringify({ hosts: [{ id: 'host-dial-W', name: 'W', transport: 'dial', deviceId: 'W' }, { id: 'ssh-1', name: 'box', host: 'b', user: 'u', port: 22 }] }));
  const { HostManager } = require('../src/hosts.js');
  const hm = new HostManager({ dataDir: dir });
  const { w } = world();
  hm.agentUpgradeOf = (id) => w.rowOf(id);
  w.stuck({ hostKey: 'host-dial-W', machine: 'W', from: '1.0.0', to: '1.0.1', ...WIN });
  const rows = hm.list();
  ok(rows.find((h) => h.id === 'host-dial-W').agentUpgrade?.from === '1.0.0' && !('agentUpgrade' in rows.find((h) => h.id === 'ssh-1')), 'DUS-W11: hosts.list() puts `agentUpgrade` on the stuck machine\'s row only', rows.map((h) => [h.id, h.agentUpgrade || null]));
  hm.onAgentUpgrade = (e, f) => w.onAgentUpgrade(e, f);
  hm.onAgentUpgrade('matched', { hostKey: 'host-dial-W', version: '1.0.1' });
  ok(!('agentUpgrade' in hm.list().find((h) => h.id === 'host-dial-W')), '…and drops it once the device reports the version');
}

console.log('— controls (patched copies) —');
{
  const M = mutantCopies('dus', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const mutA = editAnchor(src, 'if (prev && prev.to === t) {', 'if (false) {', "src/server/device-upgrade-watch.js");
  ok(mutA !== src, '(a) the patch applies');
  const A = world(M.load('src/server/device-upgrade-watch.js', mutA, 'nodedupe'));
  A.w.stuck({ hostKey: 'k', machine: 'm', from: '1.0.0', to: '1.0.1', ...WIN }); A.todos.setStatus(A.open()[0].id, 'dismissed', 'user');
  A.w.stuck({ hostKey: 'k', machine: 'm', from: '1.0.0', to: '1.0.1', ...WIN });
  ok(A.open().length === 1, 'CONTROL (a): without the (machine, version) rule a dismissed item comes back at every give-up — DUS-W4 goes red');
  const mutB = editAnchor(src, '    retract(rec); delete ledger[key]; save();', '    delete ledger[key]; save();', "src/server/device-upgrade-watch.js");
  ok(mutB !== src, '(b) the patch applies');
  const B = world(M.load('src/server/device-upgrade-watch.js', mutB, 'noretract'));
  B.w.stuck({ hostKey: 'k', machine: 'm', from: '1.0.0', to: '1.0.1', ...WIN }); B.w.matched({ hostKey: 'k', version: '1.0.1' });
  ok(B.open().length === 1, 'CONTROL (b): a match that does not retract leaves the item open after the device updated — DUS-W8 goes red');
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2, label: 'mutant-copy (device-upgrade-watch): ' })) ok(verdictOf(r.pass), r.name, r.detail);
}
console.log('— lane win-upgrade-pipe: a device that never dials back after its upgrade began (fake clock) —');
{
  let clock = 1_000_000;
  const gw = (Watch = DW, dir = fs.mkdtempSync(path.join(SCR, 'g-'))) => {
    const todos = new UserTodoManager({ dataDir: dir, now: () => clock });
    const lines = [];
    const w = Watch.create({ userTodos: todos, dataDir: dir, log: (l) => lines.push(l), now: () => clock, tickMs: 0 });
    const open = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines');
    return { dir, todos, w, open, lines };
  };
  const K = 'host-dial-WIN-DESK1';
  const { w, todos, open, dir, lines } = gw();
  ok(w.onAgentUpgrade('answered', { hostKey: K, version: '2.369.204' }) === false && w.onAgentUpgrade('begun', { hostKey: K, machine: 'WIN-DESK1', from: '2.369.204', to: '2.369.205' }) === true, 'GONE-1: the door takes `begun` (the hub started an upgrade) and `answered` (any hello)');
  clock += 60_000; w.sweep();
  ok(open().length === 0, 'GONE-2: one minute of silence files nothing (a healthy device re-dials within seconds; the Linux box: 17 s)');
  clock += DW.GONE_AFTER_MS; w.sweep(); w.sweep();
  const o = open();
  ok(o.length === 1 && o[0].origin === 'machines' && o[0].urgency === 'high' && o[0].text === 'WIN-DESK1 stopped answering after its upgrade to 2.369.205 began — rerun its install command (Remote → WIN-DESK1 → Pairing command)', 'GONE-3: silent past the deadline ⇒ ONE For-you item in the brief\'s words (two sweeps, still one)', o.map((t) => t.text));
  ok(gateOf(o[0]) && gateOf(o[0].i18n) && gateOf(o[0].i18n.text.key.includes('{machine}')) && gateOf(/resolves itself when it connects again/.test(o[0].detail)) && verdictOf(lines.some((l) => /no dial-in \d+ s after its upgrade to 2\.369\.205 began — told the user/.test(l))), '…with the words as structure, the self-resolve promise, and a journal line');
  const w2 = DW.create({ userTodos: todos, dataDir: dir, log: () => {}, now: () => clock, tickMs: 0 }); // a hub restart
  w2.sweep();
  ok(open().length === 1, 'GONE-4: a hub restart files nothing new (the record is on disk)');
  ok(w2.answered({ hostKey: K, version: '2.369.205' }) === true && open().length === 0 && todos._state.items.find((t) => t.id === o[0].id).status === 'done', 'GONE-5: the device dials in — the item resolves itself (done, by the watch)');
  w2.begun({ hostKey: K, machine: 'WIN-DESK1', from: '2.369.204', to: '2.369.205' }); clock += DW.GONE_AFTER_MS + 1; w2.sweep();
  ok(open().length === 0, 'GONE-6: ONE item per (machine, version) — the same version going silent again files no second one');
  w2.begun({ hostKey: K, machine: 'WIN-DESK1', from: '2.369.205', to: '2.369.206' }); clock += DW.GONE_AFTER_MS + 1; w2.sweep();
  ok(open().length === 1 && verdictOf(/2\.369\.206/.test(open()[0].text)), 'GONE-7: a newer version going silent files again');
  const p = gw(); p.w.begun({ hostKey: 'k', machine: 'm', from: '1.0.0', to: '1.0.1' });
  const w3 = DW.create({ userTodos: p.todos, dataDir: p.dir, log: () => {}, now: () => clock, tickMs: 0 }); // restart INSIDE the window
  clock += DW.GONE_AFTER_MS + 1; w3.sweep();
  ok(p.open().length === 1, 'GONE-8: a deadline armed before a hub restart still fires after it (persisted)');
  const q = gw(); q.w.begun({ hostKey: 'k', machine: 'm', from: '1.0.0', to: '1.0.1' }); clock += 17_000; q.w.answered({ hostKey: 'k', version: '1.0.1' }); clock += DW.GONE_AFTER_MS; q.w.sweep();
  ok(q.open().length === 0 && Object.keys(q.w.gone()).length === 0, 'GONE-9: the healthy shape (back in 17 s) files nothing and leaves no record');
  const wsrc = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  ok(gateOf(/try \{ this\._onAnswer\?\.\(msg\.daemonVersion\); \} catch \{ \}/.test(wsrc('src/agentd/client.js'))) && gateOf(/this\._onUpgradeBegin\?\.\(msg\.daemonVersion, expected/.test(wsrc('src/agentd/client.js'))) && gateOf(wsrc('src/server/dial-pairing.js').includes("hosts.onAgentUpgrade?.('begun', {")) && gateOf(wsrc('src/server/dial-pairing.js').includes("hosts.onAgentUpgrade?.('answered', {")) && verdictOf(wsrc('src/hosts.js').includes("this.onAgentUpgrade?.('begun', {")), 'GONE-10: every hello and every upgrade start reach the door (client.js → dial-pairing / hosts)');
  // CONTROLS (patched copies)
  const M = mutantCopies('dusg', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const mC = editAnchor(src, '    const had = !!g.itemId;\n    retract(g);', '    const had = !!g.itemId;', "src/server/device-upgrade-watch.js");
  const mD = editAnchor(src, "if (g.filedFor === g.to) {", 'if (false) {', "src/server/device-upgrade-watch.js");
  const mE = editAnchor(src, "event === 'begun' ? begun(facts) : ", '', "src/server/device-upgrade-watch.js");
  ok(mC !== src && mD !== src && mE !== src, '(c/d/e) the patches apply');
  const C = gw(M.load('src/server/device-upgrade-watch.js', mC, 'noresolve')); C.w.begun({ hostKey: 'k', machine: 'm', from: '1', to: '2' }); clock += DW.GONE_AFTER_MS + 1; C.w.sweep(); C.w.answered({ hostKey: 'k' });
  ok(C.open().length === 1, 'CONTROL (c): an answer that does not retract leaves the item open after the device came back — GONE-5 red');
  const D = gw(M.load('src/server/device-upgrade-watch.js', mD, 'nodedupe')); D.w.begun({ hostKey: 'k', machine: 'm', from: '1', to: '2' }); clock += DW.GONE_AFTER_MS + 1; D.w.sweep(); D.w.answered({ hostKey: 'k' }); D.w.begun({ hostKey: 'k', machine: 'm', from: '1', to: '2' }); clock += DW.GONE_AFTER_MS + 1; D.w.sweep();
  ok(D.open().length === 1, 'CONTROL (d): without the (machine, version) rule the same version is filed again (the store reopens the resolved item) — GONE-6 red');
  const E = gw(M.load('src/server/device-upgrade-watch.js', mE, 'nobegun')); E.w.onAgentUpgrade('begun', { hostKey: 'k', machine: 'm', from: '1', to: '2' }); clock += DW.GONE_AFTER_MS + 1; E.w.sweep();
  ok(E.open().length === 0, 'CONTROL (e): the pre-fix door (no `begun`) — a device that never came back files nothing: the incident\'s silence (GONE-3 red)');
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 3, label: 'mutant-copy (device-upgrade-watch gone): ' })) ok(verdictOf(r.pass), r.name, r.detail);
}
// lane device-bundle-signing (design q-042 D2): a device REFUSED the bundle (its release signature did not check) — the same
// door, ONE URGENT item per (device, version, code) over the REAL UserTodoManager; this hub's own unsigned build = the row only
console.log('— a REFUSED upgrade: one urgent item per (device, version, code); an unsigned hub build: the row only —');
{
  const R = world();
  const f = { hostKey: 'host-dial-M', machine: 'MacBook', from: '2.369.312', to: '2.369.313', code: 'bad-signature', keyId: '0123456789abcdef', by: 'system:device-upgrade' };
  const a = R.w.onAgentUpgrade('refused', f), b = R.w.onAgentUpgrade('refused', f);
  const o = R.open();
  ok(gateOf(a.filed) && !b.filed && o.length === 1 && o[0].urgency === 'urgent' && o[0].origin === 'machines' && gateOf(/MacBook REFUSED an agent update \(2\.369\.312 → 2\.369\.313\)/.test(o[0].text)) && verdictOf(o[0].detail.includes('bad-signature (key 0123456789abcdef)')), 'REF-1: a refusal files ONE urgent item (machines), named machine / from → to / code / key; the same refusal again files nothing', o.map((t) => [t.urgency, t.text]));
  R.w.onAgentUpgrade('refused', { ...f, code: 'unknown-key' });
  ok(R.open().length === 2 && R.w.rowOf('host-dial-M').refused === 'unknown-key' && verdictOf(R.open().some((t) => /\(unknown-key\)$/.test(t.text))), 'REF-2: another code for the same device is another fact (a second item, its title names the code; the older one stays open)', R.open().map((t) => t.text));
  R.w.onAgentUpgrade('matched', { hostKey: 'host-dial-M', version: '2.369.313' });
  ok(R.w.rowOf('host-dial-M') === null && R.open().length === 2, 'REF-3: a later match drops the row, never the refusal items (a fact, not a state)');
  const u = R.w.onAgentUpgrade('refused', { hostKey: 'host-dial-U', machine: 'Box', from: '1.0.0', to: '1.0.1', code: 'unsigned-local-build' });
  ok(!u.filed && R.open().length === 2 && R.w.rowOf('host-dial-U').unsigned === true, 'REF-4: this hub\'s own unsigned build — the machine row says so, no item');
  const src = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const mR = editAnchor(src, "event === 'refused' ? refused(facts) : ", '', "src/server/device-upgrade-watch.js");
  ok(mR !== src, '(r) the patch applies');
  const MR = mutantCopies('dus-ref', REPO);
  const X = world(MR.load('src/server/device-upgrade-watch.js', mR, 'norefused'));
  X.w.onAgentUpgrade('refused', f);
  ok(X.open().length === 0, 'CONTROL (r): a door without `refused` files nothing for a bad signature — REF-1 red');
}
console.log('— B-f276 (主开发 r4718): device-upgrades.json UNDER THE STORE-READ LAW — held when unreadable, kept aside once when torn, healed at the next good read —');
{
  const EIO = () => Object.assign(new Error('EIO: i/o error, read (placed)'), { code: 'EIO' });
  // the unreadable file is a PLACED refusal of the read call (fs.readFileSync answers EIO for that one path, the next read only) —
  // never a mode change or a mount; torn bytes are bytes written whole that do not parse
  const placeReads = (file, n = 1) => { const f = path.resolve(file), realS = fs.readFileSync, seen = { n: 0 };
    fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === f && seen.n < n) { seen.n++; throw EIO(); } return realS.call(this, p, ...a); };
    return { seen, restore: () => { fs.readFileSync = realS; } }; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const MH = mutantCopies('dus-held', REPO);
  const S = { hostKey: 'host-dial-HB1', machine: 'HB1', from: '2.369.199', to: '2.369.201', ...WIN };
  /** life one: a stuck update filed and recorded, and a pending deadline (another device) — on disk */
  // B-574d (r4760): the record is the store writer's, written on its thread — ON DISK before the next life meets the file
  const lifeOne = async (Mod = DW) => { const a = world(Mod); a.w.stuck(S); a.w.begun({ hostKey: 'host-dial-HB2', machine: 'HB2', from: '2.369.199', to: '2.369.201' }); const wrote = await a.w.whenWritten(); if (wrote !== true) ok(false, `a life's record is on disk before the next life (whenWritten answered ${wrote})`); a.w.stop();
    const file = path.join(a.dir, 'device-upgrades.json'); return { ...a, file, bytes: fs.readFileSync(file, 'utf8'), itemId: a.open()[0].id }; };
  /** a held life: the same folder, its read refused once */
  const heldLife = (Mod, a, lines = []) => { const pr = placeReads(a.file); let w = null; try { w = Mod.create({ userTodos: a.todos, dataDir: a.dir, log: (l) => lines.push(l), tickMs: 0 }); } finally { pr.restore(); } return { w, lines, seen: pr.seen.n }; };
  const events = (w) => { const r1 = w.stuck({ ...S, to: '2.369.203' }); const m1 = w.matched({ hostKey: 'host-dial-HB1', version: '2.369.201' });   // a NEWER version gave up; the old one landed
    w.begun({ hostKey: 'host-dial-HB3', machine: 'HB3', to: '2.369.201' }); w.answered({ hostKey: 'host-dial-HB2' }); w.sweep();
    const f1 = w.refused({ hostKey: 'host-dial-HB4', machine: 'HB4', from: '2.369.199', to: '2.369.201', code: 'bad-signature' });   // r4775's page: a refusal met while held is OWED too
    return { r1, m1, f1 }; };
  const alerted = [];
  const heldLife2 = (Mod, L, lines = []) => { const pr = placeReads(L.file), bc = { n: 0, row: undefined, seq: [] }; let w = null;   // seq (r5950): each broadcast, at its place among the log lines
    try { w = Mod.create({ userTodos: L.todos, dataDir: L.dir, log: (l) => lines.push(l), tickMs: 0, bcast: () => { bc.n++; bc.row = w && w.rowOf('host-dial-HB1'); bc.seq.push({ line: lines.length, row: bc.row }); }, alerts: { file: (kind, f) => alerted.push([kind, f.hostKey]) } }); } finally { pr.restore(); }
    return { w, lines, seen: pr.seen.n, bc }; };
  const a = await lifeOne();
  const h = heldLife2(DW, a); const e = events(h.w);
  ok(h.seen === 1 && !!h.w.held() && gateOf(e.r1) && e.r1.held === true && e.m1 === false && gateOf(e.f1) && e.f1.held === true && a.open().length === 1 && a.open()[0].id === a.itemId && fs.readFileSync(a.file, 'utf8') === a.bytes
    && h.lines.filter((l) => /waits — the record of the machines' agent updates could not be read \(EIO\)/.test(l)).length === 1 && JSON.stringify(h.w.rowOf('host-dial-HB1')) === JSON.stringify({ held: 'EIO' }),
    'HELD (a placed EIO of the read): every update event changes NOTHING now — the item filed before stays the one open item, the bytes on disk byte for byte after every writer was asked, said once; the row reader answers «held» by name', { open: a.open().map((i) => i.text), row: h.w.rowOf('host-dial-HB1') });
  ok(alerted.length === 1 && alerted[0][0] === 'upgrade-pushed' && alerted[0][1] === 'host-dial-HB3', 'HELD: a push that began files its URGENT alert AT ONCE (its own store, device-alerts) — only its deadline waits for this record', alerted);
  ok(verdictOf(/could not be read/.test(h.w.heldWords() || '')), `HELD: its words name what waits («${h.w.heldWords()}»)`);
  const n0 = h.bc.seq.length;   // r5950: the broadcasts before the lift are not the lift's
  const lifted = await h.w.readAgain();
  const g = h.w.gone();
  ok(lifted === true && !h.w.held() && a.open().length === 1 && gateOf(/^HB4 REFUSED an agent update \(2\.369\.199 → 2\.369\.201\)/.test(a.open()[0].text)) && a.open()[0].urgency === 'urgent' && !g['host-dial-HB2'] && gateOf(g['host-dial-HB3']) && g['host-dial-HB3'].pending === true && !h.w.ledger()['host-dial-HB1'] && alerted.length === 1
    && verdictOf(h.lines.some((l) => /the record reads again — 5 event\(s\) that came while it could not be read judged now/.test(l))),
    'LIFTED: the events that came while held are OWED and judged in their order — the newer give-up superseded the old item and the landed update resolved it, the refusal filed its URGENT item (the one item open), the device that answered has no deadline left, the push that began has its deadline (its alert not filed twice)', { open: a.open().length, gone: Object.keys(g), lines: h.lines.filter((l) => /reads again/.test(l)) });
  // r5950 (lane lg-remote-hardening, the write side's round): THE LIFT's BROADCASTS come AFTER the owed events are judged — each event
  // judged at the lift may broadcast too, and the lift's own one comes last: no broadcast of the lift comes before the replay's own line
  // (none reads the record half judged), and the last reads what the replay left
  const REPLAY5 = /the record reads again — 5 event\(s\) that came while it could not be read judged now/;
  const afterReplay = (seq, from, lines) => { const at = lines.findIndex((l) => REPLAY5.test(l)), B = seq.slice(from); return { at, n: B.length, ok: at >= 0 && B.length >= 1 && B.every((b) => b.line > at), last: B.length ? B[B.length - 1].row : undefined }; };
  const ar = afterReplay(h.bc.seq, n0, h.lines);
  ok(gateOf(ar.ok) && JSON.stringify(ar.last) === JSON.stringify(h.w.rowOf('host-dial-HB1')), 'LIFTED: every broadcast of the lift comes AFTER the owed events are judged (none before the replay\'s own line), and the last one reads what the replay left', ar);
  h.w.stop();
  // RED: a copy that DROPS the owed events (the lift judges nothing that came meanwhile) — the landed update's item stays open for good
  // and the re-dialed device keeps its deadline (it would be told «stopped answering»)
  const OSRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const Drop = MH.load('src/server/device-upgrade-watch.js', editAnchor(OSRC, 'heldUntil = now(); replayOwed(); try { bcast(); }', 'heldUntil = now(); try { bcast(); }', 'src/server/device-upgrade-watch.js'), 'owed-dropped');
  const d = await lifeOne(); const dh = heldLife2(Drop, d); events(dh.w); await dh.w.readAgain();
  ok(d.open().length === 1 && gateOf(dh.w.gone()['host-dial-HB2']) && dh.w.gone()['host-dial-HB2'].pending === true, 'RED: a copy that drops what came during the hold — the landed update\'s item stays open, the device that answered keeps its deadline', { open: d.open().length });
  dh.w.stop();
  // RED (r4775's page, lens three): a copy that skips a refusal met during the hold WITHOUT owing it — its urgent item never filed
  const NoR = MH.load('src/server/device-upgrade-watch.js', editAnchor(OSRC, "heldNow('a refused update', () => refused(arguments[0]))", "heldNow('a refused update')", 'src/server/device-upgrade-watch.js'), 'refused-unowed');
  const rr = await lifeOne(); const rrh = heldLife2(NoR, rr); events(rrh.w); await rrh.w.readAgain();
  ok(!rr.open().some((i) => /^HB4 REFUSED/.test(i.text)), 'RED: a copy that skips a refusal met during the hold without owing it — the refusal\'s urgent item is never filed (the LIFTED leg above would go red)', rr.open().map((i) => i.text));
  rrh.w.stop();
  // r4775 (主开发's should): THE LIFT BROADCASTS after the owed events — while held every row answers «held» (its «update failed» line
  // off an open machines list); a lift that owes nothing would leave the list so until some later change
  const q = await lifeOne(); const qh = heldLife2(DW, q); const q0 = qh.bc.n; await qh.w.readAgain();
  ok(q0 === 0 && qh.bc.n === 1 && !!qh.bc.row && qh.bc.row.to === '2.369.201' && qh.bc.row.lost === 'commands',
    'LIFTED with nothing owed: the lift BROADCASTS once, and at that broadcast the row reads the record again (from → to, what no longer works) — an open machines list gets its «update failed» line back at once', qh.bc);
  qh.w.stop();
  const NoB = MH.load('src/server/device-upgrade-watch.js', editAnchor(OSRC, 'replayOwed(); try { bcast(); } catch { } } });', 'replayOwed(); } });', 'src/server/device-upgrade-watch.js'), 'lift-silent');   // stale-pins: kept (the red copy's own text)
  const qb = await lifeOne(); const qbh = heldLife2(NoB, qb); await qbh.w.readAgain();
  ok(qbh.bc.n === 0, 'RED: a copy whose lift does not broadcast — a lift that owes nothing tells no open page (each row stays without its line)', qbh.bc);
  qbh.w.stop();
  // RED «lift-before-replay» (r5950): a copy whose lift broadcasts BEFORE it judges the owed events — that broadcast reads the record
  // as loaded with nothing replayed (an open machines list drawn from it until the next change)
  const BcFirst = MH.load('src/server/device-upgrade-watch.js', editAnchor(OSRC, 'replayOwed(); try { bcast(); } catch { } } });', 'try { bcast(); } catch { } replayOwed(); } });', 'src/server/device-upgrade-watch.js'), 'lift-before-replay');   // stale-pins: kept (the red copy's own text)
  const ob = await lifeOne(); const obh = heldLife2(BcFirst, ob); events(obh.w); const ob0 = obh.bc.seq.length; await obh.w.readAgain();
  const arx = afterReplay(obh.bc.seq, ob0, obh.lines);
  ok(arx.at >= 0 && !arx.ok, 'RED «lift-before-replay»: a lift that broadcasts before it judges the owed events — a broadcast of the lift comes before the replay\'s line (the LIFTED order leg above would go red)', arx);
  obh.w.stop();
  // r4775's page (lens three): THE SILENCE COUNTS FROM THE LIFT — a deadline armed before a hold longer than goneAfterMs is not judged
  // on the hold's minutes (a fake clock): the first sweep after the lift files nothing; RED: a copy whose lift leaves the silence's start
  const silence = async (Mod) => { let clock = 2_000_000; const GA = 5 * 60e3, dir = fs.mkdtempSync(path.join(SCR, 'hu-'));
    const todos = new UserTodoManager({ dataDir: dir, now: () => clock });
    const mk = (M) => M.create({ userTodos: todos, dataDir: dir, log: () => { }, now: () => clock, tickMs: 0, goneAfterMs: GA });
    const w0 = mk(DW); w0.begun({ hostKey: 'host-dial-HC1', machine: 'HC1', from: '2.369.199', to: '2.369.201' }); await w0.whenWritten(); w0.stop();
    clock += 60e3; const pr = placeReads(path.join(dir, 'device-upgrades.json')); let w = null; try { w = mk(Mod); } finally { pr.restore(); }
    const held = !!w.held(); clock += GA + 60e3; await w.readAgain(); clock += 1000; const swept = w.sweep();
    const open = todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines').length, g = w.gone()['host-dial-HC1']; w.stop();
    return { held, swept, open, pending: !!(g && g.pending) }; };
  const s1 = await silence(DW);
  ok(gateOf(s1.held) && s1.swept === false && s1.open === 0 && verdictOf(s1.pending), 'LIFTED after a hold longer than the deadline: the first sweep files nothing — the device\'s silence counts from the lift, its deadline still armed', s1);
  const NoU = MH.load('src/server/device-upgrade-watch.js', editAnchor(OSRC, 'heldSaid = false; heldUntil = now(); replayOwed();', 'heldSaid = false; replayOwed();', 'src/server/device-upgrade-watch.js'), 'silence-from-start');
  const s2 = await silence(NoU);
  ok(s2.swept === true && s2.open === 1, 'RED: a copy whose lift leaves the silence\'s start — the first sweep after the lift tells the person a device stopped answering, on the hold\'s minutes', s2);
  // TORN: kept aside ONCE (byte for byte), the ledger then empty — the same stuck update re-filed is the SAME item in For you (its words)
  const t0 = await lifeOne(); const TORN = t0.bytes.slice(0, 30); fs.writeFileSync(t0.file, TORN);
  const tw = DW.create({ userTodos: t0.todos, dataDir: t0.dir, log: () => { }, tickMs: 0 });
  for (let i = 0; i < 200 && tw.held(); i++) await sleep(10);
  const rt = tw.stuck(S);
  const copies = fs.readdirSync(t0.dir).filter((n) => n.startsWith('device-upgrades.json.corrupt-'));
  ok(!tw.held() && copies.length === 1 && fs.readFileSync(path.join(t0.dir, copies[0]), 'utf8') === TORN && t0.open().length === 1 && t0.open()[0].id === t0.itemId && gateOf(rt) && !rt.held,
    'TORN: the bytes kept aside once beside the store, byte for byte; the ledger empty — the same stuck update re-filed is the SAME item in For you, never a second', { copies, open: t0.open().length });
  tw.stop();
  // RED: the tip's read (blind to the hold: a failed read taken as a first run) — the empty ledger is written over the file (the old
  // version's record lost). Form A's key keeps ONE item a machine: the newer version takes it in place (the release filed a second)
  const RSRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const Rel = MH.load('src/server/device-upgrade-watch.js', editAnchor(RSRC, "    if (hold.start(a) === 'data') load(a.value); }\n", "    if (a.state === 'data') load(a.value); }\n", 'src/server/device-upgrade-watch.js'), 'tip-read');
  const r = await lifeOne(Rel); const rh = heldLife(Rel, r); rh.w.stuck({ ...S, to: '2.369.203' }); await rh.w.whenWritten(); rh.w.stop();   // a NEWER version gave up, read over an empty ledger
  ok(fs.readFileSync(r.file, 'utf8') !== r.bytes && r.open().length === 1 && /could not update to 2\.369\.203 yet/.test(r.open()[0].text), 'RED: the tip\'s read (a failed read taken as a first run) — the ledger written over the file while it could not be read (the older record lost); the key keeps ONE item a machine, taken by the newer version in place', r.open().map((i) => i.text));
  for (const c of copiesCensus(MH.files, MH.dir, REPO, { minCopies: 1, label: 'mutant-copy (device-upgrades held): ' })) ok(verdictOf(c.pass), c.name, c.detail);
}
console.log('— B-574d (主开发 r4760): device-upgrades.json is THE STORE WRITER\'s — no write on the loop; on disk after its write; a restart reads what is owed —');
{
  const MWr = mutantCopies('dus-writer', REPO);
  const USRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  /** the main thread's synchronous writes of the ledger (its temp or the file) while `fn` runs — to its end, its awaits too. r5950 (lane
   *  lg-remote-hardening, the write side's round): EVERY synchronous door that writes or renames, never two calls — a write of the path
   *  (writeFileSync, appendFileSync, truncateSync), an open of it for writing and that fd's writes, syncs and truncates (openSync →
   *  writeSync / writevSync / fsyncSync / fdatasyncSync / ftruncateSync), a copy or a rename onto it (copyFileSync, cpSync, renameSync);
   *  fd-close's renameSynced goes through these. `twoCalls` = the release's watch (writeFileSync + renameSync only), for its red */
  const syncWrites = async (file, fn, { twoCalls = false } = {}) => { const f = path.resolve(file), real = {}, hits = [], fds = new Set();
    const ours = (p) => typeof p === 'string' && path.resolve(p).startsWith(f);
    const forWrite = (fl) => fl !== undefined && fl !== null && (typeof fl === 'number' ? (fl & 3) !== 0 : !['r', 'rs', 'sr'].includes(String(fl)));
    const byPath = (a) => (ours(a[0]) ? path.basename(a[0]) : typeof a[0] === 'number' && fds.has(a[0]) ? 'its fd' : null);
    const byFd = (a) => (typeof a[0] === 'number' && fds.has(a[0]) ? 'its fd' : null);
    const onto = (a) => (ours(a[1]) ? path.basename(a[1]) : null);
    const DOORS = twoCalls ? { writeFileSync: byPath, renameSync: onto }
      : { writeFileSync: byPath, appendFileSync: byPath, truncateSync: byPath, writeSync: byFd, writevSync: byFd, fsyncSync: byFd, fdatasyncSync: byFd, ftruncateSync: byFd, copyFileSync: onto, cpSync: onto, renameSync: onto };
    for (const [k, judge] of Object.entries(DOORS)) { real[k] = fs[k]; fs[k] = function (...a) { const why = judge(a); if (why) hits.push(k + ' ' + why); return real[k].apply(this, a); }; }
    if (!twoCalls) { real.openSync = fs.openSync; fs.openSync = function (p, fl, ...a) { const fd = real.openSync.call(this, p, fl, ...a); if (ours(p) && forWrite(fl)) { fds.add(fd); hits.push('openSync ' + path.basename(p)); } return fd; }; }
    try { await fn(); } finally { for (const k of Object.keys(real)) fs[k] = real[k]; } return hits; };
  const life = async (Mod, watch = {}) => { const a = world(Mod); const file = path.join(a.dir, 'device-upgrades.json');
    let written = null;   // the main thread watched from the events to the landing (the writer's own thread writes)
    const hits = await syncWrites(file, async () => { a.w.stuck({ hostKey: 'host-dial-WR1', machine: 'WR1', from: '2.369.199', to: '2.369.201', ...WIN }); a.w.begun({ hostKey: 'host-dial-WR2', machine: 'WR2', from: '2.369.199', to: '2.369.201' }); written = await a.w.whenWritten(); }, watch);
    let disk = null; try { disk = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { } a.w.stop(); return { hits, written, disk }; };
  const L = await life(DW);
  ok(L.hits.length === 0 && L.written === true && !!L.disk && gateOf(L.disk.devices['host-dial-WR1']) && L.disk.devices['host-dial-WR1'].to === '2.369.201' && gateOf(L.disk.gone['host-dial-WR2']) && L.disk.gone['host-dial-WR2'].pending === true,
    'WRITTEN OFF THE LOOP: a stuck update and a push that began write NOTHING on the main thread from the event to the landing (no temp, no rename) — the record is on disk after whenWritten(), both in it', { hits: L.hits, written: L.written });
  const Rel = MWr.load('src/server/device-upgrade-watch.js', editAnchor(USRC, "    try { SW().dirty(file, { name: 'device-upgrades.write', mode: 0o600, produce: () => JSON.stringify({ version: 1, devices: ledger, gone, cures, tries }, null, 2) }); }\n", "    try { const tmp = file + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ version: 1, devices: ledger, gone, cures, tries }, null, 2), { mode: 0o600 }); fs.renameSync(tmp, file); }\n", 'src/server/device-upgrade-watch.js'), 'release-save');   // stale-pins: kept (the red copy's own text: the release's save)
  const R = await life(Rel);
  ok(R.hits.length >= 2, 'RED: the release\'s save (an unsynced temp written and renamed ON THE LOOP) — the main thread\'s writes are seen', R.hits);
  // RED «in-place-on-loop» (r5950): a save that opens the file for writing and writes its fd ON THE LOOP — no writeFileSync, no rename:
  // every door sees it; the release's two-call watch read it as no write at all
  const InPlace = MWr.load('src/server/device-upgrade-watch.js', editAnchor(USRC, "    try { SW().dirty(file, { name: 'device-upgrades.write', mode: 0o600, produce: () => JSON.stringify({ version: 1, devices: ledger, gone, cures, tries }, null, 2) }); }\n", "    try { const fd = fs.openSync(file, 'w', 0o600); try { fs.writeSync(fd, JSON.stringify({ version: 1, devices: ledger, gone, cures, tries }, null, 2)); } finally { fs.closeSync(fd); } }\n", 'src/server/device-upgrade-watch.js'), 'in-place-on-loop');   // stale-pins: kept (the red copy's own text)
  const IP = await life(InPlace), IP2 = await life(InPlace, { twoCalls: true });
  ok(gateOf(IP.hits.some((h) => h.startsWith('openSync'))) && gateOf(IP.hits.some((h) => h.startsWith('writeSync'))) && IP2.hits.length === 0, 'RED «in-place-on-loop»: a save that opens the ledger for writing and writes its fd on the loop is seen by the doors (openSync, writeSync) — the release\'s two-call watch saw no write', { every: IP.hits, twoCalls: IP2.hits });
  // A SECOND WATCH IN ONE PROCESS (a suite's restart) reads what the writer still OWES the file — a stand-in writer that holds every
  // write (nothing lands); RED: a copy whose read takes the file only
  const restart = (Mod) => { const dir = fs.mkdtempSync(path.join(SCR, 'rs-')), todos = new UserTodoManager({ dataDir: dir }), owedBy = new Map();
    const writer = { dirty: (f, o) => { owedBy.set(f, o.produce); }, owed: (f) => (owedBy.has(f) ? owedBy.get(f)() : null), durable: () => Promise.resolve(true) };
    const w1 = Mod.create({ userTodos: todos, dataDir: dir, log: () => { }, tickMs: 0, writer }); w1.stuck({ hostKey: 'host-dial-RS1', machine: 'RS1', from: '2.369.199', to: '2.369.201', ...WIN }); w1.stop();
    const w2 = Mod.create({ userTodos: todos, dataDir: dir, log: () => { }, tickMs: 0, writer }); const row = w2.rowOf('host-dial-RS1'), onDisk = fs.existsSync(path.join(dir, 'device-upgrades.json')); w2.stop(); return { row, onDisk }; };
  const rs = restart(DW);
  ok(!rs.onDisk && !!rs.row && rs.row.to === '2.369.201', 'A SECOND WATCH IN ONE PROCESS (a suite\'s restart) reads what the writer still OWES the file — nothing on disk yet, the row there', rs);
  const NoOwed = MWr.load('src/server/device-upgrade-watch.js', editAnchor(USRC, 'const owedBytes = owedNow(); if (owedBytes != null) read = { text: owedBytes }; else try {', 'try {', 'src/server/device-upgrade-watch.js'), 'no-owed-read');
  const rx = restart(NoOwed);
  ok(!rx.onDisk && rx.row === null, 'RED: a copy whose read takes the file only — the restarted watch has no record of the update that gave up (until the writer lands)', rx);
  for (const c of copiesCensus(MWr.files, MWr.dir, REPO, { minCopies: 1, label: 'mutant-copy (device-upgrades writer): ' })) ok(verdictOf(c.pass), c.name, c.detail);
}
// device-update unit 3 — THE OWNER's FORM A (2026-12-21, 主开发 r14914): (2) ONE item a machine, filed at the THIRD failed try of a version,
// re-worded IN PLACE at each later one, «stopped» at the schedule's end, gone by itself at the version — through the REAL client
// (`_tryFailed`, its record on a stand-in store and clock), the REAL watch and the REAL list; (3) + (4) THE CENSUS OF THE WORDS: every
// closed code word a try can write has its sentence, every closed refusal of the press its own, each in three languages, no code word
// shown. RED: copies without the re-wording (the client's, the watch's); the census over one code more and one row less.
console.log('— device-update unit 3: the owner\'s form A — the machine\'s ONE item, the census of its words —');
{
  const { DeviceManager, TRY_CODES, UPDATE_PRESS_REFUSALS } = require('../src/agentd/client.js');
  const FA = require('../src/foryou-actions.js');
  const ZH = (await import('../src/lib/i18n-zh.js')).default, JA = (await import('../src/lib/i18n-ja.js')).default;
  const MARKS = [120000, 15 * 60000, 60 * 60000, 6 * 3600000, 24 * 3600000];
  let clock = 1_900_000_000_000;
  const C = { now: () => clock, setTimeout: () => ({ unref() { } }), clearTimeout: () => { } };   // no mark fires here: each try's end is handed by the leg
  // one ROAD of one machine (its own record — `road` is its hello key); `w` / `todos` / `dir` shared = the machine's other road
  const lifeA = (DM = DeviceManager, Watch = DW, { road = 'dev:FA', hostKey = 'host-dial-FA', machine = 'FA', w: W0 = null, todos: T0 = null, dir: D0 = null, todosOpts = {}, lines = null } = {}) => {
    const dir = D0 || fs.mkdtempSync(path.join(SCR, 'fa-')), todos = T0 || new UserTodoManager({ dataDir: dir, ...todosOpts });
    const wlog = (l) => { if (lines) lines.push(String(l)); };
    const S = { w: W0 || Watch.create({ userTodos: todos, dataDir: dir, log: wlog, tickMs: 0 }) };
    const said = [], store = new Map(), ledger = { get: (k) => store.get(k), set: (k, r) => { store.set(k, r); } };
    const dm = new DM({ dataDir: dir, bundlePath: path.join(dir, 'none.js'), version: '1.1.1', log: () => { }, journal: () => { }, helloKey: road, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null },
      upgradeLedger: ledger, upgradeMarks: MARKS, upgradeClock: C, onUpgradeStuck: (from, to, info) => { said.push(info); S.w.stuck({ ...(info || {}), hostKey, machine, from, to }); } });
    const open = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines');
    const all = () => todos._state.items.filter((t) => t.sessionKey === 'machines');
    // one try: its start counts it (the record's tries), its end the closed word the leg names
    const fail = (code, to = '9.9.9') => { const led = store.get(to) || {}; store.set(to, { ...led, tries: (Number(led.tries) || 0) + 1 }); clock += 1000; dm._tryFailed(Object.assign(new Error(code), { code }), { from: '0.0.1', expected: to, info: WIN }); };
    const restart = () => { S.w.stop(); S.w = Watch.create({ userTodos: todos, dataDir: dir, log: wlog, tickMs: 0 }); };   // a hub restart: the record is read again (what the writer still owes, else the file)
    return { get w() { return S.w; }, todos, dir, dm, open, all, fail, said, store, restart, hostKey };
  };
  const A = lifeA();
  A.fail('link-lost'); A.fail('link-lost');
  const at2 = A.open().length;
  A.fail('link-lost');
  const o3 = A.open(), it3 = o3[0];
  ok(at2 === 0 && o3.length === 1 && it3.text === "FA's agent could not update to 9.9.9 yet" && gateOf(/^Tried 3 times\. The last try: the connection dropped during the update\.$/m.test(it3.detail)) && gateOf(/^It tries again by itself at \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z, or when the machine next connects after that\.$/m.test(it3.detail))
    && verdictOf(it3.i18n.detail[1].params.when.at === A.store.get('9.9.9').nextAt),
    `FA-1: NOTHING at the first two failed tries (${at2}); at the THIRD the machine's ONE item — the card's title, the tries, the cause in words, the next try at the record's own time`, { at2, it3 });
  ok(gateOf(!!it3.action) && it3.action.type === DW.AGENT_UPDATE_TYPE && it3.action.hostId === 'host-dial-FA' && it3.itemKey === 'agent-update:host-dial-FA' && gateOf(FA.ROW_OF[DW.AGENT_UPDATE_TYPE].producer === 'src/server/device-upgrade-watch.js')
    && verdictOf(JSON.stringify(FA.buttonsOf(DW.AGENT_UPDATE_TYPE).map((b) => [b.answer, b.label, b.door])) === JSON.stringify([['retry', 'Try once more', 'agent-update']])),
    'FA-2: the item carries its machine\'s press door — ONE button «Try once more» (the card\'s «再试一次»), the For-you row of its type', { action: it3.action, buttons: FA.buttonsOf(DW.AGENT_UPDATE_TYPE) });
  A.fail('transfer-stalled');
  const o4 = A.open();
  ok(o4.length === 1 && o4[0].id === it3.id && gateOf(/^Tried 4 times\. The last try: the machine stopped taking the update part way, its connection stuck\.$/m.test(o4[0].detail)) && gateOf(o4[0].text === it3.text) && verdictOf(A.w.rowOf('host-dial-FA').trying === true),
    'FA-3: a LATER failed try re-words that ONE item in place (the same id): the tries, the new cause — never a second item; the machine\'s row says it tries again by itself (round 396 W5)', o4.map((i) => [i.id, i.detail]));
  // round 396 W1: a hello BEFORE the next try's time tries nothing (the words say «or when the machine next connects AFTER that»)
  const led4 = A.dm._ledgerRead('9.9.9');
  ok(A.dm._tryDue(led4, led4.nextAt - 1) === false && A.dm._tryDue(led4, led4.nextAt) === true, 'W1: a connect before the time shown tries nothing; at the time (or a connect after it) it tries — as the words say', led4);
  A.fail('link-lost'); A.fail('landing-silent');
  const o6 = A.open(), last = A.said[A.said.length - 1];
  ok(o6.length === 1 && o6[0].id === it3.id && o6[0].text === "Stopped updating FA's agent" && gateOf(last.final === true) && gateOf(/^Tried 6 times\. The last try: the machine took the whole update but never said whether it installed it\.$/m.test(o6[0].detail)) && gateOf(o6[0].i18n.detail.length === 2) && gateOf(JSON.stringify(o6[0].action) === JSON.stringify(it3.action)) && verdictOf(!('trying' in A.w.rowOf('host-dial-FA'))),
    'FA-4: at the schedule\'s end (the last mark failed) the SAME item says «Stopped updating FA\'s agent» — its button kept, no next try said; the machine\'s row keeps the release\'s words (rerun the install command)', { said: A.said, item: o6[0] });
  ok(A.w.matched({ hostKey: 'host-dial-FA', version: '9.9.9' }) === true && A.open().length === 0 && A.todos.get(it3.id).status === 'done' && A.todos.get(it3.id).resolvedBy === DW.RESOLVED_BY,
    'FA-5: the machine stands at the version — the item goes by itself (the watch\'s own word)', A.todos.get(it3.id));
  const L = lifeA(); L.w.stuck({ hostKey: 'local', machine: 'hub', from: '0.0.1', to: '9.9.9', tries: 3, code: 'landing-error', nextAt: clock + 60000 });
  ok(L.open().length === 1 && !L.open()[0].action, 'FA-6: the hub\'s own agent (it updates with the hub) — its item has no press door', L.open());
  // FA-7 (the lane's point (a), round 396: TRUE where nothing tries again by itself): a code OFF the schedule (the release's road) — its
  // third failed try IS the end: the item is filed already «stopped», its tried line and its button, no next-try line; no later hello tries
  const P = lifeA(); P.fail('not-converged'); P.fail('not-converged'); P.fail('not-converged');
  const p7 = P.open(), ledP = P.dm._ledgerRead('9.9.9');
  ok(p7.length === 1 && p7[0].text === "Stopped updating FA's agent" && gateOf(/^Tried 3 times\. The last try: the machine installed it but came back at the old version\.$/m.test(p7[0].detail)) && gateOf(!/tries again/.test(p7[0].detail)) && gateOf(!!p7[0].action) && gateOf(P.dm._tryDue(ledP, clock + 30 * 86400e3) === false) && verdictOf(!('trying' in P.w.rowOf('host-dial-FA'))),
    'FA-7: a code off the schedule (not-converged) — filed at its third try already «Stopped updating FA\'s agent», its cause, its button, no next try; no later hello tries (a month on)', { item: p7[0], led: ledP });
  // THE FOUR CASES the round read true and no leg held (round 396 S5)
  { // (1) a DISMISSED item stays dismissed through every later failed try — never re-worded, never «stopped» on it, never a second item
    const D1 = lifeA(); for (let k = 0; k < 3; k++) D1.fail('link-lost');
    const id = D1.open()[0].id, words = D1.todos.get(id).detail; D1.todos.setStatus(id, 'dismissed', 'user');
    for (let k = 0; k < 3; k++) D1.fail('link-lost');
    ok(D1.open().length === 0 && D1.all().length === 1 && D1.todos.get(id).status === 'dismissed' && D1.todos.get(id).detail === words && verdictOf(D1.said[D1.said.length - 1].final === true),
      'CASE 1: a dismissed item stays dismissed through the later failed tries to the end — not re-worded, not «stopped», no second item (as at the release)', D1.all());
    // (2) a NEWER version re-opens the machine's same keyed item (a dismissed one too) as a new filing
    for (let k = 0; k < 3; k++) D1.fail('link-lost', '9.9.10');
    const o2 = D1.open();
    ok(o2.length === 1 && o2[0].id === id && D1.all().length === 1 && verdictOf(/could not update to 9\.9\.10 yet/.test(o2[0].text)),
      'CASE 2: a newer version fails three times — the machine\'s SAME item (its key) opens again with the newer words, never a second', D1.all().map((i) => [i.id, i.status, i.text]));
  }
  { // (3) a HUB RESTART between two tries: the record's item id is read back — the next failed try re-words it, never files twice
    const R3 = lifeA(); for (let k = 0; k < 3; k++) R3.fail('link-lost');
    const id = R3.open()[0].id; R3.restart(); R3.fail('transfer-stalled');
    ok(R3.open().length === 1 && R3.all().length === 1 && R3.open()[0].id === id && verdictOf(/^Tried 4 times\./.test(R3.open()[0].detail)),
      'CASE 3: a hub restart between the third and the fourth failed try — the fourth re-words the SAME item', R3.all().map((i) => [i.id, i.detail]));
  }
  // (4) TWO ROADS of one machine (round 396 W4): each keeps its own record; ONE item; «stopped» only once EVERY road that told it stopped
  const twoRoads = (Watch = DW) => {
    const S1 = lifeA(DeviceManager, Watch, { road: 'host:host-dial-TR', hostKey: 'host-dial-TR', machine: 'TR' });
    const D2 = lifeA(DeviceManager, Watch, { road: 'dev:TR', hostKey: 'host-dial-TR', machine: 'TR', w: S1.w, todos: S1.todos, dir: S1.dir });
    for (let k = 0; k < 3; k++) S1.fail('link-lost');      // the ssh road: in its marks, still trying
    for (let k = 0; k < 3; k++) D2.fail('not-converged');  // the dial road: off the schedule, stopped at its third
    const mid = S1.open().map((i) => i.text);
    for (let k = 0; k < 3; k++) S1.fail('link-lost');      // the ssh road's last mark fails: now every road has stopped
    return { mid, end: S1.open().map((i) => i.text), all: S1.all().length };
  };
  const tr = twoRoads();
  ok(tr.all === 1 && tr.mid.length === 1 && tr.mid[0] === "TR's agent could not update to 9.9.9 yet" && verdictOf(tr.end.length === 1 && tr.end[0] === "Stopped updating TR's agent"),
    'CASE 4 (W4): two roads, ONE item — the dial road stopped while the ssh road still tries: «yet», never «stopped»; once both stopped: «Stopped updating TR\'s agent»', tr);
  // round 398 W4: TWO ROADS THROUGH THE REAL WIRING — a GRADUATED host (an ssh row with a device id): its ssh road's manager built by the
  // REAL hosts.js (H.device, its connect stood in), its record mirrored through the watch's door as production mirrors it; its dial road
  // as dial-pairing names it (its stuck line pinned word for word). (1) each road names ITS OWN record: two roads in the record, never
  // one; (2) the dial road stops while the ssh road is at its SECOND try (it has not told the item): «yet»; then the ssh road's tries to
  // its end: «stopped». RED: a hosts copy whose ssh road reports its hello key (the dial road's name); a watch that reads no mirrored road.
  const { HostManager: HMreal } = require('../src/hosts.js');
  const DPSRC = fs.readFileSync(path.join(REPO, 'src/server/dial-pairing.js'), 'utf8');
  const DIAL_STUCK = "hosts.onAgentUpgrade?.('stuck', { ...(info || {}), hostKey: h ? h.id : 'host-dial-' + deviceId, machine: (h && h.name) || deviceId, from, to, road: 'dev:' + deviceId, deviceId, ...(h ? {} : { unlisted: true }) });";
  const realRoads = async (HM = HMreal, Watch = DW, tag = 'tip') => {
    const dir = fs.mkdtempSync(path.join(SCR, 'gr-' + tag + '-')), H = new HM({ dataDir: dir });
    const id = H.add({ name: 'studio', host: 'studio.example', user: 'u' }), dev = H.graduateDial(id).deviceId;
    H.agentdDeps = { ensureAgentdOnHost: async () => { }, bundlePath: path.join(dir, 'none.js'), version: '1.1.1', agentdHostToken: () => 'vsht_x' };
    H._armDirtyPush = () => { };
    const todos = new UserTodoManager({ dataDir: dir }), w = Watch.create({ userTodos: todos, dataDir: dir, log: () => { }, tickMs: 0 });
    H.onAgentUpgrade = (e, f) => w.onAgentUpgrade(e, f);
    const orig = DeviceManager.prototype.connect; DeviceManager.prototype.connect = async function () { return {}; };
    let ssh = null; try { ssh = await H.device(id); } finally { DeviceManager.prototype.connect = orig; }
    const mirror = (k) => ({ get: (x) => H.onAgentUpgrade('tries-get', { key: x }), set: (x, r) => H.onAgentUpgrade('tries-set', { key: x, rec: r }) });
    const dial = new DeviceManager({ dataDir: dir, bundlePath: path.join(dir, 'none.js'), version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:' + dev, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null },
      upgradeLedger: DW.ledgerFor('dev:' + dev, { store: mirror() }),
      onUpgradeStuck: (from, to, info) => { const deviceId = dev, hosts = H; const h = hosts.findByDeviceId(deviceId); hosts.onAgentUpgrade?.('stuck', { ...(info || {}), hostKey: h ? h.id : 'host-dial-' + deviceId, machine: (h && h.name) || deviceId, from, to, road: 'dev:' + deviceId, deviceId, ...(h ? {} : { unlisted: true }) }); } });
    const failOn = (dm, code) => { const L0 = dm._upgradeLedger, led = L0.get('9.9.9') || {}; L0.set('9.9.9', { ...led, tries: (Number(led.tries) || 0) + 1 }); dm._tryFailed(Object.assign(new Error(code), { code }), { from: '0.0.1', expected: '9.9.9', info: WIN }); };
    const open = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines');
    failOn(ssh, 'link-lost'); failOn(ssh, 'link-lost');                                    // the ssh road at its second try: it has told nothing
    for (let k = 0; k < 3; k++) failOn(dial, 'not-converged');                             // the dial road stops at its third
    const atTwo = open().map((i) => i.text);
    failOn(ssh, 'link-lost');                                                              // the ssh road's third: it tells
    const roads = Object.keys((w.ledger()[id] || {}).roads || {}).sort();
    for (let k = 0; k < 3; k++) failOn(ssh, 'link-lost');                                  // …to its last mark
    const end = open().map((i) => i.text);
    try { ssh.stop(); } catch { } w.stop();
    return { id, dev, atTwo, roads, end, items: todos._state.items.filter((t) => t.sessionKey === 'machines').length };
  };
  const rr = await realRoads();
  ok(DPSRC.includes(DIAL_STUCK) && rr.items === 1 && rr.atTwo.length === 1 && rr.atTwo[0] === "studio's agent could not update to 9.9.9 yet" && JSON.stringify(rr.roads) === JSON.stringify(['dev:' + rr.dev, 'host:' + rr.id].sort()) && verdictOf(rr.end.length === 1 && rr.end[0] === "Stopped updating studio's agent"),
    'W4 THROUGH THE REAL WIRING (round 398): a graduated host — (2) the dial road stopped while the ssh road is at its second try: «yet»; (1) each road names its own record (dev:<device id>, host:<row id>: two roads, never one); both stopped: «stopped» — ONE item', rr);
  const HSRC2 = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8'), WSRC0 = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const MG = mutantCopies('dusfa-roads', REPO);
  const HelloRoad = MG.load('src/hosts.js', editAnchor(HSRC2, "{ ...(info || {}), road: 'host:' + id, deviceId: h.deviceId || null, hostKey: id,", "{ ...(info || {}), deviceId: h.deviceId || null, hostKey: id,", 'src/hosts.js'), 'hello-road').HostManager;
  const rh = await realRoads(HelloRoad, DW, 'red-hello');
  ok(JSON.stringify(rh.roads) === JSON.stringify(['dev:' + rh.dev]), 'RED (a hosts copy whose ssh road reports its hello key): the two roads collapse into one — the leg above would go red', rh);
  const NoMirror = MG.load('src/server/device-upgrade-watch.js', editAnchor(WSRC0, 'const open = [...Object.values(roads).filter((r) => !r.final), ...quiet],', 'const open = [...Object.values(roads).filter((r) => !r.final)],', 'src/server/device-upgrade-watch.js'), 'no-mirror');
  const rn = await realRoads(HMreal, NoMirror, 'red-mirror');
  ok(rn.atTwo.length === 1 && rn.atTwo[0] === "Stopped updating studio's agent", 'RED (a watch that reads no mirrored road): the dial road stopped while the ssh road is at its second try reads «stopped» — the leg above would go red', rn);
  // round 396 M1: A REMOVED MACHINE's ITEM GOES — the watch's door, then through the REAL hosts.remove (its wiring)
  {
    const M1 = lifeA(DeviceManager, DW, { road: 'dev:RM' , hostKey: 'host-dial-RM', machine: 'RM' });
    for (let k = 0; k < 3; k++) M1.fail('link-lost');
    M1.w.noteTries({ key: 'dev:RM', rec: { expected: '9.9.9', tries: 3 } }); M1.w.noteTries({ key: 'host:host-dial-RM', rec: { expected: '9.9.9', tries: 1 } }); DW.ledgerFor('dev:RM').set('9.9.9', { tries: 3 });
    const id = M1.open()[0].id, r = M1.w.removed({ hostKey: 'host-dial-RM', deviceId: 'RM' });
    ok(r === true && M1.open().length === 0 && M1.todos.get(id).status === 'done' && M1.todos.get(id).resolvedBy === DW.RESOLVED_BY && M1.w.rowOf('host-dial-RM') === null && !M1.w.tries()['dev:RM'] && !M1.w.tries()['host:host-dial-RM'] && verdictOf(DW.ledgerFor('dev:RM').get('9.9.9') === null),
      'M1: a machine removed — its item retracted by the hub, its record, its roads\' try records (the record\'s and the memory\'s) dropped', { all: M1.all(), tries: M1.w.tries() });
    const { HostManager } = require('../src/hosts.js');
    const hd = fs.mkdtempSync(path.join(SCR, 'rm-hosts-')), H = new HostManager({ dataDir: hd });
    H.setDialToken('rmh', 'r'.repeat(64));
    const hr = H.findByDeviceId('rmh');
    const W2 = lifeA(DeviceManager, DW, { road: 'dev:rmh', hostKey: hr.id, machine: hr.name || hr.id });
    H.onAgentUpgrade = (e, f) => W2.w.onAgentUpgrade(e, f);
    for (let k = 0; k < 3; k++) W2.fail('link-lost');
    const before = W2.open().length;
    const landed = await Promise.race([H.remove(hr.id), new Promise((res) => setTimeout(() => res('timeout'), 15000))]);
    ok(before === 1 && landed === true && W2.open().length === 0 && verdictOf(W2.w.rowOf(hr.id) === null),
      `M1 (the wiring): the REAL hosts.remove, once its removal landed (${landed}), calls the watch's door — the item goes (${before} → ${W2.open().length})`, W2.all());
  }
  // round 398: THE REMOVAL's DEBT IS DURABLE — the records go at once; the item's retract owed while For you is held unread (or refused
  // by the list) is kept as the item's row, marked removed and saved, and paid at the next boot. RED: a watch whose boot pays nothing
  // A LIST HELD UNREAD, as the store holds one: it answers held, and a step owed to its read WAITS (whenRead queues it) until `read()`;
  // `restore()` = a restart before the read (the queued steps never run). (Only `isHeldUnread` faked, the real whenRead would run an owed
  // step at once — the list is not unread — and the step would owe itself again.)
  const holdList = (todos) => {
    const h0 = todos.isHeldUnread, w0 = todos.whenRead, q = [];
    todos.isHeldUnread = () => true; todos.whenRead = (fn) => { q.push(fn); return false; };
    const restore = () => { todos.isHeldUnread = h0; todos.whenRead = w0; };
    return { restore, read: () => { restore(); for (const fn of q.splice(0)) fn(); } };
  };
  // a list that refuses the retract of ONE item (its setStatus throws for that id)
  const refuseRetract = (todos, id) => { const s0 = todos.setStatus.bind(todos); todos.setStatus = (x, ...a) => { if (x === id) throw Object.assign(new Error('refused'), { code: 'refused' }); return s0(x, ...a); }; return { restore: () => { todos.setStatus = s0; } }; };
  const removalDebt = (Watch = DW, mode = 'held') => {
    const R = lifeA(DeviceManager, Watch, { road: 'dev:RD', hostKey: 'host-dial-RD', machine: 'RD' });
    for (let k = 0; k < 3; k++) R.fail('link-lost');
    R.w.noteTries({ key: 'dev:RD', rec: { expected: '9.9.9', tries: 3 } });
    const id = R.open()[0].id;
    const L = mode === 'held' ? holdList(R.todos) : refuseRetract(R.todos, id);
    R.w.removed({ hostKey: 'host-dial-RD', deviceId: 'RD' });
    const mid = { open: R.open().length, row: R.w.rowOf('host-dial-RD'), kept: !!(R.w.ledger()['host-dial-RD'] || {}).removed, tries: !!R.w.tries()['dev:RD'] };
    L.restore();
    R.restart();   // a hub restart before the read
    return { mid, after: { open: R.open().length, status: R.todos.get(id).status, row: !!R.w.ledger()['host-dial-RD'] } };
  };
  for (const mode of ['held', 'refused']) {
    const g = removalDebt(DW, mode);
    ok(g.mid.open === 1 && g.mid.row === null && g.mid.kept === true && g.mid.tries === false && g.after.open === 0 && g.after.status === 'done' && verdictOf(g.after.row === false),
      `M1 DURABLE (round 398, ${mode === 'held' ? 'For you held unread at the removal' : 'the retract refused by the list'}): the records go at once, the item's row kept only as the debt (no row on the machines list); a restart before the read — the boot retracts the item and drops the row`, g);
  }
  const NoBoot = MG.load('src/server/device-upgrade-watch.js', editAnchor(WSRC0, '  if (settleRemoved()) save();   // round 398: at every boot', '  ;   // round 398: at every boot', 'src/server/device-upgrade-watch.js'), 'no-boot-settle');
  const nb = removalDebt(NoBoot, 'held');
  ok(nb.after.open === 1, 'RED (a watch whose boot pays no removal debt): the removed machine\'s item stays open after the restart — the leg above would go red', nb);
  // round 398 F1 (r14959): A MACHINE BACK UNDER THE SAME RECORD NAME while its removed row's retract is still owed.
  // (a) begun never carries the mark into the new deadline record — after a restart that record stands (RED: the mark spread: the boot's
  // payment deletes it); (b) a failed try there is told once the row is paid, said ONCE while owed (RED: no settle first: never told)
  const backUnder = (Watch = DW) => {
    const R = lifeA(DeviceManager, Watch, { road: 'dev:F1', hostKey: 'host-dial-F1', machine: 'F1' });
    R.w.begun({ hostKey: 'host-dial-F1', machine: 'F1', from: '0.0.1', to: '9.9.9' });   // a deadline record (pending)
    const L = holdList(R.todos);
    R.w.removed({ hostKey: 'host-dial-F1', deviceId: 'F1' });                              // its row kept, marked: the retract owed
    R.w.begun({ hostKey: 'host-dial-F1', machine: 'F1', from: '0.0.1', to: '9.9.10' });  // back under the same name, the debt still owed
    const marked = !!(R.w.gone()['host-dial-F1'] || {}).removed;
    L.restore(); R.restart();
    const g = R.w.gone()['host-dial-F1'] || null;
    return { marked, after: g ? { to: g.to, pending: g.pending } : null };
  };
  const bu = backUnder();
  ok(bu.marked === false && !!bu.after && bu.after.to === '9.9.10' && verdictOf(bu.after.pending === true), 'F1 (a): a deadline begun under a record name whose removed row is still owed carries NO mark — after a restart the new deadline record stands', bu);
  const Spread = MG.load('src/server/device-upgrade-watch.js', editAnchor(WSRC0, 'const g0 = gone[key] ? (gone[key].removed ? { itemId: gone[key].itemId || null, text: gone[key].text || null } : gone[key]) : {};', 'const g0 = gone[key] || {};', 'src/server/device-upgrade-watch.js'), 'mark-spread');
  const bs = backUnder(Spread);
  ok(bs.marked === true && bs.after === null, 'RED (begun spreading the mark): the boot\'s payment deletes the machine\'s NEW deadline record — F1 (a) would go red', bs);
  // (b) mode 'held': the removal while For you is held unread — tries three and four there are said ONCE, nothing filed; at the read the
  // row is paid FIRST, then the owed try files the item. Mode 'refused': the removal's retract refused (the list readable) — the third
  // try settles the row first (it pays) and files the item
  const owedTry = (Watch = DW, mode = 'held') => {
    const lines = [], R = lifeA(DeviceManager, Watch, { road: 'dev:F2', hostKey: 'host-dial-F2', machine: 'F2', lines });
    for (let k = 0; k < 3; k++) R.fail('link-lost');
    const a = R.open()[0].id, L = mode === 'held' ? holdList(R.todos) : refuseRetract(R.todos, a);
    R.w.removed({ hostKey: 'host-dial-F2', deviceId: 'F2' });                             // item A's retract owed
    if (mode === 'refused') L.restore();                                                  // the list takes retracts again; nothing has paid the row
    for (let k = 0; k < (mode === 'held' ? 4 : 3); k++) R.fail('link-lost', '9.9.10');    // back under the same name
    const whileOwed = { newItems: R.open().filter((i) => /9\.9\.10/.test(i.text)).length, said: lines.filter((l) => /still owed its retract — told once that is paid/.test(l)).length };
    if (mode === 'held') L.read();                                                        // For you reads: the row paid, then the owed try
    // the machine's item is ITS KEY's: the payment retracts it, the new filing opens that same item again with the newer words
    const b = R.open().filter((i) => /could not update to 9\.9\.10 yet/.test(i.text));
    return { whileOwed, aStatus: R.todos.get(a).status, filed: b.length, same: !!b[0] && b[0].id === a, tried: b[0] ? b[0].detail.split('\n')[0] : null };
  };
  const ot = owedTry(DW, 'held'), or = owedTry(DW, 'refused');
  ok(ot.whileOwed.newItems === 0 && ot.whileOwed.said === 1 && ot.filed === 1 && ot.same && verdictOf(/^Tried 4 times\./.test(String(ot.tried))),
    'F1 (b, held): failed tries under a record name whose removed row is owed while For you is unread — said ONCE by its name, nothing filed; at the read the row is paid, then the owed try FILES the machine\'s item (its key\'s: the same item, the newer words)', ot);
  ok(or.filed === 1 && or.same && verdictOf(/^Tried 3 times\./.test(String(or.tried))),
    'F1 (b, the retract refused): the third try under that name settles the row FIRST and files the machine\'s item (the same item, the newer words)', or);
  const NoPay = MG.load('src/server/device-upgrade-watch.js', editAnchor(WSRC0, '    payFirst(key);   // F1 (stuck): a row still marked removed under this record name is settled FIRST\n', '', 'src/server/device-upgrade-watch.js'), 'no-pay-first');
  const np = owedTry(NoPay, 'refused');
  ok(np.filed === 0 && np.aStatus === 'open' && np.whileOwed.said === 1, 'RED (stuck without the settle first): the machine back under the same name is never told, its old item stays — F1 (b) would go red', np);
  for (const r of copiesCensus(MG.files, MG.dir, REPO, { minCopies: 5, label: 'mutant-copy (device-upgrade-watch roads + removal): ' })) ok(verdictOf(r.pass), r.name, r.detail);
  { // round 396 S1: an item the list REFUSED at its filing (full) is filed at the next failed try — not filed is never «told»
    const F1 = lifeA();
    const fill20 = []; for (let k = 0; k < 20; k++) fill20.push(F1.todos.add('machines', { origin: 'machines', text: 'an item of the key ' + k, by: 'agent', sessionName: 'Machines' }).id);
    for (let k = 0; k < 3; k++) F1.fail('link-lost');
    const refusedAt3 = !F1.all().some((i) => /could not update/.test(i.text));
    F1.todos.setStatus(fill20[0], 'done', 'user');   // room again
    F1.fail('link-lost');
    const got = F1.open().filter((i) => /could not update to 9\.9\.9 yet/.test(i.text));
    ok(refusedAt3 && got.length === 1 && verdictOf(/^Tried 4 times\./.test(got[0].detail) && !!got[0].action), 'S1: the list full at the third try (nothing filed) — the fourth failed try files the item, its door with it', { refusedAt3, got });
  }
  // round 396 S2: AN ITEM A RELEASE HUB FILED (no key, no door) — re-filed through the key WITH its door when this tree re-words it; a
  // dismissed one stays dismissed
  // `prep(todos, old)` sets the list's answers for the leg (a refused keyed add, a retract that fails, a list held unread); `after` = a
  // second failed try once they are restored
  const releaseLife = (Watch = DW, dismiss = false, prep = null) => {
    const dir = fs.mkdtempSync(path.join(SCR, 'rel-')), todos = new UserTodoManager({ dataDir: dir });
    const old = todos.add('machines', { origin: 'machines', text: 'REL: its agent could not update (0.0.1 → 9.9.9)', detail: 'VibeSpace tried 3 times.', by: 'agent', sessionName: 'Machines' });
    if (dismiss) todos.setStatus(old.id, 'dismissed', 'user');
    fs.writeFileSync(path.join(dir, 'device-upgrades.json'), JSON.stringify({ version: 1, devices: { 'host-dial-REL': { machine: 'REL', from: '0.0.1', to: '9.9.9', at: 1, lost: null, itemId: old.id, text: old.text } } }));
    const w = Watch.create({ userTodos: todos, dataDir: dir, log: () => { }, tickMs: 0 });
    const restore = prep ? prep(todos, old) : () => { };
    const press = (n) => w.stuck({ hostKey: 'host-dial-REL', machine: 'REL', from: '0.0.1', to: '9.9.9', tries: n, code: 'link-lost', nextAt: clock + 3600e3, final: false, road: 'dev:REL' });
    const openOf = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines').map((t) => ({ ...t }));
    press(4);
    const open = openOf(), oldNow = { ...todos.get(old.id) }, keyed = !!(w.ledger()['host-dial-REL'] || {}).keyed;
    restore(); press(5);
    const after = openOf();
    w.stop();
    return { old: oldNow, open, keyed, after, oldAfter: { ...todos.get(old.id) } };
  };
  const rl = releaseLife(), rd = releaseLife(DW, true);
  ok(rl.old.status === 'done' && rl.open.length === 1 && gateOf(!!rl.open[0].action) && rl.open[0].action.hostId === 'host-dial-REL' && gateOf(/could not update to 9\.9\.9 yet/.test(rl.open[0].text)) && verdictOf(rd.open.length === 0 && rd.old.status === 'dismissed'),
    'S2: a release hub\'s open item is re-filed through the key WITH «Try once more» (the old one retracted by the hub); a dismissed one stays dismissed', { rl, rd });
  // round 398, S2's order: the keyed add FIRST — refused, the release's item stays (one stands), judged again at the next try
  const refuseKeyed = (todos) => { const add0 = todos.add.bind(todos); todos.add = (k, o) => { if (o && o.itemKey) throw Object.assign(new Error('refused'), { code: 'refused' }); return add0(k, o); }; return () => { todos.add = add0; }; };
  const ra = releaseLife(DW, false, refuseKeyed);
  ok(ra.open.length === 1 && ra.open[0].id === ra.old.id && ra.old.status === 'open' && ra.keyed === false && verdictOf(ra.after.length === 1 && !!ra.after[0].action && ra.oldAfter.status === 'done'),
    'S2 (round 398): the keyed add refused — the release\'s item still stands (ONE item), the record not judged; the next try files the keyed item and only then retracts the release\'s', ra);
  // …the retract that leaves the release's item open: its state read after the retract — the keyed one withdrawn, ONE item stands
  const failRetract = (todos, old) => { const s0 = todos.setStatus.bind(todos); todos.setStatus = (id, ...a) => { if (id === old.id) throw Object.assign(new Error('refused'), { code: 'refused' }); return s0(id, ...a); }; return () => { todos.setStatus = s0; }; };
  const rf = releaseLife(DW, false, failRetract);
  ok(rf.open.length === 1 && rf.open[0].id === rf.old.id && rf.keyed === false && verdictOf(rf.after.length === 1 && !!rf.after[0].action),
    'S2 (round 398): the release\'s item could not be retracted — read after the retract, the keyed one withdrawn: ONE item stands; the next try re-files it', rf);
  // …and the branch WAITS while For you is held unread (its answer there is no answer)
  const heldList = (todos) => holdList(todos).read;   // held through the first try; the read before the second
  const rh2 = releaseLife(DW, false, heldList);
  ok(rh2.open.length === 1 && rh2.open[0].id === rh2.old.id && rh2.keyed === false && verdictOf(rh2.after.length === 1 && !!rh2.after[0].action && rh2.oldAfter.status === 'done'),
    'S2 (round 398): while For you is held unread nothing is judged (the release\'s item stays, the record not marked); after its read the next try re-files it', rh2);
  { // round 396 S4: a key with no row of the machines list (the dial road's fallback) carries no press door — and the dial road says so
    const U = lifeA(); U.w.stuck({ hostKey: 'host-dial-NOROW', machine: 'NOROW', from: '0.0.1', to: '9.9.9', tries: 3, code: 'link-lost', nextAt: clock + 60000, road: 'dev:NOROW', unlisted: true });
    const DPS = fs.readFileSync(path.join(REPO, 'src/server/dial-pairing.js'), 'utf8');
    ok(U.open().length === 1 && gateOf(!U.open()[0].action) && verdictOf(DPS.includes("hostKey: h ? h.id : 'host-dial-' + deviceId, machine: (h && h.name) || deviceId, from, to, road: 'dev:' + deviceId, deviceId, ...(h ? {} : { unlisted: true }) });")),
      'S4: an item filed under the dial road\'s fallback key (no row) has no press door; the dial road marks that key unlisted', U.open());
  }
  // RED copies: the client that tells the item only once (the release's give-up), the watch that never re-words it
  const MF = mutantCopies('dusfa', REPO);
  const CSRC = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8'), WSRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const OnceDM = MF.load('src/agentd/client.js', editAnchor(CSRC, ' else this._saidStuck(led, from, expected, info, own); }', ' }', 'src/agentd/client.js'), 'said-once').DeviceManager;
  const NoRedraw = MF.load('src/server/device-upgrade-watch.js', editAnchor(WSRC, '      redraw(key, prev); save(); try { bcast(); } catch { }', '      save(); try { bcast(); } catch { }', 'src/server/device-upgrade-watch.js'), 'no-redraw');
  for (const [tag, life] of [['said-once', () => lifeA(OnceDM)], ['no-redraw', () => lifeA(DeviceManager, NoRedraw)]]) {
    const R = life(); for (let k = 0; k < 4; k++) R.fail(k === 3 ? 'transfer-stalled' : 'link-lost');
    ok(R.open().length === 1 && /^Tried 3 times\. The last try: the connection dropped/.test(R.open()[0].detail), `RED (${tag}): the fourth failed try leaves the item at the third's words — FA-3 would go red`, R.open().map((i) => i.detail));
  }
  // round 396 S5: a red for each named leg
  const C_ = (from, to, tag) => MF.load('src/agentd/client.js', editAnchor(CSRC, from, to, 'src/agentd/client.js'), tag).DeviceManager;
  const W_ = (from, to, tag) => MF.load('src/server/device-upgrade-watch.js', editAnchor(WSRC, from, to, 'src/server/device-upgrade-watch.js'), tag);
  const SIG_GUARD = 'if (led.tries >= 3 && !SIG.REFUSALS.includes(code)) {';
  { const R = lifeA(C_(SIG_GUARD, 'if (led.tries >= 1 && !SIG.REFUSALS.includes(code)) {', 'at-try-one')); R.fail('link-lost');
    ok(R.open().length === 1, 'RED (a client that tells at the first failed try): an item at try one — FA-1 would go red', R.open().map((i) => i.text)); }
  { const SG = lifeA(); SG.fail('link-lost'); SG.fail('link-lost'); SG.fail('bad-signature');
    const R = lifeA(C_(SIG_GUARD, 'if (led.tries >= 3) {', 'no-sig-guard')); R.fail('link-lost'); R.fail('link-lost'); R.fail('bad-signature');
    ok(SG.open().length === 0 && R.open().length === 1, 'THE SIGNATURE REFUSALS\' EXCLUSION: a refusal at the third try files no «could not update» item (its own urgent item is the refusal\'s) — RED: a client without the exclusion files one', { tip: SG.open().length, red: R.open().map((i) => i.text) }); }
  { const R = lifeA(DeviceManager, W_('const T = final ? i18nKey("Stopped updating {machine}\'s agent")', 'const T = false ? i18nKey("Stopped updating {machine}\'s agent")', 'no-stopped-title')); for (let k = 0; k < 3; k++) R.fail('not-converged');
    ok(R.open().length === 1 && /could not update to 9\.9\.9 yet/.test(R.open()[0].text), 'RED (a watch that lost the stopped title): the ended item still says «yet» — FA-4 and FA-7 would go red', R.open().map((i) => i.text)); }
  { const R = lifeA(DeviceManager, W_("...(key !== 'local' && !rec.unlisted ? {", '...(!rec.unlisted ? {', 'hub-button')); R.w.stuck({ hostKey: 'local', machine: 'hub', from: '0.0.1', to: '9.9.9', tries: 3, code: 'landing-error', nextAt: clock + 60000 });
    ok(R.open().length === 1 && !!R.open()[0].action, 'RED (a watch without the hub\'s own guard): the hub\'s own agent gets a press door — FA-6 would go red', R.open()); }
  const refusedThenStuck = (Watch) => { const R = lifeA(DeviceManager, Watch); R.w.refused({ hostKey: 'host-dial-RF', machine: 'RF', from: '0.0.1', to: '9.9.9', code: 'bad-signature' }); R.w.stuck({ hostKey: 'host-dial-RF', machine: 'RF', from: '0.0.1', to: '9.9.9', tries: 3, code: 'link-lost', nextAt: clock + 60000, road: 'dev:RF' }); return R.open().map((i) => i.text); };
  const rfTip = refusedThenStuck(DW), rfRed = refusedThenStuck(W_("      if (prev.refused || prev.unsigned) { // a refusal's", "      if (false) { // a refusal's", 'no-keep-own'));
  ok(rfTip.length === 1 && /REFUSED an agent update/.test(rfTip[0]) && !rfRed.some((x) => /REFUSED an agent update/.test(x)), 'A REFUSAL\'s RECORD KEEPS ITS OWN ITEM: a later stuck of that version re-words nothing — RED: a watch without that branch takes it for a release hub\'s item and RETRACTS the refusal\'s urgent item', { rfTip, rfRed });
  const anyRoad = twoRoads(W_('final: open.length === 0, nextAt:', 'final: !!facts.final, nextAt:', 'any-road-stops'));
  ok(anyRoad.mid.length === 1 && anyRoad.mid[0] === "Stopped updating TR's agent", 'RED (a watch whose last road decides): «stopped» while the other road still tries — CASE 4 would go red', anyRoad);
  { const NoRm = W_('      retract(r);\n', '\n', 'no-remove-retract'); const R = lifeA(DeviceManager, NoRm, { road: 'dev:RM2', hostKey: 'host-dial-RM2', machine: 'RM2' }); for (let k = 0; k < 3; k++) R.fail('link-lost'); R.w.removed({ hostKey: 'host-dial-RM2', deviceId: 'RM2' });
    ok(R.open().length === 1, 'RED (a removal door that retracts nothing): the removed machine\'s item stays open for good — M1 would go red', R.open().map((i) => i.text)); }
  { const R = lifeA(DeviceManager, W_('      if (!prev.itemId) {   // S1 + S2: filed now, through its key', '      if (false) {   // S1 + S2: filed now, through its key', 'no-refile')); const ids = []; for (let k = 0; k < 20; k++) ids.push(R.todos.add('machines', { origin: 'machines', text: 'an item of the key ' + k, by: 'agent', sessionName: 'Machines' }).id);
    for (let k = 0; k < 3; k++) R.fail('link-lost'); R.todos.setStatus(ids[0], 'done', 'user'); R.fail('link-lost');
    ok(!R.open().some((i) => /could not update/.test(i.text)), 'RED (a watch that files only at the third try): the refused item is never filed — S1 would go red', R.open().length); }
  { const rr = releaseLife(W_('      if (prev.itemId && !prev.keyed && userTodos && !userTodos.isHeldUnread?.()) {', '      if (false) {', 'no-release-refile'));
    ok(rr.open.length === 1 && !rr.open[0].action, 'RED (a watch that only re-words a release hub\'s item): the item has no «Try once more» — S2 would go red', rr.open); }
  for (const r of copiesCensus(MF.files, MF.dir, REPO, { minCopies: 11, label: 'mutant-copy (device-upgrade-watch form A): ' })) ok(verdictOf(r.pass), r.name, r.detail);

  // THE CENSUS (r14914 (3) + (4)): the codes ↔ their sentences, both ways; each sentence a row in zh and ja; no code word in any of them
  const census = (codes, words, dicts) => {
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const missing = codes.filter((c) => !has(words, c)), stray = Object.keys(words).filter((c) => !codes.includes(c));
    const keys = [...new Set(Object.values(words))], untranslated = [];
    for (const [lang, d] of Object.entries(dicts)) for (const k of keys) if (!has(d, k) || typeof d[k] !== 'string' || !d[k].trim()) untranslated.push(`${lang}: ${k}`);
    const shown = [];
    for (const k of keys) for (const s of [k, ...Object.values(dicts).map((d) => d[k] || '')]) for (const c of codes) if (/[-_]/.test(c) && s.includes(c)) shown.push(`${c} in «${s}»`);
    return { missing, stray, untranslated, shown, ok: !missing.length && !stray.length && !untranslated.length && !shown.length };
  };
  const DICTS = { zh: ZH, ja: JA };
  const cause = census([...TRY_CODES], DW.CAUSE_WORDS, DICTS);
  const said2 = [DW.CAUSE_NONE, DW.CAUSE_UNKNOWN].filter((k) => !ZH[k] || !JA[k]);
  ok(gateOf(cause.ok) && TRY_CODES.length >= 16 && verdictOf(!said2.length), `CENSUS (r14914 (3)): every closed code word a try can write (${TRY_CODES.length}, src/agentd/client.js TRY_CODES) has its sentence and no sentence is a code's the client does not write; each in zh and ja; no code word shown — and «no cause was said» / «a reason this VibeSpace does not know» too`, { cause, said2 });
  const caseRed = census([...TRY_CODES, 'a-new-code'], DW.CAUSE_WORDS, DICTS), zhLess = { ...ZH }; delete zhLess[DW.CAUSE_WORDS['link-lost']];
  const rowRed = census([...TRY_CODES], DW.CAUSE_WORDS, { zh: zhLess, ja: JA });
  ok(caseRed.missing.join() === 'a-new-code' && rowRed.untranslated.length === 1 && /^zh: /.test(rowRed.untranslated[0]), 'RED: a code word with no sentence is named (a-new-code); a sentence with no zh row is named', { caseRed: caseRed.missing, rowRed: rowRed.untranslated });
  const strayRed = census(TRY_CODES.filter((c) => c !== 'link-lost'), DW.CAUSE_WORDS, DICTS);
  ok(strayRed.stray.join() === 'link-lost' && !strayRed.ok, 'RED, the other way (round 396 S5): a sentence whose code no try writes any more is named (link-lost taken off the codes)', strayRed.stray);
  // the press's refusals: the manager's closed codes + its door's own (POST /api/hosts/:id/agent-update — the literals of the route, the
  // person's verdict's two)
  const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8'), VR = fs.readFileSync(path.join(REPO, 'src/routes/vault.js'), 'utf8');
  const route = ER.slice(ER.indexOf("app.post('/api/hosts/:id/agent-update'"), ER.indexOf('app.post(', ER.indexOf("app.post('/api/hosts/:id/agent-update'") + 10));
  const pv = VR.slice(VR.indexOf('function personVerdict(req)'), VR.indexOf('\n}\n', VR.indexOf('function personVerdict(req)')));
  const doorCodes = [...new Set([...route.matchAll(/code(?: ===|:) '([\w-]+)'|'(failed)'/g), ...pv.matchAll(/code: '([\w-]+)'/g)].map((m) => m[1] || m[2]))].filter((c) => c !== 'started');
  const press = census([...UPDATE_PRESS_REFUSALS, ...doorCodes], FA.AGENT_UPDATE_PRESS_WORDS, DICTS);
  ok(gateOf(route.length > 200) && gateOf(['human_only', 'cross_site', 'hosts-unread', 'host_not_found', 'failed'].every((c) => doorCodes.includes(c))) && verdictOf(press.ok),
    `CENSUS (r14914 (4)): every closed refusal of «Try once more» — the manager's ${UPDATE_PRESS_REFUSALS.length} and the door's ${doorCodes.length} (${doorCodes.join(', ')}) — has its sentence, in zh and ja, no code word shown; «in use» says the card's words`, press);
  ok(ZH[FA.AGENT_UPDATE_PRESS_WORDS['in-use']] === '正在使用中，等空了再试' && ZH["{machine}'s agent could not update to {to} yet"] === zhSays('{machine}\'s agent could not update to {to} yet') && ZH["Stopped updating {machine}'s agent"] === zhSays('Stopped updating {machine}\'s agent') && ZH['Try once more'] === '再试一次',
    'the card\'s own words, in zh: the title, the stopped title, the button, «in use»');
  const pressRed = census([...UPDATE_PRESS_REFUSALS, ...doorCodes, 'a-new-refusal'], FA.AGENT_UPDATE_PRESS_WORDS, DICTS);
  ok(pressRed.missing.join() === 'a-new-refusal', 'RED: a refusal with no sentence is named', pressRed.missing);
  const pressStray = census([...UPDATE_PRESS_REFUSALS, ...doorCodes].filter((c) => c !== 'in-use'), FA.AGENT_UPDATE_PRESS_WORDS, DICTS);
  ok(pressStray.stray.join() === 'in-use' && !pressStray.ok, 'RED, the other way: a sentence whose refusal no door answers any more is named (in-use taken off the codes)', pressStray.stray);
  // round 396 W3: the two refusals that once promised a try say what the PERSON does — true on a stopped item too (en + ja; the zh rows
  // are the owner's words)
  ok(FA.AGENT_UPDATE_PRESS_WORDS['in-use'] === 'In use — try again once the machine is free' && FA.AGENT_UPDATE_PRESS_WORDS['not-connected'] === 'The machine is not connected — try again once it connects' && !/\bit tries\b/.test(JA[FA.AGENT_UPDATE_PRESS_WORDS['in-use']] + JA[FA.AGENT_UPDATE_PRESS_WORDS['not-connected']]) && verdictOf(/試してください$/.test(JA[FA.AGENT_UPDATE_PRESS_WORDS['in-use']]) && /試してください$/.test(JA[FA.AGENT_UPDATE_PRESS_WORDS['not-connected']])),
    'W3: «in use» and «not connected» promise no try of their own (en: «try again once …»; ja: «…試してください»)', [JA[FA.AGENT_UPDATE_PRESS_WORDS['in-use']], JA[FA.AGENT_UPDATE_PRESS_WORDS['not-connected']]]);
  // every key the item's words use (titles, lines, the clause's two, every cause) has its zh and ja row
  const keysOf = (w) => { const out = new Set(); const walk = (l) => { if (!l || typeof l !== 'object') return; if (typeof l.key === 'string') out.add(l.key); if (typeof l.gone === 'string') out.add(l.gone); for (const v of Object.values(l.params || {})) walk(v); }; walk(w.i18n.text); for (const l of w.i18n.detail) walk(l); return out; };
  const allKeys = new Set([...keysOf(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: 'commands', code: 'link-lost', nextAt: clock })), ...keysOf(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, final: true })), ...keysOf(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'link-lost' })), ...FA.buttonsOf(DW.AGENT_UPDATE_TYPE).flatMap((b) => [b.label, b.title])]);
  const noRow = [...allKeys].filter((k) => !ZH[k] || !JA[k]);
  ok(allKeys.size >= 9 && noRow.length === 0, `every key of the item's words and its button (${allKeys.size}) has its zh and ja row`, noRow);
}
// B-574d: every ledger this suite wrote is on disk before its folder goes (the store writer writes on its thread)
await require('../src/store-writer.js').storeWriter().whenDurable(fs.readdirSync(SCR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(SCR, d.name, 'device-upgrades.json')));
fs.rmSync(SCR, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
