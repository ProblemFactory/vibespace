'use strict';
/**
 * PURE — MAY AN OLDER CONVERSATION GO ON IN THE TERMINAL IT WAS BROUGHT BACK IN, AS ITSELF? (row B-0848, step two)
 *
 * A person types `/resume` in a terminal that runs Claude on this computer and picks X, one that was there before. From then on the window is nobody's (src/window-standing.js), for X was not begun in it. THE LAW OF STEP TWO: with
 * the person's first message to X the window is X, as itself. Nothing happens before that message, and no press is asked for.
 *  ① THE ACT IS A MESSAGE THAT A PERSON WROTE. A call of the window's own program says that a prompt was sent, and names X; the lock of that program says X too. That the prompt is a person's takes two facts more, for a program sends
 *    itself one as well (the end of a command it left running, a message of another program on this computer, a timer set inside it): the words begin with no tag and no word of the system's, as such a one's do (`plain`, said by our hook, which hands on that one word of them; what it cannot tell is no person's), and a person typed into
 *    this very window, on a page proven a person's, since X came up and since the last prompt (`wrote`). LEFT: a timer set inside the program that goes off just after somebody typed there without sending.
 *    AND NO TURN RUNS AS IT COMES (`turnAt`), by the record that the program keeps of itself and never by whoever calls: an agent inside a turn can call this address too, name any mode, and find keys behind the last message that somebody typed ahead. A message sent while a turn
 *    runs is none for the same reason; the next one is.
 *  ② NO WIDER THAN X WAS (`staysOf`). The mode the call names is held against the one X starts in, and what this run may do with its tools against what X may. Not named, or nothing that can be compared: the window stays nobody's, and the
 *    bar says why in a few words. It is asked anew at each message, so a stricter mode picked in the terminal is enough.
 *  ③ X BRINGS ITS OWN, by its id; of the one before it nothing goes along. Which field that is said of, a field at a time: src/session-sides.js OLDER.
 *  ④ THE WAY HOME (`homeOf`): what the window had of the conversation it leaves for X is put by in its record, and laid back when its program returns to that one, by the lock alone, as in step one.
 *
 *  ⑤ A COMMAND THAT ONE OF THEM LEFT RUNNING SPEAKS FOR ITSELF ALONE (`frontsWith`, `speaksFor`). The token is the window's, and every process of the program has it. So the window notes which conversation was in front from when on, in the kernel's own count of a process's start, and our tools say under which processes they run:
 *    the one right under the program began in somebody's time, and it is that one's.
 *
 * For a terminal that runs Claude on this computer, and for no other: a Codex terminal, one of a paired machine and a chat stay as they were. The asking and the writing: src/server/older-in-place.js, src/server/window-standing.js.
 */
const { byName } = require('./waits-as-typed.js');
const { capsOf, toolAllowlistArgs } = require('./backend-caps.js');
const { splitExtraArgs } = require('./mode-args.js');
const { flagsEnd, VALUE_FLAGS, CLAUDE_FORK_FLAG } = require('./harnesses/claude-transport.js');
const SIDES = require('./session-sides.js');

/** WHY X IS NOT CARRIED ON, a closed list: what the page says of it (src/lib/window-standing-view.js has the words).
 *   elsewhere  another window runs it, or a start of it is on its way · mode, tools: this terminal may do more than it might · not-told: nothing here can compare the two · not-read: what is kept for it cannot be read now */
const STAYS = Object.freeze(['elsewhere', 'mode', 'tools', 'not-told', 'not-read']);
/** the two headers of our hook that say it (data/bin/vibespace-hook.mjs `whose`): the permission mode that the program named beside this prompt, and whose words it is. An older hook sends neither: «not told» */
const HEADER = Object.freeze({ mode: 'x-vibespace-mode', prompt: 'x-vibespace-prompt' });
/** the one path that says a message is sent to the conversation */
const PROMPT = '/api/agent/prompt-context';
/** → { mode: '' = not named, plain: the words are not such as a program makes, sent: our hook called with a prompt: that path is asked in the middle of a turn too, for what waits (src/agent-routes.js peerAskOf), and then it names neither } or null: this call is no prompt's */
function promptOf(req) {
  if (!req || req.path !== PROMPT) return null;
  const h = req.headers || {}, mode = String(h[HEADER.mode] || '');
  const named = /^[A-Za-z]{1,30}$/.test(mode) ? mode : '', plain = h[HEADER.prompt] === 'plain'; return { mode: named, plain, sent: !!named || plain };
}
/** has a person typed into this window (`_personTypedAt`: on a page that is proven a person's, for with sign-in off any program of this computer may open a socket and send keys) behind both: since that conversation came up in it, and since the last prompt its program sent? */
const wrote = (s, { since = 0, prompted = 0 } = {}) => Number(s && s._personTypedAt) > Math.max(Number(since) || 0, Number(prompted) || 0);

