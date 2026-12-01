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
const crypto = require('crypto');

const ACTION_TYPE = 'sign-in-ask';
const DOOR = 'sign-in-place';
const KINDS = Object.freeze({ ssh: Object.freeze({ what: 'an SSH key' }) });
const SAID_NO_MS = 60 * 60 * 1000;
const CARD_TTL_MS = 24 * 60 * 60 * 1000;   // the card stays answerable a day; an Allow once ends with it; the next try asks again after
const ACTS = Object.freeze(['read', 'name']);

/** THE AGENT's WORDS — the hook's deny reason (English: agent-facing text). Every verb and flag is the vault CLI's own (a leg holds
 *  them against data/bin/vibespace-vault's usage text). act 'read' = the tool reads the file; act 'name' = a command NAMES it and
 *  VibeSpace cannot tell whether it reads it. */
function denyWords({ file, noticeId, saidNo = false, act = 'name' }) {
  const what = act === 'read' ? `it reads ${file}, a key in your user's ~/.ssh` : `it names ${file}, a key in your user's ~/.ssh (VibeSpace cannot tell whether the command reads it)`;
  const head = saidNo
    ? `VibeSpace held this step: ${what} (notice ${noticeId}), and your user said no.`
    : `VibeSpace held this step: ${what} (notice ${noticeId}). Your user has been asked.`;
  return `${head} Do not read the key. To USE an SSH key without seeing it: ask for it once into the vault — vibespace-vault request "<what>" --purpose "<why>" --kind file — then run with it: vibespace-vault run --file KEY=vault://… -- ssh -i '$VAULT_FILE{KEY}' … (ssh, scp, git, rsync, ssh-add and ssh-keygen using a key are never held). The key never enters this conversation.`;
}
/** the card's sentence for an act (an i18n key + its English) */
const cardText = (act) => (act === 'read' ? '{who} tried to read an SSH key: {file}' : '{who} ran a command that names an SSH key: {file}');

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
    try { v = GM.admits(g.rowsFor(DOOR, kind), { conversationKeys: keysOf(caller) }); } catch { return false; }
    if (!v || v.ok !== true) return false;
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
      const list = was.to.filter((p) => !(p && p.kind === 'conversation' && (String(p.key) === from || String(p.key) === to)));
      const r = g.set(DOOR, kind, { to: [...list, { kind: 'conversation', key: to }], except: was.except || [] }, 'sign-in-notice');
      if (r && r.ok) log(`[sign-in] an «Always» written before its conversation had its id now follows the id (${kind})`);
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
    if (!caller || !caller.conversationKey || caller.remote) return { decision: 'pass' };   // not a conversation here (unit 2: a paired machine)
    if (!KINDS[kind]) { log(`[sign-in] an unknown kind was asked (${String(kind).slice(0, 20).replace(/[^\w-]/g, '?')}) — the step passes`); return { decision: 'pass' }; }
    if (typeof file !== 'string' || !file.startsWith('~/.ssh/')) return { decision: 'pass' };
    const how = ACTS.includes(act) ? act : 'name';
    const ck = caller.conversationKey, pair = pairOf(ck, kind), t = now();
    if (alwaysFor(caller, kind)) return { decision: 'pass' };
    if (once.has(pair)) { const until = once.get(pair); once.delete(pair); if (until > t) { log(`[sign-in] ${caller.name || ck}: an allow-once pass spent (${kind})`); return { decision: 'pass' }; } }
    const no = saidNo.get(pair);
    if (no && no.until > t) return { decision: 'deny', reason: denyWords({ file, noticeId: no.noticeId, saidNo: true, act: how }), noticeId: no.noticeId };
    if (no) saidNo.delete(pair);
    let rec = open.get(pair);
    if (rec && userTodos && typeof userTodos.get === 'function') { const it = userTodos.get(rec.todoId); if (!it || it.status !== 'open') { open.delete(pair); byAsk.delete(rec.askId); rec = null; } }
    if (rec) { rec.count++; rec.file = file; rec.tool = String(tool || '').slice(0, 40); rec.act = how; return { decision: 'deny', reason: denyWords({ file, noticeId: rec.noticeId, act: how }), noticeId: rec.noticeId }; }
    const sk = caller.sessionKey || ck;
    settleLost((it) => it.sessionKey === sk && it.action.kind === kind);   // a lost card of this conversation × kind: settled, never a second beside it
    const askId = crypto.randomBytes(16).toString('hex'), noticeId = `ssh-${askId.slice(0, 8)}`;
    const who = String(caller.name || ck).slice(0, 80);
    rec = { askId, noticeId, todoId: null, count: 1, file, tool: String(tool || '').slice(0, 40), act: how, sessionKey: sk, conversationKey: ck, who, kind, at: t };
    if (!userTodos || typeof userTodos.add !== 'function') return { decision: 'pass' };
    try {
      const key = cardText(how);
      const it = userTodos.add(sk, {
        origin: 'agent', urgency: 'urgent', kind: 'action', by: 'agent', sessionName: who, expiresAt: t + CARD_TTL_MS,
        text: key.replace('{who}', () => who).replace('{file}', () => file),   // a function replacer: a name holding «$&» stays its own words
        detail: `Seen: ${rec.tool}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).`,   // r7117 (3): the title already names the file
        i18n: { text: { key, params: { who, file } }, detail: [{ key: 'Seen: {tool}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).', params: { tool: rec.tool } }] },
        action: { type: ACTION_TYPE, askId, kind, noticeId },
      });
      rec.todoId = it && it.id;
    } catch (e) { log(`[sign-in] ${who}: the card could not be filed in For you (${e.message}) — the step passes`); return { decision: 'pass' }; }
    open.set(pair, rec); byAsk.set(askId, rec);
    log(`[sign-in] ${who}: a ${kind} key was named by ${rec.tool} — held, the owner asked (${noticeId})`);
    return { decision: 'deny', reason: denyWords({ file, noticeId, act: how }), noticeId };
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
    if (choice === 'always') {
      const g = G();
      if (!g || typeof g.set !== 'function') return { ok: false, code: 'grants_unavailable' };
      // the resource's ONE row grows by this conversation, in the grant model's one spelling — never written over
      let r;
      try {
        const was = typeof g.whoMayUse === 'function' ? g.whoMayUse(DOOR, rec.kind) : { to: [], except: [] };
        let lasting = rec.conversationKey;
        try { const k = typeof keyNow === 'function' ? keyNow(rec.conversationKey) : null; if (typeof k === 'string' && k) lasting = k; } catch { }
        const me = { kind: 'conversation', key: lasting }, mine = GM.principalKey(me);
        const to = [...(was.to || []).filter((p) => GM.principalKey(p) !== mine), me];
        r = g.set(DOOR, rec.kind, { to, except: was.except || [] }, by);
      } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }
      if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };
    } else if (choice === 'once') once.set(pair, rec.at + CARD_TTL_MS);
    else saidNo.set(pair, { until: now() + SAID_NO_MS, noticeId: rec.noticeId });
    open.delete(pair); byAsk.delete(rec.askId);
    // the item's end in its registry row's words (src/foryou-actions.js ends — a held ask's: allowed / always / denied)
    if (rec.todoId && userTodos && typeof userTodos.setStatus === 'function') { try { const it = userTodos.get?.(rec.todoId); if (it && it.status === 'open') userTodos.setStatus(rec.todoId, 'done', { once: 'allowed', always: 'always', deny: 'denied' }[choice]); } catch { } }
    log(`[sign-in] ${rec.who}: the owner answered ${choice} (${rec.noticeId})`);
    return { ok: true, outcome: choice };
  }

  /** TAKE BACK (the person's door only — «What it may use»): the conversation leaves the door's row, through the store's ONE writer;
   *  its next key read is asked again. `keys` = every key the conversation answers to. → { ok, removed } | { ok: false, code } */
  function revoke(kind, keys, { by = 'owner' } = {}) {
    if (!KINDS[kind]) return { ok: false, code: 'kind_unknown' };
    const ks = new Set((Array.isArray(keys) ? keys : []).map(String).filter(Boolean));
    if (!ks.size) return { ok: false, code: 'conversation_unknown' };
    const g = G();
    if (!g || typeof g.set !== 'function' || typeof g.whoMayUse !== 'function') return { ok: false, code: 'grants_unavailable' };
    let r, removed = 0;
    try {
      const was = g.whoMayUse(DOOR, kind) || { to: [], except: [] };
      const to = (was.to || []).filter((p) => !(p && p.kind === 'conversation' && ks.has(String(p.key))));
      removed = (was.to || []).length - to.length;
      if (!removed) return { ok: true, removed: 0 };
      r = g.set(DOOR, kind, { to, except: was.except || [] }, by);
    } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }
    if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };
    log(`[sign-in] the owner took back «Always» for a conversation (${kind})`);
    return { ok: true, removed };
  }

  return { verdict, answer, revoke, ACTION_TYPE, DOOR, _open: () => [...open.values()].map((r) => ({ ...r })) };
}

module.exports = { create, denyWords, cardText, ACTION_TYPE, DOOR, KINDS, SAID_NO_MS, CARD_TTL_MS, ACTS };
