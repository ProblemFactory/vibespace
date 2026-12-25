#!/usr/bin/env node
// test-typed-resume.mjs — A RESUME FLAG TYPED INTO THE EXTRA ARGUMENTS IS A RESUME (row B-eccc; lane bl-accounts). A person writes `--resume <id>` into New Session's row of extra arguments, or keeps it among the default ones in the settings: the program
// brings that conversation back, and nothing that keeps one program to a conversation was asked, so two could write it. Where the flag names the conversation by its whole id, the create takes the start as the Resume it is.
// The REAL page form, create, adapters and store of saved settings; nothing is spawned.
//   ① which conversation the typed words name, each program, PURE · ② one that runs: its window is handed back, each program · ③ one that does not: started once, its id known from the first moment, nothing of the new window saved with it
//   ④ a copy or a folder of its own asked for beside it, two presses at once, and a program outside VibeSpace, which nobody ends · ⑤ a start that has a conversation of its own, or begins a new one in a window's place: the flag goes · ⑥ what else was typed is the person's word, and stands where it was typed
//   ⑦ what the form left at its default (the browser profile, who pays) is no pick for that conversation, and a folder mistyped beside the flag holds nobody's Resume back
//   RED beside the legs: the same scene over a copy of the create that reads no such flag.
// Run: node scripts/test-typed-resume.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, J } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, say, cry, read, M, W, CWD, OPS, WC_REL, SP, INST, PICK, NAME, same, CID, world } from './stated-picks-world.mjs';
const { ok, report } = checker({ log: say, err: cry }), dict = async (l) => (await import(pathToFileURL(path.join(REPO, `src/lib/i18n-${l}.js`)).href)).default, ZH = await dict('zh'), JA = await dict('ja');
const UNREAD = M.load(WC_REL, anchored(read(WC_REL), "const typed = typeof adapter.typedResume === 'function' ?", "const typed = false && typeof adapter.typedResume === 'function' ?", 'the typed flag is not read'), 'typed-unread');
const times = (args, x) => args.filter((a) => a === x).length, behind = (args, f) => { const i = args.indexOf(f); return i < 0 ? null : args[i + 1]; };
/** one start: what was spawned, the window it opened, and the answer its page had. `H` = the create it goes through */
const go = async (w, frame) => {
  const sent = [], before = new Set(w.active.keys()), sp = await quiet(() => w.H.handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frame))));
  const [id, session] = [...w.active.entries()].find(([k]) => !before.has(k)) || [], no = sent.find((m) => m.type === 'error') || {};
  return { id: id || null, made: sent.find((m) => m.type === 'created') || null, session: session || {}, sp, args: (sp && sp.args) || [], env: (sp && sp.env) || {}, code: no.code || null, at: no.existingId || null, said: no.message || null, key: (no.i18n && no.i18n.key) || null };
};
const brief = (r) => ({ id: r.id, code: r.code, at: r.at, said: r.said, args: r.args.slice(-8) });
/** New Session's own form, with `extraArgs` in its row, sent by the page */
const formed = (w, extraArgs, rows = PICK) => w.pageCreate(w.form(rows, undefined, { extraArgs }));
const plain = (backend, mode, extraArgs, more = {}) => ({ type: 'create', backend, mode, cwd: CWD, reqId: 'r1', sessionName: NAME, accountId: 'subscription', extraArgs, ...more });
const runs = (w, backend, id, o = {}) => w.live('back-1', backend, { backendSessionId: id, ...(backend === 'claude' ? { claudeSessionId: id } : {}), ...o });

