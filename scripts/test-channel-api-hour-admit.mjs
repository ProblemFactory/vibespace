#!/usr/bin/env node
// test-channel-api-hour-admit — A CALL UNDER THE HOUR (主开发 r5809; the owner's yes r5735; lane bl-proposals): the raw-API orchestrator's
// call road over the real grants module in memory and a stand-in vendor.
//   ① UNDER A LIVE WINDOW an upload of THIS conversation on THIS account RUNS: no card, nothing waits, its log line «by window:upload»
//   ② SHOWN, FOLDED, NEVER DROPPED: the first call is said at once, the calls right after it are counted into ONE more notice; every
//      notice its own key; the words name the call and the account
//   ③ NEVER UNDER IT: a write, a delete, a POST overriding to DELETE, another conversation, after the revoke — each still waits
//   ④ RED CONTROL (a patched copy): the admission cut — every upload waits again
//   ⑤ r5931 M4: EVERY CALL THE HOUR SENT IS SHOWN — one the vendor answered badly, one that timed out (it may have run): each said at once,
//      alone; a call refused before anything was sent says nothing (+ its red: the notice only when it ended well)
//   ⑥ r5931 (a): THE HOUR ADMITS WHAT ITS WORDS NAME — a multipart write with no FILE part, to a path that is not an upload's, waits for
//      its card; with a file part it runs (+ its red); (j) a call under the hour counts against the day's budget
//   The fold ends by its own timer, handed in (a seam the suite fires) — no wall clock judges a leg (r5931 (j))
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
const GS = require(path.join(ROOT, 'src/server/grants-store.js')), CGM = require(path.join(ROOT, 'src/server/channels-grants.js')), F = require(path.join(ROOT, 'src/channel-api.js'));
const ORCHP = path.join(ROOT, 'src/server/channel-api.js'), ORCH = require(ORCHP), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
const UP = (i) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file_name"\r\n\r\nphoto-${i}.jpg\r\n--zz\r\nContent-Disposition: form-data; name="file"; filename="photo-${i}.jpg"\r\nContent-Type: image/jpeg\r\n\r\nJPG${i}\r\n--zz--\r\n`) });   // r5982 (e): an upload is a body with a FILE part (upload_all is no «upload» segment)
const world = async (Orch, { fetch = null, perDay = null, bearerFails = () => false } = {}) => {
  const st = GS.create({ memory: true }), CG = CGM.create({ grants: st });
  const dir = scratchDir('api-hour-admit'), e = { rows: [] }, sent = [], notices = [];
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.setApiWindow = async (cred, p, fn, o) => CG.setApiWindow(cred, p, fn, o);
  e.apiWindows = () => CG.apiWindows();
  e.apiEntryOf = (cred, p) => CG.apiEntryOf(cred, p);
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => { if (bearerFails()) throw new Error('made-up: the sign-in expired'); return 'u-TOKEN-H'; }, gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const folds = [];   // the fold's timers, handed in: the suite ends a fold when it says so (never a sleep)
  const api = Orch.create({ dataDir: dir, engine: e, fetchFn: async (url, init) => { sent.push(String(url)); return fetch ? fetch(url, init) : new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {},
    writer: landingWriter(), log: { log() {}, info() {}, warn() {}, error() {} }, notice: (key, text, o) => notices.push({ key, text, i18n: o && o.i18n, keep: o ? o.keep : undefined }), hourFoldMs: 40, foldTimer: (fn) => { folds.push(fn); return {}; } });
  // r6818 (r6167's shape, 主开发): every world is a NEW channel API on ONE folder (scratchDir names one a process) that holds the earlier
  // worlds' record, and an instance's START SWEEP removes a body file its own record does not name — another instance's temp mid-write
  // (a hosted proof read api_body_not_kept once). The world waits for ITS OWN start sweep to END before it is used (its timer turned,
  // then the sweep in flight joined), so no instance's sweep is in flight under a later world's call
  await new Promise((res) => setTimeout(res, 0)); await api.moveBodies({ sweep: true });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask', ...(perDay ? { perDay } : {}) }, { principal: B, tier: 'write-ask' }], { by: 'user' });
  return { api, sent, notices, dir, endFolds: () => { for (const fn of folds.splice(0)) fn(); } };
};
const opened = async (Wd) => Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items: [], seen: [], until: Date.now() + 30 * 60e3 });
const logOf = (Wd) => { const f = path.join(Wd.dir, 'channels', 'lark-1', 'api.ndjson'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };

console.log('① under a live window');
const scene = async (Orch) => {
  const Wd = await world(Orch);
  const w = await opened(Wd);
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await Wd.api.call(A, UP(i))).code || 'ran');
  Wd.endFolds();   // the fold's end, by its own timer's callback
  return { Wd, w, codes };
};
{
  const { Wd, w, codes } = await scene(ORCH);
  const byWin = logOf(Wd).filter((l) => l.by === 'window:upload');
  ok(!!(w.ok && codes.every((c) => c === 'ran') && Wd.sent.length === 3 && Wd.api.ownerView().proposals.filter((p) => p.status === 'pending').length === 0 && byWin.length === 3),
    '① three uploads under the hour RUN — no card, nothing waits, each log line «by window:upload»', { codes, sent: Wd.sent.length, byWin: byWin.length });
  ok(!!(Wd.api.ownerView().windows.length === 1 && Wd.api.ownerView().windows[0].ran === 3), '① (h) the owner\'s view counts what ran under the window (3) — the API access dialog says it beside the window', Wd.api.ownerView().windows);
  console.log('② shown, folded, never dropped');
  const keys = new Set(Wd.notices.map((n) => n.key));
  ok(Wd.notices.length > 0 && Wd.notices.every((n) => n.keep === false), '② (g) every hour notice asks the server\'s sent-notices table to keep nothing (its key is its own: the table would grow by one a call)', Wd.notices.map((n) => n.keep));
  ok(!!(Wd.notices.length === 2 && keys.size === 2 && /^Ran under your hour: /.test(Wd.notices[0].text) && /Lark · ops/.test(Wd.notices[0].text) && /^Ran 2 more under your hour through Lark · ops/.test(Wd.notices[1].text) && Wd.notices[1].i18n && Wd.notices[1].i18n.params.n === 2),
    '② the first call said at once, the two after it folded into ONE more notice — each its own key, the call and the account named', Wd.notices.map((n) => n.text));
}

