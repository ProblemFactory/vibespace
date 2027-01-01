#!/usr/bin/env node
// THE REGISTER OF DOORS, HELD AGAINST THE CODE (the refactor, line C). scripts/doors/<module>.cjs has one row for each address the hub
// answers and each message a page may send: who may use it, what it knows them by, what it changes, whether it costs. The words of a row,
// and how each is held: scripts/lib/doors-model.mjs.
//   ① every door has one row, every row a door, and no row says of its check what the code does not: one that says «this
//     VibeSpace's own page» with no such question in the handler is red, and so is one that says less than the code asks. An address the
//     tool cannot read, and a request handed to what nobody has read, are red by name; so is a pattern of the gate (src/door.js) that
//     no address here meets, for then the gate's word of that address is not known
//   ② a door with no row is answered with the row it wants, which is taken as it stands once its words in capitals are said
//   ③ the same words as the tables of verbs, and each verb table stands behind a door (src/automation-keys.js, src/frontend-verbs.js,
//     src/routes/team-agent.js); ownerOf() answers in the shape of src/interface/owners.js
//   ④ every /api/desktop/ and /api/agent/ path the page's own code asks for is a door, and no door registered before it takes its place
//     (rel254 verify F1: three paths of the launcher that no router had, answered by a suite's own stand-in. It was a suite of its own)
//   ⑤ RED, each on a copy: a door with no row · a row with no door · a row that claims our own page · a check cut out of the code · a path
//     made at run time · a request handed to somebody unread · the router before that fix · a path swallowed by `:id`
//   ⑥ the questions themselves, asked by the four callers the walk knows. RED, a check that still stands there and lets somebody by (WAYS: each in a small text, and three of them in the hub's own code), beside
//     the same check as it should be, which is not. And each way to open a door that the tool used to pass over without a word (HIDDEN)
// PURE: it reads text, starts nothing. Run: node scripts/test-doors.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { trackedFiles } from './tracked-files.mjs';
import { checker } from './lib/check.mjs';
import * as M from './lib/doors-model.mjs';
import { ANSWERS } from './lib/doors-caller.mjs';
import { clientCalls, served, pathsOf } from './lib/doors-calls.mjs';
import { rowsOf, ownerOf } from './doors/index.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(path.join(ROOT, 'package.json')), { ok, report } = checker({ whole: true });
const { doorClassOf } = require('./src/door.js');

const files = trackedFiles(ROOT, 'server.js', 'src').filter((f) => f.endsWith('.js') && fs.existsSync(path.join(ROOT, f))), HUB = files.filter((f) => !f.startsWith('src/lib/')), held = new Map();
const read = (f) => { if (!held.has(f)) held.set(f, fs.readFileSync(path.join(ROOT, f), 'utf8')); return held.get(f); };
const classOf = (d) => { if (d.kind === 'message') return 'socket'; if (d.kind === 'socket') return 'road'; return M.classOfAll(d.at, (s) => doorClassOf({ ...s, headers: { 'sec-fetch-site': 'same-origin' } }, { enabled: true }).kind); };
/** the code as it stands, or with some files in other words: only those, and what is asked of them, are read again */
const look = (other = {}) => { const model = M.modelOf(HUB, (f) => (Object.hasOwn(other, f) ? other[f] : read(f))); return { model, ...M.doorsIn(model) }; };
const real = look(), checks = M.askerOf(real.model), memo = new Map(), checksOf = (d) => { if (!memo.has(d)) memo.set(d, checks(d)); return memo.get(d); };
const rows = rowsOf(), faults = (r = rows, x = real, of = checksOf) => M.registerFaults({ rows: r, doors: x.doors, unread: x.unread, checksOf: of, classOf });

// ① the register and the code
const addresses = real.doors.filter((d) => d.kind === 'address').length, messages = real.doors.length - addresses;
ok(addresses > 1000 && messages > 60, `the tool reads the hub: ${addresses} addresses in ${new Set(real.doors.map((d) => d.file)).size} files, ${messages} messages of a page's sockets`);
const GATE = read('src/door.js'), gate = M.gateFaults(GATE, rows.map((r) => r.row.at)); ok(gate.length === 0, 'each pattern by which the gate lets an address by is met by one of the register', gate);
const wrong = faults(); ok(wrong.length === 0, `every door has its row, and every row says what the code does (${rows.length} rows)`, wrong);

