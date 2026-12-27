#!/usr/bin/env node
// THE ONE-CARD PAGE's VAULT CARD (row B-3dc8 U3 — 主开发 r6400 items 19 to 23, r6489, lane bl-vault). FAST, in-process: no hub, no browser.
//   ① the server's view: the paste request of a value is the page's vault card (its id, Save / Refuse); the file, login and two-step
//      pastes and the three use approvals keep the door (the app draws those through its facts model — never a weaker door)
//   ② the markup (item 21): the page's marks are the app's ONE list, its account-name field the vault form's — a planted copy red
//   ③ the words (items 6, 20): the word keys are the app's own zh / ja, the box's words the app's own — a planted row red
//   ④ THE CLOSED LIST (r6489 1): each code after which the page says «not saved» is a refusal its route gives BEFORE any effect —
//      a census row with its route line; any other reply is THE HOLD
//   ⑤ the roads and the stores (r6489 2): the paste's door and the unlock only; the vault block writes no storage, no log, no address
//   ⑥ the real routes (r6489 6): the paste request's answer carries the card's address from the instance's record, never the Host; every
//      agent credential is refused at the card's read and at its press
//   ⑦ the page in a stand-in browser: the card, arming, a save, a lock and its unlock (the field kept, the same element), THE HOLD,
//      a stale card, a sign-out, pagehide — the typed value never in an address or a store
//   ⑧ 主开发 r6520 / r6531 (the round's must and the pictures' finds): a CLOSED card says its END first — the hold then «Read it again»
//      of an item closed as stored says Saved (the red: 1bb615c3e's draw), one scene an end, every door kind; a door kind's own
//      translated lines, never «… below»; a vault locked at the read: ONE press unlocks and saves; the unlock's own words, its own
//      hold, the pace's time; Enter; the answer above the buttons; signed out at the press, the true sentence
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): the marks red's edit, by its anchor
import { mutantCopies } from './mutant-copy.mjs';   // r6703: the release's sentence planted back in a copy (never src/)

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MUT = mutantCopies('one-card-vault', REPO);
const require = createRequire(import.meta.url);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
let passed = 0, failed = 0;
const ok = (c, name, detail) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === undefined ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); } };

