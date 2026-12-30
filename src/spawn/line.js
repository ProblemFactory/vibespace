/**
 * THE SESSION SPAWN LINE (lane antigravity-spawn-argv, 2026-10-21) — PURE. The ONE builder of what a local session's
 * dtach (or the R6 daemon pipe) runs, for every harness — claude, codex, the ACP agents, antigravity, a shell terminal,
 * the remote roads' local ssh:
 *
 *     node <wrapper> <bufferFile> <metaFile> <ONE executable> …its args          + the session's env
 *
 * THE WRAPPER CONTRACT (data/bin/*-wrapper.js): argv[4] is ONE executable and argv[5…] are ITS args. chat-wrapper
 * appends its stream flags after them; agy-wrapper puts its own flags FIRST (`agy --input-format stream-json … <the
 * settings row's extra args>`). Both read argv[4] as the program they run.
 *
 * THE SESSION'S NAMES RIDE THE SPAWN'S ENV, NEVER THE LINE. EDITOR, the session id and token, PATH, the display, the
 * browser pairs and the adapter's env all go there. The wrapper is born with that env and hands it to its CLI
 * (`env: process.env`).
 *
 * Until 2.369.336 they rode the line as an `env K=V … <cli>` prefix INSIDE the wrapper's argv. That made `/usr/bin/env`
 * the program agy-wrapper ran, with agy's flags in front of the assignments (`env --input-format …` ⇒ env's usage exit
 * 125), so every Antigravity conversation died at its start. It also put the session token in /proc/<pid>/cmdline,
 * which every user of the machine can read, for the whole life of every session (and into the wrappers' spawn logs).
 * test-session-spawn-line is the table and its mutant.
 *
 * B-460d (the owner's yes, 2026-11-17): WHAT A CONVERSATION STARTS NEVER OUTRANKS THE HUB. A local line may start with
 * the CPU priority it runs at — `nice -n 5 node <wrapper> …` — so its FIRST process is born below the hub and
 * everything the wrapper starts inherits it (never a set-priority call after the fork, which races the child's own
 * children). `priority` = { nice: <the nice program's absolute path>, by: 5 } or null (the line as before, byte for
 * byte); src/server/spawn-priority.js decides it, the spawn census (scripts/spawn-env-census.mjs PRIORITY_ROADS) reads it.
 */
'use strict';

const { refusedByName } = require('../device-acts.js');   // PURE
const { HELD_RUNS, heldGone, heldMute, heldElsewhere, placeOf, refusalAt, endAskedOf, sidOk, faultOf, wayBackOf: terminalBackOf } = require('./dial-hold.js');   // PURE (B-fb3d): the words and the asks a held terminal and a chat's run share
const { sweepBlock } = require('../writer-sweep.js');   // the refusal beside a writer nobody could judge
const { attachRefusal, endsNone, lookUnread, strangerRefusal } = require('../resume-line.js');   // PURE: an automation's own resume goes on with no program that runs already, and ends none
const { splitExtraArgs } = require('../mode-args.js');   // PURE: THE ONE SPLIT of a person's extra arguments, in a file the page can load too (row B-4492): this one reaches programs
const { withHandedMark } = require('../conversation-env.js');   // PURE: the computed mark (B-ba47's follow-up, 主开发 r979)
const ASSIGN = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/;

/** `K=V` strings (the pairs the create path collects) → an env object; a later pair wins, as `env K=V` did. */
function pairsEnv(pairs) {
  const out = {};
  for (const p of pairs || []) {
    const m = ASSIGN.exec(String(p));
    if (!m) throw new Error(`session spawn line: not a NAME=value pair: ${String(p).slice(0, 80)}`);
    out[m[1]] = m[2];
  }
  return out;
}

/** Why `exe` cannot be the line's executable, or null. A launcher (`env`) or an assignment in the executable's place
 *  is the shape that killed every Antigravity start: refused here, by name, before anything spawns. */
function exeRefusal(exe) {
  const s = exe == null ? '' : String(exe);
  if (!s.trim()) return 'session spawn line: no executable';
  if (ASSIGN.test(s)) return `session spawn line: an env assignment where the executable goes: ${s.split('=')[0]}=…`;
  if (/(^|\/)env$/.test(s)) return `session spawn line: ${s} is a launcher, not the agent's executable — the session's names ride the spawn's env`;
  return null;
}

