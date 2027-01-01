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
const { savedMode } = require('../saved-mode.js');   // PURE (row B-4e07)
const { fenceAt } = require('./hand-mode.js');
const { byHandOf, startsBy, pickedAccountOf, ranAccountOf, thereModelOf, wordNote, noteOf } = require('../stated-picks.js');
const { splitExtraArgs } = require('../spawn/line.js');
const { isThirdPartyAccount, servedByThirdParty } = require('../provider-ids.js');
const { sameModel, goesAlong, listHas } = require('../model-providers.js');
const { modeNotRead } = require('../resume-continuity.js');
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const UNREAD = i18nKey('The settings saved with the conversation you are forking cannot be read right now, so nothing was started. Try again in a moment.');
const NOT_JUDGED = i18nKey('VibeSpace could not work out what this fork may start with, so nothing was started. Try again in a moment.');
const PAYER_UNREAD = i18nKey('VibeSpace is still reading the conversations that ran before it restarted, and this may be one of them, so which account pays for the fork is not known and nothing was started. Try again in a moment, or pick an account for that conversation in its Session Properties.');   // row B-22bb
const PAYER_LOST = i18nKey('VibeSpace could not read the record of “{name}”, which is still running, and that may be the conversation you are forking, so which account pays for the fork is not known and nothing was started. Pick an account for the conversation you are forking in its Session Properties.');   // …and trying again tells no more
const NO_MODE_THERE = i18nKey('The conversation you are forking keeps a permission mode that this agent program cannot be started in as a terminal, so nothing was started. Open it as a chat and fork it there.');
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const OWN_MS = 4000;   // the program's settings files lie in the conversation's folder too, and that may be a mount that does not answer
const reading = new Map();   // …one read a folder at a time: an ask that finds one still out joins it, so a mount that answers nobody holds one thread, not one more a press
const bounded = (p, ms) => { let h = null; return Promise.race([p, new Promise((r) => { h = setTimeout(() => r(null), ms); })]).finally(() => clearTimeout(h)); };

const ownSetting = (backend, cwd, version) => {
  const k = `${backend}|${cwd}|${version}`, had = reading.get(k); if (had) return had;
  const p = require('./permission-rules.js').resolveDefaultMode({ backend, cwd, version }).finally(() => reading.delete(k)); reading.set(k, p); return p;
};

/** → { live: the session the source's program runs in now, or null (a terminal that is nobody now, row B-0848, counts for the one it held until that one is proven left, then for the one its lock names; never for a mere claim), and run: that session's id · unread: some run of that program (or of one nobody knows yet) is listed whose conversation the hub cannot name yet · lost: the name such a run is listed under
 *  where its record could not be read: that one stays unnamed as long as this hub runs, the others until their files are read } */
function runningOf(activeSessions, backend, id) {
  const { addressableId } = require('../claude-lock-capture.js'), { nobodyOf } = require('../window-standing.js'), out = { live: null, run: '', unread: false, lost: '' }; let gone = null;
  for (const [sid, s] of activeSessions && typeof activeSessions.entries === 'function' ? activeSessions.entries() : []) {
    if (!s) continue;
    if (s._metaUnread) { const m = s._metaUnread; if (!m.backend || m.backend === backend) { out.unread = true; if (m.why !== 'files') out.lost = out.lost || word(m.sock); } } else if ((s.backend || 'claude') === backend) { if (!out.live && addressableId(s) === id) { out.live = s; out.run = sid; } else { const n = nobodyOf(s); if (!gone && n && (n.left ? n.named : n.was) === id) gone = [s, sid]; } }
  }
  if (!out.live && gone) [out.live, out.run] = gone; return out;
}
/** THE ACCOUNT AN ENDED SOURCE RAN ON, as its next Resume finds it (src/routes/sessions.js heldAccountOfNow, the one finder) → an account's id, 'subscription', or '' = nobody can say: it runs here, a run is listed that may be
 *  it (`unread`), it is another machine's, or that program's accounts are not VibeSpace's to choose. `due` = conversation-ops takesOf, for one that nobody had spoken to when its last run ended (row B-0848): its Resume goes to the
 *  account of that run, whatever is said of the machine (src/ws-create.js) */
