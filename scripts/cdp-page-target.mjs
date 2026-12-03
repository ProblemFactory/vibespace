// THE ONE PAGE-TARGET WAITER (B-fcae, lane bl-tests-chrome, 2026-11-18). A suite that launches its own headless Chrome waits
// for the browser's first PAGE target on its DevTools port. Fifty-eight copies of one loop in fifty-three scripts did it with their
// only wait in their catch: once the endpoint answered with no page listed yet (a browser that is merely late), every poll ran
// back to back and the suite gave up in tens of ms («chrome never came up», test-age-badge-chrome on the hotfix's hosted run — a
// probe of that shape gave up after 70 ms). Here a miss ALWAYS waits (never after the last ask), each ask is bounded, the
// browser's exit ends the wait at once, and the bound is the caller's own: `polls` asks `everyMs` apart — the time each copy
// always meant. When nothing comes it SAYS what it saw (one stderr line + `.lastSeen`) and answers null: the caller keeps its own
// red or SKIP. test-ci-gate §2k finds the old loop in ANY layout (oldPageLoops — the loop's own sleeps all inside its catch).
//   waitPageTarget(port, { polls = 80, everyMs = 250, askMs = 2000, deadlineMs, child }) → the page target, or null
//   (deadlineMs: a wall bound on top of the polls — an endpoint that accepts and never answers costs askMs per poll)
//   waitPageList(port, { … }) → the whole /json list once it holds a page, or null (a caller that reads other targets too)
//
// THE DOOR (主开发 r5701, lane bl-tests-chrome, 2026-11-28 — the word on the r5684 census: 177 suites start their own Chrome and wait
// for its page target, 53 more wait on a browser target; 51 asked this waiter, 38 of them handing it the child). The ONE place a
// suite STARTS its browser and waits for it:
//   launchChrome(bin, args, opts) → the child, spawned with its stderr KEPT (child.lastLines(): its last lines, said when it ends;
//     a caller's 'inherit' still sees them) and its spawn time stamped (child.spawnedAt); the rest of `opts` is spawn's own (its
//     stdio default too: every stream a pipe — a suite moved from spawn( to launchChrome( keeps every stream it had)
//   startChrome(bin, args, { wait = 'page' | 'list' | 'browser', polls, everyMs, askMs, deadlineMs, …spawn's (stdio 'ignore' by default) }) → { child, port,
//     target | list } — the launch, then this waiter handed the child (the port is the one its argv's port switch names)
//   waitBrowserTarget(port, { … }) → the /json/version answer once it names the browser's own socket, or null (the 53 that ask
//     /json/version or open a tab with /json/new)
//   waitPortFile(dir, { child, … }) → { port, path, target }: a Chrome whose port switch asks 0 writes its port to the profile's
//     DevToolsActivePort — this waits for that file (written after the spawn), then for the browser target on its port (r6023 (5))
// THE LAW (test-toolbar-resize 9a759dff3, 主开发 r5665; its reach r5779) is the WAITER's wherever it is handed a child it can read (a
// pid): every answer prints the time from the browser's spawn to its target (a bound is set from that number, never a guess). On a
// miss, FOR A RUN THAT HAS JUDGED NOTHING YET (no ✓ and no ✗ line said by this process since the door's import — the door counts
// them, the text untouched): a browser that LIVES (its /proc state read and said; D named as the machine's hold) is the run's
// whole skip — its closing line opens with the skip word and says the suite ran nothing, the ran-nothing class of ci.mjs
// wholeSkipOf (the heavy closing's self-skipped names, the marker's skipped field, the hosted ci-heavy-self-skipped notice) — the
// door ends that browser by its handle and the run 0; a browser that ENDED is a RED — the suite's own launch failed — with its exit, signal, /proc
// state and its last lines («not kept»: a suite that spawned it itself), exit 1. A run that HAS judged a leg (a browser started in
// the middle, test-throwaway-home's banner) keeps its OWN verdict: the door says what it saw in one «·» line and answers null. The
// spawn time is the launcher's stamp, else the child's /proc start time. `verdict: false` keeps the old answer for a caller that
// judges a miss itself; a stand-in child (no pid) never meets the law. test-architecture §47h: the law over stand-ins, the launcher over a stand-in spawn, and
// THE CENSUS (scripts/browser-door-census.mjs): every Chrome a suite spawns with a DevTools port — read by the store census's own
// launch reading (a program named any way, a spawner under any name) — is through this door, or its suite is a row of the
// ONE-WAY list scripts/fixtures/browser-door-list.json (it only falls; a new suite outside the door is red by name).
import { spawn as spawnProcess } from 'node:child_process';
import { chromeEnv } from './scratch.mjs';   // B-fbbe (r8072): the shared launcher hands its Chrome the browsers' one verdict
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
// the kept lines drop anything shaped like a secret: the product's ONE redaction (src/secret-shapes.js, PURE) where the tree has it,
// and our own sign-in words always (a scratch tree that copies scripts/ without src/ still drops those)
const productRedact = (() => { try { return createRequire(import.meta.url)('../src/secret-shapes.js').redactSecrets; } catch { return null; } })();
const OUR_WORDS = /(?<![A-Za-z0-9])(?:vsst|vsmt|vsrt|vswh|vswp|jbt)_[A-Za-z0-9_-]+/g;
export const scrubLines = (t) => (productRedact ? productRedact(String(t)).text : String(t)).replace(OUR_WORDS, '«redacted»');

