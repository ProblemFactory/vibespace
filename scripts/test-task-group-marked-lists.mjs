#!/usr/bin/env node
// test-task-group-marked-lists — WHO TAKES A CONVERSATION'S TASK GROUPS WITH THE ARCHIVED ONES IN THEM, AND WHAT IT DOES WITH THEM (row B-96a4,
// second unit, the plan's point 5; 主开发 r15955, lane bl-fleet). The store hands a caller's groups to the grant doors with a mark for every
// archived group, which only leaves out (src/grant-model.js). A place that compares, counts or cuts such a list by itself takes the mark
// for a group: «in some group» where there is none, or a cut that drops who is left out. So every such place is a row here, with what it is:
//   facts    the list goes to the one verdict as it is
//   stored   the list is written down, and read again through the store before a judgment
//   living   the place asks for the living groups (grant-model livingOf), or its list never holds an archived one
//   leavers  the place asks who can leave the conversation out (grant-model leaversOf)
//   other    the name means something else in that file
//   ① every call of the makers of such a list, by file   ② every comparison, count, walk or cut of a group list in the files that carry a
//   caller's groups to a verdict   ③ the mark's own spelling stands in src/grant-model.js alone   ④ red controls: a new caller, a new
//   use, a use that forgot to ask for the living ones, a row whose place is gone, the mark spelled in another file
// Reads text only (every tracked file of src, server.js, data/bin; comments left out). Run: node scripts/test-task-group-marked-lists.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { stripComments } from './ci.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker({ whole: true });