async function lastOf(backend, id, { live, unread }, { hostId = null, harness = null, accounts = null, due = null } = {}) {
  if (!id || live || unread || !accounts || !harness || !harness.creds) return '';
  if (hostId || (due && due.paid)) return (due && due.paid) || '';
  try { return word(((await require('../routes/sessions.js').heldAccountOfNow(backend, id, { accounts })) || {}).accountId); } catch { return ''; }
}
/** WHO PAYS THE SOURCE → 'provider': the account saved with it, or the one its run goes on, or (`last`: lastOf) went on, is a third party's · 'login': one of them is known and none is · '': nobody knows (nothing saved and no run
 *  of it known here, or a pool, which may have gone on with its fallback provider). A run its window went back into, whose account nobody has read (`_valuesNotKnown`, B-fb3d), says nothing of it: what is saved is asked */
function paysOf(saved, live, accounts, last = '') {
  const at = word(saved.account) || last; if (isThirdPartyAccount(at) || servedByThirdParty(live)) return 'provider';
  if (live && !(live._valuesNotKnown === true && !word(live._accountId))) return 'login';
  let pool = false; try { pool = ((accounts && typeof accounts.get === 'function' && accounts.get(at)) || {}).type === 'pooled'; } catch { pool = true; }
  return at && !pool ? 'login' : '';
}
/** WAS THAT ACCOUNT REMOVED → a clean list's word alone (a provider's: `provider-unknown`): one that is unread or damaged calls nobody removed. One answer for a fork and for a Resume (row B-a2bc: src/ws-create.js, src/server/delivery-wake.js) */
function removedNow(id, backend, accounts) {
  if (!id || id === 'subscription' || !accounts || (typeof accounts.held === 'function' && accounts.held())) return false;
  try { return isThirdPartyAccount(id) ? (accounts.providerModelFor(id, backend, '') || {}).code === 'provider-unknown' : !/^pv-/.test(id) && !accounts.get(id); } catch { return false; }
}
/** HAS THE ACCOUNT THAT WILL PAY THIS MODEL → true | false | null: not known. A provider says it by its own rows; a program with words of its own (Claude Code: the adapter's `loginTakesModel`) by those; one that writes its list into the home it
 *  runs under (Codex) by that home's list, where one was read: an account of no such home, or a home never read, is «not known». `wait` false: by what was read so far, and no read of that home is waited for */
async function payerHas(on, backend, model, { harness = null, adapter = null, accounts = null, wait = true } = {}) {
  try {
    const pv = isThirdPartyAccount(on) ? accounts.providerModelFor(on, backend, model) || {} : null; if (pv) return pv.ok === true ? true : pv.code === 'model-not-served' ? false : null;
    if (adapter && typeof adapter.loginTakesModel === 'function') return adapter.loginTakesModel(model, require('../model-family.js').loginWord) === true;
    const H = harness && harness.modelHomes, home = H && typeof accounts.cliHomes === 'function' ? accounts.cliHomes(backend, on || 'machine') : null; if (!home) return null;
    if (wait) await bounded(H.ready(home.key), OWN_MS); return listHas(H.listFor(home.key), model);
  } catch { return null; }
}
/** A MODEL STAYS BEHIND WITH THE PROVIDER IT WAS PICKED ON (rows B-a2bc, B-206b, B-fc32; 主开发 r17638: the rule is src/model-providers.js goesAlong, asked here and by nobody else anew): would this start of conversation `id`, or of a fork of it, ask the account that pays, `on`, for a word of
 *  another one, a third party's, that this one does not have? → {as: '' = it goes along, else it stays behind: 'there' = with a provider that stands, 'gone' = with one that was removed · note: whose word it is, for the run's own record (`_modelLeft`: src/stated-picks.js `wordNote`; the next start may know what this one could not; a login's too where `on` is a provider that has it not, for a fork from there), '' = nothing to note · adrift: true where nobody can say whose it is and a provider that stands was the conversation's payer: its own row for it may be gone since}.
 *  A list that was never read is waited for only where the word is a provider's: a person without one waits for nothing.
 *  `locked` = the model is locked for that conversation: it is asked for wherever it goes, and noted, for the start after its lock is off · `gone` = the account that gave way at this start; `named` = its sender names another one: the last run's is what its own record says, else looked up (lastOf); `run` = the run a restart names; `kept` = an object of the caller's: whose word it is, is asked once for all the questions that share it. Nothing saved is touched */
