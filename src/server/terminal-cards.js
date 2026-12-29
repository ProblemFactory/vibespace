'use strict';
/**
 * THE CARDS OF A LIVE TERMINAL (row B-1c52, 主开发 r18332 / r18337) ⇒ kb-file-structure «THE CARDS OF A LIVE TERMINAL».
 * A window of Claude's own terminal has two faces. The Cards are read off the conversation's file, as View History reads it, and go on with it: every new line of the file is told to the list the pages were drawn
 * from, and what that changes goes out as the edits a chat gets (src/message-manager.js followRow). Nothing is started, nothing is written, and the session stays what it is, a terminal: this file only looks.
 *   · WHO LOOKS (`look` / `unlook` / `gone`): a page says so while its Cards face is on show. The first one begins the follow, the last one ends it; what was drawn is kept a minute for one that comes back.
 *   · WHICH CONVERSATION (`convOf`): what the hub knows of the window (src/window-standing.js), never what a file says. Judged at each ask and at each word of the session list (`recheck`). While it is being
 *     asked, nothing more is told; the same one again goes on where it was, another one is another list under another id. Every frame bears its list's id, so the words of one never stand among those of the other.
 *   · ONE LIST A CONVERSATION (`f`), however many pages look: its clients and its numbered edits are a session's own (src/server/session-broadcast.js), so a slow page is cut and told, and asks again.
 *   · ONE THAT COMES BACK (another desktop, the other face, a new socket) names the last edit it has: it is sent what came after, and what it shows stays where its reader stands; else the newest part.
 *   · DRAWN ANEW: where no edit can say what the file says now (a stretch written twice by a compaction, a file cut or replaced, a line or a gap too large for this road), the list is read again, one time in
 *     ANEW_MS at most, and every page is given it.
 *   · ONE FILE: what is read is what is followed (主开发 r18471). A conversation can have several files under its id: this computer's own, and each machine's copy. The finder names one before anything is read, and the
 *     reader is handed that path. Where the first look finds another file under it twice in a row, nothing is followed any more, and it is said: no clock draws that list again and again.
 *   · A MACHINE: a paired one's file is copied here by the road that exists (hosts.fetchTranscript: what it grew by), looked at every FAR_MS while it grows and FAR_QUIET_MS when it is quiet, at the place where the
 *     first look found it: that is a read, and leaves no line in that machine's record. A look without a person's name goes only where that machine's list lets the hub go (`roadOf`, 主开发 r18527), the first one too:
 *     at Never it is not sent, where the list asks first it is asked once. What was held or refused is not asked again by a clock (`onceLet`). One reached by SSH alone is read at the opening and at a press.
 *   · A TERMINAL THAT ENDED: what its program still wrote is read once, and nothing is heard any more. Its pages are given the cards of the conversation it ran last (`past`, noted at every word of the session
 *     list, looked at or not), and are told that they go to its end only where that was read: not from a machine that did not answer, nor where it was changing its conversation just then.
 *   · A HUB THAT BEGINS ANEW brings its terminals back one by one: one that is still on its way is waited for, and is not called ended.
 */
const fs = require('fs');
const path = require('path');
const { nobodyOf, heldIdOf } = require('../window-standing.js');
const { capsOf } = require('../backend-caps.js');
const { armResume, clientCaps, opRingOf, resumeFor, attachedFrameText, WS_OPEN } = require('./session-broadcast.js');
const { attachWindowOpts } = require('../text-window.js');
const TAIL = require('./transcript-tail.js');
const WD = require('../watch-door.js');
const WAITS = require('../waiting-words.js'), { droppedRecordFor } = require('../queue-putback.js'), { readWhole } = require('../read-exact.js');   // THE counted reader (test-positional-read-census)

const KEEP_MS = 60 * 1000;             // a list nobody looks at
const PAST_MOST = 500;                 // the terminals whose last conversation is remembered: the ended ones go first
const ANEW_MS = 5000;                  // one list is not drawn anew oftener
const SLICE_MS = 8;                    // how long the rows are told in one turn of the loop
const GAP_BYTES = 4 * 1024 * 1024;     // more than this at once is read by the history's own reader, off the loop
const FAR_MS = 5000, FAR_QUIET_MS = 15000, FAR_MOST_MS = 5 * 60 * 1000;   // (the last: how seldom a machine is searched for a file that is not there yet)
const YES_MS = 1000;                   // a look of the hub's own that is out so long: does it wait for a person's yes?
const SLOW_MS = 15000;                 // a disk that gives no answer so long is said
const LEFT_PIECE = 4 * 1024 * 1024, LEFT_FAR = 64 * 1024 * 1024, LAST_MOST = 1024 * 1024;     // …what still waited as a program ended is looked for from its file's end to where its run began, so much at a time, and so far at the most
const APART = 2;                       // so many drawings in a row whose first look found another file
const FIND_MS = 2000, FIND_MOST_MS = 15000;             // a file that is not there yet
const AGAIN_MS = Object.freeze([1000, 5000, 15000]);    // a read that failed is tried again so often, then it is said
const REARM_MS = 500;
const BACK_MS = 2000, BACK_TRIES = 30;                  // a terminal this hub has not brought back yet is asked for again; so often where nothing says that it comes
const MARK = 'follow:';
const GONE = Object.freeze({ now: 'none', why: 'gone' });
const SEARCH = Object.freeze({ op: 'run-cmd', by: 'system:transcript-fetch' });   // the hub's own search for a conversation's file on a machine (src/hosts.js _fetchRemoteByFindOnce)

const kindOf = (s) => (!s.host ? 'here' : s._agentdSession === true ? 'paired' : 'ssh');
/** a terminal whose program keeps its conversation in a file this can follow */
const hasCards = (s) => !!s && s.mode === 'terminal' && capsOf(s.backend).terminalRecord === true && !s.isTmuxView;
/** WHICH CONVERSATION ITS PROGRAM RUNS NOW → { conv } · { wait: true }: it is being asked · { none: why }: 'unknown' (nobody can say), 'not-yet' (its first id is not known), and never will be 'ssh' (such a machine is not asked), 'no-procfs' · 'agent-older' · 'not-held' (what a
 *  paired machine said for good: src/server/claude-there.js) */
