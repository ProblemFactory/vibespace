#!/usr/bin/env node
// test-window-fill — B-47aa U1: THE PERSON TYPES INTO A SHARED APP WINDOW FROM THE VAULT, BY THEIR OWN PRESSES (主开发 r6158 /
// r6159, the cure round r6256). FAST, in-process. Stand-ins only: made-up values, a stand-in xdotool that records its argument
// list and its stdin, a stand-in release helper, a stand-in keeper's window record and display server — no display, no real
// vault, no site.
//   ① THE ROWS (src/window-fill.js): an entry row names an entry and a field, never a value (no hidden or direction-changing
//      character either); a plain row is the agent's own words, typed as written; the person's view carries no secret; the
//      first press opens the fill before its typing; only a display the app owns, on this machine; a value with a control
//      character is refused; the ONE sentence says how many rows, never which
//   ② THE STDIN ROAD (src/window-targets.js injectTypeStdin, r6159 (A)): the value reaches xdotool on ITS STDIN — never its
//      argument list; a killed typing's release names the MODIFIERS only in an argument list, and its ANSWER carries nothing
//      derived from the value (RED: the agent's injectType carries the text in argv; the release's argv fallback without
//      argvModsOnly names the value's keys; the taken killed answer differs with the value's length)
//   ③ THE USE LAW AND THE LEAK CENSUS (src/server/window-fill-engine.js, r6158 (1)/(3)): the agent gets a purpose and one
//      sentence; no value, no length, not which row — in the journal, a broadcast, the For-you item, the sentence, the
//      status answer, a use's purpose or the person's view of a secret (RED: a copy that journals the typed value)
//   ④ ONE TYPING A PRESS (r6159 (D)), the press verdict (r6256 (1)), two presses at once, the locked vault, the refusals by
//      name (r6256 M3/M4/M5), the asker's end and the card cleared (r6256 (4)), the agent's withdraw only before the first press
//   ⑤ THE SPAN (src/server/window-targets-engine.js, r6159 (C), r6256 M1/(2)/(3)/(5)): from the first press to the end every
//      agent verb on that window answers window_paused (attach, detach, watch, size, mode and stop too), with no time; an end
//      during the held first typing waits for it to settle, then lifts the pause; the agent's cancelled injection settles
//      before the person's typing starts (RED: the release's detach; the taken end; an end that does not wait; a start that
//      does not wait)
//   ⑥ THE DOORS: the person's panel routes refuse every bearer and a request that is no press; the agent's fill-ask answers a purpose
//   ⑦ THE WIRING (src/server/window-live-wiring.js, r6256 M6 (a)): the fill's two end roads through the wiring itself — the
//      LAST live view closed (a real socket through its desktop stream), the window gone (the keeper's viewers signal)
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const DIR = scratchDir('window-fill');
const MUT = mutantCopies('window-fill', REPO);
const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const F = require('../src/window-fill.js');
const WT = require('../src/window-targets.js');
const FE = require('../src/server/window-fill-engine.js');
const BL = require('../src/browser-login.js');
const WO = require('../src/write-origin.js');
const FE_SRC = SRC('src/server/window-fill-engine.js');

// made-up values: a secret word of 37 characters (its LENGTH is a marker too), a licence, a code, a plain row's value
const SECRET = 'Qz7' + 'mXwV2pL9'.repeat(4) + 'kT';           // 37 characters
const LICENCE = 'LIC-' + 'A1B2C3D4'.repeat(3) + 'Z9';            // 30 characters
const CODE = '493817';
const PLAIN = 'imap.example.test';
const USER = 'me@example.test';
const ACCOUNT = 'Me@Example.test';                               // the VAULT's own spelling (the entry's name holds it lowercased)
const TABBED = 'ab' + '\t' + 'cd' + '\n' + 'ef';                 // a stored value with a tab and a line break
const ORIGIN = 'https://mail.example.test';
const LOGIN = `web-login:${ORIGIN}#${USER}`;
const carriesValue = (s) => [SECRET, LICENCE, CODE].some((v) => String(s).includes(v));
const carriesLength = (s) => /(^|[^0-9])(37|30)([^0-9]|$)/.test(String(s));
const QUIET = { log() { }, warn() { }, error() { } };

// THE PERSON's PRESS — judged at the person's door (write-origin ownerPageWhy: no bearer, the strict page verdict — ⑥ reads it
// over the real routes); the engine takes that door's word, `byPress: true` (r6256 (1): no press is minted — test-spend-paths §2b)
const PAGE = { headers: { 'sec-fetch-site': 'same-origin' } };
// r6462: every post names the fill its panel showed — the one open on the window (or, once none is, the rig's first purpose)
const press = (e, h, row) => e.typeRow(h, row, { byPress: true, fill: (e.openOn(h) || {}).purpose || 'wf-abcdef01' });
const flush = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** wait for a judged fact (a ceiling names a miss — never a sleep standing in for the fact) */
const until = async (pred, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!pred(); };
/** a PLACED hold: nothing passes it until the leg opens it */
const held = () => { let open = null; const p = new Promise((r) => { open = r; }); return { p, open }; };

// the stand-in typer (xdotool): its argument list and its stdin, each run's own file; `hold` keeps it running, `kept` a release (keyup)
const XD = path.join(DIR, 'xdo');
fs.mkdirSync(XD, { recursive: true });
const SCRIPT = path.join(DIR, 'xdotool');
fs.writeFileSync(SCRIPT, `#!/bin/sh\nprintf '%s\\n' "$@" > "${XD}/argv.$$"\ncase " $* " in *" keyup "*) while [ -f "${XD}/kept" ]; do sleep 0.02; done; exit 0;; esac\ncase " $* " in *" --file - "*) cat > "${XD}/stdin.$$";; esac\n[ -f "${XD}/hold" ] && exec sleep 30\nexit 0\n`, { mode: 0o755 });
const read = (kind) => fs.readdirSync(XD).filter((f) => f.startsWith(kind + '.')).map((f) => fs.readFileSync(path.join(XD, f), 'utf8'));
const clear = () => { for (const f of fs.readdirSync(XD)) fs.rmSync(path.join(XD, f), { force: true }); };
const xenv = { PATH: process.env.PATH || '/usr/bin:/bin' };

console.log('① THE ROWS — an entry and a field, never a value; the person\'s view carries no secret; one sentence, never which');
{
  const a = F.rowOf(`${LOGIN}/account`), s = F.rowOf(`${LOGIN}/secret`), c = F.rowOf(`${LOGIN}/code`), t = F.rowOf('totp:mailcode/code'), x = F.rowOf('secret:lic/value');
  ok(a.ok && a.row.shown === USER && !a.row.secret && s.ok && s.row.secret && s.row.shown === null && c.ok && c.row.secret && t.ok && t.row.kind === 'code' && x.ok && x.row.kind === 'secret' && x.row.secret,
    'each entry row names its entry and field: the account name SHOWN before the press as the entry\'s own name (the press types the vault\'s), every secret as dots (no shown value)', { a, s, c, t, x });
  const p = F.rowOf({ plain: { label: 'Server', value: PLAIN } });
  ok(p.ok && p.row.kind === 'plain' && p.row.shown === PLAIN && p.row.value === PLAIN && !p.row.secret, 'a plain row is the agent\'s own words — shown whole, typed as written, never secret', p);
  const bad = [`${LOGIN}/secret=${SECRET}`, `${LOGIN}`, 'ssh-key:x/value', `web-login:${ORIGIN}#${USER}/password`, 'totp:x/value'].map((r) => F.rowOf(r));
  ok(bad.every((r) => !r.ok && r.code === 'fill_ask_row'), 'an entry row that carries a value, names no field, an unknown kind or a field its entry does not keep is REFUSED fill_ask_row', bad.map((r) => r.why));
  const hid = [`web-login:${ORIGIN}#me‮@example.test/account`, 'secret:li​c/value', 'totp:ma⁦il/code'].map((r) => F.rowOf(r));
  ok(hid.every((r) => !r.ok && r.code === 'fill_ask_row' && /hidden or direction-changing/.test(r.why)), 'r6256 M5: a row spec holding a hidden or direction-changing character is refused by name', hid.map((r) => r.why));
  const pb = [{ label: 'S', value: 'a\nb' }, { label: 'S', value: 'a‮b' }, { label: '', value: 'x' }, { label: 'S', value: '' }].map((v) => F.rowOf({ plain: v }));
  ok(pb.every((r) => !r.ok && r.code === 'fill_ask_row'), 'a plain value with a line break or a hidden / reordering character, no label or no value is refused — it is typed as written', pb.map((r) => r.why));
  const many = F.askRecord({ id: 'wf-00000001', handle: 'da-one', specs: Array.from({ length: F.LIMITS.rows + 1 }, () => `${LOGIN}/account`) });
  const none = F.askRecord({ id: 'wf-00000001', handle: 'da-one' });
  ok(!many.ok && many.code === 'fill_ask_row' && !none.ok && none.code === 'fill_ask_empty', `at most ${F.LIMITS.rows} rows; none at all is fill_ask_empty`, { many, none });
  const rec = F.askRecord({ id: 'wf-00000002', handle: 'da-one', label: 'Sign in — ExampleMail', specs: [`${LOGIN}/account`, `${LOGIN}/secret`], plains: [{ label: 'Server', value: PLAIN }], why: 'sign in' }).rec;
  const planted = { ...rec, rows: rec.rows.map((r) => (r.secret ? { ...r, shown: SECRET } : r)) };   // a secret row that somehow held a value
  const pv = JSON.stringify(F.personView(planted));
  ok(!carriesValue(pv) && pv.includes(USER) && pv.includes(PLAIN), 'the person\'s view: a secret row\'s value is NEVER drawn (even one planted on the record) — the account and the plain row are', pv.slice(0, 200));
  const opened = F.openRecord(rec, { at: 7 });
  ok(rec.state === 'asked' && opened.state === 'open' && opened.openedAt === 7 && F.afterPress(rec, 'r1', { ok: true }).state === 'asked',
    'r6256 M1: the person\'s FIRST press opens the fill BEFORE its typing runs (openRecord) — a press\'s outcome never moves the state', { rec: rec.state, opened: opened.state });
  let r2 = F.afterPress(opened, 'r1', { ok: true }); r2 = F.afterPress(r2, 'r2', { ok: false, partial: true }); r2 = F.afterPress(r2, 'r3', { ok: false, code: 'vault_locked' });
  ok(r2.state === 'open' && r2.rows[0].state === 'typed' && r2.rows[1].state === 'unknown' && r2.rows[1].why === 'not_known' && r2.rows[2].state === 'failed' && r2.rows[2].why === 'vault_locked',
    'a press typed ⇒ typed; part-way or unknown ⇒ «not known whether it was typed»; refused before typing ⇒ failed with its code', r2.rows.map((r) => r.state));
  const acc = F.afterPress(opened, 'r1', { ok: true }, { shown: ACCOUNT }), sec = F.afterPress(opened, 'r2', { ok: true }, { shown: SECRET });
  ok(acc.rows[0].shown === ACCOUNT && sec.rows[1].shown === null && !carriesValue(JSON.stringify(F.personView(sec))),
    'r6256 M2/M5: after the press the account row shows the name the VAULT typed (what is typed is shown whole); a secret row never takes a shown value', { acc: acc.rows[0].shown, sec: sec.rows[1].shown });
  const dv = [F.displayVerdict('da-s', { ownsDisplay: false, remote: null }), F.displayVerdict('da-r', { ownsDisplay: true, remote: 'rdp-loopback' }), F.displayVerdict('da-w', { ownsDisplay: false, remote: 'agent-webrtc' }), F.displayVerdict('da-o', { ownsDisplay: true, remote: null })];
  ok(!!dv[0] && dv[0].code === 'fill_ask_shared_desktop' && /type it there themselves/.test(dv[0].why) && !!dv[1] && dv[1].code === 'fill_ask_remote' && /paired machine/.test(dv[1].why) && !!dv[2] && dv[2].code === 'fill_ask_remote' && dv[3] === null,
    'r6256 M3: only THAT window — a display the app does not own (the shared Desktop) and a paired machine\'s app shown as a local window (RemoteApp) are refused by name with a recipe', dv.map((d) => d && d.code));
  const vv = ['ab\tcd', 'ab\ncd', 'ab\rcd', 'ab\u001bcd', 'ab\u0085cd', 'ab\u007fcd'].map((v) => F.valueVerdict(v));
  ok(vv.every((v) => !v.ok && v.code === 'value_has_control' && !/[0-9]/.test(v.why)) && F.valueVerdict(SECRET).ok && F.valueVerdict('Ünïcödé — ok').ok,
    'r6256 M4: a value holding a tab, a line break or any control character (C0, DEL, C1) is refused by name — its words name no length; an ordinary value passes', vv.map((v) => v.code));
  const sent = F.sentenceOf(F.endRecord(r2, 'done'));
  ok(/^the user typed 1 row in «Sign in — ExampleMail» by their own presses; for 1 row it is not known whether it was typed \(purpose wf-00000002; pressed Done\)/.test(sent) && !/account|secret|Server|imap|me@/.test(sent),
    `the ONE sentence: how many rows, never which (no field, no entry, no value): «${sent}»`);
}

