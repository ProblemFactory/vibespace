#!/usr/bin/env node
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
// test-codex-model-homes — row B-0444 (lane lg-providers, 主开发 r11531 / r11539): THE MODEL LIST OF A CODEX CONVERSATION IS THE LIST
// ITS OWN CLI WROTE — the models cache of the home that conversation's CLI runs under. The codex sibling of
// test-claude-update-needs-nothing: a made-up model with a made-up level in an ACCOUNT home's cache reaches that account's menus with no
// code naming either, through the REAL route (src/routes/provider-models.js) on a real express app, the REAL reader
// (src/harnesses/codex-models.js) over scratch homes, and the REAL accounts module's homes (src/accounts.js cliHomes). No vendor, no
// codex run, no person's file: every home and cache is made up here.
//   ① H10 — the account's conversation is offered the made-up model and its made-up level; another account's (whose list lacks them) is
//      not; RED = the release's reader (the default home alone)
//   ② H3 — two homes, one model, two writer versions: the NEWEST CLI's row decides (versions as numbers by part, not as text); then the
//      newer fetch
//   ③ H4 — an old CLI rewrites a home's cache without a model: the home's list keeps it (the seen guard, per home)
//   ④ a home with no cache, a cache that does not parse: the JOIN answers (not read is never empty), said ONCE by the account's id (never
//      a path); a cache that stops parsing keeps the last good list
//   ⑤ word (2) — the FIRST ask of a home never read awaits its read; after it the last good answer at once and the fresher by the push
//   ⑥ word (3) — a POOL reads the home of the member its PROCESS holds (its stamp), not the pool's current member; no stamp: the JOIN
//   ⑦ the dialog — the chosen account's home; «subscription»: the default home; nothing chosen: the JOIN
//   ⑧ H6 — no sign-in file opened, listed or stat-ed (every file call of the reader watched); no path and no identity mark in an answer
//   ⑨ word (4) — the seen file: the release's array read as the default home's; the new shape written through the store writer; the
//      release's own read meeting the new shape throws only inside its own catch
//   ⑩ H7 — a level's own description is its hint where our table has none (ours kept); H8 — a picked level the model lists is taken end
//      to end: the verdict passes it, the spawn and the switch carry it, the wrapper hands it to the next turn
//   ⑪ the accounts module names the homes by the spawn's own rule (a real AccountManager in a scratch data folder)
// r11553 (主开发's read of every product line), each with its RED (my last tip, cc7ed98ad):
//   ⑫ M1 — a row of the RELEASE's seen list no home's cache holds stays in every home's list and the join, the lowest (a row a home
//      read decides over it) — RED: it seeded the default home alone (an account's menu lost it)
//   ⑬ M2 — a seen list whose read never settles holds no menu: the reply within the bound, its rows join when it lands (the push) —
//      RED: the read awaited with no bound (the reply never comes)
//   ⑭ S5 — a cache that does not parse is read again only when the file moved; S3 — each case its own words (the last good list
//      stands, or the join)
// B-e670 (主开发 r11927 — BOTH FIGURES, NO CONTROL):
//   ⑲ a list that states a max LARGER than the default: the row carries both sizes (its label as it was), and the pickers' one wording
//      function says «272k default, max 872k» in en, zh and ja — never «up to»; one figure, or a max no larger: nothing changes —
//      RED: the release's row (the default alone)
// B-0444's SECOND UNIT (主开发 r12253 item 7):
//   ⑳ a paired machine's Codex conversation reads THAT machine's list whole (its level and hint), through a stand-in of the hub's RemoteFs;
//      an ssh host's by the name its shell reads from its home; the dialog's machine the same; a machine with no list: this hub's rows as
//      before, said once; within its span nothing is read again; past it the kept list at once and the change pushed; a first read past its
//      bound answered within it, the push after; a read that never comes back waits its bound ONCE (r12387 (1)) — REDS: the list through
//      remoteRows (bare); the «~» name alone; a late read not marked (no push); an ask meeting a read already waited out waiting again
// Run: node scripts/test-codex-model-homes.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratch('codex-model-homes');
fs.mkdirSync(ROOT, { recursive: true });
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex-home');   // the default home: a scratch folder, never a person's
fs.mkdirSync(process.env.CODEX_HOME, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const J = (x) => JSON.stringify(x);

// THE WATCH (⑧): every file call the reader makes, by path — wrapped BEFORE the reader is loaded
const touched = [], wholeReads = [], HANG = new Set();   // wholeReads: every readFile (⑭); HANG: a path whose read never settles (⑬)
const HOLD = new Map();   // path → a gate: its read waits until the leg opens it (⑮)
const FAIL = new Set();   // a path whose read FAILS (the file there, its bytes not had — EIO) (⑮)
for (const k of ['stat', 'readFile', 'open', 'readdir', 'lstat', 'access']) { const real = fs.promises[k].bind(fs.promises); fs.promises[k] = (p, ...a) => { touched.push(String(p)); if (k === 'readFile') wholeReads.push(String(p)); if (k === 'readFile' && HANG.has(String(p))) return new Promise(() => { }); if (k === 'readFile' && HOLD.has(String(p))) return HOLD.get(String(p)).then(() => real(p, ...a)); if (k === 'readFile' && FAIL.has(String(p))) return Promise.reject(Object.assign(new Error('a read that fails (made up)'), { code: 'EIO' })); return real(p, ...a); }; }

// THE STORE WRITER the reader is handed (attach's `writer`, as the hub's wiring hands its own): every write recorded with its bytes
const WRITES = [];
const WRITER = () => ({ dirty: (file, o) => { WRITES.push({ file: String(file), name: o && o.name, bytes: o && typeof o.produce === 'function' ? o.produce() : null }); } });
const RREL = 'src/harnesses/codex-models.js';
const RSRC = fs.readFileSync(path.join(REPO, RREL), 'utf8');
const MK = mutantCopies('codex-model-homes', REPO);
// RED = THE RELEASE: the reader of the default home alone (the homes the accounts name, all but «machine», never read)
const RELEASE = MK.load(RREL, anchored(RSRC, "    if (!h || !h.key || !h.dir) continue;\n", "    if (!h || !h.key || !h.dir || h.key !== 'machine') continue;\n", 'the release: the default home alone'), 'release-default-home');
// RED (M1, cc7ed98ad): the release's seen list seeded the default home alone
const M1RED = MK.load(RREL, anchored(RSRC, "      if (Array.isArray(j)) putLegacy(j);", "      if (Array.isArray(j)) put('machine', j);", 'the release list seeding the default home alone (cc7ed98ad)'), 'legacy-default-home-only');
// RED (M2, cc7ed98ad): the seen list's read awaited with no bound
// RED (r11616, 5372cecc3): the seen file written while its own read was still in flight
const M3RED = MK.load(RREL, anchored(RSRC, '  if (!seenLanded) { seenWanted = true; loadSeen(); return; }   // r11616 THE LAW: the write waits for the read\'s landing (asked again there)\n', '', 'the write not waiting for the seen read (5372cecc3)'), 'seen-write-before-read');
// RED (r11616): a FAILED read counted as a landing — the file written over with the bytes it was never had
const M4RED = MK.load(RREL, anchored(RSRC, '    seenLanded = known;\n', '    seenLanded = true;\n', 'a failed seen read counted as landed'), 'seen-failed-read-landed');
const M2RED = MK.load(RREL, anchored(RSRC, '  if (!seenGate && seenRead) seenGate = bounded(sr.then(() => true))', '  if (!seenGate && seenRead) seenGate = sr.then(() => true)', 'the seen read awaited with no bound (cc7ed98ad)'), 'seen-read-unbounded');
// RED (r11671 S3): a seen file past its bound counted as a landing (written over); a write asked before any data folder is known dropped
const S3BOUND = MK.load(RREL, anchored(RSRC, "(the lists start from the homes)'); } return false; }", "(the lists start from the homes)'); } return true; }", 'a file past its bound counted as landed'), 'seen-past-bound-landed');
const S3EARLY = MK.load(RREL, anchored(RSRC, '  if (!seenFile) { seenWanted = true; return; }', '  if (!seenFile) return;', 'a write before any data folder dropped'), 'seen-early-write-dropped');
// RED (r11618 F3, 5372cecc3): the seen bound paid again by every ask, and twice by the fall to the join
const F3RED = MK.load(RREL, anchored(RSRC, '  if (seenGate && !seenLate && !inner) await seenGate;', '  if (seenGate) await bounded(sr.then(() => true));', 'the seen bound paid by every ask (5372cecc3)'), 'seen-bound-every-ask');
// RED (B-e670, the release): the row carries the default alone — the list's larger figure never reaches a picker
const E670RED = MK.load(RREL, anchored(RSRC, '  if (ctx && max && max !== ctx) row.window = { size: ctx, max };\n', '', 'the release: the default alone'), 'release-one-figure');
// RED (r11618 F4, 5372cecc3): a conversation whose account was removed answered the default home's list
const PMR_REL = 'src/routes/provider-models.js', PMR_SRC = fs.readFileSync(path.join(REPO, PMR_REL), 'utf8');
const F4RED = MK.load(PMR_REL, anchored(PMR_SRC, "    if (!a) return null;   // r11618 F4:", "    if (!a) return 'machine';   // r11618 F4 undone:", 'a removed account answered the default home (5372cecc3)'), 'removed-account-default-home');

// THE HOMES (made up): the default home, two accounts' homes, a home with no cache, a home whose cache does not parse
const HOME = (k) => { const d = k === 'machine' ? process.env.CODEX_HOME : path.join(ROOT, 'codex-subs', k); fs.mkdirSync(d, { recursive: true }); return d; };
const MARK = ['zz', 'mark', '0123456789abcdef0123456789abcdef0123456789abcdef0123456789'].join('').slice(0, 64);
const cache = (version, fetchedAt, models) => J({ client_version: version, fetched_at: fetchedAt, zz_identity_mark: MARK, etag: 'zz-etag-not-for-anyone', models });
const level = (effort, description) => ({ effort, description });
const model = (slug, levels, extra = {}) => ({ slug, display_name: slug.toUpperCase(), context_window: 272000, supported_reasoning_levels: levels, visibility: 'list', ...extra });
const write = (k, text) => { const fp = path.join(HOME(k), 'models_cache.json'); fs.writeFileSync(fp, text); const t = new Date(Date.now() + Math.floor(Math.random() * 1000) + 1000); fs.utimesSync(fp, t, t); };
const signIn = (k) => fs.writeFileSync(path.join(HOME(k), 'auth.json'), J({ zz: 'a sign-in file the reader must never touch' }));
const OLD = 'zz-old-model', NEW = 'zz-new-model', LEVEL = 'zz-persist', LEVEL_WORDS = 'Keep going on a long task (made up)';
const resetHomes = () => {
  write('machine', cache('0.9.1', '2026-01-01T00:00:00Z', [model(OLD, [level('low', 'a low level'), level('high', 'a high level')])]));
  write('acc-a', cache('0.10.2', '2026-12-01T00:00:00Z', [model(OLD, [level('low', 'a low level')]), model(NEW, [level('low', 'a low level'), level(LEVEL, LEVEL_WORDS)])]));
  write('acc-b', cache('0.10.2', '2026-12-01T00:00:00Z', [model(OLD, [level('low', 'a low level')])]));
  HOME('acc-empty');
  write('acc-torn', '{"client_version": "0.10.2", "models": [ {');
  for (const k of ['machine', 'acc-a', 'acc-b', 'acc-empty', 'acc-torn']) signIn(k);
};
resetHomes();
const HOMES = () => ['machine', 'acc-a', 'acc-b', 'acc-empty', 'acc-torn', 'acc-c'].map((k) => ({ key: k, dir: k === 'machine' ? process.env.CODEX_HOME : path.join(ROOT, 'codex-subs', k) }));

// A STAND-IN ACCOUNTS MODULE (the route's readers: get, cliHomes, poolMemberOfSession, held, memberBoundPool, poolMembers)
const ACCTS = { 'acc-a': { id: 'acc-a', backend: 'codex', type: 'subscription', name: 'A' }, 'acc-b': { id: 'acc-b', backend: 'codex', type: 'subscription', name: 'B' },
  'acc-empty': { id: 'acc-empty', backend: 'codex', type: 'subscription', name: 'E' }, 'acc-torn': { id: 'acc-torn', backend: 'codex', type: 'subscription', name: 'T' },
  'pool-1': { id: 'pool-1', backend: 'codex', type: 'pooled', name: 'Pool' } };
const accounts = { get: (id) => ACCTS[id] || null, held: () => null, memberBoundPool: () => false, poolMembers: () => [],
  poolMemberOfSession: (pid, s) => ({ id: s._heldPoolMember || 'acc-b' }),
  cliHomes: (be, id) => { if (be !== 'codex') return id === undefined ? [] : null; if (id === undefined) return HOMES(); if (!id || id === 'subscription' || id === 'machine') return HOMES()[0]; if (id === 'pool-1') return HOMES().find((h) => h.key === 'acc-b'); return HOMES().find((h) => h.key === id) || null; } };
const providers = { forAccount: () => null, unread: () => false, get: () => null };
const sessions = new Map([
  ['s-a', { backend: 'codex', _accountId: 'acc-a' }], ['s-b', { backend: 'codex', _accountId: 'acc-b' }], ['s-none', { backend: 'codex' }],
  ['s-empty', { backend: 'codex', _accountId: 'acc-empty' }], ['s-torn', { backend: 'codex', _accountId: 'acc-torn' }],
  ['s-pool-held-a', { backend: 'codex', _accountId: 'pool-1', _heldPoolMember: 'acc-a' }], ['s-pool-nostamp', { backend: 'codex', _accountId: 'pool-1' }],
  ['s-gone', { backend: 'codex', _accountId: 'acc-removed' }],   // r11618 F4: its account removed since
]);
const express = require(path.join(REPO, 'node_modules/express'));
const PMR = require(path.join(REPO, 'src/routes/provider-models.js'));
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });

