#!/usr/bin/env node
// B-ae8c THE PATH HALF AT THE TWO DOORS (主开发 r11929 / r11933, lane bl-ci). The journal's law: a line names no person's place and
// no hidden value IN THE COPY THAT LEAVES THE MACHINE. Two doors carry the journal off it: src/opslog.js (every console line, copied to
// the operations folder a fleet admin reads) and src/server/incident-wiring.js (the console ring, in every incident bundle a person
// sends). Both compose the same two readers on what leaves, line by line: the hidden-value shapes (src/secret-shapes.js
// redactSecrets, unchanged) and then THE PLACES (src/journal-place.js, PURE):
//   · under home — «[a path under the home folder]» and nothing after it;
//   · under the data folder — «[the data store <its code name>]» and nothing below it;
//   · under the install — «[the install]/<its own path>».
// Longest first, each with its real path; THEN a home of ANY machine by its shape (主开发 r11960: /home/<one>, /Users/<one>, /root,
// <drive>:\Users\<one>) — a paired machine's path holds a person's OS name too. The machine's own journal keeps whole lines (the doors hand the original console the
// whole arguments). WHAT IT CANNOT CATCH, measured where it can be: a path holding a blank leaves its tail («Files/a») behind the
// word — W1, printed below as it leaves; another machine's path OUTSIDE a home; a path in other words or other forms. The bundle's
// FROZEN files are not these doors' (r11494 (3)).
// Each door is driven for real, in this process: the opslog door writes to a scratch folder, and the ring's bundle is made through
// its own append route on a stand-in install. Each has its RED: a mutant copy of today's door (scripts/mutant-copy.mjs) lets the
// place and the hidden value out. Every planted value is built at run time from pieces.
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JP = require(path.join(REPO, 'src', 'journal-place.js'));
const HOME_W = JP.HOME_WORDS, INST_W = JP.INSTALL_WORDS;
const M = mutantCopies('journal-doors', REPO);   // ONE a suite: every red below is a copy of a file of this unit, its edit anchored

