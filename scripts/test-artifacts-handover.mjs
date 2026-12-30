#!/usr/bin/env node
// A HELPER'S DELIVERABLE REACHES THE USER THROUGH THE AGENT THE USER TALKS TO (lane artifacts-handover; owner 2026-10-06
// "一个 helper agent 做的 design 或者 artifact，能不能转移给上游主 agent 展示给用户"). ① a Task subagent's Write (its sidechain
// transcript, beside the parent's) is the PARENT's row with via.subagent — live at the Task result, the rebuild's parity, a
// streamed sidechain record never births a via-less row, a background agent read at launch AND end counts once, a workflow
// run's agent the same; ② the hand-over over the REAL registry + the REAL msg-acl: reachable ⇒ the receiver's rows + card
// (via.handover) + the helper's handedTo; a design re-registers under the receiver and opens; a stranger / a path the
// helper does not own / 21 items / another machine ⇒ refused by name; ③ the words; ④ patched-copy controls; ⑤ B-299b: the helper
// transcripts are read OFF the hub's loop (the transcript pool's pager) — the release's rows under 8 MB, no main-thread read, a longer
// helper's shape, the chat window's «tail-only display» line never said for a helper, no pool ⇒ no rows, said once; ⑥ B-54e3: WHERE a
// helper's transcript is, is looked up off the loop too — a listing of the subagents folder and its side files, each read once; a history
// open lists it once for all the helpers it names, inside its bound; a disk that stands holds neither the loop nor the open; what a look
// learned stays for the next open (one late at two opens in a row, joined while it is under way) and at the bound; one call at a time in the hub; ⑦ row B-512b: THE LIST THE HUB KEEPS WAITS FOR NONE OF IT, and learns the files behind its
// answer (so ① to ⑥ judge the road that waits, a View History's, with the harness's word taken away).
// Fixtures are invented (a scratch HOME). Run: node scripts/test-artifacts-handover.mjs
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { scratch, anchored } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const HOME = scratch('artifacts-handover-home');
process.env.HOME = HOME; // the sidechains live under THIS home's ~/.claude/projects (os.homedir reads $HOME)
const AF = require(path.join(REPO, 'src/artifacts.js'));
const N = require(path.join(REPO, 'src/normalizers.js'));
const REG = require(path.join(REPO, 'src/server/artifact-registry.js'));
const ACL = require(path.join(REPO, 'src/msg-acl.js'));
const HT = require(path.join(REPO, 'src/harnesses/helper-transcripts.js'));
const C = require(path.join(REPO, 'src/adapters/codex.js'));
// a page of ONE file's paged read can be held on its way to the reader (`pageHeld`): laid before the pool is made, for the pool's door keeps the call it finds
const POOL = require(path.join(REPO, 'src/safe-fs.js')).SafeFs.prototype, poolCall = POOL.call; let pageHeld = null;
POOL.call = function (op, p, ...a) { const h = pageHeld; if (!h || op !== 'boundedParsedPage' || !p || p.fp !== h.fp || !(p.start >= h.from)) return poolCall.call(this, op, p, ...a); h.came(); return h.free.then(() => poolCall.call(this, op, p, ...a)); };
const M = mutantCopies('artifacts-handover', REPO), CLAUDE = require(path.join(REPO, 'src/harnesses')).harnessOf('claude'), WORD = CLAUDE.helperFilesBehind;
CLAUDE.helperFilesBehind = null;   // ⑦ gives it back
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quiet = { log() {}, warn() {} };
// every call this thread makes on `dir` or under it while `run` runs, by name and path: `sync` = the loop stood still for it, `prom` = it did not
const spied = async (dir, run) => {
  const sync = [], prom = [], undo = [];
  const lay = (obj, k, into) => { const real = obj[k]; obj[k] = function (p0, ...a) { if (typeof p0 === 'string' && (p0 === dir || p0.startsWith(dir + path.sep))) into.push(`${k} ${path.relative(dir, p0) || '.'}`); return real.call(this, p0, ...a); }; undo.push(() => { obj[k] = real; }); };
  for (const k of Object.keys(fs)) if (/Sync$/.test(k) && typeof fs[k] === 'function') lay(fs, k, sync);
  for (const k of Object.keys(fs.promises)) if (typeof fs.promises[k] === 'function') lay(fs.promises, k, prom);
  try { const out = await run(); return { out, sync, prom }; } finally { for (const u of undo) u(); }
};

// ── the fixture: a parent transcript + its subagents (the CLI's own layout and record shapes) ──
const CWD = '/opt/demo/proj', SID = '7c0e0b8e-1111-4222-8333-944455556666';
const T = (s) => new Date(Date.UTC(2026, 9, 6, 8, 0, s)).toISOString();
const SUB = path.join(HOME, '.claude/projects', CWD.replace(/[^a-zA-Z0-9]/g, '-'), SID, 'subagents');
fs.mkdirSync(path.join(SUB, 'workflows', 'wf_demo1'), { recursive: true });
const jsonl = (f, recs) => fs.writeFileSync(f, recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
const use = (id, name, input, s) => ({ type: 'assistant', uuid: 'u' + id, timestamp: T(s), cwd: CWD, sessionId: SID, message: { id: 'm' + id, role: 'assistant', content: [{ type: 'tool_use', id, name, input }] } });
const side = (agentId, id, name, input, s) => ({ ...use(id, name, input, s), isSidechain: true, agentId });
const res = (id, s, text = 'done', extra = {}) => ({ type: 'user', uuid: 'r' + id, timestamp: T(s), cwd: CWD, sessionId: SID, ...extra, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text }] }] } });
const note = (tuid, s) => ({ type: 'user', uuid: 'n' + tuid, timestamp: T(s), cwd: CWD, sessionId: SID, origin: { kind: 'task-notification' }, message: { role: 'user', content: `<task-notification>\n<task-id>bg1</task-id>\n<tool-use-id>${tuid}</tool-use-id>\n<status>completed</status>\n</task-notification>` } });
const agent = (dir, id, meta, recs) => { jsonl(path.join(dir, `agent-${id}.jsonl`), recs); fs.writeFileSync(path.join(dir, `agent-${id}.meta.json`), JSON.stringify(meta)); };
const BRIEF = CWD + '/docs/brief.md';
agent(SUB, 'a01', { agentType: 'general-purpose', description: 'Draft the brief', toolUseId: 'toolu_T1' }, [
  side('a01', 'toolu_S1', 'Write', { file_path: BRIEF, content: '# Brief\n' }, 3), side('a01', 'toolu_S2', 'Edit', { file_path: BRIEF, old_string: 'Brief', new_string: 'The brief' }, 4),
  side('a01', 'toolu_S3', 'Write', { file_path: CWD + '/tmp/scratch.py', content: 'x=1' }, 5)]);
const TASK = [use('toolu_T1', 'Agent', { description: 'Draft the brief', prompt: 'write it', subagent_type: 'general-purpose' }, 1), res('toolu_T1', 9, 'the brief is written', { toolUseResult: { status: 'completed', agentId: 'a01' } })];
const mk = (id, extra = {}) => ({ backend: 'claude', cwd: CWD, host: '', sockName: null, claudeSessionId: SID, name: id, _historyLoaded: true, _normalizer: N.createMessageManager('claude', id), ...extra });
const cards = (s) => s._normalizer.messages.filter((m) => m.noticeKind === 'artifact').map((m) => m.content[0]);
const shape = (rows) => Object.values(rows || {}).map((r) => `${r.path}|${r.kind}|w${r.writes}e${r.edits}|${r.via ? r.via.kind + ':' + r.via.name : '-'}`).sort().join(' ');

console.log('① a Task subagent\'s writes are the PARENT\'s rows (via.subagent) — live at the Task result, the rebuild the same');
{
  const live = mk('L1');
  REG.configure({ activeSessions: () => new Map([['L1', live]]), log: quiet });
  REG.observe(live, TASK[0]);
  ok(!Object.keys(live._artifacts || {}).length, 'the Task\'s tool_use alone births nothing (its sidechain has not ended)');
  REG.observe(live, TASK[1]); REG.observe(live, TASK[1]); // the parse + the device feed
  await REG.helperSettled(live); // B-299b: the helper's rows land when its read off the loop has
  const row = (live._artifacts || {})[':' + BRIEF];
  ok(gateOf(row) && gateOf(row.via) && row.via.kind === 'subagent' && row.via.name === 'Draft the brief' && row.writes === 1 && row.edits === 1, 'the sidechain\'s Write + Edit ⇒ ONE parent row, via {subagent, "Draft the brief"}, counted once though the result was fed twice', row);
  const c = cards(live).find((b) => b.path === BRIEF);
  ok(gateOf(c) && gateOf(c.via) && c.via.name === 'Draft the brief' && AF.cardFacts(c).via.kind === 'subagent', 'the parent\'s chat gets the card at the Task result (its block carries via)', c);
  ok(gateOf(live._artifacts[':' + CWD + '/tmp/scratch.py']) && !cards(live).some((b) => b.path.endsWith('.py')), 'the sidechain\'s code file is a row behind the chip\'s Code fold, never a card (the parent\'s rule)');
  const rb = mk('R1', { _normalizer: null, _artifacts: null });
  await N.rebuildHistory(rb, 'R1', TASK);
  ok(shape(rb._artifacts) === shape(live._artifacts), 'REPLAY PARITY: the rebuild over the parent transcript derives the same rows', { live: shape(live._artifacts), rebuild: shape(rb._artifacts) });
  const msgs = rb._normalizer.messages, ci = msgs.findIndex((m) => m.noticeKind === 'artifact' && m.content[0].path === BRIEF);
  ok(ci > 0 && verdictOf(msgs.slice(0, ci).some((m) => JSON.stringify(m).includes('the brief is written'))), 'the rebuilt card sits AFTER the Task\'s result (where the live one was born)', ci);
  const streamed = mk('L2');
  REG.configure({ activeSessions: () => new Map([['L2', streamed]]), log: quiet });
  ok(REG.observe(streamed, { ...side('a01', 'toolu_S1', 'Write', { file_path: BRIEF, content: 'x' }, 3), parent_tool_use_id: 'toolu_T1' }) === 0 && !Object.keys(streamed._artifacts || {}).length,
    'a STREAMED sidechain record (parent_tool_use_id) births no via-less row — the helper door owns it');
}
{
  const bg = mk('L3');
  REG.configure({ activeSessions: () => new Map([['L3', bg]]), log: quiet });
  agent(SUB, 'a02', { agentType: 'general-purpose', description: 'Background notes', toolUseId: 'toolu_T2' }, [side('a02', 'toolu_B1', 'Write', { file_path: CWD + '/notes.md', content: 'n' }, 11)]);
  REG.observe(bg, res('toolu_T2', 12, 'Async agent launched successfully.', { toolUseResult: { isAsync: true, status: 'async_launched', agentId: 'a02' } }));
  fs.appendFileSync(path.join(SUB, 'agent-a02.jsonl'), JSON.stringify(side('a02', 'toolu_B2', 'Edit', { file_path: CWD + '/notes.md', old_string: 'n', new_string: 'nn' }, 13)) + '\n');
  REG.observe(bg, note('toolu_T2', 14));
  await REG.helperSettled(bg);
  const r = bg._artifacts[':' + CWD + '/notes.md'];
  ok(gateOf(r) && r.writes === 1 && r.edits === 1 && r.via.name === 'Background notes', 'a background agent: read at its launch AND at its notification — each op counted once', r);
  // a notice with no status (the helper resumed, a check-in) is news of one that goes on: it ended nothing, and no file is looked for
  const end = note('toolu_T2', 14), news = { ...end, message: { ...end.message, content: end.message.content.replace('\n<status>completed</status>', '\n<summary>Agent "Background notes" was resumed</summary>') } }, at2 = { sessionId: SID, cwd: CWD };
  const { claude: anyNote } = M.load('src/harnesses/helper-transcripts.js', anchored(fs.readFileSync(path.join(REPO, 'src/harnesses/helper-transcripts.js'), 'utf8'), 'if (call && status) {', 'if (call) {', 'news ends'), 'news-ends');
  const looked = [await HT.claude(end, at2), HT.claude(news, at2), await anyNote(news, at2)].map((x) => (Array.isArray(x) ? x.map((y) => path.basename(y.file)).join() : 'a look'));
  ok(looked.join(' · ') === 'agent-a02.jsonl ·  · agent-a02.jsonl', 'a notice with no status ends no helper: nothing is read for it; RED (any notice taken as an end, as released) its file is looked for', looked);
  const wf = mk('L4');
  REG.configure({ activeSessions: () => new Map([['L4', wf]]), log: quiet });
  agent(path.join(SUB, 'workflows', 'wf_demo1'), 'w01', { agentType: 'workflow-agent', description: 'review: tables' }, [side('w01', 'toolu_W1', 'Write', { file_path: CWD + '/review.md', content: 'r' }, 21)]);
  REG.observe(wf, res('toolu_WF', 20, 'Workflow launched. Run ID: wf_demo1'));
  await REG.helperSettled(wf);
  ok(!Object.keys(wf._artifacts || {}).length, 'a workflow LAUNCH result reads nothing yet (it remembers the run)');
  REG.observe(wf, note('toolu_WF', 30));
  await REG.helperSettled(wf);
  const w = wf._artifacts[':' + CWD + '/review.md'];
  ok(gateOf(w) && gateOf(w.via) && w.via.name === 'review: tables' && w.via.wf === 'wf_demo1', 'a workflow run\'s agent ⇒ the same rule at the run\'s notification (via names the agent + the run)', w);
  const remote = mk('L5', { host: 'gpu-box' });
  REG.configure({ activeSessions: () => new Map([['L5', remote]]), log: quiet });
  REG.observe(remote, TASK[1]);
  await REG.helperSettled(remote);
  ok(!Object.keys(remote._artifacts || {}).length, 'a remote conversation reads no sidechain (its files are on its machine — none is fetched)');
  const plain = await spied(HOME, () => HT.claude(res('toolu_BASH', 50, 'ls output'), { sessionId: SID, cwd: CWD, runs: new Map() }));
  const ends1 = await spied(HOME, () => HT.claude(TASK[1], { sessionId: SID, cwd: CWD, runs: new Map() }));
  ok(plain.out.length === 0 && plain.sync.length === 0 && plain.prom.length === 0 && ends1.out.length === 1 && ends1.prom.length > 0, 'an ordinary tool\'s result (no agentId) is answered [] without touching the disk; CONTROL a Task\'s result asks it', { plain, ends1 });
  ok(Array.isArray(HT.claude(res('toolu_BASH', 50, 'ls output'), {})) && !Array.isArray(HT.claude(TASK[1], {})), '…and in the call itself: a list, where a record that ends a helper is answered by a promise');
  ok(HT.claude({ type: 'user', message: { content: 'hello' } }, {}).length === 0 && HT.claude(null).length === 0 && HT.claude(TASK[0], {}).length === 0, 'the helper door answers [] for a record that ends nothing');
}

{ // lane artifacts-by-intent r3 (z1): a helper's transcript is an AGENT's — a page link in its Task prompt (the parent's
  // words, read through the helper door) puts the page in front of the person; it is never the person's own paste
  const PG = '/p/pgreferee001';
  agent(SUB, 'a04', { agentType: 'general-purpose', description: 'Check the report', toolUseId: 'toolu_T4' }, [
    { type: 'user', uuid: 'h1', timestamp: T(40), cwd: CWD, sessionId: SID, isSidechain: true, agentId: 'a04', message: { role: 'user', content: `Check the report at ${PG} and list what is missing` } },
    { type: 'assistant', uuid: 'h2', timestamp: T(41), cwd: CWD, sessionId: SID, isSidechain: true, agentId: 'a04', message: { id: 'mh2', role: 'assistant', content: [{ type: 'text', text: 'Two tables are missing.' }] } }]);
  const T4 = [use('toolu_T4', 'Agent', { description: 'Check the report', prompt: `Check the report at ${PG}`, subagent_type: 'general-purpose' }, 39), res('toolu_T4', 42, 'reviewed', { toolUseResult: { status: 'completed', agentId: 'a04' } })];
  const hp = mk('L6');
  REG.configure({ activeSessions: () => new Map([['L6', hp]]), log: quiet });
  for (const r of T4) REG.observe(hp, r);
  await REG.helperSettled(hp);
  const lr = (hp._artifacts || {})[':' + PG];
  ok(gateOf(lr) && gateOf(lr.presented) && lr.by === 'agent' && lr.shown === true && AF.intentOf(lr) === 'foryou' && gateOf(lr.via) && lr.via.kind === 'subagent', 'a page link in a helper\'s Task prompt (its transcript\'s first user record) ⇒ by the agent, shown — «for you», never the person\'s', lr);
  const rb6 = mk('R6', { _normalizer: null, _artifacts: null });
  await N.rebuildHistory(rb6, 'R6', T4);
  const rr = (rb6._artifacts || {})[':' + PG];
  ok(gateOf(rr) && rr.by === 'agent' && AF.intentOf(rr) === 'foryou', 'the rebuild (the same helper door) says the same', rr);
  const hsrc = fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8');
  const STRIP = "    const { by: _who, ...op } = o; // a helper's transcript is an agent's: its Task prompt is the parent's words, never the person's (lane artifacts-by-intent r3)\n    out.push({ ...op, id, via, cwd: cwd || session.cwd || '', ...(at ? { at } : {}) });"; // B-299b: helperTagged
  const MH = hsrc.includes(STRIP) ? M.load('src/server/artifact-registry.js', editAnchor(hsrc, STRIP, "    out.push({ ...o, id, via, cwd: cwd || session.cwd || '', ...(at ? { at } : {}) });", "src/server/artifact-registry.js"), 'helperby') : null;
  const hm = mk('M6');
  if (ok(verdictOf(MH), 'CONTROL needle present: the helper door\'s strip of the reader\'s tag (r3) — a tree without it has nothing to patch')) { // r4: a control that cannot find its anchor says so by name, never «null»
    MH.configure({ activeSessions: () => new Map([['M6', hm]]), log: quiet }); for (const r of T4) MH.observe(hm, r); await MH.helperSettled(hm); REG.configure({ activeSessions: () => new Map([['L6', hp]]), log: quiet });
    const mr = (hm._artifacts || {})[':' + PG];
    ok(gateOf(mr) && mr.by === 'user' && AF.intentOf(mr) === 'made', 'CONTROL the helper door keeping the reader\'s person tag (r2: the record\'s TYPE) ⇒ the helper\'s page reads «made here» — RED', mr);
  }
}

