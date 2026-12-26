#!/usr/bin/env node
// test-automation-key-writes — FAST (in-process: the automation engine over a REAL vault engine and For-you store, scripts/automation-keys-world.mjs).
// THE LIST OF THE AUTOMATION KEYS ON THE STORE WRITER (row B-574d, 主开发 r17761). Every call of every key wrote data/automation-keys.json whole, flushed, on the hub's loop, for the one time
// a page shows as «last used», and its audit line beside it. Now the writer's thread writes both files: a use waits for nothing, a grant for one call is spent on the disk before anything runs, and
// a person's act is answered behind the landing: what did not land is not given, a no is never lost.
// The disk is the suite's: a write of the list is held till it is lifted, or refused, by its name, never by a clock. Every law here has its red beside it, by a changed copy of the one line it stands on.
// Run: node scripts/test-automation-key-writes.mjs
import { scratch, anchored as editAnchor } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld, onDisk, handed, until } from './automation-keys-world.mjs';
import { asked } from './lib/held-grants.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const R = (rel) => require(path.join(ROOT, rel));
const EF = 'src/server/automation-engine.js', KF = 'src/automation-keys.js', A = R(KF), ENG = R(EF), GS = R('src/server/grants-store.js'), SW = R('src/store-writer.js');
const { ok, report } = checker(), alive = setInterval(() => { }, 1000);   // (what the engine and its writer wait on holds no process open)
const M = mutantCopies('automation-key-writes', ROOT);
const TMP = scratch('automation-key-writes');
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const NOW = Date.UTC(2026, 9, 19, 22, 0), at = (n) => NOW + n * 1000, { mkWorld, disk, caller, PW } = keysWorld({ dir: TMP, now: NOW });   // `at(n)`: the time of a world's n-th use
const srcOf = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), engWith = (a, b, tag) => M.load(EF, editAnchor(srcOf(EF), a, b, EF), tag);
const RENAME = 'conversations.rename', STATUS = 'conversations.status', END = 'conversations.end', OPEN = 'conversations.open';
/** a fact waited for WITHOUT a turn of the loop: what the writer does next comes behind whatever the scene does then */
const inOneTurn = (fact, what) => { const cell = new Int32Array(new SharedArrayBuffer(4)); for (const t0 = Date.now(); !fact();) { if (Date.now() - t0 > 8000) throw new Error(`the harness waited 8 s for ${what}: it never came`); Atomics.wait(cell, 0, 0, 2); } };

/** one key two conversations may use, its engine on a disk the suite holds; `bound`: how long whoever waits for that disk waits; `rows`: the grants' own file is on that disk as well; `Next`: the engine of the start after it; `more`: what the engine is made with beside */
const world = async (tag, { E = ENG, key = true, bound, rows = false, Next = E, ...more } = {}) => {
  const D = disk(tag, bound ? { bound } : {}), dir = path.join(TMP, `w-${tag}`), F = path.join(dir, A.STORE_FILE), AU = path.join(dir, A.AUDIT_FILE), G = path.join(dir, 'grants.json'), hands = [], says = [], atAct = [], on = () => JSON.parse(fs.readFileSync(F, 'utf8'));
  const w = await mkWorld(`w-${tag}`, { E, log: (l) => says.push(String(l)), writer: handed(F, (o) => hands.push(o.urgent ? 'now' : `within ${o.debounceMs / 1000} s`), D.W), ...(rows ? { grants: GS.create({ dataDir: dir, writer: D.W }) } : {}), verbs: { [RENAME]: async (args) => { atAct.push(on()); return { ok: true, name: args.name }; } }, ...more }), e = w.engine;
  const id = key ? e.mint({ name: 'k', scopes: [RENAME, STATUS] }).key.id : null; if (id) e.grant(id, ['session:conv-1', 'session:conv-2']);
  if (id) await Promise.all([[D.W, [F, AU, G]], [SW.storeWriter(), [G]]].map(([W, files]) => W.whenDurable(files, { timeoutMs: 20000 })));   // (awaited: a new writer's thread takes its time to start, and the others go on meanwhile)
  const settle = () => { D.fails(false); D.lift(); D.S.failOn(A.AUDIT_FILE, false); D.S.unhold(A.AUDIT_FILE); for (const f of [F, AU, G]) onDisk(f, D.W); }; hands.length = 0;
  const shown = (k = id) => e.list().keys.find((x) => x.id === k) || null, onFile = (k = id) => on().keys.find((x) => x.id === k) || null, lines = () => { onDisk(AU, D.W); return fs.readFileSync(AU, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); };
  const use = async (by = 'conv-1', o = {}) => { w.tick(1000); const r = await e.use({ caller: caller({ conversationId: by, sessionKey: `claude:${by}`, name: by }), verb: RENAME, args: { name: 'x' }, want: id, ...o }); return r.ok === true ? 'ran' : r.code; };
  /** a page's request while the disk holds the list: was it answered before the disk had it → [early, the answer] */
  const heldAnswer = async (act) => { D.hang(); let r = null; const p = asked(act).then((x) => { r = x; }); await D.hangs(); onDisk(G); await new Promise((n) => setImmediate(n)); const early = r !== null; D.lift(); await p; onDisk(F, D.W); return [early, r]; };   // (landed also where nobody waited for it: the next hold is then the next write's)
  const refusedAnswer = async (act) => { D.fails(true); return asked(act); }, said = (r) => (r.status === 200 ? 'saved' : `${r.status} ${r.body.code} ${r.body.grantHalf}`);
  /** the card a call waits behind; `orCard`: what the call answers, or that it waits behind one (nobody presses it, and it stands for a minute) */
  const card = () => (w.userTodos.snapshot().open || []).find((i) => i.action && i.action.type === 'automation-ask') || null, orCard = async (p) => { let r = null; p.then((v) => { r = v; }); await until(() => r || card(), 'the call to answer, or its card'); return r || 'a card'; };
  return { D, w, e, id, F, AU, G, Next, hands, says, atAct, on, onFile, shown, lines, settle, use, heldAnswer, refusedAnswer, said, card, orCard };
};
const scene = (fn) => async (tag, o) => { const x = await world(tag, o); try { return await fn(x); } finally { x.D.S.unhold(A.AUDIT_FILE); x.D.S.failOn(A.AUDIT_FILE, false); x.D.end(); } };
/** the thread is lost right behind the bytes of the next write, and the write made again reaches the next thread; `refuse`: that one is refused */
const dies = async (x, send) => { x.D.S.dieAfter(A.STORE_FILE); x.D.S.holdSeq(A.STORE_FILE, [0, 'until']); const p = send(); await until(() => x.D.tried('hold') === 2, 'the write made again to reach the next thread'); return p; }, refuse = (x) => { x.D.S.failOn(A.STORE_FILE, true); x.D.lift(); };
/** the parts run beside each other (each scene has a disk of its own, and most of its time is a wait for that disk), and are told in their order */
const PARTS = [], part = (title, fn) => PARTS.push([title, fn]);

part('① a use writes nothing of its own, and every reader has its time at once', async (ok) => {
  const many = scene(async (x) => { const ran = []; for (let i = 0; i < 20; i++) ran.push(await x.use(i % 2 ? 'conv-1' : 'conv-2')); return `${ran.filter((r) => r === 'ran').length} ${[...new Set(x.hands)].join()} ${x.shown().lastUsedAt === at(20)}`; });
  const quiet = scene(async (x) => { await x.use(); return `${x.hands.join()} ${x.D.W.pending(x.F)} ${x.onFile().lastUsedAt}`; });   // (by what the writer was asked, no clock)
  const [now, red] = await Promise.all([many('many'), many('many-red', { E: engWith('    hand({ beat: true });\n', '    hand();\n', 'a-write-a-call') })]);
  ok(now === '20 within 300 s true' && await quiet('quiet') === 'within 300 s true null', 'twenty calls of a key: the list shows the time of the last one, and the writer may take five minutes to put it on the disk', now);
  ok(red === '20 now true', 'RED (a use like any act): each of them has the whole list written', red);
  const rides = scene(async (x) => { await x.use(); await x.use(); x.e.grant(x.id, ['session:conv-3']); const h = x.hands.join(); onDisk(x.F, x.D.W); const one = x.onFile().lastUsedAt === at(2) && x.on().grants.length === 3; await x.use(); return `${h} | ${one} | ${x.hands.slice(3).join()} ${x.shown().lastUsedAt === at(3)} ${x.onFile().lastUsedAt === at(2)}`; });
  const [rd, rdRed] = await Promise.all([rides('rides'), rides('rides-red', { E: engWith('rec = { ...rec, keys: rec.keys.map(used) }; db = {', 'db = {', 'a-time-in-one-copy') })]);
  ok(rd === 'within 300 s,within 300 s,now | true | within 300 s true true' && rdRed.endsWith('| within 300 s false true'), 'the next write of the list carries it, whichever comes, and the call after that waits anew (RED: a time that the document does not have is gone at the next look at the list)', { rd, rdRed });
  const stop = scene(async (x) => { for (let i = 0; i < 3; i++) await x.use(); const was = x.onFile().lastUsedAt; x.D.W.exitFlush(); return `${was} ${x.onFile().lastUsedAt === at(3)}`; });
  const [st, stRed] = await Promise.all([stop('stop'), stop('stop-red', { E: engWith('    hand({ beat: true });\n', '', 'a-use-the-writer-never-hears-of') })]);
  ok(st === 'null true' && stRed === 'null false', 'the hub\'s stop writes what waits, by the writer\'s own last pass (RED: a use it never heard of is gone with the hub)', { st, stRed });
  // the slow beat is for a time alone: a no that the disk refused is not put off by the next call
  const owed = scene(async (x) => { x.D.fails(true); x.e.edit(x.id, { scopes: [RENAME] }); await x.D.failed(); x.hands.length = 0; await x.use(); return x.hands.join(); });
  const [ow, owRed] = await Promise.all([owed('owed'), owed('owed-red', { E: engWith('debounceMs: beat && seq === landedSeq ? USE_BEAT_MS : 0', 'debounceMs: beat ? USE_BEAT_MS : 0', 'a-beat-over-an-act') })]);
  ok(ow === 'within 0 s' && owRed === 'within 300 s', 'where an act is owed to the disk, a use beside it does not put that off (RED: the disk hears of what was taken away five minutes later)', { ow, owRed });
});

