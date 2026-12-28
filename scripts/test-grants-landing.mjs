#!/usr/bin/env node
// WHO MAY USE WHAT, ON ITS WAY TO THE DISK (B-574d, 主开发 r17398 / r17625). data/grants.json is written by the store writer, off the loop: a change stands in memory at once, and whether it is on
// the disk is known later. So: what stands of a change that the disk did not take, who is told, and when a «yes» may be said.
//   ① THE RULE (src/grant-model.js narrower): nobody has more than both give, whoever either leaves out stays out; every field of every door has its line in it
//   ② a write that hangs, one that fails, the bound of whoever waits: given goes back, taken stays, the reply says which half
//   ③ «NOTHING TO CHANGE» IS NOT «LANDED»: two asks inside one write that hangs; the first write fails and the second lands; a row another act put on its way a moment before
//   ④ ONE SNAPSHOT for the rows, the number of the ids they follow, the audit lines and what waits to be left out: a failed one gives all of them back, in front of what came in between
//   ④ b a right that goes on under another name; ⑤ a Task Group that is deleted; the vault's members with their marks and the sidecar behind the row; ⑤ b the step of a start
//   ⑥ the reply of a request, and a step that waits for the landing
//   ⑦ a file that appeared; a next conversation of a window is nobody till the no is on the disk
// In process, over scratch folders: the REAL store writer with the stand-in of its thread (scripts/lib/held-grants.mjs), a write held till the suite lifts it, never by a clock. The doors that act on it: scripts/test-grants-doors.mjs.
// Each RED is a copy of the product with one place cut, run through the same leg. Run: node scripts/test-grants-landing.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants, until } from './lib/held-grants.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), at = (f) => path.join(REPO, f), J = JSON.stringify;
const GSF = 'src/server/grants-store.js', GMF = 'src/grant-model.js', UGF = 'src/server/vault-use-grants.js';
const GS = require(at(GSF)), GM = require(at(GMF)), UG = require(at(UGF)), VU = require(at('src/vault-use-grant.js')), CAPI = require(at('src/channel-api.js'));
const { ok, report } = checker(), ROOT = scratch('grants-landing');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true }); process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, warn() { }, error() { } }, MC = mutantCopies('grants-landing', REPO);
const cut = (f, tag, ...pairs) => MC.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), fs.readFileSync(at(f), 'utf8')), tag);
const turn = () => new Promise((r) => setImmediate(r));
const alive = setInterval(() => { }, 1000);   // (a hub's process stands by its server; the writer's thread and its timers keep none up)
const X = 'claude:aaaaaaaa-1111-4000-8000-000000000001', Y = 'claude:bbbbbbbb-2222-4000-8000-000000000002', Z = 'claude:cccccccc-3333-4000-8000-000000000003';
const conv = (key) => ({ kind: 'conversation', key }), group = (id) => ({ kind: 'group', id }), EVERY = { kind: 'everyone' };
const has = (g, door, res, key, groupIds = []) => GM.admits(g.rowsFor(door, res), { conversationKey: key, groupIds }).ok;

const { world, leg, folder, over } = heldGrants(ROOT);   // (each world is stopped as its leg ends)

console.log('① the rule: the narrower of before and after');
{
  const row = (door, resource, to, except = [], more = {}) => ({ door, resource, to, except, at: 1, by: 'user', ...more }), keys = (r) => (r ? [r.to.map(GM.principalKey).join(), r.except.map(GM.principalKey).join()].join(' but ') : 'no row');
  const n = (was, next) => { const v = GM.narrower(was, next); return `${keys(v.row)} ${v.gives ? 'gives' : ''}${v.takes ? 'takes' : ''}`.trim(); }, K = GM.principalKey;
  const cx = conv(X), cy = conv(Y), g1 = group('tg-one'), g2 = group('tg-two'), R = (to, except) => row('exit', 'h1:use', to, except);
  const said = {
    given: n(null, R([cx])), more: n(R([cx]), R([cx, cy])), taken: n(R([cx, cy]), R([cx])), gone: n(R([cx]), null), both: n(R([cx]), R([cy])),
    'put into «everyone but»': n(R([EVERY]), R([EVERY], [cx])), 'taken out of it': n(R([EVERY], [cx, cy]), R([EVERY], [cy])), 'everyone to one group': n(R([EVERY]), R([g1])), 'one group to everyone': n(R([g1]), R([EVERY])),
    'one group to another': n(R([g1]), R([g2])), 'only the group itself': n(R([g1]), R([{ ...g1, only: true }])), same: n(R([cx]), R([cx])),
    'gone with its exception': n(R([EVERY], [cy]), null), 'new with one': n(null, R([EVERY], [cx])), 'an exception alone': n(null, R([], [cx])),
  };
  const none = 'no row', px = K(cx), py = K(cy), pe = K(EVERY), p1 = K(g1);
  ok(said.given === `${none} gives` && said.more === `${px} but  gives` && said.taken === `${px} but  takes` && said.gone === `${none} takes` && said.both === `${none} givestakes`
    && said['put into «everyone but»'] === `${pe} but ${px} takes` && said['taken out of it'] === `${pe} but ${px},${py} gives`.replace(`${px},${py}`, said['taken out of it'].includes(`${py},${px}`) ? `${py},${px}` : `${px},${py}`)
    && said['everyone to one group'] === `${p1} but  takes` && said['one group to everyone'] === `${p1} but  gives` && said['one group to another'] === `${none} givestakes` && said['only the group itself'] === `${p1} but  takes` && said.same === `${px} but` && said['gone with its exception'] === `${none} takes` && said['new with one'] === `${none} gives` && said['an exception alone'] === `but ${px} takes`,
  'a change is judged by what it does: a name put into «everyone but» takes, one taken out gives; everyone changed to one group leaves the group, one group changed to another leaves nobody; a row that comes or goes whole does so with its exceptions', said);
  // every row of a small world against every other one: nobody is let in whom not both let in, whoever either leaves out stays out, and asked again over its own answer it answers the same
  const people = [EVERY, g1, { ...g1, only: true }, g2, cx, cy], subsets = [[], ...people.map((p) => [p]), [g1, cx], [g2, cy], [cx, cy]], excepts = [[], [cx], [g1], [cy, g2]];
  const all = subsets.flatMap((to) => excepts.map((except) => (to.length || except.length ? R(to, except) : null))), who = [[X, []], [Y, []], [Z, []], [X, ['tg-one']], [Y, ['tg-two']], [Z, ['tg-one', 'tg-two']]], inherits = [[], ['tg-one']];
  const lets = (r, key, groupIds, up) => GM.admits(r ? [r] : [], { conversationKey: key, groupIds, inheritedGroupIds: up }).ok;
  const judge = (narrower) => { const wrong = []; let asked = 0; for (const a of all) for (const b of all) { const v = narrower(a, b); for (const [k, gs] of who) for (const up of inherits) { asked++; if (lets(v.row, k, gs, up) && !(lets(a, k, gs, up) && lets(b, k, gs, up))) wrong.push(['more than both give', n(a, b), k]); }
    for (const r of a && b ? [a, b] : []) for (const e of r.except || []) if (!v.row || !v.row.except.some((x) => K(x) === K(e))) wrong.push(['an exception is lost', n(a, b), K(e)]);
    for (const side of [a, b]) { const t = narrower(side, v.row); if (keys(t.row) !== keys(v.row) || t.gives) wrong.push(['asked again it answers something else', keys(a), keys(b)]); } } return { wrong, asked }; };
  const real = judge(GM.narrower), red = judge((was, next) => ({ row: next, gives: false, takes: false }));
  ok(real.asked > 10000 && real.wrong.length === 0 && red.wrong.some(([w]) => w === 'more than both give') && red.wrong.some(([w]) => w === 'an exception is lost'), `every two rows of a small world (${all.length} × ${all.length}): never more than both give, no exception lost, the same when asked again (RED, the newer one stands: both are broken)`, { asked: real.asked, wrong: real.wrong.slice(0, 3), red: red.wrong.length });
  // the settings beside a member
  const missing = Object.keys(GM.ENTRY_FIELDS).flatMap((d) => (Object.values(GM.ENTRY_FIELDS[d]).includes('mac') ? [] : Object.keys(GM.ENTRY_FIELDS[d]).filter((f) => !(GM.MEET[d] || {})[f]).map((f) => `${d}.${f}`)));
  const over = Object.keys(GM.MEET).flatMap((d) => Object.keys(GM.MEET[d]).filter((f) => !(GM.ENTRY_FIELDS[d] || {})[f]).map((f) => `${d}.${f}`));
  ok(missing.length === 0 && over.length === 0 && GM.MEET['channel-api'].perDay.least === CAPI.BUDGET_DEFAULT.perDay, 'every field of every door says how two settings of it meet, and what no number of calls a day means is what the channel itself takes', { missing, over });
  const api = (a, b) => { const v = GM.narrower(a && row('channel-api', 'c1', [{ ...cx, ...a }]), b && row('channel-api', 'c1', [{ ...cx, ...b }])), e = v.row && v.row.to[0]; return e ? `${e.tier || '-'}/${e.perDay || '-'}/${(e.windows || []).map((x) => `${x.cls}:${x.until}`).join('+') || '-'}` : 'nobody'; };
  const cls = GM.API_WINDOW_CLASSES[0], hour = (until) => ({ kind: 'window', cls, until, at: 50 }), tiers = [api({ tier: 'read' }, { tier: 'write-auto' }), api({ tier: 'write-all', perDay: 50 }, { tier: 'read', perDay: 200 }), api({ tier: 'read' }, { tier: 'read', perDay: 5000 }), api({ tier: 'read', perDay: 5000 }, { tier: 'read' }), api({ tier: 'read', windows: [hour(100)] }, { tier: 'read', windows: [hour(300)] }), api({ tier: 'read' }, { tier: 'read', windows: [hour(300)] })];
  ok(J(tiers) === J(['read/-/-', 'read/50/-', 'read/-/-', 'read/-/-', `read/-/${cls}:100`, 'read/-/-']), 'a member that both have keeps the narrower of each setting: the lower tier, the smaller number (none said: the usual one), the earlier end of an hour, and no hour that only one of them has', tiers);
  // …the settings of the other doors, a channel rule's own row and its blocks, each asked both ways round
  const ways = (a, b, G, say) => [[a, b], [b, a]].map(([p, q]) => say(G.narrower(p, q).row)).join(' / '), jobs = (...l) => ({ jobs: l.map((x) => `jb-0000000${x}`) });
  const others = (G = GM) => {
    const res = (door) => (door === 'vault-job' ? 'secrets:agent:a/key#secret' : 'r1'), of = (door, a, b) => ways(row(door, res(door), [{ ...cx, ...a }]), row(door, res(door), [{ ...cx, ...b }]), G, (r) => { const e = r && r.to[0]; return e ? String(e.authority || e.level || (e.jobs || []).map((x) => x.slice(-1)).join('+') || 'all') : 'nobody'; });
    const rule = (value) => row('channel-reach', 'rule:r1', [cx], [], { rule: { adapterId: 'a1', pattern: { match: 'any', rules: [{ kind: 'title', value }] } } }), watch = (...l) => row('channel-watch', 'rule:r1', [cx], [], { blocks: l.map((k) => ({ key: `agent:${k}` })) });
    return [of('channel-reach', { authority: 'draft' }, { authority: 'send' }), of('channel-reach', { level: 'requestable' }, {}), of('group-visibility', { level: 'visible' }, { level: 'messageable' }), of('vault-job', jobs('a', 'b'), jobs('b', 'c')), of('vault-job', jobs('a'), jobs('c')),
      ways(rule('Ops'), rule('Ops'), G, (r) => (r && r.to.length ? 'in' : 'nobody')), ways(rule('Ops'), rule('Other'), G, (r) => (r && r.to.length ? 'in' : 'nobody')), ways(watch('w1'), watch('w1', 'w2'), G, (r) => String(((r && r.blocks) || []).length))];
  };
  const ot = others(), otRed = others(cut(GMF, 'the-wider-setting', ['if (at(x[f]) < at(out[f])) put(f, x[f]);', 'if (at(x[f]) > at(out[f])) put(f, x[f]);'], ["const l = (out[f] || []).filter((v) => (x[f] || []).includes(v)); if (!l.length) return null; out[f] = l;", ''], ['  if (oneRule) {\n', '  if (true) {\n'], ['if (!blocks.some((y) => y.key === x.key)) blocks.push(x);', ';']));
  ok(J(ot) === J(['draft / draft', 'requestable / requestable', 'visible / visible', 'b / b', 'nobody / nobody', 'in / in', 'nobody / nobody', '2 / 2']) && ot.every((x, i) => i === 5 || x !== otRed[i]), 'the narrower word of a channel, of a Task Group\'s visibility, the jobs that both name; a rule that covers other conversations now leaves nobody, and whoever is blocked in either stays so (RED, the wider one of each: every one of them differs)', { ot, otRed });
  // …and the vault's members, scope by scope: the earlier end, the tool that one of them names, the writer that opens less, and nothing that only one of them holds
  const scopes = (U) => { const H = 'one.example', T0 = 1000, own = (o) => ({ host: H, source: 'owner', ...o }), of = (a, b) => [[a, b], [b, a]].map(([p, q]) => { const m = U.meetMember({ ...cx, scopes: p }, { ...cx, scopes: q }); return m ? U.scopesOf(m).map((s) => [s.key === H ? 'one' : s.kind === 'command' ? s.command.program : s.key, s.until || '-', s.tool || '-', s.source].join(' ')).join(' + ') : 'nobody'; }).join(' / ');
    return [of([own({ until: T0 })], [own({ until: 9 * T0 })]), of([own({ until: T0 })], [own()]), of([own({ tool: 'gh' })], [own()]), of([own({ tool: 'gh' })], [own({ tool: 'npm' })]), of([own()], [own({ source: 'card' })]), of([own(), own({ host: 'two.example' })], [own(), own({ host: 'three.example' })]), of([own(), { command: { program: 'deploy' }, source: 'owner' }], [{ command: { program: 'deploy' }, source: 'owner' }])]; };
  const sc = scopes(VU), scRed = scopes(cut('src/vault-use-grant.js', 'the-wider-scope', ['Math.min(s.until, o.until)', 'Math.max(s.until, o.until)'], ['s.until == null ? o.until : o.until == null ? s.until :', 's.until == null || o.until == null ? null :'], ['tool: s.tool || o.tool || null, source: w.source', 'tool: null, source: w.source'], ['const w = sharedScope(s) && !sharedScope(o) ? o : s;', 'const w = sharedScope(s) ? s : o;']));
  const both = (x) => `${x} / ${x}`; ok(J(sc) === J([both('one 1000 - owner'), both('one 1000 - owner'), both('one - gh owner'), 'nobody / nobody', both('one - - card'), both('one - - owner'), both('deploy - - owner')]) && [0, 1, 2, 4].every((i) => sc[i] !== scRed[i]), 'two forms of one member of a stored value: the earlier end, the tool that one of them names, two tools leave nothing, a run\'s card over the owner\'s own word, and a computer or a command only where both have it (RED: the later end, any tool, the wider word)', { sc, scRed });
}

