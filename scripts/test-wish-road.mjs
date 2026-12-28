#!/usr/bin/env node
// A PICKED MODEL OR EFFORT IS A WISH THAT STANDS (row B-54e3's follow, 主开发 r15374 (9), r15421, lane bl-jobs). A model picked on a bridge that
// forwards nothing was saved and shown while the program ran on the old one; between two bridges of the re-attach ladder its line was never
// written, and an effort was not even saved. The scenes drive src/server/press-road.js `pressWish` and the page's own two frames out of
// src/ws-handler.js with the real parts of scripts/lib/bridge-world.mjs. The automatic continue, which waits nowhere: test-continue-road.
//   ① a bridge that spoke: written at once, nothing said; read ⇒ off the road
//   ② none connects: ONE heal, then said once, and it goes at a later connect however late; the last pick alone
//   ③ the order: an effort put back to automatic in front of its model, one picked afterwards behind it; a model that takes a waiting model's
//      place takes its PLACE; a program that starts anew at each line (agy) never meets a pair its CLI refuses
//   ④ written and not read, twice: it stays, no second heal, and goes at the next connect; a later pick goes behind it
//   ⑤ the ladder: pressed between two bridges, and after it stopped; nobody looks after a pick that was told; an attach that waits, one that
//      failed, an end; the page's own frames with a dead bridge and with none; a Terminate pressed while the ladder runs
//   ⑥ the page: one line, the running line stays
//   ⑦ the wiring and the words
// RED CONTROLS: copies of the product with ONE edit.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, read, realTimeout, sleep, until, HEAL_MS, journal, giveConsoleBack, bridge, spawned, setNextBridge, ROAD, PRESS, SS, REAL, copyOf, conv, reads, refuses, cut } from './lib/bridge-world.mjs';

const { ok, report } = checker();
/** a later bridge, opened by nobody's look: the hub's own (a wake, the ladder) */
const later = (w) => { const b = w.on(bridge({ prog: w.prog })); b.connect(); return b; };
const wsReq = createRequire(path.join(REPO, 'src/ws-handler.js'));
/** THE PAGE'S TWO FRAMES, through the ws cases' own text. `saved` = the conversation's record as they write it. */
const CASES = cut(read('src/ws-handler.js'), "        case 'set-model': {", '        // the response style of a run, and all else that a page sends');
const pageOf = (w, { src = CASES, adapter = w.K.adapter } = {}) => {
  const saved = {}, out = [];
  w.s.sockName = path.basename(w.sock);
  const run = new Function('data', 'activeSessions', 'adapterRegistry', 'readSessionMeta', 'writeSessionMeta', 'broadcastActiveSessions', 'broadcastToSession', 'ws', 'ctx', 'ConversationOps', 'require', `switch (data.type) {\n${src}\n}`);
  const send = (data) => run({ sessionId: w.id, ...data }, w.act, { get: () => adapter }, () => ({ ...saved }), (n, m) => { Object.assign(saved, m); return Promise.resolve(true); }, () => { }, () => { }, { send: (x) => out.push(JSON.parse(x)) }, {}, wsReq('./server/conversation-ops.js'), (p) => (p.endsWith('press-road.js') ? w.K.PR : wsReq(p)));
  return { saved, model: (model) => send({ type: 'set-model', model }), effort: (effort) => send({ type: 'set-effort', effort }), refusals: () => out.filter((f) => f.type === 'error').length };
};

console.log('— ① a bridge that spoke —');
{
  const w = conv(); await sleep(2); w.pick('model', 'm-one'); const at = w.lines(); await sleep(HEAL_MS);
  ok(at === 'm-one' && w.lines() === 'm-one' && w.codes() === '' && spawned.length === 0, 'written at the press, once; read, so nothing waits and nothing is said', { at, lines: w.lines(), told: w.told() });
  later(w); await sleep(4);
  ok(w.lines() === 'm-one', 'and a later bridge gets nothing of it'); w.done();
}

