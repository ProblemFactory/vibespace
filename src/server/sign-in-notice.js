'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856; the cure round r6943) — ORCH: the hub's half of the SIGN-IN NOTICE. A Claude Code
// conversation's tool call would put the bytes of one of its user's SSH private keys into the conversation, or names one in a
// command (the PreToolUse hook's PURE match, src/ssh-key-notice.js — run IN the hook: this module receives a kind, a path word and
// an act only, never the command's text, never a byte). The hub answers AT ONCE (the hook cannot wait for a person):
//   - a GRANTS ROW admits {door 'sign-in-place', resource <kind>} for the conversation (the owner's «Always», in the grant model's
//     ONE spelling of a conversation — judged with every key the conversation answers to) ⇒ pass, nothing filed;
//   - an Allow-once pass waits for this conversation × kind, within its card's own time ⇒ pass, and it is spent;
//   - the owner said no within the hour ⇒ deny with the «said no» words, no new card;
//   - else ⇒ DENY with the lawful road, and FILE or JOIN the owner's card (one open card a conversation × kind; a try while it is
//     open joins it and counts). A card that cannot be filed ⇒ PASS (the notice never stops a step it cannot ask about).
// THE CARD (For you, answered where it appears — the tray and the conversation's chat card; the decide route is the person's alone):
//   once ⇒ one pass in memory, spent by the conversation's next try, ended with the card's own time (nothing is sent to the agent
//   now: no billed turn); always ⇒ the conversation JOINS the door's grants row through the store's ONE writer — DRAWN in the
//   conversation's «What it may use» (src/server/may-use.js) with its Take back (revoke, the same writer), ended at the next call;
//   deny ⇒ the card closes, the conversation's tries are refused with no new card for SAID_NO_MS. After a restart of the hub an
//   open card whose ask was lost is SETTLED with its own words (end 'restarted') — at create, at its press, and before a new card
//   of the same conversation × kind is filed. Nothing else is stored; nothing here reads a file, starts a turn or runs on a timer.
// THE OWNER's FRAME: this guards against an ACCIDENT seen in the tool call's own words — it is not a lock. Hub down ⇒ the hook passes.
// B-1bdf UNIT 2a (主开发 r9179, lane card-door-in-chat): A PAIRED MACHINE's conversation (Linux, macOS) is judged by the same law — the
// plan each road sends it carries the hook (src/server/harness-config-sync.js), the hook posts through that conversation's own tunnel;
// the card and the deny words name the machine (its name, never its address). The vault's road is not on a paired machine yet (its
// doors answer device_road_later, src/vault-run.js), so a paired conversation's deny words are its OWN: held, your user is asked,
// do not read the key, wait for the reply — no vault verb. Allow once and Always pass the step as on this machine.
const crypto = require('crypto');
const TRAIL = require('./trail.js');   // the book of decisions: which card it answered
const { landing } = require('./grants-store.js');   // B-574d: a card closed behind its grant's landing

