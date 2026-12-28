#!/usr/bin/env node
// test-pool-signin-landing.mjs — A CODEX ACCOUNT WHOSE SIGN-IN IS DEAD, ON A HUB WHOSE KEEPERS RUN (row B-8764, 主开发 r18762, lane bl-fleet; what the pool does at all: test-pool-signin-refused).
// There a pool's default moves off the loop and lands later (row B-f8f8), decisions run on what is kept, and one account lets one turn after another out (row B-54e3).
//   ① the same comes of it   ② whoever goes along is asked where the default has come to rest, and no turn is cut for it; a move that the disk refuses counts for nothing
//   ③ what came of the move: the account it goes to refused meanwhile, the default put back, or sent elsewhere by a person
//   ④ a restart that waits in its account's line gives way to a turn begun meanwhile, and is not made onto an account refused meanwhile
//   ⑤ on what is kept a new sign-in is known, for a pool's pass and for the account's row   — a red copy beside each
// Run: node scripts/test-pool-signin-landing.mjs
import { anchored } from './scratch.mjs';
import { KP, AccountManager, ACC, accText, ck, end, world, ended, served, said, events, words, require, REPO, M, ENG, ENGINE, engText, SERVES } from './lib/signin-refused-world.mjs';
import path from 'node:path';
const { tokenTieOf, signInPrint } = require(path.join(REPO, 'src/login-tie.js'));
const J = JSON.stringify, REFUSED = () => ended('unauthorized', 'Your access could not be refreshed.');
const copy = (tag, ...edits) => M.load(ENG, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), engText), tag.replace(/\W+/g, '-'));
const DOOR = ['    if (!byHand && signInStillRefused(landsOn)) {', '    if (false) {'];   // the restart door's own look at where it lands

// ── ① the same, on such a hub ──
const KEEPS = { keepers: true };
{ const w = await world('codex', KEEPS), a = w.talk('A'), idle = w.talk('A'); await a.hears(REFUSED()); const r = { w, a, idle, aside: w.now('A'), def: w.def(), asked: a.asked(), along: idle.asked() };
  const b = await a.again(); await b.hears(REFUSED()); const two = { def: w.def(), asked: b.asked(), stays: w.saidOf('stays').length };
  ck('① with the hub\'s keepers running it is the same: the account set aside, the default on the healthy one, the refused conversation asked once and the other in line behind it, for such a hub lets one after another out on one account; two that both refuse: once, and it stays', r.aside !== SERVES && r.def === 'B' && r.asked === 1 && r.along === 0 && r.w.inLine(r.idle) && r.w.saidOf('moved').length === 1 && two.def === 'B' && two.asked === 0 && two.stays === 1, { aside: r.aside, def: r.def, asked: r.asked, along: r.along, line: r.w.inLine(r.idle), two, why: [r.w.why(r.a), r.w.why(r.idle)] });
}

