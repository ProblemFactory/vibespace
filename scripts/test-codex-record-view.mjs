#!/usr/bin/env node
// test-codex-record-view.mjs — FAST (in-process, the two real threads over scratch files; no hub, no program): THE HISTORY OF A CODEX CONVERSATION THAT NOBODY RUNS, SHOWN FROM ITS RECORD (src/server/record-view.js `may`, `view`, `wholly`; row B-333c).
//   ① over the made-up and the real conversations: the same cards at the same places as the road that reads the files, the cards of what was made and a browser's among them, the same over the chat; and each card whole, though the record has a part of some
//   ② where nobody is made to wait, or it runs, or another machine has it, or its files are not to be had: as before
//   ③ it went on meanwhile: the next window has the new turns, and the one that stands keeps its places
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';
import { codexWorlds } from './lib/codex-worlds.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, HOME = scratchDir('codex-record-view');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its sessions are this scratch HOME's
const { S, store, session, one, WORLDS } = codexWorlds({ REPO, HOME, require }), MC = mutantCopies('codex-record-view', REPO), REL = 'src/server/record-view.js', copy = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(at(REL), 'utf8'), from, to, tag), tag);
const V = require(at(REL)), REC = require(at('src/server/conversation-record.js')), N = require(at('src/normalizers.js')), F = require(at('src/record-form.js')), T = require(at('src/transcript-service.js')), DATA = path.join(HOME, 'hub/data'), BUF = path.join(DATA, 'session-buffers'), CWD = '/srv/stand-in', lines = []; fs.mkdirSync(BUF, { recursive: true });
const own = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(HOME, 'hub/db') }), isGone: () => false, log: (l) => lines.push(l) }); REC.install(own);
let CARDS = []; N.setBrowserCardSource((q) => CARDS.filter((c) => q && q.conversationId === c.of));
/** the road that reads the files, as the window's own handler goes it */
const before = async (conv, sid, more = {}) => { const sm = new S.CodexSessionMessages(session(conv, more), undefined, { buffersDir: BUF }), mm = N.createMessageManager('codex', sid, { threadId: conv }); await N.convertWithCards(mm, sm.raw(), N.browserCardsFor({ conversationId: conv }), { artifacts: N.artifactDeriveOpts({ backend: 'codex', cwd: CWD }) }); return { mm, sm }; };
const svc = T.createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => ({ raw: () => [], rawAsync: async () => { } }) }), ref = (conv) => ({ backend: 'codex', sessionId: conv, cwd: CWD });
const ask = (conv, sid, more = {}, act = new Map(), o = { waitMs: 20000 }) => V.view({ backend: 'codex', conv, cwd: CWD, name: 'A talk', sid, ...more }, act, o);
/** a card as a record hands it: with a name for how it looks · where it parts from another road's */
const kept = (c) => F.plain({ ...F.keptOf(c, { all: true }).body, id: c.id, turnIndex: c.turnIndex }), had = ({ rev, srcLine, ...c }) => F.plain(c);
const off = (got, want) => { if (got.length !== want.length) return { of: [got.length, want.length] }; const i = got.findIndex((c, k) => had(c) !== kept(want[k])); return i < 0 ? null : { at: i, got: had(got[i]).slice(0, 400), want: kept(want[i]).slice(0, 400) }; };
/** the newest screen: no fewer cards than before and no more to send (it ends where its bytes are many: src/text-window.js; a card of a row says nothing of what it has not, a few bytes each) */
const screen = (a, mm) => (a.messages.length < mm.tailWindow().length || J(a.messages).length > J(mm.tailWindow()).length * 1.02 ? { length: [a.messages.length, mm.tailWindow().length], bytes: [J(a.messages).length, J(mm.tailWindow()).length] } : off(a.messages, mm.slice(mm.total - a.messages.length, a.messages.length)));
const long = (text, n = 3000) => text.split('\n').map((l, i) => { let r = null; try { r = JSON.parse(l); } catch { return l; } const p = r.payload || {}; if (p.type !== 'function_call_output' || typeof p.output !== 'string') return l; p.output += `\n${`and ${i} more, `.repeat(Math.ceil(n / 12))}`; return J(r); }).join('\n');
/** …and in every second turn a page is made, in every fourth the same one again */
const makes = (text) => text.split('\n').flatMap((l) => { let r = null; try { r = JSON.parse(l); } catch { return [l]; } const m = /^step (\d*[02468]):/.exec(((r.payload || {}).content || [{}])[0]?.text || ''); if (!m || r.payload.role !== 'user') return [l]; const n = Number(m[1]), c = `call_${n}_page`, at = (k) => new Date(Date.parse(r.timestamp) + k).toISOString(), file = `page-${n % 4 ? n : 0}.html`; return [l, J({ timestamp: at(1), type: 'response_item', payload: { type: 'custom_tool_call', status: 'completed', call_id: c, name: 'apply_patch', input: `*** Begin Patch\n*** Add File: ${file}\n+<p>${n}</p>\n*** End Patch` } }), J({ timestamp: at(2), type: 'response_item', payload: { type: 'custom_tool_call_output', call_id: c, output: 'Success' } })]; }).join('\n');

