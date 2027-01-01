'use strict';
// THE HAND OF THE PERSON IN AN INTERACTIVE CONVERSATION (row B-1c52: the third mode, Chat (interactive)): what a page asks to be done, one frame
// (`interactive-act`), a closed list of acts. What goes in and in which form is src/interactive-acts.js (PURE); here stands who may, when, one
// act behind the other, and what became of it.
//   say        a message or a command of the program   { text, as }
//   stop       the turn that runs, or the ask that stands   { ends }: how many turns had ended as the page showed it: one that is over by now stops no other
//   take-back  the messages that wait                   { texts }: the words the page shows; they must stand in the program's box letter for letter
//   answer     one ask                                  { call, press }: which button it was, never what the program is told
//   let-go     one ask goes to the program's own screen { call }
//   page       a page of the program's own before its start { page: 'trust' | 'mode', say: 'yes' | 'no' }: which button it was, never which letter
//   whole      the whole of one ask whose card shows a part { call }: who says yes has seen all of it. It is read, nothing is done and nothing kept
// A PERSON'S PAGE ALONE (`_personPage`, proven at the socket's handshake): every other sender is refused by its name, and nothing of the hub calls
// this by itself: a turn nobody typed is none of its acts.
// WHAT STANDS WHERE A PLAN STOPPED goes to the page that asked, as the wrapper told it: no row is logged here (an outcome is kept in memory for a while, for a page that asks for it). Nothing is pressed to
// clean up, and nothing is said to be done that only our own press speaks for.
// THE WORDS ARE NEVER WITH ONE PAGE ALONE: from its press on they are the hub's. What did not go in, or came out again, is laid in front of the
// conversation's draft (`back`: the one writer of put-backs, src/server/queue-putback.js), which every page shows, now or when it comes back; the
// answer to the page that asked says only that it is there. One whose connection went asks what became of its act by the key it gave it
// (`became`): no act is done a second time. A HUB THAT GOES DOWN LOSES NONE EITHER: for as long as nobody can say where they are they stand in the conversation's record
// (ROAD.onWay), and the hub that comes finds what became of their plan in the wrapper's journal (`takeOver`).
// BEHIND AN ANSWER THE CONVERSATION'S OWN FILE IS ASKED WHAT CLAUDE WAS TOLD (`lookBehind`, src/interactive-told.js): another answer than the one that was pressed, or a No that was none, is said, and from
// then on such asks stand on the program's own screen (`I.off`). A row that does not come is no word of anything. So with the mode it was to go on in, by the row the program keeps above its box.
const crypto = require('crypto');
const { hiddenCharsOf } = require('../hidden-chars.js');
const WHO = require('./who-acts.js'), { noteAnswer } = require('./mode-notes.js');   // the book of decisions: who answered, and what
const A = require('../interactive-acts.js'), F = require('../interactive-facts.js'), TOLD = require('../interactive-told.js'), ROAD = require('./interactive-road.js'), { shutOf } = require('./interactive-door.js'), { ClaudeCodeAdapter } = require('../adapters/claude-code.js');

const START_MS = 20000, STOP_MS = 5000, REPLY_MS = 5000, LATE_MS = 30000, DIALOG_MS = 2000, WAITING_MOST = 5, KEPT = 32, BACK_MS = 60000, SENTS = 8, LOOK_MS = 300, WHOLE_MOST = 1024 * 1024, ROW_MS = [300, 700, 1500, 2500, 5000], MODE_MS = 10000;   // a first message waits so long for the program to stand · a Stop the program does not hear is said after this, and its late end is waited for so long (LATE_MS) · a dialog we let go of may take so long to stand there · the wrapper has said what became of a reply · so many acts may wait behind the one that runs · so many outcomes are kept for a page that asks · a new hub waits so long for the wrapper to say what became of words that were on their way · so many of the last messages are remembered, for a Stop gives one of them back · that long it may take to come up · more letters than that are no card · so long, and at these times, is the row of an answer looked for in the file · so long may the program take to name the mode it goes on in
const no = (code, more = {}) => ({ ok: false, code, ...more }), newPlan = () => 'p' + crypto.randomBytes(9).toString('base64url');

