#!/usr/bin/env node
// test-trail-truth — THE BOOK OF DECISIONS AND ITS ANSWERS AGAINST A TRUTH KEPT BESIDE THEM: whoever did an act, and when, is written down here too, by nobody's code but this file's, and each answer is held against it. The gate of every change of src/trail.js, src/server/trail-worker.js, src/server/why.js and of what writes the book.
//   ① names, PURE: six hundred made-up lives of each of four kinds: keys that name one to three conversations, whose ids change in any order, are given to another conversation later, and were a window's name at first. Of every key that stands: the line that gave it, and the next start of a hub finds nothing
//   ② plays over the real doors and stores (scripts/lib/why-world.mjs): made-up people give, share, take back, join, leave, lead, clear and go on under another id, in any order. At every tenth act every key that stands is asked after, after EACH act every question of everybody: each step of the answer is an act that was done to that key, by that one, between its beginning and its end, and names nobody else; an answer that turned names the act that turned it. Then the next start finds nothing
//   ③ scenes: one for each answer that once named somebody, or a time, or «it stands» or «it never did» wrongly; each with its RED copy, the code without its cure
// The lives, a play and a scene are a process each (`--lives`, `--play <seed>`, `--scene <name>`), three at a time (scripts/lib/plays.mjs). In which mode a conversation runs: test-trail-modes-truth. Run: node scripts/test-trail-truth.mjs  (one of them alone: the same with its flag, and it says what it did)
import { anchored } from './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { dice, parts } from './lib/plays.mjs';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), J = JSON.stringify, same = (a, b) => J(a) === J(b), [HOW, WHAT, MORE] = process.argv.slice(2);
const M = mutantCopies('trail-truth', ROOT), cutOf = (file, from, to, tag) => M.load(file, anchored(fs.readFileSync(path.join(ROOT, file), 'utf8'), from, to, tag), tag);

// ── ① ──
/** lives of four conversations → how many answers were asked for and how many were wrong, and in how many lives a start would write a line that is not true. `again`: an id that was given away is opened as a conversation of its own, up to so often · `windows`: each begins under its window's name */
function lives(T, seed, { again = 0, windows = false, n: N = 300 } = {}) {
  const four = [0, 1, 2, 3], ALL = four.flatMap((a) => [`own ${a}`, `led ${a}`, ...four.filter((b) => b !== a).flatMap((b) => [`share ${a} ${b}`, ...four.filter((c) => c !== a && c !== b).map((c) => `right ${a} ${b} ${c}`)])]);
  const r = dice(seed), { K } = T, P = { kind: 'person', id: 'local' }, out = { asked: 0, wrong: 0, lives: 0, first: null };
  for (let i = 0; i < N; i++) {
    const lines = [], free = [], truth = new Map(); let n = 0, fresh = 0, left = again; const id = () => `${windows && !r(2) ? 'webui:w' : 'c'}${i}-${++fresh}`, who = [0, 1, 2, 3].map(() => id()), line = (raw) => { lines.push(T.lineOf({ n: ++n, at: n, by: P, ...raw })); return n; };
    const key = (g) => { const [kind, a, b, c] = g.split(' '); return kind === 'own' ? K.mode(who[a]) : kind === 'share' ? K.grant('exit', 'h:run', `member:T1 ${who[a]} ${who[b]}`) : kind === 'right' ? K.right('T1', 'end', who[a], who[b], who[c]) : K.right('T1', 'end', 'lead', who[a], 'team'); };
    /** a key given another value, or taken (`to` null) → the number of its line */
    const says = (g, had, on) => { const kind = g.split(' ')[0], to = on ? (kind === 'own' ? { mode: `m${n}` } : kind === 'share' ? { until: n + 1 } : { pass: !(had && had.v.pass) }) : null; return { v: to, n: line({ act: kind === 'own' ? 'mode' : kind === 'share' ? 'grant' : 'group', sets: [{ k: key(g), from: had ? had.v : null, to }] }) }; };
    for (let s = 0, steps = 8 + r(14); s < steps; s++) {
      const what = r(10);
      if (what < 4) { const w = r(4), to = id(); line({ act: 'renamed', by: { kind: 'hub', id: 'id-change' }, sets: [{ from: who[w], to }] }); free.push(who[w]); who[w] = to; continue; }
      if (what === 4 && left > 0 && free.length) {   // (whoever it was is gone with what it had, and one of the old ids begins anew)
        left--; const w = r(4); for (const [g] of [...truth]) if (g.split(' ').slice(1).includes(String(w))) { says(g, truth.get(g), false); truth.delete(g); } who[w] = free.splice(r(free.length), 1)[0]; continue;
      }
      const g = r.of(['own', 'share', 'share', 'right', 'led']) + ' ' + [0, 1, 2, 3].sort(() => r(3) - 1).slice(0, 3).join(' '), is = g.startsWith('own') || g.startsWith('led') ? g.split(' ').slice(0, 2).join(' ') : g.startsWith('share') ? g.split(' ').slice(0, 3).join(' ') : g, had = truth.get(is);
      if (had && r(2)) { says(is, had, false); truth.delete(is); } else truth.set(is, says(is, had, true));
    }
    const book = T.bookOf(lines), stands = [...truth].map(([g, t]) => [key(g), t.v]); for (const [g, t] of truth) { out.asked++; const hit = T.newest(book, key(g)); if (!hit || hit.line.n !== t.n) { out.wrong++; out.first = out.first || { life: i, g, k: key(g), is: hit && hit.line.n, truth: t.n }; } }
    for (const g of ALL) if (!truth.has(g)) { out.asked++; const hit = T.newest(book, key(g)); if (hit && hit.set.to !== null) { out.wrong++; out.first = out.first || { life: i, g, k: key(g), is: hit.line.n, truth: 'nobody gave it that' }; } }
    if (T.differs(T.standsBy(book, ['grant', 'right', 'mode']), stands, lines.filter((l) => l.act === 'renamed').flatMap((l) => l.sets)).length) out.lives++;
  }
  return out;
}

