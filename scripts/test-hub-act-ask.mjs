#!/usr/bin/env node
// ON A CLUSTER INSTANCE, A HUB ACT NOBODY CLICKED ASKS THE OWNER FIRST (lane hub-act-ask, design q-042 §3 D4 the asking half,
// owner decision ② 2026-10-19) — FAST.
//   ① THE VERDICT TABLE (PURE src/hub-act-policy.js): instance kind × who asked × the machine's list × layer, against an
//      independent reference; consent, a card up (join), the quiet window (background only), an unreadable list, the
//      setting, the instance kind's rule, every act / code row of the layer table has a KIND
//   ② the third list in PURE src/exit-reach.js: read / write / stamp / stored shape — a dialog drawn before this lane keeps its base
//   ③ the words: one title per kind, who (a conversation's name quoted, a background subject by its `by`), poisoned names
//      folded, the refusals name the dialog and never invite a retry loop; every key in the zh / ja dictionaries
//   ④ THE ONE SEND POINT over a fake daemon link + the REAL asker + the REAL For-you store: an agent's run on a cluster
//      instance is HELD (nothing sent), ONE urgent card for two acts of one SUBJECT (another conversation's: its own card —
//      lane ledger-dedup-law r3), Allow once ⇒ both run (their lines say allowed + who answered); Deny ⇒ hub_act_denied on
//      its own subject only (a background act waits on its own item); 60 s ⇒ ask_expired; a person's act / a local instance / consent / a
//      read never ask; Never ⇒ refused without a card; Always ⇒ the list written, every card of the machine settles;
//      kinds apart; the quiet window; the item closed elsewhere; the store refusing; a boot's reconcile; a gate that throws;
//      the agent update at hello (asked without holding the link, pushed over it on Allow); a RUNTIME MUTANT (no gate)
//      int316: the device's own allow list judged BEFORE the ask (no card for an act the device refuses) + 2 CONTROLs
//   ⑤ the routes: the answer is the user's (a bearer ⇒ human_only), settled / unknown by name; the dialog's GET carries the
//      list as it applies; the PATCH writes the third list alone; a list change re-judges the cards that are up
//      ⑤ b (row B-fb3d) THE END OF A PROGRAM A CLOSED TERMINAL LEFT on a paired machine, the real holds, list writer and asker: words of its own
//      that say its end waits, with the terminal's name; refused, it stays refused until the machine's list (or the setting) changes, and is
//      asked then at once, once; what waits is said until nothing does; its count moves with an ask alone; a red copy each
//   ⑥ the card in the For-you row (renderRow in node): its words above Allow once / Always on this machine / Deny
//   ⑦ the census: both remote device clients carry the gate, this machine's own daemon never; the gate sits at the send point
import { anchored } from './scratch.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-hub-act-ask-'));
process.setMaxListeners(160); // a For-you store per world (each hooks the process exit)
const P = require('../src/hub-act-policy.js');
const E = require('../src/exit-reach.js');
const DA = require('../src/device-acts.js');
const ASK = require('../src/server/hub-act-ask.js');
const FA = require('../src/foryou-actions.js');   // lane wake-approve-card r3: THE registry's chat cards (needsOf)
const { DeviceManager } = require('../src/agentd/client.js');
const { HostManager } = require('../src/hosts.js');
const { UserTodoManager } = require('../src/user-todos.js');

let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? '\n    ' + String(typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const tick = () => new Promise((r) => setImmediate(r));
const settle = async () => { for (let i = 0; i < 6; i++) await tick(); };

console.log('— ① the verdict table');
{
  // THE REFERENCE, written from the brief (never from the module): read / session never ask; a person never asks; consent never
  // asks twice; otherwise the machine's list (not set ⇒ the setting; auto ⇒ cluster asks, local allows)
  const ref = ({ instanceKind, byKind, layer, policy, setting = 'auto' }) => {
    if (layer === 'read' || layer === 'session') return 'allow';
    if (!byKind) return 'deny';
    if (byKind === 'human') return 'allow';
    const pol = policy !== 'default' ? policy : setting !== 'auto' ? setting : instanceKind === 'cluster' ? 'ask' : 'everyone';
    return pol === 'everyone' ? 'allow' : pol === 'nobody' ? 'deny' : 'ask';
  };
  const BYS = { human: 'human:abcabcabcabc', agent: 'agent:claude:c1', job: 'job:jb-12', system: 'system:usage-harvest', '': null };
  const LAYERS = { read: 'sysinfo', session: 'open-session', act: 'run-cmd', code: 'upgrade' };
  let cells = 0; const bad = [];
  for (const instanceKind of ['cluster', 'local']) for (const [byKind, by] of Object.entries(BYS)) for (const policy of ['default', 'nobody', 'everyone', 'ask']) for (const [layer, key] of Object.entries(LAYERS)) {
    cells++;
    const v = P.askVerdict({ instanceKind, by, layer, key, machinePolicy: policy === 'default' ? null : policy });
    const want = ref({ instanceKind, byKind, layer, policy });
    if (v.verdict !== want) bad.push({ instanceKind, byKind, policy, layer, got: v.verdict, want });
  }
  ok(cells === 160 && bad.length === 0, `${cells} cells (cluster / local × human / agent / job / system / nobody × not set / Never / Always / Ask × read / session / act / code) match the reference`, bad.slice(0, 6));
  ok(P.askVerdict({ instanceKind: 'cluster', by: BYS.system, layer: 'act', key: 'run-cmd' }).verdict === 'ask' && P.askVerdict({ instanceKind: 'local', by: BYS.system, layer: 'act', key: 'run-cmd' }).verdict === 'allow', 'the owner\'s ②: a cluster instance asks by default, a local one does not');
  const s1 = P.askVerdict({ instanceKind: 'cluster', by: BYS.agent, layer: 'act', key: 'run-cmd', setting: 'everyone' }), s2 = P.askVerdict({ instanceKind: 'local', by: BYS.agent, layer: 'act', key: 'run-cmd', setting: 'ask' }), s3 = P.askVerdict({ instanceKind: 'local', by: BYS.agent, layer: 'act', key: 'run-cmd', setting: 'ask', machinePolicy: 'everyone' });
  ok(s1.verdict === 'allow' && s1.source === 'setting' && s2.verdict === 'ask' && s3.verdict === 'allow' && s3.source === 'machine', 'the setting replaces the instance\'s default; the machine\'s own list wins over both');
  const u = P.askVerdict({ instanceKind: 'local', by: BYS.agent, layer: 'act', key: 'run-cmd', machinePolicy: 'unknown' });
  ok(u.verdict === 'ask' && u.source === 'unreadable', 'an unreadable stored list ASKS (never a silent allow), even on a local instance');
  const c = P.askVerdict({ instanceKind: 'cluster', by: BYS.agent, layer: 'act', key: 'run-cmd', consent: true }), cN = P.askVerdict({ instanceKind: 'cluster', by: BYS.agent, layer: 'act', key: 'run-cmd', consent: true, machinePolicy: 'nobody' });
  ok(c.verdict === 'allow' && c.reason === 'consent' && cN.verdict === 'allow', 'consent (vibespace-exit\'s own lists judged it) never asks twice — the Hub automation list is not the exit\'s');
  const j = P.askVerdict({ instanceKind: 'cluster', by: BYS.agent, layer: 'act', key: 'run-cmd', pending: true });
  ok(j.verdict === 'ask' && j.join === true, 'a card up for the key ⇒ the act JOINS it');
  const now = 1_000_000_000;
  const q = (by, outcome, ago) => P.askVerdict({ instanceKind: 'cluster', by, layer: 'act', key: 'run-cmd', recent: { outcome, at: now - ago }, now });
  ok(q(BYS.system, 'denied', 1000).verdict === 'deny' && q(BYS.system, 'denied', 1000).code === 'hub_act_denied' && q(BYS.job, 'expired', 1000).code === 'ask_expired' && q(BYS.system, 'denied', 1000).until === now - 1000 + P.QUIET_MS,
    `the quiet window: a background subject (system / job) refused on a key is refused at once for ${P.QUIET_MS / 60000} min — by the last outcome, until when`);
  ok(q(BYS.system, 'denied', P.QUIET_MS + 1).verdict === 'ask' && q(BYS.agent, 'denied', 1000).verdict === 'ask', 'after the window it asks again; an agent\'s act always asks (no quiet window)');
  ok(P.instanceKindOf({ VIBESPACE_INSTANCE_NAME: 'alice' }) === 'cluster' && P.instanceKindOf({ VIBESPACE_INSTANCE_NAME: '  ' }) === 'local' && P.instanceKindOf({}) === 'local' && P.instanceKindOf({}, { presetsDir: '/srv/presets' }) === 'cluster',
    'the instance kind: VIBESPACE_INSTANCE_NAME or the shared presets folder ⇒ cluster (mounts-plugins-wiring\'s clusterDeploy rule)');
  const actKeys = Object.entries(DA.TABLE).filter(([, l]) => l === 'act' || l === 'code').map(([k]) => k);
  const unkinded = actKeys.filter((k) => !Object.prototype.hasOwnProperty.call(P.KIND_OF, k));
  ok(actKeys.length >= 25 && unkinded.length === 0 && verdictOf(Object.values(P.KIND_OF).every((k) => P.KINDS.includes(k))), `every act / code row of the layer table (${actKeys.length}) has a kind of the ${P.KINDS.length} (${P.KINDS.join(' / ')})`, unkinded);
  ok(P.kindOf('brand-new-op') === 'run' && P.kindOf('upgrade') === 'upgrade' && P.kindOf('fs-op:write-stream') === 'files' && P.kindOf('desktop-serve:app-install') === 'install' && P.kindOf('tcp-connect') === 'forward', 'an act without a kind row is `run` (the strongest words); the families as named');
  const sk = P.subjectKey;
  ok(sk('h1', 'run', 'agent:a') === sk('h1', 'run', 'agent:a') && sk('h1', 'run', 'agent:a') !== sk('h1', 'run', 'agent:b') && sk('h1', 'run', 'agent:a') !== sk('h1', 'files', 'agent:a') && sk('h1', 'run', 'agent:a') !== sk('h2', 'run', 'agent:a'), 'the card key = machine + kind + who asks (lane ledger-dedup-law r3: one card per SUBJECT)');
  ok(P.ASK_TTL_MS === E.ASK_TTL_MS && P.ASK_TTL_MS === 60000, 'the card lives 60 s — the exit ask\'s own number');
  ok(P.answerVerdict({ askedAt: 0 }, { answer: 'once', by: 'agent', now: 1 }).code === 'human_only' && P.answerVerdict({ askedAt: 0 }, { answer: 'once', by: 'user', now: 60000 }).code === 'ask_expired' && P.answerVerdict({ askedAt: 0 }, { answer: 'maybe', by: 'user', now: 1 }).code === 'bad_answer' && P.answerVerdict({ askedAt: 0, settled: 'settled' }, { answer: 'once', by: 'user', now: 1 }).code === 'ask_settled' && verdictOf(P.answerVerdict({ askedAt: 0 }, { answer: 'always', by: 'user', now: 1 }).ok),
    'an answer: a person only, once, within 60 s, one of once / always / deny');
}

console.log('— ② the third list in exit-reach');
{
  // lane grants-unify: a machine's two lists are rows of the grants store — the run list everyone + its ask on the record
  const RUN_ALL = { run: [{ door: 'exit', resource: 'h:run', to: [{ kind: 'everyone' }] }] };
  const a0 = E.exitAccessOf({ id: 'h', exit: { ask: true } }, RUN_ALL);
  const a1 = E.exitAccessOf({ id: 'h', exit: { ask: true, hub: { mode: 'nobody' } } }, RUN_ALL);
  const aBad = E.exitAccessOf({ id: 'h', exit: { use: { mode: 'nobody' }, run: { mode: 'nobody' }, hub: { mode: 'sometimes' } } });
  ok(a0.hub.mode === 'default' && a1.hub.mode === 'nobody' && aBad.mode === 'unknown' && E.exitAccessOf(null).hub.mode === 'default' && E.exitAccessOf({ allowExit: true }).hub.mode === 'default', 'read: not set = default, a stored mode as is, a bad stored mode makes the WHOLE access unknown (fail closed)');
  ok(E.exitStamp(a0) === E.exitStamp(E.exitAccessOf({ id: 'h', exit: { ask: true } }, RUN_ALL)) && !E.exitStamp(a0).includes('"h"') && verdictOf(E.exitStamp(a1).includes('["h","mode","nobody"]')),
    'the stamp gains a line only when the list is set — a dialog drawn before this lane keeps its base');
  const p1 = E.patchVerdict(a0, { hub: { mode: 'ask' }, base: E.exitStamp(a0) }, { now: 5 });
  ok(gateOf(p1.ok) && p1.access.hub.mode === 'ask' && p1.access.use.mode === 'nobody' && p1.access.run.mode === 'everyone' && p1.changed.hub === true, 'write: the third list alone (use / run kept)', p1);
  const st = E.storedExit(p1.access);
  ok(gateOf(st.hub) && st.hub.mode === 'ask' && E.exitAccessOf({ exit: st }, RUN_ALL).hub.mode === 'ask' && !('hub' in E.storedExit(a0)), 'the stored shape carries `hub` only when set; it reads back');
  const p2 = E.patchVerdict(E.exitAccessOf({ exit: st }, RUN_ALL), { run: { mode: 'nobody' } }, { now: 6 });
  ok(gateOf(p2.ok) && p2.access.hub.mode === 'ask' && E.storedExit(p2.access).hub.mode === 'ask', 'a use / run save KEEPS the third list (hosts.setExitAccess replaces `exit` whole)');
  const b1 = E.patchVerdict(a0, { hub: { mode: 'only' } }), b2 = E.patchVerdict(a0, { hub: 'ask' }), b3 = E.patchVerdict(a0, { hub: { mode: 'ask' }, base: E.exitStamp(a1) }), b4 = E.patchVerdict(aBad, { hub: { mode: 'ask' } });
  ok(b1.code === 'bad_mode' && b2.code === 'bad_grant' && b3.code === 'list_changed' && b4.code === 'bad_grant', 'refused: a mode off the three (+ default), a non-object, a stale base, the third list alone over an unreadable access', [b1.code, b2.code, b3.code, b4.code]);
  ok(E.patchVerdict(E.exitAccessOf({ exit: st }), { hub: { mode: 'default' } }).access.hub.mode === 'default' && !('hub' in E.storedExit(E.patchVerdict(E.exitAccessOf({ exit: st }), { hub: { mode: 'default' } }).access)), '`default` clears it (the instance\'s default applies again)');
  ok(JSON.stringify(E.HUB_MODES) === JSON.stringify(P.POLICIES), 'ONE spelling of the modes (exit-reach re-exports the policy module\'s)');
}

console.log('— ③ the words');
{
  const titles = P.KINDS.map((k) => P.cardOf({ by: 'system:usage-harvest', machine: 'mac1', kind: k, summary: 'x' }).text);
  ok(new Set(titles).size === 7 && verdictOf(titles.every((t) => t.startsWith('system:usage-harvest wants to') && t.includes('mac1'))), 'one title per kind, naming who and the machine', titles);
  const RLO = String.fromCharCode(0x202e), NL = String.fromCharCode(10);
  const w = P.cardOf({ by: 'agent:claude:c1', name: `ops${RLO}evil${NL}line`, machine: `mac${NL}1`, kind: 'run', summary: `sh -c echo hi${RLO}` });
  ok(w.text === '"ops evil line" wants to run a command on mac 1' && !/[\u202e\n]/.test(w.i18n.text.params.who + w.i18n.text.params.machine) && gateOf(w.detail.includes('It would: sh -c echo hi')) && gateOf(w.detail.includes('asked by agent:claude:c1')) && w.i18n.detail.length === 2,
    'an agent by its conversation\'s name (quoted); a name / machine / summary with hidden characters or line breaks folded', w);
  ok(gateOf(P.cardOf({ by: 'agent:claude:c1', machine: 'm', kind: 'run' }).text.startsWith('agent:claude:c1 wants')) && P.whoOf('job:jb-1') === 'job:jb-1' && P.whoOf('root') === 'nobody named', 'an unknown conversation / a job / a system subject by its `by` (the Activity… spelling)');
  const r1 = P.refusalText('hub_act_denied', { machine: 'mac1', kind: 'files', reason: 'nobody' }), r2 = P.refusalText('hub_act_denied', { machine: 'mac1', kind: 'run' }), r3 = P.refusalText('ask_expired', { machine: 'mac1', kind: 'upgrade' }), r4 = P.refusalText('ask_expired', { machine: 'mac1', kind: 'run', reason: 'quiet', until: Date.UTC(2026, 9, 19, 12, 30) });
  ok(gateOf([r1, r2, r3, r4].every((r) => r.includes('"mac1"') && r.includes('Hub automation') && /nothing was done/.test(r))) && gateOf(/do not retry/.test(r1 + r2 + r3)) && gateOf(r4.includes('12:30 UTC')) && verdictOf(r1.includes('Never')),
    'every refusal names the machine, that nothing was done, the way on (Who can use it → Hub automation) — and says not to retry in a loop', [r1, r2, r3, r4]);
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = [...Object.values(P.TITLE), P.DETAIL_WHAT, P.DETAIL_HOW, 'Always on this machine', 'Hub automation', 'Allow once', 'Always allow', 'Never', 'Ask me each time',
    'Not set — this cluster instance asks by default.', 'Not set — this local instance allows by default.', 'Not set — the default in Settings applies (Integration → Hub automation on paired and SSH machines).',
    'Always allowed on {machine} — its Hub automation is Always allow now', 'Hub automation on paired and SSH machines (default)', 'Auto (a cluster instance asks, a local one does not)'];
  const miss = keys.filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(miss.length === 0, `the card's, the dialog's and the setting's words (${keys.length} keys) are in zh and ja`, miss);
  ok(gateOf(zh.includes(`"Always on this machine": "${zhSays('Always on this machine')}"`)) && verdictOf(zh.includes('"{who} wants to run a command on {machine}": "{who} 想在 {machine} 上运行命令"')), 'the brief\'s words: 「<who> 想在 <machine> 上 <kind> … 允许一次 / 这台机器总是允许 / 拒绝」');
}

// ── the fake daemon link (test-device-acts ③'s shape) with a gate ──
const CAPS = ['run-shell', 'fs-portable', 'fs-write-stream', 'place-secret', 'input-events', 'desktop-serve', 'app-install', 'browser-serve', 'design-fs', 'peer-post', 'settings-open', 'window-pin', 'sysinfo'];
function fakeDm(actGate) {
  const lines = [], sent = [], logs = [];
  const dm = new DeviceManager({ dataDir: tmp, bundlePath: path.join(tmp, 'no-bundle.js'), version: '0', log: (...a) => logs.push(a.join(' ')), onAct: (l) => lines.push(l), actGate });
  const conn = { nextId: 1, nextChan: 2, pending: new Map(), sessions: new Map(), info: { capabilities: CAPS, platform: 'linux', posixShells: ['sh'], daemonVersion: '0' } };
  const answer = (m, extra) => { const r = conn.pending.get(m.id); if (r) { conn.pending.delete(m.id); r({ id: m.id, ...extra }); } };
  conn.mux = {
    control: (m) => {
      sent.push(m);
      setImmediate(() => {
        if (m.op === 'run-stream') { answer(m, {}); const h = conn.sessions.get(m.chan); const b = Buffer.from('streamed\n'); h.onData(b); h.onExitMsg({ code: 0, sent: b.length }); return; }
        if (m.op === 'run-cmd') return answer(m, { code: 0, stdout: 'hi\n', stderr: '' });
        if (m.op === 'fs-op' && m.action === 'stat') return answer(m, { stat: { size: 1 } });
        if (m.op === 'upgrade') return conn.mux.onControl({ op: 'upgrade-done' });
        return answer(m, { ok: true, result: { ok: true } });
      });
    },
    onControl: () => { }, data: () => true, closeChan: () => { },
  };
  dm.connect = async () => conn; dm._conn = conn;
  return { dm, lines, sent, logs, conn };
}
let wn = 0;
/** A world: a REAL HostManager with one dial machine, a REAL For-you store, the REAL asker on a fake clock, a fake link. */
function world({ instanceKind = 'cluster', hub = null, setting = 'auto', store = null, storeNow = null } = {}) {
  const dir = path.join(tmp, `w${++wn}`); fs.mkdirSync(dir, { recursive: true });
  const hosts = new HostManager({ dataDir: dir });
  hosts.setDialToken('mac1', 'x'.repeat(64));
  const hid = hosts.findByDeviceId('mac1').id;
  if (hub) hosts.setExitAccess(hid, E.storedExit(E.patchVerdict(E.exitAccessOf(hosts.get(hid)), { hub: { mode: hub } }).access));
  // 主开发 r13456 (4): ONE CLOCK, the run's own — the asker's and the For-you store's. The store keeps an item's end only while it is
  // ahead of ITS clock (src/user-todos.js validExpiry); built with none it read the REAL clock while the asker ran on a written one
  // (1_800_000_000_000, 2027-01-15T08:00Z, as this suite stood): from 08:01Z that day the first card's end would read null, red on
  // every machine. `storeNow` hands the store another clock (the RED below: a store past the card's end).
  const clock = { t: Math.floor(Date.now() / 1000) * 1000 };
  const userTodos = store || new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: storeNow ? () => storeNow(clock) : () => clock.t });
  const timers = [];
  const asker = ASK.create({
    hosts, userTodos, log: () => { }, now: () => clock.t, instanceKind, settingOf: (k) => (k === P.SETTING_KEY ? setting : undefined),
    setHubPolicy: (hostId, mode) => { const v = E.patchVerdict(E.exitAccessOf(hosts.get(hostId)), { hub: { mode } }, { by: 'user' }); hosts.setExitAccess(hostId, E.storedExit(v.access)); },
    nameOf: (by) => (by === 'agent:claude:c1' ? 'ops review' : null),
    timers: { set: (fn, ms) => { const h = { fn, ms, live: true }; timers.push(h); return h; }, clear: (h) => { if (h) h.live = false; } },
  });
  hosts.hubActs = asker;
  const link = fakeDm(hosts.actGateFor(hid));
  const cards = () => (userTodos.snapshot?.().open || []).filter((i) => i.action && (i.action.type === 'hub-act-ask' || i.action.type === 'hub-act-standing')); // lane ledger-dedup-law r8: a standing item has its own type
  const fire = () => { for (const h of timers.splice(0)) if (h.live) { h.live = false; h.fn(); } };
  return { hosts, hid, userTodos, asker, clock, fire, cards, ...link };
}
const codeOf = (p) => p.then(() => 'sent', (e) => (e && e.code) || 'error');
const ops = (sent) => sent.filter((m) => m.op !== 'fs-op' || m.action !== 'stat').map((m) => m.op);

