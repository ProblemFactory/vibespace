#!/usr/bin/env node
// test-team-changes — WHO CHANGED WHAT IN A TEAM, DAY BY DAY (the page's own question of 2027-01-01; PURE src/team-changes.js, ORCH src/server/team-changes.js, `changes` of src/server/trail-worker.js): read out of the book of decisions, and nothing is written for it.
// In this process, the product's own: the Task Group store, its book, the labels, the values, the acts of a team. Stood in for: the program of a conversation, the verb that opens one.
//   ① each act in its words, by whom, from what to what · ② one label, one member, one day, a page at a time · ③ a name as it was then · ④ played by chance: the rows, read from the first to the last, give the team as it stands · ⑤ the door
// Run: node scripts/test-team-changes.mjs [teams] [seed]
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = (v) => JSON.stringify(v), require = createRequire(import.meta.url), file = (f) => path.join(REPO, f), at = (f) => require(file(f)), text = (f) => fs.readFileSync(file(f), 'utf8');
const { ok, report } = checker(), say = console.log.bind(console), same = (a, b) => J(a) === J(b); process.env.HOME = scratchHome('changes-home');
const PF = 'src/team-changes.js', P = at(PF), DOOR = at('src/server/team-changes.js'), TR = at('src/team-record.js'), TA = at('src/server/team-acts.js'), WHO = at('src/server/who-acts.js'), TRAIL = at('src/server/trail.js'), TT = at('src/trail-team.js'), { TaskGroupManager } = at('src/task-groups.js');
const M = mutantCopies('team-changes', REPO), without = (from, to, name) => M.load(PF, anchored(text(PF), from, to, name), name);
const scene = async (run) => { try { await run(); } catch (e) { ok(false, 'the scene runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const K = (n) => `claude:c-${n}`, LEAD = K('lead'), A = K('ada'), B = K('bea'), C = K('cai'), OUT = K('out'), NAMES = { [LEAD]: 'The lead', [A]: 'Ada', [B]: 'Bea', [C]: 'Cai', [OUT]: 'Old hand' };
const YOU = (fn) => WHO.as(WHO.ofFrontend({ id: 'desk', name: 'My desk' }), fn, 'a suite'), BY = (k, fn) => WHO.as(WHO.again({ kind: 'agent', id: k.slice(7), name: NAMES[k] || 'Newcomer' }), fn, 'a suite');

let made = 0;
async function hub() {
  const dir = scratchDir(`changes-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), live = new Map(), x = { dir, tg, n: 0 };
  for (const k of Object.keys(NAMES)) live.set(`w-${k}`, { backend: 'claude', id: k.slice(7), name: NAMES[k], mode: 'chat', cwd: dir, _permissionMode: 'auto', _pickedModel: 'opus' });
  const T = x.T = await YOU(async () => { const id = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, A, B, C]) tg.bind(id, k); tg.setTeamLead(id, LEAD); tg.writeLed(id, 'more members', (led) => TR.withLimits(led, { most: 20 })); return id; });
  const verbs = { 'conversations.open': async (spec, ctx) => { const key = `claude:c-new${x.n++}`; TRAIL.saying({ how: 'start' }, () => tg.bind(T, key, { by: 'start', says: { ...ctx.says, by: ctx.caller.sessionKey } })); if (ctx.over) ctx.over(); return { ok: true, sessionId: `w-${key}`, sessionKey: key }; } };
  x.a = TA.create({ tasks: () => tg, verbs, sessions: () => live, keyOf: (s) => `${s.backend}:${s.id}`, press: async () => ({ ok: true }), modelOf: (s) => s._pickedModel, programs: () => ['claude'], agentFacts: () => ({ chat: true, model: 'opus', rows: [{ id: 'opus' }, { id: 'sonnet' }], accountId: null, accountType: async () => 'subscription', takesOf: () => ['low', 'medium', 'high', 'xhigh', 'max'], fixedOf: () => null }), realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), belt: (t, n) => String(t).slice(0, n), block: String, when: String });
  x.door = DOOR.create({ tasks: () => tg, book: () => TRAIL.of(dir), nameOf: (k) => NAMES[k] || null, zone: () => 'UTC' });
  x.led = () => tg.ledOf(T); x.id = (n) => (x.led().labels.find((l) => l.name === n) || {}).id; x.r = async (p) => { const r = await p; if (!r.ok) throw new Error(`${r.code}: ${r.why}`); return r; };
  x.label = (k, act, o) => BY(k, () => x.a.label({ act, ...o }, { sessionKey: k })); x.move = (k, members, to) => BY(k, () => x.a.move({ members, to }, { sessionKey: k })); x.set = (k, o) => BY(k, () => x.a.set(o, { sessionKey: k })); x.give = (k, o) => BY(k, () => x.a.give(o, { sessionKey: k })); x.mine = (o, why = '') => YOU(() => x.a.values.set(T, 'you', { ...o, why }));
  x.open = (k, o) => BY(k, () => x.a.open({ name: 'N', for: 'helps', ...o }, { sessionKey: k })); x.out = (k) => YOU(async () => { tg.unbind(T, k); });
  x.lines = async (o = {}) => { await tg.persisted(); const r = await x.door.list(T, o); if (!r.ok) return r.code; return r.days.flatMap((d) => d.lines); }; return x;
}
const who = (x) => (x.by === 'you' || x.by === 'hub' || x.by === 'unknown' ? x.by : x.name), on = (x) => (x.on.kind === 'team' ? 'the team' : x.on.name || x.on.id);
const plain = (x) => [who(x), x.act, on(x), ...(x.k ? [x.k] : []), ...('from' in x ? [`${x.fromName ?? J(x.from)} > ${x.toName ?? J(x.to)}`] : []), ...(x.lidName ? [`in ${x.lidName}`] : []), ...(x.upName ? [`below ${x.upName}`] : []), ...(x.pick ? [J(x.pick)] : []), ...('over' in x ? [`over ${x.overs ? x.overs.map((y) => y.name || y).join('+') : x.overName || x.over}`] : []), ...(x.list ? [x.list.map((y) => `${y.what} ${y.name}`).join('+')] : []), ...(x.why ? [`"${x.why}"`] : [])].join(' ');

say('① each act in its words');
let H; await scene(async () => {
  const h = H = await hub(), from = (await h.lines()).length; await h.r(h.label(LEAD, 'new', { name: 'Web' })); await h.r(h.label(LEAD, 'new', { name: 'Forms', under: 'Web' })); await h.r(h.move(LEAD, ['Ada', 'Bea'], 'Web')); await h.r(h.label(LEAD, 'lead', { label: 'Web', lead: 'Ada' }));
  await h.r(h.set(LEAD, { label: 'Web', effort: 'medium', many: '3', why: 'the quay is small' })); await h.r(h.mine({ label: h.id('Web'), values: { many: 10 } }, 'let them')); await h.r(h.open(LEAD, { label: 'Web', effort: 'low' })); await h.r(h.label(LEAD, 'rename', { label: 'Web', name: 'Net' })); await h.r(h.label(LEAD, 'lead', { label: 'Net', lead: 'Bea' }));
  await h.r(YOU(() => h.a.takeInByYou(h.T, { member: OUT, label: h.id('Forms') }))); await h.r(h.mine({ label: h.id('Net'), values: { many: null } })); await h.out(B); await h.r(h.move(LEAD, ['Old hand'], 'none')); await h.r(h.label(LEAD, 'away', { label: 'Forms' })); YOU(() => h.tg.setTeamLead(h.T, A));
  const got = (await h.lines()).reverse().slice(from).map(plain); h.story = got; say(got.map((x) => `      ${x}`).join('\n'));
  const has = (w) => got.some((x) => x === w || x.startsWith(w)); const want = ['The lead label Web', 'The lead label Forms below Web', 'The lead move Ada null > Web', 'The lead lead Web null > Ada', 'The lead set Web effort null > "medium" "the quay is small"', 'The lead set Web many null > 3 "the quay is small"', 'you set Web many null > 10 "let them"', 'The lead open claude:c-new0 in Web', 'The lead rename Net "Web" > "Net"', 'you takein Old hand', 'you move Old hand null > Forms', 'The lead move Old hand Forms > null', 'The lead lead Net Ada > Bea', 'you set Net many 10 > null', 'you out Bea in Net', 'The lead away Forms', 'you lead the team The lead > Ada'].filter((w) => !has(w)); ok(!want.length, 'who did it, what, where, from what to what, and why where that was said', { missing: want });
  ok(got.some((x) => /fell the team .*label-lead Net/.test(x)), 'what fell with somebody that went is told with what it was', got.filter((x) => /fell/.test(x)));
});

await scene(async () => {
  // (the lines themselves, for what no scene above does)
  const by = { kind: 'person' }, L = (n, ...sets) => sets.map(([k, from, to, fell]) => ({ k: k.replace('T', 'T-1'), line: { n, at: n, by, why: '' }, set: { from, to, ...(fell ? { fell: true } : {}) } })), R = (...l) => P.changesOf({ lines: l.flat() }).rows.map(({ act, on: o, k, from, to, over, those, own, pass, folder, list }) => JSON.parse(J([act, o.id || 'team', { k, from, to, over, those, own, pass, folder, list }]))), yes = { pass: false };
  const got = R(L(1, ['right|T|set|lead|c-a|c-b', null, yes], ['right|T|set|lead|c-a|c-c', null, yes], ['right|T|end|lead|c-a|team', null, { pass: true }], ['right|T|open|lead|c-a|', null, yes]), L(2, ['right|T|set|lead|c-a|c-b', yes, null]), L(3, ['team-pay|T|team', null, { most: 5, till: 'never' }]), L(4, ['team-pay|T|c-a', { most: 5, till: 9 }, null]), L(5, ['hold|T|c-a', null, { until: 9 }]), L(6, ['limit|T|most', 5, 9]), L(7, ['in|T|c-a', true, null], ['right|T|end|lead|c-a|team', { pass: true }, null, true]), L(8, ['team-folder|T|/a|b', null, true])).reverse();
  const want = [['give', 'c-a', { k: 'open', over: null }], ['give', 'c-a', { k: 'end', over: 'team', pass: true }], ['give', 'c-a', { k: 'set', over: 'some', those: ['c-b', 'c-c'] }], ['take', 'c-a', { k: 'set', over: 'some', those: ['c-b'] }], ['pay', 'team', { from: null, to: { most: 5, till: 'never' } }], ['unpay', 'c-a', { from: { most: 5, till: 9 }, to: null }], ['hold', 'c-a', { from: null, to: { until: 9 } }], ['limit', 'team', { k: 'most', from: 5, to: 9 }], ['fell', 'team', { list: [{ what: 'right', k: 'end', on: { kind: 'one', id: 'c-a' }, over: 'team' }] }], ['out', 'c-a', {}], ['folder', 'team', { from: null, to: '/a|b' }]];
  ok(same(got, want), 'a right over several is one act; who may pay, a hold, a limit, a folder; a right that went with the one it was of', got);
});

say('② one label, one member, one day, a page at a time');
await scene(async () => {
  const h = H, web = h.id('Net'), all = await h.lines(), its = await h.lines({ label: web }), ada = await h.lines({ member: A }); ok(its.length > 6 && its.length < all.length && its.every((x) => x.on.id === web || x.lid === web || x.up === web || x.from === web || x.to === web || (x.list || []).some((y) => y.on.id === web)) && ada.every((x) => x.on.id === A || x.to === A || x.from === A || (x.list || []).some((y) => y.on.id === A)) && ada.some((x) => x.act === 'move') && ada.some((x) => x.act === 'lead'), 'of one label: what was done to it, who came and who went; of one member the same', [its.length, ada.map(plain)]);
  const day = new Date().toISOString().slice(0, 10), far = await h.lines({ day: '2020-02-02' }), now = await h.lines({ day }); ok(same(far, []) && now.length === all.length && await h.lines({ day: 'x' }) === 'bad_args' && await h.lines({ label: 'l-none' }) === 'no_label' && await h.lines({ before: 'x' }) === 'bad_args', 'of one day, by the days of whoever reads; what is no day and no label is refused', [far.length, now.length]);
  const sets = await h.lines({ acts: 'set' }), r = await h.door.list(h.T, { acts: 'set' }); ok(sets.length && sets.every((x) => x.act === 'set') && r.n.label === 2 && r.n.set === sets.length, 'of one kind, and how many there are of every other', r.n);
  const keep = []; const raw = async (o) => { const r1 = await TRAIL.of(h.dir).ask('changes', { heads: P.headsOf(h.T), labels: [], of: o }); return r1; }; let before; for (let i = 0; i < 99; i++) { const r1 = await raw({ most: 4, ...(before ? { before } : {}) }); keep.push(...r1.rows); if (!r1.more) break; before = r1.more; } const whole = (await raw({})).rows; ok(same(keep.map((x) => [x.n, x.act]), whole.map((x) => [x.n, x.act])) && whole.length > 12, 'a page at a time: nothing twice, nothing left out, and one save stands on one page', [keep.length, whole.length]);
});

say('③ a name as it was then');
await scene(async () => { const h = H, l = (await h.lines()).filter((x) => x.on.kind === 'label' && x.on.id === h.id('Net')).reverse(); ok(l[0].on.name === 'Web' && l[l.length - 1].on.name === 'Net' && l.filter((x) => x.act === 'set').map((x) => x.on.name).join() === 'Web,Web,Web,Net', 'a label that was renamed: «Web» before, «Net» from then on', l.map((x) => [x.act, x.on.name])); });

say('④ played by chance');
const dice = (seed) => { let s = seed >>> 0; const n = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { in: (p) => n() < p, of: (l) => l[Math.floor(n() * l.length)] }; };
/** THE DULL WAY: the rows from the first to the last, each done to a team of nothing but plain lists */
function replay(rows) {
  const S = { lead: null, labels: {}, here: {}, values: {} }, place = (x) => (x.on.kind === 'team' ? 'team' : x.on.kind === 'label' ? `label:${x.on.id}` : x.on.id), drop = (id) => { delete S.here[id]; for (const k of Object.keys(S.values)) if (k.startsWith(`${id} `)) delete S.values[k]; };
  for (const x of rows) {
    if (x.act === 'label') S.labels[x.on.id] = { name: x.name, up: x.up || null, lead: null }; else if (x.act === 'rename') { if (S.labels[x.on.id].name !== x.from) throw new Error('renamed from another name'); S.labels[x.on.id].name = x.to; } else if (x.act === 'relabel') S.labels[x.on.id].up = x.to; else if (x.act === 'away') S.labels[x.on.id].away = true; else if (x.act === 'unaway') delete S.labels[x.on.id].away;
    else if (x.act === 'lead') { if (x.on.kind === 'team') S.lead = x.to; else S.labels[x.on.id].lead = x.to; } else if (x.act === 'open' || x.act === 'takein') { S.here[x.on.id] = x.lid || S.here[x.on.id] || null; for (const [k, v] of Object.entries(x.pick || {})) S.values[`${x.on.id} ${k}`] = v; } else if (x.act === 'out' || x.act === 'end') drop(x.on.id); else if (x.act === 'move') S.here[x.on.id] = x.to;
    else if (x.act === 'set') { const k = `${place(x)} ${x.k}${x.on.kind === 'one' ? '' : ` ${x.place}`}`; if (x.to === null) delete S.values[k]; else S.values[k] = x.to; } else if (x.act === 'fell') for (const y of x.list) { if (y.what === 'label-lead') S.labels[y.on.id].lead = null; if (y.what === 'lead') S.lead = null; if (y.what === 'under' && y.on.id in S.here) S.here[y.on.id] = null; if (y.what === 'team-value') for (const k of Object.keys(S.values)) if (k.startsWith(`${place(y)} ${y.k}`) && !x.keeps) S.values[k] = undefined; }
  }
  return S;
}
async function play(seed, steps, R = P) {
  const d = dice(seed), h = await hub(), labels = () => (h.led().labels || []).filter((l) => !l.away), names = ['Ada', 'Bea', 'Cai'], keys = [A, B, C]; let n = 0;
  for (let i = 0; i < steps; i++) {
    const l = d.of(labels()) || null, m = d.of(names), what = d.of(['new', 'new', 'move', 'move', 'lead', 'rename', 'up', 'away', 'set', 'set', 'mine', 'mine', 'open', 'out', 'in']), v = d.of(['low', 'medium', 'high']); let r = null;
    if (what === 'new') r = await h.label(LEAD, 'new', { name: `L${++n}`, ...(l && d.in(0.5) ? { under: l.name } : {}) }); else if (what === 'move') r = await h.move(LEAD, [m], l && d.in(0.8) ? l.name : 'none'); else if (what === 'open') r = await h.open(LEAD, { ...(l ? { label: l.name } : {}), ...(d.in(0.5) ? { effort: 'low' } : {}) }); else if (what === 'out') await h.out(d.of(keys)); else if (what === 'in') await YOU(async () => { const k = d.of(keys); if (!h.tg.get(h.T).sessions.includes(k)) h.tg.bind(h.T, k, { by: 'person' }); });
    else if (!l) continue; else if (what === 'lead') r = await h.label(LEAD, 'lead', { label: l.name, lead: d.in(0.3) ? 'none' : m }); else if (what === 'rename') r = await h.label(LEAD, 'rename', { label: l.name, name: `L${++n}` }); else if (what === 'up') r = await h.label(LEAD, 'move', { label: l.name, under: (d.of(labels()) || l).name }); else if (what === 'away') { if (d.in(0.3)) r = await h.label(LEAD, 'away', { label: l.name }); }
    else if (what === 'set') r = await h.set(LEAD, { ...(d.in(0.7) ? { label: l.name } : { team: true }), effort: d.in(0.3) ? 'follow' : v }); else if (what === 'mine') r = await h.mine({ label: d.in(0.7) ? l.id : null, values: { effort: d.in(0.3) ? null : v } }); void r;
  }
  await h.tg.persisted(); const led = { labels: [], ...h.led() }, here = h.tg.get(h.T).sessions, book = await TRAIL.of(h.dir).ask('since', { heads: P.headsOf(h.T), since: 0 }), rows = R.changesOf({ lines: book.lines, labels: new Map(led.labels.map((l) => [l.id, l.name])), most: 1e6 }).rows; let S; try { S = replay([...rows].reverse()); } catch (e) { return { seed, why: e.message }; }
  const cid = (k) => (k ? TT.mid(k) : null), is = { lead: cid(led.lead), labels: Object.fromEntries(led.labels.map((l) => [l.id, [l.name, l.up || null, l.away ? null : cid(l.lead), !!l.away]])), here: Object.fromEntries(here.map((k) => [cid(k), (led.members.find((m) => m.key === k) || {}).lid || null])), values: (led.values || []).map((v) => `${v.at.startsWith('claude:') ? cid(v.at) : v.at} ${v.k}${v.at.startsWith('claude:') ? '' : ` ${v.place}`} ${v.v}`).sort() };
  const got = { lead: S.lead, labels: Object.fromEntries(led.labels.map((l) => { const x = S.labels[l.id] || {}; return [l.id, [x.name, x.up || null, x.away ? null : x.lead || null, !!x.away]]; })), here: Object.fromEntries(Object.keys(is.here).map((k) => [k, k in S.here ? S.here[k] : 'not there'])), more: Object.keys(S.here).filter((k) => !(k in is.here)), values: Object.entries(S.values).filter(([, v]) => v !== undefined).map(([k, v]) => `${k} ${v}`).sort() };
  for (const k of ['lead', 'labels', 'here', 'values']) if (!same(got[k], is[k])) return { seed, k, got: got[k], is: is[k] }; return got.more.length ? { seed, more: got.more } : null;
}
const [n1, s1] = process.argv.slice(2).map(Number), seeds = s1 ? [s1] : Array.from({ length: n1 || 25 }, (_, i) => i + 1), many = async (R, l = seeds) => { const say1 = console.log, warn = console.warn; console.log = console.warn = () => { }; try { for (const s of l) { const r = await play(s, 40, R); if (r) return r; } return null; } finally { console.log = say1; console.warn = warn; } };
await scene(async () => { const r = await many(P); ok(!r, `${seeds.length} teams, 40 acts each: the rows from the first to the last give the team as it stands`, r); });
await scene(async () => {
  for (const [name, from, to] of [['a move is not told', "for (const x of its('under')) put(", "for (const x of []) put("], ['a name goes back no further', "for (const r of back) called.set(r.on.id, r.from);", ''], ['what falls with another thing is left out', "if (fell.length) put('fell', TEAM, { list: fell });", ''], ['of two sets of one save one is told', "for (const x of its('team-value')) {", "for (const x of its('team-value').slice(1)) {"]]) {
    const X = without(from, to, name.replace(/\W+/g, '-').slice(0, 30)); if (name.startsWith('a name')) { const l = X.changesOf({ lines: [{ k: 'label|T|l-a', line: { n: 2, at: 2, by: {} }, set: { from: { name: 'Web', up: null }, to: { name: 'Net', up: null } } }, { k: 'team-value|T|label:l-a|effort|you', line: { n: 1, at: 1, by: {} }, set: { from: null, to: 'low' } }], labels: new Map([['l-a', 'Net']]) }).rows; ok(l[1].name === 'Net', `RED (${name}): the older line has the name of today`, l); continue; }
    const r = await many(X, Array.from({ length: 30 }, (_, i) => i + 1)); ok(!!r, `RED (${name}): a play finds it`, r);
  }
});

say('⑤ the door');
await scene(async () => {
  const h = H, routes = {}; at('src/routes/teams.js').registerTeamRoutes(Object.fromEntries(['get', 'post', 'put', 'patch', 'delete'].map((m) => [m, (p, f) => { routes[`${m} ${p}`] = f; }])), { teams: {}, asks: {}, changes: () => h.door }); const PAGE = { host: 'hub.test', origin: 'http://hub.test', 'sec-fetch-site': 'same-origin' }, ask = (query, headers = PAGE) => new Promise((done) => { let code = 200; const res = { set() { }, status: (c) => { code = c; return res; }, json: (o) => done({ ...o, http: code }) }; routes['get /api/teams/:id/book']({ headers, params: { id: h.T }, body: {}, query }, res); });
  const r = await ask({ label: h.id('Net') }), bad = await ask({ day: 'x' }), none = await ask({ label: 'l-none' }), agent = await ask({}, { ...PAGE, authorization: 'Bearer vsst_x' }); ok(r.ok && r.days.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(r.days[0].day) && r.days[0].lines.length > 6 && bad.http === 400 && none.http === 404 && agent.http === 403, 'by day, for the person\'s page alone', [r.http, bad.http, none.http, agent.http]);
  ok(/'book'/.test(text('src/server/team-press.js')) && /changes: \(\) => teamChanges/.test(text('src/server/mounts-plugins-wiring.js')), 'the page is told that there is such a door, and it is wired');
});
report('test-team-changes');
process.exit(process.exitCode || 0);