/** ONE hub over a reader module: the route as written, its catalog read by home (account-usage-routes' form), a push counted */
async function hub(CM, tag, { bound = 400, pmr = PMR, remote = null, hostFresh = null } = {}) {
  CM._reset();
  const pushes = [], said = [];
  CM.attach({ dataDir: path.join(DATA, tag), homes: () => accounts.cliHomes('codex'), notify: () => pushes.push(1), log: (m) => said.push(String(m)), writer: WRITER, bound, ...(remote ? { remoteFs: () => remote } : {}), ...(hostFresh ? { hostFresh } : {}) });
  fs.mkdirSync(path.join(DATA, tag), { recursive: true });
  const app = express(); app.use(express.json());
  pmr.registerProviderModelRoutes(app, { accounts, providers, activeSessions: sessions, refreshModels: () => { },
    catalogOf: (h, home) => { const own = home ? CM.listFor(home) : null; return own || CM.join(); },
    homes: { handles: (b) => b === 'codex', ready: (b, key) => CM.ready(b ? key : null, { dataDir: path.join(DATA, tag) }), hostReady: (b, host) => (typeof CM.hostReady === 'function' ? CM.hostReady(host) : undefined), hostList: (b, host) => (typeof CM.hostListFor === 'function' ? CM.hostListFor(host) : null) } });   // B-0444's second unit: account-usage-routes' form
  const server = http.createServer(app);
  await new Promise((z) => server.listen(0, '127.0.0.1', z));
  const port = server.address().port;
  const get = (q, wait = 20000) => new Promise((resolve) => { const t = setTimeout(() => resolve({ status: 0, body: null, text: '', timedOut: true }), wait); http.get({ host: '127.0.0.1', port, path: `/api/available-models?${q}` }, (res) => { res.on('end', () => clearTimeout(t)); let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } resolve({ status: res.statusCode, body: j, text: b }); }); }).on('error', (e) => resolve({ status: 0, body: null, text: String(e.message) })); });
  return { get, pushes, said, close: () => new Promise((z) => { try { server.closeAllConnections(); } catch { } server.close(z); }) };
}
const ids = (r) => (r && r.body && Array.isArray(r.body.models) ? r.body.models.map((m) => m.id).filter(Boolean) : []);
const rowOf = (r, id) => (r && r.body && Array.isArray(r.body.models) ? r.body.models.find((m) => m.id === id) : null);
const settle = async (cond, n = 200) => { for (let i = 0; i < n && !cond(); i++) await new Promise((z) => setTimeout(z, 10)); return cond(); };