const AS = require(path.join(REPO, 'src/ask-shown.js'));
const FA = require(path.join(REPO, 'src/foryou-actions.js'));
const VP = require(path.join(REPO, 'src/vault-paste.js'));
const IR = require(path.join(REPO, 'src/integration-registry.js'));
const VR = require(path.join(REPO, 'src/routes/vault.js'));
const PI = await import(pathToFileURL(path.join(REPO, 'src/lib/person-input.js')).href);
const VSF = await import(pathToFileURL(path.join(REPO, 'src/lib/vault-secret-form.js')).href);
const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
const JA = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
const HTML = read('public/card.html');
const SCRIPT = (HTML.match(/<script>([\s\S]*)<\/script>/) || [])[1] || '';
const BLOCK = (SCRIPT.match(/\/\/ ── B-3dc8 U3 \(lane bl-vault, 主开发[\s\S]*?(?=\n {2}function say\()/) || [''])[0];

console.log('① the server\'s view: the paste request of a value is the vault card; everything else of the vault keeps the door');
{
  const it = (action, o = {}) => ({ id: 'ut-v', text: 't', detail: 'd', status: 'open', via: 'vault', origin: 'vault', kind: 'action', action, ...o });
  const paste = AS.askPageView(it({ type: 'secret-request', requestId: 'sr-0a1b2c3d4e5f', kind: 'password', conv: 'c', grant: { hosts: [] } }));
  ok(paste.page === 'vault' && paste.vault.id === 'sr-0a1b2c3d4e5f' && JSON.stringify(paste.vault.answers) === '["store","deny"]', 'a paste request of a value is the vault card: its request id, Save / Refuse', paste);
  ok(AS.askPageView(it({ type: 'secret-request', requestId: 'sr-1', kind: '', into: 'lark:appSecret' })).page === 'vault', 'a paste into an Integrations field (one masked value) is the vault card too');
  const doors = ['file', 'login', 'totp'].map((k) => AS.askPageView(it({ type: 'secret-request', requestId: 'sr-2', kind: k })).page);
  ok(doors.every((p) => p === 'door'), 'the file, login and two-step pastes keep the door (several fields, the file box)', doors);
  const uses = [it({ type: 'vault-run-ask', askId: 'va-1', always: true }), it({ type: 'vault-grant-ask', askId: 'vq-1' }), it({ type: 'vault-job-ask', askId: 'vj-1', rev: 1 })].map((i) => AS.askPageView(i).page);
  ok(uses.every((p) => p === 'door'), 'the three use approvals (run, request, job) keep the door: the app draws them through its facts model, its masked-link note and the run\'s scrub warning — the page never draws a weaker door (r6489 3)', uses);
  const SAID = VP.SAID_KEYS;
  const closedOf = (by, o = {}) => AS.askPageView(it({ type: 'secret-request', requestId: 'sr-3', kind: 'password' }, { status: 'done', resolvedBy: by, i18n: { text: { key: '{who} asks you for a secret: {words}', params: { who: 'B', words: 'w' } }, detail: [{ key: 'What: {words}', params: { words: 'w' } }, { key: SAID[0] }] }, ...o }));
  const ends = FA.ROW_OF['secret-request'].ends, views = ends.map((e) => closedOf(e));
  ok(ends.length >= 5 && views.every((v, i) => v.page === 'vault' && v.end === ends[i] && JSON.stringify(v.vault.answers) === '[]'), `THE MUST (r6520): a CLOSED paste is the vault card's closed draw — no answer, and the END its record met for each of its row's ${ends.length} ends (${ends.join(', ')})`, views.map((v) => [v.page, v.end, v.vault]));
  ok(JSON.stringify(closedOf('stored').lines) === JSON.stringify([{ key: 'What: {words}', params: { words: 'w' } }]) && JSON.stringify(closedOf('stored', { i18n: null, detail: 'What: w\n' + SAID[0] }).lines) === '["What: w"]',
    'a closed card\'s lines are the item\'s own (its i18n lines, else its English detail\'s) less the line that says how to answer on the card', closedOf('stored').lines);
  const G = { key: VP.GRANT_KEYS[2] }, gl = (by, fact = { grantedFor: '8h' }) => closedOf(by, { resolvedFact: by === 'stored' ? fact : null, i18n: { text: { key: 'x' }, detail: [{ key: 'What: {words}', params: { words: 'w' } }, G, { key: SAID[0] }] } }).lines.map((l) => l.key);
  ok(JSON.stringify(gl('stored')) === JSON.stringify(['What: {words}', VP.SAVED_OF[G.key]]) && JSON.stringify(gl('stored', null)) === '["What: {words}"]' && ['denied', 'expired', 'vault_locked', 'ask-over', 'agent'].every((e) => JSON.stringify(gl(e)) === '["What: {words}"]') && AS.askPageView(it({ type: 'secret-request', requestId: 'sr-4', kind: 'file' }, { i18n: { text: { key: 'x' }, detail: [G] } })).lines[0].key === G.key,
    'r6578 (3): a CLOSED card\'s grant sentence — on a saved card said as it now stands (its saved form), and not drawn where that save gave the permission to nobody (row B-0b2c), nor on any other end (nothing was opened); an open door kind keeps the condition', gl('stored'));
  ok(AS.askPageView(it({ type: 'vault-run-ask', askId: 'va-1' }, { status: 'done', resolvedBy: 'ask-expired' })).end === 'ask-expired' && AS.askPageView(it({ type: 'vault-run-ask', askId: 'va-1' }, { status: 'done', resolvedBy: 'vault', resolvedFact: { outcome: 'denied' } })).end === 'denied',
    'r6531 A: EVERY closed item\'s view carries its end — a use approval the hub ended (ask-expired), a producer\'s outcome-in-the-fact read in the ruled word (endOf)');
  const B = { who: 'B', words: 'w', purpose: 'p' };
  const kinds = { file: VP.cardOf({ ...B, target: { kind: 'entry', entryKind: 'file', label: 'cert', hosts: [] } }), login: VP.cardOf({ ...B, target: { kind: 'login', origin: 'https://example.com' } }),
    update: VP.cardOf({ ...B, target: { kind: 'login', origin: 'https://example.com', user: 'userL', update: 'x' } }), totp: VP.cardOf({ ...B, target: { kind: 'totp', name: 'example' } }) };
  const doorLines = Object.entries(kinds).map(([k, c]) => { const v = AS.askPageView(it({ type: 'secret-request', requestId: 'sr-4', kind: k === 'update' ? 'login' : k }, { i18n: c.i18n, detail: c.detail })); return [k, v.page, c.i18n.detail.filter((l) => SAID.includes(l.key)).length, c.i18n.detail.length - v.lines.length, v.lines.some((l) => SAID.includes(l.key))]; });
  ok(SAID.length === 6 && doorLines.every(([, pg, said, dropped, left]) => pg === 'door' && said >= 1 && dropped === said && !left), 'r6531 B: a door kind (the file, the login, its update, the two-step) — its own lines less every one that says how to answer on the card («below» where nothing is below); the six such lines named once (VP.SAID_KEYS)', doorLines);
  const lk = (st) => AS.askPageView(it({ type: 'secret-request', requestId: 'sr-0a1b2c3d4e5f', kind: 'password' }), { vaultState: () => st }).vault;
  ok(lk('locked').locked === true && lk('unlocked').locked === false && Object.keys(lk('locked')).sort().join() === 'answers,id,locked' && AS.askPageView(it({ type: 'secret-request', requestId: 'sr-3', kind: 'password' }, { status: 'done' }), { vaultState: () => 'locked' }).vault.locked === undefined,
    'r6531 D: the owner\'s read of an OPEN paste card says whether the vault is locked — a state, never a value (a closed card: nothing)', lk('locked'));
  ok(Object.keys(paste.vault).sort().join() === 'answers,id', 'THE USE LAW: the read hands the page the request id and the answers only — no value', Object.keys(paste.vault));
  ok(JSON.stringify(FA.ROWS.filter((r) => r.page === 'vault').map((r) => r.type)) === '["secret-request"]' && FA.pageCardOf('secret-request') === 'vault' && FA.vaultCardOf(it({ type: 'channel-watch-request', id: 'x' })) === null && FA.vaultCardOf(it({ type: 'open-channel', key: 'x/y' })) === null, 'the one vault page row is the paste request, NAMED (r6663: page: \'vault\'); no other kind is a vault card — the request kinds name their own; its rule lives with the types\' owner (vaultCardOf, test-architecture §78)', FA.PAGE_TYPES);
}

console.log('② the markup (item 21): the app\'s ONE list of marks, the vault form\'s account field');
const lit = (name, src = SCRIPT) => { const m = src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`)); return m ? JSON.parse(m[1].replace(/'/g, '"')) : null; };
{
  const marks = lit('NOT_SIGN_IN'), same = (a) => JSON.stringify(a) === JSON.stringify(PI.NOT_SIGN_IN_ATTRS);
  ok(same(marks), 'the page\'s NOT_SIGN_IN is the app\'s NOT_SIGN_IN_ATTRS, row for row (the pasted value\'s box wears the WHOLE list)', marks);
  ok(!same(lit('NOT_SIGN_IN', anchored(SCRIPT, "['data-1p-ignore', 'true'], ", '', 'the page\'s marks less one'))), 'RED: a page copy that drops one mark (data-1p-ignore) is caught by the same check');
  const acct = (SCRIPT.match(/const VAULT_ACCOUNT = '([^']*)';/) || [])[1];
  ok(acct === VSF.VAULT_ACCOUNT && /el\('input', 'vault-secret-account'\)/.test(BLOCK) && /who\.className = 'vault-secret-account'/.test(read('src/lib/vault-secret-form.js')) && /who\.autocomplete = 'username'/.test(BLOCK) && /who\.readOnly = true; who\.hidden = true; who\.tabIndex = -1;/.test(BLOCK) && /vpw\.autocomplete = 'current-password'/.test(BLOCK) && VSF.secretWord('current') === 'current-password',
    `the second password stands in the page's own form: the hidden read-only account field «${VSF.VAULT_ACCOUNT}» first (the app's class, r6520 5), the field current-password (vaultSecretForm's words)`, acct);
  const CODE2 = BLOCK.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n'), sites = (CODE2.match(/\battrs\(|\bmark\(/g) || []).length;
  ok(sites === 3 && CODE2.includes('attrs(i, [...NOT_SIGN_IN, ...also])') && CODE2.includes("attrs(who, [['aria-hidden', 'true']])") && CODE2.includes("mark(el('input', 'secret'), [['enterkeyhint', 'done']])") && /el\.setAttribute\(k, v\)/.test(read('src/lib/person-input.js')) && /notSignIn\(i\); i\.setAttribute\('enterkeyhint', 'done'\)/.test(read('src/lib/vault-paste-box.js')),
    'THE ATTRIBUTES (r6520 5): every mark set as an attribute, as the app\'s notSignIn — the block\'s one writer called with literals only: the app\'s list, aria-hidden on the account field, the app\'s enter hint on the value box', sites);
  ok(/f\.addEventListener\('submit', \(e\) => e\.preventDefault\(\)\)/.test(BLOCK) && /form-action 'none'/.test(HTML), 'the form never submits: preventDefault, and the page\'s policy says form-action none');
}

console.log('③ the words (items 6, 20): the app\'s own zh / ja');
const W = new Function(`return ${(SCRIPT.match(/const W = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
{
  const VK = new Function(`return ${(SCRIPT.match(/const VK = (\{[\s\S]*?\n {2}\});/) || [])[1] || 'null'};`)();
  const check = (table) => Object.entries(table || {}).filter(([k, v]) => ZH[k] !== v.zh || JA[k] !== v.ja).map(([k]) => k);
  ok(!!VK && Object.keys(VK).length >= 10 && !check(VK).length, `every word key the page holds (${VK ? Object.keys(VK).length : 0}) carries the app's own zh and ja`, check(VK));
  ok(check(VK ? { ...VK, 'What: {words}': { zh: '改过的', ja: (VK['What: {words}'] || {}).ja } } : null).length === 1, 'RED: a planted row whose zh differs from the app\'s is named');
  ok(Object.keys(VK || {}).some((k) => /8 hours/.test(k)), 'the paste\'s 8-hour grant sentence is a held key (the person reads what the press grants, in their language)');
  // r6520 (1) / r6531 B: EVERY word key a paste card can be SENT — the cards the product's own builder makes: each Integrations field a
  // paste may target, each entry kind (a file among them) with a description and without, replacing or not, each grant sentence, a
  // login (new, its update), a two-step code; the lines that say how to answer on the card are drawn on the open value card only
  const targets = [];
  for (const row of IR.ROWS) for (const f of row.fields || []) { const t = VP.targetOf({ into: `${row.id}.${f.key}` }); if (t.ok) targets.push(t.target); }
  const fields = targets.length;
  for (const entryKind of [...VP.ENTRY_KINDS, VP.FILE_KIND]) for (const hosts of [[], ['api.example.com']]) for (const note of [null, 'a note']) targets.push({ kind: 'entry', entryKind, label: 'deploy', hosts, ...(note ? { note } : {}) });
  targets.push({ kind: 'login', origin: 'https://example.com' }, { kind: 'login', origin: 'https://example.com', user: 'userL', update: 'x' }, { kind: 'totp', name: 'example' }, { kind: 'totp', name: null });
  const keysOf = (l, out) => { if (l && typeof l === 'object') { if (typeof l.key === 'string') out.add(l.key); for (const v of Object.values(l.params || {})) keysOf(v, out); } return out; };
  const sent = new Set();
  for (const target of targets) for (const replaces of [false, true]) for (const grant of [null, { hosts: [] }]) { const c = VP.cardOf({ who: 'B', words: 'w', purpose: 'p', target, replaces, grant }); keysOf(c.i18n.text, sent); for (const l of c.i18n.detail) keysOf(l, sent); }
  const drawn = [...[...sent].filter((k) => !VP.SAID_KEYS.includes(k) || k === VP.SAID_KEYS[0]), ...new Set(Object.values(VP.SAVED_OF)),   // r6578 (3): a saved card's grant, as it stands
    '{who} wants to run a command with a stored secret', '{who} asks to use a stored secret', 'Background job «{name}» asks to use {secrets} — set up by {who}'];   // r6578 (9): the use approvals' heads
  ok(/const VPASTE = Object\.keys\(VK\)\.find\(\(k\) => k\.startsWith\('Paste it below and press'\)\);/.test(SCRIPT) && Object.keys(VK || {}).filter((k) => k.startsWith('Paste it below and press')).join() === VP.SAID_KEYS[0], 'the page\'s paste line (the one the locked card swaps for its own) is read from its table — ONE row, src/vault-paste.js PASTE_SAID (r6634 9: not typed twice)');
  const lacks = (table) => drawn.filter((k) => !(table || {})[k]);
  ok(fields >= 5 && drawn.length >= 30 && !lacks(VK).length, `EVERY word key a paste card can be sent and the page draws (${drawn.length}: ${fields} Integrations fields, every entry kind, the file, the login, the two-step, each grant sentence) is a row of the page's table — the app's own zh and ja`, lacks(VK));
  // 主开发 r7907 (a) / r7913: A USER NAME's CARD (row B-0b6d, record 2956) — its three words are rows (above); its box is SHOWN, asked by
  // the same field of the item the app asks (src/lib/vault-paste-box.js isUserNameAsk: the action's kind) — the drawn type is read in
  // a real page by test-one-card-vault-chrome ⑤ (with its red); here the page's question is pinned to the app's
  const BOXSRC = read('src/lib/vault-paste-box.js');
  ok(/const isUserNameAsk = \(i\) => isSecretAsk\(i\) && i\.action\.kind === 'user-name';/.test(BOXSRC)
    && /const unAsk = \(\) => \{ const a = \(cur && cur\.item && cur\.item\.action\) \|\| \{\}; return a\.type === 'secret-request' && a\.kind === 'user-name'; \};/.test(SCRIPT)
    && /if \(unAsk\(\)\) \{ vbox\.type = 'text'; vbox\.placeholder = w\('va_userName'\); \} else \{ vbox\.type = 'password';/.test(SCRIPT),
    'r7913: the page asks the item\'s action kind for a user name as the app does, and draws that box as shown text (every other kind hidden)');
  ok(lacks({ ...VK, 'What for, in the agent\'s words: {purpose}': undefined }).join() === 'What for, in the agent\'s words: {purpose}', 'RED: the table less the purpose line is named — the pin reads what a card is SENT, not what the page holds (r6520 1)');
  ok(!Object.values(W).concat(Object.values(VK || {})).some((v) => /助手/.test(v.zh || '')), 'r6531 G: ONE word for the agent inside a card — no row of the page says «助手» (the app\'s own line cured where it lives, src/lib/i18n-zh.js)');
  const app = { va_store: 'Save to vault', va_refuse: 'Refuse', va_storeLabel: 'What to store', va_value: 'Paste it here', va_userName: 'Type the user name here', va_userNameNote: 'A user name — it is shown, not hidden', va_wrongNote: 'Wrong name or kind? Refuse — the agent can ask again with the right one.', va_saved: 'Saved to the vault — the agent is told it is there, never the value', va_refused: 'Refused — the agent is told on its next turn', ask_settled: 'Already answered', ask_unknown: 'That request is gone' };
  const differs = Object.entries(app).filter(([k, en]) => !W[k] || W[k].en !== en || W[k].zh !== ZH[en] || W[k].ja !== JA[en]).map(([k]) => k);
  ok(!differs.length, 'the box\'s words — its label, its buttons, its own note, its outcomes — are the app\'s own, in three languages (never a weaker door)', differs);
  const va = Object.entries(W || {}).filter(([k]) => /^va_/.test(k) || lit('VAULT_NOTHING_MOVED').includes(k));
  ok(va.length >= 20 && va.every(([, v]) => v.en && v.zh && v.ja), `the vault's words (${va.length} rows) are whole in en, zh and ja`, va.filter(([, v]) => !(v.en && v.zh && v.ja)).map(([k]) => k));
}

console.log('④ THE CLOSED LIST (r6489 1): «not saved» only after a refusal its route gives before any effect');
const CENSUS = {   // code → [file, its line — the return BEFORE the store or the unlock moves anything]
  vault_locked: ['src/server/vault-paste-door.js', /if \(st === 'locked'\) return named\('vault_locked'\);/],
  vault_not_set_up: ['src/server/vault-paste-door.js', /if \(st !== 'unlocked'\) return named\(st === 'locked' \? 'vault_locked' : 'vault_not_set_up'\);/],
  invalid_value: ['src/server/vault-paste-door.js', /if \(e && e\.code === 'invalid-values'\) return named\('invalid_value'/],
  bad_answer: ['src/server/vault-paste-door.js', /if \(a !== 'store'\) return named\('bad_answer'\);/],
  ask_settled: ['src/server/vault-paste-door.js', /if \(!q\) return named\(settled\.has\(id\) \? 'ask_settled' : 'ask_unknown'\);/],
  ask_unknown: ['src/server/vault-paste-door.js', /if \(!q\) return named\(settled\.has\(id\) \? 'ask_settled' : 'ask_unknown'\);/],
  'todos-unread': ['src/server/vault-paste-door.js', /code: 'todos-unread', words: userTodos\.unreadRefusal\('answering a paste request'\)/],
  wrong_password: ['src/server/vault-engine.js', /if \(r\.code === 'wrong_password'\) wrongPassword\('unlock', ip\);/],
  paced: ['src/server/vault-engine.js', /if \(pacedUntil > t \|\| failedTries % PACE_AFTER \+ inFlight >= PACE_AFTER\) return \{ ok: false, code: 'paced'/],
  human_only: ['src/routes/vault.js', /if \(isAnyBearer\(req\)\) return \{ ok: false, code: 'human_only' \};/],
  cross_site: ['src/routes/vault.js', /return v\.ok \? \{ ok: true \} : \{ ok: false, code: 'cross_site' \};/],
  value_required: ['src/vault-paste.js', /if \(!v\) return refuse\('value_required'\);/],   // r6578 (7): valueOf, which the door asks before the vault's state
  value_too_long: ['src/vault-paste.js', /if \(v\.length > LIMITS\.value\) return refuse\('value_too_long'\);/],
};
{
  const list = lit('VAULT_NOTHING_MOVED') || [];
  const missing = list.filter((c) => !CENSUS[c]), dead = Object.keys(CENSUS).filter((c) => !list.includes(c));
  const lost = Object.entries(CENSUS).filter(([, [f, re]]) => !re.test(read(f))).map(([c]) => c);
  ok(!missing.length && !dead.length && !lost.length, `every code on the page's closed list (${list.length}) is a census row whose route line stands: a refusal before any effect`, { missing, dead, lost });
  ok(list.length && !list.includes('store_failed') && !list.includes('unfiled'), 'a failure after the store began (store_failed) is not on the list: its fate is THE HOLD');
  const DOOR = read('src/server/vault-paste-door.js'), vi = DOOR.indexOf('    const vv = P.valueOf(value);\n    if (!vv.ok) return vv;\n');
  ok(vi > 0 && vi < DOOR.indexOf('const st = ', vi) && vi < DOOR.indexOf('integrations.setIntegration', vi), 'r6578 (7): the door asks valueOf (value_required, value_too_long) BEFORE the vault\'s state and any write');
}

console.log('⑤ the roads and the stores (r6489 2): the paste\'s door and the unlock; nothing of the card stored');
{
  const tails = [...SCRIPT.matchAll(/V \+ '([^']*)'/g)].map((m) => m[1]).sort();
  ok(JSON.stringify(tails) === '["secret-requests/","unlock"]' && /const V = '\/api\/vault\/';/.test(SCRIPT), 'the vault block\'s roads: the paste\'s own door and the unlock — no reveal, no contents, no other door', tails);
  const CODE = BLOCK.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');   // the block's code, its comments aside
  ok(!!BLOCK && !/Storage|console\b|\.setItem\(|indexedDB|history\.(push|replace)State|location\.(href|hash) =|\btyped\b|mirror/.test(CODE), 'the vault block writes no storage, no log, no address, and never touches the For-you reply or its mirror');
  ok(/if \(typed\.trim\(\) && \(!cur \|\| cur\.page === 'ask'\)\) sessionStorage\.setItem\(KEEP, typed\)/.test(SCRIPT), 'the page\'s one storage writer (the reply\'s mirror) admits the plain ask only: a vault card never reaches it');
}

console.log('⑥ the real routes (r6489 6): the card\'s address from the instance\'s record; every agent credential refused');
{
  const routes = {}, app = { locals: {}, use() {}, get(p, ...h) { routes['GET ' + p] = h[h.length - 1]; }, post(p, ...h) { routes['POST ' + p] = h[h.length - 1]; }, put() {}, delete() {} };
  const TOK = ['vs', 'st_', 'x'.repeat(24)].join('');
  const sessions = new Map([['w1', { agentToken: TOK, name: 'Builder', _webuiId: 'w1', backend: 'claude', claudeSessionId: '11111111-2222-3333-4444-555555555555' }]]);
  const paste = { request: () => ({ ok: true, requestId: 'sr-0a1b2c3d4e5f', target: { entry: 'new', kind: 'password', label: 'deploy' }, todoId: 'ut-9' }), statusOf: () => 400, words: (c) => c };
  let threw = null;
  try { VR.registerVaultRoutes(app, { vault: { facts: () => ({}), state: () => 'unlocked' }, activeSessions: sessions, paste }); } catch (e) { threw = String(e && e.message); }
  const h = routes['POST /api/agent/vault/secret-request'];
  const call = async (base) => { app.locals.cardBase = () => base; let out = null; const res = { set() {}, status() { return res; }, headersSent: false, json(b) { out = b; return res; } };
    await h({ headers: { authorization: 'Bearer ' + TOK, host: 'evil.example', 'x-forwarded-host': 'evil.example' }, body: { words: 'the deploy token', purpose: 'ship it' }, query: {}, app }, res); return out; };
  const a1 = h ? await call('https://hub.example') : null, a2 = h ? await call('') : null;
  ok(!threw && a1 && a1.card && a1.card.url === 'https://hub.example/card.html#foryou/ut-9' && !a1.card.relative && a2 && a2.card && a2.card.url === '/card.html#foryou/ut-9' && a2.card.relative === true && !JSON.stringify([a1, a2]).includes('evil.example'),
    'THE DOOR on the real route: the paste request\'s answer carries the card\'s address from the instance\'s record (app.locals.cardBase) — never the request\'s Host; no record ⇒ the relative path, said', { threw, a1: a1 && a1.card, a2: a2 && a2.card });
  const creds = [['Bearer ' + TOK, 'a conversation\'s'], ['Bearer ' + ['jb', 't_', 'y'.repeat(24)].join(''), 'a job\'s'], ['Bearer ' + ['vs', 'ak_', 'z'.repeat(24)].join(''), 'an automation key\'s']];
  const press = creds.map(([auth]) => VR.personVerdict({ headers: { authorization: auth, 'sec-fetch-site': 'same-origin', host: 'hub.example' }, body: {} }).code);
  const UR = require(path.join(REPO, 'src/routes/user-todos-reply.js'));
  const rr = {}; UR.registerItemReadRoute({ get(p, f) { rr[p] = f; } }, { userTodos: { isHeldUnread: () => false, get: () => ({ id: 'ut-9', status: 'open', action: { type: 'secret-request', requestId: 'sr-1', kind: 'password' } }) } });
  const reads = creds.map(([auth]) => { let st = 200; const res = { status(s) { st = s; return res; }, json() { return res; } }; rr['/api/user-todos/:id']({ headers: { authorization: auth }, params: { id: 'ut-9' } }, res); return st; });
  let body = null; const res2 = { status() { return res2; }, json(b) { body = b; return res2; } };
  rr['/api/user-todos/:id']({ headers: {}, params: { id: 'ut-9' }, app: { locals: { vaultState: app.locals.vaultState } } }, res2);
  ok(!threw && typeof app.locals.vaultState === 'function' && app.locals.vaultState() === 'unlocked' && body && body.vault && body.vault.locked === false,
    'r6531 D on the real routes: the vault routes put the vault\'s state on app.locals; the owner\'s read of the open paste card carries it (locked: false here)', body && body.vault);
  ok(press.every((c) => c === 'human_only') && reads.every((s) => s === 403), 'every agent credential (a conversation\'s, a job\'s, an automation key\'s) is refused at the press (human_only) and at the card\'s read (403) — the widened refusal stands at all four For-you doors (the read, the reply, the resolve, the notices read: one isAgentBearer)', { press, reads });
}

console.log('⑦ the page in a stand-in browser');
class N {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.className = ''; this._t = ''; this.on = {}; this.value = ''; this.placeholder = ''; this.type = ''; this.href = ''; this.dataset = {}; this.parent = null; this.attrs = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  append(...n) { for (const c of n) c.parent = this; this.children.push(...n); }
  replaceChildren(...n) { for (const c of this.children) c.parent = null; for (const c of n) c.parent = this; this.children = [...n]; this._t = ''; }
  get isConnected() { let n = this; while (n.parent) n = n.parent; return n.tagName === 'MAIN'; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  get classList() { const me = this; const set = () => new Set(me.className.split(/\s+/).filter(Boolean)); return { add(c) { const s = set(); s.add(c); me.className = [...s].join(' '); }, remove(c) { const s = set(); s.delete(c); me.className = [...s].join(' '); }, contains(c) { return set().has(c); } }; }
  all() { return [this, ...this.children.flatMap((c) => c.all())]; }
  querySelector(sel) { const c = sel.replace(/^\./, ''); return this.all().slice(1).find((n) => n.classList.contains(c)) || null; }
}
const flush = async () => { for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r)); };
async function page({ answers, script = SCRIPT, lang = 'en-US' }) {
  const doc = { documentElement: { lang: '', style: { setProperty() {} } }, title: '', cookie: '' }, root = new N('main');
  doc.getElementById = (x) => (x === 'c' ? root : null);
  doc.createElement = (t) => new N(t);
  const clock = { t: 1000000 }, timers = [], calls = [], winOn = {}, store = [];
  const win = { addEventListener: (t, f) => { (winOn[t] = winOn[t] || []).push(f); } }; win.self = win; win.top = win;
  const fetchStub = async (p, o) => { calls.push({ path: p, method: (o && o.method) || 'GET', body: o && o.body ? JSON.parse(o.body) : null }); const a = answers(p, o || {}, calls); if (a === 'reject') throw new TypeError('Failed to fetch'); return { ok: a.status >= 200 && a.status < 300, status: a.status, json: async () => a.body }; };
  const ss = { getItem: () => null, setItem: (k, v) => store.push(['set', k, String(v)]), removeItem: (k) => store.push(['remove', k]) };
  new Function('document', 'window', 'location', 'fetch', 'localStorage', 'navigator', 'setTimeout', 'Date', 'sessionStorage', script)(doc, win, { hash: '#foryou/ut-v' }, fetchStub, { getItem: () => null }, { language: lang }, (f, ms) => timers.push({ f, at: clock.t + ms }), { now: () => clock.t }, ss);
  await flush();
  const P = {
    root, calls, winOn, store,
    text: () => root.textContent,
    button: (label) => root.all().find((n) => n.tagName === 'BUTTON' && n.textContent === label),
    buttons: () => root.all().filter((n) => n.tagName === 'BUTTON').map((b) => b.textContent),
    mains: () => root.all().filter((n) => (n.tagName === 'BUTTON' || n.tagName === 'A') && n.classList.contains('main')).map((b) => b.textContent),
    secret: () => root.all().find((n) => n.tagName === 'INPUT' && n.className === 'secret'),
    pw: () => root.all().find((n) => n.tagName === 'INPUT' && n.className === 'secret pw'),
    form: () => root.all().find((n) => n.tagName === 'FORM'),
    answerNode: () => root.all().find((n) => n.classList.contains('answer')),
    answer: () => { const a = root.all().find((n) => n.classList.contains('answer')); return a ? a.textContent : null; },
    act: () => root.children.find((n) => n.classList.contains('act')),
    kids: () => root.children.map((n) => n.className || n.tagName),
    first: () => { const i = root.children.findIndex((n) => n.tagName === 'H1'); const n = root.children[i + 1]; return n ? [n.className, n.textContent] : null; },
    wait: async (ms = 800) => { clock.t += ms; const due = timers.filter((t) => t.at <= clock.t); for (const t of due) timers.splice(timers.indexOf(t), 1); for (const t of due) t.f(); await flush(); },
    click: async (b, trusted = true) => { for (const f of (b && b.on.click) || []) f({ isTrusted: trusted }); await flush(); },
    key: async (n, ev) => { for (const f of (n && n.on.keydown) || []) f({ isTrusted: true, isComposing: false, keyCode: 13, preventDefault() {}, ...ev }); await flush(); },
    posts: () => calls.filter((c) => c.method === 'POST'),
  };
  return P;
}
const SECRET = ['val', 'ue-', String(Date.now() % 997)].join(''), PW = ['sec', 'ond-', String(process.pid)].join('');   // made up, built at runtime
const PASTE_LINE = VP.SAID_KEYS[0];
const pasteItem = (o = {}) => ({ id: 'ut-v', status: 'open', via: 'vault', origin: 'vault', kind: 'action', sessionName: 'Builder', createdAt: 5,
  text: 'Builder asks you for a secret: the deploy token', detail: 'What: the deploy token\nWhat for, in the agent\'s words: ship it\n' + PASTE_LINE,
  i18n: { text: { key: '{who} asks you for a secret: {words}', params: { who: 'Builder', words: 'the deploy token' } },
    detail: [{ key: 'What: {words}', params: { words: 'the deploy token' } }, { key: 'What for, in the agent\'s words: {purpose}', params: { purpose: 'ship it' } }, { key: 'If you paste it, the conversation that asked may use it, but every command still shows you its card (it named no hosts); a vault lock ends it. To let it be used without a card, turn on «Usable by agent runs» on its row in the Vault window.' }, { key: PASTE_LINE }] },
  action: { type: 'secret-request', requestId: 'sr-0a1b2c3d4e5f', kind: 'password', conv: 'c', grant: { hosts: [] } }, ...o });
const readOf = (item) => ({ status: 200, body: { item, ...AS.askPageView(item) } });
const lockedRead = (item) => ({ status: 200, body: { item, ...AS.askPageView(item, { vaultState: () => 'locked' }) } });
const W_ = (k) => W[k].en;
const ANSWER = '/api/vault/secret-requests/sr-0a1b2c3d4e5f/answer';
{
  let item = pasteItem(), sent = null;
  const P = await page({ answers: (p, o) => { if (o.method !== 'POST') return readOf(item); sent = JSON.parse(o.body); item = { ...item, status: 'done', resolvedBy: 'stored' }; return { status: 200, body: { ok: true, outcome: 'stored' } }; } });
  const t = P.text(), box = P.secret();
  ok(/Builder asks/.test(t) && /asks you for a secret: the deploy token/.test(t) && /What: the deploy token/.test(t) && /may use it, but every command still shows you its card/.test(t) && t.includes(PASTE_LINE) && t.includes(W_('va_storeLabel')) && t.includes(W_('va_wrongNote')),
    'the paste card: the head every draw of an item wears (r6531 G), its title, EVERY detail line (the grant sentence, the paste line above its box), the box\'s label and the app\'s own note', t.slice(0, 300));
  const want = Object.fromEntries([...PI.NOT_SIGN_IN_ATTRS, ['enterkeyhint', 'done']]), got = box ? Object.fromEntries(Object.keys(want).map((k) => [k, box.getAttribute(k)])) : null;
  ok(!!box && box.type === 'password' && box.spellcheck === false && JSON.stringify(got) === JSON.stringify(want) && JSON.stringify(P.buttons()) === JSON.stringify([W_('va_store'), W_('va_refuse')]) && JSON.stringify(P.mains()) === JSON.stringify([W_('va_store')]),
    'the box: masked; every mark of the app\'s list compared ATTRIBUTE BY ATTRIBUTE, and the app\'s enter hint (r6520 4, 5); Save to vault the one accent, Refuse', { got, buttons: P.buttons() });
  await P.click(P.button(W_('va_store')));
  ok(!P.posts().length, 'ARMING (item 5): a press inside the shell\'s arming time sends nothing');
  await P.wait(); await P.click(P.button(W_('va_store')));
  const k = P.act() ? P.act().children.map((n) => n.className || n.tagName) : [];
  ok(!P.posts().length && P.answer() === W_('va_empty') && P.answerNode().classList.contains('err') && k[0] === 'answer err' && k.length === 3, 'Save with an empty box sends nothing; it says so DIRECTLY ABOVE the buttons, in the action row (r6578 2), a refusal in the error colour (r6531 E)', k);
  P.secret().value = SECRET;
  await P.click(P.button(W_('va_store')));
  ok(P.posts()[0].path === ANSWER && sent && sent.answer === 'store' && sent.value === SECRET && Object.keys(sent).sort().join() === 'answer,value', 'the press POSTs {answer: store, value} to the request\'s own door — the value in the body only', P.posts()[0]);
  ok(P.calls.every((c) => !String(c.path).includes(SECRET)) && P.store.every(([, , v]) => v !== SECRET) && !P.secret() && JSON.stringify(P.first()) === JSON.stringify(['note end', W_('va_saved')]) && !P.text().includes(PASTE_LINE) && P.root.all().some((n) => n.tagName === 'A' && n.href === '/'),
    'the value is in no address and no store; «ok», then the read: the END first under its head — the app\'s own «Saved…» — no box, «paste it below» gone (r6531 B), the door', P.text().slice(0, 300));
}
{
  let item = pasteItem(), unlocked = false;
  const P = await page({ answers: (p, o) => {
    if (o.method !== 'POST') return readOf(item);
    if (p === '/api/vault/unlock') { unlocked = true; return { status: 200, body: { ok: true } }; }
    if (!unlocked) return { status: 409, body: { ok: false, code: 'vault_locked', error: 'the vault is locked' } };
    item = { ...item, status: 'done', resolvedBy: 'stored' }; return { status: 200, body: { ok: true, outcome: 'stored' } };
  } });
  await P.wait(); const box0 = P.secret(); box0.value = SECRET;
  await P.click(P.button(W_('va_store')));
  const f = P.form(), who = f && f.children[0], pw = P.pw(), k = P.act() ? P.act().children.map((n) => n.className || n.tagName) : [];
  ok(P.answer() === W_('va_notSaved') + ' ' + W_('vault_locked') && P.answerNode().classList.contains('err') && k[0] === 'answer err' && !!f && who.name === 'username' && who.autocomplete === 'username' && who.value === VSF.VAULT_ACCOUNT && who.hidden === true && who.readOnly === true && who.tabIndex === -1 && who.className === 'vault-secret-account' && who.getAttribute('aria-hidden') === 'true' && pw && pw.autocomplete === 'current-password' && pw.type === 'password',
    'a vault that locked after the card opened (a code on the closed list): «Not saved: The vault is locked.» above the buttons (r6531 E) and the vault\'s own form — the hidden account field (the app\'s class, aria-hidden an attribute), current-password', k);
  ok(JSON.stringify(P.buttons()) === JSON.stringify([W_('va_unlockSave'), W_('va_refuse')]) && JSON.stringify(P.mains()) === JSON.stringify([W_('va_unlockSave')]) && P.secret() === box0 && box0.value === SECRET,
    'ONE accent action, «Unlock and save to vault» (r6531 D), Refuse beside it; the typed value lives in its FIELD — the same element across the redraw (r6489 2)', P.buttons());
  await P.wait(); P.pw().value = PW;
  await P.click(P.button(W_('va_unlockSave')));
  const posts = P.posts(), up = posts.find((c) => c.path === '/api/vault/unlock');
  ok(JSON.stringify(posts.map((c) => c.path)) === JSON.stringify([ANSWER, '/api/vault/unlock', ANSWER]) && up.body.password === PW && Object.keys(up.body).join() === 'password' && posts[2].body.value === SECRET && P.text().includes(W_('va_saved')) && !/again/i.test(P.text()),
    'ONE press: the unlock (the second password alone), then the save of the value still in its field — saved; «press Save again» said nowhere (r6531 D)', posts.map((c) => c.path));
}
for (const [what, answer, word] of [['a server error with a code off the list', { status: 500, body: { ok: false, code: 'store_failed', error: 'the vault could not write it' } }, 'va_holdServer'], ['a cut request', 'reject', 'va_holdNet'], ['an answer with no code', { status: 400, body: {} }, 'va_holdServer']]) {
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : answer) });
  await P.wait(); P.secret().value = SECRET;
  await P.click(P.button(W_('va_store')));
  const lead = W[word].en.split(' (')[0].split(' — ')[0];
  ok(P.text().includes(lead) && JSON.stringify(P.buttons()) === JSON.stringify([W.readAgain.en]) && !P.text().includes(W_('va_notSaved')), `THE HOLD after ${what}: «it may or may not have been saved — read it again», no live answer, never «not saved» (r6489 1)`, P.buttons());
}
{
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : { status: 409, body: { ok: false, code: 'ask_settled' } }) });
  await P.wait(); await P.click(P.button(W_('va_refuse')));
  ok(P.text().includes(W_('ask_settled')), 'a press on a card answered elsewhere (a second press after an «ok») is refused by its name: Already answered');
}
{
  let posts = 0;
  const P = await page({ answers: (p, o) => { if (o.method !== 'POST') return readOf(pasteItem()); posts++; return { status: 401, body: { error: 'sign in' } }; } });
  await P.wait(); const box = P.secret(); box.value = SECRET;
  await P.click(P.button(W_('va_store')));
  ok(posts === 1 && P.text().includes(W_('va_signedOut')) && !/still here/.test(P.text()) && !P.buttons().length && !P.secret() && box.value === '' && JSON.stringify(P.mains()) === JSON.stringify([W.signIn.en]) && P.root.all().some((n) => n.tagName === 'A' && n.href === '/login#foryou/ut-v'),
    'r6531 C: signed out at the press — the TRUE sentence (sign in, then paste the value again: nothing of it was kept), ONE accent action (the sign-in back to this card), no Save, no Refuse; the box emptied', P.text().slice(-200));
  for (const f of P.winOn.pagehide || []) f({});
  ok(P.store.every(([, k, v]) => v !== SECRET && !String(k).includes('vault')), 'the tab\'s storage never received the value nor a key of the vault card (item 23)', P.store);
}
{
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : { status: 400, body: { ok: false, code: 'invalid_value', why: 'must start with sk-' } }) });
  await P.wait(); P.secret().value = SECRET; await P.click(P.button(W_('va_store')));
  ok(P.answer() === 'Not saved — must start with sk-' && P.answerNode().classList.contains('err') && P.secret().value === SECRET, 'r6520 (2): a value the validator refuses says the validator\'s OWN reason in the app\'s words — «Not saved — <its reason>»', P.answer());
}