console.log('② a write that hangs, one that fails, and the bound of whoever waits');
const BESIDE = [];   // the two legs that wait a second for the writer's own next try: they go beside the others, and are awaited at the end
BESIDE.push(leg(async () => {
  const w = world(), ears = []; w.g.onChange((c) => ears.push([c.resource, c.row ? c.row.to.length : 0, c.why || 'an act']));
  w.hang(); const a = w.g.answering(() => w.g.set('exit', 'h1:use', { to: [conv(X)] })), got = []; a.landed().then((r) => got.push(r)); await w.hangs(); await turn();
  const mid = { answered: a.value.ok, lets: has(w.g, 'exit', 'h1:use', X), disk: w.disk(), audit: w.lines().length, told: got.length }; w.lift(); await until(() => got.length, 'the answer');
  ok(mid.answered && mid.lets && mid.disk === null && mid.audit === 0 && mid.told === 0 && got[0].ok && !!w.row('exit', 'h1:use') && w.lines().length === 1 && (fs.statSync(w.F).mode & 0o777) === 0o600, 'a change stands in memory at once; whoever asks for the disk, and the audit, hear of it as it is there (for this user alone)', { mid, got });
  // failed: what each half becomes
  const act = async (fn) => { const p = w.g.answering(fn).landed(); return p; };
  w.g.set('exit', 'h2:use', { to: [conv(X), conv(Y)] }); w.g.set('exit', 'h3:use', { to: [EVERY] }); w.g.set('exit', 'h4:use', { to: [EVERY], except: [conv(X)] }); w.g.set('exit', 'h5:use', { to: [conv(X)] }); w.lands(); ears.length = 0; const before = w.lines().length;
  w.fails(true);
  const acts = [act(() => w.g.set('exit', 'h6:use', { to: [conv(X)] })), act(() => w.g.set('exit', 'h2:use', { to: [conv(Y)] })), act(() => w.g.set('exit', 'h3:use', { to: [EVERY], except: [conv(X)] })), act(() => w.g.set('exit', 'h4:use', { to: [EVERY], except: [], removeExcept: [conv(X)] })),
    act(() => w.g.setMany([{ door: 'exit', resource: 'h5:use', to: [conv(Y)] }, { door: 'exit', resource: 'h7:use', to: [conv(Z)] }]))];
  const halves = await Promise.all(acts), now = { h6: has(w.g, 'exit', 'h6:use', X), h2: [X, Y].map((k) => has(w.g, 'exit', 'h2:use', k)), h3: [X, Y].map((k) => has(w.g, 'exit', 'h3:use', k)), h4: [X, Y].map((k) => has(w.g, 'exit', 'h4:use', k)), h5: [X, Y].map((k) => has(w.g, 'exit', 'h5:use', k)), h7: has(w.g, 'exit', 'h7:use', Z) };
  const mirror = w.g.sync.data[GM.rowKey('exit', 'h6:use')], still = w.disk().rows.length, unsaid = w.lines().length - before;
  ok(J(halves.map((r) => [r.ok, r.half])) === J([[false, 'given'], [false, 'taken'], [false, 'taken'], [false, 'given'], [false, 'both']]) && halves.every((r) => r.why === 'EIO'), 'five acts whose write fails: each hears that it is not saved, by its code, and which half stands', halves);
  ok(J(now) === J({ h6: false, h2: [false, true], h3: [false, true], h4: [false, true], h5: [false, false], h7: false }) && mirror === undefined && still === 5 && ears.filter((e) => e[2] === 'not-landed').map((e) => e[0]).sort().join() === 'h4:use,h5:use,h6:use,h7:use', 'given goes back, everywhere at once (the pages, whoever listens); taken stays; of an act that did both the taking stands', { now, ears });
  const twice = await Promise.all([act(() => w.g.set('exit', 'h1:use', { to: [conv(Y)] })), act(() => w.g.set('exit', 'h1:use', { to: [conv(X)] }))]);   // (taken away and given again before either was written: the disk has it so)
  w.lands(); const disk = w.disk().rows.map((r) => `${r.resource} ${r.to.map(GM.principalKey)} but ${r.except.map(GM.principalKey)}`), tail = w.lines().slice(before);
  ok(twice[1].ok && has(w.g, 'exit', 'h1:use', X), 'a right taken away and given again before either was written is as the disk has it, also where that write fails: nobody is told «not saved» of it', twice);
  ok(disk.length === 4 && !w.row('exit', 'h5:use') && w.row('exit', 'h4:use').except.length === 1 && w.row('exit', 'h2:use').to.length === 1 && unsaid === 0 && tail.filter((l) => l.why === 'not-landed').length === 4 && tail.findIndex((l) => l.resource === 'h6:use' && !l.why) < tail.findIndex((l) => l.resource === 'h6:use' && l.why === 'not-landed'), 'the writer writes by itself what stands, and the audit tells then of each act and, behind it, of what was taken back', { disk, tail: tail.map((l) => [l.resource, l.why || l.op]) });
})());
{
  // THE BOUND: the write hangs longer than whoever waits is made to wait, and lands after all
  const late = leg(async (mod) => {
    const w = world({ mod, bound: 60 }); w.g.set('exit', 'h1:use', { to: [conv(X)] }); w.lands();
    w.hang(); const given = w.g.answering(() => w.g.set('exit', 'h1:use', { to: [conv(X), conv(Y)] })).landed(); await w.hangs(); const first = await given, back = has(w.g, 'exit', 'h1:use', Y);
    const again = await w.g.answering(() => w.g.set('exit', 'h1:use', { to: [conv(X)] })).landed(); w.lift(); await until(() => (w.row('exit', 'h1:use') || { to: [] }).to.length === 2 || !w.W.pending(w.F), 'the bytes that were on their way');
    w.lands(); return { first, back, again: again.ok, mem: has(w.g, 'exit', 'h1:use', Y), disk: (w.row('exit', 'h1:use') || {}).to.map(GM.principalKey).join() };
  });
  const [r, noBack] = await Promise.all([late(GS), late(cut(GSF, 'no-take-back-at-the-bound', ["for (const a of lost) if (!a.back && !a.taking && inIt(a, air, (k, y, x) => between(k, y, x).gives)) takeBack([...a.keys.keys()], air);", '']))]);
  ok(!r.first.ok && r.first.half === 'given' && r.first.why === 'queued' && !r.back && !r.again && !r.mem && r.disk === GM.principalKey(conv(X)) && noBack.back && noBack.first.ok, 'past the bound the person hears «not saved», and it is so: the right is taken back, and also where the bytes that held it land after that, the write behind them takes it out of the file (RED, nothing is taken back there: the right stays in force, and is said to be saved, while no disk has it)', { r, noBack });
}