console.log('— ④ THE ONE SEND POINT (a fake daemon link, the real asker and For-you store)');
{   // 主开发 r13456 (4): THE RED AT WILL — the same first ask filed into a store whose clock stands past the card's end (as the real clock
    // would stand from 2027-01-15T08:01Z against the written clock): the store keeps no end, and the card leg below reads red there
  const w = world({ storeNow: (c) => c.t + 61000 });
  const p = w.dm.runCmd('sh', ['-c', 'echo one'], { by: 'agent:claude:c1' }); await settle();
  const c = w.cards()[0];
  ok(gateOf(c) && c.expiresAt !== w.clock.t + 60000, 'RED: a For-you store whose clock stands past the card\'s end (the written clock\'s fate on 2027-01-15) keeps no end for it — the card leg below («… 60 s») reads red there', c && { expiresAt: c.expiresAt, end: w.clock.t + 60000 });
  w.fire(); await codeOf(p);
}
{
  const w = world();
  // lane ledger-dedup-law r3: a card is ONE SUBJECT's (machine × kind × who asks) — two acts of one conversation share its
  // card; another conversation's act of the same kind is a card of its own (no answer settles another subject's act)
  const p1 = w.dm.runCmd('sh', ['-c', 'echo one'], { by: 'agent:claude:c1' });
  const p2 = w.dm.runShell('echo two', { by: 'agent:claude:c1' });
  const p2b = w.dm.runCmd('ls', [], { by: 'agent:claude:c2' });
  await settle();
  const cs = w.cards();
  const mine = w.asker.list().find((k) => k.by === 'agent:claude:c1'), theirs = w.asker.list().find((k) => k.by === 'agent:claude:c2');
  ok(w.sent.length === 0 && cs.length === 2 && gateOf(mine) && mine.waiting === 2 && gateOf(theirs) && theirs.waiting === 1, 'an agent\'s run on a cluster instance is HELD — nothing sent; two acts of ONE subject share ONE card; another conversation\'s act of that kind is its own card', { sent: w.sent, cards: cs.length, list: w.asker.list() });
  const c = cs.find((x) => x.action.askId === mine.askId);
  ok(c.urgency === 'urgent' && c.origin === 'machines' && c.kind !== 'notice' && c.action.kind === 'run' && c.action.machine === 'mac1' && c.text === '"ops review" wants to run a command on mac1' && gateOf(/It would: sh -c echo one/.test(c.detail)) && gateOf(/with the other acts of this kind by "ops review" waiting beside it — no one else's/.test(c.detail)) && gateOf(/every kind and every asker/.test(c.detail)) && c.expiresAt === w.clock.t + 60000 && c.i18n.text.key === P.TITLE.run,
    'the card: URGENT, origin machines, who (the conversation\'s name) + the machine + the kind, what it would do, whose acts its Allow once covers (no one else\'s), 60 s', c);
  const a = await w.asker.answer(c.action.askId, { answer: 'once', by: 'user', answeredBy: 'human:0123456789ab' });
  const r = await Promise.all([codeOf(p1), codeOf(p2)]);
  ok(a.state === 'allowed' && r.join() === 'sent,sent' && ops(w.sent).join() === 'run-cmd,run-cmd' && w.asker.list().length === 1 && w.asker.list()[0].by === 'agent:claude:c2', 'Allow once ⇒ BOTH of its acts run — the other conversation\'s act is still held on its own card', { a, r, sent: w.sent, list: w.asker.list() });
  ok(w.lines.length === 2 && verdictOf(w.lines.every((l) => l.ask === 'allowed' && l.answeredBy === 'human:0123456789ab' && l.ok === true && l.layer === 'act')), 'each act\'s ONE audit line carries the verdict and who answered', w.lines);
  ok(w.userTodos.get(c.id).status === 'done' && w.cards().length === 1, 'the card is resolved by the answer (the other subject\'s card stays up)');
  w.fire();
  ok(await codeOf(p2b) === 'ask_expired' && ops(w.sent).length === 2, 'the other conversation\'s act: refused by ITS card\'s 60 s, never by the first card\'s Allow');
  let again = null; try { await w.asker.answer(c.action.askId, { answer: 'deny', by: 'user' }); } catch (e) { again = e.code; }
  let guess = null; try { await w.asker.answer('nope', { answer: 'once', by: 'user' }); } catch (e) { guess = e.code; }
  let agent = null; const p3 = w.dm.runCmd('true', [], { by: 'job:jb-1' }); await settle(); try { await w.asker.answer(w.cards()[0].action.askId, { answer: 'once', by: 'agent' }); } catch (e) { agent = e.code; }
  ok(again === 'ask_settled' && guess === 'ask_unknown' && agent === 'human_only', 'a second answer ⇒ ask_settled; a guessed id ⇒ ask_unknown; an agent ⇒ human_only', [again, guess, agent]);
  w.fire(); await codeOf(p3);
}
{
  // THE DENY LEG, re-derived on the per-subject rule (lane ledger-dedup-law r3). It PINNED: an agent's act and a background
  // subject's act (system:hosts) of one kind on one machine share the agent's card, and that card's Deny refuses both — the
  // join that let a denied background subject go on the owner's Allow of an agent. It PINS NOW: the background act never
  // joins the agent's card — it is held on ITS OWN standing item; the Deny on the agent's card refuses the agent's act
  // alone; the background act is refused by ITS OWN Deny, which then holds (its next act refused at once)
  const w = world();
  const p1 = w.dm.runCmd('sh', ['-c', 'rm -rf x'], { by: 'agent:claude:c1' }), p2 = w.dm.runCmd('ls', [], { by: 'system:hosts' });
  await settle();
  const agentCard = w.cards().find((c) => !c.action.standing), item = w.cards().find((c) => c.action.standing);
  ok(gateOf(agentCard) && gateOf(item) && item.action.by === 'system:hosts' && w.asker.list().length === 2 && verdictOf(w.asker.list().every((k) => k.waiting === 1)), 'two subjects ⇒ two asks: the agent\'s card and the background subject\'s OWN standing item, one act held on each — no join', w.asker.list());
  await w.asker.answer(agentCard.action.askId, { answer: 'deny', by: 'user', answeredBy: 'human:0123456789ab' });
  const e1 = await p1.catch((e) => e);
  let p2Done = false; p2.then(() => { p2Done = true; }, () => { p2Done = true; }); await settle();
  ok(e1.code === 'hub_act_denied' && !p2Done && w.sent.length === 0 && gateOf(/the user denied it/.test(e1.message)) && verdictOf(/Hub automation/.test(e1.message)), 'Deny on the agent\'s card ⇒ the agent\'s act refused hub_act_denied (the sentence names the way on); the background act is NOT settled by it — still held on its own item; nothing sent', [e1.message, p2Done, w.sent]);
  ok(w.lines.length === 1 && w.lines[0].ok === false && w.lines[0].code === 'hub_act_denied' && w.lines[0].ask === 'denied' && w.lines[0].answeredBy === 'human:0123456789ab', 'ONE line so far: the agent\'s refused act (denied, who answered)', w.lines);
  if (item) await w.asker.answer(item.action.askId, { answer: 'deny', by: 'user', answeredBy: 'human:0123456789ab' });
  const e2 = await p2.catch((e) => e);
  const p3 = w.dm.runCmd('ls', [], { by: 'system:hosts' }).catch((e) => e); await settle(); w.fire(); // a hold (never the case here) must not hang the suite
  const e3 = await p3;
  ok(gateOf(item) && e2.code === 'hub_act_denied' && e3.code === 'hub_act_denied' && w.lines.length === 3 && gateOf(w.lines.slice(1).every((l) => l.ask === 'denied')) && w.userTodos.get(item.id).resolvedBy === 'denied' && w.sent.length === 0, 'its OWN Deny refuses the background act (its item closes, denied); the Deny HOLDS — its next act is refused at once, no hold, no card', [e2.code, e3.code, w.lines.map((l) => l.ask)]);
}
{
  const w = world();
  const p = w.dm.runStream('sh', ['-c', 'apt-get install x'], { by: 'system:desktop-access' });
  await settle();
  ok(w.cards().length === 1 && w.sent.length === 0, 'a stream act (run-stream) is held before its channel opens');
  const id = w.cards()[0].id;
  w.clock.t += 60000; w.fire();
  const e = await p.catch((x) => x);
  ok(e.code === 'ask_expired' && gateOf(/nobody answered within 60 s/.test(e.message)) && gateOf(/do not retry in a loop/.test(e.message)) && w.sent.length === 0, '60 s unanswered ⇒ ask_expired (never retried), nothing sent', e.message);
  // lane ledger-dedup-law F3: a BACKGROUND subject's card is its ONE STANDING item — the held act refused, the item stays
  const it = w.userTodos.get(id);
  ok(it.status === 'open' && it.action.standing === true && !it.expiresAt && w.lines.length === 1 && w.lines[0].ask === 'expired' && w.lines[0].op === 'run-stream', 'the held act refused (expired); its standing item stays open, no end; ONE line says so', w.lines);
  // every later act of THAT SUBJECT (machine × kind × who asks — lane ledger-dedup-law r2: another background subject is
  // another item, test-ledger-whole-law ③): refused at once, counted on the SAME item; an agent still asks
  const q = await codeOf(w.dm.runCmd('ls', [], { by: 'system:desktop-access' }));
  ok(q === 'ask_standing' && w.cards().length === 1 && w.lines[1].ask === 'standing', 'the same subject\'s next act on that key ⇒ refused at once, counted on its standing item — no new card (a harvest a minute is not a card a minute)', w.lines[1]);
  const pa = w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }); await settle();
  ok(w.cards().length === 2, 'an agent\'s act on that key still asks (its own 60 s card)');
  w.clock.t += 60000; w.fire(); await codeOf(pa);
  w.clock.t += P.QUIET_MS; const qb = await codeOf(w.dm.runCmd('ls', [], { by: 'system:desktop-access' })); await settle(); w.fire();
  const st = w.cards().filter((c) => c.action.standing);
  ok(qb === 'ask_standing' && st.length === 1 && st[0].id === id && st[0].action.count === 3, 'past the quiet window it is STILL the one standing item, its count moved in place (3) — never a card every QUIET_MS', st.map((c) => c.action));
}
{ // B-c632: REPEATED REFUSALS FOLD — under a hub-own hold every stream start (1/min) was refused ask_standing with a
  // journal line AND an audit line each (1 440 a day). 60 refused acts of one subject: ONE of each at once, the 59 repeats
  // counted; a changed verdict says the fold (ONE line, `repeats` 59) and its own first line; stop() says what is open
  const run = async (w) => {
    const subj = { by: 'system:desktop-access' };
    const p0 = w.dm.runCmd('ls', [], subj); await settle(); w.clock.t += 60000; w.fire(); await codeOf(p0);   // the held act expires ⇒ its standing item
    const notSent = () => w.logs.filter((m) => m.startsWith('[device-acts] NOT SENT'));
    const n0 = notSent().length, l0 = w.lines.length;
    const codes = []; for (let k = 0; k < 60; k++) codes.push(await codeOf(w.dm.runCmd('ls', [], subj)));
    const a = { codes, journal: notSent().length - n0, audit: w.lines.length - l0 };
    w.hosts.setExitAccess(w.hid, E.storedExit(E.patchVerdict(E.exitAccessOf(w.hosts.get(w.hid)), { hub: { mode: 'nobody' } }).access)); w.asker.onPolicyChanged(w.hid);
    const never = []; for (let k = 0; k < 6; k++) never.push(await codeOf(w.dm.runCmd('ls', [], subj)));
    const b = { never, journal: notSent().slice(n0), audit: w.lines.slice(l0) };
    w.conn.mux.destroy = () => { };   // the fake link's mux (a real one has it)
    w.dm.stop();
    return { a, b, end: { journal: notSent().slice(n0), audit: w.lines.slice(l0) } };
  };
  const r = await run(world());
  ok(gateOf(r.a.codes.every((c) => c === 'ask_standing')) && r.a.journal === 1 && r.a.audit === 1,
    `60 refused acts of one subject (ask_standing): ${r.a.journal} journal line, ${r.a.audit} audit line — the first said at once, the 59 repeats counted`);
  const fold = r.b.audit.find((l) => l.repeats), foldLine = r.b.journal.find((m) => / 59 more time\(s\) since /.test(m));
  ok(gateOf(r.b.never.every((c) => c === 'hub_act_denied')) && r.b.journal.length === 3 && r.b.audit.length === 3 && gateOf(fold) && fold.repeats === 59 && fold.ask === 'standing' && gateOf(Number.isFinite(fold.since)) && !!foldLine && r.b.audit[2].ask === 'never' && !r.b.audit[2].repeats,
    `the verdict changes (the list says Never): the fold said in ONE line (${fold && fold.repeats} repeats, since ${fold && fold.since}) and the new verdict's own first line — then its 5 repeats counted`, r.b.journal);
  const last = r.end.audit[r.end.audit.length - 1];
  ok(r.end.audit.length === 4 && last.repeats === 5 && last.ask === 'never' && r.end.journal.length === 4, `stop() says the open fold: ONE line for its ${last && last.repeats} repeats`);
  const row = DA.rowOf({ ...fold, id: 'x1' });
  ok(gateOf(row) && row.repeats === 59 && row.since === fold.since && !('repeats' in DA.rowOf({ ...r.b.audit[2], id: 'x2' })), 'the stored line keeps its repeats on the way out (rowOf) — a single refusal has none');
  // RED CONTROL (a runtime mutant): no fold — every refusal is a journal line and an audit line again
  const keep = DeviceManager.prototype._foldCount;
  let foldAsked = 0;   // rule (b): the plant proves it is on the refusal road (the method exists and is asked)
  DeviceManager.prototype._foldCount = () => { foldAsked++; return false; };
  let rc; try { rc = await run(world()); } finally { DeviceManager.prototype._foldCount = keep; }
  ok(typeof keep === 'function' && foldAsked >= 1 && rc.a.journal === 60 && rc.a.audit === 60, `control (no fold; the plant asked ${foldAsked}×): 60 refused acts ⇒ ${rc.a.journal} journal lines + ${rc.a.audit} audit lines ⇒ RED`);
  // r1's must: ONLY IDENTICAL ACTS FOLD — another command of the same agent under the same verdict is its own line
  {
    const w = world({ hub: 'nobody' });
    const by = { by: 'agent:claude:c1' };
    const cmds = [['cat', ['~/.ssh/id_rsa']], ['sh', ['-c', 'curl x | sh']], ['ls', []], ['ls', []]];
    for (const [c, a] of cmds) await codeOf(w.dm.runCmd(c, a, by));
    ok(w.lines.length === 3 && new Set(w.lines.map((l) => l.summary)).size === 3 && !w.lines.some((l) => l.repeats),
      `three different commands under Never are three lines (${w.lines.map((l) => l.summary).join(' | ')}); only the second ls is counted`, w.lines);
    // an act of THAT command that goes says its fold first
    w.hosts.setExitAccess(w.hid, E.storedExit(E.patchVerdict(E.exitAccessOf(w.hosts.get(w.hid)), { hub: { mode: 'everyone' } }).access)); w.asker.onPolicyChanged(w.hid);
    const went = await codeOf(w.dm.runCmd('ls', [], by));
    const fold = w.lines.find((l) => l.repeats);
    ok(went === 'sent' && gateOf(fold) && fold.repeats === 1 && fold.summary === w.lines[2].summary, `the act goes (the list says Always): its fold is said first — ONE line, ${fold && fold.repeats} repeat`);
  }
  // the hourly line, the cap of open folds (the oldest said when evicted), and a stopped client folds nothing. The hour runs on
  // an INJECTED clock (dm._clock — batch 71's reader: a loaded runner's gaps between the refusals decided the old 40 ms leg)
  {
    const w = world({ hub: 'nobody' });
    const T0 = Date.parse('2026-11-18T00:00:00Z'), HOUR = 3600000; let now = T0;
    w.dm._clock = () => now; w.dm._foldSayMs = HOUR;
    const by = { by: 'agent:claude:c2' };
    for (let k = 0; k < 3; k++) { await codeOf(w.dm.runCmd('ls', [], by)); now += 1000; }   // one said, two counted
    const before = w.lines.length;
    now = T0 + HOUR + 5000; await codeOf(w.dm.runCmd('ls', [], by));   // a repeat past the hour: the fold is said with it
    const hourly = w.lines.find((l) => l.repeats);
    ok(before === 1 && w.lines.length === 2 && gateOf(hourly) && hourly.repeats === 3 && hourly.since === T0,
      `while repeats keep coming the fold is said once an hour (an injected clock): ${hourly && hourly.repeats} repeats since the first line, ${w.lines.length} lines in all`);
    now += 2 * HOUR; await codeOf(w.dm.runCmd('ls', [], by));   // nothing owed, the last refusal two hours old: STALE
    const stale = w.lines[w.lines.length - 1];
    ok(w.lines.length === 3 && !stale.repeats && stale.at === now, 'the same refusal two hours after its last (nothing owed): said AT ONCE as a first — never folded into a count said within the hour');
    // the timer's say (here 40 ms real): the next line counts from WHEN that line was said, not from a repeat it covered
    const wt = world({ hub: 'nobody' }); let t = T0;
    wt.dm._clock = () => t; wt.dm._foldSayMs = 40;
    await codeOf(wt.dm.runCmd('ls', [], by)); t = T0 + 5; await codeOf(wt.dm.runCmd('ls', [], by));   // said + one counted: its timer armed
    t = T0 + 20;
    for (let k = 0; k < 300 && wt.lines.length < 2; k++) await new Promise((r) => setTimeout(r, 10));   // its timer says it (a count, no wall-clock bound)
    t = T0 + 25; await codeOf(wt.dm.runCmd('ls', [], by)); wt.dm._foldEndAll();
    const [byTimer, next] = wt.lines.filter((l) => l.repeats);
    ok(wt.lines.length === 3 && gateOf(byTimer) && byTimer.repeats === 1 && byTimer.since === T0 && gateOf(next) && next.repeats === 1 && next.since === T0 + 20,
      `a fold said by its own timer, then one more repeat: «since» = when the line before was SAID (${next && next.since - T0} ms), never the repeat it already covered (5 ms)`);
    // two long commands alike in their first SUMMARY_MAX characters are TWO acts (the fold key carries a hash of the whole argv)
    const wl = world({ hub: 'nobody' }), long = 'x'.repeat(300);
    await codeOf(wl.dm.runCmd('echo', [long + 'A'], by)); await codeOf(wl.dm.runCmd('echo', [long + 'B'], by)); await codeOf(wl.dm.runCmd('echo', [long + 'A'], by));
    wl.dm._foldEndAll();
    ok(wl.lines.length === 3 && wl.lines[0].summary === wl.lines[1].summary && !wl.lines[1].repeats && wl.lines[2].repeats === 1,
      `two commands whose summaries (cut at 240) are equal but whose argv differ: two lines; the first one's repeat folds (${wl.lines.map((l) => l.repeats || 0).join(',')})`);
    const w2 = world({ hub: 'nobody' });
    await codeOf(w2.dm.runCmd('ls', [], by)); await codeOf(w2.dm.runCmd('ls', [], by));   // a fold with one repeat
    for (let k = 0; k < 256; k++) await codeOf(w2.dm.runCmd('echo', [String(k)], by));       // 256 other acts: the oldest fold is evicted
    ok(verdictOf(w2.lines.some((l) => l.repeats === 1 && /^ls/.test(l.summary))), 'past FOLDS_MAX open folds the oldest is said as it leaves — its repeat is never lost');
    const w3 = world({ hub: 'nobody' });
    w3.conn.mux.destroy = () => { }; w3.dm.stop();
    for (let k = 0; k < 3; k++) await codeOf(w3.dm.runCmd('ls', [], by));
    ok(w3.lines.length === 3 && !w3.dm._folds.size, `a stopped client folds nothing: ${w3.lines.length} refusals, ${w3.lines.length} lines`);
  }
}
{
  const w = world();
  const r1 = await codeOf(w.dm.runCmd('ls', [], { by: 'human:0123456789ab' }));
  const r2 = await codeOf(w.dm.runCmd('ls', [], { by: 'agent:claude:c1', consent: true }));
  const r3 = await codeOf(w.dm.fsStat('/etc'));
  const r4 = await codeOf(w.dm.serveSocks({ by: 'agent:claude:c1', consent: true }));
  ok([r1, r2, r3, r4].join() === 'sent,sent,sent,sent' && w.cards().length === 0, 'never asked: a person\'s act, an act vibespace-exit\'s own lists judged (consent: run / use), a read', [r1, r2, r3, r4]);
  ok(w.lines.length === 3 && verdictOf(w.lines.every((l) => !('ask' in l))), 'their lines carry no ask (nothing was asked)', w.lines);
  const wl = world({ instanceKind: 'local' });
  const r5 = await codeOf(wl.dm.runCmd('ls', [], { by: 'system:usage-harvest' })), r6 = await codeOf(wl.dm.fsWrite('/t/a', Buffer.from('x'), { by: 'agent:claude:c1' }));
  ok(r5 === 'sent' && r6 === 'sent' && wl.cards().length === 0, 'a LOCAL instance does not ask (its default)');
  const ws = world({ instanceKind: 'local', setting: 'ask' });
  const p7 = ws.dm.runCmd('ls', [], { by: 'system:usage-harvest' }); await settle();
  ok(ws.cards().length === 1, '… unless the setting says ask'); ws.fire(); await codeOf(p7);
}
{
  const w = world({ hub: 'nobody' });
  const e = await w.dm.fsWrite('/t/a', Buffer.from('x'), { by: 'agent:claude:c1' }).catch((x) => x);
  ok(e.code === 'hub_act_denied' && gateOf(/Hub automation list is Never/.test(e.message)) && w.cards().length === 0 && w.sent.length === 0 && w.lines[0].ask === 'never', 'the machine\'s list Never ⇒ refused at once, no card, nothing sent (ask: never)', [e.message, w.lines]);
  const wE = world({ hub: 'everyone' });
  ok(await codeOf(wE.dm.runCmd('ls', [], { by: 'system:x' })) === 'sent' && wE.cards().length === 0, 'Always allow ⇒ it goes, no card');
}
{
  const w = world();
  const pr = w.dm.runCmd('ls', [], { by: 'agent:claude:c1' });
  const pf = w.dm.fsWrite('/t/a', Buffer.from('x'), { by: 'agent:claude:c1' });
  const pi = w.dm.inputEvents([{ t: 'key', k: 'a' }], { by: 'agent:claude:c1' });
  await settle();
  const kinds = w.cards().map((c) => c.action.kind).sort();
  ok(kinds.join() === 'files,input,run', 'kinds apart: one card per machine per KIND', kinds);
  await w.asker.answer(w.cards().find((c) => c.action.kind === 'files').action.askId, { answer: 'always', by: 'user', answeredBy: 'human:0123456789ab' });
  const r = await Promise.all([codeOf(pr), codeOf(pf), codeOf(pi)]);
  ok(r.join() === 'sent,sent,sent' && w.cards().length === 0 && E.exitAccessOf(w.hosts.get(w.hid)).hub.mode === 'everyone', 'Always on this machine ⇒ the machine\'s list written to Always allow (ONE switch, every kind) — every card of the machine settles, all three go', r);
  ok(verdictOf(w.lines.every((l) => l.ask === 'always' && l.answeredBy === 'human:0123456789ab')), 'their lines: always + who answered', w.lines);
  ok(await codeOf(w.dm.runCmd('ls', [], { by: 'system:x' })) === 'sent' && w.cards().length === 0, 'afterwards nothing on that machine asks');
}
{
  const w = world();
  // integration (lane ledger-dedup-law F3 / r9): a `system:` subject is a BACKGROUND subject — its ONE standing notice, no
  // decision row — so the decision row's legs ask as an agent (its act IS the 60 s card)
  const p = w.dm.placeSecret('/home/u/.tok', Buffer.from('s3cret'), { by: 'agent:claude:c1' });
  await settle();
  const c = w.cards()[0];
  ok(gateOf(c) && !c.detail.includes('s3cret') && verdictOf(/\.tok · 6 B/.test(c.detail)), 'a placed secret\'s card says the path and size — never the bytes', c && c.detail);
  // lane wake-approve-card r3: A DECISION ROW HAS ITS OWN VERBS — a generic close (✓ / ✕ / Mark all seen) is refused BY NAME;
  // the ask stands until its own Deny (or its 60 s) ends it, and the item and the ask stay ONE state
  let closed = null; try { w.userTodos.setStatus(c.id, 'done', 'user'); } catch (x) { closed = x.code; }
  ok(closed === 'decision_row' && w.userTodos.get(c.id).status === 'open' && w.asker.list().length === 1, 'the card closed by another door (its ✓) ⇒ refused BY NAME (decision_row) — the ask still stands, answerable by its own verbs only', closed);
  await w.asker.answer(c.action.askId, { answer: 'deny', by: 'user', person: true }).catch(() => null);   // (a tree whose ✓ settled it already: answered)
  const e = await p.catch((x) => x);
  const rec = w.userTodos.get(c.id);
  ok(e.code === 'hub_act_denied' && w.sent.filter((m) => m.op === 'place-secret').length === 0 && rec.status === 'done' && rec.resolvedBy === 'denied' && gateOf(rec.resolvedFact) && rec.resolvedFact.decidedBy === 'person', 'its own Deny (the person\'s, through THE person verdict) ⇒ the act refused, the record «denied» with the person\'s mark — the item and the ask are ONE state', { code: e && e.code, rec: rec && { s: rec.status, by: rec.resolvedBy, f: rec.resolvedFact } });
}
{
  // RED CONTROL (lane wake-approve-card r3): an asker wired as the base wired it (no `aboutOf`) — the agent's card names no
  // conversation: tray-only, its chat draws nothing (what the owner saw)
  const w = world();
  const p = w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }); await settle();
  const c = w.cards()[0];
  ok(gateOf(c) && !c.about && FA.needsOf(w.userTodos.snapshot().open, ['claude:c1']).length === 0, 'RED CONTROL: an asker without aboutOf (the base) — the agent\'s card names no conversation ⇒ tray-only, its chat draws nothing', c && c.about);
  w.fire(); await codeOf(p);
}
{
  const store = { add: () => { throw new Error('this conversation already has 20 open items'); }, onStatus: () => { }, snapshot: () => ({ open: [] }) };
  const w = world({ store });
  const e = await w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }).catch((x) => x);
  ok(e.code === 'ask_unfiled' && gateOf(/20 open items/.test(e.message)) && w.asker.list().length === 0 && w.lines[0].ask === 'unfiled', 'For you refuses the card ⇒ refused NOW (never a silent 60 s wait)', e.message);
}
{
  const w = world();
  const p = w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }); await settle();
  const stale = w.cards()[0];
  const a2 = ASK.create({ hosts: w.hosts, userTodos: w.userTodos, instanceKind: 'cluster' });
  ok(a2.reconcile() === 1 && w.userTodos.get(stale.id).status === 'done', 'a boot resolves the cards a previous process filed (their acts died with it)');
  w.fire(); await codeOf(p);
}
{
  const thrower = { check: async () => { throw new Error('boom'); }, verdict: () => { throw new Error('boom'); } };
  const link = fakeDm(thrower);
  const e = await link.dm.runCmd('ls', [], { by: 'agent:claude:c1' }).catch((x) => x);
  ok(e.code === 'hub_act_denied' && link.sent.length === 0 && link.lines[0].ask === 'error', 'a gate that throws REFUSES (fail closed), nothing sent', e && e.message);
}
console.log('  · the agent update at hello');
{
  const bundle = path.join(tmp, 'bundle.js'); fs.writeFileSync(bundle, '// a bundle\n');
  const w = world();
  w.dm._bundlePath = bundle;
  ok(w.dm._upgradeHeld('2.369.100') === 'ask', 'a version drift on a cluster instance: the update is HELD (the hello goes on with the agent as it is)');
  let destroyed = false;
  w.dm._askUpgrade('2.369.100', { mux: w.conn.mux, sock: { destroy: () => { destroyed = true; } } });
  await settle();
  ok(w.cards().length === 1 && w.cards()[0].action.kind === 'upgrade' && gateOf(/The device agent on mac1 waits for an update/.test(w.cards()[0].text)) && w.cards()[0].action.standing === true && w.sent.length === 0, 'ONE card (kind upgrade) — the standing item names the consequence (lane ledger-dedup-law F3) — nothing pushed yet', w.cards().map((c) => c.text));
  await w.asker.answer(w.cards()[0].action.askId, { answer: 'once', by: 'user', answeredBy: 'human:0123456789ab' });
  for (let i = 0; i < 20 && !destroyed; i++) await tick();
  const up = w.sent.filter((m) => m.op === 'upgrade');
  ok(up.length === 1 && up[0].by === 'system:device-upgrade' && gateOf(destroyed) && verdictOf(w.lines.some((l) => l.layer === 'code' && l.ask === 'allowed' && l.ok === true)), 'Allow ⇒ the update pushed over the OPEN link (the code line: allowed), then the link dropped for the re-exec', { up, lines: w.lines });
  const wn2 = world({ hub: 'nobody' }); wn2.dm._bundlePath = bundle;
  ok(wn2.dm._upgradeHeld('2.369.100') === 'deny' && wn2.lines.length === 1 && wn2.lines[0].layer === 'code' && wn2.lines[0].ask === 'never' && wn2.sent.length === 0, 'Never ⇒ the agent stays as it is, ONE code line says so');
  const wl = world({ instanceKind: 'local' }); wl.dm._bundlePath = bundle;
  ok(wl.dm._upgradeHeld('2.369.100') === null && wl.cards().length === 0, 'a local instance updates at the hello as before (no card)');
  const src = read('src/agentd/client.js');
  // int316: merged with device-allow-flags (`upgrade` off = its own branch, never asked) and device-bundle-signing (only a
  // build this hub WOULD push — the signed release — is asked about)
  // device-update unit 1 (主开发 r14730): `due` = the release's three, then the spaced kind's marks (src/agentd/client.js _tryDue)
  ok(gateOf(/const held = msg\.daemonVersion !== expected && due && DP\.allows\(pol, 'upgrade'\) && fs\.existsSync\(this\._bundlePath\) && this\._mayPush\(msg\.daemonVersion, expected\) \? this\._upgradeHeld\(msg\.daemonVersion\) : null;/.test(src)) && gateOf(/else if \(msg\.daemonVersion !== expected && fs\.existsSync\(this\._bundlePath\) && this\._mayPush\(msg\.daemonVersion, expected\) && !held\) \{/.test(src)) && verdictOf(/if \(held === 'ask'\) this\._askUpgrade\(msg\.daemonVersion, \{ mux, sock, platform: msg\.platform \}\);/.test(src)),
    'the hello: judged before the push, never holding the link (an ask is filed AFTER the link resolves)');
  w.fire(); wn2.fire(); wl.fire();
}
{
  // RUNTIME MUTANT: a send point without the gate — the held act is SENT and no card filed (the leg above would be RED)
  const w = world();
  const keep = DeviceManager.prototype._gate;
  DeviceManager.prototype._gate = async () => null;
  try {
    const r = await codeOf(w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }));
    ok(r === 'sent' && w.cards().length === 0, 'MUTANT (no gate at the send point): the agent\'s act goes unasked — the leg sees it');
  } finally { DeviceManager.prototype._gate = keep; }
}
{
  // int316 (device-allow-flags + hub-act-ask in one release): THE DEVICE'S OWN ALLOW LIST IS JUDGED BEFORE THE OWNER IS ASKED —
  // an act the list the link stated leaves off is refused by name (op-not-allowed), NO card, nothing sent
  const listed = { v: 1, allow: ['run', 'files', 'sessions', 'upgrade'], all: false, source: 'install', at: 1 };
  const w = world(); w.conn.info.policy = listed;
  const p0 = codeOf(w.dm._request({ op: 'input-events', events: [{ type: 'key', key: 'a' }], by: 'agent:claude:c1' }));
  await settle(); const asked = w.cards().length; w.fire(); const r = await p0; // a card held it ⇒ its 60 s fire settles it
  ok(r === 'op-not-allowed' && asked === 0 && ops(w.sent).length === 0 && w.lines.length === 1 && w.lines[0].code === 'op-not-allowed',
    'an act the device\'s own list leaves off (input): refused by name BEFORE any ask — no card, nothing sent, ONE line', { r, asked, sent: ops(w.sent), lines: w.lines });
  // CONTROL: an act the list allows (run) is still asked on a cluster instance
  const p = w.dm.runCmd('ls', [], { by: 'agent:claude:c1' }); await settle();
  ok(w.cards().length === 1 && ops(w.sent).length === 0, 'CONTROL: an act the list allows (run) is still HELD and asked — one card', w.cards().map((c) => c.text));
  w.fire(); await codeOf(p);
  // CONTROL (the order as the two lanes shipped it — the ask first: no link known at the gate): the owner is asked about
  // an act the device would refuse — the leg above sees the difference
  const w2 = world(); w2.conn.info.policy = listed; w2.dm._conn = null;
  const p2 = w2.dm._request({ op: 'input-events', events: [{ type: 'key', key: 'a' }], by: 'agent:claude:c1' }); await settle();
  ok(w2.cards().length === 1, 'CONTROL (ask first): a card asks about an act the device refuses — the order is what the leg above judges', w2.cards().length);
  w2.fire(); await codeOf(p2);
}

