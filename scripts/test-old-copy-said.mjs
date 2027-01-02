#!/usr/bin/env node
// ROW B-333c: A COPY OF A PAIRED MACHINE'S CONVERSATION THAT A LOOK DID NOT BRING UP TO DATE SAYS SO. The machine is away, or the end of a long file comes later: the window is drawn from
// the copy that is kept here, and under it stands from when that copy is and why it is no newer. Its own quiet ask takes the line away where nothing newer was there, and draws the window
// again where something was. And a Codex conversation of which no copy is here, its machine away, is «not loaded» by that name, as a Claude one is, never «not found».
// No CLI, no machine, no network: scripts/lib/copy-stands-world.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CHECKOUT, REPO, COPIES, read, copyOf, HOSTS, CODEX, SOCKET, CWD, farCodex, put, newId, turns, claude, machine, server, drawn, run, start } from './lib/copy-stands-world.mjs';
const { ok, report } = checker();
if (!fs.existsSync(path.join(CHECKOUT, 'src/lib/build-version.js'))) fs.writeFileSync(path.join(REPO, 'src/lib/build-version.js'), "export const BUILD_VERSION = 'stand-in';\n");   // (in this run's own copy of src/: the page's modules ask for it)
const hub = start();
const back = (m) => { m.away = false; m.hm._hostDownUntil?.clear(); }, goes = (m) => { m.away = true; m.hm._hostDownUntil?.clear(); };
const codexTurns = (id, a, b) => [{ type: 'session_meta', payload: { id, session_id: id, cwd: CWD, originator: 'codex', cli_version: '0.153.0' } }].concat(Array.from({ length: b - a + 1 }, (_, k) => a + k).flatMap((i) => [
  { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `VS-U${i} go on` }] } }, { type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `VS-A${i} done` }] } }]))
  .map((r, k) => JSON.stringify({ timestamp: new Date(Date.UTC(2026, 11, 22, 9, 0, k)).toISOString(), ...r }) + '\n').join('');
const KINDS = { claude: { write: (c, a, b) => claude(c, turns(c, a, b)), copy: (m, c) => path.join(COPIES, m.id, `${c}.jsonl`) },
  codex: { write: (c, a, b) => put(farCodex, `rollout-2026-12-22T09-00-00-${c}.jsonl`, codexTurns(c, a, b)), copy: (m, c) => path.join(COPIES, m.id, 'codex', `${c}.jsonl`) } };
const old = (a) => (a.oldCopy ? a.oldCopy.why : a.oldCopy === null ? 'no more' : 'fresh');

