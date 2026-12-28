// ssh-starts-census.mjs — UNDER WHOSE WORD EACH SSH START OF THE HUB RUNS ON ANOTHER MACHINE (row B-0577, 主开发 r17552 / r17557; lane bl-ci). A machine
// reached by SSH has no agent of ours at its end that judges what the hub does there by itself, so the hub asks that machine's Hub automation list before its ssh command goes
// out (src/server/hub-act-ask.js askFirst). ONE LAW: what the hub installs, starts, changes or ends there with nobody pressing asks first, as on a paired machine, with the TWO
// EXCEPTIONS of `APART`, which go on at Never too and which the dialog where the list is picked names (src/lib/exit-access-dialog.js).
// THE SITES are those of scripts/fixtures/remote-command-census.json, whose reach scripts/test-remote-command.mjs proves over src/ (a line it does not know is red there); each row
// carries the word of its line in `asks`. A new start without a word, a word that is none of WORDS, an act without its law and a law whose ask is gone are red here.
/** the words of `asks` */
export const WORDS = {
  list: 'the hub\'s own act there: that machine\'s Hub automation list is asked before the command goes out (LAW says where)',
  apart: 'one of the two that go on at Never too (APART)',
  person: 'sent by a person\'s press or for an agent\'s own order alone, never by the hub itself',
  talk: 'a conversation\'s own line there: its program, the way back into it, its end',
  read: 'a look, which changes nothing there',
  carries: 'hands on what its callers give it: each of them is a line of its own',
  here: 'nothing of it runs on that machine: ssh\'s own settings, the shared connection, a program of this computer',
};
const START = ['execFile(', "'ssh', "].join('');   // in two pieces: a suite's text that holds a start of a real program is counted as one (scripts/ci.mjs)
/** the hub's own acts there. `rows` = their lines (a file and a piece of its line, `nth` where that line stands more than once); `asks` = in each of these files the ask stands
 *  before what it lets go */
export const LAW = [
  { act: 'the device agent is laid, started or updated', rows: [['src/agentd/attach-cli.js', 'cfg.sshBin ||'], ['src/agentd/client.js', 't.sshBin ||'], ['src/hosts.js', "transport: { kind: 'ssh', hostToken"], ['src/hosts.js', "'--', remote],"]],
    asks: [['src/hosts.js', 'let way = await HA.agentWay(this, id,', 'const dm = new DeviceManager({'], ['src/spawn/ssh.js', 'await agentWay(hosts, h.id,', 'remoteCmd: AGENT_STDIO,'],
      ['src/routes/vault.js', 'agentGoesFor(hostKey, s) === false', '...(reach ? { reach } : {}) })'], ['src/agentd/attach-cli.js', 'reach: j.reach === true', 'reach ? AGENT_REACH : cfg.remoteCmd'],
      ['src/server/hub-act-ask.js', 'try { await askFirst(hosts, hostId, agentAct(version, ', 'return lay();   // the list lets it now']] },
  { act: 'the machine is moved to a link of its own', rows: [['src/server/mounts-plugins-wiring.js', `${START}[...hosts.sshArgs(h, { multiplex: true }), '--', script],`, 'head'], ['src/server/mounts-plugins-wiring.js', "'--', inv.remote],"]],
    asks: [['server.js', "await HA.askFirst(hosts, hostId, { op: 'run-cmd', cmd: 'vibespace-agentd-install.sh'", "graduateHostToDial(hosts.get(hostId), { by: 'system:graduate'"]] },
  { act: 'a start lays the tools, their hook and an account\'s key or sign-in', rows: [['src/spawn/ssh.js', 'umask 077; mkdir -p "$HOME/.vibespace/bin" "$HOME/.vibespace/editor"'], ['src/spawn/ssh.js', 'registerBounded('], ['src/spawn/ssh.js', 'const said = await'], ['src/spawn/ssh.js', 'if (!dry) await'], ['src/spawn/ssh.js', "'--', script], { env: hosts.sshEnv(), input: tar"], ['src/spawn/ssh.js', '; rm -f "$HOME/.vibespace/bin/$t"']],
    asks: [['src/spawn/ssh.js', 'try { await askFirst(hosts, h.id, act, { consent: press }); return null; } catch (e) { return e; }', '(toolsNo = await layNo())'], ['src/spawn/ssh.js', '(toolsNo = await layNo())', 'umask 077; mkdir -p "$HOME/.vibespace/bin" "$HOME/.vibespace/editor"'],
      ['src/spawn/ssh.js', "if (!dry) { const no = await layNo(); if (no) { if (no.quiet) return ''; throw no; } }", 'if (!dry) await'], ['src/spawn/ssh.js', "            { const no = await layNo(); if (no) { if (no.quiet) return ''; throw no; } }", 'const other = await otherLoginThere(h, rc);']] },
  { act: 'the usage records there are read by a program laid there', rows: [['src/hosts.js', `const child = ${START}[...this.sshArgs(h, { multiplex: true }), '--',`, 1]], asks: [['src/hosts.js', "cmd: 'vibespace-usage-scan', by })", 'cat > "$HOME/.vibespace/bin/vibespace-usage-scan"']] },
  { act: 'a start looks for another program that writes the same conversation, and ends it', rows: [['src/writer-sweep.js', "'--', rc.remoteCommand("]], asks: [['src/spawn/ssh.js', 'async (...a) => { await askFirst(hosts, h.id, asked, { consent: press }); return execFileAsync(...a); }', 'const r = await sweepWriters(roads, h.id,']] },
  { act: 'mounted folders are mounted, looked after and taken down', rows: [['src/machine-mounts.js', '']], asks: [['src/machine-mounts.js', "askFirst(this.hosts, hostId, { op: 'run-cmd', cmd, args, by: by || AS_HUB })", `const child = ${START}sshArgs`]] },
  { act: 'an account\'s folder is given the name of the account it is merged into', rows: [['src/hosts.js', 'const out = await this._hostShell(h,', 1]], asks: [['src/hosts.js', "askFirst(this, id, { op: 'run-cmd', by: by || 'system:hosts'", 'then mv "$HOME/.vibespace/subs/${fromAcct}"']] },
];
/** the two exceptions, decided (主开发 r17552): they go on whatever the list says */
export const APART = [
  { act: 'the shared folders of Task Groups are kept in step', rows: [['src/ctx-sync.js', '']] },
  { act: 'the file of a conversation is read', rows: [['src/hosts.js', 'out = (await this._ssh(h, probe, { timeoutMs: 15000 })).toString().trim()'], ['src/hosts.js', 'const rangeSsh ='], ['src/hosts.js', 'const delta ='], ['src/hosts.js', 'const buf =']] },
];
/** how a command that changes something reads: no line of the word `read` holds one */
const CHANGES = /\bmkdir\b|\brm -|\bmv\b|\bkill\b|\btar -x|\bchmod\b|\bln -s|\bcat >|\btouch\b/;