console.log('⑧ 主开发 r6520 / r6531: a closed card says its end first; a locked vault, one press');
{
  // THE MUST (r6520) — LEG: the hold, then «Read it again» of an item the hub closed as stored: the page says Saved. The red: the
  // view 1bb615c3e gave that item (a door, no end, no lines) drawn by 1bb615c3e's door draw (its three lines planted back) — this tip's draw
  const scene = async (view, script = SCRIPT) => {
    let item = pasteItem();
    const P = await page({ script, answers: (p, o) => { if (o.method !== 'POST') return { status: 200, body: { item, ...view(item) } }; item = { ...item, status: 'done', resolvedBy: 'stored' }; return 'reject'; } });
    await P.wait(); const box = P.secret(); box.value = SECRET;
    await P.click(P.button(W_('va_store')));
    const held = JSON.stringify(P.buttons()) === JSON.stringify([W.readAgain.en]);
    await P.click(P.button(W.readAgain.en));
    return { P, box, held, t: P.text() };
  };
  const says = (s) => s.held && JSON.stringify(s.P.first()) === JSON.stringify(['note end', W_('va_saved')]) && !s.t.includes(PASTE_LINE) && !s.t.includes(W_('doorWhy')) && !s.P.secret() && s.box.value === '' && !s.P.buttons().length && s.P.root.all().some((n) => n.tagName === 'A' && n.href === '/');
  const s = await scene(AS.askPageView);
  ok(says(s), 'THE MUST (r6520): the hold, then «Read it again» of an item the hub closed as stored — its FIRST line under its head says Saved, its own lines without «paste it below», no answer, the door; the box forgotten (r6520 6)', s.t.slice(0, 400));
  // the draw as 1bb615c3e (and U1b's f21f7ea5c, the form's base) drew a door: no end on a closed door, the raw English detail, «answered in VibeSpace» on every door
  const tipDraw = anchored(anchored(anchored(SCRIPT,
    "closed && ask ? note : closed && !notice ? endWord(it) : null", 'closed && ask ? note : null', '1bb615c3e: a closed door says no end'),
    "if (cur && cur.page === 'ask') { if (it.detail) parts.push(el('p', 'detail', it.detail)); } else for (const l of linesOf(it, swap)) parts.push(el('p', 'detail', l)); }", "if (it.detail) parts.push(el('p', 'detail', it.detail)); }", '1bb615c3e: the raw English detail'),
    "if (!notice && !closed) parts.push(el('p', 'note', w('doorWhy')));", "if (!notice) parts.push(el('p', 'note', w('doorWhy')));", '1bb615c3e: «answered in VibeSpace» on every door');
  const old = await scene((item) => { const v = AS.askPageView(item); return item.status === 'open' ? v : { shown: v.shown, chips: [], page: 'door' }; }, tipDraw);
  ok(!says(old) && !old.t.includes(W_('va_saved')) && old.t.includes(PASTE_LINE) && old.t.includes(W_('doorWhy')), 'RED: 1bb615c3e\'s view of that item (a door, no end) — «paste it below», «answered in VibeSpace», never Saved', old.t.slice(-260));
}
{
  // one scene an end: a card opened from its link after it closed — each end of its row, in the page's language
  const ends = [['stored', W_('va_saved')], ['denied', W_('va_refused')], ['vault_locked', 'the vault locked before it was answered'], ['ask-over', 'this request is over — the agent can ask again'], ['expired', W_('expired')]];
  ok(JSON.stringify(ends.map(([e]) => e).sort()) === JSON.stringify(FA.ROW_OF['secret-request'].ends.slice().sort()), 'the scenes below are the paste row\'s ends, every one (a new end without its scene is red here)', FA.ROW_OF['secret-request'].ends);
  for (const [end, word] of ends) {
    const P = await page({ answers: () => readOf(pasteItem({ status: 'done', resolvedBy: end, ...(end === 'stored' ? { resolvedFact: { grantedFor: '8h' } } : {}) })) });
    const saved = VP.SAVED_OF[VP.GRANT_KEYS[2]], t = P.text();
    ok(JSON.stringify(P.first()) === JSON.stringify(['note end', word]) && !t.includes(PASTE_LINE) && !t.includes(W_('doorWhy')) && !P.secret() && !P.buttons().length && !/If you paste it/.test(t) && t.includes(saved) === (end === 'stored'),
      `opened from its link, closed «${end}»: its FIRST line under its head is «${word}», then its own lines (the grant sentence ${end === 'stored' ? 'as it now stands' : 'not drawn: nothing was opened'} — r6578 3), the door`, P.first());
  }
  const Z = await page({ lang: 'zh-CN', answers: () => readOf(pasteItem({ status: 'done', resolvedBy: 'vault_locked' })) });
  const zt = Z.text();
  ok(JSON.stringify(Z.first()) === JSON.stringify(['note end', ZH['the vault locked before it was answered']]) && zt.includes('Builder 问') && zt.includes(ZH['What: {words}'].replace('{words}', 'the deploy token')) && zt.includes(ZH['What for, in the agent\'s words: {purpose}'].replace('{purpose}', 'ship it')) && !/What: |What for|asks you/.test(zt),
    'in Chinese: the end, the head and EVERY line of the item in the page\'s language — the purpose line among them (r6520 1, r6531 A)', zt.slice(0, 300));
  const U = await page({ answers: () => readOf(pasteItem({ status: 'done', resolvedBy: 'ask-expired', i18n: null, detail: 'Builder wants to run a command', action: { type: 'vault-run-ask', askId: 'va-1' } })) });
  ok(JSON.stringify(U.first()) === JSON.stringify(['note end', W_('expired')]) && !U.text().includes(W_('doorWhy')), 'r6531 A (find 8): a closed use approval the hub ended — «It expired unanswered.» first, never «answered in VibeSpace»', U.first());
  const c = VP.cardOf({ who: 'Builder', words: 'the deploy certificate file', purpose: 'ship it', target: { kind: 'entry', entryKind: 'file', label: 'cert', hosts: [] }, grant: { hosts: [] } });
  const Fz = await page({ lang: 'zh-CN', answers: () => readOf(pasteItem({ text: c.text, detail: c.detail, i18n: c.i18n, action: { type: 'secret-request', requestId: 'sr-0a1b2c3d4e05', kind: 'file' } })) });
  const ft = Fz.text();
  ok(ft.includes(ZH['{who} asks you for a file: {words}'].replace('{who}', 'Builder').replace('{words}', 'the deploy certificate file')) && !/Choose the file below|asks you for a file|What: /.test(ft) && ft.includes(ZH['This kind of item is answered in VibeSpace.'] || '这类事项要在 VibeSpace 里处理。'),
    'r6531 B: an OPEN door kind (the file) — its head and lines translated, the line that says how to answer on the card («Choose the file below») not drawn, then the door', ft.slice(0, 300));
}
{
  // r6531 D, F, G: a vault LOCKED when the card opens — the field from the start, ONE press; the unlock's words by name, the pace's time, Enter
  let item = pasteItem(), unlocked = false, wrong = 0;
  const P = await page({ answers: (p, o) => {
    if (o.method !== 'POST') return unlocked ? readOf(item) : lockedRead(item);
    if (p === '/api/vault/unlock') { const pw = JSON.parse(o.body).password; if (pw !== PW) { wrong++; return { status: 403, body: wrong === 1 ? { ok: false, code: 'wrong_password', failedTries: 4 } : wrong === 2 ? { ok: false, code: 'wrong_password', failedTries: 5, retryInMs: 59000 } : { ok: false, code: 'paced', failedTries: 5, retryInMs: 41200 } }; } unlocked = true; return { status: 200, body: { ok: true } }; }
    item = { ...item, status: 'done', resolvedBy: 'stored' }; return { status: 200, body: { ok: true, outcome: 'stored' } };
  } });
  ok(!!P.pw() && JSON.stringify(P.buttons()) === JSON.stringify([W_('va_unlockSave'), W_('va_refuse')]) && JSON.stringify(P.mains()) === JSON.stringify([W_('va_unlockSave')]) && P.text().includes(W_('vault_locked')) && P.text().split(W_('va_unlockSave')).length - 1 === 2 && !/press Save to vault again/.test(P.text()),
    'r6531 D: the vault LOCKED when the card opens (its read says so) — the second word\'s field from the start; ONE accent action «Unlock and save to vault», Refuse beside it; how to use it said ONCE (the instruction; the note under the box says the state — r6634 5)', P.buttons());
  await P.wait(); P.pw().value = PW; await P.click(P.button(W_('va_unlockSave')));
  ok(!P.posts().length && P.answer() === W_('va_empty'), 'an empty box: «Paste the value first.» — nothing sent, the second word neither', P.answer());
  P.secret().value = SECRET; P.pw().value = 'nope-' + PW; await P.click(P.button(W_('va_unlockSave')));
  ok(JSON.stringify(P.posts().map((c) => c.path)) === '["/api/vault/unlock"]' && P.answer() === 'That is not the second password' && P.answerNode().classList.contains('err') && P.pw().value === '' && P.secret().value === SECRET && !!P.button(W_('va_unlockSave')),
    'a wrong second word stops it BY NAME (the app\'s dialog\'s words) — nothing of the value sent; the word\'s field emptied, the value kept, the one action still there', P.answer());
  await P.wait(); P.pw().value = 'nope2-' + PW; await P.click(P.button(W_('va_unlockSave')));
  ok(P.answer() === 'That is not the second password · Too many wrong passwords — try again in 59 s', 'r6531 F: the wrong word that BEGINS the pace says so, with the time the hub gives', P.answer());
  await P.wait(); P.pw().value = 'nope3-' + PW; await P.click(P.button(W_('va_unlockSave')));
  ok(P.answer() === 'Too many wrong passwords — try again in 42 s' && P.posts().every((c) => c.path === '/api/vault/unlock'), 'r6531 F: a press during the pace says the seconds left (the hub\'s answer) — the value never sent', P.answer());
  await P.wait(); P.pw().value = PW; await P.key(P.pw(), { isComposing: true, keyCode: 229, key: 'Enter' });
  ok(P.posts().length === 3, 'an input method\'s Enter (composing) does nothing');
  await P.key(P.pw(), { key: 'Enter' });
  ok(JSON.stringify(P.posts().slice(3).map((c) => c.path)) === JSON.stringify(['/api/vault/unlock', ANSWER]) && P.posts()[4].body.value === SECRET && JSON.stringify(P.first()) === JSON.stringify(['note end', W_('va_saved')]),
    'r6520 (4) / r6531 G: Enter in the second word\'s field does the card\'s one action — unlocked, then saved, in one press', P.posts().map((c) => c.path));
}
for (const [what, ans] of [['a cut unlock', 'reject'], ['a server error at the unlock (a damaged record)', { status: 500, body: { ok: false, code: 'corrupt' } }]]) {
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : p === '/api/vault/unlock' ? ans : { status: 200, body: { ok: true } }) });
  await P.wait(); P.secret().value = SECRET; P.pw().value = PW; await P.click(P.button(W_('va_unlockSave')));
  ok(/may or may not have been unlocked/.test(P.answer() || '') && !/saved/.test(P.answer() || '') && JSON.stringify(P.buttons()) === JSON.stringify([W.readAgain.en]) && JSON.stringify(P.posts().map((c) => c.path)) === '["/api/vault/unlock"]' && !P.pw() && !P.form(),
    `r6520 (3): ${what} — THE UNLOCK's own hold: it speaks of the unlock, never «it may or may not have been saved»; nothing of the value sent; no second word's form and no Enter inside the hold (r6578 5)`, P.answer());
}
{
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : p === '/api/vault/unlock' ? { status: 200, body: { ok: true } } : 'reject') });
  await P.wait(); P.secret().value = SECRET; P.pw().value = PW; await P.click(P.button(W_('va_unlockSave')));
  ok(P.text().includes(W_('va_holdNet').split(' — ')[0]) && /may or may not have been saved/.test(P.answer() || '') && JSON.stringify(P.posts().map((c) => c.path)) === JSON.stringify(['/api/vault/unlock', ANSWER]), 'r6531 D: an unlock that worked, then a save whose fate is unknown — the PASTE\'s own hold', P.answer());
  const R = await page({ answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : { status: 200, body: { ok: true, outcome: 'refused' } }) });
  await R.wait(); await R.click(R.button(W_('va_refuse')));
  ok(JSON.stringify(R.posts().map((c) => c.path)) === JSON.stringify([ANSWER]) && R.posts()[0].body.answer === 'deny', 'Refuse is its own press and works LOCKED: the paste door refuses before it looks at the vault (src/server/vault-paste-door.js answer)', R.posts());
}

