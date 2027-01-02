#!/usr/bin/env node
// A VIBESPACE THAT HAS NO PASSWORD YET ASKS A BROWSER FOR A CODE AT ITS FIRST OPENING (row B-bc56; src/first-open.js, src/first-open-page.js, src/auth.js, src/interface/signin.js).
//   ① THE CODE: eight signs that nobody mistakes for one another, each as likely as any other; typed in either case, with or without its dash
//   ② WHO ASKS: a data folder that was never used; its own id keeps that from then on, so a lost record opens nothing, and a torn one asks. An older VibeSpace, a throwaway copy and one behind a gate of the person's own do not
//      RED: the folder's id says nothing of it
//   ③ THE GATE, the real Auth over a real server: no page, no read, no write, no socket without a login, from this computer by its own name as from any other; the doors with a secret of their own answer as before. The code gives a login: then
//      all of it. RED: the gate asks the password's word alone; the sockets' judge does; whoever comes from this computer by its own name is let in
//   ④ HOW MANY TRIES: five wrong ones and the address waits; fifty from anywhere and it is another code. RED: nobody counts them
//   ⑤ THE ADDRESS WITH THE CODE: the code stands behind the «#»; the page takes it out of the address before it does anything else, and no answer, no log line holds it
//   ⑥ A PASSWORD takes the code's place; taken away, another code is asked, and the one who took it away stays in. Only a browser that is in may set one. RED: anybody may
//   ⑦ EVERY OTHER BROWSER OUT: their logins and their live sockets end, this one stays, the code is another one. RED: the code stays
//   ⑧ AN OLDER ONE BEGINS TO ASK by the person's press
//   ⑨ WHAT THE START SAYS: the code on a person's own screen alone; a log gets the command that shows it. RED: a log gets the code
//   ⑩ THE COMMAND `vibespace code` over a made-up home, and the word of the install script's last line
//   ⑪ THE SECOND HOLDER of the sign-in, in its own process's form: the same answers
// in-process over loopback servers of its own; scratch folders.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { ok, report } = checker();
const M = mutantCopies('first-open', REPO), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const LH = (port, host = 'localhost') => `http://${host}:${port}`;   // (an address with a port, never spelled whole: test-architecture §81)
const T = scratch('first-open'); fs.mkdirSync(T, { recursive: true });
let nDir = 0; const freshDir = (...names) => { const d = path.join(T, `d${++nDir}`, 'data'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); for (const n of ['bin', 'sockets', 'session-meta', 'session-buffers', ...names]) fs.mkdirSync(path.join(d, n), { recursive: true }); return d; };
const AUTH = 'src/auth.js', FIRST = 'src/first-open.js', FO = require(path.join(REPO, FIRST)), LI = require(path.join(REPO, 'src/local-index.js')), { Auth } = require(path.join(REPO, AUTH)), express = require('express');
const file = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, FO.FILE), 'utf8')); } catch { return null; } };
const said = []; for (const k of ['log', 'warn', 'error']) { const was = console[k]; console[k] = (...a) => { const l = a.map(String).join(' '); if (/^\s*[✓✗①-⑳]|ALL PASS|FAILED/.test(l) || !/auth|first opening|code/i.test(l)) was(...a); else said.push(l); }; }

console.log('① the code');
{
  const all = Array.from({ length: 400 }, () => FO.mint()), seen = new Map(); for (const c of all) for (const x of c) seen.set(x, (seen.get(x) || 0) + 1);
  ok(all.every((c) => FO.codeOk(c)) && new Set(all).size === 400 && seen.size === FO.SIGNS.length && !/[01OIL]/.test(FO.SIGNS), '① eight signs each, no two alike among four hundred; every sign comes up, and none of them is 0, O, 1, I or L');
  const edge = [255, 254, 248, 247, 30, 0], bytes = (n) => Buffer.from(Array.from({ length: n }, (_, i) => edge[i % edge.length]));
  ok(FO.mint(bytes) === `${FO.SIGNS[247 % 31]}${FO.SIGNS[30]}${FO.SIGNS[0]}${FO.SIGNS[247 % 31]}${FO.SIGNS[30]}${FO.SIGNS[0]}${FO.SIGNS[247 % 31]}${FO.SIGNS[30]}`, '① a byte past the last whole round of signs is thrown away: no sign is likelier than another');
  const c = 'K7QM3XPD', yes = ['K7QM-3XPD', 'k7qm3xpd', ' k7qm 3xpd ', 'K7QM3XPD'], no = ['K7QM-3XPE', 'K7QM3XP', '', null, undefined, {}, 'K7QM3XPDD', ['K7QM3XP']];
  ok(yes.every((x) => FO.same(c, x)) && no.every((x) => !FO.same(c, x)) && !FO.same(null, '') && !FO.same('', ''), '① typed in small letters, with a blank, without its dash: the same code; one sign off, short, empty, or none at all: not');
  ok(FO.codeLinkOf(c, { port: 4567, host: '0.0.0.0' }) === `${LH(4567)}/code#K7QM-3XPD` && FO.codeLinkOf(c, { port: 4567, host: '192.0.2.7' }) === `${LH(4567, '192.0.2.7')}/code#K7QM-3XPD` && FO.codeLinkOf(c, { host: 'fd00::7' }) === `${LH(3456, '[fd00::7]')}/code#K7QM-3XPD`, '① the address that carries it names localhost, or the one address it listens on');
}

