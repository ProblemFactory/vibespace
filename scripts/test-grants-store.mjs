#!/usr/bin/env node
// THE GRANTS STORE (lane grants-unify, 2026-10-23) — src/server/grants-store.js, THE one file every "who may use this"
// lives in, and THE one writer; then every door reading it:
//   ① the writer — atomic (tmp + rename, 0600), read back by a new store; an empty row removes; setMany all or nothing;
//     seed adds only absent rows; every refusal by name (the model's WRITE_REFUSALS + the store's STORE_REFUSALS:
//     not_written — the narrower of before and after stands (the way to the disk itself: test-grants-landing) —, store_unreadable — every row refused by name, nothing written over the file);
//   ② the audit — one line per write, as it lands (who, when, which row, the principal KEYS added / removed — no names), rotated;
//   ③ live — onChange after a change in memory only; the server-owned StateSync mirror (`grants`, client writes refused);
//   ④ the read API (stable — the permissions window builds on it): rowsFor / rowsOfDoor / rowsForPrincipal / whoMayUse /
//     health, forDir (the installed store for its dir), a memory store keeps nothing;
//   ⑤ the channel rows (src/server/channels-grants.js): an exception rides only a Task Group / All agents entry;
//   ⑥ EVERY DOOR HONOURS AN EXCEPTION — a member of a granted Task Group left out is refused at each door's own reader
//     (exit, window, browser profile, automation use + reach, channel reach, group visibility) and NEVER WOKEN by a
//     channel notification (the real engine: a Task Group's round-robin, All agents' fan-out, a member left out of the
//     ACCESS) — while another member is;
//   ⑦ RED CONTROL — THE model's admits swapped for a patched copy that ignores `except`: every ⑥ leg goes red;
//   ⑧ «除了» LEAVES BY NAME ONLY (lane held-except-doors, 2026-10-31): the writer refuses a write that leaves a stored
//     exception out without naming it (`removeExcept`) — `except_unnamed`, nothing written (file, audit, memory), all or
//     nothing in setMany; `remove` names the whole row; and THE CENSUS — every call of a picker's `except(` and of
//     `pickToRow(` in src/lib passes `held` (the stored list a dialog keeps while its «除了» row is not offered), a planted
//     door without it red by name.
// Fast (in-process; one fake channel engine).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { engineSource } from './channels-engine-src.mjs';   // lane lg-group-parents (restack 415): the engine with its families, for the live-mark control
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const GM = require('../src/grant-model.js');
const GS = require('../src/server/grants-store.js');
const CGM = require('../src/server/channels-grants.js');
const ROOT = scratch('grants-store');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${m}`); } else { fail++; console.log(`  ✗ ${m}`); if (d !== undefined) console.log(`    ${typeof d === 'string' ? d : JSON.stringify(d)}`.slice(0, 600)); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const G1 = { kind: 'group', id: 'g1' }, M1 = { kind: 'conversation', key: 'm1' };

// ═══ ① the writer ═══════════════════════════════════════════════════════════
console.log('① the ONE writer: atomic, all or nothing, every refusal by name');
{
  const d = dirOf('w');
  const st = GS.create({ dataDir: d, now: () => 1000 });
  const r1 = st.set('exit', 'h1:use', { to: [G1], except: [M1] }, 'user'), at1 = J(st.rowsFor('exit', 'h1:use')[0].except); st.landNow();
  const disk = JSON.parse(fs.readFileSync(path.join(d, 'grants.json'), 'utf-8'));
  ok(gateOf(r1.ok) && gateOf(r1.changed) && at1 === J([M1]) && disk.rows.length === 1 && J(disk.rows[0].except) === J([M1]) && (fs.statSync(path.join(d, 'grants.json')).mode & 0o777) === 0o600 && !fs.readdirSync(d).some((f) => /\.tmp/.test(f)), 'a write stands in memory at once and lands whole (tmp + rename, 0600, no temp left)', disk);
  const back = GS.create({ dataDir: d });
  ok(J(back.rowsFor('exit', 'h1:use')) === J(st.rowsFor('exit', 'h1:use')) && back.sync.version === st.sync.version, 'a new store over the same dir reads it back (rows and the mirror\'s version)');
  ok(st.set('exit', 'h1:use', { to: [G1], except: [M1] }).changed === false, 'the same row again changes nothing (no write, no line)');
  // lane held-except-doors: the row holds an exception (M1) — an empty write that does not NAME it is refused (⑧ is the law)
  ok(st.set('exit', 'h1:use', { to: [], except: [] }).code === 'except_unnamed' && st.rowsFor('exit', 'h1:use').length === 1, 'an empty write that leaves the row\'s exception out UNNAMED is refused except_unnamed (the row stays)');
  ok(st.set('exit', 'h1:use', { to: [], except: [], removeExcept: [M1] }).changed === true && st.rowsFor('exit', 'h1:use').length === 0, 'an empty `to` and `except` REMOVES the row (nobody — one shape)');
  st.set('window', 'w1', { to: [{ kind: 'everyone' }] }); st.landNow();
  const before = fs.readFileSync(path.join(d, 'grants.json'), 'utf-8');
  const bad = st.setMany([{ door: 'window', resource: 'w2', to: [G1] }, { door: 'window', resource: 'w3', to: [{ kind: 'session', id: 'x' }] }]); st.landNow();
  ok(!bad.ok && bad.code === 'bad_principal' && bad.resource === 'w3' && fs.readFileSync(path.join(d, 'grants.json'), 'utf-8') === before && !st.rowsFor('window', 'w2').length, 'setMany is all or nothing: one bad row ⇒ refused naming it, the file byte-identical, no row written');
  const sd = st.seed([{ door: 'window', resource: 'w1', to: [G1] }, { door: 'window', resource: 'w4', to: [G1] }]);
  ok(sd.added === 1 && sd.kept === 1 && st.rowsFor('window', 'w1')[0].to[0].kind === 'everyone', 'seed adds only ABSENT rows (a row the owner already wrote wins)', sd);
  const codes = new Set();
  for (const [door, res, lists] of [['nope', 'x', {}], ['exit', 'x', { to: [{ kind: 'session', id: 'x' }] }], ['exit', 'x', { to: [G1], except: [{ kind: 'everyone' }] }], ['exit', 'x', { to: [M1], except: [M1] }], ['exit', '', {}]]) { const v = st.set(door, res, lists); if (!v.ok) codes.add(v.code); }
  ok(gateOf(['unknown_door', 'bad_principal', 'bad_except', 'except_conflicts', 'bad_resource'].every((c) => codes.has(c))) && verdictOf([...codes].every((c) => GM.WRITE_REFUSALS.includes(c))), `the model's refusals reach the writer by name (${[...codes].sort().join(', ')})`);
  // not_written: the file cannot be replaced (a directory sits where it goes) ⇒ whoever asks hears it, and the narrower of before and after stands
  const d2 = dirOf('nw');
  const s2 = GS.create({ dataDir: d2 });
  s2.set('exit', 'h:use', { to: [G1] }); s2.set('exit', 'h:run', { to: [G1] }); s2.landNow();
  fs.rmSync(path.join(d2, 'grants.json')); fs.mkdirSync(path.join(d2, 'grants.json', 'x'), { recursive: true });
  const nw = [['h:use', [M1]], ['h:run', [G1, M1]]].map(([res, to]) => s2.landing(() => s2.set('exit', res, { to }))); s2.landNow(); const said = await Promise.all(nw);
  ok(said.every((r) => !r.ok && r.code === 'not_written') && said[0].half === 'both' && said[1].half === 'given' && s2.rowsFor('exit', 'h:use').length === 0 && J(s2.rowsFor('exit', 'h:run')[0].to) === J([G1]), 'a write that cannot land ⇒ not_written by name, and what it gave is given to nobody: a right that went from one to another is nobody\'s, one that was added is as before', { said, use: s2.rowsFor('exit', 'h:use'), run: s2.rowsFor('exit', 'h:run') });
  // store_unreadable: a torn grants.json ⇒ every row refused by name, every write refused, the file never written over
  const d3 = dirOf('torn');
  fs.writeFileSync(path.join(d3, 'grants.json'), '{"v":1,"rows":[{"door":"exit"');
  const s3 = GS.create({ dataDir: d3 });
  const rr = s3.rowsFor('exit', 'h:use');
  ok(!s3.health().readable && rr.length === 1 && GM.admits(rr, { conversationKey: 'x' }).code === 'unknown_shape' && s3.set('exit', 'h:use', { to: [G1] }).code === 'store_unreadable' && fs.readFileSync(path.join(d3, 'grants.json'), 'utf-8') === '{"v":1,"rows":[{"door":"exit"', 'an unreadable grants.json: every row is refused BY NAME (unknown_shape — never «nothing granted» silently, never everyone), every write store_unreadable, the file untouched');
  ok(J([...GS.STORE_REFUSALS].sort()) === J(['except_unnamed', 'not_landed', 'not_written', 'only_unnamed', 'store_owed', 'store_unreadable']), 'STORE_REFUSALS names the store\'s own six (lane held-except-doors: + except_unnamed; lane lg-group-parents: + only_unnamed; r12339: + store_owed — its boot step owed while the channels index is read after the start)');
}

// ═══ ② the audit ═══════════════════════════════════════════════════════════
console.log('② the audit: one line per landed write — who, when, which row, the keys that changed');
{
  const d = dirOf('audit');
  const st = GS.create({ dataDir: d, now: () => 42 });
  st.set('browser-profile', 'p1', { to: [{ ...G1, name: 'Ops team' }], except: [{ ...M1, name: 'Mo' }] }, 'user');
  st.set('browser-profile', 'p1', { to: [G1, { kind: 'conversation', key: 'c2' }], removeExcept: ['conversation:m1'] }, 'user');   // lane held-except-doors: the exception taken away BY NAME
  st.set('browser-profile', 'p1', { to: [G1, { kind: 'conversation', key: 'c2' }] }, 'user');   // no change ⇒ no line
  st.remove('browser-profile', 'p1', 'user'); st.landNow();
  const lines = fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').map((l) => JSON.parse(l));
  ok(lines.length === 3 && lines[0].at === 42 && lines[0].by === 'user' && lines[0].door === 'browser-profile' && lines[0].resource === 'p1' && J(lines[0].to.added) === J(['group:g1']) && J(lines[0].except.added) === J(['conversation:m1']), 'a line per landed write: when, who, the row, the principal keys added', lines[0]);
  ok(J(lines[1].except.removed) === J(['conversation:m1']) && J(lines[1].to.added) === J(['conversation:c2']) && lines[2].op === 'remove', '…removed ones too; a removal is its own line', lines.slice(1));
  ok(!/Ops team|"Mo"|"name"/.test(fs.readFileSync(st.auditFile, 'utf-8')), 'no names in the audit — keys only');
  fs.writeFileSync(st.auditFile, 'x'.repeat(GS.AUDIT_ROTATE_BYTES + 1));
  st.set('window', 'w', { to: [G1] }); st.landNow();
  ok(gateOf(fs.existsSync(`${st.auditFile}.1`)) && fs.statSync(`${st.auditFile}.1`).size > GS.AUDIT_ROTATE_BYTES && fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').length === 1, `rotated past ${GS.AUDIT_ROTATE_BYTES} bytes (one .1 kept)`);
}

// ═══ ③ live ═════════════════════════════════════════════════════════════════
console.log('③ live: the change hook and the server-owned mirror');
{
  const st = GS.create({ dataDir: dirOf('live') });
  const seen = [];
  const off = st.onChange((c) => seen.push(c));
  st.set('exit', 'h:use', { to: [G1] }, 'user');
  st.set('exit', 'h:use', { to: [G1] }, 'user');
  st.set('exit', 'h:use', { to: [{ kind: 'session', id: 'x' }] }, 'user');
  st.setMany([{ door: 'exit', resource: 'h:run', to: [G1] }, { door: 'window', resource: 'w', to: [M1] }], 'user');
  ok(seen.length === 3 && seen[0].door === 'exit' && seen[0].row.to[0].id === 'g1' && seen[0].was === null && seen[0].by === 'user', 'onChange fires once per row change (never for a no-op or a refusal), with the row, what it was and who', seen.map((s) => [s.door, s.resource]));
  off(); st.remove('exit', 'h:use');
  ok(seen.length === 3, 'an unsubscribed listener hears nothing more');
  const k = GM.rowKey('window', 'w');
  ok(st.sync.name === 'grants' && st.sync.clientWrites === false && gateOf(st.sync.data[k]) && st.sync.data[k].to[0].key === 'm1' && !(GM.rowKey('exit', 'h:use') in st.sync.data), 'the `grants` StateSync mirror: the public rows (a removal leaves it), a SERVER-OWNED store (client writes refused)');
  const owing = fs.existsSync(st.file); st.sync.flush();
  ok(!owing && fs.existsSync(st.file), 'the mirror\'s flush writes what is owed (at a stop the writer\'s own exit pass does)');
}

// ═══ ④ the read API ═════════════════════════════════════════════════════════
console.log('④ the read API (stable — the permissions window builds on it)');
{
  const d = dirOf('read');
  const st = GS.create({ dataDir: d });
  st.set('exit', 'h:use', { to: [G1], except: [M1] });
  st.set('window', 'w1', { to: [{ kind: 'everyone' }] });
  st.set('automation-key-use', 'ag-000000000001', { to: [M1] });
  ok(st.rowsFor('exit', 'h:use').length === 1 && st.rowsFor('exit', 'nope').length === 0 && st.rowsOfDoor('exit').length === 1, 'rowsFor(door, resource) → [row]; rowsOfDoor(door) → every row of a door');
  const mine = st.rowsForPrincipal({ conversationKey: 'm1', groupIds: ['g1'] });
  ok(gateOf(mine.some((x) => x.door === 'exit' && !x.ok && x.code === 'excepted')) && gateOf(mine.some((x) => x.door === 'window' && x.ok && x.via === 'everyone')) && verdictOf(mine.some((x) => x.door === 'automation-key-use' && x.ok && x.via === 'conversation')), 'rowsForPrincipal(facts) → every row that admits OR excepts the principal («what may conversation X reach»)', mine);
  ok(J(st.whoMayUse('exit', 'h:use')) === J({ to: [G1], except: [M1] }) && J(st.whoMayUse('exit', 'nope')) === J({ to: [], except: [] }), 'whoMayUse(door, resource) → the two lists («who may use resource Y»)');
  ok(gateOf(st.health().readable) && st.health().rows === 3, 'health() → readable + the row count');
  const inst = GS.install(GS.create({ dataDir: dirOf('inst') }));
  ok(GS.forDir(path.join(ROOT, 'inst')) === inst && GS.forDir(d) !== inst && GS.forDir(d) === GS.forDir(d) && GS.store() === inst, 'forDir: the INSTALLED store for its own dir; one store per other dir (a suite\'s); store() = the installed one');
  const mem = GS.create({ memory: true });
  mem.set('exit', 'h:use', { to: [G1] });
  ok(mem.rowsFor('exit', 'h:use').length === 1 && mem.file === null && mem.auditFile === null, 'a memory store keeps nothing on disk');
}

// ═══ ⑤ the channel rows ═════════════════════════════════════════════════════
console.log('⑤ the channel rows: an exception rides only a Task Group / All agents entry');
{
  const st = GS.create({ memory: true });
  const cg = CGM.create({ grants: st });
  st.set('channel-reach', 'account:a1', { to: [{ ...G1, authority: 'send' }, { kind: 'conversation', key: 'c9', authority: 'draft' }], except: [M1] });
  const acc = cg.accessOf('account:a1');
  ok(acc.length === 2 && acc[0].principal.kind === 'group' && acc[0].authority === 'send' && J(acc[0].except) === J([M1]) && J(acc[1].except) === J([]) && acc[1].principal.kind === 'agent' && acc[1].principal.id === 'c9', 'a grain\'s access in the channel spelling — the row\'s except on its GROUP entry only (a conversation named by itself is never left out of itself)', acc);
  const ACL = require('../src/channel-acl.js');
  const t = { key: 'a1/c1', adapterId: 'a1' };
  ok(ACL.effective({ kind: 'agent', id: 'm1', groups: ['g1'] }, t, cg.accountGrants('a1')).level === 'hidden' && ACL.effective({ kind: 'agent', id: 'm2', groups: ['g1'] }, t, cg.accountGrants('a1')).level === 'visible', 'channel reach: the member left out sees nothing of the account; another member does');
  ok(cg.hasAnyExcept() === true && CGM.create({ grants: GS.create({ memory: true }) }).hasAnyExcept() === false, 'the store answers whether ANY channel row leaves anybody out (no wake path re-asks reach otherwise)');
  st.set('channel-reach', 'account:a1', { to: [{ ...G1, authority: 'send' }], removeExcept: [M1] });   // lane held-except-doors: by name
  ok(cg.accessOf('account:a1')[0].except.length === 0, 'a change of the store is read at once (the door index is rebuilt on the change)');
}

// ═══ ⑥ every door honours an exception ══════════════════════════════════════
console.log('⑥ every door honours an exception — the member left out is refused (and never woken); another member is not');
const doorProbes = async () => {
  const out = {};
  const ctxOf = (cid) => ({ sessionKeys: [`claude:${cid}`], conversationKeys: [cid], groupIds: ['g1'] });
  const exitRow = { door: 'exit', resource: 'h:use', to: [G1], except: [M1] };
  const E = require('../src/exit-reach.js');
  const acc = E.exitAccessOf({ exit: {} }, { use: [exitRow], run: [] });
  out.exit = [E.exitVerdict(acc, 'use', ctxOf('m1')), E.exitVerdict(acc, 'use', ctxOf('m2'))];
  const R = require('../src/window-reach.js');
  const rec = R.recordOfRows('w1', 'reach', [{ door: 'window', resource: 'w1', to: [G1], except: [M1] }]);
  out.window = [R.reachFor(rec, ctxOf('m1')), R.reachFor(rec, ctxOf('m2'))].map((v) => ({ ok: v.level === 'exposed', code: v.excepted ? 'excepted' : null }));
  const B = require('../src/browser-profiles.js');
  const prof = { id: 'bp-0000c001', label: 'work', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000c001', to: [G1], except: [M1] }]) };
  out.browser = [B.mayAttach(prof, { browserKey: 'bk-00000001', conversationKeys: ['m1'], taskIds: ['g1'] }), B.mayAttach(prof, { browserKey: 'bk-00000002', conversationKeys: ['m2'], taskIds: ['g1'] })];
  const AK = require('../src/automation-keys.js');
  const verb = AK.SCOPES[0].verb;
  const key = { id: 'ak-00000000000a', name: 'k', scopes: [verb], digest: 'd', at: 1 };
  const grant = AK.grantOf({ id: 'ag-00000000000b', keyId: key.id, mode: 'always', at: 1, use: { door: 'automation-key-use', resource: 'ag-00000000000b', to: [G1], except: [M1] }, reachRow: null });
  const use = (cid) => AK.useVerdict({ key, grants: [grant], subject: `session:${cid}`, subjectGroups: ['g1'], verb, vaultState: 'unlocked' });
  out.automationUse = [use('m1'), use('m2')];
  const reach = (cid) => AK.reachVerdict({ keyId: key.id, caller: 'c0', target: { conversationId: cid, groups: ['g1'] }, grants: [], opened: [], reach: { taskGroups: ['g1'] }, reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to: [G1], except: [M1] }] });
  out.automationReach = [reach('m1'), reach('m2')];
  const st = GS.create({ memory: true });
  st.set('channel-reach', 'conversation:a1/c1', { to: [{ ...G1, authority: 'draft' }], except: [M1] });
  const cg = CGM.create({ grants: st });
  const ACL = require('../src/channel-acl.js');
  const lv = (cid) => ACL.effective({ kind: 'agent', id: cid, groups: ['g1'] }, { key: 'a1/c1', adapterId: 'a1' }, cg.conversationGrants('a1/c1')).level;
  out.channelReach = [{ ok: lv('m1') === 'visible' }, { ok: lv('m2') === 'visible' }];
  st.set('group-visibility', 'g1', { to: [{ ...G1, level: 'messageable' }], except: [M1] });
  const msgAcl = require('../src/msg-acl.js');
  const vis = (cid) => msgAcl.levelFor({ cid, groups: ['g1'] }, ['g-outside'], (g) => st.rowsFor('group-visibility', g));
  out.groupVisibility = [{ ok: vis('m1') !== 'none' }, { ok: vis('m2') !== 'none' }];
  // lane browser-login (r22 pivot): a web login's «any account on this site» row (PURE src/browser-login.js fillVerdict asks GM.admits over its rows)
  const BLg = require('../src/browser-login.js');
  const spec = BLg.parseVaultFillSpec('shop.example.test/password');
  const lrows = (res) => (res === 'https://shop.example.test#*' ? [{ door: 'browser-login', resource: res, to: [G1], except: [M1] }] : []);
  const loginV = (cid) => BLg.fillVerdict({ tabOrigin: 'https://shop.example.test', spec, entries: [{ origin: 'https://shop.example.test', user: 'alice', hasCurrent: true }], grantRows: lrows, facts: { conversationKeys: [cid], groupIds: ['g1'] }, vaultState: 'unlocked' });
  out.browserLogin = [loginV('m1'), loginV('m2')].map((x) => ({ ok: x.ok, code: x.ok ? null : x.grant }));
  out.wake = await wakeWorlds();
  return out;
};
// the REAL channel engine: who is woken (billed) when messages arrive
const { makeRecord, makeConversation } = require('../src/channel-record.js');
const CH = require('../src/channels/index.js');
const ENG = require('../src/server/channels-engine.js');
let worldN = 0;
async function world({ live: liveIn = null, eng = ENG, seed = null } = {}) {   // B-1e96: + `eng` (a red control's engine copy), `seed(store)` (rows written before the boot)   // lane lg-group-parents (cure 3's read): + the live sessions a leg needs
  const A = 'gsx', OPS = 'ops';
  const recs = []; let seq = 0;
  const mint = (text) => makeRecord({ adapterId: A, convId: OPS, vendorId: `gsx-${++seq}`, at: Date.now() + seq, author: { id: 'u-ada', name: 'Ada', isSelf: false, isBot: false }, text, mentions: [], attachments: [], replyTo: null, threadKey: OPS, raw: {} });
  const mod = { kind: A, caps: { receive: 'poll', history: 'page', pollInterval: { hot: 30, cold: 300, floor: 10 }, listConversations: true, sendAs: ['user'], identityMarking: 'none', identityMarkingWhere: null, identityMarkingText: null, tosRisk: 'none', idempotency: 'key', threading: 'thread-id', editSent: false, readReceipts: false, attachments: 'metadata' },
    create() { return { auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['fake'], why: null }; } },
      async listConversations() { return { conversations: [makeConversation({ id: OPS, vendorId: OPS, title: 'Ops room', kind: 'group', participants: 'Ada', lastAt: null })], cursor: null, complete: true }; },
      async convCaps() { return { read: 'yes', sendAs: ['user'], why: null, at: Date.now() }; },
      async history(convId, { anchor = null, limit = 50 } = {}) { let idx = 0; if (anchor) { const at = recs.findIndex((r) => r.vendorId === anchor); idx = at >= 0 ? at + 1 : 0; } const pending = recs.slice(idx), page = pending.slice(0, limit); return { records: page, anchor: page.length ? page[page.length - 1].vendorId : anchor, reachedAnchor: true, complete: page.length === pending.length }; },
      async send() { return { ok: true, vendorMessageId: 'x', at: Date.now(), sentAs: 'user' }; }, async reconcile() { return { unknown: true }; } }; } };
  const ladder = { calls: [], async deliverToConversation(cid) { ladder.calls.push(cid); return { ok: true, lane: 'message' }; }, stashFor() { } };
  const dataDir = dirOf(`world-${++worldN}`);
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), J({ v: 1, adapters: [{ id: A, kind: A, label: 'GSX', enabled: true, linkedAt: 1, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: null, scan: null }] }));
  const registry = CH.createChannelRegistry(); registry.register(mod);
  const live = liveIn || [{ cid: 'm1', name: 'One', groups: ['g1'] }, { cid: 'm2', name: 'Two', groups: ['g1'] }];
  const base = Date.now(); let offset = 0;
  const gsSeed = seed ? GS.create({ dataDir }) : null;
  if (gsSeed) seed(gsSeed);
  const e = eng.create({ ...(gsSeed ? { grants: gsSeed } : {}), dataDir, env: {}, registry, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, deliver: ladder, userTodos: { add() { return { id: 't' }; }, get() { return null; }, setStatus() {} }, serverSetting: () => undefined, liveSessions: () => live, now: () => base + offset });
  await e.pass(A, { force: true });
  const ingest = async (n) => { for (let i = 0; i < n; i++) { offset += 61e3; recs.push(mint(`GPU ${i}`)); await e.pass(A, { force: true }); await e.settleWakes(); } };
  return { e, A, C: { kind: 'conversation', convId: OPS }, ladder, ingest };
}
async function wakeWorlds() {
  const GRP = { kind: 'group', id: 'g1', name: 'Ops' }, ALL = { kind: 'everyone', id: '*' }, LEFT = [{ kind: 'conversation', key: 'm1' }];
  const out = {};
  // (a) a Task Group's round-robin: the watch row leaves m1 out
  const a = await world();
  await a.e.setAccess(a.A, a.C, [{ principal: GRP, authority: 'draft' }]);
  const sa = await a.e.setWatchers(a.A, a.C, [{ principal: GRP, notify: 'wake', mode: 'all', dailyWakeCap: 50 }], { except: LEFT });
  await a.ingest(4);
  // the member left out asks for its OWN (free, next-turn) watch: it never lifts the user's exception
  const own = await a.e.agentWatch({ kind: 'agent', id: 'm1', name: 'One', groups: ['g1'] }, `${a.A}/ops`, {});
  out.roundRobin = { set: sa.ok, calls: a.ladder.calls.slice(), ownWatch: own, stillLeftOut: a.e.conversationView(a.A, 'ops').own.watchExcept.some((x) => x.key === 'm1') };
  // (b) All agents' fan-out: the watch row leaves m1 out
  const b = await world();
  await b.e.setAccess(b.A, b.C, [{ principal: ALL, authority: 'draft' }]);
  const sb = await b.e.setWatchers(b.A, b.C, [{ principal: ALL, notify: 'wake', mode: 'all', dailyWakeCap: 50 }], { except: LEFT });
  await b.ingest(3);
  out.fanOut = { set: sb.ok, calls: b.ladder.calls.slice() };
  // (c) m1 left out of the group's ACCESS (the watch row has no exception): it may not read — it is never woken with the words
  const c = await world();
  const sc = await c.e.setAccess(c.A, c.C, [{ principal: GRP, authority: 'draft' }], { except: LEFT });
  await c.e.setWatchers(c.A, c.C, [{ principal: GRP, notify: 'wake', mode: 'all', dailyWakeCap: 50 }]);
  await c.ingest(4);
  out.accessLeftOut = { set: sc.ok, calls: c.ladder.calls.slice(), m1Reads: (await c.e.readForAsync({ kind: 'agent', id: 'm1', groups: ['g1'] }, c.A, 'ops', {})).ok === true, m2Reads: (await c.e.readForAsync({ kind: 'agent', id: 'm2', groups: ['g1'] }, c.A, 'ops', {})).ok === true };
  for (const w of [a, b, c]) { try { w.e.stop(); } catch { } }
  return out;
}
{
  const p = await doorProbes();
  const left = (v) => v && !v.ok;
  ok(gateOf(left(p.exit[0])) && p.exit[0].code === 'excepted' && verdictOf(p.exit[1].ok), 'exit: the member left out is refused `excepted` (its words say where the owner lifts it); another member borrows the network', p.exit);
  ok(gateOf(left(p.window[0])) && p.window[0].code === 'excepted' && verdictOf(p.window[1].ok), 'window: the member left out is not exposed (excepted); another member is');
  ok(gateOf(left(p.browser[0])) && p.browser[0].code === 'excepted' && verdictOf(p.browser[1].ok), 'browser profile: the member left out is refused `excepted`; another member attaches', p.browser);
  ok(gateOf(left(p.automationUse[0])) && p.automationUse[0].code === 'excepted' && verdictOf(p.automationUse[1].ok), 'automation key use: the member left out is refused `excepted`; another member uses the key', p.automationUse);
  ok(gateOf(left(p.automationReach[0])) && p.automationReach[0].code === 'excepted' && verdictOf(p.automationReach[1].ok), 'automation key reach: a conversation left out of the grant\'s reach is refused `excepted`; another is reached', p.automationReach);
  ok(gateOf(left(p.channelReach[0])) && verdictOf(p.channelReach[1].ok), 'channel reach: the member left out sees nothing (hidden — the uniform not-found); another member sees it');
  ok(gateOf(left(p.groupVisibility[0])) && verdictOf(p.groupVisibility[1].ok), 'group visibility: the member left out is not exposed to outsiders; another member is');
  ok(gateOf(left(p.browserLogin[0])) && p.browserLogin[0].code === 'excepted' && verdictOf(p.browserLogin[1].ok), 'web login (lane browser-login): the member left out of «any account on this site» gets no login filled (excepted); another member does', p.browserLogin);
  const w = p.wake;
  ok(gateOf(w.roundRobin.set) && w.roundRobin.calls.length >= 3 && verdictOf(w.roundRobin.calls.every((c) => c === 'm2')), `channel notification, a Task Group's round-robin: every wake goes to m2 — the member left out is never woken (never billed) (${J(w.roundRobin.calls)})`, w.roundRobin);
  ok(gateOf(w.roundRobin.ownWatch) && w.roundRobin.ownWatch.ok === false && w.roundRobin.ownWatch.code === 'excepted' && verdictOf(w.roundRobin.stillLeftOut), 'the member left out cannot write its OWN watch over the user\'s exception (refused `excepted`, the exception kept)', w.roundRobin.ownWatch);
  ok(gateOf(w.fanOut.set) && gateOf(w.fanOut.calls.includes('m2')) && !w.fanOut.calls.includes('m1'), `channel notification, All agents' fan-out: m2 is woken, m1 (left out) never (${J(w.fanOut.calls)})`, w.fanOut);
  ok(gateOf(w.accessLeftOut.set) && !w.accessLeftOut.m1Reads && gateOf(w.accessLeftOut.m2Reads) && w.accessLeftOut.calls.length >= 3 && verdictOf(w.accessLeftOut.calls.every((c) => c === 'm2')), `a member left out of the group's ACCESS can neither read nor be woken with the words (${J(w.accessLeftOut.calls)})`, w.accessLeftOut);
}

// ═══ ⑥b row B-96a4 (主开发 r16057): THE GROUPS ABOVE A MEMBER, WHERE IT IS WOKEN ═══
console.log('⑥b who is woken is asked with the groups above a member too: one the person left out, or one that could not be read, is woken by no road');
{
  const M6B = mutantCopies('above-wakes', REPO), CF = require('../src/channel-filter.js'), cfSrc = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8'), ENGF = 'src/server/channels-engine.js', enSrc = fs.readFileSync(path.join(REPO, ENGF), 'utf-8');
  const X = (id) => ({ kind: 'group', id }), via = { via: 'g1', principal: { kind: 'agent', id: 'm1' } }, m1 = (up) => [{ cid: 'm1', groups: ['g1'], inherited: up }];
  // a watcher written through its group, where no access row of that group is in the grain: the save's question and the wake's
  const both = (C, up, ex) => [C.memberVia(new Set(['group:g1']), 'm1', m1(up), { rows: [], except: ex }) === 'g1', C.memberStill(via, m1(up), { rows: [], except: ex })].join();
  const judged = (C) => ({ under: both(C, ['gUp'], [X('gUp')]), unread: both(C, null, [X('gUp')]), reading: both(C, [GM.markReading('gUp')], [X('gUp')]), another: both(C, ['gUp'], [X('gElse')]), none: both(C, ['gUp'], []), unreadNone: both(C, null, []) });
  const j = judged(CF), NO = 'false,false', YES = 'true,true';
  ok(j.under === NO && j.unread === NO && j.reading === NO, 'a watcher through its group: a member of a group that stands under the one left out is neither offered nor woken, nor one whose groups above could not be read, or are still being read', j);
  ok(j.another === YES && j.none === YES && j.unreadNone === YES, '…a grain that leaves out another group, or nobody, reaches it as before', j);
  const BLIND = M6B.load('src/channel-filter.js', anchored(anchored(anchored(cfSrc,
    'inheritedGroupIds: Array.isArray(s.inherited) ? s.inherited.map(str) : [], groupsUnreadable: s.inherited === null }) : null;\n  return v2 &&', 'inheritedGroupIds: [] }) : null;\n  return v2 &&', 'the save asks own groups alone'),
    "to: [{ kind: 'group', id: str(row.via), only: true }], except: viaExceptOf(viaEx) }]", "to: [{ kind: 'group', id: str(row.via), only: true }], except: [] }]", 'the wake asks no exception'),
    's.inherited.map(str) : s.inherited === null ? null : [] });', 's.inherited.map(str) : [] });', 'a target whose groups above are unread says it has none'), 'above-blind'), jr = judged(BLIND);
  ok(jr.under === YES && jr.unread === YES && jr.reading === YES, 'RED (as it was): both are offered and woken', jr);
  // an access row that leaves out a group stops the judgement when the member is of it, whatever else would let it in: so it is «not known» while that group is being read, never the «yes» of a group known by its key alone
  const row1 = [{ row: { principal: { kind: 'group', id: 'g1' }, authority: 'draft' }, except: [X('gUp')] }], keyed = (C, groups) => C.memberVia(new Set(['group:g1', 'group:gKey']), 'm1', [{ cid: 'm1', groups, inherited: [] }], { rows: row1, except: [] });
  const three3 = (C) => ({ out: keyed(C, ['g1', 'gKey', 'gUp']), reading: keyed(C, ['g1', 'gKey', GM.markReading('gUp')]), notIn: keyed(C, ['gKey', GM.markReading('gUp')]), read: keyed(C, ['g1', 'gKey']), readNotIn: keyed(C, ['gKey']) });
  const k1 = three3(CF), K1 = three3(M6B.load('src/channel-filter.js', anchored(cfSrc, 'except: [...viaExceptOf(except), ...parts.flatMap((x) => x.ex)] }]', 'except: viaExceptOf(except) }]', 'the rows\' own exceptions are not asked of a group known by its key'), 'key-says-yes'));
  ok(k1.out === null && k1.reading === null && k1.notIn === null && k1.read === 'g1' && k1.readNotIn === 'gKey', 'a member that may be in a group one access row leaves out, and is in another known by its key alone: refused while that is being read, as it is where the group is known; let in once it is read as not of it', k1);
  ok(K1.out === null && K1.reading === 'gKey' && K1.notIn === 'gKey', 'RED (that exception not asked there): «being read» lets in where «left out» refuses', K1);
  // …and the person who picks such a member to be woken is told which of the two it is: not known yet (nothing is saved), or no access
  const g1 = { kind: 'group', id: 'g1' }, saved = (C, s, { access = [{ principal: g1, authority: 'draft' }], inherited = [], except = [], lives = null } = {}) => { const v = C.validateWatchers([{ principal: { kind: 'agent', id: 'm1', name: 'One' }, notify: 'wake', mode: 'all' }], access, { inherited, members: [{ cid: 'm1', inherited: [], ...s }], except, lives }); return v.ok ? 'saved' : v.code !== 'watcher-needs-access' ? `? ${v.code}` : v.why === 'groups-reading' && /not known yet.*still being read.*nothing was saved/.test(v.error) ? 'not known yet' : !v.why && /has no access here.*grant access first/.test(v.error) ? 'no access' : `? ${v.error}`; };
  const EX = { except: [X('gUp')] }, KEYED = { ...EX, access: [{ principal: { kind: 'group', id: 'gElse' }, authority: 'draft' }], inherited: ['group:g1'] }, reading = GM.markReading, picks = (C) => ({ list: saved(C, { groups: [], groupsUnread: true }), above: saved(C, { groups: ['g1'], inherited: null }, EX), its: saved(C, { groups: [reading('g1')] }), out: saved(C, { groups: ['g1', reading('gUp')] }, EX), keyed: saved(C, { groups: ['g1', reading('gUp')] }, KEYED), other: saved(C, { groups: [reading('gAny')] }), none: saved(C, { groups: [] }), member: saved(C, { groups: ['g1', reading('gAny')] }, EX) });
  const told = picks(CF), YET = 'not known yet', words = (p) => [p.list, p.above, p.its, p.out, p.keyed].join(), five = (w) => Array(5).fill(w).join();
  ok(words(told) === five(YET) && told.other === 'no access' && told.none === 'no access' && told.member === 'saved', 'a member picked to be woken whose own list, whose groups above, whose group with access here, or whose group left out is still being read: «not known yet», and nothing is saved; where the read decides nothing it is «no access», or it is saved', told);
  const CURT = picks(M6B.load('src/channel-filter.js', anchored(cfSrc, "v.watcher.principal.kind === 'agent' && viaUnread(", 'false && viaUnread(', 'what is not known yet is not said'), 'curt'));
  ok(words(CURT) === five('no access'), 'RED (not said): the person is told to give access to one that may have it', CURT);
  // …in the page's own words, by that reason, in the three languages
  const WORDS = 'src/lib/channel-words.js', wSrc = fs.readFileSync(path.join(REPO, WORDS), 'utf-8'), dicts = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf-8')), KEY_YET = 'Whether {who} has access here is not known yet: a Task Group it may be in is still being read, or its folder is on a storage that does not answer. Nothing was saved — save it again once that is read';
  const page = async (file) => { const W = await import(pathToFileURL(file).href), at = (why) => W.routeErrorText({ code: 'watcher-needs-access', error: 'ENGLISH', principal: { kind: 'agent', id: 'm1', name: 'One' }, ...(why ? { why } : {}) }); return { yet: at('groups-reading'), no: at(null) }; };
  const pg = await page(path.join(REPO, WORDS)), PG = await page(M6B.write(WORDS, anchored(wSrc, "if (r.why === 'groups-reading') return t('Whether", "if (false) return t('Whether", 'the page asks no reason'), 'no-reason', { esm: true })), tail = KEY_YET.slice(KEY_YET.indexOf(' has access'));
  ok(pg.yet.endsWith(tail) && pg.yet.includes('One') && /grant access first/.test(pg.no) && dicts.every((d) => d.includes(`"${KEY_YET}":`)), 'the window says «not known yet, nothing was saved — save it again», by that reason alone, and both dictionaries have it', pg);
  ok(PG.yet === PG.no && /grant access first/.test(PG.yet), 'RED (the page asks no reason): it says to grant access first', PG);
  // …left out BY NAME, or by a group it is known to be of: no read changes that, so nothing is said of one; and a member that only the group being read would let in is looked at as if of it
  const BY = { except: [{ kind: 'agent', id: 'm1' }] }, sure = (C) => ({ name: saved(C, { groups: [], groupsUnread: true }, BY), its: saved(C, { groups: [reading('g1')] }, BY), known: saved(C, { groups: ['gUp', reading('g1')] }, EX) }), three = (w) => Array(3).fill(w).join();
  const ENDED = 'return !ends || ends.some((end) => judged({ ...s, groups: end.own, inherited: end.above }).ok);', ANYWAY = sure(M6B.load('src/channel-filter.js', anchored(cfSrc, ENDED, 'return true;', 'said to one who is left out whatever the read ends in'), 'named')), SHUT = picks(M6B.load('src/channel-filter.js', anchored(cfSrc, 'gives: (id) => gives.has(id)', 'gives: () => false', 'no group that gives is asked about'), 'shut'));
  ok(Object.values(sure(CF)).join() === three('no access') && Object.values(ANYWAY).join() === three(YET), 'a member the person left out by name, or by a group it is known to be of, its list or the group with access here still being read: «no access», as the read cannot change it; RED: it is told that the read decides', { sure: sure(CF), ANYWAY });
  ok(told.its === YET && SHUT.its === 'no access' && SHUT.out === YET, 'RED (no group that gives is asked about): one whose group has access here, its folder still being read, is said to have none', SHUT);
  // …and an archived group gives nothing, however its folder reads
  const shelved = (C) => saved(C, { groups: [reading('g1')] }, { lives: (id) => id !== 'g1' }), ALIVE = shelved(M6B.load('src/channel-filter.js', anchored(cfSrc, 'byGroup.filter((id) => !lives || lives(id))', 'byGroup', 'whether the group lives is not asked'), 'alive'));
  ok(shelved(CF) === 'no access' && ALIVE === YET, 'the group with access here is archived, its folder still being read: «no access»; RED (whether it lives is not asked): it is told to save again later, which will never do', { shelved: shelved(CF), ALIVE });
  // the fan-out hands each target's groups above to the judge as they are: null = not read
  const fanned = (C) => { const seen = []; C.fanOutWatchers({ watchers: [{ watcher: { principal: { kind: 'everyone', id: '*' }, mode: 'all' }, source: 'conversation' }], access: [] }, [{ cid: 'm1', name: 'One', groups: ['g1'], inherited: null }, { cid: 'm2', name: 'Two', groups: ['g1'] }], { admit: (item, tg) => { seen.push(tg.inherited); return true; } }); return J(seen); };
  ok(fanned(CF) === '[null,[]]' && fanned(BLIND) === '[[],[]]', 'All agents\' fan-out: a target whose groups above could not be read is handed on as not read (RED, as it was: as having none)', [fanned(CF), fanned(BLIND)]);
  // the real engine: a Task Group's round-robin, and All agents' fan-out, of two members — the groups above the first could not be read
  const live = [{ cid: 'm1', name: 'One', groups: ['g1'], inherited: null }, { cid: 'm2', name: 'Two', groups: ['g1'], inherited: [] }], GRP = { kind: 'group', id: 'g1', name: 'Ops' }, ALL = { kind: 'everyone', id: '*' };
  const woken = async (who, except, eng = ENG) => { const w = await world({ live, eng }); try { const a = await w.e.setAccess(w.A, w.C, [{ principal: who, authority: 'draft' }]), s = await w.e.setWatchers(w.A, w.C, [{ principal: who, notify: 'wake', mode: 'all', dailyWakeCap: 50 }], { except }); if (!a.ok || !s.ok) throw new Error(`NOT FORMED: the room's two lists are written (${J([a, s]).slice(0, 300)})`); await w.ingest(4); return [...new Set(w.ladder.calls)].sort().join(); } finally { await w.e.stop(); } };
  const rr = await woken(GRP, [X('gUp')]), rrNone = await woken(GRP, []), fan = await woken(ALL, [X('gUp')]);
  ok(rr === 'm2' && fan === 'm2' && rrNone === 'm1,m2', 'a group\'s round-robin and All agents\' fan-out, the group above left out: only the member whose groups are known is woken (billed); with nobody left out both are', { rr, fan, rrNone });
  const GUESS = M6B.load(ENGF, anchored(enSrc, "x.inherited.map(String) : x.inherited === null ? null : []);   // lane lg-group-parents U3c: the member's lineage", "x.inherited.map(String) : []);   // lane lg-group-parents U3c: the member's lineage", 'unread is taken for none'), 'round-robin-guess'), rrRed = await woken(GRP, [X('gUp')], GUESS);
  ok(rrRed === 'm1,m2', 'RED (the round-robin takes «not read» for «none», as it did): the member is woken, and billed', rrRed);
  fs.rmSync(M6B.dir, { recursive: true, force: true });
}

