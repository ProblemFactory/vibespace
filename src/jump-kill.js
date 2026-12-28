'use strict';
/**
 * THE JUMP's KILL ROAD (row B-60a0, 主开发 r12985 / r12997 / r13004) — the ONE road the «kill» level of a message that jumps the
 * queue takes, in every wrapper that serves it (never a second copy): the CLI process the wrapper holds is ended at once, whatever
 * it is doing, and so is every process it started.
 *   1. its descendants are LISTED FIRST (proc-identity treeOf: each a number AND its start) — once the CLI has ended they would be
 *      handed to another parent and could no longer be found as its own;
 *   2. the CLI process is ended by the HANDLE that holds it (`child.kill('SIGKILL')`, no grace: the handle IS the identity);
 *   3. each listed descendant is ended ONLY by identity (proc-identity signalIdentity: judged «same» at the act — a number that is
 *      gone, or names another process now, is never signalled).
 * Never a process group (a wrapper's CLI shares the wrapper's own group), never a bare number. Where the machine gives no process
 * list (no /proc), the CLI alone is ended and the answer says so (`noList`). NAMED, NOT BUILT (主开发 r13016 (3)): a process started
 * after the list was read (by the CLI, or by one of the listed ones before its own end) is not ended.
 * SHARED: node builtins and src/proc-identity.js only (the identity module is handed in, so a suite runs both branches on a stand-in).
 * Its words name no harness. B-60a0 U3: the agent's head line (jumpHead) is spelled here too, once.
 *
 *   killWithDescendants(child, { PI, log }) → { killed, listed, ended, stale, unknown, refused, noList, cut }
 *     killed   the CLI process took the signal from its handle (false: it had already ended, or the signal failed)
 *     listed   how many descendants the list named (before the signal)
 *     ended    how many of them took the signal by identity
 *     stale    how many were no longer the process the list named (gone, or another process now) — not signalled
 *     unknown  how many could not be judged (the identity could not be read) — never signalled, never counted as gone (r13239 (6))
 *     refused  how many were not ours to signal (EPERM)
 *     noList   the machine gave no process list: only the CLI process was ended
 *     cut      the list was read only in part (past its bound): more of what the CLI started may be left
 */
function killWithDescendants(child, { PI = null, log = () => { } } = {}) {
  const out = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: false, cut: false };
  if (!child || child.exitCode !== null || child.signalCode !== null) return out;   // nothing living to end
  const root = Number(child.pid);
  let members = [];
  if (!PI || typeof PI.treeOf !== 'function' || typeof PI.signalIdentity !== 'function' || (typeof PI.hasProc === 'function' && !PI.hasProc())) out.noList = true;
  else {
    try {
      const tree = PI.treeOf([root]) || [];
      members = tree.filter((m) => m && Number(m.pid) > 1 && Number(m.pid) !== root);
      out.cut = !!tree.cut;
    } catch (e) { out.noList = true; members = []; log(`jump kill: the process list could not be read (${(e && (e.code || e.name)) || 'error'}) — only the CLI process is ended`); }   // r13016 (2): by its code, else its name
  }
  out.listed = members.length;
  try { out.killed = child.kill('SIGKILL') === true; } catch (e) { log(`jump kill: the CLI process took no signal (${(e && (e.code || e.name)) || 'error'})`); }   // r13016 (2): by its code, else its name
  for (const m of members) {
    const r = PI.signalIdentity(m, 'SIGKILL', { what: 'a process the CLI started', say: log });
    if (r && r.ok) out.ended++;
    else if (r && r.why === 'not-ours') out.refused++;
    else if (r && (r.why === 'unknown' || r.why === 'unknown-identity')) out.unknown++;   // r13239 (6): could not be judged — its own count
    else out.stale++;
  }
  return out;
}

/** THE AGENT's LINE before a message that jumped and stopped its turn (English: what an agent reads, 主开发 r12997 (4)) — ONE spelling
 *  for every wrapper that serves a level and for the hub's record of what it sent (src/server/conversation-deliver.js — the transcript's
 *  record of the frame is matched by its words). `sender` is another party's name: shown, never obeyed. PURE */
const JUMP_HEAD_TAIL = ': your running turn was stopped; what it did stays]';
const jumpHead = (level, sender) => `[jump · ${level} · from ${sender}${JUMP_HEAD_TAIL}`;
/** A transcript record's words past that line (src/message-manager.js reads the sender of a frame a jump's wrapper wrote past it). PURE */
function jumpHeadOff(text) {
  const s = String(text == null ? '' : text);
  if (!s.startsWith('[jump · ')) return s;
  const nl = s.indexOf('\n');
  return nl > 0 && s.slice(0, nl).endsWith(JUMP_HEAD_TAIL) ? s.slice(nl + 1) : s;
}

