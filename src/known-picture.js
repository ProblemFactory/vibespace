'use strict';
/**
 * WHAT THE HUB KNOWS, ASKED AS ONE LOOK (B-54e3 c3a, 主开发 r15972 / r16118 / r17942, lane hub-loop-stalls).
 *
 * A look before a turn nobody typed asks who pays it, whether that account may pay, and whether it would bill beyond its plan: a pool link, a
 * sign-in file, a usage reading. Each is KEPT already by a keeper that reads it off the loop (src/pool-links-kept.js,
 * src/account-display-facts.js, src/usage-cache-folder.js). `known(fn)` runs the look with the readers it always had, in one synchronous
 * run, and src/run-reads.js — the door every one of those readers asks — hands each question HERE instead of to the disk:
 *   - THE FOLDER'S KEEPER ANSWERS, with the age of what it answers (src/kept-age.js). «Not there» is an answer, with its age.
 *   - WHAT IS NOT KNOWN IS NEVER AN ANSWER: a question no keeper answers, one it never read or could not read, and an answer older than
 *     MOST_MS throw, and are WRITTEN DOWN (`missing`). Readers catch their errors and answer «signed out», «no reading», «the pool's
 *     default»: so who asked judges by what is written down, before it looks at what `fn` answered.
 *   - NO DISK, NO EFFECT: nothing is laid into the run's own answers, no keeper learns anything from a look (RR.begunAt answers null in
 *     it), and `fn` is one synchronous run: one that hands back a promise is refused. The readers a look asks write nothing in it (step three):
 *     no account marked, lifted or written (usage-cache-write.js readReading), no stamp, no lapse and no removal's mark taken down
 *     (usage-pool-engine.js, accounts.js): RR.onPicture() tells them.
 * A look inside a look shares its answers; each hears of the questions asked while it ran, the inner one's told to both. But one that stands `apart` (a fact of somebody
 * else's, that this look goes on without) tells the outer one nothing of what it missed: it says so in its own answer.
 *
 * `decided(facts, act)` (row B-f8f8, 主开发 r18220) IS THE SECOND DOOR, FOR A DECISION THAT ACTS: a look may not write, and the pools' pass reads, moves and
 * reads again. So `facts` is a look that asks everything the pass will ask, and `act` is that pass, in the same step, on the answers of that look:
 *   - WHERE A FACT IS NOT KNOWN NOTHING IS DECIDED: { ran: false, missing }; who asked owes the decision and asks it when the files have answered off the
 *     loop. A file the disk refused by its own word (DISK_SAYS) is an answer, as it is to a reader of the disk: that account is not chosen;
 *   - `act` MAY WRITE. A write of this process under a kept folder drops the answers, and the keepers, told of it by who wrote, are asked again;
 *   - A QUESTION THE FACTS DID NOT NAME IS ASKED OF THE DISK, on the loop, and counted by kind (`decidedAsks`): a file never passes for «not there».
 *     What the pools' pass asks of the disk is none: test-pass-known counts the calls themselves;
 *   - A KEPT SIGN-IN TEXT HAS NO TOKEN IN IT: nothing compares one here; whether it is another one than before is the keeper's to say (`anotherSince`);
 *   - what a reader writes down as it reads (a lapse that is over, a stamp, a mark) stays with the readers of the disk, as in a look: the pools' round of
 *     thirty seconds is one. `known` inside `act` is a look as ever: strict, and it shares the answers.
 *
 * WHO KEEPS WHAT is said by `keeps(dir, what, answer)`, by the folder's owner where it is watched. `answer(kind, path)` →
 * { key, val, age } · { key, err, age } (the disk said so: ENOENT) · { key, unknown: why, code, age }. `key` names whose fact it is (an account, a
 * pool, «pool/conversation»), for the refusal and for its lift; a reading's may be a person's address (its file's name), so it is a word
 * for the journal only through the journal's own speller.
 *
 * WHAT LIES IN MEMORY AND IN NO FILE'S KEEPING (the slot record's rows, src/slot-transitions.js) says itself that it is not there: `miss`.
 *
 * ONE door of the product runs a look on it, the spend guard's (src/server/spend-guard.js, handed by the pool engine): over the facts of a turn nobody
 * typed (`factsOf`), and for whoever sends that turn and asks first whom it bills (`looked`). ONE decides on it, the pools' pass, whose own snapshot for the
 * device is a look too (src/server/usage-pool-engine.js); and a move looks so at the sign-in it has just read again (src/accounts.js `_signedInNow`). The accounts list SHOWS by one, who can start here, however old (`verdictsHere`). Class ENGINE. Gates: scripts/test-known-picture.mjs, scripts/test-spend-looks.mjs, scripts/test-pass-known.mjs.
 */
