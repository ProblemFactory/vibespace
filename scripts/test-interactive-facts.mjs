#!/usr/bin/env node
// WHAT IS KNOWN OF AN INTERACTIVE CONVERSATION WITHOUT READING ITS SCREEN (src/interactive-facts.js, with the words of src/interactive-claude.js;
// row B-1c52: the third mode, Chat (interactive)). PURE: no program, no hub, a clock of its own.
//   ① forty-five recorded conversations (scripts/fixtures/interactive-words.txt: what the program said of itself, its calls, its own record): what the
//     facts say it waits for is what its record says, at every screen; which ask is open, and that none stays open
//   ② do our calls reach us: the first one proves nothing, one by http does; the person's own list of addresses; all switched off; nobody knows
//   ③ a page of its own before the start is never called dead, and never by a guess
//   ④ the start line · ⑤ over a restart of the hub · ⑥ our part of a start: whose settings stay, what never comes along
//   ⑦ is a turn open: by the marks round one, over every recording; at each end one, whoever ended it · ⑧ an ask that is held: ours to answer, let go, answered there, one of a helper; the row while a request is tried again
//   RED: the first call taken for a proof; a word of a helper taken for the conversation's; an answered ask that takes its neighbour along
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), FACTS = 'src/interactive-facts.js', F = require(`../${FACTS}`), C = require('../src/interactive-claude.js');
const { ok, report } = checker({ whole: true }), J = JSON.stringify, KEPT = fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'interactive-words.txt'), 'utf8');

