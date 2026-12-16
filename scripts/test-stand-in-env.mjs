#!/usr/bin/env node
// scripts/test-stand-in-env.mjs — THE STAND-IN's ENVIRONMENT, WRITTEN WHOLE AND TAKEN BY ITS CONVERSATION's OWN NAMES, proven on a
// real stand-in (主开发 r13186, lane bl-tests-chrome; the helper: scripts/lib/stand-in-env.mjs).
// THE RED IT CURES: pick 4's box row 3300 at fab9b46e5, test-browser-live-fit. The browser suites' stand-in `claude` wrote its
// environment by a shell redirection (`env > "$F"`: the file exists EMPTY before env fills it). The suite took the FIRST new file the
// moment it existed and read it at once; `vibespace-browser` then said the API address and the credential were missing.
// THE STAND-IN HERE is a real /bin/sh running the suites' own line, old or cured. Its `env` is a STALLED one of the suite's (first
// on its PATH, shell builtins only), which holds the file in three states, each moved on by the suite's own mark (a fact, never a
// clock):
//   · EMPTY (the redirection's moment);
//   · HALF (every name but VIBESPACE_API, which env's own order may put last);
//   · WHOLE.
// The legs:
//   ① THE OLD LINE, read the old way                  RED CONTROL (the row's red): the first new file, read the moment it exists,
//                                                     is EMPTY — both names missing. RED CONTROL (four suites' two-name take): at
//                                                     HALF it takes the file without VIBESPACE_API. The cured look takes neither
//                                                     state; it says each by name and takes the file only WHOLE.
//   ② THE CURED LINE (envWriteLine)                    while env writes, no `.env` file exists (only its `.part`); once it ends,
//                                                     the file is whole and no `.part` is left.
//   ③ ANOTHER START came first                         RED CONTROL: the old read takes another conversation's file; the cured look
//                                                     says it by name and takes the conversation's own when it comes.
//   ④ a file of this conversation's that a suite's own word refuses (`also`), and the names' parse.
// WHAT IT STARTS, AND HOW EACH IS ENDED: two /bin/sh stand-ins, each awaited to its exit in its own leg. Each stalled step also
// ends by a count of its own (400 looks of 50 ms), so a stand-in whose suite died still ends; a stand-in still running at the
// suite's exit is ended by its handle.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { envWriteLine, ownEnvLook, lookWords, envOf, ID_NAME, PART } from './lib/stand-in-env.mjs';

let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Wait on a FACT by looks (never a clock): true once `fact()` holds, else false after `looks` looks `every` ms apart. */
const lookFor = async (fact, looks = 400, every = 20) => { for (let i = 0; i < looks; i++) { if (fact()) return true; await sleep(every); } return fact(); };

const ROOT = scratch('stand-in-env');
const SHADOW = path.join(ROOT, 'shadow');
fs.mkdirSync(SHADOW, { recursive: true });
const SID = '00000000-0000-4000-8000-00000013186a', OTHER = '00000000-0000-4000-8000-00000013186b';
const API = 'http://stand-in.invalid';   // an address of no machine
const TOKEN = ['vs', 'st_'].join('') + 'stand-in-own', OTHER_TOKEN = ['vs', 'st_'].join('') + 'stand-in-other';   // built, never a token-shaped literal
// THE STALLED env: EMPTY until the suite's first mark, then every name but VIBESPACE_API (its own «half» mark after), then the
// rest at the second mark. printf, sleep and `:` only; each wait ends by its own count.
fs.writeFileSync(path.join(SHADOW, 'env'), [
  '#!/bin/sh',
  'i=0; while [ ! -e "$STAND_IN_GO.1" ] && [ $i -lt 400 ]; do sleep 0.05; i=$((i+1)); done',
  `printf '%s=%s\\n' ${ID_NAME} "$${ID_NAME}" AGENT_BROWSER_SESSION "$AGENT_BROWSER_SESSION" VIBESPACE_SESSION_TOKEN "$VIBESPACE_SESSION_TOKEN"`,
  ': > "$STAND_IN_GO.half"',
  'i=0; while [ ! -e "$STAND_IN_GO.2" ] && [ $i -lt 400 ]; do sleep 0.05; i=$((i+1)); done',
  `printf '%s=%s\\n' VIBESPACE_API "$VIBESPACE_API"`,
  '',
].join('\n'), { mode: 0o755 });

