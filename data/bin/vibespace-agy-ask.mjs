#!/usr/bin/env node
// ANTIGRAVITY'S QUESTION WAITS HERE FOR THE PERSON (r19884; the whole of it: src/agy-ask.js). Antigravity runs this in front of its question tool (`PreToolUse` of ~/.gemini/config/hooks.json, our one entry there) and takes no step
// till it ends. It hands the question to the WRAPPER of its conversation (data/bin/agy-wrapper.js), by the socket that wrapper named in its environment, never to the hub: a start of the hub, or a lost link, changes nothing.
//   no such name in the environment, or not this conversation's → `{}`: an Antigravity that VibeSpace did not start goes on as if we were not there
//   the person's answer → { decision: 'deny', reason }: the tool does not run, and the model reads the answer as the reason
//   the wrapper cannot be reached, or went away → deny too: nobody chooses for the person
//   a minute before its own bound → deny: «not answered yet»; the card stays, and the answer comes as a message
//   `own` as its word (r19889): in front of `run_command`, for one that begins with a command of ours: the wrapper says whether it is a plain one → { decision: 'auto_approve' }, else `{}`; any failure: `{}`, as if we were not there
// ANY FAILURE OF A HOOK LETS THE TOOL RUN (its papers: «fail open»), so nothing here may throw, and it always ends with 0. Node alone, nothing of ours is loaded: it has to run from any folder.
import net from 'node:net';

const HOLD_MS = Number(process.env.VIBESPACE_AGY_ASK_HOLD_MS) || (7 * 24 * 3600 - 60) * 1000, INPUT_MAX = 1024 * 1024;   // (src/agy-ask.js HOLD_S, a minute less; the name in the environment is for its suite)
const NOBODY = 'Nobody can be asked here right now. Do not choose for the user. Write your question as plain text in your reply and end your turn: the answer comes as their next message.';
const LATE = 'The user has not answered yet. Do not choose for them. End your turn now and take no step that depends on the answer: the question stays open for them, and the answer comes as a message.';
let over = false;
/** the one word it says, and its end */
function end(answer) { if (over) return; over = true; const out = JSON.stringify(answer) + '\n'; try { process.stdout.write(out, () => process.exit(0)); } catch { process.exit(0); } setTimeout(() => process.exit(0), 2000); }
const OWN = process.argv[2] === 'own', no = (reason) => end(OWN ? {} : { decision: 'deny', reason });
process.on('uncaughtException', () => no(NOBODY)); process.on('unhandledRejection', () => no(NOBODY));
process.stdout.on('error', () => process.exit(0));
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(0));   // (its program is stopped: nobody reads a word any more)

const door = process.env.VIBESPACE_AGY_ASK || '';
if (!door) end({});
else {
  let input = ''; process.stdin.setEncoding('utf8'); process.stdin.on('data', (x) => { if (input.length <= INPUT_MAX) input += x; }); process.stdin.on('error', () => { });
  process.stdin.on('end', () => {
    let ask = null; try { ask = JSON.parse(input); } catch { /* not its form: the wrapper is told so */ }
    const c = net.createConnection(door); let got = ''; c.setEncoding('utf8');
    const t = setTimeout(() => { try { c.write('{"late":true}\n'); } catch { /* the wrapper is gone: the same word */ } no(LATE); }, OWN ? 5000 : Math.min(HOLD_MS, 2 ** 31 - 1));
    c.on('connect', () => { c.write(JSON.stringify({ [OWN ? 'own' : 'ask']: ask && typeof ask === 'object' ? ask : { toolCall: { args: input.slice(0, 4000) } } }) + '\n'); });
    c.on('data', (x) => { got += x; const n = got.indexOf('\n'); if (n < 0) return; clearTimeout(t); let a = null; try { a = JSON.parse(got.slice(0, n)); } catch { a = null; } if (a && a.own === true && OWN) end({ decision: 'auto_approve' }); else if (a && a.allow === true) end({}); else no(a && typeof a.reason === 'string' && a.reason ? a.reason : NOBODY); });
    c.on('error', () => { }); c.on('close', () => { clearTimeout(t); no(NOBODY); });
  });
}
