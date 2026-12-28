'use strict';
/**
 * WHAT ANSWERS IN THE PERSON'S PLACE, SAID (row B-36ef, 主开发 r18721 / r18726, lane bl-tests-chrome). ORCH: what counts stands in src/unasked.js, who reads the files is src/server/team-line-read.js answersOf.
 *
 * An automation key can be bound to a mode that asks first. The files of the folder, of the home and of an administrator may answer before anybody is asked. Nobody is refused for that; it is SAID, by file and by rule, in three places:
 *   the answer of the start   both grades, what was not looked at, and what the program says of its own asking: `toAgent`
 *   the chat                  what the files ALLOW, once, when a key opened it: `inChat`. A hook that may answer is no news there: guards are ordinary
 *   the key's page            all of it for the key's own folders, read when a person looks: `ofKey`. A folder below them may bring files of its own, which the answer of each start tells
 * A start in a mode that promises no question (never ask) says nothing: nobody expects one. The files are read beside the start, never before it: nothing here holds a start up or stops one.
 *
 * ONE LOOK AT A TIME FOR THE PAGES (`turn`). The files are read in the hub's one file pool, which every opening's own folder is judged through too: a share that stands still, asked for six folders of one key at once, would take
 * the whole pool, and a start in a sound folder would be refused for it. So however many keys a page draws, one worker at the most is theirs; a key's look ends after PAGE_MS, and the folders it did not come to are told by their number.
 */
const { capsOf } = require('../backend-caps.js');
const UN = require('../unasked.js');
const PT = require('../peer-text.js');

const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
const REST = i18nKey('{n} more of this kind.');
/** A file may hold any number of rules: of one kind LINES_MAX are named, in a chat CHAT_LINES, and the rest is a number. How many of a key's folders are looked at when a person opens its page, for how long at the most, and how long such a look is kept */
const LINES_MAX = 20, CHAT_LINES = 4, FOLDERS_MAX = 6, PAGE_MS = 12 * 1000, KEEP_MS = 20 * 1000;

/**
 * @param {object} o
 * @param {(agent: string, folder: string|null, opts: object) => Promise<object>} o.look   src/server/team-line-read.js answersOf
 * @param {(webuiId: string) => object|null} o.sessionOf   a live conversation
 * @param {(session: object, card: object) => boolean} o.feed   the one road of VibeSpace's own cards into a chat (src/normalizers.js feedPeerCard)
 * @param {(agent: string) => string} o.labelOf   a program by the name a person knows
 * @param {() => string[]} o.agents   the programs a key without a list of its own may open
 */