say('— ① WHICH CONVERSATION THE TYPED WORDS NAME, PURE');
{
  const U = CID(), V = CID(), SES = 'ses_0123abcdEFGH', names = (b, words, o) => { const r = W.registry.get(b).typedResume(words, o); return r && [r.id, r.args.join(' '), ...(r.copy ? ['copy'] : [])]; };
  const ways = [['--resume', U], [`--resume=${U}`], ['-r', U], [`-r${U}`]].map((x) => names('claude', x)), among = names('claude', ['--verbose', '--resume', U, '--model', 'opus']);
  ok(ways.every((x) => same(x, [U, ''])) && same(among, [U, '--verbose --model opus']), 'Claude Code: the flag in each of its spellings names it, and what else was typed stays', { ways, among });
  const copy = [names('claude', ['--resume', U, '--fork-session']), names('claude', ['--fork-session', `-r${U}`])];
  ok(copy.every((x) => same(x, [U, '', 'copy'])), '…and the program\'s own flag of a copy beside it is said', copy);
  const none = [[], ['--model', 'opus'], ['--resume'], ['--resume', 'the plan of May'], ['--resume', `${U}.jsonl`], ['--continue'], ['-c'], ['--from-pr', '12'], ['--resume', U, '--continue'], ['--resume', U, '--resume', V], ['--append-system-prompt', '--resume', U.slice(0, 8)], ['--append-system-prompt', `--resume=${U}`]].map((x) => names('claude', x));
  ok(none.every((x) => x === null), '…and nothing is named by a flag without an id, by a name or a piece of one, by «the last one», by a pull request, by two at once, nor by a word that is another flag\'s value', none);
  const T = { terminal: true }, cx = [['resume', U], ['--search', 'resume', U, '--oss'], ['-m', 'gpt-6', 'resume', '--yolo', U, 'go on']].map((x) => names('codex', x, T)), cxNone = [names('codex', ['resume', U]), ...[['resume', '--last'], ['resume', '--last', U], ['resume'], ['exec', 'resume', U], ['--oss', 'exec', 'resume', U], ['resume', 'the plan of May', U], []].map((x) => names('codex', x, T))];
  ok(same(cx, [[U, ''], [U, '--search --oss'], [U, '-m gpt-6 --yolo go on']]) && cxNone.every((x) => x === null), 'Codex: its word of a terminal, `resume` with an id, flags before it and between the two; a chat is no such line, and «the last one», a name, or another word of Codex\'s before it name none', { cx, cxNone });
  const oc = [['--session', SES], [`--session=${SES}`], ['-s', SES]].map((x) => names('opencode', x)), ocNone = [['--continue'], ['-c'], ['--session', SES, '--fork'], ['--session'], ['--session', 'a b']].map((x) => names('opencode', x));
  ok(oc.every((x) => same(x, [SES, ''])) && ocNone.every((x) => x === null), 'OpenCode: its flag, long and short; none where the program goes on with the last one, or makes a copy by itself', { oc, ocNone });
  const ag = [names('antigravity', ['--conversation', U]), names('antigravity', [`--conversation=${U}`, '--sandbox'])], agNone = [['--continue'], ['--conversation', U, '-c'], ['--conversation']].map((x) => names('antigravity', x));
  ok(same(ag, [[U, ''], [U, '--sandbox']]) && agNone.every((x) => x === null), 'Antigravity: its flag too', { ag, agNone });
}

say('— ② A CONVERSATION THAT RUNS: its own window is handed back, and nothing starts beside it');
{
  const press = async (create) => { const w = world({ create }), id = CID(); runs(w, 'claude', id); return { id, r: await go(w, await formed(w, `--resume ${id}`)) }; }, { r } = await press(), red = await press(UNREAD);
  ok(r.id === null && r.code === 'resume-already-live' && r.at === 'back-1', 'typed into New Session\'s form, a conversation that runs in a window here: the page is handed that window, as by a Resume of its row, and no program starts', brief(r));
  ok(red.r.id !== null && red.r.code === null && behind(red.r.args, '--resume') === red.id, 'RED, the flag is not read: a second program starts on the conversation that the first one writes', brief(red.r));
  const each = []; for (const [b, mode, words] of [['claude', 'terminal', (id) => `-r ${id}`], ['codex', 'terminal', (id) => `resume ${id}`], ['opencode', 'terminal', (id) => `--session ${id}`], ['opencode', 'chat', (id) => `--session ${id}`], ['antigravity', 'chat', (id) => `--conversation ${id}`]]) {
    const seen = []; for (const create of [undefined, UNREAD]) { const w = world({ create }), id = CID(); runs(w, b, id); const x = await go(w, plain(b, mode, words(id))); seen.push([x.code, x.at, x.id !== null]); }
    each.push([`${b} ${mode}`, ...seen]);
  }
  ok(each.every(([, now, was]) => same(now, ['resume-already-live', 'back-1', false]) && same(was, [null, null, true])), 'the same in Claude\'s own terminal, in Codex\'s, in OpenCode and in Antigravity (RED beside each: a second one starts)', each);
}

