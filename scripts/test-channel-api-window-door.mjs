#!/usr/bin/env node
// test-channel-api-window-door — THE HOUR WINDOW's ONE DOOR (主开发 r5809; the owner's yes r5735; lane bl-proposals): the real grants
// store (src/server/grants-store.js) and the engine's grants module (src/server/channels-grants.js) in memory, and the raw-API
// orchestrator's openWindow / closeWindow over them.
//   ① THE ONE DOOR writes a conversation's window on its own channel-api entry (its tier untouched); every window listed
//   ② ANY OTHER WRITE of the row that adds, stretches or removes a window is refused (window_one_door) — the grants editor's road
//   ③ A TIER SAVE keeps a stored window as it is, keeps a window-only entry, and refuses a row that brings a window
//   ④ THE REVOKE takes it away; an entry left with no tier and no window leaves the row
//   ⑤ «Allow uploads for 1 hour» on the hub: the window opens to the end the card SHOWED (never past one hour), the class's covered
//      lines run, the owner's view lists it; a window refused runs nothing; the revoke
//   ⑥ RED CONTROLS (patched copies): the store's one-door guard cut; the tier save's carry cut
import { landingWriter, scratchDir, anchored } from './scratch.mjs';   // §113: the first import after node's own
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const GS = require(path.join(ROOT, 'src/server/grants-store.js')), CGM = require(path.join(ROOT, 'src/server/channels-grants.js'));
const WIN = require(path.join(ROOT, 'src/channel-api-window.js')), F = require(path.join(ROOT, 'src/channel-api.js'));
const ORCH = require(path.join(ROOT, 'src/server/channel-api.js')), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
const H = 3600e3;
const fresh = (CGMod = CGM, GSMod = GS) => { const st = GSMod.create({ memory: true }); const CG = CGMod.create({ grants: st }); CG.setApiRows('lark-1', [F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-ask', by: 'user' })], { by: 'user' }); return { st, CG }; };
const entryA = (CG) => CG.apiEntryOf('lark-1', A);
const tierA = (CG) => { const g = CG.apiGrants().find((x) => x.principal.id === 'conv-A' && x.scope.id === 'lark-1'); return g ? g.api : null; };

console.log('① the one door');
{
  const { CG } = fresh(), now = Date.now();
  const w = CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  const e = entryA(CG);
  ok(!!(w.ok && w.window.until === now + H && e && e.windows && e.windows.length === 1 && tierA(CG) === 'write-ask' && CG.apiWindows().length === 1 && CG.apiWindows()[0].conv === e.key),
    '① the one door writes the conversation\'s window on its own entry — its tier untouched — and every window is listed', { w, windows: CG.apiWindows() });
}

console.log('② any other write of a window is refused');
{
  const { st, CG } = fresh(), now = Date.now();
  CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  const [row] = st.rowsFor('channel-api', 'lark-1');
  const stretched = row.to.map((x) => (x.windows ? { ...x, windows: x.windows.map((y) => ({ ...y, until: y.until - 10 * 60e3 })) } : x));
  const dropped = row.to.map((x) => { if (!x.windows) return x; const { windows, ...rest } = x; return rest; });
  const r1 = st.set('channel-api', 'lark-1', { to: stretched, except: row.except || [] }, 'user'), r2 = st.set('channel-api', 'lark-1', { to: dropped, except: row.except || [] }, 'user');
  ok(!!(r1.ok === false && r1.code === 'window_one_door' && r2.ok === false && r2.code === 'window_one_door' && entryA(CG).windows.length === 1),
    '② a generic write that moves or removes a window is refused by name (window_one_door) — the stored window stands (a stretch past the hour the model refuses itself)', { r1: r1.code, r2: r2.code });
  const r3 = st.set('channel-api', 'lark-1', { to: row.to, except: row.except || [] }, 'user');
  ok(!!r3.ok, '② …a write that leaves the windows as stored goes on (the editor\'s other changes are not blocked)');
}

console.log('③ a tier save keeps a stored window');
{
  const { CG } = fresh(), now = Date.now();
  CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'large-body', { now, by: 'user' }), { by: 'user' });   // B has no tier entry: a window-only entry
  const r = CG.setApiRows('lark-1', [F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-auto', by: 'user' })], { by: 'user' });
  const brings = CG.setApiRows('lark-1', [{ ...F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-ask', by: 'user' }), windows: [{ kind: 'window', cls: 'upload', until: now + H, at: now }] }], { by: 'user' });
  ok(!!(r.ok && tierA(CG) === 'write-auto' && entryA(CG).windows.length === 1 && CG.apiWindows().length === 2 && brings.ok === false && brings.code === 'window_one_door'),
    '③ a tier save keeps the stored windows (its own conversation\'s and a window-only entry), and refuses a row that brings one', { windows: CG.apiWindows().length, brings: brings.code });
}

console.log('④ the revoke');
{
  const { CG } = fresh(), now = Date.now();
  CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  CG.setApiWindow('lark-1', A, (e) => ({ ok: true, entry: WIN.close(e, 'upload') }), { by: 'user' });
  CG.setApiWindow('lark-1', B, (e) => ({ ok: true, entry: WIN.close(e, 'upload') }), { by: 'user' });
  ok(!!(CG.apiWindows().length === 0 && tierA(CG) === 'write-ask' && CG.apiEntryOf('lark-1', B) === null), '④ the revoke takes the window away; A keeps its tier; B\'s window-only entry leaves the row');
}

console.log('⑤ «Allow uploads for 1 hour» on the hub');
const hubWorld = async () => {
  const { CG } = fresh();
  const dir = scratchDir('api-window-door'), e = { rows: [] }, sent = [];
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.setApiWindow = async (cred, p, fn, o) => CG.setApiWindow(cred, p, fn, o);
  e.apiWindows = () => CG.apiWindows();
  e.apiEntryOf = (cred, p) => CG.apiEntryOf(cred, p);
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-W', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = ORCH.create({ dataDir: dir, engine: e, fetchFn: async (url) => { sent.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {}, writer: landingWriter(), log: { log() {}, info() {}, warn() {}, error() {} } });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }], { by: 'user' });
  return { api, sent, CG };
};
{
  const Wd = await hubWorld(), now = Date.now();
  const ids = [];
  for (let i = 0; i < 3; i++) { const r = await Wd.api.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file_name"\r\n\r\nphoto-${i}.jpg\r\n--zz--\r\n`) }); ids.push(r.proposal.id); }
  const items = ids.map((id) => ({ id, shown: Wd.api.ownerView().proposals.find((p) => p.id === id).digest }));
  const shown = now + 40 * 60e3;
  const r = await Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items, seen: ids, until: shown });
  const v = Wd.api.ownerView();
  ok(!!(r.ok && r.window && r.window.until === shown && r.ran.filter((x) => x.ok).length === 3 && Wd.sent.length === 3 && v.windows.length === 1 && v.windows[0].until === shown),
    '⑤ the hour opens to the end the card SHOWED (40 min here), the class\'s covered lines run, the owner\'s view lists the window', { window: r.window, ran: r.ran, windows: v.windows });
  const past = await Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items: [], seen: [], until: Date.now() - 1 });
  const wrong = await Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'write', items: [] });
  ok(!!(past.ok === false && past.code === 'window_end_required' && wrong.ok === false && wrong.code === 'window_class_not_allowed'), '⑤ an end already past, or a write\'s class: refused by name, nothing runs', { past: past.code, wrong: wrong.code });
  const c = await Wd.api.closeWindow('lark-1', 'conv-A', 'upload');
  ok(!!(c.ok && Wd.api.ownerView().windows.length === 0), '⑤ the revoke from the API access dialog takes it away');
}

console.log('⑥ red controls (patched copies)');
{
  const M = mutantCopies('api-window-door', ROOT);
  const GSP = path.join(ROOT, 'src/server/grants-store.js'), CGP = path.join(ROOT, 'src/server/channels-grants.js');
  const NoGuard = M.load('src/server/grants-store.js', anchored(fs.readFileSync(GSP, 'utf8'), "    if (door === 'channel-api' && !windowDoor && windowsOfRow(was) !== windowsOfRow(v.row)) return", "    if (false) return", 'the one-door guard cut'), 'no-guard');
  { const { st, CG } = fresh(CGM, NoGuard), now = Date.now(); CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const [row] = st.rowsFor('channel-api', 'lark-1'); const r = st.set('channel-api', 'lark-1', { to: row.to.map((x) => (x.windows ? { ...x, windows: x.windows.map((y) => ({ ...y, until: y.until - 10 * 60e3 })) } : x)), except: [] }, 'user');
    ok(!!r.ok, 'RED ② the one-door guard cut: a generic write MOVES the window'); }
  const NoCarry = M.load('src/server/channels-grants.js', anchored(fs.readFileSync(CGP, 'utf8'), "    for (const w of kept.values()) to.push({ ...GM.bareOf(w), windows: w.windows });\n", '', 'the carry of window-only entries cut'), 'no-carry');
  { const { CG } = fresh(NoCarry), now = Date.now(); CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-auto', by: 'user' })], { by: 'user' });
    ok(!!(r.ok === false && r.code === 'window_one_door') || CG.apiWindows().length === 0, 'RED ③ the tier save\'s carry cut: the save would DROP the window-only entry (refused by the store, or lost)'); }
}

report();
