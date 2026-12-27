#!/usr/bin/env node
// test-channel-api-stream — row B-3774 (b), lane lg-providers (主开发 r7855 / r8076): THE API DOOR's STREAMED READ. An agent's READ call
// (`stream: true`) whose answer the hub KEEPS as a file — never handed as text toward the model — bounded by the person's size for files
// fetched by themselves (channels.attachmentAutoMB: Off = none), the disk's floor its room; ONE call an ask (cut, broken, refused or revoked:
// nothing kept, never asked again by itself); the redirect rule as the door has it; the agent reads its own kept file (another's: the
// uniform not-found; one gone with its account: said by name); kept under the account's own `api-` folder — its OWN figure («fetched by
// agents»), never trimmed by the attachments' limit nor in the sum it judges, gone WITH the account whatever its retention; a conversation
// that no longer exists: listed with the orphans, gone only by the person's own sweep (exactly what it showed).
// FAST, in-process: the REAL channels engine (its files door, its tally) under the REAL door (src/server/channel-api.js) with a stand-in
// vendor (a Response over a ReadableStream: no vendor call, no network). Every leg counts bytes, files and calls — never a time; each RED is a
// patched copy of the product, written outside the tree.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, scratchHome, anchored, landingWriter } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { NONE_FAKE } from './lib/probe-walk-fakes.mjs';   // r10686: the boot probe's ONE WALK answered as the tools print it

const require = createRequire(import.meta.url);
// the hub's transcript trees are read under HOME (the one judge proves a transcript absent only where they were read whole): a scratch
// home with its projects folder, set before any reader exists
const HOME = scratchHome('chan-api-stream-home', fs);
process.env.HOME = HOME;
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const FACT_MS = 20000;
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const ORCH = require(path.join(REPO, 'src/server/channel-api.js'));
const F = require(path.join(REPO, 'src/channel-api.js'));
const ACL = require(path.join(REPO, 'src/channel-acl.js'));
const CA = require(path.join(REPO, 'src/server/chat-attachments.js'));   // r8348 must 1: the hub's OWN knowledge of its conversations (hubKnowledge), never a stand-in set
const CAPS = require(path.join(REPO, 'src/channel-caps.js'));
const LARK = require(path.join(REPO, 'src/channels/lark.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const ROOT = scratch('chan-api-stream');
const MUTE = mutantCopies('chan-api-stream', REPO);
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const MB = 1048576;
const A = 'fake-poll';   // the engine's own stand-in account (VIBESPACE_CHANNELS_FAKE) — the credential's account
const AG = { kind: 'agent', id: 'agent-1', name: 'Agent', groups: [] }, AG2 = { kind: 'agent', id: 'agent-2', name: 'Agent two', groups: [] };
const SESS1 = 'sess-1-1764720000000', SESS2 = 'sess-2-1764720000001';   // the hub's own session keys of AG and AG2 (the route hands `sess: id`)
const TX = (n) => `c0ffee0${n}-0000-4000-8000-000000000000`;   // each conversation's transcript id (its CLI's; the link the hub keeps)
const HOST = 'open.feishu.cn', PATH0 = '/open-apis/drive/v1/files/tok123/download';
let seq = 0;
const engines = [];
const ENG_SRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
const ORCH_SRC = fs.readFileSync(path.join(REPO, 'src/server/channel-api.js'), 'utf8');
const AUTH_SRC = fs.readFileSync(path.join(REPO, 'src/server/channels-auth.js'), 'utf8');
const FILES_SRC = fs.readFileSync(path.join(REPO, 'src/channel-files.js'), 'utf8');
const waitFor = async (fact, what) => { const t0 = Date.now(); while (!fact() && Date.now() - t0 < FACT_MS) await new Promise((z) => setImmediate(z)); if (!fact()) ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never a leg's verdict)`); };
const filesUnder = (d) => { const out = []; const walk = (x) => { let ns = []; try { ns = fs.readdirSync(x, { withFileTypes: true }); } catch { return; } for (const n of ns) { const q = path.join(x, n.name); if (n.isDirectory()) walk(q); else if (/^f-[0-9a-f]{16}(\.[a-z0-9]{1,8})?$/.test(n.name)) out.push(q); } }; walk(d); return out; };

/** A WORLD: the real engine (its files door) + the real door over a stand-in engine whose api keep / read / drop ARE the real engine's. */
async function world({ autoMB = 64, Eng = ENG, Orch = ORCH, tier = 'read', mount = false, conversations = null, orchOpts = {} } = {}) {
  const dataDir = path.join(ROOT, `w${++seq}`);
  fs.mkdirSync(dataDir, { recursive: true });
  const SS = { 'channels.attachmentAutoMB': autoMB };
  // the hub's OWN session keys (sess-<n>-<ms>, as activeSessions holds them) — each agent's principal id is its transcript's, a DIFFERENT id space
  const W = { floor: null, SS, sessions: new Map([[SESS1, { backend: 'claude', claudeSessionId: TX(1) }], [SESS2, { backend: 'claude', claudeSessionId: TX(2) }]]), metaDir: path.join(dataDir, 'session-meta'), accountsOn: true, listed: true, charges: 0, vendor: [], next: null };
  const eng = Eng.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: quiet, liveSessions: () => [], serverSetting: (k) => SS[k], autoSeams: { floorHold: async (q) => (typeof W.floorFn === 'function' ? W.floorFn(q) : W.floor) } });   // W.floorFn: a floor that judges the need (r9037 fold (a))
  engines.push(eng);
  const e = { rows: [] };
  // `listed`: the account offered as a raw-API credential now (false = turned off, or its kind declares no row) — its RECORD still exists
  e.apiAccounts = () => (W.accountsOn && W.listed ? [{ id: A, kind: 'lark', label: 'Lark · ops' }] : []);
  e.apiGrants = () => e.rows;
  e.apiTierFor = (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows);
  e.setApiGrants = async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; };
  e.apiCredential = (id) => (id === A && W.accountsOn && W.listed ? { id, kind: 'lark', api: LARK.API_ROW, label: 'Lark · ops', source: 'channels', bearer: async () => 'u-TOKEN-9', gate: () => null, charge: () => { W.charges++; }, rateLimited: () => {} } : null);
  e.apiStreamBound = () => eng.apiStreamBound();
  e.apiKeep = (s) => eng.apiKeep(s);
  e.apiFileOf = (s) => eng.apiFileOf(s);
  e.apiFileDrop = (s) => eng.apiFileDrop(s);
  e.apiAccountKnown = (id) => W.accountsOn && eng.apiAccountKnown(id);   // the REAL engine's record (accountsOn: a stand-in removal for a red's world)
  const fetchFn = async (url, init) => { W.vendor.push({ url: String(url), auth: init && init.headers && init.headers.authorization, method: init && init.method }); return W.next(String(url), init); };
  // a storage mount's lent sign-in (D3), for the mount leg — its token current, so no refresh is ever asked
  const getMounts = () => (mount ? { oauthClientsFor: () => [{ mountId: 'm1', name: 'Drive' }], oauthTokenOf: () => ({ token: { access_token: 'ya29.CURRENT', expiry: '2999-01-01T00:00:00Z', refresh_token: '1//r' }, clientId: 'cid', clientSecret: 'cs' }), oauthApiRows: () => MountManager.OAUTH_API } : null);
  const api = Orch.create({ dataDir, engine: e, fetchFn, getMounts, writer: landingWriter(), log: quiet, conversations: conversations || HKof(W), streamIdleMs: 150, streamHeadMs: 300, ...orchOpts });
  await api.setTiers(A, [{ principal: AG, tier }, { principal: AG2, tier: 'read' }], { by: 'user' });
  if (mount) await api.setTiers('mount:m1', [{ principal: AG, tier: 'read' }], { by: 'user' });
  return { eng, api, e, W, dataDir, apiDir: () => { let ns = []; try { ns = fs.readdirSync(eng.store.files.root); } catch { /* nothing landed yet: no folder */ } return path.join(eng.store.files.root, ns.find((n) => n.startsWith('api-')) || 'none'); } };
}
/** THE HUB's OWN KNOWLEDGE (chat-attachments hubKnowledge over a live-session map and a records folder) — built at each ask, as the hub's
 *  wiring hands the door its one object: knownIds, linkOf, located (the REAL transcript walk under this suite's HOME) */
const HKof = (W) => ({ knownIds: () => CA.hubKnowledge({ activeSessions: W.sessions, metaDir: W.metaDir }).knownIds(), linkOf: (c) => CA.hubKnowledge({ activeSessions: W.sessions, metaDir: W.metaDir }).linkOf(c), located: (b, t) => CA.hubKnowledge({ activeSessions: W.sessions, metaDir: W.metaDir }).located(b, t) });
/** A stand-in vendor body: `total` bytes in `chunk`s, counted as they are PULLED; it can stall (never answer) or break midway. */
function bodyOf({ total, chunk = 65536, stallAt = null, breakAt = null }, count) {
  return new ReadableStream({
    async pull(ctl) {
      if (count.sent >= total) { ctl.close(); return; }
      if (stallAt != null && count.sent >= stallAt) { await new Promise(() => {}); return; }
      if (breakAt != null && count.sent >= breakAt) { ctl.error(Object.assign(new Error('connection reset'), { code: 'ECONNRESET' })); return; }
      const n = Math.min(chunk, total - count.sent);
      count.sent += n;
      ctl.enqueue(new Uint8Array(n).fill(7));
    },
  });
}
const answer = (body, { status = 200, stated = null, type = 'application/pdf', name = 'report.pdf' } = {}) => new Response(body, { status, headers: { 'content-type': type, 'content-disposition': `attachment; filename="${name}"`, ...(stated != null ? { 'content-length': String(stated) } : {}) } });
const ask = (api, ctx, extra = {}) => api.call(ctx, { cred: A, method: 'GET', host: HOST, path: PATH0, stream: true, sess: ctx === AG2 ? SESS2 : SESS1, ...extra });   // as the route asks: the hub's own session key with every streamed ask