say('— ③ ONE THAT DOES NOT RUN: it is brought back once, by its id');
{
  const w = world(), id = CID(), key = `claude:${id}`, r = await go(w, await formed(w, `--verbose --resume ${id}`)), known = [r.session.claudeSessionId, r.session.backendSessionId];
  ok(r.id !== null && times(r.args, '--resume') === 1 && behind(r.args, '--resume') === id && times(r.args, '--verbose') >= 1 && known.includes(id), 'the program is started with the flag once and with what else was typed, and the hub knows from the first moment which conversation the window shows', { known, ...brief(r) });
  const again = await go(w, await formed(w, `--resume ${id}`)); ok(again.id === null && again.code === 'resume-already-live' && again.at === r.id, '…so the next press of the same start is handed that window, though the program has said nothing yet', brief(again));
  await w.cli({ id: r.id, session: r.session }).feed(w.init(id)); await quiet(async () => w.notify());
  ok(same(w.saved(key), {}) && w.nameOf(key) === null && SP.owes(r.session) === false, 'nothing that the form stated for a new session is saved with the older conversation: no model, no mode, no name', { saved: w.saved(key), name: w.nameOf(key), owes: SP.owes(r.session) });
  // …its name on the page: the form sends the folder's for a blank row, and the page saved it as that conversation's own
  const SAVES = (/else if \((name && name\.trim\(\) && !resumeId && [^\n]*)\) \{[^\n]*\n\s*\(this\._pendingCreateNames \?\?= /.exec(read('src/lib/session-lifecycle.js')) || [])[1] || 'null', called = (made, src = SAVES) => new Function('name', 'resumeId', 'terminalOnly', 'backend', 'ephemeral', 'msg', `return ${src}`)('the-folder', undefined, () => false, 'claude', false, made);
  const answered = async (words, name) => (await go(world(), await (async () => { const x = world(); return x.pageCreate(x.form(PICK, undefined, { extraArgs: words, name })); })())).made, blank = await answered(`--resume ${CID()}`, ''), given = await answered(`--resume ${CID()}`, 'my words'), fresh = await answered('--verbose', '');
  ok(called(blank) === false && called(given) === true && called(fresh) === true && called(blank, SAVES.replace('msg.nameFilled !== true && ', '')) === true, 'a blank name row: the older conversation keeps its name, or none; a name that was typed is its name where it has none, and a new session is called as before (RED: it is called by the folder of this start for good)', { blank: blank && blank.nameFilled, given: given && given.nameFilled, fresh: fresh && fresh.nameFilled, SAVES });
  const oc = await go(world(), plain('opencode', 'terminal', `-s ${id}`)), ag = await go(world(), plain('antigravity', 'chat', `--conversation ${id}`)), cx = await go(world(), plain('codex', 'terminal', `resume ${id}`));
  ok(times(oc.args, id) === 1 && behind(oc.args, '--session') === id && !oc.args.includes('-s') && ag.env.AGY_WEBUI_RESUME_ID === id && times(ag.args, id) === 0 && times(cx.args, 'resume') === 1 && times(cx.args, id) === 1 && [oc, ag, cx].every((x) => x.session.backendSessionId === id), 'OpenCode, Antigravity and Codex: each is told once, the way its own Resume tells it', { oc: brief(oc), ag: [ag.env.AGY_WEBUI_RESUME_ID || null, brief(ag)], cx: brief(cx) });
}

say('— ④ BESIDE IT A COPY OR A FOLDER OF ITS OWN, TWO AT ONCE, AND A PROGRAM OUTSIDE VIBESPACE');
{
  const beside = async (words, more, create) => { const w = world({ create }), id = CID(); runs(w, 'claude', id); return go(w, plain('claude', 'chat', `--resume ${id}${words}`, more)); }, refused = (x) => x.id === null && x.code === 'typed-resume-beside' && !!ZH[x.key] && !!JA[x.key] && x.said === x.key;
  const copy = await beside(' --fork-session'), copyRed = await beside(' --fork-session', {}, UNREAD), tree = await beside('', { worktree: true });
  ok(refused(copy) && copy.said.includes('Fork…') && copyRed.id !== null && !copyRed.args.includes('--fork-session'), 'the program\'s own flag of a copy typed beside it: nothing starts, and the person is told where a copy is made (RED: the copy is left out in silence, and the same conversation runs twice)', { copy: brief(copy), red: brief(copyRed) });
  ok(refused(tree) && tree.said.includes('Run in a git worktree') && tree.key !== copy.key, '«Run in a git worktree» ticked beside it: nothing starts, for a conversation that is brought back keeps its folder, and the window would say it runs in one', brief(tree));
  const twice = async (create) => { const w = world({ create }), id = CID(), sent = [[], []], frame = await formed(w, `--resume ${id}`);
    await quiet(() => Promise.all(sent.map((l) => w.H.handle({ readyState: 1, send: (t) => l.push(JSON.parse(t)) }, JSON.parse(J(frame)))))); return { windows: w.active.size, codes: sent.map((l) => (l.find((m) => m.type === 'error') || {}).code || null) }; }, two = await twice(), twoRed = await twice(UNREAD);
  ok(two.windows === 1 && same([...two.codes].sort(), [null, 'resume-already-live'].sort()) && twoRed.windows === 2, 'two such starts in the same moment: one program, and the other press is handed its window (RED: two programs)', { two, twoRed });
  const looked = async (frame, { create, says = '' } = {}) => { const asked = [], hosts = { get: () => null, list: () => [], deviceBounded: async () => ({ runCmd: async (_sh, a) => { asked.push(String(a[1])); return { stdout: says }; } }) }, w = world({ create, held: { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort })[k], hosts } });
    const r = await go(w, frame); return { started: r.id !== null, code: r.code, said: r.said, asked, kills: asked.map((x) => x.startsWith('kill() { [ "$1" = -0 ] || set -- -0 "$2"; command kill "$@"; }\nnode() { ')) }; }, id = CID(), F = plain('claude', 'chat', `--resume ${id}`), look = await looked(F), bare = await looked(plain('claude', 'chat', '')), deaf = await looked(F, { create: UNREAD });
  const few = (x) => ({ started: x.started, code: x.code, asked: x.asked.length, kills: x.kills });
  ok(look.started && look.asked.length === 1 && look.asked[0].includes(id) && bare.started && bare.asked.length === 0 && deaf.started && deaf.asked.length === 0, 'before it starts, the machine is asked for a program that still writes this conversation, in a terminal outside VibeSpace too (RED: nobody asks)', { look: few(look), bare: few(bare), deaf: few(deaf) });
  const ENDS = M.load(WC_REL, anchored(read(WC_REL), "sweepOpts: typedHere ? (h) => ({ ...sweepOpts(h), look: true }) : sweepOpts,", 'sweepOpts,', 'a typed flag ends whoever writes it'), 'typed-ends');
  const held = await looked(F, { says: 'SWEPT:4321' }), heldRed = await looked(F, { says: 'SWEPT:4321', create: ENDS }), pressed = await looked(plain('claude', 'chat', undefined, { resume: true, resumeId: id }), { says: 'SWEPT:4321' });
  ok(held.started === false && held.code === 'resume-writer-unproven' && held.said.includes('4321') && same(held.kills, [true]), '…and one that does is left running: the start is refused, and the person is told which program it is', { ...few(held), said: held.said });
  ok(heldRed.started && same(heldRed.kills, [false]) && pressed.started && same(pressed.kills, [false]), 'RED, it goes as a pressed Resume does: that program is ended and nobody was asked (a Resume of a stopped row stays as it was)', { red: few(heldRed), pressed: few(pressed) });
}

