'use strict';
// WHAT CLAUDE CODE CALLS ITS THINGS WHERE A PERSON TYPES (row B-1c52: the third mode, Chat (interactive)), PURE: the start line of its plain
// form, the word it says of itself to its terminal (OSC 7501), the names of its calls; and OUR PART OF A START in that form: what goes into the
// environment, what goes into the start's own settings, what its wrapper is told (data/bin/interactive-wrapper.js holds no rule of a program).
// Read from recordings of 2.1.358 (scripts/fixtures/interactive-screens). What is not named here nobody has seen: it reads as «not known»,
// never as the nearest guess. The facts made of it: src/interactive-facts.js.
const { mergeLayer } = require('./settings-merge.js');

/** THE FIRST VERSION THIS FORM WORKS WITH. The key that sends (Ctrl+X Enter) lets a message wait in a running turn from here on; the builds before it that were walked (2.1.322, 2.1.321, 2.1.319) leave it on their own line,
 *  so every message into a turn would stop there. Said of these alone: nobody has walked the ones between */
const SINCE = '2.1.332', numbers = (v) => String(v).split('.').map((n) => parseInt(n, 10));
/** is that version (`x.y.z`, whatever stands behind it) before it? One that cannot be read is not called old */
const tooOld = (version) => { const a = numbers(version), b = numbers(SINCE); if (a.length < 3 || a.slice(0, 3).some((n) => !Number.isInteger(n))) return false; const i = b.findIndex((n, k) => n !== a[k]); return i >= 0 && a[i] < b[i]; };
/** the first row it prints in its plain form, whatever switched that on. Without it a digit answers a dialog at once: no key of ours is pressed there */
const FORM = Object.freeze({ name: 'form', begins: '[Screen Reader Mode: on via ' });
/** the first rows of its own pages before a start that say no word to the terminal: seen, somebody is asked */
const PAGE = 'page', OF_MODE = 'WARNING: Claude Code running in Bypass Permissions mode', PAGES = Object.freeze([['page-mode', OF_MODE], ['page-server', 'New MCP server found in this project: '], [PAGE, 'Settings Error'], [PAGE, 'Settings Warning']].map(([name, begins]) => Object.freeze({ name, begins })));
/** THE PAGES BEFORE A START THAT A CARD OF OURS ANSWERS, row by row as they were recorded, from the first one to the last above the question «Enter y/n:»: a folder nobody has trusted yet (the word it says to the terminal then is `TRUST`), and the mode that asks nothing (told
 *  by its first row). `cwd` = the folder by its real path, as the program names it. A page that has one row more, or other words, is not this one: it is answered in the terminal */
const TRUST = 'trust this folder', KNOWN_PAGES = Object.freeze({
  trust: ({ cwd }) => ['Permission Required: Trust this folder?', `> ${cwd}`, 'Files here can run code without asking.', 'Learn more: https://code.claude.com/docs/en/permissions', 'y. Yes, I trust this folder', 'n. No, exit'],
  mode: () => [OF_MODE, 'In Bypass Permissions mode, Claude Code will not ask for your approval before running potentially dangerous commands.', 'This mode should only be used in a sandboxed container/VM that has restricted internet access and can easily be restored if damaged.',
    'By proceeding, you accept all responsibility for actions taken while running in Bypass Permissions mode.', 'https://code.claude.com/docs/en/security', 'y. Yes, I accept', 'n. No, exit'],
});
/** which one a mark tells of → 'mode' · 'server': the folder brings a server of its own, a list of three choices that stands behind the yes to the folder; its rows name the server, so no card answers it · '' = a page no card answers · null = the mark is no page's; and which one a word does */
const pageOf = (mark) => (mark === 'page-mode' ? 'mode' : mark === 'page-server' ? 'server' : mark === PAGE ? '' : null), pageSaid = (words) => (words === TRUST ? 'trust' : '');
/** the marks it prints around a turn (OSC 133): «A» at its beginning, «D» at its end, whatever ended it. In every recording one «D» stands for each end, also where our calls are switched off, at a Stop behind which a waiting
 *  message goes at once (no word «idle» then), and before a command that runs on in the background (its word goes on saying «working») */
