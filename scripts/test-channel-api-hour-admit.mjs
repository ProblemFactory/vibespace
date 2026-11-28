#!/usr/bin/env node
// test-channel-api-hour-admit — A CALL UNDER THE HOUR (主开发 r5809; the owner's yes r5735; lane bl-proposals): the raw-API orchestrator's
// call road over the real grants module in memory and a stand-in vendor.
//   ① UNDER A LIVE WINDOW an upload of THIS conversation on THIS account RUNS: no card, nothing waits, its log line «by window:upload»
//   ② SHOWN, FOLDED, NEVER DROPPED: the first call is said at once, the calls right after it are counted into ONE more notice; every
//      notice its own key; the words name the call and the account
//   ③ NEVER UNDER IT: a write, a delete, a POST overriding to DELETE, another conversation, after the revoke — each still waits
//   ④ RED CONTROL (a patched copy): the admission cut — every upload waits again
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
const UP = (i) => ({ cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' }, body: Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file_name"\r\n\r\nphoto-${i}.jpg\r\n--zz--\r\n`) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const world = async (Orch) => {
  const st = GS.create({ memory: true }), CG = CGM.create({ grants: st });
  const dir = scratchDir('api-hour-admit'), e = { rows: [] }, sent = [], notices = [];
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.setApiWindow = async (cred, p, fn, o) => CG.setApiWindow(cred, p, fn, o);
  e.apiWindows = () => CG.apiWindows();
  e.apiEntryOf = (cred, p) => CG.apiEntryOf(cred, p);
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-H', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = Orch.create({ dataDir: dir, engine: e, fetchFn: async (url) => { sent.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {},
    writer: landingWriter(), log: { log() {}, info() {}, warn() {}, error() {} }, notice: (key, text, o) => notices.push({ key, text, i18n: o && o.i18n }), hourFoldMs: 40 });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }, { principal: B, tier: 'write-ask' }], { by: 'user' });
  return { api, sent, notices, dir };
};
const opened = async (Wd) => Wd.api.openWindow({ conv: 'conv-A', cred: 'lark-1', cls: 'upload', items: [], seen: [], until: Date.now() + 30 * 60e3 });
const logOf = (Wd) => { const f = path.join(Wd.dir, 'channels', 'lark-1', 'api.ndjson'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };

console.log('① under a live window');
const scene = async (Orch) => {
  const Wd = await world(Orch);
  const w = await opened(Wd);
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await Wd.api.call(A, UP(i))).code || 'ran');
  await sleep(80);
  return { Wd, w, codes };
};
{
  const { Wd, w, codes } = await scene(ORCH);
  const byWin = logOf(Wd).filter((l) => l.by === 'window:upload');
  ok(!!(w.ok && codes.every((c) => c === 'ran') && Wd.sent.length === 3 && Wd.api.ownerView().proposals.filter((p) => p.status === 'pending').length === 0 && byWin.length === 3),
    '① three uploads under the hour RUN — no card, nothing waits, each log line «by window:upload»', { codes, sent: Wd.sent.length, byWin: byWin.length });
  console.log('② shown, folded, never dropped');
  const keys = new Set(Wd.notices.map((n) => n.key));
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
  ok(!!(write.code === 'api_pending' && del.code === 'api_pending' && other.code === 'api_pending' && after.code === 'api_pending' && over.code && over.code !== 'ran' && !over.ok && Wd.sent.length === 0),
    '③ a write, a delete, a POST overriding to DELETE, another conversation\'s upload, an upload after the revoke: none runs under the hour', { write: write.code, del: del.code, over: over.code, other: other.code, after: after.code });
}

console.log('④ red control (a patched copy)');
{
  const M = mutantCopies('api-hour-admit', ROOT);
  const NoAdmit = M.load('src/server/channel-api.js', anchored(fs.readFileSync(ORCHP, 'utf8'), "      if (lw) underHour = { cls: hcls, until: lw.until };\n", '', 'the admission cut'), 'no-admit');
  const { Wd, codes } = await scene(NoAdmit);
  ok(!!(codes.every((c) => c === 'api_pending') && Wd.sent.length === 0), 'RED ① the admission cut: every upload under the hour WAITS again (a card each)', codes);
}

report();
