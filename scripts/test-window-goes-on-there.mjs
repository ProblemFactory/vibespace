#!/usr/bin/env node
// A TERMINAL ON A PAIRED MACHINE THAT GOES ON WITH ANOTHER CONVERSATION (row B-8656, line 9): the law of row B-0848 over what that machine's own agent answers.
// The hub is the one of scripts/test-window-goes-on.mjs (scripts/lib/goes-on-world.mjs: the real Task Group store, ops and hook routes), and the computer made of words under it is the PAIRED machine's, with a clock of its own. Its agent
// judges as the real one does (src/claude-lock-rule.js answersOf over those files, answerFor, the one walk kept five seconds of src/discovery-facts.js); only its child process and its link are made up. No program is started, no file of anybody is read:
//   ① a clear, the call before the lock · ② the two clocks, by a branch · ③ an older one brought back, and the way home · ④ a program inside that calls · ⑤ what is handed into the window meanwhile · ⑥ a link that is away in between ·
//   ⑦ a start of the hub, and an agent that does not know these answers · ⑧ the way back to a program the machine held, by its holder's mark · ⑨ a list to pick from, and a start line sent again · ⑩ who else asks
// The form of the answer and the ladder that asks: scripts/test-claude-there.mjs. The mark as the holder's own text writes it: scripts/test-dial-terminal-hold.mjs. The real agent: scripts/test-sysinfo-op.mjs, scripts/test-agentd-session.mjs.
// Beside a rule, a copy of the product without it, red for it.
// Run: node scripts/test-window-goes-on-there.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { turn, cid, HOME } from './lib/standing-world.mjs';
import { quiet, quietly, idOf, told, STATED_THERE, hubAgain, worldsIn, outsOf } from './lib/goes-on-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('goes-on-there');
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), LR = require('../src/claude-lock-rule.js'), DF = require('../src/discovery-facts.js'), CODEX = require('../src/codex-session-store.js'), CO = require('../src/server/conversation-ops.js');
const STAND = 'src/server/window-standing.js', OPSF = 'src/server/conversation-ops.js', LADDER = 'src/server/claude-there.js', RULE = 'src/claude-lock-rule.js';
const MC = mutantCopies('window-goes-on-there', REPO), cutOf = (f, a, b, tag, ...more) => MC.load(f, more.reduce((t, [x, y]) => anchored(t, x, y, tag), anchored(read(f), a, b, tag)), tag);
/** the ops over a changed copy of the ladder */
const ladderWith = (a, b, tag) => MC.load(OPSF, anchored(read(OPSF), "require('./claude-there.js').create({", `require(${J(MC.write(LADDER, anchored(read(LADDER), a, b, tag), tag))}).create({`, tag + '-ops'), tag + '-ops');
const { world } = worldsIn(ROOT), MIN = 60000;