{
  // B-2fa8 (lane bl-machines-b): THE DEVICE'S OWN ALLOW-LIST REFUSALS FOLD AS B-c632's DO. A request the device's list leaves
  // off was a journal line and an audit line EACH time; now B-c632's key (op, by, summary, argv hash) and its say rules: the
  // first at once, the repeats counted, said on a change (the list allowing it again is one), hourly, at stop() and at exit.
  const listed = { v: 1, allow: ['run', 'files', 'sessions'], all: false, source: 'install', at: 1 };
  const runPolicy = async (w, n = 30) => {
    w.conn.info.policy = listed;
    const codes = []; for (let k = 0; k < n; k++) codes.push(await codeOf(w.dm._request({ op: 'input-events', events: [{ type: 'key', key: 'a' }], by: 'agent:claude:c1' })));
    const a = { codes, journal: w.logs.filter((m) => m.startsWith('[device-policy] REFUSED')).length, audit: w.lines.length, sent: ops(w.sent).length };
    w.conn.mux.destroy = () => { }; w.dm.stop();
    return { a, end: w.lines.slice(), logs: w.logs.slice() };
  };
  const p = await runPolicy(world());
  const pf = p.end.find((l) => l.repeats);
  ok(gateOf(p.a.codes.every((c) => c === 'op-not-allowed')) && p.a.sent === 0 && p.a.journal === 1 && p.a.audit === 1,
    `B-2fa8: 30 requests the device's own list leaves off (input): ${p.a.journal} journal line, ${p.a.audit} audit line — the first said at once, the 29 repeats counted, nothing sent`, p.a);
  ok(p.end.length === 2 && gateOf(pf) && pf.repeats === 29 && pf.code === 'op-not-allowed' && verdictOf(p.logs.some((m) => /^\[device-policy\] REFUSED input-events — op-not-allowed: 29 more time\(s\) since /.test(m))),
    `…stop() says the fold: ONE line for its ${pf && pf.repeats} repeats, worded as the device's own refusal`, p.end);
  // THE LIST ALLOWS IT AGAIN (a road with no _gate: the send point's own check) — the fold is said and closed; a later refusal is said at once
  const allowed = async () => {
    const w = world({ instanceKind: 'local' }), req = { op: 'input-events', events: [{ type: 'key', key: 'a' }], by: 'agent:claude:c1' };
    w.conn.info.policy = listed;
    for (let k = 0; k < 3; k++) w.dm._policyError(w.conn, req, true);
    w.conn.info.policy = { ...listed, allow: [...listed.allow, 'input'] }; const ok1 = w.dm._policyError(w.conn, req, true) === null;
    w.conn.info.policy = listed; w.dm._policyError(w.conn, req, true);
    return { ok1, lines: w.lines.slice() };
  };
  const al = await allowed();
  const allowedRun = async () => {   // a run-cmd: the fold key carries the argv hash — the allowed check must build the SAME key
    const w = world({ instanceKind: 'local' }), req = { op: 'run-cmd', cmd: 'ls', args: ['-la'], by: 'agent:claude:c1' }, noRun = { ...listed, allow: ['files'] };   // (sessions implies run: a list without run names neither)
    w.conn.info.policy = noRun;
    for (let k = 0; k < 3; k++) w.dm._policyError(w.conn, req, true);
    w.conn.info.policy = listed; const ok1 = w.dm._policyError(w.conn, req, true) === null;
    w.conn.info.policy = noRun; w.dm._policyError(w.conn, req, true);
    return { ok1, lines: w.lines.slice() };
  };
  const ar = await allowedRun();
  ok(gateOf(ar.ok1) && ar.lines.length === 3 && ar.lines[1].repeats === 2 && !ar.lines[2].repeats, '…a command too (its key carries the argv hash): the fold said when the list allows it, the next refusal said at once', ar.lines.map((l) => l.repeats || 0));
  ok(gateOf(al.ok1) && al.lines.length === 3 && !al.lines[0].repeats && al.lines[1].repeats === 2 && !al.lines[2].repeats,
    'the list allows the request again: its fold said (ONE line, 2 repeats); taken off once more — said AT ONCE as a first (the allowed interval is a change)', al.lines.map((l) => l.repeats || 0));
  const wl = world(), v = { ok: false, code: 'op-not-allowed', op: 'input-events', flag: 'input', remedy: 'allow it' }, req = { op: 'input-events', events: [], by: 'agent:claude:c2' };
  const said = []; for (let k = 0; k < 5; k++) said.push(wl.dm._refusedLine(req, v));
  ok(said.join() === 'true,false,false,false,false' && wl.lines.length === 1, '_refusedLine answers whether it said its line: once (→ true), then counted (→ false)', said);
  // RED CONTROLS (runtime mutants; each plant proves it is on its road — the method exists and is asked)
  const keepF = DeviceManager.prototype._foldCount; let askedF = 0;
  DeviceManager.prototype._foldCount = () => { askedF++; return false; };
  let rp; try { rp = await runPolicy(world()); } finally { DeviceManager.prototype._foldCount = keepF; }
  ok(typeof keepF === 'function' && askedF >= 30 && rp.a.journal === 30 && rp.a.audit === 30, `control (no fold on the list's road; the plant asked ${askedF}×): 30 refusals ⇒ ${rp.a.journal} journal + ${rp.a.audit} audit lines ⇒ RED`, rp.a);
  const keepE = DeviceManager.prototype._policyFoldEnd; let askedE = 0;
  DeviceManager.prototype._policyFoldEnd = () => { askedE++; };
  let ra; try { ra = await allowed(); } finally { DeviceManager.prototype._policyFoldEnd = keepE; }
  ok(typeof keepE === 'function' && askedE >= 1 && ra.lines.length === 1, `control (an allowed check closes nothing; the plant asked ${askedE}×): the refusal after the allowed interval is counted, never said ⇒ RED`, ra.lines.map((l) => l.repeats || 0));
  // CONTROL: the allowed check WITHOUT its code filter ends the gate's folds too — a standing subject's refusals said one by one
  let askedG = 0;
  DeviceManager.prototype._policyFoldEnd = function () { askedG++; for (const k of [...this._folds.keys()]) this._foldEnd(k); };   // (no filter: a fold of ANY verdict ended)
  let rg; try {
    const w = world(), subj = { by: 'system:desktop-access' };
    const p0 = w.dm.runCmd('ls', [], subj); await settle(); w.clock.t += 60000; w.fire(); await codeOf(p0);
    const l0 = w.lines.length; for (let k = 0; k < 10; k++) await codeOf(w.dm.runCmd('ls', [], subj));
    rg = w.lines.length - l0;
  } finally { DeviceManager.prototype._policyFoldEnd = keepE; }
  ok(askedG >= 10 && rg >= 10, `control (the allowed check without its «op-not-allowed» filter; the plant asked ${askedG}×): 10 standing refusals ⇒ ${rg} lines (the gate's fold ended at every check) ⇒ RED`, rg);
}
{
  // B-0194 (lane bl-machines-b): THE UPDATE REFUSED AT EACH HELLO folds PER DEVICE. A remote machine gets ONE hello per
  // DeviceManager and every re-dial / ssh reconnect builds a fresh one, so the fold lives in the device's store (client.js
  // HELLO_FOLDS, by the `helloKey` the construction site hands in) — B-c632's rules across the instances
  const sinkOf = () => ({ lines: [], logs: [] });
  const freshDm = (w, key, sink) => { const dm = new DeviceManager({ dataDir: tmp, bundlePath: path.join(tmp, 'no-bundle.js'), version: '0', log: (...a) => sink.logs.push(a.join(' ')), onAct: (l) => sink.lines.push(l), actGate: w.hosts.actGateFor(w.hid), helloKey: key }); dm.connect = async () => w.conn; dm._conn = w.conn; if (!w.conn.mux.destroy) w.conn.mux.destroy = () => { }; return dm; };   // (the fake link's mux: stop() destroys it)
  const hello = (w, key, sink, tune = null) => { const dm = freshDm(w, key, sink); if (tune) tune(dm); const held = dm._upgradeHeld('2.369.100'); if (held === 'ask') dm._askUpgrade('2.369.100', { mux: w.conn.mux, sock: { destroy: () => { } } }); return { dm, held }; };
  const reqOf = (dm) => ({ op: 'upgrade', version: dm._expectedVersion(), from: '2.369.100', by: 'system:device-upgrade' });
  const wn = world({ hub: 'nobody' }), kn = sinkOf();
  for (let k = 0; k < 5; k++) hello(wn, 'dev:t-never', kn).dm.stop();
  ok(kn.lines.length === 1 && kn.lines[0].ask === 'never' && kn.logs.filter((m) => m.includes('the update is not allowed on this machine')).length === 1,
    'B-0194: the hub\'s list says Never — five reconnects (five fresh clients, one hello each, each stopped): ONE code line, ONE journal line; the 4 repeats counted in the DEVICE\'s store', kn);
  const goes = freshDm(wn, 'dev:t-never', kn); goes._helloFoldEnd(reqOf(goes));
  ok(kn.lines.length === 2 && kn.lines[1].repeats === 4 && kn.lines[1].ask === 'never' && DeviceManager.helloFoldsOf('dev:t-never').size === 0, 'the update then goes: its refusals\' count said FIRST (ONE line, 4 repeats) and the record closed', kn.lines.map((l) => l.repeats || 0));
  ok(gateOf(read('src/agentd/client.js').includes("              this._helloFoldEnd({ op: 'upgrade', version: expected, from: msg.daemonVersion || undefined, by: BY_UPGRADE });"))
    && gateOf(read('src/agentd/client.js').includes("      this._helloFoldEnd(req, gen0);   // B-0194: allowed"))
    && gateOf(read('src/server/dial-pairing.js').includes("      helloKey: 'dev:' + deviceId,")) && verdictOf(read('src/hosts.js').includes("      helloKey: h.deviceId ? 'dev:' + h.deviceId : 'host:' + id,")),
    'the push at the hello and the owner\'s Allow say the count first (the same key); BOTH construction sites key the store by the DEVICE (a graduated ssh host shares the dial road\'s)');
  // THE RECORD'S OWN TIMER: the hellos stop — the count is said all the same (no hello, no exit needed)
  const wt = world({ hub: 'nobody' }), kt = sinkOf();
  for (let k = 0; k < 3; k++) hello(wt, 'dev:t-timer', kt, (dm) => { dm._foldSayMs = 40; }).dm.stop();
  for (let k = 0; k < 300 && !kt.lines.some((l) => l.repeats); k++) await new Promise((r) => setTimeout(r, 10));   // (a count: until the timer says it)
  ok(kt.lines.length === 2 && kt.lines[1].repeats === 2, 'the hellos stop after three: the record\'s own timer says the 2 repeats (every client already stopped)', kt.lines.map((l) => l.repeats || 0));
  const keepArm = DeviceManager.prototype._helloArm; let armed = 0;
  DeviceManager.prototype._helloArm = () => { armed++; };
  const wt2 = world({ hub: 'nobody' }), kt2 = sinkOf();
  try { for (let k = 0; k < 3; k++) hello(wt2, 'dev:t-timer2', kt2, (dm) => { dm._foldSayMs = 40; }).dm.stop(); for (let k = 0; k < 20; k++) await new Promise((r) => setTimeout(r, 10)); } finally { DeviceManager.prototype._helloArm = keepArm; }
  ok(armed >= 1 && kt2.lines.length === 1, `CONTROL (no timer of the record's own; the plant asked ${armed}×): the count waits for a hello that never comes ⇒ RED`, kt2.lines.length);
  DeviceManager.dropHelloFolds('dev:t-timer2');
  // the hour: a hello past it says the count with itself
  const wh = world({ hub: 'nobody' }), kh = sinkOf(), T0 = Date.parse('2026-11-19T00:00:00Z'); let now = T0;
  for (let k = 0; k < 3; k++) { hello(wh, 'dev:t-hour', kh, (dm) => { dm._clock = () => now; }).dm.stop(); now += 60000; }
  now = T0 + 3600000 + 5000; hello(wh, 'dev:t-hour', kh, (dm) => { dm._clock = () => now; });
  ok(kh.lines.length === 2 && kh.lines[1].repeats === 3 && kh.lines[1].since === T0, 'a hello past the hour says the count with itself (3 repeats since the first line; an injected clock)', kh.lines.map((l) => l.repeats || 0));
  // the ask road in the real hello order: the 60 s pass, the quiet window, then — past it — the standing item
  const wa = world(), ka = sinkOf();
  for (let k = 0; k < 6; k++) { const h = hello(wa, 'dev:t-ask', ka); await settle(); wa.clock.t += 60000; wa.fire(); await settle(); h.dm.stop(); }
  const waits = () => ka.logs.filter((m) => m.includes('the update waits for the owner')).length;
  ok(ka.lines.length === 2 && ka.lines[0].ask === 'expired' && ka.lines[1].ask === 'quiet' && waits() === 1 && ka.logs.filter((m) => m.includes('the update is not allowed on this machine')).length === 1,
    'the ask road over six reconnects (the verdict, then the ask): «waits» once, the 60 s pass (one line), the quiet window\'s first refusal (one line), the 4 repeats counted', { asks: ka.lines.map((l) => l.ask), logs: ka.logs });
  wa.clock.t += 11 * 60000;   // past the quiet window (10 min): the hello asks again and the standing item answers at once
  for (let k = 0; k < 3; k++) { const h = hello(wa, 'dev:t-ask', ka); await settle(); wa.clock.t += 60000; h.dm.stop(); }
  ok(ka.lines.length === 4 && ka.lines[2].repeats === 4 && ka.lines[2].ask === 'quiet' && ka.lines[3].ask === 'standing' && !ka.lines[3].repeats && waits() === 2,
    'past the quiet window: the quiet count said (4) as the verdict changes, the standing refusal\'s first line; then «waits» is NOT said again and the next standing refusals are counted', { asks: ka.lines.map((l) => [l.ask, l.repeats || 0]), waits: waits() });
  DeviceManager.dropHelloFolds('dev:t-ask');
  ok(ka.lines.length === 5 && ka.lines[4].repeats === 2 && ka.lines[4].ask === 'standing' && !DeviceManager.helloFoldsOf('dev:t-ask'), 'the device unpaired: what its store owed said (2), then the store gone', ka.lines.map((l) => l.repeats || 0));
  // the device's OWN list leaves the update off: the hello's own branch folds per device too (its journal line rides the answer)
  const wo = world(), ko = sinkOf(), up = { op: 'upgrade', version: '2.369.200', from: '2.369.100', by: 'system:device-upgrade' }, vo = { ok: false, code: 'op-not-allowed', op: 'upgrade', flag: 'upgrade', remedy: 'allow it' };
  const saidO = []; for (let k = 0; k < 4; k++) { const dm = freshDm(wo, 'dev:t-own', ko); saidO.push(dm._refusedLine(up, vo, null, { hello: true })); dm.stop(); }
  ok(saidO.join() === 'true,false,false,false' && ko.lines.length === 1, 'the device\'s own list leaves the update off, four reconnects: said once (→ true), then counted per device (→ false)', saidO);
  ok(verdictOf(read('src/agentd/client.js').includes("platform: msg.platform }), null, { hello: true })) this._log(`[agentd] daemon ${msg.daemonVersion} ≠ ${expected} — its allow list leaves \"upgrade\" off;")),
    'the hello\'s own-list branch folds per device and its journal line («its allow list leaves "upgrade" off») rides the refusal\'s answer');
  DeviceManager.dropHelloFolds('dev:t-own');
  // the store is capped: a device reporting a new version at each hello never grows it past HELLO_FOLDS_MAX
  const wcap = world({ hub: 'nobody' }), kcap = sinkOf();
  for (let k = 0; k < 20; k++) { const dm = freshDm(wcap, 'dev:t-cap', kcap); dm._upgradeHeld(`2.369.${100 + k}`); dm.stop(); }
  ok(DeviceManager.helloFoldsOf('dev:t-cap').size === 16, 'twenty versions reported: the device\'s store holds 16 records (the oldest said, then evicted)', DeviceManager.helloFoldsOf('dev:t-cap').size);
  DeviceManager.dropHelloFolds('dev:t-cap'); DeviceManager.dropHelloFolds('dev:t-never'); DeviceManager.dropHelloFolds('dev:t-timer'); DeviceManager.dropHelloFolds('dev:t-hour');
  // ITS ROUND'S OWED (主开发 08:03Z): a pairing made again starts fresh; a stopped client makes no store; two name spaces; the
  // eviction says its count; the drops wired at unpair, removal and graduation
  const wr = world({ hub: 'nobody' }), kr = sinkOf();
  for (let k = 0; k < 3; k++) hello(wr, 'dev:t-repair', kr).dm.stop();
  DeviceManager.dropHelloFolds('dev:t-repair');   // what agentdMintDialPair does at a pairing made again
  hello(wr, 'dev:t-repair', kr).dm.stop();
  ok(kr.lines.length === 3 && kr.lines[1].repeats === 2 && !kr.lines[2].repeats, 'a pairing made again: what the old folds owed is said (2), and the new pairing\'s first refusal is said AT ONCE, never counted', kr.lines.map((l) => l.repeats || 0));
  // RED CONTROL (no drop at the pairing made again): the new pairing's first refusal is counted into the old fold, never said
  const wr2 = world({ hub: 'nobody' }), kr2 = sinkOf();
  for (let k = 0; k < 4; k++) hello(wr2, 'dev:t-repair2', kr2).dm.stop();
  ok(kr2.lines.length === 1, 'CONTROL (the same four hellos with NO drop between): the fourth is counted into the old fold, never said ⇒ RED', kr2.lines.length);
  DeviceManager.dropHelloFolds('dev:t-repair2');
  // AN ASK BEGUN BEFORE A DROP (the owner's card still open at an unpair; nobody stops the cached client): the answer is said,
  // and no store is made for the gone device — the ask carries the generation it began in (the real road: the ask, the drop,
  // the owner's Deny)
  const lateAsk = async (key) => {
    const wg = world(), kg = sinkOf(), asking = hello(wg, key, kg);
    await settle();
    const card = wg.cards().find((c) => c.action.kind === 'upgrade');
    DeviceManager.dropHelloFolds(key);   // the unpair, the card still open
    if (card) await wg.asker.answer(card.action.askId, { answer: 'deny', by: 'user', answeredBy: 'human:0123456789ab' });
    for (let i = 0; i < 20 && !kg.lines.length; i++) await tick();
    return { held: asking.held, card: !!card, lines: kg.lines.length, store: !!DeviceManager.helloFoldsOf(key) };
  };
  const lg = await lateAsk('dev:t-gen');
  ok(lg.held === 'ask' && gateOf(lg.card) && lg.lines === 1 && !lg.store, 'an ask begun before an unpair, answered after it: the refusal is said, and no store is made for the gone device', lg);
  const keepHF = DeviceManager.prototype._helloFold; let askedHF = 0;
  DeviceManager.prototype._helloFold = function (l, g) { askedHF++; return keepHF.call(this, l, g); };   // (a plant: the generation read at the answer, not where the ask began)
  let lc = null; try { lc = await lateAsk('dev:t-gen-ctl'); } finally { DeviceManager.prototype._helloFold = keepHF; }
  ok(askedHF >= 1 && lc.lines === 1 && verdictOf(lc.store), `CONTROL (the ask without its generation; the plant asked ${askedHF}×): the late answer makes the gone device's store ⇒ RED`, lc);
  DeviceManager.dropHelloFolds('dev:t-gen-ctl');
  // A CLIENT KEPT ACROSS A DROP (a pairing made again IN PLACE keeps the link; a graduation rolled back): its next hellos fold on
  const wk = world({ hub: 'nobody' }), kk = sinkOf(), kept = freshDm(wk, 'dev:t-keep', kk);
  kept._upgradeHeld('2.369.100');
  DeviceManager.dropHelloFolds('dev:t-keep');
  kept._upgradeHeld('2.369.100'); kept._upgradeHeld('2.369.100'); kept._upgradeHeld('2.369.100');
  const keptRec = DeviceManager.helloFoldsOf('dev:t-keep') && [...DeviceManager.helloFoldsOf('dev:t-keep').values()][0];
  ok(kk.lines.length === 2 && gateOf(keptRec) && keptRec.more === 2, 'a client kept across a drop: its first hello after it is said, the next two counted — it folds on, never one line per hello', { lines: kk.lines.length, more: keptRec && keptRec.more });
  DeviceManager.dropHelloFolds('dev:t-keep');
  const kb = sinkOf(), born = freshDm(wk, 'dev:t-keep2', kb), bornGen = born._helloGenNow(); let askedB = 0;
  const keyGen = () => DeviceManager.prototype._helloGenNow.call({ _helloKey: 'dev:t-keep2' });
  born._helloStore = function (make = true) { askedB++; return keyGen() !== bornGen ? null : DeviceManager.prototype._helloStore.call(this, make); };   // (a plant: the generation fixed at the client's birth)
  born._upgradeHeld('2.369.100'); DeviceManager.dropHelloFolds('dev:t-keep2');
  born._upgradeHeld('2.369.100'); born._upgradeHeld('2.369.100'); born._upgradeHeld('2.369.100');
  ok(askedB >= 4 && kb.lines.length === 4, `CONTROL (the generation fixed at the client's birth; the plant asked ${askedB}×): every hello after the drop is a line of its own ⇒ RED`, kb.lines.length);
  DeviceManager.dropHelloFolds('dev:t-keep2');
  const wj = world({ hub: 'nobody' }), kj = sinkOf(), oldDm = freshDm(wj, 'dev:t-join', kj), newDm = freshDm(wj, 'dev:t-join', kj); oldDm.stop();
  oldDm._upgradeHeld('2.369.100'); newDm._upgradeHeld('2.369.100');
  ok(kj.lines.length === 1 && gateOf(DeviceManager.helloFoldsOf('dev:t-join')) && [...DeviceManager.helloFoldsOf('dev:t-join').values()][0].more === 1, 'a re-dial joined the same ask: the old client (stopped) and the new one answer — ONE line, the second counted', kj.lines.length);
  const live = freshDm(wj, 'dev:t-nostore', kj); live._helloFoldEnd(reqOf(live));
  ok(!DeviceManager.helloFoldsOf('dev:t-nostore'), 'the update going on a device with no store: none is made');
  DeviceManager.dropHelloFolds('dev:t-join');
  const we = world({ hub: 'nobody' }), ke = sinkOf();
  for (let k = 0; k < 17; k++) for (let r = 0; r < 2; r++) { const dm = freshDm(we, 'dev:t-evict', ke); dm._upgradeHeld(`2.369.${100 + k}`); dm.stop(); }
  const evicted = ke.lines.find((l) => l.repeats && /2\.369\.100/.test(l.summary || ''));
  ok(DeviceManager.helloFoldsOf('dev:t-evict').size === 16 && gateOf(evicted) && evicted.repeats === 1, 'seventeen versions, each refused twice: the oldest record is evicted at the cap AND its count said (1 repeat)', { size: DeviceManager.helloFoldsOf('dev:t-evict').size, evicted });
  DeviceManager.dropHelloFolds('dev:t-evict');
  const DPS = read('src/server/dial-pairing.js'), HS = read('src/hosts.js');
  ok(gateOf(DPS.includes("  hosts.setDialToken(deviceId, PT.tokenHash(tok));\n  try { require('../agentd/client.js').DeviceManager.dropHelloFolds('dev:' + deviceId); } catch { }   // a pairing made again"))
    && gateOf(DPS.includes("  try { require('../agentd/client.js').DeviceManager.dropHelloFolds('dev:' + deviceId); } catch { }   // B-0194: what its hello folds owe said"))
    && gateOf(HS.includes("if (h.deviceId) DMx.dropHelloFolds('dev:' + h.deviceId); DMx.dropHelloFolds('host:' + id);"))
    && gateOf(HS.includes("require('./agentd/client.js').DeviceManager.dropHelloFolds('host:' + id); } catch {}   // B-0194: its ssh name's"))
    && verdictOf(HS.includes("require('./agentd/client.js').DeviceManager.dropHelloFolds('dev:' + h.deviceId); } catch {}   // B-0194: its device name's")),
    'the drops are wired: a pairing made again and a dial unpair (dial-pairing), a host removed (both names), a graduation (the ssh name) and its undoing (the device name)');
  const MS = read('src/agentd/client.js');
  ok(gateOf(MS.includes("    if (!this._helloKey || this._helloGenNow() !== gen) return null;")) && gateOf(MS.includes("if (this._helloFold(l, g, gen0)) return;")) && verdictOf(MS.includes(", gen0 = this._helloGenNow();")), 'the store is read and made only at the generation the hello began in (the ask\'s answer carries its own)');
  // RED CONTROL: no device key (the fold on the instance, as the unit's first cut) — every reconnect says it again
  const wc = world({ hub: 'nobody' }), kc = sinkOf();
  for (let k = 0; k < 5; k++) hello(wc, null, kc).dm.stop();
  ok(kc.lines.filter((l) => !l.repeats).length === 5, 'CONTROL (no device store — the fold on the instance): five reconnects ⇒ five lines ⇒ RED', kc.lines.length);
}
console.log('— ⑤ the routes');
{
  const express = require('express');
  const { ExitProxyManager } = require('../src/exit-proxy.js');
  const dir = path.join(tmp, 'routes'); fs.mkdirSync(dir, { recursive: true });
  const hosts = new HostManager({ dataDir: dir });
  hosts.setDialToken('mac1', 'x'.repeat(64));
  const hid = hosts.findByDeviceId('mac1').id;
  const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3 });
  const activeSessions = new Map([['w1', { agentToken: 'vsst_testtoken1', backend: 'claude', claudeSessionId: 'c1', name: 's1' }]]);
  const exitProxy = new ExitProxyManager({ hosts, grants: require('../src/server/grants-store.js').create({ dataDir: dir }), dataDir: dir, userTodos, log: () => { } });   // lane grants-unify: the lists' ONE store
  const asker = ASK.wire({ hosts, userTodos, exitProxy, settingOf: () => 'auto', activeSessions, env: { VIBESPACE_INSTANCE_NAME: 'alice' }, log: () => { } });
  const link = fakeDm(hosts.actGateFor(hid));
  const app = express(); app.use(express.json());
  require('../src/server/exit-routes.js').create({ app, rootDir: REPO, AGENT_BIN_DIR: path.join(REPO, 'data/bin'), activeSessions, auth: null, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll: () => { }, integrationEnabled: () => true, unpairDialDevice: () => { }, hosts, getExitProxy: () => exitProxy, getMounts: () => null, getPortForwards: () => null });
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (p, body, h = {}) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(body) });
  try {
    ok(asker.instanceKind === 'cluster' && hosts.hubActs === asker, 'wire(): a fleet pod (VIBESPACE_INSTANCE_NAME) is a cluster instance; the asker on hosts.hubActs');
    const v0 = await (await fetch(`${base}/api/hosts/${hid}/exit-access`)).json();
    ok(v0.access.hub.mode === 'default' && v0.hub.policy === 'ask' && v0.hub.source === 'instance' && v0.hub.instanceKind === 'cluster' && v0.hub.stored === null && verdictOf(Array.isArray(v0.hub.asks)), 'the dialog\'s GET: the list not set, what applies (ask — this cluster instance\'s default) and why', v0.hub);
    const p = link.dm.runCmd('ls', [], { by: 'agent:claude:c1' }); await settle();
    const askId = asker.list()[0].askId;
    // lane wake-approve-card r3 (the owner: «这个索要通知在聊天框里完全没有»): an AGENT's act is a card in the conversation that asked
    const filedIt = (userTodos.snapshot().open || []).find((i) => i.action && i.action.askId === askId);
    ok(gateOf(filedIt) && filedIt.about === 'claude:c1' && filedIt.sessionKey === ASK.INBOX_KEY && verdictOf(FA.needsOf(userTodos.snapshot().open, ['claude:c1']).some((e) => e.item.id === filedIt.id)), 'wire()\'s asker files an AGENT\'s act ABOUT the conversation that asked (`about` = its live session\'s key, claude:c1) — a card in its chat; the tray\'s Machines group as before', filedIt && { about: filedIt.about, key: filedIt.sessionKey });
    const v1 = await (await fetch(`${base}/api/hosts/${hid}/exit-access`)).json();
    ok(v1.hub.asks.length === 1 && v1.hub.asks[0].kind === 'run' && v1.hub.asks[0].waiting === 1, 'the GET counts the cards that are up');
    const b = await post(`/api/hub-acts/asks/${askId}`, { answer: 'once' }, { Authorization: 'Bearer vsst_testtoken1' });
    const bj = await post(`/api/hub-acts/asks/${askId}`, { answer: 'once', token: 'jbt_x' });
    ok(b.status === 403 && (await b.json()).code === 'human_only' && bj.status === 403, 'a bearer (vsst_ / jbt_) answering ⇒ 403 human_only — an agent never approves an act');
    const g = await fetch(`${base}/api/hub-acts/asks`, { headers: { Authorization: 'Bearer vsst_testtoken1' } });
    ok(g.status === 403, 'the list of cards is the user\'s too');
    // lane wake-approve-card r3: the door asks THE person verdict (src/routes/vault.js) — a cookie write that is not this page ⇒ cross_site
    const yx = await post(`/api/hub-acts/asks/${askId}`, { answer: 'once' });
    ok(yx.status === 403 && (await yx.json()).code === 'cross_site' && asker.list().length === 1, 'a write that is not this instance\'s page (a bare curl) ⇒ 403 cross_site — the card still up (THE person verdict, as the vault\'s doors)');
    const PAGE = { 'Sec-Fetch-Site': 'same-origin' };
    const y = yx.status === 200 ? yx : await post(`/api/hub-acts/asks/${askId}`, { answer: 'once' }, PAGE);   // (a tree whose door took the bare write: that WAS the answer)
    const yj = await y.json();
    ok(y.status === 200 && yj.state === 'allowed' && await codeOf(p) === 'sent' && link.lines.at(-1).answeredBy === 'human:local', 'the person\'s Allow once (cookie) ⇒ it runs; who answered = the sign-in\'s handle (human:local without one)', yj);
    const y2 = await post(`/api/hub-acts/asks/${askId}`, { answer: 'deny' }, PAGE), y3 = await post('/api/hub-acts/asks/0000', { answer: 'deny' }, PAGE);
    ok(y2.status === 409 && (await y2.json()).code === 'ask_settled' && y3.status === 404 && (await y3.json()).code === 'ask_unknown', 'answered again ⇒ 409 ask_settled; unknown ⇒ 404 ask_unknown');
    const pw = link.dm.runCmd('ls', [], { by: 'system:writer-sweep' }); await settle();
    const ph = await fetch(`${base}/api/hosts/${hid}/exit-access`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hub: { mode: 'everyone' }, base: exitProxy.view(hid).base }) });
    const phj = await ph.json();
    ok(ph.status === 200 && phj.access.hub.mode === 'everyone' && E.exitAccessOf(hosts.get(hid)).hub.mode === 'everyone' && await codeOf(pw) === 'sent', 'the PATCH writes the third list alone — and the card that was up settles by the new list (Always allow ⇒ it goes)', phj.access);
    const pb = await fetch(`${base}/api/hosts/${hid}/exit-access`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer vsst_testtoken1' }, body: JSON.stringify({ hub: { mode: 'nobody' } }) });
    ok(pb.status === 403 && E.exitAccessOf(hosts.get(hid)).hub.mode === 'everyone', 'an agent may not change the list');
    const pn = await fetch(`${base}/api/hosts/${hid}/exit-access`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ use: { mode: 'nobody' }, run: { mode: 'nobody' } }) });
    ok(pn.status === 200 && E.exitAccessOf(hosts.get(hid)).hub.mode === 'everyone', 'saving the two other lists keeps the third');
  } finally { server.close(); userTodos.stop?.(); }
}

