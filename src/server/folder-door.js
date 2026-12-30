'use strict';
/**
 * A CHAT IN A FOLDER THAT BRINGS PROGRAMS OF ITS OWN (rows B-f1e6 / B-d4c0, 主开发 r18830 / r18836, lane bl-tests-chrome). ORCH: what a folder brings is src/folder-brings.js, who reads it src/server/team-line-read.js bringsOf, which folders are known
 * src/server/folder-known.js. A program that is started for a chat has no terminal to ask in and takes what the folder brings as it is; so VibeSpace asks, at the one door every start goes through (src/ws-create.js), before anything of the start stands.
 *
 *   judge   → how this chat starts: 'without' what the folder brings, 'with' it, or null, as every start does; or `ask`: the person is to say it first; or `no`: it does not start, and why
 *   ASKED   a person who opens a chat, once a folder and program, and only where the folder brings something, nobody has said yes to the program itself, and no conversation of that program has run there before
 *   NOBODY PRESSED (an automation key, a team): it starts without them, and its answer says so. A key may be given leave to take them along (`may`), and so is a team by the person's card about that folder. That is no word about the folder:
 *           the conversation keeps it, the folder does not. A program that has no start without them is not opened by a key that has no leave
 *   A CONVERSATION KEEPS its answer (`kept`: src/resume-line.js openedAs), whatever is answered for the folder later. A run that goes on, by a restart of ours or a message that opens it again, is never asked about and never changed;
 *           where nothing is kept of it and its folder is not known, it goes on without
 *   THE ANSWER CAN BE TAKEN BACK (`askAgain`, on a conversation's Session Properties): the next chat there is asked about again
 *   WITHOUT IS NEVER WIDER: the folder's rules that hold something back go along (`fences`). Where they could not be read the chat does not start that way
 *   CODEX   takes what a folder brings where its own list trusts it, and a start of a thread that may write puts the folder on that list by itself. So the word goes with each request to it (`trust`: data/bin/codex-chat-wrapper.js), and nothing is
 *           written there: 'trusted' for a yes, 'untrusted' for «without» where its list says yes. With neither, the wrapper's start is one that may not write, which leaves the list as it is (measured on 0.177.3, 主开发 r18898).
 *           Under «untrusted», ours or its list's own, the folder's AGENTS.md is not read either (r18902): `noDoc`, so that no chat says it is
 */
const BR = require('../folder-brings.js'), { apartOf } = require('../resume-line.js');

const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
/** what a chat without them has not, by program */
const LOSES = Object.freeze({
  'settings-files': i18nKey('Without them, the folder’s skills, commands and helpers are not available in this chat. Its CLAUDE.md and its rules are read.'),
  'config-read': i18nKey('Without them, the folder’s AGENTS.md is still read, and nothing else that it sets for the agent.'),
});
/** …in a git worktree of its own: the folder is not named to it, for the chat could write there too */
const LOSES_TREE = i18nKey('Without them, a chat in a git worktree of its own reads none of the folder’s own files: no CLAUDE.md, no rules, skills, commands or helpers.');
const ASKS = i18nKey('This folder brings programs or settings of its own, and {agent} would use them as soon as the chat opens. Nothing was started. Open the chat again to choose.');
const NOT_READ = i18nKey('The chat was to open without what its folder brings, and the rules of the folder that hold commands back could not be read ({file}). So nothing was started. Try again in a moment.');
const NO_SUCH_START = i18nKey('{agent} cannot start without what a folder brings of its own, and no conversation of it has run in this folder yet. So this key did not open it. Its limits in the Vault window can allow it to use what folders bring.');
const fill = (key, p) => key.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m));
/** how long what was decided for a start is remembered for whoever tells it; a chat without them is told as long as it is among the last TOLD_MAX */
const TOLD_MS = 10 * 60 * 1000, TOLD_MAX = 2000;
/** does that start run without what the folder brings: left out by us (`without`), or by the program's own list, where nobody has said yes and we say nothing (`idle`: Codex) */
const leftOut = (v) => !!v && (v.how === 'without' || v.idle === true);
/** the person's answer, as Session Properties say it */
const ANSWER = Object.freeze({
  with: i18nKey('New chats in {folder} use them. You said yes.'), without: i18nKey('New chats in {folder} do not use them. You said no.'), ask: i18nKey('You are asked before the next new chat opens in {folder}.'),
  trusts: i18nKey('New chats in {folder} use them and nobody is asked, because {agent} itself trusts this folder. That is changed in {file}.'), trustsNot: i18nKey('New chats in {folder} do not use them, because {agent} itself was told not to trust this folder. That is changed in {file}.'),
  mayTrust: i18nKey('{agent} may have a word of its own about this folder, which goes first.'), runsWith: i18nKey('This chat uses them.'), runsWithout: i18nKey('This chat does not use them.'),
});
/** a start waits this long for the folders that were in use before, once a machine */
const SEED_WAIT_MS = 6000, SEED_AGAIN_MS = 5 * 60 * 1000, within = async (p, ms) => { let t = null; try { await Promise.race([p, new Promise((r) => { t = setTimeout(r, ms); })]); } finally { clearTimeout(t); } };