// ── ② while the default is on its way ──
/** the default is held on its way: what was said and asked meanwhile, and what behind the landing. `meanwhile`: what happens in between */
const held = async (E, meanwhile = async () => { }, o = {}) => { const w = await world('codex', { E, ...KEEPS, ...o }), a = w.talk('A'), idle = w.talk('A'), lands = w.hold(); await a.hears(REFUSED()); await meanwhile(w, a, idle); const out = { def: w.def(), asked: a.asked() + idle.asked(), said: w.saidOf('moved').length, begun: w.why(a).length }; await lands(); return { w, a, idle, out, then: { def: w.def(), a: a.asked(), idle: idle.asked(), line: w.inLine(idle), said: w.saidOf('moved').length, why: [w.why(a), w.why(idle)] } }; };
const late = await held(ENGINE), both = await held(ENGINE, async (w, a, idle) => { await idle.hears(REFUSED()); }), early = await held(copy('begun as it is decided', ['    behindTaken(m, poolId, null, states, goAlong);', '    goAlong(to, false);']));
ck('② while the default is on its way nothing is said, nobody is asked and no restart is begun; where it lands the refused one is asked, once, and the other stands in line behind it', J(late.out) === J({ def: 'A', asked: 0, said: 0, begun: 0 }) && late.then.def === 'B' && late.then.a === 1 && late.then.idle === 0 && late.then.line && late.then.said === 1, { out: late.out, then: late.then });
ck('② a second one refused meanwhile waits for the same landing, and stands in line there', both.out.asked === 0 && both.then.a === 1 && both.then.idle === 0 && both.then.line && both.then.said === 1 && both.w.saidOf('stays').length === 0, { out: both.out, then: both.then });
ck('② RED CONTROL: gone on with as it is decided, their restarts begin while the default still names the dead account (that no page is asked then is the restart door\'s own doing: it waits for a link that moves)', early.out.def === 'A' && early.out.begun > 0, { out: early.out, then: early.then });
const types = async (w, a, idle) => { for (const t of [a, idle]) { t.s._isStreaming = true; t.s._turnState = 'running'; } }, typed = await held(ENGINE, types), cut = await held(copy('the turn is not looked at', ['if (list.length) restartsBehind(poolId, list, now, late, turns);\n    };\n    if (def !== from)', 'if (list.length) restartsBehind(poolId, list, now, late, null);\n    };\n    if (def !== from)']), types);
ck('② a person who writes meanwhile is not cut: neither turn is ended for the landing', typed.then.def === 'B' && typed.then.a === 0 && typed.then.idle === 0, typed.then);
ck('② RED CONTROL: without the turn\'s own mark the one that was refused is asked to end in the middle of it', cut.then.a === 1, cut.then);
for (const t of [typed.a, typed.idle]) { t.s._isStreaming = false; t.s._turnState = 'idle'; } await typed.idle.hears(REFUSED());
ck('② …and the turn that ran, refused as well, goes then where the pool stands', typed.idle.asked() === 1 && typed.w.def() === 'B', { asked: typed.idle.asked(), why: typed.w.why(typed.idle) });
const fails = async (E) => { const w = await world('codex', { E, ...KEEPS }), a = w.talk('A'), again = w.refuse(); await a.hears(REFUSED()); const at = { def: w.def(), asked: a.asked(), said: w.saidOf('moved').length, told: w.saidOf('nobody').length }; again(); await a.hears(REFUSED()); return { at, def: w.def(), asked: a.asked(), said: w.saidOf('moved').length }; };
const f = await fails(ENGINE), fx = await fails(copy('a move that failed counts', ['if (_refusalMove.get(poolId) === mine) _refusalMove.delete(poolId); ', '']));
ck('② a move that the disk refuses: nobody goes, the pool says that it could not move the conversation, and the next refusal there is a first one again', J(f.at) === J({ def: 'A', asked: 0, said: 0, told: 1 }) && f.def === 'B' && f.asked === 1 && f.said === 1, f);
ck('② RED CONTROL: counted as made, it would leave everybody on the dead account', fx.def === 'A' && fx.asked === 0, fx);

// ── ③ what came of the move ──
{ /** B is refused itself while the default is on its way there */
  const second = async (E) => { let b = null; const h = await held(E, async (w) => { b = w.talk('B'); await b.hears(REFUSED()); }); return { def: h.then.def, asked: h.then.a + h.then.idle + b.asked(), moved: h.then.said, stays: h.w.saidOf('stays').length, why: h.then.why }; };
  const s = await second(ENGINE), x = await second(copy('carried onto a refused one', ['      if (signInStillRefused(on)) return;', '      if (false) return;'], DOOR));
  ck('③ the account it goes to is refused as well before it lands: nobody is carried there, and nothing says that the pool goes on with it', s.asked === 0 && s.moved === 0 && s.stays === 1, s); ck('③ RED CONTROL: where nobody asks, they are started anew on an account that was just refused', x.asked > 0, x);
  /** a person puts the default back while it is on its way: nobody went anywhere */
  const back = async (E) => { const h = await held(E, async (w) => { w.am.setPoolTarget(w.P, w.id.A); }), at = { def: h.then.def, asked: h.then.a + h.then.idle }; await h.a.hears(REFUSED()); return { at, def: h.w.def(), asked: h.a.asked(), stays: h.w.saidOf('stays').length }; };
  const p = await back(ENGINE), px = await back(copy('a move that came to nothing counts', ['if (stands) _refusalMove.delete(poolId); return; }', 'return; }']));
  ck('③ the default was put back meanwhile: nobody is asked, and the next refusal there is a first one, for nobody went anywhere', p.at.def === 'A' && p.at.asked === 0 && p.def === 'B' && p.asked === 1 && p.stays === 0, p); ck('③ RED CONTROL: counted as made, the next refusal is taken for the second in a row, and the healthy account is not used', px.def === 'A' && px.asked === 0 && px.stays === 1, px);
  /** …or to a third one, where a turn is served; that one is refused later */
  const other = async (E) => { const h = await held(E, async (w) => { w.am.setPoolTarget(w.P, w.id.C); }, { tags: 'ABC' }), at = h.then.def, c = await h.a.again(); await c.hears(served()); await c.hears(REFUSED()); return { at, def: h.w.def(), asked: c.asked(), stays: h.w.saidOf('stays').length }; };
  const o = await other(ENGINE), ox = await other(copy('where it was decided to go', ['      if (stands) mine.to = on;', '      if (stands) mine.to = to;']));
  ck('③ a person sent it elsewhere meanwhile, and a turn was served there: a later refusal is a first one', o.at === 'C' && o.def === 'B' && o.asked === 1 && o.stays === 0, o); ck('③ RED CONTROL: compared with where it was decided to go, the turn served there ends nothing', ox.at === 'C' && ox.def === 'C' && ox.stays === 1, ox); }

