#!/usr/bin/env node
// A PRESS THAT IS THE PERSON'S (the refactor, line C; src/server/own-press.js): the addresses in DOORS below ask one question before they do anything. They put in,
// update or start a plugin, install our own programs, pair a machine, put a port, a folder or this VibeSpace where others open it, bring in a file of settings or a token;
// and five rows of Settings, which are the same acts.
//   ① the question: a token of any kind (also beside a page's own marks), a request that no browser made, another site's page ⇒ 403 by name, and the act in words;
//     this page (Sec-Fetch-Site, or a browser that sends its Origin alone) passes
//   ② each of the doors stands where it is said to, once, and asks it in its handler
//   ③ each of those handlers, as it stands in its file, run with a stand-in for everything it reaches for: refused to each of the callers above with nothing called,
//     and this page's press goes on to the act. Switching a plugin off, taking a pairing apart, and a job or a mount that gives nothing out, are not asked (FREE)
//     Each is run twice: what the handler reaches for says yes to all, and says nothing at all, so a question let go beside some setting is met
//   ④ five rows of Settings are the same acts under another name (ROWS in own-press.js): the real settings door over a scratch folder. A change that opens one is refused to
//     each of the callers and nothing is written, by PATCH and by the whole file, also one that only leaves a stored «off» out; off, blank, the same again and every
//     other row are written for a script as before; this page writes all of them
//   RED: ③ with the question taken out of the handler, and with it let go beside a setting: the act goes on for all of them
//   RED: ④ with the line out of the settings door: the row is written
// In-process: the handlers' own text over stand-ins, and for ④ the settings door over a folder of its own; no server, no network.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { walk } from './sync-fs-census.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { scratch } from './scratch.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(path.join(ROOT, 'package.json')), { ok, report } = checker({ whole: true });
const { ownPress, rowsOpened, ROWS } = require('./src/server/own-press.js');

const HERE = { host: 'here.example', 'x-forwarded-proto': 'https' }, PAGE = { ...HERE, 'sec-fetch-site': 'same-origin', origin: 'https://here.example' };
const OTHERS = { 'an agent\'s token': { ...HERE, authorization: 'Bearer vsst_x' }, 'a job\'s token beside the marks of a page': { ...PAGE, authorization: 'Bearer jbt_x' }, 'an automation\'s key': { ...HERE, authorization: 'Bearer vsak_x' }, 'no browser at all': HERE, 'another site': { ...HERE, 'sec-fetch-site': 'cross-site', origin: 'https://another.example' }, 'another address of the same site': { ...HERE, 'sec-fetch-site': 'same-site', origin: 'https://b.here.example' } };
const answer = () => { const a = { status: 200, body: null, done: null }; a.res = { headersSent: false, locals: {}, status(c) { a.status = c; return a.res; }, json(b) { a.body = b; a.res.headersSent = true; a.done?.(); return a.res; }, set() { return a.res; }, setHeader() { }, once() { }, on() { }, end() { a.done?.(); } }; return a; };

