#!/usr/bin/env node
// test-host-rename — THE MACHINE RENAME's U2 (lane nl-mounts, 主开发 r11346; the owner's ask of 2026-12-12): ONE store act of a
// machine's NAME, the person's door told as the add and the remove doors tell, the agents' resolver and the pairing words, the page's
// control; ITS FOLLOW (主开发 r11541 G1–G10): a former name before the part match through the REAL road, THE one name rule
// (src/machine-name.js: folded taken, hidden / direction characters, no slash, back slash or tilde — at the rename, the add and the
// import), a former name reused said and dropped, every page reading the list again, the windows retitled, the legs with their reds.
// FAST, in-process: the REAL HostManager in a scratch dir, the REAL route handler (src/server/exit-routes.js) on a stand-in app, the
// REAL exit proxy and MachineMounts, each law with its RED (a copy through anchored()). Run: node scripts/test-host-rename.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const MC = mutantCopies('host-rename', REPO);
const ROOT = scratchDir('host-rename');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const HOSTS_SRC = read('src/hosts.js'), ROUTES_SRC = read('src/server/exit-routes.js'), REACH_SRC = read('src/exit-reach.js'), PROXY_SRC = read('src/exit-proxy.js'), MM_SRC = read('src/machine-mounts.js'), MN_SRC = read('src/machine-name.js');
let n = 0;
const storeOf = (HM) => { const d = path.join(ROOT, 'h' + (++n)); fs.mkdirSync(d, { recursive: true }); return new HM({ dataDir: d }); };
const codeOf = (fn) => { try { fn(); return null; } catch (e) { return (e && e.code) || 'threw'; } };
const without = (r) => JSON.stringify({ ...r, name: undefined, renamedFrom: undefined });
const holdIt = (H) => { const f = { file: 'hosts.json', code: 'EACCES', since: 1 }; H._hold = { held: () => f, words: () => H._heldWords(f), writable: () => false, refuse: (what) => { throw H._heldError(what); } }; };

console.log('— ① the store: ONE act of a name, the same for an ssh machine and a paired one —');
const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
const MN = require(path.join(REPO, 'src/machine-name.js'));
{
  const hm = storeOf(HostManager);
  const a = hm.add({ name: 'Mac', user: 'u', host: 'mac.local', port: 22 });
  hm.add({ name: 'Box', user: 'u', host: 'box.local', port: 22 });
  const d = hm.setDialToken('pi4', 'c'.repeat(64), { name: 'pi4' });
  const before = without(hm.get(a)), dBefore = without(hm.get(d));
  const r = hm.renameMachine(a, '  Work Mac  ');
  const after = hm.get(a);
  ok(r.changed === true && r.from === 'Mac' && r.to === 'Work Mac' && after.name === 'Work Mac' && without(after) === before && after.renamedFrom.length === 1 && after.renamedFrom[0].name === 'Mac',
    'U2: an ssh machine renamed — only its name moves (trimmed), the old name kept as a former name, every other field byte-equal', { r, after });
  const rd = hm.renameMachine(d, 'Garage Pi');
  ok(rd.changed === true && hm.get(d).name === 'Garage Pi' && hm.get(d).id === d && hm.get(d).deviceId === 'pi4' && without(hm.get(d)) === dBefore,
    'U2: a paired device renamed by the SAME act — its record id and its device id stay', hm.get(d));
  ok(codeOf(() => hm.renameMachine(a, 'Box')) === 'host-name-taken' && codeOf(() => hm.renameMachine(a, 'Garage Pi')) === 'host-name-taken' && hm.get(a).name === 'Work Mac',
    'U2: a name another record holds — an ssh one or a paired one — is refused by name (host-name-taken), nothing changed');
  ok(codeOf(() => hm.renameMachine(a, '   ')) === 'host-name-empty' && codeOf(() => hm.renameMachine(a, 'x'.repeat(61))) === 'host-name-long' && codeOf(() => hm.renameMachine(a, 'a\u0007b')) === 'host-name-bad' && codeOf(() => hm.renameMachine('host-nope', 'Q')) === 'host_not_found' && hm.get(a).name === 'Work Mac',
    'U2: an empty name, one past 60 characters, a control character, a machine the list does not hold — each refused by its code, nothing changed');
  // its follow G2 (r11541): TAKEN compares without case and folded; hidden and direction characters refused by name; G6: a name that is not text
  ok(codeOf(() => hm.renameMachine(a, 'box')) === 'host-name-taken' && codeOf(() => hm.renameMachine(a, '\uff22\uff4f\uff58')) === 'host-name-taken' && codeOf(() => hm.renameMachine(a, 'GARAGE PI')) === 'host-name-taken' && hm.get(a).name === 'Work Mac',
    'G2: «box» beside «Box», a full-width «Box», «GARAGE PI» beside «Garage Pi» — one name to a person and to the resolver: refused (host-name-taken), nothing changed');
  ok(codeOf(() => hm.renameMachine(a, 'Lab\u202eone')) === 'host-name-hidden' && codeOf(() => hm.renameMachine(a, 'La\u200bb')) === 'host-name-hidden' && codeOf(() => hm.renameMachine(a, 'Lab\u2066x')) === 'host-name-hidden' && hm.get(a).name === 'Work Mac',
    'G2: a direction override, a zero-width space, a direction isolate — refused by name (host-name-hidden, the house set src/hidden-chars.js), nothing changed');
  ok(codeOf(() => hm.renameMachine(a, 42)) === 'host-name-not-text' && codeOf(() => hm.renameMachine(a, { name: 'x' })) === 'host-name-not-text' && codeOf(() => hm.renameMachine(a, ['Box'])) === 'host-name-not-text' && hm.get(a).name === 'Work Mac',
    'G6: a name that is not text (a number, an object, a list) is refused by name (host-name-not-text) — never its String()');
  ok(hm.renameMachine(a, 'WORK MAC').changed === true && hm.get(a).name === 'WORK MAC' && hm.renameMachine(a, 'Work Mac').changed === true, 'G2: a machine\'s OWN name in another case is its own (a rename, never «taken»)');
  ok(hm.renameMachine(a, 'Work Mac').changed === false && hm.get(a).renamedFrom.length === 2 && hm.get(a).renamedFrom.map((f) => f.name).join() === 'Mac,WORK MAC', 'U2: the same name changes nothing (no former name added)', hm.get(a).renamedFrom);
  for (const nm of ['N1', 'N2', 'N3', 'N4', 'N5', 'N6']) hm.renameMachine(a, nm);
  ok(hm.get(a).renamedFrom.length === HostManager.RENAMED_KEEP && hm.get(a).renamedFrom[HostManager.RENAMED_KEEP - 1].name === 'N5', 'U2: the former names are bounded (the last RENAMED_KEEP)', hm.get(a).renamedFrom);
  ok((await hm.persisted()) === true && JSON.parse(fs.readFileSync(hm._file, 'utf8')).hosts.find((x) => x.id === a).name === 'N6', 'U2: the act goes through the store\'s one writer — on disk once persisted() says so');
  // G6: a HELD list — refused by name, nothing in memory AND the FILE's bytes unchanged (RED: a copy without the refusal)
  const heldLife = async (HM) => {
    const hh = storeOf(HM); const ha = hh.add({ name: 'Held', user: 'u', host: 'h.local', port: 22 }); await hh.persisted();
    const bytes = fs.readFileSync(hh._file, 'utf8'); holdIt(hh);
    const code = codeOf(() => hh.renameMachine(ha, 'Other'));
    await new Promise((r) => setTimeout(r, 50));
    return { code, name: hh._state.hosts.find((x) => x.id === ha).name, same: fs.readFileSync(hh._file, 'utf8') === bytes };
  };
  const hl = await heldLife(HostManager);
  ok(hl.code === 'hosts-unread' && hl.name === 'Held' && hl.same, 'U2 / G6: a HELD list refuses by name (hosts-unread) — nothing changed in memory and the file\'s bytes unchanged', hl);
  const REFUSE = "    this._refuseIfUnread('renaming a machine');\n";
  ok(HOSTS_SRC.split(REFUSE).length === 2, 'CONTROL scope: the rename\'s held refusal is present once');
  const hlr = await heldLife(require(MC.write('src/hosts.js', anchored(HOSTS_SRC, REFUSE, '', 'the rename over a held list'), 'held-on')).HostManager);
  ok(hlr.code === null && hlr.name === 'Other', 'RED (a copy without the refusal): a held list takes the rename in memory — the leg above goes red (the file is kept by the store\'s own hold too)', hlr);
  // G6: every other field byte-equal after a rename (RED: a copy that REBUILDS the record)
  const REBUILD = "    h.name = to;\n";
  ok(HOSTS_SRC.split(REBUILD).length === 2, 'CONTROL scope: the rename moves the name field alone, once');
  const RB = require(MC.write('src/hosts.js', anchored(HOSTS_SRC, REBUILD, "    { const keep = { id: h.id, name: to, user: h.user, host: h.host, port: h.port, transport: h.transport, deviceId: h.deviceId, renamedFrom: h.renamedFrom }; for (const k of Object.keys(h)) delete h[k]; Object.assign(h, keep); }\n", 'the record rebuilt'), 'rebuilt')).HostManager;
  const hb = storeOf(RB); const b1 = hb.add({ name: 'Keep', user: 'u', host: 'k.local', port: 22 }); const bBefore = without(hb.get(b1)); hb.renameMachine(b1, 'Kept');
  ok(without(hb.get(b1)) !== bBefore, 'RED (a copy that rebuilds the record): a field is lost — the byte-equal legs above go red', { before: bBefore, after: without(hb.get(b1)) });
  const TAKEN = "    if (MN.takenBy(to, this._state.hosts, id)) throw Object.assign(new Error('A host with that name exists'), { code: 'host-name-taken' });\n";
  ok(HOSTS_SRC.split(TAKEN).length === 2, 'CONTROL scope: the taken check is present once');
  const RH = require(MC.write('src/hosts.js', anchored(HOSTS_SRC, TAKEN, '', 'the rename takes a taken name'), 'no-taken')).HostManager;
  const hr = storeOf(RH); const r1 = hr.add({ name: 'One', user: 'u', host: 'one.local', port: 22 }); hr.add({ name: 'Two', user: 'u', host: 'two.local', port: 22 });
  ok(codeOf(() => hr.renameMachine(r1, 'Two')) === null, 'RED (a copy without the taken check): two machines end with one name — the leg above goes red');
  const FOLD = "function nameKeyOf(name) { return String(name == null ? '' : name).normalize('NFKC').toLowerCase().trim(); }\n";
  ok(MN_SRC.split(FOLD).length === 2, 'CONTROL scope: the one fold of a name is present once');
  const MNx = require(MC.write('src/machine-name.js', anchored(MN_SRC, FOLD, "function nameKeyOf(name) { return String(name == null ? '' : name).trim(); }\n", 'taken compared exactly'), 'exact'));
  ok(MNx.takenBy('box', [{ id: 'h1', name: 'Box' }]) === null && MN.takenBy('box', [{ id: 'h1', name: 'Box' }]).id === 'h1', 'RED (a copy comparing exactly): «box» beside «Box» is allowed — the G2 leg goes red');
}

