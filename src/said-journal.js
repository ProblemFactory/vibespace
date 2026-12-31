'use strict';
// THE SAID JOURNAL (row B-cd4b's last part, the wrapper's hold — 主开发 r1132): WHAT A WRAPPER HAS SAID IS ON DISK BEFORE IT CAN BE
// LOST TO A RESTART. A chat wrapper keeps its history ring in memory and rewrites its history file WHOLE (tmp + rename) on a timer —
// the claude wrapper 2 s, the codex wrapper 1 s, 250 ms while a person's CLI follows. A dtach master drops what it reads while no hub
// is attached, and a restarting hub reads that file (src/server/boot-restore.js: the registration's read, then each attach's
// catch-up): a line said with no hub attached and not yet written when its survivor's catch-up read the file was LOST to the
// restored conversation — a permission ask among them (no card, the agent waiting on an answer nobody can give). A kill of the
// wrapper beat the timer the same way for every line said in its last seconds.
// THE CURE: between two whole rewrites every line the wrapper SAYS is APPENDED to the file first — `add` as it joins the ring,
// `flush` once per input (ONE write: a chunk of the CLI's output, a chunk of stdin) BEFORE the lines go out on stdout. The whole
// rewrite (the ring's trim, a held copy's edit) stays on its timer, now and then (below), and REPLACES the file:
// `rewritten()` after its rename forgets the descriptor (it names the file the rename replaced) and the lines that rewrite carried.
// Never an append onto a previous life's file: until the wrapper's first whole rewrite, a flush asks for that rewrite instead
// (`rewrite`). A failed append is SAID (the wrapper's log) and the timer stays the fallback: nothing here throws. Its follow (主开发
// r1236): AFTER A FAILURE NOTHING IS APPENDED until a whole rewrite has succeeded — a write that threw after a partial write left half a
// record, and the next append would merge two records into one line no reader parses; each failure EPISODE (a failure after a
// recovery) is said again. THE APPEND BUDGET: past APPEND_BUDGET bytes appended since the last whole rewrite (the rewrite keeps
// failing while small appends still land: a nearly full disk) nothing more is appended, and that is said — the file the hub's
// registration reads whole stays bounded.
// WHERE IT STANDS, NOTHING IS WRITTEN WHOLE (row B-f955, 主开发 r18792 / r18805): the timer wrote the whole ring anew, half a megabyte and
// more, every second or two of a chat that works, though each line stood in the file already; no reader needs the ring's own form (the
// restore, its catch-up and its fence, an end's tail and a person's CLI all go by lines and places). So `stands()` keeps the timer still:
// the whole file is written once REWRITE_AFTER bytes stand behind it (the ring's trim), at an orderly end, where an append failed, and
// where the wrapper changed a line of its ring in its place.
// AT A TURN'S END THE FILE IS LET GO (主开发 r18963): the timer's whole write also closed the file and opened it by its name each second. On a
// network folder a close is what brings the lines to the server, and a file that was taken away under a living wrapper was made again.
// `rest()` closes it (no sync), and until a turn runs each append opens it by its name and closes it again. An open asks whether it is the
// file that the append before it wrote; where it is not, or is none, the whole file is written.
// THE FENCE (the restore's last gap — src/server/session-stdout.js): `_fence` is the one record a wrapper says ONLY when a hub asks
// for it (`webui_fence`, written once its attach is connected). It is in the file AT ITS PLACE before it is said, so the restore
// reads exactly what was said between its catch-up and its connect (dtach dropped it) and nothing the live stream also brings.
// SHARED: required by data/bin/chat-wrapper.js, data/bin/codex-chat-wrapper.js, data/bin/acp-wrapper.js and data/bin/agy-wrapper.js
// (guarded: a tree without it keeps the timer alone), and by the hub (the fence's words). Node builtins only.
const FS = require('fs');
const { closeWritten } = require('./fd-close.js');

