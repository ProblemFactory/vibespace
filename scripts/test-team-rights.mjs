#!/usr/bin/env node
// test-team-rights — MAY ONE MEMBER OF A TEAM DO THIS TO ANOTHER? (row B-5418, 主开发 r18273 / r18276 / r18278, lane bl-design; src/team-rights.js over src/team-record.js).
//   ① the lead may do each act to each member and has it from nobody; a member that was given nothing may do nothing
//   ② a row gives its one act over whom it says: the team, those one opened oneself, or by name
//   ③ along a road the reach only gets smaller; two roads to one member add up; only what may be passed on goes on
//   ④ a right stands while a road leads back to its source: a circle holds up nothing, and what hung on a right that is gone is gone
//   ⑤ nobody acts on the lead, nobody on itself, and nobody who is not in the team acts or is acted on
//   ⑥ another lead: what was given from the lead's place stands, what the new one was given before is gone, and the one before keeps nothing
//   ⑦ drawn teams, circles and all: the verdict equals a second reading of the rule written another way, and it ends
//   ⑧ who may give which right over whom, and who may take which back: no more than one has to pass on, and nothing that was given from the lead's place
// Run: node scripts/test-team-rights.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const RIGHTS = 'src/team-rights.js', RECORD = 'src/team-record.js', R = require('../' + RIGHTS), TR = require('../' + RECORD);
const MK = mutantCopies('team-rights', REPO), without = (anchor, to, name, file = RIGHTS) => MK.load(file, anchored(text(file), anchor, to, name), name);

const L = 'claude:c-lead', A = 'claude:c-a', B = 'codex:c-b', C = 'claude:c-c', D = 'codex:c-d', E = 'claude:c-e', OUT = 'claude:c-out', HERE = [L, A, B, C, D, E], REST = [A, B, C, D, E];
/** a team as the store hands it out: `rows` [to, act, over, by = the lead's place, may it be passed on], `opened` [who, by whom] */
const team = (rows = [], { opened = [], lead = L, here = HERE, rec = TR } = {}) => rec.read({ lead, members: opened.map(([key, by]) => ({ key, by })), manage: rows.map(([to, act, over, by = null, pass = false]) => ({ to, act, over, by, pass })) }, here);
/** whom `by` may do `act` to, asked one by one of the verdict itself */
const reach = (rights, t, act, by, here = HERE) => here.filter((on) => rights.may(t, here, { act, by, on }).ok);
const code = (t, ask, rights = R, here = HERE) => { const r = rights.may(t, here, ask); return r.ok ? 'yes' : r.code; };

// ── ① the lead ────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const t = team(), each = TR.ACTS.filter((a) => !TR.TO_NOBODY.includes(a));
  ok(TR.ACTS.length === 8 && same(TR.TO_NOBODY, ['open', 'report']) && each.every((act) => same(reach(R, t, act, L), REST)) && TR.TO_NOBODY.every((act) => code(t, { act, by: L }) === 'yes'), '① the lead may do each act to each member, with no row that says so', each.map((act) => [act, reach(R, t, act, L).length]));
  ok(TR.ACTS.every((act) => REST.every((by) => !R.may(t, HERE, { act, by, on: by === A ? B : A }).ok)) && same(R.rightsOf(t, HERE, A), []), '① a member that was given nothing may do nothing');
  ok(Object.keys(R.DOES).length === TR.ACTS.length && TR.ACTS.every((a) => R.DOES[a]), '① each act has its words in a refusal');
  const none = team([[A, 'end', 'team']], { lead: null });
  ok(same([L, A].map((by) => code(none, { act: 'end', by, on: B })), ['nobody_leads', 'nobody_leads']) && code(null, { act: 'end', by: L, on: A }) === 'no_team' && code(t, { act: 'delete', by: L, on: A }) === 'bad_args', '① nobody leads: nobody has a right, also by a row that stands; a group that is no team and an act nobody has are refused by name');
}

