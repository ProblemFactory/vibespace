'use strict';
// THE IN-PROCESS EXECUTOR (row B-98ea unit 1, lane A — the side that OWNS a profile; 主开发 r6913 / r6995; lane hub-loop-stalls).
// ONE command of a LINKED VibeSpace's conversation, run HERE by this VibeSpace's own driver: the grant judged now, the PURE verb
// table again (src/peer-link.js askVerdict ran it at the door: this side never trusts the other's check), the holder key minted
// or reused (src/server/peer-link-engine.js), the keeper's one admission (attach, the linked holder's facts: its link's entries
// only), the resolve route's bracket taken in process (the keeper's verdicts, the dialog watch's arming and ending, the clock's
// instant for an interruption, the output scrub — src/routes/browser.js's own helpers, exported), the SCOPE road only, then ONE
// driver call — a child with a deadline, never a hold of the loop — and the audit. The lease is read again before the answer:
// gone (untick, End link mid-command) ⇒ grant_ended with NO output. A failure is a code from a closed table; this side's error
// stream never crosses. The answer passes the reply belt (every conversation of this VibeSpace is foreign to a linked holder).
const B = require('../browser-profiles.js');
const PV = require('../browser-peer-verbs.js');
const PK = require('../browser-passkey.js');   // 主开发 r7813: a passkey judged by its standing states
const ST = require('../browser-stuck.js');   // 主开发 r7996: THE ONE RULE of what runs while a fact stands (the person's command line asks it too)

/** 主开发 r7853 (1) / r7996: the standing fact a linked command waits out — its name — or null. The facts the person's own command line
 *  refuses on, from the same dialog answer, JUDGED WITH THE VERB by the same pass rules (src/browser-stuck.js standingPasses — the one
 *  rule the command line asks too): a page dialog open on this holder's OWN tab (its ways out pass; `dialog accept|dismiss` is answered
 *  through the watch in run()), a navigation loop (open, back, reload… pass; on a readable loop the reading verbs too), a page that
 *  answers nothing, Chrome's own dialog window (the busy page's ways out pass). The vault's fill fence is the person's road's own verdict
 *  (fillFenced, below) */
function standingFence(a, verb = '', sub = null) {
  const d = (a && a.dialog) || {};
  if (d.open && !ST.standingPasses('dialog_open', verb)) return 'dialog_open';
  if (d.loop && typeof d.loop === 'object' && !ST.standingPasses('page_loop', verb, { readable: !!d.loop.readable })) return 'page_loop';
  if (d.pageBusy && typeof d.pageBusy === 'object' && !ST.standingPasses('page_busy', verb)) return 'page_busy';
  if (d.native && typeof d.native === 'object' && !ST.standingPasses('native_dialog', verb, { sub })) return 'native_dialog';   // r8103: «dialog accept|dismiss» refused there (the linked table has no status form)
  return null;
}
const FENCES = Object.freeze(['fill_fence', 'dialog_open', 'page_loop', 'page_busy', 'native_dialog']);
/** row B-98ea unit 2d C4a (主开发 r9191 (5); the plan check r9066 (3), (5)): A PICTURE PASSES NO STANDING FACT — it is a way out of none:
 *  a page dialog, a tab the watch cannot see into (or a dialog it cannot place), a navigation loop (screenshot is a loop's way out for
 *  the person's own command line, NEVER for a linked asker), a page that answers nothing, Chrome's own window — each peer_needs_owner by
 *  its why; and a profile whose vault secrets the text road scrubs is never pictured (a page may paint a filled name where no field's box
 *  covers it: picture_unreadable, its why said on this side only). → null | {code, why} */
function pictureFence(a) {
  const d = (a && a.dialog) || {};
  if (d.open) return { code: 'peer_needs_owner', why: 'dialog_open' };
  if (d.blind || d.unattributed) return { code: 'peer_needs_owner', why: 'watch_blind' };
  if (d.loop || d.loopShared) return { code: 'peer_needs_owner', why: 'page_loop' };
  if (d.pageBusy) return { code: 'peer_needs_owner', why: 'page_busy' };
  if (d.native) return { code: 'peer_needs_owner', why: 'native_dialog' };
  if (a && a.scrubOutput) return { code: 'picture_unreadable', why: 'secret_on_page' };
  return null;
}
/** 主开发 r9999 (3): a refusal's NUMBERS (a ratio refusal's detail: the scales, the device ratio, the window, the image) on this side's own
 *  warn line — numbers only, each by its name (never page text), at most 12; never on the answer */
