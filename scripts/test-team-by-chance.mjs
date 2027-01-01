#!/usr/bin/env node
// test-team-by-chance — WHO MAY WHAT IN A TEAM, PLAYED BY CHANCE (four faults of the labels were each in a mixture that nobody had thought of; the reader of 2027-01-01 asked for this).
// The product's own store, acts and values; anybody of the team, and the person, gives and takes rights, moves, makes, leads, joins and puts away labels, sets values, goes and comes back, as the dice say. Behind each act the same is worked out anew the dull way (`dull` here: its own reading of the record, round after round until nothing is added), and the two must agree.
//   ① rights and labels: who has what is what the dull way says · a No changes nothing · what is said as given is there, and is no more than its giver had · nobody else gains by it · what is taken was its taker's to take, and nobody gains · no row waits for its giver to come by that right again · who shapes the labels
//   ② values: what holds for each is what the dull way says · nobody sets above what it has, nor outside of where it leads
// A red one names its seed and its last acts: node scripts/test-team-by-chance.mjs 1 <seed> plays that one alone, and … 500 plays five hundred teams
import { scratchDir, scratchHome, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(import.meta.dirname, '..'), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'); process.env.HOME = scratchHome('chance-home');
const { ok, report } = checker(), say = console.log.bind(console), J = JSON.stringify, M = mutantCopies('team-by-chance', REPO);
const RF = 'src/team-rights.js', VF = 'src/team-values.js', TF = 'src/team-tree.js', RIGHTS = at(RF), LAB = at('src/team-labels.js'), TR = at('src/team-record.js'), VAL = at(VF), { TaskGroupManager } = at('src/task-groups.js');
const KEYS = ['lead', 'ada', 'bea', 'cai', 'dor', 'eli', 'fay'].map((n) => `claude:c-${n}`), ACTS = TR.ACTS, NOBODY = TR.TO_NOBODY, BY_LABEL = LAB.ACTS, MODES = ['plan', 'default', 'acceptEdits', 'auto', 'bypassPermissions'], EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const dice = (seed) => { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { of: (l) => l[Math.floor(r() * l.length)], in: (p) => r() < p }; };

// ── THE DULL WAY: the record read by the sentences of the handbook, and nothing of the product's ──
function dull(led, here) {
  const labels = (led.labels || []).filter((l) => !l.away), label = (id) => labels.find((l) => l.id === id) || null, L = here.includes(led.lead) ? led.lead : null, row = (k) => led.members.find((m) => m.key === k) || {}, lid = (k) => (k !== L && label(row(k).lid) ? row(k).lid : null);
  const up = (id) => { const out = []; for (let l = label(id); l; l = label(l.up)) out.push(l.id); return out; }, leads = (k) => labels.find((l) => l.lead === k && lid(k) === l.id) || null, inside = (id) => here.filter((k) => lid(k) && up(lid(k)).includes(id)), all = here.filter((k) => k !== L);
  const has = new Set(), pass = new Set(), id = (...x) => x.join('|');
  for (const act of ACTS) { if (L) for (const x of all) { pass.add(id(L, act, x)); if (!NOBODY.includes(act)) has.add(id(L, act, x)); } if (L && NOBODY.includes(act)) has.add(id(L, act)); }
  for (const l of labels) for (const act of BY_LABEL) for (const x of inside(l.id)) { pass.add(id(`label:${l.id}`, act, x)); if (l.lead && leads(l.lead) === l && (NOBODY.includes(act) || x !== l.lead)) { pass.add(id(l.lead, act, x)); if (!NOBODY.includes(act)) has.add(id(l.lead, act, x)); } }
  for (const l of labels) if (l.lead && leads(l.lead) === l) for (const act of BY_LABEL) if (NOBODY.includes(act)) has.add(id(l.lead, act));
  for (let more = true; more;) {
    const was = has.size + pass.size;
    for (const r of led.manage) {
      const g = r.by === null ? L : r.by; if (!g || !here.includes(r.to) || r.to === L || (!String(g).startsWith('label:') && !here.includes(g))) continue;
      if (NOBODY.includes(r.act)) { if (pass.has(id(g, r.act, r.to))) { has.add(id(r.to, r.act)); if (r.pass) for (const x of here) if (pass.has(id(g, r.act, x))) pass.add(id(r.to, r.act, x)); } continue; }
      const over = r.over === 'team' ? all : r.over.flatMap((k) => (k === 'own' ? all.filter((x) => row(x).by === r.to) : [k])); for (const x of over) if (pass.has(id(g, r.act, x))) { has.add(id(r.to, r.act, x)); if (r.pass) pass.add(id(r.to, r.act, x)); }
    }
    more = has.size + pass.size > was;
  }
  const may = (by, act, on) => here.includes(by) && (NOBODY.includes(act) ? has.has(id(by, act)) : on !== by && on !== L && has.has(id(by, act, on))), under = (k, x) => k === L || (!!leads(k) && !!x && up(x).includes(leads(k).id));   // (`under`: is that label in what k leads)
  return { L, labels, lid, up, leads, all, may, passes: (by, act, x) => pass.has(id(by, act, x)), under, list: () => here.flatMap((by) => ACTS.flatMap((act) => (NOBODY.includes(act) ? (may(by, act) ? [id(by, act)] : []) : here.filter((x) => may(by, act, x)).map((x) => id(by, act, x))))) };
}
const listed = (R, led, here, s = R.standing(led, here)) => here.flatMap((by) => R.rightsOf(led, here, by, s).flatMap((r) => (NOBODY.includes(r.act) ? [`${by}|${r.act}`] : r.over.map((on) => `${by}|${r.act}|${on}`))));
const tally = new Map(), count = (x) => tally.set(x, (tally.get(x) || 0) + 1);

let made = 0;
/** one team; `R`, `V`: a changed copy of the rules stands in for the product's own in every module that asks them */
function world({ R = null, V = null } = {}) {
  const swap = [[RF, R], [VF, V]].filter(([, X]) => X), USERS = ['src/team-record.js', 'src/task-groups.js', 'src/server/team-manage.js', 'src/server/team-gives.js', 'src/server/team-values.js', 'src/server/team-labels.js', 'src/server/team-acts.js'], path1 = (f) => require.resolve(path.join(REPO, f)), was = [...swap.map(([f]) => f), ...USERS].map((f) => [path1(f), require.cache[path1(f)]]);
  for (const [f, X] of swap) require.cache[path1(f)] = { ...require.cache[path1(f)], exports: X }; if (swap.length) for (const f of USERS.slice(1)) delete require.cache[path1(f)]; const TG = at('src/task-groups.js').TaskGroupManager, TA = at('src/server/team-acts.js'); if (swap.length) for (const [p, c] of was) { if (c) require.cache[p] = c; else delete require.cache[p]; }
  const dir = scratchDir(`chance-${++made}`), tg = new TG({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.createTeam({ title: 'Harbour' }).id, live = new Map(); for (const k of KEYS) { tg.bind(T, k); live.set(`w-${k}`, { backend: 'claude', id: k.slice(7), name: k.slice(9), mode: 'chat', cwd: dir, _permissionMode: 'auto' }); } tg.setTeamLead(T, KEYS[0]); tg.writeLed(T, 'more members', (led) => TR.withLimits(led, { most: 20 }));
  const a = TA.create({ tasks: () => tg, verbs: {}, sessions: () => live, keyOf: (s) => `claude:${s.id}`, nameOf: (k) => k.slice(9), agentFacts: () => null, realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), belt: (t, n) => String(t).slice(0, n), block: (t) => String(t), when: (ms) => String(ms), zoneMin: () => 0, log() { } });
  return { tg, T, a, led: () => tg.ledOf(T), here: () => [...tg.get(T).sessions] };
}
const name = (k) => k.slice(9), ids = (l) => l.map(name).join(',');
/** four labels, two of them below another, each with its lead */
async function built(w) {
  const as = { sessionKey: KEYS[0] }; for (const [n, up] of [['Web', null], ['Forms', 'Web'], ['Ink', 'Forms'], ['Print', null]]) await w.a.label({ act: 'new', name: n, ...(up ? { under: up } : {}) }, as);
  for (const [k, n, leads] of [[KEYS[1], 'Web', true], [KEYS[2], 'Web'], [KEYS[3], 'Forms', true], [KEYS[4], 'Forms'], [KEYS[5], 'Print', true], [KEYS[6], 'Ink', true]]) { await w.a.move({ members: [name(k)], to: n }, as); if (leads) await w.a.label({ act: 'lead', label: n, lead: name(k) }, as); } return w;
}
/** ONE PLAY of rights and labels → the first thing that is not as it must be, or null */
async function rights(seed, steps, o = {}) {
  const d = dice(seed), w = seed % 4 ? await built(world(o)) : world(o), R = o.R || RIGHTS, told = [], bad = (what, more) => ({ seed, what, more, acts: told.slice(-6) }), labels = () => (w.led().labels || []).filter((l) => !l.away); let n = 0;
  for (let i = 0; i < steps; i++) {
    const led = w.led(), here = w.here(), was = dull(led, here), raw = J(led), had = new Set(was.list()), what = d.of(['give', 'give', 'give', 'give', 'take', 'take', 'move', 'move', 'label', 'label', 'lead', 'up', 'away', 'join', 'leads', 'goes', 'opened']), you = d.in(0.12), old = what === 'take' && led.manage.length && d.in(0.8) ? d.of(led.manage) : null, act = old ? old.act : d.of(ACTS), m = old ? old.to : d.of(KEYS), l = labels().length ? d.of(labels()) : null, l2 = labels().length ? d.of(labels()) : null,
      // (two in three times somebody who has something to say there: else nearly every act is a No)
      fits = d.in(0.66) ? here.filter((k) => (what === 'give' ? here.some((x) => was.passes(k, act, x)) : old ? old.by === k || (String(old.by).startsWith('label:') && was.leads(k)) || was.may(k, 'give', m) || k === was.L : k === was.L || was.leads(k))) : [], by = you ? null : d.of(fits.length ? fits : KEYS), as = { sessionKey: by }; let r = null, line = '', kind = what;
    const over = d.in(0.25) ? 'team' : d.in(0.15) ? 'own' : ids([...new Set([d.of(KEYS), d.of(KEYS)])].slice(0, d.in(0.5) ? 1 : 2)), pass = d.in(0.5), YOU = 'you';
    // (the person's presses are the page's: the form of a right, the labels by their doors; here the same rules with the person's word)
    if (what === 'give' || what === 'take') { if (you) { kind = 'person'; line = `you ${what} ${name(m)} ${act}`; const P = R.mayPass(led, here, { act, to: m, over: over === 'team' ? 'team' : over === 'own' ? ['own'] : over.split(',').map((x) => `claude:c-${x}`), person: true }); if (what === 'take') { w.tg.writeLed(w.T, 'x', (x) => TR.withoutManage(x, { to: m, act })); r = { ok: true }; } else { if (P.ok) w.tg.writeLed(w.T, 'x', (x) => TR.withManage(x, { to: m, act, over: P.over, pass, by: null }, 1)); r = P; } }
      else { const named = NOBODY.includes(act) ? {} : what === 'give' || d.in(0.4) ? { over } : {}, a1 = { member: name(m), what: `manage:${act}`, ...named, ...(what === 'give' ? { pass } : named.over ? {} : { pass: d.in(0.2) }) }; line = `${name(by)} ${what} ${J(a1)}`; r = await w.a[what](a1, as); r = { ...r, asked: a1 }; } }
    else if (what === 'move') { const to = l && d.in(0.8) ? l : null; line = `${you ? YOU : name(by)} moves ${name(m)} to ${to ? to.name : 'none'}`; r = you ? await w.a.labels.move(w.T, YOU, { keys: [m], to: to ? to.id : null }) : await w.a.move({ members: [name(m)], to: to ? to.name : 'none' }, as); if (r.ok && !you && !(was.L === by || (was.under(by, was.lid(m)) && by !== m && to && was.under(by, to.id)))) return bad('one was moved by somebody who leads neither side', line); }
    else if (['label', 'lead', 'up', 'away', 'join'].includes(what)) {
      const A = { label: { act: 'new', name: `L${++n}`, ...(l && d.in(0.6) ? { under: l.name } : {}) }, lead: l && { act: 'lead', label: l.name, lead: d.in(0.85) ? name(m) : 'none' }, up: l && { act: 'move', label: l.name, under: l2 && d.in(0.7) ? l2.name : 'none' }, away: l && { act: 'away', label: l.name }, join: l && l2 && { act: 'join', label: l.name, into: l2.name } }[what]; if (!A || (what === 'label' && labels().length > 5)) continue;
      const as2 = you ? { sessionKey: was.L || KEYS[0] } : as; line = `${name(as2.sessionKey)} label ${J(A)}`; r = await w.a.label(A, as2); const who = as2.sessionKey, mine = (x) => who === was.L || (!!was.leads(who) && was.leads(who).id !== x && was.under(who, x));
      if (r.ok && !(what === 'label' ? who === was.L || (A.under && was.under(who, l.id)) : what === 'up' ? mine(l.id) && (A.under === 'none' ? who === was.L : was.under(who, l2.id)) : what === 'join' ? mine(l.id) && was.under(who, l2.id) : mine(l.id) || (l.by === who && l.by !== null && (who === was.L || was.under(who, l.up))))) return bad('a label was changed by somebody who does not lead above it', line);
    } else if (what === 'leads') { if (!d.in(0.3)) continue; const to = d.in(0.25) ? null : d.of(here); line = `you: ${to ? name(to) : 'nobody'} leads`; w.tg.setTeamLead(w.T, to); r = { ok: true }; }
    else if (what === 'goes') { if (here.includes(m) && here.length > 4) { line = `${name(m)} leaves`; w.tg.unbind(w.T, m); } else if (!here.includes(m)) { line = `${name(m)} is back`; w.tg.bind(w.T, m); } else continue; r = { ok: true }; }
    else { if (!here.includes(m)) continue; const o2 = d.of(here); if (o2 === m) continue; line = `${name(m)} was opened by ${name(o2)}`; w.tg.writeLed(w.T, 'x', (x) => TR.withMember(x, m, { by: o2, at: 1 })); r = { ok: true }; }
    told.push(`${i}. ${line} → ${r.ok ? 'done' : r.code}`); const led2 = w.led(), here2 = w.here(), is = dull(led2, here2), now = is.list(), got = listed(R, led2, here2);
    if (!r.ok && J(led2) !== raw) return bad('a No changed the record', line); if (J(got) !== J(now)) return bad('who has what is not what the dull way says', { more: got.filter((x) => !now.includes(x)), fewer: now.filter((x) => !got.includes(x)) });
    count(`${kind} ${r.ok ? 'done' : 'no'}`); { const by1 = d.of(KEYS), on1 = d.of(KEYS), v = R.may(led2, here2, { act, by: by1, on: on1 }).ok === true; if (v !== (here2.includes(by1) && (NOBODY.includes(act) || here2.includes(on1)) && is.may(by1, act, on1))) return bad('the verdict on one act is another one', { by: by1, act, on: on1, v }); }
    const gained = now.filter((x) => !had.has(x));
    if (r.ok && (kind === 'give' || (kind === 'person' && what === 'give'))) {
      const free = NOBODY.includes(act), asked = r.asked && r.asked.over, to = (x) => x !== m && x !== is.L; if (gained.some((x) => !x.startsWith(`${m}|`))) return bad('somebody else gained by a gift', gained); if (kind === 'give' && gained.some((x) => !was.passes(by, act, free ? m : x.split('|')[2]))) return bad('more was given than its giver may pass on', gained);
      if (is.L || kind === 'give') { if (free && !is.may(m, act)) return bad('said as given, and not there', line); if (!free && asked && !['team', 'own'].includes(asked) && asked.split(',').map((x) => `claude:c-${x}`).some((x) => to(x) && !is.may(m, act, x))) return bad('said as given over one, and not there', line); }
    }
    if (r.ok && (what === 'take') && gained.length) return bad('somebody gained by a taking', gained);
    if (r.ok && kind === 'take') for (const x of led.manage.filter((x) => x.to === m && x.act === act && !led2.manage.some((y) => J(y) === J(x)))) if (!(by === was.L || (x.by !== null && (String(x.by).startsWith('label:') ? (was.leads(by) && was.up(x.by.slice(6)).includes(was.leads(by).id)) : x.by === by || was.may(by, 'give', m))))) return bad('what another one gave was taken by somebody who may not', { line, row: x });
    if (is.L) for (const x of led2.manage) if (x.by !== null && !(NOBODY.includes(x.act) ? is.passes(x.by, x.act, x.to) : x.over === 'team' ? is.all.every((k) => k === x.to || k === x.by || is.passes(x.by, x.act, k)) : x.over.every((k) => k === 'own' || is.passes(x.by, x.act, k)))) return bad('a row stands whose giver may not pass that on: it would wake', x);
    for (const x of is.labels) if (x.lead && (is.lid(x.lead) !== x.id || x.lead === is.L || is.labels.some((y) => y !== x && y.lead === x.lead))) return bad('a label is led by one that does not stand in it, or that leads another one', x);
  }
  return null;
}
/** ONE PLAY of values */
async function values(seed, steps, o = {}) {
  const d = dice(seed), w = await built(world(o)), V = o.V || VAL, told = [], bad = (what, more) => ({ seed, what, more, acts: told.slice(-6) }), YOU = 'you', low = (l, a, b) => (a === null ? b : b === null ? a : l.indexOf(a) <= l.indexOf(b) ? a : b), same = (a, b) => a === b, LEAD = KEYS[0];
  /** what holds at a label (null: the team), from every word said on the way up; the person's word at a layer hides every other one there, and what stands above it. `less`: without the words that do not stand above this place */
  const holds = (led, D, id, k, less = null) => { const steps = k === 'mode' ? MODES : EFFORTS, way = [...(id ? D.up(id) : []), null], rank = (p) => (p === YOU ? -1 : p === 'team' ? 0 : way.length - 1 - way.indexOf(p.slice(6))); let v = null; for (const x of way) { const words = (led.values || []).filter((r) => r.at === (x ? `label:${x}` : 'team') && r.k === k); const you = words.filter((r) => r.place === YOU); for (const r of you.length ? you : words) if (!(less && x === id && rank(r.place) >= rank(less))) v = low(steps, v, r.v); if (you.length) break; } return v; };
  const at0 = (led, at, k, place) => (led.values || []).find((r) => r.at === at && r.k === k && r.place === place) || null;
  for (let i = 0; i < steps; i++) {
    const led = w.led(), D = dull(led, w.here()), ls = D.labels, you = d.in(0.25), by = you ? YOU : d.of(KEYS), l = d.in(0.2) ? null : d.of(ls), k = d.of(['mode', 'effort']), v = d.in(0.2) ? null : d.of(k === 'mode' ? MODES : EFFORTS), m = d.of(KEYS.slice(1)); let line, r;
    if (d.in(0.12)) {   // (a pick for one alone, by the person or by whoever leads the team: the person's stands over the other one, which is there again once it is taken back)
      const who = you ? YOU : LEAD, p = V.pickPlan(LAB.treeOf(led, w.here(), same), who, { key: m, k, v }); line = `${you ? 'you' : 'lead'} pick ${name(m)} ${k} ${v}`; r = p.ok ? w.a.values.pick(w.T, who, m, { [k]: v }) : p;
      if (r.ok && !you && at0(led, m, k, YOU)) return bad('a pick of the person was changed by another one', line); if (r.ok && you) { const a = at0(led, m, k, 'own'), b = at0(w.led(), m, k, 'own'); if ((a && a.v) !== (b && b.v)) return bad('what whoever leads had picked went with a pick of the person', line); }
    } else if (d.in(0.15)) { const to = d.of(ls); line = `lead moves ${name(m)} to ${to.name}`; r = await w.a.move({ members: [name(m)], to: to.name }, { sessionKey: LEAD }); } else if (d.in(0.12)) { const to = d.of([null, ...ls]); line = `lead puts ${l ? l.name : 'none'} below ${to ? to.name : 'the team'}`; if (!l) continue; r = await w.a.label({ act: 'move', label: l.name, under: to ? to.name : 'none' }, { sessionKey: LEAD }); } else if (d.in(0.1)) { if (!l) continue; line = `${name(m)} leads ${l.name}`; r = await w.a.label({ act: 'lead', label: l.name, lead: name(m) }, { sessionKey: LEAD }); } else {
      line = `${you ? 'you' : name(by)} set ${l ? l.name : 'the team'} ${k} ${v}`; r = await w.a.values.set(w.T, by, { label: l ? l.id : null, values: { [k]: v } }); const place = you ? YOU : by === D.L ? 'team' : D.leads(by) ? `label:${D.leads(by).id}` : null;
      if (r.ok && !you) { if (!place || !(by === D.L || (l && D.under(by, l.id)))) return bad('a value was set by one that does not lead there', line); const bound = holds(led, D, l ? l.id : null, k, place); if (v !== null && bound !== null && low(k === 'mode' ? MODES : EFFORTS, v, bound) !== v) return bad('more was set than was given', { line, bound }); if (at0(led, l ? `label:${l.id}` : 'team', k, YOU)) return bad('a word of the person was changed at its layer by another one', line); } }
    told.push(`${i}. ${line} → ${r.ok ? 'done' : r.code}`); count(`value ${r.ok ? 'done' : 'no'}`); const led2 = w.led(), here = w.here(), D2 = dull(led2, here), tree = LAB.treeOf(led2, here, same);
    for (const x of here) for (const q of ['mode', 'effort']) { const mine = at0(led2, x, q, YOU), own = at0(led2, x, q, 'own'), a = holds(led2, D2, D2.lid(x), q), want = mine ? mine.v : own ? low(q === 'mode' ? MODES : EFFORTS, own.v, a) : a, got = V.hasOf(tree, x, q); if ((got ? got.v : null) !== want) return bad('what one has is not what the dull way says', { of: name(x), k: q, got, want }); }
    for (const x of led2.values || []) if (String(x.place).startsWith('label:')) { const p = x.place.slice(6), on = String(x.at).startsWith('label:') ? x.at.slice(6) : null; if (!on || !D2.up(on).includes(p)) return bad('a word stands where its place is not above it', x); }
  }
  return null;
}

const [plays1, seed1] = process.argv.slice(2).map(Number), only = seed1 ? [seed1] : null, many = async (play, seeds, steps, o) => { for (const s of only || seeds) { const r = await play(s, steps, o); if (r) return r; } return null; }, upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
const hushed = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } }, cut = (f, name1, from, to) => M.load(f, anchored(text(f), from, to, name1), name1);
const t0 = Date.now(), SEEDS = plays1 || 40, STEPS = 60;
say('① rights and labels'); { const r = await hushed(() => many(rights, upTo(SEEDS), STEPS)); ok(!r, `${SEEDS} teams, ${STEPS} acts each: who may what is the same both ways, and no act did more than its words`, r); }
say('② values'); { const r = await hushed(() => many(values, upTo(SEEDS), STEPS)); ok(!r, `${SEEDS} teams, ${STEPS} acts each: what holds for each is the same both ways, and nobody set more than it had`, r); }
say('③ the dice find what was wrong before');
for (const [name1, play, f, from, to] of [
  ['whoever may give over a member takes what was given from a label above', rights, RF, '(LAB.isPlace(k) ? at(k) : wide || sameConversation(k, who))', '(wide || sameConversation(k, who))'], ['an act done to nobody is given from a label to one outside', rights, RF, 'if (free(act) && on1 && !on1.over.includes(on)) return', 'if (false) return'],
  ['it is said as given to one outside, and is not', rights, RF, '(free(act) ? p.reach.includes(at(to)) : ', '(free(act) ? true : '], ['what hung on a right that is gone stays in the record', rights, RF, 'const s = standing(TR.read(raw, here), here, { place: true }); let moved = false;', 'return raw; const s = null; let moved = false;'],
  ['a value above what was given', values, VF, 'if (bound && !TREE.fits(k, val, bound.v))', 'if (false)'], ['a value set beside where one leads', values, VF, 'if (K && !TREE.isIn(tree, id, K)) return', 'if (false) return'],
  ['whoever leads goes over a word of the person', values, VF, "(w) => w.place === TREE.YOU); if (you) return no(", "(w) => w.place === TREE.YOU); if (false) return no("], ['…over a pick of the person', values, VF, 'if (by !== TREE.YOU && theirs) return', 'if (false) return'],
  ['the smallest holds, also where the person said more', values, TF, 'return you.length ? you : all;', 'return all;'],
]) { const X0 = cut(f, name1.replace(/\W+/g, '-').slice(0, 30), from, to), X = f === TF ? { ...VAL, hasOf: (tree, key, k) => { const x = X0.has(tree, tree.ones.find((m) => m.key === key), k); return x.word ? { v: x.v } : null; } } : X0, r = await hushed(() => many(play, upTo(60), STEPS, { [f === RF ? 'R' : 'V']: X })); ok(!!r, `RED (${name1}): a play finds it`, r); say(`      ${r ? `seed ${r.seed}: ${r.what}` : ''}`); }
say(`   ${Date.now() - t0} ms · ${[...tally].sort().map(([k, n]) => `${k} ${n}`).join(' · ')}`);
report('test-team-by-chance');
process.exit(process.exitCode || 0);