console.log('① the streamed read: a READ kept as a file, never in the reply; the agent reads its own; the bound, Off, a write, the stated length');
{
  const w = await world({ autoMB: 64 });
  const c1 = { sent: 0 };
  w.W.next = () => answer(bodyOf({ total: 3 * MB }, c1));
  const r = await ask(w.api, AG);
  const mine = r.ok ? await w.api.keptFileOf(AG, A, r.kept.id) : null;
  const other = r.ok ? await w.api.keptFileOf(AG2, A, r.kept.id) : null;
  ok(r.ok === true && !!r.kept && r.kept.bytes === 3 * MB && r.kept.name === 'report.pdf' && r.kept.mime === 'application/pdf' && r.json === undefined && r.text === undefined && r.bodyBase64 === undefined && w.W.charges === 1 && w.W.vendor.length === 1 && w.W.vendor[0].auth === 'Bearer u-TOKEN-9',
    `a READ asked to stream is KEPT (${r.kept && r.kept.bytes} bytes, «${r.kept && r.kept.name}»): the reply carries the kept file's id and facts, no body; ONE call, ONE unit of the meter (${w.W.charges})`, { ok: r.ok, code: r.code, kept: r.kept });
  ok(!!mine && mine.ok === true && fs.statSync(mine.file).size === 3 * MB && mine.file.includes(`${path.sep}api-`) && !!other && other.code === 'not-found',
    `the agent reads ITS OWN kept file (${mine && mine.bytes} bytes, in the account's own «api-» folder); another conversation asking for its id: the uniform not-found («${other && other.code}»)`, { mine: mine && mine.code, other: other && other.code });
  // a WRITE never streams — refused by name, nothing sent (asked under a tier that WOULD send that write: only the stream rule refuses it)
  const n0 = w.W.vendor.length;
  const ww = await world({ autoMB: 64, tier: 'write-auto' });
  ww.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  const wr = await ask(ww.api, AG, { method: 'POST', body: Buffer.from('{}') });
  ok(wr.ok === false && wr.code === 'api_stream_write' && ww.W.vendor.length === 0, `a call that writes asking to stream is refused BY NAME («${wr.code}»), under a tier that would send it: nothing sent (${ww.W.vendor.length} calls)`, wr);
  // the size Off: no streamed read — refused by name, nothing sent
  w.W.SS['channels.attachmentAutoMB'] = 0;
  const off = await ask(w.api, AG);
  w.W.SS['channels.attachmentAutoMB'] = 1;
  ok(off.ok === false && off.code === 'api_stream_off' && w.W.vendor.length === n0, `the person's size Off: the streamed read is refused BY NAME («${off.code}»), nothing sent`, off);
  // the vendor's own length past the bound: not one byte read; an unstated body past it: cut — nothing kept either way
  const c2 = { sent: 0 };
  w.W.next = () => answer(bodyOf({ total: 3 * MB }, c2), { stated: 3 * MB });
  const big = await ask(w.api, AG);
  const c3 = { sent: 0 };
  w.W.next = () => answer(bodyOf({ total: 3 * MB }, c3));
  const cut = await ask(w.api, AG);
  const kept = filesUnder(w.apiDir()).length;
  ok(big.code === 'api_stream_too_large' && c2.sent <= 65536 && cut.code === 'api_stream_too_large' && c3.sent > MB && kept === 1,
    `past the person's 1 MB: a stated 3 MB is refused before its body is read (${c2.sent} bytes pulled), an unstated one is cut at the bound (${c3.sent} pulled) — «${big.code}», «${cut.code}»; nothing kept (still ${kept} file)`, { big: big.code, cut: cut.code, pulled: [c2.sent, c3.sent], kept });
  const RedStated = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    if (stated != null && stated > stream.bound) { cancel(); return { ...F.streamTooLarge(stream.bound, { stated }), status: res.status }; }   // the vendor's own length past the bound: not one byte read\n", '', 'stream-reads-stated'), 'stream-reads-stated');
  const wr2 = await world({ autoMB: 1, Orch: RedStated });
  const c4 = { sent: 0 };
  wr2.W.next = () => answer(bodyOf({ total: 3 * MB }, c4), { stated: 3 * MB });
  await ask(wr2.api, AG);
  ok(c4.sent > MB, `RED CONTROL: a door that does not read the vendor's own length pulls ${c4.sent} bytes of a file it can never keep — the leg above would go red`, c4);
  const RedWrite = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, 'F.streamRefusal(cls, streamBound) ||', "F.streamRefusal('read', streamBound) ||", 'stream-writes'), 'stream-writes');
  const wr3 = await world({ autoMB: 64, Orch: RedWrite, tier: 'write-auto' });
  wr3.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  await ask(wr3.api, AG, { method: 'POST', body: Buffer.from('{}') });
  // a storage mount's lent sign-in: its removal takes no agents' folder, so a streamed read on it is refused by name — nothing sent
  const wm = await world({ autoMB: 64, mount: true });
  wm.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  const mt = await wm.api.call(AG, { cred: 'mount:m1', method: 'GET', path: '/drive/v3/files', stream: true });
  ok(mt.ok === false && mt.code === 'api_stream_mount' && wm.W.vendor.length === 0, `a streamed read on a storage mount's lent sign-in is refused BY NAME («${mt.code}»): nothing sent (${wm.W.vendor.length} calls)`, mt);
  const RedMount = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "(c.source === 'mount' ?", "(false ?", 'stream-on-mount'), 'stream-on-mount');
  const wm2 = await world({ autoMB: 64, mount: true, Orch: RedMount });
  wm2.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  await wm2.api.call(AG, { cred: 'mount:m1', method: 'GET', path: '/drive/v3/files', stream: true });
  ok(wm2.W.vendor.length >= 1, `RED CONTROL: a door without the mount rule sends it (${wm2.W.vendor.length} call) and keeps a file no removal takes — the leg above would go red`, wm2.W.vendor.length);
  ok(wr3.W.vendor.length >= 1, `RED CONTROL: a door that lets a write stream SENDS it (${wr3.W.vendor.length} call) — the leg above would go red`, wr3.W.vendor.length);
}

console.log('② one call an ask: broken, stalled, revoked, the disk low — nothing kept, never asked again by itself; a redirect to another host is refused');
{
  const w = await world({ autoMB: 64 });
  const before = () => filesUnder(w.apiDir()).length;
  const b0 = before();
  w.W.next = () => answer(bodyOf({ total: 4 * MB, breakAt: MB }, { sent: 0 }));
  const broke = await ask(w.api, AG);
  w.W.next = () => answer(bodyOf({ total: 4 * MB, stallAt: MB }, { sent: 0 }));
  const stalled = await ask(w.api, AG);
  w.W.floor = { why: 'disk' };
  w.W.next = () => answer(bodyOf({ total: 2 * MB }, { sent: 0 }));
  const low = await ask(w.api, AG);
  w.W.floor = null;
  ok(broke.code === 'api_stream_broken' && stalled.code === 'api_stream_broken' && low.code === 'api_stream_disk' && before() === b0 && w.W.vendor.length === 3,
    `a body that broke («${broke.code}»), one that stalled past its idle bound («${stalled.code}»), the disk under its floor («${low.code}»): nothing kept (${before()} files), each ONE call — never asked again by itself (${w.W.vendor.length} calls for 3 asks)`, { broke: broke.code, stalled: stalled.code, low: low.code, calls: w.W.vendor.length });
  // the agent's words: the reason once, in words (never a bare code), «nothing was kept» once
  const once = (x) => (String(x.error || '').match(/nothing was kept/g) || []).length === 1;
  ok(/sent nothing for 0 s|sent nothing for \d+ s/.test(stalled.error || '') && /connection reset|ECONNRESET/.test(broke.error || '') && once(stalled) && once(broke) && once(low) && !/\bapi_stream_\w+/.test(`${stalled.error} ${broke.error} ${low.error}`),
    `the agent reads each failure once, in words: «${stalled.error}» · «${broke.error}» · «${low.error}»`, { stalled: stalled.error, broke: broke.error, low: low.error });
  // a revoke while the file comes: nothing kept, the answer withheld
  const cr = { sent: 0 };
  w.W.next = () => new Response(new ReadableStream({ async pull(ctl) { if (cr.sent === 0) { cr.sent += 65536; ctl.enqueue(new Uint8Array(65536)); return; } if (cr.sent === 65536) { await w.api.setTiers(A, [{ principal: AG2, tier: 'read' }], { by: 'user' }); } if (cr.sent >= 2 * MB) { ctl.close(); return; } cr.sent += 65536; ctl.enqueue(new Uint8Array(65536)); } }), { status: 200, headers: { 'content-type': 'application/pdf' } });
  const rv = await ask(w.api, AG);
  ok(rv.ok === false && rv.code === 'api_not_granted' && before() === b0, `the access taken back while the file came: the answer withheld («${rv.code}»), nothing kept (${before()} files)`, rv);
  // the redirect rule as the door has it: a 302 to another host is refused, the sign-in never sent there, nothing kept
  await w.api.setTiers(A, [{ principal: AG, tier: 'read' }], { by: 'user' });
  const n0 = w.W.vendor.length;
  w.W.next = (url) => (url.includes(HOST) ? new Response(null, { status: 302, headers: { location: 'https://drive-cdn.example.test/blob/1' } }) : answer(bodyOf({ total: 1024 }, { sent: 0 })));
  const rd = await ask(w.api, AG);
  ok(rd.ok === false && /^api_redirect/.test(rd.code) && w.W.vendor.length === n0 + 1 && !w.W.vendor.some((x) => x.url.includes('example.test')) && before() === b0,
    `a vendor's redirect to another host: refused by the door's own rule («${rd.code}»), nothing sent there (the sign-in never leaves its host), nothing kept`, { code: rd.code, calls: w.W.vendor.map((x) => x.url) });
}

console.log('③ never whole in memory: a 16 MB body goes to disk as it comes — the bytes pulled from the vendor never run far ahead of the bytes on disk');
{
  // the measure is BYTES, never a heap reading (a collector's timing is no fact): at each pull, what the vendor has handed so far minus
  // what stands on disk (the landing's temp, then its file) — the most the door held in memory at once
  const leadOf = async (w) => {
    const c = { sent: 0 };
    let lead = 0;
    const onDisk = () => { let n = 0; const walk = (x) => { let ns = []; try { ns = fs.readdirSync(x, { withFileTypes: true }); } catch { return; } for (const e of ns) { const q = path.join(x, e.name); if (e.isDirectory()) walk(q); else if (e.name.startsWith('.part-') || /^f-[0-9a-f]{16}/.test(e.name)) { try { n += fs.statSync(q).size; } catch { } } } }; walk(w.eng.store.files.root); return n; };
    const total = 16 * MB, chunk = 65536;
    w.W.next = () => answer(new ReadableStream({ pull(ctl) { if (c.sent >= total) { ctl.close(); return; } lead = Math.max(lead, c.sent - onDisk()); c.sent += chunk; ctl.enqueue(new Uint8Array(chunk).fill(3)); } }));
    const r = await ask(w.api, AG);
    return { r, lead, sent: c.sent };
  };
  const t = await leadOf(await world({ autoMB: 64 }));
  // (r9198 (4): the whole-in-memory road is GONE from the door — the red is a body() that reads every chunk before it hands one on)
  const RedWhole = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "        yield take(first.value);\n        for (;;) {\n          const r = await next();\n          if (r.done) return;\n          if (r.value && r.value.length) yield take(r.value);\n        }\n", "        const all = [take(first.value)];\n        for (;;) { const r = await next(); if (r.done) break; if (r.value && r.value.length) all.push(take(r.value)); }\n        yield Buffer.concat(all);\n", 'stream-whole'), 'stream-whole');
  const x = await leadOf(await world({ autoMB: 64, Orch: RedWhole }));
  ok(t.r.ok === true && t.r.kept.bytes === 16 * MB && t.lead <= MB && x.lead >= 8 * MB,
    `a 16 MB body kept: at most ${t.lead} bytes were ever pulled ahead of the disk (one megabyte its bound); RED CONTROL: a door that reads the whole body first held ${x.lead} bytes before writing one`, { tree: t.lead, red: x.lead, kept: t.r.kept, redOk: x.r.ok });
}

