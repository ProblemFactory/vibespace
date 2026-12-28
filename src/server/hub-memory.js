'use strict';
/**
 * THE HUB's OWN MEMORY, SAID TO A PERSON — the I/O half (主开发 r12251 / r12252; lane hub-loop-stalls). The decisions and the words are
 * PURE src/hub-memory.js; this module files the two For-you items, keeps the MARK and reads the previous run's mark once.
 *
 *  · onReading(main) — handed by the memory census (src/server/memory-sampler.js onReading, every 60 s) with the heap's use and limit:
 *    the episode's step (HM.episodeStep); at its OPEN one For-you item «hub-memory» (itemKey: one item, edited in place once at
 *    URGENT_FRAC while it is still open), at its CLOSE the item resolved; the journal's lines by ids and counts only. The mark's
 *    reading is written only when HM.worthWriting says so (r12252 (4): moved by a tenth of the bound, a band crossed, or an hour).
 *  · boot() — at the listen, OFF the listen's turn (a setImmediate; no boot step waits): the previous run's mark read ASYNC, judged by
 *    HM.endVerdict, said (journal always; the item «hub-end» when FILE_END_ITEM), an item «hub-memory» a previous run left open resolved;
 *    THEN this run's own mark written. A throwaway hub (VIBESPACE_SKIP_AGENT_HOOKS: a lane's or a suite's) files no end item (said in
 *    its journal line): a suite that ends its hub by a kill reads no new item at its next start.
 *  · stop() — the shutdown, just BEFORE the store writer's beginExit: `stoppedAt`, rank 0, landed by its exitFlush({only:'rank0'}).
 *    crash() — the crash road (uncaughtException), just before its beginExit({crash:true}): `crashedAt`, rank 0.
 * EVERY write goes through the store writer (data/hub-run.json, name «hub-run.write»); nothing here writes on the loop.
 */
const path = require('path');
const fs = require('fs'), fsp = fs.promises;
const crypto = require('crypto');
const HM = require('../hub-memory.js');

const MARK_FILE = 'hub-run.json';

async function procFactsDefault() {
  let starttime = null, bootId = null;
  try { const t = await fsp.readFile('/proc/self/stat', 'utf8'); const i = t.lastIndexOf(') '); const f = i >= 0 ? t.slice(i + 2).split(' ') : []; const st = Number(f[19]); starttime = Number.isFinite(st) ? st : null; } catch { }
  try { bootId = (await fsp.readFile('/proc/sys/kernel/random/boot_id', 'utf8')).trim() || null; } catch { }
  return { pid: process.pid, starttime, bootId };
}

