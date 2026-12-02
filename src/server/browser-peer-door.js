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

/** 主开发 r7853 (1): the standing fact a linked command waits out — its name — or null: the same facts the person's own command line
 *  refuses on, from the same dialog answer: the vault's fill fence on this holder's tab (`checkActiveTabFence`: a fenced tab of this
 *  holder's browser that the verb may not act on; the door cannot tell which tab is current, so it refuses whenever one stands), a
 *  page dialog open, a navigation loop, a page that answers nothing, Chrome's own dialog window */
function standingFence(a) {
  const d = (a && a.dialog) || {};
  if (a && a.checkActiveTabFence) return 'fill_fence';
  if (d.open) return 'dialog_open';
  if (d.loop && typeof d.loop === 'object') return 'page_loop';
  if (d.pageBusy && typeof d.pageBusy === 'object') return 'page_busy';
  if (d.native && typeof d.native === 'object') return 'native_dialog';
  return null;
}
const FENCES = Object.freeze(['fill_fence', 'dialog_open', 'page_loop', 'page_busy', 'native_dialog']);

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
function create({ keeper, dialogs = () => null, engine, bracket = null, now = () => Date.now(), log = console } = {}) {
  const busy = new Set();     // a holder key with a command in flight: one command a holder
  const asks = new Map();     // link id → its asks' instants in the last minute
  const K = () => (typeof keeper === 'function' ? keeper() : keeper);
  const D = () => (typeof dialogs === 'function' ? dialogs() : dialogs);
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
  const admitted = (k, profileId, link, key) => { const p = k.profile(String(profileId || '')); return !!p && B.mayAttach(p, { browserKey: null, conversationKeys: [key], peer: link }).ok; };
  /** browser.profiles: the profiles a link's row admits for this conversation — {id, label} and nothing else (主开发 r7319 M1: through
   *  what the keeper EXPORTS — namedIds() and profile(); test-browser-peer-holder holds this file's keeper calls to the real export list) */
  function profiles({ link, conversation }) {
    const k = K(); if (!k) return no('browser_unavailable');
    let ids = []; try { ids = k.namedIds() || []; } catch { ids = []; }
    const out = [];
    for (const id of ids) { if (!admitted(k, id, link.id, conversation.key)) continue; const p = k.profile(id); if (p) out.push({ id: p.id, label: String(p.label || '').slice(0, 80) }); }
    return { ok: true, v: 1, profiles: out };
  }
  /** the 256 KiB cut on a CHARACTER's edge (主开发 r7319 should: never half a character) */
  const cutAt = (text, max) => { const b = Buffer.from(text, 'utf8'); let e = Math.min(max, b.length); while (e > 0 && e < b.length && (b[e] & 0xc0) === 0x80) e--; return b.subarray(0, e).toString('utf8'); };
  /** browser.run: ONE command (argv already judged by the PURE verb table at the door) */
  async function run({ link, conversation, profile: profileId, argv }) {
    const k = K(); if (!k) return no('browser_unavailable');
    const r = R(); if (!r) return no('peer_unavailable');   // this tree's browser route does not export its bracket
    const pv = PV.peerVerdict(argv);   // THE PURE VERB TABLE AGAIN: this side never trusts the door's own check (askVerdict ran it)
    if (!pv.ok) return no(pv.code || 'peer_verb_refused', pv.why ? { why: pv.why } : {});
    if (!admitted(k, profileId, link.id, conversation.key)) return no('not_granted');   // the row judged NOW; unknown and refused alike
    const road0 = k.peerRoadOf(profileId, PROBE_KEY);
    if (!road0.ok) return no(road0.code, { why: road0.why });
    const facts = { link: link.id, key: conversation.key, name: conversation.name || '' };
    const h = await engine.holderFor(facts);
    if (!h.ok) return no(h.code, h.cap ? { cap: h.cap } : {});
    const bk = h.browserKey;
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
      if (paused) return no('browser_paused', paused.takenAt ? { since: paused.takenAt } : {});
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
      // 主开发 r7853 (1): THE FENCES THE PERSON's OWN COMMAND LINE HONOURS (data/bin/vibespace-browser), read from the SAME answer — each
      // refused by name (`why`), nothing run. The command line lets a few verbs pass some of them (answer the dialog, leave the tab);
      // a linked asker answers no dialog of the person's and leaves no tab of the person's, so none pass here
      const fence = standingFence(dlg);
      if (fence) return no('peer_needs_owner', { why: fence });
      const x = await k.execForLease(profileId, bk, argv, { timeout: COMMAND_MS });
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
      const t = r.dialogTargetFor(k, f, profileId), dw = D();
      if (!t || !t.ok || !dw || typeof dw.scrubOutput !== 'function') return no('scrub_unchecked');
      let sc = null; try { sc = await dw.scrubOutput(t, { out: String((x && x.stdout) || ''), err: '' }); } catch { sc = null; }
      if (!sc || sc.refused || typeof sc.out !== 'string') return no(sc && sc.tooLarge ? 'scrub_too_large' : 'scrub_unchecked');
      // 主开发 r7386 (1): THE THIRD WINDOW — the scrub of a reply over 64 KiB waits on its worker and the loop turns: an End link
      // pressed in that wait ends nothing else. So both checks again AFTER THE LAST WAIT: from here to the answer, synchronous code only
      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');
      if (!stands()) return ended();
      let out = sc.out;
      const total = Buffer.byteLength(out, 'utf8'), cut = total > OUT_MAX;
      if (cut) out = cutAt(out, OUT_MAX);
      const answer = { ok: true, v: 1, exit: x && x.ok ? 0 : 1, out, ...(cut ? { cut: true, total } : {}), lease: h.created ? 'new' : 'kept', at };
      return B.agentAnswerView(answer, { me: bk, foreign: r.foreignOf(f) });   // THE REPLY BELT: every conversation here is foreign to it
    } finally {
      // the dialog watch armed for this verb is ENDED on every road out (a prompt, a throw, an end) — never left armed
      if (armed && f) { try { r.endVerb(f, profileId); } catch { /* its own words */ } }
      busy.delete(bk);
    }
  }
  return { rate, profiles, run, cutAt, _busy: busy };
}

module.exports = { create, OUT_MAX, COMMAND_MS, ASKS_PER_MINUTE, BRACKET, standingFence, FENCES };
