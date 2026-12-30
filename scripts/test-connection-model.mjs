#!/usr/bin/env node
// test-connection-model — row B-2565 «Connections», unit U1 (lane bl-tests-chrome, 主开发 r6781 / r6784). FAST, in-process.
// THE DECLARATION: the PURE model (src/connection-model.js), the store (src/server/connections-store.js: data/connections.json,
// one writer, a live mirror), the owner's routes (src/routes/connections.js), the grant door `connection`, the switch
// `connections.cliLogins` (off). Each of the coordinator's six laws has its LEG and its RED (a planted copy the leg must judge red):
//   ① nothing a tool says of itself is typed in the model — no word outside the model's own vocabulary, no period
//   ② no real name — every link host in these files and their fixtures is under .example.test (a stand-in tool only)
//   ③ one grant row, one verdict, one writer — the door judged by GM.admits over a grants-store row
//   ④ the declare door is the person's — every route, the list read too, refuses a token caller by name (owner_only)
//   ⑤ the store through the store writer (no write on the loop), its mirror live, the switch read by serverSetting only
//   ⑥ one tier, the documents in the same commit
// plus the readings (主开发 r6784 (3): host AND port), the runtime facts never from a request and the edit's reading (r6784 (4)),
// the removal's order (r6784 (5): the grants first; their failure leaves the row, said).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const acorn = require('acorn');
const CM = require('../src/connection-model.js');
const GM = require('../src/grant-model.js');
const GS = require('../src/server/grants-store.js');
const CS = require('../src/server/connections-store.js');
const CR = require('../src/routes/connections.js');
const ROOT = scratch('connection-model');
const M = mutantCopies('connection-model', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
function edit(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 90)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };

// THE STAND-IN (law ②; 主开发 r6815): a made-up tool, a made-up host, and EVERY word of it an invention that carries the stand-in's
// mark — its verbs, flags, field names, the approval line's words, its plain name — so no word of any real tool's output can sit in
// this tracked file (leg ① judges the stand-in too: an unmarked word is red)
const HOST = 'gate.example.test';
const DECL = Object.freeze({
  label: 'Stand-in gate', command: 'vs-standin-gate',
  verbs: { status: ['standin-state', '--standin-object'], signIn: ['standin-enter', '--standin-quiet'], renew: ['standin-refresh', '--standin-hold'], afterSignIn: [['standin-pull']] },
  statusReading: { signedIn: { fields: ['standin_holder', 'standin_ticket'] }, signedOut: { exits: [3] }, expiresAt: { field: 'standin_until', unit: 'iso' }, account: 'standin_holder', pendingLink: 'standin_confirm' },
  approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' },
  approvalHost: HOST, env: ['STANDIN_SHELF'],   // U3's follow (r10799): VS_ is the hub's own prefix
});
const decl = (o = {}) => JSON.parse(J({ ...DECL, ...o }));

// ── ① NOTHING A TOOL SAYS OF ITSELF IS TYPED: the model's own literals ──
console.log('① the model types nothing a tool says of itself');
const SYNTAX = new Set(['string', 'number', 'object', 'boolean', 'function', 'undefined', 'https:', 'https://', 'cn-', '0', 'unknown']);
const VOCAB = new Set([CM.KIND, ...CM.REFUSALS, ...CM.DECLARE_REFUSALS, ...CM.LINK_REFUSALS, ...CM.DECLARED, ...CM.RUNTIME, ...CM.VERBS, ...CM.READING, ...CM.INSTANT_UNITS, ...CM.BY, ...CM.VERDICTS, ...CM.READING_SOURCES, ...Object.keys(CM.LIMITS), ...CM.SHELLS, ...CM.LAUNCHERS, ...CM.ENV_REFUSED, ...CM.ENV_REFUSED_PREFIXES, ...CM.ENV_HUB_PREFIXES, ...CM.HELD_WHY, 'fields', 'exits', 'field', 'unit', 'before', 'codeWord']);
const PERIODS = new Set([60, 3600, 86400, 604800, 1440, 10080, 168, 60000, 3600000, 86400000, 604800000]);
const NUMBERS_OK = new Set([...Object.values(CM.LIMITS), 255, 443, 1000, 65535]);
function literalsOf(src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true, allowHashBang: true });
  const strs = [], nums = [];
  const walk = (n, parent) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Literal' && typeof n.value === 'string') { if (!(parent && parent.type === 'CallExpression' && parent.callee && parent.callee.name === 'require')) strs.push(n.value); }
    else if (n.type === 'Literal' && typeof n.value === 'number') nums.push(n.value);
    else if (n.type === 'TemplateElement') strs.push(n.value.cooked);
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); }
  };
  walk(ast, null);
  return { strs, nums };
}
/** law ①'s judge: every literal without white space is the model's own vocabulary (dotted field paths of it included); no
 *  number is a period, and every number past 59 is a named bound of LIMITS (or https's port, a byte, a millisecond's 1000) */
