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
  /** browser.profiles: the profiles a link's row admits for this conversation — {id, label} and nothing else */
  function profiles({ link, conversation }) {
    const k = K(); if (!k) return no('browser_unavailable');
    let all = []; try { all = typeof k.named === 'function' ? k.named() || [] : []; } catch { all = []; }
    return { ok: true, v: 1, profiles: all.filter((p) => p && admitted(k, p.id, link.id, conversation.key)).map((p) => ({ id: p.id, label: String(p.label || '').slice(0, 80) })) };
  }
  /** browser.run: ONE command (argv already judged by the PURE verb table at the door) */
  async function run({ link, conversation, profile: profileId, argv }) {
    const k = K(); if (!k) return no('browser_unavailable');
    const r = R(); if (!r) return no('peer_unavailable');   // this tree's browser route does not export its bracket
    if (!admitted(k, profileId, link.id, conversation.key)) return no('not_granted');   // the row judged NOW; unknown and refused alike
    const road0 = k.peerRoadOf(profileId, PROBE_KEY);
    if (!road0.ok) return no(road0.code, { why: road0.why });
    const facts = { link: link.id, key: conversation.key, name: conversation.name || '' };
    const h = await engine.holderFor(facts);
    if (!h.ok) return no(h.code, h.cap ? { cap: h.cap } : {});
    const bk = h.browserKey;
    if (busy.has(bk)) return no('busy');
    busy.add(bk);
    try {
      try { await k.attach({ profileId, browserKey: bk, peer: facts }); }
      catch (e) { const c = (e && e.code) || 'not_granted'; return no(c === 'not_owner' || c === 'not-found' ? 'not_granted' : c); }
      const verb = B.auditVerbOf(argv);
      k.tell(bk);
      const paused = typeof k.pausedVerdictFor === 'function' ? k.pausedVerdictFor(bk, profileId, { handles: [], verb }) : null;
      if (paused) return no('browser_paused', paused.since ? { since: paused.since } : {});
      const road = k.peerRoadOf(profileId, bk);
      if (!road.ok) return no(road.code, { why: road.why });
      const at = k.clock(), f = { browserKey: bk, sessionId: null };
      const dlg = await r.dialogAnswerFor(k, f, profileId, { verb, arm: true, started: true });
      const d = (dlg && dlg.dialog) || {};
      if (d.passkey || d.prompt) { r.endVerb(f, profileId); return no('peer_needs_owner'); }   // a person's prompt: answered on this page only
      const x = await k.execForLease(profileId, bk, argv, { timeout: COMMAND_MS });
      try { k.audit({ sessionId: null, browserKey: bk, profileId, verb, ok: !!(x && x.ok), peer: link.id, conversation: conversation.key }); } catch { /* the audit is said, never the answer */ }
      try { if (typeof engine.noteCommand === 'function') engine.noteCommand(bk, { verb, at, ok: !!(x && x.ok) }); } catch { /* its row's last commands (主开发 r7022) */ }
      try { if (typeof argv[1] === 'string' && (argv[0] === 'open' || (argv[0] === 'tab' && argv[1] === 'new'))) k.noteLeaseUrl(bk, profileId, argv[argv.length - 1]); } catch { /* optional */ }
      let interrupted = null;
      try { await k.awaitInterruptionSettled({ browserKey: bk, profileId }); interrupted = k.interruptionFor({ browserKey: bk, profileId, since: at, verb }); } catch { interrupted = null; }
      try { await r.dialogAnswerFor(k, f, profileId, { arm: false, outcome: 'ok', ended: true }); } catch { /* the watch's own words */ }
      // THE LEASE READ AGAIN: an untick or an End link while the command ran closed its connections — no output crosses
      if (!(k.leasesFor(bk) || []).some((l) => l && l.profileId === profileId)) return no('grant_ended');
      if (interrupted) return no('browser_interrupted');
      const t = r.dialogTargetFor(k, f, profileId), dw = D();
      if (!t || !t.ok || !dw || typeof dw.scrubOutput !== 'function') return no('scrub_unchecked');
      let sc = null; try { sc = await dw.scrubOutput(t, { out: String((x && x.stdout) || ''), err: '' }); } catch { sc = null; }
      if (!sc || sc.refused || typeof sc.out !== 'string') return no(sc && sc.tooLarge ? 'scrub_too_large' : 'scrub_unchecked');
      let out = sc.out;
      const total = Buffer.byteLength(out, 'utf8'), cut = total > OUT_MAX;
      if (cut) out = Buffer.from(out, 'utf8').subarray(0, OUT_MAX).toString('utf8');
      const answer = { ok: true, v: 1, exit: x && x.ok ? 0 : 1, out, ...(cut ? { cut: true, total } : {}), lease: h.created ? 'new' : 'kept', at };
      return B.agentAnswerView(answer, { me: bk, foreign: r.foreignOf(f) });   // THE REPLY BELT: every conversation here is foreign to it
    } finally { busy.delete(bk); }
  }
  return { rate, profiles, run, _busy: busy };
}

module.exports = { create, OUT_MAX, COMMAND_MS, ASKS_PER_MINUTE, BRACKET };
