#!/usr/bin/env node
// test-pass-late — row B-f8f8 (主开发 r18577, r18581), lane hub-loop-stalls: WHAT A DECISION ON KEPT FACTS AND A MOVE THAT LANDS LATER MUST NOT LOSE. The engine's half (src/server/usage-pool-engine.js);
// how a pool decides and is told is test-pass-known, over the same world (scripts/lib/pass-world.mjs); the numbers go on from there.
//   ⑪ a sign-in that failed moves the default only where that still stands on the account that failed
//   ⑭ a sign-in the vendor refused stays refused in a decision on kept facts, whatever the kept text says; another sign-in is one read since (主开发 r18581)
//   ⑮ what else a late landing meets: a Codex limit's credit behind an owed decision, a person's press behind the pool's own move, a pin that was taken back, the continue of a member taken out, rows that are not kept
//   ⑯ the doors that wait for a landing: a pool's Save hands its page no restart of a turn begun meanwhile, nor writes into an answer that has gone; a pin says «placed» once it is; the try of a reset mark (主开发 r18701)
// Every account, sign-in, link and reading is made up; a held disk is a promise in the leg's hand.
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, read, sleep, until, quietly, scene } from './lib/payer-world.mjs';
import { engineOf, ENGINE, engText, NEVER, KP, sec } from './lib/looks-world.mjs';
import { engineWith, disk, gate, talk, three, leaving, rest, ROUTES, doorsOf, passDiskBack } from './lib/pass-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const MU = mutantCopies('pass-late', REPO);

console.log('⑪ A SIGN-IN FAILED, AND THE DEFAULT WAS MOVED MEANWHILE');
{
  const fails = async (E, meanwhile = true) => { const w = await three({ E }); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); const open = w.hold(); await w.begins(); quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })); await w.asked(); const to = w.goes(), other = to === 'A' ? 'C' : 'A'; if (meanwhile) quietly(() => w.am.setPoolTarget(w.P, w.all[other])); open(); await w.landed(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); return { on: w.on() === to, dflt: w.dflt() === other ? 'where the person put it' : w.dflt() === to ? 'with the conversation' : w.dflt() }; };
  const g = await fails(ENGINE), c = await fails(ENGINE, false), x = await fails(engineWith("      if (defaultMoved && hasOwnLink) defaultMoved =", "      if (false) defaultMoved =", 'the default is not looked at again'));
  ok(g.on && g.dflt === 'where the person put it', 'the conversation leaves the account whose sign-in failed; the default, which a person moved while that was out, stays', g);
  ok(c.on && c.dflt === 'with the conversation', 'CONTROL (nobody moved it): the default leaves that account behind the conversation', c);
  ok(x.dflt === 'with the conversation', 'RED CONTROL (it is not asked again): the person\'s choice is written over', x);
  // the default lands a while behind the conversation's own link: the cost's log is told of the link's rename
  const dated = async (E) => { const at = [], w = await three({ E, more: { recordUsageAttribution: (m, o) => { at.push(o && o.at); } } }), g = gate(), dflt = w.am._poolLinkDir(w.am.get(w.P)); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); await w.begins(); disk.hold.set(dflt, g); quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })); await until(() => disk.out.has(dflt)); const t0 = Date.now(); await until(() => Date.now() > t0 + 2); disk.hold.delete(dflt); g.open(); await until(() => !w.am.linkMoving(w.P)); await sleep(3); const row = w.am.slotTransitions.all().filter((r) => r.sessionId === w.sid && r.why === 'auth-failure').pop(); return { said: at.length, same: !!row && at.length > 0 && at.every((t) => t === row.at) }; };
  const a = await dated(ENGINE), b = await dated(engineWith('landed: (y) => moved(x || y), failed })', 'landed: moved, failed })', 'the default says when')); ok(a.same, 'the default lands behind the conversation\'s own link: the cost\'s log is told the instant of its own link\'s rename', a); ok(b.said > 0 && !b.same, 'RED CONTROL (the default\'s): what the program asked for between the two is booked on the account it had left', b);
  // a conversation that follows the default fails on B while the default is on its way to A: the notice says where it lands
  const says = async (E) => { const w = await three({ E }), f = await scene('default', { w: w.W }), g = gate(); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3); disk.hold.set(f.dflt, g); w.am.moveLink(w.P, null, w.id.A, { why: 'pool-switch' }); await until(() => disk.out.has(f.dflt)); const told = w.notices.length; quietly(() => w.eng.notePoolAuthFailure(f.s, f.sid, { status: 403, message: 'API Error: 403 permission_error' })); const words = w.notices.slice(told).join(' '); disk.hold.delete(f.dflt); g.open(); await until(() => !w.am.linkMoving(w.P)); return { words, on: w.dflt() }; };
  const s = await says(ENGINE), t = await says(engineWith('defaultMoved ? to : goesTo(poolId) || linkId;', 'defaultMoved ? to : linkId;', 'where the link still points'));
  ok(/acct-b/.test(s.words) && /acct-a/.test(s.words) && s.on === 'A', 'one that follows the default fails on the account the default is just leaving: its notice names the account it lands on', s);
  ok(t.words.length > 0 && !/acct-a/.test(t.words), 'RED CONTROL (it names what the link still says): «moved» onto the account that failed', t);
}

