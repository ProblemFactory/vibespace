#!/usr/bin/env node
// test-channel-api-window-door — THE HOUR WINDOW's ONE DOOR (主开发 r5809; the owner's yes r5735; lane bl-proposals): the real grants
// store (src/server/grants-store.js) and the engine's grants module (src/server/channels-grants.js) in memory, and the raw-API
// orchestrator's openWindow / closeWindow over them.
//   ① THE ONE DOOR writes a conversation's window on its own channel-api entry (its tier untouched); every window listed
//   ② ANY OTHER WRITE of the row that adds, stretches or moves a window is refused (window_one_door) — the grants editor's road; a write
//      that only ENDS one (leaves it out) is any writer's (r5931 M5: ending never grants)
//   ③ A TIER SAVE keeps a stored window as it is, keeps a window-only entry, and refuses a row that brings a window
//   ④ THE REVOKE takes it away; an entry left with no tier and no window leaves the row
//   ⑤ «Allow uploads for 1 hour» on the hub: the window opens to the end the card SHOWED (never past one hour), the class's covered
//      lines run, the owner's view lists it; a window refused runs nothing; the revoke
//   ⑥ RED CONTROLS (patched copies): the store's one-door guard cut; the tier save's carry cut
//   ⑦ r5931 M5 / (f): TAKING ACCESS AWAY ENDS THE HOUR — a tier removed or lowered, an account removed; an ended window leaves at every
//      write of its row (each with its red)
//   ⑧ r5931 M3: the FOUR PRESSES through the real routes file over the real orchestrator — a page of this hub does each; an agent's, a
//      job's and an automation's sign-in, another site and no page at all are refused, nothing run, no window written; the page's route
//      table is the router's; RED: the person verdict cut from the hour's route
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
const fresh = (CGMod = CGM, GSMod = GS, clock = null) => { const st = GSMod.create({ memory: true }); const CG = CGMod.create({ grants: st, ...(clock ? { now: () => clock.t } : {}) });   // r5931 (f): a clock the legs move (time passing)
  CG.setApiRows('lark-1', [F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-ask', by: 'user' })], { by: 'user' }); return { st, CG }; };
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
  const r1 = st.set('channel-api', 'lark-1', { to: stretched, except: row.except || [] }, 'user'), stood = entryA(CG).windows.length;
  const r2 = st.set('channel-api', 'lark-1', { to: dropped, except: row.except || [] }, 'user');
  ok(!!(r1.ok === false && r1.code === 'window_one_door' && stood === 1),
    '② a generic write that MOVES a window is refused by name (window_one_door) — the stored window stands (a stretch past the hour the model refuses itself)', { r1: r1.code });
  ok(!!(r2.ok && !(entryA(CG).windows || []).length), '② …a write that only ENDS it (leaves it out) is any writer\'s (r5931 M5: ending never grants)', { r2: r2.code || 'ok' });
  CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' });
  const r3 = st.set('channel-api', 'lark-1', { to: st.rowsFor('channel-api', 'lark-1')[0].to, except: row.except || [] }, 'user');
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
const hubWorld = async (Orch = ORCH) => {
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
  const api = Orch.create({ dataDir: dir, engine: e, fetchFn: async (url) => { sent.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {}, writer: landingWriter(), log: { log() {}, info() {}, warn() {}, error() {} } });
  // r6818 (r6167's shape, 主开发): every world is a NEW channel API on ONE folder (scratchDir names one a process) that holds the earlier
  // worlds' record, and an instance's START SWEEP removes a body file its own record does not name — another instance's temp mid-write
  // (a hosted proof read api_body_not_kept once). The world waits for ITS OWN start sweep to END before it is used (its timer turned,
  // then the sweep in flight joined), so no instance's sweep is in flight under a later world's call
  await new Promise((res) => setTimeout(res, 0)); await api.moveBodies({ sweep: true });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }], { by: 'user' });
  return { api, sent, CG, e };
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
  const NoGuard = M.load('src/server/grants-store.js', anchored(fs.readFileSync(GSP, 'utf8'), "    if (door === 'channel-api' && !windowDoor && addsWindow(was, v.row)) return", "    if (false) return", 'the one-door guard cut'), 'no-guard');
  { const { st, CG } = fresh(CGM, NoGuard), now = Date.now(); CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const [row] = st.rowsFor('channel-api', 'lark-1'); const r = st.set('channel-api', 'lark-1', { to: row.to.map((x) => (x.windows ? { ...x, windows: x.windows.map((y) => ({ ...y, until: y.until - 10 * 60e3 })) } : x)), except: [] }, 'user');
    ok(!!r.ok, 'RED ② the one-door guard cut: a generic write MOVES the window'); }
  const NoCarry = M.load('src/server/channels-grants.js', anchored(fs.readFileSync(CGP, 'utf8'), "    for (const w of kept.values()) if (w.windows.length) to.push({ ...GM.bareOf(w.e), windows: w.windows });\n", '', 'the carry of window-only entries cut'), 'no-carry');
  { const { CG } = fresh(NoCarry), now = Date.now(); CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [F.apiGrant({ principal: A, cred: 'lark-1', tier: 'write-auto', by: 'user' })], { by: 'user' });
    ok(!!(r.ok === false && r.code === 'window_one_door') || CG.apiWindows().length === 0, 'RED ③ the tier save\'s carry cut: the save would DROP the window-only entry (refused by the store, or lost)'); }
  // B-574d (主开发 r17708): the hour's write that the disk did not take: nothing runs, and which half of it stands goes on to the page (src/lib/utils.js grantHalfWords)
  const halves = async (Orch) => { const Wd = await hubWorld(Orch), no = (half) => { Wd.e.setApiWindow = async () => ({ ok: false, code: 'not_written', error: 'the storage did not write it', half }); };
    no('given'); const o = await Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items: [], seen: [], until: Date.now() + 30 * 60e3 });
    no('taken'); const c = await Wd.api.closeWindow('lark-1', 'conv-A', 'upload'); return [o.code, o.grantHalf || null, !!o.window, c.ok, c.code, c.grantHalf || null, Wd.sent.length]; };
  const said = await halves(ORCH), HALF = ', ...(w && w.half ? { grantHalf: w.half } : {}) };';
  const Mute = M.load('src/server/channel-api.js', anchored(anchored(fs.readFileSync(path.join(ROOT, 'src/server/channel-api.js'), 'utf8'), "'the hour was not opened — nothing ran'" + HALF, "'the hour was not opened — nothing ran' };", 'the opening says no half'),
    "'the window could not be taken away'" + HALF, "'the window could not be taken away' };", 'the end says no half'), 'mute');
  const red = await halves(Mute);
  ok(JSON.stringify(said) === JSON.stringify(['not_written', 'given', false, false, 'not_written', 'taken', 0]) && red[1] === null && red[5] === null, '⑤ an hour whose write the disk did not take: nothing runs, and the page hears which half stands, of the opening and of the end · RED: it hears a code alone', { said, red });
}

