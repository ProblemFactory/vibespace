'use strict';
/**
 * A HOLD IN THE PROGRAM's OWN HANDS (piece 3 of spending, 2026-12-31) — ORCH: what a program begins by itself (a timer, a loop, a helper's end, a goal) never comes by the hub's gate, so its chat wrapper stops it, and this is the hub's
 * side of that: it tells the wrapper of a member on hold, hears what the wrapper says, and gives one that starts anew the hold from its first moment. The wrapper's laws and the lines' form: src/program-hold.js.
 *   hub → wrapper   { type: 'hold', on: true, until, id } · { type: 'hold', on: false, id }      at a start: VIBESPACE_HOLD, the first of the two, with the goal that is aside
 *   wrapper → hub   `webui_hold`: that it began or ended and by whom, what it cut, what of that had left already and is paid, the words that would be lost with it, and how its goal stands
 *   · A WRAPPER THAT DOES NOT SAY `caps.hold` IS NEVER SENT THE FRAME: it runs on as it was started, and whoever put the hold was told so.
 *   · AS A HOLD ENDS the wrapper is told first and has ANSWER_MS to say its sum; the gate stays shut so long (src/server/member-holds.js), and the words of what it cut go in with whatever else waited, in that one turn.
 *   · A GOAL that was set aside stands with the hold in the team's record, for the program that is told to clear it may end; it comes back at the word that the hold is over, and nobody else gives it back. Where no program of it is there at
 *     that moment (it was stopped, or this hub has not taken it up yet) its words go to the conversation, for its next turn: the record is over, and nothing else may know them. Its turn is the program's own: a goal alone that was stopped wants no turn beside it.
 *   · A LAST WORD THAT COMES LATE, or to a hub that started meanwhile, is taken as one in time is: what it holds stands nowhere else.
 *   · THE USER WROTE where the hub does not hear it (the command in a terminal speaks with the wrapper itself): the wrapper says so, and the hold is over.
 *   · THEY AGREE AGAIN BY THEMSELVES (`settle`): after a start of the hub, and where a conversation goes on under another id, the wrapper that is held hears so and the one that is held no more hears that.
 */
const ANSWER_MS = 1500, AGAIN_MS = 15e3, WORDS_SAID = 3500, ROWS_SAID = 12;

/**
 * @param {object} o
 * @param {() => object|null} o.holds            src/server/member-holds.js
 * @param {(id: string, s: object) => boolean} o.can   does the wrapper of this session say that it can?
 * @param {(s: object, frame: object) => boolean} o.write   one line onto its input
 * @param {(id: string, s: object) => Promise<object|null>} o.sideOf   what its side file says of a hold (`hold`), null: nothing
 * @param {(hold: object) => void} o.runsOn     its program has a goal that it could not set aside: it goes on under this hold, turn after turn (said once a hold)
 * @param {(key: string, text: string, waits: boolean, id?: string) => void} o.bring   words that go to that conversation with what else waits there · `waits`: they want that turn, whatever else waits, at the end of the hold `id`
 */