function typedOf(src) {
  const { strs, nums } = literalsOf(src);
  // a piece with no letter and no digit is punctuation (a sentence's «, a template's :), never a word
  const words = strs.filter((s) => !/\s/.test(s) && /[A-Za-z0-9]/.test(s) && !SYNTAX.has(s) && !s.split('.').every((p) => p === '' || VOCAB.has(p)));
  const periods = nums.filter((n) => PERIODS.has(n) || (n >= 60 && !NUMBERS_OK.has(n)));
  return { words, periods };
}
const MODEL = read('src/connection-model.js');
const t1 = typedOf(MODEL);
ok(!t1.words.length && !t1.periods.length, `① every word literal of src/connection-model.js is its own vocabulary and no number is a period (${literalsOf(MODEL).strs.length} strings, ${literalsOf(MODEL).nums.length} numbers read)`, t1);
{ const planted = edit(MODEL, "const KIND = 'cli-login';\n", "const KIND = 'cli-login';\nconst PLANT_VERB = 'plantedverb';\nconst PLANT_PERIOD = 604800;\n", 'src/connection-model.js');
  const tp = typedOf(planted);
  ok(tp.words.includes('plantedverb') && tp.periods.includes(604800), '① RED: a verb word and a week of seconds planted in a copy of the model are each found by name', tp); }
/** law ① over the suite's OWN stand-in (主开发 r6815): every word of its declaration is an invention carrying the stand-in's mark
 *  («standin», «stand-in»), the stand-in host, or the model's own vocabulary — an unmarked word is red by name */
