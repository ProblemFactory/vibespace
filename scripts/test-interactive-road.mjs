#!/usr/bin/env node
// THE ROAD BETWEEN THE HUB AND AN INTERACTIVE CONVERSATION (src/server/interactive-road.js, src/server/interactive-start.js; row B-1c52: the third
// mode, Chat (interactive)): the real wrapper with the stand-in for Claude Code behind it, joined as the hub joins every terminal. No program of
// a vendor is started.
//   ① from the start to an ask and its answer: what the pages, the list and the record are told, each only where it says something else
//   ② nobody else writes into this terminal: a line and a size of an old road do nothing, and the hub's log names the place and not a letter
//   ③ another hub, from the record alone: it knows what the one before knew, and hears what came meanwhile
//   ④ the end; one by an error of its own keeps its last rows, which name the cause · ⑤ who may start one, and what never comes along
//   RED: a terminal that is not guarded takes the old road's line
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { hubWorld } from './lib/interactive-hub.mjs';
const require = createRequire(import.meta.url), ROAD = require('../src/server/interactive-road.js'), START = require('../src/server/interactive-start.js'), { classifyCliDeath } = require('../src/server/agent-tool-generators.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-road'); endScratchAtExit(ROOT);
const said = [], J = JSON.stringify; { const own = console.warn.bind(console); console.warn = (...a) => { said.push(a.map(String).join(' ')); own(...a); }; }

async function world(name, scene, drive, how = {}) { const a = await hubWorld(path.join(ROOT, name), scene, drive, how); ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a; }
const ASK = { model: ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : null; } };

console.log('① ② ③ ④');
// (one behind the other: the road is wired once for a hub, and each of these is one)
for (const go of [
  () => world('whole', ASK, async (a, H) => {
    await a.ready(); await a.until(() => H.last()?.calls === 'first', 'its first call'); const rest = H.last(); ok(rest.stage === 'runs' && rest.form === 'on' && rest.waits === null && rest.open.length === 0, '① it rests: it runs, in its plain form, and nobody knows yet whether the other calls come', rest);
    await a.ask('go Y'); await a.until(() => H.last().waits && H.last().open.length === 1, 'the ask'); const ask = H.last(), row = ROAD.rowOf(H.session);
    ok(ask.calls === 'alive' && ask.waits.kind === 'permission' && /touch tY\.txt/.test(ask.waits.words) && ask.open[0].tool === 'Bash' && ask.open[0].input.command === 'touch tY.txt && echo ran-Y', '…it asks: the pages are told for what, in its own words, and which ask is open', ask);
    ok(row.waits.words === ask.waits.words && row.calls === 'alive' && !('open' in row) && J(ROAD.openCalls(H.session)) === J(ask.open), '…the list’s row says that it waits and for what, not the input', row);
    ok(J(ROAD.rowOf(H.session, { page: false })) === J({ ...row, waits: { kind: row.waits.kind } }), '…and to a credential (an agent’s, a job’s) that it waits, not the words', ROAD.rowOf(H.session, { page: false }));
    const lines = a.t.told.length; H.session.pty.write('{"type":"set-goal"}\ny\r'); H.session.pty.resize(80, 24); await a.sleep(300); ok(a.t.told.length === lines && !H.sized && !!a.dialog(), '② the line and the size of an old road do nothing', [a.t.told.slice(lines), H.sized]);
    const note = said.filter((l) => /is not passed on/.test(l)); H.session.pty.write('again'); ok(note.length === 1 && /test-interactive-road\.mjs:\d+|interactive-road\.mjs/.test(note[0]) && !/set-goal|again/.test(note[0]) && said.filter((l) => /is not passed on/.test(l)).length === 1, '…said once, with the place it came from and not a letter of it', note);
    const before = J({ ...ROAD.factsOf(H.session), waits: null }), n = H.pages.length; a.t.again(); await a.until(() => H.pages.length > n && ROAD.factsOf(H.session).waits, 'the new hub'); const now = ROAD.factsOf(H.session); ok(H.ptys.length === 2 && J({ ...now, waits: null }) === before && now.waits.words === ask.waits.words, '③ another hub knows from the record what the one before knew', now);
    a.write('1'); await a.pause(100); a.write('\r'); await a.until(() => ROAD.factsOf(H.session).waits === null && ROAD.openCalls(H.session).length === 0, 'the answer'); await a.until(() => a.came('Stop').length, 'the end of the turn'); await a.rest();
    ok(H.writes <= 6 && H.writes < a.t.told.length / 2, `the record is written for what happens once in a run (${H.writes} times), not with every line (${a.t.told.length})`, [H.writes, a.t.told.length]); ok(!J(H.rec).includes('go Y'), '…and holds no word a person sent', H.rec);
    a.t.kill('SIGTERM'); await a.gone(); const w = H.writes; await ROAD.ended(H.session); ok(H.session.interactive.state().over && ROAD.factsOf(H.session).stage === 'ended' && H.last().stage === 'ended' && H.writes === w, '④ its wrapper is ended: over for every page, and nothing is written into its record any more', H.last());
  }),
  () => { const file = path.join(ROOT, 'ends.cjs'); fs.writeFileSync(file, "console.log('No conversation found with session ID: 00000000-0000-4000-8000-000000000009'); process.exitCode = 1;\n"); return world('cause', ASK, async (a, H) => {
    await a.gone(); const l = ROAD.lastOf(H.session); await ROAD.ended(H.session); const why = classifyCliDeath(l.words, 1); ok(l.never === true && why?.reason === 'no_conversation' && H.session.buffer === undefined && J(ROAD.lastOf({})) === J({ words: '', never: false }), 'one that ends with an error of its own keeps its last rows: the cause is found in them, for this terminal has no buffer; they are there as its terminal closes, which is when the hub asks', [l, why]);
  }, { program: file }); },
  () => world('red', ASK, async (a, H) => { await a.ready(); H.session.pty.write('\n{"type":"resize","id":"r1"}\n'); await a.until(() => a.t.told.some((o) => o.type === 'refused'), 'the wrapper'); ok(true, 'RED: a terminal that is not guarded hands an old road’s line to the wrapper'); }, { guarded: false }),
]) await go();

