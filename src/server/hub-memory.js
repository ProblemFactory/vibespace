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
const fsp = require('fs').promises;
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
  dataDir, getUserTodos = () => null, sessions = () => [], weightOf = () => 0, releaseState = () => null, version = null,
  writer = () => require('../store-writer.js').storeWriter(), log = console, now = () => Date.now(), readText = (f) => fsp.readFile(f, 'utf8'),
  procFacts = procFactsDefault, throwaway = !!process.env.VIBESPACE_SKIP_AGENT_HOOKS,
  fileHeapItem = HM.FILE_HEAP_ITEM, fileEndItem = HM.FILE_END_ITEM, schedule = (fn) => setImmediate(fn),
} = {}) {
  const file = path.join(String(dataDir || '.'), MARK_FILE);
  let ep = null, itemId = null, doc = null, landed = null, booted = false, bootP = null, pending = null, ended = false;
  const say = (lvl, line) => { try { (log[lvl] || log.log).call(log, line); } catch { } };
  const todos = () => { try { return getUserTodos(); } catch { return null; } };

  function write({ rank0 = false } = {}) {
    if (!doc) return false;
    doc.writtenAt = now();
    const text = JSON.stringify(doc) + '\n';
    const reading = doc.last ? { ...doc.last } : null;
    try {
      writer().dirty(file, { name: 'hub-run.write', mode: 0o600, makeDir: true, ...(rank0 ? { rank: 0, debounceMs: 0 } : {}), produce: () => text,
        onWritten: (ok) => { if (ok && reading) landed = reading; } });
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

  function heapWords(main, urgent) {
    let heavy = []; try { heavy = HM.heaviest(sessions(), weightOf); } catch { heavy = []; }
    let rel = null; try { rel = releaseState(); } catch { rel = null; }
    return { heavy, item: HM.heapItem({ used: main.heapUsed, limit: main.heapLimit, heavy, act: HM.actOf(rel), urgent }) };
  }

  /** one census reading (the sampler's main isolate figures) */
  function onReading(main) {
    if (!main || !(Number(main.heapLimit) > 0)) return null;
    const at = now();
    const r = HM.episodeStep(ep, { used: main.heapUsed, limit: main.heapLimit, at });
    ep = r.state;
    if (r.open) {
      const { heavy, item } = heapWords(main, !!ep.urgentSaid);   // opened already at or past URGENT_FRAC: the close-to-its-bound words at once
      itemId = fileHeapItem ? file_(HM.ITEM_KEY, item, `${HM.ITEM_KEY}:${ep.episode}`) : null;
      say('warn', HM.heapLine({ episode: ep.episode, used: main.heapUsed, limit: main.heapLimit, heavy, filed: fileHeapItem ? (itemId ? 'filed' : 'NOT filed') : 'not filed (switched off)' }));
    } else if (r.urgent) {
      // the ONE edit in place: only while the person has not cleared or resolved it (a re-file would reopen a resolved item)
      if (fileHeapItem && itemId && stillOpen(itemId)) { const { item } = heapWords(main, true); file_(HM.ITEM_KEY, item, `${HM.ITEM_KEY}:${ep.episode}`); }
    } else if (r.close) {
      const t = todos();
      if (t && itemId && stillOpen(itemId)) { try { t.setStatus(itemId, 'done', 'agent'); } catch { } }
      itemId = null;
      say('log', HM.closeLine({ episode: ep.episode, used: main.heapUsed, limit: main.heapLimit }));
    }
    // THE MARK's reading (r12252 (4))
    const reading = { at, heapUsed: Number(main.heapUsed) || 0, heapLimit: Number(main.heapLimit) || 0, rss: Number(main.rss) || null };
    if (!booted) { pending = reading; return r; }
    if (!ended && HM.worthWriting(landed, reading, at)) {
      let ids = []; try { ids = HM.heaviest(sessions(), weightOf).map((h) => ({ id: h.id, chars: h.chars })); } catch { ids = []; }
      doc.last = { ...reading, heaviest: ids };
      write();
    }
    return r;
  }

  async function bootRun() {
    let prev = null;
    try { prev = JSON.parse(await readText(file)); } catch { prev = null; }   // none, unreadable or not JSON: no mark stands
    const self = await procFacts();
    const v = HM.endVerdict(prev, self);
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
    doc = HM.startDoc({ runId: crypto.randomBytes(6).toString('hex'), pid: self.pid, starttime: self.starttime, bootId: self.bootId, startedAt: now(), version });
    if (pending) { doc.last = { ...pending, heaviest: [] }; pending = null; }
    booted = true;
    write();
    return v;
  }
  /** at the listen: off its turn, never awaited by a boot step */
  function boot() {
    if (bootP) return bootP;
    bootP = new Promise((resolve) => schedule(() => bootRun().then(resolve, (e) => { say('warn', `[memory] the previous run's mark was not read: ${(e && e.message) || e}`); booted = true; resolve(null); })));
    return bootP;
  }
  function stop() { if (!doc || ended) return; ended = true; doc.stoppedAt = now(); write({ rank0: true }); }
  function crash() { if (!doc || ended) return; ended = true; doc.crashedAt = now(); write({ rank0: true }); }

  return { onReading, boot, stop, crash, state: () => ({ episode: ep, itemId, doc: doc ? { ...doc } : null, landed }), file };
}

module.exports = { create, MARK_FILE };
