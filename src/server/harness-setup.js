'use strict';
/**
 * THE ROW OF AN AGENT PROGRAM THAT THE HUB MAKES ITSELF (row B-6631). Manage agents drew a program only where somebody had written its row into the page, and
 * the hub answered for one only where its descriptor reads a sign-in: OpenCode was supported, and stood nowhere. Its row comes from here:
 *   ROWS       what a person needs to get it: the command that installs it, or null; its vendor's page; its own sign-in (`ways`, by the version from which each holds: the command, and the names
 *              under which its list offers a ChatGPT and a Claude subscription, null where nobody read that list); the npm package it comes in, and
 *              the older ones that bring a program of the same name. NOT in the descriptors: those travel with the device
 *              agent, whose every change must be signed, and none of this is a machine's to know.
 *   rows()     on this computer: installed or not, by what the person's login shell found (src/server/cli-cmd.js), and the version it says of itself, asked once
 *              for as long as its file is the same one; and WHICH COPY it is, by the npm folder that its file lies in: an update of an old package never leads to
 *              the new one, and npm does not lay the new one beside it, so that copy has other words and no «Update». Only what npm itself laid counts: a folder of
 *              another manager (Homebrew, mise, asdf, Nix) is that one's to empty. No sign-in is said: such a program keeps its own, and nobody here reads them.
 *              A PROGRAM THAT GIVES NO ANSWER HOLDS ITS OWN ROW, for two seconds, and then not again for half a minute; a person's «Re-check» asks it anew.
 *   installs() the installs that a person began and that still stand. THE TERMINAL IS THE MARK: it carries `install:<program>` (src/day-one.js), lives with the
 *              hub, not with the page that was pressed, and comes back after a restart of either. So a page that is loaded again, or a phone, sees it as well,
 *              and nobody starts a second one. Closed, it is no mark any more, for its command ended with it.
 *
 * DOES ITS COMMAND STILL RUN? The shell of a terminal hands the front to the command it starts and takes it back at its end: one line of the kernel about that
 * shell says who has it. A child that a person's rc left behind (a prompt helper) is none of that, so nobody counts children here. The command is typed a moment
 * after the shell began, and an rc may take a while: a terminal younger than YOUNG_MS counts as one that runs. Not known (the number is not read yet, a computer
 * without that line, a disk that does not answer, a front held by another program than a shell: an rc that hands its place to tmux) stays not known, and whoever asks
 * is told so: never «it is over». ONE THAT WAS SEEN TO BE OVER STAYS OVER: what a person types in that terminal afterwards is no install. (An rc that takes longer than YOUNG_MS and has
 * the front as the shell itself reads as over as well; it is rare, and «Install again» stands there.) EACH TERMINAL IS ASKED FOR ITSELF (`each`): a window says of its own install whether
 * it runs, never of another one's.
 */
const fs = require('fs');
const path = require('path');
const { installOf } = require('../day-one.js');
const { npmOwnerOf, MANAGED } = require('../cli-update-plan.js');
const { frontOf } = require('../program-facts.js');

// NO INSTALL COMMAND STANDS HERE UNTIL IT WAS READ AT THE VENDOR'S PAGE AND RUN ONCE (主开发 r19485): a wrong package name installs a stranger's program. Until then it is
// null, and the page opens the vendor's page in the button's place. OPENCODE'S: read at opencode.ai/docs and at the npm registry on 2026-12-29 (r19490), with its install script
// on 2026-12-30, and run once for real that day in a folder and a home made for it (r19723): it ended well after seven seconds, v2.7.0 stood behind the word `opencode`, and
// nothing was left running. Beside a copy of the older package npm refuses it, for both want that word: a row that has such a copy draws no button of an install
const ROWS = Object.freeze({
  opencode: Object.freeze({ install: 'npm install -g @opencode/cli@latest', page: 'https://opencode.ai/docs/', pkg: '@opencode/cli', old: Object.freeze(['opencode-ai']),
    ways: Object.freeze({ 0: Object.freeze({ signIn: 'opencode auth login', offers: null }), 2: Object.freeze({ signIn: 'opencode auth login --standalone', offers: Object.freeze(['OpenAI', 'Claude Agent']) }) }) }),
});
/** its sign-in, by the version that stands there → { signIn, offers }. From version 2 on OpenCode's plain one begins the background server that its programs share, and leaves it behind when the terminal is gone; with
 *  the word it has a server of its own, that ends with it (measured at 2.7.0, r19509). Version 1 refuses the word. Where no version was read it goes by the copy */
