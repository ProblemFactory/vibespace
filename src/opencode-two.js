'use strict';
/**
 * OPENCODE 2's OWN CONVERSATIONS, READ BY ITS OWN WORDS (主开发 r19496 / r19497; SHARED: node's own modules alone). From version 2 on `opencode serve` is another program, and its roads «may change without
 * compatibility guarantees». Two commands of it keep their word, and neither leaves anything running:
 *   · `opencode acp`, the Agent Client Protocol on stdin and stdout: session/list names every conversation of every folder and starts nothing of a folder; session/fork makes the copy. It opens a server of its own and ends
 *     with it once its stdin closes, at once: an answer still on its way is lost, so it is TALKED TO, never fed in one go
 *   · `opencode session export <id> --standalone`: one conversation whole, as JSON on stdout. It starts nothing of the folder (session/load would start its MCP servers). WITHOUT `--standalone` it would begin the account's
 *     shared service behind the person's back: never
 * Measured at 2.7.0 (r19497); the shapes are read at that version's public source.
 *   reader({command, env, cwd}) → { list(), read(id), fork(id, cwd) }, each one child of ours, bounded and ended by its handle. The hub has it asked in a process of its own (src/server/opencode-two-child.js, through its starter:
 *   `readerBy`); the device agent asks here.
 *   exportToAcpRecords(data) → the records a chat over the protocol leaves in its journal, which src/acp-message-manager.js draws. PURE
 */
const { spawn } = require('child_process');

const LIST_MS = 20000, READ_MS = 30000, FORK_MS = 30000;
const READ_MAX = 48 << 20;          // one conversation's export; a longer one is refused by name
const SHOWN_MAX = 16 << 20;         // …and its records, the newest first: what is left out is said at the head of the chat
const PAGES_MAX = 200, LINE_MAX = 32 << 20;
const CHILD_KEY = 'opencode/child-session';   // what marks a helper's conversation in the list
const PICTURE = /^data:(image\/[\w.+-]+);base64,(.+)$/s;

const { boundRead } = require('./opencode-remote.js');   // (PURE: the one bound of a conversation's records)
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), list_ = (v) => (Array.isArray(v) ? v : []), str = (v) => (typeof v === 'string' ? v : '');
const isoOf = (ms) => new Date(Number.isFinite(ms) && ms > 0 ? ms : Date.now()).toISOString();
const modelOf = (m) => (m && m.providerID && m.id ? `${m.providerID}/${m.id}` : '');
const lastLine = (text) => text.trim().split('\n').pop().trim().slice(0, 300);   // what a program said of its end
class OpencodeTwoError extends Error { constructor(message, { code = 'opencode' } = {}) { super(message); this.name = 'OpencodeTwoError'; this.code = code; } }