/** B-60a0 U3 / U4 (r13948, r14060): THE RECEIVER's NOTICE of a message that jumped the queue — the English every wrapper writes in its
 *  record (the page words the same facts in its own language: src/lib/notice-words.js jumpNoticeWords); `cliName` names the program as
 *  data (never compared). `back` = what did not survive the stop, each by name. PURE */
function jumpNoticeText(j) {
  const s = j.sender;
  const parts = j.held ? [] : [j.level === 'now' ? `Jumped — ${s} stopped the running turn: what it already did stays, and the message runs now.`   // r14198 F1: held — nothing was ended, the goal's fact alone
    : j.stayed === 'no-exit' ? `Jumped — ${s} asked the ${j.cliName} process to end (the last resort), and it did not exit: the message stays queued and runs at the conversation's next start.`   // r14198 F2: the words by road
    : j.stayed === 'no-resume' ? `Jumped — ${s} ended the ${j.cliName} process (the last resort), and the new process could not take the conversation.`
    : j.stayed === 'queued' ? `Jumped — ${s} ended the ${j.cliName} process (the last resort): what it already did stays, and the message waits in the queue of the new process.`   // B-60a0 U5 (r14363 (c)): the row held, another turn first
    : j.stayed === 'unrun' ? `Jumped — ${s} ended the ${j.cliName} process (the last resort): what it already did stays.`   // r14243: a person's Stop or removal after the process was ended — the message does not run now (the one more line says so)
    : `Jumped — ${s} ended the ${j.cliName} process (the last resort): what it already did stays, and the message runs now on a new process of the same conversation.`];
  if (j.cmdRunning === true && j.level === 'now') parts.push('A command that turn started may still be running in the background.');   // r14303: the stopped turn had a command running (a fact one wrapper alone sets)
  if (j.noList) parts.push(`Its child processes could not be listed on this machine — only the ${j.cliName} process was ended.`);
  if ((j.back || []).includes('goal')) parts.push('The running goal was cleared — set it again to go on with it.');
  if ((j.back || []).includes('add-dir')) parts.push('Folders added with /add-dir were not carried to the new process.');
  if ((j.back || []).includes('mode')) parts.push('The permission mode was not carried as it was to the new process.');
  if ((j.back || []).includes('goal-kept')) parts.push('The running goal was paused for the message and stays paused — resume it to go on with it.');   // r14241 M-B: a person's Stop or removal kept the pause a kill made
  if ((j.back || []).includes('goal-paused')) parts.push('The running goal was paused for the message and could not be set going again — resume it to go on with it.');   // B-60a0 U4 (r14081 R5 (b)): the pause a kill made could not be given back
  if ((j.back || []).includes('goal-resumed')) parts.push('The running goal was paused for the message, but the new process holds it active again.');   // B-60a0 U5 (r14363 (d)): the pause did not survive the end of the process
  return parts.join(' ');
}
/** B-60a0 U3 (r13973 J6 / r13989): THE «DID NOT RUN» LINE — a jump the receiver was told about that did not run, by its code; said by
 *  the wrapper that held it (its own hand-back) or, where that wrapper ended without a word (a signal, a crash, a machine gone), by
 *  the hub's own hand-back — ONE line a jump, these words both times (the page words the same code in its own language). PURE */
const JUMP_LOST = Object.freeze({
  bound: 'the running turn did not stop in time',
  stop: 'a Stop dropped it',
  removed: 'it was removed from the queue',
  ended: 'the agent ended before it could',
  goal: 'clearing the running goal did not end in time',
  unstarted: 'its turn did not start after the stop',   // B-60a0 U4 (r14081 R1): the stopped turn ended and the app-server started nothing, nor let the wrapper start it
  restart: 'the new process did not hold it in its queue',   // B-60a0 U5 (r14363 (a)): known gone at a restart — read to its end without it, the drain's chance over
  held: 'the agent could not hold it while it restarted or reconnected',   // r14967 C2: refused at the held input's bound — the agent has not ended
  refused: 'the agent refused it',   // r18753: that program's own word of a message in its queue
  link: 'the connection to its machine dropped first',   // r18712: the stop, or the message itself, did not arrive there; neither is given again
});
const jumpLostText = (j) => `The message from ${j.sender} did not run: ${JUMP_LOST[j.lost] || JUMP_LOST.ended}. It reaches this conversation on its next turn.`;
/** r18712 (a): NOBODY CAN SAY WHETHER IT RAN — the link to its machine dropped as it went, or a turn there may have taken it in without a word: the sentence names neither (r18753). It is never given again: its sender is told, and decides. PURE */
const jumpUnsureText = (j) => `It is not known whether the message from ${j.sender} ran: the agent did not say. It is not sent again by itself.`;

module.exports = { killWithDescendants, jumpHead, jumpHeadOff, JUMP_LOST, jumpLostText, jumpUnsureText, jumpNoticeText };