async function staysBehind({ backend, id, model, on = '', read = false, gone = '', named = false, locked = false, run = null, kept = null }, { activeSessions = null, harness = null, adapter = null, accounts = null } = {}) {
  const none = { as: '', note: '' }; if (!accounts || typeof accounts.providerModelFor !== 'function') return none;
  const by = { harness, adapter, accounts }; if (await payerHas(on, backend, model, { ...by, wait: false }) === true) return none;
  const asks = () => whoseWord({ backend, id, model, on, read, gone, named, run }, { activeSessions, harness, accounts }), w = await (kept ? (kept.whose ||= asks()) : asks());
  const its = w.lost ? 'gone' : !isThirdPartyAccount(w.of) || w.of === on ? '' : removedNow(w.of, backend, accounts) ? 'gone' : 'there';
  const has = its ? await payerHas(on, backend, model, by) : null; if (has === true) return none;
  return { as: locked || goesAlong(its, has) ? '' : its, note: its || (w.of && (w.said || isThirdPartyAccount(on))) ? wordNote(w.of, model) : '', ...(w.adrift ? { adrift: true } : {}) };
}
/** …WHOSE WORD IT IS → {of: an account's id, '' = nobody's, or nobody knows; said: a note or a mark says a word about it; lost: that note names no account (written by 2.369.459: its account was removed)}. The surest first: PICKED IN THE LAST RUN, it is that run's account's, a
 *  login's too, whatever was said of it before · the note of that run (`modelLeft`: what its start left behind, or asked for without knowing) · THAT RUN WAS ON THIS VERY WORD, letter for letter, and holds no such note: its account's, whatever the mark says (round 799: an account chosen by mistake and turned back leaves a mark, for that provider has the same word) · the hub's own mark beside the saved one (src/stated-picks.js ⑬) · the word that run was started on, or that was read back from the conversation (`read`): whose account that run was on ·
 *  PICKED SINCE (another word than that run's in every spelling): a provider it was saved with, or that run was on, that has this very word; one that nobody can lay to a provider is asked for · where no record says what that run was on (one from before), it is taken for its own if that provider was removed, or has it */
async function whoseWord({ backend, id, model, on, read, gone, named, run }, { activeSessions, harness, accounts }) {
  const RC = require('../resume-continuity.js'), OPS = require('./conversation-ops.js'), mine = run && Array.isArray(run.ids) && run.ids.includes(id) ? run : null, live = mine ? null : runningOf(activeSessions, backend, id).live; let was = mine || (live && RC.ranOnModel(live)), at = '';
  if (mine) at = word(mine.accountId) || 'subscription'; else if (live) at = word(live._accountId) || (live._valuesNotKnown ? '' : 'subscription');
  if (!was) try { const k = await require('./boot-restore.js').keptRecordOf(`${backend}:${id}`); if (k && k.meta) { was = RC.ranOnModel(k.meta); at = word(k.meta.accountId); } } catch { was = null; }   // (one that cannot be read says nothing)
  was ||= {}; if (was.servedBy) at = was.servedBy;   // (a pool's run held on its fallback provider)
  let c = null; try { c = OPS.savedWith(`${backend}:${id}`); } catch { c = null; }   // (a list that cannot be read says nothing either)
  const is = (n) => !!n && sameModel(n.model, model), left = noteOf(was.modelLeft), mark = thereModelOf(c), says = is(left) && left.by ? left : is(mark) ? mark : is(left) ? left : null, own = sameModel(was.pickedIn || '', model) || (is(mark) && !is(left) && word(was.model) === word(model));
  if (own) return { of: gone || at || 'subscription', said: !!says };   // (a record that names no account: its machine's own login)
  if (says) return { of: says.by, said: true, lost: !says.by };
  const its = sameModel(was.model || '', model), since = !its && !read && typeof was.model === 'string';
  at = gone || (named || mine ? at || OPS.notedWith(`${backend}:${id}`) || (since ? '' : await lastOf(backend, id, {}, { harness, accounts })) : was.servedBy || on);   // (picked since: a look at every kept record is not worth it)
  if (((its || read) && at) || (!since && isThirdPartyAccount(at) && removedNow(at, backend, accounts))) return { of: at };
  const theirs = [pickedAccountOf(c), at].filter((a) => isThirdPartyAccount(a)), of = theirs.find((a) => (accounts.providerModelFor(a, backend, model) || {}).ok === true) || '';
  return { of, adrift: !of && theirs.some((a) => !removedNow(a, backend, accounts)) };
}
/** an account as a page names it → {name: an account's or a third-party provider's, '' = not known here, pool} */
const whoIs = (id, accounts) => { let r = null; try { r = !id ? null : isThirdPartyAccount(id) ? accounts.providerRecordOf(id) : accounts.get(id); } catch { r = null; } return { name: word(r && (r.name || r.label)), pool: !!r && r.type === 'pooled' }; };
/**
 * WHO PAYS THE BRANCH (row B-22bb, 主开发 r16905 / r17147): it starts where a Resume of its source would, by the finder a Resume goes by, never a second one. THE HUB ANSWERS, for every sender: a page holds no ended
 * conversation's last account. → { id: an account's | 'subscription' = the machine's own login | '' = nobody's: the default, `saved`: it was picked for the source, and is saved with the branch too; else it is its run's, and
 * nothing is saved, `gone`: its run's was removed since, `on`: the account that pays, the default's where none is named, '' = none, null = not known now, `name`, `pool`: that one's, as far as it can be read here, `unread`: nobody knows
 * who pays, for a run is listed whose record is still being read and that may be the source: never the default on a guess (the dialog asks which account, the create refuses one that names none), `lost`: the name that run is listed under where its record could not be read, so asking again tells no more }, or null: that program's
 * accounts are not VibeSpace's to choose, or the saved settings cannot be read (branchOf refuses that one).
 * The order: what a person picked for the source · the run it is in now, whose record naming none says the machine's own login, but where its window went back into it and nobody has read it (`_valuesNotKnown`) · ended: the
 * account VibeSpace noted there as its terminal left it (src/stated-picks.js ⑫) · on this machine: the account its next Resume finds (lastOf). AN ACCOUNT NOBODY PICKED THAT WAS REMOVED SINCE (r17147, r17192; `removedNow`), a third-party provider too, is nobody's: a branch takes
 * what a new conversation takes today, and so does the source's own Resume (row B-a2bc), whose bar asks this very answer first (`resumePays`). `picked` = an account that is about to be saved with it, '' = none (`modelGoes`)
 */
