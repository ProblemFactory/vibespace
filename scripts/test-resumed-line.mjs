#!/usr/bin/env node
// THE LINE OF A CONVERSATION THAT A DELIVERY STARTED AGAIN (row B-ae0a, 主开发 r18732; the owner's report: it could not be closed, and it said nothing more) — in-process: the real module of the hub
// (src/server/delivery-wake-line.js) and the real module of the page (src/lib/resumed-line.js), two pages of one conversation over a hub of this suite's own. The page is a stand-in of elements.
//   §1 EVERY NAME: each job and each message group once, by its id, with whoever rode along; the line cuts them at three and counts the rest
//   §2 WHAT TAKES IT AWAY, on every page: the ✕ on one of them, the person's next message; no message of anybody else; a line of something that still waits stays until that is handed over
//   §3 THE SHEET: why, when, who allowed it, every name a press that opens its job or its group; one that was cleared, or is gone, opens nothing; a cleared name leaves the line as well
//   §4 THE DOORS: a person's page alone; an older line takes no newer one away; a hub that does not answer gives the line back, and says so
//   §5 WHERE A NAME LEADS: the panel's own lines (src/lib/jobs-panel.js) show the job that was asked for, in a folded group, in the archive, and leave the folds a person saved as they are
// THE REDS: the release's own way to draw it (2.369.463, word for word), and each cure taken out of a copy by a string-exact edit.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { releaseLine } from './lib/resumed-line-release.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = (x) => JSON.stringify(x);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), turns = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
scratchDir('resumed-line'); const M = mutantCopies('resumed-line', REPO), HUB = 'src/server/delivery-wake-line.js', PAGE = 'src/lib/resumed-line.js';
const LINE = require(path.join(REPO, HUB)), D = require(path.join(REPO, 'src/delivery-wake.js')), { CLEARED_TEXT } = require(path.join(REPO, 'src/record-clear.js')), T0 = Date.UTC(2026, 0, 2, 9, 4);
const hubRed = (what, from, to) => M.load(HUB, anchored(read(HUB), from, to, what), what.replace(/\W+/g, '-').slice(0, 40));