// ① the question
const asked = (headers) => { const a = answer(), yes = ownPress({ headers }, a.res, 'Pairing a machine'); return { yes, ...a }; };
const let_ = Object.entries(OTHERS).filter(([, h]) => { const r = asked(h); return r.yes !== false || r.status !== 403 || r.body.code !== 'human_only' || !/^Pairing a machine is pressed by the person, on this VibeSpace's own page.*Nothing was done$/.test(r.body.error); }).map(([n]) => n);
ok(let_.length === 0, `① refused by name, the act in its words: ${Object.keys(OTHERS).join(' · ')}`, let_);
ok(asked(PAGE).yes === true && asked(PAGE).body === null && asked({ ...HERE, origin: 'https://here.example' }).yes === true, '① this page passes, and nothing is answered for it: by Sec-Fetch-Site, and by its Origin alone');

// ② the doors
const DOORS = { 'src/server/plugin-loader.js': ['/api/plugins/install', '/api/plugins/manifests/:id/update', '/api/plugins/manifests/:id/enabled'], 'src/server/ops-routes.js': ['/api/self-update'], 'src/server/exit-routes.js': ['/api/hosts/:id/bootstrap', '/api/hosts/:id/agent-tools/install'], 'src/server/jobs-wiring.js': ['/api/jobs'], 'src/server/instance-url.js': ['/api/instance-url/publish'],
  'src/server/mounts-plugins-wiring.js': ['/api/plugins/:id/install', '/api/plugins/:id/start', '/api/plugins/:id/enabled', '/api/mounts/rclone/install', '/api/hosts/:id/graduate-dial', '/api/device/dial-pair', '/api/agentd/dial-pair', '/api/mount-tokens', '/api/mounts/:id/share', '/api/mounts/:id/ceph-share'],
  'server.js': ['/api/port-forward/:id/publish', '/api/port-forward/:id/path', '/api/agent-hooks/install', '/api/machine-mounts/:hostId'], 'src/routes/persistence.js': ['/api/config/import'], 'src/server/account-usage-routes.js': ['/api/accounts/:id/oat', '/api/accounts/:id/oat/rebind'],
  'src/server/oat-mint.js': ['/api/accounts/:id/oat/mint', '/api/accounts/:id/oat/mint/:mid/code', '/api/accounts/:id/oat/mint/:mid/confirm'] };
// what the door is asked for where nobody is asked: it takes back, or gives nothing out
const FREE = { '/api/plugins/manifests/:id/enabled': { enabled: false }, '/api/plugins/:id/enabled': { enabled: false }, '/api/hosts/:id/graduate-dial': { remove: true }, '/api/machine-mounts/:hostId': { dir: 'pull', remotePath: '/x' }, '/api/jobs': { kind: 'task', cmd: 'true' } };
const acorn = require('acorn'), found = [], lost = [];
const ASKED = /(?:if \((req\.body\?\.(?:enabled|publish) && |!req\.body\?\.remove && |req\.body\?\.dir !== 'pull' && )?!((?:require\('[^']+'\)\.)?ownPress\(req, res, '[^']+'\))\) return;|if \((?:ownPress\(req, res, '[^']+'\))\)(?= next\(\)))/;
for (const [file, paths] of Object.entries(DOORS)) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8'), at = new Map(paths.map((p) => [p, []]));
  walk(acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }), (n) => { if (n.type !== 'CallExpression' || n.callee.type !== 'MemberExpression' || n.callee.property.name !== 'post' || !n.arguments.length) return; const a = n.arguments[0]; for (const x of a.type === 'ArrayExpression' ? a.elements : [a]) if (x.type === 'Literal' && at.has(x.value)) at.get(x.value).push(n); });
  for (const [p, ns] of at) { const texts = ns.length === 1 ? ns[0].arguments.slice(1).map((n) => src.slice(n.start, n.end)) : []; if (texts.filter((t) => ASKED.test(t)).length === 1) found.push({ at: p, file, texts }); else lost.push(`${file} ${p}: registered ${ns.length} times, asked in ${texts.filter((t) => ASKED.test(t)).length} of its handlers`); }
}
ok(lost.length === 0 && found.length === 28, `② the ${found.length} doors stand where they are said to, and each asks`, lost);

// ③ the handlers themselves. `any`: what stands for all that a handler reaches for; a call of it is an act begun
const PLAIN = new Set(['String', 'Number', 'Boolean', 'Array', 'Object', 'JSON', 'Date', 'Math', 'RegExp', 'Error', 'TypeError', 'Set', 'Map', 'WeakMap', 'WeakSet', 'Promise', 'Symbol', 'Buffer', 'URL', 'undefined', 'NaN', 'Infinity', 'isNaN', 'parseInt', 'encodeURIComponent', 'decodeURIComponent']);
/** one door's handlers, run. `change`: what is made of its question ('' = out of it) · `mute`: all that it reaches for says nothing */
const worldOf = (d, { change = null, mute = false } = {}) => {
  const began = [], any = new Proxy(function () { }, { get: (t, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () { } : any), apply: () => { began.push(1); return mute ? undefined : any; }, construct: () => { began.push(1); return any; }, has: () => true, set: () => true });
  const scope = new Proxy({ ownPress, isAgentBearer: () => false, refuse: () => false, require: (p) => (/own-press\.js$/.test(p) ? { ownPress } : any) }, { has: (t, k) => typeof k === 'string' && !PLAIN.has(k), get: (t, k) => (k === Symbol.unscopables ? undefined : Object.hasOwn(t, k) ? t[k] : any) });
  const handlers = d.texts.map((text) => { const q = change ? ASKED.exec(text) : null; return new Function('scope', `with (scope) { return (${q ? anchored(text, q[0], change(q), `${d.at}: its question`) : text}); }`)(scope); });
  return async (headers, body) => { began.length = 0; const a = answer(), req = { headers, params: { id: 'x' }, body, query: {}, method: 'POST', file: null, socket: {}, on() { }, once() { } }; try { for (const h of handlers) { let on = false; await h(req, a.res, () => { on = true; }); if (!on) break; } } catch { } return { status: a.status, code: a.body?.code, began: began.length }; };
};
const body = { enabled: true, publish: true, name: 'x', file: { app: 'vibespace-config', sections: {} } }, no = [], yes = [], out = [], loose = [], off = [];
for (const d of found) {
  const worlds = [await worldOf(d), await worldOf(d, { mute: true })], cut = worldOf(d, { change: () => '' }), let_ = worldOf(d, { mute: true, change: (q) => (q[2] ? `if (${q[1] || ''}!${q[2]} && setting('strict')) return;` : 'if (true)') });
  for (const [n, h] of Object.entries(OTHERS)) {
    for (const go of worlds) { const r = await go(h, body); if (r.status !== 403 || r.code !== 'human_only' || r.began) no.push(`${d.at}, ${n}: ${JSON.stringify(r)}`); }
    const c = await cut(h, body); if (c.code === 'human_only' || !c.began) out.push(`${d.at}, ${n}: ${JSON.stringify(c)}`); const l = await let_(h, body); if (!l.began) loose.push(`${d.at}, ${n}: ${JSON.stringify(l)}`);
  }
  const p = await worlds[0](PAGE, body); if (p.code === 'human_only' || !p.began) yes.push(`${d.at}: ${JSON.stringify(p)}`);
  if (Object.hasOwn(FREE, d.at)) { const o = await worlds[0](HERE, FREE[d.at]); if (o.code === 'human_only' || !o.began) off.push(`${d.at}: ${JSON.stringify(o)}`); } else if (/&& !/.test(ASKED.exec(d.texts.find((t) => ASKED.test(t)))[0])) off.push(`${d.at} asks of some requests only, and FREE does not say of which`);
}
ok(no.length === 0, `③ each of them refuses each of the ${Object.keys(OTHERS).length}, and nothing was begun for them`, no);
ok(yes.length === 0, '③ …and goes on to its act for a press of this page', yes);
ok(off.length === 0, `③ …and asks nobody where it takes back, or gives nothing out: ${Object.entries(FREE).map(([p, b]) => `${p} ${JSON.stringify(b)}`).join(' · ')}`, off);
ok(out.length === 0, 'RED: the question out of each handler: the act goes on for every one of them', out);
ok(loose.length === 0, 'RED: the question let go beside some setting («and it is strict»): something goes on behind it for every one of them', loose);

// ④ the rows of Settings
const OPEN = { 'agentd.publicUrl': 'https://elsewhere.example', 'telemetry.forwardUrl': 'https://elsewhere.example/in', 'telemetry.forwardToken': 'a-word', 'agentd.autoGraduate': true, 'accounts.shipSubscriptionToRemote': true };
const SHUT = { 'agentd.publicUrl': '', 'telemetry.forwardUrl': '  ', 'telemetry.forwardToken': null, 'agentd.autoGraduate': false, 'accounts.shipSubscriptionToRemote': false };
ok(JSON.stringify(Object.keys(ROWS).sort()) === JSON.stringify(Object.keys(OPEN).sort()) && JSON.stringify(rowsOpened(SHUT, OPEN)) === JSON.stringify(Object.keys(ROWS)) && rowsOpened(OPEN, SHUT).length === 0 && rowsOpened(OPEN, OPEN).length === 0 && rowsOpened({}, {}).length === 0
  && rowsOpened({ 'agentd.autoGraduate': false }, {}).join() === 'agentd.autoGraduate' && rowsOpened({}, { 'agentd.autoGraduate': true }).length === 0 && rowsOpened(null, { 'agentd.publicUrl': ' https://x.example ' }).join() === 'agentd.publicUrl' && rowsOpened({ 'agentd.publicUrl': 'https://x.example' }, { 'agentd.publicUrl': ' https://x.example ' }).length === 0,
  '④ a row is opened by another address, by a token, by a switch that goes on (also where its stored «off» is left out); not by blank, off or the same again', { open: rowsOpened(SHUT, OPEN), shut: rowsOpened(OPEN, SHUT) });
let worldNo = 0; const doorOf = (P) => { const dir = scratch(`own-press-${++worldNo}`); fs.mkdirSync(dir, { recursive: true }); const file = path.join(dir, 'settings.json');
  P.setup({ dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { } });
  const go = (method, body, headers) => new Promise((done) => { const a = answer(); a.done = () => done({ status: a.status, code: a.body?.code, error: a.body?.error }); P.router.stack.find((l) => l.route && l.route.path === '/api/settings' && l.route.methods[method]).route.stack[0].handle({ method: method.toUpperCase(), headers, body, query: {}, params: {}, socket: {} }, a.res, () => a.done()); });
  return { go, held: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } } }; };
const S = doorOf(require('./src/routes/persistence.js')), bad = [], shutNo = [], row = (k) => S.held()[k];
await S.go('post', { ...SHUT, 'telemetry.forwardToken': '', 'browser.headed': false }, PAGE);
for (const [k, v] of Object.entries(OPEN)) for (const [n, h] of Object.entries(OTHERS)) for (const [m, b] of [['patch', { [k]: v, 'browser.headed': true }], ['post', { ...S.held(), [k]: v }]]) {
  const r = await S.go(m, b, h); if (r.status !== 403 || r.code !== 'human_only' || !r.error.startsWith(`Setting ${k} is pressed by the person`) || S.held()['browser.headed'] !== false || row(k) !== (k === 'telemetry.forwardToken' ? '' : SHUT[k])) bad.push(`${m} ${k}, ${n}: ${JSON.stringify(r)}`); }
{ const { 'agentd.autoGraduate': off_, ...left } = S.held(), r = await S.go('post', left, HERE); if (r.code !== 'human_only' || row('agentd.autoGraduate') !== false) bad.push(`the whole file without its «off»: ${JSON.stringify(r)}`); }
ok(bad.length === 0, `④ each of the ${Object.keys(OPEN).length} rows, by PATCH and by the whole file, is refused to each of the callers by its name, and nothing of that write is kept`, bad);
{ const r = await S.go('patch', { 'browser.headed': true }, HERE), same = await S.go('post', { ...S.held() }, HERE); if (r.status !== 200 || same.status !== 200 || row('browser.headed') !== true) shutNo.push(`another row: ${JSON.stringify([r, same])}`); }
{ const r = await S.go('patch', OPEN, PAGE); if (r.status !== 200 || !Object.entries(OPEN).every(([k, v]) => row(k) === v)) shutNo.push(`this page's press: ${JSON.stringify([r, S.held()])}`); const s = await S.go('patch', SHUT, HERE); if (s.status !== 200 || rowsOpened({}, { ...S.held(), 'agentd.autoGraduate': false }).length || row('agentd.autoGraduate') !== false) shutNo.push(`off and blank by a script: ${JSON.stringify([s, S.held()])}`); }
ok(shutNo.length === 0, '④ …this page writes them all; off and blank, the same again and any other row are a script\'s as before', shutNo);
{ const src = fs.readFileSync(path.join(ROOT, 'src/routes/persistence.js'), 'utf8'), MJ = mutantCopies('own-press', ROOT), red = [];
  for (const [m, name] of [['patch', 'merged'], ['post', 'data']]) { const R = doorOf(MJ.load('src/routes/persistence.js', anchored(src, `    if (!require('../server/own-press.js').ownPressRows(req, res, nextSettings(), ${name})) return;\n`, '', `the settings door, ${m}`), `no-rows-${m}`)), r = await R.go(m, OPEN, HERE); if (r.status !== 200 || R.held()['agentd.publicUrl'] !== OPEN['agentd.publicUrl']) red.push(`${m}: ${JSON.stringify(r)}`); }
  ok(red.length === 0, 'RED: the line out of the settings door, either road: the rows are written for a script', red); }
report();
