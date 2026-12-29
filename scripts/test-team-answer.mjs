#!/usr/bin/env node
// test-team-answer — ONE OF A TEAM ASKS THE PERSON FOR A RIGHT, AND WHO HAS IT AFTER THE ANSWER (row B-5418; the owner's page on teams, section 6, 主开发 r18278, lane bl-design; src/team-answer.js, src/server/team-facts.js askerPlaceOver + answerTo,
// and the five doors whose answer may last: a chat, an automation key, a website login, a browser profile, a vault entry). Real engines over the one store of the grants (scripts/team-doors-world.mjs) and one real For-you store: whether somebody is
// let in is asked of each door's own verdict, and the pages are drawn by their own code.
//   ① the rule by itself: which answers last, the words of a card, what a press says back, and whom it gives the right to
//   ② at every door: the lead's «Allow» is the lead's place (another who leads has it, a member by a share), «Only the lead» stays there; a member's is its own, and «Only this one» lets nobody share it; one of no team as it always was
//   ③ who leads has changed since the card was drawn, or cannot be read: refused by name, nothing written, and the ask stands to be answered again
//   ④ an exception that leaves the asker out goes with the answer; what was given to one alone is not opened by a later «Allow»; the vault's mark covers it
//   ⑤ For you: a card says of its asker where it stands, and hears of a change there, of nothing else
//   ⑥ the pages: the third button beside the answer that lasts, one line under them, and the lines that said «this conversation» · ⑦ the band of the Vault window has the same · ⑩ which of the two was pressed reaches the hub, at each kind
//   ⑧ what a run's card, and a standing request's, says it replaces is what its press replaces: in the lead's place, and the first press lands
//   ⑨ «only this one» stays where the person saves the entry's list for another reason · ⑪ the hub's own routes and wires, line by line
//   ⑫ «given» and «already» are said only where the next command goes through (主开发 r19400): a paired computer that leaves the asker out (row B-1c15), a Task Group that is left out: refused at the press by its name, in the page's words, and nothing is written
// Run: node scripts/test-team-answer.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, src, quiet, flags, finish, sub, GM, cid, key, WHO, IDS, live, real, grants, tasks, store, T, statusKey, groupsOf, lineageOf, post, share, conv, IN, NO, said, PROFILE, bk, keeper, keeperOf, exit, lays, FEED, OPS, asker, caller, facts, is } from './team-doors-world.mjs';
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), M = mutantCopies('team-answer', REPO), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const TA = src('team-answer.js'), TF = src('server/team-facts.js'), U = src('vault-use-grant.js'), { UserTodoManager } = src('user-todos.js'), POST = GM.principalKey(post), lead = (w) => tasks.setTeamLead(T, key(WHO[w]));

