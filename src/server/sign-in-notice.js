'use strict';
// B-1bdf unit 1 (lane bl-windows, 主开发 r6856) — ORCH: the hub's half of the SIGN-IN NOTICE. A Claude Code conversation's tool call
// named one of its user's SSH private keys (the PreToolUse hook's PURE match, src/ssh-key-notice.js — run IN the hook: this module
// receives a kind and a path word only, never the command's text, never a byte). The hub answers AT ONCE (the hook cannot wait for
// a person):
//   - a GRANTS ROW admits {door 'sign-in-place', resource <kind>, to the conversation} (the owner's «Always») ⇒ pass, nothing filed;
//   - an Allow-once pass waits for this conversation × kind ⇒ pass, and it is spent;
//   - the owner said no within the hour ⇒ deny with the «said no» words, no new card;
//   - else ⇒ DENY with the lawful road, and FILE or JOIN the owner's card (one open card a conversation × kind; a try while it is
//     open joins it and counts).
// THE CARD (For you, answered where it appears — the tray and the conversation's chat card; the decide route is the person's alone):
//   once ⇒ one pass in memory, spent by the conversation's next try (nothing is sent to the agent now: no billed turn);
//   always ⇒ a grants row through the store's ONE writer; deny ⇒ the card closes, the conversation's tries are refused with no new
//   card for SAID_NO_MS. Nothing else is stored; nothing here reads a file, starts a turn or runs on a timer.
// THE OWNER's FRAME: this guards against an ACCIDENT seen in the tool call's own words — it is not a lock. Hub down ⇒ the hook passes.
const crypto = require('crypto');

const ACTION_TYPE = 'sign-in-ask';
const DOOR = 'sign-in-place';
const KINDS = Object.freeze({ ssh: Object.freeze({ what: 'an SSH key' }) });
const SAID_NO_MS = 60 * 60 * 1000;
const CARD_TTL_MS = 24 * 60 * 60 * 1000;   // the card stays answerable a day; the conversation's next try asks again after it

/** THE AGENT's WORDS — the hook's deny reason (English: agent-facing text). Every verb and flag is the vault CLI's own (a leg holds
 *  them against data/bin/vibespace-vault's usage text). */
function denyWords({ file, noticeId, saidNo = false }) {
  const head = saidNo
    ? `VibeSpace held this step: it reads ${file}, a key in your user's ~/.ssh (notice ${noticeId}), and your user said no.`
    : `VibeSpace held this step: it reads ${file}, a key in your user's ~/.ssh (notice ${noticeId}). Your user has been asked.`;
  return `${head} Do not read the key. To USE an SSH key without seeing it: ask for it once into the vault — vibespace-vault request "<what>" --purpose "<why>" --kind file — then run with it: vibespace-vault run --file KEY=vault://… -- ssh -i '$VAULT_FILE{KEY}' … The key never enters this conversation.`;
}

/**
 * create({ userTodos, grants, now, log })
 *   userTodos — the For-you store (add / get / setStatus)
 *   grants    — the grants store, or a getter of it (rowsFor, whoMayUse, set — its ONE writer)
 */
