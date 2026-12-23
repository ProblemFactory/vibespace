// THE POD UPDATE ON THE PAGE (row B-079b unit U4, lane lg-vault-file — 主开发 r6764, the ten lines accepted with r6768's rulings, r6776,
// r6793, r6840; the memo int359/board/pod-self-update/memo.md B6 / B7 / «whatAPersonSees»; the settled cost words of lane bl-jobs' U3
// read, bl-jobs/work/b079b/u3-cost-words.md): ONE strip #pod-update-strip drawn from ONE body — the read GET /api/pod-update and the
// push `pod-update` (lane card-door-in-chat's U2 contract, lines/card-door-in-chat-b079b-u2.md: none · done · app-first · asked ·
// waiting · not-placed). THE LAWS:
//   1 THE COST WORDS ARE TRUE OR ABSENT: the dialog draws bl-jobs' settled sentences only; a count the read does not carry is not drawn;
//     the date is said only as the administrator's own asked date (r6768 (1)) — and, since U7, the quiet road's own dates (the road's
//     opening, «Not now»'s end, the quiet restart's day), each the hub's own instant.
//   2 THE PROGRESS VIEW NEVER RELOADS A PAGE THAT HOLDS UNSAVED WORK: it asks the app's ONE hold (app._pageHoldsWork — the stale watch's
//     own rule, moved, not copied) and says the release's own held words (stale-watch STALE_WORDS.unsaved) with a Reload button.
//   3 THE OWNER's REASON AND CONTACT ARE ANOTHER PARTY's TEXT: set by textContent, never through the dictionary, never as markup.
//   4 NO GREYED BUTTON (a state that offers nothing draws none); no close control on the strip; ONE button; the phone's size holds.
//   5 NO EXISTING STRIP's CODE CHANGES (it seats itself after the last present of the maintenance banner, the vault strip and the held
//     store strip — each of those inserts itself at the top or after the others); theme variables; the project's dialog shell; every
//     sentence in zh and ja; no stored page value.
//   6 NOTHING IS DRAWN unless the state says so: none, done (the hub's verdict, «no third sign» — except U7's ONE strip after a restart
//     nobody pressed), a state this build does not know (the reserved restarting / failed, K6's release states) — nothing.
// The progress line lives IN the strip, never a modal over the page (r6768 (3)): a page that holds unsaved words keeps them reachable.
// K6 (row B-079b, lane card-door-in-chat — 主开发 r7033 / r7035; memo-3 row K6): THE SENTENCES OF THE ROAD, a delta on this file. Only
// «waiting» with K2's optional `release` (a pod with the road, record line 2803) changes, and the progress view's words on such a pod;
// without the field every sentence above stays word for word. Each state names its moment: asking and released and maybe draw no
// button (a release on its way cannot be called back — said); held and unreached keep [Cancel]; refused says the service's code in
// the page's own words with [Restart now] (a fresh consent: the hub calls again, and the service answers again — the same words while
// its cause stands); late draws [Restart now] and [Cancel], the one two-button state (memo-3). The cost dialog's button says what a
// press does NOW on every kind of pod («Allow the restart»): the page cannot tell the road before the press.
// U7 THE QUIET RULE (row B-079b, lane card-door-in-chat — 主开发 r7872 / r7875; memo states 4 / 5 / 8): OVERDUE (its four sentences:
// by itself; not quiet since {date} and why, in ONE closed word; put off until {date}; the administrator does it — the service no
// longer releases, r7875 (2) — or paused), ANNOUNCED with [Not now], a quiet wish's waiting with [Not now], the ONE strip after a
// restart nobody pressed with [OK]. Before the deadline the asked strip and the dialog say the road (r7875 (4): drawn now, true with
// this unit). THE PING: a person's key or pointer press, while the road is open only, at most one in five minutes (at once in an
// announcement: any activity cancels it), carrying whether this page holds unsaved work (the app's ONE hold) — nothing else.
import { t, resolveLang } from './i18n.js';
import { createModalShell, fetchJson } from './utils.js';
import { UI_ICONS } from './icons.js';
import { waitServerReady } from './boot-ladder.js';
import { bootDeps } from './boot-splash.js';
import { STALE_WORDS } from './stale-watch.js';
import { stampAt as pageStamp } from './page-time.js';   // the page's own date and hour (its zone, its language) — test-ui-language ⑦

