'use strict';
/**
 * THE PERSON'S DOORS OF A TEAM (row B-5418; src/server/team-press.js does it, docs/kb-api.md «Teams» tells it). Whoever leads a team opens and ends conversations by itself, so who leads and what is
 * allowed is THE PERSON'S, on this instance's own page (src/routes/vault.js personVerdict): a bearer of any kind is refused by name, nothing done.
 *   POST   /api/teams              { title, objective?, parents?, limits?, lead? } → { ok, team, lead } | { ok, team, making }: without `lead` the page starts a new conversation with `leads: <team>`
 *   GET    /api/teams/leaders?team= who runs here and may lead that team, or a new one, and why another may not
 *   GET    /api/teams/:id          who leads, the limits with their `stamp`, the members
 *   POST   /api/teams/:id/limits   { limits, base } → { ok, limits, stamp }; another stamp stands = `list_changed`, none said = `base_needed`
 *   POST   /api/teams/:id/lead     { lead: '<session key>' | null, from } → { ok, lead, was }; another one leads than `from` = `lead_changed`
 *   DELETE /api/teams/:id/folders  { folder, agent? } → { ok, folders, seen }: what a person allowed there is taken back; with `agent`, the settings of that folder for that program
 *   GET    /api/teams/:id/said     ?key=&before=&limit= the talk of the person with each of them, by turns, without what was done (src/server/team-said.js) → { parts: [{ key, turns, works, now, more, unread? }], sends, rest?, away? }: `rest` = whoever is not loaded here, each asked for by its `key`; `away` = whoever is archived, asked for once. New words come by the socket (`talk-said`) to a page that said `team-said-watch`
 *   GET    /api/teams/:id/among    ?before=&limit= what they say to each other, of all their rooms, by time → { records, more }
 *   POST   /api/teams/:id/say      { to: [<session key>], text, pictures? } what the person writes, typed in the chat of each → { ok, id, sent, not: [{ key, code, error }] }
 *   GET    /api/teams/:id/chart    who deals with whom and who manages whom, laid out by the hub for a wide window, or with ?form=tall for a narrow one: where each card stands, the way of each line, the counts of seven days without a word of them (src/server/team-chart.js)
 *   GET    /api/teams/:id/tasks    ?tz= the tasks that are open, how many were taken a day; ?day= / ?q= / ?who= / ?label= (its id: with all that stand below it) the finished ones (src/server/team-tasks.js) → { at, lead, tasks: [{ id, name, by, state, since, waits?, left?, back?, till? }], days: [{ day, n }] }; …/tasks/:task one whole: { task, text, life, result? }
 *   POST   /api/teams/:id/tasks    { text, to: <session key> | null, label: <label id>, whose lead gives it out } → { ok, id }; …/tasks/:task { to } | { label } | { add } | { off } | { take: a line } | { back: a word } | { drop: true } → { ok, … }
 *   POST   /api/teams/:id/labels    { name, for?, up? } → { ok, id }: a label is made · PATCH …/labels/:label { name?, for?, up?, lead?, join?, why? }: one of them is changed, `up` and `lead` null = none · DELETE …/labels/:label: put away (src/server/team-labels.js)
 *   POST   /api/teams/:id/label     { members: [<session key>], to: <label id> | null } | { members, name: one that is made where it is not there } → { ok, id, moved }: who stands under which
 *   GET    /api/teams/:id/uses?member=<session key>   what that one may use, each thing with by whom, what is kept from it, what it shares (src/server/team-gives.js)
 *   POST   /api/teams/:id/uses     { member, act: 'cut' | 'keep' | 'let' | 'shares' | 'shares_nothing', what? } → { ok, …, still, lost, raw? }: `still` = by whom it may use the thing all the same · `lost` = who else has it no more by that · `raw` = one chat is kept from it, and the raw API of the account reaches it
 *   POST   /api/teams/:id/rights   { member, rights: [{ act, over: 'team' | [<session key> | 'own'], pass? }], base } → { ok, rows, stamp, by, fell? }: all that one may do to the others from the lead's place; another stamp stands = `list_changed`
 *   DELETE /api/teams/:id/rights   { member, act, by }: what the member `by` gave it of that right
 *   GET    /api/teams/:id/told?member=<session key>   what that one is told of the team's material by itself (src/server/team-tells.js) → { rows: [{ k, path, at, note, from }], choice: null | { off } | { only: [k] }, stamp }
 *   POST   /api/teams/:id/told     { member, choice, base } → { ok, rows, choice, stamp }; another stamp stands = `list_changed`
 *   GET    /api/teams/:id/answers?member=<session key>   what its lead answered when a member's program asked whether it may (src/server/team-approvals.js) → { answers: [{ id, key, rid, call, by, name, yes, kind: 'step' | 'words', what, text, at }] }, the newest first
 *   POST   /api/teams/:id/open     { label: a label's id | null, text } → { ok, key, name, task }: the person opens one in the team, and `text` is its first task, typed in its chat · POST …/takein { member, label } → { ok, key, name }: one that is there comes into it
 *   GET    /api/teams/:id/book?label=&member=&day=&tz=&acts=&before=   who changed what in the team (src/server/team-changes.js) → { n, days, more? }, the newest first
 *   GET    /api/teams/:id/ended?label=&member=&days=   who was in the team, or under that label, and went (src/server/team-went.js) → { n, ended }, the newest first
 *   GET    /api/teams/:id/spent?by=label|one|task&days=1|7|30&path=   who used what, one layer at a time (src/server/team-used.js) → { share, paid, accounts, rows, turns }
 *   POST   /api/teams/:id/pay      { to: 'team' | a member, most: dollars | 'none', till: ms | 'never', why? } | { to, off: true } | { to: a member, none: true } → { ok, pays }: who may spend on accounts billed by use (src/server/team-pay.js)
 *   GET    /api/teams/places?door=&resource=   who has that thing by a place in a team; DELETE with { door, resource, place }: one of them goes → { ok, lost: the names of those who have it no more by that besides }
 *   POST   /api/teams/asks/:askId  { answer: 'allow' | 'deny' } → { ok, outcome, say }: what the team asked for in For you (src/server/team-asks.js); a question that is over = `ask_unknown`
 *   DELETE /api/teams/:id          a team whose lead never started. One that is made ends by DELETE /api/tasks/:id; its name, its parents and what it is about are that group's own
 * THE LOOKS ARE NO PRESS (as src/routes/browser-peer-links.js, 主开发 r12480 M1): over plain http at a network address a browser says neither of the two headers a press is known by, so the person's own page would be refused its
 * own team, and each page of a thing would say «cannot be told right now» also to whoever has none. A bearer is refused there too, and a page that says it is another site's; what changes something stays with the strict verdict.
 * Every refusal carries its code, and `error` in words.
 */
