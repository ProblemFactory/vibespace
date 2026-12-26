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
 * A look inside a look shares its answers; each hears of the questions asked while it ran, the inner one's told to both.
 *
 * WHO KEEPS WHAT is said by `keeps(dir, what, answer)`, by the folder's owner where it is watched. `answer(kind, path)` →
 * { key, val, age } · { key, err, age } (the disk said so: ENOENT) · { key, unknown: why, code, age }. `key` names whose fact it is (an account, a
 * pool, «pool/conversation»), for the refusal and for its lift; a reading's may be a person's address (its file's name), so it is a word
 * for the journal only through the journal's own speller.
 *
 * WHAT LIES IN MEMORY AND IN NO FILE'S KEEPING (the slot record's rows, src/slot-transitions.js) says itself that it is not there: `miss`.
 *
 * ONE door of the product runs a look on it, the spend guard's (src/server/spend-guard.js, handed by the pool engine): over the facts of a turn nobody
 * typed (`factsOf`), and for whoever sends that turn and asks first whom it bills (`looked`). Class ENGINE. Gates: scripts/test-known-picture.mjs, scripts/test-spend-looks.mjs.
 */
const path = require('path');
const RR = require('./run-reads.js');
const AGE = require('./kept-age.js');

const MOST_MS = 120e3;   // 主开发 r15972 (5), r17942: past it nothing is spent on a picture
const folders = new Map();   // a kept folder → { what, answer }
let open = null;   // the look that runs: { memo: Map «kind\0path» → the keeper's answer, scopes: [{ mostMs, ages, missing }] }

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

/** one question of the look that runs (RR hands it over): the keeper's answer, or a throw */
function answer(kind, p) {
  const at = path.resolve(String(p)), k = `${kind}\0${at}`;
  let a = open.memo.get(k);
  if (!a) {
    const who = keeperOf(at); let said = null;
    try { said = who && who.answer(kind, at); } catch { said = null; }   // a keeper that fails knows nothing
    a = { what: who ? who.what : 'other', ...(said || NOBODYS) };
    open.memo.set(k, a);
  }
  for (const s of open.scopes) {
    const old = !a.unknown && !(a.age != null && a.age <= s.mostMs);
    if (a.unknown || old) lacks(s, a, at);
    else s.ages[a.what] = AGE.oldest(s.ages[a.what] || 0, a.age);
  }
  if (a.unknown || !(a.age != null && a.age <= Math.min(...open.scopes.map((s) => s.mostMs)))) throw notKnown();
  if ('err' in a) throw a.err;
  return a.val;
}

/** does a look run (who reads a folder by more than one file asks for what its keeper made of them) */
const running = () => !!open;
/** a question that is no file's, put to the keeper of `p` by the look that runs (an account's sign-in as its harness parsed it: 'auth') */
function ask(kind, p) { if (!open) throw new TypeError('no look runs'); return answer(kind, p); }
/** a fact no file's keeper has, told as not known by whoever holds it: written down in the look that runs, and thrown */
function miss(what, key, why) { if (!open) throw new TypeError('no look runs'); for (const s of open.scopes) lacks(s, { what, key, unknown: why }, what); throw notKnown(); }

/** RUN `fn` ON WHAT IS KNOWN. → { value, ages: { link, signIn, reading … }: the oldest of each kind it stood on, in ms, missing: [{ what, key, why:
 *  'never' | 'old' | the keeper's own word, code, age }] }. An error of `fn` is thrown, unless something is missing: then that is the answer */
function known(fn, { mostMs = MOST_MS } = {}) {
  const scope = { mostMs, ages: {}, missing: new Map() }, outer = open;
  open = { memo: outer ? outer.memo : new Map(), scopes: outer ? [...outer.scopes, scope] : [scope] };
  const was = RR.answeredBy(answer);
  let value, threw = null, failed = false;
  try { value = fn(); } catch (e) { failed = true; threw = e; } finally { open = outer; RR.answeredBy(was); }
  if (value && typeof value.then === 'function') { Promise.resolve(value).catch(() => { }); throw new TypeError('a look is one synchronous run: what it awaits would ask the disk'); }
  if (failed && !scope.missing.size) throw threw;
  return { value, ages: scope.ages, missing: [...scope.missing.values()] };
}

module.exports = { known, keeps, running, ask, miss, MOST_MS };