const DRAWN = Object.freeze(['app-first', 'asked', 'waiting', 'not-placed', 'overdue', 'announced']);   // U7: + the quiet road's two states (and done's one strip)
const LATE_MS = 20 * 60 * 1000;   // the memo's 20 minutes of patience (not the startup probe's 15: values.yaml:61-77)
const PROBE_MS = 4000;

const W = Object.freeze({
  notPlaced: 'An update is on its way but is not ready here yet. Nothing to do for now.',
  appFirst: 'This update needs a newer VibeSpace first. Nothing stops for that.',
  asked: 'A restart is needed for an update: {reason}',
  askedBy: 'The administrator asks for the restart by {date}.',
  waitingByHand: 'Restart allowed. The administrator does the restart at the next round; it may come at any moment from now.',
  waitingPaused: 'Restart allowed. The administrator has paused updates for now.',
  // U4's round (主开发 r7114 (3)): the «gone» words follow the variant, and say what IS true even when the hold keeps the page — it
  // reconnects (the settled words of the cost dialog), it does not promise to come back on its own
  gone: 'VibeSpace has stopped answering. A restart for the update was allowed, so the administrator has probably started it. This page reconnects by itself when the restart is over.',
  goneMinutes: 'VibeSpace has stopped answering. A restart for the update was allowed, so the administrator has probably started it. This page reconnects by itself when the restart is over, usually in about {m} minutes.',
  gonePaused: 'VibeSpace has stopped answering. Updates are paused for now, so this may not be the update. This page reconnects by itself when VibeSpace is back.',
  late: 'VibeSpace has not come back yet. Nothing in the home folder is lost.',
  whatItDoes: 'What a restart does…',
  cancel: 'Cancel',
  reload: 'Reload the page',
});
// U7: THE QUIET ROAD's SENTENCES (memo states 4 / 5 / 8)
const Q = Object.freeze({
  overdue: "This pod's update is due. It restarts by itself the first time nothing has run and nobody has used it for 2 hours.",
  overdueNot: "This pod's update is due. It restarts by itself the first time nothing has run and nobody has used it for 2 hours. It has not been quiet since {date}: {why}.",
  overdueNow: "This pod's update is due. It restarts by itself the first time nothing has run and nobody has used it for 2 hours. It is not quiet now: {why}.",
  overdueScreen: "This pod's update is due. It waits while {name} is open on its own terminal screen, where its work cannot be seen. End it, or update now.",
  overdueShell: "This pod's update is due. It waits while a program runs in the terminal {name}. Let it finish, or update now.",
  overdueWork: "This pod's update is due. It waits while a program is working on this pod: {name}. Let it finish, or update now.",
  updateNow: 'Update now…',
  overdueLater: "This pod's update is due. It is put off until {date}; after that it restarts by itself at a quiet time.",
  overdueEnded: "This pod's update is due. The administrator does the restart; it does not happen by itself.",
  overduePaused: "This pod's update is due. The administrator has paused updates for now.",
  announced: 'Quiet now: this pod restarts for its update in 10 minutes.',
  quietWaiting: 'Nobody is using this pod: it restarts for its update now. Using it puts this off.',
  doneQuiet: 'This pod was updated on {date}. Unlock the vault, then resume the conversations.',
  askedRoad: 'After {date} it restarts by itself at a quiet time.',
  askedRoadAt: 'After that it restarts by itself at a quiet time.',   // 主开发 r8628 (1): the road opens AT the deadline (the common case): ONE time named
  smallLine: 'After {date}, the first time nobody has used this pod for 2 hours, it restarts by itself and comes back locked.',
  notNow: 'Not now',
  ok: 'OK',
});
/** WHY a pod is not quiet: ONE closed word each — EQUAL to src/pod-update-model.js QUIET_WHY (a leg holds them equal; copied, not
 *  required, so the page's bundle carries no model) */
