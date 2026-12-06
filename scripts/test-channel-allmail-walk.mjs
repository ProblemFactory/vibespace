#!/usr/bin/env node
// test-channel-allmail-walk — B-5ab4 unit 3, C2 + C4c (lane lg-providers, 主开发 r9316 / r9356): THE ALL-MAIL WALK LANDS COLD.
// A PERSON's press on a mail account («Fetch all earlier mail», the owner's own) lists every earlier thread of the mailbox, names
// each ONCE (its FIRST message: so the older mail's list is ordered by when each thread BEGAN, r9356 fork 2) and lands the named ones
// in the account's cold archive — up to 2 048 a landing, collected across listing pages (fork 1); the record's check and the walk's
// cursor are written only after the landing's manifest is durable. FAST, in-process: the REAL channels engine over a STAND-IN mail
// adapter (its two reads: a page of the mailbox's thread ids, a thread's name) and the REAL cold store in this suite's own folder; the
// Gmail adapter's own two reads over a stubbed fetch. No real account, no vendor call, no network. The engine's next look is injected
// (`walkLater`): the suite advances the engine's clock by each look's wait and awaits it, so a walk of many minutes runs at once.
// THE LEGS, each with its RED (a copy of the product with ONE named edit, written outside the tree):
//   ⓪ Gmail's two reads: the whole mailbox by its own query (ids only, the vendor's next page); a refused page token typed; a thread
//     named from its FIRST message, never cached; its first message gone: the thread read, its EARLIEST remaining date (r9356 fork 2)
//   ① who presses: the owner only; an account whose mailbox identity is not known is refused by name and nothing starts (r9356 (4))
//   ② nothing starts by itself: a hub where nobody pressed stays dark — the cold store not started, no archive folder (r9356 (4))
//   ③ the walk: every earlier thread named once, the hot ones never; landings of up to 2 048 across pages; the check, the cursor, the
//     archive's bytes on the record (equal to the segments on disk); each thread under its first message's date
//   ④ a second walk adds nothing
//   ⑤ a stop at each of the FOUR points (before the segment is durable; the segment, not its manifest; the manifest, not the record;
//     after the record): a new process goes on — every thread exactly once, none lost
//   ⑥ a torn segment is listed again
//   ⑦ the share's ceiling; a person first (the live work goes ahead, a person's own pass is served inside the walk's minute)
//   ⑧ the manifest's byte bound: named, and the walk ENDS there by name, nothing dropped
//   ⑨ an account's removal keeps its archive — the files stay, the sentence says so with its size (r9356 (5))
//   ⑩ the card's words (C4c): the rate from held numbers and no total, «ordered by when each thread began», each state by name
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const FACT_MS = 20000;
const harness = (what) => ok(false, `the suite waited ${FACT_MS} ms for ${what} — it never came (a harness line, never a leg's verdict)`);
const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((z) => setImmediate(z)); };

