#!/usr/bin/env node
// THE WRAPPER OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)). One a conversation, inside dtach, so it
// outlives the hub. It starts ONE program in a terminal of a size that is ours (240 by 400) and nobody else changes, reads the
// program's screen, holds the program's calls in their order, and plays plans: steps of what must stand, the bytes, what must stand after
// and how long (src/interactive-words.js judges them). IT HOLDS NO RULE ABOUT THE PROGRAM: which calls are held and how long, which words
// to the terminal are told, which question gets which answer is data of the start; what a key means comes with each plan.
//   node interactive-wrapper.js <journal file> <meta file> <command> [args…]
//   VIBESPACE_INTERACTIVE_START   JSON { calls: { Name: { hold: ms, keep: [fields] } }, words: [osc numbers], answers: [{ osc, ask, say }],
//                                 marks: [{ name, begins }] a row that begins so is told by its name, once; lines: [{ name, holds: [letters], last }] the lowest row among the last so many
//                                 that holds all of them is told as it stands, and that it is gone; apart: { after, ms } so far behind a write that ends in `after` the next one goes }
//   in the arguments __VIBESPACE_DOOR__ becomes the address of this start's door; its token stands in the environment alone
// To the hub it speaks lines on its stdout, what must not be lost in its journal FIRST (src/said-journal.js); the hub's frames come on stdin,
// one a line. It runs for weeks beside newer hubs: what it can do and judge it says itself (`facts.caps`), and refuses the rest by name.
// A HUB THAT STANDS STILL STOPS NOTHING: what it does not read waits here, the program and its calls go on.
// A row of the screen is the person's text: it goes to the hub and into the journal of a stopped plan, never into this program's log.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto'), os = require('os');
const SRC = path.join(__dirname, '..', '..', 'src'), W = require(path.join(SRC, 'interactive-words.js')), SJ = require(path.join(SRC, 'said-journal.js')), { closeWritten, renameSynced } = require(path.join(SRC, 'fd-close.js'));
let PI = null; try { PI = require(path.join(SRC, 'proc-identity.js')); if (!PI.hasProc()) PI = null; } catch { PI = null; }
const [journalFile, metaFile, command, ...args] = process.argv.slice(2);