const QUIET_WHY_WORDS = Object.freeze({
  up: 'the hub started less than two hours ago', watch: 'it has been watched for less than two hours', waiting: 'a conversation is waiting for an answer', turn: 'a conversation is working',
  queue: 'a message is waiting to be handed to a conversation', cli: 'a conversation has work of its own running', task: 'a task is running',
  schedule: 'a schedule is due soon', terminal: 'a terminal is busy', person: 'someone used this pod', page: 'someone used this pod',
  unsaved: 'a page holds unsaved work', browser: 'a browser is in use', transfer: 'a file transfer is running',
  updating: 'VibeSpace is updating itself', hours: 'it is within working hours', unknown: 'something it cannot see may be running',
  screen: 'a conversation is open on its own terminal screen', work: 'a program is working on this pod', dav: 'files were copied over WebDAV',
});
const PING_MS = 300000;   // U7: one ping in five minutes
/** r8242 / r8259: the holds the strip NAMES (the name its own text node, «Update now…» beside it) → their sentence */
const NAMED_HOLDS = Object.freeze({ screen: 'overdueScreen', terminal: 'overdueShell', work: 'overdueWork' });
const stampMs = (ms) => (Number.isFinite(ms) ? pageStamp(ms, { full: true, words: true }) : '');
/** A press's refusal, by its code (the U2 contract's closed REFUSALS) — said where it was pressed. */
const REFUSAL_WORDS = Object.freeze({
  bearer: 'Only a person on this page can do this',
  'not-the-page': 'This press did not come from this page — reload it and press again',
  none: 'There is no update to restart for now',
  'not-the-target': 'The update changed — read it again',
  'app-first': 'VibeSpace must be updated first',
  'not-placed': 'This update is not ready here yet',
  'already-there': 'This update is already done',
  'store-unread': 'The update record could not be read — nothing was changed; try again',
  'not-written': 'The choice could not be saved — nothing was changed; try again',
  'bad-request': 'That press could not be read — reload the page and try again',
});
const NO_ANSWER = 'No answer — nothing was changed; try again';
// K6's cure (主开发 r7137 (2)): a strip press with no answer in its own bound — the button comes back, and the person is told the truth
const NOT_CONFIRMED = 'The choice could not be confirmed. It may still take effect.';
const PRESS_BOUND_MS = 15000;
/** K6's cure (r7137 (1)): a lookup by a code's name reads the table's OWN names only (never «constructor», «toString», «__proto__») */
const ownWord = (table, code) => (typeof code === 'string' && Object.prototype.hasOwnProperty.call(table, code) ? table[code] : null);
/** K6: the road's sentences (the strip, «waiting» with `release`; the progress view on such a pod) */
const R = Object.freeze({
  asking: 'Restart allowed. Asking for it now; it begins within seconds.',
  held: 'Restart allowed. It begins as soon as the update service can take it.',
  released: 'VibeSpace is restarting for the update. This page reconnects by itself when the restart is over. A restart already on its way cannot be called back.',
  releasedMinutes: 'VibeSpace is restarting for the update. This page reconnects by itself when the restart is over, usually in about {m} minutes. A restart already on its way cannot be called back.',
  maybe: 'The restart may be starting. If it does, this page reconnects by itself when it is over.',
  unreached: 'The update service did not answer. This VibeSpace runs as before; it is asked again shortly.',
  refused: 'The update service said no: {why}. Nothing stopped.',
  refusedBare: 'Nothing stopped.',
  late: 'The restart did not start in time. Nothing stopped.',
  restartNow: 'Restart now',
  askAgain: 'Ask again',   // 主开发 r7325: under a refusal a press only asks again (the same consent); «Restart now» stays in late, where it is true
});
/** K6: the service's refusal codes (K2's closed list), worded by the page — never a word of the service */
const RELEASE_CODE_WORDS = Object.freeze({
  'not-known': 'it does not know this VibeSpace',
  clock: 'this VibeSpace\'s clock does not match',
  'not-the-target': 'the update has changed',
  paused: 'updates are paused for now',
  'not-staged': 'the update is not prepared for this VibeSpace yet',
  closed: 'the update round is closed',
  gone: 'it could not find this VibeSpace',
});