/** a line of the fixture → what the wrapper tells of it */
let callNo = 0;
const said = (state, words = '', more = '') => ({ type: 'word', osc: C.WORD, text: `state=${state}:app=claude-code${more}${words ? `:msg=${Buffer.from(words).toString('base64')}` : ''}` });
function toldOf(l) {
  const w = /^word 7501 (.*?)(?::msg=\((.*)\))?$/.exec(l); if (w) return { type: 'word', osc: C.WORD, text: w[1] + (w[2] === undefined ? '' : `:msg=${Buffer.from(w[2]).toString('base64')}`) };
  const c = /^call (\w+) ?(.*)$/.exec(l); if (!c) return null; const { helper, ...body } = c[2] ? JSON.parse(c[2]) : {}; return { type: 'call', id: ++callNo, name: c[1], at: callNo, body: { ...body, ...(helper ? { agent_id: 'a1' } : {}) } };
}
const SCENES = KEPT.split(/^# /m).slice(1).map((s) => { const [name, ...lines] = s.trimEnd().split('\n'); return { name, lines }; });
/** plays one: `at(facts, record, name of the screen)` at every screen. Each line comes 50 ms behind the one before, the form line stands from the first moment */
function play(M, scene, at = () => { }) {
  let t = 0, record = ''; const f = M.fresh(t); M.tell(f, { type: 'mark', name: 'form' }, C, t);
  for (const l of scene.lines) { t += 50; if (l.startsWith('record ')) record = l.slice(7); else if (l.startsWith('screen ')) { t += 3000; at(M.view(f, t), record, l.slice(7)); } else { const o = toldOf(l); if (o) M.tell(f, o, C, t); } }
  return { f, t: t + 60000 };
}

console.log('① the recorded conversations');
{ const wrong = [], kinds = new Set(); let screens = 0, waits = 0;
  for (const s of SCENES) play(F, s, (v, record, name) => {
    screens++; const w = /^waiting · (permission prompt|input needed)$/.exec(record), is = v.waits ? { permission: 'permission prompt', question: 'input needed' }[v.waits.kind] : null; if (w) waits++; if (v.waits) kinds.add(v.waits.kind);
    if (s.name !== 'no-trust' && (w ? w[1] : null) !== is) wrong.push(`${s.name}/${name}: its record says «${record}», the facts ${J(v.waits)}`);
    if (v.waits && !v.waits.words) wrong.push(`${s.name}/${name}: it waits, and nobody says for what`);
  });
  ok(SCENES.length === 45 && screens > 180 && waits > 30 && kinds.size === 2 && !wrong.length, `${SCENES.length} conversations, ${screens} screens: whether it waits, and for a permission or an answer, is what its own record says (${waits} waits)`, wrong.slice(0, 6)); }
{ const left = SCENES.map((s) => [s.name, play(F, s).f.open]).filter(([, open]) => open.length), least = SCENES.filter((s) => s.lines.some((l) => l.startsWith('call PermissionRequest')));
  ok(least.length > 15 && !left.length, `in ${least.length} of them it asked by a call: at the end none is left open`, left.map(([n, o]) => `${n}: ${J(o)}`).slice(0, 5)); }
{ const at = {}; for (const s of SCENES) play(F, s, (v, record, name) => { at[`${s.name}/${name}`] = v; }); const wait = Object.values(at).filter((v) => v.waits && v.calls === 'alive'), odd = Object.entries(at).filter(([, v]) => v.waits && v.calls === 'alive' && v.open.length !== 1);
  ok(wait.length > 15 && odd.every(([k]) => k === 'plan-mode/make'), 'while it waits the one ask that stands is open, with its tool and its input (but for the entry into a plan, which makes no call)', odd.map(([k, v]) => [k, v.open.length, v.waits.words]));
  const s = SCENES.find((x) => x.name === 'helper-keys'), h = play(F, { name: s.name, lines: s.lines.slice(0, s.lines.findIndex((l) => l.startsWith('record waiting')) + 1) }), v = F.view(h.f, h.t); ok(v.waits && v.waits.words === 'approve Bash: touch hA.txt && echo made-A' && v.open.length === 1 && v.open[0].agentId === 'a1' && v.open[0].input.command === 'touch hA.txt && echo made-A', 'a helper asks: its ask is open while the conversation waits, and says whose it is', v); }

console.log('② do our calls reach us');
const now = (f, t) => F.view(f, t), run = (list, t0 = 0) => { let t = t0; const f = F.fresh(t); for (const [ms, o] of list) { t += ms; F.tell(f, o, C, t); } return { f, t }; };
const MARK = { type: 'mark', name: 'form' }, FIRST = { type: 'call', id: 1, name: 'SessionStart', body: { source: 'startup' } }, PROMPT = { type: 'call', id: 2, name: 'UserPromptSubmit', body: {} }, ask = (id, command, more = {}) => ({ type: 'call', id, name: 'PermissionRequest', at: id, body: { tool_name: 'Bash', tool_input: { command }, ...more } });
{ const a = run([[0, MARK], [100, said('idle')], [50, FIRST]]); ok(now(a.f, a.t).calls === 'first' && now(a.f, 3600e3).calls === 'first' && F.due(a.f, a.t) === null, 'the first call, and nobody has typed yet: not known, for as long as that takes', now(a.f, 3600e3));
  F.tell(a.f, PROMPT, C, a.t); ok(now(a.f, a.t).calls === 'alive', 'one that went by http: they are alive', now(a.f, a.t)); }
{ const a = run([[0, MARK], [100, said('idle')]]); ok(now(a.f, a.t + F.CALLS_MS - 1).calls === null && F.due(a.f, a.t) === F.CALLS_MS, 'it runs and none has come: not known, until its time is over', [now(a.f, a.t), F.due(a.f, a.t)]);
  const v = now(a.f, a.t + F.CALLS_MS); ok(v.calls === 'none' && v.why === 'off' && v.stage === 'runs', '…then: none comes', v); F.tell(a.f, PROMPT, C, a.t + 60000); ok(now(a.f, a.t + 60000).calls === 'alive', 'a late one is believed'); }
{ const got = Object.fromEntries(['calls-listed', 'calls-off', 'exit'].map((n) => { const s = SCENES.find((x) => x.name === n), p = play(F, s); return [n, [now(p.f, p.t).calls, now(p.f, p.t).why]]; }));
  ok(J(got) === J({ 'calls-listed': ['none', 'addresses'], 'calls-off': ['none', 'off'], exit: ['alive', undefined] }), 'recorded: the person’s own list of addresses stops them, all are switched off, all come', got); }
{ const a = run([[0, MARK], [100, said('idle')], [50, FIRST], [5000, said('working')]]), v = now(a.f, a.t + F.TURN_MS); ok(now(a.f, a.t + F.CALLS_MS).calls === 'first' && F.due(a.f, a.t) === F.TURN_MS && v.calls === 'none' && v.why === 'not-known', 'the first came, it works for a minute and no other does: none, and nobody knows why. (A command of its own works for long and calls nobody)', v);
  F.tell(a.f, said('blocked', 'approve Bash: a'), C, a.t += 500); const w = now(a.f, a.t + F.CALLS_MS); ok(now(a.f, a.t).calls === 'first' && F.due(a.f, a.t) === F.CALLS_MS && w.calls === 'none' && w.why === 'not-known', '…it asks, and no call comes behind that: ten seconds are enough', w); }
const OWN = SCENES.find((x) => x.name === 'calls-listed').lines.map((l) => (/:msg=\((PermissionRequest hook failed: .*)\)$/.exec(l) || [])[1]).filter(Boolean);   // the program's own sentence, as recorded
{ const a = run([[0, MARK], [100, said('idle')], [50, FIRST], [50, PROMPT]]), was = now(a.f, a.t).calls; F.tell(a.f, said('blocked', OWN[0]), C, a.t += 500); const v = now(a.f, a.t); F.tell(a.f, PROMPT, C, a.t += 500); ok(was === 'alive' && v.calls === 'none' && v.why === 'addresses' && now(a.f, a.t).calls === 'alive' && OWN.length === 2, 'they were alive and the person’s list stops them now: said at once, and over with the next one that comes', [was, v]); }
/** calls that are alive, and it asks for `words`, which only name the setting → what is said of the calls then */
const named = (M) => ['approve Bash: grep -n allowedHttpHookUrls settings.json', 'answer: Add http://127.0.0.1:* to allowedHttpHookUrls? (Yes · No)', 'approve Bash: echo "PermissionRequest hook failed: HTTP hook blocked: allowedHttpHookUrls"'].map((words) => { const f = M.fresh(0); let t = 0; for (const o of [MARK, said('idle'), FIRST, PROMPT, ask(11, 'a'), said('blocked', words)]) M.tell(f, o, C, t += 50); return M.view(f, t).calls; });
ok(named(F).join() === 'alive,alive,alive', 'a command or a question that only names that list says nothing of our calls: what it asks about is never its own word', named(F));
{ const long = 'x'.repeat(5000), a = run([[0, MARK], [50, FIRST], [50, ask(11, 'a')], [50, { type: 'call', id: 12, name: 'PermissionRequest', at: 12, body: { tool_name: 'Edit', tool_input: { file_path: '/made', edits: Array.from({ length: 60 }, () => ({ old_string: long, n: 1 })), deep: { a: { b: { c: { d: { e: 'x' } } } } } } } }]]), [one, two] = now(a.f, a.t).open, kept = F.keep(a.f).open;
  ok(!('cut' in one) && J(one.input) === J({ command: 'a' }) && two.cut === true && two.input.file_path === '/made' && two.input.edits.length === 40 && two.input.edits[0].old_string === `${'x'.repeat(2000)}…` && J(two.input).length < 12000 && J(kept) === J([one, two]), 'an open ask goes to the pages and into the record as a card shows it, and says that it was cut; a short one is whole', [one, J(two).length]); }

console.log('③ a page before the start');
{ const s = SCENES.find((x) => x.name === 'bypass'), seen = []; const p = play(F, s, (v, r, name) => seen.push([name, v.stage])); ok(seen[0][1] === 'page' && seen[1][1] === 'page' && seen[2][1] === 'runs' && !!p, 'recorded: the page of the mode without questions stands before every word and every call; behind it the program runs', seen);
  const t = []; play(F, SCENES.find((x) => x.name === 'no-trust'), (v) => t.push([v.stage, v.waits && v.waits.words, v.calls])); ok(t.length === 2 && t.every((x) => x[0] === 'page' && x[1] === 'trust this folder' && x[2] === null), 'recorded: a folder that is not trusted yet: it says so itself, and nothing is said of our calls', t); }
{ const f = F.fresh(0), early = now(f, 3600e3); F.tell(f, MARK, C, 0); ok(early.stage === 'starting' && now(f, F.PAGE_MS - 1).stage === 'starting' && now(f, F.PAGE_MS).stage === 'page' && F.due(f, 0) === F.PAGE_MS && now(f, 3600e3).calls === null, 'silence alone is no page: the start line stands, and two seconds behind it no word and no call', early); }

{ const KNOWN = { type: 'mark', name: 'page' }, f = F.fresh(0); F.tell(f, MARK, C, 0); F.tell(f, KNOWN, C, 10); const v = now(f, 20), b = now(F.back(JSON.parse(J(F.keep(f))), 0), 5); ok(v.stage === 'page' && v.waits.kind === 'page' && v.waits.words === '' && b.stage === 'page' && !!b.waits, 'a page whose first row is known stands at once, and waits for somebody; a hub that starts again knows it', [v, b]); const slow = F.fresh(0); F.tell(slow, MARK, C, 0); ok(now(slow, F.PAGE_MS).waits === null, '…a silence may be a slow start: it waits for nobody');
  F.tell(f, FIRST, C, 30); const on = now(f, 40), late = F.fresh(0); for (const o of [MARK, FIRST, KNOWN]) F.tell(late, o, C, 50); ok(on.stage === 'runs' && on.waits === null && now(late, 60).stage === 'runs' && now(late, 60).waits === null, 'behind the start it is over, and the same letters in a conversation are a row of it', [on, now(late, 60)]); ok(C.wrapperStart().marks.filter((m) => m.name === C.PAGE).length === 3 && C.wrapperStart().marks.length <= 8, 'its wrapper is told how each of those pages begins'); }

console.log('④ the start line');
{ const a = run([[0, said('idle')]]), v = [now(a.f, F.FORM_MS - 1).form, now(a.f, F.FORM_MS).form]; ok(v[0] === null && v[1] === 'missing' && !F.mayPress(a.f), 'it runs and never said the form: no key of ours', v); F.tell(a.f, MARK, C, 9000); ok(now(a.f, 9000).form === 'on' && F.mayPress(a.f), '…until it says it'); F.tell(a.f, { type: 'exit', code: 0 }, C, 9100); ok(now(a.f, 9200).stage === 'ended' && !F.mayPress(a.f) && F.due(a.f, 9200) === null, '…and none behind its end'); }

console.log('⑤ asks behind each other, and a restart of the hub');
const chain = (M) => { let t = 0; const f = M.fresh(0), go = (o) => M.tell(f, o, C, t += 50); for (const o of [MARK, FIRST, PROMPT, ask(11, 'a'), ask(12, 'b', { agent_id: 'h1' }), said('blocked', 'approve Bash: a')]) go(o); const one = f.open.map((o) => o.id); go(said('working')); const two = f.open.map((o) => o.id); go(said('blocked', 'approve Bash: b')); go(said('working', '', ':id=h9:title=eA==')); const three = [M.view(f, t).waits?.words, f.open.map((o) => o.id)]; go({ type: 'call-end', id: 12 }); go(ask(13, 'c')); go(said('working')); return { f, t, all: [one, two, three, f.open.map((o) => o.id)] }; };
{ const c = chain(F); ok(J(c.all) === J([[11, 12], [12], ['approve Bash: b', [12]], [13]]), 'two asks: the one that is answered goes, the next one stands; a helper’s word changes nothing; one that ended by its own call takes no other along', c.all); }
{ const s = SCENES.find((x) => x.name === 'calls-listed'), cut = { name: s.name, lines: s.lines.slice(0, s.lines.findIndex((l) => l.startsWith('screen make'))) }, p = play(F, cut), b = F.back(JSON.parse(J(F.keep(p.f))), 5), v = now(b, 6), was = now(p.f, p.t);
  ok(v.calls === 'none' && v.why === 'addresses' && v.waits.words === was.waits.words && v.form === 'on' && v.stage === 'runs', 'a hub that starts again knows what the one before it knew', { v, was }); ok(J(now(F.back(null, 0), 0)) === J(now(F.fresh(0), 0)) && J(now(F.back({ open: 'x', said: 7, first: 'yes', ran: 1 }, 0), 0)) === J(now(F.fresh(0), 0)), '…and one that finds nothing, or nonsense, begins with nothing known'); }

console.log('⑥ our part of a start');
{ const own = { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'mine' }] }] }, permissions: { deny: ['Read(x)'] }, editorMode: 'vim' }, line = { args: ['--settings', J(own), '--model', 'made'], env: { CLAUDE_CODE_NO_FLICKER: '1', CLAUDE_CODE_ENTRYPOINT: 'made', OWN: 'x' } }, r = C.startLine(line, { node: '/a b/node', call: "/it's/call.mjs" }), s = JSON.parse(r.args[1]), urls = Object.entries(s.hooks).flatMap(([n, l]) => l.flatMap((g) => g.hooks).filter((h) => h.type === 'http').map((h) => [n, h.url]));
  ok(r.args.filter((x) => x === '--settings').length === 1 && s.hooks.Stop.length === 1 && s.hooks.Stop[0].hooks[0].command === 'mine' && J(s.permissions) === J(own.permissions) && s.editorMode === 'normal', 'the person’s calls and rules stay, ours stand beside them; the editor is the one whose keys we know', s);
  ok(s.hooks.SessionStart[0].hooks[0].type === 'command' && s.hooks.SessionStart[0].hooks[0].command === `'/a b/node' '/it'\\''s/call.mjs' SessionStart` && urls.length === Object.keys(C.CALLS).length - 1 && urls.every(([n, u]) => u === `${C.DOOR}/call/${n}`), 'the first call goes by command, every other by http to the door of this start', urls);
  ok([true, undefined].every((x) => JSON.parse(C.startLine({ args: ['--settings', J({ autoContinueAtUsageLimit: x })], env: {} }, { node: 'n', call: 'c' }).args[1]).autoContinueAtUsageLimit === false), 'its own going on after a limit, a turn nobody typed, is off whatever a setting says');
  ok(!J(r.args).match(/Bearer (?!\$)/) && J(r.start).indexOf('Bearer') < 0 && !('crossSessionInbound' in s), 'no value of a token on the line: only the name it has in the environment; no word that lets another conversation write to it');
  ok(r.env.OWN === 'x' && !('CLAUDE_CODE_NO_FLICKER' in r.env) && !('CLAUDE_CODE_ENTRYPOINT' in r.env) && r.env.CLAUDE_AX_SCREEN_READER === '1', 'another form and another name on its requests never come along', r.env);
  ok(J(Object.entries(r.start.calls).filter(([, c]) => c.hold).map(([n]) => n)) === J(['PermissionRequest']) && r.start.calls.PermissionRequest.hold < C.CALLS.PermissionRequest.s * 1000 && Object.values(r.start.calls).every((c) => c.keep.every((k) => k !== 'prompt')) && r.start.marks[0].begins === C.FORM.begins, 'the ask alone is held, and our end of it comes before the program’s; the words a person sends are kept in no journal of ours', r.start);
  ok(!('Stop' in C.CALLS) && J(Object.keys(s.hooks)) === J(['Stop', ...Object.keys(C.CALLS)]) && s.hooks.Stop.length === 1, 'nothing of ours is called at a turn’s end: it would leave a row behind every reply; the person’s own call stays', s.hooks.Stop);
  ok(C.startLine({ args: ['--settings', '/some/file.json'], env: {} }, { node: 'n', call: 'c' }).refuse === 'file' && !!C.startLine({ args: [], env: {} }, { node: 'n', call: 'c' }).args, 'a settings file of the person’s that governs whole: refused by name; none at all: ours alone'); }