// ── THE TWO TABLES ───────────────────────────────────────────────────────────
// a maker's call: file → { maker: [how many, what it is, why] }
const MAKERS = {
  'server.js': {
    memberIds: [3, 'facts', 'the exit, window and connection doors read the caller\'s own groups'],
    groupIdsForGrant: [3, 'facts', 'the same three doors while the store is held unread: it throws by name'],
    grantGroupsOf: [5, 'facts', 'the groups above, for those doors and the channels; one hands the channels the reader of a list taken earlier'],
  },
  'src/agent-routes.js': {
    groupIdsFor: [2, 'facts', 'the message list\'s rows and the caller\'s own groups: who shares a group asks the model'],
    grantGroupsOf: [2, 'facts', 'the groups above: the caller\'s, and a message\'s target\'s'],
  },
  'src/server/team-facts.js': {
    groupIdsForGrant: [1, 'facts', 'a member of a team that shared a thing: its own groups, for the judge of whether it may use the thing itself'],
    grantGroupsOf: [2, 'facts', 'the groups above, for the same judge: of one that runs, and of one that does not, whose team is read from the team\'s own record'],
  },
  'src/server/team-gives.js': {
    grantGroupsOf: [1, 'living', 'a team and the groups above it, by the store\'s own ids: a thing that one of them has is the whole team\'s, so nobody hands it on'],
  },
  'src/server/roster-pass.js': {
    memberIds: [1, 'facts', 'the one reader behind the roster'],
    groupIdsFor: [1, 'facts', 'the roster\'s rows, that the channels and the messages judge by'],
    grantGroupsOf: [1, 'facts', 'the groups above, on the same rows'],
  },
  'src/server/mounts-plugins-wiring.js': {
    memberIds: [1, 'facts', 'the wiring\'s one reader'],
    groupIdsForGrant: [1, 'facts', 'the same reader while the store is held unread'],
    grantMemberIds: [7, 'facts', 'the vault, the automation keys, a stopped owner, the browser\'s cap, key and routes, «what it may use»'],
    grantGroupsOf: [11, 'facts', 'the groups above, for each of those; two hand an engine the reader of a list taken earlier'],
  },
};
// a use of a group list: file → { the expression: [how many, what it is, why] }
const USES = {
  'src/agent-routes.js': {
    'groups.find': [1, 'living', 'the living groups as the store names them: which one a command means'],
    'groups.length': [13, 'living', 'the same list: none, one, and how many; and one or more, for the commands that a start, a prompt and their lines name, and for the first sentence of both: how many it is in, not how many tell it something'],
    'groups.some': [2, 'living', 'has it been told of one of them (its marks): then its text has taught it the tools; is one of them not told yet: then whoever leads hears its place alone beside it'],
    'groups.filter': [2, 'living', 'the same list: the groups whose context is told'],
  },
  'src/automation-keys.js': {
    'groups.length': [1, 'living', 'the groups a grant\'s reach names: an ask gives living ones only'],
    't.inherited.filter': [1, 'facts', 'empty entries dropped, the marks go to the verdict'],
  },
  'src/channel-filter.js': {
    'inherited.filter': [1, 'other', 'access rows of a wider place, not groups'],
    'of inherited': [1, 'other', 'the same rows'],
  },
  'src/job-model.js': {
    'groupsSnapshot.some': [1, 'living', 'a job\'s groups are taken from the living list'],
    'caller.groups.has': [1, 'living', 'so are the asking conversation\'s'],
  },
  'src/lib/login-grant-model.js': {
    'groups.find': [1, 'other', 'the page\'s subjects, by id'],
    'groups.some': [2, 'living', 'what a list gives: by living groups; the first takes the list its caller asked for'],
    'leavers.some': [2, 'leavers', 'what a list leaves out: archived groups and the ones above count'],
  },
  'src/lib/new-session-model.js': {
    'groups.filter': [1, 'other', 'the picked groups\' members, for a count on the form'],
    'of groups': [1, 'other', 'the picked groups\' folders'],
  },
  'src/lib/vault-automation.js': {
    'groups.some': [1, 'other', 'the page\'s subjects, by id'],
    'groups.length': [1, 'other', 'the page\'s subjects: none to pick'],
    'groups.find': [1, 'other', 'the page\'s subjects, by id'],
    'of groups': [1, 'other', 'the page\'s subjects, a line each'],
  },
  'src/msg-acl.js': {
    'target.groups.filter': [1, 'facts', 'empty entries dropped, the marks go to the verdict'],
    'of facts.groupIds': [1, 'facts', 'each group\'s own visibility rows: no row stands under a mark, so an archived group opens nobody'],
  },
  'src/caller-facts.js': {
    'groupIds.length': [1, 'facts', 'a list still being read: what it does hold is asked for the groups above, for every door that judges a live conversation'],
  },
  'src/routes/browser.js': {
    'taskIds.length': [1, 'facts', 'the same, for a job that asks for a browser'],
  },
  'src/server/browser-keeper.js': {
    'leaversOf(f.taskIds).includes': [1, 'leavers', 'the Task Group that leaves a conversation out: one of its own, or one above; an archived one of its own is its own'],
  },
  'src/server/channel-api.js': {
    'ctx.inheritedGroups.length': [2, 'stored', 'an empty list is not written; a marked one is'],
  },
  'src/server/channels-access.js': {
    's.groups.slice': [1, 'facts', 'a copy of the roster\'s row, whole'],
    's.inherited.slice': [1, 'facts', 'a copy of the roster\'s row, whole'],
    'groupIds.length': [1, 'other', 'the rows of an account that name a group'],
  },
  'src/server/channels-engine.js': {
    'fold.groups.size': [1, 'other', 'folded messages of a digest'],
    'of fold.groups': [1, 'other', 'folded messages of a digest'],
    'groups.length': [10, 'other', 'the conversations of a digest'],
    'groups.splice': [1, 'other', 'the conversations of a digest'],
    'groups.reduce': [1, 'other', 'the conversations of a digest'],
  },
  'src/server/channels-outbound.js': {
    'ctx.groups.length': [2, 'stored', 'an empty list is not written; one over the bound is stored as unreadable'],
    'ctx.groups.slice': [1, 'stored', 'the bound; what is over it makes the record unreadable, never «in fewer groups»'],
    'ctx.inheritedGroups.length': [1, 'stored', 'kept for the reader of the file; the judgment walks the road again'],
    'ctx.inheritedGroups.slice': [1, 'stored', 'the same'],
    'live.groups.slice': [2, 'facts', 'a copy of the roster\'s row, whole'],
    'live.inherited.slice': [2, 'facts', 'a copy of the roster\'s row, whole'],
    'c.groups.join': [1, 'facts', 'the key of a kept answer: a mark is another answer'],
    'c.inheritedGroups.join': [1, 'facts', 'the same key'],
  },
  'src/server/conversation-ops.js': {
    'livingOf(caller.groups).includes': [2, 'living', 'a conversation starts another in, or puts one into, a group it is of'],
    'v.groupIds.filter': [1, 'other', 'the groups a start was asked for'],
    'of v.groupIds': [1, 'other', 'the same'],
    'v.groupIds.includes': [1, 'other', 'the same: which of them it was not put into (row B-34bd)'],
    'as.taskIds.filter': [1, 'other', 'the groups a start still owes, less those its window was marked out of (row B-9a0f)'],
    'groups.length': [1, 'other', 'the groups that the window begun in its place starts in: none of them is no list'],
  },
  'src/server/delivery-wake.js': {
    'groups.length': [2, 'facts', 'no group at all has no road above it; a mark alone has one'],
  },
  'src/server/end-proposals.js': {
    'groups.length': [1, 'facts', 'no group at all has no road above it; a mark alone has one'],
  },
  'src/server/groups-engine.js': {
    'gr.groups.find': [1, 'other', 'the message groups'],
    'gr.groups.filter': [2, 'other', 'the message groups a conversation goes on in under another id, and the talks with one member of a team alone'],
    'out.groups.length': [1, 'other', 'the message groups a write of the rooms\' answers changed: none, and nothing is written'],
  },
  'src/server/team-facts.js': {
    'groups.find': [1, 'living', 'which team a conversation is in: the store is asked of each whether it is a team at work'],
  },
  'src/server/mounts-plugins-wiring.js': {
    'groups.find': [4, 'living', 'the living groups as the store names them: a default profile, a browser cap'],
  },
  'src/window-reach.js': {
    'of groups': [1, 'other', 'the page\'s subjects: an archived one is no row to pick'],
  },
};
const KINDS = new Set(['facts', 'stored', 'living', 'leavers', 'other']);

