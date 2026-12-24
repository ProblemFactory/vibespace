'use strict';
/**
 * WHERE A BRANCH STARTS, ASKED OF THE HUB — the ORCH half of src/fork-keeps.js (row B-a545, 主开发 r16905 / r16912, lane bl-accounts). THE HUB DECIDES, NOT THE PAGE: a page from before this rule, and any other
 * sender of a fork, is held to it too. ONE reader for the create (src/ws-create.js) and for the line of the fork dialog (the socket's `fork-start`, src/ws-handler.js): both hand it the create's own words.
 *
 * WHAT THE SOURCE KEEPS is what is saved with it (Session Properties, a mode pressed in its chat); with none saved, what its program runs in now (r16912 (a)). One that ended with nothing saved keeps nothing:
 * its Resume takes the default too. Where the list of saved settings cannot be read now, nobody knows, and the fork is refused by name: never started on a guess. Right after a restart of the hub a run whose
 * record or files are still being read is listed without its conversation's id (src/server/boot-restore.js `_metaUnread`): while one stands, a source with nothing saved and no run of its own here may be that one.
 * THE INSTANCE'S OWN «Default extra args» ARE THE PERSON'S WORD FOR EVERY START, a branch's too (r16920), and where one lays a mode every conversation runs in that one, a source and its branch alike: BUT WHERE THE SOURCE
 * ITSELF RUNS WITHOUT THEM the branch leaves them behind too, or it would run wider (row B-4492, r16957 (8), r16966): ① the source's mode was picked by hand and is stricter: its own starts leave them out (src/server/hand-mode.js);
 * the mark goes along with the mode, so the branch's next start does as the source's. ② an automation key started the run (or nobody can say who did): it carries none of them, nor does its restart (r16359). ③ it is a chat that
 * runs in a stricter mode now, by a press from before the mark, or a run that says of itself that its start left them out (`_argsLeftOut`: a terminal's pick is saved nowhere else), and nothing is saved with it that is no stricter: the branch is named what is saved, and that one would then run in place of the arguments.
 * ④ nobody can say how the source was started: its window went back into a program on another machine that has not named its mode (`_valuesNotKnown`), or a run is listed whose record is still being read. A branch asks there (B-a69b), and so an
 * argument that lays a wider mode than the one saved with the source stays out, or, with none saved, than the one that asks first. What is told is the mode the branch runs in.
 * WHOSE IS THE SOURCE'S MODEL (round 724): a pick made on a third-party provider's account may be a row of its own, which no login serves; one made on a login is a login's, however it is spelled (a new family's
 * alias, an id of the person's own gateway). Who pays the source is read here with the rest, and the create asks how a pick is spelled only where that is not a login.
 */