// ── ② what a row gives ────────────────────────────────────────────────────────────────────────────────────────────────
{
  const opened = [[C, A], [D, B], [E, A], [B, L]], t = team([[A, 'end', 'own'], [B, 'set', 'team'], [C, 'words', [D, E, OUT]], [D, 'open', 'own']], { opened });
  const all = (rights) => [reach(rights, t, 'end', A), reach(rights, t, 'set', B), reach(rights, t, 'words', C), code(t, { act: 'open', by: D }, rights)];
  ok(same(all(R), [[C, E], [A, C, D, E], [D, E], 'yes']), '② over those one opened oneself, over the team, over whom it names; and to open members', all(R));
  ok(!reach(R, t, 'set', A).length && !reach(R, t, 'end', B).length && code(t, { act: 'open', by: A }) === 'no_right', '② one act is not another: who may stop may not change, and who opened a member may do nothing to it by that alone');
  const wide = without('k === OWN ? opened.get(to) || [] : [at(k)]', 'k === OWN ? all : [at(k)]', 'its-own-is-everybody'); ok(same(reach(wide, t, 'end', A), [B, C, D, E]), '② red: a copy that takes «its own» for the whole team');
  ok(same(R.rightsOf(t, HERE, A), [{ act: 'end', over: [C, E], pass: [] }]) && same(R.rightsOf(t, HERE, D), [{ act: 'open', over: [], pass: false }]) && same(R.whoMay(t, HERE, 'end', C), [L, A]) && same(R.whoMay(t, HERE, 'end', L), []), '② the same told for a page: what one may do, and who may do it to a member', [R.rightsOf(t, HERE, A), R.whoMay(t, HERE, 'end', C)]);
}

// ── ③ the reach along a road ──────────────────────────────────────────────────────────────────────────────────────────
{
  const t = team([[A, 'end', [B, C], null, true], [D, 'end', 'team', A, true], [E, 'end', 'team', D]]);
  const wider = without('const reach = r.over.filter((k) => from.pass.has(k));', 'const reach = r.over;', 'a-row-gives-what-it-says');
  ok(same([A, D, E].map((k) => reach(R, t, 'end', k)), [[B, C], [B, C], [B, C]]) && same(reach(wider, t, 'end', E), [A, B, C, D]), '③ who may do it to two and passes it on «over the team» gives those two (red: a copy that gives what the row says)', [A, D, E].map((k) => reach(R, t, 'end', k)));
  const two = team([[A, 'end', [B], null, true], [C, 'end', [D], null, true], [E, 'end', 'team', A], [E, 'end', 'team', C]]); ok(same(reach(R, two, 'end', E), [B, D]), '③ two roads to one member add up', reach(R, two, 'end', E));
  const late = team([[E, 'end', 'team', D], [D, 'end', 'team', A, true], [A, 'end', [B], null, true], [A, 'end', [C], null, true]]); ok(same(reach(R, late, 'end', E), [B, C]), '③ the order of the rows is nothing: what a member gets later goes on along the same road', reach(R, late, 'end', E));
  const held = team([[A, 'end', 'team'], [B, 'end', [C], A], [D, 'end', 'team', null, true], [D, 'end', [E]]]), passes = without('r.pass ? reach : [], r.pass, r.all && from.wide)', 'reach, true, true)', 'each-right-is-passed-on');
  ok(!reach(R, held, 'end', B).length && same(reach(passes, held, 'end', B), [C]), '③ a right given without «may be passed on» goes no further (red: a copy that passes each on)');
  const some = team([[A, 'end', 'team'], [A, 'end', [C], null, true], [B, 'end', 'team', A]]); ok(same(reach(R, some, 'end', A), [B, C, D, E]) && same(reach(R, some, 'end', B), [C]), '③ over everybody for oneself and over one to pass on: one is what goes on', [reach(R, some, 'end', A), reach(R, some, 'end', B)]);
  const open = team([[A, 'open', 'own', null, true], [B, 'open', 'own', A], [C, 'open', 'own', B]]); ok(same([A, B, C].map((by) => code(open, { act: 'open', by })), ['yes', 'yes', 'no_right']), '③ to open members goes on in the same way, though it reaches nobody');
}