async function payerOf({ backend = 'claude', resumeId, hostId = null } = {}, { activeSessions, harness = null, accounts = null, picked = null } = {}) {
  if (!accounts || !harness || !harness.creds) return null;
  const OPS = require('./conversation-ops.js'), cid = String(resumeId || ''); let saved = '', noted = ''; try { const c = picked === null ? OPS.savedWith(`${backend}:${cid}`) : { account: picked }; saved = pickedAccountOf(c); noted = ranAccountOf(c); } catch { return null; }
  const is = runningOf(activeSessions, backend, cid), { live } = is; if (!saved && !live && is.unread) return { id: '', saved: false, gone: false, on: null, name: '', pool: false, unread: true, ...(is.lost ? { lost: is.lost } : {}) };
  const due = saved || live ? null : await OPS.takesOf(activeSessions, backend, cid); if (due && due.paid) try { if (pickedAccountOf(due.stood ? due.stood.saved : OPS.savedWith(`${backend}:${due.from}`)) === due.paid) saved = due.paid; } catch { return null; }   // (nobody had spoken to it: what was picked for the one before it is its own, row B-0848)
  let id = saved || (live ? word(live._accountId) || (live._valuesNotKnown === true ? '' : 'subscription') : noted || await lastOf(backend, cid, is, { hostId, harness, accounts, due }));
  // (an accounts list that cannot be read calls nobody removed, and names no default)
  const unread = typeof accounts.held === 'function' && !!accounts.held(), gone = !saved && removedNow(id, backend, accounts);
  if (gone) id = '';
  let on = ''; try { on = id === 'subscription' ? '' : id || (unread ? null : OPS.openDefaults(backend, { accounts }).accountId || ''); } catch { on = ''; }
  return { id, saved: !!saved, gone, on, ...whoIs(on, accounts) };
}
/** …AND ONCE IT RUNS (the `created` frame's `branch.account`: a terminal's fork has no dialog): that answer, by the account the start resolved to, `on` ('' = the machine's own login), and `hostId` = the other machine it runs on, which
 *  the page may not have named (the create finds it: src/ws-create.js homeOf) */