console.log('② THE STDIN ROAD — the value on xdotool\'s stdin, never its argument list; a killed typing releases the modifiers only by name and answers nothing of the value');
{
  const a = await WT.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text: SECRET });
  const argv = read('argv'), stdin = read('stdin');
  ok(a.ok && argv.length === 1 && !argv[0].includes(SECRET) && /--file\n-\n/.test(argv[0]) && stdin.length === 1 && stdin[0] === SECRET && !carriesLength(JSON.stringify(a)),
    'the value reaches the typer on ITS STDIN (`type --file -`) — its argument list holds no value, the answer no length', { a, argv });
  clear();
  const rel = await WT.injectType({ bins: { xdotool: SCRIPT }, xenv, text: SECRET });
  ok(rel.ok && read('argv').some((x) => x.includes(SECRET)), 'RED CONTROL: the agent\'s own `type` road (injectType) puts its text in the argument list — the census above reads argv', read('argv').map((x) => x.split('\n').slice(-2)));
  clear();
  // a typing that never ends by itself (the stand-in holds), ended by its bound: the release pass, with no python, falls to xdotool keyup
  fs.writeFileSync(path.join(XD, 'hold'), '');
  const k = await WT.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text: SECRET, timeout: 150, python: path.join(DIR, 'no-such-python') });
  fs.rmSync(path.join(XD, 'hold'), { force: true });
  const ups = read('argv').filter((x) => /^keyup$/m.test(x));
  const valueKeys = [...new Set([...SECRET].map((ch) => 'U' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')))];
  ok(!k.ok && k.partial === true && ups.length >= 1 && ups.every((u) => !valueKeys.some((v) => u.includes(v)) && /Shift_L/.test(u)),
    'a typing killed at its bound answers «partial» (not known) and its release names the MODIFIERS only in an argument list — never a key of the value', { code: k.code, ups });
  clear();
  const WTm = MUT.load('src/window-targets.js', anchored(SRC('src/window-targets.js'), "keysyms: keysymsOfText(s, { replace: false }), python, argvModsOnly: true });", "keysyms: keysymsOfText(s, { replace: false }), python, argvModsOnly: false });", 'test-window-fill ② release keys by name'), 'release-keys');
  fs.writeFileSync(path.join(XD, 'hold'), '');
  await WTm.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text: SECRET, timeout: 150, python: path.join(DIR, 'no-such-python') });
  fs.rmSync(path.join(XD, 'hold'), { force: true });
  const ups2 = read('argv').filter((x) => /^keyup$/m.test(x));
  ok(ups2.length >= 1 && ups2.some((u) => valueKeys.some((v) => u.includes(v))), 'RED CONTROL: without argvModsOnly the release\'s argv fallback names the value\'s own keys', ups2.map((x) => x.split('\n').length));
  clear();
  // ONE RELEASE A KILLED TYPING: without python the pass falls to xdotool, and once — the program that cannot be started says «error» and «close», and each asked for a pass of its own; the second was
  // waited for by nobody, so it let go of Shift in whatever was typed next. The first release is KEPT until the second has come: where it had ended before the child's «close» was heard, no second was asked for, and the copy
  // was green at a load of 57 (48bfba867, 2026-12-29). The second one comes at once or never: 300 ms are given to it here, and as long as it takes in the copy
  const releases = async (WTX, ms) => {
    clear(); for (const f of ['hold', 'kept']) fs.writeFileSync(path.join(XD, f), ''); const keyups = () => read('argv').filter((x) => /^keyup$/m.test(x)).length; let answered = false;
    const typing = WTX.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text: SECRET, timeout: 150, python: path.join(DIR, 'no-such-python') }).then(() => { answered = true; });
    await until(() => keyups() >= 1); const early = answered; await until(() => keyups() >= 2, ms);
    for (const f of ['hold', 'kept']) fs.rmSync(path.join(XD, f), { force: true }); await typing; return early ? 'answered before its release was over' : keyups();
  };
  const once = await releases(WT, 300), twice = await releases(MUT.load('src/window-targets.js', anchored(SRC('src/window-targets.js'), 'const fall = (why) => { if (fell) return; fell = true;', 'const fall = (why) => { fell = true;', 'test-window-fill ② a release at each word of the child'), 'release-twice'), 8000);
  ok(once === 1 && twice === 2, 'a killed typing on a machine without python lets go of its modifiers ONCE, and that is over before the answer; RED (one at each word of the child that could not be started): twice', { once, twice });
  clear();
  // r6256 (3): THE KILLED ANSWER — a typing cancelled while it runs (the person's end), its release pass through a stand-in helper
  // that answers as the XTEST one does (how many keys it released: the value's own distinct keys)
  const PY = path.join(DIR, 'release-helper');
  // (a sh script: it reads the keysyms the release hands it on stdin — {"keysyms":[…],"buttons":[]} — and answers their count; asked as
  // the keyboard helper it ends at once: a machine that cannot prepare keys, the same for both values)
  fs.writeFileSync(PY, `#!/bin/sh\ncase "$1" in *window-typist-helper.py) exit 0 ;; esac\nn=$(tr -d '\\n' | sed -n 's/.*"keysyms":\\[\\([^]]*\\)\\].*/\\1/p' | tr ',' '\\n' | grep -c '"')\nprintf '{"ok":true,"keycodes":%s,"buttons":[]}\\n' "$n"\n`, { mode: 0o755 });
  // `late` = a line of a release that a typing before this one had asked for, come only now (PLACED); `any` = the leg as it stood: whatever line comes first is taken for the typer's
  const killedAnswer = async (WTX, text, { late = false, any = false } = {}) => {
    clear(); fs.writeFileSync(path.join(XD, 'hold'), ''); if (late) fs.writeFileSync(path.join(XD, 'argv.late'), 'keyup\nShift_L\n');
    const ac = new AbortController();
    const run = WTX.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text, python: PY, signal: ac.signal });
    const started = await until(() => read('argv').some((x) => any || /^type$/m.test(x)));   // the TYPER is running (its own argument list written, no release's)
    ac.abort('the person ended the fill');
    const out = await run;
    fs.rmSync(path.join(XD, 'hold'), { force: true });
    return { started, out };
  };
  const LONG = 'Lk' + 'Zq3Wv8Rt'.repeat(30);   // 242 characters, more distinct keys than the short one
  const kS = await killedAnswer(WT, 'ab'), kL = await killedAnswer(WT, LONG);
  ok(kS.started && kL.started && !kS.out.ok && kS.out.partial === true && kS.out.cancelled === true && JSON.stringify(kS.out) === JSON.stringify(kL.out) && !('released' in kS.out),
    'r6256 (3): a KILLED typing answers the SAME words whatever the value — no bound, no release count, nothing derived from its length (2 and 242 characters: one answer)', { short: kS, long: kL });
  // 主开发 r19278 (the release's hosted run, node 24): THE TWO ANSWERS DIFFERED BY A WORD ABOUT THE MACHINE. A cancel that comes before the machine's helper has answered cannot know that the machine
  // prepares no keys (`unprepared`); the leg cancelled the short one that early, for it took the first line in the folder for the typer's, and a release of the typing before it can write there late
  const lateIs = await killedAnswer(WT, 'ab', { late: true }), lateWas = await killedAnswer(WT, 'ab', { late: true, any: true });
  ok(lateIs.started && JSON.stringify(lateIs.out) === JSON.stringify(kL.out), 'r19278: a release\'s line that comes late is not taken for the typer\'s: the answer is the same one', { lateIs, long: kL });
  const { unprepared: word, ...rest } = kL.out;
  ok(word === true && !('unprepared' in lateWas.out) && JSON.stringify(lateWas.out) === JSON.stringify(rest), 'RED FORMED AT WILL (the leg as it stood, that line placed): cancelled before the helper answered, the short one\'s answer lacks the machine\'s word, and that word alone', { lateWas, long: kL });
  const takenKill = anchored(anchored(SRC('src/window-targets.js'),
    "    await afterKill(r, { what: 'typing a value',", "    const k = await afterKill(r, { what: 'typing a value',", 'test-window-fill ② the taken killed answer (1)'),
    "    return { ...refuse('inject_failed', r.cancelled ? 'the typing was cancelled part-way — whatever it had pressed was released' : 'the typing was stopped part-way — whatever it had pressed was released'), partial: true, ...(r.cancelled ? { cancelled: true } : {}) };",
    '    return { ...k, partial: true };', 'test-window-fill ② the taken killed answer (2)');
  const WTk = MUT.load('src/window-targets.js', takenKill, 'killed-answer');
  const tS = await killedAnswer(WTk, 'ab'), tL = await killedAnswer(WTk, LONG);
  ok(tS.started && tL.started && JSON.stringify(tS.out) !== JSON.stringify(tL.out) && !!tS.out.released && !!tL.out.released && tS.out.released.keycodes !== tL.out.released.keycodes,
    'RED CONTROL: the taken answer ({...afterKill, partial}) carries the release\'s count of the value\'s own keys — it differs with the value', { short: tS.out.released, long: tL.out.released });
  clear();
}

/** the stand-in vault (made-up values) and the owner's two-step code road */
function stores({ locked = false, lockedState = false, stateName = null } = {}) {
  const uses = [], reads = [];
  const loginRec = JSON.stringify({ v: 1, schema: 2, origin: ORIGIN, username: ACCOUNT, current: { password: SECRET }, totpName: 'mailcode' });
  const vault = {
    ...(stateName ? { state: () => stateName } : lockedState ? { state: () => 'locked' } : {}),
    secretGet: (name) => {
      reads.push(name);
      if (locked) return { ok: false, code: 'key-unreadable:vault_locked' };
      if (name === LOGIN) return { ok: true, value: Buffer.from(loginRec, 'utf8') };
      if (name === 'secret:lic') return { ok: true, value: Buffer.from(LICENCE, 'utf8') };
      if (name === 'secret:tabbed') return { ok: true, value: Buffer.from(TABBED, 'utf8') };
      return { ok: true, value: null };
    },
    noteUse: (name, use, o) => { uses.push({ name, use, o }); return { receipt: null }; },
  };
  const totp = { view: (who, name) => (name === 'mailcode' ? { ok: true, code: CODE } : { ok: false, code: 'not_found' }) };
  return { vault, totp, uses, reads };
}
/** The fill engine over stand-ins — every place a value could go, recorded. `windows` overrides the stand-in doors (the real
 *  window engine's, in ⑤); `disp` overrides da-one's display facts at the moment they are read; `live` = the live sessions. */
