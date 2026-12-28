#!/usr/bin/env node
// test-accounts-leaving — B-574d family (4) (lane lg-store-writes, 主开发 r18304 / r18363; the first half of test-accounts-landing's section F): AN ACCOUNT ON ITS WAY IS REFUSED BY NAME FROM ITS PRESS ON. A removal
// and the taking away of a long-lived token wait for their landing beside the loop, and behind another act before that. Meanwhile the row stands whole: the pool's list, its dialog, a start and a usage read
// ask the mark (src/accounts.js `going` / `leavingOf`), never the folder alone.
// FAST, in process: the real AccountManager, the real doors and the real usage read over lives of their own (scripts/lib/accounts-lives.mjs); the usage program is a shell script that counts its starts.
//   A. a token taken away: offered no more from the press on, its file out of the folder before the person hears.
//   B. an account being removed, its write held, or refused.
//   C. the same two pressed at their doors while ANOTHER act's landing is out: refused from the press; what the act refuses is given back.
//   D. a pool whose default is on its way: a removed member's conversation goes elsewhere, and a start does not move the default.
//   E. the pool's dialog offers what a start takes, for each way of leaving.
//   F. no usage read starts on such a row, and the press says why.
// Run: node scripts/test-accounts-leaving.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { livesOf, poolsOf } from './lib/accounts-lives.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const kit = livesOf('accounts-leaving'), { REPO, F0, KEY, MUT, mutant, AccountManager, AURSRC, AUR, ROUTES, hush, turn, until, life, settle, held, signIn, doorOf, stop } = kit;
const { poolOf } = poolsOf(kit), marksOf = (am) => (am._leaving ? am._leaving.size : 0) + (am._going ? am._going.size : 0);

