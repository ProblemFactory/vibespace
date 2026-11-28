'use strict';
// THE RECORDING, REPLAYED (row B-fcd6, 主开发 r5807 / r5988): a stand-in claude CLI that says a REAL CLI's recorded stdout lines, step by
// step, on the stdin line the real CLI waited for — never on a clock. The recording is a fixture file (REPLAY_FIXTURE, e.g.
// scripts/fixtures/claude-cli/2.1.332-stop-rider-notification.json): `groups` of records (the recording's own, and those made from them —
// the file says which) and `scenes`, each a list of steps `{on, emit, then?, frame?, answers?, match?}` — `on` the kind of stdin line
// that moves it ('user' a frame · 'control_response' a permission answer · 'interrupt' · 'word:<name>' the leg's own word); `emit` and
// `then` a group ('@name') or a list of records; `match` words a user frame must carry (a frame that does not is read and passed by). A
// `{branch}` step: the line that comes first chooses — an interrupt (the wrapper stopped that turn on its init) or `{"type":"replay_go"}`
// (the leg's word that nothing stopped it). The wrapper passes an unknown frame through AFTER anything it wrote before it, so the leg's
// words arrive in pipe order. What the wrapper stamped is the replay's: `frame` maps a recorded stamp to the live frame's `uuid`,
// `answers` a recorded interrupt id to the live `request_id` — every later line says the live ones.
//   REPLAY_SCENE  the scene (default «recorded»)
//   REPLAY_STDIN  a file every stdin line is appended to, in order (what the wrapper really wrote)
//   REPLAY_MODE   '' as the scene says · 'quiet' an older CLI: no command_lifecycle line, no still_queued list · 'late' a branch's
//                 interrupt is read after the turn's request left (its `late` emit)
const fs = require('fs');
const F = JSON.parse(fs.readFileSync(process.env.REPLAY_FIXTURE, 'utf8'));
const STEPS = F.scenes[process.env.REPLAY_SCENE || 'recorded'] || [];
const CAP = process.env.REPLAY_STDIN || '', MODE = process.env.REPLAY_MODE || '';
const sub = new Map();
const live = (r) => { let s = JSON.stringify(r); for (const [a, b] of sub) s = s.split(a).join(b); return JSON.parse(s); };
const recs = (x) => (typeof x === 'string' && x.startsWith('@') ? F.groups[x.slice(1)] || [] : Array.isArray(x) ? x : []);
function say(r) {
  const o = live(r);
  if (MODE === 'quiet') {
    if (o.type === 'command_lifecycle') return;
    if (o.type === 'control_response' && o.response && o.response.response && 'still_queued' in o.response.response) delete o.response.response.still_queued;
  }
  process.stdout.write(JSON.stringify(o) + '\n');
}
const kindOf = (o) => (o.type === 'user' ? 'user' : o.type === 'control_response' ? 'control_response'
  : o.type === 'control_request' && o.request && o.request.subtype === 'interrupt' ? 'interrupt' : o.type === 'replay_go' ? 'go'
    : o.type === 'replay_word' && typeof o.word === 'string' ? 'word:' + o.word : 'other');
let i = 0, buf = '';
function on(l) {
  if (CAP) fs.appendFileSync(CAP, l + '\n');
  let o; try { o = JSON.parse(l); } catch { return; }
  const k = kindOf(o), step = STEPS[i];
  if (!step) return;
  let run = step;
  if (step.branch) {
    if (k !== 'interrupt' && k !== 'go') return;
    run = k === 'interrupt' && MODE === 'late' && step.branch.late ? step.branch.late : step.branch[k];
  } else if (step.on !== k) return;
  if (k === 'user' && run.match && !JSON.stringify(o).includes(run.match)) return;
  if (k === 'user' && run.frame && typeof o.uuid === 'string') sub.set(run.frame, o.uuid);
  if (k === 'interrupt' && run.answers && typeof o.request_id === 'string') sub.set(run.answers, o.request_id);
  i++;
  for (const r of recs(run.emit)) say(r);
  for (const r of recs(run.then)) say(r);
}
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { buf += d; let n; while ((n = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, n); buf = buf.slice(n + 1); if (l.trim()) on(l); } });
process.stdin.on('end', () => process.exit(0));
