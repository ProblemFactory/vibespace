'use strict';
// THE VAULT'S BLOCKED LIST (lane vault-locked-refusal-notice — the owner 2026-10-20: "为啥老是有 agent 和我说需要解锁 vault，这个
// 不是应该系统检测到 agent 被阻拦了然后提醒我解锁吗"). A `vault_locked` refusal IS the signal: every door that refuses one notes
// WHO it stopped and WHAT (`note`, through the engine's ONE helper `vault.blocked(actor, verb)` — src/server/vault-engine.js),
// the hub tells the owner ONCE (the one For-you item src/server/vault-hooks.js keeps refreshed + the lock strip's count),
// and the agent is told the owner already knows (`AGENT_WORDS` / `agentWords`) — it never asks them to unlock.
//   · a row per ACTOR — a NAME a person reads (a conversation's name, a machine's, a channel account's label, «the relay»,
//     «VibeSpace» for a store's own read), never a bare id (`actorName`) — with its VERBS (what it was refused:
//     `vibespace-api conversations.rename`, `device link`, `the accounts store`), its first and last refusal, how many;
//   · KEYED BY THE LOCK EPOCH (the engine's `epoch`, bumped at every unlock and lock): a note from another epoch starts the
//     list afresh, and the unlock clears it;
//   · BOUNDED: ≤ 50 actors × ≤ 8 verbs each; the rest a count (`more` = waiters past the list, `moreVerbs` = kinds past a row's
//     table — each counted ONCE, B-627b follow r6835 (1));
//   · `fresh` = the note changed what the owner reads (a new actor, a new verb, the first refusal past a bound) — the hub
//     refreshes its one item only then, so a door that refuses every second refreshes nothing.
// B-627b (主开发 r6522 / r6629, THE FLAT FORM — the owner reads Chinese and met «VibeSpace (a website login)» inside a translated
// sentence): the item is LINES OF ONE LEVEL — a head line, then ONE LINE A WAITER, each the word of its KIND OF WAIT (WAITS below,
// one row a kind the lock can hold), its params STRINGS only (the waiter's name, the thing's name) — the For-you store's law word for
// word (a word's params are strings and numbers): every drawer, an older page in a tab too, draws it. At most WAIT_LINES_MAX waiter
// lines, then one «…and N more». A kind this table does not know is drawn by ONE honest word. What an AGENT is answered (AGENT_WORDS /
// agentWords) is unchanged; actorName stays the doors' string for their other words.
// PURE: imports nothing (scripts/test-architecture.mjs PURE set).

const MAX_ACTORS = 50;
const MAX_VERBS = 8;
const COUNTED_MAX = 1000;   // B-627b follow (r6835 (1)): the pairs past a bound counted once each — at most this many remembered
const NAME_MAX = 80;
const VERB_MAX = 80;
const HUB = 'VibeSpace';  // the hub itself — a store's own key read, a sealed file
/** An id is never a name: a uuid, a prefixed id (sess- host- dial- …), a backend:id session key, a long hex run. */
const ID_SHAPED = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?:sess|host|dial|webui|job|pf|ak|ut|g|c|T)-[\w-]{3,}|(?:claude|codex|opencode|antigravity|shell|gemini|webui|session|group):[\w.-]+|[0-9a-f]{12,})$/i;
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words each key with t() — zh + ja in src/lib/i18n-*.js