console.log('⑦ r5931 M5 / (f): taking access away ends the hour');
const windowsOf = (CG, who) => ((CG.apiEntryOf('lark-1', who) || {}).windows || []).length;
const grant = (who, tier) => F.apiGrant({ principal: who, cred: 'lark-1', tier, by: 'user' });
const endsRun = (CGMod = CGM) => {
  const R = {}, now = Date.now();
  { const { CG } = fresh(CGMod); CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [], { by: 'user' }); R.removed = !!r.ok && windowsOf(CG, A) === 0 && CG.apiWindows().length === 0;
    R.named = Array.isArray(r.endedWindows) && r.endedWindows.length === 1 && r.endedWindows[0].cls === 'upload' && r.endedWindows[0].conv === 'conv-A';   // r5982 (b): the save NAMES the standing hour it ended
    const back = CG.setApiRows('lark-1', [grant(A, 'write-ask')], { by: 'user' }); R.notBack = !!back.ok && windowsOf(CG, A) === 0; }
  { const { CG } = fresh(CGMod); CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [grant(A, 'read')], { by: 'user' }); R.lowered = !!r.ok && windowsOf(CG, A) === 0; }
  { const { CG } = fresh(CGMod); CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [], { by: 'user' }); R.windowOnly = !!r.ok && windowsOf(CG, B) === 0; }
  { const { CG } = fresh(CGMod); CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const r = CG.setApiRows('lark-1', [grant(A, 'write-ask')], { except: [{ kind: 'agent', id: 'conv-B' }], by: 'user' }); R.exceptAdded = !!r.ok && windowsOf(CG, B) === 0; }   // r5982 (a): an exception ADDED takes the access a window-only entry came by
  { const { CG } = fresh(CGMod); CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now, by: 'user' }), { by: 'user' }); const had = tierA(CG); const r = CG.removeAccount('lark-1', { by: 'user' }); R.account = had === 'write-ask' && !!r.ok && CG.apiWindows().length === 0 && tierA(CG) === null; }
  { const clock = { t: now - 2 * H }, { CG } = fresh(CGMod, GS, clock);   // opened two hours ago (the clock then), ended an hour ago (the clock now)
    CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'upload', { now: clock.t, by: 'user' }), { by: 'user' }); const had = windowsOf(CG, A);
    clock.t = now; const r = CG.setApiRows('lark-1', [grant(A, 'write-auto')], { by: 'user' }); R.pruneSave = had === 1 && !!r.ok && windowsOf(CG, A) === 0;
    clock.t = now - 2 * H; CG.setApiWindow('lark-1', B, (e) => WIN.open(e, 'upload', { now: clock.t, by: 'user' }), { by: 'user' }); const hadB = windowsOf(CG, B);
    clock.t = now; CG.setApiWindow('lark-1', A, (e) => WIN.open(e, 'large-body', { now, by: 'user' }), { by: 'user' });
    R.pruneDoor = hadB === 1 && CG.apiWindows().length === 1 && CG.apiWindows()[0].cls === 'large-body' && CG.apiEntryOf('lark-1', B) === null; }
  return R;
};
{
  const R = endsRun();
  ok(R.removed && R.notBack && R.named, '⑦ a save that REMOVES the conversation\'s tier ends its hour in the same act — its reply NAMES the hour it ended (r5982 (b)) — and the tier given back inside the hour brings no window back', R);
  ok(R.exceptAdded, '⑦ r5982 (a): an exception ADDED (the conversation left out of the access it came by) ends its window-only hour too', R);
  ok(R.lowered, '⑦ a save that LOWERS it (write-ask → read) ends it too', R);
  ok(R.windowOnly, '⑦ a window-only entry (its tier came another way) ends when the save takes away the access it came by', R);
  ok(R.account, '⑦ the ACCOUNT removed: its windows end with it, and its TIERS go too (主开发 r13977 K1: a removed account keeps no grant of any kind — the next record on its id inherits nothing)', R);
  ok(R.pruneSave && R.pruneDoor, '⑦ (f) an ENDED window leaves at every write of its row — a tier save, and the window door\'s own write (an entry left with nothing leaves the row)', R);
  const M7 = mutantCopies('api-window-door-m5', ROOT);
  const Keeps = M7.load('src/server/channels-grants.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/channels-grants.js'), 'utf8'), "      .map(([k, e]) => [k, { e, windows: (e.tier ? shrank(e) : othersShrank) ? [] : e.windows.filter((w) => Number(w.until) > t0) }]));",
    "      .map(([k, e]) => [k, { e, windows: e.windows }]));", 'the tier save keeps every window (the release)'), 'keeps');
  const red = endsRun(Keeps);
  ok(!red.removed && !red.lowered && !red.pruneSave, 'RED ⑦ a tier save that keeps every window: the tier removed or lowered keeps its hour, and an ended one stays', red);
  // 主开发 r13977 K1 (a): RED — the release's removal (its hour windows end, its TIERS stay), a placed change of the tip's line in a copy
  const KeepsTier = M7.load('src/server/channels-grants.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/channels-grants.js'), 'utf8'),
    "    { const [api] = s.rowsFor(DOORS.api, String(adapterId)); if (api) list.push({ door: DOORS.api, resource: String(adapterId), to: [], except: [], removePlaces: true, removeExcept: storedExcept(s, DOORS.api, String(adapterId)) }); }",
    "    { const [api] = s.rowsFor(DOORS.api, String(adapterId)); if (api && Array.isArray(api.to) && api.to.some((e) => e && Array.isArray(e.windows) && e.windows.length)) list.push({ door: DOORS.api, resource: String(adapterId), to: api.to.map((e) => { if (!Array.isArray(e.windows)) return e; const { windows, ...rest } = e; return rest; }).filter((e) => e.tier), except: Array.isArray(api.except) ? api.except : [], removeExcept: [] }); }",
    'the removal keeps the tiers (the release)'), 'keeps-tier');
  const redK1 = endsRun(KeepsTier);
  ok(!redK1.account, 'RED ⑦ K1 (the release\'s removal, in a copy): the account removed keeps its tier row — the next record on its id would inherit it', redK1);
}