function signInOf(need, { version = null, copy = null } = {}) {
  const m = /(\d+)\.\d+/.exec(String(version || '')), major = m ? Number(m[1]) : copy === 'new' ? Infinity : 0;
  return need.ways[Math.max(...Object.keys(need.ways).map(Number).filter((from) => from <= major))];
}
const YOUNG_MS = 15 * 1000;
const READ_MS = 2000;
const DUMB_MS = 30 * 1000;

/** who has the front of a terminal, read off its shell's own stat line (its name; fields 5 and 8, counted behind the name, which may hold a parenthesis) → true: a command · false: the shell itself · null: not known */
function frontIsACommand(text) {
  const t = String(text || ''), end = t.lastIndexOf(')'), name = t.slice(t.indexOf('(') + 1, Math.max(end, 0)); if (end < 0) return null;
  const f = t.slice(end + 2).split(' ');
  return frontOf(Number(f[2]), Number(f[5]), name);
}

/** @param {object} o
 *  @param {() => Map<string, object>} [o.sessions] the hub's live conversations and terminals
 *  @param {(id: string, path: string) => Promise<string|null>} [o.versionOf] what a program says of itself (src/server/program-version.js lineOf, the hub's one look: asked with the program's own folder first in its search path; `fresh`: nothing kept counts)
 *  @param {() => Promise<void>} [o.pids] a fresh look at the numbers of the terminals' programs (server.js refreshWebuiPids): asked where one is not known
 *  @param {object} [o.table] the rows (a suite may hand its own)
 *  @param {number} [o.lookMs] how long a look may wait for a version */
