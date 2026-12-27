#!/usr/bin/env node
// test-program-proof — 主开发 r15540 (lane bl-accounts): A DOWNLOADED PROGRAM IS PROVEN BEFORE A BYTE OF ITS ARCHIVE IS UNPACKED, or it is
// refused by name. frp by the sums carried in this tree (src/plugins/frp-pin.js), tailscale by its maker's signature
// (src/plugins/tailscale-sign.js), both on the one road of src/plugins/program-land.js. Nothing reaches the network.
// (§1) ONE REAL PUBLISHED PAIR of the maker's (release 1.106.6, two kinds of machine: the hash and the length of each archive, its signature,
//      the bundle of signing keys and ITS signature — no archive here) passes under the product's own table of roots. Then ONE BIT MOVED, every
//      bit in turn, in the hash · the length · the signature · the signing key · the bundle · the bundle's signature: never a yes. A root
//      cut from the table, a table with other roots, a signing key no root signed: never a yes. Nor a signature moved by the group's order.
// (§2) A BUNDLE A ROOT DID SIGN and nobody here can read (other words, another kind of key, a key too short, one good block and one not):
//      no key at all, never the ones that parsed; blank lines between two blocks alone. An unsigned one is refused: asked BEFORE it is read.
// (§3) tailscale's REAL install verb, with a maker of the suite's own (a root, a signing key, an index, archives): the keys and the signature
//      are asked before the archive, every ask has an end, both programs land. EVERY ROAD THAT CANNOT CHECK REFUSES before the archive is
//      asked for; the maker's second scheme is named; another archive, one bit off, one byte longer, signed by a stranger, or truly the
//      maker's under another name — refused, the old programs stand, nothing is left. The product's own roots refuse a stranger's archive.
//      Each bound of the road with the copy that lets it go: a small file that never ends, an index older than the floor, a runtime that
//      cannot ask (known before the first ask), the second scheme's bytes under the first one's names, a host with no archive to give.
// (§4) THE CHECK STANDS BEFORE THE UNPACK: while it is asked the install's folder holds the archive alone, and a no means the unpacker never
//      ran. RED (a copy that unpacks first): the program was already written out. Only `true` is a yes; no proof, no install; a runtime
//      without the hash refuses; an archive past the bound is ended.
// (§5) frp's REAL install verb: the pinned version by the table (another archive is refused; RED: a copy that does not ask), an operator's
//      own version only with its own sum beside it, a table's version by the table's sum whatever the setting says; what is no name of a
//      version never reaches an address, and is said as that, as a sum that is none is. The hub's own start says a refusal in ONE line.
// (§6) A KIND OF MACHINE WITH NO ROW (a Mac): both are refused by name, and nothing was fetched.
// (§7) WHERE A PERSON MEETS IT: the plugin's row until the next good install, the page told, the journal's line by a code, the door's answer;
//      every code has its sentence on the page, in three languages, and an operator reads both setting names.
// Run: node scripts/test-program-proof.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const LREL = 'src/plugins/program-land.js', SREL = 'src/plugins/tailscale-sign.js', TREL = 'src/plugins/tailscale.js', FREL = 'src/plugins/frp.js';
const LSRC = read(LREL), SSRC = read(SREL), TSRC = read(TREL), FSRC = read(FREL);
const PL = require(path.join(REPO, LREL)), SIGN = require(path.join(REPO, SREL)), PIN = require(path.join(REPO, 'src/plugins/frp-pin.js'));
const M = mutantCopies('program-proof', REPO), T = scratchDir('program-proof');
// no program of this machine is looked for: the lookup is the suite's, and finds none (the hub's own start would run a frpc it found)
require(path.join(REPO, 'src/plugins/which-kept.js'))._seam.set(async () => ({ started: true, code: 1, stdout: '' }));

// ── the maker's own, fetched 2026-12-22 (release 1.106.6; the archives were hashed whole that day and are not here)
const REAL = {
  bundle: '-----BEGIN SIGNING PUBLIC KEY-----\n5MyXV+cvN4Rfe0mwuBrQV40ngYQ8XhG7hpCRux2OyCI=\n-----END SIGNING PUBLIC KEY-----\n',
  bundleSig: 'c78b9da294f94c8f623c68ad9224679616b69f164c6cc564809afda6af49177251bdbb732578777b77c9dae8047b2fc62fe52acd3e9d44bad72ee59567a4a10e',
  amd64: { bytes: 41797316, hash: '31e3e3d845e22509454c7482879f882da39ce268ebf306398516bf8963839958', sig: '5e3a3736bc84954b24250acacd95dd9e2ac9c98084e591945c6f816227db2e7353c842a7b6c94412ee8a863f3939eb5070deb740add23ce831d7906d8518210c' },
  arm64: { bytes: 38461748, hash: 'b9fc56f3b0a2635618f9072d44eb880a00cc4d7369b698183b865898c534b99f', sig: 'a83f0fbec8a02c3b560ccd55da8970ec8446c595a0c8e9e3c7ca2fdeb8081fd8d90cd5316d427942fa90dca256976e41ed37b609cb2583f0dc793bbe4e48ed0b' },
};
const hex = (s) => Buffer.from(s, 'hex'), BUNDLE = Buffer.from(REAL.bundle), BUNDLE_SIG = hex(REAL.bundleSig);
/** `buf` with its bit `i` moved */
const moved = (buf, i) => { const b = Buffer.from(buf); b[i >> 3] ^= 1 << (i & 7); return b; };
/** the bits of `buf` whose move `yes` still accepts — [] is the law */
const stillYes = (buf, yes) => { const out = []; for (let i = 0; i < buf.length * 8; i++) if (yes(moved(buf, i))) out.push(i); return out; };