say('— ⑤ A START THAT HAS A CONVERSATION OF ITS OWN, OR BEGINS A NEW ONE: the typed flag goes');
{
  const own = async (create) => { const w = world({ create }), [X, Y] = [CID(), CID()]; w.extraArgs = `--verbose --resume ${X}`; runs(w, 'claude', X); const P = w.page();
    await quiet(() => P.app.resumeSession(Y, CWD, NAME, { mode: 'chat', backend: 'claude', backendSessionId: Y })); return { X, Y, r: await go(w, P.creates[0]) }; }, o = await own(), red = await own(UNREAD);
  ok(o.r.id !== null && times(o.r.args, '--resume') === 1 && behind(o.r.args, '--resume') === o.Y && !o.r.args.includes(o.X) && times(o.r.args, '--verbose') >= 1, 'the flag stands among the default arguments of the settings, and a person resumes another conversation: that one comes back, alone', brief(o.r));
  ok(red.r.args.includes(red.X) && red.r.args.includes(red.Y), 'RED, the flag is not read: the program is handed both, and may bring back the one that runs already', brief(red.r));
  const anew = async (create) => { const w = world({ create }), X = CID(); OPS.noteRun(w.active, 'sess-8-1', { backend: 'claude', mode: 'terminal', host: null, name: NAME, claudeSessionId: null, backendSessionId: null, _startAs: { permissionMode: 'plan', extraArgs: `--verbose --resume ${X}` } });
    return { X, r: await go(w, plain('claude', 'terminal', undefined, { startsOver: 'sess-8-1' })) }; }, n = await anew(), nRed = await anew(UNREAD);
  ok(n.r.id !== null && !n.r.args.includes('--resume') && !n.r.args.includes(n.X) && n.r.args.includes('--verbose') && nRed.r.args.includes(nRed.X), 'a Restart that begins a NEW conversation in the place of a terminal once started with the flag: it begins one (RED: the older one is brought back)', { now: brief(n.r), red: brief(nRed.r) });
}

