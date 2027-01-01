'use strict';
/**
 * A NEW CHAT GETS ITS NAME FROM CLAUDE, WHICH IS ASKED FOR IT ONCE (row B-333c; 主开发 r20089, the person's word of 2027-01-01).
 *
 * Claude Code names no conversation of its own accord where VibeSpace runs it (measured fenced on the real 2.1.358: five turns, no row of a title). Asked, it does:
 * `generate_session_title` with what the person began with is one small request of some four kilobytes, on the conversation's own model and account, with no tool and nothing
 * of the conversation beside it; with `persist` it writes the answer into the transcript as well (`ai-title`), so the list knows it from then on by its own walk. It answers
 * beside whatever runs: a message sent meanwhile goes as ever, neither held nor before it.
 *
 * WHEN: a chat that began here as a new one, at the first turn that ends well after the PERSON said something in it. Said by the person is what came through the typing path as
 * theirs (src/server/user-input.js), so a chat that a schedule or another agent opened is asked about only once a person spoke there. A slash command is no such word, nor is a
 * line that is nothing but a file's path: the next real one is.
 * NEVER: where somebody gave it a name, or its program has a title for it already; one resumed or branched; in a terminal; after a turn that was stopped, that failed, or that
 * met a limit (the next good end is asked again); with the setting off.
 * ONCE: an answer ends it. None, or a refusal, is asked for once more and then no more: the first words stay its name, and nobody is told of it. A Claude that does not know the
 * request says so, and is not asked again.
 * WHO PAYS: the account the conversation runs on, for the program sends the request itself. It is a request nobody typed, so it stands in the ledger of those with a row of its
 * own (src/spend-authorizer.js `conversation-name`) and passes the same door: a full day asks for none, and says nothing of it.
 *
 * The state is one field of the session, `_nameAsk` {tries, words, said, rid, at}; its record keeps the count, and that a person has spoken (`said`), never the words. Where they were lost so (the hub was started anew meanwhile) the list's walk says what the conversation begins with (`firstSaid`), and until it
 * has, none is asked for: the next thing a person says there is often «go on», and no name was to be made of that («审查», 2027-01-01).
 * WHAT NO FIGURE HAS: the program writes no row of usage for this request, so neither the usage window nor a team's count by the token sees it; some thousand tokens, once in a conversation.
 */
const { nobodysName } = require('../session-name.js');