/** WHAT THE PROGRAM'S OWN RECORD SAYS OF ITS STATE (src/terminal-says.js has the words and where they come from) → { is: 'busy' | 'idle' | 'waiting' | null: it says none that is known, at: when it was written, 0 = it does not say } */
const wordOf = (lock) => { const is = lock && ['busy', 'idle', 'waiting'].includes(lock.status) ? lock.status : null; return { is, at: is && Number(lock.statusUpdatedAt) > 0 ? Number(lock.statusUpdatedAt) : 0 }; };
/** DID A TURN BEGIN WITH THE PROMPT THAT CAME AT `came`, or does it come from inside one? `rest` = when the program last said that it rests, as the hub had read it by then (0: never), `last` = when its program called with the prompt before this one. A turn begins with its prompt: the first since a rest.
 *  The program writes its record beside the call, some ms before it or behind it (scripts/fixtures/interactive-screens: both orders) → 'begins' · 'rests': it has written nothing yet, so it is asked again · 'runs' · 'not-told': an older build that says nothing of its state */
const BEGINS_MS = 3000;
function turnAt(word, { rest = 0, last = 0, came = 0 } = {}) {
  const { is, at } = word || {}; if (!is || !at) return 'not-told';
  if (is === 'idle' && at <= came) return 'rests';
  if (!(rest > last) || rest > came || at < rest) return 'runs';
  return is === 'busy' ? (at >= came - BEGINS_MS ? 'begins' : 'runs') : at > came ? 'begins' : 'runs';   // (over again by now, or waiting for a person already: it began since)
}

/** what was typed among the arguments of this window's start, the instance's own with it → a list, or null: not known (its note is of an earlier release, or was made of what the run is known to have; or an argument of its own brought a
 *  conversation back, and the note leaves them out) */
const typedOf = (s) => { const as = s && s._startAs; return !as || as.run || as.typedBack === true ? null : splitExtraArgs(as.extraArgs); };
/** the arguments a start may have been given by hand that let its program do no more than it would without them; any other one is a thing nobody can compare. (The two that name a mode are here, for the call names the mode that
 *  stands) */
const NO_WIDER_FLAGS = new Set(['--model', '--fallback-model', '--effort', '--name', '-n', '--verbose', '--debug', '-d', '--debug-file', '--session-id', '--resume', '-r', '--continue', '-c', CLAUDE_FORK_FLAG, '--disallowedTools', '--disallowed-tools', '--strict-mcp-config', '--betas', '--max-turns',
  '--max-budget-usd', '--append-system-prompt', '--append-system-prompt-file', '--ide', '--no-chrome', '--worktree', '-w', '--permission-mode', '--dangerously-skip-permissions']);
/** a start's arguments → { flag, value, all: «flag value» } each, those behind a bare `--` left out: they are words for the program. SOME FLAGS TAKE SEVERAL VALUES (`--allowedTools Read Bash`, `--add-dir /a /b`), and nobody here keeps a list of which:
 *  every word up to the next flag is one of the flag before it, each a row of its own */
function flagsOf(words) {
  const all = (words || []).map(String), end = flagsEnd(all), out = [], row = (flag, value) => { out.push({ flag, value, all: value === null ? flag : `${flag} ${value}` }); };
  for (let i = 0; i < end; i++) {
    const w = all[i], at = w.startsWith('--') ? w.indexOf('=') : -1, flag = at > 0 ? w.slice(0, at) : w; if (!w.startsWith('-')) continue;
    const values = at > 0 ? [w.slice(at + 1)] : VALUE_FLAGS.has(flag) && i + 1 < end ? [all[++i]] : []; while (i + 1 < end && !all[i + 1].startsWith('-')) values.push(all[++i]);
    if (values.length) for (const v of values) row(flag, v); else row(flag, null);
  }
  return out;
}
/** the tools that were refused by hand among the words of this start, by their bare names: a rule for a part of one (`Bash(rm:*)`), or a tool no form here knows, is none of them, and a Restart does not take it along */
const DENY_FLAGS = new Set(['--disallowedTools', '--disallowed-tools']);
const typedDenied = (words) => flagsOf(words).filter((f) => DENY_FLAGS.has(f.flag) && f.value).flatMap((f) => f.value.split(/[\s,]+(?![^(]*\))/)).filter((t) => /^[A-Za-z]+$/.test(t));
/** …does one that was typed for this start alone (it does not stand among the instance's own, `own`, which every start gets) let it do more, as far as anybody can tell? `words` null: not known what was typed */
const typedMore = (words, own) => { if (!Array.isArray(words)) return true; const theirs = new Set(flagsOf(own).map((f) => f.all)); return flagsOf(words).some((f) => !theirs.has(f.all) && !NO_WIDER_FLAGS.has(f.flag)); };