const paidBy = (pays, on, accounts, hostId = null) => ({ id: pays.id, saved: pays.saved, gone: pays.gone, on: word(on), ...whoIs(word(on), accounts), ...(hostId ? { hostId } : {}) });
/** WHAT THE FORK DIALOG SAID IS WHAT STARTS (r17147 (2)): `told` = the create's `forkTold` {id, on}, the answer its dialog showed; another payer by now ⇒ true, and nothing starts. WHO PAYS is compared, not by whose word: an
 *  account named and the same one as the default are one payer HERE; on another machine (`hostId`) a default may go to that machine's own login, and where its dialog said that login (`own`) beside a default, a start that is on
 *  THIS machine by now has another payer. THE OTHER WAY ROUND (主开发 r17225): the dialog took it for a conversation of this machine and named who pays here, and the create `found` it on another one, whose own login may pay there: another
 *  payer too, though both answers read alike, but where that login was said, or an account is named for the conversation, which pays there as here. «Not known» (null) is none of them, «none» ('') neither */
function paysAnother(told, pays, hostId = null, found = false) {
  if (!told || typeof told !== 'object' || !pays) return false;
  const on = (x) => (x.on === null || x.on === undefined ? null : word(x.on)), there = told.own === true && !!on(told);
  return on(told) !== on(pays) || (found === true && !there && (!pays.id || pays.id === 'subscription')) || (hostId ? word(told.id) !== pays.id : there);
}
/** THE PROGRAM'S OWN SETTING IN A FOLDER, as its files say it → src/permission-rules.js claudeDefaultMode's answer, or null: not known. Claude's own setting is read as the automation keys read it, for a folder of this machine whose storage
 *  answers (src/mount-door.js: asked of memory, before any read); settings of another machine, or handed over in the start's own arguments, are read by nobody here. Asked by a fork (below) and by whoever shows the setting to a person
 *  (src/server/permission-rules.js modeNow) */
async function ownSettingOf({ backend, hostId = null, cwd, settings = false, accounts = null }) {
  if (hostId || settings || require('../mount-door.js').blocked(word(cwd))) return null;
  try { const r = await bounded(ownSetting(backend, word(cwd), require('./permission-rules.js').versionHere(accounts)), OWN_MS); return (r && r.ok && !r.unsure && word(r.mode) && r) || null; } catch { return null; }   // (`unsure`: a fork that names no mode would run in what an older program takes from a project's file)
}
/** WHICH MODE A START RUNS IN THAT NAMES NONE → its word, or null: not known: of a program whose setting lies in files, what they say of that folder; else the word the settings table names for its empty row (Codex: `default`).
 *  `terminal`: the start is a terminal's. Where no file picks one, the program picks by itself there, by things that are not read here (its version, its account): not known. A chat asks */
async function ownModeOf({ harness, backend, hostId, cwd, settings, accounts = null, terminal = false }) {
  const caps = capsOf(backend);
  if (((caps.permissionRules || {}).source) !== 'settings-files') { const row = ((harness && harness.settings && harness.settings.rows) || []).find((r) => r && r.key === 'defaultPermissionMode'); return word(row && row.apply && row.apply.builtIn) || null; }
  const r = await ownSettingOf({ backend, hostId, cwd, settings, accounts }); return r && (r.layer || !terminal) ? word(r.mode) : null;
}

/** WHAT OF THE INSTANCE'S ARGUMENTS A BRANCH TAKES (①–④ above; `fence`: hand-mode.js fenceAt; `asks`: the program's ask-first mode) → { words, left: the ones that name a mode, left behind, or null · hand: by ① · all: by ② (the start names what the run is in, no argument lays it) } */
function argsOf(ask, saved, { live, run, unread }, backend, id, { fence, asks }) {
  const { modeArgs: row, modeOrder: order } = capsOf(backend), words = splitExtraArgs(ask.extraArgs), as = (hand) => givesWay({ row, order, words, own: words, hand, terminal: ask.mode !== 'chat', pick: saved.tools, fence });
  if (!words.length) return { words, left: null, hand: false, all: false };
  const byKey = !live ? false : typeof live._startedByKey === 'boolean' ? live._startedByKey : require('./conversation-ops.js').keyOpened(run, id);
  if (byKey !== false) return { words: [], left: null, hand: false, all: true };
  const hand = as(byHandOf(saved)), picked = savedMode(saved), now = hand || (live ? modeNotRead(live) : unread) && as(picked || word(asks)) || (live && (live.mode === 'chat' || live._argsLeftOut === true) && (!picked || as(picked)) ? as(word(live._permissionMode)) : null);
  return now ? { words: now.words, left: now.left, hand: !!hand, all: false } : { words, left: null, hand: false, all: false };
}