console.log('— ② no bridge connects: it stands —');
const standing = async (K, bound = 2500) => {
  const w = conv(K); w.deaf(); w.pick('model', 'm-one');
  await until(() => w.codes() !== '', bound);
  const at = { codes: w.codes(), heals: spawned.length, words: w.frames.filter((f) => f.type === 'error').map((f) => f.message).join() };
  await sleep(HEAL_MS * 2);   // much later than any look: nobody looks after it any more
  const quiet = { codes: w.codes(), heals: spawned.length };
  w.pick('model', 'm-two'); w.pick('model', 'm-three'); later(w); await sleep(4); w.done();
  return { at, quiet, lines: w.lines(), end: w.codes() };
};
{
  const x = await standing(REAL);
  ok(x.at.codes === 'model-waits' && x.at.heals === 1 && x.at.words === REAL.PR.WISHES.model.words, 'one heal, then every window is told once that the model goes with the next connection', x.at);
  ok(x.quiet.codes === 'model-waits' && x.quiet.heals === 1, 'then it waits in silence: no further heal, not said again', x.quiet);
  ok(x.lines === 'm-three' && x.end === 'model-waits', 'at the next connect the last pick alone goes', x);
  const red = await standing(copyOf('given-up', { [PRESS]: [['keeps: true, inPlace:', 'keeps: false, inPlace:']] }), HEAL_MS * 4);
  ok(red.at.codes === '' && red.at.heals === 1, 'RED (given up as a Stop is): nobody hears that it waits, the chip shows a model the program does not run', red);
  const w = conv(); w.deaf(); w.pick('model', 'm-one'); await until(() => w.codes() !== '', 2500); later(w); await sleep(4);
  ok(w.lines() === 'm-one', 'one that waited alone goes at the next connect too, however late', w.lines()); w.done();
}