{
  // WHAT THE DISK MAY HAVE IS MORE THAN WHAT LANDED LAST: the bytes on their way, and those whose thread was lost with them
  const again = leg(async (G) => { const w = world({ mod: G, bound: 300 }), D = ['exit', 'h1:use']; w.g.set(...D, { to: [conv(X), conv(Z)] }); w.lands(); w.hang(); w.g.set(...D, { to: [conv(Z)] }); await w.hangs(); const r = await w.g.answering(() => w.g.set(...D, { to: [conv(X), conv(Z)] })).landed(), m = [has(w.g, ...D, X), has(w.g, ...D, Z)]; w.lift(); w.lands(); return [r.half, ...m, w.row(...D).to.length]; });
  const [ag, agRed] = await Promise.all([again(GS), again(cut(GSF, 'the-last-alone', ['takeBack([...a.keys.keys()], air);', 'takeBack([...a.keys.keys()]);']))]);
  ok(J(ag) === J(['given', false, true, 1]) && agRed[1] === true, 'a right taken away in a write that hangs, and given again past the bound of whoever gives it: it is not given, for the bytes on their way do not have it (RED, compared with what landed last alone: it stays, by a write that is on no disk)', { ag, agRed });
  // WHOEVER ASKED BEHIND ANOTHER: less than was given a moment before, or the very same again. None of the first one's giving is on the disk, so none of the second's is
  const behind = leg(async (G) => { const w = world({ mod: G }), D = ['channel-api', 'c1'], F2 = ['exit', 'h2:use'], ask = (fn) => w.g.answering(fn).landed(), api = (tier) => ({ to: [{ ...conv(X), tier }] }); w.g.set('exit', 'h9:use', { to: [conv(Z)] }); w.lands(); w.fails(true);
    const h = await Promise.all([ask(() => w.g.set(...D, api('write-all'))), ask(() => w.g.set(...D, api('read'))), ask(() => w.g.set(...F2, { to: [EVERY] })), ask(() => w.g.set(...F2, { to: [EVERY], except: [conv(X)] }))]); const left = [...w.g.rowsFor(...D), ...w.g.rowsFor(...F2)].length; w.lands(); return [h.map((r) => r.half || 'saved').join(), left]; });
  const third = leg(async (G) => { const w = world({ mod: G, bound: 300 }), D = ['exit', 'h1:use'], put = () => w.g.answering(() => w.g.set(...D, { to: [conv(X)] })).landed(); put(); w.lands(); w.hang(); w.g.remove(...D); await w.hangs(); const h = await Promise.all([put(), put()]), m = has(w.g, ...D, X); w.lift(); w.lands(); return [h.map((r) => r.half || 'saved').join(), m]; });
  const unheard = ['if (!a.taking && a.keys.has(c.k) && between(c.k, left, a.keys.get(c.k)).gives) { if (!a.back)', 'if (false) { if (!a.back)'], [be, beRed] = await Promise.all([GS, cut(GSF, 'unheard', unheard)].map((G) => Promise.all([behind(G), third(G)])));
  ok(J(be) === J([['given,given,given,given', 0], ['given,given', false]]) && beRed[0][0].includes('saved') && beRed[1][0].includes('saved'), 'one gives, the next takes some of it back again, or asks for the very same, and neither write lands: the row is as it was before both, and both hear «not saved» (RED, the second changed nothing for the better in memory: it is told «saved» of a row that is not there)', { be, beRed });
  /** a store over a writer that this suite answers for, call by call */
  const byHand = (G, before) => { const dir = folder('hand-'), said = [], asks = []; fs.mkdirSync(dir, { recursive: true }); if (before) fs.writeFileSync(path.join(dir, 'grants.json'), J(before)); let job = null;
    const g = G.create({ dataDir: dir, log: (l) => said.push(String(l)), writer: { dirty: (f, o) => { job = o; }, durable: (f, { answer }) => { asks.push(answer); }, whyNotDurable: () => ({ why: 'failed', code: 'EIO' }), pending: () => false, flushSync: () => ({ left: [] }) } });
    const ends = (err) => { job.produce(); for (const a of asks.splice(0)) a(!err); job.onWritten(!err, err || null); }, eio = Object.assign(new Error('made up'), { code: 'EIO' }); return { g, said, ends, eio, asks, job: () => job }; };
  const dropped = async (G) => { const { g, ends, eio } = byHand(G), D = ['exit', 'h1:use']; g.set(...D, { to: [conv(Z)] }); ends(); g.set(...D, { to: [conv(Z), conv(X)] }); ends(Object.assign(new Error('its thread was lost'), { code: 'EDROPPED', posted: true })); const p = g.answering(() => g.set(...D, { to: [conv(Z)] })).landed(); ends(eio); return (await p).half || 'saved'; };
  const [dr, drRed] = await Promise.all([dropped(GS), dropped(cut(GSF, 'never-there', ['if (f && err.posted) for (', 'if (false) for (']))]);
  ok(dr === 'taken' && drRed === 'saved', 'a write whose thread was lost with it may be on the disk: whoever takes away what it gave, by a write that fails, hears that it is not on disk yet (RED, it is said to be saved, and a restart may bring the right back)', { dr, drRed });
  const lostTwice = async (G) => { const { g, ends, eio } = byHand(G), D = ['exit', 'h1:use'], gone = () => Object.assign(new Error('its thread was lost'), { code: 'EDROPPED', posted: true }); g.set(...D, { to: [conv(Z)] }); ends(); g.set(...D, { to: [conv(Z), conv(X)] }); ends(gone()); g.set(...D, { to: [conv(Z)] }); ends(gone()); const p = g.answering(() => g.set(...D, { to: [conv(Z)] })).landed(); ends(eio); return (await p).half || 'saved'; };
  const [lt, ltRed] = await Promise.all([lostTwice(GS), lostTwice(cut(GSF, 'the-last-lost', ['doubt.set(k, [...l, x]);', 'doubt.set(k, [x]);']))]);
  ok(lt === 'taken' && ltRed === 'saved', '…and where two in a row were lost, each of them may be there: the right that the first one gave is not «taken away on the disk» by the second (RED, the last one alone is remembered)', { lt, ltRed });
  const inThem = async (G) => { const { g, ends, asks, job } = byHand(G), D = ['exit', 'h1:use'], ask = (to) => g.answering(() => g.set(...D, { to })).landed(); g.set(...D, { to: [conv(X), conv(Z)] }); ends(); const a = ask([conv(X), conv(Z), conv(Y)]); job().produce(); const b = ask([conv(Z), conv(Y), group('tg-w')]); asks.shift()(false); job().onWritten(true, null); ends(); return [(await a).half, (await b).half, g.rowsFor(...D)[0].to.length]; };
  const [it, itRed] = await Promise.all([inThem(GS), inThem(cut(GSF, 'before-its-own-landing', ['const on = ok ? flying : null;', 'const on = null;']))]);
  ok(J(it) === J(['given', 'given', 1]) && itRed[1] === 'both', 'one asks to give and to take, behind a change that ran past its bound: what it gave is taken back with that one\'s, and it hears of the giving alone as the bytes land that hold its taking (RED, judged by the disk of before them: «not on disk yet» of what is there)', { it, itRed });
  const repair = (G) => { const { g, said, ends, eio } = byHand(G, { v: 1, rows: [{ door: 'exit', resource: 'h1:use', to: 'who knows', except: [] }] }); g.set('exit', 'h1:use', { to: [conv(X)] }); for (let i = 0; i < 4; i++) ends(eio); return [has(g, 'exit', 'h1:use', X), said.filter((l) => l.includes('were not saved')).length]; };
  const rp = repair(GS), rpRed = repair(cut(GSF, 'at-each-try', ['if (!v.gives || (!v.takes && disk.was === was)) continue;', 'if (!v.gives) continue;']));
  ok(J(rp) === '[false,1]' && rpRed[1] === 4, 'a row that nobody can read is given anew, and the disk refuses it four times: what was given is taken back once, and said once (RED, at each try)', { rp, rpRed });
}

console.log('③ «nothing to change» is not «landed»');
{
  const base0 = (w) => { w.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X)] }); w.g.set('channel-reach', 'c1', { to: [EVERY], except: [conv(X)] }); w.lands(); };
  const code = (r) => (r.ok ? `yes ${r.added.length}` : r.code), noOnDisk = (w, k) => ['exit', 'channel-reach'].every((d) => (w.row(d, d === 'exit' ? 'h1:use' : 'c1') || { except: [] }).except.some((e) => e.key === k));
  // two asks inside ONE write that hangs
  const twoAsks = leg(async (mod) => {
    const w = world({ mod }); base0(w); w.hang(); const said = [code(w.g.leaveOutAlong(X, Y))]; await w.hangs(); said.push(code(w.g.leaveOutAlong(X, Y))); const early = noOnDisk(w, Y), owes = !!w.g.leftOutWaits(Y), asks = []; w.g.onLanded(() => asks.push(code(w.g.leaveOutAlong(X, Y))));
    let told = false; const wait = w.g.leftOutLanding(Y).then(() => { told = true; }); await turn(); const early2 = told; w.lift(); await wait; said.push(code(w.g.leaveOutAlong(X, Y))); w.lands(); return { said: said.join(' / '), early, owes, early2, landed: noOnDisk(w, Y), asks: asks[asks.length - 1], left: w.g.leftOutOwed().length, waitsOnDisk: (w.disk().outWaits || []).length };
  });
  const [two, blind] = await Promise.all([twoAsks(GS), twoAsks(cut(GSF, 'memory-is-enough', ['return inTheAir([...from, String(to)]) ? {', 'return false ? {']))]);
  ok(two.said === 'not_landed / not_landed / yes 0' && !two.early && two.owes && !two.early2 && two.landed && two.asks === 'yes 0' && two.left === 0 && two.waitsOnDisk === 0 && blind.said === 'yes 2 / yes 0 / yes 0' && !blind.early, 'two asks inside one write that hangs: neither is answered «yes» before the rows that hold the no are on the disk; whoever waits is told as they land, and nothing is owed any more (RED, judged by memory: the second finds nothing to change and says yes, with no such row on the disk)', { two, blind });
  // the first write fails, the second lands
  BESIDE.push(leg(async () => {
  const w = world(); base0(w); w.fails(true); const s1 = code(w.g.leaveOutAlong(X, Y)); let gaveUp = false; w.g.leftOutLanding(Y).then(() => { gaveUp = true; }); await w.failed(); await until(() => gaveUp, 'the word of the failed write');
  const s2 = code(w.g.leaveOutAlong(X, Y)), mem = has(w.g, 'exit', 'h1:use', Y), onDisk = noOnDisk(w, Y), owed = w.g.leftOutOwed(), news = []; w.g.onLanded((l) => news.push(l.length)); w.fails(false); await until(() => noOnDisk(w, Y), 'the writer to try again by itself');
  await until(() => w.g.leftOutOwed().length === 0, 'the store to ask itself at the landing'); const s3 = code(w.g.leaveOutAlong(X, Y));
  ok(s1 === 'not_landed' && s2 === 'not_landed' && !mem && !onDisk && J(owed) === J([Y]) && s3 === 'yes 0' && news.length >= 1, 'the first write fails and the second, the writer\'s own, lands: «not yet» till then, though memory leaves it out all the time; then yes, without anybody asking for it', { s1, s2, s3, mem, onDisk, news });
  })());
  // a hub that ends in between: the one that waits is asked for at the next start
  const k = world(); base0(k); k.hang(); k.g.leaveOutAlong(X, Y); await k.hangs(); const copy = path.join(ROOT, 'ended'); fs.cpSync(k.data, path.join(copy, 'data'), { recursive: true, filter: (f) => !f.includes('.tmp-') }); k.lift();
  const n = world({ dir: copy }), gone = !n.g.leftOutWaits(Y) && has(n.g, 'exit', 'h1:use', Y), asked = [code(n.g.leaveOutAlong(X, Y))]; n.lands(); asked.push(code(n.g.leaveOutAlong(X, Y)));
  ok(gone && J(asked) === J(['not_landed', 'yes 0']) && noOnDisk(n, Y), 'a hub that ends in between knows nothing of it, which is why the window may not have held that conversation yet: the next start asks for it from the beginning', { gone, asked });
  // A PERSON'S LATER WORD on one that is on its way: taken off a list again it is not put back, by the next ask or by the store's own at the landing; and a no that the one before is given meanwhile goes along as well
  const later = leg(async (mod) => { const w = world({ mod }); base0(w); w.hang(); const first = code(w.g.leaveOutAlong(X, Y)); await w.hangs(); const off = w.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X)], removeExcept: [conv(Y)] }).ok, more = w.g.set('exit', 'h2:use', { to: [EVERY], except: [conv(X)] }).ok, again = code(w.g.leaveOutAlong(X, Y));
    w.lift(); w.lands(); await until(() => !w.g.leftOutWaits(Y), 'the store to ask itself at the landing'); const then = code(w.g.leaveOutAlong(X, Y)); w.lands(); return [first, off, more, again, then, has(w.g, 'exit', 'h1:use', Y), has(w.g, 'exit', 'h2:use', Y), has(w.g, 'channel-reach', 'c1', Y)]; });
  const [la, laRed] = await Promise.all([later(GS), later(cut(GSF, 'put-back', [' takenOff(c.k, was[i], c.next);', '']))]);
  ok(J(la) === J(['not_landed', true, true, 'not_landed', 'yes 0', true, false, false]) && laRed[5] === false, 'a person takes the next one off one list while that is on its way, and leaves the one before out of another thing: it stays off the first, and is left out of the second as well (RED, that it was taken off is kept nowhere: the next ask puts it back)', { la, laRed });
  const NEWS = { door: 'channel-watch', resource: 'conversation:mail-1/c-1', to: [], except: [], blocks: [{ key: `agent:${X}`, at: 5, by: 'user' }] }; ok(GM.leaveOutAlong(NEWS, X, Y).added === 1 && GM.leaveOutAlong(NEWS, X, Y, ['blocks']).added === 0 && GM.leaveOutAlong(NEWS, X, Y, ['except']).added === 1, 'the same of a channel\'s notice, each list for itself');
  // a row that another act put on its way a moment before
  const other = leg(async (mod) => {
    const v = world({ mod }); v.g.set('exit', 'h1:use', { to: [EVERY] }); v.lands(); v.hang(); v.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X), conv(Y)] }); await v.hangs(); const a = code(v.g.leaveOutAlong(X, Y));
    const press = v.g.answering(() => v.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X), conv(Y)] })); let heard = null; press.landed().then((r) => { heard = r.ok; }); await turn(); await turn(); const early = heard; v.lift(); await until(() => heard !== null, 'the answer'); return { a, changed: press.value.changed, early, heard, after: code(v.g.leaveOutAlong(X, Y)) };
  });
  const [o, oRed] = await Promise.all([other(GS), other(cut(GSF, 'the-same-is-landed', ['  function sameInTheAir(k, note = null, taking = false) {\n', '  function sameInTheAir(k, note = null, taking = false) {\n    return {};\n'], ['hearActs(ctx.acts.length || !(open.size || aside.size) ? ctx.acts : [{', 'hearActs(ctx.acts.length || true ? ctx.acts : [{']))]);
  ok(o.a === 'not_landed' && o.changed === false && o.early === null && o.heard === true && o.after === 'yes 0' && oRed.early === true, 'a person has just put both names there and the write is on its way: the ask that finds nothing to change is answered «not yet», and the same press a second time waits for the disk too (RED: it is told «saved» at once)', { o, oRed });
  over();
}

