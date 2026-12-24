#!/usr/bin/env node
// test-machine-chat-runs — THE CHATS VIBESPACE STARTED ON ANOTHER MACHINE THAT STILL RUN THERE, as that machine names them (row B-fb3d, 主开发 r16834 / r16850,
// lane bl-paired-term). Its card shows such a chat as running somewhere else, with a Terminate and no way back; the way back needs its record's id.
//   ① THE FACT: a device agent's own record (~/.vibespace/<its folder>/state/sessions/<sid>.json) is named only while its very program lives (number AND
//      birth) and no end is on record; a ChatGPT one with the conversation it goes on with, a fork's never with its parent's. The account's folder in its
//      start line is not told. Each agent's list has its own folder's alone: it attaches to no other's. RED: its birth not proven, by the record without its end, a fork read as its parent's
//   ② TWO READERS, ONE ANSWER: the device agent's (src/discovery-facts.js chatRunsOf) and the ssh listing's text (src/hosts.js) over the same folder
//   ④ THE ACCOUNT (src/remote-shell.js RUN_ACCOUNT_FN): over start lines the real builder made, of both roads and both shapes: its id alone, `-` the machine's own
//      login, `?` not known. RED: a line that says nothing read as «none», the program's own words read as its start, the ssh road's words not known
//   ⑤ THE HUB'S LOOK over such records (src/hosts.js findKeeperFor, its real text, one call): whose login each run is on, and over ssh the terminals that machine holds
//   ③ THE ROW: `chatSid` where the row's lock names that very process, or a ChatGPT one by its conversation while its history is held open; never beside a
//      terminal's holder; not on the card of the conversation a waiting fork was made from (RED); an older agent says nothing and the row is as before; not on a road without a way back
// FAST: every file in this suite's own folder; the only children are `sleep`, ended by their own handles, and `sh` that reads.
// Run: node scripts/test-machine-chat-runs.mjs
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify, DF = require(path.join(REPO, 'src/discovery-facts.js')), PI = require(path.join(REPO, 'src/proc-identity.js'));
const { claimJsonls } = require(path.join(REPO, 'src/session-store.js')), ROOT = scratch('machine-chat-runs'), M = mutantCopies('machine-chat-runs', REPO), SRC = read('src/discovery-facts.js');
const WS = require(path.join(REPO, 'src/writer-sweep.js')), CONV = 'c0dec0de-0000-4000-8000-000000000007', PARENT = CONV.replace(/7$/, '5'), TWO = 'device@h2', THREAD = '019a0000-0000-7000-8000-000000000001', ACCOUNT = 'sub-a1';
const kids = [], sleeper = async () => { const c = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(c); await new Promise((res, rej) => { c.once('spawn', res); c.once('error', rej); }); return c; };

