#!/usr/bin/env node
// WHAT THE HUB DOES BY ITSELF ON A MACHINE REACHED BY SSH ASKS THAT MACHINE'S HUB AUTOMATION LIST FIRST (row B-0577, 主开发 r17552 / r17557; lane bl-ci) — FAST.
//   ① THE CENSUS (scripts/ssh-starts-census.mjs): every ssh start of the hub has its word, each of the hub's own acts its ask in front of it, the two exceptions named; red copies
//   ② THE DEVICE AGENT: laid, started or updated only where the list lets it or a person presses; one that runs is gone to as it is; a no is said by its name and at once; a press
//      never meets the no of a connect that is held, nor waits for it
//   ③ AT ALWAYS, AND WITH NO CHOICE ON A COMPUTER OF ONE'S OWN, THE SAME COMMANDS GO OUT, byte for byte, as with nobody to ask: for each act, a person's press at Never too
//   ④ TEN MACHINES AT «ASK ME»: how many notices a start of the hub files, and how many more its later tries
//   ⑤ THE MOVE to a link of its own: a no is no attempt (the six hours do not count for it), and one question a machine at a time
//   ⑥ A START: without tools and said so, refused by its name where a key has to go there; the sweep; the older keeper
//   ⑦ the two exceptions never ask; what the row, the window and the usage say of a no
//   ⑧ the ways to the agent, run by sh in scratch homes: the look changes nothing, the way to one that runs starts none
//   ⑩ AT THE EDGES: every line that asks for a way to an agent says in whose name (the census of ①); what is read before a press goes in its name; a door opens a machine for a press alone; a no
//      has a word of its own on the card, the chip and the reply; an Allow once is not spent by a notice; a list that cannot be read is nobody's no
//   ⑨ WHOSE PRESS OPENS A WAY: a person's forward, app, start or message may have the agent started there; a forward put up again, a file a page asks for, a message of an agent may not
import { scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import cp from 'node:child_process';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import * as CENSUS from './ssh-starts-census.mjs';
import * as W from './held-login-world.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
process.setMaxListeners(200);   // a For-you store a world (each hooks the process's end)
const TMP = scratchDir('ssh-hub-acts');
const ASK = require('../src/server/hub-act-ask.js'), P = require('../src/hub-act-policy.js'), E = require('../src/exit-reach.js'), RS = require('../src/remote-shell.js'), RC = require('../src/remote-command.js'), LINE = require('../src/spawn/line.js');
const { HostManager } = require('../src/hosts.js'), { DeviceManager } = require('../src/agentd/client.js'), { MachineMounts } = require('../src/machine-mounts.js'), { UserTodoManager } = require('../src/user-todos.js'), SIG = require('../src/agentd-signature.js');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = (v) => JSON.stringify(v), tick = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const HUMAN = 'human:0123456789ab', codeOf = (p) => p.then(() => 'done', (e) => (e && e.code) || `error: ${e && e.message}`);

console.log('— ① the census');
{
  const rows = JSON.parse(read('scripts/fixtures/remote-command-census.json')).rows, found = CENSUS.judge(rows, read), sites = CENSUS.sitesOf(rows), n = (w) => sites.filter((s) => s.word === w).length;
  ok(found.length === 0, `every ssh start has its word (${sites.length} lines: ${Object.keys(CENSUS.WORDS).map((w) => `${w} ${n(w)}`).join(', ')}), each of the hub's own acts its ask in front of it`, found.slice(0, 6));
  ok(CENSUS.APART.length === 2 && CENSUS.LAW.length === 7, 'the exceptions are two, the hub\'s own acts seven kinds');
  const srv = read('server.js');
  ok(!/\bsshArgs\(|\._ssh\(|_hostShell\(/.test(srv), 'server.js holds no ssh start of its own (the census reads src/)');
  const bare = rows.map((r, i) => (i ? r : { ...r, asks: undefined }));
  ok(CENSUS.judge(bare, read).some((x) => x.startsWith('no word of its own')), 'RED: a start without a word');
  const asLook = rows.map((r) => (r.asks === 'apart' ? { ...r, asks: 'list' } : r));
  ok(CENSUS.judge(asLook, read).some((x) => x.startsWith('list: no act names it')), 'RED: an act no law names');
  const change = rows.map((r) => (r.file === 'src/ws-create.js' && r.at.includes('mkdir -p') ? { ...r, asks: 'read' } : r));
  ok(CENSUS.judge(change, read).some((x) => x.startsWith('called a look')), 'RED: a line that makes a folder, called a look');
  const dead = CENSUS.LAW.flatMap((a) => a.asks.map(([file, ask]) => [a.act, file, ask])).filter(([act, file, ask]) => !CENSUS.judge(rows, (f) => (f === file ? read(f).split(ask).join('') : read(f))).some((x) => x.startsWith(`«${act}»`)));
  ok(dead.length === 0, `RED: each of the ${CENSUS.LAW.reduce((s, a) => s + a.asks.length, 0)} asks taken out of a copy is missed by name`, dead);
  const ensure = ['src/hosts.js', 'src/spawn/ssh.js'].map((f) => read(f).split('\n').filter((l) => /\bensureAgentdOnHost\(/.test(l) && !/^\s*(?:\*|\/\/)/.test(l)));
  ok(ensure.every((l) => l.length === 1 && /agentWay\(/.test(l[0])), 'the agent is laid from two places, each through the one way that asks', ensure.map((l) => l.length));
  // …and who asks for each way to an agent
  const walk = (d) => fs.readdirSync(path.join(REPO, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (`${d}/${e.name}` === 'src/lib' ? [] : walk(`${d}/${e.name}`)) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : [])), kept = new Map(), text = (f) => { if (!kept.has(f)) kept.set(f, read(f)); return kept.get(f); };
  const files = [...walk('src'), 'server.js'], wrong = CENSUS.judgeConnects(files, text), ways = CENSUS.connectsOf(files, text), named = ways.filter((s) => s.named).length;
  ok(wrong.length === 0 && ways.length > 100 && named > 60, `every line that asks for a way to an agent says who asks (${ways.length} lines, ${named} hand a name on), and every door of the desktop's routes opens a machine or is listed as one that does not`, wrong.slice(0, 6));
  const RT = 'src/routes/browser.js', DR = 'src/routes/desktop-apps.js', own = files.filter((f) => ways.some((s) => s.file === f)), copy = (file, from, to) => { const t = text(file); if (t.split(from).length !== 2) throw new Error(`not found once in ${file}: ${from}`); const made = t.replace(from, to); return CENSUS.judgeConnects(own, (f) => (f === file ? made : text(f))); };
  const REDS = [['a press that is not handed on', copy(RT, 'await k.quitHuman(key, { act: pressOfReq(req) })', 'await k.quitHuman(key)'), 'nobody is named'], ['a door with no word', copy(DR, "'POST /apps/:id/pin', ", ''), 'in neither list'], ['a door taken out of those that open', copy(DR, "'GET /install-plan', ", ''), 'its door opens nothing'],
    ['a new way in nobody\'s name', copy('src/ctx-sync.js', 'async function syncGroupCtxOverDevice(', 'async function other(hosts) { return hosts.deviceBounded(1); }\nasync function syncGroupCtxOverDevice('), 'nobody is named'], ['a way that a press is said to have opened, and nothing opens it', copy('src/server/browser-access.js', 'if (by && forwards.has(key)) await openFor(hostId, by);', ''), 'nothing stands for its word'], ['a row whose line is gone', copy('src/remote-fs.js', 'this.hosts.deviceBounded(id, 5000)', 'null'), 'a row without its line']];
  ok(REDS.every(([, got, word]) => got.some((x) => x.includes(word))), `RED: ${REDS.map(([n]) => n).join(', ')}`, REDS.map(([n, got]) => [n, got.slice(0, 2)]));
}

// ── the world: the real machines' store, the real asker, the real For-you store; `ssh` is a program of the suite that writes down what it is given (its standard input where
// the command there reads one: a caller that sends none leaves it open, as the real one does not mind) ──
const BIN = path.join(TMP, 'bin'), LOG = path.join(TMP, 'log'), SAY = path.join(TMP, 'say'), PATH0 = process.env.PATH; fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'ssh'), `#!/bin/sh\nfor l; do :; done\nin=none; case $l in *'cat >'*) in=$(cat | cksum);; esac\n{ printf '%s\\n' "$@" | cksum; printf '%s\\n' "$in"; printf '%s' "$l" | tr '\\n' ' '; echo; } | tr '\\n' '\\t' >> '${LOG}'; echo >> '${LOG}'\ncase $l in *AGENT:runs*) cat '${SAY}' 2>/dev/null;; esac\nexit 0\n`, { mode: 0o755 });
process.env.PATH = `${BIN}:${PATH0}`;
const sent = () => { let t = ''; try { t = fs.readFileSync(LOG, 'utf8'); } catch { } fs.rmSync(LOG, { force: true }); return t.split('\n').filter(Boolean); };
const isLook = (l) => l.includes('AGENT:runs');
const VERSION = '9.9.9', SIGNED = path.join(TMP, 'signed', 'agentd.js');   // a bundle of that version with its release record beside it: what a hub would push to an older agent
fs.mkdirSync(path.dirname(SIGNED)); fs.writeFileSync(SIGNED, `module.exports = { VERSION: "${VERSION}" };\n`);
fs.writeFileSync(SIGNED.replace(/\.js$/, '') + '.manifest.json', JSON.stringify(SIG.sign(SIG.generateKeyPair({ crypto }).privateKeyPem, fs.readFileSync(SIGNED), VERSION, { crypto })));
/** the device agent's link, stood in for at its connect: which way in it took; `linkVersion` = the version of the agent that answers */
let linkVersion = VERSION, linkOpens = null;
const REAL = { connect: DeviceManager.prototype.connect, status: DeviceManager.prototype.status, isLinked: DeviceManager.prototype.isLinked };   // for the one part that runs the link itself
DeviceManager.prototype.connect = async function () { this._way = this._transport.remoteCmd; if (linkOpens) await linkOpens(this); this._up = { daemonVersion: linkVersion, capabilities: [] }; this._conn = { info: this._up }; if (linkVersion === VERSION) this._onVersionMatch?.(linkVersion); return { info: this._up }; };
DeviceManager.prototype.status = function () { return { connected: !!this._up, info: this._up || null }; };
DeviceManager.prototype.isLinked = function () { return !!this._up; };
for (const w of ['watchDiscovery', 'watchSessionEvents', 'watchUsageEvents']) DeviceManager.prototype[w] = async () => { };
let wn = 0;
/** `mode` = the choice on each machine (null: none picked) · `kind` = the VibeSpace it is on · `asker: false` = nobody to ask, the release's road */
function world({ mode = null, kind = 'cluster', n = 1, asker = true, there = 'none', keeper = false, bundle = '/nowhere' } = {}) {
  const dir = path.join(TMP, `w${++wn}`); fs.mkdirSync(dir, { recursive: true });
  const hosts = new HostManager({ dataDir: dir }), laid = [], clock = { t: Date.now() };
  const ids = Array.from({ length: n }, (_, i) => hosts.add({ name: `far ${i + 1}`, user: 'u', host: `far${i + 1}.invalid` }));
  const pick = (id, m) => hosts.setExitAccess(id, E.storedExit(E.patchVerdict(E.exitAccessOf(hosts.get(id)), { hub: { mode: m } }).access));
  if (mode) for (const id of ids) pick(id, mode);
  const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: () => clock.t }), timers = [];
  const acts = ASK.create({ hosts, userTodos, instanceKind: kind, settingOf: () => 'auto', now: () => clock.t, timers: { set: (fn) => { const h = { fn, live: true }; timers.push(h); return h; }, clear: (h) => { if (h) h.live = false; } } });
  if (asker) hosts.hubActs = acts;
  hosts.agentdDeps = { ensureAgentdOnHost: async (id) => { laid.push(id); }, agentdHostToken: () => ['t', 'k'].join('-'), bundlePath: bundle, version: VERSION };
  fs.writeFileSync(SAY, there === 'silent' ? '' : `AGENT:${there}\n${keeper ? 'KEEPER:lies\n' : ''}`); sent();
  const notices = () => (userTodos.snapshot().open || []).filter((i) => i.action && String(i.action.type).startsWith('hub-act'));
  const told = []; hosts.onHubHeld = (id) => { told.push(id); };
  const fire = () => { for (const h of timers.splice(0)) if (h.live) { h.live = false; h.fn(); } };
  return { dir, hosts, ids, id: ids[0], laid, clock, acts, pick, notices, fire, told, held: (id = ids[0]) => ASK.heldThere(hosts, id), reach: () => { const dm = hosts._devices && hosts._devices.get(ids[0]); return dm ? dm._way === RS.AGENT_REACH : null; } };
}

console.log('— ② the device agent of a machine reached by SSH');
{
  const cells = [], want = [];
  for (const [mode, kind, goes] of [['everyone', 'cluster', true], [null, 'local', true], [null, 'cluster', false], ['ask', 'local', false], ['nobody', 'local', false]]) for (const there of ['none', 'lies', 'runs']) for (const by of [undefined, HUMAN]) {
    const w = world({ mode, kind, there }), code = await codeOf(w.hosts.device(w.id, by ? { by } : {})), looks = sent();
    const got = { code, laid: w.laid.length, looks: looks.length, reach: w.reach(), notices: w.notices().length }, let_ = goes || !!by;
    const must = let_ ? { code: 'done', laid: 1, looks: 0, reach: false, notices: 0 } : there === 'runs' ? { code: 'done', laid: 0, looks: 1, reach: true, notices: 0 } : { code: mode === 'nobody' ? 'hub_act_denied' : 'ask_standing', laid: 0, looks: 1, reach: null, notices: mode === 'nobody' ? 0 : 1 };
    cells.push(J(got) === J(must) && looks.every(isLook)); if (J(got) !== J(must)) want.push({ mode, kind, there, by: !!by, got, must });
  }
  ok(cells.length === 30 && cells.every((c) => c), 'thirty cells (Always, none on one\'s own, none on a cluster\'s, Ask, Never × none there, one lies there, one runs × the hub, a person): laid and started only where the list lets it or a person asked; else one look, an agent that runs is gone to as it is, and with none there the no by its name, nothing sent', want.slice(0, 3));
}
{
  const w = world({ mode: 'ask', there: 'none' }), t0 = w.clock.t, codes = [];
  for (let i = 0; i < 5; i++) { codes.push(await codeOf(w.hosts.device(w.id))); w.clock.t += 1000; }
  const looks = sent().length, c = w.notices();
  ok(codes.every((x) => x === 'ask_standing') && looks === 1 && c.length === 1 && c[0].kind === 'notice' && c[0].text === 'The device agent on far 1 waits to be installed, started or updated — its Hub automation asks first', 'at «Ask me» a connect is refused at once, never held for an answer; five connects leave ONE notice and one look (a machine seen without an agent is not looked at again for a minute)', { codes, looks, c: c.map((x) => x.text), dt: w.clock.t - t0 });
  const said = await w.hosts.device(w.id).catch((e) => e);
  ok(/device agent/.test(said.message) && /Hub automation/.test(said.message) && !/not responding|flapping|unreachable/.test(said.message), 'the refusal says what is held and by what, never a dead link', said.message);
  ok(J(w.held()) === J(['agent']) && w.told.length === 1, 'the machine\'s row says it (hubHeld), and is drawn again for it once, not at every connect', { held: w.held(), told: w.told.length });
  w.pick(w.id, 'everyone'); w.acts.onPolicyChanged(w.id);
  const again = await codeOf(w.hosts.device(w.id));
  ok(again === 'done' && w.laid.length === 1 && w.held() === null && w.notices().length === 0, 'set to Always, the next connect lays it, the row and the notice are quiet', { again, laid: w.laid.length, held: w.held(), left: w.notices().length });
}
{
  // a press beside a held connect: the hub's own look is still out when the person presses
  const w = world({ mode: 'ask', there: 'none' }), ssh = w.hosts._ssh; let go = null;
  w.hosts._ssh = (...a) => new Promise((r) => { go = () => r(ssh.apply(w.hosts, a)); });
  const own = codeOf(w.hosts.device(w.id)); await tick();
  const pressed = await codeOf(w.hosts.device(w.id, { by: HUMAN })), first = w.laid.length;
  go(); const hub = await own;
  ok(pressed === 'done' && first === 1 && hub === 'ask_standing' && w.reach() === false, 'a press that comes while the hub\'s own connect is held is no part of it: it lays the agent and is through before the held one has its no', { pressed, first, hub });
  // …and a held one that ends well after it leaves the pressed link in place
  const v = world({ mode: 'ask', there: 'runs' }); let open = null; const vssh = v.hosts._ssh;
  v.hosts._ssh = (...a) => new Promise((r) => { open = () => r(vssh.apply(v.hosts, a)); });
  const held = v.hosts.device(v.id); await tick(); const mine = await v.hosts.device(v.id, { by: HUMAN }); open(); const theirs = await held;
  ok(theirs === mine && v.hosts._devices.get(v.id) === mine, 'both come home: one link stands, the pressed one');
}
{
  // a link that only goes to the agent that runs, at a later connect of its own: none there any more is the list's no
  const w = world({ mode: 'ask', there: 'runs' }); const dm = await w.hosts.device(w.id), t = dm._transport;
  const e = t.endSays && t.endSays({ exit: RS.AGENT_NONE }), other = t.endSays && t.endSays({ exit: 255 }), old = t.endSays && t.endSays({ error: Object.assign(new Error('x'), { code: 'proto_mismatch' }) });
  ok(!!e && e.code === 'ask_standing' && other === null && !!old && old.code === 'ask_standing', 'a way in that starts nothing: ended with no agent there, or with one that speaks no language of this hub, it is the list\'s no; a link that broke is a link that broke', [e && e.code, other, old && old.code]);
  await tick(); w.fire(); await tick(); const card = w.notices();   // a second word on a notice that stands is written a moment later
  ok(/^no device agent runs there now, /.test(e.message) && /^the device agent there does not take this VibeSpace any more /.test(old.message) && card.length === 1 && J(card[0].i18n).includes(J(P.SAYS.layAgent)), 'the two are told apart in words, and the notice names what would be done, by its key', [e.message, old.message, card.map((x) => x.detail)]);
  w.pick(w.id, 'everyone'); w.acts.onPolicyChanged(w.id);
  ok(t.remoteCmd === RS.AGENT_STDIO && t.endSays === null, 'let through meanwhile, its next connect starts the agent as ever');
  const s = world({ mode: 'ask', there: 'silent' }), quiet = await codeOf(s.hosts.device(s.id));
  ok(quiet.startsWith('error: the look at the device agent') && s.laid.length === 0 && s.notices().length === 0, 'a look that said nothing is no answer: nothing is laid, nobody is asked, and it is said as that', quiet);
}

console.log('— ③ the same commands as ever where the list lets it');
const SCANNER = path.join(REPO, 'data', 'bin', 'vibespace-usage-scan');
/** what goes out for one act, in each of the worlds → { name: [lines] } */
const ACTS = {
  'the usage records': (w, by) => w.hosts.harvestUsage(w.id, { force: true, scannerPath: SCANNER, ...(by ? { by } : {}) }),
  'a mounted folder': (w, by) => new MachineMounts({ dataDir: w.dir, hosts: w.hosts })._run(w.id, 'sh', ['-c', 'echo "$HOME"'], by ? { by } : {}),
  'an account\'s folder': (w, by) => w.hosts.renameHostSubDir(w.id, 'sub-aaaa', 'sub-bbbb', by ? { by } : {}),
};
for (const [what, act] of Object.entries(ACTS)) {
  const run = async (o, by) => { const w = world({ ...o, there: 'none' }); const p = codeOf(act(w, by)); await tick(); w.fire(); return { code: await p, lines: sent(), notices: w.notices().length, line: w.notices().map((x) => x.text)[0] || null }; };
  const free = await run({ asker: false }), same = [await run({ mode: 'everyone' }), await run({ kind: 'local' }), await run({ mode: 'nobody' }, HUMAN), await run({ mode: 'ask' }, HUMAN)];
  ok(free.code === 'done' && free.lines.length === 1 && same.every((s) => s.code === 'done' && s.notices === 0 && J(s.lines) === J(free.lines)), `${what}: at Always, with no choice on a computer of one's own, and at a person's press at Never and at Ask, the one command that goes out is byte for byte the one with nobody to ask`, { free: free.code, n: free.lines.length, same: same.map((s) => [s.code, s.lines.length, J(s.lines) === J(free.lines)]) });
  const no = await run({ mode: 'nobody' }), wait = await run({ mode: 'ask' }), cluster = await run({});
  ok(no.code === 'hub_act_denied' && no.lines.length === 0 && no.notices === 0 && [wait, cluster].every((x) => ['ask_expired', 'ask_standing'].includes(x.code) && x.lines.length === 0 && x.notices === 1), `…at Never and at Ask nothing goes out: ${wait.line}`, { no: [no.code, no.lines.length], wait: [wait.code, wait.lines.length, wait.notices], cluster: [cluster.code, cluster.lines.length, cluster.notices] });
}

console.log('— ④ ten machines at «Ask me»');
/** an act the hub waits for: nobody answers, so each question that is up runs out */
const unanswered = async (w, p) => { let over = false; const said = codeOf(p).finally(() => { over = true; }); while (!over) { await tick(); w.fire(); } return said; };
/** what a hub does by itself there after its start: a connect, again and again, and the looks at its usage; `onUp` = what follows a connect that came home */
async function hubLives(w, { rounds = 3, onUp = null } = {}) {
  w.hosts.dataPlaneOn = () => true;
  for (let i = 0; i < rounds; i++) {
    for (const id of w.ids) { if (onUp) w.hosts.onSshConnected = onUp; if (i) w.hosts._devices?.delete(id); await unanswered(w, w.hosts.device(id)); await unanswered(w, w.hosts.harvestUsage(id, { force: true, scannerPath: SCANNER })); }
    await tick(); w.clock.t += 120e3;
  }
}
{
  const w = world({ mode: 'ask', n: 10, there: 'none' }); await hubLives(w);
  const c = w.notices(); sent();
  ok(c.length === 10 && new Set(c.map((x) => x.text)).size === 10 && c.every((x) => /^The device agent on far \d+ waits/.test(x.text)) && w.laid.length === 0, `none has an agent: ${c.length} notices, one a machine, after three rounds of connects and usage looks`, c.map((x) => x.text).slice(0, 4));
  ok(J(w.held()) === J(['agent', 'usage']), '…and the row says both: no agent is at work there, its usage is not recorded', w.held());
  const counted = c.map((x) => Number((/Refused (\d+) time/.exec(x.detail) || [])[1])); ok(counted.every((x) => x >= 2), 'the later tries are counted on it, never a new one', counted);
}

console.log('— ⑤ the move to a link of its own');
/** the real handler of server.js over stand-ins → the moves it made */
function mover(w, { url = 'https://hub.invalid' } = {}) {
  const s = read('server.js'), a = s.indexOf('  const gradTried = new Map();'), b = s.indexOf('  const discDirtyTimers = new Map();', a), moves = [], waits = [];
  if (a < 0 || b < 0) throw new Error('the handler of the move is not found in server.js');
  new Function('hosts', 'serverSetting', 'instanceUrl', 'graduateHostToDial', 'serverNotice', 'require', 'setTimeout', s.slice(a, b))(w.hosts, () => undefined, { operatorUrl: () => url }, async (h) => { moves.push(h.id); return { dialedIn: true }; }, () => { }, (m) => require(path.join(REPO, m)), (fn) => { waits.push(fn()); });
  return { moves, up: w.hosts.onSshConnected, settle: async () => { await tick(); await Promise.all(waits.splice(0)); } };
}
{
  const w = world({ mode: 'ask', there: 'runs' }), m = mover(w); await w.hosts.device(w.id); await tick(); w.fire(); await m.settle();
  const n1 = w.notices().map((x) => x.text); m.up(w.id); await tick(); w.fire(); await m.settle();
  ok(m.moves.length === 0 && n1.length === 1 && n1[0] === 'far 1 stays on SSH: VibeSpace wants to give it a link of its own, and its Hub automation asks first' && w.notices().length === 1 && J(w.held()) === J(['move']), 'at Ask nothing is moved, one notice stands after a second connect, and the row says that it stays on SSH', { moves: m.moves.length, n1, held: w.held() });
  w.pick(w.id, 'everyone'); w.acts.onPolicyChanged(w.id); m.up(w.id); await m.settle(); m.up(w.id); await m.settle();
  ok(m.moves.length === 1, 'set to Always, the very next connect moves it: the no was no attempt, and the six hours count from the move alone', m.moves.length);
  // a person moved it meanwhile, or nothing would move it any more: neither the row nor the notice goes on about it
  const p = world({ mode: 'ask', there: 'runs' }), g = mover(p); await p.hosts.device(p.id); await tick(); p.fire(); await g.settle(); const was = J(p.held()), off = p.hosts.movesByItself; p.hosts.movesByItself = () => false; const none = p.held(); p.hosts.movesByItself = off;
  ASK.moved(p.hosts, p.id);
  ok(was === J(['move']) && none === null && p.held() === null && p.notices().length === 0, 'moved by a person, its notice is gone and the row is quiet; and with no address to move to the row says nothing of a move', { was, none, held: p.held(), left: p.notices().length });
  const wiring = read('src/server/mounts-plugins-wiring.js'), at = wiring.indexOf('attempt.finish();'), next = wiring.indexOf("require('./hub-act-ask.js').moved(hosts, h.id);"); ok(at > 0 && next > at && next - at < 200, 'the one road of every move tells it, right after its attempt has ended');
  const a = world({ kind: 'local', there: 'runs' }), f = mover(a); await a.hosts.device(a.id); await f.settle();
  ok(f.moves.length === 1 && a.notices().length === 0, 'with no choice on a computer of one\'s own it moves as ever');
}
{
  const w = world({ mode: 'ask', n: 10, there: 'runs' }), m = mover(w); await hubLives(w, { onUp: m.up }); await m.settle(); w.fire(); await m.settle();
  const twice = (l, first) => l.length === 20 && new Set(l.map((x) => x.text)).size === 20 && w.ids.every((_, i) => { const own = l.filter((x) => new RegExp(`\\bfar ${i + 1}\\b`).test(x.text)); return own.length === 2 && own.some((x) => /^Usage of/.test(x.text)) && own.some((x) => first.test(x.text)); });
  const c = w.notices(); sent(); ok(J(w.held()) === J(['usage', 'move']), 'the row says both', w.held());
  ok(twice(c, /stays on SSH/) && m.moves.length === 0, `ten whose agent runs and is this hub's, with an address to move to: ${c.length} notices, two a machine and no third: its usage records, asked there before this unit too, and the move`, c.map((x) => x.text).slice(0, 4));
  // an older agent runs there, and this hub has the signed one: its update is asked over its link (src/agentd/client.js _askUpgrade), and the move waits behind that question
  const v = world({ mode: 'ask', n: 10, there: 'runs', bundle: SIGNED }), n = mover(v); linkVersion = '9.9.8';
  linkOpens = async (dm) => { dm._mayPush('9.9.8', VERSION);   /* as its hello looks at what this hub would send */ dm._actGate.check({ op: 'upgrade', version: VERSION, from: '9.9.8', by: P.BY_AGENT }).catch(() => { }); };
  await hubLives(v, { onUp: n.up }); await n.settle(); v.fire(); await n.settle(); sent();
  const d = v.notices();
  ok(twice(d, /^The device agent on/) && n.moves.length === 0 && J(v.held()) === J(['agent-old', 'usage']), `ten with an older agent and an address to move to: ${d.length} notices, two a machine: its usage records and the update; the move is asked once that is answered`, d.map((x) => x.text).slice(0, 4));
  // …and that word is said of an update that this list ALONE keeps back: with no newer agent to send, or one that is not the signed release, nothing waits for an answer, and the move is not held for it
  const plain = async (bundle) => { const x = world({ mode: 'ask', there: 'runs', bundle }), k = mover(x); await x.hosts.device(x.id); await tick(); x.fire(); await k.settle(); return [x.held(), x.notices().map((i) => /stays on SSH/.test(i.text)).join()]; };
  const loose = path.join(TMP, 'loose.js'); fs.copyFileSync(SIGNED, loose); linkOpens = null; const nothing = await plain('/nowhere'), unsigned = await plain(loose); linkVersion = VERSION; sent();
  ok(J([nothing, unsigned]) === J([[['move'], 'true'], [['move'], 'true']]), 'an older agent this hub has no signed update for: nothing is said to be held but the move, and the move is asked', { nothing, unsigned });
}

console.log('— ⑥ a conversation that starts there');
/** a start on its way: whatever it asks meanwhile runs out unanswered, and it is waited for as long as it takes, no longer */
const started = async (w, p) => { let end = null; p.then((r) => { end = { r }; }, (e) => { end = { e }; }); while (!end) { await new Promise((r) => setTimeout(r, 2)); w.fire(); } if (end.e) throw end.e; return end.r; };
{
  const acct = W.claudeAcct(), LAY = 'umask 077; mkdir -p "$HOME/.vibespace/bin"', laysTools = (r) => r.calls.some((c) => c.script !== null && c.script.startsWith(LAY)), out = (r) => (J(r.calls.map((c) => [c.prog, c.args])) + J(r.args)).replace(/vs-tok-\w+/g, 'vs-tok-');   // the scratch folder a start packs its token in has a name of its own each time; the port it picks by chance is the same one in each (below)
  const apart = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i === a.length && i === b.length ? null : [a.slice(Math.max(0, i - 60), i + 60), b.slice(Math.max(0, i - 60), i + 60)]; };   // where two of them first differ
  const go = async (mode, o = {}, kind = 'cluster') => { const w = mode === undefined ? world({ asker: false }) : world({ mode, kind }), chance = Math.random; Math.random = () => 0.5; const p = W.start(acct, W.machine(), { hostId: w.id, integration: true, nobody: true, extra: { hubActs: w.hosts.hubActs || null }, ...o }); let r; try { r = await started(w, p); } finally { Math.random = chance; } r.notices = w.notices(); return r; };
  for (const mode of ['terminal', 'chat']) {
    const free = await go(undefined, { mode, headless: true }), always = await go('everyone', { mode, headless: true }), own = await go(null, { mode, headless: true }, 'local'), press = await go('nobody', { mode }), pressFree = await go(undefined, { mode });
    ok(free.started && laysTools(free) && !free.warned && [always, own].every((r) => r.started && !r.warned && out(r) === out(free)) && press.started && !press.warned && out(press) === out(pressFree), `${mode}: a start nobody pressed at Always and with no choice on one's own, and a person's at Never, send byte for byte what they sent with nobody to ask`, [...[free, always, own, press].map((r) => [r.started, laysTools(r), r.warned, r.calls.length, r.refused && r.refused.message]), apart(out(free), out(always)), apart(out(free), out(own)), apart(out(pressFree), out(press))]);
    const no = await go('nobody', { mode, headless: true }), ask = await go('ask', { mode, headless: true });
    ok([no, ask].every((r) => r.started && !laysTools(r) && r.calls.length === 0 && r.warned === LINE.toolsNotLet('the box')) && no.notice === LINE.TOOLS_NOT_THERE && ask.notices.length === 1, `${mode}: at Never and at Ask the conversation starts, nothing is laid there, and its window says why it has no VibeSpace tools`, [no, ask].map((r) => [r.started, r.calls.length, r.warned, r.notice, r.refused && r.refused.message, r.notices.length]));
    const key = await go('nobody', { mode, headless: true, nobody: false }), keyPress = await go('nobody', { mode, nobody: false }), keyFree = await go(undefined, { mode, nobody: false });
    ok(!key.started && !!key.refused && key.refused.code === 'hub_act_denied' && !key.sentLogin && key.calls.length === 0 && keyPress.started && keyPress.sentLogin && out(keyPress) === out(keyFree), `${mode}: with an account whose sign-in would have to go there it is refused by its name and nothing is sent; a person's press sends it as ever`, [key.refused && key.refused.message, key.calls.length, keyPress.started, keyPress.sentLogin, apart(out(keyFree), out(keyPress))]);
  }
  const words = (await go('ask', { mode: 'chat', headless: true })).notices[0], tr = await Promise.all(['zh', 'ja'].map((l) => import(`../src/lib/i18n-${l}.js`).then((m) => m.default)));
  ok(J(words.i18n).includes(J({ key: P.SAYS.tools })) && Object.values(P.SAYS).length === 7 && Object.values(P.SAYS).every((k) => words && tr.every((d) => typeof d[k] === 'string' && d[k] !== k)), 'what waits is named on the notice by a key that Chinese and Japanese have, each of the seven', { i18n: words.i18n, missing: Object.values(P.SAYS).filter((k) => !tr.every((d) => d[k])) });
  const resume = { data: { resume: true, resumeId: 'c0ffee00-0000-4000-8000-000000000001' }, integration: false };
  const swept = await go('everyone', { ...resume, mode: 'chat', headless: true }), kept = await go('nobody', { ...resume, mode: 'chat', headless: true }), both = await go('nobody', { ...resume, integration: true, mode: 'chat', headless: true });
  ok(swept.swept >= 1 && !swept.warned && kept.started && kept.calls.length === 0 && /its Hub automation did not let VibeSpace look/.test(kept.warned || ''), 'a resume nobody pressed: at Always the sweep goes, at Never it does not, nothing is ended there, the conversation starts and its window says that nobody could look', [swept.swept, swept.calls.length, kept.started, kept.calls.length, kept.warned]);
  ok(/did not let VibeSpace look/.test(both.warned || '') && /has no VibeSpace tools/.test(both.warned || ''), '…and where its tools were held back too, both are said', both.warned);
}
{
  // the agent's own road of a chat: laid nowhere, one that runs taken, the keeper where that lies, else the no by its name
  const acct = W.claudeAcct(), laid = [], agentd = { ensureAgentdOnHost: async (id) => { laid.push(id); }, agentdDir: TMP, attachBundle: '/n/attach.js', lockedWhy: () => null };
  const go = async (there, keeper, mode, o = {}, look = async () => `AGENT:${there}\n${keeper ? 'KEEPER:lies\n' : ''}`) => { const w = world({ mode, there, keeper }); laid.length = 0; const p = W.start(acct, W.machine(), { hostId: w.id, mode: 'chat', nobody: true, headless: true, agentd, extra: { hubActs: w.hosts.hubActs, dataPlaneOn: () => true, _ssh: look }, ...o }); const r = await started(w, p); return { started: r.started, pressAt: r.pressAt, laid: laid.length, code: r.refused && r.refused.code, said: r.refused && r.refused.message, keeper: r.line.includes('remote-keeper'), attach: J(r.args).includes('attach.js') }; };
  const runs = await go('runs', false, 'nobody'), lies = await go('lies', true, 'nobody'), none = await go('none', false, 'nobody'), always = await go('none', false, 'everyone'), press = await go('none', false, 'nobody', { headless: false });
  ok(always.started && always.laid === 1 && press.started && press.laid === 1, 'the agent is laid for a start at Always and for a person\'s', { always, press });
  ok(press.pressAt > Date.now() - 60e3 && always.pressAt === 0, '…and a person\'s start is noted as a press for its own way in, one nobody pressed is not', { press: press.pressAt, always: always.pressAt });
  const mute = await go('none', false, 'nobody', {}, async () => { throw new Error('ssh: connect to host box port 22: Connection timed out'); });
  ok(!mute.started && mute.laid === 0 && /^Not started on the box: .*Connection timed out/.test(mute.said || '') && !/Hub automation/.test(mute.said || '') && mute.code === undefined, 'a machine that does not answer is told as that, not as its list\'s no', mute);
  ok(runs.started && runs.laid === 0 && runs.attach, 'at Never an agent that runs there carries the start', runs);
  ok(lies.started && lies.laid === 0 && lies.keeper, '…with none running, the older keeper that lies there does', lies);
  ok(!none.started && none.laid === 0 && none.code === 'hub_act_denied' && /^Not started on the box: /.test(none.said || ''), '…with neither, nothing starts, and that is said by its name', none);
}

console.log('— ⑦ the two exceptions, and what is said');
{
  const asked = [], spy = (w) => { const check = w.acts.check, verdict = w.acts.verdict; w.hosts.hubActs = { ...w.acts, check: (...a) => { asked.push(a[1].by); return check(...a); }, verdict }; };
  const w = world({ mode: 'nobody', there: 'none' }), looked = []; spy(w); w.hosts._ssh = async (_h, cmd) => { looked.push(cmd); return ''; };
  const c = await codeOf(w.hosts.fetchTranscript(w.id, 'claude', 'c0ffee00-0000-4000-8000-000000000002'));
  ok(asked.length === 0 && looked.length >= 1 && looked.every((x) => String(x).includes('c0ffee00-0000-4000-8000-000000000002')), 'the file of a conversation is looked for by ssh at Never, and nobody is asked', { asked, c, looked: looked.length });
  // …where the hub would go by an agent and none runs there: the way in is refused, and the file is looked for by ssh all the same
  const z = world({ mode: 'ask', there: 'none' }), went = []; z.hosts.dataPlaneOn = () => true; z.hosts._ssh = async (_h, cmd) => { went.push(String(cmd)); return String(cmd).includes('AGENT:runs') ? 'AGENT:none\n' : ''; }; const warn = console.warn; console.warn = () => { };
  await codeOf(z.hosts.fetchTranscript(z.id, 'claude', 'c0ffee00-0000-4000-8000-000000000004')); console.warn = warn; ok(went.filter((x) => x.includes('AGENT:runs')).length === 1 && went.some((x) => x.includes('c0ffee00-0000-4000-8000-000000000004')) && z.laid.length === 0, '…also where the hub goes by the agent and none runs there: none is laid, the file is looked for by ssh', { went: went.map((x) => x.slice(0, 80)), laid: z.laid.length });
  // …and over the link of an agent that runs there: the look for it goes as let; a paired machine's list is asked for it as before
  const over = async (transport) => { const x = world({ mode: 'nobody', there: 'runs' }), acts = []; x.hosts.dataPlaneOn = () => true; x.hosts._ssh = async () => ''; if (transport) { const get = x.hosts.get.bind(x.hosts); x.hosts.get = (id) => ({ ...get(id), transport }); } x.hosts.deviceBounded = async () => ({ runCmd: async (_c, _a, o) => { acts.push(o && o.consent === true); return { stdout: '', code: 0 }; } }); await codeOf(x.hosts.fetchTranscript(x.id, 'claude', 'c0ffee00-0000-4000-8000-000000000003')); return [...new Set(acts)].join() || 'none'; };
  const far = [await over(null), await over('dial')]; ok(J(far) === J(['true', 'false']), '…over an agent\'s link too: as let on a machine reached by SSH, asked for on a paired one', far);
  const CTX = require('../src/ctx-sync.js'), seen = [], dir = path.join(TMP, 'ctx'); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'a.md'), 'a');
  const dev = { fsStat: async () => { throw new Error('ENOENT: no such file or directory'); }, runCmd: async (_c, _a, o) => { seen.push(o.consent === true); return { stdout: '', code: 0 }; }, fsMkdir: async (_p, o) => { seen.push(o.consent === true); }, fsWrite: async (_p, _b, o) => { seen.push(o.consent === true); } };
  const sync = async (transport) => { seen.length = 0; await CTX.syncGroupCtx({ hosts: { deviceBounded: async () => dev }, host: { id: 'h1', transport }, group: { id: 'T-1', title: 'g', contextDir: dir }, remoteDir: '/r/ctx-remote' }); return seen.length > 1 ? [...new Set(seen)].join() : 'none'; };
  const ssh = await sync(undefined), dial = await sync('dial');
  ok(ssh === 'true' && dial === 'false' && !/askFirst/.test(read('src/ctx-sync.js')), 'the shared folders go to a machine reached by SSH whatever its list says, by the agent\'s link too; to a paired one they are asked for as before', { ssh, dial });
  ok(/client\.js BY_UPGRADE/.test(read('src/hub-act-policy.js')) && read('src/agentd/client.js').includes(`const BY_UPGRADE = '${P.BY_AGENT}'`) && P.consequenceOf(P.BY_AGENT, 'upgrade') === 'upgrade' && P.consequenceOf(P.BY_AGENT, 'upgrade', { ssh: true }) === 'agent', 'the agent is one subject, by ssh and over its link; a paired machine\'s notice speaks of the update alone');
  const u = world({ mode: 'ask', there: 'none' }); u.hosts.dataPlaneOn = () => true; const e = await u.hosts.harvestUsage(u.id, { force: true, scannerPath: SCANNER }).catch((x) => x), filed = u.notices().length, now = await codeOf(u.hosts.harvestUsage(u.id, { scannerPath: SCANNER, by: HUMAN }));
  ok(e.code === 'ask_standing' && filed === 1 && now === 'done' && u.laid.length === 1 && u.notices().length === 0, 'usage of a machine whose agent is held: the look ends with that refusal, by its name; a person\'s look right after it is not told to wait, and lays the agent, so its notice goes', { code: e.code, filed, left: u.notices().length, now, laid: u.laid.length });
  u.hosts._harvestLanded(u.id); ok(!(u.held() || []).includes('usage'), '…and once a look has landed the row says nothing of the usage any more', u.held());
  const dlg = read('src/lib/exit-access-dialog.js');
  ok(/d\.machine && d\.machine\.transport !== 'dial' \? el\('p', 'agents-note exit-access-hub-ssh'/.test(dlg) && /overSsh\.style\.display = hubMode === 'everyone' \? 'none' : ''/.test(dlg) && /hubTouched = true; hubDefault\.textContent = ''; syncOverSsh\(\);/.test(dlg), 'the sentence about the two stands in the dialog beside Never and Ask on a machine reached by SSH, and goes with the pick');
  const zh = read('src/lib/i18n-zh.js'); ok(zh.includes('任务组的共享文件夹仍在同步'), '…in Chinese as decided');
  const line = (/log\('(no device agent runs there now, [^']*(?:\\'[^']*)*)'\)/.exec(read('src/agentd/attach-cli.js')) || [])[1], held = (/AGENT_HELD = (\/[^\n]*?\/);/.exec(read('src/server/input-road.js')) || [])[1];
  ok(!!line && !!held && new RegExp(held.slice(1, -1)).test(line.replace(/\\'/g, "'")), 'what a conversation\'s way in says of it is what its status line knows it by', { line, held });
}

console.log('— ⑧ the ways to the agent, run');
{
  process.env.PATH = PATH0;
  const run = (home, cmd, input = '') => { const r = cp.spawnSync('sh', ['-c', cmd], { env: { HOME: home, PATH: PATH0 }, input, encoding: 'utf8', timeout: 20000 }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  const runAsync = (home, cmd, input) => new Promise((res) => { const c = cp.spawn('sh', ['-c', cmd], { env: { HOME: home, PATH: PATH0 }, stdio: ['pipe', 'pipe', 'ignore'] }); let out = ''; c.stdout.on('data', (b) => { out += b; if (out.includes('ping')) c.stdin.end(); }); c.on('close', (code) => res({ code, out })); c.stdin.on('error', () => { }); if (input) c.stdin.write(input); });
  const tree = (d) => { const o = []; const go = (x) => { for (const f of fs.readdirSync(x).sort()) { const p = path.join(x, f), st = fs.lstatSync(p); o.push([path.relative(d, p), st.mtimeMs, st.size]); if (st.isDirectory()) go(p); } }; go(d); return J(o); };
  const home = (n) => { const h = path.join(TMP, n); fs.mkdirSync(path.join(h, '.vibespace', 'agentd', 'state'), { recursive: true }); return h; };
  const LOOK = RC.remoteCommand(RS.AGENT_LOOK, [RS.AGENT_ASK]), look = (h) => { const was = tree(h), r = run(h, LOOK); return { ...RS.agentLookOf(r.out), same: tree(h) === was }; };
  const a = home('h-none'), b = home('h-lies'), c = home('h-r'), started = path.join(b, 'started');
  fs.mkdirSync(path.join(b, '.vibespace', 'agentd', 'current')); fs.writeFileSync(path.join(b, '.vibespace', 'agentd', 'current', 'agentd.js'), `require('fs').writeFileSync(${J(started)}, 'x')`);
  fs.mkdirSync(path.join(b, '.vibespace', 'bin')); fs.writeFileSync(path.join(b, '.vibespace', 'bin', 'vibespace-remote-keeper'), 'x');
  const sock = path.join(c, 'a.sock'), srv = net.createServer((s) => { s.on('error', () => { }); s.pipe(s); }); await new Promise((r) => srv.listen(sock, r)); fs.writeFileSync(path.join(c, '.vibespace', 'agentd', 'state', 'socket-path'), sock + '\n');
  const la = look(a), lb = look(b), lc = await (async () => { const was = tree(c), r = await runAsync(c, LOOK, ''); return { ...RS.agentLookOf(r.out), same: tree(c) === was }; })();
  ok(J(la) === J({ agent: 'none', keeper: false, same: true }) && J(lb) === J({ agent: 'lies', keeper: true, same: true }) && J(lc) === J({ agent: 'runs', keeper: false, same: true }), 'the look tells none, one that only lies there (and the older keeper), and one that answers, and changes nothing', { la, lb, lc });
  // a machine without a node: nothing can be asked there, so nothing of VibeSpace's runs there; it is said as that, never as a look without an answer
  const LOOKS = 'if [ -n "$VS_NODE" ] && ', REACHES = '[ -n "$VS_NODE" ] || exit ', bare = (t, x) => { if (t.split(x).length !== 2) throw new Error('the place where the look asks for a node is not found once'); return t.replace(x, 'VS_NODE=; ' + x); };
  const na = RS.agentLookOf(run(a, bare(LOOK, LOOKS)).out), nr = run(a, bare(RS.AGENT_REACH, REACHES)); ok(!!na && na.agent === 'none' && nr.code === RS.AGENT_NONE, 'a machine with no node: the look says «none», the way in ends as with none running', { na, nr: nr.code });
  // an agent that takes its place again a moment later (it was just updated): the way in waits for it, the look does not
  const d = home('h-late'), lateAt = path.join(d, 'a.sock'), late = net.createServer((s) => { s.on('error', () => { }); s.pipe(s); }); fs.writeFileSync(path.join(d, '.vibespace', 'agentd', 'state', 'socket-path'), lateAt + '\n');
  const nobody = Promise.all([runAsync(a, RS.AGENT_REACH, ''), runAsync(b, RS.AGENT_REACH, '')]);   // beside it: with none there each waits its three seconds
  const waits = runAsync(d, RS.AGENT_REACH, 'ping'); await new Promise((r) => setTimeout(r, 1200)); await new Promise((r) => late.listen(lateAt, r)); const back = await waits; late.close();
  ok(back.out.includes('ping'), 'an agent that listens again a second later is reached', back);
  const [ra, rb] = await nobody, rc = await runAsync(c, RS.AGENT_REACH, 'ping');
  ok(ra.code === RS.AGENT_NONE && rb.code === RS.AGENT_NONE && !fs.existsSync(started) && rc.out.includes('ping'), 'the way to one that runs carries what is said both ways, and with none running it ends with its own code and starts none', { ra, rb, rc });
  srv.close();
}

console.log('— ⑨ whose press opens a way there');
{
  const { PortForwardManager } = require('../src/port-forward.js'), { RemoteFs } = require('../src/remote-fs.js'), APPS = require('../src/routes/apps.js'), { createUserInputSender } = require('../src/server/user-input.js');
  // a forward: put up by a person in their name; the same one, kept with who made it, put up again by the hub in nobody's
  const dir = path.join(TMP, 'pf'), ways = [], hosts = { list: () => [], get: () => ({ id: 'h1' }), isLocal: () => false, deviceBounded: async (_h, _ms, o) => { ways.push((o && o.by) || null); throw new Error('not there'); } }; fs.mkdirSync(dir);
  const pf = new PortForwardManager({ hosts, dataDir: dir, plugins: {}, broadcast() { }, log() { } }); await codeOf(pf.forward('h1', 8080, { targetHost: '10.9.9.9', by: HUMAN })); const row = pf._state.forwards[0], press = ways.splice(0);
  await pf.onMachineLinked('h1'); const again = ways.splice(0); await codeOf(pf.publish(row.id, { by: HUMAN })); const pub = ways.splice(0);
  ok(row.by === HUMAN && J(press) === J([HUMAN]) && J(again) === J([null]) && J(pub) === J([HUMAN]), 'a forward is put up, and published, in the name of who presses; put up again by the hub itself, in nobody\'s, whoever it is kept with', { kept: row.by, press, again, pub });
  const rf = new RemoteFs({ get: () => ({ id: 'h1' }), dataPlaneOn: () => true, deviceBounded: async (_h, _ms, o) => { ways.push((o && o.by) || null); return null; } }); rf._by = HUMAN; await rf._dev('h1');
  ok(J(ways.splice(0)) === J([null]), 'files are asked for in nobody\'s name: a page asks for them by itself too');
  // an app: the machine a person's request names is opened first, in that person's name; an agent's, or a look the page makes by itself, opens none
  const opened = []; APPS.setup({ engine: { get: () => ({ host: 'h1' }) }, access: { openFor: async (h, by) => { opened.push([h, /^human:/.test(String(by))]); } } });
  const mw = APPS.router.stack.find((l) => !l.route && l.regexp.test('/api/apps/plan')).handle, asks = async (o) => { opened.length = 0; const own = { host: 'hub.example', 'sec-fetch-site': 'same-origin' }; await new Promise((r) => mw({ method: 'POST', path: '/plan', query: {}, body: {}, socket: {}, ...o, headers: { ...own, ...o.headers } }, {}, r)); return J(opened); };
  const got = [await asks({ body: { host: 'h1' } }), await asks({ method: 'GET', path: '/search', query: { host: 'h1' } }), await asks({ path: '/proposals/p1/approve' }), await asks({ body: { host: 'local' } }), await asks({ method: 'GET', path: '/', query: { host: 'h1' } }), await asks({ body: { host: 'h1' }, headers: { authorization: ['Bearer vsst', 'x'].join('_') } })], yes = J([['h1', true]]);
  ok(J(got) === J([yes, yes, yes, '[]', '[]', '[]']) && /access: desktopAccess/.test(read('server.js')), 'a plan, a search and an approval open that machine for the person; this computer, a list the page reads by itself and an agent\'s request open nothing', got);
  // a conversation's own way in: two minutes after its person's start or message it may have the agent started, else as the list says
  const goesLine = /agentGoesFor: (\(hostKey, s\) => .*?\)),   \/\/ row B-0577/.exec(read('src/server/mounts-plugins-wiring.js')), goes = (w, s) => new Function('require', 'hosts', 'return ' + goesLine[1])(() => ASK, w.hosts)(w.id, s), no = world({ mode: 'nobody' }), let_ = world({ mode: 'everyone' });
  const cells = [goes(no, {}), goes(no, { _agentPressAt: Date.now() }), goes(no, { _agentPressAt: Date.now() - 110e3 }), goes(no, { _agentPressAt: Date.now() - 130e3 }), goes(let_, {})]; ok(J(cells) === J([false, true, true, false, true]), 'a conversation\'s way in, at Never: nobody pressed no, just pressed yes, 110 s ago yes, 130 s ago no; at Always yes', cells);
  const stamp = async (s, origin) => { const ses = { mode: 'chat', backend: 'claude', pty: { write() { } }, _normalizer: null, ...s }, send = createUserInputSender({ activeSessions: new Map([['w', ses]]), adapterRegistry: { get: () => null }, BUFFERS_DIR: path.join(TMP, 'data', 'buffers'), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty: () => false, ptyQuietSince: () => null, log() { } }); let r = null; try { r = await send.send('w', 'x', origin ? { origin } : {}); } catch (e) { r = { threw: e.message }; } return [!!ses._agentPressAt, !!ses._userInputAt, !!ses._machineInputAt, r && (r.code || r.threw)]; };
  const marks = [await stamp({ _agentdSession: true, host: 'h1' }), await stamp({ _agentdSession: true, host: 'h1', _dialDeviceId: 'd1' }), await stamp({}), await stamp({ _agentdSession: true, host: 'h1' }, 'dispatch')].map((x) => x.slice(0, 3));
  ok(J(marks) === J([[true, true, false], [false, true, false], [false, true, false], [false, false, true]]), 'a person\'s message counts as a press for a conversation reached by SSH, not on a paired machine or here, and is never taken for a machine\'s; an agent\'s is no press', marks);
  // a kept port whose machine holds the way there back says so on its row, and no more once the way stands again
  let stop = null; const gate = { list: () => [], get: () => ({ id: 'h1' }), isLocal: () => false, deviceBounded: async () => { if (stop) throw stop; return { tcpForward: async () => ({ close() { } }) }; } }, pdir = path.join(TMP, 'pf2'); fs.mkdirSync(pdir);
  const pn = new PortForwardManager({ hosts: gate, dataDir: pdir, plugins: {}, broadcast() { }, log() { } }), says = () => pn.list()[0].notLet; pn._state.forwards.push({ id: 'pf-1', hostId: 'h1', remotePort: 8080, by: HUMAN });
  stop = Object.assign(new Error('held'), { code: 'hub_act_denied' }); await pn._healSweep(); const told = says(); stop = new Error('gone'); pn._healRetryAt.clear(); await pn._healSweep(); const gone = says(); stop = Object.assign(new Error('held'), { code: 'ask_standing' }); pn._healRetryAt.clear(); await pn._healSweep(); const wait = says(); stop = null; await pn.onMachineLinked('h1'); const back = says();
  // …the word is the last connection's: it goes too when that machine's SSH link stands (whoever opened it: server.js hears each), and it is asked of the list at each look, as the machine's own row is
  const mark = () => { pn._notLet.add('pf-1'); return says(); }, on1 = mark(); pn.wayStands('h2'); const other = says(); pn.wayStands('h1'); const stood = says(), on2 = mark(); gate.hubActs = { verdict: () => ({ verdict: 'allow' }) }; const lets = says(); gate.hubActs = { verdict: () => ({ verdict: 'deny' }) }; const holds = says(); await pn.unforward('pf-1').catch(() => { });
  ok(J([on1, other, stood, on2, lets, holds]) === J([true, true, false, true, false, true]) && /hosts\.onSshConnected = \(hostId\) => \{\n    try \{ portForwards\.wayStands\(hostId\); \} catch \{ \}/.test(read('server.js')), 'its word goes when that machine\'s SSH link stands, and when its list lets the way, before anybody uses the port', { on1, other, stood, on2, lets, holds });
  ok(J([told, gone, wait, back]) === J([true, false, true, false]), 'a kept port says that its machine\'s list holds it, at Never and at Ask; a machine that is gone, and a way that stands again, are not told as that', { told, gone, wait, back });
}

console.log('— ⑩ at the edges');
process.env.PATH = `${BIN}:${PATH0}`; sent();
{
  // the agent browser's road to a machine (what its keeper asks before and at a press: test-remote-profile-start)
  const BA = require('../src/server/browser-access.js');
  const w = world({ mode: 'nobody', there: 'none' }), ba = BA.create({ hosts: w.hosts, install: false, log: { log() { }, warn() { } } }), hub = await ba.call(w.id, 'status', {}).catch((e) => e), mid = w.laid.length; await ba.call(w.id, 'status', {}, { by: HUMAN }).catch(() => { });
  ok(hub.code === 'host_unavailable' && hub.unasked === true && mid === 0 && w.laid.length === 1, 'the agent browser: the hub\'s own ask is refused as one nobody pressed, by its mark (so a press that comes meanwhile asks for itself), a person\'s has the agent laid', { code: hub.code, unasked: hub.unasked, mid, laid: w.laid.length }); sent();
}
{
  // the desktop's doors: which open the machine, in whose name
  const DESK = require('../src/routes/desktop-apps.js'), opened = []; DESK.setup({ access: { openFor: async (h, by) => { opened.push(`${h} ${/^human:/.test(String(by))}`); } }, keeper: { get: (id) => (id === 'far1' ? { id, hostId: 'h2' } : id === 'near' ? { id, hostId: 'local' } : null) } });
  const mw = DESK.router.stack.find((l) => !l.route && l.regexp.test('/api/desktop/apps')).handle, own = { host: 'hub.example', 'sec-fetch-site': 'same-origin' };
  const asks = async (method, p, q = {}, headers = {}) => { opened.length = 0; await new Promise((r) => mw({ method, path: p, query: method === 'GET' ? q : {}, body: method === 'GET' ? {} : q, socket: {}, headers: { ...own, ...headers } }, {}, r)); return opened.join(); };
  const at = { host: 'h1' }, yes = [await asks('GET', '/apps', at), await asks('POST', '/apps', at), await asks('GET', '/open-with', at), await asks('GET', '/machine-desktop/stream/facts', { ...at, machine: '1' }), await asks('GET', '/install-plan/', at)], byId = [await asks('POST', '/apps/far1/relaunch'), await asks('POST', '/apps/far1/stop')];
  const none = [await asks('GET', '/open-with', { ...at, peek: '1' }), await asks('GET', '/apps', { ...at, records: '1' }), await asks('GET', '/machines', at), await asks('GET', '/machine-desktop/stream/facts', at), await asks('GET', '/machine-desktop/link', at), await asks('GET', '/machine-desktop/signins', at), await asks('GET', '/apps/far1'), await asks('POST', '/apps/near/relaunch'), await asks('POST', '/apps/unknown/stop'), await asks('POST', '/apps', { host: 'local' })];
  const itself = await asks('GET', '/apps', at, { 'x-vibespace-by-itself': '1' });
  ok(yes.every((x) => x === 'h1 true') && byId.every((x) => x === 'h2 true') && none.every((x) => x === '') && itself !== 'h1 true', 'a door that goes to the machine because somebody pressed it opens it in that person\'s name, one that names an app the machine of its record; a menu that is only drawn, the list of machines, this hub\'s own records and what an open window reads open nothing', { yes, byId, none, itself });
  const cell = async (mode, by, there = 'none') => { const w = world({ mode, there }); await w.hosts.openFor(w.id, by); const first = w.laid.length; await w.hosts.openFor(w.id, by); return [first, w.laid.length, w.notices().length].join(); };
  const cells = [await cell('nobody', HUMAN), await cell('ask', HUMAN), await cell('nobody', 'system:apps'), await cell('nobody', undefined), await cell('everyone', HUMAN)]; sent();
  ok(J(cells) === J(['1,1,0', '1,1,0', '0,0,0', '0,0,0', '0,0,0']), '…and what opens it: a person\'s press where the list holds the hub back, once; for nobody nothing; at Always nothing is opened ahead, the door\'s own connect is as ever', cells);
}
{
  // the link itself: the real connect, whose ssh ends as the way in does where no agent runs
  const w = world({ mode: 'ask', there: 'runs' }), ssh = path.join(BIN, 'ssh'), was = fs.readFileSync(ssh, 'utf8'), STOOD = Object.fromEntries(Object.keys(REAL).map((k) => [k, DeviceManager.prototype[k]])); Object.assign(DeviceManager.prototype, REAL); fs.writeFileSync(ssh, was.replace(/exit 0\n$/, `case $l in *AGENT:runs*) exit 0;; esac\nexit ${RS.AGENT_NONE}\n`));
  const e = await w.hosts.device(w.id).catch((x) => x); await tick(); const tries = sent().filter((l) => !isLook(l)).length; fs.writeFileSync(ssh, was); Object.assign(DeviceManager.prototype, STOOD);
  ok(e && e.code === 'ask_standing' && /^no device agent runs there now, /.test(e.message) && tries === 1 && w.notices().length === 1 && w.laid.length === 0, 'the real link: its ssh ends with no agent there, and the connect ends at once with the list\'s no, after one try', { code: e && e.code, said: e && e.message, tries, notices: w.notices().length });
}
{
  // a held conversation has a word of its own, everywhere it is drawn or judged
  const IR = require('../src/server/input-road.js'), { replyVerdict } = require('../src/inbox-reply.js'), LX = require('../src/local-index.js'), { liveDotState, LIVE_DOT_WHY } = await import('../src/lib/user-todos-layout.js');
  const line = '[agentd-attach] ' + (/log\('(no device agent runs there now, [^']*(?:\\'[^']*)*)'\)/.exec(read('src/agentd/attach-cli.js')) || [])[1].replace(/\\'/g, "'"), st = [IR.linkStateOf('reconnecting', line), IR.linkStateOf('reconnecting', 'ssh: connect to host box port 22: Connection timed out'), IR.linkStateOf('may-run', line), IR.linkStateOf('reconnecting', null)];
  const s = (state, age) => ({ _remoteState: { state, at: Date.now() - age } }), words = [IR.linkDownWord(s('agent-held', 1000)), IR.linkDownWord(s('agent-held', IR.LINK_WORD_MS + 1000)), IR.linkDownWord(s('reconnecting', 1000))];
  const item = { id: 'ut-1', sessionKey: 'claude:c1', text: 'q' }, live = (remoteState, linkHolds = true) => ({ live: true, mode: 'chat', remoteState, linkHolds, turn: 'idle' }), reply = [live('agent-held'), live('reconnecting'), live('agent-held', false)].map((x) => replyVerdict({ item, session: x }).code || 'ok');
  ok(J(st) === J(['agent-held', 'reconnecting', 'may-run', 'reconnecting']) && J(words) === J(['agent-held', null, 'reconnecting']) && J(reply) === J(['ok', 'host_unreachable', 'host_unreachable']) && liveDotState(live('agent-held')) === 'held' && !!LIVE_DOT_WHY.held && liveDotState(live('reconnecting')) === 'unreachable' && LX.inputHeldOf(s('agent-held', 0)) === 'host-agent-held', 'a conversation whose agent its machine\'s list holds back has a word of its own, never a dead link\'s; it grows old as that does; a reply goes through, for it is what starts that agent, where its wrapper keeps the line meanwhile', { st, words, reply });
  // …and it is told at its age, one rule for all: the list's word, and what a window has with its attach's answer and at each new word, with the rest of its time
  const NOW = 1e12, at = (state, age) => ({ _remoteState: { state, attempts: 2, at: NOW - age } }), told = [IR.linkTold(at('reconnecting', 360e3), NOW), ...[at('agent-held', 60e3), at('reconnecting', -60e3), at('may-run', 9e6)].map((x) => { const r = IR.linkTold(x, NOW); return r && [r.state, r.left]; }), IR.linkTold({}, NOW), IR.withAge({ state: 'connected', at: NOW }, NOW).left];
  ok(J(told) === J([null, ['agent-held', 240e3], ['reconnecting', 360e3], ['may-run', null], null, null]) && read('src/ws-handler.js').includes("require('./server/input-road.js').linkTold(session) || (session._bareRemote ?") && ['claude-stream-json', 'codex-events'].every((f) => read(`src/server/stdout/${f}.js`).includes("{ type: 'remote-state', sessionId: id, ...withAge(rs) }")), 'a window is told a word six minutes old not at all, one of one minute with the four it has left, one dated ahead of this hub\'s clock till it is old by it, and a word that does not grow old without a time', told);
  const HEAR = /  _hearLink\(rs, at = performance\.now\(\)\) \{ (.*) \}\n/.exec(read('src/lib/chat-view.js')), hear = (body) => { const got = [], v = { _statusBar: { setRemoteState: (x) => got.push(x && x.state) } }, h = new Function('rs', 'at', body); h.call(v, { state: 'reconnecting' }, 5); h.call(v, { state: 'connected' }, 10); h.call(v, { state: 'reconnecting' }, 7); h.call(v, null, 12); return J(got); };
  const [heard, any] = [hear(HEAR[1]), hear(HEAR[1].replace('if (this._linkAt > at) return; ', ''))]; ok(heard === J(['reconnecting', 'connected', null]) && any === J(['reconnecting', 'connected', 'reconnecting', null]), 'an attach\'s answer that was held back puts no old word over a «connected» heard meanwhile; RED: without the look at the clock it does', { heard, any });
  const RED = ['src/server/stdout/claude-stream-json.js', 'src/server/stdout/codex-events.js', 'src/server/boot-restore.js'].map((f) => (read(f).match(/linkStateOf\((?:msg|payload|wrapperMeta\.remote)\.state, (?:msg|payload|wrapperMeta\.remote)\.lastError\)/g) || []).length);
  const card = read('src/lib/session-card.js'), bar = read('src/lib/chat-status-bar.js'), KEY = 'A message you send in this conversation starts it.'; ok(J(RED) === J([1, 1, 1]) && card.includes("s.remoteState === 'agent-held'") && card.includes(KEY) && bar.includes("this._remoteState.state === 'agent-held'") && bar.includes(KEY) && ["if ('remoteState' in meta) this._hearLink(meta.remoteState, rxAt);", "if ('remoteState' in msg) this._hearLink(msg.remoteState);", '        this._hearLink(msg);'].every((l) => read('src/lib/chat-view.js').includes(l)) && read('data/bin/vibespace').includes("'host-agent-held':"), 'both harnesses\' streams and the restart give it, the card and the chat\'s chip say the same sentence, a window opened meanwhile is told it with its first answer, the command line has its words', RED);
}
{
  // an Allow once stands for the next start, whatever is told meanwhile; a list of machines that cannot be read is nobody's no
  const w = world({ mode: 'ask', there: 'none' }); await codeOf(w.hosts.device(w.id)); const st = w.acts.standingList()[0]; await w.acts.answer(st.askId, { answer: 'once', by: 'user', answeredBy: 'owner', person: true });
  ASK.agentGone(w.hosts, w.id, VERSION); await tick(); const left = w.acts.standingList().map((x) => x.state), next = await codeOf(w.hosts.device(w.id)); sent();
  ok(J(left) === J(['once']) && next === 'done' && w.laid.length === 1, 'an Allow once that stands is not spent by a notice; the next start takes it', { left, next, laid: w.laid.length });
  const u = world({ mode: null, kind: 'local', there: 'none' }); u.hosts.held = () => true; const e = ASK.agentGone(u.hosts, u.id, VERSION), goes = [ASK.agentGoes(u.hosts, u.id), ASK.agentGoes(u.hosts, u.id, { by: HUMAN })]; await tick();
  ok(e.code === 'hosts-unread' && !/Hub automation/.test(e.message) && J(goes) === J([false, true]) && u.notices().length === 0, 'with the list of machines unread nothing is started by itself, nobody is asked, and it is not told as that machine\'s no; a person\'s press goes', { code: e.code, said: e.message, goes });
  // the row of an older agent: the files are looked at once in some seconds, the list each time
  linkVersion = '9.9.8'; linkOpens = async (dm) => { dm._mayPush('9.9.8', VERSION); }; const v = world({ mode: 'nobody', there: 'runs', bundle: SIGNED }), dm = await v.hosts.device(v.id); let files = 0; const due = dm._updateDueTo.bind(dm); dm._updateDueTo = (...a) => { files++; return due(...a); };
  const held = [1, 2, 3].map(() => J(v.held())); v.pick(v.id, 'everyone'); const free = v.held(); dm._releaseCache = null; dm._heldLook = null; v.pick(v.id, 'nobody'); const cold = v.held(); linkVersion = VERSION; linkOpens = null; sent();
  ok(held.every((x) => x === J(['agent-old'])) && files === 2 && free === null && cold === null && dm._releaseCache === null, 'the row\'s look at an older agent reads this hub\'s files once in some seconds and never makes their digest, and asks the list each time', { held, files, free, cold });
}
{
  // the machine in «New profile»: held back is no offline, and picking it is the press
  const M = await import('../src/lib/browser-new-profile-model.js'), DA2 = require('../src/server/desktop-access.js'), w = world({ mode: 'nobody', there: 'none' }), z = world({ mode: 'everyone', there: 'none' });
  const rows = async (x, dataDir = null) => { const a = DA2.create({ hosts: x.hosts, ...(dataDir ? { dataDir } : {}), install: false, log: { log() { }, warn() { } } }); const r = (await a.machinesNow({})).machines.find((m) => m.hostId === x.id); a.shutdown?.(); return r; }, a = await rows(w), b = await rows(z), t = (s) => s;
  const pick = [a, b].map((m) => M.machineChoices({ machines: [{ hostId: 'local' }, m], t })[1]); sent();
  ok(a.agentHeld === true && b.agentHeld === undefined && pick[0].state === 'agent-held' && pick[0].pickable === true && /Picking it starts it\.$/.test(pick[0].note) && pick[1].state === 'offline' && pick[1].pickable === false, 'a machine whose list holds its agent back can be picked in «New profile», which says why; one that is only not linked reads as before', { a: a.agentHeld, b: b.agentHeld, pick });
  // …off the link as it stands: the row kept from a link that has fallen since says «connected» still
  const kept = async (x) => { fs.writeFileSync(path.join(x.dir, 'desktop-machines.json'), J({ version: 1, rows: { [x.id]: { row: { hostId: x.id, transport: 'ssh', connected: true, capabilities: ['browser-serve'], code: 'ok' }, at: Date.now(), ms: 1 } } })); const r = await rows(x, x.dir); return [r.connected, !!r.agentHeld, M.machineChoices({ machines: [{ hostId: 'local' }, r], t })[1].state]; };
  const fell = [await kept(w), await kept(z)]; sent();
  ok(J(fell) === J([[true, true, 'agent-held'], [true, false, 'ready']]), '…and a row kept from a link that has fallen since is told by the link as it stands; at Always it reads as before', fell);
}
report();