/** B-460d: the niceness a start is lowered by (relative to the hub's own: `nice -n` adds it) */
const PRIORITY_BY = 5;
/** PURE: a start's priority → the words before its program — `<nice> -n <by>` — or none. Refused BY NAME when it is not
 *  an absolute program and a step of 1–19 (a bare `nice` would be looked up on the child's PATH; a 0 is no priority). */
function priorityArgv(priority) {
  if (priority == null) return [];
  const { nice, by } = priority;
  if (typeof nice !== 'string' || !nice.startsWith('/') || /\s/.test(nice)) throw new Error('spawn priority: the nice program must be an absolute path');
  if (!Number.isInteger(by) || by < 1 || by > 19) throw new Error(`spawn priority: a step of 1–19, not ${by}`);
  return [nice, '-n', String(by)];
}

/** PURE (B-460d's remainder): a PAIRED machine's spawn spec {cmd, args} with the start's priority in front — `<nice> -n <by>
 *  cmd …args` (priorityArgv's words) — or the spec as it is (none: the release's, byte for byte). Both dial branches
 *  (src/spawn/dial.js: the chat's pipe session, the terminal's pty) build their spec with it. */
function withPriority({ cmd, args = [] }, priority) {
  const pre = priorityArgv(priority);
  return pre.length ? { cmd: pre[0], args: [...pre.slice(1), cmd, ...args] } : { cmd, args };
}

/** THE LINE: { argv, env } — argv for dtach's tail / the daemon pipe, env for that spawn's `env` option.
 *  `env` = the base the create built (agentEnv + the session's names); `pairs` join it (a later pair wins).
 *  `priority` (B-460d) = { nice, by } — the line starts with `<nice> -n <by>` — or null (none).
 *  `handedFrom` (B-ba47's follow-up, 主开发 r979) = the SANITIZED base the create started from (agentEnv()): the finished env
 *  then carries VIBESPACE_HANDED, the names this line added or changed against it and every VIBESPACE_* name — names only, never
 *  a value (src/conversation-env.js) — so a suite run inside the conversation drops exactly what the hub handed it. */
function sessionSpawnLine({ node, wrapper, bufFile, metaFile, exe, args = [], env = {}, pairs = [], priority = null, handedFrom = null }) {
  const why = exeRefusal(exe);
  if (why) throw new Error(why);
  const finished = { ...env, ...pairsEnv(pairs) };
  return {
    argv: [...priorityArgv(priority), node, wrapper, bufFile, metaFile, String(exe), ...(args || []).map(String)],
    env: handedFrom ? withHandedMark(finished, handedFrom) : finished,
  };
}

/** THE ssh CHAT's ROAD (B-3972, 主开发 r12036 (S1)) — ONE verdict for the start (src/spawn/ssh.js) and the CLI ask that comes before it
 *  (src/ws-create.js → src/server/remote-cli.js, so the ask asks with the prelude of the spawn that will run): 'keeper' where no device
 *  agent carries the start (the hub runs none) or a surviving KEEPER session is adopted; else 'device', the device agent's pipe session,
 *  whose line carries the base prelude with integration off (no node finder — and the child's PATH is the agent's, its own node's folder
 *  ahead only where its login sh keeps it). A device road whose provisioning fails falls back to the keeper LATE, after the ask: that
 *  ask was asked without the finder, which only prepends — a CLI it found the keeper's line finds too. */
const sshChatRoad = (agentdRemote, data) => {
  const ks = data && data.keeperSid && /^[\w-]+$/.test(data.keeperSid) ? data.keeperSid : null;   // r11890 S2: the real road's own shape test
  return !agentdRemote || (ks && data.keeperKind !== 'agentd') ? 'keeper' : 'device';
};

const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
/** THE REFUSAL OF A START WHOSE ACCOUNT'S FOLDER ON THAT MACHINE HOLDS ANOTHER ACCOUNT's SIGN-IN (row B-9f45, 主开发 r16537): one set of
 *  words for the ship's own look (src/spawn/ssh.js) and for the create's look with shipping off (src/ws-create.js). It names whose sign-in is there
 *  and the ONE act that ends it, by its name on the page; `heldLogin` carries that act's facts, so the page draws it as a button. Its
 *  message keeps the «Account error: » head the page's resume reads. `other` = { email, sameAddress, otherOrg }: the organization is said only
 *  where both sides name one and they differ (`otherOrg`), never for one address alone. THE OTHER SIGN-IN's ADDRESS IS FOR THE OWNER's PAGE
 *  (主开发 r16642 (C2)): a create with no page behind its socket (`_headless` — an automation's open, a For-you reply, a pool's restart)
 *  hands its answer to a caller or a journal line, so it is told the code and this account's name alone. */
