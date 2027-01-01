#!/usr/bin/env node
// row B-6631 — THE AGENT PROGRAMS OF EVERY COMPUTER, ON THE PAGE: Manage agents over a real hub, two machines played by this tree's own device agent and one by an agent that does not know the new words, each with a home, a login
// shell and stand-in programs of its own. Every act is pressed where a person presses it, and read off that machine's own files afterwards.
//   ① each program on each machine, with its version; the machines that lack one   ② Codex installed on another machine: its terminal runs there, its end is seen there, the hub writes it down   ③ made new there by that machine's agent: the
//   outcome is told on the page, this computer's copies are untouched   ④ one taken off: the question names what goes, a no takes nothing, the settings stay   ⑤ an older agent: the same cards; no removal is offered, an update opens a terminal
//   ⑥ VibeSpace's own tools put on and taken off with the tick: the next conversation there starts without them, and the hub's address is not handed; an install by hand ends it
//   ⑦ a machine that is slow is drawn at once after a reload with what it said last, and said to be; one that is silent too
// No agent program is started: the agents of these machines run by a node of the suite's own (nothing stands beside it), and VS_NO_REAL_CLI names the stand-ins. Run: node scripts/test-machine-programs-chrome.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir, ONBOARDED_SOURCE } from './scratch.mjs';
import { bootWorld, sleep } from './pairing-ui-harness.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly } from './lib/standin-reach.mjs';   // a stand-in is declared and proven (主开发 r19540)

