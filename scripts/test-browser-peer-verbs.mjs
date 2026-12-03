#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE COMMANDS A LINKED VIBESPACE MAY SEND (row B-98ea unit 1 commit 1, lane lg-vault-file, 主开发 r6912 / r6919) — src/browser-peer-verbs.js,
// PURE, an ALLOW-LIST of (verb, noun, flags), DEFAULT REFUSE. Fast, in-process:
//   ① every allowed row of the first unit is TAKEN (open / tab new with a web address, read / get / is, click and its kin,
//      type, fill, press one key, keyboard type, back / forward / reload, dialog accept|dismiss, wait with its own forms)
//   ② every NEVER verb is refused BY NAME (a script, sign-in data, a file, the clipboard, batch, the owner's prompts, pointer commands)
//   ③ FLAGS ANYWHERE: every refused flag — a launch, identity, raw-CDP, output or unknown one — is refused at EVERY place (before the
//      verb, between the verb and its noun, after the noun, its `=` form); the row's own flags pass with their own arity only
//   ④ open / tab new take only a web address; a path-shaped word is refused; `fill --vault` and `wait --fn|--function|--js|--eval` by name
//   ⑤ ONE parse: the table's flag predicate is browser-verbs' own, word for word; a row flag that is a GLOBAL flag of the driver has the
//      driver table's arity; `get`'s nouns are the driver's
//   RED: a MUTANT of the product that reads only the word after the verb (the release-style «first word» check) lets a misplaced flag through
// Run: node scripts/test-browser-peer-verbs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('peer-verbs');
const PV = require(path.join(REPO, 'src/browser-peer-verbs.js'));
const BV = require(path.join(REPO, 'src/browser-verbs.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const W = (s) => s.split(' ');   // a command's words (no word here holds a space)
const takes = (argv) => PV.peerVerdict(argv).ok === true;

console.log('① every allowed row of the first unit is TAKEN');
{
  const ALLOWED = ['open https://shop.example.test/orders', 'tab new https://shop.example.test/', 'tab list', 'snapshot', 'snapshot -i', 'snapshot -i -c -d 3', 'snapshot --selector main',
    'read', 'get text @e3', 'get attr @e3 href', 'get title', 'get url', 'get count li', 'is visible @e2', 'is checked #agree', 'click @e7', 'dblclick @e7', 'hover @e7', 'focus @e7', 'check @e7', 'uncheck @e7',
    'scrollintoview @e7', 'select #size M', 'scroll down 400', 'scroll', 'type @e4 hello', 'fill @e4 a.person@example.test', 'press Enter', 'press a', 'keyboard type hello', 'back', 'forward', 'reload',
    'dialog accept', 'dialog accept yes', 'dialog dismiss', 'wait 1500', 'wait #done', 'wait --text Ready', 'wait --url https://shop.example.test/done', 'wait --load networkidle', 'wait --load load'];
  const bad = ALLOWED.filter((c) => !takes(W(c)));
  ok(bad.length === 0, `${ALLOWED.length} allowed commands are taken`, bad.map((c) => [c, PV.peerVerdict(W(c)).why]));
  ok(Object.keys(PV.ROWS).length === 24 && JSON.stringify(PV.offeredVerbs()) === JSON.stringify(Object.keys(PV.ROWS)), `the table holds ${Object.keys(PV.ROWS).length} verbs (the first unit's text verbs), the list a side states (offeredVerbs)`);
}

console.log('② every NEVER verb is refused by name');
{
  const NEVER = ['eval document.cookie', 'cookies', 'storage local', 'state save x', 'network requests', 'clipboard read', 'set viewport 1 1', 'upload @e1 x.txt', 'download @e1 x', 'pdf out.pdf',
    'screenshot', 'batch', 'passkey status', 'permission geolocation allow', 'answer 1 2', 'surfaces', 'site-reset shop.example.test', 'mouse move 1 1', 'drag @e1 @e2', 'console', 'errors'];
  const wrong = NEVER.map((c) => [c, PV.peerVerdict(W(c))]).filter(([c, v]) => v.ok || v.code !== 'peer_verb_refused' || !v.why.includes(PV.NEVER[W(c)[0]]));
  ok(wrong.length === 0, `${NEVER.length} never-verbs are refused, each with its own reason`, wrong);
  const unknown = ['connect 9222', 'session list', 'profiles', 'install', 'chat hello', 'webmcp', 'login x', 'frame main', 'window new', 'find text x', 'highlight @e1', 'close', 'a11y'];
  ok(unknown.every((c) => !takes(W(c))), 'every other verb (the driver\'s or VibeSpace\'s own) is not offered', unknown.filter((c) => takes(W(c))));
}

console.log('③ FLAGS ANYWHERE: a refused flag is refused at every place; the row\'s own flags pass with their arity only');
{
  const REFUSED = ['--headed', '--json', '--session', '--cdp', '--init-script', '--enable', '--executable-path', '--profile', '--args', '--proxy', '--config', '--allow-file-access', '--zz-unknown', '-x', '--'];
  const places = (f) => [`${f} click @e1`, `click ${f} @e1`, `click @e1 ${f}`, `click @e1 ${f}=1`, `open ${f} https://shop.example.test/`, `open https://shop.example.test/ ${f}`, `get text @e1 ${f}`, `wait ${f} 100`];
  const leaks = REFUSED.flatMap((f) => places(f).filter((c) => !c.includes('=1') || f !== '--').filter((c) => takes(W(c))));
  ok(leaks.length === 0, `${REFUSED.length} refused flags × ${places('--x').length} places: none passes`, leaks);
  const launch = PV.peerVerdict(W('click @e1 --executable-path'));
  ok(!launch.ok && /which browser runs or how it starts/.test(launch.why), 'a launch flag (the driver\'s own list) is named as the owner\'s decision', launch);
  ok(!takes(W('wait --text')) && !takes(W('wait --url --text Ready')) && !takes(W('wait --load nope')) && takes(W('wait --text Ready')) && !takes(W('wait --text=Ready')),
    'a value flag needs its value (not a flag), --load names a load state; its value is the NEXT word (r7748 (b): never «--flag=value»; the table has no word flag since «snapshot» left it, r8087)');
  ok(!takes(W('-i snapshot')) && !takes(W('--json get title')), 'no flag stands before the verb');
}

console.log('④ web addresses only; no path; the vault and a script by name');
{
  const NOT = ['open file:///etc/passwd', 'open /etc/passwd', 'open javascript:alert(1)', 'open about:blank', 'open chrome://settings', 'open shop.example.test', 'tab new data:text/html,x', 'type /home/x hello',
    'click ~/x', 'fill @e1 ../x', 'wait /tmp/x', 'press Control+v', 'press Meta+a', 'select #size'];
  ok(NOT.every((c) => !takes(W(c))), 'a non-web address, a path-shaped word, a modifier key form and a missing word are refused', NOT.filter((c) => takes(W(c))));
  const vault = PV.peerVerdict(W('fill @e1 --vault entry/password')), fn = PV.peerVerdict(W('wait --fn window.x'));
  ok(!vault.ok && /vault fill/.test(vault.why) && !fn.ok && /script/.test(fn.why) && !takes(W('wait --function=x')) && !takes(W('wait --js x')) && !takes(W('wait --eval x')), '`fill --vault` and `wait --fn|--function|--js|--eval` are refused by name', [vault, fn]);
  ok(!takes([]) && !takes(Array(33).fill('read')) && !takes(['type', '@e1', 'x'.repeat(4001)]) && !takes(['type', '@e1', 'a\u0007b']) && !takes('read'), 'an empty, an over-long, an over-size word, a control character and a non-list are refused');
}

console.log('⑤ ONE parse with the driver\'s table');
{
  const line = src('src/browser-verbs.js').split('\n').find((l) => l.startsWith('const isFlag = '));
  const mine = src('src/browser-peer-verbs.js').split('\n').find((l) => l.startsWith('const isFlag = '));
  ok(!!line && !!mine && mine.startsWith(line.trim()), 'the flag predicate is browser-verbs\' own line, word for word', { line, mine });
  const rowFlags = Object.values(PV.ROWS).flatMap((r) => [r, ...Object.values(r.sub || {})]).flatMap((r) => Object.entries(r.flags || {}));
  const arity = rowFlags.filter(([f, n]) => (BV.VALUE_FLAGS.includes(f) && n !== 1) || (BV.BOOL_FLAGS.includes(f) && n !== 0));
  ok(arity.length === 0, `each row flag that is a GLOBAL flag of the driver has the driver table's arity (${rowFlags.length} row flags)`, arity);
  ok(Object.keys(PV.ROWS.get.sub).every((n) => BV.GET_NOUNS.includes(n)), '`get`\'s nouns are the driver\'s own (GET_NOUNS)');
}

console.log('⑥ 主开发 r7748 — a paste is refused BY NAME; a value flag is two words (the measure: box row 2236)');
{
  const PASTE = ['press Control+v', 'press Control+V', 'press Ctrl+v', 'press Meta+v', 'press ControlOrMeta+v', 'press Meta+KeyV', 'press Shift+Insert', 'press shift+insert',
    'keyboard press Control+v', 'keyboard down Meta+v', 'keydown Control+v', 'keyup Shift+Insert', 'key Control+v'];
  const notNamed = PASTE.filter((c) => { const v = PV.peerVerdict(W(c)); return v.ok || v.why !== PV.PASTE_WHY; });
  ok(notNamed.length === 0, `(a) every paste form (${PASTE.length}: the control and the meta chord with v, shift with insert, on press, key, keydown, keyup and keyboard) is refused BY NAME — «${PV.PASTE_WHY}»`, notNamed);
  const other = PV.peerVerdict(W('press Control+a')), held = PV.peerVerdict(W('keydown Control')), typed = PV.peerVerdict(['type', '#f', 'Control+v']);
  ok(!other.ok && /one key, no modifier/.test(other.why) && !held.ok && /held key/.test(held.why) && typed.ok && !PV.pastes('Control') && !PV.pastes('v') && !PV.pastes('Alt+v'),
    '(a) another chord keeps its own words («one key, no modifier»), a held key is refused by name, and the TEXT «Control+v» typed into a field is words, not a key', [other.why, held.why, typed]);
  const VALUE = Object.entries(PV.ROWS).flatMap(([verb, r]) => Object.entries(r.flags || {}).filter(([, n]) => n === 1).map(([f]) => [verb, f]));
  const val = (verb, f) => (verb === 'wait' && f === '--load' ? 'load' : /depth|^-d$/.test(f) ? '2' : verb === 'wait' && f === '--url' ? '**/page' : verb === 'wait' ? 'Ready' : '#a');
  const eqTaken = VALUE.filter(([verb, f]) => { const v = PV.peerVerdict([verb, `${f}=${val(verb, f)}`]); return v.ok || !/two words/.test(v.why); });
  const splitRefused = VALUE.filter(([verb, f]) => !takes([verb, f, val(verb, f)]));
  ok(VALUE.length >= 3 && eqTaken.length === 0 && splitRefused.length === 0, `(b) every value flag of the table (${VALUE.map(([v, f]) => `${v} ${f}`).join(', ')}) is refused in its «=» form, «as two words», and taken as two words`, { eqTaken, splitRefused });
  const M2 = mutantCopies('peer-verbs-r7748', REPO);
  try {
    const s = src('src/browser-peer-verbs.js');
    const noPaste = anchored(s, "  if (KEY_VERBS.includes(verb) && !(verb === 'keyboard' && TEXT_SUBS.includes(argv[1])) && argv.slice(1).some(pastes)) return no(PASTE_WHY);", '  if (false) return no(PASTE_WHY);', 'r7748-no-paste-line');
    const noEq = anchored(s, "        if (w.includes('=')) return no(`write ${name} and its value as two words", "        if (false) return no(`write ${name} and its value as two words", 'r7748-no-equals-line')
      .replace('        const val = argv[++i];\n', "        const val = w.includes('=') ? w.slice(w.indexOf('=') + 1) : argv[++i];\n");
    const MP = M2.load('src/browser-peer-verbs.js', noPaste, 'r7748-no-paste'), ME = M2.load('src/browser-peer-verbs.js', noEq, 'r7748-no-equals');
    const mp = PASTE.filter((c) => MP.peerVerdict(W(c)).why !== MP.PASTE_WHY);
    ok(mp.length > 0, `RED (the table without the paste line): ${mp.length} paste form(s) are no longer refused by name — the leg above reads each`, mp.slice(0, 4));
    ok(ME.peerVerdict(W('wait --url=**/page')).ok && ME.peerVerdict(W('wait --text=Ready')).ok, 'RED (the table without the two-words line): the equals forms are admitted again (box row 2236: the driver read «wait --text=Ready» otherwise)');
  } finally { try { fs.rmSync(M2.dir, { recursive: true, force: true }); } catch { } }
}

console.log('⑦ 主开发 r7818 — a form field\'s value never crosses; this machine\'s own network is refused by name (the accident guard); keyboard type\'s text is words');
{
  const gv = PV.peerVerdict(W('get value #f')), gvRef = PV.peerVerdict(W('get value @e4'));
  ok(!gv.ok && gv.why === PV.FIELD_WHY && !gvRef.ok && gvRef.why === PV.FIELD_WHY && !Object.prototype.hasOwnProperty.call(PV.ROWS.get.sub, 'value'),
    `(1) «get value» left the table and is refused BY NAME — «${PV.FIELD_WHY}»`, [gv, gvRef]);
  // 主开发 r8087 (1) → row B-98ea unit (3): «snapshot» left the table (box row 2329: the page's tree carried a filled field's live value)
  // and came BACK with the function its reply crosses by (peerReply's «tree» rule, ⑧): every form is admitted again
  const SNAP = ['snapshot', 'snapshot -i', 'snapshot --interactive', 'snapshot -c', 'snapshot --compact', 'snapshot -d 1', 'snapshot --depth 1', 'snapshot -s #a', 'snapshot --selector #a', 'snapshot -i -c -d 3'];
  const snapRefused = SNAP.filter((c) => !takes(W(c)));
  ok(snapRefused.length === 0 && !Object.prototype.hasOwnProperty.call(PV.NEVER, 'snapshot') && PV.REPLY_RULES.snapshot === 'tree' && !takes(W('snapshot --selector=#a')),
    `(1) «snapshot» is back (${SNAP.length} forms admitted; the equals form still «as two words»), its reply crossing only by the «tree» rule (⑧)`, snapRefused);
  const LOCAL = ['http://localhost/', 'http://LOCALHOST/json', 'http://localhost./', 'https://a.localhost/x', 'http://127.0.0.1/', 'http://127.1/', 'http://2130706433/',
    'http://0x7f.1/', 'http://0x7f000001/', 'http://0177.0.0.1/', 'http://127.0.0.1./', 'http://0/', 'http://0.0.0.0/', 'http://[::1]/', 'http://[0:0:0:0:0:0:0:1]/', 'http://[::ffff:127.0.0.1]/',
    'http://[::ffff:7f00:1]/', 'http://[::127.0.0.1]/', 'http://169.254.169.254/latest/', 'http://[fe80::1]/', 'http://10.0.0.1/', 'http://172.16.5.4/', 'http://192.168.1.1/', 'http://[fd00::1]/', 'http://100.64.0.1/'];
  const notNamed = LOCAL.flatMap((u) => [['open', u], ['tab', 'new', u]]).filter((c) => { const v = PV.peerVerdict(c); return v.ok || v.why !== PV.LOCAL_WHY; });
  ok(notNamed.length === 0, `(2) THE ACCIDENT GUARD: ${LOCAL.length} addresses of this machine's own network — localhost and its forms; loopback, link-local and private literals dotted, as one number, hex, octal, short, with a trailing dot, upper case, IPv6 and its mapped and compatible forms — refused BY NAME on open and tab new («${PV.LOCAL_WHY}»)`, notNamed.map((c) => c.join(' ')));
  const PUBLIC = ['https://shop.example.test/', 'http://8.8.8.8/', 'https://[2606:4700::1111]/', 'https://localhost.example.test/', 'https://my-localhost.test/'];
  ok(PUBLIC.every((u) => takes(['open', u])), '(2) …a public address or a name that only LOOKS local is not refused — the guard judges the host as written, never by a guess', PUBLIC.filter((u) => !takes(['open', u])));
  // 主开发 r8057 (2): the forms that had no leg — each refused because the judge reads the host the PARSER reads (Chrome's reading), never
  // the raw word: pinned here with the host it reads, so a later guard that read the raw word is red (the RED below reads it)
  const V6_MORE = { 'http://[::]/': '::', 'http://[fc00::1]/': 'fc00::1' };
  const BY_PARSE = { 'http://127.0.0.1:9222/': '127.0.0.1', 'http://localhost:9222/json': 'localhost', 'http://%31%32%37.0.0.1/': '127.0.0.1', 'http://%6c%6f%63%61%6c%68%6f%73%74/': 'localhost',
    'http://１２７.０.０.１/': '127.0.0.1', 'http://０Ｘｃ０．０２５０．０１/': '192.168.0.1' };
  const PARSED = { ...V6_MORE, ...BY_PARSE };
  const parsedBad = Object.entries(PARSED).filter(([u, h]) => PV.hostOf(u) !== h || [['open', u], ['tab', 'new', u]].some((c) => { const v = PV.peerVerdict(c); return v.ok || v.why !== PV.LOCAL_WHY; }));
  ok(parsedBad.length === 0, `(2) …and the forms only the PARSED host names (${Object.keys(PARSED).length}): the unspecified v6 address, a unique-local one, a debugging PORT on the loopback (the likeliest accident of all), a percent-escaped host, full-width digits and the full-width stop — each refused BY NAME on open and tab new, and the judge reads the host the parser reads (pinned per form)`, parsedBad.map(([u, h]) => `${u} → ${PV.hostOf(u)} (want ${h})`));
  const USERINFO = ['http://user@127.0.0.1/', 'http://shop.example.test@127.0.0.1/', 'http://a:b@localhost/'];
  const uiTaken = USERINFO.filter((u) => { const v = PV.peerVerdict(['open', u]); return v.ok || !/^only a web address/.test(v.why); });
  ok(uiTaken.length === 0, `(2) the userinfo form (${USERINFO.length}: a name — or a public-looking name — before «@», this machine after it) is refused: the web-address shape takes no «@» before the path`, uiTaken);
  // 主开发 r8057 (1): an address with the web shape that does not PARSE — the readers' examples — refused BY NAME with its own reason
  const UNPARSED = ['http://[::1/', 'http://shop.example.test:99999/', 'http://1.2.3.256/', 'http://[fe80::1%25eth0]/', 'http://127.0.0.1%2F/', 'http://4294967296/'];
  const unparsedBad = UNPARSED.filter((u) => PV.hostOf(u) !== null || [['open', u], ['tab', 'new', u]].some((c) => { const v = PV.peerVerdict(c); return v.ok || v.why !== PV.UNPARSED_WHY; }));
  ok(unparsedBad.length === 0, `(1′) an address with the web shape that does not PARSE (${UNPARSED.length}: an unclosed bracket, a port out of range, a fourth number over 255, a zone id in a bracket, an escaped slash in the host, a number past 32 bits) is refused BY NAME on open and tab new — «${PV.UNPARSED_WHY}»`, unparsedBad);
  const EF = require(path.join(REPO, 'src/egress-fence.js')), AVM = require(path.join(REPO, 'src/address-verdict.js'));
  ok(EF.addressVerdict === AVM.addressVerdict && /^const AV = require\('\.\/address-verdict\.js'\);/m.test(src('src/browser-peer-verbs.js')) && /AV\.addressVerdict\(h\)/.test(src('src/browser-peer-verbs.js')) && !/function addressVerdict\(/.test(src('src/browser-peer-verbs.js')) && !/function addressVerdict\(/.test(src('src/egress-fence.js')),
    '(2) ONE judge: the egress fence\'s addressVerdict IS the address module\'s (the same function, not a copy), and the table calls that module — neither file holds a verdict of its own');
  const kt = PV.peerVerdict(['keyboard', 'type', 'Control+v']), kp = PV.peerVerdict(['keyboard', 'press', 'Control+v']);
  ok(kt.ok && !kp.ok && kp.why === PV.PASTE_WHY, '(3) `keyboard type Control+v` is WORDS (typed, never a chord — box row 2250: keyboard type logs an input, no keydown); `keyboard press Control+v` stays a paste refused by name', [kt, kp]);
  // 主开发 r8057 (3): the exemption reaches ONLY the table's own `keyboard type` — «inserttext» (no row of the table) inherits none
  const KBP = [['keyboard', 'press', 'Control+v'], ['keyboard', 'down', 'Meta+v'], ['keyboard', 'inserttext', 'Control+v'], ['keyboard', 'inserttext', 'Shift+Insert']];
  const PRP = [['press', 'Control+v'], ['press', 'Shift+Insert'], ['press', 'Meta+v']];
  const exemptBad = [...KBP, ...PRP].filter((c) => PV.peerVerdict(c).why !== PV.PASTE_WHY);
  ok(exemptBad.length === 0, `(3) the exemption reaches ONLY \`keyboard type\`: a paste word on every other keyboard sub (${KBP.length}, «inserttext» among them) and on press (${PRP.length}) is refused BY NAME`, exemptBad.map((c) => c.join(' ')));
  const M3 = mutantCopies('peer-verbs-r7818', REPO);
  try {
    const s0 = src('src/browser-peer-verbs.js');
    const noGuard = anchored(s0, "  if (kind === URL_) return !WEB_URL.test(w) ? 'only a web address (http or https) is opened through a linked VibeSpace' : hostOf(w) === null ? UNPARSED_WHY : localHost(w) ? LOCAL_WHY : null;", "  if (kind === URL_) return !WEB_URL.test(w) ? 'only a web address (http or https) is opened through a linked VibeSpace' : hostOf(w) === null ? UNPARSED_WHY : null;", 'r7818-no-guard');
    const MG = M3.load('src/browser-peer-verbs.js', noGuard, 'r7818-no-guard');
    const leak = LOCAL.filter((u) => MG.peerVerdict(['open', u]).ok);
    ok(leak.length === LOCAL.length, `RED (the table without the guard): every one of the ${LOCAL.length} addresses is admitted again — the leg above reads each`, leak.length);
    // r8057 (1): the release's line — the guard's catch admitted a word the parser throws on
    const noParse = anchored(s0, "hostOf(w) === null ? UNPARSED_WHY : localHost(w) ? LOCAL_WHY : null;", "localHost(w) ? LOCAL_WHY : null;", 'r8057-no-parse-refusal');
    const MU = M3.load('src/browser-peer-verbs.js', noParse, 'r8057-no-parse-refusal');
    const back = UNPARSED.filter((u) => MU.peerVerdict(['open', u]).ok);
    ok(back.length === UNPARSED.length, `RED (the release's line, no parse refusal): every one of the ${UNPARSED.length} addresses that do not parse is admitted again — the leg (1′) reads each`, back);
    // r8057 (2): a guard that read the RAW word (the host as typed, up to the first / ? #) — the forms only the parser names come back
    const raw = anchored(s0, "  return String(u.hostname || '').replace(", "  return String(w.replace(/^https?:\\/\\//i, '').split(/[/?#]/)[0]).replace(", 'r8057-raw-word');
    const MR = M3.load('src/browser-peer-verbs.js', raw, 'r8057-raw-word');
    const rawLeak = Object.keys(BY_PARSE).filter((u) => MR.peerVerdict(['open', u]).ok);
    ok(rawLeak.length === Object.keys(BY_PARSE).length, `RED (a guard reading the raw word): every one of the ${Object.keys(BY_PARSE).length} forms only the parsed host names (a port, a percent-escape, full-width digits) is admitted again — the leg (2) reads each`, rawLeak);
    // r8057 (3): the exemption widened — to every keyboard sub, or to press
    const allKb = anchored(s0, "!(verb === 'keyboard' && TEXT_SUBS.includes(argv[1]))", "!(verb === 'keyboard')", 'r8057-every-keyboard-sub');
    const pressToo = anchored(s0, "!(verb === 'keyboard' && TEXT_SUBS.includes(argv[1]))", "!((verb === 'keyboard' && TEXT_SUBS.includes(argv[1])) || verb === 'press')", 'r8057-press-exempt');
    const MK = M3.load('src/browser-peer-verbs.js', allKb, 'r8057-every-keyboard-sub'), MPr = M3.load('src/browser-peer-verbs.js', pressToo, 'r8057-press-exempt');
    const kbLost = KBP.filter((c) => MK.peerVerdict(c).why !== MK.PASTE_WHY), prLost = PRP.filter((c) => MPr.peerVerdict(c).why !== MPr.PASTE_WHY);
    ok(kbLost.length === KBP.length && prLost.length === PRP.length, `RED (the exemption widened): exempting every keyboard sub loses the paste reason on ${kbLost.length} of ${KBP.length} forms, exempting press on ${prLost.length} of ${PRP.length} — the leg (3) reads each`, { kbLost, prLost });
  } finally { try { fs.rmSync(M3.dir, { recursive: true, force: true }); } catch { } }
}

console.log('⑧ row B-98ea unit (3) — the reply that may cross: every row by its rule; the page\'s tree with its fields\' values taken out (built on box rows 2367 and 2374)');
{
  // THE LISTING AS THE DRIVER PRINTS IT (agent-browser 0.38.2) — each line's shape as measured (box row 2367 ⑤, box row 2374 ⑥: a text
  // area's next lines at COLUMN NOUGHT, a list box's «selected», a scoped form printing a chosen option twice, a long name CUT at 100)
  const M = { t: 'tmark0a1b2c3d', s: 'smark0a1b2c3d', c: 'cmark0a1b2c3d', n: '71234', a: 'amark0a1b2c3d', b: 'bmark0a1b2c3d', e: 'emark0a1b2c3d', u: 'umark0a1b2c3d',
    nm: 'nmark0a1b2c3d', z: 'zmark0a1b2c3d', sl: '7319', dt: '2031-04-05', co: '#3c6e91', h: 'hmark0a1b2c3d', f: 'fmark0a1b2c3d', link: 'linkmark0a1b2c3d' };
  const DOTS = '•••••••••••••', LIST = ['Shopping0a1b2c3d', '- eggs0a1b2c3d', '  - milk0a1b2c3d', '- button "Pay" [ref=e5]'], LONG = 'lmark0a1b2c3d' + ' word'.repeat(40);
  const CUT = LONG.slice(0, 100);
  const LISTING = [
    '- form', '  - LabelText', '    - StaticText "Text "', `    - textbox "Text" [ref=e9]: ${M.t}`, `      - StaticText "${M.t}"`,
    '  - LabelText', '    - StaticText "Secret "', `    - textbox "Secret" [ref=e10]: ${DOTS}`, `    - StaticText "${DOTS}"`,   // the dots' copy BESIDE the box (the plain form on a page with no label)
    `  - searchbox "Search" [ref=e11]: ${M.s}`, `    - StaticText "${M.s}"`, `  - combobox "Pick" [ref=e12]: ${M.c}`,
    '  - combobox "Choose" [expanded=false, ref=e13]: two', '    - MenuListPopup', '      - option "one" [ref=e19]', '      - option "two" [selected, ref=e20]',
    '  - listbox "Colours" [ref=e40]', '    - option "red" [ref=e41]', '    - option "green" [selected, ref=e42]',
    `  - spinbutton "Count" [ref=e14]: ${M.n}`,
    '  - LabelText', `    - textbox "Notes" [ref=e15]: ${M.a}`, M.b, '      - generic', `        - StaticText "${M.a}"`, '        - LineBreak "\\n"', `        - StaticText "${M.b}"`,
    `  - textbox "Marked region" [ref=e1]: ${M.e}`, `  - generic "${M.u}" [ref=e2] editable [contenteditable]: ${M.u}`, `    - StaticText "${M.u}"`,
    `    - link "${M.link}" [ref=e33]`,
    `  - generic "${CUT}" [ref=e34] editable [contenteditable]: ${LONG}`,
    `  - textbox "Name ${M.nm}" [ref=e3]: ${M.nm}`, `  - textbox [ref=e4]: ${M.z}`, '  - checkbox "Agree" [checked=true, ref=e5]',
    `  - slider "Level" [ref=e16]: ${M.sl}`, `  - Date "When": ${M.dt}`, `  - ColorWell "Colour": ${M.co}`, `  - textbox "Shadow" [ref=e18]: ${M.h}`,
    '  - Iframe "Framed form" [ref=e8]', `    - textbox "Framed" [ref=e24]: ${M.f}`, '  - link "Next" [ref=e31]:', '    - /url: /next',
    '- option "two" [selected, ref=e20]', '- textbox "Empty" [ref=e30]',
  ].join('\n');
  const REFS = { e9: { name: 'Text', role: 'textbox' }, e10: { name: 'Secret', role: 'textbox' }, e11: { name: 'Search', role: 'searchbox' }, e12: { name: 'Pick', role: 'combobox' },
    e13: { name: 'Choose', role: 'combobox' }, e19: { name: 'one', role: 'option' }, e20: { name: 'two', role: 'option' }, e40: { name: 'Colours', role: 'listbox' }, e41: { name: 'red', role: 'option' },
    e42: { name: 'green', role: 'option' }, e14: { name: 'Count', role: 'spinbutton' }, e15: { name: 'Notes', role: 'textbox' }, e1: { name: 'Marked region', role: 'textbox' },
    e2: { name: M.u, role: 'generic' }, e33: { name: M.link, role: 'link' }, e34: { name: CUT, role: 'generic' }, e3: { name: `Name ${M.nm}`, role: 'textbox' }, e4: { name: '', role: 'textbox' },
    e5: { name: 'Agree', role: 'checkbox' }, e16: { name: 'Level', role: 'slider' }, e18: { name: 'Shadow', role: 'textbox' }, e8: { name: 'Framed form', role: 'Iframe' },
    e24: { name: 'Framed', role: 'textbox' }, e31: { name: 'Next', role: 'link' }, e30: { name: 'Empty', role: 'textbox' } };
  const LIFE = { effectiveLaunch: { browserLaunched: true, engine: 'chrome', launchHash: 6515030230003494878 }, launched: false, reused: true, saveStatus: 'not_attempted' };
  const REPLY = (over = {}, top = {}) => JSON.stringify({ success: true, data: { lifecycle: LIFE, origin: 'http://shop.example.test/fields', refs: REFS, removedRefs: ['e7'], snapshot: LISTING, ...over }, error: null, ...top });
  const r0 = PV.peerReply(['snapshot'], REPLY());
  const j0 = r0.ok ? JSON.parse(r0.out) : null, L0 = j0 ? j0.data.snapshot : '', lines0 = L0.split('\n'), refs0 = j0 ? j0.data.refs : {};
  const HIDDEN = [M.t, M.s, M.c, M.n, M.a, M.b, M.e, M.u, M.z, M.sl, M.dt, M.co, M.h, M.f, M.link, 'lmark0a1b2c3d'];
  const crossed = HIDDEN.filter((m) => L0.includes(m) || JSON.stringify(refs0).includes(m));
  ok(r0.ok && crossed.length === 0 && !L0.includes('•') && !/: two$/m.test(L0) && !L0.includes('selected') && !L0.includes('"Pay"'),
    `(a) every value the measure found is taken out of the tree and its refs — a text box, a search box, a combo box with a list and a select's choice, a list box's choice (wherever the option stands — the scoped form prints it twice), a spin button, a text area's two lines (its next line at column nought), both editable regions (a link inside one: MUST 2), a long text whose name the driver cut (r8518 (v)), a field with no label, a slider, a date, a colour, a shadow tree's field and a frame's — and a masked box's dots`, { crossed, out: String(r0.out || r0.why).slice(0, 600) });
  ok(r0.ok && lines0.includes(`    - textbox "Notes" [ref=e15]: ${PV.VALUE_MARK}`) && lines0.includes(`  - generic "${PV.VALUE_MARK}" [ref=e2] editable [contenteditable]: ${PV.VALUE_MARK}`)
    && lines0.includes(`  - generic "${PV.VALUE_MARK}" [ref=e34] editable [contenteditable]: ${PV.VALUE_MARK}`) && lines0.includes(`    - textbox "Secret" [ref=e10]: ${PV.VALUE_MARK}`) && lines0.includes('- textbox "Empty" [ref=e30]'),
    `(b) ONE closed word «${PV.VALUE_MARK}» stands where a value stood — never a length, the same for every field; a name that IS the value, or its beginning on an editable node, goes with it; an empty field gets no mark`, lines0.filter((l) => l.includes(PV.VALUE_MARK)));
  ok(r0.ok && lines0.includes('      - option "two" [ref=e20]') && lines0.includes('    - option "green" [ref=e42]') && lines0.includes('- option "two" [ref=e20]') && lines0.includes('  - checkbox "Agree" [checked=true, ref=e5]')
    && lines0.includes(`  - textbox "Name ${M.nm}" [ref=e3]: ${PV.VALUE_MARK}`) && lines0.includes('    - /url: /next') && lines0.includes('  - Iframe "Framed form" [ref=e8]') && lines0.includes(`  - spinbutton "Count" [ref=e14]: ${PV.VALUE_MARK}`),
    '(c) the page\'s own words stay: the options of a select and a list box (their «selected» mark goes wherever they stand), a box\'s ticked state (r8464), a label the page wrote from what was typed (page text, as ruled), the page\'s links and frames', lines0.slice(0, 60));
  ok(r0.ok && JSON.stringify(Object.keys(refs0)) === JSON.stringify(Object.keys(REFS)) && refs0.e2.name === PV.VALUE_MARK && refs0.e33.name === PV.VALUE_MARK && refs0.e33.role === 'link' && refs0.e34.name === PV.VALUE_MARK
    && refs0.e3.name === `Name ${M.nm}` && refs0.e20.name === 'two' && refs0.e9.name === 'Text' && j0.data.origin === 'http://shop.example.test/fields' && JSON.stringify(j0.data.removedRefs) === '["e7"]',
    '(d) the refs table keeps every ref and every role (an agent still fills and clicks by them); a name that IS a taken value goes there too, and so does the name of every node hidden under a value node (MUST 2)', refs0);
  // r8474 MUST 1, on the measured shape (box row 2374 ⑥: a text area's next lines at COLUMN NOUGHT, untrimmed): a TYPED LIST — one line
  // looking like a node of the top level, one indented like a child, one copying a real line with a ref the table gives another role
  const TYPED = ['Shopping0a1b2c3d', '- eggs0a1b2c3d', '  - milk0a1b2c3d', '- button "Pay" [ref=e5]'];
  const PLAIN_LIST = ['- form', '  - LabelText', `    - textbox "Notes" [ref=e15]: ${TYPED[0]}`, ...TYPED.slice(1), '      - generic', `        - StaticText "${TYPED[0]}"`, '  - textbox "After" [ref=e50]: aftermark0a1b2c3d'].join('\n');
  const I_LIST = [`- textbox "Notes" [ref=e15]: ${TYPED[0]}`, ...TYPED.slice(1), '- combobox "Choose" [expanded=false, ref=e13]: two', '  - option "two" [selected, ref=e20]', '- checkbox "Agree" [checked=true, ref=e5]'].join('\n');
  const LREFS = { e15: { name: 'Notes', role: 'textbox' }, e50: { name: 'After', role: 'textbox' }, e13: { name: 'Choose', role: 'combobox' }, e20: { name: 'two', role: 'option' }, e5: { name: 'Agree', role: 'checkbox' } };
  const rpl = PV.peerReply(['snapshot'], REPLY({ snapshot: PLAIN_LIST, refs: LREFS })), ril = PV.peerReply(['snapshot', '-i'], REPLY({ snapshot: I_LIST, refs: LREFS }));
  const il = ril.ok ? JSON.parse(ril.out).data.snapshot : '';
  ok(!rpl.ok && rpl.code === 'tree_unreadable' && /cannot place/.test(rpl.why) && ril.ok && !/eggs|milk|Shopping|"Pay"|selected/.test(il) && il.split('\n')[0] === `- textbox "Notes" [ref=e15]: ${PV.VALUE_MARK}` && il.includes('- combobox "Choose" [expanded=false, ref=e13]: ' + PV.VALUE_MARK) && il.includes('- checkbox "Agree" [checked=true, ref=e5]'),
    '(a2) MUST 1 — a text area\'s typed list never closes its value on its shape: in the interactive form (every real line names its ref) its lines are hidden and the next named node stands; in a form with unnamed lines a line it cannot place refuses the WHOLE tree by name', { plain: rpl, il });
  // A REPLY IT CANNOT READ, OR PAST THE LOOP's FIGURE, DOES NOT CROSS — refused BY NAME, never passed on as it came
  const BAD = {
    'not JSON': 'textbox "Text": x', 'two JSON lines': `${REPLY()}\n${REPLY()}`, 'a field it does not know': REPLY({ values: { e9: 'x' } }),
    'a top-level field it does not know (r8474 (a))': REPLY({}, { extra: { e9: M.t } }), 'a successful reply carrying an error': REPLY({}, { error: 'x' }),
    'a removed-refs field of another shape (r8474 (a))': REPLY({ removedRefs: [M.t] }), 'a lifecycle carrying text': REPLY({ lifecycle: { note: 'x'.repeat(200) } }),
    'a refs entry of another shape': REPLY({ refs: { e9: { name: 'Text', role: 'textbox', value: M.t } } }), 'no listing': REPLY({ snapshot: undefined }),
    'a name left open': REPLY({ snapshot: '- textbox "Text [ref=e9]: x' }), 'a bracket left open': REPLY({ snapshot: '- textbox "Text" [ref=e9: x' }),
    'a first line that is no node': REPLY({ snapshot: 'x\n- textbox "Text" [ref=e9]: y' }), 'a failure carrying data': JSON.stringify({ success: false, data: { snapshot: LISTING }, error: 'x' }),
  };
  const passed = Object.entries(BAD).filter(([, out]) => { const r = PV.peerReply(['snapshot'], out); return r.ok || r.code !== 'tree_unreadable'; }).map(([k]) => k);
  const fail = PV.peerReply(['snapshot'], JSON.stringify({ success: false, data: null, error: 'Element not found' }));
  ok(passed.length === 0 && fail.ok, `(e) a reply it cannot read whole does NOT cross — ${Object.keys(BAD).length} shapes refused by name (tree_unreadable); a failure with no data crosses as the driver's own words`, passed);
  // r8474 (b): THE LOOP — a tree past the scrub's own on-loop figure is refused by name, never parsed; the function's time measured
  const pad = (bytes) => { const rows = []; let k = 0; while (rows.join('\n').length < bytes) { rows.push(`  - textbox "Field ${k}" [ref=e${1000 + k}]: v${k}`); k++; if (rows.length % 512 === 0 && rows.join('\n').length >= bytes) break; } return rows.join('\n'); };
  const big = REPLY({ snapshot: pad(PV.TREE_ON_LOOP_MAX + 1024) }), justUnder = REPLY({ snapshot: pad(PV.TREE_ON_LOOP_MAX - 2048).slice(0, PV.TREE_ON_LOOP_MAX - 4096) });
  const rb = PV.peerReply(['snapshot'], big);
  const t0 = process.hrtime.bigint(); const ru = PV.peerReply(['snapshot'], justUnder); const msUnder = Number(process.hrtime.bigint() - t0) / 1e6;
  const four = pad(4 * 1024 * 1024); const t1 = process.hrtime.bigint(); PV.takeValues(four, {}); const msFour = Number(process.hrtime.bigint() - t1) / 1e6;
  ok(!rb.ok && rb.code === 'tree_too_large' && ru.ok && msUnder < 250,
    `(b) the hub's loop: a tree past ${PV.TREE_ON_LOOP_MAX / 1024} KiB (the scrub's own on-loop figure) is refused by name, never parsed; just under it the function takes ${msUnder.toFixed(1)} ms; the same walk over a 4 MiB tree took ${msFour.toFixed(0)} ms (measured here, the reason it never runs on the loop)`, { code: rb.code, msUnder, msFour });
  // EVERY ROW BY ITS RULE — a row with no rule crosses nothing
  const tableRows = Object.entries(PV.ROWS).flatMap(([verb, row]) => (row.sub ? Object.keys(row.sub).map((x) => `${verb} ${x}`) : [verb]));
  const noRule = tableRows.filter((r) => !Object.prototype.hasOwnProperty.call(PV.REPLY_RULES, r)), dead = Object.keys(PV.REPLY_RULES).filter((r) => !tableRows.includes(r));
  const kinds = new Set(Object.values(PV.REPLY_RULES)), passRead = PV.peerReply(['get', 'title'], 'Shop'), refused = PV.peerReply(['eval', '1'], 'x');
  ok(noRule.length === 0 && dead.length === 0 && [...kinds].sort().join() === 'act,read,tree' && Object.entries(PV.REPLY_RULES).filter(([, k]) => k === 'tree').map(([r]) => r).join() === 'snapshot'
    && passRead.ok && passRead.out === 'Shop' && !refused.ok && refused.code === 'peer_verb_refused',
    `(f) every row of the table (${tableRows.length}) names its rule — read, act or tree — and no rule names a row the table lacks; only «snapshot» is a tree; a command the table refuses crosses nothing`, { noRule, dead });
  // r8518 R1 / R2: the two rows that carried a form field's value left
  const gh = PV.peerVerdict(W('get html #f')), gav = PV.peerVerdict(W('get attr #f value')), gaV = PV.peerVerdict(W('get attr #f VALUE')), gah = PV.peerVerdict(W('get attr @e3 href'));
  ok(!gh.ok && gh.why === PV.HTML_WHY && !Object.prototype.hasOwnProperty.call(PV.ROWS.get.sub, 'html') && !gav.ok && gav.why === PV.FIELD_WHY && !gaV.ok && gaV.why === PV.FIELD_WHY && gah.ok,
    `(g) «get html» LEFT the table, refused by name («${PV.HTML_WHY}»), and «get attr … value» is refused by name as «get value» is (box row 2374: both carry a mirrored field's value, a masked box's too); «get attr» of every other name stays`, [gh, gav, gah]);
  // THE ONE CALL: lane A's door hands the reply here after the scrub and the last read of the lease and the link, before the cut
  const door = src('src/server/browser-peer-door.js');
  const at = door.indexOf('      let out = sc.out;\n'), call = door.indexOf('      const crosses = PV.peerReply(argv, out);\n'), cutAt = door.indexOf('      const total = Buffer.byteLength(out');
  ok(at > 0 && call > at && cutAt > call && door.split('PV.peerReply(').length === 2 && door.includes("      if (!crosses.ok) return no(crosses.code === 'tree_unreadable' || crosses.code === 'tree_too_large' ? crosses.code : 'peer_verb_refused');\n      out = crosses.out;\n")
    && !door.slice(call, cutAt).includes('await'),
    '(h) THE ONE CALL in lane A\'s door (src/server/browser-peer-door.js, a named exception): once, right after the scrub\'s output and the last read of the lease and the link, before the cut — no wait between; its refusals are the door\'s own codes');
  const PL = require(path.join(REPO, 'src/peer-link.js'));
  ok(['tree_unreadable', 'tree_too_large'].every((c) => Object.prototype.hasOwnProperty.call(PL.CODE_WORDS, c)), `(i) the asking side says the two codes in its own words — «${PL.CODE_WORDS.tree_unreadable}» · «${PL.CODE_WORDS.tree_too_large}»`);
  // THE REDS
  const M8 = mutantCopies('peer-verbs-u3', REPO);
  try {
    const s8 = src('src/browser-peer-verbs.js');
    const load = (from, to, tag) => M8.load('src/browser-peer-verbs.js', anchored(s8, from, to, tag), tag);
    const ra = load("open: 'act', 'tab new': 'act', 'tab list': 'read', snapshot: 'tree', read: 'read',", "open: 'act', 'tab new': 'act', 'tab list': 'read', snapshot: 'read', read: 'read',", 'u3-tree-as-read').peerReply(['snapshot'], REPLY());
    ok(ra.ok && HIDDEN.every((m) => ra.out.includes(m)), 'RED (the tree crossing as a plain reading): every value crosses as it came — (a) reads each', HIDDEN.filter((m) => !ra.out.includes(m)));
    const rs = load('      if (named(n) || (n.indent === val.indent + 2 && VALUE_CHILD_ROLES.includes(n.role))) val.run = false;', '      if (true) val.run = false;', 'u3-run-ends-on-shape').peerReply(['snapshot', '-i'], REPLY({ snapshot: I_LIST, refs: LREFS }));
    ok(rs.ok && rs.out.includes('eggs0a1b2c3d'), 'RED (MUST 1 — the run closed on a line\'s shape, the bb233e84b form): the typed list\'s dash line crosses — (a2) reads it');
    const rd2 = load('      if (named(n) || (n.indent === val.indent + 2 && VALUE_CHILD_ROLES.includes(n.role))) val.run = false;', '      if (named(n) || n.indent > val.indent) val.run = false;', 'u3-any-deeper-child').peerReply(['snapshot', '-i'], REPLY({ snapshot: I_LIST, refs: LREFS }));
    ok(rd2.ok && rd2.out.includes('"Pay"'), 'RED (MUST 1 — any deeper line taken for a child): the typed «  - milk» ends the run and the typed «- button …» after it crosses — (a2) reads it');
    const rh = load('      const r = refOf(n); if (r) hidden.add(r);   // r8474 MUST 2', '      const r = null; if (r) hidden.add(r);   // r8474 MUST 2', 'u3-hidden-refs-kept').peerReply(['snapshot'], REPLY());
    ok(rh.ok && JSON.parse(rh.out).data.refs.e33.name === M.link, 'RED (MUST 2 — a hidden node\'s ref keeps its name): the link inside the editable region crosses its typed name in the refs table — (d) reads it');
    const ru2 = load("    out.push(n.role === 'option' ? renderNode(unselect(n)) : line);", '    out.push(line);', 'u3-selected-outside').peerReply(['snapshot'], REPLY());
    ok(ru2.ok && JSON.parse(ru2.out).data.snapshot.includes('- option "two" [selected, ref=e20]'), 'RED (r8518 (ii) — «selected» stripped only under a value node): the scoped form\'s second option line crosses the choice — (a) reads it');
    const rc = load("    if (n.name !== null && values.some((v) => sameText(n.name, v) || (isEditable(n) && beginsText(n.name, v)))) { n.name = VALUE_MARK; changed = true; }", '    if (n.name !== null && values.some((v) => sameText(n.name, v))) { n.name = VALUE_MARK; changed = true; }', 'u3-cut-name').peerReply(['snapshot'], REPLY());
    ok(rc.ok && JSON.parse(rc.out).data.snapshot.includes('lmark0a1b2c3d'), 'RED (r8518 (v) — a CUT name not read as the value): the long text\'s first hundred characters cross as its name — (a) reads it');
    const rt = load("  if (top.length) return unreadable(`a top-level field this reader does not know (${top.join(', ').slice(0, 80)})`);", '  if (false) return null;', 'u3-top-keys').peerReply(['snapshot'], BAD['a top-level field it does not know (r8474 (a))']);
    ok(rt.ok && rt.out.includes(M.t), 'RED (r8474 (a) — the top-level keys unchecked): a field the reader does not know crosses with a value in it — (e) reads it');
    const rbig = load("  if (Buffer.byteLength(text, 'utf8') > TREE_ON_LOOP_MAX) return", "  if (false) return", 'u3-no-bound').peerReply(['snapshot'], big);
    ok(rbig.ok, 'RED (r8474 (b) — no on-loop bound): a tree past the figure is parsed on the loop and crosses — (b) reads it');
    const re = load("const isValueNode = (n) => VALUE_ROLES.includes(n.role) || isEditable(n);", 'const isValueNode = (n) => VALUE_ROLES.includes(n.role);', 'u3-no-editable').peerReply(['snapshot', '-i'], REPLY());
    ok(re.ok && re.out.includes(M.u), 'RED (the driver\'s «editable» mark not read): the region with no role crosses its typed text — (a) reads it');
    const rh2 = load("  get: { sub: { text: { args: [SEL] }, attr: { args: [SEL, TEXT] },", "  get: { sub: { text: { args: [SEL] }, html: { args: [SEL] }, attr: { args: [SEL, TEXT] },", 'u3-html-back').peerVerdict(W('get html #f'));
    const rav = load("  if (verb === 'get' && sub === 'attr' && /^value$/i.test(String(pos[1] || '').trim())) return no(FIELD_WHY);\n", '', 'u3-attr-value-back').peerVerdict(W('get attr #f value'));
    ok(rh2.ok && rav.ok, 'RED (the release\'s two rows): «get html» back in the table and «get attr … value» unrefused are admitted again — (g) reads each', [rh2, rav]);
  } finally { try { fs.rmSync(M8.dir, { recursive: true, force: true }); } catch { } }
}

console.log('RED — the product reading only the word after the verb lets a misplaced flag through');
{
  const M = mutantCopies('peer-verbs', REPO);
  try {
    const s = src('src/browser-peer-verbs.js');
    const cut = anchored(s, '  for (let i = 1; i < argv.length; i++) {\n    const w = argv[i];\n    if (isFlag(w)) {', '  for (let i = 1; i < argv.length; i++) {\n    const w = argv[i];\n    if (isFlag(w) && i === 1) {', 'first-word-only');
    const MV = M.load('src/browser-peer-verbs.js', cut, 'first-word-only');
    ok(MV.peerVerdict(W('type @e1 --headed')).ok && MV.peerVerdict(W('scroll down --init-script')).ok && !takes(W('type @e1 --headed')) && !takes(W('scroll down --init-script')), 'RED: a «first word only» check takes `type @e1 --headed` and a script flag after the first word; the product refuses both');
  } finally { try { fs.rmSync(M.dir, { recursive: true, force: true }); } catch { } }
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
