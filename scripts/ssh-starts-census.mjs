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
