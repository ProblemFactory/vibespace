'use strict';
/**
 * THE VAULT-USE GRANTS — ORCH (lane vault-use-grants, 2026-10-27; the model is PURE src/vault-use-grant.js over
 * src/grant-model.js). The ONE writer of the grant door `vault-use` (who may use a vault entry in `vibespace-vault run` with
 * NO card, for which hosts, until when) — every write goes through the grants store's ONE writer (`set` / `remove` /
 * the rows are in data/grants.json beside every other door's, the `grants` StateSync mirror, the audit jsonl):
 *   · `setRow(id, {to, except}, {reauthed})` — the Vault window's «谁可以用…» picker saves the whole row (给谁 / 除了, each
 *     member its hosts and its end). A member with no host is refused `hosts_required` (never «any host»); a save that
 *     WIDENS (a new member, a new host, a later end, an exception taken away) needs the page's 验证是你 window — `reauthed`
 *     (the second password again, as «Usable by agent runs» and a request's grant do: a click alone is a header a local
 *     process can forge on a hub with no sign-in) — `reveal_needs_password`; a pure narrowing is a click. r10 (lane
 *     vault-standing-request): an exception leaves the row by NAME only (`removeExcept`; one left out unnamed is refused
 *     `except_unnamed`), and a member sent with no scope the hub holds nothing live for is dropped as swept (`swept`);
 *   · `addMember(id, principal, {hosts, until})` — ONE member's SCOPES written (lane vault-standing-request r4, THE ROOT
 *     MODEL: each host / command a scope with ITS OWN end — a scope it names is ADDED, or REPLACED when it is there with
 *     another end or has ended; no other scope is touched; `changes` says which): the run card's «Always» (the press already
 *     passed 验证是你), an agent's standing request the owner allowed, the carry of the old «always» rows;
 *   · `snapshotRow(id)` / `restoreRow(id, snap)` (r4, C) — the run door's ALL-OR-NOTHING: the row as it was (verified),
 *     written back RAW (no row rules — it restores what WAS, lawful when written; re-marked at a new generation);
 *   · `revoke(id, principalKey)` — ONE member out (the chip's ✕, a click); `drop(id)` — the entry deleted: its row goes.
 *   · r7 (lane vault-standing-request): a member's WINDOW scope (src/vault-use-grant.js — «any run until `until`», the owner's
 *     time-boxed trust of one conversation) is written by addMember ONLY (`window`: the run card's «Allow for 1 hour»); the
 *     owner's Save keeps one exactly as it is (its own end) and never mints or moves one — `window_card_only`.
 *     r8 (主开发's acceptance of r7): the Save sends NO window — the stored member's LIVE window rides it as it is (a dialog
 *     opened before a ✕ never brings a taken-back one back) and an ended one is pruned; `revokeWindow(id, principalKey)` takes
 *     back the window ONLY (its chip's ✕ — the host / command scopes stay); `revoke` returns the end of the live window it
 *     took (the door tells the press's record); every write prunes the row's ENDED windows (U.withoutEndedWindows), and
 *     `pruneWindows(id)` is the door's hour-end write (nothing to prune ⇒ nothing written).
 *   · THE ROW'S STAMP (B-f212's remainder, 主开发 r1163): `rev` — the row's own GENERATION (below: every write of this one writer
 *     moves it; the boot migration that reshapes rows in place, src/server/migrations.js, writes beneath it before any page)
 *     — rides publicFor and every Save's answer; setRow judges it FIRST, before any write and with nothing awaited
 *     between: a Save over a stamp the row no longer has (another client's Save, a run card's «Always», a ✕, the hour's prune,
 *     a restore since the page read it) is refused `row_changed` 409 by name, nothing written, the row that holds answered (`use`,
 *     its stamp in it) for the page to land with the person's own edit kept. A Save with NO stamp may take away, and one that
 *     would give is refused by name (row B-708a, `BASE_NEEDED`). A write of ONE member (addMember, revoke, revokeWindow, pruneWindows, drop) is
 *     not a whole-row write and is never judged — it moves the stamp, so the next whole-row Save over the old one is refused;
 *   · `verdictFor(id, facts, run)` — the run door's question before it draws a card (src/server/vault-run-door.js);
 *   · `publicFor(id, counts)` — the row as the window draws it: each member's grant id (`grant` — r11: beside its principal's
 *     own fields, never over a Task Group's `id`), hosts, end, «used N× by M conversations»; a landed `setRow` answers it
 *     (`use` — r11: the «谁可以用…» dialog compares its next Save against the row that LANDED, not the one it opened on).
 * Every landed write notifies the Vault window (`vault.contentsChanged` — the engine's ONE notify): every open window patches
 * the row's chips in place. test-architecture §97: the reader is src/vault-use-grant.js, every writer below calls the store.
 */
const crypto = require('crypto');
const fs = require('fs');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');   // r3002 (a): the vault-use marks under the store-read law
const path = require('path');
const GM = require('../grant-model.js');
const U = require('../vault-use-grant.js');
const GS = require('./grants-store.js');
const WHO = require('./who-acts.js');   // the book of decisions: what the hub puts back by itself is nobody's act
const { BASE_NEEDED } = require('../list-stamp.js');   // PURE (row B-708a)
const VI = require('../vault-inventory.js'), VR = require('../vault-run.js');   // row B-c902: is it an agent's entry

function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 1), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

const STATUS = Object.freeze({ vault_use_marks_unread: 503, marks_undecided: 409, row_changed: 409, [BASE_NEEDED]: 409, except_unnamed: 409, window_end_required: 400, window_card_only: 400, window_too_long: 400, window_excepted: 409, command_unreadable: 400, too_many_commands: 400, hosts_required: 400, tool_required: 400, too_many_hosts: 400, bad_principal: 400, bad_resource: 400, bad_except: 400, except_conflicts: 400, too_many: 400, bad_row: 400, unknown_shape: 409, reveal_needs_password: 403, vault_locked: 423, not_written: 500, store_unreadable: 503, entry_unknown: 404 });
const WORDS = Object.freeze({
  marks_undecided: 'this row\'s marks were lost (vault-use-marks.json was damaged) — its members are kept, unverified; open «Who may use it» and save the row as you want it (Verify it’s you): that decides it — a single ✕ or press cannot vouch for the members it leaves; nothing was written',   // r3002 (a); r3130 (c) (e)
  vault_use_marks_unread: 'the vault-use marks (data/vault-use-marks.json) could not be read — nothing was changed; VibeSpace reads them again by itself',   // r3104 (a): the route\'s words for the held code (a page with no row of its own reads these)
  [BASE_NEEDED]: 'nothing was saved: this would give something that does not stand now, and it does not say which row it was read from — reload the page and save there (a script hands back the `rev` it was given with the row)',   // row B-708a
  row_changed: 'someone changed who may use it since this page read it — nothing was written; the row as it is now is answered (use): save again over it',   // B-f212's remainder
  hosts_required: 'name the hosts it may be used for — a host name or address each (or «the hosts it was stored for»), or the command it may run; never «any host»',
  command_unreadable: 'that command could not be read as a program and its script — name them as they run (the program and its first argument)',
  too_many_commands: `at most ${GM.COMMANDS_MAX} commands per member`,
  tool_required: 'a wildcard host (like *.example.com) is scoped to the tool that first used it — it cannot be saved without one; add it from a run card with «Always»',
  too_many_hosts: `at most ${GM.HOSTS_MAX} hosts per member`,
  unknown_shape: 'that grant could not be read — it is refused as it is, never read wider; remove it and grant again',
  reveal_needs_password: 'giving a conversation more needs the second password again (验证是你)',
  vault_locked: 'the vault is locked — unlock it (验证是你) to change who may use a stored value',
  entry_unknown: 'that stored value is not there any more',
  window_end_required: 'a 1-hour approval needs its end in the future — nothing was written',   // r7
  window_card_only: 'a 1-hour approval is given from a run card only («Allow for 1 hour») — Save keeps one as it is and never makes or moves one',   // r7
  window_too_long: 'a 1-hour approval lasts one hour from the press — never longer; nothing was written',   // r8
  window_excepted: 'you excluded this conversation from this secret in the Vault window (除了) — a 1-hour approval is not given to it; nothing was written',   // r8
  except_unnamed: 'this Save leaves out a conversation or Task Group you excluded (除了) without naming it — nothing was written; open «Who may use it» again to see who is left out',   // r10
});
const named = (code, extra = {}) => ({ ok: false, code, error: WORDS[code] || code, ...extra });

