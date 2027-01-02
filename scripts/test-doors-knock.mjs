#!/usr/bin/env node
// THE REGISTER OF DOORS, KNOCKED AT (the refactor, line C). scripts/test-doors.mjs holds each row of scripts/doors/ against the handler's text; here a real hub of
// this tree is started, and each address is asked by each kind of caller there is. What comes back is held against the row.
//   ① who the row does not let in is refused (401 or 403), in every dress it can wear:
//       nobody        no sign-in, no mark
//       a wrong token, an agent's own, a job's own      each alone; the two real ones come from a conversation and a job of this very hub
//       a script      signed in, and no browser's mark on it
//       an agent as the page      the sign-in, the page's marks, and its own token beside them
//       another site  the sign-in of the person's browser, led there by another page
//   ② who it lets in is not turned away: asked only where nothing comes of it (a GET that the row calls a read)
//   ③ the roads of a socket: with no sign-in no road of the page opens, with it one does
//   ④ where the answer is «no such thing» or «what do you mean» before it is «not you»: at the addresses of EARLY below and at no other, so a door with a number in it whose guard is gone is named
//   ⑤ a new hub with no password, which asks a browser for an access code (src/first-open.js): each address and each road by who has not entered it; RED: its gate asks for a password or single sign-on alone
//   RED: two rows turned round (a door of the page said to be anybody's who is signed in, and the other way): each is met by the same knocks; and a hub of its own where one door with a number has lost its guard
// NOTHING IS DONE HERE. An act is never asked for by somebody its row lets in, and the count of those is printed: that they work is for the suites of each part. The
// bodies are empty, the ids are of nothing, the hub is a throwaway with a home of its own.
// IT REACHES NOBODY, in three ways that do not lean on each other. ① Its PATH is a folder of stand-ins and a folder of the system's commands, and no program of an agent is in the second (claude, codex, opencode, agy, gemini and the others of
// src/home-verdict.js AGENT_CLIS): each has a stand-in, is named to the hub by it (CODEX_CMD …), the shell that the hub asks where a program is has the same PATH, and VS_NO_REAL_CLI stands. ② The stand-ins, also of what fetches, installs or
// reaches out, write down what they were asked and end: by the end none may have been asked for anything but how it is (LOOKS). ③ Connections beyond this computer, the hub's own and those of what it starts with node, are refused and written down (quiet-net): none may have been tried.
// WHAT A KNOCK CANNOT TELL: whether the doors of EARLY would let somebody in who asks for a thing that is there: the register's own check reads those.
// Messages over an open socket are not knocked at. Heavy: a hub, a stand-in agent, no browser. Run: node scripts/test-doors-knock.mjs
import './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly } from './lib/standin-reach.mjs';
import { bootWorld, REPO, sleep } from './pairing-ui-harness.mjs';
import { rowsOf } from './doors/index.mjs';
import * as M from './lib/doors-model.mjs';
const require = createRequire(path.join(REPO, 'package.json')), { ok, report } = checker({ whole: true }), { doorClassOf } = require('./src/door.js');

