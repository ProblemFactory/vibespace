#!/usr/bin/env node
// WHETHER A TURN RUNS HAS THREE ANSWERS (src/server/turn-facts.js): it runs, it does not, nobody says. What would cut a turn, begin a paid one, move, compact or free a conversation takes the third for «it may».
//   ① the judge, PURE: where nobody has said it, and what ends that
//   ② a wait that is due goes on in no conversation whose turn is not known, and goes on as soon as it is; an agent's dispatch compacts none such; a history of one is not let go
//   ③ every place that still reads the bare flag says how it takes «not known» (scripts/fixtures/turn-askers.json)
// FAST, in process. RED CONTROLS: copies with ONE edit.
import { anchored, scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), { ok, report } = checker(), J = JSON.stringify;
const TF = require('../src/server/turn-facts.js'), TS = require('../src/turn-state.js'), ROOT = scratch('turn-askers'), M = mutantCopies('turn-askers', REPO);
const chat = (o) => ({ mode: 'chat', ...o });

console.log('① the judge');
{
  const back = (ring, side) => chat(TS.restoredStreaming(ring, side)), none = back('', null), idle = back('', false), runs = back('', true), word = back('{"type":"system","subtype":"session_state_changed","state":"idle"}\n', null), fresh = chat({ _isStreaming: false });
  const say = (s) => [TF.turnOf(s), TF.turnKnown(s), TF.mayRun(s), TF.inTurn(s)];
  ok(J([none, idle, runs, word, fresh].map(say)) === J([['unknown', false, true, true], ['idle', true, false, false], ['running', true, true, true], ['idle', true, false, false], ['idle', true, false, false]]), 'brought back with no word of its program and no answer in its wrapper\'s file: nobody says; either of the two says it; a chat that nobody has written to is at rest', [none, idle, runs, word, fresh].map(say));
  ok(TF.turnDigest(new Map([['a', none], ['b', idle]])) === 'a:unknown' && TF.turnOf({ mode: 'terminal', _turnUnread: true }) === 'idle' && !TF.turnKnown({ mode: 'terminal' }), 'the list hears of it; a terminal is told of by another road');
  const a = back('', null), b = back('', null), c = back('', null); b._turnTold = true; c._turnStateSeen = true; c._turnState = 'idle'; ok(!TF.told(a, null) && TF.unread(a) && TF.told(a, true) && TF.turnOf(a) === 'running' && !TF.told(a, false) && TF.turnOf(a) === 'running' && !TF.unread(b) && !TF.unread(c), 'the first word ends it, whoever says it: its wrapper\'s file, its wrapper, its program; nothing is turned back by an older one');
  const side = (o) => TS.sideTurn(o); ok(side({ streaming: false, activeTurnId: 't' }) === true && side({ streaming: true, activeTurnId: null }) === false && side(null) === null && /return sideTurn\(meta\) === true;/.test(read('src/codex-session-store.js')) && /sideTurn\(side\) \?\? TF\.mayRun\(S\)/.test(read('src/server/conversation-move.js')), 'the turn that a wrapper names goes before the flag beside it, for a move and for Codex\'s own store too');
}

console.log('② who would act');
{
  const AR = (rel) => (typeof rel === 'string' ? require(path.join(REPO, rel)) : rel), cut = (s) => anchored(s, "const { mayRun, unread } = require('./turn-facts.js');", 'const mayRun = (s) => !!s && s._isStreaming === true, unread = () => false;', 'bare-flag'); require('./lib/auto-resume-landed.cjs').landEveryAutoResumeSave();
  const wait = async (mod) => { const dir = path.join(ROOT, 'ar' + Math.random().toString(36).slice(2)); fs.mkdirSync(dir, { recursive: true }); const s = chat({ _isStreaming: false, _turnUnread: true, backend: 'claude', claudeSessionId: 'c', _autoResume: true, pty: { write() { } }, _stoppedBy: { kind: 'quota', at: Date.now(), resetsAt: Date.now() + 1000 } }), sent = [], ar = mod.create({ dataDir: dir, activeSessions: new Map([['w1', s]]), log() { }, serverSetting: () => true, sendToSession: (id) => { sent.push(id); return true; }, authorizeSpend: () => ({ ok: true }), noteSpend() { }, releaseSpend() { } });
    ar.armIfEnabled('w1', s, Date.now() + 1000, '5h'); const due = Date.now() + 120e3; ar.tick(due); await ar.whenSettled(); const dark = sent.length; TF.told(s, false); ar.tick(due + 31e3); await ar.whenSettled(); ar.stop?.(); return [dark, sent.length]; };
  const g = await wait(AR('src/server/auto-resume.js')), r = await wait(M.load('src/server/auto-resume.js', cut(read('src/server/auto-resume.js')), 'bare-flag')); ok(J(g) === '[0,1]', 'a wait that is due, in a conversation whose turn is not known: nothing is sent; as it is known to be at rest, it goes on', g); ok(r[0] === 1, 'RED CONTROL (by the bare flag): a turn that somebody pays for, into one that may run', r);
  const D = require('../src/dispatch-model.js'), of = (o) => D.targetFacts({ live: true, mode: 'chat', hasPty: true, now: 1, ...o }).targetState; ok(of({ unread: true }) === 'unknown' && of({}) === 'idle', 'a dispatch takes it for no idle one: nothing is compacted');
  const SH = require('../src/shown-clock.js'), s = chat({ _isStreaming: false, _turnUnread: true }); ok(/running: mayRun\(session\)/.test(read('src/shown-clock.js')) && SH && TF.mayRun(s), 'a history of one is not let go');
}

console.log('③ who reads the bare flag');
{
  const T = JSON.parse(read('scripts/fixtures/turn-askers.json')).files, files = execFileSync('git', ['ls-files', 'src/*.js', 'server.js'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f && !f.startsWith('src/lib/') && !/session-schema|session-sides|card-lines/.test(f));
  const count = (text) => text.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).reduce((n, l) => n + (l.replace(/\s\/\/ .*$/, '').match(/_isStreaming\b/g) || []).length, 0), found = (more = {}) => Object.fromEntries(files.map((f) => [f, count(read(f) + (more[f] || ''))]).filter(([, n]) => n));
  const wrong = (F) => [...new Set([...Object.keys(F), ...Object.keys(T)])].filter((f) => (F[f] || 0) !== (T[f] || []).reduce((n, x) => n + x[1], 0)).map((f) => `${f}: ${F[f] || 0} in the code, ${(T[f] || []).reduce((n, x) => n + x[1], 0)} in the table`);
  const now = wrong(found()); ok(!now.length && Object.values(T).flat().every((x) => ['asks', 'either', 'shows', 'writes'].includes(x[0]) && x[2].length > 5), 'each place that asks by the flag alone stands in the table, with how it takes «not known»', now);
  ok(wrong(found({ 'src/server/wait-watch.js': '\nconst x = (s) => s._isStreaming;' })).length === 1, 'RED CONTROL: a new one that says nothing is named');
}
report('test-turn-askers');
process.exit(process.exitCode || 0);