/** one act behind the other: a message, and the Stop behind it, never between each other's keys */
function inTurn(I, f) {
  if ((I.acts || 0) >= WAITING_MOST) return Promise.resolve(no('busy')); I.acts = (I.acts || 0) + 1;
  const mine = (I.hand || Promise.resolve()).then(f).finally(() => { I.acts--; }); I.hand = mine.catch(() => { }); return mine;
}
/** the program runs, or its time to come up is over (what is asked behind this says which) → true · false: as many wait for that as may wait for a turn */
async function started(session, I) {
  if (shutTo(I) !== 'starting') return true; if ((I.early || 0) >= WAITING_MOST) return false;
  I.early = (I.early || 0) + 1; try { await ROAD.until(session, (x) => x.ranAt !== null, START_MS); } finally { I.early--; } return true;
}
/** what a plan that did not come to its end says of the words: nothing went in · part of them, or all, stand in the program's box and were not sent · nobody knows, the sending key was pressed. One whose bound ran out because the program printed without a pause says so (`prints`) */
function whereOf(r, p) {
  if (r.type === 'exit') return no('ended'); if (r.type === 'silent') return no('not-known'); if (r.type === 'refused') return no(r.code || 'refused');
  const stood = { ...(r.stood ? { stood: r.stood } : {}), ...(r.why === 'unread' && r.wrote ? { prints: true } : {}) }; if (r.state === 'halted') return no('not-known');
  return !r.wrote ? no(r.why === 'stands' ? 'box-taken' : r.why === 'unread' ? 'prints' : 'not-pressed', stood) : no(r.step > p.sends || (r.step === p.sends && r.why !== 'stands') ? 'not-known' : 'left-there', stood);
}
/** words of a person that stand in no program and in no box → what the answer says of them: they are in the draft, or (where nobody could lay them there) the page that asked has them */
const laid = (back, texts) => { const own = texts.filter((t) => t.trim()); return !own.length ? {} : back && back(own) ? { back: true } : { text: own.join('\n\n') }; };
const EMPTY_BOX = A.EMPTY.length;   // …the first condition of the way back that is none of the box: that something waits
/** may a key of ours be pressed now → null, or why not: 'starting' | 'page' (one of its own stands before the start) | 'ended' | 'no-form' */
function shutTo(I) { const v = F.view(I.facts, performance.now()); return v.stage !== 'runs' ? v.stage : F.mayPress(I.facts) ? null : 'no-form'; }

/** the last messages that went in, the newest first */
const remember = (I, text, waits) => { I.sents = [{ text, waits }, ...(I.sents || []).filter((x) => x.text !== text)].slice(0, SENTS); }, forget = (I, texts) => { I.sents = (I.sents || []).filter((x) => !texts.includes(x.text)); };
/** BEHIND A STOP. Stopped before its first word the program puts the message of that turn back into its own box: the last one that was sent, or one that had waited and went by itself a moment ago. WHAT STANDS THERE SAYS WHICH: one of the last ones, alone, is erased and laid in
 *  front of the draft; no words, and nothing came back; any others are said to stand there (somebody's own, or of a hub before this one), and so is it that nobody could look (`left: 'unseen'`) */