const LOG_FILE = path.join(path.dirname(journalFile || '.'), 'interactive-wrapper.log');
/** what this program did, never what stood on a screen or in a call */
function log(line) { try { try { if (fs.statSync(LOG_FILE).size > 5242880) fs.renameSync(LOG_FILE, LOG_FILE + '.old'); } catch { } fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${process.pid} ${line}\n`); } catch { } }
if (!journalFile || !metaFile || !command) { log('missing arguments'); process.exit(1); }
if (process.stdin.isTTY) process.stdin.setRawMode(true);   // at once: a hub may speak before the door stands, and a terminal in lines keeps no more than 4096 letters of one

const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
let START = {}; try { START = JSON.parse(process.env.VIBESPACE_INTERACTIVE_START || '{}'); } catch (e) { log(`the start's data is unreadable: ${e.name}`); process.exit(1); }
delete process.env.VIBESPACE_INTERACTIVE_START;
const CALLS = plain(START.calls) ? START.calls : {}, WORDS = Array.isArray(START.words) ? START.words.filter(Number.isInteger) : [], ANSWERS = Array.isArray(START.answers) ? START.answers.filter((a) => plain(a) && Number.isInteger(a.osc)) : [];
const APART = plain(START.apart) && typeof START.apart.after === 'string' && START.apart.after ? { after: START.apart.after, ms: Math.min(1000, Number(START.apart.ms) || 0) } : null;
let marks = Array.isArray(START.marks) ? START.marks.filter((m) => plain(m) && typeof m.name === 'string' && typeof m.begins === 'string' && m.begins).slice(0, 8) : [];
const LINES = Array.isArray(START.lines) ? START.lines.filter((l) => plain(l) && typeof l.name === 'string' && [l.holds, l.begins].some((x) => Array.isArray(x)) && [l.holds, l.begins].every((x) => x === undefined || (Array.isArray(x) && x.length > 0 && x.every((y) => typeof y === 'string' && y))) && Number.isInteger(l.last)).slice(0, 4) : [];   // `holds` = all of these stand in it · `begins` = it begins with one of these, and that one is what is told
const MB = 1024 * 1024, HOLD_MAX = 24 * 3600e3, BODY_MAX = 8 * MB, FIELD_MAX = 256 * 1024, LINE_MAX = 8 * MB, RING_LINES = 4000, RING_BYTES = 8 * MB, DRAW_MS = 40, STOOD_ROWS = 40;
const OLD_MS = 3000;            // a key pressed on a screen that was replaced longer ago than this is not pressed
const STALE_MS = 250;           // nothing is pressed on a look at the terminal that is older than this: it is looked at again first
const QUIET_MS = 5, FULL = 4000, FULL_MS = 200;   // a terminal gives some 4 KB at a time, and the next piece a moment later: a look that finds nothing right behind a piece has seen no end. It holds some 12 KB, and who prints more is stopped by it and goes on when its machine has time for it: behind a full piece the silence is longer, and one small piece that comes within it is its end (`tail`). Behind a pause it may as well go on, for this one pauses too while it draws: what comes then and is as much as a full piece again is no end, not a print of its own. One and no more: words that come slowly, one behind the other, leave room for a look between them
const FLOW_MS = 250;            // for so long every look found more to read: it prints without a pause, and no key waits for one
const READ_MS = 1000, FLOOD_MS = 3000;   // so long are looks that grow old before they are over taken again for a frame · so long over its time does a plan wait for a program that prints without a pause; both in time this one ran (`run`)
const now = () => performance.now();   // a clock nobody sets, and which stands while the machine sleeps
/** the time this program ran. More than 100 ms between two calls count as 100: the clock goes on while it stands still, and says nothing of what was read.
 *  So it is asked at each piece that is read, too: of a terminal that is stopped no new one comes for seconds */
let ran = 0, ranAt = now(); const run = () => { const t = now(); ran += Math.min(t - ranAt, 100); ranAt = t; return ran; };
/** where an error happened, never what it says: its words may quote a screen or a call */
const whereOf = (e) => `${(e && (e.code || e.name)) || 'an error'} ${String((e && e.stack) || '').split('\n').filter((l) => /^\s+at /.test(l)).slice(0, 3).map((l) => l.trim()).join(' ')}`;

// ── its record: who it is, whom it started ──
const birthOf = (pid) => { try { const r = PI && pid ? PI.startTokenOf(pid) : null; return r && r.token ? { start: r.token, boot: PI.bootToken() } : (r && r.unread ? { start: '', boot: '', unread: true } : null); } catch { return null; } };   // B-0bd4 U1: a birth the kernel could not give NOW is said (unread), never guessed
const meta = { pid: process.pid, startedAt: Date.now(), caps: { interactive: W.PROTOCOL } };
{ const b = birthOf(process.pid); if (b) { meta.pidStart = b.start; meta.pidBoot = b.boot; if (b.unread) meta.pidBirth = 'unread'; } }   // its own birth, in its first record
function writeMeta() { try { renameSynced(`${metaFile}.${process.pid}.tmp`, metaFile, JSON.stringify(meta), { where: 'the record', say: log }); } catch (e) { log(`the record could not be written: ${e.code || e.name}`); } }
try { fs.mkdirSync(path.dirname(metaFile), { recursive: true }); } catch { }
writeMeta();

/** its last words in the record: only where the record still stands. Whoever ends a conversation takes its files away, and the hangup comes a moment later: nothing is made again */
function lastRecord() {
  let fd = null; try { fd = fs.openSync(metaFile, 'r+'); } catch { return; }
  try { let b = Buffer.from(JSON.stringify(meta)); const old = fs.fstatSync(fd).size; if (b.length < old) b = Buffer.concat([b, Buffer.alloc(old - b.length, 0x20)]); fs.writeSync(fd, b, 0, b.length, 0); } catch (e) { log(`the record's last words could not be written: ${e.code || e.name}`); } finally { closeWritten(fd, 'the record', log); }
}

// ── the journal: every kept line in the file before it is said ──
let ring = [], ringBytes = 0, n = 0, gone = 0, out = '', flushing = false, dropped = false, rewriteTimer = null, failed = false, soon = null, later = null, stood = false, taken = false; const lineSaid = new Map();   // …a row the start asked for → what was said of it last (`lookForLines`), null: the hub that is here now has heard nothing of it yet
/** an append makes no file: a journal that is not there any more was taken away with its conversation */
const APPEND = { openSync: (f) => fs.openSync(f, fs.constants.O_WRONLY | fs.constants.O_APPEND), writeSync: fs.writeSync };
const JOURNAL = SJ.create({ file: journalFile, rewrite: rewrite, say: log, fs: APPEND });
const isGone = (f) => { try { fs.statSync(f); return false; } catch (e) { return e.code === 'ENOENT'; } };
function rewrite() {
  clearTimeout(rewriteTimer); rewriteTimer = null; if (taken) return; if (stood && isGone(journalFile)) { taken = true; log('the journal was taken away: it is not made again'); return; }
  // no sync: what a power loss takes away, its program is gone with. Its rows and calls are the person's alone (0600)
  try { renameSynced(`${journalFile}.${process.pid}.tmp`, journalFile, ring.map((l) => l.text).join(''), { mode: 0o600, where: 'the journal', say: log, sync: false }); JOURNAL.rewritten(); failed = false; stood = true; } catch (e) { if (!failed) log(`the journal could not be rewritten: ${e.code || e.name}`); failed = true; rewriteTimer = setTimeout(rewrite, 2000); }
}
/** on disk, or tried: an append that is refused (its bound, a full disk) makes the file anew from the ring, at once and then every two seconds until it stands */
const keep = () => { if (!JOURNAL.flush() && !failed) rewrite(); };
rewrite();   // from the first moment the file is this wrapper's: the lines of an earlier life would be told as its own
/** the ring lets its oldest lines go, never the newest one, the last facts or a call that is still held: those do not count against it either */
function trim() {
  if (ring.length <= RING_LINES && ringBytes <= RING_BYTES) return;
  const lastFacts = ring.findLastIndex((l) => l.type === 'facts'), stays = (l, i) => i === lastFacts || i === ring.length - 1 || !!(l.call && held.has(l.call)); let lines = 0, bytes = 0;
  ring.forEach((l, i) => { if (!stays(l, i)) { lines++; bytes += l.bytes; } });
  const next = ring.filter((l, i) => { if (stays(l, i) || (lines <= RING_LINES * 0.75 && bytes <= RING_BYTES * 0.75)) return true; lines--; bytes -= l.bytes; gone = Math.max(gone, l.n); return false; });
  if (next.length === ring.length) return; ring = next; ringBytes = ring.reduce((sum, l) => sum + l.bytes, 0); rewriteTimer ||= setTimeout(rewrite, 2000);
}
function tell(frame) {
  const kept = W.TOLD[frame.type] && W.TOLD[frame.type].kept, text = JSON.stringify(kept ? { n: ++n, ...frame } : frame) + '\n';
  if (kept) { const bytes = Buffer.byteLength(text); ring.push({ n, text, bytes, type: frame.type, call: frame.type === 'call' ? frame.id : 0 }); ringBytes += bytes; JOURNAL.add(text); trim(); mark(); }
  say(text);
}
/** a screen or a change of one: its head says its number and how long the rest is, so that the hub, which reads no screen, knows a torn one */
function tellScreen(type, { rev, ...more }) { const rest = JSON.stringify(more).slice(1); say(`{"type":"${type}","n":${n},"rev":${rev},"size":${rest.length},${rest}\n`); mark(); }
function say(text) { out += text; if (!flushing) { flushing = true; queueMicrotask(flush); } }
try { process.stdout._handle.setBlocking(false); } catch { }   // Node writes to a terminal and waits; this one goes on
function flush() { flushing = false; const text = out; out = ''; if (!text) return; keep(); if (process.stdout.writableLength > LINE_MAX) { dropped = true; return; } try { process.stdout.write(text); } catch { } }   // (nobody reads any more: what is kept stands in the journal)
process.stdout.on('drain', () => { if (!dropped) return; dropped = false; tellUpto(); });   // …and up to which number is said when somebody does again
process.stdout.on('error', () => { });   // dtach drops what it is given while no hub is there
/** the numbers of the last kept line and of the last screen once more, a moment and a while after them: what was lost on the way is missed even where nothing follows it. And the rows the start asked for as they were said last, for these stand in no journal */
const tellUpto = () => tell({ type: 'upto', n, ...(listening ? { rev: told.rev } : {}), ...(lineSaid.size ? { lines: [...lineSaid].filter(([, text]) => text !== null) } : {}) });
function mark() { clearTimeout(soon); soon = setTimeout(tellUpto, 1000); later ||= setTimeout(() => { later = null; tellUpto(); }, 20000); }

// ── the program's terminal and its screen ──
const pty = require('node-pty'), { Terminal } = require('@xterm/headless');
const term = new Terminal({ cols: W.COLS, rows: W.ROWS, scrollback: 0, allowProposedApi: true });
term.unicode.register(W.WIDTHS); term.unicode.activeVersion = W.WIDTHS.version;
let child = null, ended = false, unread = 0, waiting = 0, paused = false, dirty = true, printed = 0, given = 0, cached = null, told = { rev: 0, rows: [], cursor: { x: 0, y: 0 }, paste: false }, drawTimer = null, owed = 0, listening = false, replaced = [], tick = null;
/** `clear`: the last look found nothing more, and nothing came since: a plan is judged by no other screen · `readTo`: what the program had printed by then is on the screen, by such a look (`afterLook`) · `shownTo`: what was READ by then is on it, more may lie there:
 *  how old a screen is, and no more · `came`, `reads`, `heap`, `since`: when its last piece came, how many did, how many letters came in one go, and how many of them behind the last pause · `vain`: every look since then (`run`) found more to read, null: the last one did not · `changing`: it prints since the
 *  last screen that was told, which stood whole until `stoodTo` */
let clear = false, readTo = 0, shownTo = 0, came = 0, reads = 0, heap = 0, since = 0, tail = false, vain = null, changing = false, stoodTo = 0;
/** → did the terminal take them. A program reads an Esc and a key right behind it as ONE key: what follows waits its time (`apart`) */
let apartTo = 0; const apart = () => Math.max(0, Math.ceil(apartTo - now()));
const press = (bytes) => { if (!child || ended) return false; try { child.write(bytes); given += Buffer.byteLength(bytes); if (APART && bytes.endsWith(APART.after)) apartTo = now() + APART.ms; return true; } catch (e) { log(`a write failed: ${e.code || e.name}`); return false; } };
const pressApart = (d) => { if (apart()) setTimeout(press, apart(), d); else press(d); };
term.onData(pressApart);   // the emulator's own answers to the program's questions
for (const osc of new Set([...WORDS, ...ANSWERS.map((a) => a.osc)])) term.parser.registerOscHandler(osc, (data) => {
  try { const a = ANSWERS.find((x) => x.osc === osc && data.trim() === x.ask); if (a) pressApart(`\x1b]${osc};${a.say}\x1b\\`); else if (WORDS.includes(osc)) tell({ type: 'word', osc, text: data.slice(0, 4000) }); } catch (e) { log(`a word to the terminal broke: ${whereOf(e)}`); }   // thrown on, it would stop the emulator for good
  return true;
});
/** the screen as it stands now; only between two reads (unread === 0) is it a whole one */
function view() {
  if (!dirty && cached) return cached;
  const b = term.buffer.active, rows = []; for (let y = 0; y < W.ROWS; y++) { const l = b.getLine(b.viewportY + y); rows.push(l ? W.clipRow(l.translateToString(true)) : ''); }
  while (rows.length && !rows[rows.length - 1]) rows.pop();
  dirty = false; return (cached = { rows, cursor: { x: b.cursorX, y: b.cursorY }, paste: !!term.modes.bracketedPasteMode });
}
/** a row the start asked for stands: told by its name, once and for good (it may scroll away). Looked for at a whole screen, five times a second at most */
let markedAt = -1e9, markTimer = null;
function lookForMarks() {
  if (!marks.length || unread) return; const rest = markedAt + 200 - now(); if (rest > 0) { markTimer ||= setTimeout(() => { markTimer = null; lookForMarks(); }, rest); return; }
  markedAt = now(); const { rows } = view(); marks = marks.filter(({ name, begins }) => { if (!rows.some((r) => r.startsWith(begins))) return true; tell({ type: 'mark', name }); return false; });
}
/** a row the start asked for, as it stands now: the program's own word that no mark and no call says (how often it tries again). Told where it says something else than before, five times a second at most, and to a hub that says hello once more, also that it is gone: one that says it twice knows the row of before; it is in no journal */
let lineAt = -1e9, lineTimer = null;
function lookForLines() {
  if (!LINES.length || unread) return; const rest = lineAt + 200 - now(); if (rest > 0) { lineTimer ||= setTimeout(() => { lineTimer = null; lookForLines(); }, rest); return; }
  lineAt = now(); const { rows } = view(); for (const { name, holds = [], begins = null, last } of LINES) { const head = (r) => begins.find((x) => r.startsWith(x)), row = rows.slice(-last).findLast((r) => holds.every((x) => r.includes(x)) && (!begins || head(r))) || '', text = (row && begins ? head(row) : row).slice(0, 400); if (text !== (lineSaid.has(name) ? lineSaid.get(name) : '')) { lineSaid.set(name, text); tell({ type: 'line', n, name, text }); mark(); } }
}
/** what changed since the last screen that was told. While the hub does not read, one change waits instead of many; while the program prints on, it is
 *  drawn as soon as what it printed is read */
function draw(all) {
  clearTimeout(drawTimer); drawTimer = null; if (!listening) return; if (unread) { owed ||= now(); return; }
  if (!all && process.stdout.writableLength > 65536) { owed ||= now(); drawTimer = setTimeout(draw, DRAW_MS); return; }
  owed = 0; const v = view(), ch = W.changeOf(told, { rev: told.rev + 1, ...v }); if (!ch) { changing = false; return; }   // it printed, and no letter changed: the screen that was told stands whole till now
  const at = now(); replaced = [...replaced.filter((r) => at - r.at < OLD_MS), { rev: told.rev, at: stoodTo }]; told = { rev: ch.rev, ...v }; changing = false; tellScreen('rows', ch);
}
/** the whole screen, behind the change that led to it: who has followed the changes stands on the same number and needs none of it */
function snapshot() {
  if (listening) draw(true); else { listening = true; replaced = []; owed = 0; changing = false; told = { rev: told.rev + 1, ...view() }; tick ||= setInterval(round, 1000); }   // (while somebody looks it knows once a second how old its screen is)
  tellScreen('snapshot', { ...told, read: printed, given });   // …and how many bytes it has read (a line end is one) and given to the program so far
}
/** nobody looks any more */
function noLook() { listening = false; wantsSnapshot = false; owed = 0; replaced = []; clearInterval(tick); tick = null; clearTimeout(drawTimer); drawTimer = null; }
/** was the screen `rev` the one that stood here a moment ago? No number: nobody asks. A change that is not told yet (the hub does not read) makes the last one told as old as one that was replaced */
const standsStill = (rev) => rev === undefined || (listening && ((rev === told.rev && (now() - (changing ? stoodTo : clear ? now() : Math.max(readTo, shownTo)) < OLD_MS || (clear && !W.changeOf(told, { rev: told.rev + 1, ...view() })))) || replaced.some((r) => r.rev === rev && now() - r.at < OLD_MS)));
function onBytes(bytes) {
  const before = came; came = now(); run(); reads++; if (came - before > 2 * QUIET_MS) { tail = heap >= FULL && !tail && came - before <= FULL_MS; if (!tail) heap = 0; since = 0; } heap += bytes.length; since += bytes.length; if (since >= FULL) tail = false; unread++; clear = false; if (!changing) { changing = true; stoodTo = Math.max(readTo, shownTo); } waiting += bytes.length; for (const x of bytes) if (x !== 13) printed++;
  if ((waiting > MB || (owed && now() - owed > READ_MS)) && !paused) { paused = true; child.pause(); }   // a program that prints faster than its screen is drawn waits, as at every terminal
  const read = () => { run(); unread--; waiting -= bytes.length; dirty = true; if (paused && (owed ? !unread : waiting < 65536)) { paused = false; child.resume(); } if (unread) return; shownTo = before; lookForMarks(); lookForLines(); if (listening) { if (owed) draw(); else drawTimer ||= setTimeout(draw, DRAW_MS); } if (wantsSnapshot) { wantsSnapshot = false; snapshot(); } round(); };   // (that all of it is read is no word that nothing more lies there: a terminal gives some 4 KB at a time)
  try { term.write(bytes, read); } catch (e) { log(`the screen did not take ${bytes.length} bytes: ${whereOf(e)}`); read(); }
}

/** `then` runs behind one whole look at the terminal, from this turn of the loop into the next but one. Where it had nothing to say, its screen is the one of the moment this was
 *  ASKED, not of the moment it is over: this program may stand still anywhere, for seconds under load, and what is printed meanwhile lies there unread */
const afterLook = (then) => {
  let asked = 0, had = null; const over = (whole) => { if (whole) { clear = true; heap = 0; readTo = Math.max(readTo, asked); vain = null; } else vain ??= run(); then(); };
  const look = () => { asked = now(); setImmediate(() => { had ??= reads; setImmediate(() => { const quiet = came + (heap >= FULL ? FULL_MS : QUIET_MS) - now(); if (unread || reads !== had) over(false); else if (quiet > 0) setTimeout(look, quiet); else over(true); }); }); }; look();
};
/** one look for all who wait for one; what came while it was under way asks for the next */
let looking = false, anew = false; const round = () => { if (looking) { anew = true; return; } looking = true; anew = false; afterLook(() => { looking = false; if (anew) round(); if (playing) play(); serve(); }); };
const stale = () => now() - readTo > STALE_MS;

// ── plans and keys ──
let playing = null, playTimer = null, wantsSnapshot = false, again = 0;
/** the plan is looked at again in `ms`, behind what the program has printed by then */
const lookIn = (ms) => { clearTimeout(playTimer); playTimer = setTimeout(() => afterLook(play), ms); };
/** the plan ends where it is, by no row that differs: nobody can say what stands (`unread`), or there is no program any more that takes a key (`ended`, `not-written`) */
function breakOff(why) { const p = playing; playing = null; clearTimeout(playTimer); tell({ type: 'play', id: p.id, state: 'stopped', step: p.k + 1, why, wrote: p.wrote }); log(`plan ${p.id}: stopped at step ${p.k + 1} (${why}), ${p.wrote} writes`); }
/** a call came, or ended: the plan is looked at again, but behind what the program has printed by then (after a standstill of this one both lie there) */
const lookSoon = () => { if (playing) lookIn(0); };
/** a look at the plan, at every new screen and when a time is over. Of a program that prints without end nobody can say what stands: its plan stops, a while over its time; so does one whose looks are all old before they are over */
function play() {
  clearTimeout(playTimer); playTimer = null; if (!playing) return;
  if (!clear) { if (vain !== null && run() - vain > FLOOD_MS && W.overdue(playing, now() - FLOOD_MS)) breakOff('unread'); else lookIn(READ_MS); return; }
  if (stale() && !W.failed(playing, view(), held.size, readTo)) { if (again++ < 10) lookIn(0); else breakOff('unread'); return; }
  again = 0;
  while (playing) {
    const p = playing, v = W.look(p, view(), held.size, now(), readTo);
    if (v.write !== undefined) { if (!press(v.write)) { p.wrote--; breakOff(ended ? 'ended' : 'not-written'); return; } if (apart()) { p.due = Math.max(p.due, now() + apart()); } continue; }
    if (v.wait !== undefined) { lookIn(v.wait); return; }
    playing = null; const { end, ...more } = v, s = view(), last = Math.max(s.rows.length - 1, s.cursor.y), from = Math.max(0, last - STOOD_ROWS + 1);
    tell({ type: 'play', id: p.id, state: end, ...more, ...(end === 'stopped' ? { stood: { from, rows: s.rows.slice(from, last + 1), cursor: s.cursor, ...(v.y < from ? { row: s.rows[v.y] } : {}) } } : {}) });
    log(`plan ${p.id}: ${end}${end === 'stopped' ? ` at step ${v.step} (${v.why} ${v.at + 1})` : ''}, ${p.wrote} writes`);
  }
}

// ── the door for the program's calls: loopback, this start's token ──
const TOKEN = crypto.randomBytes(24).toString('base64url'), held = new Map(); let callNo = 0;
const mayCall = (req) => { const got = Buffer.from(String(req.headers.authorization || '')), want = Buffer.from(`Bearer ${TOKEN}`); return got.length === want.length && crypto.timingSafeEqual(got, want); };
const no = (res, status) => { try { res.writeHead(status, { connection: 'close' }); res.end(); } catch { } };
const refusals = {};   // counted by status: a door that is knocked at all day says it once, then every hundredth time
const refuse = (res, status, why) => { const k = refusals[status] = (refusals[status] || 0) + 1; if (k === 1 || k % 100 === 0) log(`a call is refused with ${status}: ${why} (${k})`); no(res, status); return k === 1 || k % 100 === 0; };
/** a call of the program itself that could not be taken: the hub hears that there was one */
const lost = (res, status, name, code, why) => { refuse(res, status, why); tell({ type: 'call-lost', name, code }); };
/** one held call ends, once: `body` is its reply, nothing = let go */
function endCall(id, by, body) {
  const c = held.get(id); if (!c) return false;
  held.delete(id); clearTimeout(c.timer); if (by !== 'program') try { c.res.writeHead(200, { 'content-type': 'application/json' }); c.res.end(body === undefined ? '' : JSON.stringify(body)); } catch { }
  tell({ type: 'call-end', id, by }); lookSoon(); return true;
}
const door = http.createServer((req, res) => {
  req.on('error', () => { }); res.on('error', () => { });
  if (!mayCall(req)) { req.resume(); return refuse(res, 401, 'not this start\'s token'); }
  const m = /^\/call\/([A-Za-z]{1,40})$/.exec(req.url); if (!m || req.method !== 'POST') { req.resume(); return refuse(res, 404, 'no such door'); }
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size <= BODY_MAX) chunks.push(c); else chunks.length = 0; });   // read to its end and not kept: who is cut off in the middle hears no answer
  req.on('end', () => {
    const name = m[1]; if (size > BODY_MAX) return lost(res, 413, name, 'too-big', 'a body too big'); let body = null; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { } if (!plain(body)) return lost(res, 400, name, 'no-json', 'a body that is no JSON');
    for (const [k, c] of [...held]) { const s = c.res.req.socket; if (s.readableEnded || s.destroyed) endCall(k, 'program'); }   // «close» comes some turns of the loop behind the end of a connection: a call that came in the same turn would stand before it
    const how = plain(CALLS[name]) ? CALLS[name] : {}, hold = Math.min(Number(how.hold) || 0, HOLD_MAX), id = ++callNo, at = Date.now();
    const kept = Array.isArray(how.keep) ? Object.fromEntries(how.keep.filter((k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(body, k)).map((k) => [k, body[k]])) : body;
    const left = hold || size <= FIELD_MAX ? [] : Object.keys(kept).filter((k) => JSON.stringify(kept[k]).length > FIELD_MAX); for (const k of left) delete kept[k];   // a file's whole text in a call nobody answers would push everything else out of the journal: it is named instead
    if (hold) { held.set(id, { res, name, body: kept, at, until: at + hold, timer: setTimeout(endCall, hold, id, 'time') }); res.on('close', () => { if (held.has(id)) endCall(id, 'program'); }); }
    tell({ type: 'call', id, name, body: kept, at, ...(hold ? { until: at + hold } : {}), ...(left.length ? { left } : {}) });
    if (hold) lookSoon(); else { res.writeHead(200, { 'content-type': 'application/json' }); res.end(''); }
  });
});
door.requestTimeout = 60000; door.headersTimeout = 30000; door.maxConnections = 2000;   // a long reply that comes at once makes a call for each of its lines, all together
door.on('drop', () => { if (refuse({ writeHead() { }, end() { } }, 'no answer', 'too many calls at the same time')) tell({ type: 'call-lost', name: '', code: 'too-many' }); });
door.on('error', (e) => { log(`the door for the calls: ${e.code || e.name}`); if (!child) process.exit(1); });   // once the program runs a call that could not be taken ends nothing

