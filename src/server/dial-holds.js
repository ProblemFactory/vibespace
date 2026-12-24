'use strict';
/**
 * THE HUB'S HALF OF A HELD TERMINAL (row B-fb3d, 主开发 r15048 (b)): asking a paired machine to end a held program, OWING it that ask while
 * the machine cannot be reached, and finding the living holder a Resume attaches to. The machine's half — the holder, the mark, the texts
 * — is src/spawn/dial-hold.js (PURE).
 *
 * A HELD PROGRAM NOBODY CAN REACH IS OURS TO END, never forgotten in silence. Three ways a window is gone for good while its program may
 * live there:
 *   · a Terminate the machine did not confirm (away, no answer, still running after the last signal): owed (ws-handler endSessionBody);
 *   · the window's local half ended by itself — a refusal said once, the wrapper killed (dial-session-bridge.js `_look`);
 *   · this hub's own box died: the conversation's record is kept as an orphan at the next start (boot-restore retireDeadSocket).
 * For the last two WHO CAN FIND IT AGAIN decides (`resumableOf`): a CLI whose own lock file names its conversation is left alone — its card
 * stays in the sidebar as running on that machine, with its Terminate, and a Resume of the conversation finds the program and attaches
 * (src/spawn/dial.js); a plain shell is ended, no Resume reaches it; any other CLI is ended unless its conversation's id is on the machine's
 * record and its holder can be reached (STOP «unfound» answers KEPT) — left running it would meet a second program of the same conversation.
 *
 * WHAT IS OWED is one file, data/agentd/hold-owed/<sid>@<device>[+unfound]: its name is the record, its text who asked (a person's
 * Terminate is paid as that person's act; without it, or torn, the hub's own upkeep, which a machine's Hub automation list may refuse:
 * src/hub-act-policy.js). It is paid at the machine's next dial-in, RETRY_MS after it was owed, and again RETRY_MS after a try that did not end
 * it while the machine was dialled in; one that met a locked vault, at the unlock; one refused by name, at the next dial-in, or as soon as the
 * machine's Hub automation list changes (`payOwed`: src/exit-proxy.js setAccess) or the instance-wide setting lets it be asked (`payRefused`: hub-act-ask.js, within ten
 * minutes); no look that another end armed asks for what that automation refused. By the recorded
 * pid and birth. THE PACE: after QUICK_TRIES asks by the clock that did not end it (a program that no signal ends, a number no birth proves)
 * every SLOW_RETRY_MS, said once; a dial-in, an unlock or a new end owed there begins it again. A look that waits for something HERE (a window on
 * its way, a record or a folder that cannot be read) is no such ask: it keeps the quick pace for as long as it lasts, for the other ends owed
 * there too. A PROGRAM NOBODY CAN JUDGE (it answers UNREAD or NOBIRTH: which process it is cannot be made sure, so no signal is ever sent;
 * 主开发 r16712 / r16717): after QUICK_TRIES such answers in a row, over the time the clock takes for them, the person is told ONCE a program, by a
 * notice in For you, that only a person can end it there; the clock stops asking after SLOW_TRIES asks more at the slow pace (never before that
 * program's own QUICK_TRIES: the machine's asks may have been another answer's), and a dial-in, an unlock or a
 * new end owed there asks again; what is owed for longer than KEEP_GONE_MS goes, said to the person if it was not yet, and in the journal (a Resume beside it stays refused by
 * the look itself). IT GOES on the machine's own answer, and when a window holds that program again (`take`: owed again where that window did not open).
 * A MACHINE REMOVED from this hub is not asked and has no clock; what it is owed stays, and what a window leaves there is owed as anywhere: its
 * device id is the name a person typed, so paired again under that name it is the same machine, with the same program on it (another machine given
 * that name has no such holder on its own record: it answers NONE and the file goes); only a removal's own order dies there for a program a
 * window here holds on the new pairing (`spare`). One older than KEEP_GONE_MS whose machine is still not in the
 * list goes at a start (`dropOld`). THE REMOVAL ITSELF (r15172 (7)) asks while the link is still there: each program this hub knows on that machine is
 * asked to end, as the act of who removes it, and one not confirmed in time is owed as the link is cut (`leave`, through hosts.endHeld:
 * unpairDialDevice in src/server/dial-pairing.js). What could not be read is not «nothing owed»: no Resume starts beside a program that may be owed. A program a live
 * window holds, or one whose window this start may still bring back (the roads, 主开发 r10918), is ended here by its machine's removal alone. An
 * error reaches the journal by its code, else its name (r13006).
 *
 * Gate: scripts/test-dial-terminal-owed.mjs.
 */
const fs = require('fs');
const path = require('path');
const HOLD = require('../spawn/dial-hold.js');
const { REFUSALS: POLICY_REFUSALS, BY_LEFT } = require('../hub-act-policy.js');
const { REFUSALS: ROAD_REFUSALS } = require('../dial-session-bridge.js');
const { label: PLAIN_NAME } = require('../harnesses/shell.js');   // what a plain shell is called as long as nobody names it (src/lib/session-lifecycle.js openShellTerminal)

const RETRY_MS = 10 * 60 * 1000;
const QUICK_TRIES = 6;   // asks by the clock at that pace, one after the other: an hour
const SLOW_RETRY_MS = 6 * 60 * 60 * 1000;
const SLOW_TRIES = 4;   // …and so many at the slow pace for a program that nobody can judge: a day; then the clock asks no more
const UNJUDGED = Object.freeze(['UNREAD', 'NOBIRTH']);
const KEEP_GONE_MS = 30 * 24 * 60 * 60 * 1000;   // how long, from the day it was owed, an end is kept whose machine this hub no longer has (主开发 r15188)
const LEAVE_MS = 15000, LEAVE_AT_ONCE = 6;   // a machine's removal waits this long in all for the ends it asks for, so many at a time (one stop takes up to 7 s there, and what a gone agent left beside it 3 to 5 s more)
const ROADS_MS = 45000;   // how long a Resume waits for this start to say which windows it brings back: past the roads' own bound (boot-restore.js, 30 s)
const END_MS = 30000;   // how long a Resume waits for an end that is out for the program it found (`ending`): past that ask's own bound (8 s to connect, 20 s to answer) and the write of what it owes. (An end by an automation key on a machine whose Hub automation asks the person first may be out for longer: that Resume starts nothing, and is pressed again)
const UPKEEP = BY_LEFT;   // no person asked: a machine whose Hub automation asks first shows the person this very end (src/hub-act-policy.js), and it waits
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const NO_SHELL_KEY = i18nKey('this needs a POSIX shell ({shell}), and this Windows machine has none — not available on Windows machines without one yet');   // src/agentd/client.js noShellError's own sentence
// WHAT A PERSON IS TOLD of a program that VibeSpace never ends (r16717): the number is what it was started as, and may be another program's by now
const UNJUDGED_KEY = i18nKey('“{name}” may still run on {machine}, and VibeSpace cannot end it'), UNJUDGED_PLAIN_KEY = i18nKey('The program of a closed terminal may still run on {machine}, and VibeSpace cannot end it');
const UNJUDGED_WHY_KEY = i18nKey('VibeSpace cannot make sure which process it is, so it does not end it. Only you can end it there.');
const UNJUDGED_PID_KEY = i18nKey('It was started as process {pid}; check that this is still that program before you end it.');
/** A LOOK REFUSED BY NAME FOR GOOD (`e`: its error, or what hosts.findKeeperFor kept of one) → the refusal a person reads, else null: not answered just now. The machine's own allow
 *  list, a link the two do not accept, no shell on that Windows machine (主开发 r16837: «retry in a moment» would be tried for ever). `end-out` is no refusal of that machine's: it
 *  answered, and only an earlier end of that run is not answered yet (src/hosts.js findKeeperFor): said as that */