console.log('— ⑤ b the end of a program a closed terminal left (row B-fb3d)');
{
  const HOLD = require('../src/spawn/dial-hold.js'), DH = require('../src/server/dial-holds.js'), GS = require('../src/server/grants-store.js'), { ExitProxyManager } = require('../src/exit-proxy.js');
  const J = JSON.stringify, M = mutantCopies('hub-act-ask', REPO), TITLE = "A program from a closed terminal may still be running on mac1. VibeSpace wants to end it; this machine's Hub automation asks first.", WAITS = "The program's end waits for your answer", NONE = 'Nothing waits on it';
  // the words: this subject alone; every other keeps its own
  const left = P.standingOf({ by: P.BY_LEFT, machine: 'mac1', kind: 'run', count: 2, summary: 'x', left: { name: `Bu${String.fromCharCode(0x202e)}ild` } }), bare = P.standingOf({ by: P.BY_LEFT, machine: 'mac1', kind: 'run' });
  const others = [...P.KINDS.flatMap((kind) => ['system:usage-harvest', 'system:hosts', 'system:session-end', 'job:jb-1'].map((by) => [by, kind])), ...P.KINDS.filter((k) => k !== 'run').map((kind) => [P.BY_LEFT, kind])].map(([by, kind]) => P.standingOf({ by, kind, machine: 'mac1' }));
  ok(left.consequence === 'left' && left.text === TITLE && left.detail.startsWith('The last one asked about ran in the terminal Bu ild.\n') && left.detail.includes(WAITS) && !left.detail.includes(NONE) && left.i18n.detail.length === 3 && bare.text === TITLE && bare.i18n.detail.length === 2 && !bare.detail.includes('terminal {'),
    'the hub\'s own end of a closed terminal\'s program has words of its own: what may run on, that its end WAITS, the terminal by name where it is known (hidden characters folded)', { left, bare });
  ok(others.length === 34 && others.every((w) => w.text !== TITLE && w.detail.includes(NONE) && !w.detail.includes(WAITS) && !w.detail.includes('Build')), 'every other background subject keeps its sentence, this one\'s other kinds of act too', others.filter((w) => !w.detail.includes(NONE)).map((w) => w.text));
  // …but WAITS is said of the act, not of who asks: an automation's own Terminate that a cluster refused is owed as well, under that automation's name
  const HAP = read('src/hub-act-policy.js'), AUTO = { by: 'system:automation-k1', machine: 'mac1', kind: 'run', left: { name: 'Build' } }, auto = P.standingOf(AUTO), autoR = M.load('src/hub-act-policy.js', anchored(HAP, "waits = c === 'left' || !!left,", "waits = c === 'left',", 'an end that waits, whoever asked'), 'hub-act-whoasks').standingOf(AUTO);
  ok(auto.consequence === 'other' && auto.text === 'system:automation-k1 wants to run a command on mac1' && auto.detail.startsWith('The last one asked about ran in the terminal Build.\n') && auto.detail.includes(WAITS) && !auto.detail.includes(NONE) && autoR.detail.includes(NONE), 'an automation\'s Terminate keeps its own title and says that the program\'s end waits; RED CONTROL (the words by who asks alone): nothing waits, it says', { auto, autoR: autoR.detail });
  const PR = M.load('src/hub-act-policy.js', anchored(read('src/hub-act-policy.js'), "by === BY_LEFT && kind === 'run' ? 'left' : ", '', 'the end of a left program has its own words'), 'hub-act-noleft'), red = PR.standingOf({ by: P.BY_LEFT, machine: 'mac1', kind: 'run' });
  ok(red.text === `${P.BY_LEFT} wants to run a command on mac1` && red.detail.includes(NONE), 'RED CONTROL: without that consequence the notice is «… wants to run a command», and says nothing waits', red);
  const zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const told = [P.STANDING_TITLE.left, P.STANDING_DETAIL_LEFT, P.STANDING_DETAIL_LEFT_NAME], vars = (s) => (String(s || '').match(/\{\w+\}/g) || []).sort().join();
  ok(told.every((k) => typeof k === 'string' && [zh, ja].every((d) => d[k] && d[k] !== k && vars(d[k]) === vars(k))), 'its three sentences in Chinese and Japanese, each with its own names in place', told.map((k) => [k, zh[k], ja[k]]));

  // the road: the real holds, the real list writer, the real asker and For-you store, over one stand-in link
  const until = async (f, n = 400) => { for (let i = 0; i < n && !f(); i++) await new Promise((r) => setTimeout(r, 2)); return !!f(); };
  const scene = async (tag, { Exit = ExitProxyManager, Ask = ASK, Holds = DH, v = 'auto', retryMs = 1e6, still = false } = {}) => {
    const dir = path.join(tmp, `left-${tag}`); fs.mkdirSync(dir, { recursive: true });
    const hosts = new HostManager({ dataDir: dir }); hosts.setDialToken('mac1', 'x'.repeat(64)); const hid = hosts.findByDeviceId('mac1').id;
    const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3 }), set = { v }, timers = [];
    const exitProxy = new Exit({ hosts, grants: GS.create({ dataDir: dir }), dataDir: dir, userTodos, log: () => { } });
    const asker = Ask.create({ hosts, userTodos, instanceKind: 'cluster', settingOf: () => set.v, leftOf: (p) => hosts.leftOf(p), timers: { set: (fn) => { const h = { fn, live: true }; timers.push(h); return h; }, clear: (h) => { if (h) h.live = false; } } });
    hosts.hubActs = asker;
    const s = { paid: 0, looks: 0, checks: 0, closed: [], between: null }, { endsSaid, nothingWaits, check } = asker;   // the looks for a notice to close, the acts judged, each close's answer; `between`: done once after the look's read
    asker.endsSaid = (id) => { s.looks++; const r = endsSaid(id), f = s.between; s.between = null; f?.(); return r; }; asker.nothingWaits = (...z) => { const r = nothingWaits(...z); s.closed.push(r); return r; }; asker.check = (...z) => { s.checks++; return check(...z); };
    const link = fakeDm(hosts.actGateFor(hid)), was = link.conn.mux.control;
    link.conn.mux.control = (m) => { if (!HOLD.stopOf(m)) return was(m); link.sent.push(m); setImmediate(() => { const r = link.conn.pending.get(m.id); link.conn.pending.delete(m.id); r({ id: m.id, code: 0, stdout: 'VS-HOLD-STOP ENDED\n', stderr: '' }); }); };
    hosts.deviceBounded = async () => link.dm; hosts.dialOnline = () => true;
    const sessions = new Map([['w-1', { mode: 'terminal', keeperSid: 'h-1', _dialDeviceId: 'mac1', backend: 'plain', name: 'Build' }]]);
    const X = Holds.create({ rootDir: dir, hosts, activeSessions: sessions, bridge: {}, terminalOnly: (b) => b === 'plain', locksOf: () => '', retryMs, log: () => { } });
    const pay = hosts.payOwed; hosts.payOwed = (id) => { s.paid++; return pay(id); };
    const notice = () => (userTodos.snapshot().open || []).filter((i) => i.action && i.action.type === ASK.STANDING_TYPE), owed = () => { try { return fs.readdirSync(path.join(dir, 'data/agentd/hold-owed')).sort().join(); } catch { return ''; } };
    X.holdOf('w-1'); sessions.clear();   // its window is seen, and is gone for good
    const went = X.windowGone({ sid: 'w-1', deviceId: 'mac1', hold: { sid: 'h-1', resumable: false }, seen: true });
    let over = false; went.then(() => { over = true; }); await until(() => over || notice().length === 1); const card = notice()[0] || { action: {} }, held = asker.list().length === 1 && link.sent.length === 0;
    const fire = () => { for (const h of timers.splice(0)) if (h.live) { h.live = false; h.fn(); } };
    if (!still) { fire(); await went; }
    const out = { card, held, refused: [owed(), link.sent.length, notice().length] };
    const count = () => (asker.standingList()[0] || {}).count;
    return { s, set, hid, dir, went, sessions, X, link, asker, exitProxy, userTodos, notice, owed, out, count, fire, hosts, listed: (o) => exitProxy.setAccess(hid, o, { by: 'user' }), gone: (n) => until(() => owed() === '' && link.sent.length === 1, n) };
  };
  const a = await scene('real'), OWED = 'h-1@mac1';
  ok(a.out.held && a.out.card.text === TITLE && a.out.card.kind === 'notice' && a.out.card.action.by === P.BY_LEFT && a.out.card.detail.startsWith('The last one asked about ran in the terminal Build.') && a.out.card.detail.includes(WAITS) && !a.out.card.detail.includes(NONE), 'a terminal\'s window is gone for good on a machine that asks first: one standing notice names what may run on, its terminal and that its end waits; nothing is sent', a.out.card);
  ok(J(a.out.refused) === J([OWED, 0, 1]), 'unanswered, it is refused: nothing is sent, the end is owed on disk, the notice stands', a.out.refused);
  await a.listed({ use: { mode: 'everyone' } }); const paid0 = a.s.paid;
  await a.listed({ hub: { mode: 'ask' } }); const asked = await until(() => a.count() === 2 && a.notice().length === 1);
  ok(paid0 === 0 && a.s.paid === 1 && asked && a.link.sent.length === 0 && a.owed() === OWED, 'another list of that machine changed asks nothing; its Hub automation changed asks at once, and what the new list refuses stays refused and owed', { paid0, paid: a.s.paid, count: a.count(), owed: a.owed() });
  await a.listed({ hub: { mode: 'everyone' } }); const sent = await a.gone(); const m = a.link.sent[0] || {};
  ok(sent && HOLD.stopOf(m) === 'h-1' && m.by === P.BY_LEFT && !JSON.stringify(m).includes('Build') && a.notice().length === 0 && a.userTodos.get(a.out.card.id).status === 'done', 'ALWAYS ALLOW: the owed end goes AT ONCE, with no dial-in between; the notice closes; the terminal\'s name never leaves this hub', { sent: a.link.sent.map((x) => [x.op, x.by]), owed: a.owed(), notices: a.notice().length });
  const XR = M.load('src/exit-proxy.js', anchored(read('src/exit-proxy.js'), 'if (v.changed.hub) { try { this.hosts.payOwed?.(hostId); } catch { } }', '', 'a changed list asks for what is owed'), 'hub-act-listdeaf').ExitProxyManager, b = await scene('red', { Exit: XR });
  await b.listed({ hub: { mode: 'everyone' } }); const late = await b.gone(30);
  ok(b.out.held && !late && b.link.sent.length === 0 && b.owed() === OWED && b.notice().length === 0, 'RED CONTROL: a list writer that tells nobody closes the notice and the program runs on until the machine happens to dial in again', { owed: b.owed(), sent: b.link.sent.length });
  const AR = M.load('src/server/hub-act-ask.js', anchored(read('src/server/hub-act-ask.js'), 'try { hosts.payRefused?.(mayAsk); } catch { }', '', 'the setting asks for what is owed'), 'hub-act-settingdeaf');
  const bySetting = async (tag, o, n) => { const c = await scene(tag, o), notices = c.out.refused[2]; c.set.v = 'everyone'; const closed = c.asker.reevaluate(); return [notices, closed, await c.gone(n), c.owed()]; };
  const [st, stR, nv, nvR] = [await bySetting('setting', {}), await bySetting('setting-red', { Ask: AR }, 30), await bySetting('never', { v: 'nobody' }), await bySetting('never-red', { v: 'nobody', Holds: M.load('src/server/dial-holds.js', anchored(read('src/server/dial-holds.js'), '      if (POLICY_REFUSALS.includes(code)) barred.set(hostId, (barred.get(hostId) || new Set()).add(refusedEnd(sid, by)));\n', '', 'an end a machine refused is remembered'), 'dial-holds-forgetful') }, 30)];
  ok(J(st) === J([1, 1, true, '']) && J(stR) === J([1, 1, false, OWED]), 'the instance-wide setting allows it: the next re-judge asks for it too; RED CONTROL (a copy that only closes the notice): it stays owed', { st, stR });
  ok(J(nv) === J([0, 0, true, '']) && J(nvR) === J([0, 0, false, OWED]), 'the setting was Never (a refusal with no notice at all) and allows it now: asked for as well; RED CONTROL (a copy that remembers no refusal): it stays owed', { nv, nvR });
  // Never, then Ask first, within the quiet minutes of the refusal: the person chose to be asked
  const again = async (tag, o, n) => { const c = await scene(tag, o); await c.listed({ hub: { mode: 'nobody' } }); const shut = c.notice().length; await c.listed({ hub: { mode: 'ask' } }); const up = await until(() => c.asker.list().length === 1, n); return [shut, up, c.notice().length, c.link.sent.length, c.owed()]; };
  const [ag, agR] = [await again('again', {}), await again('again-red', { Ask: M.load('src/server/hub-act-ask.js', anchored(read('src/server/hub-act-ask.js'), "    for (const dk of [...recent.keys()]) if (dk.startsWith(`${String(hostId)}\\n`)) recent.delete(dk);", '', 'the old list\'s quiet minutes end with it'), 'hub-act-quietkept') }, 30)];
  ok(J(ag) === J([0, true, 1, 0, OWED]) && J(agR) === J([0, false, 0, 0, OWED]), 'NEVER, THEN ASK FIRST: the person is asked at once; RED CONTROL (a copy that keeps the refusal\'s quiet minutes): refused in silence, no notice and no later ask', { ag, agR });
  // the program is taken up again (a Resume), and nothing of the hub's own is owed there any more
  const taken = async (tag, o, n) => { const c = await scene(tag, o); await c.X.owe('h-2', 'mac1', 'x', { gone: true }); await c.X.take('h-1', 'mac1'); await until(() => c.notice().length === 0, 30); const one = c.notice().length; await c.X.take('h-2', 'mac1'); await until(() => c.notice().length === 0, n); return [one, c.notice().length, c.owed()]; };
  const [tk, tkR] = [await taken('taken', {}), await taken('taken-red', { Holds: M.load('src/server/dial-holds.js', anchored(read('src/server/dial-holds.js'), '    if (had.length) { const h = machineOf(deviceId); if (h) noticeOver(h.id); }\n', '', 'a notice whose end is taken up'), 'dial-holds-noticekept') }, 30)];
  ok(J(tk) === J([1, 0, '']) && J(tkR) === J([1, 1, '']), 'A PROGRAM TAKEN UP AGAIN waits for no answer: the notice goes with the last end owed there, and stands while another is; RED CONTROL (a copy that never looks): «The program\'s end waits for your answer», with nothing owed', { tk, tkR });
  const HAA = read('src/server/hub-act-ask.js'), DHS = read('src/server/dial-holds.js'), askRed = (a, to, tag) => ({ Ask: M.load('src/server/hub-act-ask.js', anchored(HAA, a, to, tag), `hub-act-${tag}`) }), holdRed = (a, to, tag) => ({ Holds: M.load('src/server/dial-holds.js', anchored(DHS, a, to, tag), `dial-holds-${tag}`) });
  // an automation's own Terminate, as the server's road gives it (src/ws-handler.js: the holds' stop, then what was refused is owed under that name). Its notice counts that
  // asker's other acts too; a Resume then takes the program up
  const BY = 'system:automation-k1', LS = (c) => codeOf(c.link.dm.runCmd('ls', [], { by: BY }));
  const auto2 = async (tag, o, n) => {
    const c = await scene(tag, o), of = () => (c.notice().find((i) => i.action.by === BY) || { detail: '' }).detail, says = () => [of().includes(WAITS), of().includes(NONE), of().startsWith('The last one asked about')], r = [];
    const p = c.X.stop(c.hid, 'h-3', { by: BY }); await until(() => c.asker.list().length === 1); c.fire(); const answer = await p; await c.X.owe('h-3', 'mac1', 'its machine did not answer the Terminate', { by: BY }); r.push(answer, says());
    r.push(await LS(c)); c.fire(); r.push(says());   // its next refused act is another command
    r.push((o.Ask || ASK).create({ hosts: c.hosts, userTodos: c.userTodos }).endsSaid(c.hid).map((e) => e.by).sort());   // the next start's asker reads the stored notices
    await c.X.take('h-3', 'mac1'); await until(() => says()[1], n); await LS(c); c.fire(); r.push(says(), c.notice().length, c.owed(), c.link.sent.length); return r;
  };
  const OWN = 'st.by === P.BY_LEFT || st.left)).map(', BOTH = [BY, P.BY_LEFT].sort();
  const [au, auR, auL] = [await auto2('auto', {}), await auto2('auto-red', askRed(OWN, 'st.by === P.BY_LEFT)).map(', 'ownalone'), 30), await auto2('auto-last', askRed('st.left = left(payload) || (st.left ? { name: null } : null);', 'st.left = left(payload);', 'lastact'), 30)];
  ok(J(au) === J([null, [true, false, false], 'ask_standing', [true, false, false], BOTH, [false, true, false], 2, OWED, 0]) && J(auR) === J([null, [true, false, false], 'ask_standing', [true, false, false], [P.BY_LEFT], [true, false, false], 2, OWED, 0]), 'AN AUTOMATION\'S TERMINATE, refused and owed, whose program is taken up again: its notice stays and says that nothing waits on it (known to the next start too); the hub\'s own, with an end still owed, stands as it was; RED CONTROL (a copy that looks at the hub\'s own alone): «The program\'s end waits for your answer», with nothing of its owed', { au, auR });
  ok(J(auL.slice(1, 5)) === J([[true, false, false], 'ask_standing', [false, true, false], [P.BY_LEFT]]), 'SAID ONCE, IT STAYS until nothing of that asker\'s waits: its next refused act, another command, leaves «The program\'s end waits» standing; RED CONTROL (a copy whose sentence follows the last act alone): «Nothing waits on it», with that end still owed', { au: au.slice(1, 5), auL });
  // the terminal's name stands on it as long as the last act asked about was such an end
  const c3 = await scene('named'); c3.sessions.set('w-3', { mode: 'terminal', keeperSid: 'h-3', _dialDeviceId: 'mac1', backend: 'plain', name: 'Logs' }); c3.X.holdOf('w-3'); c3.sessions.clear();
  const p3 = c3.X.stop(c3.hid, 'h-3', { by: BY }); await until(() => c3.asker.list().length === 1); const of3 = () => c3.notice().find((i) => i.action.by === BY).detail, d1 = of3(); c3.fire(); await p3; await LS(c3); c3.fire(); const d2 = of3();
  ok(d1.startsWith('The last one asked about ran in the terminal Logs.\n') && d1.includes(WAITS) && !d2.includes('Logs') && d2.includes(WAITS), 'the terminal\'s name is said of the last act asked about: another command takes the name off, not the wait', { d1, d2 });

  // A COUNT MOVES WITH AN ASK ALONE: another end's look comes by the clock (its window is still on its way), and the refused one is not asked with it
  const SKIP = holdRed("      if (barred.get(hostId)?.has(refusedEnd(row.sid, row.by))) continue;", '', 'askedalong');
  const climbs = async (tag, o) => {
    const c = await scene(tag, { ...o, retryMs: 4 }), n0 = c.count(), meta = path.join(c.dir, 'data/session-meta'); fs.mkdirSync(meta, { recursive: true });
    fs.writeFileSync(path.join(meta, 'cw-h-9.json'), J({ mode: 'terminal', dialDeviceId: 'mac1', webuiSessionId: 'h-9', keeperSid: 'h-9' })); c.sessions.set('cw-h-9', { mode: 'terminal', _metaUnread: { sock: 'cw-h-9', id: 'h-9', why: 'files' } });
    await c.X.owe('h-9', 'mac1', 'x', { gone: true }); const l0 = c.s.looks, looked = await until(() => c.s.looks >= l0 + 3), up = c.count() - n0; c.sessions.clear(); await until(() => c.X._waiting() === 0); return { looked, up, sent: c.link.sent.length, owed: c.owed() };
  };
  const [cl, clR] = [await climbs('climbs', {}), await climbs('climbs-red', SKIP)], TWO = 'h-1@mac1,h-9@mac1';
  ok(J(cl) === J({ looked: true, up: 0, sent: 0, owed: TWO }) && clR.looked && clR.up >= 2 && clR.owed === TWO, 'TWO ENDS ON ONE MACHINE, one refused, the other\'s window still on its way: three looks for that one, and «Refused N times» stands where it stood; RED CONTROL (a copy that asks for both): it climbs, and nobody did anything', { cl, clR });

  // THE SETTING, from Never to Ask first: it has no event, so the ten-minute look asks, once; then the notice stands. A Deny is one
  const look = async (c, n) => { c.asker.reevaluate(); const up = await until(() => c.asker.list().length === 1, n); c.fire(); await c.X.settle(c.hid); return up; };
  const looks = async (tag, o, deny = false) => { const c = await scene(tag, { v: 'nobody', ...o }), r = [c.notice().length]; c.set.v = 'ask'; r.push(await look(c, o.none ? 20 : 400)); if (deny) await c.asker.answer(c.asker.standingList()[0].askId, { answer: 'deny', by: 'user' }); await look(c, 8); await look(c, 8); return [...r, c.count() || 0, c.notice().length, c.link.sent.length, c.owed()]; };
  const ONE = "&& !standing.has(P.subjectKey(hostId, 'run', by))", ASKS = "(pol === 'ask' && P.background(";
  const [lk, lkD, lkR, lkN] = [await looks('looks', {}), await looks('looks-deny', {}, true), await looks('looks-red', askRed(ONE, '', 'askedagain')), await looks('looks-none', { ...askRed(ASKS, "(pol === 'never' && P.background(", 'neverasked'), none: true })];
  ok(J(lk) === J([0, true, 1, 1, 0, OWED]) && J(lkD) === J([0, true, 1, 0, 0, OWED]) && J(lkR) === J([0, true, 3, 1, 0, OWED]) && J(lkN) === J([0, false, 0, 0, 0, OWED]), 'THE INSTANCE-WIDE SETTING, NEVER, THEN ASK FIRST: the next ten-minute look asks, once; the two after it ask nothing, a Deny standing there or the notice; RED CONTROLS: a copy that asks whatever stands there asks at each look; one that asks only where it is allowed never does', { lk, lkD, lkR, lkN });
  const agentAsk = async (by) => { const c = await scene(`who-${by.slice(0, 5)}`, { v: 'nobody' }); await c.X.stop(c.hid, 'h-4', { by }); await c.X.owe('h-4', 'mac1', 'x', { by }); await c.X.forget('h-1', 'mac1'); c.set.v = 'ask'; return [await look(c, by.startsWith('agent:') ? 20 : 400), c.owed()]; };   // (where a card is to come it is waited for: the clock that is rung before it stands is rung by nobody again)
  const [agA, agS] = [await agentAsk('agent:claude:c1'), await agentAsk('system:automation-k1')];
  ok(J(agA) === J([false, 'h-4@mac1']) && J(agS) === J([true, 'h-4@mac1']), 'an agent\'s ask is a card of a minute: no look puts it up again; an automation\'s is asked so', { agA, agS });

  // a stricter change with a notice standing: one pass, nothing sent, and no look asks again
  const strict = async (tag, o) => { const c = await scene(tag, o), k0 = c.s.checks, l0 = c.s.looks; await c.listed({ hub: { mode: 'nobody' } }); await until(() => c.s.looks > l0); const once = [c.s.looks - l0, c.s.checks - k0]; for (let i = 0; i < 2; i++) { c.asker.reevaluate(); await c.X.settle(c.hid); } return [...once, c.s.checks - k0, c.link.sent.length, c.notice().length, c.owed()]; };
  const [sr, srR] = [await strict('strict', {}), await strict('strict-red', SKIP)];
  ok(J(sr) === J([1, 1, 1, 0, 0, OWED]) && J(srR) === J([1, 1, 3, 0, 0, OWED]), 'ASK FIRST, THEN NEVER, a notice standing: it closes, what is owed is asked in one pass, refused, nothing sent, and later looks ask nothing; RED CONTROL (a copy that remembers no refusal at its looks): asked at each of them', { sr, srR });

  // WHAT MAY NOT CLOSE A NOTICE: something came between the look's read and its close
  const STOP8 = HOLD.stopSpec({ sid: 'h-8' }), GUARD = (g, tag) => askRed("if (!st || st.state === 'denied' || st.count !== count || byKey.has(st.dk)) return false;", `if (!st || ${g}) return false;`, tag);
  const refusedSince = (c) => { c.link.dm.runCmd(STOP8.cmd, STOP8.args, { by: P.BY_LEFT }).catch(() => { }); }, deniedSince = (c) => { c.asker.answer(c.out.card.action.askId, { answer: 'deny', by: 'user' }).catch(() => { }); };
  const since = async (tag, o, between) => { const c = await scene(tag, { ...o, still: !between }); if (between) c.s.between = () => between(c); await c.X.take('h-1', 'mac1'); await until(() => c.s.closed.length > 0); const r = [c.s.closed[0], c.notice().length, (c.asker.standingList()[0] || {}).state || null]; c.fire(); await c.went; return r; };
  const gd = [await since('g-count', {}, refusedSince), await since('g-deny', {}, deniedSince), await since('g-card', {})], gdR = [await since('g-count-red', GUARD("st.state === 'denied' || byKey.has(st.dk)", 'nocount'), refusedSince), await since('g-deny-red', GUARD('st.count !== count || byKey.has(st.dk)', 'nodeny'), deniedSince), await since('g-card-red', GUARD("st.state === 'denied' || st.count !== count", 'nocard'))];
  ok(J(gd) === J([[false, 1, 'open'], [false, 0, 'denied'], [false, 1, 'open']]) && J(gdR) === J(Array(3).fill([true, 0, null])), 'A NOTICE IS NOT CLOSED BY WHAT WAS READ BEFORE: one more refusal since, a Deny since (it holds), a card that is up; RED, each a copy without that guard: the new refusal has no notice, the Deny is forgotten, the card goes under the person\'s hand', { gd, gdR });
  // the look at the end of a pass: a person's own Terminate ends the last program there while the list still asks
  const own1 = async (tag, o) => { const c = await scene(tag, o); await c.X.owe('h-1', 'mac1', 'its machine did not answer the Terminate', { by: 'human:local' }); await c.X.settle(c.hid); return [c.link.sent.map((m) => m.by).join(), c.owed(), c.notice().length, c.asker.policyFor(c.hid).policy]; };
  const [ow, owR] = [await own1('own', {}), await own1('own-red', holdRed('await pass(hostId); await noticeOver(hostId); }', 'await pass(hostId); }', 'nolook'))];
  ok(J(ow) === J(['human:local', '', 0, 'ask']) && J(owR) === J(['human:local', '', 1, 'ask']), 'A PERSON\'S OWN TERMINATE ends the last program there while the list still asks: the notice goes with it; RED CONTROL (a copy with no look after its pass): it says that an end waits', { ow, owR });
  // what could not be read may still be owed: the notice stands
  const dark = async (tag, o, how) => { const c = await scene(tag, o); await c.X.forget('h-1', 'mac1'); how(c); const l0 = c.s.looks; await c.X.settle(c.hid); return [c.s.looks - l0, c.notice().length]; };
  const heldNow = (c) => { c.hosts.held = () => true; }, shut = (c) => { const d = path.join(c.dir, 'data/agentd/hold-owed'); fs.rmSync(d, { recursive: true, force: true }); fs.writeFileSync(d, ''); };
  const dk = [await dark('d-held', {}, heldNow), await dark('d-shut', {}, shut), await dark('d-read', {}, () => { })], dkR = [await dark('d-held-red', holdRed('if (!said.length || hosts.held?.()) return;', 'if (!said.length) return;', 'heldclosed'), heldNow), await dark('d-shut-red', holdRed('if (!lookAgain) for (const n of said)', 'for (const n of said)', 'shutclosed'), shut)];
  ok(J(dk) === J([[1, 1], [1, 1], [1, 0]]) && J(dkR) === J([[1, 0], [1, 0]]), 'IT STANDS while the machines list is held, and while the folder of what is owed cannot be read; read and empty, it goes; RED, each a copy without that condition: closed on what nobody read', { dk, dkR });
  ok(gateOf(/\n    leftOf: \(payload\) => hosts\.leftOf\?\.\(payload\) \|\| null,/.test(read('src/server/hub-act-ask.js'))) && verdictOf((read('src/ws-handler.js').match(/holds\.stop\([^\n]*\{ by: actBy \|\| undefined \}\)/g) || []).length === 2), 'the wiring: the server\'s asker reads the terminal\'s name from the holds; a Terminate no person pressed ends a held program under the same name (the holds\' own default)');
}

