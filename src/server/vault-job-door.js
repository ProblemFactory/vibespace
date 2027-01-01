'use strict';
/**
 * THE DOOR OF A BACKGROUND JOB'S VAULT VALUES — ORCH (lane vault-job-road, design-vault-service-secret L1a). Every RULE is PURE
 * src/vault-job.js (the grammar, the families, the verdict, the fd plan, the frame); this file is the I/O around it, asked by
 * src/jobs.js at EVERY spawn of a job that declared `--vault` (a first start, a crash restart, a manual start, a boot replay,
 * each cron fire):
 *
 *   · `gate(job)` — the verdict over the vault's live facts: its state, the entry (does the vault hold it, did the HUB mint it —
 *     the engine's `secretNames`, names and provenance only) and the entry's `vault-job` rows (the grants store; written by
 *     `answer` below). Locked ⇒ `{wait:'vault'}`; no approval ⇒ `{wait:'approval'}`.
 *   · `payload(v)` — the values read NOW (unlocked: `secretGet`, each a Buffer, the caller's copy) into ONE frame; every value
 *     buffer is zeroed once framed, and the frame is the spawner's to zero once the wrapper has it. A value under the scrubber's
 *     floor (MIN_MASK_BYTES) is refused: the wrapper could not mask it in the job's log — but a USER NAME's (row B-0b6d: never masked,
 *     so no floor; its plan's `kept` rides the start's spec, and a kind turned between the plan and the frame starts nothing).
 *   · `noteUses(job, v, actor, outcome)` — ONE `vault-use` line per value per start (door `service`, by `job`, the owner
 *     conversation, ONE receipt per start) through the engine's ONE writer (`noteUse`), written once the hand-over ENDED
 *     (round 2): `ok` (used) when the wrapper acknowledged the frame (VJ.ACK — it holds the values; whether the program reads
 *     them is the program's), else `refused:<the wrapper's code>` (VJ.refusedOutcome — not used, no «last used», never counted
 *     as the actor's failure: src/vault-use.js counts).
 *   · `blocked(label)` — the lock's ONE helper (`vault.blocked`): the lock's one For-you item names the job by its label (never a new item).
 *   · `onChange(fn)` — fn(why) after an unlock (`vault-unlocked`) and after a `vault-job` row changed (`vault-approved`): the
 *     engine re-judges every waiting job (src/jobs.js vaultChanged).
 *   · THE APPROVAL CARD (lane vault-job-approval, design-vault-service-secret L1b — the owner's decisions ① ②; stage L3's F1,
 *     主开发 r2528: «每个用 key 的后台工作一张卡，你批一次» — ONE card a JOB): `ask(job, v)` — the engine's wait for `approval` files
 *     ONE For-you item per job naming every entry it waits for (action `vault-job-ask`: the job, the conversation, the card's
 *     revision `rev` and the entries' ids e0…e7; NO expiry: a job is asynchronous; the facts of PURE `askCardOf` — the job's
 *     name first, its entries' Vault names, those approved before said with their time, the program's real path and whether an
 *     agent can change it, the folder, the command, the destination unknown; never a value, never an internal id); an open
 *     card is never filed again — a job whose set GROWS while its card is open (another entry's approval taken back) has the
 *     SAME card redrawn (what is new marked, `rev` + 1); ≤ 4 open per conversation and 64 on the hub, a Deny quiets that
 *     conversation × each of its entries 10 minutes — each a refusal by name the engine says (never a silent wait). The item IS the ask: `index` re-reads the open ones from the store, so a
 *     card filed before a restart is answered after it. `answer(askId, …)` — a PERSON only (src/routes/vault.js `person`, a
 *     bearer is refused human_only) carrying the `rev` it drew (an earlier one ⇒ `job_card_changed`, nothing written): 允许 needs this
 *     page's 验证是你 (`reauthed`, once a card) and adds the job to the owner conversation's member of EVERY entry's `vault-job`
 *     row through the grants store's ONE writer, all or nothing (a full row refuses the press naming its entry and what to do;
 *     a write that fails takes back what the press wrote) — the last row's change starts the job (onChange);
 *     拒绝 is a click — the job is refused `vault_denied` (the engine's vaultRefused — whatever its wait reads now: a locked
 *     boot turns an approval wait into a vault wait, the Deny still refuses it). `askOver(jobId)` — the job removed, stopped,
 *     refused, settled or started by another road — closes its cards `ask-over` (a card being answered is never closed under
 *     its own answer). A card closed by any other door would refuse its job `ask_closed` (none exists today: a decision row
 *     refuses every close that is not one of its ends — the listener is the belt). ONE `vault-job` audit line per ask /
 *     allow / deny / over and per ENTRY, each with the card's one askId; ONE `wait` line when a start enters its wait for a
 *     locked vault (`waited` — stage L3's F3: once a wait, never a sweep) — ids and references only.
 *   · TAKEN BACK = STOPPED (decision ④; a LOCK stops nothing — decision ③: this file has no lock road): `revoke(entry, job)` (a
 *     person's ✕ on the entry's Vault row — the route's person()) takes the job out of THAT entry's row through the ONE writer
 *     and STOPS it (the engine's vaultRevoked: desiredUp false, its owner told once); `revokeAll(job)` — the job card's ✕ —
 *     takes it out of every row that approves it, one stop, one notice; `dropRow` + `entryGone` — an entry deleted (the paste door's
 *     dropEntry, and an agent's own entry's dropAgentEntry): its row goes first (a write that fails refuses the delete), then every job naming it stops (a waiting one is
 *     refused entry_unknown); `jobGone(job)` — a job removed or its content cleared: its id leaves every row.
 * Nothing here returns a value to a caller but the frame to the spawner; nothing is logged but codes and ids.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const VJ = require('../vault-job.js');
const { ownerSince } = require('../task-membership.js');
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js');   // the book of decisions: what the hub puts back by itself is nobody's act
const { landing } = require('./grants-store.js');   // B-574d: a step behind the grants' landing
const VB = require('../vault-blocked.js');   // B-627b: the lock's KINDS OF WAIT (PURE)
const VR = require('../vault-run.js');
const VK = require('../vault-kinds.js');   // B-0b6d: maskedOf(kind) — a user name is never masked
const VI = require('../vault-inventory.js');
const SS = require('../secret-shapes.js');   // the card's command, folder and paths are the agent's: a secret SHAPE an agent pasted there by accident is masked (the card is an accident road)

// THE PROGRAM, said on the card (design D1: its real path, and whether an agent can change it). «Cannot» is OWNERSHIP, never
// mode bits (the run door's rule, its round 12): root owns every component of the real path, none group/other-writable. Read
// once per card filed (never per spawn); a path that does not resolve — or one on a storage mount the liveness sweep blocked
// (src/mount-door.js: never stat'ed, B-afc4) — is said as typed and counted writable.
// OFF THE LOOP, BOUNDED (主开发 r850 item 2 — the three readers of round w6tezed7d: the paths are an agent's, a job's folder is
// usually on the workspace mount, and the blocked mark does not cover a mount that is slow or newly hung): every stat / realpath
// goes through fs.promises (the threadpool) and races the card's ONE deadline (FACTS_MS); a fact not read by then is said
// «could not be read» and counted as one an agent can change (fail closed). ONE read holds a pool thread at a time (below).
const DOOR = require('../mount-door.js');
const FACTS_MS = 2000;
const LATE = Symbol('late');
// ONE READ ON THE POOL AT A TIME, DOOR-WIDE (主开发 r1042 item 1 — the narrow round whmslzr9y: the reads started before a first deadline
// could each hold a thread of the hub's shared file pool, and one that never returns holds it for ever): a read waits for THE slot until
// its card's deadline; the slot is freed only when the read RETURNS — a read past its deadline keeps it (`late`) — so a mount that never
// replies holds ONE thread, never more. A card that cannot have the slot before its deadline reads nothing («could not be read in time»)
// and is still filed and decidable; while an earlier read holds the slot past its deadline its card says so (`held`), and the journal
// says it once per such read.
const newReadState = () => ({ busy: false, waiters: [], late: false, said: false });
// THE WRAPPERS' OWN WORDS (主开发 r1042 item 2): each wrapper's options that take a VALUE (the next word, or `--opt=value`), its flags,
// its positional words — the card names the program a wrapper runs ONLY when every word before it was understood; a word this table
// does not know ⇒ the card names the outermost wrapper itself (what is literally run), the whole command shown as typed
const WRAP_GRAMMAR = {
  timeout: { value: ['-s', '--signal', '-k', '--kill-after'], flags: ['--preserve-status', '--foreground', '-v', '--verbose'], positional: [/^\d+(\.\d+)?[smhd]?$/] },
  nohup: { value: [], flags: [], positional: [] },
  nice: { value: ['-n', '--adjustment'], flags: [], positional: [], attached: /^-\d+$/ },
  // env (主开发 r1091 — follow 3): a word that changes WHERE the program is looked up (an empty environment, a change of folder, a split
  // string, PATH assigned or unset) is NOT understood — the card names env itself; every other «NAME=value» word is an assignment
  env: { value: ['-u', '--unset'], flags: ['-0', '--null', '-v', '--debug'], positional: [], assigns: true, lookup: ['-i', '--ignore-environment', '-', '-C', '--chdir', '-S', '--split-string'], unsetLookup: ['PATH'] },
  setsid: { value: [], flags: ['-c', '--ctty', '-f', '--fork', '-w', '--wait'], positional: [] },
  stdbuf: { value: ['-i', '--input', '-o', '--output', '-e', '--error'], flags: [], positional: [], attached: /^-[ioe].+$/ },
  ionice: { value: ['-c', '--class', '-n', '--classdata'], flags: ['-t', '--ignore'], positional: [], attached: /^-[cn]\d+$/ },
  chrt: { value: [], flags: ['-b', '--batch', '-d', '--deadline', '-f', '--fifo', '-i', '--idle', '-o', '--other', '-r', '--rr', '-R', '--reset-on-fork'], positional: [/^\d+$/] },
  taskset: { value: [], flags: ['-c', '--cpu-list'], positional: [/^(0x)?[0-9a-fA-F,-]+$/] },
  time: { value: ['-o', '--output', '-f', '--format'], flags: ['-p', '--portability', '-a', '--append', '-v', '--verbose', '-q', '--quiet'], positional: [] },
  unbuffer: { value: [], flags: ['-p'], positional: [] },
};
/** PURE: the index of the program the wrapper at `i` runs | -1 (not a wrapper, or a word its grammar does not understand). Options are read
 *  until the first operand (an assignment, a positional word) or `--`, as GNU coreutils / util-linux read them — a dash word after that
 *  is the program itself (what the wrapper would exec) */