/** THE AGENT OF THAT MACHINE. `skew`: how far its clock is ahead · `old`: it does not know the question · `before`: one of before this rule, that names an id and not when it looked · `L`: a changed copy of its rule */
function agent({ skew = 0, old = false, before = false, platform = 'linux', L = LR } = {}) {
  const a = { w: null, linked: true, mute: false, old, asked: [], walks: 0, recs: new Map(), out: [] }, there = () => a.w.there(), lost = () => Object.assign(new Error('device link lost'), { code: 'link-lost', linkLost: true });
  a.cut = () => { a.linked = false; for (const no of a.out.splice(0)) no(lost()); };   // (as the hub's own client: whatever was asked and not answered ends with the link)
  const lineOf = (pid) => { const f = a.w.pc.files.get(a.w.pc.proc(pid)); return f ? f.text.slice(f.text.lastIndexOf(')') + 2).trim().split(' ') : null; }, statOf = (pid) => { const r = lineOf(pid); return r ? { ppid: Number(r[1]), start: 'l' + r[19] } : null; };
  /** did it begin there: as src/session-store.js transcriptBegunSince says it of these files */
  const began = async (x, _cwd, since, because, birth) => { const f = a.w.pc.files.get(a.w.pc.fileOf(x)); if (!f) return true; if (!(f.born > 0 && f.born < f.changed)) { because(f.born > 0 ? 'birth-moves' : 'no-birth', f.changed); return null; } birth(f.born); return f.born >= since; };
  const kept = new Map(), rows = () => [...a.recs.values()].map((r) => kept.get(r) || (r.root ? { ...r.root, at: r.openedAt } : null)).filter(Boolean);
  const walk = DF.ownWalkKeeper({ read: L.answersRead, now: there, runChild: (cb) => { a.walks++; L.answersOf(rows().map((r) => [r.pid, r.start, r.at, [`${HOME}/sessions`], true]), { statOf, isCli: a.w.pc.isClaude, now: there, began, fsp: a.w.pc.fsp }).then((v) => cb(null, J(v)), cb); } });
  /** that machine's small files, by their names there */
  const file = (fp) => { const m = /^\/proc\/(\d+)\/stat$/.exec(fp), at = m ? a.w.pc.proc(m[1]) : fp === '/proc/stat' ? `${HOME}/proc/stat` : fp.startsWith('/proc/') ? `${HOME}/proc/boot_id` : fp; return a.w.pc.fsp.readFile(at); };
  const dm = { helloInfo: () => ({ platform, capabilities: a.old ? ['probe'] : ['probe', 'claude-own-conversation'] }), claudeOwnConversation: async (id, { after = 0 } = {}) => {
    a.asked.push([id, after]); if (!a.linked) throw lost(); if (a.mute) return new Promise((_, no) => { a.out.push(no); }); if (a.old) throw Object.assign(new Error('older'), { code: 'host_needs_daemon' });
    const r = a.recs.get(id), rec = r ? { openedAt: r.openedAt, kept: r.kept, birth: r.root ? Promise.resolve(r.root) : r.birth } : null, mark = async (name) => { const m = await L.markRoot(name, { home: HOME, readFile: file, madeAt: async (fp) => (await a.w.pc.fsp.stat(fp)).mtimeMs }); if (m.root) kept.set(r, { ...m.root, at: m.openedAt }); return m; };
    const out = await L.answerFor(rec, { walk, mark, platform, still: async (by) => !!by && (statOf(by[0]) || {}).start === by[1], after, now: there }); if (r && rec.kept && rec.birth) Object.assign(r, { openedAt: rec.openedAt, birth: rec.birth });
    if (before) for (const f of ['readAt', 'answered', 'parent', 'firstAt']) delete out[f]; return out; } };
  /** it opened this terminal: its root there is what stands above the program */
  a.holds = (id) => { const s = a.w.active.get(id); a.recs.set(id, { root: { pid: s.wrapper, start: `l${s.wrapper}00` }, openedAt: s.createdAt + skew - 500 }); return s; };
  a.far = { skew, deviceOf: (h) => (h === 'm1' && a.linked ? dm : null) }; return a;
}
/** a terminal on that machine, started into two groups; its first conversation known, heard, spoken to a minute ago */
async function terminal(tag, { on = {}, HUBS = SW, OPS = null, win = {}, quietStart = false, outs = {} } = {}) {
  const m = agent(on), notes = []; let w = null; const list = () => { w.ops.settleBirthGroups(); w.ops.settlePicks(); };
  w = world(tag, { far: { ...m.far, OPS }, HUBS, outs: { broadcast: list, notice: (key, _text, o) => { notes.push([key, o.i18n.params.names || null]); return 1; }, ...outs } }); m.w = w;
  const s = w.open('sess-1', { gave: STATED_THERE, host: 'm1', ...win }), A = idOf(s) || JSON.parse(w.pc.files.get(w.pc.lockFile(s.program)).text).sessionId; m.holds('sess-1');
  if (!quietStart) { await w.start('sess-1', A, 'startup'); await w.clk.pass(MIN); await w.prompt('sess-1', A); }
  return { w, m, s, A, notes, pass: (ms) => quietly(() => w.clk.pass(ms)), doubt: () => SW.current().inDoubt(s), stands: () => [idOf(s), W.standsAt(s) || null] };
}
/** what its program does as a person clears there: the hook calls first, its lock names the next one some 20 ms later, that one's file is written behind it */
const clears = async (t, { file = 30, by = 'clear' } = {}) => { const X = cid('next'), at = await quietly(() => t.w.start('sess-1', X, by)), r = { X, told: told(at), at: [...t.stands(), t.doubt()] }; await t.pass(20); t.w.pc.lock(t.s.program, X, { since: t.w.there() }); if (file !== null) { await t.pass(file); t.w.pc.talk(X, { at: t.w.there() }); } return r; };

console.log('— ① A CLEAR, THE CALL BEFORE THE LOCK');
{
  const run = async (tag, o) => { const t = await terminal(tag, o), c = await clears(t); await t.pass(2500); const soon = t.stands(), empty = t.w.listed(c.X); const p = await quietly(() => t.w.prompt('sess-1', c.X)); return { t, ...c, soon, empty, has: t.w.listed(c.X), left: t.w.listed(t.A), saved: t.w.saved(c.X), heard: told(p), asked: t.m.asked.map(([, after]) => after > 0) }; };
  const c = await run('clear'), is = (r) => [r.soon, r.has];
  ok(same(c.at, [c.t.A, null, true]) && same(c.told, []), 'its machine is asked at once, and names the one before still: the call is answered as another\'s, nothing of the window\'s is told to it, and the window is in doubt', { at: c.at, told: c.told });
  ok(same(c.soon, [c.X, null]) && same(c.empty, []) && c.asked.some(Boolean), 'within three seconds the next one is the window\'s own; before a word is said to it, it is in no group', { soon: c.soon, asked: c.asked });
  ok(same(c.has, ['Harbour', 'Lighthouse']) && same(c.heard, ['Harbour', 'Lighthouse']) && same(c.saved, [null, 'The pier']) && same(c.left, ['Harbour', 'Lighthouse']), 'at its first prompt it is in the groups of the window\'s start, under the name its form stated, and is told them; the one before keeps its own', { has: c.has, heard: c.heard, saved: c.saved, left: c.left });
  const was = await run('clear-red-1', { HUBS: cutOf(STAND, 'if (how.has(req) || !W.standsFor(s)) return false;', 'if (how.has(req) || !W.standsFor(s) || s.host) return false;', 'this-computer-alone') });
  ok(same(is(was), [[was.t.A, null], []]), 'RED (the law of this computer alone, as before this row): it is told, reached and shown as the conversation it left', is(was));
  const kept = await run('clear-red-2', { HUBS: cutOf(STAND, 'if (runs && d.at && f.read !== d.at) {', 'if (runs && d.at) {', 'one-look-twice') });
  ok(same(is(kept), [[kept.t.A, null], []]), 'RED (an answer that its machine still keeps counts as a second look): the program of the terminal is taken for one inside it, and the window stays the one before', is(kept));
  const late = await run('clear-red-3', { HUBS: cutOf(STAND, 'farLook(id, s, { fresh: d.i > 2 })', 'farLook(id, s)', 'never-a-fresh-look') });
  ok(same(late.soon, [late.t.A, null]), 'RED (no look asks its machine to look again): what is kept there for five seconds is all it hears within three', late.soon);
  // …the lock names the next one before the call does
  const t = await terminal('clear-lock-first'), X = t.w.clears('sess-1'), at = await quietly(() => t.w.start('sess-1', X, 'clear')), then = t.stands(); t.w.pc.talk(X, { at: t.w.there() }); await t.pass(2500);
  ok(same(told(at), ['Harbour', 'Lighthouse']) && then[0] === null && same(t.stands(), [X, null]), 'its lock names the next one already: the call is its own, told what the window\'s start gave, as on this computer', { told: told(at), then, now: t.stands() });
  ok(t.m.walks <= 3 && !t.w.pc.reads.some((f) => f.startsWith(`${HOME}/proc/`)), 'no process and no lock of it is read by the hub, and its machine walked its own a few times', { walks: t.m.walks });
}

