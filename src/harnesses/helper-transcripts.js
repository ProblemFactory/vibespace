'use strict';
// THE HELPER DOOR `helperTranscriptsOf(record, ctx) → [{file, via}]`, or a promise of it (lane artifacts-handover): a parent record that ENDS
// a helper names the helper's own transcript, so the artifact registry reads its write records through the SAME hook
// (`artifactsOf`) and witnesses them as the PARENT's rows with `via: {kind: 'subagent', name}` (src/artifacts.js). The
// live stream carries a Task's tool_use + its result; the subagent's Write lives in its sidechain file
// (<projects>/<project>/<sid>/subagents/agent-<id>.jsonl, linked by agent-<id>.meta.json's `toolUseId`; a workflow run's
// agents under subagents/workflows/<wf>/ — the usage walker's 2.265.0 walk is the precedent for FINDING them).
//   · a tool_result carrying `agentId` (toolUseResult / tool_use_result — a Task / Agent call ended, or launched in the
//     background) whose tool_use_id an agent's meta names; every other tool's result is answered [] without a disk read
//   · a task-notification user record naming that tool-use id (a background agent / a workflow run ended)
//   · a tool_result saying "Run ID: wf_…" REMEMBERS the run under its tool-use id (ctx.runs) — its notification reads
//     every agent of the run
// `ctx` = {sessionId, cwd, home, runs: Map, sides, looked, before}; this machine's disk only (a remote conversation's sidechains are not
// fetched — none is read). A record that ends nothing ⇒ [] at once, no disk asked. Never throws. The transcripts are read by the artifact
// registry OFF the hub's loop (B-299b: the transcript pool's pager — src/server/artifact-registry.js helperFileOps), never here.
// THE LOOK FOR THEM IS OFF THE LOOP TOO (B-54e3, 主开发 r15710): which agent a tool-use id names stands in the side files of the whole
// subagents folder, so a helper's end listed that folder and read every side file in it — on the hub's loop, once a helper, a history
// open once for EVERY helper it names. A record that ends a helper is answered now by a PROMISE of the list (it never rejects); what the
// record itself says (the run a notification ends) is taken in the call. ONE CALL ON THE DISK AT A TIME: a disk that stands holds one of
// the hub's disk threads, never all of them. The caller's three helps, none needed for the answer:
//   sides   Map kept for the conversation: a side file already read costs one stat while its size and time stand
//   looked  Map of ONE walk over records that are all past (a history open): a folder is listed once for the whole walk
//   before  a promise: the look starts once it has settled (the caller's looks go one after another)
const fs = require('fs');
const path = require('path');

const RUN_ID = /Run ID: (wf_[\w-]+)/;
const NOTE_TUID = /<tool-use-id>([\s\S]*?)<\/tool-use-id>/;
const SID = /^[0-9a-f-]{36}$/i;
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && typeof x.text === 'string' ? x.text : '')).join('\n') : '');
const projDirOf = (cwd) => String(cwd || '').replace(/[^a-zA-Z0-9]/g, '-');
const isThere = (p) => fs.promises.access(p).then(() => true, () => false);

