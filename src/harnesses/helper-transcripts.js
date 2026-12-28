'use strict';
// THE HELPER DOOR `helperTranscriptsOf(record, ctx) → [{file, via}]`, or a promise of it (lane artifacts-handover): a parent record that ENDS
// a helper names the helper's own transcript, so the artifact registry reads its write records through the SAME hook
// (`artifactsOf`) and witnesses them as the PARENT's rows with `via: {kind: 'subagent', name}` (src/artifacts.js). The
// live stream carries a Task's tool_use + its result; the subagent's Write lives in its sidechain file
// (<projects>/<project>/<sid>/subagents/agent-<id>.jsonl, linked by agent-<id>.meta.json's `toolUseId`; a workflow run's
// agents under subagents/workflows/<wf>/ — the usage walker's 2.265.0 walk is the precedent for FINDING them).
//   · a tool_result carrying `agentId` (toolUseResult / tool_use_result — a Task / Agent call ended, or launched in the
//     background) whose tool_use_id an agent's meta names; every other tool's result is answered [] without a disk read
//   · a task-notification user record naming that tool-use id, with a status (a background agent / a workflow run ended; with none it is news of one that goes on)
//   · a tool_result saying "Run ID: wf_…" REMEMBERS the run under its tool-use id (ctx.runs) — its notification reads
//     every agent of the run
// `ctx` = {sessionId, began, cwd, home, runs: Map, call, looked, before, kept}; this machine's disk only (a remote conversation's sidechains are not
// fetched — none is read). A record that ends nothing ⇒ [] at once, no disk asked. Never throws. The transcripts are read by the artifact
// registry OFF the hub's loop (B-299b: the transcript pool's pager — src/server/artifact-registry.js helperFileOps), never here.
// THE LOOK FOR THEM IS OFF THE LOOP TOO (B-54e3, 主开发 r15710): which agent a tool-use id names stands in the side files of the whole
// subagents folder, so a helper's end listed that folder and read every side file in it — on the hub's loop, once a helper, a history
// open once for EVERY helper it names. A record that ends a helper is answered now by a PROMISE of the list (it never rejects); what the
// record itself says (the run a notification ends) is taken in the call. The caller's three helps, none needed for the answer:
//   call    the turn every call on the disk goes through, one at a time in the whole hub (the registry's oneHelperCall): the folders of all
//           conversations lie under the one home, so a disk that stands holds ONE of the hub's 32 disk threads, whatever asks
//   looked  Map of ONE walk over records that are all past (a history open): a folder is listed once for the whole walk
//   before  a promise: the look starts once it has settled (the caller's looks go one after another)
// `kept: true` asks no disk and answers a LIST at once: the transcripts as the last look of the folder had them (a history open's bound is over)
// WHAT A LOOK LEARNED STAYS (主开发 r15894), a folder at a time (`FOLDERS`): a look begun from nothing at every history open passed the
// open's bound again and again on a slow disk, and the helpers' rows never came. A side file already read costs one stat while its size and
// time stand. A HISTORY OPEN joins the look under way, and takes the last list while the folder's own date stands (a name that comes or goes
// moves it; a side file rewritten in place is seen by the next live end's look): it asks again only the side files that list was not sure of
// (one a killed process left half written stays so for good). A LIVE end always lists the folder anew: its agent may be younger than the look
// under way.
const fs = require('fs');
const path = require('path');
const { noticeOf } = require('../conversation-facts.js');   // PURE: the one reading of a task's notice

const RUN_ID = /Run ID: (wf_[\w-]+)/;
const SID = /^[0-9a-f-]{36}$/i;
const textOf = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => (x && typeof x.text === 'string' ? x.text : '')).join('\n') : '');
const projDirOf = (cwd) => String(cwd || '').replace(/[^a-zA-Z0-9]/g, '-');
const straight = (fn) => fn();   // a caller that gives no turn
const isThere = (p, call) => call(() => fs.promises.access(p)).then(() => true, () => false);

const SIDES_MAX = 20000, FOLDERS_MAX = 200;   // side files kept in all, folders kept in all, judged when a folder is asked: the one asked last goes last
const YOUNG_MS = 2000;                        // a listing begun this soon after the folder's date, or after that date was first seen (a file server's clock may run ahead), may lack a name of the same tick
/** a folder → {sides: Map side file → what it says, list: its agents as the last look had them, at: the folder's date then, first: when that
 *  date was first seen, still: the listing began long enough after it, nth: looks begun, from: the one the list is of, out: the look under way} */
