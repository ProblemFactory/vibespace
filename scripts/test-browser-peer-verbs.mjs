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
  const ALLOWED = ['open https://shop.example.test/orders', 'tab new https://shop.example.test/', 'tab list', 'snapshot -i', 'snapshot --interactive',
    'read', 'get text @e3', 'get attr @e3 href', 'get title', 'get url', 'get count li', 'is visible @e2', 'is checked #agree', 'click @e7', 'dblclick @e7', 'hover @e7', 'focus @e7', 'check @e7', 'uncheck @e7',
    'scrollintoview @e7', 'select #size M', 'scroll down 400', 'scroll', 'type @e4 hello', 'fill @e4 a.person@example.test', 'press Enter', 'press a', 'keyboard type hello', 'back', 'forward', 'reload',
    'dialog accept', 'dialog accept yes', 'dialog dismiss', 'wait 1500', 'wait #done', 'wait --text Ready', 'wait --url https://shop.example.test/done', 'wait --load networkidle', 'wait --load load', 'screenshot'];
  const bad = ALLOWED.filter((c) => !takes(W(c)));
  ok(bad.length === 0, `${ALLOWED.length} allowed commands are taken`, bad.map((c) => [c, PV.peerVerdict(W(c)).why]));
  ok(Object.keys(PV.ROWS).length === 25 && JSON.stringify(PV.offeredVerbs()) === JSON.stringify(Object.keys(PV.ROWS)), `the table holds ${Object.keys(PV.ROWS).length} verbs (the first unit's text verbs and unit 2d's viewport picture), the list a side states (offeredVerbs)`);
  // row B-98ea unit 2d C4a: the viewport picture; unit 2e (主开发 r10255 / r10432): ONE optional word, a part by its REF («@eN») — a path,
  // a selector, a ref without its at-sign, two refs, a flag: each refused
  const shots = ['screenshot out.png', 'screenshot /tmp/x.png', 'screenshot div.card', 'screenshot e3', 'screenshot @e3 @e4', 'screenshot @e3 out.png', 'screenshot --full', 'screenshot --annotate'].map((c) => [c, PV.peerVerdict(W(c))]);
  const oneRef = ['screenshot', 'screenshot @e3', 'screenshot @e12'].map((c) => [c, PV.peerVerdict(W(c))]);
  ok(shots.every(([, v]) => !v.ok) && oneRef.every(([, v]) => v.ok) && !Object.prototype.hasOwnProperty.call(PV.NEVER, 'screenshot'), 'screenshot is a row: the viewport, or ONE part by its ref (unit 2e); a path word, a selector, a bare ref, two refs and every flag refused; it left NEVER', { refused: shots.map(([c, v]) => [c, v.ok ? 'TAKEN' : v.why]), taken: oneRef.map(([c, v]) => [c, v.ok]) });
  ok(PV.peerVerdict(W('screenshot div.card')).why === PV.PART_REF_WHY, 'unit 2e: a selector is refused by the part\'s own sentence (its ref from «snapshot -i»)', PV.peerVerdict(W('screenshot div.card')).why);
}