const path = require('path');
const RR = require('./run-reads.js');
const AGE = require('./kept-age.js');

const MOST_MS = 120e3;   // 主开发 r15972 (5), r17942: past it nothing is spent on a picture
const folders = new Map();   // a kept folder → { what, answer }
let open = null;   // the look that runs: { memo: Map «kind\0path» → the keeper's answer, scopes: [{ mostMs, ages, missing }] }; a decision: { memo, scopes: [], acts, again, mostMs }
/** the disk's own words of refusal: an answer, however often it is asked. A read that was given up (a deadline) or never made is none of them */
const DISK_SAYS = new Set(['EACCES', 'EPERM', 'EIO', 'ELOOP', 'ENOTDIR', 'EISDIR', 'EINVAL', 'ENAMETOOLONG']);
const diskSays = (code) => DISK_SAYS.has(code);
const byDisk = new Map();   // what → how many questions of a decision went to the disk, since the process began

/** `answer` keeps what lies under `dir`; the last to say so counts. → a hand that ends it */
function keeps(dir, what, answer) {
  const root = path.resolve(String(dir)), mine = { what, answer };
  folders.set(root, mine);
  return () => { if (folders.get(root) === mine) folders.delete(root); };
}
const keeperOf = (p) => { for (const [root, k] of folders) if (p.startsWith(root + path.sep) || p === root) return k; return null; };
const NOBODYS = Object.freeze({ key: null, unknown: 'no-keeper', code: null, age: null });
const notKnown = () => Object.assign(new Error('not known, or not lately enough'), { code: 'EUNKNOWN' });
/** written down in one look: what is not known. `at`: the file, for a suite: not listed, never said */
const lacks = (scope, a, at) => scope.missing.set(`${a.what}\0${a.key == null ? at : a.key}`, Object.freeze(Object.defineProperty({ what: a.what, key: a.key, why: a.unknown || 'old', code: a.code || null, age: a.age == null ? null : a.age }, 'at', { value: at })));

/** what the folder's keeper says of one question, asked once a look */
function kept(kind, at) {
  const k = `${kind}\0${at}`;
  let a = open.memo.get(k);
  if (!a) {
    const who = keeperOf(at); let said = null;
    try { said = who && who.answer(kind, at); } catch { said = null; }   // a keeper that fails knows nothing
    a = { what: who ? who.what : 'other', ...(said || NOBODYS) };
    open.memo.set(k, a);
  }
  return a;
}
/** one question of the look that runs (RR hands it over): the keeper's answer, or a throw */
function answer(kind, p) {
  const at = path.resolve(String(p)), a = kept(kind, at);
  for (const s of open.scopes) {
    const old = !a.unknown && !(a.age != null && a.age <= s.mostMs);
    if (a.unknown || old) lacks(s, a, at);
    else s.ages[a.what] = AGE.oldest(s.ages[a.what] || 0, a.age);
  }
  if (a.unknown || !(a.age != null && a.age <= Math.min(...open.scopes.map((s) => s.mostMs)))) throw notKnown();
  if ('err' in a) throw a.err;
  return a.val;
}