console.log('— ② THE TWO CLOCKS, BY A BRANCH');
{
  // a branch is the window's own where its file was made after the window was last heard to run the one before; the file's birth is that machine's clock, what was heard is this one's
  const run = async (tag, skew, { made = 0, ...o } = {}) => { const t = await terminal(tag, { on: { skew, ...(o.on || {}) }, ...o }), X = cid('branch'); if (made) t.w.pc.talk(X, { at: t.w.there() - made, parent: t.A }); await t.pass(20000); if (made) await quietly(() => t.w.prompt('sess-1', t.A)); else t.w.pc.talk(X, { at: t.w.there(), parent: t.A });
    await quietly(() => t.w.start('sess-1', X, 'fork')); await t.pass(14); t.w.pc.lock(t.s.program, X, { since: t.w.there() }); await t.pass(3000); const own = idOf(t.s) === X; return [own, own ? same(t.s.forkedFrom, [t.A]) : (W.nobodyOf(t.s) || {}).why]; };
  const made = [], old = [], CLOCKS = [0, 3 * MIN, -3 * MIN, 9 * 3600000]; for (const [i, skew] of CLOCKS.entries()) { made.push(await run(`branch-${i}`, skew)); old.push(await run(`branch-old-${i}`, skew, { made: 5000 })); }
  ok(made.every((x) => same(x, [true, true])) && old.every((x) => same(x, [false, 'branch'])), 'a branch made just now is the window\'s own, of the one before it; one that was made before that one was heard last is not: whatever that machine\'s clock says (the same, three minutes ahead, three behind, nine hours ahead)', { made, old });
  const RAW = cutOf(STAND, 'const here = (t) => (Number(t) > 0 ? t - k.lead : 0)', 'const here = (t) => (Number(t) > 0 ? t : 0)', 'its-clock-as-ours'), behind = await run('branch-red-1', -3 * MIN, { HUBS: RAW }), ahead = await run('branch-red-2', 3 * MIN, { made: 5000, HUBS: RAW });
  ok(same([behind[0], ahead[0]], [false, true]), 'RED (its clock taken for this one\'s): behind, its own branch is not taken; ahead, a branch of before is', { behind, ahead });
  // the birth of a file just made is its last change too: whether births are kept there is asked of the file it was branched from
  const NOKEEP = { L: cutOf(RULE, '...(keeps ? { bornAt: Math.floor(st.birthtimeMs) } : {}) };', '};', 'its-birth-not-said') }, silent = await run('branch-red-3', 0, { on: NOKEEP });
  ok(same(silent, [false, 'branch']), 'RED (the agent says no birth of a file just made): no branch that a person makes there is ever the window\'s own', silent);
}