// ── the hub's frames ──
const facts = () => ({ version: W.PROTOCOL, caps: W.CAPS, size: { cols: W.COLS, rows: W.ROWS }, pid: child ? child.pid : 0, birth: meta.childStart || '', boot: meta.childBoot || '' });
const heldNow = () => { let left = 4 * MB; return [...held].map(([id, c]) => { left -= JSON.stringify(c.body).length; return { id, name: c.name, at: c.at, until: c.until, ...(left > 0 ? { body: c.body } : {}) }; }); };
const busy = (o) => (playing ? refused(o, 'playing', `the plan ${playing.id} is playing`) : ended ? refused(o, 'ended', 'the program has ended') : false);
const HANDS = {
  hello(o) { noLook(); for (const { name } of LINES) lineSaid.set(name, null); setImmediate(lookForLines); tell({ type: 'now', id: o.id, n, first: gone + 1, facts: facts(), held: heldNow(), playing: playing ? playing.id : null }); },   // `first` = from this number on nothing is missing
  snapshot() { if (unread) { wantsSnapshot = true; owed ||= now(); } else snapshot(); },   // who begins to look is owed a screen as one who looks is: behind a second the program waits until all is read. Owed no more once it is told, or once nobody looks
  away: noLook,
  play(o) { if (busy(o) !== false) return; playing = W.begin(o.id, o.steps, now()); again = 0; tell({ type: 'play', id: o.id, state: 'begun', steps: o.steps.length }); play(); },
  halt(o) { if (!playing || playing.id !== o.id) return refused(o, 'not-playing', 'this plan is not playing'); const p = playing; playing = null; clearTimeout(playTimer); return tell({ type: 'play', id: p.id, state: 'halted', step: p.k + 1, wrote: p.wrote }); },
  keys(o) { if (busy(o) !== false) return undefined; if (o.until !== undefined && Date.now() > o.until) return refused(o, 'too-late', 'nobody waits for these keys any more'); if (listening && !owed) draw(true); if (!standsStill(o.seen)) return refused(o, 'old-screen', 'the screen these keys were pressed on is gone'); if (!press(o.bytes)) return refused(o, 'not-written', 'the terminal did not take them'); return tell({ type: 'pressed', id: o.id, by: 'person', count: o.bytes.length }); },
  answer(o) { if (!endCall(o.call, 'answer', o.body)) refused(o, 'not-held', `the call ${o.call} is not held`); },
  'let-go'(o) { if (!endCall(o.call, 'let-go')) refused(o, 'not-held', `the call ${o.call} is not held`); },
  again(o) { let left = 4 * MB; const lines = ring.filter((l) => l.n >= o.from && l.n <= o.to).filter((l, i) => (left -= l.bytes) > 0 || !i).map((l) => l.text.trimEnd());   // the rest is asked for again; the first one always goes, however long
    say(`{"type":"again","id":"${o.id}","lines":[${lines.join(',')}]}\n`); },
  file(o) {
    const f = path.join(path.dirname(journalFile), o.name); let text = ''; if (!o.name.startsWith(`${path.basename(journalFile)}.ask-`)) { refused(o, 'no-file', 'this is no file of a frame'); return; }
    try { if (fs.statSync(f).size <= 2 * LINE_MAX) text = fs.readFileSync(f, 'utf8'); } catch (e) { log(`the file of a frame could not be read: ${e.code || e.name}`); } try { fs.unlinkSync(f); } catch { }
    if (!text) refused(o, 'no-file', 'the file of a frame could not be read'); else hear(text, true);
  },
};
const refused = (o, code, why) => tell({ type: 'refused', ...(o.id ? { id: o.id } : {}), ...(o.call ? { call: o.call } : {}), asked: o.type, code, why });
const inbox = [], LOOKS = new Set(['keys', 'play', 'snapshot']); let serveTimer = null, serveAt = Infinity;   // the hub's frames, each with the moment it came · those that look at the screen
function hear(l, first = false) { const r = W.readAsk(l); if (r.refused) { log(`a frame is refused: ${r.refused.code}`); tell({ type: 'refused', ...r.refused }); return; } const o = { ask: r.ask, at: now(), from: run() }; if (first) inbox.unshift(o); else inbox.push(o); serve(); }
/** it prints without a pause: every look finds more to read, and its last piece came just now */
const flows = () => vain !== null && run() - vain >= FLOW_MS && (unread > 0 || now() - came < STALE_MS);
/** in their order. One that looks at the screen waits until what the program had printed when it came is read: after a standstill of this program
 *  both lie there, and a key must meet the screen that stands, not the one before. Where the program prints without a pause (`flows`) nobody waits
 *  for its end: a key is judged by the age of its screen then. Whether it does only a look can say, so one is taken for the first of them also while
 *  something is unread: with nobody looking nothing else takes one, and who prints faster than this program reads leaves always something unread. Where every look is old before it is over, no key goes in after a second of them */