function create({ look, sessionOf = () => null, feed = () => false, labelOf = (a) => a, agents = () => [], now = Date.now, log = () => { } }) {
  const upTo = (lines, max = LINES_MAX) => (lines.length > max ? [...lines.slice(0, max), { key: REST, params: { n: lines.length - max } }] : lines);
  const failed = (agent, e) => { log(`what the files of a conversation's folder allow could not be told: ${(e && (e.code || e.name)) || 'an error'}`); return { agent, how: 'failed', folder: null, allows: [], may: [], narrow: [], unread: [] }; };
  /** beside the start of `agent` in `folder` → null: this mode promises no question · { answer, words }. Never throws */
  async function started({ agent = 'claude', folder = null, mode = null, terminal = false, elsewhere = false }) {
    if (!UN.promises(capsOf(agent).asks, mode)) return null;
    let answer; try { answer = await look(agent, folder, { mode, elsewhere }); } catch (e) { answer = failed(agent, e); }
    return { answer, words: UN.wordsOf(answer, { label: labelOf, named: !!mode && mode !== 'default', terminal }) };
  }
  const say = (lines) => upTo(lines).map((l) => PT.toAgentText(UN.english(l), { kind: 'line', max: 600 }));
  /** …for the agent that asked for the start, in English → { looked: 'whole' | 'in part' | 'no', allows, mayAnswer, notLookedAt, narrowRules, itself? } | null */
  function toAgent(seen) {
    if (!seen) return null; const { answer, words } = seen, itself = say(words.own);
    return { looked: answer.how === 'read' ? 'whole' : answer.how === 'unread' ? 'in part' : 'no', allows: say(words.allows), mayAnswer: say(words.may), notLookedAt: say(words.not), narrowRules: answer.narrow.reduce((n, x) => n + x.n, 0), ...(itself.length ? { itself } : {}) };
  }
  /** …in the chat that was opened, where a file allows something → was it said. Never throws: the conversation stands, whatever becomes of this card */
  function inChat(webuiId, seen) {
    const lines = seen ? seen.words.allows : [], s = lines.length ? sessionOf(String(webuiId)) : null; if (!s || s.mode !== 'chat') return false;
    const i18n = { key: UN.CARD_HEAD, params: {}, then: upTo(lines, CHAT_LINES) };
    try { return !!feed(s, { fromName: 'VibeSpace', kind: 'notification', text: UN.english({ ...i18n, then: null }) + i18n.then.map((l) => ` ${UN.english(l)}`).join(''), i18n }); }
    catch (e) { log(`the card of what the files allow could not be drawn: ${(e && (e.code || e.name)) || 'an error'}`); return false; }
  }

  // ── the key's page ──
  const kept = new Map(); let last = Promise.resolve();
  const turn = (fn) => { const mine = last.then(fn); last = mine.catch(() => { }); return mine; };
  /** a look at one folder for a page: asked once by however many keys name it, and kept for a moment. `null`: it is not kept, and the time is over */
  async function lookFor(agent, folder, mode, until) {
    const k = JSON.stringify([agent, folder, mode]), had = kept.get(k); if (had && now() - had.at < KEEP_MS) return had.answer;
    for (const [x, v] of kept) if (now() - v.at >= KEEP_MS) kept.delete(x);
    if (now() >= until) return null;
    let answer; try { answer = await look(agent, folder, { mode }); } catch (e) { answer = failed(agent, e); }
    kept.set(k, { at: now(), answer }); return answer;
  }
  /** WHAT A KEY'S OWN FOLDERS BRING, for each program it may open whose files are read here. `limits`: the key's. `/` is every folder, so none of them was looked at, and that is said: the home's and an administrator's files stand in all of them
   *  → [{ agent, allows, may, not: [line], narrow, left }]: `left` folders were not looked at. A line that several folders share (the home's) stands once */
  const ofKey = (limits) => turn(async () => {
    const L = limits || {}, roots = Array.isArray(L.cwdRoots) ? L.cwdRoots : [], any = roots.includes('/'), folders = any ? [null] : roots.slice(0, FOLDERS_MAX), out = [], until = now() + PAGE_MS;
    if (!folders.length) return out;
    for (const agent of (Array.isArray(L.agents) ? L.agents : agents())) {
      const asks = capsOf(agent).asks, modes = (L.permissionModes || []).filter((m) => UN.promises(asks, m)); if (!asks || asks.by !== 'files' || !modes.length) continue;
      const mode = modes.length === 1 && modes[0] !== 'default' ? modes[0] : null, answers = []; for (const f of folders) { const a = await lookFor(agent, f, mode, until); if (a) answers.push(a); }
      const once = (lines) => [...new Map(lines.map((l) => [JSON.stringify(l), l])).values()], words = answers.map((a) => UN.wordsOf(a, { label: labelOf })), narrow = new Map(answers.flatMap((a) => a.narrow.map((x) => [x.file, x.n]))), of = (f) => upTo(once(words.flatMap((w) => w[f])));
      out.push({ agent, allows: of('allows'), may: of('may'), not: [...(any ? [UN.anyFolder()] : []), ...of('not')], narrow: [...narrow.values()].reduce((a, b) => a + b, 0), left: any ? 0 : roots.length - answers.length });
    }
    return out;
  });
  /** WHAT A PROGRAM SAYS OF ITS OWN ASKING, whatever its files hold: said where a key's permission modes are picked → [{ agent, lines }], those that have something to say */
  const ofPrograms = () => agents().map((agent) => ({ agent, by: (capsOf(agent).asks || {}).by })).filter((x) => ['skips', 'own'].includes(x.by)).map(({ agent, by }) => ({ agent, lines: UN.wordsOf({ agent, how: by }, { label: labelOf }).own }));
  return { started, toAgent, inChat, ofKey, ofPrograms };
}

module.exports = { create, REST, LINES_MAX, CHAT_LINES, FOLDERS_MAX, PAGE_MS, KEEP_MS };