part('② a grant for one call is spent on the disk before anything runs', async (ok) => {
  const once = (fn) => scene(async (x) => { x.e.grant(x.id, ['session:conv-9'], { mode: 'once' }); x.settle(); return fn(x, x.shown().grants.find((g) => g.mode === 'once').id); });
  const spent = once(async (x) => { x.D.hang(); const p = x.use('conv-9'); await x.D.hangs(); await new Promise((n) => setImmediate(n)); const early = x.atAct.length; x.D.lift(); const ran = await p; return `${early} ${ran} ${x.atAct[0].grants.some((g) => g.mode === 'once' && g.spentAt)}`; });
  const WAIT = 'const list = await notOnDisk(), why = list || await notOnDisk(grantsOf()?.file || FILE);', NO_WAIT = [WAIT, 'const list = null, why = null;'];
  const [sp, spRed] = await Promise.all([spent('once'), spent('once-red', { E: engWith(...NO_WAIT, 'spent-in-memory-alone') })]);
  ok(sp === '0 ran true' && spRed === '1 ran false', 'the call waits while the disk holds the list, and runs once the grant is spent there (RED: it runs at once, and a hub that ends then has the grant whole)', { sp, spRed });
  const refused = once(async (x) => { x.D.fails(true); const r = await x.use('conv-9'), ran = x.atAct.length; x.settle(); return `${r} ${ran} | ${await x.orCard(x.use('conv-9'))} ${x.atAct.length}`; });
  const [rf, rfRed] = await Promise.all([refused('once-refused'), refused('once-refused-red', { E: engWith(...NO_WAIT, 'spent-in-memory-refused') })]);
  ok(rf === 'failed 0 | ran 1' && rfRed.startsWith('ran 1 |'), 'a disk that refuses it: nothing runs, and the grant is there for the next call (RED: it runs under a grant the disk still has whole)', { rf, rfRed });
  const meanwhile = (act) => once(async (x, gid) => { x.D.hang(); const p = x.use('conv-9'); await x.D.hangs(); act(x, gid); x.D.lift(); return `${await p} ${x.atAct.length}`; });
  const took = (x, gid) => x.e.ungrant(gid), [mwRed, ...mw] = await Promise.all([meanwhile(took)('once-taken-red', { E: engWith('— nothing ran`) : againstNow();', '— nothing ran`) : null;', 'not-asked-again') }), meanwhile(took)('once-taken'), meanwhile((x) => x.e.revoke(x.id))('once-revoked'), meanwhile((x) => x.w.vault.lock('door'))('once-locked')]);
  ok(mw.join() === 'not_granted 0,key_revoked 0,vault_locked 0' && mwRed === 'ran 1', 'behind that wait everything is asked again: the grant taken back, the key revoked, the vault locked meanwhile, and nothing runs (RED: it runs under a grant that was taken back)', { mw, mwRed });
  const gone = once(async (x) => { const c = new AbortController(); x.D.hang(); const p = x.use('conv-9', { signal: c.signal }); await x.D.hangs(); c.abort(); x.D.lift(); const r = await p; x.settle(); return `${r} ${x.atAct.length} ${x.on().grants.some((g) => g.mode === 'once' && !g.spentAt)}`; });
  const [gn, gnRed] = await Promise.all([gone('once-gone'), gone('once-gone-red', { E: engWith('if (signal && signal.aborted) return named(', 'if (false) return named(', 'runs-for-nobody') })]);
  ok(gn === 'caller_gone 0 true' && gnRed === 'ran 1 false', 'whoever called went away during that wait (a stopped turn): nothing runs, and the grant is there again (RED: the act is done for nobody)', { gn, gnRed });
  // …and a vault that was locked and opened again in it: the lock ended what stood before it
  const relocked = once(async (x) => { x.D.hang(); const p = x.use('conv-9'); await x.D.hangs(); x.w.vault.lock('door'); await x.w.vault.unlock(PW, {}); x.D.lift(); return `${await p} ${x.atAct.length}`; });
  const [rl, rlRed] = await Promise.all([relocked('once-relocked'), relocked('once-relocked-red', { E: engWith("if (since !== locks || vaultState() !== 'unlocked') return named('vault_locked');", "if (vaultState() !== 'unlocked') return named('vault_locked');", 'open-again') })]);
  ok(rl === 'vault_locked 0' && rlRed === 'ran 1', 'the vault is locked in that wait and opened again: nothing runs (RED: the lock is not seen, and the call of before it runs)', { rl, rlRed });
  // what the grant reaches, and what the key may open, are those of the moment it runs
  const reach = async (tag, o) => { const saw = []; return once(async (x, gid) => { x.e.setReach(gid, 'instance', { base: x.shown().grants.find((g) => g.id === gid).stamp }); x.settle(); x.D.hang(); const p = x.use('conv-9'); await x.D.hangs(); const s = x.e.setReach(gid, 'opened'); x.D.lift(); return `${await p} ${s.ok} ${saw.join()}`; })(tag, { ...o, verbs: { [RENAME]: async (_a, ctx) => { saw.push(ctx.reach({ conversationId: 'conv-other' }).ok); return { ok: true }; } } }); };
  const [rc, rcRed] = await Promise.all([reach('once-reach'), reach('once-reach-red', { E: engWith('      verdict = v; return null;\n', '      return null;\n', 'the-reach-of-before') })]);
  ok(rc === 'ran true false' && rcRed === 'ran true true', 'the grant\'s reach is narrowed during that wait: the act reaches what it may reach now (RED: a conversation that was taken out of its reach)', { rc, rcRed });
  const opens = async (tag, o) => { const ran = [], [one, two] = ['a', 'b'].map((n) => { const d = path.join(TMP, `folders-${tag}`, n); fs.mkdirSync(d, { recursive: true }); return d; }), limits = (cwdRoots) => ({ cwdRoots, accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] });
    return scene(async (x) => { const k = x.e.mint({ name: 'opener', scopes: [OPEN], limits: limits([one, two]) }).key.id; x.e.grant(k, ['session:conv-9'], { mode: 'once' }); x.settle(); x.D.hang(); const p = x.use('conv-9', { want: k, verb: OPEN, args: { cwd: two } }); await x.D.hangs(); const s = x.e.edit(k, { limits: limits([one]) }, { base: x.shown(k).stamp }); x.D.lift(); return `${await p} ${ran.length} ${s.ok}`; })(tag, { ...o, verbs: { [OPEN]: async () => { ran.push(1); return { ok: true }; } } }); };
  const [op, opRed] = await Promise.all([opens('once-limits'), opens('once-limits-red', { E: engWith("if (!no && verb === 'conversations.open') {", 'if (false) {', 'the-limits-of-before') })]);
  ok(op === 'cwd_outside_roots 0 true' && opRed === 'ran 1 true', 'a folder is taken off the key\'s limits during that wait: nothing opens there (RED: a conversation opens in a folder the person had just removed)', { op, opRed });

  // a call that its card let go with «Always» waits for that very grant the same way
  const carded = (then, answer = 'always') => scene(async (x) => { const p = x.use('conv-9'); await until(x.card, 'the card'); return then(x, p, () => x.e.answer(x.card().action.askId, { answer })); });
  const ONCE_ALONE = ["if (held || asked === 'always') {", 'if (held) {'], pressed = carded(async (x, p, press) => { x.D.hang(); const says = asked(press); await x.D.hangs(); await new Promise((n) => setImmediate(n)); const early = x.atAct.length; x.D.lift(); return `${early} ${await p} ${x.atAct[0].grants.length} ${x.said(await says)}`; });
  const [pr, prRed] = await Promise.all([pressed('pressed'), pressed('pressed-red', { E: engWith(...ONCE_ALONE, 'always-at-once') })]);
  ok(pr === '0 ran 3 saved' && prRed === '1 ran 2 saved', '«Always» on a card: the call that waited for it runs once the grant is on the disk (RED: it runs at once, under a grant that no disk has)', { pr, prRed });
  const pressedOver = (file) => carded(async (x, p, press) => { x.D.S.failOn(file, true); const says = x.said(await asked(press)), ran = `${await p} ${x.atAct.length}`; x.D.S.failOn(file, false); x.settle(); return `${says} ${ran} ${x.shown().grants.length}`; }), list = pressedOver(A.STORE_FILE);
  const [li, liRed] = await Promise.all([list('pressed-list'), list('pressed-list-red', { E: engWith(...ONCE_ALONE, 'always-at-once-refused') })]);
  ok(li === '503 not_written given failed 0 2' && liRed === '503 not_written given ran 1 2', '…a disk that refuses it: the person hears that all is as it was before, and nothing ran (RED: the call ran)', { li, liRed });
  // …the grant's rows are a file of their own, and may be behind the list: here it waits out a refusal of before
  // (the one call: let go by its card with «Always» or with «Allow once», or made while the window's own grant for one call is on its way)
  const over = async (x, p, give) => { x.D.S.failOn('grants.json', true); x.e.grant(x.id, ['session:conv-7']); await until(() => (x.D.W.whyNotDurable(x.G) || {}).code === 'EIO', 'the rows to be refused'); const given = asked(give); await new Promise((n) => setImmediate(n)); const ran = p || x.use('conv-9'), says = x.said(await given), did = `${await ran} ${x.atAct.length}`; x.D.S.failOn('grants.json', false); x.settle(); return `${says} ${did} ${x.shown().grants.length}`; };
  const LIST_ALONE = engWith(WAIT, 'const list = await notOnDisk(), why = list;', 'the-list-alone'), roads = { always: carded(over), 'allow-once': carded(over, 'once'), 'given-once': scene((x) => over(x, null, () => x.e.grant(x.id, ['session:conv-9'], { mode: 'once' }))) };
  const [ro, roRed] = (await Promise.all([ENG, LIST_ALONE].map((E, i) => Promise.all(Object.entries(roads).map(([n, road]) => road(`rows-${n}${i ? '-red' : ''}`, { rows: true, E })))))).map((l) => [...new Set(l)].join('; '));
  ok(ro === '503 not_written given failed 0 2' && roRed === '503 not_written given ran 1 2', '…and where the disk refuses the grant\'s rows alone, the same, for «Always», for «Allow once» and for a grant for one call out of the window (RED: the list is waited for, and not whom it says the key is given to)', { ro, roRed });
});