// ── ④ one that waits in its account's line (one turn after another there, row B-54e3) ──
{ const waits = async (E, meanwhile = async () => { }) => { const h = await held(E); await meanwhile(h); await h.w.lifts(h.a, h.idle); return { line: h.then.line, asked: h.idle.asked(), why: h.w.why(h.idle) }; };
  const writes = async ({ idle }) => { idle.s._isStreaming = true; idle.s._turnState = 'running'; }, refusedThere = async ({ w }) => { await w.talk('B').hears(REFUSED()); };
  const free = await waits(ENGINE), wrote = await waits(ENGINE, writes), cut = await waits(copy('the line looks at no turn', [', { turns: new Map([[t.serverId, turn]]) }); } catch (e) { console.warn(`[pool] restart ${poolId}/${t.serverId}: asked at the spend', '); } catch (e) { console.warn(`[pool] restart ${poolId}/${t.serverId}: asked at the spend']), writes);
  ck('④ the one before it has answered: it is asked then, once', free.line && free.asked === 1, free);
  ck('④ a person writes to it while it waits there: its turn is not cut, and it goes when that is over', wrote.line && wrote.asked === 0 && wrote.why.some((l) => l.includes('asked again when that turn is over')), wrote); ck('④ RED CONTROL: where the line looks at no turn, it is asked to end in the middle of it', cut.line && cut.asked === 1, cut);
  const gone = await waits(ENGINE, refusedThere), goneX = await waits(copy('the door asks nothing', DOOR), refusedThere);
  ck('④ the account it would go to is refused while it waits: it is not started anew there', gone.line && gone.asked === 0, gone); ck('④ RED CONTROL: not asked at the door, it is', goneX.line && goneX.asked === 1, goneX); }

// ── ⑤ on what is kept ──
// what a pass decides on is kept, and holds no token: another sign-in is one that was read since
const kept = async (Am) => { const w = await world('codex', { tags: 'ABC', Am, ...KEEPS }), a = w.talk('A'), may = () => KP.decided(() => { }, () => w.eng.healthyPoolMembers(w.P)).value.map((m) => w.tagOf(m.id)).sort().join(''); await a.hears(REFUSED()); const at = may(); await w.signIn('A', 2); await w.looks(); return { at, then: may() }; };
const k = await kept(AccountManager), kx = await kept(M.load(ACC, anchored(accText, "    if (typeof creds.signInMark !== 'function') return (rd) => creds.parseAuth(dir, rd);", '    return (rd) => creds.parseAuth(dir, rd);', 'what is kept holds no fingerprint of a Codex sign-in'), 'no-print').AccountManager);
ck('⑤ on what is kept the refused account is out, and in again once its new sign-in has been read', k.at === 'BC' && k.then === 'ABC', k); ck('⑤ RED CONTROL: kept without a fingerprint (the release, for Codex) it waits out its ten minutes', kx.at === 'BC' && kx.then === 'BC', kx);
{ const seen = async (E) => { const w = await world('codex', { E, ...KEEPS }); w.am.updatePool(w.P, { auto: false }); await w.talk('A').hears(REFUSED()); const at = w.eng.signInRefusedAt(w.id.A) > 0; await w.signIn('A', 2); await w.looks(); return { at, then: w.eng.signInRefusedAt(w.id.A) === null }; };
  const s = await seen(ENGINE), x = await seen(copy('the row asks the mark alone', ['return accounts.signInMadeSince(id, was, since) ? null : m.at; };', 'return m.at; };']));
  ck('⑤ in a pool that does not switch no pass compares: the row\'s line goes with the first look of the hub that finds another sign-in there', s.at && s.then, s); ck('⑤ RED CONTROL: the mark alone asked, the row stays red over a sign-in that is good', x.at && !x.then, x); }

// ── nothing of a sign-in was said ──
{ const secrets = [...words, ...words.map(tokenTieOf), ...words.map(signInPrint)], hit = [...said, ...events].filter((l) => secrets.some((x) => l.includes(x))).length;
  ck('no journal line and no event of this whole run names a sign-in, its digest or its fingerprint', hit === 0 && said.length > 20 && words.length > 6, { hit, said: said.length }); }
end('test-pool-signin-landing');