let app = null, body = null, view = null /* null | 'gone' | 'held' | 'late' */, waitSeq = 0, lateTimer = null, said = '';
let pressing = false;   // U4's round (主开发 r7114 (1)): a strip press is out — its button is not drawn, a second press is ignored

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const stateOf = (b) => (b && b.ok === true && typeof b.state === 'string' ? b.state : 'none');
/** The owner's reason in the page's language, else its English — the owner's own text (law 3: never through t()). */
const reasonOf = (target) => { const r = target && target.reason; if (!r || typeof r !== 'object') return ''; const lang = resolveLang(); return String(r[lang] || r.en || ''); };
// 主开发 r7213 (a): the deadline is an INSTANT («YYYY-MM-DDTHH:MM:SSZ», U1's parseTarget), so it is said with its hour in the page's zone —
// a day alone read «by Dec 7» for midnight UTC of the 8th, an afternoon of the 7th in the page's zone
const dateOf = (iso) => stampMs(Date.parse(String(iso || '')));   // U7: the ONE drawing of a date (stampMs above): the deadline and the quiet road's dates alike
const minutesOf = (target) => { const m = Number(target && target.minutes); return Number.isInteger(m) && m >= 1 && m <= 120 ? m : null; };
/** K6: the call's state when the body carries it (a pod with the road), else null */
const releaseOf = (b) => { const r = b && b.release; return r && typeof r === 'object' && typeof r.state === 'string' ? r : null; };
const releasedWords = (target) => { const m = minutesOf(target); return m ? t(R.releasedMinutes, { m }) : t(R.released); };
/** THE «gone» WORDS, chosen at ONE place (K6's cure, 主开发 r7137 — the must): with the road, by the release's STATE — released, and
 *  asking (which begins within seconds), say the release's sentence; EVERY other state says the paused words when the target is
 *  paused, else the sentence that promises nothing. A connection that falls for another reason never says a release is on its way.
 *  Without the road: U4's words by the variant. */
function goneWords(b, target) {
  const rel = releaseOf(b), paused = !!b && b.variant === 'paused', m = minutesOf(target);
  if (rel) return rel.state === 'released' || rel.state === 'asking' ? releasedWords(target) : paused ? t(W.gonePaused) : t(R.maybe);
  return paused ? t(W.gonePaused) : m ? t(W.goneMinutes, { m }) : t(W.gone);
}
/** K6: the road's sentence into `parts`, and its buttons [first, second] (null = none); null for a state this build does not know */
function roadDraw(rel, target, parts) {
  const cancel = [t(W.cancel), () => withdraw()], again = [t(R.restartNow), () => restartNow()], ask = [t(R.askAgain), () => restartNow()];
  switch (rel.state) {
    case 'asking': parts.push(t(R.asking)); return [null, null];
    case 'held': parts.push(t(R.held)); return [cancel, null];
    case 'released': parts.push(releasedWords(target)); return [null, null];
    case 'maybe': parts.push(t(R.maybe)); return [null, null];
    case 'unreached': parts.push(t(R.unreached)); return [cancel, null];
    case 'refused': { const why = ownWord(RELEASE_CODE_WORDS, rel.code); parts.push(why ? t(R.refused, { why: t(why) }) : t(R.refusedBare)); return [ask, null]; }
    case 'late': parts.push(t(R.late)); return [again, cancel];
    default: return null;
  }
}

/** The strip's place: after the last present standing strip (each inserts itself at the top or after another), else first. */
function seat(strip) {
  const wrap = document.getElementById('main-wrapper');
  if (!wrap) return false;
  const after = ['store-held-strip', 'vault-lock-strip', 'maintenance-banner'].map((id) => document.getElementById(id)).find((x) => x && x.parentNode === wrap);
  const before = after ? after.nextSibling : wrap.firstChild;
  if (strip.parentNode !== wrap || strip.previousSibling !== (after || null)) wrap.insertBefore(strip, before);
  return true;
}