const live = new Set();
process.on('exit', () => { for (const c of live) { try { c.kill('SIGKILL'); } catch { } } });
/** A real stand-in running `line` in `dir`, its environment the conversation's (the stalled env first on its PATH). */
function standIn(line, dir, go) {
  const c = spawn('/bin/sh', ['-c', line], { cwd: dir, stdio: 'ignore', env: { PATH: `${SHADOW}:/usr/bin:/bin`, STAND_IN_GO: go, [ID_NAME]: SID, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: TOKEN, AGENT_BROWSER_SESSION: 'vs-bk-stand-in' } });
  live.add(c);
  const ended = new Promise((r) => { c.once('exit', (code) => { live.delete(c); r(code); }); c.once('error', () => { live.delete(c); r(null); }); });
  return { pid: c.pid, ended };
}
/** THE OLD READ, as test-browser-live-fit took it: the first new `.env` file, read the moment it exists. */
const oldRead = (dir, before) => { const f = fs.readdirSync(dir).find((x) => !before.has(x) && x.endsWith('.env')); if (!f) return null; const senv = envOf(fs.readFileSync(path.join(dir, f), 'utf8')); return { f, api: senv.VIBESPACE_API, token: senv.VIBESPACE_SESSION_TOKEN }; };
/** THE TWO-NAME TAKE, as four suites took it: the first new `.env` file that holds AGENT_BROWSER_SESSION= and VIBESPACE_SESSION_TOKEN=. */
const twoNameRead = (dir, before) => { for (const f of fs.readdirSync(dir)) { if (before.has(f) || !f.endsWith('.env')) continue; let t = ''; try { t = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; } if (/^AGENT_BROWSER_SESSION=/m.test(t) && /^VIBESPACE_SESSION_TOKEN=/m.test(t)) { const e = envOf(t); return { f, api: e.VIBESPACE_API, token: e.VIBESPACE_SESSION_TOKEN }; } } return null; };
/** What a failing leg shows of a read: the file and whether each name is there (never a value). */
const shown = (r) => r && { f: r.f, api: r.api === undefined ? 'missing' : 'present', token: r.token === undefined ? 'missing' : r.token === TOKEN ? 'the own' : r.token === OTHER_TOKEN ? 'another' : 'unknown' };
const lookShown = (l) => l && { file: l.file, said: l.said };
const ASK = { names: ['VIBESPACE_API', 'VIBESPACE_SESSION_TOKEN', 'AGENT_BROWSER_SESSION'] };

console.log('① THE OLD LINE (`env > "$F"`), read the old way and the cured way');
{
  const dir = path.join(ROOT, 'old'), go = path.join(ROOT, 'go-old'); fs.mkdirSync(dir);
  const before = new Set(fs.readdirSync(dir));
  const s = standIn(`env > "${dir}/$$.env"`, dir, go), F = `${s.pid}.env`;
  const made = await lookFor(() => fs.existsSync(path.join(dir, F)));
  const old0 = oldRead(dir, before), look0 = ownEnvLook(dir, SID, { before, ...ASK });
  ok(made && gateOf(old0) && old0.f === F && old0.api === undefined && old0.token === undefined, `RED CONTROL (row 3300): the old read takes the file the moment it exists — EMPTY, VIBESPACE_API and VIBESPACE_SESSION_TOKEN missing (${old0 ? old0.f : 'no file'})`, { made, old0: shown(old0) });
  ok(look0.file === null && lookWords(look0) === `${F}: empty`, `the cured look takes no file while it is empty, and says so: «${lookWords(look0)}»`, lookShown(look0));
  fs.writeFileSync(go + '.1', '');
  const half = await lookFor(() => fs.existsSync(go + '.half'));
  const two1 = twoNameRead(dir, before), look1 = ownEnvLook(dir, SID, { before, ...ASK });
  ok(half && gateOf(two1) && two1.f === F && two1.api === undefined && two1.token === TOKEN, 'RED CONTROL (the two-name take of four suites): HALF written, it takes the file without VIBESPACE_API', { half, two1: shown(two1) });
  ok(look1.file === null && lookWords(look1) === `${F}: this conversation's, without VIBESPACE_API`, `the cured look takes no half-written file, and says what it lacks: «${lookWords(look1)}»`, lookShown(look1));
  fs.writeFileSync(go + '.2', '');
  const code = await s.ended;
  const look2 = ownEnvLook(dir, SID, { before, ...ASK });
  ok(code === 0 && look2.file === F && look2.env.VIBESPACE_API === API && look2.env.VIBESPACE_SESSION_TOKEN === TOKEN && look2.env.AGENT_BROWSER_SESSION === 'vs-bk-stand-in', 'WHOLE, the cured look takes it, every name asked in it (the stand-in ended 0)', { code, file: look2.file, said: look2.said });
}

