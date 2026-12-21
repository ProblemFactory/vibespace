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
  ok(gateOf(/^Tried 3 times\. The last try: the connection dropped during the update\.$/m.test(it.detail)) && gateOf(/^It tries again by itself at \d\d:\d\d UTC, and again when the machine connects\.$/m.test(it.detail)) && verdictOf(/running commands \(vibespace-exit run\)/.test(it.detail)),
    '…the body: the tries, the last try\'s cause as a sentence, when it tries again by itself and on a connect; what no longer works', it.detail);
  ok(!/link-lost/.test(JSON.stringify(it)), '…the closed code word is said nowhere in it (text, detail, structure)', it);
  const D = it.i18n.detail, when = D[1] && D[1].params && D[1].params.when;
  ok(gateOf(it.i18n.text.key.includes('{machine}')) && D.length === 3 && D[0].params.tries === 3 && D[0].params.cause.key === DW.CAUSE_WORDS['link-lost'] && gateOf(!!when) && when.at === NEXT && when.key === 'at {time}' && when.gone === 'soon',
    '…and the same words as structure: the cause a words param; the next try an instant clause (the viewer\'s clock while ahead, «soon» once passed)', D);
  const fin = DW.itemOf({ machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', lost: null, tries: 6, code: 'transfer-stalled', nextAt: NEXT, final: true });
  ok(fin.text === "Stopped updating WIN-DESK1's agent" && fin.i18n.detail.length === 1 && verdictOf(/^Tried 6 times\. The last try: the machine stopped taking the update part way, its connection stuck\.$/.test(fin.detail)),
    'FORM A: at the schedule\'s end the title says it stopped; the tried line stays, no next try is said', fin);
  ok(!/running commands/.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null }).detail), '…an agent whose loss is unknown claims none');
  ok(gateOf(/The last try: no cause was said\./.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null }).detail)) && verdictOf(/The last try: a reason this VibeSpace does not know\./.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'a-word-of-its-own', nextAt: NEXT }).detail)),
    '…no word written ⇒ «no cause was said»; a word outside the closed list ⇒ «a reason this VibeSpace does not know» — never the word');
  ok(/It tries again by itself soon,/.test(DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'link-lost' }).detail) && DW.itemOf({ machine: 'm', from: '1', to: '2', lost: null, code: 'link-lost' }).i18n.detail[1].params.when.key === 'soon',
    '…a try still owed with no time written says «soon» (never a clock it does not have)');
}