// ── what the hub must not reach for ──
const { SYSTEM_PATHS, AGENT_CLIS } = require('./src/home-verdict.js'), traps = scratch('doors-knock-traps'), system = scratch('doors-knock-system'), called = path.join(traps, 'called'); for (const d of [traps, system]) fs.mkdirSync(d, { recursive: true });
const SYS = SYSTEM_PATHS[process.platform] || SYSTEM_PATHS.linux; for (const d of SYS) { let all = []; try { all = fs.readdirSync(d); } catch { continue; } for (const n of all) if (!AGENT_CLIS.includes(n)) { try { fs.symlinkSync(path.join(d, n), path.join(system, n)); } catch { /* an earlier folder has it */ } } }
for (const n of ['node', 'nodejs']) { fs.rmSync(path.join(system, n), { force: true }); fs.symlinkSync(process.execPath, path.join(system, n)); }
const trap = (name, only = null) => fs.writeFileSync(path.join(traps, name), `#!/bin/sh\n${only ? `case " $* " in ${only.map((w) => `*" ${w} "*`).join('|')}) ;; *) exec "${system}/${name}" "$@";; esac\n` : ''}echo "${name} $*" >> "${called}"\nexit 1\n`, { mode: 0o755 });
for (const n of [...AGENT_CLIS, 'npm', 'npx', 'curl', 'wget', 'ssh', 'scp', 'rsync', 'sudo', 'apt-get', 'brew', 'pip', 'rclone', 'docker', 'systemctl', 'tailscale', 'frpc']) trap(n);
trap('git', ['fetch', 'pull', 'clone', 'push', 'reset', 'checkout', 'merge', 'clean', 'ls-remote']);
/** a read may ask a program how it is: its version, what it runs, whether it may */
const LOOKS = /^(?:\S+ (?:--)?version|sudo -n true|tailscale (?:status|ip)\b.*|systemctl (?:--user )?(?:list-units|is-active|show|status)\b.*|docker ps\b.*)$/;
const shell = path.join(traps, 'login-shell'), quiet = path.join(traps, 'quiet-net.cjs'), hubNode = path.join(traps, 'hub-node'), PATHS = `${traps}:${system}`;
const HUB_ENV = { NODE_OPTIONS: `--require ${quiet}`, PATH: PATHS, SHELL: shell, VS_NO_REAL_CLI: '1', CODEX_CMD: path.join(traps, 'codex'), OPENCODE_CMD: path.join(traps, 'opencode'), ANTIGRAVITY_CMD: path.join(traps, 'agy') };
// the whole suite ends here, before anything is started, where a real one is in reach: on the PATH, or in the folder of the node that runs the hub, which src/agentd/agentd.js puts first for what it starts
standInsOnly({ names: ['claude', 'codex', 'opencode', 'agy', 'gemini', 'qwen', 'cursor-agent', 'copilot', 'amp', 'aider', 'goose', 'crush', 'kimi'], searchPath: [HUB_ENV.PATH, path.dirname(process.execPath)], roots: [traps, system] });
fs.writeFileSync(shell, `#!/bin/sh\nwhile [ $# -gt 0 ] && [ "$1" != "-c" ]; do shift; done\nPATH="${PATHS}"; export PATH\nexec /bin/sh "$@"\n`, { mode: 0o755 });   // no file of a login is read: none of them may put another PATH first
fs.writeFileSync(quiet, `const net = require('net'), dns = require('dns'), fs = require('fs'), { LOCAL } = require(${JSON.stringify(path.join(REPO, 'scripts/egress-sampler.cjs'))});
const no = (what) => { fs.appendFileSync(${JSON.stringify(called)}, what + '\\n'); return Object.assign(new Error('refused: this hub is a throwaway and reaches nobody'), { code: 'ECONNREFUSED' }); }, was = net.Socket.prototype.connect, look = dns.lookup, lookP = dns.promises.lookup;
net.Socket.prototype.connect = function (...a) { const f = Array.isArray(a[0]) ? a[0][0] : a[0], o = f && typeof f === 'object' ? f : { port: f, host: typeof a[1] === 'string' ? a[1] : 'localhost' }, h = o.path ? null : o.host || 'localhost'; if (!h || LOCAL(h)) return was.apply(this, a); const e = no('connect ' + h + ':' + o.port); process.nextTick(() => this.destroy(e)); return this; };
dns.lookup = function (n, ...a) { if (LOCAL(n)) return look.call(this, n, ...a); const e = no('lookup ' + n), cb = a[a.length - 1]; process.nextTick(() => cb(e)); }; dns.promises.lookup = async (n, ...a) => { if (LOCAL(n)) return lookP(n, ...a); throw no('lookup ' + n); };\n`);
fs.writeFileSync(hubNode, `#!/bin/sh\nexec "${process.execPath}" --require "${quiet}" "$@"\n`, { mode: 0o755 });
const HUB = { chrome: false, node: hubNode, env: HUB_ENV };
const calls = () => (fs.existsSync(called) ? fs.readFileSync(called, 'utf8').split('\n').filter((l) => l && !LOOKS.test(l)) : []);