console.log('§1 one real published pair');
{
  const { keys, why } = SIGN.signingKeys(BUNDLE, BUNDLE_SIG);
  ok(!why && Array.isArray(keys) && keys.length === 1, '§1 the maker\'s bundle of signing keys is signed by a root of the product\'s own table', { why, n: keys && keys.length });
  for (const kind of ['amd64', 'arm64']) {
    const v = REAL[kind], it = { hash: hex(v.hash), bytes: v.bytes, sig: hex(v.sig), keys };
    ok(SIGN.isMakers(it) === true, `§1 the real ${kind} archive is the maker's own`);
    const hashes = stillYes(it.hash, (hash) => SIGN.isMakers({ ...it, hash })), sigs = stillYes(it.sig, (sig) => SIGN.isMakers({ ...it, sig }));
    const lens = []; for (let i = 0n; i < 53n; i++) { const bytes = Number(BigInt(v.bytes) ^ (1n << i)); if (SIGN.isMakers({ ...it, bytes })) lens.push(Number(i)); }
    ok(!hashes.length && !sigs.length && !lens.length, `§1 RED, ${kind}: one bit moved in the hash (256), the length (53) or the signature (512) — never a yes`, { hashes, lens, sigs });
  }
  const a = REAL.amd64, key = Buffer.from(REAL.bundle.split('\n')[1], 'base64'), keyFrom = (raw) => { try { return [crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: raw.toString('base64url') }, format: 'jwk' })]; } catch { return []; } };
  const real = { hash: hex(a.hash), bytes: a.bytes, sig: hex(a.sig) };
  ok(SIGN.isMakers({ ...real, keys: keyFrom(key) }) === true, '§1 the bundle\'s key alone, read by the suite: the same yes');
  const ks = stillYes(key, (raw) => SIGN.isMakers({ ...real, keys: keyFrom(raw) })), bs = stillYes(BUNDLE, (b) => !!SIGN.signingKeys(b, BUNDLE_SIG).keys), ss = stillYes(BUNDLE_SIG, (s) => !!SIGN.signingKeys(BUNDLE, s).keys);
  ok(!ks.length && !bs.length && !ss.length, `§1 RED: one bit moved in the signing key (256), the bundle (${BUNDLE.length * 8}) or the bundle's signature (512) — never a yes`, { ks, bs, ss });
  const cross = SIGN.isMakers({ ...real, sig: hex(REAL.arm64.sig), keys });
  ok(cross === false && SIGN.isMakers({ ...real, keys: [] }) === false && SIGN.isMakers({ ...real, bytes: 0, keys }) === false && SIGN.isMakers({ ...real, bytes: undefined, keys }) === false && SIGN.isMakers({ ...real, hash: a.hash, keys }) === false && SIGN.isMakers({ ...real, sig: undefined, keys }) === false && SIGN.isMakers() === false, '§1 the other archive\'s signature, no key, no length, a text for a hash, no signature, nothing at all: no');
  // a signature is 32 bytes and a number under the group's order L; that number plus L is the same number to a library that reduces it first
  const L = 2n ** 252n + 27742317777372353535851937790883648493n, num = (b) => BigInt('0x' + Buffer.from(b).reverse().toString('hex'));
  const byOrder = (sig) => Buffer.concat([sig.subarray(0, 32), Buffer.from((num(sig.subarray(32)) + L).toString(16).padStart(64, '0'), 'hex').reverse()]);
  const LENIENT = M.load(SREL, anchored(SSRC, 'crypto.verify(null, msg, k, sig) === true', "crypto.verify(null, msg, k, ((s) => { const n = BigInt('0x' + Buffer.from(s.subarray(32)).reverse().toString('hex')) % (2n ** 252n + 27742317777372353535851937790883648493n); return Buffer.concat([s.subarray(0, 32), Buffer.from(n.toString(16).padStart(64, '0'), 'hex').reverse()]); })(sig)) === true", 'the verify'), 'reduces-first');
  const twin = byOrder(real.sig), twinOfBundle = byOrder(BUNDLE_SIG), lax = LENIENT.signingKeys(BUNDLE, twinOfBundle).keys || [];
  ok(!twin.equals(real.sig) && twin.length === 64 && SIGN.isMakers({ ...real, sig: twin, keys }) === false && SIGN.signingKeys(BUNDLE, twinOfBundle).why === 'roots', '§1 a signature moved by the group\'s order (the archive\'s, the bundle\'s): no');
  ok(lax.length === 1 && LENIENT.isMakers({ ...real, sig: twin, keys: lax }) === true, '§1 RED: to a library that reduces it first both are the maker\'s own');
  // the root that signs today is ONE of the two the maker's client carries: without it nothing passes, and with it alone everything does
  const line = (name) => (SSRC.match(new RegExp(`^  '${name}': '[^']+',\\n`, 'm')) || [''])[0];
  const without = (name) => M.load(SREL, anchored(SSRC, line(name), '', `the root ${name}`), 'without-' + name).signingKeys(BUNDLE, BUNDLE_SIG);
  const cut = without('crawshaw-root.pem'), kept = without('distsign-prod-root-1-pub.pem');
  ok(Object.keys(SIGN.ROOTS).length === 2 && cut.why === 'roots' && !cut.keys && !!kept.keys, '§1 RED: the root that signed it cut from the table — the real bundle is no maker\'s; cut the other one: it still is', { roots: Object.keys(SIGN.ROOTS), cut, kept: !!kept.keys });
}

// ── a maker of the suite's own
const pair = () => crypto.generateKeyPairSync('ed25519');
const rawOf = (k) => Buffer.from(k.publicKey.export({ format: 'jwk' }).x, 'base64url').toString('base64');
const block = (k, type = 'SIGNING PUBLIC KEY') => `-----BEGIN ${type}-----\n${typeof k === 'string' ? k : rawOf(k)}\n-----END ${type}-----\n`;
const by = (k, msg) => crypto.sign(null, Buffer.from(msg), k.privateKey);
const signFile = (k, bytes) => { const len = Buffer.alloc(8); len.writeBigUInt64LE(BigInt(bytes.length)); return by(k, Buffer.concat([crypto.createHash('blake2s256').update(bytes).digest(), len])); };
const ROOT = pair(), KEY = pair(), KEY2 = pair(), STRANGER = pair();
const ROOT_LINE = "  'crawshaw-root.pem': 'Psrabv2YNiEDhPlnLVSMtB5EKACm7zxvKxfvYD4i7X8=',", ROOT_OURS = `  'the-suite': '${rawOf(ROOT)}',`;
const SIGN_SRC = anchored(SSRC, ROOT_LINE, ROOT_OURS, 'the first root'), SIGN_FILE = M.write(SREL, SIGN_SRC, 'suite-root'), SIGN_T = require(SIGN_FILE);

console.log('§2 a bundle a root did sign, and nobody here can read');
{
  const bad = { 'other words': 'hello\n', 'a page in its place': '<!doctype html><title>Sign in</title>', 'another type of key': block(KEY, 'ROOT PUBLIC KEY'), 'a key too short': block(rawOf(KEY).slice(4)), 'one good block and one not': block(KEY) + block('AAAA'), 'a good block and words after it': block(KEY) + 'more\n', 'a blank line after the last block': block(KEY) + '\n', 'two blocks and blank lines after them': block(KEY2) + block(KEY) + '\n\n', 'lines of another system': block(KEY).replace(/\n/g, '\r\n'), 'empty': '' };
  const said = Object.entries(bad).map(([n, b]) => { const r = SIGN_T.signingKeys(Buffer.from(b), by(ROOT, b)); return [n, r.keys ? 'KEYS' : r.why]; });
  ok(said.every(([, w]) => w === 'bundle'), `§2 signed and not readable, ${said.length} ways: no key at all`, said);
  const two = SIGN_T.signingKeys(Buffer.from(block(KEY2) + block(KEY)), by(ROOT, block(KEY2) + block(KEY))), f = Buffer.from('a file');
  const by2 = (k) => SIGN_T.isMakers({ hash: crypto.createHash('blake2s256').update(f).digest(), bytes: f.length, sig: signFile(k, f), keys: two.keys });
  ok(!!two.keys && two.keys.length === 2 && by2(KEY) === true && by2(KEY2) === true && by2(STRANGER) === false, '§2 a bundle of two keys: a file signed by either is the maker\'s, by a third is not');
  const apart = block(KEY2) + '\n\n' + block(KEY), spaced = SIGN_T.signingKeys(Buffer.from(apart), by(ROOT, apart));
  const LOOSE = M.load(SREL, anchored(SIGN_SRC, 'KEY-----\\n(?:\\n+(?=-----BEGIN ))?/;', 'KEY-----\\n+/;', 'the blank lines'), 'blank-after-the-last'), tail = block(KEY) + '\n';
  ok(!!spaced.keys && spaced.keys.length === 2 && !!LOOSE.signingKeys(Buffer.from(tail), by(ROOT, tail)).keys, '§2 blank lines BETWEEN two blocks are read, as the maker reads them; RED: a copy that takes one after the last block hands its key out', spaced.why);
  const unsigned = [SIGN_T.signingKeys(Buffer.from('hello\n'), by(STRANGER, 'hello\n')), SIGN_T.signingKeys(Buffer.from(block(STRANGER)), by(STRANGER, block(STRANGER)))];
  ok(unsigned.every((r) => r.why === 'roots' && !r.keys), '§2 no root signed it: refused for its signature, readable or not (asked before it is read)', unsigned);
}