// ② the row that the error writes out, for each kind of door there is: taken out of the register, and put back as the error has it
const KINDS = ['GET /api/version', 'POST /api/accounts', 'POST /api/teams', 'POST /api/mount-tokens', 'POST /api/plugins/:id/enabled', 'ws:kill', 'POST /api/agent/plugin-tool/:id/:name', 'UPGRADE /ws'], written = [];
for (const k of KINDS) {
  const was = rows.find((r) => r.row.at === k), [why, ...more] = faults(rows.filter((r) => r !== was)), text = /^(.+) \((.+)\): NO ROW\. Copy this one into scripts\/doors\/([\w<>-]+)\.cjs[^\n]*\n\s+(\{.*\}),$/.exec(why || '');
  if (!was || !text || text[1] !== k || more.length) { written.push(`${k}: ${[why, ...more].join(' · ')}`); continue; }
  const row = new Function(`return (${text[4]});`)(), bad = faults(rows.map((r) => (r === was ? { module: text[3], row } : r)));
  if (bad.length || row.who !== was.row.who || (!k.startsWith('UPGRADE') && row.layer !== was.row.layer) || (row.also?.[0] ?? null) !== (was.row.also?.[0] ?? null)) written.push(`${k}: ${text[4]} · ${bad.join(' · ')}`);
}
ok(written.length === 0, `a door with no row is given one to copy, and copied it is taken (${KINDS.length} kinds of them)`, written);
console.log(`    who: ${Object.keys(M.WHO).map((w) => `${w} ${rows.filter((r) => r.row.who === w).length}`).join(' · ')}`);

// ③ one language with the tables of verbs
const verbed = new Map(rows.filter((r) => r.row.verbs).map((r) => [r.row.verbs, r.row.at]));
for (const [file, n] of [['src/automation-keys.js', require('./src/automation-keys.js').VERBS.length], ['src/frontend-verbs.js', require('./src/frontend-verbs.js').NAMES.length], ['src/routes/team-agent.js', null]]) ok(verbed.has(file) && files.includes(file) && n !== 0, `the verbs of ${file}${n ? ` (${n})` : ''} have their door: ${verbed.get(file)}`);
ok(require('./src/automation-keys.js').SCOPES.every((s) => ['read', 'act'].includes(s.layer) && typeof s.billed === 'boolean'), 'a verb and a door say «layer» and «billed» in the same words');
ok(ownerOf({ kind: 'route', method: 'GET', path: '/api/teams/:id' }) === 'teams' && ownerOf({ kind: 'message', type: 'kill' }) === 'runs' && ownerOf({ kind: 'route', method: 'GET', path: '/api/none' }) === null, 'ownerOf names the module that owns a door');

// ④ what the page asks for
const page = files.filter((f) => f.startsWith('src/lib/')).map((f) => ({ file: f, text: read(f) })), calls = clientCalls(page), at = (x) => `${x.method} ${x.path}`;
const routers = (x) => x.doors.filter((d) => d.kind === 'address' && d.file.startsWith('src/routes/') && !d.at.includes('/^')).map((d) => ({ method: d.at.split(' ')[0], path: d.at.slice(d.at.indexOf(' ') + 1), file: d.file, line: d.line }));
const asked = served(calls, routers(real), read), lost = asked.filter((c) => c.why);
ok(asked.length >= 20 && ['POST /api/desktop/apps/:id/remove', 'POST /api/desktop/apps/:id/forget', 'GET /api/desktop/apps/adopt-prefill'].every((k) => asked.some((c) => at(c) === k)), `the page's own calls are read (${asked.length}), the launcher's among them`);
ok(lost.length === 0, `each of them has its door (${asked.length})`, lost.map((c) => `${at(c)} (${c.file}:${c.line}): ${c.why}`));
ok(JSON.stringify(pathsOf("/api/desktop/apps/${encodeURIComponent(row.id)}/${forget ? 'forget' : 'remove'}")) === JSON.stringify(['/api/desktop/apps/:id/forget', '/api/desktop/apps/:id/remove']) && JSON.stringify(pathsOf("/api/desktop/apps${q ? `?${q}` : ''}")) === JSON.stringify(['/api/desktop/apps']), 'a path put together in the page is read: a value is `:id`, one of two words is both, a query falls off');