/** A CHILD THAT IS TALKED TO: `play(ask)` with ask(method, params) → its result. What it asks of us is refused by the protocol's own word; it goes once we close its stdin, and is ended by its handle where it does not */
function talk({ command, env, cwd = null, spawnImpl = spawn, ms }, play) {
  return new Promise((done, fail) => {
    let c; try { c = spawnImpl(command, ['acp'], { env, cwd: cwd || undefined, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }); } catch (e) { fail(new OpencodeTwoError(`opencode acp did not start (${(e && e.code) || 'an error'})`, { code: 'spawn' })); return; }
    if (c.stdin) c.stdin.on('error', () => { });   // (it may be gone before we have written)
    const waits = new Map(); let next = 1, buf = '', err = '', over = false, out = false, last = null;
    const release = () => { if (over && out) for (const s of [c.stdout, c.stderr]) try { s.destroy(); } catch { } };   // (what it began may hold them open: nobody stands for that)
    if (c.stderr) c.stderr.on('data', (x) => { err = (err + x).slice(-2000); });   // …of which the last line is said where it ends without an answer
    const end = (f, v) => { if (over) return; over = true; clearTimeout(t); for (const w of waits.values()) w.no(new OpencodeTwoError('opencode acp ended', { code: 'ended' })); waits.clear(); try { c.stdin.end(); } catch { } if (!out) { last = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 2000); if (last.unref) last.unref(); } release(); f(v); };
    const t = setTimeout(() => end(fail, new OpencodeTwoError(`opencode did not answer within ${Math.round(ms / 1000)} s`, { code: 'timeout' })), ms);
    const put = (o) => { try { c.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n'); } catch { } };
    const ask = (method, params) => new Promise((yes, no) => { const id = next++; waits.set(id, { yes, no, method }); put({ id, method, params }); });
    c.on('error', (e) => end(fail, new OpencodeTwoError(`opencode acp did not start (${(e && e.code) || 'an error'})`, { code: 'spawn' })));
    c.once('exit', () => { out = true; clearTimeout(last); release(); });
    c.on('close', (code) => { clearTimeout(last); end(fail, new OpencodeTwoError(`opencode acp ended before it had answered (${code == null ? 'a signal' : `code ${code}`})${lastLine(err) ? `: ${lastLine(err)}` : ''}`, { code: 'ended' })); });
    c.stdout.setEncoding('utf8');
    c.stdout.on('data', (x) => {
      buf += x; if (buf.length > LINE_MAX) { end(fail, new OpencodeTwoError('an answer of opencode is too long', { code: 'too-long' })); return; }
      for (let i; !over && (i = buf.indexOf('\n')) >= 0;) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { continue; }
        if (!m || typeof m !== 'object') continue;
        if (m.method) { if ('id' in m) put({ id: m.id, error: { code: -32601, message: 'not offered' } }); continue; }
        const w = waits.get(m.id); if (!w) continue; waits.delete(m.id);
        if (m.error) { const what = str(obj(m.error.data).errorName); w.no(new OpencodeTwoError(`${w.method}: ${str(m.error.message) || 'refused'}${what ? ` (${what})` : ''}`, { code: what || String(m.error.code || 'refused') })); } else w.yes(obj(m.result));
      }
    });
    (async () => { await ask('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } }); return play(ask); })().then((v) => end(done, v), (e) => end(fail, e));
  });
}
/** every conversation the program keeps, the newest first → [{ id, title, directory, updated, parentID }]. The last page brings a cursor too: the walk ends at a page with nothing new in it */
async function walk(ask) {
  const rows = [], seen = new Set(); let cursor = null;
  for (let n = 0; n < PAGES_MAX; n++) {
    const r = await ask('session/list', cursor ? { cursor } : {}); let fresh = 0;
    for (const s of list_(r.sessions)) { const id = str(s && s.sessionId); if (!id || seen.has(id)) continue; seen.add(id); fresh++; rows.push({ id, title: str(s.title), directory: str(s.cwd), updated: Date.parse(str(s.updatedAt)) || null, parentID: str(obj(obj(s._meta)[CHILD_KEY]).parentID) || null }); }
    if (!fresh || !str(r.nextCursor) || r.nextCursor === cursor) break;
    cursor = r.nextCursor;
  }
  return rows;
}
/** a command that prints one thing and ends → its stdout; past the bound, too long, or a code: refused by name, with the last line it said of it */
function printed({ command, env, cwd = null, spawnImpl = spawn, ms, max = READ_MAX }, args) {
  return new Promise((done, fail) => {
    let c; try { c = spawnImpl(command, args, { env, cwd: cwd || undefined, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); } catch (e) { fail(new OpencodeTwoError(`opencode did not start (${(e && e.code) || 'an error'})`, { code: 'spawn' })); return; }
    const out = []; let n = 0, err = '', over = false;
    const end = (f, v) => { if (over) return; over = true; clearTimeout(t); f(v); }, stop = (e) => { try { c.kill('SIGKILL'); c.stdout.destroy(); c.stderr.destroy(); } catch { } end(fail, e); };
    const t = setTimeout(() => stop(new OpencodeTwoError(`opencode did not answer within ${Math.round(ms / 1000)} s`, { code: 'timeout' })), ms);
    c.on('error', (e) => end(fail, new OpencodeTwoError(`opencode did not start (${(e && e.code) || 'an error'})`, { code: 'spawn' })));
    c.stdout.on('data', (x) => { n += x.length; if (n > max) { stop(new OpencodeTwoError(`this conversation is longer than ${max >> 20} MB`, { code: 'too-long' })); return; } out.push(x); });
    c.stderr.on('data', (x) => { err = (err + x).slice(-2000); });
    c.on('close', (code) => (code === 0 ? end(done, Buffer.concat(out).toString('utf8')) : end(fail, new OpencodeTwoError(lastLine(err) || `opencode ended with ${code == null ? 'a signal' : `code ${code}`}`, { code: 'refused' }))));
  });
}

const ROLLED_BACK = ['warn', 'revert', 'Rolled back to here: everything below is set aside, and the next message makes that final.', { code: 'oc-rolled-back' }];
/** what `session export` prints → a chat's records. Drawn: what the person wrote, the agent's text, thinking and tools, a command the person ran, a compaction, how each turn ended, a change of model or mode. NOT drawn, as the
 *  program's own replay leaves it out: what it tells its model by itself (`synthetic`, `system`), a skill's text, a move to another folder */
function exportToAcpRecords(data) {
  const { acpKindOfTool } = require('./opencode-serve.js');   // (the one table of its tools' kinds, asked at the call: that module loads this one)
  const ALIAS = { subagent: 'task', patch: 'apply_patch' };
  const info = obj(obj(data).info), messages = list_(obj(data).messages), sessionId = str(info.id), out = [], push = (r) => out.push({ type: 'acp', replay: true, ...r });
  let model = modelOf(info.model), mode = str(info.agent), open = null, asked = '';   // open: the last answer of a turn whose end nobody has said yet; asked: a message that has no answer yet
  const update = (at, u) => push({ ts: isoOf(at), kind: 'update', sessionId, update: u });
  const config = (at, m, a) => { if ((!m || m === model) && (!a || a === mode)) return; model = m || model; mode = a || mode; push({ ts: isoOf(at), kind: 'config', model, mode, source: 'serve' }); };
  const close = (at, reason, error = '') => { push({ ts: isoOf(at), kind: 'prompt_end', promptId: open ? open.id : asked, stopReason: reason, error: reason === 'error' ? { message: error || (open && open.error) || 'the turn failed' } : null }); open = null; asked = ''; };
  const closeAsItStands = () => { if (open && (open.error || open.completed)) close(open.completed || open.at, open.error ? 'error' : 'end_turn', open.error); };   // (a turn with no word of its end: as its last answer says)
  const back = str(obj(info.revert).messageID); let backSaid = false;
  push({ ts: isoOf(obj(info.time).created), kind: 'session', sessionId, cwd: str(obj(info.location).directory), how: 'serve', model, mode, agentInfo: { name: 'opencode', version: null } });
  for (const m of messages) {
    if (!m || typeof m !== 'object') continue;
    const at = obj(m.time).created, id = str(m.id);
    if (back && !backSaid && id === back) { backSaid = true; const [level, noticeKind, text, says] = ROLLED_BACK; push({ ts: isoOf(at), kind: 'notice', level, noticeKind, text, says }); }
    if (m.type === 'user') {
      closeAsItStands(); open = null; asked = id;
      const text = [str(m.text), ...list_(m.files).map((f) => `[file: ${str(f && f.name) || str(obj(f && f.source).uri) || str(f && f.mime) || 'attachment'}]`)].filter(Boolean).join('\n').trim();
      if (text) push({ ts: isoOf(at), kind: 'user', msgId: id, content: [{ type: 'text', text }], peer: null, conv: sessionId });   // (`conv`: whose words they are says VibeSpace's own record, src/sent-provenance.js saidBy)
    } else if (m.type === 'assistant') {
      config(at, modelOf(m.model), str(m.agent)); let nth = 0;
      for (const p of list_(m.content)) {
        nth++; if (!p || typeof p !== 'object') continue;
        if (p.type === 'text' || p.type === 'reasoning') { if (str(p.text)) update(obj(p.time).created || at, { sessionUpdate: p.type === 'text' ? 'agent_message_chunk' : 'agent_thought_chunk', messageId: `${id}:${nth}`, content: { type: 'text', text: p.text } }); }
        else if (p.type === 'tool') tool(p, at);
      }
      if (m.retry) push({ ts: isoOf(at), kind: 'notice', level: 'info', noticeKind: 'retry', text: `Retry #${m.retry.attempt ?? '?'}: ${str(obj(m.retry.error).message) || 'provider error'}`, says: { code: 'oc-retry', nth: String(m.retry.attempt ?? '?'), why: str(obj(m.retry.error).message) } });
      open = { id, at, completed: obj(m.time).completed || null, error: m.error ? str(m.error.message) || str(m.error.type) || 'the turn failed' : null };
    } else if (m.type === 'idle') { if (open || asked) close(at, m.outcome === 'interrupted' ? 'cancelled' : m.outcome === 'failed' ? 'error' : 'end_turn', str(obj(m.error).message)); }   // (also a turn that failed before a word of an answer)
    else if (m.type === 'compaction') { if (m.status === 'completed') push({ ts: isoOf(at), kind: 'notice', level: 'info', noticeKind: 'compaction', text: `Context compacted${m.reason === 'auto' ? ' (automatic)' : ''}`, says: { code: 'oc-compacted', auto: m.reason === 'auto' } }); }
    else if (m.type === 'model-switched') config(at, modelOf(m.model), '');
    else if (m.type === 'agent-switched') config(at, '', str(m.agent));
    else if (str(m.shellID)) {   // a command that the person ran there
      const { exit: rc } = m, over = m.status !== 'running', bad = over && (m.status !== 'exited' || (Number.isFinite(rc) && rc !== 0)), said = str(obj(m.output).output);
      update(at, { sessionUpdate: 'tool_call', toolCallId: id, title: str(m.command), kind: 'execute', status: 'in_progress', rawInput: { tool: 'bash', command: str(m.command) } });
      if (over) update(obj(m.time).completed || at, { sessionUpdate: 'tool_call_update', toolCallId: id, status: bad ? 'failed' : 'completed', content: said ? [{ type: 'content', content: { type: 'text', text: said } }] : [] });
    }
  }
  closeAsItStands();
  return out;

  function tool(p, at) {
    const st = obj(p.state), input = obj(st.input), name = str(p.name) || 'tool', kind = acpKindOfTool(ALIAS[name.toLowerCase()] || name), file = str(input.filePath) || str(input.path), began = obj(p.time).ran || obj(p.time).created || at;
    const over = st.status === 'completed' || st.status === 'error';
    update(began, { sessionUpdate: 'tool_call', toolCallId: str(p.id), title: kind === 'execute' ? str(input.command) || str(input.cmd) || name : name, kind, status: st.status === 'streaming' ? 'pending' : 'in_progress', rawInput: { tool: name, ...input }, ...(file && kind !== 'search' ? { locations: [{ path: file }] } : {}) });
    if (!over) return;
    const parts = typeof st.content === 'string' ? [{ type: 'text', text: st.content }] : list_(st.content), content = [];
    for (const c of parts) {
      if (c && c.type === 'text' && str(c.text)) content.push({ type: 'content', content: { type: 'text', text: c.text } });
      else if (c && c.type === 'file') { const pic = PICTURE.exec(str(c.uri)); content.push({ type: 'content', content: pic ? { type: 'image', mimeType: pic[1], data: pic[2] } : { type: 'text', text: `[file: ${str(c.name) || str(c.mime) || 'attachment'}]` } }); }
    }
    const wrong = st.status === 'error' ? str(obj(st.error).message) || 'tool failed' : ''; if (wrong) content.push({ type: 'content', content: { type: 'text', text: wrong } });
    if (kind === 'edit' && file && typeof input.oldString === 'string' && typeof input.newString === 'string') content.push({ type: 'diff', path: file, oldText: input.oldString, newText: input.newString });
    update(obj(p.time).completed || began, { sessionUpdate: 'tool_call_update', toolCallId: str(p.id), status: wrong ? 'failed' : 'completed', content, ...(wrong ? { rawOutput: wrong } : {}) });
  }
}

/** …and with it what a chat's window is handed: the newest records within the bound; what is left out is said at the head → { session, records }. PURE */
function conversationOf(d, shown = SHOWN_MAX) {
  if (!d || !d.info || !Array.isArray(d.messages)) throw new OpencodeTwoError('opencode exported something that is no conversation', { code: 'shape' });
  const i = d.info, time = obj(i.time), b = boundRead(null, exportToAcpRecords(d), shown), there = d.before > 0, head = [], say = (level, noticeKind, text, says) => head.push({ ts: b.records[0].ts, type: 'acp', replay: true, kind: 'notice', level, noticeKind, text, says });
  // (`before`: older messages that stayed on the machine it was read on, data/bin/vibespace-opencode-op newestOf. How many steps they are nobody counted, so no number is said)
  if (there) say('warn', 'older-left', 'This conversation is too long to be shown whole here: its older part is left out.', { code: 'oc-older-left' });
  else if (b.truncated) say('warn', 'older-left', `This conversation is too long to be shown whole here: its older part is left out (${b.total - b.kept} of ${b.total} steps).`, { code: 'oc-older-left', left: String(b.total - b.kept), total: String(b.total) });
  if (head.length && str(obj(i.revert).messageID) && !b.records.some((r) => r.noticeKind === 'revert')) say(...ROLLED_BACK);   // the point it is rolled back to lies in the part left out: all that is shown is set aside
  b.records.splice(1, 0, ...head);
  return { session: { id: str(i.id), title: str(i.title), directory: str(obj(i.location).directory), model: modelOf(i.model), created: time.created || null, updated: time.updated || null, parentID: str(i.parentID) || null }, records: b.records };
}

/** the three questions, each asked of one child of this process */
function reader({ command, env, cwd = null, spawnImpl = spawn, bounds = {} }) {
  const now = (v) => (typeof v === 'function' ? v() : v), at = async (ms) => ({ command: now(command), env: now(env), cwd: await now(cwd), spawnImpl, ms });
  return {
    list: async () => talk(await at(bounds.list || LIST_MS), walk),
    async read(id) {
      const text = await printed({ ...await at(bounds.read || READ_MS), max: bounds.max || READ_MAX }, ['session', 'export', String(id), '--standalone']); let d; try { d = JSON.parse(text); } catch { if (/^\s*\{/.test(text)) throw new OpencodeTwoError('opencode handed this conversation incomplete', { code: 'cut' }); d = null; }
      return conversationOf(d, bounds.shown || SHOWN_MAX);
    },
    /** → { id }: the copy, which stands beside the first one; the folder has to be the conversation's own */
    async fork(id, folder) {
      const r = await talk(await at(bounds.fork || FORK_MS), (ask) => ask('session/fork', { sessionId: String(id), cwd: String(folder || ''), mcpServers: [] })).catch((e) => { throw e.code === 'LocationNotFoundError' ? new OpencodeTwoError(`the folder of this conversation is not there any more: ${folder}`, { code: e.code }) : e; });
      if (!str(r.sessionId)) throw new OpencodeTwoError('the fork named no conversation', { code: 'shape' });
      return { id: r.sessionId };
    },
  };
}
/** …asked of another process: `run(args)` → what src/server/opencode-two-child.js printed, one line of JSON */
function readerBy(run) {
  const ask = async (...a) => { const text = String(await run(a) || ''); let o = null; try { o = JSON.parse(text.trim().split('\n').pop()); } catch { } if (o && o.ok) return o.result; throw new OpencodeTwoError((o && str(o.error)) || 'the reader of the conversations gave no answer', { code: (o && str(o.code)) || 'no-answer' }); };
  return { list: () => ask('list'), read: (id) => ask('read', String(id)), fork: (id, folder) => ask('fork', String(id), String(folder || '')) };
}

module.exports = { reader, readerBy, exportToAcpRecords, conversationOf, OpencodeTwoError, READ_MAX, LIST_MS, READ_MS, FORK_MS, CHILD_KEY };
