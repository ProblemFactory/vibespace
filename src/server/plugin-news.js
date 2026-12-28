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
 *     here is followed by ONE read of that package (staged, judged, thrown away): the person is told a version, never a commit. A package that was
 *     read and REFUSED (too large, no manifest, another plugin) is remembered by its commit or tag and by this VibeSpace's version, and not fetched again.
 *   A LOOK THAT FAILS is written on that plugin and said on its row, nowhere else; what an earlier look found stays. For a LOCKED VAULT alone
 *     (every start locks it) the look runs again when the vault opens: once, a few minutes later, those plugins one after another.
 *   «FOR YOU» hears of a new version ONCE (`told`; src/server/plugin-for-you.js), and of its end. Other content under the same number, a version
 *     that needs a newer VibeSpace, a look that failed: the row alone. A person who closed the item is not asked again about that version.
 *   THE RECORD is `news` of data/plugin-registry.json (the loader's store, its hold and its writer): {nextAt, at, by: {id: {at, code, why, have,
 *     found, refused, skip, told}}}. Of the package it holds the version, and in `why` what a refusal said of it: the notes are read when the dialog opens. `have` is the package the
 *     look compared with: once another one is installed, what was found is nothing.
 */
const N = require('../plugin-news.js');
const { releaseOrder } = require('../cli-copies.js');   // semver's order (PURE)

const START_MS = 12 * 60e3, START_SPAN = 8 * 60e3;   // the first look after a start
const VAULT_MS = 2 * 60e3, VAULT_SPAN = 3 * 60e3;    // …and after the vault opened
const LOCKED = 'vault-locked';

