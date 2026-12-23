#!/usr/bin/env node
// ROW B-54e3 (主开发 r15625 (a)): A BROWSER's LARGE REPLY IS READ BY ITS ENVELOPE ALONE (src/cdp-large-reply.js) and its text goes on as it
// came. No browser and no vendor call: a stand-in browser and the REAL mediator in this process, two forms of it beside each other — the
// tree's, and one whose bound is infinite, which reads every reply whole as before. Its bound is a seam: 200 bytes here, so a small reply is a
// large one, but in the legs that need the real 64 KiB.
//   ① THE ENVELOPE, pure: the browser's form, each refusal by its name, and 400 made bodies against JSON.parse
//   ② THE CLOSED TABLE over EVERY method of the census, on the real proxy: the client gets what it got before; the body is read for the
//      table's methods alone, with no sign-in fence, with one that holds nothing, and on a tab with a login filled. RED: a reader of a
//      page's tree the table does not name, and the leg names it. IT CANNOT SEE a reader inside a branch it does not walk: each method is
//      called once, with one set of params, and answered with one made body, by a success; such a reader costs time and is never wrong
//   ③ EACH ROW: the listings and attaches, a posted form under a credential fence, a fenced tab's address, title and frames. RED: a body
//      that never opens lets another tab, the credential and the title through. A third method the fence's rewriting may gain is rewritten
//      with no row, large or small; RED: the rewriting asked for the table's rows alone, and it goes through
//   ④ THE VAULT: a reply past 64 KiB of a profile with a value, spelled the browser's way: the same bytes as before, the value nowhere
//   ⑤ what is no reply of the client's: a stray number, the proxy's own, a call cut by a takeover, a method the census does not know
//   ⑥ THE COST: a tree of 4 MB is parsed by the hub not at all (before: once), the text untouched
// Port 0, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { WebSocket, WebSocketServer } = require('ws');
const CENSUS = require('../src/cdp-census.js'), LARGE = require('../src/cdp-large-reply.js'), M = require('../src/browser-mediation.js'), MED = require('../src/server/cdp-mediator.js');
const F_MED = 'src/server/cdp-mediator.js', F_LARGE = 'src/cdp-large-reply.js';
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const t0 = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(5); } };
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const COPY = mutantCopies('browser-large-reply', REPO), src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// ═══ ① ═══
console.log('① the envelope: the browser\'s own form, or a refusal by name');
{
  const E = LARGE.envelopeOf, S = '"sessionId":"S-1"';
  const forms = [
    ['{"id":7,"result":{}}', 7, null], [`{"id":7,"result":{},${S}}`, 7, 'S-1'], ['{"id":7,"result":{"a":{"b":[1]}}}', 7, null], [`{"id":7,"result":{"sessionId":"in","a":{}},${S}}`, 7, 'S-1'],
    ['{"id":7,"result":{"a":{},"sessionId":"in"}}', 7, null], ['{"id":7,"result":{"t":"},\\"sessionId\\":\\"X\\"}"}}', 7, null], ['{"id":7,"result":{"t":"},\\"id\\":9"}}', 7, null],
    ['{"result":{},"id":7}', 'body_first'], [`{${S},"id":7,"result":{}}`, 'body_first'], ['{"id":7,"error":{"code":1,"message":"no"}}', 'an_error'], ['{"method":"Page.loadEventFired","params":{}}', 'not_a_reply'], ['[]', 'not_a_reply'], ['', 'not_a_reply'],
    ['{"id":7,"result":null}', 'not_a_reply'], ['{"id":"7","result":{}}', 'not_a_reply'], ['{"id":-7,"result":{}}', 'not_a_reply'],
    ['{"id":7,"result":{"a":"b', 'cut'], [`{"id":7,"result":{},${S}`, 'cut'], ['{"id":7,"result":{"a":1}', 'cut'], [`{"id":7,"result":{"a":[{}]},${S.slice(0, 14)}`, 'cut'],
    ['{"id":7,"result":{},"id":8}', 'number_repeated'], [`{"id":7,"result":{},"id":8,"result":{},${S}}`, 'number_repeated'], ['{"id":7,"result":{"a":{},"id":8}}', 'number_repeated'], ['{"id":7,"result":{},"more":1}', 'cut'],
    ['{"id":7,"result":{},"error":{"message":"x"}}', 7, null], ['{"id":7,"result":{},"more":{"a":1}}', 7, null], ['{"id":7,"result":{"a":1 x}}', 7, null],   // the three it cannot tell: the head of the file
  ];
  const bad = forms.filter(([t, a, b]) => { const e = E(t); return typeof a === 'number' ? !(e.ok && e.id === a && e.sessionId === b) : !(e.ok === false && e.why === a); }).map(([t]) => [t, E(t)]);
  ok(bad.length === 0, `${forms.length} forms: read, or refused by name (body_first, an_error, not_a_reply, cut, number_repeated)`, bad);
  // made bodies, by a seed that is printed: what the envelope says is what JSON.parse says
  const seed = crypto.randomBytes(4).readUInt32LE(0); let s = seed; const rnd = (n) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s % n; };
  const word = () => ['},"sessionId":"X"}', '},"id":3,', '{"id":1,"result":{', '\\', '"', 'é', '<', '}}', 'x'.repeat(rnd(30))][rnd(9)];
  const made = (d) => { const k = rnd(d > 3 ? 3 : 6); if (k === 0) return rnd(1000); if (k === 1) return word(); if (k === 2) return [true, null, 1.5][rnd(3)]; if (k === 3) return Array.from({ length: rnd(4) }, () => made(d + 1)); return Object.fromEntries(Array.from({ length: rnd(4) }, () => [['id', 'sessionId', 'result', word()][rnd(4)], made(d + 1)])); };
  let read = 0; const wrong = [];
  for (let i = 0; i < 400; i++) {
    const body = { a: made(0), b: made(1), c: made(0) }, sid = rnd(2) ? `S${rnd(99)}` : null;
    const text = JSON.stringify({ id: i, result: body, ...(sid ? { sessionId: sid } : {}) }).replace(/</g, '\\u003C'), e = E(text), p = JSON.parse(text);
    if (e.ok) { read++; if (e.id !== p.id || (e.sessionId ?? undefined) !== p.sessionId) wrong.push(text); } else if (e.why !== 'number_repeated') wrong.push(`${e.why}: ${text}`);
  }
  ok(wrong.length === 0 && read > 200, `400 made bodies (seed ${seed}): ${read} read as JSON.parse reads them, the others refused for a second «id» behind a brace (read whole, as before)`, wrong.slice(0, 2));
  const BROKEN = '{"id":7,"result":{"frameTree":{} x}}', bodyOf = (Mod) => { const r = Mod.openLarge(BROKEN, () => ({ method: 'Page.getFrameTree', sessionId: null })); try { return r.msg.result; } catch (e) { return e.name; } };
  const thrown = bodyOf(COPY.load(F_LARGE, anchored(src(F_LARGE), 'try { body = JSON.parse(text).result; } catch { body = null; }', 'body = JSON.parse(text).result;', 'RED it throws'), 'body-throws'));
  ok(bodyOf(LARGE) === null && thrown === 'SyntaxError', 'a body that is no JSON is null when it is read; RED (no catch): the reader throws, and the hub has none around it', { thrown });
  const ROWS = { 'Fetch.getRequestPostData': 'always', 'Network.getRequestPostData': 'always', 'Page.getFrameTree': 'fenced', 'Runtime.evaluate': 'fenced', 'Target.*': 'always' };
  ok(same(Object.fromEntries(Object.entries(LARGE.BODY_READ).sort().map(([m, r]) => [m, r.when])), ROWS), `the table, by its names: ${Object.keys(ROWS).join(', ')}`, LARGE.BODY_READ);
}

