#!/usr/bin/env node
// test-automation-key-writes — FAST (in-process: the automation engine over a REAL vault engine and For-you store, scripts/automation-keys-world.mjs).
// WHEN THE LIST OF THE AUTOMATION KEYS IS WRITTEN (row B-574d, 主开发 r17761). Every call of every key wrote data/automation-keys.json whole, flushed, on the hub's loop, for
// the one time a page shows as «last used». Now a use writes nothing: the time is in memory, where every reader has it, and the file gets it with the next write of the list,
// at a slow beat, or at the hub's stop. What an act rests on (a once-grant spent) is on the file before the act, as it was.
// Every law here has its red beside it, by a changed copy of the one line it stands on.
// Run: node scripts/test-automation-key-writes.mjs
import { scratch, anchored as editAnchor } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld } from './automation-keys-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const R = (rel) => require(path.join(ROOT, rel));
const EF = 'src/server/automation-engine.js', A = R('src/automation-keys.js'), ENG = R(EF);
const { ok, report } = checker();
const M = mutantCopies('automation-key-writes', ROOT);
const TMP = scratch('automation-key-writes');
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const NOW = Date.UTC(2026, 9, 19, 22, 0), { mkWorld, caller } = keysWorld({ dir: TMP, now: NOW });
const srcOf = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const engWith = (a, b, tag) => M.load(EF, editAnchor(srcOf(EF), a, b, EF), tag);

/** one key two conversations may use; its engine on timers the suite holds, every write of its file counted, the disk refusing it on demand */
const usesWorld = async (tag, E = ENG) => {
  const w = await mkWorld('uses-' + tag), F = path.join(w.dir, A.STORE_FILE), says = [], armed = [], atAct = [], disk = { writes: 0, tries: 0, refuses: false }, real = fs.renameSync;
  const key = w.engine.mint({ name: 'k-' + tag, scopes: ['conversations.rename'] }).key.id; w.engine.grant(key, ['session:conv-1', 'session:conv-2']);
  const file = () => JSON.parse(fs.readFileSync(F, 'utf8')), onFile = () => file().keys.find((k) => k.id === key).lastUsedAt;
  const e = E.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, log: (l) => says.push(String(l)),
    timers: { set: (fn, ms) => { const h = { fn, ms, off: false }; armed.push(h); return h; }, clear: (h) => { if (h) h.off = true; } },
    verbs: { 'conversations.rename': async (args) => { atAct.push(file()); return { ok: true, name: args.name }; } } });
  fs.renameSync = function (a, b, ...x) { if (typeof b === 'string' && path.resolve(b) === path.resolve(F)) { disk.tries++; if (disk.refuses) throw Object.assign(new Error('a full disk'), { code: 'ENOSPC' }); disk.writes++; } return real.call(this, a, b, ...x); };
  const use = async (by = 'conv-1') => { w.tick(1000); const r = await e.use({ caller: caller({ conversationId: by, sessionKey: `claude:${by}`, name: by }), verb: 'conversations.rename', args: { name: 'x' }, want: key }); return r.ok === true ? 'ran' : r.code; };
  const shown = () => { const k = e.list().keys.find((x) => x.id === key); return k ? k.lastUsedAt : 'no key'; }, live = () => armed.filter((h) => !h.off);
  const fire = () => { const h = live()[0]; if (h) { h.off = true; h.fn(); } return !!h; };
  return { w, e, key, disk, says, atAct, file, onFile, use, shown, live, fire, end: () => { fs.renameSync = real; } };
};
const at = (n) => NOW + n * 1000;   // the time of the world's n-th use

