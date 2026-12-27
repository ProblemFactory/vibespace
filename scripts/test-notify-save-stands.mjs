#!/usr/bin/env node
// test-notify-save-stands — A SAVE OF THE NOTIFICATIONS KEEPS WHAT STANDS (row B-88b4, points 6 and 7; 主开发 r18257, r18259; lane bl-tests-a; who is woken:
// test-notified-by-own-access). Each notification of a saved list was judged as one put in today: one agent that had left its Task Group, or did not run, refused the
// Save of all the others by its name; and where All agents have access and leave it out it was taken without its group, and drawn as notified from then on. Now one that
// stands keeps the group it came by and refuses nothing; one put in new is asked as before, and refuses the Save whole; an agent's own watch, an Approve and its taking
// back name one notification and ask nothing of what stands beside it; and one the access itself leaves out is listed with the word that it gets nothing now.
// FAST, in-process: the channels' real engine over a room of two conversations (scripts/lib/own-access-world.mjs). The dialog's half: test-held-except-doors ④ (f).
// Run: node scripts/test-notify-save-stands.mjs
import './scratch.mjs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { FEED, ROOM, g, everyone } from './lib/reading-wakes-world.mjs';
import { ownAccessWorld, OTHERS, ME, MINE, NOT_ME, may, HERE, ACCOUNT, RULE, OPS } from './lib/own-access-world.mjs';

const { ok, report } = checker({ whole: true });
const { text, CREW, HALF, FREE, MEMBER, room, part, JUDGE, NOW, HUB, hubJudging, hubWith, came, ofBoth, ofOthers } = ownAccessWorld({ name: 'notify-save', ok }), J = JSON.stringify;

