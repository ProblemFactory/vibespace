// THE HUB'S HALF OF A TERMINAL'S CARDS IN A SUITE'S HANDS (row B-1c52): made conversations in made files, a clock that is let go by hand, a watch that is stirred by hand, and the real
// src/server/terminal-cards.js over the real follower (transcript-tail.js) and the real list (message-manager.js). Used by scripts/test-terminal-cards.mjs (the hub's half by itself) and
// scripts/test-terminal-cards-page.mjs (the page's half against it).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mod = (rel) => require(path.join(REPO, rel)), J = (x) => JSON.stringify(x);
const { MessageManager } = mod('src/message-manager.js'), { createSessionBroadcast } = mod('src/server/session-broadcast.js'), { tailOf } = mod('src/server/transcript-tail.js'), ONCE = mod('src/read-once.js');
const HUB = mod('src/server/terminal-cards.js');

// ── made-up rows, each hanging on the one before it ──
const T0 = Date.parse('2026-12-27T08:00:00.000Z');
export const ZEROS = '00000000-0000-0000-0000-000000000000';
let nId = 0, nW = 0;
const uid = () => `7c120000-0000-4000-8000-${String(1000 + ++nId).padStart(12, '0')}`;
export const conv = () => `7c120000-0000-4000-9000-${String(1000 + ++nId).padStart(12, '0')}`;
export function talk() {
  let tip = null, n = 0;
  const row = (r) => { const u = uid(), out = { parentUuid: tip, isSidechain: false, sessionId: 'made-up', version: '2.1.358', ...r, uuid: u, timestamp: new Date(T0 + ++n * 1000).toISOString() }; tip = u; return out; };
  const said = (blocks) => row({ type: 'assistant', message: { id: `msg_${uid().slice(-6)}`, type: 'message', role: 'assistant', model: 'claude-made-up-1', content: blocks, stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  return {
    user: (text) => row({ type: 'user', message: { role: 'user', content: text } }), say: (text) => said([{ type: 'text', text }]),
    call: (id) => said([{ type: 'tool_use', id, name: 'Bash', input: { command: 'ls', description: 'List' } }]), result: (id, text) => row({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text }] }, toolUseResult: text }),
    /** Esc twice: the next row hangs on `leaf`, and behind it stands the row that names nothing */
    backTo(leaf) { tip = leaf; }, zeros: () => ({ type: 'last-prompt', lastPrompt: '', explicit: true, leafUuid: ZEROS, sessionId: 'made-up' }), leaf: () => tip,
  };
}
export const lines = (rows) => rows.map((r) => J(r) + '\n').join('');
/** the records a reader hands on of these rows: each in its one place, as the store's reader does */
export function handed(rows) {
  const at = new Map();
  rows.forEach((r, i) => { if (r.uuid) { const v = at.get(r.uuid); if (v) v.push(i); else at.set(r.uuid, [i]); } });
  const other = ONCE.otherPlaces(rows, [...at.values()].filter((v) => v.length > 1), { begin: 0 });
  return other ? ONCE.listFacts(rows, other, { whole: true }) : rows;
}

// ── the clock, by hand: `go` runs what falls due, each at its moment ──
function clock() {
  let t = 1000000, n = 0, due = [];
  const c = { settle: async () => { }, now: () => t, pass: (ms) => { t += ms; }, later: (fn, ms) => { const x = { at: t + Math.max(0, ms), n: ++n, fn }; due.push(x); return x; }, drop: (x) => { due = due.filter((y) => y !== x); }, waits: () => due.length,
    async go(ms) { const till = t + ms; await c.settle(); for (;;) { const x = due.filter((y) => y.at <= till).sort((a, b) => a.at - b.at || a.n - b.n)[0]; if (!x) break; due = due.filter((y) => y !== x); t = Math.max(t, x.at); x.fn(); await c.settle(); } t = Math.max(t, till); } };
  return c;
}

/** Hubs whose files stand in `DIR`. One hub: its terminals (`live`), its files, what was read (`opens`), watched, asked of a machine (`asked`). `real(w)`: the real reader, or another way to name a file or to find one
 *  (scripts/test-terminal-cards-far.mjs) → { open, find, file } */