async function gaveBack(session, I, back) {
  const all = (I.sents || []).map((x) => x.text), wait = () => new Promise((r) => { setTimeout(r, LOOK_MS); });
  const erase = async (text) => { const mine = ROAD.onWay(session, { act: 'take-back', texts: [text], key: '', plan: newPlan() }); try { return await inTurn(I, () => session.interactive.play(A.givenBack(text).steps, mine.plan)); } finally { ROAD.arrived(session, mine); } };
  const came = (p) => p.type === 'play' && (p.state === 'done' || p.wrote > 0), took = (text, p) => { forget(I, [text]); return { ok: true, ...laid(back, [text]), ...(p.state === 'done' ? {} : { left: true }) }; };   // (half erased: whole in the draft, and it is said that something stands there too)
  const first = all.length ? await erase(all[0]) : await inTurn(I, async () => { await wait(); return session.interactive.play(A.LOOK); }); if (all.length && came(first)) return took(all[0], first);
  if (first.type === 'play' && first.state === 'done') return { ok: true }; if (first.type !== 'play' || !first.stood) return { ok: true, left: 'unseen' };   // (its wrapper says nothing, five others wait, it is over, or it prints on: nobody could look, and that is no empty line)
  const which = A.oneOf(all, first.stood.rows); if (which === '') return { ok: true };
  const next = which ? await erase(which) : null; return next && came(next) ? took(which, next) : { ok: true, left: true };
}

/** …what Claude was told by it. `ask` = { tool, input } whole, `at` = when it was pressed. A subagent's rows stand in a file of its own, and a Stop is no answer: nobody looks there */
async function lookBehind(session, I, { tool, input, agentId }, reply, at, rowsOf) {
  if (agentId || reply.interrupt || (reply.allow && A.askKind(tool) !== 'question')) return; const words = [`"name":${JSON.stringify(tool)}`, '"tool_result"'];
  for (const ms of ROW_MS) {
    await new Promise((r) => { setTimeout(r, ms).unref?.(); }); if (I.facts.ended) return; const got = TOLD.resultOf(await rowsOf(session, words).catch(() => []), { tool, input, at }); if (!got) continue;   // (a disk that gives no answer: not known, as a row that is not there)
    const other = TOLD.otherThan(got, reply); if (other) { console.warn(`[interactive] ${I.id}: ${other.kind === 'question' ? 'an answer arrived as another one' : 'a No was not taken as one'}: such asks go to its own screen from now on`); I.off.set(ROAD.offOf(tool), other); I.look(); } return;
  }
}
/** …and the mode it was to go on in: another one is said for as long as it holds. No row, no word */
async function modeBehind(session, I, { updates, agentId }) {
  const mode = agentId ? null : ((updates || []).find((u) => u.type === 'setMode') || {}).mode; if (!mode) return; const meant = I.meant = { mode, is: null }; if (await ROAD.until(session, (f) => f.mode === mode, MODE_MS) || I.meant !== meant) { if (I.meant === meant) I.meant = null; return; }
  if (I.facts.mode && !I.facts.ended) meant.is = I.facts.mode; else I.meant = null; I.look();
}