console.log('④ its own figure, never trimmed, never in the trim\'s sum; gone WITH the account; a conversation that no longer exists: the person\'s own sweep');
{
  const w = await world({ autoMB: 64 });
  w.W.next = () => answer(bodyOf({ total: 2 * MB }, { sent: 0 }));
  const r1 = await ask(w.api, AG);
  w.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }), { name: 'b.csv', type: 'text/csv' });
  const r2 = await ask(w.api, AG2);
  await waitFor(() => { const v = w.eng.autoView(A); return v && v.agents && v.agents.files === 2; }, 'the agents\' figure');
  const v = w.eng.autoView(A);
  const trim = await w.eng.store.files.trimTo(A, 1);
  const left = filesUnder(w.apiDir()).length;
  ok(r1.ok && r2.ok && v.agents.files === 2 && v.agents.bytes === 3 * MB && !v.kept && trim.removed === 0 && left === 2,
    `the account's tally: «fetched by agents» ${v.agents.files} files · ${v.agents.bytes} bytes — its own figure, the attachments' none (${JSON.stringify(v.kept)}); a limit of 1 byte trims nothing of them (${trim.removed} removed, ${left} left)`, { agents: v.agents, kept: v.kept, trim });
  const RedFiles = MUTE.load('src/channel-files.js', anchored(FILES_SRC, '    for (const a of await accountDirs(account)) if (isApiDir(a) === !!api) await walk(a, 0);', '    for (const a of await accountDirs(account)) await walk(a, 0);', 'trim-takes-api'), 'trim-takes-api');
  const redDoor = RedFiles.createChannelFiles({ root: w.eng.store.files.root });
  const redTally = await redDoor.tallyOf(A);
  ok(redTally.files === 2, `RED CONTROL: a files door whose walk reads the agents' folder counts them as attachments (${redTally.files} files) — so the person's limit would judge and trim them; the leg above would go red`, redTally);
  // r8348 must 1: LIKE WITH LIKE — the hub knows its conversations by its OWN session keys (the REAL hubKnowledge over the live map); both
  // agents' conversations live: NOTHING is an orphan (the agents' principal ids are another id space and never judged)
  const live0 = await w.api.apiOrphans();
  ok(live0.files === 0 && live0.conversations === 0 && !live0.why, `both conversations live (the hub's own keys ${SESS1}, ${SESS2}; the files carry the principal ids too): NO file is listed with the orphans (${live0.files})`, live0);
  const RedIds = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '      const v = await judge(e.sess, { known, link: e.link || null, located });', '      const v = await judge(e.conv, { known, link: null, located });', 'orphans-by-principal'), 'orphans-by-principal');
  const wi = await world({ autoMB: 64, Orch: RedIds });
  wi.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
  await ask(wi.api, AG); await ask(wi.api, AG2);
  const li = await wi.api.apiOrphans();
  ok(li.files === 2, `RED CONTROL: a door judging the principal id (with no link) lists BOTH live conversations' files as orphans (${li.files}) — a person's Remove would delete what live agents use; the leg above would go red`, li);
  // THE SAFE SIDE: the records cannot be read whole (the folder is no folder) — nothing is listed
  const md = w.W.metaDir;
  fs.mkdirSync(path.dirname(md), { recursive: true }); fs.writeFileSync(md, 'not a folder');
  w.W.sessions.delete(SESS1);
  const unread = await w.api.apiOrphans();
  fs.rmSync(md, { force: true }); w.W.metaDir = md;
  ok(unread.files === 0 && unread.why === 'records-unreadable', `the session records cannot be read whole: NOTHING is listed with the orphans («${unread.why}»), even with a conversation gone from the live map`, unread);
  // a conversation that no longer exists (its session gone from the live map, no record): listed; the person's sweep acts on exactly what it showed
  const o = await w.api.apiOrphans();
  const changed = await w.api.removeApiOrphans({ files: o.files, bytes: o.bytes + 1 });
  const swept = await w.api.removeApiOrphans({ files: o.files, bytes: o.bytes });
  const after = filesUnder(w.apiDir()).length;
  const gone = await w.api.keptFileOf(AG, A, r1.kept.id), stays = await w.api.keptFileOf(AG2, A, r2.kept.id);
  ok(o.files === 1 && o.bytes === 2 * MB && o.conversations === 1 && changed.changed === true && swept.files === 1 && after === 1 && gone.code === 'not-found' && stays.ok === true,
    `agent-1's session no longer exists on the hub: its file is listed with the orphans (${o.files} file, ${o.bytes} bytes); a sweep naming other numbers changes nothing («changed»); the person's sweep takes exactly it (${swept.files}), agent-2's stays (${after} left)`, { o: { files: o.files, bytes: o.bytes }, swept, after });
  // the agent reads its own file by the hub's session key too (a fork or a cleared transcript changes its principal id, never its session)
  const forked = { ...AG2, id: 'agent-2-forked' };
  await w.api.setTiers(A, [{ principal: AG2, tier: 'read' }, { principal: forked, tier: 'read' }], { by: 'user' });   // its grant follows (the person's), so only the file's identity is judged
  const bySess = await w.api.keptFileOf(forked, A, r2.kept.id, { sess: SESS2, since: 0 }), byNone = await w.api.keptFileOf(forked, A, r2.kept.id), noMoment = await w.api.keptFileOf(forked, A, r2.kept.id, { sess: SESS2 });
  ok(bySess.ok === true && byNone.code === 'not-found' && noMoment.code === 'not-found', `a conversation whose transcript id changed still reads its own kept file by the hub's session key («${bySess.ok ? 'ok' : bySess.code}»); with neither id, or by that key with no word since when it names this one: the uniform not-found`, { bySess: bySess.code || 'ok', byNone: byNone.code, noMoment: noMoment.code });
  // an account TURNED OFF (or whose kind offers no raw API now) is not removed: its record stands, the agent still reads its own file
  w.W.listed = false;
  const off = await w.api.keptFileOf(AG2, A, r2.kept.id);
  w.W.listed = true;
  ok(off.ok === true && off.bytes === MB, `the account not offered as a credential now (turned off) — its record stands, so the agent still reads its own kept file («${off.code || 'ok'}»), never «removed with its account»`, off);
  const RedLive = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, `  const accountGone = (cred) => { const e = eng(); try { return e && typeof e.apiAccountKnown === 'function' ? !e.apiAccountKnown(String(cred)) : !allCreds().some((x) => x.id === String(cred)); } catch { return false; } };`, '  const accountGone = (cred) => !allCreds().some((x) => x.id === String(cred));', 'gone-means-unlisted'), 'gone-means-unlisted');
  const wl = await world({ autoMB: 64, Orch: RedLive });
  wl.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
  const kl = await ask(wl.api, AG);
  wl.W.listed = false;
  const tl = await wl.api.keptFileOf(AG, A, kl.kept.id);
  ok(tl.code === 'api_file_removed_with_account', `RED CONTROL: a door that reads «removed» as «not offered as a credential now» tells the agent of a turned-off account «${tl.code}» — the leg above would go red`, tl);
  // gone WITH the account, whatever its retention; the agent asking again is told so by name (the REAL engine's record is gone)
  const rm = await w.eng.remove(A).catch((e) => ({ error: e && e.message }));
  const told = await w.api.keptFileOf(AG2, A, r2.kept.id);
  ok(!rm.error && filesUnder(w.apiDir()).length === 0 && told.code === 'api_file_removed_with_account' && /removed with its account/.test(told.error || ''),
    `the account removed (it keeps its message logs: no purge declared) — the files agents fetched through it go WITH it (${filesUnder(w.apiDir()).length} left); the agent asking again is told «${told.code}»: ${told.error}`, { rm, told });
  const authKeep = MUTE.write('src/server/channels-auth.js', anchored(AUTH_SRC, "    if (store.files && typeof store.files.removeApi === 'function') {", '    if (false) {', 'removal-keeps-api'), 'removal-keeps-api');
  const EngKeep = MUTE.load('src/server/channels-engine.js', anchored(ENG_SRC, "const ChannelsAuth = require('./channels-auth.js');", `const ChannelsAuth = require(${JSON.stringify(authKeep)});`, 'engine-auth-keeps'), 'engine-auth-keeps');
  const wk = await world({ autoMB: 64, Eng: EngKeep });
  wk.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
  await ask(wk.api, AG);
  await wk.eng.remove(A).catch(() => null);
  ok(filesUnder(wk.apiDir()).length === 1, `RED CONTROL: a removal that keeps them leaves the agents' file with no account to count it (${filesUnder(wk.apiDir()).length}) — the leg above would go red`);
  // the words stand twice in keptFileOf (before its read and after it): the red takes both
  const RedTold = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    if (accountGone(e0.cred)) return { ok: false, code: 'api_file_removed_with_account', error: `«${e0.name}» was removed with its account when the user removed that account — it is no longer on this hub; nothing else removed it` };\n", '', 'not-told', { count: 2 }), 'not-told');
  const wt = await world({ autoMB: 64, Orch: RedTold });
  wt.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
  const k = await ask(wt.api, AG);
  wt.W.accountsOn = false;
  const t2 = await wt.api.keptFileOf(AG, A, k.kept.id);
  ok(t2.code !== 'api_file_removed_with_account', `RED CONTROL: a door without those words answers «${t2.code}» for a file gone with its account — the leg above would go red`, t2);
}

console.log('⑤ THE FAST TWIN of the pictures\' plant (主开发 r7403 (2) / r8092): the same plant on the stand-in adapter, the same fields read back');
{
  // scripts/test-channel-api-files-ui.mjs boots a hub on this plant and draws its three surfaces; here the plant's premise is read in
  // process, so a wrong premise is red in the fast gate: both figures apart, the removal's words, and the orphans a booted door reads
  const { EXPECT, plantAgentsFiles } = await import('./lib/api-files-plant.mjs');
  const CAPS = require(path.join(REPO, 'src/channel-caps.js'));
  const w = await world({ autoMB: 200 });
  const p = await plantAgentsFiles({ tree: REPO, dataDir: w.dataDir, cred: A, kind: 'slack', writer: landingWriter(), eng: w.eng });
  await waitFor(() => { const v = w.eng.autoView(A); return !!(v && v.agents && v.agents.files === EXPECT.agents.files && v.kept && v.kept.files === EXPECT.kept.files); }, 'the plant\'s two figures');
  const v = w.eng.autoView(A);
  const words = { kept: CAPS.autoKeptText(v), agents: CAPS.agentsKeptText(v), go: CAPS.agentsGoText(v) };
  // what the booted hub's door reads: a FRESH door on the same data folder (the plant's door wrote its index), no conversation known
  const fresh = ORCH.create({ dataDir: w.dataDir, engine: w.e, fetchFn: async () => { throw new Error('the twin sends nothing'); }, writer: landingWriter(), log: quiet, conversations: { knownIds: async () => new Set(), linkOf: async () => null, located: async () => null } });
  const o = await fresh.apiOrphans();
  fresh.close();
  ok(p.kept.length === 3 && p.attachments === 2 && !!v.kept && v.kept.bytes === EXPECT.kept.bytes && !!v.agents && v.agents.bytes === EXPECT.agents.bytes
    && words.kept === 'Attachments kept: 2 files · 5\u00a0MB' && words.agents === 'Fetched by agents: 3 files · 6\u00a0MB' && words.go === 'The 3 files agents fetched through its API (6\u00a0MB) are deleted from this server with it.'
    && o.conversations === EXPECT.orphans.conversations && o.files === EXPECT.orphans.files && o.bytes === EXPECT.orphans.bytes,
  `the plant read back: «${words.kept}» beside «${words.agents}» (two figures); the removal says «${words.go}»; a door booted on it lists ${o.files} files in ${o.conversations} conversations with the orphans (${o.bytes} bytes)`, { kept: v.kept, agents: v.agents, words, o: { conversations: o.conversations, files: o.files, bytes: o.bytes }, p: p.kept });
}