console.log('② who asks');
const begun = (dir, o = {}, F = FO) => { const f = F.create({ dir, write: (p, t) => fs.writeFileSync(p, t) }); f.begin(o); return f; };
{
  const used = freshDir(); fs.writeFileSync(path.join(used, 'layouts.json'), '{}'); const meta = freshDir(); fs.writeFileSync(path.join(meta, 'session-meta', 'a.json'), '{}');
  const laid = freshDir(); fs.writeFileSync(path.join(laid, FO.FILE), '{}'); fs.writeFileSync(path.join(laid, 'signin-start-new'), ''); const SW = require(path.join(REPO, 'src/signin-witness.js'));
  ok(FO.look(freshDir()) === 'new' && FO.look(path.join(T, 'nowhere')) === 'new' && FO.look(laid) === 'new' && FO.look(freshDir('lost+found', 'uploads')) === 'new' && FO.BEFORE.includes(SW.START_NEW), '② new: the folders that the install script makes, those of a fresh disk, none at all, and what a person or a script lays there first');
  ok(FO.look(used) === 'used' && FO.look(meta) === 'used' && FO.look('/proc/self/mem') === 'unread', '② used: any record of a start, or one conversation; a folder that cannot be listed is neither');
  ok(J([{}, { VIBESPACE_SIGNIN: ' Open ' }, { VIBESPACE_SIGNIN: 'code' }, { VIBESPACE_SIGNIN: 'required' }, { VIBESPACE_SIGNIN: 'off' }].map(FO.modeOf)) === J([null, 'open', 'code', null, null]), '② the environment says «open», «code», or nothing of it');
  const row = (o, dir = freshDir()) => { const f = begun(dir, o); return [f.asks, f.first, !!file(dir)].map(Number).join(''); };
  ok(J([row({ seen: 'new' }), row({ seen: 'used' }), row({ seen: 'used', id: { id: 'x' } }), row({ seen: 'used', id: { id: 'x', first: true } }), row({ seen: 'unread' }), row({ seen: 'unread', id: { id: 'x' } })]) === J(['111', '000', '000', '111', '110', '000']), '② a new folder asks, and so does one whose id says that it was new then; an older one does not; where nothing of it can be read a code is asked, and nothing is written for good');
  ok(J([row({ seen: 'new', throwaway: 'tmp' }), row({ seen: 'new', throwaway: 'tmp', mode: 'code' }), row({ seen: 'new', mode: 'open' }), row({ seen: 'used', mode: 'code' })]) === J(['000', '111', '011', '111']), '② a throwaway copy does not ask and keeps no record, but by the word «code»; behind a gate of the person\'s own nobody is asked, and the folder remembers that it was new');
  const d = freshDir(); begun(d, { seen: 'new' }).code(); const was = file(d).code, again = begun(d, { seen: 'used' });
  fs.writeFileSync(path.join(d, FO.FILE), '{"v":1,"asks":fal'); const torn = begun(d, { seen: 'used' }), c = torn.code();
  ok(again.code() === was && torn.asks && FO.codeOk(c) && c !== was, '② the next start has the same code; a torn record asks, with a code of its own');
}
/** ONE request → { status, loc, cookie, body, j } */
const ask = (H, method, p, { headers = {}, body = null, from = '127.0.0.1' } = {}) => new Promise((resolve) => {
  const b = body == null ? null : J(body), q = http.request({ host: '127.0.0.1', port: H.port, localAddress: from, method, path: p, agent: false, headers: { host: `localhost:${H.port}`, ...(b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {}), ...headers } }, (r) => {
    let d = ''; r.setEncoding('utf8'); r.on('data', (x) => { d += x; }); r.on('end', () => { let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: r.statusCode, loc: r.headers.location || null, cookie: [].concat(r.headers['set-cookie'] || []).map((x) => x.split(';')[0]).join('; ') || null, h: r.headers, body: d, j }); });
  });
  q.on('upgrade', (r, s) => { resolve({ status: 101, s }); }); q.on('error', (e) => resolve({ status: 0, code: e.code })); if (b) q.write(b); q.end();
});
const WS = { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', 'sec-websocket-version': '13' }, HTML = { accept: 'text/html' };
/** the hub's order: the gate before every route, the sockets by requestAuthed and kept by their login (server.js) */
const open = new Set();
async function hubOver(A, { dir = freshDir(), first = {}, clerk = null, witness = null } = {}) {
  const seen = FO.look(dir), auth = new A(dir, { clerk, witness, first: first && { seen, mode: null, throwaway: false, host: '0.0.0.0', way: () => FO.wayOf({}), ...first } }); auth.ensurePassword(); auth.port = 3456;
  const app = express(); app.use(auth.middleware()); auth.registerRoutes(app); app.get('/hook/x', (req, res) => res.json({ door: true })); app.use((req, res) => res.json({ served: req.path }));
  const held = new Set(), srv = http.createServer(app); srv.on('upgrade', (req, s) => { held.add(s); s.on('error', () => { }); s.on('close', () => held.delete(s)); if (!auth.requestAuthed(req)) { s.end('HTTP/1.1 401 Unauthorized\r\n\r\n'); return; } auth.holdSocket(req, s); s.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const H = { auth, dir, port: srv.address().port, close: () => new Promise((r) => { open.delete(H); for (const s of held) s.destroy(); srv.closeAllConnections?.(); srv.close(r); }) }; open.add(H); return H;
}
const MINE = { origin: 'x', 'sec-fetch-site': 'same-origin' }, post = (H, p, body, cookie = null, more = {}) => ask(H, 'POST', p, { body, headers: { ...MINE, ...(cookie ? { cookie } : {}) }, ...more });
/** a page, a read, a write, a socket → their answers in one line; `cookie`: with this login */
const walk = async (H, cookie = null, more = {}) => { const h = { ...MINE, ...(cookie ? { cookie } : {}), ...more }, a = [await ask(H, 'GET', '/', { headers: { ...h, ...HTML } }), await ask(H, 'GET', '/api/sessions', { headers: h }), await ask(H, 'POST', '/api/tasks', { headers: h, body: {} }), await ask(H, 'GET', '/ws', { headers: { ...h, ...WS } })]; a[3].s?.destroy(); return a.map((x) => (x.loc ? `${x.status}${x.loc}` : x.status)).join(' '); };
const OUT = '302/login 401 401 401', IN = '200 200 200 101';
const enter = async (H, code = H.auth.firstCode().code) => (await post(H, '/api/first-open', { code })).cookie;

console.log('③ the gate');
{
  const H = await hubOver(Auth), code = H.auth.firstCode().code, home = require('node:os').homedir();
  ok(H.auth.asksCode && H.auth.guarded && !H.auth.enabled && await walk(H) === OUT, '③ a new one, no password: this computer itself, by the name localhost and with no word of a proxy, opens no page, reads nothing, writes nothing, opens no socket', await walk(H));
  const far = { 'x-forwarded-for': '203.0.113.9' }, door = await ask(H, 'GET', '/hook/x'), wrong = await post(H, '/api/first-open', { code: 'AAAA-AAAA' }), cross = await post(H, '/api/first-open', { code }, null, { headers: { origin: 'https://other.example', 'sec-fetch-site': 'cross-site' } });
  ok(await walk(H, null, far) === OUT && door.j?.door === true && wrong.status === 401 && wrong.j.code === 'first-wrong' && !wrong.cookie && cross.status === 403 && !cross.cookie, '③ …nor anybody from elsewhere; a door with a secret of its own answers as before; a wrong code gives nothing, and the page of another site cannot even try');
  const right = await post(H, '/api/first-open', { code: code.toLowerCase().replace('-', ' ') }), C = right.cookie;
  ok(right.status === 200 && /^vs_token=[0-9a-f]{48}$/.test(C || '') && await walk(H, C) === IN && await walk(H) === OUT, '③ the right one gives this browser a login, as a password does: all of it; and nobody else', right.status);
  ok((await ask(H, 'GET', '/login', { headers: { cookie: C, ...HTML } })).loc === '/' && (await ask(H, 'GET', '/code', { headers: { cookie: C, ...HTML } })).loc === '/#', '③ a browser that is in goes from both pages to the front page, and a code left in the address goes with the move');
  await H.close();
  const next = await hubOver(Auth, { dir: H.dir });
  ok(next.auth.asksCode && next.auth.firstCode().code === code && await walk(next, C) === IN && await walk(next) === OUT, '③ after a restart: the same code, and the browser that was in is in');
  await next.close();
  const src = read(AUTH), G = 'if (!this.guarded) return true;\n', red1 = await hubOver(M.load(AUTH, anchored(src, "const guarded = this.guarded, other = ", 'const guarded = this.enabled, other = ', 'the gate asks the password\'s word alone'), 'gate-by-password').Auth);
  const red2 = await hubOver(M.load(AUTH, anchored(src, 'if (!this.guarded) return !this.strangerName(req);', 'if (!this.enabled) return !this.strangerName(req);', 'the sockets ask the password\'s word alone'), 'sockets-by-password').Auth);
  const red3 = await hubOver(M.load(AUTH, anchored(src, G, `${G}    if (this.asksCode) return true;\n`, 'whoever asks without a login is taken for this computer'), 'local-is-in').Auth);
  ok(await walk(red1) === '200 200 200 401' && await walk(red2) === '302/login 401 401 101' && await walk(red3) === IN, '③ RED: the gate by the password\'s word alone serves the page and the read; the sockets by it open; a judge that lets this computer in lets everybody in', [await walk(red1), await walk(red2), await walk(red3)]);
  for (const R of [red1, red2, red3]) await R.close();
  void home;
}

console.log('④ how many tries');
{
  const H = await hubOver(Auth), code = H.auth.firstCode().code, tries = []; for (let i = 0; i < 6; i++) tries.push((await post(H, '/api/first-open', { code: 'AAAA-AAA' + i })).status);
  const late = await post(H, '/api/first-open', { code }), other = await post(H, '/api/first-open', { code }, null, { from: '127.0.0.2' });
  ok(J(tries) === J([401, 401, 401, 401, 401, 429]) && late.status === 429 && late.j.code === 'too-many' && !late.cookie && other.status === 200, '④ five wrong ones, and this address waits a minute, with the right one too; another address does not', [tries, late.status, other.status]);
  let n = 0; for (let a = 3; a < 16; a++) for (let i = 0; i < 4; i++) { if (H.auth.firstCode().code !== code) break; n++; await post(H, '/api/first-open', { code: 'BBBB-BBBB' }, null, { from: `127.0.0.${a}` }); }
  const now = H.auth.firstCode().code, old = await post(H, '/api/first-open', { code }, null, { from: '127.0.0.99' }), fresh = await post(H, '/api/first-open', { code: now }, null, { from: '127.0.0.98' });
  ok(n === FO.WRONG_MAX && now !== code && file(H.dir).code === now.replace('-', '') && old.status === 401 && fresh.status === 200, '④ fifty wrong ones from anywhere since the last right one: it is another code, kept on disk, and the old one opens nothing', [n, now !== code, old.status, fresh.status]);
  await H.close();
  const lax = M.load(FIRST, anchored(read(FIRST), 'if (c && ++wrong >= WRONG_MAX)', 'if (false)', 'nobody counts the wrong ones'), 'no-count'), f = begun(freshDir(), { seen: 'new' }, lax), one = f.code(); for (let i = 0; i < 200; i++) f.takes('BBBB-BBBB');
  ok(f.code() === one, '④ RED: where nobody counts them, two hundred tries leave the code as it was');
}

console.log('⑤ the address with the code');
{
  const H = await hubOver(Auth), { code, link, cmd } = H.auth.firstCode(), at = new URL(link), langs = {}; for (const l of ['en', 'zh-CN', 'ja']) langs[l] = await ask(H, 'GET', '/code', { headers: { ...HTML, 'accept-language': l } });
  const page = langs.en, script = (page.body.match(/<script nonce="([^"]+)">([\s\S]*)<\/script>/) || [])[2] || '';
  ok(at.pathname === '/code' && at.search === '' && at.hash === `#${code}` && Object.values(langs).every((p) => p.status === 200 && !p.body.includes(code) && !p.body.includes(code.replace('-', ''))), '⑤ the code stands behind the «#», which no browser sends; the page itself does not hold it');
  const cut = script.indexOf('history.replaceState(null'), first = script.indexOf('fetch('); let parses = true; try { new Function(script); } catch { parses = false; }
  ok(cut > 0 && cut < first && cut < script.indexOf('localStorage') && parses && page.h['referrer-policy'] === 'no-referrer' && page.h['cache-control'] === 'no-store' && /frame-ancestors 'self'/.test(page.h['content-security-policy']), '⑤ its script takes the code out of the address before it does anything else; nothing of the page is kept or framed', [cut, first, parses]);
  ok(/requires an access code/.test(langs.en.body) && /To get the access code:/.test(langs.en.body) && /首次在此浏览器中打开 VibeSpace，需要输入访问码/.test(langs['zh-CN'].body) && /アクセスコードの入力が必要です/.test(langs.ja.body) && Object.values(langs).every((p) => p.body.replace(/<wbr>/g, '').includes(cmd)) && cmd === '~/.vibespace/local/bin/vibespace code', '⑤ in the language of the browser, with the command that shows the code');
  const login = await ask(H, 'GET', '/login', { headers: HTML }); ok(login.status === 200 && login.body.includes('id="code"') && !login.body.includes('id="sso"') && (await post(H, '/api/login', { password: '' })).status === 401, '⑤ the sign-in page\'s address shows the same page, and the password\'s road lets nobody in');
  const W = require(path.join(REPO, 'src/login-words.js')).LOGIN_WORDS, used = [...`${page.body}`.matchAll(/data-w(?:-ph|-title|-label)?="(first-[a-z-]+)"|w\('(first-[a-z-]+)'\)/g)].map((m) => m[1] || m[2]);
  ok(used.length > 12 && used.every((k) => W[k] && ['en', 'zh', 'ja'].every((l) => W[k][l])) && FO.wayOf({ container: true }).cmd === 'docker exec NAME sh -c "~/.vibespace/local/bin/vibespace code"' && ['terminal', 'service', 'container', 'folder'].every((h) => W[`first-where-${h}`]), '⑤ every word the page asks for is there in three languages, and so is the sentence for each way it was installed', used.filter((k) => !W[k]));
  await H.close();
  ok(said.every((l) => !l.includes(code) && !l.includes(code.replace('-', ''))), '⑤ and no line of the journal holds the code', said.filter((l) => l.includes(code)));
}

{
  const { openAddresses } = require(path.join(REPO, 'src/open-address.js')), IF = (o) => Object.fromEntries(Object.entries(o).map(([n, a]) => [n, [{ address: a, family: 'IPv4', internal: n === 'lo' }]])), names = { hostname: 'box-7', port: 4567, bind: '0.0.0.0' }, at = (o) => J(openAddresses({ ...names, ...o }).map((x) => `${x.kind} ${x.base}`));
  const own = IF({ lo: '127.0.0.1', docker0: '172.17.0.1', 'br-1a2b': '172.18.0.1', eth0: '192.168.1.20', tailscale0: '100.101.102.103' });
  ok(at({ origin: LH(4567), interfaces: own }) === J([`lan ${LH(4567, '192.168.1.20')}`, `tailscale ${LH(4567, '100.101.102.103')}`]), '⑤ for another computer: the address of the house\'s network and that of the tailnet, never localhost, never a network of containers', at({ origin: LH(4567), interfaces: own }));
  ok(at({ origin: 'https://vs.site.example', interfaces: own }) === J(['origin https://vs.site.example']) && at({ origin: LH(4567), relay: 'https://box.relay.example', interfaces: own }) === J(['relay https://box.relay.example']), '⑤ …where this page came by an address of its own, or one is published: that one alone');
  ok(at({ origin: LH(4567), interfaces: IF({ lo: '127.0.0.1', docker0: '172.17.0.1' }) }) === J([`hostname ${LH(4567, 'box-7')}`]) && at({ origin: LH(4567), interfaces: own, bind: '127.0.0.1', hostname: 'box-7' }) === '[]', '⑤ …none of them: the machine\'s name; and none at all where it listens for this computer alone', [at({ origin: LH(4567), interfaces: {} }), at({ origin: LH(4567), interfaces: own, bind: '127.0.0.1' })]);
}

console.log('⑥ a password');
{
  const H = await hubOver(Auth), code = H.auth.firstCode().code, A = await enter(H), B = await enter(H), nobody = await post(H, '/api/auth/set-password', { newPassword: 'of-a-stranger' });
  ok(nobody.status === 401 && H.auth.asksCode, '⑥ whoever is not in sets no password', nobody.status);
  const set = await post(H, '/api/auth/set-password', { newPassword: 'four-words-of-mine' }, A), A2 = set.cookie, late = await post(H, '/api/first-open', { code }, null, { from: '127.0.0.5' });
  ok(set.status === 200 && H.auth.enabled && !H.auth.asksCode && file(H.dir).code === null && late.status === 409 && late.j.code === 'first-over' && !late.cookie && await walk(H, A2) === IN && await walk(H, B) === OUT, '⑥ one who is in sets it: the code opens nothing from then on, the setter stays, every other browser is out', [set.status, late.status]);
  ok(/id="pw"/.test((await ask(H, 'GET', '/login', { headers: HTML })).body) && (await ask(H, 'GET', '/code', { headers: HTML })).loc === '/#' && !H.auth.firstCode() && H.auth.firstWords({ tty: true }) === null, '⑥ the page asks for the password, the code\'s own page leads to it, and the start says nothing of a code');
  const L = await post(H, '/api/login', { password: 'four-words-of-mine' }, null, { from: '127.0.0.6' }), sock = await ask(H, 'GET', '/ws', { headers: { ...MINE, cookie: A2, ...WS } }), gone = await ask(H, 'GET', '/ws', { headers: { ...MINE, cookie: L.cookie, ...WS } });
  const ends = new Promise((r) => { gone.s.on('close', () => r('closed')); gone.s.on('end', () => r('closed')); gone.s.resume(); setTimeout(() => r('open'), 1500).unref(); });
  const off = await post(H, '/api/auth/set-password', { current: 'four-words-of-mine', remove: true }, A2), A3 = off.cookie, now = H.auth.firstCode();
  ok(off.status === 200 && off.j.asksCode === true && H.auth.asksCode && now && now.code !== code && await walk(H, A3) === IN && await walk(H, L.cookie) === OUT && await walk(H) === OUT && await ends === 'closed' && !sock.s.destroyed, '⑥ taken away again: another code is asked, the one who took it away stays in with the live page, every other browser is out with its own', [off.status, await walk(H, A3), await walk(H, L.cookie), await ends]);
  sock.s.destroy(); await H.close();
  const R = await hubOver(M.load(AUTH, anchored(read(AUTH), 'if (this.guarded && !this.passwordEnabled && !this.requestAuthed(req)) return res.status(401)', 'if (this.enabled && !this.passwordEnabled && !this.requestAuthed(req)) return res.status(401)', 'the route asks no login'), 'set-by-anybody').Auth), mid = R.auth; mid.middleware = () => (q, r, n) => n();
  const bare = express(); mid.registerRoutes(bare); const srv = http.createServer(bare); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const took = await post({ port: srv.address().port }, '/api/auth/set-password', { newPassword: 'of-a-stranger' }); srv.closeAllConnections?.(); srv.close(); await R.close();
  ok(took.status === 200, '⑥ RED: a route that leans on the gate alone lets a stranger set it, where the gate is not before it', took.status);
  const sso = await hubOver(Auth, { clerk: { enabled: true, frontendApi: 'x.example', publishableKey: 'pk' } }); ok(!sso.auth.asksCode && sso.auth.enabled && sso.auth.firstWords({ tty: true }) === null && (await post(sso, '/api/first-open', { code: 'AAAA-AAAA' })).status === 409 && file(sso.dir).asks === true, '⑥ under single sign-on no code is asked; the folder remembers that it was new'); await sso.close();
  const env = process.env.VIBESPACE_PASSWORD; process.env.VIBESPACE_PASSWORD = 'from-the-environment'; const P = await hubOver(Auth); if (env === undefined) delete process.env.VIBESPACE_PASSWORD; else process.env.VIBESPACE_PASSWORD = env;
  ok(P.auth.enabled && !P.auth.asksCode && await walk(P) === OUT && (await post(P, '/api/first-open', { code: 'AAAA-AAAA' })).status === 409, '⑥ a password that the start brings with it: no code is asked'); await P.close();
}

console.log('⑦ every other browser out');
{
  const over = async (A) => {
    const H = await hubOver(A), code = H.auth.firstCode().code, A1 = await enter(H), B1 = await enter(H), mine = await ask(H, 'GET', '/ws', { headers: { ...MINE, cookie: A1, ...WS } }), its = await ask(H, 'GET', '/ws', { headers: { ...MINE, cookie: B1, ...WS } });
    const ends = new Promise((r) => { its.s.on('close', () => r('closed')); its.s.on('end', () => r('closed')); its.s.resume(); setTimeout(() => r('open'), 1500).unref(); });
    const no = await post(H, '/api/auth/end-others', {}), out = await post(H, '/api/auth/end-others', {}, A1), r = [no.status, out.status, out.j.ended, await walk(H, A1), await walk(H, B1), await ends, mine.s.destroyed ? 'gone' : 'stays', out.j.code !== code && out.j.code === H.auth.firstCode().code ? 'another code' : 'the same code'];
    mine.s.destroy(); await H.close(); return J(r);
  };
  const now = await over(Auth); ok(now === J([401, 200, 1, IN, OUT, 'closed', 'stays', 'another code']), '⑦ one press: the other browser is out with its live page, this one stays, the code is another one; a stranger cannot press it', now);
  const red = await over(M.load(AUTH, anchored(read(AUTH), 'if (this.asksCode) this._first.renew();', '', 'the code stays'), 'code-stays').Auth); ok(red.endsWith('"the same code"]'), '⑦ RED: with the code that they know they come back', red);
}

console.log('⑧ an older one begins to ask');
{
  const d = freshDir(); fs.writeFileSync(path.join(d, 'layouts.json'), '{}'); const H = await hubOver(Auth, { dir: d });
  ok(!H.auth.guarded && await walk(H) === IN && H.auth.openFromBefore && (await ask(H, 'GET', '/login', { headers: HTML })).loc === '/' && (await ask(H, 'GET', '/api/auth/first-code', { headers: MINE })).j.mayAsk === true && file(d) === null, '⑧ one from before, without a password: as it was, and it may begin to ask', await walk(H));
  ok((await post(H, '/api/auth/end-others', {})).status === 409, '⑧ …and has no login to end');
  const on = await post(H, '/api/auth/ask-code', {}), C = on.cookie, shown = await ask(H, 'GET', '/api/auth/first-code', { headers: { ...MINE, cookie: C } });
  ok(on.status === 200 && on.j.code === H.auth.firstCode().code && await walk(H, C) === IN && await walk(H) === OUT && shown.j.asked === true && J(shown.j.at) === '[]' && shown.j.code === on.j.code && (await ask(H, 'GET', '/api/auth/first-code', { headers: MINE })).status === 401, '⑧ one press: this browser stays in and is shown the code, every other one is asked for it; whoever is not in does not see it');
  const livePage = async (A, act) => { const d3 = freshDir(); fs.writeFileSync(path.join(d3, 'layouts.json'), '{}'); const X = await hubOver(A, { dir: d3 }), p = await ask(X, 'GET', '/ws', { headers: { ...MINE, ...WS } }), ends = new Promise((r) => { p.s.on('close', () => r('ended')); p.s.on('end', () => r('ended')); p.s.resume(); setTimeout(() => r('open'), 1500).unref(); }); const was = p.status; await act(X); const r = `${was} ${await ends}`; p.s.destroy(); await X.close(); return r; };
  const byCode = (X) => post(X, '/api/auth/ask-code', {}), byWord = (X) => post(X, '/api/auth/set-password', { newPassword: 'four-words' }), lives = [await livePage(Auth, byCode), await livePage(Auth, byWord), await livePage(Auth, () => 0)];
  const red8 = await livePage(M.load(AUTH, anchored(read(AUTH), 'this.sockets.keepOpen(socket); return false; }', '; return false; }', 'an open page is not kept'), 'open-page-stays').Auth, byCode);
  ok(J(lives) === J(['101 ended', '101 ended', '101 open']) && red8 === '101 open', '⑧ a page that was open before ends with the first code, and with the first password; where neither comes it stays. RED: nobody kept it, and it stays open', [lives, red8]);
  await H.close(); const N = await hubOver(Auth, { dir: d }); ok(N.auth.asksCode && await walk(N) === OUT, '⑧ and so after a restart'); await N.close();
  {
    // …and is told of it once, in For you
    const NT = require(path.join(REPO, 'src/server/first-open-notice.js')), store = () => { const items = []; return { items, held: false, forSession: () => items, isHeldUnread() { return this.held; }, whenRead(fn) { this.later = fn; }, add: (k, it) => { items.push({ id: `i${items.length}`, status: 'open', ...it }); return items[items.length - 1]; }, setStatus: (i, st, by) => { Object.assign(items.find((x) => x.id === i), { status: st, by }); } }; };
    const d2 = freshDir(); fs.writeFileSync(path.join(d2, 'layouts.json'), '{}'); const S = store(), one = await hubOver(Auth, { dir: d2 }), look = NT.create({ auth: one.auth, todos: () => S }); S.held = true; look(); const waits = S.items.length === 0 && typeof S.later === 'function'; S.held = false; S.later(); look();
    await one.close(); const two = await hubOver(Auth, { dir: d2 }); S.items[0].status = 'done'; NT.create({ auth: two.auth, todos: () => S })(); const once = S.items.length, still = two.auth.guarded; S.items[0].status = 'open'; await post(two, '/api/auth/ask-code', {}); NT.create({ auth: two.auth, todos: () => S })();
    ok(waits && once === 1 && !still && S.items[0].action.type === 'no-sign-in' && /^No password is set/.test(S.items[0].text) && S.items[0].status === 'done' && S.items[0].by === 'system', '⑧ it is told so once, in For you, and not again at the next start; the item goes by itself once a browser needs a login here', [waits, once, still, S.items[0].status]); await two.close();
    // …in the language of the page: what the real store keeps of the item is the whole sentence, for it is the key of the translation (a longer one is cut there, and the page shows English)
    const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js')), told = async (src, tag) => { const MOD = src ? M.load('src/server/first-open-notice.js', src, tag) : NT, dir = freshDir(), real = new UserTodoManager({ dataDir: dir, onChange: () => { } }); MOD.create({ auth: { guarded: false, openFromBefore: true, firstTold: false, firstTells() { } }, todos: () => real })(); const it = real.forSession([MOD.ITEM_KEY])[0], keys = [it.i18n.text.key, ...it.i18n.detail.map((l) => l.key)]; return [keys.every((k) => ['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`${J(k)}: `))), keys[1] === MOD.DETAIL]; };
    const whole = await told(null), cutOff = await told(anchored(read('src/server/first-open-notice.js'), 'still opens without a password.', `still opens without a password, as it did before this version came.${' '.repeat(40)}`, 'a sentence over the bound'), 'too-long'); ok(J(whole) === J([true, true]) && J(cutOff) === J([false, false]), '⑧ the item is kept whole, so each language has it; RED: a longer sentence is cut, and no language has it', [whole, cutOff]);
    const N2 = store(), fresh = await hubOver(Auth); NT.create({ auth: fresh.auth, todos: () => N2 })(); const T2 = store(), tmp = await hubOver(Auth, { first: { throwaway: 'tmp' } }); NT.create({ auth: tmp.auth, todos: () => T2 })(); const P2 = store(), open2 = await hubOver(Auth, { first: { mode: 'open' } }); NT.create({ auth: open2.auth, todos: () => P2 })();
    ok(!N2.items.length && !T2.items.length && !P2.items.length, '⑧ a new one, a throwaway copy and one behind a gate of the person\'s own are told nothing'); for (const X of [fresh, tmp, open2]) await X.close();
  }
  const O = await hubOver(Auth, { first: { mode: 'open' } }); ok(!O.auth.guarded && await walk(O) === IN && /Whoever reaches this port can run commands on this computer/.test(O.auth.firstWords()) && (await post(O, '/api/auth/ask-code', {})).status === 409, '⑧ behind a gate of the person\'s own nobody is asked, and the start says what that means'); await O.close();
  const back = await hubOver(Auth, { dir: O.dir }); ok(back.auth.asksCode && await walk(back) === OUT, '⑧ that word taken out of the environment: it asks, for it was new then'); await back.close();
}
{
  // the folder's own id remembers it, whatever became of the record
  const home = path.join(T, 'home'); fs.mkdirSync(home, { recursive: true }); const wit = { env: {}, throwaway: false, home, uid: process.getuid(), mountinfo: '', varTmp: path.join(T, 'var-tmp') }; fs.mkdirSync(wit.varTmp, { recursive: true });
  const two = async (A) => { const d = freshDir(), H = await hubOver(A, { dir: d, witness: wit }); await H.close(); const id = JSON.parse(fs.readFileSync(path.join(d, 'instance.json'), 'utf8')); fs.rmSync(path.join(d, FO.FILE)); const N = await hubOver(A, { dir: d, witness: wit }), r = [id.first || 0, Number(N.auth.asksCode), await walk(N)]; await N.close(); return J(r); };
  const now = await two(Auth), red = await two(M.load(AUTH, read(AUTH).split('{ first: !!this._first && this._first.first }').join('{ first: false }'), 'id-says-nothing', { same: true }).Auth);
  ok(now === J([1, 1, OUT]), '② the folder\'s own id says for good that it was new with the codes: its record lost, a code is asked all the same', now); ok(red === J([0, 0, IN]), '② RED: an id that says nothing of it: the record lost, everything is open', red);
}