/**
 * ② MAY THIS RUN GO ON WITH X → null: yes | a word of STAYS
 * @param {object} o.its  what is kept for X, or null: it cannot be read now: {mode: the one it would start in, '' = nobody can say, tools: its pick {allow, deny} or null}
 * @param {object} o.run  what this terminal's program does: {named: the mode its call names, '' = none, before: the mode it goes back to from a plan, '' = nobody can say, tools: the pick it was started with or null, words: what was typed for its start or null, own: the instance's own arguments}
 */
function staysOf({ backend = 'claude', its = null, run = {} } = {}) {
  if (!its) return 'not-read';
  const may = byName(capsOf(backend).modeOrder, { whole: true }), { named = '' } = run; if (!named || !may.knows(named)) return 'not-told';
  for (const mode of named === 'plan' ? [named, run.before || ''] : [named]) if (!may(mode, its.mode || '')) return may.knows(mode) && may.knows(its.mode) ? 'mode' : 'not-told';   // (a plan ends with a yes, in the mode that stood before it)
  const pick = (p) => { const a = toolAllowlistArgs({ backend, pick: p }); return { allow: a.allow || [], deny: a.deny || [] }; }, x = pick(its.tools), here = { ...pick(run.tools), deny: refusedHere(backend, run.tools, run.words) };
  if (x.deny.some((t) => !here.deny.includes(t))) return 'tools';
  if (its.mode !== 'bypassPermissions' && here.allow.some((t) => !x.allow.includes(t))) return 'tools';   // (…let through without a question)
  return typedMore(run.words, run.own || []) ? 'not-told' : null;
}
/** of two modes the one that asks less, by the program's one order; where that cannot tell, the second */
const wider = (backend, a, b) => (byName(capsOf(backend).modeOrder, { whole: true })(b, a) ? a : b);
/** the tools this run refuses: by the pick it was started with, and by the words typed for its start */
const refusedHere = (backend, tools, words) => { const a = toolAllowlistArgs({ backend, pick: tools }); return toolAllowlistArgs({ backend, pick: { deny: [...(a.deny || []), ...typedDenied(words)] } }).deny || []; };
/** …and those of them that X may use: a Restart of X goes on without them, for it is never wider than the run it replaces → a list, or null */
function deniedHere(backend, its, tools, words = null) {
  const x = toolAllowlistArgs({ backend, pick: its && its.tools }).deny || [], more = refusedHere(backend, tools, words).filter((t) => !x.includes(t)); return more.length ? more : null;
}
/** …the pick that the window has from then on: what its run was started with, the refusals that were typed beside it, and the word which of them are the run's alone */
const pickHere = (backend, its, tools, words = null) => { const here = deniedHere(backend, its, tools, words), deny = here && refusedHere(backend, tools, words); return here ? { ...tools, allow: ((tools && tools.allow) || []).filter((t) => !deny.includes(t)), deny, here } : tools || null; };

/** …the pick without that word of the run, as the conversation's own: what a page saves with it, or null */
const ownPick = (pick) => { if (!pick || typeof pick !== 'object') return null; const { here, ...own } = pick; if (!Array.isArray(here)) return pick; const deny = (own.deny || []).filter((t) => !here.includes(t)); return (own.allow || []).length || deny.length ? { ...own, deny } : null; };

/** ④ WHAT IS PUT BY OF THE CONVERSATION THE WINDOW LEFT, as it goes on with an older one (`_home`, the record's `home`) → { n: the fact as it stood (nobodyKept), name: {name, explicit}, list: those it had let go before that one, fields: {record name: value} }.
 *  `n.was` is where it goes home to; null (the first of a window that a Restart began was never told): there is no way home, and what its start gave is put by all the same */
const homeOf = (s, n, { name = null } = {}) => ({
  n: { ...n, left: true, why: null }, name: name ? { name: String(name.name || ''), explicit: name.explicit === true } : null,
  list: (Array.isArray(s._letGoThreads) ? s._letGoThreads : []).filter((x) => x !== n.was),
  fields: Object.fromEntries(SIDES.HOME_KEEPS.map((r) => [r, s[SIDES.RECORD[r]]]).filter(([, v]) => v !== undefined && v !== null)),
});
/** …laid back: each live field as it stood → { fields: {live field: value}, patch: what the record takes } (a word on going on by itself that nobody said is absent, never «no») */
function homeFields(home) {
  const fields = {}, patch = {};
  for (const r of SIDES.HOME_KEEPS) { const f = SIDES.RECORD[r], v = Object.hasOwn(home.fields, r) ? home.fields[r] : null; fields[f] = v === null && f === '_autoResume' ? undefined : v; patch[r] = v; }
  return { fields, patch };
}
/** …is `x` the one this window goes home to */
const isHome = (s, x) => !!x && !!(s && s._home) && s._home.n.was === x;
/** THE WINDOW AS IT WAS OPENED, for a Restart of it that begins a new conversation (src/window-standing.js startAsNow) while an older one that it went on with stands there, or was the last: nothing of that one is the new one's, and what a
 *  person left the first one out of is. `s` itself where there is no such thing */