function pastWrapper(argv, i) {
  const g = WRAP_GRAMMAR[VR.toolNameOf(argv[i] || '')];
  if (!g) return -1;
  let j = i + 1, pos = 0, opts = true;
  while (j < argv.length) {
    const a = argv[j];
    if (opts && a === '--') { opts = false; j++; continue; }
    if (opts && a === '-' && g.lookup && g.lookup.includes('-')) return -1;
    if (opts && a.length > 1 && a.startsWith('-')) {
      const eq = a.indexOf('='), name = eq > 0 ? a.slice(0, eq) : a;
      if (g.lookup && g.lookup.includes(name)) return -1;   // it changes where the program is looked up: not understood
      if (g.value.includes(name)) { const v = eq > 0 ? a.slice(eq + 1) : argv[j + 1]; if (g.unsetLookup && g.unsetLookup.includes(v)) return -1; j += eq > 0 ? 1 : 2; continue; }   // its value: attached (=) or the next word
      if (g.flags.includes(a) || (g.attached && g.attached.exec(a))) { j++; continue; }
      return -1;   // an option this table does not know: the card names the wrapper
    }
    if (g.assigns && !a.startsWith('-') && a.includes('=')) { if (a.slice(0, a.indexOf('=')) === 'PATH') return -1; opts = false; j++; continue; }   // GNU env: any word with «=» before the program is an assignment — PATH's changes where the program is found
    if (pos < g.positional.length) { if (!g.positional[pos].exec(a)) return -1; pos++; opts = false; j++; continue; }
    break;   // the program
  }
  return pos < g.positional.length || j >= argv.length ? -1 : j;
}
// row B-ae8c (主开发 r14758 (c)): a late read is said by WHICH look it was (a closed word) and the job by its id — never the folder of
// the program the card checks (it may be a folder a person chose); the approval card keeps what it shows
const LATE_LOOK = Object.freeze({ owner: 'the owner check', real: 'the real path', file: 'the file check' });
/** THE COMMAND'S WORDS AS THE CARD SHOWS THEM (row B-60d4) → { words, hid }. Each is masked BY ITSELF: a mask may run to its line's end, and over the joined line it
 *  covered the words after it too. A value that stands in the word after its name (`--password x`) is judged with that name. `hid` = the characters the masks cover: the
 *  card says how many. A word no mask touches is the job's own to the character. Past what a card holds nothing more is looked at: such a job is refused, never asked for */
