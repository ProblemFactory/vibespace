#!/usr/bin/env node
// ONE ROAD FOR OLDER MESSAGES, ON A REAL PAGE (主开发 r17700 / r17789; the laws of its asks by E7's rounds, r9141 to r16897, each named at its scene). A scratch hub (hub-boot.mjs) with a
// stand-in `claude` (no vendor, VS_NO_REAL_CLI) and headless Chrome over raw CDP; conversations opened by the page's own resume road and attached by its own reconnect road. This run's
// copy of src/adapters/codex.js has the first load's two bounds lowered to 16 and 48 KiB, so that a conversation of seven hundred short messages is loaded in part, as one of 34 MiB is.
//   E — A CONVERSATION HELD WHOLE ASKS FOR NO READING OF ITS FILE: at its open, at a step up (real wheel gestures, to its first message), at a jump on its map and at a search's landing every
//       page is asked by its place in the hub's list, and what is asked of the file's lines (the map, the walk) is answered «none» (with no read: test-history-at §2). The search's own look-up
//       reads the file, as every conversation's (E5). CONTROL: the same hit without its place in the list is read by its line
//   P — ONE LOADED IN PART: by place while the list has older messages, by the file's lines above it, to the first message: each message once, each ask with the session and the mark of its file
//   both: a page that waits longer than a second shows that it is being read, and as it lands no card moves
//   J / K1 / M1 — A POSITION NAMES ITS FILE (r9479 law 1): the hub's marks; the stand-in's resume speaks under a NEW id (the hub's own adoption). Its file holds the same messages: the page goes
//       on by the record it stands at; it holds others: the row says that the history moved, with its press «Open again» (by the keyboard: the window's own reload). RED M1r: an ask with no mark
//   M2 — a redraw forgets the start and learns it again before a line is asked by it (r9822; REDS: the forget planted away)
//   T / TS / D — a press on a map of another file: the hub refuses it, the map is asked again and the press is made once more, by itself, and lands (主开发 r17893); refused again (T2), and a search's
//       jump at once: it lands nowhere, the sentence said after the map (REDS TR, TSr: the landing by time); the jumped view's newer page on a moved file: the final row, kept over a passing status, back after a passing error, gone at a landing; the row opaque
//   R / N — a start asked for while a jump lands writes nothing (RED Rr); an answer with no start: nothing said, asked again after 5 s and not before
//   THE TABLE (r10016 / r10339) — each door (the scroll up, the scroll up in a jumped view, its newer page, the start, the map's jump, the search's, the row's press) against each thing that can
//       land during its wait (an adoption, a redraw, a second jump, nothing), the refusal the route can answer, and both orders of two jumps; its axes read out of the code
//   L — a real turn: the reply's card learns its file line (src/server/card-lines.js); the search's press on that card, which the hub's list holds, goes by its place, with the words in the box and
//       the open ask kept; the load row of two presses in quick succession (r11889 F1)
// Not here: a start later than its conversation (the floor: test-chat-floor-chrome); the pages the hub draws by itself and a page that fails (test-chat-paging §4i, test-chat-first-hold §4j).
// EVERY WAIT IS ON THE FACT IT JUDGES (主开发 r4340 law 1): its bound is generous and its expiry is a named harness line.
// Run: node scripts/test-history-at-chrome.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9515): THE ONE SCRUB of the browser's start
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check(${n}): the condition must be a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const waitFor = async (what, fn, ms = 30000, step = 200) => { const v = await until(fn, ms, step); if (v == null) { failed++; console.error(`  ✗ HARNESS: the wait for ${what} expired after ${Math.round(ms / 1000)} s`); } return v; };   // r4340 law 1
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const root = mintRoot('history-at'), wt = path.join(root, 't');
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
// the browser's own temp and runtime folders under the run (record 3246's form): its start never takes the session's (B-1279, r9515)
const RUN_TMP = path.join(root, 'tmp'), RUN_XDG = path.join(root, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const chromeRoot = scratch('history-at-chrome');
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const NOW = Date.now(), DAY = 86400e3;
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
// each conversation: its session, its title, how many messages and how long they are, its uuids' own hex block. «e» is short enough to be held whole; the others are loaded in part
const TALKS = { e: ['e7e001', 'Echo held whole', 160, 0, 'e'], lp: ['e7e002', 'Lima loaded in part', 2400, 1, 'f'], lr: ['e7e003', 'Lima as a Resume leaves it', 2400, 1, 'd'], ko: ['e7d00b', 'Kilo goes on in a copy', 700, 1, '8'], jo: ['e7d00d', 'Juliet, its marks', 700, 1, '0'], jr: ['e7d00e', 'Juliet, a file replaced', 700, 1, '0'],
  ma: ['e7d010', 'Mike goes on in another file', 700, 1, '1'], mb: ['e7d011', 'Mike, an ask with no mark', 700, 1, '1'], mc: ['e7d012', 'Mike drawn again', 700, 1, '2'], md: ['e7d013', 'Mike drawn again, nothing forgotten', 700, 1, '2'],
  me: ['e7d014', 'Mike opened again', 700, 1, '3'], mf: ['e7d015', 'Mike opened again, nothing forgotten', 700, 1, '3'], mt: ['e7d016', 'Tango on an old map', 700, 1, '4'], mv: ['e7d01d', 'Tango on an old map, no check', 700, 1, '4'], mw: ['e7d031', 'Tango on a map that stays old', 700, 1, '4'], mu: ['e7d017', 'Delta, a jumped view', 700, 1, '4'],
  r: ['e7d009', 'Romeo jumps meanwhile', 700, 1, '6'], rr: ['e7d00a', 'Romeo, no check', 700, 1, '7'], mn: ['e7d01a', 'November has no start', 700, 1, '6'], sa: ['e7d01e', 'Sierra searches a moved file', 700, 1, '4'], sb: ['e7d01f', 'Sierra searches it, no check', 700, 1, '4'],
  ln: ['e7d030', 'Lima learns its lines', 700, 1, '6'] };
const SIDS = {}, TITLES = {}, HEX = { na: '9', nb: '9' }, RECS = {};   // na, nb: the records of the two other files, none of their parents' ids
for (const [k, [n, title, , , hex]] of Object.entries(TALKS)) { SIDS[k] = fixtureSid(n); TITLES[k] = title; HEX[k] = hex; }
// the ids the stand-in's resume of these four says in the end (the hub's own adoption, claude-stream-json.js), once the suite lets it speak
const ADOPT_DIR = path.join(fakeHome, 'adopt'); fs.mkdirSync(ADOPT_DIR, { recursive: true });
const NEW_ID = { ma: fixtureSid('e7d01b'), mb: fixtureSid('e7d01c'), jo: fixtureSid('e7d00f'), ko: fixtureSid('e7d00c') };
for (const k of Object.keys(NEW_ID)) fs.writeFileSync(path.join(ADOPT_DIR, SIDS[k] + '.to'), NEW_ID[k]);
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'history-at') : null;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// THE FIRST LOAD's TWO BOUNDS, LOWERED IN THIS RUN's COPY: a file of up to 64 KiB is loaded whole, of a longer one the last 48 KiB, by the product's own reads
const LOADER = path.join(wt, 'src/adapters/codex.js'), BOUNDS = [['const JSONL_HEAD_BYTES = 2 * 1024 * 1024;', 'const JSONL_HEAD_BYTES = 16 * 1024;'], ['const JSONL_TAIL_BYTES = 32 * 1024 * 1024;', 'const JSONL_TAIL_BYTES = 48 * 1024;']], WHOLE_AT = 64 * 1024;
{ const was = fs.readFileSync(LOADER, 'utf8'); check('the two bounds of the first load stand once each in the loader (this run\'s copy lowers them)', BOUNDS.every(([a]) => was.split(a).length === 2)); fs.writeFileSync(LOADER, BOUNDS.reduce((s, [a, b]) => s.replace(a, b), was)); }
// THE LINE A HUB WRITES TO EVERY OPEN CHAT 60 s AFTER ITS START, by its own function, ASKED FOR HERE (this run's copy looks for a file in place of that clock): so it falls into the scene of M1r in every run, not into whichever stands open then
const LINES = path.join(wt, 'src/server/jobs-wiring.js'), BY_CLOCK = 'const t2 = setTimeout(pushAcceptToLiveSessions, 60_000);', LINE_NOW = path.join(ADOPT_DIR, 'settings-line');
{ const was = fs.readFileSync(LINES, 'utf8'); check('the settings line of the 60th second stands once in the hub (this run\'s copy asks for it by a file)', was.split(BY_CLOCK).length === 2);
  fs.writeFileSync(LINES, was.replace(BY_CLOCK, () => `const t2 = setInterval(() => { const at = ${JSON.stringify(LINE_NOW)}, fsHere = require('fs'); if (fsHere.existsSync(at)) { pushAcceptToLiveSessions(); fsHere.unlinkSync(at); } }, 100);`)); }
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });

// THE STAND-IN CLAUDE: init with the id it resumes, then idles (exec keeps its pid)
// 主开发 r14403 (1), a speed unit of the heavy tier: its init comes AT ONCE — the 1 s sleep it carried (from this file's first commit,
// as the stand-ins of other suites carry it) was no fact any leg waits on: every open waits on the create's and the attach's answers,
// the view taking them, stillness and the drawn window; the adoption scenes wait on their own files (the .go files)
// It speaks for the conversation it says in that init, in every message; and a line that sets something is answered by its receipt, with no message, as the program does
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
out="$sid"; if [ -f "${ADOPT_DIR}/$sid.to" ]; then while [ ! -f "${ADOPT_DIR}/$sid.go" ]; do sleep 0.2; done; out=$(cat "${ADOPT_DIR}/$sid.to"); fi
case " $* " in *" --output-format "*) printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$out" "$PWD";; esac
sid="$out"
n=0
while IFS= read -r line; do
  case "$line" in *'"type":"control_request"'*)
    printf '%s\\n' "$sid" >> "${ADOPT_DIR}/receipts"
    printf '{"type":"control_response","response":{"subtype":"success","request_id":"%s","response":{}}}\\n' "$(printf '%s' "$line" | sed 's/.*"request_id":"\\([^"]*\\)".*/\\1/')"
    continue;;
  esac
  n=$((n+1)); ts=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
  case "$line" in *OPEN-ASK*)
    arec="{\\"type\\":\\"assistant\\",\\"uuid\\":\\"a-ask-$n-$sid\\",\\"timestamp\\":\\"$ts\\",\\"sessionId\\":\\"$sid\\",\\"cwd\\":\\"$PWD\\",\\"session_id\\":\\"$sid\\",\\"message\\":{\\"id\\":\\"msg_ask_$n\\",\\"role\\":\\"assistant\\",\\"model\\":\\"claude-fable-5\\",\\"content\\":[{\\"type\\":\\"tool_use\\",\\"id\\":\\"toolu_ask_$n\\",\\"name\\":\\"Bash\\",\\"input\\":{\\"command\\":\\"ls\\"}}]}}"
    printf '%s\\n' "$arec" >> ${JSON.stringify(path.join(fakeHome, '.claude', 'projects'))}"/$(printf '%s' "$PWD" | sed 's#[/._]#-#g')/$sid.jsonl"
    printf '%s\\n' "$arec"
    printf '{"type":"control_request","request_id":"ask-%s","request":{"subtype":"can_use_tool","tool_name":"Bash","input":{"command":"ls"},"tool_use_id":"toolu_ask_%s"}}\\n' "$n" "$n"
    continue;;
  esac
  rec="{\\"type\\":\\"assistant\\",\\"uuid\\":\\"a-reply-$n-$sid\\",\\"timestamp\\":\\"$ts\\",\\"sessionId\\":\\"$sid\\",\\"cwd\\":\\"$PWD\\",\\"session_id\\":\\"$sid\\",\\"message\\":{\\"id\\":\\"msg_reply_$n\\",\\"role\\":\\"assistant\\",\\"model\\":\\"claude-fable-5\\",\\"content\\":[{\\"type\\":\\"text\\",\\"text\\":\\"REPLY-after-let-go $n\\"}]}}"
  printf '%s\\n' "$rec" >> ${JSON.stringify(path.join(fakeHome, '.claude', 'projects'))}"/$(printf '%s' "$PWD" | sed 's#[/._]#-#g')/$sid.jsonl"
  printf '%s\\n' "$rec"
  printf '{"type":"result","subtype":"success","session_id":"%s","duration_ms":10,"total_cost_usd":0,"is_error":false}\\n' "$sid"
done
exec sleep 900
`, { mode: 0o755 });
// …RUN ALONE, with no hub. RED: the stand-in as it was answered such a line (LINES above) with a message of the conversation it had LEFT, and one second later the hub held the window as that one's again, whichever scene
// was open then: M1r's page asked the old file (the hosted run 52219273801, both tries)
{
  const whole = fs.readFileSync(FAKE_CLAUDE, 'utf8'), ended = whole.replace('exec sleep 900', 'exit 0'), dir = path.join(fakeHome, 'alone'), was = fixtureSid('e7d0f1'), is = fixtureSid('e7d0f2'); fs.mkdirSync(dir);
  for (const [end, text] of [['.to', is], ['.go', '1']]) fs.writeFileSync(path.join(ADOPT_DIR, was + end), text);
  const lines = [{ type: 'control_request', request_id: 'vs-csi-1', request: { subtype: 'apply_flag_settings', settings: { crossSessionInbound: 'accept' } } }, { type: 'user', message: { role: 'user', content: 'Go on' } }].map((l) => JSON.stringify(l) + '\n').join('');
  const says = (name, text) => { const bin = path.join(dir, name); fs.writeFileSync(bin, text, { mode: 0o755 });
    return execSync(`'${bin}' --resume ${was} --output-format stream-json`, { cwd: dir, input: lines, encoding: 'utf8', timeout: 20000, stdio: ['pipe', 'pipe', 'ignore'] }).split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((x) => (x.type === 'control_response' ? `receipt ${x.response.request_id}` : `${x.type} ${x.session_id === is ? 'new' : x.session_id === was ? 'old' : 'nobody'}`)).join(', '); };
  const now = says('now', ended), before = ended.replace('\nsid="$out"\n', '\n').replace(/\n  case "\$line" in \*'"type":"control_request"'[\s\S]*?\n  esac/, ''), old = says('before', before);
  check(`the stand-in, gone on in a new conversation: a line that sets something gets its receipt and no message, and what it says names the new one («${now}»)`, ended !== whole && now === 'system new, receipt vs-csi-1, assistant new, result new', { now });
  check(`…RED CONTROL (as it was): it answers that line with a message of the conversation it had left («${old}»)`, before.length < ended.length - 200 && old === 'system new, assistant old, result old, assistant old, result old', { old });
}

// THE HISTORIES: every record with a REAL uuid (the id column reads «"uuid":"<36>"»), each message saying its number and whose it is
const CWD = path.join(fakeHome, 'work', 'planning'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const uuidOf = (tag, i) => `e7${HEX[tag]}00000-0000-4000-8000-1${String(i).padStart(11, '0')}`;   // (none ends in …-000000000001: the stream's stand-in, whose card never learns its line)
const rec = (sid, tag, i, role, text) => (role === 'user'
  ? { type: 'user', uuid: uuidOf(tag, i), timestamp: new Date(NOW - 2 * DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: uuidOf(tag, i), timestamp: new Date(NOW - 2 * DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { id: `msg_${tag}_${i}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }] } });
