#!/usr/bin/env node
// test-browser-attach-folder.mjs — THE SOCKET FOLDER OF A BROWSER VIBESPACE STARTS ITSELF CARRIES THE VIBESPACE'S OWN ID (row B-3f56, 主开发 r16825 (1), lane bl-design).
// The folder was named by the user's number and the profile alone. A copy of a data folder (a second VibeSpace of one user) holds the same profiles and the same conversations, so the two
// met in one folder under one name. The name says whose it is now. src/browser-attach.js attachSocketDir is the one function that gives it.
//   ① two VibeSpaces, one profile: two folders, under the same short place; no id, or none that is one: the name without it, as before
//   ② what the function takes as an id is what src/hub-mark.js gives out (it imports nothing, so the two are held equal here)
//   ③ the length is judged where the name is made: over the driver's bound it is refused by name before a folder is made, never cut; an operator's base is measured with the longest name
//   ④ every reader takes the folder from the record of the browser that was opened with it: a census over src/ and data/bin/, and the two makers of a driver's words with a folder of the older name
//   RED beside each.
// PURE + a census of the tree's text. Run: node scripts/test-browser-attach-folder.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, scratch } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { stripComments } from './reach-model.mjs';
import { trackedFiles } from './tracked-files.mjs';

const { ok, report } = checker();
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AT = require('../src/browser-attach.js'), ATL = require('../src/server/browser-attach-launch.js'), B = require('../src/browser-profiles.js'), HMK = require('../src/hub-mark.js'), W = require('../src/server/mounts-plugins-wiring.js');
const M = mutantCopies('attach-folder', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const P1 = 'bp-0123abcd', H1 = 'habcdefghij', H2 = 'h234567abcd', TMP = B.SOCKET_DIR_BASE, nameOf = (A, hub, base = TMP, uid = 1000) => A.attachSocketDir({ base, uid, profileId: P1, hub });

console.log('— ① the name');
const NAME = "const dir = `${parent}/${id}${HUB_ID_RE.test(String(hub == null ? '' : hub)) ? `-${hub}` : ''}`;";
const REL = M.load('src/browser-attach.js', anchored(read('src/browser-attach.js'), NAME, 'const dir = `${parent}/${id}`;', 'the folder of the release, without the id'), 'no-id');
const a1 = nameOf(AT, H1), a2 = nameOf(AT, H2), r1 = nameOf(REL, H1), r2 = nameOf(REL, H2);
ok(a1.dir === `${TMP}/vs-ab-1000/${P1}-${H1}` && a2.dir === `${TMP}/vs-ab-1000/${P1}-${H2}` && a1.parent === a2.parent && a1.fits && a2.fits, 'one profile in two VibeSpaces of one user: two folders, under the same short place', { a1, a2 });
ok(r1.dir === r2.dir, 'RED, the release: both name the same folder', { r1, r2 });
const plain = `${TMP}/vs-ab-1000/${P1}`, odd = [undefined, null, '', 'h', 'habcdefghi', 'habcdefghijk', 'xabcdefghij', 'habcdefgh01', 'HABCDEFGHIJ', 'habcdefg/ij', 'habcdef.ghi', `${H1}\n`, 42, {}];
ok(odd.every((v) => nameOf(AT, v).dir === plain), 'an id that is not certain (none), or a word that is no id: the name without it, nothing of the word in it', odd.map((v) => nameOf(AT, v).dir).filter((d) => d !== plain));

console.log('— ② what counts as an id');
const minted = Array.from({ length: 200 }, () => HMK.mintHubId()), judged = [...minted, ...odd].map((v) => [String(v), HMK.isHubId(v), nameOf(AT, v).dir !== plain]);
ok(minted.every((v) => nameOf(AT, v).dir === `${plain}-${v}`) && judged.every(([, own, taken]) => own === taken), 'every id src/hub-mark.js mints is taken, and nothing it calls no id is', judged.filter(([, own, taken]) => own !== taken));
const loose = M.load('src/browser-attach.js', anchored(read('src/browser-attach.js'), 'const HUB_ID_RE = /^h[a-z2-7]{10}$/;', 'const HUB_ID_RE = /^h[a-z2-7]{9,10}$/;', 'an id of another shape'), 'loose-id');
ok(odd.some((v) => HMK.isHubId(v) !== (nameOf(loose, v).dir !== plain)), 'RED: a function that takes another shape is found by the same table', null);

console.log('— ③ the length');
const UID = process.getuid(), under = (n) => `/${'b'.repeat(n - 1)}`, longest = (hub) => { let n = 1; while (nameOf(AT, hub, under(n + 1), UID).fits) n++; return n; }, L = longest(H1), L0 = longest(null);
const over = nameOf(AT, H1, under(L + 1), UID), root = scratch('af'); fs.mkdirSync(root, { recursive: true, mode: 0o700 });
const deep = path.join(root, 'd'.repeat(60)), said = ATL.ensureSocketDir(nameOf(AT, H1, deep, UID));
ok(L0 - L === `-${H1}`.length && nameOf(AT, H1, under(L), UID).bytes === B.SOCKET_PATH_MAX && !over.fits && over.dir.endsWith(`/${P1}-${H1}`), `the longest base that fits is ${L} signs (${L0} without the id); one sign more does not fit, and the name is whole, never cut`, { L, L0, over });
ok(said.ok === false && said.code === 'socket_dir_unavailable' && /makes a socket path of \d+ bytes \(the limit is 103\)/.test(said.error) && !fs.existsSync(deep), 'over the bound the start is refused by name, before any folder is made', said);
const ENV = W.BROWSER_SOCKET_BASE_ENV, WIDE = "profileId: B.KEEPER_SOCKET_NAMES.ns.replace(/^vs-/, ''), hub: `h${'a'.repeat(10)}` });";
const Wr = M.load('src/server/mounts-plugins-wiring.js', anchored(read('src/server/mounts-plugins-wiring.js'), WIDE, "profileId: B.KEEPER_SOCKET_NAMES.ns.replace(/^vs-/, '') });", "the operator's base measured without the id"), 'measure-no-id');
const why = (Mod, n) => String(Mod.browserSocketBaseOf({ [ENV]: under(n) }).why);
ok(/cannot be looked at/.test(why(W, L)) && /too long for the keeper's names under it/.test(why(W, L + 1)), "an operator's base is measured with the longest name a start can give: the longest that fits passes the measure (and is then looked at: no such folder here), one sign more is refused as too long", { at: why(W, L), over: why(W, L + 1) });
ok(/cannot be looked at/.test(why(Wr, L + 1)), 'RED: measured without the id, the longer one passes, and every start in it would be refused', why(Wr, L + 1));

console.log('— ④ the readers');
const TREE = trackedFiles(REPO, 'src', 'data/bin').filter((f) => !f.startsWith('src/') || /\.[cm]?js$/.test(f)).map((f) => [f, stripComments(read(f))]);   // (tracked files: the device agent's bundle is built out of src/)
const times = (t, w) => t.split(w).length - 1;
/** who asks for the name (`attachSocketDir(`), and who spells the short place it stands in (`vs-ab-`): file by file, exactly these */
const ASKS = { 'src/browser-attach.js': 1, 'src/server/browser-keeper.js': 1, 'src/server/mounts-plugins-wiring.js': 1 };   // the function itself · the start · the measure of an operator's base
const SPELLS = { 'src/browser-attach.js': 1, 'src/browser-profiles.js': 2, 'src/browser-verbs.js': 1 };                       // the function itself · the driver road's own place (its decision, its shell form) · that place read back by the tool
const census = (tree) => [['attachSocketDir(', ASKS], ['vs-ab-', SPELLS]].flatMap(([w, want]) => tree.map(([f, t]) => [f, w, times(t, w), want[f] || 0]).filter(([, , n, m]) => n !== m).map(([f, , n, m]) => `${f}: ${w} ×${n}, the table says ${m}`));
const found = census(TREE), planted = census([...TREE.filter(([f]) => f !== 'src/server/browser-keeper.js'), ['src/server/browser-keeper.js', `${TREE.find(([f]) => f === 'src/server/browser-keeper.js')[1]}\nconst folder = AT.attachSocketDir({ profileId });`], ['src/planted-reader.js', 'const folder = `${base}/vs-ab-${uid}/${profileId}`;']]);
ok(TREE.length > 300 && found.length === 0, `${TREE.length} files of src/ and data/bin/: the name is asked for by one start and one measure alone, and nobody spells the place by itself`, found);
ok(planted.length === 2 && /^src\/server\/browser-keeper\.js: attachSocketDir\( ×2/.test(planted[0]) && /^src\/planted-reader\.js: vs-ab- ×1/.test(planted[1]), 'RED: a second asker, and a reader that builds the name by itself, are each named', planted);
const KEEPER = TREE.find(([f]) => f === 'src/server/browser-keeper.js')[1];
/** every reader of an attach browser's folder in the keeper, by the line it stands on: each reads the record */
const READERS = [
  ['the start names that folder with the id of this VibeSpace', 'profileId, hub: hubSwitch() }))'],
  ['the start writes the folder it made on the record', 'rec.socketDir = so.dir;'],
  ["the keeper's own calls of the driver", 'attach: { cdp, socketDir: rec.socketDir || null }'],
  ["a conversation's lease (the words its tool runs the driver with)", "socketDir: rec && rec.launch === 'attach' ? rec.socketDir : null"],
  ["a Stop's sweep of what stands in the folder", 'fs.promises.readdir(rec.socketDir)'],
];
const missing = (text) => READERS.filter(([, line]) => times(text, line) !== 1).map(([what]) => what);
ok(missing(KEEPER).length === 0, `the start names the folder with the id, and the ${READERS.length - 1} readers in the keeper take it from the record`, missing(KEEPER));
const without = anchored(KEEPER, READERS[0][1], 'profileId }))', 'a start that hands no id');
ok(missing(without).join() === READERS[0][0], 'RED: a start that hands no id is named (two VibeSpaces of one user would meet in that folder)', missing(without));
const byItself = anchored(KEEPER, READERS[3][1], 'socketDir: AT.attachSocketDir({ uid: process.getuid(), profileId: p.id, hub: hubSwitch() }).dir', 'a lease that builds the name by itself');
ok(missing(byItself).join() === READERS[3][0] && census([['src/server/browser-keeper.js', byItself]]).some((l) => /^src\/server\/browser-keeper\.js: attachSocketDir\( ×2/.test(l)), 'RED: a lease that builds the name by itself is named by both tables', missing(byItself));
const cdp = AT.cdpUrlOf(1, '/devtools/browser/x'), lease = B.attachedEnvFor({ browserKey: 'bk-0123abcd', profileId: P1, cdpUrl: cdp, socketDir: plain }) || [], call = AT.attachCall(['tab', 'list'], {}, { cdp, socketDir: plain });
ok(lease.includes(`AGENT_BROWSER_SOCKET_DIR=${plain}`) && call.env.AGENT_BROWSER_SOCKET_DIR === plain, "a browser opened under the older name goes on where it is: the lease and the keeper's calls name the record's folder as it stands", { lease, env: call.env });

report();
