// THE WRAPPER OF THE PRODUCT IN THE TEST BENCH (row B-1c52: the third mode, Chat (interactive)): data/bin/interactive-wrapper.js holds the
// program's terminal and its calls, and what the bench hears comes over src/server/interactive-session.js, as the hub hears it. So every
// scene that plays on the bench's own terminal plays through the product too, and is held to the same recording.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { endRootedProcesses } from '../scratch.mjs';
const require = createRequire(import.meta.url), W = require('../../src/interactive-words.js'), HERE = path.dirname(fileURLToPath(import.meta.url));
/** a screen, or a change of one, as the wrapper says it: its number and the length of the rest in its head */
export const screenLine = (type, { n = 0, rev, ...more }) => { const rest = JSON.stringify(more).slice(1); return `{"type":"${type}","n":${n},"rev":${rev},"size":${rest.length},${rest}\r\n`; };
export const WRAPPER = path.join(HERE, '..', '..', 'data', 'bin', 'interactive-wrapper.js');

const same = (a, b) => a.rev === b.rev && a.paste === b.paste && a.cursor.x === b.cursor.x && a.cursor.y === b.cursor.y && a.rows.length === b.rows.length && a.rows.every((r, i) => r === b.rows[i]);
const whole = (f) => ({ rev: f.rev, rows: f.rows, cursor: f.cursor, paste: !!f.paste });

/** THE WRAPPER ALONE, WITH NO HUB AT ALL: it starts a program that only waits, nobody reads what it says, and its door answers these calls for whoever has its address and token. A scene hands it to the bench (`apart`) to learn how long
 *  a call takes where nothing of the bench stands in the way. `calls` = the start's data for them → { door, port, token, heard(a) = the calls in its journal: { t: on the bench's clock, …what was kept of each }, end } */
export async function apartDoor({ ROOT, BIN }, calls) {
  const dir = path.join(ROOT, 'apart'), journal = path.join(dir, 'wrapper.journal'), where = path.join(dir, 'door'); fs.mkdirSync(dir, { mode: 0o700 });
  const child = spawn(process.execPath, [WRAPPER, journal, path.join(dir, 'wrapper.json'), path.join(BIN, 'sh'), '-c', 'umask 077; printf "%s %s" "$1" "$VIBESPACE_INTERACTIVE_TOKEN" > "$2.new"; mv "$2.new" "$2"; exec sleep 900', 'sh', '__VIBESPACE_DOOR__', where], { cwd: dir, stdio: ['pipe', 'ignore', 'ignore'], env: { PATH: BIN + ':/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', VIBESPACE_INTERACTIVE_START: JSON.stringify({ calls }) } });
  const over = new Promise((r) => { child.on('exit', r); child.on('error', r); }); let gone = false; over.then(() => { gone = true; });
  const kill = () => { if (!gone) child.kill('SIGKILL'); }; process.once('exit', kill); over.then(() => process.off('exit', kill));   // however this process ends, it does not stay behind
  for (const end = Date.now() + 15000; !fs.existsSync(where);) { if (gone || Date.now() > end) { kill(); throw new Error('the wrapper that stands alone has no door'); } await new Promise((r) => setTimeout(r, 10)); }
  const [door, token] = fs.readFileSync(where, 'utf8').split(' '), lines = () => fs.readFileSync(journal, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); fs.unlinkSync(where);
  return { door, port: Number(new URL(door).port), token, heard: (a) => lines().filter((o) => o.type === 'call').map((o) => ({ t: o.at - (Date.now() - a.now()), ...o.body })), end: async () => { if (!gone) child.kill('SIGTERM'); await Promise.race([over, new Promise((r) => { setTimeout(r, 3000).unref(); })]); kill(); } };
}

/** → a `terminal` for openBench. `hold` = which calls wait for an answer, and how long; `calls` = the start's data for them, whole, in its place; `program` = a small script of the test in place of the stand-in, given the address of the door. `hub` = the maker of the hub's half (a red one breaks a rule of it), `wrapper` = another wrapper file,
 *  `more` = other data of the start (marks, apart)
 *  `trusting` = at rest is judged by the bytes alone, as before (a red control) · `behind` = the first words of the wrapper are read so many ms late, as where this process stood still while the program began
 *  `kept` = the path of dtach: it keeps the wrapper as in the product, and the hub can go (`cut`) and come back (`back`); `loses` = calls may be refused */
