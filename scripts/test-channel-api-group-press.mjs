#!/usr/bin/env node
// test-channel-api-group-press — ONE PRESS FOR MANY on the hub (主开发 r5730 / r5731, the owner's yes r5735; lane bl-proposals): the
// orchestrator's approveMany / denyMany (src/server/channel-api.js) over the REAL orchestrator, a fake engine and a stand-in vendor.
//   ① WHAT RUNS IS WHAT WAS SHOWN: a bulk press runs exactly the lines drawn, each through the one approve door (one vendor call each,
//      its own audit line); a line changed after the draw, one that came after it, a delete in the press, another conversation's: none
//      runs, each said by its name, each still waiting
//   ② «Deny these n»: the lines drawn, nothing else
//   ③ THE BOUND: 25 calls may wait for one conversation and one account (the owner's word); the 26th is api_budget
//   ④ RED CONTROL (a patched copy): a press that runs every waiting line of the pair — the late one and the delete run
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
const ORCHP = path.join(ROOT, 'src/server/channel-api.js');
const ORCH = require(ORCHP), ACL = require(path.join(ROOT, 'src/channel-acl.js')), LARK = require(path.join(ROOT, 'src/channels/lark.js'));
const F = require(path.join(ROOT, 'src/channel-api.js')), G = require(path.join(ROOT, 'src/channel-api-group.js'));
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const root = scratchDir('api-group-press'); let n = 0;
const sub = (tag) => { const d = path.join(root, `${tag}-${++n}`); fs.mkdirSync(d, { recursive: true }); return d; };
const A = { kind: 'agent', id: 'conv-A', name: 'Agent A', groups: [] }, B = { kind: 'agent', id: 'conv-B', name: 'Agent B', groups: [] };
const UPLOAD = { cred: 'lark-1', method: 'POST', path: '/open-apis/drive/v1/files/upload_all', headers: { 'content-type': 'multipart/form-data; boundary=zz' } };
const bodyOf = (i) => Buffer.from(`--zz\r\nContent-Disposition: form-data; name="file_name"\r\n\r\nphoto-${i}.jpg\r\n--zz--\r\n`);
const world = async (Orch) => {
  const dataDir = sub('d'), e = { rows: [] }, sent = [];
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-9', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = Orch.create({ dataDir, engine: e, fetchFn: async (url, init) => { sent.push(String(url)); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {}, writer: landingWriter(), log: quiet });
  await api.setTiers('lark-1', [{ principal: A, tier: 'write-ask' }, { principal: B, tier: 'write-ask' }], { by: 'user' });
  return { api, sent };
};
const viewOf = (Wd, id) => (Wd.api.ownerView().proposals || []).find((p) => p.id === id);
const statusOf = (Wd, id) => { const p = viewOf(Wd, id); return p ? p.status : null; };