part('③ what a person gives is given once it is on the disk', async (ok) => {
  const held = scene(async (x) => { const got = []; for (const act of [() => x.e.mint({ name: 'new', scopes: [RENAME] }), () => x.e.grant(x.id, ['session:conv-9']), () => x.e.edit(x.id, { scopes: [RENAME, STATUS, END] }, { base: x.shown().stamp })]) { const [early, r] = await x.heldAnswer(act); got.push(`${early} ${x.said(r)}`); } return got.join(', '); });
  const [hd, hdRed] = await Promise.all([held('held'), held('held-red', { E: engWith('if (GS.note(act)) asked.add(act);', 'void act;', 'nobody-waits') })]);
  ok(hd === 'false saved, false saved, false saved' && hdRed === 'true saved, true saved, true saved', 'a new key, a grant and a wider edit: none is answered while the disk holds the list (RED: each is «saved» before any disk has it)', { hd, hdRed });

  const refused = scene(async (x) => {
    const names = () => x.e.list().keys.map((k) => k.name).join('+'), inVault = () => x.w.vault.secretNames().filter((s) => /^apikey:/.test(s.name)).length;
    const m = await x.refusedAnswer(() => x.e.mint({ name: 'new', scopes: [RENAME] })), key = `${x.said(m)} ${m.body.error === GS.NOT_SAVED.given} ${names()} ${inVault()}`;
    x.settle();
    const g = await x.refusedAnswer(() => x.e.grant(x.id, ['session:conv-9'])), id9 = (g.body.added || [{}])[0].id, grant = `${x.said(g)} ${x.shown().grants.map((r) => r.subject.slice(8)).join('+')} ${GS.forDir(x.w.dir).rowsFor('automation-key-use', id9).length} ${await x.use('conv-9', { signal: AbortSignal.abort() })}`;
    x.settle();
    const w = await x.refusedAnswer(() => x.e.edit(x.id, { scopes: [RENAME, STATUS, END] }, { base: x.shown().stamp })), wide = `${x.said(w)} ${x.shown().scopes.length}`;
    x.settle(); const later = `${x.on().keys.length} ${x.on().grants.length} ${x.onFile().scopes.length} ${x.e.mint({ name: 'new', scopes: [RENAME] }).ok}`, undone = x.lines().filter((l) => l.verb === 'key.undone').map((l) => `${l.note} ${l.by} ${l.ok} ${l.code}`).join();
    return { key, grant, wide, later, undone };
  });
  const kept = (t) => editAnchor(editAnchor(t, "      if (lost.some((a) => a.gives && !a.back)) takeBack();\n", '', EF), 'held, and read\n    takeBack();\n', 'held, and read\n', EF);
  const KEPT = M.load(EF, kept(srcOf(EF)), 'nothing-taken-back'), [rf, rfRed] = await Promise.all([refused('refused'), refused('refused-red', { E: KEPT })]);
  ok(rf.key === '503 not_written given true k 1' && rf.grant === '503 not_written given conv-1+conv-2 0 caller_gone' && rf.wide === '503 not_written given 2' && rf.later === '1 2 2 true', 'the disk refuses them: each is told «not saved» in the words that exist, and is not there: no key and no value in the vault, no grant and no row of it, the verbs as they were; the name is free again', rf);
  ok(rf.undone === 'key.mint hub false not_landed,key.grant hub false not_landed,key.edit hub false not_landed', '…and the audit says of each that it was taken back, behind the line of the act', rf.undone);
  ok(rfRed.key.endsWith(' k+new 2') && rfRed.grant.includes('+conv-9 1 ran') && rfRed.wide.endsWith(' 3') && rfRed.undone === '', 'RED (nothing is taken back): the person hears «not saved» of a key, a grant and a verb that work', rfRed);

  // a record that this release cannot read stands in the list: what is given beside it is taken back all the same, and it stays
  const odd = async (tag, o) => { const dir = path.join(TMP, `w-${tag}`); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, A.STORE_FILE), JSON.stringify({ keys: [null, { id: 'of-a-later-one' }], grants: [], opened: [] }), { mode: 0o600 });
    return scene(async (x) => { let r = null; x.D.fails(true); asked(() => x.e.mint({ name: 'new', scopes: [RENAME] })).then((v) => { r = v; }); await until(() => (x.D.W.whyNotDurable(x.F) || {}).code === 'EIO', 'the list to be refused'); for (let i = 0; i < 3; i++) await new Promise((n) => setImmediate(n)); const told = r ? x.said(r) : 'no answer', left = x.e.list().keys.length; x.settle(); return `${told} ${left} ${JSON.stringify(x.on().keys.map((k) => (k ? k.id : k)))}`; })(tag, { key: false, ...o }); };
  const [od, odRed] = await Promise.all([odd('odd'), odd('odd-red', { E: engWith('if (!A.keyOf(k)) { keys.push(k); continue; }', '', 'every-record-a-key') })]);
  ok(od === '503 not_written given 0 [null,"of-a-later-one"]' && odRed.startsWith('no answer 1 '), 'beside a record that this version cannot read, a new key that the disk refuses is taken back like any other, and that record stays as it is (RED: the key works, and whoever made it hears nothing)', { od, odRed });
  // an act that is there in memory and on no disk yet is not «there already» for whoever asks again
  const twice = scene(async (x) => { x.D.hang(); x.e.grant(x.id, ['session:conv-9']); await x.D.hangs(); onDisk(x.G); let r = null; const p = asked(() => x.e.grant(x.id, ['session:conv-9'])).then((v) => { r = v; }); await new Promise((n) => setTimeout(n, 20)); onDisk(x.G); await new Promise((n) => setImmediate(n)); const early = r !== null; x.D.lift(); await p; return `${early} ${x.said(r)} ${r.body.already}`; });
  const [tw, twRed] = await Promise.all([twice('twice'), twice('twice-red', { E: engWith('if (there) { stillOut(there); rows.push(', 'if (there) { rows.push(', 'there-already') })]);
  ok(tw === 'false saved true' && twRed === 'true saved true', 'a grant asked twice while the first is on its way: the second answer waits as well (RED: it is «there already», on no disk)', { tw, twRed });

  // the thread is lost right after the bytes landed, and the next try is refused: the disk has what nobody was given, and is told otherwise by itself
  const doubt = scene(async (x) => { let r = null; const p = dies(x, () => asked(() => x.e.mint({ name: 'new', scopes: [RENAME] }))).then((v) => { r = v; }); await until(() => x.D.tried('hold') === 2, 'the write made again'); const had = x.on().keys.length; refuse(x); await p; const listed = x.e.list().keys.length; x.settle(); return `${x.said(r)} ${had} ${listed} ${x.on().keys.length}`; });
  const [db, dbRed] = await Promise.all([doubt('doubt'), doubt('doubt-red', { E: KEPT })]);
  ok(db === '503 not_written given 2 1 1' && dbRed === '503 not_written given 2 2 2', 'a thread lost behind its write: the key is told «not saved», is not there, and leaves the file with the next write (RED, nothing taken back: it stays there, and works)', { db, dbRed });
});