function rig(EM = FE, { randSeq = null, locked = false, lockedState = false, stateName = null, typeResults = [], windows: over = {}, disp = {}, live = null } = {}) {
  const places = { log: [], broadcast: [], todos: [], resolved: [], resolvedBy: [], announce: [], uses: null, reads: null, typed: [], spans: [], listeners: [] };
  const st = stores({ locked, lockedState, stateName });
  places.uses = st.uses; places.reads = st.reads;
  const windows = {
    infoOf: (h) => (['da-one', 'da-shared', 'da-rapp'].includes(h) ? { id: h, label: 'Sign in — ExampleMail', app: 'examplemail', ownsDisplay: h !== 'da-shared', remote: h === 'da-rapp' ? 'rdp-loopback' : null, ...(h === 'da-one' ? disp : {}) } : null),
    reach: (h, facts) => { if (facts.sessionId !== 's1') throw Object.assign(new Error('the user has not shared this window with you'), { code: 'not_exposed' }); return true; },
    isRealDesktop: (h) => /^dw-/.test(h), isRemote: (h) => /^md-/.test(h),
    fillSpanStart: (h, o) => { places.spans.push(['start', h, o.purpose]); return true; },
    fillSpanEnd: (h, o) => { places.spans.push(['end', h, o.purpose]); return true; },
    typeValue: async (h, text) => { places.typed.push(text); return typeResults.length ? typeResults.shift() : { ok: true, did: { verb: 'type' } }; },
    ...over,
  };
  const todos = { add: (key, item) => { places.todos.push({ key, item }); return { id: 'u1' }; }, get: (id) => (places.resolved.includes(id) ? { status: 'done' } : { status: 'open' }), setStatus: (id, _st, by) => { places.resolved.push(id); places.resolvedBy.push(by); }, onStatus: (fn) => { places.listeners.push(fn); return () => { }; } };
  const e = EM.create({ windows, vault: st.vault, logins: { recordOf: BL.recordOf }, totp: st.totp, todos, keyOf: (sid) => `sess-key-${sid}`, sessionLive: live ? (sid) => live.has(sid) : null, announce: (sid, text) => places.announce.push({ sid, text }), broadcast: (m) => places.broadcast.push(m), log: { log: (l) => places.log.push(String(l)), warn: (l) => places.log.push(String(l)) }, now: () => 1765200000000, rand: randSeq ? (() => { let i = 0; return () => randSeq[Math.min(i++, randSeq.length - 1)]; })() : (() => { let n = 0; return () => (0xabcdef01 + n++).toString(16); })(), sweepMs: 0 });
  return { e, places };
}
const f1 = { sessionId: 's1', browserKey: 'bk-1', conversationKey: 'conv-1' };
const err = async (fn) => { try { await fn(); return null; } catch (x) { return x; } };
const mutFE = (from, to, tag) => MUT.load('src/server/window-fill-engine.js', anchored(FE_SRC, from, to, `test-window-fill ${tag}`), tag.replace(/[^a-z0-9]+/gi, '-').toLowerCase());

