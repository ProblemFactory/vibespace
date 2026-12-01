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
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const E = require('../src/server/peer-link-engine.js');
const PL = require('../src/peer-link.js');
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
const mk = async (tag, o = {}) => { const W = o.writer || writerOf(); const e = (o.mod || E).create({ dataDir: o.dir || dirOf(tag), now, log: quiet, writer: W, keyTaken: o.keyTaken || (() => false) }); await e.ready(); return { e, W }; };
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
  const keeper = { leasesFor: (bk) => [{ profileId: 'bp-0000b001', browserKey: bk }], detach: (o) => detached.push(o) };
  const door = { rate: () => null, profiles: () => ({ ok: true, v: 1, profiles: [] }), run: async () => ({ ok: true, v: 1, out: '' }) };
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
report();
