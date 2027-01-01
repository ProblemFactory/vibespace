#!/usr/bin/env node
// test-conv-now — WHAT A CONVERSATION DOES NOW: ONE WORD, READ FROM THE CONVERSATION ITSELF, THE SAME IN EVERY PLACE (the owner's words of 2026-12-31; src/conv-now.js, src/server/conv-now.js, src/lib/conv-now.js).
// In this process, the product's own: the verdict, the readers of the chats' records, the hub's teller, the page's store. Stood in for: the pages' sockets, the clock of a telling, what holds one back.
//   ① the verdict: what the list knows, what the hub read, and which goes before which · ② what an agent says of itself is a remark, and when it goes
//   ③ the hub reads the end of a chat, tells all at once and then only what is another · ④ the page: the words, how long, one question to the hub for all its places · each rule with a red copy
// Run: node scripts/test-conv-now.mjs
import { scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
scratchHome('conv-now');
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), at = (f) => pathToFileURL(path.join(REPO, f)).href;
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), say = (t) => console.log(t);
const PF = 'src/conv-now.js', HF = 'src/server/conv-now.js', NOW = require('../' + PF), HUB = require('../' + HF), N = require('../src/normalizers.js');
const M = mutantCopies('conv-now', REPO), cut = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);

say('① the verdict');
{
  const V = [
    [{ status: 'live', turn: 'running', hub: { does: 'runs', at: 5 } }, 'runs 5', 'its turn runs, and the hub read which step it is'],
    [{ status: 'live', turn: 'running' }, 'on -', 'its turn runs, and nobody has said which step'],
    [{ status: 'live', turn: 'running', hub: { does: 'rests', at: 3 } }, 'on -', 'a turn that has just begun: the hub\'s older word gives way'],
    [{ status: 'live', turn: 'idle', hub: { does: 'runs', at: 5 } }, 'rests -', 'a turn that has just ended, likewise'],
    [{ status: 'live', turn: 'idle', hub: { does: 'rests', at: 7 } }, 'rests 7', 'at rest since then'],
    [{ status: 'live', turn: 'idle', hub: { does: 'rests', at: 7 }, hold: { at: 6, until: 99 } }, 'queue 6 till 99', 'its team holds it, till then'], [{ status: 'live', turn: 'idle', hold: { at: 6, until: null } }, 'queue 6', '…or until somebody lifts it'],
    [{ status: 'live', turn: 'running', hub: { does: 'runs', at: 5 }, hold: { at: 6, until: 99 } }, 'runs 5', 'a hold begins with the end of its turn'], [{ status: 'stopped', endedAt: 6, hold: { at: 6, until: 99 } }, 'stopped 6', 'one that does not run is stopped, whoever holds it'],
    [{ status: 'live', turn: 'idle', limit: { kind: 'quota', at: 4, resetsAt: 88, waiting: 'timed' } }, 'queue 4 till 88 at the latest', 'a limit stopped it, and it goes on by itself, then or before'], [{ status: 'live', turn: 'idle', hub: { does: 'rests', at: 7 }, limit: { kind: 'quota', at: 4, resetsAt: 88, waiting: false } }, 'rests 7', '…one that will not go on by itself is at rest'],
    [{ status: 'live', turn: 'idle', limit: { kind: 'quota', at: 4, resetsAt: null, waiting: 'early' } }, 'queue 4', '…and where no hour is known none is said'], [{ status: 'live', terminal: true, says: { is: 'idle', at: 3 }, hold: { at: 6, until: 99 } }, 'queue 6 till 99', 'a terminal that says it rests is held as well'],
    [{ status: 'live', turn: 'idle', hub: { does: 'helpers', at: 7 } }, 'helpers 7', 'its turn is over, and its helpers work on'],
    [{ status: 'live', turn: 'waiting', hub: { does: 'you', at: 4 } }, 'you 4', 'a step waits to be allowed'],
    [{ status: 'live', turn: 'idle', hub: { does: 'rests', at: 5 }, asks: 1, askedAt: 2 }, 'you 2', 'its turn is over and a question of its stands open: it waits for the person'], [{ status: 'live', turn: 'running', hub: { does: 'runs', at: 5 }, asks: 1, askedAt: 2 }, 'runs 5 asks', 'it asked and works on: what it does, and that it asked'], [{ status: 'live', turn: 'waiting', hub: { does: 'you', at: 4 }, asks: 1, askedAt: 2 }, 'you 2', '…and where a step stands still too, it waits'],
    [{ status: 'stopped', endedAt: 6 }, 'stopped 6', 'it does not run'], [{ status: 'stopped', asks: 2, askedAt: 1 }, 'you 1', 'one that does not run and left a question waits for the person all the same'],
    [{ status: 'live', terminal: true }, 'terminal -', 'a terminal of a program that says nothing'], [{ status: 'live', terminal: true, says: { is: 'idle' } }, 'rests -', 'one whose program says that it rests'],
    [{ status: 'live', terminal: true, says: { is: 'waiting', kind: 'permission' } }, 'you -', 'one that asks for a permission'], [{ status: 'live', terminal: true, says: { is: 'waiting' } }, 'terminal -', 'one that waits for nobody knows what'], [{ status: 'live', terminal: true, says: { is: 'waiting', kind: 'dialog' } }, 'terminal -', 'a menu that the person opened there waits for nobody'],
    [{ status: 'external' }, 'terminal -', 'one that runs outside VibeSpace'], [{ status: 'live', away: true, turn: 'running' }, 'away -', 'its machine is not reached'],
  ], shown = (n) => `${n.does} ${n.at ?? '-'}${n.until ? ` till ${n.until}` : ''}${n.latest ? ' at the latest' : ''}${n.asks ? ' asks' : ''}`, all = (D) => V.map(([f]) => shown(D.doesOf(f)));
  for (const [i, [, want, name]] of V.entries()) ok(all(NOW)[i] === want, name, all(NOW)[i]);
  const red = cut(PF, "if (asks > 0 && !runs) return { does: 'you', at: askedAt };", '', 'no question counts'); ok(!same(all(red), V.map((v) => v[1])), 'RED: without the look at its questions one that asks is told as at work');
  ok(NOW.STATES.length === new Set(NOW.STATES).size && ['writes', 'thinks', 'runs', 'works', 'helpers', 'on'].every(NOW.busy) && !['you', 'queue', 'rests', 'stopped', 'terminal', 'away'].some(NOW.busy), 'which of the states are work'); ok([{ does: 'you' }, { does: 'runs', asks: true }].every(NOW.waits) && ![{ does: 'runs' }, { does: 'rests' }, null].some(NOW.waits), 'who is named as waiting for the person: also one that works on with its question open');
}