console.log('② every NEVER verb is refused by name');
{
  const NEVER = ['eval document.cookie', 'cookies', 'storage local', 'state save x', 'network requests', 'clipboard read', 'set viewport 1 1', 'upload @e1 x.txt', 'download @e1 x', 'pdf out.pdf',
    'batch', 'passkey status', 'permission geolocation allow', 'answer 1 2', 'surfaces', 'site-reset shop.example.test', 'mouse move 1 1', 'drag @e1 @e2', 'console', 'errors'];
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
  // 主开发 r8087 (1) → row B-98ea unit (3) → r8543: «snapshot» left the table (box row 2329: the page's tree carried a filled field's live
  // value) and came BACK in its INTERACTIVE form only, its reply BUILT from the refs table (⑧); the plain, compact, scoped and depth
  // forms are refused BY NAME, with the road
  const SNAP = ['snapshot -i', 'snapshot --interactive'];
  const SNAP_NO = ['snapshot', 'snapshot -c', 'snapshot --compact', 'snapshot -d 1', 'snapshot --depth 1', 'snapshot -s #a', 'snapshot --selector #a', 'snapshot -i -c -d 3', 'snapshot -i -s #a', 'snapshot --interactive --depth 2', 'snapshot --selector=#a', 'snapshot -c -i'];
  const snapRefused = SNAP.filter((c) => !takes(W(c))), snapTaken = SNAP_NO.filter((c) => { const v = PV.peerVerdict(W(c)); return v.ok || v.why !== PV.TREE_FORM_WHY; });
  ok(snapRefused.length === 0 && snapTaken.length === 0 && !Object.prototype.hasOwnProperty.call(PV.NEVER, 'snapshot') && PV.REPLY_RULES.snapshot === 'tree',
    `(1) «snapshot» is back in its interactive form (${SNAP.length} forms admitted), its reply crossing only by the «tree» rule (⑧); ${SNAP_NO.length} other forms are refused BY NAME — «${PV.TREE_FORM_WHY}»`, { snapRefused, snapTaken });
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

console.log('⑧ row B-98ea unit (3) — the reply that may cross: every row by its rule; the page\'s INTERACTIVE tree, BUILT from the refs table (主开发 r8543)');
{
  const T = 'q7typed0a1b2c3d';   // THE TYPED TOKEN: every typed line carries it; no cell may let it cross
  const LIFE = { effectiveLaunch: { browserLaunched: true, engine: 'chrome', launchHash: 6515030230003494878 }, launched: false, reused: true, saveStatus: 'not_attempted' };
  const REPLY = (over = {}, top = {}) => JSON.stringify({ success: true, data: { lifecycle: LIFE, origin: 'http://shop.example.test/fields', refs: {}, removedRefs: ['e7'], snapshot: '', ...over }, error: null, ...top });
  const I = ['snapshot', '-i'];
  // THE PAGE AROUND EVERY CELL, as the driver prints it in the interactive form (box rows 2367 / 2374 / 2381): a real check box, a real
  // link, a list box with a choice, and an editable region holding a link whose name is TYPED (MUST 2) — each a ref of the table
  const AFTER = ['- checkbox "Agree" [checked=true, ref=e5]', '- link "Next" [ref=e31]', '- listbox "Colours" [ref=e40]', '  - option "red" [ref=e41]', '  - option "green" [selected, ref=e42]',
    `- generic "Rich ${T}" [ref=e50] editable [contenteditable]: Rich ${T}`, `  - link "link ${T}" [ref=e51]`];
  const AREFS = { e5: { name: 'Agree', role: 'checkbox' }, e31: { name: 'Next', role: 'link' }, e40: { name: 'Colours', role: 'listbox' }, e41: { name: 'red', role: 'option' },
    e42: { name: 'green', role: 'option' }, e50: { name: '', role: 'generic' }, e51: { name: `link ${T}`, role: 'link' } };
  // THE KINDS OF FIELD — each its own line as the driver prints it, the typed value after the colon and its NEXT LINES AT COLUMN NOUGHT
  // (box row 2374 ⑥), then what the driver prints under it. Every kind gets every shape, as a text area would print it.
  const KINDS = {
    'text box': { head: (v) => `- textbox "Text" [ref=e9]: ${v}`, refs: { e9: { name: 'Text', role: 'textbox' } } },
    'masked box': { head: () => '- textbox "Secret" [ref=e10]: •••••••••••••', refs: { e10: { name: 'Secret', role: 'textbox' } } },
    'search box': { head: (v) => `- searchbox "Search" [ref=e11]: ${v}`, refs: { e11: { name: 'Search', role: 'searchbox' } } },
    'combo box with a list': { head: (v) => `- combobox "Pick" [ref=e12]: ${v}`, refs: { e12: { name: 'Pick', role: 'combobox' } } },
    'combo box offering what is typed': { head: (v) => `- combobox "Find" [expanded=true, ref=e13]: ${v}`, under: [`  - option "${T} in Shop" [ref=e19]`], refs: { e13: { name: 'Find', role: 'combobox' }, e19: { name: `${T} in Shop`, role: 'option' } } },
    'a select': { head: () => '- combobox "Choose" [expanded=false, ref=e14]: two', under: ['  - option "one" [ref=e20]', '  - option "two" [selected, ref=e21]'], refs: { e14: { name: 'Choose', role: 'combobox' }, e20: { name: 'one', role: 'option' }, e21: { name: 'two', role: 'option' } } },
    'spin button': { head: (v) => `- spinbutton "Count" [ref=e17]: ${v}`, refs: { e17: { name: 'Count', role: 'spinbutton' } } },
    'slider': { head: (v) => `- slider "Level" [ref=e18]: ${v}`, refs: { e18: { name: 'Level', role: 'slider' } } },
    'text area': { head: (v) => `- textbox "Notes" [ref=e15]: ${v}`, refs: { e15: { name: 'Notes', role: 'textbox' } } },
    'a field with no label': { head: (v) => `- textbox [ref=e16]: ${v}`, refs: { e16: { name: '', role: 'textbox' } } },
    'editable region with the role textbox': { head: (v) => `- textbox "Marked region" [ref=e1]: ${v}`, refs: { e1: { name: 'Marked region', role: 'textbox' } } },
    'editable region with no role (its name a cut of the text)': { head: (v) => `- generic "${v.slice(0, 100)}" [ref=e2] editable [contenteditable]: ${v}`, refs: { e2: { name: '', role: 'generic' } } },
    'editable region with the role combobox': { head: (v) => `- combobox [ref=e3]: ${v}`, refs: { e3: { name: '', role: 'combobox' } } },
    'a field in a frame': { before: ['- Iframe "Framed form" [ref=e8]'], head: (v) => `  - textbox "Framed" [ref=e24]: ${v}`, refs: { e8: { name: 'Framed form', role: 'Iframe' }, e24: { name: 'Framed', role: 'textbox' } } },
  };
  // THE TYPED SHAPES (r8543): a dash list; a sublist line beginning with each role word the driver prints (and others); a line copying a
  // real ref's line WHOLE (the check box, the typed link under the editable region, the field's own line); a ref the table does not hold;
  // brackets and colons
  const ROLE_WORDS = ['StaticText', 'generic', 'LineBreak', 'MenuListPopup', 'option', 'listbox', 'group', 'paragraph', 'link', 'button', 'textbox', 'checkbox', 'combobox', 'heading', 'Iframe', 'editable'];
  const SHAPES = {
    'one line': () => [T],
    'a dash list': () => [`Plan ${T}`, `- pay ${T}`, `- call ${T}`],
    ...Object.fromEntries(ROLE_WORDS.map((w) => [`a sublist line beginning «${w}»`, () => [`x ${T}`, `  - ${w} B: ${T}`, `  - ${w} "${T}"`, `- ${w} ${T}`]])),
    'a copy of a real line, whole (the check box)': () => [T, '- checkbox "Agree" [checked=true, ref=e5]', `- ${T}`, `  - ${T}`],
    'a copy of the typed link under the editable region': () => [T, `- link "link ${T}" [ref=e51]`, `${T} after`],
    'a copy of the field\'s own line': (k) => [T, k.head(T).trimStart(), `- ${T}`],
    'a ref the table does not hold': () => [T, `- link "${T}" [ref=e9998]`, `  - button "${T}" [ref=e9997]: ${T}`],
    'brackets and colons': () => [`${T} [ref=e5]: ${T}`, `[checked=true, ref=e5] ${T}`, `- button "${T}" [ref=e5]: ${T}`, `- checkbox "${T}" [checked=true, ref=e5]`, `: ${T} [`, `"${T}" ] [ref=e31]`, `- link "${T}" [ref=e31]: ${T} [selected, ref=e41]`],
  };
  const cell = (k, shape) => { const v = shape(k); return { listing: [...(k.before || []), k.head(v[0]), ...v.slice(1), ...(k.under || []), ...AFTER].join('\n'), refs: { ...k.refs, ...AREFS } }; };
  const judge = (fn) => {
    const bad = [];
    for (const [kn, k] of Object.entries(KINDS)) for (const [sn, shape] of Object.entries(SHAPES)) {
      const c = cell(k, shape), r = fn(I, REPLY({ snapshot: c.listing, refs: c.refs }));
      const crossed = r.ok ? r.out : '';
      if (!r.ok || crossed.includes(T) || crossed.includes('•') || /\bselected\b/.test(crossed) || crossed.includes('"two"')) bad.push(`${kn} × ${sn}: ${r.ok ? (crossed.includes(T) ? 'typed text' : crossed.includes('•') ? 'dots' : 'a choice') : r.code}`);
    }
    return bad;
  };
  const cells = Object.keys(KINDS).length * Object.keys(SHAPES).length, bad0 = judge(PV.peerReply);
  ok(bad0.length === 0, `(a) THE TABLE (r8543): ${Object.keys(SHAPES).length} typed shapes × ${Object.keys(KINDS).length} kinds of field = ${cells} cells — what crosses of each holds NO typed character, no masked box's dots and no list's choice`, bad0.slice(0, 12));
  // AN ORDINARY PAGE STILL GETS ITS TREE: the fields page as box row 2381 printed it in the interactive form — each control from the table,
  // its label kept, a ticked state kept (r8464), an editable region's name, and the options under a select, as the closed mark
  const ORD = ['- textbox "Text" [ref=e45]: tmark', '- textbox "Secret" [ref=e46]: •••••••••••••', '- searchbox "Search" [ref=e47]: smark', '- combobox "Pick" [ref=e48]: cmark',
    '- combobox "Choose" [expanded=false, ref=e49]: two', '  - option "one" [ref=e55]', '  - option "two" [selected, ref=e56]', '- spinbutton "Count" [ref=e50]: 71234',
    '- textbox "Notes" [ref=e51]: amark', 'bmark', '- textbox "Marked region" [ref=e37]: emark', '- generic "umark" [ref=e38] editable [contenteditable]: umark',
    '- textbox "Name nmark" [ref=e39]: nmark', '- textbox [ref=e40]: zmark', '- checkbox "Agree" [checked=true, ref=e41]', '- radio "Plan A" [ref=e42]', '- radio "Plan B" [checked=true, ref=e43]',
    '- slider "Level" [ref=e52]: 731', '- Iframe "Framed form" [ref=e44]', '  - textbox "Framed" [ref=e60]: fmark', '- textbox "Shadow" [ref=e54]: hmark'].join('\n');
  const OREFS = { e45: ['Text', 'textbox'], e46: ['Secret', 'textbox'], e47: ['Search', 'searchbox'], e48: ['Pick', 'combobox'], e49: ['Choose', 'combobox'], e55: ['one', 'option'], e56: ['two', 'option'],
    e50: ['Count', 'spinbutton'], e51: ['Notes', 'textbox'], e37: ['Marked region', 'textbox'], e38: ['', 'generic'], e39: ['Name nmark', 'textbox'], e40: ['', 'textbox'], e41: ['Agree', 'checkbox'],
    e42: ['Plan A', 'radio'], e43: ['Plan B', 'radio'], e52: ['Level', 'slider'], e44: ['Framed form', 'Iframe'], e60: ['Framed', 'textbox'], e54: ['Shadow', 'textbox'], e99: ['Unprinted', 'button'] };
  const oRefs = Object.fromEntries(Object.entries(OREFS).map(([k, [name, role]]) => [k, { name, role }]));
  const ro = PV.peerReply(I, REPLY({ snapshot: ORD, refs: oRefs })), jo = ro.ok ? JSON.parse(ro.out).data : null, X = PV.VALUE_MARK;
  const WANT = ['- textbox "Text" [ref=e45]', '- textbox "Secret" [ref=e46]', '- searchbox "Search" [ref=e47]', '- combobox "Pick" [ref=e48]', '- combobox "Choose" [expanded=false, ref=e49]',
    `  - option "${X}" [ref=e55]`, `  - option "${X}" [ref=e56]`, '- spinbutton "Count" [ref=e50]', '- textbox "Notes" [ref=e51]', '- textbox "Marked region" [ref=e37]', `- generic "${X}" [ref=e38] editable`,
    '- textbox "Name nmark" [ref=e39]', '- textbox [ref=e40]', '- checkbox "Agree" [checked=true, ref=e41]', '- radio "Plan A" [ref=e42]', '- radio "Plan B" [checked=true, ref=e43]', '- slider "Level" [ref=e52]',
    '- Iframe "Framed form" [ref=e44]', '  - textbox "Framed" [ref=e60]', '- textbox "Shadow" [ref=e54]'].join('\n');
  ok(!!jo && jo.snapshot === WANT, '(b) AN ORDINARY PAGE KEEPS ITS TREE: every control of the fields page (box row 2381, interactive form) stands from the table — its role, its label, a ticked state (r8464), «editable»; no value, no dots, no choice; an editable region\'s name and the options under a select read the closed mark (their words: «get text», R3); a label the page wrote from what was typed is page text, as ruled', jo && jo.snapshot);
  ok(!!jo && JSON.stringify(Object.keys(jo.refs)) === JSON.stringify(['e45', 'e46', 'e47', 'e48', 'e49', 'e55', 'e56', 'e50', 'e51', 'e37', 'e38', 'e39', 'e40', 'e41', 'e42', 'e43', 'e52', 'e44', 'e60', 'e54'])
    && jo.refs.e38.name === X && jo.refs.e55.name === X && jo.refs.e45.name === 'Text' && jo.refs.e41.role === 'checkbox' && jo.origin === 'http://shop.example.test/fields' && JSON.stringify(jo.removedRefs) === '["e7"]',
    '(c) the refs that cross are exactly the refs the listing names, in its order (a ref the table holds and no line names — e99 — does not cross), each with its role and the name the tree shows', jo && jo.refs);
  // A REPLY OF ANOTHER SHAPE, OR PAST THE LOOP's FIGURE, DOES NOT CROSS — refused BY NAME, never passed on as it came
  const BAD = {
    'not JSON': 'textbox "Text": x', 'two JSON lines': `${REPLY()}\n${REPLY()}`, 'a field it does not know': REPLY({ values: { e9: 'x' } }),
    'a top-level field it does not know (r8474 (a))': REPLY({}, { extra: { e9: T } }), 'a successful reply carrying an error': REPLY({}, { error: 'x' }),
    'a removed-refs field of another shape (r8474 (a))': REPLY({ removedRefs: [T] }), 'a lifecycle carrying text': REPLY({ lifecycle: { note: 'x'.repeat(200) } }),
    'a refs entry of another shape': REPLY({ refs: { e9: { name: 'Text', role: 'textbox', value: T } } }), 'a refs key of another shape': REPLY({ refs: { x9: { name: 'Text', role: 'textbox' } } }),
    'no listing': REPLY({ snapshot: undefined }), 'a failure carrying data': JSON.stringify({ success: false, data: { snapshot: ORD }, error: 'x' }),
  };
  const passed = Object.entries(BAD).filter(([, out]) => { const r = PV.peerReply(I, out); return r.ok || r.code !== 'tree_unreadable'; }).map(([k]) => k);
  const fail = PV.peerReply(I, JSON.stringify({ success: false, data: null, error: 'Element not found' }));
  ok(passed.length === 0 && fail.ok, `(d) a reply of a shape it does not know does NOT cross — ${Object.keys(BAD).length} shapes refused by name (tree_unreadable); a failure with no data crosses as the driver's own words`, passed);
  // r8543 THE FORMS: only the interactive tree crosses — the plain, compact, scoped and depth forms are refused by name with the road
  const FORMS_NO = [['snapshot'], ['snapshot', '-c'], ['snapshot', '-s', '#a'], ['snapshot', '-d', '3'], ['snapshot', '-i', '-c'], ['snapshot', '--interactive', '--depth', '2']];
  const formsTaken = FORMS_NO.filter((f) => { const r = PV.peerReply(f, REPLY({ snapshot: ORD, refs: oRefs })); return r.ok || r.why !== PV.TREE_FORM_WHY; }).map((f) => f.join(' '));
  const inter = PV.peerReply(['snapshot', '--interactive'], REPLY({ snapshot: ORD, refs: oRefs }));
  ok(formsTaken.length === 0 && inter.ok && JSON.parse(inter.out).data.snapshot === WANT, `(e) only the interactive tree crosses (-i, --interactive); ${FORMS_NO.length} other forms are refused by name — «${PV.TREE_FORM_WHY}»`, formsTaken);
  // r8474 (b): THE LOOP — a tree past the scrub's own on-loop figure is refused by name, never parsed; the function's time measured
  const pad = (bytes) => { const rows = []; let n = 0, k = 0; while (n < bytes) { const l = `- textbox "Field ${k}" [ref=e${1000 + k}]: v${k}`; rows.push(l); n += l.length + 1; k++; } return rows; };
  const padRefs = (rows) => Object.fromEntries(rows.map((l, k) => [`e${1000 + k}`, { name: `Field ${k}`, role: 'textbox' }]));
  const bigRows = pad(PV.TREE_ON_LOOP_MAX + 1024);
  let underRows = pad(PV.TREE_ON_LOOP_MAX / 2), under = REPLY({ snapshot: underRows.join('\n'), refs: padRefs(underRows) });
  while (Buffer.byteLength(under) > PV.TREE_ON_LOOP_MAX - 512) { underRows = underRows.slice(0, Math.floor(underRows.length * 0.95)); under = REPLY({ snapshot: underRows.join('\n'), refs: padRefs(underRows) }); }   // the whole reply just under the figure
  const rb = PV.peerReply(I, REPLY({ snapshot: bigRows.join('\n'), refs: padRefs(bigRows) }));
  const t0 = process.hrtime.bigint(); const ru = PV.peerReply(I, under); const msUnder = Number(process.hrtime.bigint() - t0) / 1e6;
  const four = pad(4 * 1024 * 1024), fourRefs = padRefs(four); const t1 = process.hrtime.bigint(); PV.treeOf(four.join('\n'), fourRefs); const msFour = Number(process.hrtime.bigint() - t1) / 1e6;
  ok(!rb.ok && rb.code === 'tree_too_large' && ru.ok && Buffer.byteLength(under) <= PV.TREE_ON_LOOP_MAX,   // the times are MEASURED and printed, never a literal bound (test-ci-gate-scripts' wall-clock census)
    `(b2) the hub's loop: a tree past ${PV.TREE_ON_LOOP_MAX / 1024} KiB (the scrub's own on-loop figure) is refused by name, never parsed; just under it (${underRows.length} refs) the function takes ${msUnder.toFixed(1)} ms; the same walk over a 4 MiB tree (${four.length} refs) took ${msFour.toFixed(0)} ms (measured here, the reason it never runs on the loop)`, { code: rb.code, msUnder, msFour });
  // EVERY ROW BY ITS RULE — a row with no rule crosses nothing
  const tableRows = Object.entries(PV.ROWS).flatMap(([verb, row]) => (row.sub ? Object.keys(row.sub).map((x) => `${verb} ${x}`) : [verb]));
  const noRule = tableRows.filter((r) => !Object.prototype.hasOwnProperty.call(PV.REPLY_RULES, r)), dead = Object.keys(PV.REPLY_RULES).filter((r) => !tableRows.includes(r));
  const kinds = new Set(Object.values(PV.REPLY_RULES)), passRead = PV.peerReply(['get', 'title'], 'Shop'), refused = PV.peerReply(['eval', '1'], 'x');
  ok(noRule.length === 0 && dead.length === 0 && [...kinds].sort().join() === 'act,picture,read,tree' && Object.entries(PV.REPLY_RULES).filter(([, k]) => k === 'picture').map(([r]) => r).join() === 'screenshot' && !PV.peerReply(['screenshot'], 'x').ok && PV.peerReply(['screenshot'], 'x').why === PV.PICTURE_TEXT_WHY && Object.entries(PV.REPLY_RULES).filter(([, k]) => k === 'tree').map(([r]) => r).join() === 'snapshot'
    && passRead.ok && passRead.out === 'Shop' && !refused.ok && refused.code === 'peer_verb_refused',
    `(f) every row of the table (${tableRows.length}) names its rule — read, act, tree or picture — and no rule names a row the table lacks; only «snapshot» is a tree; only «screenshot» a picture, whose reply never crosses as text; a command the table refuses crosses nothing`, { noRule, dead });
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
  ok(['tree_unreadable', 'tree_too_large'].every((c) => Object.prototype.hasOwnProperty.call(PL.CODE_WORDS, c)) && !/-s with/.test(PL.CODE_WORDS.tree_too_large), `(i) the asking side says the two codes in its own words — «${PL.CODE_WORDS.tree_unreadable}» · «${PL.CODE_WORDS.tree_too_large}»`);
  // THE REDS — each one line of the function put back as a reader might write it; the table above reads each
  const M8 = mutantCopies('peer-verbs-u3', REPO);
  try {
    const s8 = src('src/browser-peer-verbs.js');
    const load = (pairs, tag) => M8.load('src/browser-peer-verbs.js', pairs.reduce((x, [from, to]) => anchored(x, from, to, tag), s8), tag);
    const red = (pairs, tag) => judge(load(pairs, tag).peerReply);
    const LINES = "  const lines = String(listing).split('\\n').map((l) => refLine(l, refs)).filter(Boolean);";
    const NAME = '      const name = !sure || under || l.editable ? VALUE_MARK : refs[ref].name;';
    const PUSH = "      out.push(`${' '.repeat(l.indent)}- ${refs[ref].role}${name ? ` ${JSON.stringify(name)}` : ''} [${[...(sure ? states : []), `ref=${ref}`].join(', ')}]${sure && l.editable ? ' editable' : ''}`);";
    const ra = load([["open: 'act', 'tab new': 'act', 'tab list': 'read', snapshot: 'tree', read: 'read',", "open: 'act', 'tab new': 'act', 'tab list': 'read', snapshot: 'read', read: 'read',"]], 'u3-tree-as-read').peerReply(I, REPLY({ snapshot: cell(KINDS['text area'], SHAPES['a dash list']).listing }));
    ok(ra.ok && ra.out.includes(T), 'RED (the tree crossing as a plain reading): the typed list crosses as it came — (a) reads it');
    const rName = red([[LINES, "  const lines = String(listing).split('\\n').map((l) => { const x = refLine(l, refs); if (x) x.said = (/^ *- [A-Za-z][\\w-]* \"([^\"]*)\"/.exec(l) || [])[1]; return x; }).filter(Boolean);"], [NAME, '      const name = l.said !== undefined ? l.said : !sure || under || l.editable ? VALUE_MARK : refs[ref].name;']], 'u3-name-from-line');
    ok(rName.length > 0, `RED (r8543 — a NAME taken from the listing line, not the table): ${rName.length} of ${cells} cells cross typed text (an editable region's name is a cut of its text) — (a) reads each`, rName.slice(0, 3));
    const rTail = red([[LINES, "  const lines = String(listing).split('\\n').map((l) => { const x = refLine(l, refs); if (x) x.tail = l.includes(']: ') ? l.slice(l.indexOf(']: ') + 3) : ''; return x; }).filter(Boolean);"], [PUSH, PUSH.replace("${sure && l.editable ? ' editable' : ''}`);", "${sure && l.editable ? ' editable' : ''}${l.tail ? `: ${l.tail}` : ''}`);")]], 'u3-tail-from-line');
    ok(rTail.length > 0, `RED (r8543 — the text after a line's colon taken): ${rTail.length} of ${cells} cells cross typed text — (a) reads each`, rTail.slice(0, 3));
    const rSure = red([['    const sure = l.named.length === 1 && count.get(l.named[0].ref) === 1;', '    const sure = l.named.length === 1;']], 'u3-twice-as-sure');
    ok(rSure.some((x) => /copy of the typed link/.test(x)), `RED (a ref named twice read as sure, at its first line): a typed copy of the link's line lifts it out from under the editable region and its typed name crosses — ${rSure.length} cells, (a) reads each`, rSure.slice(0, 3));
    const rCover = red([['    stack.push({ indent: l.indent, covers: !sure || under || l.editable || FIELD_ROLES.includes(l.role) });', '    stack.push({ indent: l.indent, covers: !sure || under || l.editable });']], 'u3-field-uncovered');
    ok(rCover.some((x) => /offering what is typed/.test(x)), `RED (a field's subtree not covered): a combo box's offered option repeating what is typed crosses — ${rCover.length} cells, (a) reads each`, rCover.slice(0, 3));
    const rEd = red([["    if (!named.length) editable = line.startsWith(' editable', m[0].length + b.index + b[0].length);", '    if (!named.length) editable = false;']], 'u3-no-editable');
    ok(rEd.length > 0, `RED (the driver's «editable» not read): the typed link inside the editable region crosses its name — ${rEd.length} of ${cells} cells, (a) reads each`, rEd.slice(0, 3));
    const rSel = red([["  'pressed=mixed', 'disabled',", "  'pressed=mixed', 'selected', 'disabled',"]], 'u3-selected-taken');
    ok(rSel.length === cells, `RED («selected» among the state words): the list box's choice crosses in every cell (${rSel.length} of ${cells}) — (a) reads each`);
    const rt = load([["  if (top.length) return unreadable(`a top-level field this reader does not know (${top.join(', ').slice(0, 80)})`);", '  if (false) return null;']], 'u3-top-keys').peerReply(I, BAD['a top-level field it does not know (r8474 (a))']);
    ok(rt.ok && rt.out.includes(T), 'RED (r8474 (a) — the top-level keys unchecked): a field the reader does not know crosses with a typed value in it — (d) reads it');
    const rbig = load([["  if (Buffer.byteLength(text, 'utf8') > TREE_ON_LOOP_MAX) return", '  if (false) return']], 'u3-no-bound').peerReply(I, REPLY({ snapshot: bigRows.join('\n'), refs: padRefs(bigRows) }));
    ok(rbig.ok, 'RED (r8474 (b) — no on-loop bound): a tree past the figure is parsed on the loop and crosses — (b2) reads it');
    const rplain = load([['  if (spec.needs && !argv.slice(1).some((w) => spec.needs.includes(w))) return no(TREE_FORM_WHY);   // r8543: a plain «snapshot» too\n', '']], 'u3-plain-back').peerVerdict(['snapshot']);
    ok(rplain.ok, 'RED (r8543 — the plain tree back in the table): a bare «snapshot» is admitted again — (e) reads it');
    const rh2 = load([["  get: { sub: { text: { args: [SEL] }, attr: { args: [SEL, TEXT] },", "  get: { sub: { text: { args: [SEL] }, html: { args: [SEL] }, attr: { args: [SEL, TEXT] },"], ['const GET_NEVER = Object.freeze({ value: FIELD_WHY, html: HTML_WHY });', 'const GET_NEVER = Object.freeze({ value: FIELD_WHY });']], 'u3-html-back').peerVerdict(W('get html #f'));   // the row back AND its refusal by name gone, as the release stood
    const rav = load([["  if (verb === 'get' && sub === 'attr' && /^value$/i.test(String(pos[1] || '').trim())) return no(FIELD_WHY);\n", '']], 'u3-attr-value-back').peerVerdict(W('get attr #f value'));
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
