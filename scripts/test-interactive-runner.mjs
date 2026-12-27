#!/usr/bin/env node
// THE SCENE RUNNER ITSELF (scripts/interactive-scenes.mjs, row B-1c52), run as a person runs it. On the stand-in for Claude Code it plays a
// scene and writes a recording; a real program it starts only by its whole path together with one long word. No program of a vendor is
// started here, and none runs under the tracer: what is refused is a small script of this suite. The belt itself: test-interactive-scenes.
//   ① on the stand-in: the list of scenes, one scene as recorded, a recording written with made-up names; a scene without a recording is no pass
//   ② refused: the path alone, both words where no real program is to run, a word one letter off. The program has not run
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored, endScratchAtExit, scratchDir, withoutVendorKeys } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { MADE_ROOT } from './lib/interactive-timeline.mjs';

const { ok, report } = checker({ whole: true }), HERE = path.dirname(fileURLToPath(import.meta.url)), RUNNER = path.join(HERE, 'interactive-scenes.mjs'), ROOT = scratchDir('interactive-runner'); endScratchAtExit(ROOT);
const SURE = '--start-the-real-program-in-a-made-up-world', MARK = path.join(ROOT, 'it-ran');
function run(args, { runner = RUNNER, env = {} } = {}) {
  const own = { ...withoutVendorKeys(process.env), ...env }; if (env.VS_NO_REAL_CLI === undefined) delete own.VS_NO_REAL_CLI;   // the switch is this suite's to set: every program it starts is its own
  fs.rmSync(MARK, { force: true });
  return new Promise((done) => { const p = spawn(process.execPath, [runner, ...args], { env: own, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8'); s.on('data', (c) => { out += c; }); } p.on('close', (code) => done({ code, out, ran: fs.existsSync(MARK) ? Number(fs.readFileSync(MARK, 'utf8')) : null })); });
}
const program = (name, text) => { const f = path.join(ROOT, name); fs.writeFileSync(f, `#!${process.execPath}\n${text}`, { mode: 0o755 }); return f; };
/** the runner with one rule taken out, its imports pointing back here */
const copy = (name, ...changes) => { let t = fs.readFileSync(RUNNER, 'utf8'); for (const [anchor, to] of changes) t = anchored(t, anchor, to, name); t = anchored(t, "if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main()", 'main()', name); t = anchored(t, 'import.meta.url', JSON.stringify(pathToFileURL(RUNNER).href), name, { count: 'any' }); t = anchored(t, /from '\.\//g, `from '${pathToFileURL(HERE).href}/`, name, { count: 'any' }); const f = path.join(ROOT, `${name}.mjs`); fs.writeFileSync(f, t); return f; };

console.log('① on the stand-in');
const list = await run([]), scenes = fs.readdirSync(path.join(HERE, 'interactive-scenes')).map((f) => path.basename(f, '.mjs'));
ok(list.code === 0 && scenes.every((s) => new RegExp(`^${s} +\\S.{20,}`, 'm').test(list.out)), `without a name it lists its ${scenes.length} scenes, each with a sentence`, list.out);
const out = path.join(ROOT, 'written'), late = await run(['late', '--quiet', '--pace=0.1', `--write=${out}`]);
ok(late.code === 0 && /^AS RECORDED late · 4 screens$/m.test(late.out), 'a scene is held to its recording', late.out);
const written = ['late.txt', 'late.pty'].map((f) => (fs.existsSync(path.join(out, f)) ? fs.readFileSync(path.join(out, f), 'utf8') : ''));
ok(written.every((t) => t.includes(MADE_ROOT) && !t.includes(ROOT) && !t.includes('vs-scene-')), 'what it writes names the made-up folder alone', written.map((t) => t.length).join());

const bare = path.join(ROOT, 'no-recordings'); fs.mkdirSync(bare);
const none = await run(['late', '--quiet', '--pace=0.1'], { runner: copy('no-recordings', ["path.join(HERE, 'fixtures', 'interactive-screens')", JSON.stringify(bare)]) });
ok(none.code === 1 && /there is no recording of this scene/.test(none.out) && !/^AS RECORDED/m.test(none.out), 'a scene without a recording is not as recorded', none.out);

console.log('② refused');
const harmless = program('harmless', `require('fs').writeFileSync(${JSON.stringify(MARK)}, String(process.pid));`);
for (const [what, args, env] of [['the path alone', [`--program=${harmless}`], {}], ['both, where no real program is to run', [`--program=${harmless}`, SURE], { VS_NO_REAL_CLI: '1' }], ['a word one letter off', [`--program=${harmless}`, SURE.slice(0, -1)], {}]]) {
  const r = await run(['refused', ...args], { env }); ok(r.code === 2 && r.ran === null, `${what}: refused, the program has not run`, `${r.code} ${r.out}`);
}
report();