// ═══ the stand-in browser and the two forms of the proxy ═══
const PAD = 'p'.repeat(260), MARK = 'made-up-' + crypto.randomBytes(6).toString('hex');
/** a reply the way the browser writes it: its number first, its session last, `<` spelled \u003C */
const written = (id, result, sid) => `{"id":${id},"result":${JSON.stringify(result).replace(/</g, '\\u003C')}${sid ? `,"sessionId":"${sid}"` : ''}}`;
const TABS = [{ targetId: 'T1', type: 'page', title: 'mine', url: 'https://a.example/' }, { targetId: 'T-other', type: 'page', title: 'ANOTHER-TAB ' + PAD, url: 'https://b.example/' }];
const bodies = {
  'Target.attachToTarget': (p) => ({ sessionId: 'S-' + p.targetId, pad: PAD }), 'Target.getTargets': () => ({ targetInfos: TABS }), 'Target.createTarget': () => ({ targetId: 'T1', pad: PAD }),
  'Target.getBrowserContexts': () => ({ browserContextIds: ['CTX-OTHER-' + PAD] }), 'Target.createBrowserContext': () => ({ browserContextId: 'CTX-1', pad: PAD }),
  'Page.getFrameTree': () => ({ frameTree: { frame: { id: 'F1', url: `https://a.example/?q=${MARK}`, pad: PAD }, childFrames: [{ frame: { id: 'F2', url: `https://${MARK}.example/` } }] } }),
  'Runtime.evaluate': (p) => ({ result: { type: 'string', value: `${p.expression}: <${MARK}> ${PAD}` } }),
};
const generic = () => ({ root: { nodeId: 1, nodeName: '<html>', attributes: ['id', 'x', 'é'] }, postData: `user=a&pass=${MARK}`, data: PAD, n: 1 });
const srv = http.createServer((q, s) => { s.setHeader('Content-Type', 'application/json'); s.end(q.url === '/json/version' ? '{"Browser":"Chrome/156.0.8078.47"}' : '[]'); });
const wss = new WebSocketServer({ server: srv, perMessageDeflate: false }), B = { sent: new Map(), conns: [], hold: null };
wss.on('connection', (w) => {
  B.conns.push(w); w.on('error', () => { });
  w.on('message', (d) => {
    const m = JSON.parse(String(d)), body = (m.params && m.params.large) ? { text: 't'.repeat(m.params.large), said: m.params.say || null } : (bodies[m.method] || generic)(m.params || {});
    const t = written(m.id, body, m.sessionId); (w.sent = w.sent || new Map()).set(m.id, { method: m.method, text: t });
    if (B.hold && B.hold.method === m.method) { B.hold.go = () => w.send(t); return; }
    w.send(t);
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const UP = `ws://127.0.0.1:${srv.address().port}/devtools/browser/stand-in`, meds = [];
let nth = 0;
/** ONE LEASE on a mediator of its own. `got` = the client's messages by their number, as text. */
async function lease(Mod, { mode = 'scope', largePast = 200, loginFence = null, paused = () => false } = {}) {
  const med = Mod.create({ log: quiet, ...(largePast === null ? {} : { largePast }) /* null: the shipped bound */, ...(loginFence ? { loginFence } : {}) }), key = `k-${++nth}`; meds.push(med);
  const before = B.conns.length, url = (await med.grantFor({ profileId: 'bp-large', browserKey: key, upstream: UP, targetIds: ['T1'], mode, paused })).url;
  const w = new WebSocket(url, { perMessageDeflate: false, maxPayload: 1 << 28 }), L = { med, key, w, got: new Map(), events: [] }; let id = 0;
  w.on('error', () => { }); w.on('message', (d) => { const t = String(d), m = /^\{"id":(\d+)/.exec(t.slice(0, 40)); if (m) L.got.set(Number(m[1]), t); else L.events.push(t); });
  await new Promise((res, rej) => { w.once('open', res); w.once('error', rej); });
  L.up = await until(() => B.conns[B.conns.length > before ? B.conns.length - 1 : -1]);
  L.send = (method, params = {}, sessionId = null) => { const n = ++id; w.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })); return n; };
  L.call = async (...a) => { const n = L.send(...a); await until(() => L.got.has(n)); return { n, text: L.got.get(n) || null, sent: (L.up.sent && L.up.sent.get(n) || {}).text || null, said: L.got.has(n) ? JSON.parse(L.got.get(n)) : null }; };
  L.attach = async () => { await L.call('Target.attachToTarget', { targetId: 'T1', flatten: true }); return 'S-T1'; };
  L.end = () => w.terminate();
  return L;
}
/** the road each large reply of a mediator took: «as it came», «opened» or «whole» */
const roads = new Map(), openLarge = LARGE.openLarge;
LARGE.openLarge = (text, pendOf) => { let method = null; const r = openLarge(text, (id) => { const p = pendOf(id); method = p ? p.method : null; return p; }); const at = roads.get(LARGE.tag) || roads.set(LARGE.tag, []).get(LARGE.tag); at.push({ method, road: r ? r : 'whole' }); return r; };
const roadOf = (x) => (x.road === 'whole' ? 'whole' : x.road.opened() ? 'opened' : 'as it came');

// ═══ ② ═══
console.log('② every method of the census, on the real proxy');
{
  const all = CENSUS.rows().map((r) => `${r.domain}.${r.method}`).filter((m) => m !== 'Target.closeTarget').sort();
  const walk = async (Mod, largePast, tag, loginFence = null) => {
    LARGE.tag = tag; const L = await lease(Mod, { largePast, loginFence }), sid = await L.attach();
    const ids = all.map((m) => [m, L.send(m, m === 'Runtime.evaluate' ? { expression: 'document.title' } : {}, /^(?:Target|Browser)\./.test(m) ? null : sid)]);
    await until(() => ids.every(([, n]) => L.got.has(n)));
    const out = { ids, L, answered: ids.filter(([, n]) => L.up.sent.has(n)), silent: ids.filter(([, n]) => !L.got.has(n)).map(([m]) => m), tally: {} };
    for (const x of roads.get(tag) || []) (out.tally[roadOf(x)] = out.tally[roadOf(x)] || new Set()).add(x.method);
    L.end(); return out;
  };
  const now = await walk(MED, 200, 'now'), was = await walk(MED, Infinity, 'was');
  const differ = now.ids.filter(([, n]) => !same(JSON.parse(now.L.got.get(n) || 'null'), JSON.parse(was.L.got.get(n) || 'null'))).map(([m]) => m);
  ok(now.silent.length === 0 && was.silent.length === 0 && now.answered.length > 500 && was.answered.length === now.answered.length && differ.length === 0, `${all.length} methods, ${now.answered.length} of them answered by the browser: the client is told the same on both forms`, { silent: now.silent, differ });
  const rowed = (m) => { const r = LARGE.rowOf(m); return !!r && r.when === 'always'; }, whole = [...(now.tally.whole || [])], came = [...(now.tally['as it came'] || [])], opened = [...(now.tally.opened || [])];
  ok(whole.length > 5 && whole.every(rowed) && came.length > 500 && !came.some(rowed) && opened.length === 0 && !roads.has('was'), `the table is whole: the hub reads the body for its methods alone (${whole.length}); ${came.length} go on by their envelope, none is opened`, { whole: whole.filter((m) => !rowed(m)), came: came.filter(rowed), opened });
  const moved = now.answered.filter(([m, n]) => came.includes(m) && now.L.got.get(n) !== now.L.up.sent.get(n).text).map(([m]) => m);
  ok(moved.length === 0, 'and each of them reaches the client byte for byte as the browser wrote it', moved);
  const planted = COPY.load(F_MED, anchored(src(F_MED), "        const out = M.admitReply(msg, pend, g.scope, { explicit: g.mode === M.SCOPE_MODE });", "        if (pend.method === 'DOM.getDocument' && msg.result && msg.result.root) msg.result.root.nodeName = 'edited';\n        const out = M.admitReply(msg, pend, g.scope, { explicit: g.mode === M.SCOPE_MODE });", 'a planted reader'), 'planted-reader');
  const red = await walk(planted, 200, 'planted'), named = [...(red.tally.opened || [])];
  ok(named.join() === 'DOM.getDocument', 'RED (a planted reader of a page\'s tree the table does not name): the census names it', named);
  const doc = (w) => JSON.parse(w.L.got.get(w.ids.find(([m]) => m === 'DOM.getDocument')[1])), edited = doc(red), name = edited.result.root.nodeName; edited.result.root.nodeName = '<html>';
  ok(name === 'edited' && same(edited, doc(now)), '…and even so it read the right body, and what it changed there is what the client gets', name);
  // under a sign-in fence: nothing filled opens nothing; a tab with a login filled opens the two that name its address and title
  const nothing = { isCredRequestId: () => false, bodyCarriesCred: () => false, hasActiveFillOnProfile: () => false, liveFillTarget: () => null }, standing = { hasActiveFillOnProfile: () => true, liveFillTarget: () => ({ urlAtFill: 'https://a.example/sign-in' }), allowVerbInFlight: () => 'open' };
  const idle = await walk(MED, 200, 'fence-idle', nothing), filled = await walk(MED, 200, 'fence-filled', standing), openedIn = (w) => [...(w.tally.opened || [])].sort().join();
  ok(idle.silent.length === 0 && filled.silent.length === 0 && openedIn(idle) === '' && same([...(idle.tally['as it came'] || [])].sort(), [...came].sort()) && openedIn(filled) === 'Page.getFrameTree,Runtime.evaluate' && (filled.tally['as it came'] || new Set()).size > 5, `the same under a sign-in fence: nothing filled opens none; a tab with a login filled opens its two alone (${(filled.tally['as it came'] || new Set()).size} others go on by their envelope)`, { idle: openedIn(idle), filled: openedIn(filled) });
}
LARGE.openLarge = openLarge;
const [THIRD] = [...((roads.get('fence-filled') || []).filter((x) => roadOf(x) === 'as it came').map((x) => x.method))].filter((m) => !bodies[m] && !/^(?:Target|Browser)\./.test(m)).sort();   // one of those that pass on a tab with a login filled, and no row names

// ═══ ③ ═══
console.log('③ each row of the table');
{
  /** the mediator over a module whose bodies never open: with its «always» rows, and without them (but the attach's own: a lease that never
   *  learns its session is refused every call behind it, and no posted form is ever asked) */
  const never = anchored(src(F_LARGE), '{ if (!open) { open = true; try { body = JSON.parse(text).result; } catch { body = null; } } return body; }', '{ return {}; }', 'RED never opens');
  const over = (text, tag) => COPY.load(F_MED, anchored(src(F_MED), "require('../cdp-large-reply.js')", `require(${JSON.stringify(COPY.write(F_LARGE, text, tag))})`, 'RED over it'), tag + '-mediator');
  const BLIND = over(never, 'never-opens'), BLIND_ALL = over(anchored(never, "  if (row && row.when === 'always') return null;\n", "  if (pend.method === 'Target.attachToTarget') return null;\n", 'RED no row'), 'no-row');
  const fence = { isCredRequestId: () => false, bodyCarriesCred: (pid, body) => body.includes(MARK), hasActiveFillOnProfile: () => false };
  const fenced = { hasActiveFillOnProfile: () => true, liveFillTarget: (pid, tid) => (tid === 'T1' ? { urlAtFill: 'https://a.example/sign-in' } : null), allowVerbInFlight: () => 'open' };
  const scene = async (Mod) => {
    const o = {}, a = await lease(Mod), other = await a.call('Target.getTargets'), sid = await a.attach(), after = await a.call('DOM.getDocument', {}, sid);
    o.listing = other.text.includes('ANOTHER-TAB'); o.mine = other.text.includes('"T1"'); o.contexts = (await a.call('Target.getBrowserContexts')).text.includes('CTX-OTHER'); o.attached = same(after.said.result, generic()); a.end();
    const c = await lease(Mod, { loginFence: fence }), cs = await c.attach(); o.posted = [];
    for (const m of ['Network.getRequestPostData', 'Fetch.getRequestPostData']) o.posted.push((await c.call(m, { requestId: 'R1' }, cs)).said); c.end();
    const f = await lease(Mod, { loginFence: fenced }), fs1 = await f.attach();
    o.title = (await f.call('Runtime.evaluate', { expression: 'document.title' }, fs1)).said; o.at = (await f.call('Runtime.evaluate', { expression: 'location.href' }, fs1)).said; o.frames = (await f.call('Page.getFrameTree', {}, fs1)).said; f.end();
    return o;
  };
  const now = await scene(MED), red = await scene(BLIND), redAll = await scene(BLIND_ALL);
  ok(!now.listing && now.mine && !now.contexts && now.attached, 'the listings and attaches: another conversation\'s tab and context are not shown, the lease\'s own tab is, and its new session is known at the next call', now);
  ok(now.posted.length === 2 && now.posted.every((x) => !!x && !!x.error && /carried a vault login credential/.test(x.error.message) && !JSON.stringify(x).includes(MARK)), 'a posted form that carries a credential is refused by name, whichever of the two calls asks', now.posted);
  ok(!!now.title && now.title.result.result.value === '' && now.at.result.result.value === 'https://a.example/sign-in' && now.frames.result.frameTree.frame.url === 'https://a.example/sign-in' && now.frames.result.frameTree.childFrames === undefined && !JSON.stringify([now.title, now.at, now.frames]).includes(MARK), 'a fenced tab: its title is empty, its address and its one frame are the fill\'s', { title: now.title, at: now.at, frames: now.frames });
  const through = (x) => JSON.stringify(x).includes(MARK), gone = { listing: redAll.listing, contexts: redAll.contexts, posted: redAll.posted.map(through), fenced: [red.title, red.at, red.frames].map(through) };
  ok(gone.listing && gone.contexts && gone.posted[0] && gone.fenced.join() === 'true,true,true', 'RED (a body that never opens): with no row the other tab, its context and the credential go through; a fenced tab\'s title, address and frames do even with the rows', gone);
  // the fence's own rewriting, with a third method in it that no row names
  const BY_ROW = COPY.load(F_MED, anchored(src(F_MED), 'if (filledAt != null && !msg.error) {', "if (filledAt != null && (LARGE.rowOf(pend.method) || {}).when === 'fenced' && !msg.error) {", 'RED by the table'), 'fence-by-table'), rewrites = M.fencedReadResult;
  const asked = async (Mod, largePast) => { const L = await lease(Mod, { largePast, loginFence: fenced }), said = (await L.call(THIRD, {}, await L.attach())).said; L.end(); return said && said.result ? said.result.postData : said; };
  M.fencedReadResult = (method, params, reply, at) => (method === THIRD ? { ...reply.result, postData: 'closed' } : rewrites(method, params, reply, at));
  let third; try { third = { large: await asked(MED, 200), small: await asked(MED, Infinity), red: [await asked(BY_ROW, 200), await asked(BY_ROW, Infinity)] }; } finally { M.fencedReadResult = rewrites; }
  ok(typeof THIRD === 'string' && LARGE.rowOf(THIRD) === null && third.large === 'closed' && third.small === 'closed', `a method the fence's rewriting gains (${THIRD}) and no row of the table names is rewritten, a large reply and a small one`, third);
  ok(third.red.every((x) => typeof x === 'string' && x.includes(MARK)), 'RED (the rewriting asked for the table\'s rows alone): it goes through as the page wrote it, large and small', third);
  ok(!CENSUS.hasRow('Fetch.getRequestPostData') && gone.posted[1] === false, '…the second of the two calls is one no census row has: it takes the whole road, and is refused with no row of the table too', gone);
}

// ═══ ④ ═══
console.log('④ a profile with a vault value, past the real 64 KiB');
{
  const VALUE = `Vz<${crypto.randomBytes(9).toString('hex')}>é`;   // made up at the run; the browser spells its first sign \u003C
  const fence = () => { const f = require('../src/server/browser-dialogs.js').create({ keeper: null, log: quiet, labelOf: () => 'a made-up profile' }); f._recordScrubSecret('bp-large', 'made-up-login', VALUE, { persist: false }); return f; };
  const walk = async (largePast) => { const f = fence(), L = await lease(MED, { largePast, loginFence: f }), sid = await L.attach(), r = await L.call('DOM.getDocument', { large: 90000, say: `before ${VALUE} after` }, sid), clean = await L.call('DOM.getDocument', { large: 90000, say: '<b>' }, sid); L.end(); f.shutdown?.(); return { r, clean }; };
  const now = await walk(LARGE.LARGE_PAST), was = await walk(Infinity);
  ok(LARGE.LARGE_PAST === 65536 && !!now.r.text && now.r.sent.includes('\\u003C') && now.r.text === was.r.text && now.r.text.length > 90000 && !JSON.stringify(now.r.said).includes(VALUE) && !now.r.text.includes(VALUE.slice(3, 20)), 'a reply that carries the value goes through the scrub as before: the same bytes on both forms, the value nowhere', { now: (now.r.text || '').slice(-200), was: (was.r.text || '').slice(-200) });
  ok(now.clean.text === now.clean.sent && same(now.clean.said, was.clean.said), 'one that carries none comes out of the scrub as the browser wrote it', null);
}

// ═══ ⑤ ═══
console.log('⑤ what is no reply of the client\'s');
{
  const L = await lease(MED), sid = await L.attach();
  L.up.send(written(424242, generic(), null)); L.up.send(written(1, generic(), 'S-T1')); const next = await L.call('DOM.getDocument', {}, sid);
  ok(next.said.result.n === 1 && !L.got.has(424242) && L.got.size === 2, 'a number nobody asked by, and one answered already: dropped, as before', [...L.got.keys()]);
  const strange = await L.call('Nobody.knowsThis', { a: 1 }, sid);
  ok(LARGE.openLarge(strange.sent, () => ({ method: 'Nobody.knowsThis', sessionId: sid })) === null && same(strange.said, JSON.parse(strange.sent)), 'a method the census does not know takes the whole road, and is answered', strange);
  ok(LARGE.openLarge(next.sent, () => ({ method: 'DOM.getDocument', sessionId: 'S-another' })) === null && LARGE.openLarge(next.sent, () => ({ method: 'DOM.getDocument', sessionId: null })) === null, 'a reply on another session than its call takes the whole road', null);
  L.end();
  let person = false; const C = await lease(MED, { mode: 'mediated', paused: () => person }), cs = await C.attach();
  B.hold = { method: 'Runtime.evaluate', go: null }; const n = C.send('Runtime.evaluate', { expression: 'slow()' }, cs); await until(() => B.hold.go);
  person = true; const cut = C.med.interrupt({ profileId: 'bp-large', browserKey: C.key }); await until(() => C.got.has(n)); const told = C.got.get(n); B.hold.go(); B.hold = null; await until(() => C.med.interruptionOf('bp-large', C.key)?.landed === 1 && C.med.interruptionOf('bp-large', C.key).terminateAnswers.length === 1);
  const rec = C.med.interruptionOf('bp-large', C.key);
  ok(cut.aborted.length === 1 && /browser_interrupted/.test(told) && C.got.get(n) === told && rec && rec.landed === 1 && rec.landedMethods.join() === 'Runtime.evaluate' && rec.terminateAnswers.join() === 'ok', 'a call cut by a takeover: its late large answer is swallowed, and counted as landed; the large answer to the proxy\'s own call is its record\'s alone', { told, rec });
  C.end();
}

// ═══ ⑥ ═══
console.log('⑥ what a tree of 4 MB costs the hub');
{
  const real = JSON.parse, walk = async (largePast) => {
    const L = await lease(MED, { largePast }), sid = await L.attach(); let parses = 0; const n = L.send('DOM.getDocument', { large: 4e6 }, sid);
    JSON.parse = (t, r) => { if (typeof t === 'string' && t.length > 1e6) parses++; return real(t, r); };
    try { await until(() => L.got.has(n)); } finally { JSON.parse = real; }
    const out = { parses, untouched: L.got.get(n) === L.up.sent.get(n).text }; L.end(); return out;
  };
  const now = await walk(null), was = await walk(Infinity);   // (null: a mediator made as the hub makes it, with the shipped bound)
  ok(now.parses === 0 && now.untouched && was.parses === 1, 'read whole by the hub 0 times (before: once), and the client has the browser\'s own text', { now, was });
}

for (const r of copiesCensus(COPY.files, COPY.dir, REPO, { minCopies: 6 })) ok(r.pass === true, r.name, r.detail);
for (const m of meds) m.shutdown();
for (const w of wss.clients) w.terminate();
srv.closeAllConnections?.(); srv.close();
report();