// ── B-627b: THE KINDS OF WAIT (a census: every door's blocked call passes one of these — scripts/test-vault-blocked-words.mjs) ──
// `cls` = who waits; `named` = the line with the waiter's name ({who}); `anon` = without it; {thing} = the thing's name where the kind
// has one (a file's, a machine's). The hub's and the relay's lines name themselves (no {who}).
const WAITS = Object.freeze({
  'store-accounts': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the accounts store') },
  'store-mounts': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the mounts store') },
  'store-integrations': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the integrations store') },
  'store-channels': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the channels store') },
  'store-app-secrets': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the app secrets store') },
  'store-passkeys': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the passkeys store') },
  'store-other': { cls: 'hub', anon: i18nKey('VibeSpace waits to open the store {thing}'), thing: true },
  'secret-host': { cls: 'hub', anon: i18nKey('VibeSpace waits to read a device link token') },
  'secret-apikey': { cls: 'hub', anon: i18nKey('VibeSpace waits to read an automation key') },
  'sealed-file': { cls: 'hub', anon: i18nKey('VibeSpace waits to read the sealed file {thing}'), thing: true },
  'secret-keyfile': { cls: 'hub', anon: i18nKey('VibeSpace waits to read a stored file') },
  'secret-agent': { cls: 'hub', anon: i18nKey('VibeSpace waits to read an agent secret') },
  'secret-secret': { cls: 'hub', anon: i18nKey('VibeSpace waits to read a stored password or key') },
  'secret-weblogin': { cls: 'hub', anon: i18nKey('VibeSpace waits to read a website login') },
  'secret-provider': { cls: 'hub', anon: i18nKey("VibeSpace waits to read a model provider's key") },
  'secret-other': { cls: 'hub', anon: i18nKey('VibeSpace waits to read the stored secret {thing}'), thing: true },
  'relay-token': { cls: 'relay', anon: i18nKey('The relay waits to set its token') },
  'relay-start': { cls: 'relay', anon: i18nKey('The relay waits to start') },
  'relay-publish': { cls: 'relay', anon: i18nKey('The relay waits to publish a public URL') },
  link: { cls: 'conversation', named: i18nKey('Conversation “{who}” waits for its link to {thing}'), anon: i18nKey('A conversation waits for its link to {thing}'), thing: true },
  'link-any': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits for its link to a paired machine'), anon: i18nKey('A conversation waits for its link to a paired machine') },
  api: { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to use an automation key'), anon: i18nKey('A conversation waits to use an automation key') },   // no CLI command, no verb id in a visible word (test-plain-words)
  'vault-request': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to ask you for a value'), anon: i18nKey('A conversation waits to ask you for a value') },
  'web-login': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to sign in to {thing} with a stored web login'), anon: i18nKey('A conversation waits to sign in to {thing} with a stored web login'), thing: true },   // B-627b follow 2: src/server/browser-logins.js (the site's host)
  'web-login-any': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to sign in to a website with a stored web login'), anon: i18nKey('A conversation waits to sign in to a website with a stored web login') },
  'vault-run': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to run a command with its secrets'), anon: i18nKey('A conversation waits to run a command with its secrets') },
  'team-share': { cls: 'conversation', named: i18nKey('Conversation “{who}” waits to change who in its team may use what is in the vault'), anon: i18nKey('A conversation waits to change who in its team may use what is in the vault') },   // row B-5418
  'device-link': { cls: 'machine', named: i18nKey('Machine “{who}” waits for its device link'), anon: i18nKey('A paired machine waits for its device link') },
  'channel-signin': { cls: 'channel', named: i18nKey('Channel account “{who}” waits to sign in'), anon: i18nKey('A channel account waits to sign in') },
  'job-start': { cls: 'job', named: i18nKey('Background job “{who}” waits to start'), anon: i18nKey('A background job waits to start') },
});
/** THE HONEST WORD for a kind the table does not know (a door that passed its own words): the waiter's name, never its English. */
const UNKNOWN = Object.freeze({ named: i18nKey('“{who}” waits on the vault'), anon: i18nKey('Something waits on the vault') });
const WAIT_LINES_MAX = 8;   // waiter lines on the item, then ONE «…and N more» line
/** A door's WHAT: the kind of wait (a WAITS key) and the thing's name (a string, or none). */
const wait = (kind, thing = null) => { const t = clean(thing, 80); return t ? { wait: String(kind), thing: t } : { wait: String(kind) }; };
/** A door's WHO: a NAME a person reads, or null (the line then says the kind's own words) — an empty or id-shaped name never stands. */
function actorOf(name) { const s = clean(name, NAME_MAX); return s && !ID_SHAPED.test(s) ? s : null; }
const STORE_KINDS = Object.freeze({ accounts: 'store-accounts', mounts: 'store-mounts', integrations: 'store-integrations', channels: 'store-channels', 'app-secrets': 'store-app-secrets', passkeys: 'store-passkeys' });
/** WHAT, the hub's own key read of a store (src/server/vault-engine.js STORE_KEYS' `store`). */
const storeWait = (store) => (STORE_KINDS[store] ? wait(STORE_KINDS[store]) : wait('store-other', store));
/** WHAT, the hub's own read of an entry, by its kind — a machine's / a key's id is never the words. */
function secretWait(name) {
  const n = String(name), kind = n.split(':')[0];
  const by = { host: 'secret-host', apikey: 'secret-apikey', keyfile: 'secret-keyfile', agent: 'secret-agent', secret: 'secret-secret', 'web-login': 'secret-weblogin', provider: 'secret-provider' };
  return kind === 'file' ? wait('sealed-file', n.slice(5)) : by[kind] ? wait(by[kind]) : wait('secret-other', n);
}
const isWait = (v) => !!v && typeof v === 'object' && typeof v.wait === 'string';
const clsOf = (verb) => (isWait(verb) && WAITS[verb.wait] ? WAITS[verb.wait].cls : 'unknown');
/** ONE waiter line — a flat word, its params strings only. */
function lineOf(actor, verb) {
  const row = isWait(verb) ? WAITS[verb.wait] : null;
  const thing = row && row.thing && isWait(verb) && verb.thing ? { thing: verb.thing } : {};
  if (row && row.thing && !thing.thing) return actor ? { key: UNKNOWN.named, params: { who: actor } } : { key: UNKNOWN.anon };   // a kind that needs its thing and lost it: the honest word
  if (row && (row.cls === 'hub' || row.cls === 'relay' || !actor)) return { key: row.anon, ...(thing.thing ? { params: thing } : {}) };
  if (row) return { key: row.named, params: { who: actor, ...thing } };
  return actor ? { key: UNKNOWN.named, params: { who: actor } } : { key: UNKNOWN.anon };
}
/** THE ONE ENGLISH FILLER: a line as the English page draws it (the item's plain `detail` record). */
const english = (l) => String((l && l.key) || '').replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m));
/** A NAME a person reads, or `fallback` — an empty or id-shaped string never stands for a name. */
function actorName(name, fallback = 'a conversation') {
  const s = clean(name, NAME_MAX);
  return s && !ID_SHAPED.test(s) ? s : fallback;
}