console.log('③ THE USE LAW AND THE LEAK CENSUS — a purpose, then one sentence; no value, no length, not which row, in any place');
{
  const { e, places } = rig();
  const asked = e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`, `${LOGIN}/secret`, `${LOGIN}/code`, 'secret:lic/value'], plains: [{ label: 'Server', value: PLAIN }], why: 'ExampleMail asks for the server, the account, the secret word and a code' });
  ok(asked.ok && asked.purpose === 'wf-abcdef01' && asked.rows === 5 && !carriesValue(asked.answer) && places.todos.length === 1, 'the agent\'s ask answers a purpose and a count of rows proposed — never a value', asked.answer.slice(0, 160));
  const card = places.todos[0].item, one = rig(); one.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  const card1 = one.places.todos[0].item;
  ok(card.i18n && card.i18n.text && card.i18n.text.key === 'Type into «{label}» from the vault? {n} rows proposed' && card.i18n.text.params.n === 5 && card.i18n.text.params.label === 'Sign in — ExampleMail' && card1.i18n.text.key === 'Type into «{label}» from the vault? 1 row proposed' && /^Type into «Sign in — ExampleMail» from the vault\? 5 rows proposed$/.test(card.text),
    'r6436 (5): the For-you card files its sentence as WORDS (a key and its params — the page says it in the person\'s language; one row has its own sentence); the English text stays the store\'s dedupe key', { key: card.i18n && card.i18n.text, key1: card1.i18n && card1.i18n.text.key });
  for (const r of ['r5', 'r1', 'r2', 'r3', 'r4']) await press(e, 'da-one', r);
  ok(JSON.stringify(places.typed) === JSON.stringify([PLAIN, ACCOUNT, SECRET, CODE, LICENCE]) && places.spans.filter((s) => s[0] === 'start').length === 1,
    'each press types its ONE row\'s value, read at the press (the plain row as written, the ACCOUNT NAME AS THE VAULT KEEPS IT — r6256 M5, the secret word, the two-step code made at the press, a key no card holds); the span opened at the FIRST press only', places.spans);
  ok(places.uses.length === 3 && places.uses.every((u) => u.use.by === 'human' && u.use.door === 'window-fill') && !places.uses.some((u) => /code/.test(JSON.stringify(u.o))) && places.uses.map((u) => u.name).join() === `${LOGIN},${LOGIN},secret:lic`,
    'r6256 (7): each use noted ONCE — the account, the secret word and the licence here; the two-step code\'s by the owner\'s totp.view line alone (none here)', places.uses.map((u) => u.name));
  const view = e.state('da-one');
  ok(!!view && view.rows.find((r) => r.id === 'r1').shown === ACCOUNT && !carriesValue(JSON.stringify(view)), 'r6256 M2: the account row shows, after its press, the name the vault typed — whole', view && view.rows.map((r) => r.shown));
  const mid = e.statusFor('wf-abcdef01', 's1'), other = e.statusFor('wf-abcdef01', 's2');
  const endR = await e.end('da-one', 'done');
  const fin = e.statusFor('wf-abcdef01', 's1');
  ok(!!mid && mid.state === 'typing' && other === null && endR.ok && endR.typed === 5 && fin.state === 'ended' && places.resolved.includes('u1') && places.spans.some((s) => s[0] === 'end') && places.announce.length === 1 && places.announce[0].sid === 's1',
    'the end: the pause lifts, the For-you item resolves, ONE sentence rides the asker\'s conversation; another session reads nothing of it', { mid, fin, announce: places.announce });
  const census = {
    journal: places.log.join('\n'), broadcast: JSON.stringify(places.broadcast), foryou: JSON.stringify(places.todos), sentence: places.announce.map((a) => a.text).join('\n'),
    status: JSON.stringify([mid, fin]), usePurpose: JSON.stringify(places.uses.map((u) => u.o)), askAnswer: asked.answer,
  };
  const leaks = Object.entries(census).filter(([, v]) => carriesValue(v) || carriesLength(v)).map(([k]) => k);
  ok(leaks.length === 0 && Object.keys(census).length === 7, `THE LEAK CENSUS — the journal, the broadcasts, the For-you item, the sentence, the status answers, the uses' purposes, the ask's answer: no value and no length in any (${leaks.join(', ') || 'none'})`, leaks);
  ok(places.broadcast.every((m) => Object.keys(m).sort().join(',') === 'handle,type' && m.type === 'window-fill-updated'), 'a broadcast carries the window\'s handle only (the pane reads its rows through the person\'s door)', places.broadcast.slice(0, 2));
  ok(!/account|secret word|two-step|Server|imap|me@example/i.test(census.sentence) && /typed 5 rows/.test(census.sentence), `the sentence names how many rows, never which: «${census.sentence}»`);
  // r16355 (3): A MACHINE THAT CANNOT PREPARE KEYS — a fact of the machine, never of the value: one fixed sentence, whatever row was
  // typed there and however it ended, on the person's panel and in the agent's one sentence; a machine that can says nothing
  const told = async (EM, row, result) => { const X = rig(EM, { typeResults: [result] }); X.e.ask(f1, { handle: 'da-one', rows: [row] }); await press(X.e, 'da-one', 'r1'); const v = X.e.state('da-one'); await X.e.end('da-one', 'done'); return { panel: v.unprepared, said: X.places.announce.map((a) => a.text).join('\n') }; };
  const bare = { unprepared: true }, on = [await told(FE, `${LOGIN}/secret`, { ok: true, ...bare }), await told(FE, 'secret:lic/value', { ok: true, ...bare }), await told(FE, `${LOGIN}/secret`, { ok: false, partial: true, code: 'inject_failed', ...bare })], off = await told(FE, `${LOGIN}/secret`, { ok: true });
  const FIXED = '; this machine cannot prepare keys: a value with characters outside the keyboard map may not arrive whole (purpose ';
  ok(on.every((x) => x.panel === true && x.said.split(FIXED).length === 2) && on[0].said === on[1].said && /^the user typed 1 row .* by their own presses; this machine/.test(on[0].said) && off.panel === false && !/prepare keys/.test(off.said),
    'r16355 (3): a fill on a machine that cannot prepare keys carries ONE fixed sentence, the same for every value and also when the typing\'s end is not known (the person\'s panel, the agent\'s sentence); elsewhere nothing is said', { on, off });
  const MUTE = await told(mutFE('      const bare = r && r.unprepared ? { unprepared: true } : {};\n', '      const bare = {};\n', '③ the machine not told'), `${LOGIN}/secret`, { ok: true, ...bare });
  ok(MUTE.panel === false && !/prepare keys/.test(MUTE.said), 'RED CONTROL: a copy that drops that fact says nothing, on the panel or to the agent', MUTE);
  // RED CONTROL: a copy that journals the typed value — the census sees it
  const LEAK = mutFE('    const cv = F.valueVerdict(text);\n', '    say(`[window-fill] typed ${text}`); const cv = F.valueVerdict(text);\n', '③ the journal leak');
  const bad = rig(LEAK);
  bad.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  await press(bad.e, 'da-one', 'r1');
  ok(carriesValue(bad.places.log.join('\n')), 'RED CONTROL: a copy that journals the typed value is caught by the same census', bad.places.log.length);
}

console.log('④ ONE TYPING A PRESS, THE PRESS VERDICT, THE LOCKED VAULT, THE REFUSALS BY NAME, THE ASKER\'s END, THE WITHDRAW');
{
  const { e, places } = rig(FE, { typeResults: [{ ok: false, partial: true, code: 'inject_failed' }] });
  e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  const p1 = await press(e, 'da-one', 'r1');
  ok(p1.ok && p1.result.state === 'unknown' && places.typed.length === 1, 'a typing whose end is not known is typed ONCE — never again by itself; the row says «not known whether it was typed»', p1.result);
  const p2 = await press(e, 'da-one', 'r1');
  ok(p2.ok && p2.result.state === 'typed' && places.typed.length === 2, 'only the person\'s NEXT press types it again', p2.result);
  await e.end('da-one', 'done');
  // r6256 (1): a type, an edit or a Done the person's door did not judge their press — no word, false, a truthy non-true — is refused
  const P = rig();
  P.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  const np = [await P.e.typeRow('da-one', 'r1', {}), await P.e.typeRow('da-one', 'r1', { byPress: false }), await P.e.typeRow('da-one', 'r1', { byPress: 'yes' }), P.e.edit('da-one', { op: 'remove', row: 'r1' }, {}), await P.e.personEnd('da-one', 'done', { byPress: 1 })];
  ok(np.every((x) => !x.ok && x.code === 'not_pressed') && P.places.typed.length === 0 && !!P.e.openOn('da-one') && P.e.state('da-one').rows.length === 1,
    'r6256 (1): a type, an edit or a Done the person\'s door did not judge a press (no word, false, a truthy non-true) is refused not_pressed — nothing typed, nothing changed', np.map((x) => x.code));
  const ep = P.e.edit('da-one', { op: 'remove', row: 'r1' }, { byPress: true, fill: 'wf-abcdef01' });
  ok(ep.ok && ep.view.rows.length === 0, 'the person\'s own press edits the rows', ep.view);
  const NOPRESS = mutFE("    if (!byTheirPress(how)) return { ok: false, code: 'not_pressed', why: NOT_PRESSED };   // r6256 (1): the door's verdict, its word\n", '', '④ the press verdict cut');
  const NP = rig(NOPRESS);
  NP.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  await NP.e.typeRow('da-one', 'r1', { fill: 'wf-abcdef01' });
  ok(NP.places.typed.length === 1, 'RED CONTROL: without the verdict a request that is no press types the row', NP.places.typed.length);
  // r6256 (7): TWO PRESSES AT ONCE — one typing; the other is fill_busy
  const typed2 = [], g2 = held();
  const B = rig(FE, { windows: { typeValue: (h, text) => { typed2.push(text); return g2.p.then(() => ({ ok: true })); } } });
  B.e.ask(f1, { handle: 'da-one', rows: ['secret:lic/value', `${LOGIN}/secret`] });
  const both = Promise.all([press(B.e, 'da-one', 'r1'), press(B.e, 'da-one', 'r2')]);
  await until(() => typed2.length >= 1); await flush();
  g2.open();
  const [b1, b2] = await both;
  ok(b1.ok && b1.result.state === 'typed' && !b2.ok && b2.code === 'fill_busy' && typed2.length === 1, 'r6256 (7): two presses at once — ONE typing; the other answers fill_busy and types nothing', { b1: b1.result, b2: b2.code, typed: typed2.length });
  const L = rig(FE, { locked: true });
  L.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  const pl = await press(L.e, 'da-one', 'r1');
  const lw = await L.e.withdraw('wf-abcdef01', 's1');
  // 主开发 r6441 (A): the fill's own read checks the LOCK FIRST — a vault that says it is locked is never read (so the hub files
  // no notice in English: the panel says it in the person's language and opens the unlock there); RED: a copy that reads first
  const lockFirst = async (EM) => { const X = rig(EM, { locked: true, lockedState: true }); X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`, 'secret:lic/value'] }); const a = await press(X.e, 'da-one', 'r1'), b = await press(X.e, 'da-one', 'r2'); return { codes: [a.result && a.result.code, b.result && b.result.code], reads: X.places.reads.length, typed: X.places.typed.length }; };
  const lf = await lockFirst(FE);
  ok(lf.codes.join() === 'vault_locked,vault_locked' && lf.reads === 0 && lf.typed === 0, 'r6441 (A): the vault says it is locked — the fill refuses vault_locked WITHOUT reading it (no read, so no hub notice), nothing typed', lf);
  const lfr = await lockFirst(mutFE("    if (vaultLocked()) return { ok: false, code: 'vault_locked' };\n", '', '④ the lock not checked first'));
  ok(lfr.reads > 0, 'RED CONTROL: a copy that does not check the lock first reads the locked vault (the hub would file its notice)', lfr);
  // r6451 (c): a vault NEVER SET UP is said by its own name — never «locked: unlock» (RED: a copy without that line says vault_locked)
  const notSetUp = async (EM) => { const X = rig(EM, { stateName: 'not_set_up' }); X.e.ask(f1, { handle: 'da-one', rows: ['secret:lic/value'] }); const a = await press(X.e, 'da-one', 'r1'); return { code: a.result && a.result.code, reads: X.places.reads.length, typed: X.places.typed.length }; };
  const ns = await notSetUp(FE), nsr = await notSetUp(mutFE("    if (vaultNotSetUp()) return { ok: false, code: 'vault_not_set_up' };   // r6451 (c): said by its own name, never «locked: unlock»\n", '', '④ the vault never set up not named'));
  ok(ns.code === 'vault_not_set_up' && ns.reads === 0 && ns.typed === 0, 'r6451 (c): a vault never set up is refused by its own name (vault_not_set_up) — nothing read, nothing typed', ns);
  ok(nsr.code === 'vault_locked', 'RED CONTROL: without that line a vault never set up is called locked (the panel would ask an unlock)', nsr);
  const starts = L.places.spans.filter((x) => x[0] === 'start').length;   // (the withdraw's own end lifts unconditionally: an «end» is no span)
  ok(pl.ok && pl.result.state === 'failed' && pl.result.code === 'vault_locked' && L.places.typed.length === 0 && starts === 0 && lw.ok && lw.how === 'withdrawn',
    'the vault locked: nothing is typed, the row says vault_locked (the panel asks the unlock there; the person presses again) — and r6326 (5): the value is judged BEFORE the record opens, so that first press started no span and the agent may still withdraw', { result: pl.result, starts, withdraw: lw.code || lw.how });
  const R = rig();
  const codes = [await err(() => R.e.ask(f1, { handle: 'md-host1', rows: [`${LOGIN}/account`] })), await err(() => R.e.ask(f1, { handle: 'dw-4242', rows: [`${LOGIN}/account`] })), await err(() => R.e.ask({ sessionId: 's2' }, { handle: 'da-one', rows: [`${LOGIN}/account`] })), await err(() => R.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret=${SECRET}`] })),
    await err(() => R.e.ask(f1, { handle: 'da-shared', rows: [`${LOGIN}/account`] })), await err(() => R.e.ask(f1, { handle: 'da-rapp', rows: [`${LOGIN}/account`] }))].map((x) => x && x.code);
  // r6326 (3): the REACH first — a conversation with no grant on a shared-Desktop or RemoteApp window gets not_exposed and learns
  // nothing of its kind (RED: the display judged first names it)
  const blind = [await err(() => R.e.ask({ sessionId: 's2' }, { handle: 'da-shared', rows: [`${LOGIN}/account`] })), await err(() => R.e.ask({ sessionId: 's2' }, { handle: 'da-rapp', rows: [`${LOGIN}/account`] }))].map((x) => x && x.code);
  const SEEN = mutFE("    windows.reach(h, facts);   // not_exposed FIRST (r6326 (3)): a conversation with no grant learns nothing of the window's kind\n    const d = F.displayVerdict(h, info);   // r6256 M3: only THAT window — a display the app owns, on this machine\n    if (d) throw named(d.code, d.why);\n",
    "    const d = F.displayVerdict(h, info);\n    if (d) throw named(d.code, d.why);\n    windows.reach(h, facts);\n", '④ the display judged before the reach');
  const blindR = [await err(() => rig(SEEN).e.ask({ sessionId: 's2' }, { handle: 'da-shared', rows: [`${LOGIN}/account`] })), await err(() => rig(SEEN).e.ask({ sessionId: 's2' }, { handle: 'da-rapp', rows: [`${LOGIN}/account`] }))].map((x) => x && x.code);
  ok(blind.join() === 'not_exposed,not_exposed', 'r6326 (3): at the ask the reach is judged before the display — a conversation with no grant gets not_exposed for a shared-Desktop and a RemoteApp window alike', blind);
  ok(blindR.join() === 'fill_ask_shared_desktop,fill_ask_remote', 'RED CONTROL: the display judged first tells a conversation with no grant what kind of window it is', blindR);
  const rAsk = R.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] });   // its purpose as answered (a refused ask above drew an id too)
  const again = await err(() => R.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }));
  ok(JSON.stringify(codes) === JSON.stringify(['fill_ask_remote', 'fill_ask_real_desktop', 'not_exposed', 'fill_ask_row', 'fill_ask_shared_desktop', 'fill_ask_remote']) && !!again && again.code === 'fill_ask_open',
    'refused BY NAME: a paired machine\'s window, the real desktop, a window not shared with the asker, a row with a value, a window on the shared Desktop and a RemoteApp window (r6256 M3); a second ask while one waits', [...codes, again && again.code]);
  // r6256 M3 at the PRESS: the window no longer on a display it owns — nothing typed, the span never started
  const disp = {};
  const D3 = rig(FE, { disp });
  D3.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  disp.ownsDisplay = false;
  const d3 = await press(D3.e, 'da-one', 'r1');
  ok(d3.ok && d3.result.state === 'failed' && d3.result.code === 'fill_ask_shared_desktop' && D3.places.typed.length === 0 && D3.places.spans.length === 0, 'r6256 M3: refused by name at the press too — nothing typed, the span never started', d3.result);
  // r6256 M4: a stored value with a TAB and a LINE BREAK — the typing program (the stand-in xdotool) gets NOTHING
  clear();
  const typeReal = (h, text, o) => WT.injectTypeStdin({ bins: { xdotool: SCRIPT }, xenv, text, signal: o && o.signal });
  const M4 = rig(FE, { windows: { typeValue: typeReal } });
  M4.e.ask(f1, { handle: 'da-one', rows: ['secret:tabbed/value'] });
  const m4 = await press(M4.e, 'da-one', 'r1');
  ok(m4.ok && m4.result.state === 'failed' && m4.result.code === 'value_has_control' && read('argv').length === 0 && read('stdin').length === 0 && M4.places.uses.length === 0 && M4.places.spans.length === 0,
    'r6256 M4: a stored value holding a tab and a line break is refused BY NAME before anything is typed — the typing program is never started, no use noted', { result: m4.result, argv: read('argv').length });
  const NOCTL = mutFE('    if (!cv.ok) { try { val.value.fill(0); } catch { /* */ } return { ok: false, code: cv.code }; }\n', '', '④ the control-character check cut');
  const M4r = rig(NOCTL, { windows: { typeValue: typeReal } });
  M4r.e.ask(f1, { handle: 'da-one', rows: ['secret:tabbed/value'] });
  await press(M4r.e, 'da-one', 'r1');
  ok(read('stdin').some((x) => x === TABBED), 'RED CONTROL: without the check the typer gets the value — its tab and its line break typed as keys', read('stdin').length);
  clear();
  // r6256 M5: an ACCOUNT row for a sign-in that is not stored — refused before typing, no use noted
  const AS = 'web-login:https://other.example.test#nobody@example.test/account';
  const A = rig();
  A.e.ask(f1, { handle: 'da-one', rows: [AS] });
  const a5 = await press(A.e, 'da-one', 'r1');
  ok(a5.ok && a5.result.state === 'failed' && a5.result.code === 'not_found' && A.places.typed.length === 0 && A.places.uses.length === 0, 'r6256 M5: an account row types the vault\'s account name, read at the press — a sign-in that is not stored is refused not_found, nothing typed, no use noted', a5.result);
  const SPEC = mutFE("    if (row.kind === 'plain') return { ok: true, value: Buffer.from(String(row.value), 'utf8') };\n", "    if (row.kind === 'plain') return { ok: true, value: Buffer.from(String(row.value), 'utf8') };\n    if (row.kind === 'login' && row.field === 'account') return { ok: true, value: Buffer.from(String(row.shown), 'utf8') };\n", '④ the account from the spec');
  const As = rig(SPEC);
  As.e.ask(f1, { handle: 'da-one', rows: [AS] });
  await press(As.e, 'da-one', 'r1');
  ok(As.places.typed.includes('nobody@example.test'), 'RED CONTROL: the taken form (the account typed from the agent\'s spec) types the agent\'s text for a sign-in that is not stored', As.places.typed);
  // r6256 (4): THE ASK ENDS WITH ITS ASKER — the sweep, and a press after it
  const live = new Set(['s1']);
  const K = rig(FE, { live });
  K.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  await press(K.e, 'da-one', 'r1');
  live.delete('s1');
  const swept = K.e.sweep();
  await until(() => K.places.announce.length === 1);
  const late = await press(K.e, 'da-one', 'r1');
  ok(swept === 1 && K.places.spans.some((s) => s[0] === 'end') && K.places.resolved.includes('u1') && /your conversation ended/.test(K.places.announce[0].text) && !late.ok && late.code === 'fill_done',
    'r6256 (4): the asking conversation ended — the ask ends: the pause lifts, the card closes, the sentence is stashed for it; a later press types nothing', K.places.announce.map((x) => x.text));
  const live2 = new Set(['s1']);
  const K2 = rig(FE, { live: live2 });
  K2.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  live2.delete('s1');
  const kp = await press(K2.e, 'da-one', 'r1');
  await until(() => K2.places.announce.length === 1);
  ok(!kp.ok && kp.code === 'fill_done' && K2.places.typed.length === 0 && K2.places.announce.length === 1, '…and a press that comes before the sweep ends it AT the press — nothing typed', kp);
  const live3 = new Set(['s1']);
  const K3 = rig(mutFE('try { return sessionLive(rec.sessionId) === false; } catch { return false; } };', 'try { return false; } catch { return false; } };', '④ the asker unread'), { live: live3 });
  K3.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  live3.delete('s1');
  const s3 = K3.e.sweep(); await flush();
  ok(s3 === 0 && !!K3.e.openOn('da-one') && K3.places.announce.length === 0, 'RED CONTROL: a copy that never reads the conversation keeps the ask (and its card) after the asker ended', { s3 });
  // r6256 (4): THE CARD CLEARED by the person ends the ask; the fill's own close of it (by the agent) does not loop
  const C2 = rig();
  C2.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  const item = { id: 'u1', action: { type: 'window-fill', handle: 'da-one', purpose: 'wf-abcdef01' } };
  for (const fn of C2.places.listeners) fn(item, { status: 'done', by: 'agent' });
  const stillOpen = !!C2.e.openOn('da-one');
  for (const fn of C2.places.listeners) fn(item, { status: 'dismissed', by: 'user' });
  await until(() => C2.places.announce.length === 1);
  ok(C2.places.listeners.length === 1 && stillOpen && !C2.e.openOn('da-one') && /cleared the ask in For you/.test(C2.places.announce[0].text), 'r6256 (4): the person clearing the For-you card (✓ / ✕ / mark all seen) ends the ask; the fill\'s own close does not', C2.places.announce.map((x) => x.text));
  const w1 = await R.e.withdraw(rAsk.purpose, 's1');
  const W = rig(); W.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); await press(W.e, 'da-one', 'r1');
  const w2 = await W.e.withdraw('wf-abcdef01', 's1');
  ok(w1.ok && w1.how === 'withdrawn' && !w2.ok && w2.code === 'window_paused' && !!W.e.openOn('da-one'), 'the agent may withdraw BEFORE the first press; after it the span is the person\'s — only their Done or their closing ends it', { w1, w2 });
  // r6326 (4): TWO Dones at once (two devices) — both answered as done, the second «already»; a later one too (RED: a copy that
  // answers no fill as fill_done — the device reads «Could not end the fill» for a fill that ended)
  const twoDone = async (EM) => { const X = rig(EM); X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); await press(X.e, 'da-one', 'r1'); const by = { byPress: true, fill: 'wf-abcdef01' }; const [a, b] = await Promise.all([X.e.personEnd('da-one', 'done', by), X.e.personEnd('da-one', 'done', by)]); const c = await X.e.personEnd('da-one', 'closed', by); return { a, b, c, announced: X.places.announce.length }; };
  const td = await twoDone(FE);
  ok(td.a.ok && td.a.how === 'done' && td.a.typed === 1 && td.b.ok && td.b.already === true && td.b.how === 'done' && td.b.typed === 1 && td.c.ok && td.c.already === true && td.announced === 1, 'r6326 (4): two Dones at once — the fill ends ONCE (one sentence); the second Done, and a later Close, are answered as that end (already)', td);
  const ONEDONE = mutFE("    if (!openOn(h)) {\n", '    if (false) {\n', '④ the second Done not answered');
  const tdr = await twoDone(ONEDONE);
  ok(!tdr.b.ok && tdr.b.code === 'fill_done', 'RED CONTROL: without it the second device is told fill_done for a fill that ended', tdr.b);
  // r6462: A PRESS TYPES A ROW OF THE FILL THE PERSON WAS SHOWN, OR NOTHING — the panel read fill A; the agent withdrew it and asked B
  // on the same window; the person's press names A's r1: refused fill_changed before the lock, any read or any row — nothing typed;
  // an add and a Done named for A are refused the same way and B stands; a post naming no fill is refused, never guessed. RED: a
  // copy without the press's check types B's r1
  const swap = async (EM) => {
    const X = rig(EM);
    X.e.ask(f1, { handle: 'da-one', rows: ['secret:lic/value'] });
    const wA = await X.e.withdraw('wf-abcdef01', 's1');
    const B = X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/secret`] });
    const p = await X.e.typeRow('da-one', 'r1', { byPress: true, fill: 'wf-abcdef01' });
    const add = X.e.edit('da-one', { op: 'add', plain: { label: 'Tenant', value: 'acme' } }, { byPress: true, fill: 'wf-abcdef01' });
    const d = await X.e.personEnd('da-one', 'done', { byPress: true, fill: 'wf-abcdef01' });
    const bare = await X.e.typeRow('da-one', 'r1', { byPress: true });
    return { withdrew: wA.ok, b: B.purpose, press: p.code, add: add.code, done: d.code, bare: bare.code, typed: X.places.typed.length, reads: X.places.reads.length, open: (X.e.openOn('da-one') || {}).purpose, rowsB: X.e.state('da-one') && X.e.state('da-one').rows.length };
  };
  const sw = await swap(FE);
  ok(sw.withdrew && sw.b === 'wf-abcdef02' && sw.press === 'fill_changed' && sw.add === 'fill_changed' && sw.done === 'fill_changed' && sw.bare === 'fill_changed' && sw.typed === 0 && sw.reads === 0 && sw.open === 'wf-abcdef02' && sw.rowsB === 1,
    'r6462: the person\'s press, add and Done named for fill A while B is open on the window are each refused fill_changed BEFORE anything else — nothing typed, nothing read, B untouched; a post naming no fill is refused the same way', sw);
  const swr = await swap(mutFE("    const fc = fillCheck(h, how); if (fc) return fc;   // r6462: BEFORE the lock, any vault read and any row — another fill's «r1» is never typed\n", '', '④ the press without its fill check'));
  ok(swr.typed === 2 && swr.press !== 'fill_changed' && swr.bare !== 'fill_changed', 'RED CONTROL: a press road without the check types B\'s r1 — another entry\'s value (and a post naming no fill types it again)', swr);
  // r6467 (e): a new ask never takes the id of the fill that just ended on that window (an old page's post would name it) — the
  // draw that matches is drawn again; RED: a copy without the second draw hands B the ended fill's id
  const sameId = async (EM) => { const X = rig(EM, { randSeq: ['abcdef01', 'abcdef01', 'abcdef09'] }); X.e.ask(f1, { handle: 'da-one', rows: ['secret:lic/value'] }); await X.e.withdraw('wf-abcdef01', 's1'); return X.e.ask(f1, { handle: 'da-one', rows: ['secret:lic/value'] }).purpose; };
  const sid = await sameId(FE), sidr = await sameId(mutFE("    if (lastId.get(h) === id) id = `wf-${rand()}`;   // r6467 (e): never the id of the fill that just ended here (an old page's post would name it)\n", '', '④ the ask without its second draw'));
  ok(sid === 'wf-abcdef09', `r6467 (e): the new ask on the window drew the ended fill's id and drew again — ${sid}`, sid);
  ok(sidr === 'wf-abcdef01', 'RED CONTROL: without the second draw the new fill takes the ended one\'s id', sidr);
  // r6487 (2): the For-you card is resolved BY the fill's end — whose act it was: the person's Done or close, the agent's withdraw;
  // the row's declared end words say each in the owner's language. RED: the taken form (every end resolved «by the agent»)
  const whose = async (EM) => {
    const out = {};
    for (const how of ['done', 'closed']) { const X = rig(EM); X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); await press(X.e, 'da-one', 'r1'); await X.e.personEnd('da-one', how, { byPress: true, fill: 'wf-abcdef01' }); out[how] = X.places.resolvedBy.join(); }
    const X = rig(EM); X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); await X.e.withdraw('wf-abcdef01', 's1'); out.withdrawn = X.places.resolvedBy.join();
    return out;
  };
  const wh = await whose(FE), whr = await whose(mutFE("todos.setStatus(rec.itemId, 'done', F.HOWS.includes(how) ? how : 'done'); }", "todos.setStatus(rec.itemId, 'done', 'agent'); }", '④ every end resolved by the agent'));   // stale-pins: kept (the taken form, a RED CONTROL's text)
  const ew = require('../src/foryou-actions.js').endWordsOf(F.ACTION_TYPE) || {}, ZH = SRC('src/lib/i18n-zh.js'), JA = SRC('src/lib/i18n-ja.js');
  const unsaid = F.HOWS.filter((h) => h !== 'cleared' && !(typeof ew[h] === 'string' && ZH.includes(`${JSON.stringify(ew[h])}:`) && JA.includes(`${JSON.stringify(ew[h])}:`)));
  ok(wh.done === 'done' && wh.closed === 'closed' && wh.withdrawn === 'withdrawn' && unsaid.length === 0, `r6487 (2): the For-you card is resolved BY the fill's end — the person's Done «${ew.done}», the person's close «${ew.closed}», the agent's withdraw «${ew.withdrawn}»; every end the engine writes has its words in en / zh / ja`, { wh, unsaid });
  ok(whr.closed === 'agent' && whr.done === 'agent', 'RED CONTROL: the taken form resolves the person\'s own Done and close «by the agent»', whr);
  // …and the engine's own write (BY an end) reaching its listener is never taken for the person clearing the card. RED: a listener
  // that ignores only «agent» ends an open fill as «cleared»
  const ownWrite = (EM) => { const X = rig(EM); X.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); for (const fn of X.places.listeners) fn({ id: 'u1', action: { type: F.ACTION_TYPE, handle: 'da-one', purpose: 'wf-abcdef01' } }, { status: 'done', by: 'closed' }); return !!X.e.openOn('da-one'); };
  const ow = ownWrite(FE), owr = ownWrite(mutFE(" || ev.by === 'agent' || F.HOWS.includes(ev.by)) return;", " || ev.by === 'agent') return;", '④ the listener without the end codes'));   // stale-pins: kept (the taken form, a RED CONTROL's text)
  ok(ow === true, 'r6487 (2): a status written BY an end code (the engine\'s own) never ends an open fill as the person\'s clearing', ow);
  ok(owr === false, 'RED CONTROL: a listener that ignores only «agent» ends the open fill as cleared', owr);
  const C = rig(); C.e.ask(f1, { handle: 'da-one', rows: [`${LOGIN}/account`] }); await press(C.e, 'da-one', 'r1');
  const cl = await C.e.viewerClosed('da-one');
  ok(cl.ok && cl.how === 'closed' && C.places.spans.some((s) => s[0] === 'end') && /closed the fill panel/.test(C.places.announce[0].text), 'the panel or the window closed without Done ends the fill THE SAME WAY: the pause lifts, the sentence says how many rows', C.places.announce[0].text);
}