console.log('⑤ who may start one');
{ const may = { on: true, person: true, backend: 'claude', platform: 'linux' }, no = (data, o = {}) => START.refusal({ form: 'interactive', mode: 'terminal', ...data }, { ...may, ...o });
  ok(no({}) === null && no({ resume: true, resumeId: 'made' }) === null, 'a person, on this computer, a new conversation or one that is opened again');
  ok(J([no({}, { on: undefined }), no({}, { on: 'true' }), no({}, { person: false }), no({ startedByKey: 'k' }), no({}, { backend: 'codex' }), no({ mode: 'chat' }), no({ hostId: 'h' }), no({ fork: true }), no({ heldSid: 's' }), no({}, { platform: 'darwin' })]) === J(['off', 'off', 'person', 'person', 'here', 'here', 'here', 'here', 'here', 'here']), 'everything else is refused by its name, the switch first', no({}, { on: undefined }));
  const spec = { args: ['--settings', '{"a":1}'], env: { CLAUDE_CODE_NO_FLICKER: '1' }, wrapper: 'other' }, why = START.shape(spec, { node: '/n' }), env = { CLAUDE_CODE_ENTRYPOINT: 'x', CLAUDE_CODE_DISABLE_TERMINAL_TITLE: '1', KEPT: 'y' }; START.lastEnv(env, spec);
  ok(why === null && /interactive-wrapper\.js$/.test(spec.wrapper) && fs.existsSync(spec.wrapper) && /interactive-call\.mjs/.test(spec.args[1]) && J(Object.keys(env)) === J(['KEPT', 'VIBESPACE_INTERACTIVE_START']) && JSON.parse(env.VIBESPACE_INTERACTIVE_START).words[0] === 7501, 'the start’s line becomes this form’s; what would switch the form or its words off does not come along, whoever put it there', [why, env]);
  ok(START.shape({ args: ['--settings', '/x.json'], env: {} }, { node: 'n' }) === 'file' && Object.keys(START.WORDS).every((k) => START.errorOf(k, 7).i18n.key === START.WORDS[k] && START.errorOf(k, 7).reqId === 7), 'and each refusal has its words'); }
report();