{
  // a row that is owed by no act of anybody: a conversation's new id
  const shown = leg(async (G) => { const w = world({ mod: G, bound: 300 }), D = ['exit', 'h1:use']; w.g.set(...D, { to: [conv(X)] }); w.lands(); w.fails(true); w.g.moveConversation(X, Y); await w.failed(); const r = await w.g.answering(() => w.g.set(...D, { to: [conv(Y)] })).landed(); w.lands(); const then = await w.g.answering(() => w.g.set(...D, { to: [conv(Y)] })).landed(); return [r.half || 'saved', then.ok]; });
  const [sh, shRed] = await Promise.all([shown(GS), shown(cut(GSF, 'by-nobody', ['aside.set(c.k, n); ', '']))]);
  ok(J(sh) === '["taken",true]' && shRed[0] === 'saved', 'a row has a conversation\'s new id in memory alone, and a person saves it as shown: «not on disk yet», and «saved» once it is (RED, nothing to change, so it is said to be saved: the disk has the old id)', { sh, shRed });
  // a chat of a team was cleared, and its shares go by the next one's name (row B-5418): a move as well
  const TEAM = 'tg-one', OTHER = 'tg-two', N1 = 'claude:dddddddd-4444-4000-8000-000000000004', sh2 = (key, from, team = TEAM) => ({ kind: 'member', team, key, from }), D2 = ['exit', 'h1:use'], shares = (r) => ((r && r.to) || []).filter((e) => e.kind === 'member').map(GM.principalKey).sort(), names = (...l) => l.map(GM.principalKey).sort();
  const rename = (g) => g.moveShares(TEAM, X, N1), byHand = (g) => { const [r] = g.rowsFor(...D2), its = (e) => e.kind === 'member' && (e.key === X || e.from === X); return !r || !r.to.some(its) ? { ok: true } : g.set(...D2, { to: r.to.map((e) => (its(e) ? { ...e, key: e.key === X ? N1 : e.key, from: e.from === X ? N1 : e.from } : e)), except: r.except, removePlaces: r.to.filter(its).map(GM.principalKey) }, 'team'); };
  const clears = leg(async (go) => { const w = world({ bound: 300 }); w.g.set(...D2, { to: [conv(Z), sh2(X, Z), sh2(Y, X)] }); w.lands(); w.fails(true); const p = GS.landing(w.g, () => go(w.g)); await w.failed(); const r = await p, mem = shares(w.g.rowsFor(...D2)[0]), disk = shares(w.row(...D2)); w.lands(); const later = await GS.landing(w.g, () => go(w.g)); w.lands(); return [r.ok, mem, disk, later.ok, shares(w.row(...D2))]; });
  const NEW1 = names(sh2(N1, Z), sh2(Y, N1)), OLD1 = names(sh2(X, Z), sh2(Y, X)), [cl, clRed] = await Promise.all([clears(rename), clears(byHand)]);
  ok(J(cl) === J([false, NEW1, OLD1, true, NEW1]) && J([clRed[1], clRed[4]]) === J([[], []]), 'a chat of a team is cleared while the disk refuses: its shares go by the next one\'s name in memory, whoever asked hears that it is not on the disk yet, and it lands with the next write (RED, one right given beside one taken: neither stands, for good)', { cl, clRed });
  const moved = (to, more = {}) => GM.moveShares({ door: D2[0], resource: D2[1], to, except: [], at: 1, by: 'user', ...more }, TEAM, X, N1), pure = moved([conv(X), sh2(X, Z), sh2(N1, Z), sh2(X, N1), sh2(Y, X, OTHER)]);
  ok(pure.moved === 2 && J(pure.row.to.map(GM.principalKey)) === J([conv(X), sh2(N1, Z), sh2(Y, X, OTHER)].map(GM.principalKey)) && moved([sh2(X, N1)]).row === null && moved([sh2(X, Z)], { door: 'vault-use', resource: 'secrets:secret:made-up#secret' }).moved === 0 && GM.normRow({ door: 'vault-use', resource: 'secrets:secret:made-up#secret', to: [sh2(X, Z)], except: [], at: 1, by: 'user' }).ok && moved([conv(X)]).moved === 0, 'in that team alone, and no more than there was: a share that stands already is one, one between the two of them is none, the person\'s own word stays where it is, and the vault\'s row is the vault\'s to write', pure);
  // an entry of the vault that waits for a person's Save keeps none of the other rows' landings back
  const both = leg(async (G) => { const w = world({ mod: G }), ID = 'secrets:secret:made-up#secret'; w.g.markedBy('vault-use', () => ({ ok: false, code: 'marks_undecided', error: 'made up' })); w.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X)] }); w.g.set('vault-use', ID, { to: [{ ...EVERY, hosts: ['192.168.1.1'], mac: 'a'.repeat(64) }], except: [conv(X)] }); w.lands(); w.hang(); const first = w.g.leaveOutAlong(X, Y); await w.hangs(); w.lift(); w.lands(); return [first.code, w.g.leaveOutAlong(X, Y).code, w.row('exit', 'h1:use').except.length]; });
  const [bo, boRed] = await Promise.all([both(GS), both(cut(GSF, 'the-vault-first', ['    if (no) return no;', '    if (no || undecided) return no || undecided;']))]);
  ok(J(bo) === J(['not_landed', 'marks_undecided', 2]) && boRed[0] === 'marks_undecided', 'the next conversation is left out of two rows, one of them an entry of the vault that nobody has till a person saves it: the answer is «not landed» till the other one is on the disk (RED, the vault\'s answer comes first: that conversation answers before its no is written)', { bo, boRed });
}