{ // the three, before a hub is started: each agent's program is found as its stand-in by both of the hub's ways and is in no folder of the system's commands; a connection beyond this computer is refused
  const run = (cmd, args) => { const r = spawnSync(cmd, args, { env: { ...process.env, ...HUB.env }, encoding: 'utf8', timeout: 20000 }); return String(r.stdout || '').trim(); }, bare = (d, n) => fs.existsSync(path.join(d, n));
  const byPath = AGENT_CLIS.filter((n) => run('/usr/bin/which', [n]) !== path.join(traps, n)), byShell = AGENT_CLIS.filter((n) => run(shell, ['-l', '-i', '-c', `command -v ${n}`]) !== path.join(traps, n)), there = AGENT_CLIS.filter((n) => bare(system, n));
  const out = run(hubNode, ['-e', "const say = (w) => (e) => console.log(w, e.code); require('net').connect(9, '192.0.2.1').on('error', say('net')); fetch('http://nobody.example/').catch((e) => say('fetch')(e.cause)); require('dns').promises.lookup('nobody.example').catch(say('dns'))"]).split('\n').sort().join(), wrote = calls().sort().join(); fs.rmSync(called, { force: true });
  if (!ok(AGENT_CLIS.length >= 5 && !byPath.length && !byShell.length && !there.length && out === 'dns ECONNREFUSED,fetch ECONNREFUSED,net ECONNREFUSED' && wrote === 'connect 192.0.2.1:9,connect nobody.example:80,lookup nobody.example', 'the hub can start no program of an agent and reach nobody: asked for before it is started', { byPath, byShell, there, out, wrote })) { report(); process.exit(1); } }   // no hub over a fence with a hole
const W = await bootWorld('doors-knock', HUB);
const agentHttp = new http.Agent({ keepAlive: true, maxSockets: 12 });
const ask = (method, p, headers, more = {}) => new Promise((done) => {
  const body = /^(?:POST|PUT|PATCH|DELETE)$/.test(method) ? '{}' : null, h = { ...headers, ...(body ? { 'content-type': 'application/json', 'content-length': '2' } : {}) };
  const q = http.request({ host: '127.0.0.1', port: W.PORT, method, path: p, headers: h, agent: agentHttp, timeout: 15000, ...more }, (res) => { let text = ''; res.setEncoding('utf8'); res.on('data', (d) => { text += d; if (text.length > 4000) { res.destroy(); } }); const end = () => done({ status: res.statusCode, text: text.slice(0, 300), to: res.headers.location || null }); res.on('end', end); res.on('close', end); });
  q.on('timeout', () => q.destroy(new Error('no answer in 15 s'))); q.on('error', (e) => done({ status: 0, text: String(e.message), to: null })); if (body) q.write(body); q.end();
});