await part('a Save of the list as it stands (row B-88b4)', async () => {
  // THE DIALOG SENDS ITS WHOLE LIST. The hub judged each row of it as one put in today: one that left the group it came by, is left out of it, or does not run refused the others with it; and
  // where All agents have access and leave it out it was taken without its group, and drawn as notified from then on. Now one that stands keeps the group it came by, by the store's own word
  const NEAR = { kind: 'agent', id: 'conv-near', name: 'near' }, THEM = 'agent:conv-near', NOBODY = { kind: 'agent', id: 'conv-none', name: 'none' }, row = (principal, cap = 5) => ({ principal, notify: 'wake', mode: 'all', dailyWakeCap: cap });
  const KEEPS = '(old && !all.ok && str(old.via)) || null', FORGETS = anchored(text(JUDGE), KEEPS, 'null', 'the judge forgets what stands'), FORGOT = hubJudging(FORGETS, 'forgets');
  const lists = (r) => r.eng.grainReadAt(FEED, r.there), keptOf = (r, who = MINE) => lists(r).stored.filter((w) => NOW.principalKey(w.principal) === who).map((w) => `${w.via || 'by itself'} ${w.dailyWakeCap}`).join() || 'none';
  const save = (r, ...rows) => r.eng.setWatchers(FEED, r.there, rows, { base: NOW.grainStamp({ ...lists(r), pattern: r.there.kind === 'pattern' ? OPS.pattern : null }) });
  const says = (s) => (s.ok ? `saved, gets nothing: ${s.watchers.filter((w) => w.viaGone).map((w) => w.principal.id).join() || 'nobody'}` : `${s.code} ${s.principal ? s.principal.id : ''}`);
  // its states, one after another; each time the person changes the cap of the OTHER one alone. The last word of each: the group it is kept with after that Save (All agents who let it in for certain take that group's place, as at a Save of today)
  const STATES = [['it left the group', (r) => r.left(), 'conv-far'], ['it does not run', (r) => r.landed('conv-far', null), 'nobody'], ['the group\'s folder is being read', (r) => r.landed('conv-far', HALF), 'nobody'],
    ['the group is there, and it is of one that is left out', async (r) => { await r.landed('conv-far', ofBoth); await r.put(r.there, { access: may(g(CREW), NEAR), except: [g(OTHERS)] }); }, 'conv-far'], ['All agents have access and leave it out by its name', async (r) => { await r.left(); await r.put(r.there, { access: may(g(CREW), NEAR, everyone), except: [NOT_ME], removeExcept: [`group:${OTHERS}`] }); }, 'conv-far'],
    ['…and the group has no row any more', (r) => r.put(r.there, { access: may(NEAR, everyone), except: [NOT_ME] }), 'conv-far'], ['…and it does not run, and All agents leave out another group alone', async (r) => { await r.landed('conv-far', null); await r.put(r.there, { access: may(NEAR, everyone), except: [g(OTHERS)], removeExcept: ['conversation:conv-far'] }); }, 'nobody'],
    ['All agents leave nobody out', (r) => r.put(r.there, { access: may(NEAR, everyone), except: [], removeExcept: [`group:${OTHERS}`] }), 'nobody', 'by itself']];
  const walk = (at, ENG) => came(async (r) => {
    await r.put(r.there, { access: may(g(CREW), NEAR) }); const first = await save(r, row(ME), row(NEAR)); if (!first.ok || keptOf(r) !== `${CREW} 5`) throw new Error(`NOT FORMED: two are notified, one of them by its group (${J([first, keptOf(r)]).slice(0, 300)})`);
    const out = []; let cap = 5; for (const [, how] of STATES) { await how(r); cap += 1; const s = await save(r, row(ME), row(NEAR, cap)); out.push([says(s), keptOf(r), keptOf(r, THEM) === `by itself ${cap}`].join(' · ')); } return out;
  }, { ENG, at });
  const should = STATES.map(([, , nothing, kept = CREW]) => `saved, gets nothing: ${nothing} · ${kept} 5 · true`);
  for (const [name, at] of [['the room', HERE], ['the account', ACCOUNT], ['a rule', RULE]]) {
    const now = await walk(at), WAS = await walk(at, FORGOT);
    ok(J(now) === J(should), `${name}: one of two notified is not let in today (${STATES.map((s) => s[0]).join('; ')}): the Save that changes the other one is taken whole, its own row keeps the group it came by, and the answer names whom no wake reaches`, now);
    ok(WAS.slice(0, 4).every((x) => x.startsWith('watcher-needs-access conv-far') && x.endsWith('false')) && WAS.slice(4).every((x) => x === 'saved, gets nothing: nobody · by itself 5 · true' || x === 'saved, gets nothing: conv-far · by itself 5 · true'), `${name}, RED (each row is judged as a new one): four refuse the Save whole, by its name; those under All agents' access lose the group`, WAS);
  }
  // All agents' access in the group's place: it does not run, and what comes waits for it, as for one put in today; kept with the group it left, nothing would
  const asleep = (ENG) => came(async (r) => { await r.left(); await r.put(HERE, { access: may(everyone) }); await r.landed('conv-far', null); await r.told(r.last[0]); const before = r.waits(), s = says(await save(r, { ...row(ME), notify: 'digest' })); await r.told(r.last[1]); return `${before} · ${s} · ${keptOf(r)} · ${r.waits()}`; }, { ENG, notify: 'digest' }), rests = await asleep(), HELD_ON = await asleep(hubJudging(anchored(text(JUDGE), 'old && !all.ok && str(old.via)', 'old && str(old.via)', 'the group is kept whatever lets it in'), 'kept-whatever'));
  ok(rests === '0 · saved, gets nothing: nobody · by itself 5 · 1' && HELD_ON === `0 · saved, gets nothing: nobody · ${CREW} 5 · 0`, 'All agents have access now, it does not run: a Save of its notification lets go of the group it left, and a message waits for it from then on; RED (the group is kept whatever lets it in): none does', { rests, HELD_ON });
  // a gate that reads the group: after that Save an agent's write that takes the exception away is held for a person still
  const gate = (ENG) => came(async (r) => { await r.left(); await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); const s = await save(r, row(ME)), frees = { access: may(everyone), except: [], removeExcept: ['conversation:conv-far'] }; return `${says(s)} · ${keptOf(r)} · ${r.eng.wakeHeldAt(FEED, ACCOUNT, { access: frees.access, leaves: frees }).held}`; }, { ENG });
  const held = await gate(), LOOSE = await gate(FORGOT);
  ok(held === `saved, gets nothing: conv-far · ${CREW} 5 · true` && LOOSE.endsWith('by itself 5 · false'), 'a Save of it unchanged, under All agents who leave it out: an agent\'s write that would wake it again is held for a person; RED (it lost its group): that write goes through', { held, LOOSE });

  // A NEW ONE is asked as before, and refuses the Save whole: nothing of it is written
  const fresh = (ENG) => came(async (r) => {
    await r.put(r.there, { access: may(g(CREW), NEAR) }); await save(r, row(ME), row(NEAR)); await r.left(); const none = says(await save(r, row(ME), row(NEAR, 9), row(NOBODY))), kept = [keptOf(r), keptOf(r, THEM)];
    const out = says(await save(r, row(NEAR))), gone = keptOf(r), again = says(await save(r, row(ME), row(NEAR, 9))), still = [keptOf(r), keptOf(r, THEM)]; await r.landed('conv-far', MEMBER); const back = says(await save(r, row(ME), row(NEAR))), by = keptOf(r);
    await save(r, row(NEAR)); await r.put(r.there, { access: may(NEAR, everyone), except: [NOT_ME] }); return { none, kept, out, gone, again, still, back, by, all: says(await save(r, row(ME), row(NEAR))) };
  }, { ENG });
  const anew = await fresh(), LETS = await fresh(hubJudging(anchored(text(JUDGE), 'if (asked && !old && !via && watchTold(', 'if (false && watchTold(', 'whom All agents leave out is not asked'), 'left-out-taken'));
  ok(anew.none === 'watcher-needs-access conv-none' && J(anew.kept) === J([`${CREW} 5`, 'by itself 5']), 'one put in new without access refuses the Save whole, by its name: neither it nor the change beside it is written', anew);
  ok(anew.out === 'saved, gets nothing: nobody' && anew.gone === 'none' && anew.again === 'watcher-needs-access conv-far' && J(anew.still) === J(['none', 'by itself 5']) && anew.back === 'saved, gets nothing: nobody' && anew.by === `${CREW} 5`, 'one that stood, was taken out by a Save and is put in again by the next is a new one: refused while it is not of the group, taken once it is', anew);
  ok(anew.all === 'watcher-needs-access conv-far' && LETS.all === 'saved, gets nothing: conv-far', 'a new one whom All agents\' access leaves out has no access here, and is refused by its name; RED (that exception is not asked): it is taken, and nothing ever wakes it', { now: anew.all, RED: LETS.all });

  // WHAT AN AGENT WRITES OF ITS OWN, AND AN APPROVE, name one notification alone: whatever stands beside it refuses neither, stays as it was to the letter, and is named in no answer
  const asked = { kind: 'agent', id: 'conv-near', name: 'near', groups: [], inheritedGroups: [], msgLevelFor: () => 'none' }, REF = (at) => (at === ACCOUNT ? FEED : `${FEED}/${ROOM}`);
  const beside = { 'one that left its group': (r) => r.left(), 'one that does not run': (r) => r.landed('conv-far', null), 'one whose rule is lost': (r) => r.eng.store.index.update((ix) => { for (const id of Object.keys(ix.filters)) if (id.includes('conv-far')) delete ix.filters[id]; }) }, WORD = { mode: 'filtered', filter: { match: 'any', rules: [{ kind: 'keyword', value: 'deploy' }] } };
  const LIST = '(tg.ok ? tg.grainNow() : convGrainOf(en0)).watchers.filter((w) => pkOf(w.principal) !== pk)', BY = '{ by: `agent:${ctx.id}` }';
  const W_WHOLE = anchored(HUB, `{ one: row }, ${BY}`, `{ watchers: [...cur.watchers.filter((w) => pkOf(w.principal) !== pk), row] }, ${BY}`, 'a watch sends the whole list'), U_WHOLE = anchored(HUB, `{ drop: [pk] }, ${BY}`, `{ watchers: ${LIST}, drop: [pk] }, ${BY}`, 'an unwatch sends the whole list');
  const own = (at, how, ENG) => came(async (r) => {
    await r.put(r.there, { access: may(g(CREW), NEAR), watchers: [{ ...row(ME), ...WORD }] }); const far = () => J(lists(r).stored.filter((w) => w.principal.id === 'conv-far')); await how(r); const was = far();
    const on = await r.eng.agentWatch(asked, REF(at), { delivery: 'next-turn' }), stood = keptOf(r, THEM), off = await r.eng.agentUnwatch(asked, REF(at)); return { on: on.ok === true ? 'set' : on.code, stood, off: off.ok === true ? 'removed' : off.code, left: keptOf(r, THEM), far: far() === was && was.length > 2, named: /far/.test(J([on, off])) };
  }, { ENG, at });
  const W_OLD = hubJudging(FORGETS, 'watch-whole', W_WHOLE), U_OLD = hubJudging(FORGETS, 'unwatch-whole', U_WHOLE), NOT_IN = ['watcher-needs-access', 'watcher-needs-access', 'no-such-filter'];
  for (const [name, at] of [['a conversation', HERE], ['an account', ACCOUNT]]) {
    const all = [], ON = [], OFF = []; for (const how of Object.values(beside)) { all.push(await own(at, how)); ON.push(await own(at, how, W_OLD)); OFF.push(await own(at, how, U_OLD)); }
    ok(all.every((x) => x.on === 'set' && x.stood.startsWith('by itself ') && x.off === 'removed' && x.left === 'none' && x.far && !x.named), `an agent's own watch on ${name}, and its unwatch, go through beside ${Object.keys(beside).join(', ')}; that row stays as it was, and no answer names it`, all);
    ok(J(ON.map((x) => x.on)) === J(NOT_IN) && ON.every((x) => x.named && x.stood === 'none'), `…RED (its watch sends the whole list, each judged anew): refused because of the other one, by that one's name`, ON);
    ok(J(OFF.map((x) => x.off)) === J(NOT_IN) && OFF.every((x) => x.on === 'set' && x.named && x.left.startsWith('by itself ')), `…RED (its unwatch sends the whole list): the same, and its own notification stays on`, OFF);
  }
  // an Approve, beside one that left its group and one whose rule is lost; `had` = what it had here before: a word of its own, or this conversation's saved rule, given by a person meanwhile; `taken` = a person had taken its own watch away before it asked
  const [LEFT, , LOST] = Object.values(beside), ASKS = '{ one: { ...req0.watch } }', TAKES = 'setGrain(req0.adapterId, req0.grain, undo, { by })', REST = '.filter((x) => pkOf(x.principal) !== pkOf(req0.principal))', withdraw = (r, id) => r.eng.store.index.update((ix) => { ix.watchRequests.find((x) => x.id === id).status = 'withdrawn'; });
  const decides = (withdrawn, ENG, { how = LEFT, had = '', taken = false } = {}) => came(async (r) => {
    const lists_ = { access: may(g(CREW), NEAR), watchers: [{ ...row(ME), ...WORD }] }; await r.put(HERE, lists_); const mineOf = () => lists(r).stored.find((x) => x.principal.id === 'conv-near') || {}, itsRule = () => `${mineOf().delivery || 'as set'} ${(((r.eng.store.index.table('filters') || {})[mineOf().filterId] || {}).rules || []).map((x) => x.value).join() || 'no word'}`;
    if (had === 'a word') { const own_ = await r.eng.agentWatch(asked, REF(HERE), { delivery: 'next-turn', keywords: ['release'] }); if (!own_.ok || itsRule() !== 'next-turn release') throw new Error(`NOT FORMED: it is told of one word at its next turn (${J([own_, itsRule()]).slice(0, 300)})`); }
    if (taken) { await r.eng.agentWatch(asked, REF(HERE), { delivery: 'next-turn' }); await r.put(HERE, lists_); const no = await r.eng.agentWatch(asked, REF(HERE), { delivery: 'next-turn' }); if (no.code !== 'removed-by-user') throw new Error(`NOT FORMED: a person took its watch away (${J(no).slice(0, 300)})`); r.later(3e5); }
    const markOf = () => Object.entries(r.eng.store.index.table('agentWatchBlocks') || {}).filter(([k]) => k.endsWith(`|${THEM}`)).map(([, v]) => `${v.at} ${v.by}`).join(), marked = markOf();
    const ask = await r.eng.agentWatch(asked, REF(HERE), { delivery: 'wake' }), id = ask.request && ask.request.id; if (!id) throw new Error(`NOT FORMED: it asks to be woken (${J(ask).slice(0, 300)})`);
    let saved_ = null; if (had === 'the saved rule') { const f = await r.eng.setFilter(FEED, ROOM, { match: 'any', rules: [{ kind: 'keyword', value: 'release' }] }); saved_ = f.filter && f.filter.id; await r.put(HERE, { ...lists_, watchers: [...lists_.watchers, { ...row(NEAR), mode: 'filtered', filterId: saved_ }] }); if (!saved_ || mineOf().filterId !== saved_) throw new Error(`NOT FORMED: a person notifies it by the saved rule (${J([f, mineOf()]).slice(0, 300)})`); }
    await how(r); const far = () => J(lists(r).stored.filter((w) => w.principal.id === 'conv-far')), was = far(), done = r.eng.decideRequest(id, true, 'user', { person: true }); if (withdrawn) await withdraw(r, id);
    const s = await done, out = { said: s.ok === true ? 'approved' : `${s.code} ${s.state || (s.principal || {}).id || ''}`.trim(), near: keptOf(r, THEM), far: far() === was, stands: r.said(/could not be taken back/), rule: itsRule(), saved: !!saved_ && mineOf().filterId === saved_ }; if (had) return out;
    const next = await r.eng.agentWatch(asked, REF(HERE), { delivery: 'next-turn' }); return { ...out, mark: !markOf() ? 'none' : markOf() === marked ? 'as it was' : 'another', next: next.ok === true ? 'set' : next.code };
  }, { ENG });
  for (const [name, how, JUDGED, word] of [['one that left its group', LEFT, FORGETS, 'watcher-needs-access conv-far'], ['one whose rule is lost', LOST, null, 'no-such-filter conv-far']]) {
    const whole = (from, to, why) => (JUDGED ? hubJudging(JUDGED, why.replace(/[^a-z]+/gi, '-'), anchored(HUB, from, to, why)) : hubWith(from, to, why));
    const yes = await decides(false, undefined, { how }), back = await decides(true, undefined, { how }), YES = await decides(false, whole(ASKS, `{ watchers: [...g.watchers${REST}, { ...req0.watch }] }`, 'an Approve sends the whole list'), { how }), BACK = await decides(true, whole(TAKES, `setGrain(req0.adapterId, req0.grain, { watchers: ((grainReadAt(req0.adapterId, req0.grain) || {}).watchers || [])${REST} }, { by })`, 'the taking back sends the whole list'), { how });
    ok(yes.said === 'approved' && yes.near.startsWith('by itself ') && yes.far && YES.said === word && YES.near === 'none', `a person approves that one agent is woken, beside ${name}: approved, and that row stays as it was; RED (the whole list is sent): refused because of the other one`, { yes, YES });
    ok(back.said === 'bad-state withdrawn' && back.near === 'none' && back.far && back.stands === 0 && back.next === 'set' && BACK.near !== 'none' && BACK.stands === 1, `…and where the asker had withdrawn it meanwhile, the watch that Approve wrote is taken away again, beside that same row; RED (the whole list is sent): it stays on`, { back, BACK });
  }
  const again_ = await decides(true, undefined, { had: 'a word' }), GONE_ = await decides(true, hubWith('{ ...had, ...(rule ? { filter: filterBody(rule) } : {}) }', '{ ...had }', 'its rule is not kept'), { had: 'a word' }), rule_ = await decides(true, undefined, { had: 'the saved rule' }), COPIED = await decides(true, hubWith("had.mode === 'filtered' && inlineFilterId(had.filterId) ?", "had.mode === 'filtered' ?", 'every rule is laid anew'), { had: 'the saved rule' });
  ok(again_.rule === 'next-turn release' && again_.stands === 0 && GONE_.rule === 'next-turn no word', '…and what it had before, told of one word at its next turn, stands again, with that word; RED (its rule is not kept): with none', { again_, GONE_ });
  ok(rule_.saved && rule_.stands === 0 && rule_.rule.endsWith(' release') && !COPIED.saved, '…by this conversation\'s saved rule: it stands by that very rule again; RED (every rule is laid anew): by a copy, which later changes of the rule do not reach', { rule_, COPIED });
  const barred = await decides(true, undefined, { taken: true }), MARKS = await decides(true, hubWith('back: { mark }', 'back: false', 'a taking back is a person\'s')), OPENS = await decides(true, hubWith('back: { mark }', 'back: {}', 'what a person had taken away is forgotten'), { taken: true }), DATED = await decides(true, hubWith('back: { mark }', 'back: false', 'a taking back is a person\'s own act'), { taken: true });
  ok(barred.near === 'none' && barred.next === 'removed-by-user' && barred.mark === 'as it was' && MARKS.next === 'removed-by-user' && OPENS.next === 'set' && DATED.mark === 'another', '…the taking back leaves no mark that a person took it away, so it may watch again; where a person had, before it asked, that stands again, with its own date; RED for each', { barred, MARKS, OPENS, DATED });

  // THE ONE THAT IS WRITTEN is asked for the access of today, whatever it had there: it was told at its next turn, asks to be woken, and leaves the group; only what a taking back lays again is asked nothing
  const leaves = (late, ENG) => came(async (r) => {
    const self = { kind: 'agent', id: 'conv-far', name: 'far', groups: [CREW], inheritedGroups: [], msgLevelFor: () => 'none' }; await r.put(HERE, { watchers: [] });
    const had = await r.eng.agentWatch(self, REF(HERE), { delivery: 'next-turn' }), ask = await r.eng.agentWatch(self, REF(HERE), { delivery: 'wake' }), id = ask.request && ask.request.id; if (!had.ok || !id || r.stored() !== CREW) throw new Error(`NOT FORMED: told at its next turn, by its group, it asks to be woken (${J([had, ask, r.stored()]).slice(0, 300)})`);
    if (!late) await r.left(); const done = r.eng.decideRequest(id, true, 'user', { person: true }); if (late) { const gone = r.left(); await withdraw(r, id); await gone; } const s = await done, w = lists(r).stored.find((x) => x.principal.id === 'conv-far') || {};
    return `${s.ok === true ? 'approved' : `${s.code} ${s.state || (s.principal || {}).id || ''}`.trim()} · ${w.delivery} ${w.via} · ${r.said(/could not be taken back/)}`;
  }, { ENG });
  const today = await leaves(false), late_ = await leaves(true), BY_OLD = await leaves(false, hubWith('was: p.one ? (p.back ? [p.one] : []) : cur.watchers', 'was: cur.watchers', 'its old notification speaks for the new one')), ANEW = await leaves(true, hubWith('was: p.one ? (p.back ? [p.one] : []) : cur.watchers', 'was: p.one ? [] : cur.watchers', 'what stood is asked anew'));
  ok(today === `watcher-needs-access conv-far · next-turn ${CREW} · 0` && BY_OLD === `approved · wake ${CREW} · 0`, 'an Approve for one that has left the group meanwhile is refused, as before, though it is told at its next turn there; RED (its old notification speaks for the new one): approved, and nothing wakes it', { today, BY_OLD });
  ok(late_ === `bad-state withdrawn · next-turn ${CREW} · 0` && ANEW === `bad-state withdrawn · wake ${CREW} · 1`, '…and where it withdraws and leaves while the Approve is written, what it had stands again; RED (that is asked anew): the watch of the Approve stays on', { late_, ANEW });

  // A NEW ONE ON THE ACCOUNT, OR ON A RULE, whom All agents there leave out: a room below may give it access of its own, and then it is taken, and woken there; else it is refused
  const below = (at, ENG) => came(async (r) => { await r.left(); await r.put(r.there, { access: may(everyone), except: [NOT_ME], watchers: [] }); const none = says(await save(r, row(ME))); await r.put(HERE, { access: may(ME) }); return [none, says(await save(r, row(ME))), await r.told(r.last[0])].join(' · '); }, { ENG, at }), NOT_ASKED = hubWith("finer: kind === 'conversation' ? null : finerBelow }", 'finer: null }', 'the rooms below are not asked'), AS_WOKEN = hubWith('fresh ? finer.rooms.some((r) => r.letsIn(x)) : ', '', 'a room is asked for a notification it does not know yet');
  for (const [name, at] of [['the account', ACCOUNT], ['a rule', RULE]]) {
    const under = await below(at), BLIND = await below(at, NOT_ASKED), UNKNOWN = await below(at, AS_WOKEN);
    ok(under === 'watcher-needs-access conv-far · saved, gets nothing: nobody · 1,0' && [BLIND, UNKNOWN].every((x) => x.startsWith('watcher-needs-access conv-far · watcher-needs-access conv-far')), `a new notification on ${name}, of one whom All agents there leave out: refused where no room lets it in; taken where one gives it access of its own, and it is woken there; RED (the rooms below are not asked; or as a wake asks them, which find no notification there yet): refused`, { under, BLIND, UNKNOWN });
  }
  // …and a rule that is not there yet, made with it
  const made = (ENG) => came(async (r) => { await r.left(); const make = async (...rows) => { const s = await r.eng.setGrain(FEED, { kind: 'pattern' }, { ...OPS, access: may(NEAR, everyone), except: [NOT_ME], watchers: rows }); return s.ok ? 'made' : `${s.code} ${(s.principal || {}).id || ''}`; }, rules = () => r.eng.adapterView(r.eng.adapterRecords().adapters.find((x) => x.id === FEED)).patterns.length, was = rules(); return [await make(row(ME)), rules() - was, await make(row(NEAR)), rules() - was].join(' · '); }, { ENG }), made_ = await made(), MADE = await made(hubWith("finer: kind === 'conversation' ? null : finerBelow }", "finer: kind === 'conversation' ? null : (w) => !rd || finerBelow(w) }", 'a rule not there yet is not asked'));
  ok(made_ === 'watcher-needs-access conv-far · 0 · made · 1' && MADE.startsWith('made · 1'), 'a new rule that notifies one whom its own All agents leave out is refused by its name, and no rule is made; RED (not asked where the rule is new): it is made, and nothing ever wakes that one', { made_, MADE });

  // WHILE THE GRANTS CANNOT BE READ nothing is known to stand: a Save says that, and writes nothing. It said «no access», or that the list had changed
  const blind = async (ENG) => { const before = await came(async (r) => { await r.put(HERE, { access: may(g(CREW), NEAR) }); await save(r, row(ME), row(NEAR)); return { dir: r.dir, grants: r.grants, day: r.day, base: NOW.grainStamp(lists(r)) }; });
    before.grants.owe('the grants are not read yet (planted)');   // before the hub starts, as at a start of the real one: what it reads of them until then is nobody
    return room({ 'conv-far': FREE, 'conv-near': FREE }, async (r) => { r.there = HERE; const drawn = await r.eng.setWatchers(FEED, HERE, [row(ME), row(NEAR, 9)], { base: before.base }), bare = await r.eng.setGrain(FEED, HERE, { watchers: [row(ME), row(NEAR, 9)] }); before.grants.settle(); return { drawn: says(drawn), bare: says(bare) }; }, { ENG, again: before }); };
  const dark = await blind(), DARK = await blind(hubWith("if (CG.unread()) return { ok: false, code: 'grants-unread', error: 'who may use this and who is notified cannot be read now; nothing was written' };", '', 'a Save does not ask whether the grants are read'));
  ok(dark.drawn.trim() === 'grants-unread' && dark.bare.trim() === 'grants-unread' && DARK.drawn.trim() === 'grain-changed' && DARK.bare.trim() === 'watcher-needs-access conv-far', 'the grants cannot be read: a Save is refused by that word, never as «no access» or «the list changed»; RED (not asked): it was', { dark, DARK });
});

