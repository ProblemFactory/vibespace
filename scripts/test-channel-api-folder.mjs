#!/usr/bin/env node
// test-channel-api-folder — A STORAGE'S COMMAND IN A CONVERSATION WHOSE MODE PROMISES ITS FOLDER, where the program asked nobody (主开发 r17002 / r17035, lane bl-storage)
//   ① THE ONE READER of a command's paths (src/channel-api.js `rclonePaths`): past which flags it reads, each held to the kept copy of the program's own list; a flag it does not know stops it
//   ② WHAT A COMMAND CHANGES ON THIS MACHINE (`rcloneChangesHere`): each place by name, or that it is not told
//   Each beside a copy of the product without that step (RED). In this process; no program is started.
// Run: node scripts/test-channel-api-folder.mjs
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { FLAG_SHAPES, READ_AT } from './lib/rclone-settings.mjs';
import { shapesOfHelp } from './lib/rclone-help.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MUT = mutantCopies('channel-api-folder', REPO), LISTS = 'src/channel-api.js';
const F = require(path.join(REPO, LISTS)), copy = (f, a, b, tag) => MUT.load(f, anchored(text(f), a, b, tag), tag);

console.log('① the one reader of a command\'s paths');
{
  const NONE = F.RCLONE_TAKES_NONE, ONE = F.RCLONE_TAKES_ONE, WANT = { paths: ['VS:b/x', './x'], stop: null };
  const kept = (M) => [...M.RCLONE_TAKES_NONE.filter((f) => !FLAG_SHAPES.none.includes(f.slice(2))), ...M.RCLONE_TAKES_ONE.filter((f) => !FLAG_SHAPES.one.includes(f.slice(2)))];
  ok(READ_AT === F.RCLONE_VERSION && NONE.length + ONE.length < 80 && NONE.length > 15 && ONE.length > 30 && same(kept(F), []) && !FLAG_SHAPES.none.some((f) => FLAG_SHAPES.one.includes(f)), 'the list is short and closed, and each of its flags takes the next word or not as the program\'s own list says, read at the pinned version', { off: kept(F), n: [NONE.length, ONE.length] });
  const letters = [...'PqvnucI'].filter((l) => !FLAG_SHAPES.none.includes(FLAG_SHAPES.short[l]) || !NONE.includes(`--${FLAG_SHAPES.short[l]}`) || !F.RCLONE_SHORT_NONE.test(`-${l}`));
  ok(same(letters, []) && FLAG_SHAPES.short.f === 'filter' && ONE.includes('--filter') && [...'abdefghijklmoprstwxyzMLRTFO'].every((l) => !F.RCLONE_SHORT_NONE.test(`-${l}`)), 'its short forms are those flags\' own letters, and no other letter passes', letters);
  // each flag, in every way it is written, before the paths, between them and behind them: the paths are the same two
  const ways = (f, v) => (v === null ? [[f], [`${f}=true`]] : [[f, v], [`${f}=${v}`]]), spots = (w) => [['copy', ...w, 'VS:b/x', './x'], ['copy', 'VS:b/x', ...w, './x'], ['copy', 'VS:b/x', './x', ...w]];
  const wrong = (M) => [...M.RCLONE_TAKES_NONE.map((f) => [f, null]), ...M.RCLONE_TAKES_ONE.map((f) => [f, '-4'])].filter(([f, v]) => !ways(f, v).every((w) => spots(w).every((a) => same(M.rclonePaths(a), WANT)))).map(([f]) => f);
  ok(same(wrong(F), []), 'past each of them, joined or with its value as the next word (one that begins with a dash too), the paths are the same two wherever it stands', wrong(F));
  ok([['-P'], ['-Pv'], ['-vv'], ['-f', '- *.tmp'], ['-f=- *.tmp'], ['-f- *.tmp']].every((w) => spots(w).every((a) => same(F.rclonePaths(a), WANT))), 'the short forms too, a cluster of switches and a filter written tight');
  const stops = { '--no-such': ['--no-such'], '--suffix': ['--suffix', '.old'], '--local-encoding': ['--local-encoding=None'], '-l': ['-l'], '-Pl': ['-Pl'], '-M': ['-M'], '--': ['--'], '--inplace': ['--inplace'], '--Progress': ['--Progress'] };
  const at = Object.entries(stops).filter(([f, w]) => !spots(w).every((a) => F.rclonePaths(a).stop === f));
  ok(same(at, []) && same(F.rclonePaths(['copy', '--no-such', 'VS:b/x', './x']).paths, []) && same(F.rclonePaths(['copy', 'VS:b/x', '--no-such', './x']).paths, ['VS:b/x']) && F.rclonePaths(['copy', 'VS:b/x', './x', '--transfers']).stop === '--transfers', 'a flag that is not in the list stops the reading, wherever it stands, and so does one whose value is missing; the paths before it are told', at);
  const moved = copy(LISTS, "const RCLONE_TAKES_NONE = Object.freeze(('progress ", "const RCLONE_TAKES_NONE = Object.freeze(('transfers progress ", 'shape-wrong'), says = (M) => M.rclonePaths(['copy', '--transfers', '4', 'VS:b/x', './x']).paths;
  ok(same(says(F), ['VS:b/x', './x']) && same(says(moved), ['4', 'VS:b/x', './x']) && same(kept(moved), ['--transfers']), 'RED (a flag with the wrong shape, in a copy): its value is read as the first path, so another place would be judged than the one that is written; the kept list names it', says(moved));
  // the class goes by the same reader
  const cls = (M, ...a) => { const c = M.rcloneClassOf(a[0], a, 'VS'); return [c.cls, c.sensitive, c.lands].filter(Boolean).join(' '); };
  ok(cls(F, 'copy', '--progress', '--transfers', '4', 'VS:b/x', './x') === 'read ./x' && cls(F, 'moveto', '-v', 'VS:b/x', 'VS:b/y') === 'write' && cls(F, 'copy', '--no-such', 'VS:b/x', './x') === 'write' && cls(F, 'move', '--no-such', 'VS:b/x', 'VS:b/y') === 'write leaves' && cls(F, 'copy', 'VS:b/x', './x', '--no-such', '4') === 'read ./x', 'a download with such flags first is one, and a rename on the storage a plain change; a flag that is not read before the paths leaves the class as it was, and one behind them moves none of the two');
  // the real program's help, as the row on it reads it (scripts/test-channel-api-rclone.mjs ⑪c)
  const HELP = 'Usage:\n  rclone copy --words like these\n\nFlags:\n      --create-empty-src-dirs   Create --empty dirs\n  -h, --help                    help for copy\n\nFlags for anything (flag group Copy):\n      --transfers int           Number (default 4)\n  -v, --verbose count           Print lots more stuff\n  -f, --filter stringArray      Add a rule\n';
  ok(same(shapesOfHelp(HELP), { 'create-empty-src-dirs': { takes: false, short: null }, help: { takes: false, short: 'h' }, transfers: { takes: true, short: null }, verbose: { takes: false, short: 'v' }, filter: { takes: true, short: 'f' } }) && same(shapesOfHelp('--x int  y'), {}), 'the program\'s own help is read as its shapes: a value\'s kind stands behind one space, a count takes none', shapesOfHelp(HELP));
}