console.log('⑥ r8348: the removal counts them for EVERY retention; a stop stops it; no answer without a deadline; a body longer than declared; an empty body and a HEAD');
{
  // MUST 2: the confirm ASSEMBLED (the dialog shows exactly channel-caps accountRemoveWords) — the count follows both retentions
  const auto = { agents: { files: 3, bytes: 6 * MB } };
  const go = CAPS.agentsGoText(auto);
  const wP = CAPS.accountRemoveWords({ retention: 'purge-on-remove', auto }, { provider: 'Slack' }), wK = CAPS.accountRemoveWords({ retention: 'keep', auto }, { provider: 'Lark' });
  const DLG = fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8');
  ok(go.length > 0 && wP.endsWith(go) && wK.endsWith(go) && /local copy/.test(wP) && /message logs stay/.test(wK) && DLG.includes('message: accountRemoveWords(a, { t: tr, provider }),'),
    `the removal's confirm counts the agents' files for a purge-on-remove account AND a kept one: «…${go}» — the dialog shows exactly these words`, { wP, wK });
  const CAPS_SRC = fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8');
  const RedCaps = MUTE.load('src/channel-caps.js', anchored(CAPS_SRC, "  return ag ? t('{first} {then}', { first: base, then: ag }) : base;\n", "  return purge ? base : (ag ? t('{first} {then}', { first: base, then: ag }) : base);\n", 'remove-words-one-branch'), 'remove-words-one-branch');
  ok(!RedCaps.accountRemoveWords({ retention: 'purge-on-remove', auto }, { provider: 'Slack' }).includes(go), 'RED CONTROL: words joined to one branch of the retention (the precedence the dialog had) drop the count for a purge-on-remove account — the leg above would go red');
  // cure 2's zh picture (主开发 r8780): the two sentences meet THROUGH THE DICTIONARY — NO space after «。» in zh, a space in en; the zh
  // words from the page's own dictionary (its leading literal, a value's \' read as ' first)
  const ZH_SRC = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8');
  const zhOf = (k) => { const head = `\n  ${JSON.stringify(k)}: `; const at = ZH_SRC.indexOf(head); if (at < 0) return k; const lit = /^"(?:[^"\\]|\\.)*"/.exec(ZH_SRC.slice(at + head.length)); return lit ? JSON.parse(lit[0].replace(/\\'/g, "'")) : k; };
  const tZh = (s, p) => String(zhOf(s)).replace(/\{(\w+)\}/g, (m, k) => (p && k in p ? String(p[k]) : m));
  const goZh = CAPS.agentsGoText(auto, { t: tZh }), wZh = CAPS.accountRemoveWords({ retention: 'purge-on-remove', auto }, { t: tZh, provider: 'Slack' });
  ok(goZh !== go && wZh.endsWith(`。${goZh}`) && !/[。！？] /.test(wZh) && wP.includes(`. ${go}`),
    `zh: the two sentences meet with NO space after «。» («…${wZh.slice(-48)}»); en keeps its space («…${wP.slice(-60)}»)`, { wZh });
  const RedJoin = MUTE.load('src/channel-caps.js', anchored(CAPS_SRC, "  return ag ? t('{first} {then}', { first: base, then: ag }) : base;\n", '  return ag ? `${base} ${ag}` : base;\n', 'remove-words-space-join'), 'remove-words-space-join');
  ok(/。 /.test(RedJoin.accountRemoveWords({ retention: 'purge-on-remove', auto }, { t: tZh, provider: 'Slack' })), 'RED CONTROL: a space join outside the dictionary («。 代理», the picture before this cure) — the leg above would go red');
  // (a) A STOP STOPS IT: the asking call's own end (the route ties it to its connection) — the stream ends, nothing kept, the vendor no longer pulled
  const stopLeg = async (Orch) => {
    const w = await world({ autoMB: 64, Orch });
    const c = { sent: 0 }, stop = new AbortController();
    w.W.next = () => answer(new ReadableStream({ pull(ctl) { if (c.sent >= 8 * MB) { ctl.close(); return; } if (c.sent === MB) stop.abort(); c.sent += 65536; ctl.enqueue(new Uint8Array(65536).fill(5)); } }));
    const r = await ask(w.api, AG, { signal: stop.signal });
    return { r, sent: c.sent, kept: filesUnder(w.apiDir()).length };
  };
  const sa = await stopLeg(ORCH);
  ok(sa.r.code === 'api_stream_stopped' && sa.kept === 0 && sa.sent < 2 * MB, `the asking call ended at 1 MB: «${sa.r.code}», nothing kept, the vendor pulled no further (${sa.sent} of 8 MB)`, { code: sa.r.code, sent: sa.sent, kept: sa.kept });
  const RedStop = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "signal: input.signal && typeof input.signal.addEventListener === 'function' ? input.signal : null", 'signal: null', 'stream-ignores-stop'), 'stream-ignores-stop');
  const sr = await stopLeg(RedStop);
  ok(sr.kept === 1 && sr.sent === 8 * MB, `RED CONTROL: a door that does not hear the asking call's end pulls all ${sr.sent} bytes and keeps a file nobody waits for — the leg above would go red`, { sent: sr.sent, kept: sr.kept });
  // (b) NO ANSWER WITHOUT A DEADLINE: a vendor's ERROR status whose body stalls (the transport ends a body when its signal aborts)
  const stallLeg = async (Orch, raceMs = 3000) => {   // r13181: the race's length its own — the cure run ends at its 300 ms head deadline under a long one
    const w = await world({ autoMB: 64, Orch });
    w.W.next = (url, init) => new Response(new ReadableStream({ pull() { return new Promise((_, rej) => { const sg = init && init.signal; if (sg) sg.addEventListener('abort', () => rej(sg.reason || new Error('aborted')), { once: true }); }); } }), { status: 500, headers: { 'content-type': 'text/plain' } });
    let tm = null;
    const r = await Promise.race([ask(w.api, AG), new Promise((z) => { tm = setTimeout(() => z({ code: 'still-waiting' }), raceMs); })]);
    clearTimeout(tm);
    return r;
  };
  const da = await stallLeg(ORCH);
  ok(da.ok === false && da.code === 'api_vendor_unreachable' && /stopped coming/.test(da.error || ''), `a streamed ask answered 500 with a stalling body ends at its head deadline, by name: «${da.code}» — ${da.error}`, da);
  const RedHead = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '    if (stream && res.status >= 200 && res.status < 300) { if (headT) clearTimeout(headT); return streamOut(', '    if (headT) clearTimeout(headT); if (stream && res.status >= 200 && res.status < 300) { return streamOut(', 'error-body-no-deadline'), 'error-body-no-deadline');
  const STALL_RED_MS = 1000;   // the red's own wait: over three times the world's 300 ms head deadline
  const dr = await stallLeg(RedHead, STALL_RED_MS);
  ok(dr.code === 'still-waiting', `RED CONTROL: a door that drops the deadline before it knows the body is kept is still waiting on the error answer after ${STALL_RED_MS} ms, over three times its 300 ms head deadline («${dr.code}») — the leg above would go red`, dr);
  // (c) A BODY LONGER THAN IT DECLARED: cut, nothing kept (its own length binds an unencoded body; a gzip body's stated length is the compressed one)
  const longLeg = async (Orch, enc) => {
    const w = await world({ autoMB: 64, Orch });
    w.W.next = () => new Response(bodyOf({ total: 2 * MB }, { sent: 0 }), { status: 200, headers: { 'content-type': 'application/pdf', 'content-length': String(MB), ...(enc ? { 'content-encoding': enc } : {}) } });
    const r = await ask(w.api, AG);
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const la = await longLeg(ORCH, null), lz = await longLeg(ORCH, 'gzip');
  ok(la.r.code === 'api_stream_broken' && /more than the 1048576 bytes it declared/.test(la.r.error || '') && la.kept === 0 && lz.r.ok === true && lz.kept === 1,
    `a body sending 2 MB after declaring 1 MB is cut, nothing kept («${la.r.error}»); a gzip-encoded body (its stated length the compressed one) is bounded by the size row alone and kept`, { plain: la.r.code, kept: la.kept, gzip: lz.r.code || 'ok' });
  const RedLong = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    const statedBinds = stated != null && (!enc || /^identity$/i.test(enc));", '    const statedBinds = false;', 'declared-length-ignored'), 'declared-length-ignored');
  const lr = await longLeg(RedLong, null);
  ok(lr.r.ok === true && lr.kept === 1, `RED CONTROL: a door that never compares the body with its declared length keeps all 2 MB of a 1 MB answer — the leg above would go red`, { code: lr.r.code || 'ok', kept: lr.kept });
  // (d) AN EMPTY BODY KEEPS NO FILE; A HEAD asked as a stream is refused by name, nothing sent
  const emptyLeg = async (Orch) => { const w = await world({ autoMB: 64, Orch }); w.W.next = () => answer(new ReadableStream({ start(ctl) { ctl.close(); } })); const r = await ask(w.api, AG); return { r, kept: filesUnder(w.apiDir()).length }; };
  const ea = await emptyLeg(ORCH);
  const wh = await world({ autoMB: 64 });
  wh.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  const hd = await ask(wh.api, AG, { method: 'HEAD' });
  ok(ea.r.code === 'api_stream_empty' && ea.kept === 0 && hd.code === 'api_stream_head' && wh.W.vendor.length === 0, `an empty 2xx body: «${ea.r.code}», no file; a HEAD asked as a stream: «${hd.code}», nothing sent (${wh.W.vendor.length} calls)`, { empty: ea.r.code, kept: ea.kept, head: hd.code });
  const RedEmpty = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "      if (first.done || !(first.value && first.value.length)) { cancel(); return { ok: false, code: 'api_stream_empty'", "      if (false) { cancel(); return { ok: false, code: 'api_stream_empty'", 'empty-kept'), 'empty-kept');
  const er = await emptyLeg(RedEmpty);
  const RedHeadAsk = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "      const sr = (req.method === 'HEAD' ?", '      const sr = (false ?', 'head-streams'), 'head-streams');
  const wh2 = await world({ autoMB: 64, Orch: RedHeadAsk });
  wh2.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
  await ask(wh2.api, AG, { method: 'HEAD' });
  ok(er.r.code !== 'api_stream_empty' && wh2.W.vendor.length >= 1, `RED CONTROL: a door without the empty check answers «${er.r.code}» (never «empty»), and one without the HEAD rule sends it (${wh2.W.vendor.length} call) — the leg above would go red`, { empty: er.r.code, head: wh2.W.vendor.length });
}

