#!/usr/bin/env node
// test-copy-end.mjs — ROW B-1309, STEP B (主开发 r18244 / r18294): THE END OF THE COPY ALONE. Past the fetch's bound a paired machine's
// conversation grows here by its new end; where its program cut its own last rows out of the file in place, the copy's end is not the
// file's any more and no whole fetch can bring it. The rule and the landing are src/copy-end.js, the asks src/hosts.js `endAnew`; what a
// whole landing is, and what the seam says, is scripts/test-copy-landing.mjs.
//   ⑴ WHERE THE TWO PART, as data: the place behind the last whole row both share, or none
//   ⑵ THE ASKS, on both roads (the agent's and ssh): two rows less and six new ones; cut and not grown; a character cut in the middle:
//      the copy is the file, byte for byte, for one mebibyte and the end, and never the whole
//   ⑶ WHAT KEEPS TODAY's SENTENCE: another head, an end that parts before that mebibyte, more behind it than a fetch may bring; a
//      helper's log is shown as it was kept
//   ⑷ UNDER THE READS: the file grows, another one is put there, a read falls short, zero bytes: nothing of it lands, the next look asks
//   ⑸ THE LANDING: proven before its name, or the old copy stands; a hub that stops in the middle, a machine removed meanwhile; a disk
//      with no room; the number is a new one; what a stopped hub left goes; the kept part moves a step at a time
//   ⑹ WHERE THE DISK CANNOT CLONE an act writes the whole copy anew: one act, then none for five minutes
// In process: a made-up machine in memory answers both roads. No child process, no wait on a clock.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { checker, verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-copyend-'));
process.env.HOME = home;
const HOSTS = 'src/hosts.js', RULE = 'src/copy-end.js', read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { HostManager } = require(path.join(REPO, HOSTS)), END = require(path.join(REPO, RULE)), STANDS = require(path.join(REPO, 'src/copy-stands.js'));
const edit = anchored;   // each red copy leaves ONE thing out, found once (scripts/scratch.mjs)
const copies = mutantCopies('copy-end', REPO);
const hostsWith = (tag, from, to) => copies.load(HOSTS, edit(read(HOSTS), from, to, HOSTS), tag).HostManager;
// a landing with one thing left out, and a hub that lands by it
const ruleWith = (tag, from, to) => copies.write(RULE, edit(read(RULE), from, to, RULE), tag, { esm: false });
const hubBy = (tag, from, to) => copies.load(HOSTS, edit(read(HOSTS), "require('./copy-end.js')", `require(${JSON.stringify(ruleWith(tag, from, to))})`, HOSTS), tag).HostManager;

const SEAM = Number(/^const SEAM_BYTES = (\d+);/m.exec(read(HOSTS))[1]), MB = END.TAIL_BYTES, SAME = END.SAME_BYTES, TAIL = MB + SEAM;   // TAIL: the one ask for the copy's own range, that mebibyte and a seam's bytes before it
const row = (tag, i, width = 60) => JSON.stringify({ type: 'user', uuid: `${tag}-${String(i).padStart(4, '0')}`, message: { role: 'user', content: `file ${tag}, line ${i} ${'.'.repeat(width)}` } }) + '\n';
const rows = (tag, from, to, width) => Buffer.from(Array.from({ length: to - from }, (_, i) => row(tag, from + i, width)).join(''));
const letter = (buf, words) => { const b = Buffer.from(buf), i = b.indexOf(words); if (i < 0) throw new Error(`the scene has no «${words}»`); b.write('Z', i + 5); return b; };   // one letter of one row is another

