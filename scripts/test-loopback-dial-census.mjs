#!/usr/bin/env node
// EVERY PROGRAM OF OURS THAT CAN DIAL LEAVES THE NUMBERS OF ITS LOOPBACK CONNECTIONS OPEN, OR ITS ROW SAYS WHY NOT (row B-4893,
// 主开发 r16065). Fast tier, PURE: text only — nothing is started and nothing is dialled.
//
// WHY: rclone answers a storage sign-in at one fixed port, and a plain connection to a loopback address that was given that number
// makes every sign-in fail while it stands. src/loopback-share.js cures it at THE one place every dial of a PROCESS passes, so each
// process puts it on at its own start — and a worker thread too: it has a `net` of its own. The hub and the device agent did; the attach
// program of a conversation on a dialled-in machine did not, and its connection stands for as long as the conversation.
//
// DERIVED, never listed by hand: a file CAN DIAL when it loads net, tls, http, https, http2, ws or undici, or names fetch, WebSocket or
// EventSource as its own call. A PROGRAM is every file of data/bin, every file no other names in a require or an import, and every
// file that runs as a child or a thread (require.main, parentPort). A program with a file that can dial among what it loads is a ROW:
//   on    it puts the module on: once, before the first dial of its own text; a module that can dial and is named earlier is in `before`
//   not   it does not, and says why
//   in    no program: a module another one loads by a path it builds; `in` = whose wrap it stands under
// WHAT IT DOES NOT SEE: whether a file that can dial does (a row may say «not used there»), a module's name built at run time, a trailing
// comment told from code (it errs towards a row). NOT READ: src/lib (the pages' code), scripts/, tools/ and deploy/ (no part of a
// running hub).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { checker } from './lib/check.mjs';
const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INSTALL = "loopback-share.js').install()", MODULE = 'src/loopback-share.js';

const WRAPPER = 'a chat\'s wrapper, shipped alone to other machines: one short ask of the hub a turn, each with its own bound (10 s at most)';
const TOOL = 'a command line tool, shipped as a loose file: it ends with its one ask of the hub (a question put to a person: as long as that waits)';
const THREAD = 'a thread that reads files: what can dial comes with the harness rows and is not used there';
const CHANNEL = 'the channel registry loads it by the adapter\'s name, in the hub';
const FILES_ONLY = 'named in the branches that read files and end (a child of the agent, a sweep): what can dial comes with the harness rows and is not used there';
const ROWS = {
  'server.js': { on: true, before: {
    'src/server/runtime-boot.js': 'a newer node takes this process\'s place; its module asks other machines, when a person has it fetched',
    'src/server/hub-port.js': 'reads the start word from a pipe it was handed; its module joins the front at a socket file, later' } },
  'src/server/browser-picture-take-worker.js': { on: true, before: {} },   // the hub's one thread that dials (a driven browser's own door)
  'src/agentd/agentd.js': { on: true, before: { 'src/transcript-service.js': FILES_ONLY, 'src/session-store.js': FILES_ONLY, 'src/codex-session-store.js': FILES_ONLY } },
  'src/agentd/attach-cli.js': { on: true, before: {} },

  'data/bin/acp-wrapper.js': { not: WRAPPER }, 'data/bin/agy-wrapper.js': { not: WRAPPER }, 'data/bin/codex-chat-wrapper.js': { not: WRAPPER },
  'data/bin/job-wrapper.js': { not: 'its one socket is a descriptor the hub handed it: it dials nothing' },
  'data/bin/vibespace-remote-keeper': { not: 'it listens at a socket file and dials that file: no number of the machine' },
  'data/bin/vibespace-opencode-op': { not: 'one operation of an agent program\'s server on another machine, and it ends' },
  'data/bin/vibespace-hook.mjs': { not: 'a hook of an agent program: one ask of the hub, and it ends' },
  'data/bin/vibespace': { not: 'a person\'s command: it looks once whether the hub answers, and it ends' },
  'data/bin/vibespace-api': { not: TOOL }, 'data/bin/vibespace-app': { not: TOOL }, 'data/bin/vibespace-ask': { not: TOOL }, 'data/bin/vibespace-browser': { not: TOOL },
  'data/bin/vibespace-channels': { not: TOOL }, 'data/bin/vibespace-connection': { not: TOOL }, 'data/bin/vibespace-design': { not: TOOL }, 'data/bin/vibespace-docs': { not: TOOL },
  'data/bin/vibespace-exit': { not: TOOL }, 'data/bin/vibespace-feedback': { not: TOOL }, 'data/bin/vibespace-job': { not: TOOL }, 'data/bin/vibespace-msg': { not: TOOL },
  'data/bin/vibespace-page': { not: TOOL }, 'data/bin/vibespace-remote': { not: TOOL }, 'data/bin/vibespace-task': { not: TOOL }, 'data/bin/vibespace-vault': { not: TOOL },
  'data/bin/vibespace-window': { not: TOOL },
  'src/interface/main.js': { not: 'the front of the hub\'s address: it listens; its links are socket files and pipes, and a sign-in asks the vendor' },
  'src/claude-oat-probe.js': { not: 'a measurement\'s own child: it asks the listener it opened itself, and ends' },
  'src/search-index-worker.js': { not: THREAD }, 'src/sessions-sweep-worker.js': { not: THREAD }, 'src/transcript-worker.js': { not: THREAD }, 'src/server/incident-freeze-worker.js': { not: THREAD },
  'src/telemetry-summary-worker.js': { not: 'a thread that reads files: what can dial comes with src/telemetry.js and is not used there' },

  'src/channels/gmail.js': { in: 'server.js', why: CHANNEL }, 'src/channels/lark.js': { in: 'server.js', why: CHANNEL }, 'src/channels/slack.js': { in: 'server.js', why: CHANNEL },
  'src/transcript-search.js': { in: 'src/transcript-worker.js', why: 'the Codex rows load it by a path they build, in the transcript thread: it reads what it is handed' },
};