const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const realList = async (port, askMs) => (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(askMs) })).json();
const realVersion = async (port, askMs) => (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(askMs) })).json();
const isPage = (x) => !!x && x.type === 'page';
const isBrowser = (v) => !!v && typeof v === 'object' && typeof v.webSocketDebuggerUrl === 'string' && v.webSocketDebuggerUrl.length > 0;
const ended = (c) => (c.exitCode !== null && c.exitCode !== undefined) || !!c.signalCode;

// THE RUN'S OWN LEG LINES, counted from this module's import on (both streams; a count, the text untouched): the law ends a run
// only when it has judged nothing — no ✓ and no ✗ line said before the miss
/** PURE: the leg lines a chunk of output holds → { ticks, crosses } (a line that starts, after spaces, with ✓ or ✗ and a space) */
export function countMarks(text) { let ticks = 0, crosses = 0; for (const l of String(text).split('\n')) { if (/^\s*✓ /.test(l)) ticks++; else if (/^\s*✗ /.test(l)) crosses++; } return { ticks, crosses }; }
let ticks = 0, crossed = 0;
for (const s of [process.stdout, process.stderr]) {
  const write = s.write;
  s.write = function doorTap(chunk, ...rest) { try { const m = countMarks(typeof chunk === 'string' ? chunk : String(chunk)); ticks += m.ticks; crossed += m.crosses; } catch { /* never in the way */ } return write.call(this, chunk, ...rest); };
}
export const crossedSoFar = () => crossed;
export const judgedSoFar = () => ticks + crossed;

/** The DevTools port a browser's argv names (its port switch with a number) — null when none (port 0, a pipe, no switch). */
export function portOf(args) { for (const a of args || []) { const m = /^--remote-debugging-port=([1-9]\d*)$/.exec(String(a)); if (m) return Number(m[1]); } return null; }

/** /proc/<pid>/stat → { state, starttime } (field 3, field 22 in clock ticks since boot) — null when gone or unreadable. */
export function statOf(pid, procRoot = '/proc') {
  try { const x = fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1'); const f = x.slice(x.lastIndexOf(')') + 2).split(' '); return { state: f[0], starttime: Number(f[19]) }; } catch { return null; }
}
const uptimeTicks = (procRoot) => { try { return Math.round(Number(fs.readFileSync(`${procRoot}/uptime`, 'utf8').split(' ')[0]) * 100); } catch { return null; } };   // USER_HZ = 100
/** ms from the child's spawn to now: the launcher's stamp, else its /proc start time (10 ms ticks) — null when neither is read. */
export function sinceSpawn(child, { now = Date.now, procRoot = '/proc', stat = statOf } = {}) {
  if (typeof child.spawnedAt === 'number') return now() - child.spawnedAt;
  const st = stat(child.pid, procRoot), up = uptimeTicks(procRoot);
  return st && up !== null && Number.isFinite(st.starttime) ? Math.max(0, (up - st.starttime) * 10) : null;
}