console.log('⑦ THE TABLE (主开发 r8367): every state of a conversation, each made by the REAL writers of its record — the chat attachments\' verdict beside the fetched file\'s');
{
  const BRm = require(path.join(REPO, 'src/server/boot-restore.js'));
  const SS = require(path.join(REPO, 'src/session-store.js'));
  const J = (o) => JSON.stringify(o);
  const d = path.join(ROOT, 'table'), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), CHAT = path.join(d, 'chat-attachments');
  for (const x of [bin, SOCK, META, BUF, CHAT]) fs.mkdirSync(x, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), NONE_FAKE, { mode: 0o755 });   // every socket dead at the reboot (test-dead-socket-keeps-chat-meta's stand-in)
  // each conversation's transcript where its CLI writes it (this suite's HOME) — for the states whose transcript is HERE
  const transcript = (tx, cwd) => { const pd = path.join(HOME, '.claude', 'projects', SS.cwdToProjectDir(cwd)); fs.mkdirSync(pd, { recursive: true }); fs.writeFileSync(path.join(pd, tx + '.jsonl'), J({ type: 'user', sessionId: tx, cwd, timestamp: '2026-12-03T09:00:00.000Z', message: { role: 'user', content: 'hello' } }) + '\n'); };
  const STATES = [
    { name: 'live', n: 11, here: true },
    { name: 'stopped, its record kept after a reboot', n: 12, here: true, record: true, socket: true },
    { name: 'its program exited, its record kept', n: 13, here: true, record: true },
    { name: 'marked as an orphan record (remote, after a reboot)', n: 14, here: false, record: true, socket: true, host: 'h-1' },
    { name: 'resumed under a new key, the same transcript', n: 15, here: true, resumed: true },
    { name: 'on a paired machine, live there', n: 16, here: false, host: 'h-2', stays: true },
    { name: 'its record truly gone', n: 17, here: false },
  ];
  const keyOf = (n) => `cw-${n}-${1764720000000 + n}`;   // the session's key in the dtach socket's own shape (its record's and its socket's name)
  const live = new Map();
  for (const st of STATES) { st.key = keyOf(st.n); st.tx = TX(st.n); st.cwd = `/srv/u/table-${st.n}`; if (st.here) transcript(st.tx, st.cwd); live.set(st.key, { backend: 'claude', claudeSessionId: st.tx, cwd: st.cwd, ...(st.host ? { host: st.host } : {}) }); }
  const HK = HKof({ sessions: live, metaDir: META });
  const LW = landingWriter();   // the store writer's contract at the call (scratch.mjs): the links land NOW, as the hub's writer lands them off the loop
  const chat = CA.create({ root: CHAT, ...HK, log: quiet, writer: LW });
  const w = await world({ autoMB: 64, conversations: HK });
  // while all seven live: a person drops a file in each (the chat attachments' own writer), an agent fetches one in each (the door, its key)
  for (const st of STATES) {
    const drop = path.join(d, `drop-${st.n}.txt`); fs.writeFileSync(drop, `a person's file of ${st.key}`);
    fs.mkdirSync(path.join(CHAT, st.key, 'files'), { recursive: true });   // the upload route's own first step (its destination made), as src/routes/files.js does before the link
    const lk = await CA.linkOnDisk(CHAT, st.key, await HK.linkOf(st.key), () => LW);   // the upload's own door: the folder's link ON DISK before its files
    if (!lk.ok) throw new Error(`the attachments' link for ${st.key} did not land: ${lk.why}`);
    await CA.placeFile(drop, path.join(CHAT, st.key, 'files'), 'note.txt');
    w.W.next = () => answer(bodyOf({ total: 65536 }, { sent: 0 }));
    st.kept = await ask(w.api, AG, { sess: st.key });
  }
  await chat.sweepTemps();   // the chat attachments' own link writer: every folder the hub lists gets its link
  // the states, each by its real writer: the record the hub writes for a session (the writer boot-restore is handed), the reboot's retire
  const writeMeta = (key, m) => fs.writeFileSync(path.join(META, key + '.json'), J(m));
  for (const st of STATES) {
    if (st.name === 'live' || st.stays) continue;
    const s0 = live.get(st.key);
    if (st.record) { writeMeta(st.key, { webuiSessionId: 'sess-' + st.key.slice(3), createdAt: 1764720000000, name: st.name, cwd: st.cwd, backend: 'claude', mode: 'chat', claudeSessionId: st.tx, ...(st.host ? { host: st.host } : {}) }); if (st.socket) fs.writeFileSync(path.join(SOCK, st.key), ''); }
    live.delete(st.key);
    if (st.resumed) live.set(keyOf(st.n + 100), { ...s0 });
  }
  const BR = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => {}, setupSessionPty: () => {},
    readSessionMeta: (k) => { try { return JSON.parse(fs.readFileSync(path.join(META, k + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: (k, m) => writeMeta(k, m), deleteSessionMeta: (k) => { try { fs.unlinkSync(path.join(META, k + '.json')); } catch { } },
    broadcastToSession: () => {}, broadcastActiveSessions: () => {}, refreshWebuiPids: () => {}, sbNoteServerOp: () => {}, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => {} });
  const P0 = process.env.PATH, L0 = { log: console.log, warn: console.warn };
  process.env.PATH = bin + ':' + P0; console.log = () => {}; console.warn = () => {};
  try { await BR.probeSockets(); BR.restoreSessions(); await BR.stoppedSettled(); } finally { process.env.PATH = P0; console.log = L0.log; console.warn = L0.warn; }
  const formsOf = (k) => ['.json', '.json.stopped', '.json.orphan'].filter((x) => fs.existsSync(path.join(META, k + x)));
  const byKey = Object.fromEntries(STATES.map((st) => [st.key, st]));
  ok(formsOf(byKey[keyOf(12)].key).join() === '.json.stopped' && formsOf(keyOf(13)).join() === '.json' && formsOf(keyOf(14)).join() === '.json.orphan' && live.has(keyOf(115)) && !live.has(keyOf(15)) && formsOf(keyOf(17)).length === 0 && STATES.every((st) => st.kept.ok === true),
    'the seven states FORMED by their writers: the reboot kept the stopped record (.json.stopped) and the remote one as an orphan (.json.orphan), the exited one keeps its .json, the resumed conversation lives under its new key, the gone one has no record — every conversation\'s file kept while it lived', STATES.map((st) => [st.n, formsOf(st.key), live.has(st.key), st.kept.code || 'ok']));
  const co = await chat.orphans(), ao = await w.api.apiOrphans();
  const rows = STATES.map((st) => ({ state: st.name, record: formsOf(st.key).join(' ') || (live.has(st.key) ? 'live' : st.resumed ? 'live as ' + keyOf(st.n + 100) : 'none'), chat: co.ids.includes(st.key) ? 'orphan' : 'kept', fetched: ao.ids.includes(st.kept.kept && st.kept.kept.id) ? 'orphan' : 'kept' }));
  console.log('    THE TABLE — the state · its record · the chat attachments\' verdict · the fetched file\'s verdict');
  for (const r of rows) console.log(`      ${r.state.padEnd(52)} · ${r.record.padEnd(26)} · ${r.chat.padEnd(6)} · ${r.fetched}`);
  ok(rows.every((r) => r.chat === r.fetched) && rows.filter((r) => r.fetched === 'orphan').map((r) => r.state).join() === 'its record truly gone' && !co.why && !ao.why,
    'THE TABLE: the chat attachments\' verdict and the fetched file\'s are EQUAL in every row — «orphan» only where the record is truly gone (one judge: chat-attachments conversationVerdict)', rows);
  // its RED: the present cure (a key against the known set alone, no link) — asked over the SAME kept index
  const RedPresent = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '      const v = await judge(e.sess, { known, link: e.link || null, located });', "      const v = known.has(e.sess) ? 'kept' : 'gone';", 'present-cure'), 'present-cure');
  const red = RedPresent.create({ dataDir: w.dataDir, engine: w.e, fetchFn: async () => { throw new Error('the red sends nothing'); }, writer: landingWriter(), log: quiet, conversations: HK });
  const ro = await red.apiOrphans(); red.close();
  const differ = rows.filter((r, i) => (ro.ids.includes(STATES[i].kept.kept && STATES[i].kept.kept.id) ? 'orphan' : 'kept') !== r.chat).map((r) => r.state);
  ok(differ.length >= 1, `RED CONTROL: the present cure (its key against the known set alone) differs from the chat attachments in ${differ.length} row(s) — ${differ.join('; ')}: the table would go red`, differ);
}

console.log('⑧ the sweep takes exactly the listed entries, one by one: a conversation folder that still holds a live entry is never dropped');
{
  const SESS3 = 'sess-3-1764720000002';
  const two = async () => {
    const w = await world({ autoMB: 64 });
    w.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
    const old = await ask(w.api, AG, { sess: SESS1 });   // kept under the earlier key (its transcript TX(1) never here)
    w.W.sessions.set(SESS3, { backend: 'claude', claudeSessionId: TX(3) });   // the same agent's conversation under a later key
    w.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
    const later = await ask(w.api, AG, { sess: SESS3 });
    w.W.sessions.delete(SESS1);   // the earlier key's conversation gone
    return { w, old, later };
  };
  const { w, later } = await two();
  const o = await w.api.apiOrphans();
  const sw = await w.api.removeApiOrphans({ files: o.files, bytes: o.bytes });
  const mine = await w.api.keptFileOf(AG, A, later.kept.id);
  ok(o.files === 1 && sw.files === 1 && mine.ok === true && filesUnder(w.apiDir()).length === 1, `two keys under one conversation folder, the earlier gone: the sweep lists ${o.files} and takes exactly it (${sw.files}); the live key's file stays and reads («${mine.ok ? 'ok' : mine.code}»)`, { o: o.files, swept: sw, left: filesUnder(w.apiDir()).length });
  const RedFold = MUTE.load('src/channel-files.js', anchored(FILES_SRC, '    try { await fs.promises.rm(L.msgDir, { recursive: true, force: true }); } catch (e) {', '    try { await fs.promises.rm(L.convDir, { recursive: true, force: true }); } catch (e) {', 'sweep-takes-folder'), 'sweep-takes-folder');
  const r2 = await two();
  await RedFold.createChannelFiles({ root: r2.w.eng.store.files.root }).removeApiEntry({ account: A, conv: AG.id, msg: r2.old.kept.id, msgAt: Date.now() });
  ok(filesUnder(r2.w.apiDir()).length === 0, `RED CONTROL: a sweep that drops the conversation's folder takes the live key's file with it (${filesUnder(r2.w.apiDir()).length} left) — the leg above would go red`);
}