const FOLDERS = new Map();
function keptOf(dir) {
  const F = FOLDERS.get(dir) || { sides: new Map(), list: null, at: null, first: null, still: false, nth: 0, from: 0, out: null };
  FOLDERS.delete(dir); FOLDERS.set(dir, F);
  let n = 0;
  for (const x of FOLDERS.values()) n += x.sides.size;
  for (const [d, x] of FOLDERS) { if (x === F || (n <= SIDES_MAX && FOLDERS.size <= FOLDERS_MAX)) break; FOLDERS.delete(d); n -= x.sides.size; }
  return F;
}

/** Where a conversation's subagents dir would stand: {sid, projects, first: under the cwd's project dir, known: where it was found before} | null; no disk. */
function placesOf(ctx) {
  const sid = String((ctx && ctx.sessionId) || '');
  if (!SID.test(sid)) return null;
  const projects = path.join((ctx && ctx.home) || require('os').homedir(), '.claude', 'projects');
  const first = ctx.cwd ? path.join(projects, projDirOf(ctx.cwd), sid, 'subagents') : null;
  return { sid, projects, first, known: [...FOLDERS.keys()].find((d) => d.startsWith(projects + path.sep) && d.endsWith(path.join(path.sep, sid, 'subagents'))) || null };
}
/** The conversation's subagents dir (the cwd's project dir first, then the one found before, then any project dir holding the session) → the path | null. */
async function subagentsDir(ctx, call = straight) {
  const at = placesOf(ctx);
  if (!at) return null;
  const { sid, projects, first, known } = at;
  if (first && await isThere(first, call)) return first;
  if (known && await isThere(known, call)) return known;
  let dirs = [];
  try { dirs = await call(() => fs.promises.readdir(projects)); } catch { }
  for (const d of dirs) { const p = path.join(projects, d, sid, 'subagents'); if (await isThere(p, call)) return p; }
  return null;
}
const nameOf = (meta) => String((meta && (meta.description || meta.agentType)) || 'subagent');
/** What an agent's side file says of it → {toolUseId, name, sure}; read anew when its size or its time moved, or when it was not whole. `sure`: read whole, or not there (the folder's date moves when it comes). */
async function sideOf(f, sides, call) {
  let st = null, meta = null;
  try { st = await call(() => fs.promises.stat(f)); } catch (e) { return { toolUseId: null, name: nameOf(null), sure: !!e && e.code === 'ENOENT' }; }
  const kept = sides.get(f);
  if (kept && kept.mtimeMs === st.mtimeMs && kept.size === st.size) return kept;
  try { meta = JSON.parse(await call(() => fs.promises.readFile(f, 'utf8'))); } catch { }
  const side = { mtimeMs: st.mtimeMs, size: st.size, toolUseId: (meta && meta.toolUseId) || null, name: nameOf(meta), sure: !!meta };
  if (meta) sides.set(f, side);
  return side;
}
/** The agents of a dir, asked of the disk: [{file, toolUseId, name, sure}] (agent-<id>.jsonl beside agent-<id>.meta.json). Each side file is
 *  kept as it is read (`F.sides`, as many as the folder holds), the list with the folder's date once the look has ended. `past` (a history
 *  open): what the last list was sure of stands while that date does. */