/**
 * @param {object} o
 * @param {(agent: string, folder: string) => Promise<object|null>} o.brings   what a folder of this machine brings
 * @param {(folder: string) => Promise<{folder: string, root: string|null}|null>} [o.placeOf]   where a folder of this machine stands
 * @param {(hostId: string, by: object) => ({brings: Function, name: string}|null)} [o.far]   …of another machine; null: nobody can ask it
 * @param {object} o.known    src/server/folder-known.js
 * @param {(agent: string) => object} o.capsOf
 * @param {(agent: string) => string} o.labelOf
 * @param {(host: string) => Promise<{dir: string, agent?: string}[]|null>} o.usedBefore   the folders that conversations of that machine ran in, for the seed; null: not known yet
 */
function create({ brings, placeOf = async () => null, far = () => null, known, capsOf, labelOf = (a) => a, usedBefore = async () => null, now = Date.now, seedWaitMs = SEED_WAIT_MS, log = () => { } }) {
  const seeding = new Map(), tried = new Map(), told = new Map(), asks = (agent) => (capsOf(agent).asks || {}), sourceOf = (agent) => (capsOf(agent).permissionRules || {}).source;
  /** ask for the seed of a machine once at a time. One that cannot say it is asked again at the next start, another machine not before SEED_AGAIN_MS are over: each start there would wait for it */
  function seed(host = '') {
    if (known.ready(host) || known.held() || seeding.has(host)) return seeding.get(host) || Promise.resolve();
    if (host && now() - (tried.get(host) ?? -Infinity) < SEED_AGAIN_MS) return Promise.resolve(); tried.set(host, now());
    const p = Promise.resolve().then(() => usedBefore(host)).then((ran) => { if (Array.isArray(ran)) known.seed(host, ran); }, (e) => log(`[folders] which folders were in use could not be read (${(e && (e.code || e.name)) || 'an error'}): nobody is asked meanwhile`)).finally(() => seeding.delete(host));
    seeding.set(host, p); return p;
  }
  const no = (code, key, params) => ({ no: { code, i18n: { key, params }, message: fill(key, params) } });
  /**
   * `s`: { agent, chat, hostId, cwd, person: did somebody press, answer: 'with' | 'without' | null, may: leave was given, byKey: a key, or a team, opens it, ofTeam: it is a team, again: it is a conversation that ran, ran: its record says that it ran with what the folder brings, kept: the conversation's own word, goesOn: it ran already, tree: in a worktree of its own,
   *   typed: the person's own arguments name the settings to read, by }
   * → { how, word, deny, ask, permissions, trust, dir, lines, unread? } (`word`: what the conversation keeps of it · `trust`: { is, dirs } for Codex · `noDoc`: the folder's own instructions, by name, where they are not read either · `dir` null: nothing is learned of a folder by this start · `idle`: Codex alone, what the folder brings is not in force by its own list, and nobody said yes) | { asked: { folder, agent, lines, loses } } | { no }.
   * Never throws: what cannot be told holds nobody up, and is said
   */
  async function judge(s) {
    const host = s.hostId || '', agent = s.agent, codex = sourceOf(agent) === 'config-read', kept = s.kept || null, bare = !s.person && s.byKey === true && s.may !== true;   // `bare`: whoever opens it has no leave
    const plainly = (more = {}) => ({ how: null, word: kept, deny: [], ask: [], permissions: {}, trust: null, dir: null, lines: [], ...more });   // (a start that this door does not judge, a terminal's too, leaves the conversation its word)
    if (!s.chat || !s.cwd) return plainly();
    if (!known.ready(host)) await within(seed(host), seedWaitMs);
    const ready = known.ready(host); if (!asks(agent).without) {
      if (!bare || s.ofTeam || s.goesOn || s.again || !ready) return plainly({ dir: ready ? s.cwd : null });
      const p = host ? { folder: s.cwd, root: null, home: '' } : (await placeOf(s.cwd).catch(() => null)) || { folder: s.cwd, root: null, home: '' };
      return known.of({ host, agent, place: { ...p, named: s.cwd } }) ? plainly({ dir: s.cwd }) : no('folder_programs_not_allowed', NO_SUCH_START, { agent: labelOf(agent) });
    }
    if (s.typed) return plainly();
    const open = !kept && !s.answer;
    if (!ready && open && !bare) return plainly();   // (as every start before this list, but that Codex's own stays as it is. Nothing is learned of the folder: the machine's conversations are to say it)
    if (open && !codex && host && known.runsIn({ host, dir: s.cwd, agent })) return plainly({ dir: s.cwd });
    if (open && !codex && !host) {   // (a folder that is known is not read at every start)
      const p = await placeOf(s.cwd).catch(() => null); const is = p && known.of({ host, agent, place: { ...p, named: s.cwd } }); if (is === 'known' || is === 'with') return plainly({ dir: p.root || p.folder, top: !!p.root, ...(is === 'with' ? { word: 'with' } : {}) });   // (the person's yes is this conversation's word too: it goes on by it when that is taken back)
    }
    let b = null, there = null;
    try { if (host) { there = far(host, s.by); if (there) b = await there.brings(agent, s.cwd); } else b = await brings(agent, s.cwd); } catch (e) { log(`[folders] what a folder brings could not be read (${(e && (e.code || e.name)) || 'an error'})`); b = null; }
    if (!b) {   // (it did not answer: as every start, which is said, and nothing is learned of the folder. Not where the chat was to be without them: nobody knows what else holds it back)
      const how = (s.person && s.answer) || kept || (bare && !s.goesOn ? 'without' : null); if (how === 'without' && !codex) return no('folder-unread', NOT_READ, { file: (there && there.name) || BR.plain(s.cwd, 400) });
      return plainly({ how: how === 'without' ? how : null, word: how, trust: codex && how ? { is: how === 'with' ? 'trusted' : 'untrusted', dirs: [s.cwd] } : null, noDoc: how === 'without' ? 'AGENTS.md' : null, unread: true });
    }
    const dir = b.root || b.folder, top = !!b.root, place = { folder: b.folder, named: s.cwd, root: b.root, home: b.home }, some = BR.asks(b), lines = BR.linesOf(b), row = known.of({ host, agent, place }), dirs = b.dirs || [dir], F = b.fences;
    const as = (more) => plainly({ dir, top, lines, hostId: host || undefined, hostName: (there && there.name) || undefined, ...more });
    const without = (word = 'without', more = {}) => (F.unread.length ? no('folder-unread', NOT_READ, { file: BR.plain(F.unread[0], 400) }) : as({ how: 'without', word, deny: F.deny, ask: F.ask, permissions: F.permissions, tree: s.tree === true, trust: codex && (b.trusted === true || b.wordUnread) ? { is: 'untrusted', dirs } : null, noDoc: codex ? (b.trusted === null && !b.wordUnread ? null : 'AGENTS.md') : s.tree === true ? 'CLAUDE.md' : null, ...more }));
    const withThem = (more = {}) => as({ how: some && b.trusted !== true ? 'with' : null, trust: codex && some && b.trusted !== true ? { is: 'trusted', dirs } : null, ...more });
    if (s.person && ['with', 'without'].includes(s.answer)) {
      const v = s.answer === 'without' ? without() : withThem({ word: 'with' }); if (v.no) return v;   // (no chat, no answer kept: the folder was not seen whole, and the next time it may be)
      known.answered({ host, dir, agent, how: s.answer, top }).then((ok) => { if (!ok) log('[folders] an answer about a folder is in memory alone: its list was not written'); }, () => { }); return v;   // (the start does not wait for that list: the answer counts for this very start from memory, and at the worst it is asked once more: row B-574d (c), 主开发 r19493)
    }
    if (kept === 'without') return without();
    if (!some) return as({});
    if (b.trusted === true) return withThem();
    if (kept === 'with') return withThem({ strange: row !== 'with' && row !== 'known' });   // (`strange`: one conversation's word, or one key's leave, is not the person's about the folder)
    if (b.trusted === false) return without(null);   // (the person said no to the program itself)
    if ((s.goesOn || s.again) && s.ran && !codex) return withThem({ strange: row !== 'with' && row !== 'known' });   // (its record says that it ran with them: whatever was answered since is for the next chat)
    if (row === 'with' || (row === 'known' && !codex)) return withThem(row === 'with' ? { word: 'with' } : {});
    if (row === 'known') return as({ idle: !b.wordUnread });   // (Codex: that a chat ran there gives no word. Where its own list trusts the folder none is needed, and where it does not, what `.codex` brings was never in force: whoever opened it to read only was careful)
    if (row === 'without') return without('without', { stays: true });
    if (s.goesOn) return codex ? as({ idle: !b.wordUnread }) : without(null);   // (what Codex left out of it before stays out. Of Claude Code: its record is lost, and no chat ran there with them. That is no word about it: a person who opens it again is asked)
    if (!s.person) return s.may === true ? withThem({ word: 'with', strange: true }) : without();
    return { asked: { folder: BR.plain(dir, 400), at: dir, agent, lines, loses: s.tree === true && !codex ? LOSES_TREE : LOSES[sourceOf(agent)] || null, hostId: host || undefined, hostName: (there && there.name) || undefined } };
  }
  /** what the hub answers a start that waits for the person: the page's dialog is drawn from it (src/lib/folder-ask.js) */
  const refusal = (asked, reqId) => ({ type: 'error', reqId, code: 'folder-asks', folder: asked.folder, at: asked.at, agent: asked.agent, lines: asked.lines, loses: asked.loses, hostId: asked.hostId, hostName: asked.hostName, i18n: { key: ASKS, params: { agent: labelOf(asked.agent) } }, message: fill(ASKS, { agent: labelOf(asked.agent) }) });
  /** the conversation stands: its folder is known from now on to that program, but not where what it brings was left out, nor where nobody has looked. (Codex's is known by a yes alone: what it brings one day was never in force without) */
  function stands(webuiId, s, v) {
    for (const [k, x] of told) if (told.size > TOLD_MAX || (!leftOut(x) && now() - x.at > TOLD_MS)) told.delete(k);
    told.set(String(webuiId), { at: now(), how: v.how, idle: v.idle === true, lines: v.lines || [], folder: v.dir && BR.plain(v.dir, 400), stays: v.stays === true, hostId: v.hostId, hostName: v.hostName, noDoc: v.noDoc || null, chosen: s.person === true && s.answer === 'without' });
    if (v.how !== 'without' && !v.strange && v.dir && s.chat && (sourceOf(s.agent) !== 'config-read' || v.how === 'with')) known.ran({ host: s.hostId || '', dir: v.dir, agent: s.agent, top: v.top === true });
  }
  /** what was decided for a conversation that has started → { how, lines, folder, hostId, hostName, noDoc, chosen, stays } | null (`stays`: the person's answer for that folder is «without») */
  const saidOf = (webuiId) => told.get(String(webuiId)) || null;
  /** WHAT THE PERSON ANSWERED ABOUT THE FOLDER of a conversation, for its program → { folder, how: 'with' | 'without' | 'ask' } | null: nothing was ever answered there, or nobody can tell. `s`: { host, cwd, agent } */
  async function answerOf(s) {
    if (!s || !s.cwd || !asks(s.agent).without) return null; const host = s.host || '', p = host ? null : await placeOf(s.cwd).catch(() => null), as = (a, dir) => a && { ...a, folder: BR.plain(dir, 400), dir }, at = (dir) => as(known.answerOf({ host, dir, agent: s.agent }), dir);
    if (p) { const a = known.answerAt({ host, agent: s.agent, place: { ...p, named: s.cwd } }); return a && as(a, a.dir); }
    for (let d = String(s.cwd), up = null; ; d = up) { const a = at(d); if (a && (d === s.cwd || a.top)) return a; up = d.slice(0, Math.max(d.lastIndexOf('/'), 0)) || '/'; if (up === d) return null; }   // (where a folder of another machine stands is not asked for this: the nearest one that is a repository's own)
  }
  /** …and takes it back: the next chat there is asked about again → is that on the disk; null: there is no answer to take back. The conversations keep what each was opened with */
  async function askAgain(s) { const a = await answerOf(s); return !a ? null : a.how === 'ask' ? true : known.answered({ host: s.host || '', dir: a.dir, agent: s.agent, how: 'ask' }); }
  /** how a chat that is open runs, by its own record → 'with' | 'without' | null: it is no chat, nobody knows, or its program's list says (Codex) */
  const runsNow = (s) => { const f = s && s.mode === 'chat' ? s._openedMode : null; return !f ? null : apartOf(f) !== null ? 'without' : f.folder === 'with' || sourceOf(s.backend || 'claude') !== 'config-read' ? 'with' : null; };
  /** THE ANSWER IN WORDS for the page of a conversation (Session Properties; 主开发 r19031): what a new chat of that program does there, and how `session`, the one at hand, runs, for that need not be the same. The program's own word about the folder goes before the
   *  answer (`judge`), so nothing is promised against it. → { folder, how, lines: [{ key, params }], again: can it be taken back } | null */
  async function answerWords(s, session = null) {
    const a = await answerOf(s); if (!a) return null; const codex = sourceOf(s.agent) === 'config-read', b = s.host ? null : await Promise.resolve(brings(s.agent, s.cwd)).catch(() => null);
    const own = b && typeof b.trusted === 'boolean' ? b.trusted : null, unsure = own === null && (s.host ? codex : !b || b.wordUnread === true), at = { folder: a.folder, agent: labelOf(s.agent) }, runs = runsNow(session);   // (of another machine Claude Code's word is not read by a start either; Codex's is, but not for a look)
    const first = own === null ? { key: ANSWER[a.how], params: { folder: a.folder } } : { key: own ? ANSWER.trusts : ANSWER.trustsNot, params: { ...at, file: BR.plain(b.wordIn || '', 400) } };
    return { folder: a.folder, how: a.how, again: own === null && a.how !== 'ask', lines: [first, ...(unsure ? [{ key: ANSWER.mayTrust, params: { agent: at.agent } }] : []), ...(runs ? [{ key: runs === 'with' ? ANSWER.runsWith : ANSWER.runsWithout, params: {} }] : [])] };
  }
  /** a new chat that a key without leave opens there: does it run without what the folder brings (src/server/automation-engine.js, which judges the mode it starts in) → { mode: the narrower one that the folder hands over, '' = none } | null: it takes them along, or does not start */
  const leftFor = async (cwd, agent) => { const v = await judge({ agent, chat: true, hostId: '', cwd, person: false, answer: null, may: false, byKey: true, ofTeam: false, again: false, tree: false, kept: null, ran: false, goesOn: false, typed: false }); return v.how === 'without' ? { mode: (v.permissions || {}).defaultMode || '' } : null; };
  /** WHAT IS KNOWN HERE OF A FOLDER THAT A PROGRAM ASKS ABOUT BY ITSELF (row B-1c52: Chat (interactive) shows Claude Code's own question of trust as a card) → { place: where it stands (for `answerNow`; `lost`: nobody could tell), real: the folder by its real path, null: not known ·
   *  how: `answerNow` · lines: what it brings, with what counts only behind that yes · root: the repository that the program keeps its yes for, null: it is kept for the folder and what lies below · below, more: folders in there for which the person said «without», three by name · home: it is the home folder, for which the
   *  program keeps no yes · unread: nobody could tell what it brings, or not whole and nothing was found }. Nobody is asked by it, and nothing is learned of the folder. A yes to the program needs no answer here: the program keeps it, and `judge` reads its word first */
  async function toldOf({ agent, cwd }) {
    const b = await Promise.resolve(brings(agent, cwd, { trusted: true })).catch(() => null), p = b && !b.lost ? { folder: b.folder, root: b.root || null, home: b.home || '' } : await placeOf(cwd).catch(() => null), place = { ...(p || { folder: cwd, root: null, home: '', lost: true }), named: cwd };
    const home = !!p && !!p.home && p.folder === p.home, below = p && !home && known.refusedBelow ? known.refusedBelow({ agent, place }) : [];
    return { place, real: p ? p.folder : null, how: answerNow({ agent, place }), lines: b && BR.asks(b) ? BR.linesOf(b) : [], root: p && p.root ? BR.plain(p.root, 400) : null, ...(below.length ? { below: below.slice(0, 3).map((d) => BR.plain(d, 200)), more: Math.max(0, below.length - 3) } : {}), ...(home ? { home } : {}), ...(b && !b.lost && (b.rows.length || !b.unread.length) ? {} : { unread: true }) };
  }
  /** …and what the person said about what it brings, out of memory, as it stands in this moment → 'with' | 'without' · null: nothing · 'unknown': the list of the answers cannot be read just now, or nobody knows which repository the folder stands in, whose answer counts. A yes to the program goes out only where this is no «without» and no «unknown» */
  function answerNow({ agent, place }) {
    if (known.held && known.held()) return 'unknown'; const a = known.answerAt({ host: '', agent, place }), how = a && a.how !== 'ask' ? a.how : null; return place.lost && how !== 'without' ? 'unknown' : how;
  }
  return { judge, leftFor, refusal, stands, saidOf, answerOf, askAgain, answerWords, toldOf, answerNow, seed };
}