console.log('— ③ an effort the new model does not take —');
{
  const order = async (K) => {
    const w = conv(K); w.deaf(); w.pick('effort-reset', ''); w.pick('model', 'm-one'); w.pick('model', 'm-two'); w.pick('effort', 'high'); later(w); await sleep(4); w.done();
    return { lines: w.lines(), sent: w.s.pty.written.filter((l) => /apply_flag_settings/.test(l)).map((l) => String(JSON.parse(l).request.settings.effortLevel)).join() };
  };
  const x = await order(REAL);
  ok(x.lines === 'effort,m-two,effort' && x.sent === 'null,high', 'put back to automatic in front of the model that took the first pick\'s place, the person\'s effort behind both', x);
  const red = await order(copyOf('one-place', { [PRESS]: [['slot: kind, id,', "slot: 'model', id,"]] }));
  ok(red.lines === 'effort' && red.sent === 'high', 'RED (one place for all three): the model never goes', red);
  const alone = conv(); alone.deaf(); alone.pick('effort-reset', ''); alone.pick('model', 'm-one'); await until(() => alone.codes() !== '', 2500); await sleep(4);
  ok(alone.codes() === 'model-waits', 'waiting together: the model\'s sentence alone is said', alone.codes()); alone.done();
  const eff = conv(); eff.deaf(); eff.pick('effort', 'high'); await until(() => eff.codes() !== '', 2500);
  ok(eff.codes() === 'effort-waits', 'an effort alone has its own', eff.codes()); eff.done();
  // row B-b79a: a message typed between two picks runs in the first of them, a model as an effort that is put back
  const between = async (K, kind, one, then, two) => { const w = conv(K), b = w.on(bridge({ prog: w.prog, slow: true })); w.pick(kind, one); w.type('go on'); w.pick(then, two); b.connect(); await until(() => w.lines().split(',').length > 2, 1500); w.done(); return w.lines(); };
  const [bm, be, rm, re] = await Promise.all([between(REAL, 'model', 'm-one', 'model', 'm-two'), between(REAL, 'effort', 'high', 'effort-reset', ''),
    between(copyOf('the-last-alone', { [PRESS]: [["inPlace: kind === 'model', each: true, ahead:", "inPlace: kind === 'model', ahead:"]] }), 'model', 'm-one', 'model', 'm-two'), between(copyOf('taken-off-all-the-same', { [PRESS]: [["if (reset && !typedBehind(session, 'effort', deps.road)) dropPress(", 'if (reset) dropPress(']] }), 'effort', 'high', 'effort-reset', '')]);
  ok(bm === 'm-one,user,m-two' && be === 'effort,user,effort', 'a message typed between two picks: each stands where it was made, so it runs in the first', { bm, be });
  ok(rm === 'user,m-two' && re === 'user,effort', 'RED (the last pick alone; the effort taken off all the same): the message runs in what stood before both', { rm, re });
  const place = async (K) => { const w = conv(K); w.deaf(); w.pick('model', 'm-one'); w.pick('effort', 'high'); w.pick('model', 'm-two'); later(w); await sleep(4); w.done(); return w.lines(); };
  const kept = await place(REAL), last = await place(copyOf('at-the-end', { [ROAD]: [['const no = older && inPlace && !kept.includes(older) ? older.no : ahead', 'const no = ahead']] }));
  ok(kept === 'm-two,effort', 'a model, an effort, another model in one dead window: the second model takes the first one\'s place, the effort stays behind it', kept);
  ok(last === 'effort,m-two', 'RED (it goes to the end): the effort meets the program in front of the model it was picked for', last);
  const efforts = async (K) => { const w = conv(K); w.deaf(); w.pick('effort', 'low'); w.pick('model', 'm-one'); w.pick('effort', 'high'); later(w); await sleep(4); w.done(); return w.lines(); };
  const behind = await efforts(REAL), front = await efforts(copyOf('every-pick-in-place', { [PRESS]: [["inPlace: kind === 'model',", 'inPlace: true,']] }));
  ok(behind === 'm-one,effort', 'an effort, a model, another effort: the second effort is for that model and goes behind it', behind);
  ok(front === 'effort,m-one', 'RED (an effort takes the first one\'s place too): it goes in front of the model it was judged for', front);
}
{
  // agy: its wrapper starts the CLI anew at each line, and a model whose slug names its thinking level takes no other effort beside it
  const EV = wsReq('./effort-verdict.js'), { ui } = wsReq('./harnesses').get('antigravity'), agy = new (wsReq('./adapters/agy.js').AgyAdapter)({});
  const PLAIN = 'gemini-4-carbon', FIXED = 'gemini-4-carbon-low';
  const pairs = async (K, had, picks, src = CASES) => {
    const w = conv(K, { backend: 'antigravity', acks: 'plain' }), page = pageOf(w, { src, adapter: agy }), now = { model: PLAIN, effort: had }, starts = [], refused = [];
    Object.assign(w.s, { _spawnModel: PLAIN, _effort: had || null });
    reads(w, (f) => {
      if (f.type === 'set-model') now.model = f.model; else if (f.type === 'set-effort') now.effort = f.effort || ''; else return;
      const pair = `${now.model} ${now.effort || 'automatic'}`; starts.push(pair);
      if (EV.resetsOnModelChange(EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), ...now }))) refused.push(pair);
    });
    w.deaf(); for (const [kind, v] of picks) page[kind](v); later(w); await sleep(4); w.done();
    return { starts: starts.join(', '), refused: refused.join(', '), effort: w.s._effort, said: page.refusals() };
  };
  const taken = [['model', PLAIN], ['effort', 'high'], ['model', FIXED]], auto = [['model', PLAIN], ['effort', ''], ['model', FIXED]];
  const a = await pairs(REAL, '', taken), b = await pairs(REAL, 'high', auto);
  ok(a.refused === '' && a.starts === `${PLAIN} automatic, ${FIXED} automatic` && a.effort === null && a.said === 0, 'an effort no program has read, then a model that fixes its own: that effort never goes', a);
  ok(b.refused === '' && b.starts === `${PLAIN} automatic, ${FIXED} automatic` && b.said === 0, 'the effort put back to automatic by the person, then such a model: the program is on automatic before it meets the model', b);
  const ra = await pairs(copyOf('the-effort-stays', { [PRESS]: [["  if (reset && !typedBehind(session, 'effort', deps.road)) dropPress(session, 'effort');\n", '']] }), '', taken);
  ok(ra.refused === `${FIXED} high`, 'RED (the unread effort stays on the road): the program is started on a pair its CLI refuses, and the conversation ends', ra);
  const rb = await pairs(REAL, 'high', auto, anchored(CASES, "data.effort ? 'effort' : 'effort-reset'", "'effort'", 'automatic is any effort'));
  ok(rb.refused === `${FIXED} high`, 'RED (automatic goes as any effort does, behind the model): the same refused pair', rb);
}