function lookRefused(h, e) {
  const code = (e && e.code) || '';
  if (code === 'end-out') return HOLD.heldEnding(h);
  if (code === 'windows_no_shell') return { code, message: e.message || e.reason, i18n: { key: NO_SHELL_KEY, params: { shell: (e.params && e.params.shell) || 'sh' } } };
  if (code === 'vault_locked' || (e && e.vault === true)) return HOLD.heldLocked(h);   // this hub's own vault, never that machine's silence
  if (code !== 'act_without_by' && e?.ask !== 'error' && POLICY_REFUSALS.includes(code)) return HOLD.heldUnasked(h, code);   // (an asker spelled wrong, or a gate that threw (`ask`), is this hub's own fault, no list's) a start nobody pressed, on a machine whose Hub automation list lets nobody in, or asks first and nobody answered
  return ROAD_REFUSALS.has(code) ? HOLD.heldBarred(h, code) : null;
}
const absent = (e) => !!e && e.code === 'ENOENT';
const BY = /^(human|agent|job|system):[A-Za-z0-9][A-Za-z0-9._:@/+-]{0,159}$/;   // hub-act-policy's spelling
const UNFOUND = '+unfound';   // encodeURIComponent writes no «+»
const owedName = (sid, deviceId, unfound = false) => `${sid}@${encodeURIComponent(String(deviceId))}${unfound ? UNFOUND : ''}`;
const rowFrom = (n) => {
  const i = n.indexOf('@'); if (i < 1) return null;
  const sid = n.slice(0, i), unfound = n.endsWith(UNFOUND); if (!HOLD.sidOk(sid)) return null;
  try { return { sid, unfound, deviceId: decodeURIComponent(n.slice(i + 1, unfound ? -UNFOUND.length : undefined)) }; } catch { return null; }
};

/** @param o { rootDir, hosts, activeSessions, bridge, terminalOnly:(backend)=>boolean, locksOf:(backend)=>string, openRoads, whenRoadsKnown,
 *    onVaultUnlock:(fn)=>void, userTodos: the For-you list, log } */