// ── THE PLACES, PURE ──
{
  const P = JP.placesOf({ home: '/h/u', install: '/opt/vs', real: { home: ['/net/homes/u'], install: ['/srv/vs-real'] } });
  const t = (x) => JP.placeText(x, P);
  const legs = {
    'home: the word and nothing after it': t('saved /h/u/clients/Acme/notes.txt done') === `saved ${HOME_W} done`,
    'home by its real path': t('at /net/homes/u/w/x.js') === `at ${HOME_W}`,
    'data: the store\'s code name and nothing below': t('wrote /opt/vs/data/uploads/' + ['who', 'example.org'].join('@') + '.pdf ok') === 'wrote [the data store uploads] ok',
    'data by the install\'s real path': t('/srv/vs-real/data/channels/x.json') === '[the data store channels]',
    'the data folder itself': t('in /opt/vs/data') === 'in [the data folder]',
    'install: its own relative path (a stack frame keeps :line:col)': t('at f (/opt/vs/src/opslog.js:12:3)') === `at f (${INST_W}/src/opslog.js:12:3)`,
    'longest first (data before install, install before home)': JP.placeText('/h/u/vs/data/a /h/u/vs/src/b /h/u/c', JP.placesOf({ home: '/h/u', install: '/h/u/vs' })) === `[the data store a] ${INST_W}/src/b ${HOME_W}`,
    'a prefix is a whole segment (/h/u2 is not under /h/u)': t('/h/u2/x') === '/h/u2/x',
    'a quote ends a path': t('"/h/u/a b"') === `"${HOME_W} b"`,
    'a line with no path is unchanged': t('the hub started in 12 ms') === 'the hub started in 12 ms',
    'no places: unchanged': JP.placeText('/h/u/x', []) === '/h/u/x',
  };
  const bad = Object.entries(legs).filter(([, v]) => !v).map(([k]) => k);
  ok(bad.length === 0, `THE PLACES (src/journal-place.js, PURE): ${Object.keys(legs).join('; ')}`, bad);
  // THE HOME SHAPES OF ANY MACHINE (主开发 r11960), after the literal places; each with its red (the helper without its shape line)
  const SH = {
    'a Linux home of another machine (/home/<one>)': ['saw /home/bob/clients/Acme/x.txt', `saw ${HOME_W}`],
    'a macOS home (/Users/<one>)': ['in /Users/alice/Desktop/a.pdf ok', `in ${HOME_W} ok`],
    'root\'s home (/root)': ['key at /root/.ssh/id_x', `key at ${HOME_W}`],
    'a Windows home, single separators': ['C:' + '\\' + 'Users' + '\\' + 'carol' + '\\' + 'Docs' + '\\' + 'a.docx', HOME_W],
    'a Windows home, doubled as a serialised line prints it': ['"C:' + '\\\\' + 'Users' + '\\\\' + 'dave' + '\\\\' + 'x"', `"${HOME_W}"`],
    'an OLD home printed from pieces (src/server/home-rename.js)': ['folder(s) of /home/olduser stay', `folder(s) of ${HOME_W} stay`],
  };
  const shapes = Object.entries(SH).filter(([, [i, o]]) => JP.placeText(i, []) !== o).map(([k]) => k);
  ok(shapes.length === 0, `THE HOME SHAPES (r11960): ${Object.keys(SH).join('; ')} — each the home words and nothing after`, shapes);
  const lit = JP.placeText('/home/u/vs/src/a.js /home/u/vs/data/channels/b /home/other/c', JP.placesOf({ home: '/home/u', install: '/home/u/vs' }));
  const keep = { 'a web address whose own path begins with /home is untouched': JP.placeText('https://example.org/home/bob/page', []) === 'https://example.org/home/bob/page',
    '/homework and /rootfs are no home': JP.placeText('/homework/x /rootfs/y', []) === '/homework/x /rootfs/y',
    'the literal places first: this machine\'s install and data folder keep their own words under its home': lit === `${INST_W}/src/a.js [the data store channels] ${HOME_W}` };
  const kept = Object.entries(keep).filter(([, v]) => !v).map(([k]) => k);
  ok(kept.length === 0, `THE SHAPES' EDGES: ${Object.keys(keep).join('; ')}`, { kept, lit });
  const jsrc = fs.readFileSync(path.join(REPO, 'src', 'journal-place.js'), 'utf8');
  const noShape = M.load('src/journal-place.js', anchored(jsrc, "  if (s.includes('/') || s.includes('\\\\')) s = s.replace(SHAPE_RE, HOME_WORDS);", '', 'journal-place without its shapes'), 'no-shapes');
  const leak = Object.entries(SH).filter(([, [i]]) => noShape.placeText(i, []) === i).map(([k]) => k);
  ok(leak.length === Object.keys(SH).length, 'RED: the helper without its shape line lets every home shape out whole', leak);
  const w1p = JP.placeText('/Users/bob/My Files/a.txt', []);
  console.log(`  W1 on a paired machine's home — «/Users/bob/My Files/a.txt» leaves as «${w1p}»`);
  ok(w1p === `${HOME_W} Files/a.txt`, 'W1 on a paired machine\'s home: the blank\'s tail is what leaves after the word (measured)', w1p);
  // W1 (主开发 r11933): A PATH HOLDING A BLANK ends at the blank — its tail stays behind the word. Measured, not guessed: printed as it leaves.
  const w1 = t('/h/u/My Files/a.txt');
  console.log(`  W1 measured — «/h/u/My Files/a.txt» leaves as «${w1}»`);
  ok(w1 === `${HOME_W} Files/a.txt`, 'W1: a path holding a blank leaves its tail («Files/a.txt») behind the word — the limit, said and measured', w1);
}