console.log('① what runs is what was shown');
const scene = async (Orch) => {
  const Wd = await world(Orch);
  const ids = [];
  for (let i = 0; i < 4; i++) { const r = await Wd.api.call(A, { ...UPLOAD, body: bodyOf(i) }); ids.push(r.proposal && r.proposal.id); }
  const del = await Wd.api.call(A, { cred: 'lark-1', method: 'DELETE', path: '/open-apis/drive/v1/files/fldOld' });
  const other = await Wd.api.call(B, { ...UPLOAD, body: bodyOf(9) });
  const items = ids.map((id) => ({ id, shown: viewOf(Wd, id).digest }));
  items[1] = { id: ids[1], shown: 'e'.repeat(64) };   // the line drawn before it changed: its digest as the person saw it is not the record's
  const late = await Wd.api.call(A, { ...UPLOAD, body: bodyOf(7) });   // came after the card was drawn
  const pressItems = [...items, { id: del.proposal.id, shown: viewOf(Wd, del.proposal.id).digest }, { id: other.proposal.id, shown: viewOf(Wd, other.proposal.id).digest }];
  const r = await Wd.api.approveMany({ conv: 'conv-A', cred: 'lark-1', items: pressItems });
  return { Wd, ids, del: del.proposal.id, other: other.proposal.id, late: late.proposal.id, r };
};
{
  const s = await scene(ORCH);
  const ran = s.r.ran.filter((x) => x.ok).map((x) => x.id);
  ok(!!(s.r.ok && ran.length === 3 && [s.ids[0], s.ids[2], s.ids[3]].every((id) => ran.includes(id) && statusOf(s.Wd, id) === 'ran') && s.Wd.sent.length === 3),
    '① the bulk press runs EXACTLY the lines drawn and unchanged — each through the one approve door, one vendor call each', { ran, sent: s.Wd.sent.length });
  ok(!!(s.r.changed.includes(s.ids[1]) && statusOf(s.Wd, s.ids[1]) === 'pending'), '① a line whose digest changed after it was shown does not run (said: changed), still waiting', s.r.changed);
  ok(!!(s.r.after.includes(s.late) && statusOf(s.Wd, s.late) === 'pending'), '① a line that came after the card was drawn is not covered (said: after), still waiting', s.r.after);
  ok(!!(s.r.alone.includes(s.del) && statusOf(s.Wd, s.del) === 'pending'), '① a delete in the press asks alone (said), still waiting', s.r.alone);
  ok(!!(s.r.foreign.includes(s.other) && statusOf(s.Wd, s.other) === 'pending'), '① another conversation\'s line in the press is not this card\'s (said), still waiting', s.r.foreign);
}

console.log('② «Deny these n»');
{
  const Wd = await world(ORCH);
  const ids = [];
  for (let i = 0; i < 3; i++) { const r = await Wd.api.call(A, { ...UPLOAD, body: bodyOf(i) }); ids.push(r.proposal.id); }
  const items = ids.slice(0, 2).map((id) => ({ id, shown: viewOf(Wd, id).digest }));
  const r = Wd.api.denyMany({ conv: 'conv-A', cred: 'lark-1', items });
  ok(!!(r.ok && r.denied.length === 2 && statusOf(Wd, ids[0]) === 'rejected' && statusOf(Wd, ids[1]) === 'rejected' && statusOf(Wd, ids[2]) === 'pending' && r.after.includes(ids[2]) && Wd.sent.length === 0),
    '② «Deny these n» denies the lines drawn, nothing else; nothing runs', { denied: r.denied, after: r.after });
}

console.log('③ the bound');
{
  const Wd = await world(ORCH);
  const codes = [];
  for (let i = 0; i < 26; i++) codes.push((await Wd.api.call(A, { ...UPLOAD, body: bodyOf(i) })).code);
  ok(!!(F.PENDING_MAX === 25 && G.PRESS_MAX === F.PENDING_MAX && codes.filter((c) => c === 'api_pending').length === 25 && codes.at(-1) === 'api_budget'),
    '③ 25 calls wait for one conversation and one account (the owner\'s word, the card\'s length and one press\'s most); the 26th is api_budget', codes.slice(-3));
}

console.log('④ red control (a patched copy)');
{
  const SRC = fs.readFileSync(ORCHP, 'utf8'), M = mutantCopies('api-group-press', ROOT);
  const TakeAll = M.load('src/server/channel-api.js', anchored(SRC, "    const j = G.judgeCover(press, coverList());\n    const shown = new Map(",
    "    const j = { run: pending().filter((p) => p.cred === String(press.cred) && p.conv === String(press.conv)).map((p) => p.id), changed: [], after: [], alone: [], gone: [], foreign: [], over: [] };\n    const shown = new Map(pending().map((p) => [p.id, p.frozen && p.frozen.digest]));\n    const shown0 = new Map(", 'a press that runs every waiting line'), 'take-all');
  const s = await scene(TakeAll);
  ok(!!(statusOf(s.Wd, s.late) !== 'pending' && statusOf(s.Wd, s.del) !== 'pending'), 'RED ① a press that runs every waiting line of the pair: the line that came after the draw AND the delete run', { late: statusOf(s.Wd, s.late), del: statusOf(s.Wd, s.del) });
}

report();