console.log('① a use writes nothing, and every reader has its time at once');
{
  const many = async (tag, E) => { const x = await usesWorld(tag, E); try { const ran = []; for (let i = 0; i < 20; i++) ran.push(await x.use(i % 2 ? 'conv-1' : 'conv-2')); return { ran: ran.filter((r) => r === 'ran').length, writes: x.disk.writes, shown: x.shown(), file: x.onFile(), beats: x.live().map((h) => h.ms).join() }; } finally { x.end(); } };
  const now = await many('many'), red = await many('many-red', engWith('    usedNow(key.id);\n', "    { const t = now(); write({ keys: db.keys.map((k) => (k.id === key.id ? { ...k, lastUsedAt: t } : k)), grants: db.grants }, { quiet: true }); }\n", 'a-write-a-call'));
  ok(now.ran === 20 && now.writes === 0 && now.shown === at(20) && now.file === null, 'twenty calls of a key: the list is not written once, and it shows the time of the last one', now);
  ok(red.ran === 20 && red.writes === 20 && red.file === at(20), 'RED (the release\'s own line back): twenty writes of the whole list', red);
  ok(now.beats === '300000', '…and one beat is armed for all twenty, five minutes after the first that waits', now);
}

console.log('② the next write of the list carries it, whichever comes');
{
  const rides = async (tag, E) => { const x = await usesWorld(tag, E); try { await x.use(); await x.use(); x.shown(); x.e.grant(x.key, ['session:conv-3']); const one = `${x.disk.writes} ${x.onFile() === at(2)} ${x.shown() === at(2)} ${x.live().length}`; await x.use(); return `${one} | ${x.disk.writes} ${x.onFile() === at(2)} ${x.shown() === at(3)} ${x.live().length}`; } finally { x.end(); } };
  const now = await rides('rides'), red = await rides('rides-red', engWith('const keys = withUses((raw && Array.isArray(raw.keys) ? raw.keys : []).map(A.keyOf).filter(Boolean));', 'const keys = (raw && Array.isArray(raw.keys) ? raw.keys : []).map(A.keyOf).filter(Boolean);', 'read-without-the-uses')), left = await rides('rides-left', engWith('    used.clear(); usesSaid = false; if (useTimer) { timers.clear(useTimer); useTimer = null; }', '    usesSaid = false;', 'a-landed-use-still-owed'));
  ok(now === '1 true true 0 | 1 true true 1', 'two calls, a page that reads the list, then a grant: the grant\'s one write has the time of the second call, the beat is taken off, and the next call arms a new one', now);
  ok(red.startsWith('1 false false 0'), 'RED (the record read again without them): the time is gone from the list and from the file', red);
  ok(left === '1 true true 1 | 1 true true 1', 'RED (what has landed is still owed): the beat stays armed for a write nobody needs', left);
}

console.log('③ the beat: one write for all that waits, and none where nothing does');
{
  const beat = async (tag, E) => { const x = await usesWorld(tag, E); try { await x.use(); await x.use('conv-2'); const fired = x.fire(), one = `${fired} ${x.disk.writes} ${x.onFile() === at(2)} ${x.live().length}`; const again = x.fire(); return `${one} | ${again} ${x.disk.writes} | ${x.file().grants.length} ${x.says.length}`; } finally { x.end(); } };
  const now = await beat('beat'), red = await beat('beat-red', engWith("    db = { ...db, keys: withUses(db.keys) };\n    useBeat();\n", "    db = { ...db, keys: withUses(db.keys) };\n", 'no-beat'));
  ok(now === 'true 1 true 0 | false 1 | 2 0', 'the beat writes the list once, with its grants as they were, and arms no other', now);
  ok(red.startsWith('false 0 false 0'), 'RED (no beat): where nothing else writes the list, its file never hears of a use', red);
}