// ── the plugins' real install verbs over a stand-in `fetch`
let nth = 0;
const fresh = (tag) => { const d = path.join(T, `${++nth}-${tag}`); fs.mkdirSync(d, { recursive: true }); return d; };
const hostOf = (tag, id) => { const rec = {}, dir = fresh(tag), seen = { saves: 0, told: 0 }; return { id, dir, dataDir: fresh(tag + '-data'), opts: {}, vault: null, seen, record: rec, settings: () => ({}), setting: () => undefined, settingsHeld: () => false, writeSettings() { }, probeProto: async () => 'http', peek: () => rec, rec: () => rec, save() { seen.saves++; }, notify() { seen.told++; } }; };
const pack = (folder, files) => { const d = fresh('pack'), out = path.join(d, 'a.tgz'); fs.mkdirSync(path.join(d, folder)); for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(d, folder, n), b); execFileSync('tar', ['-czf', out, '-C', d, folder]); return fs.readFileSync(out); };
const text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return `(${e.code})`; } };
const ls = (d) => fs.readdirSync(d).sort().join(' ');
/** ONE press of `plugin`'s install in a folder where OLD programs stand (`old`): what it answered, what it asked, what stands after it */
const press = async (plugin, programs, answer, { h = hostOf('press', plugin.id), v = plugin.create(h), old = true, on = (fn) => fn() } = {}) => {
  const bin = path.join(h.dir, 'bin'); if (old) { fs.mkdirSync(bin, { recursive: true }); for (const p of programs) fs.writeFileSync(path.join(bin, p), 'OLD'); }
  const fetchWas = globalThis.fetch, warnWas = console.warn, asks = [], journal = []; let end = true;
  globalThis.fetch = async (u, o) => { const url = new URL(String(u)); asks.push(url.search ? 'index' : path.basename(url.pathname)); end = end && !!(o && o.signal instanceof AbortSignal); const a = await answer(url); if (a instanceof Error) throw a; return a instanceof Response ? a : typeof a === 'number' ? new Response('no', { status: a }) : new Response(a); };
  console.warn = (...l) => journal.push(l.join(' '));
  let r; try { r = { v: await on(() => v.install()) }; } catch (e) { r = { code: (e && e.code) || '', err: String((e && e.message) || e), program: e && e.program, version: e && e.version, fields: PL.refusalOf(e) }; } finally { globalThis.fetch = fetchWas; console.warn = warnWas; }
  return { ...r, asks, end, journal, bins: programs.map((p) => text(path.join(bin, p))).join(), left: ls(h.dir), row: v.status().installRefused || null, h, plugin: v };
};
const brief = (r) => ({ code: r.code, err: r.err, asks: r.asks, bins: r.bins, left: r.left, journal: r.journal });

