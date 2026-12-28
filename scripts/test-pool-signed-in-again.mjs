#!/usr/bin/env node
// test-pool-signed-in-again.mjs — A MEMBER WHOSE SIGN-IN WAS REFUSED SERVES AGAIN AT ITS NEXT SIGN-IN, OF WHICHEVER HARNESS IT IS (row B-8764, 主开发 r18760, lane bl-fleet).
//
// A pool sets a member aside for ten minutes when the vendor refuses its sign-in, and takes it back before that where its folder holds ANOTHER sign-in than the
// refused one. That comparison read Claude's file for every member. Each harness's descriptor names the piece now (`creds.signInMark`), accounts.signInMarkOf hands out its
// digest. (How a Codex member comes to be refused, and what the pool does then: test-pool-signin-refused. One world: scripts/lib/signin-refused-world.mjs.)
//   ① refused → signed in again → it serves at once, on every road that asks (a person's press, the members a pass may choose, the switch's own list), Codex as Claude
//   ② …and one whose folder held no sign-in when it was refused comes back with the first one that stands there
//   ③ what is NO other sign-in lifts nothing: the same one written anew, a file caught half written, a file that is away
//   ④ the ten minutes stand for a harness that names no piece, and end by themselves
//   ⑤ a look on what is known, in which every token reads alike, takes no mark down
//   ⑥ neither the piece nor its digest is said: no journal line, notice or event
//   ⑦ every harness whose accounts can stand in a pool says its word, or that it has none; ⑧ a member that cannot sign in at all is told so, not to wait
import { anchored } from './scratch.mjs';
import { ck, end, world, ended, later, now, tick, said, events, words, wordOf, require, REPO, M, ACC, ENG, ENGINE, AccountManager, accText, engText, harnessOf, listHarnesses, SERVES, ASIDE } from './lib/signin-refused-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
const KP = require(path.join(REPO, 'src/known-picture.js')), { capsOf } = require(path.join(REPO, 'src/backend-caps.js')), { tokenTieOf, signInPrint } = require(path.join(REPO, 'src/login-tie.js'));

/** a turn of a conversation on A is refused, each harness by its own road; the scene must stand after it, or the suite ends by name */
const refuse = async (w, be) => {
  w.am.setPoolTarget(w.P, w.id.A); await tick(); const a = w.talk('A');
  if (be === 'codex') await a.hears(ended('unauthorized')); else { w.eng.notePoolAuthFailure(a.s, a.sid, { status: 403, message: 'a made-up refusal' }); await tick(); }
  w.sessions.delete(a.sid);
  if (w.eng.gatherPlan(w.P, w.id.A).ok) throw new Error(`the scene did not form: ${be}'s refused member reads «${w.now()}»`);
};

// ── the controls ──
/** the release: the mark is read out of Claude's file, whosever the account is */
const AmClaudeOnly = M.load(ACC, anchored(accText, 'JSON.parse(RR.facts(path.join(this._acctDir(be, id), creds.authFile)).text))); } catch { return null; }   // B-403e', 'JSON.parse(RR.facts(this.subCredsPath(id)).text))); } catch { return null; }   // B-403e', 'the mark is read out of Claude\'s file alone'), 'claude-only').AccountManager;
const AmLooks = M.load(ACC, anchored(accText, '!a || a.reloginAsk || PICTURE.running()', '!a || a.reloginAsk', 'a look reads the mark too'), 'looks').AccountManager;
/** …and the pool's own look: what is kept is not asked there, the folder is */
const EngLooks = M.load(ENG, anchored(engText, '  if (RR.onPicture()) return !accounts.signInMadeSince(id, m.tok, m.seen);\n', '', 'a look asks the folder'), 'eng-looks');
const engOf = (to, why) => M.load(ENG, anchored(engText, 'if (is && is !== m.tok) {', `if (${to}) {`, why), why.replace(/\W+/g, '-'));
const EngUnread = engOf('is !== m.tok', 'what could not be read counts as another sign-in'), EngNever = engOf('false', 'no sign-in lifts'), EngEmpty = engOf('is && m.tok && is !== m.tok', 'one refused with nothing in its folder is never compared');