part('③ an act asked again, and one whose two files part ways', async (ok) => {
  // a page that still holds the stamp of before its first press, or a second one that read the same: what stands is what it asks for. That is no «changed elsewhere», and nobody hears «saved» of it before a disk has it
  const STANDS_FIRST = ['if (A.keyStamp(next) !== A.keyStamp(k)) { const no = overWhatStands(', 'if (true) { const no = overWhatStands('], REACH_FIRST = ['if (A.grantStamp(next) !== A.grantStamp(g)) { const no = overWhatStands(', 'if (true) { const no = overWhatStands('], short = (r, x) => (r.status === 200 && r.body.ok === false ? r.body.code : x.said(r).replace('503 not_written ', '').split(' ')[0]);
  const pressed = scene(async (x) => { const base = x.shown().stamp, save = async () => short(await asked(() => x.e.edit(x.id, { scopes: [RENAME] }, { base })), x); x.D.fails(true); const one = await save(), two = await save(); x.settle(); return `${one}, ${two}, ${await save()} ${x.onFile().scopes.length}`; });
  const reached = scene(async (x) => { const gid = x.shown().grants[0].id, g = () => x.shown().grants.find((r) => r.id === gid), to = async (r, base) => short(await asked(() => x.e.setReach(gid, r, { base })), x); if (await to('instance', g().stamp) !== 'saved') throw new Error('the harness: the wide reach'); const base = g().stamp; x.D.S.failOn('grants.json', true); const one = await to('opened', base), two = await to('opened', base); x.D.S.failOn('grants.json', false); x.settle(); return `${one}, ${two}, ${await to('opened', base)} ${g().reach}`; });
  const [ps, psRed, rh, rhRed] = await Promise.all([pressed('pressed-again'), pressed('pressed-again-red', { E: engWith(...STANDS_FIRST, 'the-stamp-before-the-outcome') }), reached('reached-again', { rows: true }), reached('reached-again-red', { rows: true, E: engWith(...REACH_FIRST, 'the-stamp-before-the-reach') })]);
  ok(ps === 'taken, taken, saved 1' && psRed === 'taken, list_changed, list_changed 1', 'a verb taken off on a disk that refuses it, saved again with the stamp of before: the person hears the same, and «saved» once the disk has it (RED: «changed elsewhere», of a change that is the person\'s own)', { ps, psRed });
  ok(rh === 'taken, taken, saved opened' && rhRed === 'taken, list_changed, list_changed opened', '…and a grant\'s reach the same', { rh, rhRed });
  // the start's ticks ask how a conversation stands with a key: a yes that is on no disk yet is heard of by whoever waits for the landing (row B-604a)
  const asks = scene(async (x) => { x.D.hang(); x.e.grant(x.id, ['session:conv-9']); await x.D.hangs(); onDisk(x.G); const q = GS.forDir(x.w.dir).answering(() => x.e.keyStands(x.id, ['conv-9'])); let got = null; const p = q.landed().then((r) => { got = r; }); await new Promise((n) => setImmediate(n)); const early = got !== null; refuse(x); await p; return `${q.value[0].given} ${early} ${got.ok} ${x.e.keyStands(x.id, ['conv-9'])[0].given}`; });
  const [as, asRed] = await Promise.all([asks('asks'), asks('asks-red', { E: engWith('if (cids.some((c) => g.subject === `session:${c}`)) stillOut(g);', ';', 'a-yes-in-memory') })]);
  ok(as === 'true false false false' && /^true true true /.test(asRed), 'a key given a moment ago, on a disk that then refuses it: whoever asks behind the landing hears that it did not get there (RED: at once, and that it did)', { as, asRed });
  // the thread is lost right behind the bytes, and the write made again lands: it was saved, and nothing was ever taken back
  const lands = scene(async (x) => { let r = null; const p = dies(x, () => asked(() => x.e.mint({ name: 'new', scopes: [RENAME] }))).then((v) => { r = v; }); await until(() => x.D.tried('hold') === 2, 'the write made again'); const between = x.e.list().keys.length; x.D.lift(); await p; x.settle(); return `${between} ${x.said(r)} ${x.e.list().keys.length} ${x.on().keys.length} ${x.lines().filter((l) => l.verb === 'key.undone').length}`; });
  const [ld, ldRed] = await Promise.all([lands('lands'), lands('lands-red', { E: engWith("if (err && err.code === 'EDROPPED') return;", '', 'a-lost-thread-is-a-no') })]);
  ok(ld === '2 saved 2 2 0' && ldRed.startsWith('1 503 not_written given 1 1 '), 'a thread lost behind its write, and the same write made again lands: the key is saved, and was there all along (RED: it is taken back, and the person hears «not saved»)', { ld, ldRed });
  // whom a grant is given to is a file of its own: refused there alone, the grant is taken back all the same, and the audit says so, once whichever of the two files it was
  const undone = (files) => scene(async (x) => { for (const f of files) x.D.S.failOn(f, true); const said = x.said(await asked(() => x.e.grant(x.id, ['session:conv-9']))); for (const f of files) x.D.S.failOn(f, false); x.settle(); return `${said} ${x.shown().grants.length} ${x.lines().filter((l) => l.verb === 'key.undone').map((l) => `${l.note}→${l.subject.slice(8)}`).join() || 'no line'}`; });
  const [un, un2, unRed] = await Promise.all([undone(['grants.json'])('undone-rows', { rows: true }), undone(['grants.json', A.STORE_FILE])('undone-both', { rows: true }), undone(['grants.json'])('undone-rows-red', { rows: true, E: engWith("if (c.why === 'not-landed') rowsUndone(st, c); ", '', 'taken-back-unsaid') })]);
  ok(un === '503 not_written given 2 key.grant→conv-9' && un2 === un && unRed === '503 not_written given 2 no line', 'a grant whose rows the disk refuses, alone or with the list: it is taken back, and the audit says so behind the line that says it was given, once (RED: the audit says that it was given, and nothing else)', { un, un2, unRed });
  // …and what is taken back of a grant that stands has the name of its own act. What is given: a Task Group's members (it was «this group only»), one who was left out, a wider reach
  const GR = 'group:g-1', actOf = (does) => scene(async (x) => { x.e.grant(x.id, [GR], { only: [GR], except: [{ kind: 'conversation', key: 'conv-7' }] }); x.settle(); const g = () => x.shown().grants.find((y) => y.subject === GR), n = x.lines().length, base = g().stamp; x.D.S.failOn('grants.json', true); const said = x.said(await asked(() => does(x.e, g().id, base))); x.D.S.failOn('grants.json', false); x.settle(); return `${said} ${x.lines().slice(n).map((l) => `${l.verb}${l.verb === 'key.undone' ? `(${l.note})` : ''}`).join()} ${g().stamp === base}`; });
  const wider = (e, id, base) => e.setOnly(id, false, { base }), letIn = (e, id) => e.setExcept(id, { except: [], removeExcept: ['conversation:conv-7'] }), farther = (e, id, base) => e.setReach(id, 'instance', { base });
  const [uo, ue, ur, uoRed] = await Promise.all([actOf(wider)('undone-only', { rows: true }), actOf(letIn)('undone-except', { rows: true }), actOf(farther)('undone-reach', { rows: true }), actOf(wider)('undone-only-red', { rows: true, E: engWith("use ? 'key.only' : 'key.reach'", "use ? 'key.except' : 'key.reach'", 'one-name-for-two-acts') })]);
  ok([uo, ue, ur].join() === ['key.only', 'key.except', 'key.reach'].map((v) => `503 not_written given ${v},key.undone(${v}) true`).join() && uoRed === '503 not_written given key.only,key.undone(key.except) true', '…«this group only» taken off, one who was left out let in, a wider reach: the line of what was taken back names the act it takes back (RED: an exception, which nobody touched)', { uo, ue, ur, uoRed });
  // a revoke is on the disk with the vault's: that the rows of its grants are not off it yet is no answer to it (a key that is revoked lets nobody in)
  const rowsLater = scene(async (x) => { x.D.S.failOn('grants.json', true); const r = x.said(await asked(() => x.e.revoke(x.id))), ran = await x.use(); x.D.S.failOn('grants.json', false); x.settle(); return `${r} ${ran} ${x.shown().grants.length}`; });
  const [rw, rwRed] = await Promise.all([rowsLater('rows-later', { rows: true }), rowsLater('rows-later-red', { rows: true, E: engWith('{ const w = GS.unasked(() => dropRows(goneGrants, by));', '{ const w = dropRows(goneGrants, by);', 'asked-for-its-rows') })]);
  ok(rw === 'saved key_revoked 0' && rwRed.startsWith('503 not_written taken key_revoked'), 'a revoke while the disk refuses the grants\' rows alone: the person hears that it is done, and it is (RED: «not on the disk yet», of a key that no start would let in)', { rw, rwRed });
});

