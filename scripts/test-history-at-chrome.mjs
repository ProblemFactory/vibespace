#!/usr/bin/env node
// E7 STEP ONE «history-at» ON A REAL PAGE (memo 3 §E7 «one position on the wire»; 主开发 r9141 / r9254; lane bl-chat-a). A scratch hub
// (hub-boot.mjs) with a stand-in `claude` (init for the resumed id, then idle — no vendor, VS_NO_REAL_CLI) and headless Chrome over raw
// CDP; conversations opened by the page's own resume road and attached by its own reconnect road (shown: loaded whole):
//   E — long (2600 records, real uuids): the attach answer says `historyAt: true`; REAL WHEEL GESTURES page it up to its first message —
//       NO index ask on the wire (no /api/session-messages?offset=), the first older page names the window's anchor (`at=1&before=`),
//       every later one a line (`at=1&endLine=`), each with the stamp's `sid`; every card drawn ONCE, the drawn ids the very ids the hub's
//       own list holds (its index route, asked from this process); the window's first card never redrawn (the older pages only add
//       above); the teleport's ask carries the `sid`. A picture at the first message (VS_UI_SHOTS_DIR).
//   L — E7 STEP THREE (主开发 r10696 / r10702): a REAL turn (the page sends a line, the stand-in appends its reply to the file and prints
//       it): at the turn's end the reply card learns its file line by its key read back (src/server/card-lines.js; the ONE `lines` op);
//       from a view jumped to the file's top, a press on that held card BY ITS OWN LINE takes THE AT ROAD's read (E7 step four unit C,
//       主开发 r11663: `at=1&endLine=<line+1>`, reaching into the resident) and lands on ITS OWN card by id; the window's road (the index
//       road, the fallback) lands there too. RED: the same press by the slab read — it never draws a line the hub holds (r10868). Then the
//       person's own (r11663 (c)) across the REAL search press: the composer's words, an open ask (the stand-in asks on «OPEN-ASK») and
//       the way back to the newest; and (b) on the page: a held hit whose line is not its card's — the at read draws no card by id, the
//       index road lands on its own card, nothing said
//   F — opened with history.rangeCards OFF (the ONE rollback, r9141 (4)): its attach answer says `historyAt: false` and its older page is
//       an index ask — the CONTROL that the wire's witness sees an index ask when one is made.
//   G — its window's anchor rewritten in the page to a uuid no line holds: the hub says `anchor: 'unplaced'` and THAT page goes by index
//       (r9141 (7)); the hub's own word read by name.
//   H — (主开发 r9361 / r9421) 40-record conversations wholly in their windows (the window at the hub's first card); PLANTED in the page:
//       the hub's answers that send a page back by name. H1 the line road from the resident's start; H3 a start not known is asked
//       once (info); H4 the hub's present start read over a stale one; H5 a later page sent back over-budget says the plain sentence.
//       REDS: H2 today's rule (nothing loaded, nothing said), H3r no ask, H4r the stale line, H5r the promise «try again in a moment».
//   STEP TWO (主开发 r9479, law 1 — a position names its file): H4 THE BAND (the hub's lower present start never moves the window's own
//       line: the band is in the range read; RED: the pick form's rule), H5 its range refused over-budget (the row names the jump, no
//       Retry; RED: the promise), R a jump during the info ask (nothing scheduled; RED: no check), K1 / K2 the road holding another
//       file's mark (PLANTED) refused by the hub: on by id, or the row with its press «Open again» (pressed: the window's own reload),
//       J the hub's marks (append same, adoption / replaced other) and a REAL adoption the stand-in drives. Pictures: the two rows.
//   THE FOLLOW (主开发 r9822): M1 the road's first page with NO planted mark — the probe seeds the mark from the file its start came from,
//       the stand-in drives a REAL adoption under a new id whose file holds other ids, the first scroll up is refused by the hub and said
//       with its press (RED M1r: today's line, nothing seeded: no mark asked, nothing said); M2a / M2b a redraw (the press «Open again»
//       pressed by the keyboard; a re-attach with no move) forgets the start and learns it again before a line is asked by it (REDS: the
//       forget planted away, the old start asked); T a jump on a map of another file lands nowhere, the map asked again, the sentence said
//       after its probe (RED TR: the landing by time); D the jumped view's newer page on a moved file: the final row, kept over a passing
//       status (in-place red); RI the release's own first info await crossed by a jump (RED RIr); N an info answer with no start: nothing
//       said, the road asks again by itself after its 5 s. K2's press pressed by the keyboard, its window read from the drawn page.
//   THE FOLLOW's FOLLOW (主开发 r10016): THE TABLE — each door (the scroll up on the live road, the scroll up in a jumped view, the minimap
//       jump, the search jump, the row's press) against each thing that can land during its wait (an adoption, a redraw, a second jump,
//       nothing), its ask HELD across the landing: what is drawn and what is said, judged (i)–(v); RED: today's judge on the cells the ask's
//       record decides. D: MUST B (a refused map click over the final row: the row and its press come back; red today's guard), R4 (a
//       landing ends the row), the row OPAQUE (red: the hover tint); T: R6 (the map's being drawn again said before its probe); TS / TSr: R1.
//   Every scene of the road says history.rangeCards ON by name (its default is OFF in the release .436).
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
const SIDS = { e: fixtureSid('e7e001'), f: fixtureSid('e7f002'), g: fixtureSid('e7c003'), h1: fixtureSid('e7d001'), h2: fixtureSid('e7b002'), h3: fixtureSid('e7a003'), h3r: fixtureSid('e7d004'), h4: fixtureSid('e7d005'), h4r: fixtureSid('e7d006'), h5: fixtureSid('e7d007'), h5r: fixtureSid('e7d008'), r: fixtureSid('e7d009'), rr: fixtureSid('e7d00a'), k1: fixtureSid('e7d00b'), k2: fixtureSid('e7d00c'), jo: fixtureSid('e7d00d'), jr: fixtureSid('e7d00e'), ma: fixtureSid('e7d010'), mb: fixtureSid('e7d011'), mc: fixtureSid('e7d012'), md: fixtureSid('e7d013'), me: fixtureSid('e7d014'), mf: fixtureSid('e7d015'), mt: fixtureSid('e7d016'), mu: fixtureSid('e7d017'), mi: fixtureSid('e7d018'), mj: fixtureSid('e7d019'), mn: fixtureSid('e7d01a'), mv: fixtureSid('e7d01d') };
// r9822 MUST ONE: «ma» / «mb» are adopted by the stand-in under NEW ids whose files hold OTHER ids (the first page by id finds none there)
const ADOPT_DIR = path.join(fakeHome, 'adopt'); fs.mkdirSync(ADOPT_DIR, { recursive: true });
const M_NEW = { ma: fixtureSid('e7d01b'), mb: fixtureSid('e7d01c') };
for (const k of Object.keys(M_NEW)) fs.writeFileSync(path.join(ADOPT_DIR, SIDS[k] + '.to'), M_NEW[k]);
const J_NEW = fixtureSid('e7d00f');   // the id the stand-in's resume of «jo» says first — the hub's own implicit-fork adoption (claude-stream-json.js)
const ADOPT_TRIGGER = path.join(fakeHome, 'adopt.trigger');
const TITLES = { e: 'Echo long plan', f: 'Foxtrot with the road closed', g: 'Golf with an unknown anchor', h1: 'Hotel sent back, by line', h2: 'Hotel sent back, today\'s page', h3: 'Hotel sent back, its start asked', h3r: 'Hotel sent back, its start not asked', h4: 'Hotel sent back, the hub\'s start', h4r: 'Hotel sent back, a stale start', h5: 'Hotel sent back twice, said plainly', h5r: 'Hotel sent back twice, a promise', r: 'Romeo, a jump during the ask', rr: 'Romeo, the ask that crossed a jump', k1: 'Kilo, its file moved, its id kept', k2: 'Kilo, its file moved, its id gone', jo: 'Juliet adopted under a new id', jr: 'Juliet replaced', ma: 'Mike adopted, its ids gone', mb: 'Mike adopted, today\'s first page', mc: 'Mike redrawn, nothing moved', md: 'Mike redrawn, the old start kept', me: 'Mike opened again', mf: 'Mike opened again, the old start kept', mt: 'Mike jumps on a moved map', mu: 'Mike jumped, its newer page moved', mi: 'Mike asks the release\'s first info', mj: 'Mike asks it, no check', mn: 'Mike learns no start', mv: 'Mike jumps on a moved map, no check' };
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'history-at') : null;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });

