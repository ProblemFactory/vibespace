'use strict';
/**
 * A PLUGIN SAYS BY ITSELF THAT IT HAS A NEW VERSION (row B-44c1, 主开发 r18549 / r18553) — ORCH: the look, its record, its hour.
 * What counts as new is PURE src/plugin-news.js; the requests and the package are the installer's (src/server/plugin-install.js, the one place
 * that asks a git host or GitHub, with the credential as the Plugin Git Test has it).
 *   WHEN. Once a day at a wandering hour (20 to 28 hours after the last look, `nextAt` kept in the store: many restarts in a day make no more
 *     looks); after a start never before the boot's own work (START_MS and a little more); when a person opens the plugin list and the last look is over an
 *     hour old; on a press. ONE look at a time (a press during one waits for it), one plugin after another. The setting plugins.lookForUpdates
 *     off, or settings that cannot be read: no look by itself, a press still looks.
 *   WHAT IT COSTS. Git: one `ls-remote`, nothing fetched. A release: GitHub's list, once. A folder: its manifest. Only an answer that is new
 *     here is followed by a read of that package (staged, judged, thrown away): the person is told a version, never a commit.
 *   A VERSION THAT CANNOT BE USED HERE HIDES NO GOOD ONE UNDER IT (B-5e72): a package that is refused (too large, no manifest, another plugin), one that
 *     needs a newer VibeSpace, one whose kernel.json names no kernel for this computer is PASSED OVER, and the next version below it that is still above
 *     the installed one is read, READS packages a look at most. What was passed over is remembered by its commit or its release's file, with the VibeSpace
 *     and the kind of computer that judged it, and not fetched again; another VibeSpace judges them anew, one at each look, in turn, after what
 *     nobody has read yet. The row and the dialog
 *     say which version is offered, and why not the higher one (`over`). An Update takes the same one (`target`). A branch has its tip alone.
 *   A LOOK THAT FAILS is written on that plugin and said on its row, nowhere else; what an earlier look found stays. For a LOCKED VAULT alone
 *     (every start locks it) the look runs again when the vault opens: once, a few minutes later, those plugins one after another.
 *   «FOR YOU» hears of a new version ONCE (`told`; src/server/plugin-for-you.js), and of its end. Other content under the same number, a version
 *     that needs a newer VibeSpace, a look that failed: the row alone. A person who closed the item is not asked again about that version.
 *   THE RECORD is `news` of data/plugin-registry.json (the loader's store, its hold and its writer): {nextAt, at, by: {id: {at, code, why, have,
 *     found, passed, skip, told}}}. Of a package it holds the version, and in `why` what a refusal said of it: the notes are read when the dialog opens. `have` is the package the
 *     look compared with: once another one is installed, what was found is nothing.
 */
const N = require('../plugin-news.js');
const { releaseOrder } = require('../cli-copies.js');   // semver's order (PURE)

const START_MS = 12 * 60e3, START_SPAN = 8 * 60e3;   // the first look after a start
const VAULT_MS = 2 * 60e3, VAULT_SPAN = 3 * 60e3;    // …and after the vault opened
const LOCKED = 'vault-locked';
const READS = 4, OFFERS = 20;   // packages one look (or one dialog) reads of a plugin at most: the next look goes on from there; the versions above it that are looked at at all