function create({ userTodos = null, grants = null, now = Date.now, log = () => { } } = {}) {
  const GM = require('../grant-model.js');
  const G = () => { try { return typeof grants === 'function' ? grants() : grants; } catch { return null; } };
  const open = new Map();     // `${sessionKey}\n${kind}` → { askId, noticeId, todoId, count, file, tool, sessionKey, who, at }
  const byAsk = new Map();    // askId → the open record
  const once = new Set();     // `${sessionKey}\n${kind}` — one pass, spent by the next try
  const saidNo = new Map();   // `${sessionKey}\n${kind}` → { until, noticeId }
  const pairOf = (sessionKey, kind) => `${sessionKey}\n${kind}`;
  const alwaysFor = (sessionKey, kind) => {
    const g = G();
    if (!g || typeof g.rowsFor !== 'function') return false;
    try { return GM.admits(g.rowsFor(DOOR, kind), { conversationKey: sessionKey }).ok === true; } catch { return false; }
  };

  /** The hook's ask → { decision: 'pass' | 'deny', reason?, noticeId? }. `caller` = { sessionKey, name, remote }. */
  function verdict(caller, { tool, kind, file } = {}) {
    if (!caller || !caller.sessionKey || caller.remote) return { decision: 'pass' };   // not a conversation here (unit 2: a paired machine)
    if (!KINDS[kind] || typeof file !== 'string' || !file.startsWith('~/.ssh/')) return { decision: 'pass' };
    const sk = caller.sessionKey, pair = pairOf(sk, kind), t = now();
    if (alwaysFor(sk, kind)) return { decision: 'pass' };
    if (once.delete(pair)) { log(`[sign-in] ${caller.name || sk}: an allow-once pass spent (${kind})`); return { decision: 'pass' }; }
    const no = saidNo.get(pair);
    if (no && no.until > t) return { decision: 'deny', reason: denyWords({ file, noticeId: no.noticeId, saidNo: true }), noticeId: no.noticeId };
    if (no) saidNo.delete(pair);
    let rec = open.get(pair);
    if (rec && userTodos && typeof userTodos.get === 'function') { const it = userTodos.get(rec.todoId); if (!it || it.status !== 'open') { open.delete(pair); byAsk.delete(rec.askId); rec = null; } }
    if (rec) { rec.count++; rec.file = file; rec.tool = String(tool || '').slice(0, 40); return { decision: 'deny', reason: denyWords({ file, noticeId: rec.noticeId }), noticeId: rec.noticeId }; }
    const askId = crypto.randomBytes(16).toString('hex'), noticeId = `ssh-${askId.slice(0, 8)}`;
    const who = String(caller.name || sk).slice(0, 80);
    rec = { askId, noticeId, todoId: null, count: 1, file, tool: String(tool || '').slice(0, 40), sessionKey: sk, who, kind, at: t };
    if (userTodos && typeof userTodos.add === 'function') {
      try {
        const it = userTodos.add(sk, {
          origin: 'agent', urgency: 'urgent', kind: 'action', by: 'agent', sessionName: who, expiresAt: t + CARD_TTL_MS,
          text: `${who} tried to read an SSH key: ${file}`,
          detail: `Seen: ${rec.tool} on ${file}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).`,
          i18n: { text: { key: '{who} tried to read an SSH key: {file}', params: { who, file } }, detail: [{ key: 'Seen: {tool} on {file}. The step did not run. The agent was told to use the vault instead (a key stored there is used for a command without being read).', params: { tool: rec.tool, file } }] },
          action: { type: ACTION_TYPE, askId, kind, noticeId },
        });
        rec.todoId = it && it.id;
      } catch (e) { log(`[sign-in] ${who}: the card could not be filed in For you: ${e.message}`); }
    }
    open.set(pair, rec); byAsk.set(askId, rec);
    log(`[sign-in] ${who}: a ${kind} key was named by ${rec.tool} — held, the owner asked (${noticeId})`);
    return { decision: 'deny', reason: denyWords({ file, noticeId }), noticeId };
  }

  /** The owner's answer (the person's door only) → { ok, outcome } | { ok: false, code } */
  function answer(askId, choice, { by = 'owner' } = {}) {
    const rec = byAsk.get(String(askId || ''));
    if (!rec) return { ok: false, code: 'ask_unknown' };
    if (!['once', 'always', 'deny'].includes(choice)) return { ok: false, code: 'bad_answer' };
    const pair = pairOf(rec.sessionKey, rec.kind);
    if (choice === 'always') {
      const g = G();
      if (!g || typeof g.set !== 'function') return { ok: false, code: 'grants_unavailable' };
      // the resource's ONE row grows by this conversation — never written over (another conversation's «Always» stays)
      let r;
      try {
        const was = typeof g.whoMayUse === 'function' ? g.whoMayUse(DOOR, rec.kind) : { to: [], except: [] };
        const me = { kind: 'conversation', key: rec.sessionKey }, mine = GM.principalKey(me);
        const to = [...(was.to || []).filter((p) => GM.principalKey(p) !== mine), me];
        r = g.set(DOOR, rec.kind, { to, except: was.except || [] }, by);
      } catch (e) { r = { ok: false, code: (e && e.code) || 'grant_not_written', error: (e && e.message) || String(e) }; }
      if (!r || r.ok !== true) return { ok: false, code: (r && r.code) || 'grant_not_written', error: (r && r.error) || 'the grant could not be saved' };
    } else if (choice === 'once') once.add(pair);
    else saidNo.set(pair, { until: now() + SAID_NO_MS, noticeId: rec.noticeId });
    open.delete(pair); byAsk.delete(rec.askId);
    // the item's end in its registry row's words (src/foryou-actions.js ends — a held ask's: allowed / always / denied)
    if (rec.todoId && userTodos && typeof userTodos.setStatus === 'function') { try { const it = userTodos.get?.(rec.todoId); if (it && it.status === 'open') userTodos.setStatus(rec.todoId, 'done', { once: 'allowed', always: 'always', deny: 'denied' }[choice]); } catch { } }
    log(`[sign-in] ${rec.who}: the owner answered ${choice} (${rec.noticeId})`);
    return { ok: true, outcome: choice };
  }

  return { verdict, answer, ACTION_TYPE, DOOR, _open: () => [...open.values()].map((r) => ({ ...r })) };
}

module.exports = { create, denyWords, ACTION_TYPE, DOOR, KINDS, SAID_NO_MS };