// the planted line: a home path, a data path holding an address, an install frame, a hidden value — each built here, at run time
const HOME = os.homedir();
const MARK = 'jd-' + crypto.randomBytes(4).toString('hex');
const SECRET = ['gh', 'p', '_'].join('') + crypto.randomBytes(20).toString('hex');   // a known-prefix shape (src/secret-shapes.js R4)
const plant = (install) => `${MARK} ${HOME}/clients/Acme/notes.txt ${install}/data/uploads/${['who', 'example.org'].join('@')}.pdf at (${install}/src/x.js:3:4) key ${SECRET} end`;
const plantW1 = `${MARK}-w1 ${HOME}/My Files/a.txt`;
const judgeOut = (txt, install) => {   // → [] when the line left masked
  const out = [];
  if (txt.includes(HOME + '/')) out.push('the home path');
  if (txt.includes('/clients/Acme')) out.push('a folder name under home');
  if (txt.includes(install + '/data') || txt.includes(['who', 'example.org'].join('@'))) out.push('the data path or the file\'s own name');
  if (txt.includes(SECRET)) out.push('the hidden value');
  if (!txt.includes(HOME_W) || !txt.includes('[the data store uploads]') || !txt.includes(`${INST_W}/src/x.js:3:4`) || !txt.includes('«redacted»')) out.push('the words');
  return out;
};
// the suite's own console stays quiet while the planted lines pass through the doors' wrappers (they hold a planted value)
const realLog = console.log.bind(console);
let quiet = false;
console.log = (...a) => { if (!quiet) realLog(...a); };
const say = (line) => { quiet = true; try { console.log(line); } finally { quiet = false; } };
const waitFor = async (file, needle, ms = 5000) => {   // the opslog door appends async: wait until the marked line LANDS (bounded)
  const end = Date.now() + ms;
  for (;;) {
    const t = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (t.includes(needle) || Date.now() > end) return t;
    await new Promise((r) => setTimeout(r, 20));
  }
};
const day = () => `server-${new Date().toISOString().slice(0, 10)}.log`;

// ── THE OPERATIONS-LOG DOOR (src/opslog.js), driven in this process; its red, a mutant copy of today's door ──
{
  const dir = scratchDir('jd-opslog'), mdir = scratchDir('jd-opslog-mut');
  process.env.VIBESPACE_OPSLOG_DIR = dir;
  const real = require(path.join(REPO, 'src', 'opslog.js'));
  real.setupOpslog('jd');
  await waitFor(path.join(dir, day()), 'server start');   // the door activates after its folder's mkdir: plant only once its tee stands
  const src = fs.readFileSync(path.join(REPO, 'src', 'opslog.js'), 'utf8');
  const CALL = ".map(_outward).join('')";
  process.env.VIBESPACE_OPSLOG_DIR = mdir;
  const mut = M.load('src/opslog.js', anchored(src, CALL, ".join('')", 'opslog without its mask'), 'no-outward');
  mut.setupOpslog('jd-mut');
  await waitFor(path.join(mdir, day()), 'server start');
  delete process.env.VIBESPACE_OPSLOG_DIR;
  say(plant(REPO)); say(plantW1); say(`${MARK}-end`);
  const got = await waitFor(path.join(dir, day()), `${MARK}-end`), gotM = await waitFor(path.join(mdir, day()), `${MARK}-end`);
  const line = got.split('\n').find((l) => l.includes(MARK + ' ')) || '', w1 = got.split('\n').find((l) => l.includes(MARK + '-w1')) || '';
  const lineM = gotM.split('\n').find((l) => l.includes(MARK + ' ')) || '';
  ok(src.split(CALL).length === 2 && line !== '' && judgeOut(line, REPO).length === 0 && got.includes('host=[this machine]'),
    'THE OPERATIONS-LOG DOOR: a console line holding a home path, a data path with an address in its file name, an install frame and a hidden value leaves the machine as the words and «redacted»; the boot line names no machine', judgeOut(line, REPO));
  console.log(`  W1 at the opslog door — leaves as «${w1.replace(/^.*?\] /, '')}»`);
  ok(w1.includes(`${HOME_W} Files/a.txt`), 'W1 at the opslog door: the blank\'s tail is what leaves after the word (the limit, measured)', w1);
  ok(lineM !== '' && judgeOut(lineM, REPO).length >= 4, 'RED: a mutant copy of today\'s opslog door (its batch not masked) lets the home path, the folder names, the data path and the hidden value out', judgeOut(lineM, REPO));
}

