#!/usr/bin/env node
// test-settings-landing — FAST (in-process: the real settings router, the real store of timed raises and the real plugin manager over a store writer whose thread the suite holds; no server, no browser).
// A CHANGE OF THE SETTINGS IS SAVED BESIDE THE HUB'S LOOP (row B-574d, 主开发 r18248; data/settings.json, src/routes/persistence.js). The hub wrote that file on its own thread, a sync and a rename a change, and
// everybody stood for it. Now a change is IN FORCE ONCE IT IS ON THE DISK, and what the disk refuses was never in force:
//   A one change: until its landing nothing reads it and nobody is told; at it, in one step, in force, every page told, the hub's hook run, the person answered · B refused: said by name, nothing changed, and the next save
//   of another row does not carry it · C two changes on their way: the later is laid on the earlier, a page's whole copy by the rows it names; the disk that refuses one refuses both · D a disk that takes longer than the writer's bound: what lands late is written
//   over by what is in force · E who may write is judged against what the change is laid on · F the call that waits (a start's moves) · G a timed raise: its return and a new press take turns, and a change by hand
//   that is on its way, or lands with the press, is the later word; a moment that comes while a press takes its turn is the old one's, and an «End now» that waited is due from then on; the record of a refused raise stays till the disk cannot have it, with the moment of the one before it; one that was due while the settings could not be read is back in the step that reads them · H a plugin's old door answers with what the rows hold · I an import names the settings it could not save
// A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside each rule the product without it, red.
// Run: node scripts/test-settings-landing.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { heldGrants, until } from './lib/held-grants.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), R = (f) => require(path.join(REPO, f));
const PF = 'src/routes/persistence.js', HF = 'src/server/setting-holds.js', HOLDS = R(HF), { PluginManager } = R('src/plugins.js');
const { ok, report } = checker(), OPEN = setInterval(() => { }, 1 << 30);   // (what the doors wait on holds no process open; the suite ends by its report)
const ROOT = scratch('settings-landing'); fs.rmSync(ROOT, { recursive: true, force: true });
process.prependListener('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const M = mutantCopies('settings-landing', REPO), srcOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), copy = (f, tag, ...edits) => M.write(f, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), srcOf(f)), tag);
const H = heldGrants(ROOT), quiet = { log() { }, warn() { }, error() { } }, turn = () => new Promise((n) => setImmediate(n));
const FILE = 'settings.json', PERSON = { 'sec-fetch-site': 'same-origin' }, AGENT = { authorization: ['Bearer vsst', 'an-agent-of-this-suite'].join('_') };
const HOUR = 'spend.unattendedPerIdentityHour', THEME = 'appearance.theme', BELL = 'chat.showHookCards';
const J = (x) => JSON.stringify(x);

/** One hub over a settings.json with `stored` in it; `P`: a changed copy of the router (its path). The router is one a module, so each world loads its own */
function world({ P = path.join(REPO, PF), stored = { [THEME]: 'light', [HOUR]: 30 }, dir, bound, unread = false, ...more } = {}) {
  const g = H.world({ ...(dir ? { dir } : {}), ...(bound ? { bound } : {}) }), F = path.join(g.data, FILE), pages = [], hooks = [];
  if (unread) fs.mkdirSync(F); else if (stored && !dir) fs.writeFileSync(F, JSON.stringify(stored, null, 2));   // `unread`: a folder where the file should be, so the start's read fails
  delete require.cache[require.resolve(P)];
  const mod = require(P), page = { readyState: 1, send: (t) => pages.push(JSON.parse(t)) };
  const warn0 = console.warn; let said = []; console.warn = (...a) => { said.push(a.join(' ')); };
  try {
    mod.setup({ writer: g.W, dataDir: g.data, wss: { clients: new Set([page]) }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => [], getMounts: () => [], getTasks: () => null, getAccounts: () => null, getUsageHistory: () => null,
      onSettingsWrite: (next, prev) => { hooks.push({ next: next[THEME], prev: prev[THEME] }); return null; }, ...more });
  } finally { console.warn = warn0; }
  const r = mod.router; r.readSettings();
  const handler = (m, p) => r.stack.find((x) => x.route && x.route.path === p && x.route.methods[m]).route.stack[0].handle;
  /** a request → `{ status, body }` in `a.r` once it is answered; `a.pages`: how many pages' words were out by then */
  const ask = (m, p, body = {}, headers = PERSON) => {
    const a = { r: null }; let status = 200;
    const res = { status(c) { status = c; return res; }, json(b) { a.r = { status, body: b }; a.told = w.told(); return res; }, set() { return res; }, setHeader() { }, end() { }, getHeader() { } };
    Promise.resolve().then(() => handler(m, p)({ body, query: {}, params: {}, headers, get: () => '' }, res, (e) => { a.r = { status: 500, body: { error: String(e && e.message) } }; })).catch((e) => { a.r = a.r || { status: 500, body: { code: e && e.code, error: String(e && e.message) } }; });
    a.done = () => until(() => a.r, `the answer to ${m} ${p}`).then(() => a.r); return a;
  };
  const w = { g, F, r, pages, hooks, ask, said, patch: (b, h) => ask('patch', '/api/settings', b, h),
    told: () => pages.filter((x) => x.type === 'settings-updated').length, disk: () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return null; } },
    runs: (k = THEME) => r.readSettings()[k], shows: async (k = THEME) => { const a = ask('get', '/api/settings'); await a.done(); return a.r.body[k]; },
    hold: () => g.hang(FILE), inHand: () => g.hangs(FILE), lift: () => g.lift(FILE), next: () => g.next(FILE), refuses: (yes) => g.fails(yes, FILE), refused: () => g.failed(FILE) };
  /** the disk takes all that is owed now */
  w.takes = () => { g.S.failOn(FILE, false); g.S.unhold(FILE); if (g.W.pending(F)) g.W.flushSync([F], { waitedBy: 'a suite of the settings' }); };
  return w;
}
const said = (r) => (!r ? 'no answer yet' : r.status === 200 ? 'saved' : `${r.status} ${r.body.code}`);