say('— ⑥ WHAT ELSE WAS TYPED is the person\'s word for this start');
{
  const DEAR = '--dangerously-skip-permissions', UNSAID = M.load(WC_REL, anchored(read(WC_REL), 'typedHere = data._typedHere = !!typed', 'typedHere = !!typed', 'whose words they are is not said'), 'typed-not-said');
  const kept = async (create, own = '') => { const w = world({ create, held: { harnessDeclares: (b, k) => ['defaultModel', 'defaultEffort', 'defaultExtraArgs'].includes(k), harnessSetting: (b, k) => ({ defaultModel: INST.model, defaultEffort: INST.effort, defaultExtraArgs: own })[k] } }), id = CID(), key = `claude:${id}`;
    OPS.provide({ userState: () => w.state() }); w.R.savePicks([{ key, config: { permission: 'plan', permissionByHand: 'plan' } }]); const r = await go(w, plain('claude', 'chat', `--resume ${id} ${DEAR}`)); return { skip: r.args.includes(DEAR), started: r.id !== null }; };
  const typed = await kept(), red = await kept(UNSAID), dflt = await kept(undefined, DEAR); ok(typed.started && typed.skip && red.started && !red.skip, 'a permission argument typed beside the flag stands, though a stricter mode was picked for that conversation once (RED: read as one of the instance\'s own, it is left out, and the notice says «default extra args»)', { typed, red });
  ok(dflt.started && !dflt.skip, '…and one that stands in the settings\' own default arguments gives way to that mode, as at any Resume', dflt);
  const CX = 'src/adapters/codex.js', id = CID(), line = async (mod) => { const A = mod || require('../' + CX); return new A.CodexAdapter({ codexCmd: 'codex' }).buildSessionArgs({ mode: 'terminal', cwd: CWD, resumeId: id, extraArgs: ['--search', 'go on'] }).args; };
  const now = await line(), was = await line(M.load(CX, anchored(read(CX), "[...(resumeId ? ['resume', ...commonArgs, resumeId] : commonArgs), ...extraArgs]", "resumeId ? ['resume', ...commonArgs, ...extraArgs, resumeId] : [...commonArgs, ...extraArgs]", 'the words before the id'), 'codex-words-first'));
  ok(now[0] === 'resume' && same(now.slice(-3), [id, '--search', 'go on']) && same(was.slice(-3), ['--search', 'go on', id]), 'Codex reads the first word that is no flag as the conversation: its id stands before what was typed, and a prompt typed behind the id is one (RED: it would look for a conversation called «go on»)', { now, was });
}
say('— ⑦ WHAT THE FORM LEFT AT ITS DEFAULT, AND A FOLDER MISTYPED: neither is that conversation\'s from then on');
{
  // the end of a run whose program found no such conversation, as the hub stamps it (the lines run as written)
  const SS = read('src/server/session-stdout.js'), from = SS.indexOf("    const { typedRun } = require('./conversation-ops.js'), neverHad ="), PIECE = SS.slice(from, SS.indexOf("    if (death) global.__vsEvent?.('cli-death'", from));
  const notFound = (w, r) => { new Function('exitReason', 'session', 'noConvoRef', 'console', 'require', PIECE)('no_conversation', r.session, w.H.noConvo, { warn() { } }, () => require('../src/server/conversation-ops.js')); w.active.delete(r.id); };
  const UNMARKED = M.load(WC_REL, anchored(read(WC_REL), "if (typedHere) require('./server/conversation-ops.js').typedRun.begins(session);", '', 'a typed start is stamped as any other'), 'typed-stamped'), MEETS = M.load(WC_REL, anchored(read(WC_REL), '!data.ignoreNoConvo && !typedHere) {', '!data.ignoreNoConvo) {', 'a typed start meets the stamp'), 'typed-meets');
  const lost = async (create) => { const w = world({ create }), id = CID(), row = () => go(w, plain('claude', 'chat', undefined, { resume: true, resumeId: id })), flag = () => go(w, plain('claude', 'chat', `--resume ${id}`)), out = [];
    for (const start of [flag, flag, row]) { const r = await start(); out.push(r.code || 'started'); if (r.id) notFound(w, r); }
    out.push((await row()).code || 'started', (await flag()).code || 'started'); return out; };
  const l = await lost(), lStamp = await lost(UNMARKED), lMeets = await lost(MEETS), NO = 'no-convo-breaker', YES = 'started';
  ok(same(l, [YES, YES, YES, NO, YES]), 'started in a folder that does not hold it, the program finds no such conversation: the folder is corrected and Create pressed again, and it starts; that conversation\'s own row is not held back either. A row\'s Resume that ends so is, as before, and a typed start is not, for it states its folder itself', l);
  ok(same(lStamp, [YES, YES, NO, NO, YES]) && same(lMeets, [YES, YES, YES, NO, NO]), 'RED, a typed start stamped as any other: the row is refused for ten minutes for a folder mistyped elsewhere; or one that meets the stamp: the form has no way past it', { lStamp, lMeets });
  // …nor is that end the conversation's last run: its record would name the folder and the account of a start that never had it, in the place of the one that did (the real teardown: scripts/test-exited-by-itself.mjs)
  const KEEPS = ['if (cleanupOnExit && session.sockName && (!byItself || neverHad)) deleteSessionMeta(session.sockName);', 'if (session.sockName && !session.host && !neverHad) {'];
  ok(from > 0 && KEEPS.every((x) => SS.split(x).length === 2), 'such an end is kept as nobody\'s last run: its own record goes at once, and the older one of that conversation stands (the lines read)');
  // …nor does the end a person gives it in its first moments, a window's close too: it would say that this conversation was ended, in that folder, on that account
  const OP = 'src/server/conversation-ops.js', SAME = M.load(OP, read(OP), 'ops-same', { same: true }), KEPT = M.load(OP, anchored(read(OP), 'if (typedRun.unproven(s)) { const DW', 'if (false) { const DW', 'its end is kept as any other'), 'ops-kept'), BR = require('../src/server/boot-restore.js'), stood = BR.keptRecordOf;
  const closed = async (O, typed, buffer, older = null) => { const act = new Map(), kept = [], id = CID(), s = { sockName: 'cw-9-1793800000009', backend: 'claude', mode: 'chat', cwd: CWD, name: NAME, claudeSessionId: id, backendSessionId: id, clients: new Map(), buffer }; act.set('sess-9', s);
    O.provide({ activeSessions: act, endSession: async () => { act.delete('sess-9'); return { ok: true }; }, keepEnded: async (sock, m, by) => { kept.push([sock === s.sockName ? 'its own' : sock, m.cwd === CWD ? 'here' : m.cwd, m.accountId, by.kind]); return null; } }); BR.keptRecordOf = async (k) => (older && k === 'claude:' + id ? { sockFile: 'cw-1-1', id, meta: { backend: 'claude', cwd: '/older', accountId: 'sub-a1', ...older } } : null); if (typed) O.typedRun.begins(s); try { await quiet(() => O.endConversation({ sessionId: 'sess-9' }, { kind: 'human' })); } finally { BR.keptRecordOf = stood; } return [act.size, ...kept]; };
  const OWNEND = [0, ['its own', 'here', null, 'person']], ends = [await closed(SAME, true, ''), await closed(SAME, true, 'x'.repeat(40000)), await closed(SAME, false, '')], endRed = await closed(KEPT, true, '', {}), over = [await closed(SAME, true, '', {}), await closed(SAME, true, '', { stopReason: 'exited-by-itself' }), await closed(SAME, true, 'x'.repeat(40000), {})];
  ok(same(ends, [[0], OWNEND, OWNEND]) && same(endRed, OWNEND), 'a person closes such a window in its first moments: nothing is kept in the place of what stands of that conversation; one that ran, and a row\'s Resume, are kept as ended by that person (RED: this one too)', { ends, endRed });
  ok(same(over, [[0, ['cw-1-1', '/older', 'sub-a1', 'person']], [0], OWNEND]), '…and where the record that stands would let a waiting message start that conversation, for VibeSpace\'s own restart had stopped it, the end is written on that one, in its folder and on its account: nothing starts what a person has just closed; one that waits for a person anyway stays as it is', over);
  // the browser profile: what the create judges the pin by, and the ladder it goes through
  const BP = require('../src/browser-profiles.js'), FILLED = M.load(WC_REL, anchored(read(WC_REL), "if (typedHere && ['task-group', 'instance'].includes(", "if (false && ['task-group', 'instance'].includes(", 'the default filled in is taken for a pick'), 'typed-filled');
  const pin = async (origin, create, words = (id) => `--resume ${id}`) => { const w = world({ create }), frame = plain('claude', 'chat', words(CID()), { browserProfileId: 'bp-form', spawnOriginHint: { browserProfile: origin } }); await quiet(() => w.H.handle({ readyState: 1, send() { } }, frame)); const p = BP.pinForCreate({ explicit: frame.browserProfileId || '', prior: 'bp-its-own', instanceDefault: 'bp-form', resume: !!frame.resume }); return [p.value, p.origin].join(); };
  const pins = [await pin('instance'), await pin('task-group'), await pin('chosen'), await pin('instance', undefined, () => '--verbose')], pinRed = await pin('instance', FILLED);
  ok(same(pins, ['bp-its-own,conversation', 'bp-its-own,conversation', 'bp-form,chosen', 'bp-form,chosen']) && pinRed === 'bp-form,chosen', 'the browser profile that the form filled in as the default is no pick: that conversation keeps its own (RED: it is said as one, and pinned to it for good). One picked by hand is the person\'s word, and a new session\'s start is as it was', { pins, pinRed });
  // who pays, with the account row at «Default» and that conversation last run on another account
  const SESS = require('../src/routes/sessions.js'), was = SESS.heldAccountOfNow, LASTPAYS = M.load(WC_REL, anchored(read(WC_REL), 'if (held && held.accountId && (!typedHere || ', 'if (held && held.accountId && (true || ', 'the account it ran on last pays'), 'typed-last-pays');
  const pays = async (backend, words, more = {}, create) => { SESS.heldAccountOfNow = async () => ({ accountId: 'sub-a1' }); try { return (await go(world({ create }), plain(backend, 'chat', words(CID()), { accountId: undefined, ...more }))).session._accountId || null; } finally { SESS.heldAccountOfNow = was; } }, F = (id) => `--resume ${id}`;
  const who = [await pays('claude', F), await pays('claude', () => undefined, { resume: true, resumeId: CID() }), await pays('claude', F, { accountId: 'pool-p1' }), await pays('antigravity', (id) => `--conversation ${id}`)], whoRed = await pays('claude', F, {}, LASTPAYS);
  ok(same(who, ['sub-b2', 'sub-a1', 'pool-p1', 'sub-a1']) && whoRed === 'sub-a1', '«Default» in the form is the account a new session takes, and one picked there pays; a row\'s Resume goes on with the account that conversation ran on last, and so does a program whose conversations live in one account\'s store (RED: the form says «Default», and another account pays)', { who, whoRed });
  // …a default whose account was removed: a new session is refused by name, and so is this start
  const GAP = { ...W.accounts, resolveForSpawn: (id, ...m) => { if (!id) throw new Error('unknown account: sub-gone'); return W.accounts.resolveForSpawn(id, ...m); } }, SWAPPED = M.load(WC_REL, anchored(read(WC_REL), 'if (data.resumeId && !formPays && ', 'if (data.resumeId && ', 'a removed default is the login of the machine'), 'typed-gap');
  const GONE = { ...W.accounts, resolveForSpawn: () => { throw new Error('unknown account: sub-gone'); } };
  const gap = async (create, words = `--resume ${CID()}`, more = {}, accounts = GAP) => { const r = await go(world({ create, accounts }), plain('claude', 'chat', words, { accountId: undefined, ...more })); return [r.id !== null, (/the (default|picked) account was removed — pick another account in the New Session form/.exec(r.said || '') || [])[1] || null]; }, gaps = [await gap(), await gap(undefined, '--verbose'), await gap(undefined, undefined, { accountId: 'sub-b2' }, GONE), await gap(undefined, undefined, { extraArgs: '', resume: true, resumeId: CID(), accountId: 'sub-b2' }, GONE), await gap(SWAPPED)];
  ok(same(gaps.slice(0, 3), [[false, 'default'], [false, 'default'], [false, 'picked']]) && gaps[3][1] === null && same(gaps[4], [true, null]), 'the default account was removed, or the one picked in the form: nothing starts, and the person is told to pick another in the form, as for a new session; a row\'s Resume has its own words (RED: the start goes on the machine\'s own login)', gaps);
  // …and whose word its model is: the account that the form names is not taken for the one that conversation ran on
  const FS = require('../src/server/fork-start.js'), judge = FS.staysBehind, LAID = M.load(WC_REL, anchored(read(WC_REL), 'const saysWho = !!data.accountId || typedHere;', 'const saysWho = !!data.accountId;', 'the payer is taken for the last run\'s'), 'typed-named');
  const asked = async (more, words, create) => { const q = []; FS.staysBehind = async (x) => { q.push(x.named); return { as: '', note: '' }; }; try { await go(world({ create }), plain('claude', 'chat', words, { accountId: undefined, model: 'mirror-1', spawnOriginHint: { model: 'chosen' }, ...more })); } finally { FS.staysBehind = judge; } return q.join(); };
  const names = [await asked({}, `--resume ${CID()}`), await asked({ resume: true, resumeId: CID() }), await asked({}, `--resume ${CID()}`, LAID)];
  ok(same(names, ['true', 'false', 'false']), 'whose word the model is, is asked with the payer named by the form, as where a person moved the conversation; at a row\'s Resume nobody named one (RED: a provider\'s model goes along to a login that does not have it)', names);
}
report();