// ⑤ red
const red = (name, why, got) => ok(got.length > 0 && got.every((x) => why.test(x)), `RED: ${name}`, got.length ? got : ['nothing was red']);
/** the faults of a copy of some files. Only what stands in those files is asked anew; `only`: of them, the doors that this red is about */
const copy = (other, only = /./) => { const x = look(other), fresh = M.askerOf(x.model), was = new Map(real.doors.map((d) => [`${d.at} ${d.file}`, d])); return faults(rows, x, (d) => ((Object.hasOwn(other, d.file) || (M.ELSEWHERE[d.at]?.stands || []).some(([f]) => Object.hasOwn(other, f)) || !was.has(`${d.at} ${d.file}`)) && (only.test(d.at) || !was.has(`${d.at} ${d.file}`)) ? fresh(d) : checksOf(was.get(`${d.at} ${d.file}`)))); };
const cut = (f, from, to) => { const t = read(f); if (!t.includes(from)) throw new Error(`${f} has not «${from.slice(0, 60)}» any more: write this red anew`); return { [f]: t.replace(from, () => to) }; };
const TEAMS = 'src/routes/teams.js', MAKE = "app.post('/api/teams', person(", row = (a) => rows.find((r) => r.row.at === a);
red('an address with no row', /^POST \/api\/teams\/new-door \(src\/routes\/teams\.js\): NO ROW/, copy(cut(TEAMS, MAKE, `app.post('/api/teams/new-door', person(() => ({ ok: true })));\n  ${MAKE}`)));
red('a message with no row', /^ws:new-word \(src\/ws-handler\.js\): NO ROW/, copy(cut('src/ws-handler.js', "case 'claude-signin-hold': {", "case 'new-word': { break; }\n        case 'claude-signin-hold': {"), /new-word/));
red('a door that the gate lets by where a word in its address is long enough, and its row says the sign-in', /^POST \/api\/frontend\/v1\/:verb: the gate lets it by without a sign-in/, faults(rows.map((r) => (r.row.verbs === 'src/frontend-verbs.js' ? { ...r, row: { ...r.row, who: 'sign-in', by: undefined } } : r))));
const gateIs = (from, to) => { if (GATE.split(from).length !== 2) throw new Error(`src/door.js has not «${from}» once any more: write this red anew`); return M.gateFaults(GATE.replace(from, () => to), rows.map((r) => r.row.at)); };
red('a gate that knows a longer word than any we fill an address with', /^src\/door\.js lets by \/\^.*frame-host.*\{32\}/, gateIs('frame-host\\/f\\/[A-Za-z0-9_-]{24}', 'frame-host\\/f\\/[A-Za-z0-9_-]{32}'));
red('…or one of other letters', /^src\/door\.js lets by \/\^.*frame-host.*\[0-9a-f\]/, gateIs('frame-host\\/f\\/[A-Za-z0-9_-]{24}', 'frame-host\\/f\\/[0-9a-f]{24}'));
red('…or a pattern that stands elsewhere', /^src\/door\.js: «SEALED\.test\(p\)» is no pattern/, gateIs('/^\\/sealed\\/[A-Za-z0-9_-]{24}\\//.test(p)', 'SEALED.test(p)'));
red('a row whose door is gone', /^GET \/api\/gone \(hub\): no such door any more/, faults([...rows, { module: 'hub', row: { ...row('GET /api/version').row, at: 'GET /api/gone' } }]));
red('a row that claims our own page, and the code asks for the gate alone', /^POST \/api\/accounts: the row says «page», and the code asks for «sign-in»/, faults(rows.map((r) => (r.row.at === 'POST /api/accounts' ? { ...r, row: { ...r.row, who: 'page' } } : r))));
red('a row that says less than the code asks', /^POST \/api\/teams: the row says «sign-in», and the code asks for «page» \(person\)|^POST \/api\/teams: it asks by person/, faults(rows.map((r) => (r.row.at === 'POST /api/teams' ? { ...r, row: { ...r.row, who: 'sign-in', by: undefined } } : r))));
red('the check cut out of the code: each door that stood behind it', /^[A-Z]+ \/api\/teams[^:]*(?::[^:]*)*: (?:the row says «page», and the code asks for «sign-in»|the check «person» is not in its handler any more)/, copy(cut(TEAMS, 'const v = personVerdict(req); if (!v.ok) return res.status(403).json({ ok: false, code: v.code, error: ONLY });', '')));
red('a path made at run time', /^src\/routes\/teams\.js app\.post\(.*\): an address that cannot be read/, copy(cut(TEAMS, MAKE, `app.post('/api/teams/' + word, person(() => ({ ok: true })));\n  ${MAKE}`)));
red('a request handed to somebody whom nobody has read', /^GET \/api\/tls: the request is handed to src\/server\/tls\.js#somebody\.asks/, copy(cut('src/server/tls.js', "a.get('/api/tls', (req, res) => {", "a.get('/api/tls', (req, res) => { if (somebody.asks(req)) return;")));
{ // ④'s two: the router of 2.369.254, and a literal path registered behind `:id`
  const APPS = 'src/routes/desktop-apps.js', before = read(APPS).replace(/^(router\.(?:get|post)\('\/api\/desktop\/)(apps\/(?:adopt-prefill|:id\/remove|:id\/forget)')/gm, '$1no-$2');
  const no = served(calls, routers(look({ [APPS]: before })), read).filter((c) => c.why).map(at); red('the router before that fix, its three doors by name', /^(?:GET \/api\/desktop\/apps\/adopt-prefill|POST \/api\/desktop\/apps\/:id\/(?:remove|forget))$/, no); ok(new Set(no).size === 3, 'and all three of them', no);
  const late = routers(real), i = late.findIndex((r) => r.path === '/api/desktop/apps/adopt-prefill'); late.push(...late.splice(i, 1)); const sw = served(calls, late, read).find((c) => c.path === '/api/desktop/apps/adopt-prefill');
  ok(!!sw && /swallowed by GET \/api\/desktop\/apps\/:id/.test(sw.why || ''), 'RED: a path registered behind `:id`, which takes it', [sw && sw.why]);
}
// ⑥ first the questions themselves: each of them, as it stands in the hub, answers the four callers as the walk takes it to
const PAGE = { host: 'here.example', 'sec-fetch-site': 'same-origin', origin: 'https://here.example' }, CALLER = { agent: { ...PAGE, authorization: 'Bearer vsst_x' }, script: {}, other: { 'sec-fetch-site': 'cross-site', origin: 'https://another.example' }, person: PAGE };
const WO = require('./src/write-origin.js'), VR = require('./src/routes/vault.js'), plainOf = (v) => (v.k === 'L' ? v.v : { ok: v.p.ok?.v }), copies = HUB.flatMap((f) => [...read(f).matchAll(/^\s*(?:const isAgentBearer = (\(req\) => \/.*?\)\));|(?:const|function) (isAgentBearer)\b.*)/gm)].map((m) => [`${f} isAgentBearer`, 'isAgentBearer', m[1] ? new Function(`return ${m[1]}`)() : null]));
const asks = [['personVerdict', 'personVerdict', VR.personVerdict], ['lookVerdict', 'lookVerdict', VR.lookVerdict], ['isAnyBearer', 'isAnyBearer', VR.isAnyBearer], ['pageVerdict', 'pageVerdict', (r) => WO.pageVerdict(r.headers, '')], ['pressBearer', 'pressBearer', (r) => WO.pressBearer(r.headers)], ['ownerPageWhy', 'ownerPageWhy', WO.ownerPageWhy], ['pressOf', 'pressOf', (r) => (WO.pressOf(r) ? { ok: undefined } : null)], ['personOfUpgrade', 'personOfUpgrade', require('./src/server/rewind-requests.js').personOfUpgrade], ...copies];
/** a question is known by its name: another function of that name, or a stand-in where none is handed over, would be taken for it */
const HOME = { personVerdict: ['src/routes/vault.js'], lookVerdict: ['src/routes/vault.js'], isAnyBearer: ['src/routes/vault.js'], pageVerdict: ['src/write-origin.js', 'src/channel-feed.js'], pressBearer: ['src/write-origin.js'], ownerPageWhy: ['src/write-origin.js'], pressOf: ['src/write-origin.js', 'src/server/vault-run-door.js'], personOfUpgrade: ['src/server/rewind-requests.js'], requestAuthed: ['src/auth.js', 'src/server/piped-auth.js', 'src/server/path-mounts.js', 'src/server/published-pages.js'] };   // (the last two have a word for a suite that hands them none; server.js hands them the gate's own, held below. channel-feed's is a page of a list, vault-run-door's a record: neither is asked of a request)
const NAMED = new RegExp(`\\b(?:${Object.keys(HOME).join('|')})\\b`), double = (files, text) => files.filter((f) => NAMED.test(text(f))).flatMap((f) => Object.keys(HOME).flatMap((n) => (!HOME[n].includes(f) && new RegExp(`function\\s+${n}\\s*\\(|\\b${n}\\s*=\\s*(?:async\\s*)?(?:\\([^()]*\\)|\\w+)\\s*=>|\\b${n}\\s*=\\s*(?:async\\s+)?function\\b`).test(text(f)) ? [`${f}: a «${n}» of its own`] : [])));
const other = (list) => list.flatMap(([n, q, fn]) => (!fn ? [`${n}: written in another way: it cannot be asked here`] : Object.keys(CALLER).flatMap((who) => { const say = (v) => JSON.stringify(v && typeof v === 'object' ? { ok: v.ok } : v), got = say(fn({ headers: CALLER[who], method: 'POST', body: {}, query: {} })), is = say(plainOf(ANSWERS[q][who])); return got === is ? [] : [`${n} answers ${who}: ${got}, and the walk takes it for ${is}`]; })));
const unasked = Object.keys(ANSWERS).filter((q) => !asks.some(([, k]) => k === q)), proof = HUB.flatMap((f) => [...read(f).matchAll(/_personPage\s*=(?!=)\s*([^;]+);/g)].map((m) => m[1]));
ok(JSON.stringify(Object.keys(ANSWERS).sort()) === JSON.stringify(Object.keys(M.QUESTIONS).sort()) && copies.length >= 10 && other(asks).length === 0, `${Object.keys(ANSWERS).length - unasked.length} of the ${Object.keys(ANSWERS).length} questions, asked by the four callers, answer as the walk takes them to, and so does each copy of one (${copies.length})`, other(asks));
ok(unasked.join() === 'requestAuthed,_personPage' && proof.join() === "require('./server/rewind-requests.js').personOfUpgrade(req),false", 'the other two: the gate itself, which every caller here has passed, and the proof of this page that a socket keeps: what personOfUpgrade said at its handshake, and nobody else writes it', [unasked.join(), ...proof]);
ok(other([['it', 'personVerdict', (r) => ({ ok: !r.headers.authorization })]]).length === 2, 'RED: a question that lets other callers by than it is taken to', other([['it', 'personVerdict', (r) => ({ ok: !r.headers.authorization })]]));
ok(double(HUB, read).length === 0 && double(['src/x.js'], () => 'const personVerdict = () => ({ ok: true });').length === 1, 'each has one home, and no other function goes by its name (RED: one that does)', double(HUB, read));
ok(['path-mounts', 'published-pages'].every((f) => new RegExp(`/${f}\\.js'\\)\\.create\\(\\{[\\s\\S]{0,900}?requestAuthed: \\(req\\) => auth\\.requestAuthed\\(req\\)`).test(read('server.js'))), 'the two that take the gate as a parameter are handed it by server.js');
// …then a check that stands there, and lets somebody by
const X = 'src/x.js', one = (src, files = {}) => { const all = { [X]: src, ...files }, model = M.modelOf(Object.keys(all), (f) => all[f]), d = M.doorsIn(model), of = M.askerOf(model); return { ...d, of }; };
const ASK = 'const v = personVerdict(req);', NO = "return res.status(403).json({ ok: false, error: 'no' });", DO = 'res.json(work(req.body));', door = (body, before = '') => `${before}\napp.post('/x', (req, res) => { ${body} });`, level = (src) => { const x = one(src); return x.doors.length === 1 && !x.unread.length ? x.of(x.doors[0]).level || 'sign-in' : 'not read'; };
const HARD = {   // as it should be: our own page alone
  'the plain one': door(`${ASK} if (!v.ok) ${NO} ${DO}`), 'a helper that refuses': door(`if (refuse(req, res)) return; ${DO}`, `function refuse(req, res) { ${ASK} if (v.ok) return false; res.status(403).json({ error: 'no' }); return true; }`),
  'a helper that says who': door(`const who = person(req, res); if (!who) return; ${DO}`, `function person(req, res) { ${ASK} if (!v.ok) { res.status(403).end(); return null; } return { press: v }; }`),
  'a wrapper': `const person = (fn) => async (req, res) => { ${ASK} if (!v.ok) ${NO} res.json(await fn(req)); };\napp.post('/x', person(async (req) => work(req.body)));`, 'closed on a fault': door(`let v = null; try { v = personVerdict(req); } catch { } if (!v || !v.ok) ${NO} ${DO}`),
  'one line for both': door(`${ASK} return v.ok ? res.json(work(req.body)) : res.status(403).end();`), 'thrown to its own end': door(`try { ${ASK} if (!v.ok) throw new Error('no'); ${DO} } catch (e) { res.status(403).json({ error: 'no' }); }`),
  'a step in front of the handler': `const only = (req, res, next) => { ${ASK} if (!v.ok) ${NO} next(); };\napp.post('/x', only, (req, res) => { ${DO} });`, 'waited for': `async function may(req) { return personVerdict(req).ok; }\napp.post('/x', async (req, res) => { if (!(await may(req))) ${NO} ${DO} });`,
  'a no in words': door(`${ASK} if (!v.ok) return res.json({ ok: false, code: v.code, error: WORDS[v.code] }); ${DO}`), 'its answer handed on': door(`${ASK} if (!v.ok) return res.json({ ...v, left: v.left }); ${DO}`), 'a status read off a table of refusals': `const STATUS = { human_only: 403, held: 503 };\n${door(`${ASK} if (!v.ok) return res.status(STATUS[v.code] || 400).json({ ok: false, at: now() }); ${DO}`)}`,
  'the other way round': door(`${ASK} if (v.ok) { ${DO} return; } res.status(403).json({ error: 'no' });`), 'something else is refused first': door(`if (!req.body.x) return res.status(400).json({ error: 'x' }); ${ASK} if (!v.ok || held()) ${NO} ${DO}`),
};
const WAYS = {   // …and the same, let go in one place
  'for some requests only, the question first': door(`${ASK} if (!v.ok && req.body.x) ${NO} ${DO}`), 'for some requests only, the question last': door(`if (req.body.x && !personVerdict(req).ok) ${NO} ${DO}`), 'while some setting is on': door(`${ASK} if (!v.ok && setting('strict')) ${NO} ${DO}`),
  'asked under a condition, a yes otherwise': door(`const v = req.body.x ? personVerdict(req) : { ok: true }; if (!v.ok) ${NO} ${DO}`), 'put right by a later line': door(`let v = personVerdict(req); if (req.body.x) v = { ok: true }; if (!v.ok) ${NO} ${DO}`),
  'answered before it is asked': door(`if (req.query.raw) return res.json(work(1)); ${ASK} if (!v.ok) ${NO} ${DO}`), 'asked, and nobody waits for the answer': door(`${ASK} log(v); ${DO}`), 'refused without an end': door(`${ASK} if (!v.ok) log('no'); ${DO}`), 'turned round': door(`${ASK} if (v.ok) ${NO} ${DO}`),
  'a helper that always says yes': door(`if (!may(req)) ${NO} ${DO}`, 'function may(req) { const v = personVerdict(req); note(v); return true; }'), 'a yes where asking fails': door(`if (!may(req)) ${NO} ${DO}`, 'function may(req) { try { return personVerdict(req).ok; } catch { return true; } }'),
  'the person, or a setting': door(`if (!may(req)) ${NO} ${DO}`, "function may(req) { return personVerdict(req).ok || setting('open'); }"), 'a helper that lets some by': door(`if (refuse(req, res)) return; ${DO}`, `function refuse(req, res) { if (!req.body.x) return false; ${ASK} if (v.ok) return false; res.status(403).end(); return true; }`),
  'a wrapper with a way past it': `const person = (fn) => async (req, res) => { ${ASK} if (!v.ok && !open) ${NO} res.json(await fn(req)); };\napp.post('/x', person(async (req) => work(req.body)));`, 'the work in a branch of its own': door(`${ASK} if (!v.ok) { work(req.body); return; } ${DO}`),
  'refused, and gone on with': door(`${ASK} if (!v.ok) res.status(403).json({ error: 'no' }); work(req.body);`), 'refused in there, and gone on with out here': door(`const check = () => { ${ASK} if (!v.ok) ${NO} }; check(); work(req.body);`), 'its answer written over': door(`${ASK} if (req.body.x) v.ok = true; if (!v.ok) ${NO} ${DO}`),
  'not waited for': door(`if (!may(req)) ${NO} ${DO}`, 'async function may(req) { return personVerdict(req).ok; }'), 'thrown, and caught to go on': door(`try { ${ASK} if (!v.ok) throw new Error('no'); } catch { } ${DO}`), 'a step in front that hands on all the same': `const only = (req, res, next) => { ${ASK} if (!v.ok) log('no'); next(); };\napp.post('/x', only, (req, res) => { ${DO} });`,
  'refused, and something made behind it': door(`${ASK} if (!v.ok) res.status(403).json({ error: 'no' }); const r = work(req.body); if (r.y) log(r);`), 'refused, and something written behind it': door(`${ASK} if (!v.ok) res.status(403).json({ error: 'no' }); state.on = req.body.on;`), 'made in the branch, which then leaves in silence': door(`${ASK} if (!v.ok) { const j = work(req.body); return; } ${DO}`),
  'a no with all of it in it': door(`${ASK} if (!v.ok) return res.json({ ok: false, rows: all() }); ${DO}`), 'its answer said as it is, and all of it beside it': door(`${ASK} res.json({ ok: v.ok, rows: all() });`), 'a no with a name in it that is not its own': door(`const rows = all(); ${ASK} if (!v.ok) return res.json({ ok: false, rows }); ${DO}`), 'a status nobody knows, an error beside the value': door(`const r = read(req); ${ASK} log(v); res.status(r.status).json({ value: r.value, error: r.error });`),
  'asked inside a loop that may be empty': door(`for (const x of req.body.list) { if (!personVerdict(req).ok) ${NO} } ${DO}`),
};
const soft = Object.entries(HARD).filter(([, src]) => level(src) !== 'page').map(([n, src]) => `${n}: ${level(src)}`); ok(soft.length === 0, `a check as it should be is read as one, in ${Object.keys(HARD).length} forms`, soft);
const kept = Object.entries(WAYS).filter(([, src]) => level(src) !== 'sign-in').map(([n, src]) => `${n}: ${level(src)}`); ok(kept.length === 0, `RED: ${Object.keys(WAYS).length} ways to let somebody by with the check still standing there: ${Object.keys(WAYS).join(' · ')}`, kept);
const AGENT = (then) => door(`if (isAgentBearer(req)) ${then} ${DO}`); ok(level(AGENT(NO)) === 'no-token' && level(AGENT('return forAgents(req, res);')) === 'sign-in', 'RED: a fork is no check: who hands a token is sent down another road, and not refused', [level(AGENT(NO)), level(AGENT('return forAgents(req, res);'))]);
const HEAD = (and = '', then = NO) => door(`if (req.headers.authorization${and}) ${then} ${DO}`); ok(level(HEAD()) === 'no-token' && level(HEAD(" && setting('strict')")) === 'sign-in' && level(HEAD('', "log('a token');")) === 'sign-in', 'a token of any kind refused by the bare head is a check (RED: beside a setting, or only written down)', [level(HEAD()), level(HEAD(" && setting('strict')")), level(HEAD('', "log('a token');"))]);
const first = one(door(`work(req.body); ${ASK} if (!v.ok) ${NO} res.json({ ok: true });`)), then_ = first.of(first.doors[0]); ok(then_.level === 'page' && /^work\(\) at src\/x\.js:2$/.test(then_.early.join()) && M.againstCode({ at: 'POST /x', who: 'page', by: 'personVerdict' }, then_, 'page').some((w) => /it does something before it asks/.test(w)), 'RED: what is done before the question is asked', then_.early);
// …and in the hub's own code: one wrapper of the teams, one helper of the browser, one answer in front
const said = /^(?:[A-Z]+ |ws:)[^ ]+: (?:the row says «page», and the code asks for «(?:sign-in|no-token)».* Somebody else gets on at src\/|of some requests the code asks for «page»|the check «[^»]+» is not in its handler any more)/, JUDGE = 'const v = personVerdict(req); if (!v.ok) return res.status(403)';
red("every door of the teams, where their one check holds «and some setting is on»", said, copy(cut(TEAMS, JUDGE, "const v = personVerdict(req); if (!v.ok && setting('strict')) return res.status(403)")));
red('…or where a request that says so is not asked', said, copy(cut(TEAMS, JUDGE, 'const v = req.query.quick ? { ok: true } : personVerdict(req); if (!v.ok) return res.status(403)')));
red('…or where it is asked and the door is open all the same', said, copy(cut(TEAMS, JUDGE, 'const v = personVerdict(req); if (!v.ok && v.code === undefined) return res.status(403)')));
// …and the ways to open a door that nobody saw
const HIDDEN = {
  'mounted on a path': ["app.use('/x', (req, res) => { res.json(work(req)); });", /^USE \/x$/], 'its path first, its method behind it': ["app.route('/x').get((req, res) => { res.json(1); }).post((req, res) => { res.json(work(req)); });", /^(?:GET|POST) \/x$/],
  'the app by another name': ["const web = app;\nweb.post('/x', (req, res) => { res.json(work(req)); });", /^POST \/x$/],
};
for (const [n, [src, at]] of Object.entries(HIDDEN)) { const x = one(src), got = [...new Set(x.doors.map((d) => d.at))]; ok(got.length > 0 && got.every((a) => at.test(a)) && !x.unread.length && M.registerFaults({ rows: [], ...x, checksOf: x.of, classOf: () => 'page' }).every((w) => /: NO ROW/.test(w)), `RED: ${n}`, [...got, ...x.unread.map((u) => u.key)]); }
const UNREAD = {
  'the app, as a stranger to this tool': "module.exports = (web) => { web.post('/x', (req, res) => { res.json(work(req)); }); };", 'a method taken off the app': "const post = app.post.bind(app);\npost('/x', (req, res) => { res.json(1); });", 'something mounted that nobody has named': "app.use('/x', require('./y.js').door);", 'a road of two steps whose path is made': "app.route('/x/' + word).post((req, res) => { res.json(1); });",
};
for (const [n, src] of Object.entries(UNREAD)) ok(one(src).unread.length > 0, `RED: ${n}`, ['nothing was said of it']);
const step = (body) => { const x = one(`app.use('/x', (req, res, next) => { ${body} });`); return M.registerFaults({ rows: [], ...x, checksOf: x.of, classOf: () => 'page' }); };
ok(step("if (held()) return res.status(503).json({ error: 'not now' }); next();").length === 0 && step("if (req.path === '/go') return res.json(work(req)); next();").some((w) => /answers by itself \(line 1\)/.test(w)), 'RED: a step in front that answers by itself is a door; one that refuses or hands on is none', step("if (req.path === '/go') return res.json(work(req)); next();"));
const WS = 'src/ws-handler.js', CASE = "case 'claude-signin-hold': {", hidden = (to) => copy(cut(WS, CASE, `case 'claude-signin-hold': { ${to}`), /signin-hold/);
red('a message sorted by a table', /^src\/ws-handler\.js: a message's type is read by «TABLE\[data\.type\]»/, hidden('if (TABLE[data.type]) return TABLE[data.type](data);')); red('a message whose type is taken out first', /^src\/ws-handler\.js: a message's type is read by «\{ type \} = data»/, hidden("const { type } = data; if (type === 'new-word') work();"));
red('a road of a socket with no row', /^UPGRADE \/new-road \(server\.js\): NO ROW/, copy(cut('server.js', "  if (pathname === '/ws') {", "  if (pathname === '/new-road') { open(socket); } else if (pathname === '/ws') {"), /^UPGRADE/));
red('the check of a road cut out', /^UPGRADE \/ws: the check «requestAuthed» is not in its handler any more/, copy(cut('server.js', "  if (pathname === '/ws') {\n    if (!auth.requestAuthed(req)) return deny();", "  if (pathname === '/ws') {"), /^UPGRADE/));
red('one of five questions taken out of a handler, each for another kind of request', /^POST \/api\/browser\/profiles: some requests are asked who they are in 4 places \(.*\), and the row says 5/, copy(cut('src/routes/browser.js', 'if (input.browser != null && refuseAgentBearer(req, res, BUILD_IS_USERS)) return;', ''), /^POST \/api\/browser\/profiles$/));
red('the proof of this page not handed on with a message', /^ws:end-left-behind: its judge stood in src\/ws-handler\.js/, copy(cut(WS, 'endLeft(session, { by: ws._personPage === true ? byOfWs(ws) : null', 'endLeft(session, { by: byOfWs(ws)'), /end-left/));
red('another server of sockets', /^src\/server\/tls\.js: 1 servers of sockets, and SOCKET_SERVERS/, copy(cut('src/server/tls.js', "a.get('/api/tls', (req, res) => {", "const more = new WebSocketServer({ noServer: true }); a.get('/api/tls', (req, res) => {")));
red("the judge of a made-public port let go", /^(?:USE|UPGRADE) \/svc\/?: its judge stood in src\/server\/path-mounts\.js, «.*», and these words are not there once any more/, copy({ 'src/server/path-mounts.js': read('src/server/path-mounts.js').replaceAll('if (!t.rec?.pathPublic && !requestAuthed(req))', 'if (!t.rec?.pathPublic && !requestAuthed(req) && strict)') }));
report();