// ── ② ──
/** how the names of a cleared chat's line were paired once: every two that differ (src/server/why.js laid) */
const ANY_NAME = ['i = had.findIndex((id, j) => id !== its[j]); if (i < 0 || had.length !== its.length || T.withId(k, had[i], its[i]) !== x.set.k) continue; const was = on(had[i]), is = V.before.get(on(its[i])) || on(its[i]); if (was !== is) V.before.set(was, is);', 'pair = had.length === its.length; for (const [j, h] of had.entries()) if (pair && its[j] !== h) V.before.set(h, V.before.get(its[j]) || its[j]);'];
async function play(seed, steps) {
  const H = await import('./lib/why-world.mjs'), { me, as, by, may, askP, settle, tasks, store, T, key, CID, names, TR, K, lines, live, TEAM, TG, real, C, set, R, EXIT, GM, PERSON, PERSON2, nextStart, nap } = H, r = dice(seed), IDS = ['lead', 'one', 'two', 'out'], IN = IDS.slice(0, 3), log = [], wrong = [], had = new Map(), sum = { asked: 0, turned: 0, keys: 0, behind: 0 };
  /** everything that stands, by the stores themselves */
  const state = () => { const m = new Map(); for (const t of Object.values(tasks._state.tasks)) for (const [k, v] of Object.entries(TG.partOf(t))) m.set(k, v); for (const row of GM.DOORS.flatMap((d) => real.rowsOfDoor(d))) for (const s of GM.setsOf(null, row)) m.set(s.k, s.to); return m; };
  // THE TRUTH: of every key that stands who gave it and when (`gave`), and of one that a clear carried on, who had given it before that (`first`)
  const gave = new Map(), first = new Map(), past = new Map(), whose = new Map(IDS.map((w) => [CID[w], w])), went = new Map(); let prev = state(); const who = (b) => (b.kind === 'hub' ? `hub:${b.id}` : `${b.kind}:${b.id || ''}`), P = () => r.of([PERSON, PERSON2]), agent = (w) => `agent:${CID[w]}`, t0 = Date.now();
  // («not for this one», said by a member that has left: it stands as the lead's word from then on, and whoever said it is still who said it)
  const did = (k, o) => { if (past.has(k)) past.get(k).push(o); else past.set(k, [o]); }; for (const k of prev.keys()) did(k, { any: true, actor: '(before the play)', from: 0, at: t0 });
  const note = (label, actor, from = Date.now() - 1) => { const is = state(), at = Date.now(); for (const [k, v] of is) if (!prev.has(k) || !same(prev.get(k), v)) did(k, { actor, from, at }); for (const k of prev.keys()) if (!is.has(k)) did(k, { actor, from, at }); for (const [k, v] of is) if (!prev.has(k) || (!same(prev.get(k), v) && !(k.startsWith('not|') && v === 'lead' && prev.get(k) === 'member'))) gave.set(k, { actor, from, at, label }); for (const k of prev.keys()) if (!is.has(k)) { gave.delete(k); first.delete(k); } prev = is; };
  const goesBy = (was, now) => { for (const m of [gave, first]) { for (const [k, o] of [...m]) if (TR.idsIn(k).includes(was)) { m.delete(k); m.set(TR.withId(k, was, now), o); } for (const o of m.values()) if (o.actor === `agent:${was}`) o.actor = `agent:${now}`; } for (const [k, l] of [...past]) if (TR.idsIn(k).includes(was)) { past.delete(k); past.set(TR.withId(k, was, now), l); } for (const l of past.values()) for (const o of l) if (o.actor === `agent:${was}`) o.actor = `agent:${now}`; went.set(was, now); for (const k of [...prev.keys()]) if (TR.idsIn(k).includes(was)) { prev.set(TR.withId(k, was, now), prev.get(k)); prev.delete(k); } };
  const groups = ['G1', 'G2', 'G3'].map((title) => me(() => tasks.create({ title }).id)); note('made', who(PERSON), t0); let fresh = 10; const next = (c) => `${String(fresh++).padStart(8, c)}-0000-4000-8000-000000000000`, two = (l) => { const a = r.of(l), b = r.of(l.filter((x) => x !== a)); return [a, b]; };
  const ACTS = {
    grant: [3, () => { const p = P(), to = IDS.filter(() => !r(3)).map(C); if (!r(4)) to.push({ kind: 'everyone' }); if (!r(3)) to.push({ kind: 'group', id: r.of([T, ...groups]) }); if (!r(3)) to.push({ kind: 'post', team: T }); const keep = (real.rowsFor('exit', R)[0] || { to: [] }).to.filter((e) => e.kind === 'member' && r(2)); as(p, () => set('exit', R, { to: [...to, ...keep] })); return who(p); }],
    level: [1, () => { const p = P(), w = r.of(IDS); as(p, () => set('channel-reach', 'account:fake-poll', { to: [{ ...C(w), authority: r.of(['draft', 'send']) }] })); return who(p); }],
    share: [9, async () => { const [a, b] = two(IN); await may(a, 'give', b, EXIT); return agent(a); }], take: [3, async () => { const [a, b] = two(IN); await may(a, 'take', b, EXIT, r(4) ? {} : { not: true }); return agent(a); }],
    bind: [2, () => { const g = r.of(groups), w = r.of(IDS), p = P(); as(p, () => tasks.bind(g, key(CID[w]))); return who(p); }], put: [1, () => { const g = r.of(groups), w = r.of(IDS), a = r.of(IDS); by(a, () => tasks.bind(g, key(CID[w]), { by: 'agent' })); return agent(a); }], unbind: [2, () => { const g = r.of(groups), w = r.of(IDS), p = P(); as(p, () => tasks.unbind(g, key(CID[w]))); return who(p); }],
    under: [2, () => { const g = groups[r(2)], p = P(); as(p, () => tasks.update(g, { parents: r(2) ? [groups[2]] : [] })); return who(p); }], away: [1, () => { const g = r.of(groups), p = P(), t = tasks.get(g); as(p, () => tasks.update(g, { archived: !t.archived })); return who(p); }],
    lead: [1, () => { const p = P(), w = r.of([...IN, null]); if (w && !tasks.get(T).sessions.includes(key(CID[w]))) return null; as(p, () => store.setTeamLead(T, w ? key(CID[w]) : null)); return who(p); }], team: [1, () => { const p = P(), w = r.of(IN), k = key(CID[w]); as(p, () => (tasks.get(T).sessions.includes(k) ? tasks.unbind(T, k) : tasks.bind(T, k))); return who(p); }],
    right: [8, async () => { const [a, b] = two(IN), act = r.of(['end', 'give', 'open', 'report']), all = ['open', 'report'].includes(act); await may(a, 'give', b, `manage:${act}`, { ...(all ? {} : { over: r.of(['team', names[r.of(IN.filter((z) => z !== b))]]) }), ...(r(2) ? { pass: true } : {}) }); return agent(a); }], unright: [2, async () => { const [a, b] = two(IN); await may(a, 'take', b, `manage:${r.of(['end', 'give', 'open', 'report'])}`); return agent(a); }],
    form: [2, () => { const w = r.of(['one', 'two']), p = P(); as(p, () => tasks.writeLed(T, 'a suite', (led) => TEAM.withRights(led, key(CID[w]), r(3) ? [{ act: 'end', over: r(2) ? 'team' : [key(CID[r.of(IN.filter((z) => z !== w))])], pass: !!r(2) }] : [], Date.now()))); return who(p); }],
    clear: [3, () => { const w = r.of(IN), was = CID[w], now = next('c'); for (const k of prev.keys()) if (TR.idsIn(k).includes(was)) { const o = gave.get(k), g = o && o.actor === 'hub:clear' ? first.get(k) : o; if (g) first.set(TR.withId(k, was, now), { ...g }); } H.cleared(w, now); whose.set(now, w); return 'hub:clear'; }],
    put_by: [1, () => { const w = r.of(['one', 'two']), p = P(); as(p, () => { tasks.archivePressed([], [key(CID[w])]); }); tasks.noteArchived([]); tasks.noteArchived([key(CID[w])]); as(p, () => { tasks.archivePressed([key(CID[w])], []); }); tasks.noteArchived([]); return who(p); }],
    rename: [3, () => { const w = r.of(IDS), now = next('a'), was = H.renamed(w, now); whose.set(now, w); goesBy(was, now); prev = state(); return 'quiet'; }],
  }, all = Object.entries(ACTS).flatMap(([k, [n]]) => Array(n).fill(k)), QS = [EXIT, 'channel-reach:account:fake-poll', ...groups.map((g) => `group:${g}`), 'manage:end', 'manage:give', 'manage:open', 'manage:report'];
  const miss = (x) => { if (wrong.length < 12) wrong.push(x); else wrong.more = (wrong.more || 0) + 1; };
  /** every key that stands, by the book: whose line, and when. `line`: another book than the real one (the RED below) */
  const judge = async (i, label, walks = null) => {
    const keys = [...prev.keys()].filter((k) => gave.has(k)), x = walks || await real.trail.ask('why', { keys, stores: [] }); let bad = 0; if (!walks && !x.ok) return miss({ i, asked: x.code });
    for (const k of keys) {
      sum.keys++; const way = x.walks[TR.safeKey(k)], l = way[0].line, o = gave.get(k), named = (y) => (!y ? 'nobody' : y.by.kind === 'agent' ? `agent:${x.now[`${y.by.id} ${y.n}`] || y.by.id}` : who(y.by)), off = (y, t) => named(y) !== t.actor || y.at > t.at + 1 || y.at < t.from - 1;
      if (off(l, o)) { bad++; if (!walks) miss({ i, label, k, book: [named(l), l && l.at - t0], truth: [o.actor, o.at - t0, o.label] }); continue; }
      const g = o.actor === 'hub:clear' ? first.get(k) : null, y = g ? (way.find((s) => !s.line || s.line.by.kind !== 'hub') || {}).line : null; if (g) { sum.behind++; if (off(y, g)) { bad++; if (!walks) miss({ i, label, k, behind: [named(y), y && y.at - t0], truth: [g.actor, g.at - t0] }); } }
    }
    return bad;
  };
  /** every question of everybody: one whose answer turned at this act has the act in it */
  /** …and every answer, turned or not: each step that has a key is an act that was done to that key, by that one and then; and whoever its sentence names is one of those that the act was about */
  const now = (id) => { let x = id; while (went.has(x)) x = went.get(x); return x; }, each = (i, label, asked, a, no = miss) => {
    for (const s of a.steps) {
      if (!s.k || !s.by || /^mode\|/.test(s.k)) continue; sum.steps = (sum.steps || 0) + 1; const k = TR.withIds(s.k, now), by = s.by.kind === 'agent' ? `agent:${s.by.id}` : who(s.by), its = past.get(k) || [], ids = [...TR.idsIn(k), ...(s.by.kind === 'agent' ? [s.by.id] : [])];
      if (!its.some((o) => (o.any || o.actor === by) && s.at >= o.from - 1 && s.at <= o.at + 1)) no({ i, label, asked, step: s.say, k, by, at: s.at - t0, truth: its.slice(-4).map((o) => [o.actor, o.from - t0, o.at - t0]) });
      for (const [, before, w] of s.say.matchAll(/(before )?"Conversation (\w+)"/g)) if (!ids.some((id) => whose.get(id) === w && (!before || id !== CID[w]))) no({ i, label, asked, step: s.say, names: w, whom: ids.map((id) => whose.get(id)) });
    }
  };
  const ask = async (i, label, actor, t) => {
    for (const w of IDS) for (const q of QS) {
      const a = await askP(w, q); sum.asked++; if (a.ok) each(i, label, `${w} ${q}`, a); const is = a.ok ? a.holds : false, k = `${w} ${q}`, was = had.get(k); had.set(k, is); if (!a.ok && !['no_such_thing', 'no_team', 'no_member'].includes(a.code)) miss({ i, label, asked: k, code: a.code, error: a.why }); if (was === undefined || was === is || actor === 'quiet') continue; sum.turned++;
      if (!a.ok && a.code === 'no_team') continue; if (actor === 'hub:clear' && !is && !q.startsWith('manage:')) continue;   // (the next conversation of a cleared chat never had what the one before had by its own name, or by a Task Group: that stays with that one. What is of the team goes along)
      if (!a.steps.some((s) => s.at >= t - 2 && s.by && (actor === 'hub:clear' || who(s.by) === actor))) miss({ i, label, by: actor, asked: k, was, is, answer: a.ok ? a.text : `${a.code}: ${a.why}` });
    }
  };
  await ask(-1, '', 'quiet', 0);
  for (let i = 0; i < steps; i++) {
    const before = gave.size ? J([tasks.get(T).sessions, tasks.ledOf(T).lead]) : ''; for (const w of IN) if (!r(3) && !tasks.get(T).sessions.includes(key(CID[w]))) { const t1 = Date.now(); me(() => tasks.bind(T, key(CID[w]))); note('back in the team', who(PERSON), t1); } if (!tasks.ledOf(T).lead && r(2)) { const w = r.of(IN); if (tasks.get(T).sessions.includes(key(CID[w]))) { const t1 = Date.now(); me(() => store.setTeamLead(T, key(CID[w]))); note('leads again', who(PERSON), t1); } }
    const n = r.of(all); await nap(2); if (before !== J([tasks.get(T).sessions, tasks.ledOf(T).lead])) await ask(i, '', 'quiet', 0); const t = Date.now(); let actor = null; try { actor = await ACTS[n][1](); } catch (e) { log.push(`${i} ${n}: ${e.code || e.message}`); prev = state(); continue; }   // (refused: nothing was done)
    if (!actor) continue; log.push(`${i} ${n} by ${actor}`); if (actor !== 'quiet') note(`${i} ${n}`, actor, t); await settle(); await ask(i, n, actor, t); await nap(1); if (i % 10 === 9) await judge(i, n);
  }
  await settle(); await judge(steps, 'the end'); const start = await nextStart('next-start');
  // RED: the same book with one giver's line gone is not taken for right
  const given = [...gave].filter(([k, o]) => o.actor.startsWith('agent:') && prev.has(k)).map(([k]) => k), book = TR.bookOf(lines()), gone = given.length ? TR.newest(book, given[0]).line.n : 0, less = TR.bookOf(lines().filter((l) => l.n !== gone)), red = gone ? await judge(steps, '', { walks: Object.fromEntries([...prev.keys()].map((k) => [TR.safeKey(k), TR.walk(less, k)])), now: Object.fromEntries(lines().filter((l) => l.by.kind === 'agent').map((l) => [`${l.by.id} ${l.n}`, TR.nowOf(book, l.by.id, l.n)])) }) : null;
  // …and the same over a copy of the answers that takes any other name of a cleared chat's line for «the conversation before»
  const pairs = H.whyOver(cutOf('src/server/why.js', ...ANY_NAME, 'any-name')); let misnamed = 0; for (const w of IDS) for (const q of QS) { const a = await askP(w, q, pairs).catch(() => ({ ok: false })); if (a.ok) each(steps, '', `${w} ${q}`, a, () => { misnamed++; }); }
  return { seed, steps, misnamed, ...sum, lines: lines().length, wrong, more: wrong.more || 0, start, red, health: real.trail.health().unknown, log };
}

