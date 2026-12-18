#!/usr/bin/env node
// B-ae8c THE JOURNAL'S WORD FOR AN ACCOUNT (主开发 r11965 / r11972 W1 / r12001, lane hub-loop-stalls): PURE src/account-pool-auto.js
// journalWordOf — the ONE spelling every journal line prints an account through where a name lookup stood (the pool engine,
// auto-resume and reading-repair require it from this pure module; nameKindOf and lagReasonJournal beside it). The journal is
// carried off the machine (src/opslog.js, the incident ring): personNameOf / rowWordOf / labelOf never printed a value holding an
// at-sign, and a key or a name printed raw in their place could. THE LAW: a row's id prints as itself; a name of the EMAIL kind, and
// any value holding an at-sign, prints as its KIND and never its value («email:…»); an org or acct kind keeps its code; nothing → «?».
//   ① a row's id, a pool's id, an acct and an org key: as themselves
//   ② an email-kind name (bare and with its harness prefix), a bare address, an acct key holding an at-sign: the kind, never the value
//   ③ nothing → «?» (as the lookup said)
//   ④ RED: a copy without the guard prints the address
//   ⑥ (主开发 r12001) ONE SPELLING: nameKindOf reads the kinds; the engine requires the three from the pure module and defines none
//   ⑤ (主开发 r11988 (1)) lagReasonJournal — a reading-lag reason names the account by the key it was handed, raw: the journal's twin
//      words that key as journalWordOf does (an email-kind key or an at-sign: its kind; a row's id: the reason unchanged); RED: a copy
//      that hands the reason back as it came prints the address
// Every address here is built at run time (no address literal in the tree).
// Run: node scripts/test-journal-account-word.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // FIRST after node's own (B-ba47; r1857: the pick's import-order rule)
import { mutantCopies } from './mutant-copy.mjs';
import { anchored, scratch } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 600) : '')); } };
const F = 'src/account-pool-auto.js', ENGINE = 'src/server/usage-pool-engine.js';
const ADDR = ['person.one', 'example.org'].join('@'), ODD = ['odd', 'example.org'].join('@');
const leaks = (out) => out.includes('@') || out.includes('person.one') || out.includes('odd');

