'use strict';
/**
 * PURE (imports nothing) — WHAT A PERSON TICKED IN THE NEW SESSION FORM FOR THAT ONE CONVERSATION (row B-604a, 主开发 r16792): a channel account it may read, an automation key it may use, the tools it may take
 * without asking. The first two are grants in a store of their own, the third a setting of the conversation; each names the conversation by its id, and that id comes after the start.
 *
 * The page wrote them from its own memory, to whatever id the window showed first: an older conversation that a person brought back in that window took them and kept them, and a page closed before the id was known
 * lost them without a word. Now the hub owes them, in the session's record (`ticked`), and pays by the one word every other thing a start gives goes by (src/claude-lock-capture.js begunWord):
 *   own            given, once, by the store that keeps it (src/server/start-ticks.js)
 *   older, cannot  NOT given: OFFERED with the conversation itself (`offered` in its settings, src/stated-picks.js picksInto), for a person to give or let go
 *   asking, none   owed: shown over «What it may use», where a person can take it back
 * A GRANT IS NEVER GIVEN TWICE, NOR OVER WHAT A PERSON DID SINCE: «giving» stands on disk before the store is asked, and is struck once the store has it. A hub that ended in between asks the store: there, or offered.
 * One that a person gave or took back meanwhile is owed no more.
 * ITS END: a refusal is final at once; a store that cannot take it now is asked again a few times (STEPS_MS), then it is offered with that reason.
 *
 * WHAT WAS TICKED IS THE WINDOW'S (主开发 r17635): each conversation its own program BEGINS there (a clear, a branch, a paired machine's new program) has it from its first prompt on. A grant made anywhere else is that one
 * conversation's and stays with it. So the window keeps what was ticked beside the debt (`ticksHere`), each with the conversations that have it by the tick or are offered it (`had`), and owes it to each next one anew (`nextOf`):
 *   taken back from one of them, or that one left out of it   it leaves the window for good, whichever its program runs by then
 *   one of them cannot be asked now                           nothing is given: owed, and judged by what stands at the read
 *   brought back there, or not proven to have begun there     nothing: such a one is offered nothing by a next one's debt either
 * Both grants are ticked at the narrowest their store has (an account: drafts alone; a key: what that key opened), so «the narrower of the two» is whether it still stands. The tools are a setting: how the one before is
 * saved to run goes along by itself (src/stated-picks.js), narrowed or cleared, so the tick is spent with the first conversation that has them.
 *
 * A NAMED BROWSER PROFILE IS THE FOURTH (row B-8656, 主开发 r18328 a). No form ticks it: a person PICKS it for a conversation (its start, Session Properties, the card), and where that puts the conversation on the list of who may use
 * the profile, or finds it there by name, the pick is noted here as the window's (`hereWith`), and goes along by the same four edges. A pick from before this release is noted nowhere: the next conversation is refused by name.
 */
const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words a refusal through t()
const KINDS = Object.freeze(['channel', 'key', 'tools', 'browser']);
const TICKS_MAX = 64, ID_MAX = 200, NAME_MAX = 120, OFFERED_MAX = 64, PICK_CHARS = 4000, HAD_MAX = 64;
/** after a try the store could not take: the next one, and after the last of these none */
const STEPS_MS = Object.freeze([5000, 30000, 120000, 600000]);
/** a store whose list is not read yet: asked at this pace, uncounted (its own reading has a pace and a word of its own) */
const HELD_MS = 30000;
/** why something is offered and not given (the page's words: src/lib/start-ticks-ui.js) */
const WHYS = Object.freeze(['older', 'cannot', 'refused', 'full', 'gone', 'failed', 'restart', 'ended', 'went-on']);
const BAD = i18nKey('What was ticked for this conversation could not be read, so nothing was started. Reload this page and try again.');
const TOO_MANY = i18nKey('At most {n} channel accounts and automation keys can be ticked at a start, so nothing was started.');
const HUMAN = i18nKey('Only a person on this page can give a new conversation channel accounts or automation keys, so nothing was started.');

