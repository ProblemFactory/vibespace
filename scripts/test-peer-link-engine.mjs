#!/usr/bin/env node
// THE LINK ENGINE AND THE DOORS OF THE OWNING SIDE (row B-98ea unit 1, lane A, lane hub-loop-stalls; 主开发 r6913 / r6995).
//   ① THE MINT: a code names this VibeSpace's address and its stated name; only the nonce's HASH is on disk; a ninth live code is
//     refused; no address ⇒ refused by name; a code that could not land is not given out.
//   ② THE PAIR: judged before the one write (a refusal writes nothing, spends nothing); the code is spent once; the link keeps the
//     proof (a hash) and never a secret; its answer names the minted name. RED: a pair that spends before its verdict.
//   ③ THE ASK's LINK is found by the secret's hash only; an unknown secret is unknown; an ended link's hash is a tombstone
//     («link_ended»); a malformed secret is never compared.
//   ④ THE HOLDERS: one a (link, stated key); at most 8 a link; never a key already named here; live while the link stands and within
//     30 minutes of its last use; End link takes every holder of it.
//   ⑤ THE RECORD: read off the loop at the start (unread ⇒ every door refuses by name; a record that does not read ⇒ held, nothing
//     rewritten); one writer.
//   ⑥ THE DOORS (src/routes/peer-link.js over a real HTTP server): no sign-in ⇒ open_instance FIRST at the pair, the ask and the mint;
//     an unknown secret hears the ONE shape (401) and is charged at the stranger gate; an ended link hears link_ended; the
//     owner's End link detaches the link's holders.
// Run: node scripts/test-peer-link-engine.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { standInTwins, neverReached } from './lib/stand-in-twin.mjs';   // 主开发 r7813 (2)
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const E = require('../src/server/peer-link-engine.js');
const PL = require('../src/peer-link.js');
const GM = require('../src/grant-model.js');   // 主开发 r7813 (2): a stand-in store's rows made by the grant model's own reader
/** a linked holder's lease, in full (src/browser-profiles.js decideAttach's, pinned both ways below) */
const leaseOf = (profileId, browserKey, link) => ({ profileId, browserKey, sessionId: null, targetId: null, since: 0, input: 'agent', viewers: 0, carrierLostAt: null, peer: { link, key: 'conv-e-1' } });
/** the grants store's answer to a write that landed (src/server/grants-store.js setMany: ok, changed) */
const setManyAnswer = () => ({ ok: true, changed: [] });
/** the engine's answer to End link (src/server/peer-link-engine.js end: ok, holders, name, landed) */
const endAnswer = () => ({ ok: true, holders: [], name: 'x', landed: Promise.resolve(false) });
const M = mutantCopies('peer-link-engine', REPO);
const { ok, report } = checker();
const ROOT = scratch('peer-link-engine');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, warn() { }, error() { } };
let clock = Date.UTC(2026, 11, 1, 12, 0, 0);
const now = () => clock;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
/** the store writer's stand-in: the record written whole when its landing is asked (the process's writer lands it off the loop) */
const writerOf = ({ refuse = false } = {}) => { const W = { writes: 0, produce: null, file: null, dirty(file, o) { W.file = file; W.produce = o.produce; }, async durable(file) { if (refuse) return false; fs.writeFileSync(file, W.produce()); W.writes++; return true; } }; return W; };
const dirOf = (tag) => { const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true }); return d; };
const mk = async (tag, o = {}) => { const W = o.writer || writerOf(); const e = (o.mod || E).create({ dataDir: o.dir || dirOf(tag), now, log: quiet, writer: W, keyTaken: o.keyTaken || (() => false), hasLease: o.hasLease || (() => false) }); await e.ready(); return { e, W }; };
const ADDR = 'https://a.example.test';
const secretOf = (n) => 'vslk_' + crypto.createHash('sha256').update('secret-' + n).digest('base64url');
const nonceOf = (code) => PL.decodeCode(code, { now: clock }).n;

console.log('① the mint');
{
  const { e, W } = await mk('mint');
  const m = await e.mint({ address: ADDR, name: 'Studio A' });
  const d = m.ok ? PL.decodeCode(m.code, { now: clock }) : null;
  const disk = fs.readFileSync(W.file, 'utf8');
  ok(m.ok && d && d.ok && d.u === ADDR && d.m === 'Studio A' && disk.includes(sha(d.n)) && !disk.includes(d.n), 'a code names this VibeSpace\'s address and its stated name; only the nonce\'s HASH is on disk', { m, disk: disk.slice(0, 200) });
  for (let i = 0; i < 7; i++) await e.mint({ address: ADDR, name: 'Studio A' });
  const ninth = await e.mint({ address: ADDR, name: 'Studio A' });
  ok(!ninth.ok && ninth.code === 'too_many_codes', `a ninth live code is refused by name (${ninth.code})`);
  const noAddr = await (await mk('mint-na')).e.mint({ address: null, name: 'Studio A' });
  ok(!noAddr.ok && noAddr.code === 'no_address', `no address others can reach: refused by name (${noAddr.code})`);
  const refused = await (await mk('mint-rf', { writer: writerOf({ refuse: true }) })).e.mint({ address: ADDR, name: 'Studio A' });
  ok(!refused.ok && refused.code === 'not_written' && !refused.code.startsWith('vsil_'), 'a code that could not land on disk is NOT given out', refused);
}

console.log('② the pair');
let PAIRED = null;
{
  const { e, W } = await mk('pair');
  const m = await e.mint({ address: ADDR, name: 'Studio A' });
  const n = nonceOf(m.code), s1 = secretOf(1);
  const w0 = W.writes;
  const bad = await e.pair({ body: { v: 1, nonce: n, proof: 'not-a-hash', name: 'Desk B' }, from: '192.0.2.7' });
  ok(!bad.ok && bad.code === 'bad_proof' && W.writes === w0 && e.list().length === 0, `a refused pair writes nothing and spends nothing (${bad.code})`);
  const p = await e.pair({ body: { v: 1, nonce: n, proof: sha(s1), name: 'Desk B' }, from: '192.0.2.7' });
  const disk = fs.readFileSync(W.file, 'utf8');
  ok(p.ok && /^pl-[0-9a-f]{8}$/.test(p.link) && p.name === 'Studio A' && e.list().length === 1 && e.list()[0].name === 'Desk B' && e.list()[0].from === '192.0.2.7' && disk.includes(sha(s1)) && !disk.includes(s1), 'the pair makes ONE link: the proof (a hash) kept, never a secret; its answer names the minted name', { p, list: e.list() });
  const again = await e.pair({ body: { v: 1, nonce: n, proof: sha(secretOf(2)), name: 'Desk C' }, from: '192.0.2.8' });
  ok(!again.ok && again.code === 'code_used' && e.list().length === 1, `a code's second use is refused (${again.code})`);
  PAIRED = { e, W, link: p.link, s1 };
  // RED: a pair that spends the code before its verdict (a refused pair burns the code)
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/peer-link-engine.js'), 'utf8');
  const RED = anchored(SRC, "    const v = PL.pairVerdict({ body, pending: st.pending, now: now(), hash: sha256, linkId: id, from });\n    if (!v.ok) return v;\n", "    for (const p of st.pending) p.spent = true;\n    const v = PL.pairVerdict({ body, pending: st.pending, now: now(), hash: sha256, linkId: id, from });\n    if (!v.ok) return v;\n", 'spend before the verdict');
  const r = await mk('pair-red', { mod: M.load('src/server/peer-link-engine.js', RED, 'spend-first') });
  const rm = await r.e.mint({ address: ADDR, name: 'Studio A' });
  await r.e.pair({ body: { v: 1, nonce: nonceOf(rm.code), proof: 'nope', name: 'Desk B' } });
  const rp = await r.e.pair({ body: { v: 1, nonce: nonceOf(rm.code), proof: sha(secretOf(3)), name: 'Desk B' } });
  ok(!rp.ok && rp.code === 'code_used', 'RED (a pair that spends before its verdict): a refused pair burnt the code — the person\'s right pair is then refused', rp);
}