await part('left out in the access itself (row B-88b4)', async () => {
  // a notification that never came by a group, by All agents' access: a person leaves that agent out there. Nothing wakes it, and the list goes on naming it: it says so
  const drawn = (r) => { const rec = r.eng.adapterRecords().adapters.find((x) => x.id === FEED), v = r.eng.adapterView(rec), of = (list) => (list || []).map((w) => `${w.principal.id}${w.viaGone === true ? ' gets nothing' : ''}${w.leftOut === true ? ', left out' : ''}`).join(); return r.there.kind === 'conversation' ? of(r.eng.conversationView(FEED, ROOM).own.watchers) : r.there.kind === 'account' ? of((v.accountGrain || {}).watchers) : of(((v.patterns || []).find((p) => p.id === r.there.id) || {}).watchers); };
  const card = (r) => (r.eng.conversationView(FEED, ROOM).watchers || []).map((w) => `${w.principal.id}${w.viaGone === true ? ' gets nothing' : ''}`).join();
  const MUTE = hubWith("const mayBeLeftOut = (w) => !w.via && w.principal.kind === 'agent' && CG.hasAnyExcept();", 'const mayBeLeftOut = () => false;', 'the lists ask it of those alone that came by a group');
  const go = (at, ENG) => came(async (r) => {
    await r.left(); await r.put(r.there, { access: may(everyone), watchers: [{ principal: ME, notify: 'wake' }] }); if (r.stored() !== 'by itself') throw new Error(`NOT FORMED: it came by no group (${r.stored()})`); const free = [drawn(r), card(r)], first = await r.told(r.last[0]);
    await r.put(r.there, { access: may(everyone), except: [NOT_ME] }); const out = [drawn(r), card(r)], told = await r.told(r.last[0]); await r.landed('conv-far', null); const away = drawn(r); await r.landed('conv-far', FREE);
    const same = await r.eng.setWatchers(FEED, r.there, [{ principal: ME, notify: 'wake' }]), saved = same.ok ? `${same.watchers.map((w) => `${w.viaGone === true} ${w.leftOut === true}`).join()} ${drawn(r)}` : same.code;
    await r.put(r.there, { access: may(everyone), except: [g(OTHERS)], removeExcept: ['conversation:conv-far'] }); const not = drawn(r); await r.landed('conv-far', ofOthers); const by = drawn(r); await r.landed('conv-far', null); const unknown = drawn(r); await r.landed('conv-far', ofOthers); await r.put(r.there, { access: may(everyone, ME) }); const own = drawn(r);
    return { free, first, out, told, away, saved, not, by, unknown, own };
  }, { ENG, at });
  for (const [name, at] of [['the room\'s', HERE], ['the account\'s', ACCOUNT], ['a rule\'s', RULE]]) {
    const now = await go(at), SILENT = await go(at, MUTE), OUT = 'conv-far gets nothing, left out';
    ok(J(now.free) === J(['conv-far', 'conv-far']) && now.first === '1,0' && J(now.out) === J([OUT, 'conv-far gets nothing']) && now.told === '1,0' && now.away === OUT && now.saved === `true true ${OUT}` && now.not === 'conv-far' && now.by === OUT && now.unknown === 'conv-far' && now.own === 'conv-far' && J(SILENT.out) === J(['conv-far', 'conv-far']) && SILENT.told === '1,0', `${name} list and its rows say of one that is left out of All agents' access that it gets nothing now: by its name, whether it runs or not, or by a group it is of; not of one that is let in, or has a row of its own, or that does not run and may be of the group; RED (asked of those alone that came by a group): it is shown as notified, and nothing wakes it; a Save of that list goes through, and its answer says it too`, { now, SILENT });
  }
  const NONE = await go(HERE, hubJudging(anchored(text(JUDGE), 'if (asked && !old && !via && watchTold(', 'if (asked && !via && watchTold(', 'one that stands is asked too'), 'asked-of-what-stands'));
  ok(NONE.saved === 'watcher-needs-access', 'RED of that Save (one that stands is asked for access too): refused as a whole', NONE);
  // the account leaves it out, one room gives it access of its own: a wake reaches it there, and nothing is said
  const room_ = await came(async (r) => { await r.left(); await r.put(ACCOUNT, { access: may(everyone), watchers: [{ principal: ME, notify: 'wake' }] }); await r.put(ACCOUNT, { access: may(everyone), except: [NOT_ME] }); const out = drawn(r); await r.put(HERE, { access: may(ME) }); const there = drawn(r); await r.landed('conv-far', null); const away = drawn(r); await r.landed('conv-far', FREE); return { out, there, away, told: await r.told(r.last[0]) }; }, { at: ACCOUNT });
  ok(room_.out === 'conv-far gets nothing, left out' && room_.there === 'conv-far' && room_.away === 'conv-far' && room_.told === '1,0', 'the account leaves it out and one room gives it access of its own: it is woken there, and nothing is said', room_);
  // the gate for an agent's write stays as it was: such a one is taken for awake there (主开发 r18259)
  const facts = [{ principal: ME }, may(everyone), { members: [{ cid: 'conv-far', groups: [], inherited: [] }], except: [NOT_ME] }];
  ok(NOW.watchStands(...facts) === 'own' && NOW.watchTold(...facts) === 'gone', 'the gate for an agent\'s write asks that one nothing new; the lists alone say it', [NOW.watchStands(...facts), NOW.watchTold(...facts)]);
});

report();
