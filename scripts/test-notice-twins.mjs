#!/usr/bin/env node
// B-ae8c STEP TWO (主开发 r12077 / r12079 / r12224 / r12234, lane lg-rewind): THE NOTICE'S JOURNAL TWINS. server.js serverNotice prints
// a notice's KEY and, where its caller hands one, the caller's twin (the option `journal`) — built from ids, codes and figures; the
// sentence a person reads never reaches the journal. Fast, in-process, nothing of a hub runs:
//   ① THE TABLE (T6, a table-driven leg a file): each ruled twin's notice call, found in its file by acorn (comments are not code)
//      by its key's head; its `journal` expression evaluated over the row's stand-in values (the call's free names bound to plain
//      values; the file's own twin helpers, and the consts they read, taken from its source — nothing of the module runs): the line
//      the journal prints holds the row's fact, and no address. RED, one a file: that call with its journal cut (an anchored edit)
//      — the leg says, by name, that the journal holds the code alone
//   ② THE FREE TEXT (r12234): src/account-pool-auto.js journalTextOf — an address prints as the journal's word for it, a whole path
//      stays, the text bounded (masked first: a cut never leaves part of an address); RED: a raw message. The twins that print an
//      error's message or a free why (U1c U16 H1 H2 W5 L1) read through it — an address in their message reads masked in their line.
//      THE PIN: no twin interpolates a raw `.message` or `.error` (outside journalTextOf); RED: a planted one is caught
// E9 has no twin (T2): since lane bl-accounts' cut its key holds the conversation's id (src/ws-handler.js kill-let-go).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(REPO, 'package.json'));
const acorn = require('acorn');
const { ok, report } = checker();
const J = JSON.stringify;
const APA = require(path.join(REPO, 'src/account-pool-auto.js'));
const { journalWordOf, journalTextOf } = APA;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const astOf = (src) => { const o = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }; try { return acorn.parse(src, { ...o, sourceType: 'script' }); } catch { return acorn.parse(src, { ...o, sourceType: 'module' }); } };
const walk = (n, f) => { if (!n || typeof n.type !== 'string') return; f(n); for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((x) => walk(x, f)); else if (v && typeof v.type === 'string') walk(v, f); } };
/** the calls whose FIRST argument's text starts with `head` → [{ call, journal: the journal's expression text | null }] */
function callsOf(src, head, { arg = null, has = null } = {}) {
  const out = [];
  walk(astOf(src), (n) => {
    if (n.type !== 'CallExpression' || !n.arguments.length) return;
    const a0 = n.arguments[0];
    if (!src.slice(a0.start, a0.end).startsWith(head)) return;
    let journal = null;
    if (arg != null) { const a = n.arguments[arg]; journal = a ? src.slice(a.start, a.end) : null; if (journal === 'null') journal = null; }
    else for (const a of n.arguments.slice(1)) walk(a, (m) => { if (journal == null && m.type === 'Property' && !m.computed && m.key && (m.key.name === 'journal' || m.key.value === 'journal')) journal = src.slice(m.value.start, m.value.end); });
    if (has && !(journal && journal.includes(has))) { if (journal) return; }
    out.push({ at: src.slice(0, n.start).split('\n').length, journal });
  });
  return out;
}
/** a const's initializer by its name (exactly one in the file) */
function declOf(src, name) {
  const hits = [];
  walk(astOf(src), (n) => { if (n.type === 'VariableDeclarator' && n.id && n.id.name === name && n.init) hits.push(src.slice(n.init.start, n.init.end)); });
  if (hits.length !== 1) throw new Error(`${name}: ${hits.length} declarations, the table reads exactly one`);
  return hits[0];
}
const evalIn = (expr, env) => new Function(...Object.keys(env), `return (${expr});`)(...Object.values(env));   // stand-in values only
const helpersOf = (src, names, env) => { const e = { ...env }; for (const n of names) e[n] = evalIn(declOf(src, n), e); return e; };
const standRequire = (p) => { if (/account-pool-auto\.js$/.test(p)) return APA; throw new Error(`the table stands in no ${p}`); };
const ADDR = 'eve@example.com';