const KEEPS = require('../fork-keeps.js');
const { capsOf } = require('../backend-caps.js');
const { givesWay } = require('../mode-args.js');
const { fenceAt } = require('./hand-mode.js');
const { byHandOf } = require('../stated-picks.js');
const { splitExtraArgs } = require('../spawn/line.js');
const { isThirdPartyAccount, servedByThirdParty } = require('../provider-ids.js');
const { modeNotRead } = require('../resume-continuity.js');
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const UNREAD = i18nKey('The settings saved with the conversation you are forking cannot be read right now, so nothing was started. Try again in a moment.');
const NOT_JUDGED = i18nKey('VibeSpace could not work out what this fork may start with, so nothing was started. Try again in a moment.');
const NO_MODE_THERE = i18nKey('The conversation you are forking keeps a permission mode that this agent program cannot be started in as a terminal, so nothing was started. Open it as a chat and fork it there.');
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const OWN_MS = 4000;   // the program's settings files lie in the conversation's folder too, and that may be a mount that does not answer
const reading = new Map();   // …one read a folder at a time: an ask that finds one still out joins it, so a mount that answers nobody holds one thread, not one more a press
const bounded = (p, ms) => { let h = null; return Promise.race([p, new Promise((r) => { h = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(h)); };

const ownSetting = (backend, cwd) => {
  const k = `${backend}|${cwd}`, had = reading.get(k); if (had) return had;
  const p = require('./permission-rules.js').resolveDefaultMode({ backend, cwd }).finally(() => reading.delete(k)); reading.set(k, p); return p;
};

/** → { live: the session the source's program runs in now, or null, and run: that session's id · unread: some run of that program (or of one nobody knows yet) is listed whose conversation the hub cannot name yet } */
function runningOf(activeSessions, backend, id) {
  const { addressableId } = require('../claude-lock-capture.js'), out = { live: null, run: '', unread: false };
  for (const [sid, s] of activeSessions && typeof activeSessions.entries === 'function' ? activeSessions.entries() : []) {
    if (!s) continue;
    if (s._metaUnread) { if (!s._metaUnread.backend || s._metaUnread.backend === backend) out.unread = true; } else if (!out.live && (s.backend || 'claude') === backend && addressableId(s) === id) { out.live = s; out.run = sid; }
  }
  return out;
}
/** WHO PAYS THE SOURCE → 'provider': the account saved with it, or the one its run goes on, is a third party's · 'login': one of them is known and none is · '': nobody knows (nothing saved and no run of it here, or a pool
 *  is saved, which may have gone on with its fallback provider). A run its window went back into, whose account nobody has read (`_valuesNotKnown`, B-fb3d), says nothing of it: what is saved is asked, as of an ended one */
function paysOf(saved, live, accounts) {
  const at = word(saved.account); if (isThirdPartyAccount(at) || servedByThirdParty(live)) return 'provider';
  if (live && !(live._valuesNotKnown === true && !word(live._accountId))) return 'login';
  let pool = false; try { pool = ((accounts && typeof accounts.get === 'function' && accounts.get(at)) || {}).type === 'pooled'; } catch { pool = true; }
  return at && !pool ? 'login' : '';
}
/** WHICH MODE A START RUNS IN THAT NAMES NONE → its word, or null: not known. Claude's own setting is read as the automation keys read it, for a folder of this machine whose storage answers (src/mount-door.js: asked of
 *  memory, before any read); settings of another machine, or handed over in the start's own arguments, are read by nobody here. Else the word the settings table names for its empty row (Codex: `default`) */
async function ownModeOf({ harness, backend, hostId, cwd, settings }) {
  const caps = capsOf(backend);
  if (((caps.permissionRules || {}).source) !== 'settings-files') { const row = ((harness && harness.settings && harness.settings.rows) || []).find((r) => r && r.key === 'defaultPermissionMode'); return word(row && row.apply && row.apply.builtIn) || null; }
  if (hostId || settings || require('../mount-door.js').blocked(word(cwd))) return null;
  try { const r = await bounded(ownSetting(backend, word(cwd)), OWN_MS); return (r && r.ok && word(r.mode)) || null; } catch { return null; }
}

/** WHAT OF THE INSTANCE'S ARGUMENTS A BRANCH TAKES (①–④ above; `fence`: hand-mode.js fenceAt; `asks`: the program's ask-first mode) → { words, left: the ones that name a mode, left behind, or null · hand: by ① · all: by ② (the start names what the run is in, no argument lays it) } */
function argsOf(ask, saved, { live, run, unread }, backend, id, { fence, asks }) {
  const { modeArgs: row, modeOrder: order } = capsOf(backend), words = splitExtraArgs(ask.extraArgs), as = (hand) => givesWay({ row, order, words, own: words, hand, terminal: ask.mode !== 'chat', pick: saved.tools, fence });
  if (!words.length) return { words, left: null, hand: false, all: false };
  const byKey = !live ? false : typeof live._startedByKey === 'boolean' ? live._startedByKey : require('./conversation-ops.js').keyOpened(run, id);
  if (byKey !== false) return { words: [], left: null, hand: false, all: true };
  const hand = as(byHandOf(saved)), picked = word(saved.permission), now = hand || (live ? modeNotRead(live) : unread) && as(picked || word(asks)) || (live && (live.mode === 'chat' || live._argsLeftOut === true) && (!picked || as(picked)) ? as(word(live._permissionMode)) : null);
  return now ? { words: now.words, left: now.left, hand: !!hand, all: false } : { words, left: null, hand: false, all: false };
}

/**
 * @param {object} ask  the create in its sender's words: {backend, resumeId, hostId, cwd, mode, permissionMode, extraArgs, tools}
 * @param {{activeSessions: Map, adapter?: object, harness?: object, accounts?: object}} on
 * @returns {Promise<{ok: true, mode: string, runs: string, from: 'today'|'same'|'kept'|'asks'|'args', keep: boolean, keeps: object|null, tools: object|null, pays: 'provider'|'login'|'', args: string[]|null, argsLeft: string|null, hand: boolean} | {ok: false, code: string, message: string, i18n: object}>}
 *   `mode` = the one the start names now ('' = none) · `runs` = the one it runs in, as far as anything names one, and `from` why (`args`: an argument of the start lays it) · `keep` = the named one is saved with the branch · `keeps`, `tools` = branchTools' answer (`keeps` is saved with the branch) · `pays` = who pays the source (paysOf) · `args` = the start's arguments where they are not the sender's (null = as they came), `argsLeft` = the ones that named a mode · `hand` = the mode saved with it was picked by hand.
 *   A program whose terminal is started in no mode (`terminalTakesMode` false: OpenCode's) is told none: the fork of a source that keeps any mode but the program's widest is refused there by name, whatever the default is
 */
async function branchOf(ask, { activeSessions, adapter = null, harness = null, accounts = null } = {}) {
  const backend = ask.backend || 'claude', id = String(ask.resumeId || '');
  let saved = null; try { saved = require('./conversation-ops.js').savedWith(`${backend}:${id}`) || {}; } catch (e) { return { ok: false, code: (e && e.code) || 'store_unread', message: UNREAD, i18n: { key: UNREAD } }; }
  const { live, run, unread } = runningOf(activeSessions, backend, id), SP = (harness && harness.spawn) || {}, today = word(ask.permissionMode);
  const less = argsOf(ask, saved, { live, run, unread }, backend, id, { fence: fenceAt(adapter, ask.hostId), asks: SP.strictestPermission }), laid = adapter && typeof adapter.modeOfArgs === 'function' ? adapter.modeOfArgs(less.words) : { mode: null, settings: false };
  const own = () => ownModeOf({ harness, backend, hostId: ask.hostId, cwd: ask.cwd, settings: laid.settings });
  const deaf = (s) => !!(adapter && adapter.terminalTakesMode === false && s.mode !== 'chat'), picked = word(saved.permission);
  // (a run that was started with none named and has not said its mode yet is in the program's own; one the instance's arguments lay a mode over is in that one, and so is its branch)
  // (…and one its window went back into, on another machine, and that has not said its mode: started who knows how, so nobody knows, and the branch asks — src/resume-continuity.js, B-a69b)
  const kept = picked || (laid.mode ? '' : live ? (deaf(live) ? '' : word(live._permissionMode) || (modeNotRead(live) ? null : today ? await own() : '')) : unread ? null : '');
  // (a copy the program's own store makes, OpenCode's, comes up in the mode of the LAST MESSAGE, not in one picked since, and nobody here reads which that was: whatever mode its source keeps is named, round 718)
  const copied = capsOf(backend).forkBy === 'store';
  const ownNow = kept === '' || today ? null : copied ? kept : await own(), m = KEEPS.branchMode({ kept, today, own: ownNow, order: SP.permissionOrder, asks: SP.strictestPermission });
  if (copied && !today && kept && !KEEPS.isWidest(kept, SP.permissionOrder)) m.from = 'kept';   // (…taken from the source then, and saved with the copy: one that ends before its first message would come back in that other mode)
  // (where arguments gave way to a hand's pick the mode is always named: a setting of the program's own that is the narrower one too, or the branch's next start would take them again)
  const taken = m.from === 'kept' || m.from === 'asks', mode = m.mode || (less.hand ? word(ownNow) : '');
  if (deaf(ask) && kept !== '' && !KEEPS.isWidest(kept, SP.permissionOrder)) return kept === null ? { ok: false, code: 'run_unread', message: NOT_JUDGED, i18n: { key: NOT_JUDGED } } : { ok: false, code: 'fork_mode_not_taken', message: NO_MODE_THERE, i18n: { key: NO_MODE_THERE } };
  // (a mode picked by hand says so with the branch too)
  const hand = !!mode && !deaf(ask) && (less.hand || (byHandOf(saved) === mode && m.from !== 'today'));
  return { ok: true, pays: paysOf(saved, live, accounts), mode, runs: deaf(ask) ? '' : laid.mode || mode, from: laid.mode ? 'args' : m.from, keep: !!mode && (hand || (m.from === 'same' ? !!picked : taken)), hand,
    args: less.left || less.all ? less.words : null, argsLeft: less.left,
    ...KEEPS.branchTools({ backend, kept: saved.tools || (live && live._toolPick) || null, asked: ask.tools, mode: m.mode }) };
}

/** THE DIALOG ASKS BEFORE ANYTHING IS STARTED (the socket's `fork-start`: src/ws-handler.js) → the frame of the same name, by its `reqId`: what the create would do with these words, a refusal in its own sentence. Nothing is started and nothing is saved */
async function answer(ws, data, { activeSessions, adapterRegistry, hosts } = {}) {
  const backend = data.backend || 'claude', reply = (v) => { try { ws.send(JSON.stringify({ type: 'fork-start', reqId: data.reqId, ...v })); } catch { /* the page that asked is gone */ } };
  try {
    const machineOf = (id) => { try { const h = (hosts && hosts.get(id)) || {}; return h.name || h.host || String(id); } catch { return String(id); } };
    const no = require('../ws-create.js').forkRefusalOf({ ...data, fork: true, resume: true }, backend, data.hostId ? machineOf(data.hostId) : null);
    let harness = null; try { harness = require('../harnesses').harnessOf(backend); } catch { harness = null; }
    const v = no ? { ok: false, ...no } : await branchOf(data, { activeSessions, adapter: (adapterRegistry && adapterRegistry.get(backend)) || null, harness });
    reply(v.ok ? { ok: true, mode: v.runs, from: v.from, keeps: v.keeps } : { ok: false, code: v.code, message: v.message, i18n: v.i18n });
  } catch (e) { reply({ ok: false, code: (e && e.code) || 'error', message: NOT_JUDGED, i18n: { key: NOT_JUDGED } }); }
}

module.exports = { branchOf, paysOf, answer, UNREAD, NO_MODE_THERE, NOT_JUDGED };
