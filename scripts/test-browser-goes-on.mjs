#!/usr/bin/env node
// A WINDOW'S BROWSER GOES ALONG WITH THE CONVERSATION BEGUN IN IT (row B-8656, part three; the owner's word, 主开发 r18314 / r18328): a clear, a plan accepted with a fresh start, a branch.
// The window has it in hand and shows it as the new one's at once; it is the new one's from the first word that somebody says to that one on (主开发 r18431): till then nothing has moved.
// The one that is left has no browser any more; an older one that is brought back in the window takes nothing. The real rule and its hub half (src/browser-goes-on.js, src/server/browser-goes-on.js),
// the real standing of a window over the computer made of words (scripts/lib/goes-on-world.mjs), the real bindings with their file, the real notes in real folders; no browser and no program is started:
//   ① one clear, in one patch and behind it · ② two clears before the first has landed · ③ a plan, a terminal's clear, a branch · ④ an older one brought back, and the way back · ⑤ the disk refuses ·
//   ⑥ the hub ends behind each write · ⑦ the bindings cannot be read yet · ⑧ a key that a start only owed · ⑨ whose it is: a key of somebody else, one of its own · ⑩ a paired machine · ⑪ who had it before ·
//   ⑫ what the one that is left had asked a person over its browser is over · ⑬ what was picked for it · ⑭ closed, pressed on, cleared again, or the hub ended, before a word · ⑮ started once more before a word
// Beside a rule, a copy of the product without it, red for it. Run: node scripts/test-browser-goes-on.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { cid, turn } from './lib/standing-world.mjs';
import { quietly, idOf, hubAgain, worldsIn } from './lib/goes-on-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('browser-goes-on');
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const RULE = 'src/browser-goes-on.js', HALF = 'src/server/browser-goes-on.js', STAND = 'src/server/window-standing.js', BINDS = 'src/server/browser-bindings.js', NOTES = 'src/server/browser-kept-note.js', WRITER = 'src/server/session-stdout.js';
const GO = require('../' + RULE), GOES = require('../' + HALF), SW = require('../' + STAND), BB = require('../' + BINDS), NOTE = require('../' + NOTES), BK = require('../src/server/browser-key.js'), { RECORD } = require('../src/session-sides.js');
const MC = mutantCopies('browser-goes-on', REPO), cutOf = (f, a, b, tag, ...more) => MC.load(f, more.reduce((t, [x, y]) => anchored(t, x, y, tag), anchored(read(f), a, b, tag)), tag);
const { world } = worldsIn(ROOT);
const comes = async (is) => { const end = Date.now() + 60000; while (!is() && Date.now() < end) await new Promise((r) => { setTimeout(r, 3); }); return !!is(); };
let nth = 0; const newKey = () => `bk-${(0xab000000 + ++nth).toString(16)}`;
/** the bindings made anew where their file is lost: from the windows' records, each as it was written at that time (`rowOf`) */
const rowOf = (m, when) => [m.browserKey || '', m.claudeSessionId || '', m.claudeSessionId || '', '', m.browserKeyFor || '', when, m.browserWent || []];
const madeAnew = async (tag, rows, BBM = BB) => { const dir = path.join(ROOT, tag, 'data'), f = path.join(dir, 'browser-env', 'bindings.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '{"v":1,"byConv'); const b = BBM.create({ dataDir: dir, log: { log() { }, warn() { }, error() { } }, listMetas: async () => ({ ok: true, rows }) }); b.state(); await b._hold().again(); await comes(() => b.state() === 'ok'); return b; };

/** THE CHOKE POINT OF THE RECORDS: its own line of src/server/session-stdout.js, over the bindings and the notes of a scene */
const chokeOf = (src) => { const m = /\n( {2}try \{ const key = require\('\.\/browser-bindings\.js'\)\.keyOfRecord\(meta\);.*)\n/.exec(src); if (!m) throw new Error('NOT FORMED: the choke point of the records'); const f = new Function('meta', 'sockName', 'browserBindings', 'keptNoteJoin', 'console', 'require', m[1]), near = (x) => require(x.replace('./', '../src/server/')); return (...a) => f(...a, near); };
const CHOKE = chokeOf(read(WRITER));

/** ONE WINDOW OF ONE HUB WITH A BROWSER: its first conversation `A` is known, begun there, and bound to the key `K`; the browser's folder has its note. `disk`: 'well' (a patch of the record lands at once) · 'held' (at `lands()`) ·
 *  a function of the patch → true: refused. `slow`: what is not on the disk yet is on its way there, no refusal (each look of the browser's half waits for `looks()`). `key`: what stands in the window ('' none) · `owed`: the key its start owed it · `boundAt`: how long before the window's start A had it (ms, negative: after it) */
async function browses(tag, { GOESM = GOES, HUBS = SW, BBM = BB, AR, NOTEM = null, disk = 'well', key = newKey(), owed = '', boundAt = -1000, holder = null, choke = CHOKE, mode = 'chat', host = null, unread = false, outs = {} } = {}) {
  const c = { K: key || owed, disk, patches: [], told: 0, lines: [], rows: [], moved: [], left: [], pend: [], picks: {}, changed: [] }, dataDir = c.dataDir = path.join(ROOT, tag, 'data'), say = (l) => { c.lines.push(String(l)); }, log = { log: say, warn: say, error: say };
  c.file = path.join(dataDir, 'browser-env', 'bindings.json'); c.profiles = path.join(dataDir, 'browser-profiles'); fs.mkdirSync(path.dirname(c.file), { recursive: true });
  c.binds = () => BBM.create({ dataDir, log, listMetas: async () => ({ ok: true, rows: c.metas || [] }) });
  const owes = {};
  const patchMeta = (sock, patch) => new Promise((done) => {
    const p = JSON.parse(J(patch)), land = () => { const no = typeof c.disk === 'function' && c.disk(p); if (no) { owes[sock] = { ...owes[sock], ...p }; done(false); return; }
      const meta = { ...(c.w.records.get(sock) || {}), ...owes[sock], ...p }; delete owes[sock]; c.w.records.set(sock, meta); c.patches.push(p); choke(meta, sock, () => c.at, (k, x) => { NOTE.join(c.profiles, k, x); }, log); done(true); };
    if (c.disk === 'held') c.pend.push(Object.assign(land, { goes: (p.browserWent || []).length > 0 })); else land();
  });
  patchMeta.waits = (sock) => sock === c.s.sockName && c.slow === true; c.slow = false; c.rests = []; const wakes = [], rest = (ms) => { c.rests.push(ms); return new Promise((r) => { wakes.push(r); }); };
  c.looks = async (n = 1) => { for (let i = 0; i < n; i++) { for (const f of wakes.splice(0)) f(); await turn(8); } };
  c.lands = async () => { c.disk = 'well'; for (const f of c.pend.splice(0)) f(); await turn(); };
  /** the last write that names a step lands before all the others → those, to be landed */
  c.landsLast = async () => { c.disk = 'well'; const l = c.pend.splice(0), last = l.findLast((f) => f.goes); last(); await turn(); return async () => { for (const f of l) if (f !== last) f(); await turn(); }; };
  c.w = world(tag, { HUBS, AR, carries: true, outs: { patchMeta, broadcast: () => { c.told++; }, ...outs } });
  /** the hub's half, as its wiring makes it (`again`: the hub starts anew, and reads the bindings' file) */
  c.on = (again = false) => { if (again) BBM._forgetDocument(c.file); c.at = c.binds(); return GOES.install(GOESM.create({ dataDir, activeSessions: c.w.active, bindings: c.at, patchMeta, keptStore: () => ({ wentOn: (k) => { c.rows.push(k); return true; } }), left: (m) => { c.left.push(m); }, moved: (m) => { c.moved.push(m); }, picked: (k) => (c.picks[k] === undefined ? NO_PICK : c.picks[k]), changed: (how) => { c.changed.push(how || {}); c.told++; }, note: NOTEM, now: c.w.clk.now, rest, log })); };
  c.on(); const s = c.s = c.w.open('sess-1', { mode, host }), A = c.A = idOf(s);
  Object.assign(s, { _browserKey: key || null, _browserKeyOwed: owed || null, _browserVariant: 'D', _browserProfileId: 'bp-00000001', _browserPinOrigin: 'chosen', _browserEnv: ['AGENT_BROWSER_X=1'], _browserCap: 2 });
  c.w.records.set(s.sockName, { ...c.w.records.get(s.sockName), browserKey: key || null, browserKeyOwed: owed || null, browserProfileId: 'bp-00000001', browserPinOrigin: 'chosen', browserEnv: s._browserEnv, browserCap: 2 });
  if (holder !== '') c.at.record(holder || A, c.K, { at: s.createdAt + boundAt }); await c.at.judged(); await turn();
  c.folder = async (k = c.K, who = A) => { fs.mkdirSync(path.join(c.profiles, k), { recursive: true }); await NOTE.ensureNote(path.join(c.profiles, k), k, who); }; if (key) await c.folder(c.K, holder || A);
  c.note = (k = c.K) => { try { return JSON.parse(fs.readFileSync(path.join(c.profiles, k, NOTE.NOTE_NAME), 'utf8')).conversation; } catch { return null; } };
  c.noted = (who, k = c.K) => comes(() => c.note(k) === who);
  c.whose = (k = c.K) => c.at.conversationOf(k) || null; c.has = (x) => c.at.lookup(x) || null; c.record = () => c.w.records.get(s.sockName);
  c.says = (m) => quietly(async () => { SW.current().said('sess-1', c.w.active.get('sess-1'), m); await turn(); });
  c.clear = async (x = cid('next'), trigger = 'clear') => { const t = c.w.active.get('sess-1'); await c.says({ type: 'conversation_reset', session_id: idOf(t) || (t._nobody || {}).named, new_conversation_id: x, trigger }); return x; };
  /** somebody speaks to the one the window has · `goes`: cleared, and spoken to */
  c.speaks = async (x = idOf(c.w.active.get('sess-1'))) => { await quietly(() => c.w.prompt('sess-1', x)); await turn(); return x; }; c.goes = async (x, trigger) => c.speaks(await c.clear(x, trigger));
  /** the window ends, as each road of the hub says it */
  c.ends = (how, id = 'sess-1') => quietly(async () => { SW.current().ended(id, c.w.active.get(id), how); c.w.active.delete(id); await turn(); });
  c.landed = () => BBM.landedNow(c.file); c.onDisk = () => { c.landed(); try { return JSON.parse(fs.readFileSync(c.file, 'utf8')); } catch { return null; } };
  /** the hub ended: the window from its record alone; what the bindings' file holds is `file` where that is handed in. `waits`: how long the start asks (one that nobody can tell is looked at for a minute) */
  c.starts = async ({ file, asks = true, waits = 5000 } = {}) => { c.landed(); if (file !== undefined) fs.writeFileSync(c.file, file); const t = await quietly(async () => { const x = hubAgain(c.w, 'sess-1'), m = c.record(); for (const [n, f] of Object.entries(RECORD)) if (n.startsWith('browser')) x[f] = m[n] ?? null; return x; }); c.on(true); if (asks) await quietly(async () => { const p = SW.current().askAll(); await c.w.clk.pass(waits); await p; }); await turn(); return t; };
  c.browser = (t = c.s) => [t._browserKey, t._browserProfileId, t._browserPinOrigin, t._browserEnv, t._browserCap];
  if (unread) { c.landed(); c.whole = fs.readFileSync(c.file, 'utf8'); fs.rmSync(c.file); fs.mkdirSync(c.file); c.on(true); }
  c.reads = async () => { fs.rmSync(c.file, { recursive: true }); fs.writeFileSync(c.file, c.whole); await c.at._hold().again(); await comes(() => !c.at.heldFacts()); await turn(); };
  c.before = c.browser(); return c;
}
const EMPTY = [null, null, null, null, null], NO_PICK = { pick: null, cap: null }, due = (p) => (p.browserWent || []).some((w) => !w.waits);

console.log('— ① ONE CLEAR');
{
  const c = await browses('one', { disk: 'held' }), X = await c.clear();
  ok(idOf(c.s) === X && c.whose() === c.A && c.has(X) === null && same(c.browser(), c.before), 'in the turn of the clear the window is the new one\'s and its browser stands as it stood', { now: idOf(c.s), whose: c.whose() });
  await c.lands(); const at0 = c.record(), step0 = (at0.browserWent || [])[0] || {}, ids = c.patches.filter((p) => p.claudeSessionId === X);
  ok(ids.length === 1 && ids[0].browserKeyFor === c.A && same(ids[0].browserWent, at0.browserWent) && same([step0.key, step0.from, step0.to, step0.waits], [c.K, c.A, X, true]), 'the record says so in the one change that names the new conversation: the key, from whom, to whom, and that it waits for the first word', { ids, went: at0.browserWent });
  const shows = GOES.partsOf({ session: c.s, conversationId: X, bindings: c.at });
  ok(c.whose() === c.A && c.has(X) === null && c.note() === c.A && same([c.moved, c.rows], [[], []]) && !c.onDisk().before && GOES.current().holderOf(c.K) === c.A && same([shows.key, shows.conversationId, shows.parts], [c.K, X, [{ key: c.K, from: step0.at, until: null }]]), 'nobody has spoken to it yet: the window shows that browser as the new one\'s, from the clear on, and nothing has moved. Its binding, its note and its row are the first one\'s', { shows, moved: c.moved, rows: c.rows });
  c.disk = 'held'; await c.speaks(X); const early0 = c.whose(); await c.lands(); const rec = c.record(), step = (rec.browserWent || [])[0] || {};
  ok(early0 === c.A && c.whose() === X && c.has(c.A) === null && c.has(X) === c.K && same(c.browser(), c.before) && GOES.current().holderOf(c.K) === '', 'at its first word, once that is on the disk, the browser is the new one\'s: its key, its profile, its limit and what its program browses with are what they were, and the one before has none', { early0, whose: c.whose(), A: c.has(c.A) });
  ok(rec.browserKeyFor === X && rec.browserWent.length === 1 && same([step.key, step.from, step.to, step.at, 'waits' in step], [c.K, c.A, X, step0.at, false]), 'the record says that too, and the step is of the moment of the clear still', rec.browserWent);
  ok(await c.noted(X) && same(c.rows, [c.K]) && same(c.onDisk().byConversation, { [X]: { key: c.K, at: step.at } }), 'the note in the browser\'s folder and the file of the bindings name the new one, and the kept list is told', { note: c.note(), rows: c.rows, file: c.onDisk() });
  ok(same(c.moved, [{ id: 'sess-1', key: c.K, first: c.A, from: c.A, to: X, at: step.at, again: false, quiet: false }]) && step.at > 0, 'and once, behind that write, what hangs on the conversation is told of it: whose the browser was, and whose it is (who may use which profile: scripts/test-browser-use-goes-on.mjs)', c.moved);
  ok(!c.lines.some((l) => /refused/.test(l)) && c.lines.filter((l) => l.includes('goes along with its window')).length === 1, 'nothing was refused on the way, and one line of the journal says it', c.lines);
  // it goes on being so: the records' own writer offers it again at each write, and the next one too
  const Y = await c.goes(); ok(c.whose() === Y && c.has(X) === null && await c.noted(Y), 'cleared once more, it goes along once more', { whose: c.whose(), note: c.note() });
  const stays = await browses('one-red', { HUBS: cutOf(STAND, 'const goes = browser().begins(id, s, n, x, { word });', 'const goes = null;', 'nothing-said') }), Z = await stays.goes();
  ok(stays.whose() === stays.A && stays.has(Z) === null, 'RED (nobody takes it along): it stays the browser of the one that was left, and the new one is bound to none', { whose: stays.whose() });
  const early = await browses('early-red', { disk: 'held', GOESM: cutOf(HALF, 'return Promise.resolve(done).then(', 'return Promise.resolve(true).then(', 'before-the-disk') }), V = await early.goes();
  ok(early.whose() === V && !early.record().browserWent, 'RED (not waited for): it is the new one\'s while the record on the disk names the one before still', { whose: early.whose() });
  // THE CHOKE POINT meets the key on its way
  const loud = await browses('choke-red', { disk: 'held', choke: chokeOf(anchored(read(WRITER), 'if (!b.onItsWay(b.bindableIdOf(meta), key, meta.browserWent)) {', 'if (true) {', 'no-way')) }); const T = await loud.goes(); await loud.lands();
  ok(loud.lines.some((l) => l.includes('refused to bind') && l.includes(T.slice(0, 8))), 'RED (the writer of the records does not know the way): it refuses the new one its browser by name, for a key has one conversation', loud.lines);
}

console.log('— ② TWO CLEARS BEFORE THE FIRST HAS LANDED');
{
  const two = async (tag, o = {}) => { const c = await browses(tag, { disk: 'held', ...o }), X = await c.goes(), Y = await c.goes(); const at = c.whose(); await c.lands(); await turn(); return { c, X, Y, at, to: c.whose(), left: [c.has(c.A), c.has(X)], noted: o.GOESM ? null : await c.noted(Y).then(() => c.note()), went: (c.record().browserWent || []).map((w) => [w.from, w.to]) }; };
  const r = await two('two');
  ok(r.at === r.c.A && r.to === r.Y && same(r.left, [null, null]) && r.noted === r.Y && same(r.went, [[r.c.A, r.X], [r.X, r.Y]]), 'the browser is the third one\'s, and the two before have none: the steps are followed by the conversations they name, in their order', { to: r.to, went: r.went });
  const last = await two('two-red', { GOESM: cutOf(HALF, '(w) => w.key === step.key && w.at <= step.at', '(w) => w.at === step.at', 'the-last-alone'), disk: 'held' });
  const c2 = await browses('two-turned', { disk: 'held', GOESM: cutOf(HALF, '(w) => w.key === step.key && w.at <= step.at', '(w) => w.at === step.at', 'the-last-alone-2') }), X2 = await c2.goes(), Y2 = await c2.goes(), others = await c2.landsLast(), turned = c2.whose(); await others();
  ok(last.to === last.Y && turned === c2.A && Y2 !== X2, 'RED (the last step alone): where the later write is the first to land, that step names nobody who has the browser, and it goes nowhere', { turned });
  const c3 = await browses('two-turned-green', { disk: 'held' }); await c3.goes(); const Y3 = await c3.goes(), others3 = await c3.landsLast(), at3 = c3.whose(); await others3();
  ok(at3 === Y3 && c3.whose() === Y3, 'and by the product it is the third one\'s from that landing on, whatever lands behind it', { at3, now: c3.whose() });
  // the first write's answer comes last (a slow disk: asked for once more behind the second one's landing): the record keeps both steps
  const late = async (tag, GOESM = GOES) => { let shut = true; const c = await browses(tag, { disk: (p) => shut && !!(p.browserWent || []).length, GOESM }); c.slow = true; await c.goes(); await turn(8); shut = false; const Y = await c.goes(); await turn(8); const at = c.whose() === Y; c.slow = false; await c.looks(2); return [at, c.whose() === Y, (c.record().browserWent || []).length, c.record().browserKeyFor === Y, same(c.browser(), c.before)]; };
  const kept = await late('two-late'), lost = await late('two-late-red', cutOf(HALF, ' || GO.wentOf(s._browserWent).some((w) => w.key === row.key && w.at > steps[steps.length - 1].at)) return;', ') return;', 'the-earlier-judges'));
  ok(same(kept, [true, true, 2, true, true]) && same(lost, [true, true, 0, true, true]), 'the answer for the first one comes behind the second\'s: the record keeps both steps, for a start of the hub (RED, judged by the first one alone: the browser reads as somebody else\'s, and the record forgets how it came there)', { kept, lost });
}

console.log('— ③ A PLAN, A TERMINAL\'s CLEAR, A BRANCH');
{
  const p = await browses('plan'), X = await p.clear(cid('plan'), 'plan_mode_exit'); ok(p.whose() === X && same(p.browser(), p.before), 'a plan accepted with a fresh start goes on by itself, and that is its first word: the same at once', { whose: p.whose() });
  const t = await browses('terminal', { mode: 'terminal' }); await quietly(async () => { await t.w.start('sess-1', t.A, 'startup'); await t.w.clk.pass(60000); }); const Y = t.w.clears('sess-1');
  await quietly(async () => { await t.w.start('sess-1', Y, 'clear'); t.w.pc.talk(Y, { at: t.w.clk.now() + 20 }); await t.w.clk.pass(50); }); const yet = [idOf(t.s) === Y, t.whose() === t.A]; await t.speaks(Y); ok(same(yet, [true, true]) && t.whose() === Y && t.has(t.A) === null && same(t.browser(), t.before), 'a clear in a terminal, once its program\'s lock has proven it: at its first word as well', { yet, whose: t.whose() });
  const b = await browses('branch', { mode: 'terminal' }); await quietly(async () => { await b.w.start('sess-1', b.A, 'startup'); await b.w.clk.pass(60000); await b.w.prompt('sess-1', b.A); }); const Z = cid('branch');
  await quietly(async () => { b.w.pc.talk(Z, { at: b.w.clk.now(), parent: b.A }); await b.w.start('sess-1', Z, 'fork'); await b.w.clk.pass(14); b.w.pc.lock(b.s.program, Z, { since: b.w.clk.now() }); await b.w.clk.pass(40); });
  const made = [idOf(b.s) === Z, same(b.s.forkedFrom, [b.A]), b.whose() === b.A]; await b.speaks(Z); ok(same(made, [true, true, true]) && b.whose() === Z && same(b.browser(), b.before), 'and a branch made in a terminal: it is begun there as well', { made, whose: b.whose() });
}

console.log('— ④ AN OLDER ONE BROUGHT BACK, AND THE WAY BACK');
{
  const older = async (tag, o = {}) => {
    const c = await browses(tag, { mode: 'terminal', ...o }), { w, s, A } = c; await quietly(async () => { await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); }); const O = cid('old'); w.pc.talk(O, { at: w.clk.now() - 9 * 86400000 });
    await quietly(async () => { await w.start('sess-1', O, 'resume'); await w.clk.pass(20); w.pc.lock(s.program, O, { since: w.clk.now() }); await w.clk.pass(70000); }); return Object.assign(c, { O });
  };
  const c = await older('older'), held = (d) => BK.keyOf(d.s) === d.K && idOf(d.s) !== d.A, rec = c.record();
  ok(idOf(c.s) === null && same(c.browser(), EMPTY) && c.whose() === c.A && c.has(c.O) === null && c.note() === c.A, 'the window drops the browser, and it stays that of the one that was left: the older one takes nothing', { browser: c.browser(), whose: c.whose() });
  ok(rec.browserKey === null && rec.browserKeyFor === null && rec.nobody.browser === 'apart' && !held(c), 'in the record too, so nobody else has it in use: where the one before is opened, it gets its browser back', { key: rec.browserKey, nobody: rec.nobody });
  // a clear in that older one: what begins behind it is not begun behind the one that had the browser
  const N = c.w.clears('sess-1', cid('behind-old')); await quietly(async () => { await c.w.start('sess-1', N, 'clear'); c.w.pc.talk(N, { at: c.w.clk.now() + 20 }); await c.w.clk.pass(3000); });
  ok(idOf(c.s) === N && c.whose() === c.A && c.has(N) === null && same(c.browser(), EMPTY), 'cleared there, the next one makes its own at its first use, for the browser is still that of the one that was left', { now: idOf(c.s), why: (c.s._nobody || {}).why, whose: c.whose() });
  const kept = await older('older-red', { HUBS: cutOf(STAND, '...browser().apart(s, n, why), ', '', 'kept-in-the-window') }); ok(held(kept), 'RED (the window keeps it): it counts as in use there, by another one than its own', kept.browser());
  // cleared, and nobody has said a word yet: such a one may have no file, and nobody can tell whether it began here. The window keeps the browser in hand till it is known, over a start of the hub, and over a second clear
  const silent = async (how, tag = how, o = {}) => {
    const d = await browses(`silent-${tag}`, { mode: 'terminal', ...o }), { w, A } = d; await quietly(async () => { await w.start('sess-1', A, 'startup'); await w.clk.pass(60000); }); const X = w.clears('sess-1', cid('silent')); await quietly(async () => { await w.start('sess-1', X, 'clear'); await w.clk.pass(70000); });
    const at = [idOf(d.s), (d.s._nobody || {}).why, d.s._browserKey === d.K, d.whose() === A]; if (how === 'start') d.s = await d.starts({ waits: 70000 }); const Y = how === 'again' ? w.clears('sess-1', cid('second')) : X;
    await quietly(async () => { if (Y !== X) await w.start('sess-1', Y, 'clear'); w.pc.talk(Y, { at: w.clk.now() + 20 }); await w.clk.pass(50); await w.prompt('sess-1', Y); await w.clk.pass(3000); }); await turn();
    return { at, end: [idOf(d.s) === Y, d.whose() === Y, same(d.browser(), d.before)] };
  };
  const quiet3 = [await silent('spoken'), await silent('start'), await silent('again')], dropsIt = cutOf(HALF, "const LEFT = Object.freeze(['held', 'known', 'older', 'branch']);", "const LEFT = Object.freeze(['held', 'known', 'older', 'branch', 'no-file']);", 'no-file-is-older'), lost2 = [await silent('start', 'start-red', { GOESM: dropsIt }), await silent('again', 'again-red', { GOESM: dropsIt })];
  ok(quiet3.every((q) => same(q.at, [null, 'no-file', true, true]) && same(q.end, [true, true, true])), 'cleared and not spoken to for more than a minute: nothing has moved and the browser stands in the window; spoken to then, or after a start of the hub, or cleared once more before a word, it goes along', quiet3);
  ok(lost2.every((q) => q.at[2] === false && same(q.end, [true, false, false])), 'RED (not known is taken for an older one): after a start of the hub, or a second clear, the one that was left keeps it', lost2);
  const back = async (tag, elsewhere) => { const d = await older(tag); if (elsewhere) d.w.active.set('sess-2', { mode: 'chat', backend: 'claude', _browserKey: d.K, claudeSessionId: elsewhere === 'itself' ? cid('other') : d.A }); d.w.pc.lock(d.s.program, d.A, { since: d.w.clk.now() }); await quietly(async () => { await d.w.start('sess-1', d.A, 'resume'); await d.w.clk.pass(40); }); return d; };
  const home = await back('way-back'); ok(idOf(home.s) === home.A && same(home.browser(), home.before) && home.record().browserKey === home.K && home.whose() === home.A, 'its program back in the one before: the window has that one\'s browser again, in the record too', { now: idOf(home.s), browser: home.browser() });
  const gone = await back('way-back-taken', 'itself'); ok(idOf(gone.s) === gone.A && same(gone.browser(), EMPTY), 'unless another window has it in use by then: it is never in two', { now: idOf(gone.s), browser: gone.browser() });
}

console.log('— ⑤ THE DISK REFUSES THE RECORD');
{
  let n = 0;
  const once = await browses('refused-once', { disk: (p) => due(p) && n++ === 0 }), X = await once.goes(); await turn(6); ok(once.whose() === X && same(once.browser(), once.before) && n === 2, 'refused once, it is asked for once more, and goes along then', { whose: once.whose(), n });
  const c = await browses('refused', { disk: due }), Y = await c.goes(); await turn(8); const rec = c.record();
  ok(c.whose() === c.A && c.has(Y) === null && c.note() === c.A && same(c.rows, []), 'refused twice: nothing has moved. The browser, its note and its row are those of the one before', { whose: c.whose(), rows: c.rows });
  ok(idOf(c.s) === Y && same(c.browser(), EMPTY) && rec.claudeSessionId === Y && rec.browserKey === null && !rec.browserWent, 'the window has the new conversation and no browser, in its record as well, so that one makes its own at its first use', { browser: c.browser(), rec: [rec.claudeSessionId, rec.browserKey, rec.browserWent] });
  ok(c.lines.filter((l) => l.includes('its record did not take that')).length === 1 && c.lines.some((l) => l.includes(c.K) && l.includes(Y.slice(0, 8)) && l.includes(c.A.slice(0, 8))), 'and the journal says so once, by the three names', c.lines);
  const red = await browses('refused-red', { disk: due, GOESM: cutOf(HALF, 'if (ok === false && stands(id, s)) refused(id, s, step); else follow(', 'follow(', 'moved-all-the-same') }); await red.goes(); await turn(8); ok(red.whose() !== red.A && (red.record().browserWent || []).at(-1).waits === true, 'RED (moved all the same): the bindings say one thing, and the record that a start reads that it waits still', { whose: red.whose() });
  // …and one that is slow refuses nothing: the store's door gives up on its answer after some ten seconds, and goes on trying
  const slowly = async (tag, GOESM = GOES) => { let asks = 0; const c = await browses(tag, { disk: (p) => due(p) && ++asks > 0, GOESM }); c.slow = true; const X = await c.goes(); await turn(8); await c.looks(5);
    const at = [c.whose() === c.A, same(c.browser(), c.before), asks, c.rests.length]; await c.looks(8); const later = asks; c.disk = 'well'; c.slow = false; await c.looks(2); return { c, X, at, later, end: [c.whose() === X, same(c.browser(), c.before)] }; };
  const slow = await slowly('slow'), hasty = await slowly('slow-red', cutOf(HALF, 'return typeof patchMeta.waits === \'function\' && patchMeta.waits(s.sockName) === true;', 'return false;', 'slow-is-no'));
  ok(same(slow.at, [true, true, 1, 6]) && slow.later === 2 && same(slow.end, [true, true]) && slow.c.rests.every((ms) => ms === 5000) && !slow.c.lines.some((l) => l.includes('did not take that')), 'a slow disk refuses nothing: the window keeps the browser in hand and the bindings stand as they stood, it is looked at every five seconds and asked for once more a minute, and as the record is written the browser is the new one\'s', { at: slow.at, later: slow.later, end: slow.end });
  ok(same(hasty.end, [false, false]) && hasty.c.whose() === hasty.c.A, 'RED (slow is taken for a refusal): after two of those bounds the one that was cleared keeps the browser, and the new one starts with none', hasty.end);
  const no = await browses('slow-then-no', { disk: due }); no.slow = true; await no.goes(); await turn(8); await no.looks(2); no.slow = false; await no.looks(2); ok(no.whose() === no.A && same(no.browser(), EMPTY) && no.lines.filter((l) => l.includes('did not take that')).length === 1, 'slow first and refused then: refused', { whose: no.whose(), browser: no.browser() });
  const gone = await browses('slow-and-over', { disk: due }); gone.slow = true; const V = await gone.goes(); await turn(8); gone.w.active.delete('sess-1'); await gone.looks(1); ok(gone.whose() === V, 'and a window that ends while it waits is waited for no longer', { whose: gone.whose() });
  const ended = await browses('ended-first', { disk: 'held' }), Z = await ended.goes(); ended.w.active.delete('sess-1'); ended.disk = () => true; for (const f of ended.pend.splice(0)) f(); await turn(6);
  ok(ended.whose() === Z, 'a window that ended before its record was written has none any more: the browser is the new one\'s all the same, whose next start finds it', { whose: ended.whose() });
}

console.log('— ⑥ THE HUB ENDS BEHIND EACH WRITE');
{
  // behind none: the record names the one before still, and the program's own lock the next one
  const a = await browses('ends-first', { mode: 'terminal' }); await quietly(async () => { await a.w.start('sess-1', a.A, 'startup'); await a.w.clk.pass(60000); }); const X = a.w.clears('sess-1'); a.w.pc.talk(X, { at: a.w.clk.now() + 20 }); a.s = await a.starts(); const found = idOf(a.s) === X && a.whose() === a.A; await a.speaks(X);
  ok(found && a.whose() === X && same(a.browser(), a.before) && await a.noted(X), 'before the record was written: the start finds that its program went on, and the browser goes along at the next word', { found, now: idOf(a.s), whose: a.whose() });
  // behind the record
  const cut = async (tag, o = {}) => { const c = await browses(tag, o); c.landed(); const file = fs.readFileSync(c.file, 'utf8'), Y = await c.goes(); await c.noted(Y); fs.rmSync(path.join(c.profiles, c.K), { recursive: true }); NOTE.goesOn(c.profiles, c.K, [{ key: c.K, from: Y, to: c.A, at: 1 }]); await c.folder(c.K, c.A); return { c, Y, file }; };   // (the folder's note as it was, and what the module remembers of it)
  const b = await cut('ends-record'), t = await b.c.starts({ file: b.file, asks: false }), old = b.c.whose(); await quietly(() => SW.current().askAll()); await turn();
  ok(idOf(t) === b.Y && old === b.c.A && b.c.whose() === b.Y && b.c.has(b.c.A) === null && await b.c.noted(b.Y) && b.c.rows.at(-1) === b.c.K, 'behind the record and before the bindings: the start follows what the record says, and the note and the row with it', { old, whose: b.c.whose(), note: b.c.note() });
  const r = await cut('ends-record-red', { HUBS: cutOf(STAND, 'browser().atStart(only);', '', 'never-followed') }); await r.c.starts({ file: r.file }); ok(r.c.whose() === r.c.A, 'RED (a start that does not ask the records): it stays that of the one before, with a window of the next one that browses in it', { whose: r.c.whose() });
  // behind the bindings
  const n = await cut('ends-bindings'); n.c.moved.length = 0; await n.c.starts(); ok(n.c.whose() === n.Y && await n.c.noted(n.Y), 'behind the bindings and before the note: the note is made true at the start', { note: n.c.note() });
  ok(n.c.moved.length > 0 && n.c.moved.every((m) => m.again === true && m.first === n.c.A && m.to === n.Y), '…and what hangs on the conversation is told once more, as something that may have been done', n.c.moved);
  // the window ended with the hub: its record alone is left, and is put away behind this
  const d = await cut('ends-window'), dead = JSON.parse(J(d.c.record())); d.c.landed(); fs.writeFileSync(d.c.file, d.file); d.c.w.active.delete('sess-1'); d.c.on(true); const was = d.c.whose(); GOES.current().followed(dead); ok(was === d.c.A && d.c.whose() === d.Y && await d.c.noted(d.Y), 'its program ended too, once somebody had spoken to the new one: the record is followed before it is put away, so the next start of that conversation finds its browser', { whose: d.c.whose() });
  const BOOT = read('src/server/boot-restore.js'), at = BOOT.indexOf("require('./browser-goes-on.js').current().followed(dm);"), fn = BOOT.indexOf('\nfunction retireDeadSocket(');
  ok(at > fn && fn > 0 && at < BOOT.indexOf('writeSessionMeta(', fn) && at < BOOT.indexOf('owedByDead(', fn) && /_browserWent: Array\.isArray\(meta\.browserWent\) && meta\.browserWent\.length \? meta\.browserWent : null/.test(BOOT), 'WIRING: the retire of a dead run asks that before it writes anything, and a live one has the steps of its record', { at, fn });
  // a browser that went through two windows, and neither of the moves reached the bindings: the steps of both records in the order they were taken, whichever window's is read first (the one that ended is, at a start)
  const through = async (tag, o = {}) => {
    const c = await browses(tag, o), B = cid('second-of'), C = cid('third-of'), t = c.w.clk.now(); Object.assign(c.s, { _browserKey: null, _browserWent: [{ key: c.K, from: c.A, to: B, at: t + 1 }] });
    GOES.current().followed({ browserWent: [{ key: c.K, from: B, to: C, at: t + 2 }] }); GOES.current().atStart(); if (o.unread) await c.reads(); await turn(); return [c.whose() === C, c.has(B), c.has(c.A)];
  };
  const thr = [await through('through'), await through('through-unread', { unread: true })], thrRed = await through('through-red', { GOESM: cutOf(HALF, 'if (ended) ended.push(...its.flatMap((r) => r.steps));', '', 'each-by-itself') });
  ok(thr.every((x) => same(x, [true, null, null])), 'a browser that went on from one window to another, with the hub ended before the bindings had it: it is the last one\'s, also where the bindings are read later', thr); ok(thrRed[0] === false && thrRed[1] !== null, 'RED (each record by itself): the one in between has it, which was left since', thrRed);
  // the bindings' file is lost: it is made anew from the records
  const l = await browses('rebuilt'), Q = await l.goes(), rows = [rowOf({ browserKey: l.K, claudeSessionId: l.A }, 1000), rowOf(l.record(), 2000)], lost = async (tag, BBM) => (await madeAnew(tag, rows, BBM)).conversationOf(l.K); await l.noted(Q);
  const anew = await lost('lost'), redAnew = await lost('lost-red', cutOf(BINDS, 'followIn(doc, stepsIn(r.rows));', '', 'steps-not-read')); ok(anew === Q && redAnew === l.A, 'the bindings made anew from the records, where an older record of the one before names the key as well: it is the new one\'s (RED, by the first holder alone: the one before has it)', { anew, redAnew });
}

console.log('— ⑦ THE BINDINGS CANNOT BE READ YET');
{
  const c = await browses('unread', { unread: true }), X = await c.goes(), held = c.at.state(); await turn(); const at = [idOf(c.s) === X, c.whose(), c.rows.length]; await c.reads();
  ok(held === 'unknown' && same(at, [true, null, 0]) && c.whose() === X && c.has(c.A) === null && same(c.browser(), c.before) && await c.noted(X), 'the step is owed, and nothing is guessed; as the file reads it is the new one\'s, note and row with it', { at, whose: c.whose(), rows: c.rows });
  const Y = cid('other'), o = await browses('unread-anothers', { unread: true, holder: Y }), Z = await o.goes(); await o.reads(); const rec = o.record();
  ok(o.whose() === Y && o.has(Z) === null && same(o.browser(), o.before) && rec.browserKeyFor === Y && !rec.browserWent, 'one that turns out to be somebody else\'s stays that one\'s: the window browses on with it as before, and its record says whose it is, so the next one is never bound to it', { whose: o.whose(), rec: [rec.browserKeyFor, rec.browserWent] });
  const r = await browses('unread-red', { unread: true, BBM: cutOf(BINDS, 'S.owed = [...S.owed, { went, heard }].slice(-STEPS_MAX);', '', 'forgotten') }); await r.goes(); await r.reads(); ok(r.whose() === r.A, 'RED (not owed): it stays with the one before', { whose: r.whose() });
  // several browsers waited for that read: the pages are told once
  const told = async (tag, GOESM) => { const t = await browses(tag, { unread: true, GOESM }), at = t.w.clk.now(); GOES.current().atStart(); t.changed.length = 0; for (const [key, from] of [[t.K, t.A], [newKey(), cid('second')]]) GOES.current().followed({ browserWent: [{ key, from, to: cid('next'), at }] }); const then = t.changed.length; await t.reads(); return [then, t.changed]; };
  const once = await told('unread-told'), each = await told('unread-told-red', cutOf(HALF, 'const tellsLate = () => { if (late) return; late = true;', 'const tellsLate = () => {', 'each-of-them')); ok(same(once, [0, [{ start: true }]]) && each[1].length === 2, 'two browsers waited for it: the pages hear it once (RED: for each)', { once, each });
  // …also where the bindings have it already: the lists were made while nobody could say whose it is
  const still = async (tag, GOESM) => { const d = await browses(tag, { GOESM }), D = await d.goes(); d.landed(); d.whole = fs.readFileSync(d.file, 'utf8'); fs.rmSync(d.file); fs.mkdirSync(d.file); d.on(true); GOES.current().atStart(); d.changed.length = 0; await d.reads(); return [d.whose() === D, d.changed]; };
  const st = await still('unread-stands'), stRed = await still('unread-stands-red', cutOf(HALF, "if (!going) tellsLate(); else if (row.is !== 'stands') tell = true;", "if (row.is === 'stands') return; if (going) tell = true; else tellsLate();", 'stands-unsaid')); ok(same(st, [true, [{ start: true }]]) && same(stRed, [true, []]), 'one that had gone along before that start: the pages are told then as well (RED: they go on showing nobody\'s browser till the next change)', { st, stRed });
}

console.log('— ⑧ A KEY THAT A START ONLY OWED');
{
  const owes = (tag, o) => browses(tag, { key: '', owed: newKey(), ...o });
  const old = await owes('owed-old', { boundAt: -86400000 }), X = await old.goes(); ok(old.whose() === X && old.has(old.A) === null && BK.keyOf(old.s) === null, 'the conversation had that browser before this window: it goes along, and the new one finds it at its first use', { whose: old.whose(), key: BK.keyOf(old.s) });
  const Y = await old.goes(); ok(old.whose() === Y && old.has(X) === null, 'cleared again before anybody browsed: once more', { whose: old.whose() });
  const fresh = await owes('owed-new', { boundAt: 5000 }), Z = await fresh.goes(); ok(fresh.whose() === fresh.A && fresh.has(Z) === null && !fresh.record().browserWent, 'the start had only made it up: no browser stands there, nothing goes along, and the new one makes its own', { whose: fresh.whose(), went: fresh.record().browserWent });
  const red = await owes('owed-red', { boundAt: 5000, GOESM: cutOf(HALF, '...(s._browserKey ? {} : { had: Number(s.createdAt) }),', '', 'any-key') }), V = await red.goes(); ok(red.whose() === V, 'RED (whichever key): the one before loses the pick of its own start', { whose: red.whose() });
  for (const [tag, boundAt, is] of [['old', -86400000, true], ['new', 5000, false]]) { const u = await owes('owed-unread-' + tag, { boundAt, unread: true }), T = await u.goes(); await u.reads(); ok((u.whose() === T) === is && (u.whose() === u.A) === !is, `the bindings not read at the clear: the same question at the read (${tag}: ${is ? 'it goes along' : 'it stays'})`, { whose: u.whose() }); }
}

console.log('— ⑨ WHOSE IT IS');
{
  const E = cid('elsewhere'), c = await browses('anothers', { holder: E }), X = await c.goes(), rec = c.record(); ok(c.whose() === E && c.has(X) === null && same(c.browser(), c.before) && !rec.browserWent, 'a window that browsed with the browser of another conversation (its program had named another one than it was asked for) takes nothing along: that one keeps it', { whose: c.whose(), went: rec.browserWent });
  const own = newKey(), o = await browses('its-own'), Y = cid('has-one'); o.at.record(Y, own); await o.goes(Y); ok(o.whose() === o.A && o.has(Y) === own && same(o.browser(), EMPTY), 'one that has a browser of its own already (a record that never landed, and a start of the hub since): each keeps its own, and the window shows none until it is used', { whose: o.whose(), own: o.has(Y) });
  const n = await browses('not-kept'); NOTE.markNotKept(n.K); const Z = await n.goes(); ok(n.has(Z) === null && same(n.browser(), n.before) && !n.record().browserWent, 'a browser that is kept for nobody stands on in the window, and is bound to nobody', { browser: n.browser() });
  const none = await browses('no-key', { key: '', holder: '' }); const T = await none.goes(); ok(none.has(T) === null && !none.record().browserWent && same(none.lines.filter((l) => l.includes('[browser]')), []), 'a window that never browsed: nothing is said and nothing is written', none.lines);
  // rung two of a resume: the record of the one before, which an earlier window left, names the key still
  const ENV = read('src/server/browser-env.js'); ok(ENV.includes('const gave = new Set(bindings.spansOf(id)') && ENV.includes('!gave.has(r.browserKey)'), 'WIRING: a start of the one that was left does not take the key back from an older record of its own');
}

console.log('— ⑩ A PAIRED MACHINE');
{
  const c = await browses('there', { host: 'h1' }), X = await c.goes(); ok(idOf(c.s) === X && c.whose() === X && same(c.browser(), c.before), 'a chat there: the same key, for it stands in its program\'s own environment', { whose: c.whose() });
  const s = { host: 'h1', _browserKey: c.K, _browserWent: null, sockName: 'x', createdAt: 5 }, n = { was: X, named: cid('old-there'), left: true }, dropped = GOES.current().apart(s, n, 'older'), next = GOES.current().begins('sess-9', s, n, cid('behind'));
  ok(dropped === null && s._browserKey === c.K && n.browser === 'apart' && same(next, { browserKeyFor: X }), 'an older one brought back in a terminal there: its program browses on with the key of its environment, so the window keeps it in use, and what begins behind it is not bound to it', { dropped, n, next });
}

console.log('— ⑫ WHAT IT HAD ASKED A PERSON IS OVER');
{
  const c = await browses('asked', { disk: 'held' }), X = await c.clear(), at = c.left.slice(); await c.lands(); const step = (c.record().browserWent || [])[0] || {};
  ok(at.length === 1 && at[0].key === c.K && at[0].before === step.at && c.left.length === 1, 'said once, in the turn of the clear, before the disk has anything: a card in the chat is told while that chat still stands in the window', { left: c.left, step });
  const none = await browses('asked-none', { key: '', owed: newKey() }); await none.clear(); ok(none.left.length === 0, 'no browser in hand: nobody was asked over one', none.left);
  // the proof of the next one comes later than the end of the one before: what is asked in between is the next one's
  const between = async (tag, GOESM = GOES) => { const b = await browses(tag, { GOESM }), s = { _browserKey: b.K, _browserWent: null, sockName: 'x', createdAt: 5 }, n = { was: b.A, left: false }; GOES.current().lets(s, n); await b.w.clk.pass(900); const p = GOES.current().begins('sess-9', s, n, cid('later')); return [b.left[0].before, p.browserWent[0].at]; };
  const g = await between('between'), r = await between('between-red', cutOf(HALF, 'at: let0.at || Number(s._letGoAt) || now(),', 'at: now(),', 'at-the-proof'));
  ok(g[0] === g[1] && r[1] >= r[0] + 900, 'the step is of the moment the one before was let go, however late the next one is proven (RED, by the proof: a start of the hub would end what the next one asked in between)', { g, r });
  const s = { _browserKey: c.K }, had = c.left.length; await browses('asked-end').then((e) => { GOES.current().lets(s, { was: X }, { ending: true }); ok(e.left.length === 0 && c.left.length === had && read(STAND).includes('browser().lets(s, n, { ending });'), 'a window that ends: its conversation was not left for another one, and what ends with a browser has its own ends', e.left); });
  const h = await browses('asked-start'); await h.goes(); const w = h.record().browserWent[0]; h.left.length = 0; await h.starts(); ok(same(h.left, [{ key: h.K, before: w.at, again: true }]), 'said once more at a start of the hub, up to that same moment, for a store that had not written it yet', h.left);
  ok(read('src/server/mounts-plugins-wiring.js').includes('left: ({ key, before, again = false }) => { browserKeeper?.conversationLeft?.(key, { before }); if (!again) browserDialogs?.conversationLeft?.(key); browserTrace?.wentOn?.(key, before); },'), 'WIRING: the keeper of the browsers hears it, the watch of their pages, and the record of what is done in them');
  const LIVE = read('src/lib/browser-live-window.js'); ok(LIVE.includes("msg.marker.reason === 'went-on') { timeline.clear(); syncTrace(); }") && LIVE.includes('if (r && r.name !== st.named) { st.named = r.name; setTimeout(() => { if (!st.closed) renderTitle(); }, 0); }'), 'WIRING: an open live view stays, lists the steps of the new conversation from there on, and its title names that one');
}

console.log('— ⑪ WHO HAD IT BEFORE');
{
  const c = await browses('spans'), X = await c.goes(); await quietly(() => c.w.clk.pass(5000)); const Y = await c.goes(), [one, two] = c.record().browserWent; await turn();
  ok(same(c.at.spansOf(c.A), [{ key: c.K, from: 0, until: one.at }]) && same(c.at.spansOf(X), [{ key: c.K, from: one.at, until: two.at }]) && same(c.at.spansOf(Y), [{ key: c.K, from: two.at, until: null }]) && two.at > one.at, 'each conversation has its own part of what was done in that browser: up to the clear, between the two, and since', { A: c.at.spansOf(c.A), X: c.at.spansOf(X), Y: c.at.spansOf(Y) });
  ok(c.at.gaveAway(c.A) && c.at.gaveAway(X) && !c.at.gaveAway(Y) && !c.at.gaveAway(cid('stranger')), 'and of the two that were left it is known that theirs went on');
  // …and a start of one that was left is told so: its new browser is an empty one (its words: scripts/test-browser-kept-sweep.mjs)
  const order = async (EM) => { const E = EM.create({ dataDir: c.dataDir, log: { log() { }, warn() { } } }), of = async (x) => { const o = await E.startKeyOrder({ resumeId: x }); return [o.prior || '', o.code || '', o.kept === true].join(); }; return [await of(c.A), await of(Y), await of(cid('stranger'))]; };
  const said = await order(require('../src/server/browser-env.js')), mute = await order(cutOf('src/server/browser-env.js', 'const went = !code && id && !prior ? wentAlong(id) : null;', 'const went = null;', 'not-told'));
  ok(same(said, [',browser_went_along,true', `${c.K},,false`, ',,false']) && mute[0] === ',,false', 'the first one opened again: no browser of before, a new one that is kept, and the reason by its name; the last one has its own (RED: the reason is not said)', { said, mute });
  const LATE = read('src/server/browser-key.js'); ok(LATE.includes('!v.reuse && (e.wentAlong?.(v.conversationId) || ('), 'WIRING: a conversation that gets its browser only at its first command is told the same');
  const own = newKey(); c.at.record(c.A, own); ok(!c.at.gaveAway(c.A) && c.at.spansOf(c.A).length === 2, 'until one makes a new one'); const again = c.onDisk(); ok(same(Object.keys(again.before), [c.A, X]), 'the file keeps it', again.before);
  // the rule alone
  const doc = { byConversation: { a: { key: 'bk-00000001', at: 5 } } }, st = (from, to, at, more) => ({ key: 'bk-00000001', from, to, at, ...more }), f = (went, d = doc) => { const r = GO.follow(d, went); return [r.keys.map((k) => k.is).join(), Object.keys(r.byConversation).join(), r.changed]; };
  ok(same([f([st('a', 'b', 9)]), f([st('b', 'c', 9)]), f([st('a', 'b', 9)], { byConversation: { a: { key: 'bk-00000001' }, b: { key: 'bk-00000002' } } }), f([st('a', 'b', 9, { had: 6 })]), f([st('a', 'b', 9, { had: 4 })]), f([])], [['moved', 'b', true], ['anothers', 'a', false], ['has-own', 'a,b', false], ['moved', 'b', true], ['new', 'a', false], ['', 'a', false]]), 'the rule: moved, somebody else\'s, one of its own, had before then, made up since, nothing', [f([st('a', 'b', 9)]), f([st('b', 'c', 9)])]);
  const once = GO.follow(doc, [st('a', 'b', 9)]), twice = GO.follow(once, [st('a', 'b', 9)]); ok(same(doc, { byConversation: { a: { key: 'bk-00000001', at: 5 } } }) && !twice.changed && twice.keys[0].is === 'stands', 'asked again it changes nothing, and what it is handed is never changed', twice);
  const turned = (R) => { const r = R.follow(doc, [st('b', 'c', 9), st('a', 'b', 7)]); return [r.keys.map((k) => k.is).join(), Object.keys(r.byConversation).join()]; }, asRead = cutOf(RULE, 'dueOf(went).sort((a, b) => a.at - b.at)', 'dueOf(went)', 'as-read');
  ok(same(turned(GO), ['moved', 'c']) && !same(turned(asRead), ['moved', 'c']), 'steps handed in another order than they were taken (two windows\' records) are followed by their time (RED, as they were read: the browser stands with one that has left it)', { by: turned(GO), red: turned(asRead) });
  const many = GO.withStep(Array.from({ length: 40 }, (_, i) => st('c' + i, 'c' + (i + 1), i + 1)), st('c40', 'c41', 3)); ok(many.length === GO.WENT_MAX && many.at(-1).at === 41, 'a record names its last steps, and no two are of one moment', many.length);
}

console.log('— ⑬ WHAT A PERSON HAD PICKED FOR THE ONE THAT WAS LEFT STAYS ITS OWN');
{
  const WORK = { pick: { profileId: 'bp-00000007', origin: 'chosen', at: 3, by: 'user' }, cap: 4 }, HOME = { pick: { profileId: 'bp-00000008', origin: 'chosen', at: 5, by: 'user' }, cap: null };
  const c = await browses('picked', { disk: 'held' }); c.picks[c.K] = WORK; const X = await c.clear(); c.picks[c.K] = HOME; await c.lands(); await c.speaks(X); const step = c.record().browserWent[0], Y = await c.goes();
  ok(same([step.pick, step.cap], [WORK.pick, 4]) && same(c.at.leftPick(c.A), { key: c.K, ...WORK }) && same(c.at.leftPick(X), { key: c.K, ...HOME }) && c.at.leftPick(Y) === null, 'the step says the profile and the number of browsers picked for the one that is left, as they stood at the clear, and beside the bindings each one that was left has its own', { step, A: c.at.leftPick(c.A), X: c.at.leftPick(X) });
  ok(same(c.onDisk().before[c.A], [{ key: c.K, until: step.at, ...WORK }]), 'in their file too', c.onDisk().before);
  const b = await browses('picked-unread'); b.picks[b.K] = null; await b.goes(); ok(!('pick' in b.record().browserWent[0]) && same(b.at.leftPick(b.A), { key: b.K }), 'where nobody can read what was picked just then, the step says nothing of it: no pick and not known are two answers', b.record().browserWent);
  // the proof of the next one comes later than the end of the one before: a pick made in between is the next one's
  const between = async (tag, GOESM = GOES) => { const d = await browses(tag, { GOESM }), s = { _browserKey: d.K, _browserWent: null, sockName: 'x', createdAt: 5 }, n = { was: d.A, left: false }; d.picks[d.K] = WORK; GOES.current().lets(s, n); d.picks[d.K] = HOME; return GOES.current().begins('sess-9', s, n, cid('later')).browserWent[0].pick.profileId; };
  const at = await between('picked-between'), red = await between('picked-between-red', cutOf(HALF, '...(let0.key === key ? let0.has : has(key))', '...has(key)', 'as-proven')); ok(at === WORK.pick.profileId && red === HOME.pick.profileId, 'as it stood when that one was let go, however late the next one is proven (RED, by the proof: the pick of the next one is told as the first one\'s)', { at, red });
  // how a start of the one that was left names it, where a fork names its parent's key
  const OWN = require('../src/server/browser-env.js'), named = (EM, x) => EM.create({ dataDir: c.dataDir, log: { log() { }, warn() { } } }).leftRef(x);
  ok(same([named(OWN, c.A), named(OWN, X), named(OWN, Y), named(OWN, cid('stranger'))], [`left:${c.A}`, `left:${X}`, '', '']) && GO.leftIn(`left:${c.A}`) === c.A && GO.leftIn(c.K) === '', 'its next start names it itself; the one that has the browser, and a stranger, have nothing of the kind', named(OWN, c.A));
  c.at.record(c.A, newKey()); const none = named(OWN, c.A), again = named(cutOf('src/server/browser-env.js', "if (!id || (!waits && priorKeyFor(id))) return '';", "if (!id) return '';", 'left-for-ever'), c.A); ok(none === '' && again === `left:${c.A}`, 'and once it has a browser of its own, what is picked there counts (RED: the pick from before the clear, for ever)', { none, again });
  // …and that start takes no browser from an older record of its own
  const o = await browses('old-record'); await o.goes(); const dir = path.join(o.dataDir, 'session-meta'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'cw-7-1000.json'), J({ webuiSessionId: 'sess-7-1000', backend: 'claude', claudeSessionId: o.A, backendSessionId: o.A, browserKey: o.K, browserKeyFor: o.A }));
  const prior = async (EM) => { const E = EM.create({ dataDir: o.dataDir, log: { log() { }, warn() { } } }); await E.recordsRead(); return E.priorKeyFor(o.A); }, p = await prior(OWN), pRed = await prior(cutOf('src/server/browser-env.js', ' && !gave.has(r.browserKey)', '', 'by-the-old-record'));
  ok(p === '' && pRed === o.K, 'an older record of the one that was left names the key still: its start does not take it from the new one (RED: two conversations with one browser)', { p, pRed });
}

console.log('— ⑭ BEFORE THE FIRST WORD: CLOSED, PRESSED ON, CLEARED AGAIN, THE HUB ENDED');
{
  // closed: nobody can open the new one, and nothing has to be taken back
  const as = (c) => [c.whose() === c.A, same(c.at.spansOf(c.A), [{ key: c.K, from: 0, until: null }]), c.at.gaveAway(c.A)], still = [true, true, false];
  const closed = async (tag, o = {}, first = async () => { }) => { const c = await browses(tag, o), X = await c.clear(); await first(c, X); const paid = c.s._nextWaits === false; await c.ends(); return { c, X, paid, is: as(c) }; };
  const a = await closed('closed'), red = await closed('closed-red', { HUBS: cutOf(STAND, 'begins(id, s, n, x, { word });', 'begins(id, s, n, x, { word: true });', 'at-the-clear') });
  ok(same(a.is, still) && a.c.has(a.X) === null && a.c.note() === a.c.A && same([a.c.moved, a.c.rows], [[], []]) && !a.c.onDisk().before, 'cleared, and its window closed before a word: the browser is the first one\'s as it always was, the whole of its record with it, and no list and no note was touched', { is: a.is, file: a.c.onDisk(), moved: a.c.moved });
  ok(red.c.whose() === red.X && red.c.has(red.c.A) === null, 'RED (it goes along at the clear): the browser with its tabs belongs to a conversation that nobody can open, and the first one starts with none', { whose: red.c.whose() });
  const press = (c) => quietly(() => c.w.ops.handPick(c.s, { effort: 'high' })), p = await closed('pressed', {}, press), pRed = await closed('pressed-red', { HUBS: cutOf(STAND, 'if (!mayReturn) browser().ends(id, s);', 'if (s._nextWaits === false) browser().spoken(id, s); if (!mayReturn) browser().ends(id, s);', 'paid-is-spoken-to') }, press);
  ok(p.paid && same(p.is, still) && p.c.has(p.X) === null && pRed.paid && pRed.c.whose() === pRed.X, 'a press on a setting is no word: the settings of the window are the new one\'s from there on, and the browser stays where it is (RED, whoever has the settings counts as spoken to: it goes to one that nobody can open)', { paid: p.paid, is: p.is, red: pRed.is });
  // …made while the chat is nobody yet: what the one before was left out of is not on the disk for the new one. (In a chat alone: a terminal's settings are not pressed in its window)
  const early = async (tag, o = {}) => { let shut = 'EIO'; const c = await browses(tag, { outs: { along: () => shut || true }, ...o }), { s } = c, X = await c.clear(), nobody = !!s._nobody && idOf(s) === null; await press(c); shut = ''; await quietly(async () => { SW.current().payAll(); await turn(20); }); const at = [nobody, idOf(s) === X, s._nextWaits === false, c.whose() === c.A]; await c.ends(); return [...at, c.whose() === c.A]; };
  const pe = await early('pressed-early'), peRed = await early('pressed-early-red', { HUBS: cutOf(STAND, 'begins(id, s, n, x, { word });', 'begins(id, s, n, x, { word: answered });', 'press-is-a-word') }); ok(same(pe, [true, true, true, true, true]) && same(peRed, [true, true, true, false, false]), 'and the same press before the window knows its next one: that one has the settings from its first moment, and the browser waits all the same (RED, the press counts as a word there)', { pe, peRed });
  // what is a word: a person's message, a wake and a job's word (each comes to its program as a prompt), its program's own answer, and the end of a turn
  const TOLD = 'src/agent-routes.js', deaf = cutOf(TOLD, 'firstOfNext.add(req); standing().word(id, s);', 'firstOfNext.add(req);', 'no-word', ['    standing().word(hit[1], hit[0]);', '    ']).setupAgentRoutes;
  const says = (c, X) => c.says({ type: 'assistant', session_id: X, message: { model: 'made-up', content: [{ type: 'text', text: 'yes' }] } }), stops = (c, X) => quietly(async () => { await c.w.hook('GET /api/agent/stop-check', 'sess-1', X); await turn(); }), asks = (c, X) => c.speaks(X);
  const by = async (tag, how, o) => { const { c, X } = await closed(tag, o, how); return c.whose() === X && c.has(c.A) === null; }, words = [await by('by-prompt', asks), await by('by-answer', says), await by('by-stop', stops)];
  const unheard = [await by('by-prompt-red', asks, { AR: deaf }), await by('by-answer-red', says, { HUBS: cutOf(STAND, "marked(id, s, n.named, 'spoken'); else word(id, s); }", "marked(id, s, n.named, 'spoken'); }", 'answers-to-nobody') }), await by('by-stop-red', stops, { AR: deaf })];
  ok(same(words, [true, true, true]) && same(unheard, [false, false, false]), 'a prompt, an answer of its program, or the end of a turn there: each is the first word, and then the browser stays the new one\'s when the window closes (RED each, the hook\'s calls or that answer not heard: it does not)', { words, unheard });
  const w = await browses('waits-of-hub'); await w.clear(); ok(GOES.waits(w.s) && !GOES.waits({ ...w.s, _nobody: { left: true }, claudeSessionId: null, backendSessionId: null }), 'the window says that its browser waits, while it holds that one');
  // cleared again
  const d = await browses('cleared-twice'), D1 = await d.clear(), one = d.record().browserWent[0], D2 = await d.clear(), list = d.record().browserWent, then = as(d); await d.speaks(D2);
  ok(list.length === 1 && same(list[0], { ...one, to: D2 }) && same(then, still) && d.whose() === D2 && same(d.at.spansOf(D1), []) && same(d.at.spansOf(d.A), [{ key: d.K, from: 0, until: one.at }]), 'two clears in a row without a word: one step, from the last one that somebody spoke to, to the newest; nothing is kept of the one in between', { list, one, spans: d.at.spansOf(d.A) });
  const m = await browses('closed-middle'), M1 = await m.goes(); await quietly(() => m.w.clk.pass(1000)); const M2 = await m.clear(), [first] = m.record().browserWent; await m.ends(); ok(m.whose() === M1 && m.has(M2) === null && same(m.at.spansOf(m.A), [{ key: m.K, from: 0, until: first.at }]) && same(m.at.spansOf(M1), [{ key: m.K, from: first.at, until: null }]), 'closed then: it is the last one\'s that somebody spoke to, no further back', { whose: m.whose(), A: m.at.spansOf(m.A) });
  // the hub ends in between: the window lives, or its record alone is left, or the bindings are lost with it
  const h = await browses('hub-ends'), H = await h.clear(); h.moved.length = 0; h.s = await h.starts(); const at = [idOf(h.s) === H, ...as(h), h.moved.length, same(h.browser(), h.before)]; await h.speaks(H); ok(same(at, [true, ...still, 0, true]) && h.whose() === H, 'the hub starts anew: its record says that the step waits, so nothing of it is followed; the window has the browser in hand, and at the first word it goes along', { at, whose: h.whose() });
  const dead = async (tag, spoken) => { const x = await browses(tag), N = await x.clear(); if (spoken) await x.speaks(N); const rec = JSON.parse(J(x.record())); x.landed(); x.w.active.delete('sess-1'); x.on(true); GOES.current().followed(rec); GOES.current().atStart(); await turn(); return x.whose() === x.A ? 'first' : x.whose() === N ? 'next' : x.whose(); };
  const dd = [await dead('dead', false), await dead('dead-spoken', true)]; ok(same(dd, ['first', 'next']), 'its program ended with the hub: the same, and one that somebody had spoken to keeps it', dd);
  const e = await browses('lost-open'), E = await e.clear(), rows = [rowOf(e.record(), 2000)], whoseOf = async (tag, BBM) => { const b = await madeAnew(tag, rows, BBM); return [b.conversationOf(e.K) === e.A, b.lookup(E) || null]; };
  const anew = await whoseOf('lost-waits'), aRed = await whoseOf('lost-waits-red', cutOf(BINDS, "sid: open && open.key === key ? open.from : bindableIdOf(", 'sid: bindableIdOf(', 'record-says-nothing')); ok(rows[0][0] === e.K && same(anew, [true, null]) && same(aRed, [false, null]), 'the bindings\' file is lost as well: made anew from that record, the browser is the first one\'s (RED: it is nobody\'s, and the first one starts with none)', { anew, aRed });
  const forks = async (tag, BBM = BB) => { const c = await browses(tag, { BBM }); await c.clear(); return c.at.implicitForks(); }, f = [await forks('no-fork'), await forks('no-fork-red', cutOf(BINDS, ' || GO.openOf(meta && meta.browserWent)) return false;', ') return false;', 'said-as-a-fork'))]; ok(same(f, [0, 1]), 'the journal does not call it a conversation that was locked elsewhere (RED: it does, at each clear)', f);
  // the rule alone
  const K = 'bk-00000001', st = (from, to, more) => ({ key: K, from, to, at: 5, ...more }), doc = { byConversation: { a: { key: K, at: 1 } } }, asStep = cutOf(RULE, 'stepsOf(v).filter((w) => !w.waits)', 'stepsOf(v)', 'followed-at-once'), goes = (R) => { const r = R.follow(doc, [st('a', 'b', { waits: true })]); return [r.keys.length, Object.keys(r.byConversation).join()]; };
  ok(same([goes(GO), goes(asStep)], [[0, 'a'], [1, 'b']]), 'the rule: a step that waits is followed by nothing (RED: it is)', [goes(GO), goes(asStep)]);
  const W = (l) => l.map((x) => [x.key.slice(-1), x.from, x.to, x.at, x.waits === true]), next = st('b', 'c', { waits: true, at: 9 }), other = { ...next, key: 'bk-00000002' };
  ok(same([W(GO.withStep([st('a', 'b', { waits: true })], next)), W(GO.withStep([st('a', 'b', { waits: true })], { ...next, waits: undefined })), W(GO.withStep([st('a', 'b')], next)), W(GO.withStep([st('a', 'b', { waits: true })], other))], [[['1', 'a', 'c', 5, true]], [['1', 'a', 'c', 5, false]], [['1', 'a', 'b', 5, false], ['1', 'b', 'c', 9, true]], [['2', 'b', 'c', 9, true]]]), 'one more step takes the place of one that waited, as that one was left; of another browser: that one waits for nobody any more');
}

console.log('— ⑮ …AND STARTED ONCE MORE, OR THE FIRST ONE OPENED, BEFORE THAT WORD');
{
  const G = () => GOES.current(), windowOf = (c, x, more) => ({ ...c.s, claudeSessionId: x, backendSessionId: x, agentToken: `vsst_of-${x}`, _nobody: null, _nextWaits: false, _browserKey: null, _browserWent: null, ...more });
  /** a Restart, as a start does it (src/ws-create.js): that window ends, and another one is started with the same conversation. It asks for the step first */
  const restarts = async (c, x) => { await c.ends(); const step = G().opens(x); c.s = windowOf(c, x, { _browserKey: step ? step.key : null, _browserWent: step ? [step] : null }); c.w.active.set('sess-1', c.s); c.w.records.set(c.s.sockName, { claudeSessionId: x, backendSessionId: x, browserKey: c.s._browserKey, browserKeyFor: step ? step.from : null, browserWent: c.s._browserWent }); await turn(); return step; };
  const r = await browses('restarted'), X = await r.clear(), was = r.record().browserWent[0], step = await restarts(r, X), at = [r.whose() === r.A, G().holderOf(r.K) === r.A, r.moved.length, GOES.partsOf({ session: r.s, conversationId: X, bindings: r.at }).key === r.K]; await r.speaks(X);
  ok(same(step, was) && same(at, [true, true, 0, true]) && r.whose() === X && r.record().browserKeyFor === X && same(r.at.spansOf(r.A), [{ key: r.K, from: 0, until: was.at }]), 'a Restart before a word: the new window has the same browser in hand, by the same step, which waits on; at the first word it goes along', { step, at, whose: r.whose() });
  const red = await browses('restarted-red', { HUBS: cutOf(STAND, 'if (!mayReturn) browser().ends(id, s);', '', 'forgotten-with-it') }), RX = await red.clear(); ok(await restarts(red, RX) === null && red.whose() === red.A, 'RED (nothing is remembered): the tabs that went along at the clear are gone at the Restart');
  const o = await browses('restarted-onward'), O1 = await o.clear(); await restarts(o, O1); await restarts(o, O1); const O2 = await o.clear(), l = o.record().browserWent; await o.ends(); ok(l.length === 1 && l[0].from === o.A && l[0].to === O2 && o.whose() === o.A && o.has(O1) === null, 'started once more, twice, cleared there and closed, with no word in all of that: the first one has it still', { l, whose: o.whose() });
  const s = await browses('spoken-and-ended'), S = await s.goes(); await s.ends(); const own = G().opens(S); const far = await browses('may-return', { host: 'h1' }), F = await far.clear(); await far.ends({ mayReturn: true }); ok(own === null && G().opens(F) === null && G().opens(cid('stranger')) === null && s.whose() === S, 'one that has it for its own, a window of a paired machine that this hub only lets go, any other conversation: a start asks, and nothing is handed over');
  ok(/\.ended\(id, s, \{ mayReturn: true \}\)/.test(read('src/server/boot-restore.js')) && read(WRITER).includes(".current().ended(id, session, { mayReturn: !!mayRunMark });"), 'WIRING: such a window is let go so at a start of the hub, and at a link that ended while the program there may run on');
  // the first one is opened meanwhile, in that same browser: it is its own
  const opened = async (tag, GOESM) => { const c = await browses(tag, { GOESM }), N = await c.clear(); await c.ends(); G().opens(c.A); c.w.active.set('sess-3', windowOf(c, c.A, { sockName: 'cw-first', _browserKey: c.K })); const now = G().opens(N); c.w.active.delete('sess-3'); return [now, G().opens(N)].map((y) => y !== null); };
  const f = [await opened('first-opened'), await opened('first-opened-red', cutOf(HALF, 'for (const [y, o] of HELD) if (o.from === x) HELD.delete(y);', '', 'both-may', ['if (!o || inUse(o.key, null)) return null;', 'if (!o) return null;']))]; ok(same(f, [[false, false], [true, true]]), 'where the first one was opened in between, it has that browser, then and later (RED: the other one takes it out of its window)', f);
  // …or while the cleared window has it in hand: it was given one for that run alone
  // (`over`: that window is over by the time of the word. The hub that opened it knows what it gave; a hub started since reads it from the window's record)
  const beside = async (tag, { GOESM, over = false } = {}) => { const c = await browses(tag, { GOESM }), N = await c.clear(), K2 = newKey(); c.w.active.set('sess-2', windowOf(c, c.A, { sockName: 'cw-first', _browserKey: K2 })); c.w.records.set('cw-first', { claudeSessionId: c.A, backendSessionId: c.A, browserKey: K2, browserKeyFor: BB.KEY_FOR_NONE }); if (over) { BK.noteBeside(c.A, K2); c.w.active.delete('sess-2'); } const own = c.has(c.A) === c.K; await c.speaks(N); return [own, c.whose() === N, c.has(c.A) === K2]; };
  const b = [await beside('beside'), await beside('beside-over', { over: true })], bRed = [await beside('beside-red', { GOESM: cutOf(HALF, 'addressableId(o) === x) keep(i, o, { browserKeyFor: x });', 'addressableId(o) === x) continue;', 'for-that-run-alone') }), await beside('beside-over-red', { over: true, GOESM: cutOf(HALF, 'bound().record(x, beside(x));', '', 'over-and-gone') })];
  ok(same(b, [[true, true, true], [true, true, true]]) && same(bRed, [[true, true, false], [true, true, false]]), 'the first one opened in another window while the next one waits browses with one beside it; from the first word to the next one on that is its own, also where that window is over by then (RED: its next start has none)', { b, bRed });
  // no browser stood in the cleared window (a start whose disk did not answer), and the first one is opened again and browses: as any start of it gives the key, or its first browser command (`before`: that was so already at the clear)
  const ENV = { variant: 'D', pairs: [] }, hand = (w, key) => BK.applyKey(w, { key, env: ENV, pin: null });
  const taken = async (tag, { GOESM, before = false } = {}) => { const key = newKey(), c = await browses(tag, { key: '', owed: key, boundAt: -86400000, GOESM }), opens = () => { const w = windowOf(c, c.A, { sockName: 'cw-first' }); c.w.active.set('sess-2', w); hand(w, key); }; if (before) opens(); const N = await c.clear(); if (!before) opens(); c.w.active.delete('sess-2'); await c.speaks(N); return [c.whose() === c.A, c.has(N), c.record().browserWent || null]; };
  const t = [await taken('taken'), await taken('taken-before', { before: true })], tRed = [await taken('taken-red', { GOESM: cutOf(HALF, 'over = (w) => !!w && w.key === key && !(its && its.to === w.to);', 'over = () => false;', 'waits-on') }), await taken('taken-before-red', { before: true, GOESM: cutOf(HALF, 'if (!s._browserKey && (inUse(key, s) || !(Number(s.createdAt) > 0))) return null;', 'if (!s._browserKey && !(Number(s.createdAt) > 0)) return null;', 'out-of-its-hand') })];
  ok(same(t, [[true, null, null], [true, null, null]]) && tRed.every((x) => x[0] === false), 'no browser stood in the cleared window yet, and the first one, opened again, has browsed with it since: it keeps it, also when that window is closed, and the new one makes its own (RED: the pages it opened go along at the word)', { t, tRed });
  // …and where the cleared window is over: one started once more has it no more, but a start of its own that came to nothing asks again
  const late = async (tag, own, GOESM) => { const c = await browses(tag, { GOESM }), N = await c.clear(); await c.ends(); const step = own ? G().opens(N) : null; hand(windowOf(c, own ? N : c.A, { _browserWent: step ? [step] : null }), c.K); return G().opens(N) !== null; };
  const lt = [await late('late-first', false), await late('late-own', true)], ltRed = [await late('late-first-red', false, cutOf(HALF, 'for (const [y, w] of HELD) if (over(w)) HELD.delete(y);', '', 'held-on')), await late('late-own-red', true, cutOf(HALF, ' && !(its && its.to === w.to);', ';', 'its-own-too'))]; ok(same([lt, ltRed], [[false, true], [true, false]]), 'the same where that window is over: the first one has browsed since, so a start of the next one gets nothing of it; a start of the next one that came to nothing does not count (RED both ways)', { lt, ltRed });
  // …and a cleared window that the hub lists only after the first one was opened with that browser (its record was not read yet): asked at the word
  const listed = async (tag, GOESM) => { const c = await browses(tag, { GOESM }), N = await c.clear(); c.w.active.set('sess-2', windowOf(c, c.A, { sockName: 'cw-first', _browserKey: c.K })); c.changed.length = 0; await c.speaks(N); const rec = c.record(); return [c.whose() === c.A, c.has(N), c.s._browserKey, rec.browserKey, rec.browserWent, c.changed.length]; };
  const li = await listed('listed-late'), liRed = await listed('listed-late-red', cutOf(HALF, 'if (inUse(step.key, s)) {', 'if (false) {', 'under-its-hand')); ok(same(li, [true, null, null, null, null, 1]) && liRed[0] === false, 'the first one browses with it in another window by the time of the word: it stays that one\'s, the cleared window drops it, and the new one makes its own at its first use (RED: it goes along, out of the hand of the one that browses there)', { li, liRed });
  // …and what is remembered for a Restart is over with the word: the bindings cannot be read later on, and nobody could say then that this step was followed long ago
  const forgets = async (tag, GOESM) => { const c = await browses(tag, { GOESM }), N = await c.clear(); await restarts(c, N); await c.speaks(N); const its = c.whose() === N; await c.ends(); c.at.state = () => 'unknown'; return [its, G().opens(N)]; };
  const fo = await forgets('word-forgets'), foRed = await forgets('word-forgets-red', cutOf(HALF, 'HELD.delete(step.to);\n    if (inUse(', '\n    if (inUse(', 'held-for-good')); ok(same(fo, [true, null]) && foRed[0] && (foRed[1] || {}).waits === true, 'spoken to after a Restart, and closed: a later start of it is handed no step that waits, also while the bindings cannot be read (RED: it is, and its browser counts as the first one\'s again)', { fo, foRed });
  // one that waits, an older one brought back, and one begun behind that: the browser that one makes is nobody else's
  const other = async (tag, GOESM) => { const c = await browses(tag, { GOESM }); await c.clear(); const K2 = newKey(); hand(c.s, K2); return [G().holderOf(K2), G().holderOf(c.K)]; };
  const ot = await other('other-key'), otRed = await other('other-key-red', cutOf(HALF, 'if (o && o.key === key) return o.from;', 'if (o) return o.from;', 'any-key')); ok(same(ot, ['', '']) && otRed[0] !== '', 'a window whose step waits and that has another browser in hand by now: that one is not judged as the first one\'s (RED: it stays open to whoever the first one\'s lists admit)', { ot, otRed });
  const CREATE = read('src/ws-create.js'), order = ["const goes = resumeAsk && integrationOn ? require('./server/browser-goes-on.js').current().opens(resumeAsk) : null;", "typeof be0.startKeyOrder === 'function'", 'if (goes) keptOrder = { prior: goes.key };', 'const prior = resumeAsk ? (keptOrder ? keptOrder.prior', 'if (goes && bk.key === goes.key) session._browserWent = [goes];', 'session._browserWent && session._browserWent[0].waits ? session._browserWent[0].from : String(data.resumeId)', 'browserWent: session._browserWent || undefined,'].map((x) => CREATE.indexOf(x));
  ok(order.every((x, i) => x > (i ? order[i - 1] : 0)), 'WIRING: a start asks that before it looks for its key, takes that key for the conversation\'s own, and its record keeps the step and whose the browser is till then', order);
}

console.log('— ⑯ A START OF THE HUB FOLLOWS ALL WINDOWS IN ONE GO');
{
  // two windows that both live, and neither of the moves reached the bindings; the later one is read first
  const both = async (tag, GOESM = GOES) => {
    const c = await browses(tag, { GOESM }), B = cid('second-of'), C = cid('third-of'), t = c.w.clk.now(); Object.assign(c.s, { _browserKey: null, _browserWent: [{ key: c.K, from: c.A, to: B, at: t + 1 }] });
    const later = { mode: 'chat', backend: 'claude', sockName: 'cw-later', createdAt: t, claudeSessionId: C, backendSessionId: C, _browserKey: c.K, _browserWent: [{ key: c.K, from: B, to: C, at: t + 2 }] }; c.w.active.clear(); c.w.active.set('sess-2', later); c.w.active.set('sess-1', c.s);
    c.changed.length = 0; c.moved.length = 0; GOES.current().atStart(); await turn(); return { is: [c.whose() === C, c.has(B), c.has(c.A)], kept: (later._browserWent || []).length, told: c.changed, moved: c.moved.map((m) => [m.first === c.A, m.to === C, m.again, m.quiet]) };
  };
  const g = await both('all-windows'), red = await both('all-windows-red', cutOf(HALF, 'follow(late ? its.filter((r) => late.has(r.steps[0].key)) : its, { start: true });', 'for (const r of its) follow([r], { start: true });', 'each-by-itself-2'));
  ok(same(g.is, [true, null, null]) && g.kept === 1 && same(g.told, [{ start: true }]) && same(g.moved, [[true, true, true, true]]), 'a browser that went on from one living window to another: by the time of each step, whichever record is read first, and the pages are told once, at the end', g);
  ok(red.is[0] === false && red.kept === 0, 'RED (each window by itself): the one in between has it, and the window it stands in forgets how it came there', red);
}

console.log('— ⑰ A PAIRED MACHINE KEEPS THE KEY WHERE ITS PROGRAM HAS IT');
{
  const refused = async (tag, GOESM = GOES) => { const c = await browses(tag, { host: 'h1', disk: due, GOESM }); await c.goes(); await turn(8); return [c.whose() === c.A, same(c.browser(), c.before), c.record().browserKeyFor === c.A]; };
  const own = async (tag, GOESM = GOES) => { const o = await browses(tag, { host: 'h1', GOESM }), Y = cid('has-one'); o.at.record(Y, newKey()); await o.clear(Y); return [o.whose() === o.A, same(o.browser(), o.before), o.record().browserKeyFor === o.A]; }, all = (tag) => cutOf(HALF, '(s.host ? { browserKeyFor: whoseIs } : drops(s))', 'drops(s)', tag);
  const r = [await refused('there-refused'), await own('there-own')], red = [await refused('there-refused-red', all('drops-there')), await own('there-own-red', all('drops-there-2'))];
  ok(r.every((x) => same(x, [true, true, true])), 'the disk refuses the record twice, or the next one has a browser already: the program there browses on with the key of its environment, so the window keeps it in use, and its record says whose it is', r); ok(red.every((x) => x[1] === false), 'RED (dropped there too): the first one, opened again, is handed a browser that another program uses', red);
}

console.log('— ⑱ WHAT THE HUB HAS READ ALREADY, AND A RECORD WITH NO BROWSER IN HAND');
{
  // the start's judge: this start read a record that says «that conversation has that browser», and then the chat was cleared
  const judged = async (tag, BBM = BB) => { const c = await browses(tag, { BBM }); c.landed(); c.metas = [[c.K, c.A, c.A, '', c.A, 1000, []]]; c.on(true); c.at.record(cid('stranger'), newKey()); await c.at.judged(); const X = await c.goes(); return [c.whose() === X, c.at.record(c.A, newKey()) === true, c.has(c.A) !== null]; };
  const j = await judged('judge'), jr = await judged('judge-red', cutOf(BINDS, "if (J && J.state === 'ok') followJudge(J, done);", '', 'judge-not-told')); ok(same(j, [true, true, true]) && same(jr, [true, false, false]), 'the first one opened again gets a browser of its own, though the records read at this start named the one before as its (RED: refused at each start of it, and it browses with nothing that is kept)', { j, jr });
  // the bindings made anew from a record whose window has no browser in hand
  const l = await browses('no-key-in-hand'), Q = await l.goes(), bb = await madeAnew('lost-no-key', [rowOf({ browserKey: l.K, claudeSessionId: l.A, browserKeyFor: l.A }, 1000), rowOf({ claudeSessionId: Q, browserWent: l.record().browserWent }, 2000)]); ok(bb.conversationOf(l.K) === Q, 'the bindings made anew: a record that only says where its browser went counts too', { whose: bb.conversationOf(l.K) });
  ok(/patchMeta: patchSessionMeta,/.test(read('src/server/mounts-plugins-wiring.js')) && /patchSessionMeta,/.test(read('server.js')), 'WIRING: the hub hands over the door of the records that says when a write has landed');
}

report();