const ACTION_TYPE = 'sign-in-ask';
const DOOR = 'sign-in-place';
// B-1bdf U3a (主开发 r9454 / r9458): THE OTHER STORES — `store` names it on the card (a name, never translated); `tool` the printing
// commands' own program; `use` how a command uses a file of it from the vault without it being read (the store's own variable, from
// its tool's page); `recipe` what to run instead of a whole read (the cluster config: kubectl's own non-raw view). ONE door, a
// resource a store: an «Always» for one never covers another; the ssh kind keeps its words and its grants exactly
const KINDS = Object.freeze({
  ssh: Object.freeze({ what: 'an SSH key' }),
  aws: Object.freeze({ store: 'AWS', what: 'an AWS credential', tool: 'aws', use: "AWS_SHARED_CREDENTIALS_FILE='$VAULT_FILE{CRED}' aws …" }),
  gcloud: Object.freeze({ store: 'Google Cloud', what: 'a Google Cloud credential', tool: 'gcloud', use: "GOOGLE_APPLICATION_CREDENTIALS='$VAULT_FILE{CRED}' <the program>" }),
  azure: Object.freeze({ store: 'Azure', what: 'an Azure sign-in cache', tool: 'az', use: null, token: 'az account get-access-token' }),
  kube: Object.freeze({ store: 'Kubernetes', what: 'a Kubernetes credential', tool: 'kubectl', use: "KUBECONFIG='$VAULT_FILE{CRED}' kubectl …", recipe: 'kubectl config view' }),
  registry: Object.freeze({ store: 'Docker or Podman', what: 'a container registry credential', tool: null, use: "REGISTRY_AUTH_FILE='$VAULT_FILE{CRED}' podman …" }),
  gh: Object.freeze({ store: 'GitHub CLI', what: 'a GitHub CLI token', tool: 'gh', use: null, token: 'gh auth token' }),
  // U3b (主开发 r9458): the rest of the table. `use`: the tool's own option or variable that names its file (its page); `self`: a store
  // whose own program uses the credential without it being read (no file of its own to hand over) — the words teach running it
  netrc: Object.freeze({ store: '.netrc', what: 'a .netrc login', tool: 'curl', use: "curl --netrc-file '$VAULT_FILE{CRED}' …" }),
  git: Object.freeze({ store: 'Git', what: 'a Git credential', tool: 'git', use: "git -c credential.helper='store --file=$VAULT_FILE{CRED}' …" }),
  npm: Object.freeze({ store: 'npm', what: 'an npm token', tool: 'npm', use: "npm --userconfig '$VAULT_FILE{CRED}' …" }),
  pypi: Object.freeze({ store: 'PyPI', what: 'a PyPI password', tool: 'twine', use: "twine upload --config-file '$VAULT_FILE{CRED}' …" }),
  gpg: Object.freeze({ store: 'GnuPG', what: 'a GnuPG secret key', tool: 'gpg', use: null, self: 'gpg --sign, gpg --decrypt' }),
  cargo: Object.freeze({ store: 'Cargo', what: 'a Cargo registry token', tool: 'cargo', use: null, self: 'cargo publish' }),
  terraform: Object.freeze({ store: 'Terraform', what: 'a Terraform API token', tool: 'terraform', use: null, self: 'terraform plan, terraform apply' }),
});
/** r9522: a kind by an OWN property only — never Object.prototype's (a body naming «constructor» or «__proto__» is no kind) */
const kindOf = (kind) => (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(KINDS, kind) ? KINDS[kind] : null);
/** U3b: the page's NAME of a store's «Always» row — the store's own words (KINDS store; ssh: SSH), never its id; an id this hub does
 *  not know is said as it stands, bounded. PURE */
const storeNameOf = (kind) => (kind === 'ssh' ? 'SSH' : kindOf(kind) ? kindOf(kind).store : String(kind == null ? '' : kind).slice(0, 40));
/** U3a: the hook's file word fits its kind — an ssh key under ~/.ssh/; a store's path (~/…, /…, a variable as written, a drive), or,
 *  for a printing command, that store's own program's words (from the matcher's table) */
function fileFits(kind, file, act) {
  if (typeof file !== 'string' || !file) return false;
  if (kind === 'ssh') return file.startsWith('~/.ssh/');
  const K = kindOf(kind);
  if (!K) return false;
  if (act === 'print') return !!K.tool && file.startsWith(K.tool + ' ');
  return /^(~\/|\/|\$|[a-zA-Z]:\/)/.test(file);
}
const SAID_NO_MS = 60 * 60 * 1000;
const CARD_TTL_MS = 24 * 60 * 60 * 1000;   // the card stays answerable a day; an Allow once ends with it; the next try asks again after
const ACTS = Object.freeze(['read', 'name', 'print']);   // U3a: 'print' — a store tool's command whose output is its private part

/** THE AGENT's WORDS — the hook's deny reason (English: agent-facing text). Every verb and flag is the vault CLI's own (a leg holds
 *  them against data/bin/vibespace-vault's usage text). act 'read' = the tool reads the file; act 'name' = a command NAMES it and
 *  VibeSpace cannot tell whether it reads it. `machine` (unit 2a): a PAIRED machine's name — its words name it and teach no vault verb
 *  (the vault's road is not there yet: device_road_later). */
function denyWords({ file, noticeId, saidNo = false, act = 'name', machine = null, kind = 'ssh', tool = '' }) {
  if (kind !== 'ssh' && kindOf(kind)) return storeWords({ file, noticeId, saidNo, act, machine, K: kindOf(kind), shell: tool });
  const on = machine ? ` on ${machine}` : '';
  const what = act === 'read' ? `it reads ${file}, a key in your user's ~/.ssh${on}` : `it names ${file}, a key in your user's ~/.ssh${on} (VibeSpace cannot tell whether the command reads it)`;
  const head = saidNo
    ? `VibeSpace held this step: ${what} (notice ${noticeId}), and your user said no.`
    : `VibeSpace held this step: ${what} (notice ${noticeId}). Your user has been asked.`;
  if (machine) return saidNo
    ? `${head} Do not read the key. VibeSpace's vault, which uses a key for a command without it being read, does not reach ${machine} yet.`
    : `${head} Do not read the key. VibeSpace's vault, which uses a key for a command without it being read, does not reach ${machine} yet: wait for your user's reply — once it is allowed, the same step runs when you try it again.`;
  return `${head} Do not read the key. To USE an SSH key without seeing it: ask for it once into the vault — vibespace-vault request "<what>" --purpose "<why>" --kind file — then run with it: vibespace-vault run --file KEY=vault://… -- ssh -i '$VAULT_FILE{KEY}' … (ssh, scp, git, rsync, ssh-add and ssh-keygen using a key are never held). The key never enters this conversation.`;
}
/** U3a: THE AGENT's WORDS for another store — each teaches the RECIPE, never the refusal alone (the owner's rule): a printing command's
 *  output captured in the same line; the cluster config read through kubectl's own non-raw view; a file used from the vault through the
 *  store's own variable (its tool's page); on a paired machine the vault does not reach — wait */