/** THE SEED: the folders that conversations of a machine ran in, as they are, by what this hub holds of them → (hostId) => [{ dir, agent }], null: the list did not answer. `sessions`: those that live, but not one that runs without what its folder
 *  brings · `rows`: all that are kept here · `found`: another machine's own list, which holds its newest alone, so what this hub ran there stands beside it */
const ranBefore = ({ sessions, rows, found }) => async (hostId = '') => {
  const ran = (s, ...dirs) => dirs.filter(Boolean).map((dir) => ({ dir, agent: s.backend || 'claude' })), here = (s) => (s.host || '') === hostId;
  const live = [...sessions()].filter((s) => s && here(s) && apartOf(s._openedMode) === null).flatMap((s) => ran(s, s.cwd));
  const all = await rows(), kept = Array.isArray(all) ? all.filter(here).flatMap((r) => ran(r, r.cwd, r.projectPath)) : null; if (!hostId) return kept && [...live, ...kept];
  const d = await found(hostId), l = Array.isArray(d) ? d : d && d.sessions; return Array.isArray(l) ? [...live, ...(kept || []), ...l.flatMap((s) => ran(s, s.cwd, s.hostRealCwd))] : null;
};

/** THE PERSON'S ANSWER on the page of a conversation (Session Properties): read, and taken back. A person's page alone (personVerdict): what an agent says about a folder counts for nothing */
function routes(app, door, { sessionOf = () => null } = {}) {
  const of = (x) => ({ agent: String((x && x.backend) || 'claude').slice(0, 40), cwd: String((x && x.cwd) || '').slice(0, 4096), host: String((x && x.host) || '').slice(0, 200) });
  // (a look is no press, as src/routes/teams.js: over plain http at a network address a browser says neither of the two headers a press is known by. A bearer is refused there too; what changes something stays with the strict verdict)
  const press = (req) => require('../routes/vault.js').personVerdict(req), look = (req) => require('../routes/vault.js').lookVerdict(req);
  const personsPage = (is, fn) => async (req, res) => {
    res.set('Cache-Control', 'no-store'); const who = is(req); if (!who.ok) return res.status(who.status || 403).json({ ok: false, code: who.code || 'human_only', error: who.error || 'a person\'s press only' });
    try { const r = await fn(req); res.status(r.ok ? 200 : r.code === 'no_answer' ? 404 : 503).json(r); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && (e.code || e.name)) || 'an error' }); }
  };
  const told = (x) => door.answerWords(of(x), (x && x.session && sessionOf(String(x.session).slice(0, 200))) || null);
  app.get('/api/folder-answer', personsPage((req) => look(req), async (req) => ({ ok: true, answer: await told(req.query) })));   // (its question is asked here, in the route: scripts/test-person-reads.mjs reads it there)
  app.post('/api/folder-answer/ask-again', personsPage(press, async (req) => {
    const saved = await door.askAgain(of(req.body)); if (saved === null) return { ok: false, code: 'no_answer', error: 'nothing was answered about that folder' };
    return saved ? { ok: true, answer: await told(req.body) } : { ok: false, code: 'not_saved', error: 'the list of folders was not written' };
  }));
}

let one = null;
/** the instance's (server.js); null: a suite that makes a start alone, where nothing is asked */
const install = (door) => { one = door; return door; }, installed = () => one;
/** what a page that opens a chat which already runs is told, `opened` = the conversation's own record (src/resume-line.js): the door's note of it is gone behind a restart of the hub → { folderWithout: true, folderBrings } | {} */
function toPage(webuiId, opened) {
  const v = one ? one.saidOf(webuiId) : null, noDoc = apartOf(opened);
  return noDoc !== null || leftOut(v) ? { folderWithout: true, folderBrings: v || (noDoc ? { noDoc } : null) } : {};
}

module.exports = { create, install, installed, toPage, leftOut, routes, ranBefore, LOSES, LOSES_TREE, ASKS, NOT_READ, NO_SUCH_START };