console.log('— ③ AN OLDER ONE BROUGHT BACK, AND THE WAY HOME');
{
  const t = await terminal('older'), O = cid('old'); t.w.pc.talk(O, { at: t.w.there() - 9 * 86400000 }); const at = await quietly(() => t.w.start('sess-1', O, 'resume')); await t.pass(20); t.w.pc.lock(t.s.program, O, { since: t.w.there() }); await t.pass(3000);
  const gone = t.stands(), p = await quietly(() => t.w.prompt('sess-1', O)), shown = W.standingShown(t.s, t.w.clk.now()), refused = { code: 0 }; SW.current().gate({ path: '/api/agent/session-status', headers: { authorization: 'Bearer ' + t.s.agentToken }, body: {} }, { status: (c) => { refused.code = c; return { json: (o) => { refused.is = o.code; } }; } }, () => { refused.on = true; });
  ok(same(told(at), []) && same(gone, [null, 'went-on']) && same(told(p), []) && same(t.w.listed(O), []) && shown.is === 'other' && shown.named === O && refused.code === 409, 'the window is nobody: the older one is told nothing of the window\'s, is in none of its groups, its tools are refused by name, and the page is told which one runs there', { gone, told: told(p), shown, refused });
  const home = async (v) => { v.w.pc.lock(v.s.program, v.A, { since: v.w.there() }); await quietly(() => v.w.start('sess-1', v.A, 'resume')); await v.pass(6000); }; await home(t);
  ok(same(t.stands(), [t.A, null]) && same(told(await quietly(async () => { t.s._groupSeenAt = null; t.s._groupSnap = null; return t.w.start('sess-1', t.A, 'resume'); })), ['Harbour', 'Lighthouse']), 'its program goes back to the one before: the window is that one\'s again, and it is told its groups', t.stands());
  const v = await terminal('older-red', { HUBS: cutOf(STAND, 'const early = !last && (past || ', 'const early = !last && (false || ', 'judged-by-what-was-kept') }), P = cid('old'); v.w.pc.talk(P, { at: v.w.there() - 9 * 86400000 }); await quietly(() => v.w.start('sess-1', P, 'resume')); await v.pass(20); v.w.pc.lock(v.s.program, P, { since: v.w.there() }); await v.pass(3000); await quietly(() => v.w.prompt('sess-1', P)); await home(v);
  ok(same(v.stands(), [null, 'went-on']), 'RED (judged by the answer that machine still kept as the call came): it names the older one still, so the window stays nobody\'s though its program is back', v.stands());
}

console.log('— ④ A PROGRAM INSIDE THAT CALLS');
{
  const run = async (tag, HUBS) => { const t = await terminal(tag, { HUBS }), C = cid('inside'), { w, s } = t, pid = 90001; await t.pass(6000); w.pc.put(pid, s.program); w.pc.lock(pid, C, { startedAt: w.there() }); w.pc.talk(C, { at: w.there() }); const n0 = t.m.asked.length, chain = [{ pid, start: '9000100', file: 'c1' }, ...s.chain], call = () => quietly(() => w.prompt('sess-1', C, { chain }));
    const heard = [told(await call())], doubt = [t.doubt()], own = await quietly(async () => { s._groupSeenAt = null; s._groupSnap = null; return told(await w.start('sess-1', t.A, 'resume')); }); await t.pass(300); doubt.push(t.doubt()); await t.pass(1000); doubt.push(t.doubt()); const n1 = t.m.asked.length; heard.push(told(await call())); doubt.push(t.doubt()); const n2 = t.m.asked.length; await t.pass(61000); heard.push(told(await call())); return { id: idOf(s) === t.A, heard, doubt, own, asks: [n1 - n0, n2 - n1, t.m.asked.length > n2], begun: s._begunId === t.A }; };
  const r = await run('inside'), often = await run('inside-red', cutOf(STAND, 'if (same && !W.nobodyOf(s)) {', 'if (false) {', 'asked-at-each-call'));
  ok(r.id && r.begun && same(r.heard, [[], [], []]) && same(r.doubt, [true, true, false, false]), 'another program inside the terminal calls with the window\'s token: it is told nothing, each time, and the window stays what it is; the doubt is over once its machine has looked again since that call and names the same one', r);
  ok(same(r.own, ['Harbour', 'Lighthouse']), '…the terminal\'s own program is told all of its own meanwhile', r.own);
  ok(r.asks[1] === 0 && r.asks[2] && often.asks[1] > 0, 'it calls at each turn of its own: its machine is asked about it once a minute, not at each call (RED: at each)', { r: r.asks, often: often.asks });
}