const unmarkedOf = (decl0) => { const out = []; const walk = (v) => { if (typeof v === 'string') { const w = v.toLowerCase().replace(/-/g, ''); if (/[a-z]/.test(w) && !w.includes('standin') && !/(?:^|\.)example\.test$/.test(w) && !VOCAB.has(v)) out.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(decl0); return out; };
{ const u0 = unmarkedOf(DECL), uP = unmarkedOf({ ...DECL, verbs: { ...DECL.verbs, status: ['plainverb', '--standin-object'] } });
  ok(u0.length === 0, `① the stand-in speaks only invented words: every word of its declaration carries the stand-in's mark (verbs, flags, field names, the approval line, the plain name)`, u0);
  ok(J(uP) === J(['plainverb']), '① RED: an unmarked verb planted in a copy of the stand-in is found by name', uP); }
ok(CM.readStatus(decl(), { exit: 0, stdout: J({ standin_holder: 'p', standin_ticket: 's' }) }).expiresAt === null && CM.readStatus(decl({ statusReading: { ...DECL.statusReading, expiresAt: null } }), { exit: 0, stdout: J({ standin_holder: 'p', standin_ticket: 's', standin_until: '2026-12-08T00:00:00Z' }) }).expiresAt === null,
  '① an expiry the answer does not state, or a declaration that names no expiry field, reads null («unknown») — never a computed period');

// ── ② NO REAL NAME: every link host in these files and their fixtures is a stand-in ──
console.log('② no real name: the stand-in only');
const FILES2 = ['src/connection-model.js', 'src/server/connections-store.js', 'src/routes/connections.js', 'src/server/connection-engine.js', 'src/lib/connection-sign-in.js', 'scripts/test-connection-model.mjs', 'scripts/test-connection-engine.mjs'];
/** every link literal's host (parsed as a link: a user part, a port, a trailing dot read as the browser reads them) */
function hostsOf(src) {
  const { strs } = literalsOf(src);
  const out = [];
  for (const s of strs) for (const m of String(s).matchAll(/\bhttps?:\/\/[^\s'"`]+/g)) { try { out.push(new URL(m[0]).hostname.toLowerCase().replace(/\.$/, '')); } catch { out.push(m[0]); } }
  return out;
}
// a stand-in host: under .example.test (RFC 2606), or an address of the documentation ranges (RFC 5737)
const standIn = (h) => h === 'example.test' || h.endsWith('.example.test') || /^(?:192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/.test(h) || /^\[2001:db8:[0-9a-f:]*\]$/i.test(h);   // + the IPv6 documentation prefix (RFC 3849)
const off2 = [];
for (const f of FILES2) for (const h of hostsOf(read(f))) if (!standIn(h)) off2.push(`${f}: ${h}`);
ok(!off2.length && standIn(DECL.approvalHost), `② every link host in ${FILES2.length} files is a stand-in (under .example.test, or a documentation address), and the stand-in's declared host too`, off2);
{ const plantedHost = 'https:' + '//gate.example' + '.com/standin-confirm';   // built in pieces: no literal of this file is itself a link outside the stand-in
  const off = hostsOf(`const L = ${J(plantedHost)};\n`).filter((h) => !standIn(h));
  ok(off.length === 1, '② RED: a planted link to a host outside .example.test is found by name', off); }

// ── the declaration ──
console.log('the declaration');
const v0 = CM.validateDeclaration(decl());
ok(v0.ok && v0.row.kind === 'cli-login' && v0.row.approvalHost === HOST && J(v0.row.verbs.afterSignIn) === J([['standin-pull']]) && v0.row.statusReading.expiresAt.unit === 'iso', 'the stand-in declaration validates to a row of declared fields only', v0);
const refusedBy = (o, field) => { const v = CM.validateDeclaration(decl(o)); return !v.ok && v.code === 'bad_declaration' && v.field === field; };
ok(refusedBy({ command: 'a b' }, 'command') && refusedBy({ command: '/usr/bin/x' }, 'command') && refusedBy({ env: ['VS_STANDIN_TOKEN'] }, 'env') && refusedBy({ approvalHost: 'a.example.test b.example.test' }, 'approvalHost') && refusedBy({ label: 'bad\u0007label' }, 'label') && refusedBy({ verbs: { ...DECL.verbs, status: ['standin\nstate'] } }, 'verbs.status') && refusedBy({ approvalLine: { before: 'x', codeWord: 'two words' } }, 'approvalLine.codeWord'),
  'a multi-word or pathed command, a secret-shaped env name, two hosts, a control character in the label or a verb, a code word of two words: each refused by its field');
ok(refusedBy({ statusReading: { ...DECL.statusReading, signedOut: { exits: [0] } } }, 'statusReading.signedOut.exits') && refusedBy({ statusReading: { ...DECL.statusReading, expiresAt: { field: 'until', unit: 'days' } } }, 'statusReading.expiresAt.unit') && refusedBy({ extra: 1 }, 'extra'),
  'a zero exit declared as «signed out», an expiry unit outside iso / s / ms, a field no declaration has: each refused by name');
// r6784 (4): THE RUNTIME FACTS ARE NEVER TAKEN FROM A REQUEST
for (const k of ['lastReading', 'waiters']) { const v = CM.validateDeclaration({ ...decl(), [k]: k === 'waiters' ? ['c1'] : { signedIn: true } }); ok(!v.ok && v.code === 'runtime_fact' && v.field === k, `r6784 (4): a declaration carrying «${k}» is refused by name (runtime_fact)`, v); }
{ const before = { ...v0.row }, label = CM.validateDeclaration({ label: 'Renamed' }, { existing: before }), cmd = CM.validateDeclaration({ command: 'vs-standin-gate2' }, { existing: before }),
    verb = CM.validateDeclaration({ verbs: { ...DECL.verbs, status: ['standin-state', '--standin-all'] } }, { existing: before }), rule = CM.validateDeclaration({ statusReading: { ...DECL.statusReading, account: 'standin_ticket' } }, { existing: before }), host = CM.validateDeclaration({ approvalHost: 'gate2.example.test' }, { existing: before });
  ok(CM.readingKept(before, label.row) && !CM.readingKept(before, cmd.row) && !CM.readingKept(before, verb.row) && !CM.readingKept(before, rule.row) && CM.readingKept(before, host.row),
    'r6784 (4): an edit of the label (or the approval host) keeps the last reading; of the command, a verb or the reading rule clears it', [label.ok, cmd.ok, verb.ok, rule.ok, host.ok]); }

// ── the reading ──
console.log('the status reading: signed in = a zero exit AND the declared fields; else the declared exit or «unknown»');
const RS = (exit, body) => CM.readStatus(v0.row, { exit, stdout: typeof body === 'string' ? body : J(body) });
const r1 = RS(0, { standin_holder: 'p@example.test', standin_ticket: 's1', standin_until: '2026-12-08T10:00:00Z' }), r2 = RS(0, { standin_holder: 'p', standin_ticket: 's1' }), r3 = RS(0, { standin_holder: 'p' }), r4 = RS(3, ''), r5 = RS(1, ''), r6 = RS(0, 'not json'), r7 = CM.readStatus(v0.row, { exit: null, stdout: '' });
ok(r1.signedIn === true && r1.expiresAt === Date.parse('2026-12-08T10:00:00Z') && r1.account === 'p@example.test', 'a zero exit with every declared field: signed in, the expiry from its declared field, the account', r1);
ok(r2.signedIn === true && r2.expiresAt === null, 'signed in with no expiry field in the answer: the expiry null («unknown»), never a guess', r2);
ok(r3.signedIn === 'unknown' && /standin_ticket/.test(r3.why) && r4.signedIn === false && r5.signedIn === 'unknown' && r6.signedIn === 'unknown' && r7.signedIn === 'unknown',
  'a missing declared field, an undeclared non-zero exit, an answer that is not JSON, no exit at all: «unknown»; the declared exit: signed out', [r3, r4, r5, r6, r7].map((x) => [x.signedIn, x.why]));
{ const s = CM.validateDeclaration(decl({ statusReading: { ...DECL.statusReading, expiresAt: { field: 'standin_meta.standin_until_s', unit: 's' } } })).row;
  const r = CM.readStatus(s, { exit: 0, stdout: J({ standin_holder: 'p', standin_ticket: 's', standin_meta: { standin_until_s: 1796086625 } }) });
  ok(r.expiresAt === 1796086625000, 'an expiry declared in seconds under a nested field reads as its instant', r); }

// ── the link verdict: https, no user part, the host AND the port equal (r6784 (3)) ──
console.log('the link verdict');
const LV = (url, h = HOST) => CM.linkVerdict(url, { approvalHost: h });
const lv = {
  good: LV('https://gate.example.test/standin-confirm?c=1'), caseOnly: LV('https://GATE.Example.TEST/standin-confirm'), http: LV('http://gate.example.test/standin-confirm'), other: LV('https://evil.example.test/standin-confirm'),
  suffix: LV('https://gate.example.test.evil.example.test/'), user: LV('https://gate.example.test@evil.example.test/'), userPart: LV('https://u:p@gate.example.test/'), empty: LV(''), rel: LV('/standin-confirm'),
  port: LV('https://gate.example.test:8443/x'), dflt443: LV('https://gate.example.test:443/x'), dot: LV('https://gate.example.test./x'), addr: LV('https://192.0.2.10/x'),
  withPort: LV('https://gate.example.test:8443/x', 'gate.example.test:8443'), withPortNone: LV('https://gate.example.test/x', 'gate.example.test:8443'), none: CM.linkVerdict('https://gate.example.test/', {}),
};
ok(lv.good.ok && lv.caseOnly.ok && lv.dflt443.ok && lv.withPort.ok, 'admitted: the declared host, the same name in other letter case, the default port written out, a declared port matched', lv);
ok(lv.http.code === 'not_https' && lv.other.code === 'another_host' && lv.suffix.code === 'another_host' && lv.user.code === 'user_part' && lv.userPart.code === 'user_part' && lv.empty.code === 'not_a_link' && lv.rel.code === 'not_a_link',
  'refused by name: http, another host, a lookalike suffix, a declared host used as a user part (the link\'s host is another), a user part, an empty and a relative link', Object.fromEntries(Object.entries(lv).map(([k, v]) => [k, v.code || 'ok'])));
ok(lv.port.code === 'another_port' && lv.withPortNone.code === 'another_port' && lv.dot.code === 'trailing_dot' && lv.addr.code === 'another_host' && lv.none.code === 'no_declared_host',
  'r6784 (3): another port of the same name, a trailing dot, an address literal where a name was declared, no declared host: refused', [lv.port.code, lv.withPortNone.code, lv.dot.code, lv.addr.code, lv.none.code]);
{ const idn = LV('https://gäte.example.test/standin-confirm'), redir = LV('https://evil.example.test/?next=https://gate.example.test/'), redir2 = LV('https://evil.example.test/gate.example.test'), pathOk = LV('https://gate.example.test/evil.example.test');
  ok(idn.code === 'another_host' && redir.code === 'another_host' && redir2.code === 'another_host' && pathOk.ok === true,
    'an internationalised name (its punycode is another host), a redirect-looking query or path naming the declared host on another host: refused; a path naming another host on the declared host is the declared host', [idn.code, redir.code, redir2.code, pathOk.ok]); }
{ const portless = M.load('src/connection-model.js', edit(MODEL, "  if ((wantPort ? wantPort[1] : '') !== port) return", "  if (false) return", 'src/connection-model.js'), 'portless');
  ok(portless.linkVerdict('https://gate.example.test:8443/x', { approvalHost: HOST }).ok === true, 'RED: with the port compare out of a copy of the model, another port of the same name is admitted (the port legs above can fail)'); }
ok(JSON.stringify(Object.keys(CM.useLine({ at: 1, conversation: 'c1', connection: 'cn-0123456789ab', verdict: 'used', head: 'x'.repeat(500), by: 'job' }))) === JSON.stringify(['at', 'connection', 'conversation', 'job', 'verdict']) && CM.useLine({ at: 1, conversation: 'c1', connection: 'cn-0123456789ab', verdict: 'maybe' }) === null && CM.useLine({ at: 1, connection: 'cn-0123456789ab', verdict: 'used' }) === null && CM.REFUSALS.length === 6,
  'the use line (U4, 主开发 r10857 (8)): when, which connection, the conversation or the job, the verdict by its code — NO word of the command (a head handed in is dropped), a closed verdict, a caller; the six runtime refusals closed');

// ── ③ ONE GRANT ROW, ONE VERDICT, ONE WRITER ──
console.log('③ the grant door `connection`');
{ const gs = GS.create({ memory: true });
  const id = 'cn-0123456789ab';
  const w = gs.set('connection', id, { to: [{ kind: 'conversation', key: 'c1' }] }, 'user'), bad = gs.set('connection', 'nope', { to: [{ kind: 'conversation', key: 'c1' }] }, 'user');
  const rows = gs.rowsFor('connection', id);
  ok(GM.DOORS.includes('connection') && w.ok && bad.code === 'bad_resource' && GM.admits(rows, { conversationKey: 'c1' }).ok && GM.admits(rows, { conversationKey: 'c2' }).code === 'not_granted' && GM.admits([], { conversationKey: 'c1' }).ok === false,
    '③ the door is in DOORS; its row is written by the grants store, a resource outside the id grammar refused bad_resource; admits answers the granted conversation and refuses another (no row = nobody)', [w.ok, bad.code]); }

// ── ⑤ THE STORE: the store writer, the mirror, the order of a removal ──
console.log('⑤ the store');
function fakeWriter({ landed = true } = {}) { const calls = []; return { calls, dirty: (file, o) => { calls.push({ file, name: o.name, produce: o.produce, mode: o.mode }); }, durable: () => Promise.resolve(landed) }; }
function fakeWss() { const msgs = []; return { msgs, clients: new Set([{ readyState: 1, send: (m) => msgs.push(JSON.parse(m)) }]) }; }
const STORE = read('src/server/connections-store.js');
const syncWrites = (src) => (src.match(/\b(?:writeFileSync|renameSync|writeJsonAtomic|appendFileSync)\s*\(/g) || []).length;
ok(syncWrites(STORE) === 0 && /W\(\)\.dirty\(FILE, \{ name: 'connections\.write'/.test(STORE) && /W\(\)\.durable\(FILE, \{ press \}\)/.test(STORE), '⑤ the store writes only through the store writer (dirty, then its landing): no synchronous write of its own');
ok(syncWrites(edit(STORE, "      W().dirty(FILE, {", "      fs.writeFileSync(FILE, docOf()); W().dirty(FILE, {", 'src/server/connections-store.js')) === 1, '⑤ RED: a synchronous write planted in a copy of the store is counted');
const live = async () => {
  const W1 = fakeWriter(), wss = fakeWss(), gs = GS.create({ memory: true });
  const st = CS.create({ dataDir: dirOf('s1'), wss, grants: gs, writer: W1, log: { warn: () => { } } });
  const d = await st.declare(decl());
  const id = d.row && d.row.id;
  const doc = W1.calls.length ? JSON.parse(W1.calls[W1.calls.length - 1].produce()) : null;
  ok(d.ok && CM.ID_RE.test(id) && d.row.lastReading === null && d.row.waiting === 0 && W1.calls.some((c) => c.name === 'connections.write' && c.mode === 0o600) && !!doc && doc.v === 1 && doc.connections[0].id === id,
    '⑤ a declaration: a minted id, no reading, no waiter; handed to the writer (0600) as the whole document', { d, n: W1.calls.length });
  ok(wss.msgs.some((m) => m.type === 'state-sync' && m.store === 'connections' && m.op === 'set' && m.key === id && m.value && m.value.label === 'Stand-in gate'), '⑤ the mirror carries the declaration to every open page (state-sync «connections»)', wss.msgs.slice(-2));
  const rf = await st.declare({ ...decl(), waiters: ['c9'] });
  ok(!rf.ok && rf.code === 'runtime_fact', 'r6784 (4): the store refuses a declaration carrying a runtime fact by name', rf);
  gs.set('connection', id, { to: [{ kind: 'conversation', key: 'c1' }] }, 'user');
  // the order: the grants first, then the row
  let seenRow = null; const gsSpy = { remove: (door, res) => { seenRow = !!st2.get(res); return gs.remove(door, res); } };   // the store being removed from (st2, below): did its row still stand?
  const st2 = CS.create({ dataDir: dirOf('s2'), wss: fakeWss(), grants: gsSpy, writer: fakeWriter(), log: { warn: () => { } } });
  const d2 = await st2.declare(decl()); gs.set('connection', d2.row.id, { to: [{ kind: 'conversation', key: 'c1' }] }, 'user');
  const rm = await st2.remove(d2.row.id);
  ok(rm.ok && seenRow === true && !st2.get(d2.row.id) && gs.rowsFor('connection', d2.row.id).length === 0, 'r6784 (5): a removal drops the grant rows FIRST (the row still stood when they went), then the row', { rm, seenRow });
  const stF = CS.create({ dataDir: dirOf('s3'), wss: fakeWss(), grants: { remove: () => ({ ok: false, code: 'store_unreadable', error: 'held' }) }, writer: fakeWriter(), log: { warn: () => { } } });
  const d3 = await stF.declare(decl()); const rm3 = await stF.remove(d3.row.id);
  ok(!rm3.ok && rm3.code === 'grants_not_removed' && /stays/.test(rm3.error) && !!stF.get(d3.row.id), 'r6784 (5): grants that cannot be removed leave the row standing, said (never a row gone with its grants left)', rm3);
  // the reading kept or cleared by an edit (a row on disk with its reading: the hub's own fact, written by a later unit)
  const D4 = dirOf('s4'); const row4 = { id: 'cn-00000000abcd', ...v0.row, lastReading: { signedIn: true, expiresAt: null, account: 'p', asOf: 5 }, waiters: ['c1'] };
  fs.writeFileSync(path.join(D4, 'connections.json'), J({ v: 1, connections: [row4] }));
  const st4 = CS.create({ dataDir: D4, wss: fakeWss(), writer: fakeWriter(), log: { warn: () => { } } });
  const e1 = await st4.edit(row4.id, { label: 'Renamed' }), e2 = await st4.edit(row4.id, { command: 'vs-standin-gate2' });
  ok(e1.ok && !!e1.row.lastReading && e1.row.lastReading.signedIn === true && e1.row.waiting === 1 && e2.ok && e2.row.lastReading === null && e2.row.waiting === 1,
    'r6784 (4): through the store — the label edited keeps the reading; the command edited clears it; the waiters stay', [e1.row && e1.row.lastReading, e2.row && e2.row.lastReading]);
  const e3 = await st4.edit(row4.id, { lastReading: { signedIn: false } });
  ok(!e3.ok && e3.code === 'runtime_fact', 'r6784 (4): an edit carrying the last reading is refused by name', e3);
  const stN = CS.create({ dataDir: dirOf('s5'), wss: fakeWss(), writer: fakeWriter({ landed: false }), log: { warn: () => { } } });
  const dn = await stN.declare(decl());
  ok(!dn.ok && dn.code === 'not_written' && !!stN.get(dn.row.id), '⑤ a declaration not landed is said (not_written) and kept in memory, owed to the writer', dn);
  const D6 = dirOf('s6'); fs.mkdirSync(path.join(D6, 'connections.json'));
  const st6 = CS.create({ dataDir: D6, wss: fakeWss(), writer: fakeWriter(), log: { warn: () => { } } });
  const d6 = await st6.declare(decl());
  ok(!d6.ok && d6.code === 'store_unreadable' && st6.health().readable === false, '⑤ the store-read law: a store that cannot be read is held — a declaration refused by name, nothing written over it', d6);
};

// ── ④ THE DECLARE DOOR IS THE PERSON's (the list read too) ──
function harness(routesModule, { on = true, store }) {
  const handlers = {};
  const app = { get: (p, h) => { handlers['GET ' + p] = h; }, post: (p, h) => { handlers['POST ' + p] = h; }, put: (p, h) => { handlers['PUT ' + p] = h; }, delete: (p, h) => { handlers['DELETE ' + p] = h; } };
  routesModule.registerConnectionRoutes(app, { store, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined) });
  const call = async (key, headers, body = {}, params = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await handlers[key]({ headers, body, params }, res); return res; };
  return { call, handlers };
}
const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' };
const BEARER = { ...PAGE, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') };
const routes = async () => {
  console.log('④ the routes: the person\'s own page only');
  const st = CS.create({ dataDir: dirOf('r1'), wss: fakeWss(), writer: fakeWriter(), log: { warn: () => { } } });
  const H = harness(CR, { store: st });
  const g = await H.call('GET /api/connections', PAGE), gB = await H.call('GET /api/connections', BEARER), gN = await H.call('GET /api/connections', {});
  const p = await H.call('POST /api/connections', PAGE, decl()), pB = await H.call('POST /api/connections', BEARER, decl());
  const id = p.body && p.body.row && p.body.row.id;
  const u = await H.call('PUT /api/connections/:id', PAGE, { label: 'Renamed' }, { id }), uB = await H.call('PUT /api/connections/:id', BEARER, { label: 'x' }, { id });
  const dB = await H.call('DELETE /api/connections/:id', BEARER, {}, { id }), d = await H.call('DELETE /api/connections/:id', PAGE, {}, { id });
  ok(g.statusCode === 200 && g.body.on === true && Array.isArray(g.body.connections), '④ the person\'s page reads the list', g.body);
  // row B-fa62: over plain http the page's GET carries neither header (gN) and its POST an Origin
  const HTTP = { host: 'hub.example.test', origin: 'http://hub.example.test' }, gP = await H.call('POST /api/connections/read', HTTP), gPB = await H.call('POST /api/connections/read', { ...HTTP, authorization: BEARER.authorization }), gPN = await H.call('POST /api/connections/read', {});
  ok(gP.statusCode === 200 && JSON.stringify(gP.body) === JSON.stringify(g.body) && [gPB, gPN].every((r) => r.statusCode === 403 && r.body.code === 'owner_only'), '④ the page over plain http reads the same list by POST; a token caller and a request with no mark of the page are refused there too', [gP.statusCode, gPB.statusCode, gPN.statusCode]);
  ok([gB, pB, uB, dB].every((r) => r.statusCode === 403 && r.body.code === 'owner_only') && gN.statusCode === 403 && gN.body.code === 'owner_only', 'r6784 (2) / ④: a token caller is refused BY NAME on the list read and on every write (owner_only); a request with no mark of the owner\'s page too', [gB, pB, uB, dB, gN].map((r) => [r.statusCode, r.body.code]));
  ok(p.statusCode === 200 && p.body.ok && u.statusCode === 200 && u.body.row.label === 'Renamed' && d.statusCode === 200 && d.body.removed === id, 'the person\'s page declares, edits and removes', [p.statusCode, u.statusCode, d.statusCode]);
  const Hoff = harness(CR, { on: false, store: st });
  const pO = await Hoff.call('POST /api/connections', PAGE, decl()), gO = await Hoff.call('GET /api/connections', PAGE);
  ok(pO.statusCode === 409 && pO.body.code === 'connections_off' && gO.statusCode === 200 && gO.body.on === false, '⑤ the switch off (its default): a write is connections_off; the list says off', [pO.body, gO.body.on]);
  const pR = await H.call('POST /api/connections', PAGE, { ...decl(), lastReading: { signedIn: true } });
  ok(pR.statusCode === 400 && pR.body.code === 'runtime_fact', 'r6784 (4): a route body carrying a runtime fact is refused by name', pR.body);
  // RED: the verdict line out of a copy of the routes — the token caller passes
  const RS0 = read('src/routes/connections.js');
  const mut = M.load('src/routes/connections.js', edit(RS0, '    const why = WO.ownerPageWhy(req);\n', '    const why = null;\n', 'src/routes/connections.js'), 'ownerless');
  const Hm = harness(mut, { store: st });
  const gm = await Hm.call('GET /api/connections', BEARER);
  ok(gm.statusCode === 200, '④ RED: with the verdict line out of a copy of the routes, the token caller reads the list (the leg above can fail)', [gm.statusCode, gm.body && gm.body.code]);
};

// ── ⑤ THE SWITCH, ⑥ ONE TIER AND THE DOCUMENTS ──
const docs = () => {
  console.log('⑤ the switch · ⑥ one tier, the documents');
  const SCHEMA = read('src/lib/settings-schema.js');
  const row = /'connections\.cliLogins': \{\n\s+type: 'boolean', default: false,/.test(SCHEMA);
  const readers = [];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) walk(p); else if (/\.(?:js|mjs|cjs)$/.test(e.name) && /connections\.cliLogins/.test(fs.readFileSync(path.join(REPO, p), 'utf8'))) readers.push(p); } };
  walk('src');
  const ROUTES = read('src/routes/connections.js');
  const DLG_SW = read('src/lib/connection-sign-in.js').match(/connections\.cliLogins/g) || [];   // U2 follow (r7170): the refused press's door to the switch — a Settings door's target, never a read
  const LIST_SW = read('src/lib/connections-dialog.js').match(/connections\.cliLogins/g) || [];   // U4's follow (r10989 S4): the Connections dialog's redraw listener — its on and its off, never a read that decides
  ok(row && J(readers.sort()) === J(['src/agent-routes.js', 'src/lib/connection-sign-in.js', 'src/lib/connections-dialog.js', 'src/lib/settings-schema.js', 'src/routes/connections.js', 'src/server/connection-door.js', 'src/server/connection-engine.js']) /* U3: + the agent door's verdict and the tool flag (its gate) — serverSetting both */ && DLG_SW.length === 1 && read('src/lib/connection-sign-in.js').includes("settingsDoor(app, 'connections.cliLogins')")
    && LIST_SW.length === 2 && read('src/lib/connections-dialog.js').includes("app?.settings?.on?.('connections.cliLogins', onSwitch)") && read('src/lib/connections-dialog.js').includes("app?.settings?.off?.('connections.cliLogins', onSwitch)") && /serverSetting\('connections\.cliLogins'\) === true/.test(ROUTES), '⑤ the switch is a schema row (boolean, default false) read on the server by serverSetting in the routes only (the dialog only LISTENS, to redraw — U4\'s follow)', readers);
  const CI = read('scripts/ci.mjs');
  const rows = [...CI.matchAll(/\{ name: 'test-connection-model', tier: '(\w+)'/g)].map((m) => m[1]);
  ok(J(rows) === J(['fast']), '⑥ this suite sits in exactly one tier: fast', rows);
  const KB = read('docs/kb-file-structure.md'), API = read('docs/kb-api.md');
  ok(['src/connection-model.js', 'src/server/connections-store.js', 'src/routes/connections.js', 'src/server/connection-engine.js', 'src/lib/connection-sign-in.js'].every((f) => KB.includes(f)) && ['/api/connections', '/api/connections/:id', '/api/connections/:id/check', '/api/connections/:id/sign-in', '/api/connections/:id/sign-in/stop'].every((r) => API.includes(r)), '⑥ the file document names the three new files and the route document the routes');
};

// ── ⑦ U2's MODEL (主开发 r6825): the approval line's reader, the refusals by name, the round's shoulds ──
const u2model = () => {
  console.log('⑦ U2: the approval line read by its declared form; a shell and the loader names refused; one spelling of a host');
  const d = CM.validateDeclaration(decl()).row;
  const LINE = `${DECL.approvalLine.before} https://${HOST}/standin-confirm ${DECL.approvalLine.codeWord} STANDIN-7Q`;
  const a1 = CM.approvalOf(LINE, d), a2 = CM.approvalOf(`${DECL.approvalLine.before} https://elsewhere.example.test/standin-confirm ${DECL.approvalLine.codeWord} STANDIN-7Q`, d);
  const a3 = CM.approvalOf(`some other words https://${HOST}/standin-confirm ${DECL.approvalLine.codeWord} STANDIN-7Q`, d), a4 = CM.approvalOf(`${DECL.approvalLine.before} https://${HOST}/x otherword STANDIN-7Q`, d);
  ok(a1 && a1.link === `https://${HOST}/standin-confirm` && a1.code === 'STANDIN-7Q' && a1.refusal === null, '⑦ approvalOf: the declared form gives the link (its address passed the verdict) and the code', a1);
  ok(a2 && a2.link === null && a2.code === 'STANDIN-7Q' && a2.refusal === 'another_host', '⑦ approvalOf: an address on another host gives NO link (refused by name), the code as text', a2);
  ok(a3 === null && a4 === null && CM.approvalOf(LINE, CM.validateDeclaration(decl({ approvalLine: null })).row) === null, '⑦ approvalOf: a line not of the declared form, another code word, or no declared form reads nothing', [a3, a4]);
  const sh = ['bash', 'zsh', 'sh', 'Bash5', 'busybox'].map((c) => CM.validateDeclaration(decl({ command: c }))), ln = ['env', 'sudo', 'xargs'].map((c) => CM.validateDeclaration(decl({ command: c })));
  ok(sh.every((v) => !v.ok && v.field === 'command' && /is a shell/.test(v.why)) && ln.every((v) => !v.ok && v.field === 'command' && /starts the program its words name/.test(v.why)) && CM.validateDeclaration(decl()).ok, 'r6825 (d): a SHELL as the declared command, and a program that starts the program its words name, are refused by name (the stand-in passes)', [...sh, ...ln].map((v) => v.why));
  const ev = ['PATH', 'LD_PRELOAD', 'LD_LIBRARY_PATH', 'DYLD_INSERT_LIBRARIES', 'NODE_OPTIONS', 'path'].map((n) => CM.validateDeclaration(decl({ env: [n] })));
  ok(ev.every((v) => !v.ok && v.field === 'env' && /hub's to set/.test(v.why)), 'r6825 (d): the PATH and the loader names as declared plain names are refused by name', ev.map((v) => v.why));
  const MODEL0 = read('src/connection-model.js');
  { const noShell = M.load('src/connection-model.js', edit(MODEL0, '    if (SHELLS.includes(base)) return', '    if (false) return', 'src/connection-model.js'), 'shell-admitted');
    ok(noShell.validateDeclaration(decl({ command: 'bash' })).ok === true, '⑦ RED: a copy of the model without the shell refusal admits «bash» (the leg above can fail)'); }
  const inh = CM.readStatus(CM.validateDeclaration(decl({ statusReading: { signedIn: { fields: ['constructor'] } } })).row, { exit: 0, stdout: '{}' });
  ok(inh.signedIn === 'unknown', 'U1\'s round: an inherited name («constructor») is never a present field — `{}` with a zero exit reads unknown', inh);
  { const inMut = M.load('src/connection-model.js', edit(MODEL0, '!Object.prototype.hasOwnProperty.call(v, p)', '!(p in v)', 'src/connection-model.js'), 'inherited');
    ok(inMut.readStatus(inMut.validateDeclaration(decl({ statusReading: { signedIn: { fields: ['constructor'] } } })).row, { exit: 0, stdout: '{}' }).signedIn === true, '⑦ RED: with `p in v` (the U1 form) the inherited name reads «signed in»'); }
  const h6 = CM.validateDeclaration(decl({ approvalHost: '[2001:db8:0:0::1]:8443' })), hU = CM.validateDeclaration(decl({ approvalHost: 'bücher.example.test' }));
  ok(h6.ok && h6.row.approvalHost === '[2001:db8::1]:8443' && CM.linkVerdict('https://[2001:db8::1]:8443/x', h6.row).ok && hU.ok && hU.row.approvalHost === 'xn--bcher-kva.example.test' && CM.linkVerdict('https://bücher.example.test/x', hU.row).ok, 'U1\'s round: a declared host in ONE spelling — an IPv6 literal compressed, a Unicode name in punycode — and its own link passes', [h6.row && h6.row.approvalHost, hU.row && hU.row.approvalHost]);
  const td = CM.linkVerdict(`https://${HOST}./standin-confirm`, d);
  ok(!td.ok && td.code === 'trailing_dot', 'U1\'s round: a link host with a trailing dot is refused by its own name', td);
};

await live();
await routes();
u2model();
docs();
report();
