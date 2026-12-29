#!/usr/bin/env node
// A READ THAT IS A PERSON'S IS ASKED BY POST (row B-fa62, 主开发 r19225, lane bl-fleet). THE person verdict (src/routes/vault.js personVerdict)
// knows this hub's own page by Sec-Fetch-Site or by Origin. Over plain http, other than localhost, a browser sends the first with nothing and
// the second with a POST alone: a page's own GET names no page and is refused, and the window that asked it stands empty.
//   ① the verdict by what a browser sends, over plain http and over https; the second form, for a read that cannot be a POST
//   ② the hub's doors, read on the tree: a GET that comes to the verdict stands beside its POST at «<its path>/read», one handler for both,
//      which takes what it was asked through askedOf; every other one is on a list below with its reason, and is held to it. And what the page takes for
//      such a read (src/lib/shared-gets.js, asked itself) is those POSTs and no other of the hub's
//   ③ the page's side (the app's modules and its entry): none of those reads is asked by GET, nor by a method that is not written there
// THE BOUND. A guard is followed by its name, inside a file and through what a file exports; not one that is laid by `app.use` or `.all`, on a path
// kept in a variable, or behind an import under another name; the request is known by its name, `req`, and so is `req.query`. An address of a page that is put together from a name is not read. There are two:
// the pool's plan (src/lib/manage-agents.js, `at + '/read'`), whose line scripts/test-approval-census.mjs holds, and the card page's pairing request
// (public/card.html, `fbase('/read')`), which scripts/test-one-card.mjs drives. scripts/test-may-use-chrome.mjs ㉖ opens the hub over plain http in
// a browser.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), acorn = require('acorn');
const { ok, report } = checker(), M = mutantCopies('person-reads', REPO);
const kept = new Map(), read = (f) => { if (!kept.has(f)) kept.set(f, fs.readFileSync(path.join(REPO, f), 'utf8')); return kept.get(f); };

console.log('— ① what the verdict makes of what a browser sends');
{
  const V = require('../src/routes/vault.js'), HOST = 'hub.example.test:8080', OWN = `http://${HOST}`;
  const req = (headers, extra = {}) => ({ headers: { host: HOST, ...headers }, query: {}, body: {}, socket: {}, ...extra });
  const agent = { authorization: `Bearer ${['vs', 'st_'].join('')}${'x'.repeat(20)}` };
  /** what a browser says of a request: a page's own GET and POST over plain http and over https, another site's, one that says nothing readable */
  const SAYS = { getPlain: {}, postPlain: { origin: OWN }, getSecure: { 'sec-fetch-site': 'same-origin' }, postSecure: { 'sec-fetch-site': 'same-origin', origin: OWN }, elsewhere: { origin: 'https://elsewhere.example' }, elsewhereGet: { 'sec-fetch-site': 'cross-site' }, nobodyNamed: { origin: 'null' }, agentHere: { ...agent, origin: OWN }, agentBare: agent };
  const all = (verdict) => Object.fromEntries(Object.entries(SAYS).map(([k, h]) => { const v = verdict(req(h)); return [k, v.ok ? 'yes' : v.code]; })), J = JSON.stringify;
  const person = all(V.personVerdict), look = all(V.lookVerdict);
  ok(J(person) === J({ getPlain: 'cross_site', postPlain: 'yes', getSecure: 'yes', postSecure: 'yes', elsewhere: 'cross_site', elsewhereGet: 'cross_site', nobodyNamed: 'cross_site', agentHere: 'human_only', agentBare: 'human_only' }),
    'a page over plain http is known by its POST and not by its GET; over https by both; another site, one that names nobody and a program are refused', person);
  ok(J(look) === J({ ...person, getPlain: 'yes' }), 'the second form lets by what carries NEITHER header, and that alone: another site, an Origin that names nobody and every program are refused as by the first', look);
  const VS = read('src/routes/vault.js'), let_by = all(M.load('src/routes/vault.js', anchored(VS, "  return v.ok ? { ok: true } : { ok: false, code: 'cross_site' };\n", "  return v.ok || noPageHeaders(req.headers || {}) ? { ok: true } : { ok: false, code: 'cross_site' };\n", 'the GET let by instead'), 'get-let-by').personVerdict);
  ok(let_by.getPlain === 'yes', 'RED (the other cure, a copy whose verdict lets the bare GET by): every press would take a request that names no page', let_by);
  const wide = M.load('src/routes/vault.js', anchored(read('src/routes/vault.js'), "who.ok || who.code === 'human_only' || !noPageHeaders(req.headers || {}) ? who : { ok: true }", "who.ok || who.code === 'human_only' ? who : { ok: true }", 'whoever is refused as another site is let by'), 'wide-look');
  const red = all(wide.lookVerdict);
  ok(red.elsewhere === 'yes' && red.nobodyNamed === 'yes' && red.agentBare === 'human_only', 'RED (a copy whose second form does not look at the headers): another site reads too', red);
  const from = (method, X = V) => X.askedOf({ method, query: { key: 'the address' }, body: { key: 'the body' } }).key, both = M.load('src/routes/vault.js', anchored(VS, "const a = req.method === 'POST' ? req.body : req.query;", 'const a = req.body || req.query;', 'the body wherever there is one'), 'whichever-is-there');
  ok(from('POST') === 'the body' && from('GET') === 'the address' && from('HEAD') === 'the address' && J([null, undefined, 'x', ['x']].map((body) => V.askedOf({ method: 'POST', query: { key: 'x' }, body }))) === '[{},{},{},{}]',
    'what a read asks for is the body\'s where it is posted and the address\'s where it is not; a body that is no object asks for nothing, and never falls back to the address', null);
  ok(from('GET', both) === 'the body', 'RED (a copy that takes the body wherever there is one): a GET is answered for what its address does not ask', from('GET', both));
}

