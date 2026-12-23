'use strict';
/**
 * AN AGENT-BROWSER DAEMON NOBODY HOLDS — THE ONE VERDICT (lane daemon-orphan-end, 2026-10-08). PURE: imports nothing.
 *
 * THE FACT (a fleet pod, 2026-10-07): 13 `agent-browser` daemons + 7 `Xvfb -auth …/agent-browser-xauth-*` with NO
 * Chrome child, up to 2.6 days old, each from a conversation that had ended or a temporary browser recorded "stopped
 * (idle)". The keeper ended a daemon only on Stop / Forget / the idle ceiling of a LEASED browser, so a daemon whose
 * browser and conversation were both gone was nobody's.
 *
 * THE RULE: a daemon THE KEEPER STARTED (its record names the pid + starttime, or its env names one of the keeper's
 * launch configs — the `--vibespace-keeper=<mark>` lineage) is ENDED, by identity, when it has had no Chrome child for
 * GRACE_MS, no lease names it, no verb / viewer came within GRACE_MS, and its conversation is gone (archived, killed)
 * or its record says stopped-idle for GRACE_MS. A stopped-idle daemon of a RUNNING conversation is kept for the next
 * verb (today's restart path) unless it has been idle past IDLE_CAP_MS — then it is ended and the next verb restarts it.
 * An Xvfb goes WITH its daemon (its child, or the one whose -auth file the daemon's env names), never alone. A daemon
 * the keeper did not start is REPORTED, never ended (lane H: ownership is a mark, never a directory).
 *
 * THE OTHER HALF (lane browser-daemon-survives-update, B-1574 — userW, profile jarvis-work, four freezes 10-05..10-18 after
 * server auto-updates): a daemon whose BROWSER ENDED is ended too, whoever holds it. MEASURED on agent-browser 0.38.2 +
 * Chrome 154 (the lane's probe): its Chrome SIGKILLed ⇒ the daemon reaps it and lives on idle (1–3 CPU ticks a minute) with
 * `session info` answering active:true for as long as anyone asks; it has no watch of its own — only its NEXT command
 * relaunches Chrome (in place, at about:blank, 174–222 ms); the whole Chrome SIGSTOPped ⇒ `session info` still answers.
 * So the check lives HERE, in the keeper's census: a daemon of ours that no LIVE record keeps (a live one is the tick's —
 * healed in place while a lease holds it, or closed by name) whose Chrome has been gone — or whose DevTools endpoint has
 * not answered — for BROWSER_ENDED_MS is ENDED by identity, with its Xvfb and its Chrome, and the journal and its row say
 * so; its holders' next command starts a fresh one. And at a SERVER RESTART (the update path IS one: scripts/update.sh →
 * systemd) each daemon of ours is RE-OWNED when its page answers and ended when it does not (reownVerdict) — never left.
 */
const GRACE_MS = 10 * 60 * 1000;
const IDLE_CAP_MS = 6 * 60 * 60 * 1000;
const SCAN_MS = 60 * 1000;
/** lane browser-daemon-survives-update: a daemon nobody keeps whose browser ENDED (gone, or its endpoint silent) this long
 *  is ended. The tick (5 s) heals a KEPT daemon's Chrome in place within one tick, and a relaunch takes ~0.2 s (measured);
 *  60 s is twelve ticks — a daemon still without an answering browser after that is waiting for nobody the keeper knows.
 *  With the census every SCAN_MS it is ended within 2 min of its browser's end. */
const BROWSER_ENDED_MS = 60 * 1000;