function create({ holds, sessions, keyOf, can, write, sideOf = async () => null, bring = () => { }, runsOn = () => { }, now = () => Date.now(), log = () => { }, setTimer = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, clearTimer = (t) => clearTimeout(t) }) {
  const ranOn = new Set();   // the holds of which that was said
  const waiting = new Map();   // session and hold → who waits for the wrapper's last word about it
  const heard = new Map(), told = new Set(), of = (id, hold) => `${id} ${hold}`;   // …the last word that came before anybody asked (the user wrote, and the wrapper ends it by itself) · whose sum has gone in: a wrapper that is asked says it once more
  const chat = (s) => !!s && s.mode === 'chat' && !s._ending;
  const liveOf = (h) => { const H = holds(); for (const [id, s] of sessions()) { if (!chat(s) || !H) continue; const x = H.heldNow(s); if ((x && x.id === h.id) || keyOf(s, id) === h.key) return { id, s }; } return null; };
  const frameOn = (h) => ({ type: 'hold', on: true, until: h.until, id: h.id }), tell = (id, s, h) => { if (!can(id, s) || !write(s, frameOn(h))) return false; s._holdTold = h.id; return true; };

  /** put, or its hour changed → is its program told? */
  function put(h) { const hit = liveOf(h); return !!hit && tell(hit.id, hit.s, h); }
  /** the word a wrapper starts with, for the conversation it takes up → text | null */
  function startWord(key) { const H = holds(), h = H && key ? H.heldNow(null, key) : null; return h && h.how !== 'unread' && !H.isEnding(h.id) ? JSON.stringify({ ...frameOn(h), ...(h.goal && h.goal.words ? { goal: { state: 'aside', words: h.goal.words, at: h.goal.at || null } } : {}) }) : null; }

  /** the wrapper of `s` hears that `hold` is over → its last word about it, ANSWER_MS at the most | null. One that it said before it was asked is the answer, and is waited for by nobody */
  function ask(id, s, hold) {
    const k = of(id, hold), had = heard.get(k) || null; heard.delete(k); s._holdTold = null;
    if (had) { write(s, { type: 'hold', on: false, id: hold }); return Promise.resolve(had); }
    const answer = new Promise((done) => { const t = setTimer(() => { waiting.delete(k); done(null); }, ANSWER_MS); waiting.set(k, (line) => { clearTimer(t); waiting.delete(k); done(line); }); });
    if (!write(s, { type: 'hold', on: false, id: hold })) { const f = waiting.get(k); if (f) f(false); }   // (false: the word did not go)
    // ONE THAT GIVES NO ANSWER (its bridge is down in that moment, or it is slow) MAY HOLD STILL, and nobody would tell it again: `settle` reads its side file anew, in a while
    return answer.then((line) => { if (!line) { s._holdSettled = null; s._holdLook = now() + AGAIN_MS; } return line; });
  }
  /** what its last word holds goes to the conversation, once, however often it says it → how many turns of the program's own were stopped */
  function goesIn(id, key, line) {
    const sum = stopped(line), text = keptWords(line, sum), k = of(id, line.id); if (told.has(k)) return sum;
    told.add(k); if (told.size > 200) told.delete(told.values().next().value);
    if (text) bring(key, text, sum > 0 || rowsOf(line).length > 0, line.id); return sum;
  }
  /** IT IS OVER: its wrapper hears so, and what it says of the time is waited for → { cut, paid } | null */
  async function over(h) {
    const hit = liveOf(h); if (!hit || !can(hit.id, hit.s)) { if (h.goal && h.goal.words) bring(h.key, goalWords(h.goal.words), false); return null; }
    const line = await ask(hit.id, hit.s, h.id); if (line === false && h.goal && h.goal.words) bring(h.key, goalWords(h.goal.words), false); if (!line) return null;   // (the word did not even go: what nobody else may know of its goal goes to the conversation)
    return { cut: goesIn(hit.id, keyOf(hit.s, hit.id) || h.key, line), paid: Number(line.paid) || 0 };
  }

  /** what the wrapper says, as its line comes by */
  function said(id, s, line) {
    const H = holds(); if (!H || !line || typeof line.id !== 'string') return;
    const g = line.goal; if (g && typeof g === 'object') { if (g.state === 'aside' && g.words) H.goalAside(line.id, { words: String(g.words), at: Number(g.at) || Date.now() }); else if (g.state === 'back' || g.state === 'dropped') H.goalAside(line.id, null); else if (g.state === 'kept' && !ranOn.has(line.id)) { ranOn.add(line.id); if (ranOn.size > 200) ranOn.delete(ranOn.values().next().value); log(`${line.id}: a goal runs on in ${keyOf(s, id) || id}: it could not be set aside`); const h = H.heldNow(s); if (h && h.id === line.id) runsOn(h); } }
    if (line.on !== false || !line.by) return;   // (a word about its goal alone says of nobody that it ended, and is no last word)
    const k = of(id, line.id), f = waiting.get(k); if (f) { f(line); return; } if (told.has(k)) return;
    if (line.by === 'clock') return;   // (by its hour: the hub's own clock says that end, and nothing goes before it: the wrapper is asked then, and says this again)
    const h = H.heldNow(s); if (line.by === 'person' && h && h.id === line.id) { heard.set(k, line); if (heard.size > 200) heard.delete(heard.keys().next().value); Promise.resolve(H.personWrote(s)).catch(() => { }); return; }
    goesIn(id, keyOf(s, id), line);   // it came past its time
  }

  /** DO THEY AGREE? Asked again and again (each change of the teams, each list of the sessions): a wrapper lives on while the hub starts anew, a word may have fallen between, and a conversation may go on under another id and its hold with it. A
   *  hold that a wrapper was not told of is told; one that was told and holds no more hears so; what the side file of one says that nobody here told is read once for each id of the conversation. ONE THAT IS ENDING IS NOT TOLD: `heldNow` names
   *  it until its program has answered, and a wrapper that heard of it anew in that moment would stop the very turn that brings what waited */
  async function settle() {
    const H = holds(); if (!H) return; const dark = () => !!(H.unread && H.unread());   // who is on hold cannot be read now: no program hears that its hold is over, nor of a new one. Asked again as the store reads
    for (const [id, s] of [...sessions()]) {
      if (dark()) return;
      const key = chat(s) ? keyOf(s, id) : null; if (!key) continue;
      const h = H.heldNow(s); if (h) { if (!H.isEnding(h.id) && (s._holdTold === h.id || tell(id, s, h))) s._holdSettled = key; continue; }
      // (WHETHER IT CAN IS NOT ASKED HERE: that may read a file on this thread, and a start of the hub asks for every conversation at once. One that was told can; of the others the side file says it, read off the loop, once: a
      // wrapper that holds wrote so there. A file that is not there yet is asked for again)
      const was = s._holdTold || null; if (!was && (s._holdSettled === key || (s._holdLook || 0) > now())) continue; s._holdSettled = key;
      let side = null; if (!was) { try { side = await sideOf(id, s); } catch { s._holdSettled = null; } if (!(side && typeof side.id === 'string') || H.heldNow(s)) continue; if (dark()) { s._holdSettled = null; return; } }
      log(`${key}: its program held what is over: it hears so`); const line = await ask(id, s, was || side.id); if (line) goesIn(id, key, line);
    }
  }
  return { put, over, said, settle, startWord };
}