function storeWords({ file, noticeId, saidNo, act, machine, K, shell = '' }) {
  // r9522 (1): the recipe is said in the shell that ran — PowerShell captures by assignment, Bash by substitution
  const capture = (cmd) => (shell === 'PowerShell' ? `$x = (${cmd})` : `X=$(${cmd})`);
  const on = machine ? ` on ${machine}` : '';
  const what = act === 'print' ? `it prints ${K.what}${on} into the conversation (${file})` : act === 'read' ? `it reads ${file}, ${K.what}${on}` : `it names ${file}, ${K.what}${on} (VibeSpace cannot tell whether the command reads it)`;
  const head = saidNo ? `VibeSpace held this step: ${what} (notice ${noticeId}), and your user said no.` : `VibeSpace held this step: ${what} (notice ${noticeId}). Your user has been asked.`;
  const wait = saidNo ? '' : ' Or wait for your user\'s reply — once it is allowed, the same step runs when you try it again.';
  if (K.recipe) return `${head} Do not read the whole file: to read the cluster settings without the credential, run ${K.recipe} (without --raw).${wait}`;
  if (act === 'print') return `${head} Do not print it: to hand it to a command, capture it in the same line — ${capture(file)} — so it never lands in the conversation.${wait}`;
  if (!K.use && K.token) return `${head} Do not read it: to hand its token to a command, capture it in the same line — ${capture(K.token)} — so it never lands in the conversation.${wait}`;   // r9522: Azure, GitHub CLI
  if (!K.use && K.self) return `${head} Do not read it: ${K.tool} uses it itself without it being read — run ${K.tool} for the step that needs it (${K.self}).${wait}`;   // U3b: GnuPG, Cargo, Terraform
  if (machine || !K.use) return `${head} Do not read it.${machine ? ` VibeSpace's vault does not reach ${machine} yet.` : ''}${wait}`;
  return `${head} Do not read it. To USE it without seeing it: ask for it once into the vault — vibespace-vault request "<what>" --purpose "<why>" --kind file — then run with it: vibespace-vault run --file CRED=vault://… -- ${K.use}${wait}`;
}
/** the card's sentence for an act (an i18n key + its English); `paired` (unit 2a): the sentence that names the machine. A DASH, never a
 *  colon, after the kind's name (unit 2a's follow, 主开发 r9243 (3)): the For-you store belts an agent-origin item's stored English text
 *  in message mode (src/user-todos.js → src/agent-output-belt.js), and «key: <file>» read as a credential word's value — the stored
 *  text lost the file word while the page drew it whole from the params; the belt is not touched */
// U3a: another store's card — the same words with the store named ({store}: a name, never translated)
const STORE_CARD = Object.freeze({
  read: '{who} tried to read a credential of {store} — {file}', name: '{who} ran a command that names a credential of {store} — {file}', print: '{who} ran a command that prints a credential of {store} — {file}',
  readPaired: '{who} on {machine} tried to read a credential of {store} — {file}', namePaired: '{who} on {machine} ran a command that names a credential of {store} — {file}', printPaired: '{who} on {machine} ran a command that prints a credential of {store} — {file}',
});
const cardTextOf = (act, paired, kind) => (kind && kind !== 'ssh' && kindOf(kind) ? STORE_CARD[(act === 'read' || act === 'print' ? act : 'name') + (paired ? 'Paired' : '')] : cardText(act === 'print' ? 'name' : act, paired));
const cardText = (act, paired = false) => (paired
  ? (act === 'read' ? '{who} on {machine} tried to read an SSH key — {file}' : '{who} on {machine} ran a command that names an SSH key — {file}')
  : (act === 'read' ? '{who} tried to read an SSH key — {file}' : '{who} ran a command that names an SSH key — {file}'));
