'use strict';
/**
 * WHAT ANSWERS IN THE PERSON'S PLACE, SAID (row B-36ef, 主开发 r18721 / r18726, lane bl-tests-chrome). ORCH: what counts stands in src/unasked.js, who reads the files is src/server/team-line-read.js answersOf.
 *
 * An automation key can be bound to a mode that asks first. The files of the folder, of the home and of an administrator may answer before anybody is asked. Nobody is refused for that; it is SAID, by file and by rule, in three places:
 *   the answer of the start   both grades, what was not looked at, and what the program says of its own asking: `toAgent`
 *   the chat                  what the files ALLOW, once, when a key opened it: `inChat`. A hook that may answer is no news there: guards are ordinary
 *   the key's page            all of it for the key's own folders, read when a person looks: `ofKey`. A folder below them may bring files of its own, which the answer of each start tells
 * A start in a mode that promises no question (never ask) says nothing: nobody expects one. The files are read beside the start, never before it: nothing here holds a start up or stops one.
 */
const { capsOf } = require('../backend-caps.js');
const UN = require('../unasked.js');
const PT = require('../peer-text.js');

const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
const HEAD = i18nKey('An automation key started this conversation. Some steps go on here without asking you, whatever its permission mode says.');
const MORE = i18nKey('The key\'s page in the Vault window lists {n} more.');
/** how many lines a chat is told, how many of a key's folders are looked at when a person opens its page, and how long such a look is kept */
const CHAT_LINES = 4, FOLDERS_MAX = 6, KEEP_MS = 20 * 1000;

/**
 * @param {object} o
 * @param {(agent: string, folder: string|null, opts: object) => Promise<object>} o.look   src/server/team-line-read.js answersOf
 * @param {(webuiId: string) => object|null} o.sessionOf   a live conversation
 * @param {(session: object, card: object) => boolean} o.feed   the one road of VibeSpace's own cards into a chat (src/normalizers.js feedPeerCard)
 * @param {(agent: string) => string} o.labelOf   a program by the name a person knows
 * @param {() => string[]} o.agents   the programs a key without a list of its own may open
 */
function create({ look, sessionOf = () => null, feed = () => false, labelOf = (a) => a, agents = () => [], now = Date.now }) {
  /** beside the start of `agent` in `folder` → null: this mode promises no question · { answer, words } */
  async function started({ agent = 'claude', folder = null, mode = null, terminal = false, elsewhere = false }) {
    if (!UN.promises(capsOf(agent).asks, mode)) return null;
    const answer = await look(agent, folder, { mode, elsewhere });
    return { answer, words: UN.wordsOf(answer, { label: labelOf, named: !!mode && mode !== 'default', terminal }) };
  }
  const say = (lines) => lines.map((l) => PT.toAgentText(UN.english(l), { kind: 'line', max: 600 }));
  /** …for the agent that asked for the start, in English → { looked: 'whole' | 'in part' | 'no', allows, mayAnswer, notLookedAt, narrowRules, itself? } | null */
  function toAgent(seen) {
    if (!seen) return null; const { answer, words } = seen, itself = say(words.own);
    return { looked: answer.how === 'read' ? 'whole' : answer.how === 'unread' ? 'in part' : 'no', allows: say(words.allows), mayAnswer: say(words.may), notLookedAt: say(words.not), narrowRules: answer.narrow.reduce((n, x) => n + x.n, 0), ...(itself.length ? { itself } : {}) };
  }
  /** …in the chat that was opened, where a file allows something → was it said */
  function inChat(webuiId, seen) {
    const lines = seen ? seen.words.allows : [], s = lines.length ? sessionOf(String(webuiId)) : null; if (!s || s.mode !== 'chat') return false;
    const shown = lines.slice(0, CHAT_LINES), rest = lines.length - shown.length, i18n = { key: HEAD, params: {}, then: [...shown, ...(rest ? [{ key: MORE, params: { n: rest } }] : [])] };
    return !!feed(s, { fromName: 'VibeSpace', kind: 'notification', text: [HEAD, ...i18n.then.map(UN.english)].join(' '), i18n });
  }

  // ── the key's page ──
  const kept = new Map();
  /** a look at one folder for a page: asked once by however many keys name it, and kept for a moment */
  function lookFor(agent, folder, mode) {
    const k = JSON.stringify([agent, folder, mode]), at = now(), had = kept.get(k); if (had && at - had.at < KEEP_MS) return had.answer;
    for (const [x, v] of kept) if (at - v.at >= KEEP_MS) kept.delete(x);
    const answer = look(agent, folder, { mode }); kept.set(k, { at, answer }); return answer;
  }
  /** WHAT A KEY'S OWN FOLDERS BRING, for each program it may open whose files are read here. `limits`: the key's. `/` is every folder, so none of them: the home's and an administrator's files stand in all of them
   *  → [{ agent, allows, may, not: [line], narrow, left }]: `left` folders were not looked at. A line that several folders share (the home's) stands once */
  async function ofKey(limits) {
    const L = limits || {}, roots = Array.isArray(L.cwdRoots) ? L.cwdRoots : [], folders = roots.includes('/') ? [null] : roots.slice(0, FOLDERS_MAX), out = [];
    if (!folders.length) return out;
    for (const agent of (Array.isArray(L.agents) ? L.agents : agents())) {
      const asks = capsOf(agent).asks, modes = (L.permissionModes || []).filter((m) => UN.promises(asks, m)); if (!asks || asks.by !== 'files' || !modes.length) continue;
      const mode = modes.length === 1 && modes[0] !== 'default' ? modes[0] : null, answers = await Promise.all(folders.map((f) => lookFor(agent, f, mode)));
      const once = (lines) => [...new Map(lines.map((l) => [JSON.stringify(l), l])).values()], words = answers.map((a) => UN.wordsOf(a, { label: labelOf })), narrow = new Map(answers.flatMap((a) => a.narrow.map((x) => [x.file, x.n])));
      out.push({ agent, allows: once(words.flatMap((w) => w.allows)), may: once(words.flatMap((w) => w.may)), not: once(words.flatMap((w) => w.not)), narrow: [...narrow.values()].reduce((a, b) => a + b, 0), left: roots.includes('/') ? 0 : roots.length - folders.length });
    }
    return out;
  }
  /** WHAT A PROGRAM SAYS OF ITS OWN ASKING, whatever its files hold: said where a key's permission modes are picked → [{ agent, lines }], those that have something to say */
  const ofPrograms = () => agents().map((agent) => ({ agent, by: (capsOf(agent).asks || {}).by })).filter((x) => ['skips', 'own'].includes(x.by)).map(({ agent, by }) => ({ agent, lines: UN.wordsOf({ agent, how: by }, { label: labelOf }).own }));
  return { started, toAgent, inChat, ofKey, ofPrograms };
}

module.exports = { create, HEAD, MORE, CHAT_LINES, FOLDERS_MAX, KEEP_MS };