console.log('— ⑤ WHAT IS HANDED INTO THE WINDOW MEANWHILE');
{
  const DV = 'src/server/conversation-deliver.js', deliverOf = (w, tag, mod) => { const dir = path.join(ROOT, tag, 'deliver'); fs.mkdirSync(dir, { recursive: true }); return mod.create({ dataDir: dir, activeSessions: w.active, serverSetting: () => undefined, log() { }, renderBatch: require('../src/agent-routes.js').renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: 'h1' } }), noteSpend() { }, releaseSpend() { },
    peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, retryClock: { now: () => 1_800_000_000_000, setTimeout: () => ({}), clearTimeout() { } } }); };
  const PAY = 'src/server/start-ticks.js', { hereOf } = require('../src/start-ticks.js'), DEBT = { rows: [{ kind: 'channel', id: 'acc-1', name: 'Harbour', state: 'owed', tries: 0 }] };
  /** a message, a group, what a start owes and a tick come while it is in doubt; then the doubt is over, for a program inside had called */
  const run = async (tag, { DVM = require('../src/server/conversation-deliver.js'), PAYM = require('../src/server/start-ticks.js'), ...o } = {}) => {
    const t = await terminal(tag, o), { w, s, A } = t, D = deliverOf(w, tag, DVM), C = cid('inside'), has = new Set(); await t.pass(6000);
    const pay = PAYM.create({ activeSessions: () => w.active, keyOf: (x) => (idOf(x) ? `claude:${idOf(x)}` : ''), stores: { channel: { nameOf: () => 'Harbour', stand: (_r, ats) => ats.map(({ cid: c }) => ({ given: has.has(c), left: false })), give: async (_r, { cid: c }) => { has.add(c); return { ok: true }; } } }, keepRecord: async () => true, saveOffers: () => 1, offersOf: () => [], log: quiet }); const hand = (ticks) => (o.OPS || CO).provide({ ticks }); hand(pay);   // (a changed copy of the ops hears of its parts by itself)
    try {
      await quietly(() => w.prompt('sess-1', C, { chain: [{ pid: 90001, start: '9000100', file: 'c1' }, ...s.chain] }));
      Object.assign(s, { _birthBind: { groupId: w.gid.Quay, groupIds: [w.gid.Quay], by: null }, _picks: { account: 'acct-7' }, _ticked: DEBT, _ticksHere: hereOf(DEBT) });
      const look = async () => { await quietly(async () => { w.ops.settleBirthGroups(); w.ops.settlePicks(); pay.settle(); await turn(20); }); const said = await quietly(() => D.deliverToConversation(A, 'a line for it', { kind: 'peer', fromName: 'another agent' })), wake = D.wakeBlock(A); return { group: w.listed(A).includes('Quay'), account: w.saved(A)[0], tick: has.has(A), message: said.inTerminal === true, why: /is being asked which conversation/.test(said.reason || ''), wake: !!wake && /is being asked which conversation/.test(wake.why) }; };
      const first = [t.doubt(), await look()]; await t.pass(1500); await turn(20); return [first, [t.doubt(), await look()]];
    } finally { hand(null); }
  };
  const HELD = { group: false, account: null, tick: false, message: true, why: true, wake: true }, OVER = { group: true, account: 'acct-7', tick: true, message: false, why: false, wake: false }, r = await run('meanwhile');
  ok(same(r, [[true, HELD], [false, OVER]]), 'a message, a wake, a group, what its start owes and a tick wait until its machine has said which conversation runs there; a second later that is known, and each of them goes its way by itself', r);
  const COPIES = [['group', { OPS: cutOf(OPSF, '      if (inDoubt(s)) continue;\n', '', 'a-group-at-once') }], ['account', { OPS: cutOf(OPSF, 'if (inDoubt(s) || (only && ownKeyOf(s) !== only)) continue;', 'if (only && ownKeyOf(s) !== only) continue;', 'what-is-owed-at-once') }], ['tick', { PAYM: cutOf(PAY, '      if (inDoubt(s)) continue;\n', '', 'a-tick-at-once', ['&& !inDoubt(s) &&', '&&']) }], ['message', { DVM: cutOf(DV, 'return s ? inDoubt(s) : !!cid', 'return s ? false : !!cid', 'a-message-at-once') }]], red = {};
  for (const [what, o] of COPIES) red[what] = (await run('meanwhile-red-' + what, o))[0][1][what];
  ok(same(red, { group: true, account: 'acct-7', tick: true, message: false }), 'RED, each by itself: a copy that does not ask hands it to a conversation that the window may have left', red);
}

console.log('— ⑥ A LINK THAT IS AWAY IN BETWEEN');
{
  const run = async (tag, o) => { const t = await terminal(tag, o), O = cid('old'); t.w.pc.talk(O, { at: t.w.there() - 9 * 86400000 }); await t.pass(6000); t.m.linked = false; t.w.pc.lock(t.s.program, O, { since: t.w.there() }); await quietly(() => t.w.start('sess-1', O, 'resume')); const out = [t.doubt()]; await t.pass(50000); out.push(t.doubt()); await t.pass(12000); out.push(t.doubt(), idOf(t.s) === t.A, await quietly(() => SW.current().askNow('sess-1', t.s)));
    t.m.linked = true; quietly(async () => { t.w.ops.askedThere.programBack('sess-1', t.s); }); await t.pass(5000); return [...out, t.stands(), t.notes.map(([k, names]) => [k, names]), t.w.ops.askedThere.waiting().length]; };
  const r = await run('away'), deaf = await run('away-red', { OPS: ladderWith('if (looks(s)) lookOnce(id, s, true); else if (wants(s)', 'if (wants(s)', 'back-and-not-asked') });
  ok(same(r.slice(0, 5), [true, true, false, true, 'own']), 'the machine cannot be asked: the window is in doubt for a minute, as long as a window of this computer is asked about, and then stays what it was, as before this row; whoever would end or start by its id is told nothing new either', r.slice(0, 5));
  ok(same(r.slice(5), [[null, 'went-on'], [['windows-went-on-sess-1', 'The pier']], 0]), 'its link is back: that machine is asked once, the window has gone on, and the person is told so by the name it had', r.slice(5));
  ok(same(deaf[5], [deaf[5][0], null]) && deaf[5][0] !== null && deaf[6].length === 0, 'RED (a link that is back asks nothing): it stands as the conversation it left for as long as its window lives', deaf.slice(5));
  // back some seconds after the call, and so before anybody there has said whose that call was
  const soon = async (tag, o) => { const t = await terminal(tag, o); await t.pass(6000); t.m.linked = false; const { X } = await clears(t), out = [t.doubt()]; await t.pass(3000); t.m.linked = true; await quietly(async () => { t.w.ops.askedThere.programBack('sess-1', t.s); }); out.push(t.doubt(), idOf(t.s) === t.A); await t.pass(6000); return [...out, idOf(t.s) === X, t.doubt()]; };
  const back = await soon('back-soon'), hasty = await soon('back-soon-red', { HUBS: cutOf(STAND, 'if (!back) doubtOver(id, s);', 'doubtOver(id, s);', 'over-as-it-is-back') });
  ok(same(back, [true, true, true, true, false]) && same(hasty, [true, false, true, true, false]), 'its link is back within that minute: the window stays in doubt until its machine has answered, so nothing is handed into it meanwhile; RED (a link that is back ends the doubt): it is the one before again, for whoever hands something in, though its program runs the next one', { back, hasty });
}