function create({
  dataDir, getUserTodos = () => null, sessions = () => [], weightOf = () => 0, barOf = () => undefined, releaseState = () => null, version = null,   // barOf (r12372 M-A): the release's own bar for one conversation
  freeOf = null, writer = () => require('../store-writer.js').storeWriter(), log = console, now = () => Date.now(), readText = (f) => fsp.readFile(f, 'utf8'),
  procFacts = procFactsDefault, throwaway = !!process.env.VIBESPACE_SKIP_AGENT_HOOKS,
  fileHeapItem = HM.FILE_HEAP_ITEM, fileEndItem = HM.FILE_END_ITEM, schedule = (fn) => setImmediate(fn),
} = {}) {
  const file = path.join(String(dataDir || '.'), MARK_FILE);
  let ep = null, itemId = null, doc = null, landed = null, booted = false, bootP = null, pending = null, ended = false;
  let lastItemAt = null, markOwed = false;   // markOwed: a heap item's time rides this reading's ONE mark write   // r12372 S3: the last heap item filed (this run's, or the previous run's mark's) — at most ONE in HEAP_ITEM_SPAN_MS
  const say = (lvl, line) => { try { (log[lvl] || log.log).call(log, line); } catch { } };
  const todos = () => { try { return getUserTodos(); } catch { return null; } };

  // B-574d U2b (主开发 r16135 / r18249): ONE FIELD MORE, `readings`: how the accounts' readings stand (src/readings-proof.js). Its word is its owner's
  // (src/server/readings-mark.js), asked at the moment the bytes are made: `word(stopping)`. A process with no owner of it (another hub keeps the ledger) never writes the field
  let word = null, met = null, carried, others = false, onLanded = null, before = false;   // `met` { prev }: what `begin` read, handed to the boot's own step · `carried`: the field as a process that does not own it met it, left as it is · `onLanded`: told once, by the first landing · `before`: `doc` is the record of the run before (stop)
  /** another process keeps the ledger: the field is that one's. This one hands on what it met, and where it met none, that somebody is at work */
  const leave = () => { others = true; };
  /** THE START'S FIRST WRITE, before a reading is taken: the record of the run before is read once and written back with `readings` at work, waited for `waitMs` at the
   *  most → { prev: the record · null: not there, or not to be read, landed } */
  function begin({ word: ask, waitMs = 1500, onLanded: told = null }) {
    let prev = null; try { prev = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { prev = null; }
    if (!prev || typeof prev !== 'object') prev = null;
    word = ask; onLanded = told;
    const W = writer(); if (doc) { write({ rank0: true }); return { prev, landed: !W.pending(file) }; }   // the ledger taken over in the middle of this run: the record is this hub's own from here, with the word in it
    met = { prev }; const text = JSON.stringify({ ...(prev || {}), readings: ask(false) }) + '\n';
    try { W.dirty(file, { name: 'hub-run.write', mode: 0o600, makeDir: true, rank: 0, debounceMs: 0, produce: () => text, onWritten: beginLanded }); if (waitMs > 0) W.flushSync([file], { budgetMs: waitMs, waitedBy: 'the start' }); } catch (e) { say('warn', `[memory] the hub's mark was not handed to the store writer: ${(e && (e.code || e.name)) || 'error'}`); }
    return { prev, landed: !W.pending(file) };
  }
  const beginLanded = (ok) => { if (!ok || !onLanded) return; const f = onLanded; onLanded = null; try { f(); } catch { } };
  /** the readings' word is another one now (the stop's last pass has landed them): the mark of a stop is owed again */
  function again() { if (word && ended) write({ rank0: true }); }

  function write({ rank0 = false } = {}) {
    if (!doc) return false;
    if (!before) doc.writtenAt = now();
    const snap = JSON.stringify(doc) + '\n', text = () => (word || carried !== undefined ? JSON.stringify({ ...JSON.parse(snap), readings: word ? word(ended) : carried }) + '\n' : snap);
    const reading = doc.last ? { ...doc.last } : null;
    try {
      writer().dirty(file, { name: 'hub-run.write', mode: 0o600, makeDir: true, ...(rank0 ? { rank: 0, debounceMs: 0 } : {}), produce: text,
        onWritten: (ok) => { if (ok && reading) landed = reading; beginLanded(ok); } });
      return true;
    } catch (e) { say('warn', `[memory] the hub's mark was not handed to the store writer: ${(e && e.message) || e}`); return false; }
  }

  function file_(key, item, itemKey) {
    const t = todos(); if (!t) return null;
    try { const r = t.add(key, { origin: 'server', kind: 'notice', urgency: key === HM.ITEM_KEY ? 'high' : 'normal', by: 'agent', sessionName: 'Memory', text: item.text, detail: item.detail, i18n: item.i18n, itemKey });
      return (r && (r.id || (r.item && r.item.id))) || null; }
    catch (e) { say('warn', `[memory] the For-you item ${key} was not filed: ${(e && e.message) || e}`); return null; }
  }
  const stillOpen = (id) => { const t = todos(); try { const it = t && id ? t.get(id) : null; return !!(it && it.status === 'open' && !it.clearedAt); } catch { return false; } };

  /** r12372 M-A: the conversations WITH the release's own bar, the act TRUE for the ones it names (the names follow the act), and the time
   *  it was read (S2) — asked at an episode's open and once at nine tenths, never each minute */
  function heapWords(main, urgent, at) {
    let all = []; try { all = HM.weighed(sessions(), weightOf, barOf, freeOf); } catch { all = []; }
    let rel = null; try { rel = releaseState(); } catch { rel = null; }
    const act = HM.actOf(rel, all);
    const heavy = all.slice(0, HM.HEAVY_N).map(({ id, name, chars }) => ({ id, name, chars }));   // the journal's: ids and counts, the heaviest of all
    return { heavy, act, item: HM.heapItem({ used: main.heapUsed, limit: main.heapLimit, heavy: HM.namedFor(act, all), act, urgent, readAt: at }) };
  }

  /** one census reading (the sampler's main isolate figures) */
  function onReading(main) {
    if (!main || !(Number(main.heapLimit) > 0)) return null;
    const at = now();
    const r = HM.episodeStep(ep, { used: main.heapUsed, limit: main.heapLimit, at });
    ep = r.state;
    if (r.open) {
      const { heavy, item } = heapWords(main, !!ep.urgentSaid, at);   // opened already at or past URGENT_FRAC: the close-to-its-bound words at once
      // r12372 S3: at most ONE heap item in HEAP_ITEM_SPAN_MS (a heap hovering between the marks opens an episode about every half hour) — an
      // episode inside that span says its journal line only
      const spanned = lastItemAt != null && at - lastItemAt < HM.HEAP_ITEM_SPAN_MS && !ep.urgentSaid;   // r12379 (2): an episode that opens at nine tenths already files, span or not
      itemId = fileHeapItem && !spanned ? file_(HM.ITEM_KEY, item, `${HM.ITEM_KEY}:${ep.episode}`) : null;
      if (itemId) { lastItemAt = at; if (doc) { doc.heapItemAt = at; markOwed = true; } }
      say('warn', HM.heapLine({ episode: ep.episode, used: main.heapUsed, limit: main.heapLimit, heavy, filed: !fileHeapItem ? 'not filed (switched off)' : spanned ? 'not filed (one item in six hours: the last at ' + HM.timeOf(lastItemAt) + ')' : itemId ? 'filed' : 'NOT filed' }));
    } else if (r.urgent) {
      // the ONE edit in place: only while the person has not cleared or resolved it (a re-file would reopen a resolved item)
      if (fileHeapItem && itemId && stillOpen(itemId)) { const { item } = heapWords(main, true, at); file_(HM.ITEM_KEY, item, `${HM.ITEM_KEY}:${ep.episode}`); }
      // r12379 (2): THE SPAN NEVER SILENCES NINE TENTHS — an episode whose first mark the span held files its item ONCE here (the urgent words)
      else if (fileHeapItem && !itemId) { const { heavy, item } = heapWords(main, true, at); itemId = file_(HM.ITEM_KEY, item, `${HM.ITEM_KEY}:${ep.episode}`); if (itemId) { lastItemAt = at; if (doc) { doc.heapItemAt = at; markOwed = true; } } say('warn', HM.heapLine({ episode: ep.episode, used: main.heapUsed, limit: main.heapLimit, heavy, filed: itemId ? 'filed at nine tenths (the six-hour span holds only the first mark)' : 'NOT filed' })); }
    } else if (r.close) {
      const t = todos();
      if (t && itemId && stillOpen(itemId)) { try { t.setStatus(itemId, 'done', 'agent'); } catch { } }
      itemId = null;
      say('log', HM.closeLine({ episode: ep.episode, used: main.heapUsed, limit: main.heapLimit }));
    }
    // THE MARK's reading (r12252 (4))
    const reading = { at, heapUsed: Number(main.heapUsed) || 0, heapLimit: Number(main.heapLimit) || 0, rss: Number(main.rss) || null };
    if (!booted) { pending = reading; return r; }
    if (!ended && (markOwed || HM.worthWriting(landed, reading, at))) {
      markOwed = false;
      let ids = []; try { ids = HM.heaviest(sessions(), weightOf).map((h) => ({ id: h.id, chars: h.chars })); } catch { ids = []; }
      doc.last = { ...reading, heaviest: ids };
      write();
    }
    return r;
  }

  async function bootRun() {
    let prev = null, self = null, v = null;
    try {   // r12372 S5: whatever this start's own step meets, THIS run's mark is written (finally, below) — a failed step never says the previous end again at every start
    if (met) prev = met.prev; else try { prev = JSON.parse(await readText(file)); } catch { prev = null; }   // none, unreadable or not JSON: no mark stands
    if (!word) carried = prev && typeof prev === 'object' && prev.readings !== undefined ? prev.readings : others ? 'running' : undefined;
    self = await procFacts();
    if (prev && Number(prev.heapItemAt) > 0) lastItemAt = Number(prev.heapItemAt);   // r12372 S3: the six-hour span crosses a restart
    v = HM.endVerdict(prev, self);
    if (v) {
      const names = (() => {
        if (!v.near || !v.last || !Array.isArray(v.last.heaviest)) return '';
        const byId = new Map(); try { for (const [id, s] of sessions()) byId.set(String(id), s); } catch { }
        return v.last.heaviest.map((h) => byId.get(String(h.id))).filter(Boolean).map((s) => String(s.name || s.webuiName || '')).filter(Boolean).join(', ');
      })();
      let filed = 'not filed (switched off)';
      if (fileEndItem && throwaway) filed = 'not filed (a throwaway hub)';
      else if (fileEndItem) filed = file_(HM.END_KEY, HM.endItem(v, names), HM.END_KEY) ? 'filed' : 'NOT filed';
      say('warn', HM.endLine(v, filed));
    }
    // an item «hub-memory» a previous run left open: its episode ended with that run
    const t = todos();
    if (t && typeof t.idsWhere === 'function') {
      try { for (const id of t.idsWhere((i) => i.sessionKey === HM.ITEM_KEY && i.status === 'open' && i.id !== itemId)) t.setStatus(id, 'done', 'agent'); } catch { }
    }
    } finally {
      if (!self) self = { pid: process.pid, starttime: null, bootId: null };
      doc = HM.startDoc({ runId: crypto.randomBytes(6).toString('hex'), pid: self.pid, starttime: self.starttime, bootId: self.bootId, startedAt: now(), version });
      if (lastItemAt != null) doc.heapItemAt = lastItemAt;
      if (pending) { doc.last = { ...pending, heaviest: [] }; pending = null; }
      booted = true;
      write();
    }
    return v;
  }
  /** at the listen: off its turn, never awaited by a boot step */
  function boot() {
    if (bootP) return bootP;
    bootP = new Promise((resolve) => schedule(() => bootRun().then(resolve, (e) => { say('warn', `[memory] the previous run's mark was not read: ${(e && e.message) || e}`); booted = true; resolve(null); })));
    return bootP;
  }
  /** a stop before the boot's own step: what lies on the disk is the record of the run BEFORE, and that one's end is still to be told. The readings' word alone goes into it */
  function stop() { if (!doc && word && !ended) { doc = { ...((met && met.prev) || {}) }; before = true; } if (!doc || ended) return; ended = true; if (!before) doc.stoppedAt = now(); write({ rank0: true }); }
  function crash() { if (!doc || ended) return; ended = true; doc.crashedAt = now(); write({ rank0: true }); }

  return { onReading, begin, leave, again, boot, stop, crash, state: () => ({ episode: ep, itemId, doc: doc ? { ...doc } : null, landed }), file };
}

module.exports = { create, MARK_FILE };