// ── THE INCIDENT RING (src/server/incident-wiring.js), made into a bundle through its own append route on a stand-in install ──
{
  const drive = (wiring, install) => {
    const routes = {};
    const app = { post: (p, f) => { routes['POST ' + p] = f; }, get: (p, f) => { routes['GET ' + p] = f; } };
    fs.mkdirSync(path.join(install, 'data', 'incidents', 'inc-jd'), { recursive: true });
    wiring.create({ app, rootDir: install, getActiveSessions: () => new Map(), getHosts: () => null, getNoConvoRef: () => ({ map: new Map() }),
      readLayouts: () => ({}), sysinfo: { history: () => [] }, listLayoutHistory: () => [] });
    return routes;
  };
  const inst = scratchDir('jd-install'), minst = scratchDir('jd-install-mut');
  const R = drive(require(path.join(REPO, 'src', 'server', 'incident-wiring.js')), inst);
  const src = fs.readFileSync(path.join(REPO, 'src', 'server', 'incident-wiring.js'), 'utf8');
  const MASK = "  out.console = out.console.map((e) => ({ ...e, m: _outward(e.m) }));";
  const RM = drive(M.load('src/server/incident-wiring.js', anchored(src, MASK, '', 'the ring without its mask'), 'no-outward'), minst);
  say(plant(inst)); say(plant(minst));
  const bundleOf = (routes, install) => {
    let answer = null;
    routes['POST /api/incident/:id/append']({ params: { id: 'inc-jd' }, body: {} }, { json: (x) => { answer = x; }, status: () => ({ json: (x) => { answer = x; } }) });
    const f = JSON.parse(fs.readFileSync(path.join(install, 'data', 'incidents', 'inc-jd', 'followup.json'), 'utf8'));
    return { answer, lines: (f.server.console || []).map((e) => e.m).filter((m) => m.includes(MARK + ' ')) };
  };
  const B = bundleOf(R, inst), BM = bundleOf(RM, minst);
  const mine = B.lines.filter((m) => m.includes(INST_W) || m.includes(inst));
  ok(src.split(MASK).length === 2 && !!B.answer && B.answer.ok === true && mine.length >= 1 && mine.every((m) => judgeOut(m, inst).length === 0),
    'THE INCIDENT RING: the planted line, as it stands in the bundle a person sends, names no home path, no folder under it, no data path or file name, and no hidden value', mine.map((m) => judgeOut(m, inst)));
  const leaked = BM.lines.filter((m) => m.includes(minst));
  ok(leaked.length >= 1 && leaked.every((m) => judgeOut(m, minst).length >= 4), 'RED: a mutant copy of today\'s ring (its bundle line not masked) lets the place and the hidden value into the bundle', leaked.map((m) => judgeOut(m, minst)));
}

// ── WHAT IT COSTS (said, not judged here: the suite's row is read QUIET by the kit, and the figure goes in the unit's line) ──
{
  const P = JP.placesOf({ home: HOME, install: REPO });
  const { redactSecrets } = require(path.join(REPO, 'src', 'secret-shapes.js'));
  const lines = Array.from({ length: 2000 }, (_, i) => `[warn] ${i} ` + 'x'.repeat(200) + ` ${REPO}/src/a.js:1:2 ` + 'y'.repeat(200) + '\n');
  const t0 = process.hrtime.bigint();
  const out = lines.map((l) => JP.placeText(redactSecrets(l).text, P));
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(`  COST — the composed mask over 2000 lines of ~430 characters (opslog's burst bound): ${ms.toFixed(1)} ms`);
  ok(out.length === 2000 && out.every((l) => l.includes(INST_W)), 'the composed mask runs over a full opslog burst (2000 lines) and masks each — its time said above', { ms });
}
report();
