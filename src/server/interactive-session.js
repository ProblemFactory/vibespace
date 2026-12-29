'use strict';
// THE HUB'S HALF OF AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)): one a conversation, for as long as the
// hub runs, between its wrapper (data/bin/interactive-wrapper.js, inside dtach) and the pages that look at it. It passes the screen on
// UNREAD: a row of the screen is a finished string of the wrapper, nothing here parses, keeps or logs one. What it does read are the
// wrapper's kept lines, each with a running number: a number left out is fetched from the wrapper's journal (or, where that is short, from
// the wrapper itself) before anything newer is told, so a restart of the hub, or output that nobody read, loses no call and no end of a plan.
// Whoever holds one says what becomes of the terminal between the two: `joined` before the first bytes of a new one are fed, `hello` when it
// has spoken (dtach takes nothing earlier), `parted` when it broke and is made anew, `gone` when the wrapper is no more.
// NOTHING IS WAITED FOR WITHOUT AN END: a disk that does not come back, a line that was lost, a wrapper that says nothing.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const W = require('../interactive-words.js');

const SCREEN = /^\{"type":"(rows|snapshot)","n":(\d+),"rev":(\d+),"size":(\d+),/;   // the two frames passed on as they came; `n` = the last kept line before them, `size` = the letters behind this head
const DTACH = /^(?:\x1b\[H\x1b\[J)+/;                      // what dtach prints when a hub attaches: it stands on our first line
const LINE_MAX = 9 * 1024 * 1024, BIG = 32 * 1024;         // a line of the wrapper (a call's body has 8 at most) · a frame above this goes by a file: a terminal drops letters of a long line
const PAGE_MAX = 128 * 1024, PAGE_LOW = 32 * 1024;         // so much may wait unsent for a page before it counts as slow · so little, and it has caught up (others write on the same socket: it is never quite empty)
const KEYS_MS = 8000, SLOW_MS = 1000, AGAIN_MS = 10000, HELLO_MS = 3000, DISK_MS = 5000;   // a wrapper that says nothing to a key (it may need five itself, behind a program that prints without end) · how often a page that waits is looked at again · a wrapper that says nothing to «again», to «hello» (then twice as long each time) · a disk that does not answer

/** the same promise, but not for longer than the disk may take */
function inTime(p, ms) { let timer; return Promise.race([p, new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new Error('no answer'), { code: 'ETIMEDOUT' })), ms); timer.unref?.(); })]).finally(() => clearTimeout(timer)); }
/** which wrapper is it: the program it started, never seen twice */
const whoOf = (f) => (f && f.pid ? [f.pid, f.birth, f.boot].join('/') : '');

/** `write(text)` = to the wrapper's terminal; it may throw, or say false, while there is none · `journal` = the path of the wrapper's journal ·
 *  `told(frame)` = one kept line, each once and in order (a line counts as told also where its reader throws) · what goes to the
 *  journal (`log`) is never a row of a screen · `heard`, `who` = the number up to which an earlier hub heard this wrapper, and which one it was (its `state()`) */