function asOpened(s) {
  const h = s && s._home; if (!h) return s;
  const n = s._nobody, list = [...h.list, h.n.was].filter(Boolean), { name: _n, ...rest } = n || {}, named = h.name && h.name.explicit ? h.name.name : '';
  return { ...s, ...homeFields(h).fields, _letGoThreads: list.length ? list : null, _letGoOlder: h.n.older === true, _nobody: n ? { ...rest, left: true, ...(named ? { name: named } : {}) } : null, ...(n ? {} : { name: h.name ? h.name.name : s.name, _nameExplicit: !!named }) };
}
/** WHAT AN OLDER CONVERSATION BEGINS WITH in each field that src/session-sides.js OLDER has a row for: `values` = those that are read or written for it, by their live names → { fields, patch }. A row that is «read» or «anew» and has no value here is
 *  a fault of the caller, and nothing is taken */
function olderFields(values) {
  const fields = {}, patch = {}, names = new Map(Object.entries(SIDES.RECORD).map(([r, f]) => [f, r]));
  for (const [f, [what]] of Object.entries(SIDES.OLDER)) {
    if (what === 'stays') continue; if (what !== 'none' && !Object.hasOwn(values, f)) throw new Error(`no value for ${f}`);
    fields[f] = what === 'none' ? null : values[f]; if (names.has(f)) patch[names.get(f)] = fields[f] === undefined ? null : fields[f];
  }
  return { fields, patch };
}

/** WHO WAS IN FRONT, FROM WHEN ON (`_fronts`, the record's `fronts`), once an older conversation was gone on with → [{ of: a conversation's id, from: a process's start from which on it is that one's }], the newest last. A clear in between makes no entry: the next one has the groups and the leave
 *  of the one before it, and what that one left running has always spoken for it */
const FRONTS_MAX = 16, LINEAGE_MAX = 24;   // (as many processes as src/cli-call.js names)
const frontsWith = (fronts, was, x, from) => [...(Array.isArray(fronts) && fronts.length ? fronts : [{ of: was || '', from: 0 }]), { of: x, from: Number.isFinite(from) ? from : Number.MAX_SAFE_INTEGER }].slice(-FRONTS_MAX);
/** …as the record has it → { program, list }, or null: nothing in it can be read */
const frontsBack = (raw) => { const list = (raw && Array.isArray(raw.list) ? raw.list : []).filter((f) => f && typeof f.of === 'string' && Number.isFinite(f.from) && f.from >= 0).map((f) => ({ of: f.of.slice(0, 80), from: f.from })).slice(-FRONTS_MAX); return list.length ? { program: String(raw.program || ''), list } : null; };
/** WHOSE IS THE COMMAND THAT CALLS? `line` = the processes it says it runs under, itself first ({ pid, start }), `program` = the start of the window's own program. What began no earlier than the program is under it, or was let go by it (a command that outlived its shell hangs under the first process of the
 *  computer): the farthest of those is the one that the program started → 'its': begun in the time of the one in front now · 'before': in another one's · null: nothing says it (an older tool, a request made by hand, a computer without a process table) */
function speaksFor(fronts, line, program) {
  const now = fronts && fronts[fronts.length - 1], born = Number(program); if (!now || !born) return null;
  let top = null; for (const p of line || []) { const at = Number(p.start); if (!(at > born)) break; top = at; } if (top === null) return null;
  const then = fronts.filter((f) => f.from <= top).pop(); return then && then.of === now.of ? 'its' : 'before';
}

/** WHAT THE AGENT OF X IS TOLD, once, with that first message: as it was brought back it heard that these are off */
const ON_AGAIN = 'This terminal is this conversation\'s own from here on: VibeSpace\'s tools, its Task Groups and its messages are on again.';   // ui-words: read by a program, not by a person

module.exports = { STAYS, HEADER, PROMPT, promptOf, wrote, wordOf, turnAt, BEGINS_MS, typedOf, flagsOf, typedMore, staysOf, deniedHere, pickHere, ownPick, homeOf, homeFields, isHome, asOpened, olderFields, frontsWith, frontsBack, speaksFor, FRONTS_MAX, LINEAGE_MAX, wider, ON_AGAIN };