const HELD_OTHER = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” belongs to {other}. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
const HELD_OTHER_ORG = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” is {other} in another organization. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
const HELD_OTHER_UNNAMED = i18nKey('Nothing was started: the sign-in kept on {machine} for “{name}” belongs to another account. In Manage agents, use “Log in on {machine} as “{name}”…” and sign in with “{name}”, then start again.');
function heldLoginCard({ ws, reqId, h, account, backend, other }) {
  const said = !(ws && ws._headless === true) && other.email && (other.otherOrg || !other.sameAddress) ? String(other.email) : null;
  const key = !said ? HELD_OTHER_UNNAMED : other.otherOrg ? HELD_OTHER_ORG : HELD_OTHER, params = { machine: String((h && h.name) || ''), name: String((account && account.name) || ''), ...(said ? { other: said } : {}) };
  return { type: 'error', reqId, code: 'held_login_other', message: 'Account error: ' + key.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m)), i18n: { key, params },
    heldLogin: { hostId: (h && h.id) || null, hostName: params.machine, accountId: (account && account.id) || null, name: params.name, backend } };
}

/** THE REFUSAL OF A SIGN-IN ON A PAIRED MACHINE (row B-a69b, 主开发 r16701 (B)): its road carries none, whatever «Ship subscription logins to remote
 *  hosts» says. The DEFAULT is refused by its name and never moved to that machine's own login (whose bill nobody chose); a PICKED account that is not
 *  signed in there, by its own. Both name the ways on, and keep the «Account error: » head: the page's resume bar offers them as buttons. */
const PAIRED_DEFAULT = i18nKey('Your default, “{name}”, is not used on {machine}: a sign-in is never sent to a paired machine. Pick what runs there: {machine}’s own login, an account signed in there, or an API key.');
const PAIRED_PICKED = i18nKey('“{name}” can’t run on {machine}: it is not signed in there, and a sign-in is never sent to a paired machine. Sign in with it there in Manage agents, or pick {machine}’s own login or an API key.');
const PAIRED_DEFAULT_ONE = i18nKey('Your default, “{name}”, is not used on {machine}: a sign-in is never sent to a paired machine. Pick {machine}’s own login.');   // a harness without API keys, whose accounts keep no folder of their own there (ChatGPT)
const PAIRED_PICKED_ONE = i18nKey('“{name}” can’t run on {machine}: a sign-in is never sent to a paired machine, and {machine}’s own login is not known to be this account. Pick {machine}’s own login.');
const PAIRED_UNREAD = i18nKey('{machine} did not say whether “{name}” is signed in there, so nothing was started. Try again in a moment, or pick {machine}’s own login.');   // the look failed: nobody read that it is not
const DEFAULT_THERE = i18nKey('Nothing was started: your default, “{name}”, is not used on {host}. Pick an account for this conversation, or {host}’s own login, then start it again.');
const refusal = (key, params, more) => ({ type: 'error', ...more, message: 'Account error: ' + key.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m)), i18n: { key, params } });
function pairedLoginCard({ reqId, sessionId, h, account, backend = 'claude', byDefault = false }) {
  let keys = true; try { keys = !!require('../harnesses').get(backend).ui.billing.apiKeys; } catch { }
  const key = byDefault ? (keys ? PAIRED_DEFAULT : PAIRED_DEFAULT_ONE) : account && account._lookFailed ? PAIRED_UNREAD : keys ? PAIRED_PICKED : PAIRED_PICKED_ONE;
  return refusal(key, { machine: String((h && h.name) || ''), name: String((account && account.name) || '') }, { reqId, ...(sessionId ? { sessionId } : {}), code: 'paired_login' });
}
/** A START NOBODY WAS TOLD OF BEFORE (row B-a69b): the default is not used on that machine, and no page said so before the press — said by name; a chat's window then asks in its resume bar */
const defaultThereCard = ({ reqId, h, account, resumeId }) => refusal(DEFAULT_THERE, { host: String((h && h.name) || ''), name: String((account && account.name) || '') }, { reqId, code: 'default_not_there', ...(resumeId ? { resumeId } : {}) });
/** THE LOGIN NEW SESSION NAMED IS THE ONE THE START RUNS ON (row B-a69b, 主开发 r16770): the create carries which one its line named (`defaultTold`), and the start
 *  asks that machine at that moment (src/ws-create.js). Another one there, or no answer ⇒ nothing starts. No address in the words: they name the machine alone */