console.log('⑨ 主开发 r6578: the locked card\'s own words, the action row in view, the hold, the pace, every end, the value refusals');
{
  // (1) the open locked card's instruction names the button the card has — the red: the swap cut
  const one = async (script) => { const P = await page({ script, answers: () => lockedRead(pasteItem()) }); return P.text(); };
  const t = await one(SCRIPT), red = await one(anchored(SCRIPT, "hold ? [VPASTE, ''] : vask ? [VPASTE, w('va_pasteLocked')] : null)", "hold ? [VPASTE, ''] : null)", 'the locked swap cut'));
  ok(t.includes(W_('va_pasteLocked')) && !t.includes(PASTE_LINE) && W_('va_pasteLocked').includes(W_('va_unlockSave')), 'r6578 (1): the OPEN LOCKED card\'s instruction names the button it has — «… press Unlock and save to vault …», the paste line\'s own fact kept (the agent never told the value)', t.slice(0, 200));
  ok(red.includes(PASTE_LINE) && !red.includes(W_('va_pasteLocked')), 'RED: without the swap the locked card says «press Save to vault» under a button that says «Unlock and save to vault»');
  const U = await page({ answers: () => readOf(pasteItem()) });
  ok(U.text().includes(PASTE_LINE) && !U.text().includes(W_('va_pasteLocked')), 'an unlocked card keeps the product\'s own paste line');
}
{
  // (2) THE ANSWER LINE AND THE ACTION ROW, in view: one sticky row on every kind of card (the page-wide rule; the real height is the heavy leg's)
  const css = (HTML.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  const P = await page({ answers: () => lockedRead(pasteItem()) }), a = P.act();
  ok(/\.act\{position:sticky;bottom:0;[^}]*background:var\(--card\)/.test(css) && /main>\.door\{position:sticky;/.test(css) && !!a && a.children[0].classList.contains('answer') && a.children.slice(1).every((n) => n.tagName === 'BUTTON') && (SCRIPT.match(/el\('div', 'row act'\)/g) || []).length === 9 /* B-3dc8 P2 U2b: + the frontend card's one (its buttons, or its hold) */ && /row\.append\(el\('p', 'note', note\)\)/.test(SCRIPT),
    'r6578 (2): the answer line and the action row are ONE sticky row (the card\'s own ground behind it) — the vault card\'s, the plain ask\'s open and closed rows, and (r6635 S8, the meeting) the outbox card\'s three (its actions, its hold, its sign-in) and U2\'s request card\'s two (its actions; its hold or its sign-in) (its answer under its buttons, inside the row: unchanged where it fits); a lone door sticky the same', a && a.children.map((n) => n.className || n.tagName));
}
{
  // (4) signed out at THE ONE PRESS on a locked card — the red: the 401 line cut (the unlock's hold, as at e6681db3a)
  const one = async (script) => { const P = await page({ script, answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : { status: 401, body: { error: 'unauthorized' } }) });
    await P.wait(); const box = P.secret(); box.value = SECRET; P.pw().value = PW; await P.click(P.button(W_('va_unlockSave'))); return { P, box }; };
  const { P, box } = await one(SCRIPT);
  ok(P.text().includes(W_('va_signedOut')) && !/may or may not/.test(P.text()) && !P.buttons().length && !P.pw() && !P.secret() && box.value === '' && JSON.stringify(P.mains()) === JSON.stringify([W.signIn.en]) && P.posts().length === 1,
    'r6578 (4): signed out at the ONE press on a locked card — the true sentence at once (sign in, then paste again), the value forgotten, ONE action; never the unlock\'s hold', P.text().slice(-160));
  const R = await one(anchored(SCRIPT, "    if (r.status === 401) return vout();   // r6578 (4)", '    //', 'the 401 line cut'));
  ok(/may or may not have been unlocked/.test(R.P.text()) && R.box.value === SECRET, 'RED: without it the unlock\'s hold («the vault may or may not have been unlocked»), the value still in its box');
}
{
  // (6) the pace's seconds count down and the line clears itself — the red: the countdown cut (a number that is no longer true)
  const one = async (script) => { const P = await page({ script, answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : { status: 429, body: { ok: false, code: 'paced', retryInMs: 2500 } }) });
    await P.wait(); P.secret().value = SECRET; P.pw().value = 'nope-' + PW; await P.click(P.button(W_('va_unlockSave'))); const seen = [P.answer()];
    for (let i = 0; i < 3; i++) { await P.wait(1000); seen.push(P.answer()); } return seen; };
  const seen = await one(SCRIPT), red = await one(anchored(SCRIPT, ' if (vpaceAt) vcount(); return; }', ' return; }', 'the countdown cut'));
  ok(JSON.stringify(seen) === JSON.stringify(['Too many wrong passwords — try again in 3 s', 'Too many wrong passwords — try again in 2 s', 'Too many wrong passwords — try again in 1 s', '']), 'r6578 (6): the pace\'s seconds count down (the hub\'s retryInMs) and the line clears itself at the end — never a number that is no longer true', seen);
  ok(red.every((x) => x === 'Too many wrong passwords — try again in 3 s'), 'RED: without the countdown the line says «3 s» long after', red);
}
{
  // (7) a value of only spaces and a value too long: refused before any write — never the hold
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : { status: 400, body: { ok: false, code: 'value_too_long', words: 'x' } }) });
  await P.wait(); P.secret().value = '   '; await P.click(P.button(W_('va_store')));
  ok(!P.posts().length && P.answer() === W_('va_empty'), 'r6578 (7): a value of only spaces says what an empty box says — nothing sent', P.answer());
  P.secret().value = SECRET; await P.click(P.button(W_('va_store')));
  ok(P.answer() === W_('va_notSaved') + ' That is too long to be a secret (at most 8192 characters)' && !/may or may not/.test(P.text()) && P.answerNode().classList.contains('err'), 'r6578 (7): a value the door refuses as too long — «Not saved:» with the app\'s words (on the closed list, its census row); never the hold', P.answer());
  const R = await page({ script: anchored(SCRIPT, ", 'value_required', 'value_too_long'];", '];', 'the two codes off the list'), answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : { status: 400, body: { ok: false, code: 'value_too_long' } }) });
  await R.wait(); R.secret().value = SECRET; await R.click(R.button(W_('va_store')));
  ok(/may or may not have been saved/.test(R.text()), 'RED: off the list, the same refusal draws the paste\'s hold');
}
{
  // (8) a word for every end a paste request can meet (its row's, and the store's own: withdrawn by the agent, the conversation gone, a restart, handed back)
  const more = [['agent', W_('endAgent')], ['conversation-gone', 'the conversation ended before you answered'], ['went-on', 'its window went on with another conversation before you answered'], ['hub-restart', 'VibeSpace restarted before it was answered'], ['handed-back', 'handed back']];
  for (const [end, word] of more) {
    const P = await page({ answers: () => readOf(pasteItem({ status: 'done', resolvedBy: end })) });
    ok(JSON.stringify(P.first()) === JSON.stringify(['note end', word]), `r6578 (8): closed «${end}» — its own word first («${word}»), never «Marked done»`, P.first());
  }
  const Z = await page({ lang: 'zh-CN', answers: () => readOf(pasteItem({ status: 'done', resolvedBy: 'conversation-gone' })) });
  ok(JSON.stringify(Z.first()) === JSON.stringify(['note end', ZH['the conversation ended before you answered']]), 'in the page\'s language', Z.first());
}
{
  // (9) a use approval's head in the page's language (the app's own zh / ja)
  const P = await page({ lang: 'zh-CN', answers: () => readOf(pasteItem({ i18n: { text: { key: '{who} asks to use a stored secret', params: { who: 'Builder' } } }, detail: 'deploy token', action: { type: 'vault-grant-ask', askId: 'vq-1' } })) });
  ok(P.text().includes(ZH['{who} asks to use a stored secret'].replace('{who}', 'Builder')) && !/asks to use a stored secret/.test(P.text()), 'r6578 (9): a use approval\'s head in the page\'s language (the app\'s own zh)', P.text().slice(0, 120));
}