const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const CF = require(path.join(REPO, 'src/channel-cold-format.js'));
const CW = require(path.join(REPO, 'src/cold-walk.js'));
const CC = require(path.join(REPO, 'src/channel-caps.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const { makeRecord, makeConversation } = require(path.join(REPO, 'src/channel-record.js'));
const gmail = require(path.join(REPO, 'src/channels/gmail.js'));
const ROOT = scratch('chan-allmail-walk');
fs.rmSync(ROOT, { recursive: true, force: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const MUTE = mutantCopies('chan-allmail-walk', REPO);
const ENGINE_SRC = engineSource(REPO);
const GB = 1024 * 1024 * 1024;
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const T0 = Date.UTC(2026, 10, 1);
const ACCT = 'mw';
// ⏱ EACH LEG's COST: a leg header (a circled number) closes the leg before it with its milliseconds — printed, never judged
{ const log0 = console.log; let at = Date.now(), leg = 'the start'; console.log = (...a) => { const s = String(a[0] == null ? '' : a[0]); if (/^[①-⑳⓪]/.test(s)) { log0(`  ⏱ ${leg}: ${Date.now() - at} ms`); at = Date.now(); leg = s.slice(0, 1); } log0(...a); }; }

/** a thread id in the vendor's own minted shape (16 hex, as Gmail's) — made up, never a real mailbox's */
const tid = (i) => (0x18c4a00000000000n + BigInt(i)).toString(16);
/** THE STAND-IN MAILBOX: `n` threads, newest first (the listing's order), each BEGAN an hour before the next newer one; the first `hot`
 *  are the account's live list (born hot by the pass); pages of `page` ids, the vendor's next page token an offset */
function mailWorld({ n = 260, hot = 3, page = 100 } = {}) {
  const threads = Array.from({ length: n }, (_, i) => ({ id: tid(i), title: `Made-up thread ${i}`, from: i % 2 ? 'userW' : 'userN', began: T0 - 86400e3 - i * 3600e3 }));
  return { threads, byId: new Map(threads.map((t) => [t.id, t])), hot, page, pages: [], named: [], spent: [], refuse: new Set(), gone: new Set(), failNext: [], nameFail: null, gate: null, atGate: 0, listed: 0, authState: null };
}
function mailMod(world) {
  return {
    kind: 'mfk',
    caps: { ...fake.fakePoll.caps, receive: 'poll', olderHistory: 'none', walk: 'all-mail', budget: { unit: 'quota-unit', default: 3000, settingKey: null, metered: true } },
    create(record, deps) {
      const meter = (u) => { world.spent.push({ at: world.clock ? world.clock() : 0, units: u }); if (deps.meter) deps.meter(u); };
      return {
        auth: { async state() { return world.authState || { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { if (world.gate) { world.atGate++; await world.gate; } if (deps.meter) deps.meter(10); world.listed++; return { conversations: world.threads.slice(0, world.hot).map((t) => makeConversation({ id: t.id, vendorId: t.id, title: t.title, kind: 'group', participants: t.from, lastAt: t.began + 60e3 })), cursor: null, complete: true }; },
        async convCaps() { if (deps.meter) deps.meter(1); return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        // a live thread's first read: ONE message (its anchor) — the live work then owes nothing, as on a hub that has read its list
        async history(id, { anchor = null } = {}) {
          if (world.gate) { world.atGate++; await world.gate; }
          if (deps.meter) deps.meter(1);
          const t = world.byId.get(id);
          if (!t || anchor) return { records: [], anchor, reachedAnchor: true, complete: true };
          const m = makeRecord({ adapterId: record.id, convId: id, vendorId: `${id}-m1`, at: t.began + 60e3, author: { id: 'userw', name: 'userW', isSelf: false, isBot: false }, text: `${t.title}, its newest message (made up)`, mentions: [], attachments: [], replyTo: null, threadKey: id, raw: {} });
          return { records: [m], anchor: `${id}-m1`, reachedAnchor: true, complete: true };
        },
        // the all-mail walk's two reads (src/channels/gmail.js allMailPage / nameThread), metered in the vendor's own units
        async allMailPage({ cursor = null, limit = 100 } = {}) {
          meter(10); world.pages.push(cursor);
          const f = world.failNext.shift();
          if (f) throw new CH.ChannelError(f.code, f.words || 'refused', { retryable: true, detail: f.detail || {} });
          if (cursor && world.refuse.has(cursor)) throw new CH.ChannelError('vendor-error', 'Invalid pageToken', { retryable: false, detail: { status: 400, cursorRefused: true } });
          const at = cursor ? Number(String(cursor).slice(4)) : 0, size = Math.min(world.page, Number(limit) || 100);
          return { ids: world.threads.slice(at, at + size).map((t) => t.id), next: at + size < world.threads.length ? `tok-${at + size}` : null };
        },
        async nameThread(id) {
          meter(20); world.named.push(id);
          const f = world.nameFail && world.nameFail(id, world.named.length);
          if (f) throw f;
          if (world.gone.has(id)) throw new CH.ChannelError('not-found', 'that thread is gone');
          const t = world.byId.get(id);
          return { id, title: t.title, participants: t.from, lastAt: t.began };
        },
      };
    },
  };
}
const row = (id, kind, extra = {}) => ({ id, kind, label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null, ...extra });
const OWN = { email: 'userl@example.invalid' };
const mailRow = (id, extra = {}) => row(id, 'mfk', { identity: { ...OWN }, linkedAt: T0 - 400 * 86400e3, ...extra });
const coldDir = (dir, acct = ACCT) => path.join(dir, 'channels', safeSeg(acct), 'cold');
/** every archive folder under a data folder (none on a dark hub) */
const coldFolders = (dir) => { const base = path.join(dir, 'channels'); try { return fs.readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory() && fs.existsSync(path.join(base, e.name, 'cold'))).map((e) => e.name); } catch { return []; } };
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
/** THE ARCHIVE AS THE DISK HOLDS IT: the manifest, every segment it names read whole (a torn one skipped and named), the ids landed */
function archiveOnDisk(dir, acct = ACCT) {
  const folder = coldDir(dir, acct);
  let man = null;
  try { man = JSON.parse(fs.readFileSync(path.join(folder, 'manifest.json'), 'utf8')); } catch { return { man: null, ids: [], lines: [], bytes: 0, files: fs.existsSync(folder) ? fs.readdirSync(folder).sort() : [], torn: [] }; }
  const ids = [], lines = [], torn = [];
  let bytes = 0;
  for (const s of man.segs || []) {
    const f = path.join(folder, `seg-${String(s.seg).padStart(6, '0')}.vsc`);
    let b;
    try { b = fs.readFileSync(f); } catch { torn.push(s.seg); continue; }
    bytes += b.length;
    const p = CF.parse(new Uint8Array(b), {}, { sum: sha1 });
    for (const l of p.threads) { ids.push(l.id); lines.push(l); }
  }
  return { man, ids, lines, bytes, files: fs.readdirSync(folder).sort(), torn };
}
const sameSet = (a, b) => a.length === b.length && new Set(a).size === a.length && b.every((x) => new Set(a).has(x));
const engines = [];
/** A world: the stand-in mailbox, the REAL engine (or a patched copy) over its own data folder, settings `SS`, the injected looks. */
async function mkWorld({ world = null, dataDir = null, rows = null, mod = ENG, SS = null, start = false, pass = true, before = null } = {}) {
  const wd = world || mailWorld();
  const registry = CH.createChannelRegistry(); registry.register(mailMod(wd));
  const dir = dataDir || path.join(ROOT, `w${engines.length + 1}`);
  if (!dataDir) { fs.mkdirSync(path.join(dir, 'channels'), { recursive: true }); fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: rows || [mailRow(ACCT)] })); }
  if (before) before(dir);
  const ss = SS || { 'channels.retention': 'keep', 'channels.walkBudgetSharePct': 50 };
  const clk = { t: T0 };
  const looks = [];
  wd.clock = () => clk.t;
  const eng = mod.create({ dataDir: dir, registry, env: {}, now: () => clk.t, broadcast: () => {}, serverSetting: (k) => ss[k], liveSessions: () => [],
    deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() {} }, log: quiet, censusTimer: () => ({ cancel() {} }),
    walkLater: (id, wait, run) => looks.push({ id, wait, run }), diskRead: () => ({ free: 100 * GB, total: 1000 * GB }) });
  engines.push(eng);
  if (pass) for (let i = 0; i < 5; i++) { await eng.pass(ACCT, { force: true }); const live = eng.store.index.live(); if (wd.threads.slice(0, wd.hot).every((t) => live[`${ACCT}/${t.id}`] && live[`${ACCT}/${t.id}`].anchor)) break; }   // as the step-3A suite: the live list read whole first
  if (start) eng.start();
  const recOf = (id) => eng.adapterRecords().adapters.find((r) => r.id === id);
  const rec = () => recOf(ACCT);
  const walk = (id = ACCT) => { const r = recOf(id); return r && r.coldWalk ? CW.viewOf(CW.readColdWalk(r.coldWalk)) : null; };
  return { eng, world: wd, SS: ss, clk, looks, dir, rec, recOf, walk, row: (id = ACCT) => (eng.digest().adapters || []).find((a) => a.id === id) };
}
const mkCut = () => { const c = { hit: false }; c.promise = new Promise((z) => { c.fire = () => { c.hit = true; z(); }; }); return c; };
/** Run the looks: each advances the clock by its wait and is awaited (a stop point `cut` ends the drive: its step never returns);
 *  `until` ends it early; ends when the walk is off and no look is owed. */
async function drive(W, { max = 2500, until = null, cut = null } = {}) {
  let n = 0;
  for (; n < max; n++) {
    if (until && until()) break;
    const t0 = Date.now();
    while (!W.looks.length && !(cut && cut.hit) && W.walk() && W.walk().on && Date.now() - t0 < FACT_MS) await new Promise((r) => setImmediate(r));
    if (cut && cut.hit) break;
    if (!W.looks.length) { if (W.walk() && W.walk().on) harness('the walk\'s next look'); break; }
    const l = W.looks.shift();
    W.clk.t += l.wait;
    if (cut) await Promise.race([l.run(), cut.promise]); else await l.run();
    if (cut && cut.hit) break;
  }
  if (n >= max) ok(false, `the suite drove ${max} looks and the walk did not end — a harness line; the walk: ${JSON.stringify(W.walk())}`);
  return n;
}
const engineCopy = (edits, tag) => { let e = ENGINE_SRC; for (const [a, b, what] of edits) e = anchored(e, a, b, what); return MUTE.load('src/server/channels-engine.js', e, `cw-${tag}`); };

try {
// ── ⓪ GMAIL's OWN TWO READS ────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⓪ Gmail\'s two reads: the whole mailbox by its own query, ids only; a thread named from its FIRST message, never cached');
{
  const jsonRes = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
  const hdr = (name, value) => ({ name, value });
  const gm = (mod) => {
    const calls = [];
    const fetchFn = async (url) => {
      const u = new URL(String(url));
      if (u.hostname === 'oauth2.googleapis.com') return jsonRes({ access_token: 'ya', expires_in: 3600 });
      const p = u.pathname.replace(/^\/gmail\/v1\/users\/me/, '');
      calls.push({ p, q: u.searchParams.get('q'), token: u.searchParams.get('pageToken'), max: u.searchParams.get('maxResults') });
      if (p === '/threads') {
        if (u.searchParams.get('pageToken') === 'stale') return jsonRes({ error: { code: 400, message: 'Invalid pageToken' } }, 400);
        return jsonRes({ threads: [{ id: tid(1), snippet: 'made-up', historyId: '7' }, { id: tid(2), snippet: 'made-up', historyId: '7' }], nextPageToken: 'p2' });
      }
      let m;
      if ((m = /^\/messages\/([^/]+)$/.exec(p))) {
        if (m[1] === tid(2)) return jsonRes({ error: { code: 404, message: 'Requested entity was not found.' } }, 404);
        return jsonRes({ id: m[1], threadId: m[1], internalDate: String(T0 - 9e6), labelIds: ['INBOX'], payload: { headers: [hdr('Subject', 'Made-up first subject'), hdr('From', 'userW <userw@example.invalid>')] } });
      }
      if ((m = /^\/threads\/([^/]+)$/.exec(p))) {
        return jsonRes({ id: m[1], historyId: '7', messages: [
          { id: tid(901), threadId: m[1], internalDate: String(T0 - 5e6), labelIds: ['INBOX'], payload: { headers: [hdr('Subject', 'Re: made-up kept'), hdr('From', 'userN <usern@example.invalid>')] } },
          { id: tid(902), threadId: m[1], internalDate: String(T0 - 1e6), labelIds: ['INBOX'], payload: { headers: [hdr('From', 'userW <userw@example.invalid>')] } },
          { id: tid(903), threadId: m[1], internalDate: String(T0 - 2e5), labelIds: ['DRAFT'], payload: { headers: [] } }] });
      }
      return jsonRes({ error: { code: 404, message: `unrouted ${p}` } }, 404);
    };
    let st = {};
    const tok = { token: { access_token: 'ya', expiresAt: T0 + 3600e3, refresh_token: 'r', scopes: [mod.SCOPE], email: OWN.email } };
    const a = mod.create({ id: 'gmail-cw', options: {} }, { now: () => T0, fetch: fetchFn, named: () => false, state: { read: () => st, write: async (x) => { st = { ...st, ...x }; } },
      tokens: { read: () => ({ token: tok.token, why: null }), async write(t) { tok.token = t; }, async clear() {} }, resolveIntegration: () => ({ values: { clientId: 'c', clientSecret: 's' }, why: null }), log: { warn() {}, log() {} } });
    return { a, calls };
  };
  const run = async (mod) => {
    const { a, calls } = gm(mod);
    const page = await a.allMailPage({});
    let stale = null; try { await a.allMailPage({ cursor: 'stale' }); } catch (e) { stale = { code: e.code, refused: !!(e.detail && e.detail.cursorRefused) }; }
    const n0 = calls.length;
    const first = await a.nameThread(tid(1)), again = await a.nameThread(tid(1));
    const reads1 = calls.slice(n0).filter((c) => c.p === `/messages/${tid(1)}`).length;
    const gone = await a.nameThread(tid(2));
    return { page, stale, first, again, reads1, gone, list: calls[0], caps: mod.caps };
  };
  const g = await run(gmail);
  ok(g.caps.walk === 'all-mail' && g.caps.walkWhy === undefined, 'the mail adapter declares its walk by its capability row (`walk: all-mail`) — U2\'s «not here yet» is gone', { walk: g.caps.walk, walkWhy: g.caps.walkWhy });
  ok(g.list && g.list.p === '/threads' && g.list.q === 'in:anywhere -in:spam -in:trash' && g.list.max === '100' && JSON.stringify(g.page) === JSON.stringify({ ids: [tid(1), tid(2)], next: 'p2' }),
    'a page: the WHOLE mailbox by its own query whatever the account\'s scope (an inbox account here), at most 100, ids only and the vendor\'s next page token', { list: g.list, page: g.page });
  ok(!!(g.stale && g.stale.code === 'vendor-error' && g.stale.refused), 'a kept page token the vendor no longer honours is typed in its own word (cursorRefused) — the walk lists from the top again', g.stale);
  ok(g.first.title === 'Made-up first subject' && g.first.participants === 'userW' && g.first.lastAt === T0 - 9e6 && g.reads1 === 2,
    'a thread named from its FIRST message (subject, who began it, its date) — and asked again the second time: the walk\'s name is never cached (a whole mailbox would fill the cache)', { first: g.first, reads: g.reads1 });
  ok(g.gone.title === 'Re: made-up kept' && g.gone.participants === 'userN, userW' && g.gone.lastAt === T0 - 5e6,
    'its first message gone (404): the thread read names it under its EARLIEST remaining message\'s date — not its latest, never its draft (r9356 fork 2: when it began)', g.gone);
  const red = await run(MUTE.load('src/channels/gmail.js', anchored(fs.readFileSync(path.join(REPO, 'src/channels/gmail.js'), 'utf8'), 'const lastAt = keep ? lastMailAt(msgs) : firstMailAt(msgs);', 'const lastAt = lastMailAt(msgs);', 'the walk\'s thread read under its latest date'), 'cw-gmail-latest'));
  ok(red.gone.lastAt === T0 - 1e6, `RED (a copy whose thread read dates the walk's thread by its LATEST message): ${red.gone.lastAt === T0 - 1e6 ? 'its latest message' : red.gone.lastAt} — the older mail's list would not be ordered by when each thread began`, red.gone);
}

// ── ① WHO PRESSES ──────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the press: the owner\'s only; an account whose mailbox identity is not known is refused by name, nothing starts');
const pressScene = async (mod = ENG) => {
  const W = await mkWorld({ mod, rows: [mailRow(ACCT), mailRow('mu', { identity: undefined })] });
  const hub = await W.eng.walkStart(ACCT, 'account', { by: 'hub' }), none = await W.eng.walkStart(ACCT, 'account', {});
  const darkAfterHub = !W.rec().coldWalk && !W.eng.store.cold.stats().started && coldFolders(W.dir).length === 0;
  const unk = await W.eng.walkStart('mu', 'account', { by: 'owner' });
  const darkAfterUnk = !W.recOf('mu').coldWalk && !W.eng.store.cold.stats().started && coldFolders(W.dir).length === 0;
  return { W, hub, none, darkAfterHub, unk, darkAfterUnk };
};
{
  const { W, hub, none, darkAfterHub, unk, darkAfterUnk } = await pressScene();
  ok(hub.ok === false && hub.code === 'forbidden' && none.ok === false && none.code === 'forbidden' && darkAfterHub && W.looks.length === 0, 'a start that is not the owner\'s press (by: hub, by: nobody): refused by name — no record, the cold store not started, no archive folder, no look', { hub: hub.code, none: none.code });
  ok(unk.ok === false && unk.code === 'owner-unknown' && /mailbox identity is not known/.test(unk.error) && darkAfterUnk && W.looks.length === 0, 'r9356 (4): an account whose mailbox identity is NOT KNOWN — refused by name («sign in to it again»), no record, the cold store not started, nothing on disk', unk);
  const conv = await W.eng.walkStart(ACCT, { convId: tid(0) }, { by: 'owner' });
  W.SS['channels.retention'] = 'bounds';
  const bounded = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  W.SS['channels.retention'] = 'keep';
  ok(conv.code === 'not-supported' && bounded.code === 'history-bounded' && !W.rec().coldWalk && !W.eng.store.cold.stats().started, 'a mail thread has no walk of its own (the account\'s press has it); a hub keeping history BOUNDED refuses by name — nothing started', { conv: conv.code, bounded: bounded.code });
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  const again = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  ok(s.ok && s.said === 'started' && W.rec().coldWalk.on === true && W.rec().coldWalk.by === 'owner' && W.eng.store.cold.stats().started === true && W.looks.length === 1 && again.said === 'already' && W.looks.length === 1,
    'the OWNER\'s press: the record of that act on the account (on, by the owner), the cold store started for it, ONE look owed; a second press while on changes nothing', { said: s.said, again: again.said, looks: W.looks.length });
  const stop = await W.eng.walkStop(ACCT, 'account', { by: 'owner' });
  ok(stop.ok && stop.said === 'stopped' && W.walk().on === false && W.walk().phase === 'stopped', 'the owner\'s Stop: the walk off, its record kept (a later press goes on from where it stopped)', W.walk());
}
{
  const red = engineCopy([["    if (!doors.ownerOf(rec)) return { ok: false, code: 'owner-unknown',", "    if (false) return { ok: false, code: 'owner-unknown',", 'a press with no owner check']], 'no-owner');
  const { unk, darkAfterUnk } = await pressScene(red);
  ok(unk.ok === true && !darkAfterUnk, `RED (a copy whose press reads no owner): the owner-unknown account's press ${unk.ok ? 'is accepted and starts the cold store' : 'is refused'} — the leg above would go red`, unk);
}

// ── ② NOTHING STARTS BY ITSELF ─────────────────────────────────────────────────────────────────────────────────────────────
console.log('② nothing starts by itself: at a start (after an update), for an account nobody pressed, for a record no person wrote — the hub stays dark');
const darkScene = async (mod = ENG) => {
  const rows = [mailRow(ACCT), mailRow('m2'), mailRow('mu', { identity: undefined }),
    mailRow('mh', { coldWalk: { v: 1, on: true, by: null, at: T0, phase: 'running', counts: {} } }),   // on, but no person's press wrote it
    mailRow('mf', { coldWalk: { v: 9, on: true, by: 'owner', phase: 'running' } })];   // a shape this release does not read
  const W = await mkWorld({ mod, rows, start: true, pass: false });
  await turns(40);
  const cold = W.looks.filter((l) => String(l.id).startsWith('cold:')).length;
  const out = { started: W.eng.store.cold.stats().started, folders: coldFolders(W.dir), coldLooks: cold, records: rows.map((r) => JSON.stringify(W.recOf(r.id).coldWalk || null) === JSON.stringify(r.coldWalk || null) && !W.recOf(r.id).archive).every(Boolean) };
  W.eng.stop();
  return out;
};
{
  const d = await darkScene();
  ok(d.started === false && d.folders.length === 0 && d.coldLooks === 0 && d.records, 'a hub where nobody pressed — five mail accounts, one with no identity, one marked on by no person, one of another shape — after a START: the cold store NOT started, no archive folder, no walk owed, every record as it was', d);
  const red = engineCopy([['    if (!adapterRecords().adapters.some((r) => isAllMail(r) && (coldArchived(r) || coldWalkOn(r)))) return false;', '    if (!adapterRecords().adapters.some((r) => isAllMail(r))) return false;', 'a start for any mail account']], 'start-any');
  const r = await darkScene(red);
  ok(r.started === true, `RED (a copy that starts the cold store for any mail account): started ${r.started} at a start nobody pressed — the leg above would go red`, r);
}

// ── ③ THE WALK ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the walk: every earlier thread named ONCE, the hot ones never; landings of up to 2 048 across pages; the record after the manifest');
let walked = null;
{
  const world = mailWorld({ n: 2150, hot: 3 });
  const W = await mkWorld({ world });
  const hot = world.threads.slice(0, 3).map((t) => t.id);
  ok(hot.every((id) => W.eng.store.index.has(`${ACCT}/${id}`)), 'FIXTURE: the pass bore the account\'s 3 live threads hot');
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  let atFirst = null;
  await drive(W, { until: () => { const r = W.rec(); if (!atFirst && r.archive && r.archive.next === 1) atFirst = { cursor: r.coldWalk.cursor, landed: r.coldWalk.counts.landed }; return false; } });
  const w = W.walk(), r = W.rec(), d = archiveOnDisk(W.dir);
  const want = world.threads.slice(3).map((t) => t.id);
  ok(s.ok && w.phase === 'done' && w.on === false && world.named.length === 2147 && new Set(world.named).size === 2147 && !world.named.some((id) => hot.includes(id)),
    `every earlier thread NAMED ONCE — ${world.named.length} naming reads for 2 147 threads; the 3 hot ones never named (skipped before any read); the walk DONE`, { walk: w, named: world.named.length, pages: world.pages.length });
  ok(!!d.man && sameSet(d.ids, want) && d.man.segs.length === 2 && d.man.segs[0].rows === 1997 && d.man.segs[1].rows === 150,
    `two landings, collected across listing pages: ${d.man ? d.man.segs.map((x) => x.rows).join(' + ') : 'none'} — the first at the page boundary before 2 048 would pass (20 pages less the 3 hot), the rest at the listing's end; every thread once`, d.man && d.man.segs);
  ok(!!(atFirst && atFirst.cursor === 'tok-2000' && atFirst.landed === 1997), 'THE CURSOR after the first landing: the next page\'s token (tok-2000) — written WITH the landing\'s count, once its manifest is durable', atFirst);
  ok(r.archive.next === 2 && r.archive.bytes === d.bytes && w.counts.landed === 2147 && w.counts.landings === 2 && w.counts.skipped === 3 && w.counts.listed === 2150 && r.coldWalk.cursor === null,
    `THE RECORD: the check 2 (the doors' «an archive exists»), the archive's bytes ${r.archive.bytes} = the segments on disk ${d.bytes} (the format's own size equation, summed at each landing); the counts; no cursor once done`, { archive: r.archive, counts: w.counts });
  ok(d.lines.every((l) => l.lastAt === world.byId.get(l.id).began && l.title === world.byId.get(l.id).title), 'r9356 fork 2: each archived thread stands under the date its FIRST message has — the older mail\'s list is ordered by when each thread began');
  ok(world.pages.length === 22 && world.pages[0] === null && world.pages[21] === 'tok-2100', `22 listing pages, from the first; the vendor's tokens handed back in order`, world.pages.length);
  walked = W;
}

// ── ④ A SECOND WALK ADDS NOTHING ───────────────────────────────────────────────────────────────────────────────────────────
console.log('④ a second walk adds nothing: every listed thread is hot or in the archive — no naming read, no landing');
{
  const W = walked, named0 = W.world.named.length, d0 = archiveOnDisk(W.dir);
  const s = await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W);
  const d = archiveOnDisk(W.dir);
  ok(s.said === 'started' && W.walk().phase === 'done' && W.world.named.length === named0 && !!d.man && !!d0.man && d.man.segs.length === d0.man.segs.length && W.rec().archive.next === 2 && W.walk().counts.skipped === 2150 && W.walk().counts.landings === 0,
    `a press after DONE is a new walk from the first page: it lists all 2 150, names ${W.world.named.length - named0}, lands nothing — the archive and its check as they were`, { named: W.world.named.length - named0, segs: d.man && d.man.segs.length, walk: W.walk() });
}
const noArchiveSkip = () => engineCopy([['          if (store.index.has(`${rec.id}/${id}`) || live || m.threads.some', '          if (store.index.has(`${rec.id}/${id}`) || false || m.threads.some', 'a skip that never reads the archive']], `no-skip-${engines.length}`);
{
  const world = mailWorld({ n: 260 });
  const R = await mkWorld({ world, mod: noArchiveSkip() });
  await R.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(R);
  await R.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(R);
  const d = archiveOnDisk(R.dir);
  ok(world.named.length === 514 && d.ids.length === 514 && new Set(d.ids).size === 257, `RED (a copy whose skip never reads the archive): the second walk names ${world.named.length - 257} again and the archive holds ${d.ids.length} lines for 257 threads — the leg above would go red`, { named: world.named.length, lines: d.ids.length });
}

// ── ⑤ A STOP AT EACH OF THE FOUR POINTS ────────────────────────────────────────────────────────────────────────────────────
console.log('⑤ a stop at each of the four points: a new process goes on — every thread exactly once, none lost');
/** the first process walks until its stop point (its step never returns: the process is gone), then a NEW engine over the same
 *  folder starts (the boot's resume: a walk a person turned on goes on) and walks to its end */
const killScene = async (point, mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const A = await mkWorld({ world, mod });
  const cut = mkCut();
  const cold = A.eng.store.cold, real = cold.land;
  const man = path.join(coldDir(A.dir), 'manifest.json');
  let until = null;
  if (point === 'segment') cold.land = () => { cut.fire(); return new Promise(() => {}); };   // (1) before the segment is durable
  if (point === 'manifest') cold.land = async (a, t) => { const before = fs.existsSync(man) ? fs.readFileSync(man) : null; await real(a, t); if (before) fs.writeFileSync(man, before); else fs.rmSync(man, { force: true }); cut.fire(); return new Promise(() => {}); };   // (2) the segment durable, its manifest not
  if (point === 'record') cold.land = async (a, t) => { await real(a, t); cut.fire(); return new Promise(() => {}); };   // (3) the manifest durable, the record not
  if (point === 'after') { world.nameFail = (id, k) => (k === 120 && !world.failed ? ((world.failed = true), new CH.ChannelError('transport', 'the request was dropped')) : null); until = () => !!(A.rec().archive && A.rec().archive.next === 1); }   // (4) a pause's landing, its record durable — then the stop
  await A.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(A, { cut, until });
  const namedA = world.named.length, recA = JSON.parse(JSON.stringify(A.rec()));
  A.eng.stop();
  const B = await mkWorld({ world, dataDir: A.dir, pass: false, start: true, mod });
  await drive(B);
  const d = archiveOnDisk(B.dir);
  const want = world.threads.slice(3).map((t) => t.id);
  const out = { stopped: cut.hit || !!until, namedA, namedB: world.named.length - namedA, segs: d.man ? d.man.segs.map((x) => `${x.seg}:${x.rows}`) : null, burned: d.man ? d.man.burned : null, files: d.files, ids: d.ids.length, unique: new Set(d.ids).size, whole: sameSet(d.ids, want), lost: want.filter((id) => !d.ids.includes(id)).length, check: B.rec().archive || null, checkA: recA.archive || null, phase: B.walk().phase };
  B.eng.stop();
  return out;
};
{
  const k1 = await killScene('segment');
  ok(k1.stopped && k1.whole && k1.phase === 'done' && k1.checkA === null && k1.namedB === 257 && JSON.stringify(k1.segs) === JSON.stringify(['0:257']) && k1.check.next === 1,
    '(1) BEFORE THE SEGMENT IS DURABLE: nothing on disk, the record unmoved — the new process lists from where the record stands and names the 257 again (the reads the stop cost), lands each ONCE', k1);
  const k2 = await killScene('manifest');
  ok(k2.stopped && k2.whole && k2.phase === 'done' && k2.checkA === null && k2.files.includes('seg-000000.vsc') && JSON.stringify(k2.segs) === JSON.stringify(['1:257']) && Array.isArray(k2.burned) && k2.burned.includes(0) && k2.check.next === 2,
    '(2) THE SEGMENT DURABLE, ITS MANIFEST NOT: a stray no manifest names — never read; its number BURNED by the next landing (1); every thread once', k2);
  const k3 = await killScene('record');
  ok(k3.stopped && k3.whole && k3.phase === 'done' && k3.checkA === null && k3.namedB === 0 && JSON.stringify(k3.segs) === JSON.stringify(['0:257']) && k3.check && k3.check.next === 1,
    '(3) THE MANIFEST DURABLE, THE RECORD NOT: the record\'s cursor unmoved, so the pages are LISTED again — every id is live in the archive: none named again, none landed twice; the record\'s check raised to the segment it met (the archive shown)', k3);
  const k4 = await killScene('after');
  ok(k4.stopped && k4.whole && k4.phase === 'done' && k4.checkA && k4.checkA.next === 1 && k4.namedA + k4.namedB === 257 + 1 && (k4.segs || []).length === 2 && k4.check.next === 2,
    `(4) AFTER THE RECORD: a pause landed what it held (${(k4.segs || [])[0]}) and wrote its check and cursor; the new process goes on from that page — nothing named twice but the one read the vendor dropped`, k4);
  const r3 = await killScene('record', noArchiveSkip());
  ok(r3.ids === 514 && r3.unique === 257, `RED (a copy whose skip never reads the archive), the stop at (3): ${r3.ids} lines for ${r3.unique} threads — landed TWICE; the leg would go red`, { ids: r3.ids, unique: r3.unique });
  const early = engineCopy([['        m.page = null; m.nextToken = nextTok;\n', "        m.page = null; m.nextToken = nextTok;\n        if (nextTok) await coldWalkSave(rec, (r) => { if (r.coldWalk) r.coldWalk = { ...r.coldWalk, cursor: nextTok }; });\n", 'the cursor written at a page\'s end, before its threads land']], 'cursor-early');
  const r1 = await killScene('segment', early);
  ok(r1.lost > 0, `RED (a copy that writes the cursor at a page's end, before its threads landed), the stop at (1): ${r1.lost} threads LOST for good — the leg would go red`, { lost: r1.lost });
}

// ── ⑥ A TORN SEGMENT IS LISTED AGAIN ───────────────────────────────────────────────────────────────────────────────────────
console.log('⑥ a torn segment is listed again: found torn while the walk runs, the walk lists from the first page ONCE — its threads come back');
const tornScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  // a pause lands what is held (a read the vendor dropped at the 120th naming read): segment 0, 119 threads, the cursor on page 2
  world.nameFail = (id, k) => (k === 120 && !world.failed ? ((world.failed = true), new CH.ChannelError('transport', 'the request was dropped')) : null);
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  await drive(W, { until: () => !!(W.rec().archive && W.rec().archive.next === 1) });
  await W.eng.store.cold.settled(ACCT);
  fs.rmSync(path.join(coldDir(W.dir), 'seg-000000.vsc'));   // its file gone, its folder standing: torn when a read meets it
  const scan = await W.eng.store.cold.scanSteps(ACCT, 'made-up', { n: 100 });
  { const t0 = Date.now(); while (!((W.eng.store.cold.verdictOf(ACCT) || {}).torn || []).length && Date.now() - t0 < FACT_MS) await turns(4); }   // the manifest says it (markTorn)
  const named0 = world.named.length;
  await drive(W);
  const live = world.threads.slice(3).filter((t) => { const p = W.eng.store.cold.probe(ACCT, t.id); return p && p.live; }).length;
  const out = { torn: scan && scan.torn, again: world.named.length - named0, live, phase: W.walk().phase, relist: W.rec().coldWalk.relistFor || null };
  W.eng.stop();
  return out;
};
{
  const t = await tornScene();
  ok(t.torn === 1 && t.live === 257 && t.again === 257 && t.phase === 'done' && t.relist === 'whole:0', `a segment found TORN by a read while the walk runs (${t.torn}): the walk lists from the first page ONCE for that answer — every thread without a live copy named and landed again: ${t.live} of 257 live`, t);
  const r = await tornScene(engineCopy([['    if (owed && w.relistFor !== owed) {', '    if (false && owed && w.relistFor !== owed) {', 'a walk that never lists again']], 'no-relist'));
  ok(r.live < 257 && r.phase === 'done', `RED (a copy that never lists again): the walk goes on from its cursor and ends with ${r.live} of 257 live — the torn segment's threads never come back; the leg would go red`, r);
}

// ── ⑦ THE SHARE's CEILING; A PERSON FIRST ──────────────────────────────────────────────────────────────────────────────────
console.log('⑦ the share\'s ceiling, and a person first: the walk spends at most its share of the minute; the live work goes ahead');
const shareScene = async (mod = ENG) => {
  const world = mailWorld({ n: 2150 });
  const W = await mkWorld({ world, mod, SS: { 'channels.retention': 'keep', 'channels.walkBudgetSharePct': 10 } });   // 10 % of 3 000 = 300 units a minute
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  const t0 = W.clk.t;
  await drive(W, { until: () => (W.walk().phase === 'hold' && W.walk().why === 'share') || W.clk.t - t0 >= 59e3 });
  const spent = world.spent.filter((x) => x.at < t0 + 60e3).reduce((n, x) => n + x.units, 0);
  const why = W.walk().why;
  const l0 = world.listed;
  const own = await W.eng.pass(ACCT, { force: true });
  const out = { spent, why, served: world.listed > l0 && !!own, wait: W.looks[0] && W.looks[0].wait };
  W.eng.stop();
  return out;
};
{
  const s = await shareScene();
  ok(s.why === 'share' && s.spent >= 300 && s.spent <= 300 + 10 * 20 + 10, `THE SHARE's CEILING: inside one minute the walk spends ${s.spent} units of its 300 (10 % of 3 000; at most one step of ten naming reads and a page past the line), then HOLDS «waiting for the vendor's budget»`, s);
  ok(s.served, 'a PERSON\'s own pass inside that minute is served (the walk spent only its share)', s);
  const r = await shareScene(engineCopy([["    if (sh) return { why: 'share', ms: sh.retryAfterSec * 1000 };", "    if (false) return { why: 'share', ms: sh.retryAfterSec * 1000 };", 'a walk with no share']], 'no-share'));
  ok(r.spent > 1000, `RED (a copy with no share): ${r.spent} units in the minute — the leg would go red`, r);
}
const liveScene = async (mod = ENG) => {
  const world = mailWorld({ n: 260 });
  const W = await mkWorld({ world, mod });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' });
  let open; world.gate = new Promise((z) => { open = z; });
  const p = W.eng.pass(ACCT, { force: true });
  { const t0 = Date.now(); while (!world.atGate && Date.now() - t0 < FACT_MS) await new Promise((z) => setTimeout(z, 2)); if (!world.atGate) harness('the pass to reach the vendor'); }
  const c0 = world.pages.length + world.named.length;
  const l = W.looks.shift(); W.clk.t += l.wait; await l.run();
  const during = { calls: world.pages.length + world.named.length - c0, why: W.walk().why };
  world.gate = null; open(); await p;
  const l2 = W.looks.shift(); W.clk.t += l2.wait; await l2.run();
  const after = { calls: world.pages.length + world.named.length - c0, phase: W.walk().phase };
  W.eng.stop();
  return { during, after };
};
{
  const v = await liveScene();
  ok(v.during.calls === 0 && v.during.why === 'live' && v.after.calls > 0 && v.after.phase === 'running', 'A PERSON FIRST: while the account\'s pass runs the walk HOLDS «the live sync first» and asks the vendor nothing; once it ended, the next look reads', v);
  const r = await liveScene(engineCopy([["    if (walkLiveOwed(rec, e)) return { why: 'live', ms: WALK_HOLD_MS };", "    if (false) return { why: 'live', ms: WALK_HOLD_MS };", 'a walk that does not wait for the live work']], 'no-live'));
  ok(r.during.calls > 0, `RED (a copy that does not wait for the live work): ${r.during.calls} calls while the pass ran — the leg would go red`, r);
}

// ── ⑧ THE MANIFEST's BOUND ─────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑧ the manifest\'s byte bound: one entry a landing, so at most SEGS_MAX landings — the walk ENDS there by name, nothing dropped');
{
  const widest = JSON.stringify({ seg: CF.MAX_SEG, rows: CF.MAX_ROWS, bytes: CF.HEAD_BYTES + 24 * CF.MAX_ROWS + 8 + CF.MAX_ROWS * (CF.MAX_ENTRY + CF.MAX_LINE) }).length + 1;
  ok(CW.MANIFEST_BYTES_MAX === 1048576 && CW.SEGS_MAX === 16384 && widest <= CW.ENTRY_BYTES && CW.SEGS_MAX * CW.ENTRY_BYTES <= CW.MANIFEST_BYTES_MAX,
    `THE BOUND NAMED: a manifest of at most ${CW.MANIFEST_BYTES_MAX} bytes of entries, ${CW.ENTRY_BYTES} bytes an entry at most (the widest as JSON writes it: ${widest}) — ${CW.SEGS_MAX} landings, up to ${(CW.SEGS_MAX * CW.BATCH_MAX).toLocaleString('en-US')} threads`, { widest });
  const boundScene = async (mod = ENG) => {
    const world = mailWorld({ n: 30 });
    const W = await mkWorld({ world, mod, rows: [mailRow(ACCT, { archive: { next: CW.SEGS_MAX, bytes: 7 } })], before: (dir) => fs.mkdirSync(coldDir(dir), { recursive: true }) });
    await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
    const out = { phase: W.walk().phase, why: W.walk().why, next: W.rec().archive.next, segs: fs.readdirSync(coldDir(W.dir)).filter((n) => /^seg-/.test(n)), words: CC.walkLines(W.row()).lines.map((l) => l.text) };
    W.eng.stop();
    return out;
  };
  const b = await boundScene();
  ok(b.phase === 'ended' && b.why === 'manifest-full' && b.next === CW.SEGS_MAX && b.segs.length === 0 && /^Fetching earlier mail ended: the archive holds at most 16,384 landings and is full — nothing was dropped — 0 threads kept$/.test(b.words[0]),
    'at the bound the walk ENDS by name, nothing landed past it, the record as it stood; the card says the bound and that nothing was dropped', b);
  const r = await boundScene(engineCopy([["    if (!ColdWalk.manifestRoom(next)) return { ok: false, code: 'manifest-full' };", "    if (false) return { ok: false, code: 'manifest-full' };", 'a landing past the bound']], 'no-bound'));
  ok(r.next > CW.SEGS_MAX && r.segs.length === 1, `RED (a copy with no bound): the walk landed segment ${r.next - 1} — past the manifest's bound; the leg would go red`, r);
}

// ── ⑨ THE REMOVAL KEEPS THE ARCHIVE ────────────────────────────────────────────────────────────────────────────────────────
console.log('⑨ an account\'s removal keeps its archive of older mail: the files stay, and the removal\'s sentence says so with its size');
{
  const world = mailWorld({ n: 40 });
  const W = await mkWorld({ world });
  await W.eng.walkStart(ACCT, 'account', { by: 'owner' }); await drive(W);
  const view = W.row();
  const words = CC.archiveKeptText(view);
  const snap = () => fs.readdirSync(coldDir(W.dir)).sort().map((n) => `${n}:${sha1(fs.readFileSync(path.join(coldDir(W.dir), n)))}`).join(' ');
  const before = snap();
  const rm = await W.eng.remove(ACCT);
  await turns(20);
  const after = snap();
  ok(view.walk.archiveBytes > 0 && /^Its archive of older mail \(\d+ KB\) stays on this server too — a removal never deletes it\.$/.test(words),
    `THE SENTENCE: «${words}» — its size read from the record (the bytes summed at each landing)`, { bytes: view.walk.archiveBytes });
  ok(!!(rm && rm.ok !== false) && !W.rec() && before.length > 0 && after === before, 'the account REMOVED: its archive\'s files stay, byte for byte (the kind\'s rule: nothing of it is deleted by a removal or a Stop)', { rm: rm && (rm.ok === false ? rm.code : 'ok') });
  ok(CC.archiveKeptText({ walk: { kind: 'all-mail', archiveBytes: 0 } }) === '' && CC.archiveKeptText({ walk: { kind: 'older-pager', archiveBytes: 5e6 } }) === '' && /\(2\.5 GB\)/.test(CC.archiveKeptText({ walk: { kind: 'all-mail', archiveBytes: 2.5 * GB } })),
    'an account with no archive says nothing more; a size is said in KB, MB or GB with a no-break space');
  // THE TRAIN FORM (B-3774 (b) on the train moved the confirm's words into channel-caps accountRemoveWords, the confirm's ONE writer):
  // the archive's sentence is joined there, last, through the dictionary's join — the dialog itself calls it unchanged
  const DLG = fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8');
  const all = CC.accountRemoveWords(view);
  ok(DLG.includes('message: accountRemoveWords(a, { t: tr, provider }),') && all.endsWith(words) && all.length > words.length && CC.accountRemoveWords({}) === CC.accountRemoveWords({ walk: { kind: 'all-mail', archiveBytes: 0 } }),
    'the removal\'s confirm says the account\'s own words and then that sentence (through the dictionary\'s join); an account with no archive, its words alone', { all });
  const CAPS_REL = 'src/channel-caps.js';
  const capsCopy = MUTE.load(CAPS_REL, anchored(fs.readFileSync(path.join(REPO, CAPS_REL), 'utf8'), "  return kept ? t('{first} {then}', { first: words, then: kept }) : words;", '  return words;', 'the confirm says only its own words'), 'cw-caps-own');
  ok(!capsCopy.accountRemoveWords(view).endsWith(words), 'RED (a confirm that says only its own words): the archive is never named — the leg would go red');
}

// ── ⑩ THE CARD's WORDS (C4c) ───────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑩ the card\'s words: the rate from held numbers and no total; «ordered by when each thread began»; each state by name');
{
  const base = { walkKind: 'all-mail', walkBounded: false };
  const live = walked.row();
  const perDay = Math.floor((1500 * 1440) / 20.1);
  ok(live.walkKind === 'all-mail' && live.walk.kind === 'all-mail' && live.walk.share.unitsPerMin === 1500 && live.walk.share.of === 3000 && live.walk.perDay === perDay && live.walk.ownerKnown === true && live.walk.archived === true,
    `the account row's view: the share in the vendor's units (1 500 of 3 000 a minute at 50 %), the RATE ${perDay} threads a day (a thread's 20.1 units: one naming read and its share of a page) — numbers the hub holds, no total`, live.walk);
  const W = (walk, extra = {}) => CC.walkLines({ ...base, walk: { kind: 'all-mail', share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, ownerKnown: true, ...walk }, ...extra });
  const never = W({ on: false, phase: null, counts: null });
  const on = W({ on: true, phase: 'running', counts: { landed: 4096, unnamed: 0 } });
  const share = W({ on: true, phase: 'hold', why: 'share', counts: { landed: 10, unnamed: 2 } });
  const disk = W({ on: true, phase: 'hold', why: 'disk', facts: { free: 1 * GB, floor: 5 * GB }, counts: { landed: 0 } });
  const busy = W({ on: true, phase: 'hold', why: 'archive-busy', counts: { landed: 0 } });
  const stopped = W({ on: false, phase: 'stopped', counts: { landed: 7 } });
  const done = W({ on: false, phase: 'done', counts: { landed: 2147 } });
  const held = W({ on: false, phase: 'ended', why: 'held', counts: { landed: 0 } });
  const unknown = W({ on: false, phase: null, counts: null, ownerKnown: false });
  const foreign = W({ foreign: true });
  const bounded = W({ on: false, phase: null, counts: null }, { walkBounded: true });
  const rate = 'about 53,731 threads a day, at the 750 vendor units a minute this account gives the background';
  const order = "The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it. Stop at any time — nothing is deleted.";
  ok(never.verb === 'start' && never.lines[0].text === `Fetch all earlier mail: every earlier thread's title, people and date is read in the background, so new mail always comes first — ${rate}` && never.lines[1].text === order,
    'NEVER PRESSED: what the press does, its RATE at this share (no total, no made-up estimate), and «ordered by when each thread began» (r9356 fork 2) — the switch', never.lines.map((l) => l.text));
  ok(on.verb === 'stop' && on.lines[0].text === `Fetching earlier mail — 4,096 threads kept · ${rate}` && on.lines.some((l) => l.text === order), 'ON: the threads kept, the rate, the order line — and the Stop', on.lines.map((l) => l.text));
  ok(share.lines[0].text === `Fetching earlier mail is paused — 10 threads kept · ${rate} — waiting for the vendor's budget` && share.lines[1].text === '2 threads could not be read — a new fetch lists them again' && share.lines[1].warn === true,
    'PAUSED by its why; the threads that could not be read, and that a new fetch lists them again', share.lines.map((l) => l.text));
  ok(/the disk is nearly full — 1024 MB free, under the floor of 5120 MB$/.test(disk.lines[0].text) && /the archive of older mail is busy — it is tried again$/.test(busy.lines[0].text), 'the disk floor with both numbers; the archive busy', [disk.lines[0].text, busy.lines[0].text]);
  ok(stopped.verb === 'start' && stopped.lines[0].text === 'Fetching earlier mail stopped — 7 threads kept · a new press goes on from where it stopped' && done.lines[0].text === 'All earlier mail is listed — 2,147 threads kept' && done.verb === 'start',
    'STOPPED (a press goes on from where it stopped); DONE', [stopped.lines[0].text, done.lines[0].text]);
  ok(held.verb === null && held.lines[0].text === "Fetching earlier mail ended: another mailbox's archive is in this account's folder — nothing of it is shown — 0 threads kept" && held.lines[0].warn === true,
    'ENDED by its name: another mailbox\'s archive — no press offered (nothing of it may be touched)', held.lines[0].text);
  ok(unknown.verb === null && unknown.lines[0].text === "This account's mailbox identity is not known, so its earlier mail cannot be kept — sign in to it again." && foreign.verb === null && /of a kind this version does not read/.test(foreign.lines[0].text) && bounded.verb === null && /Keeping is bounded on this hub/.test(bounded.lines[0].text),
    'no switch where nothing may start: the identity not known (r9356 (4)), a record of another shape, a hub keeping history bounded — each says why', [unknown.lines[0].text, foreign.lines[0].text, bounded.lines[0].text]);
  const all = [never, on, share, disk, busy, stopped, done, held, unknown, foreign, bounded].flatMap((x) => x.lines.map((l) => l.text));
  ok(!all.some((x) => /%/.test(x)), 'no line words a percentage (r6571: the share in the vendor\'s units)', all.filter((x) => /%/.test(x)));
  ok(CC.walkMenuOf({ kind: 'all-mail', walk: null }, tid(5)) === null, 'a mail thread\'s own menu offers no walk (the account\'s card has it)');
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  ok(/a\.walkKind === 'all-mail' \? t\('Fetch all earlier mail'\) : t\('Fetch all earlier messages'\)/.test(PANEL), 'the card\'s switch reads «Fetch all earlier mail» on a mail account');
}
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
finally {
  for (const e of engines) { try { e.stop(); } catch { } }
  await Promise.all(engines.map((e) => (e.store && e.store.cold && typeof e.store.cold.stop === 'function' ? e.store.cold.stop().catch(() => {}) : null)));
}
report();
