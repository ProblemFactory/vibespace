#!/usr/bin/env node
// WHO MAY START AN INTERACTIVE CONVERSATION, BY THE REAL CREATE (src/ws-create.js with src/server/interactive-start.js; row B-1c52: the third mode, Chat (interactive)).
// The rig is scripts/live-run-world.mjs: the create with the production's own adapters, a stand-in terminal and a stand-in accounts store. Nothing is spawned.
//   ① its switch unset, as everybody has it: refused by name before anything starts, a person's page too; an ordinary terminal starts as ever, and no frame of it and
//     no record knows the word «form»
//   ② its switch on: no page of a person, another program, another machine: refused by name; a person's page starts it behind its own wrapper, and its program's inbox
//     for other conversations stays shut, where an ordinary terminal's is opened · RED: the word that shuts it taken away
//   ③ a run that was ended says its form in the record that is kept of it, by the real writer: a restart behind a restart of the hub comes back in it · RED
//   ④ it leads no team
//   ⑤ New Session's row stands for it: the hub says where one can start, and with its switch off nothing
import { anchored, scratchHome } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { quiet, runWorld } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify, VAR = 'VIBESPACE_CHAT_INTERACTIVE';
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) });   // (the world keeps the hub's journal out of these lines)
process.env.HOME = scratchHome('interactive-start-home'); for (const k of ['CODEX_HOME', 'CLAUDE_CONFIG_DIR', VAR]) delete process.env[k];   // a person's own ~/.claude is never read
const W = runWorld('interactive-start'), M = mutantCopies('interactive-start', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const BR = require('../src/server/boot-restore.js'), RC = require('../src/resume-continuity.js'), PRESS = require('../src/server/team-press.js'), { capsOf } = require('../src/backend-caps.js');

/** one create by the real handler: `on` = the hub's switch, `person` = the page proved one → what was sent, what started, what was written */
async function go(frame, { on = false, person = true, mod } = {}) {
  if (on) process.env[VAR] = '1'; else delete process.env[VAR];
  const active = new Map(), records = [], sent = [], H = W.creator(active, mod, { writeSessionMeta: (n, m) => { records.push(JSON.parse(J(m))); return Promise.resolve(true); } });
  const sp = await quiet(() => H.handle({ readyState: 1, _personPage: person, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', reqId: 'r1', backend: 'claude', cwd: W.CWD, mode: 'terminal', sessionName: 'Made', ...frame })); delete process.env[VAR];
  const [id, session] = [...active.entries()][0] || []; return { sp, sent, records, active, id, session, code: (sent.find((m) => m.type === 'error') || {}).code || null, created: sent.find((m) => m.type === 'created') || null };
}
const nothing = (x) => !x.sp && !x.session && !x.created && !x.records.length, seen = (x) => ({ code: x.code, spawned: !!x.sp, live: !!x.session, sent: x.sent });
/** the settings on the line a program was started with */
const settingsOf = (x) => { const a = (x.sp && x.sp.args) || [], i = a.indexOf('--settings'); return i < 0 ? {} : JSON.parse(a[i + 1]); };

ok(process.platform === 'linux', 'this mode is of Linux alone, and so is this suite');
{ const third = await go({ form: 'interactive' }); ok(third.code === 'interactive-off' && nothing(third), '① the switch unset: a person’s page is refused by name, and nothing is started or written', seen(third));
  const plain = await go({}), door = W.wsDoor(plain.active); if (plain.id) await quiet(() => door.send({ type: 'attach', sessionId: plain.id })); const frames = [...plain.sent, ...door.said.map((t) => JSON.parse(t))], attached = frames.find((f) => f.type === 'attached');
  ok(!!plain.sp && !!plain.created && !!attached && plain.records.length > 0, 'an ordinary terminal starts, is joined by a page and is recorded', { ...seen(plain), types: frames.map((f) => f.type), records: plain.records.length });
  ok([...frames, ...plain.records].every((o) => !('form' in o) && !('formLeft' in o) && !('interactive' in o)) && !('form' in plain.session) && !J(plain.sp.args).includes('interactive-wrapper'), '…and no frame of it, no record and no word of its line knows of a form', [...frames, ...plain.records].filter((o) => 'form' in o)); }

const third = await go({ form: 'interactive' }, { on: true }), plain = await go({}, { on: true });
{ const no = { nobody: await go({ form: 'interactive' }, { on: true, person: false }), codex: await go({ form: 'interactive', backend: 'codex' }, { on: true }), chat: await go({ form: 'interactive', mode: 'chat' }, { on: true }) };
  ok(no.nobody.code === 'interactive-person' && no.codex.code === 'interactive-here' && no.chat.code === 'interactive-here' && Object.values(no).every(nothing), '② the switch on: who is no person’s page, another program, a chat: refused by name, nothing started', Object.fromEntries(Object.entries(no).map(([k, x]) => [k, seen(x)])));
  ok(!!third.session && third.session.form === 'interactive' && third.session.mode === 'terminal' && third.created.form === 'interactive' && third.created.mode === 'terminal' && J(third.sp.args).includes('/interactive-wrapper.js'), 'a person’s page starts it: a terminal by its mode, with a form of its own, behind its own wrapper', { ...seen(third), args: (third.sp || {}).args });
  const open = settingsOf(plain).crossSessionInbound, shut = settingsOf(third), hooks = Object.keys(shut.hooks || {}); ok(open === 'accept' && !('crossSessionInbound' in shut) && hooks.includes('PermissionRequest'), 'its program is not told to take what other conversations send it; an ordinary terminal’s is', { open, shut: Object.keys(shut), hooks });
  const wide = await go({ form: 'interactive' }, { on: true, mod: M.load('src/ws-create.js', anchored(read('src/ws-create.js'), 'acceptPeerMessages: !third && (() =>', 'acceptPeerMessages: (() =>', 'its inbox stays shut'), 'inbox-open') }); ok(settingsOf(wide).crossSessionInbound === 'accept', 'RED: without that word its program starts with its inbox open, and any message begins a turn nobody typed', Object.keys(settingsOf(wide))); }

if (third.session) { Object.assign(third.session, { claudeSessionId: 'ab5eed00-0000-4000-8000-000000000001' }); const meta = JSON.parse(J(BR.keptMetaOfSession(third.session, third.id))), back = RC.keptRunValues(meta, { id: third.id }), was = JSON.parse(J(BR.keptMetaOfSession(plain.session, plain.id)));
  ok(meta.form === 'interactive' && back.run && back.run.form === 'interactive' && !('form' in was), '③ the record kept of the ended run says its form, and a restart reads it there; a terminal’s has none', { kept: meta.form, back });
  const lost = M.load('src/resume-continuity.js', anchored(read('src/resume-continuity.js'), ' ...(v.form ? { form: v.form } : {}), ...(v.beforePlan', ' ...(v.beforePlan', 'the record does not say the form'), 'kept-without-form'), { form, ...rest } = meta; ok(!!form && !('form' in lost.keptRunFacts(third.session)) && !RC.keptRunValues(rest, { id: third.id }).run.form, 'RED: a record without it: the conversation comes back as a plain terminal, and nobody says so', lost.keptRunFacts(third.session)); }

{ const was = { form: 'interactive', name: 'made', interactive: { who: '7', words: [{ act: 'say', texts: ['a person’s words'] }] } }, kept = BR.forkFactsKeptOf(was); ok(J(kept) === J({ form: 'interactive', name: 'made' }) && !!was.interactive, '…and the record of a run found dead at a start of the hub keeps its form, not what the hub knew of its wrapper: a person’s words on their way stand in the draft by then', kept); }

{ const why = async (s, P = PRESS) => (await P.create({ tasks: () => ({ isHeldUnread: () => false, teamsWith: () => [] }), sessions: () => new Map([['w-1', { backend: 'claude', name: 'Made', ...s }]]), keyOf: () => 'claude:c-1', program: () => ({ caps: capsOf('claude'), told: true }) }).leaders()).leaders[0].reason || 'it may';
  const third1 = { mode: 'terminal', form: 'interactive' }, all = [await why(third1), await why({ mode: 'terminal' }), await why({ mode: 'chat' })], red = await why(third1, M.load('src/server/team-press.js', anchored(read('src/server/team-press.js'), "mode !== 'chat' ? 'in_terminal' : ", '', 'a terminal may lead'), 'a-terminal-leads'));
  ok(J(all) === J(['in_terminal', 'in_terminal', 'it may']), '④ it leads no team: only a chat does, and it has the mode of a terminal, where what others tell it waits for its person', all); ok(red === 'it may', 'RED: nobody asks for the mode, and it is offered as a lead', red); }

{ const route = async (on) => { let get = null; require('../src/server/backend-status-route.js').create({ app: { get: (at, f) => { if (at === '/api/backend-status') get = f; } }, machineProbes: null, accounts: null }); if (on) process.env[VAR] = '1'; else delete process.env[VAR]; try { return await new Promise((json) => get({ query: { only: 'interactive' } }, { json })); } finally { delete process.env[VAR]; } }, off = await route(false), on = await route(true), START = require('../src/server/interactive-start.js');
  process.env[VAR] = '1'; const mac = START.offered('claude', 'darwin'), codex = START.offered('codex'); delete process.env[VAR]; ok(J(off) === '{}' && J(on) === J({ claude: { interactive: true } }) && mac === false && codex === false, '⑤ New Session asks the hub where one can start: with the switch off nowhere; on, with Claude Code alone, and on this system alone', { off, on, mac, codex }); }
report();
