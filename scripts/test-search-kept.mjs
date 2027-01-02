#!/usr/bin/env node
// test-search-kept.mjs — FAST (in-process: the real index worker and the two real threads of the records over scratch files; no hub, no real CLI): WHAT THE FULL SEARCH FINDS OF CONVERSATIONS THAT NO PROGRAM GIVES A FILE OF (src/server/search-kept.js, src/server/search-index.js walkKept, src/search-index-worker.js indexKept, src/record-reader.js said; row B-333c).
//   ① PROGRAM BY PROGRAM, in an index made anew: an agent whose lines are ours (Antigravity, OpenCode, one that a plugin brought), Claude and Codex with their files there and gone; every message of the list that a person sees is a row, with its role, and nothing else. RED: no record asked, as released
//   ② read from a file first and from our copy once that is gone: the same rows, not one twice
//   ③ A LONG ONE, a portion at a time; the hub ends in the middle: the next one goes on there, and no message has two rows. It went on meanwhile: read as it is then. RED of both
//   ④ a conversation that stands as it did costs one look; one that has more is read again
//   ⑤ nothing of it where there is nothing to read, or not now: another machine's, one that a window runs, a deleted one, a file nobody can say of whether it stands
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { world } from './lib/record-gone-world.mjs';
import { codexWorlds } from './lib/codex-worlds.mjs';
import { talk as codexTalk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { claudeTalk } from './lib/claude-talk.mjs';
import { agyTalk, CONV as AGY } from './lib/agy-talk.mjs';
import { talk } from './lib/acp-talk.mjs';

const W = world('search-kept'), { REPO, require, at, ok, report, J, DIR, REC, LINES, N, MC, DATA, BUF, CWD, lines, live, begin, ID, write } = W, HOME = path.join(DIR, 'home'), C = codexWorlds({ REPO, HOME, require }), { DatabaseSync } = require('node:sqlite');
const SI = require(at('src/server/search-index.js')), M = require(at('src/search-model.js')), K = require(at('src/server/search-kept.js')), HS = require(at('src/harnesses')), T = require(at('src/transcript-service.js')), H = HS.get('opencode'), quiet = { log() { }, warn() { }, error() { } };
HS.register({ ...H, id: 'acme-agent', label: 'Acme', settings: null, store: { ...H.store } });
let own = begin(), nth = 0;

/** an index of its own in a folder of its own, over these conversations; `ask` and `mod` stand for the product's own */
const index = (list, { dir = path.join(DIR, `ix-${++nth}`), mod = SI, ask, workerFile } = {}) => {
  fs.mkdirSync(dir, { recursive: true }); const ix = mod.create({ dataDir: dir, homeDir: HOME, log: quiet, exitHook: false, bootDelayMs: 1e9, activeSessions: () => live, listConversations: async () => list, ...(ask ? { keptOf: ask } : {}), ...(workerFile ? { workerFile } : {}) }); ix.start();
  const file = () => path.join(SI.indexDirFor(dir, HOME).dir, 'search.db');
  return { ix, dir, walk: () => ix.backfill({ reason: 'test' }), rows: async (sid) => { await ix.close(); const db = new DatabaseSync(file(), { readOnly: true }); try { return db.prepare('SELECT mid, role, body FROM msg WHERE sid = ? ORDER BY id').all(sid); } finally { db.close(); } }, found: async (q) => (await ix.search({ q })).total, end: () => ix.close({ final: true }) };
};
/** what a person sees said in a conversation, as rows: its list's messages of the two sides, in their order */
const saidIn = (cards) => cards.map((m) => [m.role, M.textOf(m)]).filter(([, b]) => b).map(([r, b]) => J([r, M.capUtf8 ? b : b])), plain = (rows) => rows.map((r) => J([r.role, r.body]));
const listOf = (program, recs, conv) => { const mm = N.createMessageManager(program, 'v-1', { threadId: conv }); mm.convertHistory(recs); return mm.messages; };
const apart = (a, b) => { const x = [...a].sort(), y = [...b].sort(), i = y.findIndex((w, k) => w !== x[k]); return i < 0 && x.length === y.length ? null : { of: [a.length, b.length], got: (x[i < 0 ? y.length : i] || '').slice(0, 200), want: (y[i < 0 ? y.length : i] || '').slice(0, 200) }; };
/** Claude's own file, as today's list is read from it */
const claudeToday = (conv) => HS.get('claude').store.createReader({ backend: 'claude', backendSessionId: conv, cwd: CWD, host: null, buffer: '' }, conv, { buffersDir: BUF }).raw();
/** a window ran it, and has ended */
const ran = async (program, conv, recs) => { const id = `sess-7-${++nth}`; fs.writeFileSync(path.join(BUF, `${id}.buf`), recs.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(BUF, `${id}.json`), J({ pid: 1, mode: 'chat', backend: program, sessionId: conv, cwd: CWD, sessionName: 'a talk' })); const r = await LINES.keepWindow(BUF, id); for (const f of fs.readdirSync(BUF)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(BUF, f)); return r; };
/** two sentences of its own among what was said, one of them in Chinese */
const words = (recs, k, run) => { const u = (n, t) => ({ ts: new Date(Date.parse(recs[recs.length - 1].ts) + n * 1000).toISOString(), type: 'acp', kind: 'user', msgId: `z-${k}-${n}`, content: [{ type: 'text', text: t }] }); recs.push(u(1, `where is quokka${k}`), u(2, '明天再去爬山吧')); recs.forEach((r, i) => { recs[i] = { ...r, n: `${run}.${i + 1}` }; }); return recs; };
const row = (backend, sid, more = {}) => ({ sid, backend, cwd: CWD, host: '', name: '', ...more });

console.log('① PROGRAM BY PROGRAM');
const OC = words(talk(5, 60), 1, 'abcdefgh'), AC = words(talk(8, 30), 2, 'bcdefghi'), AG = words(agyTalk(3, 40, { run: 'agyrun01', cwd: CWD }), 3, 'agyrun01'), C1 = ID(1), C2 = ID(2), X1 = idOf(41), X2 = idOf(42), CT = claudeTalk(4, 30), CT2 = claudeTalk(6, 25);
const X1T = codexTalk({ id: X1, turns: 9 }), X2T = codexTalk({ id: X2, turns: 7 }), ALL = [row('opencode', 'oc-1'), row('acme-agent', 'ac-1'), row('antigravity', AGY), row('claude', C1), row('claude', C2), row('codex', X1), row('codex', X2)];
await ran('opencode', 'oc-1', OC); await ran('acme-agent', 'ac-1', AC); await ran('antigravity', AGY, AG);
const f2 = write(C2, CT2); write(C1, CT); await C.store({ [nameOf(X1)]: textOf(X1T), [nameOf(X2)]: textOf(X2T) });
const wantX2 = C.today(X2), wantC = { [C1]: claudeToday(C1), [C2]: claudeToday(C2) }; await own.make(W.its(C2)); await own.make(REC.ofEnded({ backend: 'codex', conv: X2, cwd: CWD, name: '' }));
const both = index(ALL); await both.walk(); const fromFile = { [C2]: (await both.rows(C2)), [X2]: (await both.rows(X2)) };
fs.unlinkSync(f2); await C.store({ [nameOf(X1)]: textOf(X1T) });
const WANT = { 'oc-1': saidIn(listOf('opencode', OC, 'oc-1')), 'ac-1': saidIn(listOf('opencode', AC, 'ac-1')), [AGY]: saidIn(listOf('antigravity', AG, AGY)), [C1]: saidIn(listOf('claude', wantC[C1], C1)), [C2]: saidIn(listOf('claude', wantC[C2], C2)), [X1]: saidIn(listOf('codex', C.today(X1), X1)), [X2]: saidIn(listOf('codex', wantX2, X2)) };
const ofEach = async (x) => { const o = {}; for (const c of ALL) o[c.sid] = apart(plain(await x.rows(c.sid)), WANT[c.sid]); return o; }, anew = index(ALL);
{
  await anew.walk(); const off = await ofEach(anew), names = ['OpenCode', 'one that a plugin brought', 'Antigravity', 'Claude, its file there', 'Claude, its file gone', 'Codex, its file there', 'Codex, its file gone'];
  ALL.forEach((c, i) => ok(!off[c.sid] && WANT[c.sid].length > 10, `${names[i]}: each of its ${WANT[c.sid].length} messages is a row of an index made anew, and nothing else is`, off[c.sid]));
  const q = [await anew.found('quokka1'), await anew.found('quokka2'), await anew.found('quokka3'), await anew.found('爬山'), await anew.found('明天')]; ok(J(q) === J([1, 1, 1, 3, 3]), 'found by a word, and by a Chinese word of two characters', q);
  const old = index(ALL, { ask: async () => null }); await old.walk(); const was = await ofEach(old); ok(was['oc-1'] && was['oc-1'].of[0] === 0 && was[AGY].of[0] === 0 && was[C2].of[0] === 0 && was[X2].of[0] === 0 && !was[C1] && !was[X1], 'RED (no record is asked, as released): of five of them it has not one word', Object.fromEntries(Object.entries(was).map(([k, v]) => [k, v && v.of]))); await old.end();
}

console.log('② FROM ITS FILE FIRST');
{
  await both.walk(); const now = { [C2]: (await both.rows(C2)), [X2]: (await both.rows(X2)) }; ok(fromFile[C2].length > 10 && fromFile[X2].length > 5 && J(now) === J(fromFile), 'once its file is gone what our copy has are the very rows that stand, each by its name: not one more', Object.fromEntries(Object.keys(now).map((k) => [k, [fromFile[k].length, now[k].length, now[k].filter((r) => !fromFile[k].some((x) => x.mid === r.mid)).slice(0, 4)]])));
  await both.end();
}

console.log('③ BROKEN OFF, AND GONE ON WITH');
const L1 = words(talk(21, 700), 4, 'cdefghij'); await ran('opencode', 'long', L1); const WL = saidIn(listOf('opencode', L1, 'long'));
/** the product's own asking, and what is asked of it: `cut` = the page at which the hub ends */
const counted = (cut = Infinity, at2 = null) => { const asked = []; return { asked, ask: async (c, why) => { const k = await K.keptOf(c, why); return k && !k.no ? { ...k, page: async (from) => { asked.push(from); if (asked.length > cut) throw new Error('the hub ends'); const p = await k.page(from); return at2 ? at2(p, asked.length) : p; } } : k; } }; };
{
  const a = counted(2), x = index([row('opencode', 'long')], { ask: a.ask }); await x.walk(); const first = (await x.rows('long')).length; await x.end();
  const b = counted(), y = index([row('opencode', 'long')], { dir: x.dir, ask: b.ask }); await y.walk(); const rows = (await y.rows('long'));
  ok(WL.length > 1100 && first >= 900 && first < WL.length && b.asked[0] > 0 && b.asked[0] === a.asked[2] && !apart(plain(rows), WL) && new Set(rows.map((r) => r.mid)).size === rows.length, `${WL.length} messages in portions; the hub ended behind ${first} of them, and the next one goes on from there: each has one row`, { first, asked: [a.asked, b.asked], off: apart(plain(rows), WL) });
  await y.end();
  const w = fs.readFileSync(at('src/search-index-worker.js'), 'utf8'), NOPLACE = MC.write('src/search-index-worker.js', anchored(w, "next === null ? 'done' : 'reading'); return { rows };", "'done'); return { rows };", 'a portion says it is all'), 'a portion says it is all');
  const a2 = counted(2), x2 = index([row('opencode', 'long')], { ask: a2.ask, workerFile: NOPLACE }); await x2.walk(); await x2.end(); const y2 = index([row('opencode', 'long')], { dir: x2.dir, workerFile: NOPLACE }); await y2.walk(); ok((await y2.rows('long')).length < WL.length, 'RED (a portion says that it is all of it): what came behind it is never read', { n: (await y2.rows('long')).length, of: WL.length }); await y2.end();
  let more = false; const c = counted(Infinity, (p, n) => (n === 2 && !more ? { ...p, mark: 'another' } : p)), z = index([row('opencode', 'long')], { ask: c.ask }); await z.walk(); const half = (await z.rows('long')).length; more = true; await z.walk(); ok(half > 0 && half < WL.length && !apart(plain((await z.rows('long'))), WL), 'its record went on while it was read: this walk leaves it, the next one reads what it is by then', { half, off: apart(plain((await z.rows('long'))), WL), asked: c.asked }); await z.end();
}

console.log('④ AS IT STOOD');
{
  const a = counted(), x = index([row('opencode', 'oc-1')], { ask: a.ask }); await x.walk(); const n1 = a.asked.length, rows = J((await x.rows('oc-1'))); await x.walk(); const n2 = a.asked.length;
  ok(n1 === 1 && n2 === 2 && J((await x.rows('oc-1'))) === rows, 'one that stands as it did costs one look', { n1, n2 });
  const more = words(talk(31, 5, 'later'), 5, 'defghijk'); await ran('opencode', 'oc-1', more); await x.walk(); const now = plain((await x.rows('oc-1'))), want = [...WANT['oc-1'], ...saidIn(listOf('opencode', more, 'oc-1'))]; ok(await x.found('quokka5') === 1 && await x.found('quokka1') === 1 && !apart(now, want), 'it was gone on with in another window: what was said there is found too, and each message has one row', apart(now, want));
  await x.end();
}

console.log('⑤ NOT THIS ONE, OR NOT NOW');
{
  ok(await K.keptOf(row('opencode', 'oc-1', { host: 'm1' }), 'no-reader') === null && await K.keptOf(row('opencode', 'nobody'), 'no-reader') === null && await K.keptOf(row('claude', ID(77)), 'no-transcript') === null && await K.keptOf(row('shell', 's-1'), 'no-reader') === null, 'of another machine\'s conversation, one of which nothing is kept, and a terminal there is nothing', null);
  live.set('w-1', { backend: 'opencode', mode: 'chat', backendSessionId: 'oc-1' }); const a = counted(), x = index([row('opencode', 'oc-1')], { ask: a.ask }); await x.walk(); ok(a.asked.length === 0 && (await x.rows('oc-1')).length === 0, 'one that a window runs comes by its own list', a.asked); live.clear();
  const stands = REC.standsSomewhere, was = HS.get('claude').store.standsAt; HS.get('claude').store.standsAt = async () => undefined; await LINES.keepCopy; const k = await K.keptOf(row('claude', C2), 'no-transcript'); ok(!!k && (k.made > 0 || k.no === 'storage'), 'its drive is away: what stands of it is read, and nothing is made anew', k && { made: k.made, no: k.no }); HS.get('claude').store.standsAt = was; void stands; await x.end();
}

await anew.end(); await own.stop(); report();