console.log('⑤ THE SPAN — every agent verb on the window answers window_paused, with no time; every end lifts it once the typing settled');
{
  const ENGINE = require('../src/server/window-targets-engine.js');
  const D = require('../src/desktop-display.js');
  const dir = path.join(DIR, 'span'); fs.mkdirSync(dir, { recursive: true });
  const base = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: DIR };
  const recOf = (id, extra = {}) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: null, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1, ...extra });
  const records = new Map([['da-one', recOf('da-one')], ['da-own', recOf('da-own', { origin: 'agent-browser', by: { sessionId: 's1' }, appId: 'chrome' })], ['da-desk', recOf('da-desk', { backend: 'desktop-singleton' })], ['da-rapp', recOf('da-rapp', { backend: 'remoteapp' })]]);
  const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: () => [], x11EnvFor: (id) => (records.get(id) ? D.x11Env(base, { display: ':77', authFile: path.join(dir, 'none') }) : null), registry: () => [] };
  const sessions = new Map([['s1', { agentToken: 'vsst_aaaa', _browserKey: 'bk-11111111', name: 'alpha' }], ['s2', { agentToken: 'vsst_bbbb', _browserKey: 'bk-22222222', name: 'beta' }]]);
  const mk = (EN, d) => EN.create({ keeper, dataDir: d, env: () => base, activeSessions: sessions, bins: { xdotool: null, gdbus: null }, log: QUIET });
  const eng = mk(ENGINE, dir);
  const a1 = eng.factsForToken('vsst_aaaa'), a2 = eng.factsForToken('vsst_bbbb');
  eng.grantReach('da-one', { kind: 'session', id: 's1' }); eng.grantReach('da-one', { kind: 'session', id: 's2' });
  const att = eng.attach('da-one', a1);
  await eng.fillSpanStart('da-one', { purpose: 'wf-abcdef01' });
  const errs = [await err(() => eng.snapshot('da-one', a1)), await err(() => eng.act('da-one', a1, { verb: 'click', ref: '@e1' })), await err(() => eng.screenshot('da-one', a1)), await err(() => eng.watch('da-one', a1)), await err(() => eng.detach('da-one', a1)), await err(() => eng.attach('da-one', a2))];
  const codes = errs.map((x) => x && x.code);
  ok(!!att && codes.every((c) => c === 'window_paused') && eng.fillOpen('da-one') && !!eng.leaseOf('da-one'),
    `from the first press: snapshot, act, screenshot, watch, detach — and another session's attach — each answers window_paused; the lease stands, the span is not ended by a detach (${codes.join(', ')})`);
  ok(errs.every((x) => !!x && x.fill === 'wf-abcdef01' && !('takenAt' in x) && !/[0-9]{10}/.test(JSON.stringify({ ...x, message: x.message }))), 'r6256 (3): the paused refusal names the fill\'s purpose and NO time (no takenAt: a start read against the end is a length)', errs[0] && Object.keys(errs[0]));
  const typed = await eng.typeForPerson('da-one', SECRET);
  ok(!typed.ok && typed.code === 'no_injection_backend', 'the person\'s press reaches the stdin keys road (no xdotool here: no_injection_backend, by name) — never refused by the span itself', typed);
  await eng.fillSpanEnd('da-one', { purpose: 'wf-abcdef01' });
  const after = await err(() => eng.snapshot('da-one', a1));
  const lv = eng.leaseOf('da-one');
  ok(!eng.fillOpen('da-one') && (!after || after.code !== 'window_paused') && !!lv && !lv.refs, 'after the span the agent\'s verbs run again, and what it knew of the window (its refs) is gone — it snapshots before it goes on', { after: after && after.code, refs: lv && lv.refs });
  const lateType = await eng.typeForPerson('da-one', SECRET);
  ok(!lateType.ok && lateType.code === 'fill_done', 'no typing outside a span: the person\'s typing road answers fill_done once it ended', lateType);
  // r6256 (5): size, mode and stop pause too — on the agent's OWN browser (a shared window refuses them by ownership: they read nothing)
  await eng.fillSpanStart('da-own', { purpose: 'wf-abcdef02' });
  const own = [await err(() => eng.setSize('da-own', '1280x800', a1)), await err(() => eng.setLaunchMode('da-own', 'pixels', a1)), await err(() => eng.stopOwn('da-own', a1))].map((x) => x && x.code);
  const shared = [await err(() => eng.setSize('da-one', '1280x800', a1)), await err(() => eng.setLaunchMode('da-one', 'pixels', a1)), await err(() => eng.stopOwn('da-one', a1))].map((x) => x && x.code);
  await eng.fillSpanEnd('da-own', { purpose: 'wf-abcdef02' });
  ok(own.every((c) => c === 'window_paused') && shared.join() === 'not_your_window,not_your_window,not_your_browser', `r6256 (5): size, mode and stop answer window_paused on the agent's own browser during a fill (${own.join(', ')}); on a shared window they are refused by ownership and read nothing (${shared.join(', ')})`);
  // r6256 M3 over the REAL window engine: the shared Desktop rung and the RemoteApp road named by its fill facts, refused at the ask
  const doors = (E, typeValue) => ({ infoOf: (h) => E.fillInfoOf(h), reach: (h, f) => E.fillReach(h, f), fillSpanStart: (h, o) => E.fillSpanStart(h, o), fillSpanEnd: (h, o) => E.fillSpanEnd(h, o), typeValue });
  const fi = [eng.fillInfoOf('da-desk'), eng.fillInfoOf('da-rapp'), eng.fillInfoOf('da-one')];
  const RD = rig(FE, { windows: doors(eng, async () => ({ ok: true })) });
  const nog = [await err(() => RD.e.ask(a2, { handle: 'da-desk', rows: [`${LOGIN}/secret`] })), await err(() => RD.e.ask(a2, { handle: 'da-rapp', rows: [`${LOGIN}/secret`] }))].map((x) => x && x.code);
  eng.grantReach('da-desk', { kind: 'session', id: 's1' }); eng.grantReach('da-rapp', { kind: 'session', id: 's1' });
  const rd = [await err(() => RD.e.ask(a1, { handle: 'da-desk', rows: [`${LOGIN}/secret`] })), await err(() => RD.e.ask(a1, { handle: 'da-rapp', rows: [`${LOGIN}/secret`] }))].map((x) => x && x.code);
  ok(fi[0].ownsDisplay === false && fi[1].ownsDisplay === true && fi[1].remote === 'rdp-loopback' && fi[2].ownsDisplay === true && fi[2].remote === null && rd.join() === 'fill_ask_shared_desktop,fill_ask_remote' && nog.join() === 'not_exposed,not_exposed',
    'r6256 M3: the window engine names a desktop-singleton app (a display it does not own) and a RemoteApp window (its table row\'s remote road); the fill refuses both by name to a conversation they are shared with — and r6326 (3): one with no grant gets not_exposed, nothing of their kind', { fi, rd, nog });
  /** a typing of the person's that HOLDS until the leg lets it end (the child and its release pass), honouring the end's abort */
  const typer = () => { const t = { started: 0, aborted: false, gate: held() }; t.fn = (h, text, { signal } = {}) => { t.started++; if (signal) signal.addEventListener('abort', () => { t.aborted = true; }, { once: true }); return t.gate.p.then(() => (signal && signal.aborted ? { ok: false, partial: true, cancelled: true, code: 'inject_failed' } : { ok: true })); }; return t; };
  /** r6256 M1 + (2): an END during the held FIRST typing */
  const endDuringFirst = async (EM, tag) => {
    const T = typer();
    const X = rig(EM, { windows: doors(eng, T.fn) });
    X.e.ask(a1, { handle: 'da-one', rows: ['secret:lic/value'] });
    const pr = press(X.e, 'da-one', 'r1');
    const started = await until(() => T.started === 1);
    const st = X.e.statusFor('wf-abcdef01', 's1'), wd = await X.e.withdraw('wf-abcdef01', 's1');
    const endP = X.e.end('da-one', 'done');
    await flush();
    const whileWinding = eng.fillOpen('da-one');   // the typing aborted, not yet settled (its release pass running)
    T.gate.open();
    const er = await endP, pres = await pr;
    const out = { tag, started, status: st && st.state, withdraw: wd && wd.code, aborted: T.aborted, whileWinding, ended: !!er && er.ok, after: eng.fillOpen('da-one'), press: pres && pres.code, sentence: X.places.announce[0] && X.places.announce[0].text };
    if (eng.fillOpen('da-one')) await eng.fillSpanEnd('da-one', {});   // a red copy's stuck span, cleared for the next leg
    return out;
  };
  const m1 = await endDuringFirst(FE, 'cure');
  ok(m1.started && m1.status === 'typing' && m1.withdraw === 'window_paused' && m1.aborted && m1.whileWinding === true && m1.ended && m1.after === false && m1.press === 'fill_done' && /for 1 row it is not known/.test(m1.sentence || ''),
    'r6256 M1 + (2): from the FIRST press\'s start the status says «typing» and the withdraw is refused; an end while that typing runs aborts it, the span STANDS until it settled (its release pass), then the pause lifts — the row not known, the sentence says so', m1);
  const TAKEN = MUT.load('src/server/window-fill-engine.js', anchored(anchored(anchored(FE_SRC,
    '          rec = F.openRecord(rec, { at: now() });   // r6256 M1: the span is ON THE RECORD before any await\n          fills.set(h, rec);\n', '', 'test-window-fill ⑤ the taken end (1)'),
    "      await lift();   // r6256 M1: UNCONDITIONAL — here, before the sentence says the agent's verbs run again\n",
    "      if (rec.state === 'open') await lift();\n", 'test-window-fill ⑤ the taken end (2)'),
    '    } finally { await lift(); closing.delete(h); finish(answer); if (!fills.size) stopSweep(); }\n',
    '    } finally { closing.delete(h); finish(answer); if (!fills.size) stopSweep(); }\n', 'test-window-fill ⑤ the taken end (3)'), 'taken-end');
  const m1r = await endDuringFirst(TAKEN, 'taken');
  ok(m1r.ended && m1r.after === true, 'RED CONTROL: the taken form (the state opened only after the typing, the end lifting the pause only when open) — an end during the first typing leaves the window paused for good', m1r);
  const NOWAIT = mutFE('        const out = await t.done;   // r6256 (2): the killed child AND its release pass have ended (or, uncut, the typing finished)\n', '        const out = null;\n', '⑤ the end that does not wait');
  const m2r = await endDuringFirst(NOWAIT, 'no-wait');
  ok(m2r.whileWinding === false, 'RED CONTROL: an end that does not wait for the aborted typing lifts the pause while its child and release pass still run', m2r);
  // r6326 (1): THE ASKER's END NEVER CUTS A TYPING IN FLIGHT — its conversation ends while the person's row types: the typing goes
  // on to its end (not aborted), the span stands meanwhile, then the fill ends «your conversation ended» with the row TYPED
  const askerDuringTyping = async (EM) => {
    const live = new Set(['s1']), T = typer();
    const X = rig(EM, { windows: doors(eng, T.fn), live });
    X.e.ask(a1, { handle: 'da-one', rows: ['secret:lic/value'] });
    const pr = press(X.e, 'da-one', 'r1');
    const started = await until(() => T.started === 1);
    live.delete('s1');
    const swept = X.e.sweep();
    await flush();
    const mid = { aborted: T.aborted, paused: eng.fillOpen('da-one'), status: (X.e.statusFor('wf-abcdef01', 's1') || {}).state };
    T.gate.open();
    await pr;
    await until(() => X.places.announce.length === 1);
    const out = { started, swept, mid, after: eng.fillOpen('da-one'), sentence: X.places.announce[0] && X.places.announce[0].text };
    if (eng.fillOpen('da-one')) await eng.fillSpanEnd('da-one', {});
    return out;
  };
  const ad = await askerDuringTyping(FE);
  ok(ad.started && ad.swept === 1 && ad.mid.aborted === false && ad.mid.paused === true && ad.mid.status === 'typing' && ad.after === false && /typed 1 row/.test(ad.sentence || '') && /your conversation ended/.test(ad.sentence || ''),
    'r6326 (1): the asking conversation ends while a row types — the typing is NOT cut (the span stands, the status says «typing»), it finishes, then the fill ends: 1 row typed, «your conversation ended»', ad);
  const CUTS = mutFE("    for (const [h, rec] of [...fills]) if (F.isOpen(rec) && askerGone(rec)) { void end(h, 'asker-ended', { cut: false }); n++; }", "    for (const [h, rec] of [...fills]) if (F.isOpen(rec) && askerGone(rec)) { void end(h, 'asker-ended'); n++; }", '⑤ the asker end that cuts');
  const adr = await askerDuringTyping(CUTS);
  ok(adr.mid.aborted === true && !/typed 1 row/.test(adr.sentence || ''), 'RED CONTROL: an asker end that cuts kills the person\'s typing part-way (a secret left half typed)', adr);
  // r6326 (2): THE LIFT STANDS IN THE END's FINALLY — a throw planted right before it in the end's body still leaves the window
  // unpaused (RED: the same throw on a copy whose finally does not lift leaves it paused for good)
  const plantedThrow = async (src, tag) => {
    const EMx = MUT.load('src/server/window-fill-engine.js', anchored(src, "      await lift();   // r6256 M1: UNCONDITIONAL — here, before the sentence says the agent's verbs run again\n", "      throw new Error('planted before the lift (test)');\n", `test-window-fill ⑤ the planted throw (${tag})`), `planted-throw-${tag}`);
    const X = rig(EMx, { windows: doors(eng, async () => ({ ok: true })) });
    X.e.ask(a1, { handle: 'da-one', rows: ['secret:lic/value'] });
    await press(X.e, 'da-one', 'r1');
    const during = eng.fillOpen('da-one');
    const r = await X.e.end('da-one', 'done');
    const out = { during, end: r.code || (r.ok ? 'ok' : '?'), after: eng.fillOpen('da-one') };
    if (eng.fillOpen('da-one')) await eng.fillSpanEnd('da-one', {});
    return out;
  };
  const pt = await plantedThrow(FE_SRC, 'cure');
  const ptr = await plantedThrow(anchored(FE_SRC, '    } finally { await lift(); closing.delete(h); finish(answer); if (!fills.size) stopSweep(); }\n', '    } finally { closing.delete(h); finish(answer); if (!fills.size) stopSweep(); }\n', 'test-window-fill ⑤ the finally without its lift'), 'no-finally');
  ok(pt.during === true && pt.end === 'fill_end_failed' && pt.after === false, 'r6326 (2): a throw before the lift in the end\'s body — the end answers fill_end_failed and its finally still lifts the pause', pt);
  ok(ptr.during === true && ptr.after === true, 'RED CONTROL: a finally without the lift leaves the window paused for good after that throw', ptr);
  // r6256 (2): the AGENT's cancelled injection settles before the person's typing starts — a real act in flight (the engine's
  // keys module injected: an agent's type that runs until the abort, then settles only when the leg lets its release pass end)
  const agentRace = async (EN, tag) => {
    const ev = [], gate = held();
    const recD = recOf('da-race', { display: ':98', pids: { app: 4242 } });
    const keeperD = { listApps: () => [recD], get: (id) => (id === recD.id ? recD : null), sessionPids: () => [4242], x11EnvFor: () => ({ DISPLAY: ':98' }), held: () => false };
    const sessD = new Map([['s1', { agentToken: 'vsst_race', name: 'alpha', backend: 'claude', backendSessionId: 'conv-race' }]]);
    const wtD = { ...WT,
      probeA11y: async () => ({ ok: false, apps: 0, why: 'no bus (test)' }),
      runHelper: async () => ({ ok: true, apps: [] }),
      probeInputBackends: async () => ({ rows: [], injection: { backend: 'xtest' }, ours: true }),
      displayGeometry: async () => ({ ok: false }),
      injectType: (o) => new Promise((res) => { ev.push('agent-typing'); o.signal.addEventListener('abort', () => { ev.push('agent-killed'); gate.p.then(() => { ev.push('agent-settled'); res({ ok: false, code: 'inject_failed', why: 'cancelled (test)', cancelled: true, partial: true, released: { ok: true, via: 'test' } }); }); }, { once: true }); }),
    };
    const dD = path.join(DIR, 'race-' + tag); fs.mkdirSync(dD, { recursive: true });
    const E = EN.create({ keeper: keeperD, dataDir: dD, env: () => ({}), activeSessions: sessD, wt: wtD, bins: { xdotool: '/bin/true' }, log: QUIET, groupsOf: () => [], modeProbeMs: 400 });
    const fA = E.factsForToken('vsst_race');
    E.grantReach('da-race', { kind: 'session', id: 's1' }); E.setShareMode('da-race', 'pixels'); E.attach('da-race', fA);
    const actP = E.act('da-race', fA, { verb: 'type', text: 'the agent types this' }).then(() => 'answered', (x) => (x && x.code) || 'threw');
    const running = await until(() => ev.includes('agent-typing'));
    const X = rig(FE, { windows: doors(E, async () => { ev.push('person-typing'); return { ok: true }; }) });
    X.e.ask(fA, { handle: 'da-race', rows: ['secret:lic/value'] });
    const pP = press(X.e, 'da-race', 'r1');
    await until(() => ev.includes('agent-killed'));
    await flush();
    const before = ev.slice();
    gate.open();
    const pr = await pP, ac = await actP;
    await X.e.end('da-race', 'done');
    try { E.shutdown(); } catch { /* timers only */ }
    return { running, before: before.join(), ev: ev.join(), act: ac, press: pr && pr.ok };
  };
  const ar = await agentRace(ENGINE, 'cure');
  ok(ar.running && ar.before === 'agent-typing,agent-killed' && ar.ev === 'agent-typing,agent-killed,agent-settled,person-typing' && ar.act === 'window_paused' && ar.press,
    'r6256 (2): the first press cancels the agent\'s running injection and the person\'s typing starts only once it SETTLED (its child and release pass ended) — never interleaved; the agent\'s act answers window_paused', ar);
  const NOSETTLE = MUT.load('src/server/window-targets-engine.js', anchored(SRC('src/server/window-targets-engine.js'), "    await actsSettled(h);   // r6256 (2): the agent's cancelled injection SETTLES (its child, its release pass) before the person's typing starts\n", '', 'test-window-fill ⑤ the start that does not wait'), 'no-settle');
  const arr = await agentRace(NOSETTLE, 'no-settle');
  ok(arr.running && arr.ev.indexOf('person-typing') >= 0 && arr.ev.indexOf('person-typing') < arr.ev.indexOf('agent-settled'), 'RED CONTROL: a span start that does not wait lets the person\'s typing start while the agent\'s killed injection still winds down', arr);
  // RED CONTROL: the release's detach during the span (no fill check) — it goes through and would end the person's span
  const NOCHK = MUT.load('src/server/window-targets-engine.js', anchored(SRC('src/server/window-targets-engine.js'), "    refuseFill(handle); // B-47aa U1: a detach while the person fills would hand back — refused; the fill ends only by the person\n", '', 'test-window-fill ⑤ the detach gap'), 'detach-gap');
  const dir2 = path.join(DIR, 'span2'); fs.mkdirSync(dir2, { recursive: true });
  const eng2 = mk(NOCHK, dir2);
  const b1 = eng2.factsForToken('vsst_aaaa');
  eng2.grantReach('da-one', { kind: 'session', id: 's1' }); eng2.attach('da-one', b1); await eng2.fillSpanStart('da-one', { purpose: 'wf-abcdef02' });
  const gap = await err(() => eng2.detach('da-one', b1));
  ok(!gap && !eng2.leaseOf('da-one'), 'RED CONTROL: without the fill check an agent\'s detach during the span goes through (the release\'s gap)', gap && gap.code);
  try { eng.shutdown(); eng2.shutdown(); } catch { /* timers only */ }
}