// ── THE READER ───────────────────────────────────────────────────────────────
const MODEL = 'src/grant-model.js', STORE = 'src/task-groups.js';   // the mark's own file, and the store that makes the lists (test-task-group-archived-out judges both)
const MAKER = /(?<![\w$])(?:[\w$]+(?:\(\))?\.)?(memberIds|groupIdsForGrant|grantGroupsOf|groupIdsFor|grantMemberIds)\(/g;
const CARRIES = /\b(?:inheritedGroups|inheritedGroupIds|groupsUnreadable|sharesGroup|livingOf|splitGroups|leaversOf)\b|\.groupsSnapshot\b/;
const LIST = '(?:groups|groupIds|inherited|inheritedGroups|inheritedGroupIds|myGroups|drafterGroups|drafterInherited|groupsSnapshot|taskIds|gids|leavers)';
const USE = new RegExp(`((?:\\b(?:livingOf|leaversOf)\\()?(?:\\b[\\w$]+\\.)*\\b${LIST})\\b(\\)|\\s*\\|\\|\\s*\\[\\]\\))*(?:\\.map\\((?:String|str)\\))?\\.(includes|indexOf|some|every|slice|splice|length|has|size|join|filter|find|findIndex|reduce|forEach|flatMap)\\b`, 'g');
const WALK = new RegExp(`\\bof (?:\\(?(?:Array\\.isArray\\([^)]*\\) \\? )?)?((?:[\\w$]+\\.)*${LIST})\\b(?!\\()`, 'g');
const SPELLED = /#(?:out|reading)\b(?!-)/;
const count = (list) => { const m = new Map(); for (const x of list) m.set(x, (m.get(x) || 0) + 1); return m; };
const usesIn = (code) => count([
  ...[...code.matchAll(USE)].map((m) => `${m[1].replace(/^job\.owner\./, '')}${/^(?:livingOf|leaversOf)\(/.test(m[1]) ? ')' : ''}.${m[3]}`),
  ...[...code.matchAll(WALK)].map((m) => `of ${m[1]}`)]);
/** the files as they stand → what no row says, and what a row says that is not there */
function read(texts, { makers = MAKERS, uses = USES } = {}) {
  const wrong = [], met = { makers: 0, uses: 0, files: 0 };
  const against = (file, found, rows, what) => {
    for (const [k, n] of found) { const row = rows[k]; if (!row) wrong.push(`${file}: ${what} ${k} (${n}) has no row`); else if (row[0] !== n) wrong.push(`${file}: ${what} ${k} stands ${n} times, its row says ${row[0]}`); }
    for (const k of Object.keys(rows)) if (!found.has(k)) wrong.push(`${file}: the row of ${what} ${k} has no place`);
  };
  for (const file of new Set([...texts.keys(), ...Object.keys(makers), ...Object.keys(uses)])) {
    if (file === MODEL) continue;
    const code = texts.has(file) ? texts.get(file) : '';
    if (SPELLED.test(code)) wrong.push(`${file}: the mark is spelled outside ${MODEL}`);
    if (file === STORE) continue;
    const calls = count([...code.matchAll(MAKER)].map((m) => m[1]));
    against(file, calls, makers[file] || {}, 'the maker');
    const used = calls.size || CARRIES.test(code) ? usesIn(code) : new Map();
    against(file, used, uses[file] || {}, 'the use');
    for (const n of calls.values()) met.makers += n; for (const n of used.values()) met.uses += n; if (calls.size || used.size) met.files++;
  }
  return { wrong, met };
}

const SAYS = /memberIds|groupIdsFor|grantGroupsOf|grantMemberIds|#(?:out|reading)\b/, says = (t) => SAYS.test(t) || CARRIES.test(t);   // a file that says none of the words, in a comment or not, has no place
const files = trackedFiles(REPO, 'src', 'server.js', 'data/bin').filter((f) => /\.(?:js|mjs|cjs)$/.test(f) || /^data\/bin\/[\w-]+$/.test(f));
const TEXTS = new Map(files.map((f) => { let t = ''; try { t = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { /* a file git still names and the tree dropped: its rows say so */ } return [f, says(t) ? stripComments(t) : '']; }));

// ── ① ② ③ ────────────────────────────────────────────────────────────────────
const now = read(TEXTS);
const rows = [...Object.values(MAKERS), ...Object.values(USES)].flatMap((r) => Object.values(r));
ok(files.length > 500 && now.met.makers > 30 && now.met.uses > 30, `the reader finds its places: ${now.met.makers} calls of a maker and ${now.met.uses} uses in ${now.met.files} files of ${files.length}`, now.met);
ok(rows.every((r) => r.length === 3 && Number.isInteger(r[0]) && r[0] > 0 && KINDS.has(r[1]) && typeof r[2] === 'string' && r[2].length > 4), `each of the ${rows.length} rows says how many, what it is and why`);
ok(now.wrong.length === 0, '①②③ every place that takes or compares a conversation\'s Task Groups has its row, every row its place, and the mark is spelled in one file (a new place: does it judge by a grant? then the list goes to the verdict whole; else ask grant-model livingOf; then its row here)', now.wrong);

// ── ④ RED CONTROLS ───────────────────────────────────────────────────────────
const planted = (file, edit) => { const t = new Map(TEXTS); t.set(file, edit(TEXTS.get(file))); return read(t).wrong; };
const only = (wrong, ...says) => wrong.length === says.length && says.every((s, i) => wrong[i].includes(s));
const RED = [
  ['a new caller of a maker in a file that had none', 'src/server/groups-hold.js', (t) => `${t}\nconst inSome = (tasks, a) => tasks.memberIds(a);\n`, ['src/server/groups-hold.js: the maker memberIds (1) has no row']],
  ['a new count of a list in a file that carries one', 'src/caller-facts.js', (t) => `${t}\nconst none = (f) => !f.groupIds.length;\n`, ['src/caller-facts.js: the use f.groupIds.length (1) has no row']],
  ['the release\'s line: a caller\'s group compared with no word for the living ones', 'src/server/conversation-ops.js', (t) => anchored(t, '!livingOf(caller.groups).includes(args.task)', '!(caller.groups || []).includes(args.task)', 'the living ones forgotten'),
    ['the use livingOf(caller.groups).includes stands 1 times, its row says 2', 'the use caller.groups.includes (1) has no row']],
  ['the reader of a list dropped, its row left', 'src/server/roster-pass.js', (t) => anchored(t, 'tk.grantGroupsOf(groups).inherited', 'tk.lineage(groups)', 'the reader dropped'), ['src/server/roster-pass.js: the row of the maker grantGroupsOf has no place']],
  ['the mark spelled by hand in another file', 'src/server/roster-pass.js', (t) => `${t}\nconst gone = (id) => \`\${id}#out\`;\n`, ['src/server/roster-pass.js: the mark is spelled outside src/grant-model.js']],
];
for (const [what, file, edit, says] of RED) { const wrong = planted(file, edit); ok(only(wrong, ...says), `④ red control, ${what}: said by its file and its name`, wrong); }
const NOTED = '\n// a.groupIds.length and `x#out` in a comment\n', noted = planted('src/exit-proxy.js', (t) => stripComments(t + NOTED)), NOTED_READ = planted('src/exit-proxy.js', (t) => t + NOTED);   // the reader is handed every file without its comments
ok(noted.length === 0 && NOTED_READ.length === 2, '④ and the same words in a comment are no place; RED (the comments handed on): both are taken for one', { noted, NOTED_READ });

report();