console.log('⑨ a close while the head is awaited says «stopped»; an empty FIRST chunk reads on to the first bytes');
{
  const headStop = async (Orch) => {
    const w = await world({ autoMB: 64, Orch });
    const stop = new AbortController();
    w.W.next = (url, init) => new Promise((_, rej) => { const sg = init && init.signal; if (sg) sg.addEventListener('abort', () => rej(sg.reason || new Error('aborted')), { once: true }); setTimeout(() => stop.abort(), 30); });
    return ask(w.api, AG, { signal: stop.signal });
  };
  const hs = await headStop(ORCH);
  ok(hs.code === 'api_stream_stopped' && /the asking call ended before the file came — nothing was kept/.test(hs.error || ''), `the asking call ended while the vendor's head was awaited: «${hs.code}» — ${hs.error}`, hs);
  const RedHS = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    } catch (e) { if (stream && stream.signal && stream.signal.aborted) return { ok: false, code: 'api_stream_stopped',", "    } catch (e) { if (false) return { ok: false, code: 'api_stream_stopped',", 'head-stop-unsaid'), 'head-stop-unsaid');
  const hr = await headStop(RedHS);
  ok(!(hr.code === 'api_stream_stopped' && /before the file came/.test(hr.error || '')), `RED CONTROL: a door that does not read the stop there answers «${hr.code}»: ${hr.error} (as a vendor it could not reach) — the leg above would go red`, hr);
  const firstEmpty = async (Orch) => {
    const w = await world({ autoMB: 64, Orch });
    let n = 0;
    w.W.next = () => answer(new ReadableStream({ pull(ctl) { n++; if (n === 1) ctl.enqueue(new Uint8Array(0)); else if (n === 2) ctl.enqueue(new Uint8Array(1024).fill(9)); else ctl.close(); } }));
    const r = await ask(w.api, AG);
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const fe = await firstEmpty(ORCH);
  ok(fe.r.ok === true && fe.r.kept.bytes === 1024 && fe.kept === 1, `a body whose first chunk is empty reads on: kept (${fe.r.kept && fe.r.kept.bytes} bytes)`, { code: fe.r.code || 'ok', kept: fe.kept });
  const RedFE = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '      try { for (;;) { first = await next(); if (first.done || (first.value && first.value.length)) break; } } catch (e) {', '      try { first = await next(); } catch (e) {', 'first-empty-ends'), 'first-empty-ends');
  const fr = await firstEmpty(RedFE);
  ok(fr.r.code === 'api_stream_empty', `RED CONTROL: a door that judges the first chunk alone calls it empty («${fr.r.code}») — the leg above would go red`, fr.r);
}

console.log('⑩ the full round of the pick (主开发 r9037): the removal says what stayed; reads in flight share the floor; the index lets nothing go alone; a refusal leaves no folder; a stop after the last chunk keeps nothing; the whole time bounded; no body keeps no file; the CLI waits longer than the hub');
{
  // MUST 2: a removal whose files door could NOT take the agents' files says so on its answer (the dialog's warning toast reads apiLeft)
  const rmLeft = async (Eng) => {
    const w = await world({ autoMB: 64, Eng });
    w.W.next = () => answer(bodyOf({ total: MB }, { sent: 0 }));
    const k = await ask(w.api, AG);
    w.eng.store.files.removeApi = async () => ({ removed: false, code: 'EBUSY' });   // the files door cannot take them now
    const r = await w.eng.remove(A).catch((e) => ({ error: e && e.message }));
    return { k, r };
  };
  const ml = await rmLeft(ENG);
  ok(ml.k.ok === true && !ml.r.error && ml.r.removed === true && ml.r.apiLeft === true, `MUST 2: a removal whose files door could not take the agents' files says so on its answer (apiLeft ${ml.r.apiLeft}) — the dialog's warning toast reads it, never a plain «Removed»`, ml.r);
  const authDrop = MUTE.write('src/server/channels-auth.js', anchored(AUTH_SRC, "    const apiLeft = purged && purged.apiLeft ? { apiLeft: true } : {};\n", "    const apiLeft = {};\n", 'removal-drops-apileft'), 'removal-drops-apileft');
  const EngDrop = MUTE.load('src/server/channels-engine.js', anchored(ENG_SRC, "const ChannelsAuth = require('./channels-auth.js');", `const ChannelsAuth = require(${JSON.stringify(authDrop)});`, 'engine-auth-drops'), 'engine-auth-drops');
  const md = await rmLeft(EngDrop);
  ok(md.k.ok === true && md.r.removed === true && md.r.apiLeft !== true, `RED CONTROL: the removal before this cure drops the flag on its answer (${JSON.stringify(md.r).slice(0, 100)}) — a plain «Removed»; the leg above would go red`, md.r);

  // fold (a): two reads in flight share the floor — the first (2 MB stated) still coming, the second (2 MB stated) asks 4 MB of a 3 MB room
  const twoAtOnce = async (Eng) => {
    const w = await world({ autoMB: 64, Eng, orchOpts: { streamIdleMs: 20000 } });   // r13181: the first body HELD by a gate (its idle bound raised for this world only)
    const asked = [];
    w.W.floorFn = async ({ need = 0 } = {}) => { asked.push(need); return need > 3 * MB ? { why: 'floor', free: 3 * MB, floor: 0 } : null; };
    let n = 0;
    let release = null; const gate = new Promise((z) => { release = z; });
    const trickle = () => { let sent = 0; return new ReadableStream({ async pull(ctl) { if (sent >= 2 * MB) { ctl.close(); return; } if (sent >= 65536) await gate; const k = Math.min(65536, 2 * MB - sent); sent += k; ctl.enqueue(new Uint8Array(k).fill(3)); } }); };   // its first chunk, then HELD: «still coming» is a fact
    w.W.next = () => (++n === 1 ? answer(trickle(), { stated: 2 * MB }) : answer(bodyOf({ total: 2 * MB }, { sent: 0 }), { stated: 2 * MB }));
    const pa = ask(w.api, AG);
    await waitFor(() => asked.length >= 1, 'the first read in flight (its room asked)');
    const rb = await ask(w.api, AG2);
    release();   // the second read answered: the first goes on to its end
    const ra = await pa;
    return { ra, rb, kept: filesUnder(w.apiDir()).length, asked };
  };
  const ta = await twoAtOnce(ENG);
  ok(ta.ra.ok === true && ta.rb.code === 'api_stream_disk' && ta.kept === 1, `fold (a): two reads in flight share the floor — the second asked ${Math.round((ta.asked[1] || 0) / 1024)} KiB of a 3 MiB room with the first still coming: «${ta.rb.code}»; the first kept (${ta.kept} file)`, { a: ta.ra.code || 'ok', b: ta.rb.code, asked: ta.asked });
  const EngAlone = MUTE.load('src/server/channels-engine.js', anchored(ENG_SRC, '    const room = async () => { const n = (first ? me.stated : 0) + othersOwe();', '    const room = async () => { const n = (first ? me.stated : 0);', 'floor-alone'), 'floor-alone');
  const tr = await twoAtOnce(EngAlone);
  ok(tr.rb.ok === true && tr.kept === 2, `RED CONTROL: reads that each ask the floor alone both land (${tr.kept} files, the second «${tr.rb.code || 'ok'}») under a room that held one — the leg above would go red`, { b: tr.rb.code || 'ok', asked: tr.asked });

  // fold (b): an entry the index lets go takes its file with it (an index of two: the third keep lets the first go)
  const evict = async (Orch) => {
    const w = await world({ autoMB: 64, Orch, orchOpts: { keptIndexMax: 2 } });
    w.W.next = () => answer(bodyOf({ total: 4096 }, { sent: 0 }));
    const r1 = await ask(w.api, AG); await new Promise((z) => setTimeout(z, 5));
    const r2 = await ask(w.api, AG); await new Promise((z) => setTimeout(z, 5));
    const r3 = await ask(w.api, AG);
    const first = await w.api.keptFileOf(AG, A, r1.kept.id);
    return { ok3: r1.ok && r2.ok && r3.ok, kept: filesUnder(w.apiDir()).length, first };
  };
  const ev = await evict(ORCH);
  ok(ev.ok3 && ev.kept === 2 && ev.first.ok !== true, `fold (b): an index of two lets its oldest entry go WITH its file — ${ev.kept} files on disk after three keeps; the first read again: «${ev.first.code || 'ok'}»`, { kept: ev.kept, first: ev.first.code || 'ok' });
  const RedEvict = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '    for (const [id, e] of evicted) await eng().apiFileDrop({ cred: e.cred, conv: e.conv, id, at: e.at }).catch(() => null);\n', '', 'evict-keeps-file'), 'evict-keeps-file');
  const er = await evict(RedEvict);
  ok(er.kept === 3, `RED CONTROL: an index that lets an entry go and keeps its file leaves ${er.kept} files for two entries — the leg above would go red`);

  // fold (d): a refused keep and a swept entry leave NO folder and no _about.json (the files door itself)
  const FILES = require(path.join(REPO, 'src/channel-files.js'));
  const leftAfter = async (Files) => {
    const root = path.join(ROOT, `files${++seq}`);
    const d = Files.createChannelFiles({ root });
    const spec = { account: A, kind: 'api', conv: 'agent-x', msgAt: Date.now(), att: 'body', name: 'big.bin', mime: 'application/octet-stream', stated: null };
    const cut = await d.put({ ...spec, msg: 'api-call-cut', stream: (async function* () { yield Buffer.alloc(2048, 1); })(), bound: 1024 });
    const all = []; const walk = (x) => { let ns = []; try { ns = fs.readdirSync(x, { withFileTypes: true }); } catch { return; } for (const e of ns) { all.push(e.name); if (e.isDirectory()) walk(path.join(x, e.name)); } };
    walk(root); const afterCut = all.slice();
    const kept = await d.put({ ...spec, msg: 'api-call-ok', stream: (async function* () { yield Buffer.alloc(512, 2); })(), bound: 1024 });
    const swept = await d.removeApiEntry({ account: A, conv: 'agent-x', msg: 'api-call-ok', msgAt: spec.msgAt });
    all.length = 0; walk(root);
    return { cut: !!(cut && cut.cut), landed: !!(kept && kept.landed), swept: !!(swept && swept.removed), afterCut, afterSweep: all.slice() };
  };
  const lf = await leftAfter(FILES);
  ok(lf.cut && lf.landed && lf.swept && lf.afterCut.length === 0 && lf.afterSweep.length === 0, `fold (d): a refused keep leaves nothing (${lf.afterCut.length} names) and a swept entry leaves nothing (${lf.afterSweep.length}) — no empty message folder, no _about.json`, { afterCut: lf.afterCut, afterSweep: lf.afterSweep });
  const RedLeft = MUTE.load('src/channel-files.js', anchored(FILES_SRC, '  async function dropApiFolders(L) {\n', '  async function dropApiFolders(L) {\n    return;\n', 'folders-stay'), 'folders-stay');
  const lr = await leftAfter(RedLeft);
  ok(lr.afterCut.some((n) => n === '_about.json') && lr.afterSweep.length > 0, `RED CONTROL: a files door that leaves the call's folders keeps ${lr.afterCut.length} names after a refusal (${lr.afterCut.filter((n) => n === '_about.json').length} _about.json) — the leg above would go red`);

  // row B-f7b2: ITS CALLER GETS ANOTHER NAME WHILE THE FILE COMES (askerKnown: a copy served by its window's name whose own conversation is known now). The file lies under the name it came for, and is its caller's to read, as is one kept before
  const OWN = { kind: 'agent', id: 'conv-own', name: 'Agent', groups: [] }, renamed = async (Orch) => {
    const w = await world({ autoMB: 64, Orch }); w.W.next = () => answer(bodyOf({ total: 8192 }, { sent: 0 })); const before = await ask(w.api, { ...AG });
    w.e.apiKeep = async (s) => { const k = await w.eng.apiKeep(s); w.api.askerKnown(AG.id, OWN.id, () => { w.e.rows = w.e.rows.map((g) => (g.principal.id === AG.id ? { ...g, principal: { ...g.principal, id: OWN.id } } : g)); return true; }); return k; };
    const r = await ask(w.api, { ...AG }); if (!before.ok || !r.ok) throw new Error(`NOT FORMED: two files to be kept: ${before.code} ${r.code}`);
    const read = async (who, x) => { const f = await w.api.keptFileOf(who, A, x.kept.id); return f.ok ? fs.statSync(f.file).size : f.code; };
    return [await read(OWN, r), await read(OWN, before), await read(AG2, r), await read(AG2, before)].join();
  };
  const whole = await renamed(ORCH), noFile = await renamed(MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, 'state.kept[stream.id] = { cred, conv: under, ...(ctx.id !== under ? { known: ctx.id } : {}),', 'state.kept[stream.id] = { cred, conv: ctx.id,', 'by-the-name-of-its-end'), 'by-the-name-of-its-end')), noName = await renamed(MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, 'for (const e of files) e.known = id;', '', 'files-stay-behind'), 'files-stay-behind'));
  ok(whole === '8192,8192,not-found,not-found' && noFile === 'api_file_gone,8192,not-found,not-found' && noName === '8192,not-found,not-found,not-found', 'a file that comes while its caller gets another name is there for it, as is one kept before, and for nobody else (RED: the record names the folder of the new name, where no file lies; the files kept before stay behind)', { whole, noFile, noName });

  // fold (e): a stop that lands AFTER the last chunk (once the keep landed): the caller is gone, so nothing is kept for it
  const lateStop = async (Orch) => {
    const w = await world({ autoMB: 64, Orch });
    const stop = new AbortController();
    w.e.apiKeep = async (s) => { const k = await w.eng.apiKeep(s); stop.abort(); return k; };   // the asking call ends just as the file lands
    w.W.next = () => answer(bodyOf({ total: 8192 }, { sent: 0 }));
    const r = await ask(w.api, AG, { signal: stop.signal });
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const ls = await lateStop(ORCH);
  ok(ls.r.code === 'api_stream_stopped' && ls.kept === 0, `fold (e): the asking call ended as the file landed: «${ls.r.code}», ${ls.kept} files kept for a caller that is gone`, ls.r);
  const RedLate = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    if (k && k.ok && stream.signal && stream.signal.aborted) {", "    if (false) {", 'late-stop-keeps'), 'late-stop-keeps');
  const lr2 = await lateStop(RedLate);
  ok(lr2.r.ok === true && lr2.kept === 1, `RED CONTROL: a door that does not read the stop after the keep keeps the file (${lr2.kept}) for a caller that is gone — the leg above would go red`);

  // MUST 1, the hub's half: the read's WHOLE time is bounded (a suite's 200 ms against a 600 ms body, three times it, r13181). r13546: the
  // 600 ms are a COUNT on the world's own clock (the orchestrator's `now` seam: each pull moves it 60, no timer), so the cut is the whole
  // bound's at the fourth pull on any machine, and no pull can outlast the 150 ms idle bound under load
  const tooSlow = async (Orch) => {
    const clock = { t: Date.now() };
    const w = await world({ autoMB: 64, Orch, orchOpts: { streamTotalMs: 200, now: () => clock.t } });
    w.W.next = () => { let i = 0; return answer(new ReadableStream({ async pull(ctl) { if (i >= 10) { ctl.close(); return; } clock.t += 60; i++; ctl.enqueue(new Uint8Array(1024).fill(5)); } })); };
    const r = await ask(w.api, AG);
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const sl = await tooSlow(ORCH);
  ok(sl.r.code === 'api_stream_slow' && sl.kept === 0 && /did not finish coming within/.test(sl.r.error || ''), `MUST 1 (the hub's half): a read past its whole bound ends by name — «${sl.r.code}»: ${sl.r.error}`, sl.r);
  const RedSlow = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '  const TOTAL_MS = Number(streamTotalMs) > 0 ? Number(streamTotalMs) : F.STREAM_TOTAL_MS;', '  const TOTAL_MS = Infinity;', 'no-total'), 'no-total');
  const sr = await tooSlow(RedSlow);
  ok(sr.r.ok === true, `RED CONTROL: a door with no whole bound keeps reading a body that trickles (${sr.r.code || 'kept'}) — the leg above would go red`);

  // the round's 204 should (r8348 (d)'s law): an answer with NO body at all keeps no file
  const noBody = async (Orch) => {
    const w = await world({ autoMB: 64, Orch });
    w.W.next = () => new Response(null, { status: 204, headers: { 'content-type': 'application/octet-stream' } });
    const r = await ask(w.api, AG);
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const nb = await noBody(ORCH);
  ok(nb.r.code === 'api_stream_empty' && nb.kept === 0, `an answer with no body at all (a 204) keeps no file: «${nb.r.code}»`, nb.r);
  // (r9198 (4): with the whole-in-memory road gone, a door without this refusal no longer keeps a 0-byte file — it breaks on the null read)
  const RedNoBody = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, "    if (!rd) { cancel(); return { ok: false, code: 'api_stream_empty',", "    if (false) { cancel(); return { ok: false, code: 'api_stream_empty',", 'null-body-unnamed'), 'null-body-unnamed');
  const nr = await noBody(RedNoBody);
  ok(nr.r.code !== 'api_stream_empty' && nr.kept === 0, `RED CONTROL: a door without the refusal answers «${nr.r.code}» (the null read's own crash), never the empty body by name — the leg above would go red`, nr.r);

  // MUST 1, the CLI's half: the streamed call's own budget is longer than the hub's whole bound (the hub's answer always comes first)
  const CLI_SRC = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf8');
  const cliBudget = (src) => { const m = /const STREAM_CALL_MS = (\d+) \* 60e3;/.exec(src); return { ms: m ? Number(m[1]) * 60e3 : null, passed: src.includes("args.includes('--stream') ? { ms: STREAM_CALL_MS } : {}") }; };
  const cb = cliBudget(CLI_SRC);
  // r9198 (5): the two differ by AT LEAST the landing's margin (src/channel-api.js STREAM_LAND_MARGIN_MS — the head, every hop and the link are
  // inside the hub's bound, counted from the ask; ⑪ proves that count)
  const margined = (b) => b.passed && b.ms - F.STREAM_TOTAL_MS >= F.STREAM_LAND_MARGIN_MS;
  ok(margined(cb) && F.STREAM_LAND_MARGIN_MS === 5 * 60e3, `MUST 1 (the CLI's half): the streamed call waits ${cb.ms / 60e3} min, the hub's whole bound ${F.STREAM_TOTAL_MS / 60e3} min from the ask — the ${F.STREAM_LAND_MARGIN_MS / 60e3} min between are the landing's alone; the --stream POST carries it`, cb);
  const cbRed = cliBudget(CLI_SRC.replace(/const STREAM_CALL_MS = \d+ \* 60e3;/, 'const STREAM_CALL_MS = 1 * 60e3;'));
  ok(!margined(cbRed), `RED CONTROL: a CLI whose streamed call waits ${cbRed.ms / 60e3} min (the class budget) is judged too short — the leg above would go red`);
  const cbThin = cliBudget(CLI_SRC.replace(/const STREAM_CALL_MS = \d+ \* 60e3;/, 'const STREAM_CALL_MS = 51 * 60e3;'));
  ok(!margined(cbThin), `RED CONTROL: a CLI whose streamed call waits ${cbThin.ms / 60e3} min leaves the landing ${(cbThin.ms - F.STREAM_TOTAL_MS) / 60e3} min of its ${F.STREAM_LAND_MARGIN_MS / 60e3} — judged too thin`);
}