say('② what an agent says of itself');
{
  const r = (status, does, o) => NOW.remarkOf(status, { does }, o), word = (state, more) => ({ state, at: 100, ...more });
  ok(r(word('working'), 'rests') === null, '«working» is no remark: whether it works is seen'); ok(same(r(word('working', { reason: 'the wide list' }), 'rests'), { sign: null, words: 'the wide list', at: 100 }), 'the reason it gives stands as a remark all the same');
  ok(['blocked', 'needs-input', 'review', 'done'].map((s) => r(word(s), 'rests').sign).join() === 'stuck,asks,look,done', 'what only the agent can know has a sign of its own'); ok(r(word('done'), 'runs') === null && r(word('blocked'), 'runs').sign === 'stuck', '«done» goes as soon as it works again');
  ok(r(word('blocked'), 'rests', { turnEnded: 200 }) === null && r(word('blocked'), 'rests', { turnEnded: 50 }).sign === 'stuck', 'any of them goes once a later turn ended without it'); ok(r(word('needs-input', { lies: { with: 'lead' } }), 'rests') === null && r(null, 'rests') === null, 'a question that lies with its lead is none');
}

say('③ the hub');
{
  let m = 0; const iso = () => new Date(Date.UTC(2026, 11, 20, 12) + (m += 1) * 60e3).toISOString(), T = (words) => [{ type: 'text', text: words }], me = (w) => ({ type: 'user', promptSource: 'sdk', uuid: `u-${m}`, timestamp: iso(), message: { role: 'user', content: T(w) } }), call = (id, name) => ({ type: 'assistant', uuid: `a-${id}`, timestamp: iso(), message: { id: `m-${id}`, role: 'assistant', model: 'x', content: [{ type: 'tool_use', id, name, input: { command: 'ls' } }] } }), done = (id) => ({ type: 'user', uuid: `r-${id}`, timestamp: iso(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } }), says = (w) => ({ type: 'assistant', uuid: `s-${m}`, timestamp: iso(), message: { id: `n-${m}`, role: 'assistant', model: 'x', content: T(w) } });
  const chat = (id, more) => ({ mode: 'chat', backend: 'claude', key: `claude:${id}`, _historyLoaded: false, _isStreaming: true, _normalizer: N.createMessageManager('claude', id, { threadId: 'x' }), ...more }), socket = () => { const s = { readyState: 1, got: [], ends: [], once: (_, f) => s.ends.push(f), send: (t) => s.got.push(JSON.parse(t)) }; return s; };
  const go = async (H, more = {}) => {
    const a = chat('a'), b = chat('b', { _isStreaming: false }); if (more.behind) b._normalizer._bgTasks = more.behind; if (more.result) { b._isStreaming = true; b._normalizer._turnLive = false; } const t = { mode: 'terminal', backend: 'claude', key: 'claude:t' }, all = new Map([['1', a], ['2', b], ['3', t]]), due = [], hub = H.create({ sessions: () => all, keyOf: (s) => s.key, later: (f) => { due.push(f); return null; } }), tick = () => { for (const f of due.splice(0)) f(); }, s = socket();
    const feed = (id, ...recs) => { for (const r of recs) N.feedLive(all.get(id), r); hub.heard(id, all.get(id)); }; feed('1', me('go')); const early = due.length; await hub.watch(s, true); feed('1', call('t1', 'Bash')); feed('1', done('t1'), call('t2', 'Read')); tick(); hub.heard('1', a); tick(); return { a, b, s, hub, feed, tick, early, due };
  };
  const x = await go(HUB), does = (l) => l.map((g) => Object.fromEntries(Object.entries(g.states).map(([k, v]) => [k, v && v.does]))); ok(x.early === 0 && x.s.got[0].whole === true && same(does(x.s.got), [{ 'claude:a': 'thinks', 'claude:b': 'rests' }, { 'claude:a': 'works' }]), 'nobody looks: nothing is read; then all of them at once, no terminal among them, and a burst of steps is one word, of the one that moved; a word that is no other is not told again', x.s.got);
  x.feed('1', done('t2'), says('there')); x.a._isStreaming = false; x.hub.heard('1', x.a); x.tick(); ok(same(does(x.s.got.slice(-1)), [{ 'claude:a': 'rests' }]) && x.s.got.at(-1).states['claude:a'].at > 0 && !J(x.s.got).includes('there'), 'its turn is over: at rest, since then; no word of the chat goes along', x.s.got.at(-1));
  const n = x.s.got.length; for (const f of x.s.ends) f(); x.feed('1', me('more')); ok(x.due.length === 0 && x.s.got.length === n, 'a page that is gone is told nothing, and nothing is read for it');
  const task = (type) => ({ id: type, type, description: 'x' }), behind = async (l) => (await go(HUB, { behind: l })).s.got[0].states['claude:b'].does; ok(same([await behind([task('agent')]), await behind([task('workflow'), task('command')]), await behind([task('command')]), await behind([])], ['helpers', 'helpers', 'rests', 'rests']), 'its turn is over: helpers that its program names as running are told, a command that runs behind is none, and where nothing is named nothing is said');
  // …Claude's own record of 2026-12-31: the result is there, a helper works on, and «idle» comes only once it is through: the hub's word is «running» till then
  const late = async (H) => (await go(H, { behind: [task('agent')], result: true })).s.got[0].states['claude:b'].does, l1 = await late(HUB), l0 = await late(cut(HF, '(!on || s._normalizer._turnLive === false)', '!on', 'only once it says idle')); ok(l1 === 'helpers' && l0 !== 'helpers', 'its turn has its result and it has not said that it is idle: it waits for its helpers. RED (asked for only at rest): it is said to think', [l1, l0]);
  // did the turn that ends take a step: the one that ends, not the one before (the end-of-turn reminder asks: src/stop-nudge.js)
  const ends = (...recs) => { const s = chat('z'); for (const r of recs) N.feedLive(s, r); return HUB.acted(s); }; ok(same([ends(me('go'), call('q1', 'Read'), done('q1'), says('there')), ends(me('why'), says('so')), ends(me('go'), call('q2', 'Bash'), done('q2'), says('there'), { type: 'result', subtype: 'success', uuid: 'r-1', timestamp: iso() }, me('why'), says('so')), HUB.acted({ mode: 'terminal' }), HUB.acted({ mode: 'chat' }), HUB.acted(null)], [true, false, false, null, null, null]), 'the turn that ends took a step or answered alone, and the one before it does not count; where there is no list nobody knows');
  const SAID = require('../src/talk-said.js'), steps = (name, more = {}) => SAID.nowOf(SAID.of([{ role: 'user', id: 'u1', ts: 1000, content: T('go'), typed: true }, { role: 'tool', toolName: name, content: [{ input: { command: 'ls' } }], ts: 2000, id: 'c1', status: 'pending', toolStatus: 'pending', ...more }]), { works: true }).does;
  ok(same([steps('Bash'), steps('BashOutput'), steps('Terminal'), steps('shell', { collapseKind: 'bash' }), steps('Agent'), steps('Sub-agent'), steps('Workflow'), steps('Read'), steps('Tool')], ['runs', 'runs', 'runs', 'runs', 'helpers', 'helpers', 'helpers', 'works', 'works']), 'which step it is, by the one table of the programs\' names; what no program names is «at work»', [steps('Bash'), steps('Tool')]); const red = await go(cut(HF, 'if (x && said.get(x[0]) !== is)', 'if (x)', 'told whatever it was')); ok(red.s.got.length === 3, 'RED: without the look at what was told, the same word goes out again', red.s.got.length);
}

