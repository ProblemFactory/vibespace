#!/usr/bin/env node
// test-channel-api-group-press — ONE PRESS FOR MANY on the hub (主开发 r5730 / r5731, the owner's yes r5735; lane bl-proposals): the
// orchestrator's approveMany / denyMany (src/server/channel-api.js) over the REAL orchestrator, a fake engine and a stand-in vendor.
//   ① WHAT RUNS IS WHAT WAS SHOWN: a bulk press runs exactly the lines drawn, each through the one approve door (one vendor call each,
//      its own audit line); a line changed after the draw, one that came after it, a delete in the press, another conversation's: none
//      runs, each said by its name, each still waiting
//   ② «Deny these n»: the lines drawn, nothing else
//   ③ THE BOUND: 25 calls may wait for one conversation and one account (the owner's word); the 26th is api_budget
//   ④ RED CONTROL (a patched copy): a press that runs every waiting line of the pair — the late one and the delete run
//   ⑤ r5931 M1: a press for many that ran NOTHING says so — every line refused (channels paused) ⇒ the answer counts them by code
//   ⑥ r5931 M2: ONE PRESS, ONE BOUND — a deny of 25 lands ONCE; an approve's flushes share ONE deadline, and it STOPS at the first flush
//      that did not land (the rest wait, said); each with its red copy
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
const world = async (Orch, { writer = null, paused = null, onFetch = null } = {}) => {
  const dataDir = sub('d'), e = { rows: [] }, sent = [];
  if (paused) e.pausedState = paused;   // r5931 M1: the channels paused (the engine's own answer: {error})
  e.apiAccounts = () => [{ id: 'lark-1', kind: 'lark', label: 'Lark · ops' }];
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = (id) => (id === 'lark-1' ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-9', gate: () => null, charge: () => {}, rateLimited: () => {} } : null);
  const api = Orch.create({ dataDir, engine: e, fetchFn: async (url, init) => { sent.push(String(url)); if (onFetch) onFetch(url); return new Response('{"code":0}', { status: 200, headers: { 'content-type': 'application/json' } }); }, broadcast: () => {}, writer: writer || landingWriter(), log: quiet });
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
  const r = await Wd.api.denyMany({ conv: 'conv-A', cred: 'lark-1', items });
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

console.log('⑤ r5931 M1: a press for many that ran nothing says so');
const filed = async (Wd, n) => { const ids = []; for (let i = 0; i < n; i++) ids.push((await Wd.api.call(A, { ...UPLOAD, body: bodyOf(i) })).proposal.id); return ids; };
const coverOf = (Wd, ids) => ({ conv: 'conv-A', cred: 'lark-1', items: ids.map((id) => ({ id, shown: viewOf(Wd, id).digest })), seen: ids });
const pausedRun = async (Orch) => {
  let paused = false;
  const Wd = await world(Orch, { paused: () => (paused ? { error: 'Channels are paused (made-up)', code: 'store-blocked' } : null) });
  const ids = await filed(Wd, 3);
  paused = true;
  return { Wd, ids, r: await Wd.api.approveMany(coverOf(Wd, ids)) };
};
{
  const { Wd, ids, r } = await pausedRun(ORCH);
  ok(!!(r.ok && r.notRun && r.notRun.n === 3 && r.notRun.codes.length === 1 && r.notRun.codes[0].code === 'store-blocked' && r.notRun.codes[0].n === 3 && ids.every((id) => statusOf(Wd, id) === 'pending') && Wd.sent.length === 0),
    '⑤ every covered line refused (channels paused): nothing runs, and the answer COUNTS them by code — 3 did not run, store-blocked — each still waiting', r.notRun);
  ok(G.notRunWords(r) === '3 did not run: Channels are paused right now', '⑤ …the page\'s words for it: «3 did not run: Channels are paused right now»', G.notRunWords(r));
  const SRC = fs.readFileSync(ORCHP, 'utf8'), M5 = mutantCopies('api-group-press-m1', ROOT);
  const Silent = M5.load('src/server/channel-api.js', anchored(SRC, "    return { ok: true, ran, ...(notRun.length ? { notRun: notRunOf(notRun) } : {}),", "    return { ok: true, ran, ...({}),", 'the count of what did not run cut'), 'silent');
  const red = await pausedRun(Silent);
  ok(!!(red.r.ok && !red.r.notRun && G.notRunWords(red.r) === null), 'RED ⑤ the count cut: the same press answers ok with nothing to say — the release\'s silent press', red.r.notRun || null);
}

console.log('⑥ r5931 M2: one press, one bound');
// S-channels (主开发 r12121): a press AWAITS its landing — `flushes` counts the landings of the RECORD a press asked (api-proposals.json's
// durable(), one a press: its rings ride the same landing), each with the bound it was handed (null: its own fresh bound)
const countingWriter = ({ lands = true } = {}) => { const w = landingWriter(), flushes = []; return { ...w, flushes, flushDeadline: () => 4242, flushSync: (files, opts = {}) => { flushes.push(opts.deadline ?? null); return lands ? { written: files || [], left: [] } : { written: [], left: (files || []).map((file) => ({ file, why: 'the bound was spent' })) }; }, durable: (file, o = {}) => { if (/api-proposals\.json$/.test(String(file))) flushes.push(o.timeoutMs ?? null); if (o.answer) o.answer(lands); return Promise.resolve(lands); } }; };
const denyRun = async (Orch) => { const w = countingWriter(), Wd = await world(Orch, { writer: w }); const ids = await filed(Wd, 25); w.flushes.length = 0; const r = await Wd.api.denyMany(coverOf(Wd, ids)); return { Wd, ids, r, w }; };
const stopRun = async (Orch) => { const w = countingWriter(), Wd = await world(Orch, { writer: w }); const ids = await filed(Wd, 5); w.flushes.length = 0; const ws = countingWriter({ lands: false }); Object.assign(w, { flushSync: ws.flushSync, durable: ws.durable }); w.flushes = ws.flushes; const r = await Wd.api.approveMany(coverOf(Wd, ids)); return { Wd, ids, r, w }; };
{
  const d = await denyRun(ORCH);
  ok(!!(d.r.ok && d.r.denied.length === 25 && d.ids.every((id) => statusOf(d.Wd, id) === 'rejected') && d.w.flushes.length === 1),
    '⑥ «Deny these 25» marks every line, then lands ONCE (one landing awaited, one bound) — the release\'s single Reject held one bound too', { flushes: d.w.flushes.length });
  const st = await stopRun(ORCH);
  ok(!!(st.r.ok && st.w.flushes.length === 1 && st.Wd.sent.length === 0 && st.r.notRun && st.r.notRun.n === 5 && st.r.notRun.codes.some((c) => c.code === 'api_not_recorded' && c.n === 1) && st.r.notRun.codes.some((c) => c.code === 'press_stopped' && c.n === 4) && st.ids.every((id) => statusOf(st.Wd, id) === 'pending')),
    '⑥ an approve whose first running mark does not land STOPS there: one flush, nothing sent, the rest still waiting and said (press_stopped)', { flushes: st.w.flushes.length, notRun: st.r.notRun });
  const w = countingWriter(), Wd = await world(ORCH, { writer: w }); const ids = await filed(Wd, 3); w.flushes.length = 0;
  const r = await Wd.api.approveMany(coverOf(Wd, ids));
  ok(!!(r.ok && Wd.sent.length === 3 && w.flushes.length === 6 && w.flushes.every((x) => x === null)), '⑥ r5982: every flush has its OWN fresh bound (no deadline handed across the vendor\'s waits): 3 lines, 6 flushes', w.flushes);
  // r5982's MUST, on a MOVING clock: a vendor stand-in slower than the bound, storage healthy — every line runs, nothing stopped, nothing
  // said about storage; its red is the single instant taken at the press (the cure of r5931 as it was)
  const clockWriter = () => { const w0 = landingWriter(), c = { t: 0, bound: 100, flushes: 0 }; return { ...w0, c, flushDeadline: (b) => c.t + (b === undefined ? c.bound : b), flushSync: (files, opts = {}) => { c.flushes++; const dl = opts.deadline != null ? opts.deadline : c.t + c.bound; return c.t >= dl ? { written: [], left: (files || []).map((file) => ({ file, why: 'the bound was spent' })) } : { written: files || [], left: [] }; }, durable: (file, o = {}) => { c.flushes++; if (o.answer) o.answer(true); return Promise.resolve(true); } }; };   // S-channels: healthy storage answers every landing asked within its bound (a deadline already spent is never asked: the press says it left)
  const slowRun = async (Orch) => { const cw = clockWriter(), Wd = await world(Orch, { writer: cw, onFetch: () => { cw.c.t += 250; } }); const ids = await filed(Wd, 5); const r = await Wd.api.approveMany(coverOf(Wd, ids)); return { Wd, ids, r }; };
  { const s = await slowRun(ORCH);
    ok(!!(s.r.ok && s.Wd.sent.length === 5 && !s.r.notRun && !s.r.notOnDisk && s.ids.every((id) => statusOf(s.Wd, id) === 'ran')), '⑥ r5982: a vendor SLOWER than the bound (250 ms a call on a 100 ms bound, the clock moving), storage healthy: all 5 lines run — nothing stopped, nothing said about storage', { notRun: s.r.notRun || null, notOnDisk: !!s.r.notOnDisk });
    const SRC2 = fs.readFileSync(ORCHP, 'utf8'), M9 = mutantCopies('api-group-press-one-instant', ROOT);
    const OneInstant = M9.load('src/server/channel-api.js', anchored(anchored(SRC2, '    const ran = [], notRun = [];\n', '    const ran = [], notRun = [], __dl = SW().flushDeadline();\n', 'one instant taken at the press'), '      const r = await approve(id, { by, digest: shown.get(id) });', '      const r = await approve(id, { by, digest: shown.get(id), deadline: __dl });', 'handed to every flush'), 'one-instant');
    const red = await slowRun(OneInstant);
    ok(!!(red.r.notRun && red.r.notRun.codes.some((x) => x.code === 'press_stopped') && red.Wd.sent.length < 5), 'RED ⑥ one instant taken at the press and handed to every flush: the vendor\'s time spends it — the press STOPS on healthy storage and blames it', red.r.notRun); }
  const SRC = fs.readFileSync(ORCHP, 'utf8'), M6 = mutantCopies('api-group-press-m2', ROOT);
  const PerLine = M6.load('src/server/channel-api.js', anchored(SRC, "    const denied = j.run.map((id) => { const m = markRejected(id, { reason, by }); return { id, ok: !!m.ok, ...(m.ok ? {} : { code: m.code }) }; });",
    "    const denied = j.run.map((id) => { const m = reject(id, { reason, by }); return { id, ok: !!m.ok, ...(m.ok ? {} : { code: m.code }) }; });", 'the deny landing each line'), 'per-line');
  const rd = await denyRun(PerLine);
  ok(rd.w.flushes.length >= 25, `RED ⑥ a deny that lands each line: ${rd.w.flushes.length} landings for one press`, rd.w.flushes.length);
  const NoStop = M6.load('src/server/channel-api.js', anchored(SRC, "      if (r && (r.notOnDisk || r.logOwed || STOPPERS.has(r.code))) {", "      if (false) {", 'the stop cut'), 'no-stop');
  const rs = await stopRun(NoStop);
  ok(rs.w.flushes.length === 5, `RED ⑥ an approve that never stops: ${rs.w.flushes.length} flushes, each its own wait on a stalled storage`, rs.w.flushes.length);
}

report();