export const worldIn = (DIR) => function world(T = HUB, { limitBytes = 1 << 20, hosts = null, real = null } = {}) {
  const dir = path.join(DIR, `w${++nW}`), c = clock(), live = new Map(), pend = [], w = { c, live, dir, opens: [], looks: [], watches: [], stamps: [], logs: [], hold: null, breaks: false, hungNow: false, stuck: false, shut: null, other: false, costs: 0, told: [] };
  fs.mkdirSync(dir, { recursive: true });
  const track = (p) => { pend.push(Promise.resolve(p).catch(() => { })); return p; };
  c.settle = async () => { for (let calm = 0; calm < 6;) { if (pend.length) { calm = 0; await Promise.all(pend.splice(0)); } else { calm++; await new Promise((r) => setImmediate(r)); } } };
  w.file = (id) => path.join(dir, `${id}.jsonl`);   // …of this computer · in another folder of conversations (a linked folder, a worktree) · the copy of a machine's own · that machine's
  w.elsewhere = (id) => path.join(dir, 'a-worktree', `${id}.jsonl`); w.copy = (id) => path.join(dir, 'copies', `${id}.jsonl`); w.there = (id) => path.join(dir, 'there', `${id}.jsonl`);
  for (const d of ['a-worktree', 'copies', 'there']) fs.mkdirSync(path.join(dir, d));
  const rowsOf = (fp) => { let text = ''; try { text = fs.readFileSync(fp, 'utf8'); } catch { return { rows: [], offset: 0, ino: null }; } const end = text.lastIndexOf('\n') + 1; return { rows: text.slice(0, end).split('\n').filter(Boolean).map((l) => JSON.parse(l)), offset: Buffer.byteLength(text.slice(0, end)), ino: fs.statSync(fp).ino }; };
  const listOf = (id, rows, follow = false) => { const mm = new MessageManager(id); if (follow) mm.followFile(); mm.convertHistory(handed(rows)); return mm; };
  const open = (a, how) => (w.shut ? w.shut.then(() => reads(a, how)) : reads(a, how));   // (`shut`: a disk that answers the opening later)
  const reads = (a, { wanted }) => track((async () => {
    w.opens.push(a.conv);
    if (w.hold) await w.hold;
    if (!wanted()) return null;
    if (w.breaks) throw Object.assign(new Error('made up'), { code: 'EIO' });
    const { rows, offset, ino } = rowsOf(a.file), mm = listOf(a.id, rows, true), follow = mm.followRow.bind(mm);   // (the one file it was handed)
    mm.followRow = (r) => { w.told.push(w.turn); c.pass(w.costs); return follow(r); };
    return { mm, waiting: require(path.join(REPO, 'src/waiting-words.js')).of(rows), at: rows.length ? { ino: w.other ? ino + 1 : ino, offset } : null, empty: !rows.length, stamp: { ino, byte: 0 }, facts: { chatStatus: null, historyNotLoaded: a.held ? 'transcript_reader_restarting' : null } };
  })());
  const find = (f, { wide = false } = {}) => track((async () => (w.looks.push(wide), fs.existsSync(w.file(f.conv)) ? w.file(f.conv) : wide && fs.existsSync(w.elsewhere(f.conv)) ? w.elsewhere(f.conv) : null))());
  const tail = (file, o) => { const t = tailOf(file, o), p = Object.create(t); p.read = () => (!w.stuck ? track(t.read()) : w.stuck === true ? new Promise(() => { }) : w.stuck.then(() => track(t.read()))); return p; };   // (`stuck`: a disk that gives no answer · a promise: it answers then)
  const own = real ? real(w, track) : {}; if (own.file) w.file = own.file;
  const { broadcastToSession } = createSessionBroadcast({ limitBytes, event: () => { }, log: { warn: () => { } } });
  w.one = T.create({ activeSessions: live, broadcastToSession, hosts: hosts ? hosts(w, track) : null, open: own.open || open, find: own.find || find, noteStamp: (...a) => w.stamps.push(a), wordOf: (id) => (w.word ? w.word(id) : null), tailOf: tail,
    copiedAt: (fp) => track(fp ? fs.promises.stat(fp).then((s) => s.mtimeMs, () => 0) : Promise.resolve(0)),   // (every look at a disk is waited for by `settle`: one that is not comes home late on a quick machine)
    watch: (file, _o, fn) => { const x = { file, fn, open: true, close() { x.open = false; } }; w.watches.push(x); return x; }, hung: () => w.hungNow, now: c.now, later: c.later, drop: c.drop, log: { warn: (l) => w.logs.push(l) } });
  w.watched = () => w.watches.filter((x) => x.open).map((x) => path.basename(x.file, '.jsonl'));
  /** the file changed: whoever watches it hears it */
  w.stir = async (id, event = 'change', fp = w.file(id)) => { for (const x of w.watches.filter((y) => y.open && y.file === fp)) x.fn(event); await c.settle(); };
  w.write = async (id, rows) => { fs.appendFileSync(w.file(id), typeof rows === 'string' ? rows : lines(rows)); await w.stir(id); };
  w.look = async (p, id, more = {}, by = 'human:1') => { const l = w.one.look(p.ws, { type: 'terminal-cards', terminal: id, on: true, askId: 1, caps: ['op-seq'], ...more }, { by }); await c.settle(); await l; await c.settle(); };
  w.term = (id, over = {}) => { const s = { mode: 'terminal', backend: 'claude', claudeSessionId: over.conv || null, backendSessionId: over.conv || null, cwd: dir, host: null, ...over }; delete s.conv; live.set(id, s); return s; };
  /** THE LAW → null, or where the page is another list than a history of that file */
  w.odd = (p, id, fp = w.file(id)) => {
    if (p.odd.length) return p.odd.slice(0, 3);
    if (p.conv !== id || !p.cards) return `it holds ${p.conv ? 'another conversation' : 'nothing'}`;
    const want = listOf(p.sid, rowsOf(fp).rows).messages.map(J), have = p.cards.map(J), k = want.findIndex((x, i) => x !== have[i]);
    return have.length !== want.length || k >= 0 ? { have: have.length, want: want.length, first: k, is: (have[k] || '').slice(0, 300), should: (want[k] || '').slice(0, 300) } : null;
  };
  return w;
};
/** a conversation begun: two turns, one of them with a call and its result */
export function begun(w, id) { const t = talk(); fs.writeFileSync(w.file(id), lines([t.user('First.'), t.say('Answer one.'), t.user('Second.'), t.call(`toolu_${id.slice(-4)}`), t.result(`toolu_${id.slice(-4)}`, 'list.txt'), t.say('Answer two.')])); return t; }