console.log('— ① the window is drawn from the copy: from when it is, and why it is no newer');
for (const [backend, K] of Object.entries(KINDS)) {
  const scene = async (WSH = hub.WSH, HM = undefined) => {
    const c = newId(), m = machine(hub, HM), srv = server({ ...hub, WSH }, m), p = srv.page(), at = { backend }; K.write(c, 1, 2);
    const first = await p.open('a', c, at), copy = K.copy(m, c), then = new Date(Date.now() - 3600000); fs.utimesSync(copy, then, then);   // (its bytes came an hour ago)
    const asked = Date.now(), same = await p.open('a', c, at);   // found to be the file, now
    goes(m); const away = await p.open('a', c, at), of = away.oldCopy && away.oldCopy.of, ask = () => p.say({ type: 'history-ask', sessionId: 'a', viewOnly: true, backend, backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, byItself: true, copyStands: false, oldCopy: of });
    const answer = async () => { const n = p.frames.length; await ask(); for (let k = 0; k < 4000; k++) { const f = p.frames.slice(n).find((x) => ['history-ready', 'history-not-loaded'].includes(x.type)); if (f) return f.type === 'history-ready' ? 'ready' : `${f.historyNotLoaded}, ${old(f)}`; await new Promise((r) => setTimeout(r, 2)); } return 'no answer'; };
    const still = await answer(); back(m); const unchanged = await answer();
    K.write(c, 1, 4); const grown = await answer(), again = await p.open('a', c, at);
    return { first: `${drawn(first.messages)} ${old(first)}`, same: old(same), away: `${drawn(away.messages)} ${old(away)}`, of: Math.abs(of - then) < 2, at: !!away.oldCopy && away.oldCopy.at >= asked && away.oldCopy.at <= Date.now(), still, unchanged, grown, again: `${drawn(again.messages)} ${old(again)}` };
  };
  const g = await scene();
  ok(g.first === `${run(1, 2)} fresh` && g.same === 'fresh' && g.away === `${run(1, 2)} silent`, `${backend}: a look that the machine answered says nothing; away, the copy is drawn and says so: ${g.away}`, g);
  ok(g.at && g.of, `${backend}: …as of the last look at which the machine's file was what the copy is, though its bytes came an hour before`, g);
  ok(g.still === 'copy-stands, silent' && g.unchanged === 'copy-stands, no more' && g.grown === 'ready' && g.again === `${run(1, 4)} fresh`, `${backend}: its quiet ask: the machine away «${g.still}»; back, with nothing newer «${g.unchanged}»; with something newer «${g.grown}», and drawn again: ${g.again}`, g);
  const mute = await scene(copyOf(SOCKET, 'look.unanswered ? \'silent\' : null', 'null', 'the silence not said'));
  ok(mute.away === `${run(1, 2)} fresh`, `RED (the silence not said): ${mute.away}`, mute);
  const byBytes = await scene(hub.WSH, copyOf(HOSTS, "    if (said.landed || !(said.unanswered || said.replaced || said.gone)) seenNow(this._copySeen ||= new Map(), STANDS.keyOf(id, h.id, sessionId));\n", '', 'as of its bytes').HostManager);
  ok(!byBytes.at && byBytes.of, 'RED (as of when its bytes came): an hour older than it is', byBytes);
  const blind = await scene(copyOf(SOCKET, ' same = ((await copyHere(data))?.of || 0) === data.oldCopy;', '', 'what came not compared'));
  ok(blind.grown === 'copy-stands, no more', `RED (what came not compared): a window whose conversation went on is left as it was: ${blind.grown}`, blind);
}

console.log('— ② its copy here is none, and its machine away: «not loaded» by that name, never «not found»');
for (const backend of ['codex', 'claude']) {
  const scene = async (hubNow) => {
    const c = newId(), m = machine(hubNow), srv = server(hubNow, m), p = srv.page(), at = { backend }; KINDS[backend].write(c, 1, 2); goes(m);
    const away = await p.open('b', c, at); const waits = await p.ask('b', c, undefined, at); back(m); const ready = await p.ask('b', c, undefined, at), home = await p.open('b', c, at);
    const said = (a) => `${a.historyNotLoaded || 'loaded'} ${(a.historyNotLoadedInfo || {}).readerCause || ''}${a.historyNotFound ? ' not found' : ''}`.trim();
    return `${said(away)} · ${waits.type} · ${ready.type} · ${drawn(home.messages)} ${old(home)}`;
  };
  const WANT = `transcript_reader_restarting unreachable · history-not-loaded · history-ready · ${run(1, 2)} fresh`, g = await scene(hub);
  ok(g === WANT, `${backend}: ${g}`, g);
  if (backend === 'codex') {
    const CX = copyOf(CODEX, "const silent = partial.absent && !partial.unknown ? this._silent(threadId) : null;", 'const silent = null;', 'its silence not heard'), red = await scene({ ...hub, CX });
    ok(/^loaded +not found · history-ready/.test(red), `RED (the machine's silence not heard): ${red}`, red);
  }
}
{
  const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(), a = await p.open('n', c, { backend: 'codex' });
  ok(!a.historyNotLoaded && a.historyNotFound === true, 'a machine that answered, and has no such conversation: «not found», as ever', { nl: a.historyNotLoaded, nf: a.historyNotFound });
}