const ACTS = {
  /** THE PAGES BEFORE THE START. A yes to a folder is not given where the person said No to what that folder brings: this form of the program cannot leave it out. Nor where the card said something else than what stands there by now. `card` = the card that was pressed: two pages may press beside each other, and the second one's may be gone when its turn comes */
  page: (session, I, { page, say, card }) => inTurn(I, async () => {
    const v = F.view(I.facts, performance.now()), its = ROAD.pageOf(v, I); if (!['yes', 'no'].includes(say)) return no('no-such-answer'); if (!its || its.is !== page) return no(v.stage === 'ended' ? 'ended' : 'page-gone'); if (!F.mayPress(I.facts)) return no('no-form');
    if (!its.rows) return no('other-page'); if (card !== its.card) return no('card-moved');
    if (page === 'trust' && say === 'yes') {   // (the folder is read once more, and the answer asked again: a chat may have been told No meanwhile, and what the card names may be less than what stands there now)
      await ROAD.readFolder(session, I); const is = ROAD.pageOf(F.view(I.facts, performance.now()), I), how = is && is.how; I.look();
      if (!is || is.is !== page) return no(I.facts.ended ? 'ended' : 'page-gone'); if (how === 'without' || how === 'unknown') return no(how === 'without' ? 'folder-no' : 'folder-unknown'); if (card !== is.card) return no('card-moved');
    }
    const p = A.page(its.rows, say), r = await session.interactive.play(p.steps); if (r.type === 'play' && r.state === 'done') { F.passed(I.facts, page, performance.now()); I.look(); return { ok: true }; }
    if (r.type === 'exit' || (r.type === 'play' && r.why === 'ended')) return say === 'no' && (r.type === 'exit' || r.wrote > 1) ? { ok: true } : no('ended');   // (recorded: at a No the page stands there to the end, so its end is what says that it was taken)
    return r.type === 'play' && !r.wrote && r.why === 'stands' ? no('other-page') : r.type === 'play' && r.wrote ? no('page-half') : whereOf(r, p);
  }),
  /** a message. One that comes while the program is starting waits for that BEFORE it takes its turn: a page may stand before the start, and the yes to it would wait behind the message, which waits for the yes */
  say: async (session, I, { text, as }, back, way) => (await started(session, I) ? inTurn(I, async () => {
    const shut = shutTo(I); if (shut) return no(shut); const f = I.facts; if (f.said === 'blocked') return no('asks');
    const rest = F.atRest(f), p = A.message(text, { rest, as }); if (p.refuse) return no(p.refuse);
    const r = await session.interactive.play(p.steps, way.plan);
    if (r.type === 'play' && r.state === 'done') { if (!p.command) remember(I, p.text, !rest); return { ok: true, ...(rest ? {} : { waits: true }), ...(p.out ? { out: p.out } : {}) }; }
    if (p.command && r.state === 'stopped' && r.step === p.page) return { ok: true, page: true };   // it was taken, and a page of the program's own stands where the box was
    return whereOf(r, p);
  }) : no('busy')),
  'take-back': (session, I, { texts }, back, way) => inTurn(I, async () => {
    const shut = shutTo(I); if (shut) return no(shut); if (!texts.length || texts.length > 100) return no('nothing-waits'); if (I.facts.said === 'blocked') return no('asks');
    const p = A.takeBack(texts); if (p.refuse) return no(p.refuse); let r = await session.interactive.play(p.steps, way.plan), own = texts;
    if (r.type === 'exit' || r.type === 'silent') return { ...whereOf(r, p), ...laid(back, texts) };   // the arrow up may have gone in: then they stand nowhere else (what the program still held as it ended comes by its file, and not twice: atEnd)
    if (r.type !== 'play') return whereOf(r, p); if (!r.wrote) return r.why !== 'stands' ? whereOf(r, p) : no(r.at === EMPTY_BOX ? 'nothing-waits' : 'line-taken');
    if (r.state === 'stopped' && r.step === 1 && !r.stood) return no('on-its-line', { ...(r.why === 'unread' ? { prints: true } : {}), ...laid(back, texts) });   // nobody could look at what came up
    if (r.state === 'stopped' && r.step === 1) {   // others came up than the page showed: some went in meanwhile, or one came
      own = A.standing(texts, (r.stood && r.stood.rows) || [], I.sents && I.sents[0] && I.sents[0].waits ? I.sents[0].text : ''); if (!own) return no('on-its-line'); if (!own.length) return no('nothing-waits'); r = await session.interactive.play(A.givenBack(own.join('\n')).steps);
    }
    forget(I, own); return r.type === 'play' && r.state === 'done' ? { ok: true, ...laid(back, own) } : no('on-its-line', r.wrote || r.type !== 'play' ? laid(back, own) : {});   // (half erased: they are whole in the draft, and it is said that something stands there too)
  }),
  async stop(session, I, { ends }, back) {
    if (I.stopping) return no('stopping'); I.stopping = true;
    try {
      const f = I.facts, ask = f.open.find((o) => o.held && !o.agentId && !(I.replies && I.replies.get(o.id)?.out)), at = f.ends, over = (x) => x.ends > at || (x.said !== 'blocked' && F.atRest(x));   // (an ask of a helper stands beside a turn that is over; one whose answer is on its way is no road for a Stop)
      if (Number.isInteger(ends) && at > ends) return { ok: true };   // the turn that somebody saw run is over: what runs now is another one
      if (ask) { const r = await replied(session, I, ask, A.answer(ask, { say: 'stop' }).reply); if (r.ok) return await ROAD.until(session, over, STOP_MS) ? { ok: true } : no('did-not-stop'); if (!/^(?:gone|no-answer|not-known)$/.test(r.code)) return r; }   // (somebody answered before, or nobody says what became of it: the turn may run on, and the key stops it)
      const r = await inTurn(I, async () => {
        const shut = shutTo(I); if (shut) return no(shut); if (f.ends > at) return { ok: true };   // the turn that was to stop is over: what runs now is another one
        if (F.atRest(f) && f.said !== 'blocked') return no('at-rest'); const there = f.said === 'blocked' ? f.open.find((o) => o.id === f.stood) : null; if (there ? there.agentId && !there.held : f.open.some((o) => o.agentId && !o.held && f.endOf && f.endOf.id === o.id && performance.now() - f.endOf.at < DIALOG_MS)) return no('helper-there');   // its dialog, there already or coming in this moment, would take the key for a No nobody pressed, and the turn runs on. (One that never comes, for that helper cannot ask there, holds nobody up)
        const k = await session.interactive.keys(A.STOP, { now: true }); if (k.type === 'pressed') return null; return no(k.type === 'exit' ? 'ended' : k.type === 'silent' ? 'not-known' : k.code || 'refused');
      });
      if (r) return r; if (!await ROAD.until(session, over, STOP_MS)) { void ROAD.until(session, over, LATE_MS).then((yes) => (yes && !I.stopping ? gaveBack(session, I, back) : null)).then((r) => { if (r && (r.left || r.text)) ROAD.tell(session, { type: 'interactive-stopped', ...r }); }).catch(() => { }); return no('did-not-stop'); }   // (something else took the key, a list that stood there: its time is over and the marks say that the turn runs, so the next Stop presses again. Never two at a time: `stopping`. A turn that ends later than that gets its look all the same: a message that came back is laid in the draft, and what is to be said of it goes to every page)
      return await gaveBack(session, I, back);
    } finally { I.stopping = false; }
  },
  async answer(session, I, { call, press }, back, way, rowsOf) {
    const f = I.facts, ask = f.open.find((o) => o.id === call); if (!ask) return no('gone'); if (!ask.held) return no('not-held');
    let whole = ask; if (ask.cut) { const l = await session.interactive.callOf(ask.id), b = l && l.body; if (!b) return no('not-whole'); whole = { tool: b.tool_name, input: b.tool_input, offers: b.permission_suggestions }; }
    const r = A.answer(whole, press); if (r.refuse) return no(r.refuse);
    if (!f.open.includes(ask) || !ask.held) return no('gone');   // answered elsewhere while its call was read
    const at = Date.now(), who = WHO.kept(), via = WHO.door(), out = await replied(session, I, ask, r.reply); if (out.ok && !r.reply.interrupt) noteAnswer(session, I.id, { approved: r.reply.allow === true, tool: whole.tool, input: whole.input, updates: r.reply.updates, folder: (press || {}).say === 'folder' }, { who, via, ask: call }); if (out.ok) { void lookBehind(session, I, { ...whole, agentId: ask.agentId }, r.reply, at, rowsOf); void modeBehind(session, I, { updates: r.reply.updates, agentId: ask.agentId }); } return out;
  },
  async whole(session, I, { call }) {
    const ask = I.facts.open.find((o) => o.id === call); if (!ask) return no('gone'); const l = await session.interactive.callOf(ask.id), b = l && l.body; if (!b) return no('not-whole');
    return JSON.stringify([b.tool_input, b.permission_suggestions]).length > WHOLE_MOST ? ((I.much ||= new Set()).add(ask.id), no('too-much')) : { ok: true, input: b.tool_input, offers: b.permission_suggestions || null, odd: hiddenCharsOf(b.tool_input) };
  },
  'let-go': async (session, I, { call }) => { const ask = I.facts.open.find((o) => o.id === call); return !ask ? no('gone') : !ask.held ? no('not-held') : replied(session, I, ask); },
};
/** the reply is out, and the wrapper has said that this call is over: by us, or before us by somebody else (then it was refused). ONE REPLY AN ASK: of two pages that press at once the second hears that it was answered. One that nobody heard of may be given again; where it was another one than before, nobody can say which of the two counted. No `reply` = let go */
async function replied(session, I, ask, reply) {
  const all = (I.replies ||= new Map()), its = all.get(ask.id) || { out: false, said: [] }, text = reply ? JSON.stringify(reply) : ''; if (its.out) return no('gone'); its.out = true; all.set(ask.id, its); if (all.size > KEPT) all.delete(all.keys().next().value);
  if (!await session.interactive.answer(ask.id, reply && ClaudeCodeAdapter.buildHookDecision(reply))) { its.out = false; return no('no-wrapper'); }
  its.said.push(text); if (!await ROAD.until(session, (f) => !f.held.includes(ask.id), REPLY_MS)) { its.out = false; return no('no-answer'); }   // (it may be answered again)
  const e = I.facts.endOf; return e && e.id === ask.id && e.by !== (reply ? 'answer' : 'let-go') ? no('gone') : its.said.some((s) => s !== text) ? no('not-known') : { ok: true };
}

