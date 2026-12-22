'use strict';
// ONE DISK CALL AT A TIME for the roads that ask the same disk (B-54e3, the hub that stood still with its disk; 主开发 r15710, H3).
// A call that waits off the loop still holds one of the hub's 32 disk threads. A read out per conversation is a thread per conversation:
// on a home that does not answer a few dozen of them are all the threads there are, and every other file call of the hub waits with them.
// So the roads that ask one place share one TURN: each call begins when the call before it has answered, whoever asked it. Call by call: a
// long read of one conversation lets the others' calls in between its own.
// A place that does not answer holds everything that asks IT, and nothing else. That is said once (no timer: at the next ask that finds the
// call out longer than `sayMs`), and again when it answers.
function diskTurn(place, { sayMs = 10000, log = (m) => console.warn(m), now = Date.now } = {}) {
  let tail = Promise.resolve(), since = null, said = false;
  return function call(fn) {
    if (since !== null && !said && now() - since >= sayMs) { said = true; log(`[disk] ${place} has not answered for ${Math.round((now() - since) / 1000)} s — what asks it waits, one call at a time; the hub goes on`); }
    const p = tail.then(() => { since = now(); return fn(); });
    const ended = () => { since = null; if (said) { said = false; log(`[disk] ${place} answers again`); } };
    tail = p.then(ended, ended);
    return p;
  };
}
/** the turn of the Claude CLI's own tree (~/.claude/projects) and of the hub's copies of a paired machine's transcripts: the goal check
 *  (src/server/goal-sync.js) and the workflow tailers (src/workflow-usage-tailer.js) */
const claudeProjects = diskTurn('the Claude projects folder');
module.exports = { diskTurn, claudeProjects };
