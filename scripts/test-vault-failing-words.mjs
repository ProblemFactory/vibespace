#!/usr/bin/env node
import { scratchDir, anchored, landedFile } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE VAULT's DAILY FAILING CARD IN THE PAGE's LANGUAGE (lane lg-vault-file, 主开发 r6887 / r6891 — row B-627b's find of the same class:
// the card filled {who} with actorName's English fallback, {what} with VU.entryLabel's English, {door} with a slug and {code} with a code,
// inside a translated sentence). Fast, in-process. THE FLAT FORM, the For-you store's law word for word (a word's params strings and
// numbers): the head ONE flat word an actor class (named, the name as text; anonymous), the entry, the door and the last answer each
// its own line — src/server/vault-hooks.js failingCardWords:
//   ① EACH ACTOR CLASS, EACH ENTRY KIND, a known and an unknown door and code — built by THE builder, filed by the REAL store, drawn by
//      THE renderer in zh and ja: no English fallback, no English entry, no door slug, every typed name as typed; the plain text (the
//      row's identity) the release's byte for byte. RED: a MUTANT of the product — vault-hooks.js with the release's card words put back
//   ② THE ACTOR CENSUS: every fallback-shaped literal on a vault-use call line is a «no name» of the builder (CONTROL: a planted one)
//   ③ THE ENTRY CENSUS: VU.entryLabel's own kinds and the hub's STORE_KEYS each have their word; an unknown store is named, not English
//   ④ THE DOOR CENSUS: every door a vault use names (its literals, the doors' constants, the route's person doors, the wrong-password
//      doors) has its word; a door expression the census cannot resolve is red by name; an unknown door says «a vault door»
//   ⑤ THE LAST ANSWER is worded ONLY by the page's own vaultWords keys (src/lib/vault-unlock.js, pinned); any other code is drawn AS a
//      code; the second password's card does not repeat «wrong»
//   ⑥ THE COUNT AND THE HOUR ARE THE RELEASE's (r6891): the REAL engine — the product's hooks and the mutant's, on the same refusals —
//      file the SAME cards at the SAME refusal, and none twice
//   ⑦ every word in zh and ja, with the same parameters
//   ⑧ a card stored before this unit still draws (its rows in STORED_WORDS_LEGACY)
// Run: node scripts/test-vault-failing-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { endAndRemove } from './lib/folder-end.mjs';   // r18421: the folder goes once nothing is owed to it
import { mutantCopies } from './mutant-copy.mjs';
import { zhQuoted } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('vfailing-words');
const HOME0 = process.env.HOME;
process.env.HOME = path.join(DIR, 'home');   // nothing of the runner's home is read
fs.mkdirSync(process.env.HOME, { recursive: true });
const R = (rel) => require(path.join(REPO, rel));
const VH = R('src/server/vault-hooks.js'), VU = R('src/vault-use.js'), VB = R('src/vault-blocked.js'), VE = R('src/server/vault-engine.js');
const { UserTodoManager } = R('src/user-todos.js');
const LY = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-layout.js')).href);
const DICT = { zh: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja: (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default, en: {} };
const tOf = (lang) => (k, p) => String(DICT[lang][k] ?? k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? String(p[x]) : m));
/** the card as the page draws it: its head, then its detail lines (THE renderer, saidLine, in `lang`) */
const draw = (lang, i18n) => [LY.saidLine(i18n.text, tOf(lang)), ...i18n.detail.map((l) => LY.saidLine(l, tOf(lang)))];
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const quiet = { log() {}, warn() {}, error() {} };
fs.mkdirSync(path.join(DIR, 'store'), { recursive: true });
const store = new UserTodoManager({ dataDir: path.join(DIR, 'store'), expirySweepMs: 0 });
/** THE REAL STORE takes the card as it is (its law, normalizeI18n) → what it kept */
const filed = (w) => store.add(VH.VAULT_INBOX_KEY, { origin: 'vault', kind: 'notice', urgency: w.urgency, by: 'agent', sessionName: 'Vault', text: w.text, detail: w.detail, i18n: w.i18n });
const flat = (i18n) => [i18n.text, ...i18n.detail].every((l) => !l.params || Object.values(l.params).every((v) => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))));
const identity = (c) => `${VH.FAILING_TEXT} — ${VB.actorName(c.actor, c.by === 'job' ? 'a job' : c.by === 'human' ? 'someone' : 'a conversation')}: ${VU.entryLabel(c.entry)}`;   // the release's identity text

// THE MUTANT: the product's own module with the release's card words put back (its builder's return line, anchored once)
const M = mutantCopies('vfailing-words', REPO);
const MP = mutantCopies('vfailing-words-own', REPO);   // r7136 ⑨'s red: the plain lookups
const RELEASE_RETURN = "  { const what = VU.entryLabel(c.entry), rl = [{ key: FAILING_DOOR, params: { door: c.door || 'a vault door', code: c.outcome } }, { key: pw ? FAILING_PW_HINT : FAILING_ONCE }];"
  + " return { pw, urgency: pw ? 'urgent' : 'high', text: `${FAILING_TEXT} — ${who}: ${what}`, detail: rl.map(VB.english).join('\\n'), i18n: { text: { key: pw ? FAILING_PW_LINE : FAILING_LINE, params: { who, what, n: c.n } }, detail: rl } }; }";