console.log('— ② the door: the person\'s, refused while held, the pages told as the add and the remove doors tell them (G4) —');
const mount = (Routes, hm) => {
  const handlers = {}, said = [];
  const reg = (m) => (p, ...hs) => { handlers[`${m} ${p}`] = hs[hs.length - 1]; };
  const app = { get: reg('GET'), post: reg('POST'), delete: reg('DELETE'), put: reg('PUT'), patch: reg('PATCH'), use: () => { } };
  Routes.create({ app, rootDir: ROOT, AGENT_BIN_DIR: ROOT, activeSessions: new Map(), auth: {}, wss: null, WS_OPEN: 1, bcastAll: (m) => said.push(m), integrationEnabled: () => false, unpairDialDevice: () => { }, hosts: hm, getExitProxy: () => ({}), getMounts: () => ({}), getPortForwards: () => ({}) });
  const call = async (req) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await handlers['PATCH /api/hosts/:id']({ params: {}, query: {}, headers: {}, body: {}, ...req }, res); return res; };
  return { call, said };
};
const Routes = require(path.join(REPO, 'src/server/exit-routes.js'));
{
  const hm = storeOf(HostManager); const a = hm.add({ name: 'Mac', user: 'u', host: 'mac.local', port: 22 }); hm.add({ name: 'Box', user: 'u', host: 'box.local', port: 22 });
  const R = mount(Routes, hm);
  const b1 = await R.call({ params: { id: a }, headers: { authorization: 'Bearer vsst_fixture' }, body: { name: 'Agent Mac' } });
  ok(b1.statusCode === 403 && b1.body.code === 'human_only' && hm.get(a).name === 'Mac' && R.said.length === 0, 'U2: an agent\'s bearer cannot rename a machine (human_only) — nothing changed, nothing said', b1.body);
  const t1 = await R.call({ params: { id: a }, body: { name: 'Box' } });
  ok(t1.statusCode === 400 && t1.body.code === 'host-name-taken' && R.said.length === 0, 'U2: a taken name is refused by its code at the door, nothing said', t1.body);
  const ok1 = await R.call({ params: { id: a }, body: { name: 'Work Mac' } });
  const said1 = R.said.find((m) => m && m.type === 'hosts-updated');
  ok(ok1.statusCode === 200 && ok1.body.changed === true && ok1.body.name === 'Work Mac' && said1 && said1.renamed && said1.renamed.hostId === a && said1.renamed.from === 'Mac' && said1.renamed.to === 'Work Mac',
    'U2: the person renames — answered once durable, and every page is told (hosts-updated with the rename)', { body: ok1.body, said: R.said });
  // G4 (r11541): NOT durable — EXACTLY what the add and the remove doors do: the pages are told at once (the list they read again is the
  // store's memory, which holds the change), THEN the house 503 (kept and owed, said so)
  const slow = async (R) => { const hn = storeOf(HostManager); const na = hn.add({ name: 'Slow', user: 'u', host: 's.local', port: 22 }); hn.persisted = async () => false; hn.whyNotDurable = () => ({ why: 'queued', ahead: 1 }); const RN = mount(R, hn); const s1 = await RN.call({ params: { id: na }, body: { name: 'Slow Two' } }); return { status: s1.statusCode, told: RN.said.some((m) => m && m.type === 'hosts-updated' && m.renamed && m.renamed.to === 'Slow Two'), name: hn.get(na).name }; };
  const sl = await slow(Routes);
  ok(sl.status === 503 && sl.told && sl.name === 'Slow Two', 'G4: a write not yet on disk — the pages are told the rename at once and the door answers the house 503 (the change kept and owed), as the add and the remove doors do', sl);
  const TELL = "    bcastAll({ type: 'hosts-updated' });\n    if (await notDurable(res, made)) return;   // B-48a4 cure\n";
  ok(ROUTES_SRC.split(TELL).length - 1 >= 2 && /app\.post\('\/api\/hosts', [\s\S]{0,4000}?    bcastAll\(\{ type: 'hosts-updated' \}\);\n    if \(await notDurable\(res, made\)\) return;/.test(ROUTES_SRC) && /app\.delete\('\/api\/hosts\/:id', [\s\S]{0,1000}?    bcastAll\(\{ type: 'hosts-updated' \}\);\n    if \(await notDurable\(res, made\)\) return;/.test(ROUTES_SRC),
    'G4: the add and the remove doors tell the pages BEFORE the durability wait (the house form the rename takes)');
  const hh = storeOf(HostManager); const ha = hh.add({ name: 'Held', user: 'u', host: 'h.local', port: 22 }); holdIt(hh);
  const RHd = mount(Routes, hh);
  const h1 = await RHd.call({ params: { id: ha }, body: { name: 'Other' } });
  ok(h1.statusCode === 503 && h1.body.code === 'hosts-unread' && RHd.said.length === 0, 'U2: a held list refuses BEFORE anything (hosts-unread), nothing said', h1.body);
  const ORDER = "  try { hosts.invalidateDiscovery?.(String(req.params.id)); } catch { }\n  bcastAll({ type: 'hosts-updated', renamed: { hostId: String(req.params.id), from: r.from, to: r.to } });\n  if (await notDurable(res, { success: true, changed: true, name: r.to, from: r.from })) return;   // B-48a4 cure\n";
  ok(ROUTES_SRC.split(ORDER).length === 2, 'CONTROL scope: the door tells, then waits, once');
  const RR = require(MC.write('src/server/exit-routes.js', anchored(ROUTES_SRC, ORDER, "  if (await notDurable(res)) return;\n  try { hosts.invalidateDiscovery?.(String(req.params.id)); } catch { }\n  bcastAll({ type: 'hosts-updated', renamed: { hostId: String(req.params.id), from: r.from, to: r.to } });\n", 'unit two\'s order'), 'told-late'));
  const slr = await slow(RR);
  ok(slr.status === 503 && !slr.told && slr.name === 'Slow Two', 'RED (a copy in unit two\'s order): the change lives in the store\'s memory and no page is told — the leg above goes red', slr);
  // G6: the door refuses a name that is not text; G2 / G7 refusals keep their codes at the door
  const hx = storeOf(HostManager); const xa = hx.add({ name: 'Box', user: 'u', host: 'b.local', port: 22 }); const RXd = mount(Routes, hx);
  const nt = await RXd.call({ params: { id: xa }, body: { name: 42 } }), no = await RXd.call({ params: { id: xa }, body: { name: { to: 'x' } } });
  const sl2 = await RXd.call({ params: { id: xa }, body: { name: 'dev/box' } }), hd = await RXd.call({ params: { id: xa }, body: { name: 'B\u202eox' } });
  ok(nt.statusCode === 400 && nt.body.code === 'host-name-not-text' && no.body.code === 'host-name-not-text' && sl2.statusCode === 400 && sl2.body.code === 'host-name-path' && hd.body.code === 'host-name-hidden' && RXd.said.length === 0 && hx.get(xa).name === 'Box',
    'G6 / G7: the door refuses a name that is not text, one holding a slash, one holding a direction override — each by its code, nothing said or changed', { nt: nt.body, sl2: sl2.body, hd: hd.body });
}

console.log('— ③ the pairing words, the pull mount, the runs filter —');
{
  const DF = require(path.join(REPO, 'src/dial-facts.js'));
  const v = DF.pairRequestVerdict({ deviceId: 'pi4', expect: 'new', hosts: [{ id: 'host-dial-pi4', name: 'Garage Pi', deviceId: 'pi4', transport: 'dial' }] });
  ok(v.ok === false && v.code === 'already_paired' && v.name === 'Garage Pi' && /"Garage Pi"/.test(v.error) && /renamed/.test(v.error), 'U2: a new pairing typed with a renamed device\'s old name (its device id) is refused already_paired, naming the machine as it is called now', v);
  const v0 = DF.pairRequestVerdict({ deviceId: 'pi4', expect: 'new', hosts: [{ id: 'host-dial-pi4', name: 'pi4', deviceId: 'pi4', transport: 'dial' }] });
  ok(v0.code === 'already_paired' && !v0.name && !/renamed/.test(v0.error), 'U2: …and a device never renamed reads as before');
  // G6: the add of a pull on the REAL MachineMounts (the road to the machine stubbed: no mount is made) — RED: a copy without the find
  const pullLife = async (MMod, tag) => {
    const hm = storeOf(HostManager); const id = hm.add({ name: 'Lab', user: 'u', host: 'lab.local', port: 22 });
    const dd = path.join(ROOT, 'mm-' + tag); fs.mkdirSync(dd, { recursive: true });
    const mm = new MMod.MachineMounts({ dataDir: dd, hosts: hm, rcloneBin: () => 'rclone', broadcast: () => { }, log: () => { } }); clearInterval(mm._sweep);
    mm._up = async () => { }; mm._realpath = async (p) => path.resolve(p); mm._resolveReals = async () => []; mm._recheckPairs = async () => { };
    const a = await mm.mountPull(id, { remotePath: '/srv/proj' });
    hm.renameMachine(id, 'Lab Two');
    const b = await mm.mountPull(id, { remotePath: '/srv/proj' });
    const pulls = mm._state.mounts.filter((m) => m.dir === 'pull' && m.hostId === id);
    try { clearInterval(mm._sweep); } catch { }
    return { same: a.id === b.id && a.mountpoint === b.mountpoint, count: pulls.length, mps: pulls.map((m) => path.basename(m.mountpoint)) };
  };
  const MMod = require(path.join(REPO, 'src/machine-mounts.js'));
  const pl = await pullLife(MMod, 'real');
  ok(pl.same && pl.count === 1 && pl.mps[0] === 'Lab-proj', 'U2 / G6: an Add of a pull with no mount point after a rename finds the machine\'s existing pull of that folder (by its id and the folder) — ONE record at its stored path, never a second at the new name\'s', pl);
  const KEPT = "    const kept = !mountpoint ? this._state.mounts.find((m) => m.dir === 'pull' && m.hostId === hostId && m.remotePath === remotePath) : null;\n";
  ok(MM_SRC.split(KEPT).length === 2, 'CONTROL scope: the pull\'s find of its record is present once');
  const plr = await pullLife(require(MC.write('src/machine-mounts.js', anchored(MM_SRC, KEPT, '    const kept = null;\n', 'no find of the kept pull'), 'no-kept')), 'red');
  ok(plr.count === 2 && plr.mps.includes('Lab-Two-proj'), 'RED (a copy without the find): a second record at the new name\'s place — the leg above goes red', plr);
}

console.log('— ③b the agents\' resolver: a former name before the part match, through the REAL road (G1); the runs filter (G10) —');
{
  const { ExitProxyManager } = require(path.join(REPO, 'src/exit-proxy.js'));
  const GS = require(path.join(REPO, 'src/server/grants-store.js'));
  const E = require(path.join(REPO, 'src/exit-reach.js'));
  const hm = storeOf(HostManager);
  const A = hm.add({ name: 'dev', user: 'u', host: 'a.local', port: 22 }), B = hm.add({ name: 'devbox', user: 'u', host: 'b.local', port: 22 });
  hm.renameMachine(A, 'Studio');
  const gdir = path.join(ROOT, 'grants'); fs.mkdirSync(gdir, { recursive: true });
  const S = { name: 'agent', backend: 'claude', claudeSessionId: 'c-rename' };
  const proxy = (EPM) => new EPM({ hosts: hm, grants: GS.create({ dataDir: gdir }), log: () => { }, sessionsMap: () => new Map([['w1', S]]) });
  const ex = proxy(ExitProxyManager);
  const j = ex._judge(S, 'w1', 'dev', 'use');
  let used = null; try { await ex.use(S, 'w1', 'dev'); } catch (e) { used = e; }
  ok(!!(j.refusal && j.refusal.code === 'renamed' && /renamed to "Studio"/.test(j.refusal.error) && used && used.code === 'renamed'),
    'G1 (THE REAL ROAD): the hosts manager\'s own list handed to the resolver the exit proxy calls — «dev», a former name that is a PART of another machine\'s name («devbox»), is refused by name with the new one, never sent to the other machine', { refusal: j.refusal, used: used && used.code });
  // RED 1: the old order (the part match before the former names), in a copy of the resolver
  const i0 = REACH_SRC.indexOf('  const held = formerHoldersOf(ref, all)'), i1 = REACH_SRC.indexOf('  const subs = all.filter('), i2 = REACH_SRC.indexOf("  return refuse('no_machine'", i1);
  const HELD = REACH_SRC.slice(i0, i1), SUBS = REACH_SRC.slice(i1, i2);
  ok(i0 > 0 && i1 > i0 && i2 > i1 && REACH_SRC.split(HELD + SUBS).length === 2, 'CONTROL scope: the former names are asked once, right before the part match');
  const ER = require(MC.write('src/exit-reach.js', anchored(REACH_SRC, HELD + SUBS, SUBS + HELD, 'the old order'), 'old-order'));
  ok(ER.resolveMachine('dev', hm.list()).ok === true && ER.resolveMachine('dev', hm.list()).host.id === B, 'RED (a copy in the old order): «dev» goes silently to «devbox» — the leg above goes red');
  // RED 2: a later projection of the list that drops the former names (in a copy of the exit proxy)
  const LIST = '  _hosts() { try { return this.hosts.list?.() || []; } catch { return []; } }';
  ok(PROXY_SRC.split(LIST).length === 2, 'CONTROL scope: the exit proxy reads the hosts manager\'s own list once');
  const EPx = require(MC.write('src/exit-proxy.js', anchored(PROXY_SRC, LIST, '  _hosts() { try { return (this.hosts.list?.() || []).map((h) => ({ id: h.id, name: h.name, transport: h.transport })); } catch { return []; } }', 'a projection without the former names'), 'projected')).ExitProxyManager;
  const jx = proxy(EPx)._judge(S, 'w1', 'dev', 'use');
  ok(!jx.refusal && !!jx.h && jx.h.id === B, 'RED (a copy whose list drops the former names): the agent\'s «dev» reaches «devbox» — the real-road leg goes red', { refusal: jx.refusal, h: jx.h && jx.h.id });
  // G3: the person gives the former name to another machine — it is that machine's now; the old holder drops it
  const C = hm.add({ name: 'Bench', user: 'u', host: 'c.local', port: 22 });
  ok(MN.formerHolderOf('dev', hm.list(), C).id === A, 'G3: the page can say whose former name «dev» is (the dialog\'s line)');
  ok(hm.renameMachine(C, 'Dev').changed === true && !(hm.get(A).renamedFrom || []).some((f) => MN.nameKeyOf(f.name) === 'dev') && E.resolveMachine('dev', hm.list()).host.id === C,
    'G3: a former name given to another machine is the person\'s choice (not refused) — the old holder drops it, and the resolver answers the new holder', hm.get(A).renamedFrom);
  const addF = storeOf(HostManager); const fa = addF.add({ name: 'Old', user: 'u', host: 'o.local', port: 22 }); addF.renameMachine(fa, 'New'); addF.add({ name: 'old', user: 'u', host: 'p.local', port: 22 });
  ok(!(addF.get(fa).renamedFrom || []).length, 'G3: …an ADD under that name takes it from the old holder too', addF.get(fa).renamedFrom);
  // G10: the runs filter — an exact former name reads ITS machine's lines alone, never a part match into another's
  const LINES = [{ verb: 'run', cmd: 'ls a', hostId: A, machine: 'dev', at: 1 }, { verb: 'run', cmd: 'ls b', hostId: B, machine: 'devbox', at: 2 }, { verb: 'run', cmd: 'ls a2', hostId: A, machine: 'Studio', at: 3 }];
  const runsOf = (X) => { X.auditTail = ({ filter }) => LINES.filter(filter); return X._runs({ machine: 'dev' }).map((r) => r.hostId).sort(); };
  const hm2 = storeOf(HostManager); const A2 = hm2.add({ name: 'dev', user: 'u', host: 'a.local', port: 22 }); hm2.add({ name: 'devbox', user: 'u', host: 'b.local', port: 22 }); hm2.renameMachine(A2, 'Studio');
  LINES[0].hostId = LINES[2].hostId = A2; LINES[1].hostId = hm2.list().find((h) => h.name === 'devbox').id;
  const rp = (EPM) => new EPM({ hosts: hm2, grants: GS.create({ dataDir: gdir }), log: () => { }, sessionsMap: () => new Map() });
  const got = runsOf(rp(ExitProxyManager));
  ok(JSON.stringify(got) === JSON.stringify([A2, A2]), 'G10: the runs filter reads an exact former name as ITS machine (its lines before and after the rename) — never another machine\'s whose name holds it', got);
  const FORMER = "|| (!byFormer && (String(l.hostId || '') === String(machine) || String(l.machine || '').toLowerCase().includes(ref) || String(l.hostId || '').toLowerCase().includes(ref))));";
  ok(PROXY_SRC.split(FORMER).length === 2, 'CONTROL scope: the filter\'s part match yields to a former name once');
  const EPr = require(MC.write('src/exit-proxy.js', anchored(PROXY_SRC, FORMER, "|| String(l.hostId || '') === String(machine) || String(l.machine || '').toLowerCase().includes(ref) || String(l.hostId || '').toLowerCase().includes(ref));", 'the part match beside a former name'), 'runs-part')).ExitProxyManager;   // stale-pins: kept — the RED copy restores unit two's predicate
  ok(runsOf(rp(EPr)).length === 3, 'RED (a copy keeping the part match): «devbox»\'s line comes back for «dev» — the leg above goes red');
}

console.log('— ④ the page: the pencil, the house dialog, every page on any tab, the words —');
{
  const SM = read('src/lib/sidebar-mounts.js');
  ok(SM.includes("ibtn(MI.pencil, isDial ? tr('Rename this device') : tr('Rename machine'), () => { this._renameHost(h); }),") && /async _renameHost\(h\) \{[\s\S]{0,1400}showInputDialog\(\{[\s\S]{0,900}validate: \(v\) =>/.test(SM) && SM.includes("api(`/api/hosts/${encodeURIComponent(h.id)}`, { method: 'PATCH', body: JSON.stringify({ name }) })"),
    'U2: the machine row\'s pencil opens the house one-field dialog (no native prompt), its validate refusing inline, and calls the ONE door');
  ok(SM.includes("import * as MN from '../machine-name.js';") && SM.includes('const bad = MN.nameRefusal(v);') && SM.includes('const holder = MN.takenBy(v, others);') && SM.includes('note: (v) => { const was = MN.formerNoteOf(v, others);') && SM.includes('const refusalWords = nameRefusalWords;'),
    'G2 / G3 / G7: the dialog asks THE rule the store asks (src/machine-name.js — folded taken, hidden characters, no slash / back slash / tilde), and says whose former name it is in its own line (a note: OK stays)');
  const UT = read('src/lib/utils.js');
  ok(/note = null, kind = 'form'/.test(UT) && UT.includes("hint.setAttribute('role', 'status');") && UT.includes("body.appendChild(hint); input.addEventListener('input', noteNow); noteNow();"), 'G3: the house dialog\'s note line is said as the person types and refuses nothing (role status — the error line stays role alert)');
  ok(SM.includes("if (msg.type === 'hosts-updated') this._hostsChanged?.(msg);"), 'U2 / G5: every page, ON ANY TAB, reads the machines list again at a hosts change (sidebar-workbench _hostsChanged)');
  // G5 / G6: A SECOND TAB REALLY READS THE LIST AGAIN — the workbench's own methods (their text, `this` a stand-in page, fetch held by the leg)
  const SW = read('src/lib/sidebar-workbench.js');
  const methodOf = (src, name) => { const i = src.indexOf(`\n    ${name}(`); const j = src.indexOf('\n    },\n', i); return i > 0 && j > i ? src.slice(i + 1, j + 6) : null; };   // (the method's text, its closing brace without the comma)
  const tabLife = (src) => {
    const asks = [], page = { _activeTab: 'sessions', _hostsData: { hosts: [{ id: 'h1', name: 'Old' }] }, _render() { }, _moveFoldKeys() { }, refresh() { this.refreshed = (this.refreshed || 0) + 1; }, copies: [] };
    const fetchLike = () => new Promise((res) => asks.push(res));
    const M = new Function('fetch', `return { ${methodOf(src, '_ensureHostsData')},\n${methodOf(src, '_hostsAgain')},\n${methodOf(src, '_hostsChanged')} };`)(fetchLike);   // eslint-disable-line no-new-func — the methods' own text
    Object.assign(page, M);
    return { page, asks, answer: (k, name) => asks[k]({ json: () => ({ hosts: [{ id: 'h1', name }] }) }) };
  };
  const tick = () => new Promise((r) => setTimeout(r, 10));
  const tab = async (src) => {
    const T = tabLife(src);
    T.page._hostsAgain();   // an ask already on its way (a change before the rename)
    T.page._hostsChanged({ type: 'hosts-updated', renamed: { hostId: 'h1', from: 'Old', to: 'New' } });
    const kept = T.page._hostsData && T.page._hostsData.hosts && T.page._hostsData.hosts[0].name;
    T.answer(0, 'Old'); await tick(); await tick();
    if (T.asks.length > 1) { T.answer(1, 'New'); await tick(); await tick(); }
    return { kept, asks: T.asks.length, last: T.page._hostsData && T.page._hostsData.hosts[0].name, refreshed: T.page.refreshed || 0 };
  };
  const tb = await tab(SW);
  ok(tb.kept === 'Old' && tb.asks === 2 && tb.last === 'New' && tb.refreshed === 1, 'G5 / G6: a SECOND TAB at a rename keeps its copy until the new list lands, asks AGAIN once the answer already in flight settles, and ends on the new name (the session list asked again)', tb);
  const AGAIN = "      if (this._hostsDataLoading) this._hostsDataAgain = true; else this._ensureHostsData();\n";
  ok(SW.split(AGAIN).length === 2, 'CONTROL scope: the ask again of an answer in flight is present once');
  const tbr = await tab(anchored(SW, AGAIN, '      if (!this._hostsDataLoading) this._ensureHostsData();\n', 'no ask again'));
  ok(tbr.asks === 1 && tbr.last === 'Old', 'RED (a copy that does not ask again): the answer from before the rename is cached and nothing asks again — the leg above goes red', tbr);
  // G5: open windows whose TITLES carry the machine's name are retitled at a rename (each builds its own title)
  const AP = read('src/lib/app.js');
  ok(AP.includes("this.ws.onGlobal((msg) => { if (msg.type === 'hosts-updated' && msg.renamed) this._hostRenamed(msg.renamed); });") && /_hostRenamed\(r\) \{[\s\S]{0,400}for \(const w of this\.wm\?\.windows\?\.values\?\.\(\) \|\| \[\]\) \{ if \(w && typeof w\._onHostRenamed === 'function'\)/.test(AP),
    'G5: a rename reaches every client — the app walks its open windows and each that asked retitles itself');
  const TITLED = { 'src/lib/app.js': 1, 'src/lib/file-viewer.js': 1, 'src/lib/doc-window.js': 1, 'src/lib/file-explorer.js': 1, 'src/lib/machine-app.js': 2, 'src/lib/machine-desktop.js': 1, 'src/lib/desktop-app-window.js': 1 };
  const short = Object.entries(TITLED).filter(([f, n]) => (read(f).match(/_onHostRenamed = /g) || []).length < n).map(([f]) => f);
  ok(short.length === 0 && (read('src/lib/file-viewer.js').match(/renamedTitle\(winInfo, /g) || []).length === 4, 'G5: every window that writes a machine\'s name into its title retitles at a rename — the editor, the four viewers, a document, the file explorer, a machine\'s two app windows, its desktop, a desktop app of that machine', short);
  ok(SM.includes("tr('pairing id {id}', { id: h.deviceId })") && SM.includes('isDial && h.deviceId && h.deviceId !== h.name'), 'U2: a renamed paired device shows its pairing id beside its name (the device\'s own words keep it)');
  const KEYS = ['Rename machine', 'Rename this device', 'Rename “{name}”', 'Name (the device keeps its pairing id “{id}”)', 'Give the machine a name', 'A machine’s name is at most 60 characters', 'A machine’s name holds no control character', 'Renamed to “{name}”', 'pairing id {id}', 'The device keeps the id it was paired with; its own words say this id',
    'A machine’s name holds no character a person cannot see ({codes})', 'A machine’s name holds no slash, back slash or tilde', '“{name}” is a former name of “{machine}” — it becomes this machine’s name',
    ...new Set(Object.values(MN.CHAR_NAMES))];   // (主开发 r11586: each named character in the person's language)
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const miss = KEYS.filter((k) => !ZH.includes(`  ${JSON.stringify(k)}:`) || !JA.includes(`  ${JSON.stringify(k)}:`));
  ok(miss.length === 0, 'U2: every new word has its zh and ja row', miss);
}

console.log('— ⑤ a WINDOWS machine renamed keeps its marks; NO name holds a slash, a back slash or a tilde (G7); the former names ride a config export (G10) —');
{
  const UO = require(path.join(REPO, 'src/user-state-ops.js'));
  const hm = storeOf(HostManager); const w = hm.add({ name: 'Win', user: 'u', host: 'win.local', port: 22 });
  const row = (name) => ({ host: w, hostName: name, cwd: `${name}: C:\\proj\\app` });
  const before = row('Win');
  const keys = (r) => ({ archived: UO.folderKeyOf(r.host, r.cwd, r.hostName), fold: UO.folderGroupOf(r.host, r.cwd, r.hostName), colour: UO.folderGroupOf(r.host, r.cwd, r.hostName), unc: UO.folderKeyOf(r.host, `${r.hostName}: \\\\srv\\share`, r.hostName) });
  const k0 = keys(before);
  hm.renameMachine(w, 'Win Box');
  const k1 = keys(row(hm.get(w).name));
  ok(JSON.stringify(k0) === JSON.stringify(k1) && k1.archived === `${w}::C:\\proj\\app` && k1.unc === `${w}::\\\\srv\\share`,
    'U2: a Windows machine renamed keeps its archived folder, its fold state and its colour — each key holds its id and the folder, never the name (a drive letter and a UNC head)', { k0, k1 });
  // G7 (主开发 r11541): unit two's choice REVERSED — the label rule cannot strip such a name, so it enters by NO door: the rename, the add, the import
  ok(codeOf(() => hm.renameMachine(w, 'dev/box')) === 'host-name-path' && codeOf(() => hm.renameMachine(w, 'a\\b')) === 'host-name-path' && codeOf(() => hm.renameMachine(w, '~lab')) === 'host-name-path' && hm.get(w).name === 'Win Box',
    'G7: the rename refuses a name holding a slash, a back slash or a tilde by name (host-name-path), nothing changed');
  ok(codeOf(() => hm.add({ name: 'dev/box', user: 'u', host: 'd.local', port: 22 })) === 'host-name-path' && codeOf(() => hm.add({ name: 'L\u202eab', user: 'u', host: 'l.local', port: 22 })) === 'host-name-hidden' && codeOf(() => hm.add({ name: 'WIN BOX', user: 'u', host: 'w2.local', port: 22 })) === 'host-name-taken' && hm.list().length === 1,
    'G7 / G2: the ADD takes the same rule (its older gap: such a name came in here) — a slash, a direction override, a name taken in another case: refused by name, nothing added');
  // ITS SECOND FOLLOW (主开发 r11573 H1, the MUST): a bundle's record is an EXISTING record — imported WHOLE with its name, said once by id and name
  const imp = storeOf(HostManager);
  const ir = imp.importBundle({ hosts: [{ id: 'host-aa11', name: 'dev/box', user: 'u', host: 'x.local', port: 22 }, { id: 'host-bb22', name: 'Good', user: 'u', host: 'g.local', port: 22, renamedFrom: [{ name: 'Older', at: 5 }, { name: 'a/b', at: 6 }, 'junk', { name: 7 }] }, { id: 'host-cc33', name: 'B\u2066x', user: 'u', host: 'h.local', port: 22 }] });
  const ih = imp.list(), byIdI = (id) => ih.find((h) => h.id === id);
  ok(ih.length === 3 && byIdI('host-aa11').name === 'dev/box' && byIdI('host-aa11').host === 'x.local' && byIdI('host-cc33').name === 'B\u2066x' && ir.warnings.some((x) => /"dev\/box" \(host-aa11\) is imported with its name — .*slash.*no NEW machine takes such a name: rename it/.test(x)) && ir.warnings.some((x) => /"B⟦U\+2066⟧x" \(host-cc33\) is imported with its name — .*cannot see/.test(x)) && JSON.stringify(byIdI('host-bb22').renamedFrom) === JSON.stringify([{ name: 'Older', at: 5 }]),
    'H1 (the MUST): a config IMPORT keeps a record whose name the rule now refuses — whole, its name unchanged, SAID once by its id and its name (a hidden character spelled visibly) with the way to rename it; G10: the former names ride the record, read as this hub keeps them', { warnings: ir.warnings, hosts: ih.map((h) => [h.id, h.name]) });
  // the SAME hub: export, then import — the machine stands, nothing is judged removed (RED: the tip's skip, in a copy)
  const sameLife = async (HM) => {
    const st = storeOf(HM); const lid = st.add({ name: 'lab', user: 'u', host: 'lab.local', port: 22 });
    st._state.hosts.find((x) => x.id === lid).name = 'lab/gpu';   // a record from before: the older add took such a name
    const removed = []; const real = st._noteRemoved.bind(st); st._noteRemoved = (id) => { removed.push(id); return real(id); };
    const w = st.importBundle(JSON.parse(JSON.stringify(st.exportBundle()))).warnings;
    const rec = st._state.hosts.find((x) => x.id === lid);
    return { kept: !!rec && rec.name === 'lab/gpu' && rec.host === 'lab.local', removed: removed.includes(lid), said: w.some((x) => x.includes(`"lab/gpu" (${lid}) is imported with its name`)) };
  };
  const sl = await sameLife(HostManager);
  ok(sl.kept && !sl.removed && sl.said, 'H1: on the SAME hub an export then an import keeps the machine (its address with it) — nothing is judged removed, the warning said', sl);
  const KEEP_LINE = HOSTS_SRC.split('\n').find((l) => l.includes('is imported with its name')) + '\n';
  ok(HOSTS_SRC.split(KEEP_LINE).length === 2, 'CONTROL scope: the import\'s keep of such a record is present once');
  const SKIP_LINE = "      { const bad = typeof rec.name === 'string' ? MN.nameRefusal(rec.name) : null; if (bad && bad.code !== 'host-name-empty' && bad.code !== 'host-name-long') { warnings.push(`the machine ${rec.id}: skipped — ${bad.words}`); continue; } }\n";
  const slr = await sameLife(require(MC.write('src/hosts.js', anchored(HOSTS_SRC, KEEP_LINE, SKIP_LINE, 'the import skips the record (the first follow\'s form)'), 'import-skip')).HostManager);   // stale-pins: kept — the RED copy restores the first follow's skip
  ok(!slr.kept && slr.removed, 'RED (a copy with the first follow\'s skip): the machine is gone and judged REMOVED — the legs above go red', slr);
  // H5: twins in a bundle — all kept, SAID together; the resolver answers «ambiguous»
  const tw = storeOf(HostManager);
  const tr5 = tw.importBundle({ hosts: [{ id: 'host-dd44', name: 'box', user: 'u', host: 'b1.local', port: 22 }, { id: 'host-ee55', name: 'Box', user: 'u', host: 'b2.local', port: 22 }] });
  ok(tw.list().length === 2 && tr5.warnings.some((x) => /cannot tell apart: "box" \(host-dd44\), "Box" \(host-ee55\) — all kept; an agent naming one is answered «ambiguous»/.test(x)) && require(path.join(REPO, 'src/exit-reach.js')).resolveMachine('BOX', tw.list()).code === 'ambiguous',
    'H5: a bundle\'s twins (case, folding) are all kept and SAID in one warning; an agent naming one is answered «ambiguous», never the first listed', tr5.warnings);
  const ex = storeOf(HostManager); const ea = ex.add({ name: 'Was', user: 'u', host: 'e.local', port: 22 }); ex.renameMachine(ea, 'Is');
  ok(ex.exportBundle().hosts.find((h) => h.id === ea).renamedFrom[0].name === 'Was', 'G10: a config EXPORT hands the record whole — its former names with it');
  // G8's case: a record that ALREADY carries such a name (from before the doors refused one) keeps its folders' keys where the name is known
  const ks = keys(row('dev/box')), kt = keys(row('~lab'));
  ok(ks.archived === k1.archived && kt.archived === k1.archived && ks.fold === k1.fold && kt.fold === k1.fold, 'U2 / G8: a record that already carries such a name keeps its folders\' keys wherever its name is known (the exact name comes off)', { ks, kt });
  ok(UO.parseRequest([{ batch: 'pgpage:9', age: 0, ops: [{ key: 'archivedFolders', item: `${w}::dev/box: /x`, value: false }] }], { nameOf: (id) => (id === w ? 'dev/box' : null) }).list[0].ops[0].item === `${w}::/x`,
    'G8: the ops door turns an old page\'s item by the same name reader the read uses');
}

console.log('— ⑥ its SECOND follow (主开发 r11573 H2–H8): the pairing door, the runs filter, the words, the note and the retitle in behaviour —');
{
  // H3: the PAIRING door — a new device whose id another machine's NAME holds (case, width) is refused naming that machine and the way on
  const DF = require(path.join(REPO, 'src/dial-facts.js')), DF_SRC = read('src/dial-facts.js');
  const pv = DF.pairRequestVerdict({ deviceId: 'macbook', expect: 'new', hosts: [{ id: 'host-1111', name: 'MacBook', transport: 'ssh' }] });
  const pw = DF.pairRequestVerdict({ deviceId: 'macbook', expect: 'new', hosts: [{ id: 'host-2222', name: 'ＭａｃＢｏｏｋ', transport: 'ssh' }] });
  ok(pv.ok === false && pv.code === 'name_taken' && pv.holder.id === 'host-1111' && /the machine "MacBook" \(host-1111\) in another case/.test(pv.error) && /rename "MacBook" \(the pencil on its row\), then pair this device/.test(pv.error) && pw.code === 'name_taken',
    'H3: a pairing whose device id another machine\'s NAME holds in another case (or width) is refused — the words NAME the holder and the way on (rename it, then pair)', pv);
  ok(DF.pairRequestVerdict({ deviceId: 'pi4', expect: 'existing', hosts: [{ id: 'host-dial-pi4', name: 'pi4', deviceId: 'pi4', transport: 'dial' }] }).ok === true && DF.pairRequestVerdict({ deviceId: 'Pi4', expect: 'new', hosts: [{ id: 'host-dial-pi4', name: 'pi4', deviceId: 'pi4', transport: 'dial' }] }).code === 'name_case_taken',
    'H3: a re-pair of the device itself is no twin; a paired device\'s case twin keeps its own refusal (name_case_taken)');
  ok(DF_SRC.includes("const fold = (x) => String(x == null ? '' : x).normalize('NFKC').toLowerCase().trim();") && MN_SRC.includes("function nameKeyOf(name) { return String(name == null ? '' : name).normalize('NFKC').toLowerCase().trim(); }"),
    'H3: the pairing verdict folds a name as THE rule does (dial-facts imports nothing: its spelling pinned beside nameKeyOf)');
  const hp = storeOf(HostManager); const pa = hp.add({ name: 'pi4', user: 'u', host: 'p.local', port: 22 }); hp.renameMachine(pa, 'Lab');
  hp.setDialToken('pi4', 'c'.repeat(64));
  ok(!(hp.get(pa).renamedFrom || []).some((f) => MN.nameKeyOf(f.name) === 'pi4') && !!hp.findByDeviceId('pi4'), 'H3: a PAIRING takes a former name from its old holder too (G3 at every door)', hp.get(pa).renamedFrom);
  // H6: the runs filter answers «ambiguous» as the resolver does — an exact former name two machines held, two current names alike
  const { ExitProxyManager } = require(path.join(REPO, 'src/exit-proxy.js'));
  const GS = require(path.join(REPO, 'src/server/grants-store.js'));
  const gdir = path.join(ROOT, 'grants6'); fs.mkdirSync(gdir, { recursive: true });
  const h6 = storeOf(HostManager); const x1 = h6.add({ name: 'One', user: 'u', host: 'o.local', port: 22 }), x2 = h6.add({ name: 'Two', user: 'u', host: 't.local', port: 22 });
  for (const id of [x1, x2]) h6._state.hosts.find((x) => x.id === id).renamedFrom = [{ name: 'dev', at: 1 }];   // two holders (a bundle from before could carry them)
  const ep6 = new ExitProxyManager({ hosts: h6, grants: GS.create({ dataDir: gdir }), log: () => { }, sessionsMap: () => new Map() }); ep6.auditTail = ({ filter }) => [].filter(filter);
  const codeOfRuns = (machine) => { try { ep6._runs({ machine }); return null; } catch (e) { return (e && e.code) || 'threw'; } };
  h6._state.hosts.find((x) => x.id === x2).name = 'one';   // and two CURRENT names a person cannot tell apart
  ok(codeOfRuns('dev') === 'ambiguous' && codeOfRuns('ONE') === 'ambiguous' && codeOfRuns(x1) === null, 'H6: the runs filter answers «ambiguous» for an exact former name two machines held and for two current names alike — never the part match into either\'s lines; an id still reads its machine');
  // H7: a joiner inside an emoji is refused, SAID by the character's name
  const jr = MN.nameRefusal('dev‍box');
  ok(jr.code === 'host-name-hidden' && jr.named[0] === 'U+200D (a zero-width joiner, as inside an emoji)' && /zero-width joiner, as inside an emoji/.test(jr.words), 'H7: a joiner inside an emoji is refused by the character\'s name (a refusal harms nobody)', jr);
  ok(read('src/lib/machine-desktop.js').includes("win._onHostRenamed({ hostId, from: m.label, to: n })"), 'H7: a machine desktop restored from a SAVED layout reads the machine\'s name as it is now (every other titled window rebuilds from the live list)');
  // H8 (a): the dialog's NOTE in behaviour — said only for a free name another machine kept (RED: a copy that notes a taken name too)
  const rows = [{ id: 'A', name: 'Studio', renamedFrom: [{ name: 'dev' }, { name: 'box' }] }, { id: 'B', name: 'Box' }];
  ok(MN.formerNoteOf('DEV', rows).id === 'A' && MN.formerNoteOf('box', rows) === null && MN.formerNoteOf('a/b', rows) === null && MN.formerNoteOf('fresh', rows) === null,
    'H8: the note names the machine that kept a FREE name (any case); a taken name is the validate\'s line and a refused one too — never a note');
  const NOTEGUARD = '  if (nameRefusal(name) || takenBy(name, others)) return null;\n';
  ok(MN_SRC.split(NOTEGUARD).length === 2, 'CONTROL scope: the note\'s guard is present once');
  const MNn = require(MC.write('src/machine-name.js', anchored(MN_SRC, NOTEGUARD, '', 'the note without its guard'), 'note-open'));
  ok(MNn.formerNoteOf('box', rows) !== null, 'RED (a copy without the guard): a TAKEN name gets a note beside its refusal — the leg above goes red');
  // H8 (b): the RETITLE in behaviour — the app's own walk (its text, `this` a stand-in app): every window that asked is told, one that throws stops none
  const AP = read('src/lib/app.js');
  const walkOf = (src) => { const i = src.indexOf('\n  _hostRenamed(r) {'), j = src.indexOf('\n  }\n', i); return new Function(`return { ${src.slice(i + 1, j + 4)} };`)(); };   // eslint-disable-line no-new-func — the method's own text
  const walk = (src) => {
    const told = [], wins = new Map([['w1', { _onHostRenamed: () => { throw new Error('a window that throws (placed)'); } }], ['w2', { _onHostRenamed: (r) => told.push(['w2', r.to]) }], ['w3', {}]]);
    const app = { _hostNames: { h1: 'Old' }, wm: { windows: wins }, ...walkOf(src) };
    const warn = console.warn; console.warn = () => { };
    try { app._hostRenamed({ hostId: 'h1', from: 'Old', to: 'New' }); } catch { } finally { console.warn = warn; }
    return { told: told.length, name: app._hostNames.h1 };
  };
  const wk = walk(AP);
  ok(wk.told === 1 && wk.name === 'New', 'H8: a rename reaches every window that asked — one that throws stops none — and the name cache reads the new name', wk);
  const TRY = "{ if (w && typeof w._onHostRenamed === 'function') { try { w._onHostRenamed(r); } catch (e) { console.warn('[rename] a window was not retitled:', e && e.message); } } }";
  ok(AP.split(TRY).length === 2, 'CONTROL scope: the walk\'s per-window guard is present once');
  const wkr = walk(anchored(AP, TRY, "{ if (w && typeof w._onHostRenamed === 'function') w._onHostRenamed(r); }", 'no per-window guard'));
  ok(wkr.told === 0, 'RED (a copy without the per-window guard): one window\'s throw leaves the others with the old name — the leg above goes red', wkr);
  // THE NAMES' ONE READ (lane bl-ci, the model menu's «On <machine>: …»): two openings while it is on its way wait for the same answer (the second found
  // an empty map and said the raw id for good); the names of before are said until the new ones are read (主开发 r16017), and a read that got none is asked again
  const namesOf = (src, answers) => { const i = src.indexOf('\n  async _ensureHostNames() {'), j = src.indexOf('\n  }\n', i), k = src.indexOf('\n  hostName(id) {'); let asks = 0; const o = new Function('fetchJson', `return { ${src.slice(k + 1, src.indexOf('\n', k + 1))}, ${src.slice(i + 1, j + 4)} };`)(() => { asks++; return answers.shift(); });   // eslint-disable-line no-new-func — the method's own text
    const heard = []; return { app: { ...o, ...walkOf(src), wm: { windows: new Map() }, ws: { onGlobal(f) { heard.push(f); } } }, asks: () => asks, news: () => { for (const f of heard) f({ type: 'hosts-updated' }); } }; };
  const box = (name) => ({ hosts: [{ id: 'h1', name }] }), later = (v) => { let land; const p = new Promise((r) => { land = () => r(v); }); return { p, land }; }, tick = () => new Promise((r) => setImmediate(r));
  const twoOpen = async (src) => { const w = later(box('Box')), x = namesOf(src, [w.p]), a = x.app._ensureHostNames(); let second = 'waits'; const b = x.app._ensureHostNames().then((n) => { second = n.h1 || 'the raw id'; }); await tick(); const early = second; w.land(); await a; await b; return [early, second, x.asks()].join(); };
  const nm = [await twoOpen(AP), await twoOpen(anchored(AP, '    if (this._hostNamesAsk) return this._hostNamesAsk;', '', 'the read on its way not looked at'))];
  ok(nm[0] === 'waits,Box,1' && nm[1] === 'the raw id,the raw id,2', 'the machines\' names: one read for two openings, both answered by it; RED (a copy that does not look for it): the second opening asks by itself and says the raw id', nm);
  // no answer, or a list the hub itself could not read (it answers none, and says so): a table all the same, one with no name in it, and the next one asks again
  const none1 = async (src, a) => { const x = namesOf(src, [Promise.resolve(a), Promise.resolve(box('Box'))]); const got = JSON.stringify(await x.app._ensureHostNames()); return [got, (await x.app._ensureHostNames() || {}).h1, x.asks()].join(); };
  const got1 = [await none1(AP, { error: 'no answer' }), await none1(AP, { hosts: [], unread: 'placed' }), await none1(anchored(AP, 'return this._hostNames || {};', 'return this._hostNames;', 'no table after a failed read'), { error: 'no answer' })];
  ok(got1[0] === '{},Box,2' && got1[1] === '{},Box,2' && got1[2] === ',Box,2', 'a read that got no answer answers an empty table and is asked again; RED (a copy without it): nothing, for every reader to trip over', got1);
  // THE NAMES OF BEFORE STAND while the machines are read anew — over a read that fails too —, a rename heard meanwhile stands over the older name in the answer, and news that comes meanwhile is asked for by the next reader
  const anew1 = async (src) => { const w = later(box('Box two')), x = namesOf(src, [Promise.resolve(box('Box')), Promise.resolve({ error: 'no answer' }), w.p, Promise.resolve(box('Box four'))]), said = [], say = () => said.push(x.app.hostName('h1'));
    await x.app._ensureHostNames(); say(); x.news(); say(); await x.app._ensureHostNames(); say(); const c = x.app._ensureHostNames(); await tick(); say(); x.app._hostRenamed({ hostId: 'h1', from: 'Box', to: 'Box three' }); x.news(); w.land(); await c; say(); await x.app._ensureHostNames(); say(); return [...said, x.asks()].join(); };
  const LATE = '      else this._hostNamesOld = true;', FRESH = '    this._hostNamesNew = null;\n', an = [await anew1(AP), await anew1(anchored(AP, FRESH, FRESH + '    this._hostNames = null;\n', 'the table emptied first')), await anew1(anchored(AP, LATE, '', 'a failed read not asked again')), await anew1(anchored(AP, '{ ...names, ...this._hostNamesNew }', 'names', 'the rename not heard')), await anew1(anchored(AP, "m.type === 'user-state-updated') this._hostNamesOld = true;", "m.type === 'user-state-updated') this._hostNames = null;", 'the news empties the table'))];
  ok(an[0] === 'Box,Box,Box,Box,Box three,Box four,4', 'the machines read anew: the name of before is said until the new one is read, over a read that fails too; a rename heard while they are read stands; the next reader after news asks again', an);
  ok(an[1] === 'Box,Box,h1,h1,Box three,Box four,4' && an[2] === 'Box,Box,Box,Box,Box three,Box two,3' && an[3] === 'Box,Box,Box,Box,Box two,Box four,4' && an[4].startsWith('Box,h1,'), 'RED (four copies): the table emptied before the read — the raw id; a failed read not asked again until other news comes; the older name over a rename; the news emptying the table — the raw id', an);
  // a document's window asks for its machine's name as an editor's does: a name this page had not read, or read before it changed, is put right in the title
  const DOCW = read('src/lib/doc-window.js'), ASKS = DOCW.split('\n').filter((l) => l.includes('_onHostRenamed'));
  const titled = async (lines, had) => { const names = { ...had }, said = [`${names.h1 || 'h1'}: a.md`], app = { hostName: (id) => names[id] || id, _ensureHostNames: async () => { await tick(); names.h1 = 'Box'; return names; }, wm: { setTitle: (id, x) => said.push(x) } };
    new Function('app', 'h', 'name', 'winInfo', lines.join('\n'))(app, 'h1', 'a.md', { id: 'w1' }); await tick(); await tick(); return said.join(' > '); };   // eslint-disable-line no-new-func — the window's own lines
  const dw = [await titled(ASKS, {}), await titled(ASKS, { h1: 'Old box' }), await titled(ASKS, { h1: 'Box' })], dwRed = await titled(ASKS.filter((l) => !l.includes('_ensureHostNames')), { h1: 'Old box' });
  ok(ASKS.length === 2 && dw.join(' | ') === 'h1: a.md > Box: a.md | Old box: a.md > Box: a.md | Box: a.md' && dwRed === 'Old box: a.md', 'a document\'s window names its machine by the name the hub holds now, once that is read; RED (its lines without the ask): the older name stays', { dw, dwRed });
  // 主开发 r11586 (1): a refused character is NAMED in the person's language — the page's table holds every name of the rule's (src/machine-name.js
  // CHAR_NAMES) through t(), each with its zh and ja row (above), and its words keep the code beside the name
  const SMc = read('src/lib/sidebar-mounts.js');
  const missing = Object.keys(MN.CHAR_NAMES).filter((c) => !SMc.includes(`'${c}': tr('${MN.CHAR_NAMES[c]}')`));
  const cwI = SMc.indexOf('function charWords(codes) {'), cwJ = SMc.indexOf('\n}\n', cwI);
  const charWords = new Function('tr', `${SMc.slice(cwI, cwJ + 2)}\nreturn charWords;`)((x) => `<${x}>`);   // eslint-disable-line no-new-func — the function's own text, its t() a marker
  ok(missing.length === 0 && charWords(['U+200D', 'U+2066']) === 'U+200D (<a zero-width joiner, as inside an emoji>), U+2066 (<a direction isolate>)' && charWords(['U+E0001']) === 'U+E0001' && SMc.includes("{ codes: charWords(bad.codes) }"),
    'r11586 (1): the page names a refused character in the PERSON\'s language (each of the rule\'s names has its t() row, zh and ja), the code beside it; a character with no name keeps its code', { missing });
  // H2: the Add machine dialog asks THE rule and words its codes as the rename dialog does
  const SM = read('src/lib/sidebar-mounts.js');
  ok(SM.includes("{ const bad = v.name ? MN.nameRefusal(v.name) : null; if (bad && bad.code !== 'host-name-long') throw new Error(nameRefusalWords(bad)); }") && SM.includes('{ const bad = MN.nameRefusal(v.name); if (bad && bad.code === e.code) throw new Error(nameRefusalWords(bad)); }') && /function nameRefusalWords\(bad\) \{/.test(SM),
    'H2: the Add machine dialog asks the name rule before it sends, and words the door\'s codes, in the same words as the rename dialog (zh, ja)');
}

report();
