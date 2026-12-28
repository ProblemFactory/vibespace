#!/usr/bin/env node
// A STAND-IN for the interactive Claude Code, in its plain form (row B-1c52: the third mode, Chat (interactive)). It paints what the
// recordings of scripts/fixtures/interactive-screens/ show, takes the same keys, makes the same calls to our hooks, writes
// sessions/<pid>.json and the conversation's file, and asks its model at ANTHROPIC_BASE_URL. It has no script of its own: what it
// says and which tools it uses is the reply of the stand-in model, so ONE scene file (scripts/interactive-scenes/) drives this
// program and the real one. scripts/test-interactive-fake.mjs holds it to the recordings.
//
// It runs no command and writes no file for a tool: a Bash call answers with the words of its last `echo`, a Write is kept in memory.
// What no recording shows is REFUSED BY NAME (`unmeasured`: in the side file, and as a row of the screen). A few things are played though
// no recording of the tree shows them, because the mode needs them and the coordinator's notes or the vendor's pages say them: each is
// named in the side file (`assumed`), and no recorded scene may lean on one. A recording turns an assumed thing into a known one.
//
// Its own knobs, all in the environment and only a test's:
//   FAKE_INTERACTIVE       JSON: { build, pace, side, faults } - build '2.1.358' (older ones differ as the walk over seven builds
//                          measured), pace scales its own waits, side = the file that says what it still has to do (`settled` of
//                          interactive-bench.mjs)
//   faults, what a build nobody has seen could bring:
//     rename {from: to}   a label or a whole row, anywhere on the screen     after {row: more}    an untaught row below that one
//     first {row: label}  an untaught option above the first of that dialog  openAt n             a list opens behind the n-th letter typed
//     ignoreYes           a chosen yes is not taken                          digitAnswers         a digit answers without Enter
//     enterSaysYes        Enter alone takes the first option                 noSelectRow          a dialog without its last rows
//     together            letters and Enter that arrive as one are a paste   lateDisplay ms       the words' call comes behind the others
//     silentFrom n        nothing more is printed from the n-th frame on     chunk n              printed n bytes at a time
//     effortGoes ms       the row about the effort goes then, not after ten seconds (what a slow machine sees)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';
import { fileURLToPath } from 'node:url';

// ── the cells a sign takes, as the program counts them (measured sign by sign: the scene `widths`) ───────────────────────────────
const WIDE = [[0x1100, 0x115f], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xa000, 0xa4cf], [0xac00, 0xd7a3], [0xf900, 0xfaff], [0xfe30, 0xfe6f], [0xff01, 0xff60], [0xffe0, 0xffe6], [0x1f300, 0x1faff], [0x20000, 0x3fffd]];
const SPLIT = new Intl.Segmenter('en', { granularity: 'grapheme' });
export const signs = (text) => (/^[\x20-\x7e]*$/.test(text) ? [...text] : Array.from(SPLIT.segment(text), (s) => s.segment));
function signCells(g) {
  if (g.length === 1 && g >= ' ' && g <= '~') return 1;
  if (/\p{Emoji_Presentation}|\p{RI}|\uFE0F/u.test(g)) return 2;
  let n = 0;
  for (const ch of g) { const c = ch.codePointAt(0); n += /[\p{Mn}\p{Me}\p{Cf}]/u.test(ch) ? 0 : WIDE.some(([a, b]) => c >= a && c <= b) ? 2 : 1; }
  return n;
}
export const cells = (text) => (/^[\x20-\x7e]*$/.test(text) ? text.length : signs(text).reduce((n, g) => n + signCells(g), 0));

/** one text → the rows of the screen: broken at a blank where one fits, else in the middle of a word; a blank that would open a row
 *  stays when the row before it was full to the last cell; no row ends in blanks (`tail`: but the last, where a person types). */
export function wrapRows(text, cols, { tail = false } = {}) {
  const out = [];
  for (const line of String(text).split('\n')) {
    let row = '', at = 0;
    line.split(' ').forEach((word, i) => {
      const n = cells(word);
      if (i) { if (at >= cols) { out.push(row); row = ''; at = 0; } row += ' '; at++; }
      if (n > cols) {
        if (Math.floor((n - 1) / cols) < 1 + Math.floor((n - (cols - at) - 1) / cols)) { out.push(row); row = ''; at = 0; }
        for (const g of signs(word)) { const c = signCells(g); if (at + c > cols) { out.push(row); row = ''; at = 0; } row += g; at += c; }
        return;
      }
      if (at + n > cols && at > 0 && n > 0) { out.push(row); row = ''; at = 0; }
      row += word; at += n;
    });
    out.push(row);
  }
  return out.map((r, i) => (tail && i === out.length - 1 ? r : r.replace(/ +$/, '')));
}

