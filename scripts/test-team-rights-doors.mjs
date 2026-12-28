#!/usr/bin/env node
// test-team-rights-doors — A SHARE IN A TEAM, AT THE REAL DOORS (row B-5418, 主开发 r18278 (4), lane bl-design): the Task Group store, the live conversations, the one store of the grants, and each door's own engine with its own judge.
// The reading itself, and its laws, are test-grant-held's; here is that a door asks it, at every verdict, and that its own Save loses nothing.
//   ① the table names every door whose rows may name a place in a team (grant-model TEAM_DOORS), each asked by its own verdict
//   ② whoever leads now, and whom it shares with; another leads, the team is put away and brought back: the same row, no write of it. A member that leaves leaves its shares: it comes back without them
//   ③ RED, every door: over a store that answers the row as stored instead, nobody of the team is let in: a place is no name, and a share that nobody worked out is «not known»
//   ④ a Save by the door's own road, silent on the team, loses none of it, and neither does one that leaves nobody on the list: who has the thing through a team goes by its name. Where the page has a word for it, a machine's
//     «Nobody», it means these too; a key's grant that is taken goes whole
//   ⑤ a list as it holds today, handed to a door's own Save, is refused by the writer
//   ⑥ while who is in what cannot be read, a door says so, and does not say «no»
//   ⑦ a browser that somebody HOLDS by its place in the team goes when another leads, and a browser shared in a team is nobody's own
//   ⑰ a connection that is open through a machine ends as the share is cut, or another one leads
//   ⑧ one login shared by somebody who may use every login of its site: that login, and no other one
//   ⑩ an automation key: a share stands in the row of whoever shares it, with that grant's mode and reach, and goes with it
//   ⑪ a vault entry: the seal is looked at before anything is worked out; hosts and ends only get narrower; an hour's leave is one conversation's; a use is counted for the place
//   ⑫ NOT FOR THIS ONE, at every door: the team has the thing by its group's own entry and by a share, and the member it is kept from has neither, until the word is taken back; RED: a door whose list of that member does not say it
//   ⑮ WHAT THE PERSON CLOSED TO ONE OF THEM: a share of the wider thing (an account, every login of a site) reaches no part of it that the person left its member out of, nor the next one by that member; what the person gave by name goes by each list for itself
//   ⑯ WHO IS WOKEN: a member that has the account by a share, and a chat that the lead keeps from it, or that the person closed to it: no turn, and nobody one link further; the account's other chats wake it. What nobody can say yet waits, and is told once it is known
//   ⑭ a thing that is gone (a machine, an account, a key, an entry) takes its row with everybody in it: what has its name next starts with nobody
//   ⑨ the chats: one of them shared by whoever has the whole account, by a rule too; what is said of one chat is what holds there; sending with nobody asked, and a watch, go the same way
// Run: node scripts/test-team-rights-doors.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { readingWorld } from './lib/reading-wakes-world.mjs';
import { REPO, src, flags, finish, GM, key, WHO, IDS, real, grants, tasks, T, post, share, conv, TEAM, keeps, lets, IN, NO, WAIT, said, ends, exit, PROFILE, bk, keeperOf, keeper, SITE, login, logins, loginAsk, FEED, OPS, NEWS, channels, asker, reads, automation, minted, given, caller, uses, SECRET, API, MORE, U, sealed, facts, runs, seals, saves, DOORS, asked, is, lays, put, places, clears, BOTH } from './team-doors-world.mjs';
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);

console.log('① the table');
ok(same(Object.keys(DOORS).sort(), [...GM.TEAM_DOORS].sort()), `every door that takes a place in a team is asked here: ${Object.keys(DOORS).join(', ')}`, { table: Object.keys(DOORS), model: GM.TEAM_DOORS });