console.log('— ⑦ A START OF THE HUB, AND AN AGENT THAT DOES NOT KNOW THESE ANSWERS');
{
  const ANSWER = J({ type: 'assistant', message: { role: 'assistant' } }) + '\n';
  /** the hub is started again while the program has gone on by `how`; boot-restore asks for each window as it comes back */
  const run = async (tag, how, o = {}) => { const t = await terminal(tag, o), X = cid(how); if (how === 'older') t.w.pc.talk(X, { at: t.w.there() - 9 * 86400000 }); if (how !== 'nothing') { t.w.pc.lock(t.s.program, X, { since: t.w.there() }); await t.pass(3 * 86400000); if (how === 'clear') t.w.pc.talk(X, { at: t.w.there() - 3 * 86400000, more: ANSWER }); }
    const s = hubAgain(t.w, 'sess-1'), n = t.m.asked.length; await quietly(async () => { t.w.ops.askedThere.programBack('sess-1', s); }); await t.pass(20000); const asks = t.m.asked.length - n; await t.pass(10 * MIN); return { is: idOf(s) === t.A ? 'as it was' : idOf(s) === X ? 'the next one' : W.standsAt(s), has: t.w.listed(X), notes: t.notes.map(([k]) => k), asks, still: t.m.asked.length - n - asks }; };
  const clear = await run('hub-clear', 'clear'), older = await run('hub-older', 'older'), none = await run('hub-nothing', 'nothing');
  ok(same([clear.is, clear.has, clear.notes], ['the next one', ['Harbour', 'Lighthouse'], []]), 'cleared and worked in for days while no hub listened: the window is that one\'s, in its groups at once', clear);
  ok(same([older.is, older.has, older.notes], ['went-on', [], ['windows-went-on-sess-1']]), 'an older one brought back meanwhile: nobody, and the person is told', older);
  ok(same([none.is, none.notes], ['as it was', []]) && none.asks === 1 && [clear, older, none].every((x) => x.still === 0), 'nothing went on: asked once, and nobody asks on', { none, still: [clear.still, older.still] });
  const before = await run('hub-before', 'clear', { on: { before: true } }), old = await run('hub-old', 'clear', { on: { old: true } }), mac = await run('hub-mac', 'clear', { on: { platform: 'darwin' } });
  ok([before, old, mac].every((x) => x.is === 'as it was' && x.still === 0 && !x.notes.length) && same([old.asks, mac.asks], [0, 0]), 'an agent of before this rule, which names an id and not when it looked; one that does not know the question; a machine that can never tell: the window stays what it is, as before this row, and nobody asks on', { before, old, mac });
  const live = await terminal('live-before', { on: { before: true } }), c = await clears(live); await live.pass(3000);
  ok(same(c.at, [live.A, null, false]) && same(c.told, ['Harbour', 'Lighthouse']) && same(live.stands(), [live.A, null]), '…and a call that names another conversation is answered there as before this row, with no doubt', { at: c.at, told: c.told });
}