// ── ④ the source ──────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const circle = [[A, 'end', 'team', B, true], [B, 'end', 'team', A, true]], alone = team(circle), fed = team([[A, 'end', [C, D], null, true], ...circle]);
  const rowsAlone = without('const next = lead || place ? ACTS.map((act) => { add(lead, act, all, all, true, true); return `${lead} ${act}`; }) : [];', 'const next = lead ? HERE_ALL() : []; function HERE_ALL() { const out = []; for (const k of here) for (const act of ACTS) { add(k, act, k === lead ? all : [], all, true, true); out.push(`${k} ${act}`); } return out; }', 'each-giver-is-a-source');
  ok(!reach(R, alone, 'end', A).length && !reach(R, alone, 'end', B).length && same(reach(rowsAlone, alone, 'end', A), [B, C, D, E]), '④ two who gave a right to each other hold up nothing (red: a copy where each giver is a source)', [reach(R, alone, 'end', A), reach(rowsAlone, alone, 'end', A)]);
  ok(same([A, B].map((k) => reach(R, fed, 'end', k)), [[C, D], [C, D]]), '④ fed from the lead, the same circle carries what it was fed and no more', [A, B].map((k) => reach(R, fed, 'end', k)));
  const each = team([[A, 'end', [B]], [B, 'end', [A]]]); ok(same([A, B].map((k) => reach(R, each, 'end', k)), [[B], [A]]), '④ two may manage each other, where the lead said so');
  const rows = [[A, 'end', 'team', null, true], [B, 'end', 'team', A, true], [C, 'end', 'team', B]], cut = (i) => reach(R, team(rows.filter((_, j) => j !== i)), 'end', C).length;
  ok(reach(R, team(rows), 'end', C).length === 4 && cut(0) === 0 && cut(1) === 0, '④ a row taken back anywhere on the road takes what hung on it, though the rows behind it still lie there');
  ok(!reach(R, team(rows, { here: HERE.filter((k) => k !== B) }), 'end', C, HERE.filter((k) => k !== B)).length, '④ …and so does a member that left the team');
}

// ── ⑤ whom nobody touches ─────────────────────────────────────────────────────────────────────────────────────────────
{
  const each = TR.ACTS.filter((a) => !TR.TO_NOBODY.includes(a)), t = team(each.flatMap((act) => [[A, act, 'team', null, true], [B, act, [L, A, B, C], null, true]])), touch = (rights) => each.filter((act) => [A, B].some((by) => rights.may(t, HERE, { act, by, on: L }).ok || rights.may(t, HERE, { act, by, on: by }).ok)).length;
  const noLead = without("if (to && to === s.lead) return no('on_lead'", "if (to && to === 7) return no('on_lead'", 'the-lead-by-its-name');
  ok(touch(R) === 0 && each.every((act) => code(t, { act, by: A, on: L }) === 'on_lead' && code(t, { act, by: A, on: A }) === 'on_oneself' && code(t, { act, by: L, on: L }) === 'on_oneself'), '⑤ no act on the lead and none on oneself, by whatever row, and the lead does none to itself');
  ok(touch(noLead) === 0 && code(t, { act: 'end', by: B, on: L }, noLead) === 'no_right', '⑤ …and beside the refusal by name no row reaches the lead either');
  const self = without("if (to && to === who) return no('on_oneself'", "if (to && to === 7) return no('on_oneself'", 'a-member-ends-itself'); ok(self.may(t, HERE, { act: 'end', by: A, on: A }).ok, '⑤ red: a copy without that question lets a member of the whole team\'s rights act on itself');
  ok(code(t, { act: 'end', by: OUT, on: A }) === 'not_in_team' && code(t, { act: 'end', by: A, on: OUT }) === 'no_member' && code(t, { act: 'end', by: A }) === 'no_member' && code(t, { act: 'open', by: '' }) === 'not_in_team', '⑤ who is not in the team neither acts nor is acted on, and an act names its member');
  const r = R.may(team(), HERE, { act: 'end', by: A, on: B }); ok(r.ask === L && r.why.includes('stop'), '⑤ a refusal says what was asked for and whom to ask', r);
  const bare = team([['c-a', 'end', ['webui:c-b']]]); ok(same(reach(R, bare, 'end', A), [B]) && code(bare, { act: 'end', by: 'c-a', on: 'c-b' }) === 'yes', '⑤ one conversation by another spelling of its name is that one, in a row and in the question', reach(R, bare, 'end', A));
}