console.log('§3 tailscale\'s own install, a maker of the suite\'s own');
const TS = M.load(TREL, anchored(TSRC, "require('./tailscale-sign.js')", `require(${JSON.stringify(SIGN_FILE)})`, 'the maker it asks'), 'suite-maker'), TS_REAL = require(path.join(REPO, TREL));
const KIND = SIGN.kindOf(process.platform, process.arch), PAIR = ['tailscale', 'tailscaled'], NAME = `tailscale_9.9.1_${KIND}`;
const ARCHIVE = pack(NAME, { tailscale: 'NEW CLI', tailscaled: 'NEW DAEMON' });
/** the maker's answers, each of them replaceable: bytes, a status, an Error (no answer) */
const maker = (over = {}) => {
  const bundle = over.bundle ?? block(KEY), t = { index: JSON.stringify({ Tarballs: { amd64: 'tailscale_9.9.1_amd64.tgz', arm64: 'tailscale_9.9.1_arm64.tgz' } }), bundle, bundleSig: typeof bundle === 'string' ? by(ROOT, bundle) : 404, second: 404, archive: ARCHIVE, sig: signFile(KEY, Buffer.isBuffer(over.archive) ? over.archive : ARCHIVE), ...over };
  return (url) => (url.search ? t.index : url.pathname === '/distsign.pub' ? t.bundle : url.pathname === '/distsign.pub.sig' ? t.bundleSig : url.pathname === '/distsign.v2.pub' ? t.second : url.pathname.endsWith('.tgz.sig') ? t.sig : t.archive);
};
{
  ok(!!KIND, '§3 this machine is one of the kinds the maker builds for (every leg below stands on it)', { platform: process.platform, arch: process.arch });
  const a = await press(TS, PAIR, maker());
  ok(!!a.v && a.v.installed === true && a.v.version === '9.9.1' && a.bins === 'NEW CLI,NEW DAEMON' && a.left === 'bin' && a.h.record.installedAt > 0 && a.end && a.row === null && !a.journal.length, '§3 proven, both programs stand, nothing else is left; every ask has an end', { ...brief(a), v: a.v });
  ok(a.asks.join(' ') === `index distsign.pub distsign.pub.sig ${NAME}.tgz.sig ${NAME}.tgz`, '§3 the keys and this archive\'s signature are asked BEFORE the archive', a.asks);

  const page = '<html>Sign in to this network</html>', other = block(STRANGER);
  // the maker's SECOND scheme signs with 4627 bytes, its keys are 2592 (ML-DSA-87): what the first one's names would hold the day it moves without a word
  const SECOND_SIG = Buffer.concat([signFile(KEY, ARCHIVE), Buffer.alloc(4627 - 64, 7)]), SECOND_BUNDLE = block(crypto.randomBytes(2592).toString('base64').replace(/.{64}(?=.)/g, '$&\n'));
  const cannot = {
    'no index': [{ index: 500 }, 'program_uncheckable'],
    'a sign-in page in the index\'s place': [{ index: page }, 'program_uncheckable'],
    'an index that names no archives at all': [{ index: '{}' }, 'program_uncheckable'],
    'no signature beside the archive': [{ sig: 404 }, 'program_uncheckable'],
    'the signature\'s ask gets no answer': [{ sig: new Error('the line went') }, 'program_uncheckable'],
    'a sign-in page in the signature\'s place': [{ sig: page }, 'program_uncheckable'],
    'a signature one byte short': [{ sig: signFile(KEY, ARCHIVE).subarray(1) }, 'program_uncheckable'],
    'a signature one byte long': [{ sig: Buffer.concat([signFile(KEY, ARCHIVE), Buffer.from([0])]) }, 'program_uncheckable'],
    'no bundle of keys': [{ bundle: 404 }, 'program_uncheckable'],
    'the bundle\'s signature fails to come': [{ bundleSig: 500 }, 'program_uncheckable'],
    'a bundle no root signed': [{ bundle: other, bundleSig: by(STRANGER, other), sig: signFile(STRANGER, ARCHIVE) }, 'program_uncheckable'],
    'a bundle a root signed and nobody can read': [{ bundle: page }, 'program_uncheckable'],
    'a name of another form in the index': [{ index: JSON.stringify({ Tarballs: { [KIND]: '../../x.tgz' } }) }, 'program_uncheckable'],
    'the archive\'s old signature gone, the second scheme\'s keys there': [{ sig: 404, second: 'keys' }, 'program_new_scheme'],
    'the old bundle gone, the second scheme\'s there': [{ bundle: 410, second: 'keys' }, 'program_new_scheme'],
    'the bundle\'s signature gone, the second scheme\'s bundle there': [{ bundleSig: 404, second: 'keys' }, 'program_new_scheme'],
    'the second scheme\'s signature under the first one\'s name (it begins with a true one)': [{ sig: SECOND_SIG }, 'program_uncheckable'],
    'the second scheme\'s keys and their signature under the first one\'s names': [{ bundle: SECOND_BUNDLE, bundleSig: Buffer.alloc(4627, 7) }, 'program_uncheckable'],
    'the maker\'s index names no archive for this kind': [{ index: JSON.stringify({ Tarballs: { mips: 'tailscale_9.9.1_mips.tgz' } }) }, 'program_no_build'],
  };
  for (const [name, [over, code]] of Object.entries(cannot)) {
    const r = await press(TS, PAIR, maker(over));
    ok(r.code === code && r.err.startsWith(PL.refused(code, 'Tailscale').message) && !r.asks.some((x) => x.endsWith('.tgz')) && r.bins === 'OLD,OLD' && r.left === 'bin' && !r.h.record.installedAt, `§3 cannot be checked — ${name}: ${code}, the archive is never asked for, the old programs stand`, brief(r));
  }
  const off = Buffer.from(ARCHIVE); off[off.length >> 1] ^= 1;
  const older = pack(`tailscale_9.9.0_${KIND}`, { tailscale: 'OLDER CLI', tailscaled: 'OLDER DAEMON' }), good = signFile(KEY, ARCHIVE);
  const wrong = {
    'one bit off': { archive: off, sig: good }, 'one byte longer': { archive: Buffer.concat([ARCHIVE, Buffer.from([0])]), sig: good }, 'cut short': { archive: ARCHIVE.subarray(0, -1), sig: good },
    'signed by a key that is not the maker\'s': { sig: signFile(STRANGER, ARCHIVE) }, 'signed by the root itself, not by a signing key': { sig: signFile(ROOT, ARCHIVE) },
    'truly the maker\'s, another version under this name': { archive: older },
  };
  for (const [name, over] of Object.entries(wrong)) {
    const r = await press(TS, PAIR, maker(over));
    ok(r.code === 'program_unproven' && r.program === 'Tailscale' && r.bins === 'OLD,OLD' && r.left === 'bin' && !r.h.record.installedAt, `§3 not the file its maker published — ${name}: refused, the old programs stand, nothing is left`, brief(r));
  }
  // the product's own table: the real keys, the real signature, and an archive that is not the one they were made for
  const real = await press(TS_REAL, PAIR, maker({ index: JSON.stringify({ Tarballs: { amd64: 'tailscale_1.106.6_amd64.tgz', arm64: 'tailscale_1.106.6_arm64.tgz' } }), bundle: REAL.bundle, bundleSig: BUNDLE_SIG, sig: hex(REAL[KIND].sig), archive: pack(`tailscale_1.106.6_${KIND}`, { tailscale: 'NOT THEIRS', tailscaled: 'NOT THEIRS' }) }));
  ok(real.code === 'program_unproven' && real.bins === 'OLD,OLD' && real.asks.length === 5, '§3 the product as it ships, the maker\'s real keys and real signature, another archive under the name: refused', brief(real));
  const stranger = await press(TS_REAL, PAIR, maker());
  ok(stranger.code === 'program_uncheckable' && !stranger.asks.some((x) => x.endsWith('.tgz')) && /signed by no root key/.test(stranger.journal.join()), '§3 the product as it ships, a whole maker of somebody else\'s: no root of ours signed its keys', brief(stranger));

  // 主开发 r15678: each bound of the road, and the copy that would let it go
  const copyOf = (tag, edits, sign = SIGN_FILE) => M.load(TREL, edits.reduce((s, [from, to]) => anchored(s, from, to, tag), anchored(TSRC, "require('./tailscale-sign.js')", `require(${JSON.stringify(sign)})`, 'the maker it asks')), tag);
  const BOUND = 'if (n > max) return { status: 0 };', EXACT = 'return exactly && n !== max ? { status: 0 } : { bytes: Buffer.concat(out) };', LACKS = ['const no = SIGN.lacks(); if (no) throw', 'const no = SIGN.lacks(); if (false) throw'];
  const gone = await press(copyOf('keys-signature-gone', [["throw await unchecked('distsign.pub.sig', bundleSig, signal)", "throw refused('program_uncheckable', 'Tailscale')"]]), PAIR, maker({ bundleSig: 404, second: 'keys' }));
  const head = await press(copyOf('takes-the-head', [[BOUND, ''], [EXACT, 'return { bytes: Buffer.concat(out).subarray(0, max) };']]), PAIR, maker({ sig: SECOND_SIG }));
  ok(gone.code === 'program_uncheckable' && !head.code && head.bins === 'NEW CLI,NEW DAEMON', '§3 RED: a copy that does not look for the second scheme there says «try later»; one that takes the first 64 bytes of a longer signature installs on them', { gone: brief(gone), head: brief(head) });

  // a small file that goes on and on, 64 KB at a time — 6 MB, so that a copy with no bound ends too
  const endless = () => { const s = { bytes: 0 }; s.answer = new Response(new ReadableStream({ pull(c) { if (s.bytes >= 6 << 20) { c.close(); return; } s.bytes += 65536; c.enqueue(new Uint8Array(65536).fill(32)); } })); return s; };
  const UNBOUND = copyOf('no-bound', [[BOUND, '']]), taken = [];
  for (const [what, max] of [['index', SIGN.BUNDLE_MAX], ['bundle', SIGN.BUNDLE_MAX], ['bundleSig', SIGN.SIG_BYTES], ['sig', SIGN.SIG_BYTES]]) {
    const s = endless(), r = await press(TS, PAIR, maker({ [what]: s.answer })), s2 = endless(); await press(UNBOUND, PAIR, maker({ [what]: s2.answer }));
    taken.push({ what, code: r.code, archive: r.asks.some((x) => x.endsWith('.tgz')), bytes: s.bytes, inBound: s.bytes <= max + 4 * 65536, red: s2.bytes });
  }
  ok(taken.every((x) => x.code === 'program_uncheckable' && !x.archive && x.inBound), '§3 a small file that never ends (the index, the keys, either signature) is let go at its bound', taken);
  ok(taken.every((x) => x.red >= 6 << 20), '§3 RED: a copy with no bound takes all of it into the hub\'s memory', taken.map((x) => x.red));

  // THE FLOOR: truly the maker's, truly signed, and older than the release this version was read against
  const lists = (v) => JSON.stringify({ Tarballs: { [KIND]: `tailscale_${v}_${KIND}.tgz` } }), before = pack(`tailscale_1.106.5_${KIND}`, { tailscale: 'OLD AND SIGNED', tailscaled: 'OLD AND SIGNED' });
  const low = await press(TS, PAIR, maker({ index: lists('1.106.5'), archive: before })), noFloor = await press(copyOf('no-floor', [['if (a.older) throw', 'if (false) throw']]), PAIR, maker({ index: lists('1.106.5'), archive: before }));
  ok(low.code === 'program_uncheckable' && low.version === '1.106.5' && low.asks.join() === 'index' && low.bins === 'OLD,OLD' && !!low.row && low.row.version === '1.106.5' && low.err.includes('Tailscale 1.106.5, an older release') && low.journal.join() === '[plugins] tailscale: not installed — program_uncheckable (the maker\'s index names 1.106.5, older than 1.106.6)', '§3 an index that names an older release than the pinned one: refused with its version, nothing more is asked', brief(low));
  ok(!noFloor.code && noFloor.bins === 'OLD AND SIGNED,OLD AND SIGNED', '§3 RED: without the floor it is installed — signed, and with every fault it is known for', brief(noFloor));
  const olderOf = (v) => (SIGN.archiveOf(JSON.parse(lists(v)), KIND) || {}).older;
  ok(SIGN.FLOOR === '1.106.6' && ['0.999.99', '1.9.999', '1.105.99', '1.106.5'].every((v) => olderOf(v) === true) && ['1.106.6', '1.106.10', '1.107.0', '2.0.0'].every((v) => olderOf(v) === false) && olderOf('1234567.0.0') === undefined, '§3 older is told by numbers, part by part; a number no release has is no name of one');

  // A RUNTIME THAT CANNOT ASK: known before the first ask
  const RAW = 'error:0308010C:digital envelope routines::unsupported', noKeys = async (fn) => { const was = crypto.createPublicKey; crypto.createPublicKey = () => { throw new Error(RAW); }; try { return await fn(); } finally { crypto.createPublicKey = was; } };
  const NOHASH = M.write(SREL, anchored(SIGN_SRC, "const HASH = 'blake2s256'", "const HASH = 'a-hash-nobody-has'", 'the hash'), 'no-hash'), RAWROOTS = M.write(SREL, anchored(SIGN_SRC, "let roots; try { roots = Object.values(ROOTS).map(keyOf); } catch { return { why: 'runtime' }; }", 'const roots = Object.values(ROOTS).map(keyOf);', 'the guard'), 'raw-roots');
  const noHash = await press(copyOf('no-hash', [], NOHASH), PAIR, maker()), noKind = await press(TS, PAIR, maker(), { on: noKeys });
  ok([[noHash, 'a-hash-nobody-has'], [noKind, 'Ed25519']].every(([r, what]) => r.code === 'program_uncheckable' && !r.asks.length && r.bins === 'OLD,OLD' && r.journal.join().endsWith(`(this runtime has no ${what})`)), '§3 a runtime without the hash, or without the signature kind: refused before anything is asked of the network', [brief(noHash), brief(noKind)]);
  const late = await press(copyOf('hash-late', [LACKS], NOHASH), PAIR, maker()), lateKind = await press(copyOf('kind-late', [LACKS]), PAIR, maker(), { on: noKeys }), raw = await press(copyOf('raw-words', [LACKS], RAWROOTS), PAIR, maker(), { on: noKeys });
  ok(late.asks.length === 5 && lateKind.asks.length === 4 && lateKind.code === 'program_uncheckable' && lateKind.journal.join().includes('this runtime cannot read the root keys') && raw.err === RAW && !raw.code, '§3 RED: not asked first, the whole archive came before the refusal; the guard still keeps the runtime\'s own words from a person, and a copy without it hands them out', [brief(late), brief(lateKind), brief(raw)]);

  const busy = await press(TS, PAIR, maker({ archive: 503 })), blamed = await press(copyOf('no-status', [["      if (!res.ok) throw new Error('download failed: HTTP ' + res.status);\n", '']]), PAIR, maker({ archive: 503 }));
  ok(busy.err === 'download failed: HTTP 503' && !busy.code && busy.asks.at(-1) === `${NAME}.tgz` && busy.row === null && !busy.journal.length && busy.bins === 'OLD,OLD' && busy.left === 'bin', '§3 a good proof, and the host has no archive to give: its own words, no refusal of a proof', brief(busy));
  ok(blamed.code === 'program_unproven', '§3 RED: a copy that does not read the answer\'s status says that somebody changes files', brief(blamed));
}