function create({ sessionId, write, journal, told = () => { }, log = () => { }, read = (file) => fs.promises.readFile(file), heard = 0, who = '', keysMs = KEYS_MS, slowMs = SLOW_MS, diskMs = DISK_MS, helloMs = HELLO_MS }) {
  const pages = new Map(), waits = new Map();   // page → the number of the screen it has; null = it waits for a whole one · id → who waits for its answer
  let slowTimer = null, helloTimer = null, asked = 0, rest = '', tooLong = false, last = heard, lost = 0, queue = Promise.resolve(), over = false, now = null, filing = null, files = [];
  let here = false, joins = 0, again = '', met = !who, shown = 0, catching = 0, skipped = false;   // its terminal stands · how many stood so far · the question for lines that is under way · it is known to be the wrapper that was heard · the number of the last screen passed on · lines are being looked for · a screen was let go meanwhile
  const newId = () => 'p' + crypto.randomBytes(9).toString('base64url'), breathe = () => new Promise((r) => setImmediate(r));

  // ── to the wrapper ──
  /** one frame, on a line of its own: whatever else was typed into that terminal stands on another. → did the terminal take it */
  function put(text) { try { return write(`\n${text}\n`) !== false; } catch (e) { log(`the wrapper's terminal took nothing: ${(e && (e.code || e.name)) || 'an error'}`); return false; } }
  /** → the same, or a promise of it: a big frame goes by a file, and what is said behind it waits for it */
  function hand(frame) {
    if (over) return false; const text = JSON.stringify(frame), big = Buffer.byteLength(text) > BIG; if (!big && !filing) return put(text);
    const mine = (filing || Promise.resolve()).then(async () => {
      if (!big) return put(text); const name = `${path.basename(journal)}.ask-${newId()}`, file = path.join(path.dirname(journal), name), about = frame.call ? { call: frame.call } : frame.id ? { id: frame.id } : {};
      const written = fs.promises.writeFile(file, text, { mode: 0o600 }); let went = false;
      try { await inTime(written, diskMs); went = !over && put(JSON.stringify({ type: 'file', name, ...about })); } finally { if (went) files = [...files, file].slice(-50); else written.catch(() => { }).then(() => away(file)); }   // it holds the person's words: one nobody reads does not stay
      return went;
    }).catch((e) => { log(`a big frame found no file: ${(e && (e.code || e.name)) || 'an error'}`); return false; });
    filing = mine; mine.then(() => { if (filing === mine) filing = null; }); return mine;
  }
  const away = (file) => fs.promises.unlink(file).catch(() => { });
  const settle = (id, o) => { const w = waits.get(id); if (w) w(o); };
  /** a frame that is answered → its answer, always: { type: 'silent' } where none came in `ms` */
  function ask(frame, ms) {
    const { id } = frame, no = (code, why) => ({ type: 'refused', id, asked: frame.type, code, why }); if (over) return Promise.resolve({ type: 'exit', id }); if (waits.has(id)) return Promise.resolve(no('twice', 'this is asked already'));
    return new Promise((done) => {
      const timer = setTimeout(() => settle(id, { type: 'silent', id, code: 'no-answer' }), ms); timer.unref?.();
      waits.set(id, (o) => { clearTimeout(timer); waits.delete(id); done(o); });
      Promise.resolve(hand(frame)).then((went) => { if (!went) settle(id, no('no-wrapper', 'the wrapper is not there right now')); });
    });
  }

  // ── to the pages ──
  const send = (page, raw) => { try { page.send(`{"type":"interactive-screen","sessionId":${JSON.stringify(sessionId)},"frame":${raw}}`); return true; } catch { pages.delete(page); return false; } };
  const toAll = (raw) => { for (const page of [...pages.keys()]) send(page, raw); };
  /** a screen, or a change of one. Who waits for a whole one gets nothing else; who has followed the changes needs none; a page that reads slower
   *  than the program writes waits for a whole one until it has read: a frame is never queued behind frames nobody will look at */
  function toPages(raw, whole, rev) {
    shown = rev; if (whole) asked = 0;
    for (const [page, has] of [...pages]) {
      if (page.bufferedAmount > PAGE_MAX) pages.set(page, null); else if (!whole && has !== null && has !== rev - 1) pages.set(page, null);   // a change for another screen than the one it has
      else if ((whole ? has !== rev : has !== null) && send(page, raw)) pages.set(page, rev);
    }
    lookAgain();
  }
  /** what the pages have is not what stands: each gets a whole one */
  function astray() { for (const page of pages.keys()) pages.set(page, null); asked = 0; lookAgain(); }
  function wholeOne() { if (over || !here || (asked && performance.now() - asked < 2 * slowMs)) return; asked = performance.now(); hand({ type: 'snapshot' }); }
  function lookAgain() { if (over || slowTimer || ![...pages.values()].includes(null)) return; slowTimer = setTimeout(() => { slowTimer = null; if ([...pages].some(([page, has]) => has === null && !(page.bufferedAmount > PAGE_LOW))) wholeOne(); lookAgain(); }, slowMs); slowTimer.unref?.(); }

  // ── from the wrapper ──
  /** the lines of the journal behind number `from`, up to and with `to`. They stand in it in their order, so it is looked at from its end and only what
   *  is missing is read as lines. null = it could not be read (one that is not there holds nothing) */
  async function fromJournal(from, to, ms = diskMs) {
    const out = []; let b, since = 0; try { b = await inTime(read(journal), ms); } catch (e) { log(`the journal could not be read: ${(e && (e.code || e.name)) || 'an error'}`); return e && e.code === 'ENOENT' ? out : null; }
    for (let end = b.length; end > 0;) {
      const at = b.lastIndexOf(10, end - 1) + 1, n = Number((/^\{"n":(\d+),/.exec(b.toString('latin1', at, Math.min(end, at + 24))) || [])[1]); if (n <= from) break;
      if (n <= to) try { out.push(JSON.parse(b.toString('utf8', at, end))); } catch { }   // the last line may be cut in the middle: it comes over the stream
      if ((since += end - at) > 256 * 1024) { since = 0; await breathe(); }   // long lines: the loop has others to serve
      end = at - 1;
    }
    return out.reverse();
  }
  /** THE WHOLE OF ONE CALL, as the program made it: what the pages have of it may be cut. It stands in the journal for as long as it is held → its line, or null */
  async function callOf(id) {
    let b; try { b = await inTime(read(journal), diskMs); } catch (e) { log(`the journal could not be read: ${(e && (e.code || e.name)) || 'an error'}`); return null; }
    const its = `,"type":"call","id":${Number(id)},`;
    for (let at = b.lastIndexOf(its); at >= 0; at = at ? b.lastIndexOf(its, at - 1) : -1) { const from = at ? b.lastIndexOf(10, at - 1) + 1 : 0, to = b.indexOf(10, at); if (/^\{"n":\d+$/.test(b.toString('latin1', from, at)) && to > 0) try { return JSON.parse(b.toString('utf8', from, to)); } catch { return null; } }
    return null;
  }
  function lose(to) { const missing = { type: 'missing', from: last + 1, to }, count = to - last; lost += count; last = to; log(`${Number(count)} lines of the wrapper are in no journal any more`); tell(missing); }
  function one(o, final = here) {
    if (o.n <= last) return;   // told already, by the journal or by the stream
    if (o.n > last + 1) { if (!final) return; lose(o.n - 1); }   // while its terminal is gone nothing is given up: with the next one the wrapper is asked again
    last = o.n; tell(o);
  }
  function tell(o) {
    if (typeof o.id === 'string' && (o.type === 'refused' || o.type === 'pressed' || (o.type === 'play' && o.state !== 'begun'))) settle(o.id, o);
    if (o.type === 'facts') who = whoOf(o) || who; if (o.type === 'exit') finish();
    try { told(o); } catch (e) { log(`a told line broke its reader: ${(e && (e.code || e.name)) || 'an error'}`); }
  }
  function finish() { if (over) return; over = true; clearTimeout(helloTimer); for (const f of files) away(f); files = []; toAll('{"type":"ended"}'); for (const id of [...waits.keys()]) settle(id, { type: 'exit', id }); }
  const inOrder = (f) => { queue = queue.then(f).catch((e) => log(`a line of the wrapper broke: ${(e && (e.code || e.name)) || 'an error'}`)); return queue; };
  /** everything up to number `n` is told, or named as missing: first from the journal, then from the wrapper, which says so much at a time. While its
   *  terminal is gone, or where another one stands by now, nothing is given up: the wrapper is asked again behind its next «now» */
  async function catchUp(n, { alive = true } = {}) {
    if (n <= last || (alive && !here)) return; catching++; try { await reach(n, alive); } finally { if (!--catching && skipped) { skipped = false; if (pages.size && alive && here && !over) { astray(); wholeOne(); } } }
  }
  async function reach(n, alive) {
    const life = joins, stands = () => !alive || (here && life === joins);
    let got = await fromJournal(last, n), k = 0, at = last + 1; for (let m = 2; !alive && !got && m <= 4; m *= 2) got = await fromJournal(last, n, m * diskMs);   // the wrapper is no more: they stand nowhere else, and a slow disk gets its time
    const have = new Map((got || []).map((o) => [o.n, o]));
    while (alive && stands()) {
      while (have.has(at)) at++; if (at > n) break; let to = at; while (to < n && !have.has(to + 1)) to++;
      const { lines } = await ask({ type: 'again', id: (again = newId()), from: at, to }, AGAIN_MS); again = ''; if (!Array.isArray(lines)) break;
      const more = lines.filter((o) => o && o.n >= at && o.n <= to); if (more.length) for (const o of more) have.set(o.n, o); else at = to + 1;
    }
    for (const o of [...have.values()].sort((a, b) => a.n - b.n)) { one(o, stands()); if (++k % 200 === 0) await breathe(); }
    if (alive && stands() && last < n) lose(n); if (!alive && !got) { lost++; tell({ type: 'missing', from: last + 1, to: null }); }   // nobody knows how many
  }

  function line(l) {
    const life = joins, same = () => here && life === joins;           // is the terminal it came over still the one that stands
    if (l[0] === '\x1b') l = l.replace(DTACH, '');
    if (l[0] !== '{') return;                                          // what the terminal itself says between our lines
    const s = SCREEN.exec(l.slice(0, 100)); if (s) { if (l.length - s[0].length !== Number(s[4])) { log('a screen of the wrapper came torn'); astray(); return; } if (!met) return; if (catching) { skipped = true; return; } inOrder(async () => { await catchUp(Number(s[2])); if (same()) toPages(l, s[1] === 'snapshot', Number(s[3])); }); return; }   // behind the kept lines that came before it. While lines are looked for the screens are let go: the one behind them all is asked for
    let o; try { o = JSON.parse(l); } catch { log('a line of the wrapper is no frame'); return; }
    if (o.type === 'again') { settle(o.id, o); return; }               // somebody in the queue waits for it
    if (o.n === undefined && Object.prototype.hasOwnProperty.call(W.ASKS, o.type)) return;   // a frame of our own: until the wrapper stands, its terminal gives back what comes
    if (!Number.isInteger(o.n) || !Object.prototype.hasOwnProperty.call(W.TOLD, o.type)) { log('the wrapper says something nobody knows'); return; }
    if (o.type === 'now') { clearTimeout(helloTimer); helloTimer = null; met = true; inOrder(async () => { const is = whoOf(o.facts); if (o.n < last || (who && is && is !== who)) { log(`another wrapper than the one that was heard up to ${Number(last)}`); last = 0; } who = is || who; await catchUp(o.n); now = { n: o.n, facts: o.facts, playing: o.playing, held: (o.held || []).map(({ body, ...more }) => more) }; tell(o); }); return; }
    if (!W.TOLD[o.type].kept && o.type !== 'upto' && o.type !== 'line') { log('a line of the wrapper has a head nobody knows'); return; }
    if (!met) return;                                                  // whose lines these are is not known yet: they stand in the journal, and its answer to «hello» says up to where
    if (o.type === 'upto') { inOrder(async () => { await catchUp(o.n); if (same() && Array.isArray(o.lines)) for (const l of o.lines) if (Array.isArray(l) && l.length === 2 && l.every((x) => typeof x === 'string')) tell({ type: 'line', n: o.n, name: l[0], text: l[1] }); if (Number.isInteger(o.rev) && o.rev !== shown && pages.size) astray(); }); return; }
    if (o.type === 'line') { inOrder(async () => { await catchUp(o.n); if (same()) tell(o); }); return; }   // as it stands now, kept nowhere
    inOrder(async () => { if (o.n > last + 1) await catchUp(o.n - 1); one(o, same()); });
  }

  /** «here I am», till the wrapper has answered; whoever looks gets a whole screen behind it (for the wrapper nobody looks from then on) */
  function greet(ms) { clearTimeout(helloTimer); if (over || !here) return; hand({ type: 'hello', id: newId() }); asked = 0; if (pages.size) { for (const page of pages.keys()) pages.set(page, null); wholeOne(); } helloTimer = setTimeout(greet, ms, Math.min(60000, 2 * ms)); helloTimer.unref?.(); }

  return {
    /** what came from the wrapper, cut anywhere */
    feed(text) {
      let from = 0;
      for (let at; (at = text.indexOf('\n', from)) >= 0; from = at + 1) { const l = rest + text.slice(from, at), skip = tooLong; rest = ''; tooLong = false; if (skip) log('a line of the wrapper is too long'); else line(l.endsWith('\r') ? l.slice(0, -1) : l); }
      rest += text.slice(from); if (rest.length > LINE_MAX) { rest = ''; tooLong = true; }
    },
    /** a (new) terminal to the wrapper stands and nothing of it was fed: half a line of the one before is no beginning of its first */
    joined() { rest = ''; tooLong = false; asked = 0; here = true; joins++; },
    /** …and it has spoken: the wrapper answers `now`, with the number of its last kept line; who looks gets a whole screen */
    hello() { here = true; greet(helloMs); },
    /** the terminal broke, another one will come: the pages say so; of a key that waited nobody knows. A plan plays on, its end is heard by the next `hello` */
    parted() { rest = ''; tooLong = false; asked = 0; here = false; clearTimeout(helloTimer); settle(again, { type: 'parted' }); for (const page of [...pages.keys()]) if (send(page, '{"type":"away"}')) pages.set(page, null); },
    /** the wrapper is no more, and may not have said so: what stands in its journal is told, then it is over */
    gone() { return inOrder(async () => { if (!over) await catchUp(Infinity, { alive: false }); finish(); }); },
    /** a page looks at the screen; it gets a whole one first */
    look(page) { pages.set(page, null); if (!here) send(page, '{"type":"away"}'); wholeOne(); lookAgain(); },
    leave(page) { if (pages.delete(page) && !pages.size && !over) { asked = 0; hand({ type: 'away' }); } },
    /** a plan → its end: { type: 'play', state: 'done' | 'stopped' | 'halted', … } | { type: 'refused', code, why } | { type: 'exit' } | { type: 'silent' }: nobody knows, and
     *  what is left of it is called off: it presses nothing when nobody waits for it any more */
    play(steps, id = newId()) { const wrong = W.wrongSteps(steps); return wrong ? Promise.resolve({ type: 'refused', id, asked: 'play', code: 'wrong-plan', why: wrong }) : ask({ type: 'play', id, steps }, W.longest(steps) + keysMs).then((r) => { if (r.type === 'silent') hand({ type: 'halt', id }); return r; }); },
    halt(id) { return hand({ type: 'halt', id }); },
    /** a PERSON's keys: whoever calls this has proven one (ws-handler, `ws._personPage`). `seen` = the number of the screen they were pressed on · `now` = no look at the screen first: a Stop, which is wanted just where a program prints on and the machine has no time. It is wanted for as long as whoever pressed waits, and not at a turn behind that. (A wrapper that does not know the two words gets a key as any other) */
    keys(bytes, { seen, now: atOnce, id = newId() } = {}) { return ask({ type: 'keys', id, bytes, ...(seen === undefined ? {} : { seen }), ...(atOnce === true && ((now && now.facts && now.facts.caps && now.facts.caps.keys) || []).includes('until') ? { now: true, until: Date.now() + keysMs } : {}) }, keysMs); },
    answer(call, body) { return hand(body === undefined ? { type: 'let-go', call } : { type: 'answer', call, body }); },
    callOf,
    state: () => ({ heard: last, who, lost, over, looking: pages.size, now }),
    settled: () => queue,
  };
}

module.exports = { create };