for (const [name, d] of Object.entries(DOORS)) {
  console.log(`— ${name}`);
  // ⑫ not for this one: the group's own entry lets the whole team in, and one of them shares it besides
  const thing = d.thing || { door: d.row[0], resource: d.row[1] }, other = { ...thing, resource: `${thing.resource}0` }, all3 = is(IN, IN, IN), walk = [];
  put(d, [TEAM, share('one', 'lead')]); walk.push(await asked(d)); keeps(other); walk.push(await asked(d)); lets(other); keeps(thing); const barred = await asked(d), word = d.word ? d.word() : true;
  flags.deaf = true; const loose = await d.ask('one'); flags.deaf = false; put(d, [TEAM, conv('one')]); walk.push(await asked(d)); put(d, [TEAM, share('one', 'lead')]); lets(thing); walk.push(await asked(d));
  ok(same(barred, is(IN, NO, IN)) && word && walk.every((x) => same(x, all3)), `⑫ ${name}: the lead keeps it from one member, and neither the team's own entry nor a share lets that one in${d.word ? ', and the refusal says who keeps it' : ''}; another thing, the person's own word for that one, and the lead's word taken back do`, { barred, word, walk });
  ok(loose === IN, `⑫ RED, ${name} (that member's list does not say it): it is let in by the team`, loose);
  put(d, [post, share('one', 'lead')]); const stored = J(real.rowsFor(d.row[0], d.row[1])), got = [], want = [];
  const step = async (words, w) => { got.push([words, await asked(d)]); want.push([words, w]); };
  await step('as it is given', is(IN, IN, NO));
  tasks.setTeamLead(T, key(WHO.two)); await step('another leads', is(NO, NO, IN));
  tasks.setTeamLead(T, key(WHO.lead)); tasks.update(T, { archived: true }); await step('the team is put away', is(NO, NO, NO)); tasks.update(T, { archived: false }); await step('and brought back', is(IN, IN, NO));
  ok(same(got, want) && J(real.rowsFor(d.row[0], d.row[1])) === stored, `② ${name}: whoever leads now and the one it shares with, four times over one row that nobody wrote again`, got.filter((g, i) => !same(g, want[i])));
  tasks.unbind(T, key(WHO.one), { by: 'person' }); const out = await asked(d); tasks.bind(T, key(WHO.one), { by: 'person' }); const again = await asked(d), left = places(d); ok(same([out, again], [is(IN, NO, NO), is(IN, NO, NO)]) && same(left, [BOTH[0]]), `② ${name}: the member leaves, and comes back: it has nothing of the team's until somebody shares it anew, and the lead keeps its own`, { out, again, left });
  put(d, [post, share('one', 'lead')]);
  flags.blind = true; const dark = await asked(d); flags.blind = false; ok(same(dark, is(NO, d.hides ? NO : WAIT, NO)), `③ RED, ${name} (it judges the row as it is stored): the lead is let in by nothing, and of the member it cannot say`, dark);
  if (d.also) ok(d.also(), `${name}: its page reads the row as stored, and no line of it is a person of the team`);
  const s = await d.save(), after = places(d); ok((!s || s.ok !== false) && same(after.sort(), [...BOTH].sort()) && same(await asked(d), is(IN, IN, NO, IN)), `④ ${name}: a Save that adds one and says nothing of the team keeps both, and all three are let in`, { s, after, now: await asked(d) });
  const h = await d.held(); ok(h && h.ok === false && h.code === 'worked_out', `⑤ ${name}: today's list handed to its own Save is refused by the writer`, h);
  flags.unread = true; const wait = [await d.ask('lead'), await d.ask('one'), await d.ask('out')]; flags.unread = false; ok(same(wait, d.hides ? [NO, NO, IN] : [WAIT, WAIT, IN]), `⑥ ${name}: while nobody can read who is in what: ${d.hides ? 'no such chat, as for everybody it is hidden from' : '«not known»'}, and whoever is named by the person goes on`, wait);
  if (d.takes) d.takes([conv('out')], BOTH[0]); else real.set(d.row[0], d.row[1], { to: [conv('out')].map((e) => ({ ...e, ...(d.row[2] || {}) })), except: [], removePlaces: [BOTH[0]] }); ok(same(places(d), [BOTH[1]]) && same(await asked(d), is(NO, NO, NO, IN)), `④ ${name}: the place of whoever leads goes by its name; the share stays, and gives nothing now`, places(d));
  put(d, [post, share('one', 'lead')]); await d.none(); const whole = ['exit', 'automation-key-use'].includes(name), kept = places(d); ok(same(kept.sort(), whole ? [] : [...BOTH].sort()) && same(await asked(d), whole ? is(NO, NO, NO) : is(IN, IN, NO)), whole ? `④ ${name}: «nobody» is nobody, the team with it` : `④ ${name}: a list that is saved with nobody on it keeps who has it through the team`, kept);
  await clears(d); ok(!places(d).length && same(await asked(d), is(NO, NO, NO)), `④ ${name}: …and by their names they go`, places(d));
}
console.log('⑦ a browser that is held');
{
  const lease = (k, w) => k._reg().leases.push({ profileId: PROFILE, browserKey: bk(w), sessionId: WHO[w], targetId: null, since: 1, input: 'agent', viewers: 0, carrierLostAt: null }), holders = (k) => k._reg().leases.filter((l) => l.profileId === PROFILE).map((l) => IDS.find((w) => bk(w) === l.browserKey)).sort();
  const scene = (k) => { const reg = k._reg(); reg.leases = reg.leases.filter((l) => l.profileId !== PROFILE); tasks.setTeamLead(T, key(WHO.lead)); put(DOORS['browser-profile'], [post, share('one', 'lead'), conv('out')]); for (const w of ['lead', 'one', 'out']) lease(k, w); const before = holders(k); k.rejudgeAll('task-groups-changed', { changed: [T] }); const same0 = holders(k); tasks.setTeamLead(T, key(WHO.two)); const r = k.rejudgeAll('task-groups-changed', { changed: [T] }); return { before, same0, after: holders(k), told: r.detached.map((d) => IDS.find((w) => bk(w) === d.browserKey)).sort() }; };
  const got = scene(keeper); ok(same(got, { before: ['lead', 'one', 'out'], same0: ['lead', 'one', 'out'], after: ['out'], told: ['lead', 'one'] }), '⑦ another leads: whoever had it by its place, and by a share of that one, lose it at once and are told; whoever has it by the person\'s word keeps it', got);
  // …and the lead's word on one member, by the whole road: the store of the Task Groups tells of the team, and who holds a browser by what the team's group has is looked at again
  const kept = (deaf) => {
    const reg = keeper._reg(), heard = [], was = tasks._onChange, thing = { door: 'browser-profile', resource: PROFILE }; reg.leases = reg.leases.filter((l) => l.profileId !== PROFILE); tasks.setTeamLead(T, key(WHO.lead)); put(DOORS['browser-profile'], [TEAM, conv('out')]); for (const w of ['lead', 'one', 'out']) lease(keeper, w);
    tasks._onChange = (ch) => heard.push(...ch.ids, ...keeper.rejudgeAll('task-groups-changed', { changed: ch.ids }).detached.map((d) => IDS.find((w) => bk(w) === d.browserKey))); flags.deaf = deaf; try { keeps(thing); } finally { tasks._onChange = was; flags.deaf = false; } const left = holders(keeper); lets(thing); return { heard, left };
  };
  { const k = kept(false), r = kept(true); ok(same(k, { heard: [T, 'one'], left: ['lead', 'out'] }), '⑦ the browser that the team\'s group has is kept from a member while that one holds it: it loses it at once and is told, and nobody else', k); ok(same(r, { heard: [T], left: ['lead', 'one', 'out'] }), '⑦ RED (that member\'s list does not say it): it goes on in it', r); }
  const KF = 'src/server/browser-keeper.js', red = scene(keeperOf(mutantCopies('team-doors', REPO).load(KF, anchored(fs.readFileSync(path.join(REPO, KF), 'utf8'), 'if (!row || !(p.grantUse.places || [...row.to, ...row.except]', 'if (!row || !([...row.to, ...row.except]', 'only a Task Group is looked at'), 'no-team'), 'browser-red')); ok(same(red.after, ['lead', 'one', 'out']), 'RED (only a list that names a Task Group is looked through again): they go on in it', red);
  const own = (use) => src('browser-stuck.js').siteResetOwn({ use, me: bk('lead'), others: 0 }), to = (l) => { put(DOORS['browser-profile'], l); return own(src('browser-profiles.js').whoMayUse(keeper.profile(PROFILE))); };
  tasks.setTeamLead(T, key(WHO.lead)); { const mine = conv('lead'), alone = to([mine]), shared = to([mine, share('one', 'lead')]); ok(alone === true && shared === false, '⑦ what it has kept of a site is its own to clear while nobody else may use the browser; shared in the team it is not', { alone, shared }); }
}
console.log('⑰ a machine\'s exit that is held');
{
  // whoever has a connection open through a machine loses it as the share is cut, or another one leads: the sockets go, and nobody else's
  const HOST = 'host-1', USE = `${HOST}:use`, scene = async (E, act) => { lays('exit', USE, [post, share('one', 'lead'), conv('out')]); const cut = [], sock = (w) => ({ _exitUser: `u-${w}`, destroy: () => cut.push(w) }), holds = ['lead', 'one', 'out'], live1 = { users: new Set(holds.map((w) => `w-${w}`)), creds: new Map(holds.map((w) => [`u-${w}`, { sessionId: `w-${w}`, pass: 'x' }])), bySession: new Map(holds.map((w) => [`w-${w}`, `u-${w}`])), sockets: new Set(holds.map(sock)) };
    E._live.set(HOST, live1); const still = E.rejudgeAll('a trial').stopped.length; act(); const gone = E.rejudgeAll('task-groups').stopped.map((s) => s.sessionId.slice(2)).sort(), left = [...live1.users].map((u) => u.slice(2)).sort(); E._live.delete(HOST); tasks.setTeamLead(T, key(WHO.lead)); lays('exit', USE, []); return [still, gone, left, cut.sort()]; };
  const taken = await scene(exit, () => lays('exit', USE, [post, conv('out')])), led = await scene(exit, () => tasks.setTeamLead(T, key(WHO.two))), W = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), WIRE = "grants.onChange(({ door }) => { if (door === 'exit') { try";
  ok(same(taken, [0, ['one'], ['lead', 'out'], ['one']]) && same(led, [0, ['lead', 'one'], ['out'], ['lead', 'one']]) && W.split(WIRE).length === 2, '⑰ the share is taken back: its connection through the machine is cut, and no other; another one leads: whoever led and whom that one let use it are cut; the hub looks at each change of a machine\'s list', { taken, led });
  const first = real.heldRows, asWas = real.rowsFor('exit', USE); let kept; try { const stale = [post, share('one', 'lead'), conv('out')]; lays('exit', USE, stale); const then = first('exit', USE); lays('exit', USE, asWas[0] ? asWas[0].to : []); real.heldRows = (d, ...a) => (d === 'exit' && a[0] === USE ? then : first(d, ...a)); kept = await scene(exit, () => lays('exit', USE, [post, conv('out')])); } finally { real.heldRows = first; } ok(same(kept, [0, [], ['lead', 'one', 'out'], []]), '⑰ RED (the list as it held when the connection was opened): it goes on through the machine', kept);
}
console.log('⑧ one login of a site');
{
  const setAt = (res, to) => lays('browser-login', res, to), users = (w) => ['alice', 'bob'].map((u) => loginAsk(w, u)).join(' ');
  setAt(`${SITE}#*`, [conv('lead')]); setAt(`${SITE}#alice`, [share('one', 'lead')]);
  const shared = [users('lead'), users('one')], first = real.heldRows; let near; real.heldRows = (d, r) => first(d, r); try { near = users('one'); } finally { real.heldRows = first; }
  setAt(`${SITE}#*`, [conv('out')]); const taken = users('one');
  ok(same(shared, ['in in', 'in no']) && taken === 'no no', '⑧ the lead may use every login of the site and shares one of them: that one and no other; the site is taken from the lead, and it is gone', { shared, taken });
  ok(near === 'no no', '⑧ RED (only the login\'s own row is asked whether the lead has it): the share gives nothing', near);
  setAt(`${SITE}#alice`, [post, conv('one')]); const u = logins.ungrant(`${SITE}#alice`, GM.principalKey(post)); ok(u.ok && !places(DOORS['browser-login']).length && loginAsk('one') === IN, '⑧ the line of whoever leads is taken away by its name at the login\'s own door, and the other line stays', { u, left: places(DOORS['browser-login']) });
}
console.log('⑨ one chat of an account');
{
  const at = (res, to) => lays('channel-reach', res, to.map((e) => ({ level: 'visible', authority: 'draft', ...e }))), ACCOUNT = `account:${FEED}`, CHAT = `conversation:${FEED}/${OPS}`, both = async (w) => `${await reads(w)} ${await reads(w, NEWS)}`;
  const send = { authority: 'send' }, how = (w) => { const c = channels.listFor(asker(w)).conversations.find((x) => x.key === `${FEED}/${OPS}`); return c ? c.authority : NO; }, sent = async (w) => { const r = await channels.propose(asker(w), FEED, OPS, { text: `a word of ${w}`, why: 'x' }); return r.proposal ? r.proposal.state : `? ${r.code}`; };
  const direct = await channels.setAccountPolicy(FEED, 'direct'); if (!direct.ok) throw new Error(`NOT FORMED: the account that sends at once: ${J(direct)}`);
  at(ACCOUNT, [{ ...conv('lead'), ...send }]); at(CHAT, [{ ...share('one', 'lead'), ...send }]);
  ok(same([await both('lead'), await both('one'), await both('two')], ['in in', 'in no', 'no no']), '⑨ whoever has the whole account shares one chat of it: that one, and no other', [await both('lead'), await both('one'), await both('two')]);
  const first = real.heldRows; real.heldRows = (d, r) => first(d, r); let near; try { near = await both('one'); } finally { real.heldRows = first; } ok(near === 'no no', '⑨ RED (only the chat\'s own row is asked whether the giver has it): the share gives nothing', near);
  const ahead = await sent('lead');   // (who reads along there is asked at the first word sent; until that is known every list says «draft»)
  const asLead = [how('lead'), await sent('lead')], asOne = [how('one'), await sent('one')]; at(CHAT, [share('one', 'lead')]); const drafts = [how('one'), await sent('one')];
  ok(ahead === 'sent' && asLead[0] === 'send' && same(asOne, asLead) && drafts[0] === 'draft' && drafts[1] !== asOne[1], '⑨ a share that lets it send sends as its giver does, with nobody asked; one that says «draft» waits for the person', { asLead, asOne, drafts });
  at(CHAT, [conv('lead'), { ...share('one', 'lead'), ...send }]); ok(how('lead') === 'draft' && how('one') === 'draft', '⑨ the giver may send all over the account and only draft in this chat: so does whom it shares this chat with', { lead: how('lead'), one: how('one') });
  at(CHAT, [{ ...conv('lead'), ...send }, { ...share('one', 'lead'), ...send }, conv('one')]); ok(how('one') === 'draft', '⑨ the person\'s own line for the member, «draft», stands before what is shared with it', how('one'));
  const rule = await channels.setGrain(FEED, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [{ principal: { kind: 'agent', id: WHO.out }, authority: 'draft' }] }), RULE = `rule:${rule.grain && rule.grain.id}`; if (!rule.ok || !rule.grain) throw new Error(`NOT FORMED: a rule: ${J(rule).slice(0, 300)}`);
  at(CHAT, []); at(RULE, [post]); at(ACCOUNT, [conv('out')]); const byRule = [await both('lead'), await both('one'), await both('out')]; tasks.setTeamLead(T, key(WHO.two)); const next = [await both('lead'), await both('two')]; tasks.setTeamLead(T, key(WHO.lead));
  ok(same(byRule, ['in no', 'no no', 'in in']) && same(next, ['no no', 'in no']), '⑨ a rule that names whoever leads: the chats it matches, and the next lead has them at once', { byRule, next });
  // ⑫ the team has the account, and its lead keeps one chat of it, or the account, from one member
  at(RULE, []); at(ACCOUNT, [TEAM]); const ONE_CHAT = { door: 'channel-reach', resource: CHAT }, WHOLE = { door: 'channel-reach', resource: ACCOUNT }, RAW = DOORS['channel-api'], three = async () => [await both('lead'), await both('one'), await both('two'), await RAW.ask('one')], rooms = (w) => channels.listFor(asker(w)).conversations.map((c) => c.key);
  put(RAW, [TEAM]); const free = await three(); keeps(ONE_CHAT); const less = await three(), list = rooms('one'), doors = [await sent('one'), (await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] })).code]; lets(ONE_CHAT); keeps(WHOLE); const none = await three(), quiet0 = rooms('one'); lets(WHOLE); await clears(RAW);
  ok(same(free, ['in in', 'in in', 'in in', IN]) && same(less, ['in in', 'no in', 'in in', IN]) && !list.includes(`${FEED}/${OPS}`) && list.includes(`${FEED}/${NEWS}`) && same(doors, ['? not-found', 'no-access']), '⑫ one chat of the account is kept from a member: that one is not there for it, to read, to list or to answer, a notification there is refused (it may ask the person), and the others are as they were', { free, less, list, doors });
  ok(same(none, ['in in', 'no no', 'in in', NO]) && !quiet0.some((k) => k.startsWith(`${FEED}/`)), '⑫ the account is kept from it: none of its chats, and no raw road to them', { none, quiet0 });
  // …and a share of the account, by the lead or by another member, opens no chat that the lead keeps from the one it is for, or from the one who shares it
  { const all = async () => [await both('one'), await both('two')], seen = (w) => [OPS, NEWS].filter((r) => rooms(w).includes(`${FEED}/${r}`)), may = (w) => J(channels.mayUseFor({ cid: WHO[w], groupIds: [], inheritedGroupIds: [] }).answers).includes(OPS);
    at(ACCOUNT, [{ ...conv('lead'), ...send }, { ...share('one', 'lead'), ...send }, { ...share('two', 'one'), ...send }]); const open = await all(); keeps(ONE_CHAT); const shut = await all(), lists = [seen('lead'), seen('one'), seen('two')], word = [await sent('one'), await sent('two')], news = await channels.propose(asker('one'), FEED, NEWS, { text: 'a word', why: 'x' }), other = [news.proposal ? news.proposal.state : `? ${news.code}`, may('one')];
    const asked = real.keptInTeams; real.keptInTeams = () => new Set(); let loose; try { loose = await all(); } finally { real.keptInTeams = asked; } lets(ONE_CHAT); const back = await all();
    ok(same([open, shut, back], [['in in', 'in in'], ['no in', 'no in'], ['in in', 'in in']]) && same(lists, [[OPS, NEWS], [NEWS], [NEWS]]) && word.every((x) => x === '? not-found') && other[0] !== '? not-found' && !other[1], '⑫ the account shared with a member, and by that one with the next: the chat that the lead keeps from the first is not there for either, to read, to list or to answer; the others are', { open, shut, back, lists, word, other });
    ok(same(loose, ['no in', 'in in']), '⑫ RED (the account is judged for all its chats at once): whom it is kept from lets the next one into the very chat', loose);
    put(RAW, [conv('lead'), share('one', 'lead')]); const raw = [await RAW.ask('one')]; keeps(WHOLE); raw.push(await RAW.ask('one'), await RAW.ask('lead')); lets(WHOLE); raw.push(await RAW.ask('one')); await clears(RAW); ok(same(raw, [IN, NO, IN, IN]), '⑫ the raw road to the account, shared: kept from the account, that member has none', raw); }
  // ⑮ …and none that the PERSON closed to the one it is for
  { const all = async () => [await both('lead'), await both('one'), await both('two')], seen = (w) => [OPS, NEWS].filter((r) => rooms(w).includes(`${FEED}/${r}`)), open = is('in in', 'in in', 'in in'), of = ([lead, one, two]) => is(lead, one, two);
    at(ACCOUNT, [{ ...conv('lead'), ...send }, { ...share('one', 'lead'), ...send }, { ...share('two', 'one'), ...send }]); const free = of(await all()); lays('channel-reach', CHAT, [], [conv('one')]); const shut = of(await all()), lists = [seen('lead'), seen('one'), seen('two')], doors = [await sent('one'), await sent('two'), (await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] })).code];
    const first = real.heldRows; real.heldRows = (d, r, w, p) => first(d, r, w, p); let loose; try { loose = of(await all()); } finally { real.heldRows = first; } lays('channel-reach', CHAT, [conv('one')].map((e) => ({ level: 'visible', authority: 'draft', ...e })), [conv('two')]); const named = of(await all());
    lays('channel-reach', CHAT, []); lays('channel-reach', RULE, [], [conv('one')]); const ruled = of(await all()), byRule1 = [seen('lead'), seen('one'), seen('two')]; lays('channel-reach', RULE, []); lays('channel-reach', CHAT, [], [conv('lead')]); const lead = of(await all()); lays('channel-reach', CHAT, []); const back = of(await all());
    ok(same([free, shut, back], [open, is('in in', 'no in', 'no in'), open]) && same(lists, [[OPS, NEWS], [NEWS], [NEWS]]) && same(doors, ['? not-found', '? not-found', 'no-access']), '⑮ the account is shared with a member, whom the person left out of one of its chats: that chat is not there for it, nor for the next one by that member, to read, to list, to answer or to be notified of; the others are', { free, shut, back, lists, doors });
    ok(same([named, ruled, lead], [is('in in', 'in in', 'no in'), is('in in', 'no in', 'no in'), open]), '⑮ …let into that chat by the person\'s own word it is in, and the next one, left out there, is not; left out by a rule it is out of the rule\'s chats; whoever has the account by the person\'s word reads as each list says, as ever', { named, ruled, lead });
    ok(same(byRule1, [[OPS, NEWS], [NEWS], [NEWS]]), '⑮ …and neither one\'s list of chats names one that the rule closes', byRule1);
    ok(same(loose, open), '⑮ RED (the nearer lists are not asked): the share of the account opens the very chat', loose); }
  at(ACCOUNT, [conv('lead'), share('one', 'lead')]); const w = await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] }), listed = () => J(channels.accessFor(asker('one'))).includes(FEED);
  ok(w.ok && listed(), '⑨ the member sets its own notification there, and its list of what it may read names the account', w);
  tasks.setTeamLead(T, key(WHO.two)); tasks.unbind(T, key(WHO.lead), { by: 'person' }); const off = await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] }), seen = listed(); tasks.bind(T, key(WHO.lead), { by: 'person' }); tasks.setTeamLead(T, key(WHO.lead));
  ok(off.ok === false && off.code === 'no-access' && !seen, '⑨ its giver leaves the team: no notification there, and no word of the account', { off, seen });
  { const named = () => J(channels.accessFor(asker('lead'))).includes(FEED); at(ACCOUNT, [post]); const before = named(); tasks.setTeamLead(T, key(WHO.two)); const deaf = named(); channels.membershipChanged(); const told = named(); tasks.setTeamLead(T, key(WHO.lead)); channels.membershipChanged();
    ok(before && !told, '⑨ another leads, in the very run in which the account was read for whoever led: from the change on it is not there', { before, told }); ok(deaf, '⑨ RED (the channels are not told that the team changed): what was read a moment ago still lets it in', deaf); }
}
console.log('⑩ an automation key');
{
  const k = minted('Day runs'), own = given(k, 'lead'), row = () => real.rowsFor('automation-key-use', own)[0], add = (e) => real.set('automation-key-use', own, { to: [...row().to, e], except: [] }), four = async () => { const o = {}; for (const w of IDS) o[w] = await uses(w, k); return o; };
  const alone = await four(), put1 = add(share('one', 'lead')), both = await four(), via = automation.keysFor(caller('one')).filter((x) => x.id === k).map((x) => [x.via.length, x.via[0].mode, x.reach]);
  ok(put1.ok && same(alone, is(IN, NO, NO)) && same(both, is(IN, IN, NO)) && same(via, [[1, 'always', 'instance']]), '⑩ the lead has the key by its own name and shares it: the member uses it as the lead does, by the same grant, its mode and its reach', { alone, both, via });
  const A = src('automation-keys.js'), rows = automation.list().keys.find((x) => x.id === k).grants; ok(rows.length === 1 && rows[0].subject === `session:${WHO.lead}`, '⑩ the list of the key names whom the person gave it to, and no share as somebody given it', rows);
  const g = { id: own, keyId: k, mode: 'always', use: row(), today: () => real.heldRows('automation-key-use', own) }, admits = (x) => GM.admits(A.useRowsOf(A.grantOf(x)), { conversationKeys: [WHO.one], groupIds: [T], inheritedGroupIds: [] }).code || IN; ok(admits(g) === IN && admits({ ...g, today: null }) === 'groups_unreadable', '⑩ RED (the grant judged as it is stored): the member is not let in, and it is not known', [admits(g), admits({ ...g, today: null })]);
  tasks.setTeamLead(T, key(WHO.two)); const led = await four(); tasks.setTeamLead(T, key(WHO.lead)); ok(same(led, is(IN, NO, NO)) && same(await four(), is(IN, IN, NO)), '⑩ another leads: whom the person gave it to by name keeps it, and what that one passed on of a key is over while it does not lead', led);
  const u = await automation.ungrant(own), after = await four(); ok(u.ok && !row() && same(after, is(NO, NO, NO)), '⑩ the person takes the key from the lead: the share goes with it', { u, after });
  const cut = GM.withoutGroup({ door: 'automation-key-use', resource: own, to: [{ kind: 'group', id: 'G-1' }, share('one', 'lead')], except: [] }, 'G-1', 'to'); ok(cut.row === null && cut.gone === 1, '⑩ a Task Group that had the key is deleted: no row is left of a share alone', cut);
}
console.log('⑪ a vault entry');
{
  const all = (host) => ({ lead: said(runs('lead', host)), one: said(runs('one', host)) }), at = (r) => (r.ok ? IN : r.code), idOf = (e) => U.grantIdOf(SECRET, GM.principalKey(e)), S1 = share('one', 'lead'), LATE = Date.now() + 864e5;
  sealed.drop(SECRET); seals(conv('lead'), { hosts: [API, MORE] }); seals(S1); ok(at(runs('one')) === IN && at(runs('one', MORE)) === 'outside_hosts' && at(runs('lead', MORE)) === IN, '⑪ the lead may use it for two hosts and shares one: that one and no other', [runs('one').code, runs('one', MORE).code]);
  seals(S1, { hosts: [MORE] }); seals(conv('lead'), { hosts: [API], until: LATE }); const ends1 = Object.fromEntries(U.scopesOf(runs('one').entry).map((s) => [s.host, s.until])); ok(ends1[API] === LATE && ends1[MORE] === null, '⑪ the lead has one host until tomorrow, and shared it with no end: the share ends then too', ends1);
  const ids = [runs('one').id, runs('lead').id]; ok(same(ids, [idOf(S1), idOf(conv('lead'))]), '⑪ a use is counted for the line of the row it went by', ids);
  sealed.drop(SECRET); seals(post); const [a] = [runs('lead').id]; tasks.setTeamLead(T, key(WHO.two)); const b = runs('two').id; tasks.setTeamLead(T, key(WHO.lead)); ok(a === idOf(post) && a === b, '⑪ what is given to whoever leads is counted as one, whoever led then', [a, b]);
  // an hour in which any run goes
  sealed.drop(SECRET); sealed.addMember(SECRET, conv('lead'), { window: Date.now() + 18e5, source: 'card' }); seals(S1); const hour = [at(runs('lead', 'any.example.com')), at(runs('one')), sealed.addMember(SECRET, post, { window: Date.now() + 18e5, source: 'card' }).code, sealed.addMember(SECRET, share('two', 'lead'), { window: Date.now() + 18e5, source: 'card' }).code];
  ok(hour[0] === IN && hour[1] === 'not_granted' && hour.slice(2).every((c) => c === 'bad_principal'), '⑪ an hour in which any run goes is that one conversation\'s: no share passes it on, and no place in a team can be given one', hour);
  // the seal: a share that somebody wrote into the store by itself
  sealed.drop(SECRET); seals(conv('lead')); const [row] = real.rowsFor('vault-use', SECRET), forged = { ...S1, scopes: [{ host: API, source: 'owner' }], mac: '0'.repeat(64) }, w = real.set('vault-use', SECRET, { to: [...row.to, forged], except: [] });
  const RED = U.useVerdict(real.heldFrom(real.rowsFor('vault-use', SECRET), { meet: U.meetShare }), facts('one'), { hosts: [API], destinationKnown: true, now: Date.now() });
  ok(w.ok && at(runs('lead')) === IN && at(runs('one')) === 'not_granted' && RED.ok, '⑪ a share with no mark of the vault gives nothing. RED (worked out before the marks are looked at): it lets the member in', { w: w.code, lead: at(runs('lead')), one: at(runs('one')), RED: at(RED) });
  const kept = saves([conv('lead')]), left = real.rowsFor('vault-use', SECRET)[0].to.map(GM.principalKey); ok(kept.ok && same(left, [GM.principalKey(conv('lead'))]), '⑪ …and the next Save leaves it out: the vault marks nothing that it did not mark before', left);
  // an entry that another conversation stored: what a card allowed opens it to nobody else, by a share neither
  sealed.drop(SECRET); seals(conv('lead'), { source: 'card' }); seals(S1); const mine = (w, s) => sealed.heldBy(facts(w), { shared: () => s }).length; ok(mine('one', false) === 1 && mine('one', true) === 0 && mine('lead', true) === 0, '⑪ what a run\'s card allowed the lead opens no entry of another conversation, for the member no more than for the lead', [mine('one', false), mine('one', true), mine('lead', true)]);
  const r = sealed.revoke(SECRET, GM.principalKey(S1)); ok(r.ok && r.removed && !places(DOORS['vault-use']).length && same(all(API), { lead: IN, one: NO }), '⑪ a share is taken back by its name', { r, now: all(API) });
  seals(S1); sealed.revoke(SECRET, GM.principalKey(conv('lead'))); ok(same(all(API), { lead: NO, one: NO }), '⑪ the person takes it from the lead: whom it was shared with has it no more', all(API));
}
console.log('⑬ a machine\'s page that stands open');
{
  // whoever has the machine through a team is no line of its two lists: such a one comes and goes under nobody's form, and a Save of the other half does not ask for a name
  const E = DOORS.exit, base = () => exit.view('host-1').base, set = async (body) => { try { await exit.setAccess('host-1', { ...body, base: base() }); return 'done'; } catch (e) { return e.code; } };
  await clears(E); const bare = base(), none = await set({ run: { mode: 'only', who: [] } }); put(E, [post]); const led = base(), other = await set({ use: { mode: 'nobody' }, run: { mode: 'only', who: [] } });
  ok(bare === led && none === 'empty_list' && other === 'done' && same(places(E), [BOTH[0]]), '⑬ its form is not told that the list was changed when a lead gets it, and saves with nobody picked; where nobody has it by a team that is asked for', { bare, led, none, other, row: places(E) });
  const X = src('exit-reach.js'), RX = mutantCopies('team-doors-stamp', REPO).load('src/exit-reach.js', anchored(fs.readFileSync(path.join(REPO, 'src/exit-reach.js'), 'utf8'), "g.places && g.mode === 'only' && !g.who.length ? 'nobody' : g.mode", 'g.mode', 'the form of a lead'), 'stamped'), a = exit.view('host-1').access;
  ok(X.exitStamp(a) === bare && RX.exitStamp(a) !== bare, '⑬ RED (the word «only» of a list with nobody picked is a line of it): the open form is told that somebody changed it', { now: X.exitStamp(a), red: RX.exitStamp(a) }); await clears(E);
}
console.log('⑭ a thing that is gone');
{
  const CF = 'src/server/channels-grants.js', CG = src('server/channels-grants.js'), names = (door, res) => (real.rowsFor(door, res)[0] || { to: [] }).to.map(GM.principalKey), pair = (door, res, more = {}) => { lays(door, res, [post, share('one', 'lead')].map((e) => ({ ...e, ...more }))); return () => names(door, res); }, two = { level: 'visible', authority: 'draft' };
  /** each road by which a thing goes, over a row that only the team has → who is in it afterwards */
  const goes = {
    'a machine that is removed': () => { const now = [pair('exit', 'host-1:run'), pair('exit', 'host-1:use')], was = exit.hosts; exit.hosts = { ...was, list: () => [] }; try { exit.pruneLists(); } finally { exit.hosts = was; } return now; },
    'an account of the channels': (Mod = CG) => { const now = [pair('channel-reach', `account:${FEED}`, two), pair('channel-reach', `conversation:${FEED}/${OPS}`, two), pair('channel-api', FEED, { tier: 'read' })]; Mod.create({ grants: () => grants }).removeAccount(FEED); return now; },
    'a rule over many chats': (Mod = CG) => { const now = [pair('channel-reach', Mod.RES.rule('gp-0123456789ab'), two)]; Mod.create({ grants: () => grants }).removeRule('gp-0123456789ab'); return now; },
    'an automation key': async () => { const k = minted('Gone runs'), g = given(k, 'post'), now = [pair('automation-key-use', g)]; const r = await automation.revoke(k); if (!r.ok) throw new Error(`the key is revoked: ${r.code}`); return now; },
    'an entry of the vault': () => { put(DOORS['vault-use'], [post, share('one', 'lead')]); sealed.drop(SECRET); return [() => names('vault-use', SECRET)]; },
    'its last place by its name': () => { put(DOORS['vault-use'], [post]); sealed.revoke(SECRET, BOTH[0]); return [() => names('vault-use', SECRET)]; },
  }, stays = {}; for (const [what, go] of Object.entries(goes)) { const left = (await go()).flatMap((f) => f()); if (left.length) stays[what] = left; }
  ok(same(stays, {}), `⑭ ${Object.keys(goes).join(' · ')}: nobody is left in the row, whoever has it through a team neither`, stays);
  const mute = mutantCopies('team-doors-gone', REPO).load(CF, fs.readFileSync(path.join(REPO, CF), 'utf8').split('removePlaces: true, ').join(''), 'a-row-stays'), red = ['an account of the channels', 'a rule over many chats'].map((w) => goes[w](mute).flatMap((f) => f()).length); ok(same(red, [6, 2]), '⑭ RED (the removal says nothing of the team): both stand in each of its rows, and the next account by that name is theirs', red);
  for (const w of ['an account of the channels', 'a rule over many chats']) goes[w]();
}
console.log('⑯ who is woken by a chat of an account that is shared in a team');
{
  const W = readingWorld({ name: 'team-rights-wakes', ok }), HUB = engineSource(REPO), hubWith = (from, to, why) => W.M8.load(W.ENGINE, anchored(HUB, from, to, why), why.replace(/[^a-z]+/gi, '-')), LEAD = 'conv-lead', FAR = 'conv-far', NEAR = 'conv-near', CREW = 'T-261228-crew', AWAY = 'T-261228-away', C = (k) => ({ kind: 'conversation', key: k }), S = (k, from) => ({ kind: 'member', team: CREW, key: k, from }), SEEN = { level: 'visible', authority: 'draft' };
  const CHAT = { door: 'channel-reach', resource: `conversation:${FEED}/${OPS}` }, ACCOUNT = `account:${FEED}`, ROOMS = { chat: { kind: 'conversation', convId: OPS }, account: { kind: 'account' } };
  /** a row of the account or of a chat, as the person leaves it */
  const rowIn = (r) => (res, to, except = []) => { const was = r.grants.rowsFor('channel-reach', res)[0] || { to: [], except: [] }, s = r.grants.set('channel-reach', res, { to: to.map((e) => ({ ...e, ...SEEN })), except, removePlaces: was.to.map(GM.principalKey), removeExcept: was.except.map(GM.principalKey) }); if (!s.ok) throw new Error(`NOT FORMED: the row of ${res} (${s.code} ${s.error})`); };
  /** the lead has the account by its name, shares it with one, and that one with the next: conv-near, conv-far. Each has set its own notification, on the chat or on the account, by that right alone. A message comes there, `then` something changes, and a message comes again → who has been woken after each, «far,near» */
  const woken = (then, { ENG, at = 'chat', lead = LEAD, all = [C(LEAD), S(NEAR, LEAD), S(FAR, NEAR)] } = {}) => {
    const nots = new Map(), dark = new Set(), lists = (k) => ({ groups: dark.has(k) ? [] : [CREW, ...(nots.has(k) ? [GM.markNot(CREW, nots.get(k))] : [])], inherited: [], ...(dark.has(k) ? { groupsUnread: true } : {}) });
    return W.room({ [FAR]: lists(FAR), [NEAR]: lists(NEAR) }, async (r) => {
      r.grants.setTeams(() => ({ of: (id) => (id === CREW ? { lead, members: [LEAD, NEAR, FAR].map((k) => ({ key: k, keys: [k] })) } : null), facts: (_t, m) => ({ conversationKeys: [m.key], groupIds: lists(m.key).groups, inheritedGroupIds: [], ...(dark.has(m.key) ? { groupsUnreadable: true } : {}) }), kept: () => new Set([...nots.values()].map((x) => GM.thingOf(x.door, x.resource))) }));
      const row = rowIn(r), land = async (k) => r.landed(k, lists(k)), hears = async (m, where) => { await r.fresh([m], where); return r.counts(); };
      row(ACCOUNT, all); const s = await r.eng.setGrain(FEED, ROOMS[at], { watchers: [FAR, NEAR].map((id) => ({ principal: { kind: 'agent', id, name: id }, notify: 'wake' })) }); if (!s || !s.ok) throw new Error(`NOT FORMED: their own notifications there (${J(s).slice(0, 300)})`);
      const out = [await hears(r.last[0])]; await then({ row, all, land, nots, dark }); out.push(await hears(r.last[1])); if (at === 'account') out.push(await hears(r.other[0], NEWS)); if (dark.size) { const who = [...dark]; dark.clear(); for (const k of who) await land(k); await r.look(); out.push(r.counts()); } return out;
    }, { ENG, to: { kind: 'agent', id: LEAD, name: 'lead' }, watchers: false });
  };
  const keep = (k) => async (s) => { s.nots.set(k, CHAT); await s.land(k); }, closed = async (s) => s.row(CHAT.resource, [C(LEAD)], [C(FAR)]), cut = async (s) => s.row(ACCOUNT, [C(LEAD)]), reading = async (s) => { s.row(ACCOUNT, s.all, [{ kind: 'group', id: AWAY }]); s.dark.add(NEAR); await s.land(NEAR); }, besides = async (s) => { s.row(ACCOUNT, [...s.all, { kind: 'group', id: AWAY }]); s.dark.add(NEAR); await s.land(NEAR); }, BY_PLACE = { lead: NEAR, all: [{ kind: 'post', team: CREW }, S(FAR, NEAR)] };
  const CASES = [
    ['nothing changes', async () => { }, {}, ['1,1', '2,2']],
    ['the lead keeps the chat from the first: neither that one nor the next is woken', keep(NEAR), {}, ['1,1', '1,1']],
    ['…from the second: the first still is', keep(FAR), {}, ['1,1', '1,2']],
    ['their notifications are the account\'s, and the chat is kept from the first: no turn for it, and one for each by the next chat', keep(NEAR), { at: 'account' }, ['1,1', '1,1', '2,2']],
    ['the person leaves the second out of the chat', closed, {}, ['1,1', '1,2']],
    ['the share is taken back', cut, {}, ['1,1', '1,1']],
    ['the first one\'s Task Groups begin to be read, and the account leaves a group out: neither, until they are read, and then both', reading, {}, ['1,1', '1,1', '2,2']],
    ['…and their notifications are the account\'s: the same, for each of its chats', reading, { at: 'account' }, ['1,1', '1,1', '1,1', '3,3']],
    ['…and a group has the account besides: the same', besides, {}, ['1,1', '1,1', '2,2']],
    ['…and the first one has it as whoever leads: the same', reading, BY_PLACE, ['1,1', '1,1', '2,2']],
  ];
  for (const [what, then, more, want] of CASES) { const got = await woken(then, more); ok(same(got, want), `⑯ ${what}`, got); }
  // …red. A chat that is kept asks nothing: the account's answer is taken for each of its chats, as it was. The judge asked and the account's answer kept (or the other way round) lets nobody through, so both go
  const ONE_ANSWER = [[' ? at : visibleKeysOf([...(A ? A.scope', ' || true ? at : visibleKeysOf([...(A ? A.scope'], ['CG.hasAnyExcept() || shareAsked(en, grants);', 'CG.hasAnyExcept();'], [', ...rules]) || shareAsked(en));', ', ...rules]));']].reduce((t, [a, b], i) => anchored(t, a, b, `the account speaks for each of its chats, ${i}`), HUB), RED = W.M8.load(W.ENGINE, ONE_ANSWER, 'the-account-speaks'), UNTOLD = hubWith("      else if (p.kind === 'agent' && shareUnjudged(en, p.id)) pks.add(pkOf(p));", '      ', 'what waits is not written down');
  const red = [await woken(keep(NEAR), { ENG: RED, at: 'account' }), await woken(reading, { ENG: hubWith(': {}, { waiting: true });   // B-1e96', ': {});   // B-1e96', 'a chat row that waits is no row') }), await woken(reading, { ENG: UNTOLD })];   // (a notification on the chat itself is held against that chat\'s own reading: it never went by the account\'s one answer)
  ok(same(red[0], ['1,1', '2,2', '3,3']), '⑯ RED (the account\'s one answer is taken for each of its chats): both are woken, and billed, with the words of a chat that neither may open', red[0]); ok(same(red[1], ['1,1', '1,1', '1,1']), '⑯ RED (a notification on the chat whose share waits is taken for one that is not in effect): neither hears of it, ever', red[1]); ok(red[2][1] === '1,1' && red[2][2] === '1,2', '⑯ RED (whoever has it by the first one is not written down as waiting): that one never hears of it', red[2]);
  const GF = 'src/server/channels-grants.js', mute = W.M8.write(GF, anchored(fs.readFileSync(path.join(REPO, GF), 'utf8'), "{ ...GM.bareOf(e), ...(e.kind === 'post' && e.key ? { key: String(e.key) } : {}) }", 'GM.bareOf(e)', 'whose place it is'), 'whose-place'), NOBODYS = W.M8.load(W.ENGINE, anchored(HUB, "require('./channels-grants.js')", `require(${J(mute)})`, 'the lists it asks'), 'whose-place-hub'), led = await woken(reading, { ...BY_PLACE, ENG: NOBODYS }); ok(led[1] === '1,1' && led[2] === '2,1', '⑯ RED (the lead\'s place that is undecided names nobody): whoever leads never hears of it', led);
  /** the account is shared with the first one, and a rule of it leaves that one out: its list. Then whoever leads has the account, one asker is let in, and another one leads: the very same asker again */
  const told = (ENG) => { let lead = LEAD; const its = { groups: [CREW], inherited: [] }; return W.room({ [FAR]: its, [NEAR]: its }, async (r) => {
    r.grants.setTeams(() => ({ of: (id) => (id === CREW ? { lead, members: [LEAD, NEAR, FAR].map((k) => ({ key: k, keys: [k] })) } : null), facts: (_t, m) => ({ conversationKeys: [m.key], groupIds: [CREW], inheritedGroupIds: [] }), kept: () => new Set() }));
    const row = rowIn(r), ask = (id) => ({ kind: 'agent', id, name: id, groups: [CREW], inheritedGroups: [], msgLevelFor: () => 'none' }), sees = (c) => r.eng.listFor(c).conversations.map((x) => String(x.key)).filter((k) => [OPS, NEWS].some((id) => k === `${FEED}/${id}`)).map((k) => k.slice(FEED.length + 1)).sort(), reads1 = async (c) => (await r.eng.readForAsync(c, FEED, NEWS, {})).ok === true;
    const rule = await r.eng.setGrain(FEED, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Announcements' }] }, access: [{ principal: { kind: 'agent', id: 'conv-else' }, authority: 'draft' }] }); if (!rule.ok || !rule.grain) throw new Error(`NOT FORMED: a rule (${J(rule).slice(0, 300)})`);
    row(ACCOUNT, [C(LEAD), S(NEAR, LEAD)]); row(`rule:${rule.grain.id}`, [C('conv-else')], [C(NEAR)]); const list = [sees(ask(NEAR)), await reads1(ask(NEAR))]; row(`rule:${rule.grain.id}`, [C('conv-else')]); const free = [sees(ask(NEAR)), await reads1(ask(NEAR))];
    row(`rule:${rule.grain.id}`, []); lead = FAR; row(ACCOUNT, [{ kind: 'post', team: CREW }]); await r.eng.membershipChanged(); const c = ask(FAR), first = await reads1(c); lead = LEAD; await r.eng.membershipChanged(); return { list, free, one: [first, await reads1(c), await reads1(ask(FAR))] };
  }, { ENG, to: { kind: 'agent', id: LEAD, name: 'lead' }, watchers: false }); };
  const now = await told(), LISTS = await told(hubWith('(CG.keptChats(rec.id).length || ruleLeavesOut(rec.id)) && byShare', 'CG.keptChats(rec.id).length && byShare', 'a rule is not asked')), SAME = await told(hubWith(' || m.teams !== teams', '', 'one asker, one answer'));
  ok(same(now, { list: [[OPS], false], free: [[NEWS, OPS], true], one: [true, false, false] }), '⑮ the list of a member whom a rule leaves out names no chat of that rule; and one asker that was let in as whoever leads is not, once another one leads', now);
  ok(same(LISTS.list, [[NEWS, OPS], false]), '⑮ RED (the account\'s one answer is the list\'s): the member reads the name of a chat that it may not open', LISTS.list); ok(same(SAME.one, [true, true, false]), '⑮ RED (its answer is kept while the rows stand still): the one before goes on reading', SAME.one);
}
await finish();
report();