const MUT = M.load('src/server/vault-hooks.js', anchored(src('src/server/vault-hooks.js'), /^ {2}return \{ pw, urgency: pw \? 'urgent' : 'high', text: .*$/m, () => RELEASE_RETURN, 'the card builder\'s return'), 'release-card-words');

console.log('① EACH ACTOR CLASS AND ENTRY KIND — drawn in zh and ja; the REAL store takes it; RED = the product with the release\'s words');
// r7733: the hub's names (the engine's secretNames rows) — an entry is named by its LABEL (an agent's own by its short name)
const NAMES = [{ name: 'agent:conv-a/deploy-token' }, { name: 'secret:smtp-relay', label: 'SMTP relay' }];
const CASES = [
  { tag: 'a conversation by name, an agent secret, the run door, an unworded code', c: { actor: 'Lane Q', by: 'agent', entry: 'agent:conv-a/deploy-token', door: 'run', outcome: 'not_granted', n: 20 }, names: ['Lane Q', 'deploy-token', 'not_granted'], english: ['a conversation', 'the agent secret', 'Through run', 'the last answer'] },
  { tag: 'a conversation with no name (the route\'s fallback), the second password, the unlock door, a worded code', c: { actor: 'a conversation', by: 'agent', entry: VU.VAULT_ENTRY, door: 'unlock', outcome: 'human_only', n: 20 }, names: [], english: ['a conversation', 'the second password', 'unlock', 'human_only'] },
  { tag: 'a background job by its label, a stored secret (by its NAME, the label a person gave it — r7733 (i)), its start', c: { actor: 'nightly backup', by: 'job', entry: 'secret:smtp-relay', door: 'service', outcome: 'denied', n: 20 }, names: ['nightly backup', 'SMTP relay'], english: ['secret:smtp-relay', 'a job', 'the stored secret', 'service'] },
  { tag: 'a background job with no name, a machine link token', c: { actor: 'a job', by: 'job', entry: 'host:dial-mac01', door: 'service', outcome: 'denied', n: 21 }, names: [], english: ['a job', 'a machine link token', 'dial-mac01', 'service'] },
  { tag: 'an automation key by name, an automation key entry, the device link door', c: { actor: 'Deploy bot', by: 'automation', entry: 'apikey:ak-0001', door: 'link-token', outcome: 'no_link', n: 20 }, names: ['Deploy bot'], english: ['a conversation', 'an automation key', 'link-token'] },
  { tag: 'an automation key with no name, a sealed file key', c: { actor: null, by: 'automation', entry: 'file:accounts.json', door: 'browser-proxy', outcome: 'denied', n: 20 }, names: [], english: ['a conversation', 'a sealed file key', 'browser-proxy'] },
  { tag: 'someone at an address: twenty wrong second passwords (the second password\'s card)', c: { actor: 'someone at 203.0.113.5', by: 'human', entry: VU.VAULT_ENTRY, door: 'unlock', outcome: 'wrong_password', n: 20 }, names: ['203.0.113.5'], english: ['someone at', 'unlock', 'wrong_password', 'not the second password'] },
  { tag: 'someone on this instance, at «Verify it\'s you»', c: { actor: 'someone on this instance', by: 'human', entry: VU.VAULT_ENTRY, door: 'confirm', outcome: 'wrong_password', n: 20 }, names: [], english: ['someone on this instance', 'confirm', 'wrong_password'] },
  { tag: 'someone at an address, the stored values, the reveal door', c: { actor: 'someone at 198.51.100.7', by: 'human', entry: VU.CONTENTS_ENTRY, door: 'reveal', outcome: 'not_granted', n: 20 }, names: ['198.51.100.7'], english: ['someone at', 'the stored values', 'reveal'] },
  { tag: 'VibeSpace itself, a store\'s key, its own read', c: { actor: null, by: 'system', entry: '.accounts-key', door: 'store', outcome: 'key_unreadable', n: 20 }, names: [], english: ['a conversation', 'the accounts store key', 'store'] },
  { tag: 'an unknown door and an unknown store', c: { actor: 'Lane R', by: 'agent', entry: '.calendars-key', door: 'no-such-door', outcome: 'gone_away', n: 20 }, names: ['Lane R', 'calendars'], english: ['the calendars store key', 'no-such-door', 'a vault door'] },
  { tag: 'the passkeys store\'s key (its file name «browser-passkeys.key»), the passkey door', c: { actor: 'Lane S', by: 'agent', entry: 'browser-passkeys.key', door: 'passkey', outcome: 'denied', n: 20 }, names: ['Lane S'], english: ['the passkeys store key', 'passkey'] },
];
for (const { tag, c, names, english } of CASES) {
  const w = VH.failingCardWords(c, VH.seenEntry(c.entry, NAMES)), kept = filed(w), item = kept && kept.i18n;
  const zh = draw('zh', item || w.i18n), ja = draw('ja', item || w.i18n), all = [...zh, ...ja].join('\n');
  const left = english.filter((p) => all.includes(p)), missing = names.filter((n) => !zh.join('\n').includes(n) || !ja.join('\n').includes(n));
  ok(!!item && flat(w.i18n) && JSON.stringify(item) === JSON.stringify(w.i18n) && left.length === 0 && missing.length === 0 && !/\{\w+\}/.test(all) && w.text === identity(c) && kept.text === identity(c),
    `${tag}: the store takes it as it is; drawn in zh and ja with no English fallback, entry or door slug (${english.join(' / ')}); every name as typed; its identity text the release's`, { zh, ja, left, missing, text: w.text });
  const m = MUT.failingCardWords(c), mz = draw('zh', m.i18n).join('\n') + '\n' + draw('ja', m.i18n).join('\n');
  ok(english.some((p) => mz.includes(p)) && m.text === w.text, `${tag}: RED — the product with the release's words draws English inside the line (${english.filter((p) => mz.includes(p)).join(' / ')}); the same identity text`, mz.slice(0, 300));
}

console.log('② THE ACTOR CENSUS — every fallback-shaped literal on a vault-use call line is a «no name»');
const walk = (rel) => fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${rel}/${d.name}`) : /\.(c?js|mjs)$/.test(d.name) ? [`${rel}/${d.name}`] : []));
const CALL = /\b(?:noteUse|vaultUse)\(/;
const callLines = [...walk('src/server'), ...walk('src/routes')].flatMap((rel) => src(rel).split('\n').map((line, i) => ({ rel, n: i + 1, line })).filter((x) => CALL.test(x.line) && !/^\s*(?:\*|\/\/)/.test(x.line)));
{
  const SHAPED = /'((?:a|an|An|someone)(?: [a-z]+){0,4})'/g;
  const fallbacksOf = (lines) => [...new Set(lines.flatMap((x) => [...x.line.matchAll(SHAPED)].map((m) => m[1])))];
  const seen = fallbacksOf(callLines), outside = seen.filter((f) => !VH.FAIL_FALLBACKS.includes(f));
  const planted = fallbacksOf([{ line: "vault.noteUse(e, u, { outcome: 'x', actor: 'a robot' });" }]).filter((f) => !VH.FAIL_FALLBACKS.includes(f));
  const someoneAt = callLines.some((x) => x.line.includes('`someone at ${'));
  ok(callLines.length >= 15 && seen.length >= 3 && outside.length === 0 && someoneAt && planted.join() === 'a robot',
    `${callLines.length} vault-use call lines; their fallback literals (${seen.join(', ')}) and the «someone at <address>» template are the builder's «no name»; CONTROL: a planted «a robot» is named`, { outside, seen });
  const w = VH.failingCardWords({ actor: 'An agent', by: 'agent', entry: 'secret:x', door: 'run', outcome: 'denied', n: 20 });
  ok(w.i18n.text.key === VH.FAIL_HEAD.conversation.anon, 'a fallback name draws the class\'s anonymous word, never the English name', w.i18n.text);
}

console.log('③ THE ENTRY CENSUS — VU.entryLabel\'s kinds and the hub\'s STORE_KEYS each have their word');
{
  const body = src('src/vault-use.js').split('function entryLabel(')[1].split('\n}\n')[0];
  const kinds = [...body.matchAll(/kind === '([a-z]+)'/g)].map((m) => m[1]);
  const lineOf = (entry) => VH.failingCardWords({ actor: 'Lane E', by: 'agent', entry, door: 'run', outcome: 'denied', n: 20 }).i18n.detail[0];
  const noWord = kinds.filter((k) => !VH.FAIL_ENTRY[k]);
  const stores = VE.STORE_KEYS.map((k) => ({ name: k.name, store: k.store, got: lineOf(k.name).key }));
  const badStores = stores.filter((s) => s.got !== VH.FAIL_ENTRY[`store-${s.store}`]);
  ok(kinds.length >= 4 && noWord.length === 0 && lineOf(VU.VAULT_ENTRY).key === VH.FAIL_ENTRY.vault && lineOf(VU.CONTENTS_ENTRY).key === VH.FAIL_ENTRY.contents && badStores.length === 0 && lineOf('.calendars-key').key === VH.FAIL_ENTRY['store-other'] && lineOf('.calendars-key').params.thing === 'calendars',
    `entryLabel's kinds (${kinds.join(', ')}), its two named entries and the hub's ${stores.length} stores each have their own word; an unknown store is named («calendars»), never English`, { noWord, badStores });
}

console.log('④ THE DOOR CENSUS — every door a vault use names has its word');
{
  const consts = { 'BL.DOOR': R('src/browser-login.js').DOOR, 'VJ.USE_DOOR': R('src/vault-job.js').USE_DOOR };
  const fileDoor = (rel) => { const m = /^const DOOR = '([a-z-]+)';/m.exec(src(rel)); return m ? m[1] : null; };
  const doors = new Set(), unresolved = [];
  for (const x of callLines) {
    const m = /door: ([^,}]+)|\{[^{}]*\bdoor\b\s*[,}]/.exec(x.line);
    if (!m) continue;   // no door on the line: a pass-through (the kernel's vaultUse hands its own use on)
    const e = (m[1] || 'door').trim();
    let lit = /^'([a-z][a-z0-9-]*)'$/.exec(e) || /\|\| '([a-z][a-z0-9-]*)'$/.exec(e);
    if (lit) { doors.add(lit[1]); continue; }
    if (consts[e]) { doors.add(consts[e]); continue; }
    if (e === 'DOOR' && fileDoor(x.rel)) { doors.add(fileDoor(x.rel)); continue; }
    if (e === 'door' && x.rel === 'src/routes/vault.js') { const block = src(x.rel).split('const PERSON_USES = Object.freeze({')[1].split('});')[0]; for (const k of block.matchAll(/(?:^|[\s,{])'?([a-z][a-z-]*)'?: \[/g)) doors.add(k[1]); continue; }
    if (e === 'door' && x.rel === 'src/server/vault-engine.js') { for (const k of src(x.rel).matchAll(/wrongPassword\('([a-z-]+)'/g)) doors.add(k[1]); continue; }
    unresolved.push(`${x.rel}:${x.n} door: ${e}`);
  }
  const noWord = [...doors].filter((d) => !VH.FAIL_DOOR[d]);
  const any = VH.failingCardWords({ actor: 'Lane D', by: 'agent', entry: 'secret:x', door: 'no-such-door', outcome: 'denied', n: 20 }).i18n.detail[1];
  ok(doors.size >= 12 && unresolved.length === 0 && noWord.length === 0 && any.key === VH.FAIL_DOOR.any && !/a vault door/.test(draw('zh', { text: any, detail: [] })[0]),
    `the ${doors.size} doors a vault use names (${[...doors].sort().join(', ')}) each have their word; an unknown door says «a vault door» in the page's language`, { unresolved, noWord });
}

console.log('⑤ THE LAST ANSWER — worded only by the page\'s own vaultWords keys; any other code drawn as a code');
{
  const page = Object.fromEntries([...src('src/lib/vault-unlock.js').matchAll(/if \(c === '([a-z_]+)'\) return t\('([^']+)'\)/g)].map((m) => [m[1], m[2]]));
  // a plain-words DEBT sentence is never reused in another place (test-plain-words keys its debt by its places): it is drawn as a code
  const DEBT = { corrupt: 'names a file path' };
  const same = Object.entries(VH.FAIL_CODE_WORDS).every(([k, v]) => page[k] === v), left = Object.keys(page).filter((k) => !(k in VH.FAIL_CODE_WORDS));
  ok(same && left.join() === Object.keys(DEBT).join() && left.every((k) => /\b[\w-]+\/[\w.-]+/.test(page[k])),
    `the card's worded codes are the page's vaultWords word for word (${Object.keys(VH.FAIL_CODE_WORDS).length}), less the one plain-words debt sentence (${left.join()}: it ${DEBT.corrupt}) — drawn as a code`, { card: VH.FAIL_CODE_WORDS, page, left });
  const coded = VH.failingCardWords({ actor: 'Lane C', by: 'agent', entry: 'secret:x', door: 'run', outcome: 'gone_away', n: 20 }).i18n.detail[2];
  const zh = draw('zh', { text: coded, detail: [] })[0];
  ok(coded.key === VH.FAIL_CODE_ANY && coded.params.code === 'gone_away' && zhQuoted('gone_away').test(zh) && zh !== VH.FAIL_CODE_ANY, 'a code no table words is drawn AS a code («代码「gone_away」»), never as a sentence', zh);
  // 主开发 r7849 (the look at the card): a run door code is said by its OWN sentence first, the code after it in brackets, in three languages
  const saidCodes = Object.entries(VH.FAIL_RUN_SAID), badSaid = saidCodes.filter(([c, k]) => !k.endsWith(`(${c}).`) || !String(DICT.zh[k] || '').includes(`（${c}）`) || !String(DICT.ja[k] || '').includes(`（${c}）`));
  const ws = VH.failingCardWords({ actor: 'Lane C', by: 'agent', entry: 'secret:x', door: 'run', outcome: 'entry_not_runnable', n: 20 }).i18n.detail;
  const zs = draw('zh', { text: ws[0], detail: ws.slice(1) });
  ok(saidCodes.length === 10 && badSaid.length === 0 && ws[2].key === VH.FAIL_ANSWER_LEAD && ws[3].key === VH.FAIL_RUN_SAID.entry_not_runnable && zs.includes(DICT.zh[VH.FAIL_RUN_SAID.entry_not_runnable]) && !zs.some((l) => /代码.entry_not_runnable./.test(l)),
    `r7849: the run door's ${saidCodes.length} codes that can fill the card are each said by the route's own sentence, the code after it in brackets — under the answer's frame, in en, zh and ja`, { badSaid, zs });
  const pw = VH.failingCardWords({ actor: 'someone at 203.0.113.9', by: 'human', entry: VU.VAULT_ENTRY, door: 'unlock', outcome: 'wrong_password', n: 20 });
  ok(pw.pw && pw.i18n.detail.map((l) => l.key).join('|') === [VH.FAIL_DOOR.unlock, VH.FAILING_PW_HINT].join('|') && !JSON.stringify(pw).includes('not the second password'), 'the second password\'s card says «wrong» in its head only (no «That is not the second password» line)', pw.i18n);
}

console.log('⑥ THE COUNT AND THE HOUR ARE THE RELEASE\'s — the same cards at the same refusal, none twice (r6891)');
{
  const run = async (H, tag) => {
    const d = path.join(DIR, `eng-${tag}`); fs.mkdirSync(d, { recursive: true });
    const clock = { t: 1800000000000 };
    const v = VE.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => clock.t });
    await v.setup('correct horse battery staple', {});
    v.secretPut('secret:smtp', 'smtp-relay-value-0b6d', { label: 'SMTP relay' });   // r7733: the knocked entry EXISTS — its card names it; the identity text stays the release's
    const t = new UserTodoManager({ dataDir: d, onChange: () => {}, expirySweepMs: 0, now: () => clock.t });
    const adds = []; let k = 0;
    const add0 = t.add.bind(t);
    t.add = (sk, o) => { if (String(o.text || '').startsWith(VH.FAILING_TEXT)) adds.push({ k, at: clock.t, text: o.text, urgency: o.urgency, kind: o.kind }); return add0(sk, o); };
    H.wireVaultHooks({ vault: v, userTodos: t, log: quiet });
    const knock = (n, actor, conv, entry = VU.VAULT_ENTRY, outcome = 'human_only', door = 'unlock') => { for (let i = 0; i < n; i++) { clock.t += 20e3; k++; v.noteUse(entry, { by: 'agent', door, conv }, { outcome, actor, purpose: 'unlock the vault' }); } };
    knock(19, 'Law lane', 'c-law'); knock(1, 'Law lane', 'c-law'); knock(30, 'Law lane', 'c-law');
    knock(20, 'a conversation', 'c-anon', 'secret:smtp', 'denied', 'run');
    knock(40, 'Other lane', 'c-other', 'host:dial-mac01', 'vault_locked', 'link-token');
    clock.t += VU.DAY_MS; knock(20, 'Law lane', 'c-law');
    v.lock('door');
    for (let i = 0; i < 20; i++) { clock.t += i % 5 === 0 ? 61e3 : 1e3; k++; await v.unlock('not it', { ip: '203.0.113.5' }); }
    t.stop(); try { v.close(); } catch { }
    return adds;
  };
  const mine = await run(VH, 'unit'), rel = await run(MUT, 'release');
  // r7136 (5): «none twice» judged by the clock — no card (its identity text) filed twice within ONE day — a check that CAN fail: its
  // CONTROL plants the first card again a minute later and it goes red
  const twiceIn = (cards) => cards.some((a, i) => cards.some((b, j) => j > i && b.text === a.text && Math.abs(b.at - a.at) < VU.DAY_MS));
  const once = !twiceIn(mine);
  ok(mine.length > 0 && twiceIn([...mine, { ...mine[0], at: mine[0].at + 60e3 }]), 'CONTROL (r7136 (5)): a card filed again within the day is caught by the «none twice» check', mine.map((a) => ({ k: a.k, at: a.at })));
  ok(mine.length === 4 && JSON.stringify(mine) === JSON.stringify(rel) && once && mine.map((a) => a.k).join() === rel.map((a) => a.k).join(),
    `the SAME ${mine.length} cards at the SAME refusals as the release (${mine.map((a) => a.k).join(', ')}): the 20th of a pair, the next day's 20th, the 20th wrong password — none twice, the same identity text and urgency`, { mine, release: rel });
}

console.log('⑦ every word in zh and ja, with the same parameters');
{
  const keys = [...new Set([...Object.values(VH.FAIL_HEAD).flatMap((r) => [r.named, r.anon].filter(Boolean)), VH.FAIL_PW_HEAD.named, VH.FAIL_PW_HEAD.anon, ...Object.values(VH.FAIL_ENTRY), ...Object.values(VH.FAIL_DOOR), VH.FAIL_CODE_ANY, VH.FAIL_ANSWER_LEAD, ...Object.values(VH.FAIL_CODE_WORDS), ...Object.values(VH.FAIL_RUN_SAID), VH.FAILING_ONCE, VH.FAILING_PW_HINT])];
  const ps = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const bad = keys.filter((k) => !(k in DICT.zh) || !(k in DICT.ja) || ps(DICT.zh[k]) !== ps(k) || ps(DICT.ja[k]) !== ps(k));
  ok(keys.length === 70 && bad.length === 0, `${keys.length} words, each in zh and ja with its parameters`, bad);   // 主开发 r8239: 70 since the train's «window-fill» door got its line (r8214)
}

console.log('⑧ a card stored BEFORE this unit still draws (its rows in STORED_WORDS_LEGACY)');
{
  const old = { text: { key: VH.FAILING_LINE, params: { who: 'Law lane', what: 'the second password', n: 20 } }, detail: [{ key: VH.FAILING_DOOR, params: { door: 'unlock', code: 'human_only' } }, { key: VH.FAILING_ONCE }] };
  const zh = draw('zh', old), en = draw('en', old);
  const legacy = src('src/foryou-actions.js');
  const rows = ['vault-failing-head', 'vault-failing-pw-head', 'vault-failing-door'].filter((r) => new RegExp(`'${r}': Object\\.freeze\\(\\{ left: '2\\.369\\.435', filedBy: 'src/server/vault-hooks\\.js', key: `).test(legacy));
  ok(zh[0].includes('Law lane') && zh[0] !== en[0] && zh[1].includes('unlock') && rows.length === 3 && [VH.FAILING_LINE, VH.FAILING_PW_LINE, VH.FAILING_DOOR].every((k) => legacy.includes(`key: '${k}'`)),
    'a release-filed card draws in zh around its kept params; its three sentences are STORED_WORDS_LEGACY rows (left 2.369.435 — the last release that stored them: the rule of record 3027, r8214)', { zh, rows });
}

console.log('⑨ 主开发 r7136 — own names only; a worded answer under its frame; a kind\'s entry without its prefix; a typed name with a brace pattern, markup and a dictionary sentence drawn as typed');
{
  // (1) a door or a code named like an inherited property is no row of the tables — the card is still filed whole. RED: the plain lookups
  const odd = { actor: 'Lane T', by: 'agent', entry: 'secret:x', door: 'constructor', outcome: 'toString', n: 20 };
  const w = VH.failingCardWords(odd), kept = filed(w);
  const dl = w.i18n.detail[1], al = w.i18n.detail[2];
  ok(!!kept && dl.key === VH.FAIL_DOOR.any && al.key === VH.FAIL_CODE_ANY && al.params.code === 'toString' && typeof dl.key === 'string', '(1) a door «constructor» and a code «toString» are no rows: «a vault door» and the code drawn as a code — the store takes the card whole', w.i18n.detail);
  const PLAIN = MP.load('src/server/vault-hooks.js', anchored(anchored(src('src/server/vault-hooks.js'), "ownWord(FAIL_DOOR, String(c.door || ''))", () => 'FAIL_DOOR[c.door]', 'own-door'), 'const worded = ownWord(FAIL_CODE_WORDS, code) || ownWord(FAIL_RUN_SAID, code);', () => 'const worded = FAIL_CODE_WORDS[code] || FAIL_RUN_SAID[code];', 'own-code'), 'plain-lookups');
  let pr = null; try { const pw0 = PLAIN.failingCardWords(odd); pr = { door: typeof pw0.i18n.detail[1].key, kept: !!filed(pw0) }; } catch (e) { pr = { threw: String((e && e.message) || e) }; }
  ok(!!pr && (!!pr.threw || pr.door !== 'string' || pr.kept === false), 'RED: the plain lookups read an inherited property as a row (a function in the line) — the card is lost or broken', pr);
  // (2) a WORDED last answer is drawn under its frame: the lead, then the page's own sentence
  const wd = VH.failingCardWords({ actor: 'Lane U', by: 'agent', entry: 'secret:y', door: 'run', outcome: 'human_only', n: 20 }).i18n;
  const lead = wd.detail.findIndex((l) => l.key === VH.FAIL_ANSWER_LEAD), zhw = draw('zh', wd);
  ok(lead > 0 && wd.detail[lead + 1].key === VH.FAIL_CODE_WORDS.human_only && zhw.includes(DICT.zh[VH.FAIL_ANSWER_LEAD]) && zhw.indexOf(DICT.zh[VH.FAIL_ANSWER_LEAD]) + 1 === zhw.indexOf(DICT.zh[VH.FAIL_CODE_WORDS.human_only]),
    '(2) a worded last answer comes under its frame — «最后一次的回答是：», then the page\'s own sentence — never a bare line that reads as an instruction', zhw);
  // (4) r7733 (i): an entry is named by its NAME (its label) — never its id, with or without its kind prefix; unread, it is «a stored value»
  const en = VH.failingCardWords({ actor: 'Lane V', by: 'agent', entry: 'secret:smtp-relay', door: 'run', outcome: 'denied', n: 20 }, { name: 'SMTP relay' }).i18n.detail[0];
  const enUnread = VH.failingCardWords({ actor: 'Lane V', by: 'agent', entry: 'secret:smtp-relay', door: 'run', outcome: 'denied', n: 20 }).i18n.detail[0];
  ok(en.key === VH.FAIL_ENTRY.secret && en.params.thing === 'SMTP relay' && !draw('zh', { text: en, detail: [] })[0].includes('smtp-relay') && enUnread.key === VH.FAIL_ENTRY.none, '(4) r7733: «SMTP relay» (its label), never «smtp-relay» or «secret:smtp-relay»; with no names read, «a stored value» — never its id', [en, enUnread]);
  // (5) A TYPED NAME IS DRAWN AS TYPED — a brace pattern, markup and a dictionary's own English sentence, in zh and ja
  const NAME = '{n} <b>Lane</b> Only a person can do this';
  const hw = VH.failingCardWords({ actor: NAME, by: 'agent', entry: 'agent:conv-h/deploy-token', door: 'run', outcome: 'not_granted', n: 20 }), hk = filed(hw);
  const hz = draw('zh', hk ? hk.i18n : hw.i18n), hj = draw('ja', hk ? hk.i18n : hw.i18n);
  ok(!!hk && hw.i18n.text.params.who === NAME && zhQuoted(NAME).test(hz[0]) && hj[0].includes(`「${NAME}」`) && !hz[0].includes(DICT.zh['Only a person can do this'] || '\u0000'),
    '(5) a name holding «{n}», markup and a dictionary sentence is drawn AS TYPED in zh and ja — never filled, never translated, never markup', { zh: hz[0], ja: hj[0] });
}

console.log('⑩ 主开发 r7733 — the card names an entry by its NAME, never an address; nothing between the marks is a link; an entry that does not exist keeps no typed word');
{
  const FY = await import(pathToFileURL(path.join(REPO, 'src/lib/foryou-links.js')).href);   // THE page's segmenter (the tray's and the window's links)
  const linksIn = (lines) => lines.flatMap((l) => FY.segmentText(l).filter((g) => g.t === 'link').map((g) => g.s));
  const TYPED = `sk-live-${crypto.randomBytes(6).toString('hex')}`;   // a value typed where a name belongs
  const NAMED = ['secret', 'deploy-key-entry'].join(':');   // the stored entry's own name, built at run time (the secret scan reads the kind's prefix glued to a word as a value)
  const scene = async (H, tag, E = VE) => {
    const d = path.join(DIR, `eng-r7733-${tag}`); fs.mkdirSync(d, { recursive: true });
    const clock = { t: 1800000000000 };
    const v = E.create({ dataDir: d, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, now: () => clock.t });
    await v.setup('correct horse battery staple', {});
    v.secretPut(NAMED, 'deploy-key-value-7733', { label: 'Deploy key' });
    const t = new UserTodoManager({ dataDir: d, onChange: () => {}, expirySweepMs: 0, now: () => clock.t });
    H.wireVaultHooks({ vault: v, userTodos: t, log: quiet });
    const knock = (ref, conv) => { for (let i = 0; i < 20; i++) { clock.t += 20e3; v.noteUse(ref, { by: 'agent', door: 'run', conv }, { outcome: 'entry_not_runnable', actor: 'Lane N' }); } };
    knock(`vault://secrets/${NAMED}/secret`, 'c-named');
    knock(`vault://secrets/${TYPED}/secret`, 'c-typed');
    const cards = t.forSession(VH.VAULT_INBOX_KEY).filter((it) => String(it.text || '').startsWith(VH.FAILING_TEXT)).map((it) => JSON.parse(JSON.stringify(it)));
    t.stop(); try { v.close(); } catch { }
    let audit = ''; try { audit = fs.readFileSync(landedFile(path.join(d, 'vault-audit.jsonl')), 'utf8'); } catch { audit = ''; }
    cards.audit = audit;
    return cards;
  };
  const cards = await scene(VH, 'unit');
  const named = cards.find((c) => (c.i18n.detail || []).some((l) => l.params && l.params.thing === 'Deploy key'));
  const typed = cards.find((c) => c !== named);
  const zhN = named ? draw('zh', named.i18n) : [], jaN = named ? draw('ja', named.i18n) : [];
  ok(cards.length === 2 && !!named && zhN.some((l) => zhQuoted('Deploy key').test(l)) && jaN.some((l) => l.includes('「Deploy key」')) && ![...zhN, ...jaN].some((l) => (l.includes(NAMED) || /\/\/secrets|vault:/.test(l))),
    '(i) twenty refused runs of an entry that EXISTS: the card names it «Deploy key» (its label) in zh and ja — no address, no id', { zh: zhN, ja: jaN });
  ok(!!named && linksIn([...zhN, ...jaN]).length === 0, '(ii) nothing in the card is drawn as a link by the page\'s own segmenter (src/lib/foryou-links.js segmentText)', linksIn([...zhN, ...jaN]));
  const whole = JSON.stringify(typed || {}), zhT = typed ? draw('zh', typed.i18n) : [];
  ok(!!typed && !whole.includes(TYPED) && (typed.i18n.detail || []).some((l) => l.key === VH.FAIL_ENTRY.missing) && zhT.some((l) => l.includes(DICT.zh[VH.FAIL_ENTRY.missing])) && /a stored value that does not exist$/.test(typed.text),
    '(iii) twenty refused runs of an address that names NO entry (a value typed where a name belongs): the card says ONE fixed sentence — the stored item (its text, detail and words) keeps nothing the caller typed', { text: typed && typed.text, detail: typed && typed.detail });
  // 主开发 r7849 — THE SAME LAW IN THE USE LINE: the engine's audit keeps a fixed word for an entry that does not exist, never the address
  const useLines = cards.audit.split('\n').filter((l) => l.includes('"vault-use"')).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const typedLines = useLines.filter((l) => l.entry === VU.MISSING_ENTRY), namedLines = useLines.filter((l) => l.entry === `vault://secrets/${NAMED}/secret`);
  ok(useLines.length === 40 && !cards.audit.includes(TYPED) && typedLines.length === 20 && namedLines.length === 20,
    `r7849: the vault's own audit (its vault-use lines, ${useLines.length}) keeps «${VU.MISSING_ENTRY}» for the address that names no entry — the typed word appears NOWHERE in the file — and names the entry that exists as it did`, { lines: useLines.length, typed: typedLines.length, named: namedLines.length, kept: cards.audit.includes(TYPED) });
  const VEM = M.load('src/server/vault-engine.js', anchored(src('src/server/vault-engine.js'), "    const name = keptName(keyNameOf(entry) || String(entry || ''), VU.outcomeOf(o.outcome) === 'ok' || o.used === true);", () => "    const name = keyNameOf(entry) || String(entry || '');", 'r7849-engine-keeps-address'), 'r7849-engine-keeps-address');
  const wasEngine = await scene(VH, 'engine-address', VEM);
  ok(wasEngine.audit.includes(TYPED), 'RED (the engine as it was — the use line keeps the name it was handed): the typed word stands in the audit file', wasEngine.audit.includes(TYPED));
  // ONE grammar: the use law's read of an address agrees with the run's own (src/vault-run.js parseRef) — the engine and the card
  // read it there so neither loads the run's module
  const VRUN = R('src/vault-run.js');
  const ADDRS = [`vault://secrets/${NAMED}/secret`, 'vault://secrets/secret%3Aenc-name/secret', 'vault://agent:conv-a/deploy-token', 'vault://accounts/acc-1/token',
    `vault://secrets/${TYPED}/secret`, 'vault://x', 'vault://secrets/a b/secret', 'vault://SECRETS/x/y', 'vault://agent:/x', 'vault://secrets/x/'];
  const disagree = ADDRS.filter((a) => { const r = VRUN.parseRef(a); const want = !r ? undefined : r.store === 'secrets' ? String(r.entry) : null; return VU.addressedSecret(a) !== want; });
  ok(disagree.length === 0, `r7849: the use law's read of a caller's address (VU.addressedSecret) agrees with the run's own parseRef on ${ADDRS.length} addresses — ONE grammar, read where the engine already looks`, disagree);
  // RED: the card as it was (the address between the marks — 4527b83bc's form): the typed word is kept, the address drawn as a link
  const ADDR = M.load('src/server/vault-hooks.js', anchored(anchored(src('src/server/vault-hooks.js'), 'function failingCardWords(c, seen = seenEntry(c && c.entry, null)) {', () => 'function failingCardWords(c, seen = null) {', 'r7733-default'), 'const w = failingCardWords(c, seenEntry(c.entry, names));', () => 'const w = failingCardWords(c, null);', 'r7733-filing'), 'r7733-address');
  // r7849 moved the typed word's first guard UPSTREAM: the engine's use record (whose count files this card) keeps a fixed word for
  // an entry that does not exist — so the card as it was, read over TODAY's engine, never meets the typed word. Each guard is proven
  // on its own: the card's own law over the engine AS IT WAS (the address handed through), and the red over both as they were.
  const cardLaw = await scene(VH, 'card-law', VEM), cardLawAll = JSON.stringify(cardLaw), cardLawLines = cardLaw.flatMap((c) => draw('zh', c.i18n));
  ok(cardLaw.length === 2 && !cardLawAll.includes(TYPED) && linksIn(cardLawLines).length === 0, 'the card\'s OWN law, over the engine as it was (the address handed to the card whole): the stored item keeps nothing the caller typed, and nothing in it is drawn as a link', { kept: cardLawAll.includes(TYPED), links: linksIn(cardLawLines) });
  const was = await scene(ADDR, 'address', VEM), wasAll = JSON.stringify(was);
  const wasLines = was.flatMap((c) => draw('zh', c.i18n));
  ok(was.length === 2 && wasAll.includes(TYPED) && linksIn(wasLines).length > 0, 'RED (the card and the engine as they were — the address between the marks): the typed word is kept in the stored item, and the page draws the address as a link', { kept: wasAll.includes(TYPED), links: linksIn(wasLines) });
}

try { store.stop(); } catch { }
process.env.HOME = HOME0;
endAndRemove(DIR);
report();