console.log('§4 the check stands before the unpack');
const ordered = async (X, tag, answer, proof = {}, bytes = pack('p_1', { prog: 'NEW' })) => {
  const dir = fresh(tag), seen = { atCheck: null, unpacked: 0 };
  const stageNow = () => { const s = fs.readdirSync(dir).find((n) => n.startsWith(PL.STAGE)); return s ? fs.readdirSync(path.join(dir, s), { recursive: true }).map(String).sort().join(' ') : '(no folder)'; };
  const holds = (got) => { seen.atCheck = stageNow(); seen.got = `${got.bytes === bytes.length} ${got.hash.equals(crypto.createHash('sha256').update(bytes).digest())}`; return answer; };
  const unpack = async (tgz, into) => { seen.unpacked++; execFileSync('tar', ['-xzf', tgz, '-C', into], { stdio: 'ignore' }); };
  let r; try { await X.landPrograms({ name: 'P', dir, body: new Response(bytes).body, archive: 'a.tgz', folder: 'p_1', programs: ['prog'], unpack, proof: proof === null ? undefined : { hash: 'sha256', holds, ...proof } }); r = 'landed'; } catch (e) { r = e.code || e.name; }
  return { r, ...seen, prog: text(path.join(dir, 'bin', 'prog')), left: ls(dir), dir };
};
{
  const yes = await ordered(PL, 'yes', true);
  ok(yes.r === 'landed' && yes.atCheck === 'a.tgz' && yes.got === 'true true' && yes.unpacked === 1 && yes.prog === 'NEW', '§4 while it is asked the folder holds the archive alone, and what is hashed is the whole of it; then it is unpacked', yes);
  const no = await ordered(PL, 'no', false);
  ok(no.r === 'program_unproven' && no.atCheck === 'a.tgz' && no.unpacked === 0 && no.prog === '(ENOENT)' && no.left === 'bin', '§4 a no: nothing is ever written out, nothing is left', no);
  const PROOF = "    if (proof.holds(await hashOf(tgz, proof.hash)) !== true) throw refused('program_unproven', name, { why: `${folder}, ${n} bytes` });\n", UNPACK = "    const out = path.join(stage, 'out'); await fsp.mkdir(out, { mode: 0o700 });\n    await unpack(tgz, out);\n";
  const first = await ordered(M.load(LREL, anchored(LSRC, PROOF + UNPACK, UNPACK + PROOF, 'proven, then unpacked'), 'unpacks-first'), 'unpacks-first', false);
  ok(first.unpacked === 1 && first.atCheck !== null && first.atCheck.includes('prog'), '§4 RED: a copy that unpacks first — the program was written out before anybody asked', first);
  const loose = []; for (const v of [1, 'yes', {}, Promise.resolve(true), undefined, null]) loose.push(await ordered(PL, 'loose', v));
  ok(loose.every((x) => x.r === 'program_unproven' && x.unpacked === 0), '§4 only `true` is a yes: 1, a word, an object, a promise, nothing are a no', loose.map((x) => x.r));
  const none = await ordered(PL, 'none', true, null), noHash = await ordered(PL, 'no-hash', true, { hash: 'a-hash-nobody-has' });
  ok(none.r === 'TypeError' && none.unpacked === 0 && noHash.r === 'program_uncheckable' && noHash.unpacked === 0 && noHash.atCheck === null, '§4 no proof, no install; a runtime without the hash refuses before anything is written', { none, noHash });
  const small = await ordered(M.load(LREL, anchored(LSRC, 'const ARCHIVE_MAX = 512 * 1024 * 1024;', 'const ARCHIVE_MAX = 16;', 'the bound'), 'small-bound'), 'bound', true);
  ok(small.r === 'program_unproven' && small.unpacked === 0 && small.atCheck === null && small.left === 'bin', '§4 an archive past the bound is ended there, never kept', small);
  // the right folder with something beside it, and a program that is a link: proven bytes, and not what was asked for
  const packed = (names, lay) => { const d = fresh('pack'), out = path.join(fresh('tgz'), 'a.tgz'); fs.mkdirSync(path.join(d, 'p_1')); lay(d); execFileSync('tar', ['-czf', out, '-C', d, ...names]); return fs.readFileSync(out); };
  const two = packed(['p_1', 'more'], (d) => { fs.writeFileSync(path.join(d, 'p_1', 'prog'), 'NEW'); fs.writeFileSync(path.join(d, 'more'), 'x'); }), linked = packed(['p_1'], (d) => { fs.writeFileSync(path.join(d, 'p_1', 'real'), 'NEW'); fs.symlinkSync('real', path.join(d, 'p_1', 'prog')); });
  const beside = await ordered(PL, 'beside', true, {}, two), link = await ordered(PL, 'link', true, {}, linked);
  ok(beside.r === 'program_unproven' && beside.unpacked === 1 && beside.prog === '(ENOENT)' && beside.left === 'bin' && link.r === 'Error' && link.unpacked === 1 && link.prog === '(ENOENT)' && link.left === 'bin' && !fs.readdirSync(path.join(link.dir, 'bin')).length, '§4 the right folder with a second entry beside it, and a program that is a link: neither lands, nothing is left', { beside, link });
  const anyFolder = await ordered(M.load(LREL, anchored(LSRC, "if ((await fsp.readdir(out)).join('\\n') !== folder) throw", 'if (!(await fsp.readdir(out)).includes(folder)) throw', 'exactly one folder'), 'among-others'), 'among-others', true, {}, two), follows = await ordered(M.load(LREL, anchored(LSRC, 'fsp.lstat(path.join(out, folder, p))', 'fsp.stat(path.join(out, folder, p))', 'a regular file'), 'follows-a-link'), 'follows-a-link', true, {}, linked);
  ok(anyFolder.r === 'landed' && follows.r === 'landed' && fs.lstatSync(path.join(follows.dir, 'bin', 'prog')).isSymbolicLink(), '§4 RED: a copy that finds the folder among others lands it; one that follows the link puts a link where the program stands', { anyFolder, follows });
}