// ── ③ ──
const SCENES = {
  // both ids of a share and of a right over one member change, in each order: whoever gave it still did, and the next start finds nothing
  async ids(H, check) {
    const { me, set, C, may, askA, askP, renamed, nextStart, names, EXIT, R, K, CID, T, TR, lines, nap } = H, n = { lead: 'a1', one: 'a2', two: 'a3' }; me(() => set('exit', R, { to: [C('lead')] })); const at = {}; for (const [a, b] of [['lead', 'one'], ['lead', 'two']]) { at[b] = Date.now(); await may(a, 'give', b, EXIT); await nap(3); } const at2 = Date.now(); await may('lead', 'give', 'two', 'manage:end', { over: names.one }); let i = 0; const to = (w) => renamed(w, `${n[w]}00000${++i}-0000-4000-8000-000000000000`);
    for (const order of [['two', 'lead'], ['lead', 'one'], ['two', 'one'], ['one', 'two']]) {
      for (const w of order) to(w); const a = [await askA('one', EXIT), await askA('two', EXIT), await askA('two', 'manage:end'), await askP('two', 'manage:end')], s = await nextStart(`next-${i}`), near = (x, t) => x >= t && x < t + 200;
      check(a[0].holds && a[1].holds && a[0].says[0] === '"Conversation lead" shared it with you' && near(a[0].steps[0].at, at.one) && a[1].says[0] === '"Conversation lead" shared it with you' && near(a[1].steps[0].at, at.two) && a[2].says[0] === '"Conversation lead" let you stop, bring back or archive "Conversation one"' && near(a[2].steps[0].at, at2) && a[3].steps[0].by.id === CID.lead && same(s.found, [0, 0]), `the ids of ${order.join(' and then of ')} changed: the share and the right keep their giver and their time, and the next start finds nothing`, { a: a.map((x) => [x.says, x.steps.map((y) => y.at)]), s });
    }
    const k = K.grant('exit', R, `member:${T} ${CID.two} ${CID.lead}`), old = cutOf('src/trail.js', 'const its = namesOf(book, id, below); out = out.flatMap((x) => its.flatMap((n) => {', 'out = out.flatMap((x) => namesOf(book, id, x.below).flatMap((n) => {', 'one-id-after-the-other'), book = TR.bookOf(lines()); check(!!TR.newest(book, k) && [k, K.right(T, 'end', 'lead', CID.two, CID.one)].some((x) => !old.newest(old.bookOf(lines()), x)), 'RED (the second id looked for only below the change of the first one): no line for one of them');
  },
  // a cleared chat: the conversation before it is that one's own earlier one, and nobody else's
  async clear(H, check) {
    const { me, set, C, may, askA, askP, cleared, whyOver, names, tasks, T, key, CID, EXIT, R, nap } = H; me(() => tasks.bind(T, key(CID.out))); me(() => set('exit', R, { to: [C('lead')] })); await may('lead', 'give', 'two', EXIT); await nap(3); await may('two', 'give', 'one', EXIT); await may('lead', 'give', 'two', 'manage:end', { over: names.one }); await may('lead', 'give', 'two', 'manage:end', { over: names.out }); cleared('two', 'c1000001-0000-4000-8000-000000000000');
    const a = await askA('one', EXIT), b = await askA('two', 'manage:end'), c = await askP('two', 'manage:end'), red = whyOver(cutOf('src/server/why.js', ...ANY_NAME, 'any-two-names')), d = await askA('two', 'manage:end', null, red).catch((e) => ({ says: [String(e.message)] }));
    check(a.says[a.says.length - 1] === 'the user gave it to "Conversation lead"' && !a.says.some((s) => /before "Conversation lead"/.test(s)) && b.ok && b.holds && b.says.some((s) => s === '"Conversation lead" let the conversation before it stop, bring back or archive "Conversation one"') && b.says.some((s) => s === '"Conversation lead" let the conversation before it stop, bring back or archive "Conversation out"') && c.ok && c.holds, 'after a clear of the one between: the first giver keeps its name, and a right over two members by name is answered', { a: a.says, b: [b.code, b.says], c: [c.code, c.says] });
    check(!same(d.says, b.says), 'RED (any other name in that line is taken for the conversation before): another giver, or no answer at all', d.says);
  },
  // …and behind a clear stands that very share, with its time, and not another one of the same line
  async behind(H, check) {
    const { me, set, C, may, askA, cleared, EXIT, R, nap, K, CID, T, TR, lines, settle } = H; me(() => set('exit', R, { to: [C('lead')] })); await may('lead', 'give', 'one', EXIT); await nap(30); const t2 = Date.now(); await may('lead', 'give', 'two', EXIT); await nap(30); const t3 = Date.now(); await may('two', 'give', 'out', EXIT).catch(() => 0); cleared('lead', 'c1000002-0000-4000-8000-000000000000');
    const a = await askA('two', EXIT), s = a.steps.filter((x) => x.by && x.by.kind === 'agent'); check(s.length === 1 && s[0].at >= t2 && s[0].at < t3 && /^the conversation before "Conversation lead" shared it with you$/.test(s[0].say), 'the giver\'s chat was cleared: the share with this one, and its time', { says: a.says, at: s.map((x) => x.at - t2) });
    cleared('two', 'c1000003-0000-4000-8000-000000000000'); const b = await askA('two', EXIT), s2 = b.steps.filter((x) => x.by && x.by.kind === 'agent'); check(s2.length === 1 && s2[0].at >= t2 && s2[0].at < t3, '…and that of the one it was shared with as well', { says: b.says, at: s2.map((x) => x.at - t2) });
    await settle();   // (a line rides in its store's own file till that is written, and `lines()` reads the book alone: on a slow machine the last clear was not in it yet, and both counts were 0. The product asks for what rides as well)
    const k = K.grant('exit', R, `member:${T} ${CID.two} ${CID.lead}`), RED = cutOf('src/trail.js', 'const was = all.filter((x) => asBefore(x, k)); return was.length || !p.who || CARRIES.includes(line.by.id) ? was : all;', 'return all;', 'all-of-that-line'), ways = (M1) => M1.walk(M1.bookOf(lines()), k).filter((x) => x.line && x.line.by.kind === 'agent').length; check(ways(TR) === 1 && ways(RED) > 1, 'RED (everything that line carried on): the share with another one is told as well', { is: ways(TR), red: ways(RED) });
  },
  // a mode that the lead gives to a member that does not run
  async next(H, check) {
    const { by, caller, acts, actsOver, askA, askP, stops, N, PERSON, CID, live, lines, settle, T } = H, s = live.get('w-lead'); N.noteMode(s, 'w-lead', 'bypassPermissions', { who: PERSON }); s._permissionMode = 'bypassPermissions'; N.noteOpened(live.get('w-one'), 'w-one', { permissionMode: 'default', _stated: { permission: true } }, { who: PERSON }); const back = stops('one', 'default'); await settle(); const n0 = lines().length;
    const r = await by('lead', () => acts.set({ member: CID.one, mode: 'bypassPermissions' }, caller('lead'))); await settle(); const l = lines().slice(n0).filter((x) => x.act === 'mode'), a = await askA('lead', 'mode', CID.one);
    check(r.ok && l.length === 1 && l[0].by.kind === 'agent' && l[0].by.id === CID.lead && l[0].how === 'next' && same([l[0].sets[0].from, l[0].sets[0].to], [{ mode: 'default' }, { mode: 'bypassPermissions' }]) && l[0].under.includes(`lead|${T}|${CID.lead}`), 'the lead sets it for its next start: one line, the lead\'s, with the right by which it may', { r, l });
    check(a.ok && /does not run now; it ran last in "default", and from its next start on in "bypassPermissions"$/.test(a.title) && a.says[0] === 'you set it for its next start', 'asked before that start: what it ran in, what it will, and who set it', [a.title, a.says]);
    const one = back('bypassPermissions'); N.noteOpened(one, 'w-one', { resume: true, resumeId: CID.one, permissionMode: 'bypassPermissions' }, { who: PERSON, via: 'ws:create', ran: 'bypassPermissions' }); const b = await askP('one', 'mode'), c = await askA('one', 'mode');
    check(b.holds !== false && /"Conversation lead" set it/.test(b.says[0]) && /"Conversation lead" set it/.test(c.says[0]) && !/settings/.test(b.says.join()), 'the person opens its window again: whoever gave it that mode is the lead, not the person and not the settings', [b.says, c.says]);
    const RED = actsOver(cutOf('src/server/team-acts.js', 'MODES.noteNext(', '((...x) => x)(', 'set-in-silence')), again = stops('one', 'bypassPermissions'), n1 = lines().length, q = await by('lead', () => RED.set({ member: CID.one, mode: 'default' }, caller('lead'))); await settle(); again('default'); check(q.ok && lines().slice(n1).filter((x) => x.act === 'mode').length === 0, 'RED (that line left out): it has the mode, and nothing is written');
  },
  // what was taken back today, where an older way that was closed long ago still stands on a list
  async taken(H, check) {
    const { me, set, may, askA, store, T, key, CID, whyOver, EXIT, R, nap } = H; me(() => store.setTeamLead(T, key(CID.one))); await nap(4); me(() => set('exit', R, { to: [{ kind: 'post', team: T }] })); await nap(4); me(() => store.setTeamLead(T, key(CID.lead))); await nap(4); await may('lead', 'give', 'one', EXIT); await nap(4); const t = Date.now(); await may('lead', 'take', 'one', EXIT);
    const a = await askA('one', EXIT), b = await askA('lead', EXIT, CID.one), red = await askA('one', EXIT, null, whyOver(cutOf('src/server/why.js', 'went = out.length ? [] :', 'went = out.length || stands.length ? [] :', 'the-older-way-alone')));
    check(a.holds === false && a.says[0] === '"Conversation lead" took it back from you' && a.steps[0].at >= t && b.says[0] === 'you took it back from "Conversation one"' && b.steps[0].at >= t, 'the taking back of a moment ago comes first, to the one that lost it and to whoever took it', [a.says, b.says]);
    check(!red.says.some((s) => /took it back/.test(s)), 'RED (told only where no older entry stands): the older act alone', red.says);
  },
  // nobody leads: a right that was given stands, and gives nothing until somebody does
  async nolead(H, check) {
    const { me, may, askA, askP, store, T, key, CID, names, whyOver, nap } = H; const t = Date.now(); await may('lead', 'give', 'two', 'manage:end', { over: names.one }); await nap(4); const t2 = Date.now(); me(() => store.setTeamLead(T, null)); const a = await askA('two', 'manage:end'), b = await askP('two', 'manage:end'), c = await askA('one', 'team:lead'), red = await askA('two', 'manage:end', null, whyOver(cutOf('src/server/why.js', 'const has = S.lead ? [] :', 'const has = 1 ? [] :', 'never-by-this-record')));
    check([a, b].every((x) => x.ok && x.holds === false && / let (?:you|"Conversation two") stop, bring back or archive "Conversation one"$/.test(x.says[0]) && x.steps[0].at >= t && x.steps[0].at < t2 && x.says.some((s) => s.startsWith('nobody leads the team now')) && x.steps[x.steps.length - 1].at >= t2) && c.says.length === 1 && c.steps[0].at >= t2, 'the right, who gave it, that nobody leads now, and who ended that', [a.says, b.says, c.says]);
    me(() => store.setTeamLead(T, key(CID.lead))); const d = await askA('two', 'manage:end'); check(d.holds === true && d.steps[0].at >= t && d.steps[0].at < t2 && red.ok === false && /no line that you ever could/.test(red.why), 'somebody leads again: the same line (RED, in a copy while nobody led: «no line that you ever could»)', [d.says, red.why]);
  },
  // a folder by which one was in a Task Group, in each of the spellings
  async folder(H, check) {
    const { me, set, askA, askP, tasks, live, key, CID, settle, whyOver, EXIT, R, nap, W } = H, s = live.get('w-out'), home = W.sub('home'), dir = W.sub('home/proj/sub'), up = path.dirname(dir), red = whyOver(cutOf('src/server/why.js', 'host: (F.place && F.place.hostId) || null, home: tasks().homeFolder || \'\'', 'host: null, home: \'\'', 'the-plain-spelling-alone')), told = [];
    for (const [title, cwd, host, row, missed] of [['Plain', dir, null, up, false], ['With a tail', dir, null, `${up}/**`, false], ['From home', dir, null, '~/proj', true], ['On the other machine', '/srv/proj/sub', 'host-1', 'host-1::/srv/proj', true]]) {
      s.cwd = cwd; s.host = s.hostId = host; const G = me(() => tasks.create({ title }).id); me(() => tasks.update(G, { ctx: [{ path: row, tags: ['discover'] }] })); await settle(); for (let i = 0; i < 100 && !(tasks.wayInto({ sessionKey: key(CID.out), cwd, hostId: host }, G) || []).length; i++) await nap(20);
      me(() => set('exit', R, { to: [{ kind: 'group', id: G }] })); const on = await askP('out', EXIT); await nap(3); const t = Date.now(); me(() => tasks.update(G, { ctx: [] })); await settle(); const a = await askA('out', `group:${G}`), b = await askP('out', EXIT), c = await askA('out', `group:${G}`, null, red);
      told.push([title, on.holds, a.holds, a.says, b.says, c.ok]); check(on.holds === true && a.ok && a.holds === false && same(a.says, ['the user took the folder from that Task Group']) && a.steps[0].at >= t && b.holds === false && b.says[1] === `the user took the folder from the Task Group "${title}"` && (missed ? c.ok === false && /or ever were by this record/.test(c.why) : c.ok), `${title}: it was in by that folder, and the person took it away${missed ? ' (RED, by the path alone: «nor ever were»)' : ''}`, told[told.length - 1]);
    }
    void home;
  },
  // a terminal: nobody hears a mode that is changed by its program's own key
  async unheard(H, check) {
    const { askA, askP, N, PERSON, live, whyOver, stops, lastModes, key, CID } = H, s = live.get('w-one'); N.noteOpened(s, 'w-one', { permissionMode: 'default', _stated: { permission: true } }, { who: PERSON }); s.mode = 'terminal'; const red = whyOver(cutOf('src/server/why.js', 'unheard = s ? s.mode === \'terminal\' || modeNotRead(s) : ran === false', 'unheard = false', 'as-if-it-heard')), a = await askA('one', 'mode'), b = await askP('one', 'mode'), c = await askP('one', 'mode', red);
    const honest = (x) => x.ok && x.mode === null && /cannot tell/.test(x.title) && !/runs? in "/.test(x.title) && x.steps.length === 1; check(honest(a) && honest(b) && b.steps[0].by.kind === 'person' && c.mode === 'default', 'in a terminal: that it cannot be told, and the last word that the book has of it (RED, by what the hub last had: «runs in default» as a fact)', [a.title, b.title, a.says, c.title]);
    s.mode = 'chat'; s._valuesNotKnown = true; s._permissionMode = null; const d = await askP('one', 'mode'); delete s._valuesNotKnown; s._permissionMode = 'default'; check(honest(d), 'a window that went back into a program which ran already, before its next word: the same', [d.title, d.says]);
    stops('one', null); lastModes.set(key(CID.one), false); const e = await askA('lead', 'mode', CID.one); check(e.ok && e.mode === null && /cannot tell/.test(e.title), 'one that ended in a terminal: the same', [e.title, e.says]);
  },
  // the mode kept with a conversation is that of whoever gave it last, and not of whoever gave the same one once
  async kept(H, check) {
    const { askP, N, PERSON, WHO, live, TR, lines, K, CID } = H, s = live.get('w-one'), LEAD = WHO.ofReq({ headers: { authorization: `Bearer ${live.get('w-lead').agentToken}` } }), move = (to, how) => { N.noteMode(s, 'w-one', to, how); s._permissionMode = to; }, again = (ran) => N.noteOpened(s, 'w-one', { resume: true, resumeId: CID.one, permissionMode: s._permissionMode }, { who: PERSON, ran, saved: { is: { permission: s._permissionMode } } });
    move('acceptEdits', { who: LEAD }); move('default', { who: PERSON }); s._permissionMode = 'acceptEdits'; again('default'); const a = await askP('one', 'mode'); check(a.holds !== false && !a.says.some((x) => /Conversation lead/.test(x)) && /^who picked it is not recorded/.test(a.says[0]), 'the lead gave it, the person took it back and saved it for it by hand: nobody is named, for no line says it', a.says);
    const RED = cutOf('src/trail.js', "s.to !== null && (its(s) || word(l, s)), at.line.n)", 's.to !== null && its(s), at.line.n)', 'any-older-one-alike'), r = RED.newest(RED.bookOf(lines()), K.mode(CID.one)); check(r.line.by.id === CID.lead, 'RED (any older line with the same mode): the lead is named for it');
    move('default', { who: PERSON }); move('acceptEdits', { who: PERSON, how: 'card' }); s._permissionMode = 'default'; again('acceptEdits'); const b = await askP('one', 'mode'); check(b.says.length >= 1 && /^the user picked/.test(b.says[0]), 'a card in between was about that run alone: the person\'s own pick is still told', b.says); void TR;
  },
  // the sharer lost it: who took it from that one, and never a clear as a taking back
  async lost(H, check) {
    const { me, set, C, may, askA, cleared, whyOver, EXIT, R, nap } = H, on = async () => { await may('lead', 'give', 'two', EXIT); await may('two', 'give', 'one', EXIT); await nap(4); }; me(() => set('exit', R, { to: [C('lead')] })); await on(); cleared('two', 'c1000004-0000-4000-8000-000000000000'); await nap(4); const t = Date.now(); await may('lead', 'take', 'two', EXIT); const a = await askA('one', EXIT);
    check(a.holds === false && a.says.some((s) => s === 'whoever shared it may not use it any more') && a.steps.some((s) => s.at >= t && s.say === '"Conversation lead" took it back from "Conversation two"'), 'whoever shared it has it no more, and by whom: its name and its time', a.says);
    await on(); await may('lead', 'take', 'two', EXIT); await nap(2); cleared('two', 'c1000005-0000-4000-8000-000000000000'); const b = await askA('one', EXIT), red = await askA('one', EXIT, null, whyOver(cutOf('src/server/why.js', "=== 'lead' || carried(n)) return false;", "=== 'lead') return false;", 'a-clear-takes')));
    check(b.holds === false && !b.says.some((s) => /^VibeSpace took/.test(s)) && red.says.some((s) => /^VibeSpace took/.test(s)), 'its chat was cleared after that: nobody hears that VibeSpace took something back (RED, the old name of the key read as taken: it did)', [b.says, red.says]);
  },
  // kept from it by the lead, and given again: since when it may
  async again(H, check) {
    const { me, set, C, may, askA, EXIT, R, nap } = H; me(() => set('exit', R, { to: [C('lead')] })); await may('lead', 'give', 'two', EXIT); await nap(4); await may('lead', 'take', 'two', EXIT, { not: true }); const off = await askA('two', EXIT); me(() => set('exit', R, { to: [C('lead'), C('two')] })); const still = await askA('two', EXIT); await nap(4); const t = Date.now(); await may('lead', 'give', 'two', EXIT); const a = await askA('two', EXIT);
    check(off.holds === false && a.holds === true && a.steps.some((s) => s.at >= t), 'the answer that it may has the act by which it may again', [off.says, still.says, a.says]);
  },
  // it may since an act that gave nothing by itself: another one leads, a Task Group is back
  async since(H, check) {
    const { me, set, askA, tasks, store, T, TEAM, key, CID, settle, whyOver, EXIT, R, nap } = H; me(() => tasks.writeLed(T, 'a suite', (led) => TEAM.withRights(led, key(CID.two), [{ act: 'end', over: [key(CID.lead)], pass: false }], Date.now()))); await nap(3); const off = await askA('two', 'manage:end'), t = Date.now(); me(() => store.setTeamLead(T, key(CID.one))); const on = await askA('two', 'manage:end'), red = await askA('two', 'manage:end', null, whyOver(cutOf('src/server/why.js', "L = is === S.lead || !S.lead ? '' :", "L = 1 ? '' :", 'nothing-of-the-lead')));
    check(off.holds === false && off.says[0] === 'the user let you stop, bring back or archive "Conversation lead"' && off.says[1] === 'whoever that is over is in the team no more, or leads it now' && on.holds === true && on.steps.some((s) => s.at >= t && /made "Conversation one" the lead/.test(s.say)) && !red.steps.some((s) => s.at >= t), 'a right over the one that leads gives nothing until another one does: that is said, and then who made that one the lead (RED, without that line: nothing from that day)', [off.says, on.says, red.says]);
    const G = me(() => tasks.create({ title: 'Port' }).id); me(() => tasks.bind(G, key(CID.out))); me(() => set('exit', R, { to: [{ kind: 'group', id: G }] })); me(() => tasks.update(G, { archived: true })); await settle(); const away = await askA('out', `group:${G}`), no = await askA('out', EXIT); await nap(3); const t2 = Date.now(); me(() => tasks.update(G, { archived: false })); await settle(); const back = await askA('out', `group:${G}`), yes = await askA('out', EXIT), dumb = await askA('out', `group:${G}`, null, whyOver(cutOf('src/server/why.js', 'k: K.group(g), back: true }))]; });', 'k: K.group(g), back: true })).slice(9)]; });', 'never-away')));
    check(away.holds === false && away.says[0] === 'the user put that Task Group away' && no.holds === false && [back, yes].every((x) => x.holds === true && x.steps.some((s) => s.at >= t2 && /brought the Task Group "Port" back/.test(s.say))) && !dumb.steps.some((s) => s.at >= t2), 'a Task Group that was put away has nobody in it; it is back: who brought it back (RED, without that line)', [away.says, no.says, back.says, yes.says, dumb.says]);
  },
  // small words that were not so
  async words(H, check) {
    const { me, by, askA, askP, store, tasks, T, key, CID, real, live, settle, nap, renamed, sealed, SECRET, C, src } = H, HOLDS = src('server/member-holds.js').create({ tasks: () => store, log() { }, gateFree() { } });
    let hour = 0; await by('lead', () => HOLDS.put(T, key(CID.one), { until: hour = Date.now() + 1500, how: 'time', by: key(CID.lead), why: 'a moment' })); HOLDS.stop(); await settle(); await nap(Math.max(0, hour - Date.now()) + 30); const a = await askA('one', 'team:hold');   // (the clock is stopped long before the hour: at 60 ms a busy machine had run it first, and the hold was ended and said as ended)
    check(a.holds === false && /^"Conversation lead" put you on hold/.test(a.says[0]) && a.says.includes('its time is over'), 'a hold whose hour has passed, and the clock has not run yet: who held it, and that its time is over', [a.title, a.says]);
    me(() => sealed.addMember(SECRET, C('out'), { hosts: ['api.example.com'], source: 'owner' })); await settle(); const was = renamed('out', 'a9000001-0000-4000-8000-000000000000'); await nap(3); const t = Date.now(); me(() => sealed.revoke(SECRET, `conversation:${was}`, {})); await settle(); const v = await askA('out', `vault-use:${SECRET}`); check(v.holds === false && v.says[0] === 'the user took it back from you' && v.steps[0].at >= t, 'a secret whose row keeps the id it was written with: taken back from this very one, by its own name', [v.code, v.title, v.says]);
    // one put another into a group, went on under another id, and its old id was opened again and acted too: each act is its own one's
    const G = ['Port', 'Upper'].map((title) => me(() => tasks.create({ title }).id)); by('two', () => tasks.bind(G[0], key(CID.one), { by: 'agent' })); const old = renamed('two', 'a9000002-0000-4000-8000-000000000000'); const o = { ...live.get('w-out'), name: 'The old one, opened again', claudeSessionId: old, backendSessionId: old, agentToken: ['vsst', 'made-up-w-again'].join('_') }; live.set('w-again', o); CID.again = old; await nap(2); by('again', () => tasks.update(G[0], { parents: [G[1]] })); await settle(); const g = await askP('one', `group:${G[1]}`);
    check(g.holds === true && g.says.some((s) => s === '"Conversation two" put "Conversation one" in "Port"') && g.says.some((s) => s === '"The old one, opened again" put "Port" under "Upper"'), 'two acts under one id, by two conversations: each is told with the one that did it', g.says);
  },
  // what an agent may not learn of a chat account that it has no more
  async hidden(H, check) {
    const { me, set, C, askA, askP, FEED, OPS } = H; me(() => set('channel-reach', `account:${FEED}`, { to: [C('out')] })); me(() => set('channel-reach', `account:${FEED}`, { to: [] })); const is = await askA('out', `channel-reach:conversation:${FEED}/${OPS}`), not = await askA('out', `channel-reach:conversation:${FEED}/no-such-chat`), p = await askP('out', `channel-reach:account:${FEED}`);
    check(is.ok === false && not.ok === false && is.code === not.code && is.why.replace(OPS, '') === not.why.replace('no-such-chat', '') && p.holds === false && p.says[0] === 'the user took it back from "Conversation out"', 'one chat of an account that it had: the same words as for one that is not there; the person hears who took the account back', [is.why, not.why, p.says]);
  },
};