ok(C.readWord('state=made:app=claude-code') === null && C.readWord('') === null && C.readWord('state=idle:app=claude-code:id=b1').id === 'b1', 'a state nobody has seen is not known, never the nearest one');

console.log('⑦ is a turn open');
/** every recording, by the marks alone → { ends: [the recordings whose calls tell another count of ends], odd: [at which screens its record says otherwise], screens } */
function marked(M, V) {
  const dir = path.join(REPO, 'scripts', 'fixtures', 'interactive-screens'), out = { ends: [], odd: [], screens: 0, files: 0 };
  for (const file of fs.readdirSync(dir).filter((x) => x.endsWith('.txt')).sort()) {
    const f = M.fresh(0), name = file.slice(0, -4); let record = '', told = 0, t = 0; out.files++;
    for (const l of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
      t += 50; if (l.startsWith('record ')) record = l.slice(7); else if (/^call (?:Stop|StopFailure|Interrupt)\b/.test(l)) told++; else if (/^word 133 /.test(l)) M.tell(f, { type: 'word', osc: 133, text: l.slice(9) }, V, t);
      else if (l.startsWith('screen ')) { out.screens++; if ((f.turn === true) !== (!!record && !record.startsWith('idle'))) out.odd.push(`${name}: ${record}`); }
    }
    if (f.ends !== told) out.ends.push([name, f.ends, told]);
  }
  return out;
}
{ const m = marked(F, C), kinds = [...new Set(m.odd.map((x) => x.replace(/^[^:]*: /, '')))].sort(), few = m.ends.filter(([, marks, calls]) => marks < calls);
  ok(m.files >= 68 && m.screens >= 285 && !few.length, `${m.files} recordings: no end of a turn that a call told is without its mark; ${m.ends.length} have more (a command of the program’s own, calls that are switched off, a message sent at once)`, few);
  ok(m.odd.length === 17 && J(kinds) === J(['busy', 'waiting · dialog open', 'waiting · permission prompt']) && m.odd.filter((x) => /busy|permission/.test(x)).every((x) => /^(?:helper|three): /.test(x)), `…and at ${m.screens} screens they say what its own record says, but where no turn is open and it says more: a helper works or asks beside it, a page the person opened stands`, m.odd); }
{ const go = (list) => { const f = F.fresh(0); let t = 0; for (const o of list) F.tell(f, o, C, t += 50); return f; }, turn = (x) => ({ type: 'word', osc: 133, text: x });
  ok(F.atRest(go([MARK, said('idle')])) && !F.atRest(go([MARK, said('working')])) && !F.atRest(go([said('done'), turn('A;redraw=0')])) && F.atRest(go([turn('A;redraw=0'), said('working', '1 shell still running'), turn('C'), turn('D')])), 'a turn that is over is over while a command runs on behind it; where no mark ever came, its last word says it');
  const f = go([MARK, FIRST, PROMPT, turn('A;redraw=0'), { type: 'line', name: 'again', text: '401 made refusal · retrying in 40s · attempt 7/10' }]), was = F.view(f, 300).again; F.tell(f, turn('D'), C, 400); ok(was === '401 made refusal · retrying in 40s · attempt 7/10' && F.view(f, 500).again === '' && C.wrapperStart().lines[0].holds.every((x) => was.includes(x)), 'its own row while a request is tried again, with its count, for as long as the turn is open', was); }