part('③ two saves of one key, the second while the first is on its way', async (ok) => {
  // each hears of its own. `ends`: what becomes of the two writes
  const saves = (first, second, ends) => scene(async (x) => { const save = (scopes) => asked(() => x.e.edit(x.id, { scopes }, { base: x.shown().stamp })), got = await ends(x, () => save(first), () => save(second), first), now = x.shown().scopes.length, file = x.onFile().scopes.length; x.settle(); return `${got.map((r) => x.said(r).replace('503 not_written ', '')).join()} | ${now} ${file} | ${x.onFile().scopes.length}`; });
  // …the first lands, the second is refused (the first one's bytes are waited for in one turn of the loop: the second write is posted behind that)
  const refusedBehind = async (x, one, two, first) => { x.D.hang(); const p = one(); await x.D.hangs(); const q = two(); x.D.lift(); inOneTurn(() => x.onFile().scopes.length === first.length, 'the first save to land'); x.D.S.failOn(A.STORE_FILE, true); return Promise.all([p, q]); };
  const AGAINST = ["gives: !was || A.keyGives(was, next).length > 0 || A.keyGives(k, next).length > 0, takes: A.keyGives(next, k).length > 0 || (!!was && A.keyGives(next, was).length > 0) }", 'gives: !was || A.keyGives(was, next).length > 0, takes: !!was && A.keyGives(next, was).length > 0 }', 'against-the-disk-alone'], ALONE = engWith(...AGAINST);
  const back = saves([RENAME], [RENAME, STATUS], refusedBehind), [bk, bkRed] = await Promise.all([back('back'), back('back-red', { E: ALONE })]);
  ok(bk === 'saved,given | 1 1 | 1' && bkRed === 'saved,saved | 1 1 | 1', 'a verb is taken off, and put on again before the disk has the first: the second is refused, and the person hears «not saved» of a verb that is not there (RED: «saved»)', { bk, bkRed });
  const off = saves([RENAME, STATUS, END], [RENAME, STATUS], refusedBehind), [of, ofRed] = await Promise.all([off('off'), off('off-red', { E: ALONE })]);
  ok(of === 'saved,taken | 2 3 | 2' && ofRed === 'saved,saved | 2 3 | 2', '…the other way round: a verb put on, and taken off again: it is off, and the person hears that the disk does not have that yet (RED: «saved», and a start now has the verb)', { of, ofRed });
  // …the disk takes neither, one behind the other or both in one write: what the person was told is off stays off
  const NO_CUTS = ['const less = [on, ...cuts.filter((c) => c.key.id === k.id).map((c) => c.key)].reduce(A.narrowerKey, k);', 'const less = A.narrowerKey(k, on);'], neither = [async (x, one, two) => { x.D.fails(true); return [await one(), await two()]; }, async (x, one, two) => { x.D.fails(true); return Promise.all([one(), two()]); }].map((ends) => saves([RENAME], [RENAME, STATUS], ends));
  const off0 = engWith(...NO_CUTS, 'taken-off-forgotten'), [ne, neRed] = (await Promise.all([neither[0]('neither'), neither[1]('neither-at-once'), neither[0]('neither-red', { E: off0 }), neither[1]('neither-at-once-red', { E: off0 })])).reduce((two, got, i) => (two[i >> 1].push(got), two), [[], []]).map((got) => got.join('; '));
  ok(ne === 'taken,given | 1 2 | 1; taken,given | 1 2 | 1' && neRed === 'taken,given | 2 2 | 2; taken,given | 2 2 | 2', 'a verb is taken off and put on again on a disk that takes neither: the person heard «done here» of the one and «not saved» of the other, and it is off (RED: the key has the verb)', { ne, neRed });
  // …and once the disk has it back, a later save that is refused takes nothing of it away
  const thrice = scene(async (x) => { const save = (scopes) => asked(() => x.e.edit(x.id, { scopes }, { base: x.shown().stamp })), got = []; x.D.fails(true); got.push(await save([RENAME])); x.D.fails(false); got.push(await save([RENAME, STATUS])); x.D.fails(true); got.push(await save([RENAME, STATUS, END])); return `${got.map((r) => x.said(r).replace('503 not_written ', '')).join()} | ${x.shown().scopes.length}`; });
  const [th, thRed] = await Promise.all([thrice('thrice'), thrice('thrice-red', { E: engWith(' cuts = cuts.filter((c) => c.seq > landedSeq);', '', 'taken-off-for-good') })]);
  ok(th === 'taken,saved,given | 2' && thRed === 'taken,saved,given | 1', 'a verb put on again, and saved: a third save that the disk refuses leaves it there (RED: the verb goes, although its save was answered «saved»)', { th, thRed });
  // …a save made while an older one of ANOTHER key has waited its time out: what it gave is taken back with that one, what it took away lands
  const older = scene(async (x) => { const W = x.D.W, real = W.durable; let n = 0; W.durable = (f, o = {}) => real(f, f === x.F && n++ === 0 ? { ...o, timeoutMs: 80 } : o); x.D.hang(); const a = asked(() => x.e.mint({ name: 'new', scopes: [RENAME] })), b = asked(() => x.e.edit(x.id, { scopes: [RENAME, END] }, { base: x.shown().stamp })), one = x.said(await a); await x.D.hangs(); x.D.lift(); const two = x.said(await b); x.settle(); return `${one}, ${two} ${x.shown().scopes.length} ${x.onFile().scopes.length}`; });
  const [ol, olRed] = await Promise.all([older('older'), older('older-red', { E: engWith('takes = lost.some((a) => a.takes && (!ok || a.back));', 'takes = !ok && lost.some((a) => a.takes);', 'half-in-silence') })]);
  ok(ol === '503 not_written given, 503 not_written both 1 1' && olRed === '503 not_written given, 503 not_written given 1 1', 'one verb off and another on, while an older save waits its time out: the new verb goes with that one, and the person hears that only the half that takes away holds (RED: «it is as it was before», of a key that lost a verb)', { ol, olRed });
  // …the storage keeps the first past the time whoever saves waits for it: it may land yet, so nothing stands that it would not have
  const pastBound = async (x, one, two) => { x.D.hang(); const p = one(); await x.D.hangs(); const q = two(), got = await Promise.all([p, q]); return got; };
  const late = saves([RENAME], [RENAME, STATUS], pastBound), [lt, ltRed] = await Promise.all([late('late', { bound: 250 }), late('late-red', { bound: 250, E: engWith(...NO_CUTS, 'the-one-on-its-way-forgotten') })]);
  ok(lt === 'taken,given | 1 2 | 1' && ltRed === 'taken,given | 2 2 | 2', 'the disk answers neither in time: both are told so, and the verb that the write on its way does not have is not there (RED: it is, although the person was told that it was not saved)', { lt, ltRed });
  // …it lands after that, and what was taken back is asked for once more, in vain: no word of the person's makes it stand
  const landsLate = async (x, one, two, first) => { x.D.hang(); const a = await one(); x.D.lift(); inOneTurn(() => x.onFile().scopes.length === first.length, 'the first save to land'); x.D.S.failOn(A.STORE_FILE, true); return [a, await two()]; };
  const vain = saves([RENAME, STATUS, END], [RENAME, STATUS, END], landsLate), [va, vaRed] = await Promise.all([vain('vain', { bound: 250 }), vain('vain-red', { bound: 250, E: engWith(' for (const key of fewer) cuts.push({ seq, key });', '', 'taken-back-forgotten') })]);
  ok(va === 'given,given | 2 3 | 2' && vaRed === 'given,given | 3 3 | 3', 'a verb is told «not saved», its write lands late, and a second try is refused: the verb is not there, and leaves the file with the next write (RED: it works, told «not saved» twice)', { va, vaRed });
  // …the thread is lost behind the first one's bytes, and what is written then is refused
  const lostBehind = async (x, one, two) => { const p = dies(x, one); await until(() => x.D.tried('hold') === 2, 'the write made again'); const q = two(); refuse(x); return Promise.all([p, q]); };
  const lost = saves([RENAME], [RENAME, STATUS], lostBehind), [ls0, ls0Red] = await Promise.all([lost('lost'), lost('lost-red', { E: engWith(...NO_CUTS, 'no-doubt') })]);
  ok(ls0 === 'taken,given | 1 1 | 1' && ls0Red === 'taken,given | 2 1 | 2', 'a write that may have landed, for its thread was lost behind it: what it would not have is not there either (RED: the verb works, told «not saved», and a start now does not have it)', { ls0, ls0Red });
});