/** THE WORDS TOWARD AN AGENT (every agent-facing `vault_locked` refusal — the automation door, the vault doors, a channel's
 *  sign-in, the CLIs and the manuals): the owner already knows; the agent never asks. The code stays `vault_locked`. */
const TOLD = 'the user has already been told (their tray names what is waiting on it) — do not ask them to unlock it or for its password: wait, or do other work, and try again later';   // B-7960 b: "their tray" — never a label or a place this PURE file cannot know (vibespace-vault prints the hub's words)
const AGENT_WORDS = `the vault is locked — a person unlocks it on this instance's page; ${TOLD}`;   // lane vault-manual-and-lock: where, too
/** `what` = what waits (`every automation waits until the user unlocks it on this instance's page`). */
const agentWords = (what) => (what ? `the vault is locked — ${what}; ${TOLD}` : AGENT_WORDS);

function createBlocked() {
  let epoch = null;
  const rows = new Map();   // actor → { actor, verbs, moreVerbs, first, last, n }
  // B-627b follow (主开发 r6835 (1)): «…and at least N more» MUST BE TRUE — a waiter past a bound (an actor past the list, a kind past
  // a row's table) is counted ONCE, by its pair, however often it is refused again; a bounded set (COUNTED_MAX): once full, nothing
  // more is counted, so N stays a lower bound
  const counted = new Set();
  let more = 0, refusals = 0;
  const reset = (e) => { rows.clear(); counted.clear(); more = 0; refusals = 0; epoch = e; };
  const firstPast = (key) => { if (counted.has(key) || counted.size >= COUNTED_MAX) return false; counted.add(key); return true; };
  /** One refusal. → { fresh, count } (`fresh` = what the owner reads changed). */
  function note({ actor, verb, at = 0, epoch: e = null } = {}) {
    if (e !== epoch) reset(e);
    const a = actorOf(actor);   // B-627b: a name, or null (the line says the kind's own words)
    const v = isWait(verb) ? wait(clean(verb.wait, 40), verb.thing) : (clean(verb, VERB_MAX) || 'a stored credential');
    const id = a || `(${clsOf(v)})`, kv = JSON.stringify(v);
    const t = Number(at) || 0;
    refusals++;
    let row = rows.get(id), fresh = false;
    if (!row) {
      if (rows.size >= MAX_ACTORS) { const first = firstPast(`${id}\n${kv}`); if (first) more++; return { fresh: first && more === 1, count: rows.size }; }
      row = { actor: a, cls: clsOf(v), verbs: [], moreVerbs: 0, first: t, last: t, n: 0 };
      rows.set(id, row);
      fresh = true;
    }
    row.n++; row.last = Math.max(row.last, t);
    if (!row.verbs.some((x) => JSON.stringify(x) === kv)) {
      if (row.verbs.length < MAX_VERBS) { row.verbs.push(v); fresh = true; } else if (firstPast(`${id}\n${kv}`)) { row.moreVerbs++; if (row.moreVerbs === 1) fresh = true; }
    }
    return { fresh, count: rows.size };
  }
  /** → { epoch, count (actors), refusals, more, actors: [{ actor, verbs, moreVerbs, first, last, n }] } — in the order they
   *  were first refused. */
  function summary() {
    return { epoch, count: rows.size, refusals, more, actors: [...rows.values()].map((r) => ({ ...r, verbs: [...r.verbs] })) };
  }
  return { note, summary, count: () => rows.size, clear: () => reset(null) };
}

/** B-627b (r6629): the one item's LINES from a summary — ONE LINE A WAITER (an actor × its kind of wait), each a flat word, the named
 *  callers first and VibeSpace's own reads last, at most WAIT_LINES_MAX; `more` = the waiters past them (a verb past a row's table and
 *  an actor past the list count one each: `plus` then says «at least»). */
function itemWords(s) {
  const all = (s && Array.isArray(s.actors) ? s.actors : []).slice();
  all.sort((x, y) => (x.actor === HUB) - (y.actor === HUB));   // stable: the named callers first, VibeSpace's own reads last
  const pairs = all.flatMap((r) => r.verbs.map((v) => lineOf(r.actor, v)));
  const uncounted = all.reduce((n, r) => n + (r.moreVerbs || 0), 0) + ((s && s.more) || 0);
  return { lines: pairs.slice(0, WAIT_LINES_MAX), more: Math.max(0, pairs.length - WAIT_LINES_MAX) + uncounted, plus: uncounted > 0 };
}

module.exports = { createBlocked, actorName, itemWords, agentWords, AGENT_WORDS, TOLD, HUB, MAX_ACTORS, MAX_VERBS, ID_SHAPED,
  WAITS, UNKNOWN, WAIT_LINES_MAX, wait, actorOf, storeWait, secretWait, lineOf, english, STORE_KINDS, COUNTED_MAX };   // B-627b