// ── THE TABLE: file → rows { id, head, env (or envOf(src)), want (a string, or a RegExp), count?, arg?, has?, free? } ──
const TABLE = {
  'server.js': [
    { id: 'S3', head: '`hook-health-${key}`', env: { info: { stale: true, installed: false }, scriptMissing: false }, want: 'stale / missing-entry — repaired' },
    { id: 'S7', head: "'grad-' + hostId", env: { out: { dialedIn: false } }, want: 'ws link: dialing-in' },
  ],
  'src/server/usage-pool-engine.js': [
    { id: 'U1b', head: '`pool-credits-${poolId}', envOf: (src) => helpersOf(src, ['creditsTwin'], { d: { deadBuckets: ['7d 0%'], lowBuckets: [], toRemaining: 12.4 } }), want: 'spent 7d 0%, 12% left' },
    { id: 'U1c', head: '`pool-authfail-stuck-${memberId}', env: { journalTextOf, loginDead: false, info: { status: 0, message: `refused for ${ADDR}` } }, want: 'auth-failing: refused for email:…', free: true },
    { id: 'U3', head: '`pool-mark-proof-${sid}', env: { journalWordOf, mp: { poolId: 'pool-1', member: 'acct-7' } }, want: 'pool pool-1 member acct-7' },
    { id: 'U11', head: '`codex-reset-${session._webuiId}', env: { journalWordOf, key: 'acct-2', creditsLeft: 3, v: { waitSavedSec: 600 }, warmth: { warm: true } }, want: 'acct acct-2, 2 left, saves 600 s, warm' },
    { id: 'U14', head: '`codex-reset-ok-${sid}', env: { journalWordOf, tKey: 'acct-3' }, want: 'reset, acct acct-3' },
    { id: 'U16', head: '`codex-reset-fail-${sid}', has: 'journalTextOf', env: { journalTextOf, out0: 'noCredit', out: 'vendor', payload: { error: `no credit for ${ADDR}` } }, want: 'noCredit: no credit for email:…', free: true },
    { id: 'U23', head: '`pool-spare-${poolId}', env: { d: { spareLane: { label: '7d opus' } } }, want: 'lane 7d opus' },
    { id: 'U24', head: '`pool-pin-${poolId}-${sid}-${kind}', env: { pays: 'overage' }, want: 'pays overage' },
    { id: 'U25', head: 'out.noticeKey', env: { journalWordOf, poolId: 'pool-1', memberId: 'acct-4', pinned: 3, out: { now: 1, restart: 1, waits: { quota: 1, zero: 0 } } }, want: 'pool pool-1 member acct-4: 3 pinned, 1 now, 1 restart, 1 wait quota' },
    { id: 'U26', head: 'noticeKey', has: 'cleared', env: { journalWordOf, poolId: 'pool-1', memberId: 'acct-4', cleared: 2 }, want: 'pool pool-1 member acct-4: 2 cleared' },
    { id: 'U29', head: '`pool-checking-${poolId}', env: { ck: { i18n: { params: { v: '2.1.399', typ: '5', n: '3' } } } }, want: 'cli 2.1.399, ~5 min, 3 held' },
  ],
  'src/server/hook-root-watch.js': [
    { id: 'H1', head: "'hook-root-unknown'", env: { journalTextOf, error: `EIO reading /srv/x/.git (owner ${ADDR})` }, want: 'EIO reading /srv/x/.git (owner email:…', free: true },
    { id: 'H2', head: "'hook-root-registered'", env: { journalTextOf, rec: { registeredAfterError: { at: Date.UTC(2026, 11, 14, 9, 41) } }, error: 'EIO' }, want: 'registered 2026-12-14T09:41:00.000Z after EIO', free: true },
  ],
  'src/harnesses/claude-oat-expiry.js': [
    { id: 'C2', head: '`oat-expiring-${a.id}`', env: { a: { oatDaysLeft: 5 } }, want: '5 days left' },
  ],
  'src/server/mounts-plugins-wiring.js': [
    { id: 'M2 (the agent)', head: '`dial-remove-agent:${h.id}`', arg: 2, count: 3, env: { teardown: { agent: 'left-differs', pid: 4242 } }, want: 'left-differs pid 4242' },
    { id: 'M2 (a left process)', head: '`dial-remove-left:${h.id}:${x.pid}`', arg: 2, count: 2, env: { x: { why: 'no-birth' } }, want: 'no-birth' },
  ],
  'src/server/session-stdout.js': [
    { id: 'X1', head: '`meta-owed:${sockName}', env: { owed: { autoResume: false } }, want: 'autoResume off' },
  ],
  'src/ws-handler.js': [
    { id: 'E8', head: '`kill-held:${ids.host', env: { ids: { conv: 'sess-9' } }, want: 'stop owed: sess-9' },
    { id: 'E11', head: '`kill-unconfirmed:${ids.host', env: { ids: { outcome: 'unconfirmed' } }, want: 'outcome unconfirmed' },
    { id: 'E12', head: '`meta-unread-stop:${nm}`', env: { s: { _metaUnread: { why: 'files', remote: true } } }, want: 'files remote' },
  ],
  'src/ws-create.js': [
    { id: 'W4', head: '`settings-file-mergeDropped-${id}`', env: { mergedDropped: ['ANTHROPIC_BASE_URL', 'awsAuthRefresh', 'ANTHROPIC_BASE_URL'] }, want: 'dropped ANTHROPIC_BASE_URL,awsAuthRefresh' },
    { id: 'W5', head: '`cli-config-late-${cliLate.spell', env: { require: standRequire, why: `the home did not answer within 2000 ms (${ADDR})` }, want: 'the home did not answer within 2000 ms email:…', free: true },
    { id: 'W6', head: '`lock-context-${id}`', env: { model: 'claude-opus-4-1' }, want: 'model claude-opus-4-1' },
    { id: 'W7', head: '`effort-verdict-${data._effortSaid.key}`', env: { data: { _effortSaid: { model: 'gpt-5.1-codex' } } }, want: 'model gpt-5.1-codex' },
  ],
  'src/server/decision-engine.js': [
    { id: 'D2', head: "'decision-unread'", env: { why: 'memo-unread' }, want: 'memo-unread' },
  ],
  'src/server/desktop-app-keeper.js': [
    { id: 'P1', head: '`desktop-app-quick-exit:${rec.id}`', env: { rec: { quickExit: { running: 'da-1a2b' } } }, want: 'running da-1a2b' },
  ],
  'src/spawn/local.js': [
    { id: 'L1', head: '`statusline-unread-${seq}`', env: { require: standRequire, why: `the home did not answer within 2000 ms (${ADDR})` }, want: 'the home did not answer within 2000 ms email:…', free: true },
  ],
  'src/routes/files.js': [
    { id: 'A1', head: '`zip-left-out-${Date.now()}', env: { lo: { n: 4 } }, want: '4 left out' },
  ],
  'src/server/channel-api.js': [
    { id: 'A2', head: '`api-hour:${k}', envOf: (src) => { const e = helpersOf(src, ['HOUR_FAILED', 'HOUR_ONE', 'HOUR_MANY', 'HOUR_LOG_OWED', 'HOUR_LOG_OWED_MORE', 'hourCode', 'hourTwin'], {}); return { ...e, key: e.HOUR_MANY, params: { n: 3, account: 'Work key', left: 7 } }; }, want: 'calls, 3 more, 7 min left' },
  ],
};
/** one row over one text of its file → { n, lines: [the journal lines], why } */
function rowOver(src, r) {
  const calls = callsOf(src, r.head, { arg: r.arg ?? null, has: r.has || null });
  const want = r.count || 1;
  const withJ = calls.filter((c) => c.journal != null);
  if (calls.length < want) return { n: withJ.length, why: `the call is not found by its key's head (${calls.length} of ${want})` };
  if (withJ.length < want) return { n: withJ.length, why: 'the journal holds the code alone (no twin handed)' };
  let env; try { env = r.envOf ? r.envOf(src) : r.env; } catch (e) { return { n: withJ.length, why: `its helpers: ${e.message}` }; }
  const lines = []; for (const c of withJ) { try { lines.push(String(evalIn(c.journal, env))); } catch (e) { return { n: withJ.length, why: `its journal did not evaluate over the row (${e.message})` }; } }
  return { n: withJ.length, lines, exprs: withJ.map((c) => c.journal) };
}
const holds = (line, want) => (want instanceof RegExp ? want.test(line) : line === want);