const LIVES = [['each id used once', {}], ['one id of each life opened again as another conversation', { again: 1 }], ['…and up to four', { again: 4 }], ['each begins under its window\'s name', { again: 2, windows: true }]];
if (HOW === '--lives') {
  const T = require(path.join(ROOT, 'src/trail.js')), t0 = Date.now(), is = LIVES.map(([, how]) => [lives(T, 7, how), lives(T, 8, how)]);
  const one = lives(cutOf('src/trail.js', 'const its = namesOf(book, id, below); out = out.flatMap((x) => its.flatMap((n) => {', 'out = out.flatMap((x) => namesOf(book, id, x.below).flatMap((n) => {', 'one-after-the-other'), 7, { n: 200 }), two = lives(cutOf('src/trail.js', 'const openedAt = (book, id, at) => {', 'const openedAt = () => 0, openedOnce = (book, id, at) => {', 'one-life-an-id'), 7, { again: 4, n: 200 });
  // one that is opened under another id each time, for a year: a hundred and twenty changes
  const far = (T1) => { const L = [T1.lineOf({ n: 1, at: 1, act: 'mode', by: { kind: 'person', id: 'local' }, sets: [{ k: T1.K.mode('y-0'), from: null, to: { mode: 'plan' } }] })]; for (let i = 0; i < 120; i++) L.push(T1.lineOf({ n: i + 2, at: i + 2, act: 'renamed', by: { kind: 'hub', id: 'id-change' }, sets: [{ from: `y-${i}`, to: `y-${i + 1}` }] })); const b = T1.bookOf(L), h = T1.newest(b, T1.K.mode('y-120')); return [!!h && h.line.n === 1, T1.nowOf(b, 'y-0')]; };
  const year = [far(T), far(cutOf('src/trail.js', 'const NAMES_MAX = 2000;', 'const NAMES_MAX = 50;', 'fifty-names'))];
  process.stdout.write(`\n@@${J({ is, one, two, year, ms: Date.now() - t0 })}\n`); process.exit(0);
}
if (HOW === '--scene' || HOW === '--play') {
  const out = HOW === '--scene' ? [] : await play(Number(WHAT), Number(MORE) || 52);
  if (HOW === '--scene') { const H = await import('./lib/why-world.mjs'); await SCENES[WHAT](H, (v, name, d) => { out.push([!!v, name, v ? undefined : d]); }); }
  process.stdout.write(`\n@@${J(out)}\n`); const { finish } = await import('./lib/why-world.mjs'); await finish(); process.exit(0);
}
const { ok, report } = checker();
const SEEDS = [6, 298, 542, 520], jobs = [['--lives'], ...SEEDS.map((s) => ['--play', s]), ...Object.keys(SCENES).map((n) => ['--scene', n])], told = parts(import.meta.url, jobs);
const got = await told, names = got.shift();
console.log('① names');
for (const [i, [name]] of LIVES.entries()) { const [a, b] = names.broke ? [] : names.is[i]; ok(!names.broke && a.asked > 6000 && a.wrong + b.wrong === 0 && a.lives + b.lives === 0, `${name}: every key that stands has the line that gave it, of every other one none says that it stands, and a start would write nothing`, names.broke ? names : { a, b }); }
ok(!names.broke && names.one.wrong > 0 && names.one.lives > 0 && names.two.wrong > 0, 'RED (one id of a key looked for after the other; an id taken for one conversation for ever): wrong answers, and lines that are not true', names);
ok(!names.broke && same(names.year[0], [true, 'y-120']) && names.year[1][0] === false, 'an id that changed a hundred and twenty times: whoever gave it is still found (RED, fifty names and no more: nobody)', names.year);
console.log('② plays');
for (const [i, s] of SEEDS.entries()) { const p = got[i], good = !p.broke && p.wrong.length === 0 && same(p.start.found, [0, 0]) && p.turned > 5 && p.keys > 50 && (p.red === null || p.red > 0); ok(good, `play ${s}: ${p.broke ? 'it broke' : `${p.log.length} acts, ${p.keys} keys asked after (${p.behind} behind a clear), ${p.asked} questions, ${p.steps} steps of their answers each an act that was done, by that one and then, ${p.turned} answers turned, and each has the act that turned it; the next start finds nothing`}`, p.broke ? p : { wrong: p.wrong, more: p.more, start: p.start, turned: p.turned, keys: p.keys, red: p.red, log: p.log.slice(-25) }); }
ok(SEEDS.some((_, i) => got[i].red > 0) && SEEDS.some((_, i) => got[i].behind > 0), 'RED (one giver\'s line out of the book): the same comparison is not content', got.slice(0, SEEDS.length).map((p) => [p.red, p.behind]));
ok(SEEDS.some((_, i) => got[i].misnamed > 0), 'RED (any other name in the line of a cleared chat is taken for the conversation before): an answer that never turned names another one, and it is seen', got.slice(0, SEEDS.length).map((p) => p.misnamed));
console.log('③ scenes');
for (const [i, n] of Object.keys(SCENES).entries()) { const g = got[SEEDS.length + i]; if (!Array.isArray(g) || !g.length) { ok(false, `the scene «${n}» broke`, g); continue; } for (const [v, name, d] of g) ok(v, name, d); }
report();
