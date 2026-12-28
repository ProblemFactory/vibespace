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
 *
 * ONE HOME AN ACCOUNT (`homes`, 主开发 r18804). Codex runs under the home of the account that pays, and its rules and hooks stand there apart. So a start is looked at for the home it really runs under, which is known once the conversation
 * stands; a key's page looks at the home of each account the key may use. Which account it is that nobody could tell is said, never taken for the hub's own login.
 */
const { capsOf } = require('../backend-caps.js');
const UN = require('../unasked.js');
const PT = require('../peer-text.js');

const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
const REST = i18nKey('{n} more of this kind.');
/** A file may hold any number of rules: of one kind LINES_MAX are named, in a chat CHAT_LINES, and the rest is a number. How many of a key's folders, and of its accounts' homes, are looked at when a person opens its page, for how long at the most, and how long such a look is kept */
const GIVEN_MAX = 2000, LINES_MAX = 20, CHAT_LINES = 4, FOLDERS_MAX = 6, HOMES_MAX = 6, PAGE_MS = 12 * 1000, KEEP_MS = 20 * 1000;

/** WHOSE HOME A START RUNS UNDER, over the accounts' store (`cliHomes`: the harness's own rule). `accounts`: () => the store, or null · `sessionOf`: a live conversation → { live, allowed }
 *    live(agent, webuiId)      → { dir, show } · undefined: the hub's own login, or a program that keeps one home for all · null: not known
 *    allowed(agent, accounts)  → the homes of the accounts a key may use, [{ own, name }] · null: a program that keeps one home for all */
function homesOver({ accounts, sessionOf, varOf }) {
  const homesOf = (agent) => { const acc = accounts(), l = acc ? list(acc.cliHomes(agent)) : []; return l.length > 1 ? { acc, l } : null; };
  return {
    apart: (agent) => !!homesOf(agent),
    live(agent, webuiId) {
      const h = homesOf(agent); if (!h) return undefined; const s = webuiId ? sessionOf(String(webuiId)) : null; if (!s) return null;
      const at = h.acc.cliHomes(agent, s._heldPoolMember || s._accountId || ''); return !at ? null : at.key === 'machine' ? undefined : { dir: at.dir, show: varOf(agent) };
    },
    allowed(agent, ids) {
      const h = homesOf(agent); if (!h) return null; const any = ids === 'any', pools = any ? [] : list(ids).flatMap((id) => { try { return h.acc.poolMembers(id).map((m) => m.id); } catch { return []; } }), may = new Set([...list(ids), ...pools]);
      return h.l.filter((x) => any || may.has(x.key === 'machine' ? 'subscription' : x.key)).map((x) => { if (x.key === 'machine') return { own: undefined, name: '' }; const a = h.acc.get(x.key), name = (a && a.name) || x.key; return { own: { dir: x.dir, show: `${varOf(agent)} (${name})` }, name }; });
    },
  };
}
const list = (v) => (Array.isArray(v) ? v : []), ONE_HOME = Object.freeze({ apart: () => false, live: () => undefined, allowed: () => null });

/**
 * @param {object} o
 * @param {(agent: string, folder: string|null, opts: object) => Promise<object>} o.look   src/server/team-line-read.js answersOf
 * @param {(webuiId: string) => object|null} o.sessionOf   a live conversation
 * @param {(session: object, card: object) => boolean} o.feed   the one road of VibeSpace's own cards into a chat (src/normalizers.js feedPeerCard)
 * @param {(agent: string) => string} o.labelOf   a program by the name a person knows
 * @param {() => string[]} o.agents   the programs a key without a list of its own may open
 * @param {{apart: Function, live: Function, allowed: Function}} [o.homes]   homesOver, above
 * @param {(webuiId: string) => {how: 'with'|'without'|null, lines: object[]}|null} [o.brought]   how that chat was opened in a folder that brings programs of its own (src/server/folder-door.js saidOf)
 */
