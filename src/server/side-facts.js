'use strict';
/**
 * side-facts.js — A CONVERSATION's SIDE FILE AS A FACT HELD IN MEMORY (lane hub-loop-stalls, 主开发 r6050 / r6052: «a person's attach
 * reads nothing of the data folder on the loop»). The side file (data/session-buffers/<id>.json, the chat wrapper's sidecar) is read
 * by SYNCHRONOUS readers on a person's road that cannot wait: the usage read's codex rate limits (usage-routes.js
 * readCodexWrapperRateLimit, inside the summary every usage route builds) and the stream wall's model (account-usage-routes.js →
 * stream-wall.js heldWrapperSidecar). They are answered FROM MEMORY, never the disk: `held(file)` gives the copy held and, when it is
 * older than HOLD_MS (or there is none yet), starts ONE read of the file OFF THE LOOP (fs.promises) for the next ask. The first ask
 * answers «none» — what a missing or unreadable side file always answered — and a later one has it. Bounded: a file over CAP bytes
 * is held as none (never read), MAX files held (the least recently asked out first).
 */
const fs = require('fs');

const HOLD_MS = 2000;          // a held copy is read again (off the loop) when it is older than this at an ask
const CAP = 256 * 1024;        // a side file is a few KB; anything bigger is not read
const MAX = 512;               // files held at most

function createSideFacts({ fsp = fs.promises, holdMs = HOLD_MS, cap = CAP, max = MAX, now = Date.now } = {}) {
  const byFile = new Map();   // file → { meta, at, reading }
  const read = (file, e) => {
    e.reading = (async () => {
      let meta = null;
      try { const st = await fsp.stat(file); if (st.isFile() && st.size <= cap) meta = JSON.parse(await fsp.readFile(file, 'utf8')); } catch { meta = null; }
      e.meta = meta; e.at = now(); e.reading = null;
      return meta;
    })();
    return e.reading;
  };
  const entry = (file) => {
    let e = byFile.get(file);
    if (e) byFile.delete(file); else e = { meta: null, at: -Infinity, reading: null };
    byFile.set(file, e);   // the most recently asked last
    while (byFile.size > max) byFile.delete(byFile.keys().next().value);
    return e;
  };
  /** the held copy of `file` (null: none yet, unread or over the cap) — NEVER a disk read here; a stale copy starts one off the loop */
  function held(file) {
    const e = entry(String(file));
    if (!e.reading && now() - e.at > holdMs) read(String(file), e);
    return e.meta;
  }
  /** for a caller that may wait (and a suite): the read in flight, or a fresh one → the meta | null */
  function load(file) { const e = entry(String(file)); return e.reading || read(String(file), e); }
  return { held, load, size: () => byFile.size, forget: (file) => byFile.delete(String(file)) };
}

const SHARED = createSideFacts();

module.exports = { createSideFacts, heldSideFile: (file) => SHARED.held(file), loadSideFile: (file) => SHARED.load(file), HOLD_MS, CAP, MAX };