/** Does `next` give anybody MORE than `was`? (a new member, a host it did not have, a later or no end, an exception gone) */
function widens(was, next) {
  const w = was ? GM.publicRow(was) : { to: [], except: [] };
  if (w.unknown) return true;
  const byKey = new Map((w.to || []).map((e) => [GM.principalKey(e), e]));
  for (const e of next.to || []) {
    const o = byKey.get(GM.principalKey(e));
    if (!o) return true;
    // r4: PER SCOPE — a host or a command it did not hold, or a later (or no) end on one it held, widens
    const os = new Map(U.scopesOf(o).map((s) => [`${s.kind}\n${s.key}`, s]));
    for (const s of U.scopesOf(e)) {
      const p = os.get(`${s.kind}\n${s.key}`);
      if (!p) return true;
      if (p.until != null && (s.until == null || s.until > p.until)) return true;
      // lane vault-use-grants round 5 (MAJOR item 4): a wildcard's minting TOOL dropped or changed widens who may use it (one
      // CLI's `*.amazonaws.com` becoming every CLI's) ⇒ 验证是你. (A wildcard with NO tool at all is refused by name in setRow.)
      if (s.kind === 'host' && String(s.host).startsWith('*.') && p.tool && s.tool !== p.tool) return true;
    }
  }
  const nx = new Set((next.except || []).map(GM.principalKey));
  return (w.except || []).some((x) => !nx.has(GM.principalKey(x)));
}