const E = require(path.join(REPO, F)), W = E.journalWordOf;   // the PURE module alone: no engine is required
console.log('① A ROW\'S ID, A POOL\'S ID, AN ACCT AND AN ORG KEY — as themselves');
{
  const same = ['sub-a', 'pool-0123456789ab', 'acct:sub-a', 'org:0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0', 'pv-claude-x'];
  const out = same.map((v) => W(v));
  ok(out.every((o, i) => o === same[i]), `each prints as itself (${out.join(', ')})`, out);
}
console.log('② AN EMAIL-KIND NAME, A BARE ADDRESS, AN AT-SIGN IN ANOTHER KIND — the kind, never the value');
{
  const asked = [`email:${ADDR}`, `claude:email:${ADDR}`, ADDR, `acct:${ODD}`];
  const out = asked.map((v) => W(v));
  ok(out[0] === 'email:…' && out[1] === 'email:…' && out[2] === 'email:…' && out[3] === 'acct:…' && out.every((o) => !leaks(o)),
    `the kind alone (${out.join(', ')}) — no at-sign, no part of the address`, out);
}
console.log('③ NOTHING — «?», as the lookup said');
ok(W(null) === '?' && W(undefined) === '?' && W('') === '?', 'null, undefined and the empty string print «?»', [W(null), W(undefined), W('')]);
console.log('④ RED — a copy without the guard prints the address');
{
  const src = fs.readFileSync(path.join(REPO, F), 'utf8'), guard = "  if (k === 'email' || s.includes('@')) return `${k || 'email'}:…`;\n";
  const n = src.split(guard).length - 1;
  ok(n === 1, `the guard's line stands once in the pure module (${n})`);
  if (n === 1) {
    const M = mutantCopies('journal-account-word', REPO), R = M.load(F, src.replace(guard, ''), 'no-guard');
    const out = R.journalWordOf(`email:${ADDR}`);
    ok(leaks(out), 'RED (the guard gone): the email-kind name prints its address', out.replace('@', ' at '));
  }
}
console.log('⑤ A READING-LAG REASON — the journal\'s twin words its key as journalWordOf does');
{
  const RL = require(path.join(REPO, 'src/reading-lag.js'));
  const win = (d) => ({ sevenDay: { utilization: 0.5, resetsAt: d } }), T = 1797300000;
  const mailKey = `claude:email:${ADDR}`, rowKey = 'sub-0a1b2c3d4e5f';
  const dm = RL.decideReadingTarget({ key: mailKey, readingWindow: win(T), windows: { [mailKey]: win(T + 3 * 86400), 'sub-other': win(T) } });
  const dr = RL.decideReadingTarget({ key: rowKey, readingWindow: win(T), windows: { [rowKey]: win(T + 3 * 86400), 'sub-other': win(T) } });
  const tm = E.lagReasonJournal(dm.reason, mailKey), tr = E.lagReasonJournal(dr.reason, rowKey);
  ok(dm.action === 'refile' && leaks(String(dm.reason)), `the scene: reading-lag's own reason holds the email-kind key it was handed (${dm.action})`, String(dm.reason).replace('@', ' at '));
  ok(!leaks(tm) && tm.includes('email:…') && tm.includes('matches exactly one account'), `the twin says its kind and keeps the rest of the words (${tm})`, tm);
  ok(tr === dr.reason && tr.includes(rowKey), 'a row\'s id: the reason comes back unchanged', tr);
  ok(E.lagReasonJournal(null, mailKey) === '' && E.lagReasonJournal('no key here', null) === 'no key here', 'nothing, or no key: the words as they came');
  const fsrc = fs.readFileSync(path.join(REPO, F), 'utf8'), body = "  return w === k ? s : s.split(k).join(w);\n";
  const nb = fsrc.split(body).length - 1;
  ok(nb === 1, `the twin's line stands once in the pure module (${nb})`);
  if (nb === 1) {
    const M2 = mutantCopies('journal-lag-reason', REPO), R2 = M2.load(F, fsrc.replace(body, '  return s;\n'), 'reason-as-came');
    ok(leaks(R2.lagReasonJournal(dm.reason, mailKey)), 'RED (the reason handed back as it came): the address is in the journal\'s words');
  }
}
console.log('⑥ ONE SPELLING — nameKindOf\'s kinds, and the engine defines none of the four (it requires them from the pure module)');
{
  const kinds = [[`email:${ADDR}`, 'email'], [`claude:email:${ADDR}`, 'email'], ['org:0f1e2d3c', 'org'], ['codex:acct:sub-a', 'acct'], ['sub-a', null], ['', null], [null, null]];
  const got = kinds.map(([v]) => E.nameKindOf(v));
  ok(got.every((g, i) => g === kinds[i][1]), `email, org and acct kinds past a harness prefix; a row's id and nothing have none (${JSON.stringify(got)})`, got);
  const eng = fs.readFileSync(path.join(REPO, ENGINE), 'utf8');
  const defs = ['nameKindOf', 'journalWordOf', 'journalTextOf', 'lagReasonJournal'].filter((f) => new RegExp(`\\bfunction ${f}\\(|\\b(?:const|let|var) ${f}\\s*=`).test(eng));
  ok(defs.length === 0 && eng.includes("const { nameKindOf, journalWordOf, journalTextOf, lagReasonJournal } = require('../account-pool-auto.js');"), `the engine defines none of the four and requires them from the pure module (defined there: ${defs.join(', ') || 'none'})`, defs);
}
console.log('⑦ AN EVENT NAMES NO ADDRESS AND NO PLACE UNDER A HOME (主开发 r13219 / r13220) — THE SEAM: src/telemetry.js record → _clean → eventText');
{
  // every event of the hub (global.__vsEvent) and of a page (POST /api/telemetry) is recorded through Telemetry.record: its name and its
  // detail pass the journal's two masks there — an address its journal word, a secret shape redacted, a path under a home its fixed words
  const TEL = 'src/telemetry.js', TSRC = fs.readFileSync(path.join(REPO, TEL), 'utf8');
  const home = require('os').homedir(), place = path.join(home, 'clients', 'acme-merger', 'notes.md');
  const tok = ['gh', 'p', '_'].join('') + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';   // a token's shape, built at run time
  const planted = [
    { name: 'wall-taken-back', detail: ADDR },                                    // a raw address key
    { name: 'rate-limit-lane', detail: `${ADDR}:sevenDay` },                      // glued to its lane (the call site's word keeps the lane)
    { name: 'local-disc-snap-failed', detail: `ENOENT: no such file or directory, open '${place}'` },
    { name: 'codex-reset-credit-failed', detail: `the CLI said: token ${tok} refused` },
    { name: `acp-unknown-update:${ADDR}`, detail: 'session/update' },             // the name is masked too
    { name: 'pool-member-serve-restored', detail: 'sub-0123456789ab' },           // a row's id: itself (the operator joins it to the journal)
  ];
  // 主开发 r13227: EVERY KIND THAT LEAVES BY THE FORWARDER — an error's and a server-error's name, detail AND STACK, a metric's
  // attribution, a trace's dump: the same masks line by line; a frame keeps its file inside the install and its line
  const kinds = (D) => {
    const install = path.dirname(path.resolve(D)), INST = '[the install]', HOMEW = '[a path under the home folder]';
    const stack = `TypeError: cannot read ${ADDR}\n    at f (${install}/src/telemetry.js:88:9)\n    at g (${home}/elsewhere/y.js:5:1)`;
    return { INST, HOMEW, planted: [
      { kind: 'error', name: `TypeError: cannot read ${place}`, detail: ADDR, stack },
      { kind: 'server-error', name: `EACCES: permission denied, open '${place}'`, stack },
      { kind: 'metric', name: 'srv-loop-hold-ms', value: 7, detail: `blocked · f (${home}/proj/x.js:3:1) · ${ADDR}` },
    ] };
  };
  const recordAll = (TelemetryClass, tag) => {
    const D = scratch(`journal-word-events-${tag}`); fs.mkdirSync(D, { recursive: true }); const T = new TelemetryClass({ dataDir: D, version: 'test' });
    const K = kinds(D);
    return { ev: planted.map((ev) => T.record({ kind: 'event', ...ev })), other: K.planted.map((r) => T.record(r)), K, T };
  };
  const got = recordAll(require(path.join(REPO, TEL)).Telemetry, 'n'), rec = got.ev, flat = JSON.stringify(rec);
  ok(!leaks(flat) && !flat.includes('acme-merger') && !flat.includes(place) && !flat.includes(tok) && rec[0].detail === 'email:…' && rec[5].detail === 'sub-0123456789ab' && !leaks(rec[4].name),
    `every planted event's name and detail recorded with no address, no place under the home, no secret shape (${JSON.stringify(rec.map((r) => [r.name, r.detail]))}); a row's id stays itself`, rec);
  const [er, se, me] = got.other, flatO = JSON.stringify(got.other), frames = (r) => String(r.stack).split('\n');
  ok(!leaks(flatO) && !flatO.includes('acme-merger') && !flatO.includes('elsewhere') && !flatO.includes('/proj/')
    && frames(er)[1] === `    at f (${got.K.INST}/src/telemetry.js:88:9)` && frames(er)[2] === `    at g (${got.K.HOMEW}:5:1)` && frames(se).length === 3 && me.value === 7 && me.name === 'srv-loop-hold-ms',
    `r13227 the other kinds: an error's and a server-error's name, detail and stack, a metric's attribution — no address, no place under the home; a frame keeps its file in the install and its line («${frames(er)[1].trim()}»), one under the home its fixed words («${frames(er)[2].trim()}»); a metric's number untouched`, got.other);
  // THE COST ON THE LOOP (主开发 r13227: said, measured): one full-size trace (64 KiB, an address and a place under the home in it) masked
  const big = Array.from({ length: 1300 }, (_, i) => `row ${i} scroll ${i * 7} ${'p'.repeat(24)} ${i % 97 === 0 ? ADDR : 'top'} ${i % 131 === 0 ? place : 'x'}`).join('\n').slice(0, 65536);
  const t0 = performance.now(), tr = got.T.record({ kind: 'trace', name: 'chat-scroll-jump', detail: big }), traceMs = performance.now() - t0;
  ok(!leaks(tr.detail) && !tr.detail.includes('acme-merger') && tr.detail.split('\n').length === big.split('\n').length,
    `a full-size trace (${big.length} B, ${big.split('\n').length} lines) masked line by line: no address, no place under the home, every line kept — ${traceMs.toFixed(1)} ms on the loop`, { traceMs });
  // RED: the seam without the mask — a copy of the module whose _clean hands the name, the detail and the stack on as they came
  const M = mutantCopies('journal-word-events', REPO);
  const red = anchored(anchored(anchored(TSRC, "      name: isEvent ? this.eventText(String(ev.name || ''), 120) : this.recordText(String(ev.name || ''), 120),\n", "      name: String(ev.name || '').slice(0, 120),\n", 'the name unmasked'),
    "      detail: ev.detail != null ? (isEvent ? this.eventText(detailTextOf(ev.detail), 2000) : this.recordText(detailTextOf(ev.detail), ev.kind === 'trace' ? 65536 : 2000)) : undefined,   // r13581 small 1: an object's words, never «[object Object]»\n",
    "      detail: ev.detail != null ? String(ev.detail).slice(0, ev.kind === 'trace' ? 65536 : 2000) : undefined,\n", 'the detail unmasked'),
    "      stack: ev.stack != null ? this.recordText(String(ev.stack), 4000) : undefined,\n", "      stack: ev.stack != null ? String(ev.stack).slice(0, 4000) : undefined,\n", 'the stack unmasked');
  const gotR = recordAll(M.load(TEL, red, 'no-mask').Telemetry, 'r'), flatR = JSON.stringify(gotR.ev) + JSON.stringify(gotR.other);
  ok(leaks(flatR) && flatR.includes('acme-merger') && flatR.includes(tok) && flatR.includes('elsewhere'), 'RED (a seam with no mask): the address, the place under the home, the token and the stack\'s home frame recorded as they came', '(red formed)');
  // THE STREAM READER's EVENT (主开发 r13220): a dropped line's event keeps the fault's code or name, never the line's head — a person's
  // words in its first characters, and the parse error's own message that quotes them
  const CSJ = 'src/server/stdout/claude-stream-json.js', CSRC = fs.readFileSync(path.join(REPO, CSJ), 'utf8');
  const EXPORT = 'module.exports = { protocol, create, setHelperRearm };';
  const withDrop = (src) => anchored(src, EXPORT, 'module.exports = { protocol, create, setHelperRearm, noteDroppedLine };', 'the drop exported for the leg');
  const WORDS = 'my private words about the merger';
  const dropped = (mod) => {
    const line = `{"type":"user","text":"${WORDS} …`;   // a line that looks like a record and does not parse
    let err = null; try { JSON.parse(line); } catch (e) { err = e; }
    const seen = [], keep = global.__vsEvent; global.__vsEvent = (n, d) => seen.push([n, String(d)]);
    try { mod.noteDroppedLine({}, 'sess-words', 'cli-unparsable-line', line, err); } finally { global.__vsEvent = keep; }
    return seen;
  };
  const ev = dropped(M.load(CSJ, withDrop(CSRC), 'drop-exported'));
  ok(ev.length === 1 && ev[0][0] === 'cli-unparsable-line' && /^#1 SyntaxError$/.test(ev[0][1]) && !ev[0][1].includes('private') && !ev[0][1].includes('merger'),
    `the stream reader's dropped-line event: «${ev[0] && ev[0][1]}» — the fault by its name, none of the line's words`, ev);
  // RED: the event as it was at fab9b46e5 (the error's message and the line's first 60 characters)
  const OLD = "  global.__vsEvent?.(kind, `#${n} ${String(err?.message || err).slice(0, 80)} | ${JSON.stringify(line.slice(0, 60))}`);";
  const NEW = "  global.__vsEvent?.(kind, `#${n} ${(err && typeof err === 'object' && (err.code || err.name)) || 'error'}`);";
  const evR = dropped(M.load(CSJ, withDrop(anchored(CSRC, NEW, OLD, 'the old event: the message and the line head')), 'drop-old'));
  ok(evR.length === 1 && evR[0][1].includes('private words'), `RED (the event as it was): the line's words recorded («${evR[0] && evR[0][1].slice(0, 80)}»)`, evR);
}
console.log('⑧ THE FOLLOW OF ROUND 297 (主开发 r13581): the mask before the cut, the hub\'s own route word, a notice\'s kind, an object\'s words, the tilde and the linked data folder, the body a forwarder receives');
{
  const TEL = 'src/telemetry.js', TSRC = fs.readFileSync(path.join(REPO, TEL), 'utf8'), Tel = require(path.join(REPO, TEL)).Telemetry;
  const M8 = mutantCopies('journal-word-follow', REPO);
  const fresh = (tag, Cls = Tel, dataDir = null) => { const D = dataDir || scratch(`journal-word-follow-${tag}`); fs.mkdirSync(D, { recursive: true }); return new Cls({ dataDir: D, version: 'test' }); };
  // MUST 1: an address ACROSS the 120 bound of a server-error's name (its first 110 characters, a blank, then the address)
  const PERSON = 'jane.doe.person', nm = 'E'.repeat(110) + ` ${PERSON}@example.org tail`;
  const r1 = fresh('cut').record({ kind: 'server-error', name: nm });
  ok(!r1.name.includes('jane') && !r1.name.includes('@') && r1.name.length <= 120 && r1.name.startsWith('E'.repeat(110)),
    `MUST 1: an address across the 120 bound of a server-error's name is masked BEFORE the cut — no person part left («…${r1.name.slice(100)}»)`, r1.name);
  const CUT = "      const t = this._place(pre.split('\\n').map((ln) => this._words(ln, max + MASK_PAST)).join('\\n'));\n      return t.length > max ? t.slice(0, max) : t;\n";
  const cutFirst = M8.load(TEL, anchored(TSRC, CUT, "      return this._place(String(s).slice(0, max).split('\\n').map((ln) => this._words(ln, max)).join('\\n'));\n", 'the tip\'s order: the cut, then the mask'), 'cut-first').Telemetry;
  const r1R = fresh('cut-red', cutFirst).record({ kind: 'server-error', name: nm });
  ok(r1R.name.includes('jane.doe.') && !r1R.name.includes('@'), `RED (the tip's order, the cut before the mask): the address's person part recorded with no at-sign to know it by («…${r1R.name.slice(100)}»)`, r1R.name);
  // 主开发 r13742: a text that OPENS with one unbroken run longer than its bound and MASK_PAST has no blank to cut back to — it leaves
  // as a plain word that says so, never as an empty text (no sender of that shape today: the leg plants one)
  const RUN = 'R'.repeat(120 + 512 + 100), r1b = fresh('run').record({ kind: 'server-error', name: RUN });
  ok(r1b.name === '[a record text dropped: one unbroken run past its bound]', `r13742: a name that opens with one unbroken run past its bound leaves as a plain word («${r1b.name}»), never empty`, r1b.name);
  const silent = M8.load(TEL, anchored(TSRC, "        if (e === 0) return '[a record text dropped: one unbroken run past its bound]';\n", '', 'the run dropped with no word'), 'run-silent').Telemetry;
  const r1bR = fresh('run-red', silent).record({ kind: 'server-error', name: RUN });
  ok(r1bR.name === '', `RED (the follow as it stood: no word): that name leaves as an EMPTY text, a reader never told a text was dropped («${r1bR.name}»)`, r1bR.name);
  // MUST 2: A ROUTE IN AN EVENT IS THE HUB's OWN ROUTE WORD — the share's mount word alone; a route's pattern; else the API family
  const RW = Tel.routeWordOf;
  const words = {
    share: RW({ method: 'PUT', originalUrl: '/dav/Alice%20Private/merger/plan.md?lock=1' }),
    pattern: RW({ method: 'post', originalUrl: '/api/accounts/p-1/pin', baseUrl: '', route: { path: '/api/accounts/:poolId/pin' } }),
    mounted: RW({ method: 'GET', originalUrl: '/api/browser/handback', baseUrl: '/api/browser', route: { path: '/handback' } }),
    unmatched: RW({ method: 'GET', originalUrl: '/api/file/serve/home/alice/merger-notes.md' }),
    plain: RW({ method: 'GET', url: '/proxy/alice-site/page' }),
  };
  const ev2 = fresh('route').record({ kind: 'event', name: `slow-request ${words.share}`, value: 2400 });
  ok(words.share === 'PUT /dav' && words.pattern === 'POST /api/accounts/:poolId/pin' && words.mounted === 'GET /api/browser/handback' && words.unmatched === 'GET /api/file' && words.plain === 'GET /proxy'
    && ev2.name === 'slow-request PUT /dav' && !JSON.stringify(words).includes('lice'),
    `MUST 2: the hub's own route word — the share's mount word alone, a matched route's pattern, else the API family (${JSON.stringify(words)}); the slow request's event «${ev2.name}»`, words);
  const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const oldWord = (p) => p.split('/').slice(0, 4).join('/') || '/';
  ok(SRV.includes('_httpWin.slow.push({ route: Telemetry.routeWordOf(req), ms: Math.round(ms) });') && !SRV.includes("req.path.split('/').slice(0, 4)") && oldWord('/dav/Alice%20Private/merger/plan.md').includes('Alice'),
    'MUST 2: server.js\'s slow request takes that word — RED (the tip\'s word, the path\'s first segments): a request to the share names a person\'s folders («' + oldWord('/dav/Alice%20Private/merger/plan.md') + '»)');
  // THE SHOULD: a notice's KIND word alone leaves (the journal keeps its key)
  const NK = Tel.noticeKindOf;
  ok(NK('ctx-skip:projects/acme-merger/CLAUDE.md') === 'ctx-skip' && NK('codex-reset-fail-sess9-1797000000000') === 'codex-reset-fail' && NK('vault-use-per-scope-kept') === 'vault-use-per-scope-kept' && NK('') === 'notice'
    && SRV.includes("global.__vsEvent?.('server-notice', Telemetry.noticeKindOf(key));"),
    `the should: a server notice's event names its KIND alone («${NK('ctx-skip:projects/acme-merger/CLAUDE.md')}» for a skipped context file's key), server.js wired to it`);
  // SMALL 1: an object as a detail — its one known shape unwrapped, any other its keys — under the same masks
  const T1 = fresh('obj'), o1 = T1.record({ kind: 'event', name: 'machine-mount-failed', detail: { detail: `refused for ${ADDR}` } }), o2 = T1.record({ kind: 'event', name: 'mount-gone', detail: { why: 'gone', mount: 'm1' } });
  ok(o1.detail === 'refused for email:…' && o2.detail === '{"why":"gone","mount":"m1"}', `small 1: an object detail is its words — «${o1.detail}», «${o2.detail}» — never «[object Object]»`, [o1.detail, o2.detail]);
  // SMALL 3: a home path in its tilde form; the data folder's REAL path where the folder is a link
  const tl = fresh('tilde').record({ kind: 'event', name: 'open-failed', detail: 'open ~/notes/acme-plan.md failed' });
  const base = scratch('journal-word-follow-link'); fs.mkdirSync(path.join(base, 'real-data', 'channels'), { recursive: true });
  try { fs.symlinkSync(path.join(base, 'real-data'), path.join(base, 'data-link')); } catch { }
  const Tlk = fresh('link', Tel, path.join(base, 'data-link')); await Tlk._realAsk;   // r13587: the real path is asked OFF the loop — the leg waits for its answer
  const lk = Tlk.record({ kind: 'event', name: 'read-failed', detail: `open '${path.join(base, 'real-data', 'channels', 'acme-chat.json')}'` });
  ok(!tl.detail.includes('acme-plan') && tl.detail.includes('[a path under the home folder]') && !lk.detail.includes('acme-chat') && lk.detail.includes('[the data store channels]'),
    `small 3: «${tl.detail}» — «${lk.detail}» (the data folder a link to its real path)`, [tl.detail, lk.detail]);
  const noTilde = M8.load(TEL, anchored(TSRC, '      return t.replace(TILDE_RE, (m, lead) => lead + JP.HOME_WORDS);', '      return t;', 'the tilde form unmasked'), 'no-tilde').Telemetry;
  const noLink = M8.load(TEL, anchored(TSRC, '      if (!realSet && this._realData) realSet = ', '      if (false) realSet = ', 'the real path never joined'), 'no-link').Telemetry;
  const tlR = fresh('tilde-red', noTilde).record({ kind: 'event', name: 'open-failed', detail: 'open ~/notes/acme-plan.md failed' });
  const TlkR = fresh('link-red', noLink, path.join(base, 'data-link')); await TlkR._realAsk;
  const lkR = TlkR.record({ kind: 'event', name: 'read-failed', detail: `open '${path.join(base, 'real-data', 'channels', 'acme-chat.json')}'` });
  ok(tlR.detail.includes('acme-plan') && lkR.detail.includes('acme-chat'), `RED (small 3): without them the tilde path and the real data path leave whole («${tlR.detail}» · «${lkR.detail.slice(0, 120)}»)`, [tlR.detail, lkR.detail]);
  // SMALL 4: THE BODY A FORWARDER RECEIVES — a stand-in collector on the loopback, the batch read as it arrives
  const http = require('node:http');
  const got = await new Promise((resolve) => {
    const srv = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { res.end('{}'); srv.close(); resolve(b); }); });
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port, place = path.join(require('os').homedir(), 'clients', 'acme-merger', 'notes.md');
      const T = new Tel({ dataDir: (() => { const D = scratch('journal-word-follow-fwd'); fs.mkdirSync(D, { recursive: true }); return D; })(), version: 'test', getForwardUrl: () => `http://127.0.0.1:${port}/api/telemetry/ingest` });
      T.record({ kind: 'event', name: 'wall-taken-back', detail: ADDR }); T.record({ kind: 'error', name: `EACCES: permission denied, open '${place}'`, detail: ADDR }); T.flush();
    });
    setTimeout(() => { try { srv.close(); } catch { } resolve(null); }, 5000);
  });
  const body = (() => { try { return JSON.parse(got); } catch { return null; } })();
  ok(!!body && Array.isArray(body.events) && body.events.length === 2 && !leaks(got) && !got.includes('acme-merger') && body.events[0].detail === 'email:…',
    `small 4: the body a stand-in forwarder receives holds no address and no place under the home (${got ? got.length : 0} B, ${body && body.events ? body.events.length : 0} events)`, got && got.slice(0, 300));
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