/** the card's «Seen» sentence (an i18n key + its English): on a paired machine the vault's road is not there — the agent waits */
const SEEN = 'Seen: {tool}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).';
const SEEN_PAIRED = 'Seen: {tool}. The step did not run. The vault does not reach that machine yet — the agent was told to wait for your answer.';
// U3a: the «Seen» sentences of the other stores — each names the recipe the agent was taught
const SEEN_STORE = 'Seen: {tool}. The step did not run. The agent was told to use the vault instead (a credential stored there is used for a command without being read).';
const SEEN_KUBE = 'Seen: {tool}. The step did not run. The agent was told to read the cluster settings with kubectl config view (without --raw), which leaves the credential out.';
const SEEN_PRINT = 'Seen: {tool}. The step did not run. The agent was told to capture what the command prints in the same line, so it never lands in the conversation.';
// U3b: a store whose own program uses the credential (GnuPG, Cargo, Terraform)
const SEEN_SELF = 'Seen: {tool}. The step did not run. The agent was told to run the store\'s own program for that step instead, which uses the credential without reading it out.';
const seenOf = (kind, act, paired) => (kind === 'ssh' || !kindOf(kind) ? (paired ? SEEN_PAIRED : SEEN) : kindOf(kind).recipe ? SEEN_KUBE : act === 'print' ? SEEN_PRINT : kindOf(kind).self ? SEEN_SELF : paired ? SEEN_PAIRED : SEEN_STORE);
const PAIRED_ANY = 'a paired machine';   // a paired conversation whose machine has no name this hub can say (never its address)
/** a hosts row → the machine's NAME the card and the words may say, or null (unit 2a's follow, r9243 (6)): never its address — an ssh
 *  row with no name given takes its host as its name (src/hosts.js add: `name || host`), a dial row its device id; such a name is no
 *  name, and the card says «a paired machine». PURE */
function machineNameOf(h) {
  if (!h || typeof h.name !== 'string') return null;
  const n = h.name.trim();
  if (!n || n === String(h.host == null ? '' : h.host).trim() || n === String(h.deviceId == null ? '' : h.deviceId) || n === String(h.id == null ? '' : h.id)) return null;
  return n.slice(0, 60);
}
/** a paired conversation started with Integration OFF: no hook and no sign-in reach it — the hub knows it at the spawn (r9243 (4)) */
const INTEGRATION_OFF_WHY = 'Integration is off for this conversation: no hook and no sign-in reach it';
/** THE REGISTER's OWN BOUND (r9243 (1)): its failure or its silence costs the notice («Not on there», its words), never the conversation
 *  its sign-in — the roads' token assign waits on nothing it does */
const REGISTER_BOUND_MS = 12000;
/** B-1bdf unit 2a: the REGISTER's receipts from a paired machine (the CFG| lines src/harness-config.js applyConfigPlan prints, parsed by
 *  parseReceiptLines) → is the notice's hook there: { on: true } ONLY when the claude settings file's hooks row reads applied or
 *  unchanged (the plan it applied carries the PreToolUse entry, so either means our group stands); else { on: false, why } — a row in
 *  another state by its reason, the helper's whole-run failure by its words, no row at all by name. Never «on» without its receipt. PURE */
// unit 2a's follow (r9243 (2)): «ON» ONLY FROM A RECEIPT THAT NAMES THE LOCAL HOOKS — the hooks row alone reads applied for a plan
// the machine could not read too (the register then applies its embedded DEFAULT_PLAN, no PreToolUse entry); the register prints one
// LOCALHOOKS|<harness>|<state>|<events> line a file whose APPLIED plan carries local hooks and whose hooks row landed
function landedOf(receipts, { harness = 'claude', local = [] } = {}) {
  const rs = Array.isArray(receipts) ? receipts : [];
  const row = rs.find((x) => x && x.harness === harness && x.key === 'hooks');
  if (row && (row.state === 'applied' || row.state === 'unchanged')) {
    const named = (Array.isArray(local) ? local : []).some((l) => l && l.harness === harness && (l.state === 'applied' || l.state === 'unchanged') && String(l.events || '').split(',').includes('PreToolUse'));
    return named ? { on: true, why: null } : { on: false, why: 'the register applied a plan without the notice\'s hook (the plan it was sent could not be read there: its own default ran)' };
  }
  const cut = (x) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').slice(0, 200);
  if (row) return { on: false, why: cut(row.reason || row.state) || 'not registered' };
  const whole = rs.find((x) => x && !x.harness);
  return { on: false, why: whole ? cut(whole.reason || whole.state) : 'no receipt — the register did not run there' };
}
/** the register's LOCALHOOKS lines (r9243 (2)) → [{ harness, state, events }] */
const localsOf = (text) => String(text == null ? '' : text).split('\n').map((l) => l.trim().split('|')).filter((p) => p[0] === 'LOCALHOOKS' && p.length >= 4).map((p) => ({ harness: p[1], state: p[2], events: p[3] }));
/** the register run's STDOUT (its CFG| and LOCALHOOKS lines among whatever else the shell printed) → the session's `_noticeThere` record */
const thereOf = (stdout) => { const t = String(stdout == null ? '' : stdout); return landedOf(require('../harness-config.js').parseReceiptLines(t), { local: localsOf(t) }); };
/** the register run, BOUNDED (r9243 (1)): `run` → a promise of its stdout (or a {stdout} answer); answered within `ms` whatever it
 *  does — its answer read by thereOf, its failure and its silence «off» with their words (the one timer here, cleared at the answer) */