console.log('① THE SAME AS BEFORE');
{
  const no = [], none = []; let cards = 0, n = 0; for (const [word, files, ids] of WORLDS) for (const [conv, more = {}] of ids) {
    await store(files); const sid = `v-${++n}`, { mm, sm } = await before(conv, sid, more), a = await ask(conv, sid); if (more.forkedFrom) { if (a) none.push(word); continue; } if (!a) { if (mm.total) no.push([word, 'none', mm.total]); continue; }
    const all = await svc.page(ref(conv), { offset: 0, limit: 100000, rs: a.mark, sid }), x = screen(a, mm) || off(all.messages, mm.messages) || (a.total !== mm.total && { total: [a.total, mm.total] }) || (J(a.chatStatus) !== J(sm.chatStatus()) && { status: [a.chatStatus, sm.chatStatus()] }); cards += mm.total; if (x) no.push([word, x]);
  }
  ok(!no.length && cards > 400, `${n} conversations, ${cards} cards: the newest screen, each card, how many there are, and what is said over the chat`, no.slice(0, 3)); void none;
}
const BIG = idOf(70), WHOLE = long(makes(textOf(talk({ id: BIG, turns: 120, scripts: true }))));
{
  await store(one(BIG, WHOLE)); CARDS = ['start', 'end'].map((phase, i) => ({ of: BIG, session: 'bs-00000001', phase, at: Date.parse(JSON.parse(WHOLE.split('\n')[600 + 400 * i]).timestamp) + 1 }));
  const { mm, sm } = await before(BIG, 'v-big'), a = await ask(BIG, 'v-big'), all = await svc.page(ref(BIG), { offset: 0, limit: 100000, rs: a.mark, sid: 'v-big' }), kinds = all.messages.map((m) => m.noticeKind).filter(Boolean), count = (k) => kinds.filter((x) => x === k).length;
  ok(a && V.isMark(a.mark) && !a.ownCopy && !screen(a, mm) && !off(all.messages, mm.messages) && J(a.chatStatus) === J(sm.chatStatus()) && a.chatStatus.model === 'stand-in-1' && a.chatStatus.effort && count('artifact') > 10 && count('browser-session') === 2, `a long one of ${mm.total} cards, the pages that it made and the browser's start and end among them at their places, and nobody is told that it is a copy`, { off: off(all.messages, mm.messages), screen: screen(a, mm), artifact: count('artifact'), browser: count('browser-session') });
  const spots = [[0, 50], [311, 50], [mm.total - 4, 50]], pages = await Promise.all(spots.map(([o, l]) => svc.page(ref(BIG), { offset: String(o), limit: String(l), rs: a.mark, sid: 'v-big' }))), map = await svc.turnmap(ref(BIG), { rs: a.mark, sid: 'v-big' }), found = await svc.searchIndexed(ref(BIG), 'look at the parts', { rs: a.mark, sid: 'v-big' }), hits = mm.search('look at the parts');
  ok(spots.every(([o, l], i) => !off(pages[i].messages, mm.slice(o, l))) && J(map.turns) === J(mm.turnMap()) && J(found.matches.map((m) => [m.index, m.preview])) === J(hits.map((m) => [m.index, m.preview])) && hits.length > 50, 'its pages, its map and its search', { pages: pages.map((p) => p.messages.length), turns: map.turns.length, hits: found.matches.length });
  // the record has a part of them: where the file has other words there by now, or the thread that reads it gives none in time, the card says how much of it cannot be read just now
  const cut = mm.messages.filter((c) => c.status !== 'pending' && F.keptOf(c).fat > 0), pool = require(at('src/adapters/codex.js')).transcriptPool(), call = pool.call, asked = []; pool.call = (op, q, o) => { if (op === 'cardWhole') asked.push(q.wants.length); return call.call(pool, op, q, o); };
  try {
    const far = { offset: mm.total - 50, limit: 50, rs: a.mark, sid: 'v-big' }, one1 = await svc.page(ref(BIG), far); pool.call = async (op) => { throw Object.assign(new Error('no answer'), { code: op === 'cardWhole' ? 'ETIMEDOUT' : 'EOTHER' }); }; const was = console.warn, said = []; console.warn = (x) => said.push(String(x)); let late; try { late = await svc.page(ref(BIG), far); } finally { console.warn = was; }
    const its = late.messages.filter((m) => m.cut), same = its.every((m) => { const k = F.keptOf(mm.messages.find((c) => c.id === m.id)); return m.cutLate === true && m.cut === k.fat && m.content.length === k.body.content.length; });
    ok(cut.length > 200 && asked.length === 1 && asked[0] > 5 && !off(one1.messages, mm.slice(mm.total - 50, 50)) && its.length === asked[0] && same && said.length === 1, `of ${cut.length} cards the record has a part: a page's are read whole at once, and where that does not come the card says how much of it is missing`, { asked, late: its.length, same, said });
  } finally { pool.call = call; }
}