const OTHER_THERE = i18nKey('Nothing was started: who is signed in on {host} is not who New Session named. Open New Session again: it names the login that is there now.');
const MUTE_THERE = i18nKey('Nothing was started: {host} did not say whose login is there now, so this conversation could have run on another one than New Session named. Try again in a moment.');
/** …and the one the Fork dialog named (row B-22bb) */
const OTHER_THERE_FORK = i18nKey('Nothing was started: who is signed in on {host} is not who the Fork dialog named. Open the fork again: it names the login that is there now.');
const MUTE_THERE_FORK = i18nKey('Nothing was started: {host} did not say whose login is there now, so this fork could have run on another one than its dialog named. Try again in a moment.');
const loginThereCard = ({ reqId, h, unheard = false, fork = false }) => refusal(fork ? (unheard ? MUTE_THERE_FORK : OTHER_THERE_FORK) : unheard ? MUTE_THERE : OTHER_THERE, { host: String((h && h.name) || '') }, { reqId, code: unheard ? 'machine_login_unheard' : 'machine_login_changed' });

/** NO START ENDS A RUN THAT STILL STANDS UNLESS A PERSON ASKED FOR THAT END (主开发 r16767, r16770; row B-a69b): a chat resumed on another machine WITH an account
 *  meets its conversation's own run there. An attach would keep that run's payer under the new account's name, and the writer sweep would end it, a turn in
 *  flight with it: refused by name (`heldSid`: which run), nothing swept, nothing started. The page offers the two ways where it was pressed: back into it as it
 *  runs (the create names it as `heldSid`: no account, it only attaches), or its end asked for (`endHeld`) */
const RUNS_THERE = i18nKey('This conversation still runs on {machine}, on an account VibeSpace does not know, so nothing was started. Go back into it as it runs, or end it first.');
const RUNS_OTHER = i18nKey('This conversation still runs on {machine}, on another account than the one chosen for it, so nothing was started. Go back into it as it runs, or end it first.');
const RUNS_OWN = i18nKey('This conversation still runs on {machine}, on {machine}’s own login and not on the account chosen for it, so nothing was started. Go back into it as it runs, or end it first.');
const RUNS_CHAT = i18nKey('This conversation still runs in a chat on {machine}, so nothing was started. Go back into it, or end it first.');
const SHUT_THERE = i18nKey('This conversation still runs in a chat on {machine}, and that chat cannot be opened from here, so nothing was started. If this machine has another row under Remote, it may open there. To start it again from here, end it first.');   // a harness whose chats the paired road does not carry, or a run another agent of that machine keeps: the machine's other row may have the way in
const SHUT_WAY = i18nKey('This conversation still runs in a chat on {machine}, and that chat cannot be opened from here, so nothing was started. If this machine has another row under Remote, it may open there. To end it, resume this conversation from {machine} under Remote: the window that opens has the button for it.');   // …the same behind a yes to «Open it there?» (row B-7c5e): that window stays the history of the machine it was pressed on, and offers no end; the machine's own row does
const KEEP_THERE = i18nKey('This conversation still runs in a chat on {machine}, and VibeSpace cannot end a run of this program from here, so nothing was started. Go back into it as it runs, then end it in its own window.');   // a harness that declares no sweep (`store.writerSweep`)
const PART_THERE = i18nKey('This is a sub-agent’s conversation, and the one that started it still runs on {machine}, so nothing was started. Go on in that one, or end it first.');
const STUCK_THERE = i18nKey('This conversation still runs in a chat on {machine}, and VibeSpace can neither open that chat nor end a run of this program from here, so nothing was started. If this machine has another row under Remote, it may open there. Otherwise end it on that machine, then start it again.');   // both at once
const runStandsCard = ({ reqId, h, sid, noBack = false, noEnd = false, wayIn = false, why = 'unknown' }) => ({ type: 'error', reqId, ...refusalAt(h, HELD_RUNS, noEnd ? KEEP_THERE : noBack ? (wayIn ? SHUT_WAY : SHUT_THERE) : why === 'other' ? RUNS_OTHER : why === 'own' ? RUNS_OWN : why ? RUNS_THERE : RUNS_CHAT), heldSid: String(sid), hostId: h && h.id, heldIn: 'chat', ...(noBack ? { noBack: true } : {}), ...(noEnd ? { noEnd: true } : {}) });   // `hostId`: on which machine, for a page that named none (the create inferred it) · `noBack`: this road opens no chat of that harness, so the page offers its end alone · `noEnd`: nothing here can end one, so the way back alone
/** the way back a create names (`heldSid`), judged once, by its mode → null: no such create · { sid } · { sid: null }: it names none, or is no resume of that kind there. A
 *  chat's: on any other machine; a terminal's: on a paired one, whose terminals dtach holds (src/spawn/dial-hold.js) */