function create({ rootDir, hosts, activeSessions, bridge = null, terminalOnly = (b) => require('../backend-caps.js').capsOf(b).terminalOnly === true, locksOf = (b) => require('../resume-store.js').locksOf(b),
  openRoads = null, whenRoadsKnown = null, onVaultUnlock = null, userTodos = null, retryMs = RETRY_MS, slowMs = SLOW_RETRY_MS, roadsMs = ROADS_MS, leaveMs = LEAVE_MS, endMs = END_MS, log = (m) => console.log(`[dial-hold] ${m}`) }) {
  const dir = path.join(rootDir, 'data', 'agentd', 'hold-owed'), metaDir = path.join(rootDir, 'data', 'session-meta');
  const roads = () => { try { return typeof openRoads === 'function' ? openRoads() : { done: true, ids: new Set() }; } catch { return { done: false, ids: new Set() }; } };
  /** the window of this hub that holds it now → [its id, its session] or null */
  const windowOf = (sid) => { for (const e of activeSessions) if (e[1] && e[1].keeperSid === sid) return e; return null; };
  const machineOf = (deviceId) => { try { return hosts.held?.() ? null : hosts.findByDeviceId(deviceId); } catch { return null; } };
  const dialledIn = (hostId) => { try { return !!hosts.dialOnline?.(hosts.get(hostId).deviceId); } catch { return false; } };

  const saidUnread = new Map();   // what could not be read → the code it was said with
  /** could `what` not be read, by this error (none: it was read; no such file: there is nothing to read) → true, said in the journal once, and again when the code changes */
  function notRead(what, e = null) {
    if (!e || absent(e)) { saidUnread.delete(what); return false; }
    if (saidUnread.get(what) !== (e.code || e.name || 'error')) { saidUnread.set(what, e.code || e.name || 'error'); log(`${what} could not be read: ${(e && (e.code || e.name)) || 'error'}`); }
    return true;
  }
  /** this hub's orphan records (its own box left them), read off the loop → { list: [{ f, m }], unread, mayName(sid) }: `unread` = the
   *  folder, or one of them, could not be read just now (gone meanwhile is no such thing); a torn one, an empty one too, owes nothing. `mayName` =
   *  one of all these may be this holder's: by its file's name (a window's first holder has the window's id), a torn one by its bytes too.
   *  `tornOn` = a torn one names that machine */
  async function orphans() {
    const list = [], torn = [], dark = new Set(), KEPT = 'the folder of the kept records'; let all = false, shut = false, names = [];
    try { names = (await fs.promises.readdir(metaDir)).filter((f) => f.endsWith('.json.orphan')); notRead(KEPT); } catch (e) { all = notRead(KEPT, e); }
    for (const f of names) {
      const first = `sess-${f.slice(3, -'.json.orphan'.length)}`; let text = ''; try { text = await fs.promises.readFile(path.join(metaDir, f), 'utf-8'); notRead(f); } catch (e) { if (notRead(f, e)) { shut = true; dark.add(first); } continue; }
      let m = null; try { m = JSON.parse(text); } catch { }
      if (m && typeof m === 'object') list.push({ f, m }); else { dark.add(first); torn.push(text); }
    }
    return { list, unread: all || shut, mayName: (sid) => all || dark.has(sid) || torn.some((t) => t.includes(sid)), tornOn: (deviceId) => torn.some((t) => t.includes(JSON.stringify(String(deviceId)))) };
  }
  /** a paired terminal's orphan, and what it held there */
  const leftOn = (m, deviceId) => m.mode === 'terminal' && !!m.dialDeviceId && m.dialDeviceId === deviceId && HOLD.sidOk(m.keeperSid);
  /** the windows LISTED while their files or their record are still unread (src/server/boot-restore.js `_metaUnread`) → [{ sock, id }]: on their
   *  way back, until they are registered or a person stops them. No other road brings a paired terminal's window back: its orphan is passed */
  const listings = () => { const out = []; for (const e of activeSessions) if (e[1] && e[1]._metaUnread) out.push(e[1]._metaUnread); return out; };
  /** THE HOLDERS OF WINDOWS THAT ARE LISTED AND NOT BACK → null: not known (the roads) · else { coming(sid): its window comes back at this start (its
   *  files are being read) · stays(sid): its window's record was not read at the start, so it comes back at the next one · unsure }. A window
   *  that met a held program again holds it under an earlier window's id, and its own record says which. A torn record holds back what its
   *  bytes name, no more; one that cannot be read at all may name any holder: `unsure` (the law of src/server/session-meta-verdict.js) */
  async function onTheWay() {
    if (!roads().done) return null;
    const soon = new Set(), next = new Set(), torn = []; let unsure = false;
    for (const u of listings()) {
      const to = u.why === 'files' ? soon : next; to.add(String(u.id || `sess-${String(u.sock).slice(3)}`));   // the socket is named by its window's id (ws-create.js)
      let text = ''; try { text = await fs.promises.readFile(path.join(metaDir, `${u.sock}.json`), 'utf-8'); } catch { unsure = true; continue; }
      let m = null; try { m = JSON.parse(text); } catch { }
      if (m && typeof m === 'object') { for (const sid of [m.webuiSessionId, m.keeperSid]) if (sid) to.add(String(sid)); } else torn.push(text);
    }
    return { unsure, coming: (sid) => soon.has(sid), stays: (sid) => next.has(sid) || torn.some((t) => t.includes(sid)) };
  }

  /** can a Resume find this CLI's held program again? true = by its own lock file · false = never (a plain shell) · 'ask' = only by the
   *  conversation's id on the machine's record */
  const resumableOf = (backend) => (terminalOnly(backend || 'claude') ? false : locksOf(backend || 'claude') ? true : 'ask');
  const ranOn = new Map();   // holder → { account: the one its window ran on, how: how that billed, own: that machine's own login, argsLeft: it was started without the instance's arguments that name a mode (row B-4492), deviceId }, as this hub saw it: a window that goes by itself takes its record along. Gone with its program (`isOver`); one that ends with no window here to see it leaves its two names until this hub's next start
  /** how the account that a window or its record names billed; null = not said. A window that had gone back into that program («met») names one only where this hub knew it then (src/spawn/dial.js): it is known still */
  const howOf = (how, notKnown) => how || (notKnown === true ? 'met' : null);
  const called = new Map();  // holder → its terminal's name, for the notice of a machine that asks first: its window's as last seen here, or its kept record's
  const nameOf = (sid) => { const w = windowOf(sid); return (w && w[1].name) || called.get(String(sid)) || null; };
  const owedNow = new Map();   // holder → who owes its end in this hub's life: true (a Terminate, a window that went), or the removal of its machine (`removedBy`'s own record)
  const spared = new Set();    // holders whose removal's order, the plain one, is void (`spare`). Only a newer plain order that reached the disk stands in its place; one owed «unless a Resume finds it» stands beside it, and decides
  /** the order `r` its machine's removal gave is void: a window here holds the program on a newer pairing — it came through to it, a Resume took it up there, or it was listed then and came back. Off the disk whenever that write ends */
  const spare = (sid, deviceId, r) => { spared.add(sid); r.written.then(() => { if (spared.has(sid)) forget(sid, deviceId, [false]); }); };
  /** the order of a removal that is over (its machine dialled in since) → its record, else null */
  const pastOrder = (sid, deviceId) => { const r = owedNow.get(sid); return r && r !== true && removedBy.get(String(deviceId)) !== r ? r : null; };
  const onWay = new Map();   // holder → its plain order being written now, as `take` would owe it again
  const taken = new Map();   // holder → what owes its end again, while the window that is to hold it opens (`take`)
  const going = new Map();   // holder → its owed end is on its way off the disk (`forget`): one owed meanwhile is written after that, never under it
  /** its program is over, by the machine's own answer or the holder's own word: nothing is kept about it here */
  const isOver = (sid) => { ranOn.delete(String(sid)); called.delete(String(sid)); taken.delete(String(sid)); untell(String(sid)); };
  /** a window's holder, for the bridge's look: { sid, resumable } · null = live, and holds none there (a chat; a window opened before the
   *  holder) · 'coming' = not live, and this start may still bring it · undefined = no such window any more */
  function holdOf(id) {
    const s = activeSessions.get(id);
    if (!s || s._metaUnread) return !roads().done || listings().some((u) => u.id === id || u.sock === id) ? 'coming' : undefined;
    if (s.mode === 'chat' || !s.keeperSid || !s._dialDeviceId) return null;
    if (!ranOn.has(String(s.keeperSid))) ranOn.set(String(s.keeperSid), { account: s._accountId || null, how: howOf(s._billingHow, s._valuesNotKnown), own: !s._accountId && s._valuesNotKnown !== true, argsLeft: s._argsLeftOut === true, deviceId: s._dialDeviceId });   // the first window's: one that met the program again changed nothing of it
    if (s.name) called.set(String(s.keeperSid), String(s.name));
    return { sid: String(s.keeperSid), resumable: resumableOf(s.backend) };
  }

  const locked = new Set();   // machines whose ask met a locked vault: asked again at the unlock
  const barred = new Map();   // machine → the ends its Hub automation refused, each «holder\nwho asked»: no look asks for them again before that machine dials in or its list changes (`payOwed`), or the instance-wide setting lets them be asked (`payRefused`)
  const clientUnread = new Set();   // machines where a stop could not judge an earlier client of its window and left it: said once each
  const refusedEnd = (sid, by) => `${sid}\n${by}`;
  onVaultUnlock?.(() => { const ids = [...locked]; locked.clear(); for (const id of ids) { news(id); settle(id); } });
  /** one ask of STOP → { a: its answer or null, refused: the ask was refused by name (its list, this hub's, a pairing that does not hold),
   *  again: whether asking later by the clock may help — no dial-in and no unlock will bring it: the machine is dialled in and nothing refused */
  async function askStop(hostId, sid, { by, connectMs, unfound = false }) {
    try {
      const dm = await hosts.deviceBounded(hostId, connectMs);
      const w = windowOf(sid), spec = HOLD.stopSpec({ sid, unfound, gone: !w || bridge?.holdsTerminal?.(w[0]) === false });   // a window that lost its link and is not back yet ends nothing there either
      const r = await dm.runCmd(spec.cmd, spec.args, { timeoutMs: 20000, by });
      const a = HOLD.parseStop(r && r.stdout); if (HOLD.stopped(a)) isOver(sid);
      if (a && a.unread && !clientUnread.has(hostId)) { clientUnread.add(hostId); log(`${hostId}: client_unread — whether an earlier client of a window was left behind cannot be read there; nothing was ended for it`); }
      return { a, refused: false, again: true };
    } catch (e) {
      const code = (e && e.code) || '', refused = ROAD_REFUSALS.has(code) || POLICY_REFUSALS.includes(code);
      if (code === 'windows_no_shell') { isOver(sid); return { a: { answer: 'NONE', pid: null }, refused: true, again: false }; }   // no shell there: nothing was ever held
      if (code === 'vault_locked') locked.add(hostId);
      if (POLICY_REFUSALS.includes(code)) barred.set(hostId, (barred.get(hostId) || new Set()).add(refusedEnd(sid, by)));
      log(`the stop of ${sid} was not answered: ${(e && (e.code || e.name)) || 'error'}${dialledIn(hostId) ? '' : ', its machine is not connected'}`);
      return { a: null, refused, again: !refused && code !== 'vault_locked' && dialledIn(hostId) };
    }
  }
  /** Ask the machine to end one held program → STOP's answer, or null: no answer (away, a lost link, a refusal of its allow list). */
  const stop = async (hostId, sid, { by = UPKEEP, connectMs = 8000 } = {}) => (await askStop(hostId, sid, { by, connectMs })).a;

  const asking = new Map();   // holder → its end, asked for by a window's Terminate and not settled yet: until its machine answered and what that owes is on the disk
  /** AN END IS OUT FOR THIS HOLDER (row B-ce17, 主开发 r16715): `work` is the whole of it, the ask and what it then owes. A Resume's look (`find`) waits
   *  for it: the window that was ended may go by itself meanwhile, and its program is met by nobody before that end says what became of it → `work`'s own promise */
  function ending(sid, work) {
    const k = String(sid), p = (async () => work())(), over = Promise.allSettled([asking.get(k), p]).then(() => { if (asking.get(k) === over) asking.delete(k); });
    asking.set(k, over);
    return p;
  }
  /** Record that this program's end is owed → whether the record is on disk (the caller keeps its row when it is not — and then nothing is owed:
   *  half a record would end the program of a row that stays; `gone`, or a Terminate asked again once its row went: there is no row, and half a record,
   *  or the first one, is better than none). */
  async function owe(sid, deviceId, why, { by = null, unfound = false, gone = false } = {}) {
    const k = String(sid), before = owedNow.get(k), word = { by, unfound: false, gone: true }; let was = false;   // who owed its end before this word; a void order stood under this name
    try {
      if (!HOLD.sidOk(sid) || !deviceId) throw new Error('no holder or no machine to name');
      const w = windowOf(k); if (w && w[1].name) called.set(k, String(w[1].name));   // a Terminate's row goes on this answer
      owedNow.set(k, true); if (!unfound) was = spared.delete(k); if (!unfound) onWay.set(k, word); taken.delete(k);   // the newest word: what a window took over is not owed back beside it
      await going.get(k);
      await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
      const fh = await fs.promises.open(path.join(dir, owedName(sid, deviceId, unfound)), 'w', 0o600);
      try { await fh.writeFile(BY.test(String(by)) ? String(by) : ''); await fh.sync(); } finally { await fh.close(); }
      log(`${sid}: its end is owed (${why}) — asked again when its machine dials in`);
      const arm = () => { const h = machineOf(deviceId); if (h) { news(h.id); later(h.id); } };
      if (hosts.held?.()) hosts.whenRead?.(arm, 'the end of a held terminal', `hold-owed:${deviceId}`); else arm();
      if (!gone && !unfound) {   // a Terminate: its row goes on this answer, so it outlives a removal of its machine meanwhile
        if (spared.has(k)) return await owe(sid, deviceId, why, { by });   // paired again too, while this was written: the removal's order of that time is void, and took this one along
        owedNow.set(k, true);   // removed, not paired again yet: one file for both, and the dial-in voids a removal's alone
      }
      return true;
    } catch (e) { log(`${sid}: what is owed could not be recorded: ${(e && (e.code || e.name)) || 'error'}`); if (!gone && HOLD.sidOk(sid) && deviceId && windowOf(k)) await unsaid(k, deviceId, before, was); return false; }
    finally { if (onWay.get(k) === word) onWay.delete(k); }
  }
  /** A Terminate that could not be written is no word: its row stays, nothing of it is left on the disk, and who owed that end before is put back — a
   *  removal: void where it is over (at the dial-in this Terminate stood in its place), else that window's own going owes the end (`oweGone`) */
  async function unsaid(k, deviceId, before, was) {
    if (owedNow.get(k) === true) { if (before) owedNow.set(k, before); else owedNow.delete(k); }
    const past = pastOrder(k, deviceId); if (past) spare(k, deviceId, past); else if (was) spared.add(k);
    await forget(k, deviceId);
  }
  /** Nothing is owed for it any more: ended there, or a new window holds it (`which`: one of its two names only) → whether that is so on disk. */
  async function forget(sid, deviceId, which = [false, true]) {
    const off = (async () => {
      let clear = true;
      for (const u of which) { try { await fs.promises.unlink(path.join(dir, owedName(sid, deviceId, u))); } catch (e) { if (!e || e.code !== 'ENOENT') { clear = false; log(`${sid}: its owed end could not be forgotten: ${(e && (e.code || e.name)) || 'error'}`); } } }
      return clear;
    })();
    const key = String(sid), all = Promise.all([going.get(key), off]).then(() => { if (going.get(key) === all) going.delete(key); }); going.set(key, all);
    return off;
  }
  /** who asked for an end that is on disk under this name ('' = nobody named) · null = nothing is owed under it · undefined = not read just now */
  async function askedBy(n) { try { const by = (await fs.promises.readFile(path.join(dir, n), 'utf-8')).trim(); notRead(n); return by; } catch (e) { return notRead(n, e) ? undefined : null; } }
  /**
   * A window is about to hold it: no owed end may meet it → null: that could not be read or cleared on disk (nothing may be opened: the program
   * would be ended under its window; and what was not read is never owed again as a guess: that would end a program nobody asked to end) · else
   * what owes it again, for a start that fails after this (in memory: a hub that ends in between owes it no more — a program met again could be
   * owed only the end «unless a Resume finds it», and this one did). A start that fails where nobody says so (its window's own program could not be
   * started) is found by the look: no window of this hub holds it RETRY_MS later.
   */
  async function take(sid, deviceId) {
    const k = String(sid), had = [], past = pastOrder(k, deviceId); if (past) spare(k, deviceId, past);
    const w = spared.has(k) ? null : onWay.get(k);   // the plain order being written just now
    for (const unfound of [false, true]) {
      if (w && !unfound) { had.push(w); continue; }   // it knows who asked: its file may be there and still empty
      const by = await askedBy(owedName(sid, deviceId, unfound));
      if (by === undefined) { log(`${sid}: whether its end is owed could not be read — no window opens on it`); return null; }
      if (by !== null && (unfound || !spared.has(k))) had.push({ by, unfound, gone: true });   // a void order is owed to nobody again
    }
    spared.add(k);   // the newest word: a plain order still on its way to the disk, whoever gave it, is void when it lands
    const back = async () => { if (taken.get(String(sid)) !== back) return; taken.delete(String(sid)); for (const o of had) await owe(sid, deviceId, 'the window that was to hold it did not open', o); };
    if (had.length) taken.set(String(sid), back);
    if (!(await forget(sid, deviceId))) { await back(); return null; }
    if (had.length) { const h = machineOf(deviceId); if (h) noticeOver(h.id); }
    if (had.length) { const t = setTimeout(() => { if (!windowOf(sid)) back(); else if (taken.get(String(sid)) === back) { taken.delete(String(sid)); untell(String(sid)); } }, retryMs); t.unref?.(); }
    return back;
  }

  /** the names of what is owed → { names, unread }: no such folder = nothing was ever owed; any other error is not «nothing owed» */
  async function onDisk() {
    const OWED = 'what is owed';
    try { const names = await fs.promises.readdir(dir); notRead(OWED); return { names, unread: false }; }
    catch (e) { return { names: [], unread: notRead(OWED, e) }; }
  }
  /** no machine of this hub, by its list as it reads: a held one says so of none, nor of one a kept copy of torn bytes still names (hosts.js namedByCopy: a person's own removal beats the copy) */
  const notOurs = (deviceId) => !hosts.held?.() && !hosts.findByDeviceId(deviceId) && !hosts.namedByCopy?.(`host-dial-${String(deviceId).replace(/[^\w-]/g, '')}`);
  /** At a start: what is owed for longer than KEEP_GONE_MS on a machine this hub no longer has goes, so the folder never grows for ever */
  async function dropOld() {
    let n = 0; await hosts.copiesWarm?.();
    for (const name of (await onDisk()).names) {
      const r = rowFrom(name); let at = null; try { at = r && (await fs.promises.stat(path.join(dir, name))).mtimeMs; } catch { }
      if (at && Date.now() - at > KEEP_GONE_MS && notOurs(r.deviceId) && await forget(r.sid, r.deviceId, [r.unfound])) n++;   // an age that could not be read keeps it
    }
    if (n) log(`${n} owed end(s) older than 30 days let go: their machines are not in this hub's list`);
  }
  let swept = null; const sweep = () => { swept = dropOld().catch((e) => log(`the look for old owed ends failed: ${(e && (e.code || e.name)) || 'error'}`)); };
  if (hosts.held?.()) hosts.whenRead?.(sweep, 'the old ends owed on removed machines', 'hold-owed:old'); else sweep();
  const writtenAt = async (f) => { try { return (await fs.promises.stat(f)).mtimeMs; } catch { return null; } };
  const paidRecords = new Map();   // orphan records whose program was asked for in this hub's life → did it run on (KEPT for a Resume)? A conversation's record itself is kept (a Resume reads its machine there)
  /** what this machine is owed: the files, and the orphan records this hub's own box left → { rows: [{ sid, unfound, by, done }], unread: the
   *  files' folder could not be read, lookAgain: that, or an orphan record that could not, or a void one that would not go } */
  async function owedOf(deviceId, left = null) {
    let stuck = false; const out = [], { names, unread } = await onDisk(), kept = left ? { list: left, unread: false } : await orphans();
    for (const n of names) {
      const r = rowFrom(n); if (!r || r.deviceId !== String(deviceId)) continue;
      if (!r.unfound && spared.has(r.sid)) { if (!(await forget(r.sid, deviceId, [false]))) stuck = true; continue; }   // void (the dial-in hook), and still on disk: looked at again until it is not
      const by = await askedBy(n); if (by === null) continue;   // forgotten meanwhile
      out.push({ sid: r.sid, file: true, unfound: r.unfound, by: BY.test(String(by)) ? by : UPKEEP, since: () => writtenAt(path.join(dir, n)), done: () => forget(r.sid, deviceId) });
    }
    for (const { f, m } of kept.list) {
      if (!leftOn(m, deviceId) || paidRecords.has(f)) continue;
      const again = resumableOf(m.backend); if (again === true || out.some((x) => x.sid === m.keeperSid)) continue;
      if (m.name && !called.has(String(m.keeperSid))) called.set(String(m.keeperSid), String(m.name));
      out.push({ sid: m.keeperSid, unfound: again === 'ask', by: UPKEEP, since: () => writtenAt(path.join(metaDir, f)), done: async (kept = false) => { paidRecords.set(f, kept); if (again === false) await fs.promises.unlink(path.join(metaDir, f)).catch(() => { }); } });
    }
    const plain = new Set(out.filter((x) => !x.unfound).map((x) => x.sid));   // owed both ways: the end asked for outright decides
    return { rows: out.filter((x) => !x.unfound || !plain.has(x.sid)), unread, lookAgain: unread || stuck || kept.unread };
  }

  const unjudged = new Map();   // holder → a program nobody can judge: { n: such answers in a row, at: the first one's time, hostId, still: the clock asks no more for it }
  const INBOX_KEY = 'machines', itemOf = (sid) => `held-unjudged:${sid}`;   // the tray's jump lands on Manage Agents → Machines, as a machine's other notices
  /** said ONCE a program: the tray's own list knows whether it was ever filed (a person's ✕ stays final, a hub restart changes nothing) → is it said now */
  function tell(sid, h, pid) {
    const t = userTodos; if (!t || typeof t.add !== 'function') return true;
    if (t.isHeldUnread?.()) { t.whenRead?.(() => { if (unjudged.has(sid)) tell(sid, h, pid); }, 'a program on a paired machine that cannot be judged'); return false; }
    if (t.filedEver(INBOX_KEY, itemOf(sid))) return true;
    const name = nameOf(sid), at = HOLD.placeOf(h), machine = at.words ? { key: at.machine } : at.machine, text = name && name !== PLAIN_NAME ? { key: UNJUDGED_KEY, params: { name: String(name), machine } } : { key: UNJUDGED_PLAIN_KEY, params: { machine } };
    const detail = [{ key: UNJUDGED_WHY_KEY }, ...(pid ? [{ key: UNJUDGED_PID_KEY, params: { pid: String(pid) } }] : [])];
    const fill = (w) => w.key.replace(/\{(\w+)\}/g, (m, k) => (w.params && w.params[k] !== undefined ? (w.params[k] && w.params[k].key) || w.params[k] : m));
    try { t.add(INBOX_KEY, { origin: 'machines', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Machines', text: fill(text), detail: detail.map(fill).join('\n'), i18n: { text, detail }, itemKey: itemOf(sid) }); log(`${sid}: nobody can judge its program on ${h.id} — said in For you, once`); return true; }
    catch (e) { log(`${sid}: that nobody can judge its program could not be said in For you: ${(e && (e.code || e.name)) || 'error'}`); return false; }
  }
  /** it is over there, or a window holds it again, or it is kept for a Resume: the notice is settled */
  function untell(sid) {
    unjudged.delete(sid);
    const t = userTodos; if (!t || typeof t.forSession !== 'function') return;
    if (t.isHeldUnread?.()) { t.whenRead?.(() => { if (!unjudged.has(sid)) untell(sid); }, 'the notice of a program on a paired machine that is settled'); return; }
    try { for (const i of t.forSession([INBOX_KEY]) || []) if (i && i.itemKey === itemOf(sid) && i.status === 'open') t.setStatus(i.id, 'done', 'agent'); } catch (e) { log(`${sid}: its notice was not settled: ${(e && (e.code || e.name)) || 'error'}`); }
  }
  /** one more answer that judges nothing → is this end let go now: owed for longer than KEEP_GONE_MS (an age that could not be read keeps it) */
  async function notJudged(row, h, a) {
    const u = unjudged.get(row.sid) || { n: 0, at: Date.now(), hostId: h.id, still: false }; unjudged.set(row.sid, u); u.n++;
    if (u.n >= QUICK_TRIES && Date.now() - u.at >= (QUICK_TRIES - 1.5) * retryMs) tell(row.sid, h, a.pid);   // half a pace less: a clock may ring a moment early
    if (u.n >= QUICK_TRIES && (tries.get(h.id) || 0) >= QUICK_TRIES + SLOW_TRIES && !u.still) { u.still = true; log(`${row.sid}: nobody can judge its program on ${h.id} — the clock asks no more; the next dial-in does`); }
    const at = await row.since(); if (!(at && Date.now() - at > KEEP_GONE_MS)) return false;
    if (!tell(row.sid, h, a.pid)) return false;   // never let go unsaid: a machine that was away for the thirty days answers for the first time now
    await row.done(); unjudged.delete(row.sid); log(`${row.sid}: its end was owed for 30 days and nobody can judge its program on ${h.id} — let go`);
    return true;
  }
  const timers = new Map();   // hostId → { t, slow }: the one later try
  const tries = new Map();    // hostId → how many asks by the clock in a row, since the last news of that machine
  /** `waits`: for something here, not for the machine — always the quick pace, and it counts nothing */
  function later(hostId, waits = false) {
    const now = timers.get(hostId); if (now && !(waits && now.slow)) return;
    if (now) clearTimeout(now.t);
    const n = tries.get(hostId) || 0, slow = !waits && n >= QUICK_TRIES; if (!waits) tries.set(hostId, n + 1);
    if (!waits && n === QUICK_TRIES) log(`${hostId}: an end is still owed there after ${n} asks — from now on it is asked every ${Math.round(slowMs / 3600000)} h, and when the machine dials in`);
    const t = setTimeout(() => { timers.delete(hostId); settle(hostId); }, slow ? slowMs : retryMs); t.unref?.();
    timers.set(hostId, { t, slow });
  }
  /** news of a machine (it dialled in, the vault opened, a new end is owed there): the quick pace again, a slow try under way let go */
  function news(hostId) {
    const now = timers.get(hostId); if (now && now.slow) { clearTimeout(now.t); timers.delete(hostId); }
    tries.delete(hostId); for (const u of unjudged.values()) if (u.hostId === hostId) u.still = false;
  }
  const saidUnsure = new Set();   // machines whose owed ends wait for a record that cannot be read: said once each
  async function pass(hostId) {
    if (typeof whenRoadsKnown === 'function' && !roads().done) { await whenRoadsKnown(); if (!roads().done) { log(`${hostId}: which windows this start brings back is not known — nothing is ended`); return; } }
    let h = null; try { h = hosts.get(hostId); } catch { if (hosts.held?.()) later(hostId, true); return; }
    if (!h || h.transport !== 'dial' || !h.deviceId) return;
    const { rows, lookAgain } = await owedOf(h.deviceId);
    if (lookAgain) later(hostId, true);   // what could not be read may be owed
    if (!rows.length) { if (!lookAgain) tries.delete(hostId); return; }
    const way = await onTheWay();
    if (!way || way.unsure) {
      if (!saidUnsure.has(hostId)) { saidUnsure.add(hostId); log(`${hostId}: the record of a window listed here cannot be read, and it may hold any program — nothing owed there is ended until it reads (${rows.length} owed)`); }
      later(hostId, true); return;
    }
    for (const row of rows) {
      if (windowOf(row.sid)) {   // a live window's: its Terminate under way records it before the row goes; a new window's own create forgets it. One from before this start is a removal or a Terminate this hub's own end cut short, and a removal's own belongs to the pairing it ended: the window is back, a person sees it live
        if (row.file && owedNow.get(row.sid) !== true) { if (await row.done()) log(`${row.sid}: its end was owed before this hub started or by a removal, and its window is back — let go`); else later(hostId, true); }
        else if (row.file) later(hostId, true);   // a Terminate's row goes in a moment, and nothing else asks then where the end was owed while its machine was out of the list. An end owed «unless a Resume finds it» that landed under a live window: looked at every ten minutes while that window lives
        continue;
      }
      if (way.coming(row.sid) || way.stays(row.sid)) { later(hostId, true); continue; }   // its window may still come back: looked at again, no dial-in is due
      if (barred.get(hostId)?.has(refusedEnd(row.sid, row.by))) continue;   // refused there already: this look is another end's, and an ask is one more refusal on the notice
      if (unjudged.get(row.sid)?.still) continue;   // its asks by the clock are used up: this look is another end's
      const { a, refused, again } = await askStop(hostId, row.sid, { connectMs: 15000, by: row.by, unfound: row.unfound });
      if (HOLD.stopped(a) || (a && a.answer === 'KEPT')) { await row.done(a.answer === 'KEPT'); if (a.answer === 'KEPT') untell(row.sid); log(`${row.sid}: its owed end is done on ${hostId} (${a.answer})`); continue; }
      log(`${row.sid}: still owed on ${hostId} (${a ? a.answer : 'no answer'})`);
      if (a && UNJUDGED.includes(a.answer)) { if (await notJudged(row, h, a)) continue; } else if (a) unjudged.delete(row.sid);   // judged now: a later doubt is counted anew
      if (again && !unjudged.get(row.sid)?.still) later(hostId);
      if (!a && !refused && !again) return;   // no road to it now: the other asks would wait as long (dialled in and one program's stop not answered: the next is asked)
    }
  }
  /** The standing notice of a machine that asks first says an end WAITS there: it goes when this hub owes that machine none of its own any more (a
   *  Resume took the program up, a person's own Terminate ended it), and another asker's says it no longer when none of that asker's is owed. What
   *  could not be read may still be owed: it stands */
  async function noticeOver(hostId) {
    try {
      const asker = hosts.hubActs, said = asker && typeof asker.endsSaid === 'function' ? asker.endsSaid(hostId) : [];
      if (!said.length || hosts.held?.()) return;
      const onIts = new Set([...onWay.values()].map((w) => w.by || UPKEEP));   // refused a moment ago, its order still on its way to the disk
      const { rows, lookAgain } = await owedOf(hosts.get(hostId).deviceId);
      if (!lookAgain) for (const n of said) if (!onIts.has(n.by) && !rows.some((r) => r.by === n.by)) asker.nothingWaits(hostId, n.by, n.count);
    } catch (e) { log(`${hostId}: whether its notice still says what is owed could not be read: ${(e && (e.code || e.name)) || 'error'}`); }
  }
  const paying = new Map(), more = new Set();   // hostId → the one pass under way; those asked for again meanwhile (what was owed after the pass read its list)
  /** Pay what a machine is owed, one at a time; a program not confirmed ended stays owed. Never throws. */
  function settle(hostId) {
    if (paying.has(hostId)) { more.add(hostId); return paying.get(hostId); }
    const p = (async () => { do { more.delete(hostId); await pass(hostId); await noticeOver(hostId); } while (more.has(hostId)); })()
      .catch((e) => log(`paying ${hostId} failed: ${(e && (e.code || e.name)) || 'error'}`)).finally(() => paying.delete(hostId));
    paying.set(hostId, p);
    return p;
  }

  /** a window gone for good while its program may live → the machine's row where it may be asked now, else null */
  async function oweGone({ sid, deviceId, hold, seen = false }) {   // seen: that window was live here once (src/dial-session-bridge.js)
    if (!hold || !HOLD.sidOk(hold.sid) || windowOf(hold.sid) || leftOver.has(hold.sid)) return null;
    const removed = removedBy.get(String(deviceId));   // the person who removed that machine asked for the end of all it held: no Resume waits for it
    const past = pastOrder(hold.sid, deviceId); if (past && seen && past.listed.includes(String(sid))) spare(hold.sid, deviceId, past);   // only listed when its machine was paired again, and back since: its bridge saw it live
    if (hold.resumable === true && !removed) { if (seen) taken.delete(String(hold.sid)); /* its window was live here: what `take` cleared for it is not owed back */ log(`${sid}: its window is gone and its program may still run on the machine — its card stays, and a Resume meets it there`); return null; }
    await owe(hold.sid, deviceId, 'its window is gone and nothing can reach it', { unfound: hold.resumable === 'ask' && !removed, gone: true, by: removed ? removed.by : null });   // a list not read, or a machine removed: owed all the same, paid at a dial-in
    return machineOf(deviceId);   // half a record is one too
  }
  /** the bridge's word that a terminal's window is gone for good while its program may live */
  async function windowGone(w) { const h = await oweGone(w); if (h) await settle(h.id); }
  if (bridge) bridge.onWindowGone = (w) => { windowGone(w).catch((e) => log(`${w && w.sid}: its window's going was not taken: ${(e && (e.code || e.name)) || 'error'}`)); };
  if (bridge) bridge.onHoldOver = isOver;

  let owing = null;             // what the last removal owes, on its way to the disk
  const leftOver = new Set();   // holders whose program their machine said is over as it was removed: a window that goes with the link owes nothing
  const removedBy = new Map();  // deviceId → { by, hostId }: machines removed while they were there, until they dial in again: a window that goes after that owes its program's end outright (`oweGone`). What the removal itself owes dies with the pairing it ended where a window still holds the program on the next one
  /**
   * A MACHINE IS BEING REMOVED from this hub and its link is still there: each held program this hub knows on it — a live window's, one whose
   * window went and left it for a Resume, a kept record's, one owed already — is asked to end, as the act of who removes the machine. What is
   * known without the disk is asked at once, and a program started meanwhile is asked too. LEAVE_MS is the whole of it, however many there are:
   * a machine that answers nothing keeps nobody from removing it; `still()` false (paired again meanwhile): none is asked any more. NOTHING IS
   * OWED BY THIS until the removal is certain: → { cut }, called in the very turn that cuts the link: what was not confirmed is owed (paid where
   * that machine is ever paired again, unless a window here came through to that pairing: the dial-in hook), and it answers at once — may something still run there: one not confirmed, or what could not be read. It
   * waits for no disk: one that stalls keeps no link and no token alive. An Unpair that stops before that, this hub ending in the middle of it
   * too, leaves no order against a machine that stays. One that is not dialled in is asked nothing and owed nothing by this; its windows' own
   * going decides as ever. What only the machine's own record knows (its window went before this hub last started) is not among them. Never throws.
   */
  async function leave(deviceId, { by = UPKEEP, still = () => true } = {}) {
    const h = machineOf(deviceId); if (!h) return { cut: () => false };
    const there = dialledIn(h.id), seen = new Set(), left = new Set(), todo = []; let over = false, read = false, t = null;
    const add = (sid) => { if (!seen.has(sid)) { seen.add(sid); left.add(sid); todo.push(sid); } };
    const here = () => {
      for (const e of activeSessions) { const s = e[1]; if (s && s.mode !== 'chat' && s._dialDeviceId === deviceId && HOLD.sidOk(s.keeperSid)) add(String(s.keeperSid)); }
      for (const [sid, r] of ranOn) if (r.deviceId === deviceId) add(sid);
    };
    const onRecord = async () => {
      const kept = await orphans(), owed = await onDisk();
      for (const { f, m } of kept.list) if (leftOn(m, deviceId) && paidRecords.get(f) !== false) add(String(m.keeperSid));   // one that was asked for and kept runs there still
      for (const n of owed.names) { const r = rowFrom(n); if (r && r.deviceId === String(deviceId)) add(r.sid); }
      let dim = kept.unread || owed.unread || kept.tornOn(deviceId);
      for (const u of listings()) {   // a window listed while its files or its record are unread: its record says whose it is, or nobody can
        let m = null; try { m = JSON.parse(await fs.promises.readFile(path.join(metaDir, `${u.sock}.json`), 'utf-8')); } catch { }
        if (!m || typeof m !== 'object') dim = true; else if (leftOn(m, deviceId)) add(String(m.keeperSid));
      }
      read = !dim;
    };
    const next = async () => {
      for (let sid = null; there && !over && still() && (sid = todo.shift());) {
        const { a } = await askStop(h.id, sid, { by, connectMs: 8000 });
        if (HOLD.stopped(a)) { leftOver.add(sid); left.delete(sid); await forget(sid, deviceId); }
      }
    };
    const ask = () => Promise.all(Array.from({ length: LEAVE_AT_ONCE }, next));
    const failed = (e) => log(`${h.id} is being removed and its programs could not all be asked: ${(e && (e.code || e.name)) || 'error'}`);
    const work = async () => {
      if (!roads().done && typeof whenRoadsKnown === 'function') await whenRoadsKnown();   // the windows this start brings back first
      here(); const records = onRecord().catch(failed);
      await ask(); await records; await ask();
      for (let n = -1; n !== seen.size && !over;) { n = seen.size; here(); await ask(); }   // started while the others were asked
    };
    await Promise.race([work().catch(failed), new Promise((r) => { t = setTimeout(r, leaveMs); })]); clearTimeout(t); over = true;
    const sure = () => read && roads().done;
    log(`${h.id} is being removed: ${there ? `${seen.size} held program(s) known there, ${left.size} not confirmed ended` : `not connected, nothing asked, ${seen.size} held program(s) known there`}${sure() ? '' : ' — not all of its records could be read in time'}`);
    return { cut: () => {
      here();   // started since the last look
      if (there) {
        const gone = { by, hostId: h.id, written: null, listed: [] }; removedBy.set(String(deviceId), gone);
        owing = gone.written = Promise.all([...left].map(async (sid) => { const p = owe(sid, deviceId, 'its machine is removed and did not confirm it', { by, gone: true }); owedNow.set(sid, gone); await p; if (leftOver.has(sid)) await forget(sid, deviceId); }));   // its answer came while that was written
      }
      return left.size > 0 || !sure();
    } };
  }
  hosts.leftOf = (payload) => { const sid = HOLD.stopOf(payload), name = sid && nameOf(sid); return sid ? { name: name === PLAIN_NAME ? null : name } : null; };
  hosts.payOwed = (hostId) => { barred.delete(hostId); news(hostId); settle(hostId); };   // its Hub automation changed: what it refused is asked now, and a refusal stays one
  hosts.payRefused = (may) => {   // …and those the instance-wide setting lets be asked now: that change has no event, so the asker looks (hub-act-ask.js reevaluate, `mayAsk`)
    for (const [id, ends] of [...barred]) {
      const now = [...ends].filter((e) => may(id, e.slice(e.indexOf('\n') + 1))); if (!now.length) continue;
      for (const e of now) ends.delete(e); if (!ends.size) barred.delete(id);
      news(id); settle(id);
    }
  };
  hosts.endHeld = leave;   // a machine's removal asks through the machines list, as it does everything of that machine (dial-pairing.js)
  hosts.addDialInHook?.((hostId) => {
    for (const [d, r] of removedBy) if (r.hostId === hostId) {   // paired again: what the removal owes for a program whose window here has not heard of it dies with the pairing it ended — a person works in it. Off the disk at once, whatever this start still waits for; the window's own going decides from now on, as ever
      removedBy.delete(d); const back = []; for (const [sid, by] of owedNow) if (by === r && windowOf(sid)) { spare(sid, d, r); back.push(sid); }
      r.listed = listings().map((u) => String(u.id || `sess-${String(u.sock).slice(3)}`));
      if (back.length) log(`${hostId} is paired again: the end its removal owed for ${back.join(', ')} is void, the window here came through`);
    }
    if (hostId) { barred.delete(hostId); news(hostId); settle(hostId); }
  });

  /** the look itself: one fixed text that only reads → what it said, null: it did not run to its end */
  async function lookAt(hostId, conversationId, { by, backend }) {
    const dm = await hosts.deviceBounded(hostId, 15000);
    const spec = HOLD.findSpec({ conversationId, locks: locksOf(backend) });
    return HOLD.parseFind((await dm.runCmd(spec.cmd, spec.args, { timeoutMs: 15000, by, consent: true }))?.stdout);   // the create is the consent (as src/server/remote-cli.js). Never the STOP below
  }
  /** UNDER WHICH ROW OF THE MACHINES LIST THIS HUB HAS THAT HOLDER → the paired machine's record · null: it knows none of it · undefined: its records could not be read just now. For a start
   *  over the same machine's ssh road (主开发 r16834): it says where the person finds that terminal */
  async function rowOf(sid) {
    const w = windowOf(sid); let d = (w && w[1]._dialDeviceId) || (ranOn.get(sid) || {}).deviceId;
    if (!d) { const kept = await orphans(), of = kept.list.find(({ m }) => String(m.keeperSid || '') === sid && leftOn(m, m.dialDeviceId)); if (!of) return kept.unread || kept.mayName(sid) ? undefined : null; d = of.m.dialDeviceId; }
    try { return hosts.findByDeviceId(d) || null; } catch { return undefined; }
  }
  /** WHICH HOLDER RUNS THAT CONVERSATION THERE NOW → its id, or null: none, or not known. For a question whose yes a person may give much later (a create that asked for the end of whichever
   *  runs, refused for another cause: src/ws-create.js): that yes ends the one that ran when it was asked, never one that somebody went back into since (主开发 r16837) */
  async function holderOf(hostId, conversationId, { by = 'system:spawn', backend = 'claude' } = {}) {
    try { if (hosts.get(hostId).transport !== 'dial') return null; const r = await lookAt(hostId, conversationId, { by, backend }); return (r && [...r.live, ...r.lost].find((sid) => !windowOf(sid))) || null; } catch { return null; }
  }

  /**
   * The living holder of a conversation there → { sid } attach to it (with `account`, the one this hub knows it runs on; the way back's may be null: not known) · {} none, a start may follow · or why neither: { window } a live window of
   * this hub holds it (the live guard's fields: a CLI whose conversation this hub never learned passes that guard) · { coming } its window may
   * still be on its way back at this start, or a start is under way there (its program not on record yet) · { mayWrite: pid } the machine
   * answered, and a program that may write this conversation could not be judged, or had to go first and was not confirmed gone, or is a listed
   * window's that comes back at the next start only, or this hub cannot read just now what is owed there · { dark } that last one, with no pid on
   * the machine's record to name: this hub's own records (what is owed, a window's kept one) are the cause, the machine did answer · { refused } the ask refused by name for good (`lookRefused`:
   * its allow list, no shell there), in the refusal's own words · null no answer. A listed record that cannot be read at all (`unsure`), or roads «not known» for
   * this whole start: a living holder is still met, and nothing is ended.
   * A holder that is met says whose account it runs on, as far as this hub knows: `account` = that one's id, `own` = that machine's own login, neither = not known.
   * NO START ENDS A PROGRAM THAT LIVES AND WHOSE END NOBODY ASKED FOR (主开发 r16737, r16746): { held, why } it runs there, and not on the `account` that was
   * asked for: 'other' = on another one, 'unknown' = this hub does not know on which (a chat's question, `look`, tells no why: whatever it runs on) ·
   * { lost } it runs there and no window can be opened on it. WHAT IS ENDED HERE, by its record, as the act of who asks, before the start goes on: a holder
   * of this conversation whose end was asked for already (owed), or is asked for by this very press (`end`: true = whichever it is, else that holder alone),
   * and a program of THIS hub that is owed an end, that no window holds and whose conversation nobody can tell — it may be this one. One such a press
   * could not end is owed it, as a Terminate's is. One a live window holds is neither ended nor started beside.
   * A HOLDER WHOSE END IS STILL OUT (`ending`; its window went by itself meanwhile) is waited for, then all of it is asked again: ended ⇒ a start;
   * owed ⇒ as every one owed, above; refused by the machine ⇒ met again. `onWait(ms)`: told as that wait begins, with its bound, and with 0 as it is over. Over the bound:
   * it may write, and nothing is started; another one out by then has what the bound has left (`bound`; none without one). No order is written for a holder a new window holds.
   * `back` (主开发 r16717): THE WAY BACK, a press on the card of that very program, which named its holder. Nothing is ended for it and nothing may be
   * started after it: a living holder of this conversation is met whatever account it runs on, and whatever end was owed it (a person goes back
   * to it: `take` lets that end go); {} says that there is none any more.
   * `look`: THE CHAT'S QUESTION before its writer sweep, which would end such a program: it attaches to none, so a living one is { held } whatever it runs on.
   * One whose conversation nobody can tell is not asked about (the sweep's, as before).
   */
  async function find(hostId, conversationId, { by = 'system:spawn', backend = 'claude', account = null, back = null, look = false, end = null, waited = false, onWait = null, bound = null, settled = false } = {}) {
    const again = (more) => find(hostId, conversationId, { by, backend, account, back, look, end, waited, onWait, bound, settled, ...more });
    try {
      const h = hosts.get(hostId);
      for (const w of bridge?.goneNow?.(h.deviceId) || []) await oweGone(w);
      const r = await lookAt(hostId, conversationId, { by, backend });
      if (!r) return null;
      const named = [...r.live, ...r.lost, ...r.unread];
      const mayWrite = (sid, pid = null) => { const p = pid || r.pids[sid]; return p ? { mayWrite: p } : { coming: true }; };   // no pid on record yet: a start under way there
      // which windows this start brings back is not known yet: waited for, then all of it is asked again
      if (named.length && !waited && !roads().done && typeof whenRoadsKnown === 'function') {
        let t = null; const late = await Promise.race([Promise.resolve(whenRoadsKnown()).then(() => false), new Promise((res) => { t = setTimeout(() => res(true), roadsMs); t.unref?.(); })]); clearTimeout(t);
        return late ? mayWrite(named[0]) : await again({ waited: true });
      }
      const w = named.map(windowOf).find(Boolean);
      if (w) return { window: { existingId: w[0], existingName: w[1].name || '', existingCwd: w[1].cwd || '', existingMode: w[1].mode || 'terminal' } };
      const outOf = [...named, ...r.noid.filter((sid) => !windowOf(sid))].filter((sid) => asking.has(sid));
      if (outOf.length) {
        const ms = bound ? bound(endMs) : settled ? 0 : endMs; if (!(ms > 0)) return mayWrite(outOf[0]);   // `bound`: what is left of this create's one wait, a chat's end or an earlier wait here may have had some of it (src/spawn/line.js endWaitOf); without one, one wait and no more
        log(`${outOf.join(', ')}: its end was asked for and is not answered yet: the Resume of ${String(conversationId).slice(0, 8)} waits for it`);
        let t = null; const outs = outOf.map((sid) => asking.get(sid)); try { onWait?.(ms); } catch { }
        const late = await Promise.race([Promise.all(outs).then(() => false), new Promise((res) => { t = setTimeout(() => res(true), ms); t.unref?.(); })]); clearTimeout(t);
        try { onWait?.(0); } catch { }
        return late ? mayWrite(outOf[0]) : await again({ settled: true });
      }
      const way = await onTheWay();
      if (way && named.some((sid) => way.coming(sid))) return { coming: true };
      const apart = way && named.find((sid) => way.stays(sid)); if (apart) return mayWrite(apart);
      if (r.unread.length) return mayWrite(r.unread[0]);
      const kept = await orphans(), left = kept.list.filter(({ m }) => leftOn(m, h.deviceId)), due = await owedOf(h.deviceId, left), owed = new Map(due.rows.map((o) => [o.sid, o])), over = (sid) => owed.has(sid) && !owed.get(sid).unfound;
      /** the word this hub has of it → { on: { account, how } | null, own: with no account named, that is known to be that machine's own login, argsLeft: its start left those of the instance's arguments out that name a mode } */
      const wordOf = (sid) => { const w1 = ranOn.get(sid), m = (left.find((x) => x.m.keeperSid === sid) || {}).m;
        return { on: w1 && w1.account ? w1 : m && m.accountId ? { account: m.accountId, how: howOf(m.billingHow, m.valuesNotKnown) } : null, own: (w1 ? w1.own : m && 'accountId' in m && m.valuesNotKnown !== true), argsLeft: w1 ? w1.argsLeft : !!m && m.argsLeftOut === true }; };
      /** its account was that machine's own login as it began («host-login»): it reads that machine's sign-in file, and pays as whoever is signed in there now. That it runs on that login is known, on whose account is not (主开发 r17043) */
      const byLogin = (sid) => (wordOf(sid).on || {}).how === 'host-login';
      /** what this hub knows it to run on: an account's id, 'subscription' = that machine's own login, null = not known; an account whose way of billing nobody says is not known either (a chat's run: src/resume-continuity.js paidBy) */
      const paysOf = (sid) => { const { on, own } = wordOf(sid); return on && !byLogin(sid) ? (on.how ? on.account : null) : on || own ? 'subscription' : null; };
      const runsOnIt = (sid) => !account || paysOf(sid) === account, asked = (sid) => end === true || end === sid;   // `asked`: this very press asks for its end
      // what cannot be read just now may name them: the folder of owed ends any of them (none is met again either), a kept record one whose conversation nobody
      // can tell as this hub's own
      const noid = look ? [] : r.noid.filter((sid) => !windowOf(sid)), found = [...r.live, ...noid], notKnown = (sids) => { const sid = sids.find((x) => r.pids[x]); return sid ? { mayWrite: r.pids[sid] } : { dark: true }; };
      const near = look ? [...r.live, ...r.lost] : found; if (due.unread && near.length) return notKnown(near);
      const met = look ? null : back ? r.live.find((sid) => sid === back) || r.live[0] : r.live.find((sid) => !over(sid) && !asked(sid) && runsOnIt(sid));
      if (met) { const on = paysOf(met), id = on === 'subscription' ? null : on; return { sid: met, ...(id || back ? { account: id } : {}), ...(on === 'subscription' ? { own: true } : {}), ...(wordOf(met).argsLeft ? { argsLeft: true } : {}) }; }
      if (back) return r.lost.length ? { lost: r.lost[0] } : {};
      const unasked = (sid) => !over(sid) && !asked(sid), runs = r.live.find(unasked), lost = r.lost.find(unasked);
      if (runs) return { held: runs, ...(look ? {} : { why: paysOf(runs) && !byLogin(runs) ? 'other' : 'unknown' }) };
      if (lost && !r.lost.some(asked)) return { lost };   // (two of them, and the yes was about one: that one is ended, then the other is said)
      const dim = noid.filter((sid) => !over(sid) && kept.mayName(sid)); if (dim.length) return notKnown(dim);
      const ends = [...[...r.live, ...r.lost].filter((sid) => !unasked(sid)), ...(look ? [] : r.noid.filter((sid) => owed.has(sid)))];
      const notNow = ends.find((sid) => !way || way.unsure || way.coming(sid) || way.stays(sid) || windowOf(sid)); if (notNow) return mayWrite(notNow);
      for (const sid of ends) {
        const { a, refused } = await askStop(hostId, sid, { by, connectMs: 8000 });
        if (!HOLD.stopped(a) && !over(sid) && asked(sid) && !(a && (a.answer === 'NOBIRTH' || a.answer === 'UNREAD') && !a.left)) await owe(sid, h.deviceId, 'the start that asked for its end did not see it end', { by });   // as a Terminate's (src/ws-handler.js heldAsk)
        if (!HOLD.stopped(a)) { log(`${sid}: it may hold ${String(conversationId).slice(0, 8)} and its end was not confirmed (${a ? a.answer : 'no answer'}) — nothing is started beside it`); return a || refused ? mayWrite(sid, a && a.pid) : null; }
        log(`${sid}: ended first (${a.answer}${over(sid) ? ', its end was owed' : asked(sid) ? ', as this press asked' : ', its end was owed'}) — ${String(conversationId).slice(0, 8)} is started anew`);
        await owed.get(sid)?.done();
      }
      return lost ? { lost } : {};
    } catch (e) {
      log(`the look for a holder of ${String(conversationId).slice(0, 8)} was not answered: ${(e && (e.code || e.name)) || 'error'}`);
      let h = null; try { h = hosts.get(hostId); } catch { } const refused = h && lookRefused(h, e); return refused ? { refused } : null;
    }
  }
  return { stop, ending, owe, forget, take, settle, find, holderOf, rowOf, leave, windowGone, holdOf, resumableOf, _waiting: () => timers.size, _known: () => ranOn.size, _swept: () => swept, _owing: () => owing };
}

module.exports = { create, lookRefused };