console.log('④ one snapshot: the rows, the number of the ids, the audit lines and what waits, noted together and given back together');
{
  const run = leg(async (mod) => {
    const w = world({ mod, ids: true }), raw = (k) => k.replace('claude:', ''); w.g.set('exit', 'h1:use', { to: [conv(raw(X))] }); w.g.set('exit', 'full:use', { to: [EVERY], except: [conv(raw(X)), ...Array.from({ length: GM.LIST_MAX - 1 }, (_, i) => conv(`claude:filler-${i}`))] }); w.lands(); const began = w.lines().length;
    // in one write that will fail: a grant, a change of an id, a no that cannot be written (a full list)
    const ch = { from: raw(X), to: raw(Z), at: Date.now(), program: 'claude' }, change = w.list.add(ch); w.hang(); w.fails(true); w.g.set('exit', 'h2:use', { to: [conv(Y)] }); w.g.followIds(); w.g.leaveOutAlong(raw(Z), raw(Y)); await w.hangs();
    // …and something newer while it is in the air
    w.g.set('exit', 'h3:use', { to: [], except: [conv(Y)] }); w.lift(); await w.failed(); await turn(); const midDisk = w.disk(), midLines = w.lines().length - began; w.lands();
    const d = w.disk(), lines = w.lines().slice(began).map((l) => `${l.op}${l.why ? ` ${l.why}` : ''} ${l.resource || ''}`.trim());
    return { change: change.n, mid: { followed: midDisk.followed === change.n, lines: midLines, waits: (midDisk.outWaits || []).length }, followed: d.followed === change.n, moved: !!(w.row('exit', 'h1:use') || { to: [] }).to.find((e) => e.key === raw(Z)), waits: (d.outWaits || []).map((x) => `${x.from.includes(raw(Z))}:${x.to === raw(Y)}:${x.code}`).join(), lines, h2: !!w.row('exit', 'h2:use'), h3: !!w.row('exit', 'h3:use') };
  });
  const r = await run(GS), iOf = (l, re) => l.findIndex((x) => re.test(x)), inOrder = (l) => { const at3 = [/^set h2:use$/, /h1:use/, /^set h3:use$/, /not-landed h2:use/].map((re) => iOf(l, re)); return at3.every((i) => i >= 0) && at3[0] < at3[1] && at3[1] < at3[2] && at3[2] < at3[3]; };
  ok(!r.mid.followed && r.mid.lines === 0 && r.mid.waits === 0 && r.followed && r.moved && r.waits === 'true:true:too_many' && !r.h2 && r.h3 && inOrder(r.lines) && new Set(r.lines).size === r.lines.length, 'a write that fails tells none of its three, and the next that lands tells all of them, once each: the number with the rows moved by it, the no that waits, and the audit lines in front of those that came in between', r);
  const [lost, turned] = await Promise.all([run(cut(GSF, 'lines-lost', ['if (f) { owedLines = [...f.lines, ...owedLines]; waitsDue = waitsDue || f.waits; }', 'if (f) { waitsDue = waitsDue || f.waits; }'])), run(cut(GSF, 'lines-behind', ['owedLines = [...f.lines, ...owedLines]', 'owedLines = [...owedLines, ...f.lines]']))]);
  ok(iOf(lost.lines, /^set h2:use$/) < 0 && !inOrder(turned.lines), 'RED: the lines of a failed write not given back are in no audit; given back behind the newer ones, the audit tells a story in the wrong order', { lost: lost.lines, turned: turned.lines });
}
{
  // THE NUMBER: said to be on the disk with the bytes that hold it, not with a later one that memory has by then
  const run = leg(async (mod) => {
    const w = world({ mod, ids: true }), raw = (k) => k.replace('claude:', '');
    w.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(raw(X))] }); w.lands(); const t = Date.now(), a = w.list.add({ from: raw(X), to: raw(Y), at: t, program: 'claude' }); w.hang(); w.g.followIds(); await w.hangs();
    const b = w.list.add({ from: raw(Y), to: raw(Z), at: t + 1, program: 'claude' }); w.g.followIds();
    const off = w.g.onLanded(() => { off(); w.S.holdUntil('grants.json'); }); w.lift();   // (the first bytes go, the ones behind them hang)
    await until(() => w.S.applied('grants.json').filter((x) => x === 'hold').length === 2, 'the second write to reach the thread'); const mid = w.waits(), midN = w.disk().followed === a.n, midRow = w.row('exit', 'h1:use').except.map((e) => e.key).join(); w.lift(); w.lands(); return { mid: mid === a.n ? 'the first' : mid === undefined ? 'nobody waits' : mid === b.n ? 'the second' : String(mid), midRow, midN, end: w.waits(), lasts: w.disk().followed === b.n, row: w.row('exit', 'h1:use').except.map((e) => e.key).join() };
  });
  const [r, early] = await Promise.all([run(GS), run(cut(GSF, 'number-of-memory', ['if (ids) ids.landed(place, f.number);', 'if (ids) ids.landed(place);']))]);
  ok(r.mid === 'the first' && r.midN && r.midRow === Y.replace('claude:', '') && r.lasts && r.row === Z.replace('claude:', '') && early.mid !== 'the first', 'two changes of an id, the second while the first is in the air: the list remembers this store by the number in the bytes that landed (RED, by the one in memory: a hub that ends then has a file at the first change, and nobody that follows the second)', { r, early });
}

console.log('④ b a right that goes on under another name');
{
  // nobody's giving: over one write that fails it stays, is owed, and lands. What a person gave or took there a moment before goes along and is judged by itself, for what the disk has of that row goes by the new name too
  const A1 = 'da-1', B1 = 'da-2', id = (k) => k.replace('claude:', ''), on = (w, res) => [X, Y].filter((k) => has(w.g, 'window', res, k)).length, goes = (w) => w.g.goesOn('window', A1, B1, 'keeper');
  const byHand = (w) => w.g.setMany([{ door: 'window', resource: B1, to: w.g.rowsFor('window', A1)[0].to }, { door: 'window', resource: A1, to: [] }], 'keeper');
  const stands = leg(async (go) => { const w = world(); w.g.set('window', A1, { to: [conv(X)] }); w.lands(); w.fails(true); go(w); await w.failed(); await turn(); const mem = [on(w, A1), on(w, B1)]; w.lands(); return [mem, !!w.row('window', B1), !!w.row('window', A1)]; });
  // the disk has X; Y is given, and while that write is out the window is started again. `late`: that write lands, and the one behind it is refused
  const given = leg(async (go, late, G) => {
    const w = world({ mod: G }), onDisk = (res) => ((w.row('window', res) || {}).to || []).length; w.g.set('window', A1, { to: [conv(X)] }); w.lands(); w.hang(); if (!late) w.fails(true);
    const said = w.g.answering(() => w.g.set('window', A1, { to: [conv(X), conv(Y)] })).landed(); await w.hangs(); go(w); if (late) w.g.onLanded(() => w.fails(true)); w.lift(); const r = await said; await w.failed(); await turn(); const mem = [on(w, A1), on(w, B1)]; w.lands(); return [r.half || r.ok, mem, onDisk(A1), onDisk(B1)];
  });
  const [st, stRed, gi, giRed, la, laRed] = await Promise.all([stands(goes), stands(byHand), given(goes), given(goes, false, cut(GSF, 'the-old-name-alone', ['      for (const m of [open, doubt, ...(flying ? [flying.rows] : []), ...[...asked].map((x) => x.keys)]) { const x = m.get(a); if (!x) continue; [x].flat().forEach(as); m.delete(a); m.set(b, x); }\n', ''])), given(goes, true), given(byHand, true)]);
  ok(J(st) === J([[0, 1], true, false]) && J(stRed[0]) === J([0, 0]), 'a share goes on under a window\'s new name while the disk refuses: it stands there, and lands with the next write (RED, a change like any other: whoever had it has it nowhere)', { st, stRed });
  ok(J(gi) === J(['given', [0, 1], 0, 1]) && giRed[0] === true && giRed[1][1] === 2, 'one more was let in a moment before, and that write fails: whoever is on the disk stays, under the new name, the other goes back, and the person hears so (RED: «saved» is said, and both stand)', { gi, giRed });
  ok(J(la) === J([true, [0, 2], 0, 2]) && laRed[1][1] === 0, 'that write lands and the one behind it is refused: both are on the disk, under the old name, and both stay (RED, a change like any other: neither does)', { la, laRed });
  // one row of several conversations (the sign-in's «Always»): one is taken off, that write is out, and another one gets its lasting id
  const K1 = 'webui:w1', DOOR = 'sign-in-place', keys = (r) => ((r && r.to) || []).map((e) => e.key);
  const named = leg(async (G) => {
    const w = world({ mod: G }); w.g.set(DOOR, 'ssh', { to: [conv(X), conv(K1)] }); w.g.set('exit', 'h1:use', { to: [conv(K1)] }); w.lands(); w.fails(true); const no = w.g.answering(() => w.g.set(DOOR, 'ssh', { to: [conv(K1)] })).landed();
    const m = w.g.moveConversation(K1, id(Y), 'sign-in-notice', { only: { door: DOOR, resource: 'ssh' } }), r = await no; await turn(); const mem = keys(w.g.rowsFor(DOOR, 'ssh')[0]); w.lands(); return [m.moved.length, r.half, mem, keys(w.row(DOOR, 'ssh')), keys(w.row('exit', 'h1:use'))];
  });
  const [na, naRed] = await Promise.all([named(GS), named(cut(GSF, 'the-disk-has-the-old-name', ['if (its(k)) Object.assign(x, { was: on(x.was), had: on(x.had) });', '']))]);
  ok(J(na) === J([1, 'taken', [id(Y)], [id(Y)], [K1]]) && naRed[2].length === 0, 'one of a row\'s conversations gets its lasting id while another one\'s going is on its way, and that write fails: it stays under that id, there and at no other door (RED: it is out, and nobody took it away)', { na, naRed });
}