/** the turns that its program began by itself and was stopped in, without its goal's: that one goes on by itself */
const stopped = (line) => ['timer', 'helper', 'message', 'other'].reduce((n, k) => n + (Number((line.cut || {})[k]) || 0), 0), rowsOf = (line) => (Array.isArray(line.kept) ? line.kept : []);
const goalWords = (words) => `While you were on hold your goal was set aside, and your program did not hear the end of the hold. If the goal is not set again by now, these were its words:\n${words}`;
/** WHAT ITS PROGRAM BEGAN MEANWHILE AND WAS STOPPED IN, for the conversation itself: the words that nothing in it holds. '' where there is nothing to say */
function keptWords(line, sum) {
  const rows = rowsOf(line), cut = line.cut || {}, how = { once: 'a timer', loop: 'your loop', schedule: 'a schedule' }; if (!sum && !rows.length) return '';
  const says = rows.slice(0, ROWS_SAID).map((k) => (k.kind === 'row' ? `- what waited in your queue${k.from ? `, from ${String(k.from).slice(0, 80)}` : ''}: ${k.text}` : `- ${how[k.how] || 'a timer'}${k.times > 1 ? `, ${k.times} times` : ''}: ${k.text || (Array.isArray(k.among) && k.among.length ? `one of these: ${k.among.map((a) => a.text).join(' | ')}` : 'its words are not known')}`));
  const beside = ['helper', 'message'].filter((k) => cut[k] > 0).map((k) => (k === 'helper' ? `${cut[k]} end${cut[k] === 1 ? '' : 's'} of a helper of yours` : `${cut[k]} message${cut[k] === 1 ? '' : 's'} of another agent`));
  const text = [sum ? `While you were on hold your own program began ${sum} turn${sum === 1 ? '' : 's'} by itself, and each was stopped.` : 'You were on hold, and what waited in your program\'s queue was taken out of it.', says.length ? `What would have been said there:\n${says.join('\n')}` : '', rows.length > ROWS_SAID || line.more ? 'There were more of them than are named here: look at your timers.' : '', beside.length ? `Not acted on yet, and in this conversation above: ${beside.join(' and ')}.` : ''].filter(Boolean).join('\n');
  return text.length > WORDS_SAID ? `${text.slice(0, WORDS_SAID)} …` : text;
}

module.exports = { create, keptWords, ANSWER_MS };
