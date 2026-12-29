#!/usr/bin/env node
// THE WORD OF THE SERVER AN AGENT OPENS FOR ITSELF (data/bin/acp-wrapper.js ownWord; src/remote-shell.js ownWordThere; `ownWord` in src/harnesses/opencode.js): a chat's program that serves its own conversation answers
// that conversation alone. The REAL wrapper over a stand-in agent with a server of its own, whose client sends the word from one version on: each scene is judged by what somebody else on this machine is answered, and by
// whether the conversation opened. The half for another machine is run by a real `sh` over a stand-in program.
// No real agent, no network but the loopback. A red copy for each rule.
// Run: node scripts/test-acp-own-word.mjs
import { anchored, scratch } from './scratch.mjs';
import { spawn, execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const { ok, report } = checker();
const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const REL = 'data/bin/acp-wrapper.js', REAL = path.join(REPO, REL), SRC = fs.readFileSync(REAL, 'utf8'), M = mutantCopies('acp-own-word', REPO);
const redOf = (tag, ...edits) => M.write(REL, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), SRC), tag);
const dir = scratch('acp-own-word'); fs.mkdirSync(dir, { recursive: true });
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16), show = (x) => JSON.stringify(x);
const OC = require(path.join(REPO, 'src/harnesses/index.js')).get('opencode');
const told = (mode) => new OC.Adapter(OC.adapterConfig({ acpCommands: { opencode: '/x/opencode' }, acpWrapper: REAL, ptyWrapper: '/x/pty' })).buildSessionArgs({ cwd: dir, mode }).env;
const NAMES = told('chat');

// the agent: its server is up before it reads a line; `starts` gets a line a start (its port, whether it has a word, the word itself: a scratch file of this suite, which looks for that word in all the wrapper writes)
const AGENT = path.join(dir, 'agent.cjs');
fs.writeFileSync(AGENT, `const fs = require('fs'), http = require('http'), D = process.argv[2], E = process.env, V = E.STANDS_AT || '';
  const word = V.startsWith('2.') ? E.OPENCODE_PASSWORD || E.OPENCODE_SERVER_PASSWORD || '' : E.OPENCODE_SERVER_PASSWORD || '', basic = 'Basic ' + Buffer.from('opencode:' + word).toString('base64');
  const speaks = E.SPEAKS === '1', say = (o) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\\n');
  const server = http.createServer((q, r) => { const may = !word || q.headers.authorization === basic; r.writeHead(may ? 200 : 401); r.end(may ? 'the conversation' : ''); });
  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port; fs.appendFileSync(D + '/starts', JSON.stringify({ port, word, mark: E.VIBESPACE_HANDED === undefined ? null : E.VIBESPACE_HANDED }) + '\\n');
    const own = () => new Promise((done) => http.get({ host: '127.0.0.1', port, headers: speaks && word ? { authorization: basic } : {} }, (r) => { r.resume(); done(r.statusCode); }));
    let b = ''; process.stdin.setEncoding('utf8'); process.stdin.on('end', () => { fs.appendFileSync(D + '/ends', port + '\\n'); process.exit(0); });
    process.stdin.on('data', async (x) => { b += x; let i; while ((i = b.indexOf('\\n')) >= 0) { const m = JSON.parse(b.slice(0, i)); b = b.slice(i + 1);
      if (m.method === 'initialize') say({ id: m.id, result: { protocolVersion: 1, agentCapabilities: {}, agentInfo: { name: 'OpenCode', ...(V ? { version: V } : {}) } } });
      else if (m.method === 'session/new') { const got = await own(); say(got === 200 ? { id: m.id, result: { sessionId: 'ses_1' } } : { id: m.id, error: { code: -32603, message: 'its own server answered ' + got } }); }
    } });
  });
`);
const asked = (port) => new Promise((done) => { const q = http.get({ host: '127.0.0.1', port }, (r) => { r.resume(); done(r.statusCode); }); q.on('error', (e) => done(e.code)); });