console.log('⑤ a deleted Task Group, and the vault\'s marked members');
{
  const w = world({ bound: 300 }), T = 'tg-gone'; w.g.set('exit', 'h1:use', { to: [group(T), conv(X)] }); w.g.set('exit', 'h2:use', { to: [EVERY], except: [group(T)] }); w.g.set('group-visibility', T, { to: [EVERY] }); w.lands();
  w.fails(true); const taken = await w.g.answering(() => w.g.dropGroup(T, 'to')).landed(), opened = await w.g.answering(() => w.g.dropGroup(T, 'except')).landed(), m = { h1: [has(w.g, 'exit', 'h1:use', X), has(w.g, 'exit', 'h1:use', Y, [T])], h2: [has(w.g, 'exit', 'h2:use', Y), has(w.g, 'exit', 'h2:use', Y, [T])], own: w.g.rowsFor('group-visibility', T).length }; w.lands();
  ok(taken.half === 'taken' && opened.half === 'given' && J(m) === J({ h1: [true, false], h2: [true, false], own: 0 }) && w.row('exit', 'h2:use').except.length === 1 && w.g.dropGroup(T, 'except').changed.length === 1, 'the write of its delete fails: what it was given is gone, and the row that leaves it out still does (an exception that names it never turns into an opening); the delete asked again takes that one', { taken, opened, m });
  over();
}
{
  const KEY = crypto.randomBytes(32), vaultOf = () => { const v = { st: 'unlocked', state: () => v.st, macOf: (label, body) => (v.st === 'unlocked' ? crypto.createHmac('sha256', KEY).update(`${label}\n${body}`).digest('hex') : null) }; return v; };
  const ID = 'secrets:secret:made-up#secret', member = (key, hosts) => ({ ...conv(key), hosts }), H1 = '192.168.1.1', H2 = '192.168.1.2';
  const mk = (w, mod = UG, vault = vaultOf(), stale = []) => ({ vault, stale, ug: mod.create({ grants: () => w.g, vault, dataDir: w.data, now: () => Date.now() + (w.ahead || 0), log: () => { }, onStale: (x) => stale.push(x) }) });
  const NAMES = { [X]: 'X', [Y]: 'Y', [Z]: 'Z' }, verified = (ug) => ((ug.rowsOf(ID)[0] || {}).to || []).map((e) => `${NAMES[e.key] || e.id || e.kind}:${VU.scopesOf(e).filter((s) => s.kind === 'host').map((s) => s.host).sort().join('+')}`).sort().join(), side = (w) => { try { return JSON.parse(fs.readFileSync(path.join(w.data, 'vault-use-marks.json'), 'utf8')).res[ID] ?? null; } catch { return null; } };
  /** a hub that ended at this moment: another store over a copy of what the disk has → who may use the entry there with no card, and the false alarms */
  const life = (w, vault, mod = UG, over = () => { }) => { const dir = folder('next-'); fs.cpSync(w.data, path.join(dir, 'data'), { recursive: true, filter: (f) => !f.includes('.tmp-') }); over(path.join(dir, 'data')); const n = world({ dir }); return { n, k: mk(n, mod, vault) }; };
  const next = (w, vault, mod = UG) => { const { k } = life(w, vault, mod); return { who: verified(k.ug), alarms: k.stale.length }; };
  const S = (ug, to, except) => ug.setRow(ID, { to, ...(except ? { except, removeExcept: [] } : {}) }, { reauthed: true });
  // THE SIDECAR BEHIND THE ROW: written with the row's landing, not before it
  const order = leg(async (mod) => {
    const w = world(), k = mk(w, mod); if (!S(k.ug, [member(X, [H1])]).ok) throw new Error('the harness: the first Save'); w.lands(); const g0 = side(w); w.hang(); const two = S(k.ug, [member(X, [H1]), member(Y, [H1])]); await w.hangs();
    const mid = { ok: two.ok, here: verified(k.ug), side: side(w) === g0, next: next(w, k.vault, mod) }; w.lift(); w.lands(); return { mid, end: { here: verified(k.ug), side: side(w) > g0, next: next(w, k.vault, mod) } };
  });
  const [o, ahead] = await Promise.all([order(UG), order(cut(UGF, 'sidecar-ahead', ['if (!tiedTo || !w || (w.changed === false && !w.waits)) landedMarks(', 'if (true) landedMarks(']))]);
  ok(o.mid.ok && o.mid.here === `X:${H1},Y:${H1}` && o.mid.side && J(o.mid.next) === J({ who: `X:${H1}`, alarms: 0 }) && o.end.side && J(o.end.next) === J({ who: `X:${H1},Y:${H1}`, alarms: 0 }) && ahead.mid.next.who === '' && ahead.mid.next.alarms > 0, 'the vault\'s own file of generations follows the row onto the disk: a hub that ends while the row is on its way finds the row of before, whole (RED, the file ahead of its row: that hub drops every member and tells of a forgery)', { o, ahead });
  // the writes that fail: a right given goes back with the marks the disk has; one narrower than both is marked anew
  const w = world(), k = mk(w); S(k.ug, [member(X, [H1, H2])]); w.lands(); const g0 = side(w); w.fails(true);
  const add = await w.g.answering(() => S(k.ug, [member(X, [H1, H2]), member(Y, [H1])])).landed(), was = verified(k.ug); w.lands(); const afterBack = { here: verified(k.ug), next: next(w, k.vault) };
  ok(add.half === 'given' && was === `X:${H1}+${H2}` && J(afterBack) === J({ here: `X:${H1}+${H2}`, next: { who: `X:${H1}+${H2}`, alarms: 0 } }) && k.stale.length === 0, 'a member given by a write that fails is gone again, and the ones the row had before are good at the generation the disk has', { add, was, afterBack, g0, side: side(w) });
  w.fails(true); const swap = await w.g.answering(() => S(k.ug, [member(X, [H1]), member(Y, [H1])])).landed(), anew = verified(k.ug); w.lands(); const n2 = next(w, k.vault);
  ok(swap.half === 'both' && anew === `X:${H1}` && J(n2) === J({ who: `X:${H1}`, alarms: 0 }) && k.stale.length === 0, 'a Save that takes a computer off one and lets another one in: the taking stands, and what is narrower than both carries a mark of its own, here and at a next start', { swap, anew, n2 });
  w.fails(true); const p = w.g.answering(() => S(k.ug, [member(Y, [H1, H2]), member(X, [H1, H2])])); k.vault.st = 'locked'; const locked = await p.landed(); k.vault.st = 'unlocked'; const shut = verified(k.ug); w.lands();
  ok(!locked.ok && !shut.includes('Y') && !shut.includes(H2) && next(w, k.vault).alarms === 0, 'the vault locked by the moment of the failed write: nobody has more than before', { locked, shut });
  // …and one taken out beside one let in, the vault locked by then: no new mark can be made, and the member that nobody touched keeps the one it has
  const stays = leg(async (G) => { const w1 = world({ mod: G }), k1 = mk(w1); S(k1.ug, [member(X, [H1]), member(Z, [H1])]); w1.lands(); w1.fails(true); const p1 = w1.g.answering(() => S(k1.ug, [member(X, [H1]), member(Y, [H1])])); k1.vault.st = 'locked'; const no = await p1.landed(); k1.vault.st = 'unlocked'; const here = verified(k1.ug); w1.lands(); return [no.half, here, next(w1, k1.vault)]; });
  const [st, stRed] = await Promise.all([stays(GS), stays(cut(GSF, 'nobody-stays', ['m.mark(resource, next) || asMarked(resource, o, next, m, back);', 'm.mark(resource, next) || { row: null, note: null };']))]);
  ok(J(st) === J(['both', `X:${H1}`, { who: `X:${H1}`, alarms: 0 }]) && stRed[1] === '', '…the one taken out is out, the one let in is not in, and the one that nobody touched stands, here and at a next start (RED, a row that cannot be marked anew is emptied: that one is gone for good)', { st, stRed });
  // …and one more left out beside one let in, the vault locked by then: a mark is made over that list too, so nobody's holds, and none can be made. Nobody has decided that row: its members stay in it and are let in nowhere, till a Save does
  const narrowed = leg(async (G) => { const w1 = world({ mod: G }), k1 = mk(w1); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.fails(true); const p1 = w1.g.answering(() => S(k1.ug, [member(X, [H1]), member(Z, [H1])], [conv(Y)])); k1.vault.st = 'locked'; const no = await p1.landed(); k1.vault.st = 'unlocked'; const r = w1.g.rowsFor('vault-use', ID)[0], here = [r.to.length, r.except.length, verified(k1.ug), (k1.ug.publicFor(ID) || {}).unverifiedWhy || null]; w1.lands();
    const { k: k2 } = life(w1, k1.vault), then = [verified(k2.ug), (k2.ug.publicFor(ID) || {}).unverifiedWhy || null, k2.stale.length]; S(k1.ug, [member(X, [H1])], [conv(Y)]); w1.lands(); return [no.half, here, then, verified(k1.ug), next(w1, k1.vault)]; });
  const [na, naRed] = await Promise.all([narrowed(GS), narrowed(cut(GSF, 'emptied-for-want-of-a-mark', ['{ row: next, note: m.undecide(resource), undecided: true }', '{ row: { ...next, to: [] }, note: o.note || null }']))]);
  ok(J(na) === J(['both', [1, 1, '', 'marks_undecided'], ['', 'marks_undecided', 0], `X:${H1}`, { who: `X:${H1}`, alarms: 0 }]) && naRed[1][0] === 0, 'a Save lets one in and leaves another out, the vault is locked, and the disk refuses it: whoever was in the row is in it yet, waits for a Save as one nobody has decided, here and at a next start, and that Save lets them in (RED: they are gone from the row, and nobody is asked)', { na, naRed });
  // A ROW OF THE VAULT CHANGED BY ANOTHER HAND: a Task Group in it is deleted
  const GONE = 'tg-gone', withGroup = [member(X, [H1]), { ...group(GONE), hosts: [H1] }];
  const first = leg(async (mod) => { const w1 = world(), k1 = mk(w1); S(k1.ug, withGroup); w1.lands(); const { n, k: k2 } = life(w1, k1.vault, mod); n.fails(true); const r = await n.g.answering(() => n.g.dropGroup(GONE, 'to')).landed(), here = verified(k2.ug); n.lands(); return [r.half, here, next(n, k1.vault)]; });
  const [fi, fiRed] = await Promise.all([first(UG), first(cut(UGF, 'tied-at-a-write', ['  try { writing(); } catch { }', '  ']))]);
  ok(J(fi) === J(['taken', `X:${H1}`, { who: `X:${H1}`, alarms: 0 }]) && fiRed[1] === '', 'a start at which nothing was written in the vault\'s rows yet, a Task Group in one of them is deleted, and that write fails: the other members stand (RED, the store hears how a row is marked at the first write alone: they are all gone)', { fi, fiRed });
  const behind = leg(async (G) => { const w1 = world({ mod: G }), k1 = mk(w1); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.hang(); w1.g.set('exit', 'h9:use', { to: [conv(X)] }); await w1.hangs(); S(k1.ug, [...withGroup, member(Y, [H1])]); w1.g.dropGroup(GONE, 'to'); w1.lift(); w1.lands(); return next(w1, k1.vault); });
  const [be, beRed] = await Promise.all([behind(GS), behind(cut(GSF, 'the-note-goes', ['const note = c.note || (o && o.note) || null;', 'const note = c.note || null;']))]);
  ok(J(be) === J({ who: `X:${H1},Y:${H1}`, alarms: 0 }) && beRed.who === '' && beRed.alarms > 0, 'a Save of that row that is not on its way yet as the Task Group is deleted: they land together, and the generation of the Save with them (RED, the delete has none and takes that of the Save away: a next start drops every member and tells of a forgery)', { be, beRed });
  // «BEFORE» IS WHAT WAS VOUCHED FOR: a member whose mark does not hold gave nobody anything, so it is not what a failed write goes back to
  const MARKS = 'vault-use-marks.json', lost = async (w1, vault, mod) => { fs.writeFileSync(path.join(w1.data, MARKS), '{ torn'); const k1 = mk(w1, mod, vault); await until(() => (k1.ug.publicFor(ID) || {}).unverifiedWhy === 'marks_undecided', 'the row to be undecided'); return k1; }, why = (ug) => (ug.publicFor(ID) || {}).unverifiedWhy || null;
  const undone = leg(async (mod, bound) => {
    const w1 = world(bound ? { bound } : {}), k0 = mk(w1); S(k0.ug, [member(X, [H1])]); w1.lands(); const k1 = await lost(w1, k0.vault, mod); if (bound) w1.hang(); else w1.fails(true); const p1 = w1.g.answering(() => S(k1.ug, bound ? [member(X, [H1]), member(Y, [H1])] : [member(X, [H1])])); if (bound) await w1.hangs();
    const no = await p1.landed(), here = [verified(k1.ug), why(k1.ug)]; w1.lift(); w1.lands(); const { k: k2 } = life(w1, k0.vault); return { half: no.half || 'saved', here, after: [verified(k1.ug), why(k1.ug), k1.stale.length], next: [verified(k2.ug), why(k2.ug), k2.stale.length] };
  });
  const BACK = ['', 'marks_undecided'], [un, unRed] = await Promise.all([undone(UG), undone(cut(UGF, 'as-they-lie', ['vouched, landed: landedMarks }', 'landed: landedMarks }']))]);
  ok(J(un) === J({ half: 'given', here: BACK, after: [...BACK, 0], next: [...BACK, 0] }) && unRed.half !== 'given' && unRed.here[0] === `X:${H1}`, 'a row whose marks were lost is saved as it stands, and that write fails: nobody had it before, so nobody has it, and the person hears «not saved» (RED, compared with the row as it lies: nothing changed, it is said to be saved, and is handed out)', { un, unRed });
  const [late, lateRed] = await Promise.all([undone(UG, 300), undone(cut(UGF, 'decided-for-good', ['undecided: !!note.undecided }', 'undecided: false }']), 300)]);
  ok(J(late) === J({ half: 'given', here: BACK, after: [...BACK, 0], next: [...BACK, 0] }) && (lateRed.next[1] !== 'marks_undecided' || lateRed.next[2] > 0), '…the same Save with one more, past the bound of whoever waits, and landing after all: the write behind it lays the row back, and that nobody has decided it, here and at a next start (RED, the file says it is decided: the row of before does not hold, and a forgery is told of)', { late, lateRed });
  const forged = leg(async (mod) => { const w1 = world(), k0 = mk(w1); S(k0.ug, [member(X, [H1])]); w1.lands(); const { n, k: k1 } = life(w1, k0.vault, mod, (data) => { const f = path.join(data, 'grants.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); d.rows.find((r) => r.resource === ID).to.push({ ...member(Z, [H1, H2]), mac: 'f'.repeat(64) }); fs.writeFileSync(f, J(d)); }); n.fails(true); const r = await n.g.answering(() => S(k1.ug, [{ ...EVERY, hosts: [H1] }])).landed(); return [r.half, verified(k1.ug), n.g.rowsFor('vault-use', ID)[0].to.length]; });
  const [fo, foRed] = await Promise.all([forged(UG), forged(cut(UGF, 'as-they-lie-2', ['vouched, landed: landedMarks }', 'landed: landedMarks }']))]);
  ok(J(fo) === J(['given', `X:${H1}`, 2]) && foRed[1].includes('Z'), 'somebody wrote a member into the file by hand; a person lets everybody in, and that write fails: the forged one is where it was, vouched for by nobody (RED, compared with the row as it lies: it is marked, and may use the entry)', { fo, foRed });
  // THE SIDECAR'S OWN WRITE FAILS: it is owed, and goes at the first look some seconds later; and no two of them have one number
  const owes = leg(async (mod) => { const w1 = world(), k1 = mk(w1, mod), f = path.join(w1.data, MARKS); S(k1.ug, [member(X, [H1])]); w1.lands(); fs.rmSync(f); fs.mkdirSync(path.join(f, 'x'), { recursive: true }); S(k1.ug, [member(X, [H1]), member(Y, [H1])]); w1.lands(); fs.rmSync(f, { recursive: true }); verified(k1.ug); const soon = side(w1); w1.ahead = 6000; verified(k1.ug); return [soon, side(w1) > 0, next(w1, k1.vault)]; });
  const [ow, owRed] = await Promise.all([owes(UG), owes(cut(UGF, 'owed-for-good', ['if (due.size && now() >= dueAgain) {', 'if (false) {']))]);
  ok(J(ow) === J([null, true, { who: `X:${H1},Y:${H1}`, alarms: 0 }]) && owRed[1] === false, 'the disk refuses the file of generations as the row lands: it is written at the first look a few seconds later, not at each one before (RED, never again: a next start tells of a forgery)', { ow, owRed });
  const numbers = leg(async (mod) => { const w1 = world({ bound: 300 }), k1 = mk(w1, mod), seen = []; S(k1.ug, [member(X, [H1])]); w1.lands(); w1.g.onLanded(() => seen.push(JSON.parse(fs.readFileSync(path.join(w1.data, MARKS), 'utf8')).gen)); w1.hang(); const p1 = w1.g.answering(() => S(k1.ug, [member(X, [H1]), member(Y, [H1])])).landed(); await w1.hangs(); await p1; w1.lift(); w1.lands(); return { seen, next: next(w1, k1.vault) }; });
  const [nu, nuRed] = await Promise.all([numbers(UG), numbers(cut(UGF, 'one-number-twice', ['if (genSeq <= markGen) genSeq = markGen + 1; ', ''], ['genSeq = Math.max(genSeq, markGen) + 1; signAhead(); said();', 'said();']))]);
  ok(nu.seen.length === 2 && nu.seen[1] > nu.seen[0] && J(nu.next) === J({ who: `X:${H1}`, alarms: 0 }) && nuRed.seen.length === 2 && nuRed.seen[1] === nuRed.seen[0], 'a Save that lands past the bound after all, and the row of before laid back behind it: each of the two files has a number of its own (RED, one number for both: the earlier one could be laid back over the later)', { nu, nuRed });
  // THE VAULT LOCKED BETWEEN THE SAVE AND ITS LANDING, and the hub ends before the next unlock: the file of generations was marked with the Save
  const shutBehind = leg(async (mod) => { const w1 = world(), k1 = mk(w1, mod); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.hang(); S(k1.ug, [member(X, [H1]), member(Y, [H1])]); await w1.hangs(); k1.vault.st = 'locked'; w1.lift(); w1.lands(); const { k: k2 } = life(w1, k1.vault); k1.vault.st = 'unlocked'; return { who: verified(k2.ug), alarms: k2.stale.length }; });
  const [sb, sbRed] = await Promise.all([shutBehind(UG), shutBehind(cut(UGF, 'not-marked-ahead', ['; else signAhead(); pageSays(id, true); return g; };', '; pageSays(id, true); return g; };']))]);
  ok(J(sb) === J({ who: `X:${H1},Y:${H1}`, alarms: 0 }) && sbRed.who === '' && sbRed.alarms > 0, 'the vault is locked while a Save is on its way, and the hub ends before it is open again: the next start finds the row and its generation (RED, the file waits for the vault: every member is dropped, and a forgery told of)', { sb, sbRed });
  // THE SAME SAVE TWICE while the first is on its way: its generation goes behind the row too
  const emptied = leg(async (mod) => { const w1 = world(), k1 = mk(w1, mod); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.hang(); S(k1.ug, []); await w1.hangs(); S(k1.ug, []); const mid = next(w1, k1.vault); w1.lift(); w1.lands(); return { mid, rows: w1.disk().rows.length, side: side(w1) === k1.ug.publicFor(ID).rev }; });
  const [em, emRed] = await Promise.all([emptied(UG), emptied(cut(UGF, 'the-second-lands-now', ['(w.changed === false && !w.waits)', 'w.changed === false']))]);
  ok(J(em) === J({ mid: { who: `X:${H1}`, alarms: 0 }, rows: 0, side: true }) && emRed.mid.alarms > 0, 'a row is emptied, and emptied again while that is on its way: a hub that ends then finds the row of before with its generation (RED, the second finds nothing to change and writes its number at once: a forgery is told of)', { em, emRed });
  // A ROW THAT NOBODY HAS DECIDED keeps its members through a Save that fails: they are what the next Save is shown
  const kept = leg(async (G) => { const w1 = world({ mod: G }), k0 = mk(w1); S(k0.ug, [member(X, [H1]), member(Z, [H1])], [conv(Y)]); w1.lands(); const k1 = await lost(w1, k0.vault), W3 = conv('claude:dddddddd-4444-4000-8000-000000000004'); w1.fails(true); const no = await w1.g.answering(() => S(k1.ug, [member(X, [H1]), member(Z, [H1])], [conv(Y), W3])).landed(), r = w1.g.rowsFor('vault-use', ID)[0], here = [r.to.length, r.except.length, verified(k1.ug), why(k1.ug)]; w1.lands(); const { k: k2 } = life(w1, k0.vault); return [no.half, here, [verified(k2.ug), why(k2.ug), k2.stale.length]]; });
  const [kp, kpRed] = await Promise.all([kept(GS), kept(cut(GSF, 'emptied-by-a-failure', ['if (o.was && m.lost && m.lost(resource)) {', 'if (false) {']))]);
  ok(J(kp) === J(['both', [2, 2, '', 'marks_undecided'], ['', 'marks_undecided', 0]]) && kpRed[1][0] === 0, 'a row whose marks were lost is saved with one more left out, and the disk refuses it: that one is left out, and the members stay there, with nobody let in, till a Save lands (RED, they are gone from the row, and nobody is asked about it any more)', { kp, kpRed });
  // THE VAULT LOCKED as the row was changed by another hand, open again by the next Save: who was vouched for is asked then
  const later = leg(async (G) => { const w1 = world(), k0 = mk(w1); S(k0.ug, withGroup); w1.lands(); const dir = folder('next-'); fs.cpSync(w1.data, path.join(dir, 'data'), { recursive: true, filter: (f) => !f.includes('.tmp-') }); { const f = path.join(dir, 'data', 'grants.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); d.rows.find((r) => r.resource === ID).to.push({ ...member(Z, [H1]), mac: 'f'.repeat(64) }); fs.writeFileSync(f, J(d)); }
    const n = world({ dir, mod: G, bound: 300 }), k1 = mk(n, UG, k0.vault); verified(k1.ug); n.fails(true); k0.vault.st = 'locked'; await n.g.answering(() => n.g.dropGroup(GONE, 'to')).landed(); k0.vault.st = 'unlocked'; const r = await n.g.answering(() => S(k1.ug, [member(X, [H1]), member(Z, [H1])])).landed(); return [r.half, verified(k1.ug)]; });
  const [la, laRed] = await Promise.all([later(GS), later(cut(GSF, 'never-asked-again', ['if (x.had === undefined) x.had = vouched(k, x.was, null, true); return x;', 'return x;']))]);
  ok(J(la) === J(['both', `X:${H1}`]) && laRed[1].includes('Z'), 'a Task Group in the row is deleted while the vault is locked, and the disk refuses that; with the vault open a person saves a member that somebody had written in by hand, and that fails too: it is not let in (RED, the row as it lies is what was before: it is marked, and may use the entry)', { la, laRed });
  // A ROW THIS RELEASE CANNOT READ beside them: it lets nobody in, and keeps no other one from being read or decided
  const ID2 = 'secrets:secret:made-up-too#secret', odd = leg(async (mod) => { const w1 = world(), k0 = mk(w1); S(k0.ug, [member(X, [H1])]); w1.lands(); const { n, k: k1 } = life(w1, k0.vault, mod, (data) => { const f = path.join(data, 'grants.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); d.rows.push({ door: 'vault-use', resource: ID2, to: 'who knows', except: [] }); fs.writeFileSync(f, J(d)); fs.writeFileSync(path.join(data, MARKS), '{ torn'); });
    await until(() => why(k1.ug) !== 'marks_unread', 'the marks to be read again'); let read = null; try { read = (k1.ug.rowsOf(ID2)[0] || { to: [] }).to.length; } catch (e) { read = e.name; } let saved = null; try { saved = k1.ug.setRow(ID2, { to: [member(Y, [H1])] }, { reauthed: true }).ok; } catch (e) { saved = e.name; } n.lands(); return [why(k1.ug), read, saved, k1.stale.length]; });
  const [od, odRed] = await Promise.all([odd(UG), odd(cut(UGF, 'every-to-is-a-list', ['const lies = Array.isArray(row.to) ? row.to : [], to', 'const lies = row.to || [], to'], ['Array.isArray(r.to) && r.to.length &&', '(r.to || []).length &&']))]);
  ok(J(od) === J(['marks_undecided', 0, true, 0]) && odRed[0] !== 'marks_undecided' && odRed[1] === 'TypeError', 'a row whose list is no list, in a file whose marks were lost: it lets nobody in, a person can save it anew, and the good row beside it waits for a Save (RED: it cannot be read or saved at all, and the good one is taken for a forged one)', { od, odRed });
  // WHAT IS LAID BACK IS WHO WAS VOUCHED FOR, also out of a row that is on its way itself: another hand wrote that one, and it has whatever lay there
  const byHandIn = (w1) => { const dir = folder('next-'); fs.cpSync(w1.data, path.join(dir, 'data'), { recursive: true, filter: (f) => !f.includes('.tmp-') }); const f = path.join(dir, 'data', 'grants.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); d.rows.find((r) => r.resource === ID).to.push({ ...member(Z, [H1]), mac: 'f'.repeat(64) }); fs.writeFileSync(f, J(d)); return dir; };
  const through = leg(async (G) => { const w1 = world(), k0 = mk(w1); S(k0.ug, withGroup); w1.lands(); const n = world({ dir: byHandIn(w1), mod: G, bound: 300 }), k1 = mk(n, UG, k0.vault); verified(k1.ug); n.hang(); n.g.dropGroup(GONE, 'to'); await n.hangs(); const r = await n.g.answering(() => S(k1.ug, [member(X, [H1]), member(Y, [H1])])).landed(); const here = verified(k1.ug); n.lift(); n.lands(); return [r.ok, here, next(n, k0.vault).who]; });
  const [th, thRed] = await Promise.all([through(GS), through(cut(GSF, 'as-it-lies-in-the-air', ['disk === o || disk.had === undefined ? disk.was : disk.had', 'disk.was']))]);
  ok(J(th) === J([false, `X:${H1}`, `X:${H1}`]) && thRed[1].includes('Z') && thRed[2].includes('Z'), 'a member that somebody wrote in by hand, a Task Group of that row deleted, and one more let in behind it, past the bound: the row that is laid back holds the one member that was vouched for (RED, the row on its way as it lies: the forged one is marked with the others, and may use the entry for good)', { th, thRed });
  // THE NUMBERS THAT MEMORY HAS ARE THE ONES THAT LAND: a row left with no member, and one laid back past its bound, with the vault locked behind them
  const empty = leg(async (G) => { const w1 = world({ mod: G }), k1 = mk(w1); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.fails(true); await w1.g.answering(() => S(k1.ug, [member(Y, [H1])])).landed(); w1.lands(); const rows = w1.disk().rows.length; w1.hang(); k1.ug.setRow(ID2, { to: [member(Y, [H1])] }, { reauthed: true }); await w1.hangs(); k1.vault.st = 'locked'; w1.lift(); w1.lands(); const { k: k2 } = life(w1, k1.vault); k1.vault.st = 'unlocked'; return [rows, ((k2.ug.rowsOf(ID2)[0] || {}).to || []).length, k2.stale.length]; });
  const [mt, mtRed] = await Promise.all([empty(GS), empty(cut(GSF, 'a-number-that-never-lands', ['disk.was : disk.had, note = o.note || null, had', 'disk.was : disk.had, note = null, had']))]);
  ok(J(mt) === J([0, 1, 0]) && mtRed[1] === 0 && mtRed[2] > 0, 'the one member of a row is changed for another one, and the disk refuses it: nobody is left in it; the next entry that is saved, with the vault locked before it lands, is good at the next start (RED, the number of the empty row is told to nobody: the file never matches again, and that Save is taken for a forged one)', { mt, mtRed });
  const laidBack = leg(async (mod) => { const w1 = world({ bound: 300 }), k1 = mk(w1, mod); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.hang(); const p1 = w1.g.answering(() => S(k1.ug, [member(X, [H1]), member(Y, [H1])])).landed(); await w1.hangs(); await p1; k1.vault.st = 'locked'; w1.lift(); w1.lands(); const { k: k2 } = life(w1, k1.vault); k1.vault.st = 'unlocked'; return { who: verified(k2.ug), alarms: k2.stale.length }; });
  const [lb, lbRed] = await Promise.all([laidBack(UG), laidBack(cut(UGF, 'back-unsigned', ['genSeq = Math.max(genSeq, markGen) + 1; signAhead(); said(); return { ...d, back: true };', 'said(); return { ...d, back: true };']))]);
  ok(J(lb) === J({ who: `X:${H1}`, alarms: 0 }) && lbRed.who === '' && lbRed.alarms > 0, 'a Save past its bound is taken back, the vault is locked, and the first bytes land after all, the row of before behind them: it is good at the next start (RED, no file of generations was signed for it: every member is dropped, and a forgery told of)', { lb, lbRed });
  // NOTHING LEFT TO TAKE AWAY, while the taking is on its way: each door of the row waits for it
  const told = (fn) => new Promise((done) => { const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { done(this.statusCode === 200 ? 'saved' : b.grantHalf); return this; }, setHeader() { } }; GS.answerAfterLanding({ method: 'POST' }, res, () => { res.json(fn()); }); });
  const again = leg(async (mod) => { const w1 = world(), k1 = mk(w1, mod), P = GM.principalKey(conv(X)); S(k1.ug, [member(X, [H1])]); w1.lands(); w1.hang(); w1.fails(true); const all = [told(() => k1.ug.revoke(ID, P))]; await w1.hangs(); all.push(told(() => k1.ug.revoke(ID, P)), told(() => k1.ug.revokeWindow(ID, P)), told(() => k1.ug.drop(ID))); w1.lift(); const said = await Promise.all(all); w1.lands(); return [...said, await told(() => k1.ug.drop(ID))]; });
  const [ag, agRed] = await Promise.all([again(UG), again(cut(UGF, 'gone-here-is-gone', ['g.asItStands?.(U.DOOR, String(id)); ', '']))]);
  ok(J(ag) === J(['taken', 'taken', 'taken', 'taken', 'saved']) && J(agRed) === J(['taken', 'saved', 'saved', 'saved', 'saved']), 'a member is taken out, and the disk refuses it; the same asked again, its hour asked back, and the entry dropped, before that landed: each hears that it is not on disk yet (RED, memory has nothing left to take away: «saved», of a row that a restart brings back)', { ag, agRed });
  over();
}

console.log('⑤ b the step of a start that brings the lists of before into this store');
{
  // the file itself is made there, though nothing was carried: not on the disk ⇒ no «done», it runs again at the next start
  const MF = 'src/server/grants-migration.js', step = leg(async (M) => { const w = world({ bound: 300 }); w.fails(true); let said = 'done'; try { M.migrate({ dataDir: w.data, store: w.g }); } catch (e) { said = e.message; } const there = !!w.disk(); w.lands(); let again = 'done'; try { M.migrate({ dataDir: w.data, store: w.g }); } catch (e) { again = e.message; } return [said, there, again, !!w.disk()]; });
  const [mi, miRed] = await Promise.all([step(require(at(MF))), step(cut(MF, 'done-all-the-same', ["if (st.file && !st.onDisk()) throw new Error('grants.json is not on disk yet');", '']))]);
  ok(mi[0] !== 'done' && !mi[1] && mi[2] === 'done' && mi[3] && miRed[0] === 'done' && !miRed[1], 'a start with nothing to carry and a disk that refuses the file: the step is not done, and is at the next one (RED: «done», with no file; a later start takes that for one that was deleted)', { mi, miRed });
}

console.log('⑥ the reply of a request, and a step that waits');
{
  const w = world(); w.g.set('exit', 'h1:use', { to: [conv(X)] }); w.lands();
  const ask = (method, fn) => { const got = [], res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { got.push([this.statusCode, b]); return this; }, setHeader() { }, headersSent: false }; GS.answerAfterLanding({ method }, res, () => { Promise.resolve().then(() => fn(res)); }); return got; };
  w.hang(); const posts = ask('POST', (res) => { const r = w.g.set('exit', 'h2:use', { to: [conv(X)] }); res.json({ success: true, id: 'made', ok: r.ok }); }), other = ask('POST', (res) => res.json({ success: true })), reads = ask('GET', (res) => res.json({ rows: w.g.rowsOfDoor('exit').length })), refused = ask('POST', (res) => { w.g.set('exit', 'h2:run', { to: [conv(X)] }); res.status(400).json({ error: 'no' }); });
  await w.hangs(); await turn(); const early = [posts, other, reads, refused].map((x) => x.length); w.lift(); await until(() => posts.length, 'the reply');
  ok(J(early) === '[0,1,1,1]' && J(posts[0]) === J([200, { success: true, id: 'made', ok: true }]), 'the reply of a request that changed a grant goes out as it is on the disk; one that changed none, a read, and one refused by itself are not held', { early, posts });
  w.lands(); w.fails(true); const no = ask('POST', (res) => { w.g.set('exit', 'h3:use', { to: [conv(X)] }); res.json({ success: true, id: 'made', notOnDisk: 'another store\'s word' }); }), half = ask('POST', (res) => { w.g.remove('exit', 'h1:use'); res.json({ ok: true }); }); await until(() => no.length && half.length, 'both replies');
  ok(no[0][0] === 503 && J(no[0][1]) === J({ success: false, id: 'made', ok: false, code: 'not_written', error: GS.NOT_SAVED.given, grantHalf: 'given' }) && half[0][0] === 503 && half[0][1].grantHalf === 'taken' && half[0][1].error === GS.NOT_SAVED.taken, 'one whose write failed is answered «not saved», in the words of the half that stands, with what the act itself had to say (an id it made)', { no, half });
  // a step behind the landing
  w.lands(); const steps = []; w.hang(); const p = w.g.landing(() => w.g.set('exit', 'h4:use', { to: [conv(X)] }), () => { steps.push('gone'); return { ok: true, done: 1 }; }), refusedNow = w.g.landing(() => w.g.set('no-such-door', 'x', { to: [conv(X)] }), () => steps.push('never')); await w.hangs(); await turn(); const held = steps.length; w.lift(); const done = await p, atOnce = (w.lands(), w.g.landing(() => w.g.set('exit', 'h4:use', { to: [conv(X)] }), () => ({ ok: true, at: 'once' })));
  w.fails(true); const lost = await w.g.landing(() => w.g.set('exit', 'h5:use', { to: [conv(X)] }), () => steps.push('never')); w.lands();
  ok(held === 0 && done.done === 1 && J(steps) === '["gone"]' && refusedNow.ok === false && typeof refusedNow.then !== 'function' && atOnce.at === 'once' && lost.ok === false && lost.code === 'not_written' && lost.half === 'given' && lost.error === GS.NOT_SAVED.given, 'a step that must not go before the grants are on the disk goes behind the landing, once, and not at all where the write failed; a refusal, and a step with nothing on its way, are answered at once', { held, done, steps, refusedNow, atOnce, lost });
  over();
}

console.log('⑦ a file that appeared, and who holds a window');
{
  const w = world(); fs.writeFileSync(w.F, J({ v: 1, rows: [{ door: 'exit', resource: 'theirs:use', to: [conv(Y)], except: [] }] })); const bytes = fs.readFileSync(w.F, 'utf8'), r = await w.g.landing(() => w.g.set('exit', 'h1:use', { to: [conv(X)] })), t = w.g.set('exit', 'h1:use', { to: [conv(X)] });
  ok(!r.ok && r.code === 'not_written' && fs.readFileSync(w.F, 'utf8') === bytes && !has(w.g, 'exit', 'h1:use', X) && t.code === 'store_unreadable' && w.said.some((l) => l.includes('is there now')), 'the file was not there at the start and is there at the first write: nothing is written over it, and every grant is refused by name till a start reads it', { r, t, said: w.said });
  over();
}
{
  const WS = require(at('src/server/window-standing.js')), w = world(), n = world(); w.g.set('exit', 'h1:use', { to: [EVERY], except: [conv(X)] }); w.lands();
  const along = WS.alongIn(() => w.g, () => 'a row'), raw = (k) => k; w.hang(); const first = along('w1', [raw(X)], Y); await w.hangs(); const second = along('w1', [raw(X)], Y), leaves = along.leaves([Y]), owes = along.owes(Y); w.lift(); await w.g.leftOutLanding(Y); const then = along('w1', [raw(X)], Y); n.stop();
  ok(first === 'not_landed' && second === 'not_landed' && leaves === true && owes === true && then === true, 'what a window asks before its next conversation may answer at any door: «not landed» till the no is on the disk, for each ask, then yes', { first, second, leaves, owes, then });
  over();
}
await Promise.all(BESIDE); clearInterval(alive); report();
