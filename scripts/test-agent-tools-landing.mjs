#!/usr/bin/env node
// test-agent-tools-landing — B-574d (lane lg-store-writes, 主开发 r11073): THE AGENT TOOLS LAND THROUGH THE STORE WRITER. The REAL
// src/server/agent-tool-generators.js over a scratch root, its landings through the REAL store writer; each law with its red copy:
//   ① LAW 1 — the roads that run the tools wait: right after create() the landings are in flight; a bound of 1 ms REFUSES by name
//      (never a set half old, half new); the bounded wait answers once every tool is on disk. RED: a toolsLanded that answers at once
//      — a road would find no hook on disk
//      Beyond the generator: a new conversation on ANY transport waits BEFORE its ladder (the ssh ladder ships data/bin; RED: the
//      wait after the remote ladders, local only); the Install on a paired machine sends nothing in flight (RED: no wait)
//   ② LAW 2 — a running tool never changes under it: a second create() with the same bytes writes NOTHING (the same file, its mtime);
//      the changed tool of ②③④ is the editor helper (editor/code: it carries the hub's port, so a new port lands it again)
//      a changed tool lands by a new file and a rename — a descriptor opened on the old script (a conversation running it) still
//      reads the old bytes. RED: the write in place (the release's) — the running script's bytes change under it
//   ③ LAW 3 — the mode rides the landing: a standing tool narrowed to 0700 stays 0700 (its execute bit with it) after a landing; a
//      new tool takes 0755 under the umask. RED: the exact 0755 — wider than the file stood
//   ④ LAW 4 — a landing that fails is said ONCE by its name, and the old tool stands whole. RED: the failure not said
//   ⑤ LAW 5 — create() makes no synchronous write: its synchronous fs calls counted (every one a read of its own templates)
// Run: node scripts/test-agent-tools-landing.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, counts } = checker();
const ROOT = scratchDir('atland');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const GEN_REL = 'src/server/agent-tool-generators.js';
const GEN_SRC = fs.readFileSync(path.join(REPO, GEN_REL), 'utf8');
const GEN = require(path.join(REPO, GEN_REL));
const MC = mutantCopies('atland', REPO);
const COPIED = ['browser-verbs.js', 'browser-stuck.js', 'browser-passkey.js', 'browser-read-back.js', 'agent-cli-text.js', 'cli-call.js', 'fd-close.js', 'local-index.js'];
let n = 0;
let law5 = 'not read';   // ⑤'s figures, carried to the LAST line (a gate keeps a suite's last line: its TAILS)
/** a scratch root: the sources the copies read, nothing in data/bin yet */
function root() {
  const r = path.join(ROOT, `r${++n}`);
  fs.mkdirSync(path.join(r, 'src'), { recursive: true });
  for (const f of COPIED) fs.copyFileSync(path.join(REPO, 'src', f), path.join(r, 'src', f));
  return r;
}
/** the console's warnings while `fn` runs (the module says a failed landing there) */
async function warnings(fn) {
  const said = [], w = console.warn;
  console.warn = (...a) => { said.push(a.join(' ')); };
  try { return { value: await fn(), said }; } finally { console.warn = w; }
}
const make = (mod, rootDir, port = 41001) => mod.create({ rootDir, port });