function registerBounded(run, ms = REGISTER_BOUND_MS) {
  let timer = null;
  const late = new Promise((resolve) => { timer = setTimeout(() => resolve({ on: false, why: `the register did not answer within ${Math.round(ms / 100) / 10} s` }), ms); if (timer && timer.unref) timer.unref(); });
  let p;
  try { p = Promise.resolve(run()); } catch (e) { p = Promise.reject(e); }
  const done = p.then((r) => thereOf(r && typeof r === 'object' && !Buffer.isBuffer(r) ? r.stdout : r), (e) => ({ on: false, why: `the register's run failed (${String((e && (e.code || e.message)) || e).slice(0, 80)})` }));
  return Promise.race([done, late]).finally(() => clearTimeout(timer));
}

/**
 * create({ userTodos, grants, now, log, keyNow })
 *   userTodos — the For-you store (add / get / setStatus / openItems)
 *   grants    — the grants store, or a getter of it (rowsFor, whoMayUse, set — its ONE writer)
 *   keyNow    — (a conversation key) → the conversation's LASTING key now (its conversation id) | null — the wiring's, over the
 *               live sessions: an «Always» is written under the id the conversation keeps (r7031 (3))
 */
function create({ userTodos = null, grants = null, now = Date.now, log = () => { }, keyNow = null } = {}) {
  const GM = require('../grant-model.js');
  const G = () => { try { return typeof grants === 'function' ? grants() : grants; } catch { return null; } };
  const open = new Map();     // `${conversationKey}\n${kind}` → { askId, noticeId, todoId, count, file, tool, act, sessionKey, conversationKey, who, kind, at }
  const byAsk = new Map();    // askId → the open record
  const once = new Map();     // `${conversationKey}\n${kind}` → until (the card's own end) — one pass, spent by the next try
  const saidNo = new Map();   // `${conversationKey}\n${kind}` → { until, noticeId }
  const rekeyRefused = new Set();   // `${kind}\n${from}` — a re-key the store refused, said ONCE (it is tried again at each later call)
  const pairOf = (conversationKey, kind) => `${conversationKey}\n${kind}`;
  const keysOf = (caller) => [...new Set([caller.conversationKey, ...(Array.isArray(caller.conversationKeys) ? caller.conversationKeys : [])].filter((k) => typeof k === 'string' && k))];
  const alwaysFor = (caller, kind) => {
    const g = G();
    if (!g || typeof g.rowsFor !== 'function') return false;
    let v;
    try { v = GM.admits(g.rowsFor(DOOR, kind), { conversationKeys: keysOf(caller), forkOf: caller.forkOf || null }); } catch { return false; }
    if (!v || v.ok !== true || (caller.nobody && v.entry && v.entry.kind !== 'conversation')) return false;   // (row B-0848: a window that is nobody: by an answer for this very window alone)
    // a row written under the conversation's webui key (before it had its lasting id) is RE-KEYED to that id now — so the person
    // still sees and takes it back once this conversation is no longer live (r7031 (3))
    if (v.entry && v.entry.kind === 'conversation' && /^webui:/.test(String(v.entry.key)) && !/^webui:/.test(caller.conversationKey)) rekey(g, kind, String(v.entry.key), caller.conversationKey);
    return true;
  };
  /** the one writer, once: a conversation principal's webui key → its lasting id */
  function rekey(g, kind, from, to) {
    try {
      const was = typeof g.whoMayUse === 'function' ? g.whoMayUse(DOOR, kind) : null;
      if (!was || !Array.isArray(was.to)) return;
      const named = (p, key) => !!p && p.kind === 'conversation' && String(p.key) === key;
      // nobody's giving, and no act of the request it runs in: the row goes by the id as at a changed one, so one bad write does not lose it (src/server/grants-store.js moveConversation). An id that has an «Always» of its own keeps that one
      const r = was.to.some((p) => named(p, to)) ? g.answering(() => g.set(DOOR, kind, { to: was.to.filter((p) => !named(p, from)), except: was.except || [] }, 'sign-in-notice')).value : g.moveConversation(from, to, 'sign-in-notice', { only: { door: DOOR, resource: kind } });
      for (const q of byAsk.values()) if (q.going && q.kind === kind && q.going.keys.has(from)) q.going.keys.add(to);   // (one that is on its way under the earlier name: a «no» meanwhile takes it back under this one)
      if (r && r.ok && (!Array.isArray(r.moved) || r.moved.length)) log(`[sign-in] an «Always» written before its conversation had its id now follows the id (${kind})`);
      else if (!rekeyRefused.has(`${kind}\n${from}`)) { rekeyRefused.add(`${kind}\n${from}`); log(`[sign-in] an «Always» written before its conversation had its id could not follow the id (${(r && r.code) || 'refused'}) — tried again at its next call`); }
    } catch { }
  }
  /** settle an open card whose ask this hub no longer holds (a restart lost it) — its own end word, never «that request is gone» */
  const settleLost = (pred) => {
    if (!userTodos || typeof userTodos.openItems !== 'function' || typeof userTodos.setStatus !== 'function') return 0;
    let n = 0;
    try {
      for (const it of userTodos.openItems() || []) {
        const a = it && it.action;
        if (!a || a.type !== ACTION_TYPE || byAsk.has(String(a.askId || '')) || !pred(it)) continue;
        try { userTodos.setStatus(it.id, 'done', 'restarted'); n++; } catch { }
      }
    } catch { }
    if (n) log(`[sign-in] ${n} open card(s) of an ask the hub no longer holds settled («VibeSpace restarted»)`);
    return n;
  };
  settleLost(() => true);   // at create: every open card is of an ask a previous hub held

  /** The hook's ask → { decision: 'pass' | 'deny', reason?, noticeId? }.
   *  `caller` = { conversationKey, conversationKeys, sessionKey (the For-you item's key), name, remote }. */
  function verdict(caller, { tool, kind, file, act } = {}) {
    if (!caller || !caller.conversationKey) return { decision: 'pass' };   // no conversation: nothing to ask about
    // unit 2a: a paired machine's conversation is judged by the same law; its card and words name the machine (its name, never its address)
    const machine = caller.remote ? (typeof caller.machine === 'string' && caller.machine ? caller.machine.slice(0, 60) : PAIRED_ANY) : null;
    // B-ae8c (主开发 r12279, unit 3): the JOURNAL says the machine by its id (the hosts row, else the dialed device) and the conversation
    // by its key (its conversation id, else webui:<id>) — the card and the refusal keep the names a person gave
    const machineId = caller.remote ? String(caller.hostId || caller.deviceId || PAIRED_ANY).slice(0, 80) : null;
    if (!kindOf(kind)) { log(`[sign-in] an unknown kind was asked (${String(kind).slice(0, 20).replace(/[^\w-]/g, '?')}) — the step passes`); return { decision: 'pass' }; }
    const how = ACTS.includes(act) ? (kind === 'ssh' && act === 'print' ? 'name' : act) : 'name';
    if (!fileFits(kind, file, how)) return { decision: 'pass' };
    // row B-f7b2: what was asked, allowed once or refused while the conversation had no id of its own stands under its page's name: the first of its names under which something stands, else the one it has now
    const ck = caller.conversationKey, pair = keysOf(caller).map((k) => pairOf(k, kind)).find((p) => open.has(p) || once.has(p) || saidNo.has(p)) || pairOf(ck, kind), t = now();
    if (alwaysFor(caller, kind)) return { decision: 'pass' };
    if (once.has(pair)) { const until = once.get(pair); once.delete(pair); if (until > t) { log(`[sign-in] ${ck}: an allow-once pass spent (${kind})`); return { decision: 'pass' }; } }
    const no = saidNo.get(pair);
    if (no && no.until > t) return { decision: 'deny', reason: denyWords({ file, noticeId: no.noticeId, saidNo: true, act: how, machine, kind, tool }), noticeId: no.noticeId };
    if (no) saidNo.delete(pair);
    let rec = open.get(pair);
    if (rec && userTodos && typeof userTodos.get === 'function') { const it = userTodos.get(rec.todoId); if (!it || it.status !== 'open') { open.delete(pair); byAsk.delete(rec.askId); rec = null; } }
    if (rec) { rec.count++; rec.file = file; rec.tool = String(tool || '').slice(0, 40); rec.act = how; return { decision: 'deny', reason: denyWords({ file, noticeId: rec.noticeId, act: how, machine, kind, tool }), noticeId: rec.noticeId }; }
    const sk = caller.sessionKey || ck;
    settleLost((it) => it.sessionKey === sk && it.action.kind === kind);   // a lost card of this conversation × kind: settled, never a second beside it
    const askId = crypto.randomBytes(16).toString('hex'), noticeId = `${kind}-${askId.slice(0, 8)}`;   // r9522: the notice names its kind (ssh-…, aws-…)
    const who = String(caller.name || ck).slice(0, 80);
    rec = { askId, noticeId, todoId: null, count: 1, file, tool: String(tool || '').slice(0, 40), act: how, sessionKey: sk, conversationKey: ck, who, kind, at: t, machine };
    if (!userTodos || typeof userTodos.add !== 'function') return { decision: 'pass' };
    try {
      const key = cardTextOf(how, !!machine, kind), seen = seenOf(kind, how, !!machine), store = (kindOf(kind) && kindOf(kind).store) || '';
      const it = userTodos.add(sk, {
        origin: 'agent', urgency: 'urgent', kind: 'action', by: 'agent', sessionName: who, expiresAt: t + CARD_TTL_MS,
        text: key.replace('{who}', () => who).replace('{machine}', () => machine || '').replace('{store}', () => store).replace('{file}', () => file),   // a function replacer: a name holding «$&» stays its own words
        detail: seen.replace('{tool}', () => rec.tool),   // r7117 (3): the title already names the file (and, unit 2a, the machine)
        i18n: { text: { key, params: { who, ...(machine ? { machine } : {}), file, ...(store ? { store } : {}) } }, detail: [{ key: seen, params: { tool: rec.tool } }] },
        action: { type: ACTION_TYPE, askId, kind, noticeId },
      });
      rec.todoId = it && it.id;
    } catch (e) { log(`[sign-in] ${ck}: the card could not be filed in For you (${e.message}) — the step passes`); return { decision: 'pass' }; }
    open.set(pairOf(ck, kind), rec); byAsk.set(askId, rec);
    log(`[sign-in] ${ck}${machineId ? ' on ' + machineId : ''}: ${kind === 'ssh' ? 'an ssh key' : `a ${kind} credential`} was named by ${rec.tool} — held, the owner asked (${noticeId})`);
    return { decision: 'deny', reason: denyWords({ file, noticeId, act: how, machine, kind, tool }), noticeId };
  }

  /** The owner's answer (the person's door only) → { ok, outcome } | { ok: false, code } */
  function answer(askId, choice, { by = 'owner' } = {}) {
    const rec = byAsk.get(String(askId || ''));
    if (!rec) {
      // a card of an ask this hub no longer holds (a restart): settled with its own words now — the press is answered by name
      const n = settleLost((it) => String(it.action.askId || '') === String(askId || ''));
      return { ok: false, code: n ? 'ask_restarted' : 'ask_unknown' };
    }
    if (!['once', 'always', 'deny'].includes(choice)) return { ok: false, code: 'bad_answer' };
    const pair = pairOf(rec.conversationKey, rec.kind);
    // B-574d: AN «ALWAYS» CLOSES ITS CARD ONCE IT IS ON THE DISK (src/server/grants-store.js landing; at once where nothing waits for the disk, else a promise). Not on disk: the store took it back, and the card stays open to press
    // again. While it is on its way the same press hears of the same landing, and a later word counts: «once» or «no» takes back what it wrote, and its landing finds the card closed
    if (rec.going && choice === 'always') return rec.going.answer;
    if (rec.going) rec.going.undo();
    if (choice === 'always') {
      const g = G();
      if (!g || typeof g.set !== 'function') return { ok: false, code: 'grants_unavailable' };
      // the resource's ONE row grows by this conversation, in the grant model's one spelling — never written over
      let lasting = rec.conversationKey;
      try { const k = typeof keyNow === 'function' ? keyNow(rec.conversationKey) : null; if (typeof k === 'string' && k) lasting = k; } catch { }
      const going = { off: false, keys: new Set([lasting, rec.conversationKey]), undo: () => { if (going.off) return; going.off = true; const r = revoke(rec.kind, [...going.keys], { by }); if (!r.ok) log(`[sign-in] an «Always» that was answered anew before it was on the disk could not be taken back (${r.code})`); } };
      const put = () => {
        try {
          const was = typeof g.whoMayUse === 'function' ? g.whoMayUse(DOOR, rec.kind) : { to: [], except: [] };
          const me = { kind: 'conversation', key: lasting }, mine = GM.principalKey(me);
          const to = [...(was.to || []).filter((p) => GM.principalKey(p) !== mine), me];
          return TRAIL.saying({ ask: rec.todoId, how: 'card' }, () => g.set(DOOR, rec.kind, { to, except: was.except || [] }, by));
        } catch (e) { return { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }
      };
      const then = () => { if (!going.off && (byAsk.get(rec.askId) !== rec || !stillOpen(rec))) going.undo(); return going.off ? { ok: false, code: 'ask_unknown' } : closed(rec, choice); };
      const word = (r) => (going.off ? { ok: false, code: 'ask_unknown' } : r && r.ok === true ? r : { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved', ...(r && r.half ? { grantHalf: r.half } : {}) });
      const out = landing(g, put, then);
      if (!out || typeof out.then !== 'function') return word(out);
      rec.going = going; going.answer = out.then(word).finally(() => { rec.going = null; }); return going.answer;
    }
    if (choice === 'once') once.set(pair, rec.at + CARD_TTL_MS);
    else saidNo.set(pair, { until: now() + SAID_NO_MS, noticeId: rec.noticeId });
    return closed(rec, choice);
  }
  /** is the card's item open yet, as far as For you can say */
  const stillOpen = (rec) => { if (!rec.todoId || !userTodos || typeof userTodos.get !== 'function' || userTodos.isHeldUnread?.()) return true; const it = userTodos.get(rec.todoId); return !!it && it.status === 'open'; };
  /** an answer that stands closes its card → what the person hears */
  function closed(rec, choice) {
    open.delete(pairOf(rec.conversationKey, rec.kind)); byAsk.delete(rec.askId);
    // the item's end in its registry row's words (src/foryou-actions.js ends — a held ask's: allowed / always / denied)
    if (rec.todoId && userTodos && typeof userTodos.setStatus === 'function') { try { const it = userTodos.get?.(rec.todoId); if (it && it.status === 'open') userTodos.setStatus(rec.todoId, 'done', { once: 'allowed', always: 'always', deny: 'denied' }[choice]); } catch { } }
    log(`[sign-in] ${rec.conversationKey}: the owner answered ${choice} (${rec.noticeId})`);
    return { ok: true, outcome: choice };
  }

  /** TAKE BACK (the person's door only — «What it may use»): the conversation leaves the door's row, through the store's ONE writer;
   *  its next key read is asked again. `keys` = every key the conversation answers to. → { ok, removed } | { ok: false, code } */
  function revoke(kind, keys, { by = 'owner' } = {}) {
    if (!kindOf(kind)) return { ok: false, code: 'kind_unknown' };
    const ks = new Set((Array.isArray(keys) ? keys : []).map(String).filter(Boolean));
    if (!ks.size) return { ok: false, code: 'conversation_unknown' };
    const g = G();
    if (!g || typeof g.set !== 'function' || typeof g.whoMayUse !== 'function') return { ok: false, code: 'grants_unavailable' };
    let r, removed = 0;
    try {
      const was = g.whoMayUse(DOOR, kind) || { to: [], except: [] };
      const to = (was.to || []).filter((p) => !(p && p.kind === 'conversation' && ks.has(String(p.key))));
      removed = (was.to || []).length - to.length;
      if (!removed) { g.asItStands?.(DOOR, kind, { taking: true }); return { ok: true, removed: 0 }; }   // (B-574d: its going may be on its way to the disk yet: whoever asks hears of that)
      r = g.set(DOOR, kind, { to, except: was.except || [] }, by, { taking: true });
    } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }
    if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };
    log(`[sign-in] the owner took back «Always» for a conversation (${kind})`);
    return { ok: true, removed };
  }

  return { verdict, answer, revoke, ACTION_TYPE, DOOR, _open: () => [...open.values()].map((r) => ({ ...r })) };
}

module.exports = { create, denyWords, cardText, cardTextOf, fileFits, kindOf, storeNameOf, STORE_CARD, SEEN_STORE, SEEN_KUBE, SEEN_PRINT, SEEN_SELF, landedOf, thereOf, localsOf, registerBounded, machineNameOf, INTEGRATION_OFF_WHY, REGISTER_BOUND_MS, ACTION_TYPE, DOOR, KINDS, SAID_NO_MS, CARD_TTL_MS, ACTS, SEEN, SEEN_PAIRED, PAIRED_ANY };