const TURN = 133, turnOf = (text) => ({ A: 'begins', D: 'ends' }[String(text || '').split(';')[0]] || '');
/** the row it writes while a request is tried again, with its count: «401 … · retrying in 40s · attempt 7/10». No word, no mark and no call says it */
/** THE MODE IT IS IN, by the row it keeps above its box: how that row begins → the name of the mode, as our replies spell it. Any other row says nothing */
const MODES = Object.freeze({ 'manual mode on': 'default', 'plan mode on': 'plan', 'auto mode on': 'auto', 'accept edits on': 'acceptEdits', 'bypass permissions on': 'bypassPermissions', "don't ask on": 'dontAsk' });
const MODE = Object.freeze({ name: 'mode', begins: Object.freeze(Object.keys(MODES)), last: 4 }), modeOf = (row) => MODES[String(row || '')] || null;
const AGAIN = Object.freeze({ name: 'again', holds: Object.freeze([' · retrying in ', ' · attempt ']), last: 12 });
const WORD = 7501, STATES = ['idle', 'working', 'blocked', 'done', 'error', 'clear'], WORDS_MAX = 2000;
const textOf = (b64) => { try { return Buffer.from(String(b64), 'base64').toString('utf8').slice(0, WORDS_MAX); } catch { return ''; } };
/** `state=blocked:app=…:kind=permission:msg=<base64>` → { state, kind, words, id } | null where it is no word we know. `id` = a helper, or a command in the
 *  background: it speaks for itself, not for the conversation */
function readWord(text) {
  const o = Object.fromEntries(String(text || '').split(':').map((p) => { const i = p.indexOf('='); return i > 0 ? [p.slice(0, i), p.slice(i + 1)] : ['', '']; }));
  return STATES.includes(o.state) ? { state: o.state, kind: String(o.kind || '').slice(0, 40), words: textOf(o.msg || ''), id: o.id || '' } : null;
}

// ── its calls ──
/** what we ask to be told, which fields of it are kept (the words a person sends are not: their record has them), how many seconds it may wait for
 *  us, and which one the wrapper HOLDS till somebody has answered: the ask. Its dialog stands beside it, and the first answer wins; an hour is what was measured, and our own end of it comes first, so that it is said.
 *  A turn's end is asked of no call: ours would leave a row of its own behind every reply («1 hooks ran»), and the program says it by itself (TURN) */
const CALLS = Object.freeze({
  SessionStart: { keep: ['source', 'session_id', 'transcript_path', 'agent_id'], s: 10 },   // the program calls this one by command alone, whatever else is asked
  UserPromptSubmit: { keep: ['session_id'], s: 10 },
  PermissionRequest: { keep: ['tool_name', 'tool_input', 'agent_id', 'agent_type', 'session_id', 'permission_suggestions'], s: 3600, hold: 3590e3 },
  SubagentStop: { keep: ['agent_id', 'session_id'], s: 10 },
  SessionEnd: { keep: ['reason', 'session_id'], s: 5 },   // it waits with its end until we have answered
});
const VOCABULARY = Object.freeze({
  FORM, pageOf, pageSaid, KNOWN_PAGES, WORD, readWord, FIRST: 'SessionStart', LAST: 'SessionEnd', ANEW: ['startup', 'resume', 'clear', 'fork'], ASKS: 'PermissionRequest', TOOL: 'tool_name', INPUT: 'tool_input', AGENT: 'agent_id', AGENT_KIND: 'agent_type', OFFERS: 'permission_suggestions', TURN, turnOf, AGAIN, MODE, modeOf, HELPER_ENDS: 'SubagentStop',
  LISTED: (words) => /^[A-Z][A-Za-z]+ hook failed: HTTP hook blocked: .*\ballowedHttpHookUrls\b/.test(words.split(' · ')[0]),   // its own sentence where a list of the person's stops a call of ours by http: it stands before what it asks about, and a command that names the setting begins otherwise («approve Bash: …»)
});