console.log('③ never under it');
{
  const Wd = await world(ORCH);
  await opened(Wd);
  const write = await Wd.api.call(A, { cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'application/json' }, body: Buffer.from('{"receive_id":"oc_1","msg_type":"text"}') });
  const del = await Wd.api.call(A, { cred: 'lark-1', method: 'DELETE', path: '/open-apis/drive/v1/files/fldOld' });
  const other = await Wd.api.call(B, UP(9));
  const over = await Wd.api.call(A, { ...UP(7), headers: { ...UP(7).headers, 'X-HTTP-Method-Override': 'DELETE' } });   // by what it DOES: a delete — never under the hour (the fence may refuse the header first: either way it does not run)
  await Wd.api.closeWindow('lark-1', 'conv-A', 'upload');
  const after = await Wd.api.call(A, UP(8));
  ok(!!(write.code === 'api_pending' && del.code === 'api_pending' && other.code === 'api_pending' && after.code === 'api_pending' && over.code === 'api_header_refused' && Wd.sent.length === 0),
    '③ a write, a delete, another conversation\'s upload, an upload after the revoke: none runs under the hour; a POST overriding to DELETE is refused by the FENCE first (api_header_refused — the hour\'s own classOf has its red in test-channel-api-group ⑦)', { write: write.code, del: del.code, over: over.code, other: other.code, after: after.code });
}

console.log('④ red control (a patched copy)');
{
  const M = mutantCopies('api-hour-admit', ROOT);
  const NoAdmit = M.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), "      if (lw && uploads()) underHour = { cls: hcls, until: lw.until, at: lw.at };\n", '', 'the admission cut'), 'no-admit');
  const { Wd, codes } = await scene(NoAdmit);
  ok(!!(codes.every((c) => c === 'api_pending') && Wd.sent.length === 0), 'RED ① the admission cut: every upload under the hour WAITS again (a card each)', codes);
}

