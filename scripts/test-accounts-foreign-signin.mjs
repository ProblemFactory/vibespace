#!/usr/bin/env node
// test-accounts-foreign-signin — B-574d family (4) (lane lg-store-writes, 主开发 r18304 / r18361 / r18363; the second half of test-accounts-landing's section F): A SIGN-IN THAT IS NOT KNOWN TO BE THE ROW'S OWN IS
// SPENT BY NOBODY. «Sign in again» on a row may bring another account's sign-in, or one nobody can tell. Till that one has its own row, or the question about it stands on this row with the sign-in set aside,
// it sits in this row's folder; where the storage refuses, it stays there. The row is marked (src/accounts.js `_leaves`), and the pool's list, a start, a fold and a merge leave it alone.
// FAST, in process: the real AccountManager and the real judge over lives of their own (scripts/lib/accounts-lives.mjs): the press, the CLI's two files, the helper's word, the page's polls.
//   A. another account's sign-in: its new row's write held, refused, let go; the person who comes back.
//   B. a sign-in nobody proved: its question not saved, or its sign-in not set aside.
//   C. the mark's ends, each alone; what the row was does not grow old under it; the same other account added at its own door; a merge at its turn.
//   D. the page's polls.
// Run: node scripts/test-accounts-foreign-signin.mjs
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { livesOf, poolsOf, signInsOf } from './lib/accounts-lives.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const kit = livesOf('accounts-foreign-signin'), { F0, KEY, MUT, mutant, AccountManager, AURSRC, AUR, ROUTES, hush, turn, until, held, doorOf, counted, stop } = kit;
const { PERSON, OTHER, live, wrong, refused, mends, HOW } = signInsOf(kit, poolsOf(kit));

