// claude-talk.mjs — a made-up transcript of Claude's, drawn by a seed, as the program writes it: one record a block, each with its own id and that of the one before it. Answers in several records, thoughts, tools that end soon, late and never, a message typed while the agent works, a stop, a rewind told
// by a row of its own and one that the program takes back, an answer said anew, a compaction with the stretch that is written a second time, a command in the background that ends long after, a hook, a row with no id, a picture, a line in the terminal's shell, a rewind made in the terminal (rows of zeros prove it), a record that says other words under its old id, a first row of a kind nobody knows with no time. One world for the suites of the record that is made of a program's own file.
const dice = (seed) => { let x = (seed * 7919 + 13) >>> 0; const n = (k) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * k); }; for (let i = 0; i < 5; i++) n(2); return n; };
const NO_LEAF = '00000000-0000-0000-0000-000000000000';
export const CONV = 'c1a0de00-0000-4000-8000-0000000a0001';
export function claudeTalk(seed, turns, { more = true } = {}) {
  const d = dice(seed), recs = [], T0 = Date.UTC(2026, 11, 1, 9), says = [], open = [], jobs = []; let n = 0, prev = null, mids = 0, calls = 0, clock = 0;
  const id = (k) => `c1a0de00-${(seed & 0xffff).toString(16).padStart(4, '0')}-4000-8000-${(0x100000 + k).toString(16).padStart(12, '0')}`, iso = () => new Date(T0 + (clock += 700 + d(3000))).toISOString(), text = (t) => ({ type: 'text', text: t });
  const raw = (o) => { recs.push(o); return o; }, put = (o) => { const r = raw({ parentUuid: prev, isSidechain: false, uuid: id(++n), timestamp: iso(), sessionId: CONV, ...o }); prev = r.uuid; return r; };
  const person = (t) => { const r = put({ type: 'user', promptSource: 'sdk', message: { role: 'user', content: d(4) ? t : [text(t)] } }); says.push(r); return r; }, said = (mid, block, o = {}) => put({ type: 'assistant', message: { id: mid, type: 'message', role: 'assistant', model: 'claude-made-up', content: [block], ...o } });
  const result = (tid, t, bad = false) => put({ type: 'user', message: { role: 'user', content: [{ tool_use_id: tid, type: 'tool_result', content: t, ...(bad ? { is_error: true } : {}) }] } });
  if (more && seed % 3 === 0) raw({ type: 'made-up-kind', sessionId: CONV, words: 'from a program of tomorrow' });
  for (let t = 0; t < turns; t++) {
    if (more && says.length > 2 && !d(18)) { prev = says[says.length - 1 - d(Math.min(says.length - 1, 30))].parentUuid; person(`question ${t}, another way`); if (!d(3)) put({ type: 'attachment', attachment: { type: 'environment' } }); raw({ type: 'last-prompt', explicit: true, leafUuid: NO_LEAF, sessionId: CONV }); }   // taken back in the terminal: the next row hangs where that one hung
    else person(d(5) ? `question ${t}: ${'why '.repeat(1 + d(6))}` : 'go on');
    if (more && !d(14)) { put({ type: 'user', message: { role: 'user', content: '<bash-input>ls</bash-input>' } }); put({ type: 'user', message: { role: 'user', content: '<bash-stdout>a b</bash-stdout><bash-stderr></bash-stderr>' } }); }
    if (more && !d(14)) put({ type: 'user', promptSource: 'sdk', message: { role: 'user', content: [text(`look ${t}`), { type: 'image', source: { type: 'base64', media_type: 'image/png', data: `iVBORw0KGgo${'A'.repeat(900 + d(50))}` } }] } });
    if (more && says.length > 4 && !d(20)) { const was = says[d(says.length)], other = structuredClone(was); other.message.content = `other words ${d(3)}`; raw(other); }
    for (let k = 1 + d(5); k > 0; k--) {
      const mid = `msg_${seed}_${++mids}`; if (!d(3)) said(mid, { type: 'thinking', thinking: `let me see ${mids}`, signature: 'c2ln' });
      for (let i = 1 + d(3); i > 0; i--) said(mid, text(d(6) ? `answer ${t}.${mids}.${i} ${'word '.repeat(d(30))}` : 'Done.'));
      for (let i = d(3); i > 0; i--) { const tid = `toolu_${seed}_${++calls}`, long = !d(9); said(mid, { type: 'tool_use', id: tid, name: ['Bash', 'Read', 'Edit'][d(3)], input: { command: `run ${calls}`, file_path: `/w/f${calls}`, ...(long ? { old_string: 'x'.repeat(3000), new_string: 'y' } : {}) } }); if (d(12)) result(tid, d(3) ? `ok ${calls}` : 'z'.repeat(4000), !d(7)); else open.push(tid); }
      if (open.length && !d(4)) result(open.shift(), 'at last');
      if (!d(9)) put({ type: 'attachment', attachment: { type: 'queued_command', prompt: `meanwhile ${mids}` } });
      if (!d(9)) put({ type: 'attachment', attachment: { type: 'hook_success', hookName: 'PostToolUse:Bash', hookEvent: 'PostToolUse', content: `hook ${mids}`, stdout: `hook ${mids}`, stderr: '', exitCode: 0, command: 'h' } });
    }
    if (!more) continue;
    if (!d(14)) { const mid = `msg_${seed}_${++mids}`, tid = `toolu_${seed}_${++calls}`; said(mid, { type: 'tool_use', id: tid, name: 'Bash', input: { command: 'make all', description: 'build', run_in_background: true } }); result(tid, `Command running in background with ID: b${seed}x${calls}`); jobs.push([tid, `b${seed}x${calls}`]); }
    if (jobs.length && !d(9)) { const [tid, task] = jobs.shift(); raw({ type: 'queue-operation', operation: 'enqueue', timestamp: iso(), sessionId: CONV, content: `<task-notification>\n<task-id>${task}</task-id>\n<tool-use-id>${tid}</tool-use-id>\n<status>completed</status>\n<summary>Background command "build" completed (exit code 0)</summary>\n</task-notification>` }); }
    if (!d(12)) put({ type: 'user', message: { role: 'user', content: [text('[Request interrupted by user]')] } });
    if (!d(18)) raw({ type: 'system', subtype: 'informational', level: 'info', content: `a notice with no id ${t}`, timestamp: iso() });
    if (says.length > 3 && !d(16)) {   // a rewind, some of the person's messages back: a row of its own, and at times the program takes it back with the next one
      const back = says[says.length - 1 - d(Math.min(says.length - 1, 30))], leaf = back.parentUuid; raw({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: CONV, leafUuid: leaf, rewound: true, cutUuid: back.uuid });
      if (!d(4)) raw({ type: 'last-prompt', lastPrompt: 'x', explicit: true, sessionId: CONV, leafUuid: prev }); else prev = leaf;
    }
    if (t > 3 && !d(12)) { said(`msg_${seed}_${++mids}`, text(`said before the stretch ${mids}`)); const from = Math.max(0, recs.length - 20 - d(20)); for (const r of recs.slice(from, from + 5 + d(8))) raw(structuredClone(r)); said(`msg_${seed}_${++mids}`, text(`and behind it ${mids}`)); }   // a stretch written once more between two answers
    if (t > 3 && !d(12)) said(`msg_${seed}_${1 + d(mids)}`, text(`more under an old name ${t}`));
    const answers = recs.filter((r) => r.type === 'assistant').slice(-60 * (1 + 6 * d(2))); if (answers.length && !d(20)) { const a = answers[d(answers.length)]; raw({ type: 'tombstone', message: { type: 'assistant', uuid: a.uuid, message: { id: a.message.id } }, uuid: id(++n), timestamp: iso(), sessionId: CONV }); }
    if (t > 4 && !d(25)) {   // a compaction: the boundary, its summary, and at times the last records written once more
      const b = put({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', compactMetadata: { trigger: 'auto', preTokens: 1000, ...[{}, { preservedMessages: { uuids: says.slice(-3).map((r) => r.uuid) } }, { preservedSegment: { headUuid: says[Math.max(0, says.length - 4)].uuid, tailUuid: prev } }][d(3)] } }); b.logicalParentUuid = b.parentUuid; b.parentUuid = null; put({ type: 'user', isCompactSummary: true, isVisibleInTranscriptOnly: true, message: { role: 'user', content: `This session is being continued. Summary ${t}.` } });
      if (d(2)) { const last = recs.slice(-60, -2).filter((r) => r.type === 'user' || r.type === 'assistant' || !r.uuid), from = d(Math.max(1, last.length)); for (const r of last.slice(from)) raw(structuredClone(r)); const tip = last.slice(from).filter((r) => r.uuid).pop(); if (tip) prev = tip.uuid; }
    }
  }
  return recs;
}