console.log('② THE CURED LINE (envWriteLine): a file that exists is whole');
{
  const dir = path.join(ROOT, 'cured'), go = path.join(ROOT, 'go-cured'); fs.mkdirSync(dir);
  const before = new Set(fs.readdirSync(dir));
  const s = standIn(envWriteLine(dir), dir, go), F = `${s.pid}.env`;
  const writing = await lookFor(() => fs.existsSync(path.join(dir, F + PART)));
  const empty = { old: oldRead(dir, before), look: ownEnvLook(dir, SID, { before, ...ASK }), there: fs.existsSync(path.join(dir, F)) };
  ok(writing && empty.old === null && empty.look.file === null && empty.look.said.length === 0 && empty.there === false, 'while env has written NOTHING, only its .part exists: the old read finds no file, the cured look neither, and says nothing of the .part', { old: shown(empty.old), look: lookShown(empty.look), there: empty.there });
  fs.writeFileSync(go + '.1', '');
  const half = await lookFor(() => fs.existsSync(go + '.half'));
  const mid = { old: oldRead(dir, before), two: twoNameRead(dir, before), look: ownEnvLook(dir, SID, { before, ...ASK }), there: fs.existsSync(path.join(dir, F)) };
  ok(half && mid.old === null && mid.two === null && mid.look.file === null && mid.there === false, 'HALF written: still no .env file — no read of any form can take a half-written one', { old: shown(mid.old), two: shown(mid.two), look: lookShown(mid.look), there: mid.there });
  fs.writeFileSync(go + '.2', '');
  const code = await s.ended;
  const look = ownEnvLook(dir, SID, { before, ...ASK }), old = oldRead(dir, before);
  ok(code === 0 && look.file === F && look.env.VIBESPACE_API === API && gateOf(old) && old.token === TOKEN && !fs.existsSync(path.join(dir, F + PART)), 'once env ends, the file is renamed WHOLE (no .part left): every read takes every name — the stand-in ended 0', { code, file: look.file, part: fs.existsSync(path.join(dir, F + PART)) });
}

console.log('③ ANOTHER START came first (a stand-in writes for every start with an output format)');
{
  const dir = path.join(ROOT, 'other'); fs.mkdirSync(dir);
  const before = new Set(fs.readdirSync(dir));
  const whole = (id, token) => `${id ? `${ID_NAME}=${id}\n` : ''}VIBESPACE_API=${API}\nVIBESPACE_SESSION_TOKEN=${token}\nAGENT_BROWSER_SESSION=vs-bk-x\n`;
  fs.writeFileSync(path.join(dir, '7001.env'), whole(OTHER, OTHER_TOKEN));
  fs.writeFileSync(path.join(dir, '7002.env'), whole('', OTHER_TOKEN));
  const old = oldRead(dir, before), look = ownEnvLook(dir, SID, { before, ...ASK });
  ok(gateOf(old) && old.token === OTHER_TOKEN, `RED CONTROL: the old read takes a file of ANOTHER start — another credential than the conversation's own (${old && old.f})`, shown(old));
  ok(look.file === null && lookWords(look) === `7001.env: another conversation's (${ID_NAME} ${OTHER}); 7002.env: names no conversation (no ${ID_NAME})`, `the cured look takes neither and says each by name: «${lookWords(look)}»`, lookShown(look));
  fs.writeFileSync(path.join(dir, '7003.env'), whole(SID, TOKEN));
  const own = ownEnvLook(dir, SID, { before, ...ASK });
  ok(own.file === '7003.env' && own.env.VIBESPACE_SESSION_TOKEN === TOKEN && own.said.length === 2, 'the conversation\'s own file, when it comes, is the one taken — its own credential — the other two still said', { file: own.file, said: own.said });
}

console.log('④ a suite\'s own word on a file of this conversation\'s; the names\' parse; the folder unread');
{
  const dir = path.join(ROOT, 'also'); fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, '8001.env'), `${ID_NAME}=${SID}\nVIBESPACE_API=${API}\nVIBESPACE_SESSION_TOKEN=${TOKEN}\nAGENT_BROWSER_SESSION=plain\n`);
  const also = (env) => (/^vs-bk-/.test(env.AGENT_BROWSER_SESSION) ? null : 'its AGENT_BROWSER_SESSION not a browser key (vs-bk-…)');
  const refused = ownEnvLook(dir, SID, { ...ASK, also });
  ok(refused.file === null && lookWords(refused) === '8001.env: this conversation\'s, its AGENT_BROWSER_SESSION not a browser key (vs-bk-…)', `a file the suite's own word refuses is said with that word: «${lookWords(refused)}»`, lookShown(refused));
  const e = envOf('A=1\nB=x=y\n=z\nnoequals\nC=\n');
  ok(e.A === '1' && e.B === 'x=y' && e.C === '' && Object.keys(e).length === 3, 'a value keeps an = of its own; a line with no name or no = is no name', e);
  const gone = ownEnvLook(path.join(ROOT, 'no-such-folder'), SID);
  ok(gone.file === null && verdictOf(/^the folder no-such-folder not read \(ENOENT\)$/.test(lookWords(gone))), `a folder that cannot be read is said: «${lookWords(gone)}»`, gone);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