// ── ⑥ another lead ────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const raw = { lead: L, members: [], manage: [{ to: A, act: 'end', over: 'team', by: null, pass: true }, { to: B, act: 'end', over: [C], by: A }, { to: C, act: 'set', over: [D], by: null }, { to: C, act: 'words', over: 'team', by: L }] }, was = JSON.stringify(raw);
  const next = TR.withLead(raw, A), t = TR.read(next, HERE), back = TR.read(TR.withLead(next, L), HERE);
  ok(same([reach(R, t, 'end', A).length, reach(R, t, 'end', B), reach(R, t, 'set', C), reach(R, t, 'end', L), reach(R, t, 'words', C)], [5, [C], [D], [], []]) && JSON.stringify(raw) === was, '⑥ a member leads: what was given from the lead\'s place stands, and whoever led before keeps nothing, nor does what it gave in its own name', [reach(R, t, 'end', A), reach(R, t, 'end', B), reach(R, t, 'set', C), reach(R, t, 'end', L)]);
  ok(!reach(R, back, 'end', A).length && !reach(R, back, 'end', B).length && same(reach(R, back, 'set', C), [D]), '⑥ it leads no more: what it had been given before it led does not come back', back.manage);
  const keeps = without("without('manage', 'to').manage || over(raw).manage", 'over(raw).manage', 'a-new-lead-keeps-its-rows', RECORD), red = keeps.read(keeps.withLead(keeps.withLead(raw, A), L), HERE);
  ok(reach(R, red, 'end', A).length === 4, '⑥ red: a copy that leaves those rows gives them back with the next change', red.manage.length);
  const odd = TR.read({ lead: L, manage: [{ to: A, act: 'end', over: 'team' }, { to: A, act: 'end', over: 'team', by: '' }, { to: A, act: 'end', over: 'team', by: 7 }] }, HERE);
  ok(!odd.manage.length, '⑥ a row that does not say who gave it is not taken for the lead\'s', odd.manage);
}

// ── ⑦ drawn teams ─────────────────────────────────────────────────────────────────────────────────────────────────────
{
  let seed = 5418; const draw = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  /** the rule read from the other end: `k` may do it to `on` (to pass on: `p`) when a row says so and its giver may pass it on over `on`; `seen` = givers on this road, for a road that comes back to one adds nothing */
  const byHand = (t, act, k, on, p, seen = []) => (k === t.lead ? true : t.manage.some((r) => r.act === act && r.to === k && (!p || r.pass) && (r.over === 'team' || r.over.some((x) => (x === 'own' ? t.members.some((m) => m.key === on && m.by === k) : x === on))) && !seen.includes(r.by === null ? t.lead : r.by) && byHand(t, act, r.by === null ? t.lead : r.by, on, true, [...seen, k])));
  let asked = 0, yes = 0; const wrong = [];
  for (let i = 0; i < 400; i++) {
    const rows = Array.from({ length: 4 + draw(9) }, () => [REST[draw(5)], 'end', ['team', 'own', ['own', REST[draw(5)]], [REST[draw(5)], REST[draw(5)]], [REST[draw(5)]]][draw(5)], draw(3) ? REST[draw(5)] : null, draw(3) > 0]), t = team(rows, { opened: REST.map((k) => [k, HERE[draw(6)]]) });
    for (const by of REST) for (const on of REST) if (by !== on) { asked++; const v = R.may(t, HERE, { act: 'end', by, on }).ok; if (v) yes++; if (v !== byHand(t, 'end', by, on, false)) wrong.push([i, by, on, v]); }
  }
  ok(!wrong.length && yes > asked / 20 && yes < asked * 0.95, '⑦ over 400 drawn teams the verdict equals the rule read from the other end', { asked, yes, wrong: wrong.slice(0, 3) });
  const many = Array.from({ length: 50 }, (_, i) => `claude:m-${i}`), ring = team(many.map((k, i) => [k, 'end', 'team', i ? many[i - 1] : null, true]).concat([[many[0], 'end', 'team', many[49], true]]), { here: [L, ...many] });
  ok(reach(R, ring, 'end', many[49], [L, ...many]).length === 49, '⑦ a ring of fifty ends, and the last of it has what the first was given');
}

