'use strict';
/**
 * THE VAULT'S CONTENTS (lane vault-contents-window, 2026-10-19 — the owner: "vault 能不能加一个查看现在所有存储内容的功能，
 * 类似 google password manager，需要输入密码才能查看一段时间"). ORCH tier: the Vault window's server half.
 *
 *   · `list()` — every sealed store's masked rows (each store's own `vaultRows()`; src/vault-inventory.js makes the rows:
 *     named fields only, a length class for the value) while the vault is unlocked or not set up; LOCKED ⇒ no rows (the
 *     window says unlock first).
 *   · THE REVEAL WINDOW — `startReveal(who, password)`: the second password again (the engine's `confirm`: the unlock's
 *     pace and counters, nothing unlocked) opens a FIXED 5-minute window for ONE PAGE of one sign-in, in memory only:
 *     `who` = the sign-in cookie's handle (src/auth.js signInHandle), and the answer carries a random PAGE SECRET the page
 *     keeps in its memory (verify r1: a hub with no sign-in shared ONE window with every local process; a second tab of
 *     the same sign-in shared it too) — the window's key is (who, the secret's hash). Never extended by activity; a lock
 *     ends it (the window carries the engine's epoch, which moves at every lock and unlock); a wall clock stepped back
 *     cannot stretch it (a monotonic stamp bounds it too). lane vault-manual-and-lock (decision ③, the lock's first
 *     consequence): a lock act CLOSES every window at once (`vault.onLock` — test-vault-engine's census), and a 验证是你 still
 *     checking the password when the vault locks opens none (its epoch moved under it: `vault_locked`).
 *   · `reveal(who, page, id)` — inside the window, ONE value for ONE row reference (never a list), paced 20 a minute per
 *     sign-in and 60 for the whole vault, audited as `vault-reveal` {who, ip, store, entry, field} in
 *     data/vault-audit.jsonl — never the value. `revealRecord(who, page, store, entry)` = the same door for ONE record a
 *     store hands whole (a mount's edit dialog: audited with field `*`).
 *   · Nothing here broadcasts: a value rides its one HTTP answer and nothing else (no StateSync, no WS).
 */
const crypto = require('crypto');
const { performance } = require('perf_hooks');
const VI = require('../vault-inventory.js');
const T = require('../totp.js');

/**
 * @param {object} o
 * @param {object} o.vault  the engine (src/server/vault-engine.js): state, epoch, confirm, lastUse, noteUse, audit
 * @param {Object<string, () => ({ vaultRows: () => object[], vaultReveal: (entry: string, field: string) => (string|null) } | null)>} o.sources
 *        per store id (src/vault-inventory.js STORES): a GETTER — a store this instance does not run answers null
 * @param {() => number} [o.mono]  a monotonic clock (ms) — suites pass their own
 * @param {(row: object) => ({can: boolean, open: boolean} | null)} [o.runFacts]  lane vault-run-door: a row's «Usable by agent
 *        runs» (may it be opened, is it open — src/server/vault-run-door.js rowFacts); null = no run door on this hub
 */