const APPEND_BUDGET = 4 * 1024 * 1024;   // bytes appended since the last whole rewrite, at most (the follow r1236)
const REWRITE_AFTER = 256 * 1024;   // …and from here on the timer writes the whole file again: it holds the ring and at most this much more
const BEHIND = FS.constants.O_WRONLY | FS.constants.O_APPEND;   // an append makes no file: only a whole rewrite does
const FENCE_TYPE = '_fence';
const FENCE_VERSION = 1;   // a wrapper's sidecar adverts `caps.fence` = this: the hub asks a fence of no other
/** the fence record a wrapper says for a hub's ask (its id bounded: an ask's id is the hub's own random word) */
function fenceLine(id) { return JSON.stringify({ type: FENCE_TYPE, id: String(id == null ? '' : id).slice(0, 64) }); }
/** the hub's ask of a fence (a stdin frame; never forwarded to a CLI) */
function fenceAsk(id) { return JSON.stringify({ type: 'webui_fence', id: String(id == null ? '' : id).slice(0, 64), letters: true }); }   // `letters` (row B-f955): this hub reads the letters of a text that is being written; one that does not say it gets none (data/bin/chat-wrapper.js)
/** B-54e3 (主开发 r15182, r15257): THE FENCE OF AN ACP OR ANTIGRAVITY WRAPPER FROM BEFORE THE JOURNAL that still runs. It says no `_fence`, but it states
 *  its queue when asked (`caps.queueResync`), and that statement is a record of its ring like any other: a file of it that holds the statement
 *  holds every line said before it — by the wrapper's own order, never by a clock. The ask (a stdin frame): */
const ANSWER_ASK = JSON.stringify({ type: 'queue-resync' });
/** …and the first statement among the WHOLE lines heard since the connect (PURE) → { at, line } | null. One the hub had read from the file already
 *  (`fed`, the accepted window) was said before the connect: it stands before the gap, not behind it */
function answerIn(text, fed = '') {
  const s = String(text || '');
  for (let at = 0, nl = s.indexOf('\n'); nl >= 0; at = nl + 1, nl = s.indexOf('\n', at)) {
    const l = s.slice(at, nl).replace(/\r$/, '');
    if (l[0] !== '{' || !l.includes('"queue_changed"')) continue;
    try { const o = JSON.parse(l); if (o && o.type === 'acp' && o.kind === 'queue_changed' && !`\n${fed}`.includes(`\n${l}\n`)) return { at, line: l }; } catch { }
  }
  return null;
}