/** THE LAUNCHER: `bin` with `args`, its stderr always a pipe the door reads (the last 4000 characters kept), its spawn stamped. */
export function launchChrome(bin, args, opts = {}) {
  const { stdio = 'pipe', spawn = spawnProcess, ...rest } = opts;   // spawn's own default; `spawn`: a stand-in's (test-architecture §47h)
  const io = Array.isArray(stdio) ? [...stdio] : [stdio, stdio, stdio];
  while (io.length < 3) io.push('ignore');
  const errWas = io[2];
  io[2] = 'pipe';
  const child = spawn(bin, args, { ...rest, env: chromeEnv(rest.env || process.env), stdio: io });   // B-fbbe: a UTF-8 character type when the env names none (or C / POSIX)
  child.spawnedAt = Date.now();
  child.doorPort = portOf(args);
  let tail = '';
  // the caller's own sink for the browser's errors is KEPT (r5779): 'inherit' → this process's stderr, a number → that fd, a stream
  // → its write; the door reads the same bytes
  const sink = errWas === 'inherit' ? (d) => process.stderr.write(d) : Number.isInteger(errWas) && errWas >= 0 ? (d) => { try { fs.writeSync(errWas, d); } catch { /* the sink closed */ } } : errWas && typeof errWas === 'object' && typeof errWas.write === 'function' ? (d) => { try { errWas.write(d); } catch { /* the sink closed */ } } : null;
  child.stderr.on('data', (d) => { tail = (tail + d).slice(-4000); if (sink) sink(d); });
  child.lastLines = (n = 4) => scrubLines(tail).split('\n').map((l) => l.trim()).filter(Boolean).slice(-n);
  return child;
}

/** THE VERDICT on a miss (PURE): the facts → { act: 'skip' | 'red' | 'note', lives, code, lines } — `judged` = the ✓ / ✗ lines
 *  the run had said before the miss (a run that judged a leg keeps its own verdict: 'note', no code) */
export function lawOf({ suite, kind = 'page', polls, asks = polls, everyMs, seen, ms, pid, exitCode, signalCode, state, lastLines = [], kept = false, judged = 0 }) {
  const after = ms === null || ms === undefined ? 'its spawn time unread' : `${ms} ms after its spawn`, made = asks === polls ? `${polls}` : `${asks} of ${polls}`;
  const lives = (exitCode === null || exitCode === undefined) && !signalCode && state !== null && state !== undefined && state !== 'Z' && state !== 'X';
  const last = !kept ? 'not kept (the suite spawned it itself, its stderr unread: scripts/fixtures/browser-door-list.json)' : (lastLines.join(' ⏎ ').slice(0, 600) || '(none written)');
  const how = lives ? `chrome ${pid} LIVED in state ${state}${state === 'D' ? ', an uninterruptible wait: the machine held it' : ''}` : `the browser ENDED (exit ${exitCode}, signal ${signalCode}, state ${state}); its last lines: ${last}`;
  if (judged > 0) return { act: 'note', lives, code: null, lines: [`  · the door (scripts/cdp-page-target.mjs): no ${kind} target on its DevTools port after ${made} asks ${everyMs} ms apart (${after}) — it last saw: ${seen} — ${how} — the run had already judged ${judged} leg(s), so the suite keeps its own verdict (the door ends nothing)`] };
  if (lives) return { act: 'skip', lives, code: 0, lines: [`SKIP: ${suite} ran nothing — PRECONDITION NOT MET (the browser never came up: its DevTools endpoint gave no ${kind} target after ${made} asks ${everyMs} ms apart, ${after} — it last saw: ${seen} — while ${how}) — the door ended that browser; no leg judged the product`] };
  return { act: 'red', lives, code: 1, lines: [`  ✗ the suite's chrome exposed a ${kind} target on its DevTools port — the waiter gave up after ${made} asks ${everyMs} ms apart (${after}) — it last saw: ${seen} — and ${how}: the suite's own launch failed`] };
}