console.log('② the hand-over over the REAL registry + the REAL msg-acl');
const CH = 'c0000001-0000-4000-8000-00000000000h', CR = 'c0000001-0000-4000-8000-00000000000r', CS = 'c0000001-0000-4000-8000-00000000000s', CX = 'c0000001-0000-4000-8000-00000000000x';
const GROUPS = { [CH]: ['g-lanes'], [CR]: ['g-lanes'], [CS]: ['g-other'], [CX]: ['g-lanes'] };
const reachFrom = (from) => (cid) => ACL.canMessage(ACL.levelFor({ cid, groups: GROUPS[cid] || [] }, GROUPS[from] || [], () => 'none'));
const DESIGN = '/opt/demo/helper/designs/doc-ui';
function world(reg = REG) {
  const helper = mk('h', { claudeSessionId: CH, name: 'design desk' });
  const recv = mk('r', { claudeSessionId: CR, name: 'coordinator' });
  const stranger = mk('s', { claudeSessionId: CS, name: 'stranger' });
  const far = mk('x', { claudeSessionId: CX, name: 'far one', host: 'gpu-box' });
  const DE = { calls: [], opened: [], register(a) { this.calls.push(a); return { ok: true, design: { id: 'd1', dir: a.dir, host: a.host, sessionId: a.sessionId, conversationId: a.conversationId, via: a.via } }; }, openOn(s, sid, d) { this.opened.push({ sid, dir: d.dir }); } };
  reg.configure({ activeSessions: () => new Map([['h', helper], ['r', recv], ['s', stranger], ['x', far]]), designs: () => DE, log: quiet });
  reg.observe(helper, use('toolu_H1', 'Write', { file_path: '/opt/demo/helper/report.md', content: '# Report\n' }, 40));
  reg.noteDesign({ id: 'd1', dir: DESIGN, title: 'Doc UI', sessionId: 'h', openedAt: 41 });
  reg.notePage({ id: 'pg7', sessionId: 'h', srcKey: 'local:/opt/demo/helper/site/index.html', srcPath: '/opt/demo/helper/site/index.html', path: '/p/pg7', updatedAt: 42 });
  return { helper, recv, stranger, far, DE };
}
{
  const w = world();
  const r = REG.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CR], items: ['/opt/demo/helper/report.md', DESIGN, '/p/pg7'], reach: reachFrom(CH), at: 50 });
  ok(gateOf(r.ok) && r.handed.length === 3 && !r.refused.length, 'reachable receiver ⇒ 3 items handed (a file, a design folder, a page link)', r);
  const rr = w.recv._artifacts || {};
  const doc = rr[':/opt/demo/helper/report.md'], des = rr[':' + DESIGN], page = Object.values(rr).find((x) => x.url === '/p/pg7');
  ok(gateOf(doc) && doc.kind === 'doc' && doc.via.kind === 'handover' && doc.via.from.cid === CH && doc.via.from.name === 'design desk' && doc.writes === 0, 'the receiver\'s row: same path + kind, via {handover, from: the helper} — a hand-over never counts as a write', doc);
  ok(gateOf(des) && des.kind === 'design' && gateOf(page) && page.kind === 'page' && page.state === 'published', 'the design is a design row, the page a page row (its link + state)', { des, page });
  const rc = cards(w.recv);
  ok(rc.length === 3 && verdictOf(rc.every((b) => b.via && b.via.kind === 'handover')), 'the receiver\'s chat gets one card per item, each saying who handed it over', rc.map((b) => b.name));
  ok(REG.listFor('r').count === 3, 'the receiver\'s Artifacts chip counts them', REG.listFor('r').count);
  ok((w.helper._artifacts[':/opt/demo/helper/report.md'].handedTo || [])[0].cid === CR && (w.helper._artifacts[':/opt/demo/helper/report.md'].handedTo || [])[0].name === 'coordinator', 'the helper\'s own row keeps handedTo {the receiver}', w.helper._artifacts[':/opt/demo/helper/report.md'].handedTo);
  ok(w.DE.calls.length === 1 && w.DE.calls[0].dir === DESIGN && w.DE.calls[0].sessionId === 'r' && w.DE.calls[0].conversationId === CR && w.DE.calls[0].via.cid === CH && w.DE.opened[0].sid === 'r',
    'the design re-registers in the Design window\'s registry under the RECEIVER (via the helper) and its window opens there', w.DE);
  const again = REG.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CR], items: ['/opt/demo/helper/report.md'], reach: reachFrom(CH), at: 60 });
  ok(gateOf(again.ok) && Object.keys(w.recv._artifacts).length === 3 && cards(w.recv).length === 3, 'handing the same file over again patches the receiver\'s row — still one row, one card');
  const st = REG.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CS], items: ['/opt/demo/helper/report.md'], reach: reachFrom(CH), at: 70 });
  ok(!st.ok && st.refused[0].why === 'unreachable' && gateOf(st.refused[0].error.includes(CS)) && !Object.keys(w.stranger._artifacts || {}).length, 'a conversation outside the helper\'s reach ⇒ refused by name, nothing lands', st);
  const no = REG.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CR], items: ['/opt/demo/elsewhere/secret.md'], reach: reachFrom(CH) });
  ok(!no.ok && no.refused[0].why === 'not-yours' && verdictOf(no.refused[0].error.includes('/opt/demo/elsewhere/secret.md')), 'a path the helper does not own ⇒ refused by name', no);
  const many = REG.handover({ from: { cid: CH, session: w.helper }, to: [CR], items: Array.from({ length: 21 }, (_, i) => `/opt/demo/helper/f${i}.md`), reach: reachFrom(CH) });
  ok(!many.ok && many.code === 'too-many' && verdictOf(/21/.test(many.error)), '21 items ⇒ refused (≤ 20 per hand-over)', many);
  const far = REG.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CX], items: ['/opt/demo/helper/report.md'], reach: reachFrom(CH) });
  ok(!far.ok && far.refused[0].why === 'other-machine' && !Object.keys(w.far._artifacts || {}).length, 'a receiver on another machine ⇒ refused by name (files are never copied)', far);
  ok(!REG.handover({ from: { cid: CH, session: w.helper }, to: [CR], items: ['/opt/demo/helper/report.md'] }).ok, 'no reach function ⇒ refused (the reach is never assumed)');
}

console.log('③ the words (en / zh / ja)');
{
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const KEYS = ['Handed over by {name}', 'By subagent {name}', 'Handed to {names}', 'via {name}'];
  ok(gateOf(KEYS.every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':'))) && verdictOf(zh.includes('"移交自 {name}"')), 'every card word has its zh + ja line ("移交自 {name}")');
  const card = fs.readFileSync(path.join(REPO, 'src/lib/artifact-card.js'), 'utf8'), home = fs.readFileSync(path.join(REPO, 'src/lib/design-home.js'), 'utf8');
  ok(gateOf(KEYS.slice(0, 3).every((k) => card.includes(`t('${k}'`))) && verdictOf(home.includes("t('via {name}'")), 'the card says them through t(); the Design home says "via <helper>"');
  ok(AF.viaOf({ kind: 'handover', from: { cid: 'x'.repeat(300), name: 'n' } }).from.cid.length === 64 && AF.viaOf({ kind: 'bogus' }) === null, 'via is bounded and closed (an unknown kind ⇒ none)');
}

console.log('④ patched-copy controls');
{
  const src = fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8');
  const REACH = "    if (!reach(cid)) {";
  const MR = src.includes(REACH) ? M.load('src/server/artifact-registry.js', editAnchor(src, REACH, '    if (false) {', "src/server/artifact-registry.js"), 'noreach') : null;
  if (ok(verdictOf(MR), 'CONTROL needle present: the reach check')) { const w = world(MR); const r = MR.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CS], items: ['/opt/demo/helper/report.md'], reach: reachFrom(CH) }); ok(gateOf(r.ok) && Object.keys(w.stranger._artifacts || {}).length === 1, 'CONTROL: without the reach check a stranger\'s registry gets the row (② sees it red)', r); }
  const OWN = "const row = AF.rowFor(helper._artifacts || {}, it, helper.host || '');";
  const MO = src.includes(OWN) ? M.load('src/server/artifact-registry.js', editAnchor(src, OWN, "const row = AF.rowFor(helper._artifacts || {}, it, helper.host || '') || { key: ':' + it, host: '', path: it, name: it, kind: 'doc' };", "src/server/artifact-registry.js"), 'noown') : null;
  if (ok(verdictOf(MO), 'CONTROL needle present: the ownership check')) { const w = world(MO); const r = MO.handover({ from: { cid: CH, name: 'design desk', session: w.helper }, to: [CR], items: ['/opt/demo/elsewhere/secret.md'], reach: reachFrom(CH) }); ok(gateOf(r.ok) && verdictOf(w.recv._artifacts[':/opt/demo/elsewhere/secret.md']), 'CONTROL: without the ownership check a path the helper never wrote lands (② sees it red)', r); }
  const SIDE = "  foldHelpers(session, record, session._helperArtifacts);\n"; // lane agy-subagent-cards: the door asks every record (the descriptor's hook names what ends a helper); B-299b: it folds off the loop
  const MS = src.includes(SIDE) ? M.load('src/server/artifact-registry.js', editAnchor(src, SIDE, '', "src/server/artifact-registry.js"), 'noside') : null;
  if (ok(verdictOf(MS), 'CONTROL needle present: the live helper door')) { const s = mk('M1'); MS.configure({ activeSessions: () => new Map([['M1', s]]), log: quiet }); MS.observe(s, TASK[1]); await MS.helperSettled(s); ok(!Object.keys(s._artifacts || {}).length, 'CONTROL: sidechain not read ⇒ the fixture\'s row is missing live (① sees it red)'); }
  const nsrc = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
  const NSIDE = 'if (helper && artifactHelperSource && raw)'; // lane agy-subagent-cards: the hook decides which record ends a helper
  const MN = nsrc.includes(NSIDE) ? M.load('src/normalizers.js', editAnchor(nsrc, NSIDE, 'if (false)', "src/normalizers.js"), 'nonside') : null;
  if (ok(verdictOf(MN), 'CONTROL needle present: the rebuild\'s helper seam')) { MN.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch); const s = mk('M2', { _normalizer: null, _artifacts: null }); await MN.rebuildHistory(s, 'M2', TASK); ok(!Object.keys(s._artifacts || {}).length, 'CONTROL: the rebuild without the helper seam derives no row (the parity assert sees it red)'); }
}