console.log('① the chats of its agents\' records that live');
const home = path.join(ROOT, 'home'), put = (agent, name, text) => { const d = path.join(home, '.vibespace', agent, 'state', 'sessions'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, name + '.json'), typeof text === 'string' ? text : J(text)); };
const [a, b, c, ended] = [await sleeper(), await sleeper(), await sleeper(), await sleeper()], born = (k) => PI.birthToken(k.pid), endedBorn = born(ended);
await new Promise((res) => { ended.once('exit', res); ended.kill('SIGKILL'); });
const line = (words) => ['sh', '-lc', `cd /srv && CLAUDE_SECURESTORAGE_CONFIG_DIR="$HOME/.vibespace/subs/${ACCOUNT}" exec env ${words}`], record = (k, words, more = {}) => ({ childPid: k.pid, startedAt: 1000, cmd: line(words), startTime: born(k), ...more });
put('agentd', 'sess-1', record(a, `'VIBESPACE=1' 'claude' '--output-format' 'stream-json' '--resume' '${CONV}'`));
put('agentd', 'sess-cf', record(c, `'VIBESPACE=1' 'claude' '--resume' '${PARENT}' '--fork-session'`));
put(TWO, 'sess-2', record(b, `'CODEX_WEBUI_RESUME_ID=${THREAD}' 'CODEX_WEBUI_FORK=' 'codex-chat-wrapper'`));
put(TWO, 'sess-fork', record(c, `'CODEX_WEBUI_RESUME_ID=${THREAD}' 'CODEX_WEBUI_FORK=1' 'codex-chat-wrapper'`));
put('agentd', 'sess-over', record(a, '\'claude\'', { exited: 0, exitedAt: 2000 }));
put('agentd', 'sess-reused', record(a, '\'claude\'', { startTime: 'l1' }));
put('agentd', 'sess-unborn', record(a, '\'claude\'', { startTime: '', birth: 'unread' }));
put('agentd', 'sess-gone', record(ended, '\'claude\'', { startTime: endedBorn }));
put('agentd', 'sess-torn', J(record(a, '\'claude\'')).slice(0, 40));
put('agentd', 'no name', record(a, '\'claude\''));
fs.mkdirSync(path.join(home, '.vibespace/subs', ACCOUNT), { recursive: true }); fs.writeFileSync(path.join(home, '.vibespace/a-file'), '');   // what else stands there is no agent's
const told = (r) => r && r.chats.map((x) => [x.sid, x.pid, x.start, x.conv, x.fork || '']).sort((x, y) => (x[0] < y[0] ? -1 : 1));
const WANT = [['sess-1', a.pid, born(a), '', ''], ['sess-cf', c.pid, born(c), '', PARENT]], WANT2 = [['sess-2', b.pid, born(b), THREAD, ''], ['sess-fork', c.pid, born(c), '', '']];
const real = DF.chatRunsOf(home), two = DF.chatRunsOf(home, TWO);
ok(WANT.every((x) => PI.shownStart(x[2])) && J(told(real)) === J(WANT) && J(told(two)) === J(WANT2) && real.left === 0, 'two agents of one machine, each its own: its living chats with their number and their birth, a Claude fork with the one it was made from; one that ended, one whose number is another program\'s now, one with no birth, one that is gone and a record half written are none', { real, two });
ok(![real, two].some((r) => J(r).includes(ACCOUNT) || J(r).includes('subs')), 'the account\'s folder stands in each start line and is told by none of them', real);
const copy = (tag, x, y) => M.load('src/discovery-facts.js', anchored(SRC, x, y, tag), tag).chatRunsOf(home, tag === 'fork' ? TWO : 'agentd'), sids = (r) => r.chats.map((x) => x.sid).sort().join(' ');
const reds = { birth: copy('birth', "if (PI.tokenVerdict(pid, m.startTime, '') === 'same') chats.push(", 'chats.push('), end: copy('end', 'if (m.exited !== undefined || !(pid > 1)', 'if (!(pid > 1)'), fork: copy('fork', "/\\bCODEX_WEBUI_FORK=1/.test(line) ? '' : ", '') };
ok(sids(reds.birth) === 'sess-1 sess-cf sess-gone sess-reused' && sids(reds.end) === 'sess-1 sess-cf sess-over', 'RED, each a copy: its birth not proven, a program that is gone and another program\'s process are named; the record\'s own end not read, a chat that is over is', { birth: sids(reds.birth), end: sids(reds.end) });
ok(told(reds.fork)[1][3] === THREAD, 'RED (the fork\'s word not read, a copy): a fork is named as the conversation it was made from', told(reds.fork));
const many = path.join(ROOT, 'many'), dir = path.join(many, '.vibespace/agentd/state/sessions'); fs.mkdirSync(dir, { recursive: true });
for (let i = 0; i < DF.CHAT_RECORDS_MAX + 3; i++) { const f = path.join(dir, `s-${i}.json`); fs.writeFileSync(f, J(i === 1 || i === 9 ? record(a, "'claude'") : { childPid: 0 })); fs.utimesSync(f, 1000 + i, 1000 + i); }
const bound = DF.chatRunsOf(many), shutHome = path.join(ROOT, 'shut'); fs.mkdirSync(shutHome); fs.writeFileSync(path.join(shutHome, '.vibespace'), '');
ok(sids(bound) === 's-9' && bound.left === 3 && J(DF.chatRunsOf(path.join(ROOT, 'none'))) === '{"chats":[],"left":0}' && DF.chatRunsOf(shutHome) === null, 'the newest two hundred records are read and the rest counted; no folder is «none», one that cannot be read says nothing', { bound, shut: DF.chatRunsOf(shutHome) });