// ── the one tray, and the doors that file their asks in it ──
let frames = 0; const tray = new UserTodoManager({ dataDir: sub('tray'), expirySweepMs: 3600e3, onChange: () => { frames++; } }), place = TF.askerPlaceOver(() => store); tray.setTeams(place);
/** whom an answer gives it to, as a route hands it on, by what a page's body said */
const toOf = (body = {}, Mod = TF) => Mod.answerTo({ app: { locals: { teamPlace: place } }, body }), openOf = (type) => tray.snapshot().open.filter((i) => i.action && i.action.type === type);
const vault = src('server/vault-engine.js').create({ dataDir: sub('vault'), kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false, bcast() { } }); { const v = await vault.setup('the second password of this suite'); if (v && v.ok === false) throw new Error(`the vault is set up: ${v.code}`); }
const channels = src('server/channels-engine.js').create({ dataDir: sub('asked'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, userTodos: tray, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { } }, liveSessions: () => [], lineageOf });
await channels.pass(FEED, { force: true }); await channels.refresh(FEED, OPS); await channels.pass(FEED, { force: true });
const STATUS = 'conversations.status', keys = src('server/automation-engine.js').create({ dataDir: sub('mine'), vault, grants, userTodos: tray, groupNameOf: () => 'Harbour works', verbs: src('server/conversation-ops.js').automationVerbs({ activeSessions: live, ops: { conversationStatus: () => ({ ok: true, state: 'idle' }) }, groupsOf, lineageOf }) });
const logins = src('server/browser-logins.js').create({ vault, grants: () => grants, log() { }, forYou: { add: () => null, resolve() { }, list: () => [] } }), paste = src('server/vault-paste-door.js').create({ vault, userTodos: tray, logins, log() { } });
const uses = src('server/vault-use-grants.js').create({ grants: () => grants, vault, dataDir: sub('uses'), log() { } }), SECRET = 'secret:0a1b2c3d4e', ENTRY = `secrets:${SECRET}#secret`, REF = `vault://secrets/${SECRET}/secret`, API = 'api.example.com', PW = ['value', 'of', 'this', 'suite'].join('-');
{ const v = vault.secretPut(SECRET, PW, { prov: 'owner', label: 'Harbour API', kind: 'api-key', hosts: [] }); if (!v.ok) throw new Error(`the entry is stored: ${v.code}`); }
const run = src('server/vault-run-door.js').create({ dataDir: sub('runs'), vault, userTodos: tray, sources: { secrets: () => src('server/vault-contents.js').secretSource({ vault }) }, instanceKind: () => 'cluster', runRoot: () => sub('root'), home: sub('home'), agentEnv: () => ({ PATH: '/usr/bin:/bin' }), liveOf: () => true, log() { }, useGrants: uses, useFacts: (c) => facts(IDS.find((w) => WHO[w] === c.conversationId)), placeOf: place });
const rowAt = (door, res) => (res && real.rowsFor(door, res)[0]) || { to: [], except: [] }, listed = (row) => row.to.map((e) => GM.principalKey(e) + (e.keeps ? ' alone' : '')).sort(), lay = (door, res, to, except = []) => { const r = real.set(door, res, { to, except, removePlaces: rowAt(door, res).to.map(GM.principalKey) }); if (!r.ok) throw new Error(`${door} ${res} is refused: ${r.code} ${r.error || ''}`); };
const empty = (door, res) => { if (rowAt(door, res).to.length || (rowAt(door, res).except || []).length) real.set(door, res, { to: [], except: [], removeExcept: (rowAt(door, res).except || []).map(GM.principalKey), removePlaces: rowAt(door, res).to.map(GM.principalKey) }); };
let nth = 0;
/** EACH DOOR: `ask(w)` files one's ask and → { press(body): the person's answer that lasts, item(): its card } · `row()` who is on its list · `in(w)` the door's own verdict · `add(e)` one more on the list · `clear()` */
const DOORS = {
  'channel-access-request': {
    res: ['channel-reach', src('server/channels-grants.js').RES.request(`${FEED}/${OPS}`)], more: { level: 'visible' },
    ask: async (w) => { const r = await channels.request({ ...asker(w), sessionKey: key(WHO[w]) }, FEED, OPS, 'the harbour plan'); if (!r.ok || !r.request) throw new Error(`the ask of ${w}: ${J(r)}`); return { press: (b) => channels.decideRequest(r.request.id, true, 'user', { person: true, to: toOf(b) }), item: () => tray.get(r.request.todoId), end: () => channels.decideRequest(r.request.id, false, 'user') }; },
    in: async (w) => { const r = await channels.readForAsync(asker(w), FEED, OPS, {}); return r.ok ? IN : r.code === 'not-found' ? NO : `? ${r.code}`; },
  },
  'automation-ask': {
    res: ['automation-key-use', null],
    ask: async (w) => {
      const D = DOORS['automation-ask'], k = keys.mint({ name: `Night runs ${++nth}`, scopes: [STATUS], limits: { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, by: 'user' }); if (!k.ok) throw new Error(`the key is made: ${k.code}`); D.key = k.id || k.key.id; D.res[1] = null;
      const ctl = new AbortController(), used = keys.use({ caller: caller(w), verb: STATUS, args: { target: WHO.out }, want: D.key, signal: ctl.signal }); let a = null, early = null; used.then((r) => { early = r; }); while (!a && !early) { a = keys.listAsks().find((q) => q.keyId === D.key) || null; if (!a) await new Promise(setImmediate); } if (!a) throw new Error(`the key's ask of ${w} is not there: ${J(early)}`);
      return { press: async (b) => { const r = await keys.answer(a.askId, { answer: 'always', reach: 'instance', to: toOf(b) }); if (r.ok) { await used; const at = real.rowsOfDoor('automation-key-use').find((x) => !D.old.has(x.resource)); D.res[1] = at ? at.resource : null; } return r; }, item: () => openOf('automation-ask').find((i) => i.action.askId === a.askId), end: async () => { ctl.abort(); await used; } };
    },
    in: async (w) => { const r = await keys.use({ caller: caller(w), verb: STATUS, args: { target: WHO.out }, want: DOORS['automation-ask'].key, signal: AbortSignal.abort() }); return r.ok ? IN : r.code === 'caller_gone' ? NO : `? ${r.code} ${r.why || ''}`; },   // (not given: a card is asked for, and this caller does not wait for it)
    clear: () => { DOORS['automation-ask'].old = new Set(real.rowsOfDoor('automation-key-use').map((x) => x.resource)); },
  },
  'secret-request': {
    res: ['browser-login', null],
    ask: async (w) => {
      const D = DOORS['secret-request'], site = `https://shop${++nth}.example.test`, q = paste.request({ caller: { conversationId: WHO[w], sessionKey: key(WHO[w]), name: `Conversation ${w}`, scope: WHO[w] }, words: 'the shop login', purpose: 'order the parts', kind: 'login', hosts: site }); if (!q.ok && !q.requestId) throw new Error(`the login's ask of ${w}: ${J(q)}`);
      D.user = `keeper${nth}`; D.res[1] = `${site}#${D.user}`; return { press: (b) => paste.answer(q.requestId, { answer: 'store', by: 'user', person: true, login: { username: D.user, password: PW, allow: true, to: toOf(b) } }), item: () => openOf('secret-request').find((i) => i.action.requestId === q.requestId), end: () => paste.answer(q.requestId, { answer: 'deny', by: 'user' }) };
    },
    in: async (w) => said(logins.mayUseFor(facts(w)).find((x) => x.detail.user === DOORS['secret-request'].user) || { ok: false, code: 'not_granted' }),
    clear() { },
  },
  'browser-grant': {
    res: ['browser-profile', PROFILE],
    ask: async (w) => { const it = tray.add(key(WHO[w]), { text: 'May I use the harbour browser?', kind: 'action', by: 'agent', origin: 'agent', action: { type: 'browser-grant', profileId: PROFILE, label: 'Team browser' } }); return { press: async (b) => { try { return { ok: true, ...keeper.letAsker(PROFILE, bk(w), toOf(b)) }; } catch (e) { return { ok: false, code: e.code, error: e.message }; } }, item: () => tray.get(it.id), end: () => tray.setStatus(it.id, 'dismissed', 'user') }; },
    in: async (w) => { try { keeper.setPin(bk(w), PROFILE, { by: 'agent' }); return IN; } catch (e) { return e.code === 'not_owner' ? NO : `? ${e.code}`; } },
  },
  'vault-grant-ask': {
    res: ['vault-use', ENTRY],
    ask: async (w) => { run._reqQuiet?.clear?.(); const q = await run.request({ caller: { conversationId: WHO[w], sessionKey: key(WHO[w]), name: `Conversation ${w}`, cwd: sub('home'), scope: WHO[w] }, entry: REF, purpose: 'send the plan', standing: true, hosts: [API] }); if (!q.ok) throw new Error(`the vault's ask of ${w}: ${J(q)}`); return { press: async (b) => run.answerRequest(q.askId, { answer: 'standing', reauthed: true, by: 'user', person: true, to: toOf(b) }), item: () => openOf('vault-grant-ask').find((i) => i.action.askId === q.askId), end: () => run.answerRequest(q.askId, { answer: 'deny' }) }; },
    in: async (w) => said(uses.verdictFor(ENTRY, facts(w), { hosts: [API], destinationKnown: true })), row: () => uses.rowsOf(ENTRY)[0] || { to: [], except: [] },
    add: (e) => { const r = uses.addMember(ENTRY, e, { hosts: [API], source: 'owner' }); if (!r.ok) throw new Error(`the vault's row is refused: ${r.code}`); }, clear: () => { uses.drop(ENTRY); empty('vault-use', ENTRY); },
  },
};
for (const D of Object.values(DOORS)) {
  D.old = new Set(); D.row = D.row || (() => rowAt(...D.res)); D.clear = D.clear || (() => empty(...D.res));
  D.add = D.add || ((e) => { const row = rowAt(...D.res); lay(...D.res, [...row.to, { ...e, ...(D.more || {}) }], row.except || []); });
  D.all = async () => { const o = {}; for (const w of IDS) o[w] = await D.in(w); return o; };
}
const CARD = (type, more = {}) => ({ id: `x-${type}`, status: 'open', sessionKey: key(WHO.one), action: { type, askId: 'a', ...({ 'vault-grant-ask': { standing: true }, 'secret-request': { kind: 'login', requestId: 'sr-1' }, 'browser-grant': { profileId: PROFILE, label: 'Team browser' }, 'channel-access-request': { id: 'rq-1' } }[type] || {}), ...more } });
const HERE = { team: T, title: 'Harbour works', lead: true }, THERE = { ...HERE, lead: false }, LASTS = { 'channel-access-request': 'approve', 'vault-grant-ask': 'standing', 'vault-run-ask': 'always', 'automation-ask': 'always', 'browser-grant': 'grant', 'secret-request': 'store' };

console.log('① the rule by itself');
{
  const w = Object.keys(LASTS).map((type) => { const l = TA.wordsOf({ ...CARD(type), team: HERE }), m = TA.wordsOf({ ...CARD(type), team: THERE }); return [type, TA.lastingOf(CARD(type)), l && l.alone.key, m && m.alone.key, TA.wordsOf(CARD(type))]; });
  ok(same(w, Object.entries(LASTS).map(([type, a]) => [type, a, a === 'always' ? 'Always, only the lead' : 'Only the lead', type === 'automation-ask' ? null : a === 'always' ? 'Always, only this one' : 'Only this one', null])), '① six kinds of ask have an answer that lasts, with a third button for one of a team, and none for the others; a member that asks for an automation key could hand it to nobody, so its card says nothing of a team', w);
  { const open = M.load('src/team-answer.js', anchored(text('src/team-answer.js'), '(p.lead === true || !l.byLead)', 'true', 'who can hand a key on'), 'key-card'), red = open.wordsOf({ ...CARD('automation-ask'), team: THERE }), rows = src('foryou-actions.js').ROWS.filter((r) => r.lasts && r.lasts.byLead).map((r) => r.type); ok(!!red && /can let the others of its team use it/.test(red.line.key) && same(rows, ['automation-ask']) && same([...GM.BY_LEAD], ['automation-key-use']), 'RED ①: without that its card promises the member that it can let the others use the key', { red, rows }); }
  { const all = src('foryou-actions.js').ROWS.filter((r) => r.lasts).map((r) => r.type); ok(same(all.sort(), Object.keys(LASTS).sort()), '① …and no other kind has one: a new one is put on this list with its door', all); }
  const none = [CARD('vault-run-ask', { always: false }), CARD('vault-run-ask', { late: true }), CARD('vault-grant-ask', { standing: false }), CARD('secret-request', { kind: 'text' }), CARD('secret-request', { update: 'web-login:x' }), CARD('hub-act-ask'), { ...CARD('automation-ask'), clearedAt: 1 }].map((i) => TA.wordsOf({ ...i, team: HERE }));
  ok(none.every((x) => x === null), '① where a card offers nothing that lasts (a run whose hosts nobody knows, a late one, a leave for eight hours, a value, a login put right, a cleared one) nothing of the team is on it', none);
  const card = { ...CARD('vault-run-ask'), team: HERE };
  ok(same([TA.saidWith(card, 'always'), TA.saidWith(card, 'always', true), TA.saidWith(card, 'once', true), TA.saidWith(CARD('vault-run-ask'), 'always', true)], [{ place: `${T}:lead` }, { place: `${T}:lead`, alone: true }, {}, {}]), '① a press says which place its card drew beside the answer that lasts alone; one for this once says nothing of it');
  ok(TA.doneOf(card, 'always').key.includes('who can give it') && TA.doneOf(card, 'always', true).key.includes('for nobody else') && TA.doneOf(card, 'once') === null && TA.doneOf(card, 'always').params.team === 'Harbour works', '① …and the line after it says who has it now');
  const g = (o) => TA.given({ key: WHO.one, name: 'One', ...o }), who = (r) => (r.ok ? GM.principalKey(r.to) + (r.to.keeps ? ' alone' : '') + ` for ${r.for === WHO.one}` : r.code), at = (l) => ({ team: T, lead: l }), ONE = `conversation:${WHO.one}`;
  const table = (Mod) => { const f = (o) => who(Mod.given({ key: WHO.one, name: 'One', ...o })); return [f({ now: at(true), place: `${T}:lead` }), f({ now: at(true), place: `${T}:lead`, alone: true }), f({ now: at(false), place: `${T}:member` }), f({ now: at(false), place: `${T}:member`, alone: true }), f({ now: null }), f({ now: null, alone: true }),
    f({ now: at(true) }), f({ now: undefined }), f({ now: at(false), place: `${T}:lead` }), f({ now: null, place: `${T}:member` }), f({ now: undefined, place: `${T}:lead` })]; };
  const want = [`${POST} for true`, `${POST} alone for true`, `${ONE} for true`, `${ONE} alone for true`, `${ONE} for true`, `${ONE} for true`, `${ONE} alone for true`, `${ONE} alone for true`, 'place_moved', 'place_moved', 'place_unread'];
  ok(same(table(TA), want) && g({ now: at(false) }).to.name === 'One', '① whom it gives it to: the lead\'s place, a member by its name, one of no team by its name whatever a page says; where the page drew no team, whoever asked, and that one alone; a place that is another by now, or cannot be read, is refused', table(TA));
  { const old = M.load('src/team-answer.js', anchored(text('src/team-answer.js'), 'drew && now && now.lead', 'now && now.lead', 'did the page draw a team'), 'undrawn'), red = table(old)[6]; ok(red.startsWith(POST), 'RED ①: a press on a page that never named a team gives the right to whoever leads one', red); }
  const blind = M.load('src/team-answer.js', anchored(text('src/team-answer.js'), "if (wordOf(now) !== place) return no('place_moved', { team: now });", '', 'the comparison with what the card drew'), 'no-compare'), got = table(blind);
  ok(got[8] === `${ONE} for true` && got[9] === `${ONE} for true` && same(got.slice(0, 8), want.slice(0, 8)), 'RED ①: without the comparison an answer to «the lead asks» gives a member the right by its name, and says nothing', got);
  ok(same([{ place: 'x', alone: true }, { place: 3, alone: 'yes' }, null, { place: 'y'.repeat(201) }].map(TA.saidIn), [{ place: 'x', alone: true }, { alone: false }, { alone: false }, { alone: false }]), '① of a page\'s body only these two words are read, each in its own form');
}

console.log('② at every door');
for (const [type, D] of Object.entries(DOORS)) {
  const press = async (w, body) => { const a = await D.ask(w), item = a.item(), r = await a.press(body); return { r, item, row: listed(D.row()) }; }, SAID = { lead: `${T}:lead`, one: `${T}:member` };
  lead('lead'); await D.clear();
  const a = await press('lead', { place: SAID.lead }), first = await D.all(); D.add(share('one', 'lead')); const shared = await D.all(); lead('two'); const moved = await D.all(); lead('lead');
  ok(a.r.ok === true && !!a.item && tray.teamOf({ ...a.item, status: 'open' }) !== null && same(a.row, [POST]) && same(first, is(IN, NO, NO)), `② ${type}: the lead asked and «Allow» gives it to the lead's place, not to its name`, a);
  ok(same(shared, is(IN, IN, NO)) && moved.two === IN && moved.lead === NO, `② ${type}: …the lead lets a member use it, and whoever leads next has it instead`, { shared, moved });
  await D.clear(); const b = await press('lead', { place: SAID.lead, alone: true }); D.add(share('one', 'lead')); const only = await D.all();
  ok(b.r.ok === true && same(b.row, [`${POST} alone`]) && same(only, is(IN, NO, NO)), `② ${type}: «Only the lead» is the same place, and a share of it holds for nobody`, { b, only });
  await D.clear(); const c = await press('one', { place: SAID.one }); D.add(share('two', 'one')); const its = await D.all(), key1 = type === 'automation-ask';   // (主开发 r18473: a key is passed on by whoever leads, and by nobody else)
  ok(c.r.ok === true && same(c.row, [`conversation:${WHO.one}`]) && same(its, is(NO, IN, key1 ? NO : IN)), `② ${type}: a member asked: it is given by its name, and it may ${key1 ? 'use it, and pass a key on to nobody' : 'let another one use it'}`, { its, row: c.row, r: c.r });
  await D.clear(); const d = await press('one', { place: SAID.one, alone: true }); D.add(share('two', 'one')); const alone = await D.all();
  ok(d.r.ok === true && same(d.row, [`conversation:${WHO.one} alone`]) && same(alone, is(NO, IN, NO)), `② ${type}: «Only this one» keeps it there`, { d, alone });
  await D.clear(); const e = await press('out', { alone: true }), other = await D.all(); await D.clear(); const f = await press('lead', {}); D.add(share('one', 'lead')); const bare = await D.all();
  ok(e.r.ok === true && same(e.row, [`conversation:${WHO.out}`]) && tray.teamOf({ ...e.item, status: 'open' }) === null && same(other, is(NO, NO, NO, IN)), `② ${type}: one of no team asked: as it always was, by its name`, { e, other });
  ok(f.r.ok === true && same(f.row, [`conversation:${WHO.lead} alone`]) && same(bare, is(IN, NO, NO)), `② ${type}: a page that says no place drew no team: the right is that conversation's alone, though it leads one`, { f, bare });
  await D.clear();
}

console.log('③ the place is another by then');
for (const [type, D] of Object.entries(DOORS)) {
  lead('lead'); await D.clear(); const a = await D.ask('one'), wrong = await a.press({ place: `${T}:lead` }), none = listed(D.row()), stands = { ...a.item() };   // (as it is now: the tray writes in the very item)
 
  flags.unread = true; const dark = await a.press({ place: `${T}:member` }); flags.unread = false; const still = listed(D.row()), then = await a.press({ place: `${T}:member` });
  ok(wrong.ok === false && wrong.code === 'place_moved' && dark.code === 'place_unread' && same([none, still], [[], []]) && stands.status === 'open' && then.ok === true && same(listed(D.row()), [`conversation:${WHO.one}`]), `③ ${type}: refused by name while the card says another place, or nobody can say; nothing is written, and the same ask is answered afterwards`, { stands: stands.status, row: listed(D.row()), none, still, wrong, dark, then: then.code || then.ok });
  await D.clear();
}
{
  const byName = M.load('src/server/team-facts.js', anchored(text('src/server/team-facts.js'), "now: typeof at === 'function' ? at(key) : null", 'now: null', 'where the asker stands'), 'no-place'), its = { place: `${T}:lead` }, r = toOf(its, byName)(WHO.lead, 'Lead');
  ok(r.code === 'place_moved' && GM.principalKey(toOf(its)(WHO.lead).to) === POST, 'RED ②: a hub that does not ask where the asker stands refuses the very card that it drew', r);
}
{
  // the item is not in For you any more: the request stands in the chat's access window and on the card's own page, and both draw the team
  const D = DOORS['channel-access-request']; lead('lead'); await D.clear(); const a = await D.ask('lead'), it = a.item(), drawn = () => { const q = (channels.requestView(it.action.id) || {}).team; return q ? q.place : null; }, open = drawn(), all = tray._state.items; tray._state.items = all.filter((i) => i.id !== it.id); const hidden = [tray.get(it.id) || null, drawn()]; tray._state.items = all; await a.end(); const over = drawn();
  ok(same([open, hidden, over], [`${T}:lead`, [null, `${T}:lead`], null]), '② a request whose item is not in For you says where its asker stands all the same, until it is answered', { open, hidden, over });
}

console.log('④ an exception, and what one alone has');
for (const type of ['browser-grant', 'vault-grant-ask']) {
  const D = DOORS[type], LEFT = conv('lead'); lead('lead'); await D.clear();
  if (type === 'vault-grant-ask') { const r = uses.setRow(ENTRY, { to: [], except: [LEFT] }, { reauthed: true }); if (!r.ok) throw new Error(`the exception is laid: ${r.code}`); } else lay(...D.res, [], [LEFT]);
  const a = await D.ask('lead'), r = await a.press({ place: `${T}:lead` }), row = D.row(), now = await D.all();
  ok(r.ok === true && same(listed(row), [POST]) && !(row.except || []).length && same(now, is(IN, NO, NO)), `④ ${type}: the lead was left out by its name; the answer that gives its place the right lifts that too`, { r, row, now });
  await D.clear();
}
for (const [type, D] of Object.entries(DOORS)) {
  if (type === 'automation-ask' || type === 'secret-request') continue;   // (each ask there is a key or a login of its own)
  lead('lead'); await D.clear(); const a = await D.ask('one'); await a.press({ place: `${T}:member`, alone: true }); D.add(share('two', 'one')); const g = toOf({ place: `${T}:member` })(WHO.one, 'One').to;
  if (type === 'browser-grant') keeper.letAsker(PROFILE, bk('one'), () => ({ ok: true, to: g, for: WHO.one })); else if (type === 'vault-grant-ask') D.add(g); else { const w = src('server/channels-grants.js').create({ grants: () => grants }).setLevel(D.res[1], { kind: 'agent', id: WHO.one }, 'visible', { whom: g }); if (!w.ok) throw new Error(`the chat is given once more: ${w.code}`); }
  const now = await D.all(); ok(now.one === IN && now.two === NO, `④ ${type}: what was given to one alone stays so when it is given once more without that word`, { now, row: listed(D.row()) });
  await D.clear();
}
{
  const e = { kind: 'conversation', key: WHO.one, name: 'One', hosts: [API] }, spells = (Mod) => Mod.canonOf(ENTRY, e, [], 0) !== Mod.canonOf(ENTRY, { ...e, keeps: true }, [], 0), bare = M.load('src/vault-use-grant.js', anchored(text('src/vault-use-grant.js'), " + (e && e.keeps === true ? '#keeps' : '')", '', 'the word in the mark'), 'no-mark');
  const D = DOORS['vault-grant-ask']; await D.clear(); const a = await D.ask('one'); await a.press({ place: `${T}:member`, alone: true }); const row = rowAt('vault-use', ENTRY); lay('vault-use', ENTRY, row.to); const before = await D.in('one');
  lay('vault-use', ENTRY, row.to.map((m) => ({ ...m, keeps: false }))); const after = await D.in('one'), bared = (rowAt('vault-use', ENTRY).to[0] || {}).keeps === undefined;   // (as a hand on the disk would: the word is gone, the mark is the old one)
  ok(before === IN && after === NO && bared && spells(U), '④ the vault\'s mark covers «only this one»: with the word taken from the disk the entry is good for nobody', { before, after }); ok(!spells(bare), 'RED ④: a mark without it cannot tell the two apart');
  lay('vault-use', ENTRY, []); await D.clear();
}

console.log('⑤ For you');
{
  for (const i of openOf('browser-grant')) tray.setStatus(i.id, 'dismissed', 'user');   // (what the legs above asked)
  lead('lead'); const D = DOORS['browser-grant'], one = await D.ask('one'), out = await D.ask('out'), seen = () => Object.fromEntries(tray.snapshot().open.filter((i) => i.action && i.action.type === 'browser-grant').map((i) => [i.sessionKey, i.team ? TA.wordOf(i.team) : null]).sort());   // (by who asked: the tray has the newest first, and the two may be of one millisecond)
  const start = seen(); let n = frames; tray.teamsMoved(); const quietly = frames - n; tasks.update(T, { objective: 'the north berth' }); tray.teamsMoved(); const same0 = frames - n; lead('one'); tray.teamsMoved(); const heard = frames - n, then = seen(); lead('lead'); tray.teamsMoved(); seen();
  ok(same(start, { [key(WHO.one)]: `${T}:member`, [key(WHO.out)]: null }) && quietly === 0 && same0 === 0 && heard === 1 && then[key(WHO.one)] === `${T}:lead` && !J(tray.get(one.item().id)).includes('"team"'), '⑤ a card says where its asker stands, as the list is sent and never on the item; the pages hear of it when somebody else leads, and of nothing else', { start, then, quietly, same0, heard });
  const deaf = M.load('src/user-todos.js', anchored(text('src/user-todos.js'), "if (this._teamsSaid !== undefined && teamsSaidOf(", 'if (false && teamsSaidOf(', 'the look at what the pages were told'), 'deaf'); let heardBy = 0; const t2 = new deaf.UserTodoManager({ dataDir: sub('deaf'), expirySweepMs: 3600e3, onChange: () => { heardBy++; } });
  t2.setTeams(place); t2.add(key(WHO.one), { text: 'May I?', kind: 'action', by: 'agent', origin: 'agent', action: { type: 'browser-grant', profileId: PROFILE, label: 'Team browser' } }); t2.snapshot(); const m = heardBy; lead('one'); t2.teamsMoved(); ok(heardBy === m, 'RED ⑤: a tray that does not look keeps the old words on every page'); lead('lead');
  const W = text('src/server/task-groups-wiring.js'), on = W.indexOf('onChange: (ch) => {'); ok(on > 0 && W.slice(on, W.indexOf('\n    },\n', on)).includes('teamsMoved()'), '⑤ …and the Task Groups\' own change is what makes it look');
  await one.end(); await out.end(); t2.stop();
}

console.log('⑥ the pages');
{
  const files = ['src/server/channels-access.js', 'src/server/automation-engine.js', 'src/server/vault-run-door.js', 'src/foryou-actions.js'].map((f) => text(f).replaceAll("\\'", "'")), stands = (L) => Object.keys(L).filter((k) => !files.some((s) => s.includes(k)));
  ok(same(stands(TA.LINES), []) && Object.values(TA.LINES).every((v) => !/this conversation (?:alone|only)|THIS conversation|to this conversation|This conversation/.test(v)), '⑥ each line that a team\'s card says otherwise stands word for word in the file that files it, and says nothing of one conversation any more', stands(TA.LINES));
  ok(stands({ ...TA.LINES, 'Always grants the key to this window.': '' }).length === 1, 'RED ⑥: a line that its file has reworded is named here');
  const noop = () => { }, el = () => ({ dataset: {}, style: {}, className: '', classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, append: noop, appendChild: noop, setAttribute: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], innerHTML: '', textContent: '' });
  Object.assign(globalThis, { window: globalThis, addEventListener: globalThis.addEventListener || noop, removeEventListener: globalThis.removeEventListener || noop, localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, document: { createElement: el, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener: noop, removeEventListener: noop, documentElement: { style: {}, lang: 'en' }, body: el(), head: el() } });
  const R = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-row.js')).href), L = await import(pathToFileURL(path.join(REPO, 'src/lib/inbox-window-layout.js')).href), ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
  const tt = (d) => (s, p) => { const x = (d && d[s]) || s; return p ? x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : x; }, ctx = (d) => ({ t: tt(d), wordsOf: (i) => i.text, detailOf: () => '', nameFor: () => 'S', replyState: () => ({ show: false }) });
  const FACTS = { v: 1, who: 'Lane', cmd: 'curl https://api.example.com/x', entries: [{ label: 'Harbour API', ref: REF }], hosts: { known: true, list: [API] } };
  const drawn = (type, team, d = null) => R.renderRow({ item: { ...CARD(type), id: 'ut-1', text: 'asks', ...(type.startsWith('vault') ? { facts: FACTS } : {}), createdAt: Date.now(), ...(team ? { team } : {}) } }, ctx(d)).innerHTML;
  const buttons = (html) => [...html.matchAll(/<button[^>]*data-answer="([\w-]+)"([^>]*)>([\s\S]*?)<\/button>/g)].map(([, a, rest, w]) => `${a}${rest.includes('data-alone="1"') ? ' alone' : ''}: ${w.replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, '').trim()}`), line = (html) => (/<span class="ut-team-line">([^<]*)</.exec(html) || [])[1] || null;
  const table = Object.keys(LASTS).filter((t) => t !== 'secret-request').map((type) => { const no = drawn(type, null), l = drawn(type, HERE), m = drawn(type, THERE), a = LASTS[type], bs = buttons(l), i = bs.findIndex((x) => x.startsWith(`${a}: `)); return { type, none: !buttons(no).some((x) => x.includes(' alone')) && line(no) === null, next: i >= 0 && (bs[i + 1] || '').startsWith(`${a} alone: `) && bs[i + 1].endsWith('nly the lead'), one: buttons(m).some((x) => x.startsWith(`${a} alone: `) && x.endsWith('nly this one')), key: type === 'automation-ask', line: line(l), its: line(m), lead: bs }; });
  ok(table.length === 5 && table.every((r) => r.none && r.next && r.line === 'Once you allow it, the lead can give it to its members and does not ask you again.' && (r.key ? !r.one && r.its === null : r.one && r.its === 'Once you allow it, it can let the others of its team use it too.')), '⑥ each card of a lead has the third button right behind the answer that lasts, and one line under them; a member\'s has its own, but for an automation key, which it can hand to nobody; one of no team has neither', table);
  ok(table.every((r) => !r.lead.some((x) => /this conversation|\(these hosts\)$/i.test(x) && !/^always: Always \(these hosts\)$/.test(x))), '⑥ …and no answer on it speaks of one conversation', table.map((r) => r.lead));
  ok(line(drawn('browser-grant', HERE, ZH)) === '允许以后，组长可以把它分给组员，不会再来问你。' && buttons(drawn('channel-access-request', HERE, ZH)).some((x) => x === 'approve alone: 只给组长'), '⑥ …in Chinese in the words of the owner\'s page', [line(drawn('browser-grant', HERE, ZH)), buttons(drawn('channel-access-request', HERE, ZH))]);
  const pane = (type, team) => L.itemView({ ...CARD(type), text: 'asks' }, { t: tt(null), team: team ? TA.wordsOf({ ...CARD(type), team }) : null }).actions, aloneOf = (l) => l.filter((a, i) => a.endsWith('-alone') && l[i - 1] === a.slice(0, -6)).length;
  const panes = Object.keys(LASTS).filter((t) => t !== 'secret-request').map((type) => [type, aloneOf(pane(type, HERE)), aloneOf(pane(type, null)), pane(type, HERE)]); ok(panes.every(([, a, b]) => a === 1 && b === 0), '⑥ the For-you window has it in the same place', panes);
  // the box of a password is driven in scripts/test-vault-paste.mjs, the single card in scripts/test-one-card.mjs; the Reach dialog's row asks the same words and says the same place
  const reach = text('src/lib/channel-reach-editor.js'), PINS = ["w = teamWordsOf(ask);", "saidWith(ask, 'approve', alone), 'POST')", 'acts.append(no, ...(only ? [only] : []), ok);', 'else { b.disabled = false; reread(); }']; ok(PINS.every((p) => reach.split(p).length === 2), '⑥ the Reach dialog: the third button, the place with each press, and drawn anew after a refusal', PINS.filter((p) => reach.split(p).length !== 2));
  const key0 = Object.keys(TA.LINES)[0]; ok(TA.tFor({ ...CARD('channel-access-request'), team: HERE }, tt(null))(key0) === TA.LINES[key0] && TA.tFor(CARD('channel-access-request'), tt(null))(key0) === key0, '⑥ a line of a team\'s card is said otherwise, and of any other card as it stands');
}