const wayBackOf = (data, { dial = false } = {}) => (!data || data.heldSid == null ? null : data.mode !== 'chat' ? terminalBackOf(data, { dial })
  : { sid: data.hostId && data.resume && data.resumeId && !data.fork && typeof data.heldSid === 'string' && sidOk(data.heldSid) ? data.heldSid : null });
/** THE LOOK FOR A RUN THAT STILL STANDS THERE, one rule for both roads (src/spawn/ssh.js, src/spawn/dial.js: each asks its machine, before anything is laid
 *  there). Is it asked? Not for a fork (it reads its parent's conversation and starts another: a run of the parent is no reason to attach), nor where a card named the
 *  run it attaches to (a chat's start alone: a terminal's attaches to none, whatever its card named), nor where a person's press asked for the end of whatever stands */
const asksRun = (data, { press = true, terminal = false } = {}) => !!(data && data.resume && data.resumeId && !data.fork && /^[\w-]+$/.test(data.resumeId)
  && (data.heldSid || (!(!terminal && data.keeperSid && /^[\w-]+$/.test(data.keeperSid)) && endAskedOf(data, { press }) !== true)));
/** does a chat's start go INTO a run it meets: back into it by a press, or with no login that anybody chose (with the very one that run is on: `onThatLogin`, below) */
const goesInto = (data) => !!(data.heldSid || !data.accountId || data._loginSaid === true);
/** the run a start goes into, of those that stand there: the one a way back names, else the first */
const runFor = (k, data) => (k.all || []).find((x) => x.sid === data.heldSid) || k;
/** does its machine's own record say whose login a run is on */
const saidThere = (x) => !!(x.account || x.own);
/** WHO PAYS FOR THE RUN THAT STANDS THERE (row B-8604, 主开发 r16968): a start that names an account goes into a run that is on that very account as with none, for the payer does not
 *  move and there is nothing to ask. THAT MACHINE'S OWN RECORD of the run says it first (`account` · `own`; r16850); only where it does not, this hub's record of the run is asked, here. ASKED OF EVERY START, the way back too (主开发 r17050): the window it opens says who pays, for with a blank there its next Restart goes where a start with no
 *  account goes (this hub's default one, or that machine's own login), and who pays moves with nobody told. `runPays(sid)` = this hub's word for that one run, by its id (src/server/conversation-ops.js), never what is saved with the conversation: that is the
 *  pick itself. → an account's id, 'subscription' = that machine's own login, '' = not known, or not asked: no run, one whose machine said it, or another conversation's (`part`). Asked of that ONE run: beside it, another whose machine does not say it stays not known, so a start on its account is refused by name, and nothing ends */
const paysThere = async (k, data, runPays) => (k && k.sid && !saidThere(runFor(k, data)) && !k.part && typeof runPays === 'function' ? (await runPays(runFor(k, data).sid)) || '' : '');
/** an ask that was not answered (`k` = the fault): refused by its own name where it has one, else not answered just now */
const refusedThere = (h, k) => require('../server/dial-holds.js').lookRefused(h, k), unheard = (h, k) => refusedThere(h, k) || heldMute(h);
/** …and where a login WAS chosen: is that run on the very one (`x` = one run of hosts.findKeeperFor's, 主开发 r16850)? Its own record names that account, or names none, that machine's own
 *  login, and that is what was asked for by its own word ('subscription'). An account that is just that login there is never taken for it: whoever signs in there since pays (主开发 r17014) */