/** the few marks of a reply whose plain form was recorded: headings, strong, code, a fenced block, a table of one header row */
export function plainOf(markdown) {
  const out = []; let fence = false, head = null, justClosed = false;
  const inline = (s) => s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  for (const l of String(markdown).replace(/\n+$/, '').split('\n')) {
    if (/^```/.test(l)) { justClosed = fence; fence = !fence; continue; }
    if (fence) { out.push(l); continue; }
    if (justClosed && l === '') { justClosed = false; continue; }
    justClosed = false;
    const cellsOf = /^\|(.+)\|$/.exec(l);
    if (cellsOf) { const c = cellsOf[1].split('|').map((x) => x.trim()); if (c.every((x) => /^:?-+:?$/.test(x))) continue; if (!head) { head = c; continue; } out.push(c.map((x, i) => `${head[i] || ''}: ${inline(x)}.`).join(' ')); continue; }
    head = null;
    const h = /^(#{1,6}) (.*)$/.exec(l);
    out.push(h ? `heading level ${h[1].length}: ${inline(h[2])}` : inline(l));
  }
  return out;
}

// ── the painter: the whole screen as rows; what changed is painted, from the first row that differs to the end ──────────────────
const up = (n) => (n > 0 ? `\x1b[${n}A` : ''), down = (n) => (n > 0 ? `\x1b[${n}B` : ''), col = (x) => `\x1b[${x + 1}G`, ERASE = '\x1b[2K';
export class Painter {
  constructor(write, height) { this.write = write; this.height = height; this.rows = []; this.at = { row: 0, col: 0 }; }
  /** `rows` = every row there is, `at` = where the cursor stands: the row's number in `rows`, the column from 0 */
  show(rows, at) {
    const old = this.rows, was = this.at; this.rows = rows; this.at = at;
    const place = col(at.col) + up(rows.length - 1 - at.row);
    if (!old.length) return this.write(rows.join('\r\n') + place);
    let i = 0; const n = Math.min(old.length, rows.length);
    while (i < n && old[i] === rows[i]) i++;
    if (i === old.length && i === rows.length) { if (at.row !== was.row || at.col !== was.col) this.write(down(at.row - was.row) + up(was.row - at.row) + col(at.col)); return undefined; }
    // one row that only grew: written on where it stands, the cursor goes back
    if (old.length === rows.length && rows[i].startsWith(old[i]) && i >= rows.length - this.height && rows.slice(i + 1).every((r, k) => r === old[i + 1 + k])) {
      return this.write(up(was.row - i) + down(i - was.row) + col(cells(old[i])) + rows[i].slice(old[i].length) + col(at.col) + down(at.row - i) + up(i - at.row));
    }
    i = Math.min(i, old.length - 1, rows.length - 1);
    const gone = Math.min(old.length - i, this.height);
    return this.write(down(old.length - 1 - was.row) + ERASE + `\x1b[1A${ERASE}`.repeat(gone - 1) + '\x1b[G' + rows.slice(i).join('\r\n') + place);
  }
}

// ── words of the program that stand in more than one place ───────────────────────────────────────────────────────────────────────
const FORM_ROW = '[Screen Reader Mode: on via env]';
const MODES = { default: 'manual mode on', plan: 'plan mode on (shift+tab to cycle)', auto: 'auto mode on (shift+tab to cycle)', acceptEdits: 'accept edits on (shift+tab to cycle)', bypassPermissions: 'bypass permissions on (shift+tab to cycle)' };
const NEXT_MODE = { default: 'acceptEdits', acceptEdits: 'plan', plan: 'auto', auto: 'default' };
const VERBS = ['Churned', 'Crunched', 'Cooked', 'Brewed', 'Baked'];
const REFUSED = "The user doesn't want to proceed with this tool use.";
const TEAMMATE_ROW = 'teammateMode: "teammateMode" must be one of "auto", "tmux", "iterm2", "in-process"; received number. This value is ignored and teammates use the mode from your other settings or the default ("in-process"); change it to one of the values above.';
const EVENTS = ['PreToolUse', 'PostToolUse', 'Notification', 'UserPromptSubmit', 'SessionStart', 'SessionEnd', 'Stop', 'StopFailure', 'SubagentStart', 'SubagentStop', 'PreCompact', 'PostCompact', 'PreModelSwitch', 'PostModelSwitch', 'PermissionRequest', 'MessageDisplay'];
const MAIN_TOOLS = ['Agent', 'AskUserQuestion', 'Bash', 'Edit', 'EnterPlanMode', 'ExitPlanMode', 'Write'], SIDE_TOOLS = ['Bash', 'Edit', 'Write'];
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const older = (build, than) => { const a = build.split('.').map(Number), b = than.split('.').map(Number); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
const CUT = Symbol('cut'), id8 = () => crypto.randomBytes(8).toString('hex');

export function runFake({ argv = process.argv.slice(2), env = process.env, stdin = process.stdin, stdout = process.stdout } = {}) {
  const knobs = JSON.parse(env.FAKE_INTERACTIVE || '{}'), F = knobs.faults || {}, PACE = knobs.pace ?? 1, BUILD = knobs.build || '2.1.358';
  const flag = (n) => { const i = argv.indexOf('--' + n); return i < 0 ? null : argv[i + 1]; };
  const COLS = stdout.columns || 240, ROWS = stdout.rows || 400, CWD = process.cwd(), CFG = env.CLAUDE_CONFIG_DIR, MODEL = flag('model') || 'claude-sonnet-5-6';
  const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
  const settings = JSON.parse(flag('settings') || '{}'), own = readJson(path.join(CFG, 'settings.json')), config = readJson(path.join(CFG, '.claude.json'));
  const reduced = settings.prefersReducedMotion !== false && settings.prefersReducedMotion !== undefined;
  const verb = (settings.spinnerVerbs && settings.spinnerVerbs.verbs && settings.spinnerVerbs.verbs[0]) || 'Perambulating';

  // ── the side file: what this program still has to do. A test waits on it instead of on a quiet second ──
  const side = { in: 0, out: 0, timers: 0, chord: false, hooks: 0, answered: 0, requests: 0, reading: {}, unmeasured: [], assumed: [] };
  let sideDirty = false;
  const touched = () => { if (sideDirty || !knobs.side) return; sideDirty = true; setImmediate(() => { sideDirty = false; try { fs.writeFileSync(`${knobs.side}.new`, JSON.stringify(side) + '\n'); fs.renameSync(`${knobs.side}.new`, knobs.side); } catch { } }); };   // whole or not at all: it is read at any moment
  const later = (ms, fn, { counted = true } = {}) => { if (counted) { side.timers++; touched(); } let live = true; const over = () => { if (!live) return false; live = false; if (counted) { side.timers--; touched(); } return true; }; const h = setTimeout(() => { if (over()) fn(); }, ms * PACE); if (!counted) h.unref(); return () => { if (over()) clearTimeout(h); }; };
  let printed = 0, silent = false;
  function write(s) {
    if (!s || silent) return;
    printed++; if (F.silentFrom && printed >= F.silentFrom) { silent = true; return; }
    const bytes = Buffer.from(stdout.isTTY ? s.replace(/\r\n/g, '\n') : s, 'utf8');
    side.out += Buffer.byteLength(s.replace(/\r/g, ''), 'utf8'); touched();   // the line ends are counted without \r: the terminal adds it
    if (F.chunk) { for (let i = 0; i < bytes.length; i += F.chunk) stdout.write(bytes.subarray(i, i + F.chunk)); } else stdout.write(bytes);
  }

  // ── state ──
  const S = { header: [FORM_ROW], items: [], queue: [], status: '', hook: '', mode: flag('permission-mode') || ((settings.permissions && settings.permissions.defaultMode) || 'default'), effort: true, note: '', chordNote: false, ctrlC: false, box: { text: '', pos: 0 }, dialogs: [], page: null, turn: null, helpers: new Map(), words: false, started: false, restore: null, turns: { promptIndex: 0, turnIndex: 0 }, rewound: false };   // `turns` = the numbers on a person's messages; null = not measured (behind /clear)
  let sid = flag('session-id') || crypto.randomUUID();
  const main = { messages: [] }, files = new Map(), PLAN = path.join(CFG, 'plans', 'quiet-walking-teapot.md');
  const unmeasured = (what) => { side.unmeasured.push(what); S.items.push({ rows: () => [`UNMEASURED: ${what}`] }); touched(); paint(); };
  const assumed = (what) => { if (!side.assumed.includes(what)) side.assumed.push(what); touched(); };

  // ── the screen ──
  const twist = ({ rows, at }) => {   // the rows a test wants otherwise than recorded: a renamed label, an untaught row. The cursor stays with its row
    if (!F.rename && !F.after) return { rows, at };
    const out = []; let row = 0;
    rows.forEach((r, i) => { let x = r; for (const [a, b] of Object.entries(F.rename || {})) if (x === a || x.endsWith('. ' + a)) x = x.slice(0, x.length - a.length) + b; out.push(x); if (i === at.row) row = out.length - 1; if (F.after && F.after[r] !== undefined) out.push(F.after[r]); });
    return { rows: out, at: { row, col: at.col } };
  };
  const fit = (rows) => rows.flatMap((r) => (cells(r) > COLS ? wrapRows(r, COLS) : [r]));   // one row of ours is one row of the terminal, or the painter counts wrong
  const boxRows = () => {
    const t = S.box.text; if (!t) return { rows: ['$'], row: 0, col: 1 };
    const w = wrapRows(t, COLS - 4, { tail: true }), to = S.box.pos >= t.length ? w : wrapRows(t.slice(0, S.box.pos), COLS - 4, { tail: true });
    const row = to.length - 1; return { rows: w.map((r, i) => (i ? r : `$\u00a0 ${r}`)), row, col: cells(to[row]) + (row ? 0 : 3) };
  };
  const modeRow = () => {
    if (S.ctrlC) return 'ctrl+c again to exit';
    const busy = S.turn && !S.box.text;
    return MODES[S.mode] + (busy ? '  ·  esc to interrupt' : '') + (S.helpers.size ? (busy ? ' · ↓ to manage' : '  ·  ↓ to manage') : '');
  };
  function foot(rows) {
    if (/^\/\S*$/.test(S.box.text) && !S.dialogs.length) rows.push(...Array(200).fill(''));   // the list under «/» is never drawn: the box only jumps down
    else {
      rows.push(modeRow());
      if (S.effort) rows.push(`effort: ${older(BUILD, '2.1.335') ? 'high' : 'medium'} · /effort`);
      if (S.note) rows.push(S.note);
      if (S.chordNote) rows.push('ctrl+x cancelled · no next key within 3s');
      if (S.helpers.size) rows.push('● main', ...[...S.helpers.values()].sort((a, b) => a.place - b.place).map((h) => `◯  general-purpose ${h.title} running`));
    }
    const b = boxRows(); rows.push(...b.rows); return { row: rows.length - b.rows.length + b.row, col: b.col };
  }
  const frame = () => twist(plainFrame());
  function plainFrame() {
    const rows = [...S.header];
    if (S.page) { rows.push(...fit(S.page.rows())); return { rows, at: { row: rows.length - 1 - S.page.below(), col: S.page.col() } }; }
    if (!S.started) return { rows, at: { row: rows.length - 1, col: 0 } };
    for (const it of S.items) rows.push(...(it.done ? (it.made ||= fit(it.rows())) : fit(it.rows())));
    const d = S.dialogs[0];
    for (const q of S.queue) if (q.kind === 'typed') rows.push(...wrapRows('you: ' + q.text, COLS), ...(d && takesKeys(d) ? [] : ['Queued  ·  ctrl+x ctrl+s to send now']));   // the keys go to the dialog: the hint goes (recorded: guard)
    if (d) {
      rows.push(...fit(d.rows()));
      if (takesKeys(d)) return { rows, at: { row: rows.length - 1 - d.below(), col: d.col() } };
      rows.push(S.box.text ? 'Send or clear your message to answer · ctrl+s to stash' : 'You can answer in a moment');
    } else if (S.status) rows.push(S.status + (S.hook ? `   ( running ${S.hook} hook )` : ''));
    return { rows, at: foot(rows) };
  }
  const painter = new Painter(write, ROWS);
  function paint() { const f = frame(); painter.show(f.rows, f.at); }
  const say7501 = (state) => { if (S.words) write(`\x1b]7501;state=${state}\x07`); };
  const osc133 = (x) => write(`\x1b]133;${x}\x07`);
  const announce = (text) => { if (painter.at.row === painter.rows.length - 1) write(`\r\n${text}${col(cells(text))}${ERASE}\x1b[G\x1b[1A${col(painter.at.col)}`); };

  // ── the program's own record and the conversation's file ──
  const recordFile = path.join(CFG, 'sessions', process.pid + '.json');
  const born = Date.now(); let record = null;
  const birthTicks = () => { try { return fs.readFileSync('/proc/self/stat', 'utf8').replace(/^.*\) /s, '').split(' ')[19]; } catch { return null; } };
  function note(status, waitingFor) {
    fs.mkdirSync(path.dirname(recordFile), { recursive: true });
    if (!record) fs.writeFileSync(path.join(CFG, 'sessions', `${process.pid}.${id8()}.key`), JSON.stringify({ peerToken: id8(), procStart: birthTicks(), pidDomain: 'made' }));   // a second file of the same folder, with no pid in it
    const at = Date.now();
    record = { pid: process.pid, sessionId: sid, cwd: CWD, startedAt: born, procStart: birthTicks(), version: BUILD, kind: 'interactive', entrypoint: 'cli', name: path.basename(CWD), nameSource: 'derived', ...(status ? { status, updatedAt: at, statusUpdatedAt: at } : {}), ...(waitingFor ? { waitingFor } : {}), ...(S.promptedAt ? { promptedAt: S.promptedAt } : {}) };
    const tmp = recordFile + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(record)); fs.renameSync(tmp, recordFile);
  }
  const projectDir = () => path.join(CFG, 'projects', CWD.replace(/[/._]/g, '-')), transcript = (agent) => (agent && agent.id ? path.join(projectDir(), sid, 'subagents', `agent-${agent.id}.jsonl`) : path.join(projectDir(), sid + '.jsonl'));
  let leaf = null, msgNo = 0, placeNo = 0;
  function row(j, agent) {
    const f = transcript(agent), at = agent || S; fs.mkdirSync(path.dirname(f), { recursive: true });
    const full = j.uuid === undefined && !['user', 'assistant', 'system'].includes(j.type) ? { ...j, sessionId: sid } : { parentUuid: (agent ? at.leaf : leaf) || null, isSidechain: !!agent, ...(agent ? { agentId: agent.id } : {}), ...j, uuid: crypto.randomUUID(), timestamp: new Date().toISOString(), userType: 'external', entrypoint: 'cli', cwd: CWD, sessionId: sid, version: BUILD, gitBranch: 'HEAD' };
    if (full.uuid) { if (agent) agent.leaf = full.uuid; else leaf = full.uuid; }
    fs.appendFileSync(f, JSON.stringify(full) + '\n'); return full.uuid;
  }

  // ── our calls: a command or an http address, as the settings name them ──
  const calls = new Set();   // those still running: ended with the program
  const HOOKS = {}; for (const src of [own.hooks, settings.hooks]) for (const [ev, groups] of Object.entries(src || {})) (HOOKS[ev] ||= []).push(...groups);
  const common = (agent) => ({ session_id: sid, transcript_path: transcript(), cwd: CWD, permission_mode: S.mode, ...(agent && agent.id ? { agent_id: agent.id, agent_type: 'general-purpose' } : {}) });
  /** starts every handler of one event; → { reply: a promise of the first reply that holds JSON, end(): closes them } */
  function call(ev, data, { agent, tool, shown = !agent } = {}) {
    const list = own.disableAllHooks || settings.disableAllHooks ? [] : (HOOKS[ev] || []).filter((g) => !g.matcher || g.matcher === '*' || (tool && new RegExp(`^(?:${g.matcher})$`).test(tool))).flatMap((g) => g.hooks || []);
    const body = JSON.stringify({ ...common(agent), hook_event_name: ev, ...data }), ends = [];
    if (own.disableAllHooks || settings.disableAllHooks) assumed('the calls switched off'); if (!list.length) return { reply: Promise.resolve(null), end() { } };
    if (shown && S.status) { S.hook = ev; paint(); }
    const replies = list.map((h) => new Promise((done) => {
      side.hooks++; touched();
      let over = false; const finish = (text, why) => { if (over) return; over = true; clearTimeout(limit); calls.delete(stopped); side.hooks--; touched(); let j = null; try { j = text && text.trim() ? JSON.parse(text) : null; } catch { } done(j && typeof j === 'object' ? j : why ? { failed: why } : null); };
      let stop = () => { }; const stopped = () => { stop(); finish(null); }; calls.add(stopped);
      const limit = setTimeout(() => { stop(); finish(null); }, (h.timeout || 60) * 1000);
      if (h.type === 'http') {
        const allowed = h.allowedEnvVars || [], urls = own.allowedHttpHookUrls; if (urls) assumed('a list of allowed addresses');
        if (Array.isArray(urls) && !urls.some((u) => new RegExp('^' + u.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(h.url))) { setImmediate(finish, null); return; }
        const headers = Object.fromEntries(Object.entries(h.headers || {}).map(([k, v]) => [k, String(v).replace(/\$\{?(\w+)\}?/g, (m, n) => (allowed.includes(n) ? env[n] || '' : ''))]));
        const req = http.request(h.url, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), ...headers } }, (res) => { let t = ''; if (res.statusCode === 200) side.answered++; res.setEncoding('utf8'); res.on('data', (c) => { t += c; }); res.on('end', () => (res.statusCode >= 200 && res.statusCode < 300 ? finish(t) : finish(null, `HTTP ${res.statusCode} from ${h.url}`))); res.on('error', (e) => finish(null, e.message)); });
        req.on('error', (e) => finish(null, e.message)); if (F.callLate) setTimeout(() => req.end(body), F.callLate); else req.end(body); stop = () => req.destroy();
      } else {
        const p = spawn('/bin/sh', ['-c', h.command], { stdio: ['pipe', 'pipe', 'ignore'], env, cwd: CWD }); let t = '';
        p.on('error', () => finish(null)); p.stdin.on('error', () => { }); p.stdout.setEncoding('utf8'); p.stdout.on('data', (c) => { t += c; });
        p.on('close', (code) => finish(code === 0 ? t : null)); p.stdin.end(body); stop = () => { try { p.kill('SIGTERM'); } catch { } };
      }
      ends.push(() => { stop(); finish(null); });
    }));
    const reply = Promise.all(replies).then((r) => { if (S.hook === ev) { S.hook = ''; if (S.status) paint(); } return r.find((x) => x && !x.failed) || r.find(Boolean) || null; });
    return { reply, end: () => ends.forEach((f) => f()) };
  }
  const hook = async (ev, data, o) => {
    if (ev === 'MessageDisplay' && F.lateDisplay) await new Promise((r) => later(F.lateDisplay, r));
    const r = await call(ev, data, o).reply; if (r && r.failed) unmeasured(`the call ${ev} failed`); else if (r && Object.keys(r).length) unmeasured(`a reply to the call ${ev}`); return r;
  };

  // ── a dialog: rows, one Select row (or y/n), the letters typed behind it ──
  function dialog({ head, options, select, multi = false, yn = false, help = null, onPick, onEsc }) {
    if (F.first && !yn) { const k = head.find((r) => F.first[r]); if (k) options = [{ label: F.first[k], pick: () => unmeasured('the untaught option') }, ...options]; }
    const take = (all) => { const own2 = all.find((o) => o.pick); if (own2 && all.length > 1) return unmeasured(`${own2.label} among several choices`); if (own2) return own2.pick(); if (all[0].assumed) assumed(all[0].assumed); return onPick(all[0], all); };
    const d = { typed: '', note: '', ready: !S.box.text, onEsc,
      line: () => (select && select(options.length)) || (yn ? 'Enter y/n:' : `Select with numbers [1-${options.length}]. Then Enter to submit or Escape to cancel:`),
      list: () => options.map((o, i) => (yn ? `${o.key}. ${o.label}` : `${i + 1}. ${o.label}`)),
      rows: () => [...head.flatMap((r) => wrapRows(r, COLS)), ...d.list(), ...(takesKeys(d) || S.page === d ? [...(d.note ? [d.note] : []), ...(F.noSelectRow ? [] : [d.line() + (d.typed ? ` ${d.typed}` : multi ? ' ' : '')]), ...[].concat(help || [])] : [])],
      below: () => (F.noSelectRow ? 0 : [].concat(help || []).length), col: () => cells(d.line()) + 1 + cells(d.typed),
      type(text) {
        for (const ch of text) {
          if (yn) { d.typed += ch; d.note = ''; } else if (/\d/.test(ch) || (multi && /[, ]/.test(ch))) d.typed += ch; else d.typed = '[text]';
          if (F.digitAnswers && /\d/.test(ch)) { d.enter(); return; }
        }
        paint();
      },
      back() { d.typed = d.typed === '[text]' ? '' : d.typed.slice(0, -1); paint(); },
      enter() {
        const t = d.typed.trim(), wrong = (n) => { d.note = n; d.typed = ''; paint(); };
        if (yn) { const o = options.find((x) => x.key === t.toLowerCase()); return o ? take([o]) : wrong('Answer y or n.'); }
        if (!t && F.enterSaysYes) return take([options[0]]);
        if (!t) return S.page === d ? wrong(`Nothing was chosen. Enter a number between 1 and ${options.length}.`) : undefined;   // in a dialog of a turn Enter alone does nothing
        const picked = t.split(/[, ]+/).filter(Boolean).map((x) => options[Number(x) - 1]);
        if (!picked.length || picked.some((o) => !o) || (!multi && picked.length > 1)) return wrong(`Nothing was chosen. Enter a number between 1 and ${options.length}.`);
        if (F.ignoreYes && !picked[0].no) { d.typed = ''; return paint(); }
        return take(picked);
      } };
    return d;
  }
  const takesKeys = (d) => d.ready && S.dialogs[0] === d;
  function open(d) { if (S.dialogs.includes(d)) return; if (S.dialogs.length) unmeasured('two dialogs at the same time'); d.ready = !S.box.text; S.dialogs.push(d); write('\x07'); paint(); }
  /** a list the person opened, not a turn: the record says so while it stands */
  const openOwn = (d) => { note('waiting', 'dialog open'); open(d); }, closeOwn = (d) => { close(d); note('idle'); paint(); };
  function close(d) { const i = S.dialogs.indexOf(d); if (i < 0) return; if (i === 0 && d.ready) S.effort = false; S.dialogs.splice(i, 1); if (S.dialogs[0]) S.dialogs[0].ready = !S.box.text; }
  /** the box was emptied while a dialog waited behind it: the program takes a moment, then the Select row stands */
  function boxEmptied() { const d = S.dialogs[0]; if (d && !d.ready) later(Math.max(700, 1000 / PACE), () => {   // long enough to be looked at, however fast the clock runs
      if (!S.box.text) { d.ready = true; paint(); } }); }

  // ── tools ──
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const numbered = settings.syntaxHighlightingDisabled !== true;
  const contentRows = (text) => { const l = text.split('\n'); if (numbered) return l.slice(0, -1).map((x, i) => ` ${i + 1} ${x}`); return l.length > 11 ? [...l.slice(0, 10), `… +${l.length - 1 - 10} lines (ctrl+o to expand)`] : l; };
  const planText = () => (files.has(PLAN) ? files.get(PLAN) : null);
  const title = (c) => (c.name === 'Bash' ? `Bash (${c.input.command.split('\n')[0]}${c.input.command.includes('\n') ? '…' : ''})` : c.name === 'Edit' ? `Update (${path.basename(c.input.file_path)})` : c.name === 'Write' ? (c.input.file_path === PLAN ? 'Updated plan' : `Write (${path.basename(c.input.file_path)})`) : c.name === 'Agent' ? `Agent (${c.input.description})` : c.name);
  const askedRows = (qs, f) => qs.map((q) => `· ${q.question} ${f(q)}`);
  function toolRows(c) {
    const st = c.state, err = c.denied ? [`Error: ${c.denied}`] : null;
    if (c.name === 'EnterPlanMode') return st === 'done' ? ['Entered plan mode', 'Claude is exploring and planning an approach.'] : [];
    if (c.name === 'ExitPlanMode') {
      if (st === 'refused') return ["Rejected Claude's plan:", ...(planText() === null ? ['No plan found'] : plainOf(planText()))];
      if (st === 'denied') return err;
      return st !== 'done' ? [] : c.input.plan === undefined ? ['Exited plan mode'] : ["Approved Claude's plan", ...wrapRows(`Plan saved to: ${PLAN} · /plan to edit`, COLS), ...plainOf(c.input.plan)];
    }
    if (c.name === 'AskUserQuestion') return st === 'refused' ? ["Declined to answer Claude's questions:", ...askedRows(c.input.questions, (q) => `(${q.options.map((o) => o.label).join(' / ')})`)] : st === 'done' ? ["Answered Claude's questions:", ...askedRows(c.input.questions, (q) => `→ ${c.answers[q.question] ?? '(no answer)'}`)] : st === 'denied' ? err : [];
    const head = wrapRows((st === 'refused' ? 'tool error: ' : 'tool: ') + title(c), COLS);
    if (st === 'refused') return c.name === 'Write' ? [...head, `Rejected write to  ${path.basename(c.input.file_path)}`, ...contentRows(c.input.content)] : [...head, 'Interrupted · What should Claude do instead?'];
    if (err) return [...head, ...err];
    if (st === 'done') return [...head, ...c.out];
    return [...head, ...(c.name === 'Bash' ? [st === 'running' ? 'Running…' : 'Waiting…'] : c.name === 'Agent' && st === 'running' ? ['Initializing…'] : [])];
  }
  function groupRows(calls) {
    if (calls.length > 1 && calls.every((c) => c.name === 'Agent')) return calls.every((c) => c.state === 'done') ? [`tool: ${calls.length} background agents launched (↓ to manage)`, ...calls.map((c) => c.input.description)] : [`tool: Running ${calls.length} agents… (ctrl+o to expand)`, ...calls.flatMap((c) => [c.input.description, 'Initializing…'])];
    return [...calls.flatMap(toolRows), ...calls.filter((c) => c.byHook).map((c) => `${c.denied ? 'Denied' : 'Allowed'} by PermissionRequest hook`)];
  }
  const asks = (c, mode) => (c.name === 'AskUserQuestion' || c.name === 'ExitPlanMode' ? true : !MAIN_TOOLS.includes(c.name) || c.name === 'EnterPlanMode' || c.name === 'Agent' || mode === 'bypassPermissions' || mode === 'auto' ? false : c.name === 'Bash' ? true : c.input.file_path !== PLAN && mode !== 'acceptEdits');

  /** a command too long for the program's own reader has a row more and an option less. Recorded: 31 letters and 15 513; between them nobody looked */
  const unread = (c) => c.input.command.length >= 15000;
  /** the dialog of one asked call: its rows, and what each road of answering it means */
  function dialogOf(agent, c, done) {
    const from = agent.id ? ' · from the general-purpose agent' : '', no = { label: 'No', no: true };
    const esc = () => done({ no: true }), pick = (o) => done(o);
    const help = agent.id ? 'tab to amend · ctrl+x ctrl+k twice to stop background agents · esc to cancel' : 'tab to amend · esc to cancel';
    if (c.name === 'Bash') return dialog({ head: ['Permission Required: Bash command' + from, `> ${c.input.description || ''}`, ...c.input.command.split('\n').map((l) => `> ${l}`), ...(unread(c) ? ['> Parser aborted (timeout, resource limit, or over-length)'] : []), 'Do you want to proceed?'], options: [{ label: 'Yes' }, ...(unread(c) ? [] : [{ label: `Yes, and always allow access to ${CWD} from this project`, pick: () => unmeasured('«always allow», chosen in the terminal') }]), { label: 'Yes, and switch to auto mode — · auto mode handles these prompts for you', pick: () => unmeasured('auto mode, chosen in the terminal') }, no], help, onPick: pick, onEsc: esc });
    if (c.name === 'Write') return dialog({ head: ['Permission Required: Create file' + from, path.basename(c.input.file_path), ...c.input.content.split('\n'), `Do you want to create ${path.basename(c.input.file_path)}?`], options: [{ label: 'Yes', assumed: 'a file allowed in the terminal' }, { label: 'Yes, and switch to accept edits (auto-approve file edits and common file commands) for this session (shift+tab)', pick: () => unmeasured('accept edits, chosen in the terminal') }, no], help, onPick: pick, onEsc: esc });
    if (c.name === 'ExitPlanMode' && c.input.plan === undefined) return dialog({ head: ['Permission Required: Exit plan mode?', 'Claude wants to exit plan mode'], options: [{ label: 'Yes, and switch to default (ask each time) for this session', mode: 'default', assumed: 'an empty plan left in the terminal' }, no], onPick: pick, onEsc: esc });
    if (c.name === 'ExitPlanMode') return dialog({ head: ['Permission Required: Ready to code?', "Here is Claude's plan:", ...plainOf(c.input.plan), 'Would you like to proceed?'], options: [{ label: 'Yes, and use auto mode', mode: 'auto', assumed: 'a plan answered in the terminal' }, { label: 'Yes, manually approve edits', mode: 'default', assumed: 'a plan answered in the terminal' }, { label: 'No, keep planning — shift+tab to approve with this feedback', pick: () => unmeasured('a plan refused in the terminal') }], onPick: pick, onEsc: esc });
    if (c.name === 'AskUserQuestion') return questionPages(c, done);
    return null;
  }
  function questionPages(c, done) {
    const qs = c.input.questions, answers = {};
    const headRow = () => (qs.length > 1 ? 'Questions: ' : 'Question: ') + qs.map((q) => q.header + (answers[q.question] !== undefined ? ' (answered)' : '')).join(', ');
    const esc = () => done({ no: true });
    const page = (k) => {
      if (k === qs.length) return dialog({ head: [headRow(), ...qs.map((q) => `${q.header}: ${answers[q.question]}`)], yn: true, help: 'esc to cancel', options: [{ key: 'y', label: 'Submit answers', assumed: 'answers sent in the terminal' }, { key: 'n', label: 'Cancel', pick: () => unmeasured('the last page of a question left with n') }], onPick: () => done({ answers }), onEsc: esc });
      const q = qs[k], rest = [{ label: 'Other', pick: () => unmeasured('a question answered with Other') }, ...(older(BUILD, '2.1.335') ? [{ label: 'Chat about this', pick: () => unmeasured('Chat about this') }] : [])];
      return dialog({ head: [headRow(), `> ${q.question}`], multi: q.multiSelect, options: [...q.options.map((o) => ({ label: o.label + (o.description ? ` — ${o.description}` : ''), value: o.label })), ...rest], ...(q.multiSelect ? { select: (n) => `Select with numbers [1-${n}] (comma- or space-separated for several). Then Enter to Next or Escape to cancel:` } : {}),
        onPick: (o, all) => { answers[q.question] = all.map((x) => x.value).join(', '); if (k + 1 === qs.length && qs.length === 1 && !q.multiSelect) { assumed('answers sent in the terminal'); done({ answers }); } else { const next = page(k + 1), i = S.dialogs.findIndex((d) => d === shown.d); next.ready = true; shown.d = S.dialogs[i] = next; paint(); } }, onEsc: esc });
    };
    const shown = { d: page(0) }; const first = shown.d; first.current = () => shown.d; return first;
  }

  /** may this call run? → { no, message, input, answers, mode, byHook } ; throws CUT when the turn was cut meanwhile */
  async function permit(agent, c, t) {
    const blocked = (why = '') => {
      say7501(`blocked:app=claude-code:kind=${c.name === 'AskUserQuestion' ? 'question' : 'permission'}:msg=${b64(why + (c.name === 'AskUserQuestion' ? `answer: ${c.input.questions[0].question} (${c.input.questions[0].options.map((o) => o.label).join(' · ')})` : c.name === 'ExitPlanMode' ? 'approve plan' : c.name === 'Bash' && unread(c) ? 'permission prompt' : `approve ${c.name}: ${c.name === 'Bash' ? c.input.command : c.input.file_path}`))}`);
      note('waiting', c.name === 'AskUserQuestion' ? 'input needed' : 'permission prompt');
    };
    if (!agent.id) { S.status = 'Waiting for permission…'; blocked(); paint(); }
    if (c.name === 'Bash' && !unread(c) && (c.input.command.length > 400 || c.input.command.includes('\n'))) unmeasured(`a command of ${plural(c.input.command.length, 'letter')} in ${plural(c.input.command.split('\n').length, 'line')}`);
    else if (c.name === 'Bash' && !unread(c) && c.input.command.length > 40) assumed('a command of more than 40 letters');
    const suggestions = c.name === 'Bash' ? unread(c) ? [] : [{ type: 'addDirectories', directories: [CWD], destination: 'session' }, { type: 'setMode', mode: 'acceptEdits', destination: 'session' }] : c.name === 'Write' || c.name === 'Edit' ? [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] : null;
    const held = call('PermissionRequest', { tool_name: c.name, tool_input: c.input, ...(suggestions ? { permission_suggestions: suggestions } : {}) }, { agent, tool: c.name, shown: false });
    let d = null, shownIt = false, stopTimer = () => { };
    const out = await new Promise((settle) => {
      let over = false; const done = (v) => { if (!over) { over = true; settle(v); } };
      d = dialogOf(agent, c, (v) => done({ ...v, by: 'person' }));
      if (!d) { unmeasured(`the dialog of ${c.name}`); return; }
      held.reply.then((r) => { if (r && r.failed && !over) { if (agent.id) unmeasured("a helper's call that failed"); else blocked(`PermissionRequest hook failed: ${r.failed} · `); } const v = decisionOf(r, c); if (v) done({ ...v, byHook: true }); else if (agent.id && !over) { shownIt = true; blocked(); open(d); } });
      if (!agent.id) stopTimer = later(330, () => { if (!over) open(d); });   // measured: 315 to 360 ms behind the call, also while the call is held
      t.onCut = () => done({ cut: true });
    });
    t.onCut = null; stopTimer(); close(d.current ? d.current() : d);
    if (out.cut) { held.end(); throw CUT; }
    if (out.by === 'person' && out.no) held.end();   // a No or Esc in the terminal ends our held call; a Yes leaves it open
    if (out.mode) { S.mode = out.mode; }
    if (agent.id && shownIt) { note(S.turn || S.helpers.size ? 'busy' : 'idle'); if (out.by === 'person' && !out.no) assumed("a helper's ask allowed in the terminal"); }
    if (out.by === 'person' && out.no && agent.id) unmeasured("a helper's ask refused in the terminal");
    if (!agent.id && !(out.by === 'person' && out.no)) { say7501('working:app=claude-code'); note('busy'); S.status = verb + '…'; }
    return out;
  }
  function decisionOf(r, c) {
    const d = r && r.hookSpecificOutput && r.hookSpecificOutput.hookEventName === 'PermissionRequest' && r.hookSpecificOutput.decision; if (!d) return null;
    if (d.behavior === 'deny') { if (d.interrupt) { unmeasured('a No that stops the turn (interrupt)'); return null; } return { no: true, message: d.message || '' }; }
    if (d.behavior !== 'allow') return null;
    if (c.name === 'ExitPlanMode' && !d.updatedInput) return null;   // measured: a plain allow of a plan is ignored, the dialog stays
    if (c.name === 'AskUserQuestion' && !(d.updatedInput && d.updatedInput.answers)) { unmeasured('a question allowed without answers'); return null; }
    const given = d.updatedPermissions || [], set = given.find((p) => p.type === 'setMode');
    if (given.length && (c.name !== 'ExitPlanMode' || given.length > 1 || !set)) assumed('a rule given back with a yes');   // the coordinator's note: the next equal command is asked again
    return { input: d.updatedInput, answers: c.name === 'AskUserQuestion' ? (d.updatedInput && d.updatedInput.answers) || {} : undefined, mode: set ? set.mode : c.name === 'ExitPlanMode' ? (c.input.plan === undefined ? 'default' : 'auto') : undefined };
  }

  const echoed = (command) => { const all = [...command.matchAll(/(?:^|&&|;|\n)\s*echo\s+("[^"]*"|'[^']*'|[^\n;&|]+)/g)]; return all.length ? all[all.length - 1][1].trim().replace(/^(["'])(.*)\1$/, '$2') : ''; };
  /** what the tool did, said by the fake: { text for the model, response for our call, rows for the screen } */
  function carryOut(agent, c, given, t) {
    const I = c.input, base = I.file_path && path.basename(I.file_path);
    if (c.name === 'Bash') { const w = echoed(I.command); if (!w) assumed('a command without output'); return { text: w, response: { stdout: w, stderr: '', interrupted: false, isImage: false, noOutputExpected: false }, rows: w ? w.split('\n') : ['(No output)'] }; }
    if (c.name === 'Write') { const had = files.has(I.file_path); files.set(I.file_path, I.content); const n = I.content.split('\n').length - 1; return { text: had ? `The file ${I.file_path} has been updated successfully.` : `File created successfully at: ${I.file_path}`, response: { type: had ? 'update' : 'create', filePath: I.file_path, content: I.content }, rows: I.file_path === PLAN ? ['/plan to preview'] : [`Wrote ${plural(n, 'line')} to ${base}`, ...contentRows(I.content)] }; }
    if (c.name === 'Edit') {
      const before = files.get(I.file_path) || ''; if (/\n/.test(I.old_string + I.new_string) || !I.old_string || before.split(I.old_string).length !== 2) { unmeasured('an Edit of more than one row'); return { text: 'no such edit', response: {}, rows: [] }; }
      const after = before.replace(I.old_string, () => I.new_string); files.set(I.file_path, after);
      const a = before.split('\n').slice(0, -1), b = after.split('\n').slice(0, -1), rows = []; b.forEach((l, i) => (a[i] === l ? rows.push(` ${i + 1}   ${l}`) : rows.push(` ${i + 1} - ${a[i]}`, ` ${i + 1} + ${l}`)));
      return { text: `The file ${I.file_path} has been updated successfully.`, response: { filePath: I.file_path }, rows: ['Added 1 line, removed 1 line', ...rows] };
    }
    if (c.name === 'EnterPlanMode') { S.mode = 'plan'; return { text: 'Entered plan mode. You should now focus on exploring the codebase and designing an implementation approach.', response: { message: 'Entered plan mode.' }, rows: [] }; }
    if (c.name === 'ExitPlanMode') return { text: I.plan === undefined ? 'User has approved exiting plan mode.' : `User has approved your plan. You can now start coding.\n\nYour plan has been saved to: ${PLAN}`, response: I.plan === undefined ? {} : { plan: I.plan, isAgent: false, filePath: PLAN }, rows: [] };
    if (c.name === 'AskUserQuestion') {
      c.answers = given.answers || {}; const labels = I.questions.every((q) => { const v = c.answers[q.question]; return v !== undefined && String(v).split(', ').every((x) => q.options.some((o) => o.label === x)); });
      const pairs = Object.entries(c.answers).map(([q, a]) => `"${q}"="${a}"`).join(', '), any = I.questions.some((q) => c.answers[q.question] !== undefined);
      return { text: !any ? 'The user did not answer the questions.' : labels ? `Your questions have been answered: ${pairs}. You can now continue with these answers in mind.` : `The user answered: ${pairs}.`, response: { questions: I.questions, answers: c.answers }, rows: [] };
    }
    if (c.name === 'Agent') { const h = startHelper(c, t); return { text: `Async agent launched successfully.\nagentId: ${h.id}`, response: { isAsync: true, status: 'async_launched', agentId: h.id, description: I.description, prompt: I.prompt }, rows: ['Backgrounded agent (↓ to manage · ctrl+o to expand)'], helper: h }; }
    return null;
  }
  const inputOf = (c) => { if (c.name === 'ExitPlanMode') return planText() === null ? {} : { plan: planText(), planFilePath: PLAN }; if (c.name === 'Agent') { const { run_in_background: _, ...rest } = c.input; return rest; } return c.name === 'Edit' ? { ...c.input, replace_all: c.input.replace_all || false } : c.input; };
  async function runCall(agent, c, t) {
    const live = () => { if (t.cut) throw CUT; };
    c.input = inputOf(c);
    if (!agent.id) S.status = verb + '…';
    if (!agent.id) t.acted = true;
    await hook('PreToolUse', { tool_name: c.name, tool_input: c.input, tool_use_id: c.id }, { agent, tool: c.name }); live();
    const given = asks(c, S.mode) ? await permit(agent, c, t) : {};
    c.byHook = !!given.byHook;
    if (given.no && given.byHook !== true && given.by === 'person') { c.state = 'refused'; if (c.of > 1) unmeasured('one of several calls refused in the terminal'); throw { refused: c }; }
    const back = (text, bad) => ({ type: 'tool_result', tool_use_id: c.id, content: text, ...(bad ? { is_error: true } : {}) });
    if (given.no) { c.state = 'denied'; c.denied = given.message; if (!agent.id) paint(); leaveQueue(agent, c, t); row({ type: 'user', message: { role: 'user', content: [back(given.message, true)] }, toolUseResult: 'Error: ' + given.message }, agent.id ? agent : null); return back(given.message, true); }
    if (given.input && c.name !== 'AskUserQuestion' && c.name !== 'ExitPlanMode') c.input = given.input;
    c.state = 'running'; if (!agent.id) paint();
    const r = carryOut(agent, c, given, t); if (!r) { unmeasured(`the tool ${c.name}`); return back('no such tool', true); }
    c.out = r.rows;
    const post = call('PostToolUse', { tool_name: c.name, tool_input: c.name === 'ExitPlanMode' ? {} : c.input, tool_response: r.response, tool_use_id: c.id, duration_ms: 1 }, { agent, tool: c.name });
    if (r.helper) hook('SubagentStart', { agent_id: r.helper.id, agent_type: 'general-purpose' }, { shown: false });
    await post.reply; live();
    c.state = 'done'; if (!agent.id) paint(); if (r.helper) r.helper.go();
    leaveQueue(agent, c, t); row({ type: 'user', message: { role: 'user', content: [back(r.text)] }, toolUseResult: r.response }, agent.id ? agent : null);
    return back(r.text);
  }
  /** a message sent while a turn runs goes into its next step, where there is one: it leaves the queue before the last result is written … */
  function leaveQueue(agent, c, t) {
    if (agent.id || !c.last || !S.queue.length) return;
    t.between = S.queue.filter((q) => q.kind === 'typed'); S.queue = S.queue.filter((q) => q.kind !== 'typed'); if (S.queue.length) assumed('a helper’s end that waits while a turn goes on to its next step');
    for (const q of t.between) row({ type: 'queue-operation', operation: 'remove', timestamp: new Date().toISOString() });
  }
  /** … and stands behind that result as an attachment, no message of its own: it has no number and starts no turn */
  function takeIn(t) {
    const got = t.between || []; t.between = null; if (!got.length) return;
    assumed('a message taken in between two steps: its place on the screen, its wrapping for the model');
    for (const q of got) { row({ type: 'attachment', uuid: null, attachment: { type: 'queued_command', prompt: q.text } }); S.items.push({ rows: () => wrapRows('you: ' + q.text, COLS), done: true }); }
    pushUser(main, got.map((q) => ({ type: 'text', text: q.text }))); paint();
  }
  async function runCalls(agent, calls, t) {
    if (calls.every((c) => c.name === 'Agent')) return Promise.all(calls.map((c) => runCall(agent, c, t)));
    const out = t.got = []; for (const c of calls) out.push(await runCall(agent, c, t)); return out;
  }

  // ── the model ──
  const pushUser = (agent, blocks) => { const last = agent.messages[agent.messages.length - 1]; if (last && last.role === 'user') last.content.push(...blocks); else agent.messages.push({ role: 'user', content: [...blocks] }); };
  /** one request; the reply is shown as it comes. → { calls, text } ; throws CUT, or { wall } */
  function ask(agent, t) {
    const body = JSON.stringify({ model: MODEL, max_tokens: 1000, stream: true, ...(S.mode === 'plan' && !agent.id ? { system: [{ type: 'text', text: `plan file: ${PLAN}` }] } : {}), tools: (agent.id ? SIDE_TOOLS : MAIN_TOOLS).map((name) => ({ name, input_schema: { type: 'object' } })), messages: agent.messages });
    return new Promise((resolve, reject) => {
      const blocks = t.blocks = []; let msg = { id: '' }, stop = null, buf = '', cur = null, over = false;
      const end = (f, v) => { if (over) return; over = true; side.requests--; delete side.reading[msg.id]; touched(); t.req = null; f(v); };
      side.requests++; touched();
      const req = http.request(new URL('/v1/messages?beta=true', env.ANTHROPIC_BASE_URL), { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), authorization: `Bearer ${env.ANTHROPIC_AUTH_TOKEN || ''}`, 'anthropic-version': '2023-06-01' } }, (res) => {
        res.setEncoding('utf8');
        if (res.statusCode !== 200) { let e = ''; res.on('data', (c) => { e += c; }); res.on('end', () => { let m = ''; try { m = JSON.parse(e).error.message; } catch { } end(reject, { wall: { status: res.statusCode, message: m } }); }); return; }
        res.on('data', (c) => { buf += c; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i).split('\n').find((x) => x.startsWith('data: ')); buf = buf.slice(i + 2); if (l) { event(JSON.parse(l.slice(6))); side.reading[msg.id] = (side.reading[msg.id] || 0) + 1; touched(); } } });
        res.on('end', () => (stop ? end(resolve, { blocks, id: msg.id }) : end(reject, t.cut ? CUT : { wall: { status: 0, message: 'the reply broke off' } })));
        res.on('error', () => end(reject, t.cut ? CUT : { wall: { status: 0, message: 'the reply broke off' } }));
      });
      req.on('error', (e) => end(reject, t.cut ? CUT : { wall: { status: 0, message: e.code || 'no answer' } }));
      t.req = { destroy: () => { req.destroy(); end(reject, CUT); } };
      req.end(body);
      function event(o) {
        if (over) return;
        if (o.type === 'message_start') msg = o.message;
        else if (o.type === 'content_block_start') { cur = { ...o.content_block, json: '' }; blocks.push(cur); if (cur.type === 'text') cur.item = agent.id ? null : textItem(msg.id, t); else if (cur.type === 'thinking') cur.since = Date.now(); }
        else if (o.type === 'content_block_delta') { const d = o.delta; if (d.type === 'text_delta') { cur.text += d.text; if (cur.item) cur.item.grow(cur.text, false); } else if (d.type === 'input_json_delta') cur.json += d.partial_json; else if (d.type === 'thinking_delta') cur.thinking += d.thinking; }
        else if (o.type === 'content_block_stop') {
          if (cur.type === 'text' && cur.item) cur.item.grow(cur.text, true);
          else if (cur.type === 'thinking' && !agent.id && Date.now() - cur.since >= 500) settledRows([`Thought for ${Math.max(1, Math.round((Date.now() - cur.since) / 1000))}s (ctrl+o to expand)`]);
        } else if (o.type === 'message_delta') stop = o.delta.stop_reason;
      }
    });
  }
  /** a reply's text on the screen: nothing before its first whole line; then, with motion allowed, whole words of the open line */
  function textItem(messageId, t) {
    const it = { shown: null, rows: () => (it.shown === null ? [] : plainOf(it.shown).flatMap((l, i) => wrapRows((i ? '' : 'claude: ') + l, COLS))) }; let told = 0, index = 0;
    S.items.push(it);
    it.grow = (text, whole) => {
      const nl = text.lastIndexOf('\n'), at = whole ? text.length : nl < 0 ? -1 : reduced ? nl : Math.max(nl, text.search(/\s\S*$/));
      if (whole || nl + 1 > told) { const upTo = whole ? text.length : nl + 1; hook('MessageDisplay', { turn_id: t.id, message_id: messageId, index: index++, final: whole, delta: text.slice(told, upTo) }, { shown: false }); told = upTo; }
      if (at < 0) return;
      if (whole && /(?:^|[\s(])[*_][^\s*_]|\[[^\]\n]+\]\(|^\s*>|~~/m.test(text.replace(/```[\s\S]*?```/g, ''))) unmeasured('a mark of a reply that no recording holds');
      it.shown = text.slice(0, at); t.spoke = true; it.done = whole; S.status = whole ? verb + '…' : ''; paint();
    };
    return it;
  }

  // ── a turn ──
  const working = () => { say7501('working:app=claude-code'); for (const h of S.helpers.values()) say7501(`working:app=claude-code:id=${h.id}:title=${b64(h.title)}`); };
  const endMarks = (state) => { osc133('C'); osc133('D'); if (state !== 'idle') write('\x07'); if (state) say7501(state); };
  /** kind: 'typed' = a person's words, 'notice' = a helper's end */
  function submit(text, kind = 'typed', shown = null, typed = '') {
    const m = { text, kind, shown, typed, asked: null };
    if (kind === 'typed') S.promptedAt = Date.now();
    const enqueued = () => row({ type: 'queue-operation', operation: 'enqueue', timestamp: new Date().toISOString(), content: text });
    if (S.turn && S.turn.command) { unmeasured(`a message while ${S.turn.command} runs`); return; }
    if (S.turn) { S.queue.push(m); enqueued(); m.asked = kind === 'typed' ? hook('UserPromptSubmit', { prompt: text }) : null; paint(); return; }
    if (kind === 'typed') say7501('working:app=claude-code'); else { enqueued(); dequeued(m); }   // a helper's end goes through the queue at rest too, a person's words do not
    start(m);
  }
  /** the file says that a message left the queue: once, before the rows that close the turn it waited behind */
  const dequeued = (m) => { if (m && !m.taken) { m.taken = true; row({ type: 'queue-operation', operation: 'dequeue', timestamp: new Date().toISOString() }); } };
  async function start(m) {
    const t = S.turn = { id: crypto.randomUUID(), text: m.text, kind: m.kind, cut: false, req: null, onCut: null, spoke: false, since: Date.now(), item: null };
    S.status = verb + '…'; note('busy'); if (S.note) { S.note = ''; assumed('a message behind a wall'); }
    t.item = { rows: () => (m.shown ? [m.shown] : wrapRows('you: ' + m.text, COLS)), done: true, typed: m.typed, at: Date.now() }; S.items.push(t.item);
    if (!m.asked) { S.hook = (HOOKS.UserPromptSubmit || []).length ? 'UserPromptSubmit' : ''; paint(); }
    try {
      await (m.asked || hook('UserPromptSubmit', { prompt: m.text })); if (t.cut) throw CUT;
      osc133('A;redraw=0'); working(); paint();
      const first = !main.messages.length;
      t.item.before = main.messages.length; t.item.leaf = leaf; t.item.turns = S.turns && { ...S.turns }; t.pushed = true;
      pushUser(main, [...(first ? [{ type: 'text', text: '<system-reminder>\nmade words of the stand-in\n</system-reminder>\n' }] : []), { type: 'text', text: m.text }]);   // the program's own words ride in the first message alone
      if (first) { row({ type: 'mode', mode: 'normal' }); row({ type: 'permission-mode', permissionMode: S.mode }); titleOf(m.text); }
      row({ type: 'user', message: { role: 'user', content: m.text }, promptId: crypto.randomUUID(), permissionMode: S.mode, ...(m.kind === 'typed' ? { origin: { kind: 'human' }, ...(m.asked ? { promptSource: 'queued', sentAtMs: t.item.at } : { promptSource: 'typed' }), ...(S.turns ? { turnPosition: { promptIndex: ++S.turns.promptIndex, turnIndex: ++S.turns.turnIndex } } : {}) } : { origin: { kind: 'task-notification' } }) });
      if (S.rewound) { S.rewound = false; row({ type: 'last-prompt', leafUuid: '00000000-0000-0000-0000-000000000000', explicit: true }); }   // the one mark of a rewind stands behind the next message, not at the press
      const said = await loop(main, t);
      row({ type: 'last-prompt', lastPrompt: m.text, leafUuid: leaf });
      if (t.cut) throw CUT;
      const bg = [...S.helpers.values()].map((h) => ({ id: h.id, type: 'subagent', status: 'running', description: h.title, agent_type: 'general-purpose' }));
      await hook('Stop', { stop_hook_active: false, last_assistant_message: said, background_tasks: bg, session_crons: [] }); if (t.cut) throw CUT;
      dequeued(S.queue[0]);
      if ((HOOKS.Stop || []).length) row({ type: 'system', subtype: 'stop_hook_summary', hookCount: HOOKS.Stop.length, hookErrors: [], preventedContinuation: false });
      row({ type: 'system', subtype: 'turn_duration', durationMs: Date.now() - t.since, isMeta: false });
      endMarks(S.helpers.size || S.queue.length ? null : 'done:app=claude-code');
      const secs = Math.floor((Date.now() - t.since) / 1000), clock = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const last = S.helpers.size ? `Waiting for ${plural(S.helpers.size, 'background agent')} to finish` : `${VERBS[msgNo % VERBS.length]} for ${secs}s · done ${clock}`;
      S.items.push({ rows: () => [last], done: true }); finish(t);
    } catch (e) {
      if (e === CUT) return;                       // the one that cut it has said what there is to say
      if (e && e.refused) return refusedByPerson(t, e.refused);
      if (e && e.wall) return wall(t, e.wall);
      throw e;
    }
  }
  function finish(t) {
    if (S.turn !== t) return;
    S.turn = null; S.status = ''; S.hook = ''; const next = S.queue.shift();
    if (S.queue.some((q) => q.kind === 'typed') && next && next.kind === 'typed') unmeasured('two queued messages');
    if (next) { dequeued(next); start(next); return; }
    note(S.helpers.size ? 'busy' : 'idle'); paint();
  }
  async function loop(agent, t) {
    let said = '';
    for (;;) {
      t.asking = true; const r = await ask(agent, t); t.asking = false; msgNo++;
      const usage = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, calls = [], content = [];
      for (const b of r.blocks) {
        const block = b.type === 'tool_use' ? { type: 'tool_use', id: b.id, name: b.name, input: JSON.parse(b.json || '{}') } : b.type === 'text' ? { type: 'text', text: b.text } : { type: 'thinking', thinking: b.thinking, signature: '' };
        content.push(block); if (block.type === 'tool_use') calls.push({ ...block, state: 'waiting', place: ++placeNo }); if (block.type === 'text') said = b.text.trim();
        row({ type: 'assistant', message: { id: r.id, type: 'message', role: 'assistant', model: MODEL, content: [block], stop_reason: r.blocks.some((x) => x.type === 'tool_use') ? 'tool_use' : 'end_turn', stop_sequence: null, usage }, requestId: 'req_' + msgNo }, agent.id ? agent : null);
      }
      agent.messages.push({ role: 'assistant', content });
      t.got = []; if (!calls.length) return said;
      for (const c of calls) { c.of = calls.length; c.last = c === calls[calls.length - 1]; } if (!agent.id) { const g = { rows: () => groupRows(calls) }; S.items.push(g); S.status = verb + '…'; paint(); }
      const results = await runCalls(agent, calls, t);
      if (t.cut) throw CUT;
      pushUser(agent, results); if (!agent.id) takeIn(t);
    }
  }
  /** the calls of the last reply that got no result: the next request says so, as the program does */
  function settleOpenCalls(words, got = []) {
    const last = main.messages[main.messages.length - 1]; if (!last || last.role !== 'assistant') return;
    const open = last.content.filter((b) => b.type === 'tool_use' && !got.some((g) => g.tool_use_id === b.id)); if (!open.length) return;
    const blocks = open.map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: words, is_error: true }));
    row({ type: 'user', message: { role: 'user', content: blocks }, toolUseResult: 'User rejected tool use' }); row({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user for tool use]' }] } });
    pushUser(main, [...got, ...blocks, { type: 'text', text: '[Request interrupted by user for tool use]\n' }]);
  }
  const interruptCall = (reason) => { if (!older(BUILD, '2.1.335')) hook('Interrupt', { source: 'user', reason, via: 'terminal' }, { shown: false }); };
  function refusedByPerson(t) { t.cut = true; settleOpenCalls(REFUSED, t.got); endMarks('idle:app=claude-code'); interruptCall('permission_denied'); finish(t); }
  function wall(t, w) {
    const words = `API Error: ${w.status ? `Request rejected (${w.status})` : 'Unable to connect'} · ${w.message}`;
    if (w.status !== 429) unmeasured(`a request answered with ${w.status || w.message}`);
    endMarks(null); say7501(`error:app=claude-code:msg=${b64(words)}`); S.items.push({ rows: () => wrapRows('error: ' + words, COLS), done: true }); S.note = 'Send a message to try again';
    row({ type: 'assistant', message: { id: crypto.randomUUID(), type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: words }], stop_reason: 'stop_sequence', stop_sequence: '', usage: { input_tokens: 0, output_tokens: 0 } }, error: w.status === 429 ? 'rate_limit' : 'unknown', isApiErrorMessage: true });
    hook('StopFailure', { error: w.status === 429 ? 'rate_limit' : 'unknown', last_assistant_message: words }, { shown: false }); finish(t);
  }
  /** Esc in a turn, or the sending key that puts the queue in front */
  function cutTurn(by) {
    const t = S.turn; if (!t || t.cut) return;
    if (by === 'esc' && t.onCut) { unmeasured('Esc before the dialog of an asked call stands'); return; }
    if (by === 'esc' && (t.spoke || t.acted || t.kind !== 'typed')) assumed('Esc behind the first words or a tool of a turn');
    if (by === 'esc' && S.queue.length) assumed('Esc in a turn with a message waiting');
    if (by === 'queue' && t.acted) unmeasured('a message sent at once over a tool or its dialog');
    t.cut = true; if (t.req) t.req.destroy(); if (t.onCut) t.onCut();
    if (by === 'queue') dequeued(S.queue[0]);
    settleOpenCalls(REFUSED, t.got);
    const half = (t.blocks || []).filter((b) => b.type === 'text' && b.text.trim()).map((b) => ({ type: 'text', text: b.text }));   // what had come of the reply stays, in the file and for the model
    if (t.asking && half.length && (by === 'queue' || t.spoke)) { row({ type: 'assistant', message: { id: 'msg_cut', type: 'message', role: 'assistant', model: MODEL, content: half, stop_reason: null, stop_sequence: null, usage: {} } }); main.messages.push({ role: 'assistant', content: half }); }
    if (by === 'queue') { endMarks(null); note('idle'); finish(t); return; }
    if (!t.spoke && !t.acted && t.kind === 'typed') {   // before the first word: the words go back into the box, their row goes
      S.items = S.items.filter((i) => i !== t.item); const last = main.messages[main.messages.length - 1]; if (t.pushed) { last.content.pop(); if (!last.content.length) main.messages.pop(); takenBack(t.item); }
      if (!S.box.text) S.box = { text: t.text, pos: t.text.length };
    } else S.items.push({ rows: () => ['Interrupted · What should Claude do instead?'], done: true });
    endMarks('idle:app=claude-code'); interruptCall('stop'); finish(t);
  }
  /** a message is taken back: the next one hangs on the row before it, and its numbers are given again. The very first one has none before it: the next one hangs on the last row */
  function takenBack(item) { leaf = item.leaf || leaf; S.turns = item.turns || null; S.rewound = true; }
  function titleOf(text) {   // the program's side request: a title for the conversation
    const body = JSON.stringify({ model: MODEL, max_tokens: 100, stream: true, messages: [{ role: 'user', content: `<session>\n${text}\n</session>\n\nWrite the title.` }] });
    side.requests++; touched(); let buf = '', got = ''; const over = () => { side.requests--; touched(); };
    const req = http.request(new URL('/v1/messages?beta=true', env.ANTHROPIC_BASE_URL), { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
      res.setEncoding('utf8'); res.on('data', (c) => { buf += c; }); res.on('error', over);
      res.on('end', () => { for (const l of buf.split('\n')) if (l.startsWith('data: ')) { const o = JSON.parse(l.slice(6)); if (o.type === 'content_block_delta' && o.delta.text) got += o.delta.text; } let name = null; try { name = JSON.parse(got).title; } catch { } if (name) write(`\x1b]0;${name}\x07`); over(); });
    }); req.on('error', over); req.end(body);
  }

  // ── helpers: their own conversation beside the main one ──
  function startHelper(c, parent) {
    const h = { id: 'a' + id8(), place: c.place, title: c.input.description, messages: [{ role: 'user', content: [{ type: 'text', text: c.input.prompt }] }], since: Date.now(), leaf: null };
    S.helpers.set(h.id, h); say7501(`working:app=claude-code:id=${h.id}:title=${b64(h.title)}`);
    h.go = async () => {
      const t = h.turn = { id: parent.id, cut: false, req: null, onCut: null };
      row({ type: 'user', message: { role: 'user', content: c.input.prompt } }, h);
      let said = ''; try { said = await loop(h, t); } catch (e) { if (e === CUT) return; if (e && e.refused) said = ''; else if (e && e.wall) { unmeasured('a helper at a wall'); } else throw e; }
      S.helpers.delete(h.id); say7501(`clear:id=${h.id}`);
      hook('SubagentStop', { agent_id: h.id, agent_type: 'general-purpose', stop_hook_active: false, agent_transcript_path: transcript(h), last_assistant_message: said }, { shown: false });
      submit(`<task-notification>\n<task-id>${h.id}</task-id>\n<tool-use-id>${c.id}</tool-use-id>\n<status>completed</status>\n<summary>Agent "${h.title}" finished</summary>\n<result>${said}</result>\n</task-notification>`, 'notice', `Agent "${h.title}" finished · ${Math.round((Date.now() - h.since) / 1000)}s`);
    };
    return h;
  }

  // ── the program's own commands ──
  const commandRows = (name) => row({ type: 'user', message: { role: 'user', content: `<command-name>/${name}</command-name>\n            <command-message>${name}</command-message>\n            <command-args></command-args>` } });
  const settledRows = (rows) => S.items.push({ rows: () => rows, done: true });
  async function command(text) {
    const name = text.split(' ')[0]; S.box = { text: '', pos: 0 };
    if (name === '/exit') { assumed('/exit'); return leave(0, 'prompt_input_exit'); }
    if (name === '/clear') {
      say7501('working:app=claude-code'); note('busy'); const it = { rows: () => ['you: /clear'], done: true }; S.items.push(it); S.turn = { text, cut: true, command: name }; S.status = verb + '…'; S.hook = 'SessionEnd'; paint();
      await hook('SessionEnd', { reason: 'clear' });
      osc133('A;redraw=0'); endMarks('idle:app=claude-code'); sid = crypto.randomUUID(); leaf = null; main.messages = []; S.items = []; S.turn = null; S.turns = null; S.rewound = false; S.status = ''; S.hook = ''; commandRows('clear'); row({ type: 'system', subtype: 'local_command', content: '<local-command-stdout></local-command-stdout>', level: 'info', isMeta: false }); note('idle'); paint();
      hook('SessionStart', { source: 'clear' }, { shown: false }); return undefined;
    }
    if (name === '/compact') {
      osc133('A;redraw=0'); say7501('working:app=claude-code'); note('busy'); S.items.push({ rows: () => ['you: /compact'], done: true }); S.turn = { text, cut: true, command: name };
      for (const [status, ev, data] of [['Running PreCompact hooks…', 'PreCompact', { trigger: 'manual', custom_instructions: null }], ['Compacting conversation…'], ['Running SessionStart hooks…', 'SessionStart', { source: 'compact' }], ['Running PostCompact hooks…', 'PostCompact', { trigger: 'manual', compact_summary: 'made' }]]) { S.status = status; S.hook = ''; paint(); if (ev) await hook(ev, data); }
      const own2 = (ev) => (HOOKS[ev] || []).flatMap((g) => g.hooks || []).map((h) => `${ev} [${h.type === 'http' ? h.url : h.command}] completed successfully`);
      S.items = []; S.turn = null; S.status = ''; S.hook = ''; main.messages = [{ role: 'user', content: [{ type: 'text', text: 'the conversation until here, in short' }] }];
      row({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', level: 'info', isMeta: false, compactMetadata: { trigger: 'manual' } }); row({ type: 'user', message: { role: 'user', content: 'the conversation until here, in short' }, isCompactSummary: true, isVisibleInTranscriptOnly: true }); commandRows('compact');
      row({ type: 'user', message: { role: 'user', content: '<local-command-stdout>Compacted (ctrl+o to see full summary)</local-command-stdout>' } });
      settledRows(['Conversation compacted (ctrl+o to see the summary)', ...wrapRows(`Earlier messages are saved in ${transcript()}`, COLS), 'you: /compact', 'Compacted (ctrl+o to see full summary)', ...own2('PreCompact'), ...own2('PostCompact')]); endMarks('done:app=claude-code'); note('idle'); paint(); return undefined;
    }
    if (name === '/model') {
      settledRows(['you: /model']); const d = dialog({ head: ['Select model', 'Your pick is the default for new sessions. For other models, use --model.'], options: ['Default (recommended) — made', 'Opus — made', '(selected) Sonnet — made', 'Haiku — made'].map((label) => ({ label })), help: ['◐ Medium effort (default) ←/→ to adjust', 's to use this session only · esc to cancel'], onPick: () => unmeasured('a model picked from the list'), onEsc: () => { closeOwn(d); unmeasured('the row behind a closed /model'); } });
      openOwn(d); return undefined;
    }
    if (name === '/rewind') return rewindList();
    return unmeasured(`the command ${name}`);
  }
  function rewindList() {
    const said = S.items.filter((i) => i.typed), numbers = said.map((i) => ({ label: i.typed, item: i }));
    const back = () => closeOwn(d);
    const d = dialog({ head: ['Rewind', 'Restore the code and/or conversation to the point before…'], options: [...numbers, { label: '(current)', pick: back }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'esc to cancel', onEsc: back,
      onPick: (o) => {
        const c = dialog({ head: ['Rewind', 'Restore to the point before you sent this message:', o.item.typed, `(${Math.round((Date.now() - o.item.at) / 1000)}s ago)`, 'The conversation goes back to before this message.', 'The code will be unchanged.'], options: [{ label: 'Restore conversation' }, { label: 'Summarize from here', pick: () => unmeasured('Summarize from here') }, { label: 'Summarize up to here', pick: () => unmeasured('Summarize up to here') }, { label: 'Never mind', pick: () => { assumed('Never mind at the choices of /rewind'); closeOwn(c); } }], help: 'enter to confirm · esc to go back', onEsc: () => unmeasured('Esc at the choices of /rewind'),
          onPick: () => { S.items = S.items.slice(0, S.items.indexOf(o.item)); main.messages = main.messages.slice(0, o.item.before); takenBack(o.item); S.box = { text: o.item.typed, pos: o.item.typed.length }; closeOwn(c); } });
        S.dialogs[0] = c; c.ready = true; paint();
      } });
    const list = d.list; d.list = () => list().flatMap((l, i) => (i < numbers.length ? [l, 'No code changes'] : [l]));
    openOwn(d);
  }

  // ── keys ──
  const setBox = (text, pos) => { const had = !!S.box.text; S.box = { text, pos }; paint(); if (had && !text) boxEmptied(); };
  const insert = (typed) => { const { text, pos } = S.box, s = typed.normalize('NFC'); setBox(text.slice(0, pos) + s + text.slice(pos), pos + s.length); };
  const marked = (s) => (s.length > 800 || (s.match(/\n/g) || []).length > 2 ? `\n\n<pasted_content id="${id8().slice(0, 4)}">\n${s}\n</pasted_content>` : null);
  function send(how) {
    const text = S.box.text; if (!text.trim()) { if (how === 'now' && S.queue.length) cutTurn('queue'); return; }
    if (/^\/\S*$/.test(text.trim()) && !S.turn) { command(text.trim()); return; }
    if (/^[/!]/.test(text) && !/^\/\S*\//.test(text)) { unmeasured(`a text that begins with ${text[0]}`); return; }
    const parts = S.pasted || [], sent = parts.reduce((x, p) => x.replace(p, () => marked(p)), text); S.pasted = [];
    S.box = { text: '', pos: 0 }; boxEmptied();
    submit(sent, 'typed', null, text);
    if (how === 'now' && S.queue.length) cutTurn('queue');
  }
  let chord = false, chordStop = () => { }, lastCc = 0; const chordOver = () => { chord = side.chord = false; touched(); };
  function key(k) {
    const d = S.page || (S.dialogs[0] && takesKeys(S.dialogs[0]) ? S.dialogs[0] : null);
    if (chord) { chordOver(); chordStop(); if (k === '\x13') { if (!d) send('now'); return; } if (k === '\r') { if (!d) { if (older(BUILD, '2.1.332')) return; send('queue'); } return; } if (k === '\x0b') { unmeasured('the helpers stopped by keys'); return; } }
    if (k === '\x18') { chord = side.chord = true; touched(); chordStop = later(3000, () => { chordOver(); S.chordNote = true; paint(); later(3000, () => { S.chordNote = false; paint(); }, { counted: false }); }, { counted: false }); return; }
    if (k === '\x03') {
      if ((d && !S.page) || (S.turn && !S.box.text)) { unmeasured(d ? 'Ctrl+C in a dialog' : 'Ctrl+C in a turn'); return; }
      const now = Date.now(); if (S.ctrlC && now - lastCc < 1000 * PACE) { assumed('Ctrl+C twice'); leave(0, 'prompt_input_exit'); return; } lastCc = now; S.ctrlC = true; setBox('', 0); later(1000, () => { S.ctrlC = false; paint(); }); return;
    }
    if (d) { if (k === '\r') d.enter(); else if (k === 'esc') d.onEsc && d.onEsc(); else if (k === '\x7f' || k === '\b') d.back(); return; }   // every other key changes nothing here (measured for the sending keys)
    if (k === '\r') send('enter');
    else if (k === '\n') insert('\n');
    else if (k === 'esc') { if (S.box.text) unmeasured('Esc with words in the box'); else if (S.turn) cutTurn('esc'); else unmeasured('Esc at rest'); }
    else if (k === '\x7f' || k === '\b') { const g = signs(S.box.text.slice(0, S.box.pos)); const cutAt = S.box.pos - (g.length ? g[g.length - 1].length : 0); setBox(S.box.text.slice(0, cutAt) + S.box.text.slice(S.box.pos), cutAt); }
    else if (k === 'left') setBox(S.box.text, Math.max(0, S.box.pos - (signs(S.box.text.slice(0, S.box.pos)).pop() || '').length));
    else if (k === 'right') setBox(S.box.text, Math.min(S.box.text.length, S.box.pos + (signs(S.box.text.slice(S.box.pos))[0] || '').length));
    else if (k === 'stab') { S.mode = NEXT_MODE[S.mode] || 'default'; paint(); announce(`[${MODES[S.mode].replace(/ \(.*/, '')}]`); }
  }
  let typedBytes = 0;
  function text(s) {
    if (F.openAt && typedBytes + s.length >= F.openAt) {   // the list opens between two letters: the rest goes where the keys go then
      const k = F.openAt - typedBytes; F.openAt = 0; text(s.slice(0, k));
      const x = dialog({ head: ['How is it going so far?'], options: [{ label: 'Good' }, { label: 'Bad' }], onPick: () => { close(x); paint(); }, onEsc: () => { close(x); paint(); } }); open(x); x.ready = true; paint(); if (k < s.length) text(s.slice(k)); return;
    }
    const d = S.page || (S.dialogs[0] && takesKeys(S.dialogs[0]) ? S.dialogs[0] : null); if (chord) { chordOver(); chordStop(); } typedBytes += s.length;
    if (d) d.type(s); else { if (marked(s)) (S.pasted ||= []).push(s); insert(s); }
  }
  const NAMED = { '\x1b[A': 'up', '\x1b[B': 'down', '\x1b[C': 'right', '\x1b[D': 'left', '\x1b[Z': 'stab' };
  let pending = '', escWait = null;
  function feed(s) {
    if (F.together && /^[^\x00-\x1f\x7f]+\r$/.test(s)) s = s.slice(0, -1) + '\n';
    pending += s; if (escWait) { clearTimeout(escWait); escWait = null; side.timers--; }
    for (;;) {
      if (!pending) return;
      if (pending.startsWith('\x1b[200~')) { const e = pending.indexOf('\x1b[201~'); if (e < 0) return; const p = pending.slice(6, e); pending = pending.slice(e + 6); text(p); continue; }
      let m = /^\x1b\[[0-9;?>=]*[ -/]*[@-~]/.exec(pending);
      if (m) { pending = pending.slice(m[0].length); if (NAMED[m[0]]) key(NAMED[m[0]]); continue; }
      m = /^\x1b[\]P][^\x07\x1b]*(?:\x07|\x1b\\)/.exec(pending);
      if (m) { pending = pending.slice(m[0].length); if (/^\x1b\]7501;\s*\?/.test(m[0])) terminalSpeaks(); continue; }
      if (/^\x1b(?:[[\]P][^\x07]*)?$/.test(pending)) { side.timers++; touched(); escWait = setTimeout(() => { escWait = null; side.timers--; const alone = pending === '\x1b'; pending = ''; if (alone) key('esc'); touched(); }, 50); return; }   // the first byte of more, or the key itself
      if (pending[0] === '\x1b') { pending = pending.slice(2); unmeasured('Esc and another key in one write'); continue; }
      m = /^[^\x00-\x1f\x7f]+/.exec(pending);
      if (m) { pending = pending.slice(m[0].length); text(m[0]); continue; }
      const c = pending[0]; pending = pending.slice(1); key(c);
    }
  }

  // ── the start, the pages before it, the end ──
  const terminalSpeaks = () => { if (S.words) return; S.words = true; if (S.page) { if (S.page.state) say7501(S.page.state); return; } say7501('idle:app=claude-code'); write('\x1b]0;Claude Code\x07'); };
  const QUESTIONS = '\x1b[>0q\x1b[?u\x1b]7501;?\x07\x1b[c';
  const showPage = (d, state) => { d.ready = true; d.state = state; S.page = d; paint(); };
  function startWords() {   // what its command line asks for and no recording shows
    for (const a of argv) if (/^--[a-z]/.test(a) && !['--settings', '--model', '--permission-mode'].includes(a)) { if (a === '--session-id') assumed('a start with an id of ours'); else unmeasured(`a start with ${a}`); }
    if (S.mode === 'dontAsk') { unmeasured('the mode dontAsk'); S.mode = 'default'; } else if (['plan', 'auto', 'bypassPermissions'].includes(S.mode)) assumed(`a start in the mode ${S.mode}`);
  }
  function pages() {
    const bad = Object.keys(settings.hooks || {}).filter((e) => !EVENTS.includes(e) && !(e === 'Interrupt' && !older(BUILD, '2.1.335')));
    const file = path.join(env.TMPDIR || '/tmp', `claude-${process.getuid()}`, 'claude-settings-0123456789abcdef.json'), mode = settings.permissions && settings.permissions.defaultMode;
    if (mode && !MODES[mode] && mode !== 'dontAsk') return showPage(dialog({ head: ['Settings Error', file, 'permissions.defaultMode: Invalid value. Expected one of: "acceptEdits", "auto", "bypassPermissions", "default", "dontAsk", "plan"', ...(typeof settings.teammateMode === 'number' ? [TEAMMATE_ROW] : []), 'Valid modes: "acceptEdits" (auto-accept file edits), "plan" (analysis only), "bypassPermissions" (auto-accept all), or "default" (standard behavior)', 'Learn more: https://code.claude.com/docs/en/iam#permission-modes', 'Files with errors are skipped entirely, not just the invalid settings.'], options: [{ label: 'Fix with Claude', pick: () => unmeasured('Fix with Claude') }, { label: 'Exit and fix manually', pick: () => leave(1) }, { label: 'Continue without these settings', pick: () => { for (const k of Object.keys(HOOKS)) delete HOOKS[k]; S.mode = 'default'; go(); } }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'enter to confirm · esc to cancel', onEsc: () => unmeasured('Esc at the settings page') }));
    if (bad.length) { assumed('the page about an unknown event'); return showPage(dialog({ head: ['Settings Warning', file, ...bad.flatMap((e) => wrapRows(`hooks.${e}: Unknown hook event "${e}" was ignored. Valid events: ${EVENTS.join(', ')}`, COLS)), 'The values listed above were skipped; the rest of the file is in effect.'], options: [{ label: 'Continue', pick: () => { for (const e of bad) delete HOOKS[e]; settings.hooks = Object.fromEntries(Object.entries(settings.hooks).filter(([e]) => !bad.includes(e))); S.page = null; pages(); } }, { label: 'Fix with Claude', pick: () => unmeasured('Fix with Claude') }, { label: 'Exit and fix manually', pick: () => leave(1) }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'Enter to confirm · Esc to cancel', onEsc: () => unmeasured('Esc at the settings page') })); }
    const project = (config.projects || {})[CWD] || {};
    if (!project.hasTrustDialogAccepted) return showPage(dialog({ head: ['Permission Required: Trust this folder?', `> ${CWD}`, 'Files here can run code without asking.', 'Learn more: https://code.claude.com/docs/en/permissions'], yn: true, options: [{ key: 'y', label: 'Yes, I trust this folder', assumed: 'a folder trusted in the terminal' }, { key: 'n', label: 'No, exit', pick: () => unmeasured('n at the question of trust') }], help: 'enter to confirm · esc to cancel', onPick: () => go(), onEsc: () => leave(0) }), `blocked:app=claude-code:kind=permission:msg=${b64('trust this folder')}`);
    return go();
  }
  function go() {
    S.page = null; S.started = true;
    S.header.push(`Claude Code v${BUILD}`, `${older(BUILD, '2.1.335') ? MODEL : 'Sonnet 5.6'} · API Usage Billing`, CWD, ...(older(BUILD, '2.1.335') ? wrapRows(`warning: Model "${MODEL}" isn't recognized · update Claude Code`, COLS) : []));
    write('\x1b]0;Claude Code\x07'); note('idle'); paint(); if (S.words) say7501('idle:app=claude-code');
    later(F.effortGoes || 10000, () => { S.effort = false; paint(); }, { counted: false });
    hook('SessionStart', { source: flag('resume') ? 'resume' : 'startup' }, { shown: false });
  }
  let leaving = false;
  async function leave(code, reason = 'other') {
    if (leaving) return; leaving = true;
    write('\x1b[?1004l\x1b[>4m\x1b[?2031l\x1b[?2004l\x1b(B\x0f\x1b[0m\x1b[?1016l\x1b[?1006l\x1b[?1003l\x1b[?1002l\x1b[?1000l\x1b[?7h\x1b[?25h\x1b7\x1b[r\x1b8'); say7501('clear'); if (S.started) write('\x1b]0;\x07'); else if (S.page && S.page.state) write("\r\nClaude Code didn't start because this folder isn't trusted.\r\nRun claude again and choose Yes, or run it in another folder.\r\n");
    if (main.messages.length) write(`\r\nResume this session with:\r\nclaude --resume ${sid}\r\n`);
    silent = true; for (const t of [S.turn, ...[...S.helpers.values()].map((h) => h.turn)]) if (t) { t.cut = true; if (t.req) t.req.destroy(); }   // nothing goes on behind the end
    for (const f of [...calls]) f();   // nothing is printed behind its last words. Recorded (ends): what it still holds is closed first, then it says that it ends
    if (S.started) await Promise.race([hook('SessionEnd', { reason }, { shown: false }), new Promise((r) => setTimeout(() => { assumed('an end that nobody answers, after 1.5 s'); r(); }, 1500))]);
    try { fs.unlinkSync(recordFile); } catch { }
    if (knobs.side) try { fs.writeFileSync(`${knobs.side}.new`, JSON.stringify({ ...side, left: code }) + '\n'); fs.renameSync(`${knobs.side}.new`, knobs.side); } catch { }
    process.exit(code);
  }
  stdout.on('error', () => process.exit(129));
  process.on('SIGHUP', () => leave(129)); process.on('SIGTERM', () => leave(143));
  if (env.CLAUDE_AX_SCREEN_READER !== '1') { stdout.write('the stand-in paints the plain form alone: CLAUDE_AX_SCREEN_READER=1 is missing\n'); process.exit(2); }
  if (stdin.isTTY) stdin.setRawMode(true);
  const decoder = new StringDecoder('utf8');
  stdin.on('data', (b) => { side.in += b.length; feed(decoder.write(b)); touched(); }); stdin.on('end', () => leave(129));
  write(FORM_ROW + '\r\n\x1b7\x1b[r\x1b8\x1b[?25h\x1b[?2004h\x1b[?2031h\x1b[?1004h');
  painter.rows = [...S.header, '']; painter.at = { row: 1, col: 0 };
  startWords(); pages(); write((S.started ? '\x1b]0;✳ Claude Code\x07' : '') + QUESTIONS); touched();
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) runFake();