console.log('⑨ what the start says');
{
  const H = await hubOver(Auth), { code, link } = H.auth.firstCode(), screen = H.auth.firstWords({ tty: true }), log = H.auth.firstWords({ tty: false });
  ok(screen.includes(link) && screen.includes(code) && screen.includes('vibespace code') && !log.includes(code) && !log.includes('#') && log.includes('~/.vibespace/local/bin/vibespace code'), '⑨ on a person\'s own screen: the address with the code, and the code; in a log: the command that shows it', [screen, log]);
  const red = M.load(FIRST, anchored(read(FIRST), '  if (!tty) return ', '  if (false) return ', 'a log is taken for a screen'), 'log-has-code'); ok(red.startWords({ code: code.replace('-', ''), port: 1, tty: false, cmd: 'x' }).includes(code), '⑨ RED: a log that is taken for a screen gets the code');
  const out = []; H.auth.onFirst = FO.teller({ words: () => H.auth.firstWords({ tty: true }), out: (t) => out.push(t) }); H.auth.onFirst(); H.auth.onFirst(); const C = await enter(H); await post(H, '/api/auth/end-others', {}, C); const two = out.length, set = (await post(H, '/api/auth/set-password', { newPassword: 'four-words' }, C)).cookie; const still = out.length; await post(H, '/api/auth/set-password', { current: 'four-words', remove: true }, set);
  ok(two === 2 && still === 2 && out.length === 3 && new Set(out).size === 3 && out[2].includes(H.auth.firstCode().code), '⑨ said once at the start, and again when it is another code: after «every other browser out», and when the password goes', [two, still, out.length]);
  const S = read('server.js'); ok(/out: \(t\) => process\.stdout\.write\(t\)/.test(S) && S.indexOf('firstOpen.look(') < S.indexOf("require('./src/server/boot-trace.js').start(") && !/console\.[a-z]+\([^\n]{0,60}(?:firstCode|firstWords)\(/.test(S), '⑨ the start writes it to the screen itself, never by the road that is copied into a log file, and looks at the data folder before it writes there'); await H.close();
}

console.log('⑩ the command');
{
  const run = (bin, args, env) => new Promise((r) => execFile(process.execPath, [bin, ...args], { env: { PATH: process.env.PATH, ...env }, timeout: 20000 }, (e, so, se) => r({ rc: e ? e.code : 0, out: so, err: se })));
  const home = path.join(T, 'person'), d = freshDir(), place = path.join(home, '.vibespace', 'local'), BIN = path.join(place, 'bin'); fs.mkdirSync(BIN, { recursive: true, mode: 0o700 });
  fs.copyFileSync(path.join(REPO, 'data/bin/vibespace'), path.join(BIN, 'vibespace')); fs.copyFileSync(path.join(REPO, 'src/local-index.js'), path.join(BIN, 'vibespace-local-index.js'));
  const env = { HOME: home, XDG_RUNTIME_DIR: '' }, cmd = path.join(BIN, 'vibespace'), none = await run(cmd, ['code'], env); ok(none.rc === 1 && /no VibeSpace has run on this computer/.test(none.err), '⑩ where none has run it says so', none);
  fs.writeFileSync(path.join(place, LI.indexFileOf('0123456789ab')), J(LI.docOf({ hub: { root: path.dirname(d), port: 4567, host: '0.0.0.0', dataDir: d, pid: 1 }, rows: [], now: Date.now() })));
  const f = begun(d, { seen: 'new' }), c = f.code(), got = await run(cmd, ['code'], env), js = await run(cmd, ['code', '--json'], env);
  ok(got.rc === 0 && got.out.includes(`${LH(4567)}/code#${FO.codeShown(c)}`) && got.out.includes(`\n  ${FO.codeShown(c)}`) && JSON.parse(js.out)[0].code === FO.codeShown(c), '⑩ the code and the address that carries it, by the port the hub has', got);
  f.drop(); const off = await run(cmd, ['code'], env), agent = await run(cmd, ['code'], { ...env, VIBESPACE_SESSION_TOKEN: 'x' }); ok(off.rc === 0 && /No access code is required here now/.test(off.out) && agent.rc === 2 && !agent.out, '⑩ while a password is on it says that none is asked; inside an agent\'s conversation it refuses', [off, agent]);
  fs.writeFileSync(path.join(d, FO.FILE), 'torn'); const torn = await run(cmd, ['code'], env); ok(torn.rc === 1 && /cannot be read/.test(torn.out), '⑩ a record that cannot be read is told so', torn);
}

{
  const d = freshDir(), link = FO.beforeStart(d, { port: 4567 }), again = FO.beforeStart(d, { port: 4567 }), H = await hubOver(Auth, { dir: d });
  const old = freshDir(); fs.writeFileSync(path.join(old, 'layouts.json'), '{}'); const pw = freshDir(); fs.writeFileSync(path.join(pw, 'auth.json'), J({ passwordHash: 'x', salt: 'y', tokens: {} })); const gone = freshDir(); fs.writeFileSync(path.join(gone, FO.FILE), J({ v: 1, asks: true, code: null }));
  ok(H.auth.asksCode && link === `${LH(4567)}/code#${H.auth.firstCode().code}` && again === link && FO.beforeStart(old) === LH(3456) && file(old) === null && FO.beforeStart(pw, { port: 9 }) === LH(9) && file(pw) === null && FO.beforeStart(gone) === LH(3456) && file(gone).code === null, '⑩ a service: the install script\'s last line is the address with the code that the start then has; one that asks for none gets the plain address, and nothing is written there', [link, again]); await H.close();
  const sh = read('scripts/install-service.sh').trimEnd().split('\n').pop(); ok(/first-open\.js/.test(sh) && /beforeStart\("data", \{ port: process\.argv\[1\] \}\)/.test(sh), '⑩ …and it is the last line that the script prints', sh);
}

console.log('⑪ the second holder');
{
  const SG = 'src/interface/signin.js', log = { log() { }, warn() { }, error() { } };
  const holder = async (mod, { dir = freshDir(), first = {} } = {}) => { const t = mod.create({ file: path.join(dir, 'auth.json'), log, port: 3456, first: { seen: FO.look(dir), mode: null, throwaway: false, host: null, way: () => FO.wayOf({}), ...first } }); await t.load(); await t.ensure({});
    const srv = http.createServer((q, r) => { if (!t.road(q, r, { secure: false, addr: '127.0.0.1' })) { const h = t.head(q, {}); r.writeHead(200, { 'content-type': 'application/json' }); r.end(J({ fact: h.fact && h.fact.alive ? 'alive' : h.fact })); } }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const H = { t, dir, port: srv.address().port, close: () => new Promise((r) => { open.delete(H); srv.closeAllConnections?.(); srv.close(r); }) }; open.add(H); return H; };
  const two = async (H) => { const fact = async (cookie) => (await ask(H, 'GET', '/api/sessions', { headers: { ...MINE, ...(cookie ? { cookie } : {}) } })).j.fact, code = H.t.firstCode().code, ended = []; H.t.onEnded((l) => ended.push(l)); const r = [];
    r.push(await fact(), (await ask(H, 'GET', '/login', { headers: HTML })).body.includes('id="code"'), (await ask(H, 'GET', '/api/auth/first-code', { headers: MINE })).status, (await post(H, '/api/auth/set-password', { newPassword: 'of-a-stranger' })).status, (await post(H, '/api/first-open', { code: 'AAAA-AAAA' })).status);
    const A = (await post(H, '/api/first-open', { code })).cookie, B = (await post(H, '/api/first-open', { code })).cookie; r.push(await fact(A), (await ask(H, 'GET', '/code', { headers: { cookie: A } })).loc);
    const out = await post(H, '/api/auth/end-others', {}, A); r.push(out.j?.ended, out.j?.code !== code, await fact(B), await fact(A), ended.length);
    const set = (await post(H, '/api/auth/set-password', { newPassword: 'four-words' }, A)).cookie; r.push(H.t.stateLine().enabled, H.t.stateLine().code, (await post(H, '/api/first-open', { code: out.j?.code })).status); const off = await post(H, '/api/auth/set-password', { current: 'four-words', remove: true }, set); r.push(off.j?.asksCode, await fact(off.cookie), await fact(set), H.t.stateLine().code, FO.codeOk((file(H.dir) || {}).code)); return J(r); };
  const want = J([null, true, 401, 401, 401, 'alive', '/#', 1, true, null, 'alive', 1, true, false, 409, true, 'alive', null, true, true]), H = await holder(require(path.join(REPO, SG))), got = await two(H); ok(got === want, '⑪ the same answers: no login, no fact; the code gives one; every other browser out; a password takes its place, and another code is asked when it goes', [got, want]); await H.close();
  const again = await holder(require(path.join(REPO, SG)), { dir: H.dir }); ok(again.t.asksCode, '⑪ and after a restart'); await again.close();
  const R = await holder(M.load(SG, anchored(read(SG), "if (!guarded()) return { fact: 'off', lines: [] };", "if (!enabled()) return { fact: 'off', lines: [] };", 'its stamp asks the password\'s word alone'), 'stamp-by-password')), red = (await ask(R, 'GET', '/api/sessions', { headers: MINE })).j.fact; ok(red === 'off', '⑪ RED: a stamp by the password\'s word alone tells the hub that nobody signs in here', red); await R.close();
  const { PipedAuth } = require(path.join(REPO, 'src/server/piped-auth.js')); let tell = null; const P = new PipedAuth(freshDir(), { subscribe: (fn) => { tell = fn; }, log }); const before = [P.enabled, P.guarded]; tell({ op: 'signin-state', enabled: false, password: false, sso: false, code: true, held: null }); const asks = [P.enabled, P.asksCode, P.guarded]; tell({ op: 'signin-state', enabled: false, password: false, sso: false, held: null }); const older = [P.enabled, P.asksCode, P.guarded];
  ok(J([before, asks, older]) === J([[true, true], [false, true, true], [false, false, false]]), '⑪ the hub behind it: closed until it is told; told that a code is asked, no password is on and a login is needed; an older interface names no code', [before, asks, older]);
  const MAIN = require(path.join(REPO, 'src/interface/main.js')); const why = async (first) => { const d = freshDir(); fs.chmodSync(d, 0o700); return MAIN.signinWhy({ file: path.join(d, 'auth.json'), folder: d, ...(first ? { first } : {}) }); };
  ok(await why() === null && await why('open') === null && /signin\.first/.test(await why('of') || ''), '⑪ the start line\'s word is «open» or «code»; any other is no start', [await why(), await why('open'), await why('of')]);
}

console.log('⑫ two VibeSpaces under one host name, in one browser');
{
  const TB = 'src/signin-table.js', T0 = require(path.join(REPO, TB)), home = path.join(T, 'home-two'); fs.mkdirSync(home, { recursive: true }); const wit = { env: {}, throwaway: false, home, uid: process.getuid(), mountinfo: '', varTmp: path.join(T, 'var-tmp-two') }; fs.mkdirSync(wit.varTmp, { recursive: true });
  /** a browser: it keeps cookies by their name, whatever the port they came from */
  const jar = () => { const kept = new Map(), all = () => [...kept].map(([k, v]) => `${k}=${v}`).join('; ') || null, take = (r) => { for (const l of [].concat(r.h['set-cookie'] || [])) { const [k, v] = l.split(';')[0].split('='); if (/Max-Age=0\b/.test(l)) kept.delete(k); else kept.set(k, v); } return r; }; return { kept, all, walk: (H) => walk(H, all()), post: async (H, p, body = {}) => take(await post(H, p, body, all())) }; };
  const asked = (H) => H.auth.firstCode().code, before = () => { const d = freshDir(); fs.writeFileSync(path.join(d, 'layouts.json'), '{}'); return d; };
  const both = async (A) => { const X = await hubOver(A, { witness: wit }), Y = await hubOver(A, { witness: wit }), b = jar(), r = []; await b.post(X, '/api/first-open', { code: asked(X) }); await b.post(Y, '/api/first-open', { code: asked(Y) }); r.push(await b.walk(X), await b.walk(Y)); return { X, Y, b, r }; };
  const { X, Y, b, r } = await both(Auth); ok(J(r) === J([IN, IN]) && b.kept.size === 2 && J([...b.kept.keys()]) === J(['vs_token', Y.auth.cookieName]) && Y.auth.cookieName !== X.auth.cookieName && [...b.kept.keys()].every((k) => T0.isSignInName(k)) && ![...b.kept.keys()].some((k) => k.includes(JSON.parse(fs.readFileSync(path.join(X.dir, 'instance.json'), 'utf8')).id.slice(0, 8))), '⑫ two new ones on two ports: both stay open, the first under the name that every version knows, the second, which finds that one taken, under a name of its own that tells nothing of its id', [r, [...b.kept.keys()]]);
  await b.post(X, '/api/auth/set-password', { newPassword: 'four-words' }); const set = [await b.walk(X), await b.walk(Y)]; await b.post(Y, '/api/logout'); const left = [await b.walk(X), await b.walk(Y), b.kept.size]; await b.post(X, '/api/auth/set-password', { current: 'four-words', remove: true }); const off = [await b.walk(X), b.kept.size];
  ok(J([set, left, off]) === J([[IN, IN], [IN, OUT, 1], [IN, 1]]), '⑫ …a password at the one, a sign-out at the other, the password taken away: each ends its own alone', [set, left, off]);
  const O = await hubOver(Auth, { dir: before(), witness: wit }), c = jar(); await c.post(O, '/api/auth/set-password', { newPassword: 'four-words' }); const own = [...c.kept.keys()]; await c.post(Y, '/api/first-open', { code: asked(Y) }); const at = [await c.walk(O), await c.walk(Y)]; const who = Auth.signInHandle({ headers: { cookie: c.all() } }), seen = { headers: { cookie: c.all() }, method: 'GET', socket: {} }; Y.auth.requestAuthed(seen); const mine = Auth.signInHandle(seen), is = T0.tokenDigest(c.kept.get(Y.auth.cookieName)).slice(0, 12);
  ok(J(own) === J(['vs_token']) && J(at) === J([IN, IN])  && mine === is && who !== is && !!Y.auth.loginOf(mine), '⑫ beside one from before that has a password: that one keeps the name every version knows, both stay open, and who sent a head is the login that was found alive', [own, at, mine === is]);
  await c.post(O, '/api/logout'); ok(await c.walk(Y) === IN && !c.kept.has('vs_token'), '⑫ …a sign-out there leaves the new one open', [...c.kept.keys()]);
  // what rides to another site, and what lands from one
  const names = [...c.kept.keys(), 'vs_token', 'vs_token_mine', 'site'], cut = T0.withoutSignIn(names.map((n) => `${n}=ab`).join('; ')), land = T0.setCookiesWithoutSignIn(names.map((n) => `${n}=ab; Path=/`)); ok(cut === 'vs_token_mine=ab; site=ab' && J(land) === J(['vs_token_mine=ab; Path=/', 'site=ab; Path=/']), '⑫ none of these names rides to another site, and none lands from one; a site\'s own cookies travel', [cut, land]);
  // alone in a browser, and an older one beside it that has no password and then sets one
  { const e = jar(), N = await hubOver(Auth, { witness: wit }), E = await hubOver(Auth, { dir: before(), witness: wit }); await e.post(N, '/api/first-open', { code: asked(N) }); const alone = [...e.kept.keys()], beside = [await e.walk(N), await e.walk(E)];
    await e.post(E, '/api/auth/set-password', { newPassword: 'four-words' }); const out = [await e.walk(N), await e.walk(E)]; await e.post(N, '/api/first-open', { code: asked(N) }); const names2 = [...e.kept.keys()], back = [await e.walk(N), await e.walk(E)]; await e.post(E, '/api/login', { password: 'four-words' }); await e.post(N, '/api/auth/set-password', { newPassword: 'five-words' }); const last = [await e.walk(N), await e.walk(E), J([...e.kept.keys()]) === J(names2)];
    ok(J([alone, beside]) === J([['vs_token'], [IN, IN]]) && J(out) === J([OUT, IN]) && J(names2) === J(['vs_token', N.auth.cookieName]) && J([back, last]) === J([[IN, IN], [IN, IN, true]]), '⑫ alone in a browser it has the name that every version knows; an older one that sets a password later puts it out once, and from then on neither puts the other one out', [alone, beside, out, names2, back, last]); }
  const dead = jar(); dead.kept.set(Y.auth.cookieName, 'c'.repeat(48)); dead.kept.set('vs_token', c.kept.get(Y.auth.cookieName)); ok(await dead.walk(Y) === IN, '⑫ its own name holds a login that is over, and the old name one that is alive: that one is meant');
  const red = await both(M.load(AUTH, anchored(read(AUTH), 'nameFor(req) { return nameFor(req.headers.cookie, this.cookieName, (t) => this._isLive(t)); }', 'nameFor() { return TOKEN_COOKIE; }', 'one name for all'), 'one-name').Auth), always = await hubOver(M.load(AUTH, anchored(read(AUTH), 'nameFor(req) { return nameFor(req.headers.cookie, this.cookieName, (t) => this._isLive(t)); }', 'nameFor() { return this.cookieName; }', 'its own name always'), 'own-always').Auth, { witness: wit }), lone = jar(), R1 = M.load(AUTH, anchored(read(AUTH), '.find((x) => this._isLive(x.token));', '[0];', 'the first login of a head is meant'), 'first-is-meant').Auth, ro = await hubOver(R1, { dir: Y.dir, witness: wit });
  await lone.post(always, '/api/first-open', { code: asked(always) }); ok(J(red.r) === J([OUT, IN]) && await dead.walk(ro) === OUT && !lone.kept.has('vs_token'), '⑫ RED: under one name the second opening puts the first one out; where it takes its own name always, one alone has another name than the one that every version knows; where the first login of a head is taken, one that is over hides the one that is alive', [red.r]);
  // the second holder, and the hub behind it
  const SG = 'src/interface/signin.js', log = { log() { }, warn() { }, error() { } }, holder2 = async (mod, dir, folder = true) => { const t = mod.create({ file: path.join(dir, 'auth.json'), log, port: 3456, witness: folder ? { folder: dir, root: T, throwaway: false, declared: false, scratch: { home, varTmp: wit.varTmp, mountinfo: '', uid: wit.uid } } : null, first: { seen: FO.look(dir), mode: null, throwaway: false, host: '0.0.0.0', way: () => FO.wayOf({}), at: (o) => [{ kind: 'origin', base: o }] } }); await t.load(); await t.ensure({});
    const srv = http.createServer((q, s) => { if (!t.road(q, s, { secure: false, addr: '127.0.0.1' })) { const h = t.head(q, {}); s.writeHead(200, { 'content-type': 'application/json' }); s.end(J({ fact: h.fact && h.fact.alive ? h.fact.alive : h.fact })); } }); await new Promise((q) => srv.listen(0, '127.0.0.1', q)); const H = { t, dir, port: srv.address().port, close: () => new Promise((q) => { open.delete(H); srv.closeAllConnections?.(); srv.close(q); }) }; open.add(H); return H; };
  const pair = async (mod) => { const P = await holder2(mod, freshDir()), Q = await holder2(mod, freshDir()), e = jar(), fact = async (H) => (await ask(H, 'GET', '/api/sessions', { headers: { ...MINE, cookie: e.all() } })).j.fact; for (const H of [P, Q]) await e.post(H, '/api/first-open', { code: H.t.firstCode().code }); const in2 = [!!await fact(P), !!await fact(Q)], f = await fact(Q); await e.post(P, '/api/logout'); const out2 = [!!await fact(P), !!await fact(Q)]; return { P, Q, e, in2, out2, f }; };
  const Z = await pair(require(path.join(REPO, SG))), zr = await pair(M.load(SG, anchored(read(SG), 'const nameFor = (req) => T.nameFor(req.headers.cookie, cookieName(), alive)', 'const nameFor = () => T.TOKEN_COOKIE', 'one name for all'), 'one-name-there')); ok(J([Z.in2, Z.out2]) === J([[true, true], [false, true]]) && J(zr.in2) === J([false, true]), '⑫ the second holder: the same; RED: under one name it puts the first one out', [Z.in2, Z.out2, zr.in2]);
  const { PipedAuth } = require(path.join(REPO, 'src/server/piped-auth.js')), IP = require(path.join(REPO, 'src/server/interface-party.js')); let tell = null; const P = new PipedAuth(freshDir(), { subscribe: (fn) => { tell = fn; }, log, revokePending: () => false, revokeFloor: () => 0 }); tell({ op: 'signin-state', enabled: false, password: false, sso: false, code: true, held: null }); P._fact = () => ({ alive: Z.f, epoch: 0 }); const head = { headers: { cookie: `vs_token=${'d'.repeat(48)}; ${Z.e.all()}` }, method: 'GET', socket: {} }; ok(typeof IP.signinFactOf === 'function' && P.requestAuthed(head) && Auth.signInHandle(head) === Z.f.slice(0, 12), '⑫ the hub behind it takes the login that the interface found alive, whatever else the head carries');
  const addr = await ask(Z.Q, 'GET', '/api/auth/first-code', { headers: { ...MINE, cookie: Z.e.all() } }); ok(addr.j?.at?.[0]?.base === `${LH(Z.Q.port)}` && /openAddresses\(\{ origin, hostname/.test(read('src/interface/main.js')), '⑫ and its answer names the address to open, as the plain form\'s', addr.j);
}

console.log('⑫b who asks, once a word was said before');
{
  // one from before that was told of it has a record that says «not asked»: the word of the environment, and the folder's own id, stand above it
  const toldDir = () => { const d = freshDir(); fs.writeFileSync(path.join(d, 'layouts.json'), '{}'); begun(d, { seen: 'used' }).tells(); return d; }, plain = toldDir(), still = begun(plain, { seen: 'used' }), byEnv = begun(toldDir(), { seen: 'used', mode: 'code' }), byId = begun(toldDir(), { seen: 'used', id: { id: 'x', first: true } });
  const red = (() => { const R = M.load('src/first-open.js', anchored(read('src/first-open.js'), "!(doc && doc.asks) && (mode === 'code'", "!doc && (mode === 'code'", 'a record that says «not asked» stands above all'), 'told-stands'), d = toldDir(), x = R.create({ dir: d, write: (f, t) => fs.writeFileSync(f, t), log() { } }); x.begin({ seen: 'used', mode: 'code' }); return x.asks; })();
  ok(!still.asks && still.told && byEnv.asks && byEnv.told && byId.asks && red === false, '⑫b told once, it goes on as it was; VIBESPACE_SIGNIN=code makes it ask all the same, and so does an id that says it was new; told stays told. RED: that record stands above the word, and everything is open', [still.asks, byEnv.asks, byId.asks, red]);
  // where no code is asked any more none is shown
  const d1 = freshDir(); begun(d1, { seen: 'new' }).code(); const had = !!file(d1).code; begun(d1, { seen: 'used', mode: 'open' }); const gone = file(d1).code, d2 = freshDir(); begun(d2, { seen: 'new' }).code(); const S = await hubOver(Auth, { dir: d2, clerk: { enabled: true, frontendApi: '' } }); ok(had && gone === null && file(d2).code === null && S.auth.firstCode() === null, '⑫b behind a gate of the person\'s own, and under single sign-on, the code from before is gone from the record', [had, gone, file(d2).code]); await S.close();
  // the page that asks has one to ask for, and a password may go under a name that only a sign-in opens
  const H = await hubOver(Auth); H.auth._first.drop(); const none = file(H.dir).code; await ask(H, 'GET', '/login', { headers: HTML }); ok(none === null && FO.codeOk(file(H.dir).code), '⑫b a code is there before the page names the command that shows it', none);
  const C = await enter(H), P = (await post(H, '/api/auth/set-password', { newPassword: 'four-words' }, C)).cookie, far = { headers: { ...MINE, cookie: P, host: 'my.example.com' } }, away = await ask(H, 'POST', '/api/auth/set-password', { ...far, body: { current: 'four-words', remove: true } }); ok(away.status === 200 && away.j.asksCode === true && H.auth.guarded, '⑫b the password goes under any name: an access code is asked then, and no name', [away.status, away.j]); await H.close();
  const said = [], full = FO.create({ dir: '/nowhere', write: () => { throw Object.assign(new Error('full'), { code: 'ENOSPC' }); }, log: (l) => said.push(l) }); full.begin({ seen: 'new' }); const c = full.code(); ok(await full.kept() === false && said.some((l) => /ENOSPC/.test(l) && /cannot show the code/.test(l) && /restart VibeSpace/.test(l)) && !said.some((l) => l.includes(c) || l.includes(FO.codeShown(c))), '⑫b a record that cannot be written is said with what to do, and never with the code', said);
}
{
  // the separated form: one writer of the record, and its sockets
  const { PipedAuth } = require(path.join(REPO, 'src/server/piped-auth.js')), log = { log() { }, warn() { }, error() { } }, d = freshDir(), line = { op: 'signin-state', enabled: false, password: false, sso: false, code: true, codeAfter: true, held: null }, firstIn = { seen: 'new', mode: null, throwaway: false, host: null, way: () => FO.wayOf({}) };
  const make = (K, dir) => { let tell = null; const P = new K(dir, { subscribe: (fn) => { tell = fn; }, log, first: firstIn, revokePending: () => false, revokeFloor: () => 0 }); tell(line); return { P, tell }; }, { P, tell } = make(PipedAuth, d), quiet = [P.asksCode, P.firstWords({}), P.firstCode(), P.codeWithoutPassword, P.openFromBefore, fs.existsSync(path.join(d, FO.FILE))];
  const PA = 'src/server/piped-auth.js', dr = freshDir(), RK = M.load(PA, anchored(read(PA), 'super(dataDir, { ...opts, first: null });', 'super(dataDir, opts);', 'the hub has a record of its own'), 'two-writers').PipedAuth; try { make(RK, dr); } catch { /* it asks its own word before it is whole */ } const two = fs.readdirSync(dr); ok(J(quiet) === J([true, null, null, true, false, false]) && two.includes(FO.FILE), '⑫b the hub behind the second holder writes no record and makes no code of its own; RED: with the start\'s word in its hands it does', [quiet, two]);
  const own = 'e'.repeat(48), other = 'f'.repeat(48), TBL = require(path.join(REPO, 'src/signin-table.js')), head = { headers: { cookie: `vs_token=${other}; ${TBL.cookieNameOf('an-id')}=${own}` }, method: 'GET', socket: {} }, sock = () => { const h = new Map(); return { destroyed: false, on(e, f) { h.set(e, f); return this; }, once(e, f) { h.set(e, f); return this; }, removeListener() { return this; }, destroy() { this.destroyed = true; }, end() { this.destroyed = true; } }; };
  const ends = (X) => { X.P._fact = () => ({ alive: TBL.tokenDigest(own), epoch: 0 }); const s = sock(); X.P.holdSocket(head, s); X.tell({ op: 'signin-ended', ended: [TBL.tokenDigest(other)] }); const mid = s.destroyed; X.tell({ op: 'signin-ended', ended: [TBL.tokenDigest(own)] }); return [mid, s.destroyed]; }, kept = ends({ P, tell }); ok(J(kept) === J([false, true]), '⑫b a socket that is kept before its judge is kept under the login of its own head: it ends with that one, and not with another VibeSpace\'s', kept);
}

console.log('⑬ the new code does not reach the disk');
{
  const H = await hubOver(Auth), A = await enter(H), was = H.auth.firstCode().code, dirOf = H.dir; fs.rmSync(path.join(dirOf, FO.FILE)); fs.mkdirSync(path.join(dirOf, FO.FILE));   // (a folder in the record's place: nothing can be written over it)
  const r = await post(H, '/api/auth/end-others', {}, A); ok(r.status === 200 && r.j.notKept === true && r.j.code !== was, '⑬ whoever pressed is told: whoever was put out knows the code that the next start has again', r.j);
  fs.rmdirSync(path.join(dirOf, FO.FILE)); const s = await post(H, '/api/auth/end-others', {}, A); ok(s.j.notKept === undefined && file(dirOf).code === s.j.code.replace('-', ''), '⑬ pressed once more with room on the disk: kept, and nothing of the kind is said', s.j); await H.close();
  const d = freshDir(); fs.writeFileSync(path.join(d, 'layouts.json'), '{}'); const O = await hubOver(Auth, { dir: d }); fs.mkdirSync(path.join(d, FO.FILE)); const q = await post(O, '/api/auth/ask-code', {}); ok(q.status === 200 && q.j.notKept === true && !!q.cookie, '⑬ the same where an older one begins to ask', q.j); await O.close();
  const red = await hubOver(M.load(AUTH, anchored(read(AUTH), '...(kept ? {} : { notKept: true })', '', 'nothing is said of it'), 'says-done').Auth), C = await enter(red); fs.rmSync(path.join(red.dir, FO.FILE)); fs.mkdirSync(path.join(red.dir, FO.FILE)); const rr = await post(red, '/api/auth/end-others', {}, C); ok(rr.j.success === true && rr.j.notKept === undefined, '⑬ RED: an answer that says «done» alone', rr.j); await red.close();
  const DLG = read('src/lib/browsers-dialog.js'); ok((DLG.match(/if \(r\.notKept\) showToast\(/g) || []).length === 2, '⑬ and the dialog says it at both presses');
}
for (const H of [...open]) await H.close();
report();