part('④ what a person takes away stays taken away', async (ok) => {
  const less = scene(async (x) => { const n = await x.refusedAnswer(() => x.e.edit(x.id, { scopes: [RENAME] })), narrow = `${x.said(n)} ${n.body.error === GS.NOT_SAVED.taken} ${x.shown().scopes.length}`; x.settle(); const landed = x.onFile().scopes.length;
    const b = await x.refusedAnswer(() => x.e.edit(x.id, { scopes: [STATUS] }, { base: x.shown().stamp })), both = `${x.said(b)} ${x.shown().scopes.length}`; x.settle(); return `${narrow} ${landed} | ${both} ${x.onFile().scopes.length}`; });
  const [ls, lsRed] = await Promise.all([less('less'), less('less-red', { E: engWith('const less = [on, ...cuts.filter((c) => c.key.id === k.id).map((c) => c.key)].reduce(A.narrowerKey, k); if', 'const less = { ...k, scopes: on.scopes, limits: on.limits }; if', 'as-it-was') })]);
  ok(ls === '503 not_written taken true 1 1 | 503 not_written both 0 0', 'a verb taken off a key on a disk that refuses it: off at once, told so, and on the file as soon as the disk takes it; one put on in the same Save is not given', ls);
  ok(lsRed.startsWith('503 not_written taken true 2 2 |'), 'RED (the key put back as the disk has it): the verb is back, and the person was told that it is off', lsRed);

  // a revoke waits for the vault alone: the value has left it, so a start over the old list revokes the key by itself, and knows whose act it was
  const revoked = (Next = ENG) => scene(async (x) => { x.D.hang(); const said = x.said(await asked(() => x.e.revoke(x.id))), was = x.onFile().revokedAt, notices = [], revokes = () => x.lines().filter((l) => l.verb === 'key.revoke').map((l) => l.by); onDisk(x.AU, x.D.W);
    const next = Next.create({ dataDir: x.w.dir, vault: x.w.vault, userTodos: x.w.userTodos, now: x.w.now, log() { }, attention: { keysRevoked: (o) => notices.push(...o.names) }, verbs: {} }); await until(() => revokes().length === 2, 'the start to say whose act it was');
    const k = next.list().keys[0]; return `${said} ${was} | ${k.revokedAt != null} ${k.grants.length} ${revokes().join()} ${notices.join() || 'no notice'}`; });
  const [rv, rvRed] = await Promise.all([revoked()('revoked'), revoked(engWith("ids.has(j.key) && !['vault', 'unknown'].includes(j.by))", 'ids.has(j.key) && j.note === TAKE_NOTE)', 'takes-of-a-hold-alone'))('revoked-red')]);
  ok(rv === 'saved null | true 0 user,user no notice', 'a revoke is answered once the value has left the vault, also while the disk holds the list; a start over the list as it was revokes the key, says that it was that person\'s act, and warns nobody of a lost value', rv);
  ok(rvRed === 'saved null | true 0 user,vault k', 'RED (only a revoke taken while the list could not be read counts as a person\'s): the start warns of a value that was lost, and asks for a new key', rvRed);
  const vaultWith = (E, over) => ({ create: (o) => E.create({ ...o, vault: Object.create(o.vault, Object.fromEntries(Object.entries(over).map(([k, value]) => [k, { value }]))) }) }), stuck = vaultWith(ENG, { secretDrop: () => ({ ok: false, code: 'EIO' }) });
  const kept = scene(async (x) => { const r = await x.refusedAnswer(() => x.e.revoke(x.id)), now = x.shown().revokedAt != null; x.settle(); return `${x.said(r)} ${now} ${x.onFile().revokedAt != null}`; });
  const kp = await kept('kept', { E: stuck }); ok(kp === '503 not_written taken true true', 'where the value could not leave the vault either, the person hears that the revoke is on no disk yet; it stands, and lands by itself', kp);
  const again = scene(async (x) => { const one = x.said(await x.refusedAnswer(() => x.e.revoke(x.id))), two = x.said(await asked(() => x.e.revoke(x.id))); x.settle(); return `${one}, ${two}, ${x.said(await asked(() => x.e.revoke(x.id)))}`; });
  const STUCK = { secretDrop: () => ({ ok: false, code: 'EIO' }) }, [ag, agRed] = await Promise.all([again('again', { E: stuck }), again('again-red', { E: vaultWith(engWith("if (!(filed('keys', k.id) || {}).revokedAt && !letGo(k.id)) heard({ takes: true }); return", 'return', 'revoked-already'), STUCK) })]);
  ok(ag === '503 not_written taken, 503 not_written taken, saved' && agRed === '503 not_written taken, saved, saved', '…and so does whoever revokes it once more meanwhile (RED: «revoked already», of a key that a start now has whole)', { ag, agRed });
  // a vault whose own file is not read says «not there» of every name: its word is no proof that the value is gone
  const UNREAD = { secretDrop: () => ({ ok: true, already: true }), recordInHand: () => false }, blind = scene(async (x) => x.said(await x.refusedAnswer(() => x.e.revoke(x.id))));
  const [bl, blRed] = await Promise.all([blind('blind', { E: vaultWith(ENG, UNREAD) }), blind('blind-red', { E: vaultWith(engWith('return !!d && d.ok === true && recordInHand();', 'return !!d && d.ok === true;', 'the-word-of-an-unread-vault'), UNREAD) })]);
  ok(bl === '503 not_written taken' && blRed === 'saved', 'a vault that has not been read cannot say that a value is gone: the revoke waits for the list (RED: «saved», and nothing on any disk says so)', { bl, blRed });
});

part('⑤ a value in the vault that no row of the list names', async (ok) => {
  // a key's value is on the disk as it is made, its row a moment later: a hub killed between the two leaves the value alone, which nobody was ever shown. `list`: what stands at that start (null: no file)
  const ORPHAN = A.entryOf('ak-0000000000ff'), start = (list) => scene(async (x) => { x.w.vault.secretPut(ORPHAN, 'v'); x.settle(); if (list) fs.writeFileSync(x.F, JSON.stringify(list(x.on())), { mode: 0o600 }); else fs.rmSync(x.F); const said = []; const Next = x.Next, next = Next.create({ dataDir: x.w.dir, vault: x.w.vault, userTodos: x.w.userTodos, now: x.w.now, log: (l) => said.push(String(l)), verbs: {} }); next.list(); const names = x.w.vault.secretNames().map((s) => s.name).filter((n) => /^apikey:/.test(n)); next.stop(); return `${names.includes(ORPHAN)} ${names.includes(A.entryOf(x.id))} ${said.filter((l) => /that no key of automation-keys\.json names w(?:as|ere) dropped/.test(l)).length} ${said.filter((l) => /could not be dropped \(EIO\)/.test(l)).length}`; });
  const at0 = (E, tag, list) => start(list)(tag, { Next: E }), asIs = (l) => l, NEVER = engWith('    dropUnnamed(entries);\n', '', 'an-unnamed-value-stays'), ANY = engWith('? rec.keys : [];\n    if (!rows.length || !rows.every((k) => isObj(k) && A.KEY_ID_RE.test(k.id) && Number.isFinite(k.createdAt))) return;', '? rec.keys.filter(isObj) : [];\n    if (!rows.length) return;', 'whatever-the-rows-say');
  const odd = (l) => ({ ...l, keys: [...l.keys, null] }), cut = (l) => ({ ...l, keys: [...l.keys, { ...l.keys[0], id: 'ak-0000' }] }), later = (l) => ({ ...l, keys: [...l.keys, { id: 'ak-0000000000ff', shape: 'of a later release' }] });
  const kept = { create: (o) => ENG.create({ ...o, vault: Object.create(o.vault, { secretDrop: { value: () => ({ ok: false, code: 'EIO' }) } }) }) };
  const [or, orRed, oddOne, oddRed, cutOne, cutRed, lateOne, none, refused] = await Promise.all([at0(ENG, 'orphan', asIs), at0(NEVER, 'orphan-red', asIs), at0(ENG, 'orphan-odd', odd), at0(ANY, 'orphan-odd-red', odd), at0(ENG, 'orphan-cut', cut), at0(ANY, 'orphan-cut-red', cut), at0(ENG, 'orphan-later', later), at0(ENG, 'orphan-none', null), at0(kept, 'orphan-kept', asIs)]);
  ok(or === 'false true 1 0' && orRed === 'true true 0 0' && refused === 'true true 0 1', 'the next start drops it and says so, also where the vault refuses that, and the key that has a row keeps its own (RED: it lies there, in no window)', { or, orRed, refused });
  ok([oddOne, cutOne, lateOne, none].every((r) => r === 'true true 0 0') && oddRed.startsWith('false ') && cutRed.startsWith('false '), '…not where a row of the list does not say whose it is, or not whole, nor one that this release cannot read but names it, nor where there is no list at all (RED: a value goes whose row could not be read)', { oddOne, oddRed, cutOne, cutRed, lateOne, none });
  // what is dropped is gone for good: a list that was torn starts empty, and the next key is then the only one it names. The values of the earlier ones wait for the file that a person mends. (Its own clock, the vault's)
  const torn = scene(async (x) => {
    const was = x.on(), start1 = (E) => E.create({ dataDir: x.w.dir, vault: x.w.vault, userTodos: x.w.userTodos, now: () => Date.now(), log: () => { }, verbs: {} }), inVault = (id) => x.w.vault.secretNames().some((s) => s.name === A.entryOf(id));
    fs.writeFileSync(x.F, '{"v":1,"keys":['); const one = start1(ENG); one.list(); await until(() => !one._keysHold.held(), 'the torn list to be kept aside'); const mine = one.mint({ name: 'mine', scopes: [RENAME] }).key; onDisk(x.F); one.stop();
    await until(() => Date.now() > mine.createdAt, 'the next millisecond'); x.w.vault.secretPut(ORPHAN, 'v');   // (…and the hub was killed as it made one more)
    const two = start1(x.Next), names = two.list().keys.map((k) => k.name).join(), left = [x.id, mine.id, 'ak-0000000000ff'].map(inVault).join(); two.stop();
    fs.writeFileSync(x.F, JSON.stringify({ ...was, keys: [...was.keys, ...x.on().keys] }), { mode: 0o600 }); const three = start1(ENG), back = three.list().keys.map((k) => `${k.name} ${k.revokedAt === null}`).join(); three.stop();
    return `${names} | ${left} | ${back}`;
  });
  const [to, toRed] = await Promise.all([torn('torn'), torn('torn-red', { Next: engWith(' || !(at > newest)) continue;', ') continue;', 'whatever-its-age') })]);
  ok(to === 'mine | true,true,false | k true,mine true' && toRed === 'mine | false,true,false | k false,mine true', 'a list that was torn, one new key and a start: the values of the earlier keys stay, and with the list mended those keys work again; the one of a hub killed since is dropped (RED: every value that the new list does not name is gone, and the mended list has a key without one)', { to, toRed });
});