const NAMES_NEXT = /[:=]$|pass|token|secret|key|auth|bearer|basic|cred|cookie|session/i, SCHEME_END = /\b(?:bearer|basic)$/i;
function maskedWords(list) {
  const red = (s) => SS.redactSecrets(s, { message: true }), out = [];
  let hid = 0, held = 0, prev = '';
  for (const w of list) {
    let r = { text: w, redacted: 0 };
    if (held <= VJ.CARD_JSON_MAX) {
      if (w.length > 3) r = red(w);
      const lead = r.redacted || !NAMES_NEXT.test(prev) ? '' : SCHEME_END.test(prev) ? SCHEME_END.exec(prev)[0] : red(prev).redacted ? '' : prev;
      if (lead) { const two = red(`${lead} ${w}`); if (two.redacted) r = { text: two.text.startsWith(`${lead} `) ? two.text.slice(lead.length + 1) : SS.REDACTED, redacted: 1 }; }
    }
    const t = r.redacted || w.length > SS.INPUT_MAX ? r.text : w;
    if (t !== w) hid += Math.max(1, w.length - t.split(SS.REDACTED).join('').length);
    out.push(t); held += t.length + 1; prev = w;
  }
  return { words: out, hid };
}
async function programFacts(cmd = {}, { fsp = fs.promises, ms = FACTS_MS, state: given = null, log = () => { }, jobId = null } = {}) {
  const state = given && Array.isArray(given.waiters) ? given : newReadState();   // a state of another shape starts a fresh one (never a crash in release)
  const deadline = Date.now() + ms;
  let held = false;   // a fact not read because an EARLIER read holds the slot past its own deadline (it never replied)
  const slot = () => {
    if (!state.busy) { state.busy = true; return Promise.resolve(true); }
    const left = deadline - Date.now();
    if (left <= 0) { if (state.late) held = true; return Promise.resolve(false); }
    return new Promise((res) => {
      let t = null;
      const w = { go: () => { clearTimeout(t); res(true); } };
      t = setTimeout(() => { const i = state.waiters.indexOf(w); if (i >= 0) state.waiters.splice(i, 1); if (state.late) held = true; res(false); }, left);
      if (t.unref) t.unref();
      state.waiters.push(w);
    });
  };
  const release = () => { if (state.late) { state.late = false; state.said = false; } const w = state.waiters.shift(); if (w) w.go(); else state.busy = false; };
  // THE CARD holds the one slot for its WHOLE sequence (round wtjb84nh2): its reads run one after another inside it, so in a burst the
  // earlier cards finish first; the slot goes back at the card's end — or, when a read ran past the deadline, only when THAT read returns
  let mine = false, lateHere = false;
  const take = async () => { if (mine) return true; if (await slot()) { mine = true; return true; } return false; };
  const call = async (fn, p, look) => {
    if (DOOR.blocked(p)) return {};   // a mount the sweep found dead: never touched
    if (lateHere || !(await take())) throw LATE;   // THE one slot (a card that cannot have it before its deadline reads nothing)
    const left = deadline - Date.now();
    if (left <= 0) throw LATE;
    const raw = Promise.resolve().then(() => fn(p));
    let t = null;
    const r = await Promise.race([raw.then((v) => ({ v }), () => ({})), new Promise((res) => { t = setTimeout(() => res(LATE), left); if (t.unref) t.unref(); })]);
    clearTimeout(t);
    if (r === LATE) {
      state.late = true;
      if (!state.said) { state.said = true; try { log(`[vault-job] ${look || 'a file read'} for a Background job's approval card${jobId ? ` (job ${jobId})` : ''} did not reply within ${ms} ms — every later card says its file facts could not be read until it replies or the hub restarts`); } catch { } }
      lateHere = true; mine = false;
      raw.then(release, release);   // the slot is freed only when the read RETURNS
      throw LATE;
    }
    return r;
  };
  try {
  const rootOwned = async (p) => { const r = await call((x) => fsp.stat(x), p, LATE_LOOK.owner); return !!(r.v && r.v.uid === 0 && (r.v.mode & 0o022) === 0); };
  const chainRootOwned = async (p) => { const parts = String(p).split('/'); let cur = ''; for (let i = 1; i < parts.length; i++) { cur += '/' + parts[i]; if (!(await rootOwned(cur))) return false; } return true; };
  const realOf = async (p) => (await call((x) => fsp.realpath(x), p, LATE_LOOK.real)).v || null;
  const isFile = async (p) => { const r = await call((x) => fsp.stat(x), p, LATE_LOOK.file); return !!(r.v && r.v.isFile()); };
  const late = (e) => { if (e !== LATE) throw e; return true; };
  const argv = Array.isArray(cmd.argv) ? cmd.argv.map(String) : [];
  const cwd = typeof cmd.cwd === 'string' && cmd.cwd ? cmd.cwd : '/';
  const PATH = cmd.env && typeof cmd.env.PATH === 'string' ? cmd.env.PATH : String(process.env.PATH || '');
  const find = async (n) => {
    if (!n) return null;
    if (n.includes('/')) return realOf(path.resolve(cwd, n));
    for (const d of PATH.split(':').filter(Boolean)) { const r = await realOf(path.join(path.resolve(cwd, d), n)); if (r && await isFile(r)) return r; }
    return null;
  };
  // a WRAPPER runs the program (`timeout 3600 python3 bot.py`, `nohup`, `nice -n 5`, `env A=1 …`): the program on the card is the one it
  // runs ONLY when its grammar (WRAP_GRAMMAR) understood every word before it — else the outermost wrapper itself is named
  const whole = argv.slice();   // the command as it runs — the card shows it whole
  let at = 0, unparsed = false;
  for (let guard = 0; guard < 4 && WRAP_GRAMMAR[VR.toolNameOf(argv[at] || '')]; guard++) {
    const nx = pastWrapper(argv, at);
    if (nx < 0) { at = 0; unparsed = true; break; }   // a word not understood: what is literally run is named
    at = nx;
  }
  if (at > 0 && WRAP_GRAMMAR[VR.toolNameOf(argv[at] || '')]) { at = 0; unparsed = true; }   // wrappers deeper than four: the outermost is named
  if (at > 0) argv.splice(0, at);
  let real = null, unread = false, writable = true;
  try { real = await find(argv[0]); if (real) writable = !(await chainRootOwned(real)); } catch (e) { unread = late(e); writable = true; }
  const tool = VR.toolNameOf(argv[0] || '', real).replace(/[\d.]+$/, '');
  let script = null;
  if (VR.INTERPRETERS.includes(tool) || VR.SHELLS.includes(tool)) {
    // the script an interpreter runs: the first positional that is a FILE — an option's value skipped (`-X utf8`, `--require ./x.js`),
    // nothing after a code / module flag (`-c`, `-e`, `-m`: no script file runs)
    const VALUE = new Set(['-X', '-W', '-r', '--require', '--import', '--loader', '--experimental-loader', '-I', '-M', '-o', '--env-file']);
    const CODE = new Set(['-c', '-e', '--eval', '-p', '--print', '-m']);
    for (let i = 1; i < argv.length; i++) {
      const a = argv[i];
      if (CODE.has(a)) break;
      if (VALUE.has(a)) { i++; continue; }
      if (!a || a.startsWith('-')) continue;
      const cand = path.resolve(cwd, a);
      let r = null;
      try { r = await realOf(cand); if (r && await isFile(r)) script = { path: r, writable: !(await chainRootOwned(r)) }; } catch (e) { late(e); script = { path: r || cand, writable: true, unread: true }; }
      break;
    }
  }
  const seen = maskedWords(whole), mask = (s) => { const r = maskedWords([String(s)]); seen.hid += r.hid; return r.words[0]; };
  // unparsed (round wtjb84nh2): the wrapper itself is named — what it starts could not be read from its words, counted as one an agent can change
  const facts = { ...(held ? { held: true } : {}), program: { path: mask(real || String(argv[0] || '')), writable: writable || unparsed, ...(unread ? { unread: true } : {}), ...(unparsed ? { unparsed: true } : {}) }, script: script ? { ...script, path: mask(script.path) } : null, folder: mask(cwd), command: seen.words.map((a) => (a === '' || /[\s'"\\$`]/.test(a) ? JSON.stringify(a) : a)).join(' ') };
  return seen.hid ? { ...facts, hidden: seen.hid } : facts;
  } finally { if (mine) { mine = false; release(); } }   // the card's end gives the slot back (a late read's own return does it instead)
}

/**
 * @param {object} o
 * @param {object} o.vault    src/server/vault-engine.js (state, secretNames, secretGet, noteUse, blocked, onUnlock)
 * @param {() => object} [o.grants]  the grants store (src/server/grants-store.js — rowsFor, onChange), read at call time
 */
function create({ vault, grants = () => null, log = () => { }, userTodos = null, nameOf = () => null, now = () => Date.now(), fsp = fs.promises, factsMs = FACTS_MS } = {}) {
  const stateOf = () => { try { return vault.state(); } catch { return 'locked'; } };
  const store = () => { try { return grants(); } catch { return null; } };
  /** a stored secret of the vault (the secrets store: a free entry, an agent's) → { prov, at: when its value was sealed } | null */
  function entryOf(ref) {
    if (!ref || ref.store !== 'secrets' || ref.field !== 'secret') return null;
    let list = [];
    try { list = vault.secretNames() || []; } catch { list = []; }
    const s = list.find((x) => x && x.name === ref.entry);
    return s ? { prov: s.prov || null, at: Number(s.at) || null, ...(VK.maskedOf(s.kind) ? {} : { kept: true }) } : null;   // B-0b6d: a user name's kind — never masked
  }
  function rowsFor(id) {
    const g = store();
    try { return g && typeof g.rowsFor === 'function' ? g.rowsFor(VJ.DOOR, id) : []; } catch { return []; }   // an unreadable store approves nothing
  }
  const refusal = (code, key) => ({ ok: false, code, words: VJ.WORDS[code] || code, ...(key ? { key } : {}) });   // key = the --vault NAME
  let narrowing = 0;   // lane vault-job-approval: >0 while THIS door writes a narrowing (no re-judge — see `narrow`)

  // B-574d: an approval that is still on its way to the disk starts nothing, whoever judges the job meanwhile (an unlock, another job's approval): its landing does (answer). One that was taken back holds nothing any more
  function gate(job) { const v = VJ.verdictOf(job, { state: stateOf(), entryOf, rowsFor }); return v.go && v.refs.length && [...answering.values()].some((a) => !a.goes && !a.off && a.jobId === VJ.askJobIdOf(job)) ? { wait: 'approval', missing: [] } : v; }

  function payload(v) {
    if (stateOf() !== 'unlocked') return { wait: 'vault' };
    const entries = [];
    const zero = () => { for (const e of entries) e.value.fill(0); };
    try {
      for (const r of v.refs) {
        let got;
        try { got = vault.secretGet(r.entry); } catch { got = null; }
        if (!got || !got.ok) return String((got && got.code) || '').includes('vault_locked') ? { wait: 'vault' } : refusal('entry_unreadable', r.name);
        if (!got.value) return refusal('entry_unknown', r.name);
        entries.push({ name: r.name, value: got.value });
        // B-0b6d: a user name (the plan's `kept`, its kind read again HERE) is never masked ⇒ no floor; a plan whose `kept` no longer
        // matches the entry's kind starts nothing (the spec already told the wrapper which values it masks)
        const now = entryOf({ store: 'secrets', field: 'secret', entry: r.entry }), keptNow = !!(now && now.kept === true);
        if (!VJ.storedBy(r.until, now && now.at)) return { ...refusal('use_not_granted', r.name), words: VJ.WORDS.stored_later };   // stored anew since the verdict, under an id the job's conversation has no more
        if ((r.kept === true) !== keptNow) return refusal('entry_kind_changed', r.name);   // either way: the spec already told the wrapper
        if (!keptNow && got.value.length < VR.MIN_MASK_BYTES) return refusal('entry_too_short_to_mask', r.name);
      }
      try { return { ok: true, frame: VJ.encodeFrame(entries) }; } catch (e) { return refusal((e && e.code) || 'payload_too_large'); }
    } finally { zero(); }
  }

  function noteUses(job, v, actor, outcome = 'ok') {
    if (typeof vault.noteUse !== 'function') return null;
    const receipt = `vr-${crypto.randomBytes(8).toString('hex')}`;
    const o = VJ.ownerOf(job);
    const handed = outcome === 'ok';
    for (const r of v.refs) {
      try { vault.noteUse(r.entry, { by: 'job', door: VJ.USE_DOOR, conv: o.conv || o.scope || null }, { outcome: handed ? 'ok' : String(outcome), used: handed, purpose: `Background job ${job.id}`, actor, receipt, store: 'secrets' }); }
      catch (e) { log(`[vault-job] the use line of ${job.id} could not be written (${(e && e.code) || 'error'})`); }
    }
    return receipt;
  }

  function blocked(label) { try { return vault.blocked(VB.actorOf(label), VB.wait('job-start')); } catch { return false; } }   // B-627b: the job's label as its name, the kind «a background job waits to start»
  /** stage L3's F3 (design D9: «批准、拒绝、撤销、等待各记一条 vault-job 审计行»): a start that ENTERS its wait for a locked vault —
   *  ONE `wait` line (the job, the references it waits with) — once a wait (the engine calls it at the wait's start), never a sweep */
  function waited(job, why = 'vault') {
    if (why !== 'vault') return;
    const entries = [...new Set(VJ.refsOf(job).map((r) => (VR.parseRef(r.ref) || {}).ref).filter(Boolean))];
    const jid = VJ.askJobIdOf(job), run = String((job && job.id) || '');
    audit({ op: 'wait', job: jid, ...(run && run !== jid ? { run } : {}), entries, waitFor: 'vault' });   // a scheduled run: its cron's id (as every vault-job line), the run beside it
  }

  const changeFns = [];   // the engine's re-judge (vaultChanged) — also run once For you has READ after a hold (B-44f3, below)
  function onChange(fn) {
    if (typeof fn === 'function') changeFns.push(fn);
    try { vault.onUnlock(() => fn('vault-unlocked')); } catch { }
    const g = store();
    try { if (g && typeof g.onChange === 'function') g.onChange((c) => { if (c && c.door === VJ.DOOR && !narrowing && c.why !== 'not-landed') fn('vault-approved'); }); } catch { }   // (B-574d: what the store takes back of a write that failed is a narrowing too)
  }

  // ── THE APPROVAL CARD (lane vault-job-approval) ───────────────────────────────────────────────────────────────────────────
  const asks = new Map();        // askId → { askId, todoId, jobId, conv (the member key), rev (the card's revision), entries: [entry ids] } — ONE card a job (stage L3's F1)
  // askId → an Allow whose rows are on their way to the disk: { jobId, wrote: [entry ids], goes (it landed and starts its job now: that start must not close the card under its own answer), off, undo }. B-574d (主开发 r17708): A
  // PERSON'S LATER WORD COUNTS: the card denied meanwhile, or closed by another door, takes back what that press wrote (`undo`, in `forget`: every close goes through there), and its landing finds that and starts nothing
  const answering = new Map();
  const settled = new Set();     // ids answered or over (a second answer ⇒ ask_settled), bounded
  const quiet = new Map();       // `${conv}\n${entry}` → { conv, entry, until, at: as of when `conv` names it } — a Deny's ten minutes (memory only: a restart forgets it)
  const settling = new Set();    // the item ids THIS door is closing (its own status events are never «closed elsewhere»)
  let jm = null;                 // the engine (bindJobs): a Deny refuses its job; an answer reads the job
  const named = (code, extra = {}) => ({ ok: false, code, words: VJ.WORDS[code] || code, ...extra });
  const audit = (line) => { try { vault.audit('vault-job', line); } catch (e) { log(`[vault-job] the audit line could not be written (${(e && e.code) || 'error'})`); } };
  const ENTRY_KEYS = Array.from({ length: VJ.MAX }, (_, i) => `e${i}`);   // the card's entries in its action: e0…e7 (the store keeps 12 plain fields)
  const fieldsOf = ({ askId, jobId, conv, rev, ids }) => { const a = { askId, jobId, conv, rev }; ids.slice(0, VJ.MAX).forEach((id, i) => { a[ENTRY_KEYS[i]] = id; }); return a; };   // the card's action fields beside its type — ids only
  const recordOf = (it) => {
    const a = it && it.action;
    if (!a || a.type !== VJ.ASK_TYPE || !VJ.ASK_ID_RE.test(String(a.askId || ''))) return null;
    const entries = ENTRY_KEYS.map((k) => a[k]).filter((x) => typeof x === 'string' && x);
    const legacy = !entries.length && typeof a.entry === 'string' && !!a.entry && a.rev == null;   // a card a train tip filed before ONE card a job: its one entry
    return { askId: String(a.askId), todoId: it.id, jobId: String(a.jobId || ''), conv: String(a.conv || ''), rev: Number(a.rev) || 1, entries: legacy ? [String(a.entry)] : entries, ...(legacy ? { legacy: true } : {}) };
  };
  /** WHOSE JOB A CARD IS ABOUT, NOW: the conversation that owns the job, by the name it has at the moment (src/jobs.js followNames: a resume as a copy gives it another id while the card
   *  stands). The approval is written for that one: written for the id the card was filed under, the job never found it. The job gone: the card's own */
  const convOf = (q) => { const o = VJ.ownerOf(jm ? jm.jobs.get(q.jobId) : null); return o.conv || o.scope || q.conv; };
  /** an entry id of a card → its --vault NAME and reference, read off the job's own declaration (the card holds ids only) */
  const refOf = (jobId, id) => {
    const job = jm ? jm.jobs.get(jobId) : null;
    for (const r of job ? VJ.refsOf(job) : []) { const p = VR.parseRef(r.ref); if (p && p.id === id) return { name: r.name, ref: p.ref, entry: p.entry }; }
    return { name: '', ref: id, entry: VJ.entryOfRow(id) || id };
  };
  const keysOf = (q) => q.entries.map((id) => refOf(q.jobId, id).name).filter(Boolean).join(', ');   // the --vault NAMEs a refusal names
  /** the open cards, re-read from the For-you store — the item IS the ask (one filed before a restart is answered after it) */
  function index() {
    if (!userTodos || typeof userTodos.snapshot !== 'function') return;
    if (userTodos.isHeldUnread?.()) return;   // B-44f3: For you held unread — its list is empty because it is unread: never frozen as the index (built from the FILE after the read)
    let open = [];
    try { open = typeof userTodos.openItems === 'function' ? userTodos.openItems() : ((userTodos.snapshot() || {}).open || []); } catch { open = []; }   // the open items only (a snapshot sorts and previews the whole tray)
    const live = new Set();
    for (const it of open) { const q = recordOf(it); if (!q) continue; live.add(q.askId); if (!asks.has(q.askId) && !settled.has(q.askId)) asks.set(q.askId, q); }
    for (const id of [...asks.keys()]) if (!live.has(id)) asks.delete(id);
  }
  const forget = (q) => { const air = answering.get(q.askId); if (air && !air.goes) air.undo(); asks.delete(q.askId); settled.add(q.askId); while (settled.size > 256) settled.delete(settled.values().next().value); };
  /** close a card by THIS door (`end` = one of its row's ends: allowed | denied | ask-over | vault_locked), the person's mark on a decision */
  function settle(q, end, fact = null) {
    forget(q);
    if (!userTodos || !q.todoId) return;
    settling.add(q.todoId);
    try {
      const it = typeof userTodos.get === 'function' ? userTodos.get(q.todoId) : null;
      if (it && it.status === 'open') { if (fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([q.todoId], end, fact); else userTodos.setStatus(q.todoId, 'done', end); }
    } catch (e) { log(`[vault-job] the card ${q.askId} could not be closed (${(e && e.message) || e})`); } finally { settling.delete(q.todoId); }
  }
  const entryLabelOf = (entry) => {
    let s = null;
    try { s = (vault.secretNames() || []).find((x) => x && x.name === entry) || null; } catch { s = null; }
    let row = null;
    try { row = s ? VI.secretRowOf(s) : null; } catch { row = null; }
    return String((row && row.label) || entry);
  };
  const whoOf = (conv) => { let n = null; try { n = nameOf(conv); } catch { n = null; } return String(n || '').slice(0, 80); };   // '' = unknown: the card says «a conversation» in the viewer's language

  /** A WAIT FOR `approval` (the engine, at a spawn — every re-judge of a waiting job asks here): ONE card per JOB naming the
   *  entries the verdict misses (`v.missing`); an open card naming them all is never filed again, one that misses some is drawn
   *  again (at its facts' landing). → `{ok:true, filed}` | a refusal by name (the caps, a Deny's quiet, the tray refused it —
   *  the engine refuses the job in these words) */
  let heldAsk = false;   // ONE waiter while For you is held (every re-judge of every waiting job asks here)
  function ask(job, v = {}) {
    // B-f276 family unit 2 (r3115 (2)): the jobs' kept copies are read when a card is filed — the press's prune (memberWith) is judged by them
    try { if (jm && typeof jm.readCopies === 'function') jm.readCopies(); } catch { /* the prune keeps every id the copies are not read for */ }
    if (!userTodos || typeof userTodos.add !== 'function') { log(`[vault-job] no For-you store is wired — the approval card of ${VJ.askJobIdOf(job)} is not filed (the job waits)`); return { ok: true, filed: 0 }; }   // a door built without the tray (a scripted engine): the L1a wait, said in the journal
    // B-44f3 (For you HELD UNREAD — its file could not be read): no card can be filed and the open ones are unread — the job WAITS
    // (never refused for it: a refusal would fail it and end a schedule's next fire); at the read every waiting job is judged
    // again (the engine's re-judge), and the cards are filed then, against the FILE's open ones
    if (userTodos.isHeldUnread?.()) {
      if (!heldAsk && typeof userTodos.whenRead === 'function') { heldAsk = true; userTodos.whenRead(() => { heldAsk = false; for (const fn of changeFns) { try { fn('vault-approved'); } catch (e) { log(`[vault-job] the re-judge at For you's read failed (${(e && e.message) || e})`); } } }, 'the Background jobs\' approval cards'); }
      return { ok: true, filed: 0, held: true };
    }
    index();
    const o = VJ.ownerOf(job), conv = o.conv || o.scope, jobId = VJ.askJobIdOf(job);
    if (!jobId) return named('ask_unfiled');
    if (!conv) return named('no_owner_conversation');   // a person-created job names no conversation an approval could name
    const need = needOf(job, v.missing);
    const open = [...asks.values()], pending = [...pend.values()];
    // a job whose card names every entry it waits for, or whose card's facts are being read (`pend` — the landing judges the set
    // again), is never asked twice
    const mineOpen = open.find((q) => q.jobId === jobId) || null;
    const fresh = need.filter((r) => !(mineOpen && mineOpen.entries.includes(r.id)));
    const ids = need.map((r) => r.id);
    const sameSet = !!mineOpen && ids.length === mineOpen.entries.length && ids.every((id) => mineOpen.entries.includes(id)) && !filedCut(mineOpen);
    if (!need.length || sameSet) return { ok: true, filed: 0 };   // 主开发 r2666 (1): ANY change of the set draws the card again — a growth, a SHRINK, a SWAP — never only a growth
    if (fresh.some((r) => r.id.length > 200 || r.ref.length > 200)) { log(`[vault-job] ${jobId}: an entry reference past the tray's 200-character field — its card is not filed`); return named('ask_unfiled'); }   // the store cuts an action's field at 200 (src/user-todos.js normalizeAction): a cut id would approve another entry
    const t = now();
    for (const [k, q] of quiet) if (!(q.until > t)) quiet.delete(k);
    // its conversation's: what the one that was denied is called now, and what this job's is (a job made after its id changed has the new id alone, and one of the old id
    // opened again is another conversation's); where nobody can tell now, by the ids the job's owner had, each until it ended.
    // What was declined to this job's SESSION, before that had a conversation id, stays declined
    const called = (id, at) => (jm && typeof jm.nameNow === 'function' && jm.nameNow(id, at)) || null, mineNow = called(conv, ownerSince(job.owner)) || conv;
    const said = (q) => { if (o.scope && q.conv === o.scope) return true; const who = called(q.conv, q.at); return who ? who === mineNow : q.conv === conv || (!!o.until && q.at <= o.until(q.conv)); };
    for (const r of fresh) { const qu = [...quiet.values()].find((q) => q.entry === r.id && said(q)); if (qu) return named('ask_quiet', { key: r.name, until: new Date(qu.until).toISOString() }); }
    const reading = pend.get(jobId);
    if (reading) { reading.missing = new Set(need.map((r) => r.name)); return { ok: true, filed: 0 }; }   // its card's facts are being read: the landing files (or draws again) the LATEST verdict's set — a shrink too (a Deny's quiet asked first)
    // THE CAPS COUNT JOBS (the adversarial read: by cards, a job with five entries could never start): 4 jobs waiting on cards per
    // conversation, 64 on the hub — this job's own open cards count it once
    const jobsOf = (list) => new Set(list.map((q) => q.jobId));
    const mine = jobsOf([...open, ...pending].filter((q) => convOf(q) === conv)), all = jobsOf([...open, ...pending]);   // a card being filed counts as one filed
    if (!mine.has(jobId) && mine.size + 1 > VJ.ASKS_PER_CONV) return named('too_many_asks');
    if (!all.has(jobId) && all.size + 1 > VJ.ASKS_MAX) return named('too_many_asks_hub');
    const parent = job.cronParent && jm ? jm.jobs.get(job.cronParent) || null : null;
    const head = parent || job;
    const cmd = (parent && parent.action && parent.action.task && parent.action.task.cmd) || job.cmd || {};
    const who = whoOf(conv);
    let label = jobId;   // §93: a job's name reaches a person only through the engine's ONE accessor (labelOf — belted), never raw
    try { if (jm && typeof jm.labelOf === 'function') label = jm.labelOf(head) || jobId; } catch { }
    // THE CARD IS FILED WHEN ITS FILE FACTS LAND (主开发 r850 item 2): the job waits meanwhile, its job × entries reserved; at the
    // landing it is judged again (still this engine's, still waiting for an approval) and a card that cannot be filed then refuses
    // it by name, as a refusal here would have
    pend.set(jobId, { jobId, conv, missing: new Set(need.map((r) => r.name)) });
    const work = programFacts(cmd, { fsp, ms: factsMs, state: readState, log, jobId })
      .then((p) => fileCards({ job, jobId, who, label, head, p }))
      .catch((e) => { log(`[vault-job] the approval card of ${jobId} could not be filed (${(e && (e.code || e.name)) || 'error'})`); refuseLater(jobId, named('ask_unfiled')); })
      .finally(() => { pend.delete(jobId); });
    inflight.add(work); work.finally(() => inflight.delete(work));
    return { ok: true, filed: 0, reading: fresh.length };
  }
  /** row B-60d4: a card filed before its facts were whole (it may end its command early): it is drawn again the next time its job is judged */
  const filedCut = (q) => { const it = q && typeof userTodos.get === 'function' ? userTodos.get(q.todoId) : null; return !!(it && it.facts && it.facts.whole !== true); };
  const showsLess = (q) => filedCut(q) && VJ.factsCut(userTodos.get(q.todoId).facts);   // …and it does end early, or hides words without a number
  /** the entries a job waits for its approval of → [{name, ref, id, entry}] (two NAMEs on one entry: one entry) */
  function needOf(job, missing0) {
    const missing = new Set(Array.isArray(missing0) ? missing0 : []);
    const need = [];
    for (const r of VJ.refsOf(job)) {
      if (!missing.has(r.name)) continue;
      const ref = VR.parseRef(r.ref);
      if (ref && !need.some((x) => x.id === ref.id)) need.push({ name: r.name, ref: ref.ref, id: ref.id, entry: ref.entry });
    }
    return need.slice(0, VJ.MAX);
  }
  /** the entry's row's member that approves the job for its conversation, by any id that one had (the start's judge asks so: VJ.ownerKeysOf) → the member | null */
  function approvedHere(job, jobId, id) {
    const row = rowsFor(id)[0] || null, keys = VJ.ownerKeysOf(job);
    return (Array.isArray(row && row.to) ? row.to : []).find((x) => x && x.kind === 'conversation' && keys.includes(x.key) && Array.isArray(x.jobs) && x.jobs.map(String).includes(jobId)) || null;
  }
  /** the job's entries ALREADY approved for it (its card says them: which, since when — 主开发 r2528 (a)) → [{label, since}] */
  function standingOf(job, jobId, waiting) {
    const out = [];
    for (const r of VJ.refsOf(job)) {
      const p = VR.parseRef(r.ref);
      if (!p || waiting.includes(p.id) || out.some((x) => x.id === p.id)) continue;
      const m = approvedHere(job, jobId, p.id);
      if (m) out.push({ id: p.id, label: entryLabelOf(p.entry), since: m.since && Number(m.since[jobId]) > 0 ? Number(m.since[jobId]) : null });
    }
    return out;
  }
  const pend = new Map();   // job id → { jobId, conv, missing (the --vault NAMEs its asks named) } — a card whose file facts are being read
  const inflight = new Set(), readState = newReadState();
  /** → a promise that resolves once no card's file facts are being read (the suites wait on it — never a fixed sleep) */
  function factsLanded() { return inflight.size ? Promise.allSettled([...inflight]).then(() => factsLanded()) : Promise.resolve(); }
  const refuseLater = (jobId, v) => { try { if (jm && typeof jm.vaultRefused === 'function') jm.vaultRefused(jobId, v, 'vault-card-unfiled'); } catch (e) { log(`[vault-job] ${jobId}: its card could not be filed and the job could not be refused (${(e && (e.code || e.name)) || 'error'})`); } };
  function fileCards({ job, jobId, who, label, head, p }) {
    const o = VJ.ownerOf(job), conv = o.conv || o.scope;   // …as it is now: the conversation may have another id since the ask
    const now0 = jm ? jm.jobs.get(job.id) : job;
    if (jm && (now0 !== job || job.state !== 'waiting' || job.waitFor !== 'approval')) return;   // it left its wait meanwhile (started, stopped, removed)
    const missing = [...((pend.get(jobId) || {}).missing || [])];   // the set the asks named while its facts were read (a later ask's growth included)
    if (userTodos.isHeldUnread?.()) return void ask(job, { missing });   // held meanwhile: the held road (the job waits, judged at the read)
    if (stateOf() === 'locked') return;   // r1874 (the round's should): a lock landed while its facts were read — no card over a locked vault (a lock ends every ask); the unlock's re-judge files it
    index();
    // what a press approved while the facts were read is no longer waited for: it STANDS (the review — never «will use» twice)
    const need = needOf(job, missing).filter((r) => !approvedHere(job, jobId, r.id)), ids = need.map((r) => r.id);
    if (!ids.length) return;
    const open = [...asks.values()].find((q) => q.jobId === jobId) || null;
    if (open && ids.length === open.entries.length && ids.every((id) => open.entries.includes(id)) && !filedCut(open)) return;   // its card names them already
    const isNew = (id) => !!open && !open.entries.includes(id);
    const card = VJ.askCardOf({ who, job: { label, kind: head.kind, restart: head.restart }, entries: need.map((r) => ({ name: r.name, label: entryLabelOf(r.entry), isNew: isNew(r.id) })), standing: standingOf(job, jobId, ids), ...p });
    if (card.tooLong) {   // row B-60d4: never asked for what the card cannot show — the job is refused by name, with the way on
      if (open) { settle(open, 'ask-over'); for (const e of open.entries) audit({ op: 'over', job: jobId, entry: refOf(jobId, e).ref, askId: open.askId, why: 'card_too_long' }); }
      refuseLater(jobId, named('card_too_long'));
      return;
    }
    if (open) {   // THE SAME CARD DRAWN AGAIN (主开发 r2528 (e)): what is new marked; its revision moves — a press of the earlier set is refused
      const rev = open.rev + 1;
      let r = null;
      try { r = userTodos.redrawItem((it) => it.id === open.todoId, { text: card.text, detail: card.detail, i18n: card.i18n, facts: card.facts, action: { type: 'vault-job-ask', ...fieldsOf({ askId: open.askId, jobId, conv, rev, ids }) } }); } catch (e) { r = { ok: false, code: (e && e.message) || 'error' }; }
      if (!r || !r.ok) { log(`[vault-job] the approval card of ${jobId} could not be drawn again (${(r && r.code) || 'error'}) — it names its earlier secrets; the job waits`); return; }
      const added = need.filter((x) => !open.entries.includes(x.id));
      open.rev = rev; open.entries = ids;
      for (const x of added) audit({ op: 'ask', job: jobId, entry: x.ref, conv, askId: open.askId, rev });
      return;
    }
    const askId = `vj-${crypto.randomBytes(8).toString('hex')}`;
    let it = null;
    try {
      it = userTodos.add(o.conv ? `claude:${o.conv}` : 'vault', {
        origin: 'vault', kind: 'action', urgency: 'normal', by: 'agent', sessionName: who || null, jobId,   // NO expiresAt: a job waits for its owner (design D1); jobId: the job's Clear content clears this card's words too (src/server/record-clear.js — its cascade finds a job's items by it; resolveByJob never closes a decision row: its ask-over is the door's own)
        text: card.text, detail: card.detail, i18n: card.i18n, facts: card.facts,
        action: { type: 'vault-job-ask', ...fieldsOf({ askId, jobId, conv, rev: 1, ids }) },   // = VJ.ASK_TYPE (spelled for the approval census's grep) — ids and the revision only
      });
    } catch (e) { log(`[vault-job] the approval card of ${jobId} could not be filed (${(e && (e.code || e.name)) || 'error'})`); }
    if (!it || !it.id) { refuseLater(jobId, named('ask_unfiled')); return; }
    asks.set(askId, { askId, todoId: it.id, jobId, conv, rev: 1, entries: ids });
    for (const x of need) audit({ op: 'ask', job: jobId, entry: x.ref, conv, askId });
  }

  /** THE PERSON ANSWERS a card (src/routes/vault.js — `person`: a bearer never reaches here), carrying the card's revision it
   *  drew (`rev` — an earlier one ⇒ `job_card_changed`, nothing written: no one approves a secret they did not see). allow ⇒
   *  `reauthed` (this page's 验证是你 — once a card) or nothing; the job's id joins the owner conversation's member of EVERY
   *  entry's row (the ONE writer), all or nothing, and the card closes `allowed` · deny ⇒ the card closes `denied`, the
   *  conversation × each entry is quiet 10 minutes, the job is refused. → { ok: true, outcome, job } | a refusal by name. */
  function answer(askId, { answer: a, reauthed = false, by = 'user', person = false, rev = null } = {}) {
    const id = String(askId || '');
    if (!VJ.ASK_ID_RE.test(id)) return named('ask_unknown');
    // B-44f3: the held store — never «that request is gone» over an unread list: refused by name (503), try once it reads
    if (userTodos && userTodos.isHeldUnread?.()) return { ok: false, code: 'todos-unread', words: userTodos.unreadRefusal("answering a Background job's approval card") };
    index();
    const q = asks.get(id);
    if (!q) return named(settled.has(id) ? 'ask_settled' : 'ask_unknown');
    // round wjgchwl6a (5): the press WARMS the copies too (never awaited — a press before they are read keeps every id: it only over-keeps)
    try { if (jm && typeof jm.readCopies === 'function') jm.readCopies(); } catch { /* the keep names every id the copies are not read for */ }
    const it = userTodos && typeof userTodos.get === 'function' ? userTodos.get(q.todoId) : null;
    if (!it || it.status !== 'open' || !it.action || it.action.type !== VJ.ASK_TYPE || it.action.askId !== id) { forget(q); return named('ask_settled'); }   // the belt: still open, still this card's
    if (a !== 'allow' && a !== 'deny') return named('bad_job_answer');
    if (Number(rev) !== q.rev && !(q.legacy && rev == null)) return named('job_card_changed', { rev: q.rev });   // row B-ae8c r13035: the job card's own code; 主开发 r2528 (e): the card drawn again since — nothing written (a legacy card carries no revision: it was never drawn again)
    const job = jm ? jm.jobs.get(q.jobId) : null;
    const drawn = q.entries, lines = (op, extra = {}) => { for (const e of drawn) audit({ op, job: q.jobId, entry: refOf(q.jobId, e).ref, ...extra, askId: id }); };   // ONE line an entry, the card's one askId
    const over = (code) => { const keys = keysOf(q); settle(q, 'ask-over'); lines('over'); return named(code, keys ? { key: keys } : {}); };
    if (!job && jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) return { ok: false, code: 'records-unread', words: jm.lockHeldWords() };   // B-f276 (s1126, r5017): the lock HELD — the engine could not look for the job: the hold by name, the card stays open, nothing settled or written
    // B-f276 family unit 2 (the census's J2): jobs.json HELD — its memory is EMPTY because it is unread, never «the job is over»: the
    // press is refused by name and the card stays open (it is judged once the records read)
    if (!job && jm && jm._unread && jm._unread.store) return { ok: false, code: 'records-unread', words: typeof jm.unreadWords === 'function' ? jm.unreadWords() : 'the Background Work records cannot be read right now' };
    // the reader table (r3230): after a TORN lift a job a kept copy of the torn bytes still names is UNKNOWN, never «over» — refused by
    // name, the card stays (it ends when the copy is put back, or cleared: then the job is truly gone)
    if (!job && jm && typeof jm.namedByCopy === 'function' && jm.namedByCopy(String(q.jobId))) return { ok: false, code: 'records-unread', words: 'the job that asked is no longer listed (its records were damaged and a kept copy still names it) — this card stays until that copy is put back or cleared' };
    if (!job) return over('ask_over');
    const fact = person ? { decidedBy: 'person', decidedAt: now() } : null;
    const who = String(by || 'user').slice(0, 40);
    if (a === 'deny') {
      settle(q, 'denied', fact);
      for (const e of q.entries) quiet.set(`${convOf(q)}\n${e}`, { conv: convOf(q), entry: e, until: now() + VJ.DENY_QUIET_MS, at: ownerSince(job.owner) });   // (never the time of the press: its id may have changed before it, unheard of here)
      lines('deny', { conv: convOf(q), by: who });
      try { jm.vaultRefused(q.jobId, named('vault_denied', { key: keysOf(q) })); } catch (e) { log(`[vault-job] the denial of ${q.jobId} could not refuse it (${(e && e.message) || e})`); }
      return { ok: true, outcome: 'denied', job: q.jobId };
    }
    if (showsLess(q)) return named('card_not_whole');   // row B-60d4: nobody allows what their card does not show; the redraw (above) makes it answerable
    if (reauthed !== true) return named('reveal_needs_password');
    // THE RE-CHECK at the press (the adversarial read): the job still waits (a card of a job that left its wait is over — never a
    // grant for a job that will not start), and the entry is still in the vault (a deleted entry's id is never approved: a later
    // entry of the same name would inherit it)
    const waits = (j) => j && j.state === 'waiting';
    if (!(waits(job) || (job.kind === 'cron' && job.desiredUp !== false && job.state !== 'failed'))) return over('ask_over');
    for (const e of q.entries) if (!entryOf({ store: 'secrets', field: 'secret', entry: refOf(q.jobId, e).entry })) return over('entry_unknown');
    const g = store();
    if (!g || typeof g.set !== 'function') return named('not_written');
    // ALL OR NOTHING (主开发 r2528 (b)): every entry's row takes the job, or nothing is written — a full row refuses the press naming
    // its entry and what to do in the same sentence (the recipe, not only the refusal)
    const at = now(), plan = [];
    for (const e of q.entries) {
      const row0 = rowsFor(e)[0] || null;
      const next = VJ.memberWith(row0, convOf(q), q.jobId, { keep: (x) => !!(jm && (jm.jobs.has(x) || (typeof jm.namedByCopy === 'function' && jm.namedByCopy(String(x))))), at });   // B-f276 family unit 2 (r3115 (2)): a job a kept copy of torn jobs.json names keeps its place   // the ids of jobs gone (archived, collected) leave as it is written
      if (!next) { const label = entryLabelOf(refOf(q.jobId, e).entry); return { ok: false, code: 'too_many_jobs', words: VJ.fullRowWords(label), entry: label }; }
      plan.push({ e, row0, next });
    }
    // B-574d: the job starts on an approval that is ON DISK (grants-store.js landing): the re-judge, the card's close and the answer come behind the landing; not on disk ⇒ the store took it back, the card stays open to press again
    if (answering.has(id)) return named('ask_settled');   // a second press while the first one's rows are on their way
    const air = { jobId: q.jobId, wrote: [], goes: false, off: false, undo: () => {
      if (air.off) return; air.off = true;
      for (const e of air.wrote) { const next = VJ.memberWithout(rowsFor(e)[0] || null, q.jobId), w = next.changed ? write(e, next, who) : { ok: true }; if (!w.ok) log(`[vault-job] ${q.jobId}: an approval that was denied before it was on the disk could not be taken back (${w.code})`); }
    } };
    answering.set(id, air);
    const rev0 = q.rev, put = () => {
      const done = [];
      for (const x of plan) {
        if (x.next.same) continue;
        let w = null;
        // each write NARROWED (no re-judge between them — the review: a job started by the first row and then a failed second one
        // would have run on a half approval); ONE re-judge once every row landed, below
        try { w = TRAIL.saying({ ask: q.todoId, how: 'card' }, () => narrow(() => g.set(VJ.DOOR, x.e, { to: x.next.to, except: x.next.except }, 'user'))); } catch (e) { w = { ok: false, code: 'not_written', error: (e && e.message) || 'write failed' }; }
        if (!w || !w.ok) {   // what this press wrote is taken back (narrowing: no re-judge) — nothing stays half-approved
          for (const d of done.reverse()) { try { WHO.as(WHO.hub('rolled-back'), () => narrow(() => (d.row0 ? g.set(VJ.DOOR, d.e, { to: d.row0.to || [], except: d.row0.except || [] }, 'user') : g.remove(VJ.DOOR, d.e, 'user')))); } catch (e2) { log(`[vault-job] ${q.jobId}: a half-written approval could not be taken back (${(e2 && e2.message) || e2})`); } }
          return { ok: false, code: (w && w.code) || 'not_written', error: (w && w.error) || 'the approval could not be saved — nothing changed' };
        }
        done.push(x);
      }
      air.wrote = done.map((x) => x.e);
      return { ok: true };
    };
    const then = () => {
      const it1 = userTodos.isHeldUnread?.() ? it : userTodos.get(q.todoId); if (!it1 || it1.status !== 'open') air.undo();   // (closed, and nobody said so here)
      if (air.off) return null;
      air.goes = true;   // the ONE re-judge starts the job synchronously: its start closes the job's OTHER cards, never this one. Also where this press had nothing to write (approved before): whoever judged the job meanwhile was told to wait for this landing (gate)
      for (const fn of changeFns) { try { fn('vault-approved'); } catch (e) { log(`[vault-job] ${q.jobId}: the re-judge after its approval failed (${(e && e.message) || e})`); } }
      if (q.rev === rev0) settle(q, 'allowed', fact);   // (drawn again meanwhile: it asks for what this press did not show, and stays open)
      lines('allow', { conv: convOf(q), by: who });
      // what the press did, said (the adversarial read: «starts» for a job whose start was refused): the job's state after the
      // row's change — running, still waiting (another entry's approval, the unlock) or refused at its start (its card says why)
      return { ok: true, outcome: 'allowed', job: q.jobId, state: String(job.state || ''), waitFor: job.state === 'waiting' ? job.waitFor || null : null };
    };
    let out = null;
    try { out = landing(g, put, then); } finally { if (!(out && typeof out.then === 'function')) answering.delete(id); }
    const word = (r) => (air.off ? named('ask_settled') : r);
    return out && typeof out.then === 'function' ? out.finally(() => answering.delete(id)).then(word) : word(out);
  }

  /** the job removed or stopped (the engine): its open cards close `ask-over` — a later start asks again */
  function askOver(jobId) {
    const j = String(jobId || '');
    if (!j) return 0;
    index();
    let n = 0;
    for (const q of [...asks.values()]) if (q.jobId === j && !(answering.get(q.askId) || {}).goes) { settle(q, 'ask-over'); for (const e of q.entries) audit({ op: 'over', job: j, entry: refOf(j, e).ref, askId: q.askId }); n++; }
    return n;
  }

  // THE ITEM AND THE ASK ARE ONE STATE: a card closed by any other door (a Clear content, a bulk close) refuses its job by name
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, { status } = {}) => {
      const q0 = recordOf(it);
      if (!q0 || settling.has(it.id) || status === 'open') return;
      const q = asks.get(q0.askId);
      if (!q || q.todoId !== it.id) return;
      forget(q);
      for (const e of q.entries) audit({ op: 'over', job: q.jobId, entry: refOf(q.jobId, e).ref, askId: q.askId, closed: String(status || '').slice(0, 20) });
      try { if (jm) jm.vaultRefused(q.jobId, named('ask_closed', { key: keysOf(q) })); } catch { }
    });
  }

  // A LOCK WITHDRAWS EVERY UNANSWERED CARD (主开发 r1665 — the lock's «asks» consequence, decision ③ of lane vault-manual-and-lock;
  // test-vault-engine's census): each open approval card closes «vault_locked» by THIS door (its own close: never «closed elsewhere»,
  // so its job is not refused); the job keeps WAITING — a lock stops no job (decision ④) — and at the unlock the engine judges it
  // again (onChange's 'vault-unlocked') and files ONE new card. A card being answered finishes its answer. While For you is held
  // unread the withdraw is OWED to its read (one, in memory: a restart is no lock act — the paste door's rule). THE WITHDRAW IS THE
  // LOCK'S (主开发 r1874, round w7w1lo9et's MUST): when its moment comes — at once, or at the read it was owed to — it withdraws ONLY
  // if the vault is locked THEN: an unlock before the read leaves every card as the file holds it (closing one over an open vault
  // left its job waiting with no card to press — the owed re-judge had already run against that open card)
  let lockAtRead = false;
  const withdrawAll = () => {
    if (stateOf() !== 'locked') return;
    index();
    for (const q of [...asks.values()]) if (!answering.has(q.askId)) { settle(q, 'vault_locked'); for (const e of q.entries) audit({ op: 'over', job: q.jobId, entry: refOf(q.jobId, e).ref, askId: q.askId, why: 'locked' }); }
  };
  if (typeof vault.onLock === 'function') vault.onLock(() => {
    if (userTodos && userTodos.isHeldUnread?.() && typeof userTodos.whenRead === 'function') { if (!lockAtRead) { lockAtRead = true; userTodos.whenRead(() => { lockAtRead = false; withdrawAll(); }, "the vault lock's withdraw of the Background jobs' approval cards"); } return; }
    withdrawAll();
  });

  // ── TAKEN BACK (lane vault-job-approval, decision ④ — revoke / delete STOPS; a lock stops NO job: its lock road above only withdraws the cards) ──
  const JOB_RE = /^jb-[0-9a-f]{8}$/;
  // a NARROWING write (a take-back, a removed job, a deleted entry) re-judges nothing: it can start no job, and a re-judge
  // there would file again the cards of the very job being removed or stopped (the second adversarial read)
  const narrow = (fn) => { narrowing++; try { return fn(); } finally { narrowing--; } };
  const write = (id, next, by) => {
    const g = store();
    if (!g || typeof g.set !== 'function') return named('not_written');
    let w = null;
    try { w = narrow(() => g.set(VJ.DOOR, id, { to: next.to, except: next.except }, by, { taking: true })); } catch (e) { w = { ok: false, code: 'not_written', error: (e && e.message) || 'write failed' }; }
    return w && w.ok ? { ok: true } : { ok: false, code: (w && w.code) || 'not_written', error: (w && w.error) || 'the approval could not be changed — nothing changed' };
  };
  // row B-1ec1 slice B follow (主开发 r14450 R3 a, r14455 form 2): THE TAKING-BACK GOES BY A PRESS's ROAD — before the engine's vaultRevoked (as
  // it stands: synchronous, its boolean and its words) the door awaits the records of each job it stops and of each live child of a schedule
  // (the engine's vaultReady, inside the records' bound — never longer): «the job is stopped» is said only of a stop made. Nothing owed: at once,
  // as before. `fail`: what a count answers if the act threw after the wait (said in the journal) — revoke's own answers leave a throw to the route
  // 主开发 r15192 (2): THE DOOR's WORDS FOLLOW THE FACT, settled last (after the wait below): `stopped` — the stop was made; `running` — it was not and
  // the job, or a schedule's live run, runs on (the engine's vaultStillRuns); neither — nothing of it ran. `say(what)`: an answer whose own fixed
  // words name the stop is written from it, so «the job was stopped» never stands beside a stop that was not made. A count is handed back as it is
  const told = (id, a) => {
    if (!a || typeof a.stopped !== 'boolean') return a;
    let running = false; try { running = !a.stopped && !!jm && typeof jm.vaultStillRuns === 'function' && jm.vaultStillRuns(id) === true; } catch { running = false; }
    const { say, ...rest } = a;
    return { ...rest, ...(running ? { running: true } : {}), ...(typeof say === 'function' ? { error: say(a.stopped ? 'the job was stopped' : running ? 'the job still runs: it was not stopped' : 'nothing of the job was running') } : {}) };
  };
  // 主开发 r15165 (e): …and a stop whose signal still waits for the machine's list (known at its intent's landing: the engine's vaultStopWaits, null
  // where nothing is waited for) is not «stopped» in the person's answer; a count is handed back as it is
  const signalled = (ids, a) => { const w = a && a.stopped === true && jm && typeof jm.vaultStopWaits === 'function' ? jm.vaultStopWaits(ids[0]) : null; return w ? w.then((waits) => told(ids[0], waits ? { ...a, stopped: false } : a)) : told(ids[0], a); };
  const afterReady = (ids, act, fail) => {
    const p = jm && typeof jm.vaultReady === 'function' ? jm.vaultReady(ids) : null;
    const fn = () => signalled(ids, act());
    if (!p) return fn();
    const q = p.then(fn, fn);
    return fail === undefined ? q : q.catch((e) => { log(`[vault-job] a take-back after its records' wait failed (${(e && e.code) || (e && e.name) || 'an error'})`); return fail; });   // r14484 (3): the error's code, else its name — never its message
  };
  /** THE PERSON TAKES IT BACK (✕ on the Vault row's job chip or the job card — src/routes/vault.js person()): the job leaves the
   *  entry's row through the ONE writer and is STOPPED at once (a ✕ that left it running would be a control that lies); its
   *  owner conversation is told once (the engine's vaultRevoked); its next start asks again. → {ok, outcome, job, stopped} */
  function revoke(entry, jobId, { by = 'user' } = {}) {
    const id = String(entry || ''), j = String(jobId || '');
    if (!VJ.entryOfRow(id) || !JOB_RE.test(j)) return named('bad_revoke');
    if (jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) return { ok: false, code: 'records-unread', words: jm.lockHeldWords() };   // B-f276 (主开发 r5074 (1)): the lock HELD — the job cannot be looked up nor stopped: refused by the hold's name, nothing written (its siblings' law)
    // row B-1ec1 slice E (主开发 r15208): jobs.json not read yet, or held — the same: with its approval written off, a job this engine does not know of yet ran on, unstopped
    if (jm && jm._unread && jm._unread.store) return { ok: false, code: 'records-unread', words: typeof jm.unreadWords === 'function' ? jm.unreadWords('a job\'s approval cannot be taken back while the job records cannot be read') : 'the Background Work records cannot be read right now' };
    const row0 = rowsFor(id)[0] || null;
    if (row0 && !Array.isArray(row0.to)) {   // an unreadable grants store (its fail-closed row): no approval can start the job — and the ✕ still STOPS it (decision ④), said
      return afterReady([j], () => {   // r14455: the job's records answered first (afterReady)
        let stopped = false;
        try { stopped = !!(jm && jm.vaultRevoked(j, VJ.stopWords('revoked', entryLabelOf(VJ.entryOfRow(id))))); } catch { }
        return { ok: false, code: 'store_unreadable', stopped, say: (what) => `the approvals could not be read (data/grants.json) — ${what}; nothing was written` };
      });
    }
    const next = VJ.memberWithout(row0, j);
    if (!next.changed) return named('not_approved');
    const w = write(id, next, String(by || 'user').slice(0, 40));
    if (!w.ok) return w;
    audit({ op: 'revoke', job: j, entry: id, by: String(by || 'user').slice(0, 40) });
    return afterReady([j], () => {   // r14455: the job's records answered first (afterReady)
      let stopped = false;
      try { stopped = !!(jm && jm.vaultRevoked(j, VJ.stopWords('revoked', entryLabelOf(VJ.entryOfRow(id))))); } catch (e) { log(`[vault-job] the revoke of ${j} could not stop it (${(e && e.message) || e})`); }
      return { ok: true, outcome: 'revoked', job: j, stopped };
    });
  }
  /** THE JOB CARD'S ✕ (主开发 r2528 (d)): it takes back ALL of the job's approvals — the job leaves every row that names it
   *  (each through the ONE writer, narrowing), ONE stop, ONE notice naming them. → {ok, outcome, job, stopped, entries} */
  function revokeAll(jobId, { by = 'user' } = {}) {
    const j = String(jobId || '');
    const job = jm && JOB_RE.test(j) ? jm.jobs.get(j) : null;
    if (!job && jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) return { ok: false, code: 'records-unread', words: jm.lockHeldWords() };   // B-f276 (s1126, r5017): the lock HELD — the engine could not look for the job: the hold by name, the card stays open, nothing settled or written
    // B-f276 family unit 2 (round wgbjnr750): jobs.json HELD — the job is unknown, never «a bad revoke»: refused by name, nothing taken back
    if (!job && jm && jm._unread && jm._unread.store) return { ok: false, code: 'records-unread', words: typeof jm.unreadWords === 'function' ? jm.unreadWords('a job\'s approvals cannot be taken back while the job records cannot be read') : 'the Background Work records cannot be read right now' };   // its own words: the press's line above is a control's anchor
    if (!job) return named('bad_revoke');
    // EVERY vault-job row that names the job (主开发 r2666 (2)) — an approval of an entry the job has since dropped never outlives the
    // card's take-back — and the entries it declares now (a row the store cannot list is still asked by its id)
    const g0 = store();
    let all = [];
    try { all = g0 && typeof g0.rowsOfDoor === 'function' ? (g0.rowsOfDoor(VJ.DOOR) || []) : []; } catch { all = []; }
    const named0 = all.filter((row) => (Array.isArray(row && row.to) ? row.to : []).some((m) => m && Array.isArray(m.jobs) && m.jobs.map(String).includes(j))).map((row) => String(row.resource || ''));
    const ids = [...new Set([...named0, ...VJ.refsOf(job).map((r) => VR.parseRef(r.ref)).filter(Boolean).map((p) => p.id)])].filter(Boolean);
    const who = String(by || 'user').slice(0, 40), labels = [];
    let n = 0;
    for (const id of ids) {
      const row0 = rowsFor(id)[0] || null;
      if (row0 && !Array.isArray(row0.to)) {   // an unreadable grants store: nothing written — the ✕ still STOPS the job (decision ④), said
        return afterReady([j], () => {   // r14455: the job's records answered first (afterReady)
          let stopped = false;
          try { stopped = !!(jm && jm.vaultRevoked(j, VJ.stopWords('revoked', entryLabelOf(VJ.entryOfRow(id))))); } catch { }
          return { ok: false, code: 'store_unreadable', stopped, say: (what) => `the approvals could not be read (data/grants.json) — ${what}; nothing was written` };
        });
      }
      const next = VJ.memberWithout(row0, j);
      if (!next.changed) continue;
      const w = write(id, next, who);
      if (!w.ok) {   // the review: a part taken back is a take-back — the job STOPS (decision ④), and the answer says how much was written
        if (!n) return w;
        return afterReady([j], () => {   // r14455: the job's records answered first (afterReady)
          let stopped = false;
          try { stopped = !!(jm && jm.vaultRevoked(j, VJ.stopWords('revoked', labels.length > 1 ? `${labels[0]} and ${labels.length - 1} more` : labels[0]))); } catch { }
          return { ok: false, code: w.code || 'not_written', stopped, entries: n, say: (what) => `${n} of its approvals were taken back and ${what}; the rest could not be written — press ✕ again` };
        });
      }
      audit({ op: 'revoke', job: j, entry: id, by: who, all: true });
      labels.push(entryLabelOf(VJ.entryOfRow(id))); n++;
    }
    if (!n) return named('not_approved');
    return afterReady([j], () => {   // r14455: the job's records answered first (afterReady)
      let stopped = false;
      try { stopped = !!(jm && jm.vaultRevoked(j, VJ.stopWords('revoked', labels.length > 1 ? `${labels[0]} and ${labels.length - 1} more` : labels[0]))); } catch (e) { log(`[vault-job] the revoke of ${j} could not stop it (${(e && e.message) || e})`); }
      return { ok: true, outcome: 'revoked', job: j, stopped, entries: n };
    });
  }
  /** AN ENTRY IS DELETED (the Vault window's 删除 — src/server/vault-paste-door.js dropEntry / dropAgentEntry), in two steps around the engine's
   *  secretDrop: `dropRow(id)` FIRST — the entry's vault-job row is removed (a delete never leaves an approval dangling; a write
   *  that fails refuses the whole delete, as the vault-use row's does) → {ok, jobs:[ids]}; then `entryGone(id)` — every job that
   *  names the entry stops (a running one: stopped, its owner told once; a waiting one: refused `entry_unknown`, its card over). */
  function dropRow(entry, { by = 'user' } = {}) {
    const id = String(entry || '');
    const row = rowsFor(id)[0] || null;
    const jobs = [...new Set((Array.isArray(row && row.to) ? row.to : []).flatMap((m) => (m && Array.isArray(m.jobs) ? m.jobs.map(String) : [])))];
    const g = store();
    if (!row) { g?.asItStands?.(VJ.DOOR, id); return { ok: true, jobs }; }   // (B-574d: as above, its going may be on its way yet)
    if (!g || typeof g.remove !== 'function') return named('not_written');
    let w = null;
    try { w = narrow(() => g.remove(VJ.DOOR, id, String(by || 'user').slice(0, 40))); } catch (e) { w = { ok: false, code: 'not_written', error: (e && e.message) || 'write failed' }; }
    if (!w || !w.ok) return { ok: false, code: (w && w.code) || 'not_written', error: (w && w.error) || 'the approvals of that entry could not be removed — nothing was deleted' };
    audit({ op: 'drop', entry: id, jobs, by: String(by || 'user').slice(0, 40) });
    return { ok: true, jobs };
  }
  /** WHY THE ENGINE HAS NO RECORDS IN HAND NOW: its lock is held (B-f276), or — row B-1ec1 slice E (主开发 r15208) — its start still reads them, or failed, or jobs.json
   *  is held; null when it has them. The jobs that name an entry cannot be looked up then, and none found is no «none» */
  const notRead = () => (typeof jm.lockHeldWords === 'function' && jm.lockHeldWords() ? 'its lock is held' : (typeof jm.heldReason === 'function' && jm.heldReason()) || null);
  function entryGone(entry, { label = null, why = 'deleted' } = {}) {
    const id = String(entry || '');
    if (!jm || !VJ.entryOfRow(id)) return 0;
    // B-f276 (主开发 r5074 (1)): NOT READ — the jobs that name the entry cannot be looked up: their stop is OWED, done once the engine has read its
    // records (afterLift), never dropped (the vault's delete is already done: its use is refused at the vault meanwhile)
    if (notRead()) { owedGone.set(id, { label, why }); log(`[vault-job] the entry ${id} is gone while Background Work has no job records in hand (${notRead()}) — the jobs that name it are stopped once it reads`); return 0; }
    const words = VJ.stopWords(why === 'revoked' ? 'revoked' : 'deleted', label || VJ.entryOfRow(id));
    const names = (job) => VJ.refsOf(job).some((r) => { const p = VR.parseRef(r.ref); return !!p && p.id === id; });
    return afterReady([...jm.jobs.values()].filter(names).map((x) => x.id), () => {   // r14455: the records of the jobs it stops answered first (afterReady)
      let n = 0;
      for (const job of [...jm.jobs.values()]) {
        if (!names(job)) continue;
        const parent = job.cronParent ? jm.jobs.get(job.cronParent) : null;
        if (parent && names(parent) && parent.state !== 'failed' && parent.desiredUp !== false) continue;   // its cron stops it (and its owner is told once — the cron's)
        try { if (jm.vaultEntryGone(job.id, words)) n++; } catch (e) { log(`[vault-job] ${job.id}: its deleted entry could not stop it (${(e && e.message) || e})`); }
      }
      return n;
    }, 0);
  }
  /** A JOB REMOVED OR ITS CONTENT CLEARED (the engine's rm / clearJobs): its id leaves every vault-job row (a later job — a new id —
   *  asks again; a cleared one's next start asks again) → the rows changed */
  /** row B-0b6d (the reader round): a USER NAME turned back to a masked kind — a job RUNNING with it was started with it out of its
   *  masker (its spec's `kept`), so it is STOPPED now through the take-back's own road (its owner told once); its approval stays, and
   *  its next start masks the value. A waiting job re-reads the kind at its start. → how many were stopped */
  function kindMasked(entry, { label = null } = {}) {
    const id = String(entry || '');
    if (!jm || !VJ.entryOfRow(id)) return 0;
    if (notRead()) { owedMasked.set(id, { label }); log(`[vault-job] ${id} turned back to a secret while Background Work has no job records in hand (${notRead()}) — its running jobs are stopped once it reads`); return 0; }   // r7504 (5): OWED, done at the lift (as a removed entry's)
    const words = VJ.stopWords('masked', label || VJ.entryOfRow(id));
    const names = (job) => VJ.refsOf(job).some((r) => { const p = VR.parseRef(r.ref); return !!p && p.id === id; });
    return afterReady([...jm.jobs.values()].filter((x) => names(x) && ['up', 'starting', 'awaiting-user'].includes(x.state)).map((x) => x.id), () => {   // r14455: the records of the jobs it stops answered first (afterReady)
      let n = 0;
      for (const job of [...jm.jobs.values()]) {
        if (!names(job) || !['up', 'starting', 'awaiting-user'].includes(job.state)) continue;
        try { if (jm.vaultRevoked(job.id, words)) n++; } catch (e) { log(`[vault-job] ${job.id}: its entry turned back to a secret could not stop it (${(e && e.message) || e})`); }
      }
      return n;
    }, 0);
  }
  function jobGone(jobIds) {
    const ids = (Array.isArray(jobIds) ? jobIds : [jobIds]).map(String).filter((x) => JOB_RE.test(x));
    const g = store();
    if (!ids.length || !g || typeof g.rowsOfDoor !== 'function') return 0;
    let rows = [];
    try { rows = g.rowsOfDoor(VJ.DOOR) || []; } catch { rows = []; }
    // every row the ids leave, in ONE write (the second adversarial read: one write per row per id was a storm of
    // grants.json writes for a clear of many jobs)
    const changes = [];
    for (const row of rows) {
      let cur = row, changed = false;
      for (const j of ids) { const next = VJ.memberWithout(cur, j); if (next.changed) { cur = { ...cur, to: next.to, except: next.except }; changed = true; } }
      if (changed) changes.push({ door: VJ.DOOR, resource: row.resource, to: cur.to, except: cur.except });
    }
    if (!changes.length) return 0;
    let w = null;
    try { w = narrow(() => (typeof g.setMany === 'function' ? g.setMany(changes, 'hub') : changes.reduce((r, c) => (r && r.ok ? g.set(c.door, c.resource, c, 'hub') : r), { ok: true }))); } catch (e) { w = { ok: false, code: 'not_written', error: (e && e.message) || 'write failed' }; }
    if (!w || !w.ok) { log(`[vault-job] ${ids.join(', ')}: their approvals could not be removed (${(w && w.code) || 'error'})`); return 0; }
    for (const c of changes) audit({ op: 'gone', jobs: ids, entry: c.resource, by: 'hub' });
    return changes.length;
  }

  // ── WHAT THE OWNER SEES (lane vault-job-approval, L2 — design-vault-service-secret) ─────────────────────────────────────────
  // a job's state as the Vault row's chip words it — CODES (the client words them in the viewer's language), never a sentence
  const stateCodeOf = (j) => (['up', 'starting', 'awaiting-user'].includes(j.state) ? 'running' : j.state === 'waiting' ? (j.waitFor === 'vault' ? 'waiting-vault' : 'waiting-approval') : j.state === 'scheduled' ? 'scheduled' : 'stopped');
  /** A Vault row's Background jobs (src/server/vault-contents.js list — the row's `jobs`): every job its vault-job row approves,
   *  each `{id, name (the engine's belted label — §93), kind, state (a code), starts (the starts it was handed the entry, the
   *  audit's tally — a cron's: its runs')}` | null when none. Ids, codes, counts and the belted name — never a value. */
  function rowFacts(row) {
    const id = String((row && row.id) || ''), entry = VJ.entryOfRow(id);
    if (!entry || !jm) return null;
    const r = rowsFor(id)[0] || null;
    const ids = [...new Set((r && Array.isArray(r.to) ? r.to : []).flatMap((m) => (m && Array.isArray(m.jobs) ? m.jobs.map(String) : [])))];
    if (!ids.length) return null;
    let counts = {};
    try { counts = (typeof vault.useCounts === 'function' && vault.useCounts()) || {}; } catch { counts = {}; }
    const per = (counts[entry] && counts[entry].jobs) || {};
    const out = [];
    for (const j of ids) {
      const job = jm.jobs.get(j);
      if (!job) continue;   // removed meanwhile — its id leaves the row at rm (jobGone)
      let label = j;
      try { label = jm.labelOf(job) || j; } catch { }
      const starts = Object.entries(per).reduce((n, [k, v]) => { const c = k === j ? null : jm.jobs.get(k); return n + (k === j || (c && c.cronParent === j) ? Number(v) || 0 : 0); }, 0);
      out.push({ id: j, name: String(label).slice(0, 160), kind: job.kind, state: stateCodeOf(job), starts });
    }
    return out.length ? out : null;
  }
  /** A job's vault values as its card names them (the person's GET /api/jobs — never an agent's view): `[{name, ref, id, label,
   *  approved}]` — the --vault NAME, its reference, the entry's row id, its Vault name (the owner's own words) and whether a
   *  vault-job row approves THIS job on it (the card's ✕ takes that back; a value the conversation put needs none — no ✕) */
  function usesOf(job) {
    const jid = VJ.askJobIdOf(job);
    const refs = VJ.refsOf(job);
    if (refs.length) index();
    const open = [...asks.values()].filter((q) => q.jobId === jid);
    return refs.map((x) => {
      const p = VR.parseRef(x.ref);
      const row = p ? rowsFor(p.id)[0] || null : null;
      const approved = (Array.isArray(row && row.to) ? row.to : []).some((m) => m && Array.isArray(m.jobs) && m.jobs.map(String).includes(jid));
      const q = p ? open.find((c) => c.entries.includes(p.id)) : null;   // its OPEN approval card (the job card's «Open For you» opens THAT item — 主开发 r850 item 4)
      return { name: x.name, ref: x.ref, id: p ? p.id : null, label: p ? entryLabelOf(p.entry) : x.ref, approved, ...(q ? { card: q.todoId } : {}) };
    });
  }

  const bindJobs = (engine) => { jm = engine || null; };
  const owedGone = new Map();   // B-f276 (r5074 (1)): entries gone while the jobs engine held its lock — their jobs' stop, owed
  /** the engine has read its records (the end of its start, the lift of its lock or of a held jobs.json: src/jobs.js _vaultOwedDo): every owed stop is done now, once */
  const owedMasked = new Map();   // row B-0b6d (r7504 (5)): user names turned back to a secret while the lock was held — their running jobs' stop, owed
  const afterLift = () => { const owed = [...owedGone]; owedGone.clear(); const om = [...owedMasked]; owedMasked.clear(); const all = [...owed.map(([id, o]) => entryGone(id, o)), ...om.map(([id, o]) => kindMasked(id, o))], sum = (ns) => ns.reduce((n, x) => n + (Number(x) || 0), 0); return all.some((x) => x && typeof x.then === 'function') ? Promise.all(all).then(sum) : sum(all); };   // r14455: a stop after its records' wait answers its count then (each never rejects)
  return { gate, payload, noteUses, blocked, waited, onChange, ask, answer, askOver, revoke, revokeAll, dropRow, entryGone, kindMasked, jobGone, rowFacts, usesOf, bindJobs, factsLanded, afterLift };
}

module.exports = { create, programFacts, pastWrapper, newReadState, FACTS_MS, WRAP_GRAMMAR };