console.log('⑦ the band at the top of the Vault window');
{
  const VI = src('vault-inventory.js'), ask = (team) => ({ ...CARD('automation-ask'), ...(team ? { team } : {}) }), shape = (b) => [b.doors.map((d) => `${d.door}${d.alone ? ' alone' : ''}${d.words ? `: ${d.words.key}` : ''}`), b.line && b.line.key], L = 'Once you allow it, the lead can give it to its members and does not ask you again.';
  const lead7 = shape(VI.bandOf(ask(HERE))), none7 = shape(VI.bandOf(ask(null))), one7 = shape(VI.bandOf(ask(THERE))), saving = VI.bandOf({ ...ask(HERE), action: { ...ask(HERE).action, saving: { at: 1 } } }).doors, other = shape(VI.bandOf({ ...CARD('secret-request'), team: HERE }));
  ok(same(lead7, [['once', 'always: Always', 'always alone: Always, only the lead', 'deny'], L]) && same(none7, [['once', 'always', 'deny'], null]) && same(one7, none7) && !saving.length && same(other, [['paste', 'deny'], null]), '⑦ a lead asks for a key: the band has «Always, only the lead» right behind «Always», and the line that says what the first one opens; anybody else\'s ask, a member\'s too, has what it had', { lead7, none7, one7, other });
  // what the row draws is that list, and the press says which of the two it was
  const W = text('src/lib/vault-window.js'), PINS = ["its = bandOf(it); if (its.line) words.append(vwEl('div', 'vw-band-cause', t(its.line.key, its.line.params)));", 'for (const d of its.doors) doors.append(bandDoor(it, d));', 'const label = words ? t(words.key, words.params) :', 'await inbox.runAction(item, door, alone ? { alone: true } : {}); return; }', "`vw-band-${door}${alone ? '-alone' : ''}"], miss = (s) => PINS.filter((p) => s.split(p).length !== 2);
  ok(same(miss(W), []) && !W.includes('teamWordsOf'), '⑦ the window draws that list, its line and its words, and hands on which of the two was pressed; it has no reading of its own', miss(W)); ok(miss(W.replace(', alone ? { alone: true } : {}', '')).length === 1, 'RED ⑦: a press that does not say so stands here by name');
}
console.log('⑧ what the card says it changes is said of the entry that its press writes');
{
  const RF = 'src/server/vault-run-door.js', BIN = sub('bin'), FILES = 'files.example.com', END = Date.now() + 5 * 864e5; fs.writeFileSync(path.join(BIN, 'curl'), '#!/bin/sh\nprintf ran\n', { mode: 0o555 }); fs.chmodSync(BIN, 0o555);
  const doorOf = (Mod, dir) => Mod.create({ dataDir: sub(dir), vault, userTodos: tray, sources: { secrets: () => src('server/vault-contents.js').secretSource({ vault }) }, instanceKind: () => 'cluster', runRoot: () => sub(`${dir}-root`), home: sub('home'), agentEnv: () => ({ PATH: `${BIN}:/usr/bin:/bin` }), killGraceMs: 400, pipeGraceMs: 300, liveOf: () => true, log() { }, isRootOwned: (p) => p === BIN || String(p).startsWith(`${BIN}/`), useGrants: uses, useFacts: (c) => facts(IDS.find((w) => WHO[w] === c.conversationId)), placeOf: place });
  const who = { conversationId: WHO.lead, sessionKey: key(WHO.lead), name: 'Conversation lead', cwd: sub('home'), scope: WHO.lead }, BODY = { place: `${T}:lead` }, held = () => { lead('lead'); DOORS['vault-grant-ask'].clear(); const r = uses.addMember(ENTRY, post, { hosts: [API], until: END, source: 'card' }); if (!r.ok) throw new Error(`NOT FORMED: the lead's place holds one host: ${r.code}`); }, ends = () => Object.fromEntries((uses.rowsOf(ENTRY)[0] || { to: [] }).to.filter((e) => e.kind === 'post').flatMap(U.scopesOf).map((s) => [s.host, s.until === null ? 'no end' : s.until > END ? 'later' : 'as it was']));
  /** the lead runs a command that reaches a host its place holds, and one more: the first «Always» on that card → its answer, what the place holds then, and what the card had said */
  const runs8 = async (D) => { held(); D.setRunnable({ id: ENTRY, on: true, reauthed: true }); const had = new Set(openOf('vault-run-ask').map((i) => i.id)); let over = false; const p = D.run({ caller: who, args: ['--env', `T=${REF}`, '--', 'curl', `https://${API}/x`, `https://${FILES}/y`], cwd: sub('home') }).then((r) => { over = true; return r; }); let card = null; for (const t0 = Date.now(); !card && !over && Date.now() - t0 < 5000;) { card = openOf('vault-run-ask').find((i) => !had.has(i.id)) || null; if (!card) await new Promise((r) => setTimeout(r, 5)); } if (!card) throw new Error(`NOT FORMED: the run is held on a card: ${J(await p).slice(0, 300)}`);
    const says = !!(card.facts && card.facts.always && (card.facts.always.changes || []).length), a = await D.answer(card.action.askId, { answer: 'always', reauthed: true, by: 'user', person: true, to: toOf(BODY) }); if (!a.ok) await D.answer(card.action.askId, { answer: 'deny' }); await p; return [a.ok ? 'done' : a.code, ends(), says]; };
  /** …and asks for both with no end */
  const asks8 = async (D) => { held(); const q = await D.request({ caller: who, entry: REF, purpose: 'send the plan', standing: true, hosts: [API, FILES] }); if (q.ok && !q.askId) throw new Error(`NOT FORMED: the standing ask files a card: ${J(q).slice(0, 300)}`); if (!q.ok) throw new Error(`NOT FORMED: the standing ask: ${J(q).slice(0, 300)}`); const a = await D.answerRequest(q.askId, { answer: 'standing', reauthed: true, by: 'user', person: true, to: toOf(BODY) }); if (!a.ok) await D.answerRequest(q.askId, { answer: 'deny' }); return [a.ok ? 'done' : a.code, ends()]; };
  const D1 = doorOf(src('server/vault-run-door.js'), 'runs-8'), D2 = doorOf(M.load(RF, anchored(text(RF), 'now, place: TA.wordOf(now) }); };', 'now }); };', 'drawn for the place'), 'drawn-for-the-conversation'), 'runs-9'), run1 = await runs8(D1), ask1 = await asks8(D1), run2 = await runs8(D2), ask2 = await asks8(D2);
  ok(same(run1, ['done', { [API]: 'later', [FILES]: 'later' }, true]) && same(ask1, ['done', { [API]: 'no end', [FILES]: 'no end' }]), '⑧ the lead\'s place holds one host of the run, and of a standing request: the card says that this replaces it, and the first press lands', { run1, ask1 });
  ok(run2[0] === 'ask_redrawn' && ask2[0] === 'ask_redrawn' && run2[2] === false && same(run2[1], { [API]: 'as it was' }), 'RED ⑧ (the card is drawn for the conversation, and the press writes the place): it says nothing of a grant that is replaced, and each first press is refused with «changed since you saw it»', { run2, ask2 });
  for (const D of [D1, D2]) await D.closeAll?.('the suite ends'); fs.chmodSync(BIN, 0o755); DOORS['vault-grant-ask'].clear();
}
console.log('⑨ «only this one» stays where a Save of the vault\'s list says nothing of it');
{
  const UF = 'src/server/vault-use-grants.js', saves = (S) => { DOORS['vault-grant-ask'].clear(); const r = S.addMember(ENTRY, { ...conv('one'), keeps: true }, { hosts: [API], source: 'owner' }); if (!r.ok) throw new Error(`NOT FORMED: a member for itself alone: ${r.code}`); return S.setRow(ENTRY, { to: [{ ...conv('one'), hosts: [API] }, { ...conv('two'), hosts: [API] }], except: [], rev: S.publicFor(ENTRY).rev }, { reauthed: true }); }, alone = (S) => (S.rowsOf(ENTRY)[0] || { to: [] }).to.map((e) => `${e.key === WHO.one ? 'one' : 'two'}${e.keeps ? ' alone' : ''}`).sort();
  const r = saves(uses), now = alone(uses);
  const RU = M.load(UF, anchored(text(UF), '...(alone.has(pk) ? { keeps: true } : {}) }, sc);', '}, sc);', 'the word is carried'), 'the-word-is-lost').create({ grants: () => grants, vault, dataDir: sub('uses-9'), log() { } }), red = saves(RU);
  ok(r.ok && same(now, ['one alone', 'two']), '⑨ the person adds another conversation to an entry that one has for itself alone: it is saved, and the first may still hand it to nobody', { r, now }); ok(red.ok === false && red.code === 'only_unnamed', 'RED ⑨ (nobody carries the word): the Save is refused, whatever was changed', red); DOORS['vault-grant-ask'].clear();
}
console.log('⑩ «Only the lead», pressed on the page');
{
  const AF = 'src/lib/user-todos-actions.js', sent = [], toasts = [], any = () => new Proxy(function () { }, { get: (o, k) => (k === '_inboxModel' ? undefined : k === Symbol.toPrimitive ? () => '' : any()), set: () => true, apply: () => undefined }); globalThis.__pressed = { fetchJson: async (u, o) => { sent.push(JSON.parse(o.body)); return { ok: true, state: 'always', outcome: 'always', grantedFor: 'standing' }; }, showToast: (w) => toasts.push(String(w)) };
  const model = async (name, change = (s) => s) => (await import(pathToFileURL(M.write(AF, change(anchored(anchored(text(AF), "import { fetchJson, showToast } from './utils.js';", 'const { fetchJson, showToast } = globalThis.__pressed;', 'the page asks this suite'), "import { revealLeftMs, revealHeaders, askRevealPassword, forgetReveal, heldPressWords } from './vault-reveal.js';", 'const revealLeftMs = () => 1, revealHeaders = () => ({}), askRevealPassword = async () => true, forgetReveal = () => { }, heldPressWords = () => null;', 'the second password was just said')), name, { esm: true })).href)).inboxModel(any());
  const KINDS = ['automation-ask', 'vault-run-ask', 'vault-grant-ask', 'channel-access-request'], press = async (m, type, extra, team = HERE) => { sent.length = toasts.length = 0; const yes = await m.runAction({ ...CARD(type), team }, LASTS[type], extra); return [yes, sent.map(({ place: p, alone }) => [p, alone === true]), toasts.slice()]; };
  const m1 = await model('presses'), out = {}; for (const k of KINDS) out[k] = [await press(m1, k, {}), await press(m1, k, { alone: true }), await press(m1, k, {}, null)];
  const W = [[true, [[`${T}:lead`, false]], ['Allowed for whoever leads “Harbour works”, who can give it to its members']], [true, [[`${T}:lead`, true]], ['Allowed for whoever leads “Harbour works”, and for nobody else of that team']]]; ok(KINDS.every((k) => same(out[k].slice(0, 2), W) && same(out[k][2][1], [[undefined, false]])), `⑩ ${KINDS.join(' · ')}: each press says the place that its card drew, the third button also «for nobody else», and the page says who has it then; a card of no team says nothing of one`, out);
  const deaf = await model('alone-is-lost', (s) => anchored(s, ', answer, extra.alone)', ', answer)', 'which button it was', { count: 'any' })), red = []; for (const k of KINDS) red.push((await press(deaf, k, { alone: true }))[1][0][1]); ok(red.every((x) => x === false), 'RED ⑩ (which button it was is lost on the way): «Only the lead» gives what «Always» gives, at each of the four', red);
  // the two lists hand it on: the tray by the button's own mark, the window by the name of the act
  const PANEL = text('src/lib/user-todos-panel.js'), INBOX = text('src/lib/inbox-window.js'), counts = [PANEL.split("dataset.alone === '1' }").length - 1, INBOX.split("const alone = act0.endsWith('-alone'), a = alone ? act0.slice(0, -6) : act0;").length - 1, INBOX.split(' alone }').length - 1]; ok(same(counts, [3, 1, 3]), '⑩ both lists of For you hand on which button it was, at each of their answers', counts);
}
console.log('⑪ the hub hands on who gets it');
{
  // the engines above are asked by this suite; what the hub itself does stands here line by line. Each answer of a person's that may last, by its route
  const ROUTES = [['src/routes/automation.js', "engine.answer(String(req.params.askId), { answer: body(req).answer, answeredBy: byOf(req), to: answerTo(req),"], ['src/routes/browser-trace.js', 'k.letAsker(req.params.id, asker.key, answerTo(req))'], ['src/routes/channels.js', "'user', { person: true, pressed: press, to: answerTo(req) })"], ['src/routes/vault.js', 'return run.answer(String(req.params.askId), { to: answerTo(req),'], ['src/routes/vault.js', 'return run.answerRequest(String(req.params.askId), { to: answerTo(req),']],
    WIRES = [['src/server/mounts-plugins-wiring.js', "app.locals.teamPlace = require('./team-facts.js').askerPlaceOver(() => getTasks && getTasks());"], ['src/server/mounts-plugins-wiring.js', "userTodos.setTeams(app.locals.teamPlace);"], ['src/server/mounts-plugins-wiring.js', '  placeOf: (key) => app.locals.teamPlace(key),'], ['server.js', "grants.setTeams(require('./src/server/team-facts.js').placesOver({"], ['src/server/channels-wiring.js', "typeof channels.rawApi.directAccessChanged === 'function'"]];
  const calls = (read) => ['automation', 'browser-trace', 'channels', 'vault'].map((f) => read(`src/routes/${f}.js`).split('answerTo(req)').length - 1), lacks = (read = text) => [...ROUTES, ...WIRES].filter(([f, what]) => read(f).split(what).length !== 2).map(([f, what]) => `${f}: ${what.slice(0, 60)}`);
  ok(same(lacks(), []) && same(calls(text), [1, 1, 1, 3]), '⑪ six answers that last hand on whom the card drew (a key, a browser, a chat, a password, a run, a standing request), and the hub knows who leads what: for the cards, for the vault, for the grants, and for a raw road that ends', { lacks: lacks(), calls: calls(text) });
  const red = ROUTES.map(([f, what]) => lacks((g) => (g === f ? text(g).replace(what, what.replace(/,? ?(?:to: )?answerTo\(req\),?/, '')) : text(g))).length); ok(red.every((n) => n === 1), 'RED ⑪ (one of them says nothing of it): it stands here by name', red);
}