// r5982 (a): THE HOUR DOES NOT COME BACK WHEN ACCESS COMES BACK by a road that writes no row (a Task Group left): the first call judged
// WITHOUT the access ends the conversation's windows; given back inside the hour, the next upload waits for its card
const lostRun = async (Orch) => {
  const Wd = await hubWorld(Orch); await Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items: [], seen: [], until: Date.now() + 30 * 60e3 });
  const had = Wd.CG.apiWindows().length;
  const tiers = Wd.e.rows; Wd.e.rows = [];   // the access gone by another road (the tier list the call road reads: a Task Group left)
  const gone = await Wd.api.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/upload/v1/files', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from('--zz\r\nContent-Disposition: form-data; name="file"; filename="a.png"\r\n\r\nPNG\r\n--zz--\r\n') });
  await new Promise((res) => setImmediate(res));
  Wd.e.rows = tiers;   // …and given back inside the hour
  const back = await Wd.api.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/upload/v1/files', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from('--zz\r\nContent-Disposition: form-data; name="file"; filename="b.png"\r\n\r\nPNG\r\n--zz--\r\n') });
  return { had, gone, back, left: Wd.CG.apiWindows().length };
};
{
  const L = await lostRun(ORCH);
  ok(L.had === 1 && L.gone.code === 'api_not_granted' && L.left === 0 && L.back.code === 'api_pending', '⑦ r5982 (a): the first call judged WITHOUT the access ends the hour; the access given back inside the hour, the next upload waits for its card', { had: L.had, gone: L.gone.code, left: L.left, back: L.back.code });
  const M8 = mutantCopies('api-window-door-lost', ROOT);
  const Keep = M8.load('src/server/channel-api.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/channel-api.js'), 'utf8'), '    endHourOf(ctx, cred);   // r5982 (a)', '    // (cut) r5982 (a)', 'the end on a call judged without access cut'), 'keep');
  const red = await lostRun(Keep);
  ok(red.left === 1 && red.back.ok === true, 'RED ⑦ the end cut: the hour stays on disk while the access is gone, and comes back ALIVE with it — the upload runs with no card', { left: red.left, back: red.back.code || 'ran' });
}

