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
//     inTwo [words, ms]   a print that holds these words comes in two, so long apart: what a loaded machine makes of one picture
//     pieceLate ms        the second piece of an answer's words is so long on its way: those behind it are heard first
//     readLate ms         each piece of a reply, and its end, is read so much later: a loaded machine gives the program its core late
//     dialogLate k        a dialog opens k times as long behind its call
//     notes k · escNote k the row «again to exit», and the row «again to clear», stand k times as long
//     tries k · lastTry n the waits behind a fault of the model take k times as long, their words unchanged; the n-th of them never ends
//     effortGoes ms       the row about the effort goes then, not after ten seconds (what a slow machine sees)
//     startLate ms        it begins so much later, by no clock of its own: what a loaded machine makes of a start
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
 *  stays when the row before it was full to the last cell; no row ends in blanks (`tail`: but those of a box, where a person ended them). */
export function wrapRows(text, cols, { tail = false } = {}) {
  const out = [], own = new Set();   // `own` = rows a line end of the text closes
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
    out.push(row); own.add(out.length - 1);
  }
  return out.map((r, i) => (tail && own.has(i) ? r : r.replace(/ +$/, '')));
}

/** the few marks of a reply whose plain form was recorded: headings, strong, code, a fenced block, a table of one header row. A fenced block has its language above it (letters-marks), but for one that is closed and holds a single line (start). `open`: the
 *  reply is being written, and its last part stands right below the one before it; the empty row between them comes with the part that follows, or with the end (start, letters-none, letters-marks) */