console.log('— ③ a machine that is slow to answer: the copy is drawn first, and the look goes on behind it');
for (const backend of ['claude', 'codex']) {
  const scene = async (WSH = hub.WSH, only = null) => {
    const c = newId(), m = machine(hub), srv = server({ ...hub, WSH }, m), p = srv.page(), at = { backend }; KINDS[backend].write(c, 1, 2); await p.open('s', c, at); for (let k = 0; k < 2000 && m.hm._slotFetches?.size; k++) await new Promise((r) => setTimeout(r, 2));   // (drawn by its machine's agent, on a full box, while its file was still on the way: the next look would be that one)
    const gate = () => { let go; m.gate = new Promise((r) => { go = r; }); return () => { m.gate = null; go(); }; }, late = (x, ms) => Promise.race([x, new Promise((r) => setTimeout(r, ms, null))]);
    const ask = async (of) => { const n = p.frames.length; await p.say({ type: 'history-ask', sessionId: 's', viewOnly: true, backend, backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, copyStands: false, oldCopy: of }); for (let k = 0; k < 4000; k++) { const f = p.frames.slice(n).find((x) => ['history-ready', 'history-not-loaded'].includes(x.type)); if (f) return f.type === 'history-ready' ? 'ready' : `${f.historyNotLoaded}, ${old(f)}`; await new Promise((r) => setTimeout(r, 2)); } return 'no answer'; };
    const turn = async (grow, after = false) => { if (grow) KINDS[backend].write(c, 1, grow); const go = gate(), looks = m.looks, opening = p.open('s', c, at), a = await late(opening, 900); if (!a) { go(); await opening; return 'not drawn before its machine answered'; } if (after) { go(); await new Promise((r) => setTimeout(r, 150)); } const asks = ask(a.oldCopy && a.oldCopy.of), waits = !after && (await late(asks, 100)) === null; go(); const ends = await asks; return `${drawn(a.messages)} ${old(a)}, ${waits ? 'its ask waits' : 'its ask does not wait'}: ${ends}, ${m.looks - looks} look(s)`; };
    if (only) return only(turn); const same = await turn(0), ended = await turn(0, true), more = await turn(3), before = m.looks, again = await p.open('s', c, { ...at }); const plain = m.looks - before; return { same, ended, more, again: `${drawn(again.messages)} ${old(again)}`, plain };
  };
  const g = await scene();
  ok(g.same === `${run(1, 2)} looking, its ask waits: copy-stands, no more, 1 look(s)`, `${backend}: nothing newer there: ${g.same}`, g);
  ok(g.ended === `${run(1, 2)} looking, its ask does not wait: copy-stands, no more, 1 look(s)`, `${backend}: asked when that look is over (a window that was not on screen): ${g.ended}`, g);
  ok(g.more === `${run(1, 2)} looking, its ask waits: ready, 1 look(s)` && g.again === `${run(1, 3)} fresh`, `${backend}: something newer: ${g.more}; drawn again: ${g.again}`, g);
  if (backend !== 'claude') continue;   // (the two controls are of the hub's road, which is one for every program)
  const whole = await scene(copyOf(SOCKET, 'const first = await soon(p, FIRST_LOOK_MS), old =', 'if (p) return p; const first = await soon(p, FIRST_LOOK_MS), old =', 'waited for'), (turn) => turn(0));
  ok(whole === 'not drawn before its machine answered', `RED (waited for): ${whole}`, whole);
  const second = await scene(copyOf(SOCKET, 'Number.isFinite(data.oldCopy) ? openLooks.get(ws)?.get(lookKey(data)) : null;', 'null;', 'its look forgotten'), (turn) => turn(0, true));
  ok(/2 look\(s\)$/.test(second), `RED (its look forgotten): ${second}`, second);
}
{
  // the page comes back from «something newer»: that machine is not asked once more for it
  const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(); claude(c, turns(c, 1, 2)); await p.open('r', c); const before = m.looks;
  await p.say({ type: 'attach', sessionId: 'r', viewOnly: true, backend: 'claude', backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, looked: true }); for (let k = 0; k < 2000 && p.frames.filter((f) => f.type === 'attached').length < 2; k++) await new Promise((r) => setTimeout(r, 2));
  const back1 = m.looks - before; await p.open('r', c); ok(back1 === 0 && m.looks - before === 1, 'a window that comes back from its ask is drawn with no second look at the machine; one that is opened looks', { back1, all: m.looks - before });
  // a person presses «Try again» within the minute after it gave no answer: it is asked now; a window that is opened in that minute does not ask
  const pressed = async (WSH = hub.WSH) => { const d = newId(), m2 = machine(hub), p2 = server({ ...hub, WSH }, m2).page(), view = (more) => ({ type: 'attach', sessionId: 't', viewOnly: true, backend: 'claude', backendSessionId: d, claudeSessionId: d, cwd: CWD, host: m2.id, ...more }); claude(d, turns(d, 1, 2)); await p2.open('t', d); goes(m2); await p2.open('t', d); m2.hm._hostDownUntil = new Map([[m2.id, Date.now() + 60000]]); m2.away = false; claude(d, turns(d, 1, 3));
    const again = async (more) => { const n2 = p2.frames.length; await p2.say(view(more)); for (let k = 0; k < 2000; k++) { const f = p2.frames.slice(n2).find((x) => x.type === 'attached'); if (f) return `${drawn(f.messages)} ${old(f)}`; await new Promise((r) => setTimeout(r, 2)); } return 'no answer'; }; return `${await again({})} · ${await again({ again: true })}`; };
  const now = await pressed(), deaf = await pressed(copyOf(SOCKET, 'if (data.again === true) hosts.askAnew?.(data.host);', '', 'the press not heard')); ok(now === `${run(1, 2)} silent · ${run(1, 3)} fresh` && deaf === `${run(1, 2)} silent · ${run(1, 2)} silent`, `«Try again» within that minute: ${now}; RED (not heard): ${deaf}`, { now, deaf });
  // that machine's list lets the hub not look by itself: nobody looked, and the window says that word and not «checking» for ever
  let go; m.gate = new Promise((r) => { go = r; }); m.holds = true; const a = await p.open('r', c), n = p.frames.length, asks = p.say({ type: 'history-ask', sessionId: 'r', viewOnly: true, backend: 'claude', backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, copyStands: false, oldCopy: a.oldCopy && a.oldCopy.of }); go(); await asks;
  let f = null; for (let k = 0; k < 2000 && !f; k++) { f = p.frames.slice(n).find((x) => x.type.startsWith('history-')); if (!f) await new Promise((r) => setTimeout(r, 2)); }
  ok(old(a) === 'looking' && f && f.oldCopy === null && (f.historyNotLoadedInfo || {}).readerCause === 'not-looked', 'a look that is held back behind the answer: «nobody looked», in the words that are there for it', { a: old(a), f });
}