const str = (v) => (typeof v === 'string' ? v : '');
const isId = (v) => typeof v === 'string' && v.length > 0 && v.length <= ID_MAX && !/[\s\u0000-\u001f]/.test(v);
const same = (a, b) => a.kind === b.kind && a.id === b.id;
/** the tools' own row: the pick as the start judged it (src/backend-caps.js toolAllowlistArgs), a small object */
const pickOk = (p) => { try { return !!p && typeof p === 'object' && !Array.isArray(p) && JSON.stringify(p).length <= PICK_CHARS; } catch { return false; } };
const rowOk = (r) => !!r && KINDS.includes(r.kind) && isId(r.id) && (r.kind !== 'tools' || pickOk(r.pick));
/** WHO TICKED IT goes along with what is owed (the book of decisions: src/server/who-acts.js `kept` makes the words, and `again` reads them back): plain words of closed names, or none. Of a session's record alone: an offer, and what a page is shown, say
 *  nothing of it */
const WHO_FIELDS = Object.freeze(['kind', 'id', 'name', 'job', 'key', 'said']);
function whoBack(raw) { if (!raw || typeof raw !== 'object' || typeof raw.kind !== 'string') return null; const out = {}; for (const f of WHO_FIELDS) if (typeof raw[f] === 'string' && raw[f]) out[f] = raw[f].slice(0, ID_MAX); return out; }
const by = (r) => { const who = whoBack(r && r.who); return who ? { who } : {}; };
const bareRow = (r) => ({ kind: r.kind, id: r.id, name: str(r.name).slice(0, NAME_MAX), ...(r.kind === 'tools' ? { pick: r.pick } : {}) });
const toolsRow = (pick) => (pickOk(pick) ? { kind: 'tools', id: 'tools', name: '', pick, state: 'owed', tries: 0 } : null);
/** …the rows of a create, each with who asked for it */
const askedBy = (ticked, who) => (ticked && whoBack(who) ? { ...ticked, rows: ticked.rows.map((r) => ({ ...r, ...by({ who }) })) } : ticked);

/** THE CREATE'S OWN WORD: `raw` = its `ticked` ({ channels: [id], keys: [id] }) → { ok, said, rows } (`said`: the create speaks of its ticks at all, a form of this release; rows null: none), or a refusal by name.
 *  `nameOf(kind, id)` = the hub's own name of it */
function askedOf(raw, { person = false, nameOf = () => '' } = {}) {
  if (raw === undefined || raw === null) return { ok: true, said: false, rows: null };
  const no = (code, key, params) => ({ ok: false, code, i18n: { key, ...(params ? { params } : {}) }, message: Object.entries(params || {}).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), key) });
  const lists = typeof raw === 'object' && !Array.isArray(raw) ? [['channel', raw.channels], ['key', raw.keys]] : null;
  if (!lists || lists.some(([, l]) => l !== undefined && (!Array.isArray(l) || !l.every(isId)))) return no('bad_ticks', BAD);
  const rows = lists.flatMap(([kind, l]) => [...new Set(l || [])].map((id) => ({ kind, id })));
  if (rows.length > TICKS_MAX) return no('too_many_ticks', TOO_MANY, { n: TICKS_MAX });
  if (rows.length && person !== true) return no('human_only', HUMAN);
  return { ok: true, said: true, rows: rows.length ? rows.map((r) => ({ ...r, name: str(nameOf(r.kind, r.id)).slice(0, NAME_MAX), state: 'owed', tries: 0 })) : null };
}