console.log('③ the ask\'s link by the secret\'s hash; ④ the holders; End link');
{
  const { e, link, s1 } = PAIRED;
  const f = e.linkOf(s1);
  ok(!!f && f.link && f.link.id === link && !f.ended, 'the link is found by the secret\'s hash');
  ok(e.linkOf(secretOf(9)) === null && e.linkOf('vslk_short') === null && e.linkOf(sha(s1)) === null, 'an unknown secret, a malformed one and the proof itself find nothing');
  const h1 = await e.holderFor({ link, key: 'conv-b-1', name: 'Planner' });
  const h1b = await e.holderFor({ link, key: 'conv-b-1', name: 'Planner' });
  ok(h1.ok && /^bk-[0-9a-f]{8}$/.test(h1.browserKey) && h1.created && h1b.ok && h1b.browserKey === h1.browserKey && !h1b.created, 'ONE holder a (link, stated key): the same key again for the same conversation');
  ok(e.heldKey(h1.browserKey) && e.live(h1.browserKey, { link, key: 'conv-b-1' }) && !e.live(h1.browserKey, { link, key: 'conv-b-2' }), 'the keeper\'s witness: held, and live for its own facts only');
  const keys = [h1.browserKey];
  for (let i = 2; i <= 8; i++) { const h = await e.holderFor({ link, key: 'conv-b-' + i }); keys.push(h.browserKey); }
  const ninth = await e.holderFor({ link, key: 'conv-b-9' });
  ok(!ninth.ok && ninth.code === 'peer_lease_cap' && ninth.cap === 8, `at most 8 holders a link (${ninth.code})`);
  for (let i = 0; i < 7; i++) e.noteCommand(h1.browserKey, { verb: 'click', at: clock + i, ok: true });
  const rec = (e.list()[0].holders.find((x) => x.browserKey === h1.browserKey) || {}).recent || [];
  ok(rec.length === E.RECENT_MAX && E.RECENT_MAX === 5 && rec[rec.length - 1].at === clock + 6 && rec.every((r) => r.verb === 'click' && Object.keys(r).join() === 'verb,at,ok'), 'ITS ROW\'s LAST COMMANDS (主开发 r7022): the newest five, the verb and the time — what a person reads of a linked holder in unit 1', rec);
  clock += E.HOLDER_IDLE_MS + 1000;
  ok(!e.live(h1.browserKey, { link, key: 'conv-b-1' }), '30 minutes unused: the holder is not live (its lease drops at the reconcile)');
  const end = await e.end(link);
  ok(end.ok && end.holders.length === 8 && keys.every((k) => end.holders.includes(k)) && !e.heldKey(h1.browserKey) && e.list().length === 0, 'END LINK: every holder of it goes (the caller detaches their leases)', end);
  const after = e.linkOf(s1);
  ok(!!after && !!after.ended && !after.link, 'an ended link\'s hash is a tombstone: a real former peer hears link_ended');
  const taken = await (await mk('taken', { keyTaken: () => true })).e;
  const tm = await taken.mint({ address: ADDR, name: 'Studio A' });
  const tp = await taken.pair({ body: { v: 1, nonce: nonceOf(tm.code), proof: sha(secretOf(4)), name: 'Desk B' } });
  const th = await taken.holderFor({ link: tp.link, key: 'conv-x' });
  ok(!th.ok && th.code === 'no_key', 'a holder key is never one already named here (every candidate taken ⇒ refused by name)', th);
}

console.log('⑤ the record');
{
  const d = dirOf('rec');
  const W = writerOf();
  const e1 = E.create({ dataDir: d, now, log: quiet, writer: W });
  ok(!!e1.held() && e1.held().code === 'peer_links_unread', 'before its read lands every door refuses by name (peer_links_unread)');
  await e1.ready();
  const m = await e1.mint({ address: ADDR, name: 'Studio A' });
  await e1.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(5)), name: 'Desk B' } });
  const e2 = E.create({ dataDir: d, now, log: quiet, writer: writerOf() }); await e2.ready();
  ok(!e2.held() && e2.list().length === 1 && !!e2.linkOf(secretOf(5)), 'a new start reads the record back (off the loop)');
  const d3 = dirOf('rec-bad'); fs.writeFileSync(path.join(d3, 'peer-links.json'), '{ not json');
  const W3 = writerOf(); const e3 = E.create({ dataDir: d3, now, log: quiet, writer: W3 }); await e3.ready();
  const m3 = await e3.mint({ address: ADDR, name: 'Studio A' });
  ok(!!e3.held() && e3.held().code === 'peer_links_held' && !m3.ok && m3.code === 'peer_links_held' && W3.writes === 0 && fs.readFileSync(path.join(d3, 'peer-links.json'), 'utf8') === '{ not json', 'a record that does not read is HELD: every door refuses by name, nothing is rewritten');
  const src = fs.readFileSync(path.join(REPO, 'src/server/peer-link-engine.js'), 'utf8');
  ok(!/\b(readFileSync|writeFileSync|appendFileSync|renameSync|openSync)\b/.test(src), 'the engine makes no synchronous file call (its read is fs.promises, its write the store writer\'s)');
}

console.log('⑦ the grants store admits a linked VibeSpace\'s row only for a link that STANDS (主开发 r7041: closed by default)');
{
  const GS = require('../src/server/grants-store.js');
  const ROW = (peer) => ({ to: [{ kind: 'peer', peer, of: 'everyone' }], except: [] });
  const L1 = 'pl-1a2b3c4d', L2 = 'pl-5e6f7a8b';
  const st = GS.create({ memory: true });
  const none = st.set('browser-profile', 'bp-0000d001', ROW(L1), 'user');
  let links = [L1];
  st.setStandingLinks(() => links);
  const own = st.set('browser-profile', 'bp-0000d001', ROW(L1), 'user');
  const other = st.set('browser-profile', 'bp-0000d002', ROW(L2), 'user');
  links = [];
  const ended = st.set('browser-profile', 'bp-0000d003', ROW(L1), 'user');
  st.setStandingLinks(() => { throw new Error('the engine is gone'); });
  const threw = st.set('browser-profile', 'bp-0000d004', ROW(L1), 'user');
  ok(!none.ok && own.ok && !other.ok && !ended.ok && !threw.ok && [none, other, ended, threw].every((x) => x.code && x.code !== 'ok'), `THE STORE's WRITE: no getter refused (${none.code}); a standing link's «All conversations» admitted; another link refused (${other.code}); a link that ended a moment ago refused — read AT the write (${ended.code}); a getter that throws refused (${threw.code})`, { none, own: own.ok, other, ended, threw });
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/grants-store.js'), 'utf8');
  const RED = anchored(SRC, "return l instanceof Set || Array.isArray(l) ? l : [];", "return l instanceof Set || Array.isArray(l) ? l : new Set((Array.isArray(to) ? to : []).map((e) => e && e.peer).filter(Boolean));", 'no getter admits the form');
  const Gr = M.load('src/server/grants-store.js', RED, 'open-default');
  const r = Gr.create({ memory: true }).set('browser-profile', 'bp-0000d005', ROW(L1), 'user');
  ok(r.ok === true, 'RED (a store with no getter that admits the form): the linked row is written though no link was ever said to stand', r);
}