export function wrapped({ hub = require('../../src/server/interactive-session.js').create, wrapper = WRAPPER, program = null, hold = { PermissionRequest: 3600e3 }, calls = null, size = { cols: 100, rows: 30 }, kept = null, trusting = false, loses = false, behind = 0, more = {} } = {}) {
  return ({ W: world, FAKE, args, env, events, called, word, ended, say, fault }) => {
    const pty = require('node-pty'), journal = path.join(world.ROOT, 'wrapper.journal'), meta = path.join(world.ROOT, 'wrapper.json');
    const start = { calls: calls || Object.fromEntries(events.map((ev) => [ev, { hold: hold[ev] || 0 }])), words: [133, 7501], answers: [{ osc: 7501, ask: '?', say: '?' }], ...more };
    const argv = [process.execPath, wrapper, journal, meta, process.execPath, program || FAKE, ...(program ? ['__VIBESPACE_DOOR__'] : args)], sock = path.join(world.ROOT, 'data', 'sockets', 'one'); let proc = null, gone = false, first = null, greeted = false, late = behind ? [] : null;
    let shown = null, asked = false, counts = null, keysOut = 0, deaf = false, facts = null, last = Date.now(), lines = 0, half = 0, answers = 0; const open = new Map(), over = new Set(), told = [], heard = [], wrote = [];
    /** this hub's own end of it: the wrapper itself, or a client of dtach */
    function join([file, ...rest], more = {}) {
      const p = proc = pty.spawn(file, rest, { ...size, cwd: world.PROJ, env: { ...env, ...more }, name: 'xterm-256color' });
      p.onData((d) => { if (p !== proc) return; last = Date.now(); lines++; if (first) first(); if (late) { if (late.push(d) === 1) setTimeout(() => { const all = late; late = null; for (const x of all) session.feed(x); }, behind); return; } if (!deaf) session.feed(d); });
      p.onExit((e) => { if (p !== proc) return; proc = null; gone = true; if (!told.some((o) => o.type === 'exit')) say('WRAP', e); session.gone(); });
    }
    const page = { send(text) {
      const { frame } = JSON.parse(text); last = Date.now(); if (frame.type !== 'snapshot' && frame.type !== 'rows') return;
      if (frame.type === 'snapshot') { asked = false; counts = frame; shown = whole(frame); if (follower.shown && follower.shown.rev === frame.rev && !same(follower.shown, shown)) fault(`who follows the changes has another screen ${frame.rev} than the whole one`); return; }
      counts = null; const next = W.applyChange(shown, frame); if (next) shown = next; else ask();
    } };
    /** a second page: after its first whole screen it lives on the changes alone, and is held against every whole one the first page gets */
    const follower = { shown: null, wholes: 0, send(text) {
      const { frame } = JSON.parse(text); if (frame.type === 'snapshot') { this.shown = whole(frame); this.wholes++; }
      else if (frame.type === 'rows') { const next = W.applyChange(this.shown, frame); if (next) this.shown = next; else { fault(`a change is missing: ${this.shown && this.shown.rev}, then from ${frame.from} to ${frame.rev}`); this.shown = null; } }
    } };
    const looks = () => { shown = null; follower.shown = null; asked = true; counts = null; session.look(page); session.look(follower); };
    const T = {
      write: (s) => { session.keys(s).then((r) => { if (r.type !== 'pressed') fault(`keys were not taken: ${JSON.stringify(r)}`); }); },
      screen: () => { const rows = shown ? [...shown.rows] : []; while (rows.length && !rows[rows.length - 1].trim()) rows.pop(); return rows; },
      cursor: () => (shown ? { ...shown.cursor } : { x: 0, y: 0 }), shown: () => shown, follower,
      alive: () => !gone, unread: () => 0, last: () => last,
      // the wrapper says with each whole screen how much it has read and pressed: when the stand-in counts the same, this is its last screen
      // …and a call it has the answer to is heard here too, or its line is still on the way (a call prints nothing, so no byte says so)
      agrees: (s) => { if (keysOut || deaf || (!loses && !trusting && answers < (s.answered || 0))) return false; if (counts && counts.given === s.in && counts.read === s.out) return true; ask(); return false; },
      kill: (s) => { if (kept) endRootedProcesses(world.ROOT); else proc.kill(s); }, close: () => { },
      /** the hub goes, its client with it; what the wrapper says now is heard by nobody, and what the hub waited for is answered to nobody → up to which number it had heard */
      cut: () => { const p = proc, n = session.state().heard; proc = null; half++; keysOut = 0; p.kill('SIGKILL'); return n; }, sock,
      /** a new hub: it speaks when dtach has spoken (its terminal is raw from then on), never before */
      back: async (n) => { const spoke = new Promise((r) => { first = r; }); T.next(n); session.joined(); join([kept, '-a', sock, '-E', '-r', 'winch']); await spoke; first = null; session.hello(); },
      session: null, told, heard, wrote, journal, meta, open, facts: () => facts, lines: () => lines, calls: () => told.filter((o) => o.type === 'call'),
      /** as dtach does when no hub is attached: what the wrapper says is dropped */
      deaf: (on) => { deaf = on; },
      /** a hub that stands still: nothing is read, and what the wrapper says waits in its terminal */
      still: (on) => { if (on) proc.pause(); else proc.resume(); },
      looks: () => looks(), leaves: () => { session.leave(page); session.leave(follower); },
      resize: (cols, rows) => proc.resize(cols, rows), raw: (text) => proc.write(text), pid: () => proc.pid,
      next: (n, who = session.state().who) => { half++; keysOut = 0; T.session = session = make(n, who); looks(); },
      /** a new hub over the same wrapper; `n` = up to where the one before it had heard */
      again: (n = session.state().heard) => { T.next(n); session.joined(); session.hello(); },
    };
    const ask = () => { if (!asked && T.session) { asked = true; counts = null; session.look(page); } };
    // whoever presses, by the bench, a page's door or a plan: a screen from before it says nothing about what came after
    const counted = (s) => { const mine = half; for (const k of ['keys', 'play']) { const own = s[k]; s[k] = (...x) => { counts = null; keysOut++; return own(...x).finally(() => { if (mine === half) { keysOut--; counts = null; } }); }; } return s; };
    const make = (n, who = '') => { const mine = half; return counted(hub({ sessionId: 'made', journal, heard: n, who, write: (t) => { if (!proc || mine !== half) return false; wrote.push((/"type":"([\w-]+)"/.exec(t) || [])[1]); proc.write(t); return true; }, log: (l) => { heard.push(l); say('HUB', l); }, told: (o) => { if (mine === half) hear(o); } })); };
    function hear(o) {
      told.push(o); last = Date.now(); if (o.type === 'call' ? !o.until : o.type === 'call-end' && o.by !== 'program') answers++;   // the calls that have their answer: what was held once it ended, unless the program itself closed it. (The first one too, which goes by a command: left out of the count, it was over for the stand-in while its line lay unread here, and the picture of a start stood in front of it. First try of a hosted run, 12-30)
      if (o.type === 'facts') { facts = o; if (!asked || !greeted) looks(); if (!greeted) { greeted = true; session.hello(); } }   // the hub greets whoever speaks first, as in the product. (Whoever asked whether all is at rest may have asked for a screen before this line was read: then nobody greeted, and a scene that counts the answers waited for one that could not come. First try of a hosted run, 12-28. Nor did the second page look then, for a whole run: three were counted where four look, and nothing was held against the changes. 12-30)
      else if (o.type === 'now') facts = o.facts;
      else if (o.type === 'word') word(o.osc, o.text);
      else if (o.type === 'call') {
        const was = open.get(o.id); if (was && was.open) { was.hands.old = true; was.letGo(); }   // a new hub is told again of a call that stands: it hears it as one of its own, and the one the hub before it had is put away, nobody answered
        const hands = { answer: (j) => { if (o.until && !over.has(o.id) && !hands.old) session.answer(o.id, j); }, refuse: () => fault('the wrapper refuses no call'), broken: () => fault('the wrapper breaks no call off') }, c = called(o.name, o.body, hands); c.hands = hands; open.set(o.id, c);
      }
      else if (o.type === 'call-end') { const c = open.get(o.id); open.delete(o.id); over.add(o.id); if (c && o.by === 'program') c.closed(); else if (c && c.open) c.letGo(); }   // (answered by somebody else than the scene, or its time was over: it is none that waits)
      else if (o.type === 'call-lost') { if (!loses) fault(`a call is lost: ${o.name} ${o.code}`); }
      else if (o.type === 'missing') { if (!loses) fault(`lines of the wrapper are lost: ${o.from} to ${o.to}`); }
      else if (o.type === 'exit') ended({ exitCode: o.code, signal: o.signal ? 1 : 0 });
    }
    let session = T.session = make(0); session.joined();
    if (kept) fs.mkdirSync(path.dirname(sock), { recursive: true }); join(kept ? [kept, '-c', sock, '-E', '-r', 'none', ...argv] : argv, { VIBESPACE_INTERACTIVE_START: JSON.stringify(start) });
    return T;
  };
}