console.log('① LAW 1: the roads that run the tools wait for their landings');
{
  const r = root();
  const G = make(GEN, r);
  const early = await G.toolsLanded({ why: 'a test spawn', boundMs: 1 });
  const hookEarly = fs.existsSync(G.HOOK_CMD);
  const after = await G.toolsLanded({ why: 'a test spawn' });
  const all = [G.HOOK_CMD, G.STATUS_CMD, G.EDITOR_CMD, path.join(G.AGENT_BIN_DIR, 'vibespace-hook-register.mjs'), ...COPIED.map((f) => path.join(G.AGENT_BIN_DIR, ({ 'browser-verbs.js': 'vibespace-browser-verbs.js', 'browser-stuck.js': 'vibespace-browser-stuck.js', 'browser-passkey.js': 'vibespace-browser-passkey.js', 'browser-read-back.js': 'vibespace-browser-read-back.js', 'local-index.js': 'vibespace-local-index.js' })[f] || f))];
  const onDisk = all.filter((f) => fs.existsSync(f)).length;
  ok(early.ok === false && /still being written to disk/.test(early.why || '') && /was not started/.test(early.why || ''), '① a road asked while the landings are in flight, its bound passed: REFUSED by name (never a set half old, half new)', early);
  ok(after.ok === true && onDisk === all.length, `① …the bounded wait answers once every tool is on disk (${onDisk} of ${all.length})`, { after, onDisk, of: all.length });
  const NOWAIT = MC.load(GEN_REL, anchored(GEN_SRC, '    const ps = [...toolLandings.values()];\n    if (!ps.length) return Promise.resolve({ ok: true, waited: 0 });\n', '    return Promise.resolve({ ok: true, waited: 0 });\n', 'atland-no-wait'), 'atland-no-wait');
  const r2 = root();
  const G2 = make(NOWAIT, r2);
  const t2 = await G2.toolsLanded({ why: 'a test spawn' });
  const hookAt = fs.existsSync(G2.HOOK_CMD);
  await new Promise((res) => setTimeout(res, 300));   // its landings, uncounted by the copy, settle before the next scene
  ok(t2.ok === true && hookAt === false && hookEarly === false, '① RED (no wait): the road is told «landed» while the hook is not on disk yet — it would run without it', { t2, hookAt, hookEarly });
}

console.log('① LAW 1 beyond the generator: every start\'s ladder and the paired-machine install wait for the whole set');
{
  // a new conversation (a start, a resume, a delivery's reopen — every road of handleCreate) on ANY transport: the local ladder runs the
  // tools here, the ssh ladder tars data/bin to the machine it starts on (src/spawn/ssh.js), the dial ladder writes the editor there
  const WSC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const WAIT = "await toolsLanded({ why: 'a new conversation' })";   // the words both forms keep (the red moves the line and narrows its guard)
  const order = (src) => { const w = src.indexOf(WAIT); const ladders = ['spawnFor(h).terminal(', 'spawnFor(h).chat(', 'spawnFor(null)['].map((k) => src.indexOf(k)); return { w, ladders, ok: w > 0 && ladders.every((i) => i > w) }; };
  const o = order(WSC);
  ok(o.ok, '① a new conversation on ANY transport waits for the landings BEFORE its ladder — the local one, the ssh ladder that ships data/bin, the dial ladder (src/ws-create.js)', o);
  const waitLine = WSC.split('\n').find((l) => l.includes(WAIT)) + '\n';
  const XL = '          if (!data.hostId) await X_ENV?.ready?.();';
  const LATE = anchored(anchored(WSC, waitLine, '', 'atland-wait-gone'), XL, waitLine.replace("if (typeof toolsLanded === 'function') {", "if (!data.hostId && typeof toolsLanded === 'function') {") + XL, 'atland-wait-late');
  const ol = order(LATE);
  ok(!ol.ok && ol.w > 0 && ol.ladders[0] < ol.w && ol.ladders[1] < ol.w, '① RED (local starts only, after the remote ladders — this unit\'s first form): a start on a paired machine ships data/bin while a landing is in flight', ol);
  // the Install of the tools on a paired machine (POST /api/hosts/:id/agent-tools/install): nothing sent while a landing is in flight
  const ER = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8');
  const HEAD = "app.post('/api/hosts/:id/agent-tools/install', ";
  const routeOf = async (src, landed) => {
    const i = src.indexOf(HEAD), j = src.indexOf('\n});\n', i);
    const sent = [];
    const hosts = { installAgentTools: async (id, dir) => { sent.push({ id, dir }); return { notLanded: [] }; } };
    // eslint-disable-next-line no-new-func
    const h = new Function('hosts', 'integrationEnabled', 'AGENT_BIN_DIR', 'toolsLanded', `return (${src.slice(i + HEAD.length, j + 2)});`)(hosts, () => true, '/x/bin', async () => landed);
    let out = null; const res = { status(c) { this.code = c; return this; }, json(b) { out = { status: this.code || 200, ...b }; return this; } };
    await h({ params: { id: 'h-0001' }, body: {}, headers: {} }, res);
    return { ...out, sent: sent.length };
  };
  const LANDING = { ok: false, why: 'the agent tools are still being written to disk (vibespace-status) after 10 s — the tools install on a paired machine was not started' };
  const held = await routeOf(ER, LANDING), free = await routeOf(ER, { ok: true, waited: 0 });
  ok(held.status === 503 && held.code === 'tools-landing' && held.sent === 0 && free.success === true && free.sent === 1, '① the Install on a paired machine while a landing is in flight: NOTHING sent, 503 by name (the page words it, zh / ja); landed: sent once', { held, free });
  const NOWAITR = anchored(ER, "  if (typeof toolsLanded === 'function') { const tl = await toolsLanded({ why: 'the tools install on a paired machine' }); if (tl && tl.ok === false) return res.status(503).json({ error: tl.why, code: 'tools-landing' }); }\n", '', 'atland-install-no-wait');
  const x = await routeOf(NOWAITR, LANDING);
  ok(x.sent === 1, '① RED (the install that does not wait, the release\'s): the set is shipped while a landing is in flight', x);
}