console.log('⑫ given, where the next command goes through');
{
  const KF = 'src/server/browser-keeper.js', AF = 'src/lib/user-todos-actions.js', USE = 'host-1:use', RES = ['browser-profile', PROFILE], by = (Mod, dir) => { const k = keeperOf(Mod, dir, { exits: exit }); k.updateProfile(PROFILE, { exitVia: { host: 'host-1', reach: 'public' } }); return k; };
  const PLACE = { lead: `${T}:lead`, one: `${T}:member` }, press = (k, w) => { try { const r = k.letAsker(PROFILE, bk(w), toOf(PLACE[w] ? { place: PLACE[w] } : {})); return r.already ? 'already' : 'given'; } catch (e) { return e.code || e.message; } }, drives = (k, w) => { try { k.setPin(bk(w), PROFILE, { by: 'agent' }); return IN; } catch (e) { return e.code; } };
  /** each of three asks and is allowed, the lists as `browser` and `machine` say → what the press came to, what the profile's list names then, and whether the one who asked may drive it */
  const scene = (k, browser, machine) => Object.fromEntries(['lead', 'one', 'out'].map((w) => { lead('lead'); lays(...RES, browser); lays('exit', USE, machine); const p = press(k, w); return [w, [p, listed(rowAt(...RES)).length - browser.length, drives(k, w)]]; }));
  const k = by(src('server/browser-keeper.js'), 'browser-lent'), nobody = scene(k, [], []), other = scene(k, [], [conv('two')]), lent = scene(k, [], [post, conv('one'), conv('out')]), stood = scene(k, [post, conv('one'), conv('out')], []), all3 = (x) => ({ lead: x, one: x, out: x }), REFUSED = ['exit_not_allowed', 0, 'not_owner'];
  ok(same(nobody, all3(REFUSED)) && same(other, all3(REFUSED)), '⑫ the computer lends its network to nobody, or to another one alone: the lead, a member and one of no team are each refused by its name, and the profile\'s list stands as it was', { nobody, other });
  ok(same(lent, all3(['given', 1, IN])), '⑫ …and once its list has them the same press gives it, and the agent may drive that browser', lent);
  ok(same(stood, all3(['exit_not_allowed', 0, 'exit_not_allowed'])), '⑫ one that the profile\'s list has already, and the computer leaves out, is not told that it may use it already', stood);
  lead('lead'); lays(...RES, []); lays('exit', USE, [post]); flags.unread = true; const dark = press(k, 'out'); flags.unread = false; ok(dark === 'groups_unreadable' && listed(rowAt(...RES)).length === 0, '⑫ while nobody can read who is in what, nothing is given: by its name, and the ask can be answered again', dark);
  const blind = by(M.load(KF, anchored(text(KF), '{ const no = onListRefuses(p, browserKey);', '{ const no = null;', 'the next command is asked for at the press'), 'gives-it-all-the-same'), 'browser-lent-red'), red = scene(blind, [], []);
  ok(same(red, all3(['given', 1, 'exit_not_allowed'])), 'RED ⑫ (the computer is not asked): the press says it is given, the list has one more, and the next command of each is refused', red);
  lays(...RES, []); lays('exit', USE, []);
  // a Task Group that is left out: an exception of the asker's own goes with the press, one of its group does not, and wins over any name on the list
  const ALL = { kind: 'everyone' }, GROUP = { kind: 'group', id: T }, without = (K, to, except) => { const asks = (w) => { lead('lead'); lays(...RES, to, except); let named = null; try { K.letAsker(PROFILE, bk(w), toOf(PLACE[w] ? { place: PLACE[w] } : {})); } catch (e) { named = e.group || null; } lays(...RES, to, except); const p = press(K, w); return [p, drives(K, w), named]; }; return { one: asks('one'), out: asks('out') }; };
  const LEFT = ['excepted', 'excepted', 'Harbour works'], open12 = without(keeper, [ALL], [GROUP]), kept12 = without(keeper, [conv('one'), conv('out')], [GROUP]), own12 = without(keeper, [ALL], [conv('one'), conv('out')]), told = without(blind, [ALL], [GROUP]);
  ok(same(open12, { one: LEFT, out: ['already', IN, null] }) && same(kept12, { one: LEFT, out: ['already', IN, null] }) && same(own12, { one: ['given', IN, null], out: ['given', IN, null] }), '⑫ all but a Task Group: whoever asks from it is refused by the group\'s name, also where its own name stands on the list; one of no such group has it already; and one that was left out by its own name is let in', { open12, kept12, own12 });
  ok(same(told.one.slice(0, 2), ['already', 'excepted']), 'RED ⑫ (the next command is not asked for): «already» is said to one of that group, and its next command is refused', told);
  { const RB = text('src/routes/browser.js'), i = RB.indexOf('function pinNow('), body = RB.slice(i, RB.indexOf('\n}\n', i)), a = body.indexOf('k.onListRefuses(p.id, f.browserKey, f)'); ok(a > 0 && a < body.indexOf('k.setPin('), '⑫ …and a pick of the person\'s for a conversation is asked the same before it is written'); }
  // the shared profile of before has no list: every conversation may use it, so an ask for it is answered, not refused
  const shared = (K) => { const p = K._reg().profiles.find((x) => x.id === PROFILE); p.legacy = true; try { return press(K, 'out'); } finally { p.legacy = false; } }, strict = keeperOf(M.load(KF, anchored(text(KF), "if (isEph(p)) throw namedError('not_editable', `\"${p.label}\" has no", "if (isEph(p) || p.legacy) throw namedError('not_editable', `\"${p.label}\" has no", 'who has no list'), 'the-shared-one-is-refused'), 'browser-shared-red'), both = [shared(keeper), shared(strict)]; lays(...RES, []);
  ok(same(both, ['already', 'not_editable']) && listed(rowAt(...RES)).length === 0, '⑫ an ask for the shared profile of before is answered «already»; RED (it has no list, so it is refused): the person reads that it could not be changed, and the ask stands for good', both);

  // the page: every asker by the one road, and why nothing was given in the reader's own words
  const sent = [], toasts = []; let answers = null; globalThis.__pressed = { fetchJson: async (u, o) => { if (!o || !o.body) return null; sent.push([o.method, u, JSON.parse(o.body)]); return u.endsWith('/reply') ? { ok: true } : answers; }, showToast: (w, o) => toasts.push([String(w), (o && o.type) || 'said']) };
  const model = async (name, change = (s) => s) => (await import(pathToFileURL(M.write(AF, change(anchored(text(AF), "import { fetchJson, showToast } from './utils.js';", 'const { fetchJson, showToast } = globalThis.__pressed;', 'the page asks this suite')), name, { esm: true })).href)).inboxModel({ ws: { onGlobal() { }, onStateChange() { } }, sidebar: { _allSessions: [{ webuiId: 'w-one', sessionId: WHO.one }], _getSessionStateKey: () => key(WHO.one) } });
  const allow = async (m, team, a) => { sent.length = toasts.length = 0; answers = a; const yes = await m.runAction({ ...CARD('browser-grant'), ...(team ? { team } : {}) }, 'grant', {}); return { yes, sent: sent.map(([how, u, b]) => (u.endsWith('/reply') ? 'answered' : [how, u, b])), toasts: toasts.slice() }; };
  const m = await model('allows'), URL0 = `/api/browser/profiles/${PROFILE}`, NOT = { error: 'this conversation may use the profile and not the network of MacBook', code: 'exit_not_allowed' }, SAID = 'Could not change who can use it — That computer does not lend its network to this conversation.', GONE = '“Team browser” goes out by MacBook, and that computer does not lend its network to this conversation, so nothing was changed.';
  const by12 = await allow(m, null, { ...NOT, computer: 'MacBook' }), grp = await allow(m, THERE, { error: 'x', code: 'excepted', group: 'Harbour works' }); ok([by12, grp].every((x) => x.yes === false && x.sent.length === 1 && x.toasts.length === 1 && x.toasts[0][1] === 'error') && by12.toasts[0][0].startsWith(GONE) && by12.toasts[0][0].endsWith('→ Team browser → Goes out by….') && grp.toasts[0][0].startsWith('This conversation is in the Task Group “Harbour works”, which is on the Except list of “Team browser”.') && grp.toasts[0][0].endsWith('→ Team browser → Who can use it.'), '⑫ refused: the person reads which computer it is, or which Task Group, and where that is changed', { by12, grp });
  const none = await allow(m, null, { already: false }), member = await allow(m, THERE, { already: false }), no1 = await allow(m, null, NOT), no2 = await allow(m, THERE, NOT), unread = await allow(m, null, { error: 'x', code: 'groups_unreadable' }), torn = await allow(m, null, { error: 'x', code: 'store_unread' });
  ok(none.yes === true && same(none.sent, [['PATCH', URL0, { asked: 'w-one' }], 'answered']) && same(member.sent, [['PATCH', URL0, { asked: 'w-one', place: `${T}:member` }], 'answered']), '⑫ the page names the window that asked, and for one of a team the place its card drew; it reads and sends no list of its own', { none, member });
  ok([no1, no2].every((x) => x.yes === false && x.sent.length === 1 && same(x.toasts, [[SAID, 'error']])) && [unread, torn].every((x) => x.yes === false && x.sent.length === 1) && /^Task Groups cannot be read right now/.test(unread.toasts[0][0]) && / — the list could not be read; /.test(torn.toasts[0][0]), '⑫ refused: the person reads why in the page\'s own words, the agent is told nothing, and the ask stands to be answered again', { no1, no2, unread, torn });
  const bare = await model('in-the-hubs-words', (s) => anchored(s, '(wayWords(code, t) || ', '(', 'the page\'s words for that computer')), r1 = await allow(bare, null, NOT); ok(r1.toasts[0][0].endsWith(NOT.error), 'RED ⑫ (the page has no words for it): the person reads the hub\'s English', r1);
  for (const f of ['i18n-zh', 'i18n-ja']) { const d = (await import(pathToFileURL(path.join(REPO, `src/lib/${f}.js`)).href)).default, lacks = SAID.split(' — ').filter((x) => !d[x]); ok(!lacks.length, `⑫ both sentences stand in ${f}`, lacks); }
}

await channels.stop(); tray.stop(); vault.lock?.('the suite ends'); await finish(); report();
