#!/usr/bin/env node
// THE CALLS OF AN INTERACTIVE CONVERSATION AND ITS JOURNAL (data/bin/interactive-wrapper.js, src/server/interactive-session.js; row B-1c52: the
// third mode, Chat (interactive)). The program behind the wrapper is a small script of this suite that makes a call for each key; what is
// judged is what it hears back, and what a hub hears. No program of a vendor is started.
//   ① the door: loopback alone, this start's token or nothing; what cannot be taken is refused, and the hub hears that there was a call; the
//     token stands in nothing that is written or told; past its bounds (calls at the same time, one line, a letter nobody takes) it says so by name
//   ② a held call: answered, let go, its time over, too big an answer for a terminal; two at once keep their order
//   ③ a call nobody answers: only the fields that are kept; a field too big is named instead of kept
//   ④ the journal: nobody reads while six megabytes come: nothing is lost; twelve more: the oldest are named as missing, what is held stays
//   ⑤ the wrapper dies without a word: a new hub has its calls from the journal
//   ⑥ RED: a wrapper that does not write its lines down
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, endScratchAtExit, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { WRAPPER, wrapped } from './lib/interactive-wrapped.mjs';
const require = createRequire(import.meta.url), { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-calls'); endScratchAtExit(ROOT); const T0 = Date.now();

const program = path.join(ROOT, 'program.mjs'); fs.writeFileSync(program, `import fs from 'node:fs';
import http from 'node:http';
const door = process.argv[2], T = process.env.VIBESPACE_INTERACTIVE_TOKEN, say = (l) => console.log(l); process.stdin.setRawMode(true);
const ask = (road, token, body = '{}', method = 'POST') => new Promise((r) => { const q = http.request(door + road, { method, headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), 'content-length': Buffer.byteLength(body) } }, (s) => { let t = ''; s.on('data', (d) => { t += d; }); s.on('end', () => r([s.statusCode, t])); }); q.on('error', (e) => r([e.code, ''])); q.end(body); });
const call = (name, o) => ask('/call/' + name, T, JSON.stringify(o)); let made = 0;
const DO = {
  a: async () => { const all = []; for (const x of [['/call/Note', T], ['/call/Note', null], ['/call/Note', T.slice(1) + 'x'], ['/call/Note/more', T], ['/call/Note', T, '', 'GET'], ['/call/Note', T, 'no json'], ['/call/Note', T, JSON.stringify({ x: 'y'.repeat(9e6) })]]) all.push((await ask(...x))[0]); say('answers ' + all.join(' ')); say('argv ' + process.argv.join(' ').includes(T)); say('start ' + (process.env.VIBESPACE_INTERACTIVE_START === undefined)); fs.writeFileSync('token.txt', T); say('door ' + door); },
  h: () => { const n = ++made; call('Ask', { n }).then(([s, t]) => say('ask ' + n + ' ' + s + ' ' + (t.length > 60 ? t.length + ' letters' : t || 'nothing'))); },
  t: () => { const at = Date.now(); call('Short', {}).then(([s, t]) => say('short ' + s + ' ' + (t || 'nothing') + (Date.now() - at >= 190 ? ' in its time' : ' too early'))); },
  k: async () => { await call('Kept', { a: 1, b: 'x', c: null }); await call('Big', { small: 1, whole: 'x'.repeat(300 * 1024) }); say('noted'); },
  m: async () => { for (let i = 0; i < 30; i++) await call('Note', { i: ++made, text: 'x'.repeat(200 * 1024) }); say('made ' + made); },
};
process.stdin.on('data', (d) => { for (const c of String(d)) if (DO[c]) DO[c](); }); say('ready');
`);
const CALLS = { Note: { hold: 0 }, Ask: { hold: 60000 }, Short: { hold: 200 }, Kept: { hold: 0, keep: ['a', 'c'] }, Big: { hold: 0 } };
async function world(name, drive, how = {}) {
  const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true });
  const a = await openBench({ root, scene: { events: ['SessionStart'] }, knobs: {}, terminal: wrapped({ program, calls: CALLS, ...how }) }); a.t = a.terminal; a.onCall('Ask', () => a.HOLD); a.onCall('Short', () => a.HOLD);
  a.row = (re) => a.screen().find((r) => re.test(r)) || ''; a.lines = (type) => a.t.told.filter((o) => o.type === type);
  try { await a.until(() => a.has(/^ready$/), 'the program is there'); await drive(a); } catch (e) { a.faults.push(`${name} broke: ${e.stack}`); } finally { await a.end(); }
  ok(a.faults.length === 0, `${name}: nothing went wrong beside it`, a.faults); return a;
}
const J = JSON.stringify;
const at = path.join(path.dirname(WRAPPER), '..', '..', 'src'), whole = (w, name) => anchored(w, `require('${name}')`, `require(${J(require.resolve(name))})`, `where ${name} stands`), own = anchored(fs.readFileSync(WRAPPER, 'utf8'), "const SRC = path.join(__dirname, '..', '..', 'src')", `const SRC = ${J(at)}`, 'its folder');
/** a copy of the wrapper in the suite's own folder */
const copy = (name, w) => { const f = path.join(ROOT, name); fs.writeFileSync(f, whole(whole(w, 'node-pty'), '@xterm/headless')); return f; };
/** the same rules with small numbers, and a terminal that does not take the letter E */
const small = copy('small-wrapper.js', anchored(anchored(anchored(own, 'door.maxConnections = 2000;', 'door.maxConnections = 2;', 'so many calls at the same time'), 'LINE_MAX = 8 * MB', 'LINE_MAX = 256 * 1024', 'how long a line may be'), 'try { child.write(bytes);', "try { if (bytes === 'E') throw Object.assign(new Error('made'), { code: 'EIO' }); child.write(bytes);", 'the terminal takes a letter'));