console.log('⑧ an ask that is held');
{ const go = (f, t, ...list) => { for (const o of list) F.tell(f, o, C, t += 50); return t; }, held = (id, command, more) => ({ ...ask(id, command, more), until: 9e15 }), end = (id, by) => ({ type: 'call-end', id, by }), begun = () => { const f = F.fresh(0), t = go(f, 0, MARK, FIRST, PROMPT, said('working')); return [f, t]; };
  { const [f, t0] = begun(); let t = go(f, t0, held(11, 'a'), said('blocked', 'approve Bash: a')); const a = F.view(f, t); t = go(f, t, end(11, 'answer')); const b = F.view(f, t), due = F.due(f, t), own = F.view(f, t + F.SENT_MS); go(f, t, said('working')); const c = F.view(f, t + F.SENT_MS + 100);
    ok(a.open[0].held === true && b.open.length === 0 && b.sent === true && b.waits === null && due === F.SENT_MS, 'answered by us: nobody is asked while the answer is on its way', [a.open, b.waits, due]); ok(own.sent === false && own.waits.own === true && own.waits.words === 'approve Bash: a' && c.waits === null && c.sent === false, '…and where the program still waits behind that, it wants its own dialog answered: said, never «allowed»', [own.waits, c.waits]); }
  const twins = (M) => { const f = M.fresh(0); let t = 0; const on = (...list) => { for (const o of list) M.tell(f, o, C, t += 50); return M.view(f, t); }, later = () => M.view(f, t + M.SENT_MS + 1); on(MARK, FIRST, PROMPT, said('working'), held(11, 'a'), said('blocked', 'approve Bash: a'), end(11, 'answer')); const v = on(held(12, 'a')), w = later(), x = (on(end(12, 'answer')), later()); return [v.waits && !v.waits.own, w.waits && !w.waits.own, w.open.length, x.waits.own === true]; }; const slow = (M, how) => { const f = M.fresh(0); let t = 0; const on = (...list) => { for (const o of list) M.tell(f, o, C, t += 50); return M.view(f, t); }; on(MARK, FIRST, PROMPT, said('working'), held(11, 'a'), said('blocked', 'approve Bash: a'), end(11, 'answer'), held(12, 'a')); t += M.SENT_MS + 500; return how === 'card' ? on(end(12, 'answer')).waits : [on(said('working')).open.length, M.loose(f)]; };
    ok(slow(F, 'card') === null && J(slow(F, 'there')) === J([0, [12]]), '…the second one answered by its card two seconds later: nobody is asked, and nothing is said of its own screen; answered there: its card goes, and our call is let go', [slow(F, 'card'), slow(F, 'there')]);
    ok(J(twins(F)) === J([true, true, 1, true]), 'two asks behind each other for the very same: the program’s word says nothing new, and the card of the second one stands: it is what is waited for, and nothing is said of its own screen until that one is answered too', twins(F));
  { const N = mutantCopies('interactive-facts-twins', REPO).load(FACTS, anchored(fs.readFileSync(path.join(REPO, FACTS), 'utf8'), 'const card = f.open.some((o) => o.held === true && !o.agentId);', 'const card = false;', 'the card beside it'), 'the card beside it'); ok(twins(N)[1] === false, 'RED: «on its own screen» over a card with its buttons', twins(N)); }
  { const [f, t0] = begun(); const t = go(f, t0, held(11, 'a'), said('blocked', 'approve Bash: a'), said('working')); ok(J(F.loose(f)) === '[11]' && F.view(f, t).open.length === 0, 'answered in the terminal: our call stands open there, and is named as one to let go', f.held); go(f, t, end(11, 'let-go')); ok(F.loose(f).length === 0 && f.open.length === 0, '…once'); }
  { const [f, t0] = begun(); const t = go(f, t0, held(11, 'a'), said('blocked', 'approve Bash: a'), end(11, 'time')); const v = F.view(f, t); ok(v.open.length === 1 && !('held' in v.open[0]) && v.waits.words === 'approve Bash: a' && F.loose(f).length === 0, 'its time is over, or it was let go: it is open still, on the program’s own screen alone', v.open); }
  { const [f, t0] = begun(); let t = go(f, t0, held(12, 'b', { agent_id: 'h1', agent_type: 'general-purpose' }), said('done')); const v = F.view(f, t); t = go(f, t, held(13, 'c'), said('blocked', 'approve Bash: c')); const both = [F.view(f, t).waits.words, f.stood]; t = go(f, t, said('working')); const w = F.view(f, t), back = F.view(F.back(JSON.parse(J(F.keep(f))), 0), 1); t = go(f, t, end(12, 'let-go'), said('blocked', 'approve Bash: b')); const l = [F.view(f, t).waits.words, f.stood]; go(f, t, said('working'));
    ok(v.waits.kind === 'helper' && v.waits.words === '' && v.open[0].agent === 'general-purpose' && J(both) === J(['approve Bash: c', 13]) && w.waits.kind === 'helper' && J(w.open.map((o) => o.id)) === '[12]' && back.waits.kind === 'helper' && J(l) === J(['approve Bash: b', 12]) && f.open.length === 0, 'one of a helper stands on no screen while it is held: somebody is asked all the same, over a restart too; the ask of the conversation beside it is another one; let go, it stands there', [v.waits, both, w.open, l, f.open]); }
  { const [f, t0] = begun(); go(f, t0, held(11, 'a'), { type: 'now', held: [] }); ok(!('held' in f.open[0]) && f.held.length === 0, 'a hub that starts again asks the wrapper what is held: one that is not any more is no button'); }
}