const wake = (ms) => { const at = now() + ms; if (serveTimer && serveAt <= at) return; clearTimeout(serveTimer); serveAt = at; serveTimer = setTimeout(() => { serveTimer = null; serveAt = Infinity; serve(); }, ms); };   // the nearest of what they wait for
function serve() {
  while (inbox.length) {
    const o = inbox[0], { ask, at } = o;
    if ((ask.type === 'keys' || ask.type === 'play') && apart()) { wake(apart()); return; }   // behind an Esc: they and all that follows them, in their order
    if (LOOKS.has(ask.type) && ask.now !== true && (!clear || readTo < at || stale()) && !flows()) {
      if (!clear || run() - o.from < READ_MS) { if (!unread || vain === null) round(); wake(50); return; }
      if (ask.type === 'keys') { inbox.shift(); refused(ask, 'old-screen', 'nobody could look at the screen in time'); continue; }
    }
    inbox.shift(); HANDS[ask.type](ask);
  }
}
let line = '', tooLong = false;
function onHub(text) {
  let from = 0;
  for (let at; (at = text.indexOf('\n', from)) >= 0; from = at + 1) {
    const l = (line + text.slice(from, at)).replace(/\r$/, ''), skip = tooLong || line.length + at - from > LINE_MAX; line = ''; tooLong = false;
    if (skip) tell({ type: 'refused', asked: '', code: 'too-long', why: 'a line too long' }); else if (l) hear(l);
  }
  line += text.slice(from); if (line.length > LINE_MAX) { line = ''; tooLong = true; }
}