/** a record's own → { rows, start? }, or null: nothing is owed. `start` = the first start's own times, where a restart goes on with its debt (src/task-membership.js startKept) */
function tickedBack(raw) {
  const rows = [];
  for (const r of raw && typeof raw === 'object' && Array.isArray(raw.rows) ? raw.rows : []) {
    if (!rowOk(r) || rows.some((x) => same(x, r)) || rows.length > TICKS_MAX) continue;
    rows.push({ ...bareRow(r), ...by(r), state: r.state === 'giving' ? 'giving' : 'owed', tries: Number(r.tries) > 0 ? Math.min(Math.floor(Number(r.tries)), STEPS_MS.length) : 0 });
  }
  return rows.length ? { rows, ...(raw.start && typeof raw.start === 'object' ? { start: { ...raw.start } } : {}) } : null;
}
const owes = (s) => !!(s && s._ticked && Array.isArray(s._ticked.rows) && s._ticked.rows.length);
/** …without one of them, or null: nothing is left */
const without = (ticked, r) => { const rows = ticked ? ticked.rows.filter((x) => !same(x, r)) : []; return rows.length ? { ...ticked, rows } : null; };
/** …with one of them changed, or put in where it is not there */
const withRow = (ticked, r, change = {}) => { const rows = (ticked && ticked.rows) || []; return { ...ticked, rows: rows.some((x) => same(x, r)) ? rows.map((x) => (same(x, r) ? { ...x, ...change } : x)) : [...rows, { ...r, ...change }] }; };
/** THE WINDOW'S OWN: made of what its create ticked (`ticked`) → { rows: [{ kind, id, name, pick?, had }] }, or null. `hereBack`: as a record holds it */
const hereOf = (ticked) => hereBack(ticked);
function hereBack(raw) {
  const rows = [];
  for (const r of raw && typeof raw === 'object' && Array.isArray(raw.rows) ? raw.rows : []) if (rowOk(r) && rows.length < TICKS_MAX + 1 && !rows.some((x) => same(x, r))) rows.push({ ...bareRow(r), ...by(r), had: [...new Set((Array.isArray(r.had) ? r.had : []).filter(isId))].slice(-HAD_MAX) });
  return rows.length ? { rows } : null;
}
const hereRow = (here, r) => ((here && here.rows) || []).find((x) => same(x, r)) || null;
/** …ONE MORE, that a person picked in it and that `cid` has by that pick → the window's rows, or the same object: they have it, or take no more */
function hereWith(here, r, cid) {
  if (!rowOk(r) || !isId(cid)) return here || null;
  const is = hereRow(here, r), rows = (here && here.rows) || []; if (is) return is.had.includes(cid) ? here : hereHad(here, r, cid);
  return rows.length > TICKS_MAX ? here : { rows: [...rows, { ...bareRow(r), ...by(r), had: [cid] }] };
}
/** …taken back, or spent */
const hereWithout = (here, r) => { const rows = ((here && here.rows) || []).filter((x) => !same(x, r)); return rows.length ? { rows } : null; };
/** …conversation `cid` has it, or is OFFERED it (`is` 'offered': a person's No there, or a taking back after a Give, is one for the window, however long after its end; false: it has it no more, and nobody took it back). The tools are spent with
 *  the first that has them */
function hereHad(here, r, cid, is = true) {
  if (!hereRow(here, r) || !isId(cid)) return here || null;
  return r.kind === 'tools' && is !== 'offered' ? hereWithout(here, r) : { rows: here.rows.map((x) => (same(x, r) ? { ...x, had: [...x.had.filter((c) => c !== cid), ...(is ? [cid] : [])].slice(-HAD_MAX) } : x)) };
}
/** …one of them goes on under another id: the window counts that conversation by the new one → the same object where it counts none of them */
const hereMoved = (here, from, to) => (!isId(to) || !((here && here.rows) || []).some((x) => x.had.includes(from)) ? here : { rows: here.rows.map((x) => (x.had.includes(from) ? { ...x, had: [...new Set(x.had.map((c) => (c === from ? to : c)))] } : x)) });
/** …as its run leaves it (`s` = that run, or what its record holds; `cid`: the conversation it stands for): what is owed to that one still is offered with it from then on */
function endsHere(s, cid) {
  const here = hereBack(s && s._ticksHere); return here && owes(s) && s._nextWaits !== true && s._ticked.waits !== true ? s._ticked.rows.reduce((h, r) => hereHad(h, r, cid, 'offered'), here) : here;
}
/** …what the next conversation that begins there is owed → a debt, or null */
const nextOf = (here) => (here && here.rows.length ? { rows: here.rows.map((r) => ({ ...bareRow(r), ...by(r), state: 'owed', tries: 0 })) } : null);
/** WHAT A RUN THAT ENDS HANDS ON TO ITS RESTART (`s` = that run, or what its record holds): its debt, or null. Of a conversation nobody had spoken to yet (`waits`) all that its window owes each next one: nothing of it could be given yet, and
 *  nothing is offered with a conversation that may never be spoken to */