function create({ look, sessionOf = () => null, feed = () => false, labelOf = (a) => a, agents = () => [], homes = ONE_HOME, brought = () => null, now = Date.now, log = () => { } }) {
  const upTo = (lines, max = LINES_MAX) => (lines.length > max ? [...lines.slice(0, max), { key: REST, params: { n: lines.length - max } }] : lines);
  const failed = (agent, e) => { log(`what the files of a conversation's folder allow could not be told: ${(e && (e.code || e.name)) || 'an error'}`); return { agent, how: 'failed', folder: null, allows: [], may: [], narrow: [], unread: [] }; };
  /** beside the start of `agent` in `folder` → null: this mode promises no question · { answer, words }. Never throws. `stands`: the live conversation's id, or a promise of it (it resolves once the conversation stands), waited for only where
   *  each account has a home of its own. `again(how)`: the same look at a chat that was opened without what its folder brings, or with it on somebody's word (asOpened) */
  async function started({ agent = 'claude', folder = null, mode = null, terminal = false, elsewhere = false, stands = null, how: opened = null, each = false, joined = false }) {
    const asks = capsOf(agent).asks; if (!UN.promises(asks, mode)) return null; const how = { label: labelOf, named: !!mode && mode !== 'default', terminal };
    try { const own = !elsewhere && asks && asks.by === 'files' && homes.apart(agent) ? homes.live(agent, await stands) : undefined, answer = await look(agent, folder, { mode, elsewhere, reviewed: !terminal && !joined, each: terminal ? false : each, ...(own === undefined ? {} : { own }), ...(opened ? { brought: opened } : {}) }); return { answer, words: UN.wordsOf(answer, how), each: each && !terminal, again: (v, its) => started({ agent, folder, mode, terminal, elsewhere, stands, each: its || each, joined, how: v || opened }) }; }
    catch (e) { const answer = failed(agent, e); return { answer, words: UN.wordsOf(answer, how) }; }
  }
  /** …once it stands: how it was opened (src/server/folder-door.js) may say that other files count than were looked at beside the opening, and what it asks for by itself is what its start was handed (`given`), whatever the files say by now
   *  → that look, else the one there is */
  async function asOpened(seen, webuiId) {
    if (!seen || !seen.again || !webuiId) return seen; const v = brought(String(webuiId)), its = seen.each ? asking.get(String(webuiId)) || [] : null, as = list(seen.answer.mirror);
    return (v && v.how) || (its && (its.length !== as.length || its.some((x) => !as.includes(x)))) ? seen.again(v && v.how, its) : seen;
  }
  /** what the start of that conversation asks for by itself (src/ws-create.js) */
  const asking = new Map(), given = (webuiId, rules) => { for (const k of asking.keys()) { if (asking.size < GIVEN_MAX) break; asking.delete(k); } asking.set(String(webuiId), list(rules)); };
  /** THE RULES A START ASKS FOR BY ITSELF where its key asks at each step (row B-36ef U3, 主开发 r18726 / r18826): the very ones that a file of the folder, of the home or of an administrator allows, in the same words. Asking goes before allowing, before a
   *  hook that says yes in front of a tool, and before a wide mode (measured on 2.1.358), but not before a hook at the asking itself: the answer says that. So a folder that allows nothing whole asks as it did, and VibeSpace's own
   *  commands are answered here (src/server/bypass-auto-allow.js). → [rule]. Never throws; a file that was not read holds nobody up, and the answer of the start names it */
  async function rulesFor({ agent = 'claude', folder = null, mode = null, brought: how = null }) {
    const asks = capsOf(agent).asks; if (!asks || asks.by !== 'files' || !UN.promises(asks, mode)) return [];
    try { return list((await look(agent, folder, { mode, ...(how ? { brought: how } : {}) })).mirror); } catch (e) { failed(agent, e); return []; }
  }
  const say = (lines) => upTo(lines).map((l) => PT.toAgentText(UN.english(l), { kind: 'line', max: 600 }));
  /** …for the agent that asked for the start, in English → { looked: 'whole' | 'in part' | 'no', allows, askedAnyway?, mayAnswer, notCounted?, notLookedAt, narrowRules, itself? } | null */
  function toAgent(seen) {
    if (!seen) return null; const { answer, words } = seen, itself = say(words.own);
    return { looked: answer.how === 'read' ? 'whole' : answer.how === 'unread' ? 'in part' : 'no', allows: say(words.allows), ...(words.anyway.length ? { askedAnyway: say(words.anyway) } : {}), mayAnswer: say(words.may), ...(words.idle.length ? { notCounted: say(words.idle) } : {}), notLookedAt: say(words.not), narrowRules: answer.narrow.reduce((n, x) => n + x.n, 0), ...(itself.length ? { itself } : {}) };
  }
  /** …and whether what the folder brings of its own was left out of that chat, in every permission mode → { leftOut: [text], why } | null */
  function folderOf(webuiId, { team = false } = {}) {
    const v = webuiId ? brought(String(webuiId)) : null; if (!v || v.how !== 'without') return null;
    const open = 'or open one chat there and say yes', why = v.chosen ? 'the person chose to open this chat without the programs and settings its folder brings'
      : v.stays ? 'the person said no for this folder: the chat runs without the programs and settings it brings, and no leave changes that. Only the person can, by «Restart with them» in a chat there, or by «Ask again next time» in its Session Properties, before a new one'
        : `nobody has said yes to this folder: the chat runs without the programs and settings it brings. ${team ? `The person may allow them for this team where you are told that the folder asks for it, ${open}` : `The owner may let this key take them along in the chats it opens from then on (the limits of the key in the Vault window), ${open}`}`;
    return { leftOut: say(v.lines), why: v.noDoc ? `${why}. The folder's ${v.noDoc} is not read there either` : why };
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
  /** a look at one folder for a page: asked once by however many keys name it, and kept for a moment. `null`: it is not kept, and the time is over. `more`: the account's home (`own`), whether the home's skills are looked at (`heads`), and that the key may take along what a folder brings (`brought`), that it opens terminals as well, which go by the person's own reviewer (`terminals`) */
  async function lookFor(agent, folder, mode, until, more = {}) {
    const k = JSON.stringify([agent, folder, mode, more.own ? more.own.dir : null, more.heads !== false, more.brought || null, more.each === true, more.terminals === true]), had = kept.get(k); if (had && now() - had.at < KEEP_MS) return had.answer;
    for (const [x, v] of kept) if (now() - v.at >= KEEP_MS) kept.delete(x);
    if (now() >= until) return null;
    let answer; try { answer = await look(agent, folder, { mode, reviewed: more.terminals !== true, ...more }); } catch (e) { answer = failed(agent, e); }
    kept.set(k, { at: now(), answer }); return answer;
  }
  /** WHAT A KEY'S OWN FOLDERS BRING, for each program it may open whose files are read here. `limits`: the key's. `/` is every folder, so none of them was looked at, and that is said: the home's and an administrator's files stand in all of them
   *  → [{ agent, allows, anyway, may, idle, not: [line], narrow, left }]: `left` folders were not looked at. A line that several folders share (the home's) stands once, and the home's skills are read once. Where each account has a home of its own, the
   *  folders are looked at under the first the key may use, the other homes by themselves */
  const ofKey = (limits) => turn(async () => {
    const L = limits || {}, roots = Array.isArray(L.cwdRoots) ? L.cwdRoots : [], any = roots.includes('/'), folders = any ? [null] : roots.slice(0, FOLDERS_MAX), out = [], until = now() + PAGE_MS;
    if (!folders.length) return out;
    for (const agent of (Array.isArray(L.agents) ? L.agents : agents())) {
      const asks = capsOf(agent).asks, modes = (L.permissionModes || []).filter((m) => UN.promises(asks, m)); if (!asks || asks.by !== 'files' || !modes.length) continue;
      const at = homes.allowed(agent, L.accounts), under = at ? at.slice(0, HOMES_MAX) : [{}]; if (!under.length) continue;   // (none of the key's accounts is this program's)
      const mode = modes.length === 1 && modes[0] !== 'default' ? modes[0] : null, answers = [], own = (x) => ({ ...(x.own ? { own: x.own } : {}), ...(L.brings ? {} : { brought: 'with' }), ...(L.asks ? { each: true } : {}), ...(list(L.modes).includes('terminal') ? { terminals: true } : {}) }), unseen = at ? at.slice(HOMES_MAX).map((x) => x.name) : [];
      for (const f of folders) { const a = await lookFor(agent, f, mode, until, { ...own(under[0]), ...(answers.length ? { heads: false } : {}) }); if (a) answers.push(a); }
      const looked = answers.length; for (const x of under.slice(1)) { const a = await lookFor(agent, null, mode, until, own(x)); if (a) answers.push(a); else unseen.push(x.name); }
      const once = (lines) => [...new Map(lines.map((l) => [JSON.stringify(l), l])).values()], words = answers.map((a) => UN.wordsOf(a, { label: labelOf })), narrow = new Map(answers.flatMap((a) => a.narrow.map((x) => [x.file, x.n]))), of = (f) => upTo(once(words.flatMap((w) => w[f])));
      out.push({ agent, allows: of('allows'), anyway: of('anyway'), may: of('may'), idle: of('idle'), not: [...(any ? [UN.anyFolder()] : []), ...(unseen.length ? [UN.accountsLeft(labelOf(agent), unseen)] : []), ...of('not')], narrow: [...narrow.values()].reduce((a, b) => a + b, 0), left: any ? 0 : roots.length - looked });
    }
    return out;
  });
  /** WHAT A PROGRAM SAYS OF ITS OWN ASKING, whatever its files hold: said where a key's permission modes are picked → [{ agent, lines }], those that have something to say */
  const ofPrograms = () => agents().map((agent) => ({ agent, by: (capsOf(agent).asks || {}).by })).filter((x) => ['skips', 'own'].includes(x.by)).map(({ agent, by }) => ({ agent, lines: UN.wordsOf({ agent, how: by }, { label: labelOf }).own }));
  return { started, asOpened, rulesFor, given, toAgent, folderOf, inChat, ofKey, ofPrograms };
}

let one = null;
/** the instance's (src/server/mounts-plugins-wiring.js), for a start (src/ws-create.js); null: a suite that makes a start alone */
const install = (x) => { one = x; return x; }, installed = () => one;

module.exports = { create, install, installed, homesOver, REST, LINES_MAX, CHAT_LINES, FOLDERS_MAX, HOMES_MAX, PAGE_MS, KEEP_MS };