// ── the start and the end ──
/** the last lines go out first, where somebody reads them; then it is over */
function leave(code, more, ms) { Object.assign(meta, more); lastRecord(); if (!JOURNAL.flush() && fs.existsSync(journalFile)) rewrite(); JOURNAL.close(); const end = now() + ms, go = () => { if (process.stdout.writableLength && now() < end) setTimeout(go, 10); else process.exit(code); }; if (ms) setTimeout(go, 50); else process.exit(code); }
function onChildEnd({ exitCode, signal }) {
  ended = true; const name = signal ? Object.keys(os.constants.signals).find((k) => os.constants.signals[k] === signal) || `SIG${signal}` : null, end = now() + 3000;
  Object.assign(meta, { childExitCode: exitCode ?? null, childExitSignal: name });
  const finish = () => {   // what it printed last is read before it is said that it ended
    if (unread && now() < end) return setTimeout(finish, 5);
    for (const id of [...held.keys()]) endCall(id, 'program');
    if (playing) { clear = true; readTo = now(); play(); } if (playing) breakOff('ended');   // (nothing comes any more: its last words may be the plan's)
    draw(true); const last = exitCode && !name ? view().rows.filter((r) => r.trim()).slice(-20).join('\n').slice(-2000) : ''; tell({ type: 'exit', code: exitCode ?? null, signal: name, ...(last ? { last } : {}) });   // (`last`: an end by an error of its own is explained by its last rows and by nothing else)
    flush(); log(`the program ended: code ${exitCode} signal ${name}`);
    return leave(exitCode || 0, {}, 1000);
  };
  finish();
}
for (const [sig, no2] of [['SIGHUP', 1], ['SIGINT', 2], ['SIGTERM', 15]]) process.on(sig, () => { log(`the wrapper received ${sig}`); leave(128 + no2, { wrapperSignal: sig, wrapperSignalAt: Date.now() }, 0); });   // the program gets the kernel's hangup when this terminal closes
process.on('uncaughtException', (e) => { log(`uncaught: ${whereOf(e)}`); });
process.on('SIGWINCH', () => { });       // whoever looks at the conversation has a window of another size: the program's stays