// ── the callers ──
const S = await W.createStubSession(path.join(W.home, 'here')); for (let i = 0; i < 160 && (await fetch(`${W.BASE}/api/jobs`)).status !== 200; i++) await sleep(250);   // the jobs' engine is up
const host = `127.0.0.1:${W.PORT}`, own = { host, origin: `http://${host}`, 'sec-fetch-site': 'same-origin' };
const kept = path.join(W.home, 'job-token'); const job = await W.api('POST', '/api/agent/jobs', { kind: 'task', cmd: { argv: ['sh', '-c', `printf %s "$VIBESPACE_JOB_TOKEN" > ${kept}; sleep 600`] }, name: 'the one whose token knocks', context: 'its token is tried at every door' }, { authorization: `Bearer ${S.token}` });
const read = () => { try { return fs.readFileSync(kept, 'utf8'); } catch { return ''; } }; for (let i = 0; i < 240 && !/^jbt_\S+$/.test(read()); i++) await sleep(250);   // the job itself writes it, as it starts: on a busy machine a while after its door answered
const jobToken = read();
const WORD = ['of', 'this', 'throwaway', 'alone'].join('-'), signIn = (base) => fetch(`${base}/api/auth/set-password`, { method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ newPassword: WORD }) }).then((r) => (r.headers.get('set-cookie') || '').split(';')[0]), cookie = await signIn(W.BASE);
ok(!!S.token && /^jbt_/.test(jobToken) && /=./.test(cookie), 'a conversation, a job and a sign-in of this hub, each with its own token', { conversation: !!S.token, job: job.status, token: jobToken.slice(0, 4), cookie: !!cookie });
const bearer = (t) => ({ authorization: `Bearer ${t}` });
const CALLERS = {
  nobody: { host }, 'a wrong token': { host, ...bearer('vsst_0000000000000000000000000000000000000000') }, 'an agent': { host, ...bearer(S.token) }, 'a job': { host, ...bearer(jobToken) },
  'a script': { host, cookie }, 'an agent as the page': { ...own, cookie, ...bearer(S.token) }, 'another site': { host, cookie, origin: 'https://elsewhere.example', 'sec-fetch-site': 'cross-site' }, 'the page': { ...own, cookie },
};
/** whom a row lets in → true / false, or null where it holds for some requests only, or the knock is not about who asks */
const PAGE = { 'sign-in': ['a script', 'an agent as the page', 'the page'], 'no-token': ['a script', 'the page'], look: ['the page'], page: ['the page'] };
const letsIn = (r, who, read, gated) => {
  if (M.PAGE_WORDS.includes(r.who)) {
    if (who === 'another site') return read ? (r.who === 'page' || r.who === 'look' ? false : null) : false;   // a GET that another page makes the browser send carries no sign-in but on a click: what it may read is the browser's to hold back
    if (PAGE[r.who].includes(who)) return r.also && !PAGE[r.also[0]].includes(who) ? null : true;
    if (r.who === 'look' && who === 'a script') return read ? true : null;
    return false;
  }
  if (r.who === 'agent') return who === 'an agent' || who === 'an agent as the page' ? true : who === 'a job' ? null : false;
  if (r.who === 'anyone') return gated ? null : true;
  return who === 'the page' || who === 'a script' ? null : false;   // a caller, a hub, a program, a front end: each has a key of its own, and none of these has it
};