say('④ the page');
{
  globalThis.navigator ||= { language: 'en' }; const { nowWords, convNow, signOf, wordOf, sinceWords, foldRung } = await import(at('src/lib/conv-now.js')), t0 = 1e12, w = (does, ms, more) => nowWords({ does, at: ms === null ? null : t0 - ms, ...more }, t0);
  ok(same([w('writes', 5e3), w('runs', 190e3), w('rests', 62 * 60e3), w('rests', 26 * 3600e3), w('stopped', 71 * 86400e3), w('on', null), w('terminal', 9e6), w('away', 9e6)], ['Writing', 'Running a command · 3 min', 'At rest · 1 h 2 min', 'At rest · 26 h', 'Stopped · 71 d', 'Working', 'Open in a terminal', 'Not reached']), 'the words, with how long from a minute on', w('runs', 190e3));
  ok(NOW.STATES.every((s) => wordOf(s) && signOf(s).includes('<svg')) && new Set(NOW.STATES.filter((s) => s !== 'on').map(signOf)).size === NOW.STATES.length - 1, 'each state has a word and a sign of its own'); ok(sinceWords(30e3) === '' && sinceWords(NaN) === '', 'less than a minute is no time');
  // a row of a name 120 px wide, its state 60, how long 40, the agent's words 90, from nothing to all it needs: what is shown grows with the room, a name that is whole folds nothing, and the word of the state goes before the end of a long name
  const row = (f, room, name = 120) => f({ whole: name, shown: Math.min(name, room - 190), words: 90, long: 40 }), rungs = (f) => Array.from({ length: 40 }, (_, i) => row(f, 10 * i)), falls = (l) => l.every((r, i) => !i || r <= l[i - 1]);
  const all = rungs(foldRung), { foldRung: old } = await import(pathToFileURL(M.write('src/lib/conv-now.js', anchored(text('src/lib/conv-now.js'), 'shown + words + long >= Math.min(whole, NAME_MIN) ? 2 : 3;', 'shown + words + long >= whole ? 2 : 3;', 'the name first'), 'name-first')).href);
  ok(falls(all) && same([...new Set(all)], [3, 2, 1, 0]) && row(foldRung, 310) === 0 && row(foldRung, 220) === 1 && row(foldRung, 210, 20) === 0 && row(foldRung, 110) === 2 && row(foldRung, 90) === 3, 'what a narrow row folds: first the words of its agent, then how long, and the word of the state only where nothing of the name would be left; more room never shows less', all.join('')); ok(row(old, 110) === 3, 'RED: the name goes first, and a long one leaves its state to be guessed from a sign');
  const sent = [], hear = [], app = { ws: { send: (m) => sent.push(m), onGlobal: (f) => hear.push(f), onStateChange() { } } }, now = convNow(app), one = new AbortController(), two = new AbortController(); let told = 0; now.on(() => told++, one.signal); now.on(() => { }, two.signal); hear[0]({ type: 'conv-now', whole: true, states: { k: { does: 'runs', at: 1 }, l: { does: 'rests', at: 2 } } }); hear[0]({ type: 'conv-now', states: { k: { does: 'writes', at: 3 }, l: null } });
  const is = [now.hub('k').does, now.hub('l')]; one.abort(); const mid = sent.length; two.abort(); ok(told === 2 && same(is, ['writes', null]) && mid === 1 && same(sent, [{ type: 'conv-now-watch', on: true }, { type: 'conv-now-watch', on: false }]) && now.hub('k') === null, 'the page asks once for all its places, lays what moved over what it has, and lets go with the last of them', { is, sent, told });
}
M.done?.(); report();
