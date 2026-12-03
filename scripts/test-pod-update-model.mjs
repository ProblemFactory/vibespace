#!/usr/bin/env node
// test-pod-update-model — row B-079b, slice 1, unit U1 (主开发 r6762 / r6772; the delta of design round 2, r6791 / r6795): the PURE
// src/pod-update-model.js. FAST, in-process.
//
// THE CONTRACT the page lane (U4) and the round lane (U5) build on — the unit's ten lines 2 to 4, word for word in its line:
// §1 THE TARGET: closed sub-fields, bounded lengths; a named field of the wrong shape or over its cap is NO target (never trimmed
//    into a shorter sentence); a deadline that is not a real instant (the 30th of February, a 25th hour) is NO target (r6772 (2));
//    an unknown sub-field is dropped; THE ID IS THE GENERATION (r6791 (1): lower-case letters, digits, dot, dash, at most 40);
//    the image is optional (r6791 (2)). RED: a parser without the caps, without the real-instant rule, with round one's id.
// §2 THE ONE STATE TABLE noticeOf(facts), row by row, the first row that holds wins: «at the target» from the GENERATION only
//    (done), a pod whose release is not staged (not-placed), a pod with no generation — absent or MALFORMED, r6795 (1) — keeps
//    round one's behaviour; the image stamp is no fact; a paused target still asks (r6772 (d), r6795 (a)). RED: a table without
//    its kind row (law 1), without its not-placed row, one that judges from the image stamp.
// §3 THE READ's BODY viewOf(facts): «none» and «done» say nothing more (r6795 (b)); a drawn state carries the id, the image when
//    named, the reason in its languages, the deadline, the minutes, the contact — never the appFloor, the callerKey, the stamp,
//    the generation, the staged mark or a count.
// §4 THE REFUSALS: the closed list of ten codes, each its status and its English words.
// §5 THE FLAG FILE (law 3): one shape, 1 KiB at most, ASCII, strict per field, an unknown key refused; it names no release, no
//    version, no image and no value. RED: a flag reader that lets an unknown key through reads a planted image.
// §6 PURE (no file call, no socket, no clock of its own) and law 6 (the owner's text is never handed to the dictionary): a census
//    over the module's code. RED: the census reads a copy that hands the reason to t().
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };

const REL = 'src/pod-update-model.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const P = require(path.join(REPO, REL));
const M = mutantCopies('pum', REPO);
const mutant = (from, to, name) => M.load(REL, anchored(SRC, from, to, name), name);

