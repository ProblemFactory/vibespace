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
/** ONE HUB with a team of two. `A`: a changed copy of the asks */
function hub(A = TA, dir = scratchDir(`tasks-${++made}`)) {
  const clock = { t: Date.now() }, tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), told = [], u = new UserTodoManager({ dataDir: dir, onChange: () => { }, now: () => clock.t }); stores.push(u);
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
  ok(a.ok && a.outcome === 'allowed' && !a.notOnDisk && same(JSON.parse(fs.readFileSync(path.join(x.dir, 'task-groups.json'), 'utf8')).tasks[x.T].led.folders, [FAR]) && /not asked about this folder again/.test(a.say.key) && same(x.led().folders, [FAR]) && it.status === 'done' && it.resolvedBy === 'allowed' && it.resolvedFact.decidedBy === 'person', 'the folder is in the team\'s record and on the disk, and the card says who decided', { a, folders: x.led().folders, by: it.resolvedBy, fact: it.resolvedFact });
  const [conv, e] = x.told[0] || []; ok(x.told.length === 1 && conv === 'c-one' && e.kind === 'notification' && e.fromName === 'VibeSpace teams' && /The person allowed it: members may work in \/srv\/other/.test(e.text) && !e.wake, 'whoever asked hears it at its next turn, and nobody is woken', x.told);
  ok((await x.asks.answer(r.askId, 'deny')).code === 'ask_unknown' && same(x.led().folders, [FAR]) && x.told.length === 1, 'a second answer, from another device, changes nothing');
  ok((await x.asks.answer(r.askId, 'once')).code === 'bad_answer', 'an answer there is not');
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
  const a = await x.asks.answer(r.askId, 'allow'), led = x.led(); ok(a.ok && /asked again if these settings change/.test(a.say.key) && !led.folders.length && TR.sawSettings(led, 'claude', FAR, IS) && !TR.sawSettings(led, 'claude', FAR, 'b'.repeat(32)) && !TR.sawSettings(led, 'codex', FAR, IS), 'allowed is what stood there, for that program, and nothing of the folder question', { seen: led.seen });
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
  const w = hub(), k = w.folder(); w.tg.persisted = async () => false; const lost = await w.asks.answer(k.askId, 'allow'); ok(lost.ok && lost.notOnDisk === true && /could not be saved, so you will be asked again/.test(lost.say.key) && same(w.led().folders, [FAR]), 'it stands and did not reach the disk: the page says that it may be asked again', lost);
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
  const row = FA.ROW_OF['team-ask'], client = text('src/lib/user-todos-actions.js'); ok(same(row.picks, ['allow', 'deny']) && row.answers === '/api/teams/asks/' && client.includes("answer: (FORYOU_ROW_OF[rec.action.type].picks || ['once', 'always']).includes(answer) ? answer : 'deny'") && client.includes("if (r && r.ok && r.say && typeof r.say.key === 'string') { showToast(t(r.say.key, r.say.params || {})); return true; }"), 'the page sends the answer as it is, to the door that the row names, and says what the door says');
  const words = [...text(MF).matchAll(/i18nKey\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'")); ok(words.length === 12 && words.every((k) => ZT.includes(JSON.stringify(k)) && JA.includes(JSON.stringify(k))), 'every line of it is there in the three languages', { n: words.length, none: words.filter((k) => !ZT.includes(JSON.stringify(k)) || !JA.includes(JSON.stringify(k))) });
}
for (const u of stores) u.stop();
report();