console.log('② the ssh listing\'s text says the same');
const HS = read('src/hosts.js'), i0 = HS.indexOf('      # CHAT = B-fb3d'), i1 = HS.indexOf('      done\n', i0), text = i0 > 0 && i1 > i0 ? new Function(`return \`${HS.slice(i0, i1)}      done\``)() : '';
const sh = (script, env = {}) => new Promise((res) => { execFile('sh', ['-c', `${PI.startTokShellFn()}\n${WS.ownAgentFn()}\n${script}`], { env: { PATH: process.env.PATH, HOME: home, ...env }, timeout: 20000 }, (e, out) => res(e ? 'ERR ' + e.message : out)); });
const listed = (out) => told({ chats: out.split('\n').filter((l) => l.startsWith('CHAT ')).map((l) => ({ sid: l.slice(5, l.indexOf('\t')), ...JSON.parse(l.slice(l.indexOf('\t') + 1)) })) });
const ROOT2 = { VIBESPACE_DEVICE_ROOT: path.join(home, '.vibespace', TWO) }, shOut = await sh(text), shTwo = await sh(text, ROOT2), shRed = await sh(anchored(text, '[ "$(vs_start_tok "$vs_cp")" = "$vs_cs" ]', 'kill -0 "$vs_cp"', 'the birth in sh')), shFork = await sh(anchored(text, "grep -q 'CODEX_WEBUI_FORK=1' \"$cf\" 2>/dev/null || ", '', 'the fork in sh'), ROOT2);
const named = (rows) => rows.filter((x) => DF.interpretDiscoveryLines(`CHAT ${x[0]}\t${J({ pid: x[1], start: x[2] })}\nLOCK ${J({ pid: x[1], sessionId: CONV, cwd: '/srv', startedAt: 1, startTok: x[2] })}\n`, { hostId: 'm', hostName: 'm', claimJsonls })[0].chatSid);   // a name that is none is dropped by the ONE reader of both
ok(J(named(listed(shOut))) === J(WANT) && J(named(listed(shTwo))) === J(WANT2) && !(shOut + shTwo).includes(ACCOUNT) && HS.includes("      ${PI.startTokShellFn()}\n      ${require('./writer-sweep').ownAgentFn()}\n"), 'over the same folders it names the same, each agent its own, by number, birth, conversation and the one a fork was made from, and no account', { shOut, shTwo });
const wired = (lib, r) => listed(lib.synthesizeDiscoveryLines({ chats: r.chats })), MUTE = M.load('src/discovery-facts.js', anchored(SRC, ', ...(c.fork ? { fork: c.fork } : {}) })}`); // …the chats', ' })}`); // …the chats', 'forkunsaid'), 'forkunsaid');
ok(J(wired(DF, real)) === J(WANT) && J(wired(DF, two)) === J(WANT2) && J(wired(MUTE, real)) !== J(WANT), 'the lines the hub makes of a device agent\'s list say all of it too. RED (the one a fork was made from left out, a copy): its parent\'s card would lead into the fork', { real: wired(DF, real), two: wired(DF, two), red: wired(MUTE, real) });
const ROOTS = [{}, ROOT2, { VIBESPACE_AGENTD_ROOT: '/h/.vibespace/agentd/' }, { VIBESPACE_DEVICE_ROOT: '/h/.vibespace/device', VIBESPACE_AGENTD_ROOT: '/h/x' }, { VIBESPACE_DEVICE_ROOT: 'C:\\Users\\u\\.vibespace\\device@h3' }], folders = await Promise.all(ROOTS.map((env) => sh('vs_own_agent', env)));
ok(J(folders.map((x) => x.trim())) === J(ROOTS.map((env) => DF.ownAgentOf(env))) && J(ROOTS.map((env) => DF.ownAgentOf(env))) === J(['agentd', TWO, 'agentd', 'device', 'device@h3']), 'whose folder it is, by the agent\'s own environment: one answer in both languages; an ssh login has none and is «agentd»', folders);
ok(named(listed(shRed)).some((x) => x[0] === 'sess-reused') && listed(shFork).find((x) => x[0] === 'sess-fork')?.[3] === THREAD, 'RED, each a changed text: the number alone names another program\'s process; a fork is its parent\'s', { shRed, shFork });