// ── ⑧ given on, and taken back ────────────────────────────────────────────────────────────────────────────────────────
{
  const t = team([[A, 'end', [B, C], null, true], [A, 'set', 'team'], [A, 'open', [], null, true], [B, 'report', []], [D, 'give', [E]], [E, 'end', [B], A], [B, 'end', [C], A], [E, 'set', 'team', null]], { opened: [[C, A]] });
  const say = (o, rights = R) => { const r = rights.mayPass(t, HERE, o); return r.ok ? [r.by, r.over] : r.beyond ? [r.code, r.beyond] : r.code; }, each = TR.TO_GIVE.filter((a) => !TR.TO_NOBODY.includes(a));
  ok(each.every((act) => same(say({ act, by: L, to: A, over: 'team' }), [null, 'team']) && same(say({ act, person: true, to: A, over: ['own', B] }), [null, ['own', B]])) && same(say({ act: 'report', by: L, to: A, over: 'team' }), [null, []]) && same(TR.TO_GIVE, TR.ACTS.filter((a) => a !== 'context')) && say({ act: 'context', by: L, to: A, over: 'team' }) === 'no_such_right', '⑧ whoever leads and the person give each right that does something, from the lead\'s place; one that is done to nobody is over nobody', each.map((act) => say({ act, by: L, to: A, over: 'team' })));
  ok(same(say({ act: 'end', by: A, to: D, over: [B] }), [A, [B]]) && same(say({ act: 'end', by: A, to: D, over: 'team' }), [A, [B, C]]) && same(say({ act: 'open', by: A, to: D }), [A, []]), '⑧ a member gives on what it may pass on, in its own name; said as the whole team by one that has it over some, it is over those');
  // whom that member opens itself: by one that has it over all of them, whoever comes; by one that has it over names, only where some of those are among them now
  const O = (rows, opened) => { const r = R.mayPass(team([[A, 'end', ...rows]], { opened }), HERE, { act: 'end', by: A, to: D, over: ['own'] }); return r.ok ? [r.over, !!r.bound] : r.code; };
  ok(same(O(['team', null, true], []), [['own'], false]) && same(O([[B, C], null, true], [[C, D], [E, D]]), [[C], true]) && O([[B, C], null, true], [[E, D]]) === 'not_to_pass_on' && O([[B, C], null, true], []) === 'not_to_pass_on' && O(['own', null, true], []) === 'not_to_pass_on' && O(['own'], []) === 'no_right', '⑧ over whom that member opens itself: whoever has the whole team gives the ones to come too, whoever has names gives those of them that are there, by their names, and nobody gives what reaches no one', [O(['team', null, true], []), O([[B, C], null, true], [[C, D]]), O([[B, C], null, true], [[E, D]]), O(['own', null, true], [])]);
  const lax = without('names.filter((k) => k !== OWN && !h.pass.includes(k))', '[]', 'gives-more-than-it-has'), any = without("if (free(act) ? !h.pass : !h.pass.length) return no('not_to_pass_on'", "if (false) return no('not_to_pass_on'", 'each-right-goes-on');
  ok(same(say({ act: 'end', by: A, to: B, over: [C, E] }), ['not_to_pass_on', [E]]) && say({ act: 'set', by: A, to: D, over: [B] }) === 'not_to_pass_on' && say({ act: 'report', by: B, to: D }) === 'not_to_pass_on' && say({ act: 'words', by: A, to: D, over: [B] }) === 'no_right', '⑧ over one it may not pass it on over, a right it has for itself alone, and one it has not: refused by name');
  ok(same(say({ act: 'end', by: A, to: B, over: [C, E] }, lax), [A, [C, E]]) && same(say({ act: 'report', by: B, to: D }, any), [B, []]), '⑧ red: a copy that does not ask over whom it goes on, and one that does not ask whether it goes on at all', [say({ act: 'end', by: A, to: B, over: [C, E] }, lax), say({ act: 'report', by: B, to: D }, any)]);
  const NO = [[{ act: 'end', by: L, to: A, over: [L] }, 'on_lead'], [{ act: 'end', by: L, to: L, over: [A] }, 'on_lead'], [{ act: 'end', by: A, to: A, over: [B] }, 'on_oneself'], [{ act: 'end', by: L, to: A, over: [A] }, 'over_itself'], [{ act: 'end', by: L, to: A, over: [] }, 'over_missing'], [{ act: 'end', by: L, to: A, over: [OUT] }, 'no_member'], [{ act: 'end', by: L, to: OUT, over: [A] }, 'no_member'], [{ act: 'end', by: OUT, to: A, over: [B] }, 'not_in_team'], [{ act: 'delete', by: L, to: A, over: [B] }, 'no_such_right']];
  ok(NO.every(([o, want]) => say(o) === want) && R.mayPass(team([], { lead: null }), HERE, { act: 'end', by: A, to: B, over: [C] }).code === 'nobody_leads' && R.mayPass(team([], { lead: null }), HERE, { act: 'end', person: true, to: B, over: [C] }).ok && R.mayPass(null, HERE, { act: 'end', by: L, to: A, over: [B] }).code === 'no_team', '⑧ over the lead, to the lead, to oneself, over the one that gets it, over nobody, over a stranger; while nobody leads the person alone gives', NO.map(([o, want]) => [want, say(o)]));
  // whose rows one may take: [asked by, from] → the givers it answers yes to
  const from = (o, rights = R) => { const v = rights.mayTake(t, HERE, o); return v.ok ? [null, A, D, E].filter((k) => v.mine(k)) : v.code; };
  ok(same(from({ by: L, from: E }), [null, A, D, E]) && same(from({ person: true, from: E }), [null, A, D, E]) && same(from({ by: A, from: E }), [A]) && same(from({ by: D, from: E }), [A, D, E]) && same(from({ by: C, from: E }), []), '⑧ the lead and the person take each row; one takes what it gave itself; by the right to give over that member what any member gave it, and never what was given from the lead\'s place', [L, A, D, C].map((by) => from({ by, from: E })));
  const wide = without('(k !== null && (wide || sameConversation(k, who)))', '(wide || (k !== null && sameConversation(k, who)))', 'takes-what-the-lead-gave'); ok(same(from({ by: D, from: E }, wide), [null, A, D, E]), '⑧ red: a copy where a member takes back what the lead gave', from({ by: D, from: E }, wide));
  ok(from({ by: A, from: L }) === 'on_lead' && from({ by: A, from: A }) === 'on_oneself' && from({ by: A, from: OUT }) === 'no_member' && from({ by: OUT, from: A }) === 'not_in_team', '⑧ from the lead, from oneself, from a stranger and by one: refused by name');
}