const onThatLogin = (data, x) => !!data.accountId && (x.account ? x.account === String(data.accountId) : x.own === true && data.accountId === 'subscription');
/** …and why it is not gone into, for the sentence: 'other' = it is on another account than the one chosen · 'own' = on that machine's own login, whoever is signed in there by now · 'unknown' = nobody knows whose login pays there · null: no account stands between them, only the kind of window */
const whyNot = (data, x) => (!data.accountId || data._loginSaid === true || onThatLogin(data, x) ? null : x.account ? 'other' : x.own ? 'own' : 'unknown');
/** …and its answer (`k` = hosts.findKeeperFor's) → { sid, kind }: attach to it · { card }: refused, nothing starts · null: the start goes on (its sweep ends what a person
 *  asked to end: every run of that conversation). A look that was not answered is never «nothing runs there»; a helper's thread inside a living run is neither gone
 *  into nor started: its run is another conversation's; an automation's own resume goes on with no program that runs already (`creator`, src/resume-line.js). An account the
 *  hub's own rule laid (`_loginSaid`, r16410) was stated by nobody: it is gone into as with none. One that was stated is gone into where a run is on that very one
 *  (`onThatLogin`), and the answer says whose login it is on (`pays`). THE END A PERSON NAMED IS JUDGED FIRST: that yes is never answered by going
 *  into the run it was to end, account or none (a way back carries no such end: the create takes it off). A program whose runs nothing here can end (it declares no sweep) is refused that
 *  yes by name, a chat's start and a terminal's, on both roads: it was started beside the run, or told that the machine is silent. `terminal`: a terminal's start, which attaches to no chat's run. `pays` = this
 *  hub's own word for the run it goes into where that machine's says nothing (`paysThere`): laid on the run, so one rule reads both. Told on with it: the window says who pays, and nothing else of that run */
function runVerdict(k, { data, h, press = true, creator = null, terminal = false, noBack = false, pays = '' }) {
  const card = (m) => ({ card: { type: 'error', reqId: data.reqId, hostId: h && h.id, ...m } });   // on which machine, in every one: a page that named none keeps its window by it
  if (k && k.error) return card(unheard(h, k));   // refused by name for good, or not answered just now
  if (!(k && k.sid)) return data.heldSid ? card(heldGone(h)) : null;
  const no = attachRefusal(creator, h && h.name); if (no) return card(no);
  if (k.part) return card(refusalAt(h, HELD_RUNS, PART_THERE));   // no `heldSid`: there is no way back into it, nor an end of its own
  const all = (k.all || [k]).map((x) => (pays && x.sid === runFor(k, data).sid ? { ...x, ...(pays === 'subscription' ? { own: true } : { account: pays }) } : x)), named = (sid) => all.find((x) => x.sid === sid);
  const here = all.filter((x) => !x.apart), way = data.heldSid ? named(data.heldSid) : null, asked = named(endAskedOf(data, { press }));   // `apart`: it runs, and this road has no way into it (src/hosts.js findKeeperFor)
  const noEnd = !require('../resume-store.js').hasWriterSweep(data.backend || 'claude');
  const stands = (x, why) => card(noEnd && (noBack || x.apart) ? refusalAt(h, HELD_RUNS, STUCK_THERE) : runStandsCard({ reqId: data.reqId, h, sid: x.sid, noBack: noBack || !!x.apart, noEnd, wayIn: !!data.heldSid, why }));   // neither way is open from here ⇒ no `heldSid`, as above
  if (noEnd && asked) return stands(asked);
  if (asked) { data._endsRun = true; return null; }   // (a yes that named the held terminal beside it is none of these) · seen alive: `endUnheard`
  const to = terminal ? null : goesInto(data) ? (way ? (way.apart ? null : way) : here[0]) : here.find((x) => onThatLogin(data, x)), that = way || all[0];
  if (to) return { sid: to.sid, kind: to.kind, pays: to.account || (to.own ? 'subscription' : '') };
  return stands(that, whyNot(data, that));
}
/** THE SAME QUESTION OF A TERMINAL ITS MACHINE HOLDS, over ssh (`t` = findKeeperFor's `terminals`; `rowOf(sid)` → the row it is listed under), for a start that goes into no run → its
 *  refusal, or null. A person's yes to the end of whatever runs there never comes here (`asksRun`); one whose conversation nobody can tell is not asked about (the sweep's, as before) */
async function terminalStands(t, { data, h, rowOf, creator = null }) {
  if (!t) return null;
  const sid = t.live[0] || t.lost[0]; if (sid) return { type: 'error', reqId: data.reqId, hostId: h && h.id, ...heldElsewhere(h, rowOf ? await rowOf(sid) : undefined) };   // no records to read here: nothing is said of a row, never that there is none
  const dim = t.unread[0]; if (!dim) return null;
  const at = placeOf(h), m = t.pids[dim] ? strangerRefusal(creator, sweepBlock({ unproven: [t.pids[dim]], look: data._typedHere }, at.machine)) : null;   // it may write this conversation, and could not be judged (row B-de11: said to an automation in its own words)
  return { type: 'error', reqId: data.reqId, hostId: h && h.id, ...(!m ? heldMute(h) : at.words && m.i18n ? { ...m, i18n: { ...m.i18n, words: at.words } } : m) };
}
/** THE SWEEP BEFORE A START BROKE, so nobody knows whether it ended anything. Where the look just saw alive the run whose end was asked for (`_endsRun`), nothing is started beside it → the
 *  refusal, by its cause where that is one with a name of its own; else null: the start goes on and says so, as ever */