console.log('③ the row');
const row = (snap, lib = DF) => lib.interpretDiscoveryLines(lib.synthesizeDiscoveryLines(snap), { hostId: 'dial-m1', hostName: 'desk', claimJsonls })[0] || {};
const LOCK = { pid: 77, sessionId: CONV, cwd: '/srv/u/atlas', startedAt: 1000, startTok: 'l7700' }, CHAT = { sid: 'sess-1', pid: 77, start: 'l7700', conv: '' }, HELD = { sid: 'h-7', pid: 77, start: 'l7700', conv: '' };
const mine = row({ locks: [LOCK], chats: [CHAT] }), none = [{ chats: [{ ...CHAT, start: 'l1' }] }, { chats: [{ ...CHAT, pid: 78 }] }, { chats: [{ ...CHAT, sid: 'a b' }] }, { chats: 'x' }, {}].map((s) => row({ locks: [LOCK], ...s }));
ok(mine.chatSid === 'sess-1' && mine.status === 'remote-running' && !mine.keeperSid && !mine.heldSid && none.every((r) => r.status === 'remote-running' && !('chatSid' in r)), 'a running conversation\'s row names its chat where its lock names that very process; another birth, another number, a name that is none, an older agent that says nothing: as before', { mine, none });
const NUMBER = M.load('src/discovery-facts.js', anchored(anchored(SRC, 'chatByProc.set(`${Number(c.pid)} ${c.start}`, {', 'chatByProc.set(`${Number(c.pid)}`, {', 'rownumber'), 'chatByProc.get(`${Number(l.pid)} ${now}`)', 'chatByProc.get(`${Number(l.pid)}`)', 'rownumber'), 'rownumber');
ok(row({ locks: [LOCK], chats: [{ ...CHAT, start: 'l1' }] }, NUMBER).chatSid === 'sess-1', 'RED (joined by the number alone, a copy): a number used again names a chat whose program is another');
const FORK = { ...CHAT, fork: PARENT }, waits = { locks: [{ ...LOCK, sessionId: PARENT }], chats: [FORK] }, FORKED = M.load('src/discovery-facts.js', anchored(SRC, 'chat && !(chat.fork && chat.fork === l.sessionId) ?', 'chat ?', 'rowfork'), 'rowfork');
ok(!('chatSid' in row(waits)) && row(waits).status === 'remote-running' && row({ locks: [LOCK], chats: [FORK] }).chatSid === 'sess-1', 'a fork that waits for its first message still names the conversation it was made from: that one\'s card gets no way into it; its own card does', [row(waits), row({ locks: [LOCK], chats: [FORK] })]);
ok(row(waits, FORKED).chatSid === 'sess-1', 'RED (not told apart, a copy): the parent\'s card leads into its fork');
const w0 = HS.indexOf('const waysOnRoad = '), w1 = HS.indexOf('\n};\n', w0), ways = w0 > 0 && w1 > w0 ? new Function('require', `${HS.slice(w0, w1)}\n};\nreturn waysOnRoad;`)((x) => require(path.join(REPO, 'src', x))) : () => { };
const rows = () => [{ backend: 'claude', chatSid: 'c', heldSid: 'h' }, { backend: 'codex', chatSid: 'c' }], onDial = rows(), onSsh = rows(); ways({ transport: 'dial' }, onDial); ways({ transport: 'ssh' }, onSsh);
ok(J(onDial) === J([{ backend: 'claude', chatSid: 'c', heldSid: 'h' }, { backend: 'codex' }]) && J(onSsh) === J([{ backend: 'claude', chatSid: 'c' }, { backend: 'codex', chatSid: 'c' }]), 'a card gets only the ways its road has: a held terminal\'s over the pairing alone; a ChatGPT chat\'s not over the pairing, which carries none (its Terminate stays)', { onDial, onSsh });
const both = row({ locks: [LOCK], chats: [CHAT], holds: [HELD] });
ok(both.heldSid === 'h-7' && !('chatSid' in both), 'one process has one way back: a terminal\'s holder is named, and no chat beside it', both);
const roll = `/home/u/.codex/sessions/2026/12/23/rollout-2026-12-23T10-00-00-${THREAD}.jsonl`, GPT = { codexRollouts: [{ path: roll, mtimeMs: 1000, size: 10 }], chats: [{ sid: 'sess-2', pid: 78, start: 'l7800', conv: THREAD }] };
ok(row({ ...GPT, codexOpen: [roll] }).chatSid === 'sess-2' && !('chatSid' in row(GPT)) && !('chatSid' in row({ ...GPT, codexOpen: [roll], chats: [{ ...GPT.chats[0], conv: '' }] })), 'a ChatGPT conversation by the one its chat goes on with, only while its history is held open; a fork\'s chat names none', [row({ ...GPT, codexOpen: [roll] }), row(GPT)]);
const AG = read('src/agentd/agentd.js');
ok(AG.includes('...(chats ? { chats: chats.chats } : {}),') && AG.includes('const chats = chatRunsOf(home, ownAgentOf(process.env));'), 'the device agent\'s snapshot carries the list, and leaves it out where a folder could not be read');
const CL = read('src/agentd/client.js'), leftSaid = (src) => { const i = src.indexOf('  _saidDiscoLeft(r) {'), said = [], o = new Function(`return ({${src.slice(i, src.indexOf('\n  }\n', i) + 4)}});`)(); Object.assign(o, { _log: (m) => said.push(m), _machineName: () => 'desk' }); for (const n of [0, 3, 4]) o._saidDiscoLeft({ left: { chats: n } }); return said; };
ok(leftSaid(CL).length === 1 && /desk: 3 record\(s\) of chats left out of its list/.test(leftSaid(CL)[0]) && leftSaid(anchored(CL, 'Number(L.chats) > 0 && !this._discoChatsLeftSaid', 'Number(L.chats) > 0', 'chatsagain')).length === 2, 'the records past the two hundred are counted in the journal once a machine. RED (a changed text): at every listing', leftSaid(CL));