console.log('⑩ 主开发 r6634: one sticky element, the hold in view, a field never under the row, the second word emptied, the countdown that ends, the reds owed');
const CSS = (HTML.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
// THE STICKY MODEL of the page's own rules: an `act` row, and a lone door at the card's top level — not one after a sticky row (`.act~.door`)
const stickies = (P, css = CSS) => { const kids = P.root.children, reset = /\.act~\.door\{position:static/.test(css);
  return kids.filter((n, i) => n.classList.contains('act') || (n.tagName === 'A' && n.classList.contains('door') && !(reset && kids.slice(0, i).some((x) => x.classList.contains('act'))))).map((n) => n.className); };
{
  // (1) NEVER TWO THINGS STUCK TO THE LOWER EDGE: a plain ask signed out at Send — its action row sticks, the sign-in link after it does not
  const ask = { id: 'ut-v', status: 'open', kind: 'action', sessionName: 'Builder', text: 'Which branch?', detail: 'a long question\n'.repeat(40), createdAt: 5 };
  const P = await page({ answers: (p, o) => (o.method !== 'POST' ? { status: 200, body: { item: ask, shown: 'S', chips: [], page: 'ask' } } : { status: 401, body: {} }) });
  await P.wait(); const box = P.root.all().find((n) => n.tagName === 'TEXTAREA'); box.value = 'main'; for (const f of box.on.input || []) f({});
  await P.click(P.button(W.send.en));
  const one = stickies(P);
  // the meeting (lane card-door-in-chat, 主开发 r6704 S1): «Sign in» now stands IN the row — the rule's red is formed on the page as it was before
  // (the sign-in after the row), where without `.act~.door` it sticks too
  const P0 = await page({ script: anchored(SCRIPT, "    if (extra) { if (out) row.append(extra); else parts.push(extra); }", "    if (extra) parts.push(extra);", 'the sign-in after the row (before r6704 S1)'), answers: (p, o) => (o.method !== 'POST' ? { status: 200, body: { item: ask, shown: 'S', chips: [], page: 'ask' } } : { status: 401, body: {} }) });
  await P0.wait(); const box0 = P0.root.all().find((n) => n.tagName === 'TEXTAREA'); box0.value = 'main'; for (const f of box0.on.input || []) f({});
  await P0.click(P0.button(W.send.en));
  const two = stickies(P0, CSS.replace('.act~.door{position:static;box-shadow:none}', ''));
  ok(P.text().includes(W.signIn.en) && JSON.stringify(one) === '["row act"]' && P.act().children.some((n) => n.className === 'note'), 'r6634 (1) + r6704 S1: signed out at Send on a plain ask — ONE sticky element (its action row, the signed-out sentence AND «Sign in» inside it)', one);
  ok(two.length === 2, 'RED: without `.act~.door` the sign-in link sticks over the action row too', two);
  const V = await page({ answers: () => readOf(pasteItem({ status: 'done', resolvedBy: 'stored' })) });
  ok(JSON.stringify(stickies(V)) === '["door"]', 'a card with no action row (the closed vault card) keeps its lone door sticky', stickies(V));
}
{
  // (2) and (4): the page's own rules — the row sticky, a field never under it
  ok(/\.act\{position:sticky;bottom:0;[^}]*background:var\(--card\)/.test(CSS) && /html\{scroll-padding-bottom:7rem\}/.test(CSS) && !/(^|\})\.end\{/.test(CSS), 'r6634 (2, 4): the action row sticky (r6578 2); a field that takes the focus is never under it (scroll-padding-bottom on the page); no `.end` rule of this unit moves the draft card\'s end line (U1b\'s .note.end draws every end)');
  ok(!/\.act\{position:sticky/.test(CSS.replace(/\.act\{position:sticky;[^}]*\}/, '')), 'RED (r6578 2, owed): the same check over a style without the row\'s rule finds no sticky row');
}
{
  // (6) A SECOND WORD NEVER STAYS IN A NODE THAT LEFT THE PAGE — Refuse pressed with it typed, a cut, the hold's draw
  const one = async (script) => { const P = await page({ script, answers: (p, o) => (o.method !== 'POST' ? lockedRead(pasteItem()) : 'reject') });
    await P.wait(); const pw = P.pw(); pw.value = PW; await P.click(P.button(W_('va_refuse'))); return { P, pw }; };
  const { P, pw } = await one(SCRIPT);
  ok(JSON.stringify(P.buttons()) === JSON.stringify([W.readAgain.en]) && !P.pw() && pw.value === '', 'r6634 (6): a Refuse pressed with the second word typed, its fate unknown — the hold draws no form, and the dropped field was emptied first', pw.value.length);
  const R = await one(anchored(SCRIPT, "else { if (vpw) vpw.value = ''; vpw = null; }", 'else vpw = null;', 'the dropped field kept'));
  ok(R.pw.value === PW, 'RED: without it the second word stays in a node that left the page');
}
{
  // (7) THE COUNTDOWN ENDS WITH ITS LINE — a redraw by the signed-out draw ends it; the paste road's pace counts down too
  const one = async (script) => { let n = 0; const P = await page({ script, answers: (p, o) => { if (o.method !== 'POST') return lockedRead(pasteItem()); n++; return n === 1 ? { status: 429, body: { ok: false, code: 'paced', retryInMs: 3000 } } : { status: 401, body: {} }; } });
    await P.wait(); P.secret().value = SECRET; P.pw().value = 'nope-' + PW; await P.click(P.button(W_('va_unlockSave'))); const old = P.answerNode();
    await P.wait(); await P.click(P.button(W_('va_refuse'))); const was = old.textContent; await P.wait(1000); await P.wait(1000); return { P, old, was, now: old.textContent }; };
  const r = await one(SCRIPT);
  ok(r.P.text().includes(W_('va_signedOut')) && r.now === r.was, 'r6634 (7): signed out during the pace — the countdown ends with its line (it never writes into the line that left the page)', [r.was, r.now]);
  const red = await one(anchored(SCRIPT, ' || a.isConnected === false', '', 'the countdown kept on a detached line'));
  ok(red.now !== red.was, 'RED: without it the countdown writes on into the line that left the page', [red.was, red.now]);
  const Q = await page({ answers: (p, o) => (o.method !== 'POST' ? readOf(pasteItem()) : { status: 429, body: { ok: false, code: 'paced', retryInMs: 1500 } }) });
  await Q.wait(); Q.secret().value = SECRET; await Q.click(Q.button(W_('va_store'))); const q0 = Q.answer(); await Q.wait(1000); const q1 = Q.answer(); await Q.wait(1000);
  ok(q0.startsWith(W_('va_notSaved')) && /in 2 s$/.test(q0) && q1.startsWith(W_('va_notSaved')) && /in 1 s$/.test(q1) && Q.answer() === '', 'r6634 (7): a pace on the paste road counts down and clears as the unlock\'s does', [q0, q1, Q.answer()]);
}
{
  // (8) the reds owed for ⑨'s (8) and (9)
  const P = await page({ script: anchored(SCRIPT, ": b === 'agent' ? w('endAgent')", ': false ? null', 'the agent\'s end unworded'), answers: () => readOf(pasteItem({ status: 'done', resolvedBy: 'agent' })) });
  ok(P.first() && P.first()[1] !== W_('endAgent'), 'RED (r6578 8): without its branch a paste the agent withdrew falls to a general word', P.first());
  const Z = await page({ lang: 'zh-CN', script: anchored(SCRIPT, '"{who} asks to use a stored secret": {', '"(cut)": {', 'the head row cut'), answers: () => readOf(pasteItem({ i18n: { text: { key: '{who} asks to use a stored secret', params: { who: 'Builder' } } }, detail: 'deploy token', action: { type: 'vault-grant-ask', askId: 'vq-1' } })) });
  ok(/asks to use a stored secret/.test(Z.text()), 'RED (r6578 9): without its row the use approval\'s head stays English on a Chinese page');
}

console.log('⑪ 主开发 r6703: a producer\'s line reaches the page as the sentence the dictionaries know (the store\'s own door)');
{
  const UT = require(path.join(REPO, 'src/user-todos.js'));
  const MAX = UT.I18N_KEY_MAX;   // THE STORE's OWN BOUND (L1: read from the store, never typed twice)
  const fsx = require('node:fs');
  const srcFiles = [];
  const walk = (d) => { for (const e of fsx.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = path.join(d, e.name); if (e.isDirectory()) walk(r); else if (/\.(c?js|mjs)$/.test(e.name)) srcFiles.push(r); } };
  walk('src');
  // r6744: a SECOND, WEAKER NET — the pin is the census's own road (test-needs-doors reads every filing made now, a key handed in through a
  // variable too: src/task-groups.js's two notices, which this scan cannot see). This scan reads an i18nKey( argument, or a `key:` PROPERTY of an object (after «{» or «,» — never «…-key:'» inside a log string: the gate of 2dbd6b301
  // read src/server/migrations.js's «channel-credential-key:'» that way), in either quote
  const overOf = (text, rel) => [...text.matchAll(/(?:\bi18nKey\(\s*|[{,]\s*key:\s*)(['"])((?:(?!\1)[^\\]|\\.)*)\1/g)].map((m) => m[2].replace(/\\(['"])/g, '$1')).filter((k) => k.length > MAX).map((k) => `${rel}: «${k.slice(0, 50)}…» ${k.length}`);
  ok(overOf("console.log('[migrate] channel-credential-key:', JSON.stringify({ a: 1 }) + '" + 'x'.repeat(MAX) + "');", 'planted').length === 0 && overOf(`x({ key: "${'y'.repeat(MAX + 1)}" })`, 'planted').length === 1,
    'the scan reads a key PROPERTY in either quote, never a «…-key:» inside a log string (the false find of the gate of 2dbd6b301)');
  const over = srcFiles.flatMap((f) => overOf(read(f), f));
  ok(Number.isInteger(MAX) && MAX > 0 && srcFiles.length > 100 && !over.length, `L1: EVERY producer's line key in src/ (${srcFiles.length} files, every i18nKey and key: literal) fits the For-you store's own bound (I18N_KEY_MAX = ${MAX}) — no sentence is cut on the real road`, over);
  const REL = ["It said it needs it for: {hosts}. If you paste it, the conversation that asked may use it in commands to those hosts for 8 hours — a command to any other host still shows you its card, and a new kind of command whose destination cannot be read (a shell, an interpreter, an unknown program) still shows you its card too; a vault lock ends it. To let it be used without that limit, turn on «Usable by agent runs» on its row in the Vault window.", "It said it needs it for: {hosts}. If you save the file, the conversation that asked may use it in commands to those hosts for 8 hours — a command to any other host still shows you its card, and a new kind of command whose destination cannot be read still shows you its card too; a vault lock ends it. To let it be used without that limit, turn on «Usable by agent runs» on its row in the Vault window.", "If you did not reinstall it, make it dial out again (Remote → {machine} → Dial-out → Remove dial-out, then Upgrade to dial-out): that makes a new pairing and stops whoever holds the old one. If you reinstalled it yourself, forget its key (Remote → {machine} → Host key…): the next agent that proves a key is pinned, and VibeSpace tells you which. Until then its dial-out link is refused; its ssh road still works.", "{member} ({provider}) was deleted and no other {provider} account in pool \"{pool}\" can take this conversation, so nothing moved it. Allow once moves it to {offer} ({offerProvider}) — it restarts and its model becomes {model}. Always for this pool lets the pool move a conversation to another provider by itself from now on, with a line in the conversation each time. Deny leaves it where it is — add or sign in a {provider} account and it moves there."];
  const red = overOf(REL.map((k) => `i18nKey('${k.replace(/'/g, "\\'")}')`).join('\n'), 'the release');
  ok(red.length === 4, 'RED: the release\'s four sentences (the vault\'s two grant lines, the host-key steps, the pool\'s offer) are each past the bound — the pin names all four', red);
  // L2 ON THE REAL ROAD: the card built by the producer's own call, filed through the store's own door (its line bound applied), read back
  const VPx = require(path.join(REPO, 'src/vault-paste.js'));
  const dir = fsx.mkdtempSync(path.join(require('node:os').tmpdir(), 'ut-l2-'));
  process.on('exit', () => { try { fsx.rmSync(dir, { recursive: true, force: true }); } catch { /* gone */ } });   // r6761 should: the store's folder leaves with the run
  const ut = new UT.UserTodoManager({ dataDir: dir });
  const file = (kind, hosts) => {
    const c = VPx.cardOf({ who: 'Builder', words: 'the deploy token', purpose: 'ship it', target: { kind: 'entry', entryKind: kind, label: 'deploy token', hosts }, grant: { hosts } });
    return ut.add('claude:asker', { text: c.text, detail: c.detail, i18n: c.i18n, kind: 'action', urgency: 'high', sessionName: 'Builder', origin: 'vault', by: 'agent',
      action: { type: 'secret-request', requestId: 'sr-' + Math.random().toString(16).slice(2, 14).padEnd(12, '0'), kind: kind === 'file' ? 'file' : 'password', conv: 'asker', scope: 'asker', grant: true } });
  };
  const close = (it, by) => { ut.resolveAnswered([it.id], by, by === 'stored' ? { grantedFor: '8h' } : null); return ut.get(it.id); };
  const H = ['api.example.com'];
  const SAVED = VPx.SAVED_OF[VPx.GRANT_KEYS[0]];
  const scene = async (item, lang = 'en-US') => { const P = await page({ lang, answers: () => ({ status: 200, body: { item, ...AS.askPageView(item) } }) }); return P.text(); };
  const o = file('password', H);
  ok(o.i18n.detail.every((l) => typeof l.key === 'string' && l.key.length <= MAX) && o.i18n.detail.some((l) => l.key === VPx.GRANT_KEYS[0]), 'the item AS THE STORE KEPT IT: the with-hosts grant line whole (its key the producer\'s own sentence, not a cut)', o.i18n.detail.map((l) => l.key.length));
  const tz = await scene(o, 'zh-CN');
  ok(tz.includes(ZH[VPx.GRANT_KEYS[0]].replace('{hosts}', 'api.example.com')) && !/Usable by a/.test(tz), 'L2 OPEN, with hosts, zh: the grant sentence in Chinese, whole — never English cut at «Usable by a»', tz.slice(0, 260));
  const sv = close(file('password', H), 'stored'), rf = close(file('password', H), 'denied'), lk = close(file('password', H), 'vault_locked');
  const [ts, tr, tl] = [await scene(sv), await scene(rf), await scene(lk)];
  const tsz = await scene(sv, 'zh-CN');
  ok(ts.includes(SAVED.replace('{hosts}', 'api.example.com')) && tsz.includes(ZH[SAVED].replace('{hosts}', 'api.example.com')) && !/If you paste it/.test(ts) && !/If you paste it|Usable by a\b/.test(tr + tl) && !tr.includes('8 hours') && !tl.includes('8 hours'),
    'L2 CLOSED, with hosts: SAVED says what the save opened (its saved form, en and zh); REFUSED and LOCK-ENDED draw no grant line — as the no-hosts cards do', [ts.slice(-300), tr.slice(-200)]);
  const fd = file('file', H), tf = await scene(fd, 'zh-CN');
  ok(fd.i18n.detail.some((l) => l.key === VPx.GRANT_KEYS[1]) && tf.includes(ZH[VPx.GRANT_KEYS[1]].replace('{hosts}', 'api.example.com')), 'L2 the FILE request\'s door card: its grant sentence whole and in Chinese', tf.slice(0, 260));
  // the RED: the release's sentence planted back — the store cuts it, the page draws English cut mid-word and keeps it on a SAVED card
  const VPr = MUT.load('src/vault-paste.js', read('src/vault-paste.js').replace(VPx.GRANT_KEYS[0].replace(/'/g, "\\'"), REL[0].replace(/'/g, "\\'")), 'rel');
  const cr = VPr.cardOf({ who: 'Builder', words: 'the deploy token', purpose: 'ship it', target: { kind: 'entry', entryKind: 'password', label: 'deploy token', hosts: H }, grant: { hosts: H } });
  const rit = close(ut.add('claude:asker', { text: cr.text, detail: cr.detail, i18n: cr.i18n, kind: 'action', urgency: 'high', sessionName: 'Builder', origin: 'vault', by: 'agent', action: { type: 'secret-request', requestId: 'sr-0a0a0a0a0a0a', kind: 'password', conv: 'asker', scope: 'asker', grant: true } }), 'stored');
  const trz = await scene(rit, 'zh-CN');
  ok(/Usable by a/.test(trz) && /If you paste it/.test(trz), 'RED (371c9bf00 / the release): the 442-character sentence is cut by the store at its bound — English, mid-word, and still the condition on a SAVED card', trz.slice(-260));
  // L3: a hold draws no line that no longer applies
  const P = await page({ answers: (p0, o0) => (o0.method !== 'POST' ? lockedRead(pasteItem()) : 'reject') });
  await P.wait(); P.secret().value = SECRET; P.pw().value = PW; await P.click(P.button(W_('va_unlockSave')));
  const th = P.text();
  ok(JSON.stringify(P.buttons()) === JSON.stringify([W.readAgain.en]) && P.secret() && P.secret().value === SECRET && !th.includes(W_('va_pasteLocked')) && !th.includes(PASTE_LINE) && !th.includes(W_('va_wrongNote')),
    'L3 a HOLD: the pasted value may stay in its box (the person\'s own paste) — but not the instruction naming a button that is not there, nor the note about Refuse under a row with no Refuse', th.slice(-300));
  const R3 = await page({ script: anchored(SCRIPT, "hold ? [VPASTE, ''] : vask", 'false ? [VPASTE, \'\'] : vask', 'the hold\'s instruction kept'), answers: (p0, o0) => (o0.method !== 'POST' ? lockedRead(pasteItem()) : 'reject') });
  await R3.wait(); R3.secret().value = SECRET; R3.pw().value = PW; await R3.click(R3.button(W_('va_unlockSave')));
  ok(R3.text().includes(W_('va_pasteLocked')), 'RED: without it the hold keeps «… press Unlock and save to vault …» above a row whose one button is «Read it again»');
}

console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