console.log('§5 frp\'s own install');
/** `fn` with the operator's two settings as given (undefined = not set); a suite's own environment is built and carries neither */
const withEnv = async (version, sum, fn) => { const put = (v, s) => { delete process.env.VIBESPACE_FRP_VERSION; delete process.env.VIBESPACE_FRP_SHA256; if (v !== undefined) process.env.VIBESPACE_FRP_VERSION = v; if (s !== undefined) process.env.VIBESPACE_FRP_SHA256 = s; }; put(version, sum); try { return await fn(); } finally { put(); } };
const FRP = require(path.join(REPO, FREL)), sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
{
  const files = Object.keys(PIN.SUMS), here = PIN.wanted({ platform: process.platform, arch: process.arch });
  ok(files.join(' ') === ['amd64', 'arm64'].map((k) => `frp_${PIN.VERSION}_linux_${k}.tar.gz`).join(' ') && Object.values(PIN.SUMS).every((s) => /^[0-9a-f]{64}$/.test(s)) && new Set(Object.values(PIN.SUMS)).size === 2 && PIN.SUMS_SOURCE.includes(`/v${PIN.VERSION}/`), '§5 the pin: one sum a kind of machine, every row of the pinned version, and where the maker states them', PIN.SUMS);
  ok(here.version === PIN.VERSION && here.sum === PIN.SUMS[here.file] && here.file === `${here.folder}.tar.gz`, '§5 with no setting: the pinned version and the table\'s sum', here);
  const fake = pack(here.folder, { frpc: 'NOT THEIRS' });
  const a = await withEnv(undefined, undefined, () => press(FRP, ['frpc'], () => fake));
  ok(a.code === 'program_unproven' && a.program === 'frp' && a.asks.join() === here.file && a.end && a.bins === 'OLD' && a.left === 'bin' && !a.h.record.installedAt, '§5 another archive under the pinned name: refused, the old program stands, nothing is left', brief(a));
  const NOASK = M.load(FREL, anchored(FSRC, "holds: ({ hash }) => hash.toString('hex') === pin.sum", 'holds: () => true', 'the sum is asked'), 'no-ask');
  const b = await withEnv(undefined, undefined, () => press(NOASK, ['frpc'], () => fake));
  ok(!b.code && b.bins === 'NOT THEIRS', '§5 RED: a copy that does not ask the sum installs it', brief(b));

  const mine = pack(PIN.wanted({ platform: process.platform, arch: process.arch, version: '9.9.9', sum: '0'.repeat(64) }).folder, { frpc: 'THE OPERATOR\'S' });
  const c = await withEnv('9.9.9', sha(mine).toUpperCase(), () => press(FRP, ['frpc'], () => mine));
  ok(!!c.v && c.v.version === '9.9.9' && c.bins === 'THE OPERATOR\'S' && c.row === null, '§5 an operator\'s own version with its sum beside it: installed', brief(c));
  const d = await withEnv('9.9.9', sha(fake), () => press(FRP, ['frpc'], () => mine));
  ok(d.code === 'program_unproven' && d.bins === 'OLD', '§5 with another sum beside it: refused', brief(d));
  for (const [name, sum, code, fact] of [['no sum', undefined, 'program_no_sum', 'is not set'], ['an empty one', '', 'program_no_sum', 'is not set'], ['a sum one letter short', sha(mine).slice(1), 'program_bad_sum', 'is not sixty-four hex letters (63 characters)'], ['words', 'trust me', 'program_bad_sum', 'is not sixty-four hex letters (8 characters)']]) {
    const e = await withEnv('9.9.9', sum, () => press(FRP, ['frpc'], () => mine));
    ok(e.code === code && e.version === '9.9.9' && e.journal.join() === `[plugins] frp: not installed — ${code} (9.9.9, and VIBESPACE_FRP_SHA256 ${fact})` && !e.asks.length && e.err.includes('VIBESPACE_FRP_VERSION') && e.err.includes('VIBESPACE_FRP_SHA256') && e.bins === 'OLD', `§5 an operator's own version with ${name}: ${code}, by both settings' names, the journal says what is wrong, nothing is fetched`, brief(e));
  }
  const g = await withEnv(PIN.VERSION, sha(fake), () => press(FRP, ['frpc'], () => fake));
  ok(g.code === 'program_unproven', '§5 a version the table carries is judged by the TABLE\'s sum, whatever the second setting says', brief(g));
  const names = ['../../etc', 'a/b', '1.0 x', '-1', '1%2f2'].map((version) => PIN.wanted({ platform: 'linux', arch: 'x64', version, sum: '0'.repeat(64) }));
  ok(names.every((w) => w.refuse === 'program_bad_version' && !w.file && w.why === 'VIBESPACE_FRP_VERSION is no name of a version'), '§5 what is no name of a version never becomes an address', names);
  const badName = await withEnv('1.0 x', sha(mine), () => press(FRP, ['frpc'], () => mine));
  ok(badName.code === 'program_bad_version' && badName.version === '1.0 x' && !badName.asks.length && badName.err.includes('VIBESPACE_FRP_VERSION is "1.0 x"') && badName.journal.join() === '[plugins] frp: not installed — program_bad_version (VIBESPACE_FRP_VERSION is no name of a version)', '§5 …and the person reads which setting is wrong, and what stands in it', brief(badName));
  const PSRC = read('src/plugins/frp-pin.js'), ONEWORD = M.load('src/plugins/frp-pin.js', anchored(PSRC, "refuse: 'program_bad_sum'", "refuse: 'program_no_sum'", 'a sum that is none'), 'one-word');
  ok(ONEWORD.wanted({ platform: 'linux', arch: 'x64', version: '9.9.9', sum: 'trust me' }).refuse === 'program_no_sum', '§5 RED: a copy with one word for both says that no sum is known, of a sum that was set');

  // THE HUB'S OWN START (nobody at the page): one line for a refusal, by its code; a download that breaks keeps its own line
  const started = async (X, answer) => {
    const h = hostOf('start', 'frp'); h.settings = () => ({ serverAddr: 'relay.invalid' }); Object.assign(h.record, { enabled: true, config: { token: 't' } });
    const was = [globalThis.fetch, console.warn], lines = []; globalThis.fetch = async () => { throw new Error('the line went'); }; console.warn = (...l) => lines.push(l.join(' '));
    let row = null; try { await answer(async () => { const v = X.create(h); v.bootReplay(); for (let i = 0; i < 200 && !lines.length; i++) await new Promise((r) => setTimeout(r, 10)); await new Promise((r) => setTimeout(r, 30)); row = v.status().installRefused || null; }); } finally { [globalThis.fetch, console.warn] = was; }
    return { lines, code: row && row.code };
  };
  const one = await started(FRP, (fn) => withEnv('9.9.9', undefined, fn)), broke = await started(FRP, (fn) => withEnv(undefined, undefined, fn)), twice = await started(M.load(FREL, anchored(FSRC, "if (!refusalOf(e)) console.warn('[plugins] boot replay frp failed:'", "console.warn('[plugins] boot replay frp failed:'", 'the start\'s line'), 'two-lines'), (fn) => withEnv('9.9.9', undefined, fn));
  ok(one.code === 'program_no_sum' && one.lines.join('|') === '[plugins] frp: not installed — program_no_sum (9.9.9, and VIBESPACE_FRP_SHA256 is not set)' && broke.code === null && broke.lines.join('|') === '[plugins] boot replay frp failed: the line went', '§5 at the hub\'s own start a refusal is ONE line; a download that breaks is one too, in its own words', { one, broke });
  ok(twice.lines.length === 2, '§5 RED: a start that says every failure says a refusal twice', twice.lines);
}

