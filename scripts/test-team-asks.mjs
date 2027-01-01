#!/usr/bin/env node
// test-team-asks — WHAT A TEAM ASKS THE PERSON FOR, ONCE (row B-5418, 主开发 r18278 / r18279, lane bl-design; src/server/team-asks.js).
// In this process, the product's own: the Task Group store and the list For you, each on a disk of its own, the row of the card's type, its drawing. Stood in for: the stash of an agent's next turn, the clock.
//   ① a folder is asked for once, whoever asks · ② «Allow» is remembered and told without a turn · ③ «Deny» holds an hour · ④ the settings of a folder are asked for as they stand · ⑤ a question that is over goes by itself
//   ⑥ what cannot be read or written changes nothing, and is said · ⑦ a restart loses no question · ⑧ the card: two answers, sent as they are, in the words of the page
// Run: node scripts/test-team-asks.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tasks-home');
const MF = 'src/server/team-asks.js', TA = at(MF), TR = at('src/team-record.js'), FA = at('src/foryou-actions.js'), { TaskGroupManager } = at('src/task-groups.js'), { UserTodoManager } = at('src/user-todos.js');
const M = mutantCopies('team-asks', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const LEAD = 'claude:c-lead', ONE = 'codex:c-one', FAR = '/srv/other', IS = 'a'.repeat(32);
const LINE = (is = IS, more = {}) => ({ agent: 'claude', how: 'read', folder: FAR, rules: 3, names: ['hooks', 'mcpServers'], files: [`${FAR}/.claude/settings.json`], is, ...more });

let made = 0; const stores = [];
/** ONE HUB with a team of two. `A`, `U`: a changed copy of the asks, of the list For you */
function hub(A = TA, dir = scratchDir(`tasks-${++made}`), U = UserTodoManager) {
  const clock = { t: Date.now() }, tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), told = [], u = new U({ dataDir: dir, onChange: () => { }, now: () => clock.t }); stores.push(u);
  const asks = A.create({ tasks: () => tg, userTodos: () => u, deliver: { stashFor: (conv, e) => { told.push([conv, e]); return { ok: true }; } }, labelOf: (a) => ({ claude: 'Claude Code', codex: 'Codex' })[a] || a, now: () => clock.t });
  const x = { dir, clock, tg, u, told, asks, T: null, led: () => tg.ledOf(x.T), cards: () => u.openItems().filter((i) => i.action && i.action.type === 'team-ask'),
    folder: (by = LEAD, folder = FAR) => asks.ask({ T: x.T, team: 'Harbour works', by: { key: by, name: 'somebody' }, what: 'folder', folder }),
    settings: (line = LINE(), by = LEAD) => asks.ask({ T: x.T, team: 'Harbour works', by: { key: by, name: 'somebody' }, what: 'settings', folder: line.folder, agent: 'claude', line, others: ['codex'] }) };
  const had = tg.teams()[0]; if (had) x.T = had; else { x.T = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, ONE]) tg.bind(x.T, k); tg.setTeamLead(x.T, LEAD); }
  return x;
}

