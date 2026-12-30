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
 *              the new one, and npm does not lay the new one beside it, so that copy has other words and no «Update». No sign-in is said: such a program keeps its
 *              own, and nobody here reads them.
 *   installs() the installs that a person began and that still stand. THE TERMINAL IS THE MARK: it carries `install:<program>` (src/day-one.js), lives with the
 *              hub, not with the page that was pressed, and comes back after a restart of either. So a page that is loaded again, or a phone, sees it as well,
 *              and nobody starts a second one. Closed, it is no mark any more, for its command ended with it.
 *
 * DOES ITS COMMAND STILL RUN? The shell of a terminal hands the front to the command it starts and takes it back at its end: one line of the kernel about that
 * shell says who has it. A child that a person's rc left behind (a prompt helper) is none of that, so nobody counts children here. The command is typed a moment
 * after the shell began, and an rc may take a while: a terminal younger than YOUNG_MS counts as one that runs. Not known (the number is not read yet, a computer
 * without that line, a disk that does not answer, a front held by another program than a shell: an rc that hands its place to tmux) stays not known, and whoever asks
 * is told so: never «it is over». EACH TERMINAL IS ASKED FOR ITSELF (`each`): a window says of its own install whether it runs, never of another one's.
 */
const fs = require('fs');
const { installOf } = require('../day-one.js');
const { npmOwnerOf } = require('../cli-update-plan.js');