console.log('⑧ r5931 M3: the four presses through the real router');
{
  const express = require('express'), http = require('http'), Module = require('module');
  const ROUTES = path.join(ROOT, 'src/routes/channels.js'), RSRC = fs.readFileSync(ROUTES, 'utf8');
  const routerFrom = (source) => { const m = new Module(`${ROUTES}#window-door`, null); m.filename = ROUTES; m.paths = Module._nodeModulePaths(path.dirname(ROUTES)); m._compile(source, ROUTES); return m.exports; };
  const serve = async (mod, api) => {
    mod.setup({ getEngine: () => ({ rawApi: api }) });
    const app = express(); app.use(express.json()); app.use(mod.router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const own = `http://127.0.0.1:${srv.address().port}`;
    const send = async (method, p, headers, body) => { const r = await fetch(own + p, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body || {}) }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, code: j && j.code, j }; };
    return { send, mod, close: () => new Promise((r) => { if (typeof srv.closeAllConnections === 'function') srv.closeAllConnections(); srv.close(r); }) };   // the fetch client's idle keep-alive sockets closed first (else the close waits out their timeout)
  };
  const upload = (i) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file"; filename="p-${i}.png"\r\nContent-Type: image/png\r\n\r\nPNG${i}\r\n--zz--\r\n`) });
  const Wd = await hubWorld();
  const ids = []; for (let i = 0; i < 4; i++) ids.push((await Wd.api.call(A, upload(i))).proposal.id);
  const st = (id) => (Wd.api.ownerView().proposals.find((p) => p.id === id) || {}).status;
  const cover = (xs) => ({ conv: 'conv-A', cred: 'lark-1', items: xs.map((id) => ({ id, shown: Wd.api.ownerView().proposals.find((p) => p.id === id).digest })), seen: xs });
  const S = await serve(routerFrom(RSRC), Wd.api);
  const PAGE = { 'Sec-Fetch-Site': 'same-origin' };
  const REFUSED = [['an agent\'s sign-in (vsst_)', { Authorization: 'Bearer vsst_x', ...PAGE }, 'agent-forbidden'], ['a job\'s (jbt_)', { Authorization: 'Bearer jbt_x', ...PAGE }, 'agent-forbidden'], ['an automation key (vsak_)', { Authorization: 'Bearer vsak_x', ...PAGE }, 'agent-forbidden'], ['another site', { 'Sec-Fetch-Site': 'cross-site' }, 'cross_site'], ['no page at all', {}, 'cross_site']];
  const presses = (xs) => [['POST', '/api/channels/api/cards/approve', cover(xs)], ['POST', '/api/channels/api/cards/deny', cover(xs)], ['POST', '/api/channels/api/cards/window', { ...cover(xs), cls: 'upload', until: Date.now() + 40 * 60e3 }]];
  const bad = [];
  for (const [who, h, code] of REFUSED) for (const [m, p, b] of presses(ids.slice(0, 3))) { const r = await S.send(m, p, h, b); if (r.status !== 403 || r.code !== code) bad.push(`${who} ${p}: ${r.status} ${r.code}`); }
  ok(!bad.length && Wd.sent.length === 0 && ids.every((id) => st(id) === 'pending') && Wd.CG.apiWindows().length === 0,
    '⑧ the approve, the deny and the hour refused by name to an agent\'s, a job\'s and an automation\'s sign-in, another site and no page at all — nothing ran, nothing denied, no window written', bad);
  const a = await S.send('POST', '/api/channels/api/cards/approve', PAGE, cover([ids[0]]));
  const d = await S.send('POST', '/api/channels/api/cards/deny', PAGE, cover([ids[1]]));
  const w = await S.send('POST', '/api/channels/api/cards/window', PAGE, { ...cover([ids[2]]), cls: 'upload', until: Date.now() + 40 * 60e3 });
  ok(!!(a.status === 200 && st(ids[0]) === 'ran' && d.status === 200 && st(ids[1]) === 'rejected' && w.status === 200 && st(ids[2]) === 'ran' && Wd.CG.apiWindows().length === 1 && Wd.sent.length === 2),
    '⑧ this hub\'s page does each: the approve runs its line, the deny denies its line, the hour opens and runs its class\'s line', { a: a.status, d: d.status, w: w.status, windows: Wd.CG.apiWindows().length });
  const rbad = [];
  for (const [who, h, code] of REFUSED) { const r = await S.send('DELETE', '/api/channels/api/lark-1/windows', h, { conv: 'conv-A', cls: 'upload' }); if (r.status !== 403 || r.code !== code) rbad.push(`${who}: ${r.status} ${r.code}`); }
  const rv = await S.send('DELETE', '/api/channels/api/lark-1/windows', PAGE, { conv: 'conv-A', cls: 'upload' });
  ok(!rbad.length && rv.status === 200 && Wd.CG.apiWindows().length === 0, '⑧ the revoke: refused by name to every one of them (the window stands), done by the page', rbad);
  const VSRC = fs.readFileSync(path.join(ROOT, 'src/lib/channel-api-card-view.js'), 'utf8'), DSRC = fs.readFileSync(path.join(ROOT, 'src/lib/channel-api-dialog.js'), 'utf8');
  const table = /const GROUP_ROUTES = Object\.freeze\(\{ approve: '([^']+)', deny: '([^']+)', hour: '([^']+)' \}\);/.exec(VSRC);
  const routes = S.mod.router.stack.filter((l) => l.route).map((l) => `${Object.keys(l.route.methods).join(',')} ${l.route.path}`);
  ok(!!(table && [table[1], table[2], table[3]].every((p) => routes.includes(`post ${p}`)) && routes.includes('delete /api/channels/api/:cred/windows') && DSRC.includes("`/api/channels/api/${encodeURIComponent(cur.id)}/windows`, { method: 'DELETE'")),
    '⑧ the page\'s own table of routes (GROUP_ROUTES) and the dialog\'s revoke are the router\'s routes — a route renamed under the page is red here', table && table.slice(1));
  await S.close();
  const cut = "const who = personVerdict(req); if (!who.ok) return bad(res, 403, DECIDE_REFUSED[who.code] || DECIDE_REFUSED.cross_site, { code: who.code }); const b = req.body || {}; coverAnswer(res, await rawApi().openWindow(";
  const RED = RSRC.includes(cut) ? RSRC.replace(cut, "const b = req.body || {}; coverAnswer(res, await rawApi().openWindow(") : null;
  ok(!!RED, '⑧ (the red copy\'s anchor: the hour route\'s verdict, before its rawApi() call)');
  const Wd2 = await hubWorld(); const i2 = (await Wd2.api.call(A, upload(9))).proposal.id;
  const S2 = await serve(routerFrom(RED || RSRC), Wd2.api);
  const r2 = await S2.send('POST', '/api/channels/api/cards/window', {}, { conv: 'conv-A', cred: 'lark-1', items: [{ id: i2, shown: Wd2.api.ownerView().proposals.find((p) => p.id === i2).digest }], seen: [i2], cls: 'upload', until: Date.now() + 40 * 60e3 });
  ok(r2.status === 200 && Wd2.CG.apiWindows().length === 1, 'RED ⑧ the verdict cut from the hour\'s route: a request with NO page opens the hour (and runs its line)', { status: r2.status, windows: Wd2.CG.apiWindows().length });
  await S2.close();
}

report();