/** THE ONE DRAW, from the body (and the page's own progress view). */
function draw() {
  const st = stateOf(body);
  let strip = document.getElementById('pod-update-strip');
  const quietDone = st === 'done' && body && body.variant === 'quiet';   // U7: the ONE strip after a restart nobody pressed
  if (!view && !DRAWN.includes(st) && !quietDone) { strip?.remove(); return; }
  if (!strip) {
    strip = el('div', 'pod-update-strip');
    strip.id = 'pod-update-strip';
    strip.setAttribute('role', 'status');
  }
  if (!seat(strip)) return;
  const target = body && body.target;
  const ic = el('span', 'pus-ic'); ic.innerHTML = UI_ICONS.refresh || '';
  const text = el('span', 'pus-text');
  const parts = [];
  let button = null, second = null;   // K6: late alone draws a second
  if (view === 'held') { parts.push(t(STALE_WORDS.unsaved)); button = [t(W.reload), () => location.reload()]; }
  else if (view === 'late') { parts.push(t(W.late)); if (target && target.contact) parts.push({ own: String(target.contact) }); button = [t(W.reload), () => location.reload()]; }
  else if (view === 'gone') parts.push(goneWords(body, target));   // K6: a pod with the road was released by the press, not by the administrator
  else if (st === 'not-placed') parts.push(t(W.notPlaced));
  else if (st === 'app-first') { parts.push(t(W.appFirst)); if (app && app._repoDir && typeof app._showUpdateConfirmDialog === 'function') button = [t('Update VibeSpace…'), () => app._showUpdateConfirmDialog()]; }
  else if (st === 'asked') {
    // law 3: the frame is worded, the reason stays the owner's text (a text node of its own, never handed to t())
    const [before, after] = t(W.asked).split('{reason}');
    parts.push(before || '', { own: reasonOf(target) }, after || '');
    const by = dateOf(target && target.deadline); if (by) parts.push(' ' + t(W.askedBy, { date: by }));
    const qr = body.quietRoad, open = qr && Number.isFinite(qr.openAt) ? qr.openAt : null;   // U7 (r7875 (4)): the road, said before it opens — only when it can go by itself
    // r8628 (1): the road opens at the later of the deadline and «this pod first showed the notice + 48 hours» (memo «THE QUIET RULE»): AT the
    // deadline the sentence names ONE time; only a notice first shown under 48 hours before it names the later one
    if (open !== null && qr.byItself === true) parts.push(' ' + (open === Date.parse(target && target.deadline) ? t(Q.askedRoadAt) : t(Q.askedRoad, { date: stampMs(open) })));
    button = [t(W.whatItDoes), () => openCostDialog()];
  } else if (st === 'overdue') {   // U7: memo state 4
    const q = body.quietRoad || {};
    let screenHolds = false;
    if (body.variant === 'ended' || body.variant === 'by-hand') parts.push(t(Q.overdueEnded));   // past the service's end, or no release road at all: the administrator's hand
    else if (body.variant === 'paused') parts.push(t(Q.overduePaused));
    else if (q.laterUntil) parts.push(t(Q.overdueLater, { date: stampMs(q.laterUntil) }));
    // 主开发 r8242: an agent's terminal screen left open holds it back — said by the conversation's name (its own text node), the press
    // that updates now beside it
    // r8259: the same for a busy shell terminal (its conversation's name) and a program at work (its short name and number)
    else if (q.quiet !== true && NAMED_HOLDS[q.why] && typeof q.heldBy === 'string' && q.heldBy && !Number.isFinite(q.since)) { const [b, a] = t(Q[NAMED_HOLDS[q.why]]).split('{name}'); parts.push(b || '', { own: q.heldBy }, a || ''); screenHolds = true; }
    // r8207 (9): the TRUE time — since the last break the look saw (or «not quiet now» while a fact is broken this moment)
    else if (q.quiet !== true && QUIET_WHY_WORDS[q.why]) parts.push(Number.isFinite(q.since) ? t(Q.overdueNot, { date: stampMs(q.since), why: t(QUIET_WHY_WORDS[q.why]) }) : t(Q.overdueNow, { why: t(QUIET_WHY_WORDS[q.why]) }));
    else parts.push(t(Q.overdue));
    button = [t(screenHolds ? Q.updateNow : W.whatItDoes), () => openCostDialog()];   // the same press (memo state 4): the cost first, then «Allow the restart»
  } else if (st === 'announced') {   // U7: memo state 5
    parts.push(t(Q.announced));
    button = [t(Q.notNow), () => stripPress('later')];
  } else if (st === 'waiting' && body.variant === 'quiet' && !releaseOf(body)) {   // U7: the quiet wish, before its call says more
    parts.push(t(Q.quietWaiting));
    button = [t(Q.notNow), () => stripPress('later')];
  } else if (quietDone) {   // U7: memo state 8
    parts.push(t(Q.doneQuiet, { date: stampMs(body.doneAt) }));
    button = [t(Q.ok), () => stripPress('ack')];
  } else if (st === 'waiting') {
    // K6: with the road, its state's sentence — but a paused target keeps U4's paused words unless a release is already on its way
    const rel = releaseOf(body);
    const road = rel && (body.variant !== 'paused' || rel.state === 'released' || rel.state === 'maybe') ? roadDraw(rel, target, parts) : null;
    if (road) [button, second] = road;
    else {
      parts.push(body.variant === 'paused' ? t(W.waitingPaused) : t(W.waitingByHand));
      button = [t(W.cancel), () => withdraw()];
    }
  }
  for (const p of parts) text.append(typeof p === 'string' ? document.createTextNode(p) : el('span', 'pus-own', p.own));
  const kids = [ic, text];
  if (pressing) { button = null; second = null; }   // U4's round (1): while a strip press is out its buttons are not drawn
  if (button) { const b = el('button', 'pus-go', button[0]); b.type = 'button'; b.addEventListener('click', button[1]); kids.push(b); }
  if (second) { const b = el('button', 'pus-go pus-second', second[0]); b.type = 'button'; b.addEventListener('click', second[1]); kids.push(b); }
  if (said) kids.push(el('span', 'pus-said', said));
  strip.replaceChildren(...kids);
  strip.dataset.state = view || st;
}

