'use strict';
/**
 * WHAT THE PERSON WRITES TO A STOPPED MEMBER STARTS IT (row B-5418, 主开发 r18284: the owner's yes; lane bl-design), in the groups of a team alone (src/server/groups-engine.js startsFor).
 *
 * THE ROAD (`roadOver`) is that of a reply in For you: src/server/inbox-reopen.js. So what a team lets be started is asked there and nowhere else: the mode its lead may have, the settings of the folder, this machine alone. A person's press is
 * not put into the line the deliveries wait in. It has started once its agent takes messages (src/server/delivery-wake.js openedOver): the message then goes to it by the ladder, as to any member that runs.
 *
 * THE POST HAS ANSWERED LONG BEFORE, so what becomes of the start is a state of its own, one a group and member: `of` → { state: 'starting' }, until the message went to it, or { state: 'failed', started, say }. Every page draws it under the
 * message, and hears of a failure once more by itself (`server-notice`), for by then the room may be closed. The message stands in the group's log either way and waits for it.
 * WHOEVER WRITES AGAIN MEANWHILE joins that start: its message goes after the one before, unless that one's turn carried it already. Each waits in the chain of its own request, for a press counts in no other (src/write-origin.js isPress).
 * In memory: a hub that starts again knows of no start, and the line under the message says that the member is stopped, as it is.
 */
const { conversationOfKey } = require('../inbox-reopen.js');

const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the page words it with t()
/** why nothing was started (the codes: src/team-opening.js START_CODES), or why the message did not go to what was */
const WHY = Object.freeze({
  mode_not_known: i18nKey('What its lead may do without asking is not known now.'),
  no_mode_fits: i18nKey('No permission mode of its agent fits what you allow this team.'),
  agent_off: i18nKey('You do not allow its agent in this team any more.'),
  team_here_only: i18nKey('It was last seen on another machine, and a team runs on VibeSpace\'s own machine alone.'),
  settings_not_allowed: i18nKey('Its folder has settings that you have not allowed for this team yet: the question is in For you.'),
  settings_unread: i18nKey('The settings in its folder could not be read.'),
  lead_in_terminal: i18nKey('Its lead runs in a terminal, and there VibeSpace does not hear what the lead may do without asking.'),
  not_ready: i18nKey('VibeSpace does not know yet whether it is of a team: write again in a moment.'),
  inbox_gone: i18nKey('Its program ended again before it took the message.'),
  inbox_not_open: i18nKey('It took no message for a minute after its start.'),
  no_mid_session: i18nKey('Its agent takes no message while it runs.'),
});
const NOT_STARTED = i18nKey('{name} was not started, and your message waits for it.'), NOT_STARTED_FOR = i18nKey('{name} was not started, and your message waits for it: {why}');
const NOT_TOLD = i18nKey('{name} runs again, but your message has not reached it: it reads it on its next turn.'), NOT_TOLD_FOR = i18nKey('{name} runs again, but your message has not reached it ({why}): it reads it on its next turn.');
/** a refusal in the words a page says → { key, params, then? } (src/lib/notice-words.js) */
function sayOf(name, { started = false, code = null, why = '', i18n = null } = {}) {
  const known = WHY[code] ? { key: WHY[code] } : i18n && typeof i18n.key === 'string' ? i18n : null;
  if (known) return { key: started ? NOT_TOLD : NOT_STARTED, params: { name }, then: [known] };
  return { key: started ? NOT_TOLD_FOR : NOT_STARTED_FOR, params: { name, why: String(why || 'no reason was given').slice(0, 300) } };
}
/** …and in English, for the log and a page that has no words for it */
const enOf = (s) => [s, ...(s.then || [])].map((x) => x.key.replace(/\{(\w+)\}/g, (_, k) => String((x.params || {})[k] ?? ''))).join(' ');

/** `reopen(item, { by })` · `inboxOf(conversation id, session)`: does its agent take messages by now · `factsOf(key)`: where it worked, by its kept record → (session key, name) => { ok: true } | { ok: false, started?, code, why, i18n? }: one start a conversation */
function roadOver({ reopen, inboxOf, factsOf = async () => null, sleep, log } = {}) {
  const opened = require('./delivery-wake.js').openedOver({ inboxOf, ...(sleep ? { sleep } : {}), ...(log ? { log } : {}) }), under = new Map();
  const start = async (key, name) => {
    const conv = conversationOfKey(key); if (!conv) return { ok: false, code: null, why: 'nobody can say which conversation that is' };
    let kept = null; try { kept = await factsOf(key); } catch { /* (the reopen looks for it by itself) */ }
    const r = await reopen({ sessionKey: key, sessionName: name || '', cwd: (kept && kept.cwd) || '', hostId: (kept && kept.hostId) || undefined }, { by: null });
    if (!r || !r.ok) return { ok: false, code: (r && r.code) || null, why: (r && r.why) || 'the conversation did not start', ...(r && r.i18n ? { i18n: r.i18n } : {}) };
    const box = await opened(conv.id, r.sessionId); return box.ok ? { ok: true } : { ok: false, started: box.code !== 'inbox_gone', code: box.code, why: box.why };
  };
  return (key, name = '') => { if (!under.has(key)) under.set(key, start(key, name).catch((e) => ({ ok: false, code: null, why: (e && e.message) || 'the start threw' })).finally(() => under.delete(key))); return under.get(key); };
}

/** `startMember`: the road above, or null: nobody is started · `changed(group)`: its pages are told · `notice(message)`: a broadcast */
function create({ startMember = null, changed = () => {}, notice = () => {}, now = () => Date.now(), log = () => {} } = {}) {
  const stands = new Map(), k = (gid, member) => `${gid}|${member}`;
  const of = (gid, member) => { const s = stands.get(k(gid, member)); return !s ? null : s.state === 'starting' ? { state: s.state, at: s.at } : { ...s }; };
  /** the message of `tell()` → { ok } goes to that member once it runs. False: nobody is started here */
  function ask({ gid, member, key, name }, tell) {
    if (typeof startMember !== 'function' || !key) return false;
    const at = k(gid, member), was = stands.get(at), run = was && was.state === 'starting' ? was : { state: 'starting', at: now(), left: 0, line: null }; run.left++;
    if (run !== was) { stands.set(at, run); run.line = Promise.resolve().then(() => startMember(key, name)).catch((e) => ({ ok: false, why: (e && e.message) || 'the start threw' })); changed(gid); }
    run.line = run.line.then(async (ran) => {
      let r = ran; if (ran.ok) try { r = await tell(); } catch (e) { r = { ok: false, reason: (e && e.message) || 'the delivery threw' }; }
      if (--run.left === 0) ends(at, gid, member, name, run, ran, r); return ran;
    });
    return true;
  }
  /** …nobody waits any more. The last answer holds: whatever the ones before it left, its turn carries */
  function ends(at, gid, member, name, run, ran, r) {
    if (r && r.ok) stands.delete(at);
    else {
      const started = ran.ok || ran.started === true, say = sayOf(name, { ...r, started, why: r && (r.why || r.reason) }), text = enOf(say); stands.set(at, { state: 'failed', at: now(), started, say });
      log(`[groups] ${gid}: a message of the person to ${String(member).slice(0, 8)}: ${started ? 'it runs again, not told' : 'not started'} (${(r && r.code) || 'no code'})`);
      notice({ type: 'server-notice', key: `room-start:${at}:${run.at}`, level: 2, text, i18n: say });
    }
    changed(gid);
  }
  return { ask, of, starting: (gid, member) => (of(gid, member) || {}).state === 'starting' };
}

module.exports = { roadOver, create, sayOf, WHY };