let nth = 0, free = 8; const line = [];   // eight at a time: a wrapper and its agent are two processes
/** one start: what a stranger is answered by the server that stands, whether the conversation opened, how often the agent began, and every byte the wrapper wrote */
const start = async (file, o) => { if (free) free--; else await new Promise((r) => line.push(r)); try { return await one(file, o); } finally { if (line.length) line.shift()(); else free++; } };
const one = async (file, { at = '1.19.6', speaks = true, env = {} } = {}) => {
  const d = path.join(dir, `s${++nth}`); fs.mkdirSync(d); const text = (f) => { try { return fs.readFileSync(path.join(d, f), 'utf8'); } catch { return ''; } };
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(OPENCODE_|VIBESPACE_)/.test(k)));
  const w = spawn(process.execPath, [file, path.join(d, 'w.buf'), path.join(d, 'w.json'), process.execPath, AGENT, d], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...base, ...NAMES, ACP_WEBUI_CWD: d, VIBESPACE_SKIP_AGENT_HOOKS: '1', STANDS_AT: at, SPEAKS: speaks ? '1' : '', ...env } });
  let out = ''; w.stdout.on('data', (x) => { out += x; }); w.stderr.on('data', (x) => { out += x; }); w.stdin.on('error', () => { });
  const gone = new Promise((r) => w.on('close', r)), recs = () => out.slice(0, out.lastIndexOf('\n') + 1).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } });
  const settled = () => recs().some((r) => r.kind === 'session' || (r.kind === 'notice' && r.noticeKind === 'boot-failed'));
  for (let i = 0; i < 2000 && !settled(); i++) await new Promise((r) => setTimeout(r, 10));
  const starts = text('starts').split('\n').filter(Boolean).map((l) => JSON.parse(l)), last = starts.at(-1) || {}, opened = recs().some((r) => r.kind === 'session'), stranger = opened ? await asked(last.port) : null;
  const ended = text('ends').split('\n').filter(Boolean).length;   // before this suite ends the rest
  for (let i = 0; i < 100 && !(text('w.json').includes('ses_1') || !opened); i++) await new Promise((r) => setTimeout(r, 10));   // its file is written a moment later
  w.kill('SIGKILL'); await gone;
  const wrote = out + fs.readdirSync(d).filter((f) => f !== 'starts' && f !== 'ends').map(text).join('\n');
  return { opened, stranger, starts: starts.length, ended, long: String(last.word || '').length, is: sha(last.word), kept: starts.some((s) => s.word && wrote.includes(s.word)), mark: last.mark, said: recs().filter((r) => r.noticeKind === 'own-word-old').map((r) => r.text), facts: recs().find((r) => r.noticeKind === 'own-word-old')?.says, why: opened ? '' : recs().filter((r) => r.kind === 'notice').map((r) => r.text).join(' · ') };
};

ok(show(NAMES.ACP_WEBUI_OWN_WORD.split(' ')) === show(OC.adapterConfig({}).ownWord.names) && NAMES.ACP_WEBUI_OWN_WORD_SINCE === '1.14.34' && !('ACP_WEBUI_OWN_WORD' in told('terminal')), 'a chat of this program is told under which names it reads its word, and from which version on; its terminal opens no server and is told none');

const FIND = ['OWN_WORD.map((n) => process.env[n]).find(Boolean) || ', ''], NONE = redOf('no-word', ['env: { ...process.env, ...ownWord() }, stdio', 'env: { ...process.env }, stdio']), OLD_TOO = redOf('old-ones-too', ['    if (wordGiven) { await startWithoutWord(); init = await hello(); }\n', '']);
const ANY = redOf('its-own-lost', ['!process.env[name] && ', ''], FIND), ANY2 = redOf('its-second-lost', FIND), THERE = redOf('carried', [' && !process.env.VIBESPACE_REMOTE_SID', '']);
const own = { OPENCODE_SERVER_PASSWORD: 'theirs-1' }, second = { OPENCODE_PASSWORD: 'theirs-2' }, there = { VIBESPACE_REMOTE_SID: 'x' };
const [a, b, aRed, two, old, oldRed, edge, before, unnamed, zero, mine, mineRed, mine2, mine2Red, mine2Old, far, farRed, marked] = await Promise.all([
  start(REAL), start(REAL), start(NONE), start(REAL, { at: '2.7.0' }), start(REAL, { at: '1.14.33', speaks: false }), start(OLD_TOO, { at: '1.14.33', speaks: false }), start(REAL, { at: '1.14.34' }), start(REAL, { at: '1.9.99', speaks: false }),
  start(REAL, { at: '' }), start(REAL, { at: '0.0.0-dev-202612290000' }), start(REAL, { env: own }), start(ANY, { env: own }), start(REAL, { env: second }), start(ANY2, { env: second }), start(REAL, { at: '1.14.33', speaks: false, env: second }), start(REAL, { env: there }), start(THERE, { env: there }), start(REAL, { env: { VIBESPACE_HANDED: 'ACP_WEBUI_CWD' } })]);