function take(b) { const was = stateOf(body); body = b && b.ok === true ? b : { ok: true, state: 'none' }; said = ''; if (!view) draw(); if (stateOf(body) === 'announced' && was !== 'announced') ping(true); }   // r8207 (9): a page holding work answers an announcement
/** 主开发 r7213 THE NEWEST READ WINS: the hub pushes every change it makes, on ONE ordered socket, so a push that came while a
 *  request was out is at least as new as that request's own answer (made at some moment of it) — the answer is then NOT drawn,
 *  and the later pushes (already on their way) carry the rest. A press's reply made while the hub was asking, arriving after
 *  the pushed answer of the service, drew «asking» for ever (the hub pushes an unchanged state once). No push while it was out:
 *  the answer is the newest the page has, and it is drawn. */
let pushes = 0;
async function read() { const at = pushes; const b = await fetchJson('/api/pod-update'); if (at === pushes) take(b); }
const wordsOfRefusal = (r) => t((r && ownWord(REFUSAL_WORDS, r.code)) || NO_ANSWER);
async function press(kind) {
  const id = body && body.target && body.target.id;
  const at = pushes;
  const r = await fetchJson(`/api/pod-update/${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
  if (r && r.ok === true) { if (at === pushes) take(r); return null; }   // r7213: a push came while it was out — that push stands
  return wordsOfRefusal(r);
}
/** U4's round (主开发 r7114 (1)): ONE strip press at a time — while it is out the strip draws no button and a second press is ignored;
 *  a refusal draws the button again with its sentence */
async function stripPress(kind) {
  if (pressing) return;
  pressing = true; said = ''; draw();
  let why = null;
  let bound = null;
  try { why = await Promise.race([press(kind), new Promise((r) => { bound = setTimeout(() => r(t(NOT_CONFIRMED)), PRESS_BOUND_MS); })]); } finally { clearTimeout(bound); pressing = false; }   // K6's cure (r7137 (2)): a request that never settles leaves no strip without its button
  if (why) said = why;
  draw();
}
async function withdraw() { return stripPress('withdraw'); }
/** K6: [Restart now] — a fresh consent (with the road the hub renews the wish's time and calls at once) */
async function restartNow() { return stripPress('consent'); }

/** THE COST DIALOG (law 1): bl-jobs' settled sentences, in their groups; the owner's reason as text; the press records the wish. */
const COST = Object.freeze([
  ['What stops', [
    'Every running conversation stops. A reply being written at that moment is cut off where it is. Everything already written stays in its history.',
    'Terminals on this pod close for good. A terminal cannot be resumed and its earlier output is not shown again; a new one must be opened.',
    'Background tasks running at that moment end and are marked interrupted. They are not run again by themselves.',
    'A one-time schedule whose time falls inside the restart is reported as missed. It is not run.',
    'A conversation set to auto-continue when a usage limit resets loses that setting.',
    'A message waiting in a conversation\'s queue is not sent after the restart and does not come back into the message box. It must be sent again.',
    'Agent browsers and desktop app windows close.',
    'Programs installed by hand outside the home folder (system packages, global tools) and the system\'s temporary files are gone.',
    'Text typed in an editor and not saved lives only in that browser tab. Save first.',
  ]],
  ['What is kept', [
    'Every file in the home folder, every conversation\'s history, settings, layouts, and what the vault holds.',
    'VibeSpace\'s own version: an update made with “Update VibeSpace…” stays.',
    'The sign-in to this page.',
    'A chat running on a paired machine keeps running there. After the restart it shows as stopped; Resume joins the same running chat.',
    'A terminal on a paired machine is kept where that machine has dtach and the terminal runs Claude Code or a resumed conversation. Any other terminal there is lost.',   // B-fb3d (主开发 r15441)
    'An agent browser\'s sign-ins stay: its profile is kept in the home folder. A browser set not to keep its state starts empty.',
  ]],
  ['What comes back by itself', [
    null,   // this page's own line: with or without the measured minutes
    'Services set to stay up start again. One that needs the vault waits for the unlock.',
    'Scheduled jobs run at their next time.',
    'Storage mounts are mounted again. A storage mount whose key is in the vault connects again by itself as soon as the vault is unlocked.',
    'Files still being sent to a storage mount are sent when that storage connects again (one whose key is in the vault: after the unlock).',
  ]],
  ['What must be done after', [
    'Unlock the vault (the second password). Until then device links, the relay and account switching wait, and so does a conversation whose folder is on a machine or a storage mount.',
    'Resume the conversations. “Resume all” is offered when two or more were stopped; a single one has its own Resume bar.',
  ]],
  ['One thing that may happen by itself', [
    'A stopped conversation is resumed when something is delivered to it: the report of a task this restart cut, a reminder, a message from another conversation. This is the same rule as after any restart.',
  ]],
]);
const PAGE_BACK = 'This page reconnects by itself when the restart is over. It says so if that takes more than 20 minutes.';
const PAGE_BACK_MINUTES = 'This page reconnects by itself when the restart is over, usually in about {m} minutes. It says so if that takes more than 20 minutes.';
const WHY_IMAGE = '(system image {image})';

/** (exported for the phone census's opener, with a body of its own; the strip opens it on the read's body) */
export function openCostDialog(b = body) {
  if (stateOf(b) !== 'asked' && stateOf(b) !== 'overdue') return;   // U7: OVERDUE keeps the same button
  const target = b.target || {};
  const sh = createModalShell({ id: 'pod-update-dialog', title: t('Restart for the update'), kind: 'decision', escapeToClose: true }); // decision: a consent — the person agrees to restart for the update after reading its cost; Escape and the backdrop decide nothing
  if (!sh || !sh.body) return;
  const box = el('div', 'pud-body');
  const why = el('p', 'pud-why');
  why.append(el('span', 'pus-own', reasonOf(target)));   // law 3: the owner's reason, as text
  if (target.image) { why.append(document.createTextNode(' ' + t(WHY_IMAGE, { image: String(target.image) }))); }
  box.append(why);
  for (const [head, lines] of COST) {
    box.append(el('h4', 'pud-head', t(head)));
    const ul = el('ul', 'pud-list');
    for (const l of lines) { const m = minutesOf(target); ul.append(el('li', null, l === null ? (m ? t(PAGE_BACK_MINUTES, { m }) : t(PAGE_BACK)) : t(l))); }
    box.append(ul);
  }
  const qr = b.quietRoad, open = qr && Number.isFinite(qr.openAt) ? qr.openAt : null;   // U7 (r7875 (4)): the small line — the road, and that it comes back LOCKED
  if (open !== null && qr.byItself === true) box.append(el('p', 'pud-small', t(Q.smallLine, { date: stampMs(open) })));
  const saidEl = el('p', 'pud-said'); saidEl.setAttribute('role', 'alert'); saidEl.hidden = true;
  const actions = el('div', 'dialog-footer');   // 主开发 r7204: the shell's own action row, OUTSIDE the scrolled body — it stays in view while the text scrolls, on a desktop and a phone
  const go = el('button', 'btn-create pud-go', t('Allow the restart')); go.type = 'button';   // K6 (r7033): what the press does NOW on every pod; the strip then says the moment
  const later = el('button', 'btn-cancel pud-later', t('Not now')); later.type = 'button';
  go.addEventListener('click', async () => {
    go.hidden = true; later.hidden = true;   // law 4: no greyed button — while the press is in flight there is none
    const why2 = await press('consent');
    if (!why2) { sh.close?.(); return; }
    if (!saidEl.isConnected) { said = why2; draw(); return; }   // U4's round (主开发 r7114 (2)): the dialog was closed (Escape) while the press was out — the refusal is said in the strip
    saidEl.textContent = why2; saidEl.hidden = false; go.hidden = false; later.hidden = false;   // said where it was pressed
  });
  later.addEventListener('click', () => sh.close?.());
  actions.append(later, go);   // the app's action rows: the plain answer on the left, the ONE filled button (the consent) on its right
  sh.body.append(box);
  sh.dialog.append(saidEl, actions);   // the refusal's sentence stays where it is pressed: just above the two answers, in view with them
}

/** THE PROGRESS VIEW (law 2): the socket fell while a restart was allowed. «Unreachable, then reachable» is the restart; a blip whose
 *  hub answers at once is no restart (the strip is drawn again from a fresh read). At ready: a reload — unless the page holds unsaved
 *  work (the app's ONE hold), then the release's own held words and a Reload button. After 20 minutes it says so; the wait goes on. */
async function gone() {
  if (view) return;
  view = 'gone'; draw();
  const seq = ++waitSeq;
  clearTimeout(lateTimer);
  lateTimer = setTimeout(() => { if (seq === waitSeq && view === 'gone') { view = 'late'; draw(); } }, LATE_MS);
  let down = false;
  try { const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), PROBE_MS); const r = await fetch('/api/boot', { cache: 'no-store', signal: ac.signal }); clearTimeout(tm); down = !r.ok; } catch { down = true; }
  if (seq !== waitSeq) return;
  if (!down) { view = null; clearTimeout(lateTimer); await read(); return; }
  for (;;) {
    const r = await waitServerReady({ ...bootDeps() });
    if (seq !== waitSeq) return;
    if (r && r.ok) break;
  }
  clearTimeout(lateTimer);
  if (app && typeof app._pageHoldsWork === 'function' && app._pageHoldsWork()) { view = 'held'; draw(); return; }
  location.reload();
}

// U7: THE PING — a person's key or pointer press while a target stands (asked, overdue, announced, a quiet wish: 主开发 r8207 (2)), at
// most one in five minutes (at once on a new state). r8207 (9): a page that holds unsaved work SAYS so every five minutes (`auto`: no
// activity stamp) and when an announcement arrives; it says «no more» once the work is saved. The hub forgets a page that stopped
// saying it (closed) after two missed repeats; the text itself stays in its tab (the progress view never reloads a page holding work)
const PAGE_KEY = (() => { try { const a = new Uint8Array(8); window.crypto.getRandomValues(a); return Array.from(a, (x) => x.toString(16).padStart(2, '0')).join(''); } catch { return ''; } })();
let pingAt = 0, pingState = '', heldSaid = false;
const pingable = (b) => { const st = stateOf(b); return st === 'asked' || st === 'overdue' || st === 'announced' || (st === 'waiting' && !!b && b.variant === 'quiet'); };
const holdsWork = () => !!(app && typeof app._pageHoldsWork === 'function' && app._pageHoldsWork());
function ping(auto) {
  const unsaved = holdsWork();
  if (auto && !unsaved && !heldSaid) return;   // the page's own repeat: nothing to say
  heldSaid = unsaved;
  fetchJson('/api/pod-update/active', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: body && body.target && body.target.id, unsaved, ...(PAGE_KEY ? { page: PAGE_KEY } : {}), ...(auto ? { auto: true } : {}) }) }).catch(() => {});
}
function pingOnPress(e) {
  if (!e || e.isTrusted !== true) return;   // a person's press only
  const st = stateOf(body);
  if (!pingable(body)) { pingState = st; return; }
  const n = Date.now(), first = st !== pingState;
  pingState = st;
  if (!first && n - pingAt < PING_MS) return;
  pingAt = n;
  ping(false);
}

/** app.js's ONE init line: the first read, the push, the socket's fall and return. Nothing stored on the page. */
export function initPodUpdate(a) {
  app = a;
  read();
  document.addEventListener('keydown', pingOnPress, { capture: true, passive: true });   // U7: the ping (memory on the hub only)
  document.addEventListener('pointerdown', pingOnPress, { capture: true, passive: true });
  setInterval(() => { if (pingable(body)) ping(true); }, PING_MS);   // r8207 (9): unsaved work said for as long as the page holds it
  a?.ws?.onGlobal?.((m) => { if (m && m.type === 'pod-update') { const { type, ...b } = m; pushes++; take(b); } });
  a?.ws?.onStateChange?.((connected) => {
    if (!connected) { if (stateOf(body) === 'waiting') gone(); return; }
    if (!view) read();
  });
}