console.log('§6 a kind of machine with no row');
{
  const as = async (platform, arch, fn) => { const was = ['platform', 'arch'].map((k) => [k, Object.getOwnPropertyDescriptor(process, k)]); for (const [k, v] of [['platform', platform], ['arch', arch]]) Object.defineProperty(process, k, { ...was.find((w) => w[0] === k)[1], value: v }); try { return await fn(); } finally { for (const [k, d] of was) Object.defineProperty(process, k, d); } };
  const rows = [];
  for (const [p, a] of [['darwin', 'arm64'], ['darwin', 'x64'], ['linux', 'riscv64'], ['freebsd', 'x64'], ['linux', 'constructor']]) for (const [plugin, programs, name] of [[FRP, ['frpc'], 'frp'], [TS_REAL, PAIR, 'Tailscale']]) {
    const r = await press(plugin, programs, () => 404, { old: false, on: (fn) => as(p, a, fn) }); rows.push({ on: `${p} ${a}`, name, code: r.code, err: r.err, asks: r.asks.length, left: r.left });
  }
  ok(rows.length === 10 && rows.every((r) => r.code === 'program_no_build' && r.err === `${r.name} has no build for this kind of machine.` && r.asks === 0 && r.left === ''), '§6 a Mac, two more systems, a name out of nowhere: both are refused by name, nothing fetched, no folder made', rows);
}