void ONBOARDED_SOURCE;   // (the harness lays it before each page: test-architecture §47)
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), WebSocket = require('ws'), { ok, report, counts } = checker(), J = JSON.stringify;
const D = scratchDir('machine-programs-page'), RAN = path.join(D, 'ran.txt'), ran = () => { let t = ''; try { t = fs.readFileSync(RAN, 'utf8'); } catch { } fs.writeFileSync(RAN, ''); return t.trim().split('\n').filter((l) => l && !/ --version$/.test(l)); };
const file = (p, text, mode = 0o755) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text, { mode }); return p; };
const NODE = path.join(D, 'node/bin/node'); fs.mkdirSync(path.dirname(NODE), { recursive: true }); fs.copyFileSync(process.execPath, NODE, fs.constants.COPYFILE_FICLONE); fs.chmodSync(NODE, 0o755);
const loginShell = (dir, bins) => file(path.join(dir, 'login-shell'), `#!/bin/sh\nPATH='${bins.join(':')}:/usr/bin:/bin'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exec /bin/sh -i\n`);
const program = (p, name, says, next = '', first = '#!/bin/sh') => file(p, `${first}\necho "${name} $*" >> '${RAN}'\nv='${says}'; [ -s "$0.v" ] && v="$(cat "$0.v")"\ncase "$1" in --version) echo "$v";; update) echo '${next}' > "$0.v";; esac\n`);
const npmFolder = (prefix, { version = null, next = '0.153.0' } = {}) => {
  const lay = (v) => `K="$P/lib/node_modules/@openai/codex"; mkdir -p "$K/bin" "$P/bin"; echo '{"name":"@openai/codex","version":"${v}"}' > "$K/package.json"; printf '#!/bin/sh\\necho "codex-cli ${v}"\\n' > "$K/bin/codex"; chmod +x "$K/bin/codex"; ln -sf ../lib/node_modules/@openai/codex/bin/codex "$P/bin/codex"`;
  file(path.join(prefix, 'bin/npm'), `#!/bin/sh\necho "npm $*" >> '${RAN}'\nP='${prefix}'; q=; for a in "$@"; do [ "$q" = --prefix ] && P="$a"; q="$a"; done\ncase "$1" in --version) echo 11.0.0;; prefix) echo '${prefix}';; install) sleep 1; ${lay(next)}; echo done;; uninstall) rm -rf "$P/lib/node_modules/@openai/codex" "$P/bin/codex";; esac\n`);
  if (version) { const K = path.join(prefix, 'lib/node_modules/@openai/codex'); file(path.join(K, 'package.json'), J({ name: '@openai/codex', version }), 0o644); file(path.join(K, 'bin/codex'), `#!/bin/sh\necho "codex-cli ${version}"\n`); fs.symlinkSync('../lib/node_modules/@openai/codex/bin/codex', path.join(prefix, 'bin/codex')); }
  return path.join(prefix, 'bin');
};
/** the programs of one machine */
const stage = (id, { claude = null, agy = null, codex = null } = {}) => {
  const home = path.join(D, id, 'home'), lb = path.join(home, '.local/bin'), vs = path.join(home, '.local/share/claude/versions'); fs.mkdirSync(lb, { recursive: true }); file(path.join(home, '.claude/settings.json'), '{}', 0o600);
  if (claude) { program(path.join(vs, claude), 'claude', `${claude} (Claude Code)`, '2.1.999 (Claude Code)'); fs.symlinkSync(path.join(vs, claude), path.join(lb, 'claude')); } if (agy) program(path.join(lb, 'agy'), 'agy', agy, '1.5.999', ':');   // (no «#!» at its head: the one file that Antigravity's installer lays is no script, and a script of that name is the person's own, which nothing here takes off. A shell and what starts a program run it all the same)
  const nb = npmFolder(path.join(D, id, 'npm'), { version: codex }); return { home, lb, vs, shell: loginShell(path.join(D, id), [lb, nb]), path: `${lb}:${nb}:/usr/bin:/bin`, cmds: { CLAUDE_CMD: path.join(lb, 'claude'), CODEX_CMD: path.join(nb, 'codex'), ANTIGRAVITY_CMD: path.join(lb, 'agy') } };
};
const hub = stage('hub', { claude: '2.1.355', agy: '1.5.19', codex: '0.152.0' }), G = stage('gpu', { claude: '2.1.341', agy: '1.5.18' }), O = stage('older', { claude: '2.1.341', codex: '0.152.0' }); for (const k of ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete process.env[k];
const PATH_ = `${path.dirname(NODE)}:/usr/bin:/bin`, HUB = { SHELL: hub.shell, PATH: PATH_, VS_NO_REAL_CLI: '1', NO_AUTO_UPDATE: '1', ...hub.cmds }, kids = [], esbuild = require('esbuild');
standInsOnly({ names: ['claude', 'codex', 'agy'], searchPath: [HUB.PATH, hub.path, G.path, O.path], roots: [D] });   // before anything is started: no real program of these names in reach of the hub or of a machine, else red by name and the end
// the end, armed before the first start: every agent of these machines by its own birth record, whatever became of the walk (one that stands still is let go first)
let W = null;
process.on('exit', () => { for (const c of kids) { try { c.kill('SIGCONT'); } catch { } } try { if (W) endDaemonsAndWait(W.devDir); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
W = await bootWorld('machine-programs-page', { env: HUB });
await esbuild.build({ entryPoints: [path.join(REPO, 'src/agentd/attach-cli.js')], bundle: true, platform: 'node', outfile: path.join(W.wt, 'data/bin/vibespace-agentd-attach.js'), logLevel: 'error' });
const until = async (f, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(150)) { const r = await (async () => f())().catch(() => null); if (r) return r; } return null; };
const api = async (m, p, b) => (await W.api(m, p, b, { Origin: W.BASE })).j;
// what the walk begins on a machine outlives that machine's agent, as it should: the hub ends each of them, as a person closes it, while the agent is there. `left`: the programs of its terminals (the mark of src/spawn/dial-hold.js) and of its chats (the stand-in writes its number down) that still run
const left = () => [...[G, O].flatMap((s) => { const at = path.join(s.home, '.vibespace/hold'); let ids = []; try { ids = fs.readdirSync(at); } catch { } return ids.map((id) => { try { return fs.readFileSync(path.join(at, id, 'p'), 'utf8').split('\n')[0].trim(); } catch { return ''; } }); }), ...fs.readdirSync(W.stubDir).map((n) => (/^env-(\d+)\.json$/.exec(n) || [])[1])].filter((pid) => pid && fs.existsSync(`/proc/${pid}`));
const endAll = async () => { const ws = new WebSocket(`ws://127.0.0.1:${W.PORT}/ws`); await new Promise((r, no) => { ws.on('open', r); ws.on('error', no); }); for (const x of (await api('GET', '/api/active')).sessions || []) ws.send(J({ type: 'kill', sessionId: x.id })); await until(() => (left().length ? null : 1), 15000); ws.close(); };
const pair = async (id, s, bundle = W.bundle) => {
  const p = await W.pairDevice(id, { start: false }), begin = () => { const c = spawn(NODE, [bundle, '--dial', p.dialUrl, '--dial-token', p.dialToken], { stdio: 'ignore', env: { HOME: s.home, SHELL: s.shell, PATH: PATH_, LANG: 'C.UTF-8', VIBESPACE_AGENTD_ROOT: p.root, VIBESPACE_DEVICE_ROOT: p.root, VIBESPACE_NODE_MODULES: path.join(REPO, 'node_modules'), VS_NO_REAL_CLI: '1', ...s.cmds } }); kids.push(c); return c; };
  const child = begin(); for (let i = 0; i < 120; i++) { const h = await W.hostRow(id); if (h && h.online) return { id: h.id, child, begin }; await sleep(250); } throw new Error(`${id} did not come`);
};
try {
  // an agent that does not know the new words: this tree's own, with the two of them gone from what it says of itself
  const text = fs.readFileSync(W.bundle, 'utf8'), older = path.join(D, 'older-agent.js'); fs.writeFileSync(older, text.replace(/"probe-programs"/g, '"x-probe-programs"').replace(/"program-act"(?=\s*(?:,|\/\*))/g, '"x-program-act"'));
  const gpu = await pair('gpu', G), old = await pair('older', O, older), P = await W.openPage({ width: 1440, height: 950, lang: 'en', first: true }), ev = (s) => P.evalJs(s);
  const all = (s) => `[...document.querySelectorAll(${J(s)})].filter((e) => e.getClientRects().length)`, CARD = (k) => `${all(`.prog-card[data-program="${k}"]`)}[0]`, text1 = (sel) => ev(`(${sel})?.innerText.replace(/\\s+/g, ' ').trim() || null`), click = (sel) => ev(`(() => { const e = ${sel}; if (!e) return false; e.click(); return true; })()`);
  const ITEM = (w) => `${all('.context-menu .context-menu-item')}.find((e) => e.textContent.includes(${J(w)}))`, items = () => ev(`${all('.context-menu')}.at(-1)?.innerText.replace(/\\n+/g, ' | ') || ''`);
  const toast = (re, ms) => until(() => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.innerText.replace(/\\s+/g, ' ')).find((x) => ${re}.test(x)) || null`), ms), clear = () => ev(`(document.querySelectorAll('.context-menu, .prog-pop, .global-toast').forEach((m) => m.remove()), 1)`);
  const asked = () => until(() => text1(`${all('.dialog-overlay')}.filter((d) => d.id !== 'agents-dialog-overlay').at(-1)`), 8000), press = (w) => click(`${all('.dialog-overlay button')}.filter((b) => b.textContent.trim() === ${J(w)}).at(-1)`), more = async (k) => await until(async () => { await clear(); await click(`${CARD(k)}?.querySelector('.prog-more')`); await sleep(250); return await items() || null; }, 8000) || '';   // (a card that is drawn anew under the press takes its menu with it)
  const open = async (m) => { await ev(`(() => { localStorage.setItem('vibespace.agentsMachine', ${J(m)}); app._showAgentsFor(${J(m === 'all' ? null : m)}, { forceModal: true }); return 1; })()`); await P.waitFor(`${all('.agents-dialog-body .prog-card')}.length >= 1 && !document.querySelector('.agents-dialog-body .ob-loading')`, 25000); };
  const only = async (name) => { await clear(); await ev(`(() => { const b = ${all('.mach-pick')}.find((x) => x.textContent.includes(${J(name)})); if (b && !b.classList.contains('is-on')) b.click(); return 1; })()`); await sleep(1200); };
  const said = async (k, re, ms) => until(async () => { const t = await text1(CARD(k)); return re.test(t || '') ? t : null; }, ms);

  console.log('① each program on each machine');
  await open('all'); const chips = await until(async () => { const c = await ev(`Object.fromEntries(${all('.prog-card')}.map((c) => [c.dataset.program, [...c.querySelectorAll('.prog-chip')].map((b) => b.title.split(' · ').slice(0, 2).join(' '))]))`); return (c.antigravity || []).length === 2 && (c.claude || []).length === 3 ? c : null; }); const lack = await ev(`${all('.prog-lack')}.map((b) => b.closest('.prog-card').dataset.program)`);
  ok(!!chips && chips.claude.includes('gpu 2.1.341') && chips.claude.includes('older 2.1.341') && chips.antigravity.includes('gpu 1.5.18') && chips.codex.includes('older 0.152.0') && lack.includes('codex') && lack.includes('antigravity'), 'Claude Code, Codex and Antigravity stand with their version on each machine that has them, and those that lack one are named', { chips, lack });
  await only('gpu'); ok(/Antigravity CLI 1\.5\.18/.test(await text1(CARD('antigravity')) || '') && /OpenCode Install/.test(await text1(CARD('opencode')) || '') && /Codex Install/.test(await text1(CARD('codex')) || ''), 'one machine chosen: all four cards, and an install where there is none', [await text1(CARD('antigravity')), await text1(CARD('opencode'))]);

  console.log('② an install on another machine');
  ran(); await click(`${CARD('codex')}.querySelector('.prog-install')`); const runs = await said('codex', /being installed/), done = await toast('/Codex 0\\.153\\.0 is on gpu now/', 60000), last = (await api('GET', `/api/cli-update?host=${gpu.id}`)).last.codex;
  ok(!!runs && !!done && fs.existsSync(path.join(D, 'gpu/npm/bin/codex')) && ran().some((l) => l === 'npm install -g @openai/codex@latest') && last && last.act === 'install' && last.ok === true, 'the terminal there types the one line; the card says that it runs, the page that it is done, and the hub writes down how it ended', { runs, done, last });

  console.log('③ made new there');
  const menu = await more('claude'); await click(ITEM('Update to 2.1.355')); const told = await toast('/^gpu: .*2\\.1\\.999/', 30000); ok(/Remove it from gpu/.test(menu) && !!told && /Claude Code 2\.1\.999/.test(await said('claude', /2\.1\.999/) || '') && fs.readFileSync(path.join(G.lb, 'claude.v'), 'utf8').trim() === '2.1.999 (Claude Code)' && !fs.existsSync(path.join(hub.lb, 'claude.v')), 'the newer version known elsewhere is offered; its own updater ran there, the page says what that machine\'s shell runs now, and nothing was touched here', { menu, told });

  console.log('④ taken off');
  await more('antigravity'); await click(ITEM('Remove it from gpu')); const q = await asked(), agy = path.join(G.lb, 'agy'); await press('Cancel'); await sleep(500); const stands = fs.existsSync(agy); await more('antigravity'); await click(ITEM('Remove it from gpu')); await asked(); await press('Remove'); const gone = await toast('/Antigravity CLI is off gpu/');
  ok(!!q && q.includes(agy) && /sign-ins stay/.test(q) && stands && !!gone && !fs.existsSync(agy) && fs.existsSync(path.join(G.home, '.claude/settings.json')) && !!await said('antigravity', /Install/), 'the question names the file that goes and says what stays; a no takes nothing; a yes takes that file alone', { q, stands, gone });
  await more('codex'); await click(ITEM('Remove it from gpu')); const q2 = await asked(); await press('Remove'); const gone2 = await toast('/Codex is off gpu/'); ok(!!q2 && q2.includes('node_modules/@openai/codex') && !!gone2 && !fs.existsSync(path.join(D, 'gpu/npm/bin/codex')) && ran().some((l) => /^npm uninstall -g --prefix/.test(l)), 'what npm laid, npm takes away', { q2, gone2 });

  const here = await api('POST', '/api/cli-remove/read', { backend: 'codex' }), wrong = await api('POST', '/api/cli-remove', { backend: 'codex', from: '/somewhere/else' }), began = await api('POST', '/api/cli-remove', { backend: 'codex', from: here.from }), off = await until(async () => { const s = await api('GET', '/api/cli-update'); return !s.running.length && s.last.codex && s.last.codex.act === 'remove' ? s.last.codex : null; });
  ok(here.ok && here.takes.length === 1 && wrong.code === 'changed' && began.started === true && !!off && off.outcome === 'removed' && !fs.existsSync(path.join(D, 'hub/npm/bin/codex')) && fs.existsSync(path.join(D, 'older/npm/bin/codex')), 'on the computer VibeSpace runs on by the same door, and nothing goes on another', { here, wrong, began, off });

  console.log('⑤ an older agent');
  await only('older'); const m5 = await more('claude'); ok(/Claude Code 2\.1\.341/.test(await text1(CARD('claude')) || '') && /Codex 0\.152\.0/.test(await text1(CARD('codex')) || '') && /Update to/.test(m5) && !/Remove it from/.test(m5) && (await api('GET', `/api/hosts/${old.id}/backend-status`)).acts === false, 'the hub reads the same programs there itself; what that agent cannot do is not offered', m5);
  const n5 = (await ev('(app.sidebar._webuiSessions || []).length')); await click(ITEM('Update to')); ok(!!await until(async () => (await ev('(app.sidebar._webuiSessions || []).length')) > n5) && (await api('GET', `/api/cli-update?host=${old.id}`)).running.length === 0, 'an update opens a terminal there, as before');

  console.log('⑥ off, and stays off');
  const bin = path.join(G.home, '.vibespace/bin'), there = () => { try { return fs.readdirSync(bin).filter((n) => /^vibespace-/.test(n) && !/^vibespace-remote/.test(n)).length; } catch { return 0; } }, tools = async () => { await clear(); await click(`${all('.mach-more')}[0]`); await sleep(200); await click(ITEM('VibeSpace integration')); await sleep(250); return items(); };
  const chat = async () => { const before = new Set(fs.readdirSync(W.stubDir)); fs.copyFileSync(path.join(W.stubDir, 'claude'), path.join(G.vs, '2.1.341')); fs.chmodSync(path.join(G.vs, '2.1.341'), 0o755); const ws = new WebSocket(`ws://127.0.0.1:${W.PORT}/ws`); await new Promise((r) => ws.on('open', r)); let got = null; ws.on('message', (d) => { const m = JSON.parse(String(d)); if ((m.type === 'created' || m.type === 'error') && !got) got = m; }); ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', hostId: gpu.id, cwd: G.home, reqId: 'c' })); await until(async () => got, 25000); ws.close(); const f = await until(async () => fs.readdirSync(W.stubDir).find((n) => n.startsWith('env-') && !before.has(n)), 15000); return { how: got && got.type, api: f ? !!JSON.parse(fs.readFileSync(path.join(W.stubDir, f), 'utf8')).env.VIBESPACE_API : null }; };
  await only('gpu'); const c1 = await chat(), n1 = there(); await clear(); await sleep(300); await ev('app._agentsLooks && Object.values(app._agentsLooks).forEach((x) => { x.at = 0; })'); await only('older'); await only('gpu'); await sleep(1200); await tools(); await click(ITEM('Remove')); const q6 = await asked(); await click(`${all('.dialog-tick input')}.at(-1)`); await press('Remove'); const t6 = await toast('/stays off there/', 25000), n2 = there(), mark = (await W.hostRow('gpu')).toolsOff;
  ok(c1.how === 'created' && c1.api === true && n1 > 10 && !!q6 && /Do not install them there again/.test(q6) && !!t6 && n2 === 0 && !!mark, 'a conversation lays them there; removed with the tick, they are off, and that computer keeps the word', { c1, n1, q6, t6, n2, mark });
  const c2 = await chat(), n3 = there(); await sleep(400); const line = await until(async () => { const x = await tools(); return /Kept off this computer/.test(x) ? x : null; }, 8000); ok(c2.how === 'created' && c2.api === false && n3 === 0 && !!line, 'the next conversation there starts without them, and the page says so', { c2, n3, line });
  await tools(); await click(ITEM('Install')); await until(async () => there() > 10, 25000); const c3 = await chat(); ok(there() > 10 && !(await W.hostRow('gpu')).toolsOff && c3.api === true, 'installed there by a person\'s hand: conversations have them again', { n: there(), c3 });

  console.log('⑦ slow, and silent');
  await open(gpu.id); await sleep(1500); const reload = async () => { await P.cdp('Page.reload'); await sleep(1500); await P.waitApp?.().catch?.(() => { }); await until(() => ev('!!(window.app && app.sidebar && app._showAgentsFor && document.readyState === "complete")'), 25000); await sleep(1500); }, note = () => ev(`${all('.agents-machine-sec .usage-warn')}.map((e) => e.innerText).join(' ')`);
  gpu.child.kill('SIGSTOP'); await reload(); await open(gpu.id); const slow = await until(async () => { const x = await note(); return /is being asked\. This is from/.test(x) ? x : null; }, 6000), cards = [await until(() => text1(CARD('claude')), 3000), await until(() => text1(CARD('antigravity')), 3000)]; gpu.child.kill('SIGCONT'); const over = await until(async () => !/is being asked/.test(await note()), 20000);
  ok(!!slow && /Claude Code/.test(cards[0] || '') && /Antigravity CLI/.test(cards[1] || '') && !!over, 'a machine that takes its time stands on a page that was just loaded, with what it said last, and said to be; it answers, and the line goes', { slow, cards, over });
  await endAll(); gpu.child.kill('SIGTERM'); await until(async () => !(await W.hostRow('gpu')).online); await reload(); await open(gpu.id); const silent = await until(async () => { const x = await note(); return /gpu does not answer\. This is from/.test(x) ? x : null; }, 15000); ok(!!silent && /Claude Code/.test(await text1(CARD('claude')) || ''), 'one that is silent too', silent);
  ok((P.errors || []).length === 0, 'the page made no error', (P.errors || []).slice(0, 4));
} catch (e) { ok(false, `the walk ended early: ${String((e && e.stack) || e).slice(0, 900)}`); }
await endAll().catch(() => { }); const still = await until(() => (left().length ? null : 'none'), 15000); ok(still === 'none', 'nothing that the walk began runs on these machines afterwards', left());
for (const c of kids) { try { c.kill('SIGCONT'); c.kill('SIGTERM'); } catch { } }
if (counts.fail) console.log(W.serverLog.join('').split('\n').filter((l) => /^\[(?:machine-programs|cli-update|remote-cli|dial)/.test(l)).slice(-15).join('\n'));
W.cleanup(); report();