/** one question of a decision (`decided`): the answer its facts had, or the keeper's; else the disk's, by `fn`, RR's own road to it */
function serve(kind, p, fn = null) {
  const at = path.resolve(String(p)), again = open.again.some((r) => at === r || at.startsWith(r + path.sep)), k = `${kind}\0${at}`;
  const a = again ? open.memo.get(k) || { what: 'again', ...NOBODYS } : kept(kind, at);
  if (!a.unknown && a.age != null && a.age <= open.mostMs) { if ('err' in a) throw a.err; return a.val; }
  if (a.unknown && DISK_SAYS.has(a.code)) throw Object.assign(new Error('the disk refused it'), { code: a.code });
  if (!fn) throw notKnown();
  byDisk.set(a.what, (byDisk.get(a.what) || 0) + 1);
  const put = (r) => open.memo.set(k, { what: a.what, key: a.key, age: 0, ...r });
  let val; try { val = fn(); } catch (err) { put({ err }); throw err; }
  put({ val });
  return val;
}
serve.wrote = () => { if (open) open.memo.clear(); };
serve.again = (r) => { if (!open || !open.acts) return; open.again.push(r); for (const k of [...open.memo.keys()]) { const at = k.slice(k.indexOf('\0') + 1); if (at === r || at.startsWith(r + path.sep)) open.memo.delete(k); } };

/** does a look run, or a decision on one (who reads a folder by more than one file asks for what its keeper made of them) */
const running = () => !!open;
/** …a decision: what its facts did not have, the disk is asked for */
const acting = () => !!(open && open.acts);
/** a question that is no file's, put to the keeper of `p` by the look that runs (an account's sign-in as its harness parsed it: 'auth') */
function ask(kind, p) { if (!open) throw new TypeError('no look runs'); return (open.acts ? serve : answer)(kind, p); }
/** a fact no file's keeper has, told as not known by whoever holds it: written down in the look that runs, and thrown */
function miss(what, key, why) { if (!open) throw new TypeError('no look runs'); for (const s of open.scopes) lacks(s, { what, key, unknown: why }, what); throw notKnown(); }

/** RUN `fn` ON WHAT IS KNOWN. → { value, ages: { link, signIn, reading … }: the oldest of each kind it stood on, in ms, missing: [{ what, key, why:
 *  'never' | 'old' | the keeper's own word, code, age }] }. An error of `fn` is thrown, unless something is missing: then that is the answer */
function known(fn, { mostMs = MOST_MS, apart = false } = {}) {
  return look(fn, mostMs, open ? open.memo : new Map(), apart);
}
function look(fn, mostMs, memo, apart = false) {
  const scope = { mostMs, ages: {}, missing: new Map() }, outer = open;
  open = { memo, scopes: outer && !apart ? [...outer.scopes, scope] : [scope] };
  const was = RR.answeredBy(answer);
  let value, threw = null, failed = false;
  try { value = fn(); } catch (e) { failed = true; threw = e; } finally { open = outer; RR.answeredBy(was); }
  if (value && typeof value.then === 'function') { Promise.resolve(value).catch(() => { }); throw new TypeError('a look is one synchronous run: what it awaits would ask the disk'); }
  if (failed && !scope.missing.size) throw threw;
  return { value, ages: scope.ages, missing: [...scope.missing.values()] };
}

/** DECIDE ON WHAT IS KNOWN: `facts` asks, in one look, what `act` will ask; then `act`, in the same step, on those answers.
 *  → { ran: true, value } · { ran: false, missing: [as known's] }: `act` was not begun */
function decided(facts, act, { mostMs = MOST_MS } = {}) {
  if (open && !open.acts) throw new TypeError('a look decides nothing');
  const memo = open ? open.memo : new Map(), lacking = look(facts, mostMs, memo).missing.filter((m) => !DISK_SAYS.has(m.code));
  if (lacking.length) return { ran: false, missing: lacking };
  const outer = open;
  open = { memo, scopes: [], acts: true, again: outer ? outer.again : [], mostMs };
  const was = RR.answeredBy(serve);
  try { return { ran: true, value: act() }; } finally { open = outer; RR.answeredBy(was); }
}
/** how many questions of a decision went to the disk since the process began, by kind (a suite's, and the journal's) */
const decidedAsks = () => Object.fromEntries(byDisk);

module.exports = { known, decided, decidedAsks, keeps, running, acting, ask, miss, diskSays, MOST_MS };