say('① a folder is asked for once');
{
  const x = hub(), r = x.folder(), c = x.cards(), it = c[0] || {};
  ok(r.ok === false && r.code === 'folder_not_allowed' && r.asked === 'now' && r.folder === FAR && c.length === 1 && it.sessionKey === LEAD && it.action.askId === r.askId && it.action.team === x.T && it.action.folder === FAR, 'the opening is refused by its name, and one card stands under the conversation that asked', { r, c });
  ok(/is not the lead's own folder nor below it/.test(r.why) && /told the answer at your next turn/.test(r.why) && it.text === `Wants to open members in ${FAR}` && it.detail.split('\n')[0] === 'Team: Harbour works' && it.i18n.text.params.folder === FAR, 'both are told in words: the agent what stands against it and what happens next, the person which folder and which team', { why: r.why, text: it.text, detail: it.detail });
  const again = x.folder(), other = x.folder(ONE); ok(again.asked === 'open' && other.asked === 'open' && other.askId === r.askId && x.cards().length === 1, 'asked again, also by another of the team: the card that is there', { again, other });
  const next = x.folder(LEAD, '/srv/more'); ok(next.asked === 'now' && next.askId !== r.askId && x.cards().length === 2, 'another folder is another question');
  const y = hub(without(MF, "if (open) return say('open'", "if (false) return say('open'", 'every-ask-is-new')), a = y.folder(), b = y.folder(ONE); ok(a.asked === 'now' && b.asked === 'now', 'RED (the open card is not looked for): whoever asks second is told that the person was asked now', { a: a.asked, b: b.asked });
}

say('② «Allow»');
{
  const x = hub(), r = x.folder(ONE), id = x.cards()[0].id, a = await x.asks.answer(r.askId, 'allow'), it = x.u.get(id);
  ok(a.ok && a.outcome === 'allowed' && !a.notOnDisk && same(JSON.parse(fs.readFileSync(path.join(x.dir, 'task-groups.json'), 'utf8')).tasks[x.T].led.folders, [FAR]) && /not asked about this folder again/.test(a.say.key) && /hears it at its next turn: write to it if it waits/.test(a.say.key) && same(x.led().folders, [FAR]) && it.status === 'done' && it.resolvedBy === 'allowed' && it.resolvedFact.decidedBy === 'person', 'the folder is in the team\'s record and on the disk, and the card says who decided', { a, folders: x.led().folders, by: it.resolvedBy, fact: it.resolvedFact });
  const [conv, e] = x.told[0] || []; ok(x.told.length === 1 && conv === 'c-one' && e.kind === 'notification' && e.fromName === 'VibeSpace teams' && /The person allowed it: members may work in \/srv\/other/.test(e.text) && !e.wake, 'whoever asked hears it at its next turn, and nobody is woken', x.told);
  ok((await x.asks.answer(r.askId, 'deny')).code === 'ask_unknown' && same(x.led().folders, [FAR]) && x.told.length === 1, 'a second answer, from another device, changes nothing');
  ok((await x.asks.answer(r.askId, 'once')).code === 'bad_answer', 'an answer there is not');
}

say('② …of a folder with a long path, and of one whose name is no line');
{
  const { folderFits } = at('src/team-opening.js'), DEEP = '/srv/' + Array.from({ length: 12 }, (_, i) => `a-folder-of-the-work-${i}`).join('/'), EDGE = DEEP.slice(0, 199) + '/sub', UF = 'src/user-todos.js';
  const go = async (folder, U) => { const x = hub(TA, undefined, U), r = x.folder(LEAD, folder), a = await x.asks.answer(r.askId, 'allow'), allowed = x.led().folders; return { ok: a.ok, allowed, fits: folderFits({ cwd: folder, home: '/srv/lead', allowed }), above: folderFits({ cwd: folder.slice(0, folder.lastIndexOf('/')) + '/beside', home: '/srv/lead', allowed }) }; };
  const deep = await go(DEEP), edge = await go(EDGE), cut = await go(EDGE, without(UF, "((ROW_OF[type] || {}).whole || []).includes(k);", 'false;', 'a-path-is-cut').UserTodoManager);
  ok(DEEP.length > 200 && EDGE[199] === '/' && [deep, edge].every((v) => v.ok && v.fits && !v.above) && same(deep.allowed, [DEEP]) && same(edge.allowed, [EDGE]), 'the yes is written over the whole path, however long it is: it fits from then on, and nothing beside it is allowed', { deep, edge });
  ok(cut.ok && cut.above, 'RED (cut like every other word of a card, where the cut falls on a slash): the yes is over the folder above the one that was named', cut);
  const x = hub(), odd = '/srv/a\nb\u202Ec', r = x.folder(LEAD, odd), it = x.cards()[0], a = await x.asks.answer(r.askId, 'allow'), raw = hub(without(MF, 'const folder = clean(path);', 'const folder = path;', 'a-name-as-it-is')); raw.folder(LEAD, odd);
  ok(!/[\n\u202E]/.test(it.text) && !/[\n\u202E]/.test(it.i18n.text.params.folder) && a.ok && same(x.led().folders, [odd]) && /[\n\u202E]/.test(raw.cards()[0].i18n.text.params.folder), 'a folder whose name has a line break, or a mark that turns the text round, is one clean line on the card, and the yes is over the folder itself. RED (as it is): the card shows it so', { text: it.text, folders: x.led().folders });
}

say('③ «Deny»');
{
  const x = hub(), r = x.folder(), a = await x.asks.answer(r.askId, 'deny'), soon = x.folder(); x.clock.t += TA.SAID_NO_MS + 1; const later = x.folder();
  ok(a.ok && a.outcome === 'denied' && !x.led().folders.length && /The person said no: no member works in/.test((x.told[0] || [])[1].text), 'nothing is allowed, and whoever asked is told', { a, told: x.told });
  ok(soon.asked === 'refused' && soon.ok === false && later.asked === 'now' && x.cards().length === 1, 'the same is not asked for again within the hour; after it, it may be', { soon: soon.asked, later: later.asked });
  const y = hub(without(MF, 'if (refused) return say(', 'if (false) return say(', 'a-no-is-forgotten')), q = y.folder(); await y.asks.answer(q.askId, 'deny'); ok(y.folder().asked === 'now' && y.cards().length === 1, 'RED (a «no» does not hold): the card is back at once');
}

say('④ the settings of a folder');
{
  const x = hub(), r = x.settings(), it = x.cards()[0] || {};
  ok(r.code === 'settings_not_allowed' && r.asked === 'now' && it.text === `Wants to open Claude Code in ${FAR}, which has settings of its own`, 'they are asked for by the program and the folder', { r, text: it.text });
  ok(same(it.detail.split('\n'), ['Team: Harbour works', 'Rules there that are never asked about: 3', 'Also set there: hooks, mcpServers', `File: ${FAR}/.claude/settings.json`, 'Another agent of this team can change these files without asking you: Codex. You are asked again if they change.']), 'the card says what stands there, in which file, and who else can change it', it.detail);
  const a = await x.asks.answer(r.askId, 'allow'), led = x.led(); ok(a.ok && /asked again if these settings change/.test(a.say.key) && /write to it if it waits/.test(a.say.key) && !led.folders.length && TR.sawSettings(led, 'claude', FAR, IS) && !TR.sawSettings(led, 'claude', FAR, 'b'.repeat(32)) && !TR.sawSettings(led, 'codex', FAR, IS), 'allowed is what stood there, for that program, and nothing of the folder question', { seen: led.seen });
  const moved = x.settings(LINE('b'.repeat(32))); ok(moved.asked === 'now' && moved.askId !== r.askId, 'other settings there are another question');
  await x.asks.answer(moved.askId, 'allow'); ok(x.led().seen.length === 1 && TR.sawSettings(x.led(), 'claude', FAR, 'b'.repeat(32)), '…and allowed, they take the place of the ones before', x.led().seen);
}

say('⑤ a question that is over');
{
  const run = (A, end) => { const x = hub(A), r = x.folder(), id = x.cards()[0].id; end(x); x.asks.sweep(); const it = x.u.get(id); return { x, r, by: it.status === 'open' ? 'open' : it.resolvedBy }; };
  const ends = { 'the team is put away': (x) => x.tg.update(x.T, { archived: true }), 'the folder was allowed on another road': (x) => x.tg.writeLed(x.T, 'a folder', (led) => TR.withFolder(led, FAR)), 'the team is gone': (x) => x.tg.remove(x.T, { answer: () => { } }) };
  for (const [name, end] of Object.entries(ends)) { const v = run(TA, end); ok(v.by === 'ask-over' && (await v.x.asks.answer(v.r.askId, 'allow')).code === 'ask_unknown', `${name}: its card goes, and an answer to it is none`, v.by); }
  ok(run(TA, () => { }).by === 'open', 'one whose question stands stays');
  const held = run(TA, (x) => { x.tg.isHeldUnread = () => true; }); ok(held.by === 'open', 'while the Task Groups cannot be read nobody can say that it is over, so it stays', held.by);
  const late = hub(), q = late.folder(); late.tg.update(late.T, { archived: true }); const a = await late.asks.answer(q.askId, 'allow'); ok(a.code === 'ask_unknown' && !late.cards().length && !late.tg.ledOf(late.T).folders.length, 'pressed before the list was looked over: nothing is allowed to a team that is put away, and the card goes', a);
  ok(run(without(MF, 'if (!team || raw.archived) return false;', '', 'a-team-that-is-put-away-asks-on'), (x) => x.tg.update(x.T, { archived: true })).by === 'open', 'RED (whether the team is at work is not looked at): the card stays for good');
}

say('⑥ what cannot be read or written');
{
  const x = hub(); x.u.isHeldUnread = () => true; const r = x.folder(); delete x.u.isHeldUnread; ok(r.code === 'folder_not_allowed' && r.asked === 'not' && !r.askId && /ask again in a moment/.test(r.why) && !x.cards().length, 'the list For you is not read yet: refused all the same, and it says that nobody was asked', r);
  const y = hub(), q = y.folder(); y.tg.isHeldUnread = () => true; const held = await y.asks.answer(q.askId, 'allow'); delete y.tg.isHeldUnread; ok(held.code === 'not_ready' && y.cards().length === 1, 'the Task Groups are not read: the answer is not taken, and the card stands', held);
  y.tg.writeLed = () => { throw Object.assign(new Error('x'), { code: 'EIO' }); }; const failed = await y.asks.answer(q.askId, 'allow'); delete y.tg.writeLed; ok(failed.ok === false && failed.code === 'EIO' && y.cards().length === 1 && !y.told.length, 'it could not be written down: the card stands, and nobody is told that it was allowed', failed);
  const w = hub(), k = w.folder(); w.tg.persisted = async () => false; const lost = await w.asks.answer(k.askId, 'allow'); ok(lost.ok && lost.notOnDisk === true && /^Allowed\. You are not asked about this folder again/.test(lost.say.key) && same(w.led().folders, [FAR]), 'it stands and did not reach the disk: the answer says what is so now, and beside it that it is not on the disk yet (the page: a restart before that undoes it)', lost);
  const z = hub(without(MF, "return no((e && e.code) || 'failed', 'it could not be written down: nothing was changed, press again'); }", '}', 'a-write-that-failed')), p = z.folder(); z.tg.writeLed = () => { throw new Error('x'); }; await z.asks.answer(p.askId, 'allow'); ok(!z.cards().length && z.told.length === 1, 'RED (a write that failed is taken for one that stands): the card goes, and the agent hears of a leave there is not');
}

say('⑦ a restart');
{
  const x = hub(), r = x.folder(); x.u.flush(); await x.u.whenWritten(); await x.tg.persisted(); const again = hub(TA, x.dir), a = again.cards().length === 1 ? await again.asks.answer(r.askId, 'allow') : { none: true };
  ok(a.ok && same(again.led().folders, [FAR]), 'the card is the record: after a restart it stands, and its answer is taken', { a, cards: again.cards().length });
}

say('⑧ the card');
{
  const R = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-row.js')).href), JA = text('src/lib/i18n-ja.js'), ZT = text('src/lib/i18n-zh.js');
  const ctx = { t: (k, p) => (p ? k.replace(/\{(\w+)\}/g, (m, n) => (p[n] !== undefined ? String(p[n]) : m)) : k), wordsOf: (i) => i.text, detailOf: (i) => i.detail, nameFor: () => 'The lead', replyState: () => ({ show: false }) }, x = hub(); x.folder();
  const D = globalThis.document, real = D.createElement, nothing = () => { }; let html = '';   // (the world's own elements keep no markup: the row is drawn on one that does)
  D.createElement = () => ({ dataset: {}, className: '', innerHTML: '', style: {}, querySelector: () => null, querySelectorAll: () => [], append: nothing, appendChild: nothing, addEventListener: nothing, setAttribute: nothing, classList: { add: nothing, remove: nothing, toggle: nothing } });
  try { html = R.renderRow({ item: x.cards()[0] }, ctx).innerHTML; } finally { D.createElement = real; }
  ok(same([...html.matchAll(/data-answer="([^"]+)"/g)].map((m) => m[1]), ['allow', 'deny']), 'it has two answers, «Allow» and «Deny», and nothing else closes it', html.slice(0, 600));
  const row = FA.ROW_OF['team-ask'], client = text('src/lib/user-todos-actions.js'); ok(same(row.picks, ['allow', 'deny']) && row.answers === '/api/teams/asks/' && client.includes("if (r && r.ok && r.say && typeof r.say.key === 'string') { showToast(t(r.say.key, r.say.params || {})); return true; }"), 'the page sends the answer as it is, to the door that the row names, and says what the door says');
  // …in the For you WINDOW, whose buttons have names of their own: what each of them sends is one of the row's answers, and an answer that is none is never sent as a no
  const LF = 'src/lib/inbox-window-layout.js', L = await import(pathToFileURL(path.join(REPO, LF)).href), offered = (I, i) => I.itemView(i, { t: ctx.t, words: i.text, detail: '', name: '', origin: { origin: 'agent', label: '' }, notice: false, reply: { show: false }, ago: () => '', expires: () => '', resolvedBy: () => '' }).actions.filter((v) => /^(hub|team|auto|pool|shape|words|job|grant)-/.test(v));
  const src = text('src/lib/inbox-window.js'), LAST = ' : a.slice(4)', upTo = src.indexOf(`${LAST}, `) + LAST.length, from = src.lastIndexOf('model.runAction(it, ', upTo) + 'model.runAction(it, '.length, sends = new Function('a', `return ${src.slice(from, upTo)};`), card = x.cards()[0], own = offered(L, card).map((v) => [v, sends(v)]), made1 = own.every(([v]) => src.includes(`'${v}': `) && src.includes(`a === '${v}'`));
  const none = offered(await import(pathToFileURL(M.write(LF, anchored(text(LF), "hubAsk.type === 'team-ask' ? ['team-allow', 'hub-deny'] :", "hubAsk.type === 'nothing' ? [] :", 'no answers of its own'), 'no-answers-of-its-own', { esm: true })).href), card).map((v) => [v, sends(v)]);
  ok(same(own, [['team-allow', 'allow'], ['hub-deny', 'deny']]) && made1 && none.some(([, w]) => !row.picks.includes(w)), '…and in the window as well: «Allow» sends allow, «Deny» deny, and each of the two is drawn and heard there. RED (it has none of its own): «Allow once» and «Always on this machine», which are no answers to it', { own, none });
  const any = () => new Proxy(function () { }, { get: (o, k) => (k === '_inboxModel' ? undefined : k === Symbol.toPrimitive ? () => '' : any()), set: () => true, apply: () => undefined }), CF2 = 'src/lib/user-todos-actions.js', LINE2 = "import { fetchJson, showToast, sayTodosNotSaved } from './utils.js';", sent = [], toasts = []; globalThis.__asks = { fetchJson: async (u, o) => { sent.push(JSON.parse(o.body).answer); return { ok: true, say: { key: 'x' } }; }, showToast: (w, o = {}) => toasts.push(o.type || 'said') };
  const model = async (name, ...pair) => (await import(pathToFileURL(M.write(CF2, pair.length ? anchored(anchored(text(CF2), LINE2, 'const { fetchJson, showToast, sayTodosNotSaved } = globalThis.__asks;', name), ...pair, name) : anchored(text(CF2), LINE2, 'const { fetchJson, showToast, sayTodosNotSaved } = globalThis.__asks;', name), name, { esm: true })).href)).inboxModel(any()), press = async (m2, answer) => { sent.length = toasts.length = 0; const r = await m2.runAction(card, answer); return [r, [...sent], [...toasts]]; };
  const m1 = await model('the-answers-as-they-are'), m2 = await model('a-word-is-a-no', "if (answer !== 'deny' && !(FORYOU_ROW_OF[rec.action.type].picks || ['once', 'always']).includes(answer)) {", "if (answer !== 'deny' && !(FORYOU_ROW_OF[rec.action.type].picks || ['once', 'always']).includes(answer)) answer = 'deny'; if (false) {");
  const now = [await press(m1, 'allow'), await press(m1, 'deny'), await press(m1, 'once')], was = await press(m2, 'once'); ok(same(now, [[true, ['allow'], ['said']], [true, ['deny'], ['said']], [false, [], ['error']]]) && same(was[1], ['deny']), 'an answer that does not belong to the question is said, and nothing is sent. RED (it is turned into a no): the person\'s yes is a refusal, and the same is not asked again for an hour', { now, was });
  const words = [...text(MF).matchAll(/i18nKey\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'")); ok(words.length === 17 && words.every((k) => ZT.includes(JSON.stringify(k)) && JA.includes(JSON.stringify(k))), 'every line of it is there in the three languages', { n: words.length, none: words.filter((k) => !ZT.includes(JSON.stringify(k)) || !JA.includes(JSON.stringify(k))) });
}
for (const u of stores) u.stop();
report();