console.log('A one change: in force at its landing, and not before');
{
  const scene = H.leg(async (P) => {
    const w = world({ P }); w.hold();
    const a = w.patch({ [THEME]: 'dark' }); await w.inHand(); await turn();
    const waiting = { answer: said(a.r), runs: w.runs(), shows: await w.shows(), told: w.told(), hooks: w.hooks.length };
    w.lift(); await a.done();
    return { waiting, landed: { answer: said(a.r), runs: w.runs(), shows: await w.shows(), told: a.told, hooks: J(w.hooks), disk: w.disk()[THEME] } };
  });
  const s = await scene();
  ok(J(s.waiting) === J({ answer: 'no answer yet', runs: 'light', shows: 'light', told: 0, hooks: 0 }), 'while the disk has the write in its hands the hub runs on the old value and shows it, no page is told, the hook has not run, and the person has no answer', s.waiting);
  ok(J(s.landed) === J({ answer: 'saved', runs: 'dark', shows: 'dark', told: 1, hooks: J([{ next: 'dark', prev: 'light' }]), disk: 'dark' }), 'at the landing it is on the disk and in force, the hook ran once with the value before, and the pages were told before the person\'s own answer', s.landed);
  const red = await scene(copy(PF, 'in-force-at-once', ['accepted: () => { _settingsActs.push(act); }', 'accepted: () => { _settingsActs.push(act); _settingsCache = data; }']));
  ok(red.waiting.runs === 'dark', 'RED (in force at the press): the hub runs on a value that is not on the disk', red.waiting);
}

console.log('B a change that the disk refuses was never in force');
{
  const scene = H.leg(async (P) => {
    const w = world({ P }); w.refuses(true);
    const a = w.patch({ [HOUR]: 500 }); await a.done();
    const no = { answer: said(a.r), why: /not saved.*EIO.*nothing was changed/.test(a.r.body.error || ''), runs: w.runs(HOUR), told: w.told(), hooks: w.hooks.length };
    w.takes(); const b = w.patch({ [BELL]: false }); await b.done(); w.takes();
    return { no, then: { answer: said(b.r), hour: w.runs(HOUR), bell: w.runs(BELL), disk: J([w.disk()[HOUR], w.disk()[BELL]]) } };
  });
  const s = await scene();
  ok(J(s.no) === J({ answer: '503 settings_not_written', why: true, runs: 30, told: 0, hooks: 0 }), 'a raised limit that the disk refuses: the person hears that nothing was changed and why, the hub keeps the old limit, no page is told, no hook runs', s.no);
  ok(J(s.then) === J({ answer: 'saved', hour: 30, bell: false, disk: J([30, false]) }), 'the next change of another row lands without it', s.then);
  const red = await scene(copy(PF, 'refused-kept', ['const acts = _settingsActs.splice(0); _fileOwes = true;', 'const acts = _settingsActs.slice(0); _fileOwes = true;']));
  ok(red.then.hour === 500, 'RED (a refused change is not let go): the next save of another row carries the raised limit onto the disk, and the person was told that it was not saved', red.then);
}