function carriedOf(s) {
  const now = !!s && s._nextWaits === true, t = s ? tickedBack(now ? nextOf(hereBack(s._ticksHere)) : s._ticked) : null;
  return t && (now || s._ticked.waits === true) ? { ...t, waits: true } : t;
}
/** A RESTART GOES ON WITH WHAT ITS RUN STILL OWED (`ticked`, src/task-membership.js startCarried): of that only what stands offered with the conversation as that run left it (`offered`: 'ended'), for a person may have given it, or let it go, since → { rows, start? } or null */
function goesOn(ticked, offered) {
  if (ticked && ticked.waits === true) return tickedBack(ticked);
  const list = offeredBack(offered).filter((x) => x.why === 'ended'), rows = ((tickedBack(ticked) || {}).rows || []).filter((r) => list.some((x) => same(x, r))).map((r) => ({ ...r, state: 'owed' }));
  return rows.length ? { ...ticked, rows } : null;
}

/** WHAT IS KNOWN BEFORE THE TICK, for the form's own words → { gives, next }. `gives`: 'no-id' (a program whose own terminal never shows which conversation runs in it: nothing can be ticked for one) · 'back' (the arguments
 *  typed beside it bring an older conversation back: it is offered, not given) · 'there' (another machine, which may not be able to tell) · 'yes'. `next`: the window's program can begin another conversation there, and
 *  that one has it too (`goesOn` = its caps row, `terminalGoesOn` or, for a chat, `chatGoesOn`, handed in; a chat says so by its own line, on whichever machine it runs: row B-8656). The start itself asks the program's own adapter (`bringsBack`, and `typedResume`, by which it is a Resume: row B-eccc) and the harness; scripts/test-start-ticks.mjs
 *  holds the two lists here to those answers, for every registered program (`terminal`: a word of that program's own terminal, none in a chat of it; null: it has no conversation). A value that looks like such a flag counts as one: the page then says too much, and nothing else goes by it. Behind the
 *  program's own separator, a bare `--`, every word is text and brings nothing back (row B-4b24): the first one ends the flags here, whatever it is */
const SHOWN_IN_TERMINAL = Object.freeze(['claude', 'codex']);
const BRINGS_BACK = Object.freeze({ claude: /^(--(resume|continue|from-pr|teleport)(=|$)|-p*[cr])/, antigravity: /^(--conversation|--continue|-c)(=|$)/, opencode: /^(--session|-s)(=|$)/, codex: Object.freeze({ terminal: /^resume$/ }), shell: null });
function beforeTick({ backend = 'claude', terminal = false, goesOn = false, elsewhere = false, args = [] } = {}) {
  const known = !terminal || SHOWN_IN_TERMINAL.includes(backend), back = BRINGS_BACK[backend], flag = back && back.terminal ? (terminal ? back.terminal : null) : back, end = args.indexOf('--'), flags = end < 0 ? args : args.slice(0, end);
  return { gives: !known ? 'no-id' : flag && flags.some((a) => flag.test(String(a))) ? 'back' : elsewhere ? 'there' : 'yes', next: known && goesOn && (!terminal || !elsewhere) };
}
/** what the word about the window's conversation means for them → 'give' · 'offer' · 'wait' */
const verdictOf = (word) => (word === 'own' ? 'give' : word === 'older' || word === 'cannot' ? 'offer' : 'wait');
/** AFTER A TRY (`a` = the store's answer: { ok } | { code, gone?, full?, refused?, held? }) → { done } | { offer: why } | { again: ms, tries } */
function afterTry(row, a) {
  if (a && a.ok) return { done: true };
  if (a && a.gone) return { offer: 'gone' };
  if (a && a.full) return { offer: 'full' };
  if (a && a.refused) return { offer: 'refused' };
  if (a && a.held) return { again: HELD_MS, tries: row.tries };
  return row.tries < STEPS_MS.length ? { again: STEPS_MS[row.tries], tries: row.tries + 1 } : { offer: 'failed' };
}