function create({ vault, sources = {}, now = () => Date.now(), mono = () => performance.now(), runFacts = null, jobFacts = null, forgetApprovals = null, onDecrypted = null } = {}) {   // onDecrypted: B-0830 U3b — a decrypt that landed settles an agent's open decrypt card for the entry (the paste door's decryptedElsewhere)   // forgetApprovals: B-0830 U3a (b), r6120 — the run door's ONE forget door, asked after a decrypt's store landed   // jobFacts: lane vault-job-approval — a row's approved Background jobs (src/server/vault-job-door.js rowFacts)
  if (!vault) throw new TypeError('vault-contents: the vault engine is required');
  const windows = new Map();   // keyOf(who, page) → { who, startedAt, until, epoch, startedMono }
  const paced = new Map();     // who → the instants of its reveals answered in the last minute
  let all = [];                // the whole vault's (the ceiling)
  const sourceOf = (store) => { try { const g = sources[store]; const s = typeof g === 'function' ? g() : null; return s && typeof s.vaultRows === 'function' ? s : null; } catch { return null; } };
  const codeOf = (e) => String((e && (e.code || e.reason)) || 'error').slice(0, 60);
  const whoOf = (who) => String(who || 'sign-in-off').slice(0, 40);
  const pageOf = (page) => (typeof page === 'string' && VI.PAGE_RE.test(page) ? page : null);
  const keyOf = (who, page) => `${whoOf(who)}|${crypto.createHash('sha256').update(page).digest('hex').slice(0, 32)}`;
  function prune() {
    const t = now(), ep = vault.epoch(), m = mono();
    for (const [k, w] of windows) if (!(w.until > t) || w.epoch !== ep || !(m - w.startedMono < VI.REVEAL_MS)) windows.delete(k);
  }
  /** THIS page's window, or null — no page secret, no window (whatever the sign-in). */
  const windowOf = (who, page) => { prune(); const p = pageOf(page); return p ? windows.get(keyOf(who, p)) || null : null; };
  const verdictOf = (who, page) => VI.revealVerdict({ state: vault.state(), revealWindow: windowOf(who, page), epoch: vault.epoch(), now: now(), mono: mono() });

  /** This page's window as the page draws it: { open, leftMs }. */
  function windowFacts(who, page) {
    const v = verdictOf(who, page);
    return v.ok ? { open: true, leftMs: v.leftMs } : { open: false, leftMs: 0 };
  }

  function list() {
    const state = vault.state();
    if (state === 'locked') return { ok: true, state, stores: VI.GROUPS.map((s) => ({ store: s.store, label: s.label, count: 0, error: null, missing: false })), rows: [] };
    const listed = [], uses = {};
    for (const s of VI.GROUPS) {
      const src = sourceOf(s.store);
      if (!src) { listed.push({ store: s.store, rows: [], missing: true }); continue; }
      // 主开发 r11547 (family six): a store with its own LISTING road (the app logins: kept rows, read without a note; {reading: true}
      // while its first read runs) is listed by it — the window draws the reading state, never an empty list as if read (V8)
      if (typeof src.vaultList === 'function') { try { const r = src.vaultList() || {}; listed.push({ store: s.store, rows: Array.isArray(r.rows) ? r.rows : [], ...(r.reading ? { reading: true } : {}) }); } catch (e) { listed.push({ store: s.store, rows: [], error: codeOf(e) }); } uses[s.store] = typeof vault.lastUse === 'function' ? vault.lastUse(s.store) : null; continue; }
      try { listed.push({ store: s.store, rows: src.vaultRows() || [], held: typeof src.vaultHeld === 'function' ? (src.vaultHeld() || []) : [] }); }   // r3223 (3): what a hold kept out, said
      catch (e) { listed.push({ store: s.store, rows: [], error: codeOf(e) }); }
      uses[s.store] = typeof vault.lastUse === 'function' ? vault.lastUse(s.store) : null;
    }
    const inv = VI.inventoryOf(listed, { uses });
    if (typeof runFacts === 'function') inv.rows = inv.rows.map((r) => { let run = null; try { run = runFacts(r); } catch { run = null; } return run ? { ...r, run } : r; });   // lane vault-run-door: the row's switch
    if (typeof jobFacts === 'function') inv.rows = inv.rows.map((r) => { let jobs = null; try { jobs = jobFacts(r); } catch { jobs = null; } return Array.isArray(jobs) && jobs.length ? { ...r, jobs } : r; });   // lane vault-job-approval: its jobs' chips (each with its ✕)
    // U1c (主开发 r4774 B): the sealed files the record does not name — their count, sizes and dates (never an id): the window's one line
    const kept = typeof vault.keptFacts === 'function' ? vault.keptFacts() : null;
    return { ok: true, state, ...inv, ...(kept && kept.count > 0 ? { kept } : {}) };
  }

  /** 「验证是你」: the second password again ⇒ a 5-minute window for THIS page (its secret is in the answer, once). */
  async function startReveal(who, password, { ip = null } = {}) {
    const st = vault.state();
    if (st === 'not_set_up') return { ok: false, code: 'vault_not_set_up' };
    if (st !== 'unlocked') return { ok: false, code: 'vault_locked' };
    const ep0 = vault.epoch();
    const r = await vault.confirm(password, { ip, who: whoOf(who) });
    if (!r || !r.ok) return r || { ok: false, code: 'error' };
    if (vault.epoch() !== ep0 || vault.state() !== 'unlocked') return { ok: false, code: 'vault_locked' };   // locked while the password was checked: the pending window is forgotten
    const page = crypto.randomBytes(16).toString('hex');
    const t = now();
    windows.set(keyOf(who, page), { who: whoOf(who), startedAt: t, until: t + VI.REVEAL_MS, epoch: vault.epoch(), startedMono: mono() });
    vault.audit('vault-reveal-window', { who: whoOf(who), ip, by: 'human' });
    return { ok: true, leftMs: VI.REVEAL_MS, page };
  }

  /** The window + the pace for one answer. → { ok, leftMs } | the refusal. */
  function door(who, page, ip) {
    const v = verdictOf(who, page);
    if (!v.ok) return v;
    const t = now(), w = whoOf(who);
    const mine = (paced.get(w) || []).filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    all = all.filter((x) => t - x < VI.REVEAL_PACE_MS && t >= x);
    const p = VI.paceVerdict(mine, t);
    const c = p.ok ? VI.paceVerdict(all, t, VI.REVEAL_PACE_CEILING) : p;
    if (!c.ok) { paced.set(w, mine); vault.audit('vault-reveal-paced', { who: w, ip }); return c; }
    mine.push(t); all.push(t); paced.set(w, mine);
    return v;
  }

  /** ONE value for ONE row, inside this page's window. */
  function reveal(who, page, id, { ip = null } = {}) {
    const ref = VI.parseRef(id);
    if (!ref) return { ok: false, code: 'not_found' };
    if (!VI.revealableOf(ref.store, ref.entry)) {   // int317: a machine's link token / a sealed file's key — refused by name, whatever the window
      vault.audit('vault-reveal-refused', { who: whoOf(who), ip, store: ref.store, entry: ref.entry, field: ref.field, code: 'not_revealable' });
      return { ok: false, code: 'not_revealable' };
    }
    const v = door(who, page, ip);
    if (!v.ok) return v;
    // lane lg-vault-file (B-0830, design q-058 §1 reveal): a FILE entry is never SHOWN — the owner DOWNLOADS it, inside the same
    // window, through the engine's ONE road (fileOpen); the bytes ride this answer once (base64), never its file key
    const ff = ref.store === 'secrets' && typeof vault.fileOf === 'function' ? vault.fileOf(ref.entry) : null;
    // the U1a cure: the engine reads a file OFF the main loop — this branch answers a promise (the route's person() awaits it;
    // every other reveal stays a plain answer)
    if (ff) return (async () => {
      const fo = typeof vault.fileOpen === 'function' ? await vault.fileOpen(ref.entry) : { ok: false, code: 'unreadable' };
      if (!fo || !fo.ok) { vault.audit('vault-reveal-unreadable', { who: whoOf(who), ip, store: ref.store, entry: ref.entry, field: ref.field, code: String((fo && fo.code) || 'unreadable').slice(0, 60) }); return { ok: false, code: String((fo && fo.code) || '').includes('vault_locked') ? 'vault_locked' : 'unreadable', why: (fo && fo.code) || null }; }
      let bytes;
      try { bytes = fo.bytes.toString('base64'); } finally { fo.bytes.fill(0); }
      if (typeof vault.noteUse === 'function') vault.noteUse(ref.entry, { by: 'human', door: 'vault-window' });
      vault.audit('vault-download', { who: whoOf(who), ip, by: 'human', store: ref.store, entry: ref.entry, field: ref.field, size: fo.file.size });   // the name and the size — never a byte
      return { ok: true, id: VI.refOf(ref.store, ref.entry, ref.field), file: fo.file, bytes, leftMs: v.leftMs };
    })();
    const src = sourceOf(ref.store);
    let value = null;
    try { value = src && typeof src.vaultReveal === 'function' ? src.vaultReveal(ref.entry, ref.field) : null; }
    catch (e) { vault.audit('vault-reveal-unreadable', { who: whoOf(who), ip, store: ref.store, entry: ref.entry, field: ref.field, code: codeOf(e) }); return { ok: false, code: 'unreadable', why: codeOf(e) }; }
    if (typeof value !== 'string') return { ok: false, code: 'not_found' };
    // lane vault-use-law: a use through the engine's ONE writer, in its ONE shape (the window is the door)
    if (typeof vault.noteUse === 'function') vault.noteUse(ref.store, { by: 'human', door: 'vault-window' });
    vault.audit('vault-reveal', { who: whoOf(who), ip, by: 'human', store: ref.store, entry: ref.entry, field: ref.field });
    return { ok: true, id: VI.refOf(ref.store, ref.entry, ref.field), value, leftMs: v.leftMs };
  }

  /** The same door for ONE record a store hands whole (a mount's edit dialog prefill): the window, the pace, the audit
   *  (`field: '*'`) — the caller reads the record itself only on { ok: true }. */
  function revealRecord(who, page, store, entry, { ip = null } = {}) {
    if (!VI.refOf(store, entry, 'record')) return { ok: false, code: 'not_found' };
    const v = door(who, page, ip);
    if (!v.ok) return v;
    if (typeof vault.noteUse === 'function') vault.noteUse(store, { by: 'human', door: 'vault-window' });
    vault.audit('vault-reveal', { who: whoOf(who), ip, by: 'human', store, entry: String(entry), field: '*' });
    return { ok: true, leftMs: v.leftMs };
  }

  /** U1c (主开发 r4774 B): THE OWNER's REMOVAL of the sealed files the record does not name — inside this page's window (the
   *  second password: 验证是你), paced as a reveal; the engine asks each file again at its own turn and writes the audit line. */
  async function removeKept(who, page, { ip = null } = {}) {
    if (typeof vault.keptRemove !== 'function') return { ok: false, code: 'not_found' };
    const v = door(who, page, ip);
    if (!v.ok) return v;
    const r = await vault.keptRemove({ who: whoOf(who), ip });
    return r && r.ok ? { ...r, leftMs: v.leftMs } : r;
  }

  /** B-0830 U3a (b), 主开发 r6120 — THE STANDING holders of a file entry: the members of «Who may use it…» live now (not expired,
   *  not paused), and the run switch — the durable grants, read FRESH for the decrypt dialog at its open and again at its press.
   *  `sig` names that list; grants the vault cannot read ⇒ `unknown` (the dialog says it cannot tell). Owner's page only. */
  /** B-0830 U3b: the FILE entry a decrypt names — the owner's `keyfile:<10 hex>` (its id is the 10 hex) or an agent's own
   *  `agent:<scope>/<name>` (an agent's card asks for it) — else null. */
  const fileEntryOf = (x) => { const v = String(x == null ? '' : x); return /^[0-9a-f]{10}$/.test(v) ? `keyfile:${v}` : /^keyfile:[0-9a-f]{10}$/.test(v) || /^agent:[A-Za-z0-9._:-]{1,128}\/[A-Za-z0-9._-]{1,64}$/.test(v) ? v : null; };
  function holdersOf(id) {
    const entry = fileEntryOf(id);
    if (!entry) return { ok: false, code: 'entry_unknown_id' };
    const l = list();
    if (!l || !l.ok) return { ok: false, code: (l && l.code) || 'vault_locked' };
    const row = (l.rows || []).find((r) => r.store === 'secrets' && r.entry === entry);
    if (!row) return { ok: false, code: 'entry_unknown_id' };
    const run = row.run || null, u = run ? run.use : null;
    if (!run || run.held || (u && u.unknown)) return { ok: true, unknown: true, standing: [], sig: 'unknown', open: !!(run && run.open) };
    const own = run.own === true ? [{ key: `own:${entry.slice(6, entry.indexOf('/'))}`, kind: 'own', name: String((row.provenance && row.provenance.actor) || entry.slice(6, entry.indexOf('/'))).slice(0, 80) }] : [];   // B-0830 U3b: an agent's own key — the conversation that stored it uses it by construction
    const standing = [...own, ...((u && u.to) || []).filter((m) => m && !m.expired && !m.paused).map((m) => ({ key: String(m.principal || `${m.kind}:${m.key || m.id || ''}`).slice(0, 200), kind: String(m.kind || ''), name: m.kind === 'everyone' ? null : String(m.name || m.key || m.id || '').slice(0, 80) }))];
    const sig = standing.map((m) => m.key).sort().join('|') + (run.open ? '#open' : '');
    return { ok: true, standing, sig, open: !!run.open };
  }
  /** B-0830 U3a (b) — THE OWNER's DECRYPT-THEN-STORE of an encrypted OpenSSH key entry: inside this page's window (验证是你), the
   *  passphrase typed once (taken off the route's body, never logged); the engine strips it in the memory place and stores the
   *  key again in place (its words and who may use it kept). 主开发 r6120: the press carries the standing list the dialog showed
   *  (`sig`) — changed since ⇒ NOTHING stored and the new list answered; and once the store LANDED, every approval the run door
   *  holds in memory for this entry ENDS (its ONE forget door: a grant given for a protected file is never silently made a
   *  stronger one — those conversations ask again at their next run); a store that fails forgets nothing. */
  async function decryptFile(who, page, { id = '', passphrase = null, sig = null, ip = null } = {}) {   // B-0830 U3b: `id` may name an agent's own key too (its card's road)
    if (typeof vault.fileDecrypt !== 'function') return { ok: false, code: 'not_found' };
    const entry = fileEntryOf(id);
    if (!entry) return { ok: false, code: 'entry_unknown_id' };
    const v = door(who, page, ip);
    if (!v.ok) return v;
    const h = holdersOf(id);
    if (!h.ok) return h;
    if (typeof sig !== 'string' || sig !== h.sig) return { ok: false, code: 'holders_changed', standing: h.standing, sig: h.sig, open: h.open, ...(h.unknown ? { unknown: true } : {}) };
    const r = await vault.fileDecrypt(entry, passphrase, { who: whoOf(who), ip });
    if (!r || !r.ok) return r;
    let ended = 0;
    if (typeof forgetApprovals === 'function') { try { const f = forgetApprovals(`secrets:${entry}#${entry.startsWith('agent:') ? 'secret' : 'file'}`); ended = (f && Number(f.dropped)) || 0; } catch { ended = 0; } }
    if (typeof onDecrypted === 'function') { try { onDecrypted(entry); } catch { } }   // B-0830 U3b: an agent's open decrypt card for this key is answered (DECRYPTED)
    return { ...r, leftMs: v.leftMs, ended };
  }

  /** 「隐藏全部」 / the window closed: this page's window ends now. */
  function endReveal(who, page) {
    const p = pageOf(page);
    return { ok: true, ended: p ? windows.delete(keyOf(who, p)) : false };
  }

  // THE LOCK (decision ③ — lane vault-manual-and-lock): every page's window closes now (the epoch would refuse it at its next
  // use; this forgets it at once — the census over the engine's onLock subscribers counts this one)
  if (typeof vault.onLock === 'function') vault.onLock(() => { windows.clear(); });

  return { list, windowFacts, startReveal, reveal, revealRecord, removeKept, holdersOf, decryptFile, endReveal, _windows: windows };
}