/** …and it is one more in the sum of its kind, by what became of it (src/server/interactive-counts.js) */
const counted = (session, what, out, call) => { void out.then((r) => (what === 'let-go' && r.ok && session._interactive?.much?.has(call) ? ROAD.count(session, 'terminal', 'too-much') : ROAD.count(session, what, r.ok ? (r.page ? 'page' : r.left ? 'left' : 'ok') : r.code)), () => { }); };
/** one act of a page → { ok: true, … } | { ok: false, code, … }. `back(texts)` = lay a person's words in front of this conversation's draft → is it done · `rowsOf(session, words)` = the last rows of its file that hold one of them */
function act(ws, session, data = {}, { back = null, rowsOf = (...a) => require('./terminal-cards.js').lastRows(...a) } = {}) {
  if (!ws || ws._personPage !== true) return Promise.resolve(no('not-a-person')); const I = session && session._interactive, kept = I && data.act !== 'whole' ? (I.outcomes ||= new Map()) : null, key = typeof data.key === 'string' && /^[\w-]{8,64}$/.test(data.key) ? data.key : '';
  if (data.act === 'became') return (kept && key && kept.get(key)) || Promise.resolve(no('not-known'));   // (another hub, or it never came here)
  const what = Object.prototype.hasOwnProperty.call(ACTS, data.act) ? ACTS[data.act] : null; if (!what) return Promise.resolve(no('no-such-act')); if (kept && key && kept.has(key)) return kept.get(key);
  if (data.act === 'say' && session) session._personTypedAt = Date.now();   // (row B-0848, step two: before it goes in, for its program may call with that very message while it is waited for here)
  const out = done(session, what, data, back, rowsOf); if (data.act !== 'whole') counted(session, data.act, out, data.call); if (kept && key) { kept.set(key, out); if (kept.size > KEPT) kept.delete(kept.keys().next().value); } return out;
}
/** the words of an act that are the hub's from its press on */
const wordsOf = ({ act: what, text, texts }) => (what === 'say' ? [String(text ?? '')] : what === 'take-back' && Array.isArray(texts) ? texts.filter((t) => typeof t === 'string') : []);
async function done(session, what, data, back, rowsOf) {
  const shut = shutOf(session), I = session && session._interactive, runs = !shut && I && !session.interactive.state().over, texts = wordsOf(data), way = { act: data.act, texts, key: typeof data.key === 'string' ? data.key.slice(0, 64) : '', plan: newPlan() }, kept = runs && texts.length > 0 && texts.join('\n').length <= 2 * A.LETTERS_MAX;   // (more than that is refused in this turn, and never on its way)
  if (kept) ROAD.onWay(session, way); try { return await asked(session, what, { ...data, texts }, back, { shut, I, runs, way, rowsOf }); } finally { if (kept) ROAD.arrived(session, way); }   // (what comes back is laid before they leave the record)
}
async function asked(session, what, data, back, { shut, I, runs, way, rowsOf }) {
  const r = shut ? no(shut) : !runs ? no(I ? 'ended' : 'no-screen') : await what(session, I, data, back, way, rowsOf).catch((e) => { console.error('[interactive] an act was not done:', (e && (e.code || e.name)) || 'an error'); return no('no-answer'); });
  if (r.ok && data.act !== 'whole') session._userInputAt = Date.now();   // (a person works in this conversation, as its keys say it)
  if (r.ok && data.act === 'say') require('./member-holds.js').wrote(session);   // …and only words end its hold in a team: a Stop, a word taken back or a page turned bring nothing in
  return !r.ok && data.act === 'say' && session ? { ...r, ...laid(back, data.texts) } : r;
}