function pictureNumbers(d) {
  if (!d || typeof d !== 'object') return '';
  return Object.entries(d).filter(([k, v]) => /^[A-Za-z]{1,16}$/.test(k) && typeof v === 'number' && Number.isFinite(v)).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(', ');
}
/** the codes a picture's refusal crosses with (every other the keeper answers is picture_unreadable; its own code said on this side) */
const PICTURE_ANSWERS = Object.freeze(['picture_busy', 'picture_too_large', 'picture_unreadable', 'browser_interrupted', 'peer_profile_kind', 'scope_unavailable', 'grant_ended', ...require('../browser-peer-picture.js').PART_CODES]);   // unit 2e: a part refused by its own name crosses (the asking side words it)   // r9750 (f): the keeper's own refusal by its name
/** 主开发 r7996 (1): THE VAULT's FILL FENCE BY THE PERSON's ROAD's OWN VERDICT (src/routes/browser.js liveFillRefusal): the re-check after a
 *  lift, then the live fill's verdict with the verb, its arguments and the fill's frame — reading verbs refused while a fill stands, acting
 *  verbs as the person's road has them (a wait for a text refused, a click inside a fill's frame refused). → true when it refuses */
async function fillFenced(t, dw, verb, argv) {
  if (!t || !t.ok || !dw) return false;
  if (typeof dw.recheckPostLiftFor === 'function') {
    let rc = null; try { rc = await dw.recheckPostLiftFor(t, { verb, argv, batchVerbs: null, targetId: null }); } catch { rc = { ok: false, checkFailed: true }; }
    if (rc && rc.checkFailed) return true;
  }
  if (typeof dw.liveFillVerdictFor !== 'function') return false;
  let lv = null; try { lv = dw.liveFillVerdictFor(t, { verb, argv, batchVerbs: null, targetId: null }); } catch { lv = { ok: false }; }
  return !!lv && !lv.ok;
}
/** 主开发 r7996 (2): the verbs of the linked table that only READ — a dialog answer that could not be read refuses every other */
const READING_VERBS = Object.freeze(['snapshot', 'read', 'get', 'is', 'wait']);
const readsOnly = (argv) => READING_VERBS.includes(String((argv && argv[0]) || '')) || (!!argv && argv[0] === 'tab' && argv[1] === 'list');

const OUT_MAX = 256 * 1024;      // the answer's output bound (said when cut: `cut`, `total`)
const COMMAND_MS = 60 * 1000;    // 主开发 r6995 (6): a command's deadline
const ASKS_PER_MINUTE = 120;     // 主开发 r6995 (6): asks a minute a link (every ask counts)
const PROBE_KEY = 'bk-00000000'; // the road is judged for an agent key BEFORE a holder is minted (a refused caller mints nothing)
const BRACKET = Object.freeze(['dialogAnswerFor', 'dialogTargetFor', 'endVerb', 'foreignOf']);

/**
 * @param keeper   the browser keeper (or a getter)
 * @param dialogs  the dialog watch (or a getter): its scrubOutput is the output's one check
 * @param engine   src/server/peer-link-engine.js
 * @param bracket  src/routes/browser.js's four helpers (the default: that module's exports, when the tree exports them)
 */