const suiteName = () => path.basename(process.argv[1] || 'the-suite').replace(/\.m?js$/, '');

async function untilTarget(port, { kind = 'page', polls = 80, everyMs = 250, askMs = 2000, deadlineMs = 0, child = null, sleep = realSleep, list = realList, version = realVersion, now = Date.now, quiet = false, who = 'waitPageTarget' } = {}) {
  let seen = 'the DevTools endpoint never answered', asks = 0;
  const t0 = now();
  for (let i = 0; i < polls; i++) {
    if (deadlineMs && now() - t0 >= deadlineMs) { seen += ` (the ${deadlineMs} ms deadline)`; break; }
    if (child && ended(child)) { seen = `the browser exited (code ${child.exitCode}, signal ${child.signalCode})`; break; }
    asks++;
    try {
      if (kind === 'browser') {
        const v = await version(port, askMs);
        if (isBrowser(v)) return { found: v, seen: 'the browser target', asks };
        seen = 'the endpoint answered with no browser socket';
      } else {
        const l = await list(port, askMs);
        if (Array.isArray(l) && l.some(isPage)) return { found: l, seen: 'a page', asks };
        seen = `the endpoint answered ${Array.isArray(l) ? l.length : 0} target(s), none a page`;
      }
    } catch (e) { seen = `the endpoint did not answer (${String((e && e.cause && e.cause.code) || (e && e.name) || e).slice(0, 60)})`; }
    if (i < polls - 1) await sleep(everyMs);
  }
  if (!quiet) console.error(`  ${who}: no ${kind} target on DevTools port ${port} after ${polls} ask(s) ${everyMs} ms apart — ${seen}`);
  return { found: null, seen, asks };
}

/** The law, where the waiter was handed a child it can read (see the head). Answers `r` — on a miss it ENDS THE RUN (its `exit`). */
async function judged(r, kind, o = {}) {
  const child = o.child;
  if (!child || typeof child.pid !== 'number' || o.verdict === false) return r;
  const polls = o.polls ?? 80, everyMs = o.everyMs ?? 250, log = o.log || ((l) => console.log(l));
  if (r.found) {
    const ms = sinceSpawn(child, o);
    if (!o.quiet) log(`  · chrome's ${kind} target answered ${ms === null ? '(its spawn time unread)' : `${ms} ms after its spawn`} (ask ${r.asks} of ${polls}, ${everyMs} ms apart) — the door's measure (scripts/cdp-page-target.mjs)`);
    return r;
  }
  if (ended(child) && child.stderr && typeof child.stderr.once === 'function' && !child.stderr.destroyed) await new Promise((res) => { const t = setTimeout(res, 500); child.stderr.once('close', () => { clearTimeout(t); res(); }); });   // its last lines, read whole
  const st = (o.stat || statOf)(child.pid, o.procRoot || '/proc');
  const v = lawOf({ suite: o.suite || suiteName(), kind, polls, asks: r.asks, everyMs, seen: r.seen, ms: sinceSpawn(child, o), pid: child.pid, exitCode: child.exitCode, signalCode: child.signalCode, state: st ? st.state : null, lastLines: typeof child.lastLines === 'function' ? child.lastLines() : [], kept: typeof child.lastLines === 'function', judged: o.judged ?? judgedSoFar() });
  for (const l of v.lines) log(l);
  if (v.act === 'note') return { ...r, verdict: v };   // the suite's own road: nothing ended
  // on the skip the door ENDS THE BROWSER IT WAS HANDED, through its own handle (the ChildProcess's kill: the pid that handle holds)
  // — a caller with no exit handler leaves none behind. A stand-in without a kill() is never signalled (no bare pid is ever killed)
  if (v.act === 'skip') (o.kill || ((c) => { if (typeof c.kill === 'function') { try { c.kill('SIGKILL'); } catch { /* gone */ } } }))(child);
  (o.exit || ((c) => process.exit(c)))(v.code);
  return { ...r, verdict: v };   // reached only past an injected exit
}