console.log('① ② ③ the door, and what comes in');
await Promise.all([
  world('door', async (a) => {
    a.write('a'); await a.until(() => a.has(/^door /), 'its answers'); ok(a.row(/^answers/) === 'answers 200 401 401 404 404 400 413', 'its token opens it; none, another one, another road, no JSON and nine megabytes do not', a.screen());
    ok(a.row(/^argv/) === 'argv false' && a.row(/^start/) === 'start true', 'the token stands on no command line, and what the start was told is not handed on', a.screen());
    ok(a.lines('call').length === 1 && J(a.lines('call-lost').map((o) => [o.name, o.code])) === J([['Note', 'no-json'], ['Note', 'too-big']]), 'what was refused is no call; the program’s own two that could not be taken are told', a.t.told.map((o) => [o.type, o.name, o.code]));
    const port = Number(/:(\d+)$/.exec(a.row(/^door /))[1]), hex = `:${port.toString(16).toUpperCase().padStart(4, '0')}`, at = ['tcp', 'tcp6'].flatMap((f) => { try { return fs.readFileSync(`/proc/net/${f}`, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter((c) => c[3] === '0A' && c[1] && c[1].endsWith(hex)).map((c) => c[1]); } catch { return f === 'tcp6' ? [] : ['no such list here']; } });   // (a machine without IPv6 has no second list)
    ok(at.length === 1 && (at[0] === `0100007F${hex}` || at[0] === 'no such list here'), 'the door listens on the loopback address alone', at);
    const log = fs.readFileSync(path.join(a.ROOT, 'interactive-wrapper.log'), 'utf8'); ok(/a call is refused with 401/.test(log) && !/Bearer|yyyy|no json/.test(log), 'its log says that calls were refused, and nothing that stood in them', log.slice(-500));
    const token = fs.readFileSync(path.join(a.PROJ, 'token.txt'), 'utf8'), where = { log, journal: fs.readFileSync(a.t.journal, 'utf8'), record: fs.readFileSync(a.t.meta, 'utf8'), told: J(a.t.told), heard: a.t.heard.join('\n'), wrote: J(a.t.wrote) };
    ok(token.length === 32 && where.journal.includes('"Note"') && where.record.includes('"childPid"') && !Object.values(where).some((t) => t.includes(token)), 'the token itself stands in no log, not in the journal, not in the record, and in nothing that is told', Object.keys(where).filter((k) => where[k].includes(token)));
  }, { loses: true }),
  world('held', async (a) => {
    a.write('h'); await a.until(() => a.came('Ask').length === 1, 'the first'); a.write('h'); await a.until(() => a.came('Ask').length === 2, 'the second'); a.write('h'); await a.until(() => a.came('Ask').length === 3, 'the third'); ok(J(a.came('Ask').map((c) => c.body.n)) === '[1,2,3]' && a.t.open.size === 3, 'three calls are held at once, in their order');
    a.came('Ask')[1].reply({ yes: 2 }); await a.until(() => a.has(/^ask 2 /), 'the answer'); a.came('Ask')[0].letGo(); await a.until(() => a.t.open.size === 1, 'one is left'); a.came('Ask')[2].reply({ text: 'x'.repeat(100000) }); await a.until(() => a.has(/^ask 3 /), 'a long answer');
    ok(a.row(/^ask 2/) === 'ask 2 200 {"yes":2}' && a.row(/^ask 3/) === 'ask 3 200 100011 letters' && a.t.open.size === 0, 'each hears its own answer, a hundred thousand letters whole', a.screen());
    ok(!fs.readdirSync(a.ROOT).some((f) => f.includes('.ask-')), 'and the file it went by is gone', fs.readdirSync(a.ROOT));
    a.t.session.answer(77, {}); await a.until(() => a.lines('refused').length === 1, 'a refusal'); ok(a.lines('refused')[0].code === 'not-held' && a.lines('refused')[0].call === 77, 'an answer to a call that is not held is refused by name', a.lines('refused'));
    a.write('t'); await a.until(() => a.has(/^short /), 'its time'); ok(a.row(/^short/) === 'short 200 nothing in its time' && a.lines('call-end').pop().by === 'time', 'a call whose time is over is let go, and that is said', [a.row(/^short/), a.lines('call-end').pop()]);
  }),
  world('bounds', async (a) => {
    for (const k of [1, 2]) { a.write('h'); await a.until(() => a.came('Ask').length === k, 'a held call'); } for (const k of [3, 4]) { a.write('h'); await a.until(() => a.row(new RegExp(`^ask ${k} `)), 'one too many'); } await a.until(() => a.lines('call-lost').length, 'a word of it');
    ok(/^ask 3 E[A-Z]+ nothing$/.test(a.row(/^ask 3/)) && /^ask 4 E[A-Z]+ nothing$/.test(a.row(/^ask 4/)) && a.came('Ask').length === 2 && J(a.lines('call-lost').map((o) => [o.name, o.code])) === J([['', 'too-many']]), 'more calls at the same time than the door takes: none of them waits, and that there were some is told once', [a.screen(), a.lines('call-lost')]);
    a.t.raw(`\n${'x'.repeat(300 * 1024)}\n`); await a.until(() => a.lines('refused').length === 1, 'a refusal'); ok(J(a.lines('refused').map((o) => [o.asked, o.code])) === J([['', 'too-long']]), 'a line of the hub that is too long is refused by name, not kept', a.lines('refused'));
    a.t.raw(`\n${'x'.repeat(256 * 1024 + 10)}\n`); await a.until(() => a.lines('refused').length === 2, 'another refusal'); ok(a.lines('refused')[1].code === 'too-long', '…also where only its last piece makes it so', a.lines('refused'));
    const no = await a.t.session.keys('E'), yes = await a.t.session.keys('z'); ok(no.type === 'refused' && no.code === 'not-written' && yes.type === 'pressed', 'a key the terminal did not take: it is said, and the next one goes in', [no, yes]);
    const plan = await a.t.session.play([{ stands: [{ nowhere: 'no such row', how: 'is' }], write: ['E'], then: [{ row: { end: 1 }, is: 'never printed' }], ms: 300 }]); ok(plan.state === 'stopped' && plan.why === 'not-written' && plan.wrote === 0, 'and a plan whose bytes it did not take ends there: it is not done, and nothing was written', plan);
    a.came('Ask')[0].reply({ yes: 1 }); await a.until(() => a.has(/^ask 1 200 /), 'the answer'); ok(a.row(/^ask 1/) === 'ask 1 200 {"yes":1}', 'and what was held before all that is answered as ever', a.screen());
  }, { wrapper: small, loses: true }),
  world('kept', async (a) => {
    a.write('k'); await a.until(() => a.has(/^noted$/), 'two notes'); await a.until(() => a.lines('call').length === 2, 'both told'); const [k, b] = a.lines('call');
    ok(J(k.body) === '{"a":1,"c":null}' && !('until' in k) && J(b.body) === '{"small":1}' && J(b.left) === '["whole"]', 'the fields that are kept, and one too big named in its place', [k, b]);
  }),
]);

console.log('④ the journal');
await world('fills', async (a) => {
  a.write('h'); await a.until(() => a.came('Ask').length === 1, 'the held one'); const file = a.t.journal, heard = a.t.session.state().heard; a.t.deaf(true); a.t.raw(`\n${J({ type: 'keys', id: 'm1', bytes: 'm' })}\n`);
  const last = (i) => { try { return fs.readFileSync(file, 'latin1').includes(`{"i":${i},`); } catch { return false; } }; for (const end = Date.now() + 10000; Date.now() < end && !last(31);) await a.sleep(20);
  a.t.deaf(false); a.t.again(heard); await a.until(() => a.came('Note').some((c) => c.body.i === 31), 'the last of them'); ok(J(a.came('Note').map((c) => c.body.i)) === J(Array.from({ length: 30 }, (_, i) => i + 2)) && a.lines('missing').length === 0, 'thirty calls of 200 KB while nobody read: every one is there, once and in order', a.came('Note').map((c) => c.body.i));
  ok((fs.statSync(file).mode & 0o777) === 0o600, 'the journal is the person’s alone', (fs.statSync(file).mode & 0o777).toString(8));
  a.t.deaf(true); for (const [k, to] of [['m2', 61], ['m3', 91]]) { a.t.raw(`\n${J({ type: 'keys', id: k, bytes: 'm' })}\n`); for (const end = Date.now() + 10000; Date.now() < end && !last(to);) await a.sleep(20); }
  const n = a.came('Note').length, asks = a.came('Ask').length; a.t.deaf(false); a.t.again(0); await a.until(() => a.came('Note').some((c) => c.body.i === 91), 'the last of all'); await a.t.session.settled(); const is = a.came('Note').slice(n).map((c) => c.body.i), miss = a.lines('missing'), size = fs.statSync(file).size;
  ok(is.length > 20 && is.every((x, k) => !k || x === is[k - 1] + 1) && is[is.length - 1] === 91 && is[0] > 2 && miss.length > 0 && a.t.session.state().lost > 0, `eighteen megabytes: the newest ${is.length} are there, the older ones are named as missing`, [is, miss]);
  ok(a.came('Ask').length === asks + 1 && size < 14e6, 'the call that is still held stays, however old it is, and the file has a bound', [a.came('Ask').length, asks, size]);
}, { loses: true });

console.log('⑤ ⑥ a wrapper that dies without a word');
/** a new hub, told up to before the call, over a wrapper that is no more → how often the call was heard */
const dies = (name, how = {}) => world(name, async (a) => {
  const before = a.t.session.state().heard; a.write('h'); await a.until(() => a.came('Ask').length === 1, 'the call, live'); a.t.next(before); a.t.kill('SIGKILL'); const gone = await a.gone(); await a.t.session.settled(); a.dead = { gone, over: a.t.session.state().over, heard: a.came('Ask').length };
}, how);
const dead = (await dies('dies')).dead; ok(dead.gone && dead.over && dead.heard === 2, 'a new hub has the call from the journal, and knows that it is over', dead);
const silent = copy('silent-wrapper.js', anchored(own, 'JOURNAL.add(text); trim(); mark();', 'trim(); mark();', 'nothing is written down'));
const red = (await dies('red', { wrapper: silent, loses: true })).dead; ok(red.gone && red.over && red.heard === 1, 'RED: a wrapper that does not write its lines down has taken the call with it', red);
console.log(`  (${Date.now() - T0} ms)`);
report();