console.log('⑥ the doors');
{
  const R = require('../src/routes/peer-link.js');
  const express = require('express');
  const { e } = await mk('doors');
  let auth = false;
  const detached = [];
  const keeper = { leasesFor: (bk) => [leaseOf('bp-0000b001', bk, 'pl-0a1b2c3d')], detach: (o) => detached.push(o) };
  const door = { rate: () => null, profiles: neverReached('door.profiles'), run: neverReached('door.run') };   // r7813 (2): no leg here asks the door
  const app = express(); app.use(R.create({ engine: e, door, keeper, authEnabled: () => auth, address: () => ADDR, now }).router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, u, body, headers = {}) => { const r = await fetch(base + u, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, body: j }; };
  const o1 = await call('POST', '/api/peer-link/pair', { v: 1, nonce: 'x' });
  const o2 = await call('POST', '/api/peer-link/ask', { v: 1, ask: 'status' }, { authorization: 'Bearer ' + secretOf(1) });
  const o3 = await call('POST', '/api/peer-link/codes', { name: 'Studio A' });
  ok([o1, o2, o3].every((x) => x.status === 403 && x.body && x.body.code === 'open_instance'), 'NO SIGN-IN HERE ⇒ open_instance, FIRST, at the pair, the ask and the mint', [o1, o2, o3]);
  auth = true;
  const c = await call('POST', '/api/peer-link/codes', { name: 'Studio A' });
  const p = await call('POST', '/api/peer-link/pair', { v: 1, nonce: nonceOf(c.body.code), proof: sha(secretOf(6)), name: 'Desk B' });
  ok(c.status === 200 && p.status === 200 && !!p.body.ok && /^pl-/.test(p.body.link) && p.body.name === 'Studio A' && Array.isArray(p.body.asks) && p.body.limits && p.body.limits.asksPerMinute === 120, 'the mint and the pair through the doors: the pair answers the link, the minted name, the asks and the limits', p.body);
  const u = await call('POST', '/api/peer-link/ask', { v: 1, ask: 'status', conversation: { key: 'conv-b-1' } }, { authorization: 'Bearer ' + secretOf(7) });
  ok(u.status === 401 && u.body && u.body.code === 'unauthorized' && Object.keys(u.body).length === 2, 'an unknown secret hears the ONE shape (401)', u);
  const s = await call('POST', '/api/peer-link/ask', { v: 1, ask: 'status', conversation: { key: 'conv-b-1' } }, { authorization: 'Bearer ' + secretOf(6) });
  ok(s.status === 200 && !!s.body.ok && !!s.body.limits, 'its own secret: the status ask answers', s.body);
  const h = await e.holderFor({ link: p.body.link, key: 'conv-b-1' });
  const end = await call('POST', `/api/peer-link/links/${p.body.link}/end`);
  ok(end.status === 200 && end.body.detached === 1 && detached.length === 1 && detached[0].browserKey === h.browserKey && detached[0].by === 'user', 'END LINK through the owner\'s door detaches the link\'s holders\' leases', { end: end.body, detached });
  const gone = await call('POST', '/api/peer-link/ask', { v: 1, ask: 'status', conversation: { key: 'conv-b-1' } }, { authorization: 'Bearer ' + secretOf(6) });
  ok(gone.status === 410 && gone.body.code === 'link_ended', 'the ended link\'s own secret hears link_ended by name', gone);
  srv.close();
}

console.log('⑧ the cap counts holders that LIVE (主开发 r7319 M3)');
{
  const leased = new Set();
  const { e } = await mk('idle', { hasLease: (bk) => leased.has(bk) });
  const m = await e.mint({ address: ADDR, name: 'Studio A' });
  const pr = await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(21)), name: 'Desk B' } });
  const ks = []; for (let i = 1; i <= 8; i++) ks.push((await e.holderFor({ link: pr.link, key: 'conv-i-' + i })).browserKey);
  leased.add(ks[0]);   // one of the eight still holds a lease
  clock += E.HOLDER_IDLE_MS + 1000;
  const later = []; for (let i = 9; i <= 15; i++) later.push((await e.holderFor({ link: pr.link, key: 'conv-i-' + i })).ok === true);
  ok(later.length === 7 && later.every(Boolean) && e.heldKey(ks[0]) && ks.slice(1).every((k) => !e.heldKey(k)), 'NINE AND MORE conversations spaced past the idle bound are admitted: an idle holder with no lease is dropped at the count, the one with a lease stands', { later });
  const full = await e.holderFor({ link: pr.link, key: 'conv-i-16' });
  ok(!full.ok && full.code === 'peer_lease_cap', `eight holders that live still fill the cap (${full.code})`);
  const SRC = fs.readFileSync(path.join(REPO, 'src/server/peer-link-engine.js'), 'utf8');
  const RED = anchored(SRC, '    for (const [bk] of idle) { untoldOf(bk, t); delete st.holders[bk]; }\n', '', 'the idle drop');   // row B-98ea unit 2c: the drop leaves an untold note's line first
  const { e: er } = await mk('idle-red', { mod: M.load('src/server/peer-link-engine.js', RED, 'never-freed') });
  const mr = await er.mint({ address: ADDR, name: 'Studio A' });
  const prr = await er.pair({ body: { v: 1, nonce: nonceOf(mr.code), proof: sha(secretOf(23)), name: 'Desk B' } });
  for (let i = 1; i <= 8; i++) await er.holderFor({ link: prr.link, key: 'conv-r-' + i });
  clock += E.HOLDER_IDLE_MS + 1000;
  const ninth = await er.holderFor({ link: prr.link, key: 'conv-r-9' });
  ok(!ninth.ok && ninth.code === 'peer_lease_cap', 'RED (the release\'s count: every record ever made): the ninth conversation is refused for ever, days later', ninth);
}