const endUnheard = (data, h, e) => (data && data._endsRun === true ? { ...unheard(h, lookBroke(e)), hostId: h && h.id } : null);
/** …and AN AUTOMATION'S OWN START goes on beside no such silence (row B-de11): its sweep only looks (src/resume-line.js endsNone), and that look was not answered → the refusal: by its cause where that is one for
 *  good, as the look before it (`h`: that machine; none: this one); else ask again. A program that declares no sweep has nothing to look with, and is started as ever: null */
const lookUnheard = (creator, data, h, e) => (endsNone(creator) && require('../resume-store.js').hasWriterSweep(data.backend || 'claude')
  ? { ...((h && refusedThere(h, lookBroke(e))) || lookUnread(h ? h.name : 'this machine')), ...(h ? { hostId: h.id } : {}) } : null);
/** …and whom a sweep had ended before it was cut is told as ever (src/writer-sweep.js wholeOf) */
const sweptByThen = (session, machine, e) => { if (e && e.swept && e.swept.length) session._resumeSwept = { host: machine, pids: e.swept }; };
/** …AND WHAT THE WINDOW SAYS of a sweep that did not run, where the start goes on. One that the machine's Hub automation list did not let through (row B-0577) is no slow link: the reason is
 *  said, and where a person changes it */
const SWEEP_UNREAD = i18nKey('Couldn’t verify no other process is writing this conversation on {machine} — if it was still running there, the transcript may double-write. Watch for duplicated messages.');
const SWEEP_NOT_LET = i18nKey('Couldn’t verify no other process is writing this conversation on {machine} (its Hub automation did not let VibeSpace look: “Who can use it” on the machine’s row changes that) — if it was still running there, the transcript may double-write. Watch for duplicated messages.');
const sweepUnrun = (h, e) => { const key = refusedByName(e) ? SWEEP_NOT_LET : SWEEP_UNREAD, machine = String(h.name || ''); return { text: key.replace('{machine}', () => machine), i18n: { key, params: { machine } } }; };
/** …and of the TOOLS and the sign-in card a start nobody pressed could not lay there (row B-0577): the conversation runs, and a person who looks for them is told why they are not there */
const TOOLS_NOT_THERE = 'the Hub automation of that machine did not let VibeSpace put its tools there';   // …and in «What it may use» (src/server/may-use.js signInNoticeWhy)
const TOOLS_NOT_LET = i18nKey('This conversation has no VibeSpace tools on {machine}: its Hub automation did not let VibeSpace put them there (“Who can use it” on the machine’s row changes that).');
/** both may be so of one start: the second is said behind the first (src/lib/notice-words.js `then`) */
const warnStart = (session, w) => { const was = session._resumeWarning; session._resumeWarning = was ? { text: `${was.text} ${w.text}`, i18n: { ...was.i18n, then: [...(was.i18n.then || []), w.i18n] } } : w; };
const toolsNotLet = (machine) => TOOLS_NOT_LET.replace('{machine}', () => machine);
const toolsUnlaid = (session, h) => { const machine = String(h.name || ''); session._noticeThere = { on: false, why: TOOLS_NOT_THERE }; warnStart(session, { text: toolsNotLet(machine), i18n: { key: TOOLS_NOT_LET, params: { machine } } }); };
/** …told ONCE, to the first page that is there: the one that pressed, else the first window opened on a start nobody pressed (a restore, an automation's). A page whose
 *  socket has closed meanwhile is not there: the next one is told. → that frame's fields */
const startWarning = (session, ws) => { const w = session && session._resumeWarning; if (!w || (ws && ws.readyState > 1)) return {}; session._resumeWarning = null; return { warning: w.text, warningI18n: w.i18n }; };
/** WHOSE PRESS A PAGE'S FRAME IS on another machine (rows B-0577, B-1bcc), one rule for a start, an attach and a history asked for: its person's (`human:…`), or undefined, the hub's own
 *  name, where no person is behind the socket or the page says that it asks by itself (`byItself`: its attach after a break, a window its layout opened again, its clock). `pressed` = …and may
 *  the sweep before a start say that somebody pressed it */
