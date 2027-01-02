#!/usr/bin/env node
// WHO ASKS WHETHER A SIGN-IN IS ON (row B-bc56): the table of scripts/sign-in-asks.mjs, held against the code and played.
//   ① every place of the hub that asks the word for a password or single sign-on is in the table, and every row still stands in the code as it is written there
//      RED: a new place, by each name the word goes by; a place of the table that asks something else now; one that was moved to the strict word, moved back
//   ② no row lets in by a code alone what it was not meant to, but by a ruling that it names
//   ③ THE ROWS PLAYED: the real modules, handed what server.js hands them, on a hub where nobody signs in, where a code alone is asked, and where a password is set:
//      a public address · this VibeSpace's own port under Ports · a linked VibeSpace · the door of the editor · the pace of the person's sends · a lock of the vault · who the book of decisions names
//      RED: each of the strict ones by the other word
// in-process; loopback servers of its own; a stand-in for the relay.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { stripComments } from './reach-model.mjs';
import { ROWS, IS, judge } from './sign-in-asks.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(path.join(REPO, 'package.json')), express = require('express');
const { ok, report } = checker(), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), M = mutantCopies('sign-in-asks', REPO);
const T = scratch('sign-in-asks'); let n = 0; const freshDir = () => { const d = path.join(T, `d${++n}`, 'data'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const quiet = { log() { }, warn() { }, error() { }, info() { } }; for (const k of ['log', 'warn', 'error']) { const was = console[k]; console[k] = (...a) => { const l = a.map(String).join(' '); if (/^\s*[✓✗①②③]|ALL PASS|FAILED|^\s+[[{"]/.test(l)) was(...a); }; }

console.log('① the table and the code');
const codeOf = (text) => stripComments(text).replace(/[ \t]+$/gm, '');
/** …the ones that say the word at all: the rest has nothing to be read for */
const files = new Map(['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => `src/${f.split(path.sep).join('/')}`).filter((f) => f.endsWith('.js') && !f.startsWith('src/lib/')).sort()].map((f) => [f, read(f)]).filter(([, text]) => /nabled|guarded/.test(text)).map(([f, text]) => [f, codeOf(text)]));
{
  const j = judge(files);
  ok(j.loose.length === 0, `① every place that asks it is in the table (${ROWS.length} rows, ${new Set(ROWS.map((r) => r.file)).size} files; the word stands in the code ${j.asked} times). A new one: decide which of the two words it means, then write its row in scripts/sign-in-asks.mjs`, j.loose);
  ok(j.gone.length === 0 && j.asked > 80, '① every row stands in the code as it is written, as often as it says', j.gone);
  const planted = (file, text) => judge(new Map([[file, codeOf(text)]]), ROWS.filter((r) => r.file === file)), F = 'src/routes/a-new-door.js', NEW = [
    'if (!req.app.locals.authEnabled) return open(req, res);', 'const signedIn = () => deps.auth.enabled;', 'if (auth?.enabled) next();', 'const { enabled } = auth;', "if (auth['enabled']) next();", 'if (!getAuth().enabled) next();', 'const { passwordEnabled: p } = this.auth;',
    'if (app.locals.ssoEnabled || ctx.authEnabled()) next();'];
  const seen = NEW.map((l) => planted(F, `${l}\n`).loose.length);
  ok(seen.every((x) => x >= 1) && planted(F, "// authEnabled, as it was\nif (plugin.enabled && rule.enabled) next();\n").loose.length === 0, '① RED: a new place that asks it, by each name the word goes by; what else is called «enabled» is none', seen);
  const home = planted('src/auth.js', `${read('src/auth.js')}\nconst peek = function () { return this.enabled; };\n`).loose;
  ok(home.length === 1 && home[0].startsWith('src/auth.js:'), '① RED: one more in the word\'s own home', home);
  const turned = (file, a, b) => { const j2 = planted(file, anchored(read(file), a, b, 'a place of the table asks something else')); return [j2.gone.length, j2.loose.length]; };
  const back = turned('src/routes/editor.js', 'app.locals.guarded', 'app.locals.authEnabled'), moved = turned('src/server/instance-url.js', '    if (!authEnabled()) throw noSignIn();\n    if (!plugins)', '    if (!plugins)'), other = turned('server.js', 'signIn: () => auth.guarded', 'signIn: () => auth.enabled');
  ok(J([back, moved, other]) === J([[1, 1], [1, 0], [1, 1]]), '① RED: the strict word turned into the other one; a question taken out; the word that is handed on changed', [back, moved, other]);
}

console.log('② what a code alone opens');
{
  const bad = ROWS.filter((r) => !IS.includes(r.is) || !r.alone || (r.is === 'looser' && !/\br\d{4,}\b/.test(r.alone)) || (r.asks === 'guarded') !== /\bguarded\b/.test(r.text)).map((r) => `${r.file}: ${r.text.slice(0, 80)}`);
  ok(bad.length === 0 && ROWS.filter((r) => r.is === 'looser').length === 1, '② every row says what it does there, and which word it asks; the one that lets more in names its ruling', bad);
}

console.log('③ the rows played');
const { Auth } = require('./src/auth.js'), SERVER = read('server.js');
/** what server.js hands to the one that `head` names, read out of its own line */
const handed = (head, name) => { const at = SERVER.indexOf(head), line = at < 0 ? '' : SERVER.slice(at).split('\n').slice(0, 6).join('\n'), m = new RegExp(`\\b${name}: (\\(\\) => [^,]+),`).exec(line); if (!m) throw new Error(`server.js hands no ${name} to ${head}`); return (auth) => new Function('auth', `return (${m[1]});`)(auth); };
const SEEN = { seen: 'new', mode: null, throwaway: false, host: '127.0.0.1', way: () => ({}) };
const hubs = {}; for (const [k, first, pw] of [['nobody signs in', null, false], ['a code alone', SEEN, false], ['a password', null, true]]) { const dir = freshDir(), auth = new Auth(dir, first ? { first } : {}); auth.ensurePassword(); auth.port = 3456; if (pw) auth.setPassword('four-made-up-words'); hubs[k] = { auth, dir }; }
const over = async (f) => { const out = []; for (const h of Object.values(hubs)) out.push(await f(h.auth, h)); return J(out); };
ok(await over((a) => [a.enabled, a.guarded, a.asksCode]) === J([[false, false, false], [false, true, true], [true, true, false]]), '③ the three hubs: nobody signs in, a code alone, a password');
const LH = (port, host = 'localhost') => `http://${host}:${port}`, HERE = LH(3456).slice(7);   // (an address with a port, never spelled whole: test-architecture §81)
const up = async (app) => { const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); return { at: LH(srv.address().port, '127.0.0.1'), close: () => new Promise((r) => { srv.closeAllConnections?.(); srv.close(r); }) }; };
const serve = async (app, fn) => { const H = await up(app); try { return await fn(H.at); } finally { await H.close(); } };
const post = async (url, body = {}, headers = {}) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: J(body) }); return { status: r.status, j: await r.json().catch(() => null) }; };
{
  const IU = 'src/server/instance-url.js', HEAD = "require('./src/server/instance-url.js').create(", stands = { desired: true, url: 'https://box.relay.example/', sub: 'box', at: 1 };
  const store = () => { const items = []; return { items, idsWhere: (f) => items.filter(f).map((i) => i.id), setStatus: (id, st) => { items.find((i) => i.id === id).status = st; }, markEnded: () => { }, add: (sessionKey, o) => { items.push({ id: `i${items.length}`, sessionKey, status: 'open', ...o }); } }; };
  const address = async (mod, auth) => {
    const calls = [], plugins = { relayStatus: () => ({ configured: true }), frpPublish: async () => { calls.push('up'); return { url: 'https://box.relay.example/', subdomain: 'box', proto: 'http' }; }, frpUnpublish: async () => { }, setSelfDialSub() { } }, dir = freshDir(), todos = store();
    fs.writeFileSync(path.join(dir, 'instance-url.json'), J(stands)); const env = { dataDir: dir, port: 3456, plugins, serverSetting: () => null, authEnabled: handed(HEAD, 'authEnabled')(auth), asksCode: handed(HEAD, 'asksCode')(auth), todos: () => todos, log: () => { } };
    const iu = mod.create(env), press = await iu.publish({}).then(() => 'published', (e) => e.code), pair = await iu.ensurePublished().then(() => 'handed out', (e) => e.code), left = !!iu.leaveOut(); iu.noteOpen(); iu.noteOpen();
    const st = iu.status(), notes = todos.items.filter((i) => i.status === 'open').map((i) => i.itemKey); iu.stop(); return [press, pair, left, st.open, notes, calls.length];
  };
  const now = await over((a) => address(require(`./${IU}`), a)), NO = 'publish_no_sign_in';
  ok(now === J([[NO, NO, true, true, ['public-address-no-sign-in'], 0], [NO, NO, true, 'code', ['public-address-code-alone'], 0], ['published', 'handed out', false, false, [], 1]]), '③ a public address: none is made, handed out or brought up with the relay where a code alone is asked; one that stands from before is said, once, in words of its own', now);
  const red = await address(M.load(IU, anchored(read(IU), '    if (!authEnabled()) throw noSignIn();\n    if (!plugins)', '    if (!authEnabled() && !asksCode()) throw noSignIn();\n    if (!plugins)', 'a code is taken for a sign-in'), 'address-by-code'), hubs['a code alone'].auth);
  ok(red[0] === 'published', '③ RED: a code taken for a sign-in puts this VibeSpace at a public address', red);
  // the item follows the word: nobody signs in → a code from now on → a password
  const t = store(), a = { enabled: false, asksCode: false }, dir = freshDir(); fs.writeFileSync(path.join(dir, 'instance-url.json'), J(stands)); const iu = require(`./${IU}`).create({ dataDir: dir, port: 3456, plugins: null, serverSetting: () => null, authEnabled: () => a.enabled, asksCode: () => a.asksCode, todos: () => t, log: () => { } }), up = () => t.items.filter((i) => i.status === 'open').map((i) => i.itemKey).join(), steps = [];
  for (const s of [{}, { asksCode: true }, { enabled: true, asksCode: false }]) { Object.assign(a, s); iu.signInMoved(); steps.push(up()); } iu.stop();
  ok(J(steps) === J(['public-address-no-sign-in', 'public-address-code-alone', '']), '③ …and its item goes along: the other words from the code on, none once a password is set', steps);
}
{
  const PF = 'src/port-forward.js', HEAD = 'authEnabled: () => auth.enabled && !auth.signInUnread', port = async (auth) => { const { PortForwardManager } = require(`./${PF}`), calls = [], hub = { id: 'pf-1', hostId: '__local__', remotePort: 3456, localPort: 3456, publicUrl: 'https://p.relay.example/', publicName: 'p', state: 'active' };
    const pf = new PortForwardManager({ hosts: { list: () => [], get: () => null }, dataDir: freshDir(), broadcast: () => { }, log: () => { }, hubPort: 3456, authEnabled: handed(HEAD, 'authEnabled')(auth), asksCode: handed(HEAD, 'asksCode')(auth), plugins: { frpPublish: async () => { calls.push('up'); return { url: 'https://p.relay.example/', subdomain: 'p', proto: 'http' }; }, frpUnpublish: async () => { } } });
    pf._state.forwards.push(hub); const open = pf.list()[0].hubOpen, said = await Promise.resolve().then(() => pf.publish('pf-1', {})).then(() => 'published', (e) => e.code); return [open, said, calls.length]; };
  const now = await over(port); ok(now === J([[true, 'publish_no_sign_in', 0], ['code', 'publish_no_sign_in', 0], [false, 'published', 1]]), '③ this VibeSpace\'s own port under Ports: the same, and its row says which of the two it is', now);
}
{
  const PL = 'src/routes/peer-link.js', HEAD = "require('./src/routes/peer-link.js').create(", link = async (auth) => { const app = express(), engine = { held: () => null, mint: async () => ({ ok: true, code: 'made-up' }), list: () => [], linkOf: () => null, pair: async () => ({ ok: false, code: 'code_unknown' }) }; app.use(require(`./${PL}`).create({ engine, door: {}, keeper: () => null, authEnabled: handed(HEAD, 'authEnabled')(auth), log: quiet }).router);
    return serve(app, async (at) => [(await post(`${at}/api/peer-link/codes`)).status, (await (await fetch(`${at}/api/peer-link/links`)).json()).linkable, (await post(`${at}/api/peer-link/ask`)).j.code, (await post(`${at}/api/peer-link/pair`)).j.code]); };
  const now = await over(link), no = [403, false, 'open_instance', 'open_instance']; ok(now === J([no, no, [200, true, 'unauthorized', 'code_unknown']]), '③ another VibeSpace: no code for a link is made, none is offered, and a link from before is refused before its key is read', now);
}
{
  const ED = 'src/routes/editor.js', editor = async (mod, auth) => { const app = express(); app.use(express.json()); new Function('app', 'auth', SERVER.split('\n').filter((l) => /^ {2}Object\.defineProperty\(app\.locals, 'authEnabled'/.test(l) || /^ {2}Object\.defineProperty\(app\.locals, 'ssoEnabled'/.test(l)).join('\n'))(app, auth); app.locals.strangerName = () => null;
    (mod.registerEditorRoutes || mod)(app, { activeSessions: new Map([['s1', { agentToken: 'vsst_made-up-word' }]]), wss: { clients: new Set() }, WS_OPEN: 1, readSessionMeta: () => null, writeSessionMeta: () => { }, getRemoteFs: () => null });
    return serve(app, async (at) => [(await post(`${at}/api/editor/open`, { file: '/work/a', signal: '/work/b' })).status, (await post(`${at}/api/editor/open`, { file: '/work/a', signal: '/work/b' }, { authorization: 'Bearer vsst_made-up-word' })).status]); };
  const now = await over((a) => editor(require(`./${ED}`), a)); ok(now === J([[200, 200], [401, 200], [401, 200]]), '③ the door of the editor, which stands before the gate: a conversation\'s own word opens it, and where a code is asked nothing else does', now);
  const red = await editor(M.load(ED, anchored(read(ED), 'app.locals.guarded', 'app.locals.authEnabled', 'the door asks the password\'s word'), 'editor-by-password'), hubs['a code alone'].auth); ok(red[0] === 200, '③ RED: by the password\'s word it opens to whoever reaches it', red);
}
{
  const CR = 'src/routes/channels.js', HEAD = "authEnabled: () => auth.enabled, publicUrl: () => instanceUrl.url()", pace = async (auth) => { const C = require(`./${CR}`), got = [], ge = { pacerFor: (who) => `the pace of ${who}`, post: async (o) => { got.push(o.mayWake ?? null); return { ok: true }; }, create: async (o) => { got.push(o.mayWake ?? null); return { ok: true }; } };
    C.setup({ getEngine: () => null, getGroups: () => ge, authEnabled: handed(HEAD, 'authEnabled')(auth) }); const app = express(); app.use(express.json()); app.use(C.router); await serve(app, async (at) => { await post(`${at}/api/channel-groups`, { name: 'x', members: [] }); await post(`${at}/api/channel-groups/g1/post`, { text: 'x' }); }); return got.map((x) => (x ? 'paced' : 'free')); };
  const now = await over(pace); ok(now === J([['paced', 'paced'], ['paced', 'paced'], ['free', 'free']]), '③ what the person sends to a group: at an agent\'s pace where a code alone is asked, for an agent of this computer can read the code', now);
}
{
  const VH = require('./src/server/vault-hooks.js'), lock = (auth) => { let onLock = null; const vault = { onOpen() { }, onLock: (f) => { onLock = f; }, onUnlock() { }, onBlocked() { }, state: () => 'not_set_up' }, had = auth.issueToken('a browser'), closed = []; VH.wireVaultHooks({ vault, auth, wss: { clients: [{ close: (c) => closed.push(c) }] }, log: quiet }); onLock('door'); return [auth.requestAuthed({ headers: { cookie: `vs_token=${had}`, host: HERE }, socket: {} }), closed.length]; };
  const now = await over(lock); ok(now === J([[true, 0], [true, 0], [false, 1]]), '③ a lock of the vault signs out who came in by a password; where a code alone is asked the browsers stay', now);
}
{
  const WA = require('./src/server/who-acts.js'), HEAD = "require('./src/server/who-acts.js').wire(", who = (auth) => { WA.wire({ signIn: handed(HEAD, 'signIn')(auth), login: (h) => auth.loginOf(h) }); const t = auth.issueToken('Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0'), as = (headers) => { const a = WA.ofReq({ headers: { host: HERE, ...headers }, socket: {} }); return [a.kind, a.id === 'local' ? 'the page' : a.id ? 'its login' : null]; }; return [as({ cookie: `vs_token=${t}` }), as({ origin: LH(3456), 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors' })]; };
  const now = await over(who), [open, code, pass] = JSON.parse(now); ok(J(code) === J(pass) && code[0][0] === 'person' && code[0][1] === 'its login' && code[1][0] === 'unknown' && open[1][0] === 'person' && open[1][1] === 'the page', '③ the book of decisions: a browser that the code let in is named by its login, as with a password, and a request without one is nobody\'s', now);
}
report();