/**
 * @param {object} ask  the create in its sender's words: {backend, resumeId, hostId, cwd, mode, permissionMode, extraArgs, tools}
 * @param {{activeSessions: Map, adapter?: object, harness?: object, accounts?: object}} on
 * @returns {Promise<{ok: true, mode: string, runs: string, from: 'today'|'same'|'kept'|'asks'|'args', keep: boolean, keeps: object|null, tools: object|null, pays: 'provider'|'login'|'', gives: object|null, args: string[]|null, argsLeft: string|null, hand: boolean} | {ok: false, code: string, message: string, i18n: object}>}
 *   `mode` = the one the start names now ('' = none) · `runs` = the one it runs in, as far as anything names one, and `from` why (`args`: an argument of the start lays it; `over` = in place of another one taken from its source) · `keep` = the named one is saved with the branch · `keeps`, `tools` = branchTools' answer (`keeps` is saved with the branch) · `pays` = who pays the source (paysOf) · `gives` = what is saved for a source nobody had spoken to yet, whose own list is still empty: the page could name no model and no effort of it (null: it names the source's own) · `args` = the start's arguments where they are not the sender's (null = as they came), `argsLeft` = the ones that named a mode · `hand` = the mode saved with it was picked by hand.
 *   A program whose terminal is started in no mode (`terminalTakesMode` false: OpenCode's) is told none: the fork of a source that keeps any mode but the program's widest is refused there by name, whatever the default is
 */
async function branchOf(ask, { activeSessions, adapter = null, harness = null, accounts = null } = {}) {
  const backend = ask.backend || 'claude', id = String(ask.resumeId || '');
  const OPS = require('./conversation-ops.js'), { live, run, unread } = runningOf(activeSessions, backend, id), due = live ? null : await OPS.takesOf(activeSessions, backend, id), before = due && due.from;   // (row B-0848: ended before anybody spoke to it, it keeps what the one before it in its terminal does)
  let saved = null; try { const own = OPS.savedWith(`${backend}:${id}`) || {}; saved = before ? startsBy(own, due.stood ? due.stood.saved : OPS.savedWith(`${backend}:${before}`)) : own; } catch (e) { return { ok: false, code: (e && e.code) || 'store_unread', message: UNREAD, i18n: { key: UNREAD } }; }
  const SP = (harness && harness.spawn) || {}, today = word(ask.permissionMode);
  const less = argsOf(ask, saved, { live, run, unread }, backend, id, { fence: fenceAt(adapter, ask.hostId), asks: SP.strictestPermission }), laid = adapter && typeof adapter.modeOfArgs === 'function' ? adapter.modeOfArgs(less.words) : { mode: null, settings: false };
  const own = (terminal) => ownModeOf({ harness, backend, hostId: ask.hostId, cwd: ask.cwd, settings: laid.settings, accounts, terminal });
  const deaf = (s) => !!(adapter && adapter.terminalTakesMode === false && s.mode !== 'chat'), picked = savedMode(saved);
  // (a run that was started with none named and has not said its mode yet is in the program's own, which of a terminal nobody knows where no file picks it; one the instance's arguments lay a mode over is in that one, and so is its branch)
  // (…and one its window went back into, on another machine, and that has not said its mode: started who knows how, so nobody knows, and the branch asks — src/resume-continuity.js, B-a69b)
  const kept = picked || (laid.mode ? '' : live ? (deaf(live) ? '' : word(live._permissionMode) || (modeNotRead(live) ? null : today ? await own(live.mode !== 'chat') : '')) : unread ? null : '');
  // (a copy the program's own store makes, OpenCode's, comes up in the mode of the LAST MESSAGE, not in one picked since, and nobody here reads which that was: whatever mode its source keeps is named, round 718)
  const copied = capsOf(backend).forkBy === 'store';
  const ownNow = kept === '' || today ? null : copied ? kept : await own(ask.mode !== 'chat'), m = KEEPS.branchMode({ kept, today, own: ownNow, order: SP.permissionOrder, asks: SP.strictestPermission });
  if (copied && !today && kept && !KEEPS.isWidest(kept, SP.permissionOrder)) m.from = 'kept';   // (…taken from the source then, and saved with the copy: one that ends before its first message would come back in that other mode)
  // (where arguments gave way to a hand's pick the mode is always named: a setting of the program's own that is the narrower one too, or the branch's next start would take them again)
  const taken = m.from === 'kept' || m.from === 'asks', mode = m.mode || (less.hand ? word(ownNow) : '');
  if (deaf(ask) && kept !== '' && !KEEPS.isWidest(kept, SP.permissionOrder)) return kept === null ? { ok: false, code: 'run_unread', message: NOT_JUDGED, i18n: { key: NOT_JUDGED } } : { ok: false, code: 'fork_mode_not_taken', message: NO_MODE_THERE, i18n: { key: NO_MODE_THERE } };
  // (a mode picked by hand says so with the branch too)
  const hand = !!mode && !deaf(ask) && (less.hand || (byHandOf(saved) === mode && m.from !== 'today'));
  return { ok: true, pays: paysOf(saved, live, accounts, word(saved.account) ? '' : await lastOf(backend, id, { live, unread }, { hostId: ask.hostId, harness, accounts, due })), gives: before ? saved : null, mode, runs: deaf(ask) ? '' : laid.mode || mode, from: laid.mode ? 'args' : m.from, ...(laid.mode && taken && laid.mode !== mode ? { over: true } : {}), keep: !!mode && (hand || (m.from === 'same' ? !!picked : taken)), hand,
    args: less.left || less.all ? less.words : null, argsLeft: less.left,
    ...KEEPS.branchTools({ backend, kept: saved.tools || (live && live._toolPick) || null, asked: ask.tools, mode: m.mode }) };
}

