#!/usr/bin/env node
// WHO ASKS WHETHER A CONVERSATION IS A CHAT OR A TERMINAL (row B-1c52: the third mode, Chat (interactive)). PURE: the tree's own text.
// A conversation of the third mode keeps the mode of a terminal and has a form of its own (src/server/interactive-road.js). So each place that
// asks for the mode asks one of three things, and scripts/fixtures/mode-askers.json says which:
//   window  what does its window look like, who draws it          form  how does its program run, what comes from it and goes into it
//   verb    may this be done to it: a line, a pick, a stop, a turn nobody typed
// A NEW PLACE IS RED until it says which; so is a row no place stands for any more. As a terminal is what this form gets in every one of them:
// what it gets besides stands in a branch of its own, and those are named in ②.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker({ whole: true }), J = JSON.stringify, TABLE = 'scripts/fixtures/mode-askers.json', KINDS = ['window', 'form', 'verb'];
const ASK = /[\w$.?()[\]]*\b(?:mode|[a-z]\w*Mode)\)?\s*(?:===|!==|==|!=)\s*'(?:chat|terminal)'|'(?:chat|terminal)'\s*(?:===|!==)\s*[\w$.?]+|mode:\s*'(?:chat|terminal)'/g;
const files = execFileSync('git', ['ls-files', 'src', 'server.js', 'data/bin'], { cwd: REPO, encoding: 'utf8', timeout: 20000 }).split('\n').filter((f) => f && (/\.(?:js|mjs)$/.test(f) || !f.includes('/') || f.startsWith('data/bin')));
/** the text of a file → { words: how often }; a line that is a comment asks nothing */
function askers(text) { const out = {}; for (const l of text.split('\n')) { if (/^\s*(?:\/\/|\*|\/\*)/.test(l) || !/chat'|terminal'/.test(l)) continue; for (const [w] of l.matchAll(ASK)) { const k = w.replace(/\s+/g, ' '); out[k] = (out[k] || 0) + 1; } } return out; }
/** what stands in the tree against the table → the places that say nothing of themselves, the rows nobody stands for */
function judge(found, table) {
  const unsaid = [], gone = [], count = (row) => Object.values(row || {}).reduce((a, b) => a + b, 0);
  for (const [f, rows] of Object.entries(found)) for (const [w, n] of Object.entries(rows)) if (count((table[f] || {})[w]) !== n) unsaid.push(`${f}: «${w}» stands ${n} times, the table says ${count((table[f] || {})[w])}`);
  for (const [f, rows] of Object.entries(table)) for (const w of Object.keys(rows)) if (!((found[f] || {})[w])) gone.push(`${f}: «${w}»`);
  return { unsaid, gone };
}
console.log('① every place says what it asks');
const table = JSON.parse(fs.readFileSync(path.join(REPO, TABLE), 'utf8')), found = Object.fromEntries(files.map((f) => [f, askers(fs.readFileSync(path.join(REPO, f), 'utf8'))]).filter(([, r]) => Object.keys(r).length)), v = judge(found, table);
const all = Object.values(table).flatMap((r) => Object.values(r)), sum = (k) => all.reduce((n, r) => n + (r[k] || 0), 0);
ok(!v.unsaid.length && !v.gone.length, `${KINDS.map((k) => `${sum(k)} ${k}`).join(' · ')}, in ${Object.keys(found).length} files: each stands in ${TABLE}. A new one says there which of the three it asks: window, form or verb`, [...v.unsaid, ...v.gone.map((g) => `${g} is gone`)].slice(0, 12));
ok(all.every((r) => Object.keys(r).length && Object.keys(r).every((k) => KINDS.includes(k))), 'by one of the three words, and no other');
console.log('② where this form gets something else than a terminal');
const OWN = { 'src/server/session-stdout.js': 'its terminal is guarded and carries its wrapper’s lines', 'src/server/interactive-door.js': 'keys by a frame of their own', 'src/server/boot-restore.js': 'it comes back with its form', 'src/server/window-standing.js': 'no inbox for others', 'src/agent-routes.js': 'no reminder at a turn’s end', 'src/server/conversation-deliver.js': 'messages wait for the next prompt', 'src/team-plan.js': 'it leads no team', 'src/local-index.js': 'no buffer to read', 'data/bin/vibespace': 'no attach from a shell' };
for (const [f, what] of Object.entries(OWN)) { const t = fs.readFileSync(path.join(REPO, f), 'utf8'); ok(/form === 'interactive'|isInteractive\(|\bs\.form\b/.test(t), `${f}: ${what}`); }
{ const lists = ['src/harnesses/claude.js', 'src/incident.js'].map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => l.includes('chat-wrapper') && l.includes('pty-wrapper') && !/^\s*(?:\/\/|\*)/.test(l))]);
  ok(lists.every(([, l]) => l.length === 1 && l[0].includes('interactive-wrapper')), 'where the wrappers of a window are named as a closed list, its own is one of them', lists); }
console.log('RED');
{ const f = Object.keys(found)[0], more = judge({ ...found, [f]: askers(fs.readFileSync(path.join(REPO, f), 'utf8') + "\nconst made = planted.mode === 'chat';\n") }, table), less = judge(found, { ...table, 'src/made.js': { "s.mode === 'chat'": { verb: 1 } } }); ok(more.unsaid.length === 1 && less.gone.length === 1, 'RED: a place that says nothing, and a row nobody stands for, are named', [more, less]); }
report();