const PARA = 'The outline keeps its sections in the order the team reads them, each with its owner, its open questions and the date it is due. ';
const many = (sid, tag, n, paras) => Array.from({ length: n }, (_, k) => { const i = k + 1; return rec(sid, tag, i, i % 2 ? 'user' : 'assistant', `${i % 2 ? 'Question' : 'Answer'} ${i} of ${tag}: ${PARA.repeat(paras)}`); });
for (const [k, [, , n, paras]] of Object.entries(TALKS)) RECS[k] = many(SIDS[k], k, n, paras);
const jsonl = (rs) => rs.map((r) => JSON.stringify(r)).join('\n') + '\n';
// what the adopted ids' files hold: «jo» and «ko» the same messages (as the program writes a conversation it goes on with), «ma» and «mb» others, under ids of their own
for (const k of ['jo', 'ko']) fs.writeFileSync(path.join(projDir, NEW_ID[k] + '.jsonl'), jsonl(RECS[k].map((r) => ({ ...r, sessionId: NEW_ID[k] }))));
for (const [k, tag] of [['ma', 'na'], ['mb', 'nb']]) fs.writeFileSync(path.join(projDir, NEW_ID[k] + '.jsonl'), jsonl(many(NEW_ID[k], tag, 40, 8)));
// 主开发 r10016 (b) THE TABLE: one 700-record conversation a cell — each door against each thing that can land during its wait — and one
// a cell the red reading (today's judge) reads; an ADOPT cell's conversation is adopted by the stand-in under a new id whose file holds
// other ids (its words «of x<key>»)
// 主开发 r10339 (3) THE TABLE's AXES ARE READ FROM THE CODE (the tree under test): (a) THE REPLIES — every refusal name the route's history-gap handler can answer; (b) THE DOORS — every door
// an ask of the page records (`_askRecord('<door>'` in the page's two files; that every ask has its record: test-history-at §5b); (c) THE ORDER — a door whose asks go one at a time names its
// LATCH, read in its function; any other door gets both orders. A reply name or a door with no row is RED; a cell that cannot form is on THE NAMED LIST with its why, the why's own line read in the code
const SRC = (rel) => fs.readFileSync(path.join(repo, rel), 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a); if (i < 0) return ''; const j = s.indexOf(b, i + a.length); return s.slice(i, j < 0 ? undefined : j); };
const axesOf = ({ route, seek, view }) => {
  const handler = between(route, "router.get('/api/session-history-gap'", 'router.get(');
  return { replies: [...new Set([...handler.matchAll(/refused: '([a-z][a-z-]*)'/g)].map((m) => m[1]))].sort(), doors: [...new Set([...`${seek}\n${view}`.matchAll(/_askRecord(?:\?\.)?\('([a-z]+)'/g)].map((m) => m[1]))].sort(), handlerChars: handler.length };
};
const CODE = { route: SRC('src/routes/sessions.js'), service: SRC('src/transcript-service.js'), seek: SRC('src/lib/chat-view-seek.js'), view: SRC('src/lib/chat-view.js') };
const AXES = axesOf(CODE);
const TDOORS = ['UP', 'JUP', 'LATER', 'INFO', 'MAP', 'SEARCH', 'PRESS'], TLANDS = ['ADOPT', 'REDRAW', 'JUMP2', 'NONE'];
const DOOR_OF = { UP: 'up', JUP: 'up', LATER: 'later', INFO: 'info', MAP: 'tele', SEARCH: 'tele', PRESS: 'probe' };
const RCODE = { 'file-moved': 'FM', 'resident-moved': 'RM' };   // a reply name → its column (a name with none is RED)
// …and `history-at-off` is the answer to a word that only a page of before 2.369.462 sends (`at=1`): no ask of this page carries it, so no cell has it (the answer itself: test-history-at §5)
const OLD_WORD = 'history-at-off', sendsOldWord = (code) => /[?&]at=1\b/.test(code.seek + code.view);
const TREPLY = [['UP', 'FM'], ['JUP', 'FM'], ['LATER', 'FM'], ['MAP', 'FM'], ['SEARCH', 'FM']];
const TORDER = ['MAP', 'SEARCH'];   // (c) the doors two of whose asks can be in flight at once (the minimap drag, two quick search presses)
// THE NAMED LIST: each cell that cannot form, its why, and the line(s) of the code that make it so (a moved line makes the entry RED)
// 主开发 r17429: `resident-moved` (B-1309 step A3: a file landed over the copy of a paired machine's conversation that the window was drawn from) forms in no cell of this table: the hub says it
// of a paired machine's conversation alone, and these are the hub's own. ONE LINE hears the name for every door (_gapFetch), counts the copy moved BEFORE the door has its reply, and has the
// window drawn again, once a mark. Each door then finds its own record of no use and ends there, ahead of its row for a read that failed: `why` says what it leaves, `pins` hold the line and
// that it stands `before` that row. That hearing runs in scripts/test-hidden-view-suspend.mjs (⑦, step A3), the hub's word in scripts/test-copy-landing-windows.mjs
const MOVED_COPY = [
  { file: 'route', text: 'if (ref.host && await transcripts.copyMoved(ref)) return movedOut();' }, { file: 'service', text: 'since: ref.host && ref.byAgent !== true && ' }, { file: 'service', text: 'const copyMovedNow = (r) => r.since !== null && ' },
  { file: 'view', text: "if (askedWith && data?.refused === 'resident-moved') { this._residentMoved(askedWith); return { ok: false, error: data.refused, code: data.refused }; }" },
  { file: 'view', text: 'if (paired) this._copyRedraws = (this._copyRedraws || 0) + 1;', before: 'if (this._residentMovedFor === this._residentMark || this._copyStands === null) return;' },
  { file: 'view', text: 'if (paired) { if (this._readOnly) this._onCopyMoved(); else this._onHistoryLetGo(); return; }' },
  { file: 'seek', text: 'if (this._disposed || (rec && (rec.copies || 0) !== (this._copyRedraws || 0))) return false;', before: 'if (!rec) return true;' },
];
const OF_COPY = 'said of a paired machine\'s conversation alone. The window is drawn again from the new file, and ';
const TELE_STALE = { file: 'seek', text: "this._trace?.('teleport:stale', { line, newer: newer ? 1 : 0 }); this._lastTeleportRefused = true; return null;", before: "this._trace?.('teleport:fail', { line, why: 'fetch' });" };
const UP_STALE = [{ file: 'seek', text: "|| !this._askStill(recI)) { this._trace?.('gapUp:stale', { after: 'info' }); return; }", before: 'if (!info.ok) { failed(true, info.code); return; }' }, { file: 'seek', text: "if (!this._askStill(rec)) { this._trace?.('gapUp:stale', { record: 1 }); return; }", before: "if (!r.ok) { this._trace?.('gapUp:fail', { why: 'fetch', code: r.code || null });" }];
const NAMED = [
  { d: 'UP', col: 'RM', why: `${OF_COPY}the older page writes nothing: no card, no row, its latch let go`, pins: [...MOVED_COPY, ...UP_STALE] },
  { d: 'JUP', col: 'RM', why: `${OF_COPY}a jumped view's older page, the same function, writes nothing: the slab it stood above goes with that redraw`, pins: [...MOVED_COPY, ...UP_STALE] },
  { d: 'LATER', col: 'RM', why: `${OF_COPY}the newer page writes nothing: no card, no row, and its cursor stays where it was`, pins: [...MOVED_COPY, { file: 'seek', text: "if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }", before: "this._trace?.('gapDown:fail', { cursor: this._gapCursorDown });" }] },
  { d: 'INFO', col: 'RM', why: `${OF_COPY}no start is written and nothing more asked by it; asked by a For-you press (_listFromFirst) it is «not known»`, pins: [...MOVED_COPY, UP_STALE[0], { file: 'seek', text: 'gap = this._askStill(rec) && r.ok && r.data ? r.data.gap : undefined;' }] },
  { d: 'MAP', col: 'RM', why: `${OF_COPY}the page that came is not laid, as one that any redraw crossed; the press is made once more, by the map as it is then: never on a line of the old file`, pins: [...MOVED_COPY, TELE_STALE] },
  { d: 'SEARCH', col: 'RM', why: `${OF_COPY}the hit's jump lands nowhere, as one that any redraw crossed: never on a line of the old file`, pins: [...MOVED_COPY, TELE_STALE] },
  { d: 'PRESS', col: 'RM', why: `${OF_COPY}the map's probe writes no map and no start, and is no failed one: the redraw sends its own`, pins: [...MOVED_COPY, { file: 'view', text: "if (!still(rec, { jumps: false })) { crossed = true; this._trace?.('probe:stale', {}); return; }", before: 'if (r.ok || !again) this._gapProbeFailed = ' }] },
  { d: 'INFO', col: 'FM', why: 'an info ask is answered before the file check', pins: [{ file: 'route', text: 'if (req.query.info) return res.json({ gap });\n    // law 1: a line of ANOTHER file is never read as this one\'s' }] },
  { d: 'PRESS', col: 'FM', why: 'the map\'s probe carries no file mark', pins: [{ file: 'view', text: '&fullturnmap=1${this._gapSidQ()}${press ? \'&press=1\' : \'\'}`);' }] },
  { d: 'UP', col: 'ORDER', why: 'one older page at a time: the sentinel\'s latch', pins: [{ file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'JUP', col: 'ORDER', why: 'one older page at a time: the sentinel\'s latch', pins: [{ file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'LATER', col: 'ORDER', why: 'its latch is its automatic caller\'s (_maybeSeekLater); its own Retry calls it directly and skips the latch — the row stands 6 s, the automatic caller waits 5 s, so in that last second two can overlap, and law (1) decides it: the newer by its door\'s send count stands', pins: [{ file: 'seek', text: 'if (!this._teleported || this._gapDownLoading) return;' }, { file: 'seek', text: 'retry: () => { this._gapDownIdleUntil = 0; this._loadLaterGap(); },' }] },
  { d: 'INFO', col: 'ORDER', why: 'the start is asked from two places: the older page\'s own ask, inside that page\'s latch, and the press on a For-you item whose record is not in the list (_listFromFirst), which writes no start (scripts/test-history-at.mjs §5b); a newer list makes either of no use', pins: [{ file: 'seek', text: 'const recI = this._askRecord(\'info\');' }, { file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'PRESS', col: 'ORDER', why: 'a probe in flight blocks another while its record stands', pins: [{ file: 'view', text: 'if (this._gapMinimapLoading && still(this._gapMinimapLoading, { jumps: false })) return;' }] },
];
// the census over the axes → its reds (empty: every reply name and every door has a row, every door its order, every named why stands)
const axesCensus = (axes, code) => {
  const red = [];
  if (sendsOldWord(code)) red.push(`an ask of the page carries the word of the road that is gone (${OLD_WORD})`);
  for (const name of axes.replies) if (name !== OLD_WORD) for (const d of TDOORS) { const col = RCODE[name]; if (!col || !(TREPLY.some(([x, y]) => x === d && y === col) || NAMED.some((n) => n.d === d && n.col === col))) red.push(`the reply «${name}» has no row for ${d}`); }
  for (const door of axes.doors) if (!Object.values(DOOR_OF).includes(door)) red.push(`the door «${door}» has no row`);
  for (const d of TDOORS) if (!TORDER.includes(d) && !NAMED.some((n) => n.d === d && n.col === 'ORDER')) red.push(`${d} has no order (neither both orders nor a named latch)`);
  for (const n of NAMED) for (const p of n.pins) {
    const at = code[p.file].indexOf(p.text); if (at < 0) red.push(`the named ${n.d} x ${n.col}: its line is gone (${p.file}: ${p.text.slice(0, 60)})`);
    else if (p.before && code[p.file].indexOf(p.before, at) < 0) red.push(`the named ${n.d} x ${n.col}: its line does not stand before «${p.before.slice(0, 60)}» (${p.file})`);
  }
  return red;
};
const TRED = ['JUP:NONE', 'JUP:ADOPT', 'UP:REDRAW', 'UP:JUMP2', 'MAP:REDRAW', 'MAP:JUMP2', 'SEARCH:JUMP2', 'PRESS:REDRAW', 'MAP:ORDER:L1', 'SEARCH:ORDER:L1'];
// 主开发 r19278 (the release's hosted run): THE JUMP BACK LANDS BEHIND THE HELD PAGE. A redraw of a jumped view puts the reader's place back by a jump of its own, and that draws the held page's messages
// from a page of its own. Where it lands behind the hand-over the cell read them as the held page's (told by their names). `late`: that order made on purpose; W: the judge that lets the stale page write
const TLATE = [{ d: 'JUP', l: 'REDRAW', red: false, late: true }, { d: 'JUP', l: 'REDRAW', red: true, rk: 'W', late: true }];
const TCELLS = [...TDOORS.flatMap((d) => TLANDS.map((l) => ({ d, l, red: false }))), ...TREPLY.map(([d, l]) => ({ d, l, red: false })), ...TORDER.map((d) => ({ d, l: 'ORDER', red: false })),
  ...TRED.map((x) => ({ d: x.split(':')[0], l: x.split(':')[1], red: true, rk: x.split(':')[2] || 'R665' })), ...TLATE];
TCELLS.forEach((c, i) => {
  c.key = `t${i}`; c.sid = fixtureSid('e7a1' + i.toString(16).padStart(2, '0'));
  SIDS[c.key] = c.sid; TITLES[c.key] = `Table${c.red ? ' red' : ''} ${c.d} x ${c.l}${c.late ? ' late' : ''}`; HEX[c.key] = 'b';
  RECS[c.key] = many(c.sid, c.key, 700, 1);
  if (c.l === 'ADOPT') {
    c.newSid = fixtureSid('e7a2' + i.toString(16).padStart(2, '0')); HEX['x' + c.key] = '9';
    fs.writeFileSync(path.join(ADOPT_DIR, c.sid + '.to'), c.newSid);
    fs.writeFileSync(path.join(projDir, c.newSid + '.jsonl'), jsonl(many(c.newSid, 'x' + c.key, 40, 2)));
  }
});
for (const k of Object.keys(RECS)) fs.writeFileSync(path.join(projDir, SIDS[k] + '.jsonl'), jsonl(RECS[k]));

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || '') } });
let client = null;
process.on('exit', () => { try { client && client.kill('SIGKILL'); } catch { } try { fs.rmSync(chromeRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });

// THE PAGE's WITNESSES (a script the page runs before its own): every attach frame the socket sends (its caps as SENT — while
// window.__stripLetGo is on, the caps word «history-let-go» is LEFT OUT: the older page of C), every «history-let-go» it hears,
// the creates and their answers (the resume road's), what the hub answered of the file's lines, whether it vouched for the line the list begins at («stamp») or not («current»), and in what time (__gapSaid); a page it answers may be held back (__slow: { re, ms })
const SPY = `(() => { window.__letGo = []; window.__attachOut = []; window.__stripLetGo = false; window.__creates = []; window.__answers = []; window.__fetches = []; window.__attached = [];
  window.__gapSaid = []; window.__slow = null;
  const f0 = window.fetch; window.fetch = function (u, o) { let s = ''; try { s = String(u && u.url || u); if (s.includes('/api/session-messages') || s.includes('/api/session-history-gap')) window.__fetches.push({ url: s, at: Date.now() }); } catch { }
    const p = f0.apply(this, arguments), at = Date.now(), slow = window.__slow && window.__slow.re.test(s) ? window.__slow.ms : 0, int = (x) => (Number.isInteger(x) ? x : null);
    if (s.includes('/api/session-history-gap')) p.then((r) => r.clone().json()).then((j) => window.__gapSaid.push({ url: s, at, none: j.gap === null, walk: j.walk === undefined ? null : j.walk, refused: j.refused || null, anchor: j.anchor || null, cause: j.cause || null, n: Array.isArray(j.messages) ? j.messages.length : null, start: int(j.gap && j.gap.tailStartLine), ceiling: j.ceiling || (j.gap && j.gap.ceiling) || null, ms: Date.now() - at }), () => { });
    return slow ? p.then((r) => new Promise((res) => setTimeout(() => res(r), slow))) : p; };
  const s0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    try { if (typeof d === 'string' && d.startsWith('{"type":"attach"')) { const o = JSON.parse(d); if (window.__stripLetGo && Array.isArray(o.caps)) { o.caps = o.caps.filter((x) => x !== 'history-let-go'); d = JSON.stringify(o); } window.__attachOut.push({ sid: o.sessionId, shown: o.shown !== false, caps: o.caps || null, at: Date.now() }); } } catch { }
    return s0.call(this, d);
  };
  const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || !app.ws.onGlobal || app.ws.__c3) return; app.ws.__c3 = true; clearInterval(iv);
    const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && o.type === 'create') window.__creates.push({ resumeId: o.resumeId || null, reqId: o.reqId || null }); } catch { } return s(m); };
    app.ws.onGlobal((m) => { if (m && m.type === 'history-let-go') window.__letGo.push({ sid: m.sessionId, epoch: m.epoch == null ? null : m.epoch, at: Date.now() }); if (m && m.type === 'attached') window.__attached.push({ sid: m.sessionId, normEpoch: m.normEpoch || null, n: Array.isArray(m.messages) ? m.messages.length : null, at: Date.now() }); if (m && (m.type === 'created' || m.type === 'error') && m.reqId) window.__answers.push({ type: m.type, reqId: m.reqId, sessionId: m.sessionId || null }); }); }, 20);
})()`;

let cdp = null; const pend = new Map(); let seq = 0;
const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
async function newPage() {
  const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
  const sess = a.result.sessionId; const S = (m, p) => send(m, p, sess);
  await S('Page.enable'); await S('Runtime.enable');
  await S('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'en'); } catch {}` });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
  await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 300) }; return r.result && r.result.result ? r.result.result.value : undefined; };
  const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.ws.__c3 && app.ws.connected) && !document.getElementById('loading-screen')"), 60000, 300);
  return { S, ev, ready };
}
// a living conversation, opened through the page's own resume road (its window shown: its history loaded whole)
async function living(P, sid, title) {
  await P.ev(`(window.__creates.length = 0, app.resumeSession(${JSON.stringify(sid)}, ${JSON.stringify(CWD)}, ${JSON.stringify(title)}, { mode: 'chat', backend: 'claude', backendSessionId: ${JSON.stringify(sid)} }), true)`);
  const made = await until(() => P.ev(`(() => { const c = window.__creates.find((x) => x.resumeId === ${JSON.stringify(sid)}); const a = c && window.__answers.find((x) => x.reqId === c.reqId); return a || null; })()`), 30000);
  const S0 = made && made.sessionId;
  const live = S0 && await until(() => P.ev(`(() => { const v = [...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(S0)}); return v && !v._readOnly && v._chatInput ? true : null; })()`), 30000);
  return live ? S0 : null;
}
const VIEW = (S0) => `[...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(S0)})`;
/** r14568: what stood at the attach bound — the frames this page sent since the ask, its socket, the view's attach in flight, and the
 *  hub's own row of the session (every key naming a model or a state; the stand-in's init says claude-fable-5) */
const ATTACH_LATE_MS = 60000;
let attachListenedFor = null;   // r14596 (4): the second listen belongs to the run's FIRST miss only
const attachFacts = (P, S0, t0) => P.ev(`(async () => {
  const sent = (window.__attachOut || []).filter((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}).map((x) => x.at - ${t0});
  const v = ${VIEW(S0)};
  let row = null;
  try { const j = await (await fetch('/api/sessions', { signal: AbortSignal.timeout(5000) })).json(); const list = Array.isArray(j) ? j : [].concat(j.sessions || [], j.local || [], j.webui || []); row = list.find((x) => x && (x.id === ${JSON.stringify(S0)} || x.sessionId === ${JSON.stringify(S0)})) || null; } catch (e) { row = { error: String(e && e.message || e) }; }
  const hub = row ? Object.fromEntries(Object.keys(row).filter((k) => /model|status|state|stream|attach|client|pid|error/i.test(k)).map((k) => [k, row[k]])) : null;
  return { attachSentMs: sent, socketOpen: !!(app.ws && app.ws.ws && app.ws.ws.readyState === 1), viewAttachId: v ? v._liveAttachId || null : null, viewHeld: v ? !!v._attachHold : null, hub };
})()`).catch((e) => ({ error: String(e && e.message || e) }));
const WIN = (S0) => `([...app.sessions].find(([, v]) => v && v.sessionId === ${JSON.stringify(S0)}) || [])[0]`;
const sysinfo = async () => { try { return await (await fetch(`http://127.0.0.1:${PORT}/api/sysinfo`)).json(); } catch { return null; } };
const shotOf = async (P, file, S0) => {
  if (!SHOTS) return null;
  const r = await P.ev(`(() => { const w = app.wm.windows.get(${WIN(S0)}); if (!w || !w.element) return null; const b = w.element.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`);
  if (!r || !(r.w > 0)) { console.log(`    (no picture ${file}: the window is not drawn)`); return null; }
  const pic = await P.S('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  if (!pic.result || !pic.result.data) return null;
  fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64')); console.log(`    (PNG ${path.join(SHOTS, file)})`);
  return file;
};

try {
  const up = await hub.ready({ ms: 120000 });
  check('the scratch hub answers', !!up, String(hub.log() || '').slice(-600));
  if (!up) throw new Error('no hub');
  const chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${chromeRoot}`, 'about:blank'], { suite: 'test-history-at-chrome', wait: 'browser', polls: 120, everyMs: 250, env: driverEnv({ ...process.env }, { roots: [root], tmp: RUN_TMP, xdg: RUN_XDG, home: chromeHome, runnerNames: false }) });   // B-1279 (主开发 r9515): through the one scrub
  client = chrome.child;
  check('the browser door answered with the browser socket', !!chrome.target && typeof chrome.target.webSocketDebuggerUrl === 'string', chrome.target);
  if (!chrome.target || !chrome.target.webSocketDebuggerUrl) throw new Error('no browser');
  cdp = new WebSocket(chrome.target.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const P = await newPage();
  check('the page is up', !!P.ready);
  // a conversation opened by the resume road, then attached SHOWN by the page's own reconnect road; → its attach answer
  const openScene = async (key) => {
    const S0 = await living(P, SIDS[key], TITLES[key]);
    if (!S0) return { S0: null };
    const t0 = await P.ev('Date.now()');
    await P.ev(`(${VIEW(S0)}._reattach(), true)`);
    const ans = await waitFor('the attach answer of ' + key, () => P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}).pop() || null`), 30000, 50);
    // 主开发 r14562 / r14568 / r14596 (train 2.369.452's second candidate C2, its first hosted try: «the wait for the attach answer of f
    // expired after 30 s» and nothing more — late or never was not in the output): the 30 s bound STAYS (never restated from one late
    // reading) and the scene stays RED at its bound by the harness line above. At the bound the leg reads the session's facts (bounded:
    // the page's fetch of the hub's rows by a 5 s signal, the whole read raced against 10 s) — the attach frames this page sent, its
    // socket, the view's attach in flight, and the hub's own row (its model names whether the stand-in's init had come: it says
    // claude-fable-5, record 4511 made it come at once). The run's FIRST miss then keeps listening once more, bounded (ATTACH_LATE_MS),
    // and SAYS «LATE by N ms» (only an answer with a finite time counts) or «NEVER»; a later miss says it was not listened for again (a
    // wedged hub never adds a minute a miss)
    if (!ans) {
      const facts = await Promise.race([attachFacts(P, S0, t0), sleep(10000).then(() => ({ timedOut: 'the facts read timed out (10 s)' }))]);
      const isAnswer = (g) => !!g && typeof g.at === 'number' && Number.isFinite(g.at);
      if (attachListenedFor == null) {
        attachListenedFor = key;
        const t1 = Date.now(); let got = null;
        while (!got && Date.now() - t1 < ATTACH_LATE_MS) { const g = await P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}).pop() || null`).catch(() => null); if (isAnswer(g)) got = g; else await sleep(200); }
        const words = got ? `LATE — it came ${got.at - t0} ms after the ask, ${got.at - t0 - 30000} ms past the 30 s bound (the scene is still red at its bound)` : `NEVER — none in the ${Math.round((30000 + ATTACH_LATE_MS) / 1000)} s since the ask`;
        console.error(`    · the attach answer of ${key}: ${words}; the session's facts at the bound ${JSON.stringify(facts)}`);
      } else {
        console.error(`    · the attach answer of ${key}: not listened for again (the second listen was the run's first miss's, ${attachListenedFor}); the session's facts at the bound ${JSON.stringify(facts)}`);
      }
    }
    // the view has TAKEN that answer (its epoch) and its window stands still (the same first card over a second) — a window drawn
    // by the resume road's own read is replaced by the attach's answer, and nothing is judged on the one it replaces
    const took = ans && await waitFor('the view of ' + key + ' to take its attach answer', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._normEpoch === ${JSON.stringify(ans.normEpoch)} && (v._lastAttachedAt || 0) >= ${t0} ? true : null; })()`), 30000, 100);
    let still = null;
    for (let k = 0; k < 40 && took && !still; k++) { const a = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); await sleep(500); const b = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); if (a && a === b) still = a; }
    const drawn = still && await waitFor('the window of ' + key + ' drawn past its first message', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._windowStart > 0 && (v._messages || []).length > 5 ? v._windowStart : null; })()`), 30000, 100);
    return { S0, ans, drawn };
  };
  // 主开发 r14970 — THE SPEED UNIT (lane bl-accounts; its BEFORE, the probe 009d22aad read alone: opens 1–30 about 1.27 s each, opens 71–90
  // about 2.3–2.4 s — every open slower as the 93 windows and their stand-ins piled up in one page and one hub):
  // (b) EACH OPEN's SECONDS PRINTED (printed only): its ordinal, its key, its milliseconds; a missing session or attach answer named
  // (a) EACH SCENE's WINDOW CLOSED AND ITS SESSION ENDED once its last check is done, by the page's own roads: the window's close — under
  //     «window.closeBehavior» terminate, the default, a close IS the conversation's end (session-lifecycle.js, the window's onClose →
  //     endConversation → killSession) — else the page's own kill. closeOpened() runs before the next scene opens (every read and check of
  //     the scene before it done), so no later check reads a closed scene. A
  //     close that does not hold is SAID by name; the scene was judged as it was
  const opened = [];
  let openN = 0;
  const open = async (key) => { const t = Date.now(), n = ++openN; const r = await openScene(key); console.log(`    · open ${n} «${key}» ${Date.now() - t} ms${r && r.S0 ? '' : ' (no session)'}${r && r.S0 && !r.ans ? ' (no attach answer)' : ''}`); if (r && r.S0) opened.push({ S0: r.S0, key }); return r; };
  const CLOSE_OF = (S0) => `(() => { const id = ${WIN(S0)}; if (id == null) return { ok: false, why: 'no window of the scene stands' };
    const cb = app.settings && app.settings.get ? app.settings.get('window.closeBehavior') : null, term = (cb == null ? 'terminate' : cb) === 'terminate';
    try { app.wm.closeWindow(id); } catch (e) { return { ok: false, why: 'its close threw: ' + String(e && e.message || e).slice(0, 120) }; }
    if (!term) { try { app.killSession(${JSON.stringify(S0)}); } catch (e) { return { ok: false, why: 'its kill threw: ' + String(e && e.message || e).slice(0, 120) }; } }
    return app.wm.windows.get(id) ? { ok: false, why: 'its window still stands after the close' } : { ok: true }; })()`;
  const closeOpened = async () => {
    while (opened.length) {
      const { S0, key } = opened.shift();
      const r = await P.ev(CLOSE_OF(S0)).catch((e) => ({ ok: false, why: String(e && e.message || e).slice(0, 120) }));
      if (!r || r.__err || !r.ok) console.log(`    · the close of «${key}» did not hold: ${(r && (r.why || r.__err)) || 'no answer'} — its window and session stay; the scene was judged as it was`);
    }
  };
  // REAL WHEEL GESTURES at the message list until the first message is drawn (or the page says there is nothing earlier)
  const listPoint = async (S0) => P.ev(`(() => { const v = ${VIEW(S0)}; const b = v._messageList.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; })()`);
  const pageUp = async (S0, firstText, { rounds = 80 } = {}) => {
    const pt = await listPoint(S0);
    for (let k = 0; k < rounds; k++) {
      const done = await P.ev(`(() => { const v = ${VIEW(S0)}; return v._container.textContent.includes(${JSON.stringify(firstText)}) || !v._hasEarlier(); })()`);
      if (done) return k;
      for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -1200 });
      await sleep(400);
    }
    return null;
  };
  const asksOf = (since) => P.ev(`window.__fetches.filter((x) => x.at >= ${since}).map((x) => x.url)`);

  /** what the hub answered of the file's lines since `t` */
  const saidOf = (since) => P.ev(`window.__gapSaid.filter((x) => x.at >= ${since})`);
  /** the suite's own ask of a window's conversation, as that window asks (its ids, its session); `asks` of a scene are read from a moment after it */
  const askFor = (S0, q) => P.ev(`(async () => { const v = ${VIEW(S0)}; return (await fetch('/api/session-history-gap?' + v._gapQueryBase() + '&${q}' + v._gapSidQ())).json(); })()`);
  /** the numbers of the messages a window shows, in their order → { n, from, to, torn: the first place where they do not go up by one } */
  const numbersOf = (S0, key) => P.ev(`(() => { const ns = [...${VIEW(S0)}._messageList.querySelectorAll('.chat-msg')].map((e) => { const m = /(?:Question|Answer) (\\d+) of ${key}:/.exec(e.textContent); return m ? Number(m[1]) : null; }).filter((n) => n !== null), i = ns.findIndex((n, k) => k && n !== ns[k - 1] + 1);
    return { n: ns.length, from: ns[0], to: ns[ns.length - 1], torn: i < 0 ? null : ns.slice(Math.max(0, i - 2), i + 2) }; })()`);
  /** is that message on the pane (within its height) */
  const inPane = (S0, key, n) => P.ev(`(() => { const l = ${VIEW(S0)}._messageList, b = l.getBoundingClientRect(); return [...l.querySelectorAll('.chat-msg')].some((e) => { if (!new RegExp('(?:Question|Answer) ${n} of ${key}:').test(e.textContent)) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > b.top && r.top < b.bottom; }); })()`);
  const toNewest = (S0) => waitFor('the newest messages again', () => P.ev(`(async () => { const v = ${VIEW(S0)}; await v.jumpToBottom(); return !v._teleported && v._pinned ? true : null; })()`), 20000, 200);
  const BY_PLACE = (u) => u.includes('/api/session-messages') && /[?&]offset=/.test(u), BY_LINE = (u) => /[?&](?:startLine|endLine|before)=/.test(u);
  /** A PAGE ABOVE THE PANE THAT WAITS (its answer held back 1.5 s in the page): what the window says of it while it waits, and whether the card at the pane's top moves as it lands. Asked by the
   *  act a Retry is, with no wheel: nothing is carried over into the landing. The reader has scrolled up and stands at the window's first card: a window that still follows its end (the way to the newest
   *  writes its place once more a moment later) goes down with every line that comes there */
  const waited = (S0, re) => P.ev(`(async () => { const v = ${VIEW(S0)}, l = v._messageList, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), top = () => l.getBoundingClientRect().top;
    for (let k = 0, was = -1; k < 40 && was !== l.scrollTop; k++) { was = l.scrollTop; await sleep(200); }
    window.__slow = { re: ${re}, ms: 1500 }; v._setPinned(false, 'wheelUp'); l.scrollTop = 0; await sleep(50);
    const card = [...l.querySelectorAll('.chat-msg')].find((e) => e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().bottom > top() + 1), n0 = l.querySelectorAll('.chat-msg').length, y0 = card.getBoundingClientRect().top - top();
    const at = () => { const p = card.previousElementSibling; return JSON.stringify([Math.round((card.getBoundingClientRect().top - top()) * 10) / 10, Math.round(l.scrollTop * 10) / 10, l.scrollHeight, p ? p.className.slice(0, 24) + ' ' + Math.round(p.getBoundingClientRect().height * 10) / 10 : null, Math.round(card.getBoundingClientRect().height * 10) / 10]); }, how = [at()], seq0 = v._traceSeq || 0; let on = true;   // for the failing line alone: the frames in which anything stood elsewhere, and what the page wrote of its own acts
    const see = () => { const s = at(); if (s !== how.at(-1) && how.length < 20) how.push(s); if (on) requestAnimationFrame(see); }; requestAnimationFrame(see);
    const row = () => { const el = v._historyStatus; return el && el.isConnected ? el.dataset.kind + ': ' + el.textContent.trim() : null; }, busy = () => !!(v._loading || (v._seekSentinel && v._seekSentinel._gapLoading));
    const going = v._pageUp({ press: true }); await sleep(1000); const out = { busy: busy(), said: row(), pinned: !!v._pinned, from: Math.round(l.scrollTop) };
    await going; for (let k = 0; k < 100 && busy(); k++) await sleep(50);
    window.__slow = null; await sleep(400); on = false;
    return { ...out, after: row(), more: l.querySelectorAll('.chat-msg').length - n0, moved: Math.round(card.getBoundingClientRect().top - top() - y0), there: card.isConnected, how, acts: (v._traceRing || []).filter((e) => e.seq > seq0).slice(0, 24).map(({ t: _, seq, ...x }) => JSON.stringify(x)) }; })()`);
  const READS = 'loading: Loading earlier messages…', waitedWell = (w) => !!w && w.busy === true && w.pinned === false && w.said === READS && !/^loading/.test(w.after || '') && w.more > 0 && w.there === true && Math.abs(w.moved) <= 2;

  // ── E: a conversation held whole ──
  const sizeOf = (key) => fs.statSync(path.join(projDir, SIDS[key] + '.jsonl')).size;
  const tE0 = await P.ev('Date.now()');
  const E = await open('e');
  const tE = await P.ev('Date.now()'), eStart = E.S0 ? await askFor(E.S0, 'info=1') : null;
  check(`E: a conversation of ${RECS.e.length} messages (${sizeOf('e')} bytes, at most ${WHOLE_AT}) is held whole: asked where its list begins, the hub says that nothing stands above it; its window opens past its first message (at ${E.drawn})`,
    !!E.S0 && !!E.ans && Number.isInteger(E.drawn) && E.drawn > 0 && sizeOf('e') <= WHOLE_AT && !!eStart && eStart.gap === null, { ans: E.ans, eStart });
  const firstWindowId = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const m = (v._messages || [])[0]; return m ? m.id : null; })()`);
  await P.ev(`(() => { const v = ${VIEW(E.S0)}; window.__firstEl = v._elements && v._elements.get(${JSON.stringify(firstWindowId)}) || null; return !!window.__firstEl; })()`);
  // the FIRST older page by wheel: once its cards stand above the window, the window's first card must be the very element it was
  const ptE = await listPoint(E.S0);
  let firstLanded = null;
  for (let k = 0; k < 40 && !firstLanded; k++) {
    for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptE.x, y: ptE.y, deltaX: 0, deltaY: -1200 });
    await sleep(400);
    firstLanded = await P.ev(`(() => { const v = ${VIEW(E.S0)}; return v._windowStart < ${E.drawn} ? { more: ${E.drawn} - v._windowStart, same: !!window.__firstEl && window.__firstEl.isConnected && v._elements.get(${JSON.stringify(firstWindowId)}) === window.__firstEl } : null; })()`);
  }
  const rounds = await pageUp(E.S0, 'Question 1 of e:'), eUp = ((await asksOf(tE)) || []).filter((u) => !/info=1/.test(u)), eNums = await numbersOf(E.S0, 'e');
  check(`E: A STEP UP — real wheel gestures bring it to its FIRST message (${rounds} rounds) by ${eUp.filter(BY_PLACE).length} pages of the hub's list; none asked by a line of the file (${eUp.filter(BY_LINE).length})`, Number.isInteger(rounds) && eUp.filter(BY_PLACE).length >= 2 && eUp.filter(BY_LINE).length === 0, eUp.slice(0, 6));
  const drawnIds = await P.ev(`(${VIEW(E.S0)}._messages || []).map((m) => m.id)`), windowEnd = await P.ev(`${VIEW(E.S0)}._windowEnd`);   // a trim below the reader may have let the newest cards go: the judge stops at the window's end
  const hubList = await (async () => { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/session-messages?backend=claude&backendSessionId=${encodeURIComponent(SIDS.e)}&cwd=${encodeURIComponent(CWD)}&offset=0&limit=5000`); return (await r.json()).messages || []; } catch { return null; } })();
  const hubIds = (hubList || []).map((m) => m.id).slice(0, Number.isInteger(windowEnd) ? windowEnd : undefined);
  check(`E: every message once and none missing (${eNums && eNums.from} to ${eNums && eNums.to}), its cards the very ids of the hub's own list, in its order (${(drawnIds || []).length}); the window's first card is never drawn anew: when the first older page has landed (${firstLanded && firstLanded.more} more) it is the very element it was`,
    !!eNums && eNums.from === 1 && eNums.torn === null && Array.isArray(drawnIds) && hubIds.length > 0 && JSON.stringify(drawnIds) === JSON.stringify(hubIds) && !!firstLanded && firstLanded.same === true, { eNums, drawn: (drawnIds || []).slice(0, 3), hub: hubIds.slice(0, 3), n: [(drawnIds || []).length, hubIds.length], firstLanded });
  await toNewest(E.S0); const eWait = await waited(E.S0, '/\\/api\\/session-messages\\?/');
  check(`E: a page of the list that waits longer than a second shows that it is being read («${eWait && eWait.said}»), and goes; as it lands no card moves (${eWait && eWait.moved} px)`, waitedWell(eWait), eWait); if (!waitedWell(eWait)) console.log(`    ${JSON.stringify(eWait)}`);   // whole: every frame is needed to see why
  await toNewest(E.S0); const tEj = await P.ev('Date.now()');
  await P.ev(`(${VIEW(E.S0)}._chatMinimap._jumpToIndex(4), true)`);
  const eJump = await waitFor('the jump on the map of e', async () => (await inPane(E.S0, 'e', 5)) || null, 15000, 100), eJumpAsks = ((await asksOf(tEj)) || []);
  check(`E: A JUMP on its map lands on its message (${eJump ? 'on the pane' : 'NOT there'}) by a page of the list (${eJumpAsks.filter(BY_PLACE).length}), none by a line of the file (${eJumpAsks.filter(BY_LINE).length})`, eJump === true && eJumpAsks.filter(BY_PLACE).length >= 1 && eJumpAsks.filter(BY_LINE).length === 0, eJumpAsks);
  await toNewest(E.S0); await sleep(1200); const tEs = await P.ev('Date.now()');
  const eHits = await P.ev(`(async () => { const s = ${VIEW(E.S0)}._search; s.open(); s._input.value = 'Question 9 of e:'; await s._executeSearch('Question 9 of e:'); return (s._serverSearchResults || []).map((h) => [Number.isInteger(h.index), Number.isInteger(h.line)]); })()`);
  const eFound = await waitFor('the search\'s landing in e', async () => (await inPane(E.S0, 'e', 9)) || null, 15000, 100), eFindAsks = ((await asksOf(tEs)) || []);
  check(`E: A SEARCH finds the message (${JSON.stringify(eHits)}: its place in the list known) by ${eFindAsks.filter((u) => /[?&]search=/.test(u)).length} look-up (which reads the file, as every conversation's: E5), and LANDS on it (${eFound ? 'on the pane' : 'NOT there'}) by a page of the list (${eFindAsks.filter(BY_PLACE).length}), none by a line of the file (${eFindAsks.filter(BY_LINE).length})`,
    JSON.stringify(eHits) === '[[true,true]]' && eFound === true && eFindAsks.filter((u) => /[?&]search=/.test(u)).length === 1 && eFindAsks.filter(BY_PLACE).length >= 1 && eFindAsks.filter(BY_LINE).length === 0, eFindAsks);
  const eSaid = ((await saidOf(tE0)) || []).filter((x) => !/[?&]search=/.test(x.url) && x.url.includes(SIDS.e));
  check(`E: whatever else it asked of the file's lines since it was opened (${eSaid.length}: ${[...new Set(eSaid.map((x) => (/[?&](fullturnmap|walk|info)=1/.exec(x.url) || [])[1]))].join(', ')}) is answered «none», for which the hub reads nothing (test-history-at §2)`, eSaid.length >= 1 && eSaid.every((x) => x.none === true || x.walk === false), eSaid.slice(0, 4));
  await toNewest(E.S0); const tEc = await P.ev('Date.now()');
  await P.ev(`(async () => { const s = ${VIEW(E.S0)}._search; for (const h of s._serverSearchResults) { delete h.index; delete h.lineOwn; } await s._jumpToSearchResult(0); return true; })()`);
  const eLine = ((await asksOf(tEc)) || []).filter(BY_LINE);
  check(`E — CONTROL: the same hit without its place in the list is read by its line (${eLine.length} ask): the witness hears one when one is made`, eLine.length >= 1 && /[?&]startLine=\d+&count=600&whole=1/.test(eLine[0]) && (await inPane(E.S0, 'e', 9)) === true, eLine);

  // ── P: a conversation loaded in part ──
  await closeOpened();
  const tP0 = await P.ev('Date.now()'), L = await open('lp'), pStart = L.S0 ? await askFor(L.S0, 'info=1') : null, pFrom = pStart && pStart.gap ? pStart.gap.tailStartLine : null, pMark = pStart && pStart.gap ? pStart.gap.file : null;
  check(`P: a conversation of ${RECS.lp.length} messages (${sizeOf('lp')} bytes) is loaded in part: the hub says that its list begins at line ${pFrom} of its file, and names the file`, Number.isInteger(L.drawn) && L.drawn > 0 && sizeOf('lp') > WHOLE_AT && pFrom > 2000 && pFrom < RECS.lp.length && typeof pMark === 'string', { L, pStart });
  await waitFor('the map of lp', () => P.ev(`${VIEW(L.S0)}._gapMinimapActive && !${VIEW(L.S0)}._gapMinimapLoading ? true : null`), 30000, 100);
  const tPj = await P.ev('Date.now()');
  await P.ev(`(async () => { await ${VIEW(L.S0)}._chatMinimap._jumpToTime(${Date.parse(RECS.lp[5].timestamp)}, 5); return true; })()`);
  const pJump = await inPane(L.S0, 'lp', 6), pJumpAsks = ((await asksOf(tPj)) || []).filter(BY_LINE);
  check(`P: a jump on its map to a message above the list lands on it (${pJump ? 'on the pane' : 'NOT there'}) by one read of the file's lines round it, with the session and the file it is of`, pJump === true && pJumpAsks.length >= 1 && /[?&]startLine=0&count=600&whole=1/.test(pJumpAsks[0]) && /[?&]sid=/.test(pJumpAsks[0]) && pJumpAsks[0].includes('file=' + encodeURIComponent(pMark)), pJumpAsks);
  await toNewest(L.S0); const tP = await P.ev('Date.now()');
  await P.ev(`(async () => { await ${VIEW(L.S0)}.jumpToIndex(0); return true; })()`); await sleep(1200);   // the list's own first message
  // THE PAGE's TWO ROADS TO ITS FIRST OLDER PAGE (主开发 r18440): by the line its list begins at, where the hub vouched for that line; else by the records of its topmost cards. Both are held
  // back, both are counted, and the line says which one it was: a scene that held and counted the first alone was red once where the page had gone the second
  const ROADS = '/[?&](?:endLine|before)=/', FIRST_OF = (u, from) => (new RegExp(`[?&]endLine=${from}(&|$)`).test(u || '') ? 'line' : /[?&]before=e7/.test(u || '') ? 'records' : null);
  /** what the page holds of its list's start, and all that led there: the hub's word on each ask for the map, the attach's answers, and when the page forgot a start */
  const startOf = (S0, since) => P.ev(`(() => { const v = ${VIEW(S0)}, b = v._gapBounds || {}; return { stamped: b.stamped === undefined ? null : b.stamped, line: b.tailStartLine === undefined ? null : b.tailStartLine,
    maps: window.__gapSaid.filter((x) => x.at >= ${since} && /[?&]fullturnmap=1/.test(x.url) && x.url.includes(encodeURIComponent(${JSON.stringify(S0)}))).map((x) => ({ at: x.at - ${since}, ms: x.ms, ceiling: x.ceiling })),
    attached: window.__attached.filter((x) => x.sid === ${JSON.stringify(S0)}).map((x) => x.at - ${since}), acts: (v._traceRing || []).filter((e) => /^(gap:forget|probe:stale|loadHistory|reset)/.test(e.tag || '')).slice(-24).map(({ t: _, seq, ...x }) => JSON.stringify(x)) }; })()`);
  const firstMs = async (since) => { const x = ((await saidOf(since)) || []).find((r) => /[?&](?:endLine|before)=/.test(r.url)); return x ? x.ms : null; };
  const pSaid = await startOf(L.S0, tP0), pWait = await waited(L.S0, ROADS);
  check(`P: a page of the file's lines that waits longer than a second shows that it is being read («${pWait && pWait.said}»), and goes; as it lands no card moves (${pWait && pWait.moved} px)`, waitedWell(pWait), pWait); if (!waitedWell(pWait)) console.log(`    ${JSON.stringify(pWait)}`);
  const pSeam = await numbersOf(L.S0, 'lp'), pRounds = await pageUp(L.S0, 'Question 1 of lp:'), pAsks = ((await asksOf(tP)) || []).filter((u) => !/walk=1|fullturnmap=1/.test(u)), pLines = pAsks.filter(BY_LINE), pNums = await numbersOf(L.S0, 'lp'), pRoad = FIRST_OF(pLines[0], pFrom), pMs = await firstMs(tP);
  if (pRoad !== 'line') console.log(`    · P went by ${pRoad} behind an attach; what led there: ${JSON.stringify(pSaid)}`);
  check(`P: real wheel gestures bring it to its FIRST message (${pRounds} rounds): the pages above the list are ${pLines.length} asks of the file's lines, the first ${pRoad === 'records' ? 'by the records of its topmost cards, for the hub had not vouched for its first line' : 'from the line its list begins at'}, each with its session and its file's mark`,
    Number.isInteger(pRounds) && pLines.length >= 2 && !!pSaid && pRoad === (pSaid.stamped === false ? 'records' : 'line') && pLines.slice(1).every((u) => /[?&]endLine=\d+/.test(u)) && pLines.every((u) => /[?&]sid=/.test(u) && u.includes('file=' + encodeURIComponent(pMark)) && !/[?&]at=/.test(u)), { rounds: pRounds, pLines, pRoad, pSaid });
  check(`P: across the place where the list begins every message stands once and none is missing (${pSeam && pSeam.from} to ${pSeam && pSeam.to}), and so it is at the first message (${pNums && pNums.from} to ${pNums && pNums.to})`,
    !!pSeam && pSeam.from <= pFrom && pSeam.to > pFrom + 1 && pSeam.torn === null && !!pNums && pNums.from === 1 && pNums.torn === null, { pSeam, pNums });
  await P.ev(`(() => { ${VIEW(L.S0)}._messageList.scrollTop = 0; return 1; })()`); await sleep(400);
  await shotOf(P, 'history-at-first-message.en.png', L.S0);
  // …THE WINDOW AS A RESUME LEAVES IT: the page draws it from the saved messages (session-lifecycle.js) and attaches at the next broken connection alone; till then the hub has not loaded the list. The window names it with each ask (主开发 r19488, src/history-seam.js
  // listName), and by that name the hub vouches for its first line all the same
  // …AND THE OTHER ROAD, ON PURPOSE: the same window asking as a page that names no list does (an older page; a list whose reader says no place). There the hub vouches for no line of the file and says «current» to the map's ask, so the first older page goes by the
  // records of its topmost cards, the ones above that by lines. (That was how a Resume left every window, until the lists had names)
  await closeOpened();
  const tR0 = await P.ev('Date.now()'), rS0 = await living(P, SIDS.lr, TITLES.lr); if (rS0) opened.push({ S0: rS0, key: 'lr' });
  const rDrawn = rS0 && await waitFor('the window of lr drawn past its first message, and its map', () => P.ev(`(() => { const v = ${VIEW(rS0)}; return v && v._windowStart > 0 && (v._messages || []).length > 5 && v._gapMinimapActive && !v._gapMinimapLoading ? v._windowStart : null; })()`), 30000, 100);
  const rNamed = rDrawn ? await startOf(rS0, tR0) : null;
  check(`P: a window as a Resume leaves it, not attached again, names its list, and by that name the hub vouches for its first line (${rNamed && rNamed.maps.map((m) => m.ceiling).join(', ')})`, !!rNamed && rNamed.attached.length === 0 && rNamed.maps.length > 0 && rNamed.maps.every((m) => m.ceiling === 'stamp') && rNamed.stamped === true && rNamed.line > 2000, rNamed);
  const tR1 = await P.ev('Date.now()'); if (rDrawn) await P.ev(`(async () => { const v = ${VIEW(rS0)}; v._inList = null; v._gapBounds = null; v._gapMinimapActive = false; v._gapMinimapLoading = false; await v._initGapMinimap(); return true; })()`);
  const rSaid = rDrawn ? await startOf(rS0, tR1) : null, rFormed = !!rSaid && rSaid.attached.length === 0 && rSaid.maps.length > 0 && rSaid.maps.every((m) => m.ceiling === 'current') && rSaid.stamped === false && rSaid.line > 2000;
  check(`P: …and where it names none the hub vouches for no first line (${rSaid && rSaid.maps.map((m) => m.ceiling).join(', ')})`, rFormed, rSaid);
  if (rFormed) {
    const tR = await P.ev('Date.now()'); await P.ev(`(async () => { await ${VIEW(rS0)}.jumpToIndex(0); return true; })()`); await sleep(1200);
    const rWait = await waited(rS0, ROADS);
    check(`P: …its first older page, asked by records, shows that it is being read as well («${rWait && rWait.said}»), and goes; as it lands no card moves (${rWait && rWait.moved} px)`, waitedWell(rWait), rWait); if (!waitedWell(rWait)) console.log(`    ${JSON.stringify(rWait)}`);
    const rSeam = await numbersOf(rS0, 'lr'), rRounds = await pageUp(rS0, 'Question 1 of lr:'), rLines = ((await asksOf(tR)) || []).filter((u) => !/walk=1|fullturnmap=1/.test(u)).filter(BY_LINE), rNums = await numbersOf(rS0, 'lr'), rMs = await firstMs(tR);
    check(`P: …and so to its FIRST message (${rRounds} rounds, ${rLines.length} asks: the first by records, the others by lines), every message once and none missing (${rSeam && rSeam.from} to ${rSeam && rSeam.to}, then ${rNums && rNums.from} to ${rNums && rNums.to})`,
      Number.isInteger(rRounds) && rLines.length >= 2 && FIRST_OF(rLines[0], rSaid.line) === 'records' && rLines.slice(1).every((u) => /[?&]endLine=\d+/.test(u)) && rLines.every((u) => /[?&]sid=/.test(u)) && !!rSeam && rSeam.from <= rSaid.line && rSeam.torn === null && !!rNums && rNums.from === 1 && rNums.torn === null, { rounds: rRounds, rLines, rSeam, rNums });
    console.log(`    · the hub's answer to the first older page of ${RECS.lp.length} messages: by ${pRoad} ${pMs} ms, by records ${rMs} ms (printed, never judged)`);
  }

  // ── the scenes that wheel up into the older part, something planted ──
  // `answer` (page source): the hub's answer PLANTED for an ask (null = the hub answers); `{ __delay, __data }` answers late. `onInfo` (page source) runs once, when the first info ask has gone
  // out, and the wheels stop there. Every real answer refused `file-moved` is counted (the hub's own). `before` (node, given the scene): run after the plant and before the first wheel: an
  // adoption, a redraw, a press (r9822). `stopOn` (node: (S0, t) → a page expression): the wheels stop when it holds. `toEnd`: wheeled on until the road's cards stand above the window
  const NONE = '() => null';   // every ask goes to the hub
  const wheeled = async (key, plant, answer = NONE, { onInfo = null, before = null, stopOn = null, toEnd = false } = {}) => {
    const H = await open(key);
    if (!H.S0 || !H.drawn) return { H };
    await until(() => P.ev(`${VIEW(H.S0)}._gapMinimapActive && !${VIEW(H.S0)}._gapMinimapLoading ? true : null`), 30000, 100);   // the window's own probe has answered: what is planted below stands over it
    await P.ev(`(() => { const v = ${VIEW(H.S0)}; const s = v._installSeekSentinel(); ${plant}; const real = v._gapFetch.bind(v); window.__info = 0; window.__moved = 0; const ans = (${answer}); v._gapFetch = (u, ...o) => { const a = ans(u); if (!a) return real(u, ...o).then((r) => { if (r && r.data && r.data.refused === 'file-moved') window.__moved++; return r; }); if (/[?&]info=1/.test(u)) window.__info++; window.__fetches.push({ url: u, at: Date.now(), stub: 1 }); const out = { ok: true, data: a.__data || a }; return a.__delay ? new Promise((res) => setTimeout(() => { if (/[?&]info=1/.test(u)) window.__infoDone = (window.__infoDone || 0) + 1; res(out); }, a.__delay)) : Promise.resolve(out); }; window.__infoDone = 0; return true; })()`);
    if (before) await before(H);
    const t = await P.ev('Date.now()'); const ptH = await listPoint(H.S0);
    const wheel = async () => { for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptH.x, y: ptH.y, deltaX: 0, deltaY: -1200 }); await sleep(400); };
    const rowOf = `(() => { const v = ${VIEW(H.S0)}; const el = v._historyStatus; return el && el.isConnected && el.dataset.kind !== 'loading' ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`;
    let r = 0, fired = false;
    for (; r < 30; r++) {
      if (stopOn && await P.ev(stopOn(H.S0, t))) break;
      if (onInfo && !fired && await P.ev('window.__info >= 1')) { fired = true; await P.ev(`(() => { const v = ${VIEW(H.S0)}; ${onInfo}; return true; })()`); break; }   // the jump landed: no more wheels (a new press would rightly ask again)
      await wheel();
    }
    // r9822 (e): a scene whose ask answers LATE waits on that fact (its late answer delivered, then a turn for what it would schedule), never on a sleep equal to the planted delay
    if (onInfo) { await waitFor('the late info answer delivered', () => P.ev('window.__infoDone >= 1 ? true : null'), 10000, 50); await sleep(400); } else await sleep(1500);
    const st = await P.ev(`(() => { const v = ${VIEW(H.S0)}; const sn = v._seekSentinel, el = v._historyStatus, b = el && el.isConnected && el.querySelector('[role="button"]'); return { info: window.__info, ws: v._windowStart, retryIn: sn && Number.isFinite(sn._gapRetryAt) && sn._gapRetryAt > 0 ? sn._gapRetryAt - Date.now() : null, row: ${rowOf}, press: b ? b.textContent : null }; })()`);
    const cardsAbove = () => P.ev(`${VIEW(H.S0)}._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]').length`);
    for (let k = 0; toEnd && k < 8 && !((await cardsAbove()) > 0); k++) await wheel();
    const asks = (await asksOf(t)) || [], lines = asks.map((x) => (/[?&]endLine=(\d+)/.exec(x) || [])[1]).filter(Boolean).map(Number);
    return { H, t, asks, ...st, moved: await P.ev('window.__moved'), lines, byRecord: asks.filter((u) => /[?&]before=/.test(u)).length, above: await cardsAbove(), rounds: r };
  };
  const LINE_ASKED = (S0, t) => `(() => { const el = ${VIEW(S0)}._historyStatus; return !!(el && el.isConnected && el.dataset.kind === 'error') || window.__fetches.some((x) => x.at >= ${t} && /[?&]endLine=/.test(x.url)); })()`;
  // 主开发 r9479 (5): A JUMP DURING THE ASK FOR THE START — the page holds none (PLANTED) and its ask answers late (1.5 s, line 20); a jump lands meanwhile (the page's own reset, as a map's jump
  // makes it): the continuation schedules NOTHING. RED: a check that always says «still»: the stale start is asked above the jumped view
  const LATE_INFO = `(u) => (/[?&]info=1/.test(u) ? { __delay: 1500, __data: { gap: { tailStartLine: 20, totalLines: 40, ceiling: 'stamp' } } } : null)`;
  await closeOpened();
  const R = await wheeled('r', 'v._gapBounds = null', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });
  check(`R (r9479 (5)): a jump during the ask for the start — the late answer schedules nothing (${R.info} ask for it, lines asked after: ${JSON.stringify(R.lines)})`, R.info >= 1 && !!R.lines && R.lines.length === 0, R);
  await closeOpened();
  const Rr = await wheeled('rr', 'v._gapBounds = null; v._atStill = () => true; v._askStill = () => true', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });   // r10016: the record's check planted away too
  check(`Rr — RED CONTROL (no check after the await): the stale start asked across the jump (${JSON.stringify(Rr.lines)})`, Rr.info >= 1 && !!Rr.lines && Rr.lines.includes(20), Rr);
  // 主开发 r9479 (1) + (7) (ii): THE MARK ON THE REAL HUB, AND A REAL ADOPTION. The hub's own answers: the same mark after an append, another for the adopted id's file and for a replaced file;
  // then the stand-in's resume of «jo» speaks first under a NEW id (the CLI's implicit fork: the hub's own adoption road, claude-stream-json.js): the page's asks name the new file
  const markOf = (bsid) => P.ev(`fetch('/api/session-history-gap?backend=claude&backendSessionId=${bsid}&cwd=' + encodeURIComponent(${JSON.stringify(CWD)}) + '&info=1&mark=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`);
  await closeOpened();
  const JO = await open('jo');
  const m1 = await markOf(SIDS.jo);
  fs.appendFileSync(path.join(projDir, SIDS.jo + '.jsonl'), JSON.stringify(rec(SIDS.jo, 'jo', 701, 'user', 'Question 701 of jo: appended while open')) + '\n');
  const m1b = await markOf(SIDS.jo), mNew = await markOf(NEW_ID.jo), mR1 = await markOf(SIDS.jr);
  { const fpR = path.join(projDir, SIDS.jr + '.jsonl'); fs.copyFileSync(fpR, fpR + '.new'); fs.renameSync(fpR + '.new', fpR); }
  const mR2 = await markOf(SIDS.jr);
  check(`J (r9479 (1)): the hub's mark of a file (${m1}) is the SAME after an append (${m1b}), ANOTHER for the adopted id's file (${mNew}) and for a replaced file (${mR1} → ${mR2}) — never the raw numbers`, typeof m1 === 'string' && m1.length === 16 && m1b === m1 && typeof mNew === 'string' && mNew !== m1 && typeof mR1 === 'string' && typeof mR2 === 'string' && mR2 !== mR1, { m1, m1b, mNew, mR1, mR2 });
  fs.writeFileSync(path.join(ADOPT_DIR, SIDS.jo + '.go'), '1');
  const adopted = JO.S0 ? await waitFor('the hub\'s adoption of the new id', () => P.ev(`(() => { const v = ${VIEW(JO.S0)}; const ids = v && v._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(NEW_ID.jo)} ? ids.backendSessionId : null; })()`), 30000, 200) : null;
  const askMark = adopted ? await P.ev(`fetch('/api/session-history-gap?' + ${VIEW(JO.S0)}._gapQueryBase() + '&info=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`) : null;
  check(`J (r9479 (7) (ii)): the stand-in DROVE a real adoption — its resume spoke first under a new id and the hub adopted it (the page's ids name ${adopted ? 'the new id' : 'the OLD id still'}); the page's own ask now reads the new file (its mark ${askMark === mNew ? 'is the fork’s' : 'is ' + askMark})`, adopted === NEW_ID.jo && askMark === mNew, { adopted, askMark, mNew });

  // ── THE FOLLOW (主开发 r9822) ──
  // MUST ONE — THE ROAD'S FIRST PAGE, NO PLANTED MARK: the probe seeds the road's mark from the file its start came from; the stand-in's resume then speaks under a NEW id (the hub's own
  // adoption). K1, «ko»: that id's file holds the same messages (as the program goes on with a conversation): the first page above the list is refused by name, its lines being the old
  // file's, and asked ONCE by the record the window stands at: it reads on in the present file, no message missing and none twice. M1, «ma»: the file holds OTHER ids: nothing of it is drawn,
  // the row says it with its press. RED (M1r, «mb»): the road's mark only its own answers' (nothing seeded from the probe): the first ask carries no mark, the hub refuses nothing, and
  // lines of the other file are drawn above the window
  const adoptBefore = (key, { line = false } = {}) => async (H) => {   // `line`: the hub's settings line is written first, and the program reads it right behind the init that names the new id
    const seeded = await waitFor(`the probe of ${key} (the road's seed)`, () => P.ev(`${VIEW(H.S0)}._gapStartFile || null`), 30000, 100), hubMark = await markOf(SIDS[key]);   // stale-pins: kept — the page's own field, read there
    if (line) { fs.writeFileSync(LINE_NOW, '1'); await waitFor(`the hub's settings line to ${key}`, async () => !fs.existsSync(LINE_NOW), 10000, 50); }
    fs.writeFileSync(path.join(ADOPT_DIR, SIDS[key] + '.go'), '1');
    const adopted = await waitFor(`the hub's adoption of ${key}'s new id`, () => P.ev(`(() => { const v = ${VIEW(H.S0)}; const ids = v && v._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(NEW_ID[key])} ? ids.backendSessionId : null; })()`), 30000, 200);
    H.m = { seeded, hubMark, adopted };
  };
  const firstLine = (X) => (X.asks || []).find((u) => /[?&]endLine=/.test(u)) || null;
  const otherDrawn = (X) => (X.H.S0 ? P.ev(`/ of n[ab]:/.test(${VIEW(X.H.S0)}._messageList.textContent)`) : null);
  await closeOpened();
  const K1 = await wheeled('ko', '', NONE, { before: adoptBefore('ko'), stopOn: (S0, t) => `window.__fetches.some((x) => x.at >= ${t} && /[?&]before=/.test(x.url))`, toEnd: true });
  const mk1 = K1.H.m || {}, k1Line = firstLine(K1), k1Nums = K1.H.S0 ? await numbersOf(K1.H.S0, 'ko') : null;
  check(`K1 (law 1): the program goes on with the conversation under a new id (${mk1.adopted === NEW_ID.ko ? 'adopted' : 'NOT adopted'}), its file a copy of it — the first page above the list carries the mark of the old file and is refused by name (${K1.moved} file-moved), then asked by the record the window stands at (${K1.byRecord} ask) and read: ${K1.above} cards above the window, each message once and none missing (${k1Nums && k1Nums.from} to ${k1Nums && k1Nums.to}), no row («${K1.row}»)`,
    mk1.adopted === NEW_ID.ko && !!k1Line && typeof mk1.seeded === 'string' && k1Line.includes('file=' + encodeURIComponent(mk1.seeded)) && K1.moved === 1 && K1.byRecord === 1 && K1.above > 0 && !!k1Nums && k1Nums.torn === null && k1Nums.from === 1 && !(K1.row && /^error:/.test(K1.row)), { m: mk1, k1Line, moved: K1.moved, byRecord: K1.byRecord, above: K1.above, k1Nums, row: K1.row, asks: (K1.asks || []).slice(-5) });
  const MOVED_SAID = /^error: Couldn't load more of this conversation: its saved history moved/;
  await closeOpened();
  const M1 = await wheeled('ma', '', NONE, { before: adoptBefore('ma'), stopOn: (S0) => `(() => { const el = ${VIEW(S0)}._historyStatus; return !!(el && el.isConnected && el.dataset.kind === 'error'); })()` });
  const mm1 = M1.H.m || {}, m1Line = firstLine(M1), m1Other = await otherDrawn(M1), m1Word = M1.H.S0 ? ((await saidOf(M1.t)) || []).find((x) => /[?&]before=/.test(x.url)) || null : null;
  check(`M1 (r9822 MUST ONE): the probe SEEDED the road's mark from the file its start came from (${mm1.seeded && mm1.seeded === mm1.hubMark ? 'the hub\'s own mark of that file' : 'NOT the hub\'s'}); the new id's file holds other messages (${mm1.adopted === NEW_ID.ma ? 'adopted' : 'NOT adopted'}): the first page above the list, asked WITH that mark, is refused by name (${M1.moved} file-moved), the record it stands at is not in the present file (the hub's word: «${m1Word && m1Word.anchor}», ${m1Word && m1Word.cause}) — nothing of that file is drawn (${m1Other === false ? 'none' : 'DRAWN'}), the row says it («${M1.row}») with its press «${M1.press}»`,
    typeof mm1.seeded === 'string' && mm1.seeded.length === 16 && mm1.seeded === mm1.hubMark && mm1.adopted === NEW_ID.ma && !!m1Line && m1Line.includes('file=' + encodeURIComponent(mm1.seeded)) && M1.moved >= 1 && !!m1Word && m1Word.anchor === 'unplaced' && MOVED_SAID.test(M1.row || '') && M1.press === 'Open again' && m1Other === false,
    { m: mm1, m1Line, m1Word, moved: M1.moved, row: M1.row, press: M1.press, asks: (M1.asks || []).slice(-6) });
  if (M1.H.S0) await shotOf(P, 'history-at-file-moved-row.en.png', M1.H.S0);
  if (M1.H.S0 && M1.press) {   // …THE PRESS (r9479 (3)): the window's own reload, by the keyboard (r9822 (a)); nothing is drawn over the window until then
    const tK = await P.ev('Date.now()');
    const focused = await P.ev(`(() => { const v = ${VIEW(M1.H.S0)}; const link = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (!link) return null; link.focus(); return { on: document.activeElement === link, tab: link.tabIndex }; })()`);
    for (const type of ['keyDown', 'keyUp']) await P.S('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    const reopened = await waitFor('the press\'s own reload (an attach answer)', () => P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(M1.H.S0)} && x.at >= ${tK}).length || null`), 20000, 100); await sleep(800);
    const rowAfter = await P.ev(`(() => { const el = ${VIEW(M1.H.S0)}._historyStatus; return el && el.isConnected ? el.textContent.trim() : null; })()`);
    check(`M1: the press, focused (tab stop ${focused && focused.tab}) and pressed by Enter, no mouse, opens it again: the window's own reload (${reopened || 0} attach answer), the row gone (${rowAfter ? '«' + rowAfter + '»' : 'none'})`, !!focused && focused.on === true && !!reopened && !(rowAfter && /saved history moved/.test(rowAfter)), { focused, reopened, rowAfter });
  }
  await closeOpened();
  const M1r = await wheeled('mb', 'v._atHeldFile = (m) => (m && m._gapFile) || null', NONE, { before: adoptBefore('mb', { line: true }), stopOn: LINE_ASKED });
  const mmr = M1r.H.m || {}, m1rLine = firstLine(M1r), m1rOther = await otherDrawn(M1r);
  const m1rNow = M1r.H.S0 ? await P.ev(`${VIEW(M1r.H.S0)}._getSessionIds().backendSessionId`) : null;   // (read more than 1.5 s behind the ask: a hub that takes a message for the older conversation holds the window as that one's a second later)
  const m1rTook = fs.existsSync(path.join(ADOPT_DIR, 'receipts')) && fs.readFileSync(path.join(ADOPT_DIR, 'receipts'), 'utf8').split('\n').includes(NEW_ID.mb);   // (the program's own note of it: a line that never came moves nothing either)
  check(`M1r: the settings line the hub wrote to it (${m1rTook ? 'read by its program' : 'NEVER read by its program'}) moves nothing — the page asked for the conversation it goes on in (${m1rLine && m1rLine.includes(NEW_ID.mb) ? 'the new one' : 'NOT the new one'}), and the window is that one's still (${m1rNow === NEW_ID.mb ? 'it is' : 'it is NOT'})`, m1rTook && mmr.adopted === NEW_ID.mb && !!m1rLine && m1rLine.includes(NEW_ID.mb) && m1rNow === NEW_ID.mb, { m: mmr, m1rLine, m1rNow, m1rTook });
  check(`M1r — RED CONTROL (nothing seeded from the probe): after the same adoption (${mmr.adopted === NEW_ID.mb ? 'adopted' : 'NOT adopted'}) the first ask carries NO mark (${m1rLine && /[?&]file=/.test(m1rLine) ? 'a mark' : 'none'}), the hub refuses nothing (${M1r.moved} file-moved), and messages of the other file are drawn above the window (${m1rOther}) with no word of it (${M1r.row})`,
    mmr.adopted === NEW_ID.mb && !!m1rLine && !/[?&]file=/.test(m1rLine) && M1r.moved === 0 && m1rOther === true && !/^error/.test(M1r.row || ''), { m: mmr, m1rLine, moved: M1r.moved, row: M1r.row, m1rOther });
  // MUST TWO — A START BELONGS TO THE WINDOW IT WAS LEARNED FOR. PLANTED: the start the page held for the window BEFORE a redraw (line 20: the list's start of a file since changed); the
  // redraw, then the scroll up past the list's beginning. The redraw forgot the start and learned it again (the map's probe asked anew) before a line was asked by it: the first line asked is
  // the hub's own start. M2a: the press «Open again» (the moved row, pressed by the keyboard); M2b: a redraw with no move, the hub's list made anew meanwhile (another epoch: PLANTED; a re-attach the page heals by a full reset; the same list drawn again keeps its start: test-chat-list-made-anew §1). RED (M2ar / M2br):
  // the forget planted away — the page above is asked from line 20, and what lies between is read by no road
  const FORGET_COUNTED = 'window.__forgot = 0; { const f0 = v._forgetResident.bind(v); v._forgetResident = () => { window.__forgot++; f0(); }; }';
  const FORGET_NONE = 'window.__forgot = 0; v._forgetResident = () => { window.__forgot++; }';
  const TAIL20 = 'v._gapBounds = { ...(v._gapBounds || {}), tailStartLine: 20 }';
  const redrawBefore = (how) => async (H) => {
    const tP = await P.ev('Date.now()');
    let focused = null;
    if (how === 'press') {
      await P.ev(`(${VIEW(H.S0)}._atMovedRow(), true)`);
      focused = await P.ev(`(() => { const v = ${VIEW(H.S0)}; const link = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (!link) return false; link.focus(); return document.activeElement === link; })()`);
      for (const type of ['keyDown', 'keyUp']) await P.S('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    } else await P.ev(`(() => { const v = ${VIEW(H.S0)}; v._drawnEpoch = 1; v._seqPoisoned = true; v._reattach(); return true; })()`);
    const redrawn = await waitFor(`the ${how === 'press' ? 'press\'s' : 're-attach\'s'} redraw of ${H.S0}, its map up`, () => P.ev(`(() => { const v = ${VIEW(H.S0)}; return window.__forgot >= 1 && v._gapMinimapActive && !v._gapMinimapLoading && window.__attached.some((x) => x.sid === ${JSON.stringify(H.S0)} && x.at >= ${tP}) ? true : null; })()`), 20000, 100);
    H.p = { tP, focused, redrawn: !!redrawn, forgot: await P.ev('window.__forgot') };
  };
  for (const [key, how, red] of [['me', 'press', false], ['mf', 'press', true], ['mc', 'reattach', false], ['md', 'reattach', true]]) {
    await closeOpened();
    const X = await wheeled(key, `${TAIL20}; ${red ? FORGET_NONE : FORGET_COUNTED}`, NONE, { before: redrawBefore(how), stopOn: LINE_ASKED });
    const p = X.H.p || {}, hubStart = X.H.S0 ? ((await askFor(X.H.S0, 'info=1')).gap || {}).tailStartLine : null, first = (X.lines || [])[0];
    const name = `${how === 'press' ? 'M2a' : 'M2b'}${red ? 'r' : ''}`, facts = { p, lines: X.lines, hubStart, row: X.row };
    if (!red) check(`${name} (r9822 MUST TWO — ${how === 'press' ? 'the press «Open again», pressed by the keyboard (' + (p.focused ? 'focused' : 'NOT focused') + ')' : 'a redraw with no move from a list made anew, a re-attach healed by a full reset'}, then the scroll up): the redraw ran (${p.redrawn ? 'its attach answer taken' : 'NOT taken'}) and forgot the start the page held (${p.forgot} forget), and learned it again: the first line asked above the list is ${first}, the hub's own start (${hubStart}), never line 20`,
      p.redrawn === true && (how !== 'press' || p.focused === true) && p.forgot >= 1 && Number.isInteger(hubStart) && hubStart > 500 && first === hubStart, facts);
    else check(`${name} — RED CONTROL (the forget planted away): the redraw ran (${p.forgot} forget asked, nothing forgotten) and the first line asked is the start of the window before it (${first})`, p.redrawn === true && p.forgot >= 1 && first === 20, facts);
  }
  // r9822 (b) (c) (e): THE MINIMAP's REFUSAL ON A MOVED FILE — PLANTED: the map holds another file's mark (the map drawn before its file
  // moved); the map's own jump (the minimap's time callback) to a message of the person's, the only ones the map has a row for (line 4), past the window: the teleport is refused by the hub (file-moved),
  // the map is asked again (its mark now the hub's), and the press is made ONCE MORE by itself, by the line that map has for the turn's time, and lands: no sentence (主开发 r17893: the first press was
  // refused and the person's second one landed). T2 («mw»): the map stays the other file's (PLANTED: whatever is written, it reads so): refused twice, the jump LANDS NOWHERE (the reader's place
  // unchanged, the view not teleported), it asks no third time, and the sentence is said after the second probe answered. RED (TR, «mv»): the check after the await planted away: the release's
  // landing on the nearest card by time, though the hub refused the jump
  const mapJump = async (key, plant) => {
    const X = await open(key);
    if (!X.S0 || !X.drawn) return { X };
    const ts4 = Date.parse(RECS[key][4].timestamp);   // the person's message on line 4
    const before = await P.ev(`(() => { const v = ${VIEW(X.S0)}; window.__said = []; window.__mapDone = 0; window.__tMoved = 0;
      const real = v._gapFetch.bind(v); v._gapFetch = (u) => real(u).then((r) => { if (/[?&]fullturnmap=1/.test(u)) window.__mapDone = Date.now(); if (/[?&]startLine=/.test(u) && r && r.data && r.data.refused === 'file-moved') window.__tMoved++; return r; });
      const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { window.__said.push({ text, kind: (o && o.kind) || 'info', at: Date.now() }); return s0(text, o); };
      v._gapMapFile = 'x0x0x0x0x0x0x0x0'; ${plant};
      return { st: Math.round(v._messageList.scrollTop), ws: v._windowStart, first: (v._messages || [])[0] && v._messages[0].id }; })()`);
    const tJ = await P.ev('Date.now()');
    const landed = await P.ev(`(async () => { const v = ${VIEW(X.S0)}; const r = await v._chatMinimap._jumpToTime(${ts4}, 4); return !!r; })()`);
    const after = await P.ev(`(() => { const v = ${VIEW(X.S0)}; return { st: Math.round(v._messageList.scrollTop), ws: v._windowStart, first: (v._messages || [])[0] && v._messages[0].id, tele: !!v._teleported, refused: v._lastTeleportRefused === true, map: v._gapMapFile || null, active: !!v._gapMinimapActive, said: window.__said.slice(), mapDone: window.__mapDone, moved: window.__tMoved }; })()`);
    const asks = (await asksOf(tJ)) || [], teles = asks.filter((u) => /[?&]startLine=/.test(u));
    return { X, landed, before, after, teles, teleAsk: teles[0] || null, mapAsk: asks.find((u) => /[?&]fullturnmap=1/.test(u)) || null, hubMark: await markOf(SIDS[key]) };
  };
  const JUMP_SAID = 'Couldn\'t jump there: this conversation\'s saved history moved — the minimap is drawn again';
  const JUMP_BEING = 'Couldn\'t jump there: this conversation\'s saved history moved — the minimap is being drawn again';   // 主开发 r10016 R6
  await closeOpened();
  const OLD_MARK = 'file=x0x0x0x0x0x0x0x0', T = await mapJump('mt', ''), tErr = T.after ? T.after.said.filter((x) => x.kind === 'error').map((x) => x.text) : null;
  check(`T (主开发 r17893): a press on a map of another file — the hub refuses it (${T.after && T.after.moved} file-moved, its ask carrying the map's mark: ${T.teleAsk && T.teleAsk.includes(OLD_MARK) ? 'yes' : 'NO'}), the map is asked again (${T.mapAsk ? 'asked' : 'NOT asked'}; its mark the hub's: ${T.after && T.after.map === T.hubMark ? 'yes' : 'NO'}), and the same press, made once more by itself with that mark (${T.teles ? T.teles.length : 0} asks in all), LANDS (${T.landed ? 'landed' : 'NOTHING LANDED'}, ${T.after && T.after.tele ? 'its page drawn' : 'no page drawn'}); no refusal is said (${JSON.stringify(tErr)})`,
    !!T.after && T.landed === true && T.after.moved === 1 && T.teles.length === 2 && T.teleAsk.includes(OLD_MARK) && typeof T.hubMark === 'string' && T.teles[1].includes('file=' + encodeURIComponent(T.hubMark)) && !!T.mapAsk && T.after.map === T.hubMark && T.after.active === true && T.after.tele && T.after.refused === false && tErr.length === 0,
    { before: T.before, after: T.after, teles: T.teles, mapAsk: T.mapAsk, hubMark: T.hubMark });
  await closeOpened();
  const T2 = await mapJump('mw', 'Object.defineProperty(v, \'_gapMapFile\', { get: () => \'x0x0x0x0x0x0x0x0\', set: () => { }, configurable: true })');
  const tSaid = T2.after ? T2.after.said.find((x) => x.text === JUMP_SAID) : null, tBeing = T2.after ? T2.after.said.find((x) => x.text === JUMP_BEING) : null;
  check(`T2 (r9822 (b) (c)): …and one whose map stays another file's is refused twice (${T2.after && T2.after.moved} file-moved, ${T2.teles ? T2.teles.length : 0} asks: no third) and LANDS NOWHERE (${T2.landed ? 'LANDED' : 'nothing landed'}, the reader's place ${T2.before && T2.after && Math.abs(T2.after.st - T2.before.st) <= 2 && T2.after.first === T2.before.first ? 'unchanged' : 'MOVED'}, ${T2.after && T2.after.tele ? 'TELEPORTED' : 'not teleported'}); the sentence said after the second probe answered (${tSaid && T2.after.mapDone > 0 && tSaid.at >= T2.after.mapDone ? 'after' : 'NOT after'}), and — r10016 R6 — the map's being drawn again said BEFORE it answered (${tBeing && T2.after.mapDone > 0 && tBeing.at <= T2.after.mapDone ? 'before' : 'NOT before'})`,
    !!T2.after && T2.landed === false && T2.after.refused === true && T2.after.moved === 2 && T2.teles.length === 2 && T2.teles.every((u) => u.includes(OLD_MARK)) && !T2.after.tele && Math.abs(T2.after.st - T2.before.st) <= 2 && T2.after.first === T2.before.first && !!T2.mapAsk && T2.after.active === true && !!tSaid && tSaid.kind === 'error' && T2.after.mapDone > 0 && tSaid.at >= T2.after.mapDone && !!tBeing && tBeing.at <= T2.after.mapDone,
    { before: T2.before, after: T2.after, teles: T2.teles });
  if (T2.X && T2.X.S0) await shotOf(P, 'history-at-jump-refused.en.png', T2.X.S0);
  await closeOpened();
  // (主开发 r15242 (a): a jump that drew nothing lands by time only in a view that shows the whole conversation — planted too, the release had neither)
  const TR = await mapJump('mv', 'Object.defineProperty(v, \'_lastTeleportRefused\', { get: () => false, set: () => { }, configurable: true }); v._atShowsWhole = () => true');
  check(`TR — RED CONTROL (the checks after the teleport's await planted away): the hub refused the jump (${TR.after && TR.after.moved} file-moved) and the jump LANDED anyway (${TR.landed ? 'on the nearest card by time' : 'nowhere'}; the reader's place ${TR.before && TR.after && Math.abs(TR.after.st - TR.before.st) > 2 ? 'moved' : 'unchanged'})`,
    !!TR.after && TR.after.moved === 1 && TR.landed === true && !TR.after.tele && TR.teles.length === 1, { before: TR.before, after: TR.after });
  // r9822 (d) (e): THE JUMPED VIEW's NEWER PAGE ON A MOVED FILE — a real jump (the map's own, to line 5: the slab 0–599, its mark the hub's),
  // then PLANTED: the jumped view's mark another file's; real wheels down at the slab's bottom ask the newer page, the hub refuses it: the
  // row says the history moved, with its press «Open again» (final: the down road stops). (d): a passing status said after it («No earlier
  // messages», the loading pill) does not replace it; IN-PLACE RED: the final mark planted away — the same passing status replaces it
  await closeOpened();
  const D = await open('mu');
  if (D.S0 && D.drawn) {
    const ts5 = Date.parse(RECS.mu[5].timestamp);
    await P.ev(`(async () => { const v = ${VIEW(D.S0)}; await v._chatMinimap._jumpToTime(${ts5}, 5); return true; })()`);
    const jumped = await waitFor('the jump of mu (a teleported view with its file\'s mark)', () => P.ev(`(() => { const v = ${VIEW(D.S0)}; return v._teleported && v._gapTeleFile && Number.isFinite(v._gapCursorDown) ? v._gapTeleFile : null; })()`), 20000, 100);
    const dMark = await markOf(SIDS.mu);
    await P.ev(`(() => { const v = ${VIEW(D.S0)}; window.__dMoved = 0; const real = v._gapFetch.bind(v); v._gapFetch = (u) => real(u).then((r) => { if (/[?&]startLine=/.test(u) && r && r.data && r.data.refused === 'file-moved') window.__dMoved++; return r; }); v._gapTeleFile = 'x0x0x0x0x0x0x0x0'; return true; })()`);
    const tD = await P.ev('Date.now()'), ptD = await listPoint(D.S0);
    const dRow = `(() => { const v = ${VIEW(D.S0)}; const el = v._historyStatus; return el && el.isConnected && el.dataset.kind === 'error' ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`;
    for (let k = 0; k < 20; k++) {
      if (await P.ev(dRow)) break;
      await P.ev(`(() => { const l = ${VIEW(D.S0)}._messageList; l.scrollTop = l.scrollHeight; return 1; })()`);
      for (let n = 0; n < 4; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptD.x, y: ptD.y, deltaX: 0, deltaY: 1200 });
      await sleep(300);
    }
    const row = await waitFor('the moved row of the jumped view\'s newer page', () => P.ev(dRow), 10000, 100);
    const st = await P.ev(`(() => { const v = ${VIEW(D.S0)}; const el = v._historyStatus; const b = el && el.querySelector('[role="button"]'); return { moved: window.__dMoved, press: b ? b.textContent : null, stopped: v._gapDownIdleUntil === Infinity, final: v._historyFinal === true }; })()`);
    const newer = ((await asksOf(tD)) || []).find((u) => /[?&]startLine=/.test(u)) || null;
    check(`D (r9822 (e)): the jumped view (its mark the hub's: ${jumped && jumped === dMark ? 'yes' : 'NO'}) asks its newer page with the mark it holds (${newer && newer.includes('file=x0x0x0x0x0x0x0x0') ? 'carried' : 'NOT carried'}) and the hub refuses it (${st.moved} file-moved): the row says the history moved («${row}») with its press «${st.press}»; the down road stops (${st.stopped ? 'stopped' : 'NOT stopped'})`,
      !!jumped && jumped === dMark && !!newer && newer.includes('file=x0x0x0x0x0x0x0x0') && st.moved >= 1 && typeof row === 'string' && /^error: Couldn't load more of this conversation: its saved history moved/.test(row) && st.press === 'Open again' && st.stopped && st.final, { jumped, dMark, newer, st, row });
    if (row) await shotOf(P, 'history-at-jumped-moved-row.en.png', D.S0);
    // (d): the passing statuses the page says — «No earlier messages» (its own producer) and the loading pill (_beginHistoryLoad's call)
    const kept = await P.ev(`(() => { const v = ${VIEW(D.S0)}; v._noEarlierSaid = false; v._noEarlier(true); v._showHistoryStatus('Loading earlier messages…', { spinner: true, kind: 'loading' }); const el = v._historyStatus; return el && el.isConnected ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`);
    // 主开发 r10016 MUST B: a refused map click over the final row — its passing sentences (R6: «being drawn again», then the outcome) are
    // said, and when they hide the moved row and its press come back: the road stays stopped and SAYS why
    const tsFar = Date.parse(RECS.mu[650].timestamp);
    const MOVED_ROW = /^error: Couldn't load more of this conversation: its saved history moved/;
    const rowNow = `(() => { const v = ${VIEW(D.S0)}; const el = v._historyStatus; const b = el && el.isConnected && el.querySelector('[role="button"]'); return el && el.isConnected ? { text: el.dataset.kind + ': ' + el.textContent.trim(), press: b ? b.textContent : null, stopped: v._gapDownIdleUntil === Infinity } : { text: null, press: null, stopped: v._gapDownIdleUntil === Infinity }; })()`;
    const refusedClick = () => P.ev(`(async () => { const v = ${VIEW(D.S0)}; let own = null; Object.defineProperty(v, '_gapMapFile', { get: () => 'x0x0x0x0x0x0x0x0', set: (x) => { own = x; }, configurable: true, enumerable: true }); try { const r = await v._chatMinimap._jumpToTime(${tsFar}, 650); return { landed: !!r, refused: v._lastTeleportRefused === true }; } finally { Object.defineProperty(v, '_gapMapFile', { value: own, writable: true, configurable: true, enumerable: true }); } })()`);   // the map stays another file's till this press is over: refused twice (T2), and what the hub said of it is the map's mark from then on
    const b1 = await refusedClick();
    const during = await P.ev(rowNow);
    const back = await waitFor('the moved row back once the passing sentence hid', async () => { const x = await P.ev(rowNow); return x && x.text && MOVED_ROW.test(x.text) && x.press === 'Open again' ? x : null; }, 20000, 200);
    check(`D (r10016 MUST B): a refused map click over the final moved row (${b1 && b1.refused ? 'refused' : 'NOT refused'}, ${b1 && b1.landed ? 'LANDED' : 'nothing landed'}) says its passing sentence («${during && during.text}»), and when it hides the moved row and its press are back («${back && back.text}», «${back && back.press}»; the road stopped and saying why: ${back && back.stopped ? 'yes' : 'NO'})`,
      !!b1 && b1.refused === true && b1.landed === false && !!during && /^error: Couldn't jump there/.test(during.text || '') && !!back && back.text === row && back.press === 'Open again' && back.stopped === true, { b1, during, back, row });
    const replaced = await P.ev(`(() => { const v = ${VIEW(D.S0)}; v._historyFinalRow = null; v._historyFinal = false; v._noEarlierSaid = false; v._noEarlier(true); const el = v._historyStatus; return el && el.isConnected ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`);
    check(`D (r9822 (d)): a final row is not replaced by a passing status — after «No earlier messages» and the loading pill it still says «${kept}»; IN-PLACE RED (the final mark planted away): the same status replaces it («${replaced}»)`,
      typeof kept === 'string' && kept === row && typeof replaced === 'string' && /^info: No earlier messages/.test(replaced), { row, kept, replaced });
    // MUST B's RED, in place: today's guard planted (a passing error hides and nothing comes back) — the moved row shown again, the same
    // refused click: once the sentence hides the road is stopped and nothing says why
    await P.ev(`(() => { const v = ${VIEW(D.S0)}; v._hideHistoryStatus(); v._atMovedRow(); v._passHistoryStatus = () => v._hideHistoryStatus(); return true; })()`);
    const b2 = await refusedClick();
    const silent = await waitFor('the passing sentence hidden (today\'s guard)', async () => { const x = await P.ev(rowNow); return x && !(x.text && /Couldn't jump there/.test(x.text)) ? x : null; }, 20000, 200);
    check(`D — MUST B's RED CONTROL (today's guard planted: the passing error hides, nothing comes back): after the same refused click (${b2 && b2.refused ? 'refused' : 'NOT refused'}) the road is stopped (${silent && silent.stopped ? 'stopped' : 'not stopped'}) and nothing says why (row ${silent && silent.text ? '«' + silent.text + '»' : 'none'})`,
      !!b2 && b2.refused === true && !!silent && silent.stopped === true && !silent.text, { b2, silent });
    // 主开发 r10016 R4: a jump that LANDS ends a final row — the moved row shown again (today's guard taken back), a map click on the map
    // drawn again (its mark the hub's) lands, and the row is gone
    await P.ev(`(() => { const v = ${VIEW(D.S0)}; delete v._passHistoryStatus; v._atMovedRow(); return true; })()`);
    // the row over the list is OPAQUE (主开发 r10016, the lane's own find): its pill's background is the theme's dialog surface; IN-PLACE RED:
    // the release's hover tint planted on the pill — a translucent row (a card's words show through)
    const pill = await P.ev(`(() => { const v = ${VIEW(D.S0)}; const p = v._historyStatus && v._historyStatus.querySelector('.chat-system'); if (!p) return null; const a = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const parts = m[1].split(',').map((x) => parseFloat(x)); return parts.length > 3 ? parts[3] : 1; }; const own = getComputedStyle(p).backgroundColor; p.style.background = 'var(--bg-hover)'; const tint = getComputedStyle(p).backgroundColor; p.style.background = ''; return { own, ownA: a(own), tint, tintA: a(tint) }; })()`);
    check(`the row over the list is OPAQUE (主开发 r10016): its background ${pill && pill.own} (alpha ${pill && pill.ownA}); IN-PLACE RED, the release's hover tint: ${pill && pill.tint} (alpha ${pill && pill.tintA}) — a card's words would show through`,
      !!pill && pill.ownA === 1 && typeof pill.tintA === 'number' && pill.tintA < 1, pill);
    if (D.S0) await shotOf(P, 'history-at-row-opaque.en.png', D.S0);
    const landR4 = await P.ev(`(async () => { const v = ${VIEW(D.S0)}; const before = !!(v._historyStatus && v._historyStatus.isConnected); const r = await v._chatMinimap._jumpToTime(${tsFar}, 650); const el = v._historyStatus; return { before, landed: !!r, row: el && el.isConnected ? el.textContent.trim() : null }; })()`);
    check(`D (r10016 R4): a jump that LANDS ends a final row — the moved row stood (${landR4 && landR4.before ? 'yes' : 'NO'}), the map click on the map drawn again landed (${landR4 && landR4.landed ? 'landed' : 'NOT landed'}), and the row is gone (${landR4 && landR4.row ? '«' + landR4.row + '»' : 'none'})`,
      !!landR4 && landR4.before === true && landR4.landed === true && !(landR4.row && /saved history moved/.test(landR4.row)), landR4);
  } else check('D: the long conversation «mu» opened past its first message', false, D);
  // r9822 (e) (g): AN ANSWER WITH NO START (PLANTED: `gap: null` where the page holds no start: no transcript, its copy not taken yet): the page asks once, says nothing, asks no line, and waits
  // 5 s (the sentinel's own retry time); a wheel after the wait asks again by itself
  const NO_START = `(u) => (/[?&]info=1/.test(u) ? { gap: null } : null)`;
  await closeOpened();
  const N = await wheeled('mn', 'v._gapBounds = null', NO_START, { stopOn: () => 'window.__info >= 1' });
  check(`N (r9822 (e) (g)): an info answer with no start — asked once (${N.info} info ask), nothing said (${N.row ? '«' + N.row + '»' : 'no row'}), no line asked (${JSON.stringify(N.lines)}), and the road waits its 5 s (${N.retryIn} ms left when read, 1.5 s after the answer)`,
    N.info === 1 && !N.row && !!N.lines && N.lines.length === 0 && Number.isFinite(N.retryIn) && N.retryIn > 1500 && N.retryIn <= 5000, { info: N.info, row: N.row, lines: N.lines, retryIn: N.retryIn });
  if (N.H.S0) {
    const ptN = await listPoint(N.H.S0);
    const again = await waitFor('the second info ask of mn (a wheel after the wait)', async () => { const n = await P.ev('window.__info'); if (n >= 2) return n; for (let k = 0; k < 4; k++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptN.x, y: ptN.y, deltaX: 0, deltaY: -1200 }); return null; }, 15000, 500);
    const times = await P.ev(`window.__fetches.filter((x) => x.stub && x.at >= ${N.t} && /[?&]info=1/.test(x.url)).map((x) => x.at)`);
    check(`N (r9822 (g)): the sentinel asks again BY ITSELF once its wait is over (at the person's wheel: ${again || 0} info asks; ${times && times.length >= 2 ? (times[1] - times[0]) + ' ms after the first' : 'no second'})`, (again || 0) >= 2 && Array.isArray(times) && times.length >= 2 && times[1] - times[0] >= 4900, { again, times });
  }
  // 主开发 r10016 R1: THE SEARCH DOOR takes the minimap door's line — a search jump on a map of another file is refused and lands nowhere
  // (never on the nearest card by time); RED (TSr): the check after the teleport planted away — the release's landing by time
  const searchJump = async (key, plant) => {
    const X = await open(key);
    if (!X.S0 || !X.drawn) return { X };
    const ts5 = Date.parse(RECS[key][5].timestamp);
    const before = await P.ev(`(() => { const v = ${VIEW(X.S0)}; v._gapMapFile = 'x0x0x0x0x0x0x0x0'; ${plant}; return { st: Math.round(v._messageList.scrollTop), first: (v._messages || [])[0] && v._messages[0].id }; })()`);
    const landed = await P.ev(`(async () => { const v = ${VIEW(X.S0)}; const r = await v.jumpToFileMatch({ line: 5, ts: ${ts5} }); return !!r; })()`);
    const after = await P.ev(`(() => { const v = ${VIEW(X.S0)}; return { st: Math.round(v._messageList.scrollTop), first: (v._messages || [])[0] && v._messages[0].id, tele: !!v._teleported, refused: v._lastTeleportRefused === true }; })()`);
    return { X, landed, before, after };
  };
  await closeOpened();
  const TSg = await searchJump('sa', '');
  check(`TS (r10016 R1): a search jump on a map of another file is refused (${TSg.after && TSg.after.refused ? 'refused' : 'NOT refused'}) and lands nowhere (${TSg.landed ? 'LANDED' : 'nothing landed'}; the reader's place ${TSg.before && TSg.after && Math.abs(TSg.after.st - TSg.before.st) <= 2 && TSg.after.first === TSg.before.first ? 'unchanged' : 'MOVED'}, ${TSg.after && TSg.after.tele ? 'TELEPORTED' : 'not teleported'})`,
    !!TSg.after && TSg.landed === false && TSg.after.refused === true && !TSg.after.tele && Math.abs(TSg.after.st - TSg.before.st) <= 2 && TSg.after.first === TSg.before.first, { before: TSg.before, after: TSg.after });
  await closeOpened();
  const TSr = await searchJump('sb', 'Object.defineProperty(v, \'_lastTeleportRefused\', { get: () => false, set: () => { }, configurable: true })');
  check(`TSr — RED CONTROL (the check after the teleport planted away: the release's search door): the refused search jump LANDED anyway (${TSr.landed ? 'on the nearest card by time' : 'nowhere'})`, TSr.landed === true, { before: TSr.before, after: TSr.after });

  // ── 主开发 r10016 (b) / r10339 (3) (4): THE TABLE — each DOOR against each thing that can LAND during its wait, each REPLY the road can
  //    answer it, and BOTH ORDERS where two of its asks can be in flight; its axes READ FROM THE CODE (AXES, above) ──
  // doors: UP the scroll up from the list's own first message (the window brought there by a press) · JUP the scroll up in a jumped view (MUST A's ground, PLANTED: the page's start and map name
  //   another file — a file that moved since its probe — a press on line 400 refused, the map drawn again, and the press made once more by itself landed: its slab 100–699, its older page from line 100) · LATER
  //   the jumped view's newer page (a jump to line 5 landed: its slab 0–599, the newer page from 600) · INFO the start asked (the page holding none) · MAP the minimap jump · SEARCH the search
  //   jump · PRESS the row's press «Open again» (its wait: the redraw's map probe)
  // landings: ADOPT the stand-in's resume speaks under a new id (the hub's own adoption) · REDRAW a re-attach healed by a full reset, its list made anew (another epoch, PLANTED: the same list drawn again crosses no ask for a start or a map) · JUMP2 a second jump that lands outside what the door
  //   asked for (to line 50; for the two whose page lies below that, to line 650) · NONE nothing
  // replies: FM the file moved (a PLANTED mark of another file; the hub's own refusal)
  // order: ORDER two jumps sent at once (to line 5, then to line 400), the SECOND's reply held and the first's let through, then the second's handed over
  // The door's ask is HELD — its reply fetched at once and handed to the page only after the landing — then judged: (i) never lines of one file over a window of another with no row; (ii)
  // never a stopped road with nothing said; (iii) never a refusal of a page the hub served as right; (iv) a reply whose wait a redraw or a jump crossed writes nothing (its window is gone);
  // (v) a lawful reply is drawn; (viii) a press on the map that a redraw crossed is made once more, by itself, and lands (主开发 r17893); (vi) OF OVERLAPPING JUMPS THE LAST ONE ASKED LANDS (主开发 r10339 law (1)); (vii) every refusal the hub answers is HEARD — never a Retry that cannot read
  // (law (2)). REDS: R665 the judge at 665a6788b (no record: a reply judged against the view's marks after the wait, nothing stale by count) · L1 02832c78c's record (a jump stale by ANY
  // landing — an older jump's too)
  // (the mark of the lines an older page was asked at stands guard too since record 4909: a redraw or a jump forgets it, and the late answer is dropped for that alone. That judge had no such
  // guard: the plant gives the mark back as the answer is judged. The same for the marker's own count (`_gapEpoch`), which a jump and a redraw move since the older part is forgotten in one
  // place (src/lib/chat-floor.js _forgetOlder): the plant keeps it where it was)
  const TODAY_JUDGE = 'const fo = v._forgetOlder; v._forgetOlder = function (from) { const s = this._seekSentinel, e = s && s._gapEpoch, r = fo.call(this, from); if (s) s._gapEpoch = e; return r; }; const ask0 = v._askRecord.bind(v); v._askRecord = (door, file) => { const r = ask0(door, file), s = v._seekSentinel, at = s && s._gapCursor; if (door === \'up\' && s) r.markBack = () => { s._gapCursor = at; }; return r; }; v._askStill = (rec) => { if (rec && rec.markBack) rec.markBack(); return true; }; v._atJudge = (rec, data) => ((data && data.refused === \'file-moved\') ? \'moved\' : (rec && rec.door === \'up\' && data && data.file && v._atHeldFile(v._seekSentinel) && data.file !== v._atHeldFile(v._seekSentinel)) ? \'moved\' : \'read\');';
  const STILL_02832 = 'v._askStill = (rec, { jumps = true } = {}) => { if (v._disposed) return false; if (!rec) return true; return rec.redraws === (v._gapRedraws || 0) && rec.forgets === (v._gapForgets || 0) && (!jumps || rec.jumps === (v._gapJumps || 0)); };';
  // (W: of an OLDER page alone. The jump that makes the view's ground is refused by the hub once, by name: a judge that called that read made no ground, and the cell did not form)
  const PLANT = { R665: TODAY_JUDGE, L1: STILL_02832, W: `${TODAY_JUDGE} const judgeW = v._atJudge; v._atJudge = (rec, data) => (rec && rec.door === 'up' ? 'read' : judgeW(rec, data));` };
  const STALE_CELL = (c) => TLANDS.includes(c.l) && (c.l === 'REDRAW' || (c.l === 'JUMP2' && c.d !== 'PRESS'));   // a map probe's facts are the file's: a jump leaves it current
  // each cell's law, in one phrase (printed in its row)
  const OUTCOME = (c) => (c.l === 'ORDER' ? 'the newer jump lands, the older writes nothing'
        : c.l === 'FM' ? ({ UP: 'asked by its record in the present file, drawn', JUP: 'the moved row with its press', LATER: 'the moved row with its press', MAP: 'refused, the map drawn again, the press made once more: lands', SEARCH: 'lands nowhere; the map drawn again, said' })[c.d]
          : STALE_CELL(c) ? ({ PRESS: 'a stale probe writes nothing', INFO: 'stale: nothing asked from that start', MAP: c.l === 'REDRAW' ? 'stale: not laid; the press made once more lands' : 'stale: lands nowhere', SEARCH: 'stale: lands nowhere' })[c.d] || 'stale: nothing written'
            : ({ UP: 'read, drawn', JUP: 'read (its file), drawn', LATER: 'read (its file), drawn', INFO: 'the page above is asked from that start, with its file', MAP: 'lands', SEARCH: 'lands', PRESS: 'map drawn' })[c.d]);
  const X0 = '\'x0x0x0x0x0x0x0x0\'', HELD_START = 77;   // a planted mark of another file · the line that the held answer to «where does it begin» says (what is asked from it is read by it)
  // THE AXES (主开发 r10339 (3)): every reply name and every door of the code has its row; RED CONTROL: a refusal name added to a copy of the route
  {
    const red = axesCensus(AXES, CODE);
    const LINE = 'if (req.query.at === \'1\') return res.json({ refused: \'history-at-off\', why: \'one-road\' });';
    const PLANTED = { ...CODE, route: CODE.route.replace(LINE, `${LINE}\n    if (req.query.paused) return res.json({ refused: 'history-paused' });`) };
    const redP = axesCensus(axesOf(PLANTED), PLANTED);
    const OLD = { ...CODE, seek: CODE.seek.replace('&info=1${', '&info=1&at=1${') }, redO = axesCensus(axesOf(OLD), OLD);
    check(`THE AXES ARE READ FROM THE CODE (主开发 r10339 (3)): the replies ${AXES.replies.join(', ')} (the route's history-gap handler, ${AXES.handlerChars} chars); the doors ${AXES.doors.join(', ')} — each name and each door has its row, each door its order, each named why its line: ${red.length ? red.join('; ') : 'nothing missing'}`,
      AXES.replies.length === 3 && AXES.replies.includes(OLD_WORD) && AXES.doors.length >= 5 && red.length === 0, red);
    check(`THE AXES — RED CONTROL (a refusal name «history-paused» added to a copy of the route, with no row): the census names it (${redP.filter((r) => /history-paused/.test(r)).length} doors without its row)`,
      PLANTED.route !== CODE.route && redP.filter((r) => /history-paused/.test(r)).length === TDOORS.length, redP.slice(0, 3));
    check(`THE AXES — RED CONTROL (an ask of the page that carries the word of the road that is gone): the census says so (${redO.join('; ') || 'NOTHING'})`, OLD.seek !== CODE.seek && redO.length >= 1 && /carries the word of the road that is gone/.test(redO[0]), redO.slice(0, 3));
    // 主开发 r17429: `resident-moved` unheard at the one line that hears it; and a door that says «failed» ahead of its record's word (the newer page's two lines changed about)
    const DEAF = { ...CODE, view: CODE.view.replace("if (askedWith && data?.refused === 'resident-moved') {", 'if (false) {') }, redD = axesCensus(axesOf(DEAF), DEAF).filter((r) => / x RM: its line is gone/.test(r));
    const STALE = "      if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }", LAST = { ...CODE, seek: CODE.seek.replace(STALE, '').replace("      // E7 step two (主开发 r9479 (3)): the teleported view's lines", `${STALE}\n$&`) }, redL = axesCensus(axesOf(LAST), LAST);
    check(`THE AXES — RED CONTROLS (主开发 r17429): the page deaf to «resident-moved»: ${redD.length} doors named; the newer page's row said ahead of its record's word: ${redL.join('; ') || 'NOTHING'}`,
      DEAF.view !== CODE.view && redD.length === TDOORS.length && LAST.seek.includes(STALE) && redL.length === 1 && /^the named LATER x RM: its line does not stand before /.test(redL[0]), { redD: redD.slice(0, 2), redL });
  }
  const tableCell = async (c) => {
    const out = { cell: `${c.d} x ${c.l}${c.late ? ', the jump back behind it' : ''}`, late: !!c.late, red: c.red, rk: c.rk || null, outcome: OUTCOME(c), formed: false, why: null, bad: [] };
    try {
      await closeOpened();   // the cell before it (judged inside its own call) and the search scene before the table
      const X = await open(c.key);
      if (!X.S0 || !X.drawn) { out.why = 'the conversation did not open past its first message'; return out; }
      const V = VIEW(X.S0), ts = (i) => Date.parse(RECS[c.key][i].timestamp);
      // the window's own map probe has answered (the seed, the map's file) — a hold set before it could catch the page's first probe
      if (!(await until(() => P.ev(`${V}._gapMinimapActive && !${V}._gapMinimapLoading ? true : null`), 30000, 100))) { out.why = 'the window\'s map probe never answered'; return out; }
      await P.ev(`(() => { const v = ${V}; window.__t = { hold: null, refusals: 0, said: [], rows: [], drawnAfter: [], ofHeld: Symbol('held'), drawnOfHeld: 0, mapsAfter: 0, released: false, relAt: 0, heldIds: [], doorDone: false, aDone: false, matches: 0 };
        const real = v._gapFetch.bind(v);
        v._gapFetch = (u) => { const T = window.__t; const p = real(u).then((r) => { if (r && r.data && r.data.refused === 'file-moved') T.refusals++; return r; });
          if (T.hold && !T.hold.caught && T.hold.re.test(u) && (T.matches++) >= (T.hold.skip || 0)) { T.hold.caught = true; T.hold.url = u; return p.then((r) => {
            if (T.hold.start && r && r.data && r.data.gap) r = { ...r, data: { ...r.data, gap: { ...r.data.gap, tailStartLine: T.hold.start } } };
            T.heldIds = ((r && r.data && r.data.messages) || []).map((m) => { if (m) m[T.ofHeld] = true; return m && m.id; }).filter(Boolean); return new Promise((res) => { T.hold.go = () => res(r); }); }); }
          if (T.back && T.back.re.test(u)) return p.then((r) => new Promise((res) => { if (T.back) T.back.go.push(() => res(r)); else res(r); }));
          return p; };
        const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { const T = window.__t; T.said.push(((o && o.kind) || 'info') + ': ' + text); T.rows.push({ kind: (o && o.kind) || 'info', text: String(text), retry: !!(o && o.retry), label: (o && o.retryLabel) || null, final: !!(o && o.final), after: T.released }); return s0(text, o); };
        const g0 = v._renderGapMsg.bind(v); v._renderGapMsg = (m) => { if (window.__t.released && m && m.id) { window.__t.drawnAfter.push(m.id); if (m[window.__t.ofHeld]) window.__t.drawnOfHeld++; } return g0(m); };
        const f0 = v._chatMinimap.renderFullExtent.bind(v._chatMinimap); v._chatMinimap.renderFullExtent = (a) => { if (window.__t.released) window.__t.mapsAfter++; return f0(a); };
        ${c.red ? PLANT[c.rk] : ''}
        return true; })()`);
      // the door's own ground
      if (c.d === 'UP' || c.d === 'INFO') {
        const j = await P.ev(`(async () => { const v = ${V}; await v.jumpToIndex(0); return { ws: v._windowStart, tele: !!v._teleported }; })()`);
        if (!j || j.ws !== 0 || j.tele) { out.why = `the window did not come to the list's first message (${JSON.stringify(j)})`; return out; }
      }
      if (c.d === 'JUP') {
        const j = await P.ev(`(async () => { const v = ${V}; v._gapStartFile = 'x0x0x0x0x0x0x0x0'; v._gapMapFile = 'x0x0x0x0x0x0x0x0'; await v._chatMinimap._jumpToTime(${ts(400)}, 400); return { refused: window.__t.refusals === 1, tele: !!v._teleported, file: v._gapTeleFile || null }; })()`);
        if (!j || !j.refused || !j.tele) { out.why = `the jumped view's ground did not form (${JSON.stringify(j)})`; return out; }
      }
      if (c.d === 'LATER') {
        const j = await P.ev(`(async () => { const v = ${V}; await v._chatMinimap._jumpToTime(${ts(5)}, 5); return { tele: !!v._teleported, down: Number.isFinite(v._gapCursorDown) ? v._gapCursorDown : null, file: v._gapTeleFile || null }; })()`);
        if (!j || !j.tele || j.down == null || !j.file) { out.why = `the jumped view's newer page has no ground (${JSON.stringify(j)})`; return out; }
      }
      if (c.d === 'INFO') await P.ev(`(() => { const v = ${V}; v._gapBounds = null; v._gapStartFile = null; return true; })()`);
      if (c.d === 'PRESS') await P.ev(`(${V}._atMovedRow(), true)`);
      // the reply's own ground: a mark of another file (the hub refuses it by name)
      if (c.l === 'FM') await P.ev(`(() => { const v = ${V}; ${({ UP: `v._gapStartFile = ${X0}; const s = v._installSeekSentinel(); if (s) s._gapFile = ${X0};`, JUP: `v._gapTeleFile = ${X0};`, LATER: `v._gapTeleFile = ${X0};`, MAP: `v._gapMapFile = ${X0};`, SEARCH: `v._gapMapFile = ${X0};` })[c.d]} return true; })()`);
      // the door, its ask held
      const HOLD = { UP: '/[?&]endLine=\\d+&count=2000/', JUP: '/[?&]endLine=\\d+&whole=1/', LATER: '/[?&]startLine=\\d+&count=2000&whole=1/', INFO: '/[?&]info=1/', MAP: '/[?&]startLine=\\d+&count=600/', SEARCH: '/[?&]startLine=\\d+&count=600/', PRESS: '/[?&]fullturnmap=1/' }[c.d];
      const FIRE = {
        UP: `v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'table' })`,
        JUP: `v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'table' })`,
        LATER: 'v._loadLaterGap()',
        INFO: `v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'table' })`,
        MAP: `v._chatMinimap._jumpToTime(${ts(4)}, 4)`,   // a turn of the map's: a press made once more goes by the line the new map has for its time
        SEARCH: `v.jumpToFileMatch({ line: 5, ts: ${ts(5)} })`,
        PRESS: `(() => { const b = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (b) b.click(); return null; })()`,
      }[c.d];
      const SECOND = { MAP: `v._chatMinimap._jumpToTime(${ts(400)}, 400)`, SEARCH: `v.jumpToFileMatch({ line: 400, ts: ${ts(400)} })` }[c.d];
      if (c.l === 'ORDER') {
        // (c) BOTH ORDERS: the first jump's reply comes back first, the second's is held — the second (the last asked) must land
        await P.ev(`(() => { const v = ${V}; const T = window.__t; T.refusals = 0; T.said = []; T.rows = []; T.seq0 = v._traceSeq || 0; T.matches = 0; T.hold = { re: ${HOLD}, caught: false, skip: 1 };
          Promise.resolve(${FIRE}).then(() => { T.aDone = true; }, () => { T.aDone = true; }); Promise.resolve(${SECOND}).then(() => { T.doorDone = true; }, () => { T.doorDone = true; }); return true; })()`);
        const both = await until(() => P.ev('window.__t.hold.caught && window.__t.hold.go && window.__t.aDone ? true : null'), 20000, 50);
        if (!both) { out.why = 'the two jumps were not both in flight, the first one answered'; return out; }
      } else {
        await P.ev(`(() => { const v = ${V}; const T = window.__t; T.refusals = 0; T.said = []; T.rows = []; T.seq0 = v._traceSeq || 0; T.matches = 0; T.hold = { re: ${HOLD}, caught: false, start: ${c.d === 'INFO' ? HELD_START : 0} }; T.firedAt = Date.now(); Promise.resolve(${FIRE}).then(() => { T.doorDone = true; }, () => { T.doorDone = true; }); return true; })()`);
        const caught = await until(() => P.ev('window.__t.hold && window.__t.hold.caught && window.__t.hold.go ? true : null'), 20000, 50);
        if (!caught) { out.why = 'the door asked nothing the hold could catch'; return out; }
      }
      // the landing, during the wait
      if (c.l === 'ADOPT') {
        fs.writeFileSync(path.join(ADOPT_DIR, c.sid + '.go'), '1');
        const ad = await until(() => P.ev(`(() => { const ids = ${V}._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(c.newSid)} ? true : null; })()`), 30000, 200);
        if (!ad) { out.why = 'the adoption did not land'; return out; }
      } else if (c.l === 'REDRAW') {
        const r0 = await P.ev(`${V}._gapRedraws || 0`);
        if (c.late) await P.ev('(window.__t.back = { re: /[?&]startLine=\\d+&count=600/, go: [] }, true)');   // the redraw's own jump back: its answer is held till the held page was handed over
        await P.ev(`(() => { const v = ${V}; v._drawnEpoch = 1; v._seqPoisoned = true; v._reattach(); return true; })()`);
        const rd = await until(() => P.ev(`(${V}._gapRedraws || 0) > ${r0} ? true : null`), 20000, 100);
        if (!rd) { out.why = 'the redraw did not land'; return out; }
        // the press's own wait is the map probe: the redraw's OWN probe answers first, so a map drawn after the hand-over is the held
        // reply's alone (its first read at 3e368f2a5 counted the redraw's own late map — the held probe's trace said «probe:stale»);
        // today's judge keeps the held probe's latch, so no map of the redraw's comes — the bound passes and the held reply writes it.
        // The start asked (INFO) waits for it too: the redraw's own probe says its own start before the held reply is handed over
        if (c.d === 'PRESS' || c.d === 'INFO') await until(() => P.ev(`${V}._gapMinimapActive ? true : null`), 10000, 100);
      } else if (c.l === 'JUMP2') {
        const to = c.d === 'LATER' || c.d === 'UP' ? 650 : 50;
        const jl = await P.ev(`(async () => { const v = ${V}; const r = await v._chatMinimap._jumpToTime(${ts(to)}, ${to}); return !!r && !!v._teleported; })()`);
        if (!jl) { out.why = 'the second jump did not land'; return out; }
      }
      // the reply handed over; the door settles (its promise, then the loaders idle twice)
      await P.ev('(window.__t.released = true, window.__t.relAt = Date.now(), window.__t.hold.go(), true)');
      const idle = `(() => { const v = ${V}; const s = v._seekSentinel; return !(s && s._gapLoading) && !v._gapMinimapLoading && !v._gapDownLoading; })()`;
      await until(() => P.ev(`(() => ((${JSON.stringify(c.d)} === 'PRESS' || window.__t.doorDone) && ${idle}) ? true : null)()`), 20000, 100);
      if (c.late) {   // the held page has been judged: now the jump back lands
        if (!(await until(() => P.ev('window.__t.back.go.length ? true : null'), 10000, 50))) { out.why = 'the redraw asked for no place of its own'; return out; }
        await P.ev('(() => { const g = window.__t.back.go; window.__t.back = null; for (const f of g) f(); return true; })()');
        if (!(await until(() => P.ev('window.__t.drawnAfter.some((id) => window.__t.heldIds.includes(id)) ? true : null'), 10000, 50))) { out.why = 'the jump back drew none of the held page\'s messages'; return out; }
      }
      await sleep(400);
      await until(() => P.ev(`${idle} ? true : null`), 10000, 100);
      const st = await P.ev(`(() => { /* stale-pins: kept — read in the page: the row's own field, which the view sets */ const v = ${V}; const T = window.__t; const el = v._historyStatus; const row = el && el.isConnected ? el.dataset.kind + ': ' + el.textContent.trim() : null; const s = v._seekSentinel; const txt = v._messageList.textContent;
        const trace = (v._traceRing || []).filter((e) => e.seq > (T.seq0 || 0) && /^(gap|tele|atUp|seek|probe|jump|land)/.test(e.tag)).map((e) => e.tag + (e.why ? '/' + e.why : '') + (e.after ? '/' + e.after : '') + (e.record ? '/record' : '') + (e.newer ? '/newer' : '') + (e.epoch != null ? '/epoch ' + e.epoch + '>' + e.now : '') + (e.n != null ? '/n ' + e.n : '') + (e.cursor != null ? '/cursor ' + e.cursor : '')).slice(-24);
        return { row, stopped: !!(s && s.isConnected && s._gapRetryAt === Infinity) || v._gapDownIdleUntil === Infinity, refusals: T.refusals, said: T.said.slice(), rows: T.rows.filter((r) => r.after), drawnHeld: T.drawnAfter.filter((id) => T.heldIds.includes(id)).length, drawnOfHeld: T.drawnOfHeld, drawnAfter: T.drawnAfter.length, mapsAfter: T.mapsAfter, own: txt.includes(' of ${c.key}:'), other: txt.includes(' of x${c.key}:'),
          tele: !!v._teleported, asksAfter: window.__fetches.filter((x) => x.at >= T.relAt).map((x) => x.url.replace(/^.*\\?/, '').slice(0, 600)), asksFired: window.__fetches.filter((x) => x.at >= (T.firedAt || T.relAt)).map((x) => x.url.replace(/^.*\\?/, '').slice(0, 600)),
          diag: { held: String((T.hold && T.hold.url) || '').replace(/^.*\\?/, '').slice(0, 160), heldN: T.heldIds.length, drawnAfterN: T.drawnAfter.length, tele: !!v._teleported, s: s ? { conn: s.isConnected, cursor: s._gapCursor, loading: !!s._gapLoading, retry: s._gapRetryAt === Infinity ? 'inf' : s._gapRetryAt, epoch: s._gapEpoch || 0 } : null, trace } }; })()`);
      out.formed = true; out.st = st;
      const errorRow = !!(st.row && /^error:/.test(st.row));
      if (st.own && st.other && !errorRow) out.bad.push('(i) lines of another file with no row');
      if (st.stopped && !errorRow) out.bad.push('(ii) a stopped road, nothing said');
      if (st.said.some((x) => /saved history moved/.test(x) && /^error: Couldn't load more/.test(x)) && st.refusals === 0) out.bad.push('(iii) a page the hub served refused as moved');
      if (TLANDS.includes(c.l)) {
        const wrote = c.d === 'PRESS' ? st.mapsAfter > 0 : c.d === 'INFO' ? st.asksAfter.some((u) => u.includes(`endLine=${HELD_START}&`) && /[?&]file=[^&]/.test(u)) : (c.d === 'MAP' || c.d === 'JUP') && c.l === 'REDRAW' ? st.drawnOfHeld > 0 : st.drawnHeld > 0;   // (that press is made once more, and a jumped view's place is put back by a jump: both draw the same messages from a page of their own; the held one's are told by a mark they carry)
        if (STALE_CELL(c) && wrote) out.bad.push('(iv) a reply whose window is gone wrote');
        if (!STALE_CELL(c) && !wrote) out.bad.push('(v) a lawful reply drawn nowhere');
        if (c.d === 'MAP' && c.l === 'REDRAW' && !(st.tele && st.drawnAfter > 0 && st.asksAfter.filter((u) => /[?&]startLine=/.test(u)).length === 1)) out.bad.push('(viii) the press that a redraw crossed is not made once more, or lands nowhere');
      }
      if (c.l === 'ORDER' && !(st.drawnHeld > 0 && st.tele)) out.bad.push('(vi) of overlapping jumps the last one asked did not land');
      if (c.l === 'FM') {
        const pressRow = st.rows.some((r) => /saved history moved/.test(r.text) && r.retry && r.label === 'Open again');
        const mapSaid = st.rows.some((r) => /minimap is being drawn again/.test(r.text)) && st.rows.some((r) => /minimap (is drawn again|could not be drawn again|has not answered yet)/.test(r.text));
        const byId = st.asksAfter.some((u) => /[?&]before=/.test(u)) && st.drawnAfter > 0;
        const ok7 = c.d === 'UP' ? byId : (c.d === 'JUP' || c.d === 'LATER') ? pressRow : c.d === 'MAP' ? st.tele && st.drawnAfter > 0 && st.refusals === 1 && !mapSaid && !errorRow : (mapSaid && !st.tele);
        if (!ok7) out.bad.push(`(vii) the file moved, not heard as its law says (${out.outcome})`);
      }
    } catch (e) { out.why = 'the cell threw: ' + String(e && e.message || e).slice(0, 200); }
    return out;
  };
  const table = [];
  for (const c of TCELLS) table.push(await tableCell(c));
  const tRow = (x) => `${x.cell}${x.red ? ` (${x.rk})` : ''} — ${x.outcome}: ${x.formed ? (x.bad.length ? 'RED — ' + x.bad.join('; ') + ' — its facts: ' + JSON.stringify({ row: x.st.row, said: x.st.said, refusals: x.st.refusals, asksAfter: x.st.asksAfter.slice(0, 4), ...x.st.diag }).slice(0, 1400) : 'green') : 'CANNOT FORM — ' + x.why}`;
  for (const x of table) console.log('    · table ' + tRow(x));
  for (const n of NAMED) console.log(`    · table ${n.d} x ${n.col}: on THE NAMED LIST — ${n.why} (its line read in the code)`);
  const green = table.filter((x) => !x.red), redT = table.filter((x) => x.red);
  const formedG = green.filter((x) => x.formed);
  // 主开发 r10339 (4): THE TABLE IS GREEN ONLY WHEN EVERY CELL FORMED (a cell that truly cannot form is on the named list, read above)
  check(`THE TABLE (主开发 r10016 (b), r10339 (3) (4)): ${formedG.length} of ${green.length} cells formed (green only when every cell formed; ${NAMED.length} more on the named list, each with its why read in the code), every formed cell keeps (i)–(vii): ${formedG.filter((x) => x.bad.length).length} red`,
    formedG.length === green.length && formedG.every((x) => x.bad.length === 0), green.filter((x) => !x.formed || x.bad.length).map(tRow));
  const lateIs = green.find((x) => x.late) || {}, lateRed = redT.find((x) => x.late) || {}, heldOf = (x) => (x.st ? { byName: x.st.drawnHeld, byMark: x.st.drawnOfHeld } : { why: x.why });
  check(`THE TABLE — JUP x REDRAW, the jump back landing behind the held page (主开发 r19278, made on purpose): the page of its own draws ${heldOf(lateIs).byName} of the held one's messages and the held page ${heldOf(lateIs).byMark}; told by their names, as it was, that is «a reply whose window is gone wrote»; RED (the stale page let write): by the mark too, ${heldOf(lateRed).byMark}`,
    !!lateIs.formed && lateIs.st.drawnHeld > 0 && lateIs.st.drawnOfHeld === 0 && !!lateRed.formed && lateRed.st.drawnOfHeld > 0, { now: heldOf(lateIs), red: heldOf(lateRed) });
  const redFormed = redT.filter((x) => x.formed), redBroke = redFormed.filter((x) => x.bad.length);
  const lawBy = (cell, re) => { const x = redFormed.find((y) => y.cell === cell); return !!x && x.bad.some((b) => re.test(b)); };
  const reads = [['JUP x NONE', /^\(iii\)/, 'MUST A (R665)'], ['MAP x ORDER', /^\(vi\)/, 'law (1) (L1)'], ['SEARCH x ORDER', /^\(vi\)/, 'law (1) (L1)']];
  check(`THE TABLE — RED CONTROLS (its red counts only when every red cell formed: ${redFormed.length} of ${redT.length}): ${redBroke.length} of ${redT.length} break a law — ${reads.map(([cell, re, what]) => `${what} ${cell}: ${lawBy(cell, re) ? 'broken as its law says' : 'NOT'}`).join(' · ')}`,
    redFormed.length === redT.length && redBroke.length === redT.length && reads.every(([cell, re]) => lawBy(cell, re)), redT.map(tRow));

  // ── L: E7 STEP THREE (主开发 r10696 / r10702 / r10868) — A LIVE CARD LEARNS ITS LINE; A PRESS ON A CARD THE HUB's LIST HOLDS LANDS BY ITS PLACE THERE ──
  // a REAL turn: the page sends a line, the stand-in appends its reply to «ln»'s file and prints it; at the turn's end the hub places the
  // reply card's line by its key read back in the fold worker (src/server/card-lines.js) and its ONE `lines` op reaches the page — the
  // card and its element say the file line of its record (the file held 700 lines before it: line 700). Then, from the view jumped to
  // the file's top (a 600-line slab: neither card is drawn), a press on a card that the hub's list holds asks for its place there, and no line of the file is read (主开发 r17700,
  // r17789). RED: the same press by its line lands on ANOTHER card: the stand-in writes no prompt record before its reply (a real program does), so a page read from the file puts the reply's
  // words into the open assistant card before it (r8040), and has no card of the reply's name
  await closeOpened();   // the table's last cell
  const LN = await open('ln');
  let lnRead = null, lnHeld = null, lnAsked = null, lnPress = null, lnRed = null, lnReply = null, lnNeighbour = null, lnSearch = null, lnBack = null, lnRows = null, lnRowsR = null;
  if (LN.S0) {
    await P.ev(`(app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(LN.S0)}, text: 'one more line, please', msgId: 'ln-' + Date.now() }), true)`);
    lnRead = await waitFor('the reply card learning its file line', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; const m = (v._messages || []).find((x) => String(x.id).endsWith(':m:msg_reply_1')); if (!m || !Number.isInteger(m.srcLine)) return null; const el = v._elements.get(m.id); return { id: m.id, line: m.srcLine, el: el && el.dataset ? el.dataset.line || null : null, idx: v._windowStart + v._messages.indexOf(m) }; })()`), 30000, 200);
  }
  if (lnRead) {
    // FIRST the open ask (the stand-in asks to use a tool and waits): (c) reads the person's own across the REAL search press with that ask open
    await P.ev(`(app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(LN.S0)}, text: 'OPEN-ASK: may I list the folder?', msgId: 'ln-ask-' + Date.now() }), true)`);
    lnAsked = await waitFor('«ln»\'s open ask', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; const a = (v._pendingAsks || []).filter((x) => x && x.msgId); return a.length ? a.map((x) => [x.msgId, String(x.requestId)]) : null; })()`), 30000, 200);
    // an older card of the window, twenty or so above its last: with it in the middle of the pane the newest stands below
    lnHeld = await P.ev(`(() => { const v = ${VIEW(LN.S0)}; const ms = (v._messages || []).filter((x) => /:m:msg_ln_\\d+$/.test(String(x.id))), m = ms[Math.max(0, ms.length - 10)]; return m ? { id: m.id, idx: v._windowStart + v._messages.indexOf(m), line: Number(/\\d+$/.exec(m.id)[0]) - 1 } : null; })()`);
    // the press, from the view jumped to the file's top (the reply card not drawn): by its place in the hub's list · by its line (the RED)
    const pressWith = (byPlace) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const want = ${JSON.stringify(lnRead.id)}, line = ${lnRead.line}, idx = ${lnRead.idx};   // its place in the hub's list (read in the live window; later sends append after it)
      try {
        await v._seekTeleport(2);
        const drawnAfterJump = !!v._searchCardEl(want), t = Date.now(); let el = null;
        if (${byPlace}) { await v.jumpToIndex(idx); el = v._elements.get(want) || null; } else el = await v.jumpToFileMatch({ id: want, line });
        const asks = window.__fetches.filter((x) => x.at >= t).map((x) => x.url);
        return { idx, drawnAfterJump, landed: el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : '', teleported: !!v._teleported, lineAsks: asks.filter(${BY_LINE}) };
      } catch (e) { return { idx, err: String(e && e.message) }; }
    })()`);
    lnPress = await pressWith(true); lnRed = await pressWith(false);
    await P.ev(`(async () => { const v = ${VIEW(LN.S0)}; if (v._teleported) await v.jumpToBottom(); return !v._teleported; })()`);   // the live window again before the next turn
    const searchPress = (tg, hitLine, own) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const want = ${JSON.stringify(tg.id)}, idx = ${tg.idx};
      const box = v._chatInput && v._chatInput._textarea; if (box) { box.value = 'half a thought, not sent'; box.dispatchEvent(new Event('input', { bubbles: true })); }
      await v._seekTeleport(2);
      const t = Date.now();
      v._search._serverSearchResults = [{ id: want, index: idx, line: ${hitLine}, lineOwn: ${own}, ts: Date.now(), role: 'assistant', preview: 'its words' }];
      v._search._searchResultIdx = 0;
      await v._search._jumpToSearchResult(0);
      const asks = window.__fetches.filter((x) => x.at >= t).map((x) => x.url), el = v._searchCardEl(want), btn = v._scrollBtn;
      return { idx, landed: el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : '', teleported: !!v._teleported, said: v._search._landMiss || null,
        lineAsks: asks.filter(${BY_LINE}),
        box: box ? box.value : null, asks: (v._pendingAsks || []).filter((x) => x && x.msgId).map((x) => [x.msgId, String(x.requestId)]), down: !!btn && !btn.classList.contains('hidden') };
    })()`);
    if (lnAsked && lnHeld) {
      lnReply = await searchPress(lnRead, lnRead.line, true); lnNeighbour = await searchPress(lnRead, 3, false); lnSearch = await searchPress(lnHeld, lnHeld.line, true);
      // the way back to the newest: ↓ (the person's press) — the live window again, the open ask's card drawn and still open, the words kept
      await P.ev(`(${VIEW(LN.S0)}._scrollBtn.click(), true)`);
      lnBack = await waitFor('«ln»\'s way back to the newest', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; if (v._teleported) return null;
        const m = (v._messages || []).find((x) => x.permission && typeof x.permission === 'object' && !x.permission.resolved), el = m ? v._elements.get(m.id) : null;
        if (!m || !el || !el.isConnected) return null;
        const box = v._chatInput && v._chatInput._textarea;
        return { ask: m.id, drawn: true, box: box ? box.value : null, asks: (v._pendingAsks || []).filter((x) => x && x.msgId).map((x) => [x.msgId, String(x.requestId)]) }; })()`), 30000, 200);
      // r11889 F1: THE LOAD ROW's END REMOVES ONLY ITS OWN ROW — two presses in quick succession (the hits stepped through, as Enter does), from the live window, on two hits that the hub's list
      // does not hold: A's read of the file 1.5 s late (PLANTED), B's held shut by a GATE that the suite opens itself (主开发 r12402 (2b): a fixed 3 s sleep raced A's real read on a slow
      // runner); read after A's answer is back and while B's is still out (it is, by construction): B's row is on screen. Then the gate opens and B's END is waited on by its fact (its own
      // jump's promise), bounded. RED: the shared closer of before (any load's end hid any loading row) planted back
      const ROW = "(v._historyStatus && v._historyStatus.isConnected ? (v._historyStatus.dataset.kind || '') + ': ' + String(v._historyStatus.textContent || '') : '')", cardAt = (n) => lnHeld.id.replace(/\d+$/, String(n));
      const rowsWith = (red) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        await v.jumpToBottom();
        const held = [${JSON.stringify(cardAt(12))}, ${JSON.stringify(cardAt(302))}].some((id) => (v._messages || []).some((m) => m.id === id));
        const g0 = v._gapFetch, b0 = Object.prototype.hasOwnProperty.call(v, '_beginHistoryLoad') ? v._beginHistoryLoad : undefined;
        let n = 0, aOut = false, bOut = false, openGate = null; const gate = new Promise((r) => { openGate = r; });
        v._gapFetch = async (u, ...rest) => { const k = /[?&]startLine=\\d+&count=600&/.test(u) ? ++n : 0; if (k === 1) { aOut = true; await sleep(1500); aOut = false; } if (k === 2) { bOut = true; await gate; bOut = false; } return g0.call(v, u, ...rest); };
        const j0 = v._search._jumpToSearchResult, jumps = [];   // each press's own jump, kept: B's end is its promise
        v._search._jumpToSearchResult = function (i) { const p = j0.call(this, i); jumps.push(p); return p; };
        if (${red}) v._beginHistoryLoad = (text) => { const timer = setTimeout(() => v._showHistoryStatus(text, { spinner: true, kind: 'loading' }), 350); return () => { clearTimeout(timer); if (v._historyStatus && v._historyStatus.dataset.kind === 'loading') v._hideHistoryStatus(); }; };
        v._search._serverSearchResults = [
          { id: ${JSON.stringify(cardAt(12))}, line: 11, ts: Date.now(), role: 'assistant', preview: 'its words' },
          { id: ${JSON.stringify(cardAt(302))}, line: 301, ts: Date.now(), role: 'assistant', preview: 'its words' }];
        v._search._searchResultIdx = 0;
        const a = v._search._jumpToSearchResult(0);
        await sleep(100); v._search._searchNav(1);
        await a;   // A ends (its answer back and left: B's press came after A's)
        await sleep(450);   // A's end settles (its row's own end) — B's answer is still out whatever the machine's speed: the gate is shut
        const out = { held, asked: n, aOutAtRead: aOut, bOutAtRead: bOut, row: ${ROW} };
        openGate();
        out.bEnded = jumps[1] ? await Promise.race([jumps[1].then(() => true, () => true), sleep(20000).then(() => false)]) : false;   // B's end by its fact, bounded
        v._gapFetch = g0; v._search._jumpToSearchResult = j0; if (b0 === undefined) delete v._beginHistoryLoad; else v._beginHistoryLoad = b0;
        const el = v._searchCardEl(${JSON.stringify(cardAt(302))});
        return { ...out, landed: !!el && !!v._teleported, rowAfter: ${ROW} };
      })()`);
      lnRows = await rowsWith(false); lnRowsR = await rowsWith(true);
    }
  }
  const LNL = RECS.ln.length;
  check(`L (E7 step three): a real turn's reply card LEARNED ITS FILE LINE at the turn's end — ${lnRead ? `${lnRead.id.split(':').slice(1).join(':')} at line ${lnRead.line}, its element data-line ${lnRead.el}` : 'NOTHING learned'} (the file held ${LNL} lines before it)`,
    !!lnRead && lnRead.line === LNL && lnRead.el === String(LNL), lnRead);
  const REPLY = /:m:msg_reply_1$/, JUMPING = /^loading: Jumping to that point in the conversation/, byPlace = (x) => !!x && !!x.lineAsks && x.lineAsks.length === 0 && x.teleported === false;
  check(`L (主开发 r17700): from the view jumped to the file's top, the press on a card the hub's list holds BY ITS PLACE there (index ${lnPress && lnPress.idx}) lands on ITS OWN card (${lnPress && lnPress.landed}) in the live window, and no line of the file is asked (${lnPress && lnPress.lineAsks && lnPress.lineAsks.length})`,
    byPlace(lnPress) && lnPress.drawnAfterJump === false && lnPress.idx != null && REPLY.test(lnPress.landed || ''), lnPress);
  check(`L — RED CONTROL (the same press by its line): it reads the file (${lnRed && lnRed.lineAsks && lnRed.lineAsks.length} ask) and lands on ANOTHER card (${lnRed && lnRed.landed})`,
    !!lnRed && !!lnRed.lineAsks && lnRed.lineAsks.length >= 1 && !!lnRed.landed && !REPLY.test(lnRed.landed), lnRed);
  const askSame = (x) => !!x && !!lnAsked && JSON.stringify(x.asks) === JSON.stringify(lnAsked);
  check(`L (主开发 r17789): the REAL search press on the reply lands on its own card by its place, with its own line (${lnReply && lnReply.landed}) and with a neighbour's (${lnNeighbour && lnNeighbour.landed}); no line of the file asked (${[lnReply, lnNeighbour].map((x) => x && x.lineAsks && x.lineAsks.length).join(', ')}), nothing said`,
    [lnReply, lnNeighbour].every((x) => byPlace(x) && REPLY.test(x.landed || '') && x.said === null), { lnReply, lnNeighbour });
  check(`L (c, r11663): the REAL search press on an older card of the list — on its own card (${lnSearch && lnSearch.landed}) by its place (${lnSearch && lnSearch.lineAsks && lnSearch.lineAsks.length} asks by line), nothing said (${lnSearch && lnSearch.said}); the composer's words kept («${lnSearch && lnSearch.box}»), the open ask kept (${lnAsked ? lnAsked.length : 0}), the way back (↓) shown`,
    byPlace(lnSearch) && !!lnHeld && lnSearch.landed === lnHeld.id && lnSearch.said === null && lnSearch.box === 'half a thought, not sent' && askSame(lnSearch) && lnSearch.down === true, { lnSearch, lnAsked, lnHeld });
  check(`L (c): ↓ — back to the newest: the live window, the open ask's card drawn and still open (${lnBack && lnBack.ask ? lnBack.ask.split(':').slice(1).join(':') : 'none'}), the words still in the box («${lnBack && lnBack.box}»)`,
    !!lnBack && lnBack.drawn === true && lnBack.box === 'half a thought, not sent' && askSame(lnBack), lnBack);
  check(`L (F1, r11889): two presses in quick succession on two messages of the file alone — A's answer back (still out: ${lnRows && lnRows.aOutAtRead}), B's still out (${lnRows && lnRows.bOutAtRead}): B's row stays through A's end («${lnRows && lnRows.row}»), and goes when B ends («${lnRows && lnRows.rowAfter}»), on its own message (${lnRows && lnRows.landed ? 'there' : 'NOT there'})`,
    !!lnRows && lnRows.held === false && lnRows.asked === 2 && lnRows.aOutAtRead === false && lnRows.bOutAtRead === true && JUMPING.test(lnRows.row || '') && lnRows.bEnded === true && lnRows.landed === true && !JUMPING.test(lnRows.rowAfter || ''), lnRows);   // r12402 (2b): B's end read by its fact
  check(`L — RED CONTROL (the shared closer of before planted back): A's end takes B's row down while B's answer is still out (${lnRowsR && lnRowsR.bOutAtRead}): «${lnRowsR && lnRowsR.row}»`,
    !!lnRowsR && lnRowsR.asked === 2 && lnRowsR.aOutAtRead === false && lnRowsR.bOutAtRead === true && !JUMPING.test(lnRowsR.row || ''), lnRowsR);

  await closeOpened();   // L, after its last check
  // the scratch root's own name (`…/vs-history-at-…`) never reads as a failure of the road (a canary line naming a path under it)
  const errs = String(hub.log() || '').split('\n').filter((l) => /TypeError|ReferenceError|history-at.*fail/.test(l.split(root).join('<root>')));
  check('the hub said no failure', errs.length === 0, errs.slice(0, 3));
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + String(e && e.stack || e).slice(0, 800));
}
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
if (failed) console.error(String(hub.log() || '').slice(-1500));
console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