/** «Hub secrets» (int317): the engine's OWN secret entries as a source — `vaultRows` = their names and dates
 *  (VI.secretRowOf), `vaultReveal` = the relay token, or a two-step code's otpauth link (design q-047 L1 — owner decision ①
 *  amended: the seed and its settings, behind the second password, ONE value; never the record's other fields), or a web
 *  login's password (lane browser-login) — the never-shown ones are refused before a source is asked. */
function secretSource({ vault, machineName, providerName } = {}) {
  return {
    vaultRows: () => (typeof vault.secretNames === 'function' ? vault.secretNames() : []).map((s) => VI.secretRowOf(s, { machineName, providerName })).filter(Boolean),
    vaultReveal: (entry) => {
      if (!VI.revealableOf('secrets', entry)) return null;
      const g = vault.secretGet(entry);
      if (!g || !g.ok) throw Object.assign(new Error((g && g.code) || 'error'), { code: (g && g.code) || 'error' });
      if (!g.value) return null;
      let text;
      try { text = g.value.toString('utf8'); } finally { g.value.fill(0); }
      if (String(entry).startsWith('web-login:')) { const BL = require('../browser-login.js'); const rec = BL.recordOf(text); const sv = rec ? BL.resolveSlotValue(rec, 'password') : null; if (!sv || !sv.ok) throw Object.assign(new Error('key-malformed'), { code: 'key-malformed' }); return sv.value; }   // lane browser-login: ONE value — current password, or pending on an unconfirmed registration (never the record's other fields)
      if (!String(entry).startsWith(T.ENTRY_PREFIX)) return text;
      const rec = T.recordOf(text);
      if (!rec) throw Object.assign(new Error('key-malformed'), { code: 'key-malformed' });
      return T.uriOf(rec, T.nameOfEntry(entry));
    },
  };
}

module.exports = { create, secretSource };