part('⑤ a list that was not there at the start, and is now', async (ok) => {
  const theirs = await scene(async (x) => x.on())('theirs');
  const came = scene(async (x) => { fs.writeFileSync(x.F, JSON.stringify(theirs), { mode: 0o600 }); const r = await asked(() => x.e.mint({ name: 'mine', scopes: [RENAME] })), same = x.on().keys.map((k) => k.name).join('+'); const lifted = x.e._keysHold.held() ? await x.e._keysHold.again() : null; const l = x.e.list().keys.map((k) => k.name).join('+'), again = await asked(() => x.e.mint({ name: 'mine', scopes: [RENAME] })); x.settle(); return `${x.said(r)} ${same} | ${lifted} ${l} | ${x.said(again)} ${x.on().keys.map((k) => k.name).join('+')}`; });
  const [cm, cmRed] = await Promise.all([came('came', { key: false }), came('came-red', { key: false, E: engWith('debounceMs: beat && seq === landedSeq ? USE_BEAT_MS : 0, ...keysHold.firstLanding(),', 'debounceMs: beat && seq === landedSeq ? USE_BEAT_MS : 0,', 'over-what-came') })]);
  ok(cm === '503 not_written given k | true k | saved k+mine', 'a file that came after a start without one is never written over: the first key is told «not saved», the file is read, and the next key stands beside what it holds', cm);
  ok(cmRed.startsWith('saved mine |'), 'RED (its first write like any other): every key of that file is gone', cmRed);
});

