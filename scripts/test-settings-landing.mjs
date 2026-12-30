#!/usr/bin/env node
// test-settings-landing — FAST (in-process: the real settings router, the real store of timed raises and the real plugin manager over a store writer whose thread the suite holds; no server, no browser).
// A CHANGE OF THE SETTINGS IS SAVED BESIDE THE HUB'S LOOP (row B-574d, 主开发 r18248; data/settings.json, src/routes/persistence.js). The hub wrote that file on its own thread, a sync and a rename a change, and
// everybody stood for it. Now a change is IN FORCE ONCE IT IS ON THE DISK, and what the disk refuses was never in force:
//   A one change: until its landing nothing reads it and nobody is told; at it, in one step, in force, every page told, the hub's hook run, the person answered · B refused: said by name, nothing changed, and the next save
//   of another row does not carry it · C two changes on their way: the later is laid on the earlier, a page's whole copy by the rows it names; the disk that refuses one refuses both · D a disk that takes longer than the writer's bound: what lands late is written
//   over by what is in force · E who may write is judged against what the change is laid on · F the call that waits (a start's moves) · G a timed raise: its return and a new press take turns, and a change by hand
//   that is on its way, or lands with the press, is the later word; a moment that comes while a press takes its turn is the old one's, and an «End now» that waited is due from then on; the record of a refused raise stays till the disk cannot have it, with the moment of the one before it; one that was due while the settings could not be read is back in the step that reads them · H a plugin's old door answers with what the rows hold, two changes of one plugin a moment apart keep each other, and what is not saved is answered 503 by its code · I an import names the settings it could not save
//   J (r18412) a start that reads the file again while a raise on its way back waits: landed first, or refused and tried again, and the next press is answered · K (主开发's ruling) the ceilings on turns nobody typed: a stricter one counts from the press, a looser one from its landing; the page shows what is in force
//   L (row B-574d (c)) the drive with the data says nothing: refused within seconds, by the watch's word
// A write is held till it is lifted, or refused, by the file's name, never by a clock. Beside a rule that a line of the product carries, the product without that line, red.
// Run: node scripts/test-settings-landing.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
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
const HOUR = 'spend.unattendedPerIdentityHour', THEME = 'appearance.theme', BELL = 'chat.showHookCards', CHECK = 'browser.exitCheckUrl', SITES = 'plugin.an-engine.engine.egressAllowlist', WF = 'src/server/mounts-plugins-wiring.js';
const J = (x) => JSON.stringify(x);