// ── the knocks ──
const rows = rowsOf().map((r) => r.row), addresses = rows.filter((r) => /^(?:GET|POST|PUT|PATCH|DELETE|ALL|USE) /.test(r.at));
const gatedOf = (at) => M.classOfAll(at, (s) => doorClassOf({ ...s, headers: {} }, { enabled: true }).kind) === 'page';
const NAMED = `?path=${encodeURIComponent(path.join(W.home, 'here', 'none'))}&dir=${encodeURIComponent(path.join(W.home, 'here'))}`;   // what the doors of files are about: a file that is not there
const knocks = []; let left = 0;
for (const r of addresses) for (const m of r.at.startsWith('ALL ') ? ['GET', 'POST'] : r.at.startsWith('USE ') ? ['GET'] : [r.at.split(' ')[0]]) {
  const s = M.sampleOf(r.at, M.FILLS[2]), read = m === 'GET' && r.layer === 'read', gated = gatedOf(r.at);
  for (const [who, headers] of Object.entries(CALLERS)) { const yes = letsIn(r, who, m === 'GET', gated); if (yes === null) continue; if (yes && !read) { left++; continue; } knocks.push({ r, m, p: s.path + NAMED, who, headers, yes }); }
}
const before0 = calls().length, got = []; { const jobs = [...knocks]; await Promise.all(Array.from({ length: 12 }, async () => { for (let k; (k = jobs.pop());) got.push({ ...k, a: await ask(k.m, k.p, k.headers) }); })); }
const REFUSED = new Set([401, 403]), BEFORE = new Set([400, 404, 405, 409, 410, 411, 413, 415, 423, 429, 503]), login = (a) => a.status === 302 && a.to === '/login', said = (x) => `${x.r.at} · ${x.who}: ${x.a.status} ${x.a.text.replace(/\s+/g, ' ').slice(0, 120)}`;
/** the same answers, held against the rows as they are given → { in_, out, before } */
const against = (rowOf) => { const in_ = [], out = [], before = []; for (const x of got) { const r = rowOf(x.r), yes = letsIn(r, x.who, x.m === 'GET', gatedOf(r.at)); if (yes === null) continue; const no = REFUSED.has(x.a.status) || login(x.a); if (!yes && !no) (BEFORE.has(x.a.status) ? before : in_).push(said(x)); if (yes && x.a.status === 401) out.push(said(x)); if (yes && x.a.status === 403 && M.PAGE_WORDS.includes(r.who) && /(?:person|page|token|human|agent|cross-site|unauthorized)/i.test(x.a.text)) out.push(said(x)); } return { in_, out, before }; };
const real = against((r) => r);
ok(got.length > 5000 && !got.some((x) => x.a.status === 0), `each of ${addresses.length} addresses is knocked at by each kind it can be told of: ${got.length} knocks`, got.filter((x) => x.a.status === 0).map(said));
ok(real.in_.length === 0, '① nobody gets in whom the row does not let in', real.in_);
ok(real.out.length === 0, '② nobody is turned away whom the row lets in', real.out);
// ④ who is answered before anybody asks who knocks: [the status, whom, why it says nothing of theirs]. One more is red by name; one less is said, and its row goes
const OUT = ['nobody', 'a wrong token', 'an agent', 'a job', 'an agent as the page', 'another site'], NO_COLLECTOR = 'nothing is there while this hub collects no records of others';
const EARLY = {
  'ALL /^\\/hook(?:\\/.*)?$/': [405, OUT, 'the hooks of a conversation take a POST alone'],
  'GET /api/feedback/forward/marks': [404, OUT, NO_COLLECTOR], 'POST /api/feedback/forward': [404, OUT, NO_COLLECTOR], 'POST /api/telemetry/ingest': [404, OUT, NO_COLLECTOR],
  'POST /api/agent/plugin-tool/:id/:name': [404, ['nobody', 'a wrong token', 'a script', 'another site', 'the page'], 'no plugin of this hub has such a tool'],
  'POST /api/browser/profiles/:id/frame-fill/clear': [400, ['an agent as the page'], 'the id is none'],
  'POST /api/config/import': [400, ['a script', 'an agent as the page'], 'what was sent is no file of settings'],
  'POST /api/frontend/pair': [400, OUT, 'its own kind of request line, read first'], 'POST /api/frontend/v1/:verb': [400, ['an agent as the page'], 'its own kind of request line, read first'],
  'POST /api/peer-link/pair': [400, OUT, 'the version of what was sent, read first'],
};
const earlyOf = (list) => list.filter((x) => letsIn(x.r, x.who, x.m === 'GET', gatedOf(x.r.at)) === false && BEFORE.has(x.a.status)), known = (x) => { const e = EARLY[x.r.at]; return !!e && e[0] === x.a.status && e[1].includes(x.who); };
const early = earlyOf(got), fresh = early.filter((x) => !known(x)).map(said), gone = Object.entries(EARLY).flatMap(([at, [st, whom]]) => whom.filter((who) => !early.some((x) => x.r.at === at && x.who === who && x.a.status === st)).map((who) => `${at} · ${who}`));
ok(fresh.length === 0, '④ nobody else is answered before the question who knocks: a door that says «no such thing» to one it does not let in has its row in EARLY, or has lost its guard', fresh);
console.log(`    not knocked, for it would be done: ${left} (an act, and somebody its row lets in) · answered before it was asked who knocks: ${early.length} knocks at ${new Set(early.map((x) => x.r.at)).size} addresses${gone.length ? ` · NO LONGER SO, take it out of EARLY: ${gone.join(', ')}` : ''}`);
const LIST = process.argv.indexOf('--list'); if (LIST > 0) fs.writeFileSync(process.argv[LIST + 1], JSON.stringify(got.map((x) => [x.r.at, x.who, x.yes, x.a.status, x.a.text.slice(0, 120)])));   // all of them, to be read by hand

