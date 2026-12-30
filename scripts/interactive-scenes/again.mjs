// THE SECOND LOT, a fourth sitting: four short scenes, asked again behind the first three, in this order. The time each takes stands at its head.
import fs from 'node:fs';
import path from 'node:path';
import { amid, asks, bash, boxOf, idle, maybe, read, results, seen, send } from '../lib/interactive-wanted.mjs';
const same = bash('touch a.txt && echo ran-a'), written = (a) => ['settings.json', 'settings.local.json'].some((f) => fs.existsSync(path.join(a.PROJ, '.claude', f)));
const talk = { model: ({ n }) => (n === 1 ? [{ text: ['The first words. ', { hold: 'more' }, 'The late words.'] }] : [{ text: `answer ${n}` }]) };

/** 1, about 15 s. A rule of ours before every entry of the program: the same command twice more, then another one */
export const alwaysRule = {
  model: ({ u }) => (/go same$/.test(u) ? [same] : /go other$/.test(u) ? [bash('touch b.txt && echo ran-b')] : null),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.HOLD); await a.ready(); const rule = [{ type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: 'touch a.txt && echo ran-a' }], behavior: 'allow', destination: 'session' }];
    for (const [x, word, given] of [['rule', 'same', rule], ['same-again', 'same', null], ['same-third', 'same', null], ['other', 'other', null]]) {
      const n = a.came('PermissionRequest').length, ends = a.came('Stop').length; if (!await send(a, `go ${word}`)) break; await maybe(a, () => a.came('PermissionRequest').length > n || a.came('Stop').length > ends, 6000); const c = a.came('PermissionRequest').length > n ? await asks(a, n) : null;
      a.verdict(`${x}: it asks`, !!c); if (c) c.reply(a.allow(given ? { updatedPermissions: given } : {})); await idle(a); await seen(a, x);
    }
    a.verdict('something is written into the settings of the folder', written(a));
  },
};

/** 2, about 20 s. Words typed while the command still RUNS (in the scene `between` it had ended: that one waited for a quiet screen, and the row of a running command counts on) */
export const betweenNow = {
  model: ({ n }) => (n === 1 ? [{ text: 'I run it.' }, bash('sleep 12 && echo ran-b')] : n === 2 ? [{ text: ['I read it. ', { hold: 'more' }, 'Done.'] }] : [{ text: `answer ${n}` }]),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.allow()); await a.ready(); await send(a, 'go'); await maybe(a, () => a.came('PreToolUse').length); await a.pause(2500); const runs = a.came('PostToolUse').length === 0; await a.type('words in between'); await a.pause(400); a.key('queue'); await amid(a, 'waiting', 700, () => a.came('UserPromptSubmit').length > 1 && a.has(/^Queued/) && !a.has(/ hook \)$/));
    a.verdict('the command still runs', runs && a.came('PostToolUse').length === 0); a.verdict('it waits', a.has(/^Queued/)); await maybe(a, () => a.asked().length > 1, 20000); await amid(a, 'taken', 700);
    const all = a.asked().at(-1).body.messages, mine = all.flatMap((m) => (m.role === 'user' ? (Array.isArray(m.content) ? m.content.filter((c) => c.type === 'text').map((c) => c.text) : [String(m.content)]) : []));
    a.verdict('the next step carries it', a.asked().length === 2 && mine.some((t) => t.includes('words in between'))); a.verdict('beside the result of the command', /ran-b/.test(results(a))); a.verdict('letter for letter, with no words of the program round it', mine.includes('words in between')); a.verdict('it waits no more', !a.has(/^Queued/));
    a.release('more'); await idle(a); await a.pause(700); await seen(a, 'end'); a.verdict('it made no turn of its own', a.asked().length === 2);
  },
};

/** 3, about 80 s. A command in the background that ends while nobody types, then a quiet minute: does the program begin a turn by itself, and is that told? */
export const quiet = {
  model: ({ n }) => (n === 1 ? [{ tool: 'Bash', input: { command: 'sleep 4 && echo ran-behind', description: 'In the background', run_in_background: true } }] : [{ text: `answer ${n}` }]),
  async drive(a) {
    a.onCall('PermissionRequest', () => a.allow()); await a.ready(); await send(a, 'go'); await maybe(a, () => a.came('Stop').length); await idle(a); await a.pause(500); await seen(a, 'turn-over'); const n = a.asked().length, prompts = a.came('UserPromptSubmit').length, stops = a.came('Stop').length;
    await a.pause(60000); await seen(a, 'a-minute-later'); a.verdict('the end of the command stands on the screen', a.has(/completed|exit code 0/)); a.verdict('the model was asked by itself', a.asked().length > n); a.verdict('a call UserPromptSubmit told of it', a.came('UserPromptSubmit').length > prompts); a.verdict('a call Stop told of its end', a.came('Stop').length > stops);
    await send(a, 'and now'); await idle(a); await seen(a, 'next'); a.verdict('the model reads what the command had said', JSON.stringify(a.asked().at(-1).body.messages).includes('ran-behind'));
  },
};

/** 4, about 15 s. A text that ends in a backslash, sent into a running turn: by the key that queues; where that does not take it, by the one that sends now */
export const backslash = {
  ...talk,
  async drive(a) {
    await a.ready(); await send(a, 'go'); await maybe(a, () => a.has(/The first words/)); await a.type('it ends in \\'); await a.pause(400); a.key('queue'); await amid(a, 'queued', 700); a.verdict('the key that queues takes it', a.came('UserPromptSubmit').length === 2 && a.has(/^Queued/)); a.verdict('the box is empty', boxOf(a) === '');
    if (a.came('UserPromptSubmit').length < 2) { a.key('send now'); await amid(a, 'sent-now', 900); a.verdict('the key that sends now takes it', a.came('UserPromptSubmit').length === 2); a.verdict('the running turn was cut off', a.came('Interrupt').length > 0); }
    a.release('more'); await maybe(a, () => a.asked().length > 1); await idle(a); await a.pause(500); await seen(a, 'end'); a.verdict('the model reads it with its backslash', read(a, 'it ends in \\\\', true));
  },
};