console.log('— ⑧ THE WAY BACK TO A PROGRAM THE MACHINE HELD, BY ITS HOLDER\'S MARK');
{
  // the link lost before the first answer; the terminal comes back to its program, which is not below it any more: its holder's mark names it. Then the person goes on with an older conversation.
  // That machine's clock was set ten minutes on while the program ran (a laptop that slept), so what its kernel counts a start from has moved with it, and the program's own lock has not
  const HOLD = `${HOME}/.vibespace/hold/sess-1`, run = async (tag, o = {}) => { const t = await terminal(tag, { quietStart: true, win: { fresh: true }, ...o }), { w, m, s, A } = t, ask = (fn) => quietly(async () => { fn(); });
    w.pc.write(`${HOME}/proc/boot_id`, 'boot-7\n'); w.pc.write(`${HOME}/proc/stat`, `cpu 1\nbtime ${Math.floor(w.there() / 1000) - 62 - Number(s.program) + 600}\n`);
    m.mute = true; await ask(() => w.ops.askedThere.arm('sess-1', s)); await t.pass(2500); const out = [s._idThere, idOf(s)]; m.cut(); m.mute = false; await t.pass(50000);
    m.recs.set('sess-1', { kept: 'sess-1', openedAt: null, birth: null }); m.linked = true; await ask(() => w.ops.askedThere.programBack('sess-1', s)); await t.pass(40000); out.push(s._idThere || null, idOf(s));   // its holder has not written the mark yet
    w.pc.write(`${HOLD}/p`, `${s.program}\nl${s.program}00\nboot-7\n${s.wrapper}\nl${s.wrapper}00\n`, { changed: s.createdAt - 1 }); await t.pass(40000); const first = [idOf(s) === A, w.listed(A)];
    const old = cid('old'); w.pc.talk(old, { at: w.there() - 9 * 86400000 }); await quietly(() => w.start('sess-1', old, 'resume')); await t.pass(20); w.pc.lock(s.program, old, { since: w.there() }); await t.pass(7000); return { out, first, then: t.stands(), has: w.listed(old) }; };
  const r = await run('mark'), red = await run('mark-red', { on: { L: cutOf(RULE, 'if (rec.kept && !rec.birth) {', 'if (rec.kept) return { state: \'not-held\' }; if (false) {', 'no-reader-of-the-mark') } });
  ok(same(r.out, ['waiting', null, 'waiting', null]) && same(r.first, [true, ['Harbour', 'Lighthouse']]), 'the link lost before the first answer, the way back: asked on while the mark is not written, and then its conversation is the window\'s, in the groups of its start', { out: r.out, first: r.first });
  ok(same(r.then, [null, 'went-on']) && same(r.has, []), '…and as the person goes on there with an older one, the window has left the first, as any', { then: r.then, has: r.has });
  ok(red.first[0] === false && red.then[0] === null && red.then[1] === null, 'RED (an agent that does not read the mark, as before this row): a terminal whose link was lost before its first answer never has a conversation', { first: red.first, then: red.then });
  const moved = await run('mark-red-2', { on: { L: cutOf(RULE, 'return made > 0 ? { root: { pid: n, start }, openedAt: Math.floor(made) - 1000 } : { state: \'unread\' };', 'const boots = Number((/^btime ([0-9]+)/m.exec(String(await of(\'/proc/stat\'))) || [])[1]) || 0; return { root: { pid: n, start }, openedAt: Math.floor((boots - 1 + ticksOf(start) / 100) * 1000) };', 'dated-by-the-kernel') } });
  ok(moved.first[0] === false && moved.then[0] === null, 'RED (dated by what the kernel counts from): that clock was set meanwhile, so the program\'s own lock looks older than the program and is refused, for as long as it runs', { first: moved.first, then: moved.then });
}

console.log('— ⑨ A LIST TO PICK FROM, AND A START LINE SENT AGAIN');
{
  // started with a bare --resume: its program shows a list, and its lock names an id of its own under which nothing is written; then the person picks one
  const t = await terminal('picker', { quietStart: true, win: { fresh: true } }), { w, s } = t; for (const f of [...w.pc.files.keys()]) if (f.includes('/projects/')) w.pc.files.delete(f);
  await quietly(async () => { w.ops.askedThere.arm('sess-1', s); }); await t.pass(3000); const shown = idOf(s), P = cid('picked'); w.pc.talk(P, { at: w.there() - 9 * 86400000 }); await quietly(() => w.start('sess-1', P, 'resume')); await t.pass(20); w.pc.lock(s.program, P, { since: w.there() }); await t.pass(7000);
  ok(shown !== null && same(t.stands(), [null, 'went-on']) && same(w.listed(P), []), 'nothing chosen yet: the window has the id its program names; one picked then is an older one, so the window is nobody, and none of what its start was given goes to it', { shown, then: t.stands(), has: w.listed(P) });
  // a window with no holder: its link lost, the start line goes out again and opens another program there. That one names no conversation of before
  const again = async (tag, { resumes = false, o = {} } = {}) => { const v = await terminal(tag, o), q = v.w, z = v.s, wrapper = 80001, program = 80002, Y = cid('second'); q.pc.gone(z.program); q.pc.gone(z.wrapper); q.pc.put(wrapper, 1); q.pc.put(program, wrapper); Object.assign(z, { wrapper, program }); v.m.recs.set('sess-1', { root: { pid: wrapper, start: 'l8000100' }, openedAt: q.there() - 500 });
    q.pc.lock(program, Y, { startedAt: q.there() }); await quietly(async () => { CODEX.noteProgramOpened(z); q.ops.askedThere.programOpened('sess-1', z); }); await v.pass(2500); const early = idOf(z) === v.A; if (resumes) q.pc.lock(program, v.A, { startedAt: q.there() }); await v.pass(8000); if (!resumes) { q.pc.talk(Y, { at: q.there() }); await v.pass(65000); } return [early, idOf(z) === v.A ? 'the one before' : idOf(z) === Y ? 'the new one' : W.standsAt(z), q.ops.askedThere.waiting().length]; };
  const anew = await again('line-again'), back = await again('line-resumes', { resumes: true }), hasty = await again('line-resumes-red', { resumes: true, o: { HUBS: cutOf(STAND, 'if (f.gone && k.seen !== x) { k.seen = x; return false; }', '', 'believed-at-once') } });
  ok(same(anew, [true, 'the new one', 0]), 'its start line sent again opened a new conversation: the window goes on with that one, as after a clear', anew);
  ok(same(back, [true, 'the one before', 0]) && hasty[0] === false, 'its start line brings one back: the program names an id of its own before it has done so, under which nothing is written, and the window waits for the second look (RED: it lets its conversation go for that id)', { back, hasty });
}