export function plainOf(markdown, open = false) {
  const out = []; let fence = false, head = null, justClosed = false, at = 0, gap = -1;
  const inline = (s) => s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  for (const l of String(markdown).replace(/\n+$/, '').split('\n')) {
    if (/^```/.test(l)) { justClosed = fence; fence = !fence; if (fence) { at = out.length; if (l.slice(3).trim()) out.push(l.slice(3).trim()); else at = -1; } else if (at >= 0 && out.length === at + 2) out.splice(at, 1); continue; }
    if (fence) { out.push(l); continue; }
    if ((justClosed || head) && l === '') { justClosed = false; head = null; gap = -1; continue; }   // (no empty row behind a block of code, nor behind a table)
    if (l === '') gap = out.length;
    justClosed = false;
    const cellsOf = /^\|(.+)\|$/.exec(l);
    if (cellsOf) { const c = cellsOf[1].split('|').map((x) => x.trim()); if (c.every((x) => /^:?-+:?$/.test(x))) continue; if (!head) { head = c; continue; } out.push(c.map((x, i) => `${head[i] || ''}: ${inline(x)}.`).join(' ')); continue; }
    head = null;
    const h = /^(#{1,6}) (.*)$/.exec(l);
    out.push(h ? `heading level ${h[1].length}: ${inline(h[2])}` : inline(l));
  }
  if (open && gap >= 0) out.splice(gap, 1);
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
const MODES = { default: 'manual mode on', plan: 'plan mode on (shift+tab to cycle)', auto: 'auto mode on (shift+tab to cycle)', acceptEdits: 'accept edits on (shift+tab to cycle)', bypassPermissions: 'bypass permissions on (shift+tab to cycle)', dontAsk: "don't ask on (shift+tab to cycle)" };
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
  const COLS = stdout.columns || 240, ROWS = stdout.rows || 400, CWD = process.cwd(), CFG = env.CLAUDE_CONFIG_DIR; let MODEL = flag('model') || 'claude-sonnet-5-6', modelName = 'Sonnet 5.6';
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
    if (F.chunk) { for (let i = 0; i < bytes.length; i += F.chunk) stdout.write(bytes.subarray(i, i + F.chunk)); return; }
    const at = F.inTwo ? bytes.lastIndexOf(F.inTwo[0]) : -1, k = at < 0 ? 0 : at + Buffer.byteLength(F.inTwo[0]);
    if (k) { stdout.write(bytes.subarray(0, k)); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, F.inTwo[1]); }
    stdout.write(bytes.subarray(k));
  }

  // ── state ──
  const S = { header: [FORM_ROW], statusRows: [], items: [], queue: [], status: '', hook: '', mode: flag('permission-mode') || ((settings.permissions && settings.permissions.defaultMode) || 'default'), effort: true, note: '', chordNote: false, ctrlC: false, box: { text: '', pos: 0 }, dialogs: [], page: null, turn: null, helpers: new Map(), words: false, started: false, restore: null, left: [], title: null, turns: { promptIndex: 0, turnIndex: 0 }, rewound: false };   // `turns` = the numbers on a person's messages; null = not measured (behind /clear)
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
      rows.push(...S.statusRows, modeRow());
      if (S.escNote) rows.push('esc again to clear');
      else if (S.effort) rows.push(`effort: ${older(BUILD, '2.1.335') ? 'high' : 'medium'} · /effort`);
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
    const waiting = S.queue.filter((q) => q.kind === 'typed'); for (const q of waiting) rows.push(...wrapRows('you: ' + q.text, COLS)); if (waiting.length && !(d && takesKeys(d))) rows.push('Queued  ·  ctrl+x ctrl+s to send now');   // the keys go to the dialog: the hint goes (recorded: guard)
    if (d) {
      rows.push(...fit(d.rows()));
      if (takesKeys(d)) return { rows, at: { row: rows.length - 1 - d.below(), col: d.col() } };
      rows.push(S.box.text ? 'Send or clear your message to answer · ctrl+s to stash' : 'You can answer in a moment');
    } else if (S.status) rows.push(S.status + (S.hook ? `   ( running ${S.hook} hook )` : ''));
    return { rows, at: foot(rows) };
  }
  const painter = new Painter(write, ROWS);
  let below = false; const readOut = (text) => { if (painter.at.row !== painter.rows.length - 1) return; below = true; write(`\r\n${text}${col(painter.at.col)}\x1b[1A`); };
  function paint() { if (below) { below = false; write(`\x1b[1B${ERASE}\x1b[G\x1b[1A${col(painter.at.col)}`); } const f = frame(); painter.show(f.rows, f.at); }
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
  if (own.disableAllHooks || settings.disableAllHooks) for (const k of Object.keys(HOOKS)) delete HOOKS[k];
  const urls = own.allowedHttpHookUrls, listed = (h) => h.type === 'http' && Array.isArray(urls) && !urls.some((u) => new RegExp('^' + u.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(h.url)), listedWords = (h) => `HTTP hook blocked: ${h.url} does not match any pattern in allowedHttpHookUrls`, byList = (r) => (r && /^HTTP hook blocked: /.test(r.failed || '') ? r.failed : null);
  const common = (agent) => ({ session_id: sid, transcript_path: transcript(), cwd: CWD, permission_mode: S.mode, ...(agent && agent.id ? { agent_id: agent.id, agent_type: 'general-purpose' } : {}) });
  /** starts every handler of one event; → { reply: a promise of the first reply that holds JSON, end(): closes them } */
  function call(ev, data, { agent, tool, shown = !agent } = {}) {
    const list = (HOOKS[ev] || []).filter((g) => !g.matcher || g.matcher === '*' || (tool && new RegExp(`^(?:${g.matcher})$`).test(tool))).flatMap((g) => g.hooks || []);
    const body = JSON.stringify({ ...common(agent), hook_event_name: ev, ...data }), ends = [];
    if (!list.length) return { reply: Promise.resolve(null), end() { } };
    if (shown && S.status) { S.hook = ev; paint(); }
    const replies = list.map((h) => new Promise((done) => {
      side.hooks++; touched();
      let over = false; const finish = (text, why) => { if (over) return; over = true; clearTimeout(limit); calls.delete(stopped); side.hooks--; touched(); let j = null; try { j = text && text.trim() ? JSON.parse(text) : null; } catch { } done(j && typeof j === 'object' ? j : why ? { failed: why } : null); };
      let stop = () => { }; const stopped = () => { stop(); finish(null); }; calls.add(stopped);
      const limit = setTimeout(() => { stop(); finish(null); }, (h.timeout || 60) * 1000);
      if (h.type === 'http') {
        const allowed = h.allowedEnvVars || []; if (listed(h)) { setImmediate(finish, null, listedWords(h)); return; }
        const headers = Object.fromEntries(Object.entries(h.headers || {}).map(([k, v]) => [k, String(v).replace(/\$\{?(\w+)\}?/g, (m, n) => (allowed.includes(n) ? env[n] || '' : ''))]));
        const req = http.request(h.url, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), ...headers } }, (res) => { let t = ''; if (res.statusCode === 200) side.answered++; res.setEncoding('utf8'); res.on('data', (c) => { t += c; }); res.on('end', () => (res.statusCode >= 200 && res.statusCode < 300 ? finish(t) : finish(null, `HTTP ${res.statusCode} from ${h.url}`))); res.on('error', (e) => finish(null, e.message)); });
        req.on('error', (e) => finish(null, e.message)); const wait = ev === 'MessageDisplay' && data.index === 1 && F.pieceLate || F.callLate; if (wait) setTimeout(() => req.end(body), wait); else req.end(body); stop = () => req.destroy();
      } else {
        const p = spawn('/bin/sh', ['-c', h.command], { stdio: ['pipe', 'pipe', 'ignore'], env, cwd: CWD }); let t = '';
        p.on('error', () => finish(null)); p.stdin.on('error', () => { }); p.stdout.setEncoding('utf8'); p.stdout.on('data', (c) => { t += c; });
        p.on('close', (code) => { if (!over && code === 0 && /interactive-call\.mjs \w+$/.test(h.command)) side.answered++; finish(code === 0 ? t : null); }); p.stdin.end(body);   // (a call of ours that goes by a command is one that was answered too)
        stop = () => { try { p.kill('SIGTERM'); } catch { } };
      }
      ends.push(() => { stop(); finish(null); });
    }));
    const reply = Promise.all(replies).then((r) => { if (S.hook === ev) { S.hook = ''; if (S.status) paint(); } return r.find((x) => x && !x.failed) || r.find(Boolean) || null; });
    return { reply, end: () => ends.forEach((f) => f()) };
  }
  const hook = async (ev, data, o) => {
    if (ev === 'MessageDisplay' && F.lateDisplay) await new Promise((r) => later(F.lateDisplay, r));
    const r = await call(ev, data, o).reply; if (byList(r)) return r; if (r && r.failed) unmeasured(`the call ${ev} failed`); else if (r && Object.keys(r).length) unmeasured(`a reply to the call ${ev}`); return r;
  };

  // ── a dialog: rows, one Select row (or y/n), the letters typed behind it ──
  function dialog({ head, options, select, multi = false, yn = false, help = null, onPick, onEsc }) {
    if (F.first && !yn) { const k = head.find((r) => F.first[r]); if (k) options = [{ label: F.first[k], pick: () => unmeasured('the untaught option') }, ...options]; }
    const take = (all) => { const own3 = all.find((o) => o.words); if (own3 && all.length === 1) { d.asked = { o: own3, n: options.indexOf(own3) + 1 }; d.typed = ''; d.note = ''; paint(); return undefined; } const own2 = all.find((o) => o.pick || o.words); if (own2 && all.length > 1) return unmeasured(`${own2.label} among several choices`); if (own2) return own2.pick(); if (all[0].assumed) assumed(all[0].assumed); return onPick(all[0], all); };
    const d = { typed: '', note: '', ready: !S.box.text, onEsc,
      asked: null,   // an option that takes words of one's own, once it was entered: { o, n }
      line: () => (d.asked ? 'Text:' : null) || (select && select(options.length)) || (yn ? 'Enter y/n:' : `Select with numbers [1-${options.length}]. Then Enter to submit or Escape to cancel:`),
      list: () => options.map((o, i) => (yn ? `${o.key}. ${o.label}` : `${i + 1}. ${o.label}`)),
      rows: () => [...(d.asked && d.asked.o.heads ? d.asked.o.heads(head) : head).flatMap((r) => wrapRows(r, COLS)), ...d.list(), ...(takesKeys(d) || S.page === d ? [...(d.asked ? [`Enter text for option ${d.asked.n} (${d.asked.o.short || d.asked.o.label}), or Escape for the list.`] : d.note ? [d.note] : []), ...(F.noSelectRow ? [] : [d.line() + (d.typed ? ` ${d.typed}` : multi || d.asked ? ' ' : '')]), ...(d.asked && !d.asked.o.help ? [] : [].concat((d.asked && d.asked.o.help) || help || []))] : [])],
      below: () => (F.noSelectRow || (d.asked && !d.asked.o.help) ? 0 : [].concat((d.asked && d.asked.o.help) || help || []).length), col: () => cells(d.line()) + 1 + cells(d.typed),
      type(text) {
        if (d.asked) { d.typed += text; paint(); return; }
        for (const ch of text) {
          if (yn) { d.typed += ch; d.note = ''; } else if (/\d/.test(ch) || (multi && /[, ]/.test(ch))) d.typed += ch; else d.typed = '[text]';
          if (F.digitAnswers && /\d/.test(ch)) { d.enter(); return; }
        }
        paint();
      },
      back() { d.typed = d.typed === '[text]' ? '' : d.typed.slice(0, -1); paint(); },
      leave() { if (!d.asked) return onEsc && onEsc(); assumed('Esc over the words of an option'); d.asked = null; d.typed = ''; return paint(); },
      enter() {
        if (d.asked) { const w = d.typed; if (!w.trim() && !d.asked.o.bare) return unmeasured('no words for an option that wants some'); return d.asked.o.words(w); }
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
  /** the rows of an edited text: what goes, what comes, what stands round it (recorded: file-keys; no recording holds a text whose rows round the change are cut) */
  const changeRows = (a, b) => {
    let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const gone = a.slice(i, a.length - j), come = b.slice(i, b.length - j); if (i > 3 || j > 3) assumed('a change with more than three rows before or behind it');
    return { gone: gone.length, come: come.length, rows: [...a.slice(0, i).map((l, k) => ` ${k + 1}   ${l}`), ...gone.map((l, k) => ` ${i + k + 1} - ${l}`), ...come.map((l, k) => ` ${i + k + 1} + ${l}`), ...a.slice(a.length - j).map((l, k) => ` ${i + come.length + k + 1}   ${l}`)] };
  };
  const linesOf = (text) => { const l = text.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; };
  const editOf = (I) => { const before = files.get(I.file_path) || ''; return !I.old_string || before.split(I.old_string).length !== 2 ? null : { before, after: before.replace(I.old_string, () => I.new_string) }; };
  const contentRows = (text) => { const l = text.split('\n'); if (numbered) return l.slice(0, -1).map((x, i) => ` ${i + 1} ${x}`); return l.length > 11 ? [...l.slice(0, 10), `… +${l.length - 1 - 10} lines (ctrl+o to expand)`] : l; };
  const planText = () => (files.has(PLAN) ? files.get(PLAN) : null);
  const title = (c) => (c.name === 'Bash' ? `Bash (${shortOf(c.input.command)})` : c.name === 'Edit' ? `Update (${path.basename(c.input.file_path)})` : c.name === 'Write' ? (c.input.file_path === PLAN ? 'Updated plan' : `Write (${path.basename(c.input.file_path)})`) : c.name === 'Agent' ? `Agent (${c.input.description})` : c.name);
  /** a command in the row of its tool: two lines of it, 160 letters of those (recorded: commands) */
  const shortOf = (command) => { const two = command.split('\n').slice(0, 2).join('\n').slice(0, 160); return two.length < command.length ? `${two}…` : two; };
  const askedRows = (qs, f) => qs.map((q) => `· ${q.question} ${f(q)}`);
  function toolRows(c) {
    const st = c.state, err = c.denied ? [`Error: ${c.denied}`] : null;
    if (c.name === 'EnterPlanMode') return st === 'done' ? ['Entered plan mode', 'Claude is exploring and planning an approach.'] : [];
    if (c.name === 'ExitPlanMode') {
      if (st === 'refused') return ["Rejected Claude's plan:", ...((c.stood ??= [planText()])[0] === null ? ['No plan found'] : plainOf(c.stood[0]))];
      if (st === 'denied') return err;
      return st !== 'done' ? [] : c.input.plan === undefined ? ['Exited plan mode'] : ["Approved Claude's plan", ...wrapRows(`Plan saved to: ${PLAN} · /plan to edit`, COLS), ...plainOf(c.input.plan)];
    }
    if (c.name === 'AskUserQuestion') return st === 'refused' ? ["Declined to answer Claude's questions:", ...askedRows(c.input.questions, (q) => `(${q.options.map((o) => o.label).join(' / ')})`)] : st === 'done' ? ["Answered Claude's questions:", ...askedRows(c.input.questions.filter((q) => c.answers[q.question] !== undefined), (q) => `→ ${c.answers[q.question]}`)] : st === 'denied' ? err : [];
    const head = wrapRows((st === 'refused' || c.modeSaysNo || c.failed ? 'tool error: ' : 'tool: ') + title(c), COLS);
    if (st === 'refused') return c.name === 'Write' ? [...head, `Rejected write to  ${path.basename(c.input.file_path)}`, ...contentRows(c.input.content)] : [...head, 'Interrupted · What should Claude do instead?'];
    if (err) return [...head, ...err];
    if (st === 'done') return [...head, ...c.out];
    if (st === 'running' && c.partly) return [...head, ...c.partly, ...(c.long ? ['(ctrl+b to run in background)'] : [])];
    return [...head, ...(c.name === 'Bash' ? [st === 'running' ? 'Running…' : 'Waiting…'] : c.name === 'Agent' && st === 'running' ? ['Initializing…'] : [])];
  }
  /** what the program says where the person's list of addresses stopped our call about a tool: once it is done, never while it waits */
  const wroteBlocked = (c, rows) => { if (c.state !== 'done' || !(c.pre || c.post)) return rows; const at = c.name === 'AskUserQuestion' ? 0 : wrapRows('tool: ' + title(c), COLS).length, said = (head, w) => (w ? [head, ...wrapRows(w, COLS)] : []); return [...rows.slice(0, at), ...said(`PreToolUse:${c.name} hook failed`, c.pre), ...rows.slice(at), ...said(`error: PostToolUse:${c.name} hook failed`, c.post)]; };
  function groupRows(calls) {
    if (calls.length > 1 && calls.every((c) => c.name === 'Agent')) return calls.every((c) => c.state === 'done') ? [`tool: ${calls.length} background agents launched (↓ to manage)`, ...calls.map((c) => c.input.description)] : [`tool: Running ${calls.length} agents… (ctrl+o to expand)`, ...calls.flatMap((c) => [c.input.description, 'Initializing…'])];
    return [...calls.flatMap((c) => wroteBlocked(c, toolRows(c))), ...calls.filter((c) => c.byHook).map((c) => `${c.denied ? 'Denied' : 'Allowed'} by PermissionRequest hook`)];
  }
  /** recorded: echo, sleep and true run without a question; more than one line of them asks */
  const harmless = (command) => !command.includes('\n') && command.split(/&&|;/).every((x) => /^\s*(?:echo|sleep|true|false)\b[^|<>$`&]*(?:>&2)?\s*$/.test(x));
  /** … and what the mode «accept edits» lets run beside its files (recorded with a touch in the folder) */
  const ofFiles = (command) => !command.includes('\n') && command.split(/&&|;/).every((x) => harmless(x) || /^\s*touch [\w.-]+\s*$/.test(x));
  const asks = (c, mode) => (c.name === 'AskUserQuestion' || c.name === 'ExitPlanMode' ? true : !MAIN_TOOLS.includes(c.name) || c.name === 'EnterPlanMode' || c.name === 'Agent' || mode === 'bypassPermissions' || mode === 'auto' ? false : c.name === 'Bash' ? !(harmless(c.input.command) || (mode === 'acceptEdits' && ofFiles(c.input.command))) : c.input.file_path !== PLAN && mode !== 'acceptEdits');

  /** a command too long for the program's own reader has a row more and an option less. Recorded: 31 letters and 15 513; between them nobody looked */
  const unread = (c) => c.input.command.length >= 15000;
  /** … and one it reads but cannot judge says why: no option about the folder then, and nothing suggested to our call (recorded: commands) */
  const whyAsked = (c) => { const x = c.input.command.replace(/'[^']*'/g, "''"); return /<<-?\s*\w/.test(x) ? 'A here-document with an unquoted end marker can run commands of its own' : /\$[\w{(]/.test(x) ? "A variable in this command can't be checked before it runs" : null; };
  /** the dialog of one asked call: its rows, and what each road of answering it means */
  function dialogOf(agent, c, done) {
    const from = agent.id ? ' · from the general-purpose agent' : '', no = { label: 'No', no: true };
    const esc = () => done({ no: true }), pick = (o) => done(o);
    const help = agent.id ? 'tab to amend · ctrl+x ctrl+k twice to stop background agents · esc to cancel' : 'tab to amend · esc to cancel';
    if (c.name === 'Bash' && S.mode === 'plan') return dialog({ head: ['Permission Required: Bash command', `> ${c.input.description || ''}`, `> ${c.input.command}`, "> Auto mode can't check actions in this session, so this one needs your approval", 'Do you want to proceed?'], options: [no, { label: 'Yes' }], help, onPick: pick, onEsc: esc });
    if (c.name === 'Bash') return dialog({ head: ['Permission Required: Bash command' + from, `> ${c.input.description || ''}`, ...c.input.command.split('\n').map((l) => `> ${l}`), ...(unread(c) ? ['> Parser aborted (timeout, resource limit, or over-length)'] : whyAsked(c) ? [`> ${whyAsked(c)}`] : []), 'Do you want to proceed?'], options: [{ label: 'Yes' }, ...(unread(c) || whyAsked(c) ? [] : [{ label: `Yes, and always allow access to ${CWD} from this project` }]), { label: 'Yes, and switch to auto mode — · auto mode handles these prompts for you', mode: 'auto' }, no], help, onPick: pick, onEsc: esc });
    if (c.name === 'Write' || c.name === 'Edit') {
      const base = path.basename(c.input.file_path), had = files.get(c.input.file_path), e = c.name === 'Edit' && editOf(c.input); if (c.name === 'Edit' && !e) return null;
      const [what, rows, words] = e ? ['Edit', changeRows(linesOf(e.before), linesOf(e.after)).rows, 'make this edit to'] : had === undefined ? ['Create', c.input.content.split('\n'), 'create'] : ['Overwrite', changeRows(linesOf(had), linesOf(c.input.content)).rows, 'overwrite'];
      return dialog({ head: [`Permission Required: ${what} file` + from, base, ...rows, `Do you want to ${words} ${base}?`], options: [{ label: 'Yes' }, { label: 'Yes, and switch to accept edits (auto-approve file edits and common file commands) for this session (shift+tab)', mode: 'acceptEdits' }, no], help, onPick: pick, onEsc: esc });
    }
    if (c.name === 'ExitPlanMode' && c.input.plan === undefined) return dialog({ head: ['Permission Required: Exit plan mode?', 'Claude wants to exit plan mode'], options: [{ label: 'Yes, and switch to default (ask each time) for this session', mode: 'default', assumed: 'an empty plan left in the terminal' }, no], onPick: pick, onEsc: esc });
    if (c.name === 'ExitPlanMode') return dialog({ head: ['Permission Required: Ready to code?', "Here is Claude's plan:", ...plainOf(c.input.plan), 'Would you like to proceed?'], options: [{ label: 'Yes, and use auto mode', mode: 'auto' }, { label: 'Yes, manually approve edits', mode: 'default' }, { label: 'No, keep planning — shift+tab to approve with this feedback', short: 'No, keep planning', words: (w) => done({ planWords: w }) }], onPick: pick, onEsc: esc });
    if (c.name === 'AskUserQuestion') return questionPages(c, done);
    return null;
  }
  function questionPages(c, done) {
    const qs = c.input.questions, answers = {};
    const plans = S.mode === 'plan' ? [`Planning: ${PLAN}`] : [], headRow = () => (qs.length > 1 ? 'Questions: ' : 'Question: ') + qs.map((q) => q.header + (answers[q.question] !== undefined ? ' (answered)' : '')).join(', ');
    const esc = () => done({ no: true });
    const page = (k) => {
      if (k === qs.length) return dialog({ head: [...plans, headRow(), ...qs.map((q) => `${q.header}: ${answers[q.question]}`)], yn: true, help: 'esc to cancel', options: [{ key: 'y', label: 'Submit answers' }, { key: 'n', label: 'Cancel', pick: esc }], onPick: () => done({ answers }), onEsc: esc });
      const q = qs[k], on = (value) => { answers[q.question] = value; if (k + 1 === qs.length && qs.length === 1 && !q.multiSelect) done({ answers }); else { const next = page(k + 1), i = S.dialogs.findIndex((d) => d === shown.d); next.ready = true; shown.d = S.dialogs[i] = next; paint(); } }, rest = [{ label: 'Other', words: (w) => { if (q.multiSelect || qs.length > 1) assumed('«Other» among several choices or several questions'); on(w); } }, ...(older(BUILD, '2.1.335') ? [{ label: 'Chat about this', pick: () => unmeasured('Chat about this') }] : [])];
      return dialog({ head: [...plans, headRow(), `> ${q.question}`], multi: q.multiSelect, options: [...q.options.map((o) => ({ label: o.label + (o.description ? ` — ${o.description}` : ''), value: o.label })), ...rest], ...(q.multiSelect ? { select: (n) => `Select with numbers [1-${n}] (comma- or space-separated for several). Then Enter to Next or Escape to cancel:` } : {}),
        onPick: (o, all) => on(all.map((x) => x.value).join(', ')), onEsc: esc });
    };
    const shown = { d: page(0) }; const first = shown.d; first.current = () => shown.d; return first;
  }

  /** may this call run? → { no, message, input, answers, mode, byHook } ; throws CUT when the turn was cut meanwhile */
  async function permit(agent, c, t) {
    const blocked = (why = '') => {
      say7501(`blocked:app=claude-code:kind=${c.name === 'AskUserQuestion' ? 'question' : 'permission'}:msg=${b64(why + (c.name === 'AskUserQuestion' ? `answer: ${c.input.questions[0].question} (${c.input.questions[0].options.map((o) => o.label).join(' · ')})` : c.name === 'ExitPlanMode' ? 'approve plan' : c.name === 'Bash' && unread(c) ? 'permission prompt' : `approve ${c.name === 'Edit' ? 'Update' : c.name}: ${c.name === 'Bash' ? c.input.command.replace(/\s+/g, ' ') : c.input.file_path}`))}`);
      note('waiting', c.name === 'AskUserQuestion' ? 'input needed' : 'permission prompt');
    };
    const stopped = (HOOKS.PermissionRequest || []).flatMap((g) => g.hooks || []).find(listed), unasked = c.name === 'Bash' && S.mode === 'plan';
    if (!agent.id) { S.status = 'Waiting for permission…'; blocked(stopped ? `PermissionRequest hook failed: ${listedWords(stopped)} · ` : ''); paint(); }
    if (unasked && !S.warned) { S.warned = true; const at = new URL(env.ANTHROPIC_BASE_URL).host, w = `Auto mode can't check actions in this session. Its safety check runs on the server, and your requests go through ${at}, which doesn't pass it through. Actions that need the check now ask for your approval. To work without these prompts, use another permission mode (shift+tab to switch). To use auto mode, use a Claude model and ask whoever runs ${at} to pass Claude Code's server-side safety check through: https://code.claude.com/docs/en/llm-gateway-protocol#feature-pass-through`; settledRows(wrapRows('warning: ' + w, COLS)); row({ type: 'system', subtype: 'informational', content: w, level: 'warning', isMeta: false }); paint(); }
    if (c.name === 'Bash' && !unread(c) && (c.input.command.length > 400 || (c.input.command.includes('\n') && !whyAsked(c)))) unmeasured(`a command of ${plural(c.input.command.length, 'letter')} in ${plural(c.input.command.split('\n').length, 'line')}`);
    else if (c.name === 'Bash' && !unread(c) && !whyAsked(c) && c.input.command.length > 40) assumed('a command of more than 40 letters');
    const suggestions = c.name === 'Bash' ? unread(c) || whyAsked(c) ? [] : [{ type: 'addDirectories', directories: [CWD], destination: 'session' }, { type: 'setMode', mode: 'acceptEdits', destination: 'session' }] : c.name === 'Write' || c.name === 'Edit' ? [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] : null;
    const held = unasked ? { reply: Promise.resolve(null), end() { } } : call('PermissionRequest', { tool_name: c.name, tool_input: c.input, ...(suggestions ? { permission_suggestions: suggestions } : {}) }, { agent, tool: c.name, shown: false });
    let d = null, shownIt = false, stopTimer = () => { };
    const out = await new Promise((settle) => {
      let over = false; const done = (v) => { if (!over) { over = true; settle(v); } };
      d = dialogOf(agent, c, (v) => done({ ...v, by: 'person' }));
      if (!d) { unmeasured(`the dialog of ${c.name}`); return; }
      held.reply.then((r) => { if (r && r.failed && !over && !stopped) { if (agent.id) unmeasured("a helper's call that failed"); else blocked(`PermissionRequest hook failed: ${r.failed} · `); } const v = decisionOf(r, c); if (v) done({ ...v, byHook: true }); else if (agent.id && !over) { shownIt = true; blocked(); open(d); } });
      if (!agent.id) stopTimer = later(330 * (F.dialogLate || 1), () => { if (!over) open(d); });   // measured: 315 to 360 ms behind the call, also while the call is held
      t.onCut = () => done({ cut: true });
    });
    t.onCut = null; stopTimer(); close(d.current ? d.current() : d);
    if (out.cut) { held.end(); throw CUT; }
    if (out.by === 'person' && out.no) held.end();   // a No or Esc in the terminal ends our held call; a Yes leaves it open
    if (out.mode) { S.mode = out.mode; }
    if (agent.id && shownIt) { note(S.turn || S.helpers.size ? 'busy' : 'idle'); say7501('working:app=claude-code'); }
    if (!agent.id && !out.stop && !(out.by === 'person' && out.no)) { say7501('working:app=claude-code'); note('busy'); S.status = verb + '…'; }
    return out;
  }
  function decisionOf(r, c) {
    const d = r && r.hookSpecificOutput && r.hookSpecificOutput.hookEventName === 'PermissionRequest' && r.hookSpecificOutput.decision; if (!d) return null;
    if (d.behavior === 'deny') { return { no: true, stop: d.interrupt === true, message: d.message || '' }; }
    if (d.behavior !== 'allow') return null;
    if (c.name === 'ExitPlanMode' && !d.updatedInput) return null;   // measured: a plain allow of a plan is ignored, the dialog stays
    if (c.name === 'AskUserQuestion' && !(d.updatedInput && d.updatedInput.answers)) return null;   // recorded (own-words): so is a question allowed without answers
    const given = d.updatedPermissions || [], set = given.find((p) => p.type === 'setMode');
    const other = given.find((p) => p !== set && !(p.type === 'addDirectories' || p.type === 'addRules')); if (other || given.filter((p) => p.type === 'setMode').length > 1) unmeasured(`${(other || set).type} given back with a yes`);   // recorded (always, always-rule): a folder or a rule changes nothing, the next equal command is asked again; a mode is taken
    return { input: d.updatedInput, answers: c.name === 'AskUserQuestion' ? (d.updatedInput && d.updatedInput.answers) || {} : undefined, mode: set ? set.mode : c.name === 'ExitPlanMode' ? (c.input.plan === undefined ? 'default' : 'auto') : undefined };
  }

  /** a command with a `sleep` in it takes that long, by this program's clock: what it had said till then stands under it; behind two seconds it could go to the background */
  async function runs(c, t) {
    let at = 0; const s = /(?:^|&&|;)\s*sleep (\d+(?:\.\d+)?)/.exec(c.input.command); if (!s) return;
    const w = echoed(c.input.command.slice(0, s.index)); c.partly = w ? w.split('\n') : ['Running…']; paint();
    await new Promise((go) => { const long = later(2000, () => { c.long = true; paint(); }), end = later(Number(s[1]) * 1000, () => { long(); t.onCut = null; go(); }, { counted: false }); at = side.timers; t.onCut = () => { long(); end(); go(); }; }); c.partly = null;
  }
  /** what a command says, read off its own words: `echo`, `true`, `false`, `sleep`, `touch`, a loop over words, a here-document that `cat` repeats. Nothing is run; a word it does not know says nothing, and that is named */
  function saidBy(command) {
    const doc = /^cat <<(\w+)\n([\s\S]*)\n\1$/.exec(command); if (doc) return { out: doc[2].split('\n'), err: [], code: 0 };
    let x = command; for (let m; (m = /for (\w+) in ([^;\n]+)[;\n]\s*do\b([\s\S]*?)\bdone\b/.exec(x));) x = x.slice(0, m.index) + m[2].trim().split(/\s+/).map((w) => m[3].trim().replace(new RegExp(`\\$\\{?${m[1]}\\b\\}?`, 'g'), w)).join('\n') + x.slice(m.index + m[0].length);
    const out = [], err = []; let code = 0;
    for (const [, how, step] of x.matchAll(/(^|&&|[;\n])\s*((?:"[^"]*"|'[^']*'|[^"'&;\n]|&(?!&))+)/g)) {
      const w = step.trim(); if (!w || (how === '&&' && code)) continue; code = 0;
      const e = /^echo\s+([\s\S]*?)(\s*>&2)?$/.exec(w); if (e) (e[2] ? err : out).push(...e[1].replace(/^(["'])([\s\S]*)\1$/, '$2').split('\n'));
      else if (w === 'false') code = 1; else if (!/^(?:true|sleep [\d.]+|touch\s[^|<>]*)$/.test(w)) assumed('a command whose words this stand-in cannot say');
    }
    return { out, err, code };
  }
  const echoed = (command) => saidBy(command).out.join('\n');
  /** the rows of an output: cut hard ten cells before the last one, and more than four of them are three and a count (recorded: commands) */
  const outputRows = (lines) => { const all = lines.flatMap((l) => { const rows = []; let row = '', at = 0; for (const g of signs(l)) { const n = signCells(g); if (at + n > COLS - 10) { rows.push(row); row = ''; at = 0; } row += g; at += n; } rows.push(row); return rows; }); return all.length > 4 ? [...all.slice(0, 3), `… +${all.length - 3} lines (ctrl+o to expand)`] : all; };
  /** what the tool did, said by the fake: { text for the model, response for our call, rows for the screen } */
  function carryOut(agent, c, given, t) {
    const I = c.input, base = I.file_path && path.basename(I.file_path);
    if (c.name === 'Bash') {
      const s2 = saidBy(I.command), all = [...s2.out, ...s2.err], w = all.join('\n'); if (s2.code) { const text = `Exit code ${s2.code}${w ? `\n${w}` : ''}`; return { failed: true, text, rows: outputRows([`Error: Exit code ${s2.code}`, ...all]) }; }
      return { text: w, response: { stdout: s2.out.join('\n'), stderr: s2.err.join('\n'), interrupted: false, isImage: false, noOutputExpected: false }, rows: all.length ? outputRows(all) : ['(No output)'] };
    }
    if (c.name === 'Write' || c.name === 'Edit') {
      const had = files.get(I.file_path), e = c.name === 'Edit' && editOf(I); if (c.name === 'Edit' && !e) { unmeasured('an Edit whose words the file does not hold once'); return { text: 'no such edit', response: {}, rows: [] }; }
      const now = e ? e.after : I.content; files.set(I.file_path, now); const text = had === undefined ? `File created successfully at: ${I.file_path}` : `The file ${I.file_path} has been updated successfully.`, response = e ? { filePath: I.file_path } : { type: had === undefined ? 'create' : 'update', filePath: I.file_path, content: I.content };
      if (I.file_path === PLAN) return { text, response, rows: ['/plan to preview'] };
      if (had === undefined) return { text, response, rows: [`Wrote ${plural(I.content.split('\n').length - 1, 'line')} to ${base}`, ...contentRows(I.content)] };
      const d = changeRows(linesOf(had), linesOf(now)); return { text, response, rows: [[d.come && `Added ${plural(d.come, 'line')}`, d.gone && `${d.come ? 'removed' : 'Removed'} ${plural(d.gone, 'line')}`].filter(Boolean).join(', '), ...d.rows] };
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
    c.pre = byList(await hook('PreToolUse', { tool_name: c.name, tool_input: c.input, tool_use_id: c.id }, { agent, tool: c.name })); live();
    c.modeSaysNo = S.mode === 'dontAsk' && asks(c, 'default');
    const given = c.modeSaysNo ? { no: true, message: `Permission to use ${c.name} has been denied because Claude Code is running in don't ask mode.` } : asks(c, S.mode) ? await permit(agent, c, t) : {};
    c.byHook = !!given.byHook;
    if (given.stop) { c.byHook = false; c.state = 'refused'; throw { refused: c, system: true }; }
    const back = (text, bad) => ({ type: 'tool_result', tool_use_id: c.id, content: text, ...(bad ? { is_error: true } : {}) });
    if (given.planWords !== undefined) {   // recorded (plan-keys): «keep planning» with words is an answer the model reads, the turn goes on
      c.state = 'refused'; paint(); const w = `The user doesn't want to proceed with this tool use. The tool use was rejected. The user said:\n${given.planWords}`; leaveQueue(agent, c, t);
      row({ type: 'user', message: { role: 'user', content: [back(w, true)] }, toolUseResult: 'User rejected tool use' }); return back(w, true);
    }
    if (given.no && given.by === 'person' && agent.id) { c.state = 'denied'; row({ type: 'user', message: { role: 'user', content: [back(REFUSED, true)] }, toolUseResult: 'User rejected tool use' }, agent); return back(REFUSED, true); }   // recorded (helper-keys): a No or Esc to a helper is an answer to the helper, it goes on
    if (given.no && given.byHook !== true && given.by === 'person') { for (const x of t.open || [c]) if (x.state === 'waiting') x.state = 'refused'; throw { refused: c }; }   // recorded (one-no): the calls behind it go with it, unasked
    if (given.no) { c.state = 'denied'; c.denied = given.message; if (!agent.id) paint(); leaveQueue(agent, c, t); row({ type: 'user', message: { role: 'user', content: [back(given.message, true)] }, toolUseResult: 'Error: ' + given.message }, agent.id ? agent : null); return back(given.message, true); }
    if (given.input && c.name !== 'AskUserQuestion' && c.name !== 'ExitPlanMode') c.input = given.input;
    c.state = 'running'; if (!agent.id) paint();
    const behind = c.name === 'Bash' && c.input.run_in_background === true; if (c.name === 'Bash' && !behind) await runs(c, t); live();
    const r = behind ? inBackground(agent, c) : carryOut(agent, c, given, t); if (!r) { unmeasured(`the tool ${c.name}`); return back('no such tool', true); }
    c.out = r.rows;
    if (r.failed) {   // recorded (commands): a command that fails tells our call PostToolUse nothing
      c.state = 'done'; c.failed = true; if (!agent.id) paint(); leaveQueue(agent, c, t); row({ type: 'user', message: { role: 'user', content: [back(r.text, true)] }, toolUseResult: `Error: ${r.text}` }, agent.id ? agent : null); return back(r.text, true);
    }
    const post = call('PostToolUse', { tool_name: c.name, tool_input: c.name === 'ExitPlanMode' ? {} : c.input, tool_response: r.response, tool_use_id: c.id, duration_ms: 1 }, { agent, tool: c.name });
    if (r.helper) hook('SubagentStart', { agent_id: r.helper.id, agent_type: 'general-purpose' }, { shown: false });
    c.post = byList(await post.reply); live();
    c.state = 'done'; if (!agent.id) paint(); if (r.helper) r.helper.go(); if (r.shell) r.shell();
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
    for (const q of got) { row({ type: 'attachment', uuid: null, attachment: { type: 'queued_command', prompt: q.text } }); S.items.push({ rows: () => wrapRows('you: ' + q.text, COLS), done: true }); }
    pushUser(main, got.map((q) => ({ type: 'text', text: `<system-reminder>\nmade words of the stand-in round a message that came between two steps:\n${q.text}\n</system-reminder>` }))); paint();   // recorded (between-now): the model reads it inside words of the program, never letter for letter alone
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
      const end = (f, v) => { if (over) return; over = true; for (const b of blocks) if (b.item) { if (f === reject && !t.cut) b.item.breaks(b.text); else if (f === resolve) b.item.over(); } side.requests--; delete side.reading[msg.id]; touched(); t.req = null; f(v); };
      side.requests++; touched();
      const req = http.request(new URL('/v1/messages?beta=true', env.ANTHROPIC_BASE_URL), { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), authorization: `Bearer ${env.ANTHROPIC_AUTH_TOKEN || ''}`, 'anthropic-version': '2023-06-01' } }, (res) => {
        res.setEncoding('utf8'); const read = F.readLate ? (f) => (...x) => { setTimeout(f, F.readLate, ...x); } : (f) => f;
        if (res.statusCode !== 200) { let e = ''; res.on('data', (c) => { e += c; }); res.on('end', () => { let m = ''; try { m = JSON.parse(e).error.message; } catch { } end(reject, { wall: { status: res.statusCode, message: m } }); }); return; }
        res.on('data', read((c) => { buf += c; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const l = buf.slice(0, i).split('\n').find((x) => x.startsWith('data: ')); buf = buf.slice(i + 2); if (l) { event(JSON.parse(l.slice(6))); side.reading[msg.id] = (side.reading[msg.id] || 0) + 1; touched(); } } }));
        res.on('end', read(() => (stop ? end(resolve, { blocks, id: msg.id }) : end(reject, t.cut ? CUT : { wall: { status: 0, message: 'the reply broke off' } }))));
        res.on('error', read(() => end(reject, t.cut ? CUT : { wall: { status: 0, message: 'the reply broke off' } })));
      });
      req.on('error', (e) => end(reject, t.cut ? CUT : { wall: { status: 0, message: e.code || 'no answer' } }));
      t.req = { destroy: () => { req.destroy(); end(reject, CUT); } };
      req.end(body);
      function event(o) {
        if (over) return;
        if (o.type === 'message_start') msg = o.message;
        else if (o.type === 'content_block_start') { if (cur && cur.item) cur.item.over(); cur = { ...o.content_block, json: '' }; blocks.push(cur); if (cur.type === 'text') cur.item = agent.id ? null : textItem(msg.id, t); else if (cur.type === 'thinking') cur.since = Date.now(); }
        else if (o.type === 'content_block_delta') { const d = o.delta; if (d.type === 'text_delta') { cur.text += d.text; if (cur.item) cur.item.grow(cur.text, false); } else if (d.type === 'input_json_delta') cur.json += d.partial_json; else if (d.type === 'thinking_delta') cur.thinking += d.thinking; }
        else if (o.type === 'content_block_stop') {
          if (cur.type === 'text' && cur.item) cur.item.grow(cur.text, true);
          else if (cur.type === 'thinking' && !agent.id && Date.now() - cur.since >= 500) settledRows([`Thought for ${Math.max(1, Math.round((Date.now() - cur.since) / 1000))}s (ctrl+o to expand)`]);
        } else if (o.type === 'message_delta') { stop = o.delta.stop_reason; if (cur && cur.item) cur.item.over(); }
      }
    });
  }
  /** a fault that passes is tried again by itself: half a second, then twice as long each time, 32 s at the most, and a quarter more (recorded: 1 s and 2 s behind a 500, 40 s at the seventh time behind a 401) */
  async function askOn(agent, t) {
    let unending = false;
    for (let n = 1; ; n++) {
      let w; try { return await ask(agent, t); } catch (e) { w = e && e.wall; if (!w || !(w.status === 401 || w.status >= 500 || w.message === 'the reply broke off')) throw e; }
      if (n > 10) unmeasured('a fault behind the tenth try'); if (w.status > 500) assumed(`the words of a fault ${w.status}`); if (n > 10) throw { wall: w };
      if (n === F.lastTry) unending = true; const ms = Math.min(500 * 2 ** (n - 1), 32000) * 1.25; if (!agent.id) { S.status = `${w.status === 401 ? `401 ${w.message}` : 'API error'} · retrying in ${Math.ceil(ms / 1000)}s · attempt ${n}/10`; paint(); }
      await new Promise((go, no) => { const stop = unending ? () => { } : later(ms * (F.tries || 1), () => { t.req = null; if (!agent.id) { S.status = verb + '…'; paint(); } go(); }, { counted: false }); t.req = { destroy: () => { assumed('Esc while a fault is tried again'); stop(); t.req = null; no(CUT); } }; });
    }
  }
  /** A REPLY'S TEXT ON THE SCREEN goes one of two ways (recorded 2026-12-31: letters, letters-none, -late, -broken). Nobody asks for the call that hands over each finished line: whole words of the open line stand as they come, before its first
   *  whole line as well (with motion reduced: whole lines). Somebody asks: a line stands once its call is answered, and not a word of one before that; the end of the turn waits for no answer (whether a line whose answer comes behind it stands
   *  then, no recording says: it does here). The last piece goes out as the next part of the reply begins, or the reply ends. A reply that breaks off: what had come of the open line goes out as its last piece, and all of it is gone from the screen */
  function textItem(messageId, t) {
    const it = { shown: null, rows: () => (it.shown === null ? [] : plainOf(it.shown, !it.done).flatMap((l, i) => wrapRows((i ? '' : 'claude: ') + l, COLS))) }, asks = (HOOKS.MessageDisplay || []).length > 0; let told = 0, index = 0, left = null, whole = false, gone = false;
    S.items.push(it);
    const stands = (text, all, line) => { if (gone || (it.shown !== null && text.length < it.shown.length)) return; it.shown = text; t.spoke = true; it.done = all; if (line && !whole) S.status = ''; paint(); };   // (`line`: a whole one is there; until then the word that it works stands below)
    const tells = (text, upTo, final) => { const delta = text.slice(told, upTo), up = text.slice(0, final ? upTo : upTo - 1); told = upTo; hook('MessageDisplay', { turn_id: t.id, message_id: messageId, index: index++, final, delta }, { shown: false }).then(() => { if (asks) stands(up, final, true); }); };
    it.grow = (text, all) => {
      const nl = text.lastIndexOf('\n'); if (all) { whole = true; left = text; S.status = verb + '…'; } else if (nl + 1 > told) tells(text, nl + 1, false);
      if (all && /(?:^|[\s(])[*_][^\s*_]|\[[^\]\n]+\]\(|^\s*>|~~/m.test(text.replace(/```[\s\S]*?```/g, ''))) unmeasured('a mark of a reply that no recording holds');
      if (asks) { if (all) paint(); return; }
      const at = all ? text.length : reduced ? nl : Math.max(nl, text.search(/\s\S*$/)); if (at >= 0) stands(text.slice(0, at), all, nl >= 0);
    };
    it.over = () => { if (left === null) return; const text = left; left = null; tells(text, text.length, true); };
    it.breaks = (text) => { gone = true; if (!whole || left !== null) tells(text, text.length, true); left = null; S.items = S.items.filter((i) => i !== it); };
    return it;
  }

  // ── a turn ──
  const working = () => { say7501('working:app=claude-code'); for (const h of S.helpers.values()) say7501(`working:app=claude-code:id=${h.id}:title=${b64(h.title)}`); };
  const endMarks = (state) => { osc133('C'); osc133('D'); if (state !== 'idle') write('\x07'); if (state) say7501(state); };
  /** kind: 'typed' = a person's words, 'notice' = a helper's end */
  function submit(text, kind = 'typed', shown = null, typed = '') {
    const m = { text, kind, shown, typed, asked: null, pictures: kind === 'typed' ? S.pictures : null }; if (kind === 'typed') S.pictures = null;
    if (kind === 'typed') S.promptedAt = Date.now();
    const enqueued = () => row({ type: 'queue-operation', operation: 'enqueue', timestamp: new Date().toISOString(), content: text });
    if (S.turn && S.turn.command) { unmeasured(`a message while ${S.turn.command} runs`); return; }
    if (S.turn) { S.queue.push(m); enqueued(); m.asked = kind === 'typed' ? hook('UserPromptSubmit', { prompt: text }) : null; paint(); return; }
    if (kind === 'typed') { if ((HOOKS.UserPromptSubmit || []).some((g) => (g.hooks || []).some((h) => !listed(h)))) say7501('working:app=claude-code'); } else { enqueued(); dequeued(m); }   // a helper's end goes through the queue at rest too, a person's words do not
    start(m);
  }
  /** the file says that a message left the queue: once, before the rows that close the turn it waited behind */
  const dequeued = (m) => { if (m && !m.taken) { m.taken = true; row({ type: 'queue-operation', operation: 'dequeue', timestamp: new Date().toISOString() }); } };
  const front = () => { const n = S.queue.findIndex((q) => q.kind !== 'typed'); return n < 0 ? S.queue.slice() : n === 0 ? S.queue.slice(0, 1) : S.queue.slice(0, n); };   // recorded (two-waiting): every waiting message at once, each a row of its own
  async function start(m, more = []) {
    const t = S.turn = { id: crypto.randomUUID(), text: m.text, kind: m.kind, cut: false, req: null, onCut: null, spoke: false, since: Date.now(), item: null, more: more.length };
    S.status = verb + '…'; note('busy'); S.note = '';
    t.item = { rows: () => (m.shown ? [m.shown] : [...wrapRows('you: ' + m.text, COLS), ...(m.pictures || []).map((_, i) => `[Image #${i + 1}]`)]), done: true, typed: m.typed, at: Date.now() }; S.items.push(t.item); for (const x of more) S.items.push({ rows: () => wrapRows('you: ' + x.text, COLS), done: true, typed: x.typed, at: Date.now() });
    if (!m.asked) { S.hook = (HOOKS.UserPromptSubmit || []).length ? 'UserPromptSubmit' : ''; paint(); }
    try {
      { const w = byList(await (m.asked || hook('UserPromptSubmit', { prompt: m.text }))); for (const x of more) await x.asked; if (w) settledRows(['error: UserPromptSubmit hook failed', ...wrapRows(w, COLS)]); } if (t.cut) throw CUT;
      osc133('A;redraw=0'); working(); paint();
      const first = !main.messages.length; if (S.branchOf) { const old = path.join(projectDir(), `${S.branchOf}.jsonl`); fs.writeFileSync(transcript(), fs.readFileSync(old, 'utf8').replaceAll(S.branchOf, sid)); S.branchOf = null; }   // recorded: the file of a branch is written with its first message, the rows before it copied
      t.item.before = main.messages.length; t.item.leaf = leaf; t.item.turns = S.turns && { ...S.turns }; t.pushed = true;
      if (S.tells) { S.tells = false; pushUser(main, [{ type: 'text', text: '<system-reminder>\nmade words of the stand-in\n</system-reminder>\n' }]); }   // recorded (model-list)
      pushUser(main, [...(first ? [{ type: 'text', text: '<system-reminder>\nmade words of the stand-in\n</system-reminder>\n' }] : []), { type: 'text', text: m.text }, ...(m.pictures || []).map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }))]);   // the program's own words ride in the first message alone
      if (first) { row({ type: 'mode', mode: 'normal' }); row({ type: 'permission-mode', permissionMode: S.mode }); titleOf(m.text); }
      row({ type: 'user', message: { role: 'user', content: m.text }, promptId: crypto.randomUUID(), permissionMode: S.mode, ...(m.kind === 'typed' ? { origin: { kind: 'human' }, ...(m.asked ? { promptSource: 'queued', sentAtMs: t.item.at } : { promptSource: 'typed' }), ...(S.turns ? { turnPosition: { promptIndex: ++S.turns.promptIndex, turnIndex: ++S.turns.turnIndex } } : {}) } : { origin: { kind: 'task-notification' } }) });
      for (const x of more) { pushUser(main, [{ type: 'text', text: x.text }, ...(x.pictures || []).map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }))]); row({ type: 'user', message: { role: 'user', content: x.text }, promptId: crypto.randomUUID(), permissionMode: S.mode, origin: { kind: 'human' }, promptSource: 'queued', sentAtMs: Date.now(), ...(S.turns ? { turnPosition: { promptIndex: ++S.turns.promptIndex, turnIndex: ++S.turns.turnIndex } } : {}) }); }
      if (S.rewound) { S.rewound = false; row({ type: 'last-prompt', leafUuid: '00000000-0000-0000-0000-000000000000', explicit: true }); }   // the one mark of a rewind stands behind the next message, not at the press
      const said = await loop(main, t);
      row({ type: 'last-prompt', lastPrompt: m.text, leafUuid: leaf });
      if (t.cut) throw CUT;
      const bg = [...S.helpers.values()].map((h) => ({ id: h.id, type: 'subagent', status: 'running', description: h.title, agent_type: 'general-purpose' }));
      const stop = byList(await hook('Stop', { stop_hook_active: false, last_assistant_message: said, background_tasks: bg, session_crons: [] })); if (t.cut) throw CUT;
      if (stop) { settledRows(['Ran 1 stop hook (ctrl+o to expand)', 'Stop hook failed', ...wrapRows(stop, COLS)]); S.note = 'stop hook problem · ctrl+o to see'; }
      front().forEach(dequeued);
      if ((HOOKS.Stop || []).length) row({ type: 'system', subtype: 'stop_hook_summary', hookCount: HOOKS.Stop.length, hookErrors: [], preventedContinuation: false });
      row({ type: 'system', subtype: 'turn_duration', durationMs: Date.now() - t.since, isMeta: false });
      endMarks(S.queue.length ? null : S.helpers.size ? null : shells.size ? `working:app=claude-code:msg=${b64(`${plural(shells.size, 'shell')} still running`)}` : 'done:app=claude-code');
      const secs = Math.floor((Date.now() - t.since) / 1000), clock = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const last = S.helpers.size ? `Waiting for ${plural(S.helpers.size, 'background agent')} to finish` : `${VERBS[msgNo % VERBS.length]} for ${secs}s · done ${clock}`;
      S.items.push({ rows: () => [last], done: true }); finish(t);
    } catch (e) {
      if (e === CUT) return;                       // the one that cut it has said what there is to say
      if (e && e.refused) return refusedByPerson(t, e.system);
      if (e && e.wall) return wall(t, e.wall);
      throw e;
    }
  }
  function finish(t) {
    if (S.turn !== t) return;
    S.turn = null; S.status = ''; S.hook = ''; const all = front(); S.queue = S.queue.slice(all.length);
    if (all.length) { all.forEach(dequeued); start(all[0], all.slice(1)); return; }
    note(S.helpers.size || shells.size ? 'busy' : 'idle'); paint();
  }
  async function loop(agent, t) {
    let said = '';
    for (;;) {
      t.asking = true; const r = await askOn(agent, t); t.asking = false; msgNo++;
      const usage = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, calls = [], content = [];
      for (const b of r.blocks) {
        const block = b.type === 'tool_use' ? { type: 'tool_use', id: b.id, name: b.name, input: JSON.parse(b.json || '{}') } : b.type === 'text' ? { type: 'text', text: b.text } : { type: 'thinking', thinking: b.thinking, signature: '' };
        content.push(block); if (block.type === 'tool_use') calls.push({ ...block, state: 'waiting', place: ++placeNo }); if (block.type === 'text') said = b.text.trim();
        row({ type: 'assistant', message: { id: r.id, type: 'message', role: 'assistant', model: MODEL, content: [block], stop_reason: r.blocks.some((x) => x.type === 'tool_use') ? 'tool_use' : 'end_turn', stop_sequence: null, usage }, requestId: 'req_' + msgNo }, agent.id ? agent : null);
      }
      agent.messages.push({ role: 'assistant', content });
      t.got = []; if (!calls.length) return said;
      t.open = calls; for (const c of calls) { c.of = calls.length; c.last = c === calls[calls.length - 1]; } if (!agent.id) { const g = { rows: () => groupRows(calls) }; S.items.push(g); S.status = verb + '…'; paint(); }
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
    for (const b of blocks) row({ type: 'user', message: { role: 'user', content: [b] }, toolUseResult: 'User rejected tool use' }); row({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user for tool use]' }] } });
    pushUser(main, [...got, ...blocks, { type: 'text', text: '[Request interrupted by user for tool use]\n' }]);
  }
  const interruptCall = (reason) => { if (!older(BUILD, '2.1.335')) hook('Interrupt', { source: 'user', reason, via: 'terminal' }, { shown: false }); };
  function refusedByPerson(t, system = false) { t.cut = true; settleOpenCalls(REFUSED, t.got); endMarks('idle:app=claude-code'); if (system) hook('Interrupt', { source: 'system', reason: 'permission_denied' }, { shown: false }); else interruptCall('permission_denied'); finish(t); }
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
    const running = t.acted && t.onCut && !S.dialogs.length && S.items.length && (t.blocks || []).some((b) => b.type === 'tool_use');
    if (by === 'esc' && t.onCut && !running) { unmeasured('Esc before the dialog of an asked call stands'); return; }
    if (by === 'esc' && t.kind !== 'typed') assumed('Esc in a turn a helper began');
    if (S.queue.filter((q) => q.kind === 'typed').length > 1 || t.more) unmeasured('a turn cut off that several messages began or wait behind');
    if (by === 'queue' && t.acted) unmeasured('a message sent at once over a tool or its dialog');
    t.cut = true; if (t.req) t.req.destroy(); if (t.onCut) t.onCut();
    if (by === 'queue' || S.queue.length) dequeued(S.queue[0]);
    settleOpenCalls(REFUSED, t.got);
    const half = (t.blocks || []).filter((b) => b.type === 'text' && b.text.trim()).map((b) => ({ type: 'text', text: b.text }));   // what had come of the reply stays, in the file and for the model
    if (t.asking && half.length) { row({ type: 'assistant', message: { id: 'msg_cut', type: 'message', role: 'assistant', model: MODEL, content: half, stop_reason: null, stop_sequence: null, usage: {} } }); main.messages.push({ role: 'assistant', content: half }); }
    if (by === 'queue') { endMarks(null); note('idle'); finish(t); return; }
    if (!half.length && !t.acted && t.kind === 'typed' && !S.queue.length) {   // before the first word: the words go back into the box, their row goes
      S.items = S.items.filter((i) => i !== t.item); const last = main.messages[main.messages.length - 1]; if (t.pushed) { last.content.pop(); if (!last.content.length) main.messages.pop(); takenBack(t.item); }
      if (!S.box.text) S.box = { text: t.text, pos: t.text.length };
    } else if (running) for (const c of t.open || []) { if (c.state !== 'done') c.state = 'refused'; }
    else { S.items = S.items.filter((i) => i.shown !== null); S.items.push({ rows: () => ['Interrupted · What should Claude do instead?'], done: true }); row({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } }); pushUser(main, [{ type: 'text', text: '[Request interrupted by user]\n' }]); }
    if (running && !S.queue.length) { say7501('idle:app=claude-code'); endMarks(null); } else endMarks(S.queue.length ? null : 'idle:app=claude-code');   // recorded (stop-tool): over a running tool the word comes first
    interruptCall('stop'); finish(t);
  }
  /** a message is taken back: the next one hangs on the row before it, and its numbers are given again. The very first one has none before it: the next one hangs on the last row */
  function takenBack(item) { leaf = item.leaf || leaf; S.turns = item.turns || null; S.rewound = true; }
  function titleOf(text) {   // the program's side request: a title for the conversation
    const body = JSON.stringify({ model: MODEL, max_tokens: 100, stream: true, messages: [{ role: 'user', content: `<session>\n${text}\n</session>\n\nWrite the title.` }] });
    side.requests++; touched(); let buf = '', got = ''; const over = () => { side.requests--; touched(); };
    const req = http.request(new URL('/v1/messages?beta=true', env.ANTHROPIC_BASE_URL), { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
      res.setEncoding('utf8'); res.on('data', (c) => { buf += c; }); res.on('error', over);
      res.on('end', () => { for (const l of buf.split('\n')) if (l.startsWith('data: ')) { const o = JSON.parse(l.slice(6)); if (o.type === 'content_block_delta' && o.delta.text) got += o.delta.text; } let name = null; try { name = JSON.parse(got).title; } catch { } if (name) { S.title = name; write(`\x1b]0;${name}\x07`); } over(); });
    }); req.on('error', over); req.end(body);
  }

  // ── a command in the background: the turn goes on without it, its end begins a turn of its own (recorded: behind-quiet) ──
  const shells = new Map();
  function inBackground(agent, c) {
    if (agent.id) unmeasured('a command of a helper in the background');
    const id = 'b' + crypto.randomBytes(5).toString('hex').slice(0, 8), name = c.input.description || c.input.command, secs = /(?:^|&&|;)\s*sleep (\d+(?:\.\d+)?)/.exec(c.input.command), said = saidBy(c.input.command);
    const over = () => {
      shells.delete(id); if (!S.turn) say7501('working:app=claude-code'); say7501(`clear:id=${id}`); if (said.code) unmeasured('a command in the background that fails');
      const file = path.join(projectDir(), sid, 'tasks', `${id}.output`); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, [...said.out, ...said.err].join('\n') + '\n');
      submit(`<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>${c.id}</tool-use-id>\n<output-file>${file}</output-file>\n<status>completed</status>\n<summary>Background command "${name}" completed (exit code 0)</summary>\n</task-notification>`, 'notice', `Background command "${name}" completed (exit code 0)`);
    };
    return { text: `Command running in background with ID: ${id}.`, response: { stdout: '', stderr: '', interrupted: false, isImage: false, backgroundTaskId: id }, rows: ['Running in the background (↓ to manage)'], shell: () => { shells.set(id, { id, name }); say7501(`working:app=claude-code:id=${id}:title=${b64(name)}`); later((secs ? Number(secs[1]) : 0) * 1000, over, { counted: false }); } };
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
  const systemRows = (name, said) => { row({ type: 'system', subtype: 'local_command', content: `<command-name>/${name}</command-name>`, level: 'info', isMeta: false }); row({ type: 'system', subtype: 'local_command', content: `<local-command-stdout>${said}</local-command-stdout>`, level: 'info', isMeta: false }); };
  const settledRows = (rows) => S.items.push({ rows: () => rows, done: true });
  async function command(text) {
    const name = text.split(' ')[0]; if (name !== '/exit') S.box = { text: '', pos: 0 };
    if (name === '/exit') return leave(0, 'prompt_input_exit');
    if (name === '/clear') {
      say7501('working:app=claude-code'); note('busy'); const it = { rows: () => ['you: /clear'], done: true }; S.items.push(it); S.turn = { text, cut: true, command: name }; S.status = verb + '…'; S.hook = 'SessionEnd'; paint();
      await hook('SessionEnd', { reason: 'clear' });
      osc133('A;redraw=0'); endMarks('idle:app=claude-code'); if (main.messages.length) S.left.unshift({ title: S.title, said: (S.items.find((i) => i.typed) || {}).typed, at: Date.now(), size: fs.statSync(transcript()).size }); S.title = null; sid = crypto.randomUUID(); leaf = null; main.messages = []; S.items = []; S.turn = null; S.turns = null; S.rewound = false; S.status = ''; S.hook = ''; commandRows('clear'); row({ type: 'system', subtype: 'local_command', content: '<local-command-stdout></local-command-stdout>', level: 'info', isMeta: false }); note('idle'); paint();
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
      settledRows(['you: /model']); const over = (words) => { settledRows([words]); osc133('A;redraw=0'); endMarks('done:app=claude-code'); };
      const LIST = [['Default (recommended)', 'Use the default model (currently Opus 5.6) · $4/$20 per Mtok'], ['Opus', 'Opus 5.6 · For complex work and everyday tasks · $4/$20 per Mtok', 'claude-opus-5-6'], ['Fable', 'Fable 5.2 · For your toughest challenges · $8/$40 per Mtok', 'claude-fable-5-2'], ['Sonnet', 'Sonnet 5.6 · Most efficient for simpler tasks · $2/$10 per Mtok', 'claude-sonnet-5-6'], ['Haiku', 'Haiku 5.5 · Fastest for quick answers · $0.10/$0.50 per Mtok ($0.50/$2.50 for prompts over 100k)', 'claude-haiku-5-5']];
      const d = dialog({ head: ['Select model', 'Your pick is the default for new sessions. For other models, use --model.'], options: LIST.map(([label, words, id]) => ({ label: `${id === MODEL ? '(selected) ' : ''}${label} — ${words}`, id, name: words.split(' · ')[0] })), help: ['◐ Medium effort (default) ←/→ to adjust', 's to use this session only · esc to cancel'],
        onEsc: () => { over(`Kept model as ${modelName}`); systemRows('model', `Kept model as ${modelName}`); closeOwn(d); },
        onPick: (o) => {   // recorded (model-list): over a conversation it asks once more
          if (!o.id || o.id === MODEL || !main.messages.length) return unmeasured('a model picked that is the standing one, the default one, or before the first message');
          const c = dialog({ head: ['Switch model?', 'Your next response will be slower and use more tokens', `This conversation is cached for the current model. Switching to ${o.name} means the full history gets re-read.`], yn: true, options: [{ key: 'y', label: `Yes, switch to ${o.name}` }, { key: 'n', label: 'No, go back', pick: () => unmeasured('n at the second question of /model') }], help: 'enter to confirm · esc to cancel', onEsc: () => unmeasured('Esc at the second question of /model'),
            onPick: () => { MODEL = o.id; modelName = o.name; S.tells = true; S.header[2] = `${modelName} · API Usage Billing`; const file = path.join(CFG, 'settings.json'); fs.writeFileSync(file, JSON.stringify({ ...readJson(file), model: o.id })); const w = `Set model to ${o.name} and saved as your default for new sessions`; over(w); commandRows('model'); row({ type: 'user', message: { role: 'user', content: `<local-command-stdout>${w}</local-command-stdout>` } }); closeOwn(c); } });
          S.dialogs[0] = c; c.ready = true; return paint();
        } });
      openOwn(d); return undefined;
    }
    if (name === '/rewind') return rewindList();
    if (name === '/resume') {   // recorded (resume-list): the conversations of this folder but the open one; picked was none
      if (!S.left.length) return unmeasured('/resume in a folder without another conversation'); settledRows(['you: /resume']);
      const d = dialog({ head: ['Resume session', 'type to search', path.basename(CWD), ''], options: S.left.map((x) => ({ label: `${x.title || x.said} — ${Math.max(1, Math.round((Date.now() - x.at) / 1000))} seconds ago · HEAD · ${Math.max(1, Math.round(x.size / 1024))}KB` })), help: 'ctrl+a to show all projects · ctrl+b to only show current branch · esc to close', onPick: () => unmeasured('a conversation picked from /resume'),
        onEsc: () => { settledRows(['Resume cancelled']); osc133('A;redraw=0'); endMarks('done:app=claude-code'); systemRows('resume', 'Resume cancelled'); closeOwn(d); } });
      openOwn(d); return undefined;
    }
    return unmeasured(`the command ${name}`);
  }
  /** what stands behind a message is summed up, with words of the person's for it. Recorded (rewinds): the calls and the rows of the file; its screen was not looked at, so the rows of /compact stand in for it */
  async function summedUp(d, item, words) {
    close(d); note('busy'); paint(); await hook('PreCompact', { trigger: 'manual', custom_instructions: words }, { shown: false }); await hook('SessionStart', { source: 'compact' }, { shown: false }); await hook('PostCompact', { trigger: 'manual', compact_summary: 'made' }, { shown: false });
    S.items = S.items.slice(0, S.items.indexOf(item)); main.messages = [...main.messages.slice(0, item.before), { role: 'user', content: [{ type: 'text', text: 'the conversation from there on, in short' }] }];
    row({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', level: 'info', isMeta: false, compactMetadata: { trigger: 'manual' } }); row({ type: 'user', message: { role: 'user', content: 'the conversation from there on, in short' }, isCompactSummary: true, isVisibleInTranscriptOnly: true }); settledRows(['Conversation compacted (ctrl+o to see the summary)']); note('idle'); paint();
  }
  function rewindList() {
    const said = S.items.filter((i) => i.typed), numbers = said.map((i) => ({ label: i.typed, item: i }));
    const back = () => closeOwn(d);
    const d = dialog({ head: ['Rewind', 'Restore the code and/or conversation to the point before…'], options: [...numbers, { label: '(current)', pick: back }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'esc to cancel', onEsc: back,
      onPick: (o) => {
        const c = dialog({ head: ['Rewind', 'Restore to the point before you sent this message:', o.item.typed, `(${Math.round((Date.now() - o.item.at) / 1000)}s ago)`, 'The conversation goes back to before this message.', 'The code will be unchanged.'], options: [{ label: 'Restore conversation' }, { label: 'Summarize from here', heads: (h) => [...h.slice(0, -2), 'Messages after this point will be summarized.'], help: 'enter to confirm · esc to go back', words: (w) => summedUp(c, o.item, w) }, { label: 'Summarize up to here', pick: () => unmeasured('Summarize up to here') }, { label: 'Never mind', pick: () => toList() }], help: 'enter to confirm · esc to go back', onEsc: () => toList(),
          onPick: () => { S.items = S.items.slice(0, S.items.indexOf(o.item)); main.messages = main.messages.slice(0, o.item.before); takenBack(o.item); S.box = { text: o.item.typed, pos: o.item.typed.length }; closeOwn(c); } });
        const toList = () => { d.typed = ''; S.dialogs[0] = d; d.ready = true; paint(); };   // recorded (rewinds): Never mind and Esc lead back to the list, nothing is closed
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
    if (how === 'enter' && text.endsWith('\\')) { setBox(text.slice(0, -1) + '\n', text.length); return; }   // recorded: Enter behind that sign is a new line; the two chords send it
    const bare = text.trim(), place = /^\/[^\s/]+\/\S*$/.test(bare); if (place) assumed('a path alone goes as a message');   // (with words behind it that is recorded)
    if (/^\/\S*$/.test(bare) && !place && !S.turn) { command(bare); return; }
    if (/^[/!]/.test(text) && !/^\/\S*\//.test(text)) { unmeasured(`a text that begins with ${text[0]}`); return; }
    const parts = S.pasted || [], sent = parts.reduce((x, p) => x.replace(p, () => marked(p)), text); S.pasted = [];
    S.box = { text: '', pos: 0 }; boxEmptied();
    submit(sent, 'typed', null, text);
    if (how === 'now' && S.queue.length) cutTurn('queue');
  }
  let chord = false, chordStop = () => { }, lastCc = 0; const chordOver = () => { chord = side.chord = false; touched(); };
  function key(k) {
    if (k !== 'esc') lastEsc = 0;
    const d = S.page || (S.dialogs[0] && takesKeys(S.dialogs[0]) ? S.dialogs[0] : null);
    if (chord) { chordOver(); chordStop(); if (k === '\x13') { if (!d) send('now'); return; } if (k === '\r') { if (!d) { if (older(BUILD, '2.1.332')) return; send('queue'); } return; } if (k === '\x0b') { unmeasured('the helpers stopped by keys'); return; } }
    if (k === '\x18') { chord = side.chord = true; touched(); chordStop = later(3000, () => { chordOver(); S.chordNote = true; paint(); later(3000, () => { S.chordNote = false; paint(); }, { counted: false }); }, { counted: false }); return; }
    if (k === '\x03') {
      if (d && !S.page) return;   // recorded: it changes nothing there
      if (S.turn) { cutTurn('esc'); return; }   // …and in a turn it is a Stop, whatever stands in the box
      const now = Date.now(); if (S.ctrlC && now - lastCc < Math.max(1000 * PACE, 400)) { leave(0, 'prompt_input_exit'); return; } lastCc = now; S.ctrlC = true; S.escNote = false; setBox('', 0); later(1000 * (F.notes || 1), () => { S.ctrlC = false; paint(); }); return;
    }
    if (d) { if (k === '\r') d.enter(); else if (k === 'esc') d.leave(); else if (k === '\x7f' || k === '\b') d.back(); return; }   // every other key changes nothing here (measured for the sending keys)
    if (k === '\r') send('enter');
    else if (k === '\n') insert('\n');
    else if (k === 'esc') {
      const again = Date.now() - lastEsc < 1000; lastEsc = Date.now();
      if (S.turn) cutTurn('esc');
      else if (S.box.text) { if (S.escNote) { unmeasured('a second Esc over words'); return; } S.escNote = true; paint(); escOver(); escOver = later(1000 * (F.escNote || 1), () => { S.escNote = false; paint(); }, { counted: false }); }
      else if (again) { lastEsc = 0; rewindList(); }
    }
    else if (k === 'up') {   // recorded (take-back): all of them, a line each, the cursor behind the last; what stands there leaves by Enter as one message
      const own2 = S.queue.filter((q) => q.kind === 'typed'); if (!own2.length) { if (S.dialogs.length || S.box.text) return; unmeasured('the arrow up while nothing waits'); return; }
      if (S.box.text) { unmeasured('the arrow up over words, while a message waits'); return; } if (own2.some((q) => q.pictures)) unmeasured('a picture that comes back out of the queue');
      S.queue = S.queue.filter((q) => q.kind !== 'typed'); for (const q of own2) row({ type: 'queue-operation', operation: 'popAll', timestamp: new Date().toISOString(), content: q.typed }); const w = own2.map((q) => q.typed).join('\n'); setBox(w, w.length);
    }
    else if (k === '\x7f' || k === '\b') { const g = signs(S.box.text.slice(0, S.box.pos)); const cutAt = S.box.pos - (g.length ? g[g.length - 1].length : 0); setBox(S.box.text.slice(0, cutAt) + S.box.text.slice(S.box.pos), cutAt); }
    else if (k === 'left') setBox(S.box.text, Math.max(0, S.box.pos - (signs(S.box.text.slice(0, S.box.pos)).pop() || '').length));
    else if (k === 'right') setBox(S.box.text, Math.min(S.box.text.length, S.box.pos + (signs(S.box.text.slice(S.box.pos))[0] || '').length));
    else if (k === 'stab') { S.mode = NEXT_MODE[S.mode] || 'default'; paint(); announce(`[${MODES[S.mode].replace(/ \(.*/, '')}]`); }
  }
  let typedBytes = 0, lastEsc = 0, escOver = () => { };
  /** Alt and a key, as they were recorded: a word back, a word taken away before or behind the cursor (its letters are read out below the box), a new line */
  function alt(ch) {
    const d = S.page || (S.dialogs[0] && takesKeys(S.dialogs[0]) ? S.dialogs[0] : null), { text, pos } = S.box; if (d) { unmeasured('Alt and a key in a dialog'); return; }
    const back = pos - (/\S+\s*$/.exec(text.slice(0, pos)) || [''])[0].length, on = pos + (/^\s*\S+/.exec(text.slice(pos)) || [''])[0].length;
    if (ch === 'b') setBox(text, back);
    else if (ch === 'd') { const gone = text.slice(pos, on); if (gone) { setBox(text.slice(0, pos) + text.slice(on), pos); readOut(gone); } }
    else if (ch === '\x7f') { const gone = text.slice(back, pos); if (gone) { setBox(text.slice(0, back) + text.slice(pos), back); readOut(gone); } }
    else if (ch === '\r') insert('\n');
    else unmeasured(`Alt and ${JSON.stringify(ch)}`);
  }
  /** a picture pasted by its path stands in the box as a name of its own */
  function picture(s) { if (!/^\/\S+\.png$/.test(s) || !fs.existsSync(s)) return null; const n = (S.pictures ||= []).push(fs.readFileSync(s).toString('base64')); return `[Image #${n}]`; }
  function text(s) {
    lastEsc = 0;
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
      if (pending.startsWith('\x1b[200~')) { const e = pending.indexOf('\x1b[201~'); if (e < 0) return; const p = pending.slice(6, e); pending = pending.slice(e + 6); text(picture(p) || p); continue; }
      let m = /^\x1b\[[0-9;?>=]*[ -/]*[@-~]/.exec(pending);
      if (m) { pending = pending.slice(m[0].length); if (NAMED[m[0]]) key(NAMED[m[0]]); continue; }
      m = /^\x1b[\]P][^\x07\x1b]*(?:\x07|\x1b\\)/.exec(pending);
      if (m) { pending = pending.slice(m[0].length); if (/^\x1b\]7501;\s*\?/.test(m[0])) terminalSpeaks(); continue; }
      if (/^\x1b(?:[[\]P][^\x07]*)?$/.test(pending)) { side.timers++; touched(); escWait = setTimeout(() => { escWait = null; side.timers--; const alone = pending === '\x1b'; pending = ''; if (alone) key('esc'); touched(); }, 50 * (F.escTimes || 1)); return; }   // the first byte of more, or the key itself
      if (pending[0] === '\x1b') { const ch = pending[1]; pending = pending.slice(2); alt(ch); continue; }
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
    for (const a of argv) if (/^--[a-z]/.test(a) && !['--settings', '--model', '--permission-mode', '--session-id', '--resume', '--fork-session'].includes(a)) unmeasured(`a start with ${a}`);
  }
  /** …and it is kept in its own list of folders, so that a start behind it does not ask again. The settings of the folder count from then on, its hooks among them (recorded: they run behind the yes, and not before) */
  function keepTrust() { const at = path.join(CFG, '.claude.json'), all = readJson(at); fs.writeFileSync(at, JSON.stringify({ ...all, projects: { ...(all.projects || {}), [CWD]: { ...((all.projects || {})[CWD] || {}), hasTrustDialogAccepted: true } } })); }
  function pages() {
    const bad = Object.keys(settings.hooks || {}).filter((e) => !EVENTS.includes(e) && !(e === 'Interrupt' && !older(BUILD, '2.1.335')));
    const file = path.join(env.TMPDIR || '/tmp', `claude-${process.getuid()}`, 'claude-settings-0123456789abcdef.json'), mode = settings.permissions && settings.permissions.defaultMode;
    if (mode && !MODES[mode]) return showPage(dialog({ head: ['Settings Error', file, 'permissions.defaultMode: Invalid value. Expected one of: "acceptEdits", "auto", "bypassPermissions", "default", "dontAsk", "plan"', ...(typeof settings.teammateMode === 'number' ? [TEAMMATE_ROW] : []), 'Valid modes: "acceptEdits" (auto-accept file edits), "plan" (analysis only), "bypassPermissions" (auto-accept all), or "default" (standard behavior)', 'Learn more: https://code.claude.com/docs/en/iam#permission-modes', 'Files with errors are skipped entirely, not just the invalid settings.'], options: [{ label: 'Fix with Claude', pick: () => unmeasured('Fix with Claude') }, { label: 'Exit and fix manually', pick: () => leave(1) }, { label: 'Continue without these settings', pick: () => { for (const k of Object.keys(HOOKS)) delete HOOKS[k]; S.mode = 'default'; go(); } }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'enter to confirm · esc to cancel', onEsc: () => unmeasured('Esc at the settings page') }));
    if (bad.length) { assumed('the page about an unknown event'); return showPage(dialog({ head: ['Settings Warning', file, ...bad.flatMap((e) => wrapRows(`hooks.${e}: Unknown hook event "${e}" was ignored. Valid events: ${EVENTS.join(', ')}`, COLS)), 'The values listed above were skipped; the rest of the file is in effect.'], options: [{ label: 'Continue', pick: () => { for (const e of bad) delete HOOKS[e]; settings.hooks = Object.fromEntries(Object.entries(settings.hooks).filter(([e]) => !bad.includes(e))); S.page = null; pages(); } }, { label: 'Fix with Claude', pick: () => unmeasured('Fix with Claude') }, { label: 'Exit and fix manually', pick: () => leave(1) }], select: (n) => `Select with numbers [1-${n}]. Then Enter to submit:`, help: 'Enter to confirm · Esc to cancel', onEsc: () => unmeasured('Esc at the settings page') })); }
    const project = (config.projects || {})[CWD] || {};
    if (!project.hasTrustDialogAccepted) return showPage(dialog({ head: ['Permission Required: Trust this folder?', `> ${CWD}`, 'Files here can run code without asking.', 'Learn more: https://code.claude.com/docs/en/permissions'], yn: true, options: [{ key: 'y', label: 'Yes, I trust this folder' }, { key: 'n', label: 'No, exit', pick: () => leave(1) }], help: 'enter to confirm · esc to cancel', onPick: () => { keepTrust(); say7501('clear'); behindTrust(); }, onEsc: () => leave(0) }), `blocked:app=claude-code:kind=permission:msg=${b64('trust this folder')}`);
    return behindTrust();
  }
  /** the page of the mode that asks nothing: it stands before every word, every call and every record */
  function behindTrust() {
    for (const [ev, groups] of Object.entries(readJson(path.join(CWD, '.claude', 'settings.json')).hooks || {})) (HOOKS[ev] ||= []).push(...groups);
    const servers = Object.keys(readJson(path.join(CWD, '.mcp.json')).mcpServers || {}); if (servers.length > 1 || (servers.length && S.mode === 'bypassPermissions')) return unmeasured('several servers of a folder, or one in the mode that asks nothing');
    if (servers.length) return showPage(dialog({ head: [`New MCP server found in this project: ${servers[0]}`, 'MCP servers may execute code or access system resources. All tool calls require approval. Learn more in the MCP documentation.'], options: [{ label: 'Use this MCP server', pick: () => unmeasured('a server of the folder that is used') }, { label: 'Use this and all future MCP servers in this project', pick: () => unmeasured('every server of the folder is used') }, { label: 'Continue without using this MCP server', pick: () => go() }], help: 'enter to confirm · esc to reject', onEsc: () => unmeasured('Esc at the page of a server') }));   // (it says no word of itself; what is kept of the choice nobody has recorded)
    if (S.mode !== 'bypassPermissions' || config.bypassPermissionsModeAccepted) return go();
    return showPage(dialog({ head: ['WARNING: Claude Code running in Bypass Permissions mode', 'In Bypass Permissions mode, Claude Code will not ask for your approval before running potentially dangerous commands.', 'This mode should only be used in a sandboxed container/VM that has restricted internet access and can easily be restored if damaged.', 'By proceeding, you accept all responsibility for actions taken while running in Bypass Permissions mode.', 'https://code.claude.com/docs/en/security'], yn: true, options: [{ key: 'y', label: 'Yes, I accept' }, { key: 'n', label: 'No, exit', pick: () => leave(1, 'other', true) }], help: 'enter to confirm · esc to cancel', onPick: () => { const at = path.join(CFG, '.claude.json'); fs.writeFileSync(at, JSON.stringify({ ...readJson(at), bypassPermissionsModeAccepted: true })); go(); }, onEsc: () => unmeasured('Esc at the page of the mode that asks nothing') }));
  }
  /** the person's own status line: a command, its rows stand above the one about the mode */
  function statusLine() {
    const c = own.statusLine && own.statusLine.type === 'command' && own.statusLine.command; if (!c) return; side.hooks++; touched(); let t = '';
    const p = spawn('/bin/sh', ['-c', c], { stdio: ['pipe', 'pipe', 'ignore'], env, cwd: CWD }); p.on('error', () => { }); p.stdin.on('error', () => { }); p.stdout.setEncoding('utf8'); p.stdout.on('data', (x) => { t += x; }); p.on('close', () => { side.hooks--; touched(); S.statusRows = t.replace(/\n$/, '').split('\n'); paint(); }); p.stdin.end(JSON.stringify(common()));
  }
  // ── a conversation that is opened again: what this program showed and asked is kept beside its file, by its id ──
  const keptFile = (id) => path.join(CFG, 'made-kept', `${id}.json`);
  function keepSelf() { if (!main.messages.length) return; fs.mkdirSync(path.dirname(keptFile(sid)), { recursive: true }); fs.writeFileSync(keptFile(sid), JSON.stringify({ items: S.items.map((i) => ({ rows: fit(i.rows()), typed: i.typed || null, before: i.before })), messages: main.messages, leaf, turns: S.turns || null })); }
  function openAgain(id) {
    const k = readJson(keptFile(id)); if (!k.items) { unmeasured('a conversation nobody kept'); return; }
    S.items = k.items.map((i) => ({ rows: () => i.rows, done: true, ...(i.typed ? { typed: i.typed, before: i.before, at: Date.now() } : {}) })); main.messages = k.messages; leaf = k.leaf; S.turns = k.turns;
  }
  function go() {
    S.page = null; S.started = true;
    S.header.push(`Claude Code v${BUILD}`, `${older(BUILD, '2.1.335') ? MODEL : modelName} · API Usage Billing`, CWD, ...(older(BUILD, '2.1.335') ? wrapRows(`warning: Model "${MODEL}" isn't recognized · update Claude Code`, COLS) : []));
    const from = flag('resume'), branch = !!from && argv.includes('--fork-session'); if (from) { openAgain(from); if (branch) S.branchOf = from; else sid = from; }
    write('\x1b]0;Claude Code\x07'); note('idle'); paint(); if (S.words) say7501('idle:app=claude-code'); statusLine();
    later(F.effortGoes || 10000, () => { S.effort = false; if (!below) paint(); }, { counted: false });   // (over letters that are read out below the box it goes with the next change: what the program does then nobody has recorded, and this clock runs beside the keys)
    hook('SessionStart', { source: branch ? 'fork' : from ? 'resume' : 'startup' }, { shown: false });
  }
  let leaving = false;
  /** `tells` = it has not started, and calls its end all the same (recorded at the No to the mode that asks nothing, not at the one to the folder) */
  async function leave(code, reason = 'other', tells = false) {
    if (leaving) return; leaving = true;
    write('\x1b[?1004l\x1b[>4m\x1b[?2031l\x1b[?2004l\x1b(B\x0f\x1b[0m\x1b[?1016l\x1b[?1006l\x1b[?1003l\x1b[?1002l\x1b[?1000l\x1b[?7h\x1b[?25h\x1b7\x1b[r\x1b8'); say7501('clear'); if (S.started) write('\x1b]0;\x07'); else if (S.page && S.page.state) write("\r\nClaude Code didn't start because this folder isn't trusted.\r\nRun claude again and choose Yes, or run it in another folder.\r\n");
    if (main.messages.length) write(`\r\nResume this session with:\r\nclaude --resume ${sid}\r\n`);
    silent = true; for (const t of [S.turn, ...[...S.helpers.values()].map((h) => h.turn)]) if (t) { t.cut = true; if (t.req) t.req.destroy(); }   // nothing goes on behind the end
    for (const f of [...calls]) f();   // nothing is printed behind its last words. Recorded (ends): what it still holds is closed first, then it says that it ends
    if (S.started) keepSelf();
    try { fs.unlinkSync(recordFile); } catch { }   // recorded (exit-held): gone while its last call still waits
    if (S.started || tells) await Promise.race([hook('SessionEnd', { reason }, { shown: false }), new Promise((r) => setTimeout(() => { if (code) { assumed('an end by a signal that nobody answers, after 1.5 s'); r(); } }, 1500))]);   // recorded (exit-held): an end a person makes waits for our answer, more than ten seconds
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

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { const late = (JSON.parse(process.env.FAKE_INTERACTIVE || '{}').faults || {}).startLate; if (late) setTimeout(runFake, late); else runFake(); }