console.log('C two changes on their way');
{
  const both = H.leg(async (P) => {
    const w = world({ P }); w.hold();
    const a = w.patch({ [THEME]: 'dark' }); await w.inHand();
    const b = w.patch({ [BELL]: false }); await turn(); await turn();
    w.next(); await a.done(); const first = { a: said(a.r), b: said(b.r), theme: w.runs(), bell: w.runs(BELL) === undefined ? 'not in force' : w.runs(BELL) };
    w.lift(); await b.done(); w.takes();
    return { first, last: { b: said(b.r), theme: w.runs(), bell: w.runs(BELL), disk: J([w.disk()[THEME], w.disk()[BELL]]) } };
  });
  const s = await both();
  ok(J(s.first) === J({ a: 'saved', b: 'no answer yet', theme: 'dark', bell: 'not in force' }) && J(s.last) === J({ b: 'saved', theme: 'dark', bell: false, disk: J(['dark', false]) }), 'the second waits for its own landing, and is laid on the first: both rows are on the disk', s);
  const red = await both(copy(PF, 'laid-on-in-force', ['return _settingsActs.length ? _settingsActs[_settingsActs.length - 1].data : inForce; };', 'return inForce; };']));
  ok(red.last.theme === 'light', 'RED (laid on what is in force): the second takes the first one back, and both were told «saved»', red.last);
  // a page saves its whole copy, which knows nothing of a change that is on its way: it names the rows it changed, and those alone are laid on that one. An older page names none
  const page = H.leg(async (P, names, copyOf) => {
    const w = world({ P }); w.hold(); const a = w.patch({ [HOUR]: 40 }); await w.inHand();   // somebody else's limit is in the disk's hands…
    const b = w.ask('post', '/api/settings', copyOf, { ...PERSON, ...(names ? { 'x-settings-rows': names.map(encodeURIComponent).join(',') } : {}) }); await turn(); w.lift(); await a.done(); await b.done(); w.takes();   // …and a page that shows 30 saves
    return `${said(b.r)}, ${w.runs() === undefined ? 'the default' : w.runs()} ${w.runs(HOUR)}, ${J(w.disk()) === J(w.r.readSettings()) ? 'on the disk' : J(w.disk())}`;
  }), OWN = { [THEME]: 'dark', [HOUR]: 30 };
  const pg = await Promise.all([page(undefined, [THEME], OWN), page(undefined, null, OWN), page(undefined, [THEME], { [HOUR]: 30 }), page(undefined, [HOUR], { [THEME]: 'light', [HOUR]: 30 }), page(undefined, null, { [THEME]: 'light', [HOUR]: 25 })]);
  ok(pg.join(' | ') === 'saved, dark 40, on the disk | saved, dark 40, on the disk | saved, the default 40, on the disk | saved, light 30, on the disk | saved, light 25, on the disk', 'a page that shows the old limit changes its theme, or puts it back to the default, while a new limit is on its way: the limit stays, whether the page names its rows or not; a page that changes the limit itself is the later word', pg);
  const whole = await Promise.all([page(copy(PF, 'the-whole-copy', ['const data = laidOnNext(req, sent);', 'const data = sent;']), [THEME], OWN), page(copy(PF, 'an-older-page', ['if (!_settingsActs.length) return sent;', 'return sent;']), null, OWN)]);
  ok(whole.every((x) => x === 'saved, dark 30, on the disk'), 'RED (the whole copy is the change; an older page\'s is): the theme\'s save takes the new limit back, and both were told «saved»', whole);
  const refused = await H.leg(async () => {
    const w = world(); w.hold();
    const a = w.patch({ [THEME]: 'dark' }); await w.inHand();
    const b = w.patch({ [BELL]: false }); await turn(); await turn();
    w.refuses(true); w.lift(); await a.done(); await b.done(); const r = { a: said(a.r), b: said(b.r), theme: w.runs(), bell: w.runs(BELL) === undefined, told: w.told() }; w.takes();
    return { ...r, disk: J(w.disk()) };
  })();
  ok(J(refused) === J({ a: '503 settings_not_written', b: '503 settings_not_written', theme: 'light', bell: true, told: 0, disk: J({ [THEME]: 'light', [HOUR]: 30 }) }), 'the disk refuses the first: the second was laid on it, so both are refused, and the file holds what the hub runs on', refused);
}