// ── ① signed in again ──
for (const be of ['codex', 'claude']) {
  const w = await world(be), before = w.now(); await refuse(w, be); const refused = w.now(); await w.signIn('A', 2);
  ck(`① ${be}: a member that serves is set aside when its sign-in is refused, and serves again as soon as another sign-in stands in its folder`, before === SERVES && refused === ASIDE && w.now() === SERVES, { before, refused, now: w.now() });
  await refuse(w, be); const again = w.now(); await w.signIn('A', 3);
  ck(`① ${be}: the new sign-in is refused too: it is set aside anew, against THAT sign-in, and the third one lifts it (the program's own refresh writes the same piece, and is told from no person's)`, again === ASIDE && w.now() === SERVES, { again, now: w.now() });
}
{ const w = await world('codex', { Am: AmClaudeOnly }); await refuse(w, 'codex'); await w.signIn('A', 2);
  ck('① RED CONTROL codex: with the mark read out of Claude\'s file alone (the release) the account that was signed in again is still told «refused»', w.now() === ASIDE, w.now()); }
{ const w = await world('claude', { E: EngNever }); await refuse(w, 'claude'); await w.signIn('A', 2);
  ck('① RED CONTROL claude: with no comparison at all it stays aside too', w.now() === ASIDE, w.now()); }

// ── ② refused with nothing in its folder ──
for (const be of ['codex', 'claude']) {
  const scene = async (E) => { const w = await world(be, { E }); w.am.setPoolTarget(w.P, w.id.A); await w.signIn('A', 0); const a = w.talk('A'); if (be === 'codex') await a.hears(ended('unauthorized')); else { w.eng.notePoolAuthFailure(a.s, a.sid, { status: 403, message: 'x' }); await tick(); } const at = w.now(); await w.signIn('A', 2); return [at === SERVES ? 'served' : 'aside', w.now() === SERVES ? 'served' : 'aside'].join(', then '); };
  const real = await scene(ENGINE), red = await scene(EngEmpty);
  ck(`② ${be}: one whose folder held no sign-in when it was refused comes back with the next one`, real === 'aside, then served', real);
  ck(`② RED CONTROL ${be}: where nothing is compared with «nothing», it waits out its ten minutes`, red === 'aside, then aside', red);
}

// ── ③ no other sign-in ──
const ACTS = {
  'the same one written anew': async (w) => { await later(5e3); await w.signIn('A', 1); },
  'caught half written': async (w) => { const f = w.fileOf('A'), whole = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, whole.slice(0, 40)); await tick(); w.now(); w.eng.noteSignedIn(w.id.A); fs.writeFileSync(f, whole); await tick(); },
  'away for a moment': async (w) => { const f = w.fileOf('A'); fs.renameSync(f, f + '.away'); await tick(); w.now(); w.eng.noteSignedIn(w.id.A); fs.renameSync(f + '.away', f); await tick(); },
};
for (const be of ['codex', 'claude']) {
  const scene = async (E) => { const out = []; for (const [name, act] of Object.entries(ACTS)) { const w = await world(be, { E }); await refuse(w, be); await act(w); if (w.now() !== ASIDE) out.push(name); now(); } return out.join(', ') || 'refused at each'; };
  const real = await scene(ENGINE), red = await scene(EngUnread);
  ck(`③ ${be}: the same sign-in stays refused — written anew with another date, its file caught half written, its file away for a moment`, real === 'refused at each', real);
  ck(`③ RED CONTROL ${be}: where what could not be read counts as another sign-in, the half-written file and the one that was away each lift the refusal of the one that was refused`, red === 'caught half written, away for a moment', red);
}
{ const w = await world('codex'); await w.signIn('A', 0); const out = w.am.signInMarkOf(w.id.A);
  const row = w.am._state.accounts.find((a) => a.id === w.id.A); await w.signIn('A', 4); const own = w.am.signInMarkOf(w.id.A); row.reloginAsk = { at: 1 }; const asks = w.am.signInMarkOf(w.id.A); delete row.reloginAsk;
  ck('③ a folder without the piece says nothing; nor does a row that asks whose sign-in it holds, while it asks', out === null && own === signInPrint(wordOf('A', 4)) && asks === null && w.am.signInMarkOf(w.id.A) === own && w.am.signInMarkOf('sub-nobody') === null, { out, own: own === signInPrint(wordOf('A', 4)), asks: asks === null }); }