console.log('§7 where a person meets it');
{
  const h = hostOf('row', 'tailscale'), v = TS.create(h), at = Date.now();
  const a = await press(TS, PAIR, maker({ sig: signFile(STRANGER, ARCHIVE) }), { h, v, old: false });
  ok(!!a.row && a.row.code === 'program_unproven' && a.row.program === 'Tailscale' && a.row.at >= at && h.seen.told === 1, '§7 the plugin\'s row carries the refusal, the page is told', { row: a.row, told: h.seen.told });
  ok(a.journal.length === 1 && a.journal[0] === `[plugins] tailscale: not installed — program_unproven (${NAME}, ${ARCHIVE.length} bytes)`, '§7 the journal: one line, by a code, with the fact behind it', a.journal);
  ok(JSON.stringify(a.fields) === JSON.stringify({ code: 'program_unproven', program: 'Tailscale' }) && PL.refusalOf(new Error('x')) === null && PL.refusalOf(Object.assign(new Error('x'), { code: 'ENOSPC' })) === null && PL.refusalOf(Object.assign(new Error('x'), { code: 'toString' })) === null, '§7 the door\'s answer: the code and the program; any other error is no refusal of ours', a.fields);
  const b = await press(TS, PAIR, maker(), { h, v, old: false });
  ok(!!b.v && b.row === null && b.bins === 'NEW CLI,NEW DAEMON', '§7 the next good install takes the refusal off the row', brief(b));
  const c = await press(TS, PAIR, maker({ archive: new Error('the line went') }), { h: hostOf('line', 'tailscale'), old: false });
  ok(c.err === 'the line went' && c.row === null && !c.journal.length, '§7 a download that breaks is its own words, no refusal of a proof', brief(c));
  const d = await press(TS, PAIR, maker({ sig: 404 }), { h, v, old: false }); let seenAt = null; const answers = maker({ archive: new Error('the line went') }), toldBefore = h.seen.told;
  const again = await press(TS, PAIR, (url) => { if (!seenAt) seenAt = { told: h.seen.told - toldBefore, row: v.status().installRefused || null }; return answers(url); }, { h, v, old: false });
  ok(!!d.row && !!seenAt && seenAt.told === 1 && seenAt.row === null && again.row === null && h.seen.told - toldBefore === 2, '§7 a new try takes the refusal off and tells the page at once; it fails for another reason, and the page is told of that too', { seenAt, told: h.seen.told - toldBefore });
  const QUIET = M.write(LREL, anchored(anchored(LSRC, 'if (last) { last = null; tell(); }', 'last = null;', 'the new try'), "      }\n      tell();\n", '        tell();\n      }\n', 'every failed try'), 'tells-a-refusal-alone');
  const hq = hostOf('quiet', 'tailscale'), vq = M.load(TREL, anchored(anchored(TSRC, "require('./tailscale-sign.js')", `require(${JSON.stringify(SIGN_FILE)})`, 'the maker it asks'), "require('./program-land.js')", `require(${JSON.stringify(QUIET)})`, 'the installer'), 'quiet').create(hq);
  await press(TS, PAIR, maker({ sig: 404 }), { h: hq, v: vq, old: false }); const toldOnce = hq.seen.told; await press(TS, PAIR, answers, { h: hq, v: vq, old: false });
  ok(toldOnce === 1 && hq.seen.told === 1, '§7 RED: a copy that tells of a refusal alone leaves the page with the old one while nothing holds it any more', { toldOnce, told: hq.seen.told });

  // the door's own answer, its two lines lifted out of the wiring, over the real refusal
  const DOORS = read('src/server/mounts-plugins-wiring.js'), lift = (src, name) => (src.match(new RegExp(`^const ${name} = .*;$`, 'm')) || [''])[0];
  const door = (src) => { const say = new Function('refusalOf', `${lift(src, 'heldOf')}\n${lift(src, 'pluginRefusal')}\nreturn pluginRefusal;`)(PL.refusalOf); return (e) => { const res = { status(c) { this.c = c; return this; }, json(b) { this.b = b; return this; } }; say(res, e); return [res.c, JSON.stringify(res.b)]; }; };
  const says = door(DOORS), no = PL.refused('program_uncheckable', 'Tailscale', { version: '1.90.0', why: 'a fact for the journal' }), held = Object.assign(new Error('held'), { code: 'plugins_unread' });
  ok(says(no).join() === `400,${JSON.stringify({ error: no.message, code: 'program_uncheckable', program: 'Tailscale', version: '1.90.0' })}` && says(new Error('the line went')).join() === '400,{"error":"the line went"}' && says(held).join() === '503,{"error":"held","code":"plugins_unread"}', '§7 the door answers a refusal by its code, the program and the version, never the journal\'s fact; any other failure by its words; a held store as before', [says(no), says(held)]);
  ok(says(no)[1] !== door(anchored(DOORS, ' : refusalOf(e) || {}) });', ' : {}) });', 'the door\'s fields'))(no)[1], '§7 RED: a door that does not ask the refusal leaves the page English words and no code');

  // the page's own function, lifted out of src/lib/plugins-ui.js, over the real dictionaries
  const UI = read('src/lib/plugins-ui.js'), from = UI.indexOf('export function programRefusalWords(x) {'), body = UI.slice(from, UI.indexOf('\n}\n', from) + 2).replace(/^export /, '');
  const dict = { zh: (await import(new URL('../src/lib/i18n-zh.js', import.meta.url))).default, ja: (await import(new URL('../src/lib/i18n-ja.js', import.meta.url))).default };
  const wordsIn = (lang) => { const keys = [], t = (k, o = {}) => { keys.push(k); const s = lang === 'en' ? k : dict[lang][k]; return String(s).replace(/\{(\w+)\}/g, (_, n) => o[n]); }; return { say: new Function('t', `${body}; return programRefusalWords;`)(t), keys }; };
  const codes = Object.keys(PL.REFUSED), rows = [];
  for (const lang of ['en', 'zh', 'ja']) { const w = wordsIn(lang); for (const code of codes) rows.push([lang, code, w.say({ code, program: 'Tailscale', version: code === 'program_uncheckable' ? '' : '9.9.9' })]); rows.push([lang, 'older', w.say({ code: 'program_uncheckable', program: 'Tailscale', version: '1.90.0' })]); }
  ok(from > 0 && codes.length === 7 && rows.length === 24 && rows.every(([, , s]) => s.length > 10 && s.includes('Tailscale') && !/undefined|[{}]/.test(s)) && new Set(rows.map((r) => r[2])).size === 24, '§7 every code has its own sentence on the page, in three languages, with the program\'s name', rows);
  ok(rows.filter((r) => r[1] === 'older').every((r) => r[2].includes('1.90.0')) && rows.filter((r) => r[1] === 'program_bad_version').every((r) => r[2].includes('VIBESPACE_FRP_VERSION') && r[2].includes('9.9.9')) && rows.filter((r) => ['program_no_sum', 'program_bad_sum'].includes(r[1])).every((r) => r[2].includes('VIBESPACE_FRP_VERSION') && r[2].includes('VIBESPACE_FRP_SHA256') && r[2].includes('9.9.9')), '§7 an operator reads both settings\' names and the version, in each: nothing beside it, or something that is no sum');
  const en = wordsIn('en').say; ok(en({ code: 'relay_revoked' }) === '' && en(null) === '' && en({ code: 'program_unproven', program: 'frp' }).startsWith(PL.refused('program_unproven', 'frp').message), '§7 any other answer gets no words here; the page begins with the very words the journal and the answer carry');
  ok(/: programRefusalWords\(x\) \|\| String\(/.test(UI) && /if \(p\.installRefused && !p\.installed && programRefusalWords\(p\.installRefused\)\)/.test(UI) && /\.\.\.\(heldOf\(e\) \? \{ code: e\.code, \.\.\.\(e\.code === 'store_unread' \? \{ held: e\.held \} : \{\}\) \} : refusalOf\(e\) \|\| \{\}\)/.test(read('src/server/mounts-plugins-wiring.js')), '§7 PIN: the press\'s error, the row and the door all speak by the code');
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 26, label: 'mutant-copy (program-proof): ' })) ok(!!r.pass, r.name, r.detail);
report();