/** The conversation's subagents dir (the cwd's project dir first, then any project dir holding the session) → the path | null. */
async function subagentsDir(ctx) {
  const sid = String((ctx && ctx.sessionId) || '');
  if (!SID.test(sid)) return null;
  const projects = path.join((ctx && ctx.home) || require('os').homedir(), '.claude', 'projects');
  const first = path.join(projects, projDirOf(ctx.cwd), sid, 'subagents');
  if (ctx.cwd && await isThere(first)) return first;
  let dirs = [];
  try { dirs = await fs.promises.readdir(projects); } catch { }
  for (const d of dirs) { const p = path.join(projects, d, sid, 'subagents'); if (await isThere(p)) return p; }
  return null;
}
const nameOf = (meta) => String((meta && (meta.description || meta.agentType)) || 'subagent');
/** What an agent's side file says of it → {toolUseId, name}; read anew when its size or its time moved, or when it was not whole. */
async function sideOf(f, sides) {
  let st = null, meta = null;
  try { st = await fs.promises.stat(f); } catch { return { toolUseId: null, name: nameOf(null) }; }
  const kept = sides && sides.get(f);
  if (kept && kept.mtimeMs === st.mtimeMs && kept.size === st.size) return kept;
  try { meta = JSON.parse(await fs.promises.readFile(f, 'utf8')); } catch { }
  const side = { mtimeMs: st.mtimeMs, size: st.size, toolUseId: (meta && meta.toolUseId) || null, name: nameOf(meta) };
  if (sides && meta) sides.set(f, side);
  return side;
}
/** The agents of a dir: [{file, toolUseId, name}] (agent-<id>.jsonl beside agent-<id>.meta.json); `sides` keeps what the folder still holds. */
async function agentsIn(dir, sides = null) {
  let names = [];
  try { names = await fs.promises.readdir(dir); } catch { return []; }
  const out = [], here = new Set();
  for (const n of names) {
    if (!/^agent-[\w-]+\.jsonl$/.test(n)) continue;
    const f = path.join(dir, n.replace(/\.jsonl$/, '.meta.json')), { toolUseId, name } = await sideOf(f, sides);
    here.add(f); out.push({ file: path.join(dir, n), toolUseId, name });
  }
  if (sides) for (const f of [...sides.keys()]) if (!here.has(f)) sides.delete(f);
  return out;
}
/** THE LOOK: the transcripts of the agents these tool-use ids name, and of the runs they end → [{file, via}] in the order they ended. */
async function look(ends, ctx) {
  if (ctx.before) await ctx.before;
  const once = (key, fn) => { if (!ctx.looked) return fn(); if (!ctx.looked.has(key)) ctx.looked.set(key, fn()); return ctx.looked.get(key); };
  const dir = await once(`${ctx.sessionId}\n${ctx.cwd || ''}`, () => subagentsDir(ctx));
  if (!dir) return [];
  const agents = await once(dir, () => agentsIn(dir, ctx.sides || null)), out = [];
  for (const { tuid, wf } of ends) {
    for (const a of agents) if (a.toolUseId === tuid) out.push({ file: a.file, via: { kind: 'subagent', name: a.name } });
    const run = wf ? path.join(dir, 'workflows', wf) : null;
    if (run) for (const a of await once(run, () => agentsIn(run))) out.push({ file: a.file, via: { kind: 'subagent', name: a.name, wf } });
  }
  return out;
}

function claude(record, ctx = {}) {
  const r = record || {};
  if (r.type !== 'user' || !r.message) return [];
  const content = r.message.content;
  const ended = []; // tool-use ids this record ends
  let note = false;
  const res = r.toolUseResult || r.tool_use_result; // the transcript's / the stream's spelling — a Task / Agent result carries `agentId`
  const isAgentResult = !!(res && typeof res === 'object' && typeof res.agentId === 'string' && res.agentId);
  if (Array.isArray(content)) {
    for (const b of content) {
      if (!b || b.type !== 'tool_result' || typeof b.tool_use_id !== 'string') continue;
      const m = RUN_ID.exec(textOf(b.content));
      if (m && ctx.runs) { ctx.runs.set(b.tool_use_id, m[1]); continue; } // a workflow LAUNCH: its agents end at the notification
      if (isAgentResult) ended.push(b.tool_use_id); // any other tool's result never touches the disk
    }
  }
  const t = typeof content === 'string' ? content : '';
  if ((r.origin && r.origin.kind === 'task-notification') || /^\s*<task-notification>/.test(t)) {
    const m = NOTE_TUID.exec(t);
    if (m) { ended.push(m[1].trim()); note = true; }
  }
  if (!ended.length) return [];
  const sid = r.sessionId || r.session_id || ctx.sessionId;
  const ends = ended.map((tuid) => { const wf = note && ctx.runs ? ctx.runs.get(tuid) : null; return { tuid, wf: wf && /^wf_[\w-]+$/.test(wf) ? wf : null }; });
  return look(ends, { ...ctx, sessionId: sid }).catch(() => []);
}
module.exports = { claude, subagentsDir };