console.log('② what a command changes on this machine');
{
  const at = (M, ...a) => { const r = M.rcloneChangesHere(a, 'VS'); return r.places ? `${r.here} ${r.places.map((p) => `${p.path}${p.file ? ' (by name)' : ''}`).join(', ')}`.trim() : `${r.here} ?`; };
  const ROWS = [
    // what a command does to this machine, each place it changes; «(by name)» = the very name, a link's own too
    [['lsf', 'VS:b'], 'nothing'], [['copy', './x', 'VS:b/x'], 'nothing'], [['delete', 'VS:b/x', '--min-age', '30d'], 'nothing'], [['copy', 'VS:a', 'VS:b', '--backup-dir', 'VS:old'], 'nothing'], [['cat', 'VS:b/x', '--no-such'], 'nothing'],
    [['copy', 'VS:b/x', './x'], 'writes ./x'], [['copy', '-P', 'VS:b/x', './x'], 'writes ./x'], [['copyto', 'VS:b/x', '/srv/x'], 'writes /srv/x (by name)'], [['mkdir', './d'], 'writes ./d'], [['touch', './f'], 'writes ./f (by name)'], [['purge', './d'], 'writes ./d (by name)'],
    [['move', './x', 'VS:b/x'], 'writes ./x'], [['move', '/a', '/b'], 'writes /a, /b'], [['moveto', '/a', '/b'], 'writes /a (by name), /b (by name)'], [['sync', 'VS:d', './d', '--backup-dir=./old', '--backup-dir', './old2'], 'writes ./d, ./old, ./old2'],
    [['copyurl', 'https://example.com/x', './x'], 'writes ./x (by name)'], [['copyurl', 'https://example.com/x', './d', '--auto-filename'], 'writes ./d'], [['copy', './x', 'VS:b', '--combined', './r.txt', '--error=/e.txt', '--match', '-'], 'writes ./r.txt (by name), /e.txt (by name)'],
    [['copy', 'VS:b/x', './a:b'], 'writes ./a:b'], [['copy', 'VS:b/x', 'd/a:b'], 'writes d/a:b'], [['copy', 'VS:b/x', '~/x'], 'writes ~/x'], [['dedupe', 'newest', './d'], 'writes ./d'],
    // what is not told
    [['copy', './x', 'VS:b', '--no-such'], 'unread ?'], [['copy', '--no-such', './x', 'VS:b'], 'unread ?'], [['sync', './d', 'VS:d', '--suffix', '.old'], 'unread ?'], [['copy', 'VS:b/x', 'OTHER:x'], 'unread ?'], [['copy', 'VS:b/x', ':local:/x'], 'unread ?'], [['copy', 'VS:b/x', '..:x'], 'unread ?'], [['copy', 'VS:b/x', 'vs:x'], 'unread ?'],
    [['copy', 'VS:b/x'], 'unread ?'], [['backend', 'restore', 'VS:b'], 'unread ?'], [['archive', 'extract', 'VS:a.zip', 'VS:d'], 'unread ?'], [['bisync', 'VS:a', 'VS:b'], 'writes ?'], [['copy', './x', 'VS:b', '--backup-dir', ':local:/x'], 'writes ?'], [['copy', ':cache:VS:b/x', 'VS:b/y'], 'writes ?'], [['hashsum', 'MD5', 'VS:b', '--output-file', './x'], 'writes ?'],
  ];
  const wrong = (M) => ROWS.filter(([a, w]) => at(M, ...a) !== w).map(([a]) => `${a.join(' ')}: ${at(M, ...a)}`);
  ok(ROWS.length === 36 && same(wrong(F), []), 'each place of this machine a command changes, by its paths, its --backup-dir and the file of a report; what its words do not say is said to be untold', wrong(F));
  const first = copy(LISTS, 'if (stop && !RCLONE_READ.includes(cmd)) return', 'if (false) return', 'behind-unread');
  ok(at(first, 'copy', './x', 'VS:b', '--no-such') === 'nothing', 'RED (an unknown flag behind the paths passed over, in a copy): a command that may write a file by it is said to change nothing here', wrong(first));
  const one = copy(LISTS, '    changes(b, false, says);\n', '', 'backup-untold');
  ok(at(one, 'sync', 'VS:d', './d', '--backup-dir', '/old') === 'writes ./d', 'RED (its --backup-dir not told, in a copy): the files it replaces go to a place nobody looks at', at(one, 'sync', 'VS:d', './d', '--backup-dir', '/old'));
}
report();
