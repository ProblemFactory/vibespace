#!/usr/bin/env node
// THE FOR-YOU ACTION REGISTRY's CENSUS (lane chat-needs-you-card, amendment 1 — the owner's registry law, 2026-10-26: «这种不是
// 应该有个统一的注册表之类的吗» — every kind / category / origin / door family is ONE PURE registry row naming every surface + a
// census). PURE src/foryou-actions.js holds ONE row per action type; this suite holds the tree to it:
//   ① every type a producer files — an `action: { type: '…' }` literal OR constant (src/main-ask.js, src/browser-takeover-
//     request.js spell it as a constant), and every type the client branches on — is a row; every row is spelled by its
//     producer (or the module that builds it) — no dead row
//   ② THE DERIVED TABLES — ACTION_IDENTITY (the store's merge), WAIT_ACTIONS (band 2), CARD_ACTION_TYPES / ANSWER_ACTION_TYPES
//     (no typed reply) are the registry's: today's sets + the audit's fix, and no literal table is left in the three hosts
//   ③ the audit's two drifts: `vault-rotate` merges by its entry (RED: the base's text rule merged two entries' suggestions
//     into one item); `vault-use-failed` is a row (RED: the base's tables named it nowhere)
//   ④ every `handled` row has its branch in src/lib/user-todos-actions.js; every `card: 'row'` row is drawn by
//     src/lib/user-todos-row.js (or a module it imports); an `inbox-window` row only by the For-you window; a `none` row by neither
//   ⑤ every `chat` row is drawn by the chat's needs card (needsOf); every non-chat row names the chat card that owns it
//   ⑥ bandDoorsOf's types (src/vault-inventory.js) are rows; every row's fields are from their closed sets; a `filed` cli
//     prints the hub's line, a `wait` cli's note names the card
//   ⑦ THE RATCHET — scripts/id-branch-census.mjs counts the `foryou` family (the registry is its owner) and the baseline holds it
//   ⑧ THE ONE-CARD PAGE (row B-3dc8, r6663): every page row NAMES its card (PAGE_CARDS) with its `cur.page ===` branch in public/card.html, every branch there
//     is such a row (RED: a marked row with no branch; a branch with no marked row)
//   RED COPIES: a row removed ⇒ the census names the orphan type (a literal one, a constant one, a client-only one)
// Run: node scripts/test-foryou-actions-census.mjs
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FA = require(path.join(ROOT, 'src/foryou-actions.js'));
let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const files = {};
const walk = (d) => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const rel = path.posix.join(d, e.name); if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js')) files[rel] = fs.readFileSync(path.join(ROOT, rel), 'utf8'); } };
walk('src');
files['server.js'] = read('server.js');
const code = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'); // comment lines are no branch
const TYPE_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/;
/** the hub's files whose `action` is no For-you item's (a search card's own action) */
const NOT_INBOX = { 'src/search-card.js': 'a search result card\'s own action (the chat\'s search cards — never filed in For you)' };
/** the client modules that branch on an item's type (the evidence a type exists even when its producer builds it elsewhere) */
const CLIENT = ['src/lib/user-todos-actions.js', 'src/lib/user-todos-row.js', 'src/lib/inbox-window.js', 'src/lib/inbox-window-layout.js'];

// ── ① ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① every type a producer files or the client branches on is a row; every row is spelled where it is filed');
const filedTypes = (fl) => {
  const out = new Map();
  for (const [rel, src] of Object.entries(fl)) {
    if (rel.startsWith('src/lib/') || rel in NOT_INBOX) continue;
    for (const m of code(src).matchAll(/action:\s*\{\s*type:\s*(?:'([a-z][a-z0-9-]*)'|([A-Z][A-Z0-9_]*)\b)/g)) {
      const c = m[2] ? new RegExp(`const ${m[2]}\\s*=\\s*'([a-z][a-z0-9-]*)'`).exec(src) : null;
      const ty = m[1] || (c && c[1]) || `<unresolved ${m[2]}>`;
      if (!out.has(ty)) out.set(ty, rel);
    }
  }
  return out;
};
const clientTypes = (fl) => {
  const out = new Map();
  for (const rel of CLIENT) {
    const src = code(fl[rel] || '');
    for (const m of src.matchAll(/(?:\baction\??\.type\s*[!=]==?\s*'([a-z][a-z0-9-]*)'|'([a-z][a-z0-9-]*)'\s*[!=]==?\s*[\w.?]*\baction\??\.type\b)/g)) { const ty = m[1] || m[2]; if (TYPE_RE.test(ty) && !out.has(ty)) out.set(ty, rel); }   // an ITEM's action type (never a ws frame's `msg.type`)
  }
  return out;
};
const census = (rows, fl = files) => {
  const problems = [];
  const types = new Set(rows.map((r) => r.type));
  for (const [ty, rel] of filedTypes(fl)) if (!types.has(ty)) problems.push(`'${ty}' is filed by ${rel} — no row in src/foryou-actions.js`);
  for (const [ty, rel] of clientTypes(fl)) if (!types.has(ty)) problems.push(`'${ty}' is branched on by ${rel} — no row in src/foryou-actions.js`);
  for (const r of rows) {
    const where = [r.producer, r.builtIn].filter(Boolean);
    for (const w of where) if (fl[w] == null) problems.push(`row '${r.type}': its file ${w} does not exist`);
    const spelled = where.some((w) => { const s = code(fl[w] || ''); return s.includes(`'${r.type}'`) || new RegExp(`const [A-Z][A-Z0-9_]* = '${r.type}'`).test(s); });
    if (!spelled) problems.push(`row '${r.type}': spelled neither in ${where.join(' nor ')} — a dead row`);
  }
  return problems;
};
const P0 = census(FA.ROWS);
ok(P0.length === 0, `every filed type (${filedTypes(files).size}) and every client branch (${clientTypes(files).size}) is one of the ${FA.ROWS.length} rows; every row is spelled where it is filed`, P0);
ok(FA.ROWS.length === new Set(FA.ROWS.map((r) => r.type)).size && verdictOf(FA.ROWS.every((r) => TYPE_RE.test(r.type))), 'ONE row per type (no duplicate, every type kebab-case)');
ok(gateOf([...filedTypes(files).keys()].includes('main-ask')) && verdictOf([...filedTypes(files).keys()].includes('browser-takeover')), 'the CONSTANT spellings are read (src/main-ask.js MAIN_ASK_ACTION, src/browser-takeover-request.js ACTION_TYPE)');
console.log('   RED COPIES — a row removed: the census names the orphan type');
for (const [ty, why] of [['channel-reauth', 'a literal producer spelling'], ['main-ask', 'a CONSTANT producer spelling'], ['vault-use-failed', 'a type only the client branches on (its producer passes the action through a helper)']]) {
  const p = census(FA.ROWS.filter((r) => r.type !== ty));
  ok(verdictOf(p.some((x) => x.startsWith(`'${ty}' is`))), `RED: '${ty}' removed is named (${why})`, p);
}
{ const fl = { ...files, 'src/server/new-door.js': "x.add('k', { origin: 'agent', text: 't', action: { type: 'ghost-ask', id } });\n" }; ok(verdictOf(census(FA.ROWS, fl).some((x) => /'ghost-ask' is filed by src\/server\/new-door\.js/.test(x))), 'RED: a NEW type a producer files is named until its row is written'); }
{ ok(verdictOf(census([...FA.ROWS, { type: 'phantom-ask', producer: 'src/server/vault-hooks.js' }]).some((x) => /row 'phantom-ask': spelled neither/.test(x))), 'RED: a row nobody files is a dead row'); }

// ── ② ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('② the derived tables — today\'s sets, from the registry; no literal table left in their hosts');
const set = (a) => JSON.stringify([...a].sort());
ok(JSON.stringify(FA.ACTION_IDENTITY) === JSON.stringify(Object.fromEntries(FA.ROWS.filter((r) => r.identity).map((r) => [r.type, r.identity]))) && set(Object.entries(FA.ACTION_IDENTITY).map(([k, v]) => k + ':' + v)) === set(['relogin-ask:accountId' /* 2.369.468: one item an account's row that asks whose its new sign-in is */, 'end-proposal:proposer', 'readings-unproven:account' /* B-574d U2b: one item an account not proven yet */, 'plugin-news:pluginId' /* row B-44c1: one item a plugin */, 'messages-waiting:sessionId', 'urgent-unheard:cid', 'team-hold:team' /* piece 3 of spending: one item a team */, 'team-pay-over:pay' /* one item a right to spend by use */, 'urgent-many:cid' /* row B-8c64: what its sender calls urgent; the item's own key is finer, a sender and a conversation */, 'terminal-waits:sessionId' /* row B-1c52: one item a wait of a terminal */, 'interactive-ask:sessionId' /* …and of a conversation of the third mode */, 'exit-run-ask:askId', 'hub-act-ask:askId', 'sign-in-ask:askId' /* B-1bdf unit 1: one card a conversation × kind */, 'team-ask:askId' /* row B-5418: one card a folder, or its settings as they stand, of a team */, 'automation-ask:askId', 'pool-cross-provider:askId', 'pool-bound-move:askId' /* B-4373 step 2 (r13915): one card a conversation, its own ask id */, 'vault-run-ask:askId', 'vault-grant-ask:askId', 'secret-request:requestId', 'vault-words-ask:askId' /* lane vault-entry-description: an agent's proposal of an entry's words */, 'vault-job-ask:askId' /* lane vault-job-approval: a Background job's use of a stored secret — one card per job × entry */, 'browser-proposal:id', 'app-install:id', 'browser-grant:profileId', 'browser-takeover:requestId', 'open-channel:key', 'channel-access-request:id' /* 主开发 r8831: one card per access request, answered on it */, 'channel-api-proposal:id', 'channel-api-card:card' /* r5809: one item a card of many */, 'main-ask:requestId', 'vault-rotate:entry', 'channel-watch-request:id', 'channel-held-digest:id', 'hub-act-standing:askId' /* lane ledger-dedup-law: a background subject's ONE standing item per subject */, 'mount-reconnect:mountId' /* B-5ce7: ONE parked item per mount */, 'oat-token-check:accountId' /* B-8703 (主开发 r4450): one item per account row per question */, 'host-key:hostId' /* lane lg-remote-hardening: ONE item per machine record */, 'channel-store-damaged:file' /* B-f276 1b: ONE door per damaged channels file */, 'usage-reading-unread:account' /* r3136 / r3200: ONE item per account whose usage file cannot be read */, 'channel-connect:flowId' /* B-8edd: one item per landed sign-in */, 'connection-sign-in:connection' /* row B-2565 U2: one item a declared connection */, 'setting-change:key' /* lane setting-doors pick 2: one proposal per row */, 'open-outbox:adapterId' /* lane ui-needs-a-button pick 6: ONE Outbox pointer per account */, 'frontend-pair:requestId' /* row B-3dc8 P2 U2b: ONE pointer per pairing request */, 'agent-update-failed:hostId' /* device-update unit 3, form A (主开发 r14914): ONE item a machine */]),
  'ACTION_IDENTITY = the rows\' identities (+ lane login-request-card piece 3b: end-proposal → proposer): the 14 of before + vault-rotate → entry (the audit\'s fix) + channel-watch-request → id (lane wake-approve-card: N wake requests = N cards) + channel-held-digest → id (r6: one decision per held digest) + messages-waiting → sessionId (lane queued-is-not-woke, Shape B: ONE item per conversation per turn once messages have waited an hour) + channel-connect → flowId (B-8edd: one per landed sign-in) + host-key → hostId (lane lg-remote-hardening: one item per machine record)', FA.ACTION_IDENTITY);
ok(set(FA.WAIT_ACTIONS) === set(['main-ask', 'helper-ask', 'exit-run-ask', 'messages-waiting', 'terminal-waits', 'interactive-ask', 'urgent-unheard', 'team-pay-over']), 'WAIT_ACTIONS = the rows that wait: main-ask, helper-ask, exit-run-ask (as before) + team-pay-over: members that stand still until the person gives more, or says that is all + (row B-8c64) urgent-unheard: something its sender calls urgent that its conversation has not heard + (row B-1c52) terminal-waits and interactive-ask: a Claude terminal, or a conversation of the third mode, that stands at a permission or a question + (lane queued-is-not-woke, Shape B) messages-waiting — messages that have waited an hour behind a running turn: band 2 «Someone is waiting», its arrival toasts once', FA.WAIT_ACTIONS);
ok(set(FA.CARD_ACTION_TYPES) === set(['helper-ask', 'main-ask']) && set(FA.ANSWER_ACTION_TYPES) === set(['relogin-ask' /* 2.369.468: the row's own two answers */, 'messages-waiting', 'urgent-unheard' /* row B-8c64: its one door, Open the conversation */, 'plugin-news' /* row B-44c1: See what changed… / Skip this version */, 'no-sign-in' /* row B-bc56: Set password… / Ask each browser for a code from now on */, 'terminal-waits' /* row B-1c52: its one door, Open the terminal */, 'interactive-ask' /* …Open the conversation and answer */, 'exit-run-ask', 'hub-act-ask', 'sign-in-ask' /* B-1bdf unit 1: Allow once / Always for this conversation / Deny */, 'team-ask' /* row B-5418: Allow / Deny */, 'team-hold' /* piece 3 of spending: a press for each that was put off */, 'team-pay-over' /* Give more… / That is all / Where it went */, 'automation-ask', 'pool-cross-provider', 'pool-bound-move' /* B-4373 step 2 (r13915): Allow once / Always for this pool / Deny */, 'pool-terminal-move' /* B-ca30 unit 2: Move now… */, 'vault-run-ask', 'vault-grant-ask', 'secret-request', 'vault-words-ask', 'vault-job-ask', 'channel-held-digest', 'channel-connect', 'end-proposal', 'job-secrets-retired', 'browser-hub-doubt' /* row B-456e U1: «It moved here» / «It is a copy», the door hub-mark */, 'agent-update-failed' /* device-update unit 3, form A: «Try once more», the door agent-update */]), 'CARD_ACTION_TYPES (answer: card) and ANSWER_ACTION_TYPES (answer: buttons) = the sets of before + (lane queued-is-not-woke) messages-waiting — its one declared door, Open the conversation + (r6) channel-held-digest — answered by its Deliver / Discard, never a typed reply; + (lane vault-entry-description) vault-words-ask — 允许 / 拒绝 + (B-ef1b) job-secrets-retired — its two declared buttons, Move into the vault / Delete the file + (B-8edd) channel-connect — its one declared door, Finish connecting');
const HOST = { store: read('src/user-todos.js'), att: read('src/attention-model.js'), reply: read('src/inbox-reply.js') };
ok(gateOf(/const \{ ACTION_IDENTITY \} = require\('\.\/foryou-actions\.js'\);/.test(HOST.store)) && !/const ACTION_IDENTITY = Object\.freeze/.test(HOST.store), 'src/user-todos.js reads ACTION_IDENTITY from the registry (no table of its own)');
ok(gateOf(/const \{ WAIT_ACTIONS \} = require\('\.\/foryou-actions\.js'\);/.test(HOST.att)) && !/const WAIT_ACTIONS = Object\.freeze/.test(HOST.att) && require(path.join(ROOT, 'src/attention-model.js')).WAIT_ACTIONS === FA.WAIT_ACTIONS, 'src/attention-model.js reads WAIT_ACTIONS from the registry');
ok(gateOf(/const \{ ANSWER_ACTION_TYPES, CARD_ACTION_TYPES \} = require\('\.\/foryou-actions\.js'\);/.test(HOST.reply)) && !/(?:CARD|ANSWER)_ACTION_TYPES = Object\.freeze/.test(HOST.reply), 'src/inbox-reply.js reads CARD_ACTION_TYPES and ANSWER_ACTION_TYPES from the registry');
{ const all = Object.entries(files).filter(([rel]) => rel !== 'src/foryou-actions.js').filter(([, s]) => /(?:ACTION_IDENTITY|WAIT_ACTIONS|CARD_ACTION_TYPES|ANSWER_ACTION_TYPES)\s*=\s*Object\.freeze/.test(s)).map(([rel]) => rel); ok(!all.length, 'no second copy of any of the four tables anywhere under src/', all); }

// ── ③ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the audit\'s two drifts — a rotate suggestion merges by its entry; a failed use is a row');
{
  const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
  const twoEntries = (UM) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-fyreg-')); const u = new UM({ dataDir: dir, onChange: () => {}, expirySweepMs: 0 }); try { const t = 'An agent stored «deploy key» — rotate it?'; const a = u.add('vault', { origin: 'vault', kind: 'notice', text: t, action: { type: 'vault-rotate', entry: 'apikey:a' } }); const b = u.add('vault', { origin: 'vault', kind: 'notice', text: t, action: { type: 'vault-rotate', entry: 'apikey:b' } }); return { a, b }; } finally { try { u.stop(); } catch { } fs.rmSync(dir, { recursive: true, force: true }); } };
  const r = twoEntries(UserTodoManager);
  ok(r.a.id !== r.b.id && !r.b.existing && r.b.action.entry === 'apikey:b', 'two rotate suggestions with the same words for two entries are TWO items (each its own Renew)', r);
  // RED: the base's store (no vault-rotate identity — merged by text): the second entry's suggestion REPLACED the first's action
  const tmp = path.join(os.tmpdir(), `vs-fyreg-store-${process.pid}.cjs`);
  fs.writeFileSync(tmp, HOST.store.replace("const { ACTION_IDENTITY } = require('./foryou-actions.js');", "const ACTION_IDENTITY = Object.fromEntries(Object.entries(require(" + JSON.stringify(path.join(ROOT, 'src/foryou-actions.js')) + ").ACTION_IDENTITY).filter(([k]) => k !== 'vault-rotate'));").replace(/require\('\.\/([^']+)'\)/g, (m, p) => `require(${JSON.stringify(path.join(ROOT, 'src', p))})`));
  try { const base = twoEntries(require(tmp).UserTodoManager); ok(base.a.id === base.b.id && verdictOf(base.b.existing), 'RED: the base\'s merge (by text) made them ONE item — the first entry\'s suggestion lost', base); }
  catch (e) { ok(false, 'RED control loads', String(e && e.message)); } finally { fs.rmSync(tmp, { force: true }); }
  ok(!!FA.ROW_OF['vault-use-failed'] && gateOf(FA.ROW_OF['vault-use-failed'].handled) && verdictOf(/by its text on purpose/.test(FA.ROW_OF['vault-use-failed'].merge || '')), 'vault-use-failed is a row (handled by the jump to its Vault row; it merges by its text ON PURPOSE — the head + its cause)');
  ok(verdictOf(census(FA.ROWS.filter((r) => r.type !== 'vault-use-failed')).some((x) => /'vault-use-failed' is branched on by src\/lib\/user-todos-actions\.js/.test(x))), 'RED: the base\'s tables named vault-use-failed nowhere — without its row the census names it');
}

// ── ④ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('④ handled ⇒ a branch in user-todos-actions.js; card ⇒ where For-you draws its verbs');
const ACT = code(files['src/lib/user-todos-actions.js']);
const branches = (src, ty) => new RegExp(`(?:\\.type\\s*[!=]==?\\s*'${ty}'|\\[[^\\]]*'${ty}'[^\\]]*\\]\\.includes\\()`).test(src);
// lane cli-self-measure: a handled row that DECLARES its door (`checkRoute` + `checkSaid` — the held Claude Code's Check again) is
// run by the model's ONE row-reading branch, never a branch per type (the id-branch ratchet, test-architecture §78)
const ROW_DOOR = /const checkRow = rec && rec\.action \? FORYOU_ROW_OF\[rec\.action\.type\] : null;\s*\n\s*if \(checkRow && typeof checkRow\.checkRoute === 'string'\)/;
// lane queued-is-not-woke: a handled row that DECLARES its buttons (`buttons` — messages-waiting's Open the conversation) is run by
// the model's ONE declared-buttons door (foryou-actions buttonsOf: 'jump'), never a branch per type
const BUTTONS_DOOR = /const btn = rec && rec\.action \? \(buttonsOf\(rec\.action\.type, rec\.action\) \|\| \[\]\)\.find\(\(b\) => b\.answer === answer\) : null;/;
// lane setting-doors pick 2: a type SPELLED ONCE in its builtIn (`const TYPE = '<type>';` + a test `const isX = (a) => … a.type === TYPE …`,
// src/ask-setting.js) — a surface that imports that test from the builtIn and calls it is the type's branch (the SECRET_ACTION
// precedent of the row below; no surface compares the string — test-architecture §78's foryou family)
const ownerTests = (ty, fs0 = files) => { const own = (FA.ROW_OF[ty] || {}).builtIn, s0 = own && fs0[own]; if (!s0 || !new RegExp(`^const TYPE = '${ty}';$`, 'm').test(s0)) return []; return [...s0.matchAll(/^const (\w+) = \(a\) => [^\n]*\ba\.type === TYPE\b/gm)].map((m) => m[1]); };
const asksOwner = (src, ty, fs0 = files) => { const own = (FA.ROW_OF[ty] || {}).builtIn; if (!own) return false; const rel = own.replace(/^src\//, '').replace(/\./g, '\\.'); const body = src.replace(/^import [^\n]*\n/gm, ''); return ownerTests(ty, fs0).some((n) => new RegExp(`^import \\{[^}]*\\b${n}\\b[^}]*\\} from '\\.\\./${rel}';`, 'm').test(src) && new RegExp(`\\b${n}\\(`).test(body)); };
// lane ui-needs-a-button pick 6: a handled row that DECLARES its door (`door: {opens}` — the Outbox pointer) is opened by the jump's ONE
// row-reading branch (rowDoorOf → ROW_DOORS), and only when ROW_DOORS has an opener of that name — never a branch per type
const ROW_OPENS = /const rd = rowDoorOf\(item\);\s*\n\s*if \(rd\) \{ close\(\); ROW_DOORS\[rd\.opens\]\(item\); return; \}/;
const opensIn = (src, r) => !!(r.door && typeof r.door.opens === 'string' && ROW_OPENS.test(src) && new RegExp(`const ROW_DOORS = \\{[^\\n]*\\b${r.door.opens}: \\(`).test(src));
// lane lg-remote-hardening: a handled row that DECLARES the dialog it opens (`opens` — a machine's Host key…) is run by the jump's
// ONE declared-dialog door (foryou-actions opensOf), never a branch per type
const OPENS_DOOR = /\{ const op = opensOf\(item\); if \(op && op\.dialog === 'host-key-dialog'\) \{ close\(\); app\.sidebar\?\._showHostKeyDialog\?\.\(\{ id: op\.hostId, name: op\.name \}\); return; \} \}/;
// B-1bdf unit 1 (lane bl-windows): a held ask that DECLARES its answer door (`answers`, a route prefix) is run by the ONE generic branch that
// reads the row (no branch per type — test-architecture §78's ratchet)
const ANSWERS_DOOR = /const declaredDoor = rec && rec\.action && rec\.action\.askId && FORYOU_ROW_OF\[rec\.action\.type\] \? FORYOU_ROW_OF\[rec\.action\.type\]\.answers : null;\n\s*if \(typeof declaredDoor === 'string' && declaredDoor\.startsWith\('\/api\/'\)\) \{/;
const doorMiss = (src) => FA.ROWS.filter((r) => r.handled && !branches(src, r.type) && !asksOwner(src, r.type) && !(typeof r.answers === 'string' && ANSWERS_DOOR.test(src)) && !(typeof r.checkRoute === 'string' && ROW_DOOR.test(src)) && !((Array.isArray(r.buttons) || r.each) && BUTTONS_DOOR.test(src)) && !opensIn(src, r) && !(typeof r.opens === 'string' && FA.OPENS.includes(r.opens) && OPENS_DOOR.test(src))).map((r) => r.type);
{ const miss = doorMiss(ACT); ok(!miss.length, `every handled row (${FA.ROWS.filter((r) => r.handled).length}) has its \`type ===\` branch in src/lib/user-todos-actions.js — or declares its door (checkRoute / door / opens — the declared dialog, lane lg-remote-hardening) for the row-reading branch`, miss); }
// lane lg-remote-hardening (the cure's reader): RED CONTROLS of the declared-dialog door — the jump without it names the row; an
// `opens` outside the closed set is out of it
{ const noDoor = ACT.replace(/\{ const op = opensOf\(item\);[^\n]*\n/, '/* removed */\n'); ok(noDoor !== ACT && verdictOf(doorMiss(noDoor).includes('host-key')), 'RED CONTROL: the jump without its declared-dialog door ⇒ the host-key row is named (no branch, no declared door)', doorMiss(noDoor)); }
ok(gateOf(FA.ROWS.some((r) => typeof r.checkRoute === 'string')) && verdictOf(doorMiss(ACT.replace(ROW_DOOR, '/* the row door, removed */')).includes('cli-check-again')), 'RED CONTROL: the row-reading door removed ⇒ a row that declares its route has no branch at all');
ok(gateOf(FA.ROWS.some((r) => Array.isArray(r.buttons))) && verdictOf(doorMiss(ACT.replace(BUTTONS_DOOR, '/* the buttons door, removed */')).includes('messages-waiting')), 'RED CONTROL: the declared-buttons door removed ⇒ a row that declares its buttons has no branch at all');
ok(gateOf(FA.ROWS.some((r) => r.door)) && gateOf(doorMiss(ACT.replace(ROW_OPENS, '/* the row door, removed */')).includes('open-outbox')) && verdictOf(doorMiss(ACT.replace('{ outbox: ', '{ elsewhere: ')).includes('open-outbox')), 'RED CONTROL (pick 6): the jump\'s row-door branch removed, or no opener of the name the row declares ⇒ the Outbox pointer has no door');
const ROWJS = code(files['src/lib/user-todos-row.js']);
const rowImports = [...ROWJS.matchAll(/from '\.\/([\w-]+\.js)'/g)].map((m) => `src/lib/${m[1]}`);
const ROW_BUTTONS = /const rowButtonsHtml = \(i, t\) => \{ const bs = i && i\.action \? buttonsOf\(i\.action\.type, i\.action\) : null;[\s\S]*?exitAskHtml\(i, t\) \+ rowButtonsHtml\(i, t\)/;   // lane queued-is-not-woke: the row draws DECLARED buttons generically
const rowDraws = (ty, src = ROWJS) => src.includes(`'${ty}'`) || asksOwner(src, ty) || rowImports.some((f) => new RegExp(`export const [A-Z_]+ = '${ty}'`).test(files[f] || '')) || ((Array.isArray((FA.ROW_OF[ty] || {}).buttons) || !!(FA.ROW_OF[ty] || {}).each) && ROW_BUTTONS.test(src));
const WIN = code(files['src/lib/inbox-window.js'] + '\n' + files['src/lib/inbox-window-layout.js']);
ok(gateOf(asksOwner(ACT, 'setting-change')) && gateOf(asksOwner(ROWJS, 'setting-change')) && !asksOwner(ACT, 'setting-change', { ...files, 'src/ask-setting.js': files['src/ask-setting.js'].replace("const TYPE = 'setting-change';", "const TYPE = 'setting-' + 'change';") }) && !asksOwner(ACT.replace(/\bisSettingChange\(rec\.action\)/, 'false'), 'setting-change'),
  'setting-change is spelled ONCE in its builtIn (src/ask-setting.js TYPE + isSettingChange): the press and the row ask that test — RED CONTROLS: the owner\'s literal TYPE line gone, or the call gone, ⇒ no branch seen');
{ const bad = FA.ROWS.filter((r) => (r.card === 'row' && !rowDraws(r.type)) || (r.card !== 'row' && rowDraws(r.type)) || (r.card === 'inbox-window' && !WIN.includes(`'${r.type}'`))).map((r) => `${r.type} (${r.card})`);
  ok(gateOf(FA.ROWS.some((r) => Array.isArray(r.buttons))) && !rowDraws('messages-waiting', ROWJS.replace(ROW_BUTTONS, '/* removed */')), 'RED CONTROL: the generic declared-buttons drawing removed ⇒ the row draws messages-waiting nowhere');
  ok(!bad.length, `card: 'row' ⇔ the row draws it (${FA.ROWS.filter((r) => r.card === 'row').length}; secret-request through vault-paste-box's SECRET_ACTION); 'inbox-window' ⇒ only the window (${FA.ROWS.filter((r) => r.card === 'inbox-window').map((r) => r.type).join(', ')}); 'none' ⇒ neither`, bad); }
ok(gateOf(asksOwner(ACT, 'end-proposal')) && gateOf(asksOwner(ROWJS, 'end-proposal')) && !asksOwner(ACT, 'end-proposal', { ...files, 'src/end-proposal.js': files['src/end-proposal.js'].replace("const TYPE = 'end-proposal';", "const TYPE = 'end-' + 'proposal';") }) && !asksOwner(ACT.replace(/\bisProposal\(rec\.action\)/, 'false'), 'end-proposal'),
  'end-proposal is spelled ONCE in its builtIn (src/end-proposal.js TYPE + isProposal — lane login-request-card piece 3b): the press and the row ask that test — RED CONTROLS: the owner\'s literal TYPE line gone, or the call gone, ⇒ no branch seen');

// ── ⑤ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑤ every chat row is drawn by the chat\'s needs card; every other row names the card that owns it');
{
  const ME = 'claude:c0ffee';
  const items = FA.ROWS.map((r, k) => ({ id: 'ut-' + String(k).padStart(10, '0'), status: 'open', kind: 'action', origin: 'agent', text: r.type, createdAt: k + 1, sessionKey: r.scope === 'conversation' ? ME : 'grp', ...(r.scope === 'conversation' ? {} : { about: ME }), action: { type: r.type } }));
  const drawn = new Set(FA.needsOf(items, [ME]).map((e) => e.item.action.type));
  const bad = FA.ROWS.filter((r) => !!r.chat !== drawn.has(r.type)).map((r) => r.type);
  ok(!bad.length, `chat ⇔ drawn: ${FA.ROWS.filter((r) => r.chat).length} rows are cards in the chat, ${FA.ROWS.filter((r) => !r.chat).length} are not (${FA.ROWS.filter((r) => !r.chat).map((r) => r.type).join(', ')})`, bad);
  const own = FA.ROWS.filter((r) => !r.chat).filter((r) => { const f = /src\/lib\/[\w-]+\.js/.exec(r.owner || ''); return !f || !files[f[0]]; }).map((r) => r.type);
  ok(!own.length, 'every non-chat row names the chat card that answers it, by its file (S1, the permission card, the proposal / API / wall cards)', own);
  ok(verdictOf(FA.ROWS.filter((r) => r.chat).every((r) => FA.KINDS.includes(r.kind))), 'every chat row names its kind (the card\'s head and the chip say it)');
}

// ── ⑤b ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// lane needs-card-tail r10: THE ATTENTION DOCK — the strip above a chat's message box draws the NEWEST open need of the
// conversation as THE row (the same renderer, the same verbs). Its actions are census rows: every chat row can stand in it,
// and every container in which the row draws a verb (a <button>) is one the strip SHOWS (public/chat.css's whitelist) — a
// new kind of answer the row learns is never hidden in the strip by a stylesheet nobody re-read (RED: a planted one).
console.log('⑤b THE ATTENTION DOCK\'s actions — every chat row stands in the strip; every container the row draws a verb in is one the strip shows');
{
  const ME = 'claude:c0ffee';
  if (typeof FA.dockOf !== 'function') { ok(false, 'PURE dockOf exists (src/foryou-actions.js — THE ATTENTION DOCK)'); FA.dockOf = () => null; } // (RED copies: named, never a crash)
  const items = FA.ROWS.map((r, k) => ({ id: 'ut-' + String(k).padStart(10, '0'), status: 'open', kind: 'action', origin: 'agent', text: r.type, createdAt: k + 1, sessionKey: r.scope === 'conversation' ? ME : 'grp', ...(r.scope === 'conversation' ? {} : { about: ME }), action: { type: r.type } }));
  const bad = FA.ROWS.filter((r) => r.chat).filter((r) => { const one = items.filter((i) => i.action.type === r.type); const d = FA.dockOf(FA.needsOf(one, [ME]).map((e) => e)); return !d || d.newest.action.type !== r.type || d.n !== 1; }).map((r) => r.type);
  ok(!bad.length, `every chat row (${FA.ROWS.filter((r) => r.chat).length}) stands in the strip alone as its newest — dockOf over the conversation's needs`, bad);
  const CSS = read('public/chat.css');
  const shownOf = (css) => { const m = /\.cad-rows \.ut-item > \.ut-body > :not\(([^)]+)\) \{ display: none !important; \}/.exec(css); const app = /\.cad-rows \.ut-app-card > :not\(([^)]+)\) \{ display: none !important; \}/.exec(css); return { body: m ? m[1].split(',').map((x) => x.trim().replace(/^\./, '')) : [], app: app ? app[1].split(',').map((x) => x.trim().replace(/^\./, '')) : [] }; };
  /** every element the row source opens whose first content is a <button> (a template value between allowed) → its first class */
  const holders = (src) => [...src.matchAll(/<(?:div|span) class="([\w-]+)[^"]*"[^>]*>[^<]{0,80}<button/g)].map((m) => m[1]);
  // the containers whose buttons ANSWER nothing — named, with the reason (a new one is red until it is named here or shown)
  const NOT_ANSWERS = { 'ut-arts': 'an ask\'s --artifact chips: each opens a file the agent attached — they answer nothing; the card in the flow shows them' };
  const census = (rowSrc, css) => { const sh = shownOf(css); const hs = [...new Set(holders(rowSrc))]; return { hs, hidden: hs.filter((c) => !(c in NOT_ANSWERS) && !sh.body.includes(c) && !(sh.body.includes('ut-app-card') && sh.app.includes(c))) }; };
  const ROWSRC = read('src/lib/user-todos-row.js');
  const c0 = census(ROWSRC, CSS);
  ok(c0.hs.length >= 4 && c0.hidden.length === 0, `every container the row draws a verb in is SHOWN by the strip (${c0.hs.join(', ')})`, c0);
  { const planted = ROWSRC + "\nconst plantedHtml = (i, t) => `<div class=\"ut-new-answer\"><button type=\"button\" class=\"ut-act\">x</button></div>`;\n"; const c1 = census(planted, CSS); ok(c1.hidden.length === 1 && c1.hidden[0] === 'ut-new-answer', 'RED: a new answer container the row learns (planted) is named — the strip would hide its verbs', c1.hidden); }
  { const c2 = census(ROWSRC, CSS.replace('.ut-exit-answer, .ut-reconnect-row, .ut-app-card, ', '')); ok(verdictOf(c2.hidden.includes('ut-exit-answer')), 'RED: the strip\'s whitelist without the answer row (Allow / Deny / Approve) names it', c2.hidden); }
  // r12 (the r11 acceptance — the strip drew no reach pick yet its Allow / Always sent the pick made on another copy): A PRESS POINT
  // NEVER SENDS A SCOPE IT DOES NOT SHOW — every row whose answer carries a reach (the row module's drawsPick) stands in the strip
  // (a chat row) and the strip SHOWS the line that says it (scopeHtml's ut-ak-scope)
  const reachRows = (src) => [...src.matchAll(/const drawsPick = \(i\) => !!\(i && i\.action && i\.action\.type === '([\w-]+)'/g)].map((m) => m[1]);
  const scopeShown = (src, css) => { const said = (/const scopeHtml = [^\n]*<div class="([\w-]+)"/.exec(src) || [])[1] || null; return { said, shown: !!said && shownOf(css).body.includes(said) }; };
  const rr = reachRows(ROWSRC), sc = scopeShown(ROWSRC, CSS);
  ok(rr.length === 1 && gateOf(rr.every((ty) => FA.ROWS.some((r) => r.type === ty && r.chat))) && verdictOf(sc.shown), `RED-able (r12 — 9f8b8d846: no such line): every row whose answer carries a reach (${rr.join(', ')}) stands in the strip, and the strip SHOWS the line that says the reach (${sc.said})`, { rr, sc });
  { const c3 = scopeShown(ROWSRC, CSS.replace('.ut-ak-scope, ', '')); ok(!!c3.said && !c3.shown, 'RED: the strip\'s whitelist without the reach line names it — the strip would answer with a reach it hides', c3); }
}

// ── ⑤c ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// lane needs-card-tail r10 ADDENDUM (the owner 2026-10-30: «有权限申请的时候窗口应该触发闪烁和 inbox 附近的弹窗»): a NEW item that waits
// for the owner announces itself (the window flashes, a card at the For-you button). r11 (the r10 acceptance — r10's own rule
// here, «every need announces», let bands 3–5 announce: Dropline's band-5 dictionary reminder, a plain question, a vault-rotate
// suggestion — past the owner's toast budget): ONE attention policy — the announce is the band 1–2 arrival's toast, grown; the
// registry keeps no rule of its own (no announceWorthy) and only words the card; WHICH arrival announces is attention-model's
// toastWorthy. Its rows: the acceptance's shapes by band; every registry row ⇔ its band; the card's clock = the item's deadline.
console.log('⑤c THE ANNOUNCE\'s rows — ONE policy (toastWorthy: bands 1–2, the owner\'s switches); bands 3–5 move a number only; the card\'s clock is the item\'s deadline');
{
  const AM = require(path.join(ROOT, 'src/attention-model.js'));
  const has = typeof FA.announceWords === 'function';
  ok(gateOf(has) && !('announceWorthy' in FA), 'RED-able (r11 — 7ec6c6dcf exports announceWorthy, «a need, never a notice»): the registry WORDS the announce (announceWords) and keeps no rule of its own — which arrival announces is the attention model\'s', Object.keys(FA).filter((k) => /announce/.test(k)));
  if (has) {
    const NOW = Date.now(), ann = (i, policy = null) => AM.toastWorthy(AM.rowOf(i, NOW), policy), band = (i) => AM.rowOf(i, NOW).band;
    const base = { status: 'open', kind: 'action', createdAt: NOW, sessionKey: 'claude:c0ffee' }, waitType = FA.WAIT_ACTIONS[0];
    // the acceptance's shapes (repro/accept-r10/announce-bands.cjs) — and a date inside the 48 h window, an agent's call held on the owner
    const shapes = [
      ['Dropline\'s dictionary reminder (a plugin\'s, urgency low — lane voice-dictionary-nag: «no badge, no toast»)', { ...base, id: 'p1', origin: 'plugin', plugin: 'voice-input', urgency: 'low', text: 'Dropline suggests adding to your dictionary: CLAUDE.md', sessionKey: 'voice' }, 5, false],
      ['an agent\'s plain question', { ...base, id: 'q1', origin: 'agent', text: 'which one?' }, 5, false],
      ['a vault-rotate suggestion', { ...base, id: 'v1', origin: 'vault', text: 'rotate', action: { type: 'vault-rotate', entry: 'x' } }, 4, false],
      ['a date inside 48 h', { ...base, id: 'd1', origin: 'agent', text: 'renew it', due: NOW + 3600e3 }, 3, false],
      ['a permission ask (an exit run, urgent)', { ...base, id: 'e1', origin: 'machines', urgency: 'urgent', text: 'run', action: { type: 'exit-run-ask', askId: 'a' } }, 1, true],
      [`an agent's call held on the owner (${waitType})`, { ...base, id: 'w1', origin: 'agent', text: 'held', action: { type: waitType, askId: 'b' } }, 2, true],
    ];
    for (const [what, it, b, want] of shapes) ok(band(it) === b && ann(it) === want, `${what}: band ${band(it)} ⇒ ${want ? 'ANNOUNCES (the toast, grown)' : 'moves a number only — no card, no flash, no pulse (7ec6c6dcf announced it: its panel asked its own rule first — the RED is test-user-todos-layout ㉘, the REAL arrival path)'}`, { band: band(it), toastWorthy: ann(it) });
    ok(!ann(shapes[4][1], { off: [1] }) && !ann(shapes[5][1], { off: [2] }), 'a band the owner switched off announces nothing (its rows fall to band 5\'s order — decision 4)');
    const items = FA.ROWS.map((r, k) => ({ id: 'ut-a' + String(k).padStart(9, '0'), status: 'open', kind: 'action', origin: 'agent', text: r.type, createdAt: k + 1, sessionKey: 'claude:c0ffee', action: { type: r.type } }));
    const off = items.filter((i) => ann(i) !== [1, 2].includes(band(i)));
    ok(items.length >= 20 && !off.length, `over every registry row (${items.length}): an arrival announces ⇔ its band is 1 or 2 (${items.filter((i) => ann(i)).length} rows do — an agent's call held on the owner) — the band decides, never the row`, off.map((i) => i.action.type));
    const one = items.find((i) => FA.needOf(i));
    const T0 = 1_800_000_000_000, W2 = (o, now) => FA.announceWords({ ...one, ...o }, { who: 'ops', what: 'run python3', now });
    const a = W2({ expiresAt: T0 + 42e3 }, T0), b = W2({ expiresAt: T0 + 5 * 60e3 }, T0), c = W2({ expiresAt: T0 - 1 }, T0), d = W2({ status: 'done', resolvedBy: 'ask-expired' }, T0), e = W2({}, T0);
    ok(a.clock === '42 s left' && a.left === 42 && !a.expired && b.clock === '5 min left' && gateOf(c.expired) && c.clock === 'expired' && gateOf(d.expired) && d.clock === 'expired' && e.clock === '' && e.left === null && a.who === 'ops' && a.what === 'run python3',
      `the clock is the item's deadline: «${a.clock}» · «${b.clock}» · past it «${c.clock}» · resolved as expired «${d.clock}» · none «${e.clock}»`, { a, b, c, d, e });
    const zh = { '{n} s left': '还剩 {n} 秒', expired: '已过期' }, tz = (k, p) => (zh[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''));
    ok(FA.announceWords({ ...one, expiresAt: T0 + 42e3 }, { now: T0, t: tz }).clock === '还剩 42 秒', 'the client\'s t() words the clock (zh: «还剩 42 秒»)');
  }
}

// B-99f7 (vault-standing r6: three different run asks inside one toast's life read as three identical toasts — each said its
// record's one sentence): THE ARRIVAL'S WORDS — three run asks from the generated card facts (scripts/fixtures/
// vault-run-card-facts.json) say three different things, each its card's own headline (+ a known host; past two «and N more»);
// a run ask whose facts never arrived, an item with no run card ⇒ null (the record's words); the panel's arrival toast, its
// re-word on every snapshot and the announce card all say it (a cleared item: the record's sentence, wordsOf)
console.log('⑤d THE ARRIVAL\'s words (B-99f7) — a run ask\'s toast and announce card say its card\'s headline, its command\'s head and where it sends');
{
  const J = JSON.stringify;
  const FXV = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/vault-run-card-facts.json'), 'utf8')).variants, T0 = 1_800_000_000_000;
  const runAsk = (name, over = {}) => ({ id: 'ut-' + name, status: 'open', kind: 'action', origin: 'vault', urgency: 'urgent', sessionKey: 'claude:ops', text: 'ops wants to run a command with a stored secret', createdAt: T0, expiresAt: T0 + 60e3, action: { type: 'vault-run-ask', askId: 'a'.repeat(32), always: true, tool: 'x' }, facts: { ...FXV.find((v) => v.name === name).facts, ...over } });
  const has = typeof FA.arrivalWords === 'function', AW = (it, o = {}) => (has ? FA.arrivalWords(it, o) : null); // (the base has none: the legs fail by name, never a TypeError)
  const said = (Fm, it) => (typeof Fm.arrivalWords === 'function' && Fm.arrivalWords(it, {})) || it.text; // (the model's wordsOf(i, { arrival: true }), a cleared item aside)
  const three = ['hosts-unknown', 'hosts-known-always', 'config-reads'].map((n) => runAsk(n)), heads = three.map((it) => FA.runCardOf(it).headline);
  const clip = (c) => { const l = String(c).replace(/\s+/g, ' ').trim(); return l.length > 60 ? l.slice(0, 59).trimEnd() + '\u2026' : l; }; // (the card's command, as the arrival cuts it)
  const w3 = three.map((it) => said(FA, it)), many = said(FA, runAsk('hosts-known-always', { hosts: { known: true, list: ['a.example', 'b.example', 'c.example', 'd.example'] } }));
  const sel = said(FA, runAsk('hosts-known-always', { cmd: "psql -h db.example.com -U svc -c 'select 1'" })), drop = said(FA, runAsk('hosts-known-always', { cmd: "psql -h db.example.com -U svc -c 'drop table orders'" }));
  const longW = said(FA, runAsk('hosts-known-always', { cmd: 'psql ' + 'x'.repeat(300) }));
  const none = [AW({ ...three[0], facts: null }), AW({ id: 'q1', status: 'open', kind: 'action', origin: 'agent', text: 'which one?' }), AW(null)];
  const ZH = fs.readFileSync(path.join(ROOT, 'src/lib/i18n-zh.js'), 'utf8'), zhOf = (k) => { const m = ZH.match(new RegExp('^  ' + JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': ("(?:[^"\\\\]|\\\\.)*"),?$', 'm')); return m ? JSON.parse(m[1]) : null; };
  const zkeys = ['sends to {hosts}', 'sends to {hosts} and {n} more', 'where it sends is unknown', '{who} wants to run {tool} with “{entries}”'], zd = Object.fromEntries(zkeys.map((k) => [k, zhOf(k)]));
  const tz = (k, p) => (zd[k] || k).replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''));
  const wz = AW(three[1], { t: tz }), wz0 = AW(three[0], { t: tz });
  ok(gateOf(has) && new Set(w3).size === 3 && w3[0] === `${heads[0]} · ${clip(FA.runCardOf(three[0]).cmd)} · where it sends is unknown` && w3[1] === `${heads[1]} · ${clip(FA.runCardOf(three[1]).cmd)} · sends to db.example.com` && gateOf(w3[2].startsWith(heads[2] + ' · curl ')) && gateOf(w3[2].endsWith(' · where it sends is unknown'))
    && gateOf(w3.every((w) => !/a command with a stored secret/.test(w))) && gateOf(many.endsWith(' · sends to a.example, b.example and 2 more')) && sel !== drop && gateOf(/drop table orders/.test(drop)) && longW.length <= heads[1].length + 95 && gateOf(/… · sends to db\.example\.com$/.test(longW)) && verdictOf(none.every((x) => x === null)),
    `RED-able (B-99f7 — b06f36e90: three toasts «ops wants to run a command with a stored secret»): three run asks say three things — each its card's headline, its command's head, where it sends or that it is unknown (${J(w3)}); four hosts «…${many.slice(-40)}»; one program + one secret, two commands ⇒ two sentences; a long command cut at 60 («…${longW.slice(-40)}»); no facts / no run card ⇒ null (${J(none)})`, { w3, many, sel, drop, longW, none });
  ok(gateOf(Object.values(zd).every(Boolean)) && gateOf(/^运维 想用.生产数据库 · 密码.运行 psql · psql -h db\.example\.com .* · 发往 db\.example\.com$/.test(wz || '')) && verdictOf(/· 发往哪里未知$/.test(wz0 || '')),
    `the client's t() words it from the REAL zh dictionary («${wz}» · «…${(wz0 || '').slice(-12)}»)`, { zd, wz, wz0 });
  const PSRC = fs.readFileSync(path.join(ROOT, 'src/lib/user-todos-panel.js'), 'utf8');
  const ASRC = fs.readFileSync(path.join(ROOT, 'src/lib/user-todos-actions.js'), 'utf8');
  const wired = { of: /const wordsOf = \(i, o\) => \(isCleared\(i\) \? clearedText\(\) : \(o && o\.arrival && arrivalWords\(i, \{ t \}\)\) \|\| /.test(ASRC),
    toast: /showToast\(`\$\{head\} · \$\{labelled\(nameFor\(i\.sessionKey, \[i\]\), wordsOf\(i, \{ arrival: true \}\)\)\}`/.test(PSRC), reword: /const want = `\$\{el\.dataset\.todoHead\} · \$\{labelled\(nameFor\(it\.sessionKey, \[it\]\), wordsOf\(it, \{ arrival: true \}\)\)\}`;/.test(PSRC),
    card: /const annWords = \(it\) => announceWords\(it, \{ who: nameFor\(it\.sessionKey, \[it\]\), what: wordsOf\(it, \{ arrival: true \}\),/.test(PSRC) };
  ok(verdictOf(Object.values(wired).every(Boolean)), `the panel says it on every arrival surface: the arrival toast, its re-word from the current record, the announce card — through the model's ONE wordsOf (its arrival option), a cleared item's sentence first (${J(wired)})`, wired);
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const FSRC = fs.readFileSync(path.join(ROOT, 'src/foryou-actions.js'), 'utf8'), from = '  const v = runCardOf(item, { t });\n  if (!v || !v.cmd || !v.headline) return null;\n';
  const Fm = FSRC.split(from).length === 2 ? require(mutantCopies('b99f7', ROOT).write('src/foryou-actions.js', editAnchor(FSRC, from, '  const v = null;\n  if (!v) return null;\n', "src/foryou-actions.js"), 'arrival')) : null;
  const wm = Fm ? three.map((it) => said(Fm, it)) : null;
  ok(!!wm && new Set(wm).size === 1, `CONTROL (B-99f7): the mutant whose arrival says the record's words makes the three asks read alike (${J(wm && wm[0])}) — the leg goes red`, wm);
}

// B-d868: the run card says WHO STARTED THE TURN asking, beside «Allow for 1 hour» — the door's kept fact in words
console.log('⑤e WHO STARTED THE TURN (B-d868) — the «Allow for 1 hour» lines end with the door\'s kept fact in words; unproved ⇒ «not recorded»');
{
  const J = JSON.stringify, FXV = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/fixtures/vault-run-card-facts.json'), 'utf8')).variants, base = FXV.find((v) => v.name === 'hosts-unknown').facts, T0 = 1_800_000_000_000;
  const card = (turnBy) => FA.runCardOf({ id: 'ut-d868', status: 'open', kind: 'action', origin: 'vault', sessionKey: 'claude:ops', text: 'x', createdAt: T0, expiresAt: T0 + 60e3, action: { type: 'vault-run-ask', askId: 'a'.repeat(32), always: false, window: true, tool: 'x' },
    facts: { ...base, window: { offered: true, until: T0 + 3600e3, entries: ['Router'], switchOn: false, ...(turnBy === undefined ? {} : { turnBy }) } } });
  const last = (tb) => { const v = card(tb); const l = v && v.window && v.window.lines; return Array.isArray(l) ? l[l.length - 1] : null; };
  const got = { person: last({ by: 'person' }), peer: last({ by: 'peer', name: 'Sender Session' }), task: last({ by: 'task' }), unrecorded: last({ by: 'unrecorded' }), odd: last({ by: 'person-ish' }), nameless: last({ by: 'peer' }) };
  const before = card(undefined), beforeLines = before && before.window ? before.window.lines : null;
  ok(got.person === 'The turn running when this asked was started by you' && got.peer === 'The turn running when this asked was started by another session, «Sender Session»' && got.task === 'The turn running when this asked was started by a background task finishing' && got.unrecorded === 'Who started this turn is not recorded' && got.odd === 'Who started this turn is not recorded' && got.nameless === 'The turn running when this asked was started by a delivered message, not typed here' && gateOf(Array.isArray(beforeLines)) && !beforeLines.some((x) => /This turn was started|not recorded/.test(x)),
    `RED-able (fe1d59c41: the card said nothing of it): the window's lines end with who started the turn — ${J(got)}; a card filed before the fact says nothing of it`, { got, beforeLines });
  const VD = fs.readFileSync(path.join(ROOT, 'src/server/vault-run-door.js'), 'utf8'), WI = fs.readFileSync(path.join(ROOT, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const iBound = VD.indexOf("        if (wfacts && JSON.stringify(wfacts).length > WINDOW_FACTS_MAX) { winUntil = null; wfacts = null; }"), iTurn = VD.indexOf("        if (wfacts) { let tb = null; try { tb = (useFacts(caller) || {}).turnBy; } catch { tb = null; } wfacts.turnBy = ");
  ok(iBound > 0 && iTurn > iBound && gateOf(/wfacts\.turnBy = tb && typeof tb === 'object' && typeof tb\.by === 'string' \? [^\n]* : \{ by: 'unrecorded' \}; \}/.test(VD)) && gateOf(WI.includes("turnBy: tb ? require('../message-manager.js').turnByForAsk({ ...tb, by: String(tb.by || 'unrecorded') }, s._turnByBackground) : null };"))
    && verdictOf(VD.includes("const tb0 = facts.window && facts.window.turnBy; facts.window = windowFactsOf(wList, wUntil, q.entries, { switchOn: !!q.plan.wswitch }); if (tb0) facts.window.turnBy = tb0;")),
    'the door copies the conversation\'s kept fact into the window\'s facts AFTER their own size bound (it never withdraws «Allow for 1 hour»; a conversation it cannot read ⇒ «unrecorded»), a redraw keeps the ask\'s fact; the wiring reads it off the session claude-stream-json keeps it on');
  // the reader's should (the owner's know / operate rule): on the For-you strip the window's lines are the fold's — who started
  // the turn rides the fold's SUMMARY, always shown (a phone never opens a title)
  const vb = card({ by: 'person' }), ROW = fs.readFileSync(path.join(ROOT, 'src/lib/user-todos-row.js'), 'utf8');
  ok(!!vb && gateOf(Array.isArray(vb.window.by)) && vb.window.by[0].text === 'The turn running when this asked was started by you' && !('by' in (card(undefined) || { window: {} }).window)
    && gateOf(ROW.includes("<summary>${win.by ? `<span class=\"ut-run-hint ut-run-hint-window\">${segHtml(win.by)}</span> ` : ''}${win.short ? `<span class=\"ut-run-hint ut-run-hint-window ut-run-hint-short\">${segHtml(win.short)}</span> ` : ''}")) && (ROW.split("(win.lines || []).filter((l) => !win.by || l !== segText(win.by))").length - 1) === 2
    && last({ by: 'unrecorded', why: 'background' }) === 'Who started this is not recorded: background work another turn started is still running',
    'the strip: the card hands its window `by` (the same words) and the strip draws it in the fold\'s summary, beside the hour\'s short words — seen without opening anything', vb && vb.window);
  const FS = fs.readFileSync(path.join(ROOT, 'src/foryou-actions.js'), 'utf8'), from = "    ...(w.turnBy && typeof w.turnBy === 'object' ? [turnByWords(w.turnBy, t)] : [])];";
  const k = FS.split(from).length - 1;
  ok(k === 1, `the anchor of the control B-d868 card-line is in the source (once)`, `found ${k} times`);
  if (k === 1) { const { mutantCopies } = await import('./mutant-copy.mjs'); const FAx = require(mutantCopies('d868fa', ROOT).write('src/foryou-actions.js', editAnchor(FS, from, '    ];', "src/foryou-actions.js"), 'no-turn-line'));
    const v = FAx.runCardOf({ id: 'ut-d868', status: 'open', kind: 'action', origin: 'vault', sessionKey: 'claude:ops', text: 'x', createdAt: T0, expiresAt: T0 + 60e3, action: { type: 'vault-run-ask', askId: 'a'.repeat(32), always: false, window: true, tool: 'x' }, facts: { ...base, window: { offered: true, until: T0 + 3600e3, entries: ['Router'], switchOn: false, turnBy: { by: 'person' } } } });
    ok(!!v && !v.window.lines.some((x) => /The turn running when this asked was started/.test(x)), `CONTROL (B-d868): the copy without the line says nothing of who started the turn — the leg goes red`, v && v.window && v.window.lines); }
}

// ── ⑥ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑥ bandDoorsOf\'s types are rows; every field from its closed set; the CLI line each row declares');
{
  const vi = code(files['src/vault-inventory.js']); const body = vi.slice(vi.indexOf('function bandDoorsOf('), vi.indexOf('\n}', vi.indexOf('function bandDoorsOf(')));
  const bt = [...body.matchAll(/type === '([a-z-]+)'/g)].map((m) => m[1]);
  ok(bt.length >= 4 && verdictOf(bt.every((t) => FA.ROW_OF[t])), `bandDoorsOf (src/vault-inventory.js) branches on rows only (${bt.join(', ')})`, bt);
  const SCOPES = ['conversation', 'about', 'group'];
  const badFieldsOf = (rows) => rows.filter((r) => !FA.ANSWERS.includes(r.answer) || !FA.CARDS.includes(r.card) || typeof r.handled !== 'boolean' || typeof r.waits !== 'boolean' || typeof r.chat !== 'boolean' || !SCOPES.includes(r.scope) || !(r.identity === null || /^[a-zA-Z]+$/.test(r.identity)) || (r.opens !== undefined && !FA.OPENS.includes(r.opens))).map((r) => r.type);
  const badF = badFieldsOf(FA.ROWS);
  ok(badFieldsOf([{ ...FA.ROW_OF['host-key'], type: 'ghost-door', opens: 'ghost-dialog' }]).join() === 'ghost-door', 'RED CONTROL (lane lg-remote-hardening): a row that declares a dialog outside OPENS is out of the closed set');
  ok(!badF.length, 'every row\'s answer / card / scope from its closed set, booleans boolean, identity a field name or null, a declared dialog (`opens`) one of OPENS', badF);
  const bins = {}; for (const r of FA.ROWS) if (r.cli) (bins[r.cli.bin] = bins[r.cli.bin] || []).push(r);
  const badC = [];
  for (const [bin, rows] of Object.entries(bins)) {
    let src = ''; try { src = read('data/bin/' + bin); } catch { badC.push(`${bin}: no such CLI`); continue; }
    for (const r of rows) {
      if (!['filed', 'wait', 'own'].includes(r.cli.line)) badC.push(`${r.type}: line ${r.cli.line}`);
      if (r.cli.line === 'filed' && !/console\.log\((?:answer|r|d)\.filed\)/.test(src)) badC.push(`${r.type}: ${bin} prints no hub line`);
      if (r.cli.line === 'wait' && !/card in this conversation|answer it on the card|answer on the card/.test(src)) badC.push(`${r.type}: ${bin}'s wait note names no card`);   // stale-pins: kept — the older wait-note words stay accepted (B-48a4 U3)
    }
  }
  ok(!badC.length, `the CLI line of every row that names one (${Object.keys(bins).join(', ')}): 'filed' ⇒ the CLI prints the hub's line, 'wait' ⇒ its note names the card`, badC);
}

// ── ⑦ ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑦ THE RATCHET — the foryou family in the literal-id branch census');
{
  const IB = await import(path.join(ROOT, 'scripts/id-branch-census.mjs'));
  const base = JSON.parse(read('scripts/fixtures/id-branch-baseline.json'));
  ok(gateOf(IB.FAMILIES.foryou) && JSON.stringify(IB.FAMILIES.foryou.ids) === JSON.stringify(FA.ROWS.map((r) => r.type)) && verdictOf(IB.FAMILIES.foryou.owners.some((o) => o.file === 'src/foryou-actions.js')), 'the foryou family\'s ids ARE the registry\'s types, the registry its owner');
  const now = IB.census(ROOT).counts.foryou;
  const j = IB.judge({ foryou: base.foryou || {} }, { foryou: now });
  ok(!!base.foryou && !j.rises.length, `the baseline holds the family (${IB.total(base.foryou)} branch lines) and nothing rose (${IB.total(now)} now) — test-architecture §78 keeps it falling only`, j.rises);
}

console.log('⑧ THE ONE-CARD PAGE (row B-3dc8, r6400 item 11; r6663 THE LAW) — every page row NAMES its card, every card has its branch in public/card.html, every branch there is a card');
{
  const PAGE = read('public/card.html');
  const cardBranches = (html) => new Set([...code(html).matchAll(/\bcur\.page === '([a-z][a-z0-9-]*)'/g)].map((x) => x[1]).filter((c) => c !== 'ask'));   // 'ask' = the plain ask (U1), no row
  const typeBranches = (html) => new Set([...code(html).matchAll(/\btype === '([a-z][a-z0-9-]*)'/g)].map((x) => x[1]));
  const pageCensus = (rows, html, cards = FA.PAGE_CARDS) => {
    const out = [], got = cardBranches(html), types = typeBranches(html);
    for (const r of rows) if (r.page !== undefined && !cards.includes(r.page)) out.push(`row '${r.type}' says page: ${JSON.stringify(r.page)} — name its card (${cards.join(', ')}); a shared mark draws every kind as one card`);
    for (const c of cards) if (!got.has(c)) out.push(`the card '${c}' has no \`cur.page === '${c}'\` branch in public/card.html`);
    for (const c of got) if (!cards.includes(c)) out.push(`public/card.html branches on the card '${c}' that no row names`);
    for (const t of types) { const r = rows.find((x) => x.type === t); if (!r || !cards.includes(r.page)) out.push(`public/card.html branches on the type '${t}' whose row names no card`); }
    return out;
  };
  const now = pageCensus(FA.ROWS, PAGE);
  ok(!now.length && JSON.stringify(FA.PAGE_TYPES) === JSON.stringify(FA.ROWS.filter((r) => FA.PAGE_CARDS.includes(r.page)).map((r) => r.type)) && verdictOf(FA.PAGE_TYPES.every((t) => FA.pageCardOf(t) === FA.ROW_OF[t].page)),
    `the page draws each page row by its NAMED card (${FA.PAGE_TYPES.map((t) => t + ' → ' + FA.pageCardOf(t)).join(', ')}); any other item gets its words and the door`, now);
  ok(verdictOf(pageCensus([...FA.ROWS.filter((r) => r.type !== 'channel-watch-request'), { ...FA.ROW_OF['channel-watch-request'], page: true }], PAGE).some((x) => /row 'channel-watch-request' says page: true — name its card/.test(x))), 'RED (r6663: the shared mark): a row marked page: true names no card — named');
  ok(verdictOf(pageCensus(FA.ROWS, PAGE.replace('<script>', "<script>if (cur.page === 'zzz') {}\n")).some((x) => /branches on the card 'zzz'/.test(x))), 'RED: a branch in the page for a card no row names is named');
  const nopage = FA.ROWS.find((r) => r.page === undefined).type;
  ok(verdictOf(pageCensus(FA.ROWS, PAGE.replace('<script>', `<script>if (a.type === '${nopage}') {}\n`)).some((x) => x.includes(`the type '${nopage}' whose row names no card`))), 'RED: a type branch in the page for a row with no card is named');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