// ═══ ⑦ RED CONTROL ══════════════════════════════════════════════════════════
console.log('⑦ RED control: THE admits swapped for a patched copy that ignores `except` — every door lets the member in');
{
  const MZ = mutantCopies('grants-doors', REPO);
  const real = GM.admits;
  try {
    const src = fs.readFileSync(path.join(REPO, 'src/grant-model.js'), 'utf-8');
    const EX = "    if (x.kind === 'conversation' && F.keys.has(x.key)) return { state: 'excepted', row, entry: x };\n    if (x.kind === 'group') { if (F.groups.has(x.id)) return { state: 'excepted', row, entry: x }; if (F.unreadable) exceptUndecided = true; }\n";
    ok(src.split(EX).length === 2, 'CONTROL setup: the exception rung is found exactly once');
    GM.admits = MZ.load('src/grant-model.js', editAnchor(src, EX, '', "src/grant-model.js"), 'ignores-except').admits;
    const p = await doorProbes();
    const inAll = [['exit', p.exit[0].ok], ['window', p.window[0].ok], ['browser', p.browser[0].ok], ['automation use', p.automationUse[0].ok], ['automation reach', p.automationReach[0].ok], ['channel reach', p.channelReach[0].ok], ['group visibility', p.groupVisibility[0].ok], ['web login', p.browserLogin[0].ok],
      ['round-robin', p.wake.roundRobin.calls.includes('m1')], ['fan-out', p.wake.fanOut.calls.includes('m1')], ['access left out', p.wake.accessLeftOut.m1Reads]];
    ok(verdictOf(inAll.every(([, v]) => v)), `CONTROL: every door admits / wakes the member the owner left out — each ⑥ leg would be red (${inAll.filter(([, v]) => !v).map(([k]) => k).join(', ') || 'all eleven'})`, inAll);
  } finally { GM.admits = real; try { fs.rmSync(MZ.dir, { recursive: true, force: true }); } catch { } }
}

// ═══ ⑧ «除了» leaves by name only ═══════════════════════════════════════════════
console.log('⑧ «除了» leaves by name only (lane held-except-doors): the ONE writer refuses an unnamed drop; every picker call passes `held`');
{
  const M2 = { kind: 'conversation', key: 'm2' };
  const d = dirOf('named');
  const st = GS.create({ dataDir: d, now: () => 7 });
  st.set('exit', 'h:use', { to: [G1], except: [M1, M2] });
  const disk = () => { st.landNow(); return fs.readFileSync(path.join(d, 'grants.json'), 'utf-8'); }, audit = () => { st.landNow(); return fs.readFileSync(st.auditFile, 'utf-8'); };
  const d0 = disk(), a0 = audit(), r0 = J(st.rowsFor('exit', 'h:use'));
  const un = st.set('exit', 'h:use', { to: [G1], except: [M2] });
  ok(!un.ok && un.code === 'except_unnamed' && un.principal === 'conversation:m1' && un.error === GM.EXCEPT_UNNAMED_WORDS && disk() === d0 && audit() === a0 && J(st.rowsFor('exit', 'h:use')) === r0, 'a write that leaves a stored exception out UNNAMED is refused except_unnamed (its principal, the sentence) — the file, the audit and memory unchanged', un);
  ok(st.set('exit', 'h:use', { to: [G1], except: [], removeExcept: ['conversation:m1'] }).code === 'except_unnamed', 'naming ONE of two exceptions it drops is still refused (the other one is named by the refusal)');
  ok(st.set('exit', 'h:use', { to: [], except: [] }).code === 'except_unnamed' && st.rowsFor('exit', 'h:use').length === 1, 'an empty write (no one, no exception) is refused too while the row holds exceptions — a removal names them');
  const w1 = st.set('exit', 'h:use', { to: [G1], except: [M2], removeExcept: ['conversation:m1'] });
  const line = audit().trim().split('\n').map((l) => JSON.parse(l)).pop();
  ok(gateOf(w1.ok) && gateOf(w1.changed) && J(st.rowsFor('exit', 'h:use')[0].except) === J([M2]) && J(line.except.removed) === J(['conversation:m1']), 'named by its principal KEY ⇒ written; the audit line says the key it removed', { w1, line });
  ok(gateOf(st.set('exit', 'h:use', { to: [G1], except: [], removeExcept: [{ ...M2, name: 'Mo' }] }).ok) && st.rowsFor('exit', 'h:use')[0].except.length === 0, 'named by the ENTRY itself (a name beside it is no matter) ⇒ written');
  st.set('exit', 'h:run', { to: [G1], except: [M1] });
  st.set('exit', 'h:use', { to: [G1], except: [M1] });
  const before = disk();
  const many = st.setMany([{ door: 'exit', resource: 'h:use', to: [G1], except: [M1] }, { door: 'exit', resource: 'h:run', to: [G1], except: [] }]);
  ok(!many.ok && many.code === 'except_unnamed' && many.resource === 'h:run' && disk() === before, 'setMany: one row dropping an exception unnamed refuses the WHOLE write (all or nothing), naming that row', many);
  ok(gateOf(st.setMany([{ door: 'exit', resource: 'h:run', to: [G1], except: [], removeExcept: ['conversation:m1'] }]).ok) && gateOf(st.remove('exit', 'h:use').ok) && !st.rowsFor('exit', 'h:use').length, 'setMany takes a named drop; `remove` (the resource is gone) names the whole row by its call');
  ok(GM.exceptUnnamed(null, [], []) === null && GM.exceptUnnamed({ except: [M1] }, [M1], []) === null && GM.exceptUnnamed({ except: [M1] }, [], [42, null, 'conversation:m1']) === null && GM.exceptUnnamed({ except: [M1, G1] }, [], ['group:g1']) === 'conversation:m1', 'GM.exceptUnnamed (PURE): no stored row ⇒ none; kept ⇒ none; junk names ignored; the first unnamed one by its key');
  // THE CENSUS — a dialog's Save writes `picker.except(…)` / `pickToRow(…)`; each call passes the stored list (`held`)
  const LIB = path.join(REPO, 'src/lib');
  const OWN = ['principal-picker.js', 'principal-picker-model.js'];   // the picker's own two files: they DEFINE the calls
  const stripC = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/\s\/\/\s.*$/, ''))).join('\n');
  const argsAt = (s, i) => { let depth = 0; for (let j = i; j < s.length; j++) { if (s[j] === '(') depth++; else if (s[j] === ')') { depth--; if (!depth) return s.slice(i + 1, j); } } return s.slice(i + 1); };
  const census = (files) => {
    const calls = [], bad = [];
    for (const [f, src0] of files) {
      const s = stripC(src0);
      for (const m of s.matchAll(/(?:\.except|\bpickToRow)\(/g)) {
        const args = argsAt(s, m.index + m[0].length - 1);
        const at = `${f}:${s.slice(0, m.index).split('\n').length}`;
        calls.push(at);
        if (!/\bheld\b/.test(args)) bad.push(`${at} ${m[0]}${args.slice(0, 50)})`);
      }
    }
    return { calls, bad };
  };
  // only a file whose text names a call is stripped and read (a call cannot hide from the substring — the fast tier's sum)
  const libFiles = fs.readdirSync(LIB).filter((f) => f.endsWith('.js') && !OWN.includes(f)).map((f) => [`src/lib/${f}`, fs.readFileSync(path.join(LIB, f), 'utf-8')]).filter(([, t]) => t.includes('.except(') || t.includes('pickToRow('));
  const c = census(libFiles);
  const doors = [...new Set(c.calls.map((x) => x.split(':')[0]))].sort();
  ok(c.calls.length >= 12 && !c.bad.length && verdictOf(['src/lib/browser-who-dialog.js', 'src/lib/channel-api-dialog.js', 'src/lib/channel-filter-editor.js', 'src/lib/exit-access-dialog.js', 'src/lib/task-detail.js', 'src/lib/vault-automation.js', 'src/lib/vault-use-row.js'].every((f) => doors.includes(f))), `THE CENSUS: every picker \`except(\` / \`pickToRow(\` call in src/lib passes \`held\` (${c.calls.length} calls in ${doors.length} files: ${doors.map((f) => f.replace('src/lib/', '')).join(', ')})`, c.bad);
  const BW = fs.readFileSync(path.join(LIB, 'browser-who-dialog.js'), 'utf-8');
  const plant = BW.replace('picker.except({ held: initialExcept });   // lane held-except-doors', 'picker.except();   // lane held-except-doors');
  const pc = census([['src/lib/browser-who-dialog.js', plant]]);
  ok(plant !== BW && pc.bad.length === 1 && verdictOf(/browser-who-dialog\.js:\d+ \.except\(\)/.test(pc.bad[0])), 'CONTROL: the browser door\'s Save planted back without `held` is red by name (its file:line)', pc.bad);
}