console.log('⑨ End link: ended in memory BEFORE anything is awaited — its leases detached and its rows dropped first, its write after (主开发 r7319 M4 / M2)');
{
  const R = require('../src/routes/peer-link.js');
  const express = require('express');
  const fact = () => { let r = null; const p = new Promise((x) => { r = x; }); return { p, r }; };
  const world = async (tag, Rmod = R) => {
    let hold = null; const entered = fact(), seen = [];
    const detached = [], wrote = [];
    const W = { produce: null, file: null, dirty(f, o) { W.file = f; W.produce = o.produce; }, async durable(f) { if (hold) { entered.r(); await hold.p; seen.push({ detached: detached.length, wrote: wrote.length }); } fs.writeFileSync(f, W.produce()); return true; } };
    const { e } = await mk(tag, { writer: W });
    const m = await e.mint({ address: ADDR, name: 'Studio A' });
    const pr = await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(22)), name: 'Desk B' } });
    const h = await e.holderFor({ link: pr.link, key: 'conv-e-1' });
    const keeper = { leasesFor: (bk) => (bk === h.browserKey ? [leaseOf('bp-0000b001', bk, pr.link)] : []), detach: (o) => detached.push(o), profile: () => null };
    const rows = [{ door: 'browser-profile', resource: 'bp-0000b001', to: [{ kind: 'peer', peer: pr.link, of: 'everyone' }, { kind: 'everyone' }], except: [] }, { door: 'browser-profile', resource: 'bp-0000b002', to: [{ kind: 'everyone' }], except: [] }].map((r) => GM.normRow(r).row);   // r7813 (2): as the store reads them
    const grants = { rowsOfDoor: (d) => (d === 'browser-profile' ? rows : []), setMany: (list, by) => { wrote.push({ list, by }); return setManyAnswer(); } };
    const app = express(); app.use(Rmod.create({ engine: e, door: { rate: () => null }, keeper, grants, authEnabled: () => true, address: () => ADDR, now }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const end = async () => { hold = fact(); const res = fetch(`http://127.0.0.1:${srv.address().port}/api/peer-link/links/${pr.link}/end`, { method: 'POST' }).then(async (r) => ({ status: r.status, body: await r.json() })); await entered.p; hold.r(); const out = await res; srv.close(); return out; };
    return { e, pr, h, detached, wrote, seen, end };
  };
  const w = await world('end-order');
  const res = await w.end();
  ok(w.seen.length === 1 && w.seen[0].detached === 1 && w.seen[0].wrote === 1, 'END LINK: its holder\'s lease is detached and its rows dropped BEFORE its own write lands (the link ended in memory first)', w.seen);
  ok(res.status === 200 && res.body.ok === true && res.body.detached === 1 && res.body.rows === 1 && !w.e.heldKey(w.h.browserKey) && !!(w.e.linkOf(secretOf(22)) || {}).ended, 'its answer counts the lease and the row; the link is a tombstone', res);
  ok(w.wrote.length === 1 && w.wrote[0].by === 'user' && w.wrote[0].list.length === 1 && w.wrote[0].list[0].resource === 'bp-0000b001' && JSON.stringify(w.wrote[0].list[0].to) === '[{"kind":"everyone"}]', 'THE ENDED LINK LEAVES EVERY ROW: ONE write through the grants store\'s writer, only the rows that named it, every other entry kept', w.wrote);
  const RSRC = fs.readFileSync(path.join(REPO, 'src/routes/peer-link.js'), 'utf8');
  const LATE = anchored(RSRC, "    const r = engine.end(String(req.params.id || ''));\n", "    const r0 = engine.end(String(req.params.id || '')); if (r0 && r0.landed) await r0.landed; const r = r0;\n", 'the release order');
  const wl = await world('end-late', M.load('src/routes/peer-link.js', LATE, 'end-late'));
  await wl.end();
  ok(wl.seen.length === 1 && wl.seen[0].detached === 0, 'RED (the release\'s order: the write awaited first): the lease is still attached while the write is pending — a command returning then crosses', wl.seen);
  const NOROWS = anchored(RSRC, '    const rows = dropLinkRows(String(req.params.id));\n', "    const rows = { ok: true, rows: 0 };\n", 'no row drop');
  const wn = await world('end-rows', M.load('src/routes/peer-link.js', NOROWS, 'end-rows'));
  await wn.end();
  ok(wn.wrote.length === 0, 'RED (the release: End link leaves the rows): the ended link stays in the profile\'s row — every later Save of it is refused');
  // a write that did not land is SAID (as the mint and the pair do)
  const appN = express(); appN.use(R.create({ engine: { held: () => null, end: endAnswer }, door: { rate: () => null }, keeper: { leasesFor: () => [] }, grants: null, authEnabled: () => true, now }).router);
  const sN = http.createServer(appN); await new Promise((r) => sN.listen(0, '127.0.0.1', r));
  const nw = await fetch(`http://127.0.0.1:${sN.address().port}/api/peer-link/links/pl-00000001/end`, { method: 'POST' }).then(async (r) => ({ status: r.status, body: await r.json() }));
  sN.close();
  ok(nw.status === 503 && nw.body.code === 'not_written' && nw.body.ok === false, `End link whose write did not land answers not_written by name (${nw.body.code})`, nw);
  const r1 = w.e.end('pl-0000dead');
  ok(typeof r1.then !== 'function' && r1.code === 'not-found', 'End link is SYNCHRONOUS up to its write (its answer is no promise)');
  // 主开发 r7386 (2): OVER THE REAL GRANTS STORE (its plan, its one writer): End drops EVERY linked entry whose link no longer stands
  // (one left by an earlier drop that did not land), so the row can be saved again and a person's «use in this conversation» lands
  const GS = require('../src/server/grants-store.js');
  const realWorld = async (tag, Rmod = R) => {
    const { e } = await mk(tag);
    const G = GS.create({ dataDir: dirOf(tag + '-grants') }); G.setStandingLinks(() => e.standingIds());
    const linkOf = async (n) => { const m = await e.mint({ address: ADDR, name: 'Studio A' }); return (await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(n)), name: 'Desk B' } })).link; };
    const L = await linkOf(40 + tag.length), X = await linkOf(60 + tag.length);
    const seeded = G.set('browser-profile', 'bp-0000b101', { to: [{ kind: 'everyone' }, { kind: 'peer', peer: L, of: 'everyone' }, { kind: 'peer', peer: X, of: 'everyone' }], except: [] }, 'user');
    e.end(X);   // an earlier End whose row drop did not land: X's entry stays in the row, its link no longer stands
    const app = express(); app.use(Rmod.create({ engine: e, door: { rate: () => null }, keeper: { leasesFor: () => [] }, grants: G, authEnabled: () => true, address: () => ADDR, now }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/peer-link/links/${L}/end`, { method: 'POST' }).then(async (x) => ({ status: x.status, body: await x.json() }));
    srv.close();
    const row = (G.rowsFor('browser-profile', 'bp-0000b101')[0]) || { to: [], except: [] };
    const again = G.set('browser-profile', 'bp-0000b101', { to: row.to, except: row.except }, 'user');
    const press = G.set('browser-profile', 'bp-0000b101', { to: [...row.to, { kind: 'conversation', key: 'conv-here-1' }], except: row.except }, 'user');
    return { seeded, res, row, again, press };
  };
  const rw = await realWorld('real');
  ok(rw.seeded.ok === true && rw.res.status === 200 && rw.res.body.rows === 1 && rw.row.to.length === 1 && rw.row.to[0].kind === 'everyone', 'END LINK over the real grants store: the ended link AND an earlier dead entry leave the row in ONE write', rw);
  ok(rw.again.ok === true && rw.press.ok === true, 'then the row is SAVED again, and a person\'s «use in this conversation» lands on it (both through the store\'s own plan)', { again: rw.again, press: rw.press });
  const ONLY = anchored(RSRC, "    const isIt = (x) => !!x && x.kind === 'peer' && (standing ? !standing.has(x.peer) : x.peer === linkId);\n", "    const isIt = (x) => !!x && x.kind === 'peer' && x.peer === linkId;\n", 'the ended link only');   // stale-pins: kept (the release's text planted back as the RED)
  const rr = await realWorld('red', M.load('src/routes/peer-link.js', ONLY, 'only-the-ended'));
  ok(rr.res.status === 503 && rr.res.body.code === 'not_written' && rr.press.ok === false, 'RED (the ended link alone dropped): the earlier dead entry makes the whole drop refused — End says not_written, and the person\'s press stays refused', { res: rr.res, press: rr.press });
  // row B-98ea unit 3's follow R6 (主开发 r11206): END LINK drops the link's LEFT-OUT conversations too, each named — an exception of a
  // link that no longer stands would refuse the whole drop (the writer refuses it), and every later Save of the row with it
  const leftOutWorld = async (tag, Rmod = R) => {
    const { e } = await mk(tag);
    const G = GS.create({ dataDir: dirOf(tag + '-grants') }); G.setStandingLinks(() => e.standingIds());
    const m = await e.mint({ address: ADDR, name: 'Studio A' }); const L = (await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(70 + tag.length)), name: 'Desk B' } })).link;
    const seeded = G.set('browser-profile', 'bp-0000b301', { to: [{ kind: 'everyone' }, { kind: 'peer', peer: L, of: 'everyone' }], except: [{ kind: 'peer', peer: L, of: 'conversation', key: 'conv-out-1', name: 'Bee' }] }, 'user');
    const app = express(); app.use(Rmod.create({ engine: e, door: { rate: () => null }, keeper: { leasesFor: () => [] }, grants: G, authEnabled: () => true, address: () => ADDR, now }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/peer-link/links/${L}/end`, { method: 'POST' }).then(async (x) => ({ status: x.status, body: await x.json() }));
    srv.close();
    const row = (G.rowsFor('browser-profile', 'bp-0000b301')[0]) || { to: [], except: [] };
    const press = G.set('browser-profile', 'bp-0000b301', { to: [...row.to, { kind: 'conversation', key: 'conv-here-2' }], except: row.except }, 'user');
    return { seeded, res, row, press };
  };
  const lo = await leftOutWorld('leftout');
  ok(lo.seeded.ok === true && lo.res.status === 200 && lo.res.body.rows === 1 && lo.row.except.length === 0 && lo.row.to.length === 1 && lo.press.ok === true,
    'R6: END LINK drops the link\'s left-out conversation with its «All» (the drop names it) — the row is saved again and a person\'s press lands', { res: lo.res, row: lo.row, press: lo.press });
  const LEFT = anchored(RSRC, "except: ex.filter((x) => !isIt(x)), ...(gone.length ? { removeExcept: gone } : {}),", "except: ex,", 'left-outs-kept');
  const lr = await leftOutWorld('leftred', M.load('src/routes/peer-link.js', LEFT, 'left-outs-kept'));
  ok(lr.res.status === 503 && lr.res.body.code === 'not_written' && lr.press.ok === false, 'RED (a copy whose End keeps the left-out ones): End answers not_written and every later Save of the row is refused — the leg above would be red', { res: lr.res, press: lr.press });
  // 主开发 r7413: the standing list cannot be had (its reader throws) ⇒ ONLY the ended link's own entry leaves; a standing link's stays
  const noList = async (tag, Rmod = R) => {
    const { e } = await mk(tag);
    const G = GS.create({ dataDir: dirOf(tag + '-grants') }); G.setStandingLinks(() => e.standingIds());
    const linkOf = async (n) => { const m = await e.mint({ address: ADDR, name: 'Studio A' }); return (await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(n)), name: 'Desk B' } })).link; };
    const L = await linkOf(80 + tag.length), S = await linkOf(90 + tag.length);
    G.set('browser-profile', 'bp-0000b201', { to: [{ kind: 'everyone' }, { kind: 'peer', peer: L, of: 'everyone' }, { kind: 'peer', peer: S, of: 'everyone' }], except: [] }, 'user');
    const blind = { ...e, standingIds: () => { throw new Error('the list could not be read'); } };
    const app = express(); app.use(Rmod.create({ engine: blind, door: { rate: () => null }, keeper: { leasesFor: () => [] }, grants: G, authEnabled: () => true, address: () => ADDR, now }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/peer-link/links/${L}/end`, { method: 'POST' }).then(async (x) => ({ status: x.status, body: await x.json() }));
    srv.close();
    const peers = ((G.rowsFor('browser-profile', 'bp-0000b201')[0] || {}).to || []).filter((x) => x.kind === 'peer').map((x) => x.peer);
    return { res, peers, L, S };
  };
  const nl = await noList('nolist');
  ok(nl.res.status === 200 && nl.peers.length === 1 && nl.peers[0] === nl.S, 'THE STANDING LIST UNREAD: End drops ONLY the ended link\'s own entry — a standing link\'s grant stays', nl);
  const EMPTY = anchored(RSRC, "    try { const l = typeof engine.standingIds === 'function' ? engine.standingIds() : null; standing = Array.isArray(l) || l instanceof Set ? new Set(l) : null; } catch { standing = null; }\n", "    try { const l = typeof engine.standingIds === 'function' ? engine.standingIds() : null; standing = new Set(Array.isArray(l) ? l : []); } catch { standing = new Set(); }\n", 'an unread list read as empty');
  const nr = await noList('nolist-red', M.load('src/routes/peer-link.js', EMPTY, 'unread-empty'));
  ok(nr.peers.length === 0, 'RED (an unread list taken for EMPTY): every link\'s entry leaves the row — a standing link\'s grant goes in silence', nr);
  // a store that cannot be read: End says so (never ok with nothing shown)
  const ud = dirOf('unreadable-grants'); fs.writeFileSync(path.join(ud, 'grants.json'), '{ not json');
  const { e: eu } = await mk('unreadable-end');
  const mu = await eu.mint({ address: ADDR, name: 'Studio A' }); const pu = await eu.pair({ body: { v: 1, nonce: nonceOf(mu.code), proof: sha(secretOf(70)), name: 'Desk B' } });
  const appU = express(); appU.use(R.create({ engine: eu, door: { rate: () => null }, keeper: { leasesFor: () => [] }, grants: GS.create({ dataDir: ud }), authEnabled: () => true, now }).router);
  const sU = http.createServer(appU); await new Promise((r) => sU.listen(0, '127.0.0.1', r));
  const ur = await fetch(`http://127.0.0.1:${sU.address().port}/api/peer-link/links/${pu.link}/end`, { method: 'POST' }).then(async (x) => ({ status: x.status, body: await x.json() }));
  sU.close();
  ok(ur.status === 503 && ur.body.code === 'not_written' && /could not be removed/.test(ur.body.error) && !!(eu.linkOf(secretOf(70)) || {}).ended, 'a grants store that cannot be read: the link IS ended, and End says its rows could not be cleared (not_written, named) — never ok with nothing shown', ur);
}

console.log('⑩ a stranger\'s body is bounded BEFORE any parse, the gate asked first; a held store answers as an unknown credential (主开发 r7319 M7)');
{
  const R = require('../src/routes/peer-link.js');
  const express = require('express');
  const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const m0 = /OWN_BODY_RE = \/(.+?)\/;/.exec(SRV), OWN = m0 ? new RegExp(m0[1]) : null;
  const RELEASE_OWN = /^\/(?:proxy\/|hook\/|api\/channels\/webhook\/[^/]+\/pair$|api\/feedback\/forward$)/;
  ok(!!OWN && OWN.test('/api/peer-link/pair') && OWN.test('/api/peer-link/ask') && !OWN.test('/api/peer-link/codes') && !OWN.test('/api/peer-link/links'), 'server.js reads the two doors\' bodies NOT AT ALL (OWN_BODY_RE): each door parses its own, under its own bound');
  const served = async (own, e) => {
    const app = express(); const J = express.json({ limit: '50mb' });
    app.use((req, res, next) => (own.test(req.path) ? next() : J(req, res, next)));   // the hub's global parser, as server.js mounts it
    app.use(R.create({ engine: e, door: { rate: () => null, profiles: neverReached('door.profiles') }, keeper: { leasesFor: () => [] }, authEnabled: () => true, address: () => ADDR, now }).router);
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const raw = (u, body, headers = {}) => fetch(`http://127.0.0.1:${srv.address().port}${u}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body }).then(async (r) => { let j = null; try { j = await r.json(); } catch { } return { status: r.status, body: j }; });
    return { raw, close: () => srv.close() };
  };
  const { e } = await mk('bound');
  const big = JSON.stringify({ v: 1, ask: 'status', pad: 'x'.repeat(70 * 1024) });
  const a = await served(OWN, e);
  const over = await a.raw('/api/peer-link/ask', big, { authorization: 'Bearer ' + secretOf(30) });
  const bad = await a.raw('/api/peer-link/pair', '{ not json');
  ok(over.status === 413 && over.body && over.body.code === 'body_too_large' && bad.status === 400 && bad.body && bad.body.code === 'bad_body', `a body over the door's own bound is refused BY THAT BOUND (${over.status}), one that does not parse by name (${bad.status}) — never the hub's 50 MB parse`, { over, bad });
  let last = null; for (let i = 0; i < 40 && !(last && last.status === 429); i++) last = await a.raw('/api/peer-link/pair', '{ not json');
  const after = await a.raw('/api/peer-link/ask', '{ not json either', { authorization: 'Bearer ' + secretOf(30) });
  ok(!!last && last.status === 429 && after.status === 429 && after.body && after.body.code === 'rate_limited', 'every refused body is CHARGED at the stranger gate, and a blocked address is answered BEFORE its body is read (429, not «bad_body»)', { last, after });
  a.close();
  const r = await served(RELEASE_OWN, e);
  const relOver = await r.raw('/api/peer-link/ask', big, { authorization: 'Bearer ' + secretOf(31) });
  r.close();
  ok(relOver.status !== 413, `RED (the release's list: the doors not in it): the hub's own 50 MB parser reads the stranger's body first and the door's bound never applies (${relOver.status})`, relOver);
  // the store not read (or held): the SAME answer as an unknown credential
  const d3 = dirOf('held-doors'); fs.writeFileSync(path.join(d3, 'peer-links.json'), '{ not json');
  const { e: eh } = await mk('held-doors', { dir: d3 });
  const hsv = await served(OWN, eh);
  const hk = await hsv.raw('/api/peer-link/ask', JSON.stringify({ v: 1, ask: 'status' }), { authorization: 'Bearer ' + secretOf(32) });
  const hp = await hsv.raw('/api/peer-link/pair', JSON.stringify({ v: 1, nonce: 'n'.repeat(32), proof: sha('p'), name: 'Desk B' }));
  hsv.close();
  ok(!!eh.held() && hk.status === 401 && JSON.stringify(hk.body) === JSON.stringify({ error: 'unauthorized', code: 'unauthorized' }) && hp.status === 403 && hp.body && hp.body.code === 'code_unknown', 'A HELD STORE answers a stranger exactly as an unknown credential (no word about the store before one is proven)', { hk, hp });
}

console.log('⑪ the mint\'s name is the one the owner typed and sees (主开发 r7319 M5)');
{
  const WD = fs.readFileSync(path.join(REPO, 'src/lib/browser-who-dialog.js'), 'utf8');
  const typed = (t) => !/\blocation\.(?:host|hostname|href|origin)\b/.test(t) && t.includes('const name = nameBox.value.trim();') && t.includes('JSON.stringify({ name })');
  ok(typed(WD), 'the who-dialog sends the name typed in its own box — never the page\'s address, never the machine\'s name');
  ok(!typed(WD.replace('JSON.stringify({ name })', "JSON.stringify({ name: String(location.host || 'VibeSpace') })")), 'RED (the release\'s mint: the page\'s own address): named');   // stale-pins: kept (the release's text planted back as the RED)
  const m = await (await mk('noname')).e.mint({ address: ADDR, name: '' });
  ok(!m.ok && m.code === 'bad_name', `a mint with no typed name makes no code (${m.code})`);
}
console.log('⑫ row B-98ea unit 2c (r8718 line 3): THE OWNER\'s DRIVING IS USE — holderUsed moves the holder\'s last use; the idle bound runs from it');
{
  const { e, W } = await mk('use');
  const m = await e.mint({ address: ADDR, name: 'Studio A' });
  const p = await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(12)), name: 'Desk B' }, from: '192.0.2.12' });
  const h = await e.holderFor({ link: p.link, key: 'conv-u-1', name: 'Planner' });
  const facts = { link: p.link, key: 'conv-u-1' };
  ok(p.ok && h.ok, 'the premise: a pairing and its holder', { p, h });
  clock += E.HOLDER_IDLE_MS - 60000;            // the owner drives near the end of the bound
  const w0 = W.writes;
  const noted = e.holderUsed(h.browserKey), unknown = e.holderUsed('bk-ffffffff');
  await W.durable(W.file);
  const at = clock;
  clock += E.HOLDER_IDLE_MS - 1000;             // past the bound counted from the ask, inside it counted from the owner's use
  const liveAfter = e.live(h.browserKey, facts);
  const row = (e.list().find((l) => l.id === p.link) || { holders: [] }).holders.find((x) => x.browserKey === h.browserKey) || {};
  clock += 2000;                                 // and past the bound counted from the owner's use
  const goneAfter = e.live(h.browserKey, facts);
  ok(noted === true && unknown === false && W.writes > w0 && liveAfter === true && goneAfter === false && row.lastUsedAt === at,
    'holderUsed moves the holder\'s last use (and its link\'s), written; an unknown key notes nothing; the holder lives 30 min from the owner\'s LAST use, then not', { noted, unknown, writes: W.writes - w0, liveAfter, goneAfter, row });
  const { e: e2 } = await mk('use-red');
  const m2 = await e2.mint({ address: ADDR, name: 'Studio A' });
  const p2 = await e2.pair({ body: { v: 1, nonce: nonceOf(m2.code), proof: sha(secretOf(13)), name: 'Desk B' }, from: '192.0.2.13' });
  const h2 = await e2.holderFor({ link: p2.link, key: 'conv-u-2', name: 'Planner' });
  clock += E.HOLDER_IDLE_MS - 60000;
  clock += E.HOLDER_IDLE_MS - 1000;              // no use noted: the bound counted from the ask
  ok(e2.live(h2.browserKey, { link: p2.link, key: 'conv-u-2' }) === false, 'RED as it must be (no use noted while the owner drove): the holder is past its bound — ⑫ reads the use', { h2 });
}

console.log('⑬ row B-98ea unit 2c (r8718 line 4): THE HAND-BACK\'s NOTE on the holder record — kept on disk until it is read (主开发 r20201), an untold one said on its link');
{
  const d = dirOf('note');
  const { e } = await mk('note', { dir: d });
  const m = await e.mint({ address: ADDR, name: 'Studio A' });
  const p = await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(14)), name: 'Desk B' }, from: '192.0.2.14' });
  const h = await e.holderFor({ link: p.link, key: 'conv-n-1', name: 'Planner' }), h2 = await e.holderFor({ link: p.link, key: 'conv-n-2', name: 'Researcher' });
  const long = 'x'.repeat(900) + '\u0007';
  const kept = e.noteHandback(h.browserKey, { at: clock - 1000, heldMs: 240000, text: 'pick the blue one' }), none = e.noteHandback('bk-ffffffff', { text: 'nobody' });
  e.noteHandback(h2.browserKey, { at: clock, heldMs: 1000, text: long });
  const waits = (e.list().find((l) => l.id === p.link) || { holders: [] }).holders.filter((x) => x.noteWaits).length;
  const e2 = E.create({ dataDir: d, now, log: quiet, writer: writerOf() }); await e2.ready();   // read back from the disk
  const told = e2.noteSaid(h.browserKey), again = e2.noteSaid(h.browserKey), bounded = e2.noteSaid(h2.browserKey), other = e2.noteRead(h.browserKey, ['5eed00000000c001', bounded.id]), read = e2.noteRead(h.browserKey, [told.id]), gone = [e2.noteSaid(h.browserKey), e2.noteRead(h.browserKey, [told.id])];
  ok(kept === true && none === false && waits === 2 && told && told.text === 'pick the blue one' && told.at === clock - 1000 && told.heldMs === 240000 && /^[0-9a-f]{16}$/.test(told.id) && JSON.stringify(again) === JSON.stringify(told) && other === false && read === true && gone[0] === null && gone[1] === false && bounded && bounded.id !== told.id && bounded.text.length === 500 && !/\u0007/.test(bounded.text),
    'the hand-back\'s note is kept on its holder\'s record ON DISK (read back by a new engine), handed by one name until that name is said to be read, then gone; its text bounded (500) and cleaned; an unknown holder keeps nothing', { told, again, other, read, gone, waits });
  const e2b = E.create({ dataDir: d, now, log: quiet, writer: writerOf() }); await e2b.ready(); const after = [e2b.noteSaid(h.browserKey), e2b.noteSaid(h2.browserKey)]; ok(after[0] === null && after[1] && after[1].id === bounded.id, 'behind one more start: the one that was read is gone, the other waits under the same name', after);
  e2b.noteHandback(h2.browserKey, { at: clock + 5, heldMs: 1000, text: 'and the red one' }); const two = e2b.noteSaid(h2.browserKey), e2c = E.create({ dataDir: d, now, log: quiet, writer: writerOf() }); await e2c.ready(); const again2 = e2c.noteSaid(h2.browserKey), part = e2c.noteRead(h2.browserKey, [two.id]), rest = e2c.noteSaid(h2.browserKey); ok(two.earlier.length === 1 && two.earlier[0].id === bounded.id && two.text === 'and the red one' && JSON.stringify(again2) === JSON.stringify(two) && part === true && rest.id === bounded.id && !rest.earlier, 'two that wait: kept in their order on disk, each by its own name; the one that was read goes, the other waits on', { two, rest });
  // a holder that ends with its note untold (dropped at the count, idle and with no lease) leaves ONE line on its link
  const d3 = dirOf('note-untold');
  const { e: e3 } = await mk('note-untold', { dir: d3, hasLease: () => false });
  const m3 = await e3.mint({ address: ADDR, name: 'Studio A' });
  const p3 = await e3.pair({ body: { v: 1, nonce: nonceOf(m3.code), proof: sha(secretOf(15)), name: 'Desk B' }, from: '192.0.2.15' });
  const k3 = await e3.holderFor({ link: p3.link, key: 'conv-n-3', name: 'Planner' });
  e3.noteHandback(k3.browserKey, { at: clock, heldMs: 60000, text: null });
  clock += E.HOLDER_IDLE_MS + 1000;
  await e3.holderFor({ link: p3.link, key: 'conv-n-4', name: 'Another' });   // the count drops the idle holder with no lease
  const row = e3.list().find((l) => l.id === p3.link) || {};
  // r9069 (3): the lease dropped with a note waiting — the «never told» line NOW, the note off the record; (2): an answer whose arrival is
  // not known — its own line («may not have been told»)
  const k5 = await e3.holderFor({ link: p3.link, key: 'conv-n-5', name: 'Writer' });
  e3.noteHandback(k5.browserKey, { at: clock, heldMs: 1000, text: 'x' });
  const dropped = e3.dropNote(k5.browserKey), again5 = e3.dropNote(k5.browserKey), told5 = e3.noteSaid(k5.browserKey);
  e3.noteHandback(k5.browserKey, { at: clock, heldMs: 1000, text: 'y' }); const unk = e3.noteNotKnown(k5.browserKey, e3.noteSaid(k5.browserKey).id);
  const lines = (e3.list().find((l) => l.id === p3.link) || {}).untold || [];
  ok(dropped === true && again5 === false && told5 === null && unk === true && lines.some((u) => u.name === 'Writer' && !u.unknown) && lines.some((u) => u.name === 'Writer' && u.unknown === true && u.why === 'older'),
    'r9069: a lease dropped with a note waiting writes its «never told» line at once (the note off the record, said once); an older side that never says what it read writes its own line', lines);
  ok(!e3.holderOf(k3.browserKey) && Array.isArray(row.untold) && row.untold.length === 1 && row.untold[0].name === 'Planner' && row.untold[0].endedAt === clock,
    'a holder that ends with its note untold leaves one line on its link (whose, when) — the owner\'s row says the hand-back was never told', row.untold);
  const ESRC = fs.readFileSync(path.join(REPO, 'src/server/peer-link-engine.js'), 'utf8');
  const EN = M.load('src/server/peer-link-engine.js', anchored(ESRC, "    if (h.note && typeof h.note === 'object') out.holders[bk].note = noteOf(h.note);   // row B-98ea unit 2c: the hand-back's note, untold yet\n", '', 'the note not read back'), 'u2c-note-unread');
  e.noteHandback(h.browserKey, { at: clock, heldMs: 1000, text: 'again' }); await new Promise((r) => setImmediate(r));
  const e5 = EN.create({ dataDir: d, now, log: quiet, writer: writerOf() }); await e5.ready();
  ok(e5.noteSaid(h.browserKey) === null, 'RED (the reader that drops the note): a restart loses the hand-back\'s note — ⑬ reads it');
}

console.log('⑭ row B-98ea unit 3 (主开发 r11078 / r11081): THE ASKED LIST — names come only with asks; never awaited; one landing a link a minute');
{
  const timers = [];
  const counting = () => { const W = writerOf(); W.dirties = 0; const d0 = W.dirty; W.dirty = (f, o) => { W.dirties++; d0(f, o); }; return W; };
  const mkA = async (tag, o = {}) => { const W = o.writer || counting(); const e = (o.mod || E).create({ dataDir: o.dir || dirOf(tag), now, log: quiet, writer: W, setTimer: (fn, ms) => { timers.push({ fn, ms }); return {}; } }); await e.ready(); return { e, W }; };
  const pairIn = async (e, n) => { const m = await e.mint({ address: ADDR, name: 'Studio A' }); const p = await e.pair({ body: { v: 1, nonce: nonceOf(m.code), proof: sha(secretOf(n)), name: 'Branch' }, from: '203.0.113.9' }); return p.link; };
  const { e, W } = await mkA('asked');
  const L = await pairIn(e, 41), L2 = await pairIn(e, 42);
  const base = W.dirties;
  ok(e.noteAsk({ link: L, key: 'conv-a-1', name: 'Report <b>run</b>\u0007 two', admitted: false }) === true, 'an ask is noted (refused) — the call returns at once, a boolean, never a promise');
  const row = () => e.list().find((l) => l.id === L);
  const a1 = row().asked;
  ok(a1.length === 1 && a1[0].key === 'conv-a-1' && a1[0].name === 'Report <b>run</b> two' && a1[0].verdict === 'refused' && a1[0].first === clock && a1[0].last === clock,
    'R2: the asker\'s name as THAT instance gave it — a control character cleaned, markup kept as TEXT (escaped where drawn, never matched)', a1);
  e.noteAsk({ link: L, key: 'conv-a-1', name: '', admitted: true });
  ok(row().asked[0].verdict === 'admitted' && row().asked[0].name === 'Report <b>run</b> two', 'the same key asking again: its last verdict, its name kept when none is stated');
  ok(e.noteAsk({ link: 'pl-00000000', key: 'conv-a-1' }) === false && e.noteAsk({ link: L, key: '-bad key' }) === false, 'an ask of no link, or with a key of another shape, is not noted');
  ok(W.dirties - base === 1 && timers.length === 1 && timers[0].ms === E.ASKED_LAND_MS, 'R1: the first ask of a link LANDS at once (one write); its second within the minute writes nothing — ONE landing waits for the minute\'s end', { dirties: W.dirties - base, timers: timers.map((x) => x.ms) });
  for (let i = 0; i < 60; i++) e.noteAsk({ link: L, key: `conv-new-${i}`, name: `n${i}`, admitted: i % 2 === 0 });
  ok(W.dirties - base === 1 && timers.length === 1 && timers[0].ms === E.ASKED_LAND_MS, `R1: a sender bringing a NEW id at every ask (60 within the minute) drives no write — ONE landing waits for the minute's end (${E.ASKED_LAND_MS} ms)`, { dirties: W.dirties - base, timers: timers.map((x) => x.ms) });
  ok(row().asked.length === E.ASKED_MAX && row().asked[0].key === 'conv-new-59' && !row().asked.some((x) => x.key === 'conv-a-1'), `the list keeps the newest ${E.ASKED_MAX}, newest first (memory holds them; what lands is the state at the landing)`);
  timers[0].fn();
  const disk = JSON.parse(fs.readFileSync(path.join(dirOf('asked'), E.FILE), 'utf8'));
  ok(W.dirties - base === 2 && disk.asked[L].length === E.ASKED_MAX && disk.asked[L][0].key === 'conv-new-59', 'R1: the waiting landing writes the state AT its landing (the newest 32)', { dirties: W.dirties - base });
  e.noteAsk({ link: L2, key: 'conv-b-1' });
  ok(W.dirties - base === 3, 'R1: the bound is a LINK\'s — another link\'s first ask lands at once');
  // the dead row (R3): «from» marks THIS link's entry of that key; nothing is carried to the new key
  e.noteAsk({ link: L, key: 'conv-new-58', name: 'Old', admitted: true });
  e.noteAsk({ link: L2, key: 'conv-b-1' });
  e.noteAsk({ link: L, key: 'conv-copy-1', name: 'Old', admitted: false, from: 'conv-new-58' });
  const dead = row().asked.find((x) => x.key === 'conv-new-58'), fresh = row().asked.find((x) => x.key === 'conv-copy-1');
  ok(dead && dead.dead && dead.dead.now === 'conv-copy-1' && fresh && !fresh.dead && fresh.verdict === 'refused', 'R3: an ask whose «from» is a listed key marks that entry DEAD with the key it asks under now — the new key is its own asker, refused (nothing carried)', { dead, fresh });
  e.noteAsk({ link: L, key: 'conv-x', from: 'conv-b-1' });
  ok(!e.list().find((l) => l.id === L2).asked[0].dead, 'R3: «from» never marks ANOTHER link\'s entry');
  e.noteAsk({ link: L, key: 'conv-new-58', admitted: true });
  ok(!row().asked.find((x) => x.key === 'conv-new-58').dead, 'a dead-marked key that asks again is no longer dead (its own ask clears the mark)');
  // unit 3 (主开发 r11207 / r11280): «from» is the LIST of the ids the conversation was copied from, as ‹B› reports it — each listed entry
  // of this link marked dead (what the owner reads; no verdict reads it)
  e.noteAsk({ link: L, key: 'conv-chain-1', admitted: true }); e.noteAsk({ link: L, key: 'conv-chain-2', admitted: true });
  e.noteAsk({ link: L, key: 'conv-chain-3', admitted: false, from: ['conv-chain-2', 'conv-chain-1', 'conv-chain-3', 'webui:r-1', 'conv-never-asked'] });
  const c3 = row().asked.find((x) => x.key === 'conv-chain-3') || {};
  const c1 = row().asked.find((x) => x.key === 'conv-chain-1') || {}, c2 = row().asked.find((x) => x.key === 'conv-chain-2') || {};
  ok(c1.dead && c1.dead.now === 'conv-chain-3' && c2.dead && c2.dead.now === 'conv-chain-3' && !c3.dead && JSON.stringify(c3.from) === '["conv-chain-2","conv-chain-1","conv-never-asked"]' && !row().asked.some((x) => x.key === 'conv-never-asked'),
    'unit 3: an ask whose «from» lists two earlier ids marks BOTH entries dead; its own key and a «webui:» one are dropped from the list kept; an id that never asked makes no row', { c1, c2, c3 });
  e.noteAsk({ link: L, key: 'conv-chain-4', from: Array.from({ length: 12 }, (_, i) => `conv-far-${i}`) });
  ok((row().asked.find((x) => x.key === 'conv-chain-4') || {}).from.length === PL.FROM_MAX, `the list kept is bounded (${PL.FROM_MAX}, the stated form's own bound — src/peer-link.js)`);
  // read back after a restart; End link drops the list
  timers.splice(0).forEach((x) => x.fn());
  const e2 = E.create({ dataDir: dirOf('asked'), now, log: quiet, writer: writerOf() }); await e2.ready();
  const back = e2.list().find((l) => l.id === L).asked;
  ok(back.length === E.ASKED_MAX && back[0].key === row().asked[0].key, 'the list reads back after a restart (the record\'s own reader bounds it)');
  e.end(L);
  ok(!e._state().asked[L] && !!e._state().asked[L2], 'End link drops that link\'s asked list (and only that one)');
  // R1: A HELD WRITER — its landing never comes; the ask is noted in its ordinary time
  let settled = 0;
  const held = { dirties: 0, durables: 0, dirty() { this.dirties++; }, durable() { this.durables++; return new Promise(() => { }).finally(() => { settled++; }); } };
  const { e: eh } = await mkA('asked-held', { writer: held });
  eh._state().links['pl-0abc0abc'] = { id: 'pl-0abc0abc', name: 'H', proof: 'a'.repeat(64), from: null, at: clock, lastUsedAt: 0 };
  const r = eh.noteAsk({ link: 'pl-0abc0abc', key: 'conv-h-1', admitted: true });
  ok(r === true && held.durables === 1 && settled === 0 && eh.list().find((l) => l.id === 'pl-0abc0abc').asked.length === 1,
    'R1: a HELD writer (its landing asked, never settled) — the ask is noted and answered (a boolean, never a promise) while that landing is still pending: it never waits on the disk', { r, durables: held.durables, settled });
  const throwing = { dirty() { throw new Error('disk gone'); }, durable: () => Promise.resolve(false) };
  const { e: et } = await mkA('asked-throw', { writer: throwing });
  et._state().links['pl-0abc0abc'] = { id: 'pl-0abc0abc', name: 'H', proof: 'b'.repeat(64), from: null, at: clock, lastUsedAt: 0 };
  ok(et.noteAsk({ link: 'pl-0abc0abc', key: 'conv-h-1', admitted: true }) === true, 'R1: a writer that throws — the ask is still noted in memory (and changes no verdict: the door\'s own guard)');
  // RED: the throttle cut — a new id at every ask drives a write each
  const esrc = fs.readFileSync(path.join(REPO, 'src/server/peer-link-engine.js'), 'utf8');
  const EN2 = M.load('src/server/peer-link-engine.js', anchored(esrc, '    if (!(wait > 0)) { land(); return; }\n', '    land(); return;\n', 'asked-throttle-cut'), 'asked-throttle-cut');
  const { e: er, W: Wr } = await mkA('asked-red', { mod: EN2 });
  const Lr = await pairIn(er, 43); const b0 = Wr.dirties;
  for (let i = 0; i < 20; i++) er.noteAsk({ link: Lr, key: `conv-r-${i}` });
  ok(Wr.dirties - b0 === 20, 'RED: the landing bound cut — twenty new ids in a minute make twenty writes (the R1 leg above would be red)', { dirties: Wr.dirties - b0 });
}

console.log('the stand-ins answer in the real shape, both ways (主开发 r7813 (2), r7853 (4))');
{
  const TW = [
    { what: 'keeper.leasesFor (the lease the attach made)', file: 'src/browser-profiles.js', at: 'function decideAttach({ profile, leases,', answer: leaseOf('bp-0000b001', 'bk-5eed0001', 'pl-0a1b2c3d'), required: ['profileId', 'browserKey', 'sessionId', 'targetId', 'since', 'input', 'viewers', 'carrierLostAt', 'peer'] },
    { what: 'grants.setMany', file: 'src/server/grants-store.js', at: "  function many(list, by, { carried = false, goesOnAs = null, say = {} } = {}) {", answer: setManyAnswer(), required: ['ok', 'changed'] },
    { what: 'engine.end', file: 'src/server/peer-link-engine.js', at: '  function end(id) {', answer: endAnswer(), required: ['ok', 'holders', 'name', 'landed'] },
  ];
  const p = standInTwins(REPO, TW);
  ok(p.length === 0, `THE STAND-INS' TWINS, BOTH WAYS: ${TW.length} answers typed by hand (${TW.map((x) => x.what).join(' · ')}); the store's rows made by the grant model's reader (normRow); 2 more no leg reaches answer nothing`, p);
}
report();