// ── our part of a start ──
const DOOR = '__VIBESPACE_DOOR__', HELD_BY = 'VIBESPACE_INTERACTIVE_TOKEN', quoted = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
/** the layer that goes over the start's own settings: our calls beside the person's, and an editor whose keys are the ones we know. Nothing that is only
 *  looks: one value the program refuses drops the whole block */
function settingsLayer({ node, call }) {
  const by = (name, { s }) => (name === VOCABULARY.FIRST ? { type: 'command', command: `${quoted(node)} ${quoted(call)} ${name}`, timeout: s }
    : { type: 'http', url: `${DOOR}/call/${name}`, timeout: s, headers: { authorization: `Bearer $${HELD_BY}` }, allowedEnvVars: [HELD_BY] });
  return { hooks: Object.fromEntries(Object.entries(CALLS).map(([name, how]) => [name, [{ hooks: [by(name, how)] }]])), editorMode: 'normal' };
}
/** the environment of such a start: the plain form, at once; no request and no question of its own that nobody asked for */
const ENV = Object.freeze({ CLAUDE_AX_SCREEN_READER: '1', CLAUDE_AX_STARTUP_QUIET_MS: '0', CLAUDE_AX_ANNOUNCEMENT_HOLD_MS: '0', CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: '1', CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: 'false', CLAUDE_CODE_ENABLE_AWAY_SUMMARY: '0' });
/** names that would switch another form on, or put another name on its requests: they do not come along */
const LEFT_OUT = Object.freeze(['CLAUDE_CODE_NO_FLICKER', 'CLAUDE_CODE_DISABLE_ALTERNATE_SCREEN', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_DISABLE_TERMINAL_TITLE']);
/** what its wrapper is told: which calls there are and what is kept of them, which words it passes on, which question of the program gets which answer
 *  (it says nothing of itself to a terminal that does not answer), which row is told, and how far an Esc and the next key lie apart to be two keys (30 ms
 *  were one, 80 ms two) */
const wrapperStart = () => ({
  calls: Object.fromEntries(Object.entries(CALLS).map(([name, { keep, hold = 0 }]) => [name, { hold, keep }])),
  words: [WORD, TURN], lines: [{ ...AGAIN, holds: [...AGAIN.holds] }, { ...MODE, begins: [...MODE.begins] }], answers: [{ osc: WORD, ask: '?', say: '?' }], marks: [FORM, ...PAGES].map((m) => ({ ...m })), apart: { after: '\x1b', ms: 100 },
});
/** the line of a start, as the terminal's was built → the same in this form. `spec.args` holds one `--settings` with a JSON object, or none: where a file of
 *  the person's governs, our calls would not stand, and there is no start (`file`) */
function startLine({ args, env }, { node, call }) {
  const out = [...args], i = out.indexOf('--settings'); let own = {};
  if (i >= 0) { try { own = JSON.parse(out[i + 1]); } catch { own = null; } if (!own || typeof own !== 'object' || Array.isArray(own)) return { refuse: 'file' }; }
  const text = JSON.stringify({ ...mergeLayer(own, settingsLayer({ node, call })), autoContinueAtUsageLimit: false }); if (i >= 0) out[i + 1] = text; else out.unshift('--settings', text);   // its own going on after a limit is a turn nobody typed: closed until its person decides, whatever a setting says
  return { args: out, env: { ...Object.fromEntries(Object.entries(env || {}).filter(([k]) => !LEFT_OUT.includes(k))), ...ENV }, start: wrapperStart() };
}

module.exports = { ...VOCABULARY, SINCE, tooOld, CALLS, ENV, LEFT_OUT, DOOR, HELD_BY, settingsLayer, wrapperStart, startLine };