console.log('RED');
{ const M = mutantCopies('interactive-facts', REPO), src = fs.readFileSync(path.join(REPO, FACTS), 'utf8'), made = (from, to, why) => M.load(FACTS, anchored(src, from, to, why), why);
  const wide = named(made('if (V.LISTED(w.words)) {', "if (w.words.includes('allowedHttpHookUrls')) {", 'whoever names the list')); ok(wide.join() === 'none,none,none', 'RED: the word taken from what it asks about: the window would say that nothing is heard, and ask for a wider list', wide);
  const eager = made("if (o.name === V.FIRST) { f.first = true;", "if (o.name === V.FIRST) { f.first = f.http = true;", 'the first call is a proof'), after = (M) => { const f = M.fresh(0); let t = 0; for (const o of [{ type: 'mark', name: 'form' }, { type: 'call', id: 1, name: C.FIRST, body: { source: 'startup' } }, said('working')]) M.tell(f, o, C, t += 50); return M.view(f, t + F.TURN_MS).calls; }; ok(after(F) === 'none' && after(eager) === 'alive', 'RED: the first call taken for a proof, and a conversation without a single card reads as healthy', [after(F), after(eager)]);
  const deaf = made('if (!w || w.id) return;', 'if (!w) return;', 'a helper speaks for the conversation'), d = chain(deaf); ok(J(d.all[2]) !== J(chain(F).all[2]), 'RED: a helper’s word taken for the conversation’s: it no longer waits', d.all[2]);
  const greedy = made('drop(f, (o) => o.id === stood); f.stood = null; }   // what stood is answered', 'f.open.shift(); f.stood = null; }   // what stood is answered', 'the oldest one goes'), g = chain(greedy); ok(J(g.all[3]) !== J([13]) || !g.all[3].length, 'RED: whatever is the oldest goes: an ask that stands is lost', g.all);
  const silent = marked(F, { ...C, turnOf: (x) => (x.startsWith('A') ? 'begins' : '') }); ok(silent.odd.length > 100, 'RED: without the mark of the end every turn stays open', silent.odd.length);
  const lasting = made("f.open.find((x) => !unseen(x))", 'f.open[0]', 'a helper stands on the screen'), h = lasting.fresh(0); let t = 0; for (const o of [{ ...ask(12, 'b', { agent_id: 'h1' }), until: 9e15 }, { ...ask(13, 'c'), until: 9e15 }, said('blocked', 'approve Bash: c'), said('working')]) lasting.tell(h, o, C, t += 50); ok(J(h.open.map((o) => o.id)) === '[13]', 'RED: the oldest ask taken for the one that stands: a helper’s goes with the answer to another', h.open); }
report();
