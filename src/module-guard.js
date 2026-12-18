'use strict';
// THE LOADER GUARD (主开发 r13128 unit two, lane hub-loop-stalls; the class of r13127 / r13208). A FIRST LOAD of a module opens its file; at
// a full table — the process's own (EMFILE) or the machine's (ENFILE) — that open throws, and where the load runs in a timer, a listener
// or a start step after the listen nothing holds the throw: the hub ends (the 445 cut's first-try red; record 4310 loads the start steps'
// own modules before the listen, this guard stands under every other load). THE GUARD: ONE reserve handle, opened on the null device when
// the hub starts and held; a load that meets a full table gives the reserve back, tries ONCE more and takes the reserve again. Where the
// reserve cannot be taken again, the guard says so ONCE by its code and tries again at the next guarded load; a load that still fails goes
// on as today (its own error thrown, marked where it can be so an outer load does not try it twice). The hub's MAIN thread alone: a worker
// keeps its own road (each spawn site holds an 'error' listener). Its journal line: the code, a count, the base name of the module being
// loaded (its own request; no control character, 80 at most) — nothing else.
// THE TAKE IS IDEMPOTENT (主开发 r13692, round 306's must): the second try runs the module's body, whose own first load comes back through
// this door and takes the reserve first; the take after the second try then answers at once — one handle held, never a second one opened
// and the first forgotten.
// THE GUARD IS TRANSPARENT TO THE INSTRUMENTS (r13692 (2)): its frame stands between a require and the loader, so the hold reading
// (src/loop-hold.js INSTRUMENT_FILES), the slow-call reading (src/server/loop-blame.js callerOf) and the boot trace's sites and its CPU
// sampler's fold (src/server/boot-trace.js) pass it and name the load's caller — each by this file's path's end (r13724 (2)).
// THE HONEST LIMIT (docs/kb-file-structure.md, the whole of it): another thread may take the freed handle before the second try; then the
// load fails as today and the hub ends as today.
const path = require('path');

const FULL = new Set(['EMFILE', 'ENFILE']);
const NULL_DEVICE = '/dev/null';   // a constant path (the sync-fs census reads a literal as such); a machine without it is said unarmed by its code

/** The code of an error, never its message (r12668). */
const codeOf = (e) => String((e && e.code) || (e && e.name) || 'Error').slice(0, 40);
/** The mark an outer load reads (a failure never tried twice). A frozen or sealed error takes no mark: the try is caught and the error
 *  itself is thrown either way, never another in its place (r13692 (4)). → whether the mark stands */
function mark(e) {
  if (!e || typeof e !== 'object') return false;
  try { e.moduleGuard = true; } catch (m) { return false; }
  return e.moduleGuard === true;
}

/**
 * Install the guard over `Module._load` (the hub's main thread only). Seams for the suite: Module, fs, log, isMain.
 * → { state(), uninstall() } or null (a worker thread, or a second install).
 */
function install({ Module = require('module'), fs = require('fs'), log = (s) => console.error(s), isMain = require('worker_threads').isMainThread } = {}) {
  if (!isMain || Module._load && Module._load.moduleGuard) return null;
  let reserve = null, count = 0, unarmedSaid = false, lastFault = null;
  const take = () => {
    if (reserve != null) return true;   // IDEMPOTENT (r13692): a load inside the second try took it already
    try { reserve = fs.openSync(NULL_DEVICE, 'r'); unarmedSaid = false; return true; }
    catch (e) {
      reserve = null;
      if (!unarmedSaid) { unarmedSaid = true; log(`[module-guard] unarmed: ${codeOf(e)} — the reserve handle could not be taken; the next guarded load tries again`); }
      return false;
    }
  };
  const give = () => {
    const fd = reserve; reserve = null;   // the number forgotten before its close (one owner, closed once)
    if (fd == null) return;
    try { fs.closeSync(fd); } catch (e) { lastFault = codeOf(e); }   // a close that fails is kept by its code, never thrown into a load
  };
  take();
  const orig = Module._load;
  function guardedLoad(request, parent, isMainModule) {
    if (reserve == null) take();   // unarmed: each guarded load tries to take the reserve again
    try { return orig.apply(this, arguments); }
    catch (e) {
      if (!e || typeof e !== 'object' || !FULL.has(e.code) || e.moduleGuard || reserve == null) throw e;
      give(); const n = ++count;
      let out;
      try { out = orig.apply(this, arguments); }
      catch (e2) { mark(e2); take(); throw e2; }
      log(`[module-guard] ${e.code} · ${n} · ${path.basename(String(request)).replace(/[^A-Za-z0-9._@-]/g, '_').slice(0, 80)}`);   // the module being loaded, by its own request — never the path of an open that failed inside its body (r13692 (3)); every character but a letter, a digit, . _ @ - made '_', then 80 (r13724 (3))
      take();
      return out;
    }
  }
  guardedLoad.moduleGuard = true;
  Module._load = guardedLoad;
  return {
    state: () => ({ armed: reserve != null, count, unarmedSaid, lastFault }),
    uninstall: () => { if (Module._load === guardedLoad) Module._load = orig; give(); },
  };
}

module.exports = { install, codeOf, mark, FULL, NULL_DEVICE };