// ── ④ no word: the ten minutes ──
{ const cx = harnessOf('codex').creds, word = cx.signInMark;
  try {
    cx.signInMark = null;
    const w = await world('codex'); await refuse(w, 'codex'); await w.signIn('A', 2); const at = [w.now()]; await later(9 * 60e3); at.push(w.now()); await later(60e3 + 5e3); at.push(w.now());
    ck('④ a harness that names no piece keeps the release\'s ten minutes: aside behind another sign-in, aside at nine, back past ten', at.join(' | ') === [ASIDE, ASIDE, SERVES].join(' | '), at);
  } finally { cx.signInMark = word; now(); } }

// ── ⑤ a look on what is known ──
{ const look = async (Am, E) => {
    const w = await world('codex', { Am, E }); await refuse(w, 'codex'); for (const k of [w.id.A, w.id.B]) w.am.displayRefresh(k); await w.am.displaySettled(); await tick();
    const l = KP.known(() => ({ members: w.am.poolMembers(w.P).length, mark: w.am.signInMarkOf(w.id.A), pass: w.eng.healthyPoolMembers(w.P).some((m) => m.id === w.id.A) })).value; await tick();
    return { members: l.members, mark: l.mark === null ? 'nothing' : 'a digest', pass: l.pass, after: w.now() };
  };
  const real = await look(AccountManager, ENGINE), red = await look(AmLooks, EngLooks);
  ck('⑤ a look on what the hub knows, where every token reads alike, is told nothing and takes no refusal down', real.members === 2 && real.mark === 'nothing' && real.pass === false && real.after === ASIDE, real);
  ck('⑤ RED CONTROL: read in a look as anywhere else, that one word passes for another sign-in, and the look lifts the refusal', red.members === 2 && red.mark === 'a digest' && red.after === SERVES, red); }

// ── ⑥ nothing of it is said ──
{ const secrets = [...words, ...words.map(tokenTieOf), ...words.map(signInPrint)], hits = (list) => list.filter((l) => secrets.some((x) => l.includes(x))).length;
  ck('⑥ no journal line and no event of this whole run names a sign-in or its digest, and the refusals were said', hits([...said, ...events]) === 0 && events.some((l) => l.includes('pool-member-auth-failed')) && words.length > 6, { told: hits([...said, ...events]), events: events.length, words: words.length });
  ck('⑥ …and what this reads finds one that is said', hits([`x ${words[0]} y`]) === 1 && hits([`x ${tokenTieOf(words[0])} y`]) === 1); }

// ── ⑦ every harness says its word ──
{ const pooled = listHarnesses().filter((h) => h.creds && (capsOf(h.id) || {}).pool), without = pooled.filter((h) => !('signInMark' in h.creds) || !(h.creds.signInMark === null || typeof h.creds.signInMark === 'function')).map((h) => h.id);
  const words7 = pooled.map((h) => `${h.id} ${typeof h.creds.signInMark === 'function' ? 'names it' : 'names none'}`).sort().join(', ');
  ck('⑦ every harness whose accounts can stand in a pool names the piece, or says that it has none', without.length === 0 && words7 === 'antigravity names none, claude names it, codex names it', { without, words7 });
  const odd = [undefined, null, {}, [], 'x', 0, { tokens: null }, { tokens: 'x' }, { claudeAiOauth: null }, { claudeAiOauth: { accessToken: '' } }];
  ck('⑦ …and a file of any other shape names nothing and throws nothing', pooled.filter((h) => h.creds.signInMark).every((h) => odd.every((o) => h.creds.signInMark(o) == null)), odd.length); }

// ── ⑧ one that cannot sign in at all ──
{ const w = await world('claude'); await refuse(w, 'claude'); fs.writeFileSync(w.fileOf('A'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0 } })); await tick(); const why = w.eng.gatherPlan(w.P, w.id.A).why;
  const x = await world('claude', { E: M.load(ENG, anchored(engText, "if (!out.ok && out.why !== 'pin-login-dead' && memberAuthFailed(memberId))", 'if (!out.ok && memberAuthFailed(memberId))', 'the refusal first'), 'refusal-first') }); await refuse(x, 'claude'); fs.writeFileSync(x.fileOf('A'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0 } })); await tick(); const red = x.eng.gatherPlan(x.P, x.id.A).why;
  ck('⑧ a member that was refused and whose sign-in is wiped by now is told «cannot sign in», for there only a sign-in helps, and not to wait ten minutes; RED: with the refusal asked first it is told to wait', why === 'pin-login-dead' && red === 'auth-failed', { why, red }); }

end('test-pool-signed-in-again');
