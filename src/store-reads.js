'use strict';
/**
 * B-574d (the first landing's cure, 主开发 r5826): A STORE's FIRST READ, NOTED — PURE, imports nothing (src/store-read-hold.js is in
 * the device agent's closure and never loads the store writer). A store that reads its file calls `note(file)`; the hub's store writer
 * listens (`listen`) and reads that file's FOLDER at once, off the loop (src/store-writer.js noteRead): the folder it may write into
 * later is the folder it read now. A note made before the writer listens waits here (a bounded list) and is handed at its listen.
 */
const MAX = 512;
const early = [];
let listener = null;
function note(file) {
  if (typeof file !== 'string' || !file) return;
  if (listener) { try { listener(file); } catch { /* the writer's own words */ } return; }
  if (early.length < MAX) early.push(file);
}
function listen(fn) {
  listener = typeof fn === 'function' ? fn : null;
  if (listener) for (const f of early.splice(0)) { try { listener(f); } catch { /* the writer's own words */ } }
}
module.exports = { note, listen };