export async function waitPageList(port, opts) { const r = await untilTarget(port, { who: 'waitPageList', ...opts, kind: 'page' }); waitPageList.lastSeen = r.seen; return (await judged(r, 'page', opts)).found; }
export async function waitPageTarget(port, opts) { const r = await untilTarget(port, { ...opts, kind: 'page' }); waitPageTarget.lastSeen = r.seen; const l = (await judged(r, 'page', opts)).found; return l ? l.find(isPage) : null; }
export async function waitBrowserTarget(port, opts) { const r = await untilTarget(port, { who: 'waitBrowserTarget', ...opts, kind: 'browser' }); waitBrowserTarget.lastSeen = r.seen; return (await judged(r, 'browser', opts)).found; }
/** THE PORT FILE (主开发 r6023 (5), lane bl-tests-chrome, 2026-11-30): a Chrome started with the port switch at 0 chooses its own
 *  DevTools port and writes it to `DevToolsActivePort` in its profile (line 1 the port, line 2 the browser socket's path). This waits
 *  for THAT file — one written after the browser's spawn (an older one is a previous browser's, never this one's; a second's grace
 *  for a file system whose clock keeps whole seconds) — then for the
 *  browser target on the port it names (waitBrowserTarget, the same law: a miss with the child is the law's skip or red, its
 *  «it last saw» naming the port file). `polls` asks `everyMs` apart for each of the two waits; `read` is the file's reader (a
 *  stand-in's) → { port, path, target } or null */
export async function waitPortFile(dir, opts = {}) {
  const { polls = 80, everyMs = 250, child = null, sleep = realSleep, now = Date.now, read = readPortFile, quiet = false } = opts;
  const file = path.join(String(dir), 'DevToolsActivePort');
  const ms = child && typeof child.pid === 'number' ? sinceSpawn(child, opts) : null, bornAt = ms === null ? null : now() - ms;
  let seen = 'no DevToolsActivePort in the profile', asks = 0, got = null;
  for (let i = 0; i < polls; i++) {
    if (child && ended(child)) { seen = `the browser exited (code ${child.exitCode}, signal ${child.signalCode}) before its port file`; break; }
    asks++;
    const r = read(file);
    if (r && r.port) { if (bornAt === null || r.mtimeMs >= bornAt - 1000) { got = r; break; } seen = `the profile's DevToolsActivePort is older than the browser's spawn (a previous browser's)`; }
    else if (r) seen = 'the profile\'s DevToolsActivePort holds no port yet';
    if (i < polls - 1) await sleep(everyMs);
  }
  waitPortFile.lastSeen = got ? 'the port file' : seen;
  if (!got) {
    if (!quiet) console.error(`  waitPortFile: no port file in ${dir} after ${asks} ask(s) ${everyMs} ms apart — ${seen}`);
    await judged({ found: null, seen: `the port file: ${seen}`, asks }, 'browser', opts);
    return null;
  }
  const target = await waitBrowserTarget(got.port, { ...opts, who: 'waitPortFile' });
  return target ? { port: got.port, path: got.path, target } : null;
}
/** the port file's reader: → { port, path, mtimeMs } (port null while its first line is not a port yet), or null when absent */
export function readPortFile(file) {
  try {
    const st = fs.statSync(file), [p = '', w = ''] = fs.readFileSync(file, 'utf8').split('\n');
    return { port: /^[1-9]\d*$/.test(p.trim()) ? Number(p.trim()) : null, path: w.trim(), mtimeMs: st.mtimeMs };
  } catch { return null; }
}
waitPageTarget.lastSeen = null; waitPageList.lastSeen = null; waitBrowserTarget.lastSeen = null; waitPortFile.lastSeen = null;