function convOf(s) {
  const n = nobodyOf(s);
  if (n) return n.named && n.left ? { conv: n.named } : !n.why ? { wait: true } : { none: n.first ? 'not-yet' : 'unknown' };
  const held = heldIdOf(s), none = kindOf(s) === 'ssh' ? 'ssh' : require('./claude-there.js').shownOf(s) || 'not-yet';
  return !held || require('../claude-lock-capture.js').liveForkPending(s) ? { none } : { conv: held };   // (a copy that waits for its first message shows the id it was made of)
}
/** CAN NOBODY TELL HERE that its program went on with another conversation (a computer without process files, an agent that does not know the question)? Then a /clear in it is not seen, and its page says so. (Over SSH alone the page says it at every reading) */
function blindTo(s, hosts) {
  if (!s.host) return process.platform !== 'linux';
  if (kindOf(s) !== 'paired') return false;
  let dm = null; try { dm = hosts && typeof hosts.connectedDevice === 'function' ? hosts.connectedDevice(s.host) : null; } catch { }
  return !!dm && typeof dm.helloInfo === 'function' && !!require('./claude-there.js').cannotOf(dm.helloInfo());
}
/** MAY A LOOK WITHOUT A PERSON'S NAME GO TO THAT MACHINE NOW (主开发 r18527), a stat and a read of a known path too? Of this hub's memory: nobody is asked by it. 'path': its list allows it · 'once': a person let the
 *  next one go, and it goes as the search, the act that uses that up · 'ask': the list asks a person first, and no notice of it stands in For you yet · null: no. One reached by SSH is read whatever its list says (row B-0577); while the machines themselves are not read, the fetch refuses by its own word, before anything is sent */
function roadOf(hosts, host) {
  const { actGoes, machinesUnread } = require('./hub-act-ask.js'); let h = null; try { h = hosts.get(host); } catch { }
  if (machinesUnread(hosts) || (h && h.transport !== 'dial') || actGoes(hosts, host, SEARCH)) return 'path';
  const its = (hosts.hubActs.standingList?.() || []).find((x) => x.hostId === host && x.by === SEARCH.by); if (its && its.state === 'once') return 'once';
  let v = null; try { v = hosts.hubActs.verdict(host, SEARCH); } catch { }
  return v && v.verdict === 'ask' && (v.join || !its) ? 'ask' : null;
}
/** does one wait for a person's yes now */
const waitsForYes = (hosts, host) => !!hosts?.hubActs?.list?.().some((x) => x.hostId === host && x.by === SEARCH.by);
const markOf = (f) => `${MARK}${f._normEpoch}`;   // (one of its own for each drawing of each list)

/** THE NEWEST PART OF ONE FILE (`file`; null: the conversation has none), drawn as a View History window's is (src/ws-handler.js attach, `viewOnly`), in a list that is told more rows later → null: nobody waits for
 *  it any more; else { mm, at: { ino, offset } | null = where its rows end in that file, empty, stamp, facts = what the frame says beside the cards } */
async function openList({ id, conv, cwd, host, file, held = false, since = 0, form = null }, { createSessionMessages, wanted }) {
  const N = require('../normalizers.js'), TS = require('../transcript-service.js');
  if (file && !host) require('../session-store.js').notePlace(conv, file);   // (its older lines are looked for there too)
  const sm = createSessionMessages({ backend: 'claude', backendSessionId: conv, claudeSessionId: conv, agentKind: 'primary', cwd, host: host || '', buffer: '' });
  await sm.rawOf(file, { wanted });
  if (!wanted()) return null;
  if (held) TS.markNotLooked(sm);
  const home = N.browserCardsReady(); if (home) { await home; if (!wanted()) return null; }
  const mm = N.createMessageManager('claude', id, { threadId: conv }), rows = sm.raw();
  mm.recordsFromStart = rows.length ? sm.fromStart === true : true;
  mm.followFile();
  await TS.gatedRead({ host: host || null, conv }, () => N.convertWithCards(mm, rows, N.browserCardsFor({ conversationId: conv }), { artifacts: N.artifactDeriveOpts({ backend: 'claude', cwd }) }));
  const end = sm.notLoaded ? null : sm.listEnd(), stamp = sm._residentStart || null;
  return { mm, waiting: form === 'interactive' ? WAITS.of(rows, since) : [], at: end && stamp ? { ino: Number(stamp.ino), offset: end.at } : null, empty: !rows.length, stamp,
    facts: { chatStatus: sm.chatStatus(), ...(sm.notFound || !rows.length ? { historyNotFound: true } : {}), historyNotLoaded: sm.notLoaded || null, historyNotLoadedInfo: sm.notLoaded ? { storageHung: !!sm.notLoadedStorage, retryAt: sm.notLoadedRetryAt || null, readerGone: !!sm.notLoadedReaderGone, readerCause: sm.notLoadedReaderCause || null, notKnownYet: sm.notLoadedNotKnown || false } : null, ...(require('../copy-stands.js').lineIn(rows) ? { copyStands: true } : {}) } };
}
const lookOwn = require('./browser-env-line.js').looks();   // the looks at a conversation's own folder: one out a file, four late at the most (主开发 r18912)
const walks = new Map();   // a conversation's id → its walk that is out, or whose answer waits to be taken
function walkOf(conv, begin) {
  const had = walks.get(conv); if (had) return had;
  const walk = begin().catch(() => null), over = () => { if (walks.get(conv) === walk) walks.delete(conv); };
  walks.set(conv, walk); walk.taken = over; walk.then(() => { const t = setTimeout(over, KEEP_MS); if (t.unref) t.unref(); });
  return walk;
}
/** the file of a conversation of this computer, off the loop → its path or null (a machine's copy is none of it). `wide`: every project folder is looked through, else the two names its own folder may have. A disk
 *  that hangs is asked nothing here: the name its file should have is the answer, and whoever reads it is refused by the disk's name. So it is where its own folder gives no answer in time, at once where a look
 *  at it is late already: a page's list asks again by a clock, and the bound ends the wait, never the call (`lookOwn`). A walk through the others
 *  that gives none is undefined, not null: nobody knows yet. It goes on by itself, ONE A CONVERSATION for the whole hub (`walks`), and whoever looks next takes its answer: a folder that never answers holds one of the hub's file threads, however many windows look and however often. An answer nobody took is no more one after a minute */