console.log('⑴ WHERE THE TWO PART: the place behind the last whole row both share');
{
  const N = 70000, a = Buffer.alloc(N, 0x61), at = [0, 1, 15, 16, 17, 255, 256, 257, 4095, 4096, 4097, 65535, 65536, 65537, 69999];
  const found = at.map((i) => { const b = Buffer.from(a); b[i] = 0x62; return END.sharedBytes(a, b); });
  ok(found.join() === at.join() && END.sharedBytes(a, Buffer.from(a)) === N && END.sharedBytes(a, a.subarray(0, 5000)) === 5000 && END.sharedBytes(a, Buffer.alloc(0)) === 0, `how many first bytes two pieces share: the place of the one that differs, at each of ${at.length} places round the steps it is looked for in; two alike share all, a shorter one its own length`, found);
  const L = rows('A', 0, 60), P = rows('A', 0, 58).length, bound = (n) => { const b = Buffer.from(L); b[n] ^= 1; return END.partsAt(L, b, 0); };
  const NL = L.lastIndexOf(0x0a, SAME - 1) + 1, wide = Buffer.from(row('A', 0).repeat(40) + `{"words":"${'漢'.repeat(20)}"}\n`), twin = Buffer.from(String(wide).replace(/漢"}\n$/, '漣"}\n')), differs = END.sharedBytes(wide, twin);
  ok(END.partsAt(L, letter(L, 'file A, line 58 '), 1000) === 1000 + P && END.partsAt(L, Buffer.concat([L.subarray(0, P), rows('N', 0, 6)]), 0) === P && END.partsAt(L, L.subarray(0, P), 0) === P && END.partsAt(L, L.subarray(0, P - 10), 0) === rows('A', 0, 57).length, 'a letter in the middle of a row, other rows from a row\'s end on, a file that ends there or inside a row: the whole rows alone are kept, counted from where the piece began');
  ok(wide[differs] !== twin[differs] && (wide[differs] & 0xc0) === 0x80 && END.partsAt(wide, twin, 0) === Buffer.from(row('A', 0).repeat(40)).length, 'the first byte that differs stands inside a character: that row is not kept', differs);
  ok(bound(SAME - 1) === null && bound(SAME) === NL && END.partsAt(Buffer.alloc(9000, 0x61), Buffer.concat([Buffer.alloc(8000, 0x61), Buffer.from('b')]), 0) === null, `fewer than ${SAME} equal bytes, or no row's end among them: no such place; ${SAME} are enough`, [bound(SAME - 1), bound(SAME), NL]);
  const few = require(ruleWith('few', 'if (same < SAME_BYTES) return null;', '')), half = require(ruleWith('half', 'return nl < 0 ? null : from + nl + 1;', 'return from + same;'));
  ok(verdictOf(few.partsAt(L, letter(L, 'file A, line 3 '), 0) === rows('A', 0, 3).length && half.partsAt(wide, twin, 0) === differs), 'RED (a handful of equal bytes is enough): another file is taken for this one; RED (cut at the byte): half a character is kept', [few.partsAt(L, letter(L, 'file A, line 3 '), 0), half.partsAt(wide, twin, 0)]);
}

// ── THE MACHINE in memory, and a hub that reaches it by one road ──
let k = 0;
const inoOf = (f) => String(fs.statSync(f, { bigint: true }).ino), beside = (c) => fs.readdirSync(path.dirname(c)).filter((f) => f.startsWith(path.basename(c) + '.') && !f.endsWith('.meta'));
const gone = () => Object.assign(new Error('ssh: connect to host k.example port 22: Connection refused'), { code: 255 });
const world = (HM, slab) => {
  const m = { path: '/home/u/.claude/projects/-w/k.jsonl', data: null, mtime: 1000, id: { ino: '5001', born: 1000 }, asked: [], reads: 0, under: null };
  // one piece of its file: `under` = what comes to pass there when that read is asked for: it may change the file, or say what is answered
  const piece = (at, len) => { m.asked.push(`${at}+${len}`); const said = m.under && m.under(++m.reads, at, len); return said || m.data.subarray(at, at + len); };
  const hm = new HM({ dataDir: path.join(home, 'hub', String(++k)) });
  hm._state.hosts.push(slab ? { id: 'hk', name: 'K', transport: 'dial' } : { id: 'hk', name: 'K' });
  hm._ssh = async (h, cmd) => {
    if (slab) throw gone();
    if (/^cat |; cat "\$f"' sh /.test(cmd)) return piece(0, m.data.length);
    const t = /tail -c \+"\$2" "\$f"(?: \| head -c "\$3")?' sh '[^']*' '(\d+)'(?: '(\d+)')?/.exec(cmd);
    if (t) { const at = Number(t[1]) - 1; return piece(at, t[2] ? Number(t[2]) : m.data.length - at); }
    return Buffer.from(`${m.data.length} ${m.mtime}\n${m.path}\n${m.id.ino} ${m.id.born} ${m.id.born + 100}\n`);
  };
  if (slab) hm.deviceBounded = async () => ({
    runCmd: async () => ({ stdout: m.path + '\n', stderr: '', code: 0 }),
    fsStat: async () => ({ ok: true, stat: { size: m.data.length, mtimeMs: m.mtime * 1000, isDir: false, mode: 33188, link: false, ino: m.id.ino, born: m.id.born * 1000 } }),
    fsReadRange: async (q, at, len) => ({ data: piece(at, len), counted: true }),
  });
  hm._cloneCopy = async (from, to) => { await fs.promises.copyFile(from, to); return true; };   // a disk that clones, as the hub sees one
  return { m, hm };
};
const CAP = 2048;
/** `old` copied; then `next` stands at the same path. `looks` more fetches, each told what may happen under it and what stands there before it
 *  → { c, ino, looks: [«what the fetch said · what the copy is · what was asked · the line under the window · files left beside it»] } */
const scene = async (HM, slab, next, { old = L, cap = CAP, before = null, looks = [{}] } = {}) => {
  const sid = `77777777-0000-4000-8000-${String(k + 1).padStart(12, '0')}`, { m, hm } = world(HM, slab);
  m.data = old; const c = await hm.fetchTranscript('hk', 'claude', sid), ino = inoOf(c), out = [], words = []; STANDS.readBy(c, { host: 'hk', backend: 'claude', id: sid }); const since = STANDS.tick();   // a window is drawn from it
  Object.assign(m, { data: next, mtime: 2000 }); if (before) await before({ hm, m, c });
  for (const l of looks) {
    const stood = fs.readFileSync(c); m.asked.length = 0; m.reads = 0; m.under = l.under ? (...x) => l.under(m, ...x) : null; if (l.first) await l.first({ hm, m, c });
    let said = '-'; const look = {}; try { await hm.fetchTranscript('hk', 'claude', sid, { maxBytes: cap, look }); } catch (e) { said = (e && e.code) || 'threw'; }
    words.push(said !== '-' ? 'refused' : look.endLater ? 'later' : look.unanswered ? 'not read' : 'read');   // what who asked is told of this look
    if (l.after) await l.after({ hm, m, c }); hm._hostDownUntil?.clear();
    const got = fs.readFileSync(c), word = STANDS.standsRecord(`/remote-jsonl/hk/${sid}.jsonl`);
    out.push([said, got.equals(m.data) ? 'the file' : got.equals(stood) ? 'as it stood' : 'neither', m.asked.join(' ') || 'nothing', word ? 'a line' : '-', beside(c).join() || '-'].join(' · '));
  }
  return { c, hm, m, ino, looks: out, words: words.join(', '), told: STANDS.movedSince('hk', 'claude', sid, since) };
};
const L = rows('A', 0, 60), P = rows('A', 0, 58).length, CUT = Buffer.concat([L.subarray(0, P), rows('N', 0, 6)]), HEAD = `0+${SEAM}`, seamOf = (n) => `${n - SEAM}+${SEAM}`;
// what an act asks for, in its order: the seam (not of a file shorter than the copy), the first bytes, the last mebibyte of the copy's range and a seam's bytes before it, what stands behind P with the seam before it
const asks = (held, size, keep, { seam = size >= held } = {}) => { const from = Math.max(0, held - TAIL); return [...(seam ? [seamOf(held)] : []), HEAD, `${from}+${Math.min(held, size) - from}`, `${keep - SEAM}+${size - keep + SEAM}`].join(' '); };
const LONG = rows('A', 0, 400, 4000), PL = rows('A', 0, 398, 4000).length, LONGCUT = Buffer.concat([LONG.subarray(0, PL), rows('N', 0, 6, 4000)]);   // longer than that mebibyte
const LANDS = (asked) => `- · the file · ${asked} · - · -`, REFUSED = (asked) => `ECOPYREPLACED · as it stood · ${asked} · a line · -`, WAITS = (asked, line = '-') => `- · as it stood · ${asked} · ${line} · -`, NONE = LANDS('nothing');
const ROADS = [['the agent\'s road', true], ['the ssh road', false]];
const say = console.warn, journal = []; console.warn = (...x) => { journal.push(x.map(String).join(' ')); };

console.log('⑵ THE ASKS: what the copy and the file still share stays, and the end alone is fetched');
{
  const never = hostsWith('never', 'if (!copyNow || headWord === false || !goesOnFrom(remotePath, size, localSize)) return false;', 'return false;'), notShort = hostsWith('not-short', '(otherFile(fid) || blindDelta(fid) || localSize > size) && await endAnew(atEnd)', '(otherFile(fid) || blindDelta(fid)) && await endAnew(atEnd)');
  const notShortSsh = hostsWith('not-short-ssh', '(observed.replaced || otherFile(fidSsh) || blindDelta(fidSsh) || localSizeSsh > size) && await endAnew(atEndSsh)', '(observed.replaced || otherFile(fidSsh) || blindDelta(fidSsh)) && await endAnew(atEndSsh)');
  const GROWN = Buffer.concat([CUT, rows('N', 6, 8)]), LETTER = letter(L, 'file A, line 58 ');
  for (const [road, slab] of ROADS) {
    const s = await scene(HostManager, slab, CUT, { before: ({ c }) => fs.chmodSync(c, 0o640), looks: [{}, {}, { first: ({ m }) => Object.assign(m, { data: GROWN, mtime: 3000 }) }, {}] });
    ok(s.looks[0] === LANDS(asks(L.length, CUT.length, P)) && s.looks[1] === NONE, `(${road}) two rows cut out of the end and six written behind: the copy is the file, byte for byte; the next look asks nothing`, s.looks);
    ok(s.looks[2] === LANDS(`${seamOf(CUT.length)} ${CUT.length - SEAM}+${GROWN.length - CUT.length + SEAM}`) && s.looks[3] === NONE, `(${road}) …and from then on it grows by its new end, as any copy past the bound`, s.looks);
    ok(inoOf(s.c) !== s.ino && s.told === true && (fs.statSync(s.c).mode & 0o777) === 0o640 && STANDS.conversation('hk', 'claude', path.basename(s.c, '.jsonl')) === false, `(${road}) it is a file of its own, never the old one written over, and a window that was drawn from the old one is told; nothing says that it stands still`, { told: s.told });
    const big = await scene(HostManager, slab, LONGCUT, { old: LONG, cap: 100000 });
    ok(LONG.length > 1.5 * MB && big.looks[0] === LANDS(asks(LONG.length, LONGCUT.length, PL)) && big.looks[0].includes(` ${LONG.length - TAIL}+${TAIL} `), `(${road}) a copy of ${LONG.length} bytes: one mebibyte is asked for, with a seam's bytes before it, and the end, never the whole`, big.looks);
    const red = await scene(never, slab, CUT, { looks: [{}, {}] });
    ok(verdictOf(red.looks[0] === REFUSED(seamOf(L.length)) && red.looks[1] === red.looks[0]), `RED (${road}, the rule before this one): it stands still for good, under the line that the file was replaced`, red.looks);
    const short = await scene(HostManager, slab, L.subarray(0, P), { looks: [{}, {}] }), inside = await scene(HostManager, slab, L.subarray(0, L.length - 10)), shortR = await scene(slab ? notShort : notShortSsh, slab, L.subarray(0, P));
    ok(short.looks[0] === LANDS(asks(L.length, P, P)) && short.looks[1] === NONE && inside.looks[0] === LANDS(asks(L.length, L.length - 10, rows('A', 0, 59).length)), `(${road}) cut and not grown yet, at a row's end or inside one: the copy is as short as the file`, [short.looks, inside.looks]);
    ok(verdictOf(shortR.looks[0].split(' · ').slice(1, 3).join() === 'as it stood,nothing'), `RED (${road}, only a file at least as long as the copy): nothing is asked, and the copy waits until the file grows past its old end`, shortR.looks);
    const even = await scene(HostManager, slab, LETTER);
    ok(even.looks[0] === LANDS(asks(L.length, L.length, P)), `(${road}) one letter written anew, the file as long as before`, even.looks);
    const other = await scene(HostManager, slab, CUT, { before: ({ m }) => { m.id = { ino: '5002', born: 1500 }; } });
    ok(other.looks[0] === LANDS([HEAD, seamOf(L.length), ...asks(L.length, CUT.length, P).split(' ').slice(2)].join(' ')) && JSON.parse(fs.readFileSync(other.c + '.meta', 'utf8')).ino === '5002', `(${road}) the same under another number: the first bytes and the seam are asked once, and the record takes the number`, other.looks);
  }
}

console.log('⑶ WHAT KEEPS TODAY\'S SENTENCE: the copy untouched, under the line that the file was replaced');
{
  const from = LONG.length - TAIL, off = (n) => { const b = Buffer.from(LONG); b[from + n] ^= 1; b[LONG.length - 20] ^= 1; return Buffer.concat([b, rows('N', 0, 2)]); }, OTHER = Buffer.concat([LONG.subarray(0, 210000), rows('B', 50, 400, 4000)]);
  const HEADLESS = { next: letter(LONGCUT, 'file A, line 0 '), o: { old: LONG, cap: 100000 } }, MUCH = Buffer.concat([L.subarray(0, P), rows('N', 0, 15)]), tail = `${seamOf(LONG.length)} ${HEAD} ${from}+${TAIL}`;
  const headUnread = hostsWith('head-unread', 'if (len < END.SAME_BYTES || !(await beginsAlike(localSize, readAt))) return false;', 'if (len < END.SAME_BYTES) return false;'), anyMuch = hostsWith('any-much', ' || size - keep > maxBytes) { holdFrom(Date.now()); return false; }', ') { holdFrom(Date.now()); return false; }'), dear = hostsWith('dear', ' || size - keep > maxBytes) { holdFrom(Date.now()); return false; }', ' || size - keep > maxBytes) return false;');
  const mute = hostsWith('mute', 'if (localSize > size && goesOnFrom(remotePath, size, localSize)) otherAtSeam(size);', ''), muteSsh = hostsWith('mute-ssh', 'if (localSizeSsh > size && goesOnFrom(remotePath, size, localSizeSsh)) otherAtSeam(size);', ''), LESS = OTHER.subarray(0, LONG.length - 50000);
  // ONE ROW LONGER THAN THAT MEBIBYTE behind the last row both share, whose end E stands `n` bytes into what is asked for: the seam before E begins further up
  const giant = (n, off = 0) => { const E = LONG.length, w = TAIL - n - row('G', 0, 0).length, old = Buffer.concat([LONG, Buffer.from(row('G', 0, w))]), next = Buffer.concat([old.subarray(0, old.length - 100), rows('N', 0, 2)]); if (off) next[E - off] ^= 1; return { E, old, next, o: { old, cap: MB + 20000, looks: [{}, {}] } }; };
  const narrow = hostsWith('narrow', 'localSize - END.TAIL_BYTES - SEAM_BYTES)', 'localSize - END.TAIL_BYTES)'), anyPlace = hostsWith('any-place', ' || (from > 0 && keep < localSize - END.TAIL_BYTES)', '');
  const kept = async (HM, slab) => {   // a helper's log, and another one in its place that is shorter
    const { m, hm } = world(HM, slab); m.path = '/home/u/.claude/projects/-w/s/subagents/agent-a1.jsonl'; m.data = L; const c = await hm.fetchAgentJsonl('hk', 'a1'); Object.assign(m, { data: rows('B', 0, 50), mtime: 2000 });
    const n = journal.length, got = await hm.fetchAgentJsonl('hk', 'a1', { maxBytes: CAP }).catch((e) => (e && e.code) || 'threw'); return { said: got === c ? 'the kept copy' : got, whole: fs.readFileSync(c).equals(L), line: journal.slice(n).filter((l) => l.includes('replaced or rewritten') && !l.includes(home) && !l.includes('/home/u/')).length };
  };
  const bare = hostsWith('bare-log', "if (!e || e.code !== COPY_REPLACED || !e.here) throw e;", 'throw e;');
  for (const [road, slab] of ROADS) {
    const headless = await scene(HostManager, slab, HEADLESS.next, HEADLESS.o), headR = await scene(headUnread, slab, HEADLESS.next, HEADLESS.o);
    ok(headless.looks[0] === REFUSED(`${seamOf(LONG.length)} ${HEAD}`) && inoOf(headless.c) === headless.ino, `(${road}) its first bytes are not the copy's: another file, and nothing more is asked for`, headless.looks);
    ok(verdictOf(headR.looks[0].startsWith('- · neither · ')), `RED (${road}, its beginning not asked): another file's end is laid behind this one's rows`, headR.looks);
    const twice = { old: LONG, cap: 100000, looks: [{}, {}, { first: ({ hm }) => { hm.endHoldMs = 0; } }] }, early = await scene(HostManager, slab, OTHER, twice), earlyR = await scene(dear, slab, OTHER, twice), under = await scene(HostManager, slab, off(SAME - 1), { old: LONG, cap: MB }), over = await scene(HostManager, slab, off(SAME + 8000), { old: LONG, cap: MB });
    ok(OTHER.length > LONG.length && OTHER.length < LONG.length + 100000 && early.looks[0] === REFUSED(tail) && under.looks[0] === REFUSED(tail) && over.looks[0].startsWith('- · the file · '), `(${road}) the two part before that mebibyte, further up or right before it: refused behind the one ask; a little further in, it lands`, [early.looks, under.looks, over.looks]);
    ok(early.looks[1] === WAITS(seamOf(LONG.length), 'a line') && early.looks[2] === REFUSED(tail) && verdictOf(earlyR.looks[1] === REFUSED(tail)), `(${road}) the next looks at such a file cost the seam alone, and the line stays under the window; once five minutes are over its mebibyte is asked for again (its RED: a mebibyte at every look, for nothing)`, [early.looks, earlyR.looks]);
    const less = await scene(HostManager, slab, LESS, { old: LONG, cap: 100000 }), lessR = await scene(slab ? mute : muteSsh, slab, LESS, { old: LONG, cap: 100000 }), ASKED = `${HEAD} ${from}+${LESS.length - from}`;
    ok(LESS.length < LONG.length && less.looks[0] === REFUSED(ASKED) && verdictOf(lessR.looks[0] === `${slab ? '-' : 'threw'} · as it stood · ${ASKED} · - · -`), `(${road}) another file that is shorter than the copy: the line stands under the window too (its RED: the copy stands still, and nothing says so)`, [less.looks, lessR.looks]);
    const much = await scene(HostManager, slab, MUCH), muchR = await scene(anyMuch, slab, MUCH);
    ok(MUCH.length - L.length <= CAP && MUCH.length - P > CAP && much.looks[0] === REFUSED(asks(L.length, MUCH.length, P).split(' ').slice(0, 3).join(' ')), `(${road}) more stands behind that place than a fetch may bring: not asked for`, much.looks);
    ok(verdictOf(muchR.looks[0] === LANDS(asks(L.length, MUCH.length, P))), `RED (${road}, the bound not weighed): ${MUCH.length - P} bytes under a bound of ${CAP}`, muchR.looks);
    const middle = await scene(HostManager, slab, Buffer.concat([letter(LONG.subarray(0, from), 'file A, line 50 '), LONG.subarray(from, LONG.length - 5000), rows('N', 0, 2)]), { old: LONG, cap: 100000 });
    ok(middle.looks[0].startsWith('- · neither · ') && middle.looks[0].endsWith(' · - · -'), `THE LIMIT (${road}): what lies between the first bytes and that mebibyte is not compared, as with a file under another number`, middle.looks);
    const G = giant(SEAM + 100), other = giant(SEAM + 100, 2000), before = giant(100, 2000), all = (g) => asks(g.old.length, g.next.length, g.E), first = (g) => all(g).split(' ').slice(0, 3).join(' '), held = (g) => [REFUSED(first(g)), WAITS(seamOf(g.old.length), 'a line')].join('\n');
    const lands = await scene(HostManager, slab, G.next, G.o), refused = await scene(HostManager, slab, other.next, other.o), above = await scene(HostManager, slab, before.next, before.o), narrowR = await scene(narrow, slab, other.next, other.o), anyR = await scene(anyPlace, slab, before.next, before.o);
    ok(G.old.length - G.E > MB - 1000 && lands.looks[0] === LANDS(all(G)) && lands.looks[1] === NONE, `(${road}) one row of ${G.old.length - G.E} bytes stands behind the last row both share: that row's end lies in the mebibyte, and the end lands`, lands.looks);
    ok(refused.looks.join('\n') === held(other) && above.looks.join('\n') === held(before), `(${road}) …and where a byte before that mebibyte differs, or that row ends before it: refused behind the one ask, the line stands, and the next look costs the seam alone`, [refused.looks, above.looks]);
    ok(verdictOf(narrowR.looks.length === 2 && narrowR.looks.every((l) => l === WAITS(all(other).replace(` ${other.old.length - TAIL}+${TAIL} `, ` ${other.old.length - MB}+${MB} `)))) && verdictOf(anyR.looks.length === 2 && anyR.looks.every((l) => l === WAITS(all(before)))), `RED (${road}, the seam's bytes before the mebibyte not asked for; a row's end taken wherever it lies): that byte is met in the second answer alone, so the mebibyte and the end come at every look, for good, and the window says nothing`, [narrowR.looks, anyR.looks]);
    const log = await kept(HostManager, slab), logR = await kept(bare, slab);
    ok(log.said === 'the kept copy' && log.whole && log.line === 1 && verdictOf(logR.said === 'ECOPYREPLACED'), `(${road}) a helper's log that is another one there, past the bound: the copy kept here is handed on, and the journal says why (its RED: its window opens empty)`, [log, logR]);
  }
}

console.log('⑷ UNDER THE READS: what is not one file\'s, or not written whole, is not landed');
{
  const GROWN = Buffer.concat([CUT, rows('N', 6, 9)]), OTHER = rows('B', 0, 70), unsewn = hostsWith('unsewn', 'if (got.length !== size - at || !this._sameAtSeam(await END.pieceOf(cachePath, at, seam), got)) return', 'if (got.length !== size - at) return'), zeros = hostsWith('zeros', "if (hollow(got.subarray(seam))) { holdFrom(Date.now()); return asItStands('EHOLLOW'); }", ''), zerosDear = hostsWith('zeros-dear', "{ holdFrom(Date.now()); return asItStands('EHOLLOW'); }", "return asItStands('EHOLLOW');");
  const farther = hostsWith('farther', 'got = await readAt(at, size - at);', 'got = await readAt(at, maxBytes + SEAM_BYTES);');
  const ACT = asks(L.length, CUT.length, P), atEnd = (does) => (m, n) => (n === 4 ? does(m) : null);   // the fourth read is the end's
  const shortRefused = hostsWith('short-refused', "if (theirs.length < len) return asItStands('the file moved under the reads');", 'if (theirs.length < len) return false;');
  const LATER = Buffer.concat([L, rows('N', 0, 3)]), ANEW = Buffer.concat([CUT, rows('N', 6, 12)]), Q = rows('A', 0, 50).length;
  for (const [road, slab] of ROADS) {
    const growing = { looks: [{ under: atEnd((m) => { Object.assign(m, { data: GROWN, mtime: 2500 }); }) }, {}, {}] }, grows = await scene(HostManager, slab, CUT, growing), growsR = await scene(farther, slab, CUT, growing);
    ok(grows.looks[0] === `- · neither · ${ACT} · - · -` && grows.looks[1] === LANDS(`${seamOf(CUT.length)} ${CUT.length - SEAM}+${GROWN.length - CUT.length + SEAM}`) && grows.looks[2] === NONE, `(${road}) its program writes on between the ask for the mebibyte and the ask for the end: the end up to the size this look was told, no third ask; the rest is the next look's`, grows.looks);
    ok(verdictOf(growsR.looks[0] === WAITS([...ACT.split(' ').slice(0, 3), `${P - SEAM}+${CAP + SEAM}`].join(' '))), `RED (${road}, the end asked for as far as it goes, not to the size told): no look lands while its program writes on`, growsR.looks);
    const swapped = { looks: [{ under: atEnd((m) => { m.data = OTHER; }) }, { first: ({ m }) => { m.data = CUT; } }, {}] }, swaps = await scene(HostManager, slab, CUT, swapped), swapsR = await scene(unsewn, slab, CUT, swapped);
    ok(swaps.looks[0] === WAITS(ACT) && swaps.looks[1] === LANDS(ACT) && swaps.looks[2] === NONE, `(${road}) another file is put there between the two: nothing lands and nothing is said, and the next look asks again`, swaps.looks);
    ok(verdictOf(swapsR.looks[0] === REFUSED(ACT)), `RED (${road}, the end not held against the kept rows): the new copy's own proof alone stops it, and the window says that the file was replaced`, swapsR.looks);
    const again = { looks: [{ under: (m, n) => { if (n === 3) Object.assign(m, { data: L.subarray(0, Q), mtime: 2500 }); } }, {}, {}] }, cutMore = await scene(HostManager, slab, CUT, again), cutMoreR = await scene(shortRefused, slab, CUT, again), THREE = ACT.split(' ').slice(0, 3).join(' ');
    ok(cutMore.looks[0] === WAITS(THREE) && cutMore.looks[1] === LANDS(asks(L.length, Q, Q)) && cutMore.looks[2] === NONE, `(${road}) the file is cut once more before the ask for the mebibyte, which falls short: nothing is said, and the next look lands it`, cutMore.looks);
    ok(verdictOf(cutMoreR.looks[0] === REFUSED(THREE)), `RED (${road}, a short mebibyte read as another file's): the window says that the file was replaced`, cutMoreR.looks);
    const late = { looks: [{ under: (m, n) => { if (n === 2) Object.assign(m, { data: ANEW, mtime: 2500 }); } }, {}, {}] }, GREW = `${seamOf(L.length)} ${L.length - SEAM}+${LATER.length - L.length + SEAM}`;
    const lateS = await scene(HostManager, slab, LATER, late), lateR = await scene(hostsWith(`even-only-${slab ? 'slab' : 'ssh'}`, slab ? '{ if (await endAnew(atEnd)) return' : '{ if (await endAnew(atEndSsh).catch(', slab ? '{ if (size === localSize && await endAnew(atEnd)) return' : '{ if (size === localSizeSsh && await endAnew(atEndSsh).catch('), slab, LATER, late);
    ok(lateS.looks[0] === `- · neither · ${[GREW, HEAD, `0+${L.length}`, `${P - SEAM}+${LATER.length - P + SEAM}`].join(' ')} · - · -` && lateS.looks[1] === LANDS(`${seamOf(LATER.length)} ${LATER.length - SEAM}+${ANEW.length - LATER.length + SEAM}`) && lateS.looks[2] === NONE, `(${road}) the last rows are cut out between the seam, which still agreed, and the ask for the growth: the end is fetched alone there too, up to the size this look was told`, lateS.looks);
    ok(verdictOf(lateR.looks[0] === REFUSED(GREW)), `RED (${road}, asked there only of a file as long as the copy): the window says that the file was replaced`, lateR.looks);
    const falls = await scene(HostManager, slab, CUT, { looks: [{ under: (m, n, at) => (n === 4 ? m.data.subarray(at, m.data.length - 30) : null) }, {}] }), lost = await scene(HostManager, slab, CUT, { looks: [{ under: atEnd(() => { throw slab ? new Error('the read was cut') : Object.assign(new Error('ssh: the connection was closed'), { sshEnd: 255 }); }) }, {}] });
    ok(falls.looks[0] === WAITS(ACT) && falls.looks[1] === LANDS(ACT) && lost.looks[0] === (slab ? WAITS(ACT) : WAITS(ACT).replace('-', 'threw')) && lost.looks[1] === LANDS(ACT), `(${road}) the read falls short, or the link is lost under it: the copy as it stood, and the next look asks again`, [falls.looks, lost.looks]);
    const HOLLOW = Buffer.concat([CUT.subarray(0, CUT.length - 200), Buffer.alloc(200)]), filled = { looks: [{}, {}, { first: ({ hm, m }) => { Object.assign(m, { data: CUT, mtime: 2600 }); hm.endHoldMs = 0; } }] }, hollow = await scene(HostManager, slab, HOLLOW, filled), hollowR = await scene(zeros, slab, HOLLOW, filled), hollowDear = await scene(zerosDear, slab, HOLLOW, filled);
    ok(hollow.looks[0] === WAITS(ACT) && hollow.looks[2] === LANDS(ACT) && verdictOf(hollowR.looks[0].startsWith('- · the file · ') && !hollowR.looks[2].includes('the file')), `(${road}) an end of zero bytes is not written whole yet: nothing of it lands (its RED: the copy holds them, and no look brings the file any more)`, [hollow.looks, hollowR.looks]);
    ok(hollow.looks[1] === WAITS(seamOf(L.length)) && verdictOf(hollowDear.looks[1] === WAITS(ACT)), `(${road}) …they may stay for good: for five minutes a look costs the seam alone (its RED: the mebibyte and the end at every look, for nothing)`, [hollow.looks, hollowDear.looks]);
  }
  const own = journal.filter((l) => l.includes('the end of a kept copy'));
  ok(own.some((l) => l.includes('the file moved under the reads')) && own.some((l) => l.includes('EHOLLOW')) && own.every((l) => !l.includes(home) && !l.includes('/home/u/')), 'the journal says each by its reason, with no path in it', own.slice(-3));
}

console.log('⑸ THE LANDING: a file of its own beside the copy, proven, and only then its name');
{
  const ACT = asks(L.length, CUT.length, P), AGAIN = { looks: [{}, { first: ({ hm }) => { delete hm._cloneCopy; hm.endHoldMs = 0; } }, {}] };
  // (a) A DISK THAT CALLS A CLONE DONE THAT IS NOT: of another length, of zeros, of another's bytes round the seam
  const lies = {
    'one that is half the copy': async (from, to) => { fs.writeFileSync(to, fs.readFileSync(from).subarray(0, 5000)); return true; },
    'one of zero bytes': async (from, to) => { fs.writeFileSync(to, Buffer.alloc(fs.statSync(from).size)); return true; },
    'one of other bytes': async (from, to) => { fs.writeFileSync(to, rows('B', 0, 60)); return true; },
  };
  const unproven = hubBy('unproven', "if (!back.equals(round)) throw unproven('the piece round its seam reads otherwise');", '');
  for (const [what, clone] of Object.entries(lies)) {
    const lying = { ...AGAIN, before: ({ hm }) => { hm._cloneCopy = clone; } }, s = await scene(HostManager, true, CUT, lying), r = await scene(unproven, true, CUT, lying);
    ok(s.looks[0] === REFUSED(ACT) && inoOf(s.c) !== s.ino && s.looks[1] === LANDS(ACT) && s.looks[2] === NONE, `a disk calls a clone done, and it is ${what}: the new copy is read back before it takes the name, so the old one stands; a disk that does what it says has it at the next look`, s.looks);
    ok(verdictOf(r.looks[0].startsWith('- · neither · ')), `RED (it is not read back, ${what}): it is the conversation from then on`, r.looks);
  }
  // …and where the length is what lies: a disk that has cut nothing
  const uncut = require(ruleWith('uncut', 'if (cloned) { await out.truncate(keep); break; }', 'if (cloned) break;')), LESS = CUT.subarray(0, P), dir = path.join(home, 'by-hand'); fs.mkdirSync(dir);
  const planted = (name, bytes = L) => { const f = path.join(dir, name); fs.writeFileSync(f, bytes); return { f, held: { ino: inoOf(f), size: bytes.length } }; }, sure = (o) => ({ clone: async (a, b) => { fs.copyFileSync(a, b); return true; }, say: () => { }, ...o });
  const land = async (R, name, o = {}, next = CUT, keep = P, old = L) => { const { f, held } = planted(name, old), said = await R.landEnd(f, { held, keep, at: keep - SEAM, got: next.subarray(keep - SEAM) }, sure(o)).then((ino) => (ino === inoOf(f) ? 'landed' : 'another number'), (e) => (e && e.code) || String(e)); return `${said} · ${fs.readFileSync(f).equals(next) ? 'the file' : fs.readFileSync(f).equals(old) ? 'as it stood' : 'neither'} · ${beside(f).join() || '-'}`; };
  ok(await land(END, 'a') === 'landed · the file · -' && await land(uncut, 'b', {}, LESS) === 'ECOPYPROOF · as it stood · -', 'its length is proven as well: a clone that kept what was to be cut off is not taken');
  // no room, a write that takes nothing, a sync that fails: said once, the old copy stands, nothing left
  const open0 = fs.promises.open, faulty = async (does, run) => { fs.promises.open = async (p, ...x) => { const fh = await open0(p, ...x); if (END.isLeftover(p)) does(fh); return fh; }; try { return await run(); } finally { fs.promises.open = open0; } }, fault = (code) => async () => { throw Object.assign(new Error('the disk'), { code }); };
  const full = [];
  for (const does of [(fh) => { fh.write = fault('ENOSPC'); }, (fh) => { fh.write = async () => ({ bytesWritten: 0 }); }, (fh) => { fh.sync = fault('EIO'); }, (fh) => { fh.truncate = fault('EIO'); }]) full.push(await faulty(does, () => land(END, `full-${full.length}`)));
  ok(full.join(' | ') === 'ENOSPC · as it stood · - | ESHORT · as it stood · - | EIO · as it stood · - | EIO · as it stood · -', 'no room, a write that takes nothing, a sync or a cut that fails: the old copy as it stood, and nothing left beside it', full);
  const noRoom = (HM) => { let room = false; return faulty((fh) => { if (!room) fh.write = fault('ENOSPC'); }, () => scene(HM, true, CUT, { looks: [{}, {}, { first: ({ hm }) => { room = true; hm.endHoldMs = 0; } }] })); }, SEEN = seamOf(L.length);
  const roomless = await noRoom(HostManager), words = journal.filter((l) => l.includes('ENOSPC'));
  ok(roomless.looks[0] === REFUSED(ACT) && words.length === 1 && !words[0].includes(home), 'the hub says it once, by its code, and the window has the line it had before this rule', [roomless.looks, words]);
  ok(roomless.looks[1] === WAITS(SEEN, 'a line') && roomless.looks[2] === LANDS(ACT), 'an act that could not be landed is not taken again at each look: for five minutes the line stands for the price of the seam, then it is tried again', roomless.looks);
  const eager = await noRoom(hostsWith('eager', 'holdFrom(Date.now());\n        this._warnDegradeOnce', 'this._warnDegradeOnce'));
  ok(verdictOf(eager.looks[1] === REFUSED(ACT)), 'RED (a failure waits for nothing): the mebibyte and the end are fetched at every look, for nothing', eager.looks);
  // another writer of the copy meanwhile
  const early = await land(END, 'early', { clone: async (a, b) => { fs.copyFileSync(a, b); fs.appendFileSync(a, 'x'); return true; } });
  ok(early === 'ECOPYMOVED · neither · -', 'a copy that changed while the new one was made is left alone', early);

  // THE HUB STOPS: before the new copy has the name · between the name and the record
  const rename0 = fs.promises.rename, unnamed = { looks: [{ first: () => { fs.promises.rename = async (a, b) => { if (END.isLeftover(a)) throw Object.assign(new Error('stopped'), { code: 'ESTOPPED' }); return rename0(a, b); }; }, after: ({ c }) => { fs.promises.rename = rename0; fs.writeFileSync(c + '.end-tmp', 'half'); } }, { first: ({ hm }) => { hm._endActs = null; } }, {}] };   // …and a hub that starts again knows of no act
  const record = (hm) => { const w = hm._landCacheMeta; let n = 0; hm._landCacheMeta = async function (...x) { if (++n === 2) { hm._landCacheMeta = w; throw Object.assign(new Error('stopped'), { code: 'ECACHEWRITE' }); } return w.apply(this, x); }; };
  const MORE = Buffer.concat([CUT, rows('N', 6, 8)]), grown = { first: ({ m }) => Object.assign(m, { data: MORE, mtime: 3000 }) }, between = { looks: [{ first: ({ hm }) => record(hm) }, {}, grown] }, nameless = hostsWith('nameless', 'meta = (await this._landCacheNotExact(metaPath, meta, id, { ...(fid || {}), size, copy: copyNow })) || meta;', '');
  // …AND A MACHINE THAT IS REMOVED while the new copy is made: nothing of it is written any more
  const removed = { before: ({ hm }) => { const clone = hm._cloneCopy; hm._cloneCopy = async (...x) => { const did = await clone(...x); hm._state.hosts = hm._state.hosts.filter((h) => h.id !== 'hk'); return did; }; } }, unasked = hostsWith('unasked', 'await this._landCacheNotExact(metaPath, meta, id, { ...(fid || {}), size, copy: copyNow })', 'await this._landCacheNotExact(metaPath, meta, null, { ...(fid || {}), size, copy: copyNow })');
  for (const [road, slab] of ROADS) {
    const off = await scene(HostManager, slab, CUT, removed), offR = await scene(unasked, slab, CUT, removed);
    ok(off.looks[0].includes(` · as it stood · ${ACT} · `) && off.looks[0].endsWith(' · -') && inoOf(off.c) === off.ino && verdictOf(offR.looks[0].includes(' · the file · ')), `(${road}) its machine is removed while the new copy is made: it takes no name, and nothing is left beside the old one (its RED: a copy lands for a machine that is gone)`, [off.looks, offR.looks]);
    const a = await scene(HostManager, slab, CUT, unnamed), b = await scene(HostManager, slab, CUT, between), r = await scene(nameless, slab, CUT, { looks: [{ first: ({ hm }) => { const w = hm._landCacheMeta; hm._landCacheMeta = async () => { hm._landCacheMeta = w; throw Object.assign(new Error('stopped'), { code: 'ECACHEWRITE' }); }; } }, {}, grown] });
    ok(a.looks[0].includes(' · as it stood · ') && a.looks[0].endsWith('.end-tmp') && a.looks[1] === LANDS(ACT) && a.looks[2] === NONE, `(${road}) the new copy never gets the name, and half of it lies there: the old one stands, and a hub that starts again takes the same act over what was left`, a.looks);
    ok(b.looks[0] === LANDS(ACT) && b.looks[1] === LANDS(seamOf(CUT.length)) && b.looks[2] === LANDS(`${seamOf(CUT.length)} ${CUT.length - SEAM}+${MORE.length - CUT.length + SEAM}`), `(${road}) …between the name and the record: the record named the landing, so the next look knows which bytes stand, reads their end alone, and the copy grows on`, b.looks);
    if (!slab) { const loud = await scene(hostsWith('loud', '} catch { }   // not written: the record names the landing', '} catch (e) { throw e; }   // not written: the record names the landing'), slab, CUT, between); ok(verdictOf(loud.looks[0].includes(' · the file · ') && !loud.looks[0].startsWith('- · ')), `RED (${road}, a record that is not written ends the fetch): the copy is the file, and whoever asked is told that it could not be fetched`, loud.looks); }
    ok(verdictOf(r.looks[0].includes(' · the file · ') && r.looks[2].includes(' · as it stood · nothing · ')), `RED (${road}, the landing not named first): by the record nobody wrote those bytes, and the copy never grows again`, r.looks);
  }

  // THE NUMBER IS A NEW ONE: what goes by a file's number (the lines' index, the task list) would go on from rows that are gone
  const numbers = async (R, name, not = (i, given) => given.slice(0, 2).includes(i)) => {   // the first two it gives are those of copies before: not to be taken
    const { f, held } = planted(name), given = [], clone = async (a, b) => { fs.copyFileSync(a, b); given.push(inoOf(b)); return true; };
    const ino = await R.landEnd(f, { held, keep: P, at: P - SEAM, got: CUT.subarray(P - SEAM) }, { clone, say: () => { }, shun: Object.assign(['', ''], { includes: (i) => not(i, given) }) });
    return `${given.length} given, number ${given.indexOf(ino) + 1} taken, ${ino === inoOf(f) && fs.readFileSync(f).equals(CUT) ? 'the file' : 'neither'}, ${beside(f).join() || 'nothing left'}`;
  };
  const shunned = await numbers(END, 'number'), deaf = await numbers(require(ruleWith('deaf', 'if (shun.includes(ino) && ', 'if (false && ')), 'number-2'), twice = await numbers(require(ruleWith('twice', 'made.length <= shun.length', 'made.length < 2')), 'number-3');
  ok(shunned === '3 given, number 3 taken, the file, nothing left' && verdictOf(deaf === '1 given, number 1 taken, the file, nothing left') && verdictOf(twice === '2 given, number 2 taken, the file, nothing left'), `the disk gives the numbers of two copies before again, one behind the other: ${shunned}; RED (its number not asked): ${deaf}; RED (the second one taken as it is): ${twice}`, { shunned, deaf, twice });
  const alike = await numbers(END, 'number-4', () => true);
  ok(alike === '3 given, number 3 taken, the file, nothing left', `a disk that gives every file one number is not asked for ever: ${alike}`, alike);
  const acts = await scene(HostManager, true, CUT, { looks: [{}, { first: ({ m }) => Object.assign(m, { data: Buffer.concat([CUT.subarray(0, P), rows('M', 0, 3)]), mtime: 3000 }) }] }), known = [...acts.hm._endActs.values()][0].inos;
  ok(acts.looks[1].startsWith('- · the file · ') && known.length === 4 && known[0] === acts.ino && known[3] === inoOf(acts.c), 'the hub remembers the number of each copy it took away and laid', known);

  // WHAT A STOPPED HUB LEFT GOES AT THE NEXT START; a landing of this life is left alone
  const sweeps = async (HM) => {
    const { hm, m } = world(HM, true); m.data = L; const sid = `77777777-0000-4000-8000-${String(k).padStart(12, '0')}`, c = await hm.fetchTranscript('hk', 'claude', sid), dir = path.dirname(c), old = new Date(Date.now() - process.uptime() * 1000 - 60000);
    const put = (rel, at = old) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'x'); if (at) fs.utimesSync(f, at, at); };
    for (const rel of [sid + '.jsonl.end-tmp', sid + '.jsonl.end-tmp2', 'codex/b.jsonl.end-tmp', 'agents/agent-c.jsonl.end-tmp3']) put(rel);
    put('agents/agent-d.jsonl', new Date(Date.now() - 31 * 86400000));   // a copy in a folder down is not this sweep's, however old (a Codex conversation's copies go by their own rule, all of them together: test-copy-stands)
    put('other.jsonl.end-tmp', null); fs.utimesSync(c, old, old); await hm.sweepJsonlCache();
    return fs.readdirSync(dir, { recursive: true }).map((n) => String(n).replace(sid, 'copy')).filter((n) => n.includes('.')).sort().join();
  };
  const stays = 'agents/agent-d.jsonl,copy.jsonl,copy.jsonl.meta,other.jsonl.end-tmp', swept = await sweeps(HostManager), keeps = await sweeps(hostsWith('unswept', 'END.isLeftover(f) ? mtimeMs < startedAt : ', '')), flat = await sweeps(hostsWith('flat', "for (const sub of ['codex', 'agents'])", 'for (const sub of [])')), wide = await sweeps(hostsWith('wide', '.filter(END.isLeftover)', ''));
  ok(swept === stays && verdictOf(keeps.includes('copy.jsonl.end-tmp,copy.jsonl.end-tmp2')) && verdictOf(flat === `agents/agent-c.jsonl.end-tmp3,agents/agent-d.jsonl,codex/b.jsonl.end-tmp,${stays.split(',').slice(1).join()}`), `at a start: ${swept}; RED (as old copies go, after thirty days): ${keeps}; RED (the machine's own folder alone): ${flat}`, { swept, keeps, flat });
  ok(verdictOf(wide === stays.split(',').slice(1).join()), `RED (whatever lies in the folders down): a helper's copy goes with the leftovers: ${wide}`, wide);

  // THE LOOP: the kept part is moved a step at a time, each a turn of its own. A count, never a time
  const NINE = Buffer.concat([Buffer.alloc(9 * MB, 'x'.repeat(99) + '\n'), L]), KEEP = 9 * MB + P, steps = async (R) => {
    const len = []; fs.promises.open = async (p, ...x) => { const fh = await open0(p, ...x); for (const verb of ['read', 'write']) { const v = fh[verb].bind(fh); fh[verb] = (b, o, n, at) => { len.push(n); return v(b, o, n, at); }; } return fh; };
    try { const { f: file, held: was } = planted(`nine-${R === END}`, NINE), next = Buffer.concat([NINE.subarray(0, KEEP), rows('N', 0, 6)]); await R.landEnd(file, { held: was, keep: KEEP, at: KEEP - SEAM, got: next.subarray(KEEP - SEAM) }, { clone: async () => false, say: () => { } }); return { max: Math.max(...len), n: len.length, whole: fs.readFileSync(file).equals(next) }; } finally { fs.promises.open = open0; }
  };
  const stepped = await steps(END), atOnce = await steps(require(ruleWith('at-once', 'const STEP = 4 * 1024 * 1024;', 'const STEP = 64 * 1024 * 1024;')));
  ok(stepped.whole && stepped.max === 4 * MB && stepped.n === 8 && verdictOf(atOnce.whole && atOnce.max === KEEP), `no clone: ${KEEP} bytes are kept in ${stepped.n} reads and writes of at most ${stepped.max}; RED (in one): ${atOnce.max}`, { stepped, atOnce });
}

console.log('⑹ WHERE THE DISK CANNOT CLONE: one act writes the whole copy anew, then none for five minutes');
{
  // its program writes its last rows anew with each reply
  const turn = (i) => Buffer.concat([L.subarray(0, P), rows('T', 0, i), rows(`U${i}`, 0, 2)]), replies = (n) => Array.from({ length: n }, (_, i) => ({ first: ({ m }) => Object.assign(m, { data: turn(i + 1), mtime: 3000 + i }) })), none = async () => false;
  const never = hostsWith('unheld', "if (act.heldAt && Math.abs(Date.now() - act.heldAt) < this.endHoldMs) return asItStands('');", ''), said = (s) => s.looks.map((l) => l.split(' · ').slice(0, 2).join(' ')).join(', ');
  ok(new HostManager({ dataDir: path.join(home, 'hub', 'plain') }).endHoldMs === 300000, 'the wait is five minutes');
  for (const [road, slab] of ROADS) {
    const held = await scene(HostManager, slab, CUT, { before: ({ hm }) => { hm._cloneCopy = none; }, looks: [...replies(3), { first: ({ hm }) => { hm.endHoldMs = 0; } }] }), cloned = await scene(HostManager, slab, CUT, { looks: replies(3) }), red = await scene(never, slab, CUT, { before: ({ hm }) => { hm._cloneCopy = none; }, looks: replies(3) });
    ok(said(held) === '- the file, - as it stood, - as it stood, - the file' && held.looks.slice(1, 3).every((l) => l === WAITS(seamOf(turn(1).length))), `(${road}) the first look lands, the next two hand the copy back as it stands for the price of the seam, with no line under the window; once the time is over it lands`, held.looks);
    ok(said(cloned) === '- the file, - the file, - the file', `(${road}) where the disk clones, each look lands`, cloned.looks);
    // WHAT WHO ASKS IS TOLD: that the end comes a little later is said where it does
    const FAR = { old: LONG, cap: 100000, looks: [{}, {}, { first: ({ hm }) => { hm.endHoldMs = 0; }, under: (m, n, at) => (n === 3 ? m.data.subarray(at, LONG.length - 30) : null) }, {}] }, OTHER = Buffer.concat([LONG.subarray(0, 210000), rows('B', 50, 400, 4000)]), HOLLOW = Buffer.concat([CUT.subarray(0, CUT.length - 200), Buffer.alloc(200)]);
    const far = await scene(HostManager, slab, OTHER, FAR), zero = await scene(HostManager, slab, HOLLOW, { looks: [{}, {}] }), always = hostsWith('always-later', 'said.endLater = !act.refused;', 'said.endLater = true;'), farR = await scene(always, slab, OTHER, FAR), zeroR = await scene(always, slab, HOLLOW, { looks: [{}, {}] }), sticks = await scene(hostsWith('refused-for-good', 'act.refused = false;', ''), slab, OTHER, FAR);
    ok(held.words === 'read, later, later, read' && far.words === 'refused, not read, later, refused' && zero.words === 'not read, not read', `(${road}) held back behind an act that landed, or the file moved under the reads: the end is said to come a little later; behind one that was refused, or met zero bytes, it is not`, [held.words, far.words, zero.words]);
    ok(verdictOf(farR.words === 'refused, later, later, refused' && zeroR.words === 'later, later') && verdictOf(sticks.words === 'refused, not read, not read, refused'), `RED (${road}, said at every wait): an end that may never come is promised, over and over; RED (a refusal of long ago still counts): one that comes at the next look is not said to`, [farR.words, zeroR.words, sticks.words]);
    ok(verdictOf(said(red) === '- the file, - the file, - the file'), `RED (${road}, no wait): the whole copy is written at every look`, red.looks);
    const on = await scene(HostManager, slab, CUT, { before: ({ hm }) => { hm._cloneCopy = none; }, looks: [{}, { first: ({ m }) => Object.assign(m, { data: Buffer.concat([CUT, rows('N', 6, 9)]), mtime: 3000 }) }] });
    ok(said(on) === '- the file, - the file', `(${road}) a file that only grows meanwhile is not held back`, on.looks);
  }
}

console.warn = say;
try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
report();