console.log('D a disk that takes longer than the writer waits');
{
  const scene = H.leg(async (P) => {
    const w = world({ P, bound: 200 }); w.hold();
    const a = w.patch({ [HOUR]: 500 }); await w.inHand(); await a.done();
    const late = { answer: said(a.r), runs: w.runs(HOUR) };
    w.lift(); w.takes(); await turn();
    return { late, then: { runs: w.runs(HOUR), told: w.told(), disk: w.disk()[HOUR] } };
  });
  const s = await scene();
  ok(J(s) === J({ late: { answer: '503 settings_not_written', runs: 30 }, then: { runs: 30, told: 0, disk: 30 } }), 'refused at the bound; its bytes land late, nobody takes them for a change, and the settings in force are written over them', s);
  const red = await scene(copy(PF, 'late-stays', ["    try { settingsHold.owe(_settingsCache, { name: 'settings.write', bytes: settingsBytes }); }", "    try { settingsHold.set(_settingsCache); }"]));
  ok(red.then.disk === 500 && red.then.runs === 30, 'RED (not handed to the writer again): the file keeps the refused limit, and the next start runs on it', red.then);
}

console.log('E who may write is judged against what the change is laid on');
{
  const s = await H.leg(async () => {
    const w = world(); w.hold();
    const a = w.patch({ [HOUR]: 40 }); await w.inHand();
    const b = w.patch({ [THEME]: 'dark' }, AGENT), c = w.patch({ [HOUR]: 900 }, AGENT); await c.done(); const mid = said(c.r);
    w.lift(); await a.done(); await b.done(); w.takes();
    return { agentsRow: said(b.r), agentsLimit: mid, disk: J([w.disk()[THEME], w.disk()[HOUR]]) };
  })();
  ok(J(s) === J({ agentsRow: 'saved', agentsLimit: '403 spend_row_owner_only', disk: J(['dark', 40]) }), 'the owner\'s new limit is on its way: an agent\'s change of another row is not taken for a change of the limit, and keeps it; its own change of the limit is refused', s);
}

console.log('F the call that waits: a start\'s own moves');
{
  const s = await H.leg(async () => {
    const w = world(); w.r.patchSettingsNow({ [THEME]: 'dark' }); const now = { runs: w.runs(), disk: w.disk()[THEME] };
    w.refuses(true); let e = null; try { w.r.patchSettingsNow({ [THEME]: 'blue' }); } catch (x) { e = x.code; }
    const no = { e, runs: w.runs() }; w.takes(); return { now, no, disk: w.disk()[THEME] };
  })();
  ok(J(s) === J({ now: { runs: 'dark', disk: 'dark' }, no: { e: 'settings_not_written', runs: 'dark' }, disk: 'dark' }), 'in force and on the disk when the call is over, and thrown by name where the disk refuses', s);
}