part('⑥ the audit: off the loop, its lines in the order of the acts', async (ok) => {
  const LIM = { cwdRoots: ['/w/a'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, twice = scene(async (x) => { const g = () => x.shown().grants[0], n = x.lines().length, r = []; for (let i = 0; i < 2; i++) { const l = x.shown(); r.push(x.e.edit(x.id, { scopes: l.scopes, limits: LIM }, { base: l.stamp }).ok, x.e.setReach(g().id, 'instance', { base: g().stamp }).ok); } return `${r.join()} ${x.lines().slice(n).map((l) => l.verb).join()}`; });
  const [tw, twRed, twRed2] = await Promise.all([twice('one-line'), twice('one-line-red', { E: engWith('if (A.keyStamp({ ...k, limits: next.limits }) !== A.keyStamp(k)) audit(', 'if (limits !== undefined) audit(', 'a-line-for-no-change') }), twice('one-line-red2', { E: engWith("if (A.grantStamp(next) !== A.grantStamp(g)) audit({ keyId: g.keyId, subject: g.subject, verb: 'key.reach'", "audit({ keyId: g.keyId, subject: g.subject, verb: 'key.reach'", 'a-line-for-the-same-reach') })]);
  ok(tw === 'true,true,true,true key.limits,key.reach' && twRed === 'true,true,true,true key.limits,key.reach,key.limits' && twRed2 === 'true,true,true,true key.limits,key.reach,key.reach', 'the limits and a reach saved, and both once more as they stand: a line for what was changed, none for what was not (RED: the audit has the person change them twice)', { tw, twRed, twRed2 });
  const CALLS = ['openSync', 'writeSync', 'appendFileSync', 'writeFileSync', 'renameSync', 'fsyncSync', 'mkdirSync', 'statSync'], onLoop = async (dir, fn) => { const real = {}, seen = []; for (const c of CALLS) { real[c] = fs[c]; fs[c] = function (p, ...a) { if (typeof p === 'string' && path.dirname(p) === dir && /^automation-/.test(path.basename(p))) seen.push(c); return real[c].call(this, p, ...a); }; } try { await fn(); } finally { Object.assign(fs, real); } return seen; };
  const audited = scene(async (x) => { x.D.S.holdUntil(A.AUDIT_FILE); let ran = 0; const calls = await onLoop(x.w.dir, async () => { for (const by of ['conv-1', 'conv-2', 'conv-1']) if (await x.use(by) === 'ran') ran++; x.e.grant(x.id, ['session:conv-3']); if (await x.use('conv-3') === 'ran') ran++; x.e.revoke(x.id); if (await x.use() === 'key_revoked') ran++; });
    x.D.S.unhold(A.AUDIT_FILE); return `${ran} ${calls.length ? 'on the loop' : 'none on the loop'} | ${x.lines().slice(3).map((l) => `${l.verb.split('.')[1]}${l.ok ? '' : `:${l.code}`}`).join()}`; });
  const au = await audited('audit'), auRed = await audited('audit-red', { E: engWith("lines.append(JSON.stringify(A.auditLine({ at: now(), ...line })) + '\\n', { act, keep });", "fs.appendFileSync(AUDIT, JSON.stringify(A.auditLine({ at: now(), ...line })) + '\\n');", 'a-line-on-the-loop') });
  ok(au === '5 none on the loop | rename,rename,rename,grant,rename,revoke,rename:key_revoked', 'five calls and two acts of a person while the storage holds the audit: none waits for it, no file of the engine is touched on the hub\'s loop, and the lines go down in the order they came', au);
  ok(auRed.startsWith('5 on the loop |'), 'RED (each line appended as it comes): the loop waits for every one', auRed);

  // (主开发 r17773) A CALL THAT RAN LEAVES ITS LINE: one the disk refuses waits in memory, in its order, and is shown from there
  const AF = A.AUDIT_FILE, calls = (list) => list.filter((l) => l.verb === RENAME).length, refuses = async (x, n = 2) => { x.D.S.failOn(AF, true); for (let i = 0; i < n; i++) if (await x.use() !== 'ran') throw new Error('the harness: a call did not run'); await until(() => x.D.S.applied(AF).includes('fail'), 'a line of the audit to be refused'); };
  const waits = scene(async (x) => { await refuses(x); const win = await x.e.auditOfKey(x.id), own = await x.e.auditFor({ conversationId: 'conv-1' }), file = fs.readFileSync(x.AU, 'utf8').includes(RENAME);
    x.D.S.failOn(AF, false); await x.use('conv-2'); return `${calls(win.lines)} ${calls(own.lines)} ${file} | ${x.lines().filter((l) => l.verb === RENAME).map((l) => l.subject.slice(8)).join()}`; });
  const QUEUED = 'const queued = lines.pending().map((l) => l.trimEnd());', [wt, wtRed] = await Promise.all([waits('waits'), waits('waits-red', { E: engWith(QUEUED, 'const queued = [];', 'the-file-alone') })]);
  ok(wt === '2 2 false | conv-1,conv-1,conv-2', 'two calls whose lines the disk refuses: the key\'s audit window and the agent\'s own history show both, and the file has them before the line of the call that came after', wt);
  ok(wtRed === '0 0 false | conv-1,conv-1,conv-2', 'RED (the file alone is read): two calls that ran are in no history', wtRed);
  // (no clock: the storage holds the line till that window is answered, or till three hundred readings of the same file, one behind the other, are over)
  const reads = scene(async (x) => { x.D.S.holdUntil(AF); await x.use(); await until(() => x.D.S.applied(AF).includes('hold'), 'the line to reach the thread'); let got = null; const p = x.e.auditOfKey(x.id).then((r) => { got = r; }); for (let i = 0; i < 300 && !got; i++) await fs.promises.readFile(x.AU, 'utf8'); await new Promise((n) => setImmediate(n)); const at = got ? `at once, ${calls(got.lines)}` : 'behind the disk'; x.D.S.unhold(AF); await p; return at; });
  const [rs, rsRed] = await Promise.all([reads('reads'), reads('reads-red', { E: engWith(QUEUED, 'await lines.whenWritten(); ' + QUEUED, 'a-reader-that-waits') })]);
  ok(rs === 'at once, 1' && rsRed === 'behind the disk', 'while the storage holds a line, whoever opens the window has the list at once, that line in it (RED: the window waits for the storage)', { rs, rsRed });
  const between = scene(async (x) => { x.D.S.holdUntil(AF); await x.use(); const real = fs.promises.readFile; fs.promises.readFile = (f, ...a) => { if (f === x.AU) { x.D.S.unhold(AF); onDisk(x.AU, x.D.W); } return real(f, ...a); }; try { return calls((await x.e.auditOfKey(x.id)).lines); } finally { fs.promises.readFile = real; } });
  const bt = await between('between'), btRed = await between('between-red', { E: engWith('...queued.filter((l) => !end.has(l))]', '...queued]', 'told-twice') });
  ok(bt === 1 && btRed === 2, 'a line that lands between the look at memory and the look at the file is told once (RED: the call stands there twice)', { bt, btRed });
  // what no disk took is told once, with how many: as the hub stops, and in the window where memory could not hold it
  const ends = scene(async (x) => { await refuses(x); x.says.length = 0; x.e.stop(); const told = x.says.join(); x.settle(); x.says.length = 0; x.e.stop(); return `${told} | ${x.says.join() || 'nothing to tell'}`; });
  const en = await ends('ends'); ok(/^the hub stops: 2 lines of data\/automation-audit\.jsonl reached no disk as far as this hub knows and may be lost \| nothing to tell$/.test(en), 'the hub stops while two lines wait: its log says how many may be lost; where the disk has them all it says nothing', en);
  const over = scene(async (x) => { const J = R('src/device-audit.js').journal({ file: x.AU }); await refuses(x); for (let i = 0; i < 6; i++) J.append(`${JSON.stringify({ fill: 'x'.repeat(1 << 20) })}\n`); const win = await x.e.auditOfKey(x.id), n = J.lost().total; x.says.length = 0; x.e.stop(); return `${n > 0} ${(win.lost || {}).total === n} ${x.says.join().includes(`${J.pending().length} lines`)} ${x.says.join().includes(`; ${n} more since the start`)}`; });
  const [ov, ovRed] = await Promise.all([over('over'), over('over-red', { E: engWith('...(lost.total ? { lost } : {}), ', '', 'lost-in-silence') })]);
  ok(ov === 'true true true true' && ovRed === 'true false true true', 'over the bound of what waits in memory the oldest go first: the window says how many are missing, and so does the log at the stop (RED: the window shows a list with a hole, and no word of it)', { ov, ovRed });

  const FILL = `${JSON.stringify({ fill: 'x'.repeat(1 << 20) })}\n`;
  // a revoke whose list is on no disk is known for a person's act by its audit line alone (④): it is never the one that goes
  // (the thread has a write of the audit in its hands, and what that carries never goes: the call that is judged is made behind it)
  const keeps = scene(async (x) => { const J = R('src/device-audit.js').journal({ file: x.AU }); x.D.S.holdUntil(AF); await x.use(); await until(() => x.D.S.applied(AF).includes('hold'), 'the line to reach the thread'); await x.use('conv-2'); x.e.revoke(x.id); for (let i = 0; i < 6; i++) J.append(FILL); const left = J.pending(); x.D.S.unhold(AF); return `${J.lost().total > 0} ${left.some((l) => l.includes('"key.revoke"'))} ${left.some((l) => l.includes(RENAME) && l.includes('"session:conv-2"'))}`; });
  const [kl, klRed] = await Promise.all([keeps('keeps'), keeps('keeps-red', { E: engWith("verb: 'key.revoke', ok: true, by }, { act: true, keep: true });", "verb: 'key.revoke', ok: true, by }, { act: true });", 'a-line-like-any-other') })]);
  ok(kl === 'true true false' && klRed === 'true false false', 'more lines wait than memory holds: those of the calls go, the line that says who revoked the key stays (RED: it goes with them, and the next start warns of a value that was lost)', { kl, klRed });
  // the file itself does not read: what waits in memory is told, and that the rest could not be. One that is not there yet is none
  const readBy = async (x, how, fn) => { const real = fs.promises.readFile; fs.promises.readFile = (f, ...a) => (f === x.AU ? how(() => real(f, ...a)) : real(f, ...a)); try { return await fn(); } finally { fs.promises.readFile = real; } }, no = (code) => () => Promise.reject(Object.assign(new Error('no'), { code }));
  // (one behind the other, as `between` above: the reading they stand in for is the process's own)
  const blind = scene(async (x) => { x.D.S.failOn(AF, true); await x.use(); await until(() => x.D.S.applied(AF).includes('fail'), 'the line to be refused'); const out = []; for (const code of ['EIO', 'ENOENT']) { const [win, own] = await readBy(x, no(code), async () => [await x.e.auditOfKey(x.id), await x.e.auditFor({ conversationId: 'conv-1' })]); out.push(`${win.unread || 'none'}:${win.lines.length} ${own.unread || 'none'}:${own.lines.length}`); } return out.join(' | '); });
  const bd = await blind('blind-audit'), bdRed = await blind('blind-audit-red', { E: engWith("unread: e && e.code === 'ENOENT' ? null : (e && e.code) || 'failed' })", 'unread: null })', 'unread-is-none') });
  ok(bd === 'EIO:1 EIO:1 | none:1 none:1' && bdRed === 'none:1 none:1 | none:1 none:1', 'the audit\'s file cannot be read: the window and the agent\'s own history have the line that waits in memory, and the word that the rest was not read (RED: one line, and nothing says that there are more)', { bd, bdRed });
  // a storage that does not answer: however often the window is opened, one read is out, and one more for all who asked behind it
  const crowd = scene(async (x) => { let n = 0, open = null; const gate = new Promise((r) => { open = r; }); return readBy(x, (real) => { n++; return gate.then(real); }, async () => { const all = Array.from({ length: 5 }, () => x.e.auditOfKey(x.id)); await new Promise((r) => setImmediate(r)); const out = n; open(); const got = await Promise.all(all); return `${out} ${n} ${new Set(got.map((g) => g.lines.length)).size}`; }); });
  const cr = await crowd('crowd'), crRed = await crowd('crowd-red', { E: engWith('const { text, unread } = await auditText();', 'const { text, unread } = await auditRead();', 'a-read-an-opening') });
  ok(cr === '1 2 1' && crRed === '5 5 1', 'five openings over a storage that does not answer: one read is out, and one more serves the other four (RED: five, each a thread of the hub\'s few)', { cr, crRed });
});

for (const [title, rows, end] of await Promise.all(PARTS.map(async ([title, fn]) => { const rows = []; try { await fn((...a) => rows.push(a)); return [title, rows, null]; } catch (e) { return [title, rows, e]; } }))) {
  console.log(title); for (const r of rows) ok(...r);
  if (end) ok(false, 'the harness: this part did not come to its end', String(end.stack || end));
}

console.log('⑦ what is left of a key where the disk has less, or more');
{
  const opens = ['/a/x', '/a/b/y', '/c/z'].flatMap((cwd) => ['default', 'plan'].flatMap((permissionMode) => [undefined, 'acct-1'].flatMap((accountId) => [undefined, 'opus'].flatMap((model) => ['chat', 'terminal'].map((mode) => ({ cwd, permissionMode, accountId, model, mode, backend: 'claude' }))))));
  let seed = 20261225; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, some = (list) => list.filter(() => rnd(2));
  const drawn = () => ({ id: 'ak-0000000000a1', name: 'k', digest: 'f'.repeat(64), createdAt: 1, scopes: some([RENAME, STATUS, END]), limits: { cwdRoots: rnd(5) ? some(['/a', '/a/b', '/c']) : ['/'], accounts: rnd(4) ? some(['subscription', 'acct-1']) : 'any', permissionModes: some(['default', 'plan']), models: rnd(4) ? some(['default', 'opus']) : 'any', modes: some(['chat', 'terminal']) } });
  const pairs = Array.from({ length: 160 }, () => [drawn(), drawn()]), passes = (k) => opens.map((o) => A.openLimitsVerdict(k.limits, o, { realpath: (p) => p }).ok);
  const more = (K) => pairs.filter(([a, b]) => { const n = K.narrowerKey(a, b), [pn, pa, pb] = [n, a, b].map(passes); return pn.some((y, i) => y && !(pa[i] && pb[i])) || n.scopes.some((v) => !(a.scopes.includes(v) && b.scopes.includes(v))); }).length;
  const wide = pairs.filter(([a, b]) => { const pa = passes(a), pb = passes(b); return pa.some((y, i) => y !== pb[i]); }).length, red = more(M.load(KF, editAnchor(srcOf(KF), 'x.filter((v) => y.includes(v)));', 'x);', KF), 'as-the-first-one'));
  ok(wide >= 80 && more(A) === 0 && red >= 40 && pairs.every(([a]) => A.narrowerKey(a, a) === a), `${pairs.length} pairs of keys, ${opens.length} openings: what is left of the two lets nothing through that one of them refuses, no verb and no opening (RED: the first as it is, ${red} pairs do)`, { wide, more: more(A), red });
}
clearInterval(alive);
report();
