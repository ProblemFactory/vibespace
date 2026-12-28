#!/usr/bin/env node
// THE ROAD BETWEEN THE HUB AND AN INTERACTIVE CONVERSATION (src/server/interactive-road.js, src/server/interactive-start.js; row B-1c52: the third
// mode, Chat (interactive)): the real wrapper with the stand-in for Claude Code behind it, joined as the hub joins every terminal. No program of
// a vendor is started.
//   ① from the start to an ask and its answer: what the pages, the list and the record are told, each only where it says something else
//   ② nobody else writes into this terminal: a line and a size of an old road do nothing, and the hub's log names the place and not a letter
//   ③ another hub, from the record alone: it knows what the one before knew, and hears what came meanwhile
//   ④ the end · ⑤ who may start one, and what never comes along
//   RED: a terminal that is not guarded takes the old road's line
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), ROAD = require('../src/server/interactive-road.js'), START = require('../src/server/interactive-start.js'), C = require('../src/interactive-claude.js'), { create } = require('../src/server/interactive-session.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-road'); endScratchAtExit(ROOT);
const said = [], J = JSON.stringify; { const own = console.warn.bind(console); console.warn = (...a) => { said.push(a.map(String).join(' ')); own(...a); }; }
const START_DATA = C.wrapperStart();

/** the hub's side of the bench: each hub that comes joins its own terminal by the road; `rec` = the record, `pages` = every frame to the pages */
function hubs({ guarded = true } = {}) {
  const H = { rec: {}, pages: [], list: 0, writes: 0, session: null, ptys: [] };
  H.make = (o) => {
    const heard = []; H.pty = { write: (t) => o.write(t), resize: () => { H.sized = (H.sized || 0) + 1; }, onData: (cb) => { heard.push(cb); } }; H.ptys.push(H.pty);
    const session = H.session = { form: ROAD.FORM, mode: 'terminal', name: 'made', pty: H.pty, ...(H.rec.interactive ? { _interactiveKept: JSON.parse(J(H.rec.interactive)) } : {}) };
    ROAD.wire({ dir: path.dirname(o.journal), toPages: (s, id, f) => H.pages.push(JSON.parse(J(f))), moved: () => { H.list++; }, patch: (s, id, f) => { H.writes++; Object.assign(H.rec, JSON.parse(J(f))); }, make: (p) => create({ ...p, journal: o.journal, told: (l) => { p.told(l); o.told(l); } }) });
    if (guarded) ROAD.guard(session, 'made', H.pty); else { const w = H.pty.write; ROAD.guard({ ...session }, 'made', H.pty); H.pty.write = w; }
    ROAD.attach(session, 'made', H.pty);
    return Object.assign(Object.create(session.interactive), session.interactive, { feed: (d) => { for (const cb of heard) cb(d); }, joined() { }, hello() { } });
  };
  H.last = () => H.pages.at(-1); return H;
}
async function world(name, scene, drive, how = {}) {
  const root = path.join(ROOT, name), H = hubs(how); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene, knobs: { pace: 0.1 }, terminal: wrapped({ hub: H.make, hold: {}, more: { marks: START_DATA.marks, apart: START_DATA.apart } }) }); a.t = a.terminal; a.H = H;
  try { await drive(a, H); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a;
}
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