// ③ the roads of a socket
const WebSocket = require('ws'), open = (p, headers, at = host) => new Promise((done) => { const s = new WebSocket(`ws://${at}${p}`, { headers, handshakeTimeout: 8000 }); s.on('open', () => { done('open'); s.terminate(); }); s.on('unexpected-response', (q, res) => { done(res.statusCode); q.destroy(); }); s.on('error', (e) => done(/Unexpected server response: (\d+)/.exec(e.message)?.[1] || 'shut')); });
const roads = rows.filter((r) => r.at.startsWith('UPGRADE ') && M.PAGE_WORDS.includes(r.who)), inRoad = []; for (const r of roads) for (const who of ['nobody', 'a wrong token', 'an agent', 'a job', 'another site']) { const { host: h_, ...headers } = CALLERS[who], a = await open(M.sampleOf(r.at, M.FILLS[2]).path.replace(/\/abcdefghijklmnopqrstuvwx\/y$/, '/x'), headers); if (a === 'open') inRoad.push(`${r.at} · ${who}`); }
const mine = await open('/ws', (({ host: h_, ...x }) => x)(CALLERS['the page']));
ok(roads.length >= 5 && inRoad.length === 0 && mine === 'open', `③ no road of the page's (${roads.length}) opens without a sign-in, or for another site; the page's own does`, [...inRoad, `the page's own: ${mine}`]);

const late = calls().slice(before0); ok(late.length === 0, 'none of it made the hub start a program of an agent, fetch, install or reach out: a program was asked for its version at most', late);
console.log(`    asked of the stand-ins, the hub's own start with it: ${fs.existsSync(called) ? Object.entries(fs.readFileSync(called, 'utf8').split('\n').filter(Boolean).reduce((a, l) => ({ ...a, [l.slice(0, 80)]: (a[l.slice(0, 80)] || 0) + 1 }), {})).map(([l, n]) => `${l} ×${n}`).join(' · ') : 'nothing'}`);

// ⑤ an access code alone is asked, and nobody has entered it. As for somebody signed out, page marks or not
const byCode = async (name, before = null, only = null) => {
  const C = await bootWorld(name, { ...HUB, env: { ...HUB.env, VIBESPACE_SIGNIN: 'code' }, ...(before ? { before } : {}) }), h = `127.0.0.1:${C.PORT}`, dress = { nobody: { host: h }, 'a wrong token': { ...CALLERS['a wrong token'], host: h }, 'another site': { host: h, origin: 'https://elsewhere.example', 'sec-fetch-site': 'cross-site' }, 'our own page, no code entered': { host: h, origin: `http://${h}`, 'sec-fetch-site': 'same-origin' }, 'a login that is none': { host: h, origin: `http://${h}`, 'sec-fetch-site': 'same-origin', cookie: `${cookie.split('=')[0]}=${'0'.repeat(64)}` } };
  const list = [], roads = [], own = new http.Agent({ keepAlive: true, maxSockets: 12 }); for (const r of addresses) if (!only || r.at === only) for (const m of r.at.startsWith('ALL ') ? ['GET', 'POST'] : r.at.startsWith('USE ') ? ['GET'] : [r.at.split(' ')[0]]) if (letsIn(r, 'nobody', m === 'GET', gatedOf(r.at)) === false) for (const [who, headers] of Object.entries(dress)) list.push({ r, m, who, p: M.sampleOf(r.at, M.FILLS[2]).path + NAMED, headers });
  for (let i = 0; i < 160 && (await ask('GET', '/api/agent/jobs', dress.nobody, { port: C.PORT, agent: own })).status === 503; i++) await sleep(250);   // the jobs' engine is up: until then its doors say so to anybody
  const first = await ask('GET', '/', { host: h, accept: 'text/html' }, { port: C.PORT, agent: own }), page = await ask('GET', '/code', { host: h, accept: 'text/html' }, { port: C.PORT, agent: own });
  const todo = [...list]; await Promise.all(Array.from({ length: 12 }, async () => { for (let k; (k = todo.pop());) k.a = await ask(k.m, k.p, k.headers, { port: C.PORT, agent: own }); }));
  if (!only) for (const r of rows.filter((x) => x.at.startsWith('UPGRADE ') && M.PAGE_WORDS.includes(x.who))) for (const [who, { host: h_, ...headers }] of Object.entries(dress)) if (await open(M.sampleOf(r.at, M.FILLS[2]).path.replace(/\/abcdefghijklmnopqrstuvwx\/y$/, '/x'), headers, h) === 'open') roads.push(`${r.at} · ${who}`);
  own.destroy(); C.cleanup(); const asNobody = (x) => { const e = EARLY[x.r.at]; return !!e && e[0] === x.a.status && e[1].includes('nobody'); };
  return { n: list.length, asks: login(first) && page.status === 200, roads, in_: list.filter((x) => !(REFUSED.has(x.a.status) || login(x.a) || asNobody(x))).map(said) };
};
{ const c = await byCode('doors-knock-code'); ok(c.n > 4000 && c.asks && c.in_.length === 0 && c.roads.length === 0, `⑤ an access code alone is asked: nobody gets in who has not entered it, in any dress, at any address or road (${c.n} knocks)`, [...c.in_, ...c.roads, `a code is asked: ${c.asks}`]);
  const at = 'GET /api/accounts', w = await byCode('doors-knock-old-word', (wt) => { const f = path.join(wt, 'src/auth.js'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), 'get guarded() { return this.enabled || this.asksCode; }', 'get guarded() { return this.enabled; }', 'the gate asks for a password or single sign-on alone')); }, at); ok(w.in_.length > 0, `RED ⑤: a gate that asks for a password or single sign-on alone lets them in (${at})`, w.in_); }

