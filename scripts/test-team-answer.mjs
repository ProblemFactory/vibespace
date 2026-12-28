#!/usr/bin/env node
// test-team-answer — ONE OF A TEAM ASKS THE PERSON FOR A RIGHT, AND WHO HAS IT AFTER THE ANSWER (row B-5418; the owner's page on teams, section 6, 主开发 r18278, lane bl-design; src/team-answer.js, src/server/team-facts.js askerPlaceOver + answerTo,
// and the five doors whose answer may last: a chat, an automation key, a website login, a browser profile, a vault entry). Real engines over the one store of the grants (scripts/team-doors-world.mjs) and one real For-you store: whether somebody is
// let in is asked of each door's own verdict, and the pages are drawn by their own code.
//   ① the rule by itself: which answers last, the words of a card, what a press says back, and whom it gives the right to
//   ② at every door: the lead's «Allow» is the lead's place (another who leads has it, a member by a share), «Only the lead» stays there; a member's is its own, and «Only this one» lets nobody share it; one of no team as it always was
//   ③ who leads has changed since the card was drawn, or cannot be read: refused by name, nothing written, and the ask stands to be answered again
//   ④ an exception that leaves the asker out goes with the answer; what was given to one alone is not opened by a later «Allow»; the vault's mark covers it
//   ⑤ For you: a card says of its asker where it stands, and hears of a change there, of nothing else
//   ⑥ the pages: the third button beside the answer that lasts, one line under them, and the lines that said «this conversation»
// Run: node scripts/test-team-answer.mjs
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, src, quiet, flags, finish, sub, GM, cid, key, WHO, IDS, live, real, grants, tasks, store, T, statusKey, groupsOf, lineageOf, post, share, conv, IN, NO, said, PROFILE, bk, keeper, FEED, OPS, asker, caller, facts, is } from './team-doors-world.mjs';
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

await channels.stop(); tray.stop(); vault.lock?.('the suite ends'); await finish(); report();