console.log('① the table — each twin\'s journal line, read in its file (T6)');
const SRC = Object.fromEntries(Object.keys(TABLE).map((f) => [f, read(f)]));
const EXPRS = [];
for (const [file, rows] of Object.entries(TABLE)) {
  for (const r of rows) {
    const o = rowOver(SRC[file], r);
    if (o.exprs) EXPRS.push(...o.exprs.map((x) => ({ id: r.id, x, free: !!r.free })));
    ok(!o.why && o.lines.every((l) => holds(l, r.want) && !l.includes('@')), `${r.id} (${file}): the journal line «[notice] … — ${o.lines ? o.lines[0] : '?'}» holds its fact and no address`, o.why || o.lines);
  }
  // RED (one a file): its first row's call with the journal cut — an anchored edit of that one option (or argument)
  const r = rows[0], o = rowOver(SRC[file], r);
  if (o.exprs) {
    const x = o.exprs[0];
    const cut = r.arg != null ? anchored(SRC[file], `, ${x})`, ', null)', `${r.id}: its twin`, { count: 'any' }) : anchored(SRC[file], `journal: ${x}`, '__cut: 0', `${r.id}: its twin`);
    const red = rowOver(cut, r);
    ok(red.why === 'the journal holds the code alone (no twin handed)', `RED ${file}: ${r.id}'s call with its journal cut — the leg says the journal holds the code alone`, red);
  }
}
const SN = read('server.js');
ok(SN.includes("console.warn(`[notice] ${key}${journal ? ` — ${journal}` : ''}`);"), 'the journal line itself: server.js serverNotice prints «[notice] <key> — <journal>» where a twin is handed (lane card-door-in-chat\'s cut)');
// the wrappers that carry a twin on, read where they stand
const UPE = SRC['src/server/usage-pool-engine.js'], MPW = SRC['src/server/mounts-plugins-wiring.js'];
ok(/function sayPoolNotice\(key, s, \{ level = null, when = null, journal = null \} = \{\}\) \{\n\s*return serverNotice\([^\n]*\.\.\.\(journal \? \{ journal \} : \{\}\) \}\);/.test(UPE)
  && /const say = \(key, w, journal = null\) => \{[^\n]*\.\.\.\(journal \? \{ journal \} : \{\}\) \}\);/.test(MPW), 'the two wrappers hand a caller\'s twin on (usage-pool-engine sayPoolNotice, mounts-plugins-wiring say)');