console.log('— ⑩ WHO ELSE ASKS');
{
  const askOf = async (tag, act) => { const t = await terminal(tag); await t.pass(6000); await act(t); return quietly(async () => { const p = SW.current().askNow('sess-1', t.s); await t.w.clk.pass(1000); return p; }); };
  const says = { runs: await askOf('ask-runs', () => { }), left: await askOf('ask-left', (t) => { const O = cid('old'); t.w.pc.talk(O, { at: t.w.there() - 9 * 86400000 }); t.w.pc.lock(t.s.program, O, { since: t.w.there() }); }), none: await askOf('ask-none', (t) => { t.w.pc.gone(t.s.program); }), away: await askOf('ask-away', (t) => { t.m.linked = false; }), mute: await askOf('ask-mute', (t) => { t.m.mute = true; }), older: await askOf('ask-older', (t) => { t.m.old = true; }) };
  ok(same(says, { runs: 'own', left: 'nobody', none: 'none', away: 'own', mute: 'unread', older: 'own' }), 'whoever is about to end or start a program by its id asks its machine first: it runs that one; it has left it; it keeps no lock; no answer now. A machine that is away, or an agent that does not know the question, refuses nothing it did not refuse before', says);
  // a conversation may lie on two machines: a terminal of another one runs nothing of a start here
  const t = await terminal('on'), O = cid('old'); t.w.pc.talk(O, { at: t.w.there() - 9 * 86400000 }); await quietly(() => t.w.start('sess-1', O, 'resume')); await t.pass(20); t.w.pc.lock(t.s.program, O, { since: t.w.there() }); await t.pass(3000); const on = (at) => !!W.windowMayRun(t.w.active, O, at);
  ok(same([on(), on({ on: 'm1' }), on({ on: null }), on({ on: 'm2' })], [true, true, false, false]), 'an older one runs there: a start of it for that machine is refused by the terminal that runs it; one for this computer or for a third machine is not');
  // typed arguments of a start: a named one is asked by its id, and a list or «the last one» by what is still owed on the machine it starts on, by the grants' own note of it: the real store, one list of it full
  const GS = require('../src/server/grants-store.js'), WIDE = ['browser-profile', 'bp-wide'], conv = (key) => ({ kind: 'conversation', key }), MANY = Array.from({ length: 255 }, (_, i) => conv(`conv-many-${i}`));
  const owes = async (tag, { ended = false, ...o } = {}) => {
    const g = GS.create({ memory: true, log: () => { } }), v = await terminal(tag, { ...o, outs: outsOf(() => g) }); g.set(...WIDE, { to: [{ kind: 'everyone' }], except: [conv(v.A), ...MANY] }, 'user'); const { X } = await clears(v); await v.pass(3000);
    if (ended) { SW.current().ended('sess-1', v.s); v.w.active.delete('sess-1'); }
    const held = async (args, host) => { const r = await quietly(async () => { const p = SW.current().typedHeld(args, '/w', host); await v.w.clk.pass(6000); return p; }); return r ? (r.code === 'resume-left-out' ? r.resumeId === X || 'here' : r.code) : null; };
    const there = [await held(['--resume', X], 'm1'), await held(['--continue'], 'm1'), await held(['--resume'], 'm1')], else_ = [await held(['--continue'], 'm2'), await held(['--resume'], 'm2'), await held(['--resume'], null)];
    g.leaveOutAlong(v.A, cid('here')); return { there, else_, here: [await held(['--resume'], null), await held(['--resume'], 'm2')] }; };   // (…and one that is owed to a conversation of this computer)
  const HELD = { there: [true, true, true], else_: [null, null, null], here: ['here', null] }, open = await owes('typed-open'), closed = await owes('typed-closed', { ended: true });
  ok(same(open, HELD) && same(closed, HELD), 'typed --resume <id>, a list or --continue for that machine wait for what a person\'s narrower word still owes the one begun there, whether its terminal still stands or not; a start on another machine, or here, does not, and what is owed here holds one here alone', { open, closed });
  const any = await owes('typed-red-1', { HUBS: cutOf(STAND, " && (on || '') === (host || '')", '', 'whichever-machine') }), unnamed = await owes('typed-red-2', { ended: true, HUBS: cutOf(STAND, "s.backend || 'claude', s.host || '');", "s.backend || 'claude');", 'no-machine-in-the-note') });
  ok(any.else_.every(Boolean) && same(unnamed.there, [true, null, null]) && unnamed.else_[2] === true, 'RED twice: the machine is not looked at, and a list to pick from is refused here and on any other for what one machine owes; the note does not name it, and that machine\'s own list lets it be picked, wider than the one before it', { any, unnamed });
  const src = [read('src/ws-create.js'), read('src/server/usage-pool-engine.js')];
  ok(/mayRunIt = [^\n]*on: data\.hostId \|\| null/.test(src[0]) && src[1].split('on: s.host || null').length + src[1].split('on: t.host || null').length >= 5, 'the start and the pool\'s own restarts say which machine they mean', { pool: src[1].split('on: s.host || null').length + src[1].split('on: t.host || null').length });
}
SW.install(null);
report();