const ID = 'vsn-', TRIES = 2, ANSWER_MS = 60 * 1000, WORDS_MAX = 2000, SETTING = 'chat.askClaudeForName';
const ONLY_PATHS = /^(?:[@"'`]*(?:~|[A-Za-z]:)?[\\/][^\s"'`]*["'`]*\s*)+$/, COMMAND = /^\/[A-Za-z][\w:-]*(?:\s|$)/;
/** PURE. What a person typed → their real words in it, '' where there are none: not a slash command, and not the files that were laid in front */
function wordsOf(text) {
  const all = String(text || '').trim(); if (!all || COMMAND.test(all)) return '';
  const lines = all.split('\n'); while (lines.length && (!lines[0].trim() || ONLY_PATHS.test(lines[0].trim()))) lines.shift();
  return lines.join('\n').trim().slice(0, WORDS_MAX).trim();
}
/** PURE. Did that turn end well: it was answered, and neither stopped, failed nor at a limit (`session`: what the engine noted of its end just now) */
const endedWell = (rec, session) => !!rec && rec.type === 'result' && rec.subtype === 'success' && rec.is_error !== true && !/^aborted/.test(String(rec.terminal_reason || '')) && !rec.webui_jump && rec.webui_unsent !== true && !session._stoppedBy && !session._stopAskedAt;
/** PURE. Has it a name that is somebody's, or its program's */
const isNamed = (session, words) => !!session._cliTitle || (session._nameExplicit === true && !nobodysName(session.name, words, session.cwd));

/** Does a start owe one: a new chat of a program that can be asked, or the restart of one that owed it still (`owed`: what its run had of it, src/resume-continuity.js) → the state it begins with, or null */
const atStart = ({ adapter, mode, old = false, owed = null } = {}) => (mode === 'chat' && (!old || owed) && !!adapter && typeof adapter.formatAskName === 'function' ? { tries: 0, words: '', ...(owed || {}) } : null);
/** …what its record keeps of it */
const kept = (st) => (st ? { tries: st.tries, ...(st.words || st.said ? { said: true } : {}) } : null);

/** `write(session, line)`: a line to its program · `patch(sockName, fields)`: into its record · `name(session, title)`: what the program calls it (src/server/session-brain.js noteTitle) */
/** …`lands()`: the spend ledger's own first write, which a hub that has just started waits for (src/server/spend-guard.js whenLedgerLands) */
function create({ adapterOf, spendGuard, setting, write, patch = () => { }, name, lands = async () => false, now = () => Date.now(), log = console.log }) {
  const keep = (session) => { if (session.sockName) { try { Promise.resolve(patch(session.sockName, { nameAsk: kept(session._nameAsk) })).catch(() => { }); } catch { /* its count is in memory */ } } };
  const over = (session, why) => { session._nameAsk = null; keep(session); return why; };
  /** …a person's words went to it */
  function heard(session, text) { const st = session && session._nameAsk; if (!st || st.words || st.said) return; st.words = wordsOf(text); if (st.words) keep(session); }
  /** …the list's walk says what it begins with (src/routes/sessions.js hearTitles): for one whose words were lost */
  function firstSaid(session, text) { const st = session && session._nameAsk; if (st && st.said && !st.words) st.words = wordsOf(text); }
  /** …its turn ended (`rec`: the record that ended it) → what came of it, for the checks */
  async function turnEnded(session, rec) {
    const st = session && session._nameAsk; if (!st || !st.words) return 'nothing';
    if (isNamed(session, st.words)) return over(session, 'named');
    if (st.rid) { if (now() - st.at < ANSWER_MS) return 'asked'; st.rid = null; }   // no answer came: that try is spent
    if (st.tries >= TRIES) return over(session, 'no answer'); if (!endedWell(rec, session)) return 'not now';
    if (!setting()) return over(session, 'off');
    const adapter = adapterOf(session); if (!adapter || typeof adapter.formatAskName !== 'function') return over(session, 'not known');
    const askSpend = () => spendGuard.authorize({ reason: 'conversation-name', session, sessionId: session._webuiId, sessionName: session.name || null });
    let v = null; try { v = askSpend(); if (v && v.ok === false && v.why === 'ledger-unwritten' && await lands() && session._nameAsk === st && !st.rid && !isNamed(session, st.words)) v = askSpend(); } catch (e) { log(`[name] the spend guard threw (${(e && (e.code || e.name)) || 'an error'}): no name is asked for`); }
    if (!v || v.ok !== true) return 'no room';
    const ask = adapter.formatAskName(st.words, ID);
    try { write(session, ask.line); } catch (e) { try { spendGuard.release({ hold: v.hold }); } catch { /* it runs out by itself */ } log(`[name] ${session._webuiId}: its program was not reached (${(e && (e.code || e.name)) || 'an error'})`); return 'not sent'; }
    st.tries++; st.rid = ask.requestId; st.at = now(); keep(session);
    try { spendGuard.note({ reason: 'conversation-name', session, identity: v.identity, hold: v.hold }); } catch (e) { log(`[name] the spend ledger did not take it (${(e && (e.code || e.name)) || 'an error'})`); }
    return 'sent';
  }
  /** …and its program's answer (`r`: a control_response's own) → was it ours */
  function answered(session, r) {
    if (!r || !String(r.request_id || '').startsWith(ID)) return false; const st = session._nameAsk; if (!st || st.rid !== r.request_id) return true;
    const title = r.subtype === 'success' && r.response && typeof r.response.title === 'string' ? r.response.title.replace(/\s+/g, ' ').trim() : '';
    st.rid = null;
    if (title) { const own = !isNamed(session, st.words); over(session, 'named'); if (own && !nobodysName(title, '', session.cwd)) name(session, title); return true; }
    if (r.subtype === 'error' && /\b(?:unsupported|unknown|unrecogni[sz]ed|not supported)\b/i.test(String(r.error || ''))) over(session, 'not known'); else if (st.tries >= TRIES) over(session, 'no answer');
    return true;
  }
  /** …a window went on to a conversation of its own (src/server/window-standing.js): that one is new, and has no name yet */
  function anew(session) { session._nameAsk = atStart({ adapter: adapterOf(session), mode: session.mode }); return kept(session._nameAsk); }
  return { heard, firstSaid, turnEnded, answered, anew };
}

let _it = null;
const install = (it) => { _it = it; return it; }, current = () => _it;
module.exports = { create, install, current, atStart, kept, wordsOf, endedWell, isNamed, ID, TRIES, ANSWER_MS, WORDS_MAX, SETTING };