console.log('G a timed raise of a limit');
{
  const NOW = 1900000000000, LATER = NOW + 7200e3;
  /** a hub with the real store of timed raises (`L`: a changed copy) over it, told of every landing as server.js tells it; `w.disk2(p)`: its own file takes `p` to land */
  const raised = (L = HOLDS, o = {}) => {
    let h = null, own = null, clock = NOW, file = '{"holds":{}}', armed = null; const w = world({ ...o, onSettingsWrite: (next, prev) => { h?.noteSettingsWrite(next, prev); return null; } });
    h = L.create({ dataDir: w.g.data, readSettings: () => w.r.readSettings(), patchSettings: (p) => w.r.patchSettings(p), settingsSettled: () => w.r.settingsSettled(), settingsHeld: () => w.r.settingsHeld(), returnedNow: (p) => w.r.returnedNow(p), settingsOnDisk: () => w.r.settingsOnDisk(), now: () => clock, setTimer: (fn, ms) => { armed = { h: ms / 3600e3, fn }; return 1; }, clearTimer: () => { }, writer: { dirty: (f, how) => { file = how.produce(); }, durable: () => own || Promise.resolve(true) } });
    return Object.assign(w, { h, saves: () => { let go; own = new Promise((r) => { go = () => { own = null; r(true); }; }); return go; }, held: () => h.list().map((x) => `${x.value} then ${x.before}`).join() || 'no hold', at: (t) => { clock = t; }, bytes: () => file, back: () => (armed === null ? 'nothing armed' : `back in ${armed.h} h`), timer: () => armed.fn, kept: () => (JSON.parse(file).holds || {})[HOUR] || {}, record: () => Object.values(JSON.parse(file).holds).map((x) => `${x.value} then ${x.before}`).join() || 'no hold' });
  };
  const some = async (n = 6) => { for (let k = 0; k < n; k++) await turn(); };
  const up = (w, value, shown, untilAt = NOW + 3600e3) => w.h.take({ key: HOUR, value, untilAt, shown }).then((p) => (p.ok ? 'taken' : p.code), (e) => `threw: ${e.message}`);
  const race = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); const first = await up(w, 60, 30);
    w.hold(); const back = w.h.end(HOUR); await w.inHand();   // «End now»: the return is in the disk's hands…
    const go = w.saves(), press = up(w, 90, 30, LATER);        // …and a card that still shows 30 is pressed for 90
    w.lift(); const b = await back; await some();
    await w.patch({ [BELL]: false }).done(); go();             // another row's change lands while the new hold is being saved
    return { first, back: b.ok, press: await press, runs: w.runs(HOUR), held: w.held() };
  });
  const s = await race();
  ok(J(s) === J({ first: 'taken', back: true, press: 'taken', runs: 90, held: '90 then 30' }), 'a press that meets the return on its way takes its turn behind it: the limit is raised, and what takes it back stands', s);
  const L = require(copy(HF, 'no-turns', ['me.p = before ? before.p.then(run, run) : run();', 'me.p = run();'])), red = await race(L);
  ok(red.runs === 90 && red.held === 'no hold', 'RED (no turns): the limit stands at 90, and nothing will ever take it back', red);
  const hand = H.leg(async (L) => {
    const w = raised(L), other = path.join(w.g.data, 'other.json'); await w.h.start(); await up(w, 60, 30);
    w.g.hang('other.json'); w.g.W.dirty(other, { name: 'user-todos.write', urgent: true, produce: () => '{}' }); await w.g.hangs('other.json');   // the disk is busy with another file: what comes now rides one write
    const press = up(w, 50, 60); await some(); const by = w.patch({ [HOUR]: 45 }); await some();
    w.g.lift('other.json'); await by.done(); const p = await press; await some(); return { press: p, runs: w.runs(HOUR), held: w.held() };
  });
  const h = await hand();
  ok(J(h) === J({ press: 'taken', runs: 45, held: 'no hold' }), 'a change by hand that lands with the press is the later word: it stands, and the hold has ended', h);
  const redH = await hand(require(copy(HF, 'never-judged', [' judged(key); } };', ' } };'])));
  ok(redH.runs === 45 && redH.held !== 'no hold', 'RED (nobody looks when the act is over): the pages go on showing a hold on a row that does not hold its value', redH);
  const waits = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); w.hold(); const by = w.patch({ [HOUR]: 45 }); await w.inHand();   // the owner's own 45 is in the disk's hands
    const press = up(w, 60, 30); await some(); w.lift(); await by.done(); return { press: await press, runs: w.runs(HOUR), held: w.held() };
  });
  const v = await waits();
  ok(J(v) === J({ press: 'moved', runs: 45, held: 'no hold' }), 'a press that meets a change by hand on its way waits for it: the card is told that the value has moved, and nothing goes back over it', v);
  const redV = await waits(require(copy(HF, 'not-waited', ['const settled = async () => { if (settingsSettled) await settingsSettled(); };', 'const settled = async () => { };'])));
  ok(redV.press === 'taken' && redV.held === '60 then 30', 'RED (not waited for): the raise is laid over the owner\'s 45, and will go back to 30', redV);
  // a page's copy that was made while the limit stood raised, saved while the return is on its way
  const stale = H.leg(async (P) => {
    const w = raised(HOLDS, { P }); await w.h.start(); await up(w, 60, 30); w.hold(); const back = w.h.end(HOUR); await w.inHand();
    const b = w.ask('post', '/api/settings', { [THEME]: 'dark', [HOUR]: 60 }, { ...PERSON, 'x-settings-rows': THEME }); await turn(); w.lift(); await back; await b.done(); await some(); return `${w.runs()} ${w.runs(HOUR)}, ${w.held()}`;
  }), st = await Promise.all([stale(), stale(copy(PF, 'the-raise-comes-back', ['const data = laidOnNext(req, sent);', 'const data = sent;']))]);
  ok(st[0] === 'dark 30, no hold' && st[1] === 'dark 60, no hold', 'a theme saved from a page that still shows the raised limit, while it goes back: it is back (RED, the whole copy is the change: raised again, with nothing to take it back)', st);
  // the first hold's moment comes while a second press is being saved: the row has a new moment by the time it is looked at
  const moment = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); await up(w, 60, 30); const old = w.timer(), go = w.saves(), press = up(w, 90, 60, LATER); await some(); w.at(NOW + 3600e3 + 1); old(); await some(); go();
    const p = await press; await some(); await w.r.settingsSettled(); await some(); return `${p}: ${w.runs(HOUR)}, ${w.held()}`;
  }), mo = await Promise.all([moment(HOLDS), moment(require(copy(HF, 'any-moment', ['if (at !== null && at !== h.untilAt && h.untilAt > now()) return', 'if (false) return'])))]);
  ok(mo[0] === 'taken: 90, 90 then 30' && mo[1] === 'taken: 30, no hold', 'the old moment comes while a new press is being saved: the new one\'s moment counts (RED: the person hears «90 until then», and it is 30 at once)', mo);
  // the disk has the raise in its hands past the bound: refused, and it may land yet. The way back stays on the disk till the settings in force are there
  const slow = H.leg(async (L) => {
    const w = raised(L, { bound: 200 }); await w.h.start(); w.hold(); const p = await up(w, 60, 30), then = `${p}, ${w.runs(HOUR)}, ${w.held()}, on record ${w.record()}`, more = await up(w, 70, 30); w.lift(); w.takes(); await w.r.settingsOnDisk(); await some();
    return `${then} | ${more} | ${w.disk()[HOUR]}, on record ${w.record()}, then ${await up(w, 70, 30)}`;
  }), sl = await Promise.all([slow(HOLDS), slow(require(copy(HF, 'no-way-back', ['if (!settingsOnDisk) await save();', 'if (true) await save();'])))]);
  ok(sl[0] === 'write-failed, 30, no hold, on record 60 then 30 | not-durable | 30, on record no hold, then taken', 'a raise that the disk did not take in time: refused, and its way back stays on record till the settings in force are on the disk again; a press on that row until then is told to wait', sl[0]);
  ok(sl[1].startsWith('write-failed, 30, no hold, on record no hold | '), 'RED (taken out at the refusal): the raise lands late, the hub is ended, and the next start knows of nothing that takes it back', sl[1]);
  // …and the same with a second press: the hub is ended while the disk has it in its hands. The next one finds the first raise in force, till the moment that was approved for it
  const second = H.leg(async (L) => {
    const w = raised(L, { bound: 200 }); await w.h.start(); await up(w, 60, 30); w.hold(); const p = await up(w, 90, 60, LATER);
    fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), w.bytes()); const n = raised(L, { dir: w.g.dir }); await n.h.start(); const l = n.h.list().map((x) => `${x.value} for ${(x.untilAt - NOW) / 3600e3} h`).join(); w.lift(); w.takes(); return `${p}, ${n.runs(HOUR)}: ${l}`;
  }), se = await Promise.all([second(HOLDS), second(require(copy(HF, 'the-new-moment-stays', ['if (NUM(h.pendingUntil) != null) h.untilAt = h.pendingUntil;', ''])))]);
  ok(se[0] === 'write-failed, 60: 60 for 1 h' && se[1] === 'write-failed, 60: 60 for 2 h', 'a second press that never landed, and a start behind it: the first raise ends when it was to end (RED: it stands till the moment of the press that was refused)', se);
  // «End now» while the settings cannot be read: owed, and paid at the lift, though its moment is far off
  const ended = H.leg(async (L) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: LATER, at: NOW } } }));
    await w.h.start(); const e = (await w.h.end(HOUR)).code, due = (w.kept().untilAt ?? LATER) <= NOW ? 'due' : 'not due'; let read = false; w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { read = true; }); fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); await until(() => read, 'the settings to be read again');
    await some(); w.takes(); await w.r.settingsSettled(); await some(); return `${e}, on record ${due}: ${w.runs(HOUR)}, ${w.disk()[HOUR]} on the disk, ${w.held()}`;
  }), ending = Promise.all([ended(HOLDS), ended(require(copy(HF, 'only-in-memory', ["if (why === 'end') { h.untilAt = now(); ", 'if (false) { '])))]);
  // a row that a lift put back, while the disk refuses to write it: the hold stays till the file has it, and is what a new press replaces
  const lifted = async (L) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: NOW - 1, at: NOW - 3600e3 } } }));
    await w.h.start(); await w.h.returnHold(HOUR, 'moment'); let read = false; w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { read = true; });
    w.refuses(true); fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); await until(() => read, 'the settings to be read again'); await some(); await w.r.settingsSettled(); await some(); return w;
  };
  const pressed = H.leg(async (L) => {
    const w = await lifted(L), old = w.timer(), then = `${w.runs(HOUR)}, ${w.held()}`, no = `${await up(w, 90, 30, LATER)}, ${w.held()}`;
    fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), w.bytes()); const n = raised(HOLDS, { dir: w.g.dir }); await n.h.start(); const next = `${n.runs(HOUR)}, ${n.held()}, ${n.back()}`;
    w.takes(); await w.r.settingsOnDisk(); await some(); const p = await up(w, 90, 30, LATER); old(); await some(); await w.r.settingsSettled(); await some(); return `${then} | ${no} | ${next} | ${p}: ${w.runs(HOUR)}, ${w.held()}`;
  }), HAD = '30, 60 then 30 | write-failed, 60 then 30 | 60, 60 then 30, back in 0 h | taken: 90, 90 then 30';
  const pressing = Promise.all([HOLDS, require(copy(HF, 'live-by-its-value', ["if (holds[key] && !stands(key, rawOf(readSettings() || {}, key))) endChangedByHand(key, said(rawOf(readSettings() || {}, key)), 'a press');", "if (holds[key] && !AS.holdIsLive(holds[key], rawOf(readSettings() || {}, key))) endChangedByHand(key, said(rawOf(readSettings() || {}, key)), 'a press');"])),
    require(copy(HF, 'what-is-in-force', ['pending: putBack.has(key) ? prior.value : present,', 'pending: present,'])), require(copy(HF, 'put-back-for-good', ['      putBack.delete(key);\n      if (holds[key].pending', '      if (holds[key].pending']))].map((L) => pressed(L)));
  const byHand = H.leg(async (L) => { const w = await lifted(L); w.takes(); await w.r.settingsOnDisk(); await w.patch({ [HOUR]: 60 }).done(); await some(); const h = w.held(); await w.h.returnHold(HOUR, 'moment'); return `${h}: ${w.runs(HOUR)}`; });
  const setting = Promise.all([byHand(HOLDS), byHand(require(copy(HF, 'or-its-value', ['const stands = (key, raw) => (putBack.has(key) ? (raw === undefined ? null : raw) === holds[key].before : AS.holdIsLive(holds[key], raw));', 'const stands = (key, raw) => AS.holdIsLive(holds[key], raw) || (putBack.has(key) && (raw === undefined ? null : raw) === holds[key].before);'])))]);
  // the hub was ended behind a press that never landed, and the next one cannot read the settings at first
  const late = H.leg(async (L, at) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 90, before: 30, untilAt: LATER, at: NOW, pending: 60, pendingUntil: NOW + 3600e3 } } }));
    await w.h.start(); let judged = null; w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { judged = w.runs(HOUR); }); w.at(at); fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); await until(() => judged !== null, 'the settings to be read again');
    const said = `${judged}, ${w.held()}, ${w.back()}`; w.takes(); return said;
  }), KEPT = require(copy(HF, 'the-moment-as-armed', ['      else if (h.untilAt <= now()) owed.add(k); else arm(k);', '      else { }'])), reading = Promise.all([late(HOLDS, NOW), late(HOLDS, NOW + 3600e3 + 1), late(KEPT, NOW), late(KEPT, NOW + 3600e3 + 1)]);
  const again = H.leg(async (L) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: NOW - 1, at: NOW - 3600e3 } } }));
    await w.h.start(); const due = (await w.h.returnHold(HOUR, 'moment')).code; let judged = null;   // its moment is past, and the settings cannot be read
    w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { judged = w.runs(HOUR); });     // (what is judged at the lift reads the settings in that step)
    fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); w.hold(); await until(() => judged !== null, 'the settings to be read again'); await w.inHand();
    const at = { judged, disk: w.disk()[HOUR], held: w.held() }; w.lift(); await until(() => w.held() === 'no hold', 'the hold to end'); w.takes();
    return { due, at, then: { runs: w.runs(HOUR), disk: w.disk()[HOUR] } };
  });
  // each of these waits for the settings to be read again (a second, src/store-hold.js SILENT_RUNGS_MS): side by side
  const [en, pr, bh, la, g, redG] = await Promise.all([ending, pressing, setting, reading, again(), again(require(copy(HF, 'not-at-once', ['if (returnedNow && Object.keys(back).length) { for (const k of Object.keys(back)) putBack.add(k); returnedNow(back); }', ''])))]);
  ok(en[0] === 'settings-unread, on record due: 30, 30 on the disk, no hold' && en[1] === 'settings-unread, on record not due: 30, 30 on the disk, no hold', '«End now» while the settings cannot be read: its record says so at once, and it is paid at the lift (RED: known in memory alone, so a hub that is ended before the lift keeps the raise till its old moment)', en);
  ok(pr[0] === HAD, 'a press on a row that is back, but not on the disk yet: refused, the hold stays, and a hub that is ended then takes the row back at its start; taken, the old return leaves it alone', pr[0]);
  ok(pr[1].includes('write-failed, no hold') && pr[2].includes('| 60, no hold,') && pr[3].endsWith('90, no hold'), 'RED (the hold is judged by its raised value; its record names what is in force; the row counts as put back for good): the limit stands raised, and nothing takes it back', pr.slice(1));
  ok(bh[0] === 'no hold: 60' && bh[1] === '60 then 30: 30', 'the owner sets that row to the very value it was raised to: theirs, and it stays (RED: the old return writes over it)', bh);
  ok(la[0] === '60, 60 then 30, back in 1 h' && la[1].startsWith('30, '), 'a press that never landed, met by a hub that reads the settings later: the raise before it ends at its own moment, and at once where that is past', la.slice(0, 2));
  ok(la[2] === '60, 60 then 30, back in 2 h' && la[3].startsWith('60, '), 'RED (armed as the record was read): it stands till the moment of the press that was refused', la.slice(2));
  ok(J(g) === J({ due: 'settings-unread', at: { judged: 30, disk: 60, held: '60 then 30' }, then: { runs: 30, disk: 30 } }), 'a raise whose moment passed while the settings could not be read: back in the step that reads them, before anything unattended is judged; its write follows, and the hold stays till the file has it', g);
  ok(redG.at.judged === 60, 'RED (only written): what waits is judged on the raised limit while its return is on its way to the disk', redG);
}