const { personVerdict } = require('./vault.js');
const { lookVerdict, pressOfReq } = require('./vault.js');   // …and its second form, for the seven looks (the head of this file)

const STATUS = Object.freeze({ bad_args: 400, amount_missing: 400, bad_amount: 400, end_missing: 400, bad_end: 400, title_missing: 400, bad_parents: 400, bad_answer: 400, bad_model: 400, no_team: 404, no_member: 404, not_sent: 409, no_such_thing: 404, no_task: 404, no_label: 404, label_missing: 400, name_missing: 400, name_too_long: 400, task_missing: 400, text_missing: 400, text_too_long: 400, nothing_to_take: 404, what_missing: 400, over_missing: 400, over_itself: 400, no_such_right: 400, unknown_parent: 404, ask_unknown: 404, not_ready: 503, TASK_GROUPS_UNREAD: 503, failed: 500 });

function registerTeamRoutes(app, { teams, asks, holds = () => null, said = () => require('../server/team-said.js').current(), tasks = () => require('../server/team-tasks.js').current(), labels = () => null, values = () => null, acts = () => null, went = () => null, changes = () => null, used = () => null, pay = () => null, accounts = () => null }) {
  const ONLY = 'only the person makes or sets a team, on this instance\'s own page';
  const does = async (act, req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    let r = null; try { r = await act(String((req.params && req.params.id) || ''), body, req); } catch (e) { console.warn(`[team] ${req.method} /api/teams failed (${(e && (e.code || (e.constructor && e.constructor.name))) || 'an error'})`); r = null; }
    if (r && r.ok) return r.send ? r.send(res) : res.json(r);
    const code = (r && r.code) || 'failed';
    res.status(STATUS[code] || 409).json({ ...r, ok: false, code, error: (r && r.why) || 'the server could not do that: nothing is known to be changed' });
  };
  const person = (act) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const v = personVerdict(req); if (!v.ok) return res.status(403).json({ ok: false, code: v.code, error: ONLY });
    return does(act, req, res);
  };
  const look = (act) => async (req, res) => { res.set('Cache-Control', 'no-store'); const v = lookVerdict(req); return v.ok ? does(act, req, res) : res.status(403).json({ ok: false, code: v.code, error: ONLY }); };
  app.post('/api/teams', person((_, b) => teams.make(b)));
  app.get('/api/teams/leaders', look((_, __, req) => teams.leaders(typeof req.query.team === 'string' && req.query.team ? req.query.team : null)));   // (before «:id»)
  app.get('/api/teams/places', look((_, __, req) => teams.places({ door: req.query.door, resource: req.query.resource })));   // (before «:id», too)
  app.delete('/api/teams/places', person((_, b) => teams.cutPlace({ door: b.door, resource: b.resource, place: b.place })));
  app.post('/api/teams/asks/:askId', person((_, b, req) => asks.answer(String(req.params.askId || ''), b.answer)));   // (…and before «:id/…»)
  // …a member that its lead put on hold goes on all the same: the user's own word (src/server/member-holds.js). To put one on hold is the lead's
  app.post('/api/teams/:id/hold', person(async (id, b) => { const which = b.hold || b.member; if (b.on !== false || typeof which !== 'string' || !which) return { ok: false, code: 'bad_args', why: 'say which member goes on: nothing was changed' }; const H = holds(); if (!H) return { ok: false, code: 'not_ready', why: 'the hub is still starting: nothing was changed' };
    const r = await H.lift(id, which, { by: 'person' }); return r.ok ? { ok: true } : r.code === 'not_held' ? { ok: true, already: true } : { ok: false, code: r.code, why: 'it could not be written to the disk, so the hold stands: try again in a moment' }; }));
  app.get('/api/teams/:id', look((id) => teams.state(id)));
  const talks = (does2) => async (...a) => { const s = said(); return s ? does2(s, ...a) : { ok: false, code: 'not_ready', why: 'the message groups are not up yet: ask again in a moment' }; }, q = (req) => ({ before: req.query.before, limit: req.query.limit });
  app.get('/api/teams/:id/said', look(talks((s, team, _, req) => s.page({ team, key: typeof req.query.key === 'string' && req.query.key ? req.query.key : null, ...q(req), by: pressOfReq(req), press: req.query.press === '1' }))));
  app.get('/api/teams/:id/picture', look(talks(async (s, team, _, req) => {
    const line = Number(req.query.line), p = await s.picture({ team, key: String(req.query.key || ''), card: typeof req.query.card === 'string' && req.query.card ? req.query.card : null, line: Number.isSafeInteger(line) && line >= 0 ? line : null, n: Number(req.query.n) || 0, by: pressOfReq(req), press: req.query.press === '1' });
    if (!p || !/^image\/(png|jpeg|gif|webp)$/.test(p.mediaType)) return { ok: false, code: 'no_such_thing', why: 'that picture is not there any more' };
    return { ok: true, send: (res) => { res.set({ 'Content-Type': p.mediaType, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' }); res.end(Buffer.from(p.data, 'base64')); } };
  })));
  app.get('/api/teams/:id/among', look(talks((s, team, _, req) => s.among({ team, ...q(req) }))));
  app.post('/api/teams/:id/say', person(talks((s, team, b, req) => s.write({ team, to: b.to, named: b.named, text: b.text, pictures: b.pictures, by: pressOfReq(req) }))));
  app.get('/api/teams/:id/answers', look((id, _, req) => teams.answers(id, { member: req.query.member })));   // what its lead answered its members' programs
  app.get('/api/teams/:id/chart', look(async (id, _, req) => { const day = text1(req.query.day), r = await teams.chart(id, { form: req.query.form === 'tall' ? 'tall' : 'wide', ...(day ? { day } : {}) }), U = r && r.ok && !day ? used() : null, s = U && U.shares ? U.shares(id) : null; return s ? { ...r, share: s.ones, ...(r.boxes ? { boxes: r.boxes.map((b) => ({ ...b, share: s.labels[b.id] || 0 })) } : {}) } : r; }));   // (each one's share of what the team used in seven days: src/server/team-used.js. The picture does not hang on it)
  // ITS TASKS, and what the person does with one. What is said to a member by that is typed in its chat, as any word of the person's
  const work = (does2) => async (...a) => { const T = tasks(); return T ? does2(T, ...a) : { ok: false, code: 'not_ready', why: 'the tasks of the teams are not up yet: ask again in a moment' }; }, text1 = (v) => (typeof v === 'string' ? v : '');
  const typed = (team, req) => async (key, text) => { const s = said(); return s ? s.write({ team, to: [key], text, by: pressOfReq(req) }) : { ok: false, why: 'the message groups are not up yet' }; };
  app.get('/api/teams/:id/tasks', look(work(async (T, id, _, req) => { const r = await T.list(id, { tz: text1(req.query.tz), day: text1(req.query.day), q: text1(req.query.q), who: text1(req.query.who), label: text1(req.query.label) }), A = r && r.ok && !['day', 'q', 'who', 'label'].some((k) => req.query[k]) ? accounts() : null, l = A ? A.of(id) : null; return l ? { ...r, accounts: l } : r; })));   // (with the open list: how each account of the team stands, as src/server/team-accounts.js knew it last)
  app.get('/api/teams/:id/tasks/:task', look(work((T, id, _, req) => T.one(id, String(req.params.task || '')))));
  app.post('/api/teams/:id/tasks', person(work((T, id, b, req) => T.act(id, 'you', 'new', { text: text1(b.text), to: text1(b.to) || null, lid: text1(b.label) || null, says: typed(id, req) }))));
  app.post('/api/teams/:id/tasks/:task', person(work((T, id, b, req) => {
    const DO = [['to', 'give', { to: text1(b.to) }], ['label', 'give', { lid: text1(b.label) || null }], ['add', 'add', { to: text1(b.add) }], ['off', 'off', { to: text1(b.off) }], ['take', 'accept', { text: text1(b.take) }], ['back', 'back', { text: text1(b.back) }], ['drop', 'drop', {}], ['later', 'later', { till: text1(b.later) }], ['again', 'again', {}]].filter(([k]) => b[k] !== undefined && b[k] !== null);
    return DO.length === 1 ? T.act(id, 'you', DO[0][1], { ids: String(req.params.task || ''), why: text1(b.why), ...DO[0][2], says: typed(id, req) }) : { ok: false, code: 'bad_args', why: 'say one thing to do with the task: to, label, add, off, take, back, later, again or drop' };
  })));
  const tagged = (does2) => async (...a) => { const L = labels(); return L ? does2(L, ...a) : { ok: false, code: 'not_ready', why: 'the hub is still starting: nothing was changed' }; }, withId = (r) => (r && r.ok && r.label ? { ...r, id: r.label.id } : r);
  app.post('/api/teams/:id/labels', person(tagged(async (L, id, b) => withId(await L.act(id, 'you', 'new', { name: text1(b.name), for: text1(b.for), ...(b.up === undefined ? {} : { up: b.up === null ? null : text1(b.up) }), why: text1(b.why) })))));
  app.patch('/api/teams/:id/labels/:label', person(tagged(async (L, id, b, req) => {
    const label = String(req.params.label || ''), DO = [['join', () => ({ verb: 'join', into: text1(b.join) })], ['lead', () => ({ verb: 'lead', lead: b.lead === null ? null : text1(b.lead) })], ['up', () => ({ verb: 'move', up: b.up === null ? null : text1(b.up) })], ['back', () => ({ verb: 'back' })]].filter(([k]) => b[k] !== undefined), words = b.name !== undefined || b.for !== undefined;
    if (DO.length + (words ? 1 : 0) !== 1) return { ok: false, code: 'bad_args', why: 'say one thing to change: its name and what it is for, up, lead, join or back' }; const { verb, ...what } = words ? { verb: 'rename', name: text1(b.name), for: b.for === undefined ? null : text1(b.for) } : DO[0][1](); return withId(await L.act(id, 'you', verb, { label, ...what, why: text1(b.why) }));
  })));
  app.delete('/api/teams/:id/labels/:label', person(tagged(async (L, id, b, req) => withId(await L.act(id, 'you', 'away', { label: String(req.params.label || ''), why: text1(b.why) })))));
  app.post('/api/teams/:id/label', person(tagged(async (L, id, b) => withId(await L.move(id, 'you', { keys: Array.isArray(b.members) ? b.members.filter((k) => typeof k === 'string').slice(0, 200) : [], to: b.name ? text1(b.name) : b.to ? text1(b.to) : null, make: !!b.name, why: text1(b.why) })))));
  // what a layer sets (src/server/team-values.js), or what the person picks for one conversation: `label` its id, neither of the two = the whole team; `v` null = follow what is above it again
  app.post('/api/teams/:id/value', person(async (id, b) => { const V = values(), why = text1(b.why), k = text1(b.k) || '', v = b.v === undefined ? null : b.v; return !V ? { ok: false, code: 'not_ready', why: 'the hub is still starting: nothing was changed' } : b.member ? V.setOne(id, text1(b.member), k, v, why) : V.set(id, 'you', { label: b.label ? text1(b.label) : null, values: { [k]: v }, why }); }));
  // the person's own words for whoever leads there, the last of what it is told as it begins to (src/team-introduction.js)
  app.get('/api/teams/:id/intro', look((id) => teams.intro(id)));
  app.put('/api/teams/:id/intro', person((id, b) => teams.setIntro(id, { own: b.own })));
  // …the person opens one in it, with its first task, or puts one that is there into it; and who was there and went
  const starting = { ok: false, code: 'not_ready', why: 'the hub is still starting: nothing was changed' }, lidIn = (b) => (b.label === undefined || b.label === null || b.label === '' ? null : text1(b.label));
  app.post('/api/teams/:id/open', person(async (id, b, req) => { const A = acts(); return A ? A.openByYou(id, { label: lidIn(b), text: text1(b.text) }, { by: pressOfReq(req) || 'human:local', says: typed(id, req) }) : starting; }));
  app.post('/api/teams/:id/takein', person(async (id, b) => { const A = acts(); return A ? A.takeInByYou(id, { member: text1(b.member), label: lidIn(b), why: text1(b.why) }) : starting; }));
  app.get('/api/teams/:id/ended', look(async (id, _, req) => { const W = went(); return W ? W.ended(id, { label: text1(req.query.label), member: text1(req.query.member), days: req.query.days }) : starting; }));
  app.get('/api/teams/:id/book', look(async (id, _, req) => { const C = changes(), q = req.query; return C ? C.list(id, { label: text1(q.label), member: text1(q.member), day: text1(q.day), tz: text1(q.tz), acts: text1(q.acts), before: text1(q.before) }) : starting; }));   // (who changed what, day by day)
  app.post('/api/teams/:id/pay', person(async (id, b) => { const P = pay(); return P ? P.act(id, { to: text1(b.to) || null, off: b.off === true, none: b.none === true, most: b.most, till: b.till, why: text1(b.why) }) : starting; }));   // (who may spend by use, how much and till when: the person's word alone)
  app.get('/api/teams/:id/spent', look(async (id, _, req) => { const U = used(); return U ? U.used(id, { by: text1(req.query.by), days: req.query.days === undefined ? 7 : req.query.days, path: text1(req.query.path) }) : starting; }));
  app.get('/api/teams/:id/uses', look((id, _, req) => teams.uses(id, { member: req.query.member })));
  app.post('/api/teams/:id/uses', person((id, b) => teams.setUse(id, { member: b.member, act: b.act, ...(b.what === undefined ? {} : { what: b.what }) })));
  app.get('/api/teams/:id/told', look((id, _, req) => teams.told(id, { member: req.query.member })));
  app.post('/api/teams/:id/told', person((id, b) => teams.setTold(id, { member: b.member, choice: b.choice, base: b.base })));
  app.post('/api/teams/:id/rights', person((id, b) => teams.setRights(id, { member: b.member, rights: b.rights, base: b.base })));
  app.delete('/api/teams/:id/rights', person((id, b) => teams.cutRight(id, { member: b.member, act: b.act, by: b.by })));
  app.post('/api/teams/:id/limits', person((id, b) => teams.limits(id, b)));
  app.post('/api/teams/:id/lead', person((id, b) => teams.lead(id, b)));
  app.delete('/api/teams/:id/folders', person((id, b) => teams.takeBack(id, b)));
  app.delete('/api/teams/:id', person((id) => teams.drop(id)));
}
module.exports = { registerTeamRoutes, STATUS };