const until = async (f, most = 4000) => { for (let i = 0; i < most && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return !!f(); };   // a wait for a fact, never judged by its length
// a history open whose bound ends when `when()` has settled: the scene says when, never the machine's speed → what `run` answers
const BOUND = 61234;
const boundAt = async (reg, run, when) => {
  const real = global.setTimeout; let fire = null, ended = false;
  reg._setHelperPrefetchMsForTest(BOUND);
  global.setTimeout = (fn, ms, ...a) => { if (ms !== BOUND) return real(fn, ms, ...a); fire = fn; return real(() => { }, 0); };
  try {
    const p = run().then((s) => { ended = true; return s; });
    await when(); await until(() => fire || ended); if (fire) fire();
    return await p;
  } finally { global.setTimeout = real; reg._setHelperPrefetchMsForTest(60000); }
};
console.log('⑤ B-299b: a helper\'s transcript is read OFF the hub\'s loop (the transcript pool\'s pager), its rows the release\'s');
{
  // THE RELEASE'S READER (src/harnesses/helper-transcripts.js readRecords at 2.369.413, verbatim but its name): the newest 8 MB, split, parsed
  const releaseRecords = (file, max = 8 * 1024 * 1024) => {
    let text = '';
    try { const st = fs.statSync(file); const fd = fs.openSync(file, 'r'); const n = Math.min(st.size, max); const buf = Buffer.alloc(n); fs.readSync(fd, buf, 0, n, st.size - n); fs.closeSync(fd); text = buf.toString('utf8'); } catch { return []; }
    const out = [];
    for (const line of text.split('\n')) { if (!line.trim()) continue; try { out.push(JSON.parse(line)); } catch { } }
    return out;
  };
  const RELEASE_READ = "((f) => { const fs = require('fs'); let text = ''; try { const st = fs.statSync(f); const fd = fs.openSync(f, 'r'); const n = Math.min(st.size, 8 * 1024 * 1024); const buf = Buffer.alloc(n); fs.readSync(fd, buf, 0, n, st.size - n); fs.closeSync(fd); text = buf.toString('utf8'); } catch { return []; } const out = []; for (const line of text.split('\\n')) { if (!line.trim()) continue; try { out.push(JSON.parse(line)); } catch { } } return out; })(file)";
  const PAGER = "await require('../adapters/codex.js').readJsonlBoundedParsedPagedAsync(file, { tailOnly: false, slot: 'helper', note: false, onFail: (w) => { why = w; } })";   // row B-422c follow: + note: false (its refusals carry no history weight)
  const MR = M.load('src/server/artifact-registry.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8'), PAGER, RELEASE_READ, 'the release\'s main-thread reader'), 'releaseread');
  const PAD = 'p'.repeat(3900), MB = 1048576;
  // a helper transcript of `mb` MB: padding records, a Write at each `writes[i].atMb` (Infinity = after the last padding), `extra` lines verbatim
  const helper = (id, tuid, desc, { mb, writes = [], extra = [] }) => {
    const lines = [], want = [...writes].sort((a, b) => a.atMb - b.atMb);
    let bytes = 0, k = 0;
    const push = (line) => { lines.push(line); bytes += Buffer.byteLength(line) + 1; k++; };
    while (bytes < mb * MB) {
      if (want.length && bytes >= want[0].atMb * MB) { push(JSON.stringify(side(id, `toolu_${id}_${k}`, 'Write', { file_path: want.shift().file, content: 'w' }, 2))); continue; }
      push(JSON.stringify({ type: 'assistant', uuid: `p${id}${k}`, timestamp: T(2), cwd: CWD, sessionId: SID, isSidechain: true, agentId: id, message: { id: `mp${id}${k}`, role: 'assistant', content: [{ type: 'text', text: PAD }] } }));
      if (k % 400 === 7) for (const x of extra) push(x);
    }
    for (const w of want) push(JSON.stringify(side(id, `toolu_${id}_${k}`, 'Write', { file_path: w.file, content: 'w' }, 2)));
    fs.writeFileSync(path.join(SUB, `agent-${id}.jsonl`), lines.join('\n') + '\n');
    fs.writeFileSync(path.join(SUB, `agent-${id}.meta.json`), JSON.stringify({ agentType: 'general-purpose', description: desc, toolUseId: tuid }));
    return path.join(SUB, `agent-${id}.jsonl`);
  };
  const ends = (tuid, id, s) => res(tuid, s, 'done', { toolUseResult: { status: 'completed', agentId: id } });
  // every main-thread read of a helper TRANSCRIPT (a .jsonl under the subagents dir) while `run` runs — by name
  const mainReads = async (run) => {
    const seen = [], K = ['openSync', 'readFileSync', 'statSync', 'createReadStream'], real = {};
    for (const k of K) { real[k] = fs[k]; fs[k] = function (p0, ...a) { if (typeof p0 === 'string' && p0.startsWith(SUB) && p0.endsWith('.jsonl')) seen.push(`${k} ${path.basename(p0)}`); return real[k].call(this, p0, ...a); }; }
    try { await run(); } finally { for (const k of K) fs[k] = real[k]; }
    return seen;
  };
  // the looks for a helper begun while `run` runs (the claude hook's first question in its call: is the subagents folder there)
  const looksIn = async (run) => (await spied(SUB, run)).prom.filter((x) => x === 'access .').length;
  const liveOf = async (reg, id, recs) => { const s = mk(id); reg.configure({ activeSessions: () => new Map([[id, s]]), log: quiet }); for (const r of recs) reg.observe(s, r); await reg.helperSettled(s); return s; };
  const rows = (s) => s._artifacts || {};

  // (a) UNDER 8 MB the release read the whole file: the pager's records ARE the release's (blank, «null», broken, padded and CRLF lines too)
  const D = CWD + '/eq/', EXTRA = ['', '   ', 'null', '{"type":"assistant","broken', '  ' + JSON.stringify(side('a05', 'toolu_EQpad', 'Write', { file_path: D + 'padded.md', content: 'x' }, 2)) + '  ', JSON.stringify(side('a05', 'toolu_EQcr', 'Edit', { file_path: D + 'padded.md', old_string: 'x', new_string: 'y' }, 2)) + '\r'];
  const F5 = helper('a05', 'toolu_T5', 'Equal under 8 MB', { mb: 7.5, writes: [0.1, 1.5, 3, 4.5, 6, 7.4].map((atMb, i) => ({ atMb, file: D + `f${i}.md` })), extra: EXTRA });
  const recP = await C.readJsonlBoundedParsedPagedAsync(F5, { tailOnly: false }), recR = releaseRecords(F5);
  ok(fs.statSync(F5).size < 8 * MB && gateOf(Array.isArray(recP)) && recP.length === recR.length && JSON.stringify(recP) === JSON.stringify(recR), 'a 7.5 MB helper: the pager\'s records (head+tail road) are EXACTLY the release reader\'s — every record, in order, the «null» line kept, blank and broken lines dropped', { pager: recP && recP.length, release: recR.length });
  const T5 = [use('toolu_T5', 'Agent', { description: 'Equal under 8 MB', prompt: 'go', subagent_type: 'general-purpose' }, 60), ends('toolu_T5', 'a05', 61)];
  const pagedBefore = C.pagedReadStats().reads, readBefore = REG.helperReadStats().read;
  let L5 = null;
  const liveReads = await mainReads(async () => { L5 = await liveOf(REG, 'B1', T5); });
  const R5 = mk('B1r', { _normalizer: null, _artifacts: null });
  const rbReads = await mainReads(async () => { await N.rebuildHistory(R5, 'B1r', T5); });
  const want5 = [0, 1, 2, 3, 4, 5].map((i) => D + `f${i}.md`).concat(D + 'padded.md');
  ok(liveReads.length === 0 && rbReads.length === 0, 'NO MAIN-THREAD READ of the helper transcript — live (the Task\'s end) and at a rebuild', { live: liveReads, rebuild: rbReads });
  const R5b = mk('B1r2', { _normalizer: null, _artifacts: null });
  const lists = await looksIn(async () => { await N.rebuildHistory(R5b, 'B1r2', T5); });
  const FOLD5 = "  for (const { file, via } of named) for (const o of helperTagged(session, read.ops";
  const MQ = M.load('src/server/artifact-registry.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8'), FOLD5, '  helperFilesOf(session, record, { runs: new Map() });\n' + FOLD5, 'the fold asks the hook again'), 'askstwice');
  MQ.configure({ activeSessions: () => new Map(), log: quiet });
  const R5c = mk('B1r3', { _normalizer: null, _artifacts: null });
  const listsTwice = await looksIn(async () => { await N.rebuildHistory(R5c, 'B1r3', T5); });
  REG.configure({ activeSessions: () => new Map(), log: quiet }); // the real seam again
  ok(lists === 1 && listsTwice === 2 && shape(rows(R5b)) === shape(rows(R5c)), 'the rebuild asks the helper hook ONCE a record (the prefetch\'s answer is the fold\'s): one look through the subagents folder for the one end record; CONTROL a fold that asks again looks twice', { lists, listsTwice });
  ok(C.pagedReadStats().reads >= pagedBefore + 1 && REG.helperReadStats().read === readBefore + 1, 'the read went through the transcript pool\'s pager (its paged-read count), ONCE: the rebuild used the ops kept for the unchanged file', { paged: C.pagedReadStats().reads - pagedBefore, read: REG.helperReadStats().read - readBefore, kept: REG.helperReadStats().kept });
  let M5 = null;
  const mReads = await mainReads(async () => { M5 = await liveOf(MR, 'B1m', T5); }); REG.configure({ activeSessions: () => new Map(), log: quiet }); // the copy's configure pointed the rebuild's helper seam at itself — the real one again
  ok(mReads.length >= 2 && verdictOf(mReads.some((x) => /^openSync /.test(x))), 'CONTROL the release\'s reader in the same door ⇒ the spy names its main-thread reads (stat + open) — the zero above can fail', mReads);
  ok(gateOf(want5.every((p) => rows(L5)[':' + p] && rows(L5)[':' + p].via.name === 'Equal under 8 MB')) && shape(rows(L5)) === shape(rows(M5)) && shape(rows(R5)) === shape(rows(L5)) && rows(L5)[':' + D + 'padded.md'].writes === 1 && rows(L5)[':' + D + 'padded.md'].edits === 1,
    'THE ROWS ARE THE RELEASE\'S under 8 MB: the cure\'s live rows = the release reader\'s rows (the control copy) = the rebuild\'s — seven files, the padded and CRLF lines counted', { cure: shape(rows(L5)), release: shape(rows(M5)), rebuild: shape(rows(R5)) });

  // (b) A LONGER HELPER: 9 MB — the release read its newest 8 MB and lost a write in its first MB; the pager reads it whole
  const D9 = CWD + '/nine/';
  helper('a06', 'toolu_T6', 'Nine megabytes', { mb: 9, writes: [{ atMb: 0.2, file: D9 + 'early.md' }, { atMb: Infinity, file: D9 + 'late.md' }] });
  const T6 = [use('toolu_T6', 'Agent', { description: 'Nine megabytes', prompt: 'go', subagent_type: 'general-purpose' }, 62), ends('toolu_T6', 'a06', 63)];
  const L6 = await liveOf(REG, 'B2', T6), M6 = await liveOf(MR, 'B2m', T6); REG.configure({ activeSessions: () => new Map(), log: quiet });
  ok(gateOf(rows(L6)[':' + D9 + 'early.md']) && gateOf(rows(L6)[':' + D9 + 'late.md']) && !rows(M6)[':' + D9 + 'early.md'] && verdictOf(rows(M6)[':' + D9 + 'late.md']), 'a 9 MB helper: its early write is a row now (the file is read whole up to 34 MB); the release\'s 8 MB tail lost it (the control)', { cure: shape(rows(L6)), release: shape(rows(M6)) });

  // (c) OVER 34 MB: its first 2 MB and its last 32 MB — and the chat window's «tail-only display» line is NEVER said for a helper's file
  const DL = CWD + '/long/';
  const FL = helper('a07', 'toolu_T7', 'Very long', { mb: 34.5, writes: [{ atMb: 0.5, file: DL + 'start.md' }, { atMb: 2.2, file: DL + 'middle.md' }, { atMb: Infinity, file: DL + 'end.md' }] });
  const T7 = [use('toolu_T7', 'Agent', { description: 'Very long', prompt: 'go', subagent_type: 'general-purpose' }, 64), ends('toolu_T7', 'a07', 65)];
  const said = [], realErr = process.stderr.write, realWarn = console.warn;
  const hear = async (run) => { said.length = 0; process.stderr.write = function (c, ...a) { said.push(String(c)); return realErr.call(this, c, ...a); }; console.warn = (...a) => { said.push(a.join(' ')); };
    try { await run(); await new Promise((r) => setTimeout(r, 400)); } finally { process.stderr.write = realErr; console.warn = realWarn; } return said.join(''); };
  let L7 = null;
  const heardDoor = await hear(async () => { L7 = await liveOf(REG, 'B3', T7); });
  const heardChat = await hear(async () => { await C.readJsonlBoundedParsedPagedAsync(FL, { tailOnly: true }); });
  ok(!/tail-only display/.test(heardDoor) && verdictOf(/tail-only display/.test(heardChat)), 'a 34.5 MB helper: the helper door says NO «tail-only display» line (the head+tail road never prints it); CONTROL the same file on the chat window\'s tailOnly road says it — the ear hears the worker', { door: heardDoor.slice(0, 200), chat: (heardChat.match(/\[jsonl\][^\n]*/) || [''])[0].slice(0, 160) });
  ok(gateOf(rows(L7)[':' + DL + 'start.md']) && !rows(L7)[':' + DL + 'middle.md'] && verdictOf(rows(L7)[':' + DL + 'end.md']), 'over 34 MB a helper\'s rows come from its first 2 MB and its last 32 MB: the write at 0.5 MB and the last one are rows, the one at 2.2 MB (in neither) is not', shape(rows(L7)));

  // (d) NO READ OFF THE LOOP ⇒ NO ROWS, NO MAIN-THREAD READ, said ONCE a process (the history worker refuses by its heap bound — a real road)
  const DN = CWD + '/none/', warns = [];
  helper('a08', 'toolu_T8', 'Refused one', { mb: 0.05, writes: [{ atMb: 0.01, file: DN + 'one.md' }] });
  helper('a09', 'toolu_T9', 'Refused two', { mb: 0.05, writes: [{ atMb: 0.01, file: DN + 'two.md' }] });
  const unreadBefore = REG.helperReadStats().unread;
  C._setHistoryHeapMbForTest(1);
  let S8 = null;
  const nReads = await mainReads(async () => {
    S8 = mk('B4'); REG.configure({ activeSessions: () => new Map([['B4', S8]]), log: { log() {}, warn: (m) => warns.push(String(m)) } });
    for (const r of [use('toolu_T8', 'Agent', { description: 'Refused one', prompt: 'go', subagent_type: 'general-purpose' }, 66), ends('toolu_T8', 'a08', 67), use('toolu_T9', 'Agent', { description: 'Refused two', prompt: 'go', subagent_type: 'general-purpose' }, 68), ends('toolu_T9', 'a09', 69)]) REG.observe(S8, r);
    await REG.helperSettled(S8);
  });
  C._setHistoryHeapMbForTest(768);
  REG.configure({ activeSessions: () => new Map(), log: quiet });
  const notDerived = warns.filter((w) => /a helper's rows were not derived/.test(w));
  ok(!Object.keys(rows(S8)).length && nReads.length === 0 && REG.helperReadStats().unread === unreadBefore + 2 && notDerived.length === 1 && gateOf(/heap bound/.test(notDerived[0])) && verdictOf(/none is read on it/.test(notDerived[0])),
    'the history worker refusing (its heap bound): the two helpers\' rows are NOT derived, nothing is read on the main thread, and the log says why ONCE', { rows: Object.keys(rows(S8)), reads: nReads, warns });
  const agentUse = (tuid, desc, s0) => use(tuid, 'Agent', { description: desc, prompt: 'go', subagent_type: 'general-purpose' }, s0);
  // (d2) a read that failed is read AGAIN at the next rebuild (a null is never kept as «nothing found»)
  const R8 = mk('B4r', { _normalizer: null, _artifacts: null });
  await N.rebuildHistory(R8, 'B4r', [agentUse('toolu_T8', 'Refused one', 66), ends('toolu_T8', 'a08', 67), agentUse('toolu_T9', 'Refused two', 68), ends('toolu_T9', 'a09', 69)]);
  ok(gateOf(rows(R8)[':' + DN + 'one.md']) && verdictOf(rows(R8)[':' + DN + 'two.md']), 'the two refused helpers are read again at the next rebuild, the worker answering now: their rows', shape(rows(R8)));

  // (e) 主开发 r604 ①: a person's PAGED history read keeps its pages while a helper is read beside it (the worker's own «helper» slot)
  const PF = path.join(HOME, 'person-history.jsonl');
  fs.writeFileSync(PF, Array.from({ length: 3000 }, (_, i) => JSON.stringify({ type: 'assistant', uuid: 'h' + i, message: { role: 'assistant', content: [{ type: 'text', text: 'line ' + i }] } })).join('\n') + '\n');
  const beside = async (reg, aid) => {
    const tuid = 'toolu_P' + aid, desc = 'Beside ' + aid;
    helper(aid, tuid, desc, { mb: 0.05, writes: [{ atMb: 0.01, file: CWD + '/beside/' + aid + '.md' }] });
    const st0 = C.pagedReadStats();
    // THE HELPER'S READ FALLS INSIDE THE PERSON'S: its fourth page waits till the helper's whole read is over. Left to the pace the person's 300 pages were
    // done before the helper's read began (red once on the runner, the control), and then «keeps every page» would have been said of two reads apart
    let free = () => {}, came = () => {}; const under = new Promise((r) => { came = r; });
    pageHeld = { fp: PF, from: 30, came, free: new Promise((r) => { free = r; }) };
    const person = C.readJsonlBoundedParsedPagedAsync(PF, { page: 10 }); // 300 pages, the history slot
    const inside = await Promise.race([under.then(() => true), person.then(() => false, () => false)]);
    const s = await liveOf(reg, 'P' + aid, [agentUse(tuid, desc, 70), ends(tuid, aid, 71)]);
    pageHeld = null; free();
    const recs = await person, st1 = C.pagedReadStats();
    return { inside, records: recs && recs.length, gone: st1.gone - st0.gone, oneShot: st1.oneShot - st0.oneShot, row: !!rows(s)[':' + CWD + '/beside/' + aid + '.md'] };
  };
  const MP = M.load('src/server/artifact-registry.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8'), "{ tailOnly: false, slot: 'helper', note: false, onFail: (w) => { why = w; } }", /* stale-pins: kept — the control's PLANT (a helper read in the history slot), not a pin */ "{ tailOnly: false, note: false, onFail: (w) => { why = w; } }", 'a helper read without its slot'), 'noslot');
  const bOwn = await beside(REG, 'a10'), bShared = await beside(MP, 'a11');
  REG.configure({ activeSessions: () => new Map(), log: quiet }); // the copy's configure pointed the rebuild's helper seam at itself — the real one again
  ok(bOwn.inside && bShared.inside && bOwn.records === 3000 && bOwn.gone === 0 && bOwn.oneShot === 0 && gateOf(bOwn.row) && bShared.gone >= 1 && verdictOf(bShared.row),
    'a person\'s 300-page history read beside a helper\'s read keeps every page (no snapshot gone, no one-shot read); CONTROL a helper read in the history slot cuts it (gone)', { own: bOwn, shared: bShared });

  // (f) 主开发 r604 ②: a conversation killed while its helper is read gets NO rows and NO save (its meta would come back holding only the rows)
  const killed = async (kill) => {
    const aid = kill ? 'a12' : 'a13', tuid = 'toolu_K' + aid, desc = 'Killed ' + aid;
    helper(aid, tuid, desc, { mb: 0.05, writes: [{ atMb: 0.01, file: CWD + '/killed/' + aid + '.md' }] });
    const s = mk('K' + aid, { sockName: 'cw-k' + aid }), live = new Map([['sess-k' + aid, s]]), writes = [];
    REG.configure({ activeSessions: () => live, sessionMeta: () => ({ readSessionMeta: () => null, writeSessionMeta: (n) => writes.push(n) }), log: quiet });
    const realRead = C.readJsonlBoundedParsedPagedAsync;
    C.readJsonlBoundedParsedPagedAsync = function (...x) { const p = realRead.apply(this, x); if (kill) live.delete('sess-k' + aid); return p; };   // killed while its read is in flight
    try { for (const r of [agentUse(tuid, desc, 72), ends(tuid, aid, 73)]) REG.observe(s, r); await REG.helperSettled(s); } finally { C.readJsonlBoundedParsedPagedAsync = realRead; }
    const timer = !!s._artifactsTimer; clearTimeout(s._artifactsTimer);
    REG.configure({ activeSessions: () => new Map(), sessionMeta: null, log: quiet });
    return { rows: Object.keys(rows(s)).length, saveDue: timer, writes: writes.length };
  };
  const kOn = await killed(true), kOff = await killed(false);
  ok(kOn.rows === 0 && !kOn.saveDue && kOn.writes === 0 && kOff.rows === 1 && verdictOf(kOff.saveDue), 'a conversation killed while its helper\'s read is in flight: no row, no save due; CONTROL the one still standing gets its row and its save', { killed: kOn, standing: kOff });

  // (g) 主开发 r604 ③: the rebuild's prefetch is BOUNDED — the history opens, what it left is said and read on; the next open folds it
  for (const [aid, nm] of [['a14', 'one'], ['a15', 'two']]) helper(aid, 'toolu_B' + aid, 'Bounded ' + nm, { mb: 0.05, writes: [{ atMb: 0.01, file: CWD + '/bounded/' + nm + '.md' }] });
  const TB = [agentUse('toolu_Ba14', 'Bounded one', 74), ends('toolu_Ba14', 'a14', 75), agentUse('toolu_Ba15', 'Bounded two', 76), ends('toolu_Ba15', 'a15', 77)];
  const told = [], s0 = REG.helperReadStats();
  fs.appendFileSync(FL, '\n'); // the 34.5 MB helper changed: its read holds the one helper-read turn, until the scene lets it go
  const readB = C.readJsonlBoundedParsedPagedAsync; let asked7 = null, letGo = null; const inTurn = new Promise((r) => { asked7 = r; }), gone7 = new Promise((r) => { letGo = r; });
  C.readJsonlBoundedParsedPagedAsync = function (...x) { asked7(); return readB.apply(this, x).then((recs) => gone7.then(() => recs)); };
  const busy = liveOf(REG, 'BBusy', T7);
  try { await Promise.race([inTurn, busy]); } finally { C.readJsonlBoundedParsedPagedAsync = readB; } // its read is in the turn now: the prefetch's two wait behind it
  REG.configure({ activeSessions: () => new Map(), log: { log: (m) => told.push(String(m)), warn() {} } });
  const RB1 = mk('BB1', { _normalizer: null, _artifacts: null }), dated = new Set(), statB = fs.promises.stat;
  fs.promises.stat = function (p0, ...a) { const p = statB.call(this, p0, ...a); if (/agent-a1[45]\.jsonl$/.test(String(p0))) p.then(() => dated.add(String(p0)), () => { }); return p; };
  try { await boundAt(REG, () => N.rebuildHistory(RB1, 'BB1', TB), () => until(() => dated.size === 2)); } finally { fs.promises.stat = statB; letGo(); }   // both looks have landed and both dates are known: the two reads alone are left (the next open waits for them: a slow machine's long read never cuts this leg)
  await busy;
  const RB2 = mk('BB2', { _normalizer: null, _artifacts: null });
  await N.rebuildHistory(RB2, 'BB2', TB);
  REG._setHelperPrefetchMsForTest(2000);
  const s1 = REG.helperReadStats();
  REG.configure({ activeSessions: () => new Map(), log: quiet });
  const B1 = CWD + '/bounded/';
  ok(!rows(RB1)[':' + B1 + 'one.md'] && !rows(RB1)[':' + B1 + 'two.md'] && s1.left - s0.left === 2 && gateOf(told.some((m) => /the history opened before 2 of 2 helper transcripts were read/.test(m))) && gateOf(rows(RB2)[':' + B1 + 'one.md']) && gateOf(rows(RB2)[':' + B1 + 'two.md']) && s1.read - s0.read === 3,
    'a rebuild whose prefetch wait is spent (behind a long helper read) opens without the two helpers\' rows and SAYS it; their reads go on — the next open folds both, each file read once (three reads with the long one)', { first: shape(rows(RB1)), second: shape(rows(RB2)), left: s1.left - s0.left, reads: s1.read - s0.read, told });

  // (h) THE REBUILD'S FOLD, PACED (B-299b, the member after A6 — 主开发 r604 / r648 / r751): ONE Task end bringing 1 200 helper writes
  // (700 past the 500-row cap, ~1 ms a new row there: far over the 20 ms line) folds in loop turns, then the parent's own Edit of one
  // of them. THE LOOP GETS ITS TURNS — counted, not timed (a fast leg judges no wall clock): an immediate that re-arms itself counts the
  // turns that ran WHILE that record folded; CONTROL a copy with the yield removed (the async wrapper kept) ⇒ 0 turns. The rows, the cards
  // and every message's place = the UNPACED fold's (a copy with the pacing off), which answered the conversion no promise.
  const DH = CWD + '/heavy/', HW = 1200;
  fs.writeFileSync(path.join(SUB, 'agent-a16.jsonl'), Array.from({ length: HW }, (_, i) => JSON.stringify(side('a16', `toolu_H16_${i}`, 'Write', { file_path: DH + `f${i}.md`, content: 'x' }, 2))).join('\n') + '\n');
  fs.writeFileSync(path.join(SUB, 'agent-a16.meta.json'), JSON.stringify({ agentType: 'general-purpose', description: 'Heavy writer', toolUseId: 'toolu_T16' }));
  const TH = [agentUse('toolu_T16', 'Heavy writer', 80), ends('toolu_T16', 'a16', 81), use('toolu_E16', 'Edit', { file_path: DH + `f${HW - 1}.md`, old_string: 'x', new_string: 'y' }, 82)];
  const MWP = require(path.join(REPO, 'src/message-window.js')).MessageWindow.prototype, realConvert = MWP.convertHistoryAsync;
  let thenables = 0, turns = 0, foldTurns = [];
  MWP.convertHistoryAsync = function (records, opts = {}) {
    const br = opts && opts.beforeRecord;
    return realConvert.call(this, records, br ? { ...opts, beforeRecord: (r) => { const p = br(r); if (p && typeof p.then === 'function') { thenables++; const at0 = turns; return p.then((v) => { foldTurns.push(turns - at0); return v; }); } return p; } } : opts);
  };
  const counting = async (run) => { let on = true; thenables = 0; foldTurns = []; const spin = () => { if (!on) return; turns++; setImmediate(spin); }; setImmediate(spin); try { await run(); } finally { on = false; } return { thenables, turns: foldTurns.reduce((a, b) => a + b, 0) }; };
  const factsOf = (sx) => ({ rows: JSON.stringify(Object.values(rows(sx)).sort((x, y) => String(x.key).localeCompare(String(y.key)))), order: sx._normalizer.messages.map((m) => m.id).join(), cards: sx._normalizer.messages.filter((m) => m.noticeKind === 'artifact').length });
  const NSRC = fs.readFileSync(path.join(REPO, 'src/normalizers.js'), 'utf8');
  const copyOf = (anchor, to, name, tag) => { const C2 = M.load('src/normalizers.js', anchored(NSRC, anchor, to, name), tag); C2.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch); return C2; };
  let paced = null, unpaced = null, cP = null, cU = null, cY = null;
  try {
    const RP = mk('BH', { _normalizer: null, _artifacts: null }); cP = await counting(() => N.rebuildHistory(RP, 'BH', TH)); paced = factsOf(RP);
    const MU = copyOf('const DERIVE_PACED = 64,', 'const DERIVE_PACED = Infinity,', 'the derivation unpaced', 'unpaced');
    const RU = mk('BH', { _normalizer: null, _artifacts: null }); cU = await counting(() => MU.rebuildHistory(RU, 'BH', TH)); unpaced = factsOf(RU);
    const MY = copyOf('if (Date.now() - t0 >= DERIVE_TURN_MS) { await new Promise((r) => setImmediate(r)); t0 = Date.now(); }', /* stale-pins: kept — the control's PLANT (the yield removed), not a pin */ 'if (Date.now() - t0 >= DERIVE_TURN_MS) { t0 = Date.now(); }', 'the paced fold without its yield', 'noyield');
    const RY = mk('BH', { _normalizer: null, _artifacts: null }); cY = await counting(() => MY.rebuildHistory(RY, 'BH', TH));
  } finally { MWP.convertHistoryAsync = realConvert; }
  const heavyRows = paced ? JSON.parse(paced.rows) : [];
  ok(cP.thenables === 1 && cP.turns >= 3 && cY.thenables === 1 && cY.turns === 0 && cU.thenables === 0,
    'a rebuild of ONE end bringing 1 200 helper writes folds them PACED: the loop got turns while that record folded (counted); CONTROL the yield removed ⇒ 0 turns (the async wrapper alone holds the loop), the pacing off ⇒ no promise', { paced: cP, noYield: cY, unpaced: cU });
  ok(paced.rows === unpaced.rows && paced.order === unpaced.order && heavyRows.length === 500 && verdictOf(heavyRows.some((r) => r.path === DH + `f${HW - 1}.md` && r.writes === 1 && r.edits === 1 && r.lastOp === 'edit')),
    '…and every row field, every card and every message\'s place = the unpaced fold\'s — 500 rows (the cap), the parent\'s later Edit on its row', { rows: heavyRows.length, cards: paced.cards, sameRows: paced.rows === unpaced.rows, sameOrder: paced.order === unpaced.order });

  // (i) 主开发 r751: a fold that THROWS midway is SAID — one journal line naming the record it was folding — and the conversion goes on
  fs.writeFileSync(path.join(SUB, 'agent-a17.jsonl'), Array.from({ length: 100 }, (_, i) => JSON.stringify(side('a17', `toolu_H17_${i}`, 'Write', { file_path: CWD + `/broken/${i === 70 ? 'boom' : 'f' + i}.md`, content: 'x' }, 2))).join('\n') + '\n');
  fs.writeFileSync(path.join(SUB, 'agent-a17.meta.json'), JSON.stringify({ agentType: 'general-purpose', description: 'Broken writer', toolUseId: 'toolu_T17' }));
  const TE = [agentUse('toolu_T17', 'Broken writer', 90), ends('toolu_T17', 'a17', 91), use('toolu_E17', 'Write', { file_path: CWD + '/broken/after.md', content: 'z' }, 92)];
  const MBR = copyOf('  function applyOp(raw, o) {\n', "  function applyOp(raw, o) {\n    if (String(o.path || '').endsWith('/boom.md')) throw new Error('planted fold error');\n", 'a fold that throws', 'foldthrows');
  const errsI = [], realErrI = console.error; console.error = (...x) => errsI.push(x.join(' '));
  const RE = mk('BE', { _normalizer: null, _artifacts: null });
  try { await MBR.rebuildHistory(RE, 'BE', TE); } finally { console.error = realErrI; }
  const saidI = errsI.filter((m) => /the step before a record failed during history rebuild/.test(m));
  ok(saidI.length === 1 && gateOf(saidI[0].includes('rtoolu_T17')) && gateOf(saidI[0].includes('planted fold error')) && gateOf(rows(RE)[':' + CWD + '/broken/f0.md']) && !rows(RE)[':' + CWD + '/broken/f99.md'] && verdictOf(rows(RE)[':' + CWD + '/broken/after.md']),
    'a paced fold that throws midway: ONE journal line naming the record it was folding (its uuid) and why; the ops before it stand, its later ones are lost, the NEXT record still folds', { said: saidI, rows: Object.keys(rows(RE)).length });

  // (j) B-360d (主开发 r1206 — the artifact registry's fold over a helper's transcript, the LIVE door): EVERY PACED STRETCH STARTS ON
  // A LOOP ITERATION OF ITS OWN. MEASURED on the release (probe runs 70db1a0a8-20261121120046-box and 7f71e6078-…-box, never lined):
  // one dense 34 MB helper held the loop 71 ms in one turn — the per-record hook loop began in the iteration that received the read's
  // last page, the rows in the iteration of the hook's last slice, each with a FRESH 20 ms budget. COUNTED, not timed (a fast leg
  // judges no wall clock): an immediate that re-arms itself counts the CHECK PHASES; the read's last page lands in a POLL phase, so
  // one setImmediate from there still runs in that SAME iteration (no timer between — the round's must): the first hook call is TWO
  // check phases after the read's end; the first row's apply at least one after the last hook call; the rows the same. CONTROLS:
  // a single hop ⇒ ONE (the same iteration); the two yields removed ⇒ the same phases.
  const RSRC = fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8');
  {
    const DJ = CWD + '/turns/';
    helper('a18', 'toolu_T18', 'Turn taker', { mb: 0.3, writes: Array.from({ length: 40 }, (_, i) => ({ atMb: 0.005 * i, file: DJ + `f${i}.md` })) });
    const TJ = [agentUse('toolu_T18', 'Turn taker', 100), ends('toolu_T18', 'a18', 101)];
    const Hc = require(path.join(REPO, 'src/harnesses')).harnessOf('claude');
    const turnsOf = async (reg, id) => {
      let turns = 0, on = true; const spin = () => { if (!on) return; turns++; setImmediate(spin); };
      const realRead = C.readJsonlBoundedParsedPagedAsync, realHook = Hc.artifactsOf, realApply = AF.apply;
      const at = { read: null, firstHook: null, lastHook: null, firstApply: null };
      C.readJsonlBoundedParsedPagedAsync = function (...a) { return realRead.apply(this, a).then((v) => { if (at.read == null) at.read = turns; return v; }); };
      Hc.artifactsOf = function (...a) { if (at.read != null && at.firstApply == null) { if (at.firstHook == null) at.firstHook = turns; at.lastHook = turns; } return realHook.apply(this, a); };
      AF.apply = function (...a) { if (at.lastHook != null && at.firstApply == null) at.firstApply = turns; return realApply.apply(this, a); };
      setImmediate(spin);
      let s = null;
      try { s = await liveOf(reg, id, TJ); } finally { on = false; C.readJsonlBoundedParsedPagedAsync = realRead; Hc.artifactsOf = realHook; AF.apply = realApply; }
      return { ...at, rows: Object.keys(rows(s)).filter((k) => k.includes('/turns/')).length };
    };
    const real = await turnsOf(REG, 'BJ');
    const HOP2 = 'const loopTurn = () => new Promise((r) => setImmediate(() => { queueReset(); setImmediate(r); }));', HOP1 = 'const loopTurn = () => new Promise((r) => setImmediate(r));';
    const Y1 = "  try {\n    await pace.turn();\n    for (let i = 0; i < recs.length; i++) {\n", Y2 = "      const pace = pacer();\n      await pace.turn();\n";   // r1384: the hook's first turn now sits inside the read's try (its pacer ended in a finally)
    const MH = M.load('src/server/artifact-registry.js', anchored(RSRC, HOP2, HOP1, 'B-360d one hop'), 'b360d-onehop');
    const hop = MH ? await turnsOf(MH, 'BJh') : null;
    const MJ = M.load('src/server/artifact-registry.js', anchored(anchored(RSRC, Y1, "  try {\n    for (let i = 0; i < recs.length; i++) {\n", 'B-360d the hook\'s yield'), Y2, "      const pace = pacer();\n", 'B-360d the rows\' yield'), 'b360d-noyield');
    const ctl = MJ ? await turnsOf(MJ, 'BJm') : null;
    REG.configure({ activeSessions: () => new Map(), log: quiet });   // the copies' configure pointed the seams at themselves — the real one again
    ok(real.read != null && real.firstHook - real.read >= 2 && real.firstApply - real.lastHook >= 1 && real.rows === 40,
      'B-360d: the live helper fold\'s paced stretches each start on a loop ITERATION of their own — the first hook call two check phases after the read\'s end (a timer phase between), the first row\'s apply after the last hook call\'s; its 40 rows', real);
    ok(!!hop && hop.read != null && hop.firstHook - hop.read === 1 && hop.rows === 40, 'CONTROL one hop (a single setImmediate from the read\'s poll phase): the hook starts ONE check phase later — in the very iteration that received the page — the leg above can tell', hop);
    ok(!!ctl && ctl.read != null && ctl.firstHook === ctl.read && ctl.firstApply === ctl.lastHook && ctl.rows === 40,
      'CONTROL the two yields removed (its rows the same 40): the hook starts in the read\'s own turn and the rows in the hook\'s last', ctl);
  }
  // (k) B-360d (its read's shoulds): THE BUDGET IS ASKED BEFORE EVERY OP, AND IT IS SHARED. A clock the leg advances by 25 ms (over the
  // 20 ms budget) on every helper op noted: at most ONE op lands in any loop iteration; CONTROL a check per 16-op chunk ⇒ 16 in one.
  // Two pacers resumed in ONE check phase: the second sees the first one's work — due at once; CONTROL a budget per pacer ⇒ not due.
  {
    const DK = CWD + '/budget/';
    helper('a19', 'toolu_T19', 'Budget one', { mb: 0.05, writes: Array.from({ length: 40 }, (_, i) => ({ atMb: 0.001 * i, file: DK + `a${i}.md` })) });
    const TK = [agentUse('toolu_T19', 'Budget one', 110), ends('toolu_T19', 'a19', 111)];
    const perIteration = async (reg, id) => {
      let turns = 0, on = true, t = 1e12; const spin = () => { if (!on) return; turns++; setImmediate(spin); };
      const realApply = AF.apply, byTurn = new Map();
      let s = null;
      try {
        reg._setHelperClockForTest(() => t);
        AF.apply = function (rowsX, op) { if (op && op.via) { byTurn.set(turns, (byTurn.get(turns) || 0) + 1); t += 25; } return realApply.call(this, rowsX, op); };
        setImmediate(spin);
        s = await liveOf(reg, id, TK);
      } finally { on = false; AF.apply = realApply; reg._setHelperClockForTest(null); }
      await new Promise((r) => setImmediate(() => setImmediate(r)));   // the budget's reset runs before the next leg (the leg's clock is gone)
      return { max: Math.max(0, ...byTurn.values()), ops: [...byTurn.values()].reduce((x, y) => x + y, 0), rows: Object.keys(rows(s)).filter((k) => k.includes('/budget/')).length };
    };
    const pk = await perIteration(REG, 'BK');
    const PER_OP = "        for (const op of ops) {   // the budget is asked before EACH op (one past the rows' cap costs ~1.1 ms: a 16-op chunk overran it)\n          if (pace.due()) { await pace.turn(); if (!goes()) return; }\n          noteOps(session, [op]);\n        }\n";
    const MC = M.load('src/server/artifact-registry.js', anchored(RSRC, PER_OP, "        if (pace.due()) { await pace.turn(); if (!stands(session)) return; }\n        if (ops.length) noteOps(session, ops);\n", 'B-360d the budget per chunk'), 'b360d-perchunk');
    const pc = MC ? await perIteration(MC, 'BKc') : null;
    REG.configure({ activeSessions: () => new Map(), log: quiet });
    ok(pk.ops === 40 && pk.max === 1 && pk.rows === 40, 'B-360d: the rows\' budget is asked before EVERY op — an op that spends the whole budget (the leg\'s clock) lands ALONE in its loop iteration; 40 ops, 40 rows', pk);
    ok(!!pc && pc.max === 16 && pc.rows === 40, 'CONTROL the budget asked per 16-op chunk: 16 such ops land in ONE iteration — the leg above can tell', pc);
    // THE SHARED BUDGET: two pacers whose turns were asked together resume in ONE check phase; the first spends the budget
    const sharedOf = async (reg) => {
      let t = 2e12, turns = 0, on = true; const spin = () => { if (!on) return; turns++; setImmediate(spin); };
      try {
        reg._setHelperClockForTest(() => t); setImmediate(spin);
        const P = reg._pacerForTest, p1 = P(), p2 = P();
        let at1 = null, at2 = null;
        await Promise.all([p1.turn().then(() => { at1 = turns; t += 25; }), p2.turn().then(() => { at2 = turns; })]);
        return { at1, at2 };
      } finally { on = false; reg._setHelperClockForTest(null); await new Promise((r) => setImmediate(() => setImmediate(r))); }
    };
    const sh = await sharedOf(REG);
    const OWN = "  const due = () => _helperClock() - _turnT0 >= bgBudget();\n";
    const MP = M.load('src/server/artifact-registry.js', anchored(RSRC, OWN, "  const due = () => _helperClock() - mine >= bgBudget();\n", 'B-360d a budget per pacer'), 'b360d-perpacer');
    const shc = MP ? await sharedOf(MP) : null;
    ok(sh.at1 != null && sh.at2 > sh.at1, 'B-360d: the budget is SHARED — of two pacers whose turns resumed in one check phase, the second finds the first one\'s spend and does no unit there: it returns a later iteration (no forced unit)', sh);
    ok(!!shc && shc.at2 === shc.at1, 'CONTROL a budget per pacer: the second takes a fresh budget in the same check phase — the leg above can tell', shc);
    // NO FOLD STARVES BEHIND ANOTHER (its read's should): two stretches of 40 units of 5 ms each (4 to a budget), side by side — a
    // slice cut short by the other's spend resumes one iteration sooner, so they take the iterations in turn: when the first ends,
    // the second is (nearly) done too; CONTROL every turn a whole iteration ⇒ the second does one forced unit per two iterations
    const fairOf = async (reg) => {
      let t = 3e12;
      try {
        reg._setHelperClockForTest(() => t);
        const P = reg._pacerForTest, done = { a: 0, b: 0 };
        const run = async (k, p) => { await p.turn(); for (let i = 0; i < 40; i++) { if (p.due()) await p.turn(); t += 5; done[k]++; } };
        let bAtAEnd = null;
        await Promise.all([run('a', P()).then(() => { bAtAEnd = done.b; }), run('b', P())]);
        return { bAtAEnd, b: done.b };
      } finally { reg._setHelperClockForTest(null); await new Promise((r) => setImmediate(() => setImmediate(r))); }
    };
    const fr = await fairOf(REG);
    const SHORT = "        const short = resumed && _helperClock() - mine < bgBudget() / 2;\n        if (short) { queueReset(); await oneHop(); } else await loopTurn();\n";
    const MF = M.load('src/server/artifact-registry.js', anchored(RSRC, SHORT, "        await loopTurn();\n", 'B-360d no turn taking'), 'b360d-nofair');
    const frc = MF ? await fairOf(MF) : null;
    ok(fr.b === 40 && fr.bAtAEnd >= 30, 'B-360d: two folds side by side take the loop\'s iterations IN TURN — when the first of two 40-unit stretches ends, the second has done ≥ 30 of its own', fr);
    ok(!!frc && frc.bAtAEnd < 20, 'CONTROL every turn a whole iteration (no turn taking): the second stretch only crawls behind the first — the leg above can tell', frc);
    // (l) 主开发 r1339 — A PERSON'S ASK GOES BEFORE BACKGROUND FOLDS: TWENTY folds in flight and one person's WALK (the stretch a
    // history open awaits: the rebuild's prefetch walk is a foreground pacer) — the walk's units an iteration, counted: its own share of
    // every iteration (≈ 10 units of 1 ms), and an iteration's total stays one budget (+ one unit of each); RED: the walk as a background
    // stretch (the tip before this rule) crawls — under one unit an iteration
    const fgOf = async (reg, walks = 1) => {
      let t = 4e12, turns = 0, on = true; const spin = () => { if (!on) return; turns++; setImmediate(spin); };
      try {
        reg._setHelperClockForTest(() => t); setImmediate(spin);
        const P = reg._pacerForTest, total = new Map();
        let bgLeft = 20, start = null, firstTen = 0, fgUnits = 0;
        const bg = async () => { const p = P(); try { await p.turn(); for (let i = 0; i < 30; i++) { if (p.due()) await p.turn(); t += 2; total.set(turns, (total.get(turns) || 0) + 2); } } finally { p.end(); bgLeft--; } };
        const fg = async () => { if (start == null) start = turns; const p = P({ foreground: true }); try { await p.turn(); for (let i = 0; i < 400 && bgLeft > 0; i++) { if (p.due()) await p.turn(); if (bgLeft <= 0) break; t += 1; fgUnits++; if (turns < start + 10) firstTen++; total.set(turns, (total.get(turns) || 0) + 1); } } finally { p.end(); } };
        await Promise.all([...Array.from({ length: 20 }, bg), ...Array.from({ length: walks }, fg)]);
        return { firstTen, fgUnits, maxTotal: Math.max(0, ...total.values()) };
      } finally { on = false; reg._setHelperClockForTest(null); await new Promise((r) => setImmediate(() => setImmediate(r))); }
    };
    const fgr = await fgOf(REG);
    const MW = M.load('src/server/artifact-registry.js', anchored(RSRC, '  if (foreground) {\n', '  if (false) {\n', 'B-360d the walk as background'), 'b360d-walk-bg');
    const fgc = MW ? await fgOf(MW) : null;
    ok(fgr.firstTen >= 50 && fgr.maxTotal <= 23, 'B-360d (r1339): a person\'s WALK beside TWENTY background folds keeps its own share of every iteration — ≥ 50 units of 1 ms in its first ten iterations — and an iteration\'s total stays one budget (≤ 20 ms + one unit of each)', fgr);
    ok(!!fgc && fgc.firstTen < 20, 'RED — the walk as a background stretch (the tip before this rule): it waits behind the twenty folds — under 20 units in its first ten iterations — the leg above goes red there', fgc);
    // ITS READ'S MUST: THREE walks at once (three windows re-attached) share ONE foreground share — an iteration still holds one budget;
    // RED: a share per walk (the first cut of this rule) — three walks hold 30 ms beside the background's 10
    const fg3 = await fgOf(REG, 3);
    const PERWALK = "    const fgDue = () => _helperClock() - _fgT0 >= FG_TURN_MS;\n";
    const MPW = M.load('src/server/artifact-registry.js', anchored(RSRC, PERWALK, "    const fgDue = () => _helperClock() - mine >= FG_TURN_MS;\n", 'B-360d a share per walk'), 'b360d-perwalk');
    const fg3c = MPW ? await fgOf(MPW, 3) : null;
    ok(fg3.firstTen >= 50 && fg3.maxTotal <= 23, 'B-360d: THREE walks beside the twenty folds share ONE foreground share — ≥ 50 walk units in their first ten iterations, and no iteration over one budget (≤ 20 ms + one unit of each)', fg3);
    ok(!!fg3c && fg3c.maxTotal >= 30, 'RED — a share per walk: three walks hold ≥ 30 ms of one iteration beside the background — the leg above goes red there', fg3c);
  }
  // (l2) r1384 (1) — THE PREFETCH's READS RIDE THE PERSON's SHARE: a history open awaits them (inside its 2 s bound), so once a helper's
  // read is in, its slices run as FOREGROUND — the person's share is live while they run (never a crawl behind two live folds);
  // RED: the reads in the background's share (the tip before this small)
  {
    const readShareOf = async (reg, aid) => {
      reg.configure({ activeSessions: () => new Map(), log: quiet });
      helper(aid, 'toolu_' + aid, 'Prefetch ' + aid, { mb: 0.2, writes: [{ atMb: 0.1, file: CWD + '/pf/' + aid + '.md' }] });
      const s = mk('PF' + aid), realRead = C.readJsonlBoundedParsedPagedAsync, seen = [];
      let after = false, on = true;
      C.readJsonlBoundedParsedPagedAsync = function (...x) { return realRead.apply(this, x).then((v) => { after = true; return v; }); };
      const spin = () => { if (!on) return; if (after) seen.push(reg._helperShareForTest().fgLive); setImmediate(spin); };
      let r = null;
      try { setImmediate(spin); r = await reg.helperPrefetch(s, [agentUse('toolu_' + aid, 'Prefetch ' + aid, 140), ends('toolu_' + aid, aid, 141)]); if (r && r.done) await r.done; }
      finally { on = false; C.readJsonlBoundedParsedPagedAsync = realRead; }
      return { read: !!(r && r.ops && r.ops.size === 1), fgSeen: seen.some((x) => x > 0), samples: seen.length };
    };
    const rs = await readShareOf(REG, 'pf1');
    const READ_FG = "  const out = [], pace = pacer({ foreground: !!(fg && fg.on) });";
    const MBG = M.load('src/server/artifact-registry.js', anchored(RSRC, READ_FG, '  const out = [], pace = pacer();', 'r1384 the reads in the background share'), 'r1384-read-bg');   // the control writes the reads' old pacer back on purpose — stale-pins: kept
    const rsc = MBG ? await readShareOf(MBG, 'pf2') : null;
    REG.configure({ activeSessions: () => new Map(), log: quiet });
    ok(gateOf(rs.read) && gateOf(rs.fgSeen) && rs.samples > 0, 'r1384 (1): the rebuild\'s prefetch READS a helper and its slices take the PERSON\'s share (the foreground share is live while they run)', rs);
    ok(!!rsc && gateOf(rsc.read) && !rsc.fgSeen, 'CONTROL the reads in the background\'s share (the tip before): no foreground share while they run — the leg above can tell', rsc);
  }
  // (m) THE ROWS' ORDER AND THE LAST ROW = the unpaced fold's (the round: counted, never compared) — 600 writes past the 500-row cap,
  // every row's fields but its instants; CONTROL a copy that tags each chunk backwards ⇒ the order differs (the compare can fail)
  {
    const DM = CWD + '/order/';
    helper('a21', 'toolu_T21', 'Order keeper', { mb: 0.2, writes: Array.from({ length: 600 }, (_, i) => ({ atMb: 0.0003 * i, file: DM + `f${i}.md` })) });
    const TM = [agentUse('toolu_T21', 'Order keeper', 120), ends('toolu_T21', 'a21', 121)];
    const factsM = (sx) => { const r = rows(sx), ks = Object.keys(r).filter((k) => k.includes('/order/')); return { n: ks.length, keys: ks.join('|'), last: ks[ks.length - 1], rows: JSON.stringify(ks.map((k) => { const { firstAt: _f, lastAt: _l, ...x } = r[k]; return x; })) }; };
    const sM = await liveOf(REG, 'BM', TM);
    const MU = M.load('src/server/artifact-registry.js', anchored(RSRC, 'const HELPER_TURN_MS = 20,', 'const HELPER_TURN_MS = Infinity,', 'B-360d the pacing off'), 'b360d-unpaced');
    const sU = MU ? await liveOf(MU, 'BMu', TM) : null;
    const MV = M.load('src/server/artifact-registry.js', anchored(RSRC, 'helperTagged(session, list.slice(i, i + HELPER_NOTE_CHUNK), via, state, at)', 'helperTagged(session, list.slice(i, i + HELPER_NOTE_CHUNK).reverse(), via, state, at)', 'B-360d each chunk backwards'), 'b360d-backwards');
    // ITS READ'S SHOULD: the RELEASE's own rows loop (the whole list tagged at once, noted 16 ops at a time) as the second reference
    const ROWS_NOW = RSRC.slice(RSRC.indexOf("      if (!list || !list.length) continue;\n"), RSRC.indexOf("    }\n  }).catch((e) => { deps.log.warn?.(`[artifacts] a helper's rows failed"));
    const ROWS_REL = "      const ops = list && list.length ? helperTagged(session, list, via, state, at) : [], pace = pacer();\n      for (let i = 0; i < ops.length; i += HELPER_NOTE_CHUNK) { if (pace.due()) await pace.turn(); if (!stands(session)) return; noteOps(session, ops.slice(i, i + HELPER_NOTE_CHUNK)); }\n";
    const MREL = ROWS_NOW.length > 200 ? M.load('src/server/artifact-registry.js', anchored(RSRC, ROWS_NOW, ROWS_REL, 'B-360d the release\'s rows loop'), 'b360d-release-rows') : null;
    const sRel = MREL ? await liveOf(MREL, 'BMrel', TM) : null;
    const sV = MV ? await liveOf(MV, 'BMv', TM) : null;
    REG.configure({ activeSessions: () => new Map(), log: quiet });
    const fa = factsM(sM), fu = sU ? factsM(sU) : null, fv = sV ? factsM(sV) : null, fr = sRel ? factsM(sRel) : null;
    ok(fa.n === 500 && !!fu && !!fr && fa.keys === fu.keys && fa.last === fu.last && fa.rows === fu.rows && fa.keys === fr.keys && fa.last === fr.last && fa.rows === fr.rows, 'B-360d: the rows\' ORDER, every row\'s fields and THE LAST ROW equal the unpaced fold\'s AND the release\'s own rows loop\'s — 600 helper writes past the 500-row cap', { n: fa.n, last: fa.last, sameKeys: !!fu && fa.keys === fu.keys, sameRows: !!fu && fa.rows === fu.rows, release: !!fr && fa.keys === fr.keys && fa.rows === fr.rows });
    ok(!!fv && fv.keys !== fu.keys, 'CONTROL each chunk tagged backwards: the rows\' order differs — the compare above can fail', { same: !!fv && !!fu && fv.keys === fu.keys });
  }
  // (n) A CONVERSATION REMOVED BETWEEN THE NEW HOPS (as its helper's read ends, before the rows' first iteration) gets NO row and NO
  // save — the stands() after the rows' first turn; RED: a copy without it notes the rows
  {
    const goneOf = async (reg, aid) => {
      helper(aid, 'toolu_' + aid, 'Gone ' + aid, { mb: 0.05, writes: [{ atMb: 0.01, file: CWD + '/gone/' + aid + '.md' }] });
      const s = mk('G' + aid, { sockName: 'cw-g' + aid }), live = new Map([['sess-g' + aid, s]]), writes = [];
      reg.configure({ activeSessions: () => live, sessionMeta: () => ({ readSessionMeta: () => null, writeSessionMeta: (n) => writes.push(n) }), log: quiet });
      const realRead = C.readJsonlBoundedParsedPagedAsync;
      C.readJsonlBoundedParsedPagedAsync = function (...x) { return realRead.apply(this, x).then((v) => { live.delete('sess-g' + aid); return v; }); };   // removed as the read ends: between the new hops
      try { for (const r of [agentUse('toolu_' + aid, 'Gone ' + aid, 130), ends('toolu_' + aid, aid, 131)]) reg.observe(s, r); await reg.helperSettled(s); }
      finally { C.readJsonlBoundedParsedPagedAsync = realRead; }
      const timer = !!s._artifactsTimer; clearTimeout(s._artifactsTimer);
      reg.configure({ activeSessions: () => new Map(), sessionMeta: null, log: quiet });
      return { rows: Object.keys(rows(s)).length, saveDue: timer, writes: writes.length };
    };
    const gn = await goneOf(REG, 'a22');
    const MG = M.load('src/server/artifact-registry.js', anchored(RSRC, '      await pace.turn();\n      if (!goes()) return;\n', '      await pace.turn();\n', 'B-360d no stands after the rows\' first turn'), 'b360d-nostands');
    const gc = MG ? await goneOf(MG, 'a23') : null;
    REG.configure({ activeSessions: () => new Map(), log: quiet });
    ok(gn.rows === 0 && !gn.saveDue && gn.writes === 0, 'B-360d: a conversation removed between the new hops (its helper\'s read ended, the rows not begun) gets NO row and NO save due', gn);
    ok(!!gc && gc.rows >= 1, 'RED — no stands() after the rows\' first turn: the gone conversation gets its row — the leg above goes red there', gc);
  }
}