// made-up names and values only (public repository): an id, an image version, a key of 32 made-up bytes
const KEY = Buffer.from(Array.from({ length: 32 }, (_, i) => (i * 7 + 3) % 256)).toString('base64');
const T0 = { id: '2026-12-a', image: '9.9.9', reason: { en: 'Security fixes in the system image.', zh: '系统镜像的安全修复。', ja: 'システムイメージのセキュリティ修正。' }, deadline: '2026-12-08T00:00:00Z', paused: false, appFloor: '2.400.0', minutes: 4, contact: 'the fleet help channel', callerKey: KEY };
const withT = (o) => ({ ...T0, ...o });
const without = (k) => { const o = { ...T0 }; delete o[k]; return o; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ch = (code) => String.fromCharCode(code);

// ═══ §1 THE TARGET ═══════════════════════════════════════════════════════
console.log('§1 the target: closed sub-fields, bounded lengths — a malformed object is NO target');
{
  const t = P.parseTarget(T0);
  ok(t && same(Object.keys(t), ['id', 'image', 'reason', 'deadline', 'paused', 'appFloor', 'minutes', 'contact', 'callerKey']) && same(t, T0), 'a whole made-up target parses to itself, its keys in the contract\'s order', t);
  ok(Object.isFrozen(t) && Object.isFrozen(t.reason), 'the parsed target and its reason are frozen');
  const bare = P.parseTarget({ id: 'x', image: '1.0.0', reason: { en: 'Why.' }, deadline: '2026-12-08T00:00:00Z', paused: true });
  ok(bare && same(Object.keys(bare), ['id', 'image', 'reason', 'deadline', 'paused']) && same(Object.keys(bare.reason), ['en']), 'the four optional fields (appFloor, minutes, contact, callerKey) and zh / ja are absent when not named', bare);
  ok(same(P.parseTarget(P.parseTarget(T0)), P.parseTarget(T0)), 'parsing a parsed target answers the same target (the merge hands parsed values on)');
  const extra = P.parseTarget({ ...T0, extra: 'x', note: { a: 1 }, reason: { ...T0.reason, fr: 'Corrections.' } });
  ok(extra && !('extra' in extra) && !('note' in extra) && !('fr' in extra.reason) && same(extra, P.parseTarget(T0)), 'an unknown sub-field is DROPPED (the target, and a language outside en / zh / ja in the reason)', extra);
  const nulls = [];
  const no = (v, why) => { if (P.parseTarget(v) !== null) nulls.push(why); };
  for (const k of ['id', 'reason', 'deadline', 'paused']) no(without(k), `missing ${k}`);
  for (const bad of [null, undefined, 'x', 3, [], [T0]]) no(bad, `top level ${JSON.stringify(bad)}`);
  no(withT({ reason: { zh: '原因。' } }), 'reason without en');
  for (const id of ['', '-a', '.a', 'a.', 'a-', 'a b', 'a/b', 'a_b', 'Release_A', '2026-12-A', 'a'.repeat(41), 7, 'é']) no(withT({ id }), `id ${JSON.stringify(id)}`);
  for (const image of ['dev', 'DEV', 'Dev', '', 'a/b', 'a:b', '-1', 'a'.repeat(65), 9]) no(withT({ image }), `image ${JSON.stringify(image)}`);
  for (const en of ['', '   ', 'x'.repeat(301), 'a' + ch(10) + 'b', 'a' + ch(0) + 'b', 'a' + ch(0x7f) + 'b', 'a' + ch(0x2028) + 'b', 'a' + ch(0x202e) + 'b', 'a' + ch(0x2066) + 'b', 'a' + ch(0xfeff) + 'b', 5, null]) no(withT({ reason: { en } }), `reason.en ${JSON.stringify(en).slice(0, 30)}`);
  no(withT({ reason: { en: 'ok', zh: 5 } }), 'reason.zh a number');
  no(withT({ reason: { en: 'ok', ja: '理'.repeat(301) } }), 'reason.ja 301 characters');
  no(withT({ reason: 'Security fixes.' }), 'reason a string, not an object');
  for (const paused of ['false', 0, null, 1]) no(withT({ paused }), `paused ${JSON.stringify(paused)}`);
  for (const appFloor of ['v2.400.0', '2.400', '2.400.0.1', 2, '', null]) no(withT({ appFloor }), `appFloor ${JSON.stringify(appFloor)}`);
  for (const minutes of [0, 121, 4.5, '4', -1, null]) no(withT({ minutes }), `minutes ${JSON.stringify(minutes)}`);
  for (const contact of ['', 'c'.repeat(121), 'a' + ch(13) + 'b', 7, null]) no(withT({ contact }), `contact ${JSON.stringify(contact).slice(0, 30)}`);
  for (const callerKey of [KEY.slice(1), KEY + '=', KEY.slice(0, 42) + 'B=', 'x', 7, null]) no(withT({ callerKey }), `callerKey ${JSON.stringify(callerKey)}`);
  ok(nulls.length === 0, 'each named field of the wrong shape, missing where required, or over its cap ⇒ NO target (null) — the id is the GENERATION: lower-case letters, digits, dot and dash, at most 40, a letter or digit at each end (r6791 (1))', nulls);
  ok(['a', '9', '2026-12-a', 'r1.2-b', 'a'.repeat(40)].every((id) => P.parseTarget(withT({ id }))) && P.idOf('2026-12-a') === '2026-12-a' && P.idOf('Release_A') === null && P.idOf(7) === null, 'ids of the generation\'s pattern hold (one character, 40 characters, dots and dashes inside); idOf answers an id or null');
  const noImage = P.parseTarget(without('image'));
  ok(noImage && !('image' in noImage) && same(Object.keys(noImage), ['id', 'reason', 'deadline', 'paused', 'appFloor', 'minutes', 'contact', 'callerKey']), 'the image is OPTIONAL (r6791 (2)): a target without one parses, the key absent', noImage);
  const oldId = mutant('const ID_RE = /^[a-z0-9](?:[a-z0-9.-]{0,38}[a-z0-9])?$/;', 'const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;', 'the-old-id-pattern');
  ok(oldId.parseTarget(withT({ id: 'Release_A' })) !== null, 'RED control: round one\'s id pattern takes «Release_A» — no env or chart value (the rows above bite)');
  ok(P.parseTarget(withT({ id: 'a'.repeat(40), image: 'b'.repeat(64), minutes: 1 })) && P.parseTarget(withT({ minutes: 120, contact: 'c'.repeat(120) })), 'the edges hold: a 40-character id, a 64-character image, 1 and 120 minutes, a 120-character contact');
  const cjk = '修'.repeat(300);
  ok(P.parseTarget(withT({ reason: { en: 'e'.repeat(300), zh: cjk, ja: cjk } })) && P.parseTarget(withT({ reason: { en: '😀'.repeat(300) } })), 'a reason of 300 CHARACTERS a language holds (code points: Chinese, Japanese, a character outside the basic plane)');
  const markup = '<img src=x onerror=alert(1)> & {{x}}';
  ok(P.parseTarget(withT({ reason: { en: markup } })).reason.en === markup, 'markup in the reason is kept as the same STRING — the model never parses it (the page draws it as text only)');
  const caps = P.parseTarget(withT({ reason: { en: 'x'.repeat(301) } }));
  ok(caps === null, 'NEVER TRIMMED: a 301-character reason is no target at all, never a 300-character sentence', caps);
  const capMut = mutant('points(s) <= max', 'true', 'no-caps');
  ok(capMut.parseTarget(withT({ reason: { en: 'x'.repeat(301) } })) !== null && capMut.parseTarget(withT({ contact: 'c'.repeat(121) })) !== null, 'RED control: a parser without the caps takes a 301-character reason and a 121-character contact (the rows above bite)');
}

console.log('§1b the deadline is a REAL instant (r6772 (2))');
{
  const good = ['2026-12-08T00:00:00Z', '2028-02-29T12:00:00Z', '2000-02-29T00:00:00Z', '2026-12-31T23:59:59Z', '2026-04-30T00:00:00Z'];
  const bad = ['2026-02-30T00:00:00Z', '2026-12-08T25:00:00Z', '2026-12-08T24:00:00Z', '2026-12-08T00:60:00Z', '2026-12-08T00:00:60Z', '2027-02-29T00:00:00Z', '2100-02-29T00:00:00Z', '2026-04-31T00:00:00Z', '2026-13-01T00:00:00Z', '2026-00-10T00:00:00Z', '2026-12-00T00:00:00Z', '2026-12-08T00:00:00', '2026-12-08 00:00:00Z', '2026-12-08T00:00:00.000Z', '2026-12-08T00:00:00+01:00', '2026-12-08', '1969-12-31T23:59:59Z', 1796084974445, null];
  ok(good.every((d) => P.parseTarget(withT({ deadline: d }))), 'real instants hold: a leap day of a leap year (2028, 2000), the last second of a day, the 30th of April', good.filter((d) => !P.parseTarget(withT({ deadline: d }))));
  ok(bad.every((d) => P.parseTarget(withT({ deadline: d })) === null), 'NO target: the 30th of February, a 25th hour, a 24th hour, a 60th minute or second, the 29th of February 2027 and 2100, the 31st of April, month 13 or 0, day 0, no Z, a space, milliseconds, an offset, a date alone, before 1970, a number', bad.filter((d) => P.parseTarget(withT({ deadline: d })) !== null));
  const dayMut = mutant('d <= daysIn(y, mo) && h <= 23', 'd <= 31 && h <= 24', 'no-real-instant');
  ok(dayMut.parseTarget(withT({ deadline: '2026-02-30T00:00:00Z' })) !== null && dayMut.parseTarget(withT({ deadline: '2026-12-08T24:00:00Z' })) !== null, 'RED control: a parser without the real-instant rule takes the 30th of February and a 24th hour');
}

// ═══ §2 THE ONE STATE TABLE ══════════════════════════════════════════════
console.log('§2 noticeOf: the one state table (r6791 / r6795), the first row that holds wins');
// a pod BUILT on the road from an older generation, its release staged with this target: the press is offered
const F = { kind: 'cluster', target: T0, generation: '2026-11-z', staged: T0.id, app: '2.400.0', store: 'read', wish: null, firstShownAt: { targetId: T0.id, at: 1000 } };
const at = (o) => P.noticeOf({ ...F, ...o });
const is = (n, state, variant = null) => n && n.state === state && n.variant === variant;
const WISH = { targetId: T0.id, by: 'person', at: 5 };
{
  ok(is(at({}), 'asked'), 'built from an older generation, staged with this target, no wish ⇒ asked');
  ok(is(at({ kind: 'local' }), 'none') && is(at({ kind: undefined }), 'none') && is(at({ kind: 'Cluster' }), 'none'), 'row 1: an instance not of the cluster kind ⇒ none (law 1)');
  ok(is(at({ target: null }), 'none') && is(at({ target: withT({ deadline: '2026-02-30T00:00:00Z' }) }), 'none') && is(at({ target: 'x' }), 'none') && is(at({ target: withT({ id: 'Release_A' }) }), 'none'), 'row 2: no target, or a malformed one (an id outside the generation\'s pattern among them) ⇒ none');
  ok(is(at({ store: 'unread' }), 'none') && is(at({ store: undefined }), 'none'), 'row 3: the store unread ⇒ none');
  ok(is(at({ generation: T0.id }), 'done') && is(at({ generation: T0.id, wish: WISH }), 'done') && is(at({ generation: T0.id, staged: null }), 'done') && is(at({ generation: T0.id, app: '0.0.1' }), 'done'), 'row 4: the generation equals the target\'s id ⇒ done — with a wish, with no staged mark, under the floor: AT THE TARGET from the generation ONLY');
  ok(is(at({ staged: null }), 'not-placed') && is(at({ staged: '2026-11-z' }), 'not-placed') && is(at({ staged: 'Release_A' }), 'not-placed') && is(at({ staged: null, wish: WISH }), 'not-placed') && is(at({ staged: null, app: '0.0.1' }), 'not-placed'), 'row 5: a generation stands and the staged mark is absent, another id or malformed ⇒ not-placed (drawn, no button) — before app-first and a wish');
  const roundOne = [null, undefined, '', 'Release_A', 'BAD_VALUE', '-a', 7, { id: T0.id }];
  ok(roundOne.every((g) => is(at({ generation: g, staged: null }), 'asked') && is(at({ generation: g, staged: '2026-11-z' }), 'asked') && is(at({ generation: g, wish: WISH }), 'waiting', 'by-hand')), 'NO generation — absent, empty or MALFORMED (a planted bad value, r6795 (1)) — is never «another»: round one\'s behaviour, asked / waiting whatever the staged mark says', roundOne.filter((g) => !is(at({ generation: g, staged: null }), 'asked')));
  ok(is(at({ stamp: T0.image }), 'asked') && is(at({ stamp: null, generation: null }), 'asked') && is(at({ stamp: 'dev' }), 'asked') && is(at({ stamp: '9.9.8', generation: T0.id }), 'done'), 'the image stamp is NO fact: equal to the target\'s image, unknown or «dev», it moves nothing (r6791 (2))');
  ok(is(at({ app: '2.399.9' }), 'app-first') && is(at({ app: '1.999.999' }), 'app-first') && is(at({ app: '2.400.0' }), 'asked') && is(at({ app: '10.0.0', target: withT({ appFloor: '9.0.0' }) }), 'asked') && is(at({ app: '2.400.1' }), 'asked'), 'row 6: an app below the floor ⇒ app-first; at or above ⇒ on (10.0.0 is above 9.0.0)');
  ok(is(at({ app: 'garbled' }), 'app-first') && is(at({ app: undefined }), 'app-first') && is(at({ app: 'garbled', target: without('appFloor') }), 'asked') && is(at({ app: '2.399.9', wish: WISH }), 'app-first'), 'row 6: an app of no known shape is below every floor; no floor asks nothing of it; app-first before a standing wish');
  ok(is(at({ wish: WISH }), 'waiting', 'by-hand') && is(at({ wish: WISH, target: withT({ paused: true }) }), 'waiting', 'paused'), 'row 7: a person\'s wish for this id ⇒ waiting, by-hand — paused while the target is paused');
  // U7 (主开发 r7872): a QUIET wish for this id is the quiet road's «restart allowed» — waiting, variant quiet (restated: it read asked before U7)
  ok(is(at({ wish: { targetId: '2026-11-z', by: 'person', at: 5 } }), 'asked') && is(at({ wish: { targetId: T0.id, by: 'quiet', at: 5 } }), 'waiting', 'quiet') && is(at({ wish: 'yes' }), 'asked'), 'row 7 holds only for THIS id (a person\'s wish waits by its variant; a quiet wish waits as quiet — U7)');
  ok(is(at({ target: withT({ paused: true }) }), 'asked'), 'row 8: a paused target still ASKS (r6772 (d), r6795 (a): while paused nothing starts; a consent is kept)');
  ok(is(at({ kind: 'local', generation: T0.id }), 'none') && is(at({ store: 'unread', generation: T0.id }), 'none') && is(P.noticeOf(null), 'none') && is(P.noticeOf('x'), 'none'), 'the first row that holds wins: a local box at the generation, an unread store at it, no facts ⇒ none');
  const seen = new Set();
  let n = 0;
  for (const kind of ['cluster', 'local']) for (const target of [T0, null, withT({ paused: true }), without('appFloor')]) for (const generation of [null, '2026-11-z', T0.id, 'BAD_VALUE'])
    for (const staged of [T0.id, null, '2026-11-z']) for (const app of ['2.400.0', '2.0.0', 'x']) for (const store of ['read', 'unread']) for (const wish of [null, WISH, { targetId: 'b', by: 'person', at: 1 }]) {
      const v = P.noticeOf({ kind, target, generation, staged, app, store, wish }); n++;
      seen.add(`${v.state}/${v.variant}`);
      if (!P.STATES.includes(v.state) || (v.variant !== null && !P.VARIANTS.includes(v.variant))) seen.add('OUTSIDE ' + JSON.stringify(v));
    }
  ok(n === 1728 && same([...seen].sort(), ['app-first/null', 'asked/null', 'done/null', 'none/null', 'not-placed/null', 'waiting/by-hand', 'waiting/paused']), `a sweep of ${n} fact combinations answers exactly the six states and two variants`, [...seen]);
  ok(same(P.STATES, ['none', 'app-first', 'asked', 'waiting', 'not-placed', 'done', 'overdue', 'announced']) && same(P.RESERVED_STATES, ['restarting', 'failed'])   /* U7: overdue and announced are LIVE */ && P.STATES.every((x) => !P.RESERVED_STATES.includes(x)) && Object.isFrozen(P.STATES), 'STATES is closed (six); the reserved names of the later units stand apart, never produced here');
  const noKind = mutant("  if (f.kind !== 'cluster') return NONE;\n", '', 'no-kind-row');
  ok(is(noKind.noticeOf({ ...F, kind: 'local' }), 'asked'), 'RED control (law 1): a table without its kind row draws «asked» on a box of another kind');
  const unplaced = mutant("  if (generation !== null && idOf(f.staged) !== t.id) return Object.freeze({ state: 'not-placed', variant: null });\n", '', 'no-not-placed-row');
  ok(is(unplaced.noticeOf({ ...F, staged: null }), 'asked'), 'RED control: a table without its not-placed row draws «asked» — a button — on a pod whose release is not staged');
  const byImage = mutant("  if (f.store !== 'read') return NONE;\n", "  if (f.store !== 'read') return NONE;\n  if (f.stamp === t.image) return NONE;\n", 'judges-from-the-image');
  ok(is(byImage.noticeOf({ ...F, stamp: T0.image }), 'none'), 'RED control: a table that judges «at the target» from the image stamp says none where the generation differs (the leg above bites)');
}

// ═══ §3 THE READ's BODY ══════════════════════════════════════════════════
console.log('§3 viewOf: the read\'s body (GET /api/pod-update and the pod-update push)');
{
  for (const o of [{ kind: 'local' }, { target: null }, { store: 'unread' }]) ok(same(P.viewOf({ ...F, ...o }), { ok: true, state: 'none' }), `none says nothing more: ${JSON.stringify(o)} ⇒ {ok: true, state: 'none'}`);
  ok(same(P.viewOf({ ...F, generation: T0.id }), { ok: true, state: 'done' }) && same(P.viewOf({ ...F, generation: T0.id, wish: WISH }), { ok: true, state: 'done' }), 'done says nothing more (r6795 (b)) ⇒ {ok: true, state: \'done\'}');
  const v = P.viewOf({ ...F, stamp: '9.9.8' });
  ok(same(Object.keys(v), ['ok', 'state', 'variant', 'target', 'wish', 'firstShownAt', 'quietRoad']) && v.state === 'asked' && v.variant === null && v.wish === null && v.firstShownAt === 1000 && v.quietRoad && v.quietRoad.byItself === false && Number.isSafeInteger(v.quietRoad.openAt) && P.viewOf({ ...F, stamp: '9.9.8', road: 'call' }).quietRoad.byItself === true, 'asked: {ok, state, variant: null, target, wish: null, firstShownAt, quietRoad {openAt, byItself}} (U7: when the road opens and whether it can go by itself — what the promise may say; by itself only on a pod with the release road)', v);
  ok(same(Object.keys(v.target), ['id', 'image', 'reason', 'deadline', 'minutes', 'contact']) && same(v.target.reason, T0.reason) && v.target.minutes === 4 && v.target.contact === T0.contact, 'the target the page draws: the id, the image (named here), the reason in its languages, the deadline, the minutes, the contact', v.target);
  const text = JSON.stringify(v);
  ok(!text.includes('appFloor') && !text.includes('2.400.0') && !text.includes(KEY) && !text.includes('callerKey') && !text.includes('9.9.8') && !text.includes('2026-11-z') && !text.includes('generation') && !text.includes('staged'), 'never the appFloor, the callerKey, the stamp, the generation or the staged mark', text);
  const np = P.viewOf({ ...F, staged: null, target: without('image') });
  ok(np.state === 'not-placed' && np.variant === null && !('image' in np.target) && np.target.id === T0.id, 'not-placed is drawn with the same body; an image the target does not name is absent', np);
  const npStamp = P.viewOf({ ...F, staged: 'another-id' });
  ok(npStamp.state === 'not-placed' && npStamp.firstShownAt === null && P.viewOf(F).firstShownAt === 1000, 'not-placed says NO stamp, even one recorded while the notice asked (the contract: always null in not-placed; r6903): the same facts staged say it', npStamp);
  const stampAny = mutant("  const firstShownAt = n.state !== 'not-placed' && isObj(s)", '  const firstShownAt = isObj(s)', 'stamp-in-not-placed');
  ok(stampAny.viewOf({ ...F, staged: 'another-id' }).firstShownAt === 1000, 'RED control: a body that hands the stamp in every drawn state says it in not-placed (the leg above bites)');
  const w = P.viewOf({ ...F, wish: { targetId: T0.id, by: 'person', at: 4242 } });
  ok(w.state === 'waiting' && w.variant === 'by-hand' && same(w.wish, { by: 'person', at: 4242 }), 'waiting: the wish as {by: person, at}', w);
  ok(P.viewOf({ ...F, firstShownAt: { targetId: 'other', at: 5 } }).firstShownAt === null && P.viewOf({ ...F, app: '1.0.0' }).state === 'app-first', 'a first-shown stamp of another id is not this one\'s; app-first is drawn with the same body');
  const lean = P.viewOf({ ...F, target: without('minutes') });
  ok(!('minutes' in lean.target) && !('contact' in P.viewOf({ ...F, target: without('contact') }).target), 'an optional field the target does not name is absent from the body');
  v.target.reason.en = 'changed'; v.target.id = 'changed';
  ok(P.viewOf(F).target.reason.en === T0.reason.en && P.parseTarget(T0).id === T0.id, 'the body is a fresh object: changing it changes no target');
}

// ═══ §4 THE REFUSALS ═════════════════════════════════════════════════════
console.log('§4 the presses\' refusals: a closed list, each its status and words');
{
  const want = { bearer: 403, 'not-the-page': 403, none: 409, 'not-the-target': 409, 'app-first': 409, 'not-placed': 409, 'already-there': 409, 'store-unread': 503, 'not-written': 503, 'bad-request': 400 };
  ok(same(Object.fromEntries(Object.entries(P.REFUSALS).map(([k, r]) => [k, r.status])), want) && Object.isFrozen(P.REFUSALS), 'the ten codes and their statuses, as the contract lists them (r6791: + not-placed, already-there)', P.REFUSALS);
  const words = Object.values(P.REFUSALS).map((r) => r.words);
  ok(words.every((s) => typeof s === 'string' && s.length <= 120 && /^[A-Z]/.test(s) && /\.$/.test(s)) && new Set(words).size === words.length, 'each code its own English sentence (the page words it by code)');
  // the words joined from pieces, as test-pronoun-census holds them (a whole word here would count this file)
  const PRONOUN_RE = new RegExp('\\b(?:' + [['h', 'e'], ['h', 'im'], ['h', 'is'], ['sh', 'e'], ['h', 'er'], ['h', 'ers']].map((x) => x.join('')).join('|') + ')\\b', 'i');
  ok(words.every((s) => !PRONOUN_RE.test(s)), 'no gendered pronoun of a person in the words');
  const r = P.refusalOf('not-the-target', { target: T0.id });
  ok(r.status === 409 && same(r.body, { ok: false, code: 'not-the-target', error: P.REFUSALS['not-the-target'].words, target: T0.id }), 'refusalOf: {status, body: {ok: false, code, error, …extra}}', r);
  let threw = null; try { P.refusalOf('teapot'); } catch (e) { threw = e; }
  ok(threw instanceof TypeError, 'a code outside the list is a programming error (thrown), never answered');
}

// ═══ §5 THE FLAG FILE ════════════════════════════════════════════════════
console.log('§5 the flag file (law 3): one shape, capped, strict — it names no release, version, image or value');
{
  const FL = { v: 1, targetId: T0.id, firstShownAt: 1000, wish: { by: 'person', at: 2000 } };
  const bytes = P.flagBytes(FL);
  ok(bytes === '{"v":1,"targetId":"2026-12-a","firstShownAt":1000,"wish":{"by":"person","at":2000}}\n', 'flagBytes: one line, a fixed key order', bytes);
  ok(same(P.parseFlag(bytes), FL) && Object.isFrozen(P.parseFlag(bytes)), 'the round trip: the flag the hub writes is the flag the round reads');
  const full = { v: 1, targetId: T0.id, firstShownAt: null, wish: { by: 'quiet', at: 3, nowAnyway: true }, laterUntil: 9, doneAt: null, doneBy: 'person' };
  ok(same(P.parseFlag(P.flagBytes(full)), full) && same(P.parseFlag(P.flagBytes({ v: 1, targetId: 'x', firstShownAt: 5, wish: null })), { v: 1, targetId: 'x', firstShownAt: 5, wish: null }), 'the slice 2 and 3 fields read (laterUntil, nowAnyway, doneAt, doneBy); a null wish');
  const refused = [];
  const no = (text, why) => { if (P.parseFlag(text) !== null) refused.push(why); };
  const j = (o) => JSON.stringify(o);
  no(j({ ...FL, image: '9.9.9' }), 'an image key');
  no(j({ ...FL, release: 'r' }), 'a release key');
  no(j({ ...FL, wish: { ...FL.wish, image: '9.9.9' } }), 'an image inside the wish');
  no(j({ ...FL, v: 2 }), 'v 2');
  no(j({ ...FL, targetId: 'a b' }), 'a targetId of another shape');
  no(j({ ...FL, targetId: 'Release_A' }), 'a targetId outside the generation\'s pattern');
  no(j({ ...FL, targetId: undefined }), 'no targetId');
  no(j({ ...FL, firstShownAt: -1 }), 'a negative time');
  no(j({ ...FL, firstShownAt: 1.5 }), 'a fractional time');
  no(j({ ...FL, firstShownAt: '1000' }), 'a time as a string');
  no(j({ ...FL, wish: { by: 'robot', at: 1 } }), 'a wish by another');
  no(j({ ...FL, wish: { by: 'person' } }), 'a wish with no time');
  no(j({ ...FL, wish: { by: 'person', at: 1, nowAnyway: 'yes' } }), 'nowAnyway a string');
  no(j({ ...FL, wish: 'yes' }), 'a wish string');
  no(j({ ...FL, doneBy: 'x' }), 'doneBy another');
  no(j({ ...FL, laterUntil: 'soon' }), 'laterUntil a word');
  no(j([FL]), 'an array');
  no('{"v":1,', 'not JSON');
  no(j({ ...FL, targetId: '2026-12-a' }).replace('2026', '２０２６'), 'not ASCII');
  no(j({ ...FL }) + ' '.repeat(1100), 'over 1 KiB');
  no(42, 'not text');
  ok(refused.length === 0, 'parseFlag refuses: an image, release or unknown key (also inside the wish), another version, a field of another shape, an array, not JSON, not ASCII, over 1 KiB', refused);
  let threw = 0;
  for (const bad of [{ ...FL, image: '9.9.9' }, { ...FL, v: 2 }, { ...FL, wish: { by: 'x', at: 1 } }, null]) { try { P.flagBytes(bad); } catch (e) { if (e instanceof TypeError) threw++; } }
  ok(threw === 4, 'flagBytes refuses to write a flag of another shape (an image key among them): a programming error, never written');
  const open = mutant('if (!isObj(o) || Object.keys(o).some((k) => !FLAG_KEYS.includes(k))) return null;', 'if (!isObj(o)) return null;', 'flag-any-key');
  const leaked = open.parseFlag(j({ ...FL, image: '9.9.9' }));
  ok(leaked !== null, 'RED control: a flag reader that lets an unknown key through reads a flag carrying a planted image (the refusal above bites)', leaked);
}

// ═══ §6 PURE + LAW 6 ═════════════════════════════════════════════════════
console.log('§6 PURE (no file call, no socket, no clock of its own) and the owner\'s text never handed to the dictionary');
const codeOf = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const census = (src) => {
  const code = codeOf(src);
  const found = [];
  for (const [what, re] of [['require', /\brequire\s*\(/], ['import', /\bimport\b/], ['process', /\bprocess\./], ['a clock', /\bDate\.now\b|\bnew Date\s*\(\s*\)|\bperformance\.now\b|\bhrtime\b/], ['a timer', /\bset(?:Timeout|Interval|Immediate)\b/], ['a socket', /\bfetch\s*\(|\bWebSocket\b|\bXMLHttpRequest\b/], ['the dictionary', /(?:^|[^\w.])t\s*\(|\btr\s*\(|\btc\s*\(|\bi18n\b|\bdictionary\b/]]) if (re.test(code)) found.push(what);
  return found;
};
{
  const found = census(SRC);
  ok(found.length === 0, 'the module\'s code holds no require, import, process, clock, timer, socket or dictionary call', found);
  const handed = mutant('    reason[l] = v.reason[l];\n', '    reason[l] = t(v.reason[l]);\n', 'reason-through-t');
  const mutSrc = fs.readFileSync(M.files[M.files.length - 1], 'utf8');
  ok(census(mutSrc).includes('the dictionary') && typeof handed.parseTarget === 'function', 'RED control (law 6): the census reads a copy that hands the reason to t() and names «the dictionary»', census(mutSrc));
  const arch = fs.readFileSync(path.join(REPO, 'scripts/test-architecture.mjs'), 'utf8');
  ok(/\n\s*'src\/pod-update-model\.js', \/\/ /.test(arch), 'the module stands in test-architecture\'s PURE list (that suite holds it to «imports nothing but pure»)');
  const PL = require(path.join(REPO, 'src/preset-layers.js'));
  ok(PL.FLEET_FIELDS.includes('podUpdate') && same(PL.parseFleet({ podUpdate: T0 }).podUpdate, P.parseTarget(T0)), 'the fleet field reads through THIS parser (src/preset-layers.js — its legs are test-cluster-presets §7)');
}

// ═══ §7 THE ROAD (unit K2) ═══════════════════════════════════════════════
console.log('§7 THE ROAD (unit K2, 主开发 r6837 / r6876): parseRoad, goOf, the release field, the codes held equal to the wire');
{
  const W = require(path.join(REPO, 'src/pod-release-wire.js'));
  const KEY = Buffer.alloc(32, 5).toString('base64');
  const good = ['http://release.rollout.svc:8080', 'https://release.example.test', 'http://10.0.0.7:9000/', 'http://[fd00::7]:8080'];
  ok(good.every((url) => { const r = P.parseRoad({ url, key: KEY }); return r && r.url === url && r.key === KEY && Object.isFrozen(r) && Object.keys(r).join() === 'url,key'; }), 'parseRoad: an http(s) ORIGIN as written (a trailing slash allowed) and a key of KEY_RE — frozen, these keys only', good.map((url) => P.parseRoad({ url, key: KEY })));
  const bad = [
    ['a user part', 'http://u:p@release.example.test'], ['a path', 'http://release.example.test/v1'], ['a query', 'http://release.example.test/?a=1'], ['a fragment', 'http://release.example.test/#a'],
    ['another scheme', 'ftp://release.example.test'], ['an upper-case host (not written back as it stands)', 'http://Release.example.test'], ['the default port written', 'http://release.example.test:80'],
    ['a space before it', ' http://release.example.test'], ['over 200 characters', 'http://' + 'a'.repeat(190) + '.example.test'], ['not a URL', 'release'], ['a number', 7],
  ];
  const leaks = bad.filter(([, url]) => P.parseRoad({ url, key: KEY }) !== null).map(([w]) => w);
  ok(leaks.length === 0, `a road of another shape is NO road, never trimmed (${bad.length} shapes)`, leaks);
  ok([KEY.slice(1), KEY.slice(0, 42) + 'B=', '', null].every((key) => P.parseRoad({ url: good[0], key }) === null) && P.parseRoad(null) === null && P.parseRoad('x') === null && same(P.parseRoad({ url: good[0], key: KEY, extra: 1 }), { url: good[0], key: KEY }), 'a key outside KEY_RE is no road; a non-object is none; an unknown sub-field is dropped');
  ok(P.KEY_RE.source === W.KEY_RE.source && same(P.RELEASE_CODES, W.REPLY_CODES) && W.REPLY_STATES.every((x) => P.RELEASE_STATES.includes(x)), 'the key pattern and the codes are held EQUAL to the wire\'s (copied, not required: the page\'s bundle carries no wire); every reply state is a release state');
  const F0 = { ...F, wish: { targetId: T0.id, by: 'person', at: 1000 } };
  ok(P.goOf(F0, 1000) === true && P.goOf(F0, 1000 + P.GO_MS - 1) === true && P.goOf(F0, 1000 + P.GO_MS) === 'late' && P.goOf(F0, 999) === 'late', 'goOf: a person\'s wish under ten minutes old goes; at ten minutes (or a wish from the future) it is late');
  ok(P.goOf({ ...F0, wish: { ...F0.wish, by: 'quiet' } }, 1000) === false && P.goOf({ ...F0, wish: { ...F0.wish, targetId: 'other' } }, 1000) === false && P.goOf({ ...F0, wish: null }, 1000) === false && P.goOf({ ...F0, target: null }, 1000) === false && P.goOf(F0, '1000') === false,
    'goOf: a quiet wish waits for U7 (false); another target\'s wish, no wish, no target, a clock that is not a number: false');
  const REL = { targetId: T0.id, state: 'held', at: 2000 };
  const wv = P.viewOf({ ...F0, road: 'call', release: REL });
  ok(wv.state === 'waiting' && same(wv.release, { state: 'held', at: 2000 }), 'the body gains release {state, at} on a pod with the road, in waiting, for this target', wv);
  const absent = [P.viewOf({ ...F0, release: REL }), P.viewOf({ ...F0, road: 'call', release: { ...REL, targetId: 'other' } }), P.viewOf({ ...F, road: 'call', release: REL }), P.viewOf({ ...F0, road: 'call', release: { ...REL, state: 'restarted' } }), P.viewOf({ ...F0, road: 'call', release: null })];
  ok(absent.every((v) => !('release' in v)), 'no release field without the road, for another target, outside waiting, with a state outside the list, or with none', absent);
  ok(same(P.viewOf({ ...F0, road: 'call', release: { ...REL, state: 'refused', code: 'paused' } }).release, { state: 'refused', code: 'paused', at: 2000 }) && same(P.viewOf({ ...F0, road: 'call', release: { ...REL, state: 'refused', code: 'nope' } }).release, { state: 'refused', at: 2000 }) && same(P.viewOf({ ...F0, road: 'call', release: { ...REL, code: 'paused' } }).release, { state: 'held', at: 2000 }),
    'a code only with refused, and only one of the closed codes');
  ok(same(P.noticeOf({ ...F0, road: 'call', release: REL }), P.noticeOf(F0)) && same(Object.keys(P.viewOf(F0)), ['ok', 'state', 'variant', 'target', 'wish', 'firstShownAt']), 'noticeOf reads neither road nor release; the contract\'s body is unchanged where the road is absent');
  ok(P.RELEASE_STATES.every((x) => typeof P.RELEASE_WORDS[x] === 'string' && P.RELEASE_WORDS[x].length > 0) && Object.keys(P.RELEASE_WORDS).length === P.RELEASE_STATES.length, 'every release state has its English words (the page words them by state, K6)');
  const loose = mutant('  return Object.freeze({ url: v.url, key: v.key });', '  return { url: v.url, key: v.key };', 'unfrozen-road');
  ok(!Object.isFrozen(loose.parseRoad({ url: good[0], key: KEY })), 'RED control: an unfrozen road could be changed by any reader of the shared merge (the frozen leg above bites)');
  const anyPod = mutant("  if (facts.road === 'call' && n.state === 'waiting' && isObj(r)", "  if (n.state === 'waiting' && isObj(r)", 'release-without-road');
  ok('release' in anyPod.viewOf({ ...F0, release: REL }), 'RED control: a body that drops the road check says a release on a pod without one (the absent leg above bites)');
}

for (const row of copiesCensus(M.files, M.dir, REPO, { minCopies: 11 })) ok(row.pass, row.name, row.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