/** THE WORDS THAT WERE ON THEIR WAY AS THE HUB BEFORE THIS ONE WENT DOWN, by the record (I.words). Their wrapper played on. A page that asks by its key hears what became of its act; what did not go in, and what came out, is laid in front of the draft as ever */
function takeOver(session, back) {
  const I = session._interactive, kept = (I.outcomes ||= new Map());
  for (const w of [...I.words]) { const out = became(session, w, back).finally(() => ROAD.arrived(session, w)); if (w.key) { kept.set(w.key, out); counted(session, w.act, out); } }
}
async function became(session, w, back) {
  const said = () => { const { now } = session.interactive.state(); return !!w.end || (!!now && now.playing !== w.plan); }, heard = await ROAD.until(session, said, BACK_MS), e = w.end, wrote = !!e && (e.wrote > 0 || e.state === 'done'), take = w.act === 'take-back';
  if (e && e.state === 'done' && !take) { if (A.kindOf(w.texts[0]).kind === 'text') remember(session._interactive, A.lettersOf(w.texts[0]).text, false); return { ok: true }; }   // (a Stop before its first word gives it back)
  if (take && heard && !wrote) return no('not-known');   // its plan was never played, or pressed nothing: they wait on
  return { ...(take ? e && e.state === 'done' ? { ok: true } : no('on-its-line') : e ? whereOf(e, { sends: 1 }) : no('not-known')), ...laid(back, w.texts) };
}
/** …and of a conversation whose program is no more: what of them stands in its record → lists of texts */
/** what a program that is gone still held (`left`), without the messages that were on their way to it (`texts`): those are laid already, and a message is in one place */
function withoutThese(left, texts) {
  if (!left || !Array.isArray(left.items)) return left; const its = texts.map((t) => t.trim()), items = left.items.filter((i) => { const k = its.indexOf(String(i.text || '').trim()); if (k >= 0) its.splice(k, 1); return k < 0; });
  return items.length === left.items.length ? left : items.length || left.omitted ? { ...left, items } : null;
}
const wordsIn = (kept) => (kept && Array.isArray(kept.words) ? kept.words : []).map((w) => (w && Array.isArray(w.texts) ? w.texts.filter((t) => typeof t === 'string' && t.trim()) : [])).filter((l) => l.length);

module.exports = { act, whereOf, takeOver, wordsIn, withoutThese };