console.log('A. a long-lived token taken away');
{
  // THE MUST: the pool asks the member's folder. A token taken away is offered no more from the press on: at once by the row, which holds none; and its file leaves the folder right behind, whatever the list's disk does
  const taken = async (AM, o) => { const x = await poolOf(AM, o), before = x.sees(); x.L.S.holdUntil(F0); let said = false; const p = hush(() => x.am.landed(x.am.clearingOat(x.id), () => { said = true; })), press = x.sees(); const stood = await held(x.L); await hush(() => x.am.oatFileSettled(x.id)); const mid = { stood, said, ...x.sees() }; x.L.S.unhold(F0); await p; await hush(() => x.am.oatFileSettled(x.id)); return { before, press, mid, after: x.sees() }; };
  const [r, m] = [await taken(AccountManager), await taken(AccountManager, { mismatch: true })], out = (v) => !v.offered && !v.member && v.start !== 'started';
  ok(r.before.offered && r.before.file && r.press.file && out(r.press) && r.press.why === 'no-login' && r.mid.stood && !r.mid.said && !r.mid.file && out(r.mid) && !r.after.offered, 'A a member\'s long-lived token taken away, the list\'s write held: the pool offers the member no more from the press on, and its file is out of the folder before the person hears', r);
  ok(!m.before.offered && m.before.why === 'oat-mismatch' && m.press.file && out(m.press) && !m.mid.said && !m.mid.file && out(m.mid), 'A …a token found to be another account\'s: refused before the press by that name, and never offered in the wait, where its check is gone', m);
  const AT_PRESS = '    this.syncOatFile(id).catch(() => { }); // no token ⇒ \'none\' ⇒ our file (only ours — the mark names this row) goes\n', SAID = "    this._oatCheckReplaced(id, prevCheck, 'the token was removed');\n";
  const NOT_ASKED = mutant('row-not-asked', ['    if (!holdsToken(this, this.get(id))) return false;', '    if (false) return false;']), mx = await taken(NOT_ASKED, { mismatch: true });
  ok(mx.press.offered && mx.press.member, 'RED CONTROL (the row not asked): in the moments before its file is gone the pool offers the member on a token of another account', mx.press);
  const rx = await taken(mutant('file-behind-the-landing', [AT_PRESS, ''], [SAID, AT_PRESS + SAID]));
  ok(rx.mid.stood && rx.mid.file && !rx.after.file, 'RED CONTROL (the file\'s act behind the landing): the token taken away stands in the member\'s folder while the write is out', rx.mid);
}
console.log('B. an account being removed');
{
  // an account on its way out: off the file first, so its row and its folder stand while the write is out
  const goes = async (AM, fails = false) => { const x = await poolOf(AM, {}, fails ? { durableMs: 300 } : {}); hush(() => x.am.updatePool(x.pool, { members: [x.id] })); await x.am.persisted(); x.L.S.clearApplied(F0);
    const before = { ...x.sees(), pool: x.start(x.pool) }; let code = null; if (fails) x.L.S.failOn(F0, true); else x.L.S.holdUntil(F0); const p = hush(() => x.am.landed(x.am.removing(x.id), (e) => { code = e ? e.code : 'done'; }));
    const stood = await held(x.L), mid = fails ? null : { stood, code, ...x.sees(), pool: x.start(x.pool) }; if (fails) { await p; x.L.S.failOn(F0, false); settle(x.L); } else { x.L.S.unhold(F0); await p; } return { before, mid, code, marks: marksOf(x.am), gone: !x.am.get(x.id) }; };
  const r = await goes(AccountManager), f = await goes(AccountManager, true);
  ok(r.before.offered && r.before.start === 'started' && r.before.pool === 'started' && r.mid.stood && r.mid.code === null && r.mid.file && !r.mid.offered && !r.mid.member && r.mid.why === 'leaving' && r.mid.start === 'account_leaving' && r.mid.pool === 'account_leaving' && r.code === 'done' && r.gone && r.marks === 0, 'B an account being removed, the write held: the pool\'s list, a start on it and a start on a pool of it alone refuse it by name, and the mark leaves with the row', r);
  ok(f.before.start === 'started' && f.code === 'not-durable' && f.gone && f.marks === 0, 'B …the storage refusing: the removal has no undo, the row and its mark are gone all the same', f);
  const rx = await goes(mutant('no-mark-out', ['const off = this.going(id); ', 'const off = () => { }; ']));
  ok(rx.mid.offered && rx.mid.start === 'started' && rx.mid.pool === 'started', 'RED CONTROL (no mark): a conversation starts on an account whose folder goes in the next moment', rx.mid);
}
console.log('C. pressed behind another act');
{
  // the pool's one member, pressed at its door while a key somebody adds waits for its landing: the act has not begun, and nothing may start on the row all the same
  const ROW = '/api/accounts/:id', TOKEN = '/api/accounts/:id/oat', FENCE = require(path.join(REPO, 'src/server/conversation-move.js'));
  const behind = async (route, { mod = AUR, presses = 1, fence = false } = {}) => { const x = await poolOf(AccountManager), press = doorOf(x.am, 'delete', route, { mod, hosts: { list: () => [] } }), was = FENCE.shared;
    x.L.S.holdUntil(F0); const other = hush(() => x.am.landed(x.am.adding({ name: 'Typed key', key: KEY('q') }))), stood = await held(x.L), before = x.sees();
    if (fence) FENCE.shared = () => ({ removalFenceOf: () => ({ code: 'account_moving', error: 'a conversation is being moved off it' }) });
    try { const said = []; for (let i = 0; i < presses; i++) said.push(press({ params: { id: x.id } })); await turn(); const row = x.am.get(x.id), mid = { stood, answered: said.some((r) => !!r.sent), row: !!row, token: !!(row || {}).oatEnc, ...x.sees() };
      x.L.S.unhold(F0); await other; await until(() => said.every((r) => !!r.sent)); await hush(() => x.am.oatFileSettled(x.id)); return { before, mid, said: said.map((r) => [r.statusCode, r.sent.code || r.sent.error || 'done']), gone: !x.am.get(x.id), marks: marksOf(x.am), after: x.sees() }; } finally { FENCE.shared = was; } };
  const waits = (v) => v.before.offered && v.before.start === 'started' && v.mid.stood && !v.mid.answered && v.mid.row && v.mid.token && v.mid.file && !v.mid.offered && !v.mid.member && v.mid.start !== 'started' && v.marks === 0;
  const r = await behind(ROW), t = await behind(TOKEN), twice = await behind(ROW, { presses: 2 }), f = await behind(ROW, { fence: true });
  ok(waits(r) && r.mid.start === 'account_leaving' && r.gone && r.said[0][1] === 'done', 'C a removal pressed while another act waits for its landing: the row stands whole and is refused by name from the press on', r);
  ok(waits(t) && !t.gone && t.said[0][1] === 'done' && !t.after.file && !t.after.offered, 'C …a token taken away there: refused from the press on, though the row still holds it and its file stands', t);
  ok(waits(twice) && twice.gone && twice.said[0][1] === 'done' && twice.said[1][0] >= 400, 'C …the same removal pressed twice: the second is refused, and no mark outlives either', twice);
  ok(waits(f) && !f.gone && f.said[0][0] === 409 && f.said[0][1] === 'account_moving' && f.after.offered && f.after.start === 'started', 'C …a removal that its own turn refuses: the row is given back whole', f);
  const DOORS = MUT.load(AURSRC, [['}, accounts.going?.(req.params.id)));', '}));'], ["}, accounts.going?.(req.params.id, 'token')));", '}));']].reduce((s, [a, b]) => anchored(s, a, b, 'marked at its turn'), ROUTES), 'marked-at-its-turn');
  const rx = await behind(ROW, { mod: DOORS }), tx = await behind(TOKEN, { mod: DOORS });
  ok([rx, tx].every((v) => v.mid.stood && v.mid.offered && v.mid.start === 'started'), 'RED CONTROL (marked at its turn alone): a conversation starts on what was just taken away', { row: rx.mid, token: tx.mid });
}
console.log('D. a pool whose default is on its way');
{
  // a removal's conversations go where the engine says, else to the pool's default: never to one that is on its way itself
  const moves = async (AM) => { const L = life(AM), am = L.am, id = (nm) => { const v = am.createSubscription({ name: nm }).id; signIn(am, v); return v; }; am.oatFileCaps = () => ({ known: true, ok: true, cli: '2.1.296' });
    return hush(() => { const def = id('Default'), gone = id('Goes'), other = id('Other'), pool = am.createPool({ name: 'Pool', members: [def, gone, other] }).id; am.setPoolTarget(pool, def); am.resolveForSpawn(pool, 'claude', { sessionKey: 'conv-1', chooseMember: () => gone });
      const at = () => { const l = am.sessionPoolLinks(pool)[0]; try { return { [def]: 'default', [gone]: 'gone', [other]: 'other' }[path.basename(fs.readlinkSync(l.path))]; } catch { return null; } }; const before = at(); am._leaves(def, 'elsewhere'); am.remove(gone); return { before, after: at(), def: am.poolCurrent(pool) === def }; }); };
  const r = await moves(AccountManager), rx = await moves(mutant('default-not-asked', ['def = leavingHow(this, def0) ? null : def0;', 'def = def0;']));
  ok(r.before === 'gone' && r.def && r.after === 'other', 'D a removed member\'s conversation while the pool\'s default holds another account\'s sign-in: it goes to a member that stands', r);
  ok(rx.after === 'default', 'RED CONTROL (the default as it is): that conversation is put on the other account', rx);
  // the default itself being removed: its removal re-points the pool, by the engine's word. A start in between takes a member for itself, or is refused where it would read the default
  const heals = async (AM) => { const L = life(AM), am = L.am, id = (nm) => { const v = am.createSubscription({ name: nm }).id; signIn(am, v); return v; }; am.oatFileCaps = () => ({ known: true, ok: true, cli: '2.1.296' });
    return hush(() => { const def = id('Default'), other = id('Other'), pool = am.createPool({ name: 'Pool', members: [def, other] }).id; am.setPoolTarget(pool, def); const back = am.going(def), nameOf = (v) => ({ [def]: 'default', [other]: 'other' }[v] || null);
      const tries = (o) => { try { am.resolveForSpawn(pool, 'claude', o); return 'started'; } catch (e) { return e.code || e.message.slice(0, 60); } };
      const bare = tries({}), own = tries({ sessionKey: 'conv-1' }), l = am.sessionPoolLinks(pool)[0], on = l ? nameOf(path.basename(fs.readlinkSync(l.path))) : null, kept = nameOf(am.poolCurrent(pool)); back(); return { bare, own, on, kept, after: tries({}), last: nameOf(am.poolCurrent(pool)) }; }); };
  const h = await heals(AccountManager), hx = await heals(mutant('heals-over-a-removal', ["const goesOut = !!cur && leavingHow(this, cur) === 'removed';", 'const goesOut = false;']));
  ok(h.bare === 'account_leaving' && h.own === 'started' && h.on === 'other' && h.kept === 'default' && h.after === 'started' && h.last === 'default', 'D a start while the default is only on its way out: it goes to a member that stands, or is refused by name, and the default stays its removal\'s to move', h);
  ok(hx.bare === 'started' && hx.kept === 'other', 'RED CONTROL (healed like a dead sign-in): the first start moves the whole pool\'s default', hx);
}
console.log('E. the pool\'s dialog');
{
  const shown = async (AM) => { const x = await poolOf(AM), out = {}; await x.am.displayRefresh(x.id); await x.am.displayRefresh(x.own);
    const both = () => ({ dialog: x.am.poolMembersShown(x.pool).some((m) => m.id === x.id), start: x.am.poolMembers(x.pool).some((m) => m.id === x.id) }); out.before = both();
    for (const [k, on] of Object.entries({ 'a removal pressed': () => x.am.going(x.id), 'a token\'s taking away pressed': () => x.am.going(x.id, 'token'), 'another account\'s sign-in': () => { x.am._leaves(x.id, 'elsewhere'); return () => x.am._stays(x.id); }, 'a sign-in nobody proved': () => { x.am._leaves(x.id, 'unproven'); return () => x.am._stays(x.id); } })) { const off = on(); out[k] = both(); off(); }
    out.after = both(); return out; };
  const r = await shown(AccountManager), rx = await shown(mutant('dialog-not-asked', ['    if (leavingHow(this, x.id)) return false;\n    const d', '    const d'], ["state === 'mismatch' || !holdsToken(this, x)) return false;\n    const c = this.oatFileCaps();\n    return !c.known", "state === 'mismatch') return false;\n    const c = this.oatFileCaps();\n    return !c.known"]));
  const ways = (v) => Object.entries(v).filter(([k]) => k !== 'before' && k !== 'after').map(([, w]) => w);
  ok(r.before.dialog && r.before.start && ways(r).length === 4 && ways(r).every((w) => !w.dialog && !w.start) && r.after.dialog && r.after.start, 'E the pool\'s dialog offers a member exactly when a start takes it: on none of the four ways out, and again behind each', r);
  ok(ways(rx).every((w) => w.dialog && !w.start), 'RED CONTROL (the dialog\'s rule without the mark): it offers what a start refuses', rx);
}
console.log('F. the usage read');
{
  const UF = 'src/usage-routes.js', URTEXT = fs.readFileSync(path.join(REPO, UF), 'utf8'), UR = require(path.join(REPO, UF));
  const reads = async (mod, { chat = async () => false } = {}) => { const x = await poolOf(AccountManager), dir = x.L.d, count = path.join(dir, 'starts.log'), bin = path.join(dir, 'claude'), routes = {}, data = path.join(dir, 'data');
    fs.writeFileSync(bin, `#!/bin/sh\necho start >> '${count}'\nprintf 'Current session: 3%% used\\n'\n`, { mode: 0o755 }); const starts = () => { try { return fs.readFileSync(count, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } };
    const app = { get() { }, post(p, ...h) { routes[p] = h[h.length - 1]; }, put() { }, delete() { }, use() { }, locals: {} };
    const u = hush(() => mod.setupUsage({ app, accounts: x.am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), USAGE_CACHE_FILE: path.join(data, 'usage-cache.json'), USAGE_CACHE_DIR: path.join(data, 'usage-cache'),
      CODEX_SESSIONS_DIR: path.join(dir, 'codex-sessions'), META_DIR: path.join(data, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(data, 'session-buffers'), probeUsageForAccountKey: chat, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin }));
    const press = () => new Promise((done) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { done({ code: this.code, body: b }); return this; } }; Promise.resolve(hush(() => routes['/api/usage/refresh']({ headers: {}, body: { account: x.own } }, res))).catch((e) => done({ code: 'threw', body: String(e && e.message) })); });
    const each = {}; for (const how of ['elsewhere', 'unproven', 'removed']) { const back = how === 'removed' ? x.am.going(x.own) : (x.am._leaves(x.own, how), () => x.am._stays(x.own)), n = starts(), read = await hush(() => u.refreshViaCliPanel(x.own)), v = u.panelVerdictFor(x.own) || {}, said = await press(); each[how] = { read, outcome: v.outcome, why: v.wallWhy, said: said.body && said.body.wall, code: said.body && said.body.code, starts: starts() - n }; back(); }
    const n = starts(); await hush(() => u.refreshViaCliPanel(x.own)); return { each, free: starts() - n }; };
  const r = await reads(UR), all = (v) => Object.entries(v.each);
  ok(all(r).length === 3 && all(r).every(([how, v]) => v.read === false && v.outcome === 'not-probed' && v.starts === 0 && (v.said || {}).code === 'leaving' && v.said.how === how) && r.free === 1, 'F no usage read starts on a row that is on its way: recorded as not probed, and the person\'s press is told which way; behind it the read starts as ever', r);
  const rx = await reads(MUT.load(UF, anchored(URTEXT, "const how = typeof accounts.leavingOf === 'function' ? accounts.leavingOf(key) : null;", 'const how = null;', 'the read never asks'), 'read-never-asks'));
  ok(all(rx).every(([, v]) => v.starts >= 1), 'RED CONTROL (the read never asks): the program starts on another account\'s sign-in, and its numbers are filed as this row\'s', rx);
  // THE RUNNING CHAT OF SUCH A ROW reads the same folder: a press does not ask it either (first, or behind the panel's refusal)
  const CHAT = "    if (typeof accounts.leavingOf === 'function' && accounts.leavingOf(key)) return false;\n    try {\n";
  const chatted = async (mod) => { let asks = 0; const v = await reads(mod, { chat: async () => { asks++; return { parsed: { ok: 1 }, target: 'row', identityVerified: false, sessionId: 's1' }; } }); return { asks, said: all(v).map(([, e]) => (e.said || {}).code || e.code || null) }; };
  const c1 = await chatted(UR), c2 = await chatted(MUT.load(UF, anchored(URTEXT, CHAT, '    try {\n', 'the chat is asked'), 'chat-is-asked'));
  ok(c1.asks === 0 && c1.said.every((s) => s === 'leaving') && c2.asks >= 1 && c2.said[0] !== 'leaving', 'F a press on a row that is on its way asks the running chat of that row nothing: the refusal says which way (RED CONTROL, the chat asked: its answer is shown as this row\'s)', { c1, c2 });
  // THE ROW GOES WHILE THE ANSWER'S TIME IS LOOKED FOR: nothing is written of it. The read asks the list twice behind its program (rowGone): the row
  // stands at the first of the two and is gone from there on. WHO asks is known by the caller, never by a count of looks: the manager's own push
  // (100 ms behind a landing) and the pass over the usage folder look at the list at any moment. `beside` = both of them look while the program runs;
  // `counted` = the scene as it was, the row gone behind the first look of anybody
  const goes = async (mod, { beside = false, counted = false } = {}) => {
    const said = []; let gone = false, others = 0; const real = AccountManager.prototype.list, v = await poolOf(AccountManager);
    const dir = v.L.d, data = path.join(dir, 'data-goes'), started = path.join(dir, 'goes.log'), go = path.join(dir, 'goes.on'), bin = path.join(dir, 'claude-goes');
    fs.writeFileSync(bin, `#!/bin/sh\necho start >> '${started}'\n${beside ? `i=0; while [ ! -e '${go}' ] && [ $i -lt 500 ]; do sleep 0.02; i=$((i+1)); done\n` : ''}printf 'Current session: 3%% used\\n'\n`, { mode: 0o755 });
    v.am.list = function (...a) {
      const read = /\browGone\b/.test(String(new Error().stack).split('\n')[2]), l = real.apply(this, a), out = gone ? { ...l, accounts: (l.accounts || []).filter((r) => r.id !== v.own) } : l;
      if (read) said.push((out.accounts || []).some((r) => r.id === v.own) ? 'stands' : 'gone'); else if (!said.length && fs.existsSync(started)) others++;
      if (read || (counted && fs.existsSync(started))) gone = true;
      return out;
    };
    const app = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
    const u = hush(() => mod.setupUsage({ app, accounts: v.am, hosts: null, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), USAGE_CACHE_FILE: path.join(data, 'usage-cache.json'), USAGE_CACHE_DIR: path.join(data, 'usage-cache'),
      CODEX_SESSIONS_DIR: path.join(dir, 'codex-sessions'), META_DIR: path.join(data, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(data, 'session-buffers'), probeUsageForAccountKey: async () => false, onMemberReadingFresh: () => ({}), CLAUDE_CMD: bin }));
    const asked = hush(() => u.refreshViaCliPanel(v.own));
    if (beside) {
      await until(() => fs.existsSync(started)); let n = others; v.am._notifyRowsSoon(); const pushed = await until(() => others > n);
      n = others; hush(() => u.ingestPassiveUsage()); beside = pushed && others > n; fs.writeFileSync(go, '');
    }
    const answered = await asked;
    const files = (() => { try { return fs.readdirSync(path.join(data, 'usage-cache')).filter((f) => f.startsWith(v.own)); } catch { return []; } })();
    return { answered, said: said.join(' '), files: files.length, beside };
  };
  const ONCE = MUT.load(UF, anchored(URTEXT, '  if (rowGone()) { [_onDemandUsageAt[key], _onDemandUsageBy[key]] = paused; return false; }\n', '', 'not asked again'), 'not-asked-again');
  const kept = (g) => g.said === 'stands gone' && g.answered === false && g.files === 0, wrote = (g) => g.said === 'stands' && g.files > 0;   // each with its premise: the row stood at the first question, and was gone at the second (the copy has none)
  const g1 = await goes(UR), g2 = await goes(ONCE);
  ok(kept(g1) && wrote(g2), 'F a row that goes while the time of its answer is looked for: nothing is written of it (RED CONTROL, the list not asked again: a usage file of an account that is gone)', { g1, g2 });
  const b1 = await goes(UR, { beside: true }), b2 = await goes(ONCE, { beside: true }), b3 = await goes(ONCE, { beside: true, counted: true });
  ok([b1, b2, b3].every((g) => g.beside) && kept(b1) && wrote(b2), 'F …the same where the manager\'s push and a pass over the usage folder look at the list while the program runs', { b1, b2, b3 });
  ok(b3.said === 'gone' && b3.files === 0, 'RED CONTROL (the row gone behind the first look of anybody): the read\'s first question finds it gone already, and the copy that never asks again writes nothing', b3);
}
stop();
report('test-accounts-leaving');