ok(a.opened && a.stranger === 401 && a.starts === 1 && aRed.opened && aRed.stranger === 200, `the program's own server answers its conversation, and nobody else on this machine: a stranger is told ${a.stranger}; RED (the environment handed on as it is): ${aRed.stranger}`, show({ a, aRed }));
ok(a.long >= 43 && b.long >= 43 && a.is !== b.is, `its word is ${a.long} characters long and a new one at each start`, show({ a, b }));
ok(!a.kept && !b.kept && !old.kept, 'that word is in nothing the wrapper writes: not in its records, its two files or its log', show({ a: a.kept, b: b.kept, old: old.kept }));
ok(two.opened && two.stranger === 401, `the next generation of the program reads it as well (2.7.0): ${two.stranger}`, show(two));
ok(edge.opened && edge.stranger === 401 && edge.starts === 1 && !edge.said.length, 'the first version that speaks with its own server under a word is given one', show(edge));
ok(old.opened && old.starts === 2 && old.ended === 1 && old.stranger === 200 && old.said.length === 1 && !oldRed.opened, `the version before it could not open a conversation under a word (RED: ${oldRed.why}): it is started once more as it always was, the first one gone before, and the chat says so once`, show({ old, oldRed }));
ok(/^This is OpenCode 1\.14\.33\. From 1\.14\.34 on /.test(old.said[0] || '') && show(old.facts) === show({ code: 'acp-own-word', name: 'OpenCode', version: '1.14.33', since: '1.14.34' }), `…in these words, with the facts by which the page says it in the reader's language: ${old.said[0]}`, show(old.facts));
ok(before.opened && before.starts === 2 && before.said.length === 1, 'versions are compared as numbers: 1.9.99 is older too', show(before));
ok(unnamed.opened && unnamed.stranger === 401 && zero.opened && zero.stranger === 401 && !unnamed.said.length && !zero.said.length, 'a build that names no version, or 0.0.0, is taken for a new one', show({ unnamed, zero }));
ok(mine.is === sha('theirs-1') && mineRed.is !== sha('theirs-1'), 'a word that the person set stands; RED (not looked at): another one takes its place', show({ mine, mineRed }));
ok(mine2.is === sha('theirs-2') && mine2.stranger === 401 && mine2Red.is !== sha('theirs-2'), "…by its other name too: the program's first name gets that same word; RED: another one", show({ mine2, mine2Red }));
ok(mine2Old.opened && mine2Old.long === 0 && mine2Old.starts === 2, '…and where the program is too old for it, it is started as it always was', show(mine2Old));
ok(far.long === 0 && far.opened && farRed.long > 0, "for a chat on another machine none is made here: this machine's child is the link to it; RED: one is", show({ far, farRed }));
ok(marked.mark === 'ACP_WEBUI_CWD,OPENCODE_SERVER_PASSWORD' && a.mark === null, 'where the start carries the list of the names VibeSpace wrote, this one is on it', show({ marked: marked.mark, a: a.mark }));