function create({ sessions = () => new Map(), versionOf = (id, p, o) => require('./program-version.js').lineOf(id, p, o), table = ROWS, pids = async () => { }, now = Date.now, lookMs = READ_MS,
  realOf = (p) => fs.promises.realpath(p), readStat = (pid) => fs.promises.readFile(`/proc/${pid}/stat`, 'utf8'), fileOf = async (p) => { const real = await realOf(p), st = await fs.promises.stat(real); return `${real}|${st.ino}|${st.size}|${st.mtimeMs}`; } } = {}) {
  /** → its answer, or null where it does not come in time: the storage of a home may stand still */
  const bounded = (p, ms = READ_MS) => { let t = null; return Promise.race([Promise.resolve().then(p).catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), ms); if (t.unref) t.unref(); })]).finally(() => clearTimeout(t)); };
  const said = new Map();   // program → { key, v, text }: two readers at once share one ask
  const dumb = new Map();   // program → { cmd, until, which }: it gave no version, and holds no look again until then
  async function versionAt(id, p, fresh = false) {
    const key = await bounded(() => fileOf(p)), kept = said.get(id); if (key && kept && kept.key === key) return kept.v;
    const v = Promise.resolve().then(() => versionOf(id, p, { fresh })).catch(() => null), mine = { key, v, text: null }; if (key) said.set(id, mine);
    mine.text = (await v) || null; if (!mine.text && said.get(id) === mine) said.delete(id);
    return mine.text;
  }
  /** → { version, which }, in two seconds at most. An answer that comes later is there for the next look; `force`: a person asked, nothing kept counts */
  async function lookAt(id, cmd, force) {
    if (force) { said.delete(id); dumb.delete(id); }
    const d = dumb.get(id); if (d && d.cmd === cmd && now() < d.until && !(said.get(id) || {}).text) return { version: null, which: d.which };
    const [version, which] = await Promise.all([bounded(() => versionAt(id, cmd, force), lookMs), table[id] ? copyOf(id, cmd) : {}]);
    if (version) dumb.delete(id); else dumb.set(id, { cmd, until: now() + DUMB_MS, which });
    return { version, which };
  }
  /** WHICH COPY THAT IS → { copy }: 'new', of the package it comes in · 'old', of an older one that brings the same name, with the command that takes that very copy off (`takeOff`: npm's folder is named, for the
   *  shell's own npm may be another one's) ·
   *  'other', it came another way than npm · {}: its folder was not read, and nobody guesses */
  async function copyOf(id, p) {
    const [real, dir] = await bounded(() => Promise.all([realOf(p), realOf(path.dirname(p))])) || [];
    return whichCopy(table[id], real, dir);
  }
  /** …PURE, by the real path of the program and of the folder its word stands in: another machine says both itself (src/program-facts.js) */
  function whichCopy(need, real, dir) {
    if (!real) return {};
    const npm = npmOwnerOf(real), own = npm && npm.bin === dir && !MANAGED.test(real) ? npm : null;   // npm lays its link into the bin of the folder it lays the package into; Homebrew's stands in another one
    if (own && (need.old || []).includes(own.pkg)) return { copy: 'old', takeOff: `npm uninstall -g --prefix ${/^[\w./@+-]+$/.test(own.prefix) ? own.prefix : `'${own.prefix.replace(/'/g, "'\\''")}'`} ${own.pkg}` };
    return { copy: own && own.pkg === need.pkg ? 'new' : 'other' };
  }
  const seenOver = new WeakSet();   // the terminals whose end was followed by a look of the shell
  const over = new WeakSet();   // those whose install was once seen to be over
  const marked = (host) => [...sessions()].filter(([, s]) => s && !s.isTmuxView && String(s.host || '') === host).map(([sid, s]) => [installOf(s._purpose), sid, s]).filter(([id]) => id);
  /** the terminals on another machine of which nobody knows yet that their install is over: their names there, for its look (src/program-facts.js `fronts`) */
  const asksThere = (host) => marked(host).filter(([, , s]) => !over.has(s) && now() - (Number(s.createdAt) || 0) >= YOUNG_MS).map(([, sid, s]) => s.keeperSid || sid);
  /** of each program that a person installs on one machine right now, one of these rows or any other of the hub's (Claude Code, Codex, …: its terminal carries the same mark) → { at: when it was begun, runs: does its command still run (null: not known), each: the same of every terminal of it, by its id }.
   *  `host`: another machine than the hub's own, and what it said of their fronts (`fronts`) */
  async function installs({ host = '', fronts = null } = {}) {
    const all = marked(host), out = {};
    if (!host && all.some(([, , s]) => !(Number(s._childPid) > 1) && now() - (Number(s.createdAt) || 0) >= YOUNG_MS)) await bounded(pids);
    for (const [id, sid, s] of all) {
      const at = Number(s.createdAt) || 0, pid = Number(s._childPid), there = fronts && fronts[s.keeperSid || sid];
      const runs = over.has(s) ? false : now() - at < YOUNG_MS ? true : host ? (typeof there === 'boolean' ? there : null) : pid > 1 ? frontIsACommand(await bounded(() => readStat(pid))) : null, had = out[id], each = { ...(had ? had.each : {}), [sid]: runs };
      if (runs === false) over.add(s);
      // two of them: one that runs counts before one that is over, and of two alike the later one
      out[id] = !had || (runs !== false && had.runs === false) || (at > had.at && (runs === false) === (had.runs === false)) ? { at, runs, each } : { ...had, each };
    }
    return out;
  }
  /** the programs of which an install was seen to be over, until the shell was asked anew for them (`seen`, once it has answered: a second page that reads meanwhile waits for the same answer): for
   *  what it said while the command ran is kept for a while */
  async function ended(begun = null) {
    const ids = new Set(), fresh = [], live = sessions();
    for (const [id, x] of Object.entries(begun || await installs())) for (const [sid, runs] of Object.entries(x.each)) { const s = live.get(sid); if (runs === false && s && !seenOver.has(s)) { fresh.push(s); ids.add(id); } }
    return { ids, seen: () => { for (const s of fresh) seenOver.add(s); } };
  }
  /** `cmdOf(id)` = the path that the login shell's look gave, or null · `force`: a person pressed «Re-check» */
  async function rows({ cmdOf = () => null, force = false } = {}) {
    const begun = await installs(), out = {};
    await Promise.all(Object.keys(table).map(async (id) => {
      const cmd = cmdOf(id), installed = typeof cmd === 'string' && cmd.startsWith('/');
      const { version, which } = installed ? await lookAt(id, cmd, force) : { version: null, which: {} }, { ways, ...need } = table[id];
      out[id] = { installed, cmdPath: installed ? cmd : null, version, loggedIn: null, setup: { ...need, ...signInOf({ ways }, { version, ...which }) }, ...which, ...(begun[id] ? { installing: begun[id] } : {}) };
    }));
    return out;
  }
  /** THE SAME ROW OF ANOTHER MACHINE: `row` = what it said of that program (src/hosts.js _programStatus) → with what a person needs to get it there, which copy it is, and an install that stands */
  function thereRow(id, row, begun = {}) {
    const need = table[id], b = begun[id] ? { installing: begun[id] } : {}; if (!need || !row) return row && begun[id] ? { ...row, ...b } : row;
    const which = row.installed ? whichCopy(need, row.real, row.dirReal) : {}, { ways, ...rest } = need;
    return { ...row, version: row.version || null, loggedIn: null, setup: { ...rest, ...signInOf(need, { version: row.version, ...which }) }, ...which, ...b };
  }
  /** the version of a program that has a row elsewhere (Antigravity's, src/server/backend-status-route.js), under the same bounds: one start for as long as its file is the same one */
  const versionHere = async (id, cmd, force = false) => (typeof cmd === 'string' && cmd.startsWith('/') ? (await lookAt(id, cmd, force)).version : null);
  return { rows, thereRow, versionHere, asksThere, installs, ended };
}

module.exports = { create, frontIsACommand, signInOf, ROWS, YOUNG_MS };