console.log('— ④ written, and not read —');
{
  const w = conv(REAL, { acks: null }); await sleep(2); w.pick('model', 'm-one');
  await until(() => spawned.length > 0, 1500); spawned[0].connect(); const twice = w.lines();
  await until(() => w.codes() !== '', 2500); await sleep(HEAL_MS * 2);
  ok(twice === 'm-one,m-one' && w.codes() === 'model-waits' && spawned.length === 1, 'not read twice: it waits, said once, and nobody heals for it again', { twice, codes: w.codes(), heals: spawned.length });
  w.prog.acks = 'named'; later(w); await sleep(4); const third = w.lines(); later(w); await sleep(4);
  ok(third === 'm-one,m-one,m-one' && w.lines() === third && w.codes() === 'model-waits', 'the next bridge takes it; read there, it goes to no other', { third, end: w.lines() }); w.done();
  const behind = async (K) => {
    const v = conv(K, { acks: null }); await sleep(2); v.pick('model', 'm-one'); await until(() => spawned.length > 0, 1500); spawned[0].connect(); await until(() => v.codes() !== '', 2500);
    const n = v.prog.lines.length; v.prog.acks = 'named'; v.pick('effort', 'high'); await sleep(4); v.done();
    return v.lines().split(',').slice(n).join();
  };
  const x = await behind(REAL), red = await behind(copyOf('past-the-waiting', { [ROAD]: [['if (!keeps || !standing(session).length) { write(); return; }', 'write(); return;']] }));
  ok(x === 'm-one,effort', 'an effort picked on the bridge that stands takes the model that waits along, in front of it', x);
  ok(red === 'effort', 'RED (written alone): it reaches the program in front of the model it was picked for', red);
}