console.log('H a plugin\'s old door');
{
  const s = await H.leg(async () => {
    const w = world(), pm = new PluginManager({ dataDir: w.g.data, broadcast: () => { }, settings: { read: () => w.r.readSettings(), next: () => w.r.nextSettings(), patch: (p) => w.r.patchSettings(p), patchNow: (p) => w.r.patchSettingsNow(p) } });
    w.hold(); let a = null; const p = Promise.resolve(pm.setConfig('voice-input', { language: 'zh' })).then((x) => { a = x; }); await w.inHand(); await turn(); const before = a;
    w.lift(); await p; w.refuses(true); let e = null; try { await pm.setConfig('voice-input', { language: 'en' }); } catch (x) { e = x.code; } w.takes();
    return { before, after: J(a), e, runs: w.runs('plugin.voice-input.language') };
  })();
  ok(J(s) === J({ before: null, after: J({ config: { language: 'zh' } }), e: 'settings_not_written', runs: 'zh' }), 'its answer waits for the landing and says what the row holds then; refused, it is refused by name and the row stays', s);
}

console.log('I an import');
{
  const s = await H.leg(async () => {
    const w = world(); w.refuses(true);
    const a = w.ask('post', '/api/config/import', { file: { app: 'vibespace-config', sections: { settings: { [THEME]: 'imported' }, bookmarks: [{ label: 'I', path: '/i' }] } }, sections: ['settings', 'bookmarks'] }); await a.done(); w.takes();
    return { answer: said(a.r), applied: J(a.r.body.applied), not: J(a.r.body.notImported), says: /the settings section was not imported/.test(a.r.body.error || ''), runs: w.runs() };
  })();
  ok(J(s) === J({ answer: '503 settings_not_written', applied: J(['bookmarks']), not: J(['settings']), says: true, runs: 'light' }), 'the settings that the disk refused are named, beside what was imported; the hub keeps its own', s);
}

clearInterval(OPEN); H.over();
report();