/** one that is offered, as the settings keep it */
const offerOf = (r, why, at) => ({ ...bareRow(r), why: WHYS.includes(why) ? why : 'failed', at: Number(at) || 0 });
/** …the settings' list, read strictly */
function offeredBack(raw) {
  const out = [];
  for (const r of Array.isArray(raw) ? raw : []) if (rowOk(r) && out.length < OFFERED_MAX && !out.some((x) => same(x, r))) out.push(offerOf(r, r.why, r.at));
  return out;
}
/** …the list after `add` (a later word about one stands in the place of the earlier) and `drop` ([{ kind, id }]) → the new list, or null: it is as it was */
function offeredAfter(raw, { add = [], drop = [] } = {}) {
  const was = offeredBack(raw), gone = (x) => [...add, ...drop].some((y) => same(x, y));
  const next = [...was.filter((x) => !gone(x)), ...add.filter(rowOk)].slice(-OFFERED_MAX);
  return JSON.stringify(next) === JSON.stringify(was) ? null : next;
}

/** WHAT A PERSON IS SHOWN of one conversation → { owed: [{ kind, id, name, waits }], offered: [{ …, why }] }: one that is owed again (a restart went on with it) is not offered beside that. `waits`: 'start' (its conversation
 *  has not begun, or is not known yet) · 'unread' (`held`: the list that keeps it cannot be read now) · 'again' (it could not be saved, and is tried again). `on`: the tools ticked are what the window's program runs on now */
function shownOf(ticked, offered, { held = () => false, toolsOn = false } = {}) {
  const bare = (r) => ({ kind: r.kind, id: r.id, name: r.name, ...(r.kind === 'tools' && toolsOn ? { on: true } : {}) });
  const owed = ((ticked && ticked.rows) || []).map((r) => ({ ...bare(r), waits: held(r) ? 'unread' : r.tries > 0 ? 'again' : 'start' }));
  return { owed, offered: offeredBack(offered).filter((x) => !owed.some((y) => same(x, y))).map((x) => ({ ...bare(x), why: x.why })) };
}
/** the journal's words: the kinds and how many, never a name or an id */
const WORDS = Object.freeze({ channel: 'channel account(s)', key: 'automation key(s)', tools: 'choice of tools', browser: 'browser profile(s)' });
const countsOf = (rows) => KINDS.map((k) => [k, rows.filter((r) => r.kind === k).length]).filter(([, n]) => n).map(([k, n]) => `${n} ${WORDS[k]}`).join(', ');

module.exports = { whoBack, askedBy, KINDS, TICKS_MAX, OFFERED_MAX, HAD_MAX, STEPS_MS, HELD_MS, WHYS, same, toolsRow, askedOf, tickedBack, owes, without, withRow, hereOf, hereBack, hereRow, hereWith, hereWithout, hereHad, hereMoved, endsHere, nextOf, carriedOf, goesOn, beforeTick, SHOWN_IN_TERMINAL, verdictOf, afterTry, offerOf, offeredBack, offeredAfter, shownOf, countsOf };