const pressedBy = (ws, data) => (!(data && data.byItself === true) && /^human:/.test(String((ws && ws._actBy) || '')) ? ws._actBy : undefined);
const pressed = (ws, data) => (data && data.byItself === true ? false : !(ws && ws._headless === true));
/** …and WHO a start's own acts on that machine are named by (the tools, the token, the settings it lays): whoever is behind the socket, an agent or a key too; the start the page made by itself
 *  is the hub's */
const startedBy = (ws, data) => (!(data && data.byItself === true) && ws && ws._actBy) || 'system:spawn';
/** a look that broke, as `k` above: its fault's code, else its kind, never its text (an ssh's text names the machine's address) */
const lookBroke = (e) => ({ error: true, reason: String((e && (e.code || e.name)) || 'error'), ...faultOf(e) });
/** ONE WAIT FOR THE ENDS STILL OUT, HOWEVER MANY A CREATE MEETS (rows B-ce17 and B-a621, 主开发 r16915): a held terminal's, known by its holder (src/server/dial-holds.js `ending`), and a
 *  chat's, known by its run (src/hosts.js `endOut`). Each look waits for the end of what IT found, neither knows the other's; the create's first wait sets the bound for both, and
 *  the next one has what is left of it (`bound(ms)` → ms, 0: none, nothing is started). The window that waits says so (`onWait`: the length as a wait begins, 0 as it is over) */
const endsBy = new WeakMap();   // a create's own frame → when its wait for ends is over
const endWaitOf = (data, ws, machine) => ({
  bound: (ms) => { const now = Date.now(); if (!endsBy.has(data)) { endsBy.set(data, now + ms); return ms; } return Math.max(0, endsBy.get(data) - now); },
  onWait: (ms) => { try { ws.send(JSON.stringify({ type: 'create-waiting', reqId: data.reqId, what: 'end', waitsFor: machine, ...(ms ? { ms } : { done: true }) })); } catch { } },
});
/** …did this create wait for one? What it had asked its machine before is then as old as that wait (src/spawn/dial.js chat()) */
const endWaited = (data) => endsBy.has(data);

/** row B-853f, one for every road: `line` is the resume of a conversation in which nobody ever said a word, as far as this hub knows, and `r` what the look before it answered (`empty`: nobody runs it on that machine any more, and `file`: has it one there). None: it becomes its start
 *  under the same id, in that very list, for every road of a ladder reads that one. There is one: somebody spoke whom this hub did not hear. Not known: the resume as ever → was it turned.
 *  AND A START NAMES ITS MODEL AND ITS EFFORT, which a resume leaves to the program's own record (`data._anew`, src/ws-create.js): from here on the frame, the window and its record have them, as behind any other start */
function startsAnew({ id, data, SP, session }, line, r) {
  if (!session || !r || !r.file) return false;
  if (r.file === 'there') { session._unsaid = false; return false; }
  const cid = String(data.resumeId), as = data._anew || {}, words = r.file === 'none' && typeof SP.sameIdArgs === 'function' ? SP.sameIdArgs(line, cid, { ...as, over: !!data.model }) : null; if (!words) return false;
  line.splice(0, line.length, ...words); require('../server/conversation-ops.js').beginsAgain(session, cid);
  if (as.model) { data.model = as.model; data._modelOrigin = as.modelOrigin; Object.assign(session, { _modelOrigin: as.modelOrigin, _spawnContext: require('../lock-context.js').contextOf(as.model) }); }
  if (as.effort) { data.effort = as.effort; data._effortOrigin = as.effortOrigin; Object.assign(session, { _effort: as.effort, _effortOrigin: as.effortOrigin }); }
  console.log(`[session] ${id}: nothing was said yet in ${cid.slice(0, 8)}, so it is started under the same id${as.model ? `, on ${as.model}` : ''}${as.effort ? `, effort ${as.effort}` : ''}`); return true;
}

module.exports = { startsAnew, sessionSpawnLine, pairsEnv, exeRefusal, priorityArgv, withPriority, PRIORITY_BY, splitExtraArgs, sshChatRoad, heldLoginCard, pairedLoginCard, defaultThereCard, loginThereCard, HELD_RUNS, runStandsCard, endAskedOf, wayBackOf, asksRun, goesInto, onThatLogin, paysThere, runVerdict, endUnheard, lookUnheard, sweptByThen, sweepUnrun, TOOLS_NOT_THERE, toolsNotLet, toolsUnlaid, warnStart, startWarning, pressedBy, startedBy, pressed, terminalStands, lookBroke, endWaitOf, endWaited };