/** r9069 (2): the answer's hidden record of the hand-back it carries (never serialized) — the route reads it to put the note back */
const TOLD = Symbol('handed-back note');
function create({ keeper, dialogs = () => null, engine, bracket = null, now = () => Date.now(), log = console } = {}) {
  const busy = new Set();     // a holder key with a command in flight: one command a holder
  const asks = new Map();     // link id → its asks' instants in the last minute
  const K = () => (typeof keeper === 'function' ? keeper() : keeper);
  const D = () => (typeof dialogs === 'function' ? dialogs() : dialogs);
  // row B-98ea unit 2c (line 3): THE OWNER's DRIVING IS THE HOLDER's USE — the keeper's notes (a takeover, the hand-back, an input
  // while the owner drives) reach the link engine here, the one place that holds both; armed at the create when the keeper exists,
  // else at the first ask (a holder exists only after an ask, or from the disk with the keeper already standing)
  let useArmed = false;
  const armUse = () => {
    if (useArmed) return;
    const k = K();
    if (!k || typeof k.onHolderUse !== 'function' || !engine || typeof engine.holderUsed !== 'function') return;
    useArmed = true;
    k.onHolderUse((u) => { try { engine.holderUsed(u && u.browserKey); } catch (e) { log.warn?.(`[peer-link] the holder's use was not noted — ${e && e.message}`); } });
    // r8718 line 4: THE HAND-BACK's NOTE — a linked holder's hand-back (the keeper marks it `peer`) is kept on the holder record until its
    // next ask tells it (below); the owner's typed words ride it when the hand-back carried some
    if (typeof k.onInput === 'function' && typeof engine.noteHandback === 'function') k.onInput((ev) => {
      if (!ev || !ev.peer || ev.kind !== 'handback') return;
      try { engine.noteHandback(ev.browserKey, { at: (ev.state && ev.state.handedBackAt) || now(), heldMs: ev.heldMs || 0, text: typeof ev.note === 'string' ? ev.note : null }); }
      catch (e) { log.warn?.(`[peer-link] the hand-back's note was not kept — ${e && e.message}`); }
    });
    // r9069 (3): THE «never told» LINE WHEN IT IS TRUE — a holder's lease dropped (detached, or dropped by the reconcile) with a note
    // still waiting: the note leaves the record and its link says it was never told, at once (not at that link's next ask)
    if (typeof k.onLease === 'function' && typeof engine.dropNote === 'function') k.onLease((ev) => {
      if (!ev || (ev.kind !== 'detach' && ev.kind !== 'lease-dropped') || !ev.browserKey) return;
      try { engine.dropNote(ev.browserKey); } catch (e) { log.warn?.(`[peer-link] the untold note's line was not kept — ${e && e.message}`); }
    });
  };
  armUse();
  const R = () => {
    if (bracket) return BRACKET.every((n) => typeof bracket[n] === 'function') ? bracket : null;   // a bracket handed whole, or none
    let r = null; try { r = require('../routes/browser.js'); } catch { r = null; }
    return r && BRACKET.every((n) => typeof r[n] === 'function') ? r : null;
  };
  const no = (code, extra = {}) => ({ ok: false, v: 1, code, ...extra });
  /** 120 asks a minute a link → null | the refusal (the asks of the last minute only are kept) */
  function rate(linkId) {
    const t = now(), w = (asks.get(linkId) || []).filter((x) => t - x < 60000);
    if (w.length >= ASKS_PER_MINUTE) { asks.set(linkId, w); return no('peer_rate', { cap: ASKS_PER_MINUTE }); }
    w.push(t); asks.set(linkId, w);
    return null;
  }
  /** a conversation's admission to ONE profile by its link's entries (commit 1's rule) — the same answer for unknown and refused */
  const admitted = (k, profileId, link, key) => { const p = k.profile(String(profileId || '')); return !!p && !p.exitVia && !(typeof k.goesOutBy === 'function' && k.goesOutBy(p.id)) /* row B-1c15: one that goes out by a paired computer, or whose running browser still does: no conversation of a linked VibeSpace stands in that computer's list */ && B.mayAttach(p, { browserKey: null, conversationKeys: [key], peer: link }).ok; };
  /** row B-98ea unit 3 (主开发 r11081 R1): THE ASK NOTED on its link's asked list AFTER its verdict — never awaited, never an input of the
   *  verdict; a list that cannot be kept changes no answer (the engine's own guard, and this one) */
  const noteAsk = (link, conversation, ok) => { try { if (typeof engine.noteAsk === 'function') engine.noteAsk({ link, key: conversation.key, name: conversation.name || '', admitted: !!ok, from: conversation.from || null }); } catch { /* the verdict stands */ } };
  /** browser.profiles: the profiles a link's row admits for this conversation — {id, label} and nothing else (主开发 r7319 M1: through
   *  what the keeper EXPORTS — namedIds() and profile(); test-browser-peer-holder holds this file's keeper calls to the real export list) */
  function profiles({ link, conversation }) {
    const k = K(); if (!k) return no('browser_unavailable');
    armUse();
    let ids = []; try { ids = k.namedIds() || []; } catch { ids = []; }
    const out = [];
    for (const id of ids) { if (!admitted(k, id, link.id, conversation.key)) continue; const p = k.profile(id); if (p) out.push({ id: p.id, label: String(p.label || '').slice(0, 80) }); }
    noteAsk(link.id, conversation, out.length > 0);   // row B-98ea unit 3: admitted = some profile here admits it
    return { ok: true, v: 1, profiles: out };
  }
  /** the 256 KiB cut on a CHARACTER's edge (主开发 r7319 should: never half a character) */
  const cutAt = (text, max) => { const b = Buffer.from(text, 'utf8'); let e = Math.min(max, b.length); while (e > 0 && e < b.length && (b[e] & 0xc0) === 0x80) e--; return b.subarray(0, e).toString('utf8'); };
  /** browser.run: ONE command (argv already judged by the PURE verb table at the door) */
  /** row B-98ea unit 2c (r8718 line 4): the hand-back note that waits rides THIS ask's answer, whatever it is, with this side's own clock so
   *  the asking side says how long ago with no clock of its own. 主开发 r20201: it stays on the record until an ask says that it was read
   *  (`read`), so an answer that never arrived takes nothing with it; a run that throws carries none. An older VibeSpace says nothing of
   *  what it read: it is told one in an answer, named under TOLD (a symbol: never sent), and the route lets it go once that answer went out */
  async function run(args) {
    const told = { bk: null };
    const ans = await runAsk(args, told);   // a throw here takes nothing: the note stays on the record
    if (told.picture) return ans;   // row B-98ea 2d C4a (r9077 (1)): a picture carries no person's words — the note waits for an answer with words
    if (!told.bk || !ans || typeof ans !== 'object' || typeof engine.noteSaid !== 'function') return ans;
    try {
      const k = K(), clock = k && typeof k.clock === 'function' ? k.clock() : now(), n = engine.noteSaid(told.bk, { one: !Array.isArray(args.read) });
      if (!n) return ans;
      const out = { ...ans, handedBack: { ...n, now: clock } };
      if (!Array.isArray(args.read)) Object.defineProperty(out, TOLD, { value: { browserKey: told.bk, id: n.id }, enumerable: false });
      return out;
    } catch (e) {
      log.warn?.(`[peer-link] the hand-back's note waits for the next answer — ${(e && (e.code || e.name)) || 'an error'}`);
      return ans;
    }
  }
  async function runAsk({ link, conversation, profile: profileId, argv, snap = null, read = null }, told = { bk: null }) {
    const k = K(); if (!k) return no('browser_unavailable');
    armUse();
    const r = R(); if (!r) return no('peer_unavailable');   // this tree's browser route does not export its bracket
    const pv = PV.peerVerdict(argv);   // THE PURE VERB TABLE AGAIN: this side never trusts the door's own check (askVerdict ran it)
    if (!pv.ok) return no(pv.code || 'peer_verb_refused', pv.why ? { why: pv.why } : {});
    const allowed = admitted(k, profileId, link.id, conversation.key);
    noteAsk(link.id, conversation, allowed);   // row B-98ea unit 3: the asked list, after the verdict (never awaited)
    if (!allowed) return no('not_granted');   // the row judged NOW; unknown and refused alike
    const road0 = k.peerRoadOf(profileId, PROBE_KEY);
    if (!road0.ok) return no(road0.code, { why: road0.why });
    const facts = { link: link.id, key: conversation.key, name: conversation.name || '' };
    const h = await engine.holderFor(facts);
    if (!h.ok) return no(h.code, h.cap ? { cap: h.cap } : {});
    const bk = h.browserKey;
    told.bk = bk;   // r9069 (2): the note rides in run() once the answer stands — never here, before it exists
    if (Array.isArray(read) && read.length && typeof engine.noteRead === 'function') { try { engine.noteRead(bk, read); } catch (e) { log.warn?.(`[peer-link] what that conversation read was not kept — ${(e && (e.code || e.name)) || 'an error'}`); } }   // r20201: whatever becomes of this command
    const pictured = argv[0] === 'screenshot';   // row B-98ea 2d C4a: the viewport picture (the verb table judged it)
    const partRef = pictured && typeof argv[1] === 'string' ? argv[1] : null;   // unit 2e (r10255): one part by its ref (the table judged its shape)
    if (pictured) told.picture = true;
    if (busy.has(bk)) return no('busy');
    busy.add(bk);
    // 主开发 r7319 M4: THE LINK AND ITS HOLDER STILL STAND and the row admits NOW — asked after the attach (End link pressed while the
    // browser starts) and again before the answer (End link pressed while the command ran): else the lease is detached and the
    // answer is the ended word with NO output
    const stands = () => { const ho = typeof engine.holderOf === 'function' ? engine.holderOf(bk) : null; return !!ho && ho.link === link.id && ho.key === conversation.key && admitted(k, profileId, link.id, conversation.key); };
    const ended = () => { try { if ((k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) k.detach({ profileId, browserKey: bk, by: 'user' }); } catch { /* the lease goes at the reconcile */ } return no('grant_ended'); };
    let armed = false, f = null;
    try {
      try { await k.attach({ profileId, browserKey: bk, peer: facts }); }
      catch (e) { const c = (e && e.code) || 'not_granted'; return no(c === 'not_owner' || c === 'not-found' ? 'not_granted' : c); }
      if (!stands()) return ended();
      const verb = B.auditVerbOf(argv);
      k.tell(bk);
      const paused = typeof k.pausedVerdictFor === 'function' ? k.pausedVerdictFor(bk, profileId, { handles: [], verb }) : null;
      // 主开发 r7813 (2): the paused answer (src/browser-takeover.js browserPausedRefusal) names the moment the person took over
      // `takenAt` — «since» was read here, a field no paused answer has: the moment was never said
      // row B-98ea unit 2c (r8718 line 3): with THIS side's own clock (`at`), so the asking side says for how long with no clock of its own
      if (paused) return no('browser_paused', paused.takenAt ? { since: paused.takenAt, at: k.clock() } : {});
      const road = k.peerRoadOf(profileId, bk);
      if (!road.ok) return no(road.code, { why: road.why });
      const at = k.clock(); f = { browserKey: bk, sessionId: null };
      const dlg = await r.dialogAnswerFor(k, f, profileId, { verb, arm: true, started: true });
      armed = true;
      const d = (dlg && dlg.dialog) || {};
      // a person's prompt or passkey STANDING: answered on this page only (the verb ended below). 主开发 r7813 / r7853 (3): the watch's
      // passkey block is NEVER null; it refuses only in its two STANDING states (passkey_open, passkey_ask), as the route's own rule
      // (src/routes/browser.js dialogAnswerFor pkStands). FOUR states pass, each safe: «none» (no ceremony), «unknown» (the watch cannot
      // see one), «pending» (a ceremony younger than PENDING_SAID_MS, not yet said: the next ask meets it standing) and «refused» (the
      // store refused it: it ended) — and the linked verb table refuses `passkey` by name, so a linked asker never presses a ceremony
      const pkStands = !!(d.passkey && [PK.PASSKEY_OPEN_CODE, PK.PASSKEY_ASK_CODE].includes(d.passkey.state));
      if (pkStands || d.prompt) return no('peer_needs_owner', { why: pkStands ? 'passkey' : 'prompt' });
      // 主开发 r7996 (2): «NOT READ» IS NOT «NONE» FOR A LINKED ASKER — a dialog answer with no frame (no watch, no target, a read that
      // threw) runs no verb that acts; the reading verbs still run (the person's own agent keeps its rule: its own command line)
      if ((!dlg || !dlg.dialog) && !readsOnly(argv)) return no('peer_needs_owner', { why: 'not_read' });
      // 主开发 r7853 (1) / r7996: THE FENCES THE PERSON's OWN COMMAND LINE HONOURS, read from the SAME answer and judged WITH THE VERB
      // by the same pass rules — each refused by name (`why`), nothing run; its ways out run as they run there
      const fence = standingFence(dlg, argv[0], argv[1]);
      if (fence) return no('peer_needs_owner', { why: fence });
      if (pictured) { const pf = pictureFence(dlg); if (pf) { log.warn?.(`[peer-link] ${bk} on ${profileId}: a picture NOT TAKEN — ${pf.why}`); return pf.code === 'peer_needs_owner' ? no(pf.code, { why: pf.why }) : no(pf.code); } }
      const ft = r.dialogTargetFor(k, f, profileId), fw = D();
      if (await fillFenced(ft, fw, verb, argv)) return no('peer_needs_owner', { why: 'fill_fence' });
      // 主开发 r7996 / r8103: a linked asker's `dialog accept|dismiss` ALWAYS goes the watch's road, as the person's command line does (the
      // driver's own verb would queue behind the navigation a dialog holds): with no page dialog open it is answered «no dialog»; the
      // driver's own dialog verb never runs for a linked asker. The answer names what was answered, never the page's own words
      if (argv[0] === 'dialog') {
        if (!(ft && ft.ok && fw && typeof fw.answer === 'function')) return no('peer_needs_owner', { why: 'not_read' });
        const accept = argv[1] === 'accept';
        // 主开发 r8103 (2): THE LINK AND ITS HOLDER READ AGAIN BEFORE THE ANSWER — a link ended a moment before has nothing answered
        if (!stands()) return ended();
        let ans = null; try { ans = await fw.answer(ft, { accept, text: accept && typeof argv[2] === 'string' ? argv[2].slice(0, 2000) : null, by: 'agent' }); } catch { ans = null; }
        try { k.auditPeer({ browserKey: bk, profileId, verb, ok: !!(ans && ans.ok), peer: link.id, conversation: conversation.key }); } catch { /* the audit is said, never the answer */ }
        try { if (typeof engine.noteCommand === 'function') engine.noteCommand(bk, { verb, at, ok: !!(ans && ans.ok) }); } catch { /* its row's last commands */ }
        if (ans && ans.code === 'no_dialog') return no('no_dialog');   // r8103 (3): no page dialog open — said so, nothing else asked
        if (!ans || !ans.ok) return no('peer_needs_owner', { why: 'dialog_unanswered' });
        const out = JSON.stringify({ success: true, data: { answered: accept ? 'accepted' : 'dismissed', type: (ans.dialog && ans.dialog.type) || null }, error: null });
        return B.agentAnswerView({ ok: true, v: 1, exit: 0, out, lease: h.created ? 'new' : 'kept', at }, { me: bk, foreign: r.foreignOf(f) });
      }
      // 主开发 r8103 (2): THE LINK AND ITS HOLDER READ AGAIN BEFORE THE DRIVER's RUN — the fences and the fill verdict above awaited
      if (!stands()) return ended();
      // row B-98ea unit 2d C4a: THE PICTURE — the keeper's capture on the holder's scoped road (C3), never the driver's own screenshot (its
      // file is the driver's, on this machine); the lease, the link and the row read again before the bytes leave; synchronous from there
      if (pictured) {
        // unit 2e (主开发 r10255 line 2, r10433): ONE PART — its spec read from the holder's snapshot as THIS door noted it, for the tab the
        // keeper's road takes (the fill's own adoption: the epoch read here, before that road reads the tab); no dialogs ⇒ no snapshot
        const dw0 = partRef ? D() : null;
        const part = partRef ? { ref: partRef, specOf: dw0 && typeof dw0.pictureRefFor === 'function' && ft && ft.ok ? dw0.pictureRefFor(ft, partRef, snap) : () => ({ ok: false, why: 'no_snapshot' }) } : null;   // r10717 (1): with the asker's own snapshot's sequence
        let pic = null; try { pic = await k.pictureForLease(profileId, bk, { since: at, ...(part ? { part } : {}) }); } catch { pic = null; }
        try { k.auditPeer({ browserKey: bk, profileId, verb, ok: !!(pic && pic.ok), peer: link.id, conversation: conversation.key }); } catch { /* the audit is said, never the answer */ }
        try { if (typeof engine.noteCommand === 'function') engine.noteCommand(bk, { verb, at, ok: !!(pic && pic.ok) }); } catch { /* its row's last commands */ }
        try { await r.dialogAnswerFor(k, f, profileId, { arm: false, outcome: 'ok', ended: true }); armed = false; } catch { /* the watch's own words */ }
        // the lease, the link and the row read again (r7319 M4): an untick or an End link while the capture ran — no bytes leave
        const after = !(k.leasesFor(bk) || []).some((l) => !!l && l.profileId === profileId) ? no('grant_ended') : !stands() ? ended() : null;
        if (after) return after;
        if (!pic || !pic.ok) { const nums = pictureNumbers(pic && pic.detail); log.warn?.(`[peer-link] ${bk} on ${profileId}: a picture NOT TAKEN — ${(pic && pic.code) || 'no answer'}${pic && pic.why ? ` (${pic.why})` : ''}${nums ? ` — ${nums}` : ''}`); return no(PICTURE_ANSWERS.includes(pic && pic.code) ? pic.code : 'picture_unreadable'); }
        return { ok: true, v: 1, picture: pic.png, line: { width: pic.width, height: pic.height, lease: h.created ? 'new' : 'kept', at } };
      }
      const x = await k.execForLease(profileId, bk, argv, { timeout: COMMAND_MS });
      // unit 2e (主开发 r10255 (2)): THE HOLDER's SNAPSHOT NOTED at this door by ONE reader of the driver's reply — the local command line's
      // own (src/browser-verbs.js parseSnapshotRefs, the reader that feeds the person's own fill), bounded as it is; a reply it cannot read
      // notes an EMPTY list (the slot replaced: a picture of a part then refused by name, never an older snapshot's refs). The tree crosses
      // as before (peerReply, below). The note waits on nothing but the watch's own slot (no read, no spawn)
      // r10717 (3): ONE TEXT FOR THE NOTE AND THE TREE — the reply TRIMMED, as peerReply measures it: past PV.TREE_ON_LOOP_MAX the note is
      // EMPTY and the tree is refused tree_too_large below, before the scrub (never a tree that crosses with an empty note, whose parts would
      // be refused stale for ever); the scrub's own change of length is peerReply's to judge, a refused tree hands no sequence
      const treeText = argv[0] === 'snapshot' && x && x.ok ? String(x.stdout || '').trim() : '';
      const treeOver = Buffer.byteLength(treeText, 'utf8') > PV.TREE_ON_LOOP_MAX;
      let snapSeq = null;   // r10717 (1): the slot's own sequence this note wrote — handed with the tree, carried back by a picture of one part
      if (argv[0] === 'snapshot' && x && x.ok) {
        const nt = r.dialogTargetFor(k, f, profileId), dn = D();
        if (nt && nt.ok && dn && typeof dn.noteSnapshot === 'function') {
          // r10646 (THE MUST): THE TREE's OWN BOUND — nothing past PV.TREE_ON_LOOP_MAX is parsed on the hub's loop; past it the note is EMPTY,
          // as for a reply the reader cannot read (the asker's tree is refused too_large by the same bound: it never saw those refs)
          let refs = []; if (!treeOver) { try { const pr = require('../browser-verbs.js').parseSnapshotRefs(treeText); refs = Array.isArray(pr) ? pr : []; } catch { refs = []; } }
          try { const nr = await dn.noteSnapshot(nt, { parsedRefs: refs.slice(0, 16384), since: at }); if (nr && Number.isSafeInteger(nr.seq) && nr.seq > 0) snapSeq = String(nr.seq); } catch { /* the watch's own words */ }
        }
      }
      // 主开发 r7319 (should): the audit line of a linked command goes through THE STORE WRITER, off the loop (a stranger's door drives it)
      try { k.auditPeer({ browserKey: bk, profileId, verb, ok: !!(x && x.ok), peer: link.id, conversation: conversation.key }); } catch { /* the audit is said, never the answer */ }
      try { if (typeof engine.noteCommand === 'function') engine.noteCommand(bk, { verb, at, ok: !!(x && x.ok) }); } catch { /* its row's last commands (主开发 r7022) */ }
      try { if (typeof argv[1] === 'string' && (argv[0] === 'open' || (argv[0] === 'tab' && argv[1] === 'new'))) k.noteLeaseUrl(bk, profileId, argv[argv.length - 1]); } catch { /* optional */ }
      let interrupted = null;
      try { await k.awaitInterruptionSettled({ browserKey: bk, profileId }); interrupted = k.interruptionFor({ browserKey: bk, profileId, since: at, verb }); } catch { interrupted = null; }
      try { await r.dialogAnswerFor(k, f, profileId, { arm: false, outcome: 'ok', ended: true }); armed = false; } catch { /* the watch's own words */ }
      // THE LEASE READ AGAIN, AND THE LINK, ITS HOLDER AND THE ROW (r7319 M4): an untick or an End link while the command ran — no output crosses
      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');
      if (!stands()) return ended();
      if (interrupted) return no('browser_interrupted');
      if (treeOver) return no('tree_too_large');   // r10717 (3): the note's own text judged the tree — never scrubbed, never crossing
      const t = r.dialogTargetFor(k, f, profileId), dw = D();
      if (!t || !t.ok || !dw || typeof dw.scrubOutput !== 'function') return no('scrub_unchecked');
      let sc = null; try { sc = await dw.scrubOutput(t, { out: String((x && x.stdout) || ''), err: '' }); } catch { sc = null; }
      if (!sc || sc.refused || typeof sc.out !== 'string') return no(sc && sc.tooLarge ? 'scrub_too_large' : 'scrub_unchecked');
      // 主开发 r7386 (1): THE THIRD WINDOW — the scrub of a reply over 64 KiB waits on its worker and the loop turns: an End link
      // pressed in that wait ends nothing else. So both checks again AFTER THE LAST WAIT: from here to the answer, synchronous code only
      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');
      if (!stands()) return ended();
      let out = sc.out;
      // row B-98ea unit (3) (lane lg-vault-file, a named exception to this file, 主开发 r8192): the reply crosses ONLY by its row's rule —
      // the page's tree with its fields' values taken out (src/browser-peer-verbs.js peerReply: PURE and synchronous, so this stretch
      // stays free of waits); a reply the rule cannot read does not cross, refused by name
      const crosses = PV.peerReply(argv, out);
      if (!crosses.ok) return no(crosses.code === 'tree_unreadable' || crosses.code === 'tree_too_large' ? crosses.code : 'peer_verb_refused');
      out = crosses.out;
      const total = Buffer.byteLength(out, 'utf8'), cut = total > OUT_MAX;
      if (cut) out = cutAt(out, OUT_MAX);
      const answer = { ok: true, v: 1, exit: x && x.ok ? 0 : 1, out, ...(cut ? { cut: true, total } : {}), ...(snapSeq ? { snap: snapSeq } : {}), lease: h.created ? 'new' : 'kept', at };   // r10717 (1): the tree's own snapshot
      return B.agentAnswerView(answer, { me: bk, foreign: r.foreignOf(f) });   // THE REPLY BELT: every conversation here is foreign to it
    } finally {
      // the dialog watch armed for this verb is ENDED on every road out (a prompt, a throw, an end) — never left armed
      if (armed && f) { try { r.endVerb(f, profileId); } catch { /* its own words */ } }
      busy.delete(bk);
    }
  }
  return { rate, profiles, run, cutAt, TOLD, _busy: busy, _useArmed: () => useArmed };
}

module.exports = { TOLD, create, OUT_MAX, COMMAND_MS, ASKS_PER_MINUTE, BRACKET, standingFence, FENCES, READING_VERBS, pictureFence, PICTURE_ANSWERS };