function create({ file, rewrite = null, say = () => { }, fs = FS, budget = APPEND_BUDGET } = {}) {   // fs: a leg's own (open / write only; a close is fd-close's)
  let fd = null, pending = '', armed = false, armTried = false, failedSaid = false, since = 0, overSaid = false;
  let mine = null, goneSaid = false, runs = null, ends = false;   // mine: which file it appends to (its number on the disk) · runs: since a turn's end, whether one runs again (`rest`) · ends: that turn's last lines are still to come
  const where = 'the said journal';
  const tell = (line) => { try { say(line); } catch { /* a sink that throws says nothing more */ } };
  const fail = (e) => {   // the episode: closed, DISARMED until a whole rewrite succeeds (a torn record is never appended to)
    fd = closeWritten(fd, where, say); armed = false;
    if (!failedSaid) { failedSaid = true; tell(`${where} could not append to the history file (${(e && e.code) || (e && e.message) || e}) — nothing more is appended until a whole rewrite succeeds; the timer's rewrite carries every line`); }
  };
  /** the whole file, now: the ring holds what was pending. Where it is refused the timer's rewrite carries it */
  const whole = () => { if (typeof rewrite === 'function') { try { rewrite(); } catch (e) { fail(e); } } if (!armed) pending = ''; return armed; };
  /** let go between turns; a close that fails is a failed append (on a network folder that is where a write that did not land is told): the whole file */
  const letGo = () => { let bad = false; fd = closeWritten(fd, where, (l) => { bad = true; tell(l); }); if (bad) { armed = false; whole(); } };
  return {
    /** a line the wrapper is about to SAY joined its ring: it goes to the file at the next flush */
    add(text) { if (file && text) pending += text; },
    /** before the lines go out: ONE append of what joined since the last flush → true when it is on disk */
    flush() {
      if (!pending) return true;
      if (!armed) {   // the file may still be a previous life's: the first flush makes it the ring (a whole rewrite)
        if (!armTried) { armTried = true; return whole(); }
        pending = '';   // the ring holds them: the timer's rewrite carries them
        return false;
      }
      const b = Buffer.from(pending, 'utf8'); pending = '';
      if (since + b.length > budget) {   // the budget: the whole rewrite has not succeeded for this many bytes — stop, said
        fd = closeWritten(fd, where, say); armed = false;
        if (!overSaid) { overSaid = true; tell(`${where}: a write of ${b.length} bytes would pass its bound (${budget} bytes since the last whole rewrite; ${since} appended) — nothing more is appended until a whole rewrite succeeds`); }
        return false;
      }
      try {
        if (fd === null) {
          let here = null;
          try { fd = fs.openSync(file, BEHIND); const s = FS.fstatSync(fd); here = `${s.dev}:${s.ino}`; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
          if (here === null || (mine !== null && here !== mine)) {   // taken away, or another file under its name: a line behind it would stand alone
            fd = closeWritten(fd, where, say); armed = false;
            if (!goneSaid) { goneSaid = true; tell(`${where}: the history file was taken away or replaced`); }
            return whole();
          }
          mine = here;
        }
        let off = 0;
        while (off < b.length) off += fs.writeSync(fd, b, off, b.length - off);   // O_APPEND: at the end the last rewrite left
        since += b.length;
        if (runs) { const on = !ends && runs(); ends = false; if (on) runs = null; else letGo(); }
        return armed;
      } catch (e) { fail(e); return false; }
    },
    /** every line that was added is in the file, or goes there with the next flush, and little stands behind the last whole one: no whole rewrite is due */
    stands() { return armed && since + pending.length < REWRITE_AFTER; },
    /** the wrapper's whole rewrite RENAMED its ring over the file: the descriptor names the replaced file — forgotten; armed, its
     *  budget and its episodes begun again */
    rewritten() { pending = ''; armed = true; since = 0; failedSaid = false; overSaid = false; mine = null; fd = closeWritten(fd, where, say); },
    /** A TURN HAS ENDED: the file is let go, behind what is pending. `turnRuns` is asked at each later append: until it says yes, each lets go again */
    rest(turnRuns) { runs = turnRuns; ends = !!pending; if (!ends && fd !== null) letGo(); },
    /** the wrapper ends (its last whole rewrite done or not): the descriptor closed once */
    close() { fd = closeWritten(fd, where, say); },
    get armed() { return armed; },
  };
}

// THE RESTORE'S LAST GAP (PURE — the hub's half, src/server/session-stdout.js): `cu` = what the survivor's file holds past the
// catch-up's read (boot-restore restoreCatchUp: {text, drop} | null | {skipped}), `line` = this fence's record, `live` = what the live
// stream brought between the attach's connect and the fence. Every said line is in the file before it is said, and the fence is in it
// at its place: the file's lines before the fence are what was said since the catch-up — the live stream's own lines are their END
// (matched from the end: \r\n read as \n, dtach's clear preamble and the wrapper's transport records left out — they are never in the
// file; a first line the connect tore is the end of its file line). What comes before that end is what dtach DROPPED → { lost, drop }
// (feed `lost` before `live`; `drop` = the catch-up's partial last line the hub already holds), or { skipped: why } — fed nothing.
const DTACH_CLEAR = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;
const isTransport = (l) => { if (l[0] !== '{') return false; try { const o = JSON.parse(l); return !!o && typeof o.type === 'string' && o.type[0] === '_'; } catch { return false; } };
const isRecord = (l) => { try { const o = JSON.parse(l); return !!o && typeof o === 'object'; } catch { return false; } };
const FEW = 8;   // letters: an end no longer than this is no line's own (fenceGap)
const TRANSPORT_HEAD = /^\{"type":"_/;   // the same said cheaply, over a whole ring: these records are written by JSON.stringify, their type first
/** the said lines of a text the hub read from the file: an earlier hub's fence that still stands in it is none (it is no live line either) */
const saidLines = (text) => String(text || '').split('\n').filter((l) => l && !TRANSPORT_HEAD.test(l));
function fenceGap(cu, line, live, fed = '') {
  if (!cu) return { skipped: 'the fence is not in the file (nothing written past the catch-up)' };
  if (cu.skipped) return { skipped: cu.skipped };
  const text = String(cu.text || ''), at = text.indexOf(line + '\n');
  if (at < 0) return { skipped: 'the fence is not in the file past the catch-up' };
  const fileText = text.slice(0, at);
  const F = fileText ? fileText.replace(/\n$/, '').split('\n') : [];
  const L = String(live || '').replace(/\r\n/g, '\n').replace(DTACH_CLEAR, '').split('\n').filter((l, i, a) => !(i === a.length - 1 && l === '')).filter((l) => l && !isTransport(l));
  const match = (LL) => {
    let j = F.length, head = '', last = -1;
    for (let i = LL.length - 1; i >= 0; i--) {
      let q = j - 1;
      while (q >= 0 && !(F[q] === LL[i] || (i === 0 && q === j - 1 && F[q].endsWith(LL[i])))) q--;   // (an end alone is looked for in the line right in front, never over lines: `"}` ends nearly every one)
      if (q < 0) return { miss: LL[i].length };
      if (i === 0 && F[q] !== LL[i]) head = F[q].slice(0, F[q].length - LL[i].length);   // the connect tore it: its head was dropped
      if (i === LL.length - 1) last = q;   // B-5a4d (r5965 (3)): the stream's LAST line's place — the file's lines after it are `rest`
      j = q;
    }
    return { lost: F.slice(0, j).map((l) => l + '\n').join('') + head, rest: last < 0 ? '' : F.slice(last + 1).map((l) => l + '\n').join('') };
  };
  let m = match(L), twice = 0;
  if (m.miss !== undefined && fed) {
    // THE ACCEPTED WINDOW (r1266): a line appended just before the catch-up's read and read off the pty only after the connect — the
    // catch-up fed it and the live stream brought it again (drawn twice). Its place is BEFORE the catch-up's end: the live stream's
    // first lines that are the fed text's LAST lines are set aside, and the rest is matched as above
    const FD = saidLines(fed);
    for (let t = Math.min(L.length, FD.length); t > 0 && !twice; t--) {
      let same = true;
      for (let i = 0; i < t && same; i++) { const l = FD[FD.length - t + i]; same = l === L[i] || (i === 0 && (t > 1 || L[0].length > FEW) && l.endsWith(L[0])); }   // (FEW, 主开发 r19143: nearly every line ends in `"}`; so short an end alone says nothing of whose it is)
      if (same) { const m2 = match(L.slice(t)); if (m2.miss === undefined) { m = m2; twice = t; } }
    }
  }
  // …or its first line, no whole record, is the end of one that is in no file: a transport's, letters of a text that is being written (row B-f955, some ten a second), torn by the connect. (It may begin with a brace: a text holds code.) Every SAID line is in the file, so what matches none of them is none:
  // the rest is read as if it had not come, and `torn` tells the caller to feed it to nobody (dropSaid, one line)
  if (m.miss !== undefined && L.length && !isRecord(L[0]) && (L.length < 2 || L[1][0] === '{')) { const r = fenceGap(cu, line, L.slice(1).map((l) => l + '\n').join(''), fed); if (!r.skipped) return { ...r, torn: true }; }
  if (m.miss !== undefined) return { skipped: `a line the live stream brought is not in the file (${m.miss} bytes)` };
  return { lost: m.lost, rest: m.rest || '', drop: cu.drop || '', twice };   // rest (r5965 (3)): what the file holds after the stream's last line
}

/** B-54e3 (主开发 r15182): WHAT THE STREAM BROUGHT SINCE THE CONNECT (PURE) — the held text with nothing of the connect itself in it: dtach's
 *  clear preamble and all before it go (a write made before dtach's client is raw is echoed by the terminal: no line of the survivor), and the
 *  replacement marks an edge inside a character of several bytes left at its head. Fed as it came, the preamble stood BETWEEN the head the file
 *  gives back and the tail of a line the connect tore: that line never parsed, and nothing said so. No record holds a raw ESC (JSON). */
const CONNECT = '\x1b[H\x1b[J';
function sinceConnect(live) {
  const s = String(live || ''), k = s.indexOf(CONNECT);
  return (k < 0 ? s : s.slice(k + CONNECT.length)).replace(/^[\uFFFD]+/, '');
}

/** B-54e3: WHAT dtach's OWN CLIENT PRINTS AS IT ENDS (PURE) — on every exit, after the survivor's last byte, its goodbye («[EOF - dtach
 *  terminating]» and the like, the cursor sent to the last row before it and shown again after). Read as lines of the survivor they were in no
 *  file, so an exit before the fence never closed its gap. No record holds a raw ESC. → [the survivor's text, the goodbye] */
const GOODBYE = '\x1b[999H';
function splitGoodbye(live) { const s = String(live || ''), k = s.lastIndexOf(GOODBYE); return k < 0 ? [s, ''] : [s.slice(0, k), s.slice(k)]; }

/** B-54e3: THE ACCEPTED WINDOW's LINES THE STREAM'S CONSUMER HAS NOT MET (PURE) — fenceGap's `twice` is `n`: the last `n` said lines of what the
 *  hub had read (`fed`). The catch-up's text (`met`, the last of them) was fed to the consumer; what only the registration had read was not, and a
 *  turn's end among those would leave the conversation reading as working. → those alone, in their order, whole as the file holds them ('' where
 *  the catch-up held all n): a line met twice ACTS twice — a message handed back was kept twice for its conversation (主开发 r15257). They
 *  meet the consumer after lines said later, so a record that only tells a STATE one of those has told since is left out (an older turn's end
 *  would be the last word); a `session` record names the conversation too: where its mode alone was told since, it goes in without it, and
 *  without what it says beside it (the mode of the turn that ran, the one its program named) */
const STATE_OF = new Map([['prompt_start', 'turn'], ['prompt_end', 'turn'], ['queue_changed', 'queue'], ['session', 'conversation'], ['config', 'mode']]);
const LABELS = new Set(['agent_message_chunk', 'agent_thought_chunk', 'tool_call']);   // the updates that say what the agent is doing now
const stateOf = (r) => {
  if (!r || r.type !== 'acp') return null;
  if (r.kind !== 'update') return STATE_OF.get(r.kind) || null;
  const u = r.update && r.update.sessionUpdate;
  return u === 'plan' ? 'plan' : LABELS.has(u) ? 'label' : null;
};
function unmetSaid(fed, n, met = '') {
  const F = saidLines(fed), M = saidLines(met), told = new Set(), rec = (l) => { try { return JSON.parse(l); } catch { return null; } };
  if (!(n > M.length)) return '';
  for (const r of M.map(rec)) {
    const w = stateOf(r);
    if (w) told.add(w);
    if (w === 'turn') told.add('label');
    if (w === 'conversation' && typeof r.mode === 'string') told.add('mode');
  }
  return F.slice(-n, F.length - M.length).map((l) => {
    const r = told.size ? rec(l) : null, w = stateOf(r);
    if (w && told.has(w)) return '';
    return (w === 'conversation' && told.has('mode') ? JSON.stringify({ ...r, mode: undefined, modeRuns: undefined, modeNamed: undefined }) : l) + '\n';
  }).join('');
}

/** B-54e3 (主开发 r15182): THE LIVE TEXT WITHOUT ITS FIRST `n` SAID LINES (PURE) — fenceGap's `twice`: the catch-up fed exactly these, so for a
 *  ring that is the conversation's ONLY record (session-stdout: a store that keeps a head) they are left out — an ACP stream is made of
 *  deltas, and a line held twice is drawn twice, kept twice in the head and met twice by the next life's identity read. Counted as fenceGap
 *  counts them: dtach's clear preamble, empty lines and the wrapper's transport records are not said lines (those records stay). */
function dropSaid(live, n) {
  const s = String(live || '').replace(DTACH_CLEAR, '');
  let at = 0, kept = '', left = n > 0 ? n : 0;
  while (left > 0 && at < s.length) {
    const nl = s.indexOf('\n', at), end = nl < 0 ? s.length : nl + 1, l = s.slice(at, nl < 0 ? end : nl).replace(/\r$/, '');
    if (l && !isTransport(l)) left--; else kept += s.slice(at, end);
    at = end;
  }
  return kept + s.slice(at);
}

// B-5a4d (lane bl-keys-misc, 主开发 r5852 (1)): A TORN FRAGMENT NEVER REACHES THE RING (PURE). A daemon pipe attached at its file's END can
// start INSIDE a line the restore's read already holds WHOLE (its write to the stream still running at the attach). The live text's first
// line is then a TAIL of the ring's last whole line: it is dropped. A first line that IS that whole line (said twice), or anything else, is
// kept. r5965 (1): an attach whose edge falls INSIDE a character of several bytes (ordinary for Chinese or Japanese text) decodes that
// character's last bytes as replacement marks (U+FFFD, the stream's one decoder): they are stripped before the test. → the live text to feed
function dropTornHead(live, ring) {
  const s = String(live || ''), nl = s.indexOf('\n');
  if (nl <= 0) return s;
  const first = s.slice(0, nl).replace(/\r$/, '').replace(/^\uFFFD+/, ''), r = String(ring || '').replace(/\n$/, ''), last = r.slice(r.lastIndexOf('\n') + 1);
  return !!first && first !== last && last.length > first.length && last.endsWith(first) ? s.slice(nl + 1) : s;
}
// r5852 (2): THE GAP AT AN EXIT BEFORE THE FENCE (PURE). The survivor said its last lines and exited inside the window, so its fence is never
// answered. `cu` = its file past the catch-up's end, read ONCE more after the exit. Its WHOLE lines are what it said since the catch-up, and
// the live stream's own lines are their END: fenceGap's own match, with a mark in the fence's place. → as fenceGap
// B-5a4d (主开发 r6030): A PIPE's END MARK IS A WHOLE LINE OF THE DAEMON's OWN SHAPE (PURE) — `{"type":"_remote_exit",…}`, parsed, its
// top-level type that one; never a part of a longer line (a conversation that quotes it, a tool's input that holds it). `text` = whole lines
// only (the caller carries a partial last line). → whether one of them is the mark
function endMarkIn(text) {
  for (const raw of String(text || '').split('\n')) {
    const l = raw.replace(/\r$/, '');
    if (l[0] !== '{' || !l.includes('_remote_exit')) continue;
    try { const o = JSON.parse(l); if (o && typeof o === 'object' && o.type === '_remote_exit') return true; } catch { }
  }
  return false;
}
const EXIT_MARK = '\u0000vs-exit-mark';
function exitGap(cu, live, fed = '') {
  if (cu && cu.skipped) return { skipped: cu.skipped };
  // no answer: nothing was written past the read — what came live, if anything, is the accepted window's (B-54e3: it read as a file unread)
  const text = String((cu && cu.text) || ''), whole = text.slice(0, text.lastIndexOf('\n') + 1);
  return fenceGap({ ...cu, text: whole + EXIT_MARK + '\n' }, EXIT_MARK, live, fed);
}

// THE PIECES OF AN ANSWER ARE JOINED (row B-f955, 主开发 r18792 / r18805). A program writes its answer in up to a hundred pieces a second, and each was a line of its own, in the file and to the hub, whose one thread reads
// them for every conversation that writes. The first goes at once; what comes in the PIECE_MS behind it is held and goes as ONE line of the same form, with more letters. Nothing else may stand before a held piece that was
// said before it: the wrapper asks `now()` in front of every other line, and where it ends. And a held piece keeps the TIME at which its last
// letters came: the line that sends it took its own time before, and Codex's history is ordered by time, the place in the file counts for equal
// ones alone (mergeCodexRecords). Written with the time at which it goes out, the end of an answer stood behind the whole answer and began a second card.
const PIECE_MS = 100;
const PIECES_MOST = 64 * 1024;   // …or that many letters: a command that pours out its output stays many lines, of which the ring can let go one by one
/** `write(record)` puts one line down and says it · `add(key, text, make)`: a piece of the text `key`, `make(text, at)` its line, `at` = `clock()` when its last letters came · `alone`: a piece of another text sends what is held first (where the order between two texts says
 *  something: ACP, whose thought closes the text before it) */
function createPieces({ write, ms = PIECE_MS, alone = false, clock = Date.now } = {}) {
  const held = new Map(); let t = null;
  const now = () => { if (!held.size) return; const all = [...held.values()]; held.clear(); for (const h of all) write(h.make(h.text, h.at)); };
  const wait = () => { t = setTimeout(() => { t = null; if (held.size) { now(); wait(); } }, ms); };
  return {
    now,
    add(key, text, make) {
      if (alone && held.size && !held.has(key)) now();
      const h = held.get(key), at = clock();
      if (h) { h.text += text; h.at = at; if (h.text.length >= PIECES_MOST) now(); } else if (t) held.set(key, { text, make, at }); else { write(make(text, at)); wait(); }
    },
  };
}

// EVERY LINE HAS A NUMBER, AND WHAT THE RING LETS GO STANDS IN A FILE (row B-333c; 主开发 r19475, r19478 ⇒ kb-file-structure «A LINE HAS A NUMBER»).
// An ACP agent's words and an Antigravity's stand in no file that VibeSpace reads but the wrapper's own: its ring, written to its file, 800 000
// characters of it. What fell out of the ring while no hub listened, or before the hub had it on its own disk, was nowhere, and nobody could say
// so: whether something is missing was told by comparing bytes.
// THE FORMAT, AND IT NEVER CHANGES: a wrapper keeps its code for as long as its conversation runs, weeks, beside older hubs and newer ones.
//   · each record this wrapper says carries, as its last field, `"n":"<run>.<N>"`: the run is drawn once for the process, N counts its records from
//     1 in the order they are said. The fence and the acknowledgements are no records and have none. It is the same line in the ring, the file, the
//     stream and the hub's kept head, so whoever holds a line knows which one it is, and a hole or a line that came twice needs no compare.
//     THE NAME `n` AT THE TOP OF A RECORD IS TAKEN, for every kind there will ever be: `put` lays it behind whatever stands there. The run stands in the side file too.
//   · the lines that leave the ring go to `<its file, .over for .buf>` first, in their order: that file, an older one `.over.1`, and the ring's are the
//     whole run. 0600; past OVER_ROTATE it is moved to `.over.1`, once. WHAT IS KEPT IS NEVER LET GO (主开发 r19514): when the second is full too, 64 MiB of one run, nothing
//     more is kept than what stands before the line that says so in the chat (`gone('full')`, once; `ends()` behind it); so it is where a disk took nothing until lines had to go (`gone('refused')`). A HUB THAT HAS THE LINES OF THE OLDER FILE MAY TAKE IT AWAY, never the other one, and never puts it back: the wrapper looks whether it still stands before it calls itself full. In these files the numbers MAY GO BACK, and half a line may stand: a portion whose
//     write broke off is written again from its first line. Its last copy is the whole one; a reader passes over what it has and what does not parse.
// THE RING is cut from RING_MOST down to RING_KEEPS, so that a cut is one write for a hundred thousand characters, and no reader finds less than the
// 800 000 it counts on (src/server/journal-head.js WRAPPER_FILE). The last line never leaves it, however long it is. Where that write is refused (a full disk) the ring keeps the lines and tries again a
// portion later; past RING_HELD they go all the same, and the numbers say how many. Behind a write that broke off the next one begins on a new line.
// Claude's and Codex's wrappers have none of this: their lines are the programs' own, named by them, and kept in the programs' own files.
const RING_KEEPS = 800000, RING_MOST = 900000, RING_HELD = 4 * 1024 * 1024, OVER_ROTATE = 32 * 1024 * 1024;
const RUN_SIGNS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const newRun = () => [...require('crypto').randomBytes(8)].map((b) => RUN_SIGNS[b % RUN_SIGNS.length]).join('');
const NUMBERED = /,"n":"([a-z0-9]{8})\.([1-9]\d{0,14})"\}$/;
/** the number of a line as it is written → { run, n } | null (an older wrapper's, the hub's own, no record) */
function numberIn(line) { const m = NUMBERED.exec(line); return m ? { run: m[1], n: Number(m[2]) } : null; }
/** …and of a parsed record */
function numberOf(rec) { const m = rec && typeof rec.n === 'string' ? /^([a-z0-9]{8})\.([1-9]\d{0,14})$/.exec(rec.n) : null; return m ? { run: m[1], n: Number(m[2]) } : null; }
const overOf = (file) => `${String(file).replace(/\.buf$/, '')}.over`;
function createNumbers({ file, say = () => { }, fs = FS, run = newRun(), keeps = RING_KEEPS, most = RING_MOST, held = RING_HELD, rotate = OVER_ROTATE, gone = () => { } } = {}) {
  const over = file ? overOf(file) : null, where = 'the lines that left the ring';
  let n = 0, size = 0, torn = false, refused = false, moved = false, full = false, until = 0, from = most;   // from: how long the ring is when it is cut next · moved: the older file stands · until: the last line that is kept of a run that is full
  const told = new Set(), goes = (why) => { if (told.has(why)) return; told.add(why); try { gone(why); } catch { /* as a sink */ } };
  const tell = (line) => { try { say(line); } catch { /* a sink that throws says nothing more */ } };
  if (over) for (const f of [over, `${over}.1`]) { try { fs.unlinkSync(f); } catch { /* none there: a file under this name is an earlier life's, and none of this run */ } }
  /** the number of the first line among these that has one (a fence has none) */
  const firstOf = (text) => { for (let at = 0; at < text.length;) { const e = text.indexOf('\n', at), end = e < 0 ? text.length : e, m = numberIn(text.slice(at, end)); if (m) return m.n; at = end + 1; } return Infinity; };
  /** these whole lines, on the disk → false: refused */
  const keep = (text) => {
    if (!over) return false;
    if (full && firstOf(text) > until) return true;   // nothing more is kept of this run: they go, and that was said
    let fd = null;
    try {
      const b = Buffer.from((torn ? '\n' : '') + text, 'utf8');
      if (!full && size > 0 && size + b.length > rotate) {
        let older = moved; try { fs.statSync(`${over}.1`); older = true; } catch (e) { if (e && e.code === 'ENOENT') older = false; }   // a hub that has the lines of the older file may have taken it away: there is room again. LOOKED AT BEFORE EVERY MOVE: a folder that is away for a moment says the same word, and both files are there again when it is back. Any other fault: what memory says
        if (older || size + b.length > 2 * rotate) { full = true; until = n; tell(`${where}: ${Math.round((2 * rotate) / 1048576)} MiB of this run are kept, and no more`); goes('full'); }   // (what the ring holds now goes the same way as it leaves, and then nothing: one ring's length past the bound)
        else try { fs.renameSync(over, `${over}.1`); size = 0; moved = true; } catch (e) { if (e && e.code === 'ENOENT') size = 0; }   // taken away: a new one begins. Refused: on behind what stands there, and the next portion asks again
      }
      fd = fs.openSync(over, 'a', 0o600);
      for (let off = 0; off < b.length;) { torn = true; const got = fs.writeSync(fd, b, off, b.length - off); if (!(got > 0)) throw Object.assign(new Error('nothing was written'), { code: 'EIO' }); off += got; size += got; }
      let bad = false; const h = fd; fd = null; closeWritten(h, where, (l) => { bad = true; tell(l); });   // (a network folder says at the close that a write did not land)
      torn = bad; if (!bad) refused = false;
      return !bad;
    } catch (e) {
      if (!refused) { refused = true; tell(`${where} could not be written (${(e && e.code) || 'an error'}): the ring keeps them, and it is tried again`); }
      return false;
    } finally { closeWritten(fd, where, say); }
  };
  return {
    run,
    /** the chat has been told that nothing more is kept: up to that line everything is */
    ends() { if (full) until = n; },
    /** a record as JSON.stringify wrote it → the line that is said */
    put(json) { return `${json.slice(0, -1)},"n":"${run}.${++n}"}`; },
    /** the ring, behind the line that joined it last → the ring */
    cut(ring) {
      if (ring.length <= from) return ring;
      let i = ring.indexOf('\n', ring.length - keeps);
      if (i === ring.length - 1) i = ring.lastIndexOf('\n', i - 1);   // its last line is longer than what the ring keeps (an ACP tool's picture): it stays all the same. A ring with no line has no number, and a hub that begins then would ask no file for any
      if (!(i > 0)) return ring;
      if (!keep(ring.slice(0, i + 1))) {
        if (ring.length < held) { from = ring.length + (most - keeps); return ring; }
        tell(`${where} are lost: ${ring.length} characters were held for a file that takes none`); goes('refused');
      }
      from = most;
      return ring.slice(i + 1);
    },
  };
}

module.exports = { create, createPieces, PIECE_MS, PIECES_MOST, REWRITE_AFTER, APPEND_BUDGET, FENCE_TYPE, FENCE_VERSION, ANSWER_ASK, answerIn, fenceLine, fenceAsk, fenceGap, sinceConnect, splitGoodbye, unmetSaid, dropSaid, dropTornHead, exitGap, endMarkIn, createNumbers, numberIn, numberOf, overOf, RING_KEEPS, RING_MOST, RING_HELD, OVER_ROTATE };