function create({ grants = () => GS.store(), vault = null, now = () => Date.now(), log = () => {}, dataDir = null, onStale = null } = {}) {
  const store = () => (typeof grants === 'function' ? grants() : grants) || GS.store();
  const said = () => { try { vault && typeof vault.contentsChanged === 'function' && vault.contentsChanged('vault-use'); } catch { } };
  const rowOf = (id) => { const [r] = store().rowsFor(U.DOOR, String(id)); return r || null; };
  const okId = (id) => GM.resourceShapeOk(U.DOOR, String(id || ''));
  const unlocked = () => { try { return vault && typeof vault.state === 'function' ? vault.state() === 'unlocked' : true; } catch { return false; } };   // round 4 (item 4): a locked vault refuses a write BY NAME, never a half-written (mac:null) row
  const landed = (w, extra = {}) => { if (w && w.ok) { said(); return { ok: true, ...extra }; } return named((w && w.code) || 'not_written', w && w.error ? { error: w.error } : {}); };

  // ── THE MARK (round 3 item 7, round 4 item 4) ── data/grants.json is UNMARKED (an agent shares the hub's uid). The ONE
  // writer STAMPS each member with the vault's HMAC over the WHOLE canonical ROW — the resource, the member's own facts
  // (principal, hosts, the PER-HOST tool, end, name), the row's `except`, AND a monotonic GENERATION kept in a vault-marked
  // sidecar (data/vault-use-marks.json, per resource; the agent can write grants.json but cannot mint a vault mark). The ONE
  // reader admits a member only when its mac verifies at the row's CURRENT `except` + generation: a forged member (no valid
  // mac), a widened `except` (an exception deleted), or a REPLAYED older row (an owner write since bumped the generation) all
  // FAIL — dropped BY NAME (`grant_stale`), a For-you row filed once (onStale). A whole-data/ replay across a restart (the
  // sidecar AND grants.json both rolled back) is OUTSIDE the threat model — the kb says so; in-life `markGen` anti-replay holds.
  const MARK_FILE = dataDir ? path.join(dataDir, 'vault-use-marks.json') : null;
  const GEN_LABEL = 'vault-use-gen-v1';
  let genByRes = Object.create(null);   // resource → the generation its row was last written at
  let genSeq = 0;                       // the global monotonic counter (the newest generation minted)
  let markGen = 0;                      // the newest sidecar generation this hub read/wrote (in-life anti-replay)
  let genLoaded = false;                // B-f212's remainder: the sidecar was read once while unlocked (the pages' stamps are memory after)
  const staleNoted = new Set();         // resources a `grant_stale` For-you row already named (once, until the owner re-grants)
  const exceptCanon = (except) => (Array.isArray(except) ? except : []).map((x) => GM.principalKey(x)).filter(Boolean).sort();
  // r3002 (a) — THE MARKS UNDER THE STORE-READ LAW (src/store-read-hold.js). The release read a failed read (or torn bytes) of the
  // sidecar as «no generations» and went on: every member then failed its mark — dropped by name, the row REWRITTEN WITHOUT IT at
  // the next write built on the verified view (addMember: the card's «Always», a standing request, the carries; the window prune),
  // and a «could not be trusted» notice blamed a forgery for a read that failed. Now the first read while unlocked goes through the
  // law: HELD, no member verifies (a run asks its card, as while locked), no stale notice is filed, every write is refused by name
  // BEFORE the grants store is touched, and the file is read again off the loop. WHO REMOVES BY THIS STORE's SILENCE: every write
  // built on the verified view (it rewrites a row without the members that fail). So TORN bytes (kept aside once) never lift as «no
  // generations»: each row whose members do not verify at generation 0 is UNDECIDED — kept, unverified, never alarmed, never
  // rewritten by a machine write — until the owner saves it again (setRow, 验证是你) or drops its entry; the list rides the sidecar
  // under its own mark. A sidecar MISSING is the release's generation 0 (rows written before the sidecar existed verify there)
  const MARKS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  let marksStarted = false, tornLift = null;
  let undecided = new Set();            // resources whose generation is unknown (torn marks)
  // B-574d (主开发 r17625): WHAT THE SIDECAR HAS, beside what memory has (genByRes, undecided). The grants file is written off the loop: a generation moves in memory with the row it was made for, and goes into the
  // sidecar as that row LANDS, for the rows in the bytes that landed alone. Written ahead of the row, a hub that ends in between would find every member at a generation that is not its row's, drop them all and
  // file a false «could not be trusted». Behind it, between the row's landing and the sidecar's write, the same is left, as before: it fails closed, with that notice, and a Save decides it
  let onFile = { res: Object.create(null), undecided: new Set() };
  const due = new Map();                // …and what it is owed: a row on disk whose generation is not in it yet (resource → { gen, undecided })
  let dueAgain = 0;                     // …written at the next look while the vault is open, and where the disk refused it at the first one after this moment
  let undecidedAside = null;            // r3104: WHERE the torn marks' bytes are kept (the hold's copy, by base name) — said beside each undecided row
  const marksHold = MARK_FILE ? HOLD.create({
    file: MARK_FILE, valid: MARKS_SHAPE, code: 'vault_use_marks_unread', aside: (mk) => `${MARK_FILE}.corrupt-${mk}`,
    words: (h) => `vault-use-marks.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. No grant is lost: nothing is written over it, each «used with no card by» grant waits unverified (a run asks its card), and a change to who may use a stored value is refused until it reads`,
    log: (m) => log('[vault-use] ' + m),
    onLift: (v, f) => { if (f && f.setAside) tornLift = { setAside: f.setAside }; marksStarted = false; if (unlocked()) loadGen(); said(); },
  }) : null;
  const marksHeld = () => !!(marksHold && marksHold.held());
  // r3130 MUST 1 (THE WAY BACK): `mark` stays over THE RELEASE's OWN BODY, byte for byte ({v, gen, res}) — a release reading this sidecar
  // verifies every row decided here; the undecided list rides BESIDE it under a SECOND mark of its own (UND_LABEL over {gen, undecided}),
  // read only when both verify (a missing or failing second mark = no undecided row: the release's own answer for those rows)
  const genBody = (seq, res) => JSON.stringify({ v: 1, gen: Number(seq) || 0, res: Object.fromEntries(Object.keys(res).sort().map((k) => [k, Number(res[k]) || 0])) });
  const UND_LABEL = 'vault-use-undecided-v1';
  const undecidedBody = (seq, und, aside = null) => JSON.stringify({ gen: Number(seq) || 0, undecided: [...und].sort(), ...(aside ? { aside: String(aside) } : {}) });   // r3104: WHERE the torn bytes are kept rides under this mark too
  /** a read sidecar → its generations (and its undecided rows) when its mark verifies; else nothing changes (fail closed) */
  const applyMarks = (raw) => {
    if (!raw || typeof raw !== 'object') return false;
    const res = raw.res && typeof raw.res === 'object' && !Array.isArray(raw.res) ? Object.fromEntries(Object.keys(raw.res).filter((k) => GM.resourceShapeOk(U.DOOR, k)).map((k) => [k, Number(raw.res[k]) || 0])) : {};
    const und = Array.isArray(raw.undecided) ? raw.undecided.filter((k) => typeof k === 'string' && GM.resourceShapeOk(U.DOOR, k)) : [];
    const asideRead = und.length && typeof raw.aside === 'string' && raw.aside.length <= 300 ? raw.aside : null;   // r3205 (its reader): the second mark is verified over the copy's name AS STORED (a name the hold kept by hand still verifies); only what is SHOWN keeps the name's shape (publicFor)
    const g = Number(raw.gen) || 0;
    const macOk = (label, body, got) => { let want = null; try { want = vault.macOf(label, body); } catch { want = null; } const h = typeof got === 'string' && /^[0-9a-f]{64}$/.test(got) ? got : null; return !!(want && h && crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(want, 'hex'))); };
    if (!(g >= markGen && macOk(GEN_LABEL, genBody(g, res), raw.mark))) return false;
    // (the file is read again at each look; what memory has and the file has not yet, stays: it goes there as its row lands)
    const ahead = [...new Set([...Object.keys(genByRes), ...Object.keys(onFile.res)])].filter((k) => genByRes[k] !== onFile.res[k]).map((k) => [k, genByRes[k]]), decided = [...onFile.undecided].filter((k) => !undecided.has(k)), waitsAgain = [...undecided].filter((k) => !onFile.undecided.has(k));
    genSeq = Math.max(genSeq, g); markGen = g; genByRes = Object.assign(Object.create(null), res); for (const [k, v] of ahead) if (v === undefined) delete genByRes[k]; else genByRes[k] = v;
    const undOk = und.length && macOk(UND_LABEL, undecidedBody(g, und, asideRead), raw.undecidedMark);
    undecided = undOk ? new Set(und) : new Set(); undecidedAside = undOk ? asideRead : null;   // r3130 MUST 1: only under its OWN mark
    onFile = { res: Object.assign(Object.create(null), res), undecided: new Set(undecided) }; for (const k of decided) undecided.delete(k); for (const k of waitsAgain) undecided.add(k);
    return true;
  };
  /** torn marks say nothing of the rows that exist: each whose members do not all verify at generation 0 is UNDECIDED, written under the mark */
  const settleSilence = (why) => {
    let rows = [];
    try { rows = store().rowsOfDoor(U.DOOR).filter((r) => r && okId(r.resource) && Array.isArray(r.to) && r.to.length && !(String(r.resource) in genByRes) && (r.to || []).some((e) => !verifyMember(r.resource, e, exceptCanon(r.except), 0))).map((r) => String(r.resource)); } catch { rows = []; }
    if (!rows.length) return;
    for (const id of rows) { undecided.add(id); onFile.undecided.add(id); }
    log(`[vault-use] vault-use-marks.json ${why}: ${rows.length} row(s) of «used with no card by» grants wait UNDECIDED — kept, unverified (a run asks its card), never rewritten by a machine write — until the owner saves each row again`);
    saveGen();
  };
  const loadGen = () => {
    if (!MARK_FILE || !unlocked()) return;
    if (marksHeld()) return;   // r3002 (a): held — the law reads it again off the loop; nothing verifies until it reads
    if (tornLift) { const was = tornLift; tornLift = null; marksStarted = true; genLoaded = true; undecidedAside = was.setAside || null; settleSilence(`was torn (kept aside as ${was.setAside})`); return; }
    let read; try { read = { text: fs.readFileSync(MARK_FILE, 'utf-8') }; } catch (error) { read = { error }; }
    if (!marksStarted) {   // r3002 (a): THE FIRST READ while unlocked, through the law
      const st = marksHold.start(SR.storeAnswer(read, { valid: MARKS_SHAPE }));
      if (st === 'held') return;
      marksStarted = true; genLoaded = true;
      if (st === 'missing') return;   // no sidecar: the release's generation 0
      let raw = null; try { raw = JSON.parse(read.text); } catch { raw = null; }
      applyMarks(raw);   // a mark that does not verify changes nothing (an unverifiable sidecar never lowers a generation — fail closed)
      return;
    }
    genLoaded = true; if (due.size && now() >= dueAgain) { saveGen(); return; }
    if (read.error) return;   // read once in this life: memory holds the generations (a later failed read never lowers them)
    let raw = null; try { raw = JSON.parse(read.text); } catch { return; }
    applyMarks(raw);
  };
  /** the sidecar with these numbers, marked now (null: the vault is locked). One is made AS A GENERATION MOVES too (`signAhead`: all that memory has then), for the vault may be locked by the time that row lands: its file goes
   *  behind it all the same. Without it a hub that ends before the next unlock would leave the row ahead of its number, every member of it dropped and a forgery told of */
  const textOf = (res, und) => JSON.stringify([genBody(0, res), [...und].sort()]);
  const signed = (res, und) => {
    const body = genBody(genSeq, res); const mark = vault.macOf(GEN_LABEL, body); if (!mark) return null; const doc = { ...JSON.parse(body), mark };
    if (und.size) { const umark = vault.macOf(UND_LABEL, undecidedBody(genSeq, und, undecidedAside)); if (!umark) return null; doc.undecided = [...und].sort(); if (undecidedAside) doc.aside = String(undecidedAside); doc.undecidedMark = umark; }
    return { gen: genSeq, text: textOf(res, und), doc };
  };
  const AHEAD_MAX = 32; let ahead = [];
  const signAhead = () => { if (!MARK_FILE) return; let d = null; try { d = signed(genByRes, undecided); } catch { } if (d) ahead = [...ahead.slice(1 - AHEAD_MAX), d]; };
  const saveGen = () => { if (!MARK_FILE || !marksHold.writable('a vault-use generation')) return; try { const res = Object.assign(Object.create(null), onFile.res), und = new Set(onFile.undecided); for (const [k, d] of due) { if (d.gen) res[k] = d.gen; else delete res[k]; if (d.undecided) und.add(k); else und.delete(k); } dueAgain = 0; const text = textOf(res, und), s = ahead.find((x) => x.text === text && x.gen > markGen) || signed(res, und); if (!s) return; writeJsonAtomic(MARK_FILE, s.doc); markGen = s.gen; ahead = ahead.filter((x) => x.gen > markGen); onFile = { res, undecided: und }; due.clear(); } catch (e) { dueAgain = now() + 5000; log(`[vault-use] the mark generation could not be written (${(e && (e.code || e.name)) || 'error'})`); } };
  // lane vault-use-grants round 5 (MINOR, item 6): the generation moves in STEPS — `nextGen` computes the generation a
  // write WILL take (it does NOT persist), `commitGen` records it in memory only once the grants store TOOK the write (r4 bumped+persisted
  // BEFORE it, so a refused 257th member (too_many) invalidated every existing member of the entry: their macs were made at the old
  // generation, which no longer verified ⇒ a false «forged» alarm), and B-574d: `landedMarks` writes it down as that row's bytes are on disk.
  const nextGen = () => { loadGen(); if (marksHeld()) return null; return Math.max(genSeq, markGen) + 1; };   // r3002 (a): null while the marks are held (the callers refuse first: marksRefused)
  /** r3002 (a): a write refused BEFORE the grants store is touched — the marks held (every write), or this row UNDECIDED and the
   *  write not the owner's own decision (only a whole Save — setRow — and an entry's drop decide) → a named refusal | null */
  const marksRefused = (id, { decides = false } = {}) => {
    loadGen();
    if (marksHeld()) return { ok: false, code: 'vault_use_marks_unread', error: marksHold.words() };
    if (!decides && undecided.has(String(id))) return named('marks_undecided');
    return null;
  };
  // B-f212's remainder (主开发 r1163): THE ROW'S STAMP is its generation. A Save is judged against it read fresh (`revOf`); a page is
  // given it from memory once the sidecar was read in this life (`revSeen` — the first page of a hub after a restart loads it, so a
  // row with no members left never hands a page a stamp the judgment would not match; after that every write of this one writer
  // keeps memory true, and a contents list reads no file per row). While locked the sidecar cannot be read: the stamp is the
  // last one this hub knew, and a Save is refused vault_locked anyway
  const revNow = (id) => Number(genByRes[String(id)]) || 0;
  const revOf = (id) => { loadGen(); return revNow(id); };
  const revSeen = (id) => { if (!genLoaded) loadGen(); pageSays(id); return revNow(id); };
  /** …AND THE PLACES IN A TEAM ARE NO PART OF IT, as of no other door's stamp (src/grant-save.js; row B-5418, 主开发 r18925): a page's list says nothing of them, and the one writer keeps them. Each write marks the row anew, so its number moves with them all the same: with the number stands what a page
   *  reads of the row (`text`), and the numbers before it under which that was the very same (`olds`). A person's own Save takes the lead off, the hub clears what hung on it behind that, and the next Save of that dialog is no «somebody else changed it». In memory: after a start a page reads the row anew */
  const pages = new Map(), OLDS_MAX = 32;
  function pageSays(id, wrote = false) {
    const k = String(id), gen = revNow(k), was = pages.get(k); if (was && was.gen === gen) return was;
    const r = rowOf(k), text = JSON.stringify(r ? [(Array.isArray(r.to) ? r.to : []).filter((e) => !GM.ofTeam(e)).map((e) => [GM.principalKey(e), e.only === true, e.keeps === true, U.scopesOf(e).map((s) => [s.kind, s.key, s.until || null, s.tool || null])]), (Array.isArray(r.except) ? r.except : []).map((e) => GM.principalKey(e))] : [[], []]);
    const is = { gen, text, olds: wrote && was && was.text === text ? [...was.olds, was.gen].slice(-OLDS_MAX) : [] }; pages.set(k, is); return is;
  }
  /** is this the number of the row as it stands, or one under which a page read the very same */
  const revHolds = (id, rev) => rev === revOf(id) || pageSays(id).olds.includes(rev);
  /** `w` = the grants store's answer to that write: one that changed no byte of a row that is on the disk has no landing of its own (and one of a store that has no word for a landing had it already); of a row that is
   *  still on its way (`waits`) it goes with that one */
  const commitGen = (id, gen, w = null) => { const g = Number(gen) || 0; genSeq = Math.max(genSeq, g); genByRes[String(id)] = g; undecided.delete(String(id)); staleNoted.delete(String(id)); if (!tiedTo || !w || (w.changed === false && !w.waits)) landedMarks([{ resource: String(id), note: { gen: g } }]); else signAhead(); pageSays(id, true); return g; };   // a fresh owner write clears the stale notice for this resource
  /** these rows are on disk, each made at its `note.gen`: the sidecar says so, once for all of them */
  const landedMarks = (list) => {
    for (const { resource, note } of list) if (note) { due.set(resource, { gen: note.gen || 0, undecided: !!note.undecided }); genSeq = Math.max(genSeq, note.gen || 0); }
    for (const [k, d] of [...due]) if ((onFile.res[k] || 0) === d.gen && onFile.undecided.has(k) === d.undecided) due.delete(k);   // (the sidecar says so already: a row that went back to what the disk has)
    if (due.size) { if (genSeq <= markGen) genSeq = markGen + 1; saveGen(); }   // (two of them never have one number: the earlier could be laid back over the later)
  };
  /** the number of the row as the disk has it (`due`: that row landed, and the sidecar was not written yet), and whether nobody has decided it */
  const fileHas = (id) => due.get(id) || { gen: onFile.res[id] || 0, undecided: onFile.undecided.has(id) };
  /** a write of row `id` did not reach the disk, and the row is the disk's again, with its marks: so is its generation → the note it goes to the disk with (the bytes that were on their way may land after
   *  all, and the sidecar follow them: the write behind them brings it back, by a document that is signed here, for the vault may be locked by then) */
  const backToFile = (id) => { const d = fileHas(id); if (d.gen) genByRes[id] = d.gen; else delete genByRes[id]; if (d.undecided) undecided.add(id); genSeq = Math.max(genSeq, markGen) + 1; signAhead(); said(); return { ...d, back: true }; };
  /** …and one whose members can neither keep the marks the disk has nor be marked anew (the vault is locked since): nobody has decided it, and they wait in it for the Save that does (its file is marked as the vault is open again) */
  const undecide = (id) => { undecided.add(id); said(); return { gen: revNow(id), undecided: true, back: true }; };
  /** a row by its members whose mark holds, by memory's numbers or by the ones the disk has (grants-store `vouched`): what is not among them gave nobody anything. Of a row that nobody has decided that is known while the
   *  vault is locked too */
  const vouched = (id, row, disk = false) => {
    const open = unlocked(); if (open) loadGen();
    const d = disk ? fileHas(id) : { gen: revNow(id), undecided: undecided.has(id) }, xc = exceptCanon(row.except);
    if (!d.undecided && (!open || marksHeld())) return undefined;
    const to = d.undecided || !Array.isArray(row.to) ? [] : row.to.filter((e) => verifyMember(id, e, xc, d.gen)); return to.length || xc.length ? { ...row, to } : null;
  };
  /** …and one that is narrower than both (GM.narrower) is marked anew → { row, note } | null while the vault is locked or its marks are held (the store then keeps the marks the disk has, or leaves the row undecided) */
  const markAnew = (id, row) => { if (!unlocked()) return null; const gen = nextGen(); if (gen === null) return null; const to = stamp(id, row.to, row.except, gen); if (!to.every((e) => e.mac)) return null; commitGen(id, gen, { changed: true }); pages.delete(String(id)); said(); return { row: { ...row, to }, note: { gen } }; };
  /** the store every write goes to, told once how a row of this door is marked (grants-store marksOf) */
  let tiedTo = null;
  const writing = () => { const g = store(); if (g !== tiedTo) { tiedTo = null; if (typeof g.marksOf === 'function') { g.marksOf(U.DOOR, { entry: U.meetMember, says: U.saysMember, mark: markAnew, back: backToFile, undecide, lost: (id) => fileHas(id).undecided, vouched, landed: landedMarks }); tiedTo = g; } } return g; };

  // lane vault-standing-request: a member's COMMANDS and its SOURCE (+ its `at`) are under the mac too — appended ONLY when the
  // member has them, so every member written before keeps the very canon (and mac) it was stamped with.
  // r4: THE CANON is PURE now (U.canonOf — over what a member MEANS: a one-end member and the scoped member it reshapes to are
  // the same bytes, so the per-scope migration keeps every mark; scopes with their own ends use the per-scope canon).
  const canonMember = (id, e, xc, gen) => U.canonOf(id, e, xc, gen);
  const macFor = (id, e, xc, gen) => { try { return vault && typeof vault.macOf === 'function' ? vault.macOf('vault-use', canonMember(id, e, xc, gen)) : null; } catch { return null; } };
  // re-stamp every member over the WHOLE row (except + gen changed); a locked vault yields no mac (but a locked write is
  // refused before this). round 5 (MINOR, item 6): the mac is computed over the member AS THE STORE WILL KEEP IT — each is run
  // through the store's ONE normaliser (GM.normEntry: cleanName on the name, normalised hosts/toolFor) FIRST, so a trailing
  // space or a control character in a conversation's name never leaves the stored (cleaned) member failing its own mac.
  const stamp = (id, to, except, gen) => { const xc = exceptCanon(except); return (Array.isArray(to) ? to : []).map((e0) => { const { mac, ...bare } = e0; const sc = U.scopedMember(bare); const e = (sc && GM.normEntry(sc, U.DOOR)) || GM.normEntry(bare, U.DOOR) || bare; const m = macFor(id, e, xc, gen); return m ? { ...e, mac: m } : e; }); };   // r4: every member the ONE writer writes is in the per-scope shape (its meaning unchanged)
  const verifyMember = (id, e, xc, gen) => { const want = macFor(id, e, xc, gen); const got = e && typeof e.mac === 'string' && /^[0-9a-f]{64}$/.test(e.mac) ? e.mac : null; if (!want || !got) return false; try { return crypto.timingSafeEqual(Buffer.from(got, 'hex'), Buffer.from(want, 'hex')); } catch { return false; } };
  const verifiedRow = (row) => {
    if (!row) return row;
    // lane vault-use-grants round 5 (MINOR, item 6): a LOCKED vault cannot compute a mac (vault.macOf → null). That is «cannot
    // verify now», NOT «every member forged»: file NO stale alarm (only a COMPUTED mismatch below is forged / widened / replayed).
    // round 6 (MINOR item 6): a member that CANNOT be verified is never a HELD grant — while locked yield NO verified members
    // (heldBy / useVerdict list none, runs stay refused with vault_locked); publicFor shows them «unverified until unlocked».
    if (!unlocked()) return { ...row, to: [], unverifiedLocked: true };
    loadGen();
    // r3002 (a): the marks held, or this row UNDECIDED (its marks lost): «cannot verify», never «forged» — no member held, no alarm
    if (marksHeld()) return { ...row, to: [], unverifiedMarks: 'marks_unread' };
    if (undecided.has(String(row.resource))) return { ...row, to: [], unverifiedMarks: 'marks_undecided' };
    const xc = exceptCanon(row.except), gen = genByRes[row.resource] || 0;
    const lies = Array.isArray(row.to) ? row.to : [], to = lies.filter((e) => verifyMember(row.resource, e, xc, gen));   // (a `to` that is no list: this release cannot read the row, and it lets nobody in)
    if (to.length < lies.length && typeof onStale === 'function' && !staleNoted.has(row.resource)) { staleNoted.add(row.resource); try { onStale(row.resource); } catch { } }   // a member dropped (forged / `except` widened / an older row replayed) ⇒ name it ONCE (round 4 item 4)
    return { ...row, to };
  };
  const verifiedRows = (rows) => (Array.isArray(rows) ? rows.map(verifiedRow) : []);

  /** The rows of one entry (the run door's facts), unverified members dropped. */
  const rowsOf = (id) => verifiedRows(store().rowsFor(U.DOOR, String(id)));
  /** …AS IT HOLDS TODAY, for the questions below alone (row B-5418: whoever leads a team, a share in it, src/grant-held.js): the row is held against the vault's marks AS IT IS STORED, and only what is vouched for is worked out.
   *  What is written, and what a page shows, starts from the stored row (`rowsOf`, `verifiedRow`) */
  const heldOf = (row) => { const g = store(); return row && typeof g.heldFrom === 'function' ? g.heldFrom([row], { meet: U.meetShare }) : [row]; };
  const judgedOf = (row) => heldOf(verifiedRow(row));
  /** THE QUESTION before a card: may THIS caller use entry `id` for this run with no card? (U.useVerdict) */
  const verdictFor = (id, facts = {}, run = {}) => U.useVerdict(rowsOf(id).flatMap(heldOf), facts, { ...run, now: now() });
  /** …and the places in a team that a write of row `id` leaves out, by their names: the ONE writer keeps what is not named, and here every write says the whole row as it is to be */
  const goneFrom = (id, to) => { const stays = new Set((to || []).map((e) => GM.principalKey(e))); const lies = (rowOf(id) || {}).to; return (Array.isArray(lies) ? lies : []).filter(GM.ofTeam).map((e) => GM.principalKey(e)).filter((k) => !stays.has(k)); };

  /** THE ROW RULES — what makes a row one the owner could SAVE (lane vault-standing-request r2, MAJOR 1: an agent's standing
   *  `--host '*.github.io'` went through addMember with no tool, so the stored member covered that domain for EVERY program
   *  and every later Save of the row failed `tool_required`). ONE validator: setRow (the owner's Save), addMember (every press,
   *  request, carry) and judgeMember (an agent's standing request, BEFORE its card is filed) read it — a row the owner could
   *  not save is never written. Every member names hosts or commands (never «any»); the model's own write rules; a wildcard
   *  host carries the tool that uses it. → { ok: true, row } | a named refusal.
   *  r3 (MAJOR 1 — the acceptance: the shipped 2.369.363/.364 carry wrote legacy aws «always» members as `*.amazonaws.com` with
   *  NO tool, and r2 refused EVERY later write on that entry — another conversation's «Always» became a denied run, an agent's
   *  standing request was told to add a --tool it never asked about): the rules judge WHAT THIS WRITE BRINGS — the row as it
   *  becomes through it. A wildcard with no tool is refused only where the write puts it there; one the stored row (`was`)
   *  already held on the SAME member with no tool is a LEGACY member (a migration fact the carry names, never a refusal for
   *  anyone). `legacy` (the carry only): the write may itself carry a wildcard whose CLI nobody can name, as a legacy member. */
  function rowRules(id, { to = [], except = [] } = {}, { was = null, legacy = false } = {}) {
    // lane vault-standing-request: a member names hosts, commands or both — an empty list is the field left out (never «any»)
    to = (Array.isArray(to) ? to : []).map((e) => { if (!e || typeof e !== 'object') return e; const x = { ...e }; for (const f of ['hosts', 'commands', 'scopes']) if (Array.isArray(x[f]) && !x[f].length) delete x[f]; return x; });
    for (const e of to) if (!(e && Array.isArray(e.scopes) ? GM.scopeListOf(e.scopes) : (GM.hostListOf(e && e.hosts) || GM.commandListOf(e && e.commands)))) return named('hosts_required', { principal: GM.principalKey(GM.bareOf(e)) });   // r4: a member names scopes (hosts, commands — or `scopes`, each its own end)
    const v = GM.validateWrite(U.DOOR, String(id), { to, except });
    if (!v.ok) return named(v.code, { error: v.error });
    // lane vault-use-grants round 5 (MAJOR item 4): a wildcard host MUST carry the tool that minted it — a whole-row Save that
    // drops `toolFor` (the r4 picker rebuilt each member from principal + name + hosts + end only) is refused BY NAME, never
    // silently re-scoping `*.amazonaws.com` from aws to every tool.
    const held = new Set();   // r3: the stored row's own toolless wildcards — principal × host, as they were before this write
    for (const e of (was && Array.isArray(was.to) ? was.to : [])) for (const h of U.legacyWildOf(e)) held.add(`${GM.principalKey(GM.bareOf(e))}\n${h}`);
    for (const e of v.row.to) for (const s of U.scopesOf(e)) if (s.kind === 'host' && String(s.host).startsWith('*.') && !s.tool && !legacy && !held.has(`${GM.principalKey(GM.bareOf(e))}\n${s.host}`)) return named('tool_required', { principal: GM.principalKey(GM.bareOf(e)), host: s.host });   // r4: per host scope
    return { ok: true, row: v.row };
  }
  /** THE PICKER's save — the whole row. r10 (主开发's acceptance of r9): an exception the row holds leaves it ONLY by name —
   *  `removeExcept` (principal keys) lists every one this Save takes away (a widening: 验证是你); one left out unnamed (a page
   *  that never showed it as removed) is refused `except_unnamed`, nothing written. A member sent with NO scope that the hub
   *  holds nothing live for (its 1-hour window ended, or the hour-end sweep already took it) is dropped — `swept` names it. */
  function setRow(id, { to = [], except = [], removeExcept = [], removePlaces = [], rev } = {}, { by = 'user', reauthed = false } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');   // round 4 (item 4): a locked vault never writes mac:null — refuse by name
    { const refused = marksRefused(id, { decides: true }); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    // B-f212's remainder (主开发 r1163): A SAVE OVER A ROW IT NEVER SAW IS REFUSED BY NAME — `rev` is the stamp of the row the page
    // read; another write since moved it ⇒ `row_changed`, nothing written, the row that holds answered with its stamp. Judged
    // here, before anything else this Save does, and nothing is awaited from here to the write below. A stamp is an integer (a
    // string or a boolean is no stamp the row could have: refused the same). null: a page or a script that names no stamp — it may take
    // away, and is refused below where it would give (row B-708a). undefined: the hub's own writer
    if (rev !== undefined && rev !== null && !(Number.isSafeInteger(rev) && revHolds(id, rev))) return named('row_changed', { use: landedUse(id) });
    const was = rowOf(id);
    // r7: a WINDOW scope is the CARD's (its «Allow for 1 hour») — a Save never mints one or moves its end (a page naming one the
    // stored member does not hold with that end is refused `window_card_only`). r8 (the r7 acceptance MINOR 4/5): the Save
    // SENDS none (src/lib/vault-use-row.js) — the stored member's LIVE window rides it exactly as it is (so a dialog opened
    // before a ✕ cannot bring a taken-back window back, and a window-only member is kept by a Save that names no scope for
    // it); an ENDED one is pruned (a member that held only that goes)
    const wasW = verifiedRow(was);
    const heldM = new Map(((wasW && GM.publicRow(wasW).to) || []).map((e) => [GM.principalKey(e), U.scopesOf(e)]));
    const heldW = new Map([...heldM].map(([k, sc]) => [k, sc.filter((s) => s.kind === 'window')]));
    const t0 = now();
    const pageTo = [], swept = [];
    for (const e of Array.isArray(to) ? to : []) {
      if (!e || typeof e !== 'object' || !Array.isArray(e.scopes)) { pageTo.push(e); continue; }
      const pk = GM.principalKey(GM.bareOf(e)), held = heldW.get(pk) || [];
      for (const s of e.scopes.filter((x) => x && x.kind === 'window')) if (!held.some((h) => h.until === Number(s.until))) return named('window_card_only', { principal: pk });
      const keep = e.scopes.filter((x) => !(x && x.kind === 'window'));
      const liveW = held.filter((h) => h.until > t0).map((h) => ({ kind: 'window', until: h.until, ...(h.source ? { source: h.source } : {}), ...(h.at ? { at: h.at } : {}) }));
      // it held only a window, and that has ended — pruned; r10 (MINOR): or the hub swept it already (the hour-end prune ran
      // while the dialog was open) — dropped as swept, never a refusal inviting hosts for it. One the hub holds other scopes
      // for (written since the dialog opened) is never dropped unseen: the rules below refuse it by name.
      if (!keep.length && !liveW.length && !(heldM.get(pk) || []).some((s) => s.kind !== 'window')) { swept.push(pk); continue; }
      pageTo.push({ ...e, scopes: [...keep, ...liveW] });
    }
    to = pageTo;
    const v = rowRules(id, { to, except }, { was: wasW });   // r3: a Save that keeps a legacy wildcard as it was is a Save the owner can make
    if (!v.ok) return v;
    // r10 (MAJOR): 除了 leaves by name only — an exception the stored row holds that this Save leaves out is refused unless the
    // request names it (the dialog says «X will no longer be excluded» and sends it); a named one widens (验证是你, below)
    const named0 = new Set((Array.isArray(removeExcept) ? removeExcept : []).map((x) => (x && typeof x === 'object' ? GM.principalKey(x) : String(x))));
    const nextX = new Set(v.row.except.map((x) => GM.principalKey(x)));
    const unnamedX = ((was && GM.publicRow(was).except) || []).map((x) => GM.principalKey(x)).find((k) => !nextX.has(k) && !named0.has(k));
    if (unnamedX) return named('except_unnamed', { principal: unnamedX });
    // lane vault-standing-request r4: the Save in the per-scope shape — a scope this Save ADDS or whose end / tool it CHANGES is
    // the owner's («你设置的», now); a scope it keeps as it was keeps its writer and time (a page's own `source` is never read)
    // row B-c902: ON AN AGENT'S ENTRY what a card or a request allowed keeps its writer with another end too. The owner's own scope is a SHARE there (src/vault-use-grant.js sharedScope: it opens the
    // entry to a conversation that did not store it), and a dialog that moves every member's end shares nothing: a share is the member taken back and added again
    const agents = !!VR.agentScopeOf(VI.parseRef(String(id)));
    // …and where the checked row has no such scope (the file of the marks was damaged, so none of its members is vouched for; or that member alone fails its mark), who wrote it is read from the
    // stored row as it lies: a card's or a request's word only narrows there, so it is taken; the owner's is not, that one is this Save's own (主开发 r16736)
    const writersOf = (r) => new Map(((r && GM.publicRow(r).to) || []).map((e) => [GM.principalKey(e), new Map(U.scopesOf(e).map((s) => [`${s.kind}\n${s.key}`, s]))]));
    const before = writersOf(verifiedRow(was)), stored = agents ? writersOf(was) : new Map();
    // row B-5418: «ONLY THIS ONE» STAYS WHERE THE PAGE DOES NOT SAY IT, as at a door that marks nothing (GM.onlyCarried): the vault marks the member anew, so it is laid beside it before that. Read from the row as it lies: the word only narrows
    const alone = new Set(((was && Array.isArray(was.to)) ? was.to : []).filter((e) => e && e.keeps === true).map((e) => GM.principalKey(e)));
    const saved = v.row.to.map((e) => {
      const pk = GM.principalKey(e), o = before.get(pk) || new Map(), lies = stored.get(pk) || new Map(), narrow = (s) => (s && !U.sharedScope(s) ? s : undefined);
      const sc = U.scopesOf(e).map((s) => { const at0 = `${s.kind}\n${s.key}`, p = o.get(at0) || narrow(lies.get(at0)); return p && ((p.until === s.until && (p.tool || null) === (s.tool || null)) || (agents && !U.sharedScope(p))) ? { ...s, source: p.source, at: p.at } : { ...s, source: 'owner', at: now() }; });
      return U.scopedMember({ ...e, ...(alone.has(pk) ? { keeps: true } : {}) }, sc);
    });
    const rowTo = GM.placesCarried(wasW, saved, Array.isArray(removePlaces) ? removePlaces : []);   // row B-5418: a page's list says nothing of who leads a team or shares in it; what the vault vouches for of that stays, and is marked anew with the row
    const gives = undecided.has(String(id)) || widens(wasW, { to: rowTo, except: v.row.except });
    if (gives && rev === null) return named(BASE_NEEDED);   // row B-708a: it does not say which row it was read from, so it gives nothing
    if (gives && !reauthed) return named('reveal_needs_password');   // a Save compares with the members the vault vouches for (主开发 r16826); r3130 (d): a Save that DECIDES an undecided row vouches anew for members whose mark is lost — the second word, as the window says
    // r9 (主开发's acceptance of r8, MINOR D): a Save that leaves out a member holding a LIVE window takes the window back — named
    // here (`windowsGone`), so the door tells the press's record as both ✕ roads do
    const keptW = new Set(rowTo.filter((e) => U.scopesOf(e).some((s) => s.kind === 'window' && s.until > t0)).map((e) => GM.principalKey(e)));
    const windowsGone = [...heldW].flatMap(([pk, ws]) => (keptW.has(pk) ? [] : ws.filter((h) => h.until > t0).map((h) => ({ principal: pk, until: h.until }))));
    const g = writing();
    const gen = nextGen();
    const w = rowTo.length || v.row.except.length ? g.set(U.DOOR, String(id), { to: stamp(id, rowTo, v.row.except, gen), except: v.row.except, removeExcept: [...named0], removePlaces: goneFrom(id, rowTo) }, by, { note: { gen } }) : g.remove(U.DOOR, String(id), by, { note: { gen } });   // lane held-except-doors: the ONE writer hears the names this Save gave (THE SEAM: it refuses an unnamed drop too)
    const lost = undecided.has(String(id)); if (w && w.ok) { commitGen(id, gen, w); if (lost) g.payLeftOut?.(); }   // row B-0848: what was owed to a next conversation while this row handed nothing out is written in the act that decides it
    return landed(w, { id: String(id), members: v.row.to.length, ...(windowsGone.length ? { windowsGone } : {}), ...(swept.length ? { swept } : {}), ...(w && w.ok ? { use: landedUse(id) } : {}) });   // r11 (MINOR 3): the row as it landed
  }
  /** ONE member added or widened (the card's «Always», the request default, the carry, an agent's standing request the owner
   *  allowed). `tool` scopes a wildcard PER HOST; `commands` (lane vault-standing-request) the command shapes; `source` who. */
  function addMember(id, principal, { hosts = [], until = null, tool = null, commands = null, source = null, legacy = false, window = null } = {}, { by = 'user' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const was = verifiedRow(rowOf(id));
    const plan = U.withMember(was, principal, { hosts, until, tool, commands, source, at: now(), now: now(), carry: by === 'migration', window });   // r7: `window` — the run card's «Allow for 1 hour» (its end)   // r4: per scope — a scope it names is added, or replaced when there with another end / ended; nothing else moves (the carry: the EARLIER end)
    if (!plan.ok) return named(plan.code);
    const v = rowRules(id, { to: plan.to, except: plan.except }, { was, legacy: legacy && by === 'migration' });   // round 5 (MINOR): validate the plan BEFORE any generation move (a bad plan never bumps the gen); r2 (MAJOR 1): the SAME rules the owner's Save reads; r3: judged on what THIS write brings
    if (!v.ok) return v;
    const g = writing();
    const gen = nextGen();
    const w = g.set(U.DOOR, String(id), { to: stamp(id, plan.to, plan.except, gen), except: plan.except, removeExcept: U.liftedBy(principal), removePlaces: goneFrom(id, plan.to) }, by, { note: { gen } });   // lane held-except-doors: a member added by name is no longer left out — named
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { id: String(id), grant: U.grantIdOf(String(id), GM.principalKey(GM.bareOf(principal))), widened: plan.widened, added: plan.added, changes: plan.changes });
  }
  /** r2 (MAJOR 1): THE QUESTION BEFORE A STANDING REQUEST'S CARD — would addMember write this member? (the plan + the row
   *  rules, nothing written) → { ok: true } | the named refusal the Allow would meet. */
  function judgeMember(id, principal, { hosts = [], until = null, tool = null, commands = null, source = null, window = null } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const was = verifiedRow(rowOf(id));
    const plan = U.withMember(was, principal, { hosts, until, tool, commands, source, at: now(), now: now(), window });
    if (!plan.ok) return named(plan.code);
    const v = rowRules(id, { to: plan.to, except: plan.except }, { was });   // r3: THIS member, the row as it becomes through it — never another member's legacy wildcard
    return v.ok ? { ok: true, changes: plan.changes } : v;   // r4 (B): what the write WOULD change — the door's card words, drawn and compared at the press
  }
  /** r4 (C — the acceptance P4: the all-or-nothing restore went through setRow, judged against the row as the partial write
   *  left it, so a replaced legacy wildcard could not be put back and the refused press left its write): the row AS IT IS
   *  (its verified members, its exceptions) — what restoreRow puts back. → { ok: true, row: {to, except} | null } | vault_locked. */
  function snapshotRow(id) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    const r = verifiedRow(rowOf(id));
    return { ok: true, row: r ? { to: (r.to || []).map((e) => JSON.parse(JSON.stringify(e))), except: (r.except || []).map((x) => ({ ...x })) } : null };
  }
  /** r4 (C): THE RESTORE — a snapshot written back RAW: no row rules, no widening check (it restores what WAS, lawful when it
   *  was written), every member re-marked at a NEW generation (the partial write's row can never be replayed over it); a row
   *  that was not there is removed. → { ok: true, restored: true } | a named refusal (the caller stops by name). */
  const restoreRow = (id, snap, how = {}) => WHO.as(WHO.hub('rolled-back'), () => putBack(id, snap, how));   // (what a step that failed had written goes as it came: nobody's act, for the book of decisions)
  function putBack(id, snap, { by = 'user' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const row = snap && snap.row ? snap.row : null;
    const to = row && Array.isArray(row.to) ? row.to : [], except = row && Array.isArray(row.except) ? row.except : [];
    const g = writing();
    const gen = nextGen();
    const w = to.length || except.length ? g.set(U.DOOR, String(id), { to: stamp(id, to, except, gen), except, removeExcept: ((rowOf(id) || {}).except || []), removePlaces: goneFrom(id, to) }, by, { note: { gen } }) : g.remove(U.DOOR, String(id), by, { note: { gen } });   // lane held-except-doors: the restore replaces the row whole — it names what it replaces
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { restored: true });
  }
  /** nothing of it is left in memory: the row that says so may be on its way to the disk yet, and whoever asks hears of that (B-574d) */
  const goneHere = (id, extra = {}) => { const g = store(); g.asItStands?.(U.DOOR, String(id)); return { ok: true, removed: false, ...extra }; };
  /** ONE member out (a click: a narrowing). */
  /** row B-5418: ONE OF A TEAM LETS ANOTHER ONE USE THE ENTRY (src/server/team-gives.js, which has asked who may): `e` = that share with its scopes, in place of the one it said before. Marked like every member, so the vault is unlocked. Nobody who is left out is let in by it */
  function share(id, e, { by = 'user' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }
    if (!e || e.kind !== 'member' || !GM.principalKey(e)) return named('bad_principal');
    const was = verifiedRow(rowOf(id)), lists = { to: [...((was && was.to) || []).filter((x) => GM.principalKey(x) !== GM.principalKey(e)), e], except: (was && was.except) || [] };
    const v = rowRules(id, lists, { was }); if (!v.ok) return v;
    const g = writing(), gen = nextGen(), w = g.set(U.DOOR, String(id), { to: stamp(id, v.row.to, v.row.except, gen), except: v.row.except, removePlaces: goneFrom(id, v.row.to) }, by, { note: { gen } });
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { id: String(id) });
  }
  function revoke(id, principalKey, { by = 'user' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const was = verifiedRow(rowOf(id));
    if (!was) return goneHere(id);
    const plan = U.withoutMember(was, principalKey, { now: now() });   // r8: the row's ended windows pruned with it
    if (!plan.ok) return named(plan.code);
    const g = writing();
    const gen = nextGen();
    const w = plan.to.length || plan.except.length ? g.set(U.DOOR, String(id), { to: stamp(id, plan.to, plan.except, gen), except: plan.except, removePlaces: goneFrom(id, plan.to) }, by, { note: { gen } }) : g.remove(U.DOOR, String(id), by, { note: { gen } });
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { removed: plan.removed, window: plan.window });   // r8: the end of the live window it took (the door tells its record)
  }
  /** r8 (the r7 acceptance MINOR 4 — «nothing ends just the window early»): ONE member's WINDOW out (its chip's ✕, a click: a
   *  narrowing) — its host and command scopes stay, each with its own end; a member that held only the window goes.
   *  → { ok, removed, until (the window's end), memberGone, grant } | a named refusal. */
  function revokeWindow(id, principalKey, { by = 'user' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const was = verifiedRow(rowOf(id));
    if (!was) return goneHere(id, { until: null });
    const plan = U.withoutWindow(was, principalKey, { now: now() });
    if (!plan.ok) return named(plan.code);
    if (!plan.removed) return goneHere(id, { until: null });
    const g = writing();
    const gen = nextGen();
    const w = plan.to.length || plan.except.length ? g.set(U.DOOR, String(id), { to: stamp(id, plan.to, plan.except, gen), except: plan.except, removePlaces: goneFrom(id, plan.to) }, by, { note: { gen } }) : g.remove(U.DOOR, String(id), by, { note: { gen } });
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { removed: true, until: plan.until, memberGone: plan.memberGone, grant: U.grantIdOf(String(id), String(principalKey || '')) });
  }
  /** r8 (the r7 acceptance MINOR 5): THE HOUR-END PRUNE (the run door arms it at a window's end): the row's ENDED windows out —
   *  a write only when there is one (a locked vault writes nothing: the next write of the row prunes them). r9 (MAJOR A): the
   *  row's 除了 list stays — a row left with no member is kept as an except-only row. → { ok, swept } */
  function pruneWindows(id, { by = 'system' } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const was = verifiedRow(rowOf(id));
    if (!was) return { ok: true, swept: 0 };
    const sw = U.withoutEndedWindows(was.to || [], now());
    if (!sw.swept.length) return { ok: true, swept: 0 };
    const except = was.except || [];   // r9 (MAJOR A): the 除了 list is never pruned with the last window — an except-only row is kept
    const g = writing();
    const gen = nextGen();
    const w = sw.to.length || except.length ? g.set(U.DOOR, String(id), { to: stamp(id, sw.to, except, gen), except, removePlaces: goneFrom(id, sw.to) }, by, { note: { gen } }) : g.remove(U.DOOR, String(id), by, { note: { gen } });
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w, { swept: sw.swept.length });
  }
  /** row B-0848 (主开发 r17371): THE 除了 LIST WITH ONE NAME MORE, as the grants store hands it (grants-store leaveOutAlong: a conversation this
   *  row leaves out went on with a next one). A narrowing, so no second word of the owner; every member is marked anew over it, at a NEW
   *  generation. A locked vault, and marks that are held, refuse it by name: the row stands as it was. → { ok } | a named refusal */
  function leaveOutMore(id, except, { by = 'system', removeExcept = [] } = {}) {
    if (!okId(id)) return named('bad_resource');
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id); if (refused) return refused; }
    const was = verifiedRow(rowOf(id)); if (!was) return { ok: true };
    const g = writing(), gen = nextGen(), w = g.set(U.DOOR, String(id), { to: stamp(id, was.to || [], except, gen), except, removeExcept, removePlaces: goneFrom(id, was.to) }, by, { note: { gen }, laid: true });
    if (w && w.ok) commitGen(id, gen, w);
    return landed(w);
  }
  /** r8: the end of the LIVE window `principalKey` holds on entry `id` (a verified member) — null when none. */
  function windowOf(id, principalKey) {
    const r = verifiedRow(rowOf(id));
    const e = r && (r.to || []).find((x) => GM.principalKey(x) === String(principalKey || ''));
    const t = now(), w = e && U.scopesOf(e).find((s) => s.kind === 'window' && s.until > t && s.until <= t + U.WINDOW_READ_MAX);
    return w ? w.until : null;
  }
  /** The entry is gone: its row goes too. */
  function drop(id, { by = 'user' } = {}) {
    if (!okId(id)) return { ok: true, removed: false };
    if (!rowOf(id)) return goneHere(id);
    if (!unlocked()) return named('vault_locked');
    { const refused = marksRefused(id, { decides: true }); if (refused) return refused; }   // r3002 (a): the marks held / this row undecided — refused before the grants store is touched
    const g = writing();
    const gen = nextGen();
    const w = g.remove(U.DOOR, String(id), by, { note: { gen } });
    if (w && w.ok) commitGen(id, gen, w);   // a dropped row cannot be replayed back: the generation moves on — but only once the removal landed
    return landed(w, { removed: true });
  }
  /** THE CARRY: data/vault-run.json's «always» rows (read by the run door, its mark verified) → members, through the ONE
   *  writer, by 'migration'. → { carried, expired, hostless, failed }. */
  function carry(always, { resourceOf = (x) => x, toolOfWild = null } = {}) {
    const rowsIn = Array.isArray(always) ? always : [];
    const plans = rowsIn.map((a) => U.alwaysCarry([a], { now: now(), resourceOf, toolOfWild }));   // r3275 (6): BY ROW — two old rows may name the same entry × conversation
    const plan = { members: plans.flatMap((p, row) => p.members.map((m) => ({ ...m, row }))), expired: plans.reduce((n, p) => n + p.expired, 0), hostless: plans.reduce((n, p) => n + p.hostless, 0) };
    loadGen(); if (marksHeld()) return { held: true, carried: 0, expired: plan.expired, hostless: plan.hostless, failed: 0, legacy: 0, waits: plan.members.length };   // r3130 (a): nothing carried while held — the rows stay for the next read
    let carried = 0, failed = 0, legacy = 0, waits = 0; const waitedFor = [];   // r3205: which (entry, conversation) waited — the door keeps only those
    for (const m of plan.members) {
      const r = addMember(m.resource, m.principal, { hosts: m.hosts, until: m.until, tool: m.tool || null, legacy: !!m.legacy }, { by: 'migration' });
      if (!r.ok && (r.code === 'marks_undecided' || r.code === 'vault_use_marks_unread')) { waits++; waitedFor.push({ row: m.row, resource: String(m.resource), conv: (m.principal && m.principal.key) || null }); continue; }   // r3130 (a): it waits for the row's decision — never «failed»   // r2: a carried wildcard keeps the CLI it was minted by; r3: one whose CLI nobody can name is carried as a LEGACY member
      if (r.ok) { carried++; if (m.legacy) legacy++; } else { failed++; log(`[vault-use] an «always» row could not be carried (${m.resource}: ${r.code})`); }
    }
    return { carried, expired: plan.expired, hostless: plan.hostless, failed, legacy, waits, waitedFor };
  }
  /** r3 (MAJOR 1): THE WILDCARD CARRY — every stored member's wildcard host with NO tool (the 2.369.363/.364 carry wrote them)
   *  gets the CLI the tool table names for it (`toolOfWild`), through the ONE writer, by 'migration'; one the table cannot name
   *  stays a LEGACY member (named on its row; the door tells the owner once). Run by the door at each unlock, after the carry.
   *  → { ok, healed: [{resource, principal, host, tool}], legacy: [{resource, principal, host}], failed } | vault_locked. */
  function carryWildcards(toolOfWild, { by = 'migration' } = {}) {
    if (!unlocked()) return named('vault_locked');
    loadGen(); if (marksHeld()) return { ok: false, code: 'vault_use_marks_unread', error: marksHold.words() };   // r3002 (a): run again at the next unlock
    const healed = [], legacy = []; let failed = 0;
    for (const raw of store().rowsOfDoor(U.DOOR)) {
      const id = raw && raw.resource;
      if (!okId(id)) continue;
      if (undecided.has(String(id))) continue;   // r3002 (a): an undecided row is never rewritten by a machine write
      const was = verifiedRow(raw);
      const plan = U.withWildTools(was, toolOfWild, { now: now() });   // r4 (D): `legacy` names only a LIVE wildcard scope
      if (!plan.ok) continue;
      for (const l of plan.legacy) legacy.push({ resource: String(id), ...l });
      if (!plan.healed.length) continue;
      const v = rowRules(id, { to: plan.to, except: plan.except }, { was });
      if (!v.ok) { failed++; log(`[vault-use] a legacy wildcard could not be given its tool (${id}: ${v.code})`); continue; }
      const g = writing();
      const gen = nextGen();
      const w = g.set(U.DOOR, String(id), { to: stamp(id, plan.to, plan.except, gen), except: plan.except, removePlaces: goneFrom(id, plan.to) }, by, { note: { gen } });
      if (w && w.ok) { commitGen(id, gen, w); for (const h of plan.healed) healed.push({ resource: String(id), ...h }); } else { failed++; log(`[vault-use] a legacy wildcard could not be given its tool (${id}: ${(w && w.code) || 'not_written'})`); }
    }
    if (healed.length) said();
    return { ok: true, healed, legacy, failed };
  }
  /** The row as the window draws it (+ «used N× by M conversations» per member, from `counts` = VU.countsOf's entry row). */
  const landedUse = (id) => { try { const p = publicFor(String(id)); return { to: p.to || [], except: p.except || [], rev: p.rev, ...(p.unknown ? { unknown: true } : {}), ...(p.unverified ? { unverified: true } : {}) }; } catch { return null; } };   // B-f212's remainder: with its stamp — and a row that could not be read says so (never landed as an empty one)
  function publicFor(id, counts = null) {
    const raw = rowOf(id);
    // round 6 (MINOR item 6): while locked the members cannot be verified — list them «unverified until unlocked» (names/hosts,
    // never the value, never as a held grant), so a hand-written data/grants.json member is not shown as a real grant.
    if (raw && !unlocked()) { const p = U.publicGrants(raw, { now: now() }); return { ...p, unverified: true, rev: revSeen(id), to: (p.to || []).map((e) => ({ ...e, uses: 0, convs: 0 })) }; }
    if (raw) { loadGen(); const why = marksHeld() ? 'marks_unread' : undecided.has(String(id)) ? 'marks_undecided' : null; if (why) { const p = U.publicGrants(raw, { now: now() }); return { ...p, unverified: true, unverifiedWhy: why, ...(why === 'marks_undecided' && undecidedAside && /^vault-use-marks\.json\.corrupt-[\w.-]{1,80}$/.test(undecidedAside) ? { marksAside: undecidedAside } : {}), rev: revSeen(id), to: (p.to || []).map((e) => ({ ...e, uses: 0, convs: 0 })) }; } }   // r3002 (a): listed, never as a held grant
    const p = U.publicGrants(verifiedRow(raw), { now: now() });
    const by = (counts && counts.grants) || {};
    return { ...p, rev: revSeen(id), to: p.to.map((e) => ({ ...e, uses: (by[e.grant] && by[e.grant].uses) || 0, convs: (by[e.grant] && by[e.grant].convs) || 0 })) };   // r11: by its grant id (`grant`); B-f212's remainder: the row's stamp (`rev`) a Save sends back
  }
  /** Every entry THIS caller holds a live member of (`vibespace-vault list`): [{id, grant, hosts, until}]. */
  function heldBy(facts = {}, { shared = null } = {}) {   // `shared(id)` (row B-c902): is that entry another conversation's? Then what the owner wrote alone counts
    const out = [];
    for (const row of store().rowsOfDoor(U.DOOR)) {
      const judge = (more) => U.useVerdict(judgedOf(row), facts, { destinationKnown: false, now: now(), ...more });
      let v = judge({}); if (shared && U.holds(v) && shared(String(row.resource))) v = judge({ shared: true });
      if (U.holds(v) && v.member) out.push({ id: row.resource, grant: v.member.id, hosts: v.member.hosts, toolFor: v.member.toolFor || null, commands: v.member.commands, source: v.member.source, at: v.member.at, until: v.member.until, scopes: v.member.scopes.filter((s) => !s.expired) });   // lane vault-standing-request: the scope + who wrote it + since when; r4: the LIVE scopes, each its own end
    }
    return out;
  }
  /** «WHAT IT MAY USE» (Session Properties, unit what-it-may-use): every entry ONE conversation holds a live member of — THE
   *  door's verdict (`U.useVerdict` over the verified row, the destination not known: the hosts are the member's own words) —
   *  plus the entries a 「除了」 takes it out of, as may-use-model answer rows: the entry's NAME and its member's hosts / until,
   *  never a value. A LOCKED vault cannot verify its members (publicFor's rule) ⇒ ONE answer that says so. */
  function mayUseFor(facts = {}, { shared = null } = {}) {   // `shared(id)`: as heldBy's
    if (!unlocked()) return [{ door: U.DOOR, resource: '*', name: '', ok: false, code: 'vault_locked' }];
    loadGen(); if (marksHeld()) return [{ door: U.DOOR, resource: '*', name: '', ok: false, code: 'vault_use_marks_unread' }];   // r3104 (a): a lookup through the list while held says so — never «nothing held»
    const bare = (k) => { const m = /^(group|conversation):(.+)$/.exec(String(k || '')); return m ? (m[1] === 'group' ? { kind: 'group', id: m[2] } : { kind: 'conversation', key: m[2] }) : null; };
    const nameOf = (id) => { const m = /^[^:]+:([^#]*)(?:#(.*))?$/.exec(String(id)); return m ? (m[2] && m[2] !== 'value' ? `${m[1]} · ${m[2]}` : m[1]) : String(id); };
    const out = [];
    for (const row of store().rowsOfDoor(U.DOOR)) {
      const judge = (more) => U.useVerdict(judgedOf(row), facts, { destinationKnown: false, now: now(), ...more });
      let v = judge({}); if (shared && U.holds(v) && shared(String(row.resource))) v = judge({ shared: true });
      const base = { door: U.DOOR, resource: String(row.resource), name: nameOf(row.resource) };
      if (undecided.has(String(row.resource))) { let rv = null; try { rv = U.useVerdict(heldOf(row), facts, { destinationKnown: false, now: now() }); } catch { rv = null; } if (rv && U.holds(rv)) out.push({ ...base, ok: false, code: 'marks_undecided' }); else if (rv && rv.code === 'excepted') { const p = bare(rv.except); out.push({ ...base, ok: false, code: 'excepted', ...(p ? { except: p } : {}) }); } continue; }   // r3275 (6): an undecided row's 除了 still says «left out»   // r3205 (2): an UNDECIDED row that names this caller as stored is listed as unknown — never skipped as «nothing held» (it fails closed: a run asks its card)
      if (U.holds(v)) {
        const m = v.member || {}; const p = bare(m.principal || (v.entry ? GM.principalKey(v.entry) : ''));
        out.push({ ...base, ok: true, via: m.via || (v.entry && v.entry.kind), ...(p && p.kind === 'group' ? { groupId: p.id } : {}), detail: { hosts: Array.isArray(m.hosts) ? m.hosts.slice(0, 16) : [], until: m.until || null } });
      } else if (v.code === 'excepted') { const p = bare(v.except); out.push({ ...base, ok: false, code: 'excepted', ...(p ? { except: p } : {}) }); }
      else if (v.code === 'groups_unreadable' || v.code === 'unknown_shape') out.push({ ...base, ok: false, code: v.code });
    }
    return out;
  }
  /** r3205 (2): the entries whose row is UNDECIDED and names this caller AS STORED (the agent's list and uses say them as waiting for
   *  the owner — never «none»): [{ id }]. Nothing while held (marksUnread says it) or locked. */
  function undecidedFor(facts = {}) {
    if (!unlocked()) return [];
    loadGen(); if (marksHeld() || !undecided.size) return [];
    const out = [];
    for (const row of store().rowsOfDoor(U.DOOR)) {
      if (!row || !undecided.has(String(row.resource))) continue;
      let v = null; try { v = U.useVerdict(heldOf(row), facts, { destinationKnown: false, now: now() }); } catch { v = null; }
      if (v && U.holds(v)) out.push({ id: String(row.resource) });
    }
    return out;
  }
  /** r3104 (a): the hold's words while the marks are held (a second road's lookup — the agent's list — says it), else null */
  const marksUnread = () => { if (!unlocked()) return null; loadGen(); return marksHeld() ? marksHold.words() : null; };
  try { writing(); } catch { }   // a row of this door may change before the first write here (a Task Group that is deleted), and fail
  return { landing: (fn, then, how) => GS.landing(store(), fn, then, how), answering: (fn, how) => GS.answering(store(), fn, how), _marksHold: marksHold, shutNow: () => (!unlocked() ? 'vault_locked' : (loadGen(), marksHeld()) ? 'vault_use_marks_unread' : null), marksUnread, undecidedFor, rowsOf, verdictFor, heldBy, mayUseFor, setRow, addMember, judgeMember, snapshotRow, restoreRow, share, revoke, revokeWindow, pruneWindows, leaveOutMore, windowOf, drop, carry, carryWildcards, publicFor, statusOf: (code) => STATUS[code] || 400, words: (code) => WORDS[code] || code };
}

module.exports = { create, widens, STATUS, WORDS };