// ── THE READER (PURE over { file: text }) ──
const MODS = 'https?|net|tls|http2|ws|undici';
const MAY = new RegExp(`(?:require|import)\\(\\s*['"](?:node:)?(?:${MODS})['"]\\s*\\)|from\\s+['"](?:node:)?(?:${MODS})['"]|(?<![\\w.'"-])fetch\\(|globalThis\\.fetch\\b|(?<![\\w.'"-])new (?:WebSocket|EventSource)\\(`);
const CALL = /\b(?:net|tls|https?|http2)\.(?:connect|createConnection|get|request)\(|require\('(?:node:)?(?:net|tls|https?|http2)'\)\.(?:connect|createConnection|get|request)\(|(?<![\w.'"-])fetch\(|(?<![\w.'"-])new (?:WebSocket|EventSource)\(/;
const NAMES = /(?:require(?:\.resolve)?|import)\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)|from\s+['"](\.{1,2}\/[^'"]+)['"]|import\s+['"](\.{1,2}\/[^'"]+)['"]|require\(\s*path\.join\(__dirname,\s*((?:['"][^'"]+['"]\s*,?\s*)+)\)\s*\)/g;
const RUNS = /require\.main === module|\bparentPort\b/;
const codeOf = (t) => t.split('\n').filter((l) => !/^\s*(?:\/\/|\*|\/\*|#)/.test(l)).join('\n');

export function readTree(texts) {
  const files = Object.keys(texts), has = new Set(files), code = {}, names = {}, named = new Set();
  const at = (from, spec) => { const b = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec)); return [b, b + '.js', b + '.mjs', b + '.cjs', b + '/index.js'].find((x) => has.has(x)) || null; };
  const namesIn = (f, text) => [...text.matchAll(NAMES)].map((m) => ({ pos: m.index, file: at(f, m[1] || m[2] || m[3] || [...m[4].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]).join('/')) })).filter((n) => n.file && n.file !== f);
  for (const f of files) { code[f] = codeOf(texts[f]); names[f] = namesIn(f, code[f]); for (const n of names[f]) named.add(n.file); }
  const may = new Set(files.filter((f) => f !== MODULE && MAY.test(code[f])));   // the module itself loads net to wrap it
  const loads = (f) => { const seen = new Set([f]), stack = [f]; while (stack.length) for (const n of names[stack.pop()]) if (!seen.has(n.file)) { seen.add(n.file); stack.push(n.file); } return seen; };
  const dialers = (f) => [...loads(f)].filter((x) => may.has(x)).sort();
  const programs = files.filter((f) => f.startsWith('data/bin/') || !named.has(f) || RUNS.test(code[f]));
  return { files, code, names, may, programs, dialers };
}
/** PURE: the tree's text + the rows → { need (program → what of it can dial), problems (each by the file's name) } */
export function judge(texts, rows) {
  const T = readTree(texts), problems = [], need = {};
  for (const f of T.programs) { const d = T.dialers(f); if (d.length) need[f] = d; }
  for (const [f, d] of Object.entries(need)) if (!rows[f]) problems.push(`${f}: a program that can dial (${d.slice(0, 3).join(', ')}) and has no row: put ${MODULE} on at its start (on), or say why its connections may keep their numbers (not)`);
  for (const [f, r] of Object.entries(rows)) {
    if (!need[f]) { problems.push(`${f}: a row of no program that can dial — it is gone, or no longer dials: strike the row`); continue; }
    const c = T.code[f], n = c.split(INSTALL).length - 1;
    if (!r.on && n) problems.push(`${f}: its row says it does not put the module on, and it does`);
    if (!r.on && !(typeof (r.not || r.why) === 'string' && (r.not || r.why).length > 20)) problems.push(`${f}: its row says no reason`);
    if (r.in && !need[r.in]) problems.push(`${f}: its row stands under ${r.in}, which is no such program`);
    if (!r.on) continue;
    if (n !== 1) { problems.push(`${f}: it puts the module on ${n} times (once, at its start)`); continue; }
    const at = c.indexOf(INSTALL), first = CALL.exec(c.slice(0, at));
    if (first) problems.push(`${f}: it dials before the module is on (${first[0]})`);
    const early = [...new Set(T.names[f].filter((x) => x.pos < at && x.file !== MODULE && T.dialers(x.file).length).map((x) => x.file))];
    for (const e of early) if (!r.before[e]) problems.push(`${f}: it loads ${e}, which can dial, before the module is on: move the line up, or say in its row why that one does not dial yet`);
    for (const e of Object.keys(r.before)) if (!early.includes(e)) problems.push(`${f}: its row names ${e} as loaded before the module, and it is not: strike it`);
  }
  for (const f of T.files) if (f !== MODULE && T.code[f].includes(INSTALL) && !(rows[f] && rows[f].on)) problems.push(`${f}: puts the module on and is no «on» row — a program does it at its own start, never a module it loads`);
  return { need, problems: [...new Set(problems)] };
}

console.log('① the tree');
const listed = [...trackedFiles(REPO, 'src'), ...trackedFiles(REPO, 'data/bin'), 'server.js'];
const files = listed.filter((f) => !f.startsWith('src/lib/') && (f.startsWith('data/bin/') || /\.(?:js|mjs|cjs)$/.test(f)));
const texts = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]));
const real = judge(texts, ROWS), T0 = readTree(texts);
const kind = (k) => Object.values(ROWS).filter((r) => r[k]).length;
ok(files.length > 900 && T0.may.size > 60, `the tree is read: ${files.length} files, ${T0.may.size} of them can dial, ${T0.programs.length} programs`, { files: files.length, may: T0.may.size });
ok(real.problems.length === 0, `each program that can dial has its row (${Object.keys(real.need).length}): ${kind('on')} put the module on, ${kind('not')} say why not, ${kind('in')} are modules loaded by a built path`, real.problems);
console.log('  on: ' + Object.keys(ROWS).filter((f) => ROWS[f].on).join(' · '));