console.log('④ the account a run was started on, read back from its start line');
const RS = require(path.join(REPO, 'src/remote-shell.js')), shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`, tokenIn = (f, head) => { const s = read(f), i = s.indexOf(head); if (i < 0) return () => 'NO SUCH LINE'; const at = i + head.length; return new Function('bin', 'tokName', `return ${s.slice(at, s.indexOf('`', at + 1) + 1)}`); };
const dialToken = tokenIn('src/spawn/dial.js', 'tokenAssign: acctAssign + ')('/home/u/.vibespace/bin', '.tok-s1'), sshToken = tokenIn('src/spawn/ssh.js', 'const tokenAssignOf = (tokName) => ')('', '.tok-s2');   // each road's own token text, from its source
const folder = (id, dir = 'subs', name = 'CLAUDE_SECURESTORAGE_CONFIG_DIR') => RS.acctFolderAssign(name, `$HOME/.vibespace/${dir}/${id}`), keyFile = (id, base = '/home/u') => RS.acctSecretAssign('ANTHROPIC_API_KEY', `${base}/.vibespace/${id}.key`);
const start = (o = {}) => ['sh', '-lc', RS.buildRemoteExec({ cwd: '/srv/it\'s here', shq, pre: RS.buildRemoteShellPrelude({ toolsOnPath: true, withNodeFinder: true }), parts: [shq('VIBESPACE_API=http://127.0.0.1:1'), 'claude', shq('--resume'), shq(CONV)], ...o })];
const quoted = start({ acctEnv: folder('sub-0e') })[2], FORGED = `/srv/${RS.AMBIENT_OAT_UNSET}${folder('sub-f0')}VIBESPACE_HANDED='' exec env x`;
const ASK = [['dial, a login folder', start({ tokenAssign: dialToken, acctEnv: folder('sub-a1') }), 'sub-a1'], ['dial, a key file', start({ tokenAssign: keyFile('acct-b2') + dialToken }), 'acct-b2'],
  ['ssh, a login folder', start({ tokenAssign: sshToken, acctEnv: folder('sub-c3', 'codex-subs', 'CODEX_HOME') }), 'sub-c3'], ['ssh, a key file', start({ tokenAssign: sshToken, acctEnv: keyFile('acct-d4', '$HOME') }), 'acct-d4'], ['tools off, a key file', start({ tokenAssign: keyFile('acct-e5') }), 'acct-e5'],
  ['started under a lower priority', ['nice', '-n', '5', ...start({ tokenAssign: dialToken, acctEnv: folder('sub-f6') })], 'sub-f6'], ['its own words quote another start line', start({ tokenAssign: dialToken, acctEnv: folder('sub-07'), parts: ['claude', shq('--append-system-prompt'), shq(quoted)] }), 'sub-07'],
  ['dial, none named', start({ tokenAssign: dialToken }), '-'], ['ssh, none named', start({ tokenAssign: sshToken }), '-'], ['tools off, none named', start(), '-'], ['a folder whose name is a start line', start({ cwd: FORGED, tokenAssign: dialToken }), '-'],
  ['no mark: an older hub\'s', ['sh', '-lc', start({ acctEnv: folder('sub-08') })[2].replace(/VIBESPACE_HANDED='[^']*' /, '')], '?'], ['only the program: the old keeper\'s', ['claude', '--resume', CONV], '?'], ['two accounts', start({ tokenAssign: keyFile('acct-09'), acctEnv: folder('sub-09') }), '?'],
  ['another word between', start({ tokenAssign: 'OTHER="x" ' }), '?'], ['a folder of ours that is no account\'s', start({ acctEnv: RS.acctFolderAssign('OTHER', '$HOME/.vibespace/editor/code') }), '?'], ['a folder outside', start({ acctEnv: RS.acctFolderAssign('CODEX_HOME', '$HOME/.codex') }), '?']];
const recs = path.join(ROOT, 'recs'); fs.mkdirSync(recs); const files = ASK.map(([, cmd], i) => { const p = path.join(recs, `r${i}.json`); fs.writeFileSync(p, J({ childPid: 7, startedAt: 1, cmd, startTime: 'l7' })); return p; });
fs.writeFileSync(path.join(recs, 'torn.json'), J({ childPid: 7, cmd: ASK[0][1] }).slice(0, 200)); files.push(path.join(recs, 'torn.json'), path.join(recs, 'none.json'));
const payer = (fn) => new Promise((res) => { execFile('sh', ['-c', `${fn}\nfor f in "$@"; do vs_rec_acct "$f"; done`, 'sh', ...files], { env: { PATH: process.env.PATH, HOME: home }, timeout: 20000 }, (e, out, err) => res(e ? ['ERR ' + e.message] : [...String(err).split('\n').filter(Boolean).map((x) => 'ERR ' + x), ...out.split('\n').slice(0, -1)])); });
const SAID = await payer(RS.RUN_ACCOUNT_FN), WANTED = [...ASK.map((x) => x[2]), '?', '?'];
ok(dialToken.startsWith('VIBESPACE_SESSION_TOKEN="$(cat ') && sshToken.includes('EDITOR=') && J(SAID) === J(WANTED), 'both roads, both shapes: the account\'s id, `-` where the line names none, `?` where it cannot be known (no mark, only the program, two accounts, another text, a record half written or gone)', SAID.map((x, i) => [(ASK[i] || ['torn or gone'])[0], x, WANTED[i]]).filter((x) => x[1] !== x[2]));
const F = RS.RUN_ACCOUNT_FN, at = (rows, name) => rows[ASK.findIndex((x) => x[0].startsWith(name))];
const rNone = await payer(anchored(F, `'') echo '?'`, `'') echo '-'`, 'nomark')), rLoose = await payer(anchored(F, `'[A-Za-z0-9_,]*' exec`, `[^ ]* exec`, 'loosemark')), rTok = await payer(anchored(F, ` -e 's/EDITOR=\\\\"[^"]*\\\\" //'`, '', 'noeditor'));
const rAny = await payer(F.replaceAll('[a-z][a-z]*-[0-9a-f][0-9a-f]*', '[a-z0-9-]*'));
ok(F.split('[a-z][a-z]*-[0-9a-f][0-9a-f]*').length === 3 && at(rAny, 'a folder of ours') === 'code' && at(rAny, 'dial, a login') === 'sub-a1', 'RED (any name taken for an account\'s id, a changed text): the editor\'s folder is told as the one who pays', rAny);
ok(at(rNone, 'no mark') === '-' && at(rNone, 'only the program') === '-', 'RED (a line that says nothing read as the machine\'s own login, a changed text): an older run on an account is told as on none', rNone);
ok(at(rLoose, 'its own words') !== 'sub-07' && at(rLoose, 'dial, a login') === 'sub-a1', 'RED (the mark read in any quotes, a changed text): a start line quoted in a prompt answers for the run', rLoose);
ok(at(rTok, 'ssh, none') === '?' && at(rTok, 'ssh, a login') === '?' && at(rTok, 'dial, a login') === 'sub-a1', 'RED (the ssh road\'s own words not known, a changed text): no run of that road is told', rTok);

console.log('⑤ the hub\'s look over those records, one call: whose login each run is on, and the terminals the machine holds');
{
  // The REAL findKeeperFor (src/hosts.js) over its real text and a real sh in a home of this suite: three runs by start lines the real builder made (④), and the marks of held terminals (src/spawn/dial-hold.js)
  const HM = require(path.join(REPO, 'src/hosts.js')).HostManager, at = path.join(ROOT, 'look'), hold = path.join(at, '.vibespace/hold'), boot = PI.bootToken(), TAG = `t${process.pid}`, write = (f, text) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  const run = (sid, k, cmd, conv = CONV) => write(path.join(at, '.vibespace/agentd/state/sessions', sid + '.json'), J({ childPid: k.pid, startedAt: 1000, cmd: [...cmd.slice(0, 2), cmd[2].replaceAll(CONV, conv)], startTime: born(k) })), OTHER = CONV.replace(/7$/, '8'), ALONE = CONV.replace(/7$/, '9'), NOBODY = CONV.replace(/7$/, '6');
  const mark = (name, k, conv, birth = born(k)) => { write(path.join(hold, `${TAG}-${name}`, 'p'), [k.pid, birth, boot, '', ''].join('\n') + '\n'); if (conv) write(path.join(hold, `${TAG}-${name}`, 'c'), conv + '\n'); };
  run('sess-a', a, start({ tokenAssign: sshToken, acctEnv: folder('sub-a1') })); run('sess-b', b, start({ tokenAssign: sshToken })); run('sess-c', c, ['sh', '-lc', start({ acctEnv: folder('sub-08') })[2].replace(/VIBESPACE_HANDED='[^']*' /, '')]); run('sess-d', a, start({ tokenAssign: sshToken, acctEnv: folder('sub-d4') }), OTHER);
  write(path.join(at, '.vibespace/a-other/state/sessions/sess-x.json'), J({ childPid: b.pid, startedAt: 1000, cmd: ['sh', '-lc', start({ tokenAssign: sshToken })[2].replaceAll(CONV, OTHER)], startTime: born(b) }));   // the same conversation as sess-d, kept by another agent of that machine
  mark('lost', b, CONV); mark('alone', c, ALONE); mark('noid', a, ''); mark('over', a, CONV, 'l1');   // no socket stands at any of them, so none is reachable: a program that lives with no way to it
  const sent = [], look = (conv, o = {}, H = HM, edit = (x) => x) => H.prototype.findKeeperFor.call({ get: () => ({ id: 'ssh-m', name: 'box' }), _hostShell: (_h, cmd, opt) => new Promise((res, rej) => { sent.push(opt); execFile('sh', ['-c', cmd], { env: { PATH: process.env.PATH, HOME: at }, timeout: 20000 }, (e, out) => (e ? rej(e) : res(edit(String(out))))); }) }, 'ssh-m', conv, { backend: 'claude', ...o });
  const one = (x) => [x.sid, x.account || (x.own ? 'own' : '?')].join(), names = (t) => t && Object.fromEntries(['live', 'lost', 'unread', 'noid'].map((k) => [k, t[k].map((s) => s.replace(`${TAG}-`, ''))]));
  const three = await look(CONV), calls = sent.length, withTerms = await look(CONV, { terminals: '.claude/sessions' }), callsBoth = sent.length - calls, alone = await look(ALONE, { terminals: '' }), nobody = await look(NOBODY), nobodyTerms = await look(NOBODY, { terminals: '' }), four = await look(OTHER);
  ok(!!three && three.all.map(one).sort().join(' ') === 'sess-a,sub-a1 sess-b,own sess-c,?' && !('terminals' in three) && one(four) === 'sess-d,sub-d4' && four.sid === four.all[0].sid && !four.apart && nobody === null, 'each run of the conversation says whose login it is on, by its own record: an account by its id, that machine\'s own login, or nothing where its line does not tell; no terminal is asked for, none is told; a conversation nothing runs is none', { three, four, nobody });
  ok(callsBoth === 1 && withTerms.all.length === 3 && J(names(withTerms.terminals)) === J({ live: [], lost: ['lost'], unread: [], noid: ['noid'] }) && withTerms.terminals.pids[`${TAG}-lost`] === b.pid && !alone.sid && alone.all.length === 0 && J(names(alone.terminals)) === J({ live: [], lost: ['alone'], unread: [], noid: ['noid'] }) && J(names(nobodyTerms.terminals)) === J({ live: [], lost: [], unread: [], noid: ['noid'] }), 'asked for the terminals too, the one call answers both: the held one whose program lives and is of this conversation, the ones that name none, never one whose number is another program\'s by now; where no run stands the terminals are told all the same', { withTerms, alone, nobodyTerms });
  const lines4 = await look(OTHER, {}, HM, (out) => out.split('\n').reverse().join('\n')), kept = (r) => r.all.map((x) => `${x.sid}${x.apart ? ' apart' : ''}`).join(', ');
  ok(kept(four) === 'sess-d, sess-x apart' && kept(lines4) === 'sess-d, sess-x apart' && lines4.sid === 'sess-d', 'a run that another agent of that machine keeps is told, and that this road has no way into it; one it has a way into comes first, whatever the order they were read in', [four, lines4]);
  // the whole look is ONE argument of an ssh command, and the longest (a harness whose runs are found by the history they hold open, with the terminals beside) stays under the builder's bound
  const RCMD = require(path.join(REPO, 'src/remote-command.js')), { locksOf } = require(path.join(REPO, 'src/resume-store.js')), sized = async (backend, H = HM) => { let n = 0; const r = await H.prototype.findKeeperFor.call({ get: () => ({ id: 'ssh-m', name: 'box' }), _hostShell: async (_h, cmd) => { n = cmd.length; return '__VS_RUNS_END__\nVS-HOLD-FIND END\n'; } }, 'ssh-m', THREAD, { backend, terminals: locksOf(backend) }); return { n, refused: !!(r && r.error) }; };
  const HM0 = read('src/hosts.js'), WIDER = M.load('src/hosts.js', anchored(HM0, 'look = runLookScript(holder, RUN_ACCOUNT_FN);', "look = runLookScript(holder, RUN_ACCOUNT_FN) + `\\n# ${'x'.repeat(40000)}`;", 'wider'), 'wider').HostManager, sizes = { claude: await sized('claude'), codex: await sized('codex') }, wide = await sized('codex', WIDER);
  ok(Object.values(sizes).every((x) => x.n > 10000 && x.n < RCMD.MAX_COMMAND && !x.refused), `the look with the terminals beside it: ${sizes.claude.n} bytes for Claude, ${sizes.codex.n} for Codex, of ${RCMD.MAX_COMMAND}`, sizes);
  ok(wide.refused && wide.n === 0, 'RED (forty thousand more, a copy): no such command is built, and every resume there reads as a machine that did not answer', wide);
  const cutTerms = await look(CONV, { terminals: '' }, HM, (out) => out.replace(/^VS-HOLD-FIND END$/m, '')), paired = await HM.prototype.findKeeperFor.call({ get: () => ({ id: 'dial-m1', transport: 'dial' }), _hostShell: async (_h, cmd) => { sent.push(cmd); return '__VS_RUNS_END__\n'; } }, 'dial-m1', CONV, { terminals: '' });
  ok(cutTerms.error === true && paired === null, 'an answer whose second half was cut is a look that failed, never «no terminal there»; a paired machine\'s road asks its own look for them, and is not asked twice', { cutTerms, paired });
  const HMSRC = read('src/hosts.js'), UNTOLD = M.load('src/hosts.js', anchored(HMSRC, "...(on === '-' ? { own: true } : on && on !== '?' ? { account: on } : {})", '', 'untold'), 'untold').HostManager, UNASKED = M.load('src/hosts.js', anchored(HMSRC, 'if (DH && !inTerm) throw', 'if (false) throw', 'halfanswer'), 'halfanswer').HostManager, SAME = M.load('src/hosts.js', anchored(HMSRC, "...(kind === 'apart' || (kind === 'keeper' && h.transport === 'dial') ? { apart: true } : {}), ", '', 'sameagent'), 'sameagent').HostManager;
  const rSame = await look(OTHER, {}, SAME, (out) => out.split('\n').reverse().join('\n')); ok(!rSame.all.some((x) => x.apart) && rSame.all.length === 2, 'RED (whose agent it is dropped on the way, a copy): a run nobody can go into from here is offered as any other', rSame);
  const rUntold = await look(CONV, {}, UNTOLD), rHalf = await look(NOBODY, { terminals: '' }, UNASKED, (out) => out.replace(/^VS-HOLD-FIND END$/m, ''));
  ok(rUntold.all.map(one).every((x) => x.endsWith(',?')) && rHalf === null, 'RED, each a copy: the record\'s word dropped on the way, nobody knows whose login any of them is on; half an answer taken for a whole one says «nothing there»', { rUntold, rHalf });
}

for (const k of kids) k.kill('SIGKILL');
report();