door.listen(0, '127.0.0.1', () => {
  const at = `http://127.0.0.1:${door.address().port}`;
  try {
    child = pty.spawn(command, args.map((a) => a.split('__VIBESPACE_DOOR__').join(at)), { name: 'xterm-256color', cols: W.COLS, rows: W.ROWS, cwd: process.cwd(), env: { ...process.env, VIBESPACE_INTERACTIVE_DOOR: at, VIBESPACE_INTERACTIVE_TOKEN: TOKEN }, encoding: null });
  } catch (e) { log(`the program could not be started: ${e.code || e.name}`); ended = true; tell({ type: 'exit', code: 127, signal: null, why: 'the program could not be started' }); flush(); leave(127, { childExitCode: 127 }, 1000); return; }
  meta.childPid = child.pid;
  { const b = birthOf(child.pid); meta.childStart = b ? b.start : ''; meta.childBoot = b ? b.boot : ''; if (b && b.unread) meta.childBirth = 'unread'; else delete meta.childBirth; }   // its child's birth, with the pid
  writeMeta();
  child.onData((d) => onBytes(Buffer.isBuffer(d) ? d : Buffer.from(d))); child.onExit(onChildEnd);
  tell({ type: 'facts', ...facts() });
  const { StringDecoder } = require('string_decoder'), decoder = new StringDecoder('utf8');
  process.stdin.on('data', (d) => onHub(decoder.write(d))); process.stdin.on('error', () => { });
});