console.log('② a shell script that asks the hub, by its text');
{
  const sh = trackedFiles(REPO, '*.sh').filter((f) => !/^(?:scripts|deploy|tools)\//.test(f));
  const asks = sh.filter((f) => codeOf(fs.readFileSync(path.join(REPO, f), 'utf8')).split('\n').some((l) => /^\s*(?:curl|wget|nc)\s.*(?:localhost|127\.0\.0\.1)/.test(l)));
  ok(sh.length >= 3 && JSON.stringify(asks) === JSON.stringify(['editor-helper.sh']), 'one: editor-helper.sh, one short ask by the system\'s own curl, and it ends', { sh, asks });
}

console.log('③ controls: each red by the file\'s name');
{
  /** the tree with one file's text changed, or a new one put in it → the problems that name `who` (and only those there may be) */
  const red = (change, who, words, rows = ROWS) => { const p = judge({ ...texts, ...change }, rows).problems; return { p, hit: p.length > 0 && p.every((x) => x.startsWith(who + ':')) && p.some((x) => words.test(x)) }; };
  const AT = 'src/agentd/attach-cli.js', AG = 'src/agentd/agentd.js', LINE = "require('../loopback-share.js').install();";
  const planted = {
    'a new thread that dials': red({ 'src/planted-worker.js': "const { parentPort } = require('worker_threads');\nconst net = require('net');\nparentPort.on('message', (p) => net.connect(p, '127.0.0.1'));\n" }, 'src/planted-worker.js', /has no row/),
    'a new tool that dials through what it loads': red({ 'data/bin/vibespace-planted': "#!/usr/bin/env node\nconst C = require('../../src/cli-call.js');\n" }, 'data/bin/vibespace-planted', /can dial \(src\/cli-call\.js\) and has no row/),
    'the attach program without its line (as it was before the round)': red({ [AT]: anchored(texts[AT], LINE, '', 'attach-without') }, AT, /puts the module on 0 times/),
    'the agent\'s line moved to its end': red({ [AG]: anchored(texts[AG], LINE, '', 'agent-moved') + '\n' + LINE + '\n' }, AG, /before the module is on/),
    'a dial of its own put before the line': red({ [AT]: anchored(texts[AT], LINE, "require('net').connect(1, '127.0.0.1');\n" + LINE, 'attach-dials-first') }, AT, /dials before the module is on/),
    'a second line': red({ [AT]: texts[AT] + '\n' + LINE + '\n' }, AT, /2 times/),
    'a module that puts it on for whoever loads it': red({ 'src/cli-call.js': texts['src/cli-call.js'] + "\nrequire('./loopback-share.js').install();\n" }, 'src/cli-call.js', /is no «on» row/),
    'a row of a program that is gone': red({}, 'src/gone-worker.js', /strike the row/, { ...ROWS, 'src/gone-worker.js': { not: THREAD } }),
    'a row with no reason': red({}, 'data/bin/vibespace', /says no reason/, { ...ROWS, 'data/bin/vibespace': { not: '' } }),
  };
  for (const [name, r] of Object.entries(planted)) ok(r.hit, `CONTROL: ${name}`, r.p);
}
report();