console.log('② the free text (r12234): an error\'s message or a free why, through journalTextOf');
const T1 = journalTextOf(`EIO on /home/u/.claude/settings.json for ${ADDR}, <frank@example.org>`, 200);
const LONG = journalTextOf(`${'x'.repeat(150)} grace@example.com tail`, 160);
ok(T1.includes('/home/u/.claude/settings.json') && !T1.includes('@') && (T1.match(/email:…/g) || []).length === 2, 'an address prints as the journal\'s word for it (email:…), a whole path stays', T1);
ok(LONG.length <= 160 && LONG.endsWith('…') && !LONG.includes('@') && !LONG.includes('grace'), 'the text is bounded, masked first: a cut never leaves part of an address', LONG);
const RAW = (v, max = 160) => String(v).slice(0, max);
ok(RAW(`for ${ADDR}`).includes('@'), 'RED: a raw message (sliced, not masked) prints the address — the leg above is red on it');
const FREE = EXPRS.filter((e) => e.free);
ok(FREE.length === 6 && FREE.every((e) => /journalTextOf\(/.test(e.x)), `the six twins that print a message or a free why read through journalTextOf (${FREE.map((e) => e.id).join(', ')})`, FREE);
const rawRead = (x) => { const s = x.replace(/journalTextOf\((?:[^()]|\([^()]*\))*\)/g, '').replace(/[\w$.]+\.(?:message|error)\s*\?/g, ''); return /\.(?:message|error)\b/.test(s); };   // a read that only TESTS it (a ternary's condition) prints nothing
const RAWS = EXPRS.filter((e) => rawRead(e.x));
ok(RAWS.length === 0, 'THE PIN: no twin interpolates a raw .message or .error outside journalTextOf', RAWS);
ok(rawRead('`failed: ${e.message}`') && rawRead('`${payload.error}`') && !rawRead('`${journalTextOf(e.message, 120)}`'), 'RED (planted): a raw message or error in a twin is caught by the pin');

report();