/** THE DIALOG ASKS BEFORE ANYTHING IS STARTED (the socket's `fork-start`: src/ws-handler.js) → the frame of the same name, by its `reqId`: what the create would do with these words and who would pay (`account`: payerOf), a refusal in its own sentence. `hostId` = the other machine that holds the conversation, where the page named none:
 *  the create goes there (src/ws-create.js homeOf), so it is judged as one of that machine. That look walks the folders of every conversation here: once as the dialog opens, and no more at its presses (`looked`: the page was told
 *  that no other machine holds it; the create looks for itself). Nothing is started and nothing is saved */
async function answer(ws, data, { activeSessions, adapterRegistry, hosts, accounts = null } = {}) {
  const backend = data.backend || 'claude', reply = (v) => { try { ws.send(JSON.stringify({ type: 'fork-start', reqId: data.reqId, ...v })); } catch { /* the page that asked is gone */ } };
  try {
    const machineOf = (id) => { try { const h = (hosts && hosts.get(id)) || {}; return h.name || h.host || String(id); } catch { return String(id); } };
    const WC = require('../ws-create.js'); let harness = null; try { harness = require('../harnesses').harnessOf(backend); } catch { harness = null; }
    const home = data.hostId || data.looked === true ? null : await WC.homeOf(data.resumeId, { harness, hosts, cwd: data.cwd }); if (home && home.refused) { reply({ ok: false, ...home.refused }); return; }
    const hostId = home && home.owners.length === 1 ? home.owners[0] : null, ask = hostId ? { ...data, hostId } : data, no = WC.forkRefusalOf({ ...ask, fork: true, resume: true }, backend, ask.hostId ? machineOf(ask.hostId) : null);
    const v = no ? { ok: false, ...no } : await branchOf(ask, { activeSessions, adapter: (adapterRegistry && adapterRegistry.get(backend)) || null, harness, accounts });
    reply(v.ok ? { ok: true, mode: v.runs, from: v.from, keeps: v.keeps, account: await payerOf(ask, { activeSessions, harness, accounts }), ...(hostId ? { hostId } : {}) } : { ok: false, code: v.code, message: v.message, i18n: v.i18n });
  } catch (e) { reply({ ok: false, code: (e && e.code) || 'error', message: NOT_JUDGED, i18n: { key: NOT_JUDGED } }); }
}

/** THE RESUME BAR ASKS WHO PAYS (row B-a2bc, 主开发 r17147 / r17186; the socket's `resume-pays`: src/ws-handler.js), before its press starts anything → the frame of the same name, by its `reqId`: `account` = payerOf's answer for that
 *  conversation of this machine, or {live: true}: it runs by now, and the create opens that window, or null: nothing to say (a program whose conversations each live in one account's own store, one whose accounts are not VibeSpace's to choose, or an answer that failed: the start stays the judge) */