console.log('② AS BEFORE WHERE IT CANNOT');
{
  const none = [await ask(BIG, 'v-2', { host: 'm1' }), await ask(BIG, 'v-2', {}, new Map([['s', { backend: 'codex', backendSessionId: BIG }]])), await ask(BIG, null), await ask(idOf(99), 'v-2')]; ok(none.every((x) => x === null), 'one of another machine of which no copy is here, one that runs, a window without a name, one that has no file', none.map(Boolean));
  const other = idOf(72); await store(one(other, textOf(talk({ id: other, turns: 30 })))); const slow = await ask(other, 'v-3', {}, new Map(), { waitMs: 0 }), later = await ask(other, 'v-3'); ok(slow === null && later && later.total > 100, 'the first time nobody waits for it: the window is drawn as before, and the next one from the record', { slow: !!slow, later: later && later.total });
  // not one card of the first screen comes whole (pictures between them make the stretch too long, or a drive is slow): the program's file is asked, as before, and nobody waits for it again until the conversation has more
  const pool = require(at('src/adapters/codex.js')).transcriptPool(), call = pool.call, was = console.warn; let asked = 0; pool.call = async (op, q, o) => { if (op !== 'cardWhole') return call.call(pool, op, q, o); asked++; return { no: 'too-much' }; }; console.warn = () => { };
  try {
    const SLOW = idOf(74), text = long(textOf(talk({ id: SLOW, turns: 24 }))).trimEnd().split('\n'), till = text.findIndex((l, i) => i > text.length / 2 && l.includes('task_complete')) + 1; await store(one(SLOW, text.slice(0, till).join('\n') + '\n')); const a = await ask(SLOW, 'v-8'), n1 = asked, b = await ask(SLOW, 'v-9'), n2 = asked; await store(one(SLOW, text.join('\n') + '\n')); pool.call = (op, q, o) => { if (op === 'cardWhole') asked++; return call.call(pool, op, q, o); }; const c = await ask(SLOW, 'v-10'), n3 = asked;
    ok(a === null && b === null && n1 === 1 && n2 === 1 && !!c && n3 === 2 && !c.messages.some((m) => m.cutLate), 'not one cut card of the first screen can be had whole: the window is drawn as before, at once the next time, and from the record again when more was said', { a: !!a, b: !!b, asked: [n1, n2, n3], c: c && c.messages.filter((m) => m.cutLate).length });
  } finally { pool.call = call; console.warn = was; }
  REC.install(null); const without = await ask(other, 'v-4'); REC.install(own); ok(without === null, 'where no records are kept: as before', without);
}

