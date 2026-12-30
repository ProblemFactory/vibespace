'use strict';
/** THE READER OF OPENCODE 2's CONVERSATIONS IN A PROCESS OF ITS OWN (主开发 r19496): the hub has it started by its starter, once a question, so that neither the program nor the reading of a long conversation stands on its loop.
 *  argv: <opencode> <the folder it is asked in> list | read <id> | fork <id> <folder> → one line of JSON on stdout: { ok: true, result } | { ok: false, error, code }.
 *  It ends by itself, never by a word of its own: while the program stands, its handle keeps this process, so one that does not hear the end of its input is ended by it, two seconds behind the answer or the bound (round 1031)
 *  That folder is a word of this process and no part of its start: whoever starts a program in a folder stands until it is entered, and this one stands on the hub's data (round 1023) */
if (require.main !== module) throw new Error('opencode-two-child.js is a program: src/server/cli-env.js has it started');
const [command, cwd, what, ...args] = process.argv.slice(2);
const say = (o) => { process.stdout.write(JSON.stringify(o) + '\n'); };
const ask = ['list', 'read', 'fork'].includes(what) && command ? require('../opencode-two.js').reader({ command, env: process.env, cwd })[what] : null;
if (!ask) say({ ok: false, error: 'asked nothing it knows', code: 'usage' });
else ask(...args).then((result) => say({ ok: true, result }), (e) => say({ ok: false, error: String((e && e.message) || e), code: (e && e.code) || null }));