const base = (p) => String(p || '').split('/').pop();
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** The keeper's lineage of a daemon, read from its env: `AGENT_BROWSER_CONFIG` = a keeper launch config
 *  (`<configDir>/machine-ephemeral-<mark>.json` — configDirs: the keeper's dir and its realpath → the conversation key, `machine-<mark>.json` → the profile id).
 *  → `{kind: 'ephemeral'|'profile', mark}` | null (unmarked: not ours to end). */
function daemonMark(env, configDirs) {
  const cfg = env && typeof env.AGENT_BROWSER_CONFIG === 'string' ? env.AGENT_BROWSER_CONFIG : '';
  const dirs = (Array.isArray(configDirs) ? configDirs : [configDirs]).map((d) => String(d || '').replace(/\/+$/, '')).filter(Boolean);
  if (!cfg || !dirs.includes(cfg.slice(0, cfg.lastIndexOf('/')))) return null;
  const m = /^machine-(ephemeral-)?([a-z0-9][a-z0-9.-]{0,80})\.json$/i.exec(base(cfg));
  return m ? { kind: m[1] ? 'ephemeral' : 'profile', mark: m[2] } : null;
}

// ── row B-a2fc, DESIGN B (主开发 r11495, lane lg-vault-file): A DRIVER DAEMON THAT RUNS WITH THIS KEEPER'S OWN PLAIN FILE, IN A SESSION
// OF A PROFILE'S NAMESPACE THAT IS NOT THE PROFILE'S OWN SESSION, IS THE HUB'S TO END WHEN THAT PROFILE HAS NO LIVING BROWSER: BY THE
// DAEMON'S OWN NUMBER AND START, READ AGAIN BESIDE EACH SIGNAL; «NO LIVING BROWSER» IS TWO FACTS AT TWO CONSECUTIVE CENSUSES; NOT READ IS
// NEVER EMPTY; NOTHING OF A LIVING BROWSER IS TOUCHED. Nothing a lease or a mediated session is handed changes (C1): the plain file stays.
/** C2 + C3: a LEASE-SHAPED daemon from the census's row (its env, its Chrome children) → {profileId, namespace, session} | null. Its
 *  config is EXACTLY this keeper's plain file (`plainFiles`: the file in the keeper's folder, and in that folder's real path); its
 *  namespace is a profile's (vs-<profileId>) or a profile's with a browser handle (vs-<profileId>-<browserKey>); its session is PRESENT
 *  and NOT its namespace (a profile's OWN session — the keeper's on the attach road, a profile launched before launch marks — stays
 *  outside: today's rules). A daemon with a Chrome child in the table is a browser's own daemon: never this (C3). No requirement of the
 *  endpoint in its environment (the attach road's keeper calls drop it). The caller also requires that no local record names it. */
function leaseShape(d, plainFiles) {
  if (!d || !d.env || (Array.isArray(d.chrome) && d.chrome.length)) return null;
  const cfg = typeof d.env.AGENT_BROWSER_CONFIG === 'string' ? d.env.AGENT_BROWSER_CONFIG : '';
  if (!cfg || !(Array.isArray(plainFiles) ? plainFiles : [plainFiles]).includes(cfg)) return null;
  const namespace = typeof d.env.AGENT_BROWSER_NAMESPACE === 'string' ? d.env.AGENT_BROWSER_NAMESPACE : '';
  const session = typeof d.env.AGENT_BROWSER_SESSION === 'string' ? d.env.AGENT_BROWSER_SESSION : '';
  const m = /^vs-(bp-[0-9a-f]{8})(?:-(bk-[0-9A-Za-z~._-]{1,80}))?$/.exec(namespace);
  if (!m || !session || session === namespace) return null;
  return { profileId: m[1], namespace, session };
}
/** C5 + C6: the verdict on a lease-shaped daemon by the profile its namespace names, IN THIS ORDER. `live` = the profile's local record
 *  is live; `ident` = the identity the keeper records for that profile's browser (C4: its browser field, the attach road's own number
 *  and start; for a record that is not live, the last identity it kept with its verdict — C13); `tableStart` = that identity's start in
 *  THIS census's own table (undefined: absent; null: present, its start not read); `identity` = the identity module's three-state read
 *  of `ident` ('same' | 'gone' — gone, or its number reused | 'unknown'), null while not asked. → {act: 'skip'|'keep'|'ask'|'candidate',
 *  why, watch} — 'ask': read the identity module, then judge again; `watch`: the tick keeps the census for it (C9). */
function leaseBVerdict({ busy = false, remote = false, live = false, ident = null, tableStart, identity = null } = {}) {
  if (busy) return { act: 'skip', why: 'its profile is being started or stopped', watch: false };
  if (remote) return { act: 'keep', why: "its profile's record is not this hub's to judge (a paired machine's, or one this hub did not prove)", watch: false };
  const has = !!ident && Number.isInteger(ident.pid) && ident.pid > 1 && ident.starttime != null && ident.starttime !== '' && Number.isFinite(Number(ident.starttime));
  if (live && !has) return { act: 'keep', why: "its profile's live browser has no recorded identity", watch: false };
  if (live && tableStart === null) return { act: 'keep', why: "its profile's live browser's start could not be read", watch: false };
  if (live && tableStart !== undefined && Number(tableStart) === Number(ident.starttime)) return { act: 'keep', why: "its profile's browser lives", watch: true };
  if (has && identity == null) return { act: 'ask', why: 'its browser is not in the table as recorded: the identity module is read', watch: true };
  if (has && identity === 'same') return { act: 'keep', why: "its profile's recorded browser lives (read again)", watch: true };
  if (has && identity !== 'gone') return { act: 'keep', why: "its profile's recorded browser could not be proven gone — nothing is proven", watch: false };
  return { act: 'candidate', why: has ? "its profile's browser is gone by its recorded identity" : 'its profile has no living browser', watch: true };
}
/** The identity module's verdict (src/proc-identity.js judge) as C6's three states: 'same' | 'gone' (gone, or the number reused) |
 *  'unknown' (anything else — a read that failed, an identity that cannot be compared, a zombie: never «gone» on a doubt). */
function identityState(verdict) {
  if (verdict === 'same') return 'same';
  if (verdict === 'gone' || verdict === 'pid-recycled') return 'gone';
  return 'unknown';
}
/** A lease daemon's journal line: the profile, the namespace and the session by their ids only — never a label, never a path (C8).
 *  主开发 r11816 S1: the session is the daemon's own variable, unchecked by the shape (a driver run by hand may put a path or many lines
 *  there) — printed only in the hub's own session shapes (a conversation's key, a helper's, a person's browsing), anything else «?». */
const LEASE_SESSION_RE = /^vs-(?:bk-[0-9a-f]{8}(?:\.\d{1,4})?|hu-[0-9a-f]{8})$/;
function leaseLine({ pid, profileId, namespace = null, session = null, why, result }) {
  const s = typeof session === 'string' && LEASE_SESSION_RE.test(session) ? session : '?';
  return `the driver daemon pid ${pid} of ${profileId} (namespace ${namespace || '?'}, session ${s}): ${why} — ${result}`;
}

// ── 主开发 r15380 (4) / r15887: A REPLACED DRIVER. On a named profile every session's driver is ATTACHED to the profile's one Chrome, and more
// than one driver of ONE session can stand there: one serves, the others are reachable by no command and run on until the profile's browser
// ends. MEASURED on the real driver 0.38.2 (box row 3807): ending one leaves the browser, its tabs and what was typed as they were; a SOFT end
// removes the session's files BY PATH as it goes (daemon.rs, after its loop) and those are the PRESENT driver's by then, so the next command
// starts a third and the present one is lost; a HARD end touches no file. So a replaced one is ended HARD, by its number and its start. WHO
// SERVES is the process that TAKES a connection to the session's own socket (src/browser-facts.js `whoServes`): the socket is what every
// command of the session goes to, and nothing is asked OF a driver — its own word (`session info`) waits for the command that is out in it,
// is shown to who watches, and its client first removes files of any session of the profile. How such ones come to stand is NOT measured (a
// changed launch view ends the old one by itself; two first calls at once left one, three times of three).
/** …never in the first minute of a hub's life: what stands and who uses it is not whole yet */
const HUB_YOUNG_MS = 60 * 1000;
/** …a command seen to start on the session and not to end counts as out for this long: the longest one an agent's tool runs in the foreground */
const COMMAND_OUT_MS = 10 * 60 * 1000;
/** The census's lease-shaped daemons (`{ d, lease }`) → the sessions MORE THAN ONE driver stands for, each with its drivers: one namespace AND
 *  one session. leaseShape let in only this hub's own (its plain file by its whole path), so another hub's never stands beside them. */
function crowdedSessions(leases) {
  const by = new Map();
  for (const x of Array.isArray(leases) ? leases : []) {
    if (!x || !x.d || !x.lease) continue;
    const key = `${x.lease.namespace}\0${x.lease.session}`, s = by.get(key) || { key, profileId: x.lease.profileId, namespace: x.lease.namespace, session: x.lease.session, drivers: [] };
    s.drivers.push({ pid: x.d.pid, starttime: x.d.starttime == null ? null : x.d.starttime });
    by.set(key, s);
  }
  return [...by.values()].filter((s) => s.drivers.length > 1);
}
/** ONE crowded session judged → { act: 'keep' | 'look' | 'ask' | 'candidate', why, at, serving, replaced }. 'look' = who stands on its drivers was
 *  not read yet (`ties`, src/browser-facts.js driverTies' Map); 'ask' = they were, and who serves at `at` was not (`answer`, whoServes': `pid` took
 *  the connection, `filePid` is what the session's pid file names). The two numbers must be ONE: a driver writes its pid file before it takes the
 *  socket (daemon.rs), so two that started together can leave the file of one over the socket of the other — and with the named one ended, the
 *  driver's own clean-up of a stale file would take the serving one's socket. A replaced one somebody watches (`streams`: a live view, the trace) stands on. The SAME
 *  verdict is put again beside the signal, over what is read then. Anything not read, not told, or told of another ends none. */
function replacedVerdict({ session = '', namespace = '', drivers = [], young = false, held = false, busy = false, lives = false, commandOut = false, sized = false, recorded = false, ties, answer } = {}) {
  const no = (why, act = 'keep', at = null) => ({ act, why, at, serving: null, replaced: [] });
  if (!Array.isArray(drivers) || drivers.length < 2) return no('one driver stands for its session');
  if (young) return no('this hub has just started');
  if (held) return no('its profile is set aside: the person decides on its row');
  if (busy) return no('its profile is being started, stopped or switched');
  if (!lives) return no("its profile's browser is not proven to live: the other judgement's");
  if (commandOut) return no('a command of its session is out');
  if (sized) return no('a page size was set on its browser: it may go with the driver that set it');
  if (recorded) return no('its profile is recorded: a recording runs inside the driver it was started in');
  if (ties === undefined) return no('who stands on its drivers was not read yet', 'look');
  const on = drivers.map((d) => ({ d, tie: (ties && ties.get(d.pid)) || null }));
  if (on.some((x) => !x.tie || !x.tie.read)) return no('who stands on one of its drivers could not be read');
  const at = on[0].tie.at;
  if (on.some((x) => x.tie.at !== at)) return no('its drivers listen at two places');
  if (!String(at).endsWith(`/namespaces/${namespace}/run/${session}.sock`)) return no("its drivers do not listen at the session's own place");
  if (on.some((x) => x.tie.taken.length || x.tie.loose)) return no('a command is out in one of its drivers');
  if (answer === undefined) return no('which driver serves it was not read yet', 'ask', at);
  if (!answer || !Number.isInteger(answer.pid)) return no('which driver serves it could not be told');
  if (answer.filePid !== answer.pid) return no("the session's pid file names another driver than the one that serves it");
  const serving = drivers.find((d) => d.pid === answer.pid);
  if (!serving || serving.starttime == null) return no('the driver that serves it is not one of those the table shows');
  return { act: 'candidate', why: 'another driver serves its session now', at, serving: `${serving.pid}:${serving.starttime}`, replaced: on.filter((x) => x.d !== serving && x.d.starttime != null && !x.tie.streams).map((x) => x.d) };
}
/** TWO CENSUSES IN A ROW, ONE SESSION A CENSUS. `seen` = the last census's found ones (`<pid>:<starttime>` → who served then); `found` = this
 *  census's candidates ([{ key, serving, replaced }]) → { seen, ripe }: `ripe` = the first session with drivers found the last time too, under
 *  the SAME serving one, and those alone. A driver not found this time is counted from nought again. */
function replacedStep(seen, found) {
  const next = new Map(); let ripe = null;
  for (const f of Array.isArray(found) ? found : []) {
    const again = f.replaced.filter((d) => seen.get(`${d.pid}:${d.starttime}`) === f.serving);
    for (const d of f.replaced) next.set(`${d.pid}:${d.starttime}`, f.serving);
    if (!ripe && again.length) ripe = { ...f, replaced: again };
  }
  return { seen: next, ripe };
}
/** Its journal line: the number, the session's id and the reason (a session in none of the hub's own shapes is «?», as leaseLine's). */
function replacedLine({ pid, session = null, why, result }) {
  return `the replaced driver pid ${pid} of session ${typeof session === 'string' && LEASE_SESSION_RE.test(session) ? session : '?'}: ${why} — ${result}`;
}

/** One /proc walk's rows (`{pid, ppid, starttime, startedAt, argv, env?}`) → the daemons with their Chrome children
 *  and their Xvfb. A daemon = an `agent-browser*` argv[0] started with AGENT_BROWSER_DAEMON=1 (a client verb is not one). */
function daemonsFromRows(rows) {
  const all = (Array.isArray(rows) ? rows : []).filter((r) => r && Number.isInteger(r.pid));
  const byPid = new Map(all.map((r) => [r.pid, r]));
  // lane ledger-dedup-law r12: the table indexed ONCE — its children by parent, its Xvfbs (each daemon filtered the WHOLE
  // table for its children, its grandchildren and its Xvfb: O(daemons × processes) a call, and the keeper's census called
  // it once more per daemon it had seen — ~100 ms of one loop turn over 18 daemons × 1 169 processes, 272 ms on a busier
  // box: test-boot-loop-hold's law). The same answer, in the table's order.
  const kidsOf = new Map();
  for (const r of all) { let k = kidsOf.get(r.ppid); if (!k) kidsOf.set(r.ppid, (k = [])); k.push(r); }
  const kids = (pid) => kidsOf.get(pid) || [];
  const isXvfb = (r) => /^Xvfb$/.test(base((r.argv || [])[0]));
  const xvfbs = all.filter(isXvfb);
  const authOf = (r) => { const a = r.argv || []; const i = a.indexOf('-auth'); return i >= 0 ? String(a[i + 1] || '') : ''; };
  const isChrome = (r) => !isXvfb(r) && !/agent-browser/.test(base((r.argv || [])[0])) && !(r.argv || []).some((x) => /^--type=/.test(String(x)));
  // lane browser-daemon-survives-update: the Chrome's own endpoint (its DevTools port, its directory) off its argv
  const argOf = (r, k) => { const a = (r.argv || []).find((x) => String(x).startsWith(k + '=')); return a ? String(a).slice(k.length + 1) : null; };
  const daemons = all.filter((r) => /agent-browser/.test(base((r.argv || [])[0])) && r.env && r.env.AGENT_BROWSER_DAEMON === '1');
  return daemons.map((d) => {
    const near = [...kids(d.pid), ...kids(d.pid).flatMap((k) => kids(k.pid))];
    const xa = d.env && d.env.XAUTHORITY ? String(d.env.XAUTHORITY) : '';
    const xvfb = xvfbs.filter((r) => near.includes(r) || (xa && authOf(r) === xa));
    return {
      pid: d.pid, ppid: d.ppid, cdp: !!(d.env && d.env.AGENT_BROWSER_CDP), starttime: d.starttime == null ? null : d.starttime, startedAt: num(d.startedAt), env: d.env || {},
      chrome: near.filter(isChrome).map((r) => ({ pid: r.pid, starttime: r.starttime, port: Number(argOf(r, '--remote-debugging-port')) || null, dir: argOf(r, '--user-data-dir') })),
      xvfb: [...new Set(xvfb)].map((r) => ({ pid: r.pid, starttime: r.starttime, auth: authOf(r) || null })),
      parentAlive: byPid.has(d.ppid),
    };
  });
}

/**
 * THE VERDICT for one daemon → `{act: 'end'|'keep'|'report', why}`.
 *   daemon            {pid, starttime, owned, stoppedIdleAt|null, noBrowserSince}
 *   browserAlive      a Chrome child is alive now
 *   leases            how many leases / holders name its browser
 *   conversationAlive 'running' | 'gone' | null (a named profile's daemon has no conversation)
 */
function daemonVerdict({ daemon, browserAlive = false, leases = 0, conversationAlive = null, lastVerbAt = 0, lastViewerAt = 0, now, graceMs = GRACE_MS, idleCapMs = IDLE_CAP_MS, silentSince = null, endedMs = BROWSER_ENDED_MS } = {}) {
  const d = daemon || {};
  if (!d.owned) return { act: 'report', why: d.cdp ? 'a session attached to a browser over CDP (not started by this keeper)' : 'not started by this keeper (no launch mark, no record)' };
  const t = num(now);
  // lane browser-daemon-survives-update — THE OTHER HALF: no LIVE record keeps it (`stoppedIdleAt` set: a stopped record,
  // or none) and its browser ENDED ≥ endedMs ago ⇒ ended, whatever leases it and however recent its last command
  if (d.stoppedIdleAt != null && d.starttime != null && !d.cdp) {
    if (!browserAlive && t - num(d.noBrowserSince) >= endedMs) return { act: 'end', why: `its browser ended ${durText(t - num(d.noBrowserSince))} ago and no live record keeps it`, ended: true };
    if (browserAlive && silentSince != null && t - num(silentSince) >= endedMs) return { act: 'end', why: `its browser has not answered CDP for ${durText(t - num(silentSince))} and no live record keeps it`, ended: true };
  }
  if (browserAlive) return { act: 'keep', why: 'its browser is alive' };
  if (num(leases) > 0) return { act: 'keep', why: 'a lease holds it' };
  if (d.starttime == null) return { act: 'keep', why: 'its identity is unproven (no starttime)' };
  if (t - num(d.noBrowserSince) < graceMs) return { act: 'keep', why: 'within the grace since its browser went' };
  if (t - num(lastVerbAt) < graceMs) return { act: 'keep', why: 'a command came within the grace' };
  if (t - num(lastViewerAt) < graceMs) return { act: 'keep', why: 'a viewer came within the grace' };
  if (conversationAlive === 'gone') return { act: 'end', why: 'its conversation is gone' };
  const idleSince = Math.max(num(lastVerbAt), num(d.stoppedIdleAt));
  if (d.stoppedIdleAt == null) return { act: 'keep', why: 'its record is live' };
  if (t - num(d.stoppedIdleAt) < graceMs) return { act: 'keep', why: 'stopped-idle within the grace' };
  if (conversationAlive === 'running') return t - idleSince > idleCapMs ? { act: 'end', why: `idle past ${durText(idleCapMs)} (its conversation is running: the next command restarts it)` } : { act: 'keep', why: 'its conversation is running (kept for the next command)' };
  return { act: 'end', why: 'recorded stopped (idle) with no browser' };
}

function durText(ms) {
  if (num(ms) < 60000) return `${Math.max(0, Math.round(num(ms) / 1000))} s`; // lane browser-daemon-survives-update: a bound under a minute
  const m = Math.max(0, Math.round(num(ms) / 60000));
  if (m < 60) return `${m} min`;
  const h = m / 60;
  return h < 48 ? `${Math.round(h * 10) / 10} h` : `${Math.round(h / 24 * 10) / 10} d`;
}
/** The profile row's words after an ending. */
function rowNote(idleMs) { return `stopped — the daemon was ended after ${durText(idleMs)} idle (restarts on the next command)`; }
/** lane browser-daemon-survives-update: the row's words after a daemon whose browser ended was ended (`status` says it). */
function endedNote({ why = '', at = 0 } = {}) { return `stopped — its browser daemon was ended at ${clock(at)} UTC: ${why} (the next command starts a fresh one)`; }
const clock = (ms) => { const d = new Date(num(ms)); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };

/**
 * lane browser-daemon-survives-update — A SERVER RESTART RE-OWNS OR ENDS, NEVER LEAVES (PURE). A daemon of THIS instance
 * found at boot (its record names it, or the keeper's launch mark of a known profile) → `{act: 're-own' | 'end', why}`,
 * first match wins (`daemonAnswered` = its `session info` answered within the runtime's bound, `active` = it says a browser
 * runs in its namespace, `ask` = browser-viewport pageAnswers over its endpoint, null = no endpoint known):
 *   · the daemon did not answer                       ⇒ end   (its holders' next command starts a fresh one)
 *   · it answered, no browser in its namespace         ⇒ end
 *   · no endpoint to ask                               ⇒ re-own 'unasked' (the tick judges it from there)
 *   · nothing listens at its endpoint (refused)        ⇒ re-own 'gone' (MEASURED: its Chrome SIGKILLed ⇒ the daemon answers and
 *                                                               its next command relaunches Chrome in place in ~0.2 s — the tick's
 *                                                               heal; a live record keeps it, never an orphan)
 *   · its page list silent (no answer in the bound)   ⇒ end   (MEASURED: the whole Chrome SIGSTOPped ⇒ `session info` still
 *                                                               answers active:true — the daemon's answer never proves a browser)
 *   · no page open, the list answered                  ⇒ re-own
 *   · a page REACHED (its tab's browser side answered,  ⇒ re-own (a page held by a dialog or a busy renderer is still a browser
 *     or its renderer)                                            the user may want; the restart verdict judges its renderer)
 *   · no page reached within the bound                 ⇒ end
 */
/** B-346d (主开发 r9290) — NOT ANSWERED IS NOT DEAD: a page held by its own dialog keeps the driver's daemon from answering anything
 *  for about thirty seconds (measured on the real driver: the keeper's own session-info ask ran out at 15 006 ms behind a navigation the
 *  page's leave-page dialog held, the next answered 11 994 ms later). The RECORDED process (its pid and start: `recorded`) whose
 *  pages are reached is the record's own and stays live; where the pages are not reached either, the verdict stands */
const SILENT_WHY = 'its daemon did not answer its session info in time — a page\'s own dialog may be holding it; its page answers, so it is kept';
function pagesReached(ask) {
  const pages = ask && typeof ask === 'object' && ask.list === true && Array.isArray(ask.pages) ? ask.pages.filter((x) => x && typeof x === 'object') : [];
  return pages.some((x) => x.reached === true || x.answered === true);
}
function reownVerdict({ daemonAnswered = false, active = false, ask = null, recorded = false } = {}) {
  if (!daemonAnswered) {
    if (recorded && pagesReached(ask)) return { act: 're-own', why: SILENT_WHY, silent: true };
    return { act: 'end', why: 'its daemon did not answer (session info) within its bound' };
  }
  if (!active) return { act: 'end', why: 'its daemon answered but runs no browser' };
  if (!ask || typeof ask !== 'object') return { act: 're-own', why: 'its daemon answers (no endpoint recorded to ask its page)' };
  const pages = Array.isArray(ask.pages) ? ask.pages.filter((x) => x && typeof x === 'object') : [];
  if (ask.list !== true && ask.refused === true) return { act: 're-own', why: 'its daemon answers and nothing listens at its endpoint (its browser is gone — its next command starts it again in place)' };
  if (ask.list !== true) return { act: 'end', why: `its browser does not answer CDP (the page list: ${String(ask.error || 'no answer').slice(0, 120)})` };
  if (!pages.length) return { act: 're-own', why: 'its browser answers (no page open)' };
  const reached = pages.filter((x) => x.reached === true || x.answered === true).length;
  if (reached) return { act: 're-own', why: `its page answers (${reached} of ${pages.length})` };
  return { act: 'end', why: `none of its ${pages.length} page(s) answered within the bound` };
}
/** B-346d (主开发 r9284): THE STOP's SWEEP OF ITS NAMESPACE, judged — PURE. `answers` = one a session whose socket stands in the
 *  record's own namespace folder: the driver's launch-free word for it ({session, answered, active, pid, socketDir}) and the start
 *  read for its pid; a table pid (`tablePid`, never signalled) names one that did not answer. PROVEN = it answered, runs, its socket
 *  folder IS this record's namespace folder (`runDir`), and its start is read and at or after the record's (born under this record);
 *  anything else is LEFT, with its why → { prove: [{session, pid, starttime}], leave: [{session, pid|null, why, unproven?, starttime?}] } (`unproven`, r15769:
 *  it answers and runs, and only the proof is missing: the person's way on is another than for one that does not answer) */
function namespaceVerdict(answers = [], { runDir = '', recStart = null, tableRead = true } = {}) {
  const prove = [], leave = [];
  const st0 = recStart == null || String(recStart) === '' ? null : Number(recStart);
  for (const a of Array.isArray(answers) ? answers : []) {
    if (!a || typeof a !== 'object') continue;
    const session = String(a.session || '?').slice(0, 80), pid = Number.isInteger(a.pid) && a.pid > 1 ? a.pid : null;
    if (!a.answered) {   // r9551 (F1): A STALE SOCKET FILE IS NOT A DAEMON — no process of that session in a table THAT WAS READ: nothing stands
      // r9766 (b): the words by what the ask saw — its bound ran out (timedOut), a refusal of its own, or not known; NOT READ IS NEVER
      // EMPTY: a table that could not be read keeps the session LEFT and named (no pid), never «nothing stands»
      const asked = a.silent === true && pid ? `its session names process ${pid}, which may be another program's by now, and its driver gave no answer of its own` : a.timedOut === true ? 'it did not answer its session info within its bound (a page\'s own dialog may hold it)' : a.timedOut === false ? 'it refused its session info' : 'it did not answer its session info';
      if (Number.isInteger(a.tablePid) && a.tablePid > 1) leave.push({ session, pid: a.tablePid, why: `${asked}: not proven, left` });
      else if (tableRead === false) leave.push({ session, pid: null, why: `${asked}, and the process table could not be read${runDir ? ` (its socket file ${runDir}/${session}.sock)` : ''}: not proven, left` });   // r9923 (the round's should): the file named — the person's way out on a hub with no /proc
      continue;
    }
    if (!a.active || !pid) continue;   // nothing runs under that session: nothing to end
    if (!runDir || String(a.socketDir || '') !== String(runDir)) { leave.push({ session, pid, starttime: a.starttime, unproven: true, why: 'its socket folder is not this record\'s namespace: not proven, left' }); continue; }
    const st = a.starttime == null || String(a.starttime) === '' ? NaN : Number(a.starttime);
    if (!Number.isFinite(st)) { leave.push({ session, pid, starttime: null, unproven: true, why: 'its start could not be read: not proven, left' }); continue; }
    if (st0 != null && Number.isFinite(st0) && st < st0) { leave.push({ session, pid, starttime: a.starttime, unproven: true, why: 'it was born before this record: not proven, left' }); continue; }
    prove.push({ session, pid, starttime: a.starttime });
  }
  return { prove, leave };
}
/** r9551 (F3): the words of a silent re-own name the cause the runtime saw — a timeout (its bound ran out: SILENT_WHY), or the refusal's own
 *  code (a CLI not confirmed, a folder refused, a character-type error): never «a page's own dialog» for what was not silence */
function silentNoteFor(raw) {
  if (raw && raw.killed) return SILENT_WHY;
  const code = raw && raw.code != null && raw.code !== '' ? String(raw.code).slice(0, 60) : 'no answer';
  return `its daemon did not answer its session info (${code}) — its page answers, so it is kept`;
}
/** The boot's ONE journal line per daemon it judged (re-owned or ended). */
function reownLine({ pid, profileId = '', label = '', act, why, result = null } = {}) {
  return `boot: the browser daemon pid ${pid} of ${profileId}${label ? ` "${label}"` : ''} ${act === 're-own' ? 'RE-OWNED' : 'ENDED'} — ${why}${result ? `: ${result}` : ''}${act === 're-own' ? '' : ' (the next command starts a fresh one)'}`;
}
/** ONE journal line per ending. */
function endedLine({ pid, why, conversation = null, idleMs = 0, result = 'ended', xvfb = [], chrome = [] } = {}) {
  const x = xvfb.length ? `; its Xvfb ${xvfb.map((v) => `pid ${v.pid} ${v.result}`).join(', ')}` : '';
  const c = chrome.length ? `; its browser ${chrome.map((v) => `pid ${v.pid} ${v.result}`).join(', ')}` : ''; // lane browser-daemon-survives-update
  return `ended the browser daemon pid ${pid} (${why}; ${chrome.length ? 'its browser not answering' : `no browser for ${durText(idleMs)}`}${conversation ? `; conversation ${conversation}` : ''}): ${result}${c}${x}`;
}
function reportLine({ pid, startedAt = 0, now = 0 } = {}) {
  return `the browser daemon pid ${pid} (up ${durText(num(now) - num(startedAt))}) has no browser and was not started by this keeper (no launch mark, no record) — reported, left running`;
}

module.exports = { GRACE_MS, IDLE_CAP_MS, SCAN_MS, BROWSER_ENDED_MS, SILENT_WHY, daemonMark, leaseShape, leaseBVerdict, identityState, leaseLine, HUB_YOUNG_MS, COMMAND_OUT_MS, crowdedSessions, replacedVerdict, replacedStep, replacedLine, daemonsFromRows, daemonVerdict, durText, rowNote, endedNote, endedLine, reportLine, reownVerdict, reownLine, pagesReached, namespaceVerdict, silentNoteFor };