console.log('⑥ THE DOORS — the person\'s panel refuses every bearer and a request that is no press; the agent\'s fill-ask answers a purpose');
{
  const express = require('express');
  const { e } = rig();
  const DA = require('../src/routes/desktop-apps');
  DA.setup({ windowFill: e, keeper: { get: () => null } });
  const WR = require('../src/routes/window-targets');
  WR.setup({ engine: { factsForToken: (t) => (t === 'vsst_aaaa' ? f1 : null) }, handover: null, fill: e });
  const app = express(); app.use(express.json()); app.use(DA.router); app.use(WR.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const call = (method, p, body, headers = {}) => new Promise((resolve) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, path: p, method, headers: { ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}), ...headers } }, (res) => { let b = ''; res.on('data', (d) => { b += d; }); res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { j = null; } resolve({ status: res.statusCode, json: j, raw: b }); }); });
    req.on('error', () => resolve({ status: 0 })); if (data) req.write(data); req.end();
  });
  const PG = { 'Sec-Fetch-Site': 'same-origin' };
  const ask = await call('POST', '/api/agent/window/fill-ask', { handle: 'da-one', rows: [`${LOGIN}/secret`], plain: [{ label: 'Server', value: PLAIN }], why: 'sign in' }, { Authorization: 'Bearer vsst_aaaa' });
  const noTok = await call('POST', '/api/agent/window/fill-ask', { handle: 'da-one', rows: [`${LOGIN}/secret`] });
  ok(ask.status === 200 && !!ask.json && ask.json.purpose === 'wf-abcdef01' && !carriesValue(ask.raw) && noTok.status === 401, 'the agent\'s fill-ask (its session token) answers a purpose — no value; without a token: 401', { status: ask.status, noTok: noTok.status });
  const doors = [await call('GET', '/api/desktop/apps/da-one/fill', undefined, { Authorization: 'Bearer vsst_aaaa' }), await call('POST', '/api/desktop/apps/da-one/fill/press', { row: 'r1' }, { Authorization: 'Bearer vsst_aaaa', ...PG }), await call('POST', '/api/desktop/apps/da-one/fill/rows', { op: 'remove', row: 'r1' }, { Authorization: 'Bearer jbt_xxxx', ...PG }), await call('POST', '/api/desktop/apps/da-one/fill/done', {}, { Authorization: 'Bearer apikey', ...PG })];
  ok(doors.every((d) => d.status === 403 && !!d.json && d.json.code === 'agent_forbidden'), 'EVERY panel door refuses a bearer (an agent\'s, a job\'s, an automation\'s) — no sign-in but the person\'s reaches a type door', doors.map((d) => d.status));
  const look = await call('GET', '/api/desktop/apps/da-one/fill');
  ok(look.status === 200 && !!look.json && !!look.json.fill && look.json.fill.rows.length === 2 && !carriesValue(look.raw) && look.raw.includes(PLAIN), 'the person\'s panel reads its rows — the plain row shown, a secret never on the wire', look.json && look.json.fill && look.json.fill.rows.map((r) => r.state));
  const bare = [await call('POST', '/api/desktop/apps/da-one/fill/press', { row: 'r2' }), await call('POST', '/api/desktop/apps/da-one/fill/rows', { op: 'remove', row: 'r2' }), await call('POST', '/api/desktop/apps/da-one/fill/done', {})];
  const pg = await call('POST', '/api/desktop/apps/da-one/fill/press', { row: 'r2', fill: 'wf-abcdef01' }, PG);
  const noId = await call('POST', '/api/desktop/apps/da-one/fill/press', { row: 'r2' }, PG);   // r6462: an older page's post (no fill named) — refused, never guessed
  const [done, done2] = await Promise.all([call('POST', '/api/desktop/apps/da-one/fill/done', { fill: 'wf-abcdef01' }, PG), call('POST', '/api/desktop/apps/da-one/fill/done', { fill: 'wf-abcdef01' }, PG)]);
  const dd = [done, done2].sort((x, y) => (x.json && x.json.already ? 1 : 0) - (y.json && y.json.already ? 1 : 0));
  ok(bare.every((d) => d.status === 403 && !!d.json && d.json.code === 'not_pressed') && pg.status === 200 && !!pg.json && pg.json.result.state === 'typed' && dd.every((d) => d.status === 200 && !!d.json && d.json.how === 'done' && d.json.typed === 1) && !dd[0].json.already && dd[1].json.already === true && noId.status === 409 && !!noId.json && noId.json.code === 'fill_changed',
    'r6256 (1): a request with no page verdict (a header-less local call, no bearer) is refused not_pressed at the press, the rows and Done; the page\'s own press types, its Done answers once the pause lifted — and r6326 (4): a second Done at the same moment (another device) answers 200 done too, «already»', { bare: bare.map((d) => d.status), pg: pg.status, done: dd.map((d) => d.json) });
  // r6321 (THE PANEL CARRIES THE DOOR): the panel's Take over IS the live view's own — the window hands its own takeover / hand back
  // handlers in, the panel calls them and sends no request of its own to a takeover door (nothing new behind it)
  const panelSrc = SRC('src/lib/window-fill-panel.js'), winSrc = SRC('src/lib/desktop-app-window.js');
  ok(/mountFillPanel\(winInfo\.content, id, \{ mode: \(\) => windowLiveMode\(\{ lease, viewerTag: myTag \}\), takeOver: \(\) => takeBtn\.onclick\(\), handBack: \(\) => handBtn\.onclick\(\),/.test(winSrc) && !/\/takeover|\/handback/.test(panelSrc) && /await live\.takeOver\(\)/.test(panelSrc) && /if \(tookHere\) \{ tookHere = false;/.test(panelSrc) && /show\(take, !!\(lm && lm\.leased && !lm\.mine/.test(panelSrc) && /if \(m\.type === 'vault-state'\) \{ fillPanel\.vaultState\(m\.state\); return; \}/.test(winSrc),
    'r6321: the panel\'s Take over is the live view\'s own (its takeover and hand-back handlers handed in; no takeover request of the panel\'s own), shown only while the view watches, and handed back at Done / Close when the panel took the window');
  await new Promise((r) => srv.close(r));
  DA.setup(null); WR.setup(null);
}

console.log('⑦ THE WIRING — the fill\'s two end roads through window-live-wiring itself: the LAST live view closed, the window gone');
{
  const express = require('express');
  const WebSocket = require('ws');
  const DA = require('../src/routes/desktop-apps');
  const WRT = require('../src/routes/window-targets');
  const wired = async (WLX, tag) => {
    const ups = [];
    const up = net.createServer((c) => { ups.push(c); c.on('error', () => { }); });   // the stand-in display server: it takes the relay's socket and holds
    await new Promise((r) => up.listen(0, '127.0.0.1', r));
    const rec = { id: 'da-wire', label: 'Sign in — ExampleMail', exec: 'x', state: 'ready', display: ':79', pids: { app: null, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 };
    const viewersFns = [];
    const keeper = { listApps: () => (rec.state === 'ready' ? [rec] : []), get: (id) => (id === rec.id ? rec : null), sessionPids: () => [], x11EnvFor: () => null, registry: () => [], streamTarget: (id) => (id === rec.id && rec.state === 'ready' ? { kind: 'rfb', port: up.address().port } : null), noteInput() { }, list: () => [], onViewers: (fn) => { viewersFns.push(fn); }, setWatchProbe() { } };
    const sessions = new Map([['s1', { agentToken: 'vsst_wire', _browserKey: 'bk-33333333', name: 'alpha', backend: 'claude', backendSessionId: 'conv-wire' }]]);
    const stash = [];
    const deliver = { stashFor: (cid, env) => { stash.push({ cid, text: env.text, source: env.source, kind: env.kind }); return { stored: true }; } };
    const st = stores();
    const todosW = { add: () => ({ id: 'w1' }), get: () => ({ status: 'open' }), setStatus() { }, onStatus() { return () => { }; } };
    const app = express(); app.use(express.json());
    const dataDir = path.join(DIR, 'wire-' + tag); fs.mkdirSync(dataDir, { recursive: true });
    const w = WLX.install({ app, auth: { requestAuthed: () => true }, vnc: { port: 5900 }, keeper, DESKTOP_SINGLETON_ID: 'desktop', dataDir, env: () => ({ PATH: process.env.PATH || '/usr/bin:/bin' }), activeSessions: sessions, serverSetting: () => undefined, broadcast: () => { }, deliver, vault: st.vault, vaultTotp: st.totp, userTodos: todosW, sessionStatusKey: () => 'key-wire', log: QUIET });
    const fill = w.windowFill, eng = w.windowEngine;
    const facts = eng.factsForToken('vsst_wire');
    eng.grantReach('da-wire', { kind: 'session', id: 's1' });
    const srv = http.createServer((q, s) => { s.statusCode = 404; s.end(); });
    srv.on('upgrade', (req, socket, head) => { const id = w.desktopStream.upgradeId(req.url.split('?')[0]); if (id) w.desktopStream.handleUpgrade(req, socket, head, id); else socket.destroy(); });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    // (1) THE LAST LIVE VIEW CLOSED — the person's view is a real socket through the wiring's own desktop stream
    fill.ask(facts, { handle: 'da-wire', plains: [{ label: 'Server', value: PLAIN }] });
    const view = new WebSocket(`ws://127.0.0.1:${srv.address().port}${w.desktopStream.streamPath('da-wire')}?viewer=v-wire-1`);
    const opened = await new Promise((r) => { view.on('open', () => r(true)); view.on('error', () => r(false)); });
    const counted = await until(() => w.desktopStream.connections('da-wire') === 1);
    await press(fill, 'da-wire', 'r1');   // the first press: the span starts (no display here: its typing refused by name)
    const spanOn = eng.fillOpen('da-wire');
    view.close();
    const left = await until(() => w.desktopStream.connections('da-wire') === 0);
    await flush(40);   // the hook runs on the next turn after the viewer left (setImmediate), its end within a few more — read then
    const viewRoad = { opened, counted, spanOn, left, after: eng.fillOpen('da-wire'), sentence: stash[0] ? stash[0].text : null, open: !!fill.openOn('da-wire') };
    if (fill.openOn('da-wire')) await fill.end('da-wire', 'done');
    // (2) THE WINDOW GONE — the keeper's viewers signal after the session ended
    stash.length = 0;
    fill.ask(facts, { handle: 'da-wire', plains: [{ label: 'Server', value: PLAIN }] });
    await press(fill, 'da-wire', 'r1');
    const spanOn2 = eng.fillOpen('da-wire');
    rec.state = 'exited';
    for (const fn of viewersFns) fn('da-wire');
    await flush(40);   // the keeper's signal is synchronous; the end settles within a few turns — read then
    const goneRoad = { spanOn: spanOn2, after: eng.fillOpen('da-wire'), sentence: stash[0] ? stash[0].text : null, source: stash[0] && stash[0].source, kind: stash[0] && stash[0].kind, open: !!fill.openOn('da-wire') };
    if (fill.openOn('da-wire')) await fill.end('da-wire', 'done');
    await new Promise((r) => srv.close(r)); for (const c of ups) c.destroy(); await new Promise((r) => up.close(r));
    try { eng.shutdown(); fill.shutdown(); w.desktopStream.wss.close(); } catch { /* timers only */ }
    DA.setup(null); WRT.setup(null);
    return { viewRoad, goneRoad };
  };
  const WL = require('../src/server/window-live-wiring.js');
  const cure = await wired(WL, 'cure');
  ok(cure.viewRoad.opened && cure.viewRoad.counted && cure.viewRoad.spanOn && cure.viewRoad.left && cure.viewRoad.after === false && !cure.viewRoad.open && /closed the fill panel/.test(cure.viewRoad.sentence || ''),
    'r6256 M6 (a): through the wiring — the LAST live view of the window closed (its socket through the desktop stream) ends the fill: the pause lifts, ONE sentence stashed', cure.viewRoad);
  ok(cure.goneRoad.spanOn && cure.goneRoad.after === false && !cure.goneRoad.open && /the window ended/.test(cure.goneRoad.sentence || '') && cure.goneRoad.source === 'window-request' && cure.goneRoad.kind === 'peer',
    '…and the window GONE (the keeper\'s viewers signal, the session ended) ends it the same way — the sentence a peer entry of the window request\'s road (re-judged at its drain)', cure.goneRoad);
  const WLm = MUT.load('src/server/window-live-wiring.js', anchored(anchored(SRC('src/server/window-live-wiring.js'),
    'if (fill && fill.openOn(id)) setImmediate(', 'if (false && fill) setImmediate(', 'test-window-fill ⑦ the viewer-left hook cut'),
    '  if (fill) keeper.onViewers?.((id) =>', '  if (false && fill) keeper.onViewers?.((id) =>', 'test-window-fill ⑦ the window-gone hook cut'), 'wiring-hooks');
  const red = await wired(WLm, 'red');
  ok(red.viewRoad.spanOn && red.viewRoad.left && red.viewRoad.after === true && red.goneRoad.spanOn && red.goneRoad.after === true, 'RED CONTROL: a wiring without its two fill hooks leaves the window paused after its last view closed and after it ended', { view: red.viewRoad.after, gone: red.goneRoad.after });

  // row B-f7b2: THE ASKER IS A COPY that shows the id of the conversation it was made from: whose card is it, and who is told how the fill ended?
  const byCopy = async (WLX, tag, ownId) => {
    const s = { agentToken: 'vsst_copy', _browserKey: 'bk-44444444', name: 'copy', backend: 'claude', claudeSessionId: 'conv-source', backendSessionId: 'conv-source', _forkRequested: true, _forkSourceId: 'conv-source' };
    const sessions = new Map([['s0', { agentToken: 'vsst_source', name: 'source', backend: 'claude', claudeSessionId: 'conv-source', backendSessionId: 'conv-source' }], ['s1', s]]);
    const rec = { id: 'da-copy', label: 'Sign in — ExampleMail', exec: 'x', state: 'ready', display: ':79', pids: { app: null, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 };
    const keeper = { listApps: () => [rec], get: (id) => (id === rec.id ? rec : null), sessionPids: () => [], x11EnvFor: () => null, registry: () => [], streamTarget: () => null, noteInput() { }, list: () => [], onViewers() { }, setWatchProbe() { } };
    const app = express(), st = stores(), cards = [], told = [], dataDir = path.join(DIR, 'copy-' + tag); fs.mkdirSync(dataDir, { recursive: true });
    const w = WLX.install({ app, auth: { requestAuthed: () => true }, vnc: { port: 5900 }, keeper, DESKTOP_SINGLETON_ID: 'desktop', dataDir, env: () => ({ PATH: process.env.PATH || '/usr/bin:/bin' }), activeSessions: sessions, serverSetting: () => undefined, broadcast: () => { }, vault: st.vault, vaultTotp: st.totp, log: QUIET,
      deliver: { stashFor: (cid) => { told.push(cid); return { stored: true }; } }, userTodos: { add: (key) => { cards.push(key); return { id: 'c1' }; }, get: () => ({ status: 'open' }), setStatus() { }, onStatus() { return () => { }; } } });
    try {
      w.windowEngine.grantReach('da-copy', { kind: 'session', id: 's1' });
      const asked = w.windowFill.ask(w.windowEngine.factsForToken('vsst_copy'), { handle: 'da-copy', plains: [{ label: 'Server', value: PLAIN }] });
      if (ownId) { s.claudeSessionId = ownId; s.backendSessionId = ownId; s._forkRequested = false; }
      await w.windowFill.end('da-copy', 'done');
      return `${asked.ok ? 'asked' : asked.code} · card ${cards.join()} · told ${told.join() || 'nobody'}`;
    } finally { try { w.windowEngine.shutdown(); w.windowFill.shutdown(); w.desktopStream.wss.close(); } catch { /* timers only */ } DA.setup(null); WRT.setup(null); }
  };
  const WLT = SRC('src/server/window-live-wiring.js'), waits = await byCopy(WL, 'waits', null), known = await byCopy(WL, 'known', 'conv-own');
  ok(waits === 'asked · card webui:s1 · told nobody' && known === 'asked · card webui:s1 · told conv-own', 'the card of a copy that waits stands under the copy\'s own page, never with the conversation it was made from, and that one is told nothing; with its own conversation known by the end the copy itself is told', { waits, known });
  const cardRed = await byCopy(MUT.load('src/server/window-live-wiring.js', anchored(WLT, 'return s ? CF.namesOf(s, String(sessionId)).sessionKeys[0] : null; },', 'return s ? `${s.backend}:${s.backendSessionId}` : null; },', 'the card under the id it shows'), 'card-by-the-shown-id'), 'card-red', null);
  const toldRed = await byCopy(MUT.load('src/server/window-live-wiring.js', anchored(WLT, 'const cid = s && CF.namesOf(s, null).conversationKeys[0];', 'const cid = s && s.backendSessionId;', 'the end told to the id it shows'), 'told-by-the-shown-id'), 'told-red', null);
  ok(cardRed === 'asked · card claude:conv-source · told nobody' && toldRed === 'asked · card webui:s1 · told conv-source', 'RED: the id it shows taken for its own: the card stands with the source; the source is told', { cardRed, toldRed });
}

for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 5, label: 'B-47aa window fill ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