console.log('— ⑤ the ladder, the end —');
{
  const w = conv(); w.first.end(); await until(() => !!w.s._ladder && !w.s.pty, 500);
  const takes = REAL.PR.takesWish(w.s); w.pick('model', 'm-one'); await until(() => spawned.length === 1, 1000); spawned[0]?.connect(); await sleep(4);
  ok(takes && w.lines() === 'm-one' && w.codes() === '', 'picked between two bridges: it goes at the ladder\'s connect (the release wrote nothing, its chip showed the pick)', { takes, lines: w.lines() }); w.done();
  const g = conv(); setNextBridge(() => { const b = bridge({ prog: g.prog }); realTimeout(() => b.end(), 1); return b; });
  g.first.end(); await until(() => !!g.s._ladder && !g.s.pty, 500); await until(() => g.s._ladder && g.s._ladder.stopped, 4000);
  g.pick('model', 'm-one'); g.pick('model', 'm-two');
  ok(g.codes() === 'model-not-told,model-not-told' && g.lines() === '' && g.frames.filter((f) => f.type === 'error').every((f) => f.message === REAL.PR.WISHES.model.cut.words), 'the ladder stopped: each press is told that the program was not, and to pick it again', g.codes()); g.done();
  const d = conv(), dead = d.deaf(); d.pick('model', 'm-one'); fs.rmSync(d.sock, { force: true }); dead.end({ exitCode: 0 }); await sleep(4);
  ok(d.codes() === '' && d.lines() === '' && !REAL.PR.takesWish({ mode: 'chat' }) && !REAL.PR.takesWish(null), 'the process ended: nothing waits, nothing is said; a conversation with no road takes no pick', d.told()); d.done();
  // A PICK THAT WAS TOLD IS LOOKED AFTER BY NOBODY: the detector's own wait, counted
  const sped = globalThis.setTimeout; let looks = 0; globalThis.setTimeout = (f, ms, ...a) => { if (ms === REAL.IR.STDIN_QUIET_MS) looks++; return sped(f, ms, ...a); };
  const told = async (K, first = () => { }) => {
    const v = conv(K); first(v); if (v.s.pty !== v.first) await until(() => v.codes() !== '', 2500);
    refuses(v); v.s.pty.end(); await until(() => !!v.s._ladder && !v.s.pty, 500); if (!v.codes()) v.pick('model', 'm-one');
    await until(() => v.s._ladder && v.s._ladder.stopped, 4000); await sleep(HEAL_MS); const n = looks; await sleep(HEAL_MS); v.done();
    return { codes: v.codes(), looks: looks - n };
  };
  const once = await told(REAL), twice = await told(REAL, (v) => { v.deaf(); v.pick('model', 'm-one'); });
  ok(once.codes === 'model-not-told' && once.looks === 0, 'picked between two bridges, then the ladder stops: one line, and no look is armed any more', once);
  ok(twice.codes === 'model-waits,model-not-told' && twice.looks === 0, 'one that was told to wait hears it when no connection will come, once', twice);
  const loops = await told(copyOf('looks-for-ever', { [ROAD]: [['waits(session, a) && !a.said, heal:', 'waits(session, a), heal:']] }));
  ok(loops.looks > 0, 'RED (a told pick is still looked after): a look every few seconds, as long as the hub runs', loops);
  globalThis.setTimeout = sped;
  // THE LADDER'S OWN TIMER UNDER AN END (主开发 r15447): armed before the person's Terminate, it fires while the end is under way, or on a row that
  // was ended and is not proven gone (the marks as src/ws-handler.js endSessionBody writes them)
  const under = async (K, marks) => {
    const v = conv(K); v.first.end(); const ladder = !!v.s._ladder && !v.s.pty; Object.assign(v.s, marks); await sleep(HEAL_MS); const opened = spawned.length;
    if (marks._ending) { Object.assign(v.s, { _ending: null, _endState: null }); await until(() => spawned.length > opened, 1000); }   // an end that broke clears both (endSessionSettled)
    const x = { ladder, opened, then: spawned.length - opened }; v.done(); return x;
  };
  const way = { _ending: new Promise(() => { }), _endState: 'ending' }, left = { _ending: null, _endState: 'not-proven-gone' };
  const u1 = await under(REAL, way), u2 = await under(REAL, left);
  ok(u1.ladder && u1.opened === 0 && u1.then === 1, 'a Terminate pressed while the ladder runs: nothing is opened under the end; an end that broke and was cleared: the ladder goes on', u1);
  ok(u2.ladder && u2.opened === 0, 'a row that was ended and is not proven gone: nothing attaches to it again by itself', u2);
  const asks = copyOf('attaches-under-an-end', { [SS]: [['        if (session._ending || session._endState) { if (session._ending) setTimeout(again, 1000 * tries); return; }\n', '']] }), r1 = await under(asks, way), r2 = await under(asks, left);
  ok(r1.opened === 1 && r2.opened === 1, 'RED (the release: the timer asks for the bridge, the row and its own mark alone): a new attach is opened in both', { r1, r2 });
}
{
  const none = (s) => { s.pty = null; }, w = conv(); none(w.s); let opened = 0, late = null;
  w.s._attachPending = () => { w.s._attachPending = null; opened++; late = w.deaf(); };
  const takes = REAL.PR.takesWish(w.s); w.pick('model', 'm-one'); const at = w.lines(); late?.connect(); await sleep(4);
  ok(takes && opened === 1 && at === '' && w.lines() === 'm-one' && w.codes() === '' && spawned.length === 0, 'a restored conversation whose attach still waits: the pick opens it, once, and goes at its connect', { opened, at, lines: w.lines() }); w.done();
  const f = conv(); none(f.s); f.s._attachFailed = 'its socket did not answer'; const takesF = REAL.PR.takesWish(f.s); f.pick('effort', 'high'); await sleep(4);
  ok(takesF && f.codes() === 'effort-not-told' && f.lines() === '' && spawned.length === 0, 'one whose attach failed, with no try left: said at the press that the program was not told; nothing is opened', f.told()); f.done();
  // …and one that failed and is tried again: by its own retries, or at its next use (boot-restore.js drainSurvivorAttaches)
  const again = async (K) => {
    const r = conv(K); none(r.s); let tries = 0; r.s._attachFailed = 'its socket did not answer'; r.s._attachPending = () => { tries++; };
    r.pick('model', 'm-one'); const codes = r.codes(); r.s._attachPending = null; r.s._attachFailed = null; later(r); await sleep(4); r.done(); return { tries, codes, lines: r.lines() };
  };
  const tried = await again(REAL), cutR = await again(copyOf('failed-is-cut-off', { [ROAD]: [["(session._attachFailed && typeof session._attachPending !== 'function')", 'session._attachFailed']] }));
  ok(tried.tries === 1 && tried.codes === 'model-waits' && tried.lines === 'm-one', 'one whose attach failed and still has its own tries: the pick tries it, is told that it waits, and goes at the attach that connects', tried);
  ok(cutR.codes === 'model-not-told' && cutR.lines === 'm-one', 'RED (any failed attach is cut off): the person is told to pick again what goes by itself', cutR);
  const e = conv(); none(e.s); let under = 0; e.s._attachPending = () => { under++; }; e.s._ending = true; const n = journal.length; e.pick('model', 'm-one'); await sleep(HEAL_MS);
  ok(e.codes() === '' && e.lines() === '' && under + spawned.length === 0 && journal.slice(n).some((l) => l.includes('was not sent: the conversation ended')), 'one that is being ended: nothing is opened under the end, and the journal has the pick', { told: e.told(), opened: under + spawned.length }); e.done();
}
{
  const frames = async (none, src) => {
    const w = conv(), page = pageOf(w, { src }); await sleep(2);
    if (none) { w.first.end(); await until(() => !!w.s._ladder && !w.s.pty, 500); } else w.deaf();
    page.model('m-one'); page.effort('high');
    if (none) { await until(() => spawned.length === 1, 1000); spawned[0]?.connect(); } else later(w);
    await sleep(4); w.done();
    return { chip: [w.s._pickedModel, w.s._effort || 'none'].join(), saved: [page.saved.pickedModel, page.saved.effort || 'none'].join(), lines: w.lines(), said: page.refusals() + w.told().length };
  };
  const dead = await frames(false), no = await frames(true), all = (x) => x.chip === 'm-one,high' && x.saved === 'm-one,high' && x.lines === 'm-one,effort' && x.said === 0;
  ok(all(dead) && all(no), 'the page\'s two frames, on a dead bridge and between two: the pick is shown, saved, and its line goes at the connect', { dead, no });
  const parts = CASES.split('PRESS.takesWish(session)'); if (parts.length !== 3) throw new Error('the two cases do not ask takesWish once each');
  const red = await frames(true, parts.join('(session?.mode === \'chat\' && session.pty)'));
  ok(red.chip === 'm-one,none' && red.saved === 'm-one,none' && red.lines === '' && red.said === 0, 'RED (the release, a bridge asked for): the model is shown and saved, its line never goes; the effort is lost whole; and nothing is said', red);
}

