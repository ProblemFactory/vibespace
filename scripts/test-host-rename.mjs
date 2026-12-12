#!/usr/bin/env node
// test-host-rename — THE MACHINE RENAME's U2 (lane nl-mounts, 主开发 r11346; the owner's ask of 2026-12-12): ONE store act of a
// machine's NAME, the person's door said only once durable, the agents' resolver and the pairing words, the page's control.
// FAST, in-process: the REAL HostManager in a scratch dir, the REAL route handler (src/server/exit-routes.js) on a stand-in app,
// each law with its RED (a copy through anchored()). Run: node scripts/test-host-rename.mjs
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
const HOSTS_SRC = read('src/hosts.js'), ROUTES_SRC = read('src/server/exit-routes.js');
let n = 0;
const storeOf = (HM) => { const d = path.join(ROOT, 'h' + (++n)); fs.mkdirSync(d, { recursive: true }); return new HM({ dataDir: d }); };
const codeOf = (fn) => { try { fn(); return null; } catch (e) { return (e && e.code) || 'threw'; } };
const without = (r) => JSON.stringify({ ...r, name: undefined, renamedFrom: undefined });
const holdIt = (H) => { const f = { file: 'hosts.json', code: 'EACCES', since: 1 }; H._hold = { held: () => f, words: () => H._heldWords(f), writable: () => false, refuse: (what) => { throw H._heldError(what); } }; };

console.log('— ① the store: ONE act of a name, the same for an ssh machine and a paired one —');
const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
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
  ok(hm.renameMachine(a, 'Work Mac').changed === false && hm.get(a).renamedFrom.length === 1, 'U2: the same name changes nothing (no former name added)');
  for (const nm of ['N1', 'N2', 'N3', 'N4', 'N5', 'N6']) hm.renameMachine(a, nm);
  ok(hm.get(a).renamedFrom.length === HostManager.RENAMED_KEEP && hm.get(a).renamedFrom[HostManager.RENAMED_KEEP - 1].name === 'N5', 'U2: the former names are bounded (the last RENAMED_KEEP)', hm.get(a).renamedFrom);
  ok((await hm.persisted()) === true && JSON.parse(fs.readFileSync(hm._file, 'utf8')).hosts.find((x) => x.id === a).name === 'N6', 'U2: the act goes through the store\'s one writer — on disk once persisted() says so');
  const hh = storeOf(HostManager); const ha = hh.add({ name: 'Held', user: 'u', host: 'h.local', port: 22 }); holdIt(hh);
  ok(codeOf(() => hh.renameMachine(ha, 'Other')) === 'hosts-unread' && hh._state.hosts.find((x) => x.id === ha).name === 'Held', 'U2: a HELD list refuses by name (hosts-unread) and nothing is changed in memory');
  const TAKEN = "    if (this._state.hosts.some((x) => x.id !== id && x.name === to)) throw Object.assign(new Error('A host with that name exists'), { code: 'host-name-taken' });\n";
  ok(HOSTS_SRC.split(TAKEN).length === 2, 'CONTROL scope: the taken check is present once');
  const RH = require(MC.write('src/hosts.js', anchored(HOSTS_SRC, TAKEN, '', 'the rename takes a taken name'), 'no-taken')).HostManager;
  const hr = storeOf(RH); const r1 = hr.add({ name: 'One', user: 'u', host: 'one.local', port: 22 }); hr.add({ name: 'Two', user: 'u', host: 'two.local', port: 22 });
  ok(codeOf(() => hr.renameMachine(r1, 'Two')) === null, 'RED (a copy without the taken check): two machines end with one name — the leg above goes red');
}

console.log('— ② the door: the person\'s, refused while held, SAID only once durable —');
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
  // NOT durable: the change is kept and owed, NOTHING is said to the pages
  const hn = storeOf(HostManager); const na = hn.add({ name: 'Slow', user: 'u', host: 's.local', port: 22 });
  hn.persisted = async () => false; hn.whyNotDurable = () => ({ why: 'queued', ahead: 1 });
  const RN = mount(Routes, hn);
  const s1 = await RN.call({ params: { id: na }, body: { name: 'Slow Two' } });
  ok(s1.statusCode === 503 && RN.said.length === 0, 'U2: a write not yet on disk answers the not-durable 503 and broadcasts NOTHING (said only once durable)', { status: s1.statusCode, said: RN.said });
  const hh = storeOf(HostManager); const ha = hh.add({ name: 'Held', user: 'u', host: 'h.local', port: 22 }); holdIt(hh);
  const RHd = mount(Routes, hh);
  const h1 = await RHd.call({ params: { id: ha }, body: { name: 'Other' } });
  ok(h1.statusCode === 503 && h1.body.code === 'hosts-unread' && RHd.said.length === 0, 'U2: a held list refuses BEFORE anything (hosts-unread), nothing said', h1.body);
  const ORDER = "  if (await notDurable(res)) return;   // B-48a4: the change is kept and owed — nothing is said to the pages before it is on disk\n";
  ok(ROUTES_SRC.split(ORDER).length === 2, 'CONTROL scope: the door\'s durability wait is present once');
  const RR = require(MC.write('src/server/exit-routes.js', anchored(ROUTES_SRC, ORDER, '', 'the door says it before it is on disk'), 'said-first'));
  const hr = storeOf(HostManager); const ra = hr.add({ name: 'Fast', user: 'u', host: 'f.local', port: 22 });
  hr.persisted = async () => false; hr.whyNotDurable = () => ({ why: 'queued', ahead: 1 });
  const RX = mount(RR, hr);
  const x1 = await RX.call({ params: { id: ra }, body: { name: 'Fast Two' } });
  ok(RX.said.length > 0 && x1.statusCode === 200, 'RED (a copy without the wait): the pages are told a name not yet on disk — the leg above goes red', { said: RX.said });
}