console.log('⑨ a Save over a row this release cannot read is a REPAIR (lane held-except-doors r4): it lands, and the audit names what it dropped');
{
  // three rows a newer release (or a hand edit) left: an entry from a newer release, a bad key, `everyone` among the exceptions —
  // kept «judged as it is» at load, published with no exception (no door can show one, so none can name one)
  const d = dirOf('repair');
  const CEE = { kind: 'conversation', key: 'cid-cee' };
  const TOK9 = `ghp_${'B2c3D4e5F6'.repeat(4).slice(0, 36)}`;
  const PW10 = ['hunter', '2-plain-words-', 'not-a-token'].join(''), TOK11 = `ghp_${'C3d4E5f6G7'.repeat(4).slice(0, 36)}`;
  const DEEP11 = Array.from({ length: 9 }).reduce((inner, _, i) => ({ [`l${9 - i}`]: inner }), { t: TOK11 });
  const PEMBODY12 = 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASC'.repeat(2), PEM12 = [['-----BEGIN ', 'PRIVATE KEY-----'].join(''), PEMBODY12, ['-----END ', 'PRIVATE KEY-----'].join('')].join('\n');
  const PW14 = ['s3cr3t', '-netrc-', 'value'].join(''), NETRC14 = `machine h\nlogin u\npassword ${PW14}`;
  const BS_N = String.fromCharCode(92) + 'n';   // the two characters \ and n
  const PEM16 = PEM12.split('\n').join(BS_N), PW18 = ['an0ther', '-netrc-', 'value'].join(''), NETRC18 = ['machine h', 'login u', `password ${PW18}`].join(BS_N);
  const KEY19 = ['plain', '-words-', 'config-key-value'].join('');
  const RAW = [
    { door: 'exit', resource: 'h1:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'agent-from-newer-release', id: 'x' }] },
    { door: 'exit', resource: 'h2:use', to: [G1], except: [{ kind: 'conversation', key: '-bad-key' }] },
    { door: 'exit', resource: 'h3:use', to: [G1], except: [{ kind: 'everyone' }] },
    { door: 'exit', resource: 'h4:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'agent-from-newer-release', id: 'y' }] },
    // r5: the audit names EXACTLY what a repair drops — 25 readable + 1 newer-release entry (Cee kept), and Cee + 1 (Cee kept)
    { door: 'exit', resource: 'h6:use', to: [{ kind: 'everyone' }], except: [CEE, ...Array.from({ length: 24 }, (_, i) => ({ kind: 'conversation', key: `cid-x${i + 1}` })), { kind: 'agent-from-newer-release', id: 'z' }] },
    { door: 'exit', resource: 'h7:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'agent-from-newer-release', id: 'w' }] },
    // r6: an `except` that is not a list at all (a newer release's shape), a token-shaped value inside it
    { door: 'exit', resource: 'h8:use', to: [G1], except: { list: [CEE], mode: 'newer', note: `ghp_${'A1b2C3d4E5'.repeat(4).slice(0, 36)}` } },
    // r7: a LIST entry from a newer release with a token-shaped field (built here, never a literal)
    { door: 'exit', resource: 'h9:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'agent-from-newer-release', id: 'v', token: TOK9 }] },
    // r8: a non-list `except` with a secret BY NAME (no token shape), and a list entry with a token NINE levels down
    { door: 'exit', resource: 'h10:use', to: [G1], except: { list: [CEE], password: PW10, mode: 'newer' } },
    { door: 'exit', resource: 'h11:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'x-newer', n: DEEP11 }] },
    // r9: line-shaped secrets (a PEM block, a .netrc «password …») in a non-list `except` and in a list entry
    { door: 'exit', resource: 'h12:use', to: [G1], except: { list: [CEE], note: PEM12, mode: 'newer' } },
    { door: 'exit', resource: 'h13:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'x-newer', note: PEM12 }] },
    { door: 'exit', resource: 'h14:use', to: [G1], except: { list: [CEE], netrc: NETRC14 } },
    { door: 'exit', resource: 'h15:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'x-newer', note: NETRC14 }] },
    // r10: the same spelled with LITERAL backslash-n (a .env line, JSON-in-a-string), and a `key` that is not a conversation's own
    { door: 'exit', resource: 'h16:use', to: [G1], except: { list: [CEE], note: PEM16, mode: 'newer' } },
    { door: 'exit', resource: 'h17:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'x-newer', note: PEM16 }] },
    { door: 'exit', resource: 'h18:use', to: [G1], except: { list: [CEE], netrc: NETRC18 } },
    { door: 'exit', resource: 'h19:use', to: [G1], except: { list: [CEE], config: { key: KEY19 }, mode: 'newer' } },
    { door: 'exit', resource: 'h20:use', to: [{ kind: 'everyone' }], except: [CEE, { kind: 'x-newer', key: KEY19 }] },
  ];
  fs.writeFileSync(path.join(d, 'grants.json'), J({ v: 1, rows: RAW, syncVersion: 1 }));
  const st = GS.create({ dataDir: d, now: () => 9 });
  const lines = () => { st.landNow(); try { return fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const lastFor = (res) => lines().filter((l) => l.resource === res).pop() || null;
  ok(gateOf(RAW.every((r) => GM.normRow(r).ok === false)) && verdictOf(RAW.every((r) => st.rowsFor('exit', r.resource).length === 1 && GM.publicRow(st.rowsFor('exit', r.resource)[0]).unknown === true)), 'setup: the exit rows this release cannot read — kept as they are, published as unknown (no exception any door could show)');
  const s1 = st.set('exit', 'h1:use', { to: [G1], except: [] });
  const l1 = lastFor('h1:use');
  ok(gateOf(s1.ok) && J(st.rowsFor('exit', 'h1:use')[0].to) === J([G1]) && !!l1 && !!l1.repaired && gateOf(/repaired an unreadable row/.test(l1.repaired.note)) && gateOf(l1.repaired.dropped.some((x) => /cid-cee/.test(x))) && verdictOf(l1.repaired.dropped.some((x) => /agent-from-newer-release/.test(x))), 'set over an unreadable row (an entry from a newer release) LANDS — a repair; its audit line names what it dropped (fb98bebee: except_unnamed for ever)', { s1, l1 });
  const s2 = st.setMany([{ door: 'exit', resource: 'h2:use', to: [], except: [] }, { door: 'exit', resource: 'h2:run', to: [G1], except: [] }]);
  const l2 = lastFor('h2:use');
  ok(gateOf(s2.ok) && !st.rowsFor('exit', 'h2:use').length && !!l2 && !!l2.repaired && verdictOf(l2.repaired.dropped.some((x) => /-bad-key/.test(x))), 'setMany over an unreadable row (a bad key) LANDS with the other row — the audit names the drop', { s2, l2 });
  const s3 = st.remove('exit', 'h3:use');
  const l3 = lastFor('h3:use');
  ok(gateOf(s3.ok) && !st.rowsFor('exit', 'h3:use').length && !!l3 && !!l3.repaired && verdictOf(l3.repaired.dropped.some((x) => /everyone/.test(x))), 'remove over an unreadable row (`everyone` among the exceptions) lands — the audit names the drop', { s3, l3 });
  // THE DOOR: the machine dialog's own Save road for a list it could not read («save it again») — exitAccessOf → patchVerdict →
  // exitRows → setMany, as exit-proxy setAccess runs it
  const E = require('../src/exit-reach.js');
  const acc = E.exitAccessOf({ exit: { ask: false } }, { use: st.rowsFor('exit', 'h4:use'), run: st.rowsFor('exit', 'h4:run') });
  const v = E.patchVerdict(acc, { use: { mode: 'nobody' }, run: { mode: 'nobody' } }, { now: 9, by: 'user' });
  const w = v.ok ? st.setMany(E.exitRows(v.access, 'h4', v.removeExcept), 'user') : v;
  ok(gateOf(v.ok) && gateOf(w.ok) && !st.rowsFor('exit', 'h4:use').length && !!(lastFor('h4:use') || {}).repaired, 'the machine dialog\'s Save road over its unreadable list (Nobody, «save it again») LANDS — repaired, the drop named', { v: v.ok ? 'ok' : v, w });
  // r5 (主开发's acceptance of r4, MINOR): `dropped` = exactly what the write does not keep — never a kept one; past 20, «and N more»
  const s6 = st.set('exit', 'h6:use', { to: [{ kind: 'everyone' }], except: [CEE] });
  const d6 = ((lastFor('h6:use') || {}).repaired || {}).dropped || [];
  ok(gateOf(s6.ok) && d6.length === 21 && !d6.some((x) => /cid-cee/.test(x)) && d6[20] === 'and 5 more', 'a repair that keeps Cee and drops 25 lists 20 of them + «and 5 more» — never Cee (6f68c1a1d: the raw list cut at 20, Cee in it, no count)', d6);
  const s7 = st.set('exit', 'h7:use', { to: [{ kind: 'everyone' }], except: [CEE] });
  const d7 = ((lastFor('h7:use') || {}).repaired || {}).dropped || [];
  ok(gateOf(s7.ok) && d7.length === 1 && verdictOf(/agent-from-newer-release/.test(d7[0])), 'a repair that keeps Cee names ONLY the newer-release entry it drops', d7);
  // r6 (主开发's acceptance of r5, 3): a non-list `except` is dropped WHOLE — named as its raw shape, bounded, a secret masked
  const s8 = st.set('exit', 'h8:use', { to: [G1], except: [] });
  const d8 = ((lastFor('h8:use') || {}).repaired || {}).dropped || [];
  ok(gateOf(s8.ok) && d8.length === 1 && gateOf(/^\(not a list\) /.test(d8[0])) && gateOf(/"list"/.test(d8[0])) && gateOf(/newer/.test(d8[0])) && !/ghp_A1b2/.test(d8[0]) && d8[0].length <= 214, 'a repair over an `except` that is NOT a list names it «(not a list) {…}» — bounded, the token masked (ddd6a46c2: dropped [] — every exception in it discarded, named nowhere)', d8);
  // r7 (主开发's acceptance of r6, 3): a dropped LIST entry goes through the same masker — every string the audit writes, by value
  const s9 = st.set('exit', 'h9:use', { to: [{ kind: 'everyone' }], except: [CEE] });
  const d9 = ((lastFor('h9:use') || {}).repaired || {}).dropped || [];
  const audit9 = fs.readFileSync(st.auditFile, 'utf-8');
  ok(gateOf(s9.ok) && d9.length === 1 && gateOf(/agent-from-newer-release/.test(d9[0])) && gateOf(/"token"/.test(d9[0])) && !d9[0].includes(TOK9.slice(0, 12)) && !audit9.includes(TOK9.slice(0, 12)) && d9[0].length <= 120, 'a repair that drops a LIST entry with a token-shaped field names the entry with the token MASKED — nowhere in the audit file in clear (e9fbc8a2c: written in clear to grants-audit.jsonl)', d9);
  // r8 (主开发's acceptance of r7, MINOR): r7's per-string masker wrote a secret BY NAME in clear (redactSecrets' name rules need the
  // field next to its value) and skipped anything below depth 8 — the whole text is masked, a readable entry named by its key
  const s10 = st.set('exit', 'h10:use', { to: [G1], except: [] });
  const d10 = ((lastFor('h10:use') || {}).repaired || {}).dropped || [];
  const s11 = st.set('exit', 'h11:use', { to: [{ kind: 'everyone' }], except: [CEE] });
  const d11 = ((lastFor('h11:use') || {}).repaired || {}).dropped || [];
  const audit11 = fs.readFileSync(st.auditFile, 'utf-8');
  ok(gateOf(s10.ok) && d10.length === 1 && gateOf(/^\(not a list\) /.test(d10[0])) && gateOf(/"password"/.test(d10[0])) && !d10[0].includes(PW10) && !audit11.includes(PW10), 'a non-list `except` with a secret BY NAME («password», no token shape): masked — nowhere in the audit file in clear (d0b61c909: written in clear)', d10);
  ok(gateOf(s11.ok) && d11.length === 1 && gateOf(/x-newer/.test(d11[0])) && !audit11.includes(TOK11.slice(0, 12)), 'a dropped list entry with a token NINE levels down: masked — nowhere in the audit file (d0b61c909: below depth 8 written as-is)', d11);
  ok(verdictOf(((lastFor('h1:use') || {}).repaired || {}).dropped.includes('conversation:cid-cee')), 'a dropped entry this release can read is named by its principal key («conversation:cid-cee») — a conversation\'s key is never masked as a secret', (lastFor('h1:use') || {}).repaired);
  // r9 (主开发's acceptance of r8, MAJOR 1 + MINOR 2): r8 masked the whole JSON text only — a newline there is the two characters
  // \n, so the line rules (a PEM block, a .netrc «password …») never fired; and «"key": «redacted»» hid which conversations went
  const audit15 = () => fs.readFileSync(st.auditFile, 'utf-8');
  for (const [res, to, ex, what] of [['h12:use', [G1], [], 'a PEM block in a non-list `except`'], ['h13:use', [{ kind: 'everyone' }], [CEE], 'a PEM block in a dropped list entry']]) {
    const w = st.set('exit', res, { to, except: ex });
    const dd = ((lastFor(res) || {}).repaired || {}).dropped || [];
    ok(gateOf(w.ok) && dd.length === 1 && gateOf(/PRIVATE KEY/.test(dd[0])) && !dd[0].includes(PEMBODY12.slice(0, 16)) && !audit15().includes(PEMBODY12.slice(0, 16)), `${what}: the key body MASKED — nowhere in the audit file (dd04ecdae: written in clear)`, dd);
  }
  for (const [res, to, ex, what] of [['h14:use', [G1], [], 'a .netrc block in a non-list `except`'], ['h15:use', [{ kind: 'everyone' }], [CEE], 'a .netrc block in a dropped list entry']]) {
    const w = st.set('exit', res, { to, except: ex });
    const dd = ((lastFor(res) || {}).repaired || {}).dropped || [];
    ok(gateOf(w.ok) && dd.length === 1 && gateOf(/password «redacted»/.test(dd[0])) && !audit15().includes(PW14), `${what}: «password «redacted»» — the password nowhere in the audit file (dd04ecdae: written in clear)`, dd);
  }
  // r10 (主开发's acceptance of r9): a PEM / .netrc spelled with LITERAL \n — the line rules split on real newlines only (r9 and
  // the base wrote both in clear); and r9's identifier exemption held at every depth (a nested config `key` was written in clear)
  for (const [res, to, ex, what, secret] of [['h16:use', [G1], [], 'a PEM block spelled with literal \\n in a non-list `except`', PEMBODY12.slice(0, 16)], ['h17:use', [{ kind: 'everyone' }], [CEE], 'a PEM block spelled with literal \\n in a dropped list entry', PEMBODY12.slice(0, 16)], ['h18:use', [G1], [], 'a .netrc block spelled with literal \\n', PW18], ['h19:use', [G1], [], 'a nested `config.key` (not a conversation\'s own key)', KEY19], ['h20:use', [{ kind: 'everyone' }], [CEE], 'a `key` on a newer release\'s entry (not a conversation\'s own key)', KEY19]]) {
    const w = st.set('exit', res, { to, except: ex });
    const dd = ((lastFor(res) || {}).repaired || {}).dropped || [];
    ok(gateOf(w.ok) && dd.length === 1 && !dd[0].includes(secret) && !audit15().includes(secret) && (res !== 'h19:use' || gateOf(dd[0].includes('"key":"cid-cee"'))) && (res !== 'h18:use' || verdictOf(/password «redacted»/.test(dd[0]))), `${what}: MASKED — nowhere in the audit file${res === 'h19:use' ? ' (Cee\'s own key still named)' : ''} (c8e4d101b: written in clear)`, dd);
  }
  const d8k = ((lastFor('h8:use') || {}).repaired || {}).dropped || [];
  ok(d8k.length === 1 && verdictOf(d8k[0].includes('"key":"cid-cee"')), 'a non-list `except` {list: [Cee], mode: newer}: the audit names the conversation it dropped («"key":"cid-cee"» — an identifier field is no secret name; dd04ecdae: «"key":"«redacted»"»)', d8k);
  // CONTROL: a row this release CAN read still refuses an exception left out unnamed
  st.set('exit', 'h5:use', { to: [G1], except: [CEE] });
  ok(st.set('exit', 'h5:use', { to: [G1], except: [] }).code === 'except_unnamed', 'CONTROL: over a readable row an exception left out unnamed is still refused except_unnamed');
}

// ═══ ⑪ lane lg-group-parents: every door honours the LINEAGE ═══════════════════════
console.log('⑪ lane lg-group-parents: every wired door — a parent\'s grant admits its child\'s conversation, «仅本组» does not, a parent\'s «除了» leaves it out; group-visibility never inherits; THE CENSUS');
{
  const P = { kind: 'group', id: 'tg-p' }, PO = { ...P, only: true }, EV = { kind: 'everyone' };
  // the child's conversation (own group tg-c, parent tg-p) and the parent's own member
  const kid = { sessionKeys: ['claude:k1'], conversationKeys: ['k1'], groupIds: ['tg-c'], inheritedGroupIds: ['tg-p'] };
  const par = { sessionKeys: ['claude:p1'], conversationKeys: ['p1'], groupIds: ['tg-p'], inheritedGroupIds: [] };
  const E = require('../src/exit-reach.js');
  const ex = (to, except = []) => E.exitAccessOf({ exit: {} }, { use: [{ door: 'exit', resource: 'h:use', to, except }], run: [] });
  const eok = (acc, c) => !!E.exitVerdict(acc, 'use', c).ok;
  ok(gateOf(eok(ex([P]), kid)) && !eok(ex([PO]), kid) && gateOf(eok(ex([PO]), par)) && !eok(ex([EV], [P]), kid) && verdictOf(eok(ex([EV], [P]), { ...kid, inheritedGroupIds: [] })), 'exit: the parent\'s row admits the child; «仅本组» admits only the parent\'s own; «All except the parent» leaves the child out (and, without the lineage, would not — the leg can fail)');
  const R = require('../src/window-reach.js');
  const wr = (to, except = []) => R.recordOfRows('w1', 'reach', [{ door: 'window', resource: 'w1', to, except }]);
  const wok = (rec, c) => R.reachFor(rec, c).level === 'exposed';
  ok(gateOf(wok(wr([P]), kid)) && !wok(wr([PO]), kid) && gateOf(wok(wr([PO]), par)) && !wok(wr([EV], [P]), kid), 'window: the same four answers');
  const B = require('../src/browser-profiles.js');
  // the exit door's caller facts: the REAL ExitProxyManager.ctxFor asks the ONE reader's lineage
  const { ExitProxyManager } = require('../src/exit-proxy.js');
  const xp = new ExitProxyManager({ hosts: { list: () => [], get: () => null }, log: () => { }, groupsOf: () => [{ id: 'tg-c' }], lineageOf: (ids) => (ids.includes('tg-c') ? ['tg-p'] : []), grants: GS.create({ memory: true }) });
  const xc = xp.ctxFor({ claudeSessionId: 'k1', backend: 'claude' }, 'w-k1');
  const xbad = new ExitProxyManager({ hosts: { list: () => [], get: () => null }, log: () => { }, groupsOf: () => [{ id: 'tg-c' }], lineageOf: () => { throw new Error('store gone'); }, grants: GS.create({ memory: true }) }).ctxFor({ claudeSessionId: 'k1', backend: 'claude' }, 'w-k1');
  ok(J(xc.groupIds) === J(['tg-c']) && J(xc.inheritedGroupIds) === J(['tg-p']) && xbad.unreadable === true, 'exit: ctxFor hands the lineage (own groups stay own); a lineage that throws is UNREADABLE, never «no parents»', { xc, xbad });
  // the chain's cure (B): the U3a doors SAY what the lineage decided — exit, window, vault-use, each through ONE mapper over the
  // model's words (GM.lineageWords); the doors hand them (the store's belted name door, tasks.lineageNameOf)
  {
    const nm = (id) => ({ 'tg-p': 'Parent' })[id] || null;
    const W3 = [GM.LINEAGE_WORDS.through('Parent'), GM.LINEAGE_WORDS.excepted('Parent'), GM.LINEAGE_WORDS.only('Parent'), ''];
    const xw = (acc, c) => E.lineageOfVerdict(E.exitVerdict(acc, 'use', c), nm);
    const xs = [xw(ex([P]), kid), xw(ex([EV], [P]), kid), xw(ex([PO]), kid), xw(ex([P]), par)];
    ok(J(xs) === J(W3), 'exit: through the parent / left out through it / held out by «仅本组» — and nothing for the parent\'s own member', xs);
    const sNot = E.refusalText('not_granted', { machine: 'box', grant: 'use', lineage: xs[2] }), sExc = E.refusalText('excepted', { machine: 'box', grant: 'use', lineage: xs[1] });
    ok(gateOf(sNot.includes('as "this group only"')) && gateOf(sNot.includes('Who can use it')) && gateOf(sExc.includes('left out through its parent Task Group "Parent"')) && !/parent/i.test(E.refusalText('not_granted', { machine: 'box', grant: 'use' })), 'exit: the refusal names the «仅本组» entry / the parent\'s exception AND the door that changes it (the machine row\'s «Who can use it»)', [sNot, sExc]);
    const ww = (rec, c) => R.lineageOfReach(R.reachFor(rec, c), nm);
    const ws = [ww(wr([P]), kid), ww(wr([EV], [P]), kid), ww(wr([PO]), kid), ww(wr([P]), par)];
    ok(J(ws) === J(W3), 'window: the same three words, nothing for the parent\'s own member', ws);
    const VU2 = require('../src/vault-use-grant.js');
    const vrow = (to) => [{ door: 'vault-use', resource: 'secrets:secret:abc1234567#secret', to, except: [] }];
    const vm = { kind: 'group', id: 'tg-p', hosts: ['api.example.com'] };
    const vOut = VU2.useVerdict(vrow([vm]), kid, { hosts: ['other.example.org'], destinationKnown: true, now: 1 });
    const vOnly = VU2.useVerdict(vrow([{ ...vm, only: true }]), kid, { hosts: ['api.example.com'], destinationKnown: true, now: 1 });
    const vOwn = VU2.useVerdict(vrow([vm]), par, { hosts: ['other.example.org'], destinationKnown: true, now: 1 });
    const vl = VU2.standingLines([vOut, vOnly], { nameOf: nm }), vlOwn = VU2.standingLines([vOwn], { nameOf: nm });
    ok(vOut.code === 'outside_hosts' && gateOf(vOut.member) && vOut.member.inherited === true && vOnly.code === 'not_granted' && vOnly.only === 'group:tg-p' && gateOf(vl.some((l) => /through its parent Task Group "Parent"/i.test(l))) && gateOf(vl.some((l) => l.includes('as "this group only"') && l.includes('Vault window'))) && vlOwn.length === 1 && !/parent/i.test(vlOwn[0]), 'vault-use: the card\'s standing line says a standing approval held through the parent, and names the «仅本组» entry that holds the child out with its door — nothing of a parent for the parent\'s own member', [vl, vlOwn]);
    const xpSrc = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf-8'), weSrc = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf-8'), srvSrc = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8'), vrSrc = fs.readFileSync(path.join(REPO, 'src/server/vault-run-door.js'), 'utf-8');
    ok((xpSrc.match(/lineage: E\.lineageOfVerdict\(j\.verdict, this\.groupNameOf\)/g) || []).length === 2 && gateOf(/\.map\(\(x\) => \(x && x\.ok \? E\.lineageOfVerdict\(x, this\.groupNameOf\) : ''\)\)/.test(xpSrc)) && (weSrc.match(/R\.lineageOfReach\((?:v|rv), groupNameOf\)/g) || []).length === 3 && (srvSrc.match(/groupNameOf: \(id\) => tasks\.lineageNameOf\(id\)/g) || []).length === 3 && verdictOf(/VUG\.standingLines\(\[\.\.\.standing\.values\(\)\], \{ always: !!shape\.always, nameOf: groupNameOf \}\)/.test(vrSrc)), 'the doors hand the words: exit\'s two refusals and its list, window\'s two refusals and its list, the vault card\'s standing lines — wired to the store\'s ONE name door (row B-96a4: server.js hands it to the connection\'s door too)');
  }
  // rule ④: the group-visibility door never inherits
  const st = GS.create({ memory: true });
  st.set('group-visibility', 'tg-p', { to: [{ ...P, level: 'messageable' }] });
  const msgAcl = require('../src/msg-acl.js');
  ok(msgAcl.levelFor({ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }, ['g-out'], (g) => st.rowsFor('group-visibility', g)) === 'none' && msgAcl.levelFor({ cid: 'p1', groups: ['tg-p'] }, ['g-out'], (g) => st.rowsFor('group-visibility', g)) === 'messageable', 'rule ④: a public PARENT never shows its child\'s members (group-visibility gives by own groups only)');
  // row B-96a4: …and what the child's own row leaves out it leaves out by the group above too; above not read (null) is not known, never «none»
  st.set('group-visibility', 'tg-c', { to: [{ kind: 'group', id: 'tg-c', level: 'messageable' }], except: [P] });
  const shown = (inherited, A = msgAcl) => A.levelFor({ cid: 'k1', groups: ['tg-c'], inherited }, ['g-out'], (g) => st.rowsFor('group-visibility', g));
  const OWNM = mutantCopies('visibility-own-only', REPO), OWN = OWNM.load('src/msg-acl.js', anchored(fs.readFileSync(path.join(REPO, 'src/msg-acl.js'), 'utf-8'), ', inheritedGroupIds: Array.isArray(above) ? above : [], groupsUnreadable: above === null }', ' }', 'the groups above are not handed'), 'own-only');
  ok(shown([]) === 'messageable' && shown(['tg-p']) === 'none' && shown(null) === 'none', 'a group shown to all but its parent\'s: a member under that parent is not shown, nor one whose groups above could not be read', { none: shown([]), under: shown(['tg-p']), unread: shown(null) });
  ok(shown(['tg-p'], OWN) === 'messageable' && shown(null, OWN) === 'messageable', 'RED (own groups alone, as it was): both are shown, and may be written to', { under: shown(['tg-p'], OWN), unread: shown(null, OWN) });
  st.set('group-visibility', 'tg-c', { to: [], except: [], removeExcept: [P] }); fs.rmSync(OWNM.dir, { recursive: true, force: true });
  // the producers: the server hands the exit and window doors the ONE reader; vault-use's facts carry it
  const server = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8'), wiring = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8'), eng = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf-8');
  ok((server.match(/lineageOf: \(ids\) => tasks\.grantGroupsOf\(ids\)\.inherited/g) || []).length === 4 /* + the connection door (row B-2565 U3) */ && gateOf(/broadcast: leaseBroadcast, groupsOf, lineageOf, log \}\)/.test(fs.readFileSync(path.join(REPO, 'src/server/window-live-wiring.js'), 'utf-8'))) && gateOf(/const c = CF\.callerFacts\(s, facts\.sessionId, \{ groupsOf, lineageOf, /.test(eng)) && gateOf(/inheritedGroupIds: c\.inheritedGroupIds/.test(eng)) && gateOf(/const ids = grantMemberIds\(tasks, \{[^\n]*?\}\); const gg = tasks\.grantGroupsOf\(ids\); groupIds = gg\.ids; inheritedGroupIds = gg\.inherited; if \(ids\.unread\) groupsUnreadable = true;/.test(wiring)) && verdictOf(/groupIds, inheritedGroupIds, groupsUnreadable, turnBy:/.test(wiring)), 'the producers: server.js hands exit + window + the channels wiring (B-4852) the ONE reader (tasks.grantGroupsOf); the window engine asks it; vaultUseFacts carries it (vault-run-door spreads those facts into every vault-use verdict)');
  // THE CENSUS: every facts builder that names a caller's groups in a file that asks the grant model carries the lineage, or
  // is NAMED here — exempt (with why) or PENDING (the unit that wires it). A stale entry is red too (the table stays true).
  const EXEMPT = [
    ['src/server/grants-migration.js', '*', 'the one migration\'s legacy-equivalence probes (pre-lineage readers by design)'],
    ['src/server/vault-run-door.js', 'const facts = { ...uf, conversationKeys:', 'spreads vaultUseFacts — its inheritedGroupIds ride in `...uf`'],
    ['src/automation-keys.js', 'const callerSubjects = (conversationId, groupIds = []) =>', 'the legacy subject list (session:<cid> + group:<gid>) — exported for GM.LEGACY\'s migration probes, no door calls it'],
    ['src/server/window-targets-engine.js', "const ctx = facts ? ctxOf(facts) : { sessionKeys: [], groupIds: [] };", 'no caller: nothing to inherit'],
    ['src/server/window-targets-engine.js', 'const c = needGroups ? ctxOf({ sessionId: id, session: s })', 'a row that needs groups (a group row, or a Task Group left out) asks ctxOf (which carries it); the rest ask no groups (the train\'s follow-owed should 4)'],
    ['src/server/team-gives.js', '{ conversationKeys: [], groupIds: [], inheritedGroupIds: [] }', 'nobody is asked about: the one who was named is of the team no more (row B-5418)'],
    ['src/lib/login-grant-model.js', "kind: 'group', id: m[1]", 'a Task Group\'s own row in the picker of who may use a login: it is no caller and is in no group (row B-96a4: the picker\'s draft asks the model now)'],
    ['src/server/conversation-ops.js', 's._birthBind = { ...s._birthBind, groupIds: [...new Set(', 'the Task Groups a window\'s start still owes an add (row B-16eb): a debt, no caller — nobody is judged by it'],
    ['src/grant-save.js', 'groupIds: [...(a.groupIds || []), ...left]', 'an asker made up of the entries of a row that is saved (row B-708a), no caller: a member of the groups an exception names; the lineage of the entry asked rides in `...a`'],
    ['src/server/may-use.js', "conversationKeys: [str(left)], sessionKeys:", 'the NAME of one row alone, asked for the conversation that stands on its own list (row B-0848, rowName): no verdict of it is handed on'],
  ];
  const PENDING = [];   // lane lg-group-parents U3d: every door is wired (the automation doors last, on B-3190's tip)
  const listed = [...EXEMPT, ...PENDING];
  const walk = (d) => fs.readdirSync(path.join(REPO, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  const ASKS = /(?:grant-model|caller-facts)(?:\.js)?'\)|GM\.(?:admits|prepareFacts|hitsOf)\(/;   // (row B-f7b2: a door that takes its facts from the one builder asks it too)
  // U3b: every file is read — a facts-shaped line (groupIds beside a caller's keys or the fault flag) counts in a file that never
  // imports the model too (src/routes/browser.js builds a web login's facts for src/browser-login.js). THE LINE TEST (the U3a
  // read, 5): `groupIds:` or the shorthand `{ …, groupIds, … }` names a caller's groups; it CARRIES the lineage only when the
  // code (its trailing comment cut) names `inheritedGroupIds` with a value other than a hard-coded `[]`.
  const all = [...walk('src'), 'server.js'].filter((f) => f !== 'src/grant-model.js');
  const FACTS = /\b(?:conversationKeys?|groupsUnreadable|sessionKeys)\b/;
  const codeOf = (l) => l.replace(/\s\/\/\s.*$/, '').replace(/\/\*.*?\*\//g, '');
  const namesGroups = (c) => /\bgroupIds\s*:/.test(c) || /[{,]\s*groupIds\s*[,}]/.test(c);
  const carries = (c) => /\binheritedGroupIds\b/.test(c) && !/[{,]\s*inheritedGroupIds\s*:\s*\[\s*\]/.test(c);   // a KEY hard-coded to [] carries nothing (`x.inheritedGroupIds : []`, a ternary's else, is not a key)
  const censusOf = (texts) => {
    const bare = [], used = new Set();
    for (const [f, src] of texts) {
      const asks = ASKS.test(src);
      src.split('\n').forEach((l, i) => {
        if (/^\s*(\*|\/\/)/.test(l)) return;
        const c = codeOf(l);
        if (!namesGroups(c) || carries(c) || !(asks || FACTS.test(c))) return;
        const hit = listed.findIndex(([lf, needle]) => lf === f && (needle === '*' || l.includes(needle)));
        if (hit >= 0) used.add(hit); else bare.push(`${f}:${i + 1}`);
      });
    }
    return { bare, used };
  };
  const texts = all.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf-8')]);
  const files = texts.filter(([, s]) => ASKS.test(s)).map(([f]) => f);
  const { bare, used } = censusOf(texts);
  ok(files.length >= 15 && gateOf(files.includes('src/exit-reach.js')) && gateOf(files.includes('src/window-reach.js')) && gateOf(files.includes('src/server/mounts-plugins-wiring.js')) && texts.length > 300, `the census reads every source file (${texts.length}; ${files.length} ask the grant model)`);
  ok(bare.length === 0, 'CENSUS: every facts builder naming a caller\'s groups carries inheritedGroupIds — or is named exempt / pending', bare);
  const stale = listed.filter((_, i) => !used.has(i)).map(([f, n]) => `${f} «${n.slice(0, 60)}»`);
  ok(stale.length === 0, `CENSUS: every named entry still names a line (${EXEMPT.length} exempt, ${PENDING.length} pending: ${[...new Set(PENDING.map((p) => p[2].split(' ')[0]))].join(', ')})`, stale);
  // U3d: the automation doors — a key's USE (a parent's grant serves the child's conversation; «仅本组» does not; a parent's «除了»
  // leaves it out) and its REACH (a target in a child of a reached group)
  {
    const AK2 = require('../src/automation-keys.js');
    const verb2 = AK2.SCOPES[0].verb;
    const key2 = { id: 'ak-00000000000c', name: 'k2', scopes: [verb2], digest: 'd', at: 1 };
    const g2 = (to, except = []) => AK2.grantOf({ id: 'ag-00000000000d', keyId: key2.id, mode: 'always', at: 1, use: { door: 'automation-key-use', resource: 'ag-00000000000d', to, except }, reachRow: null });
    const use2 = (grant, inh) => AK2.useVerdict({ key: key2, grants: [grant], subject: 'session:k1', subjectGroups: ['tg-c'], subjectInherited: inh, verb: verb2, vaultState: 'unlocked' }).ok;
    ok(gateOf(use2(g2([P]), ['tg-p'])) && !use2(g2([P]), []) && !use2(g2([PO]), ['tg-p']) && !use2(g2([EV], [P]), ['tg-p']), 'automation-key-use: a parent\'s grant serves the child\'s conversation (with the lineage only); «仅本组» does not; «All except the parent» leaves it out');
    const reach2 = (inh) => AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: { conversationId: 'k1', groups: ['tg-c'], inherited: inh }, grants: [], opened: [], reach: { taskGroups: ['tg-p'] }, reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to: [P], except: [] }] });
    ok(gateOf(reach2(['tg-p']).ok) && !reach2([]).ok, 'automation-key-reach: a key reaching the parent reaches a conversation of its child (the target\'s lineage)', [reach2(['tg-p']), reach2([])]);
    // + piece 6's stop door (browsers.stop, re-landed onto 2.369.414): conversation-ops' lineageOfIds(gl) 2 → 3, reach(targetOf( 5 → 6 (and 6 again with row B-5418: an archive by the lead of a team asks once more behind the end)
    const wSrc = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8'), opsSrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf-8'), aeSrc = fs.readFileSync(path.join(REPO, 'src/server/automation-engine.js'), 'utf-8');
    ok(gateOf(/const ids = grantMemberIds\(tasks, \{ sessionKey: sessionStatusKey\(s, id\)[^\n]*?const gg = tasks\.grantGroupsOf\(ids\); return \{ ids: gg\.ids, inherited: gg\.inherited, unreadable: !!ids\.unread \};/.test(wSrc)) && gateOf(/groups: g\.ids, inherited: g\.inherited \|\| \[\]/.test(wSrc)) && gateOf(/inherited = tasks \? tasks\.grantGroupsOf\(groups\)\.inherited : null;/.test(wSrc)) && gateOf(/lineageOf: \(ids\) => \{ const tk = getTasks && getTasks\(\); if \(!tk\) throw new Error\('the Task Group store is not ready'\); return tk\.grantGroupsOf\(ids\)\.inherited; \}/.test(wSrc)) && (opsSrc.match(/lineageOfIds\(gl\)/g) || []).length === 3 && (opsSrc.match(/reach\(targetOf\(/g) || []).length === 6 && gateOf(/, reachesEnded = \(d, reach\) => reach\(asTarget\(d\)\);/.test(opsSrc)) && gateOf(/const judged = \(\) => reachesEnded\(d, reach\);/.test(opsSrc)) && (opsSrc.match(/asTarget\(/g) || []).length === 2 /* r16921: the ended one, at the ask and again once it has rested, from one builder */ && (aeSrc.match(/subjectInherited: inherited,/g) || []).length === 2 && gateOf(/const at = GM\.groupsAsNow\(groupsNow, groups, inherited, caller\.conversationId\);[\s\S]{0,400}?subjectInherited: at\.inherited,/.test(aeSrc)) /* row B-96a4: after a card's wait both lists are read anew */ && gateOf(/inherited: lineageIn\(caller\.inherited\),/.test(aeSrc)) && (aeSrc.match(/lineageIn\(/g) || []).length === 5 && gateOf(/at = GM\.groupsAsNow\(groupsNow, Array\.isArray\(who\.groups\) \? who\.groups : \[\], lineageIn\(who\.inherited\), me\);[\s\S]{0,500}?subjectInherited: at\.inherited,/.test(aeSrc)), 'the automation producers: the caller and every target (live or stopped) carry the lineage from the ONE reader; the engine hands it to every use / pick verdict and records it on an ask');
    // the U3d read (1): a parent's grant never outranks the caller's own group's — ONE order (grant-model specificityOf)
    ok(GM.specificityOf('group', true) < GM.specificityOf('group') && GM.specificityOf('group', true) > GM.specificityOf('everyone') && GM.specificityOf('conversation', true) === GM.specificityOf('conversation') && GM.specificityOf('group', 'yes') === GM.specificityOf('group'), 'the rank: a parent\'s group entry sits below the caller\'s own group and above All agents (only `true` says so; a conversation\'s rank is its own)');
    const kOld = { id: 'ak-00000000001a', name: 'parent-key', scopes: [verb2], digest: 'd', at: 1 }, kNew = { id: 'ak-00000000001b', name: 'own-key', scopes: [verb2], digest: 'd', at: 2 };
    const gOf = (k, id, to, reach) => AK2.grantOf({ id, keyId: k.id, mode: 'always', at: 1, reach, use: { door: 'automation-key-use', resource: id, to, except: [] }, reachRow: null });
    const pickScene = () => AK2.pickKey({ keys: [kOld, kNew], grants: [gOf(kOld, 'ag-00000000001a', [P], 'instance'), gOf(kNew, 'ag-00000000001b', [{ kind: 'group', id: 'tg-c' }], 'opened')], subject: 'session:k1', subjectGroups: ['tg-c'], subjectInherited: ['tg-p'], verb: verb2 });
    const pk = pickScene();
    ok(gateOf(pk.ok) && gateOf(pk.key) && pk.key.id === kNew.id, 'pickKey: the key granted to the caller\'s OWN group wins over an older key granted to its parent (the parent\'s instance reach never rides in its place)', pk);
    {
      const real = GM.specificityOf;
      GM.specificityOf = (kind) => real(kind);   // CONTROL: the order without the parent's step
      let pc = null;
      try { pc = pickScene(); } finally { GM.specificityOf = real; }
      ok(gateOf(pc) && gateOf(pc.ok) && gateOf(pc.key) && pc.key.id === kOld.id, 'CONTROL: an order that ranks a parent\'s group as the caller\'s own picks the OLDER parent key — the leg above would be red', pc);
    }
    // the U3d read (2, 3): a target whose groups or lineage could not be read — or a lineage that is no list — refuses by name
    const rx = (t) => AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: { conversationId: 'k1', groups: ['tg-c'], ...t }, opened: [], reach: 'instance', reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to: [EV], except: [P] }] });
    ok(rx({ inherited: ['tg-p'] }).code === 'excepted' && gateOf(rx({ inherited: [] }).ok) && rx({ inherited: [], groupsUnreadable: true }).code === 'groups_unreadable' && rx({ inherited: 'tg-p' }).code === 'groups_unreadable', 'automation-key-reach: «everyone except the parent» leaves the child\'s conversation out; a target whose lineage could not be read (or is no list) is refused groups_unreadable, never reached', [rx({ inherited: ['tg-p'] }), rx({ inherited: [], groupsUnreadable: true }), rx({ inherited: 'tg-p' })]);
    const ux = (inh) => AK2.useVerdict({ key: key2, grants: [g2([EV], [P])], subject: 'session:k1', subjectGroups: ['tg-c'], subjectInherited: inh, verb: verb2, vaultState: 'unlocked' });
    ok(ux('tg-p').code === 'groups_unreadable' && ux(['tg-p']).code === 'excepted' && verdictOf(ux([]).ok), 'automation-key-use: a lineage handed as no list is unreadable (the model\'s reading), never «no parents»', [ux('tg-p'), ux(['tg-p'])]);
    // the chain's cure (B): a key refused by a «仅本组» entry says WHICH (its card names it with its door); the key list says «through
    // its parent Task Group X»
    const uo = AK2.useVerdict({ key: key2, grants: [g2([PO])], subject: 'session:k1', subjectGroups: ['tg-c'], subjectInherited: ['tg-p'], verb: verb2, vaultState: 'unlocked' });
    const uz = AK2.useVerdict({ key: key2, grants: [g2([{ kind: 'group', id: 'tg-z' }])], subject: 'session:k1', subjectGroups: ['tg-c'], subjectInherited: ['tg-p'], verb: verb2, vaultState: 'unlocked' });
    ok(uo.code === 'not_granted' && gateOf(uo.only) && uo.only.id === 'tg-p' && uz.code === 'not_granted' && !uz.only, 'automation-key-use (the cure (B)): a key refused by a «仅本组» entry says which (`only`), a plain refusal does not', [uo, uz]);
    const aeSrc2 = fs.readFileSync(path.join(REPO, 'src/server/automation-engine.js'), 'utf-8'), apiSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-api'), 'utf-8');
    ok(gateOf(/const r = await ask\(\{ key, caller, verb, signal, args: v0\.args, only: verdict\.only \|\| null, kept: verdict\.kept === true \}\);/.test(aeSrc2)) && gateOf(/detail: \[\.\.\.\(onlyLine \? \[onlyLine\] : \[\]\)/.test(aeSrc2)) && gateOf(/const throughOf = \(g\) => \{ const v = A\.useAdmits\(g, facts\); return GM\.lineageWords\(v, groupNameOf\); \};/.test(aeSrc2)) && verdictOf(/\$\{v\.through \? ` \(\$\{v\.through\}\)` : ''\}/.test(apiSrc)), 'automation (the cure (B)): the ask card carries the «仅本组» line, the key list (and vibespace-api keys) the through-a-parent words');
    // the producer: conversation-ops hands the reach a target whose lineage read threw as unreadable; the stopped target's
    // lineage is the one the wiring read (the U3d read, 7)
    {
      const OPS2 = require('../src/server/conversation-ops.js');
      const seen = [];
      const verbsOf = (lineageOf, deadOf = () => null) => OPS2.automationVerbs({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', name: 'child' }]]), groupsOf: () => ['tg-c'], lineageOf, deadOf, archive: () => ({ ok: true }) });
      const ctx = { caller: { conversationId: 'c0' }, keyId: key2.id, reach: (t) => { seen.push(t); return { ok: false, code: 'not_granted', why: 'stop here' }; } };
      await verbsOf(() => { throw new Error('the store'); })['conversations.end']({ target: 'w-0001' }, ctx);
      await verbsOf(() => ['tg-p'])['conversations.end']({ target: 'w-0001' }, ctx);
      await verbsOf(() => ['tg-x'], () => ({ conversationId: 'k9', sessionKey: 'claude:k9', name: 'ended', groups: ['tg-c'], inherited: ['tg-p'] }))['conversations.archive']({ target: 'k9' }, ctx);
      await verbsOf(() => ['tg-x'], () => ({ conversationId: 'k9', sessionKey: 'claude:k9', name: 'ended', groups: ['tg-c'], inherited: null }))['conversations.archive']({ target: 'k9' }, ctx);
      ok(seen.length === 4 && seen[0].groupsUnreadable === true && J(seen[0].inherited) === '[]' && !seen[1].groupsUnreadable && J(seen[1].inherited) === '["tg-p"]' && J(seen[2].inherited) === '["tg-p"]' && !seen[2].groupsUnreadable && seen[3].groupsUnreadable === true, 'conversation-ops: a lineage read that throws hands the reach an UNREADABLE target; a stopped target is judged with the lineage the wiring read (its own, never re-read), and one read as null is unreadable', seen);
      // the chain's cure (the U3d read's should): a target whose OWN Task Groups could not be read is unreadable too (was «in no group»)
      const seenG = [];
      await OPS2.automationVerbs({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', name: 'child' }]]), groupsOf: () => { throw new Error('the store'); }, lineageOf: () => ['tg-p'] })['conversations.end']({ target: 'w-0001' }, { ...ctx, reach: (t) => { seenG.push(t); return { ok: false, code: 'not_granted', why: 'stop here' }; } });
      const mpwSrc = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8');
      ok(seenG.length === 1 && seenG[0].groupsUnreadable === true && gateOf(/const automationGroupsStrict = \(s, id\) => \{ const g = automationGroupsRead\(s, id\); if \(g\.unreadable\) throw/.test(mpwSrc)) && verdictOf(/groupsOf: automationGroupsStrict,/.test(mpwSrc)), 'conversation-ops (the cure): a reach target whose own Task Groups could not be read is handed to the reach UNREADABLE — the wiring\'s strict read throws', seenG);
    }
    // THE MEETING (restack 415): the 2.369.414 train's new reach doors — conversations.list, conversations.resume (a live target and
    // an ended one), conversations.propose's rows, jobs.wakeGrant's owner — each hands the reach the target's ANCESTORS. Judged by the
    // REAL reach (automation-key-reach): «everyone except the parent» leaves the child's conversation out at every door, a grant to the
    // parent reaches it, a lineage read that throws is refused unreadable by name. RED: each door with its ancestors planted as []
    // (the train's own reading). Every verdict judged is printed.
    {
      const EPS = require('../src/server/end-proposals.js'), DWV = require('../src/server/delivery-wake.js');
      const EXC = [{ door: 'automation-key-reach', resource: 'ag-1', to: [EV], except: [P] }], PAR = [{ door: 'automation-key-reach', resource: 'ag-1', to: [P] }];
      const READS = () => ['tg-p'], THROWS = () => { throw new Error('the Task Group store'); };
      const doors = async (mods, rows, lineageOf) => {
        const judged = [], filed = [];
        let granted = 0;
        const reach = (t) => { const v = AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: t, opened: [], reach: 'instance', reachRows: rows }); judged.push(v.ok ? 'ok' : v.code); return v; };
        const ctx = { caller: { conversationId: 'c0', sessionKey: 'claude:c0', name: 'Manager' }, keyId: key2.id, reach };
        const listFacts = { list: async () => ({ at: 1, machine: null, desktops: [], conversations: [{ key: 'claude:k1', id: 'w-0001', name: 'child', groups: ['tg-c'], state: 'idle' }], browsers: [], pass: 1 }) };
        const recorded = (() => { try { return lineageOf(['tg-c']); } catch { return null; } })();   // what the wiring's endedKeyOf reads with the record
        const ops = mods.ops.automationVerbs({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', backend: 'claude', name: 'child' }]]), groupsOf: () => ['tg-c'], lineageOf, listFacts,
          deadOf: (t) => (t === 'k9' ? { conversationId: 'k9', sessionKey: 'claude:k9', name: 'ended', groups: ['tg-c'], inherited: recorded } : null) });
        const eps = mods.eps.create({ userTodos: { idsWhere: () => [], get: () => null, add: (k, it) => { filed.push(it); return { id: 'td-1' }; } }, listFacts, lineageOf });
        const jm = { ready: true, jobs: new Map([['j-1', { id: 'j-1', owner: { conversation: { id: 'k1' } } }]]), changeWakeGrants: async () => { granted++; return { ok: true, rows: [{ ok: true, changed: true }] }; } };
        const dw = mods.dw.automationVerbs({ jobs: () => jm, ownerFactsOf: () => ({ groups: ['tg-c'], inherited: recorded }) });   // restack 416: the wiring's ONE read (groups and ancestors)
        const list = await ops['conversations.list']({}, ctx);
        const live = await ops['conversations.resume']({ target: 'w-0001' }, ctx), ended = await ops['conversations.resume']({ target: 'k9' }, ctx);
        let prop; try { prop = await eps.propose({ targets: ['k1'], why: 'its work is done' }, ctx); } catch (e) { prop = { threw: String((e && e.message) || e) }; }
        const wake = await dw['jobs.wakeGrant']({ job: 'j-1', grant: true }, ctx);
        return { judged, listed: (list.conversations || []).some((c) => c.key === 'claude:k1'), listHeld: list.groupsUnreadable === true, live: live.code, ended: ended.code, propose: prop.ok === true ? 'filed' : prop.code || prop.threw, filed: filed.length, wake: wake.ok === true ? 'granted' : wake.code, granted };
      };
      const REAL = { ops: require('../src/server/conversation-ops.js'), eps: EPS, dw: DWV };
      const MM = mutantCopies('restack-415-doors', REPO);
      try {
        const opsSrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf-8'), epSrc = fs.readFileSync(path.join(REPO, 'src/server/end-proposals.js'), 'utf-8'), dwSrc = fs.readFileSync(path.join(REPO, 'src/server/delivery-wake.js'), 'utf-8');
        let o = anchored(opsSrc, ' : lineageOfIds(Array.isArray(r.groups) ? r.groups : []))); } catch { v = null; } }', ' : [])); } catch { v = null; } }', 'list-no-ancestors');
        o = anchored(o, "}, glr === null ? null : lineageOfIds(glr)));   // the hold's fact (as the end verb's)", "}, []));   // the hold's fact (as the end verb's)", 'resume-live-no-ancestors');
        o = anchored(o, '}, d.inherited !== undefined ? d.inherited : lineageOfIds(Array.isArray(d.groups) ? d.groups : [])), reachesEnded =', '}, []), reachesEnded =', 'resume-ended-no-ancestors');
        const RED = {
          ops: MM.load('src/server/conversation-ops.js', o, 'doors-no-ancestors'),
          eps: MM.load('src/server/end-proposals.js', anchored(epSrc, '...lineageFacts(r.groupsUnreadable === true ? null : (Array.isArray(r.groups) ? r.groups : [])), ', '', 'propose-no-ancestors'), 'propose-no-ancestors'),
          dw: MM.load('src/server/delivery-wake.js', anchored(dwSrc, 'inherited: inherited || [], ...(inherited === null || unread ? { groupsUnreadable: true } : {}), ', '', 'wake-no-ancestors'), 'wake-no-ancestors'),
        };
        const exc = await doors(REAL, EXC, READS), thr = await doors(REAL, EXC, THROWS), par = await doors(REAL, PAR, READS), excR = await doors(RED, EXC, READS), parR = await doors(RED, PAR, READS);
        for (const [n, x] of [['except-parent', exc], ['except-parent, lineage throws', thr], ['grant to the parent', par], ['RED except-parent', excR], ['RED grant to the parent', parR]]) console.log(`    judged (${n}): ${J(x)}`);
        ok(J(exc.judged) === J(Array(5).fill('excepted')) && !exc.listed && exc.live === 'excepted' && exc.ended === 'excepted' && exc.propose === 'not_visible' && exc.filed === 0 && exc.wake === 'excepted' && exc.granted === 0,
          'the train\'s new doors: a key «everyone except the parent» leaves the CHILD\'s conversation out — not listed, neither resumed (live, ended), not drawn on a proposal card, its job\'s wake grant refused', exc);
        ok(J(thr.judged) === J(Array(5).fill('groups_unreadable')) && !thr.listed && gateOf(thr.listHeld) && thr.live === 'groups_unreadable' && thr.ended === 'groups_unreadable' && thr.propose === 'groups_unreadable' && thr.filed === 0 && thr.wake === 'groups_unreadable' && thr.granted === 0,
          'the same doors, a lineage read that THROWS: refused groups_unreadable by name at each (the list SAYS it), never «no parents»', thr);
        ok(J(par.judged) === J(Array(5).fill('ok')) && gateOf(par.listed) && par.live === 'not_ended' && par.propose === 'filed' && par.filed === 1 && par.wake === 'granted' && par.granted === 1,
          'the same doors, a key granted to the PARENT group: the child\'s conversation is listed, judged for a resume, drawn on the card, its job\'s wake granted', par);
        ok(J(excR.judged) === J(Array(5).fill('ok')) && gateOf(excR.listed) && excR.propose === 'filed' && excR.wake === 'granted',
          'RED CONTROL: the doors without the ancestors (the train\'s reading) — «everyone except the parent» REACHES the child at every door (listed, filed, wake granted): the harm the meeting closes', excR);
        ok(J(parR.judged) === J(Array(5).fill('not_granted')) && !parR.listed && parR.filed === 0 && parR.granted === 0,
          'RED CONTROL: without the ancestors a grant to the parent reaches the child at NO door', parR);
      } finally { try { fs.rmSync(MM.dir, { recursive: true, force: true }); } catch { } }
      const mpw = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8');
      ok(gateOf(/const endProposals = require\('\.\/end-proposals\.js'\)\.create\(\{[^\n]*\n  lineageOf: \(ids\) => \{ const tk = getTasks && getTasks\(\); if \(!tk\) throw new Error\('the Task Group store is not ready'\); return tk\.grantGroupsOf\(ids\)\.inherited; \},/.test(mpw))
        && verdictOf(/automationVerbs\(\{ jobs: [^\n]*ownerListed, ownerFactsOf: \(\{ now, record = null \}\) => \{ const live = liveFactsOf\(now, record && record\.sessionId\); if \(live\) return live; const k = endedKeyOf\(now, record\); return k \? \{ groups: Array\.isArray\(k\.groups\) \? k\.groups : \[\], inherited: k\.inherited, \.\.\.\(k\.inherited === null \|\| k\.groupsUnreadable === true \? \{ groupsUnreadable: true \} : \{\}\), \.\.\.\(k\.folderUnknown \? \{ folderUnknown: k\.folderUnknown \} : \{\}\), \.\.\.\(k\.askAnew \? \{ askAnew: true \} : \{\}\) \} : null; \},/.test(mpw)),
        'the wiring hands both new doors the ONE reader: the proposals its grantGroupsOf (no store ⇒ it throws: unknown), the wake verb the groups AND lineage in ONE read: of the owner\'s live session where one runs (liveFactsOf), else of the ended record (endedKeyOf — restack 416)');
      // piece 6 (browsers.stop, re-landed onto 2.369.414 — 主开发 r968): the STOP's reach door hands the SAME target (targetOf: the
      // groups hold's fact and the lineage of the holder's groups). Judged by the REAL reach: «everyone except the parent» does not stop
      // a browser held by the CHILD's conversation, a grant to the parent does, a lineage read that throws refuses groups_unreadable BY
      // NAME. RED (anchored): the stop's door with its ancestors planted as [] — «everyone except the parent» STOPS the child's browser.
      {
        const stopDoor = async (O, rows, lineageOf) => {
          const judged = []; let stopped = 0;
          const reach = (t) => { const v = AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: t, opened: [], reach: 'instance', reachRows: rows }); judged.push(v.ok ? 'ok' : v.code); return v; };
          const ctx = { caller: { conversationId: 'c0', sessionKey: 'claude:c0', name: 'Manager' }, keyId: key2.id, reach };
          const row = { id: 'bp-0000c0f1', kind: 'own', name: 'child', holders: [{ browserKey: 'vs-bk-cccccccccccc', sessionId: 'w-0001', turn: 'idle' }], takenOver: false, viewers: 0, personBrowsing: false, inFlight: null, tabsKept: true };
          const ops = O.automationVerbs({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', backend: 'claude', name: 'child' }]]), groupsOf: () => ['tg-c'], lineageOf,
            browsers: { rows: () => [row], stop: async () => { stopped++; return { freed: true }; } } });
          const r = await ops['browsers.stop']({ id: row.id }, ctx);
          return { judged, code: r.ok ? 'stopped' : r.code, why: r.why || null, stopped };
        };
        const SRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf-8');
        const STOP_AT = "}, glr === null ? null : lineageOfIds(gl))); } catch { v = null; }   // the stop's reach (as the end verb's)";
        ok(SRC.split(STOP_AT).length === 2, 'control setup: the stop\'s reach door (its lineage) is found once');
        const MS = mutantCopies('stop-door-415', REPO);
        try {
          const REDO = MS.load('src/server/conversation-ops.js', anchored(SRC, STOP_AT, "}, [])); } catch { v = null; }   // the stop's reach (as the end verb's)", 'stop-no-ancestors'), 'stop-no-ancestors');
          const OPSR = require('../src/server/conversation-ops.js');
          const exc = await stopDoor(OPSR, EXC, READS), thr = await stopDoor(OPSR, EXC, THROWS), par = await stopDoor(OPSR, PAR, READS), excR = await stopDoor(REDO, EXC, READS), parR = await stopDoor(REDO, PAR, READS);
          for (const [n, x] of [['stop, except-parent', exc], ['stop, lineage throws', thr], ['stop, grant to the parent', par], ['RED stop, except-parent', excR], ['RED stop, grant to the parent', parR]]) console.log(`    judged (${n}): ${J(x)}`);
          ok(J(exc.judged) === J(['excepted']) && exc.code === 'excepted' && gateOf(/left that conversation out of this grant/.test(exc.why || '')) && !/not yours/.test(exc.why || '') && exc.stopped === 0, 'the STOP door: a key «everyone except the parent» does not stop a browser held by the CHILD\'s conversation — refused in the EXCEPTION\'s own words (excepted, round wztkervx5 (a)), nothing stopped', exc);
          ok(J(thr.judged) === J(['groups_unreadable']) && thr.code === 'groups_unreadable' && thr.stopped === 0, 'the STOP door, a lineage read that THROWS: refused groups_unreadable BY NAME (never «it is not yours»), nothing stopped', thr);
          ok(J(par.judged) === J(['ok']) && par.code === 'stopped' && par.stopped === 1, 'the STOP door, a key granted to the PARENT group: the child\'s browser nobody uses is stopped', par);
          ok(J(excR.judged) === J(['ok']) && excR.code === 'stopped' && excR.stopped === 1, 'RED CONTROL: the stop door without the ancestors — «everyone except the parent» STOPS the child\'s browser: the harm the law closes', excR);
          ok(J(parR.judged) === J(['not_granted']) && parR.code === 'not_granted' && parR.stopped === 0, 'RED CONTROL: without the ancestors a grant to the parent stops none', parR);
        } finally { try { fs.rmSync(MS.dir, { recursive: true, force: true }); } catch { } }
      }
    }
    // restack 416 — 主开发 r311 (a): a list / propose ROW whose own Task Groups are still being read (the facts builder's mark, from the
    // wiring's STRICT read) is refused unreadable BY NAME at both doors — never «in no group»; (b): a door wired with NO lineage reader
    // reads the groups it holds as UNKNOWN, and no group as no ancestors (a fact). RED (anchored): the doors that ignore the row's mark list
    // and draw it; the conversation doors' old default («no parents») lists a child of the excepted parent. Every verdict judged is printed.
    {
      const EPS6 = require('../src/server/end-proposals.js'), DWV6 = require('../src/server/delivery-wake.js'), OPS6 = require('../src/server/conversation-ops.js');
      const EXC6 = [{ door: 'automation-key-reach', resource: 'ag-1', to: [EV], except: [P] }];
      const rowDoors = async (mods, row, lineageOf) => {
        const judged = [], filed = [];
        const reach = (t) => { const v = AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: t, opened: [], reach: 'instance', reachRows: EXC6 }); judged.push(v.ok ? 'ok' : v.code); return v; };
        const ctx = { caller: { conversationId: 'c0', sessionKey: 'claude:c0', name: 'Manager' }, keyId: key2.id, reach };
        const listFacts = { list: async () => ({ at: 1, machine: null, desktops: [], conversations: [row], browsers: [], pass: 1 }) };
        const hook = typeof lineageOf === 'function' ? { lineageOf } : {};
        const ops = mods.ops.automationVerbs({ activeSessions: new Map(), listFacts, ...hook });
        const eps = mods.eps.create({ userTodos: { idsWhere: () => [], get: () => null, add: (k, it) => { filed.push(it); return { id: 'td-1' }; } }, listFacts, ...hook });
        const list = await ops['conversations.list']({}, ctx);
        let prop; try { prop = await eps.propose({ targets: ['k1'], why: 'its work is done' }, ctx); } catch (e) { prop = { threw: String((e && e.message) || e) }; }
        return { judged, listed: (list.conversations || []).some((c) => c.key === 'claude:k1'), listHeld: list.groupsUnreadable === true, propose: prop.ok === true ? 'filed' : prop.code || prop.threw, filed: filed.length };
      };
      const row = (more) => ({ key: 'claude:k1', id: 'w-0001', name: 'child', groups: [], state: 'idle', ...more });
      const NOREADER = null, READS6 = () => ['tg-p'];
      const MM6 = mutantCopies('restack-416-rows', REPO);
      try {
        const opsSrc6 = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf-8'), epSrc6 = fs.readFileSync(path.join(REPO, 'src/server/end-proposals.js'), 'utf-8');
        const RED6 = {
          ops: MM6.load('src/server/conversation-ops.js', anchored(opsSrc6, '}, r.groupsUnreadable === true ? null : lineageOfIds(', '}, lineageOfIds(', 'list-ignores-row-mark'), 'list-ignores-row-mark'),   // stale-pins: kept (the mutant restores the list line without the row mark)
          eps: MM6.load('src/server/end-proposals.js', anchored(epSrc6, '...lineageFacts(r.groupsUnreadable === true ? null : (Array.isArray(r.groups) ? r.groups : [])), ', '...lineageFacts(Array.isArray(r.groups) ? r.groups : []), ', 'propose-ignores-row-mark'), 'propose-ignores-row-mark'),   // stale-pins: kept (the mutant restores the propose line without the row mark)
        };
        const RED6b = { ops: MM6.load('src/server/conversation-ops.js', anchored(opsSrc6, "if (typeof lineageOf !== 'function') return null; try {", "if (typeof lineageOf !== 'function') return []; try {", 'ops-no-reader-no-parents'), 'ops-no-reader-no-parents'), eps: MM6.load('src/server/end-proposals.js', anchored(epSrc6, "if (typeof lineageOf !== 'function') return { inherited: [], groupsUnreadable: true }; let l = null;", "if (typeof lineageOf !== 'function') return { inherited: [] }; let l = null;", 'propose-no-reader-no-parents'), 'propose-no-reader-no-parents') };   // stale-pins: kept (the mutants restore the old «no parents» defaults)
        const REAL6 = { ops: OPS6, eps: EPS6 };
        const aMine = await rowDoors(REAL6, row({ groupsUnreadable: true }), READS6), aRed = await rowDoors(RED6, row({ groupsUnreadable: true }), READS6);
        const bHeld = await rowDoors(REAL6, row({ groups: ['tg-c'] }), NOREADER), bNone = await rowDoors(REAL6, row({ groups: [] }), NOREADER), bRed = await rowDoors(RED6b, row({ groups: ['tg-c'] }), NOREADER);
        const asked6 = [];
        const jm6 = { ready: true, jobs: new Map([['j-6', { id: 'j-6', owner: { conversation: { id: 'k1' } } }]]), changeWakeGrants: async () => ({ ok: true, rows: [{ ok: true, changed: true }] }) };
        const wake6 = async (groupsOf) => { const r = await DWV6.automationVerbs({ jobs: () => jm6, groupsOf })['jobs.wakeGrant']({ job: 'j-6', grant: true }, { caller: {}, keyId: key2.id, reach: (t) => { asked6.push(t.groupsUnreadable === true ? 'unreadable' : 'read'); return AK2.reachVerdict({ keyId: key2.id, caller: 'c0', target: t, opened: [], reach: 'instance', reachRows: EXC6 }); } }); return r.ok ? 'granted' : r.code; };
        const wHeld = await wake6(() => ['tg-c']), wNone = await wake6(() => []);
        for (const [n, x] of [['(a) a row still being read', aMine], ['(a) RED: the doors ignore the mark', aRed], ['(b) groups, no reader wired', bHeld], ['(b) no group, no reader wired', bNone], ['(b) RED: the old «no parents» default', bRed]]) console.log(`    judged ${n}: ${J(x)}`);
        console.log(`    judged (b) the wake verb, no reader wired: groups ⇒ ${wHeld}, no group ⇒ ${wNone} (the reach saw ${J(asked6)})`);
        ok(J(aMine.judged) === J(['groups_unreadable', 'groups_unreadable']) && !aMine.listed && gateOf(aMine.listHeld) && aMine.propose === 'groups_unreadable' && aMine.filed === 0,
          'restack 416 (a): a list / propose row whose own Task Groups are still being read is refused unreadable BY NAME at both doors (the list SAYS it), never listed or drawn as «in no group»', aMine);
        ok(J(aRed.judged) === J(['ok', 'ok']) && gateOf(aRed.listed) && aRed.propose === 'filed' && aRed.filed === 1, 'RED CONTROL (a): doors that ignore the row\'s mark list it and draw it on an end card for «everyone except the parent» (the release\'s gap)', aRed);
        ok(J(bHeld.judged) === J(['groups_unreadable', 'groups_unreadable']) && !bHeld.listed && gateOf(bHeld.listHeld) && bHeld.propose === 'groups_unreadable' && J(bNone.judged) === J(['ok', 'ok']) && gateOf(bNone.listed) && bNone.propose === 'filed' && wHeld === 'groups_unreadable' && wNone === 'granted' && J(asked6) === J(['unreadable', 'read']),
          'restack 416 (b): a door wired with NO lineage reader reads the groups it holds as UNKNOWN (list, propose, the wake verb refuse by name) — and no group as no ancestors (served)', { bHeld, bNone, wHeld, wNone, asked6 });
        ok(J(bRed.judged) === J(['ok', 'ok']) && gateOf(bRed.listed) && bRed.propose === 'filed', 'RED CONTROL (b): the doors\' old default («no parents» when no reader is wired) lists a conversation in a group and draws it on an end card for «everyone except the parent» — its groups\' ancestors were never read', bRed);
      } finally { try { fs.rmSync(MM6.dir, { recursive: true, force: true }); } catch { } }
      const cfx6 = fs.readFileSync(path.join(REPO, 'src/server/conversation-facts.js'), 'utf-8'), mpw6 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8'), co6 = fs.readFileSync(path.join(REPO, 'src/server/channels-outbound.js'), 'utf-8'), cards6 = fs.readFileSync(path.join(REPO, 'src/server/channel-api-cards.js'), 'utf-8');
      ok(gateOf(/const gRead = \(\(\) => \{ if \(typeof groupsOf !== 'function'\) return \[\]; try \{ const g = groupsOf\(s, id\); return Array\.isArray\(g\) \? g : \[\]; \} catch \{ return null; \} \}\)\(\);/.test(cfx6)) && gateOf(/groups: gRead \|\| \[\], \.\.\.\(gRead === null \? \{ groupsUnreadable: true \} : \{\}\),/.test(cfx6))
        && gateOf(/return CFX\.create\(\{ activeSessions, groupsOf: automationGroupsStrict /.test(mpw6)) && !/automationGroupsOf/.test(mpw6)   // stale-pins: kept (an absence check: the unused non-strict reader is gone)
        && (co6.match(/\|\| \(live && \(live\.inherited === null \|\| live\.groupsUnread === true\)\) \? \{ groupsUnreadable: true \} : \{\}\)/g) || []).length === 2
        && gateOf(/inherited = tasks \? tasks\.grantGroupsOf\(groups\)\.inherited : null;/.test(mpw6))
        && verdictOf(/inheritedGroups: p\.principal\.inheritedGroups === null \? null : \(p\.principal\.inheritedGroups \|\| \[\]\)/.test(cards6)),
        'restack 416 (a), (c), (d), (e): the facts builder marks a row whose strict read throws and the list reads strictly; the outbound road\'s two principals read a live row\'s null lineage or «still being read» mark as unreadable; the ended record with no store is unknown; a recorded null lineage stays null on the card\'s road');
    }
  }
  // the chain's cure (E, the U3c read): an API proposal's approve judges the LIVE lineage while its conversation runs — the real
  // engine's ONE tier judge (apiTierFor), a parent group's grant, the recorded principal of a proposal filed earlier
  {
    const ENGL = require('../src/server/channels-engine.js'), FA = require('../src/channel-api.js');
    const dE = dirOf(`api-live-${++worldN}`); fs.mkdirSync(dE, { recursive: true });
    let liveL = [{ cid: 'k1', name: 'Child', groups: ['tg-c'], inherited: ['tg-p'] }];
    const engL = ENGL.create({ dataDir: dE, log: { log() {}, info() {}, warn() {}, error() {} }, fetch: async () => { throw new Error('no network in this suite'); }, liveSessions: () => liveL });
    const wL = await engL.setApiGrants('lark-y', [FA.apiGrant({ principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, cred: 'lark-y', tier: 'write-ask', at: 1 })], { by: 'user' });
    const recorded = { kind: 'agent', id: 'k1', name: 'Child', groups: ['tg-c'], inheritedGroups: ['tg-p'] };   // as the proposal recorded it at filing
    const tFiled = engL.apiTierFor(recorded, 'lark-y').tier;
    liveL = [{ cid: 'k1', name: 'Child', groups: ['tg-c'], inherited: [] }];   // the owner took P away as C's parent
    const tLive = engL.apiTierFor(recorded, 'lark-y').tier;
    liveL = [];   // the conversation ended: the engine of the release (no lineage reader) keeps the recorded lineage
    const tEnded = engL.apiTierFor(recorded, 'lark-y').tier;
    // restack 415 — the train's «still being read» mark (B-43bc: the roster's `groupsUnread`): a RUNNING conversation whose Task Groups
    // are still being read is UNKNOWN to the tier — never «in no group» («All agents except C's own group» would serve C). RED (anchored,
    // its plant proven by anchored()): the engine whose live reader drops the mark serves it
    {
      const MARK = '(s.inherited === null ? null : []), ...(s.groupsUnread === true ? { groupsUnreadable: true } : {}) } : null;';
      const MU5 = mutantCopies('restack-415-live-mark', REPO);
      try {
        const ENGR = MU5.load('src/server/channels-engine.js', anchored(engineSource(REPO), MARK, '(s.inherited === null ? null : []) } : null;', 'live-mark-dropped'), 'live-mark-dropped');   // stale-pins: kept (the mutant restores the reader's line without the mark)
        const tierOf = async (E, tag) => {
          const d = dirOf(`api-unread-${tag}-${++worldN}`); fs.mkdirSync(d, { recursive: true });
          const e = E.create({ dataDir: d, log: { log() {}, info() {}, warn() {}, error() {} }, fetch: async () => { throw new Error('no network in this suite'); }, liveSessions: () => [{ cid: 'k1', name: 'Child', groups: [], inherited: [], groupsUnread: true }] });
          const w = await e.setApiGrants('lark-y', [FA.apiGrant({ principal: { kind: 'everyone', id: '*' }, cred: 'lark-y', tier: 'read', at: 1 })], { by: 'user', except: [{ kind: 'group', id: 'tg-c' }] });
          return { set: w.ok === true, tier: e.apiTierFor(recorded, 'lark-y').tier };
        };
        const uMine = await tierOf(ENGL, 'mine'), uRed = await tierOf(ENGR, 'red');
        console.log(`    judged (a running conversation still being read, «All agents except tg-c»): mine ${J(uMine)} · RED ${J(uRed)}`);
        ok(gateOf(uMine.set) && uMine.tier === 'none', 'restack 415: a RUNNING conversation whose Task Groups are still being read (the roster\'s groupsUnread) gets NO tier from «All agents except its own group» — unknown, never «in no group»', uMine);
        ok(gateOf(uRed.set) && uRed.tier === 'read', 'RED CONTROL: a live reader that drops the mark judges it «in no group» — «All agents except its own group» SERVES it (the harm)', uRed);
      } finally { try { fs.rmSync(MU5.dir, { recursive: true, force: true }); } catch { } }
    }
    ok(gateOf(wL.ok) && tFiled === 'write-ask' && tLive === 'none' && tEnded === 'write-ask', 'cure (E): the API tier of a recorded principal is judged with the LIVE lineage while its conversation runs (a parent removed since ⇒ none); an engine with no lineage reader keeps the recorded one for an ended conversation (the RED control of B-4852 below: the plant is the missing reader)', { wL: wL.ok, tFiled, tLive, tEnded });
    // B-4852: the engine as the hub builds it — WITH the Task Group store's lineage reader: an ENDED conversation's recorded own groups are
    // re-read NOW (a parent removed since no longer counts; one kept still does); a read that throws judges own groups alone
    let lineageNow = (ids) => (ids.includes('tg-c') ? ['tg-p'] : []);
    const dE2 = dirOf(`api-ended-${++worldN}`); fs.mkdirSync(dE2, { recursive: true });
    const engE = ENGL.create({ dataDir: dE2, log: { log() {}, info() {}, warn() {}, error() {} }, fetch: async () => { throw new Error('no network in this suite'); }, liveSessions: () => [], lineageOf: (ids) => lineageNow(ids) });
    const wE = await engE.setApiGrants('lark-y', [FA.apiGrant({ principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, cred: 'lark-y', tier: 'write-ask', at: 1 })], { by: 'user' });
    const eKept = engE.apiTierFor(recorded, 'lark-y').tier;
    lineageNow = () => [];   // the owner took P away as C's parent, after the conversation ended
    const eRemoved = engE.apiTierFor(recorded, 'lark-y').tier;
    lineageNow = () => { throw new Error('the store'); };
    const eThrew = engE.apiTierFor(recorded, 'lark-y').tier;
    const ownGrant = await engE.setApiGrants('lark-y', [FA.apiGrant({ principal: { kind: 'group', id: 'tg-c', name: 'Child' }, cred: 'lark-y', tier: 'read', at: 2 })], { by: 'user' });
    const eOwn = engE.apiTierFor(recorded, 'lark-y').tier;
    const srvE = fs.readFileSync(path.join(REPO, 'server.js'), 'utf-8'), cwE = fs.readFileSync(path.join(REPO, 'src/server/channels-wiring.js'), 'utf-8');
    ok(gateOf(wE.ok) && eKept === 'write-ask' && eRemoved === 'none' && eThrew === 'none' && gateOf(ownGrant.ok) && eOwn === 'read' && gateOf(/userTodos, lineageOf: \(ids\) => tasks\.grantGroupsOf\(ids\)\.inherited, readUserState:/.test(srvE)) && verdictOf(/liveSessions, lineageOf, readMembership, mountClients,/.test(cwE)), 'B-4852: an ENDED conversation\'s API proposal is judged with its recorded own groups\' ancestors read NOW — a kept parent still counts, a removed one no longer does, a lineage read that throws is UNKNOWN — a parent\'s grant undecided (refused by name), the own group\'s grant still serves; server.js hands the ONE reader to the channels engine', { eKept, eRemoved, eThrew, eOwn });
  }
  // the chain's cure (B): `vibespace-channels status` never says «as a member of group P» for a conversation only in a child of P
  {
    const caSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8'), chCli = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf-8');
    ok(gateOf(/const viaParent = r\.principal\.kind === 'group' && \(F\.rowVerdict\(r, ctx\) \|\| \{\}\)\.inherited === true;/.test(caSrc)) && gateOf(/\.\.\.\(viaParent \? \{ inherited: true \} : \{\}\), as: \{ kind: r\.principal\.kind/.test(caSrc)) && verdictOf(/a\.inherited \? ` \(through its parent Task Group \$\{a\.as\.name \|\| a\.as\.id\}\)` : ` \(as a member of group/.test(chCli)), 'channels (the cure (B)): an access row reached through the lineage is marked, and the status line says «through its parent Task Group», never «as a member»');
  }
  // the cure's cure (a should of its read taken): `status` reads THE model's mark — rowVerdict is rowNames' verdict itself
  {
    const CF5 = require('../src/channel-filter.js');
    const kidCtx = { kind: 'agent', id: 'k1', groups: ['tg-c'], inheritedGroups: ['tg-p'] };
    const rv5 = typeof CF5.rowVerdict === 'function' ? CF5.rowVerdict : () => undefined;   // a tree without it: red BY NAME below, never a throw
    const vPar = rv5({ principal: { kind: 'group', id: 'tg-p', name: 'Parent' } }, kidCtx), vOwn = rv5({ principal: { kind: 'group', id: 'tg-c', name: 'Child' } }, kidCtx);
    const vOnly = rv5({ principal: { kind: 'group', id: 'tg-p', name: 'Parent', only: true } }, kidCtx);
    ok(!!vPar && gateOf(vPar.ok) && vPar.inherited === true && !!vOwn && gateOf(vOwn.ok) && !vOwn.inherited && !!vOnly && !vOnly.ok && CF5.rowNames({ principal: { kind: 'group', id: 'tg-p' } }, kidCtx) === true && rv5({ principal: { kind: 'group', id: 'tg-p' } }, { kind: 'user', id: 'u' }) === null, 'channels status (the cure\'s cure): rowVerdict — rowNames\' verdict itself — marks a parent\'s row reached through the lineage `inherited`, never an own group\'s; «仅本组» holds the child out; rowNames reads the same verdict', { vPar, vOwn: vOwn && vOwn.ok, vOnly: vOnly && vOnly.code });
  }
  // the chain's cure (C, U5c is part of the row): the «仅本组» switch on the exit and window dialogs, each write carrying it to the ONE writer
  {
    const EXR = require('../src/exit-reach.js'), WRR = require('../src/window-reach.js');
    // exit: the dialog's group row says only:true / only:false; the write path keeps it to the stored row; the list's stamp sees a flip
    const wp = [EXR.whoPrincipal({ kind: 'group', id: 'tg-p', only: true }), EXR.whoPrincipal({ kind: 'group', id: 'tg-p', only: false }), EXR.whoPrincipal({ kind: 'group', id: 'tg-p' }), EXR.whoPrincipal({ kind: 'group', id: 'tg-p', only: 'yes' })];
    const pv = EXR.patchVerdict(null, { use: { mode: 'only', who: [{ kind: 'group', id: 'tg-p', only: true }] }, run: { mode: 'nobody' } });
    const acc1 = pv.ok ? pv.access : null;
    const rows1 = acc1 && acc1.use ? EXR.exitRows(acc1, 'h1') : [];
    const stampOn = acc1 && acc1.use ? EXR.exitStamp(acc1) : '', stampOff = acc1 && acc1.use ? EXR.exitStamp({ ...acc1, use: { ...acc1.use, who: acc1.use.who.map((w) => ({ kind: w.kind, id: w.id })) } }) : '';
    ok(wp[0].only === true && wp[1].only === false && !('only' in wp[2]) && !('only' in wp[3]) && gateOf(pv.ok) && gateOf(rows1.length) && rows1[0].to[0].only === true && stampOn !== stampOff, 'exit (the cure (C)): the dialog\'s «仅本组» (true / switched off false) rides whoPrincipal → the stored row; the list\'s stamp sees a flip', { wp, pv: pv.ok, to: rows1[0] && rows1[0].to, same: stampOn === stampOff });
    // window: ONE verb switches the shared group's entry; on narrows, off widens; not a group / not shared refuses by name
    const rec0 = WRR.recordOfRows('w1', 'reach', [{ door: 'window', resource: 'w1', to: [P], except: [] }]);
    const on = WRR.setOnly(rec0, { kind: 'group', id: 'tg-p' }, true), off = WRR.setOnly(on.record, { kind: 'group', id: 'tg-p' }, false);
    const kidW = { sessionKeys: ['claude:k1'], conversationKeys: ['k1'], groupIds: ['tg-c'], inheritedGroupIds: ['tg-p'] };
    ok(gateOf(on.ok) && gateOf(on.changed) && WRR.reachFor(on.record, kidW).level === 'hidden' && gateOf(off.ok) && gateOf(off.changed) && WRR.reachFor(off.record, kidW).level === 'exposed' && !WRR.setOnly(rec0, { kind: 'group', id: 'tg-z' }, true).ok && !WRR.setOnly(rec0, { kind: 'everyone', id: '*' }, true).ok && JSON.stringify(WRR.pickerModel({ record: on.record }).onlyKeys) === '["group:tg-p"]', 'window (the cure (C)): setOnly on narrows the shared group to itself (the child is hidden), off includes its child groups again; a group not shared / not a group refuses; the picker model answers the switch\'s stored state');
    const exD = fs.readFileSync(path.join(REPO, 'src/lib/exit-access-dialog.js'), 'utf-8'), wsD = fs.readFileSync(path.join(REPO, 'src/lib/window-share.js'), 'utf-8'), wte = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf-8'), dar = fs.readFileSync(path.join(REPO, 'src/routes/desktop-apps.js'), 'utf-8');
    ok(gateOf(/only: \{ keys: p\.only \} \}\);/.test(exD)) && gateOf(/only: \(pick\.only \|\| \[\]\)\.slice\(\) \}, p = was \? seenAgain\(/.test(exD)) && gateOf(/sw\.includes\(k\) \? \{ only: true \} : s\.onlyWas\.includes\(k\) \? \{ only: false \} : \{\}\)/.test(exD)) && gateOf(/return w && w\.kind === 'group' \? \{ kind: 'group', id: w\.id \} : w;/.test(exD))
      && gateOf(/only: onOnly \? \{ keys: \(model\.onlyKeys \|\| \[\]\)\.slice\(\) \} : null,/.test(wsD)) && gateOf(/fetchJson\(`\$\{base\}\/only`, \{ method: 'PUT'/.test(wsD))
      && gateOf(/const to = widenGroup \? row\.to\.map\(\(e\) => \(e\.kind === 'group' && e\.id === widenGroup \? \{ \.\.\.e, only: false \} : e\)\) : row\.to;/.test(wte)) && gateOf(/putReach\(rec\.id, s\.record, 'user', \[\], on === true \? null : p\.id\);/.test(wte))
      && verdictOf(/router\.put\('\/api\/desktop\/apps\/:id\/reach\/only'/.test(dar)), 'the exit and window dialogs offer the switch and carry it: exit\'s Save (only:true / only:false, never on an exception), window\'s ONE verb (off said explicitly to the writer)');
  }
  // the chain's cure (C): the «仅本组» switch on the vault-use and channel dialogs, each write carrying it to the ONE writer
  {
    const VU3 = require('../src/vault-use-grant.js'), ACL3 = require('../src/channel-acl.js'), CF3 = require('../src/channel-filter.js');
    const sm = [VU3.scopedMember({ kind: 'group', id: 'tg-p', only: true, scopes: [] }), VU3.scopedMember({ kind: 'group', id: 'tg-p', only: false, scopes: [] }), VU3.scopedMember({ kind: 'group', id: 'tg-p', scopes: [] })];
    const vRow0 = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf-8');
    const flipPin = (vRow0.match(/sigOf\((?:scopesOfM\(m\)|Array\.isArray\(m\.scopes\) \? m\.scopes : \[\])\) \+ \(m\.only === true \? '#only' : ''\)/g) || []).length;
    ok(sm[0].only === true && sm[1].only === false && !('only' in sm[2]) && flipPin === 2, 'vault-use (the cure (C)): a rebuilt member keeps the «仅本组» it says (a silent one would be refused only_unnamed); rowChanged counts a flag-only change as a change', { sm, flipPin });
    const vg = [ACL3.validateGrant({ principal: { kind: 'group', id: 'tg-p', only: true }, scope: { kind: 'conversation', id: 'a1/c1' }, level: 'visible', origin: 'user' }), ACL3.validateGrant({ principal: { kind: 'group', id: 'tg-p', only: false }, scope: { kind: 'conversation', id: 'a1/c1' }, level: 'visible', origin: 'user' }), ACL3.validateGrant({ principal: { kind: 'agent', id: 'k1', only: true }, scope: { kind: 'conversation', id: 'a1/c1' }, level: 'visible', origin: 'user' })];
    const fc = [GM.fromChannelPrincipal({ kind: 'group', id: 'tg-p', only: true }), GM.fromChannelPrincipal({ kind: 'group', id: 'tg-p', only: false }), GM.fromChannelPrincipal({ kind: 'group', id: 'tg-p' })];
    ok(gateOf(vg[0].ok) && vg[0].grant.principal.only === true && vg[1].grant.principal.only === false && !('only' in vg[2].grant.principal) && fc[0].only === true && fc[1].only === false && !('only' in fc[2]) && typeof CF3.validateWatchers === 'function', 'channels (the cure (C)): validateGrant and the channel spelling keep a group\'s «仅本组» (true, or false = switched off — the ONE writer widens only then); never on an agent');
    const vRow = fs.readFileSync(path.join(REPO, 'src/lib/vault-use-row.js'), 'utf-8'), reE = fs.readFileSync(path.join(REPO, 'src/lib/channel-reach-editor.js'), 'utf-8'), apD = fs.readFileSync(path.join(REPO, 'src/lib/channel-api-dialog.js'), 'utf-8'), feE = fs.readFileSync(path.join(REPO, 'src/lib/channel-filter-editor.js'), 'utf-8'), caS = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8'), cfS = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
    ok(gateOf(/only: \{ keys: \(stored\.only \|\| \[\]\)\.slice\(\) \}/.test(vRow)) && gateOf(/\{ held: exNow, only: typeof picker\.onlyKeys === 'function' \? picker\.onlyKeys\(\) : null, onlyWas \}/.test(vRow)) && gateOf(/onlyWas = \(stored\.only \|\| \[\]\)\.slice\(\)/.test(vRow)) && gateOf(/\{ name: 'only', read: \(\) => \(picker && typeof picker\.onlyKeys === 'function' \? picker\.onlyKeys\(\) \|\| \[\] : \[\]\)/.test(vRow))
      && gateOf(/api\(`\$\{base\}\/reach`, \{ principal: \{ \.\.\.g\.principal, only: !on \}, level: own\.level \}\)/.test(reE))
      && gateOf(/only: stands\.filter\(\(r\) => r\.onlyWas\)\.map\(\(r\) => r\.key\), exPick \};/.test(apD)) && gateOf(/only: \{ keys: p\.only \}/.test(apD)) && gateOf(/principal: onlyWire\(r\)/.test(apD))
      && gateOf(/only: \{ keys: seen \? seen\.only : \[\.\.\.onlyWas\] \}/.test(feE)) && gateOf(/only: \{ keys: whoOnlyWas \? \[key\] : \[\] \}/.test(feE)) && gateOf(/principal: \{ kind: p\.kind, id: p\.id, name: p\.name, \.\.\.wOnly \}/.test(feE))
      && (caS.match(/\.\.\.\((?:row|w)\.principal\.only === true \? \{ only: true \} : \{\}\)/g) || []).length === 2
      && verdictOf(/\.\.\.\(p\.kind === 'group' && typeof p\.only === 'boolean' \? \{ only: p\.only \} : \{\}\)/.test(cfS)), 'the vault-use and channel dialogs offer the switch and carry it (the reach row, the access list, the watcher, the raw-API tiers; B-f212 r513: the vault-use dialog\'s «仅本组» is a row of its field table, its onlyWas the stored row as last landed); the views carry the stored flag back');
  }
  // the chain's cure (C): «仅本组» on the automation key's «Grant … to» dialog — an added grant carries it, a kept one flips by ONE verb
  {
    const aeC = fs.readFileSync(path.join(REPO, 'src/server/automation-engine.js'), 'utf-8'), arC = fs.readFileSync(path.join(REPO, 'src/routes/automation.js'), 'utf-8'), vaC = fs.readFileSync(path.join(REPO, 'src/lib/vault-automation.js'), 'utf-8'), vwC = fs.readFileSync(path.join(REPO, 'src/lib/value-words.js'), 'utf-8');
    ok(gateOf(/const use = use1 && \/\^group:\/\.test\(s\) && Array\.isArray\(only\) && only\.map\(String\)\.includes\(s\)/.test(aeC)) && gateOf(/function setOnly\(grantId, on, \{ by = 'user', base = null \} = \{\}\) \{/.test(aeC)) && gateOf(/const to = n\.row\.to\.map\(\(e\) => \(e\.kind === 'group' \? \{ \.\.\.e, only: on === true \} : e\)\);/.test(aeC)) && gateOf(/\.\.\.\(onlyOf\(g\.use\) \? \{ only: true \} : \{\}\)/.test(aeC))
      && gateOf(/app\.post\('\/api\/automation\/grants\/:grantId\/only', person\(\(req\) => engine\.setOnly\(/.test(arC)) && gateOf(/\.\.\.\(Array\.isArray\(body\(req\)\.only\) \? \{ only: body\(req\)\.only \} : \{\}\)/.test(arC))
      && gateOf(/only: \{ keys: always\.filter\(\(g\) => g\.only === true/.test(vaC)) && gateOf(/`\/api\/automation\/grants\/\$\{encodeURIComponent\(g\.id\)\}\/only`/.test(vaC)) && verdictOf(/'key\.only': i18nKey\('changed «this group only»'\)/.test(vwC)), 'automation (the cure (C)): the key dialog offers the switch; an added grant carries it, a kept grant flips by ONE verb (off said explicitly to the writer); the listing carries the stored flag; the audit line has its words');
  }
  // B-fbd6 ITEM 3 (主开发 r4365): THE WAKE RE-PICKS AS THE SAVE DOES — a watcher stored through a group (here the parent tg-p) whose
  // row now leaves it out (its «除了» names the child group), while ANOTHER row (the child group's own) admits it: the save admits
  // it (viaJudge over every group row), so the wake does too; with no other row it stays stopped. RED: the wake that judges the
  // stored group's row alone (the release: stopped in silence, the row listed and inert)
  {
    const CF3 = require('../src/channel-filter.js');
    const members3 = [{ cid: 'k1', groups: ['tg-y'], inherited: ['tg-p'] }];
    const stored3 = { principal: { kind: 'agent', id: 'k1' }, via: 'tg-p' };
    const pRow3 = { row: { principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, authority: 'draft', except: [{ kind: 'group', id: 'tg-y', name: 'Kid' }] }, source: 'grant' };
    const yRow3 = { row: { principal: { kind: 'group', id: 'tg-y', name: 'Kid' }, authority: 'draft' }, source: 'conversation' };
    const w3 = { principal: { kind: 'agent', id: 'k1' }, notify: 'wake', mode: 'all', dailyWakeCap: 50 };
    const save3 = CF3.validateWatchers([w3], [yRow3.row], { inherited: [{ principal: pRow3.row.principal, authority: 'draft', via: 'grant', except: pRow3.row.except }], members: members3 });   // line 999 (b): the parent row ABOVE, with its own «除了» (the product's grant row), the child group's row this grain's
    const judge3 = (CFm) => ({ both: CFm.memberStill(stored3, members3, { rows: [pRow3, yRow3] }), pOnly: CFm.memberStill(stored3, members3, { rows: [pRow3] }), gone: CFm.memberStill(stored3, [{ cid: 'k1', groups: [], inherited: [] }], { rows: [pRow3, yRow3] }) });
    const r3 = judge3(CF3);
    ok(save3.ok === true && save3.watchers[0].via === 'tg-y' && r3.both === true && r3.pOnly === false && r3.gone === false, `B-fbd6 item 3: stored through the parent whose row now leaves its child out, another row (the child's own) admitting it — the save admits it (via ${save3.ok ? save3.watchers[0].via : save3.code}) and so does the wake (${r3.both}); with no other row it stays stopped (${r3.pOnly}); out of every group, stopped (${r3.gone})`, { save: save3.ok ? save3.watchers[0] : save3, r3 });
    const SRC3 = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
    const REPICK3 = "    const v = viaJudge(new Set(viaRowOf(repickRows).map((p) => `group:${p.id}`)), s, row.principal.id, repickRows, except);\n    return !!(v && v.ok && v.entry && v.entry.kind === 'group');\n";
    const M3 = mutantCopies('fbd6-repick', REPO);
    const red3 = judge3(M3.load('src/channel-filter.js', anchored(SRC3, REPICK3, '    return false;\n', 'the wake that judges the stored group alone'), 'fbd6-stored-only'));
    ok(red3.both === false && red3.pOnly === false, `B-fbd6 item 3 RED CONTROL: the wake that judges the stored group's row alone — the member another row admits is stopped (${red3.both}) — the leg above would go red`, red3);
  }
  // B-fbd6 LINE 999's MUST (主开发 r4431): THE RE-PICK JUDGES OVER THE ROWS ITS OWN SAVE READS. An ACCOUNT-grain via watcher (saved
  // through the parent tg-p, its session in the child tg-y), the account's tg-p row now excepting the child, ONE conversation's own
  // tg-y row admitting it: the wake hands the re-pick the account's rows and the account-scope grants only (F.repickRowsOf) — NOT
  // woken, as saving it at the account now refuses. A rule's item reads that rule's rows, the account's and the account-scope grants;
  // a conversation's every row. RED: a re-pick over the whole conversation's rows (it wakes the session)
  {
    const CFm = require('../src/channel-filter.js');
    const mem = [{ cid: 'k1', groups: ['tg-y'], inherited: ['tg-p'] }];
    const stored = { principal: { kind: 'agent', id: 'k1' }, via: 'tg-p' };
    const KID = [{ kind: 'group', id: 'tg-y', name: 'Kid' }];
    const acctP = { row: { principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, authority: 'draft', except: KID }, source: 'account', patternId: null, why: [] };
    const convY = { row: { principal: { kind: 'group', id: 'tg-y', name: 'Kid' }, authority: 'draft' }, source: 'conversation', patternId: null, why: [] };
    const ruleR1 = { row: { principal: { kind: 'group', id: 'tg-q', name: 'Q' }, authority: 'draft' }, source: 'pattern', patternId: 'r1', why: [] };
    const ruleR2 = { row: { principal: { kind: 'group', id: 'tg-z', name: 'Z' }, authority: 'draft' }, source: 'pattern', patternId: 'r2', why: [] };
    const gAcct = { principal: { kind: 'group', id: 'tg-a', name: 'A' }, via: 'account', except: [] }, gConv = { principal: { kind: 'group', id: 'tg-c', name: 'C' }, via: 'grant', except: [] };
    const access = [convY, ruleR1, ruleR2, acctP], grants = [gAcct, gConv];
    const wM = { principal: { kind: 'agent', id: 'k1' }, notify: 'wake', mode: 'all', dailyWakeCap: 50 };
    const judgeM = (CFx) => {
      const acctRows = CFx.repickRowsOf({ watcher: stored, source: 'account', patternId: null }, access, grants);
      const ruleRows = CFx.repickRowsOf({ watcher: stored, source: 'pattern', patternId: 'r1' }, access, grants);
      const convRows = CFx.repickRowsOf({ watcher: stored, source: 'conversation', patternId: null }, access, grants);
      return { acctRows, ruleRows, convRows, woken: CFx.memberStill(stored, mem, { rows: [...access, ...grants], repickRows: acctRows }) };
    };
    const rM = judgeM(CFm);
    const saveAcct = CFm.validateWatchers([wM], [acctP.row], { members: mem, except: KID });   // the account save now: its row, the grain's «除了» on it (accessOf's)
    ok(rM.acctRows.length === 2 && gateOf(rM.acctRows.includes(acctP)) && gateOf(rM.acctRows.includes(gAcct)) && rM.ruleRows.length === 3 && gateOf(rM.ruleRows.includes(ruleR1)) && !rM.ruleRows.includes(ruleR2) && rM.convRows.length === 6 && rM.woken === false && saveAcct.ok === false,
      `B-fbd6 line 999's MUST: an ACCOUNT watcher's re-pick reads the account's rows and the account-scope grants (${rM.acctRows.length}), a rule's that rule's rows too (${rM.ruleRows.length}), a conversation's every row (${rM.convRows.length}); the account watcher whose account row now excepts the child is NOT woken through one conversation's own row (${rM.woken}) — as its save at the account refuses (${saveAcct.ok ? 'ok' : saveAcct.code})`, { rM: { woken: rM.woken, acct: rM.acctRows.length, rule: rM.ruleRows.length, conv: rM.convRows.length }, saveAcct: saveAcct.ok ? 'ok' : saveAcct.code });
    const SRCM = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
    const ALLROWS = "  if (!item || !item.source || item.source === 'conversation') return [...acc, ...gr];\n";
    const MM = mutantCopies('fbd6-repick-grain', REPO);
    const redM = judgeM(MM.load('src/channel-filter.js', anchored(SRCM, ALLROWS, '  return [...acc, ...gr];\n', 'a re-pick over the whole conversation\'s rows'), 'fbd6-repick-all-rows'));
    ok(redM.woken === true, `B-fbd6 line 999's MUST RED CONTROL: a re-pick over the whole conversation's rows — the account watcher is WOKEN through the conversation's own tg-y row (${redM.woken}) — the leg above would go red`, { woken: redM.woken });
    // (a) ONE TABLE THROUGH THE NEW BRANCH (the stored group tg-x no longer has the session; the re-pick decides): what held only by
    // reading — a member named in the grain's «除了» while another group row of that grain would admit it; a «only this group» row
    // reached only through the re-pick (a child group's member); a member whose groups cannot be read. Each NOT woken, its twin woken
    const viaX = { principal: { kind: 'agent', id: 'k1' }, via: 'tg-x' };
    const xRow = { row: { principal: { kind: 'group', id: 'tg-x', name: 'X' }, authority: 'draft' }, source: 'conversation' };
    const gRow = (id, extra = {}) => ({ row: { principal: { kind: 'group', id, name: id, ...(extra.only ? { only: true } : {}) }, authority: 'draft', ...(extra.except ? { except: extra.except } : {}) }, source: 'conversation' });
    const memOk = [{ cid: 'k1', groups: ['tg-y'], inherited: ['tg-p'] }], memUnread = [{ cid: 'k1', groups: ['tg-y'], inherited: null }];
    const tableA = [
      ['the grain\'s «除了» names the member, another group row would admit it', CFm.memberStill(viaX, memOk, { rows: [xRow, gRow('tg-y', { except: [{ kind: 'agent', id: 'k1' }] })] }), CFm.memberStill(viaX, memOk, { rows: [xRow, gRow('tg-y')] })],
      ['a «only this group» row reached only through the re-pick (a child group\'s member)', CFm.memberStill(viaX, memOk, { rows: [xRow, gRow('tg-p', { only: true })] }), CFm.memberStill(viaX, memOk, { rows: [xRow, gRow('tg-p')] })],
      ['the member\'s groups cannot be read while the stored row refuses', CFm.memberStill(viaX, memUnread, { rows: [xRow, gRow('tg-p')] }), CFm.memberStill(viaX, memOk, { rows: [xRow, gRow('tg-p')] })],
    ];
    ok(verdictOf(tableA.every(([, no, twin]) => no === false && twin === true)), `B-fbd6 line 999 (a): through the re-pick — ${tableA.map(([w, no, twin]) => `${w}: ${no ? 'WOKEN' : 'not woken'} (its twin ${twin ? 'woken' : 'NOT woken'})`).join('; ')}`, tableA);
  }
  // the chain's cure (D, the U3c read): a CHILD of an access-holding parent reads there — so it may be a watcher there (at the save
  // and at every wake); a parent's «仅本组» access refuses it and says THAT
  {
    const CFD = require('../src/channel-filter.js');
    const accP = [{ principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, authority: 'draft' }], accPO = [{ principal: { kind: 'group', id: 'tg-p', name: 'Parent', only: true }, authority: 'draft' }];
    const membersD = [{ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }, { cid: 'k2', groups: ['tg-z'], inherited: [] }];
    const wD = (id) => ({ principal: { kind: 'agent', id }, notify: 'wake', mode: 'all', dailyWakeCap: 50 });
    const okKid = CFD.validateWatchers([wD('k1')], accP, { members: membersD }), noOnly = CFD.validateWatchers([wD('k1')], accPO, { members: membersD }), noStranger = CFD.validateWatchers([wD('k2')], accP, { members: membersD });
    ok(gateOf(okKid.ok) && okKid.watchers[0].via === 'tg-p' && !noOnly.ok && noOnly.code === 'watcher-needs-access' && gateOf(/as "this group only"/.test(noOnly.error)) && gateOf(/"Parent"/.test(noOnly.error)) && !noStranger.ok && !/parent/i.test(noStranger.error), 'channels (the cure (D)): a child of the access-holding parent is a watcher «via» the parent; a «仅本组» access refuses it and SAYS so (the parent named); a stranger is refused as before', [okKid.ok && okKid.watchers[0].via, noOnly.error, noStranger.error]);
    const viaRow = { principal: { kind: 'agent', id: 'k1' }, via: 'tg-p' };
    ok(CFD.memberStill(viaRow, membersD, { rows: accP }) === true && CFD.memberStill(viaRow, membersD, { rows: accPO }) === false && CFD.memberStill(viaRow, [{ cid: 'k1', groups: ['tg-c'], inherited: [] }], { rows: accP }) === false, 'channels (the cure (D)): the wake re-judges the via watcher with the access rows and the lineage — a parent switched to «仅本组», or a lineage gone, stops it');
    // after the cure's read: the WAKE hands effectiveGrants' wrapped rows ({row, source}); the grain's «除了» on the parent leaves the
    // child out at the save (rule ③), said so; a group known only as a KEY (a hand-written reach grant) stays a via group beside rows
    const wrapped = accP.map((row) => ({ row, source: 'conversation', patternId: null, why: [] }));
    const exP = CFD.validateWatchers([wD('k1')], accP, { members: membersD, except: [{ kind: 'group', id: 'tg-p' }] });
    const keyOnly = CFD.validateWatchers([wD('k3')], accP, { inherited: ['group:tg-q'], members: [...membersD, { cid: 'k3', groups: ['tg-q'], inherited: [] }] });
    ok(CFD.memberStill(viaRow, membersD, { rows: wrapped }) === true && !exP.ok && gateOf(/left out through its parent Task Group "Parent"/.test(exP.error)) && gateOf(keyOnly.ok) && keyOnly.watchers[0].via === 'tg-q', 'channels (the cure (D), its read): the wake\'s wrapped rows are read through; a parent left out of the access list leaves the child out (said so); a key-only group stays a via group beside the rows', [exP.error, keyOnly.ok && keyOnly.watchers[0].via]);
    const caD = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8');
    ok(gateOf(/F\.memberStill\(it\.watcher, members, \{ rows: viaRows, repickRows: F\.repickRowsOf\(it, e0\.access, grantRows\) \}\)/.test(caD)) && verdictOf(/const grantRows = hasVia \? visibleRowsOf\(grants\) : null;\n    const viaRows = hasVia \? \[\.\.\.e0\.access, \.\.\.grantRows\] : null;/.test(caD)), 'channels (the cure (D)): the wake hands the grain\'s access rows to the re-judge (B-1e96: and the grant rows after them)');
    // CONTROL: the release's via judge (own groups only, from key strings) refuses the child — the leg above would be red
    const MD = mutantCopies('cure-d-via', REPO);
    try {
      const fsrc = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
      const CUTD = '    const via = asked ? memberVia(keys, v.watcher.principal.id, members, { rows: accessRows, except }) || (old && !all.ok && str(old.via)) || null : null;';
      ok(fsrc.split(CUTD).length === 2, 'CONTROL setup: the via line hands the access rows, exactly once');
      const CFx = MD.load('src/channel-filter.js', anchored(fsrc, CUTD, '    const via = asked ? memberVia(keys, v.watcher.principal.id, members) || (old && !all.ok && str(old.via)) || null : null;', 'via-own-only'), 'via-own-only');   // stale-pins: kept (the mutant restores the release's own-only via line)
      const cx = CFx.validateWatchers([wD('k1')], accP, { members: membersD });
      ok(!cx.ok && cx.code === 'watcher-needs-access', 'CONTROL: a via judge without the access rows (own groups only) refuses the child — the leg above would be red', cx);
    } finally { try { fs.rmSync(MD.dir, { recursive: true, force: true }); } catch { } }
  }
  // the cure's own read: a group leaving the pick forgets its switch; only a still-picked group fires the window switch; the switch
  // routes refuse a missing flag (never «off»); the unsaved guards count a press; exit's list words come from an ADMIT only; a
  // parents change names the old and new ancestors
  {
    const R = (f) => fs.readFileSync(path.join(REPO, f), 'utf-8');
    const pp = R('src/lib/principal-picker.js'), ws = R('src/lib/window-share.js'), wte2 = R('src/server/window-targets-engine.js'), ae2 = R('src/server/automation-engine.js'), ex2 = R('src/lib/exit-access-dialog.js'), va2 = R('src/lib/vault-automation.js'), xp2 = R('src/exit-proxy.js'), tg2 = R('src/task-groups.js');
    ok(gateOf(/const keepOnlyPicked = \(\) => \{ for \(const k of \[\.\.\.onlySet\]\) if \(!sel\.includes\(k\)\) onlySet\.delete\(k\); \};/.test(pp)) && (pp.match(/keepOnlyPicked\(\);/g) || []).length === 3
      && gateOf(/stillPicked\.has\(k\) && byKeyO\.get\(k\)\) st\.onOnly\(byKeyO\.get\(k\)\.ref\.row, false\)/.test(ws))
      && gateOf(/if \(typeof on !== 'boolean'\) throw namedError\('bad_principal'/.test(wte2)) && gateOf(/if \(typeof on !== 'boolean'\) return named\('bad_args'/.test(ae2))
      && gateOf(/s\.picker && typeof s\.picker\.onlyKeys === 'function' \? \(s\.picker\.onlyKeys\(\) \|\| \[\]\)\.slice\(\)\.sort\(\) : null\]; \}\)/.test(ex2)) && gateOf(/plan\(v\.fresh, 'subject'\), picker && typeof picker\.onlyKeys === 'function'/.test(va2))
      && gateOf(/\.map\(\(x\) => \(x && x\.ok \? E\.lineageOfVerdict\(x, this\.groupNameOf\) : ''\)\)/.test(xp2))
      && verdictOf(/const ancMoved = parents !== undefined \? \[\.\.\.new Set\(\[\.\.\.ancBefore, \.\.\.this\.ancestorsOf\(\[t\.id\]\)\]\)\] : \[\];/.test(tg2)), 'the cure\'s own read: each of its taken findings is in the tree (the picker, the window switch, the routes, the unsaved guards, the exit list, the change notice)');
    // a parents change names the old and the new ancestor
    const dA = dirOf(`anc-${++worldN}`); fs.mkdirSync(dA, { recursive: true });
    const { TaskGroupManager: TGM } = require('../src/task-groups.js');
    const seenA = []; const sA = new TGM({ dataDir: dA, onChange: (e) => seenA.push(...((e && e.ids) || [])) });
    const PA = sA.create({ title: 'PA' }), QA = sA.create({ title: 'QA' }), CA = sA.create({ title: 'CA', parents: [PA.id] });
    seenA.length = 0; sA.update(CA.id, { parents: [QA.id] });
    ok(gateOf(seenA.includes(CA.id)) && gateOf(seenA.includes(PA.id)) && verdictOf(seenA.includes(QA.id)), 'the change notice of a parents move names the old parent and the new one (their derived descendants moved)', seenA);
  }
  // the cure's cure: (MUST) the Share dialog re-reads «仅本组» from the store at EVERY draw — a second client's change, a press that
  // failed (its redraw from the unchanged view puts the chip back); (1) each access row judged with its OWN «除了» — at the save (a
  // child left out at the ACCOUNT grain is refused at the conversation grain, said so) and at the wake (the via row's own)
  {
    const pp3 = fs.readFileSync(path.join(REPO, 'src/lib/principal-picker.js'), 'utf-8'), ws3 = fs.readFileSync(path.join(REPO, 'src/lib/window-share.js'), 'utf-8');
    const drawPart = ws3.slice(ws3.indexOf('  st.onToggle = onToggle;'), ws3.indexOf('  st.picker.setBusy(busy);'));
    ok(gateOf(/setOnly: \(keys\) => \{ if \(!onlyOffered\) return; const before = new Set\(onlySet\); onlySet\.clear\(\);[^\n]*if \(before\.has\(k\) !== onlySet\.has\(k\)\) chipNodes\.delete\(k\); drawChips\(\); \},/.test(pp3)) && verdictOf(/if \(onOnly && !busy && typeof st\.picker\.setOnly === 'function'\) \{ st\.picker\.setOnly\(model\.onlyKeys \|\| \[\]\); st\.onlyNow = new Set/.test(drawPart)), 'the Share dialog (the cure\'s cure, MUST): every draw — not only the first; the busy one before the call excepted — hands the picker the store\'s «仅本组» (ONE setter), and a chip whose state changed is drawn again (a source pin here; test-held-except-doors ㉖ drives the REAL dialog\'s picker over a fake DOM)');
    const CF4 = require('../src/channel-filter.js');
    const exC = [{ kind: 'group', id: 'tg-c' }];
    const acctRowExC = { principal: { kind: 'group', id: 'tg-p', name: 'Parent' }, authority: 'draft', except: exC };   // the ACCOUNT grain's row, its own «除了»
    const membersE = [{ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }];
    const wE = { principal: { kind: 'agent', id: 'k1' }, notify: 'wake', mode: 'all', dailyWakeCap: 50 };
    const atConv = CF4.validateWatchers([wE], [], { inherited: [acctRowExC], members: membersE });
    const atConvOk = CF4.validateWatchers([wE], [], { inherited: [{ ...acctRowExC, except: [] }], members: membersE });
    const wakeRow = { principal: { kind: 'agent', id: 'k1' }, via: 'tg-p' };
    ok(!atConv.ok && gateOf(/left out through its parent Task Group "Parent"|has no access here/.test(atConv.error)) && gateOf(atConvOk.ok) && atConvOk.watchers[0].via === 'tg-p' && CF4.memberStill(wakeRow, membersE, { rows: [{ row: acctRowExC, source: 'account' }] }) === false && CF4.memberStill(wakeRow, membersE, { rows: [{ row: { ...acctRowExC, except: [] }, source: 'account' }] }) === true, 'channels (the cure\'s cure (1)): a child left out at the ACCOUNT grain is refused at the conversation grain (never a silent row) and is not woken; without that «除了» it is a watcher via the parent and woken', atConv.error);
  }
  // cure 3 (the cure's cure's read, MUST): the via judge keeps ONE row per group in the store's precedence (this grain's, then a
  // rule's, then the account's) — the save judges the row the wake keeps (one per principal, the finest grain's)
  {
    const CF6 = require('../src/channel-filter.js');
    const P6 = { kind: 'group', id: 'tg-p', name: 'Parent' }, X6 = [{ kind: 'group', id: 'tg-c' }];
    const convP6 = { principal: P6, authority: 'draft' }, acctP6 = { principal: P6, authority: 'draft', except: [] };
    const members6 = [{ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }];
    const w6 = { principal: { kind: 'agent', id: 'k1' }, notify: 'wake', mode: 'all', dailyWakeCap: 50 };
    const atSave6 = CF6.validateWatchers([w6], [convP6], { inherited: [acctP6], members: members6, except: X6 });
    ok(!atSave6.ok && verdictOf(/left out through its parent Task Group "Parent"|has no access here/.test(String(atSave6.error || ''))), 'cure 3 (THE MUST): P on the account with no «除了», P on the conversation with X left out — a member of X is refused at the SAVE by name (the conversation\'s row decides, as at the wake); never a notification saved that never fires', atSave6.error || atSave6);
    const atWake6 = CF6.memberStill({ principal: { kind: 'agent', id: 'k1' }, via: 'tg-p' }, members6, { rows: [{ row: { ...convP6, except: X6 }, source: 'conversation' }] });
    ok(atWake6 === false, 'cure 3: …and the wake (the effective grants\' one row per principal — the conversation\'s, with its own «除了») does not wake it: the save and the wake judge the same row');
    const ruleP6 = { principal: P6, authority: 'draft', except: X6 };
    const ruleFirst6 = CF6.validateWatchers([w6], [], { inherited: [ruleP6, acctP6], members: members6, except: [] });
    const acctFirst6 = CF6.validateWatchers([w6], [], { inherited: [acctP6, ruleP6], members: members6, except: [] });
    ok(!ruleFirst6.ok && verdictOf(acctFirst6.ok), 'cure 3: the FIRST row per group decides — the callers list them in the store\'s precedence (a rule\'s row before the account\'s), never a union over grains', { ruleFirst: ruleFirst6.ok, acctFirst: acctFirst6.ok });
    const ca6 = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8');
    ok(gateOf(/return \[\.\.\.pats, \.\.\.acc, \.\.\.grants\];/.test(ca6)) && gateOf(/for \(const pa of rankedPatternsOf\(en\.adapterId\)\) if \(pa && pa\.pattern && pa\.id !== skipRule/.test(ca6)) && gateOf(/const rankedPatternsOf = \(adapterId\) => F\.rankPatterns\(rawPatternsOf\(adapterId\)\);/.test(ca6)) && gateOf(/const ranked = P \? P\.ranked : rankPatterns\(\(Array\.isArray\(patterns\) \? patterns : \[\]\)\.filter\(\(x\) => x && x\.pattern\)\);/.test(fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8'))) && JSON.stringify(CF6.rankPatterns([{ id: 'b', createdAt: 5 }, { id: 'c' }, { id: 'a', createdAt: 5 }, null]).map((x) => x.id)) === JSON.stringify(['c', 'a', 'b']), 'cure 3: the server lists the rows above a conversation in the store\'s precedence — the matching rules before the account, ranked by ONE function (F.rankPatterns: oldest first, a missing time first, then id) that effectiveGrants reads too');
  }
  // cure 3 (b): the editor judges a Notify… save from the SAME rows as the server — its rows above carry each row's own «除了»
  // (the real engine's conversation view), a rule's listed before the account's
  {
    const wb6 = await world();
    const GRP6 = { kind: 'group', id: 'g1', name: 'Ops' };
    const sa6 = await wb6.e.setAccess(wb6.A, { kind: 'account' }, [{ principal: GRP6, authority: 'draft' }], { except: [{ kind: 'conversation', key: 'm1' }] });
    const el6 = ((wb6.e.conversationView(wb6.A, 'ops') || {}).eligibleAbove) || [];
    const g6 = el6.find((r) => r && r.principal && r.principal.kind === 'group' && r.principal.id === 'g1') || null;
    ok(!!sa6 && sa6.ok === true && !!g6 && g6.via === 'account' && gateOf(Array.isArray(g6.except)) && verdictOf(JSON.stringify(g6.except).includes('m1')), 'cure 3 (b): the editor\'s rows above carry the row\'s OWN «除了» (the account\'s Task Group, m1 left out) — the page and the server judge from the same rows', { set: sa6 && sa6.ok, row: g6 });
    const ca7 = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8');
    const ev7 = ca7.slice(ca7.indexOf('  function eligibleAboveView(en) {'), ca7.indexOf('  function grainView('));
    ok(ev7.indexOf("add(r.principal, 'pattern', r.except)") > 0 && ev7.indexOf("add(r.principal, 'pattern', r.except)") < ev7.indexOf("add(r.principal, 'account', r.except)") && verdictOf(/\.\.\.\(p\.kind === 'group' && p\.only === true \? \{ only: true \} : \{\}\) \}, via, \.\.\.\(Array\.isArray\(ex\) \? \{ except: \[\.\.\.ex\] \} : \{\}\)/.test(ev7)), 'cure 3 (b): a rule\'s rows before the account\'s (the first per principal is the one in effect), each with its «除了» and «仅本组»');
    try { wb6.e.stop(); } catch { }
  }
  // cure 3's read (a should taken): the save and the wake on ONE real engine — P holds the account (no «除了») and the conversation
  // (child X left out): a member of X is refused at the save by name; a member of the other child Y is saved via P and WOKEN
  {
    const P8 = { kind: 'group', id: 'tg-p', name: 'Parent' };
    const w8 = await world({ live: [{ cid: 'kx', name: 'KidX', groups: ['tg-x'], inherited: ['tg-p'] }, { cid: 'ky', name: 'KidY', groups: ['tg-y'], inherited: ['tg-p'] }] });
    const a8 = await w8.e.setAccess(w8.A, { kind: 'account' }, [{ principal: P8, authority: 'draft' }]);
    const c8 = await w8.e.setAccess(w8.A, w8.C, [{ principal: P8, authority: 'draft' }], { except: [{ kind: 'group', id: 'tg-x' }] });
    const wOf8 = (cid, name) => ({ principal: { kind: 'agent', id: cid, name }, notify: 'wake', mode: 'all', dailyWakeCap: 50 });
    const sx8 = await w8.e.setWatchers(w8.A, w8.C, [wOf8('kx', 'KidX')]);
    const sy8 = await w8.e.setWatchers(w8.A, w8.C, [wOf8('ky', 'KidY')]);
    await w8.ingest(2);
    ok(!!a8 && a8.ok === true && !!c8 && c8.ok === true && !!sx8 && sx8.ok === false && gateOf(/left out through its parent Task Group "Parent"|has no access here/.test(String(sx8.error || ''))) && !!sy8 && sy8.ok === true && gateOf(w8.ladder.calls.includes('ky')) && !w8.ladder.calls.includes('kx'), 'cure 3 (the save and the wake on ONE real engine): P on the account and on the conversation with X left out — a member of X is refused at the save by name; a member of Y is saved via P and woken', { a8: a8 && a8.ok, c8: c8 && c8.ok, sx8, sy8: sy8 && sy8.ok, calls: w8.ladder.calls });
    try { w8.e.stop(); } catch { }
  }
  // B-1e96: a GRANT row (a hand-written visible grant here; an approved request is a row of the same store; a pre-unify
  // account grant) is judged the same way on the page, at the save and at the wake — ONE shape (channels-access visibleRowsOf):
  // the principal with its «仅本组», the row's OWN «除了», judged with the member's lineage. Over the real engine; every red
  // control an engine copy through the anchored helper (it fails by name when its line moved)
  {
    const CF9 = require('../src/channel-filter.js');
    const P9 = { kind: 'group', id: 'tg-p', name: 'Parent' };
    const KIDY = { cid: 'ky', name: 'KidY', groups: ['tg-y'], inherited: ['tg-p'] }, DIRECT = { cid: 'kd', name: 'Direct', groups: ['tg-p'], inherited: [] };
    const wOf9 = (m) => ({ principal: { kind: 'agent', id: m.cid, name: m.name }, notify: 'wake', mode: 'all', dailyWakeCap: 50 });
    // ONE scene: the rows written, the PAGE's judgement (the conversation view's own rows + rows above, as the editor hands them),
    // the SAVE, two passes (the WAKE) → what each said
    // round wg5m3njdx: `rowExcept` = the GRANT ROW's OWN «除了» written at once, `rowExceptLater` = after the save (the wake's
    // road), `rule` = the save on a new RULE grain (a title rule that matches this chat) instead of the conversation
    const REACH9 = 'conversation:gsx/ops#user';
    const scene = async (eng, { m, grant = P9, access = null, accountUser = null, grain = null, after = null, rowExcept = null, rowExceptLater = null, rule = false }) => {
      let gs9 = null;
      const seed = (accountUser || rowExcept || rowExceptLater) ? (gs) => { gs9 = gs; if (accountUser) gs.set('channel-reach', 'account:gsx#user', { to: [accountUser], except: [] }, 'user'); } : null;
      const withExcept = (ex) => { const [r] = gs9.rowsFor('channel-reach', REACH9); return gs9.set('channel-reach', REACH9, { to: r.to, except: ex }, 'user'); };
      const w = await world({ live: [m], eng, seed });
      const a = access ? await w.e.setAccess(w.A, w.C, access.rows, { except: access.except }) : { ok: true };
      const g0 = grant ? await w.e.setReach(w.A, 'ops', { principal: grant, level: 'visible' }) : { ok: true };
      const g = g0 && g0.ok === true && rowExcept ? withExcept(rowExcept) : g0;
      const v = w.e.conversationView(w.A, 'ops') || {}, own = v.own || {};
      const page = CF9.validateWatchers([wOf9(m)], own.access || [], { inherited: v.eligibleAbove || [], members: [{ cid: m.cid, groups: m.groups, inherited: m.inherited }], except: own.except || [] });
      const save = rule ? await w.e.setGrain(w.A, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [{ principal: { kind: 'group', id: 'tg-z', name: 'Other' }, authority: 'draft' }], watchers: [wOf9(m)] }) : await w.e.setWatchers(w.A, grain || w.C, [wOf9(m)]);   // a new rule names an access row of its own (another group's): the member's admission is the account's grant rows'
      if (after) await after(w);   // a write between the save and the passes (the wake judges what is there THEN)
      const later = rowExceptLater ? withExcept(rowExceptLater) : null;
      await w.ingest(2);
      const out = { refusedWrites: [a, g, later].filter((x) => x && x.ok === false).map((x) => x.code || x.error), wrote: !!a && a.ok === true && !!g && g.ok === true && (!later || later.ok === true), page: page.ok === true ? (page.watchers[0].via || 'own') : 'refused', save: save && save.ok === true ? 'ok' : String((save && save.error) || 'refused'), woke: w.ladder.calls.includes(m.cid) };
      try { w.e.stop(); } catch { }
      return out;
    };
    const ACC_A = { rows: [{ principal: { kind: 'group', id: 'tg-z', name: 'Other' }, authority: 'draft' }], except: [{ kind: 'conversation', key: 'kd' }] };
    const S_LIN = { m: KIDY }, S_OWNEX = { m: DIRECT, access: ACC_A }, S_ONLY = { m: KIDY, grant: { ...P9, only: true } }, S_ACCT = { m: KIDY, grant: null, accountUser: { kind: 'group', id: 'tg-p' }, grain: { kind: 'account' } };
    const S_ONLY_LATER = { m: KIDY, after: (w) => w.e.setReach(w.A, 'ops', { principal: { ...P9, only: true }, level: 'visible' }) };   // saved through the plain grant; the grant then marked «仅本组»
    // round wg5m3njdx 1: the GRANT ROW'S OWN «除了» REFUSES — the member it names (a session of the granted group; a child group
    // under the granted parent) refused on the page, at the save, and at the wake (saved through the plain row, the «除了» written after)
    const EX_DIRECT = [{ kind: 'conversation', key: 'kd', name: 'Direct' }], EX_KID = [{ kind: 'group', id: 'tg-y', name: 'Kid' }];
    const S_EXC_CONV = { m: DIRECT, rowExcept: EX_DIRECT }, S_EXC_KID = { m: KIDY, rowExcept: EX_KID }, S_EXC_LATER = { m: KIDY, rowExceptLater: EX_KID };
    // round wg5m3njdx 2: THE RULE GRAIN — a rule's save reads the account's grants as ROWS (siteInheritedOf's rule branch)
    const S_RULE = { m: KIDY, grant: null, accountUser: { kind: 'group', id: 'tg-p' }, rule: true };
    const lin = await scene(ENG, S_LIN), ownEx = await scene(ENG, S_OWNEX), only = await scene(ENG, S_ONLY), acct = await scene(ENG, S_ACCT), onlyLater = await scene(ENG, S_ONLY_LATER);
    ok(gateOf(lin.wrote) && lin.page === 'tg-p' && lin.save === 'ok' && verdictOf(lin.woke), 'B-1e96: a parent\'s visible grant here — a member of its CHILD group is admitted on the page (via the parent), at the SAVE and at the WAKE: one shape of grant row, judged with the lineage', lin);
    ok(gateOf(ownEx.wrote) && ownEx.page === 'tg-p' && ownEx.save === 'ok' && verdictOf(ownEx.woke), 'B-1e96 (a) (a regression of the chain\'s cure (D), cured before release): a session of the granted group is not refused because THIS chat\'s access row leaves it out of ANOTHER group — a grant row is judged by its own «除了», as the read door judges it', ownEx);
    ok(gateOf(only.wrote) && only.page === 'refused' && gateOf(/has no access here|left out/.test(only.save)) && !only.woke, 'B-1e96 (b): the parent\'s grant marked «仅本组» — its child group\'s member refused on the page and at the save (the flag rides the row)', only);
    ok(gateOf(onlyLater.wrote) && onlyLater.save === 'ok' && !onlyLater.woke, 'B-1e96 (b) at the WAKE: saved through the parent\'s plain grant, the grant then marked «仅本组» — the wake re-judges the row and does not wake the child\'s member', onlyLater);
    ok(gateOf(acct.wrote) && acct.save === 'ok' && verdictOf(acct.woke), 'B-1e96: an ACCOUNT save reads the account\'s grants as rows too — a pre-unify account grant to the parent: its child\'s member saved on the account and woken', acct);
    const exConv = await scene(ENG, S_EXC_CONV), exKid = await scene(ENG, S_EXC_KID), exLater = await scene(ENG, S_EXC_LATER), ruleS = await scene(ENG, S_RULE);
    ok(gateOf(exConv.wrote) && exConv.page === 'refused' && gateOf(/has no access here|left out/.test(exConv.save)) && !exConv.woke, `B-1e96 (round wg5m3njdx 1): the grant row's OWN «除了» names a session of the granted group — refused on the page (${exConv.page}), at the save (${exConv.save.slice(0, 80)}), not woken (${exConv.woke})`, exConv);
    ok(gateOf(exKid.wrote) && exKid.page === 'refused' && gateOf(/has no access here|left out/.test(exKid.save)) && !exKid.woke, `B-1e96 (round wg5m3njdx 1): the grant row's OWN «除了» names a CHILD group under the granted parent — its member refused on the page (${exKid.page}), at the save (${exKid.save.slice(0, 80)}), not woken (${exKid.woke})`, exKid);
    ok(gateOf(exLater.wrote) && exLater.save === 'ok' && !exLater.woke, `B-1e96 (round wg5m3njdx 1) at the WAKE: saved through the parent's plain grant row, the row's own «除了» then naming the child group — the wake re-judges the row and does not wake (save ${exLater.save}, woken ${exLater.woke})`, exLater);
    ok(gateOf(ruleS.wrote) && ruleS.save === 'ok', `B-1e96 (round wg5m3njdx 2): a RULE save reads the account's grants as ROWS — a pre-unify account grant to the parent admits its child's member on a new title rule (save ${ruleS.save}; woken ${ruleS.woke})`, ruleS);
    // B-fbd6 ITEM 6 (主开发 r4365): ONE READ OF THE CONVERSATION's GRANTS A WAKE — the grants store's reads counted over the same
    // pass (the scene's wake of a via watcher, the counter set at its last write): the cured wake reads them fewer times than the
    // release's form (effectiveFor's keys and the via judge's rows each a read); the same member woken by both
    {
      const CGM6 = require('../src/server/channels-grants.js');
      const create6 = CGM6.create;
      let reads6 = 0;
      CGM6.create = (o) => { const cg = create6(o); const f6 = cg.conversationGrants; cg.conversationGrants = (k) => { reads6 += 1; return f6(k); }; return cg; };
      try {
        const count6 = async (eng) => { const r = await scene(eng, { ...S_LIN, after: () => { reads6 = 0; } }); return { woke: r.woke, reads: reads6 }; };
        const cur6 = await count6(ENG);
        const ES6 = engineSource(REPO), M6 = mutantCopies('fbd6-wake-reads', REPO);
        const two6 = anchored(anchored(anchored(ES6, 'const anyExcept = CG.hasAnyExcept() || shareAsked(en, grants);', 'const anyExcept = CG.hasAnyExcept() || shareAsked(en);', 'and what a team hands on is asked anew'), "    const grants = judgedGrantsOf(en, undefined, { pre: facts });   // B-fbd6 item 6 (主开发 r4365): ONE read of the conversation's grants a wake — effectiveFor's keys and the via judge's rows\n    const e0 = effectiveFor(en, grants, facts);\n", '    const e0 = effectiveFor(en, null, facts);\n', 'the wake reads the grants for effectiveFor'), '    const grantRows = hasVia ? visibleRowsOf(grants) : null;', '    const grantRows = hasVia ? visibleRowsOf(judgedGrantsOf(en)) : null;', 'and again for the via rows');   // stale-pins: kept (the red control restores the release's two reads)
        const rel6 = await count6(M6.load('src/server/channels-engine.js', two6, 'fbd6-two-reads'));
        ok(gateOf(cur6.woke) && gateOf(rel6.woke) && cur6.reads > 0 && cur6.reads < rel6.reads, `B-fbd6 item 6: the wake reads the conversation's grants ONCE — over the same pass ${cur6.reads} reads of the grants store against ${rel6.reads} in the release's form (two reads a wake), the member woken by both (${cur6.woke} / ${rel6.woke})`, { cur6, rel6 });
      } finally { CGM6.create = create6; }
    }
    // RED CONTROLS
    const M9 = mutantCopies('b1e96-grant-rows', REPO);
    try {
      const ES9 = engineSource(REPO);
      const copy = (anchor, to, name) => M9.load('src/server/channels-engine.js', anchored(ES9, anchor, to, name), name.replace(/\W+/g, '-'));
      const keys9 = await scene(copy('    const grants = visibleRowsOf(judgedGrantsOf(en, undefined, { skipAccount, skipRule }), skipOwn ?', '    const grants = visibleKeysOf(judgedGrantsOf(en, undefined, { skipAccount, skipRule }), skipOwn ?', 'B-1e96 the save reads the grants as keys'), S_LIN);   // stale-pins: kept (the control restores the release's line)
      ok(keys9.page === 'tg-p' && gateOf(/has no access here|left out/.test(keys9.save)) && !keys9.woke, 'B-1e96 RED CONTROL: the save reading the grants as KEYS (the release: own groups only) — the page says yes, the save refuses by name', keys9);
      const wake9 = await scene(copy('{ rows: viaRows, repickRows: F.repickRowsOf(it, e0.access, grantRows) }', '{ rows: e0.access, repickRows: e0.access }', 'B-1e96 the wake without the grant rows'), S_LIN);   // stale-pins: kept (the control restores the chain's line before this unit)
      ok(wake9.save === 'ok' && !wake9.woke, 'B-1e96 RED CONTROL: the wake re-judging without the grant rows — saved via the parent, never woken (the save and the wake judge the same row)', wake9);
      const ex9 = await scene(copy(", except: Array.isArray(g.except) ? g.except : [] });", ' });', 'B-1e96 a grant row without its own except'), S_OWNEX);
      ok(gateOf(/has no access here|left out/.test(ex9.save)) && !ex9.woke, 'B-1e96 RED CONTROL (a): a grant row without its OWN «除了» falls back to this grain\'s — the session left out of another group is refused (the chain\'s regression)', ex9);
      const onlyWake9 = await scene(copy('    const grantRows = hasVia ? visibleRowsOf(grants) : null;', '    const grantRows = hasVia ? visibleRowsOf(grants).map((r) => ({ ...r, principal: { ...r.principal, only: false } })) : null;', 'B-1e96 the wake drops the only flag'), S_ONLY_LATER);
      ok(onlyWake9.save === 'ok' && verdictOf(onlyWake9.woke), 'B-1e96 RED CONTROL (b) at the wake: the wake\'s grant rows without their «仅本组» — the child\'s member is woken through a grant now for the parent\'s own members only', onlyWake9);
      const only9 = await scene(copy("...(p.kind === 'group' && p.only === true ? { only: true } : {}) }, via: g.scope", '}, via: g.scope', 'B-1e96 a grant row without its only flag'), S_ONLY);
      ok(only9.save === 'ok' && verdictOf(only9.woke), 'B-1e96 RED CONTROL (b): a grant row that drops its «仅本组» — the child\'s member is saved and woken through a parent that reaches its own members only', only9);
      const acct9 = await scene(copy('    if (site.kind === \'account\') return acctRows(true);', "    if (site.kind === 'account') return accountGrantKeys(aid, { skipAccess: true });", 'B-1e96 the account save reads keys'), S_ACCT);   // stale-pins: kept (the control restores the release's line)
      ok(gateOf(/has no access here|left out/.test(acct9.save)) && !acct9.woke, 'B-1e96 RED CONTROL: the account save reading the account\'s grants as KEYS (the release) — the child\'s member refused there', acct9);
      // THE WAKE READS THE ROW'S «除了» TWICE — two guards, each refusing alone: the via judge's grant rows (visibleRowsOf) and,
      // with an «除了» anywhere, the named watcher's read re-judge (wakeAdmitOf: may it still SEE this conversation). The copy
      // takes BOTH out (the rows read without their own «除了», the re-judge skipped); in this scene the save ran BEFORE the
      // «除了» was written, so only the wake differs
      const ESX = anchored(anchored(ES9, ", except: Array.isArray(g.except) ? g.except : [] });", ' });', 'B-1e96 the wake: grant rows without their own except'),
        '    if (anyExcept) e = { ...e, watchers: e.watchers.filter((it) => {', '    if (false) e = { ...e, watchers: e.watchers.filter((it) => {', 'B-1e96 the wake: the named watcher\'s read re-judge skipped');
      const exWake9 = await scene(M9.load('src/server/channels-engine.js', ESX, 'b1e96-wake-without-except'), S_EXC_LATER);
      ok(exWake9.save === 'ok' && verdictOf(exWake9.woke), `B-1e96 RED CONTROL (round wg5m3njdx 1): the WAKE's two reads of the row's «除了» taken out (its grant rows read without it, the named watcher's read re-judge skipped; the save ran before it was written) — the child's member is woken through a row that leaves its group out (woken ${exWake9.woke})`, exWake9);
      const rule9 = await scene(copy('    return [...CG.accessOf(CG.RES.account(aid)), ...acctRows(false)];', '    return [...CG.accessOf(CG.RES.account(aid)), ...accountGrantKeys(aid)];', 'B-1e96 the rule save reads keys'), S_RULE);   // stale-pins: kept (the control restores the release's line)
      ok(rule9.save !== 'ok' && verdictOf(/agent|access|left out/i.test(rule9.save)), `B-1e96 RED CONTROL (round wg5m3njdx 2): the RULE save reading the account's grants as KEYS (the release) — the child's member refused there («${rule9.save.slice(0, 100)}»)`, rule9);
    } finally { try { fs.rmSync(M9.dir, { recursive: true, force: true }); } catch { } }
    // (c) the Notify… editor offers a member only where the SAVE admits it — F.memberVia over the save's keys, rows and «除了»,
    // the facts the server's (own groups + the copy's `ancestors`, the store's own walk), a child labelled under its parent
    const ed = fs.readFileSync(path.join(REPO, 'src/lib/channel-filter-editor.js'), 'utf-8');
    const tgv = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf-8');
    const cfSrc5 = fs.readFileSync(path.join(REPO, 'src/channel-filter.js'), 'utf-8');
    ok(gateOf(/const offered = F\.memberOffer\(\{ access: st\.access, eligibleAbove: st\.eligibleAbove \|\| \[\], except: st\.except \|\| \[\], roster: rosterFromApp\(app, \{ groups: false \}\), ancestorsOf: ancestorsOfGroup, taken: principals\.map\(\(x\) => x\.value\) \}\);/.test(ed))
      && gateOf(/const keys = eligibleKeys\(\{ access: acc, inherited: above \}\);/.test(cfSrc5))
      && gateOf(/const rows = \[\.\.\.acc\.map\(\(row\) => \(\{ row, except: ex \}\)\), \.\.\.above\];/.test(cfSrc5))
      && gateOf(/const via = memberVia\(keys, s\.id, \[\{ cid: s\.id, groups: own, inherited: up \}\], \{ rows, except: ex \}\);/.test(cfSrc5))
      && gateOf(/const members = principals\.filter\(\(p\) => p\.via\)\.map\(\(p\) => \(\{ cid: p\.id, groups: p\.groupIds \|\| \[p\.via\], inherited: p\.inherited \|\| \[\] \}\)\);/.test(ed))
      && verdictOf(/ancestors: this\.ancestorsOf\(\[t\.id\]\)/.test(tgv)), 'B-1e96 (c): the Notify… editor offers a member through F.memberOffer (memberVia over the save\'s keys, rows and «除了»), with the server\'s member facts (the copy\'s `ancestors` — the store\'s own walk, never a second one)');
    // B-fbd6 ITEM 5 (主开发 r4365): THE OFFER EQUALS WHAT THE SAVE ADMITS — F.memberOffer (the editor's one function) against
    // validateWatchers, session by session over a table of grains: a parent's plain row (its child group's member offered «under»
    // it), its «仅本组» row, this grain's «除了» naming the child group, a row above with its own «除了»; every session offered
    // exactly when the save admits it, through the same group, the label's child group named. RED: an offer that reads this
    // grain's rows without their «除了»
    {
      const CF5 = require('../src/channel-filter.js');
      const par5 = { kind: 'group', id: 'tg-p', name: 'Parent' };
      const roster5 = [{ id: 'k1', key: 'agent:k1', name: 'Kid one', groupIds: ['tg-y'] }, { id: 'k2', key: 'agent:k2', name: 'Parent one', groupIds: ['tg-p'] }, { id: 'k3', key: 'agent:k3', name: 'Other', groupIds: ['tg-z'] }];
      const up5 = (id) => (id === 'tg-y' ? ['tg-p'] : []);
      const grains5 = {
        plain: { access: [{ principal: par5, authority: 'draft' }] },
        only: { access: [{ principal: { ...par5, only: true }, authority: 'draft' }] },
        excepted: { access: [{ principal: par5, authority: 'draft' }], except: [{ kind: 'group', id: 'tg-y', name: 'Kid' }] },
        above: { access: [], eligibleAbove: [{ principal: par5, authority: 'draft', via: 'account', except: [{ kind: 'group', id: 'tg-y', name: 'Kid' }] }] },
      };
      const table5 = (CFm) => Object.fromEntries(Object.entries(grains5).map(([name, gr]) => {
        const offer = CFm.memberOffer({ access: gr.access, eligibleAbove: gr.eligibleAbove || [], except: gr.except || [], roster: roster5, ancestorsOf: up5 });
        const rows = roster5.map((s) => {
          const own = s.groupIds, up = [...new Set(own.flatMap(up5))].filter((x) => !own.includes(x));
          const v = CF5.validateWatchers([{ principal: { kind: 'agent', id: s.id }, notify: 'wake', mode: 'all', dailyWakeCap: 50 }], gr.access, { inherited: gr.eligibleAbove || [], members: [{ cid: s.id, groups: own, inherited: up }], except: gr.except || [] });
          const o = offer.find((x) => x.id === s.id) || null;
          return { id: s.id, offered: !!o, via: o ? o.via : null, child: o ? o.child : null, saved: v.ok === true, savedVia: v.ok === true ? v.watchers[0].via || null : null };
        });
        return [name, rows];
      }));
      const t5 = table5(CF5), same5 = (t) => Object.values(t).every((rows) => rows.every((r) => r.offered === r.saved && r.via === r.savedVia));
      const k1 = (t, g) => t[g].find((r) => r.id === 'k1');
      ok(gateOf(same5(t5)) && gateOf(k1(t5, 'plain').offered) && k1(t5, 'plain').child === 'tg-y' && !k1(t5, 'only').offered && !k1(t5, 'excepted').offered && !k1(t5, 'above').offered && t5.plain.find((r) => r.id === 'k3').offered === false,
        `B-fbd6 item 5: the Notify editor's offer equals what the save admits, session by session, over four grains (plain: ${t5.plain.filter((r) => r.offered).map((r) => r.id + '/' + r.via + (r.child ? ' under, in ' + r.child : '')).join(', ')}; only: ${t5.only.filter((r) => r.offered).map((r) => r.id).join(', ') || 'none'}; excepted: ${t5.excepted.filter((r) => r.offered).map((r) => r.id).join(', ') || 'none'}; above: ${t5.above.filter((r) => r.offered).map((r) => r.id).join(', ') || 'none'})`, t5);
      const OFFER5 = '  const rows = [...acc.map((row) => ({ row, except: ex })), ...above];\n';
      const M5 = mutantCopies('fbd6-offer', REPO);
      const r5 = table5(M5.load('src/channel-filter.js', anchored(cfSrc5, OFFER5, '  const rows = [...acc.map((row) => ({ row, except: [] })), ...above];\n', 'an offer without this grain\'s «除了»'), 'fbd6-offer-no-except'));
      ok(!same5(r5) && k1(r5, 'excepted').offered === true, `B-fbd6 item 5 RED CONTROL: an offer that reads this grain's rows without their «除了» — the child group's member offered where the save refuses it (${k1(r5, 'excepted').offered} / saved ${k1(r5, 'excepted').saved}) — the leg above would go red`, r5.excepted);
    }
  }
  // restack 411 (主开发 20:18Z, the meeting ruled (A)): the release's web-login «by what» facts carry the ancestors — a child's
  // conversation and a child group are drawn admitted by the parent's row; a row for «this group only» does not admit them
  {
    const BLw = require('../src/browser-login.js');
    const subjW = { sessions: [{ subject: 'session:k1', groupIds: ['tg-c'], inheritedGroupIds: ['tg-p'] }], groups: [{ subject: 'group:tg-c', inheritedGroupIds: ['tg-p'] }] };
    const rowsW = (entry) => ({ thisAccount: [{ door: BLw.DOOR, resource: 'https://shop.example.test#ada', to: [entry], except: [] }], anyAccount: [], anySite: [] });
    const bw = BLw.byWhatOf({ rows: rowsW({ kind: 'group', id: 'tg-p' }), subjects: BLw.byWhatSubjects(subjW) });
    const bwOnly = BLw.byWhatOf({ rows: rowsW({ kind: 'group', id: 'tg-p', only: true }), subjects: BLw.byWhatSubjects(subjW) });
    ok(J(bw['conversation:k1']) === J(['this-account']) && J(bw['group:tg-c']) === J(['this-account']) && !bwOnly['conversation:k1'] && !bwOnly['group:tg-c'], 'web logins «by what» (restack 411, ruled (A)): a child\'s conversation and a child group are drawn admitted by the parent\'s row; a row for «this group only» admits neither', { bw, bwOnly });
    const mpw = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8');
    ok(gateOf(/\.\.\.\(\(gr\) => \(\{ groupIds: gr\.ids, inheritedGroupIds: Array\.isArray\(gr\.inherited\) \? gr\.inherited : \[\], \.\.\.\(gr\.unreadable \? \{ groupsUnreadable: true \} : \{\}\) \}\)\)\(automationGroupsRead\(s, id\)\)/.test(mpw)) && verdictOf(/groups = all\.filter\(\(t\) => !t\.archived\)\.map\(\(t\) => \(\{ \.\.\.said\(t\), inheritedGroupIds: tasks\.grantGroupsOf\(\[t\.id\]\)\.inherited \}\)\)/.test(mpw)), 'web logins «by what»: the subjects producer hands each session its ancestors and each group its own, from the ONE reader');
    // CONTROL — it proves its plant first: «by what» without the session's ancestors draws the child conversation as NOT admitted
    const MW = mutantCopies('restack-by-what', REPO);
    try {
      const bsrc = fs.readFileSync(path.join(REPO, 'src/browser-login.js'), 'utf-8');
      const CUTW = ', inheritedGroupIds: Array.isArray(s.inheritedGroupIds) ? s.inheritedGroupIds.map(String) : [], ...(s.groupsUnreadable === true';   // restack 415: the train's hold mark follows the ancestors
      const mutW = anchored(bsrc, CUTW, ', ...(s.groupsUnreadable === true', 'by-what-own-groups');
      ok(bsrc.split(CUTW).length === 2 && mutW !== bsrc && !mutW.includes('s.inheritedGroupIds'), 'CONTROL plant: the session facts\' ancestors are cut, exactly once — the plant is where it claims');
      const BLx = MW.load('src/browser-login.js', mutW, 'by-what-own-groups');
      const bx = BLx.byWhatOf({ rows: rowsW({ kind: 'group', id: 'tg-p' }), subjects: BLx.byWhatSubjects(subjW) });
      ok(!bx['conversation:k1'] && J(bx['group:tg-c']) === J(['this-account']), 'CONTROL: «by what» without the session\'s ancestors draws the child conversation as NOT admitted by the parent\'s row — the leg above would be red', bx);
    } finally { try { fs.rmSync(MW.dir, { recursive: true, force: true }); } catch { } }
  }
  // restack 412 — the meeting with block 1's «What it may use»: its facts carry the ancestors (the ONE reader the wiring hands) and every
  // door hears them; a parent's 「除了」 is named for a child at the browser door; RED control (its plant proven first): no reader ⇒ no ancestors
  {
    const MU = require('../src/server/may-use.js');
    const seenF = [];
    const doorStub = { mayUseFor: (f) => { seenF.push(f); return []; } };
    const mkMU = (lineageOf) => MU.create({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', backend: 'claude', cwd: '/tmp/x' }]]), sessionKeyOf: () => 'claude:k1', addressableId: () => 'k1', groupsOf: () => [{ id: 'tg-c', title: 'Child' }], ...(lineageOf ? { lineageOf } : {}), doors: { automation: doorStub, exits: () => doorStub, windows: () => doorStub, vaultUse: doorStub, logins: doorStub } });
    const fr = await mkMU((ids) => (ids.includes('tg-c') ? ['tg-p'] : [])).factsOf('claude:k1', { webuiId: 'w-0001' });
    const ans = fr.ok ? mkMU((ids) => (ids.includes('tg-c') ? ['tg-p'] : [])).answersOf(fr.facts) : null;
    const frThrew = await mkMU(() => { throw new Error('the store'); }).factsOf('claude:k1', { webuiId: 'w-0001' });
    ok(gateOf(fr.ok) && J(fr.facts.inheritedGroupIds) === J(['tg-p']) && J(fr.facts.groupIds) === J(['tg-c']) && !!ans && seenF.length >= 3 && gateOf(seenF.every((f) => J(f.inheritedGroupIds) === J(['tg-p']))) && gateOf(frThrew.ok) && frThrew.facts.groupsUnreadable === true && J(frThrew.facts.inheritedGroupIds) === J([]), 'what it may use (restack 412): the facts carry the ancestors from the ONE reader and every door hears them; a lineage that cannot be read is unreadable, never «no parents»', { inh: fr.facts && fr.facts.inheritedGroupIds, doors: seenF.length });
    const BPx = require('../src/browser-profiles.js');
    const profEx = { id: 'bp-0000e001', label: 'shop', grantUse: BPx.useOfRows([{ door: 'browser-profile', resource: 'bp-0000e001', to: [{ kind: 'everyone' }], except: [{ kind: 'group', id: 'tg-p' }] }]) };
    const exOf = BPx.exceptEntryOf(profEx, { conversationKeys: ['k1'], taskIds: ['tg-c'], inheritedTaskIds: ['tg-p'] }), exNoLine = BPx.exceptEntryOf(profEx, { conversationKeys: ['k1'], taskIds: ['tg-c'] });
    const mpw2 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8'), bk2 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf-8');
    ok(!!exOf && exOf.kind === 'group' && exOf.id === 'tg-p' && exNoLine === null && gateOf(/lineageOf: \(ids\) => \{ const tasks = getTasks \? getTasks\(\) : null; if \(!tasks\) throw new Error\('the Task Group store is not ready'\); return tasks\.grantGroupsOf\(ids\)\.inherited; \}, noAgentOf:/.test(mpw2)) && gateOf(/const v = mayAttachL\(p, \{ browserKey: String\(browserKey \|\| ''\), conversationKeys,/.test(bk2)) && verdictOf(/B\.exceptEntryOf\(p, \{ browserKey, conversationKeys, taskIds, inheritedTaskIds: lineOf\(taskIds\)\.inherited, groupsUnreadable, forkOf: forkOf \|\| forkOfKey\(browserKey\) \}\)/.test(bk2)), 'what it may use: a parent\'s 「除了」 is named for its child with the lineage (and not without it); the wiring hands the ONE reader; the keeper answers through mayAttachL', { exOf, exNoLine });
    // RED CONTROL — the plant first: a may-use with NO lineage reader (the block's own) hands its doors no ancestors
    const frNo = await mkMU(null).factsOf('claude:k1', { webuiId: 'w-0001' });
    ok(gateOf(frNo.ok) && !('inheritedGroupIds' in frNo.facts && frNo.facts.inheritedGroupIds.length), 'CONTROL: may-use without the reader (the plant: no lineageOf) hands no ancestors — the leg above would be red', frNo.facts && frNo.facts.inheritedGroupIds);
  }
  // restack 412 (主开发 03:48Z, the may-use meeting ruled as carried): THROUGH A REAL DOOR — may-use fed to the channels engine's own
  // mayUseFor: a child's conversation is shown the parent's account grant; a «this group only» row is not shown; RED control below
  {
    const P10 = { kind: 'group', id: 'tg-p', name: 'Parent' };
    const w10 = await world({ live: [{ cid: 'k1', name: 'Kid', groups: ['tg-c'], inherited: ['tg-p'] }] });
    const MU10 = require('../src/server/may-use.js');
    const mk10 = (lineageOf) => MU10.create({ activeSessions: new Map([['w-0001', { claudeSessionId: 'k1', backend: 'claude', cwd: '/tmp/x' }]]), sessionKeyOf: () => 'claude:k1', addressableId: () => 'k1', groupsOf: () => [{ id: 'tg-c', title: 'Child' }], ...(lineageOf ? { lineageOf } : {}), doors: { channels: () => w10.e } });
    const stateOf = async (mu) => { const fr = await mu.factsOf('claude:k1', { webuiId: 'w-0001' }); if (!fr.ok) return { fr, st: 'facts-failed' }; const r = mu.answersOf(fr.facts); const a = (r.accounts || []).find((x) => x && x.id === w10.A); return { fr, st: a ? a.state : 'no-row', groups: a ? a.groups : null }; };
    const line10 = (ids) => (ids.includes('tg-c') ? ['tg-p'] : []);
    const g10 = await w10.e.setAccess(w10.A, { kind: 'account' }, [{ principal: P10, authority: 'draft' }]);
    const shown = await stateOf(mk10(line10));
    const o10 = await w10.e.setAccess(w10.A, { kind: 'account' }, [{ principal: { ...P10, only: true }, authority: 'draft' }]);
    const onlyRow = await stateOf(mk10(line10));
    ok(!!g10 && g10.ok === true && shown.st === 'granted' && J(shown.groups) === J(['tg-p']) && !!o10 && o10.ok === true && onlyRow.st === 'none', 'what it may use THROUGH A REAL DOOR (the channels engine): a child\'s conversation is shown the parent\'s account grant; a row for «this group only» is not shown', { shown: shown.st, onlyRow: onlyRow.st });
    // RED CONTROL — the plant first (the lineage dropped at the facts: a may-use with no reader), then the verdict: the child is shown as refused
    await w10.e.setAccess(w10.A, { kind: 'account' }, [{ principal: P10, authority: 'draft' }]);
    const dropped = await stateOf(mk10(null));
    ok(gateOf(dropped.fr.ok) && J(dropped.fr.facts.inheritedGroupIds) === J([]), 'CONTROL plant: the facts carry NO ancestors (the lineage dropped at the facts) — the plant is where it claims', dropped.fr.facts && dropped.fr.facts.inheritedGroupIds);
    ok(dropped.st === 'none', 'CONTROL: with the lineage dropped at the facts the same child is shown as REFUSED by that door — the leg above would be red', dropped.st);
    try { w10.e.stop(); } catch { }
  }
  // the restack's owed cure (主开发 05:22Z): a lineage that cannot be read is UNKNOWN by name, never «no parents» — a site whose reader
  // throws (the roster pass) answers null; the channel facts read null as unreadable, so an «everyone except P» row never admits P's child
  {
    const RP = require('../src/server/roster-pass.js'), CF11 = require('../src/channel-filter.js'), ACL11 = require('../src/channel-acl.js');
    const sess11 = new Map([['w-0001', { claudeSessionId: 'k1', name: 'Kid', cwd: '/tmp/x' }]]);
    const rosterOf = (grantGroupsOf) => RP.sessionRoster({ sessions: () => sess11, tasks: () => ({ groupsForSession: () => [{ id: 'tg-c' }], grantGroupsOf }), addressableId: () => 'k1', statusKey: () => 'claude:k1' }).build();
    const rThrew = rosterOf(() => { throw new Error('the store'); }), rRead = rosterOf(() => ({ ids: ['tg-c'], inherited: ['tg-p'] }));
    const everyoneExceptP = { principal: { kind: 'everyone', id: '*' }, authority: 'draft', except: [{ kind: 'group', id: 'tg-p' }] };
    const ctxOf = (inh) => ({ kind: 'agent', id: 'k1', groups: ['tg-c'], inheritedGroups: inh });
    const unknownNamed = CF11.rowNames(everyoneExceptP, ctxOf(null)), readNamed = CF11.rowNames(everyoneExceptP, ctxOf(['tg-p'])), emptyNamed = CF11.rowNames(everyoneExceptP, ctxOf([]));
    const mpw11 = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf-8'), ar11 = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
    ok(rThrew.length === 1 && rThrew[0].inherited === null && J(rRead[0].inherited) === J(['tg-p']) && unknownNamed === false && readNamed === false
      && (mpw11.match(/if \(!(?:tk|tasks)\) throw new Error\('the Task Group store is not ready'\); return (?:tk|tasks)\.grantGroupsOf\(ids\)\.inherited;/g) || []).length === 5   /* restack 415: + the end proposals' hook */
      && gateOf(/catch \{ inheritedGroups = null; \}/.test(ar11)) && gateOf(/try \{ inherited = tasks \? tasks\.grantGroupsOf\(groups\)\.inherited : null; \} catch \{ inherited = null; \}/.test(mpw11)) && gateOf(/const endedCaller = \(who\) => [^\n]*\.endedGroupsOf\(tasks, who\.now, /.test(ar11)) && gateOf(/const stoppedCallerGroups = \(who\) => \{ const f = endedCaller\(who\); return \{ groups: f\.groups, inheritedGroups: f\.inherited, /.test(ar11)) && typeof ACL11 === 'object',
      'the restack\'s cure: a lineage read that throws is UNKNOWN (the roster answers null; an «everyone except P» row never names P\'s child on it); the three hooks throw without a store (may-use\'s already did); the channel principals answer null', { rThrew: rThrew[0] && rThrew[0].inherited, unknownNamed, readNamed });
    // RED CONTROL — the plant first: the OLD fallback («no parents», []) — the same child IS named by the «everyone except P» row (more access)
    ok(J(ctxOf([]).inheritedGroups) === J([]) && emptyNamed === true, 'CONTROL: with the old «no parents» fallback ([]) the child of P IS named by «everyone except P» — the harm the cure closes (the leg above would be red)', emptyNamed);
  }
  // CONTROL: a planted file through the SAME census — each spelling the read found blind is caught; a carrying line is not
  const planted = [['src/planted.js', [
    "const GM = require('./grant-model.js');",
    'const a = { conversationKeys: keys, groupIds: ctx.groupIds };',
    'const b = { conversationKeys, groupIds, groupsUnreadable };',
    'const c = { conversationKeys: keys, groupIds: g, inheritedGroupIds: [] };',
    'const d = { conversationKeys: keys, groupIds: g };   // inheritedGroupIds rides elsewhere',
    'const e = { conversationKeys: keys, groupIds: g, inheritedGroupIds: inh };',
    'const f = { conversationKeys: keys, groupIds: g, inheritedGroupIds: Array.isArray(x.inheritedGroupIds) ? x.inheritedGroupIds : [] };',
  ].join('\n')]];
  const pc = censusOf(planted).bare;
  ok(J(pc) === J(['src/planted.js:2', 'src/planted.js:3', 'src/planted.js:4', 'src/planted.js:5']), 'CONTROL: the census catches a bare builder, the shorthand, a hard-coded empty lineage and a lineage named only in a comment — and passes the one that carries it', pc);
  // U3b: the browser doors — the PURE verdict, the keeper's ONE helper, the routes' own judgements, the web login
  const prof = { id: 'bp-0000d001', label: 'team', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000d001', to: [P], except: [] }]) };
  const profOnly = { id: 'bp-0000d002', label: 'own', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000d002', to: [PO], except: [] }]) };
  const profX = { id: 'bp-0000d003', label: 'all-but', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000d003', to: [EV], except: [P] }]) };
  const bm = (p, inh) => B.mayAttach(p, { browserKey: 'bk-0000000k', conversationKeys: ['k1'], taskIds: ['tg-c'], inheritedTaskIds: inh }).ok;
  ok(gateOf(bm(prof, ['tg-p'])) && !bm(prof, []) && !bm(profOnly, ['tg-p']) && !bm(profX, ['tg-p']) && verdictOf(bm(profX, [])), 'browser-profile: the parent\'s «Who can use it» admits the child (with the lineage only); «仅本组» does not; «All except the parent» leaves it out');
  // the chain's cure (B): the browser door SAYS what the lineage decided — the agent's «used by» line, the two refusals
  const nmB = (id) => ({ 'tg-p': 'Parent' })[id] || null;
  const bfx = { browserKey: 'bk-0000000k', conversationKeys: ['k1'], taskIds: ['tg-c'], inheritedTaskIds: ['tg-p'], nameOf: nmB };
  const b1 = B.mayAttach(prof, bfx), b2 = B.mayAttach(profOnly, bfx), b3 = B.mayAttach(profX, bfx), bOwn = B.mayAttach(prof, { ...bfx, taskIds: ['tg-p'], inheritedTaskIds: [] });
  ok(gateOf(b1.ok) && b1.through === GM.LINEAGE_WORDS.through('Parent') && !b2.ok && gateOf(b2.error.includes('as "this group only"')) && gateOf(b2.only) && b2.only.id === 'tg-p' && !b3.ok && b3.code === 'excepted' && gateOf(b3.error.includes('left out through its parent Task Group "Parent"')) && gateOf(bOwn.ok) && !bOwn.through && B.agentUseOf(prof, bfx).through === b1.through, 'browser-profile (the cure (B)): the agent\'s line says «through its parent Task Group X»; the not-owner refusal names the «仅本组» entry, the excepted one the parent — nothing for the parent\'s own member', [b1.through, b2.error, b3.error]);
  const keeperSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf-8'), routesSrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf-8');
  ok((keeperSrc.match(/B\.mayAttach\(/g) || []).length === 1 && gateOf(/const mayAttachL = \(p, f\) => \{ const l = lineOf\(f && f\.taskIds\), linked = [^;]*; return viaMay\(p, f, l, linked, B\.mayAttach\(p, \{ \.\.\.f, forkOf: [^\n]*?, inheritedTaskIds: l\.inherited,/.test(keeperSrc)) && (keeperSrc.match(/B\.decideAttach\(/g) || []).length === 1 && verdictOf(/B\.decideAttach\(\{[^\n]*inheritedTaskIds: line\.inherited/.test(keeperSrc)), 'the keeper judges a caller ONLY through mayAttachL (the lineage asked for the ids it judges) — its one decideAttach too');
  ok((routesSrc.match(/inheritedTaskIds = \(ctx\.lineageOf\(taskIds\) \|\| \[\]\)\.map\(String\)/g) || []).length === 1 /* a job's; the live one's by the one builder: */ && gateOf(/\.callerFacts\(s, id, \{\n {4}browserKey: true, [^\n]*lineageOf: typeof ctx\.lineageOf === 'function' \? \(ids\) => ctx\.lineageOf\(ids\) : null,/.test(routesSrc)) && gateOf(/taskIds: c\.groupIds, inheritedTaskIds: c\.inheritedGroupIds,/.test(routesSrc)) && gateOf(/const agentFactsOf = \(f\) => \(\{ browserKey: f\.browserKey, taskIds: f\.taskIds, inheritedTaskIds: f\.inheritedTaskIds \|\| \[\]/.test(routesSrc)) && !/B\.mayAttach\((?!named, agentFactsOf\(f\)\))/.test(routesSrc), 'the routes: a live and a job caller\'s facts carry the lineage; the one direct mayAttach takes agentFactsOf (which carries it)');
  ok(gateOf(/groupLineageOf: \(ids\) => \{ const tasks = getTasks \? getTasks\(\) : null; if \(!tasks\) throw new Error\('the Task Group store is not ready'\); return tasks\.grantGroupsOf\(ids\)\.inherited; \}/.test(wiring)) && verdictOf(/lineageOf: \(ids\) => \{ const tasks = getTasks \? getTasks\(\) : null; if \(!tasks\) throw new Error\('the Task Group store is not ready'\); return tasks\.grantGroupsOf\(ids\)\.inherited; \},   \/\/ lane lg-group-parents U3b: the routes/.test(wiring)), 'the wiring hands the keeper and the routes the ONE reader');
  const BLg = require('../src/browser-login.js');
  const spec = BLg.parseVaultFillSpec('shop.example.test/password');
  const lr = (rows) => (res) => (res === 'https://shop.example.test#*' ? rows : []);
  const fill = (rows, inh) => BLg.fillVerdict({ tabOrigin: 'https://shop.example.test', spec, entries: [{ origin: 'https://shop.example.test', user: 'alice', hasCurrent: true }], grantRows: lr(rows), facts: { conversationKeys: ['k1'], groupIds: ['tg-c'], inheritedGroupIds: inh }, vaultState: 'unlocked' }).ok;
  ok(gateOf(fill([{ door: 'browser-login', resource: 'https://shop.example.test#*', to: [P], except: [] }], ['tg-p'])) && !fill([{ door: 'browser-login', resource: 'https://shop.example.test#*', to: [PO], except: [] }], ['tg-p']), 'browser-login: a parent\'s web-login row fills for the child; «仅本组» does not');
  // U5b: the browser profile door carries «仅本组» from the PATCH to the row and back to the dialog
  const usv = B.useShapeVerdict({ mode: 'only', who: [{ kind: 'task', id: 'T-p1', only: true }, { kind: 'task', id: 'T-p2', only: false }, { kind: 'task', id: 'T-p3' }], except: [{ kind: 'task', id: 'T-p4', only: true }] });
  ok(gateOf(usv.ok) && usv.rows[0].only === true && usv.rows[1].only === false && !('only' in usv.rows[2]) && !('only' in (usv.except[0] || {})), 'U5b: the browser PATCH shape keeps a picked group\'s switch (true / false / unsaid) and never puts it on an exception', usv);
  const wv = B.whoMayUse({ id: 'bp-0000d009', label: 'x', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000d009', to: [PO], except: [] }]) });
  ok(verdictOf(JSON.stringify(wv).includes('"only":true')), 'U5b: the panel\'s reading of a stored «仅本组» group keeps the flag (the dialog draws the switch on from it)', wv);
  const stOf = (to) => B.useStamp({ id: 'bp-0000d00a', label: 'x', grantUse: B.useOfRows([{ door: 'browser-profile', resource: 'bp-0000d00a', to, except: [] }]) });
  ok(stOf([PO]) !== stOf([P]) && stOf([P]) === stOf([{ kind: 'group', id: 'tg-p' }]), 'the U5b read (BLOCKER 2): the list\'s change stamp sees «仅本组» (a flag-only change writes; a row without it keeps its bytes)');
  const trSrc = fs.readFileSync(path.join(REPO, 'src/routes/browser-trace.js'), 'utf-8');
  const wrSrc = fs.readFileSync(path.join(REPO, 'src/who-rows.js'), 'utf-8');   // 主开发 r7703: the dialog's PATCH hands its rows to the ONE resolver
  ok(/rows\.push\(\{ kind: 'task', id: r\.id, \.\.\.\(r\.only === true \|\| r\.only === false \? \{ only: r\.only \} : \{\}\) \}\);/.test(wrSrc) && /resolveWhoRows\(sv, \{/.test(trSrc) && /unreadable: f === undefined, \.\.\.\(w\.only === true \? \{ only: true \} : \{\}\) \};/.test(wrSrc), 'the U5b read (BLOCKERS 1, 3): the dialog\'s own PATCH route carries the switch to the store, and its view carries the stored flag back');
  const BWM = await import(new URL('../src/lib/browser-who-model.js', import.meta.url).href).catch(() => null);
  const pr = BWM && BWM.pickerRows({ use: { mode: 'only', who: [{ kind: 'task', id: 'tg-p', title: 'P', only: true }] } }, { groups: [{ id: 'tg-p', title: 'P' }] });
  ok(!!pr && gateOf(pr.wire.get('task:tg-p')) && pr.wire.get('task:tg-p').only === true, 'U5b: the dialog\'s wire of a stored «仅本组» group carries it', pr && [...pr.wire]);
  // the chain's cure (B1): the agent-browser panel's «Who can use it» chip says what a Task Group entry admits (and its tooltip)
  const wc = BWM && BWM.whoChips({ mode: 'only', who: [{ kind: 'task', id: 'tg-p', title: 'Parent' }, { kind: 'task', id: 'tg-q', title: 'Q', only: true }] }, { t: (x) => x, taskOf: () => null });
  const tvSrc = fs.readFileSync(path.join(REPO, 'src/lib/browser-trace-view.js'), 'utf-8');
  ok(!!wc && wc.chips[0].only === false && gateOf(/in its child groups, now or later/.test(wc.chips[0].tooltip)) && wc.chips[1].only === true && gateOf(/its child groups are not included/.test(wc.chips[1].tooltip)) && verdictOf(/if \(c\.kind === 'task' && !c\.dead\) n\.appendChild\(chromeEl\('span', 'bprof-who-reach', c\.only \? t\('this group only'\) : t\('and its child groups'\)\)\);/.test(tvSrc)), 'the panel (the cure (B1)): a Task Group chip says «and its child groups» / «this group only», its tooltip what it admits', wc && wc.chips.map((c) => [c.only, c.tooltip]));
  // U3c: the channel doors — reach (the ACL over the ONE store's rows), watch (the wake admission), a group's members (round-robin / via)
  const ACL = require('../src/channel-acl.js');
  const chLevel = (to, except, ctx) => { const s2 = GS.create({ memory: true }); s2.set('channel-reach', 'conversation:a1/c1', { to, except }); return ACL.effective(ctx, { key: 'a1/c1', adapterId: 'a1' }, CGM.create({ grants: s2 }).conversationGrants('a1/c1')).level; };
  const kidCtx = { kind: 'agent', id: 'k1', groups: ['tg-c'], inheritedGroups: ['tg-p'] }, parCtx = { kind: 'agent', id: 'p1', groups: ['tg-p'] };
  ok(chLevel([{ ...P, authority: 'draft' }], [], kidCtx) === 'visible' && chLevel([{ ...P, authority: 'draft' }], [], { ...kidCtx, inheritedGroups: [] }) !== 'visible' && chLevel([{ ...PO, authority: 'draft' }], [], kidCtx) !== 'visible' && chLevel([{ ...PO, authority: 'draft' }], [], parCtx) === 'visible' && chLevel([{ kind: 'everyone', authority: 'draft' }], [P], kidCtx) !== 'visible', 'channel-reach: a parent\'s access reaches the child (only with the lineage); «仅本组» only the parent\'s own; «All except the parent» leaves the child out');
  const s3 = GS.create({ memory: true });
  s3.set('channel-watch', 'conversation:a1/c1', { to: [P], except: [] });
  const cg3 = CGM.create({ grants: s3 });
  ok(gateOf(cg3.wakeAdmits('conversation:a1/c1', { kind: 'group', id: 'tg-p' }, { cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] })) && !cg3.wakeAdmits('conversation:a1/c1', { kind: 'group', id: 'tg-p' }, { cid: 'k1', groups: ['tg-c'] }), 'channel-watch: a parent\'s notification wakes the child\'s conversation (with the lineage)');
  const CF = require('../src/channel-filter.js');
  ok(!CF.memberStill({ via: 'tg-p', principal: { kind: 'agent', id: 'k1' } }, [{ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }]) && gateOf(CF.memberStill({ via: 'tg-p', principal: { kind: 'agent', id: 'k1' } }, [{ cid: 'k1', groups: ['tg-p'] }])) && CF.memberVia(new Set(['group:tg-p']), 'k1', [{ cid: 'k1', groups: ['tg-c'], inherited: ['tg-p'] }]) === null, 'the U3c read (MAJOR 4): the «via» shortcut judges OWN groups only (the release\'s answer — its entries cannot carry «仅本组»)');
  // the U3c read (BLOCKER 1): every reach / API grant the ACL reads keeps «仅本组»
  const s4 = GS.create({ memory: true });
  s4.set('channel-reach', 'conversation:a1/c1', { to: [{ ...PO, authority: 'draft' }] });
  s4.set('channel-api', 'acct-1', { to: [{ ...PO, tier: 'write-auto' }] });
  const cg4 = CGM.create({ grants: s4 });
  const rg = cg4.conversationGrants('a1/c1'), ag = cg4.apiGrants();
  ok(gateOf(rg[0]) && rg[0].principal.only === true && gateOf(ag[0]) && ag[0].principal.only === true && ACL.effective(kidCtx, { key: 'a1/c1', adapterId: 'a1' }, rg).level !== 'visible', 'the U3c read (BLOCKER 1): the reach and API grants keep «仅本组» — the child is not let in through a «仅本组» parent', { rg: rg[0] && rg[0].principal, ag: ag[0] && ag[0].principal });
  // the U3c read (BLOCKER 2): the fan-out hands each target its lineage
  const seenTg = [];
  CF.fanOutWatchers({ watchers: [{ watcher: { principal: { kind: 'everyone', id: '*' }, mode: 'all' } }] }, [{ cid: 'k1', name: 'K', groups: ['tg-c'], inherited: ['tg-p'] }], { admit: (item, tg) => { seenTg.push(tg); return true; } });
  ok(seenTg.length === 1 && JSON.stringify(seenTg[0].inherited) === JSON.stringify(['tg-p']), 'the U3c read (BLOCKER 2): fanOutWatchers hands admit a target that carries its lineage', seenTg);
  const accSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8'), engSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');
  ok(gateOf(/admit\(it\)\(m\.cid, m\.groups, m\.inherited\)/.test(accSrc)) && gateOf(/admit\(item\)\(tg\.cid, tg\.groups, tg\.inherited\)/.test(accSrc)) && gateOf(/groups: x\.groups, inherited: x\.inherited, \.\.\.require\('\.\/groups-hold\.js'\)\.fact\(\) \}\)\) : null;/.test(accSrc)) && gateOf(/\(cid, gs, ih\) => held\.every\(\(h\) => h\.admit\(cid, gs, ih\)\)/.test(engSrc)) && (engSrc.match(/to: \[GM\.fromChannelPrincipal\(w\.principal\)\]\.filter\(Boolean\), except: \[\] \}\]/g) || []).length === 2, 'the U3c read (BLOCKER 3, MAJOR 4): the named-watcher re-judge, the fan-out admit, the stored fan watcher and the digest all hand the lineage; a group watcher\'s own entry keeps «仅本组»');
  const RP = require('../src/server/roster-pass.js');
  const fakeTasks = { groupsForSession: () => [{ id: 'tg-c' }], grantGroupsOf: (ids) => ({ ids, inherited: ids.includes('tg-c') ? ['tg-p'] : [] }), rev: () => 1 };
  const rb = typeof RP.createRosterBuild === 'function' ? RP.createRosterBuild : null;
  const rsrc = fs.readFileSync(path.join(REPO, 'src/server/roster-pass.js'), 'utf-8'), asrc = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8'), osrc = fs.readFileSync(path.join(REPO, 'src/server/channels-outbound.js'), 'utf-8'), apisrc = fs.readFileSync(path.join(REPO, 'src/server/channel-api.js'), 'utf-8'), esrc2 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');
  ok(gateOf(/inherited = tk && typeof tk\.grantGroupsOf === 'function' \? tk\.grantGroupsOf\(groups\)\.inherited : \[\]/.test(rsrc)) && gateOf(/return \{ cid, name: s\.name \|\| null, groups, \.\.\.\(into \? \{ groupsIn: into \} : \{\}\), inherited,/.test(rsrc)) && gateOf(/inheritedGroups = tasks\.grantGroupsOf\(myGroups\)\.inherited/.test(asrc)) && gateOf(/groups: myGroups, inheritedGroups,/.test(asrc)) && (esrc2.match(/hears\(cid(?:, en)?\)\(groupsOfSession\(cid\), inheritedOfSession\(cid\)\)/g) || []).length === 2 && (esrc2.match(/const hears = \(cid(?:, at)?\) => hearsAt\(rec, (?:en|at), cid\);/g) || []).length === 2 && (esrc2.match(/const hearsAt = \(rec, at, cid\) => \(groups, inheritedGroups\) => \{ try \{ return ACL\.canSee\(reachFor\(\{ kind: 'agent', id: String\(cid\), name: null, groups, inheritedGroups, \.\.\.require\('\.\/groups-hold\.js'\)\.fact\(\), /g) || []).length === 1 && gateOf(/drafterInherited/.test(osrc)) && gateOf(/const judgedCtx = \(pr\) => \(\{[^\n]*inheritedGroups: pr\.inheritedGroups === null \? null : \(pr\.inheritedGroups \|\| \[\]\)/.test(apisrc)) && verdictOf(/const shapeCtx = \(s\) => \{[^\n]*inheritedGroups: s\.inheritedGroups === null \? null : \(s\.inheritedGroups \|\| \[\]\)/.test(apisrc))   /* restack 415: the release's two ctx builders carry it */, 'the channel producers: the roster and the agent\'s channel principal ask the ONE reader; the engine\'s hearers, a draft, a stash and an API proposal carry the lineage (a stored one beside the groups it stored)');
  void rb; void fakeTasks;
}

// ═══ ⑩ lane lg-group-parents: «仅本组» leaves by name only ═══════════════════════
console.log('⑩ lane lg-group-parents: «仅本组» (only:true) leaves by name only — a write silent on the flag keeps it; the audit names a flip');
{
  const d = dirOf('only');
  const st = GS.create({ dataDir: d, now: () => 77 });
  const PO = { kind: 'group', id: 'g1', only: true };
  ok(gateOf(st.set('browser-profile', 'p9', { to: [PO] }, 'user').ok) && st.rowsFor('browser-profile', 'p9')[0].to[0].only === true, 'a «仅本组» entry is written with its flag');
  const r2 = st.set('browser-profile', 'p9', { to: [G1, M1] }, 'user');   // a dialog / verb that never knew the flag
  const back = st.rowsFor('browser-profile', 'p9')[0].to;
  ok(gateOf(r2.ok) && back.find((e) => e.id === 'g1').only === true && verdictOf(back.some((e) => e.key === 'm1')), 'a later write that names the group WITHOUT the flag KEEPS it (carried — never re-read wider)', back);
  const rn = st.set('browser-profile', 'p9', { to: [{ ...G1, only: null }, M1] }, 'user');
  ok(gateOf(rn.ok) && st.rowsFor('browser-profile', 'p9')[0].to.find((e) => e.id === 'g1').only === true, 'the U1 verdict: a write that sends only:null is SILENT on the flag — it keeps «仅本组»');
  const r3 = st.set('browser-profile', 'p9', { to: [{ ...G1, only: false }, M1] }, 'user');
  ok(gateOf(r3.ok) && st.rowsFor('browser-profile', 'p9')[0].to.find((e) => e.id === 'g1').only === undefined, 'only an explicit only:false widens it'); st.landNow();
  const lines = fs.readFileSync(st.auditFile, 'utf-8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.resource === 'p9');
  ok(lines.length === 3 && J(lines[0].to.added) === J(['group:g1 (only)']) && J(lines[2].to.removed) === J(['group:g1 (only)']) && J(lines[2].to.added) === J(['group:g1']), 'the audit names the flag: «group:g1 (only)» added, then removed for «group:g1» (a widening is never a silent line)', lines.map((l) => l.to));
  const MAC = 'a'.repeat(64), RES = 'pw:e1#password';
  ok(verdictOf(st.set('vault-use', RES, { to: [{ ...PO, mac: MAC }] }, 'user').ok), 'a vault-use «仅本组» member with the vault\'s mark is written');
  const r5 = st.set('vault-use', RES, { to: [{ ...G1, mac: MAC }] }, 'user');
  ok(!r5.ok && r5.code === 'only_unnamed' && st.rowsFor('vault-use', RES)[0].to[0].only === true, 'a MARKED entry written silent on the flag is refused only_unnamed, nothing written (its mark is over the flag — the vault door must say it)', r5);
  // CONTROL: the writer without the carry re-reads the entry wider
  const MZ = mutantCopies('grants-store-only', REPO);
  try {
    const gsrc = fs.readFileSync(path.join(REPO, 'src/grant-model.js'), 'utf-8');
    const CARRY = "      out.push({ ...e, [f]: true }); moved = true;\n";
    ok(gsrc.split(CARRY).length === 2, 'CONTROL setup: the carry line is found exactly once');
    const MG = MZ.load('src/grant-model.js', editAnchor(gsrc, CARRY, '      out.push(e);\n', "src/grant-model.js"), 'no-carry');
    const was = { to: [PO] };
    ok(MG.onlyCarried(was, [G1]).to[0].only === undefined && GM.onlyCarried(was, [G1]).to[0].only === true, 'CONTROL: a model without the carry hands the silent write on WIDER — ⑩ «KEEPS it» would be red');
  } finally { try { fs.rmSync(MZ.dir, { recursive: true, force: true }); } catch { } }
}

// ═══ row B-98ea (lane lg-vault-file, 主开发 r6912 / r6919 / r7017): the ONE writer stores no linked-VibeSpace (peer) entry YET ═══
// The store reads every row through the model's normRow (src/server/grants-store.js — test-grant-model reads the peer entry there: kept on
// the browser-profile door, dropped on another, a peer exception voiding the row). r7017: the model's validateWrite admits ONE peer form
// on the browser-profile door for a link it is told STANDS (`standingLinks`); this store hands it none (the link's engine wires that), so
// every door still refuses — the model says «not linked now» on the browser-profile door, «browser-profile door only» on the others.
console.log('\nrow B-98ea — the ONE writer, handed no standing link, stores no peer entry on any door');
{
  const d = dirOf('peer');
  const st = GS.create({ dataDir: d, now: () => 1000 });
  const P = { kind: 'peer', peer: 'pl-1a2b3c4d', of: 'everyone', name: 'Branch office' };
  // 主开发 r7161 (2): a resource EACH door reads, read from the model's own shapes (GM.resourceShapeOk) — a door another row adds (the train's
  // connection: cn-<12 hex>) is judged on its peer entry, never refused for its resource first; a door no sample fits is NAMED below
  const RES_SAMPLES = ['x', '*', 'secret:x#value', 'cn-000000000000', 'ssh'];   // 'ssh': the sign-in-place door's own shape (B-1bdf unit 1, its pick form, 主开发 r7205)
  const resOf = (door) => (door === 'browser-profile' ? 'bp-0000000a' : RES_SAMPLES.find((r) => GM.resourceShapeOk(door, r)) || null);
  ok(verdictOf(GM.DOORS.every((d) => resOf(d) !== null)), `every door (${GM.DOORS.length}) has a sample resource its own shape reads — a new door's shape adds its sample to RES_SAMPLES`, GM.DOORS.filter((d) => resOf(d) === null));
  const answers = GM.DOORS.map((door) => [door, st.set(door, resOf(door), { to: [P] }, 'user')]);
  ok(gateOf(answers.every(([door, r]) => r && r.ok === false && r.code === 'bad_principal' && (door === 'browser-profile' ? /is not linked now/ : /browser-profile door only/).test(r.error))) && !fs.existsSync(path.join(d, 'grants.json')), `every door (${GM.DOORS.length}) refuses a peer entry by name — no link stands at this store, nothing is written`, answers.map(([door, r]) => [door, r && r.code]));
  ok(st.set('browser-profile', 'bp-0000000a', { to: [{ kind: 'everyone' }] }, 'user').changed === true, 'the same profile\'s row without it is written'); st.landNow();
  const before = fs.readFileSync(path.join(d, 'grants.json'), 'utf-8');
  const r = st.set('browser-profile', 'bp-0000000a', { to: [{ kind: 'everyone' }, P] }, 'user'); st.landNow();
  ok(r.ok === false && r.code === 'bad_principal' && fs.readFileSync(path.join(d, 'grants.json'), 'utf-8') === before && st.rowsFor('browser-profile', 'bp-0000000a')[0].to.length === 1, 'a write that adds a peer entry to a standing row is refused whole — the file and the row unchanged', r);
  ok(verdictOf(/const n = GM\.normRow\(r\);/.test(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/server/grants-store.js'), 'utf-8'))), 'the store reads its rows through THE model\'s normRow (the read legs live on it, in test-grant-model)');
}

console.log('\nrow B-9bf6 (主开发 r11333) — a grant goes with ITS conversation where this hub changed the id: MOVED, never added');
{
  const CF = require('../src/copied-from.js');
  const { createMessageManager } = require('../src/normalizers.js');
  const TGW = require('../src/server/task-groups-wiring.js');   // row B-9bf6's group half: THE one id-change hook (followIdChange)
  const X = 'conv-old-1', Y = 'conv-new-1', Z = 'conv-new-2', F = 'conv-fork-1';
  const BP = ['browser-profile', 'bp-0000b9f6'], EX = ['exit', 'h9:use'], AK = ['automation-key-use', 'ak-b9f6'];
  const seeded = (tag, more = {}) => {
    const dir = path.join(ROOT, 'b9bf6-' + tag); fs.mkdirSync(dir, { recursive: true });
    const g = GS.create({ dataDir: dir, ...more });
    const w = g.setMany([
      { door: BP[0], resource: BP[1], to: [{ kind: 'conversation', key: X, name: 'Ada' }, { kind: 'group', id: 'tg-b9' }], except: [] },
      { door: EX[0], resource: EX[1], to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: X }] },
      { door: AK[0], resource: AK[1], to: [{ kind: 'conversation', key: X }], except: [] },
    ], 'user');
    return { g, w };
  };
  const count = (g) => [BP, EX, AK].map(([d, r]) => { const row = g.rowsFor(d, r)[0] || { to: [], except: [] }; return row.to.length + row.except.length; }).join(',');
  // each door's caller in its OWN spelling, through the model's one key function: the browser's plain id, the exit's «backend» form,
  // the automation doors' «session» subject
  const verdicts = (g, key) => ({
    browser: GM.admits(g.rowsFor(...BP), { conversationKeys: [key] }).ok,
    exit: GM.admits(g.rowsFor(...EX), { conversationKeys: [`claude:${key}`].map(GM.keyFromSessionKey) }).ok,
    key: GM.admits(g.rowsFor(...AK), { conversationKeys: [GM.keyFromSubject(`session:${key}`)] }).ok,
  });
  // PURE
  const row0 = { door: BP[0], resource: BP[1], to: [{ kind: 'conversation', key: X, name: 'Ada' }, { kind: 'group', id: 'tg-b9' }], except: [] };
  const rowEx = { door: EX[0], resource: EX[1], to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: X }, { kind: 'conversation', key: 'conv-left-9' }] };
  const m1 = GM.moveConversationKey(row0, X, Y), namedRow = { ...row0, to: [...row0.to, { kind: 'conversation', key: Y }], except: [] }, named = GM.moveConversationKey(namedRow, X, Y);
  const mEx = GM.moveConversationKey(rowEx, X, Y);
  ok(m1.moved === 1 && m1.row.to.length === 2 && m1.row.to[0].key === Y && m1.row.to[0].name === 'Ada' && row0.to[0].key === X
    && mEx.moved === 1 && mEx.row.except.length === 2 && mEx.row.except[0].key === Y && mEx.row.except[1].key === 'conv-left-9' && rowEx.except[0].key === X
    && named.moved === 0 && named.row === namedRow && named.row.to.length === 3 && named.row.to.filter((e) => e.key === X || e.key === Y).length === 2
    && GM.moveConversationKey(row0, X, 'webui:r-1').moved === 0 && GM.moveConversationKey(row0, X, X).moved === 0,
    'J1 (pure): every conversation entry naming the old id names the new one, in `to` and `except`, its fields kept, the count unchanged; a list that already names the new id is left as it is; never onto a «webui» key', { m1, named });
  // THE STORE: one door-neutral act, one landed write, three doors of three spellings
  const s1 = seeded('store'), before1 = count(s1.g);
  const mv = s1.g.moveConversation(X, Y, 'id-change'), vY = verdicts(s1.g, Y), vX = verdicts(s1.g, X); s1.g.landNow();
  const moves = fs.readFileSync(s1.g.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.op === 'move');
  ok(s1.w.ok && mv.ok && mv.moved.length === 3 && count(s1.g) === before1 && vY.browser && !vX.browser && !vY.exit && vX.exit && vY.key && !vX.key && moves.length === 3 && moves.every((l) => l.from === X && l.to === Y),
    'J1/J6 (the store): ONE act moves the allow at the browser door, the LEAVE-OUT at the exit, the allow at the key — each read in its own spelling — the principal counts unchanged, one audit line a row', { mv, vY, vX, count: count(s1.g), before1 });
  // THE PARSERS, driven (the three harnesses), the follower installed as the stdout dispatcher installs it
  const engineAny = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => {}) });
  const helpersOf = () => ({ feedLive() {}, broadcastToSession() {}, broadcastActiveSessions() {}, readSessionMeta: () => ({}), writeSessionMeta() {}, updateSessionTodos() {}, applyTaskToolUpdate() {}, emitTaskListTodos() {} });
  const PARSER = { claude: '../src/server/stdout/claude-stream-json.js', codex: '../src/server/stdout/codex-events.js', acp: '../src/server/stdout/acp-events.js' };
  const rec = { claude: (n) => ({ type: 'system', subtype: 'init', session_id: n, cwd: ROOT, model: 'fake', tools: [] }), codex: (n) => ({ type: 'wrapper_meta', payload: { threadId: n } }), acp: (n) => ({ type: 'acp', kind: 'session', sessionId: n }) };
  const sessionOf = (kind, idNow, extra = {}) => ({ mode: 'chat', backend: kind === 'acp' ? 'opencode' : kind, name: 'b9-' + kind, cwd: ROOT, host: null, backendSessionId: idNow, claudeSessionId: kind === 'claude' ? idNow : null, buffer: '', createdAt: 1, ...(kind === 'claude' ? { _resumeSpawn: true } : {}), ...extra });
  const drive = (kind, s, ids, act, tag, modOver = null) => {
    const id = `w-b9-${kind}-${tag}`; act.set(id, s);
    if (kind === 'claude') s._normalizer = createMessageManager('claude', id);
    const h = { data: null, onData(cb) { h.data = cb; }, onExit() {} };
    const w = console.warn, l = console.log; console.warn = () => {}; console.log = () => {};
    try {
      const mod = modOver || require(PARSER[kind]);
      const made = kind === 'claude'
        ? mod.create({ activeSessions: act, engine: engineAny({ _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() {} }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null }), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(ROOT, 'none'), checkClaudeGoalStatus() {}, noteModelSeen() {}, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } })
        : kind === 'codex' ? mod.create({ engine: engineAny(), deliverRef: { current: null }, permissionRulesRef: { current: null } })
          : mod.create({ engine: engineAny(), noteHarnessModels() {}, deliverRef: { current: null }, permissionRulesRef: { current: null } });
      made.attach(s, id, h, helpersOf());
      for (const n of ids) h.data(JSON.stringify(rec[kind](n)) + '\n');   // each parser adopts the id inside its data callback
    } finally { console.warn = w; console.log = l; }
  };
  const logs = [];
  const caseOf = (kind, tag, { original = false, fork = false, heldNew = false, modOver = null } = {}) => {
    const { g } = seeded(`${kind}-${tag}`), act = new Map(), was = count(g), judged = [];
    if (original) act.set(`w-orig-${kind}`, { backendSessionId: X, claudeSessionId: kind === 'claude' ? X : null });   // the original runs on in its own window
    if (heldNew) act.set(`w-new-${kind}`, { backendSessionId: Y, claudeSessionId: kind === 'claude' ? Y : null });   // K3: another live conversation already holds the new id
    CF.onIdChange((ev) => TGW.followIdChange(ev, { activeSessions: act, grants: g, log: (l) => logs.push(l) }));   // THE one hook, as createStore installs it (the grants alone here)
    try {
      const s = sessionOf(kind, X, fork ? { _forkRequested: true } : {});
      g.onChange(() => judged.push(s.backendSessionId));   // K2: the id a re-judge the landing starts reads (the browser keeper's, the exit's)
      drive(kind, s, fork ? [F] : [Y], act, tag, modOver);
      // a SECOND re-mint (an agent that takes a new id at every resume): claude's is its next resume spawn; codex and ACP take it in one session
      if (tag === 'twice') { if (kind === 'claude') { act.delete(`w-b9-claude-${tag}`); drive(kind, sessionOf('claude', Y), [Z], act, tag + '2'); } else drive(kind, s, [Z], act, tag + '2'); }   // claude's earlier spawn has ended before its next resume
    } finally { CF.onIdChange(null); }
    return { g, was, now: count(g), judged };
  };
  for (const kind of Object.keys(PARSER)) {
    const c = caseOf(kind, 'copy'), o = caseOf(kind, 'orig', { original: true }), f = caseOf(kind, 'fork', { fork: true }), t = caseOf(kind, 'twice');
    const cY = verdicts(c.g, Y), cX = verdicts(c.g, X), oX = verdicts(o.g, X), oY = verdicts(o.g, Y), fX = verdicts(f.g, X), fF = verdicts(f.g, F), tZ = verdicts(t.g, Z), tY = verdicts(t.g, Y);
    ok(c.now === c.was && cY.browser && !cX.browser && !cY.exit && cX.exit && cY.key,
      `J1 (${kind}, the REAL parser driven): a re-mint MOVES the allow and the leave-out at doors of different spelling — the copy holds what the conversation held, the old id nothing, the counts unchanged`, { cY, cX, was: c.was, now: c.now });
    ok(o.now === o.was && oX.browser && !oY.browser && !oY.key && oY.exit,
      `J2 (${kind}): a copy BESIDE A LIVING ORIGINAL moves nothing — the original keeps its grant, the copy holds nothing (a new conversation, like a fork)`, { oX, oY });
    ok(f.now === f.was && fX.browser && !fF.browser && !fF.key,
      `J3 (${kind}): a FORK moves nothing — its source keeps the grant`, { fX, fF });
    ok(t.now === t.was && tZ.browser && tZ.key && !tZ.exit && !tY.browser,
      `J1 (${kind}): a SECOND re-mint moves again — the grant follows to the newest id (an agent that takes a new id at every resume)`, { tZ, tY });
    ok(c.judged.length === 3 && c.judged.every((k) => k === Y),
      `r11365 K2 (${kind}): the move fires AFTER the new id is adopted — every re-judge its landing starts (one a moved row: three rows, one write) reads the conversation's NEW id (${J(c.judged)})`, c.judged);
    const h = caseOf(kind, 'held', { heldNew: true }), hX = verdicts(h.g, X), hY = verdicts(h.g, Y), saidH = logs.filter((l) => l.includes('another live conversation holds its new id') && l.includes(Y)).length;
    ok(h.now === h.was && hX.browser && hY.exit && saidH >= 1,
      `r11365 K3 (${kind}): where another live conversation of this hub already holds the NEW id, nothing moves (said in the journal by ids)`, { hX, hY, saidH });
  }
  ok(logs.filter((l) => l.includes('another live conversation holds its new id')).length === 3, 'r11365 K3: said ONCE a change (three parsers, three lines)', logs);
  // r11365 K1: THE VAULT'S MARKS ARE THE VAULT'S — a vault-use row with a conversation member, and one with that conversation in its
  // leave-out list, are left BYTE FOR BYTE by the move (every member keeps the mark the vault made over it, so it verifies as before)
  const vk = seeded('vault');
  const VU1 = ['vault-use', 'apikey:k9#main'], VU2 = ['vault-use', 'apikey:k9#other'];
  const vw = vk.g.setMany([
    { door: VU1[0], resource: VU1[1], to: [{ kind: 'conversation', key: X, mac: 'a'.repeat(64) }], except: [] },
    { door: VU2[0], resource: VU2[1], to: [{ kind: 'conversation', key: 'conv-other-9', mac: 'b'.repeat(64) }], except: [{ kind: 'conversation', key: X }] },
  ], 'user');
  const vBefore = J([vk.g.rowsFor(...VU1), vk.g.rowsFor(...VU2)]);
  const vm = vk.g.moveConversation(X, Y, 'id-change');
  ok(vw.ok && vm.ok && J([vk.g.rowsFor(...VU1), vk.g.rowsFor(...VU2)]) === vBefore && verdicts(vk.g, Y).browser && !vm.moved.some((m) => m.door === 'vault-use'),
    'r11365 K1: the move NEVER rewrites a row of a door whose members carry the vault\'s mark — both vault-use rows byte for byte (the browser row still moved)', { vw, vm });
  // r11365 K4: a hook that THROWS moves nothing and is said ONCE, by ids
  const k4 = [];
  CF.onIdChange(() => { throw Object.assign(new Error('boom'), { code: 'EBOOM' }); });
  try { CF.idAdopted({ backendSessionId: Y }, X, Y, 'copy', { log: (l) => k4.push(l) }); } finally { CF.onIdChange(null); }
  ok(k4.length === 1 && k4[0].includes(X) && k4[0].includes(Y) && k4[0].includes('EBOOM') && k4[0].includes('nothing moved'), 'r11365 K4: a hook that throws is said ONCE in the journal by ids (nothing moved)', k4);
  // r11365 K5: NO ROW ENDS UP GIVING AND LEAVING OUT THE SAME CONVERSATION — the store's own write check would refuse it (except_conflicts):
  // a row that already gives the new id and leaves out the old one (or the other way round) is left as it is
  const k5a = { door: BP[0], resource: BP[1], to: [{ kind: 'conversation', key: Y }], except: [{ kind: 'conversation', key: X }] };
  const k5b = { door: BP[0], resource: BP[1], to: [{ kind: 'conversation', key: X }], except: [{ kind: 'conversation', key: Y }] };
  const r5a = GM.moveConversationKey(k5a, X, Y), r5b = GM.moveConversationKey(k5b, X, Y);
  ok(r5a.moved === 0 && r5a.row === k5a && r5b.moved === 0 && r5b.row === k5b && !GM.validateWrite(BP[0], BP[1], { to: [{ kind: 'conversation', key: Y }], except: [{ kind: 'conversation', key: Y }] }).ok,
    'r11365 K5: where the move would make a row give AND leave out one conversation (which the write check refuses), the row is left as it is', { r5a, r5b });
  // r11397 a: a row K5 leaves as it is is SAID ONCE in the journal, by its door and resource ids (never a name): a grant that stops
  // following its conversation leaves a trace
  const k5s = seeded('k5-said'), k5lines = [];
  k5s.g.set(BP[0], BP[1], { to: [{ kind: 'conversation', key: Y, name: 'Bee' }], except: [{ kind: 'conversation', key: X }] }, 'user');
  const k5row = J(k5s.g.rowsFor(...BP));
  GS.followConversation({ session: {}, oldId: X, newId: Y, copy: true }, { activeSessions: new Map(), store: k5s.g, log: (l) => k5lines.push(l) });
  const k5said = k5lines.filter((l) => l.includes('left as it is'));
  ok(J(k5s.g.rowsFor(...BP)) === k5row && k5said.length === 1 && k5said[0].includes(BP[0]) && k5said[0].includes(BP[1]) && k5said[0].includes(X) && k5said[0].includes(Y) && !k5said[0].includes('Bee'),
    'r11397 a: the row K5 leaves as it is is said ONCE in the journal — its door and resource by their ids, both conversation ids, never a name', k5lines);
  // r11397 c: K4's line masks its ids as its sibling lines do (a token-shaped id, built at run time, is never written in clear)
  const tokenish = ['gh', 'p_'].join('') + 'Q'.repeat(36), k4m = [];
  CF.onIdChange(() => { throw Object.assign(new Error('boom'), { code: 'EBOOM' }); });
  try { CF.idAdopted({ backendSessionId: Y }, tokenish, Y, 'copy', { log: (l) => k4m.push(l) }); } finally { CF.onIdChange(null); }
  ok(k4m.length === 1 && !k4m[0].includes(tokenish) && k4m[0].includes(Y), 'r11397 c: K4\'s journal line masks a token-shaped id as the sibling lines do', k4m);
  // r11365 K6: the store-UNREADABLE branch moves nothing and is said once; no journal line holds a name or a path
  const ud = path.join(ROOT, 'b9bf6-unreadable'); fs.mkdirSync(ud, { recursive: true }); fs.writeFileSync(path.join(ud, 'grants.json'), '{not json');
  const ug = GS.create({ dataDir: ud, log: () => {} }), k6 = [];
  const r6 = GS.followConversation({ session: {}, oldId: X, newId: Y, copy: true }, { activeSessions: new Map(), store: ug, log: (l) => k6.push(l) });
  const allLines = [...logs, ...k4, ...k6];
  ok(!r6.ok && r6.code === 'store_unreadable' && k6.length === 1 && k6[0].includes(X) && allLines.every((l) => !l.includes('/') && !l.includes('Ada') && !l.includes('b9-')),
    'r11365 K6: an UNREADABLE store moves nothing and is said once; no journal line of this unit holds a conversation\'s name or a path', { r6, k6 });
  // A STORE THAT CANNOT BE WRITTEN (B-574d): an id has changed whatever the disk says, so the grants go along in memory, are owed, and the journal says once that they are
  const uSaid = [], u = seeded('unwritable', { log: (l) => uSaid.push(l) }); u.g.landNow(); fs.rmSync(u.g.file); fs.mkdirSync(u.g.file);
  const ru = GS.followConversation({ session: {}, oldId: X, newId: Y, copy: true }, { activeSessions: new Map(), store: u.g, log: (l) => logs.push(l) });
  const uLand = [u.g.landNow(), u.g.landNow()], uAt = [verdicts(u.g, X).browser, verdicts(u.g, Y).browser], uLines = uSaid.filter((l) => l.includes("go by a conversation's new id in memory"));
  fs.rmSync(u.g.file, { recursive: true, force: true }); const uThen = u.g.landNow(), uDisk = fs.readFileSync(u.g.file, 'utf8');
  ok(ru.ok && J(uLand) === J([false, false]) && J(uAt) === J([false, true]) && uLines.length === 1 && !uLines[0].includes('/') && !uLines[0].includes('Ada') && uThen && uDisk.includes(Y) && !uDisk.includes(X),
    'J6: a move that cannot be written is right in memory at once (no grant that somebody asked for: nothing is taken back), is said ONCE in the journal, and is on the disk as soon as that takes it', { ru, uLand, uAt, uSaid });
  // row B-0848 (主开发 r17371): the next conversation of a clear or a branch — LEFT OUT where the one before is, GIVEN nothing of it (the window's side: test-window-goes-on-left-out)
  {
    const c = (key, o = {}) => ({ kind: 'conversation', key, ...o }), W1 = 'webui:sess-9', wide = { door: BP[0], resource: BP[1], to: [{ kind: 'everyone' }], except: [c(X, { name: 'Ada' }), { kind: 'group', id: 'tg-b9' }] };
    const a1 = GM.leaveOutAlong(wide, [X, W1], Y), a2 = GM.leaveOutAlong(a1.row, [X, W1], Y), a3 = GM.leaveOutAlong(a1.row, Y, Z), byWindow = GM.leaveOutAlong({ ...wide, except: [c(W1)] }, [X, W1], Y);
    const news = { door: 'channel-watch', resource: 'conversation:a1/c1', to: [], except: [], blocks: [{ key: `agent:${X}`, at: 5, by: 'user' }] }, b1 = GM.leaveOutAlong(news, X, Y), many = { ...wide, except: Array.from({ length: 256 }, (_, i) => c(i ? `conv-many-${i}` : X)) };
    ok(a1.added === 1 && J(a1.row.except) === J([...wide.except, c(Y)]) && J(a1.row.to) === J(wide.to) && a2.added === 0 && a2.row === a1.row && a3.row.except.length === 4 && byWindow.added === 1 && J(b1.row.blocks) === J([...news.blocks, { key: `agent:${Y}`, at: 5, by: 'user' }]) && !a1.full && GM.leaveOutAlong(many, [W1, X], Y).full === true && GM.leaveOutAlong(many, [W1, X], Y).left === X,
      'left out beside the one before, by whichever of its names it is left out, with no name of the other\'s, once; a notice taken off it stays off; a list that is full says so, and which of them stands on it', { a1, a2, a3, b1 });
    const mine = { ...wide, to: [{ kind: 'everyone' }, c(Y)] }, vaulted = { door: 'vault-use', resource: 'apikey:k9#main', to: [c('conv-other-9', { mac: 'b'.repeat(64) })], except: [c(X)] };
    ok([row0, mine, { ...wide, except: [c(Z)] }].every((r) => GM.leaveOutAlong(r, X, Y).added === 0) && GM.leaveOutAlong(wide, X, 'webui:r-1').added === 0 && J(GM.leaveOutAlong(wide, X, 'webui:r-1', [], { window: true }).row.except) === J([...wide.except, c('webui:r-1')]) && GM.leaveOutAlong(wide, X, X).added === 0 && GM.leaveOutAlong(vaulted, X, Y).marked === true && GM.leaveOutAlong({ ...vaulted, to: [] }, X, Y).marked === undefined,
      'a grant TO the one before is no matter of this; a right given to the next one by its own name stands; a window\'s own name is left out along only where the restart that begins it says so (row B-9a0f); a row the vault marks is said to be the vault\'s');
    // row B-9a0f (主开发 r19078): IN THE PLACE OF a name that answers for nobody from here on: where it stood, on both lists; one that stands there by its own name already is there once; a right given by name stands, and so does the old name then
    const five = { ...wide, except: [c('conv-a-1'), c(W1), c('conv-b-1')] }, take = (row, to = Y, o = {}) => GM.leaveOutAlong(row, W1, to, [], { here: 'codex', instead: W1, ...o }), full5 = { ...wide, except: [c(W1), ...Array.from({ length: 255 }, (_, i) => c(`conv-many-${i}`))] }, places = [take(five), take({ ...five, except: [...five.except, c(Y)] }), take({ ...news, blocks: [{ key: `agent:${W1}`, at: 5, by: 'user' }, { key: 'agent:conv-b-1', at: 6, by: 'user' }] }), take(five, 'webui:sess-10', { here: '', window: true }), take(full5), take({ ...five, to: [{ kind: 'everyone' }, c(Y)] })];
    ok(J(places.slice(0, 4).map((r) => [r.added, r.instead, r.row.except.map((e) => [e.key, e.along]), (r.row.blocks || []).map((b) => [b.key, b.at])])) === J([[1, true, [['conv-a-1', undefined], [Y, 'codex'], ['conv-b-1', undefined]], []], [1, true, [['conv-a-1', undefined], ['conv-b-1', undefined], [Y, undefined]], []], [1, true, [], [[`agent:${Y}`, 5], ['agent:conv-b-1', 6]]], [1, true, [['conv-a-1', undefined], ['webui:sess-10', undefined], ['conv-b-1', undefined]], []]])
      && !places[4].full && places[4].row.except.length === 256 && GM.leaveOutAlong(full5, W1, Y).full === true && places[5].added === 0,
      'in the place of a name that answers for nobody any more: the entry stands where that one stood, in the exceptions and among the notices taken off, a full list takes it, and nobody is on a list twice', places);
    const st = seeded('along'), before = J(st.g.rowsFor(...BP)), w1 = st.g.leaveOutAlong([X, W1], Y), vv = verdicts(st.g, Y), down = st.g.landNow(), w2 = st.g.leaveOutAlong([X, W1], Y), lines = fs.readFileSync(st.g.auditFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.op === 'leave-out-along');
    ok(w1.code === 'not_landed' && down && J(w1.added) === J([{ door: EX[0], resource: EX[1] }]) && !vv.exit && !vv.browser && !vv.key && J(st.g.rowsFor(...BP)) === before && verdicts(st.g, X).browser && w2.ok && w2.added.length === 0 && lines.length === 1 && lines[0].to === Y,
      'the store: only the row that leaves it out is written, in one write with one line of the audit, said to be done as it is on the disk; asked again, nothing', { w1, vv, w2, lines });
    const torn = seeded('along-unwritable'); torn.g.landNow(); fs.rmSync(torn.g.file); fs.mkdirSync(torn.g.file); const no = torn.g.leaveOutAlong(X, Y), fails = !torn.g.landNow(), still = torn.g.leaveOutAlong(X, Y), kept = J(torn.g.rowsFor(...EX)); fs.rmSync(torn.g.file, { recursive: true, force: true }); const paid = torn.g.landNow() && torn.g.leftOutWaits(Y) === null;
    torn.g.owe('its own step is owed'); const owes = torn.g.leaveOutAlong(X, Y); torn.g.settle(); const nobodyMarks = seeded('along-unmarked'); nobodyMarks.g.setMany([vaulted], 'user');
    ok(no.code === 'not_landed' && fails && still.code === 'not_landed' && kept.includes(Y) && paid && owes.code === 'store_owed' && ug.leaveOutAlong(X, Y).code === 'store_unreadable' && nobodyMarks.g.leaveOutAlong(X, Y).code === 'not_written' && J(nobodyMarks.g.rowsFor('vault-use', 'apikey:k9#main')).includes('b'.repeat(64)),
      'where the disk refuses it, it stands in memory and is not said to be done till it lands; where the store cannot be read it is refused by name; so is a row the vault marks where nobody here can mark it, and that one stands as it was', { no, still, kept, paid, owes });
    // …AND WAITS IN THE FILE by the one it is owed to: a new start of the hub knows it, by whichever name the one before it has by then, until a write lands
    const wt = nobodyMarks.g, onDisk = () => wt.landNow() && JSON.parse(fs.readFileSync(wt.file, 'utf8')).outWaits || null, first = [J(wt.leftOutWaits(Y)), J((onDisk() || []).map((w) => [w.to, w.from, w.by]))]; wt.leaveOutAlong(W1, Y);
    const g2 = GS.create({ dataDir: path.dirname(wt.file) }), marks = [], back = g2.leftOutWaits(Y); g2.moveConversation(X, Z); const renamed = g2.leftOutWaits(Y).from, shut = g2.leaveOutAlong(X, Y); let opens = false; g2.markedBy('vault-use', (id, except) => { marks.push([id, except.map((e) => e.key)]); return opens ? { ok: true } : { ok: false, code: 'vault_locked' }; });
    const locked = [g2.leaveOutAlong(back.from, Y).code, onDisk() !== null]; opens = true; const lands = g2.leaveOutAlong(Z, Y), after = [g2.leftOutWaits(Y), onDisk(), g2.leftOutWaits('conv-none')];
    ok(J(first) === J([J({ from: [X], by: 'window-went-on', code: 'not_written' }), J([[Y, [X], 'window-went-on']])]) && J(back.from) === J([W1, X]) && J(renamed) === J([W1, X, Z]) && !shut.ok && J(locked) === J(['vault_locked', true]) && lands.ok && J(marks[marks.length - 1]) === J(['apikey:k9#main', [X, Y]]) && J(after) === J([null, null, null]),
      'what could not be written waits in the file, named by the one it is owed to, with every name of the ones before; a new start of the hub reads it back; the write that lands takes it out', { first, back, renamed, locked, marks, after });
    const tornBytes = fs.readFileSync(ug.file, 'utf8'); ug.leaveOutAlong(X, Z); ok(ug.leftOutWaits(Z) !== null && fs.readFileSync(ug.file, 'utf8') === tornBytes, 'a file that could not be read is never written over for it: it waits in memory');
    // …a note made while the store waits for its own step is written as that is done; and a file that is not there is not made for one: whether it is missing is asked by a step of every start, which has to find it missing
    const LATER = ' if (waitsDue) hand(); for (', NONE = 'if (absent && !wanted && !rows.size', gsText = fs.readFileSync(path.join(REPO, 'src/server/grants-store.js'), 'utf8'), MN = mutantCopies('grants-notes', REPO);
    const roomOf = (tag) => { const dataDir = path.join(ROOT, tag); fs.mkdirSync(dataDir, { recursive: true }); return { dataDir, log: () => {} }; };
    // …with the paired machine it began on, where it did (row B-8656): kept over a start of the hub, and by whoever asks again without knowing it
    const farRoom = roomOf('along-there'), onOf = (g) => [Y, Z].map((x) => (g.leftOutWaits(x) || {}).on || null), g3 = GS.create(farRoom); g3.setMany([vaulted], 'user'); g3.leaveOutAlong(X, Y, 'window-went-on', { on: 'm1' }); g3.leaveOutAlong(X, Z, 'window-went-on', { here: 'claude' }); g3.landNow();
    const g4 = GS.create(farRoom), read = onOf(g4); g4.leaveOutAlong(W1, Y); g4.payLeftOut(); ok(J([onOf(g3), read, onOf(g4)]) === J([['m1', null], ['m1', null], ['m1', null]]) && J(g4.leftOutWaits(Y).from) === J([W1, X]), 'what waits keeps the machine it began on: over a start of the hub, and when it is asked again; one of this computer names none', { is: onOf(g3), read, again: onOf(g4) });
    const full = (tag, G = GS) => { const g = G.create(roomOf(tag)); g.setMany([vaulted], 'user'); g.landNow(); g.owe('its step of this start is still to come'); g.leaveOutAlong(X, Y); g.settle(); g.landNow(); return (JSON.parse(fs.readFileSync(g.file, 'utf8')).outWaits || []).map((w) => w.to); };
    const absent = (tag, G = GS) => { const g = G.create(roomOf(tag)); g.owe('its step of this start is still to come'); const code = g.leaveOutAlong(X, Y).code, waits = g.leftOutOwed(); g.settle(); const at = g.onDisk(), then = g.leaveOutAlong(X, Y).ok; g.landNow(); return [code, waits, at, then, g.onDisk(), g.leftOutOwed()]; };
    const notes = [full('note-late'), absent('note-absent')], nR = [full('note-late-red', MN.load('src/server/grants-store.js', anchored(gsText, LATER, ' for (', 'the end of that step asks nothing'), 'not-asked')), absent('note-absent-red', MN.load('src/server/grants-store.js', anchored(gsText, NONE, 'if (false && !rows.size', 'the file is made'), 'made-by-a-note'))];
    ok(J(notes) === J([[Y], ['store_owed', [Y], false, true, false, []]]) && J(nR[0]) === J([]) && nR[1][4] === true, 'a note made before the store\'s own step was done is in the file behind it; a store whose file is missing stays missing, so the step that looks for it says so and carries the old lists (RED twice: the note is lost at the next start of the hub; an empty list stands where one was missing)', { notes, red: nR });
    // ONE ROW THAT IS FULL, or whose marks were lost, keeps none of the others back; what is owed there alone waits, by its reason, and is paid in the act that decides it
    const EVERY = [{ kind: 'everyone' }], two = { door: BP[0], resource: 'bp-two', to: EVERY, except: [c(X)] }, big = { door: BP[0], resource: 'bp-full', to: EVERY, except: many.except }, less = { to: EVERY, except: [c(X)], removeExcept: many.except.slice(1).map((e) => `conversation:${e.key}`) }, holds = (g, r, who) => J(g.rowsFor(r.door, r.resource)).includes(who);
    const mixed = (tag, G = GS) => { const g = G.create(roomOf(tag)); let mark = { ok: false, code: 'marks_undecided' }; g.setMany([big, two, vaulted], 'user'); g.markedBy('vault-use', () => mark); const r = g.leaveOutAlong([W1, X], Y), at = [r.code, r.full, holds(g, two, Y), g.leftOutWaits(Y).code]; g.set(big.door, big.resource, less, 'user'); g.leaveOutAlong(X, Y); g.landNow(); const r2 = g.leaveOutAlong(X, Y), then = [r2.code, holds(g, big, Y), g.leftOutWaits(Y).code]; mark = { ok: true }; g.payLeftOut(); g.landNow(); return [at, then, g.leftOutOwed()]; };
    const mx = mixed('mixed'), mxRed = mixed('mixed-red', MN.load('src/server/grants-store.js', anchored(gsText, "no ||= { ok: false, code: 'too_many', full:", "return { ok: false, code: 'too_many', full:", 'the first full one ends it'), 'full-ends-it'));
    ok(J(mx) === J([['too_many', { door: big.door, resource: big.resource, left: X }, true, 'too_many'], ['marks_undecided', true, 'marks_undecided'], []]) && mxRed[0][2] === false, 'one full list, named by its door, its resource and who of the ones before stands on it, and one whose marks were lost: every other row is written at once; room made in the first, and the second decided, nothing is owed (RED, the first full one ends it: the one before is left out there, the next one is not)', { mx, red: mxRed });
    // IS ANYBODY OF THESE LEFT OUT OF ANYTHING (a Restart asks before its window answers anywhere), and what is owed to one counts for whoever comes after it
    const heirs = (tag, G = GS) => { const g = G.create(roomOf(tag)); let mark = { ok: false, code: 'vault_locked' }; g.setMany([vaulted, { door: BP[0], resource: 'bp-given', to: [c(Z)], except: [] }], 'user'); g.markedBy('vault-use', (id, except) => (mark.ok ? { ...mark, set: g.set('vault-use', id, { to: vaulted.to, except }, 'user') } : mark)); const ask = [g.leavesOut([X]), g.leavesOut([W1, X]), g.leavesOut([Z]), g.leavesOut([Y])]; g.leaveOutAlong(X, Y); ask.push(g.leavesOut([Y])); g.leaveOutAlong(Y, Z); const from = (g.leftOutWaits(Z) || { from: null }).from; mark = { ok: true }; g.payLeftOut(); return [ask, from, holds(g, vaulted, Y), holds(g, vaulted, Z)]; };
    const hs = heirs('heirs'), hsRed = [heirs('heirs-red', MN.load('src/server/grants-store.js', anchored(gsText, 'names.some((n) => waits.has(String(n))) || ', '', 'what is owed is not looked at'), 'asks-the-rows-alone')), heirs('heirs-red-2', MN.load('src/server/grants-store.js', anchored(gsText, '...own.flatMap((n) => (waits.get(n) || { from: [] }).from), ', '', 'one step alone'), 'one-step-alone'))];
    ok(J(hs) === J([[true, true, false, false, true], [Y, X], true, true]) && ug.leavesOut([Z]) === true && hsRed[0][0][4] === false && hsRed[1][1] === null, 'left out of anything, or owed it, or the file cannot be read: yes; a grant alone, or no word at all: no. One that comes after another that is still owed is owed what that one is (RED twice: what is owed is not looked at; only the last one\'s name is asked about, and nothing is owed)', { hs, red: hsRed }); fs.rmSync(MN.dir, { recursive: true, force: true });
  }
  // THE REDS, each a copy with one piece taken out
  const MB = mutantCopies('grants-b9bf6', REPO);
  try {
    const gsrc = fs.readFileSync(path.join(REPO, 'src/grant-model.js'), 'utf8');
    const ADD = MB.load('src/grant-model.js', anchored(gsrc, "    : list.map((e) => (e && e.kind === 'conversation' && e.key === f ? (moved++, movedAs(e, t)) : e)));", "    : list.flatMap((e) => (e && e.kind === 'conversation' && e.key === f ? (moved++, [e, movedAs(e, t)]) : [e])));", 'move-as-add'), 'move-as-add');
    const rowAdd = { door: BP[0], resource: BP[1], to: [{ kind: 'conversation', key: X }], except: [] }, ra = ADD.moveConversationKey(rowAdd, X, Y);
    ok(ra.moved === 1 && ra.row.to.length === 2 && ra.row.to.some((e) => e.key === X), 'RED (the move as an ADD): the old id kept beside the new one — the count grows; the pure leg above would be red', ra);
    // (the live-original test is THE ONE VERDICT's since r11403 G3 — src/copied-from.js followVerdict; the grants' writer takes it as handed)
    const NOLIVE = MB.load('src/copied-from.js', anchored(fs.readFileSync(path.join(REPO, 'src/copied-from.js'), 'utf8'), "  if (live.some((s) => s.backendSessionId === oldId || s.claudeSessionId === oldId)) return { go: false, why: 'original lives' };\n", '', 'no-live-original'), 'no-live-original');
    const rl = seeded('red-orig'), evO = { session: { backendSessionId: X }, oldId: X, newId: Y, copy: true }, actO = new Map([['w-orig', { backendSessionId: X }]]);
    GS.followConversation(evO, { activeSessions: actO, store: rl.g, log: () => {}, verdict: NOLIVE.followVerdict(evO, actO) });
    ok(!verdicts(rl.g, X).browser && verdicts(rl.g, Y).browser, 'RED (the live-original test left out): the ORIGINAL loses its grant to the copy — the J2 legs above would be red');
    const NOMARK = MB.load('src/grant-model.js', anchored(gsrc, "  if (Object.values(ENTRY_FIELDS[row.door] || {}).includes('mac')) return { row, moved: 0 };\n", '', 'mark-rewritten'), 'mark-rewritten');
    const vr = NOMARK.moveConversationKey({ door: 'vault-use', resource: 'apikey:k9#main', to: [{ kind: 'conversation', key: X, mac: 'a'.repeat(64) }], except: [] }, X, Y);
    ok(vr.moved === 1 && vr.row.to[0].key === Y && vr.row.to[0].mac === 'a'.repeat(64), 'RED (the move walking the vault-use door): the member\'s id is rewritten under the vault\'s OLD mark — it would no longer verify; the K1 leg above would be red', vr);
    const xsrc = fs.readFileSync(path.join(REPO, PARSER.codex.replace(/^\.\.\//, '')), 'utf8');
    const EARLY = MB.load(PARSER.codex.replace(/^\.\.\//, ''), anchored(xsrc, "            session.backendSessionId = nextThreadId;\n            session.claudeSessionId = null;\n            changed = true;\n            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, nextThreadId, idVerdict);", "            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, nextThreadId, idVerdict);\n            session.backendSessionId = nextThreadId;\n            session.claudeSessionId = null;\n            changed = true;\n            void 0;", 'hook-before-adopt'), 'hook-before-adopt');
    const e2 = caseOf('codex', 'red-early', { modOver: EARLY });
    ok(e2.judged.length === 3 && e2.judged.every((k) => k === X), 'RED (the hook called BEFORE the parser adopts the new id): every re-judge of the landing reads the OLD id — the K2 legs above would be red', e2.judged);
    // r11397 b: the same planted red at the claude and the ACP parsers (the codex one stands above)
    const ksrc = fs.readFileSync(path.join(REPO, PARSER.claude.replace(/^\.\.\//, '')), 'utf8');
    const EARLYC = MB.load(PARSER.claude.replace(/^\.\.\//, ''), anchored(ksrc, "            session.backendSessionId = msg.session_id;\n            session.claudeSessionId = msg.session_id;\n            session._forkRequested = false; // adopt once, then stop watching\n            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.session_id, idVerdict);", "            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.session_id, idVerdict);\n            session.backendSessionId = msg.session_id;\n            session.claudeSessionId = msg.session_id;\n            session._forkRequested = false; // adopt once, then stop watching\n            void 0;", 'hook-before-adopt-claude'), 'hook-before-adopt-claude');
    const ec = caseOf('claude', 'red-early', { modOver: EARLYC });
    ok(ec.judged.length === 3 && ec.judged.every((k) => k === X), 'RED (claude: the hook called BEFORE the adoption): every re-judge of the landing reads the OLD id — the claude K2 leg above would be red', ec.judged);
    const asrc = fs.readFileSync(path.join(REPO, PARSER.acp.replace(/^\.\.\//, '')), 'utf8');
    const EARLYA = MB.load(PARSER.acp.replace(/^\.\.\//, ''), anchored(asrc, "              session.backendSessionId = msg.sessionId;\n              session.claudeSessionId = null;\n              changed = true;\n              if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.sessionId, idVerdict);", "              if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.sessionId, idVerdict);\n              session.backendSessionId = msg.sessionId;\n              session.claudeSessionId = null;\n              changed = true;\n              void 0;", 'hook-before-adopt-acp'), 'hook-before-adopt-acp');
    const ea = caseOf('acp', 'red-early', { modOver: EARLYA });
    ok(ea.judged.length === 3 && ea.judged.every((k) => k === X), 'RED (ACP: the hook called BEFORE the adoption): every re-judge of the landing reads the OLD id — the ACP K2 leg above would be red', ea.judged);
    const csrc = fs.readFileSync(path.join(REPO, 'src/copied-from.js'), 'utf8');
    const CFX = MB.load('src/copied-from.js', anchored(csrc, "  const copy = !(forkRequested && !session._forkAdopted);\n", "  const copy = true;\n", 'fork-as-copy-b9'), 'fork-as-copy-b9');
    const rf = seeded('red-fork');
    CFX.onIdChange((ev) => GS.followConversation(ev, { activeSessions: new Map(), store: rf.g, log: () => {} }));
    const fs0 = { backendSessionId: X }; const fv = CFX.noteIdChange(fs0, X, { forkRequested: true }); fs0.backendSessionId = F; CFX.idAdopted(fs0, X, F, fv);
    ok(!verdicts(rf.g, X).browser && verdicts(rf.g, F).browser, 'RED (a fork taken for a copy): the fork takes its SOURCE\'s grant — the J3 legs above would be red');
  } finally { try { fs.rmSync(MB.dir, { recursive: true, force: true }); } catch { } }
  // ── row B-9bf6, THE GROUP HALF (主开发 r11403 / r11407): a conversation keeps its Task Groups, its claims and its state across an id change
  console.log('\nrow B-9bf6, the group half (主开发 r11403 / r11407) — the Task Groups\' keys, the status record and the To-do items MOVE under the one verdict');
  {
    const { TaskGroupManager } = require('../src/task-groups.js');
    const { SessionStatusManager } = require('../src/session-status.js');
    const { UserTodoManager } = require('../src/user-todos.js');
    const keyOf = (s, id) => `${(s && s.backend) || 'claude'}:${id}`;   // server.js sessionStatusKey's form (createStore hands that function itself)
    // ONE world: two groups (A names the old key; B names the old AND the new key), the backlog's three keys, the Activity log's author,
    // a status record under each key (the OLD one written later), To-do items under the old key, one under the new key, one ABOUT it;
    // every listener of the four stores records, in order, what it reads at its call
    const world = (tag, { TG = TaskGroupManager, SS = SessionStatusManager, TD = UserTodoManager, pre = 'claude', heldGroups = false, heldTodos = false, writer = null, list = false } = {}) => {
      const kX = `${pre}:${X}`, kY = `${pre}:${Y}`, kO = `${pre}:conv-other-9`;
      const dir = path.join(ROOT, 'b9bf6-g2-' + tag); fs.mkdirSync(dir, { recursive: true });
      const ev = [], frames = [];
      const { g } = seeded('groups-' + tag), ids = list ? require('../src/server/id-changes-store.js').create({ dataDir: dir, log() { } }) : null;   // row B-f2a0: the list of the changed ids
      let fan = null;
      const tasks = new TG({ ...(writer ? { writer } : {}), idChanges: ids, dataDir: dir, onChange: (ch) => { ev.push(['groups', verdicts(g, Y).browser]); if (fan) fan.note(ch && ch.ids); }, readUserState: () => ({}), getSetting: () => undefined, isPathShadowed: () => false });
      fan = require('../src/server/task-fanout.js').create({ list: () => tasks.list(), send: (json) => frames.push(json), setTimer: () => 0, clearTimer: () => {} });
      const A = tasks.create({ title: 'Group A b9', sessions: [kX, kO] }).id, B = tasks.create({ title: 'Group B b9', sessions: [kX, kY] }).id;
      tasks.addProgress(A, { note: 'a line by the conversation', session: kX }); tasks.addProgress(A, { note: 'another', session: kX }); tasks.addProgress(A, { note: 'a peer line', session: kO });
      tasks._state.tasks[A].backlog.push({ id: 'b-1', text: 'claimed', status: 'open', claimedBy: [kX], addedBy: kX },
        { id: 'b-2', text: 'both', status: 'done', claimedBy: [kX, kY], addedBy: 'user', resolvedBy: kX }, { id: 'b-3', text: 'not its', status: 'open', claimedBy: [kO], addedBy: kO });
      const ss = new SS({ idChanges: ids, dataDir: dir, onChange: (statuses, extra) => ev.push(['status', { keys: Object.keys(statuses || {}), removed: (extra && extra.sync && extra.sync.removed) || [] }]) });
      ss._state.statuses[kY] = { state: 'working', urgency: null, reason: 'older, under the new key', setBy: 'agent', at: 1000, pendingNotices: [{ kind: 'status-override', text: 'owed to the new key' }] };
      ss._state.statuses[kX] = { state: 'blocked', urgency: 'high', reason: 'newer, under the old key', setBy: 'agent', at: 2000, pendingNotices: [{ kind: 'status-override', text: 'owed to the old key' }] };
      ss._state.history = { [kX]: [{ state: 'blocked', at: 2000 }], [kY]: [{ state: 'working', at: 1000 }] };
      const td = new TD({ idChanges: ids, dataDir: dir, onChange: (todos) => ev.push(['todos', J(todos)]) });
      td.add(kX, { text: 'an ask of the conversation', origin: 'agent' }); td.add(kY, { text: 'an ask already under the new key', origin: 'agent' }); td.add(kO, { text: 'an ask about it', about: kX, origin: 'agent' });
      g.onChange(() => ev.push(['grants', (tasks.groupsForSession({ sessionKey: kY }) || []).map((t) => t.id)]));   // what a grants listener reads: the groups of the NEW key
      const landed = () => require('../src/store-writer.js').storeWriter().flushSync(['task-groups.json', 'user-todos.json'].map((f) => path.join(dir, f))); if (list) landed();   // (what the two read again at their lift: before the hold, which keeps a store from its file)
      if (heldGroups) tasks._unread = { code: 'EIO', why: 'a planted hold' };
      if (heldTodos) td._unread = { code: 'EIO', file: 'user-todos.json' };
      fan.flush(); frames.length = 0;   // the seeding's own frame is not this change's
      const s = { mode: 'chat', backend: pre === 'claude' ? undefined : pre, backendSessionId: Y, claudeSessionId: pre === 'claude' ? Y : null };
      ev.length = 0;
      return { dir, ids, landed, kX, kY, kO, A, B, g: ids ? { followIds: () => ({ ok: true, moved: [] }) } : g, tasks, ss, td, ev, frames, fan, s, act: new Map([['w-b9g-' + tag, s]]), lines: [] };
    };
    const follow = (w, mod = TGW, over = {}) => mod.followIdChange({ session: w.s, oldId: X, newId: Y, copy: true, ...over.ev }, { activeSessions: over.act || w.act, changes: w.ids, grants: w.g, tasks: w.tasks, sessionStatus: 'ss' in over ? over.ss : w.ss, userTodos: w.td, keyOf, log: (l) => w.lines.push(l) });
    const w = world('main'), res = follow(w);
    const tA = w.tasks._state.tasks[w.A], tB = w.tasks._state.tasks[w.B], bl = Object.fromEntries(tA.backlog.map((b) => [b.id, b]));
    const grantsReads = w.ev.filter((e) => e[0] === 'grants'), groupsTold = w.ev.filter((e) => e[0] === 'groups');
    const firstGroups = w.ev.findIndex((e) => e[0] === 'groups'), lastGrants = w.ev.map((e) => e[0]).lastIndexOf('grants');
    // G2
    ok(grantsReads.length === 3 && grantsReads.every((e) => e[1].includes(w.A) && e[1].includes(w.B)) && groupsTold.length === 1 && groupsTold[0][1] === true && firstGroups > lastGrants,
      'G2: the membership moves BEFORE anything is re-judged — every grants listener (one a moved row: three) reads the groups of the NEW key with both groups in it; the groups\' own listeners are told once, AFTER the grants\' landing, and read the grant already moved', w.ev);
    // G4, the groups file whole
    ok(J(tA.sessions) === J([w.kY, w.kO]) && J(tB.sessions) === J([w.kY]) && J(bl['b-1'].claimedBy) === J([w.kY]) && bl['b-1'].addedBy === w.kY
      && J(bl['b-2'].claimedBy) === J([w.kY]) && bl['b-2'].resolvedBy === w.kY && bl['b-2'].addedBy === 'user' && J(bl['b-3'].claimedBy) === J([w.kO]) && bl['b-3'].addedBy === w.kO
      && J(tA.progress.map((p) => p.session)) === J([w.kY, w.kY, w.kO]) && res.moved.memberships === 2 && res.moved.backlog === 2 && res.moved.log === 2
      && !(w.tasks.groupsForSession({ sessionKey: w.kX }) || []).length && J((w.tasks.groupsForSession({ sessionKey: w.kY }) || []).map((t) => t.id).sort()) === J([w.A, w.B].sort()),
      'G4 (a): the groups file WHOLE — members, the backlog\'s claimedBy, addedBy and resolvedBy, the log\'s author — names the NEW key; a list that already held it keeps ONE entry; nothing of another conversation moves', { tA: tA.sessions, tB: tB.sessions, bl, res });
    // G4, the status record: the newer written one wins, the other's notices ride with it
    const stY = w.ss.get(w.kY);
    ok(!!stY && stY.reason === 'newer, under the old key' && J((stY.pendingNotices || []).map((n) => n.text)) === J(['owed to the new key', 'owed to the old key']) && w.ss.get(w.kX) === null
      && J(w.ss.history(w.kY).map((h) => h.at)) === J([1000, 2000]) && res.moved.status === 1,
      'G4 (b): the status record — the NEWER written one (its at) is the status under the new key, the other\'s queued notices ride with it, the histories merge in time order, the old key holds nothing', { stY, hist: w.ss.history(w.kY) });
    // G4, the To-do items: each its own row
    const items = w.td._state.items;
    ok(items.filter((i) => i.sessionKey === w.kY).length === 2 && !items.some((i) => i.sessionKey === w.kX || i.about === w.kX) && items.some((i) => i.sessionKey === w.kO && i.about === w.kY)
      && items.find((i) => i.text === 'an ask already under the new key').sessionKey === w.kY && res.moved.todo === 2,
      'G4 (c): the To-do items — each its own row: the old key\'s item and the one ABOUT the conversation name the new key, the item already under the new key is never written over', items.map((i) => [i.sessionKey, i.about || null, i.text]));
    // G6, the frames every page is sent
    w.fan.flush();
    const stF = w.ev.find((e) => e[0] === 'status'), tdF = w.ev.find((e) => e[0] === 'todos');
    const fr = (() => { try { return JSON.parse(w.frames[0] || '{}'); } catch { return {}; } })(), chOf = (id) => ((fr.changed || []).find((c) => c && c.id === id) || {}).patch || {};   // a change = {id, updatedAt, contentUpdatedAt, counts, patch} (src/task-delta.js groupChange)
    const chA = chOf(w.A), chB = chOf(w.B);   // the board's delta: the members a page adds (sessions) and the ones it drops (sessionsRemoved)
    ok(w.frames.length === 1 && (chA.sessions || []).includes(w.kY) && (chA.sessionsRemoved || []).includes(w.kX) && (chB.sessionsRemoved || []).includes(w.kX) && !(chB.sessions || []).includes(w.kX)
      && !(chA.sessions || []).includes(w.kX) && !!stF && stF[1].keys.includes(w.kY) && stF[1].removed.includes(w.kX) && !!tdF && tdF[1].includes(w.kY) && !tdF[1].includes(w.kX),
      'G6: every page sees it live — the board\'s delta frame adds the new key to each group and drops the old one (a group that already held the new key only drops), the status broadcast carries the new key\'s record and names the old one removed, the To-do snapshot names the new key', { chA: { add: chA.sessions, drop: chA.sessionsRemoved }, chB: { add: chB.sessions, drop: chB.sessionsRemoved }, stF, tdNew: !!tdF && tdF[1].includes(w.kY), tdOld: !!tdF && tdF[1].includes(w.kX) });
    // THE JOURNAL LINE (r11407): one a change, counts only, ids masked, never a name or a path
    const jl = w.lines.filter((l) => l.startsWith('[id-change]'));
    ok(jl.length === 1 && jl[0].includes(X) && jl[0].includes(Y) && jl[0].includes(' copy:') && ['2 group memberships', '2 backlog rows', '2 log lines', '3 grant rows', '1 status records', '2 To-do items'].every((c) => jl[0].includes(c))
      && !jl[0].includes('not moved') && !/Group A|\//.test(jl[0]),
      'r11407: ONE journal line at the change — the old id, the new id, copy, what moved as counts; no name, no path', w.lines);
    // G3: one verdict, each writer in its own guard
    const skips = [['fork', { ev: { copy: false } }, 'a fork is a new conversation'], ['orig', { act: (wx) => new Map([...wx.act, ['w-orig', { backendSessionId: X }]]) }, 'the original still runs on this hub'],
      ['held', { act: (wx) => new Map([...wx.act, ['w-held', { backendSessionId: Y }]]) }, 'another live conversation holds its new id']].map(([tag, o, words]) => {
      const wx = world('skip-' + tag), r = follow(wx, TGW, { ev: o.ev, act: o.act ? o.act(wx) : null });
      return { tag, moved: J(wx.tasks._state.tasks[wx.A].sessions) !== J([wx.kX, wx.kO]) || !wx.ss.get(wx.kX) || !wx.td._state.items.some((i) => i.sessionKey === wx.kX) || verdicts(wx.g, Y).browser, said: wx.lines.filter((l) => l.startsWith('[id-change]') && l.includes('nothing moved: ' + words)).length, r };
    });
    ok(skips.every((x) => !x.moved && x.said === 1), 'G3: ONE verdict for every store — a fork, a copy beside its living original, a new id another live conversation holds: NOTHING moves in any store (groups, grants, status, To-do), said in the one line with why', skips);
    const wh = world('held-groups', { heldGroups: true }); follow(wh);
    const whl = wh.lines.find((l) => l.startsWith('[id-change]')) || '';
    const wt = world('throw-status'); follow(wt, TGW, { ss: { rekey() { throw Object.assign(new Error('boom'), { code: 'EBOOM' }); } } });
    const wtl = wt.lines.find((l) => l.startsWith('[id-change]')) || '';
    const wq = world('held-status'); wq.ss._hold.held = () => true; follow(wq);
    const wql = wq.lines.find((l) => l.startsWith('[id-change]')) || '';
    ok(J(wh.tasks._state.tasks[wh.A].sessions) === J([wh.kX, wh.kO]) && verdicts(wh.g, Y).browser && wh.ss.get(wh.kY).reason === 'newer, under the old key' && whl.includes('not moved: Task Groups (TASK_GROUPS_UNREAD')
      && J(wt.tasks._state.tasks[wt.A].sessions) === J([wt.kY, wt.kO]) && wt.td._state.items.filter((i) => i.sessionKey === wt.kY).length === 2 && wtl.includes('status (EBOOM)')
      && !!wq.ss.get(wq.kX) && wql.includes('status (held)') && J(wq.tasks._state.tasks[wq.A].sessions) === J([wq.kY, wq.kO]),
      'G3/G5: each writer in its OWN guard — a held Task Groups store moves nothing of its own and stops no other (grants, status, To-do moved); a status writer that throws or is held stops nothing either; each said once in the line by its code', { whl, wtl, wql });
    // the hook INSTALLED where every store is held (createStore), the key form THE key function's; the stream engine installs none
    const wsrc = fs.readFileSync(path.join(REPO, 'src/server/task-groups-wiring.js'), 'utf8'), sso = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
    ok(/require\('\.\.\/copied-from\.js'\)\.onIdChange\(\(ev\) => followIdChange\(ev, \{ activeSessions, grants:/.test(wsrc) && wsrc.includes("keyOf: typeof sessionStatusKey === 'function' ? (s, id) => sessionStatusKey({ backend: s && s.backend, backendSessionId: id }, '')") && !sso.includes('onIdChange'),
      'G3/G7: ONE hook — installed by createStore (the one place holding the groups, the grants, the status and the To-do stores), its keys made by THE key function (a paired machine\'s conversation in the same form); the stream engine installs none');
    // the REAL parsers driven, every store wired (a paired machine's conversation is parsed by the same three)
    const real = Object.keys(PARSER).map((kind) => {
      const wr = world('real-' + kind, { pre: kind === 'acp' ? 'opencode' : kind });
      CF.onIdChange((ev) => TGW.followIdChange(ev, { activeSessions: wr.act, grants: wr.g, tasks: wr.tasks, sessionStatus: wr.ss, userTodos: wr.td, keyOf, log: (l) => wr.lines.push(l) }));
      try { wr.act.clear(); drive(kind, sessionOf(kind, X), [Y], wr.act, 'groups-real'); } finally { CF.onIdChange(null); }
      return { kind, groups: (wr.tasks.groupsForSession({ sessionKey: wr.kY }) || []).length, status: !!wr.ss.get(wr.kY) && !wr.ss.get(wr.kX), lines: wr.lines.filter((l) => l.startsWith('[id-change]')).length };
    });
    ok(real.every((r) => r.groups === 2 && r.status && r.lines === 1), 'G7 (the REAL parsers, claude / codex / ACP): a re-mint moves the groups and the status under the backend\'s own key form, one journal line each', real);

    // ── r11427, the round's shoulds (the follow) ──
    // (1) THE STATUS MERGE, both directions, the tie, a record with no state, the queue's one-a-kind rule; (5) the webui road gets it too
    const ssRoot = path.join(ROOT, 'b9bf6-g2-merge'); fs.mkdirSync(ssRoot, { recursive: true });
    const recOf = (state, at, notices = []) => ({ state, urgency: null, reason: `${state}@${at}`, setBy: 'agent', at, pendingNotices: notices });
    const nt = (kind, text, at) => ({ kind, text, at });
    const mergeOf = (fromRec, toRec, { SS = SessionStatusManager, fk = 'claude:m-old', tk = 'claude:m-new' } = {}) => {
      const m = new SS({ dataDir: fs.mkdtempSync(path.join(ssRoot, 'm-')) }); m._state.statuses[fk] = fromRec; if (toRec) m._state.statuses[tk] = toRec;
      const moved = m.rekey(fk, tk), r = m.get(tk) || {};
      return { moved, reason: r.reason, texts: (r.pendingNotices || []).map((n) => n.text), oldGone: m.get(fk) === null };
    };
    const MERGE = (SS = SessionStatusManager) => ({
      oldNewer: mergeOf(recOf('blocked', 2000), recOf('working', 1000), { SS }),
      newNewer: mergeOf(recOf('blocked', 1000, [nt('status-override', 'from the old key', 1000)]), recOf('working', 2000), { SS }),
      tie: mergeOf(recOf('blocked', 1500), recOf('working', 1500), { SS }),
      bareNew: mergeOf(recOf('working', 1000), recOf(null, 3000, [nt('status-override', 'a notice alone', 3000)]), { SS }),
      bareOld: mergeOf(recOf(null, 3000, [nt('status-override', 'a notice alone', 3000)]), recOf('working', 1000), { SS }),
      oneKind: mergeOf(recOf('working', 2000, [nt('browser-download-folder', 'newer', 2000)]), recOf('working', 1000, [nt('browser-download-folder', 'older', 1000), nt('status-override', 'kept', 1100)]), { SS }),
      webui: mergeOf(recOf('working', 2000), recOf('blocked', 1000), { SS, fk: 'webui:w-g2', tk: 'claude:m-real' }),
    });
    const mg = MERGE();
    ok(mg.oldNewer.reason === 'blocked@2000' && mg.newNewer.reason === 'working@2000' && J(mg.newNewer.texts) === J(['from the old key']) && mg.tie.reason === 'working@1500'
      && Object.values(mg).every((x) => x.moved === 1 && x.oldGone),
      'r11427 (1): the status merge in BOTH directions and the tie — the newer written record is the status (a tie keeps the new key\'s), the loser\'s notices ride with it, the old key holds nothing', mg);
    ok(mg.bareNew.reason === 'working@1000' && J(mg.bareNew.texts) === J(['a notice alone']) && mg.bareOld.reason === 'working@1000' && J(mg.bareOld.texts) === J(['a notice alone']),
      'r11427 (1): a record with NO state (a notice alone) never beats one that has a state, whichever is newer — its notice rides with the status', { bareNew: mg.bareNew, bareOld: mg.bareOld });
    ok(J(mg.oneKind.texts) === J(['kept', 'newer']), 'r11427 (1): the merged notices keep the queue\'s one-a-kind rule (one notice a ONE-STATE kind, the newest: never told twice), in time order', mg.oneKind);
    ok(mg.webui.reason === 'working@2000', 'r11427 (5): the webui road\'s rekey (src/agent-routes/status.js) gets the same rule — a newer placeholder record wins over an older one under the real key, where the real key\'s was kept before', mg.webui);
    // (2) A STORE HELD AT THE CHANGE moves at its OWN lift, once: the Task Groups and the To-do list, each as its file reads again (row B-f2a0: by the list of the changed ids; the grants' own legs: test-id-changes)
    const wl = world('lift', { heldGroups: true, heldTodos: true, list: true }), lifts = async () => { for (const x of [wl.tasks, wl.td]) await x.readAgain(); };
    follow(wl);
    const before = { groups: J(wl.tasks._state.tasks[wl.A].sessions), todoOld: wl.td._state.items.filter((i) => i.sessionKey === wl.kX).length, line: wl.lines.find((l) => l.startsWith('[id-change]')) || '' };
    await lifts(); const liftLines = wl.lines.filter((l) => l.includes('read again')), once = J([wl.tasks._state.tasks, wl.td._state.items]);
    wl.landed(); wl.tasks._unread = { code: 'EIO', why: 'a planted hold' }; wl.td._unread = { code: 'EIO', file: 'user-todos.json' }; await lifts();   // a SECOND hold and lift moves nothing more
    ok(before.groups === J([wl.kX, wl.kO]) && before.todoOld === 1 && before.line.includes('Task Groups (TASK_GROUPS_UNREAD, moves when it reads)') && before.line.includes('To-do (todos-unread, moves when it reads)')
      && J(wl.tasks._state.tasks[wl.A].sessions) === J([wl.kY, wl.kO]) && !wl.td._state.items.some((i) => i.sessionKey === wl.kX || i.about === wl.kX)
      && liftLines.length === 2 && liftLines.some((l) => l.includes('once the Task Groups read again, moved 2 group memberships')) && liftLines.some((l) => l.includes('once the To-do list read again, moved 2 To-do items'))
      && wl.lines.filter((l) => l.includes('read again')).length === 2 && !(wl.tasks._liftHooks || new Set()).size && J([wl.tasks._state.tasks, wl.td._state.items]) === once,
      'r11427 (2): a Task Groups store and a To-do list HELD at the change keep the old key then and MOVE AT THEIR OWN LIFT, once — one more journal line each; a second lift moves nothing', { before, liftLines, lines: wl.lines });
    // (6) A FAILED GROUPS WRITE: the move stays in memory (the store's law), the writer keeps it owed, the store says it ONCE; the others moved
    const failer = { failing: false, owed: new Map() };
    failer.dirty = (f, o) => { failer.owed.set(f, o); };
    failer.durable = (f, o) => { if (o && typeof o.answer === 'function') o.answer(!failer.failing); return Promise.resolve(!failer.failing); };
    failer.pending = (f) => failer.owed.has(f);
    failer.flushSync = (files) => {
      const left = [];
      for (const f of (files || [...failer.owed.keys()])) {
        const o = failer.owed.get(f); if (!o) continue;
        if (failer.failing) { left.push({ file: f, why: 'EIO' }); if (o.onWritten) o.onWritten(false, Object.assign(new Error('planted'), { code: 'EIO' })); continue; }
        const body = o.produce(); if (body != null) fs.writeFileSync(f, body); failer.owed.delete(f); if (o.onWritten) o.onWritten(true);
      }
      return { left, deferred: false };
    };
    const wf = world('failwrite', { writer: failer }); failer.failing = true;
    const warned = [], cw = console.warn; console.warn = (...a) => warned.push(a.join(' '));
    try { follow(wf); failer.flushSync([wf.tasks._file]); failer.flushSync([wf.tasks._file]); } finally { console.warn = cw; }
    const notWritten = warned.filter((l) => l.includes('task-groups.json not written'));
    ok(J(wf.tasks._state.tasks[wf.A].sessions) === J([wf.kY, wf.kO]) && failer.owed.has(wf.tasks._file) && notWritten.length === 1 && notWritten[0].includes('EIO')
      && (wf.lines.find((l) => l.startsWith('[id-change]')) || '').includes('2 group memberships') && !!wf.ss.get(wf.kY) && verdicts(wf.g, Y).browser,
      'r11427 (6): a groups write that FAILS keeps the move in memory and owed to the writer, said ONCE by the store over two failed tries; the grants and the status moved', { notWritten, owed: failer.owed.size });
    // THE REDS, each a copy with one piece taken out
    const MG = mutantCopies('grants-b9bf6-groups', REPO);
    try {
      const tglAt = wsrc.indexOf('    if (tasks && from && to) {\n'), TGL = wsrc.slice(tglAt, wsrc.indexOf("    try {\n      const r = require('./grants-store.js').followConversation", tglAt));   // the groups' whole branch (r11427: its lift road inside)
      const GRE = "    } catch (err) { notMoved.push(`grants (${codeOf(err)})`); }\n";
      const AFTER = MG.load('src/server/task-groups-wiring.js', anchored(anchored(wsrc, TGL, '', 'groups-after-grants'), GRE, GRE + TGL, 'groups-after-grants'), 'groups-after-grants');
      const ra = world('red-after'); follow(ra, AFTER);
      ok(ra.ev.filter((e) => e[0] === 'grants').every((e) => !e[1].includes(ra.A)), 'RED (the groups moved AFTER the grants\' landing): every grants listener reads the new key in NO group — the G2 leg above would be red', ra.ev);
      const EARLY = MG.load('src/server/task-groups-wiring.js', anchored(wsrc, 'n.left = g.left || 0; }\n      catch (err) {', 'n.left = g.left || 0; g.tell(); }\n      catch (err) {', 'groups-told-early'), 'groups-told-early');
      const re = world('red-early'); follow(re, EARLY);
      ok(!!re.ev[0] && re.ev[0][0] === 'groups' && re.ev[0][1] === false, 'RED (the groups\' listeners told BEFORE the grants\' landing): they judge the conversation under its new id while its grant still names the old one — the G2 leg above would be red', re.ev);
      const BARE = MG.load('src/server/task-groups-wiring.js', anchored(wsrc, TGL, "    if (tasks && from && to) { g = tasks.rekeyConversation(from, to); n.memberships = g.memberships; n.backlog = g.backlog; n.log = g.log; }\n", 'unguarded'), 'unguarded');
      const rb = world('red-bare', { heldGroups: true }); let threw = false; try { follow(rb, BARE); } catch { threw = true; }
      ok(threw && !verdicts(rb.g, Y).browser && !!rb.ss.get(rb.kX), 'RED (a writer without its own guard): a held Task Groups store stops the grants, the status and the To-do — the G3 leg above would be red');
      const tgsrc = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8');
      const ADDG = MG.load('src/task-groups.js', anchored(tgsrc, '(list.includes(to) ? list.filter((k) => k !== f) : list.map((k) => (k === f ? to : k)))', 'list.map((k) => (k === f ? to : k))', 'groups-added'), 'groups-added');
      const rg = world('red-added', { TG: ADDG.TaskGroupManager }); follow(rg);
      ok(J(rg.tasks._state.tasks[rg.B].sessions) === J([rg.kY, rg.kY]), 'RED (moved as ADDED): a group that already listed the new key lists it twice — the G4 (a) leg above would be red', rg.tasks._state.tasks[rg.B].sessions);
      const sssrc = fs.readFileSync(path.join(REPO, 'src/session-status.js'), 'utf8');
      const BLIND = MG.load('src/session-status.js', anchored(sssrc, 'const all = [lose, win].flatMap(', 'const all = [win].flatMap(', 'notices-dropped'), 'notices-dropped');
      const rs = world('red-blind', { SS: BLIND.SessionStatusManager }); follow(rs);
      ok(!((rs.ss.get(rs.kY) || {}).pendingNotices || []).some((n) => n.text === 'owed to the new key'), 'RED (the older record dropped whole): the notice queued under the new key is lost — the G4 (b) leg above would be red', rs.ss.get(rs.kY));
      const MUTE = MG.load('src/server/task-groups-wiring.js', anchored(wsrc, "    if (g) { try { g.tell(); } catch { /* a listener's own throw — the store's _notify keeps its own */ } }\n", '', 'never-told'), 'never-told');
      const rm = world('red-mute'); follow(rm, MUTE); rm.fan.flush();
      ok(!rm.frames.length && !rm.ev.some((e) => e[0] === 'groups'), 'RED (the groups\' listeners never told): no page is sent the board\'s change — the G6 leg above would be red', rm.ev);
      // r11427's reds
      const NOSTATE = MG.load('src/session-status.js', anchored(sssrc, 'const [win, lose] = stated(from) !== stated(to) ? (stated(from) ? [from, to] : [to, from]) : ((Number(from.at) || 0) > (Number(to.at) || 0) ? [from, to] : [to, from]);', 'const [win, lose] = (Number(from.at) || 0) > (Number(to.at) || 0) ? [from, to] : [to, from];', 'notice-beats-status'), 'notice-beats-status');   // stale-pins: kept — the red's planted form is the rule this follow replaced
      const mn = MERGE(NOSTATE.SessionStatusManager);
      ok(mn.bareNew.reason === 'null@3000', 'RED (the newer record wins even with no state): a notice alone beats the status — the r11427 (1) state leg above would be red', mn.bareNew);
      const SWAP = MG.load('src/session-status.js', anchored(sssrc, '((Number(from.at) || 0) > (Number(to.at) || 0) ? [from, to] : [to, from])', '((Number(from.at) || 0) < (Number(to.at) || 0) ? [from, to] : [to, from])', 'older-wins'), 'older-wins');
      const ms = MERGE(SWAP.SessionStatusManager);
      ok(ms.oldNewer.reason === 'working@1000' && ms.newNewer.reason === 'blocked@1000', 'RED (the comparison swapped): the OLDER record wins in both directions — the r11427 (1) direction leg above would be red', { oldNewer: ms.oldNewer, newNewer: ms.newNewer });
      const TWICE = MG.load('src/session-status.js', anchored(sssrc, "const owed = all.filter((n, i) => !(n && ONE_STATE_KINDS.has(n.kind)) || !all.slice(i + 1).some((m) => m && m.kind === n.kind));", 'const owed = all;', 'one-kind-twice'), 'one-kind-twice');
      const mt = MERGE(TWICE.SessionStatusManager);
      ok(J(mt.oneKind.texts) === J(['older', 'kept', 'newer']), 'RED (the one-a-kind rule left out of the merge): a ONE-STATE notice is queued twice — the r11427 (1) queue leg above would be red', mt.oneKind);
      const tdsrc = fs.readFileSync(path.join(REPO, 'src/user-todos.js'), 'utf8');
      const NOABOUT = MG.load('src/user-todos.js', anchored(tdsrc, "      if (i.about === fromKey) { i.about = toKey; m = true; } // lane chat-needs-you-card: the conversation it addresses moves with it\n", '', 'about-left'), 'about-left');
      const ra2 = world('red-about', { TD: NOABOUT.UserTodoManager }); follow(ra2);
      ok(ra2.td._state.items.some((i) => i.about === ra2.kX), 'RED (the about field left out of the To-do rekey): the item ABOUT the conversation still names the old key — the G4 (c) leg above would be red');
      const OVER = MG.load('src/user-todos.js', anchored(tdsrc, '    let moved = 0;\n    for (const i of this._state.items) {', '    let moved = 0;\n    this._state.items = this._state.items.filter((i) => i.sessionKey !== toKey);\n    for (const i of this._state.items) {', 'todo-overwritten'), 'todo-overwritten');
      const ro = world('red-over', { TD: OVER.UserTodoManager }); follow(ro);
      ok(!ro.td._state.items.some((i) => i.text === 'an ask already under the new key'), 'RED (an item already under the new key written over): the person\'s item is lost — the G4 (c) leg above would be red');
      const TWO = MG.load('src/server/task-groups-wiring.js', anchored(wsrc, "  try { log(`${head}: ${words}`); } catch { /* said nowhere */ }\n", "  try { log(`${head}: ${words}`); } catch { /* said nowhere */ }\n  try { log(`${head}: ${words}`); } catch { /* said nowhere */ }\n", 'line-twice'), 'line-twice');
      const r2 = world('red-twice'); follow(r2, TWO);
      ok(r2.lines.filter((l) => l.startsWith('[id-change]')).length === 2, 'RED (the journal line said twice): the r11407 one-line leg above would be red', r2.lines);
    } finally { try { fs.rmSync(MG.dir, { recursive: true, force: true }); } catch { } }
  }
}

console.log(fail ? `FAILED (${pass} passed, ${fail} failed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