console.log('— ⑥ the page —');
{
  const own = cut(read('src/lib/chat-view.js'), '  _onSessionError(msg) {', '\n  // Attach failed for a window that never rendered'), W = REAL.PR.WISHES;
  const page = (src, code) => { const seen = []; const v = new Function('isScopedRefusal', 't', 'track', 'answerRefusalWords', `return ({ ${src.trim()} });`)(() => true, (x) => x, () => { }, () => '');
    Object.assign(v, { _hideTyping: () => seen.push('the running line is hidden'), _telemDetail: (x) => x, _renderers: { appendSystem: (x) => seen.push(x) } }); v._onSessionError({ type: 'error', scope: 'action', code, message: 'x' }); return seen.join(' | '); };
  ok(['mode', 'model', 'effort'].every((k) => page(own, W[k].code) === W[k].words && (!W[k].cut || page(own, W[k].cut.code) === W[k].cut.words)), 'each of the five sentences: one line, no refusal mark, and the running turn\'s line stays');
  ok(/the running line is hidden/.test(page(anchored(own, "if (msg.code === 'model-waits') {", 'if (false) {', 'as any refusal'), 'model-waits')), 'RED (as any refusal): the running turn\'s line is hidden');
}

console.log('— ⑦ the wiring and the words —');
{
  const ws = read('src/ws-handler.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), words = Object.values(REAL.PR.WISHES).flatMap((x) => [x.words, ...(x.cut ? [x.cut.words] : [])]);
  const at = (s) => ws.indexOf(s), reset = at("PRESS.pressWish(session, data.sessionId, 'effort-reset', adapter.formatSetEffort(''));"), model = at("PRESS.pressWish(session, data.sessionId, 'model', adapter.formatSetModel(model));"), effort = at("PRESS.pressWish(session, data.sessionId, data.effort ? 'effort' : 'effort-reset', effortLine, { picked: true });");
  ok(reset > 0 && model > reset && effort > model && !/pty\.write\(adapter\.formatSet(Model|Effort)|pty\.write\(effortLine/.test(ws) && ws.split('if (PRESS.takesWish(session) && ').length === 3, 'the ws cases send all three by this road, the reset in front of its model', { reset, model, effort });
  ok(words.length === 5 && words.every((s) => zh.includes(`\n  ${JSON.stringify(s)}: "`) && ja.includes(`\n  ${JSON.stringify(s)}: "`) && read('src/lib/chat-view.js').includes(`t('${s}')`)), 'the five sentences are the page\'s own, in zh and ja');
}
giveConsoleBack();
report();