console.log('A. another account\'s sign-in');
{
  // A SIGN-IN MADE ON A ROW THAT TURNS OUT TO BE ANOTHER ACCOUNT'S, by the real road and the real judge: the press, the CLI's two files, the helper's word, then the page's polls
  const split = async (AM) => { const x = await wrong(AM); x.L.S.holdUntil(F0); const p = x.poll(), stood = await held(x.L), mid = { stood, ...x.sees() }; x.L.S.unhold(F0); return { before: x.before, mid, outcome: await p, after: x.sees(), who: x.who(), marks: (x.am._leaving || new Map()).size }; };
  const r = await split(AccountManager);
  ok(r.before.offered && r.mid.stood && r.mid.file && !r.mid.offered && !r.mid.member && r.mid.why === 'leaving' && r.mid.start === 'account_leaving' && r.outcome === 'split' && !r.after.file && r.who === null && r.after.why !== 'leaving' && r.after.start !== 'account_leaving' && r.marks === 0, 'A another account\'s sign-in in a row\'s folder, its new row\'s write held: this row is refused by name; landed, the sign-in moved and the row is signed out as before', r);
  // the storage refusing: the sign-in stays, so does the refusal; the page's next poll judges it by the same facts, and a new press of the person's own is judged against what this row was
  const again = async (AM) => { const x = await refused(AM); mends(x); const next = await x.poll(); return { outcome: x.outcome, after: x.after, next, last: x.sees(), rows: x.am._state.accounts.filter((a) => a.name === OTHER).length }; };
  const own = async (AM, how) => { const x = await refused(AM); await HOW[how](x); const second = await x.press(null), mid = x.sees(); mends(x); live(x.am.subDir(x.id), PERSON); x.word('success', second); return { fresh: second !== x.first, start: mid.start, outcome: await x.poll(), last: x.sees(), who: x.who() }; };
  // …and a judgement that has lost what the row was, and whose question cannot be saved either: nothing was proved, so the refusal stays
  const unproved = async (AM) => { const x = await refused(AM); x.am._reloginBefore.delete(x.id); const outcome = await x.poll(), after = x.sees(); mends(x); return { outcome, after }; };
  const a = await again(AccountManager), u = await unproved(AccountManager), o = { atOnce: await own(AccountManager, 'atOnce'), later: await own(AccountManager, 'later'), cancelled: await own(AccountManager, 'cancelled') };
  ok(a.outcome === 'not-durable' && a.after.file && !a.after.offered && a.after.start === 'account_leaving' && a.next === 'split' && a.rows === 1 && !a.last.file && a.last.why !== 'leaving', 'A …the storage refusing: that sign-in stays in the folder and so does the refusal; the page\'s next poll makes the new row and moves it out', a);
  ok(Object.values(o).every((v) => v.fresh && v.start === 'account_leaving' && v.outcome === 'same' && v.last.offered && v.last.start === 'started' && v.who === PERSON), 'A …and the person who signs in again on this row has it back, at once, half an hour later or after a press broken off: judged against what the row was, not against the other account\'s sign-in', o);
  ok(u.outcome === 'refused' && u.after.file && !u.after.offered && u.after.start === 'account_leaving', 'A …and a poll that knows nothing of the row any more, its question refused by the storage too, leaves the refusal where it is', u);
  const NO = mutant('no-mark-elsewhere', ["    this._leaves(id, 'elsewhere', kept);\n", '']), rx = await split(NO), fx = await refused(NO);
  ok(rx.mid.offered && rx.mid.start === 'started' && fx.after.offered, 'RED CONTROL (no mark): the pool and a start spend the other account while the write is out, and after it was refused', { mid: rx.mid, after: fx.after });
  const ax = await again(mutant('before-forgotten', ['    catch (e) { if (kept) (this._reloginBefore ||= new Map()).set(id, kept); this._notify(); throw e; }', '    catch (e) { this._notify(); throw e; }']));
  ok(ax.next === 'ask', 'RED CONTROL (what the row was before is forgotten with the refused landing): the next poll cannot tell the sign-in any more, and asks', { next: ax.next });
  const FOLDER = mutant('before-of-the-folder', ["own = mark ? mark.before || { record: null, unknown: true } : null;", 'own = null;']), ox = { atOnce: await own(FOLDER, 'atOnce'), later: await own(FOLDER, 'later'), cancelled: await own(FOLDER, 'cancelled') };
  const ux = await unproved(mutant('mark-off-first', ['    const be = this._acctBackend(a), creds = this._credsOf(be), src = this.subDir(id);\n    let afterAuth', '    this._stays(id); const be = this._acctBackend(a), creds = this._credsOf(be), src = this.subDir(id);\n    let afterAuth'], ['unasked(); delete a.reloginAsk; this._save();', 'delete a.reloginAsk; this._save();']));
  ok(ux.outcome === 'refused' && ux.after.offered && ux.after.start === 'started', 'RED CONTROL (the mark taken off as the judgement begins, none put on at its end): a question that cannot be saved leaves the other account\'s sign-in to the pool', ux);
  ok(Object.values(ox).every((v) => v.outcome !== 'same' && !v.last.offered), 'RED CONTROL (the new press takes the folder\'s sign-in for this row\'s own): the person who comes back is turned out of the row', ox);
}
console.log('B. a sign-in nobody proved');
const asks = (x) => x.am.get(x.id).reloginAsk || null, pressed = (x) => hush(() => x.am.landed(x.am.beginningRelogin(x.id)));
const known = async (x) => { live(x.am.subDir(x.id), PERSON); const f = path.join(x.am.subDir(x.id), '.claude.json'), c = JSON.parse(fs.readFileSync(f, 'utf8')); delete c.oauthAccount.organizationUuid; fs.writeFileSync(f, JSON.stringify(c)); };   // this row's address, no organization named: nobody can tell
{
  // A SIGN-IN NOBODY PROVED (主开发 r18361) whose question cannot be asked, the storage refusing it or its hold refusing the sign-in: it stays in the folder, and nothing starts on it
  const HELD = (x) => path.join(x.am.subDir(x.id), '.vibespace-relogin-held');
  const KIND = { known, late: HOW.later, nobody: async (x) => { x.am._reloginBefore.delete(x.id); fs.rmSync(path.join(x.am.subDir(x.id), '.vibespace-login-status.json')); } };   // what the row was: past its time; never told to this hub
  const unasked = async (AM, kind, by) => { const x = await wrong(AM, { durableMs: 300 }); await KIND[kind](x); if (by === 'disk') x.L.S.failOn(F0, true); else fs.writeFileSync(HELD(x), 'a file where the hold would go');
    const outcome = await x.poll(), after = { ...x.sees(), how: x.am.leavingOf(x.id), asks: !!asks(x) }; if (by === 'disk') mends(x); else fs.rmSync(HELD(x)); return Object.assign(x, { outcome, after }); };
  const signsIn = async (x, as) => { const b = await pressed(x); live(x.am.subDir(x.id), as); x.word('success', b.attempt); return x.poll(); };
  const out = (v) => v.outcome === 'refused' && v.after.file && !v.after.asks && !v.after.offered && !v.after.member && v.after.start === 'account_leaving' && v.after.why === 'leaving' && v.after.how === 'unproven', shown = (x) => ({ outcome: x.outcome, after: x.after });
  const each = {}; for (const kind of Object.keys(KIND)) for (const by of ['disk', 'hold']) each[`${kind}, ${by}`] = await unasked(AccountManager, kind, by);
  ok(Object.values(each).every(out), 'B a sign-in nobody proved, its question not saved or its sign-in not set aside: refused, it stays in the folder, and the pool and a start refuse the row by name', Object.fromEntries(Object.entries(each).map(([k, x]) => [k, shown(x)])));
  // the next press judges that sign-in first: now the question can be asked, and its answer gives the row back
  const askedAgain = async (x) => { const b = await pressed(x), q = asks(x), mid = { b, asks: !!q, lost: !!(q && q.lost), marks: x.am._leaving.size, file: x.sees().file, start: x.sees().start }; const ans = await hush(() => x.am.landed(x.am.answeringRelogin(x.id, 'same'))); return { mid, ans: ans.outcome, last: x.sees() }; };
  const q = { disk: await askedAgain(each['known, disk']), hold: await askedAgain(each['known, hold']) };
  ok(Object.values(q).every((v) => v.mid.b === 'ask-open' && v.mid.asks && !v.mid.lost && v.mid.marks === 0 && !v.mid.file && v.mid.start !== 'started' && v.ans === 'same' && v.last.offered && v.last.start === 'started'), 'B …the person presses «sign in again» once the storage takes writes: the question stands on the row, with the sign-in set aside; answered, the row is itself again', q);
  // a sign-in made after it is judged against what the row was: its own comes back, another account's leaves, and where nobody knows what it was the person is asked, never told «the same»
  const l1 = each['late, disk'], l2 = each['late, hold'], n1 = each['nobody, disk'], n2 = each['nobody, hold']; delete n2.am.get(n2.id).loginTie; if (n2.am._loginTies) n2.am._loginTies.delete(n2.id);
  const mine = { outcome: await signsIn(l1, PERSON), ...l1.sees() }, theirs = { outcome: await signsIn(l2, OTHER), ...l2.sees() }, nobody = { outcome: await signsIn(n1, OTHER), lost: !!(asks(n1) || {}).lost, ...n1.sees() }; await pressed(n2); const tied = n2.am._hasTie(n2.id);
  ok(mine.outcome === 'same' && mine.offered && mine.start === 'started' && theirs.outcome === 'split' && !theirs.file && theirs.why !== 'leaving' && nobody.outcome === 'ask' && nobody.lost && !nobody.file && !tied, 'B …and a new sign-in is judged against what the row was: its own comes back, another account\'s gets its own row, one whose row nobody knew is asked about; the unproven one ties nothing', { mine, theirs, nobody, tied });
  const NOMARK = mutant('no-mark-unproven', ['unasked(); delete a.reloginAsk; this._save();', 'delete a.reloginAsk; this._save();'], ['      if (!moved) unasked();\n', '']), bare = [await unasked(NOMARK, 'known', 'disk'), await unasked(NOMARK, 'nobody', 'hold')];
  ok(bare.every((x) => x.outcome === 'refused' && x.after.offered && x.after.start === 'started'), 'RED CONTROL (no mark, as the release): the pool and a start spend the sign-in nobody proved', bare.map(shown));
  const nx = await unasked(mutant('not-known-forgotten', ['mark.before || { record: null, unknown: true }', 'mark.before || { record: null }']), 'nobody', 'disk'), adopted = await signsIn(nx, OTHER);
  ok(adopted === 'same' && nx.sees().offered, 'RED CONTROL (that nobody knows what the row was is forgotten): the other account\'s next sign-in is taken for this row\'s own, with no question', { adopted });
  const tx = await unasked(mutant('ties-the-unproven', ['if (!own && !this._hasTie(id))', 'if (!this._hasTie(id))']), 'nobody', 'disk'); delete tx.am.get(tx.id).loginTie; if (tx.am._loginTies) tx.am._loginTies.delete(tx.id); await pressed(tx);
  ok(tx.am._hasTie(tx.id), 'RED CONTROL (the press takes its proof from the folder as it is): the unproven sign-in becomes the row\'s own proof');
  // the question taken back while its write is out: the mark is there before the question goes
  const takenBack = async (AM) => { const x = await wrong(AM); await KIND.known(x); x.am._moveLogin = () => { x.L.S.clearApplied(F0); x.L.S.holdUntil(F0); return 0; }; const p = x.poll(), stood = await held(x.L), mid = { stood, asks: !!asks(x), ...x.sees() }; x.L.S.unhold(F0); return { mid, outcome: await p }; };
  const tb = await takenBack(AccountManager), tbx = await takenBack(NOMARK);
  ok(tb.mid.stood && !tb.mid.asks && tb.mid.file && !tb.mid.offered && tb.mid.start === 'account_leaving' && tb.outcome === 'refused' && tbx.mid.stood && tbx.mid.start === 'started', 'B …while the question is taken back, its write held: nothing starts in between either (RED, no mark: a start does)', { tb, tbx });
}
console.log('C. how a mark ends, and what stays away from it');
{
  /** another row that is signed in as `email`: the product's own sign-in, proved */
  const rowFor = (x, email) => hush(() => { const id = x.am.createSubscription({ name: 'Row of ' + email.split('@')[0] }).id; live(x.am.subDir(id), email); x.am.finalizeSubscription(id); return id; });
  // THE THREE ENDS that are not a new row's: the question asked, the sign-in moved to its own account's row, a sign-in that is this row's own
  const ends = {
    'the question asked, its sign-in set aside': { cut: ['      this._stays(id);\n      this._displaySeed(a);   // B-360d: this folder just changed', '      this._displaySeed(a);   // B-360d: this folder just changed'], says: 'ask', run: async (x) => { await known(x); x.L.S.failOn(F0, true); await x.poll(); const how = x.am.leavingOf(x.id); mends(x); return { how, outcome: await x.poll() }; } },
    'the sign-in moved to its own account\'s row': { cut: ['      this._stays(id);\n      if (vouched) this._noteLoginTie(other.id', '      if (vouched) this._noteLoginTie(other.id'], says: 'moved', run: async (x) => { x.L.S.failOn(F0, true); await x.poll(); const how = x.am.leavingOf(x.id); mends(x); rowFor(x, OTHER); await x.am.persisted(); return { how, outcome: await x.poll() }; } },
    'a sign-in that is the row\'s own': { cut: ["    if (verdict === 'same') this._stays(id);", "    if (verdict === 'same') ;"], says: 'same', run: async (x) => { x.L.S.failOn(F0, true); await x.poll(); const how = x.am.leavingOf(x.id), b = await x.press(null); mends(x); live(x.am.subDir(x.id), PERSON); x.word('success', b); return { how, outcome: await x.poll() }; } },
  };
  for (const [name, e] of Object.entries(ends)) { const go = async (AM) => { const x = await wrong(AM, { durableMs: 300 }), r = await e.run(x); return { ...r, last: x.am.leavingOf(x.id), start: x.sees().start }; }, r = await go(AccountManager), rx = await go(mutant('end-' + e.says, e.cut));
    ok(!!r.how && r.outcome === e.says && r.last === null && r.start !== 'account_leaving', `C the mark ends with ${name}`, r); ok(!!rx.how && rx.outcome === e.says && !!rx.last && rx.start === 'account_leaving', `RED CONTROL (it does not): ${name}, and the row is refused for good`, rx); }
  // a move that moved nothing is no such end: the other account's sign-in is still here
  const stuck = async (AM) => { const x = await wrong(AM); rowFor(x, OTHER); await x.am.persisted(); const mv = x.am._moveLogin; x.am._moveLogin = () => 0; const outcome = await x.poll(), after = { how: x.am.leavingOf(x.id), ...x.sees() }; x.am._moveLogin = mv; return { outcome, after, next: await x.poll(), last: x.am.leavingOf(x.id), who: x.who() }; };
  const s = await stuck(AccountManager), sx = await stuck(mutant('stuck-not-marked', ["{ this._leaves(id, 'elsewhere', kept); if (kept) (this._reloginBefore", '{ if (kept) (this._reloginBefore']));
  ok(s.outcome === 'refused' && s.after.how === 'elsewhere' && s.after.file && !s.after.offered && s.after.start === 'account_leaving' && s.next === 'moved' && s.last === null && s.who === null, 'C another account\'s sign-in that could not be moved to its row: said, the row is refused, and the next try moves it', s);
  ok(sx.after.file && sx.after.offered && sx.after.start === 'started', 'RED CONTROL (not marked): the pool and a start spend it', sx.after);
  // WHAT THE ROW WAS DOES NOT GROW OLD UNDER ITS MARK: judged half an hour later by the row's word alone, a sign-in of the same address in another organization would pass for its own
  const aged = async (AM) => { const x = await wrong(AM, { durableMs: 300 }); hush(() => x.am.setEmail(x.id, PERSON)); await x.am.persisted(); await known(x); x.L.S.failOn(F0, true); const first = await x.poll(); mends(x); x.am._reloginBefore.get(x.id).at = 0; const later = await x.poll(); return { first, later, lost: !!(asks(x) || {}).lost, ...x.sees() }; };
  const g = await aged(AccountManager), gx = await aged(mutant('grows-old', ['&& ((this._leaving && this._leaving.get(id)) || {}).before !== kept);', ');']));
  ok(g.first === 'refused' && g.later === 'ask' && !g.lost && !g.file && !g.offered, 'C half an hour later the same sign-in is judged by what the row was: the person is asked', g);
  ok(gx.first === 'refused' && gx.later === 'same' && gx.offered, 'RED CONTROL (it grows old): that sign-in is taken for the row\'s own, with no question', gx);
  // THE SAME OTHER ACCOUNT ADDED AT ITS OWN DOOR while this row shows its address: two rows, and this one keeps its mark
  const FIN = '/api/accounts/subscription/:id/finalize', SEARCH = MUT.load(AURSRC, anchored(ROUTES, ' && oauthUsageAccount(x) && !accounts.leavingOf?.(x.id))', ' && oauthUsageAccount(x))', 'the search as it is'), 'fold-search');
  const MERGES = ["    if (leavingHow(this, fromId) || leavingHow(this, intoId)) throw", '    if (false) throw'];
  const added = async (AM, mod) => { const x = await refused(AM); mends(x); const id = hush(() => x.am.createSubscription({ name: 'New one' }).id); live(x.am.subDir(id), OTHER); await x.am.persisted(); const res = doorOf(x.am, 'post', FIN, { mod })({ params: { id } }); await until(() => !!res.sent);
    const mid = { code: res.statusCode, merged: res.sent.merged === true, blocked: typeof res.sent.mergeBlocked === 'string', both: !!x.am.get(id) && !!x.am.get(x.id), how: x.am.leavingOf(x.id), start: x.sees().start }; return { mid, own: await x.press(PERSON).then(() => x.poll()), last: x.sees().start }; };
  const a = await added(AccountManager, AUR), at = await added(AccountManager, SEARCH), ax = await added(mutant('merge-not-asked', MERGES), SEARCH), two = (v) => v.mid.code === 200 && !v.mid.merged && v.mid.both && v.mid.how === 'elsewhere' && v.mid.start === 'account_leaving' && v.own === 'same' && v.last === 'started';
  ok(two(a) && !a.mid.blocked, 'C a refused landing, then the same other account added at its own door: two rows, the first still refused, and its own sign-in gives it back', a);
  ok(two(at) && at.mid.blocked, 'C …also where the search finds the row: the merge refuses it by name', at);
  ok(ax.mid.merged && !ax.mid.both, 'RED CONTROL (neither asks): the new account is folded into the row that only shows its address', ax.mid);
  // marked while the merge waits for its turn: refused there, both rows stand
  const late = async (AM) => { const x = await wrong(AM); await x.press(PERSON); await x.poll(); const id = hush(() => x.am.createSubscription({ name: 'New one' }).id); live(x.am.subDir(id), PERSON); await x.am.persisted(); x.L.S.clearApplied(F0); x.L.S.holdUntil(F0);
    const other = hush(() => x.am.landed(x.am.adding({ name: 'Typed key', key: KEY('r') }))), stood = await held(x.L), c = counted(x.am), res = doorOf(x.am, 'post', FIN)({ params: { id } }); await until(() => c.n > 0); x.am._leaves(x.id, 'unproven'); x.L.S.unhold(F0); await other; await until(() => !!res.sent);
    return { stood, code: res.statusCode, merged: res.sent.merged === true, blocked: res.sent.mergeBlocked || null, both: !!x.am.get(id) && !!x.am.get(x.id), how: x.am.leavingOf(x.id) }; };
  const l = await late(AccountManager), lx = await late(mutant('merge-at-its-turn', MERGES));
  ok(l.stood && l.code === 200 && !l.merged && /they stay two/.test(l.blocked || '') && l.both && l.how === 'unproven', 'C a row marked while a merge into it waits for its turn: the merge is refused by name and both rows stand', l);
  ok(lx.stood && lx.merged && !lx.both, 'RED CONTROL (not asked at its turn): the other row goes', lx);
}
console.log('D. the page\'s polls');
{
  // the door: the page asks every 3 s, a landing may take up to a minute
  const FINR = '/api/accounts/:id/relogin-finalize', polls = async (mod) => { const x = await wrong(AccountManager), c = counted(x.am), end = doorOf(x.am, 'post', FINR, { mod }); x.L.S.holdUntil(F0); const one = end({ params: { id: x.id } }), stood = await held(x.L), two = end({ params: { id: x.id } }); await turn();
    const mid = { stood, one: one.sent, two: two.sent && two.sent.outcome, acts: c.n }; x.L.S.unhold(F0); await until(() => !!one.sent && !!two.sent); const three = end({ params: { id: x.id } }); await until(() => !!three.sent); return { mid, one: one.sent.outcome, three: three.sent.outcome, acts: c.n }; };
  const d = await polls(AUR), dx = await polls(MUT.load(AURSRC, anchored(ROUTES, 'if (judging.has(row)) return', 'if (false) return', 'every poll an act'), 'every-poll-an-act'));
  ok(d.mid.stood && d.mid.one === null && d.mid.two === 'pending' && d.mid.acts === 1 && d.one === 'split' && d.three === 'pending' && d.acts === 2, 'D the page\'s next poll while the first one\'s landing is out hears «pending» at once and queues nothing; the first carries the answer, and the row can be asked again behind it', d);
  ok(dx.mid.two === null && dx.mid.acts === 2, 'RED CONTROL (every poll an act): it waits behind the landing too, one more every 3 s', dx);
}
stop();
report('test-accounts-foreign-signin');