async function findFile({ conv, cwd }, { wide = false, slowMs = SLOW_MS, find = (...a) => require('../session-store.js').findSessionJsonlPathAsync(...a), fsp = fs.promises } = {}) {
  const own = cwd ? require('../session-store.js').transcriptPathOf(conv, cwd) : null;
  const other = own ? path.join(path.dirname(path.dirname(own)), cwd.replace(/[^A-Za-z0-9]/g, '-'), path.basename(own)) : null, names = [...new Set([own, other])].filter(Boolean);
  for (const fp of names) if (hungAt(fp)) return fp;
  const within = (looks, late) => { let t = null; return Promise.race([looks(), new Promise((r) => { t = setTimeout(r, slowMs, late); })]).finally(() => clearTimeout(t)); };
  const near = async () => { for (const n of names) if (await fsp.access(n).then(() => true, () => false)) return n; return null; };
  const fp = own ? await within(() => lookOwn(own, near, { ms: slowMs }).catch(() => own), own) : null;
  if (fp || !wide) return fp;
  const walk = walkOf(conv, () => find(conv, cwd, { known: other, fsp })), at = await within(() => walk, undefined);
  if (at !== undefined) walk.taken();
  return at && require('../copy-stands.js').isCopy(at) ? null : at;
}
/** when a machine's copy here was written last (0: not known) */
const changedAt = (fp) => (fp ? fs.promises.stat(fp).then((s) => s.mtimeMs, () => 0) : Promise.resolve(0));
const hungAt = (fp) => { try { return require('../adapters/codex.js').fileStorageHung(fp); } catch { return false; } };

/** the file of a conversation of this computer, open: `act(h, size)` → its answer, or null where there is none. A disk that gives no answer, one that refuses, one that gives less than was asked (in `act`) is an error by its code: nobody knows then */
async function inFile(s, conv, find, act) {
  const file = conv ? await find({ conv, cwd: s.cwd || '' }, { wide: true }) : null; if (file === undefined || (file && hungAt(file))) throw Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' }); if (!file) return null;
  const h = await fs.promises.open(file, 'r').catch((e) => { if (e && e.code === 'ENOENT') return null; throw e; }); if (!h) return null; try { return await act(h, (await h.stat()).size); } finally { await h.close(); }
}
/** …ITS LAST ROWS that hold one of these words, parsed (row B-1c52: what Claude was told, src/interactive-told.js). Of the last `most` bytes, a torn first row left out → a list, empty where there is no file yet */
async function lastRows(s, words, { conv = convOf(s).conv || null, find = findFile, most = LAST_MOST } = {}) {
  const text = await inFile(s, conv, find, async (h, size) => { const n = Math.min(size, most), b = Buffer.alloc(n); await readWhole(h, b, 0, n, size - n); return b.toString('utf8', size > n ? b.indexOf(10) + 1 : 0); }); if (!text) return [];
  const rows = []; for (const l of text.split('\n')) if (words.some((w) => l.includes(w))) { try { rows.push(JSON.parse(l)); } catch { } } return rows;
}
/** the rows of a piece of such a file that tell of the list, from `at` on · when the first row of it that says so was written (Infinity: none of the first twenty does) */
function queueRows(b, at) { const rows = [], KIND = '"queue-operation"'; for (let k = b.indexOf(KIND, at), end = 0; k >= 0; k = b.indexOf(KIND, end)) { end = b.indexOf(10, k); if (end < 0) end = b.length; try { rows.push(JSON.parse(b.toString('utf8', b.lastIndexOf(10, k) + 1, end))); } catch { } } return rows; }
function writtenAt(b, at) { for (let i = 0, from = at; i < 20 && from < b.length; i++) { let end = b.indexOf(10, from); if (end < 0) end = b.length; try { const t = Date.parse(JSON.parse(b.toString('utf8', from, end)).timestamp); if (t) return t; } catch { } from = end + 1; } return Infinity; }
/** WHAT STILL WAITED IN A PROGRAM THAT IS OVER (row B-1c52: the third mode, Chat (interactive)), by its conversation's own file, read back from its end to where this run began (a row that takes one off the list names none: it is the oldest, however far before it was written): its end took it along. Off the loop; one that stands under another name than its folder's (a linked folder, a worktree) is looked for wide; a file that is not there has none; a disk that gives no answer, one that refuses, one that gives less than was asked is an error by its code, which whoever asked says: nobody knows then whether something waited
 *  → { conv, left: the record src/server/queue-putback.js atEnd gives back, or null: nothing waited } */