console.log('⑥ B-54e3: WHERE a helper\'s transcript is, is looked up OFF the hub\'s loop — the subagents folder, and the side file of each agent in it');
{
  const RSRC = fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8'), HSRC = fs.readFileSync(path.join(REPO, 'src/harnesses/helper-transcripts.js'), 'utf8');
  const Hc = require(path.join(REPO, 'src/harnesses')).harnessOf('claude'), realDoor = Hc.helperTranscriptsOf;
  const SID6 = '7c0e0b8e-2222-4222-8333-944455556666', DIR6 = path.join(path.dirname(path.dirname(SUB)), SID6), SUB6 = path.join(DIR6, 'subagents'), N6 = 12;
  fs.mkdirSync(SUB6, { recursive: true });
  const of6 = (r) => ({ ...r, sessionId: SID6 }), file6 = (i) => `${CWD}/look/f${i}.md`, has = (s, i) => !!(s._artifacts || {})[':' + file6(i)];
  for (let i = 0; i < N6; i++) agent(SUB6, `l${i}`, { agentType: 'general-purpose', description: `Look ${i}`, toolUseId: `toolu_L${i}` }, [of6(side(`l${i}`, `toolu_LW${i}`, 'Write', { file_path: file6(i), content: 'x' }, 3))]);
  const task6 = (i) => [of6(use(`toolu_L${i}`, 'Agent', { description: `Look ${i}`, prompt: 'go', subagent_type: 'general-purpose' }, 10)), of6(res(`toolu_L${i}`, 11, 'done', { toolUseResult: { status: 'completed', agentId: `l${i}` } }))];
  const all6 = Array.from({ length: N6 }, (_, i) => task6(i)).flat();
  const live6 = (reg, id) => { const s = mk(id, { claudeSessionId: SID6 }); reg.configure({ activeSessions: () => new Map([[id, s]]), log: quiet }); return s; };
  const ended = async (reg, s, recs) => { for (const r of recs) reg.observe(s, r); await reg.helperSettled(s); return s; };
  const open6 = async (reg, id, recs, log = quiet) => { const s = mk(id, { claudeSessionId: SID6, _normalizer: null, _artifacts: null }); reg.configure({ activeSessions: () => new Map(), log }); await N.rebuildHistory(s, id, recs); return s; };
  // the look's own calls: everything but the transcripts (a .jsonl is the pager's, ⑤ above)
  const looksOf = (list) => list.filter((x) => !x.endsWith('.jsonl')), lists = (list) => list.filter((x) => x === 'readdir subagents').length, sides = (list, k) => list.filter((x) => x.startsWith(k + ' ') && x.endsWith('.meta.json')).length;
  const facts = (e) => ({ sync: looksOf(e.sync).slice(0, 4), lists: lists(e.prom), stats: sides(e.prom, 'stat'), reads: sides(e.prom, 'readFile') });
  // a disk that stands: every read of a side file waits for `open()`; `run` is handed it, and it is opened at the end whatever happened
  const standing = async (run) => {
    let open = null; const gate = new Promise((r) => { open = r; }), real = fs.promises.readFile;
    fs.promises.readFile = function (p0, ...a) { return typeof p0 === 'string' && p0.startsWith(SUB6) ? gate.then(() => real.call(this, p0, ...a)) : real.call(this, p0, ...a); };
    try { return await run(open); } finally { open(); fs.promises.readFile = real; }
  };

  // the door of a copy of the hook that has asked nothing yet (what a look learned stays with the copy it ran in)
  let doors = 0; const fresh = () => M.load('src/harnesses/helper-transcripts.js', HSRC, 'fresh-' + (++doors), { same: true });
  const through = async (mod, run) => { try { Hc.helperTranscriptsOf = mod.claude; return await run(); } finally { Hc.helperTranscriptsOf = realDoor; } };

  // (a) LIVE: a helper's end makes no call on this thread; the next end asks each side file one stat and reads none again
  const s1 = live6(REG, 'H1');
  const e1 = await spied(DIR6, () => ended(REG, s1, task6(0))), e2 = await spied(DIR6, () => ended(REG, s1, task6(1)));
  ok(looksOf(e1.sync).length === 0 && looksOf(e2.sync).length === 0 && lists(e1.prom) === 1 && has(s1, 0) && has(s1, 1), 'live, two helpers end: no call of this thread on their folder, their rows land', { first: facts(e1), second: facts(e2), rows: shape(s1._artifacts) });
  ok(sides(e1.prom, 'readFile') === N6 && sides(e2.prom, 'readFile') === 0 && sides(e2.prom, 'stat') === N6, `…the first end reads the ${N6} side files, the next asks each one stat and reads none`, { first: facts(e1), second: facts(e2) });
  const LOOK = '  return Promise.all(each(look)).then((all) => all.flat(), () => []);\n';
  const ONLOOP = M.load('src/harnesses/helper-transcripts.js', anchored(HSRC, LOOK,   // the disk half of the door as the base had it, for the conversation's own folder
    "  const dir = path.join(require('os').homedir(), '.claude', 'projects', projDirOf(ctx.cwd), under(ended[0]), 'subagents');\n  if (!fs.existsSync(dir)) return [];\n"
    + "  const agents = fs.readdirSync(dir).filter((n) => /^agent-[\\w-]+\\.jsonl$/.test(n)).map((n) => ({ file: path.join(dir, n), meta: JSON.parse(fs.readFileSync(path.join(dir, n.replace(/\\.jsonl$/, '.meta.json')), 'utf8')) }));\n"
    + "  return ends.flatMap(({ tuid }) => agents.filter((a) => a.meta.toolUseId === tuid).map((a) => ({ file: a.file, via: { kind: 'subagent', name: nameOf(a.meta) } })));\n", 'the look on the loop'), 'look-on-loop');
  let e3 = null, s3 = null;
  try { Hc.helperTranscriptsOf = ONLOOP.claude; s3 = live6(REG, 'H3'); e3 = await spied(DIR6, () => ended(REG, s3, task6(0))); } finally { Hc.helperTranscriptsOf = realDoor; }
  ok(looksOf(e3.sync).length >= N6 + 2 && has(s3, 0), `RED (the look on the loop, as it was): ${looksOf(e3.sync).length} calls of this thread for one helper's end — and a hook that answers a list at once is served as before`, facts(e3));
  const KEEP = '  const F = keptOf(dir);\n', NOTHING = M.load('src/harnesses/helper-transcripts.js', anchored(HSRC, KEEP, '  const F = { sides: new Map(), list: null, at: null, first: null, still: false, nth: 0, from: 0, out: null };\n', 'nothing kept'), 'nothing-kept');
  const { s4, e4 } = await through(NOTHING, async () => { const s = live6(REG, 'H4'); await ended(REG, s, task6(0)); return { s4: s, e4: await spied(DIR6, () => ended(REG, s, task6(1))) }; });
  ok(sides(e4.prom, 'readFile') === N6 && has(s4, 1), 'RED (no side file kept): the second end reads them all again', facts(e4));

  // (b) A DISK THAT STANDS UNDER THE LOOK: the loop goes on, and so do the conversation's own rows; the helper's land when it answers
  const held = await through(fresh(), () => standing(async (open) => {
    const s = live6(REG, 'H5'); for (const r of task6(2)) REG.observe(s, r);
    REG.observe(s, of6(use('toolu_OWN6', 'Write', { file_path: CWD + '/look/own.md', content: 'x' }, 12)));
    for (let k = 0; k < 50; k++) await new Promise((r) => setImmediate(r));
    const before = { helper: has(s, 2), own: !!(s._artifacts || {})[':' + CWD + '/look/own.md'] };
    open(); await REG.helperSettled(s);
    return { before, after: has(s, 2) };
  }));
  ok(!held.before.helper && held.before.own && held.after, 'a disk that stands under the look: fifty turns of the loop go by, the conversation\'s own write is a row meanwhile; the helper\'s row lands once the disk answers', held);

  // (c) A HISTORY OPEN that names twelve helpers lists their folder ONCE and reads each side file once, none of it on this thread
  let r5 = null, r6 = null;
  REG._setHelperPrefetchMsForTest(60000);   // a slow machine's long read never cuts the legs that judge what is asked
  const o5 = await through(fresh(), () => spied(DIR6, async () => { r5 = await open6(REG, 'H6', all6); }));
  const ALONE = M.load('src/server/artifact-registry.js', anchored(RSRC, 'const state = { runs, looked: new Map(), chain: null }', 'const state = { runs, chain: null }', 'each end its own listing'), 'look-each');
  ALONE._setHelperPrefetchMsForTest(60000);
  const o6 = await through(fresh(), () => spied(DIR6, async () => { r6 = await open6(ALONE, 'H7', all6); }));
  const twelve = (s) => Array.from({ length: N6 }, (_, i) => has(s, i)).every(Boolean);
  ok(looksOf(o5.sync).length === 0 && lists(o5.prom) === 1 && sides(o5.prom, 'readFile') === N6 && twelve(r5), `a history that names ${N6} helpers: their folder is listed once, each side file read once, no call of this thread; their rows are all here`, { ...facts(o5), rows: shape(r5._artifacts) });
  ok(lists(o6.prom) === N6 && sides(o6.prom, 'stat') === N6 * N6 && shape(r6._artifacts) === shape(r5._artifacts), `RED (each end its own listing, as it was): ${lists(o6.prom)} listings and ${sides(o6.prom, 'stat')} dates asked for the same rows`, facts(o6));

  // (d) …AND THE LOOK STANDS INSIDE THE OPEN'S BOUND: with the disk standing the history opens, says what it left, and the next open has it
  const boundOf = (reg, id, wait) => standing(async (open) => {
    const told = []; let opened = false, s = null;
    reg._setHelperPrefetchMsForTest(30);
    const p = open6(reg, id, task6(4), { log: (m) => told.push(String(m)), warn() {} }).then((x) => { s = x; opened = true; });
    for (const t0 = performance.now(); !opened && performance.now() - t0 < wait;) await new Promise((r) => setTimeout(r, 5));
    const inBound = opened; open(); await p;
    reg._setHelperPrefetchMsForTest(60000);
    return { inBound, row: has(s, 4), told: told.filter((m) => /the history opened before/.test(m)) };
  });
  const { b7, again } = await through(fresh(), async () => ({ b7: await boundOf(REG, 'H8', 20000), again: await open6(REG, 'H9', task6(4)) }));
  ok(b7.inBound && !b7.row && b7.told.length === 1 && b7.told[0].includes('before 1 of 1 ended helpers or workflows were looked up (') && has(again, 4), 'the disk standing under the look of a history open: it opens at its bound and says the one it left; the next open has its row', { ...b7, again: has(again, 4) });
  const INWALK = M.load('src/server/artifact-registry.js', anchored(RSRC, 'if (!Array.isArray(named)) looks.push({ rec, named: state.chain = named.then(dated), home: false });', 'if (!Array.isArray(named)) { looks.push({ rec, named: named.then(dated), home: false }); await named; }', 'the look inside the walk'), 'look-in-walk');
  const b8 = await through(fresh(), () => boundOf(INWALK, 'H10', 400));
  ok(!b8.inBound, 'RED (the look awaited in the walk, outside the bound): the open waits for the disk', b8);

  // (e) A SIDE FILE THAT COULD NOT BE READ is not kept as one that names nobody: the helper's next record finds it
  const unread = async (door, id) => {
    const real = fs.promises.readFile, s = live6(REG, id); let failed = 0;
    fs.promises.readFile = function (p0, ...a) { if (typeof p0 === 'string' && p0.endsWith('agent-l5.meta.json') && !failed) { failed++; return Promise.reject(Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' })); } return real.call(this, p0, ...a); };
    try { Hc.helperTranscriptsOf = door; await ended(REG, s, task6(5)); const first = has(s, 5); await ended(REG, s, [of6(note('toolu_L5', 14))]); return { failed, first, then: has(s, 5) }; } finally { fs.promises.readFile = real; Hc.helperTranscriptsOf = realDoor; }
  };
  const u1 = await unread(fresh().claude, 'H11'), KEPT = M.load('src/harnesses/helper-transcripts.js', anchored(HSRC, '  if (meta) sides.set(f, side);\n', '  sides.set(f, side);\n', 'an unread side file kept'), 'unread-kept'), u2 = await unread(KEPT.claude, 'H12');
  ok(u1.failed === 1 && !u1.first && u1.then, 'a side file whose read failed once is read again at the helper\'s next record: its row lands', u1);
  ok(u2.failed === 1 && !u2.first && !u2.then, 'RED (what the failed read said is kept): the helper is never found', u2);
  // (f) what is kept is what the folder holds: an agent gone from it is let go at the next look
  const HK = fresh(), sidesKept = () => (HK._keptForTest().find((x) => x.dir === SUB6) || {}).sides; let kept0 = null;
  const s9 = live6(REG, 'H13'); await through(HK, () => ended(REG, s9, task6(6))); kept0 = sidesKept();
  for (const x of ['jsonl', 'meta.json']) fs.rmSync(path.join(SUB6, `agent-l${N6 - 1}.${x}`));
  await through(HK, () => ended(REG, s9, task6(7)));
  ok(kept0 === N6 && sidesKept() === N6 - 1 && has(s9, 7), 'the side files kept are the folder\'s: one gone from it is let go at the next look', { kept0, kept1: sidesKept() });

  // ── WHAT A LOOK LEARNED STAYS (主开发 r15894, round 504) ── each scene has a conversation of its own: `n` helpers in a folder whose date is an hour old
  REG.configure({ activeSessions: () => new Map(), log: quiet });
  const PROJ6 = path.dirname(DIR6), turns = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  const made = (k, n, { proj = PROJ6, ago = 3600 } = {}) => {
    const sid = `7c0e0b8e-3333-4222-8333-94445555${String(k).padStart(4, '0')}`, sub = path.join(proj, sid, 'subagents'), id = (i) => `m${k}x${i}`, own = (r) => ({ ...r, sessionId: sid });
    const file = (i) => `${CWD}/made${k}/f${i}.md`, aged = (dir = sub) => { const t = Date.now() / 1000 - ago; fs.utimesSync(dir, t, t); };
    const add = (i, at = sub, names = { toolUseId: 'toolu_' + id(i) }) => agent(at, id(i), { agentType: 'general-purpose', description: `Made ${i}`, ...names }, [own(side(id(i), 'toolu_w' + id(i), 'Write', { file_path: file(i), content: 'x' }, 3))]);
    fs.mkdirSync(sub, { recursive: true }); for (let i = 0; i < n; i++) add(i); aged();
    const task = (i) => [own(use('toolu_' + id(i), 'Agent', { description: `Made ${i}`, prompt: 'go', subagent_type: 'general-purpose' }, 10)), own(res('toolu_' + id(i), 11, 'done', { toolUseResult: { status: 'completed', agentId: id(i) } }))];
    const there = (s, i) => !!(s && (s._artifacts || {})[':' + file(i)]);
    return { sub, own, file, add, aged, task, there, all: () => Array.from({ length: n }, (_, i) => task(i)).flat(), rows: (s) => Array.from({ length: n }, (_, i) => there(s, i)).filter(Boolean).length,
      live: (name) => mk(name, { claudeSessionId: sid }), open: async (name, recs) => { const s = mk(name, { claudeSessionId: sid, _normalizer: null, _artifacts: null }); await N.rebuildHistory(s, name, recs); return s; } };
  };
  // a disk that answers `n` calls under `root` (of those `hit` names) and then stands, until `give(more)`
  const slowly = async (root, n, run, hit = () => true) => {
    const waits = [], calls = [], undo = []; let left = n, out = 0, most = 0;
    const give = (k) => { left = k; while (left > 0 && waits.length) { left--; waits.shift()(); } };
    for (const k of ['access', 'readdir', 'stat', 'readFile']) {
      const real = fs.promises[k]; undo.push(() => { fs.promises[k] = real; });
      fs.promises[k] = async function (p0, ...a) {
        if (typeof p0 !== 'string' || !(p0 === root || p0.startsWith(root + path.sep)) || !hit(k, path.relative(root, p0) || '.')) return real.call(this, p0, ...a);
        calls.push(`${k} ${path.relative(root, p0) || '.'}`); out++; most = Math.max(most, out);
        try { if (left > 0) left--; else await new Promise((r) => waits.push(r)); return await real.call(this, p0, ...a); } finally { out--; }
      };
    }
    try { return await run({ give, calls, stands: () => waits.length > 0, most: () => most, lists: () => calls.filter((x) => x === 'readdir .').length }); } finally { give(Infinity); for (const u of undo) u(); }
  };
  // …and what its journal line says it left → {s, told}
  const openAt = async (reg, v, name, recs, when) => {
    const told = [];
    reg.configure({ activeSessions: () => new Map(), log: { log: (m) => told.push(String(m)), warn() {} } });
    const s = await boundAt(reg, () => v.open(name, recs), when);
    return { s, told: told.filter((m) => /the history opened before/.test(m)).map((m) => m.replace(/^.*the history opened (before .*?) \(.*$/s, '$1')) };
  };
  const hookCut = (from, to, tag) => M.load('src/harnesses/helper-transcripts.js', anchored(HSRC, from, to, tag), tag), regCut = (from, to, tag) => { const m = M.load('src/server/artifact-registry.js', anchored(RSRC, from, to, tag), tag); m._setHelperPrefetchMsForTest(60000); return m; };

  // (g) LATE AT TWO OPENS IN A ROW: twelve helpers on a disk that answers eight calls an open. The first has no helper's row; the second, as slow, has them all
  const twice = (k, mod, reg = REG) => through(mod, () => {
    const v = made(k, 12), read0 = reg.helperReadStats().read;
    return slowly(v.sub, 8, async (d) => {
      const a = await openAt(reg, v, 'G1-' + k, v.all(), () => until(d.stands));
      d.give(Infinity); await until(() => reg.helperReadStats().read >= read0 + 12); await turns(50);   // what the first left goes on, to its end
      d.give(8);
      const b = await openAt(reg, v, 'G2-' + k, v.all(), () => until(d.stands));
      return { first: v.rows(a.s), told1: a.told, second: v.rows(b.s), told2: b.told };
    });
  });
  const g1 = await twice(1, fresh()), g2 = await twice(2, NOTHING), g3 = await twice(3, hookCut(' F.list = out;\n', ' F.list = null;\n', 'no-list-kept'));
  ok(g1.first === 0 && g1.told1.join() === 'before 12 of 12 ended helpers or workflows were looked up' && g1.second === 12, 'a look late at the first open: it goes on, and the second open, on a disk as slow, has all twelve rows', g1);
  ok(g1.told2.join() === 'before 6 of 12 helper transcripts were read', '…of the transcripts whose date it did not get to ask it shows what was read last, and says how many', g1.told2);
  ok(g2.first === 0 && g2.second === 0 && g2.told2.join() === g1.told1.join(), 'RED (nothing kept, as it was): the second open starts from nothing and has none either', g2);
  ok(g3.second === 0, 'RED (the side files kept, not the list): asking each one\'s date again passes the bound again', g3);
  const g4 = await twice(4, fresh(), regCut('    for (const file of last) if (!now.has(file) && _helperOps.has(file)) now.set(file, _helperOps.get(file).ops);\n', '', 'no-last-read'));
  ok(g4.second === 6, 'RED (a transcript whose date was not asked shows nothing): six of twelve, at every open', g4);

  // (h) A LOOK UNDER WAY IS JOINED: a second open while the first one's look stands begins no other
  const joined = (k, mod) => through(mod, () => {
    const v = made(k, 3);
    return slowly(v.sub, 4, async (d) => {
      const a = await openAt(REG, v, 'J1-' + k, v.all(), () => until(d.stands)), b = await openAt(REG, v, 'J2-' + k, v.all(), () => turns(20));
      d.give(Infinity); const c = await v.open('J3-' + k, v.all());
      return { rows: [a.s, b.s, c].map(v.rows), lists: d.lists() };
    });
  });
  const j1 = await joined(5, fresh()), j2 = await joined(6, hookCut('  while (past && F.out) await F.out;', '', 'not-joined'));
  ok(j1.rows.join() === '0,0,3' && j1.lists === 1, 'two opens on a standing disk and one after it: the folder is listed once in all, the third has the rows', j1);
  ok(j2.rows[2] === 3 && j2.lists >= 2, `RED (each open its own look): ${j2.lists} listings`, j2);

  // (i) ONE CALL AT A TIME IN THE WHOLE HUB: three conversations whose helpers end on a disk that stands hold one disk thread
  const crowd = async (k, reg) => {
    const vs = [0, 1, 2].map((i) => made(k + i, 1)), ss = vs.map((v, i) => v.live(`C${k + i}`));
    reg.configure({ activeSessions: () => new Map(ss.map((s, i) => [`C${k + i}`, s])), log: quiet });
    return slowly(PROJ6, 0, async (d) => {
      vs.forEach((v, i) => { for (const r of v.task(0)) reg.observe(ss[i], r); });
      await until(d.stands); await turns(50); const out = d.calls.length;
      d.give(Infinity); await Promise.all(ss.map((s) => reg.helperSettled(s)));
      return { out, most: d.most(), rows: vs.map((v, i) => v.there(ss[i], 0)) };
    });
  };
  const c1 = await crowd(10, REG), c2 = await crowd(13, regCut('const oneHelperCall = (fn) => {', 'const oneHelperCall = (fn) => { return fn();', 'no-turn'));
  ok(c1.out === 1 && c1.most === 1 && c1.rows.every(Boolean), 'three conversations, one standing disk: one call is out in all; their rows land once it answers', c1);
  ok(c2.out === 3 && c2.rows.every(Boolean), 'RED (each conversation its own call, as it was): three are out', c2);

  // (j) A DISK THAT STANDS AT ANY OF THE CALLS, not the read alone: the conversation's own row lands, a history open ends at its bound, the helper's row comes with the answer
  const stood = []; let kj = 20;
  for (const [what, kind, at] of [['is the folder there', 'access', /^\.$/], ['the folder\'s date', 'stat', /^\.$/], ['the listing', 'readdir', /^\.$/], ['a side file\'s date', 'stat', /\.meta\.json$/], ['a side file\'s read', 'readFile', /\.meta\.json$/], ['the transcript\'s date', 'stat', /\.jsonl$/]]) {
    const k = ++kj, v = made(k, 1), s = v.live('K' + k), OWN = `${CWD}/made${k}/own.md`;
    stood.push({ what, ...await slowly(v.sub, 0, async (d) => {
      REG.configure({ activeSessions: () => new Map([['K' + k, s]]), log: quiet });
      for (const r of [...v.task(0), v.own(use('toolu_own' + k, 'Write', { file_path: OWN, content: 'x' }, 12))]) REG.observe(s, r);
      const stands = await until(d.stands); await turns(20);
      const helper = v.there(s, 0), own = !!(s._artifacts || {})[':' + OWN], o = await openAt(REG, v, 'KO' + k, v.task(0), () => turns(20));
      d.give(Infinity); await REG.helperSettled(s);
      return { stands, helper, own, opened: v.rows(o.s), told: o.told.length, after: v.there(s, 0) };
    }, (c, p) => c === kind && at.test(p)) });
  }
  ok(stood.length === 6 && stood.every((r) => r.stands && !r.helper && r.own && r.opened === 0 && r.told === 1 && r.after), `a disk that stands at any of the look's calls (${stood.map((r) => r.what).join(', ')}): the same`, stood);

  // (k) A CONVERSATION WHOSE OWN PROJECT FOLDER HAS NONE: every project folder is asked once, the one found is kept for its next helper
  const walked = (k, mod) => through(mod, async () => {
    const v = made(k, 2, { proj: path.join(path.dirname(PROJ6), '-opt-elsewhere') }), s = v.live('W' + k), walks = [];
    REG.configure({ activeSessions: () => new Map([['W' + k, s]]), log: quiet });
    for (const i of [0, 1]) walks.push((await spied(path.dirname(PROJ6), () => ended(REG, s, v.task(i)))).prom.filter((x) => x === 'readdir .').length);
    return { walks, rows: v.rows(s) };
  });
  const w1 = await walked(30, fresh()), w2 = await walked(31, hookCut('  if (known && await isThere(known, call)) return known;\n', '', 'not-found-again'));
  ok(w1.walks.join() === '1,0' && w1.rows === 2, 'a conversation filed under another project folder: the folders are walked for its first helper, not for the next; both rows land', w1);
  ok(w2.walks.join() === '1,1' && w2.rows === 2, 'RED (the folder found is not kept): walked for each', w2);

  // (l) A WORKFLOW RUN'S FOLDER THAT STANDS: the helper that ended before it has its row in that open; the run's come with the next, its folder listed once in all
  const flow = (k, reg, most, n = 1, reads = n) => through(fresh(), () => {   // `most`: how long `reads` of the helpers' reads are waited for (a red never makes them); `n` helpers end before the run
    const v = made(k, n), wf = 'wf_made' + k, run = path.join(v.sub, 'workflows', wf), recs = [...v.all(), v.own(res('toolu_WF' + k, 20, 'Workflow launched. Run ID: ' + wf)), v.own(note('toolu_WF' + k, 22))];
    fs.mkdirSync(run, { recursive: true }); for (const i of [n, n + 1]) v.add(i, run, {}); v.aged(); v.aged(run);
    const read0 = reg.helperReadStats().read, three = (s) => Array.from({ length: n + 2 }, (_, i) => v.there(s, i)).join();
    return slowly(run, 0, async (d) => {
      const a = await openAt(reg, v, 'F1-' + k, recs, async () => { await until(d.stands); await until(() => reg.helperReadStats().read >= read0 + reads, most); await turns(50); });
      d.give(Infinity); const b = await v.open('F2-' + k, recs), c = await v.open('F3-' + k, recs);
      return { first: three(a.s), told: a.told, then: [three(b), three(c)], lists: d.lists() };
    });
  });
  const READS = '    for (const { named } of looks) for (const { file } of await named) await read(file);';
  const f1 = await flow(32, REG, 4000), f2 = await flow(33, regCut(READS, '    await Promise.all(looks.map((l) => l.named));\n' + READS, 'reads-after-the-last-look'), 60);
  const f3 = await flow(42, regCut('oneHelperRead(async () => keptOf() || helperFileRead(', 'oneHelperRead(async () => await oneHelperCall(() => require(\'fs\').promises.stat(file)) && keptOf() || helperFileRead(', 'date-asked-twice'), 60);
  ok(f1.first === 'true,false,false' && f1.told.join() === 'before 1 of 2 ended helpers or workflows were looked up' && f1.then.join(' ') === 'true,true,true true,true,true' && f1.lists === 1, 'a list is read as it lands: the helper\'s row is in the open that left the run\'s; the next opens have all three, the run\'s folder listed once', f1);
  ok(f2.first === 'false,false,false', 'RED (the reads behind the last look): the run\'s folder keeps the helper\'s row out too', f2);
  ok(f3.first === 'false,false,false', 'RED (a transcript\'s date asked again in its read\'s turn): that call waits behind the run\'s look, and the row with it', f3);
  const f4 = await flow(43, REG, 4000, 2), f5 = await flow(44, regCut('const dated = (list) => { for (const { file } of list) if (!dates.has(file)) dates.set(file, helperDate(file)); return list; };', 'const dated = (list) => list;', 'date-by-date'), 4000, 2, 1);
  ok(f4.first === 'true,true,false,false' && f4.told.join() === 'before 1 of 3 ended helpers or workflows were looked up', 'two helpers ended before the run: a landed list\'s dates are asked before the next look begins, and both have their rows', f4);
  ok(f5.first === 'true,false,false,false', 'RED (the dates asked one after another): the second helper\'s waits behind the run\'s look', f5);
  // …AND MANY RUNS ON A SLOW DISK: an end the bound comes before stands as its folder's last list had it, its transcripts as they were last read
  const runs = (k, reg) => through(fresh(), () => {
    const v = made(k, 0), recs = [0, 1, 2, 3].flatMap((i) => {
      const wf = `wf_many${k}x${i}`, run = path.join(v.sub, 'workflows', wf), tuid = `toolu_WF${k}x${i}`;
      fs.mkdirSync(run, { recursive: true }); v.add(i, run, {}); v.aged(run);
      return [v.own(res(tuid, 20 + i, 'Workflow launched. Run ID: ' + wf)), v.own(note(tuid, 30 + i))];
    });
    v.aged(); const four = (s) => [0, 1, 2, 3].map((i) => v.there(s, i)).join();
    reg.configure({ activeSessions: () => new Map(), log: quiet });   // the rebuilds' helper seam is this copy's from the first open on
    return slowly(v.sub, 0, async (d) => {
      d.give(Infinity); const a = await v.open('R1-' + k, recs);
      d.give(4); const b = await openAt(reg, v, 'R2-' + k, recs, () => until(d.stands));   // is it there, its date, the first run's date, the date of its agent's transcript
      return { first: four(a), then: four(b.s), told: b.told, same: shape(a._artifacts) === shape(b.s._artifacts) };
    });
  });
  const r1 = await runs(45, REG), r2 = await runs(46, regCut('    for (const l of looks) if (!l.home) {', '    for (const l of []) if (!l.home) {', 'no-last-list'));
  ok(r1.first === 'true,true,true,true' && r1.then === r1.first && r1.same && r1.told.join() === 'before 3 of 4 ended helpers or workflows were looked up', 'four runs, and an open that got to the first alone: the other three stand as the last look had them, and the open says they were not looked up', r1);
  ok(r2.first === r1.first && r2.then === 'true,false,false,false', 'RED (an end not looked up shows nothing): the later runs are left out, at every open', r2);

  // (m) A HELPER THAT ENDS LIVE WHILE THE SAME CONVERSATION IS REBUILT: each door's rows are there, once
  const m1 = await through(fresh(), () => {
    const v = made(34, 3), s = v.live('LR');
    return slowly(v.sub, 4, async (d) => {
      REG.configure({ activeSessions: () => new Map([['LR', s]]), log: quiet });
      const p = N.rebuildHistory(s, 'LR', [...v.task(0), ...v.task(1)]);
      const stands = await until(d.stands); for (const r of v.task(2)) REG.observe(s, r);
      await turns(20); const before = v.rows(s);
      d.give(Infinity); await p; await REG.helperSettled(s);
      return { stands, before, after: v.rows(s), writes: [0, 1, 2].map((i) => ((s._artifacts || {})[':' + v.file(i)] || {}).writes) };
    });
  });
  ok(m1.stands && m1.before === 0 && m1.after === 3 && m1.writes.join() === '1,1,1', 'a rebuild and a live end over one standing folder: the rebuild\'s two rows and the live one, each counted once', m1);

  // (n) WHAT IS KEPT IS BOUNDED, the folder asked last goes last; (o) a name that comes into the folder is seen, and a folder's date too near proves nothing
  const store = (k, mod) => through(mod, async () => {
    const a = made(k, 3), b = made(k + 1, 3);
    for (const [v, i] of [[a, 0], [b, 0], [b, 1]]) await ended(REG, v.live('S' + k), v.task(i));
    return mod._keptForTest().map((x) => (x.dir === a.sub ? 'a' : 'b') + x.sides).join();
  });
  const n1 = await store(35, fresh()), n2 = await store(37, hookCut('const SIDES_MAX = 20000,', 'const SIDES_MAX = 4,', 'small-store'));
  ok(n1 === 'a3,b3' && n2 === 'b3', 'two folders are kept, the one asked last behind; past the bound the older one goes', { n1, n2 });
  const HF = fresh(), vf = Array.from({ length: 201 }, (_, i) => made(1000 + i, 0)), theirs = () => HF._keptForTest().map((x) => vf.findIndex((v) => v.sub === x.dir));
  for (let i = 0; i < 200; i++) await HF.claude(vf[i].task(0)[1], { cwd: CWD });
  const full = theirs(); await HF.claude(vf[0].task(0)[1], { cwd: CWD }); await HF.claude(vf[200].task(0)[1], { cwd: CWD });
  const past = theirs();
  ok(full.length === 200 && full[0] === 0 && past.length === 200 && past[0] === 2 && past.slice(-2).join() === '0,200', 'folders with no side file at all are bounded too: 200 are kept; the 201st lets go the one asked longest ago, not the first that came', { full: full.length, past: past.length, head: past.slice(0, 2), tail: past.slice(-2) });
  const came = (k, mod) => through(mod, async () => {
    const v = made(k, 2); await v.open('N1-' + k, v.all()); v.add(2);
    return v.there(await v.open('N2-' + k, [...v.all(), ...v.task(2)]), 2);
  });
  REG.configure({ activeSessions: () => new Map(), log: quiet });
  const o1 = await came(39, fresh()), o2 = await came(40, hookCut('const known = past && F.list && F.at === at ? F.list : null', 'const known = past && F.list ? F.list : null', 'date-not-asked'));
  ok(o1 === true && o2 === false, 'a helper that came between two opens is found by the second; RED (the folder\'s date not asked): it is not', { o1, o2 });
  const near = await through(fresh(), async () => { const v = made(41, 2, { ago: -60 }); return (await spied(v.sub, async () => { for (const i of [1, 2]) await v.open('Y' + i, v.all()); })).prom.filter((x) => x === 'readdir .').length; });
  ok(near === 2, 'a folder dated at the look\'s own moment or after it is listed again at the next open', near);
  const ahead = (k, from, to) => through(M.load('src/harnesses/helper-transcripts.js', anchored(anchored(HSRC, 'const YOUNG_MS = 2000;', 'const YOUNG_MS = 1;', 'a short youth ' + k), from, to, 'ahead ' + k), 'ahead-' + k, { same: true }), async () => {
    const v = made(k, 2, { ago: -3600 }), out = [];
    for (const i of [1, 2, 3]) { const s = await spied(v.sub, async () => { out.push(v.rows(await v.open(`A${k}-${i}`, v.all()))); }); out.push(s.prom.filter((x) => x === 'readdir .').length); await new Promise((r) => setTimeout(r, 10)); }
    return out.join();
  });
  const MIN = 'began - Math.min(at, first) >= YOUNG_MS', y1 = await ahead(47, MIN, MIN), y2 = await ahead(48, MIN, 'began - at >= YOUNG_MS');
  ok(y1 === '2,1,2,1,2,0' && y2 === '2,1,2,1,2,1', 'a folder dated an hour ahead of this machine: its list stands once that date has been known for the same while; RED (the date alone): it is listed at every open', { y1, y2 });

  // (p) A SIDE FILE THAT STAYS BROKEN (its writer ended half way): the list stands without it, and an open asks that one again, no other
  const broken = (k, mod) => through(mod, async () => {
    const v = made(k, 3), f = path.join(v.sub, `agent-m${k}x1.meta.json`), whole = fs.readFileSync(f, 'utf8'), asked = [], rows = [];
    fs.writeFileSync(f, whole.slice(0, 20));
    for (const i of [1, 2, 3]) {
      if (i === 3) fs.writeFileSync(f, whole);   // rewritten in place: the folder's date does not move
      const e = await spied(v.sub, async () => { rows.push(v.rows(await v.open(`P${k}-${i}`, v.all()))); }); asked.push(looksOf(e.prom).join(' + '));
    }
    return { rows: rows.join(), second: asked[1], third: asked[2] };
  });
  const p1 = await broken(49, fresh()), p2 = await broken(50, hookCut(' F.list = out;\n', ' F.list = out.every((a) => a.sure) ? out : null;\n', 'whole-or-nothing'));
  const ONE = (k) => `access . + stat . + stat agent-m${k}x1.meta.json + readFile agent-m${k}x1.meta.json`;
  ok(p1.rows === '2,2,3' && p1.second === ONE(49) && p1.third === ONE(49), 'a side file left half written: the others\' rows are here, the next open asks for that one alone, and has its row once it is whole', p1);
  ok(p2.rows === '2,2,3' && /readdir \./.test(p2.second) && /x0\.meta\.json/.test(p2.second) && /x2\.meta\.json/.test(p2.second), 'RED (a list with one such file is not kept): the next open lists the folder and asks every side file again', p2);

  // (q) A LOOK UNDER WAY THAT FAILS while two opens have joined it: the first of them looks, the other joins that one
  const failing = async (k, mod) => {
    const v = made(k, 2), real = fs.promises.stat, end = v.task(0)[1]; let failed = 0, tail = Promise.resolve();
    const call = (fn) => { const p = tail.then(fn); tail = p.then(() => { }, () => { }); return p; };   // one at a time, as the registry's
    fs.promises.stat = function (p0, ...a) { return p0 === v.sub && !failed++ ? Promise.reject(Object.assign(new Error('EIO: i/o error, stat'), { code: 'EIO' })) : real.call(this, p0, ...a); };
    try {
      let got = null; const e = await spied(v.sub, async () => { got = await Promise.all([{}, { looked: new Map() }, { looked: new Map() }].map((x) => mod.claude(end, { cwd: CWD, call, ...x }))); });
      return { failed: failed > 0, got: got.map((x) => x.length).join(), lists: e.prom.filter((x) => x === 'readdir .').length };
    } finally { fs.promises.stat = real; }
  };
  const q1 = await failing(51, fresh()), q2 = await failing(52, hookCut('  while (past && F.out) await F.out;', '  if (past && F.out) await F.out;', 'joined-once'));
  ok(q1.failed && q1.got === '0,1,1' && q1.lists === 1, 'a live end\'s look fails under two opens that joined it: both opens have the helper, the folder listed once', q1);
  ok(q2.got === '0,1,1' && q2.lists === 2, 'RED (joined once): each of the two lists the folder', q2);

  // (r) WHICH LIST STANDS: a live end's look, begun after an open's and ended before it, saw one helper more: the open's older answer does not take its place
  const younger = async (k, mod) => {
    const v = made(k, 2), real = fs.promises.readFile, end = (i) => v.task(i)[1]; let there = null, go = null, held = 0;
    const at = new Promise((r) => { there = r; }), gate = new Promise((r) => { go = r; });
    fs.promises.readFile = function (p0, ...a) { if (String(p0).endsWith(`agent-m${k}x0.meta.json`) && !held++) { there(); return gate.then(() => real.call(this, p0, ...a)); } return real.call(this, p0, ...a); };
    try {
      const open = mod.claude(end(0), { cwd: CWD, looked: new Map() }); await at;
      v.add(2); const live = await mod.claude(end(2), { cwd: CWD }); go(); const older = await open;
      return { live: live.length, older: older.length, kept: [0, 1, 2].map((i) => mod.claude(end(i), { cwd: CWD, kept: true }).length).join(), sides: mod._keptForTest().map((x) => x.sides).join() };
    } finally { go(); fs.promises.readFile = real; }
  };
  const t1 = await younger(53, fresh()), t2 = await younger(54, hookCut('  if (nth < F.from) return out;', '', 'last-to-end'));
  ok(t1.live === 1 && t1.older === 1 && t1.kept === '1,1,1' && t1.sides === '3', 'an open\'s look that ends after a younger one: each has its own answer, and the younger one\'s list stands', t1);
  ok(t2.live === 1 && t2.kept === '1,1,0' && t2.sides === '2', 'RED (the last to end is kept): the third helper is gone from what is kept', t2);
  REG._setHelperPrefetchMsForTest(2000);
  REG.configure({ activeSessions: () => new Map(), log: quiet });
}
console.log('⑦ row B-512b: a history that the hub keeps waits for no file of a helper\'s, and learns them behind its answer');
{
  const until = async (f, n = 2000) => { for (let i = 0; i < n && !f(); i++) await new Promise((r) => setTimeout(r, 5)); return f(); };
  REG._setHelperPrefetchMsForTest(60000);   // who waits is seen to wait
  let nth = 0;
  /** a helper nobody read yet that wrote one document, its transcript's read held → `how` opens over its records → { first: did it come while the read was held, then, file, cards, ops } */
  const held = async (word, how) => {
    CLAUDE.helperFilesBehind = word;
    const k = ++nth, id = `b7${k}`, doc = `${CWD}/behind-${k}.md`, fp = path.join(SUB, `agent-${id}.jsonl`); let go, there; const came = new Promise((r) => { there = r; });
    agent(SUB, id, { agentType: 'general-purpose', description: `Late notes ${k}`, toolUseId: `toolu_B7${k}` }, [side(id, `toolu_L7${k}`, 'Write', { file_path: doc, content: '# late\n' }, 71)]);
    pageHeld = { fp, from: 0, came: () => there(), free: new Promise((r) => { go = r; }) };
    try {
      const recs = [use(`toolu_B7${k}`, 'Agent', { description: `Late notes ${k}`, prompt: 'write it', subagent_type: 'general-purpose' }, 70), res(`toolu_B7${k}`, 72, 'written', { toolUseResult: { status: 'completed', agentId: id } }), use(`toolu_C7${k}`, 'Bash', { command: 'ls' }, 73)];
      let out = 'waits'; const w = how(recs, `B7-${k}`), done = w.open().then(() => { out = 'open'; }); await Promise.race([done, came.then(() => new Promise((r) => setTimeout(r, 400)))]); const first = out;   // (once its read has begun and is held)
      go(); await done; const file = () => Object.values(w.rows() || {}).filter((r) => r.path === doc).map((r) => `w${r.writes} ${r.via && r.via.name}`).join(); if (first === 'open') await until(file, how === live ? 2000 : 40);   // (one that nobody tells is not waited for)
      return { first, file: file(), cards: w.list().filter((m) => m.noticeKind === 'artifact' && m.content[0].path === doc).length, ops: w.ops.map((o) => o.op).join(), told: w.ops[0] || {}, after: (w.list()[w.list().findIndex((m) => m.noticeKind === 'artifact') + 1] || {}).id, recs, w };
    } finally { go(); pageHeld = null; CLAUDE.helperFilesBehind = null; }
  };
  const live = (recs, name) => { const s = mk(name, { _artifacts: null }), ops = []; s._normalizer.onOp((o) => ops.push(o)); return { s, ops, open: () => N.rebuildHistory(s, name, recs), rows: () => s._artifacts, list: () => s._normalizer.messages }; };
  const read = (recs, name) => { const mm = N.createMessageManager('claude', name); return { ops: [], open: () => N.convertWithCards(mm, recs, [], { artifacts: N.artifactDeriveOpts({ backend: 'claude', cwd: CWD, sessionId: SID }) }), rows: () => mm.derivedArtifacts, list: () => mm.messages }; };
  const now = await held(WORD, live), was = await held(null, live), view = await held(WORD, read), rash = await held(true, read);
  ok(WORD === 'list' && now.first === 'open' && now.file === 'w1 Late notes 1' && now.cards === 1 && now.ops === 'create' && now.told.late === true && now.told.before === now.after, 'the list is drawn while the helper\'s transcript is still being read; its file joins the conversation\'s files behind it, once, and its card is told as one of the past, before the call that came after the helper\'s end', { word: WORD, ...now, recs: undefined, w: undefined, told: { ...now.told, message: undefined } });
  ok(was.first === 'waits' && was.cards === 1, 'RED (without the harness\'s word): the history waits for that read', { first: was.first, cards: was.cards });
  ok(view.first === 'waits' && view.cards === 1 && rash.first === 'open' && rash.cards === 0, 'a View History, whose list the hub does not keep, waits as ever and has the card at its place; RED (the word for every list): it is drawn without, and nobody tells it later', { view: [view.first, view.cards], rash: [rash.first, rash.cards] });
  const next = live(now.recs, 'B7-next'); CLAUDE.helperFilesBehind = WORD; await next.open();
  ok(next.list().some((m) => m.noticeKind === 'artifact' && m.content[0].path === `${CWD}/behind-1.md`) && Object.values(next.rows()).length === 1, 'the next load has read it: the card stands at its place', next.list().map((m) => m.noticeKind || m.role));
  // …and a chat that is cleared while the transcript is read goes on with another conversation (row B-8656): what the helpers of the one before wrote is not its own, by either door
  const clears = async (door) => {
    const k = ++nth, id = `b7${k}`, fp = path.join(SUB, `agent-${id}.jsonl`); let go, there, end = null; const came = new Promise((r) => { there = r; });
    agent(SUB, id, { agentType: 'general-purpose', description: `Before the clear ${k}`, toolUseId: `toolu_B7${k}` }, [side(id, `toolu_L7${k}`, 'Write', { file_path: `${CWD}/before-${k}.md`, content: 'x' }, 71)]);
    pageHeld = { fp, from: 0, came: () => there(), free: new Promise((r) => { go = r; }) };
    const recs = [use(`toolu_B7${k}`, 'Agent', { description: `Before the clear ${k}`, prompt: 'write it', subagent_type: 'general-purpose' }, 70), res(`toolu_B7${k}`, 72, 'written', { toolUseResult: { status: 'completed', agentId: id } })];
    try { const s = mk(`B7-${k}`, { _artifacts: null }), wait = await door(s, recs, (p) => { end = p; }); await came; Object.assign(s, { _letGoAt: 5000 + k, _artifacts: null }); go(); await (end || wait()); return Object.keys(s._artifacts || {}).length; } finally { go(); pageHeld = null; }
  };
  const load = (judged) => async (s, recs, tell) => { N.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch, (x, asks, same) => { const p = REG.learnHelpers(x, asks, judged ? same : () => true); tell(p); return p; }); await N.rebuildHistory(s, s.name, recs); return null; };
  const ends = (reg) => async (s, recs) => { reg.configure({ activeSessions: () => new Map(), log: quiet }); for (const r of recs) reg.observe(s, r); return () => reg.helperSettled(s); };
  const REGS = 'src/server/artifact-registry.js', deafReg = M.load(REGS, anchored(fs.readFileSync(path.join(REPO, REGS), 'utf8'), 'goes = () => stands(session) && (session._letGoAt || null) === left;', 'goes = () => stands(session);', 'the clear unheard'), 'clear-unheard');
  CLAUDE.helperFilesBehind = WORD; const cleared = [await clears(load(true)), await clears(ends(REG))], unheard = [await clears(load(false)), await clears(ends(deafReg))];
  ok(cleared.join() === '0,0' && unheard.join() === '1,1', 'the chat is cleared while a helper\'s transcript is read, behind a load or at the helper\'s end: the conversation that begins there has none of its files; RED (the clear unheard): it has', { cleared, unheard });
  N.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch, REG.learnHelpers); REG.configure({ activeSessions: () => new Map(), log: quiet });
  // a run: its end names the call alone, and which run that was is said by the record that started it
  const run = async (reg) => {
    const k = ++nth, wf = `wf_late${k}`, dir = path.join(SUB, 'workflows', wf); fs.mkdirSync(dir, { recursive: true });
    agent(dir, `r7${k}`, { agentType: 'workflow-agent', description: 'late tables' }, [side(`r7${k}`, `toolu_R7${k}`, 'Write', { file_path: `${CWD}/tables-${k}.md`, content: 't' }, 81)]);
    N.setArtifactHelperSource(reg.helperOps, reg.helperPrefetch, reg.learnHelpers); reg.configure({ activeSessions: () => new Map(), log: quiet });
    const w = live([use('toolu_X', 'Bash', { command: 'ls' }, 79), res(`toolu_WF${k}`, 80, `Workflow launched. Run ID: ${wf}`), note(`toolu_WF${k}`, 82)], `B7-${k}`); let told = null; const learn = reg.learnHelpers;
    N.setArtifactHelperSource(reg.helperOps, reg.helperPrefetch, (...a) => { told = a[1].length; const p = learn(...a); w.end = p; return p; }); await w.open(); await w.end;
    return [told, Object.keys(w.rows() || {}).length];
  };
  const whole = await run(REG), half = await run(M.load('src/server/artifact-registry.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/artifact-registry.js'), 'utf8'), ' || runs.size > known) asks.push(rec);', ') asks.push(rec);', 'the start left out'), 'no-start'));
  N.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch, REG.learnHelpers); REG.configure({ activeSessions: () => new Map(), log: quiet }); CLAUDE.helperFilesBehind = WORD;
  ok(whole.join() === '2,1' && half.join() === '1,0', 'a workflow\'s run: the record that started it goes along with its end, and of the third record nothing is asked; RED (the end alone): whose run it was is not known, and its files are never learned', { whole, half });
  // WHERE ITS CARD IS LAID in a list that holds a record without a time, a turn's `init`, which the program says to its stream alone (round 1031): in front of that turn, or first of all; the file new to the chat, or kept with it from the start before
  const text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), MMF = 'src/message-manager.js', manager = (from, to, tag) => M.load(MMF, anchored(text(MMF), from, to, tag), tag).MessageManager;
  const says = (s, words) => ({ type: 'user', uuid: `q${s}`, timestamp: T(s), cwd: CWD, sessionId: SID, message: { role: 'user', content: words } }), init = { type: 'system', subtype: 'init', session_id: SID, cwd: CWD, model: 'claude-opus-5-6', permissionMode: 'default', tools: [], mcp_servers: [], slash_commands: [], skills: [], plugins: [], output_style: 'default', claude_code_version: '2.1.335' };
  let learnt = null;
  /** a hub that has just started has read no helper's file */
  const anew = (more = [], by = N) => { const tag = `anew-${++nth}`, reg = M.load(REGS, more.reduce((t, [a, b]) => anchored(t, a, b, tag), text(REGS)), tag, { same: !more.length }); reg.configure({ activeSessions: () => new Map(), log: quiet }); for (const n of new Set([N, by])) n.setArtifactHelperSource(reg.helperOps, reg.helperPrefetch, (...a) => (learnt = reg.learnHelpers(...a))); };
  const opened = async (recs, name, rows = null, by = N) => { learnt = null; const w = live(recs, name); w.s._artifacts = rows; await by.rebuildHistory(w.s, name, recs); await learnt; return w; };
  const placed = async (lead, kept, MM = null) => {
    const k = ++nth, id = `b7${k}`, doc = `${CWD}/placed-${k}.md`, name = `Notes ${k}`, was = N.NORMALIZERS.claude, seen = (w) => w.list().map((m) => m.noticeKind || m.toolName || m.role).join(' ');
    agent(SUB, id, { agentType: 'general-purpose', description: name, toolUseId: `toolu_B7${k}` }, [side(id, `toolu_L7${k}`, 'Write', { file_path: doc, content: '# notes\n' }, 71)]);
    const recs = [...(lead ? [init] : []), says(60, 'good morning'), use(`toolu_A7${k}`, 'Read', { file_path: `${CWD}/a.txt` }, 61), res(`toolu_A7${k}`, 62), ...(lead ? [] : [init]), says(69, 'have it written'), use(`toolu_B7${k}`, 'Agent', { description: name, prompt: 'write it', subagent_type: 'general-purpose' }, 70), res(`toolu_B7${k}`, 72, 'written', { toolUseResult: { status: 'completed', agentId: id } }), use(`toolu_C7${k}`, 'Bash', { command: 'ls' }, 73)];
    if (MM) N.NORMALIZERS.claude = MM;
    try { anew(); const first = await opened(recs, `B7-${k}`, kept ? AF.apply({}, { op: 'write', path: doc, host: '', at: Date.parse(T(72)), by: 'agent', id: `toolu_L7${k}`, via: { kind: 'subagent', name } }).rows : null), next = await opened(recs, `B7-${k}-next`); return [seen(first), seen(next)]; } finally { N.NORMALIZERS.claude = was; }
  };
  const MID = 'user Read system user Agent artifact Bash', LEAD = 'system user Read user Agent artifact Bash', all = async (MM) => [await placed(false, false, MM), await placed(false, true, MM), await placed(true, false, MM), await placed(true, true, MM)];
  const good = await all(), clock = await all(manager('!this._heardNow(emit) ? this._stampTs : 0', '0', 'the-clock')), begins = await all(manager('this._stampTs = first ? new Date(first.timestamp).getTime() : 0;', 'this._stampTs = 0;', 'no-begin'));
  ok(JSON.stringify(good) === JSON.stringify([[MID, MID], [MID, MID], [LEAD, LEAD], [LEAD, LEAD]]), 'the card stands behind the call whose helper wrote the file, at the place of the next load, wherever a record without a time stands above it', good);
  ok(clock.every(([a, b], i) => a !== b && b === (i < 2 ? MID : LEAD) && a.indexOf('artifact') < a.indexOf('system')) && JSON.stringify(begins.slice(0, 2)) === JSON.stringify(good.slice(0, 2)) && begins.slice(2).every(([a, b]) => a.startsWith('artifact system') && b === LEAD), 'RED (such a record wears the time of the reading): the card stands above it, turns too high; RED (at the list\'s begin alone)', { clock, begins });
  // THE COUNTS of a file that the chat and its helper both changed: of both, as at the load that has read the helper's file; and the same where the row was kept, or the helper's file was read before
  const shared = async (more = [], by = N) => {
    const k = ++nth, id = `b7${k}`, doc = `${CWD}/shared-${k}.md`, name = `Edits ${k}`, edit = (n) => ({ file_path: doc, old_string: `a${n}`, new_string: `b${n}` }), counts = (w) => Object.values(w.rows()).filter((r) => r.path === doc).map((r) => `w${r.writes} e${r.edits}`).join();
    agent(SUB, id, { agentType: 'general-purpose', description: name, toolUseId: `toolu_B7${k}` }, [1, 2, 3].map((n) => side(id, `toolu_L7${k}${n}`, 'Edit', edit(n), 70 + n)));
    const recs = [use(`toolu_D7${k}`, 'Write', { file_path: doc, content: 'a1 a2 a3' }, 60), res(`toolu_D7${k}`, 61), use(`toolu_E7${k}`, 'Edit', edit(4), 62), res(`toolu_E7${k}`, 63), use(`toolu_F7${k}`, 'Edit', edit(5), 64), res(`toolu_F7${k}`, 65), use(`toolu_B7${k}`, 'Agent', { description: name, prompt: 'edit it', subagent_type: 'general-purpose' }, 70), res(`toolu_B7${k}`, 79, 'done', { toolUseResult: { status: 'completed', agentId: id } })];
    anew(more, by); const first = await opened(recs, `B7-${k}`, null, by), next = await opened(recs, `B7-${k}-next`, null, by), kept = structuredClone(first.rows());
    anew(more, by); return [first, next, await opened(recs, `B7-${k}-kept`, kept, by)].map(counts).join(' · ');
  };
  const sums = await shared(), larger = await shared([['{ rows: own, asks, whole: true }', '{ rows: {}, asks, whole: true }']]), twice = await shared([], M.load('src/normalizers.js', anchored(text('src/normalizers.js'), 'own: derive.alone() ? mm.derivedArtifacts : {}', 'own: mm.derivedArtifacts', 'added-twice'), 'added-twice'));
  ok(sums === 'w1 e5 · w1 e5 · w1 e5' && larger.startsWith('w1 e3 · w1 e5') && twice.startsWith('w1 e5 · w1 e8'), 'a file that the chat wrote and changed twice, and its helper three times, has five changes at a hub\'s first look, at the next load and at a start that kept them; RED (the larger of the two): three; RED (added where the helper\'s file is in the rows): eight', { sums, larger, twice });
  // …and the cards are laid with a turn of the loop between them, onto a list that still stands
  const mm = N.createMessageManager('claude', 'B7-pace'), docs = [70, 71, 72].map((s) => Object.values(AF.apply({}, { op: 'write', path: `${CWD}/pace-${s}.md`, host: '', at: Date.parse(T(s)), by: 'agent' }).rows)[0]); mm.convertHistory([says(60, 'one'), says(90, 'two')]); let left = 2; const real = Date.now;
  try { let t = real(); Date.now = () => (t += 25); await N.settleLearned(mm, docs, (r) => r, () => --left > 0); } finally { Date.now = real; }
  ok(mm.messages.map((m) => m.noticeKind || m.role).join(' ') === 'user artifact user', 'a list that is another one by the next turn of the loop gets no more of them', mm.messages.map((m) => m.noticeKind || m.role));
  N.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch, REG.learnHelpers); REG.configure({ activeSessions: () => new Map(), log: quiet }); CLAUDE.helperFilesBehind = WORD;
  REG._setHelperPrefetchMsForTest(2000);
}
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