console.log('④ a disk that refuses: the call goes on, the time waits, and it is said once');
{
  const full = async (tag, E) => { const x = await usesWorld(tag, E); try { x.disk.refuses = true; const ran = await x.use(), tries0 = x.disk.tries; const beats = [x.fire(), x.fire(), x.fire()].map(String).join(), lines = x.says.filter((l) => /when the keys were last used could not be written \(ENOSPC\)/.test(l)).length, tries = x.disk.tries, shown = x.shown() === at(1); x.disk.refuses = false; x.fire();
    return `${ran} ${tries0} | ${beats} ${tries} ${lines} ${shown} | ${x.disk.writes} ${x.onFile() === at(1)} ${x.live().length} ${x.file().grants.length}`; } finally { x.end(); } };
  const now = await full('full'), gives = await full('full-red', engWith("      useBeat();\n      return false;\n", "      return false;\n", 'a-refused-beat-is-the-last')), each = await full('full-said', engWith('if (!usesSaid) { usesSaid = true; log(', 'if (true) { log(', 'said-at-every-beat'));
  ok(now === 'ran 0 | true,true,true 3 1 true | 1 true 0 2', 'the disk refuses the list: the call runs, three beats try and one line says it, the list goes on showing the time, and the next beat lands it', now);
  ok(gives === 'ran 0 | true,false,false 1 1 true | 0 false 0 2' && each === now.replace(' 3 1 ', ' 3 3 '), 'RED (a refused beat is the last): the file never has it; RED (said at every beat): a line for each', { gives, each });
}

console.log('⑤ the hub\'s stop writes what waits, by the wiring\'s own line');
{
  const line = (srcOf('src/server/mounts-plugins-wiring.js').match(/\nprocess\.once\('exit', \(\) => \{ try \{ automation\.stop\(\); \} catch \{ \} \}\);/) || [''])[0];
  const stop = async (tag, uses, { E = ENG, full = false } = {}) => { const x = await usesWorld(tag, E); try { for (let i = 0; i < uses; i++) await x.use(); x.disk.refuses = full; const heard = []; new Function('process', 'automation', line)({ once: (what, fn) => { if (what === 'exit') heard.push(fn); } }, x.e); const before = x.disk.writes; for (const fn of heard) fn(); return `${heard.length} ${before} ${x.disk.writes} ${x.onFile() === (uses ? at(uses) : null)}${full ? ` ${x.says.filter((l) => /could not be written as the hub stopped \(ENOSPC\)/.test(l)).length}` : ''}`; } finally { x.end(); } };
  const some = await stop('stop', 3), none = await stop('stop-none', 0), red = await stop('stop-red', 3, { E: engWith('stop: () => writeUses({ last: true })', 'stop: () => true', 'a-stop-that-writes-nothing') }), lost = await stop('stop-full', 3, { full: true });
  ok(line !== '' && some === '1 0 1 true', 'at the hub\'s end the three calls that waited are on the file, in one write', { line: line.trim(), some });
  ok(red === '1 0 0 false', 'RED (a stop that writes nothing): the three are gone with the hub', red);
  ok(none === '1 0 0 true' && lost === '1 0 0 false 1', 'where nothing waits, the stop writes nothing; and where the disk refuses that last write, the journal says so', { none, lost });
}

console.log('⑥ what an act rests on is on the file before the act, as it was');
{
  const once = async (tag, E) => { const x = await usesWorld(tag, E); try { x.e.grant(x.key, ['session:conv-9'], { mode: 'once' }); const w0 = x.disk.writes, ran = await x.use('conv-9'), g = (x.atAct[0] || { grants: [] }).grants.find((y) => y.mode === 'once'); return `${ran} ${x.disk.writes - w0} ${!!(g && g.spentAt)}`; } finally { x.end(); } };
  const spend = 'try { write({ keys: db.keys, grants: db.grants.map((g) => (g.id === verdict.grant.id ? { ...g, spentAt: t } : g)) }); held =', later = 'try { db = { ...db, grants: db.grants.map((g) => (g.id === verdict.grant.id ? { ...g, spentAt: t } : g)) }; held =';
  const now = await once('once'), red = await once('once-red', engWith(spend, later, 'spent-in-memory-alone'));
  ok(now === 'ran 1 true' && red === 'ran 0 false', 'a grant for one call is spent on the file when its act begins (RED: spent in memory alone, a hub that ends there has it whole)', { now, red });
  const refused = async () => { const x = await usesWorld('once-refused'); try { x.e.grant(x.key, ['session:conv-9'], { mode: 'once' }); x.disk.refuses = true; return `${await x.use('conv-9')} ${x.atAct.length}`; } finally { x.end(); } };
  const rf = await refused();
  ok(rf === 'failed 0', '…and where the disk refuses that, nothing runs', rf);
}
report();