async function resumePays(ws, data, { activeSessions, accounts = null } = {}) {
  const backend = data.backend || 'claude'; let account = null;
  try { const harness = require('../harnesses').harnessOf(backend); if (!(harness.store && harness.store.accountBound === true)) account = runningOf(activeSessions, backend, String(data.resumeId || '')).live ? { live: true } : await payerOf({ backend, resumeId: data.resumeId }, { activeSessions, harness, accounts }); } catch { account = null; }
  try { ws.send(JSON.stringify({ type: 'resume-pays', reqId: data.reqId, account })); } catch { /* the page that asked is gone */ }
}

/** WHAT BECOMES OF THE CONVERSATION'S MODEL ON EACH ACCOUNT IT MAY BE SAVED WITH, OR IS (row B-206b, 主开发 r17638; the socket's `model-goes`: src/ws-handler.js): asked by Session Properties and by the settings of its card as they are drawn and as a person comes to
 *  the choice, so that the press can say it before it saves → the frame of the same name, by its `reqId`: `models` = by each of `accounts` (at most ASKED_MAX, '' = the default) {left: the one the next start does not ask for, back: it is used again once the conversation is moved back, gone: the account that had it was removed (whether this one has it may not be known then), read: nobody picked it, it is the one the
 *  conversation last ran on, name: that account's, '' = its machine's own login}, or null: it goes along, or nothing is known, or that account is none that is known here (removed: that start is refused by its name); `models` null: nobody can say now. `model` = the word of that page, not saved yet. By the start's own question (staysBehind); on a
 *  provider that has not the model picked, by that start's own rule (src/ws-create.js pvModelHere). A POOL THAT HAS JUST MOVED THIS CONVERSATION TO ITS PROVIDER, until that start runs, is asked by the question its own start asks first (`poolChooser`, a peek: src/accounts.js): where that provider has the word, the start asks for it, and nothing is said. Any other start of a pool goes to its logins */
const ASKED_MAX = 200;
async function modelGoes(ws, data, { activeSessions, adapterRegistry, accounts = null, poolChooser = null } = {}) {
  const backend = data.backend || 'claude', id = String(data.resumeId || ''), list = [...new Set((Array.isArray(data.accounts) ? data.accounts : []).filter((a) => typeof a === 'string'))].slice(0, ASKED_MAX); let models = null;
  try {
    const harness = require('../harnesses').harnessOf(backend), adapter = (adapterRegistry && adapterRegistry.get(backend)) || null, c = require('./conversation-ops.js').savedWith(`${backend}:${id}`) || {}, by = { activeSessions, harness, adapter, accounts }, kept = {};
    const picked = word(data.model === undefined ? c.model : data.model), reads = harness.store && harness.store.lastTurnModel, left = c.modelLock ? '' : picked || (typeof reads === 'function' ? word(await bounded(Promise.resolve(reads(id)), OWN_MS)) : '');
    const held = (pool) => { try { const to = poolChooser && poolChooser(pool, { model: null, hinted: true, resumeOf: id, fallbackOnly: true }); return typeof to === 'string' && accounts.poolFallbacksOf(pool).includes(to) ? to : ''; } catch { return ''; } };
    const on = async (a) => {
      const pays = left ? await payerOf({ backend, resumeId: id }, { ...by, picked: a }) : null; if (!pays || pays.on === null || (pays.on && !pays.name)) return null;
      const w = await staysBehind({ backend, id, model: left, on: pays.on, read: !picked, named: true, kept }, by), stays = picked && isThirdPartyAccount(pays.on) ? await payerHas(pays.on, backend, left, by) === false : !!w.as;
      const at = stays && pays.pool ? held(pays.on) : ''; if (at && await payerHas(at, backend, left, by) === true) return null;
      return stays ? { left, back: !!picked && w.as === 'there', gone: w.as === 'gone', read: !picked, name: pays.on ? pays.name : '' } : null;
    };
    models = Object.fromEntries(await Promise.all(list.map(async (a) => [a, await on(a)])));
  } catch { models = null; }
  try { ws.send(JSON.stringify({ type: 'model-goes', reqId: data.reqId, models })); } catch { /* the page that asked is gone */ }
}

module.exports = { branchOf, ownModeOf, ownSettingOf, paysOf, payerOf, paidBy, whoIs, removedNow, payerHas, staysBehind, paysAnother, answer, resumePays, modelGoes, UNREAD, PAYER_UNREAD, PAYER_LOST, NO_MODE_THERE, NOT_JUDGED };