console.log('③ IT WENT ON');
{
  const G = idOf(73), all = long(textOf(talk({ id: G, turns: 40 }))).trimEnd().split('\n'), till = all.findIndex((l, i) => i > all.length / 2 && l.includes('task_complete')) + 1; await store(one(G, all.slice(0, till).join('\n') + '\n')); const a = await ask(G, 'v-5'), first = await svc.page(ref(G), { offset: 10, limit: 5, rs: a.mark, sid: 'v-5' });
  await store(one(G, all.join('\n') + '\n')); const { mm } = await before(G, 'v-6'), b = await ask(G, 'v-6'); ok(b && b.total === mm.total && b.total > a.total && !screen(b, mm), 'the next window has what was written since', { a: a.total, b: b && b.total, want: mm.total });
  const again = await svc.page(ref(G), { offset: 10, limit: 5, rs: a.mark, sid: 'v-5' }); ok(again.refused === 'resident-moved' || J(again.messages) === J(first.messages), 'and the one that stood keeps its places, or is told that they moved', again);
}
{
  const bad = [
    ['one that runs is drawn from its record too', `if (s && (s.backend || 'claude') === backend`, `if (false && (s.backend || 'claude') === backend`, async (X) => (await X.view({ backend: 'codex', conv: idOf(73), cwd: CWD, name: '', sid: 'v-7' }, new Map([['s', { backend: 'codex', backendSessionId: idOf(73) }]]), { waitMs: 20000 })) !== null],
    ['what stands over the chat is another program\'s', 'ok.file ? a.facts.chat || null : ', '', async (X) => { const sm = (await before(idOf(73), 'v-8')).sm, v = await X.view({ backend: 'codex', conv: idOf(73), cwd: CWD, name: '', sid: 'v-8' }, new Map(), { waitMs: 20000 }); return v && J(v.chatStatus) !== J(sm.chatStatus()); }],
  ]; const not = []; for (const [what, from, to, wrong] of bad) { const X = copy(from, to, `v${not.length}-${what.length}`); if (!(await wrong(X))) not.push(what); } ok(!not.length, `${bad.length} copies with one line taken out of them are each told from it`, not);
}
console.log('④ A PAIRED MACHINE\'S, OF THE COPIES THAT ARE HERE');
{
  const C = require(at('src/adapters/codex.js')), STANDS = require(at('src/copy-stands.js')), host = `tb-codex-${process.pid}`, far = path.join(REPO, 'data', 'remote-jsonl', host, 'codex'), LONG = idOf(81), ONLY = idOf(82), index = async () => { C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex(); };
  /** these files, as the fetch lays them: the first by the conversation's id, a later one by its own name; none of them here beside that */
  const copies = async (files) => { fs.rmSync(far, { recursive: true, force: true }); fs.mkdirSync(far, { recursive: true }); for (const [n, text] of Object.entries(files)) fs.writeFileSync(path.join(far, DF.codexTakenBack(n) ? n : `${DF.codexThreadIdOf(n)}.jsonl`), text); await store({}); };
  const DF = require(at('src/discovery-facts.js')), its = (conv, h = host) => own.find({ program: 'codex', host: h, conv });
  try {
    const no = []; let cards = 0, n = 0; for (const [word, files, ids] of WORLDS.filter((w) => /three times|^its fork|^a long one/.test(w[0]))) for (const [conv] of ids) {
      await copies(files); const sid = `v-far-${++n}`, { mm } = await before(conv, sid, { host }), a = await ask(conv, sid, { host }); cards += mm.total; if (!a) { no.push([word, 'none', mm.total]); continue; }
      const all = await svc.page({ ...ref(conv), host }, { offset: 0, limit: 100000, rs: a.mark, sid }), x = screen(a, mm) || off(all.messages, mm.messages) || (a.total !== mm.total && { total: [a.total, mm.total] }) || (a.ownCopy && { ownCopy: a.ownCopy }); if (x) no.push([word, x]);
    }
    ok(!no.length && n === 3 && cards > 150, `${n} conversations, ${cards} cards (taken back, a branch, a long one): drawn from the record as from the copies, and none is said to be gone from its program`, no);
    // the same conversation here: each has its own record, and neither is the other's
    const R = async (h) => { const a = await ask(LONG, `v-${h || 'here'}`, h ? { host: h } : {}); return a && a.total; }, both = []; await copies(one(LONG, textOf(talk({ id: LONG, turns: 40 })))); both.push(await R(host)); fs.rmSync(far, { recursive: true, force: true }); await store(one(LONG, textOf(talk({ id: LONG, turns: 12 })))); both.push(await R(''), await R(host));
    const w = { program: 'codex', conv: LONG }, h = await own.holds(w), kinds = [await its(LONG), await its(LONG, '')].map(Boolean); ok(both[0] > both[1] && both[1] > 20 && both[2] === null && kinds.every(Boolean) && h.rec && h.more === false, 'the same conversation in this computer\'s own folder: a record of its own, with what stands there; the other machine\'s is not taken for a file of this one that is gone, and is not shown while no copy of it is here', { both, kinds, more: h.more });
    await copies(one(ONLY, textOf(talk({ id: ONLY, turns: 9 })))); const seen = await ask(ONLY, 'v-only', { host }); await copies({}); const gone = await own.holds({ program: 'codex', conv: ONLY }); ok(!!seen && gone.rec === null && gone.more === false, 'nobody takes a paired machine\'s conversation for one whose file is gone here', { seen: !!seen, gone });
    // one of its copies stands still: the line that says so is the copy's, and no record has it
    await copies(one(LONG, textOf(talk({ id: LONG, turns: 12 })))); const moves = await ask(LONG, 'v-m', { host }); STANDS.note(path.join(far, `${LONG}.jsonl`), { host, backend: 'codex', id: LONG }, { size: 1, at: 1 }); const still = await ask(LONG, 'v-s', { host }), BLIND = copy('return !STANDS.conversation(w.host, w.program, w.conv);', 'return true;', 'it stands, unasked'), red = await BLIND.view({ backend: 'codex', conv: LONG, cwd: CWD, name: '', sid: 'v-r', host }, new Map(), { waitMs: 20000 }); STANDS.note(path.join(far, `${LONG}.jsonl`), { host, backend: 'codex', id: LONG }, null);
    ok(!!moves && still === null && !!red, 'a copy that stands still: the window is drawn as before, with its line; RED (not asked): from a record that says nothing of it', { moves: !!moves, still: !!still, red: !!red });
    await own.drop([w]); ok(await its(LONG) === null && await its(LONG, '') === null, 'the conversation is deleted: its record goes, whichever machine it was of', [await its(LONG), await its(LONG, '')]);
  } finally { fs.rmSync(path.dirname(far), { recursive: true, force: true }); await index(); }
}
ok(!lines.length, 'and nothing of it had to be told in the hub\'s log', lines); await own.stop();
report();