// ── the tree: each file read once, in one walk ──
const parse = (text) => { const o = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: sourceType === 'script', allowAwaitOutsideFunction: true }); try { return acorn.parse(text, o('script')); } catch { return acorn.parse(text, o('module')); } };
const isFn = (n) => !!n && /Function/.test(n.type);
/** every node, with what it stands in: its parent, and the function around it */
function walk(n, fn, up = null, home = null) { fn(n, up, home); const inner = isFn(n) ? n : home; for (const k in n) { const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') walk(x, fn, n, inner); } else if (v && typeof v.type === 'string') walk(v, fn, n, inner); } }
const isReq = (a) => !!a && a.type === 'Identifier' && a.name === 'req', takesReq = (fn) => isFn(fn) && isReq(fn.params[0]);
const VERBS = /^(?:get|post|put|patch|delete)$/;
/** WHAT ONE FILE SAYS → { defs: its functions by name [{ name, start, end, home: the function they stand in, hands: it takes the request itself, or hands back a function that does, given: no function but what a call hands
 *  back, the request not handed in: `const door = doorOf({…})` }], methods: functions of an object that take the request [{ name, start, end }],
 *  calls: [{ start, name, dot: behind a dot, req: handed the request first, ids: the names handed over }],
 *  routes: [{ method, path, start, end, text: the handler as written, ids: the names in it }], query: where it reads the address's own question (`req.query`), out: the names it exports } */
function factsOf(text) {
  const F = { defs: [], methods: [], calls: [], routes: [], query: [], out: new Set() };
  const hands = (fn) => takesReq(fn) || takesReq(fn.body) || (fn.body.type === 'BlockStatement' && fn.body.body.some((s) => s.type === 'ReturnStatement' && takesReq(s.argument)));
  walk(parse(text), (n, up, home) => {
    const v = n.type === 'VariableDeclarator' && n.id.type === 'Identifier' ? n.init : null;
    if (n.type === 'FunctionDeclaration' && n.id) F.defs.push({ name: n.id.name, start: n.start, end: n.end, home, hands: hands(n) });
    if (isFn(v)) F.defs.push({ name: n.id.name, start: v.start, end: v.end, home, hands: hands(v) });
    if (v && v.type === 'CallExpression' && !v.arguments.some(isReq)) F.defs.push({ name: n.id.name, start: v.start, end: v.end, home, hands: false, given: true });
    if (n.type === 'Property' && n.key.type === 'Identifier' && takesReq(n.value)) F.methods.push({ name: n.key.name, start: n.value.start, end: n.value.end });
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.property.name === 'exports' && n.right.type === 'ObjectExpression') for (const p of n.right.properties) if (p.type === 'Property' && p.key.type === 'Identifier') F.out.add(p.key.name);
    if (n.type === 'MemberExpression' && isReq(n.object) && n.property.name === 'query') F.query.push(n.start);
    if (n.type !== 'CallExpression') return;
    const dot = n.callee.type === 'MemberExpression' && !n.callee.computed, name = dot ? n.callee.property.name : n.callee.name, args = n.arguments, first = args[0];
    if (name === 'pageVerdict' && dot && n.callee.object.name === 'Feed') return;   // (a channel page's own verdict, src/channel-feed.js: another thing under that name)
    F.calls.push({ start: n.start, name, dot, req: isReq(first), ids: args.filter((a) => a.type === 'Identifier').map((a) => a.name) });
    if (dot && VERBS.test(name) && args.length > 1) for (const p of first.type === 'ArrayExpression' ? first.elements : [first]) if (p && typeof p.value === 'string' && p.value.startsWith('/')) F.routes.push({ method: name, path: p.value, start: args[1].start, end: args[args.length - 1].end, text: text.slice(args[1].start, args[args.length - 1].end), ids: text.slice(args[1].start, args[args.length - 1].end).match(/[\w$]+/g) || [] });
  });
  return F;
}
const FILES = execFileSync('git', ['-C', REPO, 'ls-files', '-co', '--exclude-standard', 'src', 'server.js'], { encoding: 'utf8', timeout: 20000 }).split('\n').filter((f) => f.endsWith('.js'));
const HUB = FILES.filter((f) => !f.startsWith('src/lib/')), PAGE = FILES.filter((f) => f.startsWith('src/lib/') && !/\/i18n-/.test(f));
/** THE HUB'S SIDE → { reads: [{ file, path, beside: 'read' (its POST at <path>/read, one handler) | 'other' (that POST, another handler) | 'same' (a POST at its own path) | null, look: it asks the second form alone,
 *  asks: that handler reads the address's question itself }], posts: every POST of the hub [path], names, methods }. A guard is what
 *  comes to the verdict: a file's own function is followed by its name inside that file, one that it hands to others everywhere, and so are the methods of what it hands back (`vaultGate(…)` → `gate.reveal(req, …)`) */
const FACTS = new Map(), WORDS = new Map(), HITS = new WeakMap();
/** does a file's text hold this word (asked once for a file that stands as it is) */
const holds = (f, word, override) => { if (override[f] !== undefined) return override[f].includes(word); if (!WORDS.has(f)) WORDS.set(f, new Map()); const w = WORDS.get(f); if (!w.has(word)) w.set(word, read(f).includes(word)); return w.get(word); };
function censusOf(override = {}) {
  const textOf = (f) => override[f] ?? read(f), mine = new Map(), hub = new Set(['personVerdict', 'lookVerdict', 'ownerPageWhy', 'pageVerdict']), methods = new Set();   // the verdict and the names it goes by (src/routes/vault.js, src/write-origin.js)
  const facts = (f) => { const at = override[f] === undefined ? FACTS : mine; if (!at.has(f)) at.set(f, factsOf(textOf(f))); return at.get(f); };
  const speaks = (f) => [...hub].some((n) => holds(f, n, override)) || [...methods].some((m) => holds(f, `.${m}(req`, override));
  /** the calls of a file that come to a guard, and the functions of its own that are guards by them (a name means what stands nearest around the place where it is said) */
  const hitsIn = (F) => {
    const key = [...hub, '|', ...methods].join(), kept = HITS.get(F); if (kept && kept.key === key) return kept;
    const by = (list) => { const m = new Map(); for (const x of list) { if (!m.has(x.name)) m.set(x.name, []); m.get(x.name).push(x); } return m; };
    if (!F.byName) { F.byName = by(F.calls); F.named = by(F.defs); F.inner = F.defs.filter((d) => !F.routes.some((r) => r.start >= d.start && r.start < d.end)); }   // (a function that lays routes is no guard of one)
    const wide = (d) => (d.home ? d.home.end - d.home.start : Infinity), meant = (name, at) => (F.named.get(name) || []).filter((d) => !d.home || (at >= d.home.start && at < d.home.end)).sort((a, b) => wide(a) - wide(b))[0];
    const own = new Set(), hits = new Set(), known = (c) => hub.has(c.name) && (c.dot || !meant(c.name, c.start) || meant(c.name, c.start).given), todo = F.calls.filter((c) => known(c) || (c.dot && c.req && methods.has(c.name)));
    const takes = (d) => { if (own.has(d)) return; own.add(d); for (const c of F.byName.get(d.name) || []) if (!c.dot && meant(d.name, c.start) === d) todo.push(c); };
    while (todo.length) { const c = todo.pop(); if (hits.has(c)) continue; hits.add(c); for (const d of F.inner) if (c.start >= d.start && c.start < d.end && (!d.given || (c.start === d.start && hub.has(c.name)))) takes(d); }
    const inside = (x) => [...hits].filter((c) => c.start >= x.start && c.start < x.end), guards = (id, at) => { const d = meant(id, at); return d ? own.has(d) : hub.has(id); };
    const H = { key, own, inside, meant, within: (x) => inside(x).length > 0, guards }; HITS.set(F, H); return H;
  };
  for (let grew = true; grew;) {
    grew = false;
    for (const f of HUB) {
      if (!speaks(f) || !holds(f, 'module.exports = {', override)) continue;
      const F = facts(f), H = hitsIn(F);
      for (const d of F.defs) if (F.out.has(d.name) && H.within(d)) {
        if (d.hands && !hub.has(d.name) && H.own.has(d) && d.name !== 'pressOf' /* it mints a press or none, and refuses nobody */) { hub.add(d.name); grew = true; }
        for (const m of F.methods) if (m.start >= d.start && m.end <= d.end && !methods.has(m.name) && H.within(m)) { methods.add(m.name); grew = true; }
      }
    }
  }
  /** does this call come to the second form, and to no other: by itself, or through a wrapper of its own file */
  const asksLook = (H, c, seen = new Set()) => { if (c.name === 'lookVerdict') return true; const d = H.meant(c.name, c.start); if (!d || seen.has(d)) return false; seen.add(d); const on = H.inside(d); return on.length > 0 && on.every((x) => asksLook(H, x, seen)); };
  const reads = [], posted = [];
  for (const f of HUB) {
    if (holds(f, '.post(', override) || holds(f, '.all(', override)) for (const m of textOf(f).matchAll(/\.(?:post|all)\(\s*(\[[^\]]*\]|'\/[^']*')/g)) posted.push(...[...m[1].matchAll(/'(\/api\/[^']*)'/g)].map((x) => x[1]));
    if (!holds(f, '.get(', override) || !speaks(f)) continue;
    const F = facts(f), H = hitsIn(F), posts = F.routes.filter((r) => r.method === 'post');
    for (const r of F.routes) if (r.method === 'get' && (H.within(r) || H.guards(r.text, r.start) || F.calls.some((c) => c.start >= r.start && c.start < r.end && c.ids.some((id) => H.guards(id, c.start))))) {   // (or handed on by its name to what wraps it)
      const twin = posts.find((x) => x.path === `${r.path}/read`);
      const by = H.inside(r), at = [r, ...F.defs.filter((d) => !d.given && r.ids.includes(d.name))];
      reads.push({ file: f, path: r.path, beside: twin ? (twin.text === r.text ? 'read' : 'other') : posts.some((x) => x.path === r.path) ? 'same' : null, look: by.length > 0 && by.every((c) => asksLook(H, c)), asks: at.some((x) => F.query.some((q) => q >= x.start && q < x.end)) });
    }
  }
  return { reads, posts: posted, names: [...hub].sort(), methods: [...methods].sort() };
}

/** the reads that have no «/read» beside them, each with its reason, and what holds it to that: `own` = it has its POST at its own path; `look` = it asks the second form, and no other; `nobody` = no page asks it (③) */
const OTHERWISE = {
  '/api/accounts/:id/key': { own: 'asked by POST at its own path since row B-ee0a, where nothing else is posted; this GET is kept for a page loaded before' },
  '/api/mounts/:id/config': { own: 'the same (row B-ee0a)' },
  '/api/channels/api/proposals/:id/parts/:n': { look: 'a picture: an <img> asks by GET; it goes by the second form, which lets by what carries neither header' },
  '/api/channels/reach-requests/:id': { look: 'the request card: shipped with the second form' },
  '/api/folder-answer': { look: 'what the person answered about a folder, on the page of its conversation: made with the second form (row B-d4c0)' },
  '/api/vault/web-logins/merge-words': { nobody: 'the words before two logins are made one; the page that comes to ask them asks by POST' },
  ...Object.fromEntries(['leaders', 'places', ':id', ':id/chart', ':id/uses', ':id/told'].map((p) => [`/api/teams/${p}`, { look: 'a look of a team\'s page: the six were made with the second form' }])),
};
const { readKeyOf } = await import('../src/lib/shared-gets.js');
/** does the page take a POST to this route for a read — a value in the path stands for anything, the last word for «read» itself (…/channel-groups/:id/:verb is how a group is marked as read) */
const pageTakes = (p) => readKeyOf(p.replace(/:\w+$/, 'read').replace(/:\w+/g, 'x'), { method: 'POST' }, 'http://hub.example.test/') !== null;
const BY_HUB = /\/(?:asks\/:askId|job-secrets\/:answer|signin-again\/:attempt)$/;   // what ends in an id that the hub made, which is never that word
/** what is wrong with the hub's side → [sentence] */
const wrongs = ({ reads, posts }, takes = pageTakes) => [...reads.flatMap((r) => (r.beside === 'other' ? [`GET ${r.path} (${r.file}): its POST at ${r.path}/read is another handler`]
  : r.beside === 'read' ? [...(OTHERWISE[r.path] ? [`${r.path} has its POST now: it leaves the list`] : []), ...(r.asks ? [`${r.path} (${r.file}) reads req.query: its POST is asked in the body (askedOf)`] : [])]
    : OTHERWISE[r.path] ? (OTHERWISE[r.path].own && r.beside !== 'same' ? [`${r.path} is on the list for the POST at its own path, and has none`] : OTHERWISE[r.path].look && !r.look ? [`${r.path} is on the list for the second form, and asks another`] : []) : [`GET ${r.path} (${r.file}) comes to the person verdict: over plain http a page's own GET is refused there. Ask it by POST at ${r.path}/read, one handler for both`])),
...Object.keys(OTHERWISE).filter((p) => !reads.some((r) => r.path === p)).map((p) => `${p} is on the list and no GET of that path comes to the verdict`),
...posts.filter((p) => !BY_HUB.test(p) && takes(p) && !reads.some((r) => `${r.path}/read` === p)).map((p) => `POST ${p} is no such read: the page shares what is asked there as a read (src/lib/shared-gets.js READ_BY_POST)`),
...reads.filter((r) => r.beside === 'read' && !takes(`${r.path}/read`)).map((r) => `POST ${r.path}/read is such a read, and the page takes it for a write (src/lib/shared-gets.js READ_BY_POST)`)];

console.log('— ② the hub\'s doors: a read that is a person\'s has its POST');
const NOW = censusOf(), TWINS = NOW.reads.filter((r) => r.beside === 'read').map((r) => r.path), MARKS = ['/api/channels/:adapterId/:convId/read', '/api/channel-groups/:id/:verb'];   // (where a conversation and a group are marked as read: writes)
{
  ok(TWINS.length >= 17 && NOW.posts.length > 300 && MARKS.every((p) => NOW.posts.includes(p)) && ['/api/vault/contents', '/api/vault/totp/:name', '/api/automation/keys', '/api/may-use', '/api/accounts/:poolId/pin-all', '/api/hosts/:id/public-key', '/api/connections/record', '/api/frontends/requests/:id'].every((p) => TWINS.includes(p)) && NOW.names.includes('personOnlyDoor') && NOW.methods.includes('reveal'),
    `the scene: ${TWINS.length} reads with their POST found, through a wrapper, a handler's name and a guard another file exports; and ${NOW.posts.length} POSTs of the hub, the marks of a conversation and of a group among them`, { twins: TWINS, posts: NOW.posts.length, marks: MARKS.map((p) => NOW.posts.includes(p)), names: NOW.names, methods: NOW.methods });
  const w = wrongs(NOW);
  ok(w.length === 0, 'every GET that comes to the person verdict stands beside its POST at «<path>/read», one handler that takes what it was asked from the road it was asked by, or on the list with a reason that holds', w.length ? [NOW.names.join(), NOW.methods.join(), ...w] : w);
  const said = (file, from, to, why) => wrongs(censusOf({ [file]: anchored(read(file), from, to, why) }));
  const AU = 'src/routes/automation.js', AT = "  app.get('/api/automation/keys', person(keysNow));\n", EX = 'src/server/exit-routes.js', VA = 'src/routes/vault.js';
  const bare = said(AU, AT, `${AT}  app.get('/api/automation/made-up', person(() => ({ ok: true })));\n`, 'a new read, by the file\'s wrapper');
  ok(bare.length === 1 && bare[0].includes('/api/automation/made-up') && bare[0].includes('Ask it by POST'), 'RED: a new GET behind the wrapper, with no POST, is named and told what to be', bare);
  const byName = said(EX, "app.post('/api/hosts/:id/public-key/read', publicKeyRead);", '', 'a read whose POST went');
  ok(byName.length === 1 && byName[0].includes('/api/hosts/:id/public-key'), 'RED: the same of a handler handed over by its name', byName);
  const other = said(VA, "app.post('/api/vault/totp/read', noStore(person(codes)));", "app.post('/api/vault/totp/read', noStore(person(() => ({ ok: true }))));", 'the POST answers something else');
  ok(other.length === 1 && other[0].includes('another handler'), 'RED: a POST that is not the GET\'s own handler is named', other);
  const CO = 'src/routes/connections.js', AC = 'src/server/account-usage-routes.js', CH = 'src/routes/channels.js', reds = {
    'another name of the verdict': [said(CO, "  app.post('/api/connections/read', (req, res) => listed(req, res));\n", '', 'the list without its POST'), '/api/connections (src/routes/connections.js) comes to'],
    'the question read from the address': [said(CO, "const q = require('./vault.js').askedOf(req);", 'const q = req.query || {};', 'the record asks the address'), 'reads req.query'],
    'a POST at its own path that went': [said(AC, "app.post('/api/accounts/:id/key', revealKeyDoor);", '', 'the key by GET alone'), 'and has none'],
    'a picture that asks the strict form': [said(CH, 'const who = lookVerdict(req); if (!who.ok)', 'const who = personVerdict(req); if (!who.ok)', 'the picture asked strictly'), 'and asks another'],
    'a wrapper of looks that asks the strict form': [said('src/routes/teams.js', 'const v = lookVerdict(req); return v.ok ?', 'const v = personVerdict(req); return v.ok ?', 'the looks asked strictly'), '/api/teams/:id/chart is on the list for the second form, and asks another'],
    'a read on the list that got its POST': [said(VA, "    app.get('/api/vault/web-logins/merge-words', noStoreL(", "    app.post('/api/vault/web-logins/merge-words/read', noStoreL(person((req) => whyL(logins.mergeWordsFor(String(req.query.keep || ''), String(req.query.other || ''))))));\n    app.get('/api/vault/web-logins/merge-words', noStoreL(", 'the merge\'s words by POST'), 'it leaves the list'],
    'a row of the list whose GET went': [said('src/routes/teams.js', "app.get('/api/teams/:id', look(", "app.get('/api/teams-of/:id', ((x) => x)(", 'the team\'s read unguarded'), 'no GET of that path comes'],
    'a write at «…/read»': [said(AU, AT, `${AT}  app.post('/api/automation/made-up/read', person((req) => engine.revoke(req)));\n`, 'a write under a read\'s name'), 'is no such read'],
  };
  ok(Object.values(reds).every(([w, word]) => w.length >= 1 && w.some((s) => s.includes(word))) && ['another name of the verdict', 'the question read from the address', 'a POST at its own path that went', 'a picture that asks the strict form', 'a row of the list whose GET went', 'a write at «…/read»'].every((k) => reds[k][0].length === 1), 'RED, one copy each: ' + Object.keys(reds).join('; '), Object.fromEntries(Object.entries(reds).map(([k, [w]]) => [k, w])));
  const loose = wrongs(NOW, (p) => /^\/api\/(?!channels\/).+\/read$/.test(p.replace(/:\w+$/, 'read'))), short = wrongs(NOW, (p) => pageTakes(p) && !p.startsWith('/api/hosts/'));
  ok(loose.some((s) => s.includes(MARKS[1]) && s.includes('is no such read')) && short.length === 1 && short[0].includes('/api/hosts/:id/public-key/read') && short[0].includes('takes it for a write'), 'RED: a page that takes every address but a channel\'s for a read shares a group\'s marks; one whose list lacks a first word takes that read for a write', [loose.slice(0, 5), short]);
}

console.log('— ③ the page asks none of them by GET');
{
  const HOLE = '\u0001', CALLS = new Set(['fetchJson', 'fetch', 'api', 'post']);
  const textOf = (n) => (n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map((q, i) => (q.value.cooked || '') + (i < n.expressions.length ? HOLE : '')).join('') : n.type === 'BinaryExpression' && n.operator === '+' ? textOf(n.left) + textOf(n.right) : HOLE);
  const methodOf = (init) => { const p = init && init.type === 'ObjectExpression' && init.properties.find((x) => x.type === 'Property' && (x.key.name || x.key.value) === 'method'); return p && p.value.type === 'Literal' ? String(p.value.value).toUpperCase() : init && init.type !== 'ObjectExpression' ? null : 'GET'; };
  const NOBODY = Object.keys(OTHERWISE).filter((p) => OTHERWISE[p].nobody), shapes = [...TWINS, ...NOBODY].map((p) => [p, new RegExp(`^${p.split('/').map((s) => (s.startsWith(':') ? HOLE : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('/')}(?:\\?.*)?$`, 's')]), heads = [...new Set([...TWINS, ...NOBODY].map((p) => `/${p.split('/').filter((s) => !s.startsWith(':')).pop()}`))];   // the last word of each address that is written out: a file without any of them asks none
  /** a file's asks: [the address, a hole where a value stands · the method, null where it is not written there] */
  const asksIn = (text) => { const out = []; walk(parse(text), (n) => { if (n.type !== 'CallExpression' || !n.arguments.length) return; const c = n.callee, name = c.type === 'MemberExpression' && !c.computed ? c.property.name : c.name; if (CALLS.has(name)) out.push([textOf(n.arguments[0]), name === 'post' ? 'POST' : methodOf(n.arguments[1])]); }); return out; };
  const PAGE_ASKS = new Map(), asksOf = (f, override) => { if (override[f] !== undefined) return asksIn(override[f]); if (!PAGE_ASKS.has(f)) PAGE_ASKS.set(f, asksIn(read(f))); return PAGE_ASKS.get(f); };
  const asked = (override = {}) => { const gets = [], posts = new Set(); for (const f of [...PAGE, 'src/client.js']) {
    if (!heads.some((h) => holds(f, h, override))) continue;
    for (const [at, how] of asksOf(f, override)) for (const [p, re] of shapes) { if (how === 'GET' && re.test(at)) gets.push(`${f} asks ${p} by GET`); if (how === null && re.test(at.replace(/\/read$/, ''))) gets.push(`${f} asks ${p} by a method that is not written there`); if (how === 'POST' && at.endsWith('/read') && re.test(at.slice(0, -5))) posts.add(p); }
  } return { gets, posts }; };
  const now = asked();
  ok(now.posts.size >= 14 && now.posts.has('/api/frontends') && now.posts.has('/api/connections/record'), `the scene: ${now.posts.size} of the ${TWINS.length} are asked by POST where a page spells the address whole`, [...now.posts]);
  ok(now.gets.length === 0, 'no page asks one of them by GET, and what the list says that nobody asks is asked by nobody', now.gets);
  const F = 'src/lib/vault-window.js', back = asked({ [F]: anchored(read(F), "fetchJson('/api/vault/contents/read', { method: 'POST', headers: revealHeaders() })", "fetchJson('/api/vault/contents', { headers: revealHeaders() })", 'the window\'s list by GET again') });
  const K = 'src/lib/sidebar-mounts.js', key = asked({ [K]: anchored(read(K), "/public-key/read`, { method: 'POST' })", '/public-key`)', 'the key by GET again') });
  const N = 'src/lib/new-session-form.js', form = asked({ [N]: anchored(read(N), "fetchJson('/api/automation/keys/read', { method: 'POST' })", "fetchJson('/api/automation/keys/read', how)", 'a method kept elsewhere') }), W = 'src/lib/vault-login-row.js', merge = asked({ [W]: anchored(read(W), "fetchJson('/api/vault/web-logins/read', { method: 'POST' })", "fetchJson('/api/vault/web-logins/merge-words?keep=a')", 'the merge\'s words asked') });
  ok(back.gets.length === 1 && back.gets[0].includes('/api/vault/contents') && key.gets.length === 1 && key.gets[0].includes('/public-key') && form.gets.length === 1 && form.gets[0].includes('not written there') && merge.gets.length === 1 && merge.gets[0].includes('merge-words'),
    'RED: the Vault window\'s list and a machine\'s key asked by GET again, a method that is not written there, and a page that asks what the list says nobody asks are each named', [back.gets, key.gets, form.gets, merge.gets]);
}
report();