console.log('— ④ the window: the line under it, for as long as it is so');
{
  globalThis.requestAnimationFrame ||= (fn) => setTimeout(fn, 0);
  const VIEW = 'src/lib/chat-view.js', { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW)).href), red = path.join(REPO, 'src/lib/chat-view-old-red.js');
  fs.writeFileSync(red, anchored(read(VIEW), "if (this._copyStands || (this._oldCopy && this._oldCopy.why !== 'gone')) this._copyAskLater();", 'if (this._copyStands) this._copyAskLater();', 'never asked'));
  const { ChatView: Never } = await import(pathToFileURL(red).href); fs.writeFileSync(red.replace('red', 'offers'), anchored(read(VIEW), "silent = ['silent', 'gone'].includes(this._oldCopy?.why);", 'silent = false;', 'the press of before')); const { ChatView: Offers } = await import(pathToFileURL(red.replace('red', 'offers')).href);
  const was = globalThis.document, el = () => ({ className: '', dataset: {}, kids: [], words: '', get textContent() { return [this.words, ...this.kids.map((k) => k.textContent)].join(' | '); }, set textContent(x) { this.words = x; this.kids = []; }, appendChild(k) { this.kids.push(k); } });
  globalThis.document = { createElement: el, visibilityState: 'visible' };
  const scene = async (View = ChatView) => {
    const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(), note = el(), btn = {}, press = () => `${/<span>(.*)<\/span>/.exec(btn.innerHTML)[1]}`, did = []; note.dataset.sig = ''; KINDS.claude.write(c, 1, 2); await p.open('v', c); goes(m); const a = await p.open('v', c);
    const spec = { type: 'attach', sessionId: 'v', viewOnly: true, backend: 'claude', backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id };
    const v = Object.assign(Object.create(View.prototype), { sessionId: 'v', _readOnly: true, _viewAttachSpec: spec, winInfo: { _openSpec: { backend: 'claude', backendSessionId: c } }, app: { sidebar: { _allSessions: [] } }, _resumeBar: { querySelector: (q) => (q === '.chat-resume-btn' ? btn : note) }, _historyReadyOff: () => { }, _resumeAndClose() { did.push('resumed'); },
      _renderers: { _machineName: () => 'the far one' }, _reloadHistory(o) { did.push(o && o.press && this._askNow ? 'asked now' : 'drawn again'); this._askNow = false; }, _showHistoryStatus() { }, _sayHistoryNotLoaded(code) { did.push(code); } });
    v.ws = { request: (ask, hear) => { const n = p.frames.length; v.out = p.say(ask).then(async () => { for (let k = 0; k < 4000; k++) { const f = p.frames.slice(n).find((x) => x.type.startsWith('history-')); if (f) return hear(f); await new Promise((r) => setTimeout(r, 2)); } }); return () => { }; } };
    const asks = async () => { const due = !!(v._reask && v._reask.code); if (due) { v._reaskEvent({ type: 'due' }); await v.out; } return due; };
    v._noteCopyStands(a); const line = note.textContent, silent = press(); btn.onclick(); const first = await asks(), kept = note.textContent === line; back(m); const second = await asks(), gone = note.textContent, there = press(), third = await asks(); btn.onclick(); clearTimeout(v._historyReaskTimer);
    return { line, asks: `${first} ${second} ${third}`, kept, gone, did: did.join(), press: `${silent}, then ${there}` };
  };
  // …and one whose look is out still: asked at once, and told at the end of it
  const slow = async () => {
    const c = newId(), m = machine(hub), srv = server(hub, m), p = srv.page(), note = el(), did = []; note.dataset.sig = ''; claude(c, turns(c, 1, 2)); await p.open('w', c); claude(c, turns(c, 1, 3)); let go; m.gate = new Promise((r) => { go = r; });
    const a = await p.open('w', c), spec = { type: 'attach', sessionId: 'w', viewOnly: true, backend: 'claude', backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id }, sent = [];
    const v = Object.assign(Object.create(ChatView.prototype), { sessionId: 'w', _readOnly: true, _viewAttachSpec: spec, winInfo: { _openSpec: {} }, app: { sidebar: { _allSessions: [] } }, _resumeBar: { querySelector: (q) => (q === '.chat-resume-btn' ? null : note) }, _renderers: { _machineName: () => 'the far one' }, _showHistoryStatus(w) { did.push(w); }, _messages: [], _total: 0, _elements: new Map(), _renderedMsgIds: new Set(), _messageList: { querySelectorAll: () => [] }, _resetGapAfterJump() { }, loadHistory(ms) { did.push(drawn(ms)); } });
    const hears = new Set(); p.sock.send = ((send) => (t) => { send(t); for (const h of [...hears]) h(JSON.parse(t)); })(p.sock.send);
    v.ws = { onGlobal: (h) => { hears.add(h); return () => hears.delete(h); }, request: (ask, hear) => { const h = (f) => { if (f.sessionId === ask.sessionId && hear(f)) hears.delete(h); }; hears.add(h); sent.push(`${ask.type}${ask.looked ? ' looked' : ''}`); p.say(ask); return () => hears.delete(h); } };
    v._noteCopyStands(a); const line = note.textContent, at = sent.join(); m.gate = null; go(); for (let k = 0; k < 4000 && v._oldCopy; k++) await new Promise((r) => setTimeout(r, 2)); clearTimeout(v._historyReaskTimer);
    return { line, at, sent: sent.join(), did: did.join(), gone: note.textContent };
  };
  const s = await slow();
  ok(/Checking device the far one for newer messages…$/.test(s.line) && s.at === 'history-ask', `a look that is out still: «${s.line.split(' | ').pop()}», and its end is asked at once`, s);
  ok(s.sent === 'history-ask,attach looked' && s.did === run(1, 3) && !/Copy from/.test(s.gone), 'something newer: the window is drawn again with it, the line goes, and nobody is told that a history was read again', s);
  const g = await scene(), never = await scene(Never);
  ok(/Copy from today .*\d:\d\d.*\. Device the far one did not respond\.$/.test(g.line), `the line: «${g.line.split(' | ').pop()}»`, g);
  ok(g.press === 'Reconnect to the far one, then Resume on the far one' && g.did === 'asked now,copy-stands,resumed', `its press: while that machine does not answer there is nothing to go on with there: ${g.press}`, g);
  const offers = await scene(Offers); ok(offers.press === 'Resume on the far one, then Resume on the far one', `RED (the press of before): beside «did not respond» it offers to go on there: ${offers.press}`, offers);
  ok(g.asks === 'true true false' && g.kept && !/Copy from/.test(g.gone), `asked while it is so, and the line stays; the machine back and nothing newer: the line goes and nothing is asked any more (${g.asks})`, g);
  ok(never.asks === 'false false false' && /Copy from/.test(never.gone), 'RED (never asked): the line stays, the machine long back', never);
  globalThis.document = was;
}