console.log('— the door: one item per (machine, version), the row, self-resolve —');
{
  const { w, todos, open, dir } = world();
  const r1 = w.stuck({ hostKey: 'host-dial-WIN-DESK1', machine: 'WIN-DESK1', from: '2.369.199', to: '2.369.201', ...WIN });
  const o1 = open();
  ok(gateOf(r1) && gateOf(r1.filed) && o1.length === 1 && o1[0].origin === 'machines' && gateOf(INBOX_ORIGINS.includes(o1[0].origin)) && o1[0].urgency === 'high', 'DUS-W1: a stuck upgrade files ONE For-you item (origin machines, high — commands are lost)', o1);
  ok(JSON.stringify(w.rowOf('host-dial-WIN-DESK1')) === JSON.stringify({ from: '2.369.199', to: '2.369.201', at: w.ledger()['host-dial-WIN-DESK1'].at, lost: 'commands' }), 'DUS-W2: the row fact {from, to, at, lost} for the machine row\'s line', w.rowOf('host-dial-WIN-DESK1'));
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
  // RED: the tip's read (blind to the hold: a failed read taken as a first run) — the newer version files a SECOND item, the old one is
  // never retracted, and the empty ledger is written over the file
  const RSRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const Rel = MH.load('src/server/device-upgrade-watch.js', editAnchor(RSRC, "    if (hold.start(a) === 'data') load(a.value); }\n", "    if (a.state === 'data') load(a.value); }\n", 'src/server/device-upgrade-watch.js'), 'tip-read');
  const r = await lifeOne(Rel); const rh = heldLife(Rel, r); rh.w.stuck({ ...S, to: '2.369.203' }); await rh.w.whenWritten(); rh.w.stop();   // a NEWER version gave up, read over an empty ledger
  ok(r.open().length === 2 && fs.readFileSync(r.file, 'utf8') !== r.bytes, 'RED: the tip\'s read (a failed read taken as a first run) — a SECOND item beside the old one, never retracted, and the ledger written over the file', r.open().map((i) => i.text));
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
  const lifeA = (DM = DeviceManager, Watch = DW) => {
    const dir = fs.mkdtempSync(path.join(SCR, 'fa-')), todos = new UserTodoManager({ dataDir: dir });
    const w = Watch.create({ userTodos: todos, dataDir: dir, log: () => { }, tickMs: 0 });
    const said = [], store = new Map(), ledger = { get: (k) => store.get(k), set: (k, r) => { store.set(k, r); } };
    const dm = new DM({ dataDir: dir, bundlePath: path.join(dir, 'none.js'), version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:FA', transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null },
      upgradeLedger: ledger, upgradeMarks: MARKS, upgradeClock: C, onUpgradeStuck: (from, to, info) => { said.push(info); w.stuck({ ...(info || {}), hostKey: 'host-dial-FA', machine: 'FA', from, to }); } });
    const open = () => todos._state.items.filter((t) => t.status === 'open' && t.sessionKey === 'machines');
    // one try: its start counts it (the record's tries), its end the closed word the leg names
    const fail = (code) => { const led = store.get('9.9.9') || {}; store.set('9.9.9', { ...led, tries: (Number(led.tries) || 0) + 1 }); clock += 1000; dm._tryFailed(Object.assign(new Error(code), { code }), { from: '0.0.1', expected: '9.9.9', info: WIN }); };
    return { w, todos, open, fail, said, store };
  };
  const A = lifeA();
  A.fail('link-lost'); A.fail('link-lost');
  const at2 = A.open().length;
  A.fail('link-lost');
  const o3 = A.open(), it3 = o3[0];
  ok(at2 === 0 && o3.length === 1 && it3.text === "FA's agent could not update to 9.9.9 yet" && gateOf(/^Tried 3 times\. The last try: the connection dropped during the update\.$/m.test(it3.detail)) && gateOf(/^It tries again by itself at \d\d:\d\d UTC, and again when the machine connects\.$/m.test(it3.detail))
    && verdictOf(it3.i18n.detail[1].params.when.at === A.store.get('9.9.9').nextAt),
    `FA-1: NOTHING at the first two failed tries (${at2}); at the THIRD the machine's ONE item — the card's title, the tries, the cause in words, the next try at the record's own time`, { at2, it3 });
  ok(gateOf(!!it3.action) && it3.action.type === DW.AGENT_UPDATE_TYPE && it3.action.hostId === 'host-dial-FA' && it3.itemKey === 'agent-update:host-dial-FA' && gateOf(FA.ROW_OF[DW.AGENT_UPDATE_TYPE].producer === 'src/server/device-upgrade-watch.js')
    && verdictOf(JSON.stringify(FA.buttonsOf(DW.AGENT_UPDATE_TYPE).map((b) => [b.answer, b.label, b.door])) === JSON.stringify([['retry', 'Try once more', 'agent-update']])),
    'FA-2: the item carries its machine\'s press door — ONE button «Try once more» (the card\'s «再试一次»), the For-you row of its type', { action: it3.action, buttons: FA.buttonsOf(DW.AGENT_UPDATE_TYPE) });
  A.fail('transfer-stalled');
  const o4 = A.open();
  ok(o4.length === 1 && o4[0].id === it3.id && gateOf(/^Tried 4 times\. The last try: the machine stopped taking the update part way, its connection stuck\.$/m.test(o4[0].detail)) && verdictOf(o4[0].text === it3.text),
    'FA-3: a LATER failed try re-words that ONE item in place (the same id): the tries, the new cause — never a second item', o4.map((i) => [i.id, i.detail]));
  A.fail('link-lost'); A.fail('landing-silent');
  const o6 = A.open(), last = A.said[A.said.length - 1];
  ok(o6.length === 1 && o6[0].id === it3.id && o6[0].text === "Stopped updating FA's agent" && gateOf(last.final === true) && gateOf(/^Tried 6 times\. The last try: the machine took the whole update but never said whether it installed it\.$/m.test(o6[0].detail)) && gateOf(o6[0].i18n.detail.length === 2) && verdictOf(JSON.stringify(o6[0].action) === JSON.stringify(it3.action)),
    'FA-4: at the schedule\'s end (the last mark failed) the SAME item says «Stopped updating FA\'s agent» — its button kept, no next try said', { said: A.said, item: o6[0] });
  ok(A.w.matched({ hostKey: 'host-dial-FA', version: '9.9.9' }) === true && A.open().length === 0 && A.todos.get(it3.id).status === 'done' && A.todos.get(it3.id).resolvedBy === DW.RESOLVED_BY,
    'FA-5: the machine stands at the version — the item goes by itself (the watch\'s own word)', A.todos.get(it3.id));
  const L = lifeA(); L.w.stuck({ hostKey: 'local', machine: 'hub', from: '0.0.1', to: '9.9.9', tries: 3, code: 'landing-error', nextAt: clock + 60000 });
  ok(L.open().length === 1 && !L.open()[0].action, 'FA-6: the hub\'s own agent (it updates with the hub) — its item has no press door', L.open());
  // RED copies: the client that tells the item only once (the release's give-up), the watch that never re-words it
  const MF = mutantCopies('dusfa', REPO);
  const CSRC = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8'), WSRC = fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8');
  const OnceDM = MF.load('src/agentd/client.js', editAnchor(CSRC, ' else this._saidStuck(led, from, expected, info); }', ' }', 'src/agentd/client.js'), 'said-once').DeviceManager;
  const NoRedraw = MF.load('src/server/device-upgrade-watch.js', editAnchor(WSRC, '      redraw(key, prev); save(); try { bcast(); } catch { }', '      save(); try { bcast(); } catch { }', 'src/server/device-upgrade-watch.js'), 'no-redraw');
  for (const [tag, life] of [['said-once', () => lifeA(OnceDM)], ['no-redraw', () => lifeA(DeviceManager, NoRedraw)]]) {
    const R = life(); for (let k = 0; k < 4; k++) R.fail(k === 3 ? 'transfer-stalled' : 'link-lost');
    ok(R.open().length === 1 && /^Tried 3 times\. The last try: the connection dropped/.test(R.open()[0].detail), `RED (${tag}): the fourth failed try leaves the item at the third's words — FA-3 would go red`, R.open().map((i) => i.detail));
  }
  for (const r of copiesCensus(MF.files, MF.dir, REPO, { minCopies: 2, label: 'mutant-copy (device-upgrade-watch form A): ' })) ok(verdictOf(r.pass), r.name, r.detail);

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
  // the press's refusals: the manager's closed codes + its door's own (POST /api/hosts/:id/agent-update — the literals of the route, the
  // person's verdict's two)
  const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8'), VR = fs.readFileSync(path.join(REPO, 'src/routes/vault.js'), 'utf8');
  const route = ER.slice(ER.indexOf("app.post('/api/hosts/:id/agent-update'"), ER.indexOf('app.post(', ER.indexOf("app.post('/api/hosts/:id/agent-update'") + 10));
  const pv = VR.slice(VR.indexOf('function personVerdict(req)'), VR.indexOf('\n}\n', VR.indexOf('function personVerdict(req)')));
  const doorCodes = [...new Set([...route.matchAll(/code(?: ===|:) '([\w-]+)'|'(failed)'/g), ...pv.matchAll(/code: '([\w-]+)'/g)].map((m) => m[1] || m[2]))].filter((c) => c !== 'started');
  const press = census([...UPDATE_PRESS_REFUSALS, ...doorCodes], FA.AGENT_UPDATE_PRESS_WORDS, DICTS);
  ok(gateOf(route.length > 200) && gateOf(['human_only', 'cross_site', 'hosts-unread', 'host_not_found', 'failed'].every((c) => doorCodes.includes(c))) && verdictOf(press.ok),
    `CENSUS (r14914 (4)): every closed refusal of «Try once more» — the manager's ${UPDATE_PRESS_REFUSALS.length} and the door's ${doorCodes.length} (${doorCodes.join(', ')}) — has its sentence, in zh and ja, no code word shown; «in use» says the card's words`, press);
  ok(ZH[FA.AGENT_UPDATE_PRESS_WORDS['in-use']] === '正在使用中，等空了再试' && ZH["{machine}'s agent could not update to {to} yet"] === '{machine} 的代理暂时没能更新到 {to}' && ZH["Stopped updating {machine}'s agent"] === '已停止更新 {machine} 的代理' && ZH['Try once more'] === '再试一次',
    'the card\'s own words, in zh: the title, the stopped title, the button, «in use»');
  const pressRed = census([...UPDATE_PRESS_REFUSALS, ...doorCodes, 'a-new-refusal'], FA.AGENT_UPDATE_PRESS_WORDS, DICTS);
  ok(pressRed.missing.join() === 'a-new-refusal', 'RED: a refusal with no sentence is named', pressRed.missing);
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
