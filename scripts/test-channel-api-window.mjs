#!/usr/bin/env node
// test-channel-api-window — «ALLOW <CLASS> FOR 1 HOUR» (主开发 r5730 / r5731, the owner's yes r5735; lane bl-proposals): the hour as a
// WINDOW on a conversation's own channel-api entry in the one grant model (src/grant-model.js) and its ONE door (PURE
// src/channel-api-window.js).
//   ① THE MODEL's shape: a window is {kind, cls, until, at?, by?}, its END REQUIRED, at most one a class, only an upload's or a
//      large body's (the classes that never offer «Always»), on a conversation's own entry only; the row through the one validator
//   ② THE DOOR: open = the press + one hour, one a class (a second press replaces it), the ended ones dropped; a write, a delete,
//      a sensitive path, a group's entry: refused by name; the writer's law — no end, or past one hour: refused
//   ③ THE READER: a window admits only within its hour — an ended one, one with no end, one longer than an hour (not the door's),
//      another class's: nothing; the revoke takes it away
//   ④ RED CONTROLS (patched copies): the model's end check cut, the door's hour check cut, the reader's end check cut, the
//      conversation-only rule cut — each turns its leg red
import { anchored } from './scratch.mjs';   // §113: the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GM = require(path.join(ROOT, 'src/grant-model.js'));
const D = require(path.join(ROOT, 'src/channel-api-window.js'));
const G = require(path.join(ROOT, 'src/channel-api-group.js'));
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (typeof name !== 'string' || !name) throw new TypeError('ok(condition, name): the name is a string — a swapped call'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}`); if (info !== undefined) console.log('    ', JSON.stringify(info).slice(0, 600)); } };

const NOW = Date.UTC(2026, 10, 28, 9, 42), H = 3600e3;
const conv = (o = {}) => ({ kind: 'conversation', key: 'conv-1', tier: 'read', ...o });
const win = (o = {}) => ({ kind: 'window', cls: 'upload', until: NOW + H, at: NOW, ...o });

console.log('① the model\'s shape');
{
  ok(JSON.stringify(GM.API_WINDOW_CLASSES) === JSON.stringify(G.HOUR), '① the window\'s classes are the card\'s hour classes (an upload, a large body)', { model: GM.API_WINDOW_CLASSES, card: G.HOUR });
  const n = GM.normEntry(conv({ windows: [win(), win({ cls: 'large-body' })] }), 'channel-api');
  ok(!!(n && n.windows && n.windows.length === 2 && n.windows[0].until === NOW + H), '① a conversation\'s entry carries its windows, one a class', n);
  const bad = { noEnd: conv({ windows: [win({ until: undefined })] }), write: conv({ windows: [win({ cls: 'write' })] }), del: conv({ windows: [win({ cls: 'delete' })] }),
    twice: conv({ windows: [win(), win()] }), extra: conv({ windows: [win({ dest: 'folder' })] }), group: { kind: 'group', id: 'g1', tier: 'read', windows: [win()] }, everyone: { kind: 'everyone', tier: 'read', windows: [win()] } };
  const passed = Object.entries(bad).filter(([, e]) => GM.normEntry(e, 'channel-api') !== null).map(([k]) => k);
  ok(passed.length === 0, '① refused: a window with no end, of a write or a delete, two of one class, any other field (a destination), on a group\'s or everyone\'s entry', passed);
  const r = GM.validateWrite('channel-api', 'docs-1', { to: [conv({ windows: [win()] })] });
  ok(!!(r.ok && JSON.stringify(r).includes('"windows"')), '① the row through the one validator keeps the window (the one store writes what the model says)', r);
  ok(GM.validateWrite('channel-api', 'docs-1', { to: [conv({ windows: [win({ until: undefined })] })] }).ok === false, '① …and a row whose window has no end is refused at the write');
}

console.log('② the door');
{
  const o = D.open(conv(), 'upload', { now: NOW, by: 'user' });
  ok(!!(o.ok && o.window.until === NOW + D.WINDOW_MS && o.window.at === NOW && D.WINDOW_MS === H && o.entry.windows.length === 1), '② open: the press + one hour', o);
  const again = D.open(o.entry, 'upload', { now: NOW + 600e3 });
  ok(!!(again.ok && again.entry.windows.length === 1 && again.entry.windows[0].until === NOW + 600e3 + H), '② a second press of the same class replaces its window (one a class)', again.entry);
  const ended = D.open(conv({ windows: [win({ cls: 'large-body', until: NOW - 1 })] }), 'upload', { now: NOW });
  ok(!!(ended.ok && ended.entry.windows.length === 1 && ended.entry.windows[0].cls === 'upload'), '② the ended windows are dropped at the write', ended.entry);
  const refusals = { write: D.open(conv(), 'write', { now: NOW }).code, delete: D.open(conv(), 'delete', { now: NOW }).code, path: D.open(conv(), 'path', { now: NOW }).code,
    group: D.open({ kind: 'group', id: 'g1', tier: 'read' }, 'upload', { now: NOW }).code };
  ok(refusals.write === 'window_class_not_allowed' && refusals.delete === 'window_class_not_allowed' && refusals.path === 'window_class_not_allowed' && refusals.group === 'window_not_conversation',
    '② refused by name: a write, a delete, a sensitive path (no hour for them); a group\'s entry', refusals);
  ok(D.check(win({ until: undefined }), NOW) === 'window_end_required' && D.check(win({ until: NOW }), NOW) === 'window_end_required' && D.check(win({ until: NOW + H + 1 }), NOW) === 'window_too_long' && D.check(win(), NOW) === null,
    '② the writer\'s law: no end, or an end now or past — window_end_required; past one hour — window_too_long');
}

console.log('③ the reader');
{
  const e = D.open(conv(), 'upload', { now: NOW }).entry;
  ok(!!D.live(e, 'upload', NOW + 59 * 60e3) && D.live(e, 'upload', NOW + H) === null && D.live(e, 'upload', NOW + H + 1) === null, '③ a window admits only within its hour — at its end, nothing');
  ok(D.live(e, 'large-body', NOW + 60e3) === null && D.live(conv({ windows: [win({ until: NOW + 5 * H })] }), 'upload', NOW) === null && D.live(conv(), 'upload', NOW) === null,
    '③ another class\'s window, one longer than an hour (never the door\'s), none: nothing is admitted');
  ok(D.live(D.close(e, 'upload'), 'upload', NOW + 60e3) === null && !('windows' in D.close(e, 'upload')), '③ the revoke takes it away, at once');
  ok(!('windows' in D.pruned(e, NOW + H)), '③ pruned at its end');
}

console.log('⑤ r5809: a window\'s START is required and it is never longer than an hour from it; the end the person was SHOWN');
{
  const noAt = GM.normEntry(conv({ windows: [win({ at: undefined })] }), 'channel-api'), long = GM.normEntry(conv({ windows: [win({ at: NOW, until: NOW + 2 * H })] }), 'channel-api');
  ok(noAt === null && long === null, '⑤ the model refuses a window with no start, or longer than an hour from it — whoever wrote it');
  ok(D.live(conv({ windows: [win({ at: NOW - 30 * 60e3, until: NOW + 2 * H })] }), 'upload', NOW) === null && D.check(win({ at: undefined }), NOW) === 'window_start_required',
    '⑤ the reader admits nothing for a window longer than an hour from its own start; the writer\'s law names a missing start');
  const early = D.open(conv(), 'upload', { now: NOW, shown: NOW + 20 * 60e3 }), late = D.open(conv(), 'upload', { now: NOW, shown: NOW + 5 * H }), past = D.open(conv(), 'upload', { now: NOW, shown: NOW - 1 });
  ok(!!(early.ok && early.window.until === NOW + 20 * 60e3 && late.ok && late.window.until === NOW + H && !past.ok && past.code === 'window_end_required'),
    '⑤ the window ends at the earlier of the end the card SHOWED and one hour from the press; an end already past opens nothing, said', { early: early.window, late: late.window, past: past.code });
}

console.log('④ red controls (patched copies)');
{
  const GMSRC = fs.readFileSync(path.join(ROOT, 'src/grant-model.js'), 'utf8'), DSRC = fs.readFileSync(path.join(ROOT, 'src/channel-api-window.js'), 'utf8'), M = mutantCopies('channel-api-window', ROOT);
  const NoEnd = M.load('src/grant-model.js', anchored(GMSRC, "    if (w.until == null || !(until > 0) || until > 8.64e15) return null;   // its END is required: a window with none is never written\n", '    if (w.until != null && !(until > 0)) return null;\n', 'the model\'s end check cut'), 'no-end');
  ok(!!NoEnd.normEntry(conv({ windows: [win({ until: undefined })] }), 'channel-api'), 'RED ① the model\'s end check cut: a window with NO END is kept');
  const NoHour = M.load('src/channel-api-window.js', anchored(DSRC, "  if (until > now + WINDOW_MS || until - at > WINDOW_MS) return 'window_too_long';\n", '', 'the door\'s hour check cut'), 'no-hour');
  ok(NoHour.check(win({ until: NOW + 5 * H }), NOW) === null, 'RED ② the door\'s hour check cut: a five-hour window may be written');
  const NoLiveEnd = M.load('src/channel-api-window.js', anchored(DSRC, 'if (w && w.cls === cls && w.until != null && w.at != null && u > now && a <= now && u - a <= WINDOW_MS && u <= now + WINDOW_MS) return w;', 'if (w && w.cls === cls) return w;', 'the reader\'s end check cut'), 'no-live-end');
  ok(!!NoLiveEnd.live(conv({ windows: [win({ until: NOW - 1 })] }), 'upload', NOW), 'RED ③ the reader\'s end check cut: an ENDED window admits');
  const AnyEntry = M.load('src/grant-model.js', anchored(GMSRC, "if (allowed === 'apiwindows') { if (b.kind !== 'conversation') return null; ", "if (allowed === 'apiwindows') { ", 'the conversation-only rule cut'), 'any-entry');
  ok(!!AnyEntry.normEntry({ kind: 'group', id: 'g1', tier: 'read', windows: [win()] }, 'channel-api'), 'RED ① the conversation-only rule cut: a GROUP\'s entry carries an hour');
}

console.log(fail ? `FAILED: ${fail} of ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