function create({ news, save, held = () => false, ids, installed, asks, on = () => true, changed = () => { }, items = null, hostTooOld = () => false, hostVersion = null, more = async () => ({}), kernelBar = async () => null, log = console, now = Date.now, rand = Math.random,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clearTimer = clearTimeout } = {}) {
  let running = null, timer = null, vaultTimer = null, stopped = false;
  const entry = (id) => { const by = news().by; return Object.prototype.hasOwnProperty.call(by, id) ? by[id] : null; };
  /** what stands there now: {inst, version, id, broken} (`id` = its content, else its commit; `broken` = its manifest does not read: the next version may) | null */
  const haveOf = (id) => { const p = installed(id); return p ? { ...p, id: (p.inst && (p.inst.contentHash || p.inst.sha)) || p.version } : null; };
  const idOf = (pkg) => pkg.contentHash || pkg.sha || pkg.version;
  const said = (have) => (have.broken ? '?' : have.version);

  const another = (pkg, id) => Object.assign(new Error(`the package at its source is "${pkg.id}" now, not "${id}"`), { status: 409, code: 'another_plugin' });
  const codeOf = (e) => (e && e.whyCode === LOCKED ? LOCKED : String((e && e.code) || 'failed').slice(0, 60)), whyOf = (e) => String((e && e.message) || e).slice(0, 300);
  /** a source that gave no answer → what is written down: why; what an earlier look found and passed over stays, and what this one passed over before it failed */
  function failedOf(e, id, have) {
    const was = entry(id), same = was && was.have === have.id ? was : {}, now_ = passedOf(e), passed = [...now_, ...passedOf(was).filter((p) => !now_.some((x) => x.mark === p.mark))];
    return { at: now(), code: codeOf(e), why: whyOf(e), found: same.found || null, ...(passed.length ? { passed } : {}) };
  }
  /** …and what a look or the dialog found: `passed` = what stands above it and cannot be used here, the highest first. Nothing found and the highest one refused: that is
   *  this plugin's failure, and nothing an earlier look found is told any more, for an Update takes what stands there now */
  function notedOf(found, passed) {
    const top = !found && passed[0]; return { at: now(), ...(top && top.code !== 'needs' ? { code: top.code, why: top.why } : {}), found, ...(passed.length ? { passed } : {}) };
  }

  // ── which of the versions above the installed one can be used here ──
  const ON = `${process.platform}-${process.arch}`, tooNew = (p) => !!p.needs && hostTooOld(p.needs);
  const passedOf = (e) => (e && Array.isArray(e.passed) ? e.passed : []);   // (a record of packages at the source: it holds whatever is installed by now)
  /** one that was passed over (`on` = the computer, `by` = the VibeSpace that judged it): does its reason still hold? */
  const stands = (p) => p.on === ON && (p.code === 'needs' ? tooNew(p) : p.code === 'build_platform_unsupported' || p.by === hostVersion);
  /** …passed over for a newer VibeSpace alone, and this one is new enough by now: it is offered */
  const opens = (p) => p.code === 'needs' && p.on === ON && !tooNew(p) && !p.form;
  /** what stands at the source above the installed package, the highest first → [{key, mark, version, inst, more}]: `key` = as what it is found, `mark` = what tells this very
   *  package from another under its name, `version` = its tag's (a branch has none), `inst` = what is asked for it. Throws the refusal, by its code */
  async function offers({ inst }) {
    if (inst.source === 'git') {
      const refs = N.parseRefs(await asks.refs(inst, N.refPatterns(inst.ref))), n = N.refNews(inst, refs), versionOf = (ref) => (refs.has(`refs/tags/${ref}`) ? (N.tagVersion(ref) || {}).version : undefined);
      if (n.gone) throw Object.assign(new Error(`the repository has no ${inst.ref ? `ref ${inst.ref}` : 'default branch'} any more`), { status: 400, code: 'plugin_git_ref_missing' });
      return (n.to ? [n.to, ...n.below] : []).slice(0, OFFERS).map((x) => ({ key: x.sha, mark: x.sha, version: versionOf(x.ref), inst: { ...inst, ref: x.ref }, more: { ref: x.ref } }));
    }
    const m = /^([^@]+)@(.+)$/.exec(inst.value), l = inst.source === 'github-release' && m ? N.newerReleases(await asks.releases(m[1]), m[2]) : [];
    return l.slice(0, OFFERS).map((r) => ({ key: r.tag_name, mark: N.releaseKey(r), version: (N.tagVersion(r.tag_name) || {}).version, inst: { ...inst, value: `${m[1]}@${r.tag_name}` }, more: { tag: r.tag_name } }));
  }
  /** has its source more than one version to offer? (a branch, a folder, a commit: no) */
  const many = (inst) => (inst.source === 'git' ? !!N.tagVersion(inst.ref) : inst.source === 'github-release');
  const told = (o, pkg) => ({ key: pkg.sha || o.key || pkg.tag || pkg.version, id: idOf(pkg), version: pkg.version, needs: pkg.needs || null, ...o.more, on: ON, mark: pkg.sha || o.mark || pkg.tag || pkg.version });   // (its own commit: the branch may have moved on in between)
  /** what keeps a package from being used here → {code, …} | null. Its kernel first: what waits for a newer VibeSpace alone is offered once that is there. A kernel in a form that
   *  this VibeSpace does not know, of a package for a newer one: that one will know it, and judges it then (`form`) */
  async function barOf(id, pkg) {
    const k = await kernelBar(id, pkg.kernel), needs = tooNew(pkg);
    return needs && (!k || k.code === 'browser_engine_protocol') ? { code: 'needs', ...(k ? { form: true } : {}) } : k;
  }
  /** a package that was refused for a manifest that is not valid here, and that names a newer VibeSpace itself: that one may know what it holds → {id, version, needs} | null */
  const laterOf = (id, e) => (e && e.of && e.of.id === id && tooNew(e.of) ? e.of : null);
  /** ONE package read and judged → {o, pkg, no}: `no` = why it is passed over | null; one that was refused: {o, no, err}. A source that gave none throws. `passing`: the host
   *  answered, but not with this very file: passed over now, asked for again at the next look (`by` false) */
  async function judge(id, o, read) {
    try {
      const pkg = await read(o.inst); if (pkg.id !== id) throw Object.assign(another(pkg, id), { unfit: true });
      const bar = await barOf(id, pkg), f = told(o, pkg); return { o, pkg, no: bar && { ...f, mark: o.mark || f.mark, by: hostVersion, ...bar } };
    } catch (e) { if (!(e && (e.unfit || e.passing))) throw e; const of = laterOf(id, e);
      return { o, err: e, no: { mark: o.mark, version: o.version, on: ON, by: e.unfit ? hostVersion : false, ...(of ? { key: o.key, version: of.version, needs: of.needs, code: 'needs', form: true } : { code: codeOf(e) }), why: whyOf(e) } }; }
  }
  const foundOf = ({ by, code, why, tried, ...f }) => f;

  /** ONE plugin's source asked → {found | null, passed: what stands above it and cannot be used here, at: where `found` stands, all: what the source offers, got: what was read
   *  just now, by its mark, unread: is there one that nobody has read?} | throws the refusal, by its code. `open` = the dialog's reader:
   *  the one that would be offered is read again by it, and one that turns out to be of no use here is passed over like any other */
  async function ask(id, have, was, open = null) {
    const read = open || asks.read;
    if (have.inst.source === 'path') {
      const m = await asks.manifestAt(have.inst.value).catch((e) => { const of = laterOf(id, e); if (!of) throw e; return { ...of, form: true }; }); if (m.id !== id) throw another(m, id);
      const n = N.folderNews(have, m), bar = n && await barOf(id, m); return { all: [], got: new Map(), found: bar ? null : n, passed: bar ? [{ ...n, mark: n.key, on: ON, by: hostVersion, ...bar, ...(m.form ? { form: true } : {}) }] : [] };
    }
    const all = await offers(have), before = passedOf(was).map((p) => (p.code === 'build_platform_unsupported' && was.have !== have.id ? { ...p, on: null } : p));   // (another package of it stands here now, and may run its owner's program: judged anew)
    const f = was && was.have === have.id && was.found && was.found.on === ON ? was.found : null, passed = [], got = new Map(); let found = null, at = null, reads = 0, unread = false;
    const one = async (o) => { reads++; const r = await judge(id, o, read); got.set(o.mark, r); return r; };
    // down the versions: what is known counts as it was judged, what nobody has read is read
    for (const o of all) {
      const known = [...passed, ...before].find((p) => p.mark === o.mark), good = known ? opens(known) && foundOf(known) : f && f.mark === o.mark && f;
      if (known && !good) { if (!passed.includes(known)) passed.push(known); continue; }
      if (good && tooNew(good)) { passed.push({ ...good, by: hostVersion, code: 'needs' }); continue; }
      if (good && !open) { found = good; at = o; break; }   // the same answer as last time: nothing is read again
      if (!good && reads >= READS) { unread = true; continue; }   // the next look goes on with it
      let r; try { r = await one(o); } catch (e) { throw Object.assign(e, { passed }); }
      if (!r.no) { found = told(o, r.pkg); at = o; break; }
      passed.push(r.no);
    }
    // …then ONE of those that another VibeSpace or another computer judged, or whose file was not given: the one tried longest ago, the highest first. A hub that is updated each
    // day fetches no more than that again. One that does not come changes nothing of what is known
    const due = reads < READS ? passed.filter((p) => !stands(p) && !got.has(p.mark)) : [], i = passed.indexOf(due.reduce((a, p) => ((p.tried || 0) < (a.tried || 0) ? p : a), due[0]));
    if (i >= 0) {
      passed[i] = { ...passed[i], tried: now() }; const o = all.find((x) => x.mark === passed[i].mark), r = await one(o).catch((e) => { log.log?.(`[plugins] ${id}: ${passed[i].version || 'a version'} was not judged anew (${(e && e.code) || 'failed'})`); return null; });
      if (r && r.no) passed[i] = { ...r.no, tried: now() }; else if (r) { found = told(o, r.pkg); at = o; passed.length = i; }
    }
    return { all, got, unread, at, found, passed };
  }
  async function lookAt(id) {
    const have = haveOf(id); if (!have || !N.lookOf(have.inst, have).ask) return null;
    let next;
    try { const r = await ask(id, have, entry(id)); next = notedOf(r.found, r.passed); }
    catch (e) { next = failedOf(e, id, have); }
    const still = haveOf(id); if (stopped || held() || !still || still.id !== have.id) return null;   // installed anew or removed meanwhile: this answer is about another package
    write(id, have, next); return next;
  }
  /** the answer about one plugin written down; «skip» and what was told are read NOW: a person may have pressed while the source was asked */
  function write(id, have, next) {
    const e = entry(id); news().by[id] = { have: have.id, ...(e && e.skip ? { skip: e.skip } : {}), ...(e && e.told ? { told: e.told } : {}), ...next }; settle(id);
  }
  /** «For you» beside the row: a version not told yet is said, once; where the row says no new version any more, its item goes */
  function settle(id) {
    if (!items) return;
    const e = entry(id), r = rowOf(id); if (!r || r.state !== 'new') { items.end(id); return; }
    const have = haveOf(id), what = { name: have.name, version: r.version, have: said(have), key: r.key };
    if (e.told && !(releaseOrder(r.version, e.told) > 0)) { items.retell(id, what); return; }   // told already; an item that still stands names what is there now (a branch that went on under the same number)
    if (items.tell(id, what)) e.told = r.version;
  }
  /** one look over `which`; one at a time. `daily` = it counts as the day's look */
  function look(which = null, { daily = true } = {}) {
    if (running) return running;
    if (held()) return Promise.resolve({ held: true });
    running = (async () => {
      await null;   // (`running` stands before the pages are told that a look is under way)
      const list = which || ids(), said = { asked: 0, found: 0, failed: 0 };
      changed();
      for (const id of list) { if (stopped || held()) break; const r = await lookAt(id); if (!r) continue; said.asked++; if (r.code) said.failed++; else if (r.found) said.found++; }
      if (!stopped && !held()) {
        if (daily) { news().at = now(); news().nextAt = N.nextLook(now(), rand); }
        save();
        if (said.asked) log.log?.(`[plugins] looked for new versions: ${said.asked} asked, ${said.found} with something new, ${said.failed} failed`);
      }
      return said;
    })().finally(() => { running = null; changed(); arm(); });
    return running;
  }

  // ── the hour ──
  function arm(floor = 0) {
    if (stopped) return;
    if (timer) clearTimer(timer);
    const at = Number(news().nextAt) || 0, wait = Math.max(floor, N.lookDue(at, now()) ? 0 : at - now(), 60e3);
    timer = setTimer(() => { timer = null; tick(); }, Math.min(wait, 6 * 3600e3));   // (at most six hours asleep: a machine that slept, a clock that was set)
  }
  function tick() {
    if (held() || !on()) return arm(30 * 60e3);
    if (!N.lookDue(Number(news().nextAt) || 0, now())) return arm();
    look().catch(() => { });
  }
  /** the boot: nothing is asked before its own work is done */
  function start() { arm(START_MS + Math.floor(rand() * START_SPAN)); }
  /** the vault opened: those a locked vault had kept from looking, once, a few minutes later */
  function vaultOpened() {
    if (vaultTimer || stopped) return;
    vaultTimer = setTimer(async () => {
      vaultTimer = null; if (running) await running.catch(() => { });
      const l = on() && !held() ? ids().filter((id) => (entry(id) || {}).code === LOCKED) : [];
      if (l.length) look(l, { daily: false }).catch(() => { });
    }, VAULT_MS + Math.floor(rand() * VAULT_SPAN));
  }
  /** a person's page opens the list: a look when the last one is over an hour old → is one under way? (its end is told to every page) */
  const opened = () => { if (!running && on() && !held() && N.openDue(news().at, now())) look().catch(() => { }); return !!running; };

  // ── what a page is told ──
  /** what is offered now → {f, top}: `f` = the package found, or one that was passed over while this VibeSpace was too old for it; `top` = the highest one above it that
   *  cannot be used here | null */
  function offered(e) {
    const l = passedOf(e), up = l.find(opens), f = up ? foundOf(up) : e.found, top = l.find((p) => p.code !== 'needs' || tooNew(p));
    return { f, top: top && (!f || releaseOrder(top.version, f.version) > 0) ? top : null };
  }
  const overOf = (p) => (p && p.version ? { over: { version: p.version, ...(p.code === 'needs' ? { needs: p.needs } : { code: p.code, why: p.why }) } } : {});
  /** of one plugin: {state: 'new' | 'same' | 'needs' | 'skipped' | 'cluster' | null, version, needs, key, at, code, why, over: {version, needs | code, why}: the higher one that
   *  cannot be used here} */
  function rowOf(id) {
    const have = haveOf(id); if (!have) return null;
    const none = N.lookOf(have.inst, have).none; if (none) return { state: none === 'cluster' ? 'cluster' : null, none };
    const e = entry(id); if (!e || e.have !== have.id) return { state: null };
    const { f, top } = offered(e), kind = N.standing(have, f), fail = e.code ? { code: e.code, why: e.why } : {};
    if (!f && top && top.code === 'needs') return { state: 'needs', at: e.at, ...fail, version: top.version, key: top.key, needs: top.needs };
    const state = kind !== 'new' && kind !== 'same' ? null : N.silenced(e.skip, kind, f) ? 'skipped' : tooNew(f) ? 'needs' : kind;
    return { state, at: e.at, ...fail, ...(state ? { version: f.version, key: f.key, ...(f.needs ? { needs: f.needs } : {}) } : {}), ...overOf(top) };
  }
  /** the package an Update takes now, as what is asked for it: the one that its row and its dialog name; none is known: the highest version that was not passed over; all of
   *  them were: the highest, whose refusal says why → an install record's source. Throws the refusal, by its code */
  async function target(id) {
    const have = haveOf(id); if (!have || N.lookOf(have.inst, have).none || !many(have.inst)) return have && have.inst;
    const e = entry(id) || {}, l = passedOf(e), { f } = offered(e), all = await offers(have), o = (f && all.find((x) => x.key === f.key)) || all.find((x) => !l.some((p) => p.mark === x.mark)) || all[0];
    return o ? o.inst : have.inst;
  }
  /** THE DIALOG'S FACTS: the package an Update would take now, beside the installed one. What it finds is written down as a look writes it.
   *  `state` = N.standing's word (new | same | lower | none), `unchanged` = the installed package itself.
   *  → {id, name, have, version, state, unchanged, key, print, needs, tooOld, bar: {code, why} | null (it cannot be used here for another reason), over (as on the row), notes,
   *  source, …the loader's `more`}; throws the refusal, by its code */
  async function open(id, { lang = 'en' } = {}) {
    const have = haveOf(id); if (!have) throw Object.assign(new Error(`unknown plugin "${id}"`), { status: 404, code: 'plugin_gone' });
    const none = N.lookOf(have.inst, have).none; if (none && none !== 'commit') throw Object.assign(new Error(none === 'cluster' ? 'the cluster updates this plugin' : 'this plugin takes no update from here'), { status: 409, code: none === 'cluster' ? 'updated_by_cluster' : 'no_update_here' });
    const { inst } = have, folder = inst.source === 'path', noted = (r) => { const still = haveOf(id); if (!none && !held() && still && still.id === have.id) { write(id, have, notedOf(r.found, r.passed)); save(); changed(); } };
    // first as a look does it: which one. Where none can be used here, the highest one that could be read is shown, with why; every one of them was refused: that is the answer
    const read = (x) => asks.open(x, { from: { version: have.version, ref: inst.ref, sha: inst.sha, value: inst.value }, lang });
    let r = !none && (many(inst) || folder) ? await ask(id, have, entry(id), read) : null;
    const l = r ? r.passed : [], o = r && (r.at || r.all.find((x) => l.some((p) => p.id && p.mark === x.mark)));
    const refused = (p, more = {}) => Object.assign(new Error(p.why), { status: 400, code: p.code, payload: { code: p.code, ...overOf(p), ...more } });
    if (r && !folder && !o && l.length) { noted(r); throw refused(l[0], r.unread || l.some((p) => !stands(p)) ? { again: true } : {}); }   // `again`: asked once more it may say another thing
    const got = (o && r.got.get(o.mark)) || await judge(id, o || { inst }, read); if (got.err) throw got.no.code === 'needs' ? refused(got.no) : got.err;
    const { pkg, no } = got, found = told(got.o, pkg), { key } = found, state = N.standing(have, found), fresh = state !== 'none', bar = fresh && no && no.code !== 'needs' ? { code: no.code, why: no.why } : null;
    r = r || { found: fresh && !no ? found : null, passed: fresh && no ? [no] : [] }; noted(r);
    return { id, name: have.name, have: said(have), version: pkg.version, state, unchanged: inst.source === 'git' ? !!pkg.sha && pkg.sha === inst.sha : !!pkg.contentHash && pkg.contentHash === inst.contentHash, key, print: pkg.contentHash, needs: pkg.needs, tooOld: tooNew(pkg), bar, ...overOf(r.passed.find((p) => releaseOrder(p.version, pkg.version) > 0)), skipped: (rowOf(id) || {}).state === 'skipped', ...(await more(id, pkg)), notes: pkg.notes, source: [String(inst.source === 'github-release' ? inst.value.split('@')[0] : inst.value).replace(/^https?:\/\//, '').replace(/#.*$/, '').replace(/\.git$/, ''), pkg.ref || pkg.tag, pkg.sha && pkg.sha !== pkg.ref ? pkg.sha.slice(0, 12) : null].filter(Boolean).join(' · ') };
  }
  const head = () => ({ at: Number(news().at) || null, looking: !!running, on: !!on() });
  /** «Skip this version» of exactly what the page showed; `key` null takes it back → 'ok' | 'gone': something else was found since | 'unsaved' */
  function skip(id, key) {
    const e = entry(id), was = e && e.skip, f = e ? offered(e).f : null; if (!e || (key != null && !(f && f.key === key))) return 'gone';
    if (key == null) delete e.skip; else e.skip = { version: f.version, id: f.id };
    if (!save()) { if (was) e.skip = was; else delete e.skip; return 'unsaved'; }
    settle(id); changed(); return 'ok';
  }
  const forget = (id) => { delete news().by[id]; items?.end(id); };
  function stop() { stopped = true; if (timer) clearTimer(timer); if (vaultTimer) clearTimer(vaultTimer); timer = vaultTimer = null; }
  return { look, opened, open, target, start, stop, vaultOpened, rowOf, head, skip, settle, forget, LOCKED };
}

module.exports = { create, START_MS, VAULT_MS, LOCKED };