/** the fixture's rows, a site each → [{ file, at, nth, word }] */
export const sitesOf = (rows) => rows.flatMap((r) => Array.from({ length: r.n }, (_, nth) => ({ file: r.file, at: r.at, nth, word: Array.isArray(r.asks) ? r.asks[nth] : r.asks })));
/** → [what is wrong, a line each]; `read(file)` = its text */
export function judge(rows, read) {
  const out = [], sites = sitesOf(rows), at = (s) => `${s.file} «${s.at.slice(0, 90)}»${s.nth ? ` (${s.nth + 1})` : ''}`;
  for (const s of sites) if (!Object.prototype.hasOwnProperty.call(WORDS, String(s.word))) out.push(`no word of its own: ${at(s)}`);
  for (const r of rows) if (Array.isArray(r.asks) && r.asks.length !== r.n) out.push(`${r.asks.length} words for ${r.n} lines: ${r.file} «${r.at.slice(0, 90)}»`);
  for (const [word, table] of [['list', LAW], ['apart', APART]]) {
    const mine = sites.filter((s) => s.word === word), held = new Map(mine.map((s) => [s, 0]));
    for (const a of table) for (const [file, piece, nth] of a.rows) {
      const hit = mine.filter((s) => s.file === file && (nth === 'head' ? s.at.startsWith(piece) : s.at.includes(piece)) && (typeof nth !== 'number' || s.nth === nth));
      if (!hit.length) out.push(`${word}: no line for «${a.act}»: ${file} «${piece}»`);
      for (const s of hit) held.set(s, held.get(s) + 1);
    }
    for (const [s, n] of held) if (n !== 1) out.push(`${word}: ${n ? 'named twice' : 'no act names it'}: ${at(s)}`);
  }
  for (const a of LAW) for (const [file, ask, act] of a.asks) {
    const text = read(file), i = text.indexOf(ask), j = i < 0 ? -1 : text.indexOf(act, i);
    if (i < 0 || text.indexOf(ask, i + 1) >= 0) out.push(`«${a.act}»: its ask is not found once in ${file}`);
    else if (j < 0) out.push(`«${a.act}»: nothing stands behind its ask in ${file}`);
  }
  for (const s of sites) if (s.word === 'read' && CHANGES.test(s.at)) out.push(`called a look, and it changes something: ${at(s)}`);
  return out;
}