function create({ news, save, held = () => false, ids, installed, asks, on = () => true, changed = () => { }, items = null, hostTooOld = () => false, hostVersion = null, more = async () => ({}), log = console, now = Date.now, rand = Math.random,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clearTimer = clearTimeout } = {}) {
  let running = null, timer = null, vaultTimer = null, stopped = false;
  const entry = (id) => { const by = news().by; return Object.prototype.hasOwnProperty.call(by, id) ? by[id] : null; };
  /** what stands there now: {inst, version, id, broken} (`id` = its content, else its commit; `broken` = its manifest does not read: the next version may) | null */
  const haveOf = (id) => { const p = installed(id); return p ? { ...p, id: (p.inst && (p.inst.contentHash || p.inst.sha)) || p.version } : null; };
  const idOf = (pkg) => pkg.contentHash || pkg.sha || pkg.version;
  const said = (have) => (have.broken ? '?' : have.version);

  /** what `key` (a commit, a release's file) names is fetched and judged ONCE: a package that was refused is refused again from the record, by the same words */
  async function readOnce(id, have, was, key, inst) {
    const no = was && was.have === have.id && was.refused; if (no && no.key === key && no.by === hostVersion) throw Object.assign(new Error(no.why), { code: no.code, refused: no });
    try {
      const pkg = await asks.read(inst);
      if (pkg.id !== id) throw Object.assign(another(pkg, id), { unfit: true });
      return pkg;
    } catch (e) { throw e && e.unfit ? Object.assign(e, { refused: { key, by: hostVersion, code: codeOf(e), why: whyOf(e) } }) : e; }
  }
  const another = (pkg, id) => Object.assign(new Error(`the package at its source is "${pkg.id}" now, not "${id}"`), { code: 'another_plugin' });
  const codeOf = (e) => (e && e.whyCode === LOCKED ? LOCKED : String((e && e.code) || 'failed').slice(0, 60)), whyOf = (e) => String((e && e.message) || e).slice(0, 300);
  /** a source that gave no answer → what is written down: why, and what an earlier look found and refused stays. A package that was refused: why, and nothing found,
   *  for an Update takes what stands there now, never the version an earlier look found */
  function failedOf(e, id, have) {
    const was = entry(id), same = was && was.have === have.id ? was : {}, refused = (e && e.refused) || same.refused;
    return { at: now(), code: codeOf(e), why: whyOf(e), found: (e && e.refused) ? null : same.found || null, ...(refused ? { refused } : {}) };
  }

  /** ONE plugin's source asked → what is to be written down of it: {found} | {found: null} | throws the refusal, by its code */
  async function ask(id, have, was) {
    const { inst } = have, plan = N.lookOf(inst, have); if (!plan.ask) return null;
    const known = (key) => (was && was.found && was.found.key === key && was.have === have.id ? was.found : null);   // the same answer as last time: nothing is read again
    const told = (key, pkg, more) => ({ key, id: idOf(pkg), version: pkg.version, needs: pkg.needs || null, ...more });
    if (plan.ask === 'path') { const m = await asks.manifestAt(inst.value); if (m.id !== id) throw another(m, id); return N.folderNews(have, m); }
    if (plan.ask === 'git') {
      const n = N.refNews(inst, N.parseRefs(await asks.refs(inst, N.refPatterns(inst.ref))));
      if (n.gone) throw Object.assign(new Error(`the repository has no ${inst.ref ? `ref ${inst.ref}` : 'default branch'} any more`), { code: 'plugin_git_ref_missing' });
      if (!n.to) return null;
      const old = known(n.to.sha); if (old) return old;
      const pkg = await readOnce(id, have, was, n.to.sha, { ...inst, ref: n.to.ref }); return told(pkg.sha || n.to.sha, pkg, { ref: n.to.ref });   // (its own commit: the branch may have moved on in between)
    }
    const m = /^([^@]+)@(.+)$/.exec(inst.value), r = m ? N.newerRelease(await asks.releases(m[1]), m[2]) : null;
    return r ? known(r.tag_name) || told(r.tag_name, await readOnce(id, have, was, N.releaseKey(r), { ...inst, value: `${m[1]}@${r.tag_name}` }), { tag: r.tag_name }) : null;
  }
  async function lookAt(id) {
    const have = haveOf(id); if (!have || !N.lookOf(have.inst, have).ask) return null;
    let next;
    try { next = { at: now(), found: await ask(id, have, entry(id)) }; }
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
  /** of one plugin: {state: 'new' | 'same' | 'needs' | 'skipped' | 'cluster' | null, version, needs, key, at, code, why} */
  function rowOf(id) {
    const have = haveOf(id); if (!have) return null;
    const none = N.lookOf(have.inst, have).none; if (none) return { state: none === 'cluster' ? 'cluster' : null, none };
    const e = entry(id); if (!e || e.have !== have.id) return { state: null };
    const f = e.found, kind = N.standing(have, f), fail = e.code ? { code: e.code, why: e.why } : {};
    const state = kind !== 'new' && kind !== 'same' ? null : N.silenced(e.skip, kind, f) ? 'skipped' : f.needs && hostTooOld(f.needs) ? 'needs' : kind;
    return { state, at: e.at, ...fail, ...(state ? { version: f.version, key: f.key, ...(f.needs ? { needs: f.needs } : {}) } : {}) };
  }
  /** THE DIALOG'S FACTS: the package an Update would take now, beside the installed one. What it finds is written down as a look writes it.
   *  `state` = N.standing's word (new | same | lower | none), `unchanged` = the installed package itself.
   *  → {id, name, have, version, state, unchanged, key, print, needs, tooOld, notes, source, …the loader's `more`}; throws the refusal, by its code */
  async function open(id, { lang = 'en' } = {}) {
    const have = haveOf(id); if (!have) throw Object.assign(new Error(`unknown plugin "${id}"`), { status: 404, code: 'plugin_gone' });
    const none = N.lookOf(have.inst, have).none; if (none && none !== 'commit') throw Object.assign(new Error(none === 'cluster' ? 'the cluster updates this plugin' : 'this plugin takes no update from here'), { status: 409, code: none === 'cluster' ? 'updated_by_cluster' : 'no_update_here' });
    const { inst } = have, pkg = await asks.open(inst, { from: { version: have.version, ref: inst.ref, sha: inst.sha }, lang });
    if (pkg.id !== id) throw Object.assign(new Error(`the package is "${pkg.id}" now, not "${id}"`), { status: 409, code: 'another_plugin' });
    const key = pkg.sha || pkg.tag || pkg.version, found = { key, id: idOf(pkg), version: pkg.version, needs: pkg.needs || null }, state = N.standing(have, found), still = haveOf(id);
    if (!none && !held() && still && still.id === have.id) { write(id, have, { at: now(), found: state === 'none' ? null : inst.source === 'path' ? N.folderNews(have, pkg) : found }); save(); changed(); }
    return { id, name: have.name, have: said(have), version: pkg.version, state, unchanged: inst.source === 'git' ? !!pkg.sha && pkg.sha === inst.sha : !!pkg.contentHash && pkg.contentHash === inst.contentHash, key, print: pkg.contentHash, needs: pkg.needs, tooOld: !!pkg.needs && hostTooOld(pkg.needs), skipped: (rowOf(id) || {}).state === 'skipped', ...(await more(id, pkg)), notes: pkg.notes, source: [String(inst.source === 'github-release' ? inst.value.split('@')[0] : inst.value).replace(/^https?:\/\//, '').replace(/#.*$/, '').replace(/\.git$/, ''), pkg.ref || pkg.tag, pkg.sha && pkg.sha !== pkg.ref ? pkg.sha.slice(0, 12) : null].filter(Boolean).join(' · ') };
  }
  const head = () => ({ at: Number(news().at) || null, looking: !!running, on: !!on() });
  /** «Skip this version» of exactly what the page showed; `key` null takes it back → 'ok' | 'gone': something else was found since | 'unsaved' */
  function skip(id, key) {
    const e = entry(id), was = e && e.skip; if (!e || (key != null && !(e.found && e.found.key === key))) return 'gone';
    if (key == null) delete e.skip; else e.skip = { version: e.found.version, id: e.found.id };
    if (!save()) { if (was) e.skip = was; else delete e.skip; return 'unsaved'; }
    settle(id); changed(); return 'ok';
  }
  const forget = (id) => { delete news().by[id]; items?.end(id); };
  function stop() { stopped = true; if (timer) clearTimer(timer); if (vaultTimer) clearTimer(vaultTimer); timer = vaultTimer = null; }
  return { look, opened, open, start, stop, vaultOpened, rowOf, head, skip, settle, forget, LOCKED };
}

module.exports = { create, START_MS, VAULT_MS, LOCKED };