try {
const CM = require(path.join(REPO, RREL));
console.log('① H10 — a made-up model and level in an ACCOUNT home reach that account\'s conversation, no code naming either');
{
  const h = await hub(CM, 'law');
  const a = await h.get('session=s-a'), b = await h.get('session=s-b');
  await h.close();
  const red = await hub(RELEASE, 'law-red');
  const ra = await red.get('session=s-a');
  await red.close();
  ok(ids(a).includes(NEW) && (rowOf(a, NEW)?.efforts || []).includes(LEVEL), `THE LAW: acc-a's conversation is offered ${NEW} with its level ${LEVEL} — the list its own CLI wrote (${ids(a).join(', ')})`, a.body);
  ok(!ids(b).includes(NEW), `another account's conversation, whose list lacks them, is not offered them (${ids(b).join(', ')})`, b.body);
  ok(!ids(ra).includes(NEW), `RED (the release — the default home alone): acc-a's conversation is NOT offered ${NEW} (${ids(ra).join(', ')})`, ra.body);
  ok(a.body && a.body.pushed === true, 'the answer says a fresher list of this home arrives by the push (the chat\'s menu re-reads on it)', a.body);
}
console.log('② H3 — two homes, one model, two writer versions: the newest CLI\'s row decides; then the newer fetch');
{
  write('acc-a', cache('0.10.2', '2026-12-01T00:00:00Z', [model('zz-shared', [level('low', 'x')], { display_name: 'FROM-NEWEST' })]));
  write('acc-b', cache('0.9.10', '2026-12-05T00:00:00Z', [model('zz-shared', [level('low', 'x')], { display_name: 'FROM-OLDER-BY-NUMBER' })]));
  const h = await hub(CM, 'join');
  const j = await h.get('backend=codex&account=');
  await h.close();
  ok((rowOf(j, 'zz-shared')?.label || '').startsWith('FROM-NEWEST'), `the JOIN takes the row of the list the NEWEST CLI wrote — 0.10.2 over 0.9.10, compared as numbers by part (as text 0.9.10 would win): «${rowOf(j, 'zz-shared')?.label}»`, j.body);
  ok(CM.cmpVersion('0.10.2', '0.9.10') > 0 && CM.cmpVersion('1.2', '1.2.0') === 0 && CM.cmpVersion('0.149.0', '0.150') < 0, 'versions compared as versions: numbers by part');
  write('acc-b', cache('0.10.2', '2026-12-09T00:00:00Z', [model('zz-shared', [level('low', 'x')], { display_name: 'FROM-NEWER-FETCH' })]));
  const h2 = await hub(CM, 'join2');
  const j2 = await h2.get('backend=codex&account=');
  await h2.close();
  ok((rowOf(j2, 'zz-shared')?.label || '').startsWith('FROM-NEWER-FETCH'), `one version in both homes: the newer fetch decides («${rowOf(j2, 'zz-shared')?.label}»)`, j2.body);
  resetHomes();
}
console.log('③ H4 — an old CLI rewrites a home\'s cache without a model: the home keeps it (the seen guard)');
{
  const h = await hub(CM, 'seen');
  const before = await h.get('session=s-a');
  write('acc-a', cache('0.9.1', '2026-12-02T00:00:00Z', [model(OLD, [level('low', 'a low level')])]));   // an OLD CLI's rewrite
  await h.get('session=s-a');   // answers the last good list at once and looks again behind it
  await settle(() => h.pushes.length > 0 || true, 50);
  await new Promise((z) => setTimeout(z, 150));
  const after = await h.get('session=s-a');
  await h.close();
  ok(ids(before).includes(NEW) && ids(after).includes(NEW), `an old CLI's rewrite of acc-a's cache removes nothing from its list (before ${ids(before).includes(NEW)}, after ${ids(after).includes(NEW)})`, after.body);
  resetHomes();
}
console.log('④ a home with no cache, a cache that does not parse: the JOIN, said once by the account\'s id');
{
  const h = await hub(CM, 'absent');
  const e = await h.get('session=s-empty'), t = await h.get('session=s-torn');
  await h.get('session=s-empty');
  await new Promise((z) => setTimeout(z, 100));
  const said = h.said.slice();
  await h.close();
  ok(ids(e).length >= 2 && ids(e).includes(NEW), `a home with NO cache falls to the JOIN — the menu still lists (${ids(e).length} models, ${NEW} among them from another home)`, e.body);
  ok(ids(t).length >= 2, `a cache that does NOT PARSE falls to the JOIN (${ids(t).length} models)`, t.body);
  const emptySaid = said.filter((x) => /acc-empty/.test(x)), tornSaid = said.filter((x) => /acc-torn/.test(x));
  ok(emptySaid.length === 1 && tornSaid.length === 1 && !said.some((x) => x.includes(ROOT)), `each said ONCE, by the account's id, never a path (${emptySaid.length} · ${tornSaid.length}: «${emptySaid[0]}»)`, said);
  // a cache that STOPS parsing after a good read: the last good list stands
  const h2 = await hub(CM, 'torn-later');
  const good = await h2.get('session=s-a');
  write('acc-a', '{"client_version": "0.10.3", "models": [ {');
  await h2.get('session=s-a'); await new Promise((z) => setTimeout(z, 150));
  const still = await h2.get('session=s-a');
  await h2.close();
  ok(ids(good).includes(NEW) && ids(still).includes(NEW), 'a cache that stops parsing after a good read: the last good list of that home stands', still.body);
  resetHomes();
}
console.log('⑤ word (2) — the first ask of a home never read awaits its read; then the last good answer at once, the fresher by the push');
{
  const h = await hub(CM, 'first');
  const first = await h.get('session=s-a');
  ok(ids(first).includes(NEW), `the FIRST ask of acc-a's home (never read) awaited its read and answered its list (${ids(first).join(', ')}) — never an empty or older list as if it were that home's`, first.body);
  // 主开发 r11871: the module pushes in TWO places — a home's refresh that landed changed rows, and the seen list landing after its bound.
  // A wait for ANY push could take the seen list's late landing for the refresh's (read red once in the kit's whole tier, load 24): the
  // leg waits for THE REFRESH's OWN FACT — the fresher row in that home's list (bounded) — and counts the pushes from a mark taken after
  // the first ask's landing
  const mark = h.pushes.length;
  write('acc-a', cache('0.10.4', '2026-12-10T00:00:00Z', [model(OLD, [level('low', 'x')]), model(NEW, [level(LEVEL, LEVEL_WORDS)]), model('zz-newer-still', [level('low', 'x')])]));
  const atOnce = await h.get('session=s-a');
  const landed = await settle(() => (CM.listFor('acc-a') || []).some((r) => r && r.id === 'zz-newer-still'));
  const pushed = landed && await settle(() => h.pushes.length > mark);
  const fresh = await h.get('session=s-a');
  await h.close();
  ok(!ids(atOnce).includes('zz-newer-still') && landed && pushed && ids(fresh).includes('zz-newer-still'), `after it: the last good answer AT ONCE (${ids(atOnce).includes('zz-newer-still') ? 'already fresh' : 'the last good'}), the fresher list landed in the home's own list and by the PUSH (${h.pushes.length - mark} push since the first ask's landing), then answered`, { atOnce: ids(atOnce), landed, fresh: ids(fresh) });
  resetHomes();
}
console.log('⑥ word (3) — a pool reads the home its PROCESS holds (its stamp), not the pool\'s current member; no stamp: the JOIN');
{
  const h = await hub(CM, 'pool');
  const held = await h.get('session=s-pool-held-a'), none = await h.get('session=s-pool-nostamp');
  await h.close();
  ok(ids(held).includes(NEW), `a pooled conversation whose process holds acc-a (its spawn stamp) reads acc-a's home — though the pool now points at acc-b (${ids(held).join(', ')})`, held.body);
  ok(ids(none).includes(NEW) && ids(none).length >= 2, `a pooled conversation with NO stamp: the JOIN (its process's member cannot be named — never a guess) (${ids(none).join(', ')})`, none.body);
}
console.log('⑦ the dialog — the chosen account\'s home; «subscription»: the default home; nothing chosen: the JOIN');
{
  const h = await hub(CM, 'dialog');
  const da = await h.get('backend=codex&account=acc-a'), db = await h.get('backend=codex&account=acc-b'), ds = await h.get('backend=codex&account=subscription'), dn = await h.get('backend=codex&account=');
  await h.close();
  ok(ids(da).includes(NEW) && !ids(db).includes(NEW), `the dialog with acc-a chosen offers ${NEW}; with acc-b chosen it does not`, { a: ids(da), b: ids(db) });
  ok(!ids(ds).includes(NEW) && ids(ds).includes(OLD), `«subscription» (the machine's own login): the default home's list (${ids(ds).join(', ')})`, ds.body);
  ok(ids(dn).includes(NEW) && ids(dn).includes(OLD), `nothing chosen: the JOIN of every home (${ids(dn).join(', ')})`, dn.body);
}
console.log('⑧ H6 — no sign-in file touched; no path and no identity mark in an answer');
{
  touched.length = 0;
  const h = await hub(CM, 'h6');
  const answers = [await h.get('session=s-a'), await h.get('session=s-b'), await h.get('backend=codex&account='), await h.get('session=s-empty')];
  await new Promise((z) => setTimeout(z, 100));
  await h.close();
  const inHomes = touched.filter((p) => p.startsWith(path.join(ROOT, 'codex-subs')) || p.startsWith(process.env.CODEX_HOME));
  const bad = touched.filter((p) => /auth\.json$/.test(p)).concat(inHomes.filter((p) => !/\/models_cache\.json$/.test(p)));
  ok(inHomes.length > 0 && bad.length === 0, `every file the reader touched in a home is that home's models_cache.json — no sign-in file opened, listed or stat-ed (${inHomes.length} calls in the homes, ${bad.length} other)`, bad.slice(0, 5));
  const text = answers.map((a) => a.text).join('\n');
  ok(!text.includes(ROOT) && !text.includes(MARK) && !text.includes('zz-etag-not-for-anyone'), 'no home\'s path, no identity mark and no etag in any answer', null);
}
console.log('⑨ word (4) — the seen file: the release\'s array, the new shape through the store writer, an older hub meeting it');
{
  {
    const dir = path.join(DATA, 'seen'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'codex-models-seen.json'), J([{ id: 'zz-only-in-the-old-array', label: 'OLD ARRAY ROW', efforts: ['low'], multiAgentEffort: '' }]));
    CM._reset();
    CM.attach({ dataDir: dir, homes: () => accounts.cliHomes('codex'), notify: () => { }, log: () => { }, writer: WRITER });
    await CM.ready(null, { dataDir: dir });
    const joined = (CM.join() || []).map((m) => m.id);
    ok(joined.includes('zz-only-in-the-old-array') && joined.includes(NEW), `the first start after the update reads the release's array as the default home's rows (nothing lost): ${joined.includes('zz-only-in-the-old-array')}`, joined);
    await new Promise((z) => setTimeout(z, 50));
    const w = WRITES.filter((x) => x.file === path.join(dir, 'codex-models-seen.json')).pop();
    let shape = null; try { shape = JSON.parse(w.bytes); } catch { }
    ok(!!w && w.name === 'codex-models-seen.write' && shape && shape.v === 2 && shape.homes && Array.isArray(shape.homes['acc-a']) && shape.homes['acc-a'].some((r) => r.id === NEW), 'the new shape { v: 2, homes: { <key>: [rows] } } is written THROUGH THE STORE WRITER (never a synchronous write on the loop)', w && { name: w.name, keys: shape && Object.keys(shape.homes || {}) });
    // THE OLDER HUB (the release's own read line, verbatim) meeting the new shape: it throws only inside its own catch, and starts empty
    const SEEN0 = new Map(); let escaped = null;
    try { try { for (const m of JSON.parse(w.bytes)) if (m && m.id) SEEN0.set(m.id, m); } catch {} } catch (e) { escaped = e; }
    ok(escaped === null && SEEN0.size === 0, 'the RELEASE\'s read meeting the new shape: its for-of over an object throws INSIDE its own try/catch — caught, its union starts empty and its next read of the default home refills it', { escaped: escaped && String(escaped) });
  }
}
console.log('⑩ H7 — a level\'s own words as its hint; H8 — a picked level the model lists is taken end to end');
{
  const am = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href);
  am.noteModelCatalog('codex', [{ id: NEW, label: NEW, efforts: ['low', LEVEL, 'ultra'], effortHints: { [LEVEL]: LEVEL_WORDS, ultra: 'the CLI\'s own words for ultra' } }]);
  const lv = am.effortLabel('codex', LEVEL, { model: NEW }), ul = am.effortLabel('codex', 'ultra', { model: NEW });
  ok(lv.includes(LEVEL_WORDS), `a level our table has no words for shows the CLI's own description: «${lv}»`, lv);
  ok(!ul.includes('the CLI\'s own words for ultra') && /delegates/.test(ul), `a level with OUR hint keeps ours: «${ul}»`, ul);
  const EV = require(path.join(REPO, 'src/effort-verdict.js')), H = require(path.join(REPO, 'src/harnesses'));
  const ui = H.get('codex').ui;
  const atCreate = EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model: NEW, effort: LEVEL });
  ok(atCreate.kind === 'choose' && atCreate.effort === LEVEL && !atCreate.changed, `the fence at the create and the switch (codex's levels «model-catalog», no row handed): ${LEVEL} passes AS PICKED (${J({ kind: atCreate.kind, effort: atCreate.effort, changed: atCreate.changed })})`, atCreate);
  const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
  const chat = new CodexAdapter().buildSessionArgs({ cwd: '/w', effort: LEVEL, mode: 'chat' });
  const term = new CodexAdapter().buildSessionArgs({ cwd: '/w', effort: LEVEL, mode: 'terminal' });
  const sw = new CodexAdapter().formatSetEffort(LEVEL);
  ok(chat?.env?.CODEX_WEBUI_EFFORT === LEVEL && J(term).includes('model_reasoning_effort') && J(term).includes(LEVEL) && JSON.parse(sw).effort === LEVEL,
    `the spawn carries it (chat: the wrapper's env; terminal: -c model_reasoning_effort) and the switch's line carries it (${sw})`, { chatEnv: chat?.env?.CODEX_WEBUI_EFFORT });
  const wr = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
  ok(/if \(msg\.type === 'set-effort'\) \{[\s\S]{0,400}?effort = msg\.effort \|\| '';/.test(wr) && wr.split('const level = as.effort || ').length === 2 && /request\('turn\/start', \{[\s\S]{0,700}?effort: level \|\| undefined,/.test(wr),
    'the wrapper takes the switched level as sent (no list of its own) and hands it to the next turn/start', null);
}
console.log('⑪ the accounts module names the homes by the spawn\'s own rule (a real AccountManager)');
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const quiet = (fn) => { const w = console.warn, l = console.log; console.warn = () => { }; console.log = () => { }; try { return fn(); } finally { console.warn = w; console.log = l; } };
  const adir = path.join(ROOT, 'accounts-data'); fs.mkdirSync(adir, { recursive: true });
  const am = quiet(() => new AccountManager({ dataDir: adir }));
  const x = quiet(() => am.createCodexSubscription({ name: 'X' })).id;
  const all = am.cliHomes('codex'), one = am.cliHomes('codex', x), sub = am.cliHomes('codex', 'subscription'), claude = am.cliHomes('claude');
  ok(J(all.map((h) => h.key)) === J(['machine', x]) && all[0].dir === process.env.CODEX_HOME && one && one.dir === path.join(adir, 'codex-subs', x) && sub && sub.key === 'machine' && Array.isArray(claude) && claude.length === 0 && am.cliHomes('codex', 'no-such') === null,
    `cliHomes: the default home (the descriptor's sharedHome) + each codex account's own folder (data/codex-subs/<id>, the spawn's _acctDir); «subscription» the default; a harness without such homes: none (${J(all.map((h) => h.key))})`, { all: all.map((h) => h.key) });
}
const AUR = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
ok(/h\.modelHomes\.attach\(\{ dataDir: path\.join\(rootDir, 'data'\), homes: \(\) => \(typeof accounts\.cliHomes === 'function' \? accounts\.cliHomes\(h\.id\) : \[\]\)/.test(AUR) && /writer: \(\) => require\('\.\.\/store-writer\.js'\)\.storeWriter\(\), remoteFs: \(\) => \(app\.locals && typeof app\.locals\.getRemoteFs === 'function' \? app\.locals\.getRemoteFs\(\) : null\) \}\);/.test(AUR) && !/store-writer/.test(fs.readFileSync(path.join(REPO, RREL), 'utf8').replace(/\/\/.*$/gm, '')) && /const catalogOfHome = \(h, home\) => \{ const L = home \? homeLists\(h\) : null; const own = L \? L\.listFor\(home\) : null;/.test(AUR) && /registerProviderModelRoutes\(app, \{ accounts, providers, activeSessions, catalogOf: catalogOfHome,/.test(AUR) && /provide\(\{ catalogOf: catalogOfHome \}\)/.test(AUR) && !/=== 'codex'/.test(AUR),   // r14916: the ONE named function, handed to the provider menus and to the open spec's levels
  'the hub\'s wiring: every harness whose descriptor declares modelHomes is attached to the accounts\' homes and handed the hub\'s ONE remote reader (B-0444\'s second unit), and the catalog read asks its listFor — no harness id named', null);
console.log('⑫ M1 — a row of the release\'s seen list stays in every home\'s list and the join, the lowest');
{
  const legacyLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'codex-models-seen.json'), J([{ id: 'zz-retired', label: 'RETIRED (the release list)', efforts: ['low'], multiAgentEffort: '' }, { id: OLD, label: 'OLD BY THE RELEASE LIST', efforts: ['low'], multiAgentEffort: '' }]));
    const h = await hub(mod, tag);
    const a = await h.get('session=s-a'), m = await h.get('session=s-none'), j = await h.get('backend=codex&account=');
    await h.close();
    return { a, m, j };
  };
  const real = await legacyLeg(CM, 'legacy'), red = await legacyLeg(M1RED, 'legacy-red');
  ok(ids(real.a).includes('zz-retired') && ids(real.m).includes('zz-retired') && ids(real.j).includes('zz-retired'), `a row of the RELEASE's seen list no home's cache lists stays offered — an account's conversation (${ids(real.a).includes('zz-retired')}), the default home's (${ids(real.m).includes('zz-retired')}), the join (${ids(real.j).includes('zz-retired')})`, { a: ids(real.a) });
  ok(!/RELEASE LIST/.test(rowOf(real.a, OLD)?.label || '') && !/RELEASE LIST/.test(rowOf(real.j, OLD)?.label || ''), `the lowest: a row a home really read decides over the release's («${rowOf(real.a, OLD)?.label}»)`, null);
  ok(!ids(red.a).includes('zz-retired') && ids(red.m).includes('zz-retired'), `RED (cc7ed98ad — the release's list seeded the default home alone): the account's conversation LOST the row (${ids(red.a).includes('zz-retired')}) — something left a menu`, { a: ids(red.a) });
}
console.log('⑬ M2 — a seen list whose read never settles holds no menu');
{
  const hangLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json'); fs.writeFileSync(sf, J([{ id: 'zz-late', label: 'LATE', efforts: [], multiAgentEffort: '' }]));
    HANG.add(sf);
    const h = await hub(mod, tag, { bound: 300 });
    const t0 = Date.now(); const a = await h.get('session=s-a', 1200); const ms = Date.now() - t0;   // the bound is 300 ms: a reply that waits past four of them never came by the bound
    await h.close(); HANG.delete(sf);
    return { a, ms };
  };
  const real = await hangLeg(CM, 'hang'), red = await hangLeg(M2RED, 'hang-red');
  ok(!real.a.timedOut && real.a.status === 200 && ids(real.a).includes(NEW), `a seen list whose read NEVER settles: the menu answers within the bound (${real.ms} ms, its home's list) — the seen list an aid, never a gate`, { ms: real.ms });
  ok(red.a.timedOut === true, `RED (cc7ed98ad — the seen read awaited with no bound): the reply never came (${red.ms} ms, timed out by the leg)`, { ms: red.ms });
}
console.log('⑭ S5 — an unchanged cache that does not parse is not read again; S3 — each case its own words');
{
  const h = await hub(CM, 'torn-once');
  const tornPath = path.join(ROOT, 'codex-subs', 'acc-torn', 'models_cache.json');
  wholeReads.length = 0;
  await h.get('session=s-torn'); await h.get('session=s-torn'); await h.get('session=s-torn');
  await new Promise((z) => setTimeout(z, 150));
  const reads = wholeReads.filter((p) => p === tornPath).length;   // read WHOLE once; a stat alone after, the file unchanged
  const good = await h.get('session=s-a');
  write('acc-a', '{"client_version": "0.10.9", "models": [ {');
  await h.get('session=s-a'); await new Promise((z) => setTimeout(z, 150));
  const said = h.said.slice();
  await h.close();
  resetHomes();
  ok(reads === 1, `a cache that does not parse is read WHOLE only when the file moved — ${reads} whole read over three asks (a stat each after it)`, { reads });
  const tornWords = said.find((x) => /acc-torn/.test(x)) || '', keptWords = said.find((x) => /account acc-a/.test(x)) || '', absentWords = said.find((x) => /acc-c/.test(x)) || '';
  ok(/does not parse — its menus list the join/.test(tornWords) && /does not parse — its last good list stands/.test(keptWords) && !/join/.test(keptWords) && /is absent — its menus list the join/.test(absentWords) && ids(good).includes(NEW),
    `each case its own words — none good: «${tornWords}»; a last good list: «${keptWords}»`, said);
}
console.log('⑮ r11616 — the seen file is never written before its own read has landed; then ONE write, the merged state');
{
  const heldLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json');
    fs.writeFileSync(sf, J({ v: 2, legacy: [{ id: 'zz-release-row', label: 'RELEASE ROW', efforts: [], multiAgentEffort: '' }], homes: { 'acc-gone': [{ id: 'zz-other-home', label: 'OTHER HOME', efforts: [], multiAgentEffort: '' }] } }));
    let open; HOLD.set(sf, new Promise((z) => { open = z; }));
    const alive = setInterval(() => { }, 50);   // no server holds the loop in this leg (the reader's own timers are unref'd, as in the hub)
    mod._reset();
    mod.attach({ dataDir: d, homes: () => accounts.cliHomes('codex'), notify: () => { }, log: () => { }, writer: WRITER, bound: 60 });
    const before = WRITES.length;
    await mod.ready('acc-a', { dataDir: d });   // the seen read held past its bound: the home's read lands meanwhile, its rows new to this process
    await new Promise((z) => setTimeout(z, 30));
    const early = WRITES.slice(before).filter((w) => w.file === sf).length;
    open(); HOLD.delete(sf);
    await settle(() => WRITES.slice(before).some((w) => w.file === sf), 50);
    await new Promise((z) => setTimeout(z, 30));
    const writes = WRITES.slice(before).filter((w) => w.file === sf);
    clearInterval(alive);
    let last = null; try { last = JSON.parse(writes[writes.length - 1].bytes); } catch { }
    return { early, writes: writes.length, last };
  };
  const has = (rows, id) => Array.isArray(rows) && rows.some((r) => r && r.id === id);
  const real = await heldLeg(CM, 'held'), red = await heldLeg(M3RED, 'held-red');
  const L = real.last || {};
  ok(real.early === 0, `the seen read held, a home's read landed: the writer asked NOTHING (${real.early} writes asked before the landing)`, real);
  ok(real.writes === 1 && has(L.legacy, 'zz-release-row') && has(L.homes && L.homes['acc-gone'], 'zz-other-home') && has(L.homes && L.homes['acc-a'], NEW),
    `the read landed: ONE write, the merged state — the release's rows, another home's rows and the new home's (${real.writes} write(s))`, L);
  const R = red.last || {};
  ok(red.early >= 1 && !has(R.legacy, 'zz-release-row') && !has(R.homes && R.homes['acc-gone'], 'zz-other-home'),
    `RED (5372cecc3 — the write not waiting for the read): written while the read was held, the release's rows and the other home's lost on disk (${red.early} early)`, R);
  const failLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json');
    fs.writeFileSync(sf, J({ v: 2, legacy: [{ id: 'zz-release-row', label: 'RELEASE ROW', efforts: [], multiAgentEffort: '' }], homes: {} }));
    FAIL.add(sf);
    const alive = setInterval(() => { }, 50);
    mod._reset();
    mod.attach({ dataDir: d, homes: () => accounts.cliHomes('codex'), notify: () => { }, log: () => { }, writer: WRITER, bound: 60 });
    const before = WRITES.length;
    await mod.ready('acc-a', { dataDir: d });
    await new Promise((z) => setTimeout(z, 30));
    FAIL.delete(sf); clearInterval(alive);
    const own = (mod.listFor('acc-a') || []).map((m) => m.id);
    return { writes: WRITES.slice(before).filter((w) => w.file === sf).length, own };
  };
  const failed = await failLeg(CM, 'failed'), failedRed = await failLeg(M4RED, 'failed-red');
  ok(failed.writes === 0 && failed.own.includes(NEW), `a seen read that FAILED (EIO: the file there, its bytes not had) is no landing: the file NOT written over (${failed.writes} writes), the home's list still answered`, failed);
  ok(failedRed.writes >= 1, `RED (a failed read counted as landed): the file written over with rows it was never had (${failedRed.writes} write(s))`, failedRed);
}
console.log('⑯ r11618 F3 — the seen bound is paid ONCE; the late landing joins its rows, ONE push');
{
  const SEEN_BOUND = 300;   // the bound this leg hands the reader (attach's `bound`): every span below is judged against it
  const onceLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json'); fs.writeFileSync(sf, J([{ id: 'zz-late', label: 'LATE', efforts: [], multiAgentEffort: '' }]));
    let open; HOLD.set(sf, new Promise((z) => { open = z; }));
    const h = await hub(mod, tag, { bound: SEEN_BOUND });
    const timed = async (q) => { const t0 = Date.now(); const a = await h.get(q, 3000); return { a, ms: Date.now() - t0 }; };
    const first = await timed('session=s-a'), second = await timed('session=s-a'), fall = await timed('session=s-empty');
    const pushesBefore = h.pushes.length;
    open(); HOLD.delete(sf);
    await settle(() => h.pushes.length > pushesBefore, 100);
    await new Promise((z) => setTimeout(z, 50));
    const after = await h.get('session=s-a');
    const pushes = h.pushes.length - pushesBefore;
    await h.close();
    return { first, second, fall, after, pushes };
  };
  const real = await onceLeg(CM, 'once'), red = await onceLeg(F3RED, 'once-red');
  ok(real.second.ms < SEEN_BOUND && real.fall.ms < SEEN_BOUND && !ids(real.second.a).includes('zz-late'),
    `the seen read hanging: the bound paid by the first ask alone (${real.first.ms} ms); a second ask answered at once (${real.second.ms} ms), and an ask that falls to the join pays no bound (${real.fall.ms} ms)`, { first: real.first.ms, second: real.second.ms, fall: real.fall.ms });
  ok(ids(real.after).includes('zz-late') && real.pushes === 1, `the late landing: its rows join the lists and ONE push arrives (${real.pushes})`, { pushes: real.pushes, ids: ids(real.after) });
  ok(red.second.ms >= SEEN_BOUND && red.fall.ms >= 2 * SEEN_BOUND, `RED (5372cecc3 — the seen bound paid by every ask): a second ask waited ${red.second.ms} ms, the fall to the join ${red.fall.ms} ms (twice)`, { second: red.second.ms, fall: red.fall.ms });
}
console.log('⑰ r11618 F4 — a conversation whose account was removed: no home can be told, the JOIN answers');
{
  const goneLeg = async (pmr, tag) => { const h = await hub(CM, tag, { pmr }); const a = await h.get('session=s-gone'); await h.close(); return a; };
  const real = await goneLeg(PMR, 'gone'), red = await goneLeg(F4RED, 'gone-red');
  ok(real.status === 200 && ids(real).includes(NEW) && ids(real).includes(OLD), `its account removed: the JOIN — the model only an account's CLI listed is offered (${ids(real).join(', ')})`, ids(real));
  ok(!ids(red).includes(NEW) && ids(red).includes(OLD), `RED (5372cecc3 — the default home's list): ${ids(red).join(', ')}`, ids(red));
}