async function leftWaiting(s, id, { conv = convOf(s).conv || null, find = findFile, ms = 3 * SLOW_MS, piece = LEFT_PIECE, far = LEFT_FAR } = {}) {
  const none = { conv, left: null }, read = async () => {
    const since = Number(s.createdAt) || 0; let rows = [], half = Buffer.alloc(0);   // `half`: the row a piece begins in the middle of; the piece before it has its head
    await inFile(s, conv, find, async (h, size) => {
      let end = size, begun = false; while (end > 0 && !begun && size - end < far) {
        const n = Math.min(end, piece), b = Buffer.alloc(n); await readWhole(h, b, 0, n, end - n); end -= n;
        const all = Buffer.concat([b, half]), first = end > 0 ? all.indexOf(10) + 1 : 0; if (end > 0 && !first) { half = all; continue; } half = all.subarray(0, first);
        rows = [...queueRows(all, first), ...rows]; begun = since > 0 && writtenAt(all, first) < since;
      }
      if (end > 0 && !begun && rows.length) throw Object.assign(new Error('its run began farther back'), { code: 'EFBIG' });   // a row that takes one off the list may mean one from before these: then nobody can say which wait
    });
    const texts = WAITS.shown(WAITS.of(rows, since)); return texts.length ? { conv, left: { type: 'queue_dropped', ...droppedRecordFor(texts.map((text) => ({ text })), { dropId: `${id}-waited` }), by: 'exit' } } : none;
  };
  let t = null; try { return await Promise.race([read(), new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' })), ms); })]); } finally { clearTimeout(t); }
}

function create({ activeSessions, broadcastToSession, createSessionMessages = null, hosts = null, open = openList, find = findFile, noteStamp = (...a) => require('../session-store.js').noteViewStamp(...a), watch = WD.watch, hung = hungAt, tailOf = TAIL.tailOf, blind = blindTo, copiedAt = changedAt, wordOf = () => null,
  now = Date.now, later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, drop = clearTimeout, log = console } = {}) {
  const terms = new Map();     // a terminal's id → { id, lookers: Map(socket → what it asked), key: what it was told last, f: its list, tries: how often it was waited for }
  const lists = new Map();     // a list's id → the list
  const past = new Map();      // a terminal's id → { conv, cwd, host, _agentdSession, sure } of the conversation it ran last, the newest last (`sure`: nothing was asked about it since)
  const asked = new Set();     // the lists (their ids) for which a clock's look asked a person once: never a second time, also when a list is made anew
  let drawings = 0;            // the newest drawing's own number: never one twice, not of two lists and not over a start of the hub

  const send = (ws, m) => { if (ws.readyState === WS_OPEN) { try { ws.send(JSON.stringify(m)); } catch { } } };
  const tell = (t, l, m) => send(l.ws, { type: 'terminal-cards', terminal: t.id, ...(l.askId != null ? { askId: l.askId } : {}), ...m });
  const tellAll = (t, m) => { for (const l of t.lookers.values()) tell(t, l, m); };

  // ── a list ──
  function begin(t, s, conv, done = false) {
    const f = { id: `cards-${t.id}-${conv}`, t, conv, form: s.form || null, since: Number(s.createdAt) || 0, waiting: [], cwd: s.cwd || '', host: s.host || null, kind: kindOf(s), clients: new Map(), _normEpoch: 0, _opRing: null, mm: null, facts: null, file: null, tail: null, rows: [], drawn: 0, drawnAt: 0, asOf: 0, saidAt: 0, over: false, done, sure: true, by: null, wide: null, paused: false, pumping: false, reading: false, anewWhy: null, faults: 0, fresh: false, apart: 0, far: 0, bad: null, state: null, timers: new Map(), watcher: null };
    lists.set(f.id, f);
    return f;
  }
  /** WHAT A TERMINAL RUNS, noted whether anybody looks or not: one that ended shows the conversation it ran last, not the one that was looked at last */
  function keepLast(id, s, c) {
    const had = past.get(id);
    if (!c.conv) { if (had) had.sure = false; return; }
    past.delete(id); past.set(id, { conv: c.conv, cwd: s.cwd || '', host: s.host || null, _agentdSession: s._agentdSession === true, sure: true });
    if (past.size > PAST_MOST) { let out = null; for (const k of past.keys()) { if (!activeSessions.has(k)) { out = k; break; } out = out || k; } past.delete(out); }
  }
  /** does any page wait for what is read of it */
  const looked = (f) => !f.over && f.t.lookers.size > 0;
  const timer = (f, name, fn, ms) => { drop(f.timers.get(name)); f.timers.set(name, later(() => { f.timers.delete(name); fn(); }, ms)); };
  const noTimer = (f, name) => { drop(f.timers.get(name)); f.timers.delete(name); };
  /** nothing more is read of its file */
  function still(f) {
    for (const k of ['watch', 'read', 'slow', 'long', 'far', 'find']) noTimer(f, k);
    if (f.watcher) { try { f.watcher.close(); } catch { } f.watcher = null; }
  }
  function end(f) {
    f.over = true; still(f); for (const k of [...f.timers.keys()]) noTimer(f, k);
    if (lists.get(f.id) === f) lists.delete(f.id);
    if (f.t.f === f) f.t.f = null;
    f.clients.clear(); f.mm = null; f.tail = null; f.rows = []; f._opRing = null;
  }

  /** a drawing whose disk gives no answer: said, and its list comes all the same once it does */
  function long(f) { timer(f, 'long', () => { if (f.reading) settled(f, { now: 'fault' }); }, SLOW_MS); }
  /** READ AND DRAWN, the first time and anew → is it the one the pages are to be given. Until then its state is what was said while it was being read, or nothing */
  async function draw(f, { by = undefined } = {}) {
    const turn = ++f.drawn, wanted = () => !f.over && f.drawn === turn && f.t.lookers.size > 0;
    still(f); noTimer(f, 'anew'); f.tail = null; f.rows = []; f.anewWhy = null; f.faults = 0; f.state = null; f.drawnAt = now(); f.by = by || null;
    let copy = null, got = null;
    if (f.host) copy = await bringUp(f, by);
    f.reading = true; long(f);
    const found = f.host ? copy.file : await find(f, { wide: true }).catch(() => undefined), file = found || null;   // THE ONE FILE: read, and followed
    if (!wanted()) { f.reading = false; noTimer(f, 'long'); return false; }   // (its terminal went on with another conversation meanwhile, or nobody looks: no word of it is owed)
    try { got = await open({ id: f.id, conv: f.conv, cwd: f.cwd, host: f.host, file, held: !!(copy && copy.held), since: f.since, form: f.form }, { createSessionMessages, wanted }); } catch (e) { log.warn(`[terminal-cards] ${f.id}: its history could not be drawn (${(e && (e.code || e.name)) || 'an error'})`); }
    f.reading = false; noTimer(f, 'long'); if (!wanted()) return false;
    const asOf = copy && !answered(f, copy) ? await copiedAt(file).catch(() => 0) : 0; if (!wanted()) return false;   // (cards of a copy that could not be brought up to date are from when it was)
    f.drawnAt = now(); if (got) f.saidAt = f.asOf = asOf || f.drawnAt; f._normEpoch = drawings = Math.max(now(), drawings + 1); f._opRing = null;
    if (!got) { f.mm = null; f.facts = null; f.state = { now: 'fault' }; return true; }
    const mm = f.mm = got.mm; f.waiting = got.waiting || []; f.facts = got.facts; f.file = file; f.state = stateOf(f, copy);
    mm.onOp((op) => { if (f.mm === mm && (op.op !== 'meta' || op.subtype === 'rewound')) broadcastToSession(f, f.id, { type: 'msg', sessionId: f.id, ...op }); });   // (of what a chat is told beside its cards, that a message was taken back alone is a card's)
    if (!f.host) { try { noteStamp(f.id, f.conv, got.stamp, null, null); } catch { } }   // its older lines end where this list begins, as a View History window's
    if (got.facts.historyNotLoaded) { if (copy && copy.held && !f.done) onceLet(f); return true; }   // refused by name: its press asks again
    if (got.empty) { f.waits = !f.host; if (f.waits && found === undefined) f.state = badOf(f); follow(f, { ino: null, offset: 0 }); } else if (got.at) { f.waits = false; follow(f, got.at); } else { f.state = { now: 'fault' }; log.warn(`[terminal-cards] ${f.id}: where its list ends in the file is not known, so it is not followed`); }
    return true;
  }
  /** …and followed from there. The first look must find the file the list was read from */
  function follow(f, at) {
    f.fresh = at.ino !== null;
    const tail = f.tail = tailOf(f.file, {
      line: (text) => { if (f.tail !== tail) return; if (text.length > GAP_BYTES) anew(f, 'long'); else f.rows.push(text); },
      cut: () => { if (f.tail !== tail) return; if (f.fresh && ++f.apart >= APART) lost(f, 'at each look another file stands under its name, so it is not followed', { why: 'apart' }); else anew(f, 'file'); },
      far: (size) => { if (f.tail !== tail) return; const at = `${tail.place.offset}:${size}`; if (f.wide !== at) { f.wide = at; anew(f, 'gap'); } }, most: GAP_BYTES,   // (the very bytes a drawing left: a long line that is still being written)
      end: () => { if (f.tail === tail) pump(f); },
      fault: (e) => { f.bad = e; },
    });
    tail.startAt(at);
    hear(f);
  }
  /** its file has come, where none was: from its first byte on */
  function comes(f, fp) { f.waits = false; f.file = fp; follow(f, { ino: null, offset: 0 }); }
  /** its file is heard from now on, by the way its machine has; not where nobody looks. `by`: a person, in whose name that machine is looked at now */
  function hear(f, by) {
    if (f.over || !f.tail || !f.clients.size || f.kind === 'ssh') return;
    if (f.done) { timer(f, 'read', () => lastRead(f), AGAIN_MS[0]); return; }
    if (f.kind === 'paired') { f.far = 0; if (by) farOn(f, 0, by); else if (f.state && f.state.now === 'held') onceLet(f); else farOn(f, FAR_MS); } else if (f.waits) seek(f, FIND_MS, 0); else { arm(f); read(f); }
  }
  function arm(f) {
    if (f.watcher) { try { f.watcher.close(); } catch { } }
    f.watcher = watch(f.file, {}, (event) => { if (event === 'rename') timer(f, 'watch', () => { if (f.tail) { arm(f); read(f); } }, REARM_MS); read(f); });   // (a file put in another's place has a watch of its own to be set)
  }
  /** a file that is not there yet: a conversation nobody has spoken in */
  function seek(f, ms, n) {
    timer(f, 'find', async () => {
      const tail = f.tail; if (!looked(f) || !tail) return;
      const wide = n < 8 ? n % 2 === 1 : n % 4 === 1, fp = await find(f, { wide }).catch(() => undefined);   // (one in a linked folder or a worktree stands under another name)
      if (!looked(f) || f.tail !== tail) return;
      if (wide && fp === null) settled(f, stateOf(f));   // (every folder answered, where one had not. A file that is found is read first: `read`)
      if (!fp) { seek(f, Math.min(FIND_MOST_MS, Math.round(ms * 1.5)), n + 1); return; }
      comes(f, fp);
    }, n ? ms : 0);
  }
  async function read(f) {
    const tail = f.tail; if (!tail || f.over) return false;
    const was = tail.place.offset; let late = 0;
    if (hung(f.file)) f.bad = { code: 'storage' };
    else {
      if (!f.timers.has('slow')) timer(f, 'slow', () => { if (f.tail === tail) { late = f.drawn; lost(f, 'its file gives no answer'); } }, SLOW_MS);
      await tail.read(); if (f.tail === tail) noTimer(f, 'slow');
    }
    if (late && late === f.drawn && !f.tail && looked(f)) anew(f, 'late');   // (it answers after all, and nobody else reads it)
    if (f.over || f.tail !== tail) return false;
    const bad = f.bad; f.bad = null; if (!bad) { f.fresh = false; f.apart = 0; if (f.kind === 'here') f.asOf = now(); }
    if (f.done && f.state && (bad || f.kind === 'here')) settled(f, overOf(f, !bad)); else if (!bad && f.state && f.kind === 'here') settled(f, stateOf(f));
    if (!bad) { f.faults = 0; return tail.place.offset !== was; }
    if (f.faults >= AGAIN_MS.length) { lost(f, `its file cannot be read (${bad.code || 'an error'})`); return false; }
    timer(f, 'read', () => { if (looked(f)) read(f); }, AGAIN_MS[f.faults++]);
    return false;
  }
  /** its file is followed no more, and its pages hear why; a press looks again */
  function lost(f, why, more = {}) {
    log.warn(`[terminal-cards] ${f.id}: ${why}`);
    still(f); f.tail = null; f.apart = 0;
    settled(f, badOf(f, more));
  }
  /** it could not be read */
  const badOf = (f, more = {}) => (f.done ? overOf(f, false) : { now: 'fault', ...more });
  /** WHAT ITS PROGRAM STILL WROTE AT ITS END, once, and what waited to be told. A file that never came is no fault */
  async function lastRead(f) {
    let tail = f.tail, known = null, owed = false; const stands = () => looked(f) && f.tail === tail; if (!tail || !looked(f)) return;
    if (f.waits) {
      const fp = await find(f, { wide: true }).catch(() => undefined); if (!stands()) return;
      if (!fp) { settled(f, overOf(f, fp === null)); return; }
      comes(f, fp); tail = f.tail;
    } else if (f.kind === 'paired') {
      const copy = await bringUp(f, undefined); if (!stands()) return;
      known = answered(f, copy); owed = copy.later; if (known) f.asOf = now();
      if (copy.file && !f.file) { comes(f, copy.file); tail = f.tail; }
    }
    if (f.kind !== 'ssh' && f.file) await read(f);
    if (f.over || !f.mm) return;
    pump(f); while (f.pumping && !f.over) await new Promise((r) => setImmediate(r));
    if (known !== null && !f.over && f.tail && !f.faults) settled(f, overOf(f, known));
    if (owed && looked(f) && f.tail && !f.timers.has('read')) timer(f, 'read', () => lastRead(f), FAR_QUIET_MS);   // the end of its long file waits some minutes: asked for until it is here
  }
  /** THE ROWS ARE TOLD, a few ms in a turn; at their end the list says what a history says at its end */
  async function pump(f) {
    if (f.pumping) return;
    f.pumping = true;
    try {
      while (f.rows.length && !f.paused && !f.over) {
        const rows = f.rows, till = now() + SLICE_MS; let i = 0;
        while (i < rows.length && (i === 0 || now() < till)) {
          let raw = null; try { raw = JSON.parse(rows[i++]); } catch { }
          if (!raw || typeof raw !== 'object' || raw.isSidechain || raw.parent_tool_use_id) continue;
          if (f.form === 'interactive' && WAITS.take(f.waiting, raw, f.since)) f.waitsNew = true;   // (a list of nobody else's is kept: only that form's box shows it)
          const why = f.mm.followRow(raw);
          if (why) { anew(f, why); return; }
        }
        f.rows = rows.slice(i); if (f.waitsNew) { f.waitsNew = false; for (const l of f.t.lookers.values()) if (l.given === markOf(f)) tellWaiting(f, l); }
        if (f.rows.length) await new Promise((r) => setImmediate(r)); else f.mm.restFile(true);
      }
    } finally { f.pumping = false; }
  }
  /** no edit can say it: read again, once in ANEW_MS (where nobody looks: at the next ask) */
  function anew(f, why) {
    if (f.over || f.anewWhy) return;
    f.anewWhy = why; still(f); f.tail = null; f.rows = [];
    if (looked(f)) timer(f, 'anew', async () => { await drawn(f); giveAll(f); }, Math.max(0, f.drawnAt + ANEW_MS - now()));
  }

  // ── another machine's file ──
  /** may the hub's own look for this list go now (roadOf)? A list asks a person once; the last look at one that ended asks nobody */
  const roadFor = (f) => { const road = roadOf(hosts, f.host); return road === 'ask' && (f.done || asked.has(f.id)) ? null : road; };
  /** the copy of its file that is kept here, or null */
  async function keptOf(f) { let fp = null; try { fp = hosts.copySlotOf(f.host, 'claude', f.conv); } catch { } return fp && await copiedAt(fp).catch(() => 0) ? fp : null; }
  /** its copy here, brought up to date → { file, held: a refusal's name, searched: that machine was searched for it, unread: its file was not read and this is the copy that was kept, later: …for the end of a long file waits some minutes (hosts.js endAnew), failed }. `by`: the person who looks, for whom it is searched there. Without one the look is the hub's own: it goes only by the road
   *  that machine's list leaves it (roadFor), or not at all; at the place where the file was found (`near`), and where it asks a person first, the pages hear that it waits. One that failed, or was not sent, hands back the kept copy too */
  async function bringUp(f, by) {
    const road = by ? 'person' : roadFor(f); if (!road) return { file: await keptOf(f), held: 'hub_act_denied', searched: false, unread: true };
    if (road === 'ask') { asked.add(f.id); if (asked.size > PAST_MOST) asked.delete(asked.values().next().value); }
    const look = {}, asks = () => timer(f, 'yes', () => { if (f.done) return; if (waitsForYes(hosts, f.host)) settled(f, { now: 'awaiting' }); else asks(); }, YES_MS);
    const said = () => ({ held: look.held || null, searched: !!(look.said && look.said.searched), unread: !!look.unanswered, later: !!look.endLater });
    if (road === 'ask') asks();
    try { return { file: await hosts.fetchTranscript(f.host, 'claude', f.conv, { by, look, ...(road === 'path' ? { near: true } : {}) }), ...said() }; }
    catch (e) { return { file: await keptOf(f), ...said(), failed: (e && (e.code || e.name)) || 'an error' }; }
    finally { if (road === 'ask') noTimer(f, 'yes'); }
  }
  /** does that machine give no answer (its link may count as up still, and the kept copy be handed back: hosts.saidNothing) · was its file read at this look: it answered, and could read it */
  const silent = (f) => { try { return (!!hosts.linkState && hosts.linkState(f.host) === 'offline') || (!!hosts.saidNothing && hosts.saidNothing(f.host)); } catch { return false; } };
  const answered = (f, copy) => !copy.held && !copy.failed && !copy.unread && !silent(f);
  /** what a page is told of the machine: { now: 'live' } its cards go on (`blind`: a /clear there is not seen) · 'awaiting': the hub's look waits for a person's yes (bringUp) · 'held': that machine's list lets no look of the hub's own go, the next one neither · 'away': it does not answer · 'later': it does, and the end of its long file is fetched at a later look · 'fault': it does, and its file could not be read · 'read': read once, at a press (SSH alone) · its program is over (overOf) */
  function stateOf(f, copy) {
    if (f.done) return overOf(f, !copy || answered(f, copy));
    if (copy && copy.held) return { now: 'held' };
    if (copy && copy.later) return { now: 'later' };
    if (copy && !answered(f, copy)) return { now: silent(f) ? 'away' : 'fault' };
    if (f.kind === 'ssh') return { now: 'read' };
    if (f.kind === 'paired' && !roadFor(f)) return { now: 'held' };   // (a person's own look brought these cards, and none will follow)
    const s = activeSessions.get(f.t.id);
    return { now: 'live', ...(s && blind(s, hosts) ? { blind: true } : {}) };
  }
  /** ITS PROGRAM IS OVER: do the cards go to its end? `known`: its file was read since. Else they are from when they were read, and a press looks again. One that ended while it changed its conversation: nobody knows what it ran last */
  const overOf = (f, known) => (known && f.sure ? GONE : { ...GONE, unread: true, ...(known ? {} : { look: true }) });
  const SAID = ['now', 'why', 'blind', 'unread', 'look'];
  function settled(f, state) {
    if (f.state && SAID.every((k) => (f.state[k] || null) === (state[k] || null)) && (state.now !== 'held' || f.saidAt === f.asOf)) return;   // (a person's look at a machine the hub does not look at: the same word, of another time)
    f.state = state; if (!f.paused) { f.saidAt = f.asOf; tellAll(f.t, told(f)); }
  }
  /** the word of a list, with the conversation it speaks of: a page may still hold the cards of the one before it */
  const told = (f) => ({ ...f.state, at: f.asOf, conv: f.conv });
  function farOn(f, ms, by) {
    timer(f, 'far', async () => {
      const tail = f.tail; if (!looked(f) || !tail) return;
      const copy = await bringUp(f, by);
      if (f.over || f.done || f.tail !== tail) return;
      if (answered(f, copy)) f.asOf = now();
      settled(f, stateOf(f, copy)); if (!looked(f)) return;   // (noted for whoever comes next, though nobody heard it: a look that was held is asked again by no clock)
      if (copy.held) { onceLet(f); return; }
      if (copy.file && !f.file) { comes(f, copy.file); read(f); return; }
      const grew = copy.file ? await read(f) : false; f.far = f.file && !copy.searched ? 0 : Math.min(FAR_MOST_MS, f.far ? Math.round(f.far * 1.5) : FAR_QUIET_MS);   // (no file there, nobody has spoken in it yet: that machine is searched at each look, and each is a line in its record. A page that comes back begins anew: whoever writes the first message does it on the other face)
      if (f.tail === tail && looked(f)) { if (f.state.now === 'held') onceLet(f); else farOn(f, f.far || (grew ? FAR_MS : FAR_QUIET_MS)); }
    }, ms);
  }
  /** A LOOK THAT WAS HELD OR REFUSED, OR NOT SENT: no clock asks that machine's list again, for each ask is a line there and counts on a notice in For you. Whether it would go now is read in this hub's memory, and then it is made:
   *  the list says so meanwhile, or a person let the next one go. (One held at the opening, with nothing to show: drawn then) */
  function onceLet(f) {
    timer(f, 'far', async () => {
      if (!looked(f) || f.done) return;
      if (!roadFor(f)) { onceLet(f); return; }
      if (f.tail) farOn(f, 0); else anew(f, 'look');
    }, FAR_QUIET_MS);
  }

  // ── the pages ──
  /** the messages that wait in the program of a conversation of the third mode: its page shows them as one group and can take them back (src/lib/interactive-box.js). A terminal's page is told nothing of them */
  const tellWaiting = (f, l) => { if (f.form === 'interactive') send(l.ws, { type: 'terminal-waiting', terminal: f.t.id, conv: f.conv, waiting: WAITS.shown(f.waiting) }); };
  function give(f, l) {
    l.given = markOf(f);
    f.clients.set(l.ws, { caps: l.caps, resumeArmed: false, lagged: null });
    const mm = f.mm, resume = resumeFor(f, l); l.sinceSeq = l.sinceEpoch = undefined;   // (what this ask named, once)
    if (l.ws.readyState === WS_OPEN) {
      try {
        l.ws.send(attachedFrameText({ type: 'attached', sessionId: f.id, terminal: f.t.id, ...(l.askId != null ? { askId: l.askId } : {}), conv: f.conv, mode: 'chat', viewOnly: true, isStreaming: false, totalCount: mm ? mm.total : 0,
          normEpoch: f._normEpoch, residentMark: markOf(f), host: f.host, kind: f.kind, state: { ...f.state, at: f.asOf } }, resume, () => ({ messages: mm ? mm.tailWindow(attachWindowOpts(l.slab)) : [], ...(f.facts || {}) })));
      } catch { }
      tellWaiting(f, l);
    }
    armResume(f, l.ws);
  }
  function giveAll(f) { if (f.t.f === f && !f.over && !f.paused) for (const l of f.t.lookers.values()) give(f, l); }

  /** WHAT THE TERMINAL RUNS IS JUDGED ANEW. `only` = one looker who asks: told in any case; the others hear what changed */
  async function judge(t, only = null) {
    const s = activeSessions.get(t.id), way = s ? null : onItsWay(t), c = !s ? (way ? { wait: true, why: way } : { none: 'gone' }) : hasCards(s) ? convOf(s) : { none: 'not-here' }, key = c.conv ? `conv ${c.conv}` : c.wait ? c.why || 'wait' : `none ${c.none}`, moved = key !== t.key, ran = String(t.key).startsWith('conv ');   // (`ran`: it was known to run another one just now. The first conversation of a new terminal is no change)
    t.key = key; if (s && hasCards(s)) keepLast(t.id, s, c);
    if (c.none === 'gone') { await ended(t, moved, only); return; }
    if (!c.conv) {
      const m = c.wait ? { now: 'changing', ...(c.why ? { why: c.why } : {}) } : { now: 'none', why: c.none, ...(s && s.host ? { host: s.host } : {}) };
      const f = t.f;   // while it is asked, its file is heard and nothing is told
      if (f && moved) { f.paused = true; if (f.kind === 'here' && f.tail) f.asOf = now(); if (!c.wait) still(f); }
      if (moved) tellAll(t, m); else if (only) tell(t, only, m);
      return;
    }
    if (t.f && t.f.conv === c.conv && t.f.over === false) {
      const f = t.f, woke = f.paused, stands = () => t.f === f && !f.over && !f.paused; f.paused = false;   // (`stands`: paused again meanwhile, the next word on it goes on from here)
      if (f.ready) { meets(f, woke ? t.lookers.values() : only ? [only] : []); await drawn(f, only ? only.by : undefined); }
      if (!stands()) return;
      if (woke) {   // it is the same one again: who holds its list hears so, who came meanwhile is given it, and what was said meanwhile follows
        if (!f.state || unread(f)) { await drawn(f, only ? only.by : undefined); if (stands()) { giveAll(f); hear(f); } return; }
        for (const l of t.lookers.values()) if (l.given === markOf(f)) tell(t, l, told(f)); else give(f, l);
        if (!f.watcher) hear(f); if (f.mm) pump(f);
      }
      const has = !!only && only.given === markOf(f), asks = !!only && !!only.by && f.kind === 'paired' && ['held', 'awaiting'].includes((f.state || {}).now);   // (`has`: it was handed this very drawing just now. `asks`: a person looks, where nobody does or a yes is waited for: so it may be too in a drawing they joined)
      if (!only || (has && !asks)) return;
      if ((only.again && !has) || unread(f)) { await drawn(f, only.by); if (stands()) { giveAll(f); hear(f); } return; }
      if (t.lookers.get(only.ws) !== only) return;   // (it left meanwhile, or asked again)
      noTimer(f, 'keep'); if (!has) give(f, only);
      if (f.clients.size === 1 || f.far || asks) hear(f, asks ? only.by : undefined);   // (the list that stands, at once; what its file gained since comes behind it, as edits. A disk that hangs keeps nobody waiting. A person's look waits for no yes, and a page that comes ends the slow pace)
      return;
    }
    if (t.f) end(t.f);
    const f = t.f = begin(t, s, c.conv);
    if (moved && !only && ran) tellAll(t, { now: 'changing' });
    await drawn(f, only ? only.by : undefined);
    if (t.f === f && !f.over) { giveAll(f); hear(f); }
  }
  /** pages that come while the list is being drawn (`who`), or come back to it, hear what was said of it meanwhile */
  function meets(f, who) { if (f.state) for (const l of who) tell(f.t, l, told(f)); if (f.reading && !f.timers.has('long')) long(f); }
  /** nothing stands that could be given, or it does not go on: it is to be drawn (one that waits for its turn to be drawn anew is given as it is) */
  const unread = (f) => !f.mm || !f.state || !!(f.facts && f.facts.historyNotLoaded) || (!f.tail && f.kind !== 'ssh' && !f.timers.has('anew'));
  /** ITS PROGRAM IS OVER. Who looks hears so, and what it still wrote; a page that comes later is given the cards to the end: of the list that stands, or of the conversation this terminal showed last */
  async function ended(t, moved, only) {
    const was = past.get(t.id); let f = t.f;
    if (f && was && f.conv !== was.conv) { end(f); f = null; }   // (it left that conversation while nobody looked)
    if (f && !f.done) {
      f.done = true; f.sure = !was || was.sure; f.paused = false; still(f);
      if (f.state && f.state.now !== 'fault') f.state = overOf(f, f.kind === 'here');   // (one of this computer is read in a second, and says so if it cannot be)
      if (f.clients.size) timer(f, 'read', () => lastRead(f), AGAIN_MS[0]);
    }
    if (!moved && !only) return;
    if (!f && was && t.lookers.size) { f = t.f = begin(t, was, was.conv, true); f.sure = was.sure; }
    if (!f) { for (const l of t.lookers.values()) if (moved || l === only) tell(t, l, { ...GONE, unread: true }); return; }   // (it never had one, or it ended before this hub began, or long ago)
    const stands = () => t.f === f && !f.over, bare = () => [...t.lookers.values()].filter((l) => l.given !== markOf(f));   // (`bare`: who holds no cards of it, as a page that came while it changed its conversation)
    if (moved && f.state) for (const l of t.lookers.values()) if (l.given === markOf(f)) tell(t, l, told(f));
    if (f.ready) { meets(f, only ? [only] : []); await drawn(f, only ? only.by : undefined); }
    if (!stands()) return;
    if ((only && only.again) || (unread(f) && bare().length)) { await drawn(f, only ? only.by : undefined); if (stands()) { giveAll(f); hear(f); } return; }
    if (!bare().length) return;
    noTimer(f, 'keep'); for (const l of bare()) give(f, l);
    await lastRead(f);
  }
  /** A HUB THAT BEGAN ANEW: is this terminal still on its way back (src/server/boot-restore.js sessionWordOf)? It is asked for again while a page looks. Not of one this hub has seen
   *  → null: it is not · 'starting' · 'unread': its record could not be read, or nothing of this start brings it back (row B-6cfa, its listing's mark: session-meta-verdict.js), so its cards come after the next one */
  function onItsWay(t) {
    if (t.f || past.has(t.id) || ![null, 'starting', 'unread'].includes(t.key)) return null;
    const u = require('./session-meta-verdict.js').listedFor(activeSessions, t.id), is = u ? 'restoring' : (wordOf(t.id) || {}).is, comes = is === 'restoring' || (is === 'not-read' && (t.tries = (t.tries || 0) + 1) <= BACK_TRIES);
    if (comes && !t.waits) t.waits = later(() => { t.waits = null; if (terms.get(t.id) === t && t.lookers.size) judged(t); }, BACK_MS);
    return !comes ? null : u && (u.why !== 'files' || u.stays) ? 'unread' : 'starting';
  }
  /** one drawing at a time, joined by whoever asks meanwhile. A person who joins the hub's own lends its look at the machine their name: theirs waits for no yes (hosts.fetchTranscript, one flight a copy) */
  function drawn(f, by) {
    if (!f.ready) f.ready = draw(f, { by }).finally(() => { f.ready = null; });
    else if (by && f.host && !f.by) { f.by = by; bringUp(f, by); }
    return f.ready;
  }

  // ── the doors ──
  /** a page's word, `on`: its Cards face is on show · off: it is no more */
  async function look(ws, data, { by = undefined } = {}) {
    const id = typeof data.terminal === 'string' ? data.terminal : '';
    if (!id) return;
    if (data.on !== true) { unlook(ws, id); return; }
    let t = terms.get(id); if (!t) terms.set(id, t = { id, lookers: new Map(), key: null, f: null });
    const l = { ws, askId: Number.isSafeInteger(data.askId) ? data.askId : null, caps: clientCaps(data), slab: data.slab, again: data.again === true, by, sinceSeq: data.sinceSeq, sinceEpoch: data.sinceEpoch };
    t.lookers.set(ws, l);
    if (t.f) noTimer(t.f, 'keep');
    await judge(t, l).catch((e) => { log.warn(`[terminal-cards] ${id}: a page's ask broke (${(e && (e.code || e.name)) || 'an error'})`); tell(t, l, { now: 'fault' }); });
  }
  function unlook(ws, id) {
    const t = terms.get(id); if (!t || !t.lookers.delete(ws)) return;
    const f = t.f; if (f) f.clients.delete(ws);
    if (t.lookers.size) return;
    if (!f) { terms.delete(id); return; }
    still(f); noTimer(f, 'anew'); timer(f, 'keep', () => { end(f); if (!t.lookers.size && terms.get(id) === t) terms.delete(id); }, KEEP_MS);
  }
  const gone = (ws) => { for (const t of [...terms.values()]) unlook(ws, t.id); };
  /** the session list says something new (server.js broadcastActiveSessions): costs a look in this hub's memory for each terminal, and what the terminals looked at now cost */
  function recheck() {
    for (const [id, s] of activeSessions) if (hasCards(s)) keepLast(id, s, convOf(s));
    for (const t of [...terms.values()]) if (t.lookers.size) judged(t);
  }
  const judged = (t) => judge(t).catch((e) => log.warn(`[terminal-cards] ${t.id}: which conversation it runs was not judged (${(e && (e.code || e.name)) || 'an error'})`));
  /** the list a page's later asks count in, by its id and its mark, or null (src/transcript-service.js followed) */
  const listUnder = (id, mark) => { const f = lists.get(id); return f && f.mm && markOf(f) === mark ? f.mm : null; };
  return { look, unlook, gone, recheck, listUnder, counts: () => ({ terminals: terms.size, lists: lists.size, watches: [...lists.values()].filter((f) => f.watcher).length }) };
}

/** ONE a hub: made where the sockets are served (src/ws-handler.js); its readers ask by these */
let installed = null;
const install = (one) => { installed = one; return one; };
module.exports = { create, install, openList, findFile, leftWaiting, lastRows, convOf, blindTo, hasCards, MARK, KEEP_MS, ANEW_MS, GAP_BYTES, FAR_MS, FAR_QUIET_MS, FAR_MOST_MS, SLOW_MS, recheck: () => { if (installed) installed.recheck(); }, listUnder: (id, mark) => (installed ? installed.listUnder(id, mark) : null), counts: () => (installed ? installed.counts() : null) };
