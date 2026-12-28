#!/usr/bin/env node
// THE FAST TWIN OF test-pool-auto (B-7e49, lane bl-tests-chrome, 主开发 r4570): its three WRITER CENSUSES — K2 (`_turnStartedAt` and
// its writers' call sites), CW (`_compactedAt` / `_cacheFact` / `_compactedBy`) and r1 (the pool link's writers, the symlink primitive and
// the agent fence) — MOVED VERBATIM: pure reads of the tree (about 1.6 s of regex work, probed alone), with no scene of the pool engine.
// test-pool-auto keeps every scene; these censuses read only src/ and server.js from the checkout, as they did there.
// + THE POOL's NOTICES IN THE PAGE's LANGUAGE (主开发 r8373, its census of the engine's notices and its templates' zh/ja rows), moved
//   VERBATIM by 主开发 r9033: its two dictionaries' load put test-pool-auto over the fast bound (9400 → 10046 ms alone)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST local import (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ck = (n, c) => { if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); } };
console.log('K2 / CW / r1 — the writer censuses (moved from test-pool-auto)');
      {
        // THE WRITER CENSUS: `_turnStartedAt` is assigned in turn-state.js alone, and each writer is called at exactly its sites
        const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
        const files = [...walk(path.resolve('src')), path.resolve('server.js')];
        const assigns = files.filter((f) => /\._turnStartedAt\s*=[^=]/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(path.resolve('.'), f));
        const callers = files.filter((f) => !/src\/(turn-state|session-schema)\.js$/.test(f)); // the definitions and the field's schema note
        const calls = (name) => { const out = {}; for (const f of callers) { const n = fs.readFileSync(f, 'utf8').split('\n').filter((l) => new RegExp('\\b' + name + '\\b').test(l) && !/^\s*const \{[^}]*\} = require\(|^\s*\*|^\s*\/\//.test(l)).length; if (n) out[path.relative(path.resolve('.'), f)] = n; } return out; };
        const sentAt = calls('noteRequestSent'), flagAt = calls('noteTurnFlight');
        ck('K2 WRITER CENSUS: `_turnStartedAt` is assigned only in turn-state.js; noteRequestSent at the send that starts a request (none in flight before it — r5), the continue, the parse (a new \'running\', a user record) and the device feed; noteTurnFlight at a mid-turn send, a message that a Stop takes back before it went (row B-b4bf), the parse (result, the state word, a local command\'s reply — B-ba09), the attach reconcile, the exit',
          JSON.stringify(assigns) === JSON.stringify(['src/turn-state.js'])
          && JSON.stringify(sentAt) === JSON.stringify({ 'src/server/session-brain.js': 1, 'src/server/stdout/claude-stream-json.js': 2, 'src/server/user-input.js': 1, 'server.js': 1 })
          && JSON.stringify(flagAt) === JSON.stringify({ 'src/server/session-stdout.js': 1, 'src/server/stdout/claude-stream-json.js': 4, 'src/server/user-input.js': 2, 'src/ws-handler.js': 1 }),
          JSON.stringify({ assigns, sentAt, flagAt }));
      }
      {
        // THE WRITER CENSUS (the lane's growth of K2's): `_compactedAt` and `_cacheFact` are assigned in usage-pool-engine.js alone
        // (noteCompacted sets the reset, noteModelRequest ends it and stamps the fact; boot-restore's restore is a literal's key)
        const walkM = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walkM(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
        const filesM = [...walkM(path.resolve('src')), path.resolve('server.js')];
        const by = (re) => { const o = {}; for (const f of filesM) { const n = (fs.readFileSync(f, 'utf8').match(re) || []).length; if (n) o[path.relative(path.resolve('.'), f)] = n; } return o; };
        const comp = by(/\._compactedAt\s*=[^=]/g), fact = by(/\._cacheFact\s*=[^=]/g), compBy = by(/\._compactedBy\s*=[^=]/g);
        ck('CW WRITER CENSUS: `_compactedAt` is assigned only in usage-pool-engine.js — noteCompacted\'s reset and noteModelRequest\'s end of it; `_cacheFact` only by noteModelRequest; `_compactedBy` only by noteCompacted (r3) (RED on 749aa7bf9: neither exists)',
          JSON.stringify(comp) === JSON.stringify({ 'src/server/usage-pool-engine.js': 2 }) && JSON.stringify(fact) === JSON.stringify({ 'src/server/usage-pool-engine.js': 1 }) && JSON.stringify(compBy) === JSON.stringify({ 'src/server/usage-pool-engine.js': 1 }), JSON.stringify({ comp, fact, compBy }));
      }
  {
    const { execFileSync } = require('node:child_process');
    const { gitEnvFrom } = await import('./git-env.mjs');
    const files = execFileSync('git', ['ls-files', 'src', 'server.js'], { encoding: 'utf8', cwd: path.resolve('.'), env: gitEnvFrom(process.env) }).split('\n').filter((f) => /\.js$/.test(f));
    const code = (f) => fs.readFileSync(path.resolve(f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    const callers = (re) => files.filter((f) => re.test(code(f))).sort();
    // (the atomic symlink primitive has one caller that is NOT pool placement and predates this lane: the device's sealed-orders
    // reflex; the agent browser's link is made by browser-env's own awaited calls since row B-f36a)
    ck('r1 census: the symlink primitive is called by the SAME files as before the lane — for a pool link, by the store alone', JSON.stringify(callers(/(^|[^'"`\w])repointPoolSymlink\(/m)) === JSON.stringify(['src/account-material.js', 'src/accounts.js', 'src/agentd/agentd.js']) && !/symlinkSync\(|repointPoolSymlink\(/.test(code('src/server/usage-pool-engine.js') + code('src/server/account-usage-routes.js') + code('src/ws-create.js')), JSON.stringify(callers(/(^|[^'"`\w])repointPoolSymlink\(/m)));
    const writers = callers(/\.(setPoolTarget|ensureSessionPoolLink|updatePool)\(/);
    ck('r1 census: setPoolTarget / ensureSessionPoolLink / updatePool are CALLED by the store, the engine and the owner\'s account routes only (' + files.length + ' files read)', files.length > 300 && JSON.stringify(writers) === JSON.stringify(['src/accounts.js', 'src/server/account-usage-routes.js', 'src/server/usage-pool-engine.js']), JSON.stringify(writers));
    ck('r1 census: no agent-facing module names a pool writer, the pin writer, the removal or the gather plan', !/setPoolTarget|ensureSessionPoolLink|updatePool|setConversationPin|memberRemoved|gatherPlan/.test(code('src/agent-routes.js')));
    const routes = code('src/server/account-usage-routes.js');
    const fence = "if (isAgentBearer(req)) return res.status(403).json({ error: 'human-triggered only', code: 'agent_forbidden' });";
    const first = (head) => { const i = routes.indexOf(head); if (i < 0) return false; const body = routes.slice(i + head.length, i + head.length + 400); return body.indexOf(fence) >= 0 && !/accounts\.|engine\./.test(body.slice(0, body.indexOf(fence)).replace(/const id = req\.params\.id;/, '')); };
    ck('r1 census: the members/priority PATCH, the gather and the pin refuse an agent\'s token BEFORE they read anything; the retired target route answers 410 to everyone', gateOf(first("app.patch('/api/accounts/pool/:id', async (req, res) => {")) && gateOf(first("app.post('/api/accounts/pool/:id/gather', (req, res) => {")) && gateOf(first("app.post('/api/accounts/:poolId/pin', async (req, res) => {")) && verdictOf(/app\.post\('\/api\/accounts\/pool\/:id\/target', \(req, res\) => \{\n\s*res\.status\(410\)/.test(routes)));
  }
// ── THE POOL's NOTICES IN THE PAGE's LANGUAGE (主开发 r8329 / r8373, lane bl-accounts) ───────────────────────────────────────────
// ONE door: a pool notice is a said tree; the server's English is that tree filled (enOfSaid), the page words it in its own language
// (src/lib/notice-words.js noticeWords). The census: every serverNotice call of the pool engine hands its i18n frame.
console.log('— the pool\'s notices in the page\'s language (r8373)');
{
  const fs = require('node:fs');
  const { pathToFileURL } = require('node:url');
  const APA = require(path.resolve('src/account-pool-auto.js'));
  const NW = await import(pathToFileURL(path.resolve('src/lib/notice-words.js')).href);
  const ZH = (await import(pathToFileURL(path.resolve('src/lib/i18n-zh.js')).href)).default, JA = (await import(pathToFileURL(path.resolve('src/lib/i18n-ja.js')).href)).default;
  const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
  const tOf = (dict) => (k, p) => fill(dict && dict[k] != null ? dict[k] : k, p);
  const hhmm = (ms) => new Date(Number(ms)).toISOString().slice(11, 19) + 'Z';   // the server's own instant words (resetAtText)
  const keys = APA.poolNoticeKeys();
  const missing = keys.filter((k) => ZH[k] == null || JA[k] == null);
  ck(`r8373 every one of the pool notices' ${keys.length} templates has its zh and ja row${missing.length ? ' — missing: ' + missing.slice(0, 3).join(' | ') : ''}`, keys.length > 100 && missing.length === 0);
  const d = { reason: 'no-members', deadBuckets: ['7d 0%'], liveBuckets: ['5h 80%'], bestRemaining: 12,
    quotaBlocked: [{ id: 'b', name: 'Member B', buckets: [{ label: 'opus', remaining: 0, resetsAt: 1900000000, guess: 'cap' }] }],
    unplaceable: [{ id: 'c', name: 'Member C', why: { code: 'expired' } }, { id: 'd', name: 'Member D', why: { code: 'expired' } }, { id: 'g', name: 'Member G', why: { code: 'auth-failed', agoMin: 4 } }],
    authFailed: [{ id: 'e', name: 'Member E', agoMin: 3 }], loginBlocked: [{ id: 'f', name: 'Member F', state: 'logged-out' }],
    rejectedMembers: [{ id: 'h', name: 'H1' }, { id: 'i', name: 'H2' }, { id: 'j', name: 'H3' }, { id: 'k', name: 'H4' }] };
  const s = APA.poolBlockedSaid(d, { poolName: 'Pool', currentName: 'Member A' });
  const en = APA.poolBlockedNotice(d, { poolName: 'Pool', currentName: 'Member A' });
  ck('r8373 ONE DOOR: the English the server sends beside the frame IS the said tree filled (the two cannot drift)', en === APA.enOfSaid(s) && /^Pool "Pool": no member can serve it — Member A is spent: 7d 0% \(still available: 5h 80%\)\./.test(en));
  const pageEn = NW.noticeWords({ text: en, i18n: APA.i18nOfSaid(s) }, tOf(null), { when: hhmm });
  ck('r8373 …and the page in English says the very sentence the server sent', pageEn === en);
  if (pageEn !== en) console.log('    server: ' + en + '\n    page:   ' + pageEn);
  const zh = NW.noticeWords({ text: en, i18n: APA.i18nOfSaid(s) }, tOf(ZH), { when: hhmm });
  ck('r8373 …the page in Chinese says the WHOLE notice in Chinese (no English clause left; names, labels and the vendor\'s words verbatim): ' + zh.slice(0, 120),
    /^池“Pool”：/.test(zh) && /推测/.test(zh) && /池无法安排/.test(zh) && /被服务商拒绝/.test(zh) && !/Out of quota|cannot place|Refused by the vendor|Just refused|nowhere better|re-login|and \d+ more/.test(zh) && !/。 /.test(zh));
  const ja = NW.noticeWords({ text: en, i18n: APA.i18nOfSaid(s) }, tOf(JA), { when: hhmm });
  ck('r8373 …and in Japanese: ' + ja.slice(0, 100), /^プール“Pool”：/.test(ja) && !/Out of quota|cannot place|Refused by the vendor|nowhere better/.test(ja));
  // the reasons' twin: every store code says the same words through the tree as unplaceableText says them
  const WHYS = [{ code: 'cli-unmeasured', cli: '2.1.4', local: { state: 'checking', typicalMin: 5, elapsedMin: 2, late: true } }, { code: 'cli-unmeasured', cli: '2.1.4', local: { state: 'cannot-run' } }, { code: 'cli-unmeasured', cli: '2.1.4', file: false },
    { code: 'cli-unmeasured', cli: '2.1.4' }, { code: 'vault-locked' }, { code: 'oat-not-in-folder', reason: 'no-scopes', choose: true }, { code: 'oat-not-in-folder', reason: 'no-scopes' }, { code: 'oat-not-in-folder', reason: 'pending' },
    { code: 'oat-not-in-folder', reason: 'gone-dir' }, { code: 'auth-failed', agoMin: 7 }, { code: 'auth-failed' }, { code: 'signin-refused' }, { code: 'lapsed' }, { code: 'held-out' }, { code: 'oat-expired' }, { code: 'oat-mismatch' }, { code: 'leaving', how: 'removed' }, { code: 'leaving', how: 'elsewhere' }, { code: 'leaving', how: 'unproven' }, { code: 'logged-out' },
    { code: 'expired' }, { code: 'no-file' }, { code: 'unreadable' }, { code: '??' }];
  const twin = WHYS.filter((w) => APA.enOfSaid(APA.unplaceableSaid(w)) !== APA.unplaceableText(w));
  ck(`r8373 the store's reasons: each of ${WHYS.length} codes says the same words through the tree as unplaceableText${twin.length ? ' — differ: ' + JSON.stringify(twin[0]) : ''}`, twin.length === 0);
  { const lit = [...APA.UNPLACEABLE_PLURALS].sort(), made = APA.unplaceablePluralsOf().sort();
    ck(`r8373 THE PLURALS SAID LITERALLY: the ${lit.length} sentences for many the dictionaries carry are exactly the ones pluralOf makes of the reasons`, lit.length > 10 && JSON.stringify(lit) === JSON.stringify(made)); }
  // the vendor's own words stay verbatim and quoted, in a sentence of the page's language
  const K = APA.POOL_NOTICE_KEYS;
  const auth = APA.said(K.authStuck, { pool: 'Pool', name: 'Member E', state: APA.said(K.authFailing, { why: { quote: 'invalid_grant: token revoked' } }) });
  const authZh = NW.noticeWords({ text: APA.enOfSaid(auth), i18n: APA.i18nOfSaid(auth) }, tOf(ZH));
  ck('r8373 a sign-in failure: the vendor\'s own words stay verbatim inside a Chinese sentence: ' + authZh, /^池“Pool”：账号 Member E 认证失败（invalid_grant: token revoked）/.test(authZh) && APA.enOfSaid(auth) === 'Pool "Pool": account Member E is failing authentication (invalid_grant: token revoked) and no other member can take over — re-login or replace it in Manage Agents.');
  // THE CENSUS: every serverNotice call of the pool engine hands an i18n frame (or goes through sayPoolNotice, or through tellPress, whose calls are read like its own: 主开发 r15989); RED: a planted call
  const census = (src) => { const bad = []; const re = /\b(?:serverNotice|tellPress)\(/g; let m; while ((m = re.exec(src))) { const from = m.index, end = src.indexOf(';\n', from); const call = src.slice(from, end < 0 ? from + 400 : end); if (!/\bi18n\b/.test(call)) bad.push(src.slice(from, from + 90)); } return bad; };
  const ENG = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
  const bad = census(ENG);
  ck(`r8373 THE CENSUS: every serverNotice call of the pool engine hands its i18n frame (${bad.length} without${bad.length ? ': ' + bad[0] : ''})`, bad.length === 0 && /function sayPoolNotice\(/.test(ENG));
  const planted = census(ENG.replace('function sayPoolNotice(', "function plantedNotice() { serverNotice('planted-' + Date.now(), 'Pool \"x\": a planted English sentence.', { level: 'warn' });\n}\nfunction sayPoolNotice("));
  ck('r8373 RED CONTROL: a planted serverNotice call with no i18n frame is named by the census', planted.length === 1 && /planted-/.test(planted[0]));
}
console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