async function agentsIn(dir, F, past, call) {
  const began = Date.now(), nth = ++F.nth;
  let names = [], at = null;
  try { at = (await call(() => fs.promises.stat(dir))).mtimeMs; } catch { return []; }
  const known = past && F.list && F.at === at ? F.list : null, listed = !!known && F.still, first = F.at === at ? F.first : began;
  if (listed && known.every((a) => a.sure)) return known;
  if (listed) names = known.map((a) => path.basename(a.file)); else try { names = await call(() => fs.promises.readdir(dir)); } catch { return []; }
  const had = new Map((known || []).map((a) => [a.file, a])), out = [], here = new Set();
  for (const n of names) {
    if (!/^agent-[\w-]+\.jsonl$/.test(n)) continue;
    const file = path.join(dir, n), f = file.replace(/\.jsonl$/, '.meta.json'), was = had.get(file);
    here.add(f);
    if (was && was.sure) { out.push(was); continue; }
    const { toolUseId, name, sure } = await sideOf(f, F.sides, call);
    out.push({ file, toolUseId, name, sure });
  }
  if (nth < F.from) return out;   // a look begun after this one (a live end's) has ended before it: what that one saw stands
  for (const f of [...F.sides.keys()]) if (!here.has(f)) F.sides.delete(f);
  F.from = nth; F.at = at; F.first = first; F.still = listed || began - Math.min(at, first) >= YOUNG_MS; F.list = out;
  return out;
}
/** …with what the looks before learned. `past`: the asker is a history open. Never rejects. */
async function agentsOf(dir, past, call) {
  const F = keptOf(dir);
  while (past && F.out) await F.out;   // joined, never begun again beside it; one that failed left nothing: the first of its askers looks, the others join that
  const mine = F.out = agentsIn(dir, F, past, call);
  try { return await mine; } finally { if (F.out === mine) F.out = null; }
}
const viaOf = (agents, wf = null) => agents.map((a) => ({ file: a.file, via: { kind: 'subagent', name: a.name, ...(wf ? { wf } : {}) } }));
/** THE LOOK: the transcripts of the agents these tool-use ids name, and of the runs they end → [{file, via}] in the order they ended. */
async function look(ends, ctx) {
  if (ctx.before) await ctx.before;
  const call = ctx.call || straight, past = !!ctx.looked;
  const once = (key, fn) => { if (!ctx.looked) return fn(); if (!ctx.looked.has(key)) ctx.looked.set(key, fn()); return ctx.looked.get(key); };
  const dir = await once(`${ctx.sessionId}\n${ctx.cwd || ''}`, () => subagentsDir(ctx, call));
  if (!dir) return [];
  const agents = await once(dir, () => agentsOf(dir, past, call)), out = [];
  for (const { tuid, wf } of ends) {
    out.push(...viaOf(agents.filter((a) => a.toolUseId === tuid)));
    const run = wf ? path.join(dir, 'workflows', wf) : null;
    if (run) out.push(...viaOf(await once(run, () => agentsOf(run, past, call)), wf));
  }
  return out;
}
/** The same answer from the lists the looks before left, at once and without the disk (`ctx.kept`): [] where there is none. */
function keptLook(ends, ctx) {
  const at = placesOf(ctx), dir = at && (FOLDERS.has(at.first) ? at.first : at.known), listOf = (d) => (FOLDERS.get(d) || {}).list || [];
  return dir ? ends.flatMap(({ tuid, wf }) => [...viaOf(listOf(dir).filter((a) => a.toolUseId === tuid)), ...(wf ? viaOf(listOf(path.join(dir, 'workflows', wf)), wf) : [])]) : [];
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
    const { call, status } = noticeOf(t);
    if (call && status) { ended.push(call); note = true; }
  }
  if (!ended.length) return [];
  const under = (tuid) => (ctx.began && ctx.began(tuid)) || r.sessionId || r.session_id || ctx.sessionId;   // (row B-8656: one that ran on past a clear has its file under the conversation it began in)
  const ends = ended.map((tuid) => { const wf = note && ctx.runs ? ctx.runs.get(tuid) : null; return { tuid, wf: wf && /^wf_[\w-]+$/.test(wf) ? wf : null }; });
  const each = (fn) => [...new Set(ended.map(under))].map((sid) => fn(ends.filter((e) => under(e.tuid) === sid), { ...ctx, sessionId: sid }));
  if (ctx.kept) return each(keptLook).flat();
  return Promise.all(each(look)).then((all) => all.flat(), () => []);
}
/** WHAT OF A RECORD THIS DOOR ASKS → a record of its own, small, of which the door answers the same; null: it neither ends a helper nor starts a run, so nobody need ask. PURE. The hub's reader walks a whole file and hands the hub
 *  these alone (src/walk-made.js), for the door looks into folders */
claude.partOf = (record) => {
  const r = record || {};
  if (r.type !== 'user' || !r.message) return null;
  const c = r.message.content, res = r.toolUseResult || r.tool_use_result, agent = res && typeof res === 'object' && typeof res.agentId === 'string' && res.agentId ? res.agentId : null;
  const own = { type: 'user', timestamp: r.timestamp, sessionId: r.sessionId || r.session_id };
  if (Array.isArray(c)) {
    const blocks = [];
    for (const b of c) if (b && b.type === 'tool_result' && typeof b.tool_use_id === 'string') { const m = RUN_ID.exec(textOf(b.content)); if (m || agent) blocks.push({ type: 'tool_result', tool_use_id: b.tool_use_id, content: m ? m[0] : '' }); }
    return blocks.length ? { ...own, ...(agent ? { toolUseResult: { agentId: agent } } : {}), message: { content: blocks } } : null;
  }
  const t = typeof c === 'string' ? c : '';
  if (!(r.origin && r.origin.kind === 'task-notification') && !/^\s*<task-notification>/.test(t)) return null;
  const { call, status } = noticeOf(t);
  return call && status ? { ...own, message: { content: `<task-notification>\n<tool-use-id>${call}</tool-use-id>\n<status>${status}</status>\n</task-notification>` } } : null;
};
/** tests only: what is kept → [{dir, sides, listed}], the folder asked last at the end */
const _keptForTest = () => [...FOLDERS].map(([dir, F]) => ({ dir, sides: F.sides.size, listed: !!F.list }));
module.exports = { claude, subagentsDir, _keptForTest };