// ── the page: elements, a shell, a net; `made` = the module with these in the place of the page's own ──
class El {
  constructor(tag) { Object.assign(this, { tag, children: [], up: null, dataset: {}, said: {}, title: '', innerHTML: '', _text: '', _hidden: false, isConnected: true }); }
  get hidden() { return this._hidden; } set hidden(v) { this._hidden = v; }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); } set textContent(v) { this.children = []; this._text = String(v); }
  append(...els) { for (const e of els) { e.up = this; this.children.push(e); } } replaceChildren(...els) { this._text = ''; this.children = []; this.append(...els); }
  contains(x) { for (let e = x; e; e = e.up) if (e === this) return true; return false; }
  setAttribute(k, v) { this.said[k] = v; } all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  /** a press, as a browser gives it to a button alone: `detail` 0 = from the keyboard */
  press(detail = 1) { if (this.tag !== 'button' || typeof this.onclick !== 'function') return false; this.onclick({ detail, stopPropagation() { } }); return true; }
}
globalThis.document = { visibilityState: 'visible', createElement: (tag) => new El(tag), addEventListener() { }, removeEventListener() { }, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, documentElement: new El('html'), body: new El('body'), activeElement: null };
globalThis.window = globalThis.window || globalThis; globalThis.addEventListener = () => { }; globalThis.removeEventListener = () => { };   // (the page's modules listen to the window as they load)
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const worlds = new Map(), idIn = (url) => decodeURIComponent(/^\/api\/sessions\/([^/]+)\//.exec(url)[1]);
globalThis.NET = { toasts: [], shells: [], ask: (url, o) => worlds.get(idIn(url)).net(url, o) };
globalThis.NET.shell = (o) => { const s = { title: o.title, kind: o.kind, body: new El('div'), overlay: new El('div'), closed: false, close() { s.closed = true; s.overlay.isConnected = false; } }; globalThis.NET.shells.push(s); return s; };
const made = async (what, ...edits) => { let s = read(PAGE); for (const [a, b] of [["import { fetchJson, showToast, createModalShell } from './utils.js';", 'const fetchJson = (...x) => globalThis.NET.ask(...x), showToast = (t) => { globalThis.NET.toasts.push(t); }, createModalShell = (o) => globalThis.NET.shell(o);'], ...edits]) s = anchored(s, a, b, what); return import(pathToFileURL(M.write(PAGE, s, what.replace(/\W+/g, '-').slice(0, 40))).href); };
const REAL = await made('as it is'), red = (what, from, to) => made(what, [from, to]);

/** THE RELEASE's own way to draw it (scripts/lib/resumed-line-release.mjs) in the place of the page's */
const RELEASE = { createResumedLine: () => { const el = new El('div'); el.hidden = true; return { el, set(line) { releaseLine(el, line); } }; } };

/** a hub with one conversation, its jobs and groups, and `n` pages of it. `T` = the hub's module, `P` = the page's */
function world({ T = LINE, P = REAL, n = 2 } = {}) {
  const sid = `w-${worlds.size + 1}`, w = { sid,  t: T0 + 60000, stash: null, sent: 0, down: false, went: [], keys: 0, jobs: new Map(), archived: new Map(), groups: new Map(), unread: null };
  const s = w.s = {}, sessions = new Map([[sid, s]]), routes = new Map();
  const jm = { jobs: w.jobs, heldReason: () => w.unread, archiveHeld: () => false, archiveRead: async () => { w.readArchive = (w.readArchive || 0) + 1; }, archivedById: (id) => (w.readArchive ? w.archived.get(id) || null : null), labelOf: (j) => j.name };
  const publish = () => { w.sent++; const fact = w.hub.factOf(s); for (const p of w.pages) p.set(fact ? JSON.parse(J(fact)) : null); };
  w.hub = T.create({ activeSessions: sessions, stashOf: () => w.stash, getJobs: () => jm, getGroups: () => ({ get: (id) => w.groups.get(id) || null }), broadcastSessions: publish, now: () => w.t });
  w.hub.register({ get: (p, f) => routes.set(`GET ${p}`, f), post: (p, f) => routes.set(`POST ${p}`, f) });
  w.call = async (method, url, { headers = { 'sec-fetch-site': 'same-origin' }, body = {} } = {}) => { const m = /^\/api\/sessions\/([^/]+)(\/.*)$/.exec(url); let code = 200, out = null; const res = { status(c) { code = c; return res; }, json(o) { out = JSON.parse(J(o)); return res; } }; await routes.get(`${method} /api/sessions/:id${m[2]}`)({ params: { id: decodeURIComponent(m[1]) }, body, headers }, res); return { code, out }; };
  w.net = async (url, o = {}) => { await new Promise((r) => setImmediate(r)); if (w.down) return null; return (await w.call(o.method || 'GET', url, { body: o.body ? JSON.parse(o.body) : {} })).out; };
  const app = { openJobs: (o) => w.went.push(['job', o.focusJobId]), openChannel: (a, id) => w.went.push([a, id]) };
  w.pages = Array.from({ length: n }, () => P.createResumedLine({ sessionId: sid, app: () => app, keys: () => { w.keys++; } })); w.publish = publish; worlds.set(sid, w);
  /** a delivery started it: as src/server/delivery-wake.js saysLine sets it */
  w.loads = () => { w.pages.push(P.createResumedLine({ sessionId: sid })); publish(); };   // a page of it that is loaded later
  w.starts = (entry, { at = T0, refused = null, rule = 'restart', allowed = null } = {}) => { const items = T.itemsOf(entry), names = items.map((x) => x.name), l = refused ? D.resumedRefusedLine(names, at, { code: refused }) : D.resumedLine(names, at, { by: allowed }); s._resumedBy = T.next(s._resumedBy, { ...l, params: { ...l.params, what: D.shownNames(names, items.length) || l.params.what }, rule, jobs: [], allowed, items }); publish(); };
  w.shown = () => w.pages.map((p) => (p.el.hidden ? '' : p.el.textContent)); w.stands = () => w.shown().map((x) => (x ? 1 : 0)).join('');
  return w;
}
const job = (id, name) => ({ jobId: id, jobName: name }), group = (gid, fromName) => ({ gid, ...(fromName ? { fromName } : {}) }), FOUR = { metas: [job('jb-1', 'nightly report'), job('jb-2', 'build'), job('jb-3', 'backup'), job('jb-4', 'index')] };

console.log('§1 EVERY NAME');
{
  const rode = { ...FOUR, metas: [...FOUR.metas, job('jb-1', 'nightly report')], riders: [{ metas: [group('g-1')], fromName: 'Ada · Harbour' }, { metas: [job('jb-2', 'build')] }] };
  const its = LINE.itemsOf(rode), three = { metas: [group('g-1', 'Ada · Harbour'), job('jb-1', 'build'), group('g-2', 'Ben · Pier'), group('g-1', 'Cora · Harbour'), group('g-1', 'Ada · Harbour'), job('jb-9', 'build')], fromName: 'Cora · Harbour' };
  ok(J(its.map((x) => [x.kind, x.id, x.name])) === J([['job', 'jb-1', 'nightly report'], ['job', 'jb-2', 'build'], ['job', 'jb-3', 'backup'], ['job', 'jb-4', 'index'], ['group', 'g-1', 'Ada · Harbour']]), 'four jobs, one of them twice, and a message that rode along: each once, by its id', its);
  const all = LINE.itemsOf(three); ok(J(all.map((x) => [x.id, x.name])) === J([['g-1', 'Ada · Harbour'], ['jb-1', 'build'], ['g-2', 'Ben · Pier'], ['g-1', 'Cora · Harbour'], ['jb-9', 'build']]) && D.shownNames(all.map((x) => x.name), all.length) === 'Ada · Harbour, build, Ben · Pier +2', 'three agents wrote in two groups, and two jobs have one name: whoever wrote stands with the group it was in, and the line counts what the sheet lists', all);
  const older = LINE.itemsOf({ metas: [group('g-1'), group('g-2')], fromName: 'Cora · Harbour' }), sole = LINE.itemsOf({ metas: [group('g-1'), job('jb-1', 'build')], fromName: 'Ada · Harbour' });
  ok(J(older.map((x) => x.name)) === '["",""]' && sole[0].name === 'Ada · Harbour', 'a wake kept from before each message had its sender: that name is given to a group only where it can be of no other', { older, sole });
  const refused = D.resumedRefusedLine(FOUR.metas.map((m) => m.jobName), T0, { code: 'spend' });
  ok(D.resumedLine(FOUR.metas.map((m) => m.jobName), T0).params.what === 'nightly report, build, backup +1' && refused.params.what === 'nightly report, build, backup +1', 'the line names three and counts the rest, also where the hand-over was refused (it counted none there)', refused);
  const alone = hubRed('nobody rides', '[entry, ...(Array.isArray(entry.riders) ? entry.riders : [])]', '[entry]'); ok(alone.itemsOf(rode).length === 4, 'RED (the wake\'s own alone): the message that rode along is named nowhere');
}

console.log('§2 WHAT TAKES IT AWAY');
{
  const w = world(); w.starts(FOUR); const said = w.shown();
  ok(said[0] === said[1] && /^Resumed .+ to deliver: nightly report, build, backup \+1$/.test(said[0]), 'a delivery started it again: both pages say so', said);
  const nodes = w.pages[0].el.children.slice(); w.publish(); ok(w.pages[0].el.children.every((c, i) => c === nodes[i]) && nodes.length === 2, 'the same fact again rebuilds nothing under the pointer');
  const x = w.pages[0].el.children[1], named = [x.title, x.said['aria-label'], w.pages[0].el.children[0].said['aria-haspopup']];
  x.press(); const soon = w.stands(); await turns(); const both = w.stands(); w.loads();
  ok(J(named) === '["Dismiss","Dismiss","dialog"]' && soon === '01' && both === '00' && w.stands() === '000' && w.keys === 0, 'its ✕ on one page: gone there at the press, on the other by the hub\'s word, and a page that is loaded later has none', { named, soon, both, later: w.stands() });
  ok(w.s._resumedBy.params.what === 'nightly report, build, backup +1' && w.s._resumedBy.seen.how === 'press' && w.pages[0].el.children.length === 0, 'the fact itself stands, with a mark beside it: whoever else reads it loses nothing; the hidden line holds nothing', w.s._resumedBy);
  const k = world(); k.starts(FOUR); let kept = false; k.pages[1].el.children[1].onmousedown({ preventDefault() { kept = true; } }); document.activeElement = k.pages[1].el.children[1]; k.pages[1].el.children[1].press(0); await turns(); ok(k.stands() === '00' && k.keys === 1 && kept, 'the same from the keyboard, and the box has the keys then; a press of the mouse leaves the caret where it was', { stands: k.stands(), keys: k.keys, kept });
  const h = world(); h.starts(FOUR); document.activeElement = h.pages[1].el.children[0]; h.pages[0].el.children[1].press(); await turns(); ok(h.keys === 1, 'whoever stood on it on the other page goes on in the box there', h.keys);
  const lost = world({ P: await red('the keys go nowhere', 'if (had) keys();', '') }); lost.starts(FOUR); document.activeElement = lost.pages[1].el.children[1]; lost.pages[1].el.children[1].press(0); await turns(); ok(lost.stands() === '00' && lost.keys === 0, 'RED (the line goes, and that is all): the keys are nowhere', lost.keys); document.activeElement = document.body;
  const old = world({ P: RELEASE }); old.starts(FOUR); const presses = old.pages[0].el.all().concat(old.pages[0].el).map((e) => e.press());
  ok(old.stands() === '11' && !presses.includes(true), 'RED (the release\'s own way to draw it, word for word): no press on it does anything', old.shown());
  const alone = world({ T: hubRed('that page alone', "if (!line.seen || line.seen.how === 'handed') { mark(line, 'press'); broadcastSessions(); }", '') }); alone.starts(FOUR); alone.pages[0].el.children[1].press(); await turns(); alone.loads();
  ok(alone.stands() === '011', 'RED (the hub notes nothing): it stands on the other page, and on every page that is loaded later', alone.shown());

  const m = world(); m.starts(FOUR); m.hub.spoke('w-0'); const other = m.stands(); m.hub.spoke(m.sid); ok(other === '11' && m.stands() === '00' && m.s._resumedBy.seen.how === 'message', 'the person\'s next message in it takes it away on every page; one in another conversation does not', { other, after: m.stands() });
  m.starts(FOUR, { at: T0 + 5000 }); ok(m.stands() === '00', 'the same session says no second line', m.shown());
  const mute = world({ T: hubRed('a message is no sight', "mark(line, 'message'); broadcastSessions();", '') }); mute.starts(FOUR); mute.hub.spoke(mute.sid); ok(mute.stands() === '11', 'RED (a message says nothing of it): nine hours later it stands there still', mute.shown());

  // something still waits: its agent never opened its inbox
  const waits = async (T) => {
    const v = world({ T }), r = []; v.stash = { count: 1, oldestAt: T0 - 1000 }; v.starts(FOUR, { refused: 'inbox_not_open' }); r.push(v.stands()); v.hub.spoke(v.sid); v.publish(); r.push(v.stands());
    v.stash = { count: 0, kept: 1 }; v.publish(); r.push(v.stands()); v.stash = { count: 2, oldestAt: T0 + 9000 }; v.publish(); r.push(v.stands(), (v.s._resumedBy.seen || {}).how || null); return r;
  };
  const wt = await waits(LINE), took = await waits(hubRed('a message takes any', 'if (line.seen || (line.refused && line.waits)) return;', '')), never = await waits(hubRed('nobody looks whether it waits', "else if (line.waits) { line.waits = false; mark(line, 'handed'); }", ''));
  ok(J(wt) === '["11","11","11","00","handed"]', 'what it was started for still waits: the person\'s message leaves the line, and so does a notice that nobody can place now; once that is handed over it goes by itself, whatever came since', wt);
  ok(took[1] === '00', 'RED (a message takes any line): gone, while the message still waits', took); ok(never[3] === '11', 'RED (nobody looks): «the message waits», of one that was handed over', never);
  const back = async (T) => { const v = world({ T }), r = []; v.stash = { count: 1, oldestAt: T0 - 1000, kept: 2 }; v.starts(FOUR, { refused: 'handover_failed' }); v.stash = { count: 0, kept: 2 }; v.publish(); r.push(v.stands()); v.t += 60000; v.stash = { count: 1, oldestAt: T0 - 1000, kept: 2 }; v.publish(); r.push(v.stands()); v.stash = null; v.publish(); r.push(v.stands()); v.t += 11 * 60000; v.stash = { count: 1, oldestAt: T0 - 1000 }; v.publish(); r.push(v.stands()); return r; };
  const bk = await back(LINE), bkRed = await back(hubRed('gone is gone', "const back = !!line.seen && line.seen.how === 'handed' && now() - line.seen.at < BACK_MS;", 'const back = false;'));
  ok(J(bk) === '["00","11","00","00"]', 'two older notices that nobody can place do not hold it; its words come back a minute later (a frame that was handed back): the line is back with them, till they went; ten minutes after that it is over', bk); ok(bkRed[1] === '00', 'RED (gone is gone): the message waits, and nothing says so', bkRed);
  const unread = async (T, press) => { const v = world({ T }), r = []; v.stash = { count: 1, oldestAt: T0 - 1000 }; v.starts(FOUR, { refused: 'handover_failed' }); v.stash = null; v.publish(); r.push(v.stands()); if (press) v.hub.press(v.sid, T0); v.stash = press ? { count: 1, oldestAt: T0 - 1000 } : { count: 0, kept: 3, stashUnread: 'made up' }; v.publish(); r.push(v.stands()); return J(r); };
  const ur = [await unread(LINE), await unread(hubRed('whatever is not read', '(!back && (', '((')), await unread(LINE, true), await unread(hubRed('a press on what has gone', " || line.seen.how === 'handed'", ''), true)];
  ok(ur[0] === '["00","00"]' && ur[2] === '["00","00"]', 'one that went does not come back for what nobody can read, nor after a person pressed its ✕ on a page that had not heard yet that it went', ur); ok(ur[1] === '["00","11"]' && ur[3] === '["00","11"]', 'RED (whatever is not read, and a press that is not noted): it is back', ur);
  const ag = world(); ag.stash = { count: 1, oldestAt: T0 - 1000 }; ag.starts(FOUR, { refused: 'stamp-not-landed' }); ag.pages[0].el.children[1].press(); await turns(); ag.stash = null; ag.starts(FOUR, { at: T0 + 30000 }); const closed = ag.stands(), lands = (T) => { const v = world({ T }); v.stash = { count: 1, oldestAt: T0 - 1000 }; v.starts(FOUR, { refused: 'stamp-not-landed' }); v.stash = null; v.publish(); const gone = v.stands(); v.starts(FOUR, { at: T0 + 30000 }); return [gone, v.stands()].join(); }, un = [lands(LINE), lands(hubRed('gone by itself is seen', "was.seen.how !== 'handed' && ", ''))];
  ok(closed === '00' && un[0] === '00,11', 'the hub offers a refused hand-over again by itself, and it lands: a line that was closed meanwhile does not come back; one that went by itself, seen by nobody, says now that it was delivered', { closed, un }); ok(un[1] === '00,00', 'RED (gone by itself counts as seen): that start is said nowhere', un);
  const c = world(); c.stash = { count: 1, oldestAt: T0 - 1000 }; c.starts(FOUR, { refused: 'spend' }); c.pages[1].el.children[1].press(); await turns(); ok(c.stands() === '00', 'and the ✕ is on such a line too', c.shown());
  const none = world(); none.starts(FOUR, { refused: 'handover_failed' }); none.hub.spoke(none.sid); ok(none.stands() === '00', 'a refused one of which nothing waits: the person\'s message takes it, as any', none.shown());

  // whose message it is: the doors that say so are the box of a person's page, and «Send again» on a message there (src/ws-handler.js)
  const WS = read('src/ws-handler.js'), of = (name, end) => { const at = WS.indexOf(`case '${name}'`); return WS.slice(at, WS.indexOf(`case '${end}'`, at)); }, files = (dir) => fs.readdirSync(path.join(REPO, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : [])), says = ['server.js', ...files('src')].filter((f) => read(f).includes('.current()?.spoke('));
  ok(J(says) === '["src/ws-handler.js"]' && WS.split('.spoke(').length === 3 && of('chat-input', 'draft-pictures-remove').includes("if (r.ok && ws._personPage === true) require('./server/delivery-wake-line.js').current()?.spoke(data.sessionId);") && of('undelivered-dismiss', 'end-left-behind').includes("if (r.ok && by && data.type === 'undelivered-resend') require('./server/delivery-wake-line.js').current()?.spoke(data.sessionId);"), 'only a message that went, from a person\'s page and from that window: an agent, a job, a schedule and a reply from For you come by other doors, none of which says so', says);
}

console.log('§3 THE SHEET');
{
  const shells = globalThis.NET.shells, toasts = globalThis.NET.toasts, rowsOf = (sh) => sh.body.all().filter((e) => e.dataset.of), lines = (sh) => sh.body.children.filter((e) => e.tag === 'p').map((e) => e.textContent);
  const opens = async (w, i = 0) => { shells.length = 0; w.pages[i].el.children[0].press(); await turns(); return shells[0]; };
  const w = world(); for (const m of FOUR.metas) w.jobs.set(m.jobId, { id: m.jobId, name: m.jobName }); w.groups.set('g-2', { id: 'g-2', name: 'Pier' }); w.starts({ metas: [...FOUR.metas, group('g-2')] });
  const sh = await opens(w), rows = rowsOf(sh);
  ok(sh.title === 'Why this conversation was resumed' && J(lines(sh).slice(0, 1)) === J(['VibeSpace had restarted, and background work and another agent had news for this conversation.']) && /^Resumed: .+/.test(lines(sh)[1]) && lines(sh)[2] === 'It was resumed to deliver:', 'a press on the line opens a sheet: why it was started again, when, and what for', lines(sh));
  ok(J(rows.map((r) => [r.dataset.of, r.children[1].textContent, r.tag])) === J([...FOUR.metas.map((m) => [`job:${m.jobId}`, m.jobName, 'button']), ['group:g-2', 'Pier', 'button']]), 'EVERY name, one a line: the fourth job, and a message group whose sender is not known by its own name', rows.map((r) => r.textContent));
  rows[3].press(); const s2 = await opens(w, 1); rowsOf(s2)[4].press(); ok(J(w.went) === '[["job","jb-4"],["groups","g-2"]]' && sh.closed && s2.closed && w.stands() === '11', 'a name is a press that opens its job in Background Work, or its message group; the sheet closes, and the line is still there', { went: w.went, stands: w.stands() });
  const rel = world({ P: RELEASE }); rel.starts(FOUR); ok(rel.shown()[0].includes('build') && !rel.shown()[0].includes('index') && !rel.pages[0].el.press(), 'RED (the release\'s own way): the fourth name stands nowhere, and nothing opens');

  // cleared, removed, archived, not read
  w.jobs.set('jb-2', { id: 'jb-2', name: CLEARED_TEXT, clearedAt: T0 + 1 }); const before = w.shown()[0], clears = w.hub.cleared(['jb-2', 'jb-77']), after = w.shown()[0]; w.jobs.delete('jb-3'); w.jobs.delete('jb-4'); w.archived.set('jb-4', { id: 'jb-4', name: 'index' }); w.groups.delete('g-2');
  const s3 = await opens(w), now = rowsOf(s3).map((r) => [r.dataset.of, r.dataset.state, r.tag]);
  ok(before.includes('build') && clears === true && !after.includes('build') && after.includes(CLEARED_TEXT), 'the content of one of them is cleared: its name leaves the line on every page', { before, after });
  ok(J(now) === J([['job:jb-1', 'here', 'button'], ['job:jb-2', 'cleared', 'span'], ['job:jb-3', 'gone', 'span'], ['job:jb-4', 'here', 'button'], ['group:g-2', 'gone', 'span']]) && !s3.body.textContent.includes('build') && /backup.*removed from Background Work since/.test(rowsOf(s3)[2].textContent), 'cleared, removed, or a group that is gone: said so, and a press there does nothing; an ended job that stands in the archive opens', now);
  const kept = world({ T: hubRed('its name stays', 'for (const x of its) x.name = CLEARED_TEXT;', '') }); kept.starts(FOUR); kept.hub.cleared(['jb-2']); ok(kept.shown()[0].includes('build'), 'RED (nobody takes the name out): the cleared name stands above the box');
  const u = world(); u.unread = 'its lock could not be read'; u.starts(FOUR); const s4 = await opens(u); ok(rowsOf(s4).every((r) => r.dataset.state === 'here') && u.readArchive === 1, 'the jobs are not read now: none is called removed, for nobody knows', rowsOf(s4).map((r) => r.dataset.state));
  const u2 = world({ T: hubRed('held or not', '!jm.heldReason() && ', '') }); u2.unread = u.unread; u2.starts(FOUR); const s4r = await opens(u2); ok(rowsOf(s4r).every((r) => r.dataset.state === 'gone'), 'RED (nobody asks whether the jobs are read): all four are called removed', rowsOf(s4r).map((r) => r.dataset.state));

  // why, and who allowed it
  const why = async (entry, o) => { const v = world(); v.starts(entry, o); return lines(await opens(v)); }, JOB = { metas: [job('jb-1', 'build')] }, KEY = { kind: 'key', by: 'automation:ak-1', name: 'dispatch' };
  const said = [await why(JOB), await why({ metas: [group('g-1')], fromName: 'Ada · Harbour' }), await why(JOB, { rule: 'granted', allowed: { kind: 'person', by: 'person' } }), await why(JOB, { rule: 'granted', allowed: KEY }), await why(JOB, { rule: 'after-error-once' }), await why(JOB, { rule: null })];
  ok(J(said.map((x) => x[0])) === J(['VibeSpace had restarted, and this conversation’s background work had news for it.', 'VibeSpace had restarted, and another agent had written to this conversation.', 'This conversation had ended, and background work that may wake it had news for it.', 'This conversation had ended, and background work that may wake it had news for it.', 'This conversation had stopped after an error from its vendor, and news was waiting for it.', 'This conversation was not running, and news was waiting for it.']), 'why, in one sentence each: a restart, an end, an error of the vendor, or none that is known', said);
  ok(said[2][2] === 'You had allowed it.' && said[3][2] === 'The key «dispatch» had allowed it.' && said[0].length === 3, 'who allowed it, where somebody did', said.map((x) => x[2]));
  const v = world(); v.stash = { count: 1, oldestAt: T0 - 1 }; v.starts(JOB, { refused: 'no_mid_session' }); const s5 = await opens(v); ok(lines(s5)[1] === v.shown()[0] && /send anything to start it$/.test(lines(s5)[1]), 'a line of something that still waits: the sheet says its whole sentence', lines(s5));
  toasts.length = 0; const g = world(); g.starts(JOB); g.s._resumedBy = null; const s6 = await opens(g), t1 = toasts.slice(); g.starts(JOB); g.down = true; const s7 = await opens(g); ok(s6.closed && s7.closed && /^This conversation has ended or was resumed anew since/.test(t1[0]) && toasts[1] === 'What it was resumed for could not be read: VibeSpace did not answer', 'the conversation is over, or the hub does not answer: that is said, and no empty sheet stays', toasts);
}

console.log('§4 THE DOORS');
{
  const w = world(); w.starts(FOUR); const agent = { headers: { authorization: 'Bearer vsst_made_up' }, body: { at: T0 } };
  const no = [await w.call('GET', `/api/sessions/${w.sid}/resumed-by`, agent), await w.call('POST', `/api/sessions/${w.sid}/resumed-by/seen`, agent)], gone = await w.call('POST', '/api/sessions/w-0/resumed-by/seen', { body: { at: T0 } });
  ok(no.every((r) => r.code === 403 && r.out.code === 'agent_forbidden') && gone.code === 404 && gone.out.code === 'no_line' && w.stands() === '11', 'both are a person\'s page\'s: an agent\'s token is refused by name, and nothing goes', { no, gone });
  const late = world(); late.starts(FOUR); const stale = late.s._resumedBy; late.s._resumedBy = { ...stale, at: T0 + 7000, params: { what: 'a newer one' } }; late.pages[0].el.children[1].press(); await turns(); late.publish(); ok(/a newer one/.test(late.shown()[0]) && /a newer one/.test(late.shown()[1]), 'a page that still showed the line before: its ✕ takes no newer one away', late.shown());
  const any = world({ T: hubRed('whichever stands there', 'if (Number(at) !== Number(line.at)) return { ok: true, seen: false };', '') }); any.starts(FOUR); any.s._resumedBy = { ...any.s._resumedBy, at: T0 + 7000 }; any.pages[0].el.children[1].press(); await turns(); any.publish(); ok(any.stands() === '00', 'RED (whichever stands there): a start nobody has seen is gone', any.shown());
  const d = world(); d.starts(FOUR); d.down = true; globalThis.NET.toasts.length = 0; d.pages[0].el.children[1].press(); const at = d.stands(); await turns(); ok(at === '01' && d.stands() === '11' && J(globalThis.NET.toasts) === J(['The line could not be closed: VibeSpace did not answer']), 'the hub does not answer: the line is back, and the page says why', { at, now: d.stands(), toasts: globalThis.NET.toasts });
  ok(LINE.current() !== null && !('items' in w.hub.factOf(w.s)) && !('waits' in w.hub.factOf(w.s)), 'the pages get the fact without the names behind the third (each list of the live sessions carries it); those are asked for by a press');
}

console.log('§5 WHERE A NAME LEADS');
{
  // the panel's own lines, evaluated: who is asked for, its folds, and a person's own press on a fold; the list and the hub are this suite's
  const L = await import(pathToFileURL(path.join(REPO, 'src/lib/jobs-layout.js')).href), JP = read('src/lib/jobs-panel.js'), cut = (a, b) => { const at = JP.indexOf(a), end = JP.indexOf(b, at); if (at < 0 || end < 0) throw new Error(`the panel has no «${a}»`); return JP.slice(at, end); };
  const LINES = cut('let WANTED = null;', '/** BATCH ') + cut('function setFold(', '/** conversation id / webui id'), OLD = { id: 'jb-old', kind: 'task', name: 'backup', state: 'done', ack: { acked: true }, ownerSession: { conversationId: 'c-1' } }, ELSE = { ...OLD, id: 'jb-else', name: 'index' }, tasks = [OLD, ELSE], keys = L.foldKeysOf(OLD);
  const panel = (lines = LINES, { folds = {}, hub = () => null } = {}) => {
    const p = { t: T0, wrote: [], asked: [], scrolled: [] }, G = { folds, foldKeysOf: L.foldKeysOf, pruneFolds: L.pruneFolds, fetch: async (u, o) => { p.wrote.push(JSON.parse(o.body).jobsPanelFolds); }, sayIfGone: async (id, jobs) => { if (jobs.some((j) => j.id === id)) return null; p.asked.push(id); await turns(2); return hub(id); }, CSS: { escape: (x) => x }, Date: { now: () => p.t }, inUse: () => p.types };
    Object.assign(p, new Function('G', `const { foldKeysOf, pruneFolds, fetch, sayIfGone, CSS, Date, inUse } = G, EXPANDED = new Set(); let FOLDS = G.folds, FOLDS_READ = true, ARCHIVE_OPEN = false;\n${lines}\nlayOpened(); return { want, unfoldWanted, showWanted, setFold, turnArchive, EXPANDED, folds: () => FOLDS, archive: () => ARCHIVE_OPEN };`)(G));
    p.layout = (jobs) => L.foldTasks(jobs, { expanded: p.folds() || {} });
    /** a list is drawn on this root, as the panel's render does it → which cards stand there */
    p.draws = (jobs, root = { isConnected: true }) => { p.unfoldWanted(jobs); const there = p.layout(jobs).sessions.filter((s) => s.expanded).flatMap((s) => s.groups.filter((g) => g.expanded).flatMap((g) => g.jobs.map((j) => j.id))); root.again = root.again || 0; root.querySelector = (sel) => { const id = there.find((x) => sel === `[data-job="${x}"]`); return id ? { scrollIntoView: () => p.scrolled.push(id), classList: { add() { } } } : null; }; p.showWanted(root, jobs, () => { root.again++; }); return there; };
    return p;
  };
  const shut = Object.fromEntries([...keys, ...L.foldKeysOf(ELSE)].map((k) => [k, false])), saved = J(shut), a = panel(LINES, { folds: shut }), none = a.draws(tasks); a.want('jb-old'); const one = a.draws(tasks);
  const other = a.layout(tasks).sessions[0].groups.find((g) => g.jobs.some((j) => j.id === 'jb-else')), quiet = a.wrote.length; a.setFold(other, a.layout(tasks)); const both = a.draws(tasks);
  ok(keys.length === 2 && none.length === 0 && J(one) === '["jb-old"]' && a.scrolled[0] === 'jb-old' && a.EXPANDED.has('jb-old'), 'a job in a group that a person had folded: asked for by its name it stands there, open and in sight, and no other group with it', { none, one, scrolled: a.scrolled });
  ok(quiet === 0 && both.length === 2 && J(a.wrote) === J([{ ...shut, [other.key]: true }]) && J(shut) === saved, 'that press writes nothing to the hub; a fold of the person\'s own is written with their others as they were, not with what the press had opened', { quiet, wrote: a.wrote });
  ok(a.scrolled.length === 1, 'and with that press the search for the other is over: nothing scrolls back to it', a.scrolled);
  const mine = a.layout(tasks).sessions[0].groups.find((g) => g.jobs.some((j) => j.id === 'jb-old')); a.setFold(mine, a.layout(tasks)); ok(J(a.draws(tasks)) === '["jb-else"]', 'the group that was opened for it is folded by a press, as any', a.folds());
  const redOf = (what, from, to) => anchored(LINES, from, to, what), shutStill = panel(redOf('nothing is unfolded', 'for (const k of foldKeysOf(j)) OPENED.add(k);', ''), { folds: shut }); shutStill.want('jb-old'); ok(shutStill.draws(tasks).length === 0 && shutStill.scrolled.length === 0, 'RED (nothing is unfolded): it is drawn nowhere');
  const writes = panel(redOf('what is drawn is written', 'jobsPanelFolds: KEPT', 'jobsPanelFolds: FOLDS'), { folds: shut }); writes.want('jb-old'); writes.draws(tasks); writes.setFold(other, writes.layout(tasks)); ok(writes.wrote[0] && writes.wrote[0][keys[0]] === true, 'RED (what is drawn is what is written): the person\'s saved folds are changed on every device', writes.wrote);

  // in the archive, and in no list
  const arch = async (lines) => { const p = panel(lines, { hub: (id) => ({ id, archived: true }) }), r1 = { isConnected: true }, r2 = { isConnected: true }; p.want('jb-arch'); p.draws(tasks, r1); r1.isConnected = false; p.draws(tasks, r2); await turns(); return [p.asked.length, p.archive(), r1.again, r2.again]; };
  const ar = await arch(LINES), arRed = await arch(redOf('each list asks for itself, once', 'await (w.asked ||= sayIfGone(focusId, jobs))', 'await (w.asked ? null : (w.asked = sayIfGone(focusId, jobs)))'));
  ok(J(ar) === '[1,true,0,1]', 'an ended job of the archive, and the list was drawn anew while the hub was asked: asked once, and the archive opens in the list that stands', ar); ok(arRed[1] === false && arRed[3] === 0, 'RED (the first list alone waits for the answer): it is gone, and the archive stays shut', arRed);
  const shuts = async (lines) => { const p = panel(lines, { hub: (id) => ({ id, archived: true }) }), r = { isConnected: true }; p.want('jb-arch'); p.draws(tasks, r); await turns(); const open = p.archive(); p.turnArchive(); p.draws(tasks, r); await turns(); return [open, p.archive(), r.again]; }, sa = await shuts(LINES), saRed = await shuts(redOf('the search goes on', 'const turnArchive = () => { WANTED = null; ', 'const turnArchive = () => { '));
  ok(J(sa) === '[true,false,1]' && JP.split('ARCHIVE_OPEN = !ARCHIVE_OPEN').length === 2 && JP.split('turnArchive()').length === 2, 'the person closes the archive that was opened for it: it stays closed', sa); ok(J(saRed) === '[true,true,2]', 'RED (the search goes on): it opens again under the person\'s hand', saRed);
  const g = panel(LINES), groot = { isConnected: true }; g.want('jb-gone'); g.draws(tasks, groot); await turns(); g.draws(tasks, groot); await turns(); ok(g.asked.length === 1 && !g.archive() && groot.again === 0, 'one that was removed: the hub is asked once, which is what says so, and the archive stays as it was', { asked: g.asked, archive: g.archive() });

  // it ends
  const e = panel(LINES); e.want('jb-old'); e.t += 61000; const lateOne = e.draws(tasks); ok(lateOne.length === 0 && e.scrolled.length === 0 && !e.EXPANDED.has('jb-old'), 'no list came for a minute: it is over, and a list that comes then stands as the person left it', lateOne);
  const sh = panel(LINES); sh.want('jb-old'); sh.draws(tasks); sh.t += 3000; sh.draws(tasks); sh.t += 1001; sh.draws(tasks); ok(sh.scrolled.length === 2, 'once it was shown, a list drawn anew shows it again for four seconds, and no longer', sh.scrolled);
  // somebody types in another card of that list (r18451): their box is not taken away by the press, and nothing is scrolled under their hand once the job was shown
  const types = (lines) => { const p = panel(lines); p.want('jb-old'); p.types = {}; p.draws(tasks); p.t += 1000; p.draws(tasks); return p.scrolled.length; }, ty = [types(LINES), types(redOf('whoever types', "if (!w.till || !inUse(root)) el.scrollIntoView", 'el.scrollIntoView'))]; ok(ty[0] === 1 && ty[1] === 2, 'somebody types in another card: the job that was asked for is scrolled to once; RED (whoever types): again at the next push', ty);
  const FOCUS = cut('export function focusJobsPanel(', '/** row B-dffb').replace('export ', ''), asksRail = (src, redraws) => { const did = [], node = { ...(redraws ? { _jobsRedraw: () => did.push('drawn anew') } : {}), remove: () => did.push('taken away') }, sb = { _railEl: {}, _activeTab: 'jobs', isOpen: true, listEl: { querySelector: () => node }, _renderRailPanel: () => did.push('built') }; new Function('want', `${src}\nreturn focusJobsPanel;`)((id) => did.push(id))({ sidebar: sb }, 'jb-old'); return did.join(); };
  const rl = [asksRail(FOCUS, true), asksRail(FOCUS, false), asksRail(anchored(FOCUS, 'if (p?._jobsRedraw) p._jobsRedraw(); else { p?.remove(); sb._renderRailPanel(); }', 'p?.remove(); sb._renderRailPanel();', 'the panel is built anew'), true)];
  ok(rl[0] === 'jb-old,drawn anew' && rl[1] === 'jb-old,taken away,built' && rl[2] === 'jb-old,taken away,built', 'the rail shows Background Work already: its panel is drawn anew where it stands, and built only where it cannot be; RED (the release\'s way): it is taken away with the box somebody is at', rl);
}
report();