// NO INSTALL COMMAND STANDS HERE UNTIL IT WAS READ AT THE VENDOR'S PAGE AND RUN ONCE (主开发 r19485): a wrong package name installs a stranger's program. The name
// is read (r19490: opencode.ai/docs and the npm registry, 2026-12-29); the one run is still to come. Until then the page opens the vendor's page in the button's place.
// The button is this one line: install: 'npm install -g @opencode/cli@latest'
const ROWS = Object.freeze({
  opencode: Object.freeze({ install: null, page: 'https://opencode.ai/docs/', pkg: '@opencode/cli', old: Object.freeze(['opencode-ai']),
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
const SHELLS = new Set(['sh', 'bash', 'zsh', 'fish', 'dash', 'ash', 'ksh', 'mksh', 'csh', 'tcsh', 'nu', 'xonsh', 'elvish', 'pwsh']);

/** who has the front of a terminal, read off its shell's own stat line (its name; fields 5 and 8, counted behind the name, which may hold a parenthesis) → true: a command · false: the shell itself · null: not known */
function frontIsACommand(text) {
  const t = String(text || ''), end = t.lastIndexOf(')'), name = t.slice(t.indexOf('(') + 1, Math.max(end, 0)); if (end < 0) return null;
  const f = t.slice(end + 2).split(' '), own = Number(f[2]), front = Number(f[5]);
  return !(own > 0 && front > 0) ? null : own !== front ? true : SHELLS.has(name) ? false : null;
}

/** @param {object} o
 *  @param {() => Map<string, object>} [o.sessions] the hub's live conversations and terminals
 *  @param {(id: string, path: string) => Promise<string|null>} [o.versionOf] what a program says of itself (src/server/cli-update.js versionLineOf)
 *  @param {() => Promise<void>} [o.pids] a fresh look at the numbers of the terminals' programs (server.js refreshWebuiPids): asked where one is not known
 *  @param {object} [o.table] the rows (a suite hands its own: no install stands in the product's) */
function create({ sessions = () => new Map(), versionOf = (id, p) => require('./cli-update.js').versionLineOf(id, p), table = ROWS, pids = async () => { }, now = Date.now,
  realOf = (p) => fs.promises.realpath(p), readStat = (pid) => fs.promises.readFile(`/proc/${pid}/stat`, 'utf8'), fileOf = async (p) => { const real = await realOf(p), st = await fs.promises.stat(real); return `${real}|${st.ino}|${st.size}|${st.mtimeMs}`; } } = {}) {
  /** → its answer, or null where it does not come in time: the storage of a home may stand still */
  const bounded = (p, ms = READ_MS) => { let t = null; return Promise.race([Promise.resolve().then(p).catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), ms); if (t.unref) t.unref(); })]).finally(() => clearTimeout(t)); };
  const said = new Map();   // program → { key, v }: two readers at once share one ask, and an answer that did not come is not kept
  async function versionAt(id, p) {
    const key = await bounded(() => fileOf(p)), kept = said.get(id); if (key && kept && kept.key === key) return kept.v;
    const v = Promise.resolve().then(() => versionOf(id, p)).catch(() => null); if (key) said.set(id, { key, v });
    const text = await v; if (!text && (said.get(id) || {}).v === v) said.delete(id);
    return text || null;
  }
  /** WHICH COPY THAT IS → { copy }: 'new', of the package it comes in · 'old', of an older one that brings the same name, with the command that takes that very copy off (`takeOff`: npm's folder is named, for the
   *  shell's own npm may be another one's) ·
   *  'other', it came another way than npm · {}: its folder was not read, and nobody guesses */
  async function copyOf(id, p) {
    const real = await bounded(() => realOf(p)), own = real ? npmOwnerOf(real) : null, need = table[id]; if (!real) return {};
    if (own && (need.old || []).includes(own.pkg)) return { copy: 'old', takeOff: `npm uninstall -g --prefix ${/^[\w./@+-]+$/.test(own.prefix) ? own.prefix : `'${own.prefix.replace(/'/g, "'\\''")}'`} ${own.pkg}` };
    return { copy: own && own.pkg === need.pkg ? 'new' : 'other' };
  }
  const seenOver = new WeakSet();   // the terminals whose end was followed by a look of the shell
  /** of each program that a person installs here right now → { at: when it was begun, runs: does its command still run (null: not known), each: the same of every terminal of it, by its id } */
  async function installs() {
    const all = [], out = {};
    for (const [sid, s] of sessions()) { const id = s && !s.host && !s.isTmuxView ? installOf(s._purpose) : null; if (id && table[id]) all.push([id, sid, s]); }
    if (all.some(([, , s]) => !(Number(s._childPid) > 1) && now() - (Number(s.createdAt) || 0) >= YOUNG_MS)) await bounded(pids);
    for (const [id, sid, s] of all) {
      const at = Number(s.createdAt) || 0, pid = Number(s._childPid);
      const runs = now() - at < YOUNG_MS ? true : pid > 1 ? frontIsACommand(await bounded(() => readStat(pid))) : null, had = out[id], each = { ...(had ? had.each : {}), [sid]: runs };
      // two of them: one that runs counts before one that is over, and of two alike the later one
      out[id] = !had || (runs !== false && had.runs === false) || (at > had.at && (runs === false) === (had.runs === false)) ? { at, runs, each } : { ...had, each };
    }
    return out;
  }
  /** the programs of which an install was seen to be over, until the shell was asked anew for them (`seen`, once it has answered: a second page that reads meanwhile waits for the same answer): for
   *  what it said while the command ran is kept for a while */
  async function ended() {
    const ids = new Set(), over = [], live = sessions();
    for (const [id, x] of Object.entries(await installs())) for (const [sid, runs] of Object.entries(x.each)) { const s = live.get(sid); if (runs === false && s && !seenOver.has(s)) { over.push(s); ids.add(id); } }
    return { ids, seen: () => { for (const s of over) seenOver.add(s); } };
  }
  /** `cmdOf(id)` = the path that the login shell's look gave, or null */
  async function rows({ cmdOf = () => null } = {}) {
    const begun = await installs(), out = {};
    await Promise.all(Object.keys(table).map(async (id) => {
      const cmd = cmdOf(id), installed = typeof cmd === 'string' && cmd.startsWith('/');
      const version = installed ? await versionAt(id, cmd) : null, which = installed ? await copyOf(id, cmd) : {}, { ways, ...need } = table[id];
      out[id] = { installed, cmdPath: installed ? cmd : null, version, loggedIn: null, setup: { ...need, ...signInOf({ ways }, { version, ...which }) }, ...which, ...(begun[id] ? { installing: begun[id] } : {}) };
    }));
    return out;
  }
  return { rows, installs, ended };
}

module.exports = { create, frontIsACommand, signInOf, ROWS, YOUNG_MS };