console.log('② LAW 2: a running tool never changes under it; unchanged bytes are not written');
{
  const r = root();
  const G = make(GEN, r, 41002);
  await G.toolsLanded();
  const st0 = fs.statSync(G.STATUS_CMD);
  const G1 = make(GEN, r, 41002);   // the same bytes again
  await G1.toolsLanded();
  const st1 = fs.statSync(G.STATUS_CMD);
  ok(st1.ino === st0.ino && st1.mtimeMs === st0.mtimeMs, '② the same bytes again: NOT written (the same file, its mtime unmoved)', { ino: [st0.ino, st1.ino], mtime: [st0.mtimeMs, st1.mtimeMs] });
  const scene = async (mod, tag) => {
    const rr = root();
    const A = make(mod, rr, 41003);
    await A.toolsLanded();
    const before = fs.readFileSync(A.EDITOR_CMD);
    const fd = fs.openSync(A.EDITOR_CMD, 'r');   // a conversation running the script holds it open
    const B = make(mod, rr, 41004);   // the hub's port moved: the editor helper's bytes change (it carries the port)
    await B.toolsLanded();
    const buf = Buffer.alloc(before.length); fs.readSync(fd, buf, 0, buf.length, 0); fs.closeSync(fd);
    const now = fs.readFileSync(A.EDITOR_CMD);
    return { tag, changed: !now.equals(before), runningKept: buf.equals(before) };
  };
  const g = await scene(GEN, 'cured');
  ok(g.changed && g.runningKept, '② a changed tool lands by a NEW FILE and a rename: the running script (its descriptor) keeps its own bytes', g);
  const INPLACE = MC.load(GEN_REL, anchored(GEN_SRC, "        try { SWr().dirty(dst, { name: 'agent-tools.write', produce: () => b, mode: keep, makeDir: true, urgent: true, answers: true, onWritten: done }); }\n", "        try { fs.mkdirSync(path.dirname(dst), { recursive: true }); const fdw = fs.openSync(dst, fs.existsSync(dst) ? 'r+' : 'w', keep); fs.writeSync(fdw, b, 0, b.length, 0); fs.ftruncateSync(fdw, b.length); fs.closeSync(fdw); done(true); }\n", 'atland-in-place'), 'atland-in-place');
  const x = await scene(INPLACE, 'in-place');
  ok(x.changed && !x.runningKept, '② RED (the write in place, the release\'s): the running script\'s bytes change under it', x);
}