// ── ⑨ what hung on a right that is gone ──────────────────────────────────────────────────────────────────────────────
{
  const row = (to, act, over, by = null, pass = false) => ({ to, act, over, by, pass }), raw = (...manage) => ({ lead: L, members: [{ key: C, by: B }], manage }), left = (m, r, here = HERE) => { const p = m.pruned(r, here); return p === r ? 'as it was' : p.manage.map((x) => [x.to, x.act, x.over]); };
  const chain = [row(A, 'end', 'team', null, true), row(B, 'end', 'team', A, true), row(D, 'end', [C, E], B)];
  ok(left(R, raw(...chain)) === 'as it was' && same(left(R, raw(...chain.slice(1))), []) && same(left(R, raw(row(A, 'end', 'team'), ...chain.slice(1))), [[A, 'end', 'team']]) && same(left(R, raw(row(A, 'end', [C], null, true), ...chain.slice(1))), [[A, 'end', [C]], [B, 'end', [C]], [D, 'end', [C]]]), '⑨ with the right goes every row behind it, also where only «may be passed on» went; of a narrower one the names that are no longer in it, and one over the whole team is over those that are left', [left(R, raw(...chain.slice(1))), left(R, raw(row(A, 'end', [C], null, true), ...chain.slice(1)))]);
  ok(same(left(R, raw(row(A, 'end', ['own'], null, true), row(B, 'end', [C], A))), [[A, 'end', ['own']]]) && left(R, raw(row(A, 'end', 'team', null, true), row(B, 'end', ['own'], A), row(D, 'end', ['own'], A))) === 'as it was', '⑨ a right that reaches nobody at this moment is not a right that is gone: over whom its holder opens, given by the lead\'s place or by one that has the whole team, it stays for whoever comes');
  // WHILE NOBODY LEADS: what the lead's place gave stands for whoever comes, and what hangs on it with it; a right that is taken in that time takes along what hung on it
  const lone = (m, ...rows) => left(m, { ...raw(...rows), lead: null }), waits = without("standing(TR.read(raw, here), here, { place: true }); let moved = false;", "standing(TR.read(raw, here), here); if (!s.lead) return raw; let moved = false;", 'nobody-leads-nothing-goes');
  ok(lone(R, ...chain) === 'as it was' && same(lone(R, ...chain.slice(1)), []) && same(lone(R, row(A, 'end', [C], null, true), ...chain.slice(1)), [[A, 'end', [C]], [B, 'end', [C]], [D, 'end', [C]]]) && !R.may({ ...TR.read(raw(...chain), HERE), lead: null }, HERE, { act: 'end', by: A, on: C }).ok && R.standing({ ...TR.read(raw(...chain), HERE), lead: null }, HERE).has(A, 'end') === null, '⑨ while nobody leads what the lead\'s place gave stands, and what hung on a right that is taken goes; nobody has a right all the while', [lone(R, ...chain), lone(R, ...chain.slice(1))]);
  ok(lone(waits, ...chain.slice(1)) === 'as it was', '⑨ RED (while nobody leads nothing is looked at): the rows lie there until that right is given again', lone(waits, ...chain.slice(1)));
  // OVER WHOM ONE OPENS ITSELF, given by one whose right is made less: the names that are meant, none that come later, and it does not come back with its giver's
  const opens = (rows, more = []) => ({ lead: L, members: [{ key: C, by: B }, ...more], manage: rows }), OWN1 = [row(A, 'end', 'team', null, true), row(B, 'end', ['own'], A), row(D, 'end', ['own', E], A)], cutTo = (m, over) => m.pruned(opens([row(A, 'end', over, null, true), ...OWN1.slice(1)]), HERE), after = (m, over) => { const p = cutTo(m, over); return m.pruned(opens([row(A, 'end', 'team', null, true), ...p.manage.slice(1)], [{ key: E, by: B }]), HERE).manage.slice(1).map((r) => [r.to, r.over]); }, asWas = without("(on.wide ? row.over : byNames(s, row.over, row.to, on.over)).filter(", 'row.over.filter(', 'own-stays-own');
  ok(same(cutTo(R, [C, E]).manage.slice(1).map((r) => [r.to, r.over]), [[B, [C]], [D, [E]]]) && same(after(R, [C]), [[B, [C]]]) && same(after(R, [E]), [[D, [E]]]) && R.pruned(opens(OWN1), HERE).manage.length === 3, '⑨ «over whom it opens» under a giver that has it over some by now is over those of them that are meant, by name, and with none of them the row goes; widened again, nobody has more than what was left', [cutTo(R, [C, E]).manage.slice(1), after(R, [C]), after(R, [E])]);
  ok(same(after(asWas, [E]), [[B, ['own']], [D, ['own', E]]]), '⑨ RED (that word is left standing): it sleeps while its giver has less, and is back with whom it opened since', after(asWas, [E]));
  ok(left(R, raw(row(A, 'open', [], null, true), row(B, 'open', [], A), row(D, 'set', [C]))) === 'as it was' && same(left(R, raw(row(B, 'open', [], A), row(D, 'set', [C]))), [[D, 'set', [C]]]), '⑨ what the lead\'s place gave never goes');
  const narrow = [row(A, 'end', [C], null, true), row(B, 'end', 'team', A)], m2 = (m) => { const p = m.pruned(raw(...narrow), HERE); return p.manage.slice(1).map((x) => [x.to, x.act, x.over]); }, later = (m) => { const p = m.pruned(raw(...narrow), HERE); return left(m, { ...p, manage: [row(A, 'end', 'team', null, true), ...p.manage.slice(1)] }); }, asleep = without("(row.over === 'team' && on.wide)", "row.over === 'team'", 'the-whole-team-stays-whole');
  ok(later(R) === 'as it was' && same(m2(R), [[B, 'end', [C]]]) && same(m2(asleep), [[B, 'end', 'team']]), '⑨ the right of its giver is made less and then whole again: what hung on it stays less. RED (a row over the whole team is left alone): it comes back whole, and nobody gave it that again', [m2(R), m2(asleep)]);
  const spoilt = { ...raw(...chain), manage: [...chain, { to: 7 }, null, 'x'] }; ok(left(R, spoilt) === 'as it was', '⑨ a line that cannot be read is left as it is');
}
report();