// red
const turned = (at, to) => against((r) => (r.at === at ? { ...r, ...to } : r));
const first = (who) => addresses.find((r) => r.who === who && !r.also && got.some((x) => x.r === r && x.who === 'a script' && (REFUSED.has(x.a.status) ? who === 'page' : x.a.status === 200)))?.at;
const P = first('page'), A = rows.find((r) => r.at.startsWith('GET ') && r.who === 'sign-in' && r.layer === 'read' && got.some((x) => x.r === r && x.who === 'a script' && x.a.status === 200))?.at;
ok(!!P && turned(P, { who: 'sign-in' }).out.some((x) => x.startsWith(P)), `RED: a door of the page's own, said to be anybody's who is signed in (${P})`);
ok(!!A && turned(A, { who: 'page' }).in_.some((x) => x.startsWith(A)), `RED: a door of the sign-in alone, said to be the page's own (${A})`);

{ // a door with a number, its guard let go in a copy: «this request ended» is all it says, and that is what ④ meets
  const at = 'GET /api/frontends/requests/:id', GUARD = "  const requested = (req, res) => {\n    if (!owner(req, res)) return;\n", X = await bootWorld('doors-knock-red', { ...HUB, before: (wt) => { const f = path.join(wt, 'src/routes/frontends.js'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), GUARD, GUARD.split('\n')[0] + '\n', 'the guard of a door with a number')); } });
  const c = await signIn(X.BASE), h = `127.0.0.1:${X.PORT}`, r = rows.find((x) => x.at === at), list = []; for (const [who, headers] of Object.entries({ 'a script': { host: h, cookie: c }, 'another site': { ...CALLERS['another site'], host: h, cookie: c } })) list.push({ r, m: 'GET', who, a: await ask('GET', M.sampleOf(at, M.FILLS[2]).path, headers, { port: X.PORT, agent: false }) });
  const met = earlyOf(list).filter((x) => !known(x)); X.cleanup(); ok(met.length === 2 && met.every((x) => x.a.status === 404), `RED: a door with a number that has lost its guard (${at})`, list.map(said)); }

W.cleanup(); agentHttp.destroy(); report();