console.log('③ LAW 3: the mode rides the landing, never wider than the tool stood');
{
  const scene = async (mod) => {
    const rr = root();
    const A = make(mod, rr, 41005);
    await A.toolsLanded();
    const fresh = fs.statSync(A.EDITOR_CMD).mode & 0o777;
    fs.chmodSync(A.EDITOR_CMD, 0o700);   // the owner narrowed it
    const B = make(mod, rr, 41006);   // a new port: the editor helper lands again
    await B.toolsLanded();
    return { fresh: fresh.toString(8), after: (fs.statSync(A.EDITOR_CMD).mode & 0o777).toString(8) };
  };
  const um = process.umask(); process.umask(um);
  const g = await scene(GEN);
  ok(g.after === '700' && g.fresh === (0o755 & ~um).toString(8), `③ a new tool takes 0755 under the umask (${g.fresh}); a tool that stood 0700 stays 0700 after a landing, its execute bit with it`, g);
  const EXACT = MC.load(GEN_REL, anchored(GEN_SRC, '      const keep = ((st && keepStanding ? st.mode : mode & ~umaskNow()) & 0o777) | (mode & 0o100);\n', '      const keep = mode;\n', 'atland-exact-mode'), 'atland-exact-mode');
  const x = await scene(EXACT);
  ok(x.after === '755', '③ RED (the exact 0755): the tool ends readable wider than it stood', x);
}

console.log('④ LAW 4: a landing that fails is said once by name; the old tool stands whole');
{
  const scene = async (mod) => {
    const rr = root();
    const A = make(mod, rr, 41007);
    await A.toolsLanded();
    const before = fs.readFileSync(A.EDITOR_CMD), dir = path.dirname(A.EDITOR_CMD);
    fs.chmodSync(dir, 0o555);   // the editor's folder refuses a new file
    let w = null, now = null;
    try { w = await warnings(async () => { const B = make(mod, rr, 41008); return B.toolsLanded(); }); now = fs.readFileSync(A.EDITOR_CMD); } finally { fs.chmodSync(dir, 0o755); }   // a new port: the editor helper must land again
    return { whole: now.equals(before), said: w.said.filter((l) => /the editor helper \(editor\/code\) did not land/.test(l)).length };
  };
  if (process.getuid && process.getuid() === 0) console.log('  SKIP ④: root ignores a folder\'s mode');
  else {
    const g = await scene(GEN);
    ok(g.whole && g.said === 1, '④ the folder refuses: the landing is SAID ONCE by the tool\'s name, the old tool whole under it', g);
    const MUTE = MC.load(GEN_REL, anchored(GEN_SRC, "          if (!toolSaid.has(dst)) { toolSaid.add(dst); console.warn(", "          if (false) { toolSaid.add(dst); console.warn(", 'atland-unsaid'), 'atland-unsaid');
    const x = await scene(MUTE);
    ok(x.whole && x.said === 0, '④ RED (the failure not said): nobody learns the tool did not land', x);
  }
}

console.log('⑤ LAW 5: create() makes no synchronous write');
{
  const NAMES = ['writeFileSync', 'renameSync', 'mkdirSync', 'chmodSync', 'unlinkSync', 'rmSync', 'copyFileSync', 'openSync', 'readFileSync', 'existsSync', 'statSync'];
  const real = {}, calls = {};
  let G = null;
  const r5 = root();   // the scratch root (its sources copied) BEFORE the count: only create()'s own calls are counted
  for (const k of NAMES) { real[k] = fs[k]; calls[k] = 0; fs[k] = (...a) => { calls[k]++; return real[k](...a); }; }
  const t0 = process.hrtime.bigint();
  try { G = make(GEN, r5, 41009); } finally { for (const k of NAMES) fs[k] = real[k]; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  await G.toolsLanded();
  const writes = ['writeFileSync', 'renameSync', 'mkdirSync', 'chmodSync', 'unlinkSync', 'rmSync', 'copyFileSync', 'openSync'].reduce((a, k) => a + calls[k], 0);
  law5 = `create() made ${writes} synchronous write(s); ${calls.readFileSync} readFileSync, ${calls.existsSync} existsSync, ${calls.statSync} statSync; ${ms.toFixed(1)} ms over a scratch root`;
  ok(writes === 0, `⑤ create() made ${writes} synchronous write(s); its synchronous reads: ${calls.readFileSync} readFileSync, ${calls.existsSync} existsSync, ${calls.statSync} statSync — ${ms.toFixed(1)} ms in all over this scratch root`, calls);
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed · ⑤ ${law5}`);
process.exit(counts.fail ? 1 : 0);