// THE STAND-IN CLAUDE: init with the id it resumes, then idles (exec keeps its pid)
// 主开发 r14403 (1), a speed unit of the heavy tier: its init comes AT ONCE — the 1 s sleep it carried (from this file's first commit,
// as the stand-ins of other suites carry it) was no fact any leg waits on: every open waits on the create's and the attach's answers,
// the view taking them, stillness and the drawn window; the adoption scenes wait on their own files (adopt.trigger, the .go files)
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const FAKE_CLAUDE = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(FAKE_CLAUDE, `#!/bin/sh
sid=""; prev=""
for a in "$@"; do [ "$prev" = "--resume" ] && sid="$a"; prev="$a"; done
out="$sid"; if [ "$sid" = "${SIDS.jo}" ]; then while [ ! -f ${JSON.stringify(ADOPT_TRIGGER)} ]; do sleep 0.2; done; out="${J_NEW}"; elif [ -f "${ADOPT_DIR}/$sid.to" ]; then while [ ! -f "${ADOPT_DIR}/$sid.go" ]; do sleep 0.2; done; out=$(cat "${ADOPT_DIR}/$sid.to"); fi
case " $* " in *" --output-format "*) printf '{"type":"system","subtype":"init","session_id":"%s","cwd":"%s","model":"claude-fable-5","apiKeySource":"none","tools":[],"mcp_servers":[]}\\n' "$out" "$PWD";; esac
n=0
while IFS= read -r line; do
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

// THE HISTORIES: E long (2600 records), F and G shorter (240): every record with a REAL uuid (the id column reads «"uuid":"<36>"»)
const CWD = path.join(fakeHome, 'work', 'planning'); fs.mkdirSync(CWD, { recursive: true });
const projDir = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-')); fs.mkdirSync(projDir, { recursive: true });
const HEX = { e: 'e', f: 'f', g: 'c', h1: 'd', h2: 'b', h3: 'a', h3r: '1', h4: '2', h4r: '3', h5: '4', h5r: '5', r: '6', rr: '7', k1: '8', k2: '9', jo: '0', jr: '0', ma: '1', mb: '1', mc: '2', md: '2', me: '3', mf: '3', mt: '4', mu: '4', mi: '5', mj: '5', mn: '6', mv: '4', na: '9', nb: '9' };   // each conversation's uuids in its own hex block
const uuidOf = (tag, i) => `e7${HEX[tag]}00000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const rec = (sid, tag, i, role, text) => (role === 'user'
  ? { type: 'user', uuid: uuidOf(tag, i), timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { role: 'user', content: [{ type: 'text', text }] } }
  : { type: 'assistant', uuid: uuidOf(tag, i), timestamp: new Date(NOW - DAY + i * 60000).toISOString(), sessionId: sid, cwd: CWD, message: { id: `msg_${tag}_${i}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }] } });
const PARA = 'The outline keeps its sections in the order the team reads them, each with its owner, its open questions and the date it is due. ';
const many = (sid, tag, n, paras) => Array.from({ length: n }, (_, k) => { const i = k + 1; return rec(sid, tag, i, i % 2 ? 'user' : 'assistant', `${i % 2 ? 'Question' : 'Answer'} ${i} of ${tag}: ${PARA.repeat(paras)}`); });
// E past the page's 2000 lines an older page asks (its first page by the anchor's id, the next by line); F and G short
// H1–H5r: 40 records — the whole of each in its window (the window at the hub's first card); «mt» / «mv» / «mu» 700 short ones (a jump to
// line 5 lands past the window, the jumped slab 0–599 has a newer page); «ma» / «mb» 700 short ones too (their windows start past the first
// message: a window that holds the file's first line asks nothing older — the road's own rule)
const RECS = { e: many(SIDS.e, 'e', 2600, 2), f: many(SIDS.f, 'f', 240, 8), g: many(SIDS.g, 'g', 240, 8), ...Object.fromEntries(['h1', 'h2', 'h3', 'h3r', 'h4', 'h4r', 'h5', 'h5r', 'r', 'rr', 'k1', 'k2', 'jo', 'jr', 'mc', 'md', 'me', 'mf', 'mi', 'mj', 'mn'].map((k) => [k, many(SIDS[k], k, 40, 8)])), ...Object.fromEntries(['ma', 'mb', 'mt', 'mv', 'mu'].map((k) => [k, many(SIDS[k], k, 700, 1)])) };
// the files the two adopted ids write: their own records, with OTHER ids than the parents' (the hex block «9»)
fs.writeFileSync(path.join(projDir, M_NEW.ma + '.jsonl'), many(M_NEW.ma, 'na', 40, 8).map((r) => JSON.stringify(r)).join('\n') + '\n');
fs.writeFileSync(path.join(projDir, M_NEW.mb + '.jsonl'), many(M_NEW.mb, 'nb', 40, 8).map((r) => JSON.stringify(r)).join('\n') + '\n');
// «jo»'s fork: the same records under the new id (the fork's own file — whether the CLI keeps the parent's ids is NOT VERIFIED; this one does)
fs.writeFileSync(path.join(projDir, J_NEW + '.jsonl'), RECS.jo.map((r) => JSON.stringify(r)).join('\n') + '\n');
// 主开发 r10016 R1: the search door's two (its leg and its red)
for (const [k, n, title] of [['sa', 'e7d01e', 'Sierra searches a moved file'], ['sb', 'e7d01f', 'Sierra searches it, no check']]) { SIDS[k] = fixtureSid(n); TITLES[k] = title; HEX[k] = '4'; RECS[k] = many(SIDS[k], k, 700, 1); }
// 主开发 r10462 (2): THE MARK FOLLOWS THE HUB's WORD (its leg and red: 700 records, a jumped view) · (3) NO ROW BESIDE A WHOLE VIEW (its leg and red:
// 40 records, the window at the conversation's first message)
for (const [k, n, title, size] of [['mk', 'e7d020', 'Mike: the mark ends at an attach', 700], ['mkr', 'e7d021', 'Mike: the mark held', 700], ['wv', 'e7d022', 'Whiskey: the whole view', 40], ['wvr', 'e7d023', 'Whiskey: the whole view, no check', 40]]) { SIDS[k] = fixtureSid(n); TITLES[k] = title; HEX[k] = '6'; RECS[k] = many(SIDS[k], k, size, size > 100 ? 1 : 8); }
// E7 step three (主开发 r10702): «ln» — 700 short records; its stand-in answers one line with a reply appended to the file (scene L)
for (const [k, n, title, size] of [['ln', 'e7d030', 'Lima learns its lines', 700]]) { SIDS[k] = fixtureSid(n); TITLES[k] = title; HEX[k] = '6'; RECS[k] = many(SIDS[k], k, size, 1); }
// 主开发 r10016 (b) THE TABLE: one 700-record conversation a cell — each door against each thing that can land during its wait — and one
// a cell the red reading (today's judge) reads; an ADOPT cell's conversation is adopted by the stand-in under a new id whose file holds
// other ids (its words «of x<key>»)
// 主开发 r10339 (3) THE TABLE's AXES ARE READ FROM THE CODE (the tree under test): (a) THE REPLIES — every refusal name an ask with the road
// word can be answered, read out of the route (its history-gap handler) and the transcript service (olderAt); (b) THE DOORS — every door
// an ask of the road records (`_askRecord('<door>'` in the page's two files; test-history-at §5b: every road-word ask records); (c) THE
// ORDER — a door whose asks go one at a time names its LATCH, read in its function; any other door gets both orders. A reply name or a
// door with no row is RED; a cell that truly cannot form is on THE NAMED LIST with its why, the why's own line read in the code
const SRC = (rel) => fs.readFileSync(path.join(repo, rel), 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a); if (i < 0) return ''; const j = s.indexOf(b, i + a.length); return s.slice(i, j < 0 ? undefined : j); };
const axesOf = ({ route, service, seek, view }) => {
  const handler = between(route, "router.get('/api/session-history-gap'", 'router.get(');
  const older = between(service, 'async function olderAt(', 'async function ');
  const names = (s) => [...s.matchAll(/refused: '([a-z][a-z-]*)'/g)].map((m) => m[1]);
  // 主开发 r10462 (5): the SENDERS of the road word (a `this._gapFetch(` whose line carries `_atQ()` or the older page's `${where}`), each led by
  // its own record — a `this._askRecord(` after the fetch before it, within 600 characters
  const senders = [], orphans = [];
  for (const [f, t] of [['seek', seek], ['view', view]]) for (const m of t.matchAll(/this\._gapFetch\(/g)) {
    const ls = t.lastIndexOf('\n', m.index) + 1, le = t.indexOf('\n', m.index), line = t.slice(ls, le < 0 ? undefined : le);
    if (!/_atQ\(\)|\$\{where\}/.test(line)) continue;
    const at = `${f}:${t.slice(0, m.index).split('\n').length}`, rec = t.lastIndexOf('this._askRecord', m.index), prev = t.lastIndexOf('this._gapFetch(', m.index - 1);
    senders.push(at); if (!(rec >= 0 && rec > prev && m.index - rec <= 600)) orphans.push(at);
  }
  return { senders, orphans, replies: [...new Set([...names(handler), ...names(older)])].sort(), doors: [...new Set([...`${seek}\n${view}`.matchAll(/_askRecord(?:\?\.)?\('([a-z]+)'/g)].map((m) => m[1]))].sort(), handlerChars: handler.length, olderChars: older.length };
};
const CODE = { route: SRC('src/routes/sessions.js'), service: SRC('src/transcript-service.js'), seek: SRC('src/lib/chat-view-seek.js'), view: SRC('src/lib/chat-view.js'), road: SRC('src/history-at.js') };
const AXES = axesOf(CODE);
const TDOORS = ['UP', 'JUP', 'LATER', 'INFO', 'MAP', 'SEARCH', 'PRESS'], TLANDS = ['ADOPT', 'REDRAW', 'JUMP2', 'NONE'];
const DOOR_OF = { UP: 'up', JUP: 'up', LATER: 'later', INFO: 'info', MAP: 'tele', SEARCH: 'tele', PRESS: 'probe' };
const RCODE = { 'history-at-off': 'HAO', 'range-not-ready': 'RNR', 'file-moved': 'FM', 'resident-moved': 'RM' };   // a reply name → its column (a name with none is RED)
const TREPLY = [['UP', 'HAO'], ['JUP', 'HAO'], ['LATER', 'HAO'], ['INFO', 'HAO'], ['MAP', 'HAO'], ['SEARCH', 'HAO'], ['UP', 'RNR'], ['JUP', 'RNR'], ['UP', 'FM'], ['JUP', 'FM'], ['LATER', 'FM'], ['MAP', 'FM'], ['SEARCH', 'FM']];   // 主开发 r10462 (1): LATER / INFO / MAP / SEARCH x HAO formed
const TORDER = ['MAP', 'SEARCH'];   // (c) the doors two of whose asks can be in flight at once (the minimap drag, two quick search presses)
// THE NAMED LIST: each cell that cannot form, its why, and the line(s) of the code that make it so (a moved line makes the entry RED)
const OLDER_ONLY = [{ file: 'route', text: 'const olderAsk = typeof req.query.before === \'string\' || Number.isFinite(parseInt(req.query.endLine));' }];
const ASKS_BY = {
  LATER: { by: 'startLine (the newer page)', pin: { file: 'seek', text: '&startLine=${this._gapCursorDown}&count=${this._foldedRow?.down ? 600 : 2000}&whole=1${this._gapSidQ()}${this._atQ()}' } },
  INFO: { by: 'info=1', pin: { file: 'seek', text: '&info=1${this._gapSidQ()}${this._atQ()}' } },
  MAP: { by: 'startLine (the jump)', pin: { file: 'seek', text: '&startLine=${start}&count=600&whole=1${this._gapSidQ()}${this._atQ()}' } },
  SEARCH: { by: 'startLine (the jump)', pin: { file: 'seek', text: '&startLine=${start}&count=600&whole=1${this._gapSidQ()}${this._atQ()}' } },
  PRESS: { by: 'fullturnmap=1 (the map\'s probe)', pin: { file: 'view', text: '&fullturnmap=1${this._gapSidQ()}${this._atQ()}${press ? \'&press=1\' : \'\'}`);' } },
};
// 主开发 r17429: `resident-moved` (B-1309 step A3: a file landed over the copy of a paired machine's conversation that the window was drawn from) forms in no cell of this table. The hub says it
// of a paired machine's conversation alone, and there the road is closed, so no ask that carries its word is ever answered so. The asks of the same doors without the word are: ONE LINE
// hears the name for all of them (_gapFetchOnce), counts the copy moved BEFORE the door has its reply, and has the window drawn again, once a mark. Each door then finds its own record
// of no use and ends there, ahead of its row for a read that failed: `why` says what it leaves, `pins` hold the line and that it stands `before` that row.
// That hearing runs in scripts/test-hidden-view-suspend.mjs (⑦, step A3), the hub's word in scripts/test-copy-landing-windows.mjs
const MOVED_COPY = [
  { file: 'route', text: 'if (ref.host && await transcripts.copyMoved(ref)) return movedOut();' }, { file: 'service', text: 'since: ref.host && ref.byAgent !== true && ' }, { file: 'service', text: 'const copyMovedNow = (r) => r.since !== null && ' },
  { file: 'road', text: "if (host) return 'paired-machine';" }, { file: 'view', text: "_atQ() { return this._historyAtOn() ? '&at=1' : ''; }" },
  { file: 'view', text: "if (askedWith && data?.refused === 'resident-moved') { this._residentMoved(askedWith); return { ok: false, error: data.refused, code: data.refused }; }" },
  { file: 'view', text: 'if (paired) this._copyRedraws = (this._copyRedraws || 0) + 1;', before: 'if (this._residentMovedFor === this._residentMark || this._copyStands === null) return;' },
  { file: 'view', text: 'if (paired) { if (this._readOnly) this._onCopyMoved(); else this._onHistoryLetGo(); return; }' },
  { file: 'seek', text: 'if (this._disposed || (rec && (rec.copies || 0) !== (this._copyRedraws || 0))) return false;', before: 'if (!rec) return true;' },
];
const OF_COPY = 'said of a paired machine\'s conversation alone, where the road is closed: no ask with its word is answered so. Asked without the word, the window is drawn again from the new file, and ';
const TELE_STALE = { file: 'seek', text: "this._trace?.('teleport:stale', { line, newer: newer ? 1 : 0 }); this._lastTeleportRefused = true; return null;", before: "this._trace?.('teleport:fail', { line, why: 'fetch' });" };
const UP_STALE = [{ file: 'seek', text: "|| !this._askStill(recI)) { this._trace?.('gapUp:stale', { after: 'info' }); return; }", before: 'if (!info.ok) { failed(true, info.code); return; }' }, { file: 'seek', text: "if (!this._askStill(rec)) { this._trace?.('gapUp:stale', { record: 1 }); return; }", before: "if (!r.ok) { this._trace?.('gapUp:fail', { why: 'fetch', code: r.code || null });" }];
const NAMED = [
  { d: 'UP', col: 'RM', why: `${OF_COPY}the older page writes nothing: no card, no row, its latch let go`, pins: [...MOVED_COPY, ...UP_STALE] },
  { d: 'JUP', col: 'RM', why: `${OF_COPY}a jumped view's older page, the same function, writes nothing: the slab it stood above goes with that redraw`, pins: [...MOVED_COPY, ...UP_STALE] },
  { d: 'LATER', col: 'RM', why: `${OF_COPY}the newer page writes nothing: no card, no row, and its cursor stays where it was`, pins: [...MOVED_COPY, { file: 'seek', text: "if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }", before: "this._trace?.('gapDown:fail', { cursor: this._gapCursorDown });" }] },
  { d: 'INFO', col: 'RM', why: `${OF_COPY}no start is written and its caller asks nothing more; asked by a For-you press (_listFromFirst) it is «not known»`, pins: [...MOVED_COPY, { file: 'seek', text: 'if (!this._askStill(rec)) return { ok: true, stale: true };', before: 'if (!info.ok) return { ok: false, code: info.code || null };' }, { file: 'seek', text: 'gap = this._askStill(rec) && r.ok && r.data ? r.data.gap : undefined;' }] },
  { d: 'MAP', col: 'RM', why: `${OF_COPY}the jump lands nowhere, as one that any redraw crossed: never on a line of the old file`, pins: [...MOVED_COPY, TELE_STALE] },
  { d: 'SEARCH', col: 'RM', why: `${OF_COPY}the hit's jump lands nowhere, as one that any redraw crossed: never on a line of the old file`, pins: [...MOVED_COPY, TELE_STALE] },
  { d: 'PRESS', col: 'RM', why: `${OF_COPY}the map's probe writes no map and no start, and is no failed one: the redraw sends its own`, pins: [...MOVED_COPY, { file: 'view', text: "if (!still(rec, { jumps: false })) { crossed = true; this._trace?.('probe:stale', {}); return; }", before: 'if (r.ok || !again) this._gapProbeFailed = ' }] },
  ...['LATER', 'INFO', 'MAP', 'SEARCH', 'PRESS'].map((d) => ({ d, col: 'RNR', why: `the route asks the range (olderAt) only for an OLDER ask; this door asks by ${ASKS_BY[d].by}`, pins: [...OLDER_ONLY, { file: 'route', text: 'if (at && !atWhy && olderAsk) {' }, ASKS_BY[d].pin] })),
  // 主开发 r10462 (1): the press's probe never carries the word with the road off — the press redraws by a fresh attach, and its answer sets the word
  { d: 'PRESS', col: 'HAO', why: 'the press redraws by a fresh attach whose answer sets the page\'s word (the road off: no word) — the probe after it carries the word only when the attach says the road is on', pins: [{ file: 'view', text: 'this._historyAt = msg.historyAt === true;' }, { file: 'seek', text: 'if (!this._readOnly) this._seqPoisoned = true;' }] },
  { d: 'INFO', col: 'FM', why: 'an info ask is answered before the file check', pins: [{ file: 'route', text: 'if (req.query.info) return res.json({ gap });\n    // law 1: a line of ANOTHER file is never read as this one\'s' }] },
  { d: 'PRESS', col: 'FM', why: 'the map\'s probe carries no file mark', pins: [ASKS_BY.PRESS.pin] },
  { d: 'UP', col: 'ORDER', why: 'one older page at a time: the sentinel\'s latch', pins: [{ file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'JUP', col: 'ORDER', why: 'one older page at a time: the sentinel\'s latch', pins: [{ file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'LATER', col: 'ORDER', why: 'its latch is its automatic caller\'s (_maybeSeekLater); its own Retry calls it directly and skips the latch — the row stands 6 s, the automatic caller waits 5 s, so in that last second two can overlap, and law (1) decides it: the newer by its door\'s send count stands', pins: [{ file: 'seek', text: 'if (!this._teleported || this._gapDownLoading) return;' }, { file: 'seek', text: 'retry: () => { this._gapDownIdleUntil = 0; this._loadLaterGap(); },' }] },
  { d: 'INFO', col: 'ORDER', why: 'the start is asked from three places — the older page\'s own info ask and the road that can read (_atLearnStart, from _atGoBack), both inside the older page\'s latch, and the press on a For-you item whose record is not in the list (_listFromFirst), which writes no start (its own record, and that nothing of it is kept: scripts/test-history-at.mjs §5b): law (1), the newer of two stands, and the press says «not known»', pins: [{ file: 'seek', text: 'const recI = this._askRecord(\'info\');' }, { file: 'seek', text: 'const learned = await this._atLearnStart(auto, quiet);' }, { file: 'seek', text: 'if (!markerEl || markerEl._gapLoading) return;' }] },
  { d: 'PRESS', col: 'ORDER', why: 'a probe in flight blocks another while its record stands', pins: [{ file: 'view', text: 'if (this._gapMinimapLoading && still(this._gapMinimapLoading, { jumps: false })) return;' }] },
];
// the census over the axes → its reds (empty: every reply name and every door has a row, every door its order, every named why stands)
const axesCensus = (axes, code) => {
  const red = [];
  for (const name of axes.replies) for (const d of TDOORS) { const col = RCODE[name]; if (!col || !(TREPLY.some(([x, y]) => x === d && y === col) || NAMED.some((n) => n.d === d && n.col === col))) red.push(`the reply «${name}» has no row for ${d}`); }
  for (const door of axes.doors) if (!Object.values(DOOR_OF).includes(door)) red.push(`the door «${door}» has no row`);
  for (const d of TDOORS) if (!TORDER.includes(d) && !NAMED.some((n) => n.d === d && n.col === 'ORDER')) red.push(`${d} has no order (neither both orders nor a named latch)`);
  for (const o of axes.orphans || []) red.push(`the sender of the road word at ${o} has no record of its own`);
  for (const n of NAMED) for (const p of n.pins) {
    const at = code[p.file].indexOf(p.text); if (at < 0) red.push(`the named ${n.d} x ${n.col}: its line is gone (${p.file}: ${p.text.slice(0, 60)})`);
    else if (p.before && code[p.file].indexOf(p.before, at) < 0) red.push(`the named ${n.d} x ${n.col}: its line does not stand before «${p.before.slice(0, 60)}» (${p.file})`);
  }
  return red;
};
const TRED = ['JUP:NONE', 'JUP:ADOPT', 'UP:REDRAW', 'UP:JUMP2', 'MAP:REDRAW', 'MAP:JUMP2', 'SEARCH:JUMP2', 'PRESS:REDRAW', 'MAP:ORDER:L1', 'SEARCH:ORDER:L1', 'JUP:HAO:L2', 'JUP:RNR:L2', 'MAP:HAO:L3', 'SEARCH:HAO:L3', 'LATER:HAO:L3'];
const TCELLS = [...TDOORS.flatMap((d) => TLANDS.map((l) => ({ d, l, red: false }))), ...TREPLY.map(([d, l]) => ({ d, l, red: false })), ...TORDER.map((d) => ({ d, l: 'ORDER', red: false })),
  ...TRED.map((x) => ({ d: x.split(':')[0], l: x.split(':')[1], red: true, rk: x.split(':')[2] || 'R665' }))];
TCELLS.forEach((c, i) => {
  c.key = `t${i}`; c.sid = fixtureSid('e7a1' + i.toString(16).padStart(2, '0'));
  SIDS[c.key] = c.sid; TITLES[c.key] = `Table${c.red ? ' red' : ''} ${c.d} x ${c.l}`; HEX[c.key] = 'b';
  RECS[c.key] = many(c.sid, c.key, 700, 1);
  if (c.l === 'ADOPT') {
    c.newSid = fixtureSid('e7a2' + i.toString(16).padStart(2, '0')); HEX['x' + c.key] = '9';
    fs.writeFileSync(path.join(ADOPT_DIR, c.sid + '.to'), c.newSid);
    fs.writeFileSync(path.join(projDir, c.newSid + '.jsonl'), many(c.newSid, 'x' + c.key, 40, 2).map((r) => JSON.stringify(r)).join('\n') + '\n');
  }
});
for (const k of Object.keys(RECS)) fs.writeFileSync(path.join(projDir, SIDS[k] + '.jsonl'), RECS[k].map((r) => JSON.stringify(r)).join('\n') + '\n');

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', CLAUDE_CMD: FAKE_CLAUDE, PATH: FAKE_BIN + ':' + (process.env.PATH || '') } });
let client = null;
process.on('exit', () => { try { client && client.kill('SIGKILL'); } catch { } try { fs.rmSync(chromeRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });

// THE PAGE's WITNESSES (a script the page runs before its own): every attach frame the socket sends (its caps as SENT — while
// window.__stripLetGo is on, the caps word «history-let-go» is LEFT OUT: the older page of C), every «history-let-go» it hears,
// the creates and their answers (the resume road's)
const SPY = `(() => { window.__letGo = []; window.__attachOut = []; window.__stripLetGo = false; window.__creates = []; window.__answers = []; window.__fetches = []; window.__attached = [];
  window.__byId = [];
  const f0 = window.fetch; window.fetch = function (u, o) { let s = ''; try { s = String(u && u.url || u); if (s.includes('/api/session-messages') || s.includes('/api/session-history-gap') || s.includes('/api/session-card-lines')) window.__fetches.push({ url: s, at: Date.now() }); } catch { } const p = f0.apply(this, arguments); if (/[?&]before=/.test(s)) p.then((r) => r.clone().json().then((j) => window.__byId.push({ url: s, body: j }), () => { }), () => { }); return p; };
  const s0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    try { if (typeof d === 'string' && d.startsWith('{"type":"attach"')) { const o = JSON.parse(d); if (window.__stripLetGo && Array.isArray(o.caps)) { o.caps = o.caps.filter((x) => x !== 'history-let-go'); d = JSON.stringify(o); } window.__attachOut.push({ sid: o.sessionId, shown: o.shown !== false, caps: o.caps || null, at: Date.now() }); } } catch { }
    return s0.call(this, d);
  };
  const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.send || !app.ws.onGlobal || app.ws.__c3) return; app.ws.__c3 = true; clearInterval(iv);
    const s = app.ws.send.bind(app.ws); app.ws.send = (m) => { try { const o = typeof m === 'string' ? JSON.parse(m) : m; if (o && o.type === 'create') window.__creates.push({ resumeId: o.resumeId || null, reqId: o.reqId || null }); } catch { } return s(m); };
    app.ws.onGlobal((m) => { if (m && m.type === 'history-let-go') window.__letGo.push({ sid: m.sessionId, epoch: m.epoch == null ? null : m.epoch, at: Date.now() }); if (m && m.type === 'attached') window.__attached.push({ sid: m.sessionId, historyAt: m.historyAt === undefined ? null : m.historyAt, normEpoch: m.normEpoch || null, n: Array.isArray(m.messages) ? m.messages.length : null, at: Date.now() }); if (m && (m.type === 'created' || m.type === 'error') && m.reqId) window.__answers.push({ type: m.type, reqId: m.reqId, sessionId: m.sessionId || null }); }); }, 20);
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
const attachMiss = {};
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
  // a conversation opened by the resume road, then attached SHOWN by the page's own reconnect road (loaded whole); → its attach answer
  const openScene = async (key, { whole = false } = {}) => {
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
    // wedged hub never adds a minute a miss). Only F, whose control cannot judge without the answer, says NOT FORMED by name
    if (!ans) {
      const facts = await Promise.race([attachFacts(P, S0, t0), sleep(10000).then(() => ({ timedOut: 'the facts read timed out (10 s)' }))]);
      const isAnswer = (g) => !!g && typeof g.at === 'number' && Number.isFinite(g.at);
      if (attachListenedFor == null) {
        attachListenedFor = key;
        const t1 = Date.now(); let got = null;
        while (!got && Date.now() - t1 < ATTACH_LATE_MS) { const g = await P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(S0)} && x.at >= ${t0}).pop() || null`).catch(() => null); if (isAnswer(g)) got = g; else await sleep(200); }
        const words = got ? `LATE — it came ${got.at - t0} ms after the ask, ${got.at - t0 - 30000} ms past the 30 s bound (the scene is still red at its bound)` : `NEVER — none in the ${Math.round((30000 + ATTACH_LATE_MS) / 1000)} s since the ask`;
        console.error(`    · the attach answer of ${key}: ${words}; the session's facts at the bound ${JSON.stringify(facts)}`);
        attachMiss[key] = { late: !!got, ms: got ? got.at - t0 : null, facts };
      } else {
        console.error(`    · the attach answer of ${key}: not listened for again (the second listen was the run's first miss's, ${attachListenedFor}); the session's facts at the bound ${JSON.stringify(facts)}`);
        attachMiss[key] = { late: null, ms: null, facts, notListened: true };
      }
    }
    // the view has TAKEN that answer (its epoch) and its window stands still (the same first card over a second) — a window drawn
    // by the resume road's own read is replaced by the attach's answer, and nothing is judged on the one it replaces
    const took = ans && await waitFor('the view of ' + key + ' to take its attach answer', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._normEpoch === ${JSON.stringify(ans.normEpoch)} && (v._lastAttachedAt || 0) >= ${t0} ? true : null; })()`), 30000, 100);
    let still = null;
    for (let k = 0; k < 40 && took && !still; k++) { const a = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); await sleep(500); const b = await P.ev(`(() => { const v = ${VIEW(S0)}; const m = (v._messages || [])[0]; return m ? m.id + '|' + v._windowStart : null; })()`); if (a && a === b) still = a; }
    // H (whole): the window holds the conversation from its first message, and the time map's probe has answered (its seek row stands)
    const drawn = still && (whole
      ? await waitFor('the window of ' + key + ' at its first message, its time map up', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._windowStart === 0 && (v._messages || []).length > 5 && v._gapMinimapActive ? 'whole' : null; })()`), 30000, 100)
      : await waitFor('the window of ' + key + ' drawn past its first message', () => P.ev(`(() => { const v = ${VIEW(S0)}; return v && v._windowStart > 0 && (v._messages || []).length > 5 ? v._windowStart : null; })()`), 30000, 100));
    return { S0, ans, drawn };
  };
  // 主开发 r14970 — THE SPEED UNIT (lane bl-accounts; its BEFORE, the probe 009d22aad read alone: opens 1–30 about 1.27 s each, opens 71–90
  // about 2.3–2.4 s — every open slower as the 93 windows and their stand-ins piled up in one page and one hub):
  // (b) EACH OPEN's SECONDS PRINTED (printed only): its ordinal, its key, its milliseconds; a missing session or attach answer named
  // (a) EACH SCENE's WINDOW CLOSED AND ITS SESSION ENDED once its last check is done, by the page's own roads: the window's close — under
  //     «window.closeBehavior» terminate, the default, a close IS the conversation's end (session-lifecycle.js, the window's onClose →
  //     endConversation → killSession) — else the page's own kill. closeOpened() runs before the next scene opens (every read and check of
  //     the scene before it done; the two pairs MK / MKr and WV / WVr after both their checks), so no later check reads a closed scene. A
  //     close that does not hold is SAID by name; the scene was judged as it was
  const opened = [];
  let openN = 0;
  const open = async (key, opts) => { const t = Date.now(), n = ++openN; const r = await openScene(key, opts); console.log(`    · open ${n} «${key}» ${Date.now() - t} ms${r && r.S0 ? '' : ' (no session)'}${r && r.S0 && !r.ans ? ' (no attach answer)' : ''}`); if (r && r.S0) opened.push({ S0: r.S0, key }); return r; };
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

  // ── E: the road, to the first message ──
  // every scene of the road needs history.rangeCards ON — set by name (主开发 r9361: its default is OFF in the release .436)
  const on = await P.ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'history.rangeCards': true }) }).then((r) => r.ok)`);
  check(`history.rangeCards set ON by name for the road's scenes (E, G, H): ${on}`, on === true);
  const E = await open('e');
  check(`E: the attach answer says the road — historyAt ${E.ans && E.ans.historyAt} (a claude conversation on this hub, the setting at its default); its window starts past its first message (at ${E.drawn})`, !!E.S0 && !!E.ans && E.ans.historyAt === true && Number.isInteger(E.drawn) && E.drawn > 0, E.ans);
  const firstWindowId = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const m = (v._messages || [])[0]; return m ? m.id : null; })()`);
  await P.ev(`(() => { const v = ${VIEW(E.S0)}; window.__firstEl = v._elements && v._elements.get(${JSON.stringify(firstWindowId)}) || null; return !!window.__firstEl; })()`);
  const tE = await P.ev('Date.now()');
  // the FIRST older page by wheel: once its cards stand above the window, the window's first card must be the very element it was
  const ptE = await listPoint(E.S0);
  let firstLanded = null;
  for (let k = 0; k < 40 && !firstLanded; k++) {
    for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptE.x, y: ptE.y, deltaX: 0, deltaY: -1200 });
    await sleep(400);
    firstLanded = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const n = v._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]').length; return n > 0 ? { gap: n, same: !!window.__firstEl && window.__firstEl.isConnected && v._elements.get(${JSON.stringify(firstWindowId)}) === window.__firstEl } : null; })()`);
  }
  const rounds = await pageUp(E.S0, 'Question 1 of e:');
  const urls = (await asksOf(tE)) || [];
  const index = urls.filter((u) => u.includes('/api/session-messages') && /[?&]offset=/.test(u));
  // the train's E4 walk ask (`walk=1`: fire-and-forget, it starts the hub's walk of the pass at the person's first turn toward older
  // history — on the first wheel, before the first page) is no PAGE ask: the page road's order is judged without it
  const gap = urls.filter((u) => u.includes('/api/session-history-gap') && !u.includes('fullturnmap=') && !u.includes('info=1') && !u.includes('walk=1'));
  const byId = gap.filter((u) => /[?&]at=1/.test(u) && /[?&]before=/.test(u)), byLine = gap.filter((u) => /[?&]at=1/.test(u) && /[?&]endLine=/.test(u));
  check(`E: REAL wheel gestures page it to its FIRST message (${rounds} rounds) with NO index ask on the wire (${index.length}); its older pages ask the road — ${byId.length} by the anchor's id, then ${byLine.length} by line — each with the stamp's sid`,
    Number.isInteger(rounds) && index.length === 0 && byId.length === 1 && byLine.length >= 1 && gap.indexOf(byId[0]) === 0 && gap.every((u) => /[?&]sid=/.test(u)), { rounds, index: index.slice(0, 3), gap: gap.slice(0, 4) });
  const drawnIds = await P.ev(`(() => { const v = ${VIEW(E.S0)}; const ids = (v._messages || []).map((m) => m.id); for (const g of v._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')) ids.push(g.dataset.gapId); return ids; })()`);
  const windowEnd = await P.ev(`${VIEW(E.S0)}._windowEnd`);   // a trim below the reader may have let the newest cards go: the judge stops at the window's end
  const hubList = await (async () => { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/session-messages?backend=claude&backendSessionId=${encodeURIComponent(SIDS.e)}&cwd=${encodeURIComponent(CWD)}&offset=0&limit=5000`); return (await r.json()).messages || []; } catch { return null; } })();
  const hubIds = (hubList || []).map((m) => m.id).slice(0, Number.isInteger(windowEnd) ? windowEnd : undefined), drawnSet = new Set(drawnIds || []);
  const same = Array.isArray(drawnIds) && drawnSet.size === drawnIds.length && hubIds.length > 0 && hubIds.every((id) => drawnSet.has(id)) && drawnIds.every((id) => hubIds.includes(id) || (hubList || []).some((m) => m.id === id));
  check(`E: every card drawn ONCE (${drawnIds && drawnIds.length} drawn, ${drawnSet.size} distinct), and the drawn ids are the very ids of the hub's own list (${hubIds.length}, its index route asked from this process) — none missing, none other`, same, { drawn: drawnIds && drawnIds.length, distinct: drawnSet.size, hub: hubIds.length, missing: hubIds.filter((id) => !drawnSet.has(id)).slice(0, 3), extra: (drawnIds || []).filter((id) => !hubIds.includes(id)).slice(0, 3) });
  const kept = firstLanded ? firstLanded.same : null;
  check(`E: the window\'s first card is never redrawn — when the first older page has landed (${firstLanded && firstLanded.gap} cards above), it is the very element it was: the older pages only add above it (r9141 (8))`, kept === true, { firstWindowId, firstLanded });
  await P.ev(`(() => { const v = ${VIEW(E.S0)}; v._messageList.scrollTop = 0; return 1; })()`); await sleep(400);
  await shotOf(P, 'history-at-first-message.en.png', E.S0);
  const tT = await P.ev('Date.now()');
  await P.ev(`(${VIEW(E.S0)}._seekTeleport(20), true)`);
  const tele = await waitFor('the teleport\'s ask', async () => { const u = await asksOf(tT); return (u || []).find((x) => /startLine=/.test(x)) || null; }, 15000, 100);
  check('E: the teleport\'s ask carries the stamp\'s sid (r9141 (9))', !!tele && /[?&]sid=/.test(tele) && /[?&]at=1/.test(tele), tele);

  // ── G: an anchor the hub cannot place → that page by index ──
  await closeOpened();
  const G = await open('g');
  await P.ev(`(() => { const v = ${VIEW(G.S0)}; const m = (v._messages || []).find((x) => x && typeof x.uuid === 'string'); if (m) m.uuid = 'e7fff000-0000-4000-8000-000000000999'; return !!m; })()`);
  const tG = await P.ev('Date.now()');
  const pt = await listPoint(G.S0);
  for (let r = 0; r < 40; r++) { const u = (await asksOf(tG)) || []; if (u.some((x) => /[?&]before=/.test(x)) && u.some((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x))) break; for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -1200 }); await sleep(400); }
  const gIndex = await waitFor('G\'s page by index', async () => { const u = await asksOf(tG); return (u || []).find((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)) || null; }, 30000, 200);
  const gAsk = ((await asksOf(tG)) || []).find((u) => /[?&]before=/.test(u));
  const gWord = await waitFor('the hub\'s word on G\'s page by id', () => P.ev(`(window.__byId.find((x) => x.url.includes('e7fff000-0000-4000-8000-000000000999')) || {}).body || null`), 10000, 100);
  check(`G: a window anchor the hub cannot place (a uuid no line holds) — the hub says so BY NAME («${gWord && gWord.anchor}», ${gWord && gWord.cause}) and THAT page goes by index (r9141 (7))`, !!G.ans && G.ans.historyAt === true && !!gAsk && !!gIndex && !!gWord && gWord.anchor === 'unplaced' && gWord.cause === 'none', { gAsk, gIndex, gWord });

  // ── H (主开发 r9361, THE MUST — NOT READ IS NEVER EMPTY AND NEVER THE END): the window at the hub's FIRST card (a 40-record
  // conversation, all of it drawn) whose FIRST older page the hub sends back by name. PLANTED in the page: the resident starts past
  // line 0 (the tail of a large file: _gapBounds.tailStartLine 20) and EVERY ask by id is answered `range-not-ready` (a range the hub
  // cannot draw yet, as it says for as long as it cannot) — every other ask goes to the hub. H1: the page takes the LINE road
  // from the resident's start; H3: with no resident start known, the retry row says why; H2, the RED (today's rule planted: the
  // index road): nothing loaded, nothing said ──
  // `answer` (page source): the hub's answer PLANTED for an ask (null = the hub answers); `{ __delay, __data }` answers late. `onInfo`
  // (page source) runs once, when the first info ask has gone out, and the wheels stop there. Every real answer refused `file-moved` is
  // counted (the hub's own)
  // `before` (node, given the scene): run after the plant and before the first wheel — an adoption, a redraw, a press (r9822)
  // `stopOn` (node: (S0, t) → a page expression): the wheels stop when it holds (r9822's scenes: a row, the road's end, an ask)
  const sentBack = async (key, plant, answer = REFUSE_ID, { onInfo = null, before = null, stopOn = null, whole = true } = {}) => {
    const H = await open(key, { whole });
    if (!H.S0 || !H.drawn) return { H, back: 0 };
    // the seek row at the window's top stands again as the probe left it (an earlier automatic read may have ended it at line 0)
    await P.ev(`(() => { const v = ${VIEW(H.S0)}; v._atStart = false; const s = v._installSeekSentinel(); if (s) { s._gapCursor = null; s._gapLoading = false; s._gapRetryAt = 0; } ${plant}; const real = v._gapFetch.bind(v); window.__sentBack = 0; window.__info = 0; window.__moved = 0; window.__once = 0; const ans = (${answer}); v._gapFetch = (u) => { const a = ans(u); if (!a) return real(u).then((r) => { if (r && r.data && r.data.refused === 'file-moved') window.__moved++; return r; }); if (/[?&]before=/.test(u)) window.__sentBack++; if (/[?&]info=1/.test(u)) window.__info++; window.__fetches.push({ url: u, at: Date.now(), stub: 1 }); const out = { ok: true, data: a.__data || a }; return a.__delay ? new Promise((res) => setTimeout(() => { if (/[?&]info=1/.test(u)) window.__infoDone = (window.__infoDone || 0) + 1; res(out); }, a.__delay)) : Promise.resolve(out); }; window.__infoDone = 0; return true; })()`);
    if (before) await before(H);
    const t = await P.ev('Date.now()'); const ptH = await listPoint(H.S0);
    const wheel = async () => { for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptH.x, y: ptH.y, deltaX: 0, deltaY: -1200 }); await sleep(400); };
    const rowOf = `(() => { const v = ${VIEW(H.S0)}; const el = v._historyStatus; return el && el.isConnected && el.dataset.kind !== 'loading' ? el.dataset.kind + ': ' + el.textContent.trim() : null; })()`;
    let r = 0, fired = false;
    for (; r < 30; r++) {
      if (stopOn && await P.ev(stopOn(H.S0, t))) break;
      const st = await P.ev(`(() => ({ back: window.__sentBack, info: window.__info, row: ${rowOf} }))()`);
      if (onInfo && !fired && st && st.info >= 1) { fired = true; await P.ev(`(() => { const v = ${VIEW(H.S0)}; ${onInfo}; return true; })()`); break; }   // the jump landed: no more wheels (a new press would rightly ask again)
      const asks = (await asksOf(t)) || [];
      if (st && st.back > 0 && (st.row || asks.some((x) => /[?&]at=1&endLine=\d+/.test(x)) || r >= 12)) break;
      await wheel();
    }
    // r9822 (e): a scene whose ask answers LATE waits on that fact (its late answer delivered, then a turn for what it would schedule), never
    // on a sleep equal to the planted delay
    if (onInfo) { await waitFor('the late info answer delivered', () => P.ev('window.__infoDone >= 1 ? true : null'), 10000, 50); await sleep(400); } else await sleep(1500);
    const asks = (await asksOf(t)) || [];
    const st = await P.ev(`(() => { const v = ${VIEW(H.S0)}; const sn = v._seekSentinel; return { back: window.__sentBack, info: window.__info, moved: window.__moved, ws: v._windowStart, retryIn: sn && Number.isFinite(sn._gapRetryAt) && sn._gapRetryAt > 0 ? sn._gapRetryAt - Date.now() : null, row: ${rowOf}, press: (() => { const el = v._historyStatus; const b = el && el.isConnected && el.querySelector('[role="button"]'); return b ? b.textContent : null; })() }; })()`);
    const lines = asks.map((x) => (/[?&]at=1&endLine=(\d+)/.exec(x) || [])[1]).filter(Boolean).map(Number);
    const anyLines = asks.map((x) => (/[?&]endLine=(\d+)/.exec(x) || [])[1]).filter(Boolean).map(Number);   // the release's line asks too (no at=1)
    const realIds = await P.ev(`window.__fetches.filter((x) => x.at >= ${t} && !x.stub && /[?&]before=/.test(x.url)).length`);
    // r9479 (6): a road that drew nothing must have READ TO THE TRUE END — the page's own state (the road reached the file's first line:
    // `_hasEarlier()` false), never only its «No earlier messages» row, which says itself once and hides after 2.5 s; wheels at the top until
    // the road's cards stand above the window or its end is reached (each wheel is the person's own ask)
    let end = null;
    for (let k = 0; k < 8; k++) {
      end = await P.ev(`(() => { const v = ${VIEW(H.S0)}; return { gapCards: v._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]').length, atStart: v._atStart === true, hasEarlier: v._hasEarlier(), endRow: ${rowOf} }; })()`);
      if (!end || end.gapCards > 0 || end.hasEarlier === false) break;
      await wheel();
    }
    return { H, t, asks, retryIn: st && st.retryIn, back: st && st.back, info: st && st.info, moved: st && st.moved, ws: st && st.ws, row: st && st.row, press: st && st.press, lines, anyLines, line: lines.includes(20) ? 'at=1&endLine=20' : null, realIds, gapCards: end && end.gapCards, atStart: end && end.atStart, hasEarlier: end && end.hasEarlier, endRow: end && end.endRow, index: asks.filter((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)).length, rounds: r };
  };
  // a road that read: cards above the window, or the true end reached — the line road read to the file's first line, so the page holds
  // nothing earlier (_hasEarlier() false: its cursor at line 0); a road that drew nothing and stopped short keeps a cursor past 0 (red)
  const readOrEnd = (H) => (H.gapCards > 0 || H.hasEarlier === false);
  const TAIL20 = 'v._gapBounds = { ...(v._gapBounds || {}), tailStartLine: 20 }';
  const REFUSE_ID = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : null)`;
  await closeOpened();
  const H1 = await sentBack('h1', TAIL20);
  check(`H1 (r9361): the window at the hub's first card (at ${H1.ws}), its first older page SENT BACK by name (range-not-ready) — the page takes the LINE road from the resident's start (${H1.line ? 'at=1&endLine=20 asked' : 'NOT asked'}), the road that can read, and it read: ${H1.gapCards} cards above the window or the true end (${H1.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'})`, H1.back >= 1 && H1.ws === 0 && !!H1.line && readOrEnd(H1), H1);
  await closeOpened();
  const H2 = await sentBack('h2', `${TAIL20}; v._atBackRoad = () => 'index'`);
  check(`H2 — RED CONTROL (today's rule planted: a first page sent back goes to the index road, where the window at the hub's first card reads nothing): NOTHING loaded (${H2.line ? 'a line ask' : 'no line ask'}, ${H2.index} index ask), NOTHING said (${H2.row ? 'a row' : 'no row'})`, H2.back >= 1 && H2.ws === 0 && !H2.line && !H2.row, H2);
  // 主开发 r9421 (b): NO resident start known — the page asks the hub for it ONCE (the release's info ask; PLANTED: the hub's answer says
  // line 20) and takes the line road from it; RED: today's leg, which never asks, can only speak
  await closeOpened();
  const H3 = await sentBack('h3', 'v._gapBounds = null', `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : /[?&]info=1/.test(u) ? { gap: { tailStartLine: 20, totalLines: 40 } } : null)`);
  check(`H3 (r9421 (b)): with NO resident start known the page ASKS the hub for it once (${H3.info} info ask) and takes the line road from what it says (asked: ${JSON.stringify(H3.lines)}), and it read: ${H3.gapCards} cards or the true end (${H3.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'}); no error row`, H3.back >= 1 && H3.ws === 0 && H3.info === 1 && H3.lines.includes(20) && readOrEnd(H3) && !(H3.row && /^error:/.test(H3.row)), H3);
  await closeOpened();
  const H3r = await sentBack('h3r', 'v._gapBounds = null; v._atLearnStart = async () => ({ ok: true })');
  check(`H3r — RED CONTROL (today's leg planted: the start never asked): nothing asked (${H3r.info} info ask, lines ${JSON.stringify(H3r.lines)}), only words («${H3r.row}»)`, H3r.back >= 1 && H3r.info === 0 && H3r.lines.length === 0 && typeof H3r.row === 'string', H3r);
  // 主开发 r9479 (2), THE BAND — A MUST: the hub's PRESENT start (12, said with its answer, PLANTED) BELOW the first line the window was drawn
  // from (the page's own start, 20): the line road reads up to the WINDOW's line, so the lines between are fetched (the range) or refused
  // by name — RED: the pick form's rule (the page takes the hub's lower start): it reads up to 12 and the band 12–19 is read by no road,
  // and nothing says so
  const LOWER = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true, tailStartLine: 12 } : null)`;
  await closeOpened();
  const H4 = await sentBack('h4', TAIL20, LOWER);
  check(`H4 — THE BAND (r9479 (2)): the hub's present start (12) below the window's own first line (20) — the line road reads up to the window's line (asked: ${JSON.stringify(H4.lines)}), so the band is in the range it reads; and it read: ${H4.gapCards} cards or the true end (${H4.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'})`, H4.back >= 1 && H4.lines.includes(20) && !H4.lines.includes(12) && readOrEnd(H4) && !(H4.row && /^error:/.test(H4.row)), H4);
  await closeOpened();
  const H4r = await sentBack('h4r', `${TAIL20}; v._atAdoptStart = (d) => { if (d && Number.isInteger(d.tailStartLine)) v._gapBounds = { ...(v._gapBounds || {}), tailStartLine: d.tailStartLine }; }`, LOWER);
  check(`H4r — RED CONTROL (the pick form's rule planted: the hub's lower start taken): the line road reads up to 12 (asked: ${JSON.stringify(H4r.lines)}) — the band 12–19 read by no road, and nothing said (${H4r.row ? '«' + H4r.row + '»' : 'no row'})`, H4r.back >= 1 && H4r.lines.includes(12) && !H4r.lines.includes(20) && !(H4r.row && /^error:/.test(H4r.row)), H4r);
  // 主开发 r9479 (2) «or the row says so» + (3): the band's range refused for a cause FINAL for this file (over-budget, PLANTED on the line
  // ask — the hub refuses so for lines past its present start when the convert is past its bound): the row names the cause and the road
  // that works (the jump), and offers NO Retry; RED: the earlier words, a promise («try again in a moment») that cannot come true
  const BAND_REFUSED = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true, tailStartLine: 12 } : /[?&]at=1&endLine=/.test(u) ? { refused: 'range-not-ready', why: 'over-budget', at: true, tailStartLine: 12 } : null)`;
  await closeOpened();
  const H5 = await sentBack('h5', TAIL20, BAND_REFUSED);
  const h5Press = H5.H.S0 ? await P.ev(`(() => { const v = ${VIEW(H5.H.S0)}; const el = v._historyStatus; return el ? el.querySelectorAll('[role="button"]').length : null; })()`) : null;
  check(`H5 (r9479 (2) (3)): the band's range refused over-budget — the row SAYS so, names the cause and the jump («${H5.row}»), with no Retry (${h5Press} press)`, H5.back >= 1 && H5.lines.includes(20) && typeof H5.row === 'string' && /^error: .*too long to draw them.*minimap$/.test(H5.row) && h5Press === 0, { ...H5, h5Press });
  if (H5.H.S0) await shotOf(P, 'history-at-over-budget-row.en.png', H5.H.S0);
  await closeOpened();
  const H5r = await sentBack('h5r', `${TAIL20}; v._atRowCode = (c) => c`, BAND_REFUSED);
  check(`H5r — RED CONTROL (the earlier words planted): «${H5r.row}» — a promise that cannot come true`, H5r.back >= 1 && typeof H5r.row === 'string' && /in a moment/.test(H5r.row), H5r);
  // 主开发 r9479 (5): A JUMP DURING THE INFO ASK — the ask answers late (PLANTED: 1.5 s, line 20); a jump lands meanwhile (the page's own
  // reset, as a minimap jump makes it): the continuation schedules NOTHING; RED: a check that always says «still» — the stale start is
  // asked above the jumped view
  const LATE_INFO = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : /[?&]info=1/.test(u) ? { __delay: 1500, __data: { gap: { tailStartLine: 20, totalLines: 40 } } } : null)`;
  await closeOpened();
  const R = await sentBack('r', 'v._gapBounds = null', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });
  check(`R (r9479 (5)): a jump during the info ask — the late answer schedules nothing (${R.info} info ask, lines asked after: ${JSON.stringify(R.lines)})`, R.back >= 1 && R.info >= 1 && R.lines.length === 0, R);
  await closeOpened();
  const Rr = await sentBack('rr', 'v._gapBounds = null; v._atStill = () => true; v._askStill = () => true', LATE_INFO, { onInfo: 'v._resetGapAfterJump()' });   // r10016: the record's check planted away too
  check(`Rr — RED CONTROL (no check after the await): the stale start asked across the jump (${JSON.stringify(Rr.lines)})`, Rr.back >= 1 && Rr.lines.includes(20), Rr);
  // 主开发 r9479, LAW 1 — A POSITION NAMES ITS FILE. PLANTED: the mark the road holds is ANOTHER file's (the switch an adoption or a replaced
  // file makes — the scene J below drives a real adoption); the hub itself refuses the line ask `file-moved`. K1: the road goes on BY ID in
  // the present file (the id is there) and reads. K2: the id is not in the present file — the row says so and CARRIES THE PRESS that opens
  // the conversation again (the window's own reload), drawing nothing over the window until it is pressed
  const ONCE_ID = `(u) => (/[?&]before=/.test(u) && !window.__once ? (window.__once = 1, { refused: 'range-not-ready', why: 'slab', at: true }) : null)`;
  const STALE = `s._gapFile = 'x0x0x0x0x0x0x0x0'`;
  await closeOpened();
  const K1 = await sentBack('k1', `${TAIL20}; ${STALE}`, ONCE_ID);
  check(`K1 (law 1): the line asked with another file's mark is refused BY THE HUB (${K1.moved} file-moved) — the road goes on BY ID in the present file (${K1.realIds} ask by id after it) and reads: ${K1.gapCards} cards or the true end (${K1.hasEarlier === false ? 'read to the file\'s first line' : 'NOT reached'}); no error row`, K1.moved >= 1 && K1.realIds >= 1 && readOrEnd(K1) && !(K1.row && /^error:/.test(K1.row)), K1);
  const UNKNOWN = `const m = (v._messages || []).find((x) => x && typeof x.uuid === 'string' && !/-0{11,}1?$/.test(x.uuid)); if (m) m.uuid = 'e7fff000-0000-4000-8000-000000000998'`;
  await closeOpened();
  const K2 = await sentBack('k2', `${TAIL20}; ${STALE}; ${UNKNOWN}`, ONCE_ID);
  const k2Row = K2.H.S0 ? await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const el = v._historyStatus; const link = el && el.querySelector('[role="button"]'); const f = v._messageList.querySelector('.chat-msg'); if (f) f.__k2 = 1; return { press: link ? link.textContent : null, first: !!f, tab: link ? link.tabIndex : null }; })()`) : null;
  check(`K2 (law 1 + r9479 (3)): the id is not in the present file — the row says the history moved («${K2.row}») and carries the press «${k2Row && k2Row.press}»`, K2.moved >= 1 && typeof K2.row === 'string' && /^error: Couldn't load more of this conversation: its saved history moved/.test(K2.row) && k2Row && k2Row.press === 'Open again', { ...K2, k2Row });
  if (K2.H.S0) await shotOf(P, 'history-at-file-moved-row.en.png', K2.H.S0);
  if (K2.H.S0 && k2Row && k2Row.press) {
    await sleep(1000);
    const still = await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const f = v._messageList.querySelector('.chat-msg'); return !!(f && f.__k2); })()`);   // the very element drawn before
    const tP = await P.ev('Date.now()');
    const focused = await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const link = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (!link) return false; link.focus(); return document.activeElement === link; })()`);
    for (const type of ['keyDown', 'keyUp']) await P.S('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });   // r9822 (a): the keyboard, no mouse
    const reopened = await waitFor('the press\'s own reload (an attach answer)', () => P.ev(`window.__attached.filter((x) => x.sid === ${JSON.stringify(K2.H.S0)} && x.at >= ${tP}).length || null`), 20000, 100);
    const rowAfter = await P.ev(`(() => { const v = ${VIEW(K2.H.S0)}; const el = v._historyStatus; return el && el.isConnected ? el.textContent.trim() : null; })()`);
    check(`K2: nothing was drawn over the window until the press (its first DRAWN card the very element: ${still}); the press — focused (tab stop ${k2Row.tab}, ${focused ? 'focused' : 'NOT focused'}) and pressed by Enter, no mouse (r9822 (a)) — opens it again — the window's own reload (${reopened || 0} attach answer), the row gone (${rowAfter ? '«' + rowAfter + '»' : 'none'})`, still === true && focused === true && !!reopened && !(rowAfter && /saved history moved/.test(rowAfter)), { still, first: k2Row.first, reopened, rowAfter });
  }
  // 主开发 r9479 (1) + (7) (ii): THE MARK ON THE REAL HUB, AND A REAL ADOPTION. The hub's own info answers (the road's word): the same mark
  // after an append, another for the adopted id's file and for a replaced file; then the stand-in's resume of «jo» speaks first under a NEW
  // id (the CLI's implicit fork — the hub's own adoption road, claude-stream-json.js): the page's asks name the new file
  const markOf = (bsid) => P.ev(`fetch('/api/session-history-gap?backend=claude&backendSessionId=${bsid}&cwd=' + encodeURIComponent(${JSON.stringify(CWD)}) + '&info=1&at=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`);
  await closeOpened();
  const JO = await open('jo', { whole: true });
  const m1 = await markOf(SIDS.jo);
  fs.appendFileSync(path.join(projDir, SIDS.jo + '.jsonl'), JSON.stringify(rec(SIDS.jo, 'jo', 41, 'user', 'Question 41 of jo: appended while open')) + '\n');
  const m1b = await markOf(SIDS.jo), mNew = await markOf(J_NEW), mR1 = await markOf(SIDS.jr);
  { const fpR = path.join(projDir, SIDS.jr + '.jsonl'); fs.copyFileSync(fpR, fpR + '.new'); fs.renameSync(fpR + '.new', fpR); }
  const mR2 = await markOf(SIDS.jr);
  check(`J (r9479 (1)): the hub's mark of a file (${m1}) is the SAME after an append (${m1b}), ANOTHER for the adopted id's file (${mNew}) and for a replaced file (${mR1} → ${mR2}) — never the raw numbers`, typeof m1 === 'string' && m1.length === 16 && m1b === m1 && typeof mNew === 'string' && mNew !== m1 && typeof mR1 === 'string' && typeof mR2 === 'string' && mR2 !== mR1, { m1, m1b, mNew, mR1, mR2 });
  fs.writeFileSync(ADOPT_TRIGGER, '1');
  const adopted = JO.S0 ? await waitFor('the hub\'s adoption of the new id', () => P.ev(`(() => { const v = ${VIEW(JO.S0)}; const ids = v && v._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(J_NEW)} ? ids.backendSessionId : null; })()`), 30000, 200) : null;
  const askMark = adopted ? await P.ev(`fetch('/api/session-history-gap?' + ${VIEW(JO.S0)}._gapQueryBase() + '&info=1&at=1').then((r) => r.json()).then((j) => (j && j.gap && j.gap.file) || null).catch(() => null)`) : null;
  check(`J (r9479 (7) (ii)): the stand-in DROVE a real adoption — its resume spoke first under a new id and the hub adopted it (the page's ids name ${adopted ? 'the new id' : 'the OLD id still'}); the page's own ask now reads the new file (its mark ${askMark === mNew ? 'is the fork’s' : 'is ' + askMark})`, adopted === J_NEW && askMark === mNew, { adopted, askMark, mNew });

  // ── THE FOLLOW (主开发 r9822) ──
  const NONE = '() => null';   // every ask goes to the hub
  const startOf = (bsid) => P.ev(`fetch('/api/session-history-gap?backend=claude&backendSessionId=${bsid}&cwd=' + encodeURIComponent(${JSON.stringify(CWD)}) + '&info=1&at=1').then((r) => r.json()).then((j) => (j && j.gap && Number.isInteger(j.gap.tailStartLine) ? j.gap.tailStartLine : null)).catch(() => null)`);
  // MUST ONE — THE ROAD's FIRST PAGE, NO PLANTED MARK: the probe seeds the road's mark from the file its start came from; the stand-in's
  // resume of «ma» then speaks under a NEW id (the hub's own adoption road) whose file holds OTHER ids; the first scroll up asks by id WITH
  // the probe's mark and the hub refuses it by name — the road goes on by id in the present file, which does not hold the id: the row with
  // its press. RED (M1r, «mb»): today's line planted — the road's mark only its own answers' (nothing seeded from the probe): the first ask
  // carries no mark, the hub refuses nothing, and the move is said by nothing
  const adoptBefore = (key) => async (H) => {
    const seeded = await waitFor(`the probe of ${key} (the road's seed)`, () => P.ev(`${VIEW(H.S0)}._gapStartFile || null`), 30000, 100), hubMark = await markOf(SIDS[key]);   // stale-pins: kept — the page's own field, read there
    fs.writeFileSync(path.join(ADOPT_DIR, SIDS[key] + '.go'), '1');
    const adopted = await waitFor(`the hub's adoption of ${key}'s new id`, () => P.ev(`(() => { const v = ${VIEW(H.S0)}; const ids = v && v._getSessionIds(); return ids && ids.backendSessionId === ${JSON.stringify(M_NEW[key])} ? ids.backendSessionId : null; })()`), 30000, 200);
    H.m = { seeded, hubMark, adopted, atWheel: await P.ev(`${VIEW(H.S0)}._gapStartFile || null`) };   // stale-pins: kept — the page's own field, read there
  };
  const firstById = (X) => (X.asks || []).find((u) => /[?&]before=/.test(u)) || null;
  const newFileDrawn = (X) => (X.H.S0 ? P.ev(`${VIEW(X.H.S0)}._messageList.textContent.includes(' of na:') || ${VIEW(X.H.S0)}._messageList.textContent.includes(' of nb:')`) : null);
  const M1_STOP = (S0, t) => `(() => { const v = ${VIEW(S0)}; const el = v._historyStatus; return !!(el && el.isConnected && el.dataset.kind === 'error') || v._atStart === true || window.__fetches.some((x) => x.at >= ${t} && /[?&](offset|endLine)=/.test(x.url)); })()`;
  await closeOpened();
  const M1 = await sentBack('ma', 'window.__forgot = 0', NONE, { whole: false, before: adoptBefore('ma'), stopOn: M1_STOP });
  const mm1 = M1.H.m || {}, m1First = firstById(M1), m1New = await newFileDrawn(M1);
  check(`M1 (r9822 MUST ONE, NO PLANTED MARK): the probe SEEDED the road's mark from the file its start came from (${mm1.seeded && mm1.seeded === mm1.hubMark ? 'the hub\'s own mark of that file' : 'NOT the hub\'s'}); the stand-in's resume spoke under a new id and the hub adopted it (${mm1.adopted === M_NEW.ma ? 'the page names the new id' : 'NOT adopted'}); the first scroll up asked by id WITH that mark (${m1First && mm1.seeded && m1First.includes('file=' + encodeURIComponent(mm1.seeded)) ? 'carried' : 'NOT carried'}) and the hub refused it by name (${M1.moved} file-moved); the present file does not hold the id — the row says the history moved («${M1.row}») with its press «${M1.press}»; no card of the new file drawn (${m1New ? 'DRAWN' : 'none'})`,
    typeof mm1.seeded === 'string' && mm1.seeded.length === 16 && mm1.seeded === mm1.hubMark && mm1.adopted === M_NEW.ma && !!m1First && m1First.includes('file=' + encodeURIComponent(mm1.seeded)) && M1.moved >= 1 && typeof M1.row === 'string' && /^error: Couldn't load more of this conversation: its saved history moved/.test(M1.row) && M1.press === 'Open again' && m1New === false,
    { m: mm1, m1First, moved: M1.moved, row: M1.row, press: M1.press, asks: (M1.asks || []).slice(0, 6) });
  if (M1.H.S0) await shotOf(P, 'history-at-adopted-row.en.png', M1.H.S0);
  await closeOpened();
  const M1r = await sentBack('mb', 'window.__forgot = 0; v._atHeldFile = (m) => (m && m._gapFile) || null', NONE, { whole: false, before: adoptBefore('mb'), stopOn: M1_STOP });
  const mmr = M1r.H.m || {}, m1rFirst = firstById(M1r);
  check(`M1r — RED CONTROL (today's line planted: the road's mark only its own answers', nothing seeded from the probe): after the same adoption (${mmr.adopted === M_NEW.mb ? 'adopted' : 'NOT adopted'}) the first ask by id carries NO mark (${m1rFirst && /[?&]file=/.test(m1rFirst) ? 'a mark' : 'none'}), the hub refuses nothing (${M1r.moved} file-moved), and the move is said by nothing (row ${M1r.row ? '«' + M1r.row + '»' : 'none'}, press ${M1r.press})`,
    mmr.adopted === M_NEW.mb && !!m1rFirst && !/[?&]file=/.test(m1rFirst) && M1r.moved === 0 && M1r.press !== 'Open again', { m: mmr, m1rFirst, moved: M1r.moved, row: M1r.row, press: M1r.press });
  // MUST TWO — A START BELONGS TO THE WINDOW IT WAS LEARNED FOR. PLANTED: the start the page held for the window BEFORE a redraw (line 20 —
  // the resident's start of a file since changed); the redraw, then the first scroll up sent back by name (range-not-ready, every ask by id).
  // The redraw forgot the start and learned it again (the map's probe asked anew) before a line was asked by it: no line asked by 20, and
  // the start at the end is the hub's own. M2a: the press «Open again» (the moved row, pressed by the keyboard); M2b: a redraw with no
  // move (a re-attach the page heals by a full reset). RED (M2ar / M2br): the forget planted away — the line road asks from 20
  const FORGET_COUNTED = 'window.__forgot = 0; { const f0 = v._forgetResident.bind(v); v._forgetResident = () => { window.__forgot++; f0(); }; }';
  const FORGET_NONE = 'window.__forgot = 0; v._forgetResident = () => { window.__forgot++; }';
  const LINE_OR_END = (S0, t) => `(() => { const v = ${VIEW(S0)}; return v._atStart === true || (window.__sentBack >= 1 && window.__fetches.some((x) => x.at >= ${t} && /[?&]endLine=/.test(x.url))); })()`;
  const redrawBefore = (how) => async (H) => {
    const tP = await P.ev('Date.now()');
    let focused = null;
    if (how === 'press') {
      await P.ev(`(${VIEW(H.S0)}._atMovedRow(), true)`);
      focused = await P.ev(`(() => { const v = ${VIEW(H.S0)}; const link = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (!link) return false; link.focus(); return document.activeElement === link; })()`);
      for (const type of ['keyDown', 'keyUp']) await P.S('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    } else await P.ev(`(() => { const v = ${VIEW(H.S0)}; v._seqPoisoned = true; v._reattach(); return true; })()`);
    const redrawn = await waitFor(`the ${how === 'press' ? 'press\'s' : 're-attach\'s'} redraw of ${H.S0}, its map up`, () => P.ev(`(() => { const v = ${VIEW(H.S0)}; return window.__forgot >= 1 && v._gapMinimapActive && window.__attached.some((x) => x.sid === ${JSON.stringify(H.S0)} && x.at >= ${tP}) ? true : null; })()`), 20000, 100);
    H.p = { tP, focused, redrawn: !!redrawn };
  };
  const redrawJudge = async (X, key) => {
    const p = X.H.p || {}, after = p.tP ? ((await asksOf(p.tP)) || []) : [];
    const firstLine = after.findIndex((u) => /[?&]endLine=/.test(u)), learn = after.findIndex((u) => /[?&](fullturnmap|info)=1/.test(u));
    const pageStart = X.H.S0 ? await P.ev(`(() => { const b = ${VIEW(X.H.S0)}._gapBounds; return b && Number.isInteger(b.tailStartLine) ? b.tailStartLine : null; })()`) : null;
    return { p, forgot: X.H.S0 ? await P.ev('window.__forgot') : null, learnedFirst: learn >= 0 && (firstLine < 0 || learn < firstLine), pageStart, hubStart: await startOf(SIDS[key]) };
  };
  for (const [key, how, red] of [['me', 'press', false], ['mf', 'press', true], ['mc', 'reattach', false], ['md', 'reattach', true]]) {
    await closeOpened();
    const X = await sentBack(key, `${TAIL20}; ${red ? FORGET_NONE : FORGET_COUNTED}`, REFUSE_ID, { before: redrawBefore(how), stopOn: LINE_OR_END });
    const j = await redrawJudge(X, key);
    const name = `${how === 'press' ? 'M2a' : 'M2b'}${red ? 'r' : ''}`;
    if (!red) check(`${name} (r9822 MUST TWO — ${how === 'press' ? 'the press «Open again», pressed by the keyboard (' + (j.p.focused ? 'focused' : 'NOT focused') + '), then the first scroll up' : 'a redraw with no move (a re-attach healed by a full reset), then the first scroll up'}): the redraw ran (${j.p.redrawn ? 'its attach answer taken' : 'NOT taken'}) and forgot the start the page held (${j.forgot} forget), learned it again before a line was asked by it (${j.learnedFirst ? 'the probe asked first' : 'NOT asked first'}); no line asked by the old start 20 (asked: ${JSON.stringify(X.anyLines)}); its start now the hub's own (${j.pageStart} = ${j.hubStart}) — the window holds the file's first line, so the first scroll up ends the road there (${X.hasEarlier === false ? 'nothing earlier' : 'NOT ended'})`,
      j.p.redrawn === true && (how !== 'press' || j.p.focused === true) && j.forgot >= 1 && j.learnedFirst && !X.anyLines.includes(20) && Number.isInteger(j.hubStart) && j.pageStart === j.hubStart && X.hasEarlier === false, { ...j, anyLines: X.anyLines, back: X.back, row: X.row, hasEarlier: X.hasEarlier });
    else check(`${name} — RED CONTROL (the forget planted away): the redraw ran (${j.forgot} forget asked, nothing forgotten) and the line road asks from the start of the window before it (asked: ${JSON.stringify(X.anyLines)})`,
      X.back >= 1 && j.p.redrawn === true && j.forgot >= 1 && X.anyLines.includes(20), { ...j, anyLines: X.anyLines, back: X.back, row: X.row });
  }
  // r9822 (b) (c) (e): THE MINIMAP's REFUSAL ON A MOVED FILE — PLANTED: the map holds another file's mark (the map drawn before its file
  // moved); the map's own jump (the minimap's time callback) to line 5, past the window: the teleport is refused by the hub (file-moved),
  // the jump LANDS NOWHERE (the reader's place unchanged, the view not teleported), the map is asked again (its mark now the hub's), and
  // the sentence is said after that probe answered. RED (TR, «mv»): the check after the await planted away — the release's landing on
  // the nearest card by time, though the hub refused the jump
  const mapJump = async (key, plant) => {
    const X = await open(key);
    if (!X.S0 || !X.drawn) return { X };
    const ts5 = Date.parse(RECS[key][5].timestamp);   // the record on line 5
    const before = await P.ev(`(() => { const v = ${VIEW(X.S0)}; window.__said = []; window.__mapDone = 0; window.__tMoved = 0;
      const real = v._gapFetch.bind(v); v._gapFetch = (u) => real(u).then((r) => { if (/[?&]fullturnmap=1/.test(u)) window.__mapDone = Date.now(); if (/[?&]startLine=/.test(u) && r && r.data && r.data.refused === 'file-moved') window.__tMoved++; return r; });
      const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { window.__said.push({ text, kind: (o && o.kind) || 'info', at: Date.now() }); return s0(text, o); };
      v._gapMapFile = 'x0x0x0x0x0x0x0x0'; ${plant};
      return { st: Math.round(v._messageList.scrollTop), ws: v._windowStart, first: (v._messages || [])[0] && v._messages[0].id }; })()`);
    const tJ = await P.ev('Date.now()');
    const landed = await P.ev(`(async () => { const v = ${VIEW(X.S0)}; const r = await v._chatMinimap._jumpToTime(${ts5}, 5); return !!r; })()`);
    const after = await P.ev(`(() => { const v = ${VIEW(X.S0)}; return { st: Math.round(v._messageList.scrollTop), ws: v._windowStart, first: (v._messages || [])[0] && v._messages[0].id, tele: !!v._teleported, refused: v._lastTeleportRefused === true, map: v._gapMapFile || null, active: !!v._gapMinimapActive, said: window.__said.slice(), mapDone: window.__mapDone, moved: window.__tMoved }; })()`);
    const asks = (await asksOf(tJ)) || [];
    return { X, landed, before, after, teleAsk: asks.find((u) => /[?&]startLine=/.test(u)) || null, mapAsk: asks.find((u) => /[?&]fullturnmap=1/.test(u)) || null, hubMark: await markOf(SIDS[key]) };
  };
  const JUMP_SAID = 'Couldn\'t jump there: this conversation\'s saved history moved — the minimap is drawn again';
  const JUMP_BEING = 'Couldn\'t jump there: this conversation\'s saved history moved — the minimap is being drawn again';   // 主开发 r10016 R6
  await closeOpened();
  const T = await mapJump('mt', '');
  const tSaid = T.after ? T.after.said.find((x) => x.text === JUMP_SAID) : null, tBeing = T.after ? T.after.said.find((x) => x.text === JUMP_BEING) : null;
  check(`T (r9822 (b) (c)): a jump on a map of another file — the hub refused the teleport (${T.after && T.after.moved} file-moved, its ask carrying the map's mark: ${T.teleAsk && T.teleAsk.includes('file=x0x0x0x0x0x0x0x0') ? 'yes' : 'NO'}); the jump LANDS NOWHERE (${T.landed ? 'LANDED' : 'nothing landed'}, the reader's place ${T.before && T.after && Math.abs(T.after.st - T.before.st) <= 2 && T.after.first === T.before.first ? 'unchanged' : 'MOVED'}, ${T.after && T.after.tele ? 'TELEPORTED' : 'not teleported'}); the map asked again (${T.mapAsk ? 'asked' : 'NOT asked'}; its mark the hub's: ${T.after && T.after.map === T.hubMark ? 'yes' : 'NO'}); the sentence said after that probe answered (${tSaid && T.after.mapDone > 0 && tSaid.at >= T.after.mapDone ? 'after' : 'NOT after'}), and — r10016 R6 — the map's being drawn again said BEFORE it answered (${tBeing && T.after.mapDone > 0 && tBeing.at <= T.after.mapDone ? 'before' : 'NOT before'})`,
    !!T.after && T.landed === false && T.after.refused === true && T.after.moved >= 1 && !!T.teleAsk && T.teleAsk.includes('file=x0x0x0x0x0x0x0x0') && !T.after.tele && Math.abs(T.after.st - T.before.st) <= 2 && T.after.first === T.before.first && !!T.mapAsk && typeof T.hubMark === 'string' && T.after.map === T.hubMark && T.after.active === true && !!tSaid && tSaid.kind === 'error' && T.after.mapDone > 0 && tSaid.at >= T.after.mapDone && !!tBeing && tBeing.at <= T.after.mapDone,
    { before: T.before, after: T.after, teleAsk: T.teleAsk, mapAsk: T.mapAsk, hubMark: T.hubMark });
  if (T.X && T.X.S0) await shotOf(P, 'history-at-jump-refused.en.png', T.X.S0);
  await closeOpened();
  // (主开发 r15242 (a): a jump that drew nothing lands by time only in a view that shows the whole conversation — planted too, the release had neither)
  const TR = await mapJump('mv', 'Object.defineProperty(v, \'_lastTeleportRefused\', { get: () => false, set: () => { }, configurable: true }); v._atShowsWhole = () => true');
  check(`TR — RED CONTROL (the checks after the teleport's await planted away): the hub refused the jump (${TR.after && TR.after.moved} file-moved) and the jump LANDED anyway (${TR.landed ? 'on the nearest card by time' : 'nowhere'}; the reader's place ${TR.before && TR.after && Math.abs(TR.after.st - TR.before.st) > 2 ? 'moved' : 'unchanged'})`,
    !!TR.after && TR.after.moved >= 1 && TR.landed === true, { before: TR.before, after: TR.after });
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
    const refusedClick = () => P.ev(`(async () => { const v = ${VIEW(D.S0)}; v._gapMapFile = 'x0x0x0x0x0x0x0x0'; const r = await v._chatMinimap._jumpToTime(${tsFar}, 650); return { landed: !!r, refused: v._lastTeleportRefused === true }; })()`);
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
  // r9822 (e): THE RELEASE's OWN FIRST INFO AWAIT — the road closed in this view (the release's tail road: no at=1), its start not known: its
  // info ask answers late (PLANTED: 1.5 s, line 20) and a jump lands meanwhile: the continuation schedules nothing; RED (RIr): no check
  // after the await — the stale start is asked by the release's road across the jump
  const REL_LATE = `(u) => (/[?&]info=1/.test(u) ? { __delay: 1500, __data: { gap: { tailStartLine: 20, totalLines: 40 } } } : null)`;
  await closeOpened();
  const RI = await sentBack('mi', 'v._historyAt = false; v._gapBounds = null', REL_LATE, { onInfo: 'v._resetGapAfterJump()' });
  check(`RI (r9822 (e)): the release's own first info await crossed by a jump — the late answer schedules nothing (${RI.info} info ask; lines asked after it: ${JSON.stringify(RI.anyLines)})`, RI.info >= 1 && RI.anyLines.length === 0, { info: RI.info, anyLines: RI.anyLines, asks: (RI.asks || []).slice(0, 4) });
  await closeOpened();
  const RIr = await sentBack('mj', 'v._historyAt = false; v._gapBounds = null; v._atStill = () => true', REL_LATE, { onInfo: 'v._resetGapAfterJump()' });
  check(`RIr — RED CONTROL (no check after the release's await): the stale start asked by the release's road across the jump (${JSON.stringify(RIr.anyLines)})`, RIr.info >= 1 && RIr.anyLines.includes(20), { info: RIr.info, anyLines: RIr.anyLines });
  // r9822 (e) (g): AN INFO ANSWER WITH NO START (PLANTED: the hub's info answer `gap: null` — no transcript, its copy not taken yet): the road
  // asks once, says nothing, asks no line, and waits 5 s (the sentinel's own retry time); a wheel after the wait asks again by itself
  const NO_START = `(u) => (/[?&]before=/.test(u) ? { refused: 'range-not-ready', why: 'slab', at: true } : /[?&]info=1/.test(u) ? { gap: null } : null)`;
  await closeOpened();
  const N = await sentBack('mn', 'v._gapBounds = null', NO_START, { stopOn: () => 'window.__info >= 1' });
  check(`N (r9822 (e) (g)): an info answer with no start — asked once (${N.info} info ask), nothing said (${N.row ? '«' + N.row + '»' : 'no row'}), no line asked (${JSON.stringify(N.anyLines)}), and the road waits its 5 s (${N.retryIn} ms left when read, 1.5 s after the answer)`,
    N.info === 1 && !N.row && N.anyLines.length === 0 && Number.isFinite(N.retryIn) && N.retryIn > 1500 && N.retryIn <= 5000, { info: N.info, row: N.row, anyLines: N.anyLines, retryIn: N.retryIn });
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
  // doors: UP the scroll up on the live road · JUP the scroll up in a jumped view (MUST A's ground, PLANTED: the page's start and map name
  //   another file — a file that moved since its probe — a first jump to line 400 refused, the map drawn again, a second that landed:
  //   its slab 100–699, its older page from line 100) · LATER the jumped view's newer page (a jump to line 5 landed: its slab 0–599, the
  //   newer page from 600) · INFO the start asked (the road that can read, the start not known) · MAP the minimap jump · SEARCH the search
  //   jump · PRESS the row's press «Open again» (its wait: the redraw's map probe)
  // landings: ADOPT the stand-in's resume speaks under a new id (the hub's own adoption) · REDRAW a re-attach healed by a full reset ·
  //   JUMP2 a second jump that lands (to line 50, outside every slab: the window is replaced; a jumped view's newer page: to line 650) ·
  //   NONE nothing
  // replies: HAO the road is off (history.rangeCards turned off while the page is open — the ONE rollback; the hub's own refusal) · RNR a
  //   range not ready, over budget (the service's own shape, PLANTED in the held reply) · FM the file moved (a PLANTED mark of another
  //   file; the hub's own refusal)
  // order: ORDER two jumps sent at once (to line 5, then to line 400), the SECOND's reply held and the first's let through, then the
  //   second's handed over
  // The door's ask is HELD — its reply fetched at once and handed to the page only after the landing — then judged: (i) never lines of one
  // file over a window of another with no row; (ii) never a stopped road with nothing said; (iii) never a refusal of a page the hub served
  // as right; (iv) a reply whose wait a redraw or a jump crossed writes nothing (its window is gone: the order's (a)); (v) a lawful reply
  // is drawn; (vi) OF OVERLAPPING JUMPS THE LAST ONE ASKED LANDS (主开发 r10339 law (1)); (vii) every refusal the road answers is HEARD —
  // never a Retry that cannot read (law (2)). REDS: R665 today's judge at 665a6788b (no record: a reply judged against the view's marks
  // after the wait, nothing stale by count) · L1 02832c78c's record (a jump stale by ANY landing — an older jump's too) · L2 02832c78c's
  // jumped view (its older page sends the road's word and hears none of its refusals)
  // (the mark of the lines an older page was asked at stands guard too since record 4909: a redraw or a jump forgets it, and the late answer is
  // dropped for that alone. Today's judge had no such guard: the plant gives the mark back as the answer is judged. The same for the marker's own count (`_gapEpoch`), which a
  // jump and a redraw move since the older part is forgotten in one place (src/lib/chat-floor.js _forgetOlder): the plant keeps it where it was)
  const TODAY_JUDGE = 'const fo = v._forgetOlder; v._forgetOlder = function (from) { const s = this._seekSentinel, e = s && s._gapEpoch, r = fo.call(this, from); if (s) s._gapEpoch = e; return r; }; const ask0 = v._askRecord.bind(v); v._askRecord = (door, file) => { const r = ask0(door, file), s = v._seekSentinel, at = s && s._gapCursor; if (door === \'up\' && s) r.markBack = () => { s._gapCursor = at; }; return r; }; v._askStill = (rec) => { if (rec && rec.markBack) rec.markBack(); return true; }; v._atJudge = (rec, data) => ((data && data.refused === \'file-moved\') ? \'moved\' : (rec && rec.door === \'up\' && data && data.file && v._atHeldFile(v._seekSentinel) && data.file !== v._atHeldFile(v._seekSentinel)) ? \'moved\' : \'read\');';
  const STILL_02832 = 'v._askStill = (rec, { jumps = true } = {}) => { if (v._disposed) return false; if (!rec || !rec.on) return true; return rec.redraws === (v._gapRedraws || 0) && rec.forgets === (v._gapForgets || 0) && (!jumps || rec.jumps === (v._gapJumps || 0)); };';
  const PLANT = { R665: TODAY_JUDGE, L1: STILL_02832, L2: 'v._atRefusalHeard = () => false;', L3: 'v._atRoadOff = () => false;' };   // L3 (主开发 r10462 (1)): the hearing of the reply planted away — the tip 22a265c1a's doors
  const STALE_CELL = (c) => TLANDS.includes(c.l) && (c.l === 'REDRAW' || (c.l === 'JUMP2' && c.d !== 'PRESS'));   // a map probe's facts are the file's: a jump leaves it current
  // each cell's law, in one phrase (printed in its row)
  const OUTCOME = (c) => (c.l === 'ORDER' ? 'the newer jump lands, the older writes nothing'
    : c.l === 'HAO' && c.d === 'LATER' ? 'the word ends, heard from its own reply; asked again once without it — held whole: the row, its press the latest'
    : c.l === 'HAO' && c.d === 'INFO' ? 'the word ends, heard from its own reply; asked again once without it: no start (the release\'s reading), no row'
    : c.l === 'HAO' && (c.d === 'MAP' || c.d === 'SEARCH') ? 'the word ends, heard from its own reply; asked again once without it — held whole: lands nowhere, the live view\'s own sentence said'
    : c.l === 'HAO' ? (c.d === 'UP' ? 'the road word ends; the ask goes again once without it (the index page), read' : 'the road word ends; asked again once without it — a conversation the hub holds whole has no gap off the road: the row says so, its press the one that reads (the latest messages); a jump after it lands or says the same')
      : c.l === 'RNR' ? (c.d === 'UP' ? 'the road that can read (the index page)' : 'the cause\'s own row: over budget, final, no Retry')
        : c.l === 'FM' ? ({ UP: 'on by id in the present file, drawn', JUP: 'the moved row with its press', LATER: 'the moved row with its press', MAP: 'lands nowhere; the map drawn again, said', SEARCH: 'lands nowhere; the map drawn again, said' })[c.d]
          : STALE_CELL(c) ? ({ PRESS: 'a stale probe writes nothing', INFO: 'stale: no start written', MAP: 'stale: lands nowhere', SEARCH: 'stale: lands nowhere' })[c.d] || 'stale: nothing written'
            : ({ UP: 'read, drawn', JUP: 'read (its file), drawn', LATER: 'read (its file), drawn', INFO: 'the start written with its file', MAP: 'lands', SEARCH: 'lands', PRESS: 'map drawn' })[c.d]);
  const setRoad = (on) => P.ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'history.rangeCards': ${on} }) }).then((r) => r.ok)`);
  const X0 = '\'x0x0x0x0x0x0x0x0\'', HELD_FILE = 'h31dh31dh31dh31d';   // a planted mark of another file · the held info reply's own mark (its write is read by it)
  // THE AXES (主开发 r10339 (3)): every reply name and every door of the code has its row; RED CONTROL: a refusal name added to a copy of the route
  {
    const red = axesCensus(AXES, CODE);
    const LINE = 'if (at && atWhy && olderAsk) return res.json({ refused: \'history-at-off\', why: atWhy });';
    const PLANTED = { ...CODE, route: CODE.route.replace(LINE, `${LINE}\n    if (req.query.paused) return res.json({ refused: 'history-paused' });`) };
    const redP = axesCensus(axesOf(PLANTED), PLANTED);
    const CUT = { ...CODE, seek: CODE.seek.replace("this._askRecord('later', this._gapTeleFile);", 'null;') }, redC = axesCensus(axesOf(CUT), CUT);
    check(`THE AXES ARE READ FROM THE CODE (主开发 r10339 (3)): the replies ${AXES.replies.join(', ')} (the route's history-gap handler, ${AXES.handlerChars} chars, and the service's olderAt, ${AXES.olderChars}); the doors ${AXES.doors.join(', ')}; the senders of the road word ${AXES.senders.join(', ')}, each led by its own record — each name and each door has its row, each door its order, each named why its line: ${red.length ? red.join('; ') : 'nothing missing'}`,
      AXES.replies.length >= 3 && AXES.doors.length >= 5 && red.length === 0, red);
    check(`THE AXES — RED CONTROL (a refusal name «history-paused» added to a copy of the route, with no row): the census names it (${redP.filter((r) => /history-paused/.test(r)).length} doors without its row)`,
      PLANTED.route !== CODE.route && redP.filter((r) => /history-paused/.test(r)).length === TDOORS.length, redP.slice(0, 3));
    check(`THE AXES — RED CONTROL (主开发 r10462 (5): the newer page's record taken out of a copy of the page): the census names its sender (${redC.filter((r) => /has no record of its own/.test(r)).join('; ') || 'NOTHING'})`,
      CUT.seek !== CODE.seek && redC.filter((r) => /has no record of its own/.test(r)).length === 1 && AXES.senders.length >= 5 && AXES.orphans.length === 0, redC.slice(0, 3));
    // 主开发 r17429: `resident-moved` unheard at the one line that hears it; and a door that says «failed» ahead of its record's word (the newer page's two lines changed about)
    const DEAF = { ...CODE, view: CODE.view.replace("if (askedWith && data?.refused === 'resident-moved') {", 'if (false) {') }, redD = axesCensus(axesOf(DEAF), DEAF).filter((r) => / x RM: its line is gone/.test(r));
    const STALE = "      if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }", LAST = { ...CODE, seek: CODE.seek.replace(STALE, '').replace("      // E7 step two (主开发 r9479 (3)): the teleported view's lines", `${STALE}\n$&`) }, redL = axesCensus(axesOf(LAST), LAST);
    check(`THE AXES — RED CONTROLS (主开发 r17429): the page deaf to «resident-moved»: ${redD.length} doors named; the newer page's row said ahead of its record's word: ${redL.join('; ') || 'NOTHING'}`,
      DEAF.view !== CODE.view && redD.length === TDOORS.length && LAST.seek.includes(STALE) && redL.length === 1 && /^the named LATER x RM: its line does not stand before /.test(redL[0]), { redD: redD.slice(0, 2), redL });
  }
  const tableCell = async (c) => {
    const out = { cell: `${c.d} x ${c.l}`, red: c.red, rk: c.rk || null, outcome: OUTCOME(c), formed: false, why: null, bad: [] };
    let roadOff = false;
    try {
      await closeOpened();   // the cell before it (judged inside its own call) and the search scene before the table
      const X = await open(c.key);
      if (!X.S0 || !X.drawn) { out.why = 'the conversation did not open past its first message'; return out; }
      const V = VIEW(X.S0), ts = (i) => Date.parse(RECS[c.key][i].timestamp);
      // the window's own map probe has answered (the seed, the map's file) — a hold set before it could catch the page's first probe
      if (!(await until(() => P.ev(`${V}._gapMinimapActive && !${V}._gapMinimapLoading ? true : null`), 30000, 100))) { out.why = 'the window\'s map probe never answered'; return out; }
      await P.ev(`(() => { const v = ${V}; window.__t = { hold: null, refusals: 0, said: [], rows: [], drawnAfter: [], mapsAfter: 0, released: false, relAt: 0, heldIds: [], doorDone: false, aDone: false, matches: 0 };
        const real = v._gapFetch.bind(v);
        v._gapFetch = (u) => { const T = window.__t; const p = real(u).then((r) => { if (r && r.data && r.data.refused === 'file-moved') T.refusals++; return r; });
          if (T.hold && !T.hold.caught && T.hold.re.test(u) && (T.matches++) >= (T.hold.skip || 0)) { T.hold.caught = true; T.hold.url = u; return p.then((r) => {
            if (T.hold.plant && r) r = { ...r, ok: true, data: T.hold.plant };
            if (T.hold.mark && r && r.data && r.data.gap) r = { ...r, data: { ...r.data, gap: { ...r.data.gap, file: T.hold.mark } } };
            T.heldIds = ((r && r.data && r.data.messages) || []).map((m) => m && m.id).filter(Boolean); return new Promise((res) => { T.hold.go = () => res(r); }); }); }
          return p; };
        const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { const T = window.__t; T.said.push(((o && o.kind) || 'info') + ': ' + text); T.rows.push({ kind: (o && o.kind) || 'info', text: String(text), retry: !!(o && o.retry), label: (o && o.retryLabel) || null, final: !!(o && o.final), after: T.released }); return s0(text, o); };
        const g0 = v._renderGapMsg.bind(v); v._renderGapMsg = (m) => { if (window.__t.released && m && m.id) window.__t.drawnAfter.push(m.id); return g0(m); };
        const f0 = v._chatMinimap.renderFullExtent.bind(v._chatMinimap); v._chatMinimap.renderFullExtent = (a) => { if (window.__t.released) window.__t.mapsAfter++; return f0(a); };
        ${c.red ? PLANT[c.rk] : ''}
        return true; })()`);
      // the door's own ground
      if (c.d === 'JUP') {
        const j = await P.ev(`(async () => { const v = ${V}; v._gapStartFile = 'x0x0x0x0x0x0x0x0'; v._gapMapFile = 'x0x0x0x0x0x0x0x0'; await v._chatMinimap._jumpToTime(${ts(400)}, 400); const refused = v._lastTeleportRefused === true; await v._chatMinimap._jumpToTime(${ts(400)}, 400); return { refused, tele: !!v._teleported, file: v._gapTeleFile || null }; })()`);
        if (!j || !j.refused || !j.tele) { out.why = `the jumped view's ground did not form (${JSON.stringify(j)})`; return out; }
      }
      if (c.d === 'LATER') {
        const j = await P.ev(`(async () => { const v = ${V}; await v._chatMinimap._jumpToTime(${ts(5)}, 5); return { tele: !!v._teleported, down: Number.isFinite(v._gapCursorDown) ? v._gapCursorDown : null, file: v._gapTeleFile || null }; })()`);
        if (!j || !j.tele || j.down == null || !j.file) { out.why = `the jumped view's newer page has no ground (${JSON.stringify(j)})`; return out; }
      }
      if (c.d === 'INFO') await P.ev(`(() => { const v = ${V}; v._gapBounds = null; v._gapStartFile = null; return true; })()`);
      if (c.d === 'PRESS') await P.ev(`(${V}._atMovedRow(), true)`);
      // the reply's own ground: a mark of another file (the hub refuses it by name) · the road turned off (the hub refuses an older ask)
      if (c.l === 'FM') await P.ev(`(() => { const v = ${V}; ${({ UP: `v._gapStartFile = ${X0}; const s = v._installSeekSentinel(); if (s) s._gapFile = ${X0};`, JUP: `v._gapTeleFile = ${X0};`, LATER: `v._gapTeleFile = ${X0};`, MAP: `v._gapMapFile = ${X0};`, SEARCH: `v._gapMapFile = ${X0};` })[c.d]} return true; })()`);
      if (c.l === 'HAO') { roadOff = true; if (!(await setRoad(false))) { out.why = 'the setting did not turn off'; return out; } }
      // the door, its ask held
      const HOLD = { UP: '/[?&]at=1&before=/', JUP: '/[?&]endLine=\\d+&whole=1/', LATER: '/[?&]startLine=\\d+&count=2000&whole=1/', INFO: '/[?&]info=1/', MAP: '/[?&]startLine=\\d+&count=600/', SEARCH: '/[?&]startLine=\\d+&count=600/', PRESS: '/[?&]fullturnmap=1/' }[c.d];
      const FIRE = {
        UP: `v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'table' })`,
        JUP: `v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'table' })`,
        LATER: 'v._loadLaterGap()',
        INFO: 'v._atLearnStart(false)',
        MAP: `v._chatMinimap._jumpToTime(${ts(5)}, 5)`,
        SEARCH: `v.jumpToFileMatch({ line: 5, ts: ${ts(5)} })`,
        PRESS: `(() => { const b = v._historyStatus && v._historyStatus.querySelector('[role="button"]'); if (b) b.click(); return null; })()`,
      }[c.d];
      const SECOND = { MAP: `v._chatMinimap._jumpToTime(${ts(400)}, 400)`, SEARCH: `v.jumpToFileMatch({ line: 400, ts: ${ts(400)} })` }[c.d];
      const plant = c.l === 'RNR' ? '{ refused: \'range-not-ready\', why: \'over-budget\' }' : 'null';
      const mark = c.d === 'INFO' ? JSON.stringify(HELD_FILE) : 'null';
      if (c.l === 'ORDER') {
        // (c) BOTH ORDERS: the first jump's reply comes back first, the second's is held — the second (the last asked) must land
        await P.ev(`(() => { const v = ${V}; const T = window.__t; T.refusals = 0; T.said = []; T.rows = []; T.seq0 = v._traceSeq || 0; T.matches = 0; T.hold = { re: ${HOLD}, caught: false, skip: 1 };
          Promise.resolve(${FIRE}).then(() => { T.aDone = true; }, () => { T.aDone = true; }); Promise.resolve(${SECOND}).then(() => { T.doorDone = true; }, () => { T.doorDone = true; }); return true; })()`);
        const both = await until(() => P.ev('window.__t.hold.caught && window.__t.hold.go && window.__t.aDone ? true : null'), 20000, 50);
        if (!both) { out.why = 'the two jumps were not both in flight, the first one answered'; return out; }
      } else {
        await P.ev(`(() => { const v = ${V}; const T = window.__t; T.refusals = 0; T.said = []; T.rows = []; T.seq0 = v._traceSeq || 0; T.matches = 0; T.hold = { re: ${HOLD}, caught: false, plant: ${plant}, mark: ${mark} }; T.firedAt = Date.now(); Promise.resolve(${FIRE}).then(() => { T.doorDone = true; }, () => { T.doorDone = true; }); return true; })()`);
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
        await P.ev(`(() => { const v = ${V}; v._seqPoisoned = true; v._reattach(); return true; })()`);
        const rd = await until(() => P.ev(`(${V}._gapRedraws || 0) > ${r0} ? true : null`), 20000, 100);
        if (!rd) { out.why = 'the redraw did not land'; return out; }
        // the press's own wait is the map probe: the redraw's OWN probe answers first, so a map drawn after the hand-over is the held
        // reply's alone (its first read at 3e368f2a5 counted the redraw's own late map — the held probe's trace said «probe:stale»);
        // today's judge keeps the held probe's latch, so no map of the redraw's comes — the bound passes and the held reply writes it.
        // The start asked (INFO) waits for it too: the redraw's own probe writes its own start before the held reply is handed over
        if (c.d === 'PRESS' || c.d === 'INFO') await until(() => P.ev(`${V}._gapMinimapActive ? true : null`), 10000, 100);
      } else if (c.l === 'JUMP2') {
        const to = c.d === 'LATER' ? 650 : 50;
        const jl = await P.ev(`(async () => { const v = ${V}; const r = await v._chatMinimap._jumpToTime(${ts(to)}, ${to}); return !!r && !!v._teleported; })()`);
        if (!jl) { out.why = 'the second jump did not land'; return out; }
      }
      // the reply handed over; the door settles (its promise, then the loaders idle twice)
      await P.ev('(window.__t.released = true, window.__t.relAt = Date.now(), window.__t.hold.go(), true)');
      const idle = `(() => { const v = ${V}; const s = v._seekSentinel; return !(s && s._gapLoading) && !v._gapMinimapLoading && !v._gapDownLoading; })()`;
      await until(() => P.ev(`(() => ((${JSON.stringify(c.d)} === 'PRESS' || window.__t.doorDone) && ${idle}) ? true : null)()`), 20000, 100);
      await sleep(400);
      await until(() => P.ev(`${idle} ? true : null`), 10000, 100);
      const st = await P.ev(`(() => { const v = ${V}; const T = window.__t; const el = v._historyStatus; const row = el && el.isConnected ? el.dataset.kind + ': ' + el.textContent.trim() : null; const s = v._seekSentinel; const txt = v._messageList.textContent;
        const trace = (v._traceRing || []).filter((e) => e.seq > (T.seq0 || 0) && /^(gap|tele|atUp|seek|probe|jump|land)/.test(e.tag)).map((e) => e.tag + (e.why ? '/' + e.why : '') + (e.after ? '/' + e.after : '') + (e.record ? '/record' : '') + (e.newer ? '/newer' : '') + (e.epoch != null ? '/epoch ' + e.epoch + '>' + e.now : '') + (e.n != null ? '/n ' + e.n : '') + (e.cursor != null ? '/cursor ' + e.cursor : '')).slice(-24);
        return { row, stopped: !!(s && s.isConnected && s._gapRetryAt === Infinity) || v._gapDownIdleUntil === Infinity, refusals: T.refusals, said: T.said.slice(), rows: T.rows.filter((r) => r.after), drawnHeld: T.drawnAfter.filter((id) => T.heldIds.includes(id)).length, drawnAfter: T.drawnAfter.length, mapsAfter: T.mapsAfter, own: txt.includes(' of ${c.key}:'), other: txt.includes(' of x${c.key}:'),
          historyAt: v._historyAt, wroteHeld: v._gapStartFile === ${JSON.stringify(HELD_FILE)}, tele: !!v._teleported, asksAfter: window.__fetches.filter((x) => x.at >= T.relAt).map((x) => x.url.replace(/^.*\\?/, '').slice(0, 200)), asksFired: window.__fetches.filter((x) => x.at >= (T.firedAt || T.relAt)).map((x) => x.url.replace(/^.*\\?/, '').slice(0, 200)),
          diag: { held: String((T.hold && T.hold.url) || '').replace(/^.*\\?/, '').slice(0, 160), heldN: T.heldIds.length, drawnAfterN: T.drawnAfter.length, tele: !!v._teleported, s: s ? { conn: s.isConnected, cursor: s._gapCursor, loading: !!s._gapLoading, retry: s._gapRetryAt === Infinity ? 'inf' : s._gapRetryAt, epoch: s._gapEpoch || 0 } : null, trace } }; })()`);
      out.formed = true; out.st = st;
      const errorRow = !!(st.row && /^error:/.test(st.row));
      if (st.own && st.other && !errorRow) out.bad.push('(i) lines of another file with no row');
      if (st.stopped && !errorRow) out.bad.push('(ii) a stopped road, nothing said');
      if (st.said.some((x) => /saved history moved/.test(x) && /^error: Couldn't load more/.test(x)) && st.refusals === 0) out.bad.push('(iii) a page the hub served refused as moved');
      if (TLANDS.includes(c.l)) {
        const wrote = c.d === 'PRESS' ? st.mapsAfter > 0 : c.d === 'INFO' ? st.wroteHeld : st.drawnHeld > 0;
        if (STALE_CELL(c) && wrote) out.bad.push('(iv) a reply whose window is gone wrote');
        if (!STALE_CELL(c) && !wrote) out.bad.push('(v) a lawful reply drawn nowhere');
      }
      if (c.l === 'ORDER' && !(st.drawnHeld > 0 && st.tele)) out.bad.push('(vi) of overlapping jumps the last one asked did not land');
      if (c.l === 'HAO') {
        // 主开发 r10339 law (2), as this cell read it at be4e38d2a: the jumped view's ask without the word, in a conversation the hub holds
        // whole, is answered no gap (the release reads it by index, never jumps in it) — the truth is the row with the press that reads
        // 主开发 r10462 (1): a door that is not an older page hears the road's end in its OWN reply (the shared fetch) and asks again once without
        // the word there — before its held reply is handed over; (3) the live view's own sentence, the jumped view's row
        const LATEST = 'Go to the latest messages', LIVE = /the setting this jump used has been turned off/;
        const noWord = (u) => !/[?&]at=1/.test(u);
        const again = ({ UP: st.asksAfter.some((u) => noWord(u) && /offset=/.test(u)), JUP: st.asksAfter.some((u) => noWord(u) && /endLine=/.test(u)),
          LATER: st.asksFired.some((u) => noWord(u) && /startLine=\d+&count=2000/.test(u)), INFO: st.asksFired.some((u) => noWord(u) && /info=1/.test(u)),
          MAP: st.asksFired.some((u) => noWord(u) && /count=600/.test(u)), SEARCH: st.asksFired.some((u) => noWord(u) && /count=600/.test(u)) })[c.d];
        const endedRow = st.rows.some((r) => r.kind === 'error' && r.final && r.retry && r.label === LATEST);
        const retryRow = st.rows.some((r) => r.kind === 'error' && r.retry && r.label !== LATEST);
        const read = ({ UP: st.asksAfter.some((u) => /offset=/.test(u)), JUP: st.drawnAfter > 0 || endedRow, LATER: endedRow, INFO: !st.wroteHeld && !st.rows.some((r) => r.kind === 'error'),
          MAP: !st.tele && st.rows.some((r) => LIVE.test(r.text)), SEARCH: !st.tele && st.rows.some((r) => LIVE.test(r.text)) })[c.d];
        if (!(st.historyAt === false && again && read && !retryRow)) out.bad.push(`(vii) the road is off and not heard: ${st.historyAt !== false ? 'the word not ended' : !again ? 'not asked again without it' : retryRow ? 'a row with a Retry that cannot read' : 'nothing read and nothing said'}`);
        if (c.d === 'JUP' && !c.red) {   // a jump after the road ended: it lands, or says why it cannot — never nowhere with nothing said
          const jj = await P.ev(`(async () => { const v = ${V}; const T = window.__t; const n0 = T.rows.length; const r = await v._chatMinimap._jumpToTime(${ts(50)}, 50); return { landed: !!r, said: T.rows.slice(n0).some((x) => x.label === ${JSON.stringify(LATEST)}) }; })()`);
          st.jumpAfter = jj;
          if (!jj || !(jj.landed || jj.said)) out.bad.push('(ii) a jump after the road ended landed nowhere, nothing said');
        }
      }
      if (c.l === 'RNR') {
        const overRow = st.rows.some((r) => r.kind === 'error' && r.final && !r.retry && /too long to draw them above/.test(r.text));
        const read = st.asksAfter.some((u) => /offset=/.test(u));
        if (c.d === 'UP' ? !(read || overRow) : !overRow) out.bad.push(`(vii) a range not ready not heard: ${c.d === 'UP' ? 'neither the road that can read nor its cause\'s row' : 'not its cause\'s own row (a Retry that cannot read)'}`);
      }
      if (c.l === 'FM') {
        const pressRow = st.rows.some((r) => /saved history moved/.test(r.text) && r.retry && r.label === 'Open again');
        const mapSaid = st.rows.some((r) => /minimap is being drawn again/.test(r.text)) && st.rows.some((r) => /minimap (is drawn again|could not be drawn again|has not answered yet)/.test(r.text));
        const byId = st.asksAfter.some((u) => /[?&]at=1&before=/.test(u)) && st.drawnAfter > 0;
        const ok7 = c.d === 'UP' ? (byId || pressRow) : (c.d === 'JUP' || c.d === 'LATER') ? pressRow : (mapSaid && !st.tele);
        if (!ok7) out.bad.push(`(vii) the file moved, not heard as its law says (${out.outcome})`);
      }
    } catch (e) { out.why = 'the cell threw: ' + String(e && e.message || e).slice(0, 200); }
    finally { if (roadOff) await setRoad(true); }
    return out;
  };
  const table = [];
  for (const c of TCELLS) table.push(await tableCell(c));
  const tRow = (x) => `${x.cell}${x.red ? ` (${x.rk})` : ''} — ${x.outcome}: ${x.formed ? (x.bad.length ? 'RED — ' + x.bad.join('; ') + ' — its facts: ' + JSON.stringify({ row: x.st.row, said: x.st.said, refusals: x.st.refusals, historyAt: x.st.historyAt, asksAfter: x.st.asksAfter.slice(0, 4), ...x.st.diag }).slice(0, 1400) : 'green') : 'CANNOT FORM — ' + x.why}`;
  for (const x of table) console.log('    · table ' + tRow(x));
  for (const n of NAMED) console.log(`    · table ${n.d} x ${n.col}: on THE NAMED LIST — ${n.why} (its line read in the code)`);
  const green = table.filter((x) => !x.red), redT = table.filter((x) => x.red);
  const formedG = green.filter((x) => x.formed);
  // 主开发 r10339 (4): THE TABLE IS GREEN ONLY WHEN EVERY CELL FORMED (a cell that truly cannot form is on the named list, read above)
  check(`THE TABLE (主开发 r10016 (b), r10339 (3) (4)): ${formedG.length} of ${green.length} cells formed (green only when every cell formed; ${NAMED.length} more on the named list, each with its why read in the code), every formed cell keeps (i)–(vii): ${formedG.filter((x) => x.bad.length).length} red`,
    formedG.length === green.length && formedG.every((x) => x.bad.length === 0), green.filter((x) => !x.formed || x.bad.length).map(tRow));
  const redFormed = redT.filter((x) => x.formed), redBroke = redFormed.filter((x) => x.bad.length);
  const lawBy = (cell, re) => { const x = redFormed.find((y) => y.cell === cell); return !!x && x.bad.some((b) => re.test(b)); };
  const reads = [['JUP x NONE', /^\(iii\)/, 'MUST A (R665)'], ['MAP x ORDER', /^\(vi\)/, 'law (1) (L1)'], ['SEARCH x ORDER', /^\(vi\)/, 'law (1) (L1)'], ['JUP x HAO', /^\(vii\)/, 'law (2) (L2)'], ['JUP x RNR', /^\(vii\)/, 'law (2) (L2)'],
    ['MAP x HAO', /^\(vii\)/, 'r10462 (1) (L3)'], ['SEARCH x HAO', /^\(vii\)/, 'r10462 (1) (L3)'], ['LATER x HAO', /^\(vii\)/, 'r10462 (1) (L3)']];
  check(`THE TABLE — RED CONTROLS (its red counts only when every red cell formed: ${redFormed.length} of ${redT.length}): ${redBroke.length} of ${redT.length} break a law — ${reads.map(([cell, re, what]) => `${what} ${cell}: ${lawBy(cell, re) ? 'broken as its law says' : 'NOT'}`).join(' · ')}`,
    redFormed.length === redT.length && redBroke.length === redT.length && reads.every(([cell, re]) => lawBy(cell, re)), redT.map(tRow));

  // ── 主开发 r10462 (2): THE ROAD-ENDED MARK FOLLOWS THE HUB's WORD — the mark standing (as after the road was turned off), the switch on, a fresh
  //    attach that says the road is on ends it: a jumped view's older page answered no gap for a passing cause (PLANTED: a remote copy not taken
  //    yet) then gets the release's Retry, never «a setting … turned off». RED (MKr): the mark held (the tip's: nothing cleared it) ──
  const markScene = async (key, plant) => {
    const X = await open(key);
    if (!X.S0 || !X.drawn) return { why: 'did not open' };
    const V = VIEW(X.S0), ts = (i) => Date.parse(RECS[key][i].timestamp);
    await until(() => P.ev(`${V}._gapMinimapActive && !${V}._gapMinimapLoading ? true : null`), 30000, 100);
    const at = await P.ev(`(async () => { const v = ${V}; v._atRoadEnded = true; ${plant}; const r0 = v._gapRedraws || 0; v._seqPoisoned = true; v._reattach(); const t0 = Date.now(); while ((v._gapRedraws || 0) === r0 && Date.now() - t0 < 20000) await new Promise((res) => setTimeout(res, 100)); return { redrew: (v._gapRedraws || 0) > r0, mark: v._atRoadEnded === true, historyAt: v._historyAt }; })()`);
    await until(() => P.ev(`${V}._gapMinimapActive && !${V}._gapMinimapLoading ? true : null`), 30000, 100);
    const tele = await P.ev(`(async () => { const v = ${V}; await v._chatMinimap._jumpToTime(${ts(400)}, 400); return !!v._teleported; })()`);
    const rows = await P.ev(`(async () => { const v = ${V}; const rows = []; const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { rows.push({ text: String(text), retry: !!(o && o.retry), label: (o && o.retryLabel) || null }); return s0(text, o); };
      const real = v._gapFetch.bind(v); v._gapFetch = (u) => (/[?&]endLine=/.test(u) ? Promise.resolve({ ok: true, data: { gap: null } }) : real(u));
      await v._loadEarlierGap(v._installSeekSentinel(), null, { auto: false, via: 'mark' }); v._gapFetch = real; v._showHistoryStatus = s0; return rows; })()`);
    return { at, tele, rows };
  };
  await closeOpened();   // the table's last cell
  const MK = await markScene('mk', ''), MKr = await markScene('mkr', 'Object.defineProperty(v, \'_atRoadEnded\', { get: () => true, set: () => { }, configurable: true })');
  const settingRow = (x) => (x.rows || []).some((r) => /turned off/.test(r.text)), plainRetry = (x) => (x.rows || []).some((r) => r.retry && !r.label && /Couldn't load earlier messages/.test(r.text));
  check(`MK (主开发 r10462 (2)): an attach that says the road is on ends the road-ended mark (${MK.at && MK.at.mark === false ? 'ended' : 'NOT ended'}; historyAt ${MK.at && MK.at.historyAt}), so a jumped view's page answered no gap for a passing cause gets the release's Retry (${plainRetry(MK) ? 'said' : 'NOT said'}), never «a setting … turned off» (${settingRow(MK) ? 'SAID' : 'not said'})`,
    !!MK.at && MK.at.redrew === true && MK.at.mark === false && MK.at.historyAt === true && MK.tele === true && plainRetry(MK) && !settingRow(MK), MK);
  check(`MKr — RED CONTROL (the mark held — the tip's: nothing cleared it): the page says the setting is off (${settingRow(MKr) ? 'it does: untrue' : 'it does not'}) and offers no Retry that reads (${plainRetry(MKr) ? 'it does' : 'none'})`,
    !!MKr.at && MKr.tele === true && settingRow(MKr) && !plainRetry(MKr), MKr);

  // ── 主开发 r10462 (3): NO ROW BESIDE A VIEW THAT ALREADY SHOWS THE WHOLE CONVERSATION — the road turned off, a search hit whose time misses the
  //    near path (an hour off every drawn card), in a live window that holds all 40 messages: the jump lands by time, nothing said.
  //    RED (WVr): the whole-view check planted away — the live view's sentence stands beside the whole conversation ──
  const wholeScene = async (key, plant) => {
    const X = await open(key, { whole: true });
    if (!X.S0 || !X.drawn) return { why: 'did not open whole' };
    const V = VIEW(X.S0), ts5 = Date.parse(RECS[key][5].timestamp);
    if (!(await setRoad(false))) return { why: 'the setting did not turn off' };
    try {
      return await P.ev(`(async () => { const v = ${V}; ${plant}; const rows = []; const s0 = v._showHistoryStatus.bind(v); v._showHistoryStatus = (text, o) => { rows.push(String(text)); return s0(text, o); };
        const whole = v._windowStart === 0 && (v._messages || []).length >= (v._total || 0); const r = await v.jumpToFileMatch({ line: 5, ts: ${ts5} + 3600000 }); v._showHistoryStatus = s0;
        return { whole, landed: !!r, rows, historyAt: v._historyAt, ended: v._atRoadEnded === true, tele: !!v._teleported }; })()`);
    } finally { await setRoad(true); }
  };
  await closeOpened();   // MK and MKr, after both their checks
  const WV = await wholeScene('wv', ''), WVr = await wholeScene('wvr', 'v._atShowsWhole = () => false');
  check(`WV (主开发 r10462 (3)): the road turned off (heard: ${WV.ended ? 'yes' : 'NO'}), a jump in a live window that holds the whole conversation (${WV.whole ? 'it does' : 'it does NOT'}) lands by time (${WV.landed ? 'landed' : 'NOT landed'}) with no row beside it (${(WV.rows || []).length ? 'SAID: ' + WV.rows.join(' | ') : 'none'})`,
    WV.whole === true && WV.ended === true && WV.historyAt === false && WV.landed === true && !WV.tele && (WV.rows || []).length === 0, WV);
  check(`WVr — RED CONTROL (the whole-view check planted away): the live view's sentence stands beside the whole conversation (${(WVr.rows || []).filter((t) => /the setting this jump used/.test(t)).length} said)`,
    WVr.whole === true && WVr.ended === true && (WVr.rows || []).some((t) => /the setting this jump used/.test(t)), WVr);

  // ── L: E7 STEP THREE (主开发 r10696 / r10702 / r10868) — A LIVE CARD LEARNS ITS LINE; A HELD CARD's PRESS LANDS THROUGH THE WINDOW ──
  // a REAL turn: the page sends a line, the stand-in appends its reply to «ln»'s file and prints it; at the turn's end the hub places the
  // reply card's line by its key read back in the fold worker (src/server/card-lines.js) and its ONE `lines` op reaches the page — the
  // card and its element say the file line of its record (the file held 700 lines before it: line 700). Then, from the view jumped to
  // the file's top (a 600-line slab: the reply is not drawn), the press on that card — a card the hub's list HOLDS — BY ITS OWN LINE
  // takes the at road's read (E7 step four unit C, 主开发 r11663) and lands on ITS OWN card by id; the window's road (the index road,
  // the fallback) lands there too. RED: the same press by the slab read lands on another card — it never draws a line the hub holds
  await closeOpened();   // WV and WVr, after both their checks
  const LN = await open('ln');
  let lnRead = null, lnWarm = null, lnAt = null, lnPress = null, lnRed = null, lnAsked = null, lnSearch = null, lnBack = null, lnMiss = null;
  let lnDoor = null, lnFail = null, lnMoved = null, lnDown = null, lnDownR = null, lnMap = null, lnMapR = null, lnRedraw = null, lnRedrawR = null, lnHeld = null;
  let lnDrag = null, lnDragR = null, lnRows = null, lnRowsR = null;
  if (LN.S0) {
    await P.ev(`(app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(LN.S0)}, text: 'one more line, please', msgId: 'ln-' + Date.now() }), true)`);
    lnRead = await waitFor('the reply card learning its file line', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; const m = (v._messages || []).find((x) => String(x.id).endsWith(':m:msg_reply_1')); if (!m || !Number.isInteger(m.srcLine)) return null; const el = v._elements.get(m.id); return { id: m.id, line: m.srcLine, el: el && el.dataset ? el.dataset.line || null : null, idx: v._windowStart + v._messages.indexOf(m) }; })()`), 30000, 200);
  }
  if (lnRead) {
    // FIRST the open ask (the stand-in asks to use a tool and waits): its tool record closes the reply's run in the file — the at road's
    // range leaves out the file's last run while it is still open (the warm-up below waited 60 s for a line it never draws), and (c) reads
    // the person's own across the REAL search press with that ask open
    await P.ev(`(app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(LN.S0)}, text: 'OPEN-ASK: may I list the folder?', msgId: 'ln-ask-' + Date.now() }), true)`);
    lnAsked = await waitFor('«ln»\'s open ask', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; const a = (v._pendingAsks || []).filter((x) => x && x.msgId); return a.length ? a.map((x) => [x.msgId, String(x.requestId)]) : null; })()`), 30000, 200);
    // THE AT ROAD's TARGET: a card the hub holds whose line the range draws — the fixture's last record (line 699), in the window. (Read
    // at c198c0ada, CORRECTED (主开发 r12402's unit; the lane's false finding of 12-14 withdrawn then): the range did not draw the reply
    // the stand-in appended at line 700 because of the STAND-IN's shape, not the product's — it writes no prompt record before its reply,
    // so the converter writes the reply's text into the open assistant card by role and status (r8040), and the whole has no card of that
    // id either; a real CLI writes a prompt record first. For such a card the at read draws no card by its id and THE INDEX ROAD lands it,
    // law (b): the reply's scenes below are that road's.)
    lnHeld = await P.ev(`(() => { const v = ${VIEW(LN.S0)}; const m = (v._messages || []).find((x) => String(x.id).endsWith(':m:msg_ln_${RECS.ln.length}')); return m ? { id: m.id, idx: v._windowStart + v._messages.indexOf(m), line: ${RECS.ln.length - 1} } : null; })()`);
    // the at road's range for the card's line drawn by the hub (its convert pass answered: `cards: 'range'`, the target among them) —
    // the wait is on that fact; the page's press below asks the very same read. The pass is walked as the page walks it at a person's
    // first turn toward older history (the E4 walk ask, `walk=1`: fire-and-forget); each answer the wait reads is kept to be said
    await P.ev(`(() => { const v = ${VIEW(LN.S0)}; const base = v._gapQueryBase(); if (base) fetch('/api/session-history-gap?' + base + '&walk=1' + v._gapSidQ()).catch(() => { }); return true; })()`);
    lnWarm = await waitFor('the at road\'s read ending past «ln»\'s reply line', () => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const base = v._gapQueryBase(); if (!base) return null;
      const r = await fetch('/api/session-history-gap?' + base + '&at=1&endLine=${(lnHeld ? lnHeld.line : lnRead.line) + 1}&count=600' + v._gapSidQ()).then(async (x) => ({ status: x.status, body: await x.json().catch(() => null) })).catch((e) => ({ status: 0, body: null, err: String(e) }));
      const b = r.body || {}, ms = Array.isArray(b.messages) ? b.messages : [];
      window.__lnWarmLast = { status: r.status, err: r.err || null, cards: b.cards || null, refused: b.refused || null, why: b.why || null, from: b.fromLine, to: b.toLine, tail: b.tailStartLine, total: b.totalLines, n: ms.length, last: ms.slice(-2).map((m) => String(m.id).split(':').slice(1).join(':')) };
      return b.cards === 'range' && ms.some((m) => String(m.id).endsWith(':m:msg_ln_${RECS.ln.length}')) ? { cards: b.cards, n: ms.length, from: b.fromLine, to: b.toLine } : null; })()`), 60000, 500);
    const lnWarmLast = lnWarm ? null : await P.ev('window.__lnWarmLast || null');
    if (lnWarmLast) console.log(`    (the at road's read the wait last saw: ${JSON.stringify(lnWarmLast)})`);
    // the press, from the view jumped to the file's top (the reply card not drawn): 'at' — by its OWN line, held (unit C's road); 'window'
    // — the index road (the fallback); 'line' — the slab read by its line (the RED)
    const pressWith = (road, tg = lnRead) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const want = ${JSON.stringify(tg.id)}, line = ${tg.line}, idx = ${tg.idx};   // its place in the hub's list (read in the live window; later sends append after it)
      let el = null, err = null;
      try {
        await v._seekTeleport(2);   // the view jumped elsewhere (the file's top): the reply card is not drawn
        const drawnAfterJump = !!v._searchCardEl(want), t = Date.now();
        if (${JSON.stringify(road)} === 'window') { if (idx != null) await v.jumpToIndex(idx); el = v._elements.get(want) || null; }
        else el = await v.jumpToFileMatch({ id: want, line, ...(${JSON.stringify(road)} === 'at' ? { held: true } : {}) });
        const asks = window.__fetches.filter((x) => x.at >= t).map((x) => x.url);
        // 主开发 r12402 (2a): the press's OWN slab read is a jump's (startLine with count=600); the view the jump landed at the range's
        // bottom edge asks its ordinary NEWER page (startLine with count=2000, the scroll handler's page-down rule: a teleported view within
        // 300 px of its bottom, chat-view.js _maybeSeekLater) — a person pays it after every such landing; counted apart, never as the press's
        return { idx, drawnAfterJump, landed: el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : '', teleported: !!v._teleported,
          atAsks: asks.filter((u) => /[?&]at=1/.test(u) && u.includes('endLine=' + (line + 1))).length, slabAsks: asks.filter((u) => /[?&]startLine=\d+&count=600(&|$)/.test(u)).length,
          laterAsks: asks.filter((u) => /[?&]startLine=\d+&count=2000(&|$)/.test(u)).length };
      } catch (e) { err = String(e && e.message); }
      return { idx, err };
    })()`);
    lnAt = lnHeld ? await pressWith('at', lnHeld) : null;   // run whatever the wait saw: its outcome is the check
    lnPress = await pressWith('window'); lnRed = await pressWith('line');
    await P.ev(`(async () => { const v = ${VIEW(LN.S0)}; if (v._teleported) await v.jumpToBottom(); return !v._teleported; })()`);   // the live window again before the next turn
    const searchPress = (hitLine, own) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const want = ${JSON.stringify(lnRead.id)}, idx = ${lnRead.idx};
      const box = v._chatInput && v._chatInput._textarea; if (box) { box.value = 'half a thought, not sent'; box.dispatchEvent(new Event('input', { bubbles: true })); }
      await v._seekTeleport(2);
      const t = Date.now();
      v._search._serverSearchResults = [{ id: want, index: idx, line: ${hitLine}, lineOwn: ${own}, ts: Date.now(), role: 'assistant', preview: 'REPLY-after-let-go 1' }];
      v._search._searchResultIdx = 0;
      await v._search._jumpToSearchResult(0);
      const asks = window.__fetches.filter((x) => x.at >= t).map((x) => x.url), el = v._searchCardEl(want), btn = v._scrollBtn;
      return { idx, landed: el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : '', teleported: !!v._teleported, said: v._search._landMiss || null,
        atAsks: asks.filter((u) => /[?&]at=1/.test(u) && /[?&]endLine=/.test(u)).length, slabAsks: asks.filter((u) => /[?&]startLine=\d+&count=600(&|$)/.test(u)).length, laterAsks: asks.filter((u) => /[?&]startLine=\d+&count=2000(&|$)/.test(u)).length,   // r12402 (2a): the press's own slab read alone (the newer page apart)
        box: box ? box.value : null, asks: (v._pendingAsks || []).filter((x) => x && x.msgId).map((x) => [x.msgId, String(x.requestId)]), down: !!btn && !btn.classList.contains('hidden') };
    })()`);
    if (lnAsked) {
      lnSearch = await searchPress(lnRead.line, true);
      // the way back to the newest: ↓ (the person's press) — the live window again, the open ask's card drawn and still open, the words kept
      await P.ev(`(${VIEW(LN.S0)}._scrollBtn.click(), true)`);
      lnBack = await waitFor('«ln»\'s way back to the newest', () => P.ev(`(() => { const v = ${VIEW(LN.S0)}; if (v._teleported) return null;
        const m = (v._messages || []).find((x) => x.permission && typeof x.permission === 'object' && !x.permission.resolved), el = m ? v._elements.get(m.id) : null;
        if (!m || !el || !el.isConnected) return null;
        const box = v._chatInput && v._chatInput._textarea;
        return { ask: m.id, drawn: true, box: box ? box.value : null, asks: (v._pendingAsks || []).filter((x) => x && x.msgId).map((x) => [x.msgId, String(x.requestId)]) }; })()`), 30000, 200);
      // (b) on the page: a held hit whose line is NOT its card's (line 3: a neighbour's) — the at read draws no card by id, the index road
      lnMiss = await searchPress(3, true);
      // 主开发 r11739 — THE FOLLOW's SCENES ON THE REAL LANDING, each from the view jumped to the file's top (the reply not drawn), the
      // search's REAL press on the held hit, at most one thing PLANTED in the page (a slow or failing at read, a slow door) and, for a RED,
      // the landing's own guard planted away
      const ROW = "(v._historyStatus && v._historyStatus.isConnected ? (v._historyStatus.dataset.kind || '') + ': ' + String(v._historyStatus.textContent || '') : '')";
      const landWith = ({ hitLine, own, plant = '', during = '', red = '', tg = lnRead }) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const want = ${JSON.stringify(tg.id)}, idx = ${tg.idx};
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), AT = (u) => /[?&]at=1(&|$)/.test(u) && /[?&]endLine=/.test(u);
        await v._seekTeleport(2);
        const g0 = v._gapFetch, a0 = v._askCardLines, ac0 = v._search._actedSince, ri0 = v._search._revealInEl, ji0 = v._search._jumpToIndex;
        const rq0 = Object.prototype.hasOwnProperty.call(v, '_readerActedSince') ? v._readerActedSince : undefined;
        window.__atOut = false; window.__doorOut = false;
        window.__planted = 0; window.__door = []; window.__reveals = []; window.__indexJumps = [];
        v._search._revealInEl = function (el) { window.__reveals.push(el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : null); return ri0.call(this, el); };
        v._search._jumpToIndex = (i) => { window.__indexJumps.push(i); return ji0(i); };
        ${plant}
        ${red}
        const t = Date.now();
        v._search._serverSearchResults = [{ id: want, index: idx, line: ${hitLine}, lineOwn: ${own}, ts: Date.now(), role: 'assistant', preview: 'REPLY-after-let-go 1' }];
        v._search._searchResultIdx = 0;
        const pressed = v._search._jumpToSearchResult(0);
        let row = null; const out = {};
        ${during}
        await pressed;
        await sleep(400);   // a jump the person pressed meanwhile settles
        v._gapFetch = g0; v._askCardLines = a0; v._search._actedSince = ac0; v._search._revealInEl = ri0; v._search._jumpToIndex = ji0;
        if (rq0 === undefined) delete v._readerActedSince; else v._readerActedSince = rq0;
        const fs = window.__fetches.filter((x) => x.at >= t).map((x) => x.url), el = v._searchCardEl(want);
        return { ...out, row, planted: window.__planted, door: window.__door, atAsks: fs.filter((u) => AT(u)).length, doorAsks: fs.filter((u) => u.includes('/api/session-card-lines')).length,
          landed: el && el.dataset ? String(el.dataset.msgId || el.dataset.cardId || '') : '', reveals: window.__reveals, indexJumps: window.__indexJumps, revealed: window.__reveals.some((x) => x === want), teleported: !!v._teleported, pinned: !!v._pinned,
          said: v._search._landMiss || null, status: ${ROW}, win: [v._windowStart, v._windowEnd] };
      })()`);
      // T2 THE REAL DOOR FROM THE REAL PAGE: the at road's target as a held hit with NO own line (a neighbour's anchor, line 3) — ONE POST
      // of the door on the wire, answered its own line; then the at road by that line draws it and the landing is by its id (no index road)
      lnDoor = lnHeld ? await landWith({ tg: lnHeld, hitLine: 3, own: false, plant: 'v._askCardLines = async (ids) => { const r = await a0.call(v, ids); window.__door.push({ ids, r }); return r; };' }) : null;
      // T3 THE TELEPORT's TWO SILENT ENDS for a held read, through the REAL teleport: the read failed; the file moved — the index road
      lnFail = await landWith({ hitLine: lnRead.line, own: true, plant: "v._gapFetch = async (u) => { if (AT(u)) { window.__planted++; return { ok: false, error: 'planted' }; } return g0.call(v, u); };" });
      lnMoved = await landWith({ hitLine: lnRead.line, own: true, plant: "v._gapFetch = async (u) => { if (AT(u)) { window.__planted++; return { ok: true, data: { refused: 'file-moved', file: 'zz-planted-mark', tailStartLine: 0, totalLines: 0 } }; } return g0.call(v, u); };" });
      // M1 THE WAY BACK PRESSED DURING THE AT READ (PLANTED: the read answers 1.2 s late): the view stays at the newest; M2: the jump's own
      // load row shows during the wait. RED: the landing's M1 guard planted away — the index road moves the view to the hit after the person went back
      const SLOW_AT = 'v._gapFetch = async (u) => { if (AT(u)) { window.__planted++; window.__atOut = true; await sleep(1200); window.__atOut = false; } return g0.call(v, u); };';
      const DOWN = `await sleep(700); row = ${ROW}; out.outAtAct = window.__atOut; v._scrollBtn.click();`;
      lnDown = await landWith({ hitLine: lnRead.line, own: true, plant: SLOW_AT, during: DOWN });
      lnDownR = await landWith({ hitLine: lnRead.line, own: true, plant: SLOW_AT, during: DOWN, red: 'v._search._actedSince = () => false;' });
      // M1 A MINIMAP PRESS DURING THE DOOR's WAIT (PLANTED: the door answers 1.2 s late): the view stays where the minimap took it; M2 the row.
      // RED: the landing's M1 guards planted away — after the door, the view goes to the hit after the minimap press
      const SLOW_DOOR = 'v._askCardLines = async (ids) => { window.__planted++; window.__doorOut = true; await sleep(1200); window.__doorOut = false; return a0.call(v, ids); };';
      const MAP = `await sleep(700); row = ${ROW}; out.outAtAct = window.__doorOut; out.k = 5; v._chatMinimap._jumpToIndex(5);`;
      lnMap = await landWith({ hitLine: 3, own: false, plant: SLOW_DOOR, during: MAP });
      lnMapR = await landWith({ hitLine: 3, own: false, plant: SLOW_DOOR, during: MAP, red: 'v._search._actedSince = () => false;' });
      // r11745: THE VIEW REDRAWN UNDER THE AT READ, NO ACT OF THE PERSON (the table's own redraw: a re-attach healed by a full reset; PLANTED:
      // the read answers 2 s late) — the read refused as stale is a read that did not land: THE INDEX ROAD lands the press on its own card.
      // RED: 41218b5ec's silent end (a stale refusal read as an act, planted into the search's question) — the press does nothing
      const SLOWER_AT = 'v._gapFetch = async (u) => { if (AT(u)) { window.__planted++; window.__atOut = true; await sleep(2000); window.__atOut = false; } return g0.call(v, u); };';
      const REDRAW = `await sleep(300); out.outAtAct = window.__atOut; const r0 = v._gapRedraws || 0; v._seqPoisoned = true; v._reattach(); for (let k = 0; k < 15 && (v._gapRedraws || 0) <= r0; k++) await sleep(100); out.redrawn = (v._gapRedraws || 0) > r0;`;
      lnRedraw = await landWith({ hitLine: lnRead.line, own: true, plant: SLOWER_AT, during: REDRAW });
      // r11889 F3: A DRAG OF THE SCROLL BAR DURING THE AT READ counts as the person's act — its press on the list's gutter, as the list's
      // own handler stamps it (PLANTED: _gutterPressAt, the one fact the holds' question reads): nothing drawn, nothing moves. RED: the
      // follow's question (the nav stamps only) planted back — the landing goes on after the drag
      const DRAG = `await sleep(700); out.outAtAct = window.__atOut; v._gutterPressAt = Date.now();`;
      lnDrag = await landWith({ hitLine: lnRead.line, own: true, plant: SLOW_AT, during: DRAG });
      lnDragR = await landWith({ hitLine: lnRead.line, own: true, plant: SLOW_AT, during: DRAG, red: 'v._readerActedSince = (t) => v._navigatedSince(t);' });
      // r11889 F1: THE LOAD ROW's END REMOVES ONLY ITS OWN ROW — two presses in quick succession (the hits stepped through, as Enter does):
      // A on the at road (PLANTED: its read 1.5 s late), B on the ask road (PLANTED: the door a GATE the suite opens itself, 主开发 r12402
      // (2b): a fixed 3 s sleep raced A's real read on a slow runner); read after A's read is back and while B's door is still out (it
      // is, by construction): B's row is on screen. Then the gate opens and B's END is waited on by its fact (its own jump's promise),
      // bounded. RED: today's shared closer (any load's end hid any loading row) planted back
      const rowsWith = (red) => P.ev(`(async () => { const v = ${VIEW(LN.S0)}; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), AT = (u) => /[?&]at=1(&|$)/.test(u) && /[?&]endLine=/.test(u);
        await v._seekTeleport(2);
        const g0 = v._gapFetch, a0 = v._askCardLines, b0 = Object.prototype.hasOwnProperty.call(v, '_beginHistoryLoad') ? v._beginHistoryLoad : undefined;
        window.__atOut = false; window.__doorOut = false;
        v._gapFetch = async (u) => { if (AT(u) && !window.__atSeen) { window.__atSeen = true; window.__atOut = true; await sleep(1500); window.__atOut = false; } return g0.call(v, u); };
        let openDoor = null; const doorGate = new Promise((r) => { openDoor = r; });
        v._askCardLines = async (ids) => { window.__doorOut = true; await doorGate; window.__doorOut = false; return a0.call(v, ids); };
        const j0 = v._search._jumpToSearchResult, jumps = [];   // each press's own jump, kept: B's end is its promise
        v._search._jumpToSearchResult = function (i) { const p = j0.call(this, i); jumps.push(p); return p; };
        window.__atSeen = false;
        if (${red ? 'true' : 'false'}) v._beginHistoryLoad = (text) => { const timer = setTimeout(() => v._showHistoryStatus(text, { spinner: true, kind: 'loading' }), 350); return () => { clearTimeout(timer); if (v._historyStatus && v._historyStatus.dataset.kind === 'loading') v._hideHistoryStatus(); }; };
        v._search._serverSearchResults = [
          { id: ${JSON.stringify(lnRead.id)}, index: ${lnRead.idx}, line: ${lnRead.line}, lineOwn: true, ts: Date.now(), role: 'assistant', preview: 'REPLY-after-let-go 1' },
          { id: ${JSON.stringify(lnRead.id)}, index: ${lnRead.idx}, line: 3, lineOwn: false, ts: Date.now(), role: 'assistant', preview: 'REPLY-after-let-go 1' }];
        v._search._searchResultIdx = 0;
        const a = v._search._jumpToSearchResult(0);   // A: the at road, its read slow
        await sleep(100); v._search._searchNav(1);      // B: the ask road, its door held shut by the gate
        await a;   // A ends (its read back, refused: B's press came after A's)
        await sleep(450);   // A's end settles (its row's own end) — B's door is still out whatever the machine's speed: the gate is shut
        const out = { atOutAtRead: window.__atOut, doorOutAtRead: window.__doorOut, row: ${ROW} };
        openDoor();   // B's door answers now
        const bJump = jumps[1] || null;
        out.bEnded = bJump ? await Promise.race([bJump.then(() => true, () => true), sleep(20000).then(() => false)]) : false;   // B's end by its fact, bounded
        v._gapFetch = g0; v._askCardLines = a0; v._search._jumpToSearchResult = j0; if (b0 === undefined) delete v._beginHistoryLoad; else v._beginHistoryLoad = b0;
        out.rowAfter = ${ROW};
        return out;
      })()`);
      lnRows = await rowsWith(false);
      lnRowsR = await rowsWith(true);
      lnRedrawR = await landWith({ hitLine: lnRead.line, own: true, plant: SLOWER_AT, during: REDRAW, red: 'v._search._actedSince = (t) => v._lastTeleportRefused === true || ac0(t);' });
    }
  }
  const LNL = RECS.ln.length;
  check(`L (E7 step three): a real turn's reply card LEARNED ITS FILE LINE at the turn's end — ${lnRead ? `${lnRead.id.split(':').slice(1).join(':')} at line ${lnRead.line}, its element data-line ${lnRead.el}` : 'NOTHING learned'} (the file held ${LNL} lines before it)`,
    !!lnRead && lnRead.line === LNL && lnRead.el === String(LNL), lnRead);
  const HELDRE = new RegExp(`:m:msg_ln_${RECS.ln.length}$`);
  check(`L (E7 step four unit C, 主开发 r11663 — the scene's RED made green): from the view jumped to the file's top, the press on a held card BY ITS OWN LINE (line ${lnHeld ? lnHeld.line : '?'}) takes the at road's read (${lnAt && lnAt.atAsks} ask at=1&endLine=${lnHeld ? lnHeld.line + 1 : '?'}, ${lnAt && lnAt.slabAsks} slab reads; the range ${lnWarm ? `${lnWarm.from}–${lnWarm.to}, ${lnWarm.n} cards` : 'not drawn'}) and lands on ITS OWN card by id — landed on ${lnAt && lnAt.landed}`,
    !!lnHeld && !!lnAt && lnAt.drawnAfterJump === false && lnAt.atAsks === 1 && lnAt.slabAsks === 0 && HELDRE.test(lnAt.landed || '') && lnAt.teleported === true, { lnHeld, lnAt, lnWarm });
  check(`L: the window's road (the index road — the at road's fallback) lands on ITS OWN card by id too — index ${lnPress && lnPress.idx}, landed on ${lnPress && lnPress.landed}`,
    !!lnPress && lnPress.drawnAfterJump === false && lnPress.idx != null && /:m:msg_reply_1$/.test(lnPress.landed || '') && lnPress.teleported === false, lnPress);
  check(`L — RED CONTROL (the slab read by line for a held card, the dropped commit's): the same press lands on ANOTHER card (${lnRed && lnRed.landed}) — a slab read never draws a line the hub holds`,
    !!lnRed && !!lnRed.landed && !/:m:msg_reply_1$/.test(lnRed.landed), lnRed);
  const askSame = (x) => !!x && !!lnAsked && JSON.stringify(x.asks) === JSON.stringify(lnAsked);
  check(`L (c, r11663): the REAL search press on the held hit by its own line — the at road (${lnSearch && lnSearch.atAsks} at read, ${lnSearch && lnSearch.slabAsks} slab), on its own card (${lnSearch && lnSearch.landed}), nothing said (${lnSearch && lnSearch.said}); the composer's words kept («${lnSearch && lnSearch.box}»), the open ask kept (${lnAsked ? lnAsked.length : 0}), the way back (↓) shown`,
    !!lnSearch && lnSearch.atAsks === 1 && lnSearch.slabAsks === 0 && /:m:msg_reply_1$/.test(lnSearch.landed || '') && lnSearch.said === null && lnSearch.box === 'half a thought, not sent' && askSame(lnSearch) && lnSearch.down === true, { lnSearch, lnAsked });
  check(`L (c): ↓ — back to the newest: the live window, the open ask's card drawn and still open (${lnBack && lnBack.ask ? lnBack.ask.split(':').slice(1).join(':') : 'none'}), the words still in the box («${lnBack && lnBack.box}»)`,
    !!lnBack && lnBack.drawn === true && lnBack.box === 'half a thought, not sent' && askSame(lnBack), lnBack);
  const REPLY = /:m:msg_reply_1$/, JUMPING = /^loading: Jumping to that point in the conversation/;
  check(`L (T2, r11739): THE REAL DOOR FROM THE REAL PAGE — a held hit with no own line: ${lnDoor && lnDoor.doorAsks} POST of the door on the wire, answered ${lnDoor && lnDoor.door && lnDoor.door[0] ? JSON.stringify(Object.values(lnDoor.door[0].r || {}).map((l) => l.line)) : 'nothing'}, then ${lnDoor && lnDoor.atAsks} at read drawing it and the landing by its id (${lnDoor && lnDoor.landed}; index jumps ${lnDoor && JSON.stringify(lnDoor.indexJumps)}), nothing said`,
    !!lnHeld && !!lnDoor && lnDoor.doorAsks === 1 && lnDoor.door.length === 1 && lnDoor.door[0].ids[0] === lnHeld.id && !!lnDoor.door[0].r && lnDoor.door[0].r[lnHeld.id] && lnDoor.door[0].r[lnHeld.id].line === lnHeld.line && lnDoor.atAsks === 1 && lnDoor.revealed === true && lnDoor.indexJumps.length === 0 && lnDoor.teleported === true && HELDRE.test(lnDoor.landed || '') && lnDoor.said === null, lnDoor);
  check(`L (T3, r11739): the held read FAILED in the real teleport (${lnFail && lnFail.planted} planted) — the index road lands on its own card (${lnFail && lnFail.landed}), nothing said (${lnFail && lnFail.said}), no row («${lnFail && lnFail.status}»)`,
    !!lnFail && lnFail.planted === 1 && lnFail.revealed === true && REPLY.test(lnFail.landed || '') && lnFail.teleported === false && lnFail.said === null && !/Couldn't jump there/.test(lnFail.status || ''), lnFail);
  check(`L (T3): the held read refused for a MOVED file in the real teleport (${lnMoved && lnMoved.planted} planted) — the index road lands on its own card (${lnMoved && lnMoved.landed}), nothing said, no row («${lnMoved && lnMoved.status}»)`,
    !!lnMoved && lnMoved.planted === 1 && lnMoved.revealed === true && REPLY.test(lnMoved.landed || '') && lnMoved.teleported === false && lnMoved.said === null && !/Couldn't jump there|moved/.test(lnMoved.status || ''), lnMoved);
  check(`L (M1 + M2, r11739): the way back pressed DURING the held at read — the view stays at the newest (teleported ${lnDown && lnDown.teleported}, pinned ${lnDown && lnDown.pinned}), the hit not revealed (${lnDown && lnDown.revealed}), nothing said; during the wait the jump's own load row («${lnDown && lnDown.row}»)`,
    !!lnDown && lnDown.planted === 1 && lnDown.outAtAct === true && lnDown.teleported === false && lnDown.pinned === true && lnDown.reveals.length === 0 && lnDown.indexJumps.length === 0 && lnDown.said === null && JUMPING.test(lnDown.row || ''), lnDown);
  check(`L — RED CONTROL (M1's guards planted away): the same way back during the read, and the landing moves the view to the hit after it (revealed ${lnDownR && lnDownR.revealed}, pinned ${lnDownR && lnDownR.pinned})`,
    !!lnDownR && lnDownR.planted === 1 && lnDownR.outAtAct === true && lnDownR.revealed === true, lnDownR);
  check(`L (M1 + M2, r11739): a minimap press DURING the door's wait — the view stays where the minimap took it (index ${lnMap && lnMap.k} in ${lnMap ? JSON.stringify(lnMap.win) : '?'}), ${lnMap && lnMap.atAsks} at read, the hit not revealed; the jump's own load row during the wait («${lnMap && lnMap.row}»)`,
    !!lnMap && lnMap.planted === 1 && lnMap.outAtAct === true && lnMap.atAsks === 0 && lnMap.reveals.length === 0 && lnMap.indexJumps.length === 0 && lnMap.teleported === false && lnMap.win[0] <= lnMap.k && lnMap.k < lnMap.win[1] && JUMPING.test(lnMap.row || ''), lnMap);
  check(`L — RED CONTROL (M1's guards planted away): after the door the landing takes the view to the hit after the minimap press (${lnMapR && lnMapR.atAsks} at read, revealed ${lnMapR && lnMapR.revealed})`,
    !!lnMapR && lnMapR.planted === 1 && lnMapR.outAtAct === true && lnMapR.atAsks === 1 && lnMapR.revealed === true, lnMapR);
  check(`L (r11745): the view REDRAWN under the held at read with no act of the person (redrawn ${lnRedraw && lnRedraw.redrawn}) — the read refused as stale did not land, so THE INDEX ROAD lands the press on its own card (${lnRedraw && lnRedraw.landed}, revealed ${lnRedraw && lnRedraw.revealed}), nothing said`,
    !!lnRedraw && lnRedraw.redrawn === true && lnRedraw.outAtAct === true && lnRedraw.planted === 1 && lnRedraw.revealed === true && REPLY.test(lnRedraw.landed || '') && lnRedraw.said === null, lnRedraw);
  check(`L — RED CONTROL (41218b5ec's silent end: a stale refusal ending the landing): the same redraw, and the press does nothing (revealed ${lnRedrawR && lnRedrawR.revealed})`,
    !!lnRedrawR && lnRedrawR.redrawn === true && lnRedrawR.outAtAct === true && lnRedrawR.planted === 1 && lnRedrawR.indexJumps.length === 0 && lnRedrawR.reveals.length === 0, lnRedrawR);
  check(`L (F3, r11889): a drag of the scroll bar DURING the held at read (the read still out: ${lnDrag && lnDrag.outAtAct}) — the person's act: nothing drawn, nothing moves (${lnDrag ? lnDrag.reveals.length : '?'} reveals, ${lnDrag ? lnDrag.indexJumps.length : '?'} index jumps), nothing said`,
    !!lnDrag && lnDrag.planted === 1 && lnDrag.outAtAct === true && lnDrag.reveals.length === 0 && lnDrag.indexJumps.length === 0 && lnDrag.said === null, lnDrag);
  check(`L — RED CONTROL (the follow's question, nav stamps only, planted back): the same drag, and the landing goes on (revealed ${lnDragR && lnDragR.revealed})`,
    !!lnDragR && lnDragR.planted === 1 && lnDragR.outAtAct === true && lnDragR.revealed === true, lnDragR);
  check(`L (F1, r11889): two presses in quick succession — A on the at road (its read back: still out ${lnRows && lnRows.atOutAtRead}), B on the ask road (its door still out: ${lnRows && lnRows.doorOutAtRead}): B's row stays through A's end («${lnRows && lnRows.row}»), and goes when B ends («${lnRows && lnRows.rowAfter}»)`,
    !!lnRows && lnRows.atOutAtRead === false && lnRows.doorOutAtRead === true && JUMPING.test(lnRows.row || '') && lnRows.bEnded === true && !JUMPING.test(lnRows.rowAfter || ''), lnRows);   // r12402 (2b): B's end read by its fact
  check(`L — RED CONTROL (today's shared closer planted back): A's end takes B's row down while B's door is still out (${lnRowsR && lnRowsR.doorOutAtRead}): «${lnRowsR && lnRowsR.row}»`,
    !!lnRowsR && lnRowsR.atOutAtRead === false && lnRowsR.doorOutAtRead === true && !JUMPING.test(lnRowsR.row || ''), lnRowsR);
  check(`L (b, r11663): a held hit whose line is not its card's — the at read drew no card by id (${lnMiss && lnMiss.atAsks} at read), THE INDEX ROAD lands on its own card (${lnMiss && lnMiss.landed}, the live window: ${lnMiss ? !lnMiss.teleported : '?'}), nothing said (${lnMiss && lnMiss.said})`,
    !!lnMiss && lnMiss.atAsks === 1 && /:m:msg_reply_1$/.test(lnMiss.landed || '') && lnMiss.teleported === false && lnMiss.said === null, lnMiss);

  await closeOpened();   // L, after its last check
  // ── F: the ONE rollback — history.rangeCards OFF: the attach says no road, the older page is an index ask (the witness's CONTROL) ──
  const off = await P.ev(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'history.rangeCards': false }) }).then((r) => r.ok)`);
  const F = await open('f');
  // r14596 (3): F says NOT FORMED by its TRUE cause — a conversation that did not come up (no session id), or an attach answer that did
  // not come — and the rest of F is never walked into a throw on what did not form
  if (!F.S0) check('F NOT FORMED — the conversation did not come up (no session id from its resume road): the control cannot judge without it', false);
  else if (!F.ans) check(`F NOT FORMED — its attach answer did not come in 30 s (${attachMiss.f ? (attachMiss.f.notListened ? 'not listened for again' : attachMiss.f.late ? `late, at ${attachMiss.f.ms} ms` : 'never in the second listen') : 'no second listen'}): the control cannot judge historyAt without it`, false, attachMiss.f || null);
  else {
    const tF = await P.ev('Date.now()');
    const ptF = await listPoint(F.S0);
    for (let n = 0; n < 6; n++) await P.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: ptF.x, y: ptF.y, deltaX: 0, deltaY: -1200 });
    const fIndex = await waitFor('F\'s older page', async () => { const u = await asksOf(tF); return (u || []).find((x) => x.includes('/api/session-messages') && /[?&]offset=/.test(x)) || null; }, 30000, 200);
    const fRoad = ((await asksOf(tF)) || []).filter((u) => /[?&]at=1/.test(u));
    check(`F (the rollback, r9141 (4)): with history.rangeCards OFF (set: ${off}) the attach answer says historyAt ${F.ans && F.ans.historyAt} and the older page is an INDEX ask — the CONTROL: the wire's witness sees one when one is made`, off === true && !!F.ans && F.ans.historyAt === false && !!fIndex && fRoad.length === 0, { fIndex, fRoad });
  }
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