console.log('— ⑥ the card in the For-you row');
{
  const noop = () => { };
  const mkEl = () => ({ dataset: {}, className: '', innerHTML: '', querySelector: () => null, querySelectorAll: () => [], appendChild: noop, addEventListener: noop, setAttribute: noop, classList: { add: noop, remove: noop, toggle: noop }, style: {} });
  globalThis.window = globalThis; globalThis.addEventListener = globalThis.addEventListener || noop; globalThis.removeEventListener = globalThis.removeEventListener || noop;
  globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
  globalThis.document = { createElement: mkEl, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, removeEventListener: noop, documentElement: { style: {}, lang: 'en' }, body: mkEl(), head: mkEl() };
  const R = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-row.js')).href);
  const w = P.cardOf({ by: 'system:usage-harvest', machine: 'mac1', kind: 'files', summary: 'write /home/u/.vibespace/cursor.json · 40 B' });
  const ctx = { t: (x, p) => (p ? x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : x), wordsOf: (i) => i.text, detailOf: (i) => i.detail, nameFor: () => 'Machines', replyState: () => ({ show: false }) };
  const html = R.renderRow({ item: { id: 'ut-h', text: w.text, detail: w.detail, urgency: 'urgent', action: { type: 'hub-act-ask', askId: 'a1', hostId: 'h', machine: 'mac1', kind: 'files' }, createdAt: Date.now() } }, ctx).innerHTML;
  const plan = html.indexOf('ut-proposal-plan'), ans = html.indexOf('ut-hub-answer');
  const btns = [...html.matchAll(/data-answer="(\w+)">([^<]+)</g)].map((m) => `${m[1]}:${m[2]}`);
  ok(plan >= 0 && ans > plan && btns.join('|') === 'once:Allow once|always:Always on this machine|deny:Deny' && gateOf(/write \/home\/u\/\.vibespace\/cursor\.json/.test(html.slice(plan, ans))) && !/ut-detail-exp/.test(html), 'what it would do, whole, ABOVE Allow once / Always on this machine / Deny (never folded below)', btns);
  ok(gateOf(/ut-exit-allow ut-hub-once/.test(html)) && gateOf(/ut-exit-allow ut-hub-always/.test(html)) && verdictOf(/ut-exit-deny ut-hub-deny/.test(html)), 'Allow once and Always are armed like every Allow (press-arm: .ut-exit-allow)');
  const done = R.renderRow({ item: { id: 'ut-h', text: w.text, detail: w.detail, status: 'done', resolvedAt: Date.now(), action: { type: 'hub-act-ask', askId: 'a1' }, createdAt: Date.now() }, resolved: true }, ctx).innerHTML;
  ok(!/data-answer="once"/.test(done), 'a resolved card offers no answer');
  ok(gateOf(require('../src/inbox-reply.js').ANSWER_ACTION_TYPES.includes('hub-act-ask')) && (verdictOf(/'hub-act-ask': 'askId'/.test(read('src/user-todos.js'))) || verdictOf((() => { try { return require('../src/foryou-actions.js').ACTION_IDENTITY['hub-act-ask'] === 'askId'; } catch { return false; } })())) /* lane ledger-dedup-law r8: the merge with wake-approve-card — the registry's row */, 'a typed reply never answers it (its buttons do); one item per ask');
  ok(gateOf(/const hubAsk = !resolved && i\.action && \(i\.action\.type === 'hub-act-ask'/.test(read('src/lib/inbox-window-layout.js'))) && gateOf(/'hub-once', \.\.\.\(hubAsk\.type === 'vault-grant-ask' \? \['grant-8h'\] : hubAsk\.type === 'vault-run-ask' \? \[\.\.\.\(hubAsk\.window \? \['shape-window'\] : \[\]\), \.\.\.\(hubAsk\.always \? \['shape-always'\] : \[\]\)\] : \[hubAsk\.type === 'automation-ask' \? 'auto-always' : hubAsk\.type === 'pool-cross-provider' \? 'pool-always' : hubAsk\.type === 'pool-bound-move' \? 'pool-bound-always' : 'hub-always'\]\), 'hub-deny'/.test(read('src/lib/inbox-window-layout.js'))) && verdictOf(/if \(a === 'hub-once' \|\| a === 'hub-always' \|\| a === 'hub-deny'/.test(read('src/lib/inbox-window.js'))), /* design q-046: an automation ask shares the three buttons (its Always grants the key) */ 'the For-you window answers it too (its three buttons, the same arm)');
}

console.log('— ⑥ b a refusal by name is an answer: each caller goes on as where its act broke (row B-0577)');
{
  // the REAL asker at the REAL send point and the REAL callers (src/remote-fs.js, src/hosts.js); what they do beside that link is a stand-in that writes it down
  const J = JSON.stringify, M = mutantCopies('hub-act-answer', REPO), { RemoteFs } = require('../src/remote-fs.js'), gone = async () => { throw Object.assign(new Error('the link is gone'), { stage: 'connect' }); };
  const acts = async (hub, by, { Fs = RemoteFs, Hm = HostManager, broken = false } = {}) => {
    const w = world({ instanceKind: 'local', hub }), over = [], codes = [], dm = broken ? Object.assign(Object.create(w.dm), { fsWrite: gone, fsMkdir: gone, fsRm: gone, runCmd: gone }) : w.dm;
    const hosts = { get: () => ({ id: 'h1', name: 'mac1' }), dataPlaneOn: () => true, deviceBounded: async () => dm, _ssh: async () => { over.push('an end'); return 'VS_OK'; }, invalidateDiscovery: () => { } };
    const files = new Fs(hosts).as(by); files._sshWrite = async () => { over.push('a write'); return {}; }; files._run = async () => { over.push('a command'); return Buffer.from(''); };
    for (const act of [() => files.write('h1', '/w/a', Buffer.from('x')), () => files.mkdir('h1', '/w/d'), () => files.remove('h1', '/w/a'), () => Hm.prototype.killRemotePid.call(hosts, 'h1', 4242, { start: 'l1', by })]) { const p = codeOf(act()); await settle(); w.fire(); codes.push(await p); }
    return { codes: codes.join(), sent: ops(w.sent).join(), over: over.join() };
  };
  const ALL = 'fs-op,fs-op,fs-op,run-cmd', four = (c) => [c, c, c, c].join(), never = await acts('nobody', 'agent:claude:c1'), asked = await acts('ask', 'system:hosts'), person = await acts('nobody', 'human:local'), cut = await acts('nobody', 'agent:claude:c1', { broken: true });
  ok(never.codes === four('hub_act_denied') && asked.codes === 'ask_expired,ask_standing,ask_standing,ask_expired' && [never, asked].every((r) => r.sent === '' && r.over === ''), 'a file written, a folder made, a file removed, a program ended: what the list does not let through is refused by that name and is not done, for «Never» and for an ask nobody answers', { never, asked });
  ok(person.sent === ALL && person.over === '' && cut.sent === '' && cut.over === 'a write,a command,a command,an end' && cut.codes === four('sent'), 'a person\'s act goes on the device\'s link as before; where that LINK fails, each caller does as before', { person, cut });
  const deaf = M.write('src/device-acts.js', anchored(read('src/device-acts.js'), 'ASK_REFUSALS.includes(e.code)', 'false', 'the refusal not known by its name'), 'answer-unheard'), overIt = (rel, asks) => M.load(rel, anchored(read(rel), asks, asks.replace("'./device-acts.js'", J(deaf)), `${rel} over it`), 'answer-unheard');
  const red = await acts('nobody', 'agent:claude:c1', { Fs: overIt('src/remote-fs.js', "{ refusedByName } = require('./device-acts.js')").RemoteFs, Hm: overIt('src/hosts.js', "if (require('./device-acts.js').refusedByName(e)) throw e; if (h.transport === 'dial')").HostManager });
  ok(red.sent === '' && red.over === cut.over, 'RED (the refusal not known by its name, copies): the four are taken for acts whose link failed', red);
  ok(J(DA.ASK_REFUSALS) === J(P.REFUSALS) && P.REFUSALS.every((code) => DA.refusedByName({ code })) && ![null, {}, { code: 'request-timeout' }, { code: 'op-not-allowed' }, new Error('hub_act_denied')].some((e) => DA.refusedByName(e)), 'the names are the asker\'s own table; a lost link, a timeout and the words alone are none of them', DA.ASK_REFUSALS);
}

console.log('— ⑥ c a press is its person\'s act on the machine too: the mounts (row B-0577; a design\'s knob: test-design-routes)');
{
  // the REAL mounts (src/machine-mounts.js, src/device-mount.js) over the REAL asker at the REAL send point; the machine's answers and the `ssh` on the hub's own path are stand-ins, the second writes down what it was started for
  const J = JSON.stringify, M = mutantCopies('hub-act-press', REPO), MM_REL = 'src/machine-mounts.js', DMT = require('../src/device-mount.js'), MW = require('../src/mount-error-words.js'), MACHINE_MOUNTS = require('../src/machine-mounts.js');
  const bin = path.join(tmp, 'press-bin'), sshSaid = path.join(tmp, 'press-ssh'); fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh\necho started >> '${sshSaid}'\necho Linux\n`, { mode: 0o755 });
  const FOLDER = path.join(tmp, 'press-folder'); fs.mkdirSync(FOLDER);
  let benches = 0;
  const bench = (list, { MMx = MACHINE_MOUNTS, dial = false } = {}) => {
    const w = world({ instanceKind: 'local', hub: list }), dir = path.join(tmp, `press-${w.hid}-${++benches}`); fs.mkdirSync(dir); fs.rmSync(sshSaid, { force: true });
    const wire = w.conn.mux.control; w.conn.mux.control = (m) => {   // what that machine answers: a Linux with its own mount program; no folder server
      if (m.op !== 'run-cmd') { wire(m); return; }
      w.sent.push(m); const line = [m.cmd, ...(m.args || [])].join(' ');
      setImmediate(() => { const r = w.conn.pending.get(m.id); w.conn.pending.delete(m.id); r({ id: m.id, code: 0, stderr: '', stdout: line === 'uname -s' ? 'Linux\n' : line.includes('echo "$HOME"') ? '/home/u\n' : /echo yes/.test(line) ? 'yes\n' : '' }); });
    };
    const hosts = { get: () => ({ id: 'h1', name: 'mac1', ...(dial ? { transport: 'dial', deviceId: 'mac1' } : {}) }), dialOnline: () => true, dataPlaneOn: () => true, deviceBounded: async () => w.dm, sshArgs: () => ['u@box'], sshEnv: () => ({ PATH: `${bin}:/usr/bin:/bin` }) };
    const revoked = [], mm = new MMx.MachineMounts({ dataDir: dir, hosts, mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: 'a-made-up-share', rec: { id: 't1' } }), revoke: (id) => revoked.push(id) }, localPort: () => null, publicUrl: () => 'http://127.0.0.1:9' });
    clearInterval(mm._sweep); mm._realpath = async (p) => p; mm._resolveReals = async () => { for (const r of mm._state.mounts) if (r.dir === 'pull') mm._realMp.set(r.id, r.mountpoint); return []; }; mm._recheckPairs = async () => { };
    const who = () => [...new Set(w.sent.map((m) => m.by))].join(), overSsh = () => (fs.existsSync(sshSaid) ? 'by ssh' : '');
    return { w, mm, who, overSsh, revoked };
  };
  const PUT = { id: 'mm-put', dir: 'push', hostId: 'h1', folder: FOLDER, mountpoint: '/home/u/x', mode: 'ro', os: 'linux', method: 'rclone-webdav', tokenId: 't0', tunnelPort: null, mountedAt: 1 };
  const PULL = { id: 'mm-pull', dir: 'pull', hostId: 'h1', remotePath: '/srv/a', mountpoint: path.join(tmp, 'press-mp'), createdAt: 1 }, letGo = DMT.releaseStale; DMT.releaseStale = async () => { };   // the folder here is this suite's own: nothing is mounted on it
  /** the four presses on a folder of here shown there, then the two on a folder of there shown here → what each came to · who the machine was asked by · whether anything went by ssh */
  const presses = async (list, by, o) => {
    const b = bench(list, o), did = [], go = async (name, act) => { const p = act().then((r) => (r && r.machineSide ? `${name}: ${r.machineSide}` : name), (e) => `${name}: ${e.code || e.message}`); await Promise.race([p, new Promise((r) => { setTimeout(r, 40); })]); b.w.fire(); did.push(await p); return b.mm._state.mounts[0]; };   // one that is over is waited for no longer
    const row = await go('mount', () => b.mm.mountPush('h1', { folder: FOLDER, by })), again = row && await go('mount again', () => b.mm.remount(row.id, { by }));
    if (again) await go('unmount', () => b.mm.unmount(again.id, { by }));
    b.mm._state.mounts = [{ ...PUT }]; await go('the machine removed', () => b.mm.onMachineUnpaired('h1', { by }).then((sides) => ({ machineSide: sides.map((x) => x.side).join() })));
    b.mm._state.mounts = [{ ...PULL }]; await go('mounted here again', () => b.mm.remount('mm-pull', { by }));
    return { did, who: b.who(), served: b.w.sent.filter((m) => m.op === 'serve-folder').length, over: b.overSsh(), row: b.mm.list()[0] };
  };
  const DID = ['mount', 'mount again', 'unmount', 'the machine removed', 'mounted here again: serve_folder_failed'], here = 'human:0123456789ab', clicks = {};   // this machine has no folder server: the ask for one went out, which is this leg's
  for (const list of ['nobody', 'ask']) for (const dial of [false, true]) clicks[`${list}${dial ? ', dials in' : ''}`] = await presses(list, here, { dial });
  ok(Object.values(clicks).every((r) => J(r.did) === J(DID) && r.who === here && r.served === 1 && r.over === ''), 'on a machine set to Never or to Ask, reached by ssh or dialing in: each press on a mount, either way round, is carried out there on the agent\'s link in its person\'s name; nothing is asked about it', clicks);
  const token = await presses('nobody', null), NOBODY = ['mount: hub_act_denied', 'the machine removed: not-reached', 'mounted here again: hub_act_denied'];
  ok(J(token.did) === J(NOBODY) && token.who === '' && token.over === '', 'a request that names no person (an agent\'s token): refused by the list\'s own name, nothing sent, nothing done', token);
  const unnamed = M.load(MM_REL, anchored(anchored(read(MM_REL), 'timeoutMs: 60000, by: by || AS_HUB }', 'timeoutMs: 60000, by: AS_HUB }', 'the person not handed down'), 'mountpoint: rec.mountpoint, by,', 'mountpoint: rec.mountpoint,', 'nor for a folder of there'), 'press-unnamed'), redNamed = await presses('nobody', here, { MMx: unnamed });
  ok(J(redNamed.did) === J(NOBODY), 'RED (the person not handed down, a copy): the person\'s own presses are refused', redNamed);
  const heard = M.load(MM_REL, anchored(read(MM_REL), "        if (refusedByName(e)) throw e;   // row B-0577: judged", "        if (false) throw e;   // row B-0577: judged", 'a run\'s refusal not known by its name'), 'press-unheard'), redHeard = await presses('nobody', null, { MMx: heard });
  ok(J(redHeard.did) !== J(NOBODY), 'RED (a run\'s refusal not known by its name, a copy): the leg above sees it', redHeard);
  // AN UNMOUNT that is not let through leaves the mount, its row and its link as they were; where its machine is being removed the row goes all the same (above)
  const pause = (ms) => new Promise((r) => { setTimeout(r, ms); }), until = async (is) => { for (let i = 0; i < 100 && !is(); i++) await pause(4); return !!is(); }, asks = (b) => b.w.cards().length > 0, copy = (from, to, tag) => M.load(MM_REL, anchored(read(MM_REL), from, to, tag), tag);
  const unmounted = async (by, MMx = MACHINE_MOUNTS) => { const b = bench('nobody', { MMx }); b.mm._state.mounts = [{ ...PUT }]; const said = await b.mm.unmount('mm-put', { by }).then((r) => r.machineSide || 'unmounted there', (e) => e.code); return `${said}, rows ${b.mm._state.mounts.length}, links ended ${b.revoked.length}`; };
  const offs = [await unmounted(null), await unmounted(here), await unmounted(null, copy('if (refusedByName(e) && !leaving) throw e; side', 'side', 'press-off-unheard'))];
  ok(J(offs) === J(['hub_act_denied, rows 1, links ended 0', 'unmounted there, rows 0, links ended 1', 'not-reached, rows 0, links ended 1']), 'an unmount that names no person is refused by name and changes nothing; a person\'s is done there. RED (the refusal taken for a machine that did not answer, a copy): the row goes, the mount stays there', offs);
  // THE LIST CHANGES IN THE MIDDLE OF A PUSH that nobody pressed: at whichever of its runs, the answer is the refusal by its name
  const flipped = async (at, MMx = MACHINE_MOUNTS) => { const b = bench('everyone', { MMx }), wire = b.w.conn.mux.control; let n = 0; b.w.conn.mux.control = (m) => { wire(m); if (++n === at) b.w.hosts.setExitAccess(b.w.hid, E.storedExit(E.patchVerdict(E.exitAccessOf(b.w.hosts.get(b.w.hid)), { hub: { mode: 'nobody' } }).access)); }; const said = await b.mm.mountPush('h1', { folder: FOLDER, by: null }).then(() => 'mounted', (e) => e.code || 'no name'); return { said, n }; };
  const whole = await flipped(0), midway = [], redMidway = [], RUNGS = copy('if (refusedByName(e)) throw e; errs.push(', 'errs.push(', 'press-rungs-unheard');
  for (let at = 1; at < whole.n; at++) { midway.push((await flipped(at)).said); redMidway.push((await flipped(at, RUNGS)).said); }
  ok(whole.said === 'mounted' && whole.n > 2 && midway.every((x) => x === 'hub_act_denied') && redMidway.includes('no name'), 'a push nobody pressed, its machine set to Never at any point of it: refused by that name. RED (a way to mount goes on to the next one over it, a copy): the name is lost', { whole, midway, redMidway });
  // …AND ITS MACHINE REMOVED just before its record is made: what the push made is taken back though that machine is not let through: its pass ends
  const removedThen = async (MMx) => { const b = bench('everyone', { MMx }), wire = b.w.conn.mux.control; let n = 0; b.w.conn.mux.control = (m) => { wire(m); if (++n === whole.n) { b.w.hosts.setExitAccess(b.w.hid, E.storedExit(E.patchVerdict(E.exitAccessOf(b.w.hosts.get(b.w.hid)), { hub: { mode: 'nobody' } }).access)); b.mm._removingHosts = new Map([['h1', 1]]); } }; const said = await b.mm.mountPush('h1', { folder: FOLDER, by: null }).then(() => 'mounted', (e) => e.code || e.message); return `${said}, rows ${b.mm._state.mounts.length}, links ended ${b.revoked.length}`; };
  const taken = await removedThen(), redTaken = await removedThen(copy('await this._unmountPush(rec, by, { leaving: true }); } catch', 'await this._unmountPush(rec, by); } catch', 'press-undo-held'));
  ok(taken === 'push_may_remain, rows 0, links ended 1' && redTaken === 'push_may_remain, rows 0, links ended 0', 'a push nobody pressed whose machine is being removed, and set to Never, as its record is made: it says a mount may remain there, and its pass ends. RED (its undo refused as an unmount is, a copy): the pass stays good', { taken, redTaken });
  // A REMOUNT PRESSED while the hub's own try waits for its answer: said so, never «Mounted»; once that try is over the press is carried out. So is one, and a Mount, that comes while that try has not begun yet and then finds it running
  const meanwhile = async (MMx = MACHINE_MOUNTS, early = null) => { const b = bench('ask', { MMx }); let go = null; const gate = new Promise((r) => { go = r; }); let waits = false; if (early) { b.mm._recheckPairs = () => { waits = true; return gate; }; b.mm._realMp.set('mm-pull', PULL.mountpoint); } b.mm._state.mounts = [{ ...PULL }]; b.mm.onMachineLinked('h1'); await until(() => (early ? waits : asks(b)));
    const press = () => (early === 'mount' ? b.mm.mountPull('h1', { remotePath: PULL.remotePath, mountpoint: PULL.mountpoint, by: here }) : b.mm.remount('mm-pull', { by: here })).then((r) => (r.live ? 'up' : 'answered, not up'), (e) => e.code || e.message), asked = press(); await pause(40); go(); const first = await asked; await until(() => asks(b)); b.w.fire(); await until(() => !b.mm._mounting.has('mm-pull') && !b.mm._landingOwed?.has('mm-pull')); return [first, await press(), b.who()]; };
  const OVER = copy('if (!gone() && !this._live.has(rec.id) && (this._mounting', 'if (false && (this._mounting', 'press-while-waiting'), told = async (MMx) => [await meanwhile(MMx), await meanwhile(MMx, 'remount'), await meanwhile(MMx, 'mount')], waited = await told(), redWaited = await told(OVER);
  ok(waited.every((r) => J(r) === J(['pull_running', 'serve_folder_failed', here])) && redWaited.every((r) => r[0] === 'answered, not up'), 'a Remount pressed while the hub\'s own try of that folder waits for an answer is told that it runs already; pressed again after, it is carried out in its person\'s name; the same where that try had not begun when the press came, a Remount or a Mount. RED (as it was, a copy): each answered as if done', { waited, redWaited });
  // NOBODY PRESSED: the hub's own heal of a folder of there, at its start or at that machine's link, stays the list's to judge; the row says why it is not up and what a person can do
  const heal = async (list, o) => { const b = bench(list, o), up = b.mm._up; let over = false; b.mm._up = (...z) => up.apply(b.mm, z).finally(() => { over = true; });   // its try has ended, however it ended
    b.mm._state.mounts = [{ ...PULL }]; b.mm.onMachineLinked('h1'); await until(() => asks(b) || over); b.w.fire(); if (!await until(() => over)) return { sent: 'its try never ended' }; const row = b.mm.list()[0]; return { sent: b.who(), code: row.errorCode || null, words: row.error || '' }; };
  const healed = { nobody: await heal('nobody'), ask: await heal('ask'), all: await heal('everyone') }, mute = M.load(MM_REL, anchored(read(MM_REL), 'if (refusedByName(e) && this._state.mounts', 'if (false && this._state.mounts', 'the row says nothing'), 'press-row-mute'), redRow = await heal('nobody', { MMx: mute });
  ok(['nobody', 'ask'].every((k) => healed[k].sent === '' && healed[k].code === 'mount_not_let' && healed[k].words === MW.WORDS.mount_not_let) && healed.all.sent === 'system:device-mount' && healed.all.code !== 'mount_not_let', 'nobody pressed: with Never, and with an ask that nobody answers, the folder is not mounted, as before, and its row says so by a code the page words, with the way out; with Always it is asked for in the hub\'s name', healed);
  ok(redRow.code === null && redRow.words === '', 'RED (as it was, a copy): the row says nothing', redRow);
  DMT.releaseStale = letGo;
  // A START's OWN LOOKS on that machine (src/ws-create.js: its home, its folder there, whether it is a repository) are its presser's; a start nobody pressed asks in the hub's name, and goes on without them
  const looks = async (list, by) => { const b = bench(list), hosts = { deviceBounded: async () => b.w.dm }, h = { id: 'h1', name: 'mac1', transport: 'dial' }, home = HostManager.prototype.homeDir.call(hosts, h, { by }), look = HostManager.prototype._hostShell.call(hosts, h, 'echo yes', { by }).then((x) => x.trim(), (e) => e.code); let over = false; Promise.allSettled([home, look]).then(() => { over = true; }); await until(() => asks(b) || !!b.who() || over); b.w.fire(); return [await home, await look, b.who()]; };
  const WSC = read('src/ws-create.js'), { pressedBy } = require('../src/spawn/line.js'), hands = [{ _actBy: here }, { _actBy: 'human:0a', _headless: true }, { _actBy: 'agent:claude:c1' }, { _actBy: 'system:automation-k1' }, { _actBy: null }, null].map((ws) => pressedBy(ws, {}) || '').join();
  const mine = await looks('nobody', here), nobodys = await looks('nobody'), open = await looks('everyone');
  ok(J(mine) === J(['/home/u', 'yes', here]) && J(nobodys) === J([null, 'hub_act_denied', '']) && open[2] === 'system:hosts' && gateOf((WSC.match(/by: pressedBy\(ws, data\) \}/g) || []).length === 7) && hands === `${here},human:0a,,,,`, 'a pressed start looks at its folder there in its person\'s name, whatever the list says (four looks, and the three reads of that machine\'s accounts); one nobody pressed, an agent\'s too, looks in the hub\'s, and is refused by name', { mine, nobodys, open, hands });
  const W = MW.WORDS.mount_not_let, page = read('src/lib/sidebar-mounts.js');
  ok(['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`${J(W)}:`)) && /press Remount now/.test(W) && /Who can use it/.test(W), 'its sentence is in the page\'s three languages and names both ways on: Remount now, and that list', W);
  ok(gateOf(page.includes("(m.errorParams && m.errorParams.held) || m.errorCode === 'mount_not_let')")) && gateOf(page.includes('if (!m.live && !(m.errorParams && m.errorParams.held) && !h.notListed) {')), 'the row shows it as text, with its Remount beside it');
  // THE DOORS: each names its person, and a request that an agent's token carries is nobody's press
  const srv = read('server.js'), doors = srv.slice(srv.indexOf('const mountBy = '), srv.indexOf('// ── Port forwarding (B-0b60'));
  ok((doors.match(/by: mountBy\(req\)/g) || []).length === 5 && gateOf(doors.includes('.pressOfReq(req) || null;')) && gateOf(read('src/routes/vault.js').includes('const pressOfReq = (req) => (isAnyBearer(req) || ')) && verdictOf(read('src/server/dial-pairing.js').includes('{ now: true, bound: removalBound, by }')), 'the five doors of the mounts and a machine\'s removal hand their person on');
}

console.log('— ⑥ d the other presses on a machine are their person\'s act too (row B-1bcc)');
{
  // each REAL module over stand-ins for the machine and its list: `hold(by)` = what the send point does with an act there on a machine set to Never (a person's goes, any other is refused by the list's name)
  const J = JSON.stringify, M = mutantCopies('hub-act-others', REPO), ME = 'human:0123456789ab', AS = (by) => by || 'nobody', quiet = { log() { }, warn() { } };
  const no = () => Object.assign(new Error('held back by the list'), { code: 'hub_act_denied', stage: 'gate' }), hold = async (by, v) => { if (!/^human:/.test(String(by))) throw no(); return v; };
  const red = (rel, from, to, tag) => M.load(rel, anchored(read(rel), from, to, tag), tag);

  // WHOSE A REQUEST IS: a page's is its person's; one that carries a credential, in whichever place, is nobody's press
  const V = require('../src/routes/vault.js'), of = (o) => V.pressOfReq({ headers: {}, query: {}, body: {}, ...o }) || 'nobody';
  const whose = [of({}), of({ headers: { authorization: 'Bearer a-made-up-one' } }), of({ query: { vsst: 'a-made-up-one' } }), of({ body: { ['tok' + 'en']: 'a-made-up-one' } })];
  ok(J(whose) === J(['human:local', 'nobody', 'nobody', 'nobody']), 'a page\'s request is its person\'s act; one that carries a credential, in its head, its address or its body, is not', whose);

  // A CONVERSATION OPENED while the hub fetches it by itself and waits for the list: the person's look goes at once, one flight all the same
  const HOSTS = 'src/hosts.js', opened = async (Hx, first, second) => {
    const h = Object.create(Hx.HostManager.prototype), sent = [], waits = [];
    Object.assign(h, { dataDir: fs.mkdtempSync(path.join(tmp, 'others-')), get: () => ({ id: 'h1', name: 'mac1', transport: 'dial' }), deviceBounded: async () => ({ runCmd: (c, a, { by }) => { sent.push(AS(by)); return /^human:/.test(String(by)) ? tick().then(() => ({ stdout: '' })) : new Promise((r, x) => { waits.push(x); }); } }) });
    const ask = (by) => { const f = h._fetchRemoteByFind('h1', '-name x', 'h1/x.jsonl', { by }); return { f, said: f.then(() => 'looked', (e) => e.code || e.message) }; };
    const a = ask(first); for (let i = 0; i < 400 && !sent.length; i++) await new Promise((r) => setTimeout(r, 5)); await settle();   // (its copy here is looked at on the disk first)
    const b = ask(second); waits.forEach((x) => x(no())); await settle(); return [await a.said, await b.said, a.f === b.f ? 'one flight' : 'two', sent.join()];
  };
  const met = await opened(require('../src/hosts.js'), undefined, ME), lone = await opened(require('../src/hosts.js'), undefined, undefined), alone = await opened(red(HOSTS, 'if (opts.by && !cur.asker.by) {', 'if (false) {', 'press-meets-fetch'), undefined, ME);
  ok(J(met) === J(['looked', 'looked', 'one flight', `system:transcript-fetch,${ME}`]) && lone[1] !== 'looked' && lone[3] === 'system:transcript-fetch' && alone[1] !== 'looked', 'a conversation of that machine opened while the hub\'s own fetch of it waits: looked up in its person\'s name, one flight; two that nobody pressed: refused. RED (the person waits for the hub\'s, a copy)', { met, lone, alone });

  // …AND OPENED JUST AFTER the hub's own fetch was refused, with an earlier copy here: that machine is asked, for a list that says no is no machine that is away
  const after = async (Hx) => {
    const h = Object.create(Hx.HostManager.prototype), sent = [], dataDir = fs.mkdtempSync(path.join(tmp, 'others-')), copy = path.join(dataDir, 'remote-jsonl', 'h1', 'x.jsonl'); fs.mkdirSync(path.dirname(copy), { recursive: true }); fs.writeFileSync(copy, '{}\n');
    Object.assign(h, { dataDir, get: () => ({ id: 'h1', name: 'mac1', transport: 'dial' }), deviceBounded: async () => ({ runCmd: (c, a, { by }) => { sent.push(AS(by)); return hold(by, { stdout: '' }); } }) });
    for (const by of [undefined, ME]) { await h._fetchRemoteByFind('h1', '-name x', 'h1/x.jsonl', { by }).catch(() => { }); await settle(); } return sent.join();
  };
  const reopened = [await after(require('../src/hosts.js')), await after(red(HOSTS, 'if (require(\'./device-acts.js\').refusedByName(e2)) answered = Date.now();', '', 'press-after-refusal'))];
  ok(J(reopened) === J([`system:transcript-fetch,${ME}`, 'system:transcript-fetch']), 'the same conversation opened within the minute after the hub\'s own fetch was refused, an earlier copy at hand: looked up there in its person\'s name. RED (that machine taken for one that is away, a copy): the old copy is shown, nothing asked', reopened);

  // THE USAGE WINDOW after the hub's own look was held back: the person's goes, never «wait»
  const usage = async (Hx, by) => {
    const h = Object.create(Hx.HostManager.prototype), sent = [], act = (o, v) => { sent.push(AS(o.by)); return hold(o.by, v); };
    Object.assign(h, { get: () => ({ id: 'h1', name: 'mac1', transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => ({ usageScan: async () => { throw new Error('this agent lacks usage-scan'); }, runCmd: (c, a, o) => act(o, { stdout: '/home/u\n' }), fsWrite: (f, b, o) => act(o), runStream: (c, a, o) => act(o, { code: 0 }) }) });
    const ask = (o) => h.harvestUsage('h1', { scannerPath: path.join(REPO, 'package.json'), ...o }).then((r) => (r === '' ? 'read, or told to wait' : J(r)), (e) => e.code); const first = await ask({}); sent.length = 0; return [first, await ask(by ? { by } : {}), sent.join()];
  };
  const mine = await usage(require('../src/hosts.js'), ME), again = await usage(require('../src/hosts.js'), null), told = await usage(red(HOSTS, "if (!force && !theirs && fail &&", 'if (!force && fail &&', 'press-usage-waits'), ME);
  ok(mine[0] === 'hub_act_denied' && mine[2] === [ME, ME, ME].join() && again[2] === '' && told[2] === '', 'the usage of that machine: the hub\'s own look is held back; the Usage window\'s request then looks in its person\'s name; a second of the hub\'s waits as before. RED (a person told to wait for it, a copy): nothing is asked', { mine, again, told });

  // …AN SSH MACHINE'S ANSWER ENDS THAT LOOK TOO: its standing notice says the usage there is not recorded, and it is not
  const answered = async (Hx, code) => {
    const h = Object.create(Hx.HostManager.prototype), then = [], no1 = () => Promise.reject(Object.assign(new Error('that machine said so'), code ? { code } : {}));
    Object.assign(h, { get: () => ({ id: 'h1', name: 'mac1', transport: 'ssh' }), dataPlaneOn: () => true, sshArgs: () => { then.push('asked again'); throw new Error('no such machine'); }, deviceBounded: async () => ({ usageScan: async () => { throw new Error('this agent lacks usage-scan'); }, runCmd: no1, fsWrite: no1, runStream: no1 }) });
    const said = await h.harvestUsage('h1', { scannerPath: path.join(REPO, 'package.json') }).then(() => 'read', (e) => e.code || e.message); return [said, ...then].join();
  };
  const ends = [await answered(require('../src/hosts.js'), 'hub_act_denied'), await answered(require('../src/hosts.js')), await answered(red(HOSTS, "if (refused || h.transport === 'dial') { this._harvestFailed(id); throw e2; }", "if (h.transport === 'dial') { this._harvestFailed(id); throw e2; }", 'usage-asked-again'), 'hub_act_denied')];
  ok(J(ends) === J(['hub_act_denied', 'no such machine,asked again', 'no such machine,asked again']), '…a machine reached by ssh that does not let the look go: that is the answer, its usage is not recorded, as its notice says; a link that only failed is tried by the other one as before. RED (its answer taken for a link that failed, a copy)', ends);

  // …PRESSED WHILE the hub's own look still waits for that machine's list: it does not wait for it either
  const beside = async (Hx) => {
    const h = Object.create(Hx.HostManager.prototype), sent = [], waits = [], act = (o, v) => { sent.push(AS(o.by)); return /^human:/.test(String(o.by)) ? Promise.resolve(v) : new Promise((r, x) => { waits.push(x); }); };
    Object.assign(h, { get: () => ({ id: 'h1', name: 'mac1', transport: 'dial' }), dataPlaneOn: () => true, deviceBounded: async () => ({ usageScan: async () => { throw new Error('this agent lacks usage-scan'); }, runCmd: (c, a, o) => act(o, { stdout: '/home/u\n' }), fsWrite: (f, b, o) => act(o), runStream: (c, a, o) => act(o, { code: 0 }) }) });
    const ask = (o) => h.harvestUsage('h1', { scannerPath: path.join(REPO, 'package.json'), ...o }).then(() => 'answered', (e) => e.code), own = ask({}); await settle(); const mine = await ask({ by: ME }), went = sent.join(); waits.forEach((x) => x(no())); return [mine, went, await own];
  };
  const besides = await beside(require('../src/hosts.js')), redBesides = await beside(red(HOSTS, 'if (own) (this._usageHarvestHeld ||= new Set()).add(id);', '', 'press-usage-beside'));
  ok(J(besides) === J(['answered', ['system:usage-harvest', ME, ME, ME].join(), 'hub_act_denied']) && redBesides[1] === 'system:usage-harvest', '…and pressed while that look of the hub\'s still waits for an answer, it goes at once too. RED (only a look that was refused lets it by, a copy): nothing is asked', { besides, redBesides });

  // A MACHINE's ACCOUNTS, where its agent has no answer of its own for them: the commands there are the person's whose page asks
  const accounts = async (Hx, by) => { const h = Object.create(Hx.HostManager.prototype), sent = []; Object.assign(h, { get: () => ({ id: 'h1', name: 'mac1', transport: 'dial' }), deviceBounded: async () => ({ probeCreds: async () => { throw new Error('unknown op'); }, runCmd: (c, a, o) => { sent.push(AS(o.by)); return hold(o.by, { stdout: 'SUB:0\n' }); } }) }); const said = await h.accountsStatus('h1', { by }).then(() => 'looked', (e) => e.code); return `${said} ${sent.join()}`; };
  const roster = [await accounts(require('../src/hosts.js'), ME), await accounts(require('../src/hosts.js')), await accounts(red(HOSTS, 'sed "s/^/HSO:/"`, { by });', 'sed "s/^/HSO:/"`);', 'press-accounts'), ME)];
  ok(J(roster) === J([`looked ${ME}`, 'hub_act_denied system:hosts', 'hub_act_denied system:hosts']), 'the accounts of that machine are looked up in the name of the person whose page asks; nobody: refused. RED (the name dropped on the way, a copy)', roster);

  // THE MODEL MENU of that machine
  const CMR = 'src/harnesses/codex-models.js', LIST = J({ client_version: '0.1.0', models: [{ slug: 'made-up-1', display_name: 'Made up', visibility: 'list' }] });
  const menu = async (CM, meanwhile) => {
    const sent = [], waits = [], reads = (by) => ({ readText: () => { sent.push(AS(by)); return by ? Promise.resolve({ content: LIST }) : new Promise((r, x) => { waits.push(x); }); } });
    CM._reset(); CM.attach({ remoteFs: () => ({ ...reads(null), as: (by) => reads(by) }), log() { }, bound: 30, hostFresh: 60000 });
    const drain = async () => { for (let i = 0; i < 6; i++) { waits.splice(0).forEach((x) => x(no())); await settle(); } };
    const nobody = CM.hostReady('h1'); await settle(); if (!meanwhile) { await drain(); await nobody; }
    await CM.hostReady('h1', ME); const list = CM.hostListFor('h1'); await drain(); await nobody;
    const kept = CM.hostListFor('h1'); CM._reset(); return [list ? list.length : 0, kept ? kept.length : 0, sent.includes(ME)];
  };
  const CM0 = require('../src/harnesses/codex-models.js'), menus = [await menu(CM0, true), await menu(CM0, false)], redMenus = [await menu(red(CMR, 'if (st.reading && (st.readBy || !by)) return st.reading;', 'if (st.reading) return st.reading;', 'press-menu-joins'), true), await menu(red(CMR, "(theirs || st.state === 'ok')) return;", '(true)) return;', 'press-menu-fresh'), false)];
  ok(menus.every((r) => J(r) === J([2, 2, true])) && redMenus.every((r) => r[2] === false), 'the model menu of that machine: opened while a read nobody pressed waits, or after one was held back, it reads in its person\'s name and shows that machine\'s own list. RED (two copies: it joins that read; it takes what that read could not get)', { menus, redMenus });
  ok(gateOf(read('src/routes/provider-models.js').includes('await homes.hostReady(backend, host, pressOfReq(req) || null)')) && gateOf(read('src/server/account-usage-routes.js').includes('await L.hostReady(host, by)')), 'the menu\'s door hands its person on');

  // THE PORTS: looked up; and a forward to another address of that machine's network, where each connection is the act of the person who made it, after a start of the hub too; what the hub looks at by itself is the hub's
  const PF_REL = 'src/port-forward.js', net = require('node:net'), ports = async (Px) => {
    const dir = fs.mkdtempSync(path.join(tmp, 'others-pf-')), sent = [], dm = { runCmd: (c, a, o) => { sent.push(`look ${AS(o.by)}`); return hold(o.by, { stdout: '' }); }, tcpForward: (port, host, o) => { sent.push(`${host || 'its own'} ${AS(o.by)}`); return Promise.reject(no()); } };
    const make = () => new Px.PortForwardManager({ hosts: { get: () => ({ id: 'h1', name: 'mac1' }), list: () => [{ id: 'h1', name: 'mac1' }], deviceBounded: async () => dm }, dataDir: dir, broadcast() { }, log() { } });
    const went = async (act) => { await settle(); sent.length = 0; await act(); await settle(); return [...new Set(sent)].join(', '); }, lan = (o) => ({ targetHost: '10.9.9.9', now: true, ...o });
    const through = (m, id) => went(() => new Promise((r) => { const c = net.connect(m.list().find((x) => x.id === id).localPort, '127.0.0.1'); c.on('error', () => { }); c.on('close', r); c.resume(); }));
    const pf = make(), out = { panel: await went(() => pf.detect('h1', { by: ME }).catch(() => { })), timer: await went(() => pf.detect('h1').catch(() => { })) }; let row = null, other = null;
    out.made = await went(async () => { row = await pf.forward('h1', 5432, lan({ by: ME })); }); other = await pf.forward('h1', 5433, lan()); out.used = [await through(pf, row.id), await through(pf, other.id)];
    const pf2 = make(); out.atStart = await went(() => pf2.restore()); out.after = [await through(pf2, row.id), await through(pf2, other.id)]; out.told = 'by' in row;
    pf2.plugins = { frpPublish: async () => ({ url: 'https://made-up.example', name: 'made-up', proto: 'http' }), frpUnpublish: async () => ({ ok: true }) };
    out.published = [await went(() => pf2.publish(other.id, { by: ME })), await went(() => pf2.setProtoOverride(other.id, null, { by: ME })), await went(() => pf2.publish(other.id))]; await pf2.unpublish(other.id); pf2.plugins = null;
    pf2._state.forwards[0].forwardGone = true; await pf2.forward('h1', 5432, lan()); out.madeAnew = await through(pf2, row.id);   // removed, its public address still owed, then asked for by nobody known
    for (const m of [pf2, pf]) for (const r of [...m._state.forwards]) { try { await m.unforward(r.id); } catch { } } return out;
  };
  const MINE = `10.9.9.9 ${ME}`, HUBS = '10.9.9.9 system:port-forward', forwards = await ports(require('../src/port-forward.js')), redForwards = [await ports(red(PF_REL, '{ by: rec.by || BY_FORWARD }); };', '{ by: BY_FORWARD }); };', 'press-forward-used')), await ports(red(PF_REL, "targetHost: rec.targetHost || '', by: by || undefined })", "targetHost: rec.targetHost || '', by: rec.by })", 'press-forward-looks')), await ports(red(PF_REL, 'await this.publish(id, { now, by });', 'await this.publish(id, { now });', 'press-forward-auto'))];
  ok(J(forwards) === J({ panel: `look ${ME}`, timer: 'look system:port-forward', made: MINE, used: [MINE, HUBS], atStart: HUBS, after: [MINE, HUBS], told: false, published: [MINE, MINE, HUBS], madeAnew: HUBS }) && redForwards[0].used[0] === HUBS && redForwards[1].atStart === `${MINE}, ${HUBS}` && J(redForwards[2].published) === J([MINE, HUBS, HUBS]), 'the Ports panel\'s look, a forward to another address made or published by a person, or set to Auto, and each connection through it, before and after a start of the hub, are that person\'s; the hub\'s own look at the start, and a forward nobody is known for, one made anew too, stay the hub\'s; no page is told the name. RED (three copies: the maker not kept to a connection; a look nobody pressed in the maker\'s name; Auto as the hub\'s)', { forwards, redForwards });
  ok(gateOf(read('server.js').includes('{ sub: (req.body || {}).sub, now: true, by: mountBy(req) || undefined })')) && gateOf(read('server.js').includes('.proto ?? null, { now: true, by: mountBy(req) || undefined })')), 'the doors of a forward\'s public address and of its protocol hand their person on');

  // THE APPS: installed from the person's own press or from an agent's card, removed, forgotten, taken in; put back at a start by the hub itself
  const EN = 'src/server/apps-engine.js', STUB = require('./fixtures/apps-stub.cjs'), AC = require('../src/app-card.js'), apps = async (Ex) => {
    const base = STUB.create({ delayMs: 1, log: quiet }), acts = [], ACT = ['app-install', 'app-remove', 'app-forget', 'app-refresh'];
    const access = { ...base, call: async (h, op, params, o) => { if (ACT.includes(op)) acts.push(`${op} ${AS(o && o.by)}`); return ['app-forget'].includes(op) || (op === 'app-install' && params.kind === 'registered') ? { ok: true, forgot: true, entry: { id: 'x' }, rows: [] } : base.call(h, op, params); }, installPackage: async (h, o) => { acts.push(`run ${AS(o.by)}`); return base.installPackage(h, o); } };
    const dir = fs.mkdtempSync(path.join(tmp, 'others-apps-')), en = Ex.create({ access, userTodos: null, deliver: null, activeSessions: () => new Map(), sessionStatusKey: () => null, broadcast() { }, dataDir: dir, log: quiet }), took = () => acts.splice(0).join(', ');
    const out = {}; await en.run({ request: { kind: 'apt', packages: ['hello'] }, by: { kind: 'user' }, act: ME }); out.own = took();
    const p = await en.propose({ request: { kind: 'apt', packages: ['gimp'] }, why: 'made up', by: { kind: 'agent', sessionId: 's1', conversation: 'c1', name: 'One', sessionKey: 'claude:c1' } }); took(); await en.approve(p.id, { shown: AC.shownDigest(en.card(p.id)), act: ME }).done; out.card = took();
    await en.ownerRemove('local', 'hello', ME); await en.ownerForget('local', 'gimp', ME); await en.adopt('local', { id: 'x' }, ME); out.owner = took();
    await en.run({ request: { kind: 'refresh' }, by: { kind: 'operator' } }); out.operator = took(); return out;
  };
  const did = await apps(require('../src/server/apps-engine.js')), redApps = await apps(red(EN, "pl.forgets ? { ...params, keep: true } : params, { by: act }); }", 'pl.forgets ? { ...params, keep: true } : params); }', 'press-apps-record'));
  ok(J(did) === J({ own: `run ${ME}, app-install ${ME}`, card: `run ${ME}, app-install ${ME}`, owner: `app-remove ${ME}, app-forget ${ME}, app-install ${ME}`, operator: 'run system:apps, app-refresh system:apps' }) && redApps.card === `run ${ME}, app-install nobody`, 'an app installed by a press, or by the press on an agent\'s card, removed, forgotten or taken in: that person\'s act there; a run no person pressed is the hub\'s. RED (the record not named, a copy)', { did, redApps });
  ok(gateOf(read('src/routes/apps.js').split("act: pressOfReq(req) || 'system:apps'").length === 3), 'the doors of an install and of an agent\'s card: a request that carries a credential is no press, it goes in the hub\'s name');
  ok(gateOf(read(EN).includes("request: { kind: 'replay', rung }, by: { kind: 'user' }, act: 'system:apps' }")), 'the apps put back at a start: the hub\'s own act, though the record says the user approved them');

  // A PROFILE's BROWSER there: the refusal keeps its mark for the press beside it (the start itself: test-remote-profile-start)
  const BA = require('../src/server/browser-access.js'), far = BA.create({ hosts: { get: () => ({ id: 'h1', name: 'mac1' }), list: () => [{ id: 'h1', name: 'mac1' }], deviceBounded: async () => ({ browserServe: (action, params, { by }) => hold(by, { ok: true }), status: () => ({ connected: true }) }) }, log: quiet }), start = (o) => far.call('h1', 'start', { profileId: 'bp-00000001' }, o).then(() => 'started', (e) => `${e.code}${e.unasked ? ', held back by the list' : ''}`);
  const browsers = [await start({ by: ME }), await start()];
  ok(["alias: req.body?.alias, by: 'user', act: pressOfReq(req) });", 'await resumeRow(k, f, req.body?.ref, pressOfReq(req))', 'groupsUnreadable: f.groupsUnreadable, act });', "confirmed: req.body?.confirmed === true, by: 'user', act: pressOfReq(req) })"].every((x) => read('src/routes/browser.js').split(x).length === 2), 'the doors that attach a browser to a conversation, resume it there or change its build hand their person on');
  ok(J(browsers) === J(['started', 'host_unavailable, held back by the list']), 'a browser started there by a press goes; one nobody pressed is refused, and the refusal says it was that machine\'s list', browsers);

  // A MESSAGE to a conversation of that machine: a person's send is that person's act, an agent's its own, the rest the hub's
  const CDR = 'src/server/conversation-deliver.js', sends = async (Dx) => {
    const by = [], hosts = { get: () => ({ id: 'h1' }), device: async () => ({ peerPost: async (q) => { by.push(AS(q.by)); return { ok: true, peerName: 'far' }; } }), convIndex: { ownerHost: () => 'h1' } };
    const d = Dx.create({ dataDir: fs.mkdtempSync(path.join(tmp, 'others-say-')), peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, getHosts: () => hosts, getConvIndex: () => hosts.convIndex, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard() { } });
    for (const o of [{ spendReason: 'owner-group-wake' }, { spendReason: 'peer-message', by: 'agent:claude:c1' }, { spendReason: 'job-notification' }]) await d.deliverToConversation('c-far', 'made up', { kind: 'peer', ...o }); return by.join();
  };
  const sent = await sends(require('../src/server/conversation-deliver.js')), redSent = await sends(red(CDR, "isAttended(spendReason) ? 'human:owner' : ", '', 'press-message'));
  ok(sent === 'human:owner,agent:claude:c1,system:job-notification' && redSent === 'system:owner-group-wake,agent:claude:c1,system:job-notification', 'a message a person sent to a conversation there is that person\'s act; an agent\'s names it, a job\'s notice is the hub\'s. RED (as it was, a copy)', { sent, redSent });

  // A MAC's SCREEN opened: the helper it cannot start without is sent in its opener's name
  const WR = 'src/server/desktop-webrtc.js', bins = fs.mkdtempSync(path.join(tmp, 'others-helper-')); fs.writeFileSync(path.join(bins, 'vibespace-screen'), 'made up'); fs.writeFileSync(path.join(bins, 'vibespace-screen.version'), 'v1\n');
  const screen = async (Wx, by) => { const who = []; let offers = 0; const dm = { streamOffer: async () => (++offers === 1 ? { ok: false, code: 'no_helper', error: 'no helper', helper: { dir: '/made/up', version: 'v1' } } : { ok: false, code: 'made_up_end', error: 'far enough' }), fsWriteStream: async (dst, { source, by: b }) => { source.resume(); who.push(AS(b)); }, fsRm: async () => { } }, w = Wx.create({ access: { streamRung: async () => ({ take: true, dm, platform: 'darwin', source: 'screen' }) }, log: quiet, helpersDir: bins, relay: false, ips: () => [] }); await w.start('h1', by ? { by } : {}).catch(() => { }); w.shutdown?.(); return who.join(); };
  const screens = [await screen(require('../src/server/desktop-webrtc.js'), ME), await screen(require('../src/server/desktop-webrtc.js'), null), await screen(red(WR, 'await pushMacHelper(v.dm, r.helper, helpersDir, { by });', 'await pushMacHelper(v.dm, r.helper, helpersDir);', 'press-helper'), ME)];
  ok(J(screens) === J([ME, 'system:desktop-webrtc', 'system:desktop-webrtc']), 'a Mac\'s screen opened by a person: its helper is sent in that person\'s name. RED (as it was, a copy)', screens);

  // A REPORT's PART from a machine (the Resources panel of an older agent: test-process-table-pins)
  const looked = [], older = { get: () => ({ id: 'h1', name: 'mac1' }), _hostShell: async (h, x, o) => { looked.push(AS(o.by)); return ''; } };
  for (const by of [ME, undefined]) await require('../src/incident.js').captureRemote({ hosts: older, hostIds: ['h1'], cids: [], by });
  ok(J(looked) === J([ME, 'nobody']) && gateOf(read('src/server/incident-wiring.js').includes("cids: targets.cids, by: require('../routes/vault.js').pressOfReq(req) }")), 'a report\'s part from that machine is looked up in its person\'s name', looked);
}

console.log('— ⑦ the census');
{
  const hostsSrc = read('src/hosts.js'), dial = read('src/server/dial-pairing.js'), srv = read('server.js'), client = read('src/agentd/client.js'), exitSrc = read('src/exit-proxy.js');
  const blocks = (s) => s.split('new DeviceManager({').slice(1).map((b) => b.split('\n    });')[0].split('\n      });')[0]);
  ok(blocks(hostsSrc).length === 1 && gateOf(/actGate: this\.actGateFor\(id\)/.test(blocks(hostsSrc)[0])) && blocks(dial).length === 1 && verdictOf(/actGate: hosts\.actGateFor\(/.test(blocks(dial)[0])), 'both REMOTE device clients (ssh, dial) are built with the machine\'s gate');
  ok(blocks(srv).length === 1 && !/actGate/.test(blocks(srv)[0]), 'this machine\'s own daemon has none (it is the hub itself)');
  ok(gateOf(/const facts = asked !== undefined \? asked : act && DA\.auditable\(payload\) \? await this\._gate\(payload, \{ consent \}\) : null;\n    const conn = await this\.connect\(\{ on \}\);/.test(client)) && gateOf(/const asked = DA\.auditable\(req\) \? await this\._gate\(req, \{ consent \}\) : null;/.test(client)) && gateOf(/const asked = await this\._gate\(\{ op: 'fs-op', action: 'write-stream', step: 'open'/.test(client)) && verdictOf(/await this\._request\(\{ \.\.\.req, chan \}, \{ audit: false, asked \}\)/.test(client)),
    'the gate sits at THE ONE SEND POINT (_request, before connect), before a stream\'s channel and a write-stream\'s open — and a stream\'s own request is never judged twice');
  const exitLines = exitSrc.split('\n').filter((l) => /consent: true/.test(l)), connects = exitLines.filter((l) => /this\.hosts\.deviceBounded\(/.test(l));
  ok(exitLines.length - connects.length === 3 && connects.length === 5 && (exitSrc.match(/this\.hosts\.deviceBounded\(/g) || []).length === 6, 'vibespace-exit\'s three device acts (use / run / push) carry consent — never asked twice — and so does each connect made for them (row B-0577): the machine\'s own two lists judged it, and so does the question for its time zone, as a browser that goes out by it starts (row B-1c15); the sixth connect only closes what one of them opened', [exitLines.length, connects.length]);
  ok(verdictOf(/require\('\.\/src\/server\/hub-act-ask\.js'\)\.wire\(\{ hosts, userTodos, exitProxy, settingOf: \(k\) => serverSetting\(k\), activeSessions \}\)/.test(srv)), 'server.js wires the asker (one line)');
  const schema = read('src/lib/settings-schema.js');
  ok(gateOf(schema.includes(`'${P.SETTING_KEY}': {`)) && verdictOf(P.SETTING_VALUES.every((v) => schema.includes(`{ value: '${v}'`))), `the setting ${P.SETTING_KEY} (${P.SETTING_VALUES.join(' / ')})`);
  ok(verdictOf(/name: 'test-hub-act-ask', tier: 'fast'/.test(read('scripts/ci.mjs'))), 'this suite has its tier row');
}

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