// ── IN WHOSE NAME EACH WAY TO ANOTHER MACHINE's AGENT IS ASKED FOR (主开发 r17605). A connect is the other half of a start: over SSH it may lay and start the agent there, so
//    each line of the hub that asks for one says who asks. A line that hands a name on (`by`, `act`, `who`, or a consent) says it by its form: what a person pressed goes under that person's name,
//    also what the hub has to read there before it. A line that names nobody is asked for in the hub's own, so it is told the list's no; it has a row here, by its file and the
//    function it stands in, with a word of CONNECT_WORDS. A line without one is red, and so is a row whose line is gone. ──
export const CONNECT_WORDS = {
  hub: 'the hub\'s own, or a page\'s that asks by itself: that machine\'s list is asked, and nothing is laid or started past its no',
  agent: 'an agent\'s own verb, which is nobody\'s press: as the hub\'s',
  door: 'behind a door of src/routes/desktop-apps.js that opened the machine first, in the name of who pressed (PRESS_DOORS): its row names the door',
  paired: 'only ever a paired machine, whose own agent dials in: its row names what stands in that file for it',
  linked: 'a machine that is linked now, never a connect: its row names what stands in that file for it',
  opened: 'nobody\'s, through a way that whoever pressed opened first in their own name (openFor), moments before: its row names what stands in that file for it',
  carries: 'hands on what its caller gives it',
};
const DIAL = "transport === 'dial'";
export const CONNECTS = {
  'src/codex-session-store.js': { counted: ['linked', 'let dm = null; try { dm = deviceOf(); }'] },
  'src/ctx-sync.js': { offline: 'hub' },
  'src/exit-proxy.js': { _closeDoor: 'hub' },
  'src/hosts.js': { _hostShell: ['paired', DIAL], homeDir: ['paired', DIAL], test: ['paired', DIAL], copyIsOfAnother: 'hub', opencodeOp: 'hub', discoverSessions: 'hub' },
  'src/machine-mounts.js': { _releaseTunnel: 'hub', _healLinked: 'hub', _healthSweep: 'hub' },
  'src/port-forward.js': { _start: 'carries' },
  'src/remote-fs.js': { _dev: 'hub' },
  'src/routes/browser.js': { '/api/agent/browser/providers': 'agent' },
  'src/server/browser-access.js': { forwardCdp: ['opened', 'if (by && forwards.has(key)) await openFor(hostId, by);'] },
  'src/server/browser-keeper.js': { askAfterSilence: 'hub', remoteOrphans: 'hub', askAfterBreak: 'hub', keptForward: 'hub', adoptRemote: 'hub' },
  'src/server/claude-there.js': { linkOf: ['linked', 'D().deviceOf(host)'] },
  'src/server/conversation-deliver.js': { askThere: 'hub' },
  'src/server/conversation-ops.js': { settleBegun: ['linked', 'D().deviceOf(s.host)'], later: ['linked', 'D().deviceOf(s.host)'] },
  'src/server/desktop-access.js': { forwardPort: ['opened', 'await hosts.openFor(hostId, by);'], readFile: 'hub', displayFacts: 'hub', linkPing: 'hub', handleIfConnected: ['paired', DIAL], probeDesktop: ['door', 'POST /machine-desktop/connect'], openMachineDesktop: ['door', 'POST /machine-desktop/connect'],
    installPlan: ['door', 'GET /install-plan'], launchRemoteApp: ['door', 'POST /machine-desktop/remoteapp'], installedApps: ['door', 'GET /machine-desktop/apps'], streamFacts: ['door', 'GET /machine-desktop/stream/facts'],
    streamRung: ['door', 'POST /machine-desktop/stream/start'], streamWindows: ['door', 'GET /machine-desktop/stream/windows'], remoteappFacts: ['door', 'GET /machine-desktop/remoteapp/facts'], trustRemoteApp: ['door', 'POST /machine-desktop/remoteapp/trust'] },
  'src/server/dial-holds.js': { askStop: ['paired', 'dial'], lookAt: ['paired', 'dial'] },
  'src/server/left-behind-door.js': { ageOf: 'hub' },
  'src/server/machine-app.js': { track: ['door', 'POST /machine-app/track'] },
  'src/server/terminal-says.js': { linkOf: ['linked', 'return deviceOf(host) || null;'] },
  'src/spawn/dial.js': { takeBack: ['paired', "id: 'dial'"], deviceHello: ['paired', "id: 'dial'"] },
  'src/writer-sweep.js': { sweepWriters: 'hub' },
  'src/ws-handler.js': { endSessionBody: ['paired', DIAL] },
};
const ASKS_WAY = /\b(?:deviceBounded|deviceOf)\(|\b(?:hosts|this|hostManager|getHosts\(\))\.device\((?!null\))/;
const HANDS_ON = /\b(?:machineCall|machineForward|buildsFor|ownerFactsOf|ownerOnMachine|machineBuilds|setBrowserChoice|useHere|quitHuman|releaseAll)\(|\bk\.(?:start|stop)\(/, HANDS_IN = /^src\/(?:routes|server)\/browser(?:-builds)?(?:-keeper)?\.js$/;   // the agent browser's: they hand a press down to a connect
const NAMED = /[{,]\s*(?:by|act|who|consent)\b\s*(?::|[,})])|\.\.\.\(act \? /, ITS_HEAD = /(?:function (?:deviceOf|machineCall|machineForward|buildsFor|ownerFactsOf|machineBuilds|setBrowserChoice|useHere|quitHuman|releaseAll)\(|^ {2}(?:async )?(?:deviceBounded|device)\()/;
const HEAD = /^ {0,2}(?:static )?(?:async )?(?:function\*? )?([\w$]+)\s*\([^;]*\)?.*\{|^ {0,2}(?:const|let) ([\w$]+) = (?:async )?(?:\(|function|[\w$]+ =>)/, NO_HEAD = /^(?:if|for|while|switch|catch|return|else)$/;
/** the lines of `files` that ask for a way → [{ file, line, fn, text, named }] */
export function connectsOf(files, read) {
  const out = [];
  for (const file of files) {
    if (file === 'src/tailnet-reach.js') continue;   // its deviceOf looks a name up in a list
    const text = read(file); if (!ASKS_WAY.test(text) && !(HANDS_IN.test(file) && HANDS_ON.test(text))) continue;
    const lines = text.split('\n');
    lines.forEach((l, i) => {
      if (!(ASKS_WAY.test(l) || (HANDS_IN.test(file) && HANDS_ON.test(l))) || /^\s*(?:\/\/|\*|\/\*)/.test(l) || ITS_HEAD.test(l)) return;
      let fn = null; for (let j = i; j >= 0 && !fn; j--) { const m = HEAD.exec(lines[j]), n = m && (m[1] || m[2]); if (n && !NO_HEAD.test(n)) fn = n; else if (/^router\.|^ {0,2}app\./.test(lines[j])) fn = (/'([^']+)'/.exec(lines[j]) || [])[1] || null; }
      out.push({ file, line: i + 1, fn, text: l.trim(), named: NAMED.test(l) });
    });
  }
  return out;
}
/** the two lists of doors of src/routes/desktop-apps.js against its routes, → [what is wrong] */
export function judgeDoors(text) {
  const out = [], quoted = (from, to) => { const i = text.indexOf(from), j = text.indexOf(to, i); return i < 0 || j < 0 ? [] : text.slice(i, j).match(/'(?:GET|POST|PUT|DELETE) \/[^']*'/g).map((x) => x.slice(1, -1)); };
  const opens = new Set(quoted('const PRESS_DOORS = ', '\n});')), stays = new Set(quoted('const STAYS = ', ']);')), routes = new Set([...text.matchAll(/^router\.(get|post|put|delete)\('\/api\/desktop(\/[^']*)'/gm)].map((m) => `${m[1].toUpperCase()} ${m[2]}`));
  for (const r of routes) if (opens.has(r) === stays.has(r)) out.push(`${opens.has(r) ? 'in both lists' : 'in neither list'} of doors: ${r}`);
  for (const d of [...opens, ...stays]) if (!routes.has(d)) out.push(`a door that is no route: ${d}`);
  return { out, opens, stays };
}
/** → [what is wrong, a line each] */
export function judgeConnects(files, read) {
  const { out, opens } = judgeDoors(read('src/routes/desktop-apps.js')), sites = connectsOf(files, read), used = new Set();
  for (const s of sites) {
    if (s.named) continue;
    const row = (CONNECTS[s.file] || {})[s.fn], [word, proof] = Array.isArray(row) ? row : [row];
    if (!Object.prototype.hasOwnProperty.call(CONNECT_WORDS, String(word))) { out.push(`nobody is named, and it has no word: ${s.file}:${s.line} (${s.fn}) «${s.text.slice(0, 90)}»`); continue; }
    used.add(`${s.file} ${s.fn}`);
    if (word === 'door' && !opens.has(proof)) out.push(`its door opens nothing: ${s.file} ${s.fn} «${proof}»`);
    if ((word === 'paired' || word === 'linked' || word === 'opened') && !(proof && read(s.file).includes(proof))) out.push(`nothing stands for its word: ${s.file} ${s.fn}`);
  }
  for (const [file, fns] of Object.entries(CONNECTS)) for (const fn of Object.keys(fns)) if (!used.has(`${file} ${fn}`)) out.push(`a row without its line: ${file} ${fn}`);
  return out;
}