console.log('⑱ r11671 S3 — a seen file past its bound is never written over; a write asked before any data folder is known waits for the read');
{
  const boundLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json');
    fs.writeFileSync(sf, '[' + ' '.repeat(4 * 1024 * 1024) + ']');   // past its 4 MiB bound: never read
    const alive = setInterval(() => { }, 50);
    mod._reset();
    mod.attach({ dataDir: d, homes: () => accounts.cliHomes('codex'), notify: () => { }, log: () => { }, writer: WRITER, bound: 60 });
    const before = WRITES.length;
    await mod.ready('acc-a', { dataDir: d });
    await new Promise((z) => setTimeout(z, 30));
    clearInterval(alive);
    return { writes: WRITES.slice(before).filter((w) => w.file === sf).length, own: (mod.listFor('acc-a') || []).map((m) => m.id) };
  };
  const b = await boundLeg(CM, 'past-bound'), bRed = await boundLeg(S3BOUND, 'past-bound-red');
  ok(b.writes === 0 && b.own.includes(NEW), `a seen file past its bound: not read, and NOT written over (${b.writes} writes) — the home's list still answered`, b);
  ok(bRed.writes >= 1, `RED (a file past its bound counted as landed): written over (${bRed.writes})`, bRed);
  const earlyLeg = async (mod, tag) => {
    const d = path.join(DATA, tag); fs.mkdirSync(d, { recursive: true });
    const sf = path.join(d, 'codex-models-seen.json');
    fs.writeFileSync(sf, J([{ id: 'zz-early-release-row', label: 'EARLY RELEASE ROW', efforts: [], multiAgentEffort: '' }]));
    const alive = setInterval(() => { }, 50);
    mod._reset();
    mod.attach({ homes: () => accounts.cliHomes('codex'), notify: () => { }, log: () => { }, writer: WRITER, bound: 60 });   // no data folder yet
    const before = WRITES.length;
    await mod.ready('acc-a');   // a home read lands: its write is asked with no data folder known
    const early = WRITES.slice(before).length;
    mod.attach({ dataDir: d });
    await mod.ready('acc-a', { dataDir: d });   // the data folder known: the file's read lands
    await new Promise((z) => setTimeout(z, 30));
    clearInterval(alive);
    const writes = WRITES.slice(before).filter((w) => w.file === sf);
    let last = null; try { last = JSON.parse(writes[writes.length - 1].bytes); } catch { }
    return { early, writes: writes.length, last };
  };
  const has = (rows, id) => Array.isArray(rows) && rows.some((r) => r && r.id === id);
  const e = await earlyLeg(CM, 'early'), eRed = await earlyLeg(S3EARLY, 'early-red');
  const L = e.last || {};
  ok(e.early === 0 && e.writes === 1 && has(L.legacy, 'zz-early-release-row') && has(L.homes && L.homes['acc-a'], NEW),
    `a write asked before any data folder is known WAITS for the read: nothing written then, ONE write at the landing — the file's rows and the home's (${e.writes})`, L);
  ok(eRed.writes === 0, `RED (the early write dropped): the home's rows never written at the landing (${eRed.writes} writes)`, eRed);
}
console.log('⑲ B-e670 (主开发 r11927) — a list that states a max larger than the default: both sizes on the row, worded «… default, max …»');
{
  const WIDE = 'zz-wide-model', ONE = 'zz-one-figure', SAME = 'zz-same-max';
  write('acc-a', cache('0.177.3', '2026-12-13T00:00:00Z', [model(WIDE, [level('low', 'a low level')], { max_context_window: 872000 }),
    model(ONE, [level('low', 'a low level')]), model(SAME, [level('low', 'a low level')], { max_context_window: 272000 })]));
  const h = await hub(CM, 'e670'); const a = await h.get('session=s-a'); await h.close();
  const red = await hub(E670RED, 'e670-red'); const ra = await red.get('session=s-a'); await red.close();
  resetHomes();
  const VW = await import(pathToFileURL(path.join(REPO, 'src/lib/value-words.js')).href);
  const dictOf = async (lang) => (lang === 'en' ? {} : (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${lang}.js`)).href)).default);
  const tOf = (d) => (k, prm) => String(Object.prototype.hasOwnProperty.call(d, k) ? d[k] : k).replace(/\{(\w+)\}/g, (all, n) => (prm && n in prm ? String(prm[n]) : all));
  const words = {};
  for (const lang of ['en', 'zh', 'ja']) { const t = tOf(await dictOf(lang)); words[lang] = [WIDE, ONE, SAME].map((id) => VW.modelLabelWords(rowOf(a, id), t)); }
  const w = rowOf(a, WIDE), one = rowOf(a, ONE), same = rowOf(a, SAME);
  ok(J(w && w.window) === J({ size: '272k', max: '872k' }) && w.label === 'ZZ-WIDE-MODEL (272k)' && one && !('window' in one) && same && !('window' in same),
    `the row carries both sizes where the list states a max LARGER than the default, its label as it was; one figure, or a max no larger: nothing changes (${J({ w, one, same })})`);
  ok(J(words) === J({ en: ['ZZ-WIDE-MODEL (272k default, max 872k)', 'ZZ-ONE-FIGURE (272k)', 'ZZ-SAME-MAX (272k)'],
    zh: ['ZZ-WIDE-MODEL (默认 272k，最大 872k)', 'ZZ-ONE-FIGURE (272k)', 'ZZ-SAME-MAX (272k)'],
    ja: ['ZZ-WIDE-MODEL (デフォルト 272k、最大 872k)', 'ZZ-ONE-FIGURE (272k)', 'ZZ-SAME-MAX (272k)'] }) && !/up to/i.test(words.en[0]),
    `the pickers' one wording function says the list's two facts in the three languages and promises nothing (never «up to») (${J(words)})`);
  const rw = rowOf(ra, WIDE);
  ok(rw && !('window' in rw) && VW.modelLabelWords(rw, tOf({})) === 'ZZ-WIDE-MODEL (272k)', `RED (the release's row, the default alone): the larger figure never reaches a picker (${J(rw)})`);
}
console.log('⑳ B-0444\'s second unit (主开发 r12253 item 7) — a paired machine\'s Codex conversation reads THAT machine\'s own list');
{
  // A STAND-IN of the hub's RemoteFs (src/remote-fs.js readText(host, path, max) → {content}; a file not there throws file_not_there, as it does)
  const REMOTE = new Map(), reads = [];
  let gate = null;   // a read held until the leg opens it (the first read past its bound)
  const remote = { readText: async (host, p) => { reads.push(`${host}|${p}`); if (gate) await gate.p; if (host === 'dev-2') await new Promise((z) => setTimeout(z, 40));   // a read takes its time (a real machine answers over a socket, never within the ask's own turn)
    const t = REMOTE.get(`${host}|${p}`); if (t === undefined) throw Object.assign(new Error(`${p}: no such file yet`), { code: 'file_not_there' }); return { path: p, content: t, size: t.length }; } };
  const RNEW = 'zz-remote-model', RNEW2 = 'zz-remote-later', RLEVEL = 'zz-remote-level';
  const devList = (extra = []) => cache('0.12.0', '2026-12-10T00:00:00Z', [model(RNEW, [level('low', 'a low level'), level(RLEVEL, 'a remote level (made up)')]), ...extra]);
  REMOTE.set('dev-1|~/.codex/models_cache.json', devList());   // a paired device: its reader expands «~»
  REMOTE.set('ssh-1|.codex/models_cache.json', devList());     // an ssh host: its shell starts in the home (a quoted «~» never expands)
  for (const [id, host] of [['s-dev', 'dev-1'], ['s-ssh', 'ssh-1'], ['s-nothere', 'dev-none'], ['s-dev2', 'dev-2'], ['s-dev3', 'dev-3'], ['s-dev4', 'dev-4']]) sessions.set(id, { backend: 'codex', host });
  const scene = async (CMx, tag, pmr = PMR) => {
    const h = await hub(CMx, tag, { remote, pmr });
    const d = await h.get('session=s-dev'), sh = await h.get('session=s-ssh'), nn = await h.get('session=s-nothere'), dl = await h.get('backend=codex&account=&host=dev-1');   // the dialog asks with its account field (here none chosen)
    const n0 = reads.length; const d2 = await h.get('session=s-dev'); const again = reads.length - n0;
    await h.close();
    return { d, sh, nn, dl, d2, again, said: h.said };
  };
  const g = await scene(CM, 'remote');
  const rr = rowOf(g.d, RNEW);
  ok(ids(g.d).includes(RNEW) && !ids(g.d).includes(OLD) && !!rr && (rr.efforts || []).includes(RLEVEL) && !!(rr.effortHints && rr.effortHints[RLEVEL]),
    `THE LAW: a paired device's Codex conversation is offered THAT machine's list WHOLE — ${RNEW} with its level ${RLEVEL} and its hint, not this hub's rows (${ids(g.d).join(', ')})`, g.d.body);
  ok(ids(g.sh).includes(RNEW), `an ssh host's list is reached by the name its shell reads from its home (${ids(g.sh).join(', ')})`, g.sh.body);
  ok(ids(g.dl).includes(RNEW), `the New Session dialog's machine (host=) reads the same machine's list (${ids(g.dl).join(', ')})`, g.dl.body);
  const nr = rowOf(g.nn, OLD);
  ok(!ids(g.nn).includes(RNEW) && !!nr && !('efforts' in nr) && g.said.filter((m) => /machine dev-none: its Codex models list was not read \(no-cache\)/.test(m)).length === 1,
    `a machine with no list of its own answers this hub's rows as before (bare ids), said ONCE by the machine's id (${ids(g.nn).join(', ')})`, { nn: g.nn.body, said: g.said });
  ok(g.again === 0 && ids(g.d2).includes(RNEW), `within its span a second ask reads nothing of the machine (${g.again} read(s)) and answers the kept list`, { again: g.again });
  // RED 1: the machine's list cut down as this hub's rows are (remoteRows) — its levels and hints dropped
  const PMR_WHOLE = MK.load(PMR_REL, anchored(PMR_SRC, "models: host && !own ? CMC.remoteRows(m.models) : m.models", "models: host ? CMC.remoteRows(m.models) : m.models", 'the machine\'s list cut to bare ids'), 'remote-list-bare');
  const r1 = await scene(CM, 'remote-red1', PMR_WHOLE);
  const r1r = rowOf(r1.d, RNEW);
  ok(!!r1r && !('efforts' in r1r), `RED (the machine's list through remoteRows, in a copy): its row comes bare — the level ${RLEVEL} never reaches the menu (${J(r1r)})`);
  // RED 2: one name only — an ssh host's list never reached
  const ONE_NAME = MK.load(RREL, anchored(RSRC, "const HOST_PATHS = ['~/.codex/' + CACHE_NAME, '.codex/' + CACHE_NAME];", "const HOST_PATHS = ['~/.codex/' + CACHE_NAME];", 'one name only'), 'remote-one-name');
  const r2 = await scene(ONE_NAME, 'remote-red2');
  ok(!ids(r2.sh).includes(RNEW) && ids(r2.d).includes(RNEW), `RED (the «~» name alone, in a copy): the ssh host's conversation never reaches its own list (${ids(r2.sh).join(', ')})`);
  // THE SPAN AND THE PUSH: past its span the kept list answers at once and ONE re-read goes behind it; a changed list is pushed
  {
    const h = await hub(CM, 'remote-span', { remote, hostFresh: 1 });
    REMOTE.set('dev-2|~/.codex/models_cache.json', devList());
    const a = await h.get('session=s-dev2');
    REMOTE.set('dev-2|~/.codex/models_cache.json', devList([model(RNEW2, [level('low', 'a low level')])]));
    await new Promise((z) => setTimeout(z, 5));
    const p0 = h.pushes.length, b = await h.get('session=s-dev2');
    const pushed = await settle(() => h.pushes.length > p0);
    const c = await h.get('session=s-dev2');
    await h.close();
    ok(ids(a).includes(RNEW) && !ids(b).includes(RNEW2) && pushed && ids(c).includes(RNEW2),
      `past its span: the kept list answers at once (${ids(b).join(', ')}), the re-read behind it pushes the change, the next ask has ${RNEW2} (${ids(c).join(', ')})`, { a: ids(a), b: ids(b), c: ids(c), pushed });
  }
  // THE FIRST READ PAST ITS BOUND: the answer is today's (the hub's rows) within the bound, the push follows the landing
  const late = async (CMx, tag) => {
    REMOTE.set('dev-3|~/.codex/models_cache.json', devList());
    let open = null; gate = { p: new Promise((z) => { open = z; }) };
    const h = await hub(CMx, tag, { remote, bound: 150 });
    const t0 = Date.now(), a = await h.get('session=s-dev3'), ms = Date.now() - t0;
    const p0 = h.pushes.length;   // only a push after the release counts (a home's own push before it judges nothing here)
    open(); gate = null;
    // THE LANDING ITSELF is awaited (the module's own list for the machine), then the push is read: the module pushes in the landing's
    // own step (src/harnesses/codex-models.js hostRead), so a push that has not come by then never comes — no poll for an absence
    const landed = await settle(() => !!CMx.hostListFor('dev-3'));
    const pushed = landed && h.pushes.length > p0;
    const b = await h.get('session=s-dev3');
    await h.close();
    return { a, b, ms, pushed, landed };
  };
  const lt = await late(CM, 'remote-late');
  ok(!lt.a.timedOut && !ids(lt.a).includes(RNEW) && lt.pushed && ids(lt.b).includes(RNEW),
    `a first read held past its bound: answered within it with this hub's rows (${lt.ms} ms), the push follows the landing, the next ask has the machine's list`, { a: ids(lt.a), b: ids(lt.b), pushed: lt.pushed });
  // r12387 (1): A FIRST READ THAT NEVER COMES BACK (a machine that does not answer): the first ask waits its bound ONCE; the next ask, the
  // read still out, answers at once with this hub's rows — never the whole bound again (judged by each ask's own deadline)
  const hang = async (CMx, tag) => {
    let open = null; gate = { p: new Promise((z) => { open = z; }) };
    const h = await hub(CMx, tag, { remote, bound: 700 });
    const a = await h.get('session=s-dev4', 8000);
    const b = await h.get('session=s-dev4', 350);   // answered within 350 ms, or it waited the 700 ms bound again
    open(); gate = null;
    await h.close();
    return { a, b };
  };
  const hg = await hang(CM, 'remote-hang');
  ok(!hg.a.timedOut && !hg.b.timedOut && ids(hg.b).includes(OLD) && !ids(hg.b).includes(RNEW),
    'a first read that never comes back: the first ask waits its bound once, the second answers AT ONCE with this hub\'s rows (r12387 (1))', { a: !hg.a.timedOut, b: !hg.b.timedOut });
  const AGAIN = MK.load(RREL, anchored(RSRC, "  if (st && st.reading && st.waitedOut && theirs) return;", "  if (false) return;", 'an ask meeting a read already waited out'), 'remote-wait-again');
  const hr = await hang(AGAIN, 'remote-hang-red');
  ok(!hr.a.timedOut && hr.b.timedOut === true, 'RED (an ask meeting a read already waited out waits again, in a copy): the second ask waits the whole bound again — its 350 ms deadline passes', { b: hr.b.timedOut === true });
  const NO_PUSH = MK.load(RREL, anchored(RSRC, "  if (!landed) { const s2 = HOSTS.get(key); if (s2) s2.waitedOut = true; }\n", "", 'the late first read not marked'), 'remote-late-silent');
  const lr = await late(NO_PUSH, 'remote-late-red');
  ok(lr.landed && !lr.pushed, 'RED (a late first read not marked, in a copy): it LANDED and its landing pushed nothing — an open menu keeps this hub\'s rows until it is asked again', { landed: lr.landed, pushed: lr.pushed });
}
for (const x of copiesCensus(MK.files, MK.dir, REPO, { minCopies: 3, label: '' })) ok(x.pass, x.name, x.detail);
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