console.log('⑤ r5931 M4: every call the hour sent is shown');
const failRun = async (Orch) => {
  let mode = 'ok', expire = false;
  const Wd = await world(Orch, { bearerFails: () => expire, fetch: async () => { if (mode === '500') return new Response('{"code":99}', { status: 500, headers: { 'content-type': 'application/json' } }); if (mode === 'timeout') { const e = new Error('made-up: the operation timed out'); e.name = 'TimeoutError'; throw e; } return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); } });
  await opened(Wd);
  mode = '500'; const a = await Wd.api.call(A, UP(1));
  mode = 'timeout'; const b = await Wd.api.call(A, UP(2));
  mode = 'ok'; expire = true; const c = await Wd.api.call(A, UP(3));
  Wd.endFolds();
  return { Wd, a, b, c };
};
{
  const { Wd, a, b, c } = await failRun(ORCH);
  const t = Wd.notices.map((n) => n.text);
  ok(!!(a.status === 500 && t.some((x) => /^Sent under your hour, and the vendor answered 500: /.test(x)) && t.some((x) => /^Sent under your hour, but no answer came in time — it may have run: /.test(x)) && t.length === 2 && c.code === 'api_cred_expired'),
    '⑤ a call the vendor answered 500 and one that timed out (it may have run) are each SHOWN, saying it did not end well; one refused before anything was sent says nothing', t);
  const M5 = mutantCopies('api-hour-admit-m4', ROOT);
  const OkOnly = M5.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), '    if (underHour && sent) hourSaid(', '    if (underHour && r.ok && !(Number(r.status) >= 400)) hourSaid(', 'the notice only when it ended well (the release)'), 'ok-only');
  const red = await failRun(OkOnly);
  ok(red.Wd.notices.length === 0, 'RED ⑤ the notice only when the call ended well: the two calls that went out and did not end well are in the log alone', red.Wd.notices.map((n) => n.text));
}

console.log('⑥ r5931 (a): the hour admits what its words name; (j) the budget under it');
const formOf = (withFile) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/im/v1/messages', headers: { 'content-type': 'multipart/form-data; boundary=yy' },
  body: Buffer.from(`--yy\r\nContent-Disposition: form-data; name="receive_id"\r\n\r\noc_1\r\n${withFile ? '--yy\r\nContent-Disposition: form-data; name="image"; filename="a.png"\r\nContent-Type: image/png\r\n\r\nPNG\r\n' : ''}--yy--\r\n`) });
const admitRun = async (Orch) => { const Wd = await world(Orch); await opened(Wd); const plain = await Wd.api.call(A, formOf(false)); const file = await Wd.api.call(A, formOf(true)); return { Wd, plain, file }; };
{
  const { plain, file } = await admitRun(ORCH);
  ok(!!(plain.code === 'api_pending' && file.ok && !file.code), '⑥ under «Allow uploads for 1 hour»: a multipart write with no FILE part to a path that is not an upload\'s waits for its card; with a file part it runs', { plain: plain.code, file: file.code || 'ran' });
  const M6 = mutantCopies('api-hour-admit-a', ROOT);
  const Wide = M6.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), '      if (lw && uploads()) underHour = ', '      if (lw) underHour = ', 'every multipart write an upload (the judge\'s class alone)'), 'wide');   // stale-pins: kept — the red copy's REPLACEMENT is the release's rule
  const red = await admitRun(Wide);
  ok(red.plain.ok === true, 'RED ⑥ the judge\'s class alone: the multipart write that carries no file runs with no card', red.plain.code || 'ran');
  // r5982 (e): an upload PATH is a path segment — «/upload/…» runs with no file part, «/files/upload_status» (the word inside a segment) waits
  { const Wd = await world(ORCH); await opened(Wd);
    const seg = await Wd.api.call(A, { ...formOf(false), path: '/open-apis/upload/v1/files' }), inside = await Wd.api.call(A, { ...formOf(false), path: '/open-apis/drive/v1/files/upload_status' });
    ok(!!(seg.ok && !seg.code && inside.code === 'api_pending'), '⑥ r5982 (e): an upload path is a path SEGMENT («/upload/» runs under the hour), never a path that only contains the word («upload_status» waits)', { seg: seg.code || 'ran', inside: inside.code }); }
  // r5982 (d): the body's parts are read for the upload check ONLY under a live window
  { const Wd = await world(ORCH); let parsed = 0; const orig = F.bodyPartsOf; F.bodyPartsOf = (...a) => { parsed++; return orig(...a); };
    try { await Wd.api.call(A, formOf(true)); await Wd.api.call(A, formOf(false)); } finally { F.bodyPartsOf = orig; }
    ok(parsed === 2, '⑥ r5982 (d): with no window live, each upload-class call is parsed ONCE — at its filing, for the parts its card draws — never a second pass for the hour\'s check', parsed); }
  const Wd = await world(ORCH, { perDay: 2 }); await opened(Wd);
  const codes = []; for (let i = 0; i < 3; i++) codes.push((await Wd.api.call(A, UP(i))).code || 'ran');
  ok(codes[0] === 'ran' && codes[1] === 'ran' && codes[2] === 'api_budget' && Wd.sent.length === 2, '⑥ (j) a call under the hour still counts against the day\'s budget: perDay 2 ⇒ the third is api_budget, nothing sent', codes);
}

report();