console.log('⑭ A REFUSED SIGN-IN STAYS REFUSED ON WHAT THE HUB KEEPS');
{
  const TIE = require(path.join(REPO, 'src/login-tie.js')), KEEPER = require(path.join(REPO, 'src/account-display-facts.js')), AGE = require(path.join(REPO, 'src/kept-age.js'));
  const LAW = '  if (RR.onPicture()) return !accounts.signInMadeSince(id, m.tok, m.seen);\n', OUT = 'maybePoolAutoSwitchForPool, notePoolAuthFailure, noteTurnStopped,';
  const sees = (src, tag) => engineOf(anchored(src, OUT, 'maybePoolAutoSwitchForPool, notePoolAuthFailure, memberAuthFailed, _memberAuthFail, noteTurnStopped,', 'the mark of a refused sign-in'), tag), SEES = sees(engText, 'marks');
  const redOf = (from, to, tag) => sees(anchored(engText, from, to, tag), tag.replace(/\W+/g, '-'));
  /** …and with it the second half of that law (row B-8764): the reader of a sign-in says nothing of a kept text or of a file that is not read, and nothing said is no other sign-in. The copy is handed what stands there instead */
  const redBoth = (from, to, tag) => sees(anchored(anchored(engText, from, to, tag), '  try { return accounts.signInMarkOf(id); } catch { return null; }', "  try { return accounts.signInMarkOf(id) || 'what stands there instead of a token'; } catch { return null; }", tag), tag.replace(/\W+/g, '-'));
  const file = (w) => path.join(w.am.subDir(w.id.B), '.credentials.json'), marked = (w) => w.eng._memberAuthFail.has(w.id.B);
  /** B's file holds another sign-in: Claude Code has renewed it, or a person signed it in again */
  const signs = async (w, n) => { const v = JSON.parse(fs.readFileSync(file(w), 'utf8')); v.claudeAiOauth.accessToken = ['tok', w.id.B, n].join('-'); fs.writeFileSync(file(w), J(v), { mode: 0o600 }); await sleep(3); };
  const reads = async (w) => { await sleep(3); w.am.displayRefresh(w.id.B); await w.am.displaySettled(); await sleep(3); };
  const refuses = (w) => quietly(() => w.eng.notePoolAuthFailure(w.s, w.sid, { status: 403, message: 'API Error: 403 permission_error' })), onKept = (w) => KP.decided(() => { }, () => w.eng.memberAuthFailed(w.id.B)).value;
  /** B is the pool's first choice, its sign-in is refused, the conversation goes on with another; the end of its next turn is decided on what is kept, and the round of thirty seconds follows */
  const turnEnds = async (E) => { const w = await three({ E }); quietly(() => { w.am.updatePool(w.P, { priority: [w.id.B, w.id.A, w.C] }); w.am.setPoolTarget(w.P, w.id.B); }); await sleep(3); await w.begins(); refuses(w); await w.quiet3(); const left = w.on() !== 'B'; await w.begins(); await w.stops(); await w.quiet3(); const stands = marked(w); await quietly(() => w.eng._poolPass()); await w.quiet3(); return { left, stands, still: marked(w), dflt: w.dflt() === 'B' ? 'the refused one' : 'another', on: w.on() === 'B' ? 'the refused one' : 'another' }; };
  const g = await turnEnds(SEES), x = await turnEnds(redBoth(LAW, '', 'the kept text is compared'));
  ok(g.left && g.stands && g.still && g.dflt === 'another' && g.on === 'another', 'an account whose sign-in the vendor refused: the end of the next turn, decided on what is kept, leaves its mark, and neither the pool nor the conversation goes back to it', g);
  ok(x.left && !x.stands, 'RED CONTROL (the kept text compared, which has no token in it): the mark is gone at that turn\'s end', x);
  const older = async (E) => { const w = await three({ E }); await reads(w); await signs(w, 'renewed'); await w.begins(); refuses(w); return { answers: onKept(w), stands: marked(w) }; };
  const o = await older(SEES), ox = await older(redOf('accounts.signInMadeSince(id, m.tok, m.seen)', 'accounts.signInMadeSince(id, m.tok, { steady: 0 })', 'whenever it was read'));
  ok(o.answers === true && o.stands, 'the refused sign-in was a renewed one, and what is kept was read before that: another sign-in, but an older one. Refused', o);
  ok(ox.answers === false, 'RED CONTROL (whenever it was read): a refused account is chosen again for the sign-in it had before', ox);
  const again = async (E) => { const w = await three({ E }); await w.begins(); refuses(w); await w.quiet3(); await signs(w, 'again'); const before = onKept(w); await reads(w); const then = onKept(w), stands = marked(w); quietly(() => w.am.updatePool(w.P, { members: [w.id.A, w.C] })); await quietly(() => w.eng.onMemberLoginSuccess(w.id.B)); return { before, then, stands, lifted: !marked(w) }; };
  const a = await again(SEES), ax = await again(redOf('  { const m = _memberAuthFail.get(memberId); if (m && accounts.signInMadeSince(memberId, m.tok, m.seen)) liftAuthMark(memberId); }', '', 'left for the next round'));
  ok(a.before === true && a.then === false && a.stands, 'signed in again: once the hub has read that, a decision on what is kept may choose the account, and still takes no mark away', a);
  ok(a.lifted && !ax.lifted, 'a person\'s own sign-in takes the mark away in its step; RED CONTROL (left for the next round): it stands', { a, ax });
  const round = await three({ E: SEES }); await round.begins(); refuses(round); await round.quiet3(); const same = round.eng.memberAuthFailed(round.id.B); await signs(round, 'again'); const other = round.eng.memberAuthFailed(round.id.B);
  ok(same === true && other === false && !marked(round), 'who reads the file itself, the round of thirty seconds: the same sign-in stays refused, another one takes the mark away', { same, other });
  // …and while a start's files are only named (row B-04b2): what is not read yet is no other sign-in
  const NAMES = require(path.join(REPO, 'src/run-reads.js')), named = async (E) => { const w = await three({ E }); await w.begins(); refuses(w); await w.quiet3(); let says = null; NAMES.wouldAsk(() => { says = w.eng.memberAuthFailed(w.id.B); }); return { says, stands: marked(w) }; };
  const nm = await named(SEES), nx = await named(redBoth(LAW, LAW.replace('RR.onPicture()', 'RR.onPicture() && !RR.naming()'), 'a naming compares'));
  ok(nm.says === true && nm.stands && !nx.stands, 'a start whose files are being named asks after a refused account: refused, and its mark stands; RED CONTROL (it compares what it has not read): the mark is gone', { nm, nx });
  // the keeper alone: a read that was out when the refusal came is none; what it says of a token is same or not the same, and no more
  const P1 = '/a/folder/.credentials.json', at = { text: J({ t: 'the-first-one' }), n: 1, hold: null }, k = KEEPER.create({ safeFs: () => ({ call: async (op) => { if (op === 'stat') return { isFile: true, size: at.text.length, mtimeMs: at.n }; const t = at.text; if (at.hold) await at.hold.p; return t; } }) });
  const look = () => k.refresh('/a/folder', [P1], (rd) => ({ loggedIn: true, accessToken: rd.json(P1).t }), { after: k.clock() }), print = TIE.signInPrint('the-first-one'), writes = (t) => { at.text = J({ t }); at.n++; };
  await look(); await sleep(2); const said = () => J([k.get('/a/folder'), k.answer('/a/folder', 'auth', P1)]); writes('another-one'); at.hold = gate(); const out = look(); await sleep(3); const refused = AGE.stamp(); at.hold.open(); await out; at.hold = null; const outThen = k.anotherSince('/a/folder', print, refused); await sleep(2); await look();
  ok(outThen === false && k.anotherSince('/a/folder', print, refused) === true && k.anotherSince('/a/folder', TIE.signInPrint('another-one'), refused) === false, 'a read that was out when the refusal came answers «refused», the next one says that it is another sign-in; the same one is never another', { outThen });
  ok(k.anotherSince('/a/folder', '', refused) === false && k.anotherSince('/b/folder', print, refused) === false, 'a refusal with no fingerprint of its own (its file could not be read), and a folder nobody read: refused', {});
  ok(!said().includes('another-one') && !said().includes(TIE.signInPrint('another-one')) && /^[\w-]{22}$/.test(print) && print !== TIE.signInPrint('another-one'), 'neither the token nor its fingerprint is in what a keeper answers', {});
  // THE CENSUS, of the eight files a pool's decision goes through (the machines' own readers, src/hosts.js and the agents, ask no kept fact): every line that takes a token's own value out of a sign-in file, by its function, and what a decision on kept facts may ask of it
  const RAW = 'reads the disk\'s own file, or a landing\'s text before it is scrubbed', SHAPE = 'whether there is one, never which', NEVER_IN = 'asked by who sends it, never inside a decision', NAMED = 'names the piece (creds.signInMark, row B-8764) to accounts.signInMarkOf and to the keeper, which hand out a fingerprint: the engine reads no token';
  const READERS = { 'src/account-display-facts.js': { land: RAW }, 'src/accounts.js': { _noteLoginTie: RAW, _seedTieAt: RAW, _tiedFn: RAW, merging: SHAPE, resolveForSpawn: RAW, usageToken: NEVER_IN, vendorNames: 'whether the one that is sent is the row\'s own (.468), ' + NEVER_IN, usageTokenRefusal: SHAPE, signInOf: SHAPE }, 'src/harnesses/claude.js': { parseClaudeAuth: RAW, claudeFolderIdentity: SHAPE, claudeFolderLastLogin: SHAPE, seedDir: SHAPE + '; ' + NAMED /* row B-5418: ownPays, the method behind it: how the machine's own sign-in is paid */ }, 'src/harnesses/codex.js': { parseCodexAuthFile: SHAPE, codexFolderIdentity: RAW, seedDir: 'the shape that is kept; ' + NAMED }, 'src/login-expiry.js': { oatFileOf: SHAPE, usageBearerOk: SHAPE, loginFileState: SHAPE, materializeVerdict: SHAPE }, 'src/login-state.js': { claudeState: SHAPE, codexState: SHAPE }, 'src/server/usage-pool-engine.js': {}, 'src/usage-routes.js': { _readOAuthCreds: RAW, token: NEVER_IN } };
  const HEAD = /^(?:  )?(?:async )?function (\w+)\(|^  (?:static |async |\*)*(\w+)\([^;]*\{(?:\s*\/\/.*)?$|^(?:  )?const (\w+) = (?:async )?(?:\(|\w+ =>)|^    (\w+)\([^;]*\)? ?\{/, NO = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'try']), VALUE = /\.(?:accessToken|refreshToken|access_token|refresh_token|id_token)\b/;
  const readers = (rel, src) => { let fn = '(module)'; const found = new Set(); for (const l of src.split('\n')) { const m = HEAD.exec(l), n = m && m.slice(1).find(Boolean); if (n && !NO.has(n)) fn = n; if (/^\s*(?:\/\/|\*|\/\*)/.test(l)) continue; if (VALUE.test(l.replace(/\/\/[^'"`]*$/, ''))) found.add(fn); } return [...found].sort().join(); };
  const wrong = Object.entries(READERS).map(([rel, of]) => [rel, readers(rel, read(rel)), Object.keys(of).sort().join()]).filter(([, is, want]) => is !== want);
  ok(!wrong.length, 'every reader of a token\'s own value in the accounts\' files is named with what a decision on kept facts may ask of it', wrong);
  ok(readers('x', 'function newOne(id) {\n  return JSON.parse(RR.facts(p).text).claudeAiOauth.accessToken !== m.tok;\n}\n') === 'newOne', 'RED CONTROL (planted): a new one is found', {});
}

console.log('⑮ WHAT ELSE A LATE LANDING MEETS');
{
  const WO = require(path.join(REPO, 'src/write-origin.js')), WITH = (t) => anchored(t, '    _passOwed,   // B-f8f8', '    behindSwitch, moveLink, _passOwed,   // B-f8f8', 'two inner doors handed out'), INNER = engineOf(WITH(engText), 'inner-doors'), innerWith = (from, to, tag) => engineOf(WITH(anchored(engText, from, to, tag)), 'inner-' + tag.replace(/\W+/g, '-'));
  // A CODEX LIMIT'S CREDIT (behindSwitch): the pool is asked first; the credit is spent once, and only where the pool has decided and nobody moved. The conversation follows the default, in a pool that cannot switch in place
  const LEFT = ['setImmediate(() => poolRound(() => payPass(poolId)).then(', 'setImmediate(() => Promise.resolve({ ran: false }).then('];
  const credit = async (E, { owed = false, room = true, writes = false } = {}) => {
    const w = await three({ E, hot: false }), f = await scene('default', { w: w.W }), g = gate(), n = { credit: 0, wall: 0 }; w.sessions.delete(w.sid); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3);
    for (const m of room ? [w.id.B] : [w.id.A, w.id.B, w.C]) { const p = path.join(w.cacheDir, m + '.json'), v = JSON.parse(fs.readFileSync(p, 'utf8')); v.fiveHour.utilization = 1; v.fetchedAt = Date.now(); fs.writeFileSync(p, J(v)); } await w.eng.usageFolder.refresh(); await sleep(3);
    disk.hold.set(f.dflt, g); if (owed) w.quiet.set('link', NEVER); quietly(() => w.eng.behindSwitch(f.s, () => { n.credit++; return true; }, () => { n.wall++; })); const step = { ...n, owed: !!w.eng._passOwed.get(w.P) }; w.quiet.delete('link');
    if (writes) Object.assign(f.s, { _isStreaming: true, _turnState: 'running', _turnStartedAt: Date.now() }); if (writes === 'and it ended') { quietly(() => w.eng.noteTurnEnd(f.s, { type: 'result' })); Object.assign(f.s, { _isStreaming: false, _turnState: 'idle' }); } await w.eng._poolRoundsSettled(); await sleep(20); const out = w.am.linkMoving(w.P); disk.hold.delete(f.dflt); g.open(); await until(() => !w.am.linkMoving(w.P)); await sleep(10); return { step, out, ...n };
  };
  const moved = await credit(INNER), stays = await credit(INNER, { room: false }), late = await credit(INNER, { owed: true }), lateStays = await credit(INNER, { owed: true, room: false }), wrote = await credit(INNER, { owed: true, room: false, writes: true }), silent = await credit(innerWith(...LEFT, 'its files never answer, the credit'), { owed: true, room: false });
  ok(!moved.step.owed && moved.out && moved.credit === 0 && moved.wall === 1, 'a limit is met and the pool has somebody else: the default is on its way there, no credit is spent', moved);
  ok(!stays.step.owed && !stays.out && stays.credit === 1 && stays.wall === 0, 'nobody else has quota left: the credit is spent, once', stays);
  ok(late.step.owed && late.step.credit === 0 && late.step.wall === 0 && late.out && late.credit === 0 && late.wall === 1, 'what the pool stands on is not known: neither is done in that step; the files have answered, the default moves, and no credit is spent', late);
  ok(lateStays.step.owed && lateStays.step.credit === 0 && lateStays.credit === 1 && lateStays.wall === 0, '…or nobody can take over: the credit is spent then, once', lateStays);
  ok(wrote.credit === 0 && wrote.wall === 0, '…or the person has written meanwhile: that turn meets its own limit, nothing is spent for the one before', wrote);
  ok(silent.credit === 0 && silent.wall === 1, 'the files never answered: «not decided» is no reason to spend a credit', silent);
  const passed = await credit(INNER, { owed: true, room: false, writes: 'and it ended' }), passedX = await credit(innerWith(' || (_turnsEnded.get(session) || 0) !== ended)', ')', 'a turn that is over is none'), { owed: true, room: false, writes: 'and it ended' });
  ok(passed.credit === 0 && passed.wall === 0, '…also where that turn has ended by now: it ran well, and the limit before it is over', passed); ok(passedX.credit === 1, 'RED CONTROL (a turn that is over is none): the credit goes for a limit that is no more', passedX);
  const x1 = await credit(engineOf(WITH(anchored(anchored(engText, ...LEFT, 'its files never answer'), 'if (credit && decided !== false && !linkMoves', 'if (credit && !linkMoves', 'not decided spends')), 'inner-not-decided-spends'), { owed: true, room: false }), x2 = await credit(innerWith('&& !linkMoves(session._accountId) && poolDefaultOf', '&& poolDefaultOf', 'a move that is out is no move')), x3 = await credit(innerWith("  behindPass(out, (decided) => {\n    if (out && (turnMark(session) !== turn || (_turnsEnded.get(session) || 0) !== ended)) return;", '  ((fn) => fn())((decided) => {', 'the credit waits for nobody'), { owed: true });
  ok(x1.credit === 1 && x2.credit === 1 && x3.step.credit === 1, 'RED CONTROLS (not decided spends · a move that is out is no move · it waits for nobody): each of them spends a credit', { x1, x2, x3 });

  // A PERSON'S PRESS IS A PRESS AT ITS LANDING, behind the pool's own move of the same link
  const pressed = async (E) => { const w = await talk({ E }), open = w.hold(), o = {}; w.am.moveLink(w.P, w.sid, w.id.A, { why: 'per-session-switch' }); await w.asked(); await (async () => { await null; const p = WO.pressOf({ headers: { 'sec-fetch-site': 'same-origin' } }); o.asked = WO.isPress(p); w.eng.moveLink(w.P, w.sid, w.id.A, { why: 'pin', landed: () => { o.landed = WO.isPress(p); } }); })(); open(); await w.landed(); return o; };
  const p = await pressed(INNER), px = await pressed(innerWith('landed: landed && AsyncResource.bind((x) => {', 'landed: landed && ((x) => {', 'the scope of whoever began it'));
  ok(p.asked && p.landed === true, 'a person asks for the account the pool is moving the conversation to already: what follows at the landing is the person\'s own act', p); ok(px.landed === false, 'RED CONTROL (it runs as part of the pool\'s move): it counts as nobody\'s', px);

  // «PINNED» IS SAID WHILE THAT PIN STANDS
  const pins = async (E) => { const w = await talk({ E }), open = w.hold(); quietly(() => w.am.updatePool(w.P, { hot: true })); quietly(() => w.eng.setConversationPin(w.sid, w.id.A)); await w.asked(); const n = w.notices.length; quietly(() => w.eng.setConversationPin(w.sid, null)); const cleared = w.notices.length - n; open(); await w.landed(); await sleep(5); return { cleared, after: w.notices.length - n - cleared, last: String(w.notices.at(-1)).slice(0, 120) }; };
  const pin = await pins(ENGINE), pinX = await pins(engineWith("    if (activeSessions.get(sid) !== s || s._poolPin !== pin) return;", '', 'the first pick speaks last'));
  ok(pin.cleared === 1 && pin.after === 0 && /automatically/.test(pin.last), 'a person takes the pin back while its link is on its way: the last word is that it is placed automatically', pin); ok(pinX.after === 1 && /pinned to/.test(pinX.last), 'RED CONTROL (the first pick speaks last): «pinned» is said of a conversation that is not', pinX);

  // A MEMBER TAKEN OUT UNDER A RUNNING CONVERSATION, nobody else has quota: it is parked, and ONE continue is armed for it, also where another write takes the place of that move
  const parks = async (E, taken) => {
    const arms = [], w = await three({ E, more: { getAutoResume: () => ({ armIfEnabled: (sid, s, at, why, o) => { if (o && o.cause && o.cause.kind === 'removed-member') arms.push(sid); return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, armStamp: () => 1, fireNow: () => true }) } });
    for (const m of [w.id.A, w.C]) { const f = path.join(w.cacheDir, m + '.json'), v = JSON.parse(fs.readFileSync(f, 'utf8')); v.fiveHour.utilization = 1; v.fetchedAt = Date.now(); fs.writeFileSync(f, J(v)); } await w.eng.usageFolder.refresh(); await sleep(3);
    await w.begins(); quietly(() => { w.am.updatePool(w.P, { members: [w.id.A, w.C] }); w.eng.memberRemoved(w.P, [w.id.B]); }); await sleep(5); const open = w.hold(), during = arms.length; w.stops(); await w.asked(); const to = w.goes();
    if (taken) quietly(() => w.am.ensureSessionPoolLink(w.P, w.sid, to === 'A' ? w.C : w.id.A, { why: 'pin' })); open(); await w.landed(); await w.quiet3(); return { to, during, arms: arms.length, on: w.on() };
  };
  const k = await parks(ENGINE, false), kt = await parks(ENGINE, true), kx = await parks(engineWith("    if (m && owed) behindPass(m.out, (how) => { if (how === 'superseded'", "    if (false) behindPass(m.out, (how) => { if (how === 'superseded'", 'what it owes goes with the move'), true);
  ok(k.during === 0 && k.arms === 1 && k.on === k.to, 'it is parked at the end of its turn, and its continue is armed at the landing', k); ok(kt.arms === 1 && kt.on !== kt.to, '…another write takes the place of that move: its continue is armed all the same, once', kt);
  ok(kx.arms === 0, 'RED CONTROL (what it owes goes with the move): the conversation stands, and nobody continues it', kx);

  // THE RECORD'S ROWS ARE NOT KEPT (a trim lets go of them): a decision asks the file, a look says «not known»
  const w = await talk(); await w.begins(); w.meets(); w.stops(); await w.landed(); const ST = 'src/slot-transitions.js', rowsBy = (Mod) => { const st = new Mod.SlotTransitions({ dataDir: w.am.dataDir }); st._st.rows = null; let n = null; try { const r = quietly(() => KP.decided(() => { }, () => st.all().length)); n = r.value; } catch { n = 'not known'; } st._st.rows = null; const look = quietly(() => KP.known(() => st.all().length)); return { n, look: look.missing.length }; };
  const has = rowsBy(require(path.join(REPO, ST))), hasX = rowsBy(MU.load(ST, anchored(read(ST), 'if (KP.running() && !KP.acting()) {', 'if (KP.running()) {', 'a decision is a look'), 'a-decision-is-a-look'));
  ok(has.n > 0 && has.look === 1, 'the rows of the moves are read from the file by a decision that has none: who paid is known', has); ok(hasX.n === 'not known', 'RED CONTROL (a decision is a look): a refusal in it finds no move, and is booked as if none had been', hasX);
}

console.log('⑯ THE DOORS THAT WAIT FOR A LANDING');
{
  const RT = read(ROUTES), routesWith = (from, to, tag) => MU.load(ROUTES, anchored(RT, from, to, tag), 'doors-' + tag.replace(/\W+/g, '-')), SOON = (t) => anchored(t, 'const PRESS_WAITS_MS = 5e3;', 'const PRESS_WAITS_MS = 40;', 'the five seconds, made short'), QUICK = engineOf(SOON(engText), 'five-seconds-short');
  // A POOL'S SAVE: a pool that cannot switch in place, a conversation that follows its default, at rest. The person puts A first; the default is on its way there, and the answer waits
  const saves = async (E, { writes = true, mod } = {}) => {
    const w = await three({ E, hot: false }), f = await scene('default', { w: w.W }), g = gate(), doors = doorsOf(w, mod); w.sessions.delete(w.sid); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3);
    disk.hold.set(f.dflt, g); const a = doors.save({ priority: [w.id.A, w.id.B, w.C] }); await until(() => disk.out.has(f.dflt)); const waits = a.body === null;
    if (writes) Object.assign(f.s, { _isStreaming: true, _turnState: 'running', _turnStartedAt: Date.now() });
    disk.hold.delete(f.dflt); g.open(); await a.done; await rest(w); return { waits, code: a.code, to: a.body.retargeted && w.name(a.body.retargeted.to), listed: (a.body.affected || []).filter((x) => x.serverId === f.sid).length };
  };
  const s = await saves(ENGINE), c = await saves(ENGINE, { writes: false }), x = await saves(engineWith('if (!turn || turn === turns.get(t.serverId)) return true;', 'if (true) return true;', 'whoever runs is handed over')), y = await saves(ENGINE, { mod: routesWith('claimRestarts(affected, turns)', 'claimRestarts(affected)', 'the turns are not handed on') });
  ok(s.waits && s.code === 200 && s.to === 'A' && s.listed === 0, 'the answer to a pool\'s Save waits for the landing: a conversation whose turn began meanwhile is not in the list the page restarts', s);
  ok(c.waits && c.to === 'A' && c.listed === 1, 'CONTROL (nobody wrote): it is', c);
  ok(x.listed === 1 && y.listed === 1, 'RED CONTROLS (whoever runs is handed over; the door hands no turns on): the page would end that turn', { x, y });
  // …AND NOTHING IS WRITTEN INTO AN ANSWER THAT HAS GONE: the member a conversation is on is taken out, its move takes longer than the door waits
  const gone = async (mod) => {
    const w = await three({ E: QUICK, hot: false }), open = w.hold(), doors = doorsOf(w, mod); w.s.claudeSessionId = 'made-up-conversation';
    const a = doors.save({ members: [w.id.A, w.C], membersOpened: { all: false, ids: [w.id.A, w.id.B, w.C] } }); await w.asked(); await a.done; const before = !!w.s._heldRestartAskedAt; open(); await w.landed(); await rest(w); return { code: a.code, before, on: w.on(), asked: !!w.s._heldRestartAskedAt };
  };
  const o = await gone(), ox = await gone(routesWith('if (lands) await lands; toPage.over = true;', 'if (lands) await lands;', 'the answer is written into behind its back'));
  ok(o.code === 200 && !o.before && o.on !== 'B' && !o.asked, 'a member is taken out, and the link lands after the answer: the restart is not written into that answer, it waits by name', o);
  ok(ox.on !== 'B' && ox.asked, 'RED CONTROL (the door does not say that it has answered): the restart counts as asked, and no page ever heard of it', ox);
  // A PIN: «placed» once its link stands
  const pins = async (mod) => { const w = await talk(), open = w.hold(), doors = doorsOf(w, mod); quietly(() => w.am.updatePool(w.P, { hot: true })); const a = doors.pin(w.sid, w.id.A); await w.asked(); await sleep(10); const early = a.body && { placed: a.body.placed, reason: a.body.reason }; open(); await a.done; await w.landed(); return { early, code: a.code, placed: a.body.placed, reason: a.body.reason, on: w.on() }; };
  const p = await pins(), px = await pins(routesWith('if (r && r.landing) await engine.whenMoved(r); toPage.over = true;', 'toPage.over = true;', 'a pin answers at once'));
  ok(p.early === null && p.code === 200 && p.placed === true && p.reason === 'pin' && p.on === 'A', 'a person pins a conversation: the answer waits for the link and says «placed»', p); ok(px.early && px.early.placed === false && px.early.reason === 'pin-pending', 'RED CONTROL (it answers at once): «not yet», for a link that lands a moment later', px);
  // THE TRY OF A RESET MARK: A was at its limit, a person says that it was reset. The stopped conversation is on its way to it for longer than the press waits, or another write takes the place of that move
  const CLAIMS = require(path.join(REPO, 'src/usage-reset-claim.js')), tries = async (E, { taken = false } = {}) => {
    const sent = [], w = await talk({ E, more: { getAutoResume: () => ({ armIfEnabled: () => true, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, armedIds: () => [], firesOutOn: () => [], resumeBatch: (x) => { sent.push(x.markTry && x.markTry.sid); return { ok: true, planned: 1 }; } }) } });
    const file = path.join(w.cacheDir, w.id.A + '.json'), v = JSON.parse(fs.readFileSync(file, 'utf8')); fs.writeFileSync(file, J({ ...v, fetchedAt: Date.now(), overage: { status: 'rejected', disabledReason: 'org_level_disabled', asOf: Date.now() }, fiveHour: { ...v.fiveHour, utilization: 1, resetsAt: sec() + 7200 } })); await w.eng.usageFolder.refresh(); await sleep(3);
    w.s._stoppedBy = { kind: 'quota', bucket: 'fiveHour', memberId: w.id.A, at: Date.now() - 60e3, refusedAt: Date.now() - 60e3 }; const claim = quietly(() => CLAIMS.at(w.dataDir).claim(w.id.A, ['plan:5h'], JSON.parse(fs.readFileSync(file, 'utf8')))), press = () => Promise.resolve(quietly(() => w.eng.claimPressTest(w.id.A, ['plan:5h'], { pressed: Object.freeze({ reqId: 1 }) })));
    const open = w.hold(), one = press(); await w.asked(); if (taken) quietly(() => w.am.ensureSessionPoolLink(w.P, w.sid, w.id.B, { why: 'pin' })); const first = taken ? (open(), await one) : await one; const atOnce = sent.length; if (!taken) open(); await w.landed(); await rest(w);
    const again = await press(); await w.landed(); await rest(w); return { claim: claim.ok || claim.code, first: first && first.code, why: first && first.why, atOnce, sent: sent.length, again: again && again.code, on: w.on() };
  };
  const t = await tries(QUICK), k = await tries(QUICK, { taken: true }), kx = await tries(engineOf(SOON(anchored(engText, "  if (end) behindPass(end.out, (how) => { if (how === 'superseded') notMoved(", "  if (false) behindPass(end.out, (how) => { if (how === 'superseded') notMoved(", 'a try whose move was taken over goes on')), 'try-goes-on'), { taken: true });
  ok(t.first === 'checking' && t.atOnce === 0 && t.sent === 1, 'the link takes longer than the press waits: «being checked», and its continue goes at the landing, once', t);
  ok(k.first === 'not-sent' && k.why === 'moved' && k.again !== 'joined', 'another write takes the place of the try\'s move: it is over, «not sent», and «Try again» tries again', k); ok(kx.again === 'joined', 'RED CONTROL (nobody ends it): «Try again» joins a try that goes nowhere, for ten minutes', kx);
}

passDiskBack();
report();