// ── ON ANOTHER MACHINE: the start's own line, run by sh there ──
const RS = require(path.join(REPO, 'src/remote-shell.js')), shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`, bin = path.join(dir, 'bin'); fs.mkdirSync(bin);
fs.writeFileSync(path.join(bin, 'opencode'), '#!/bin/sh\nif [ "$1" = --version ]; then echo asked >> "$ASKED"; [ -n "$STANDS_AT" ] && echo "$STANDS_AT"; exit 0; fi\nprintf "%s|%s|%s\\n" "$OPENCODE_SERVER_PASSWORD" "$VIBESPACE_HANDED" "$*"\n', { mode: 0o755 });
const RSRED = require(M.write('src/remote-shell.js', anchored(fs.readFileSync(path.join(REPO, 'src/remote-shell.js'), 'utf8'), 'END { exit old ? 1 : 0 }', 'END { exit 0 }', 'any-version'), 'any-version'));
const lineOf = (R = RS, names = NAMES) => R.buildRemoteExec({ cwd: dir, shq, pre: `export PATH=${shq(bin)}:"$PATH"; `, browser: R.ownWordThere(names, 'opencode'), parts: ['A=1', 'opencode', 'acp'] });
const run = (line, at, env = {}) => new Promise((done) => { const ASKED = path.join(dir, `asked-${++nth}`), base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(OPENCODE_|VIBESPACE_)/.test(k)));
  execFile('sh', ['-c', line], { env: { ...base, ASKED, STANDS_AT: at, ...env }, timeout: 20000 }, (e, out, err) => { const [word = '', mark = '', argv = ''] = String(out).trim().split('|'); done({ word, mark, argv, err: String(err) + (e ? ` ${e.code}` : ''), asked: fs.existsSync(ASKED) }); }); });
const [r1, r2, rOld, rOldRed, rNew2, rNone, rZero, rOwn, rSecond, rSecondOld, rBare] = await Promise.all([run(lineOf(), '1.19.6'), run(lineOf(), '1.19.6'), run(lineOf(), '1.14.33'), run(lineOf(RSRED), '1.14.33'), run(lineOf(), 'v2.0.1-beta.3'), run(lineOf(), ''), run(lineOf(), '0.0.0-dev'), run(lineOf(), '1.19.6', own), run(lineOf(), '1.19.6', second), run(lineOf(), '1.14.33', second), run(lineOf(RS, {}), '1.19.6')]);
ok(/^[0-9a-f]{64}$/.test(r1.word) && /^[0-9a-f]{64}$/.test(r2.word) && r1.word !== r2.word && r1.argv === 'acp' && r1.err === '', `on another machine its shell makes the word, ${r1.word.length} characters and a new one at each start`, show({ r1: { ...r1, word: r1.word.length }, r2: r2.word.length }));
ok(rBare.word === '' && rBare.mark === 'A,VIBESPACE_SESSION_CWD' && r1.mark === 'A,OPENCODE_SERVER_PASSWORD,VIBESPACE_SESSION_CWD' && RS.ownWordThere({}, 'opencode') === '' && RS.ownWordThere(told('terminal'), 'opencode') === '', "RED (the line of a program that names none): no word is made; the mark of the names VibeSpace wrote has the new one", show({ rBare, mark: r1.mark }));
ok(rOld.word === '' && rOld.argv === 'acp' && rOldRed.word !== '', 'a program there that is too old for it gets none; RED (its version not looked at): it gets one', show({ rOld, rOldRed: rOldRed.word.length }));
ok(rNew2.word.length === 64 && rNone.word.length === 64 && rZero.word.length === 64, 'a newer one, one that names no version and a build of one\'s own are given it', show([rNew2.word.length, rNone.word.length, rZero.word.length]));
ok(rOwn.word === 'theirs-1' && !rOwn.asked && rSecond.word === 'theirs-2' && rSecondOld.word === '', "the person's own word there stands, by either name, and then nobody asks that program anything", show({ rOwn, rSecond, rSecondOld }));
{ const wc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), at = wc.indexOf('if (!data.keeperSid && !data.heldSid) spawnBrowserPre += ownWordThere(sessionSpec.env, rcmdR);'), chat = wc.indexOf('await spawnFor(h).chat(ladderCtx({ h, shq, rcmd: rcmdR, rargs })');
  ok(at > 0 && chat > at && chat - at < 400, "a chat's start on another machine carries that piece, right before its ladder; the way back into a run that stands there does not", show({ at, chat })); }
ok(!/!/.test(RS.ownWordThere(NAMES, 'opencode')) && !lineOf().includes(r1.word), 'the line holds no value, and no character that another shell reads in quotes');

fs.rmSync(dir, { recursive: true, force: true });
report();