console.log('— ③ the pairing words, the pull mount, the runs filter —');
{
  const DF = require(path.join(REPO, 'src/dial-facts.js'));
  const v = DF.pairRequestVerdict({ deviceId: 'pi4', expect: 'new', hosts: [{ id: 'host-dial-pi4', name: 'Garage Pi', deviceId: 'pi4', transport: 'dial' }] });
  ok(v.ok === false && v.code === 'already_paired' && v.name === 'Garage Pi' && /"Garage Pi"/.test(v.error) && /renamed/.test(v.error), 'U2: a new pairing typed with a renamed device\'s old name (its device id) is refused already_paired, naming the machine as it is called now', v);
  const v0 = DF.pairRequestVerdict({ deviceId: 'pi4', expect: 'new', hosts: [{ id: 'host-dial-pi4', name: 'pi4', deviceId: 'pi4', transport: 'dial' }] });
  ok(v0.code === 'already_paired' && !v0.name && !/renamed/.test(v0.error), 'U2: …and a device never renamed reads as before');
  const MM = read('src/machine-mounts.js');
  ok(MM.includes("const kept = !mountpoint ? this._state.mounts.find((m) => m.dir === 'pull' && m.hostId === hostId && m.remotePath === remotePath) : null;") && MM.includes("const mp = mountpoint || (kept && kept.mountpoint) || path.join(os.homedir(), 'vibespace-machines',"),
    'U2: an Add of a pull with no mount point first finds the machine\'s existing pull of that remote folder (by its id and the folder) — never a second mount at a renamed machine\'s new path');
  const EP = read('src/exit-proxy.js');
  ok(EP.includes("(refId && String(l.hostId || '') === refId)") && EP.includes('const all = this._hosts(); const hit = all.find((h) => h && h.id === machine)'), 'U2: the runs filter reads a name that names a machine NOW as its id — the lines written under a former name are found');
}

console.log('— ④ the page: the pencil, the house dialog, every page on any tab, the words —');
{
  const SM = read('src/lib/sidebar-mounts.js');
  ok(SM.includes("ibtn(MI.pencil, isDial ? tr('Rename this device') : tr('Rename machine'), () => { this._renameHost(h); }),") && /async _renameHost\(h\) \{[\s\S]{0,600}showInputDialog\(\{[\s\S]{0,900}validate: \(v\) =>/.test(SM) && SM.includes("api(`/api/hosts/${encodeURIComponent(h.id)}`, { method: 'PATCH', body: JSON.stringify({ name }) })"),
    'U2: the machine row\'s pencil opens the house one-field dialog (no native prompt), its validate refusing inline, and calls the ONE door');
  ok(SM.includes("if (this._activeTab !== 'mounts') { this._hostsData = null; this._ensureHostsData?.(); }") && SM.includes('if (msg.renamed) this.refresh?.();'), 'U2: every page, ON ANY TAB, reads the machines list again at a hosts change; a rename asks the session list again at once');
  ok(SM.includes("tr('pairing id {id}', { id: h.deviceId })") && SM.includes('isDial && h.deviceId && h.deviceId !== h.name'), 'U2: a renamed paired device shows its pairing id beside its name (the device\'s own words keep it)');
  const KEYS = ['Rename machine', 'Rename this device', 'Rename “{name}”', 'Name (the device keeps its pairing id “{id}”)', 'Give the machine a name', 'A machine’s name is at most 60 characters', 'A machine’s name holds no control character', 'Renamed to “{name}”', 'pairing id {id}', 'The device keeps the id it was paired with; its own words say this id'];
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const miss = KEYS.filter((k) => !ZH.includes(`  ${JSON.stringify(k)}:`) || !JA.includes(`  ${JSON.stringify(k)}:`));
  ok(miss.length === 0, 'U2: every new word has its zh and ja row', miss);
}

console.log('— ⑤ a WINDOWS machine renamed keeps its marks; a name holding a slash (主开发 r11489, unit two) —');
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
  // THE DOOR's RULE for a name holding a slash or a tilde (F1): ALLOWED — wherever a row is drawn the caller knows the name and takes it off exactly
  ok(hm.renameMachine(w, 'dev/box').changed === true && hm.renameMachine(w, '~lab').changed === true, 'U2: the door takes a name holding a slash or a tilde (the exact name comes off where the caller knows it — no rule needed)');
  const ks = keys(row('dev/box')), kt = keys(row('~lab'));
  ok(ks.archived === k1.archived && kt.archived === k1.archived && ks.fold === k1.fold && kt.fold === k1.fold, 'U2: …and its folders keep their keys under that name too', { ks, kt });
}

report();
