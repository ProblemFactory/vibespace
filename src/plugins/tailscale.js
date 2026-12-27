// The TAILSCALE built-in plugin (2.140.0, B-2d44 — the first plugin; moved out of src/plugins.js by lane dc-plugins,
// 2026-10-04: one file per built-in plugin, registered by ONE line in src/plugins/index.js). Dual mode —
//   • kernel: /dev/net/tun usable (+ root or passwordless sudo) → full tunnel
//     (SMB/NFS mounts to tailnet hosts work). Helm exposes an optional tun
//     device + NET_ADMIN for this.
//   • userspace: no tun needed, runs as the plain user —
//     `--tun=userspace-networking` + a local SOCKS5/HTTP proxy (ssh/http to
//     tailnet hosts work through localhost:<port>).
// A SYSTEM tailscaled (the dev-machine case) is detected and reported, never
// managed. Our instance runs with its OWN --socket and --statedir so it can
// coexist with a system daemon. The node key lives in the statedir → a pod
// rebuild reconnects WITHOUT re-login (the whole point).
// THE DNS RULE (lane tailscale-plugin-pod-dns, 2026-10-19 — PURE src/tailscale-dns.js): Tailscale never takes over this
// container's resolver. Every `tailscale up` and every start of OUR daemon carries --accept-dns=<verdict> (false on a
// cluster pod, a cluster-managed resolv.conf or userspace networking; true only on a bare machine in kernel mode whose
// person turned on the MagicDNS row); a resolv.conf Tailscale rewrote while the verdict says no is healed at start /
// boot with ONE `tailscale set --accept-dns=false` (tailscaled restores the resolver it saved), logged once. Tailnet
// names keep working without it: lookup(name) answers from OUR daemon's `status --json` (the hub's ssh host records).
// BROWSERS REACH TAILNET HOSTS BY NAME (lane tailnet-names, 2026-11-05 — PURE src/tailnet-reach.js): reach() hands the same
// table + Self (this machine is a device too) + the tailnet's suffix, the sign-in state, the mode and the proxy ports (no new
// read: the status --json above carries them); the hub's browsers route only the devices through it (src/server/tailnet-door.js).
// r2: the table is PERSISTED with its time (`tailnetTable` on the record: suffix, state, Self, peers) and read back at boot as
// «stale but known» — a restarted hub's first browser knows the names; reachFresh(ms) waits for ONE bounded status read when
// the table is stale (≤ 2 s), and a stopped plugin's miss can still say «a Tailscale name — the plugin is off». r3: the WHOLE
// table (no cap — a 250-device tailnet routes its 250th); a read pending a whole wait is known hung (no second wait).
// STOP ENDS THIS FOLDER'S OWN PROGRAM, AND SAYS «STOPPED» ONLY WHEN IT ENDED (B-55ac, 主开发 r16035 / r16088). «Ours» is read from
// the process: its start first, then its arguments (the program is tailscaled, its socket exactly this folder's). The record's `run`
// holds number, start and boot, and whether THIS plugin's start went through sudo. Stop sends ONE soft signal by that identity, waits
// for the end, and only then forgets the program; the highest rights are asked only where the record says the start had them.
// Where the machine hides root's processes nothing is found: this folder's own socket is asked before anything is called stopped.
// A START THAT ENDS IN ITS FIRST SECONDS is said on the row with the last line it wrote, and where a changed setting had ended another one
// for it, that one's form is started again (r16499). What sudo would allow is asked in the form that lists and runs nothing.
// The plugin contract (create(h) → verbs, the host handle h) is described in src/plugins.js.
const fs = require('fs');
const path = require('path');
const net = require('net');
const { spawn, execFile } = require('child_process');
const { whichKept, whichNow } = require('./which-kept.js'); // lane hub-sync-holds: where a command lives, KEPT — never a synchronous child on the loop's turn
const { landPrograms, installer, refused, INSTALL_MS } = require('./program-land.js');   // B-574d: a downloaded program's ONE road to bin/, off the loop, proven before it is unpacked
const SIGN = require('./tailscale-sign.js');   // 主开发 r15540: the maker's signature on its archive (PURE)
// ONE async child with a timeout → {code, out} (code null on spawn failure / timeout) — never a sync child on the hub's loop (rank 13)
// `late` = no answer came: its bound ran out, or the starter lost it — what the child did is not known (B-55ac, r16446).
// an async child with its timeout — it NEVER throws or rejects (rank 13 round 2: a probe with nothing to run answers what it
// knows): no program ⇒ {code: null}; an aborted ask (`signal`, the manager's bound) starts nothing and kills the child it holds
// B-323e (lane bl-keys-misc, 主开发 r1351 (5)): it rides the hub's STARTER (src/server/child-starter.js) — never a fork of the hub
// (the Log-in dialog asks the status every 3 s). The starter ends the child at its bound (SIGKILL at `ms`); an aborted ask stops
// waiting at once ({code: null}) — its child ends at that bound (the starter kills by its own timer, never by a pid of ours)
const run = (prog, args, ms, signal) => new Promise((resolve) => {
  if (!prog || (signal && signal.aborted)) return resolve({ code: null, out: '' });
  let over = false;
  const end = (r) => { if (over) return; over = true; if (signal) signal.removeEventListener('abort', onAbort); resolve(r); };
  const onAbort = () => end({ code: null, out: '' });
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  Promise.resolve().then(() => require('../server/child-starter').childStarter().run(prog, args, { timeoutMs: ms, capture: true, maxBuffer: 4 << 20, envAdd: { PATH: process.env.PATH || '' } }))
    .then((r) => end({ code: r && r.started !== false && !r.unknown && !r.timedOut && !r.overflow && typeof r.code === 'number' ? r.code : null, late: !!(r && r.started !== false && (r.timedOut || r.unknown)), out: String((r && r.stdout) || '') }), () => end({ code: null, out: '' }));
});
const { pidCmdline, pidArgv } = require('./proc.js');
const PI = require('../proc-identity.js');
const DNS = require('../tailscale-dns.js');
const { serviceEnv } = require('../agent-env.js');

const SOCKS_PORT = Number(process.env.VIBESPACE_TAILSCALE_SOCKS_PORT || 1055);

/** 主开发 r16088 (a): WHAT RUNS WITH THE HIGHEST RIGHTS, whole: its own path first (r16251: the small programs it calls are the system's, never
 *  what the hub's PATH names), the start read again, then one soft signal on the next line. Its two arguments are a number and a start,
 *  each checked for its form before it is handed; no word a person or another program chose */
const WITHHELD = 3;   // the act's own answer where it read another start, or could read none: nothing was signalled (r16272)
const ROOT_END = `PATH=/usr/sbin:/usr/bin:/sbin:/bin; export PATH\n${PI.procIdentityShellFns()}\nif vs_same_proc "$1" "$2"; then kill -TERM "$1"; else exit ${WITHHELD}; fi`;
const END_WAIT_MS = 10000;
/** Stop's refusals (src/lib/plugins-ui.js words them by their code, in the page's language) */
const NOT_ENDED = {
  tunnel_not_allowed: (pid) => `Tailscale still runs (pid ${pid}): this machine did not let VibeSpace end it, and nothing else was tried`,
  tunnel_still_running: (pid) => `Tailscale was asked to end and still runs (pid ${pid}); nothing harder was tried`,
  tunnel_birth_unknown: (pid) => `Tailscale still runs (pid ${pid}): this machine did not show when it started just then, so nothing was signalled`,
  tunnel_end_unanswered: (pid) => `Tailscale still runs (pid ${pid}): this machine gave no answer in time when it was asked, with administrator rights, to end it`,
  tunnel_hidden: () => 'Tailscale may still run for this VibeSpace: this machine does not show which process holds its socket, so nothing was ended',
};
/** what a start lacks on this machine, by its code: a Start answers it, and it stands on the row until one can be met (r16446) */
const LACKS = {
  tunnel_no_program: 'tailscaled not installed — run install first',
  tunnel_no_device: 'kernel mode needs /dev/net/tun — this machine has none; use auto or userspace',
  tunnel_no_rights: 'kernel mode is started through sudo, which gave this hub no administrator rights without a typed password; use auto or userspace',
};
/** the refusal of a new start beside a Tailscale of the system, by its code: the journal names it. No lack of this machine, and no start that could not be made: nothing of it stands on the row */
const OF_THE_SYSTEM = 'system_tailscale_runs';
/** the first seconds of a start (r16499): one that ends within them is said on the row. Longer than a slow sudo takes to refuse */
const FIRST_MS = 30000;