/** THE LAUNCH AND THE WAIT in one: → { child, port, target } (`wait: 'list'` → { …, list }; `wait: 'browser'` → the browser target). */
export async function startChrome(bin, args, opts = {}) {
  const { wait = 'page', polls, everyMs, askMs, deadlineMs, quiet, suite, who, verdict, ...spawnOpts } = opts;
  const port = portOf(args);
  if (port === null) throw new Error('startChrome: its argv names no fixed DevTools port (the port switch with a number) — the door asks that port');
  const child = launchChrome(bin, args, { stdio: 'ignore', ...spawnOpts });
  const w = Object.fromEntries(Object.entries({ polls, everyMs, askMs, deadlineMs, quiet, suite, who, verdict, child }).filter(([, v]) => v !== undefined));
  if (wait === 'browser') return { child, port, target: await waitBrowserTarget(port, w) };
  if (wait === 'list') return { child, port, list: await waitPageList(port, w) };
  return { child, port, target: await waitPageTarget(port, w) };
}

/** test-ci-gate §2k: every loop in `src` that compares something to 'page' (==/===, any spelling) and whose OWN waits are ALL on its
 *  error road — the old shape, any layout. A «wait» is an awaited call that is not an ask (no fetch / .json() in it), or a
 *  setTimeout / sleep / delay / pause / nap / wait call; «the error road» is a catch clause or the callback of a `.catch(...)`; the loop's update counts as its own (not the
 *  error road); a nested loop and its waits are its own loop. `acorn` is the caller's (this module needs none). → [{ line }] (an
 *  unparsable source answers [{ line: 0, error }]; a source that never quotes 'page' is not parsed) */
export function oldPageLoops(src, acorn) {
  if (!/['"`]page['"`]/.test(src)) return [];
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, locations: true }); } catch (e) { return [{ line: 0, error: e.message }]; }
  const LOOPS = new Set(['ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForOfStatement', 'ForInStatement']);
  const kids = (node) => { const out = []; for (const k of Object.keys(node)) { if (k === 'loc') continue; const v = node[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
  const each = (node, visit, anc = [], stopAtLoops = false) => { if (!node || typeof node.type !== 'string') return; if (stopAtLoops && anc.length && LOOPS.has(node.type)) return; visit(node, anc); const next = [...anc, node]; for (const k of kids(node)) each(k, visit, next, stopAtLoops); };
  const isPage = (n) => n && ((n.type === 'Literal' && n.value === 'page') || (n.type === 'TemplateLiteral' && n.expressions.length === 0 && n.quasis[0].value.cooked === 'page'));
  const isAsk = (n) => { let ask = false; each(n, (c) => { if (c.type !== 'CallExpression') return; const cal = c.callee; if ((cal.type === 'Identifier' && cal.name === 'fetch') || (cal.type === 'MemberExpression' && cal.property.type === 'Identifier' && cal.property.name === 'json')) ask = true; }); return ask; };
  const onErrorRoad = (anc) => anc.some((a, i) => a.type === 'CatchClause' || (a.type === 'CallExpression' && a.callee.type === 'MemberExpression' && a.callee.property.type === 'Identifier' && a.callee.property.name === 'catch' && i < anc.length - 1 && a.arguments.includes(anc[i + 1])));
  const hits = [];
  each(ast, (loop) => {
    if (!LOOPS.has(loop.type)) return;
    let page = 0, onError = 0, outside = 0;
    for (const part of [loop.body, loop.update, loop.test].filter(Boolean)) {
      each(part, (c, anc) => {
        if (c.type === 'BinaryExpression' && (c.operator === '===' || c.operator === '==') && (isPage(c.left) || isPage(c.right))) page++;
        const wait = (c.type === 'AwaitExpression' && !isAsk(c.argument)) || (c.type === 'CallExpression' && c.callee.type === 'Identifier' && /^(setTimeout|sleep|delay|pause|nap|wait)$/.test(c.callee.name));
        if (!wait) return;
        if (part === loop.body && onErrorRoad([loop, ...anc])) onError++; else outside++;
      }, [], true);
    }
    if (page > 0 && onError > 0 && outside === 0) hits.push({ line: loop.loc.start.line });
  });
  return hits;
}