console.log('⑪ the short round (主开发 r9198): «could not check» reaches the page through the REAL route; every warning of a removal names the agents\' files that stayed; a long read never lets itself go; the whole bound counts from the ask');
{
  // MUST 1: the orphans ROUTE hands the unchecked count on — asked through the real router (src/routes/channels.js), never an interception
  const express = require('express'), http = require('http'), Module = require('module');
  const ROUTES = path.join(REPO, 'src/routes/channels.js'), RSRC = fs.readFileSync(ROUTES, 'utf8');
  const routerFrom = (source, tag) => { const m = new Module(`${ROUTES}#${tag}`, null); m.filename = ROUTES; m.paths = Module._nodeModulePaths(path.dirname(ROUTES)); m._compile(source, ROUTES); return m.exports; };
  const orphansThrough = async (source, tag) => {
    // a kept file whose conversation the one judge cannot check: not listed by the hub, its link names a transcript, the trees not read whole
    const w = await world({ autoMB: 64, conversations: { knownIds: async () => new Set(), linkOf: async () => ({ backend: 'claude', tx: TX(9) }), located: async () => { throw Object.assign(new Error('the transcript trees could not be read whole'), { code: 'EIO' }); } } });
    w.W.next = () => answer(bodyOf({ total: 4096 }, { sent: 0 }));
    const k = await ask(w.api, AG);
    const mod = routerFrom(source, tag);
    mod.setup({ getEngine: () => ({ rawApi: w.api }) });
    const app = express(); app.use(express.json()); app.use(mod.router);
    const srv = http.createServer(app); await new Promise((z) => srv.listen(0, '127.0.0.1', z));
    try {
      const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/channels/api/files/orphans`, { headers: { 'Sec-Fetch-Site': 'same-origin' } });
      return { k, status: r.status, j: await r.json().catch(() => null), door: await w.api.apiOrphans() };
    } finally { if (typeof srv.closeAllConnections === 'function') srv.closeAllConnections(); await new Promise((z) => srv.close(z)); }
  };
  const ro = await orphansThrough(RSRC, 'orphans-route');
  ok(ro.k.ok === true && ro.status === 200 && ro.j && ro.j.unchecked === 1 && ro.j.files === 0 && ro.door.unchecked === 1,
    `MUST 1: the REAL orphans route hands on what the one judge could not check (unchecked ${ro.j && ro.j.unchecked}, listed ${ro.j && ro.j.files}) — the Settings row's «Could not check whether …» can show`, ro.j);
  const RedRoute = anchored(RSRC, '...(o.unchecked ? { unchecked: o.unchecked } : {}), ', '', 'route-drops-unchecked');
  const rr = await orphansThrough(RedRoute, 'orphans-route-red');
  ok(rr.status === 200 && rr.j && rr.j.unchecked === undefined && rr.door.unchecked === 1, `RED CONTROL: the route before this cure answers no unchecked count while the door holds ${rr.door.unchecked} — the page could never say it; the leg above would go red`, rr.j);

  // MUST 2: the dialog's REAL removeAccount (its own text, its free names stood in): EVERY warning branch names the agents' files that stayed
  const DLG_SRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8');
  const fnOf = (src, head) => { const i = src.indexOf(head); const j = i >= 0 ? src.indexOf('\n}\n', i) : -1; return j > i ? src.slice(i + 'export '.length, j + 2) : null; };
  const fillEn = (s0, p) => String(s0).replace(/\{(\w+)\}/g, (m, k) => (p && k in p ? String(p[k]) : m));
  const toastsOf = async (src, r) => {
    const fn = fnOf(src, 'export async function removeAccount(app, a) {');
    if (!fn) return null;
    const shown = [];
    const removeAccount = new Function('accountName', 'providerOf', 'showConfirmDialog', 'tr', 'accountRemoveWords', 'fetchJson', 'enc', 'showRemoveRefusedDialog', 'showToast', 'routeErrorText', 'purgeLeftText', 'withApiLeft', `${fn}\nreturn removeAccount;`)(
      () => 'Lark · ops', () => 'Lark', async () => true, fillEn, () => '', async () => r, encodeURIComponent, () => {}, (text, o) => shown.push({ text: String(text), type: (o && o.type) || null }), () => 'refused', () => 'its fetched files', CAPS.withApiLeft);
    const done = await removeAccount({}, { id: A });
    return { done, shown };
  };
  const SAID = 'The files agents fetched through it could not be removed from disk now either';
  const SHAPES = { purgeLeft: { removed: true, purgeLeft: ['files'], apiLeft: true }, stampsHeld: { removed: true, stampsHeld: 'index', apiLeft: true }, journalOwed: { removed: true, journalOwed: true, apiLeft: true } };
  const saysAll = async (src) => { const out = {}; for (const [k, r] of Object.entries(SHAPES)) { const t = await toastsOf(src, r); out[k] = t && t.done === true && t.shown.length === 1 && t.shown[0].type === 'warn' && t.shown[0].text.includes(SAID) ? t.shown[0].text : null; } return out; };
  const said = await saysAll(DLG_SRC);
  const plain = await toastsOf(DLG_SRC, { removed: true, apiLeft: true }), none = await toastsOf(DLG_SRC, { removed: true, purgeLeft: ['files'] });
  ok(Object.values(said).every(Boolean) && /Try again\. The files agents fetched/.test(said.purgeLeft || '') && plain && /the files agents fetched through it could not be removed from disk now$/.test(plain.shown[0].text) && none && !none.shown[0].text.includes(SAID),
    `MUST 2: a removal that left the agents' files says so in EVERY warning — a local copy left («…${(said.purgeLeft || '').slice(-96)}»), the fetch times held, a journal owed; the plain one as before; none when they went`, said);
  for (const [k, from, to] of [['purgeLeft', 'showToast(also((r.markUnwritten ? ', 'showToast(((r.markUnwritten ? '], ['stampsHeld', "{ showToast(also(r.stampsHeld === 'index' ? ", "{ showToast((r.stampsHeld === 'index' ? "], ['journalOwed', "{ showToast(also(tr('Removed \"{name}\" — some of its saved data", "{ showToast((tr('Removed \"{name}\" — some of its saved data"]]) {
    const red = await saysAll(anchored(DLG_SRC, from, to, `toast-${k}-silent`));
    ok(red[k] === null && Object.entries(red).every(([x, v]) => x === k || v), `RED CONTROL: the dialog with its ${k} branch as before this cure never names the agents' files that stayed there — the leg above would go red`);
  }
  // …and in zh the two sentences meet through the dictionary's sentence join («。»), no space
  const ZH_SRC = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8');
  const zhOf = (k) => { const head = `\n  ${JSON.stringify(k)}: `; const at = ZH_SRC.indexOf(head); if (at < 0) return k; const lit = /^"(?:[^"\\]|\\.)*"/.exec(ZH_SRC.slice(at + head.length)); return lit ? JSON.parse(lit[0].replace(/\\'/g, "'")) : k; };
  const tZh = (s0, p) => fillEn(zhOf(s0), p);
  const zh = CAPS.withApiLeft(tZh('Removed "{name}" — some of its saved data is not erased from disk yet; it is erased when the disk takes the next write', { name: 'Lark · ops' }), { apiLeft: true }, { t: tZh });
  ok(zh.includes(`。${zhOf(SAID)}`) && zhOf(SAID) !== SAID && !/。 /.test(zh), `zh: «…${zh.slice(-40)}» — the sentence join, no space after «。»`, zh);

  // (3) A LONG READ NEVER LETS ITSELF GO: its entry carries the time its body began, so on a full index it is the oldest when it lands
  const selfEvict = async (Orch) => {
    // the long read's rest is HELD until both quick reads landed (its own idle bound raised for this world only), so it always lands last
    const w = await world({ autoMB: 64, Orch, orchOpts: { keptIndexMax: 2, streamIdleMs: 20000 } });
    let n = 0, pulls = 0, release = null;
    const held = new Promise((z) => { release = z; });
    const longBody = () => { let sent = 0; return new ReadableStream({ async pull(ctl) { if (sent >= 64 * 1024) { ctl.close(); return; } pulls++; if (pulls > 2) await held; await new Promise((z) => setTimeout(z, 10)); sent += 8192; ctl.enqueue(new Uint8Array(8192).fill(9)); } }); };
    w.W.next = () => (++n === 1 ? answer(longBody()) : answer(bodyOf({ total: 4096 }, { sent: 0 })));
    const pa = ask(w.api, AG);
    await waitFor(() => pulls >= 2, 'the long read under way (its time taken)');
    await new Promise((z) => setTimeout(z, 20));   // its time CLEARLY older than the quick reads' (a same-millisecond tie sorts by arrival, and the first gate's UTC red control read one)
    const rb = await ask(w.api, AG); await new Promise((z) => setTimeout(z, 5));
    const rc = await ask(w.api, AG);
    release();
    const ra = await pa;
    const own = ra.ok ? await w.api.keptFileOf(AG, A, ra.kept.id) : null, b = rb.ok ? await w.api.keptFileOf(AG, A, rb.kept.id) : null;
    return { ok3: ra.ok && rb.ok && rc.ok, own, b, files: filesUnder(w.apiDir()).length };
  };
  const se = await selfEvict(ORCH);
  ok(se.ok3 && se.own && se.own.ok === true && se.b && se.b.ok !== true && se.files === 2, `(3): a long read landing on a full index (two) keeps its OWN file (read again: ${se.own && se.own.ok ? 'ok' : se.own && se.own.code}); the oldest OTHER entry goes («${se.b && (se.b.code || 'ok')}»), ${se.files} files`, { own: se.own && (se.own.code || 'ok'), b: se.b && (se.b.code || 'ok'), files: se.files });
  const RedSelf = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, 'ids.filter((x) => x !== stream.id).sort(', 'ids.sort(', 'evict-self'), 'evict-self');
  const sr2 = await selfEvict(RedSelf);
  ok(sr2.ok3 && sr2.own && sr2.own.ok !== true, `RED CONTROL: an index that sorts its own landing with the rest lets the long read go while its answer said «kept» (read again: «${sr2.own && (sr2.own.code || 'ok')}», ${sr2.files} files) — the leg above would go red`, { own: sr2.own && (sr2.own.code || 'ok'), b: sr2.b && (sr2.b.code || 'ok'), files: sr2.files });

  // (5) THE WHOLE BOUND COUNTS FROM THE ASK: a slow head (400 ms) and a short body (200 ms) under a 500 ms bound end by name. r13546: the
  // times are a COUNT on the world's own clock (the orchestrator's `now` seam): the head's answer moves it 400, each of the five pulls 40,
  // no timer — so counted from the ask the read is past its bound at the third pull, counted from the body it never is, on any machine
  const slowHead = async (Orch) => {
    const clock = { t: Date.now() };
    const w = await world({ autoMB: 64, Orch, orchOpts: { streamTotalMs: 500, streamHeadMs: 3000, now: () => clock.t } });
    w.W.next = async () => { clock.t += 400; let i = 0; return answer(new ReadableStream({ async pull(ctl) { if (i >= 5) { ctl.close(); return; } clock.t += 40; i++; ctl.enqueue(new Uint8Array(1024).fill(4)); } })); };
    const r = await ask(w.api, AG);
    return { r, kept: filesUnder(w.apiDir()).length };
  };
  const sh = await slowHead(ORCH);
  ok(sh.r.code === 'api_stream_slow' && sh.kept === 0, `(5): the whole bound counts from the ASK — a 400 ms head and a 200 ms body under its 500 ms end by name («${sh.r.code}»), nothing kept: the head and every hop sit inside the hub's bound, the CLI's margin is the landing's`, sh.r);
  const RedFromBody = MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, '    const tAsk = t0;', '    const tAsk = now();', 'bound-from-body'), 'bound-from-body');
  const shr = await slowHead(RedFromBody);
  ok(shr.r.ok === true && shr.kept === 1, `RED CONTROL: a bound counted from the body keeps the file (${shr.r.code || 'kept'}) — the head's time would fall in the CLI's margin; the leg above would go red`);
}

