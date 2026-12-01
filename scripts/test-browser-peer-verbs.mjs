#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE COMMANDS A LINKED VIBESPACE MAY SEND (row B-98ea unit 1 commit 1, lane lg-vault-file, 主开发 r6912 / r6919) — src/browser-peer-verbs.js,
// PURE, an ALLOW-LIST of (verb, noun, flags), DEFAULT REFUSE. Fast, in-process:
//   ① every allowed row of the first unit is TAKEN (open / tab new with a web address, snapshot / read / get / is, click and its kin,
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
    'dialog accept', 'dialog accept yes', 'dialog dismiss', 'wait 1500', 'wait #done', 'wait --text Ready', 'wait --url https://shop.example.test/done', 'wait --load networkidle', 'wait --load=load'];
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
  const places = (f) => [`${f} click @e1`, `click ${f} @e1`, `click @e1 ${f}`, `click @e1 ${f}=1`, `open ${f} https://shop.example.test/`, `open https://shop.example.test/ ${f}`, `snapshot ${f}`, `wait ${f} 100`];
  const leaks = REFUSED.flatMap((f) => places(f).filter((c) => !c.includes('=1') || f !== '--').filter((c) => takes(W(c))));
  ok(leaks.length === 0, `${REFUSED.length} refused flags × ${places('--x').length} places: none passes`, leaks);
  const launch = PV.peerVerdict(W('click @e1 --executable-path'));
  ok(!launch.ok && /which browser runs or how it starts/.test(launch.why), 'a launch flag (the driver\'s own list) is named as the owner\'s decision', launch);
  ok(!takes(W('snapshot -d')) && !takes(W('snapshot -d -i')) && !takes(W('snapshot -i=1')) && !takes(W('wait --text')) && !takes(W('wait --load nope')) && takes(W('wait --text=Ready')),
    'a value flag needs its value (not a flag), a flag of no value takes none, --load names a load state');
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