/** the router is one a module, so each world runs the module anew; its text is compiled once a copy */
const TEXTS = new Map(), fresh = (P) => {
  if (!TEXTS.has(P)) TEXTS.set(P, vm.compileFunction(fs.readFileSync(P, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'], { filename: P }));
  const m = { exports: {} }; TEXTS.get(P)(m.exports, createRequire(P), m, P, path.dirname(P)); return m.exports;
};
/** One hub over a settings.json with `stored` in it; `P`: a changed copy of the router (its path) */
function world({ P = path.join(REPO, PF), stored = { [THEME]: 'light', [HOUR]: 30 }, dir, bound, unread = false, ...more } = {}) {
  const g = H.world({ ...(dir ? { dir } : {}), ...(bound ? { bound } : {}) }), F = path.join(g.data, FILE), pages = [], hooks = [];
  if (unread) fs.mkdirSync(F); else if (stored && !dir) fs.writeFileSync(F, JSON.stringify(stored, null, 2));   // `unread`: a folder where the file should be, so the start's read fails
  const mod = fresh(P), page = { readyState: 1, send: (t) => pages.push(JSON.parse(t)) };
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
  /** the disk takes all that is owed now (behind a refusal too: the writer tries a refused file again by the clock, a second later and then doubling) */
  w.over = () => until(() => r.nextSettings() === r.readSettings(), 'every change to be over');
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
  const [s, red] = await Promise.all([scene(), scene(copy(PF, 'in-force-at-once', ['_settingsActs.push(act); tellGuard(was); }', '_settingsActs.push(act); tellGuard(was); _settingsCache = data; }']))]);
  ok(J(s.waiting) === J({ answer: 'no answer yet', runs: 'light', shows: 'light', told: 0, hooks: 0 }), 'while the disk has the write in its hands the hub runs on the old value and shows it, no page is told, the hook has not run, and the person has no answer', s.waiting);
  ok(J(s.landed) === J({ answer: 'saved', runs: 'dark', shows: 'dark', told: 1, hooks: J([{ next: 'dark', prev: 'light' }]), disk: 'dark' }), 'at the landing it is on the disk and in force, the hook ran once with the value before, and the pages were told before the person\'s own answer', s.landed);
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
  const [s, red] = await Promise.all([scene(), scene(copy(PF, 'refused-kept', ['acts = _settingsActs.splice(_settingsActs.indexOf(act)),', 'acts = _settingsActs.slice(0),']))]);
  ok(J(s.no) === J({ answer: '503 settings_not_written', why: true, runs: 30, told: 0, hooks: 0 }), 'a raised limit that the disk refuses: the person hears that nothing was changed and why, the hub keeps the old limit, no page is told, no hook runs', s.no);
  ok(J(s.then) === J({ answer: 'saved', hour: 30, bell: false, disk: J([30, false]) }), 'the next change of another row lands without it', s.then);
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
  const [s, red] = await Promise.all([both(), both(copy(PF, 'laid-on-in-force', ['return _settingsActs.length ? _settingsActs[_settingsActs.length - 1].data : inForce; };', 'return inForce; };']))]);
  ok(J(s.first) === J({ a: 'saved', b: 'no answer yet', theme: 'dark', bell: 'not in force' }) && J(s.last) === J({ b: 'saved', theme: 'dark', bell: false, disk: J(['dark', false]) }), 'the second waits for its own landing, and is laid on the first: both rows are on the disk', s);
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
  const [s, red] = await Promise.all([scene(), scene(copy(PF, 'late-stays', ["    try { settingsHold.owe(last ? last.data : _settingsCache, { name: 'settings.write', bytes: settingsBytes }); }", "    try { settingsHold.set(_settingsCache); }"]))]);
  ok(J(s) === J({ late: { answer: '503 settings_not_written', runs: 30 }, then: { runs: 30, told: 0, disk: 30 } }), 'refused at the bound; its bytes land late, nobody takes them for a change, and the settings in force are written over them', s);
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
  // the owner's other rows, asked the same way: the sites a browser engine may reach, and the address of the exit check
  const theirs = H.leg(async (P, key, value) => { const w = world({ P }); w.hold(); const a = w.patch({ [key]: value }); await w.inHand(); const b = w.patch({ [THEME]: 'dark' }, AGENT); await turn(); w.lift(); await a.done(); await b.done(); w.takes(); return `${said(a.r)}, ${said(b.r)}, ${J(w.disk()[key])} ${w.disk()[THEME]}`; });
  const HTTPS = ['https:', '', 'check.example', 'ip'].join('/'), t = await Promise.all([theirs(undefined, SITES, ['a.example']), theirs(undefined, CHECK, HTTPS), theirs(copy(PF, 'engine-rows-in-force', ["const cur = nextSettings() || {}, nxt = next && typeof next === 'object' ? next : {};\n    const keys", "const cur = readSettings() || {}, nxt = next && typeof next === 'object' ? next : {};\n    const keys"]), SITES, ['a.example']),
    theirs(copy(PF, 'exit-address-in-force', ["const cur = nextSettings() || {}, nxt = next && typeof next === 'object' ? next : {};\n    const was", "const cur = readSettings() || {}, nxt = next && typeof next === 'object' ? next : {};\n    const was"]), CHECK, HTTPS)]);
  ok(t[0] === 'saved, saved, ["a.example"] dark' && t[1] === `saved, saved, ${J(HTTPS)} dark`, '…and so with the sites a browser engine may reach and the address of the exit check: the agent\'s other row is saved beside them', t.slice(0, 2));
  ok(t[2].startsWith('saved, 403 ') && t[3].startsWith('saved, 403 '), 'RED (judged against what is in force): the agent is refused for a row that it did not touch', t.slice(2));
}

console.log('F the call that waits: a start\'s own moves');
{
  const start = H.leg(async (P) => {
    const w = world({ P }); w.r.patchSettingsNow({ [THEME]: 'dark' }); const now = { runs: w.runs(), disk: w.disk()[THEME] };
    w.refuses(true); let e = null; try { w.r.patchSettingsNow({ [THEME]: 'blue' }); } catch (x) { e = x.code; }
    const no = { e, runs: w.runs() }; w.takes(); return { now, no, disk: w.disk()[THEME] };
  }), [s, red] = await Promise.all([start(), start(copy(PF, 'not-waited-for', ['    router.settingsOver();\n    if (over && over.e)', '    if (over && over.e)']))]);
  ok(J(s) === J({ now: { runs: 'dark', disk: 'dark' }, no: { e: 'settings_not_written', runs: 'dark' }, disk: 'dark' }), 'in force and on the disk when the call is over, and thrown by name where the disk refuses', s);
  ok(red.now.runs === 'light' && red.no.e === null, 'RED (nobody waits): the start goes on with the old value, and hears nothing of the refusal', red);
}

console.log('G a timed raise of a limit');
{
  const NOW = 1900000000000, LATER = NOW + 7200e3;
  /** a hub with the real store of timed raises (`L`: a changed copy) over it, told of every landing as server.js tells it; `w.disk2(p)`: its own file takes `p` to land */
  const raised = (L = HOLDS, o = {}) => {
    let h = null, own = null, clock = NOW, file = '{"holds":{}}', armed = null; const w = world({ ...o, onSettingsWrite: (next, prev) => { h?.noteSettingsWrite(next, prev); return null; } });
    h = L.create({ dataDir: w.g.data, readSettings: () => w.r.readSettings(), patchSettings: (p) => w.r.patchSettings(p), settingsSettled: (key) => w.r.settingsSettled(key), settingsHeld: () => w.r.settingsHeld(), returnedNow: (p) => w.r.returnedNow(p), settingsOnDisk: () => w.r.settingsOnDisk(), now: () => clock, setTimer: (fn, ms) => { armed = { h: ms / 3600e3, fn }; return 1; }, clearTimer: () => { }, writer: { dirty: (f, how) => { file = how.produce(); }, durable: () => own || Promise.resolve(true) } });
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
  const [s, red] = await Promise.all([race(), race(require(copy(HF, 'no-turns', ['me.p = before ? before.p.then(run, run) : run();', 'me.p = run();'])))]);
  ok(J(s) === J({ first: 'taken', back: true, press: 'taken', runs: 90, held: '90 then 30' }), 'a press that meets the return on its way takes its turn behind it: the limit is raised, and what takes it back stands', s);
  ok(red.runs === 90 && red.held === 'no hold', 'RED (no turns): the limit stands at 90, and nothing will ever take it back', red);
  const hand = H.leg(async (L) => {
    const w = raised(L), other = path.join(w.g.data, 'other.json'); await w.h.start(); await up(w, 60, 30);
    w.g.hang('other.json'); w.g.W.dirty(other, { name: 'user-todos.write', urgent: true, produce: () => '{}' }); await w.g.hangs('other.json');   // the disk is busy with another file: what comes now rides one write
    const press = up(w, 50, 60); await some(); const by = w.patch({ [HOUR]: 45 }); await some();
    w.g.lift('other.json'); await by.done(); const p = await press; await some(); return { press: p, runs: w.runs(HOUR), held: w.held() };
  });
  const [h, redH] = await Promise.all([hand(), hand(require(copy(HF, 'never-judged', [' judged(key); } };', ' } };'])))]);
  ok(J(h) === J({ press: 'taken', runs: 45, held: 'no hold' }), 'a change by hand that lands with the press is the later word: it stands, and the hold has ended', h);
  ok(redH.runs === 45 && redH.held !== 'no hold', 'RED (nobody looks when the act is over): the pages go on showing a hold on a row that does not hold its value', redH);
  const waits = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); w.hold(); const by = w.patch({ [HOUR]: 45 }); await w.inHand();   // the owner's own 45 is in the disk's hands
    const press = up(w, 60, 30); await some(); w.lift(); await by.done(); return { press: await press, runs: w.runs(HOUR), held: w.held() };
  });
  const [v, redV] = await Promise.all([waits(), waits(require(copy(HF, 'not-waited', ['const settled = async (key) => { if (settingsSettled) await settingsSettled(key); };', 'const settled = async () => { };'])))]);
  ok(J(v) === J({ press: 'moved', runs: 45, held: 'no hold' }), 'a press that meets a change by hand on its way waits for it: the card is told that the value has moved, and nothing goes back over it', v);
  ok(redV.press === 'taken' && redV.held === '60 then 30', 'RED (not waited for): the raise is laid over the owner\'s 45, and will go back to 30', redV);
  // …and the other way round: another row's change lands while the raise is on its way behind it. The row holds its old value still, and nobody's hand was on it
  const under = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); w.hold(); const bell = w.patch({ [BELL]: false }); await w.inHand(); const press = up(w, 60, 30); await some();
    w.next(); await bell.done(); await some(); w.lift(); const p = await press; w.takes(); await w.over(); return `${p}: ${w.runs(HOUR)}, ${w.held()}`;
  }), un = await Promise.all([under(), under(require(copy(HF, 'judged-under-its-act', ['if (turns.has(key)) continue; ', ''])))]);
  ok(un[0] === 'taken: 60, 60 then 30' && un[1].endsWith(': 60, no hold'), 'another row lands while a raise waits for the disk: the hold stands (RED, judged at that landing: taken for a change by hand, the limit is raised and nothing takes it back)', un);
  // another row's change is in the disk's hands when «End now» is pressed, and the owner sets the limit by hand right behind: that is the later word, and nobody waits for the other row
  const beside = H.leg(async (P) => {
    const w = raised(HOLDS, { P }); await w.h.start(); await up(w, 60, 30); w.hold(); const bell = w.patch({ [BELL]: false }); await w.inHand(); let free = false; w.r.settingsSettled(HOUR).then(() => { free = true; });
    await some(); const waited = free ? 'nobody waits' : 'waits', back = w.h.end(HOUR); await some(); const by = w.patch({ [HOUR]: 45 }); await some(); w.next(); await bell.done(); await some(); w.lift(); await back; await by.done(); w.takes(); await w.over(); await some(); return `${waited}: ${w.runs(HOUR)}, ${w.disk()[HOUR]} on the disk, ${w.held()}`;
  }), ROW = 'router.settingsSettled = async (key) => { while (nextSettings()[key] !== readSettings()[key]) await new Promise((r) => _settledWaits.push(r)); };';
  const be = await Promise.all([beside(), beside(copy(PF, 'the-last-at-the-call', [ROW, 'router.settingsSettled = async () => { const last = _settingsActs[_settingsActs.length - 1]; while (last && _settingsActs.includes(last)) await new Promise((r) => _settledWaits.push(r)); };']))]);
  ok(be[0] === 'nobody waits: 45, 45 on the disk, no hold' && be[1] === 'waits: 30, 30 on the disk, no hold', 'the owner\'s own 45, set while the raise goes back beside another row\'s save, stands (RED, the return waits for that save instead of for its own row: it writes 30 over the 45)', be);
  // a page's copy that was made while the limit stood raised, saved while the return is on its way
  const stale = H.leg(async (P) => {
    const w = raised(HOLDS, { P }); await w.h.start(); await up(w, 60, 30); w.hold(); const back = w.h.end(HOUR); await w.inHand();
    const b = w.ask('post', '/api/settings', { [THEME]: 'dark', [HOUR]: 60 }, { ...PERSON, 'x-settings-rows': THEME }); await turn(); w.lift(); await back; await b.done(); await some(); return `${w.runs()} ${w.runs(HOUR)}, ${w.held()}`;
  }), st = await Promise.all([stale(), stale(copy(PF, 'the-raise-comes-back', ['const data = laidOnNext(req, sent);', 'const data = sent;']))]);
  ok(st[0] === 'dark 30, no hold' && st[1] === 'dark 60, no hold', 'a theme saved from a page that still shows the raised limit, while it goes back: it is back (RED, the whole copy is the change: raised again, with nothing to take it back)', st);
  // the first hold's moment comes while a second press is being saved: the row has a new moment by the time it is looked at
  const moment = H.leg(async (L) => {
    const w = raised(L); await w.h.start(); await up(w, 60, 30); const old = w.timer(), go = w.saves(), press = up(w, 90, 60, LATER); await some(); w.at(NOW + 3600e3 + 1); old(); await some(); go();
    const p = await press; await some(); await w.over(); await some(); return `${p}: ${w.runs(HOUR)}, ${w.held()}`;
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
    const w = raised(L, { bound: 200 }), other = path.join(w.g.data, 'other.json'); await w.h.start();
    w.g.W.dirty(other, { name: 'user-todos.write', urgent: true, produce: () => '{}' }); await until(() => fs.existsSync(other), 'the writer\'s thread to run');   // (the bound of this world is for the disk, not for the thread's own start)
    const first = await up(w, 60, 30); if (first !== 'taken') throw new Error(`the harness: the first raise is ${first}`); w.hold(); const p = await up(w, 90, 60, LATER);
    fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), w.bytes()); const n = raised(L, { dir: w.g.dir }); await n.h.start(); const l = n.h.list().map((x) => `${x.value} for ${(x.untilAt - NOW) / 3600e3} h`).join(); w.lift(); w.takes(); return `${p}, ${n.runs(HOUR)}: ${l}`;
  }), se = await Promise.all([second(HOLDS), second(require(copy(HF, 'the-new-moment-stays', ['if (NUM(h.pendingUntil) != null) h.untilAt = h.pendingUntil;', ''])))]);
  ok(se[0] === 'write-failed, 60: 60 for 1 h' && se[1] === 'write-failed, 60: 60 for 2 h', 'a second press that never landed, and a start behind it: the first raise ends when it was to end (RED: it stands till the moment of the press that was refused)', se);
  // «End now» while the settings cannot be read: owed, and paid at the lift, though its moment is far off
  const ended = H.leg(async (L) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: LATER, at: NOW } } }));
    await w.h.start(); const e = (await w.h.end(HOUR)).code, due = (w.kept().untilAt ?? LATER) <= NOW ? 'due' : 'not due'; let read = false; w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { read = true; }); fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); await until(() => read, 'the settings to be read again');
    await some(); w.takes(); await w.over(); await some(); return `${e}, on record ${due}: ${w.runs(HOUR)}, ${w.disk()[HOUR]} on the disk, ${w.held()}`;
  }), ending = Promise.all([ended(HOLDS), ended(require(copy(HF, 'only-in-memory', ["if (why === 'end') { h.untilAt = now(); ", 'if (false) { '])))]);
  // a row that a lift put back, while the disk refuses to write it: the hold stays till the file has it, and is what a new press replaces
  const lifted = async (L) => {
    const w = raised(L, { unread: true }); fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: NOW - 1, at: NOW - 3600e3 } } }));
    await w.h.start(); await w.h.returnHold(HOUR, 'moment'); let read = false; w.r.onSettingsLift(() => w.h.atLift()); w.r.onSettingsLift(() => { read = true; });
    w.refuses(true); fs.rmdirSync(w.F); fs.writeFileSync(w.F, J({ [HOUR]: 60 })); await until(() => read, 'the settings to be read again'); await some(); await w.over(); await some(); return w;
  };
  const pressed = H.leg(async (L) => {
    const w = await lifted(L), old = w.timer(), then = `${w.runs(HOUR)}, ${w.held()}`, no = `${await up(w, 90, 30, LATER)}, ${w.held()}`;
    fs.writeFileSync(path.join(w.g.data, 'setting-holds.json'), w.bytes()); const n = raised(HOLDS, { dir: w.g.dir }); await n.h.start(); const next = `${n.runs(HOUR)}, ${n.held()}, ${n.back()}`;
    w.takes(); await w.r.settingsOnDisk(); await some(); const p = await up(w, 90, 30, LATER); old(); await some(); await w.over(); await some(); return `${then} | ${no} | ${next} | ${p}: ${w.runs(HOUR)}, ${w.held()}`;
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

  console.log('J a start reads the file again while a raise is on its way back');
  // the raise's moment passed while the hub was down, and the start comes to its migrations, which write settings.json themselves, before the writer has asked for the return's bytes. `order`: the calls of server.js
  const read = H.leg(async (P, order) => {
    const dir = H.folder('start'), data = path.join(dir, 'data'), F = path.join(data, FILE); fs.mkdirSync(data, { recursive: true }); fs.writeFileSync(F, J({ [THEME]: 'light', [HOUR]: 60 })); fs.writeFileSync(path.join(data, 'setting-holds.json'), J({ v: 1, holds: { [HOUR]: { key: HOUR, value: 60, before: 30, untilAt: NOW - 1, at: NOW - 3600e3 } } }));
    const w = raised(HOLDS, { P, dir }); await w.h.start(); w.timer()();   // (due at once: its timer is the suite's)
    for (let k = 0; k < 50 && w.r.nextSettings()[HOUR] !== 30; k++) await null;   // …and all that follows is one step of the loop: the writer makes no bytes in it
    if (w.r.nextSettings()[HOUR] !== 30 || w.runs(HOUR) !== 60) throw new Error('the harness: the return is not on its way');
    if (order.includes('over')) w.r.settingsOver();
    fs.writeFileSync(F, J({ ...JSON.parse(fs.readFileSync(F, 'utf8')), [BELL]: false })); w.r.reloadSettings(); await some(); w.takes(); await some();
    const at = `${w.runs(HOUR)}, ${w.held()}`; let p = 'no answer'; up(w, 90, w.runs(HOUR), LATER).then((x) => { p = x; }); await some(20); w.takes(); await some(20);
    return `${at} | ${p}: ${w.runs(HOUR)}, ${w.held()} | ${w.disk()[BELL] === false ? 'the migration\'s row stands' : 'the migration is lost'}`;
  }), READ = ['    if (_settingsActs.length) settingsRefused(_settingsActs[0]);\n    // B-225b R12', '    // B-225b R12'], BELT = ['settingsHold.after(() => settingsRefused(act), { press });', 'settingsHold.after((ok) => { if (!ok) settingsRefused(act); }, { press });'];
  const at = await Promise.all([read(undefined, 'over, read'), read(undefined, 'read'), read(copy(PF, 'the-belt-alone', READ), 'read'), read(copy(PF, 'neither-landed-nor-refused', READ, BELT), 'read')]);
  ok(at[0] === '30, no hold | taken: 90, 90 then 30 | the migration\'s row stands', 'what waits is on the disk before the migrations write: the limit is back, a new press is answered, and what the migration wrote stands', at[0]);
  ok(at[1] === '60, 60 then 30 | taken: 90, 90 then 30 | the migration\'s row stands' && at[2] === at[1], 'read again over a return that waits: refused (it is tried again in a minute, and the hold stands), the next press is answered; and so by the writer\'s answer alone', at.slice(1, 3));
  ok(at[3].startsWith('60, 60 then 30 | no answer: 60, '), 'RED (neither landed nor refused): the limit stays raised, and every later press on it waits for ever', at[3]);
  ok(/persistenceRouter\.settingsOver\?\.\(\); bootTrace\.step\('migrations'/.test(srcOf('server.js')), 'server.js: what waits is over before the migrations run');
}

console.log('K the ceilings on turns nobody typed');
{
  const A = R('src/spend-authorizer.js'), SG = R('src/server/spend-guard.js'), ME = { key: 'sub-a', name: 'A' };
  const scene = H.leg(async (P) => {
    const w = world({ P }), none = () => 0, told = [], off = SG.onLimitsWritten((was, now) => told.push(`${was && was.perIdentityHour} to ${now && now.perIdentityHour}`));
    // the hub's guard, over this hub's settings: `ceilingOf` as server.js hands it
    const g = SG.create({ dataDir: w.g.data, writer: w.g.W, log: none, schedule: none, unschedule: none, lockSchedule: none, lockUnschedule: none, serverSetting: (k) => w.r.readSettings()[k], ceilingOf: (k) => w.r.ceilingOf(k) });
    const ask = () => { const v = g.authorize({ reason: 'auto-resume', identity: ME }); return v.ok ? 'goes' : v.why === 'hour-cap' ? 'held' : v.why; };
    const may = () => { const v = ask(); if (v !== 'ledger-unwritten') return v; SG.noteGateWait(v); g.flush(); return ask(); };   // (the guard's own record of its turns is on the disk first, src/server/spend-guard.js: no part of this scene)
    const at = (a) => `${said(a.r)}, ${may()}, page ${w.runs(HOUR)}, told ${told.splice(0).join() || 'nothing'}`, out = { before: may() };
    try {
      w.hold(); let a = w.patch({ [HOUR]: 0 }); await w.inHand(); await turn(); out.lowered = at(a); w.lift(); await a.done(); out.landed = at(a);
      w.hold(); a = w.patch({ [HOUR]: 40 }); await w.inHand(); await turn(); out.raised = at(a); w.lift(); await a.done(); out.thenLanded = at(a);
      w.hold(); a = w.patch({ [HOUR]: 0 }); await w.inHand(); const b = w.patch({ [HOUR]: 50 }); await turn(); await turn(); out.both = at(b); w.refuses(true); w.lift(); await a.done(); await b.done(); out.refused = at(b);
      w.takes(); w.refuses(true); a = w.patch({ [HOUR]: 900 }); await a.done(); out.raiseRefused = at(a);
    } finally { off(); w.takes(); }
    return out;
  });
  const s = await scene();
  ok(J([s.before, s.lowered, s.landed]) === J(['goes', 'no answer yet, held, page 30, told 30 to 0', 'saved, held, page 0, told nothing']), 'a limit set to 0: from the press on nothing goes, though the page shows the 30 that is in force; the guard is told at the press (what waits in a program is judged again), and not once more at the landing', s);
  ok(J([s.raised, s.thenLanded]) === J(['no answer yet, held, page 0, told nothing', 'saved, goes, page 40, told 0 to 40']), 'raised to 40: nothing goes before it is on the disk; told once, at the landing', s);
  ok(J([s.both, s.refused, s.raiseRefused]) === J(['no answer yet, held, page 40, told 40 to 0', '503 settings_not_written, goes, page 40, told 0 to 40', '503 settings_not_written, goes, page 40, told nothing']), 'a stricter and a looser one on their way: the stricter counts. Refused, the old one counts again, and the guard is told so; a raise that is refused moved nothing', s);
  const red = await scene(copy(PF, 'only-what-is-in-force', ['router.ceilingOf = (key) => _settingsActs.reduce(', 'router.ceilingOf = (key) => [].reduce(']));
  ok(red.lowered === 'no answer yet, goes, page 30, told nothing', 'RED (what is in force alone): between the press and the disk a turn goes that the owner has just forbidden', red);
  const deaf = [await scene(copy(PF, 'not-told-at-the-press', ['_settingsActs.push(act); tellGuard(was); }', '_settingsActs.push(act); }'])), await scene(copy(PF, 'not-told-at-the-refusal', ['the settings in force stay`);\n    tellGuard(was);', 'the settings in force stay`);']))];   // (one behind the other: who listens to the guard's word hears every hub of this process)
  ok(deaf[0].lowered === 'no answer yet, held, page 30, told nothing' && deaf[0].landed === 'saved, held, page 0, told nothing', 'RED (not told at the press): the guard counts the 0 and is never told, so a message that waits behind a running turn goes', deaf[0]);
  ok(deaf[1].refused === '503 settings_not_written, goes, page 40, told nothing', 'RED (not told at the refusal): the old limit counts again and nobody looks again', deaf[1]);
  // one ceiling of two: what they let go, not how they are written
  const less = [[30, 5], [5, 30], [30, ''], ['', 30], [undefined, 900], [900, undefined], [30, '30'], [undefined, 30]].map(([a, b]) => J(A.stricterCap(HOUR, a, b)) || 'the default').join(' ');
  ok(less === '5 5 "" "" the default the default 30 the default' && A.stricterCap(THEME, 'dark', 'light') === 'dark', 'the stricter of two: the lower number, a cap with no number (nothing goes), the default by its own number; alike, and for any other row, the one in force', less);
  ok(/serverSetting: \(\.\.\.a\) => serverSetting\(\.\.\.a\), ceilingOf: \(k\) => persistenceRouter\.ceilingOf\(k\),/.test(srcOf('server.js')) && /create\(\{\n  dataDir: path\.join\(rootDir, 'data'\),\n  serverSetting, ceilingOf,/.test(srcOf('src/server/usage-pool-engine.js')), 'the hub hands its guard that reader');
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

{
  // the lines of the hub itself: the voice engine's handle on its plugin, and the doors' answer to a refusal
  const wire = srcOf(WF), cut = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`the harness: «${a}» is not in the wiring`); return t.slice(i + a.length, j); };
  const HANDLE = cut(wire, "droplineTeach = require('./voice-teach-engine.js').create({ client: dropline, plugin: ", ', userTodos, ledgerFile'), line = (n) => `const ${n} = ${cut(wire, `const ${n} = `, '\n')}`;
  const refusal = new Function('refusalOf', `${line('heldOf')}\n${line('pluginRefusal')}\nreturn pluginRefusal;`)(R('src/plugins/program-land.js').refusalOf);
  const hub = ({ handle = HANDLE, PM = PluginManager } = {}) => {
    let voice = null; const w = world({ stored: { 'plugin.voice-input.autoProjects': ['/a', '/b', '/c'] } });
    const pm = new PM({ dataDir: w.g.data, broadcast: () => { }, voiceBind: (v) => { voice = v; }, settings: { read: () => w.r.readSettings(), next: () => w.r.nextSettings(), patch: (p) => w.r.patchSettings(p), patchNow: (p) => w.r.patchSettingsNow(p) } });
    const teach = R('src/server/voice-teach-engine.js').create({ client: {}, plugin: new Function('voicePlugin', `return ${handle};`)(voice), log: quiet }); return Object.assign(w, { pm, teach });
  };
  /** two changes a moment apart, the first in the disk's hands when the second comes */
  const two = async (w, one, other) => { w.hold(); const a = one(); await w.inHand(); const b = other(); await turn(); w.lift(); const r = [await a, await b]; w.takes(); return r; };
  const folders = H.leg(async (handle) => { const w = hub({ handle }), r = await two(w, () => w.teach.setSettings({ autoProject: { cwd: '/a', on: false } }), () => w.teach.setSettings({ autoProject: { cwd: '/b', on: false } })); return `${r[1].settings.autoProjects} said, ${w.disk()['plugin.voice-input.autoProjects']} on the disk`; });
  const fo = await Promise.all([folders(), folders(anchored(HANDLE, 'settings: (o) => voicePlugin.settings(o)', 'settings: () => voicePlugin.settings()', 'the-argument-dropped'))]);
  ok(fo[0] === '/c said, /c on the disk' && fo[1] === '/a,/c said, /a,/c on the disk', 'two automatic folders of the voice plugin switched off a moment apart, through the hub\'s own line: both are off (RED, that line drops «with what is on its way»: the first is on again)', fo);
  const llm = H.leg(async (PM) => { const w = hub({ PM }), r = await two(w, () => w.pm.setConfig('llm', { threshold: 0.9 }), () => w.pm.setConfig('llm', { learn: false })); return `${r[1].config.threshold} ${r[1].config.learn}`; });
  const ll = await Promise.all([llm(), llm(require(copy('src/plugins.js', 'plugins-in-force', ['next && this._settings.next ? this._settings.next()', 'false ? this._settings.next()'])).PluginManager)]);
  ok(ll[0] === '0.9 false' && ll[1] !== '0.9 false' && ll[1].endsWith(' false'), 'two changes of the LLM plugin through its old door, a moment apart: both stand (RED, the second starts from what is in force: the first is gone)', ll);
  const doors = await H.leg(async () => {
    const w = hub(), out = [];
    for (const act of [() => w.pm.setMode('tailscale', 'userspace'), () => w.pm.setConfig('voice-input', { language: 'en' }), () => w.pm.setConfig('voice-input', { language: 'no such' })]) { w.takes(); w.refuses(true); const a = {}, res = { status(c) { a.status = c; return res; }, json(b) { a.body = b; } }; try { await act(); a.status = 200; } catch (e) { refusal(res, e); } out.push(`${a.status} ${(a.body || {}).code || 'no code'}`); }
    w.takes(); return out.join(', ');
  })();
  const unread = await H.leg(async () => { const n = world({ unread: true }), a = {}; try { n.r.patchSettings({ [THEME]: 'dark' }); } catch (e) { refusal({ status() { return this; }, json(b) { a.b = b; } }, e); } return `${a.b.code} ${a.b.held && a.b.held.file}`; })();
  ok(unread === 'store_unread settings.json', '…and one that is refused because the settings cannot be read names that file: the page says which it is', unread);
  ok(doors === '503 settings_not_written, 503 settings_not_written, 400 no code' && ['mode', 'config'].every((v) => cut(wire, `app.post('/api/plugins/:id/${v}', `, '\n});').trimEnd().endsWith('catch (e) { pluginRefusal(res, e); }')), 'the mode\'s door and the config\'s answer a change that the disk refused alike: 503, by its code; a value that is none is a 400', doors);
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
{
  // an import that breaks off at the Task Groups, behind its settings: its answer waits for their landing as every other end of an import does
  const groups = () => ({ importBundle() { throw Object.assign(new Error('a fault of the groups'), { code: 'ESTANDIN' }); } });
  const file = { app: 'vibespace-config', sections: { settings: { [THEME]: 'imported' }, tasks: { groups: [] } } }, body = { file, sections: ['settings', 'tasks'] };
  const tells = (w, a) => ({ answer: said(a.r), applied: J(a.r.body.applied || []), not: J(a.r.body.notImported || []), says: /a fault of the groups; the settings section was not imported/.test(a.r.body.error || ''), runs: w.runs() });
  const broken = H.leg(async (P) => {
    const w = world({ P, getTasks: groups }); w.hold();
    const a = w.ask('post', '/api/config/import', body); await w.inHand(); await turn(); const early = said(a.r);
    w.lift(); await a.done(); const taken = tells(w, a); await w.over();
    const x = world({ P, getTasks: groups }); x.refuses(true); const b = x.ask('post', '/api/config/import', body); await b.done(); const refused = tells(x, b); x.takes();
    return { early, taken, refused };
  });
  const [s, red] = await Promise.all([broken(), broken(copy(PF, 'thrown-at-once', ['      landingsNow = movedOf;\n', '']))]);
  ok(J(s) === J({ early: 'no answer yet', taken: { answer: '500 ESTANDIN', applied: J(['settings']), not: '[]', says: false, runs: 'imported' }, refused: { answer: '500 ESTANDIN', applied: '[]', not: J(['settings']), says: true, runs: 'light' } }), 'an import that breaks off behind its settings is answered once they are on the disk and in force; refused by the disk, they are named as not imported', s);
  ok(red.early === '500 ESTANDIN' && red.refused.applied === J(['settings']) && red.refused.runs === 'light', 'RED (answered at the break): the settings are named as imported, and the hub never takes them', red);
}
{
  // a change that is refused at the call never lands, so nobody waits for it
  const s = await H.leg(async () => {
    const w = world({ stored: null }); fs.writeFileSync(w.F, J({ [THEME]: 'put there by hand' }));
    const a = w.ask('post', '/api/config/import', { file: { app: 'vibespace-config', sections: { settings: { [THEME]: 'imported' } } }, sections: ['settings'] }); await a.done();
    return { code: a.r.body.code, applied: J(a.r.body.applied || []), disk: w.disk()[THEME] };
  })();
  ok(J(s) === J({ code: 'store_appeared', applied: '[]', disk: 'put there by hand' }), 'settings refused at the call itself (a file stands where the start found none) are answered by name at once', s);
}

console.log('L the drive with the data says nothing (row B-574d (c), 主开发 r19493)');
{
  const scene = H.leg(async (P) => {
    const BOUND = 2500, w = world({ P, bound: BOUND }); w.g.W.onDrive({ dir: w.g.data, silent: () => true, look() { } }); w.hold();
    const t = Date.now(), a = w.patch({ [THEME]: 'dark' }); await w.inHand(); await a.done();
    const no = { answer: said(a.r), soon: Date.now() - t < BOUND / 2, runs: w.runs(), told: w.told(), hooks: w.hooks.length, unsaved: (w.g.W.notTaken(w.g.data) || { files: 0 }).files };
    w.takes(); await until(() => !w.g.W.pending(w.F), 'the settings in force to be on the disk');
    return { no, disk: w.disk()[THEME], runs: w.runs() };
  });
  const [s, red] = await Promise.all([scene(), scene(copy(PF, 'no-press', ['settingsHold.after(() => settingsRefused(act), { press });', 'settingsHold.after(() => settingsRefused(act));']))]);
  ok(J(s.no) === J({ answer: '503 settings_not_written', soon: true, runs: 'light', told: 0, hooks: 0, unsaved: 0 }), 'a setting pressed while the drive is silent: the person hears within seconds that it is not saved, it was never in force, and nothing counts as kept and owed, for it was taken back', s.no);
  ok(s.disk === 'light' && s.runs === 'light', 'the write that was on its way lands late: what is in force is written over it, so nothing comes back that was said to be not saved', s);
  ok(red.no.soon === false, 'RED (the door asks as it did): the person waits for the writer\'s whole bound', red.no);
  // a change of the hub's own waits already, for its own bound: the page's press that was laid on it ends, and takes nothing of it along
  const two = H.leg(async (P) => {
    const w = world({ P, bound: 5000 }); w.g.W.onDrive({ dir: w.g.data, silent: () => true, look() { } }); w.hold(); let own = 'waits'; w.r.patchSettings({ [BELL]: false }).then(() => { own = 'saved'; }, () => { own = 'refused'; }); await w.inHand();
    const a = w.patch({ [THEME]: 'dark' }); await a.done(); const at = [said(a.r), own]; w.takes(); await until(() => own !== 'waits' && !w.g.W.pending(w.F), 'the hub\'s own change to be over');
    return { at, own, runs: [w.runs(), w.runs(BELL)], disk: [w.disk()[THEME], w.disk()[BELL]] };
  });
  const [t, all] = await Promise.all([two(), two(copy(PF, 'refuses-all', ['_settingsActs.splice(_settingsActs.indexOf(act))', '_settingsActs.splice(0)']))]);
  ok(J(t) === J({ at: ['503 settings_not_written', 'waits'], own: 'saved', runs: ['light', false], disk: ['light', false] }), 'the hub\'s own change waits on and lands; the page\'s is refused alone', t);
  ok(all.own === 'refused', 'RED (a refusal takes every change along): the hub\'s own change is refused after three seconds, though it asked for its whole bound', all);
}

clearInterval(OPEN); H.over();
report();