console.log('— ⑤ a Codex conversation that has a record here: drawn from it, by the same words and the same asks');
{
  const { createRequire } = await import('node:module'), req = createRequire(path.join(REPO, 'x.js')), REC = req(path.join(REPO, 'src/server/conversation-record.js')), dir = path.join(path.dirname(COPIES), `records-${process.pid}`), own = REC.create({ dataDir: dir, buffersDir: dir, place: () => ({ dir: path.join(dir, 'db') }), isGone: () => false, log: () => { } }); fs.mkdirSync(dir, { recursive: true }); REC.install(own);
  try {
    const c = newId(), m = machine(hub), srv = server(hub, m), at = { backend: 'codex' }, from = (a) => (/^record:/.test(a.residentMark || '') ? 'from its record' : 'from the copy'); KINDS.codex.write(c, 1, 2); await server(hub, m).page().open('r', c, at); const p = srv.page(), plain = await p.open('r', c, at);
    KINDS.codex.write(c, 1, 3); let go; m.gate = new Promise((r) => { go = r; }); const slow = await p.open('r', c, at), n = p.frames.length, ask = p.say({ type: 'history-ask', sessionId: 'r', viewOnly: true, backend: 'codex', backendSessionId: c, claudeSessionId: c, cwd: CWD, host: m.id, copyStands: false, oldCopy: slow.oldCopy && slow.oldCopy.of }); m.gate = null; go(); await ask;
    for (let k = 0; k < 2000 && !p.frames.slice(n).some((x) => ['history-ready', 'history-not-loaded'].includes(x.type)); k++) await new Promise((r) => setTimeout(r, 2)); const said = (p.frames.slice(n).find((x) => ['history-ready', 'history-not-loaded'].includes(x.type)) || {}).type, next = await p.open('r', c, at); goes(m); const away = await p.open('r', c, at);
    const g = [plain, slow, next, away].map((a) => `${drawn(a.messages)} ${old(a)}, ${from(a)}`).join(' · '); ok(g === `${run(1, 2)} fresh, from its record · ${run(1, 2)} looking, from its record · ${run(1, 3)} fresh, from its record · ${run(1, 3)} silent, from its record` && said === 'history-ready', `its machine answers · is slow · had something newer · is away: ${g}`, { g, said });
  } finally { REC.install(null); await own.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
}
report();