console.log('⑪ B-574d family 2\'s train form (lane card-door-in-chat, 主开发 r11498): the streamed read\'s line rides the writer\'s pace — the kept file answered at once while its line is held, lent to the caller\'s own log');
{
  // a stand-in of THE STORE WRITER that HOLDS the audit rings' appends (its ask carries rotateAt); every other file written at once (landingWriter)
  const holdingWriter = () => { const LWd = landingWriter(), held = new Map(); return { ...LWd, held, dirty: (f, o = {}) => { if (o.rotateAt !== undefined) { held.set(f, o); return; } return LWd.dirty(f, o); }, durable: (f, x) => (held.has(f) ? new Promise(() => { }) : LWd.durable(f, x)) }; };
  const streamedHeld = async (Orch, { heldFirst = false, graceMs = 3000 } = {}) => {   // r13181: the red waits on the FACT that the writer holds the line, then a short real grace
    const HW = holdingWriter(); const w = await world({ autoMB: 64, Orch, orchOpts: { writer: HW } });
    const ring = path.join(w.dataDir, 'channels', String(A).replace(/[^A-Za-z0-9._-]/g, '_'), 'api.ndjson');
    w.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
    const pr = ask(w.api, AG);
    if (heldFirst) await waitFor(() => HW.held.size >= 1, 'the streamed read\'s line held at the writer');
    const r = await Promise.race([pr, new Promise((res) => setTimeout(() => res('held'), graceMs))]);
    const own = (w.api.logFor(AG, A).lines || []).filter((l) => l.verdict === 'ok');
    let onDisk = false; try { onDisk = fs.readFileSync(ring, 'utf8').includes('"verdict":"ok"'); } catch { /* not written: held */ }
    return { r, own: own.length, onDisk, held: HW.held.size };
  };
  const s0 = await streamedHeld(ORCH);
  ok(s0.r !== 'held' && s0.r.ok === true && !!s0.r.kept && s0.held === 1 && !s0.onDisk && s0.own === 1, 'a streamed READ is answered at once (its file kept) while its line is HELD at the writer — the pace, never a wait; right after, the caller\'s own log shows it from the pending part', { r: s0.r === 'held' ? 'held' : s0.r.ok, held: s0.held, onDisk: s0.onDisk, own: s0.own });
  const HELD_GRACE_MS = 300;   // the red's grace AFTER its line is held: the mutant awaits a durable() that never resolves, so any real grace proves the hold
  const READWAIT11 = "    const owed = awaited && !(await lineLanded(ranFile, { until: callAt + F.TIMEOUT_MS })) ? LOG_OWED : null;";
  const s1 = await streamedHeld(MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, READWAIT11, "    const owed = sent && !(await lineLanded(ranFile, { until: callAt + F.TIMEOUT_MS })) ? LOG_OWED : null;   // MUTANT: a read waits too", 'stream-read-waits'), 'stream-read-waits'), { heldFirst: true, graceMs: HELD_GRACE_MS });
  ok(s1.r === 'held', `RED CONTROL (a read that waits for its line, in a copy): its line held at the writer, the streamed read\'s answer is still HELD ${HELD_GRACE_MS} ms after — while the storage does not answer`, { r: s1.r === 'held' ? 'held' : 'answered' });
}

console.log('⑫ a terminal that went on with another conversation (row B-0848, 主开发 r18191): its key names the next one from then on, and what was kept before that is not the next one\'s');
{
  // the hub's own windows and the real agent routes over a computer made of words (scripts/lib/goes-on-world.mjs); behind them this suite's real door, by the same clock
  const { setupAgentRoutes } = require(path.join(REPO, 'src/agent-routes.js')), { worldsIn, idOf, quietly } = await import('./lib/goes-on-world.mjs'), { cid } = await import('./lib/standing-world.mjs');
  const { world: hub } = worldsIn(path.join(ROOT, 'went-on')), OLDER = 'agent-by-an-earlier-id', KEY = 'sess-1';
  const wentOn = async (tag, { AR = setupAgentRoutes, Orch = ORCH } = {}) => {
    let api = null; const keptFileOf = async (...a) => { const r = await api.keptFileOf(...a); return r.ok ? { ok: false, code: 'its-own' } : r; };   // (its bytes are the legs' above: here, whose it is)
    const v = hub(tag, { AR: (o) => AR({ ...o, integrationEnabled: () => true, getChannels: () => ({ listFor: () => ({}), rawApi: { keptFileOf } }) }) }), s = v.open(KEY), a = idOf(s), x = cid(`next-${tag}`), w = await world({ Orch, orchOpts: { now: v.clk.now } });
    api = w.api; w.W.next = () => answer(bodyOf({ total: 1024 }, { sent: 0 }));
    const as = (id) => ({ kind: 'agent', id, name: 'Agent', groups: [] }); await api.setTiers(A, [a, x, OLDER].map((id) => ({ principal: as(id), tier: 'read' })), { by: 'user' });
    const keeps = async (id) => { const r = await ask(api, as(id), { sess: KEY }); return r.ok ? r.kept.id : `not kept: ${r.code}`; };
    const reads = async (id) => (await v.press('GET /api/agent/channels/api/file', { headers: { authorization: `Bearer ${s.agentToken}` }, query: { cred: A, id } })).out.code;
    await quietly(async () => { await v.start(KEY, a, 'startup'); await v.clk.pass(60000); });
    const its = await keeps(a), byKey = await keeps(OLDER), before = [await reads(its), await reads(byKey)];
    await quietly(async () => { v.clears(KEY, x); await v.start(KEY, x, 'clear'); v.pc.talk(x, { at: v.clk.now() + 20 }); await v.clk.pass(3000); });
    const next = idOf(s) === x, after = [await reads(its), await reads(byKey)], since = [await keeps(x), await keeps(OLDER)];
    return { before, next, after, since: [await reads(since[0]), await reads(since[1])] };
  };
  const OWN = ['its-own', 'its-own'], NOT = ['not-found', 'not-found'], same = (p, q) => JSON.stringify(p) === JSON.stringify(q), now = await wentOn('goes-on');
  ok(now.next && same(now.before, OWN) && same(now.after, NOT) && same(now.since, OWN), 'the terminal\'s first conversation reads what was kept for it, by its own id and by the hub\'s session key; once the terminal went on with the next one, that one is answered not-found for each; what is kept from then on it reads by either', now);
  const DOOR = 'src/agent-routes.js', door = await wentOn('goes-on-door', { AR: MUTE.load(DOOR, anchored(fs.readFileSync(path.join(REPO, DOOR), 'utf8'), '{ sess: id, since: WS.windowSince(s) }', '{ sess: id, since: 0 }', 'the-key-alone'), 'the-key-alone').setupAgentRoutes });
  const store = await wentOn('goes-on-store', { Orch: MUTE.load('src/server/channel-api.js', anchored(ORCH_SRC, ' && Number(e0.at) > since', '', 'no-moment'), 'no-moment') });
  ok([door, store].every((r) => r.next && same(r.before, OWN) && same(r.after, OWN)), 'RED TWICE (the route tells no moment; the store looks at none, in copies): the next conversation reads both files of the one before', { door, store });
  require(path.join(REPO, 'src/server/window-standing.js')).install(null);
}

for (const e of engines) { try { e.stop(); } catch { } }
report();