module.exports = {
  id: 'tailscale',
  label: 'Tailscale',
  description: 'Join your tailnet — reach home/LAN machines (NAS, dev boxes) from this instance. State persists across container rebuilds; no re-login.',
  provides: ['tunnel'],
  create(h) {
    const loginProcs = new Map(); // id → {proc, authUrl}
    let kept = null; // the last statusAsync() answer — status() reads it (lane hub-sync-holds, rank 13)
    const tsDir = () => h.dir;
    // where a binary lives: OUR copy, else the PATH's — the kept answer (sync callers) or a fresh one (async callers)
    const tsBin = (name) => { const local = path.join(tsDir(), 'bin', name); return fs.existsSync(local) ? local : whichKept(name); };
    const tsBinNow = async (name, signal) => { const local = path.join(tsDir(), 'bin', name); return fs.existsSync(local) ? local : whichNow(name, { signal }); };
    const tsSock = () => path.join(tsDir(), 'tailscaled.sock');
    const sockFits = () => require('../sock-path.js').socketPathFits(tsSock(), process.platform);
    const tsPidFile = () => path.join(tsDir(), 'tailscaled.pid');
    /** is this argument list THIS FOLDER'S tailscaled: the word before the first option is the program (itself, or handed to sudo), and its
     *  socket is exactly ours — a pager on its log, the command line on the same socket, a tailscaled of another folder are not */
    const isOurArgv = (argv) => { const i = argv.findIndex((a) => a.startsWith('--')); return i > 0 && path.basename(argv[i - 1]) === 'tailscaled' && argv.includes(`--socket=${tsSock()}`); };
    // the number in our file, while the process it names is ours by its arguments. No signal 0 is asked: through sudo the program is
    // root's, the system refuses that question, and the refusal used to read as «not running»
    const tsOurDaemonPid = () => {
      try {
        const pid = Number(fs.readFileSync(tsPidFile(), 'utf-8').trim());
        if (Number.isInteger(pid) && pid > 1 && isOurArgv(pidArgv(pid))) return pid;
      } catch { }
      return null;
    };
    /** WHICH process that is: its start read first, then its arguments — a number handed on between the two pairs the old start with the
     *  new words, and no signal goes by that pair → { pid, start, bootId } | null (not ours, over, or its start not read) */
    const oursAt = (pid) => { const b = PI.hasProc() ? PI.startTokenOf(pid) : { token: '' }; return b.token && isOurArgv(pidArgv(pid)) ? { pid, start: b.token, bootId: PI.bootToken() } : null; };
    const writePid = (pid) => fs.writeFileSync(tsPidFile(), String(pid)), dropPid = () => { try { fs.unlinkSync(tsPidFile()); } catch { } };
    /** a program of ours that runs with no record of its run (an older build started it), or with its file lost: into the record ONCE */
    const take = (id) => {
      if (tsOurDaemonPid() !== id.pid) writePid(id.pid);
      const had = h.peek().run; if (had && had.pid === id.pid && had.start === id.start) return had;
      const rec = h.rec();
      rec.run = { ...id, sudo: rec.mode === 'kernel' && process.getuid?.() !== 0, at: Date.now() };   // `mode` = this plugin's own last start: kernel mode of a hub that is not root went through sudo
      h.save();
      console.log(`[plugins] tailscale: tailscaled (pid ${id.pid}) already runs on this folder's own socket — taken into the record`);
      return rec.run;
    };
    /** no process of ours was found: does something still answer on THIS FOLDER'S OWN socket. Where a machine hides other users' processes
     *  (`hidepid`) a program of root's stands in no listing, and «not found» is no «ended». Only two answers say nobody (r16251): no such
     *  file, and refused (a socket file nobody serves refuses at once); any other failed ask may stand before a living one. A path no
     *  socket can have is served by nobody */
    const socketTaken = () => new Promise((resolve) => {
      if (!sockFits().fits) return resolve(false);
      let s = null;
      const end = (v) => { clearTimeout(t); if (s) s.destroy(); resolve(v); };
      const t = setTimeout(() => end(true), 1000);   // taken and not answered: somebody holds it
      s = net.connect(tsSock());
      s.once('connect', () => end(true));
      s.once('error', (e) => end(!(e && (e.code === 'ENOENT' || e.code === 'ECONNREFUSED'))));
    });
    /** A KILLED PROGRAM IS DEAD BY ITS ENTRY as soon as its first thread is, and its arguments read as nothing; until its last thread has ended they hold this
     *  folder's socket (r16706). So the socket is asked behind that: what answers then is another one. Three seconds at most: one that stays is somebody.
     *  `signal` = the card's reading was given up: it waits no more, and asks nothing */
    const threadsOf = (pid) => { try { return fs.readdirSync(`/proc/${pid}/task`).length; } catch { return 0; } };
    const dying = () => { const run = h.peek().run; return PI.hasProc() && !!run && !!run.start && PI.judge(PI.identityFromToken(run.pid, run.start, run.bootId)).verdict === 'zombie' && threadsOf(run.pid) > 1; };
    const stillAnswers = async (signal) => { const gone = () => !!signal && signal.aborted, until = Date.now() + (Number(h.opts.tunnelLastMs) > 0 ? Number(h.opts.tunnelLastMs) : 3000); while (dying() && !gone() && Date.now() < until) await new Promise((res) => setTimeout(res, 50)); return !gone() && socketTaken(); };
    let notEnded = null; // the last Stop that did not end it → {code, pid}: said on the row while that program runs
    let heldSetting; // the number of the program that a changed setting's Stop did not end: that setting is not in force while it runs (null = one this machine hides)
    let unmet = null; // what the last start, or the last changed setting, lacked on this machine, or that it ended at once or could not be made → {code, said, why, back}: said on the row until one can be met, or a Stop
    let newest = null; // the newest start this hub made → {pid, asked, form, until}: `asked` = an order of this hub asked it to end, `until` = the end of its first seconds
    const lacking = (code) => { unmet = { code }; return Object.assign(new Error(LACKS[code]), { code }); };
    /** what the row says of it now: a start that ended, or was not made, is over once one runs again (another VibeSpace of this home may start it),
     *  except where that one is the form before */
    const lackNow = () => {
      if (!unmet) return {};
      const up = !!tsOurDaemonPid() || !!(kept && kept.unread), { back, ...lack } = unmet;
      return up && !back && !LACKS[lack.code] ? {} : { notInForce: { ...lack, ...(up && back ? { back } : {}) } };
    };
    let later = null; // the program that an order did not end, while its end is still looked for → {pid, start, bootId, sent, form}: `sent` = it was signalled, `form` = what a changed setting's start brings back where it ends at once
    /** IT DID NOT END FOR THE ORDER, AND IS OVER LATER: it needed longer than the wait, or a person ended it by hand, as the row says. What its end was
     *  asked for is done then, in the line of orders (`act.late`): before, none ran, still wished on, and the row said nothing. One small read of
     *  its own entry a second, until it is over or an order has ended it. This hub's own memory: a restart forgets it.
     *  A START WAITS FOR A SECOND LOOK that finds it over, AN OFF DOES NOT (r16997): a Stop pressed in another VibeSpace of this home waits for the same end, looks ten
     *  times a second and takes the number file away; and where both hubs' orders were given up, the one that holds the Off takes it away at its first look, before the
     *  other one's second */
    const watchEnd = (id, over, sent) => {
      const same = later && later.pid === id.pid && later.start === id.start ? later : {}, gap = () => (Number(h.opts.tunnelLateMs) >= 0 ? Number(h.opts.tunnelLateMs) : 1000);   // 0 = never looked for
      const mine = later = { ...id, sent: sent || !!same.sent, form: same.form || null };
      const offStands = () => { const run = h.peek().run; return !!off || (!!run && run.pid === mine.pid && run.start === mine.start && !!run.off); };
      let dead = false;   // found over once before
      const look = () => { if (gap()) setTimeout(() => {
        if (later !== mine || !gap()) return;
        if (!over()) return look();
        if (!dead && !offStands()) { dead = true; return look(); }
        later = null;
        const told = (what) => console.log(`[plugins] tailscale: the program that was to end is over now (pid ${mine.pid}): ${what}`);
        order('late', (n) => act.late(n, mine)).then(told, (e) => told(`the start behind it was refused: ${(e && e.code) || 'no code'}${e && e.why ? ' ' + e.why : ''}`)).then(() => h.notify());
      }, gap()).unref(); };
      look();
    };
    /** the refused order is a changed setting's, its program is still looked at, and nothing says since that it is to stay off: one is started again once it has ended, and the row
     *  says so in place of asking for another press (r16997) */
    const anew = () => { const rec = h.peek(); return !off && !!notEnded && !!later && later.pid === notEnded.pid && later.pid === heldSetting && !!rec.desiredUp && rec.enabled !== false; };
    const refuseEnd = (code, pid) => { notEnded = { code, pid }; return Object.assign(new Error(NOT_ENDED[code](pid)), notEnded); };
    /** ends it: ONE soft signal by its identity, then waits until it is over — throws by name, and the caller forgets nothing */
    const endOurs = async (id, rec) => {
      const who = PI.identityFromToken(id.pid, id.start, id.bootId);
      const over = () => { const { verdict } = PI.judge(who); return verdict === 'gone' || verdict === 'pid-recycled' || (verdict === 'zombie' && threadsOf(id.pid) <= 1); };   // a start right behind the end would find its socket taken
      const mine = newest || {}; mine.asked = true;   // its end is this order's: no start that failed (r16499). By no number: one program a folder, and the listing may name the child of the sudo that was started
      let sent = PI.signalIdentity(who, 'SIGTERM', { what: 'tailscaled' }), late = false;
      if (!sent.ok && sent.why === 'not-ours' && rec.sudo && Number.isInteger(id.pid) && /^l\d+$/.test(id.start)) {
        const r = await run('sudo', ['-n', '/bin/sh', '-c', ROOT_END, 'vibespace-stop', String(id.pid), id.start], 5000);
        late = r.late;   // its own bound ran out: nobody refused, and it may have signalled — the end is waited for
        sent = { ok: r.code === 0 || late, why: r.code === WITHHELD ? 'withheld' : 'not-ours' };
      }
      if (!sent.ok && !over()) mine.asked = false;
      if (!sent.ok && sent.why !== 'gone' && !over()) { watchEnd(id, over, false); throw refuseEnd(sent.why === 'not-ours' ? 'tunnel_not_allowed' : 'tunnel_birth_unknown', id.pid); }   // refused by the system, or withheld here; one that is dying already ('gone', its last thread not over) is waited for
      const until = Date.now() + (Number(h.opts.tunnelEndMs) > 0 ? Number(h.opts.tunnelEndMs) : END_WAIT_MS);
      while (!over()) {
        if (Date.now() >= until) { watchEnd(id, over, true); throw refuseEnd(late ? 'tunnel_end_unanswered' : 'tunnel_still_running', id.pid); }
        await new Promise((res) => setTimeout(res, 100));
      }
      later = null;
    };
    // ONE ORDER AT A TIME, in the order they were asked, and the last press has the last word (r16251, r16272). A press takes the answer of the
    // one before it only where that one is of its own kind and nothing was asked in between: one signal, one program. Every other one waits
    // behind the last. `n` = its place; `off` = the place of a person's Off that is the last press and whose program no order has ended yet, one that
    // was refused included (r16446), else 0, and null while nobody pressed anything in this hub's life; `spawnedAt` = the last place asked for when the newest program was spawned. A changed setting
    // ('again'), the hub's own start ('boot') and the return to the form before ('back') are no press
    let last = null, asks = 0, off = null, spawnedAt = 0;
    const order = (kind, go) => {
      const n = ++asks, before = last && last.run;
      if (kind === 'start' || kind === 'stop') { if (last && last.kind === kind) return last.run; off = kind === 'stop' ? n : 0; }
      const run = (async () => { if (before) await before.catch(() => { }); return go(n); })().finally(() => { if (last && last.run === run) last = null; });
      last = { kind, run };
      return run;
    };
    const systemTailscaled = async (signal) => {
      // a root/system tailscaled on the DEFAULT socket — report, never manage.
      // OURS is identified by its cmdline referencing our socket/dir (in kernel
      // mode tailscaled runs under a `sudo` wrapper AND forks a child, so pgrep
      // returns pids that differ from the pidfile — comparing pids alone
      // false-flagged our own child as 'system', graying out the card).
      const r = await run('pgrep', ['-x', 'tailscaled'], 5000, signal);
      const ours = tsSock();
      const ourDir = tsDir();
      let mine = null, foreign = null;   // the whole listing is read: ours may stand behind another's (r16251)
      for (const pid of r.out.trim().split('\n').filter(Boolean)) {
        const cmd = pidCmdline(Number(pid));
        if (!cmd && PI.hasProc()) { const st = PI.statOf(Number(pid)); if (st === null || (st && st[0] === 'Z')) continue; }   // over since it was listed, or dead and collected by nobody: no Tailscale that runs, whoever's it was. One that could not be read is counted
        if (cmd.includes(ours) || cmd.includes(ourDir)) { mine = mine || oursAt(Number(pid)); continue; } // our parent/child
        foreign = foreign || Number(pid); // genuinely foreign (default socket, dev machine)
      }
      if (mine && !tsOurDaemonPid() && !(signal && signal.aborted)) take(mine);   // ours, and our file names it no more: found again, never a second one beside it
      return foreign;
    };
    const sudoAvailable = async (signal) => (await run('sudo', ['-n', 'true'], 3000, signal)).code === 0;
    /** the tunnel device: is there one, and may this user open it itself (root and sudo open it without this user's rights) */
    const device = () => { try { fs.accessSync('/dev/net/tun', fs.constants.R_OK | fs.constants.W_OK); return { there: true, open: true }; } catch { return { there: fs.existsSync('/dev/net/tun'), open: false }; } };
    const stateDir = () => path.join(tsDir(), 'state'), logFile = () => path.join(tsDir(), 'tailscaled.log');
    /** the program's arguments: the full tunnel, or the proxy alone */
    const argsOf = (kernel) => [
      `--statedir=${stateDir()}`,
      `--socket=${tsSock()}`,
      ...(kernel ? [] : ['--tun=userspace-networking', `--socks5-server=localhost:${SOCKS_PORT}`, `--outbound-http-proxy-listen=localhost:${SOCKS_PORT + 1}`]),
    ];
    /** can a start with the full tunnel go out → { yes, only, lacks }. The device is there, and a hub that is not root starts it through sudo,
     *  whatever this user may open itself (r16446: the usual Linux lets every user open the device, and the start then failed). 'auto' takes it
     *  only where sudo says yes to anything: a wrong yes ends the running one, a wrong no costs the proxy's narrower road. For 'kernel', chosen
     *  by name, sudo is then asked for this start alone, word for word, in the form that lists and runs nothing (r16499; `only` = its rule
     *  allows no more: no Stop can end it), and where it gives no answer in time nobody refused: this user's own right to the device decides */
    const tunAsk = async (daemon, d, pref) => {
      if (!d.there) return { yes: false, lacks: 'tunnel_no_device' };
      if (process.getuid?.() === 0) return { yes: true };
      const may = async (...what) => { const r = await run('sudo', ['-n', ...what], 3000); return r.late ? null : r.code === 0; };
      let yes = await may('true'), only = false;
      if (yes === false && pref === 'kernel') yes = only = await may('-l', daemon, ...argsOf(true));
      return { yes: yes === null ? pref === 'kernel' && d.open : yes, only: only === true, lacks: 'tunnel_no_rights' };
    };
    const wanted = () => h.setting('mode') || 'auto';
    /** the networking mode a start would go out in: 'auto' (default — kernel if a usable tun exists, else userspace), 'kernel' (the full
     *  tunnel, or nothing: `lacks` = its code), 'userspace' (proxy-only — never touches the pod's routing table) → { pref, kernel, only, lacks, there } */
    const modeFor = async (daemon) => { const pref = wanted(), d = device(), a = pref === 'userspace' ? { yes: false } : await tunAsk(daemon, d, pref); return { pref, kernel: a.yes, only: !!a.only, lacks: pref === 'kernel' && !a.yes ? a.lacks : null, there: d.there }; };
    /** what the started program, or the sudo before it, wrote last since its start: one line of plain characters, cut at 200; '' = nothing */
    const lastWords = async (from) => {
      try {
        const { size } = await fs.promises.stat(logFile()), got = [];
        if (size > from) for await (const c of fs.createReadStream(logFile(), { start: Math.max(from, size - 4096), end: size - 1 })) got.push(c);
        const plain = (l) => l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/[\p{C}\p{Zl}\p{Zp}]+/gu, ' ').trim();
        return [...(Buffer.concat(got).toString('utf-8').split('\n').map(plain).filter(Boolean).pop() || '')].slice(0, 200).join('');
      } catch { return ''; }
    };
    const notBack = (e) => { console.warn(`[plugins] tailscale: it is not started again as it ran before: ${(e && e.code) || 'no code'}${e && e.why ? ' ' + e.why : ''}`); h.notify(); };
    /** THE FIRST SECONDS OF A START (r16499). One that ends within them, by no order of this hub, is said on the row with what it wrote last; where
     *  a changed setting had ended another one for it, that one's `form` is started again, once. An end that somebody asked for (it answers 0,
     *  or a soft signal took it) is said too, and brings nothing back → (failed, why) => what its end does; `why` = the system's own code where
     *  there was no program to end. The watch is this hub's: a restart of the hub within those seconds forgets it, and an end after that has no reason on the row */
    const firstSeconds = (pid, from, form) => {
      const at = Date.now(), mine = newest = { pid, asked: false, form, until: at + (Number(h.opts.tunnelFirstMs) >= 0 ? Number(h.opts.tunnelFirstMs) : FIRST_MS) };
      return (failed, why) => {
        if (newest !== mine || mine.asked || Date.now() >= mine.until) return;
        const lack = unmet = why === undefined ? { code: 'tunnel_start_ended' } : { code: 'tunnel_not_started', why };
        if (why === undefined) {
          console.warn(`[plugins] tailscale: the program that was started ended again after ${Date.now() - at} ms`);
          lastWords(from).then((said) => { if (said) lack.said = said; if (said && unmet === lack) h.notify(); });
        }
        h.notify();
        if (form && failed) order('back', () => act.back(mine, lack, form)).catch(notBack);
      };
    };
    // User-tuned `tailscale up` flags (free text, whitespace-separated). Only
    // tokens starting with '-' or their following values are kept, and a small
    // denylist blocks flags we own (--socket/--tun/--socks5-server/up itself).
    const upFlags = () => {
      const raw = h.setting('upFlags'); // a settings row (lane plugin-settings-p0)
      if (!raw) return [];
      const OWNED = /^--(socket|tun|socks5-server|outbound-http-proxy-listen|accept-routes|accept-dns)(=|$)/;
      return String(raw).split(/\s+/).filter(Boolean).filter((tok) => !OWNED.test(tok));
    };
    // THE DNS VERDICT over this box's facts (h.opts.resolvConf / resolvBackup: a suite's planted files)
    const readHead = (f) => {
      try { const fd = fs.openSync(f, 'r'); try { const b = Buffer.alloc(4096); return b.toString('utf-8', 0, fs.readSync(fd, b, 0, 4096, 0)); } finally { fs.closeSync(fd); } } catch { return ''; }
    };
    const dnsVerdict = () => DNS.dnsPolicy({
      cluster: !!process.env.VIBESPACE_INSTANCE_NAME,
      resolv: readHead(h.opts.resolvConf || DNS.RESOLV_CONF), backup: readHead(h.opts.resolvBackup || DNS.RESOLV_BACKUP),
      tun: h.peek().mode === 'kernel', magicDns: h.setting('magicDns') === true,
    });
    // the CLI against OUR daemon — a kernel-mode daemon is root's, so its prefs go through the same sudo as setup's `up`
    const ourCli = (args) => {
      const cli = tsBin('tailscale');
      if (!cli) return null;
      const argv = [`--socket=${tsSock()}`, ...args];
      return h.peek().mode === 'kernel' && process.getuid?.() !== 0 ? ['sudo', ['-n', cli, ...argv]] : [cli, argv];
    };
    let dnsRun = null, dnsAsks = 0; // the one apply in flight, and how often one was asked for
    /** the verdict onto OUR running daemon: ONE `tailscale set --accept-dns=<v>` (retried while its socket comes up);
     *  a heal (Tailscale's header in resolv.conf, verdict false) is logged once → { ok, verdict, healed, error }.
     *  One asked for while another is on its way takes that one's answer, and that one is over only once the verdict was read behind the
     *  last ask: where it is another one by then, the program that runs is told anew (r16499 (g)); one that ended keeps the word it took in its state */
    const applyDns = (why, { tries = Number(h.opts.dnsTries) || 20, gapMs = 500 } = {}) => {
      dnsAsks++;
      if (dnsRun) return dnsRun;
      let v, run, seen;   // read again at each try: the one that runs NOW is asked, and the form before may have come back meanwhile (r16499)
      const read = () => { seen = dnsAsks; v = dnsVerdict(); run = ourCli(['set', DNS.acceptDnsArg(v)]); return !!run; };
      const none = () => ({ ok: false, verdict: v, healed: false, error: 'the tailscale CLI is not installed' });
      if (!read()) return Promise.resolve(none());
      dnsRun = new Promise((resolve) => {
        const attempt = (left) => execFile(run[0], run[1], { timeout: 5000 }, (err, _out, errOut) => {
          if (!err) {
            if (v.heal) console.log(`[tailscale] ${why}: /etc/resolv.conf carried Tailscale's header — set ${DNS.acceptDnsArg(v)} (${v.why}); tailscaled restores the resolver it saved`);
            names.at = 0; // the daemon answers: the name table is read at the next lookup
            if (seen !== dnsAsks) { const was = String(run); if (!read()) return resolve(none()); if (String(run) !== was) return attempt(tries); }
            return resolve({ ok: true, verdict: v, healed: v.heal });
          }
          if ((left > 1 || seen !== dnsAsks) && tsOurDaemonPid()) return setTimeout(() => { const from = seen !== dnsAsks ? tries : left - 1; return read() ? attempt(from) : resolve(none()); }, gapMs);
          const error = (String(errOut || '').trim() || err.message || '').split('\n').pop().slice(0, 200);
          console.warn(`[tailscale] ${why}: set ${DNS.acceptDnsArg(v)} failed — ${error}`);
          resolve({ ok: false, verdict: v, healed: false, error });
        });
        attempt(tries);
      }).finally(() => { dnsRun = null; });
      return dnsRun;
    };
    // MagicDNS without the system resolver: OUR daemon's `status --json` → host records (status() refreshes them;
    // lookup() starts a background read when they are older than a minute — it is sync, ssh argv builders call it)
    const names = { list: [], at: 0, busy: false, pending: null, pendingAt: 0, peers: [], self: null, suffix: '', state: null, readAt: 0, live: false, failAt: 0 };
    // lane tailnet-names r2: the table a hub read before its restart, read back as «stale but known» (its time kept)
    { const t = h.peek().tailnetTable; if (t && typeof t === 'object' && Number(t.at) > 0) { names.peers = Array.isArray(t.peers) ? t.peers : []; names.self = t.self && typeof t.self === 'object' ? t.self : null; names.suffix = String(t.suffix || ''); names.state = typeof t.state === 'string' ? t.state : null; names.readAt = Number(t.at); } }
    // lane tailnet-names: one `status --json` answer → the table (the peers + Self) + the tailnet's suffix + the sign-in state;
    // PERSISTED with its time when it changes (and at most every 10 min while it does not) — the next boot knows it at once
    const takeStatus = (j) => {
      names.list = DNS.hostRecords(j); names.at = names.readAt = Date.now(); names.live = true;
      names.peers = DNS.hostRecords({ Peer: j && j.Peer }); // the OTHER devices — ALL of them (r3: routing never caps; a display may)
      names.self = DNS.hostRecords({ Self: j && j.Self })[0] || null; // THIS machine — a device on the tailnet too
      const selfName = String((j && j.Self && j.Self.DNSName) || '').replace(/\.$/, '').toLowerCase(); // an older CLI names no suffix: Self's own
      names.suffix = String((j && (j.MagicDNSSuffix || (j.CurrentTailnet && j.CurrentTailnet.MagicDNSSuffix))) || (selfName.includes('.') ? selfName.slice(selfName.indexOf('.') + 1) : '')).replace(/\.$/, '').toLowerCase();
      names.state = j && typeof j.BackendState === 'string' ? j.BackendState : null;
      const t = { at: names.readAt, suffix: names.suffix, state: names.state, self: names.self, peers: names.peers };
      const was = h.peek().tailnetTable;
      const same = (a, b) => !!a && JSON.stringify([a.suffix, a.state, a.self, a.peers]) === JSON.stringify([b.suffix, b.state, b.self, b.peers]);
      if (!same(was, t) || names.readAt - (Number(was.at) || 0) > 600000) { h.rec().tailnetTable = t; h.save(); }
    };
    /** one background `status --json` read (never two at once) → its promise (null: no daemon of ours to ask) */
    const refreshNames = () => {
      if (names.busy) return names.pending;
      names.at = Date.now();
      const cli = tsOurDaemonPid() ? tsBin('tailscale') : null; // a read: never through sudo (status() reads it plain too)
      if (!cli) { names.list = []; return null; }
      names.busy = true; names.pendingAt = Date.now();
      // B-323e's remainder (lane bl-chat-b, the coordinator's r2681): asked of the hub's starter, never started from the hub's own
      // process (a start forks the whole hub); the same bound and buffer; a no-reply (the starter's «no answer», a timeout, a cut
      // output) is a failed read, as a failed `status` was: the last table serves, its time said, and `failAt` holds the next read
      names.pending = Promise.resolve().then(() => require('../server/child-starter').childStarter().run(cli, [`--socket=${tsSock()}`, 'status', '--json'], { timeoutMs: 5000, capture: true, maxBuffer: 16 << 20, envAdd: { PATH: process.env.PATH || '' } }))
        .then((r) => (r && r.started !== false && !r.unknown && !r.timedOut && !r.overflow && r.code === 0 ? String(r.stdout || '') : null), () => null)
        .then((out) => {
          names.busy = false;
          let took = false;
          if (out != null) { try { takeStatus(JSON.parse(out)); took = true; } catch { } }
          if (!took) names.failAt = Date.now();
          return took;
        });
      return names.pending;
    };
    /** stale = not read in this hub's life yet (a persisted table at most), or read over a minute ago */
    const namesStale = () => !names.live || Date.now() - names.readAt > 60000;
    // B-50e7 (the census of readers): «Reach tailnet hosts from browsers» while VibeSpace's settings are HELD — the held view carries no
    // plugin row, so its default «on» would open the person's tailnet machines to every browser here for a person who turned it off.
    // Held: the value last known in this run (memory only); nothing known ⇒ OFF, said by its own reason (settings-held), never «off»
    let reachKnown;   // undefined: never read in this run
    const reachBrowsersNow = () => {
      let held = false; try { held = !!(typeof h.settingsHeld === 'function' && h.settingsHeld()); } catch { held = false; }
      if (held) return reachKnown === undefined ? { browsers: false, browsersHeld: true } : { browsers: reachKnown };
      reachKnown = h.setting('reachBrowsers') !== false;
      return { browsers: reachKnown };
    };

    /** A small file of the maker's, whole: {bytes} — or {status}: its refusal, 0 = no answer, or not a file of that size. */
    const small = async (url, max, signal, exactly = false) => {
      try {
        const res = await fetch(url, { signal }); if (!res.ok) return { status: res.status };
        const out = []; let n = 0; for await (const c of res.body) { n += c.length; if (n > max) return { status: 0 }; out.push(Buffer.from(c)); }
        return exactly && n !== max ? { status: 0 } : { bytes: Buffer.concat(out) };
      } catch { return { status: 0 }; }
    };
    /** What stood in the way of the check. The maker's SECOND scheme has a bundle of its own, distsign.v2.pub: met where a file of the first
     *  one is GONE, it is the cause a person reads (a newer VibeSpace knows it); anything else = «could not be checked». */
    const unchecked = async (file, got, signal) => {
      const next = (got.status === 404 || got.status === 410) && (await small('https://pkgs.tailscale.com/distsign.v2.pub', SIGN.BUNDLE_MAX, signal)).bytes;
      return refused(next ? 'program_new_scheme' : 'program_uncheckable', 'Tailscale', { why: `${file}: ${got.status ? 'HTTP ' + got.status : 'no answer, or not a file of that size'}` });
    };

    /** The install itself (its verb runs ONE at a time): the latest stable release, PROVEN by its maker's signature (tailscale-sign.js), landed
     *  by the ONE road of program-land.js. The maker's keys and this archive's signature come BEFORE the archive: what cannot be checked is
     *  never fetched. */
    const installing = async () => {
      const kind = SIGN.kindOf(process.platform, process.arch);
      if (!kind) throw refused('program_no_build', 'Tailscale', { why: `${process.platform} ${process.arch}` });
      const no = SIGN.lacks(); if (no) throw refused('program_uncheckable', 'Tailscale', { why: `this runtime has no ${no}` });   // before the first ask: what cannot be checked is never fetched
      const signal = AbortSignal.timeout(INSTALL_MS);
      // resolve the latest stable tarball name from the official index
      const got = await small('https://pkgs.tailscale.com/stable/?mode=json', SIGN.BUNDLE_MAX, signal); let idx = null; try { idx = JSON.parse(got.bytes); } catch { }   // no answer, or a page in its place: said below
      if (!idx || !idx.Tarballs || typeof idx.Tarballs !== 'object') throw refused('program_uncheckable', 'Tailscale', { why: `the maker's index: ${got.status ? 'HTTP ' + got.status : 'no answer, or not one'}` });
      if (!idx.Tarballs[kind]) throw refused('program_no_build', 'Tailscale', { why: `the maker's index names none for ${kind}` });
      const a = SIGN.archiveOf(idx, kind);
      if (!a) throw refused('program_uncheckable', 'Tailscale', { why: 'the maker\'s index names a file of a form this version does not know' });
      if (a.older) throw refused('program_uncheckable', 'Tailscale', { version: a.version, why: `the maker's index names ${a.version}, older than ${SIGN.FLOOR}` });
      const bundle = await small('https://pkgs.tailscale.com/distsign.pub', SIGN.BUNDLE_MAX, signal); if (!bundle.bytes) throw await unchecked('distsign.pub', bundle, signal);
      const bundleSig = await small('https://pkgs.tailscale.com/distsign.pub.sig', SIGN.SIG_BYTES, signal, true); if (!bundleSig.bytes) throw await unchecked('distsign.pub.sig', bundleSig, signal);
      const sig = await small(`https://pkgs.tailscale.com/stable/${a.file}.sig`, SIGN.SIG_BYTES, signal, true); if (!sig.bytes) throw await unchecked(`${a.file}.sig`, sig, signal);
      const { keys, why } = SIGN.signingKeys(bundle.bytes, bundleSig.bytes);
      if (!keys) throw refused('program_uncheckable', 'Tailscale', { why: why === 'roots' ? 'distsign.pub is signed by no root key this version carries' : why === 'runtime' ? 'this runtime cannot read the root keys' : 'distsign.pub could not be read' });
      const res = await fetch(`https://pkgs.tailscale.com/stable/${a.file}`, { signal });
      if (!res.ok) throw new Error('download failed: HTTP ' + res.status);
      const unpack = async (tgz, into) => { const t = await run('tar', ['-xzf', tgz, '-C', into], 120000); if (t.code !== 0) throw new Error('could not unpack ' + a.file); };
      // tarball layout: tailscale_<ver>_<arch>/{tailscale,tailscaled}
      await landPrograms({ name: 'Tailscale', dir: tsDir(), body: res.body, archive: a.file, folder: a.folder, programs: ['tailscale', 'tailscaled'], unpack, proof: { hash: SIGN.HASH, holds: ({ hash, bytes }) => SIGN.isMakers({ hash, bytes, sig: sig.bytes, keys }) } });
      h.rec().installedAt = Date.now();
      h.save();
      if (tsOurDaemonPid()) applyDns('upgrade'); // the new binaries' first look: the verdict again
      h.notify();
      return { installed: true, version: a.version };
    };
    const inst = installer({ id: 'tailscale', dir: tsDir, run: installing, changed: () => h.notify(), older: /^tailscale_[\w.+-]+_[a-z0-9]+(\.tgz)?$/ });

    // what each order does once its turn has come: verbs.start, verbs.stop and applySettings only put it in the line
    const act = {
      /** `beside`: ours ran beside a foreign one until now, and a changed setting starts it anew — a foreign one refuses only a NEW start.
       *  `wished`: is it still wished on, asked on the line above the spawn (the hub's own start: its looks take their time). `back`: the form
       *  of the one a changed setting ended for this start. `form`: that form itself, started again: no setting is asked, and none is in it */
      async go({ beside = false, wished = null, back = null, form = null } = {}) {
        const foreign = await systemTailscaled();   // it finds ours too, where our file was lost
        // this folder's own socket is asked before anything is spawned (r16251): where the machine hides the process, a start over a living one
        // (every restart of the hub makes one) would put a second program beside it and write its number over the living one's
        const ours = !!tsOurDaemonPid();
        if (ours || await stillAnswers()) { const rec0 = h.rec(); if (!rec0.desiredUp) { rec0.desiredUp = true; h.save(); } if (unmet && !unmet.back && !LACKS[unmet.code]) unmet = null; applyDns('start'); return { running: true, ...(ours ? {} : { unread: true }) }; }
        if (foreign && !beside) throw Object.assign(new Error('a system tailscaled is already running — this machine is managed outside VibeSpace'), { code: OF_THE_SYSTEM });   // ours is asked first (r16272)
        const daemon = await tsBinNow('tailscaled');
        if (!daemon) throw lacking('tunnel_no_program');
        // the socket-path census (src/sock-path.js, lane-pairing ④): tailscaled's socket lives under the plugin root —
        // a path over the platform's sun_path is refused HERE by name, never a daemon that dies with `bind: invalid argument`
        { const fit = sockFits(); if (!fit.fits) throw new Error(`tailscaled's socket path would be ${fit.bytes} bytes (${tsSock()}) — over this platform's ${fit.max}-byte unix-socket limit; move the VibeSpace home to a shorter path`); }
        fs.mkdirSync(stateDir(), { recursive: true, mode: 0o700 });
        const from = await fs.promises.stat(logFile()).then((s) => s.size, () => 0);   // what it writes stands behind this
        // the newest mode at the spawn: one changed while the tunnel device was asked for is read again
        let mode = form; if (!form) do { mode = await modeFor(daemon); } while (mode.pref !== wanted());
        if (mode.lacks) throw lacking(mode.lacks);
        if (wished && !wished()) return { off: true };
        const logFd = fs.openSync(logFile(), 'a');
        const kernel = mode.kernel;
        const args = argsOf(kernel);
        // kernel mode needs NET_ADMIN: root directly, else passwordless sudo
        const useSudo = kernel && process.getuid?.() !== 0;
        const cmd = useSudo ? 'sudo' : daemon;
        const argv = useSudo ? ['-n', daemon, ...args] : args;
        // tailscaled's env is BUILT (lane spawn-env-debts): its state + socket ride argv (--statedir / --socket); it dials
        // the tailnet's control plane, so the egress door (the operator's proxy + trust roots) — never the hub's tokens
        const child = spawn(cmd, argv, { env: serviceEnv(process.env, { egress: true }), detached: true, stdio: ['ignore', logFd, logFd] });
        heldSetting = undefined;   // of a program that is over
        if (!form) { spawnedAt = asks; unmet = null; }   // every setting changed up to now is in it: the mode was read on the lines above
        const ended = firstSeconds(child.pid || null, from, back);
        child.on('error', (e) => { console.warn(`[plugins] tailscale: tailscaled could not be started: ${(e && e.code) || e}`); if (!child.pid) ended(true, String((e && e.code) || '')); });   // no program at all: the form before comes back
        child.once('exit', (code, signal) => ended(signal ? !/^SIG(TERM|INT|HUP)$/.test(signal) : code !== 0));
        try { fs.closeSync(logFd); } catch { }   // ALSO CURED (ckpt61 cure 3): the child holds its own copy — the hub's leaked one handle a start
        child.unref();
        const born = child.pid ? PI.startTokenOf(child.pid) : null;   // its birth, read while the hub holds its handle: Stop goes by it, never by the number alone
        if (child.pid) writePid(child.pid);
        const rec = h.rec();
        if (born) rec.run = { pid: child.pid, start: born.token || null, bootId: PI.bootToken(), sudo: useSudo, ...(mode.only ? { only: true } : {}), at: Date.now() }; else delete rec.run;   // `only`: sudo's rule allows this start and no more
        rec.desiredUp = true;
        rec.mode = kernel ? 'kernel' : 'userspace';
        h.save();
        applyDns('start'); // the persisted prefs may say accept-dns (an older plugin, a manual `up`) — the verdict wins
        setTimeout(() => h.notify(), 1500);
        return { starting: true, mode: rec.mode };
      },
      /** every start: where the system refused it before anything was spawned (its folder or its log cannot be written), the row says so with the
       *  system's own word, whoever asked, and the asker is answered the same (r16551). A lack has said itself (`lacking`) */
      async start(what) {
        const was = newest;
        try { return await act.go(what); } catch (e) {
          if (newest !== was || !e.code || e.code === OF_THE_SYSTEM || LACKS[e.code]) throw e;
          unmet = { code: 'tunnel_not_started', why: String(e.code) };
          throw Object.assign(new Error(`tailscaled could not be started (${e.code})`), unmet);
        }
      },
      /** «stopped» only when it ended: a refusal (NOT_ENDED) leaves the file, the record and the wish to have it on as they are. `anew`: a changed
       *  setting ends it to start it again — the wish stays unless a person's last press is an Off */
      async stop({ anew = false } = {}) {
        if (!tsOurDaemonPid()) await systemTailscaled();   // its file lost: the listing finds it
        const pid = tsOurDaemonPid(), id = pid && oursAt(pid);
        if (id) {
          const run = take(id);
          if (off && !run.off) { run.off = true; h.save(); }   // a person's Off, in the record of the very program it means: gone with that record where the program ends; where it is refused, a restart of the hub still knows it
          await endOurs(id, run);
        }
        else if (tsOurDaemonPid()) throw refuseEnd('tunnel_birth_unknown', pid);   // ours, and its start could not be read now: no signal goes by a number alone
        else if (await stillAnswers()) throw refuseEnd('tunnel_hidden', null);
        notEnded = unmet = null; heldSetting = undefined;
        dropPid();
        const rec = h.rec();
        delete rec.run;
        rec.desiredUp = anew && !off;
        h.save();
        h.notify();
        return { stopped: true };
      },
      /** a changed setting: the stop, then the start — nothing where the running one was started after it was changed, and nothing where none
       *  runs, except where the setting before it could not be met and it is still wished on: this one is then tried. A person's last press has the
       *  last word (r16446): after an Off it stays off, one that was refused before the change included. What the start would lack is looked for
       *  BEFORE the running one is ended: it runs on as it was, and the row says why. One that runs with the full tunnel where sudo now refuses
       *  is ended through that same sudo: its Stop says what stands in the way. The form of the one it ends goes with the start: where that start
       *  ends in its first seconds, or is not made at all, it is started again (`back`) */
      async again(n) {
        const waiting = () => { const rec = h.peek(); return !!(unmet && !off && rec.desiredUp && rec.enabled !== false); };
        const runsFull = () => { const pid = tsOurDaemonPid(); return pid ? !pidArgv(pid).includes('--tun=userspace-networking') : h.peek().mode === 'kernel'; };   // by its own words; hidden from this hub: by our last start
        if (spawnedAt >= n) return;
        const ran = !!tsOurDaemonPid() || await stillAnswers();
        if (off === null && (h.peek().run || {}).off) { const pid = tsOurDaemonPid(), id = pid && oursAt(pid); if (id && take(id).off) off = n; }   // an Off of this very program was refused before this hub was started, and nobody pressed anything since (r16551)
        if (!ran && !off && !waiting()) { if (unmet) { unmet = null; h.notify(); } return; }   // off, and to stay so: what an older setting lacked is over
        if (!off) {
          const daemon = await tsBinNow('tailscaled'); if (!daemon) throw lacking('tunnel_no_program');
          const mode = await modeFor(daemon), full = ran && mode.there && runsFull();
          if (mode.lacks && !full && mode.pref === wanted()) throw lacking(mode.lacks);   // one changed meanwhile stands behind this one
        }
        unmet = null;   // this one can be met, or nothing is to start
        const young = newest && newest.form && newest.pid === (tsOurDaemonPid() || newest.pid) && Date.now() < newest.until;
        const form = young ? { ...newest.form, beside: ran } : ran ? { kernel: runsFull(), only: !!(h.peek().run || {}).only, beside: true } : null;   // one still in its own first seconds has not shown that it stays: the form before it goes on
        try { await act.stop({ anew: true }); } catch (e) { heldSetting = e.pid; if (later) later.form = form; throw e; }
        const was = newest;
        try { if (off) off = 0; else await act.start({ beside: ran, back: form }); } catch (e) {   // that Off is done: its program is over, ended here or by itself
          // nothing was started for the setting, and the one that ran is over (sudo gives its answer only now, the device went away, the folder
          // cannot be written): the row says why, and the form before comes back as after a start that ended at once
          if (newest === was && form && unmet) await act.back(was, unmet, form).catch(notBack);
          throw e;
        }
      },
      /** the start of a changed setting ended in its first seconds, or was not made: the form that ran before is started again, unless anything was
       *  asked for or started since that says otherwise. The changed setting stays written, and the row says so */
      async back(failed, lack, form) {
        const wished = () => { const rec = h.peek(); return newest === failed && !off && !!rec.desiredUp && rec.enabled !== false; };
        if (!wished()) return;
        lack.back = true; let r = {};   // written before the start: a reading made just after the spawn finds it said (`lackNow` shows it with one that runs alone)
        try { r = await act.start({ beside: form.beside, wished, form }); } finally { lack.back = !!r.starting; h.notify(); }
      },
      /** the program that an order did not end (`mine`) is over now. A person's Off that still stands is done: nothing is signalled for it, for one that
       *  runs by now is another VibeSpace's. Else, where it is still wished on, one is started in the setting that stands now: the changed one it was to
       *  end for, or the same after «Keep it on». Only while the number file still names it: a Stop that ended it, in another VibeSpace of this home,
       *  took the file away. `elsewhere`: the last refusal was another program's, started since: an Off that stands was refused there, it is that one's by now and
       *  stays, also where that program's start could not be read and no record names it (r16997) → what was done, for the journal */
      async late(n, mine) {
        const left = () => { try { return Number(fs.readFileSync(tsPidFile(), 'utf-8').trim()) === mine.pid; } catch { return false; } };
        const one = !!tsOurDaemonPid() || await stillAnswers(), run = h.peek().run, its = !!run && run.pid === mine.pid && run.start === mine.start, elsewhere = !!notEnded && notEnded.pid !== mine.pid && (!!notEnded.pid || one);   // refused with no number named (this machine hid it): another's only while one runs
        if (notEnded && (notEnded.pid === mine.pid || (!notEnded.pid && !one))) notEnded = null;
        if (!elsewhere && (off || (its && run.off))) {
          const rec = h.rec();
          if (its) delete rec.run;
          rec.desiredUp = false; h.save();
          if (left()) dropPid();
          unmet = null; heldSetting = undefined; if (off < n) off = 0;   // an Off pressed behind this one has its own turn
          return one ? 'it is off here, and another one runs' : 'it is off';
        }
        const wished = () => { const rec = h.peek(); return !off && !!rec.desiredUp && rec.enabled !== false && left(); };
        if (one || !wished()) return one ? 'another one runs already' : 'none is started';
        const was = newest, lack = unmet, beside = !!names.system, form = mine.form && { ...mine.form, beside };   // `beside`: one of the system ran beside ours at the last reading; one that came since refuses, as at every new start
        try { const r = await act.start({ beside, wished, back: form }); return r.starting ? 'one is started again' : r.running ? 'another one runs already' : 'none is started'; } catch (e) {
          const own = unmet !== lack && unmet;   // what an older setting lacked is no word of this start
          if (form && own && newest === was) await act.back(was, own, form).catch(notBack);   // no start was made: the form before comes back, as in `again`
          if (own && own.back) return `the start behind it was refused (${e.code || 'no code'}), and what ran before is started again`;
          throw e;
        }
      },
      /** the hub's own start: its wish is read again in its turn, and just before the spawn — an Off asked while the hub was still looking has
       *  the last word (r16446), and so has one that was refused before this hub was started (`run.off`), its program over since */
      async boot() { const wished = () => { const rec = h.peek(); return !!(rec.enabled && rec.desiredUp && !off && !(rec.run && rec.run.off)); }; return wished() ? act.start({ wished }) : { off: true }; },
    };

    const verbs = {
      // the networking mode is a SETTINGS row (All Settings › Plugins › Tailscale); this old door writes it there and
      // the settings write hook (applySettings) reconnects a running Tailscale into it
      mode(mode) {
        if (!['auto', 'kernel', 'userspace'].includes(mode)) throw new Error('mode must be auto|kernel|userspace');
        const landing = h.writeSettings({ mode }), answer = () => { h.notify(); return { mode }; };
        return landing ? landing.then(answer) : answer();   // B-574d: once the change is on the disk
      },
      applySettings() {
        // if running, restart into the new mode (login persists in the statedir): the stop (it waits for the program's end), then the start.
        // One that did not end, that this machine hides, or that the new setting could not start again runs on as it was, said on its row; one a
        // person turned off stays off
        const run = order('again', act.again).catch((e) => { console.warn(`[plugins] tailscale: the changed networking settings are not in force yet: ${(e && e.code) || 'no code'}${e && e.why ? ' ' + e.why : ''}`); h.notify(); });
        h.notify();
        return run;   // over once this change has had its turn
      },

      config(patch) {
        const landing = patch.upFlags !== undefined ? h.writeSettings({ upFlags: String(patch.upFlags || '').slice(0, 500) }) : undefined;
        const answer = () => { h.notify(); return { upFlags: h.setting('upFlags') || '' }; };
        return landing ? landing.then(answer) : answer();
      },

      // B-574d: ONE install a folder at a time; the archive's road to bin/ = program-land.js (both programs, or neither)
      async install() { return inst.install(); },

      /** a Start the machine lacks something for, or refuses, is a wish all the same (r16446): the row says what, and the next setting that can be met starts it.
       *  Pressed while a refused Off stands, it takes that Off back (the row's «Keep it on», r16499): what the Off was refused with is over. What a
       *  changed setting's Stop was refused with is not, whichever of the two came first: that setting is still not in force */
      start() {
        const taken = !!off, run = h.peek().run; if (run && run.off) { delete run.off; h.save(); }   // at the press: a restart of the hub before its turn finds the last press too
        return order('start', () => act.start().then((r) => { if (r.running && later && !later.sent && later.pid !== heldSetting) later = null;   // nothing was signalled, and no setting waits for its end: there is nothing to do behind it any more
          if (taken && r.running && notEnded) { if (notEnded.pid !== heldSetting) notEnded = null; h.notify(); } return r; }).catch((e) => { if (e && e.code && e.code !== OF_THE_SYSTEM && unmet) { h.rec().desiredUp = true; h.save(); h.notify(); } throw e; }));
      },

      // boot: enabled + desiredUp ⇒ start (the manager's default rule); a daemon of OURS that outlived the server (a
      // VibeSpace upgrade restarts only the server) gets the DNS verdict — an old install self-heals here
      async bootReplay() {
        inst.sweep();   // what a stop left in the folder (program-land.js): off the loop, whether or not anything starts
        const rec = h.peek();
        const pid = tsOurDaemonPid();
        if (!pid && !(rec.enabled && rec.desiredUp)) return;
        try {
          if (pid) { const id = oursAt(pid); if (id) take(id); applyDns('boot'); return; }
          const foreign = await systemTailscaled();
          if (tsOurDaemonPid()) { applyDns('boot'); return; }   // its file was lost: the listing above found it
          if (foreign || !(await tsBinNow('tailscaled'))) return;
          const r = await order('boot', act.boot);
          if (r.off) return;
          console.log(`[plugins] boot replay: ${r.starting ? 'starting tailscale' : r.unread ? "tailscale already runs: this folder's own socket answers" : 'tailscale already runs'}`);
        } catch (e) { console.warn('[plugins] boot replay tailscale failed:', e.message); if (unmet) h.notify(); }
      },

      /** a tailnet name (full MagicDNS, or the bare host label) → { name, ip, ips } | null — OUR daemon's peers only */
      lookup(name) {
        const hit = names.list.length ? DNS.lookupName(names.list, name) : null;
        if (Date.now() - names.at > (names.list.length ? 60000 : 5000)) refreshNames(); // an empty table (a daemon still logging in) is re-read sooner
        return hit;
      },

      /** lane tailnet-names: what a browser needs to reach tailnet hosts — cheap and sync (no pgrep, no CLI on the caller's
       *  path: the table is the one lookup() reads, refreshed in the background when stale); `system` = the last status() saw a
       *  system tailscaled (that machine routes its own) */
      reach() {
        const up = !!tsOurDaemonPid();
        if (up && Date.now() - names.at > (names.list.length ? 60000 : 5000)) refreshNames();
        const rec = h.peek();
        return { up, mode: up ? (rec.mode || 'userspace') : (names.system ? 'system' : null), state: names.state, read: names.readAt > 0, loggedIn: up && names.state === 'Running',
          ...reachBrowsersNow(), peers: up ? names.peers : [], self: up ? names.self : null, suffix: names.suffix,
          known: [...names.peers, ...(names.self ? [names.self] : [])], at: names.readAt, stale: up && namesStale(), ports: { socks: SOCKS_PORT, http: SOCKS_PORT + 1 } };
      },
      /** lane tailnet-names r2: reach() AFTER one bounded status read when the table is stale (a restart, a minute old) — a
       *  launch and a PAC wait ≤ `ms` for it; on its timeout (or a read that failed in the last 30 s) the last table serves,
       *  its time said (`at`, `stale`) — «not yet read» is never «signed out». r3: ONE wait per read — a read already pending
       *  is waited on only for what is left of `ms` since it started (one pending a whole `ms` is known hung: no wait) */
      async reachFresh(ms = 2000) {
        const bound = Math.max(0, Math.min(Number(ms) || 0, 2000));
        if (tsOurDaemonPid() && namesStale() && Date.now() - names.failAt > 30000) {
          const left = names.busy ? bound - (Date.now() - names.pendingAt) : bound;
          const p = left > 0 ? refreshNames() : null;
          if (p) await Promise.race([p, new Promise((r) => { const t = setTimeout(r, left); if (t.unref) t.unref(); })]);
        }
        return verbs.reach();
      },

      stop() { return order('stop', async (n) => { const r = await act.stop(); if (off === n) off = 0; return r; }); },

      /** THE KEPT ANSWER (lane hub-sync-holds, rank 13 — the owner's hub held 4.7–4.9 s in this verb when it ran pgrep, sudo and
       *  `tailscale status --json` on every snapshot): sync, NO child — the last statusAsync() answer with this record's own rows
       *  read fresh; before the first one, what the files say, `checking: true` */
      status() {
        const rec = h.peek(), only = rec.run && rec.run.only ? rec.run.pid : null;
        const rows = { desiredUp: !!rec.desiredUp, modePref: h.setting('mode') || 'auto', upFlags: h.setting('upFlags') || '', socksPort: SOCKS_PORT, ...(notEnded && (notEnded.pid ? notEnded.pid === tsOurDaemonPid() : !!(kept && kept.unread)) ? { notEnded: { ...notEnded, ...(off ? { off: true } : {}), ...(anew() ? { anew: true } : {}) } } : {}), ...lackNow(), ...(only && only === tsOurDaemonPid() ? { startOnly: { pid: only } } : {}), ...(inst.refusal() ? { installRefused: inst.refusal() } : {}) };   // 主开发 r15540: why the last install was refused — a code, the page words it
        if (kept) return { ...kept, ...rows };
        const pid = tsOurDaemonPid();
        return { installed: !!tsBin('tailscaled'), tunAvailable: fs.existsSync('/dev/net/tun'), ...rows, running: !!pid, mode: pid ? (rec.mode || 'userspace') : (rec.mode || null), checking: true };
      },
      /** the fresh answer: every child async with its timeout (which 5 s ×2, pgrep 5 s, sudo -n 3 s, status --json 5 s) — kept.
       *  `signal` = the manager's bound (round 2): once it fires this ask STARTS NOTHING MORE (each step checks it, the child it
       *  holds is killed) and WRITES NOTHING — a later ask is the only one that answers. */
      async statusAsync({ signal } = {}) {
        const live = () => { if (signal && signal.aborted) throw (signal.reason || new Error('aborted')); };
        const rec = h.peek(), word = unmet;
        const installed = !!(await tsBinNow('tailscaled', signal)); live();
        const sysPid = await systemTailscaled(signal); live();
        const sudoOk = await sudoAvailable(signal); live();
        const base = {
          installed,
          tunAvailable: fs.existsSync('/dev/net/tun'),
          tunUsable: device().there && (process.getuid?.() === 0 || sudoOk),   // sudo is asked once here: a rule for this program alone is asked for at a start
          sudo: sudoOk,
          desiredUp: !!rec.desiredUp,
          modePref: h.setting('mode') || 'auto',
          upFlags: h.setting('upFlags') || '',
          socksPort: SOCKS_PORT,
        };
        const cli = await tsBinNow('tailscale', signal); live();
        const probe = async (sockArg) => {
          if (!cli) return null; // no tailscale command: the row answers what it knows (running or not, `cli: false`)
          const r = await run(cli, [...(sockArg ? [`--socket=${sockArg}`] : []), 'status', '--json'], 5000, signal);
          if (r.code !== 0) return null;
          try {
            const j = JSON.parse(r.out);
            if (sockArg) takeStatus(j); // lane tailnet-names: the table + suffix + sign-in state of OUR daemon
            return {
              backendState: j.BackendState,
              self: j.Self ? { dnsName: j.Self.DNSName, ips: j.Self.TailscaleIPs } : null,
              peers: j.Peer ? Object.keys(j.Peer).length : 0,
            };
          } catch { return null; }
        };
        names.system = !!sysPid; // lane tailnet-names: reach() says `system` (no pgrep on its own path)
        base.cli = !!cli;
        let out;
        if (sysPid) {
          // system daemon: report its state read-only (default socket)
          out = { ...base, running: true, mode: 'system', ...(cli ? (await probe(null)) || {} : {}) };
        } else {
          const pid = tsOurDaemonPid();
          const unread = !pid && await stillAnswers(signal); live();   // ours by its socket, its process hidden from this hub
          if (!pid && !unread) out = { ...base, running: false, mode: rec.mode || null };
          else {
            const v = dnsVerdict(); // whose resolver this instance uses — the row's DNS line
            out = { ...base, running: true, mode: rec.mode || 'userspace', ...(pid ? { pid } : { unread: true }), dns: { acceptDns: v.acceptDns, why: v.why, rewritten: v.rewritten }, ...((await probe(tsSock())) || {}) };
          }
        }
        live(); // an ask abandoned at its bound writes nothing
        // what this reading met: one that runs, or none, where the form before had come back and no order is on its way. Over for good is the word that
        // stood when the reading began, never one that came meanwhile
        if (word && word === unmet && !LACKS[word.code] && (tsOurDaemonPid() || out.unread ? !word.back : word.back && !last)) unmet = null;
        kept = out;
        return out;
      },

      // Guided login: `tailscale up` prints the auth URL — capture it for the UI
      // (the Drive-OAuth pattern: user opens the link, approves, we poll status).
      async setup() {
        const id = h.id;
        if (await systemTailscaled()) throw new Error('system tailscaled — log in with `sudo tailscale up` on the machine');
        if (!tsOurDaemonPid() && !await stillAnswers()) throw new Error('daemon not running — start it first');
        const st = await verbs.statusAsync();
        if (st.backendState === 'Running') return { done: true, self: st.self };
        const prev = loginProcs.get(id);
        if (prev?.authUrl && prev.proc.exitCode === null) return { authUrl: prev.authUrl };
        prev?.proc?.kill?.();
        const cli = await tsBinNow('tailscale');
        h.rec();
        const running = st.mode; // 'kernel' | 'userspace'
        const useSudo = running === 'kernel' && process.getuid?.() !== 0;
        // Base flags + user-tuned `tailscale up` flags (advertise-routes, exit-node,
        // hostname, ssh, …). Stored per-plugin; validated to look like flags.
        const argv = [`--socket=${tsSock()}`, 'up', '--accept-routes', DNS.acceptDnsArg(dnsVerdict()), ...upFlags()];
        const proc = spawn(useSudo ? 'sudo' : cli, useSudo ? ['-n', cli, ...argv] : argv, { stdio: ['ignore', 'pipe', 'pipe'] });
        proc.on('error', (e) => console.warn(`[plugins] tailscale: the sign-in could not be started: ${(e && e.code) || e}`));   // ckpt61 cure 2: the hub survives a start that fails (the road's own failure words owed: the next unit)
        const entry = { proc, authUrl: null };
        loginProcs.set(id, entry);
        return new Promise((resolve, reject) => {
          let out = '';
          const scan = (d) => {
            out += d.toString();
            const m = out.match(/https:\/\/login\.tailscale\.com\/[^\s]+/);
            if (m && !entry.authUrl) { entry.authUrl = m[0]; resolve({ authUrl: m[0] }); }
          };
          proc.stdout.on('data', scan);
          proc.stderr.on('data', scan);
          // 'close', not 'exit': close fires after the child's stdio has been drained, exit can run BEFORE the last stdout chunk
          // is delivered — the .319 Actions mirror answered {done:true} for a login whose auth URL was still in the pipe
          proc.on('close', (code) => {
            h.notify();
            if (!entry.authUrl) {
              if (code === 0) resolve({ done: true }); // already authorized (key in statedir)
              else reject(new Error('tailscale up failed: ' + out.trim().slice(-300)));
            }
          });
          setTimeout(() => { if (!entry.authUrl && proc.exitCode === null) resolve({ pending: true }); }, 15000);
        });
      },
    };
    return verbs;
  },
};
