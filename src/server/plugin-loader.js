'use strict';
// PLUGIN LOADER (Plugin Ph2 minimal 2.369.24; Ph4 trusted tier + consent +
// contributions + install sources + capability ENFORCEMENT 2.369.30 —
// docs/design-harness-plugins.md §3, docs/plugins.md). Manifest-driven plugins
// under data/plugins/<id>/vibespace-plugin.json:
//   • client tier `iframe`: assets served at /plugins/<id>/<path> from the
//     plugin's ui/ folder under the SAME opaque-origin sandbox CSP the
//     published pages use (never allow-same-origin); the client registers each
//     contributed window through the window-type registry.
//   • client tier `module` (TRUSTED): /plugins/<id>/<clientEntry> is served
//     SAME-ORIGIN as application/javascript ONLY while the registry says
//     enabled && trusted (consent recorded by the owner — never from the
//     manifest alone); otherwise 403 with a JSON error naming the missing
//     consent. The client `import()`s it and calls activate(api).
//   • `server: true`: server.js is FORKED as its own process under
//     `node --permission` (IPC-only API, never require()d into the
//     orchestrator): fs allowlist = the plugin dir (read) + its data dir
//     (read/write) + whatever capabilities.server.fs declares; child processes
//     only with capabilities.server.childProcess. Node's permission model does
//     NOT restrict network — `net` is declared/shown, not enforced. A denied
//     access surfaces as ERR_ACCESS_DENIED inside the plugin (or a crash the
//     loader reports as the plugin's error), never as a VibeSpace failure.
//   • /api/plugins/<id>/x/* is proxied over IPC; agentTools become generated
//     shims in data/bin (`vibespace-tool-<id>-<name>`) that POST
//     /api/agent/plugin-tool/<id>/<name> with the session's vsst_ token — the
//     plugin never sees a credential. Shims ship to ssh hosts / dial devices
//     with the other agent tools (hosts.js agentTools()) and call back through
//     VIBESPACE_API (the session's reverse tunnel) or, failing that, this
//     instance's PUBLIC URL baked at generation time (instance-url.js — the
//     only permitted source); with neither they fail with a clear message.
//   • contributes.settings / contributes.themes are validated here and exposed
//     on the manifest list; theme JSON files are served at /plugins/<id>/<file>.
// CONSENT: enabling a `module` plugin, any plugin with declared capabilities,
// or any plugin contributing agent tools needs { trusted: true } on the enable
// request (the panel shows the capability list first). The registry stores
// { trusted, trustedAt, capabilitiesHash }; a manifest whose consent-relevant
// surface later changes hashes differently → disabled at discovery with a
// notice, re-prompted. CONSENT IS PER PACKAGE, NOT PER ID (2.369.43): the
// install record carries the package's contentHash, and installing under an id
// THE REGISTRY STILL HOLDS CONSENT FOR keeps enabled/trust only when the
// package is byte-identical AND from the same recorded source — otherwise it is
// new code behind a trusted name, so it lands disabled with a notice. The test
// is the REGISTRY record, never whether a folder was replaced (2.369.44:
// enabled/trust outlive a hand-deleted plugin dir). update() = the owner
// pulling the source they already chose, so consent rides along there.
// FLEET PRE-TRUST (lane engine-distribution, the owner's D2 2026-10-25): a plugin the CLUSTER installed (the boot job,
// `install({…, by:'fleet'})`) may carry `trust {by:'fleet', contentHash}` ONLY for the id fleet.json's
// `browserEngine.plugin` names, ONLY when the fleet pins a full commit sha (a tag can move — it is never the anchor) that
// the clone arrived at, and ONLY while the installed package's contentHash is the one recorded — a fleet that stops naming
// it, another package under the id, another sha: the trust lapses and the owner is asked once, like any plugin. The panel
// says «Installed and trusted by the cluster». A user-installed plugin still asks.
// State: data/plugin-registry.json { enabled, trust, installs } (atomic).
// Every change broadcasts `plugins-manifests-updated` (multi-client law).
// Uninstall NEVER deletes: plugin dir + state dir move to data/plugins-trash/.
//
// IPC PROTOCOL (api version 1; the child is any Node script):
//   child → parent : { t:'hello', api:1 }
//   parent → child : { t:'route', id, method, path, query, headers:{}, body }   → child: { t:'route-reply', id, status, body }
//   parent → child : { t:'tool', id, name, args, session:{ sessionId } }        → child: { t:'tool-reply', id, ok, output }
//   parent → child : { t:'shutdown' }
const fs = require('fs');
const os = require('os');
const path = require('path');
const { fork } = require('child_process');
const HOLD = require('../store-read-hold.js');   // B-f276 (主开发 r3305): plugin-registry.json under the store-read law
const SR = require('../store-read.js');
const { fileReader } = require('./file-reply.js');   // 主开发 r10528 (small): the file reply's helper loaded with this module — never read from disk on the hub's loop at a first request
/** The code of every refusal while plugin-registry.json is held (the family's `…_unread`, the client's words by it). */
const HELD_CODE = 'plugin_registry_unread';
const { validateManifest, compareVersions, needsConsent, capabilitySummary, capabilitiesHash } = require('../plugin-manifest');
const { ownerPageWhy } = require('../write-origin.js'), { ownPress } = require('./own-press.js');

const SANDBOX_CSP = "sandbox allow-scripts allow-popups allow-downloads allow-modals allow-forms";
const PROXY_CSP = "sandbox; default-src 'none'";   // proxied route replies are DATA on the app origin — never a live document
const DOCUMENT_CT = /^\s*(?:text\/html|application\/xhtml\+xml|image\/svg\+xml|text\/xml|application\/xml)\b/i;
const IPC_TIMEOUT_MS = 30000;
const MAX_CRASHES = 5;          // within CRASH_WINDOW_MS ⇒ parked (a crash loop must not hammer the box)
const CRASH_WINDOW_MS = 10 * 60 * 1000;
const CHILD_END_MS = 4000;      // an Update waits this long for the program it stopped (stopChild ends it by SIGKILL at 3 s)
const MAX_THEME_BYTES = 100 * 1024;
const MIME = { '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.map': 'application/json' };

// B-574d (r4725, lane lg-group-parents): a SYNCED replace through the tree's one door (src/fd-close.js renameSynced) — written only on a
// person's or an agent's act; a failed sync or close is a failed write thrown to the caller (the old file stands, the temp removed);
// only a file system with no sync at all lands, said once a run
let noSyncSaid = false;
function writeJsonAtomic(file, obj) {
  require('../fd-close.js').renameSynced(file + '.tmp', file, JSON.stringify(obj, null, 2), { where: 'plugin-registry.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[plugins] ${w}`); } } });
}
const STOPPING = Symbol('vibespace.plugin.intentional-stop'); // per-CHILD mark: this process is being stopped on purpose
const httpErr = (status, msg, payload) => Object.assign(new Error(msg), { status, payload });

/** JS source literal for ANY manifest-supplied value. JSON.stringify escapes
 *  quotes/backslashes/control characters but leaves U+2028/U+2029 (legal in a
 *  string literal only since ES2019, and a statement terminator everywhere
 *  else) — the shims run on remote hosts under whatever node is there, so both
 *  get \uXXXX'd. The ONLY way manifest text may enter generated code. */
function jsLiteral(v) {
  return JSON.stringify(v === undefined ? null : v).replace(/[\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}
/** The tool's args schema as one JSON string (never a code fragment). */
function jsonOf(v) { try { return JSON.stringify(v ?? {}); } catch { return '{}'; } }

/** Theme file contract = the custom-theme shape ThemeManager.registerCustomTheme
 *  takes: { css: { '--var': 'value' }, terminal?: { background, … } }. Same
 *  key/value hygiene as POST /api/custom-themes (a bad value would inject CSS
 *  on every client — themes reach all of them). */
function readThemeFile(dir, file) {
  const fp = path.resolve(dir, file);
  if (fp !== path.resolve(dir) && !fp.startsWith(path.resolve(dir) + path.sep)) return { ok: false, error: 'file escapes the plugin dir' };
  let st; try { st = fs.statSync(fp); } catch { return { ok: false, error: `${file}: missing` }; }
  if (!st.isFile()) return { ok: false, error: `${file}: not a file` };
  if (st.size > MAX_THEME_BYTES) return { ok: false, error: `${file}: larger than ${MAX_THEME_BYTES / 1024} KB` };
  let raw; try { raw = JSON.parse(fs.readFileSync(fp, 'utf-8')); } catch (e) { return { ok: false, error: `${file}: ${e.message}` }; }
  if (!raw || typeof raw !== 'object' || !raw.css || typeof raw.css !== 'object' || Array.isArray(raw.css)) return { ok: false, error: `${file}: must be { "css": { "--var": "value" }, "terminal"?: {…} }` };
  for (const [k, v] of Object.entries(raw.css)) {
    if (!/^--[\w-]+$/.test(k)) return { ok: false, error: `${file}: css key "${String(k).slice(0, 40)}" must be a --custom-property` };
    if (typeof v !== 'string' || /[{};]/.test(v) || v.length > 200) return { ok: false, error: `${file}: css value for ${k} must be a short string without { } ;` };
  }
  if (raw.terminal !== undefined && (!raw.terminal || typeof raw.terminal !== 'object' || Array.isArray(raw.terminal) || Object.values(raw.terminal).some((v) => typeof v !== 'string' || v.length > 100))) return { ok: false, error: `${file}: terminal must be an object of color strings` };
  return { ok: true, css: raw.css, terminal: raw.terminal || null };
}

/** Node's ERR_ACCESS_DENIED in words — the permission + the resource it names (the exit's trace below; B-a470: a plugin's own
 *  answer quoting it, src/server/browser-engines.js). */
function deniedWords({ permission = '', resource = '' } = {}) {
  const perm = String(permission || ''), res = String(resource || '');
  return `denied ${perm ? perm.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() : 'access'}${res ? ' of ' + res : ''} outside its declared capabilities (ERR_ACCESS_DENIED — declare it under capabilities.server in vibespace-plugin.json, then enable again)`;
}
/** Node's ERR_ACCESS_DENIED trace names the permission + resource; turn the
 *  stderr tail into one line the panel can show. */
function classifyExit(tail, code, signal) {
  const t = String(tail || '');
  if (/ERR_ACCESS_DENIED/.test(t)) return deniedWords({ permission: (t.match(/permission: '([^']+)'/) || [])[1], resource: (t.match(/resource: '([^']+)'/) || [])[1] });
  const lines = t.split('\n').map((l) => l.trim()).filter((l) => l && !/^\(node:\d+\)|^\(Use `node --trace|SecurityWarning/.test(l));
  const last = lines.length ? lines[lines.length - 1].slice(0, 300) : '';
  return `exited (${signal || 'code ' + code})${last ? ': ' + last : ''}`;
}

function create({ rootDir, app, broadcast = () => {}, agentEnv = () => ({ ...process.env }), agentAuth = () => null, log = console, hostVersion = null, binDir = null, autoStart = true, instanceUrl = null, telemetry = null,
  integrations = () => null, fleetEngine = () => null, fleetStatus = () => null, gitBin = 'git', gitTimeoutMs = undefined, lookForUpdates = () => true, newsItems = null, kernelOf = async () => null, kernelBar = async () => null, newsClock = {}, packageBounds = {} } = {}) { // lane engine-distribution: the git credential's store, the fleet's engine fact (D2), the boot job's outcome
  const pluginsDir = path.join(rootDir, 'data', 'plugins');
  const stateDir = path.join(rootDir, 'data', 'plugins-state');
  const registryFile = path.join(rootDir, 'data', 'plugin-registry.json');
  const shimDir = binDir || path.join(rootDir, 'data', 'bin');
  // A declared fs capability may never cover VibeSpace's own files (the loader's
  // implicit grants — plugin dir + data/plugins-state/<id> — are inside data/
  // but are added by us, never declared).
  const forbiddenRoots = [{ path: path.resolve(rootDir), label: 'the VibeSpace install dir' }, { path: path.join(path.resolve(rootDir), 'data'), label: 'the VibeSpace data dir' }];
  const installer = require('./plugin-install.js').create({ rootDir, hostVersion, forbiddenRoots, log, integrations, gitBin, gitTimeoutMs, bounds: packageBounds, filePool: () => (app && app.locals && app.locals.safeFs) || null });
  const plugins = new Map(); // id → { id, dir, manifest, errors, warnings, enabled, child, state, crashes:[], pending:Map, nextId, themes:{}, notice, errTail }
  // B-f276 family (主开发 r3305; the store census's «37 more stores judged», item 3): THE STORE-READ LAW for data/plugin-registry.json
  // (src/store-read-hold.js). The release read ANY failure — a read that failed, bytes that do not parse — as EMPTY: every plugin read
  // OFF and UNTRUSTED, and the next enable, install, update, uninstall or consent-drift write wrote the file over: which plugins were
  // on, their consent records and their install sources were lost. HELD: nothing is written over it; every writer is refused BY NAME
  // before any side effect (503 plugin_registry_unread); no plugin is started, no consent asked or recorded, no shim removed, no
  // kernel fetched or run by the engines; «off» and «untrusted» are never told as facts (`held`); it is read again off the loop; torn
  // bytes are kept aside once, then it starts empty. LIFTED: what the start skipped runs — the folders rescanned, the enabled plugins
  // started, the shims synced, every client told
  // `news` (row B-44c1): what the last look for new versions found, what the person skips, the hour of the next look (src/server/plugin-news.js)
  const emptyRegistry = () => ({ enabled: {}, trust: {}, installs: {}, news: { by: {} } });
  const normalize = (v) => {
    const r = { ...emptyRegistry(), ...(v && typeof v === 'object' ? v : {}) }; for (const k of ['enabled', 'trust', 'installs', 'news']) if (!r[k] || typeof r[k] !== 'object') r[k] = {};
    if (!r.news.by || typeof r.news.by !== 'object') r.news.by = {}; return r;
  };
  const REGISTRY_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const hold = HOLD.create({
    file: registryFile, valid: REGISTRY_SHAPE, code: HELD_CODE, aside: (mark) => registryFile + '.corrupt-' + mark,
    words: (h) => `plugin-registry.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. Nothing about your plugins is lost: nothing is written over it, and no plugin is started, enabled, trusted, installed, updated or removed until it reads`,
    log: (s) => log.warn?.('[plugins] ' + s),
    onLift: (v, facts) => lifted(v, facts),
  });
  let registry = emptyRegistry();
  { let read; try { read = { text: fs.readFileSync(registryFile, 'utf-8') }; } catch (error) { read = { error }; } const a0 = SR.storeAnswer(read, { valid: REGISTRY_SHAPE }); if (hold.start(a0) === 'data') registry = normalize(a0.value); }
  /** a writer's guard: refused BY NAME (503 plugin_registry_unread) while the registry is held — before any side effect */
  const heldRefuse = (what) => { const f = hold.held(); if (f) throw httpErr(503, `${what}: ${hold.words()}`, { code: HELD_CODE, held: { file: f.file, code: f.code, since: f.since } }); };
  // → true when written; false when held (nothing asked) or when the write FAILED (said; B-574d: a person's own press refuses on it)
  const saveRegistry = () => { if (!hold.writable('a plugin registry write')) return false; try { fs.mkdirSync(path.dirname(registryFile), { recursive: true }); writeJsonAtomic(registryFile, registry); return true; } catch (e) { log.warn?.('[plugins] registry write failed:', e.message); return false; } };
  /** the hold LIFTED: the registry read (null: «not there» twice, or torn bytes kept aside — empty); what the start skipped runs now */
  // B-f276 (主开发 r3305 (c)): who waits for the lift (the fleet run of engine-distribution) — told ONCE after the reload, then forgotten
  const liftWaiters = new Set();
  function lifted(v, facts) {
    registry = normalize(v);
    if (!v && facts && facts.setAside) saveRegistry();   // torn bytes kept aside: the empty shape written ONCE (nothing else rebuilds it)
    reload(); mendCut();
    for (const fn of [...liftWaiters]) { liftWaiters.delete(fn); try { fn(); } catch { /* the waiter's own */ } }
  }
  // r3634 (line 740's follow): THE HOLD AND A TORN START RIDE BESIDE THE LIST — a page keys its drops on them, never on a row's flag
  // alone (a Rescan while held whose plugins folder did not list either has no rows to carry `held`); `torn` = this run's registry
  // started empty from torn bytes (the helper's torn(): kept aside, then empty) — no drop it brings is a person's act
  const listMeta = () => { const out = {}; try { if (hold.held()) Object.assign(out, { held: hold.words(), code: HELD_CODE }); const tl = hold.torn(); if (tl) out.torn = { since: tl.since || null, at: tl.at || null }; } catch { } if (news) out.look = news.head(); return out; };
  const notify = () => { try { broadcast({ type: 'plugins-manifests-updated', plugins: list(), ...listMeta() }); } catch { } };
  // B-3b8e (4b): a git install / update / uninstall moves what the Plugin Git credential's Test waits for (a repository known on
  // its host) — the store pushes that card again, so an open Integrations window follows without a reopen
  const gitTestWaitsMoved = () => { try { const s = typeof integrations === 'function' ? integrations() : integrations; if (s && typeof s.testWaitsMoved === 'function') s.testWaitsMoved('plugin-git'); } catch { } };
  const tele = (name, detail) => { try { telemetry?.({ kind: 'event', name, detail: String(detail || '').slice(0, 300) }); } catch { } };
  const hashOf = (rec) => (rec?.manifest ? capabilitiesHash(rec.manifest) : null);
  /** The fleet's engine fact now: `{plugin, ref}` (D2 reads only these two). */
  const fleetNamed = () => { try { const f = fleetEngine(); return f && typeof f.plugin === 'string' ? { plugin: f.plugin, ref: f.source && typeof f.source.ref === 'string' ? f.source.ref : '' } : null; } catch { return null; } };
  const byCluster = (id) => { const f = fleetNamed(); return !!f && f.plugin === id; };   // row B-44c1: it follows its pin, no look and no Update… of a person
  /** D2: a fleet trust holds for THIS id, THIS sha, THIS package only (see the header). */
  const fleetTrustHolds = (id, t) => {
    const f = fleetNamed(), inst = registry.installs[id];
    return !!(f && f.plugin === id && /^[0-9a-f]{40}$/.test(f.ref) && inst && inst.source === 'git' && inst.sha === f.ref && t.sha === f.ref && !!t.contentHash && inst.contentHash === t.contentHash);
  };
  const isTrusted = (rec) => { if (hold.held()) return false; const t = registry.trust[rec.id]; return !!(t && t.trusted && rec.manifest && t.capabilitiesHash === hashOf(rec) && (t.by !== 'fleet' || fleetTrustHolds(rec.id, t))); };

  // row B-44c1: which of them have a new version. Asked by itself once a day, by a page that opens the list, by a press; said on the row (`news`)
  const news = require('./plugin-news.js').create({ news: () => registry.news, save: () => saveRegistry(), held: () => !!hold.held(), asks: installer.asks, on: () => !!lookForUpdates(), changed: () => notify(), items: newsItems, hostTooOld: (v) => !!hostVersion && compareVersions(hostVersion, v) < 0, hostVersion, more: (id, pkg) => newsMore(id, pkg), kernelBar: (id, doc) => barOf(id, doc), log, ...newsClock,
    ids: () => [...plugins.keys()], installed: (id) => { const r = plugins.get(id), inst = registry.installs[id] || null; if (!r || (!r.manifest && !inst)) return null;
      return { inst, version: r.manifest ? r.manifest.version : '0.0.0', broken: !r.manifest, name: (r.manifest && r.manifest.label) || id, cluster: byCluster(id) }; } });   // (one whose manifest does not read is looked for too: its next version may be the cure)

  /** can this computer have the kernel that a package names? (B-5e72: one that names none for it is passed over) → {code, why} | null: yes, no kernel, or not known */
  async function barOf(id, doc) {
    try { return doc ? await kernelBar(id, doc) : null; } catch (e) { log.warn?.(`[plugins] ${id}: whether this computer can have its new kernel could not be told (${(e && e.code) || 'error'})`); return null; }
  }
  /** what the Update dialog says of a package beside the installed one: `rights` it asks for that the installed one did not (the consent dialog's words, by the
   *  one function), `asks` = all of them, `consent` = the press is an agreement (an enabled plugin whose agreed surface changes), `asked` = turning it on would ask for one, the kernel it brings, whether
   *  the plugin's program runs now (it is ended for the move) */
  async function newsMore(id, pkg) {
    const rec = plugins.get(id), on = !!registry.enabled[id], had = new Map(capabilitySummary(rec && rec.manifest).map((i) => [i.id, i.params]));
    // a right is new when its row is, or when it names a path, a host, a tool that the row did not name: fewer of them are no new right
    const names = (params) => Object.values(params || {}).flatMap((v) => String(v).split(', ')), more = (i) => !had.has(i.id) || names(i.params).some((n) => !names(had.get(i.id)).includes(n));
    const agreed = capabilitiesHash(pkg.manifest) === ((registry.trust[id] || {}).capabilitiesHash || null);   // (a manifest that does not read names no rights: what was agreed to is no new one)
    const asks = capabilitySummary(pkg.manifest), rights = agreed ? [] : asks.filter((i) => i.id !== 'none' && more(i));
    let kernel = null; try { kernel = pkg.kernel ? await kernelOf(id, pkg.kernel) : null; } catch (e) { log.warn?.(`[plugins] ${id}: what its new kernel weighs could not be told (${(e && e.code) || 'error'})`); }
    return { rights, asks, enabled: on, consent: on && asksConsent(id, pkg.manifest), asked: asksConsent(id, pkg.manifest), kernel, runs: !!(rec && rec.child) };
  }
  /** is what this manifest asks for another surface than the one agreed to? (the drift check's own question) */
  const asksConsent = (id, m) => needsConsent(m) && capabilitiesHash(m) !== ((registry.trust[id] || {}).capabilitiesHash || null);

  // ── discovery ──
  function discover() {
    let dirs = [];
    try { dirs = fs.readdirSync(pluginsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { }
    const seen = new Set();
    let registryDirty = false;
    for (const name of dirs) {
      // r15331 (3): a move across disks lets the loop go, so the folder may be read in the middle of one. What the copy stages beside its place
      // (`<id>.vs-partial-…`, src/safe-fs-worker.js stagePart; a stop can leave one) is no plugin; a plugin ON THE MOVE may have half its files:
      // its record stays as it is until its mover reads the folder again.
      if (name.includes('.vs-partial-') || installer.moving(name)) continue;
      const dir = path.join(pluginsDir, name);
      let raw = null, errors = [], warnings = [], manifest = null;
      try { raw = JSON.parse(fs.readFileSync(path.join(dir, 'vibespace-plugin.json'), 'utf-8')); }
      catch (e) { errors = [`vibespace-plugin.json: ${e.code === 'ENOENT' ? 'missing' : e.message}`]; }
      if (raw) { const v = validateManifest(raw, { hostVersion, folderName: name, homeDir: os.homedir(), forbiddenRoots }); errors = v.errors; warnings = v.warnings; manifest = v.manifest; }
      if (manifest?.server && !fs.existsSync(path.join(dir, 'server.js'))) { errors.push('server: true but server.js is missing'); manifest = null; }
      if (manifest?.client === 'module' && !fs.existsSync(path.join(dir, manifest.clientEntry))) { errors.push(`client: module but ${manifest.clientEntry} is missing`); manifest = null; }
      const themes = {};
      for (const th of manifest?.contributes?.themes || []) { const r = readThemeFile(dir, th.file); themes[th.id] = r.ok ? { ok: true } : { ok: false, error: r.error }; if (!r.ok) warnings.push(`theme "${th.id}": ${r.error}`); }
      const id = manifest?.id || name;
      seen.add(id);
      const prev = plugins.get(id);
      const rec = prev || { id, crashes: [], pending: new Map(), nextId: 1, child: null, state: 'stopped', notice: null, errTail: '' };
      Object.assign(rec, { dir, manifest, errors, warnings, themes, enabled: !!registry.enabled[id] && !!manifest });
      // CONSENT DRIFT: an enabled plugin whose consent-relevant surface changed
      // (new capability, tier flip, new tool) is switched OFF until the owner
      // reviews it again — the trust record names what was agreed to.
      if (rec.enabled && needsConsent(manifest) && !isTrusted(rec)) {
        const had = registry.trust[id];
        registry.enabled[id] = false; rec.enabled = false; registryDirty = true;
        rec.notice = had ? 'capabilities changed since you trusted this plugin — review them and enable it again' : 'this plugin needs your consent — review its capabilities and enable it';
        log.warn?.(`[plugins] ${id}: disabled — ${rec.notice}`);
        tele('plugin-consent-drift', id);
      }
      plugins.set(id, rec);
      if (errors.length) log.warn?.(`[plugins] ${id}: invalid — ${errors.join('; ')}`);
    }
    for (const id of [...plugins.keys()]) if (!seen.has(id) && !installer.moving(id)) { stopChild(plugins.get(id)); plugins.delete(id); }
    if (registryDirty) saveRegistry();
  }

  // ── server child lifecycle (node --permission = the safety belt, per design §3.2 layer 4) ──
  function permissionArgs(rec, dataDir) {
    const caps = rec.manifest?.capabilities?.server || {};
    const args = ['--permission', `--allow-fs-read=${rec.dir}`, `--allow-fs-read=${dataDir}`, `--allow-fs-write=${dataDir}`];
    for (const p of caps.fs?.read || []) args.push(`--allow-fs-read=${p}`);
    for (const p of caps.fs?.write || []) { args.push(`--allow-fs-write=${p}`); if (!(caps.fs?.read || []).includes(p)) args.push(`--allow-fs-read=${p}`); } // write implies read
    if (caps.childProcess) args.push('--allow-child-process');
    return args;
  }
  function startChild(rec) {
    if (!rec.manifest?.server || rec.child || !rec.enabled || installer.moving(rec.id)) return;   // its folder on the move (across disks): whoever moves it starts it again, or drops it
    const now = Date.now();
    rec.crashes = rec.crashes.filter((t) => now - t < CRASH_WINDOW_MS);
    if (rec.crashes.length >= MAX_CRASHES) { rec.state = 'parked'; log.warn?.(`[plugins] ${rec.id}: parked after ${MAX_CRASHES} crashes in 10min`); return; }
    const dataDir = path.join(stateDir, rec.id);
    try { fs.mkdirSync(dataDir, { recursive: true }); } catch { }
    const env = { ...agentEnv(), VIBESPACE_PLUGIN_ID: rec.id, VIBESPACE_PLUGIN_DIR: rec.dir, VIBESPACE_PLUGIN_DATA: dataDir, VIBESPACE_PLUGIN_API_VERSION: '1' };
    delete env.NODE_OPTIONS; // the permission flags are ours; an inherited NODE_OPTIONS must not widen them
    let child;
    try {
      child = fork(path.join(rec.dir, 'server.js'), [], { cwd: rec.dir, env, execArgv: permissionArgs(rec, dataDir), serialization: 'advanced', stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    } catch (e) { rec.state = 'error'; rec.lastError = e.message; log.warn?.(`[plugins] ${rec.id}: fork failed: ${e.message}`); return; }
    rec.child = child; rec.state = 'starting'; rec.startedAt = now; rec.lastError = null; rec.errTail = '';
    // an IPC send racing the child's exit surfaces as an 'error' EVENT (ERR_IPC_CHANNEL_CLOSED) — unhandled it would crash the HOST
    child.on('error', (e) => { rec.lastError = rec.lastError || e.message; log.warn?.(`[plugins] ${rec.id}: child error: ${e.message}`); });
    child.stdout?.on('data', (d) => log.log?.(`[plugin ${rec.id}] ${String(d).trimEnd()}`));
    child.stderr?.on('data', (d) => { const s = String(d); rec.errTail = (rec.errTail + s).slice(-4096); if (!/SecurityWarning: The flag --allow-child-process/.test(s)) log.warn?.(`[plugin ${rec.id}] ${s.trimEnd()}`); });
    child.on('message', (m) => onChildMessage(rec, m));
    child.on('exit', (code, signal) => {
      if (rec.child !== child) return;
      rec.child = null;
      for (const [, p] of rec.pending) { clearTimeout(p.timer); p.reject(new Error('plugin process exited')); }
      rec.pending.clear();
      // PER-CHILD stop mark (2.369.43): rec._stopping was one flag for a
      // record that can hold TWO live children — while an old child was still
      // exiting (SIGTERM…SIGKILL, up to 3s), a freshly started child that
      // crashed at once read the OLD child's flag and was filed as an
      // intentional stop: no crash count, no lastError, no restart. The mark
      // belongs to the child that is being stopped.
      const wanted = rec.enabled && !child[STOPPING];
      rec.state = wanted ? 'crashed' : 'stopped';
      if (wanted) {
        rec.crashes.push(Date.now());
        rec.lastError = classifyExit(rec.errTail, code, signal);
        const delay = Math.min(10000, 1000 * Math.pow(2, rec.crashes.length - 1));
        log.warn?.(`[plugins] ${rec.id}: ${rec.lastError} — restart in ${delay}ms`);
        tele('plugin-crash', `${rec.id} ${rec.lastError}`);
        rec._restartTimer = setTimeout(() => { rec._restartTimer = null; startChild(rec); notify(); }, delay);
        rec._restartTimer.unref?.();
      }
      notify();
    });
  }
  /** row B-e523 (主开发 r18977): IS IT ON, AND DOES ITS PROGRAM COME AGAIN BY ITSELF IN A MOMENT? It is being updated, its folder is on the move, it starts, or it is started once more after it ended: no plugin that is missing */
  const updating = new Set();
  const comesBack = (id) => { const r = hold.held() ? null : plugins.get(String(id || '')); return !!r && !!r.enabled && !!r.manifest?.server && (updating.has(r.id) || installer.moving(r.id) || r.state === 'starting' || !!r._restartTimer); };
  function stopChild(rec) {
    if (rec._restartTimer) { clearTimeout(rec._restartTimer); rec._restartTimer = null; }
    const child = rec.child;
    if (!child) { rec.state = 'stopped'; return; }
    // DETACH FIRST (2.369.37, CI-caught): while the old process was still
    // exiting, rec.child stayed set, so the startChild that install()/update()
    // issue right after this returned early and the plugin only came back
    // through the OLD child's exit handler + crash-backoff — fast on a laptop,
    // >10s on the CI runner. The exit handler ignores a child that is no
    // longer rec.child, so nulling it here is exactly the intentional-stop mark.
    rec.child = null; rec.state = 'stopped';
    child[STOPPING] = true;
    try { child.send({ t: 'shutdown' }); } catch { }
    const killer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { } }, 3000);
    killer.unref?.();
    try { child.kill('SIGTERM'); } catch { }
    child.once('exit', () => { clearTimeout(killer); });
  }
  function onChildMessage(rec, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') { rec.state = 'running'; rec.api = m.api || 1; notify(); return; }
    if (m.t === 'route-reply' || m.t === 'tool-reply') {
      const p = rec.pending.get(m.id);
      if (!p) return;
      rec.pending.delete(m.id); clearTimeout(p.timer); p.resolve(m);
    }
  }
  function ask(rec, msg, timeoutMs = IPC_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      if (!rec.child || rec.state === 'parked') return reject(Object.assign(new Error(`plugin ${rec.id} is not running (${rec.state})`), { status: 503 }));
      const id = rec.nextId++;
      const timer = setTimeout(() => { rec.pending.delete(id); reject(Object.assign(new Error('plugin did not answer in time'), { status: 504 })); }, timeoutMs);
      rec.pending.set(id, { resolve, reject, timer });
      try { rec.child.send({ ...msg, id }); } catch (e) { rec.pending.delete(id); clearTimeout(timer); reject(Object.assign(e, { status: 503 })); }
    });
  }

  /** lane engine-plugin: ONE route ask of a plugin — the same IPC `route` message the /x/* proxy sends, capped the same
   *  (IPC_TIMEOUT_MS): the engine registry's road (src/server/browser-engines.js — `probe` = GET /probe, `launchOptions` =
   *  POST /resolve-launch). A plugin that is not enabled or serves no routes is refused (404); a stopped one by `ask` (503);
   *  no answer in time ⇒ 504. → the reply `{status, body, contentType}`. */
  function askRoute(id, { method = 'GET', path: routePath = '/', query = {}, body = null } = {}, timeoutMs = IPC_TIMEOUT_MS) {
    const rec = plugins.get(String(id || ''));
    if (!rec || !rec.enabled || !rec.manifest?.contributes?.routes) return Promise.reject(Object.assign(new Error(`plugin ${id} serves no routes here`), { status: 404 }));
    return ask(rec, { t: 'route', method, path: routePath, query: query || {}, headers: { 'content-type': 'application/json' }, body }, timeoutMs);
  }

  // ── agent tool shims ──
  function shimName(pluginId, tool) { return `vibespace-tool-${pluginId.replace(/[^a-z0-9.-]/g, '')}-${tool}`; }
  function wantedShims() {
    const wanted = new Map();
    for (const rec of plugins.values()) {
      if (!rec.enabled || !rec.manifest?.server) continue;
      for (const t of rec.manifest.contributes.agentTools) wanted.set(shimName(rec.id, t.name), { rec, t });
    }
    return wanted;
  }
  /** Names of every shim that exists right now — hosts.js agentTools() ships them with the core tools. */
  function shimNames() { return [...wantedShims().keys()]; }
  function bakedInstanceUrl() { try { return String(instanceUrl?.url?.() || '').replace(/\/+$/, ''); } catch { return ''; } }
  function syncShims() {
    if (hold.held()) return;   // r3305 (c): while the registry is held no plugin reads «enabled» — no shim is removed, none written
    try { fs.mkdirSync(shimDir, { recursive: true }); } catch { }
    const wanted = wantedShims();
    let existing = [];
    try { existing = fs.readdirSync(shimDir).filter((f) => f.startsWith('vibespace-tool-')); } catch { }
    for (const f of existing) if (!wanted.has(f)) { try { fs.unlinkSync(path.join(shimDir, f)); } catch { } }
    const baked = bakedInstanceUrl();
    for (const [name, { rec, t }] of wanted) {
      // NEVER interpolate manifest free text into generated CODE (2.369.43): a
      // lone CR / U+2028 / U+2029 in a description ends a `//` comment and the
      // rest of it becomes executable JavaScript in a file that runs OUTSIDE
      // the plugin sandbox with the session token in its env. Description and
      // args ride jsLiteral() — a JSON string constant with every line
      // terminator escaped — and the comment header carries only the
      // regex-validated id/tool slugs.
      const body = `#!/usr/bin/env node
// GENERATED by VibeSpace (plugin ${rec.id} tool "${t.name}") — do not edit; regenerated on every plugin change.
// Usage: ${name} [--key value ...] | ${name} '<json args>'    (run with --help for the description + args schema)
const DESCRIPTION = ${jsLiteral(t.description)};
const ARGS_SCHEMA = ${jsLiteral(jsonOf(t.args))};
const argv = process.argv.slice(2);
let args = {};
if (argv.length === 1 && /^\\s*\\{/.test(argv[0])) { try { args = JSON.parse(argv[0]); } catch { console.error('args must be JSON or --key value pairs'); process.exit(2); } }
else { for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); const v = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true; args[k] = v; } } }
if (argv.includes('--help') || argv.includes('-h')) { console.log(DESCRIPTION); console.log('args: ' + ARGS_SCHEMA); process.exit(0); }
// Call-back address: the session's own channel first (VIBESPACE_API — on a remote
// host this is the reverse tunnel back to the instance), else the instance's
// PUBLIC URL baked in when this shim was generated. Never a guess.
const INSTANCE_URL = ${JSON.stringify(baked)};
const api = process.env.VIBESPACE_API || INSTANCE_URL, token = process.env.VIBESPACE_SESSION_TOKEN;
if (!token) { console.error('not inside a VibeSpace session (VIBESPACE_SESSION_TOKEN unset)'); process.exit(3); }
if (!api) { console.error('not inside a VibeSpace session (VIBESPACE_API unset) and this VibeSpace has no public URL configured — set Settings → agentd.publicUrl or map the instance in the Ports panel, then re-enable the plugin so the tool learns the address'); process.exit(3); }
// Which processes this runs under, in the words of every tool of ours (cli-call.js, beside this file): a terminal that went on with an older
// conversation asks whose command calls. Without that file nothing is said, and nothing is asked.
let headers = { 'content-type': 'application/json', authorization: 'Bearer ' + token };
try { headers = require(require('node:path').join(__dirname, 'cli-call.js')).saysWhere(headers); } catch { }
fetch(api + '/api/agent/plugin-tool/${rec.id}/${t.name}', { method: 'POST', headers, body: JSON.stringify({ args }) })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) { console.error(j.error || ('HTTP ' + r.status)); process.exit(1); } process.stdout.write(typeof j.output === 'string' ? j.output + (j.output.endsWith('\\n') ? '' : '\\n') : JSON.stringify(j.output, null, 2) + '\\n'); })
  .catch((e) => { console.error('request failed: ' + e.message); process.exit(1); });
`;
      const fp = path.join(shimDir, name);
      try { if (fs.existsSync(fp) && fs.readFileSync(fp, 'utf-8') === body) continue; fs.writeFileSync(fp, body, { mode: 0o755 }); fs.chmodSync(fp, 0o755); } catch (e) { log.warn?.(`[plugins] shim ${fp}: ${e.message}`); }
    }
  }

  // ── public ──
  function list() {
    return [...plugins.values()].map((r) => {
      const m = r.manifest;
      const inst = registry.installs[r.id] || null;
      return {
        id: r.id, version: m?.version || null, label: m?.label || r.id, description: m?.description || '', icon: m?.icon || null,
        client: m?.client || 'none', clientEntry: m?.clientEntry || null, server: !!m?.server,
        contributes: m ? { ...m.contributes, themes: (m.contributes.themes || []).map((t) => ({ ...t, ...(r.themes?.[t.id] || {}) })) } : { windows: [], agentTools: [], routes: false, settings: [], themes: [] },
        capabilities: m?.capabilities || { server: { fs: { read: [], write: [] }, childProcess: false, net: [] } },
        capabilitySummary: m ? capabilitySummary(m) : [], capabilitiesHash: hashOf(r),
        needsConsent: needsConsent(m), trusted: hold.held() ? null : isTrusted(r), consentRequired: hold.held() ? null : needsConsent(m) && !isTrusted(r), trustedAt: registry.trust[r.id]?.trustedAt || null,
        trustedBy: isTrusted(r) ? (registry.trust[r.id].by === 'fleet' ? 'fleet' : 'user') : null, // lane engine-distribution (D2): «Installed and trusted by the cluster»
        install: inst ? { source: inst.source, value: inst.value, installedAt: inst.installedAt, updatedAt: inst.updatedAt || null, ref: inst.ref || null, sha: inst.sha || null, credential: inst.credential || null, by: inst.by || 'user', prevSha: inst.prevSha || null } : null, // lane fleet-plugin-catalog: prevSha = the cluster's previous pin
        enabled: hold.held() ? null : !!r.enabled, valid: !!m, errors: r.errors || [], warnings: r.warnings || [], notice: r.notice || null, ...(hold.held() ? { held: true } : {}), // r3305 (a): held ⇒ «on» / «trusted» are unknown, never «off»
        state: m?.server ? r.state : (r.enabled ? 'running' : 'stopped'), lastError: r.lastError || null, news: news.rowOf(r.id),
      };
    });
  }
  /** `shown` = the hash of the surface the person was shown and agreed to: another one by now (an update landed meanwhile) is asked for again */
  function setEnabled(id, on, { trusted = false, shown = null } = {}) {
    heldRefuse(on ? (trusted ? 'enabling (and trusting) a plugin' : 'enabling a plugin') : 'switching a plugin off');   // r3305 (b): no consent asked or recorded over it
    const rec = plugins.get(id);
    let trustedNow = false;
    const was = { enabled: Object.prototype.hasOwnProperty.call(registry.enabled, id) ? [registry.enabled[id]] : null, trust: Object.prototype.hasOwnProperty.call(registry.trust, id) ? [registry.trust[id]] : null };   // B-574d: put back if the write fails
    if (!rec) throw httpErr(404, `unknown plugin "${id}"`);
    if (on && !rec.manifest) throw httpErr(400, `plugin "${id}" is invalid: ${rec.errors.join('; ')}`);
    if (on && needsConsent(rec.manifest)) {
      const hash = hashOf(rec);
      if (trusted && shown && shown !== hash) throw httpErr(409, `"${id}" asks for something else than what was shown — review it again`, { consentRequired: true, capabilities: capabilitySummary(rec.manifest), capabilitiesHash: hash, changed: true, moved: true });
      if (trusted) { registry.trust[id] = { trusted: true, trustedAt: Date.now(), capabilitiesHash: hash }; trustedNow = true; }   // its telemetry after the write that keeps it (B-574d)
      else if (!isTrusted(rec)) {
        const had = registry.trust[id];
        throw httpErr(409, had ? `"${id}" changed its capabilities since you trusted it — review them and enable it with "Enable (trusted)"` : `"${id}" needs your consent: it asks for capabilities beyond the sandbox — review them and enable it with "Enable (trusted)"`,
          { consentRequired: true, capabilities: capabilitySummary(rec.manifest), capabilitiesHash: hash, changed: !!had });
      }
    }
    registry.enabled[id] = !!on;
    if (!saveRegistry()) {   // B-574d (主开发 r4765): a person's own Enable / Disable whose write FAILED is refused BY NAME — nothing changed (memory put back), the switch drawn again as it was
      if (was.enabled) registry.enabled[id] = was.enabled[0]; else delete registry.enabled[id];
      if (was.trust) registry.trust[id] = was.trust[0]; else delete registry.trust[id];
      throw httpErr(500, `the plugin list could not be saved on the server — "${id}" was not ${on ? 'enabled' : 'switched off'}; try again in a minute`, { code: 'write_failed' });
    }
    if (trustedNow) tele('plugin-trusted', id);   // B-574d (round wf_70014efd): counted only once the trust is on disk
    rec.enabled = !!on && !!rec.manifest;
    rec.notice = null;
    if (rec.enabled) { rec.crashes = []; if (rec.state === 'parked') rec.state = 'stopped'; startChild(rec); }
    else stopChild(rec);
    syncShims(); notify();
    tele(on ? 'plugin-enable' : 'plugin-disable', id);
    return list().find((p) => p.id === id);
  }
  function reload() { discover(); for (const rec of plugins.values()) { if (rec.enabled) startChild(rec); else stopChild(rec); } syncShims(); notify(); return list(); }
  function shutdown() { news.stop(); for (const rec of plugins.values()) stopChild(rec); try { hold.stop(); } catch { } }   // r3634: a lift after the stop writes nothing
  function get(id) { return plugins.get(id) || null; }

  /** the code a refusal is answered by (its words on the page) */
  const codeOf = (e) => (e.whyCode === 'vault-locked' ? 'vault-locked' : (e.payload && e.payload.code) || e.code) || null;   // (a locked vault first: its refusal carries the credential's code too)
  /** the manifest that stands on the disk now | null */
  const manifestOf = (id) => { try { return validateManifest(JSON.parse(fs.readFileSync(path.join(pluginsDir, id, 'vibespace-plugin.json'), 'utf-8')), { hostVersion, folderName: id, homeDir: os.homedir(), forbiddenRoots }).manifest; } catch { return null; } };
  async function install({ source, value, file, ref = null, credential = null, by = 'user' } = {}) {
    try { heldRefuse('installing a plugin'); }   // before the installer writes a file
    catch (e) { if (file) fs.rm(String(file), { force: true }, () => { }); throw e; }   // r3634: the uploaded package goes with the refusal
    const r = await installer.install({ source, value, file, ref, credential });
    const prevInst = registry.installs[r.id] || null;
    // CONSENT DOES NOT TRANSFER TO NEW CODE (2.369.43): `enabled` and `trust`
    // are keyed by plugin ID, so installing a DIFFERENT package that declares
    // an already-trusted id used to inherit both — auto-enabled, still trusted,
    // its client module served same-origin without a single dialog (a manifest
    // that copies the trusted one's capability surface even keeps
    // capabilitiesHash identical, so the drift check never fires). The consent
    // fast path survives only for a byte-identical package from the SAME
    // recorded source; anything else is new code and must be reviewed again.
    // THE GATE IS THE REGISTRY, NEVER THE FOLDER (2.369.44): `r.replaced` only
    // says a directory was overwritten, while `enabled` and `trust` live in
    // data/plugin-registry.json keyed by id and OUTLIVE the directory — a
    // hand-deleted plugin folder (or a half-finished install) leaves the
    // consent record behind, and gating the reset on `replaced` let the next,
    // DIFFERENT package under that id land pre-enabled and pre-trusted with no
    // dialog at all. Consent survives only for a byte-identical package from
    // the same recorded source; anything else is new code behind a name the
    // owner trusted.
    const sameSource = !!prevInst && prevInst.source === r.source && prevInst.value === r.value && (prevInst.ref || null) === (r.ref || null);
    const sameContent = !!prevInst && !!prevInst.contentHash && prevInst.contentHash === r.contentHash;
    const reconsent = !(sameSource && sameContent) && (!!registry.enabled[r.id] || !!registry.trust[r.id]);
    if (reconsent) { registry.enabled[r.id] = false; delete registry.trust[r.id]; }
    // lane fleet-plugin-catalog: the cluster moved its pin ⇒ the record keeps the sha it moved FROM (the row: «Updated by the
    // cluster · <old> → <new> · <when>»); any other install drops it
    const prevSha = by === 'fleet' && r.source === 'git' && prevInst && prevInst.source === 'git' && prevInst.sha && r.sha && prevInst.sha !== r.sha ? prevInst.sha : null;
    registry.installs[r.id] = { source: r.source, value: r.value, contentHash: r.contentHash || null, installedAt: prevInst?.installedAt || Date.now(), updatedAt: prevInst ? Date.now() : null,
      ...(r.source === 'git' ? { ref: r.ref || null, sha: r.sha || null, credential: credential || null, by: by === 'fleet' ? 'fleet' : 'user', ...(prevSha ? { prevSha } : {}) } : {}) };
    // D2: the cluster's install of the id it names, at the sha it pins ⇒ trusted + enabled, the trust bound to this package
    const f = by === 'fleet' ? fleetNamed() : null;
    const fleetTrust = !!f && f.plugin === r.id && /^[0-9a-f]{40}$/.test(f.ref) && r.sha === f.ref && !!r.contentHash;
    if (fleetTrust) {
      const m0 = manifestOf(r.id);
      if (m0) { registry.trust[r.id] = { trusted: true, trustedAt: Date.now(), capabilitiesHash: capabilitiesHash(m0), by: 'fleet', sha: r.sha, contentHash: r.contentHash }; registry.enabled[r.id] = true; tele('plugin-trusted-by-fleet', r.id); }
    } else if (by === 'fleet') log.warn?.(`[plugins] ${r.id}: installed by the cluster but NOT pre-trusted — ${!f ? 'the fleet names no engine plugin' : f.plugin !== r.id ? `the fleet names ${f.plugin}` : !/^[0-9a-f]{40}$/.test(f.ref) ? 'the fleet pins no full commit sha (a tag is never the trust anchor)' : `the clone arrived at ${r.sha}, the fleet pins ${f.ref}`}; the owner enables it`);
    saveRegistry();
    const prev = plugins.get(r.id);
    if (prev) stopChild(prev);
    discover();
    const rec = plugins.get(r.id);
    if (rec && reconsent && !fleetTrust) { rec.notice = 'a different package under the same id — review what it asks for and enable it again'; log.warn?.(`[plugins] ${r.id}: ${rec.notice}`); tele('plugin-replaced-untrusted', r.id); }
    if (rec?.enabled) { rec.crashes = []; startChild(rec); }
    news.settle(r.id); syncShims(); notify();
    if (r.source === 'git' || (prevInst && prevInst.source === 'git')) gitTestWaitsMoved();
    tele('plugin-install', `${source} ${r.id}@${r.version}${r.replaced ? ' (replaced)' : ''}`);
    const plugin = list().find((p) => p.id === r.id);
    return { plugin, replaced: r.replaced, previous: r.previous, warnings: r.warnings, disabled: reconsent && !fleetTrust, consentRequired: reconsent && !fleetTrust && !!plugin?.needsConsent, notice: reconsent && !fleetTrust ? rec?.notice || null : null, ref: r.ref || null, sha: r.sha || null, trustedBy: fleetTrust ? 'fleet' : null };
  }
  async function uninstall(id) {
    heldRefuse('removing a plugin');   // r3305 (c): nothing is moved to the trash by the registry's silence
    const rec = plugins.get(id);
    if (!rec) throw httpErr(404, `unknown plugin "${id}"`);
    stopChild(rec);
    const trashPath = await installer.trash(id, { reason: 'uninstall' });
    const wasGit = !!registry.installs[id] && registry.installs[id].source === 'git';
    delete registry.enabled[id]; delete registry.trust[id]; delete registry.installs[id]; news.forget(id); saveRegistry();
    plugins.delete(id);
    discover(); syncShims(); notify();
    if (wasGit) gitTestWaitsMoved();
    log.log?.(`[plugins] uninstalled ${id} → ${trashPath || '(nothing on disk)'}`);
    tele('plugin-uninstall', id);
    return { ok: true, id, trash: trashPath };
  }
  /** its program has ended (or did not within CHILD_END_MS: stopChild's own SIGKILL falls before that), so its folder is not moved from under it */
  const childEnded = (child) => (!child || child.exitCode !== null || child.signalCode !== null ? Promise.resolve()
    : new Promise((done) => { const t = setTimeout(done, CHILD_END_MS); child.once('exit', () => { clearTimeout(t); done(); }); }));
  /** Row B-44c1: THE PROGRAM RUNS ON WHILE ITS UPDATE IS FETCHED. It is stopped when the new package lies ready, right before the folder is
   *  moved (`onReady`); a source that is gone, a package that is refused, a move that fails leave the installed one, and it goes on.
   *  `expect` = the fingerprint of the package the dialog showed: another one is not installed (`plugin_moved_on`). `consent` = the press agreed to what that
   *  package asks for: written down as the consent dialog writes it, for exactly this package. */
  async function update(id, { expect = null, consent = false } = {}) {
    heldRefuse('updating a plugin');
    const rec = plugins.get(id);
    if (!rec) throw httpErr(404, `unknown plugin "${id}"`);
    const inst = registry.installs[id];
    if (!inst) throw httpErr(400, `"${id}" has no recorded install source (it was placed by hand) — reinstall it through Install plugin… to make it updatable`);
    if (byCluster(id)) throw httpErr(409, `"${id}" follows the version your cluster names; the cluster updates it`, { code: 'updated_by_cluster' });
    if (inst.source === 'zip') throw httpErr(400, `"${id}" was installed from an uploaded file — upload the new .vsp through Install plugin… (it replaces the installed copy)`);
    updating.add(rec.id);
    try { return await updated(id, rec, inst, { expect, consent }); } finally { updating.delete(rec.id); }
  }
  async function updated(id, rec, inst, { expect, consent }) {
    let stopped = false;
    const onReady = async (pkg) => {
      if (expect && pkg.contentHash !== expect) throw httpErr(409, `the source of "${id}" holds another package than the one that was shown — nothing was replaced; read what changed again`, { code: 'plugin_moved_on' });
      if (registry.installs[id] !== inst) throw httpErr(409, `"${id}" was installed anew or removed while its update was fetched — nothing was replaced`);
      const child = rec.child; stopped = !!child || !!rec._restartTimer;
      stopChild(rec); await childEnded(child);
    };
    let r;
    try { const at = (await news.target(id)) || inst; r = await installer.install({ source: inst.source, value: at.value, expectId: id, ref: at.ref || null, credential: inst.credential || null, onReady }); }   // (the version that its row and the dialog name, B-5e72)
    catch (e) {
      const now = plugins.get(id); if (now && now.enabled && !now.child && (stopped || (now.state !== 'parked' && !now._restartTimer))) { startChild(now); notify(); }   // (…or switched on while its folder was held: that start waited for this)
      const m = manifestOf(id), kept = !installer.moving(id) && registry.installs[id] === inst && !!m && !!rec.manifest && m.version === rec.manifest.version;   // read, never assumed: the one before stands, and nobody is moving it
      throw Object.assign(e, { payload: { ...(e.payload || {}), ...(codeOf(e) ? { code: codeOf(e) } : {}), kept } });
    }
    // lane plugin-update-button: NOTHING NEW at the source — a git ref still at the recorded commit, any other source the same
    // package fingerprint — so the row's toast says «already up to date» instead of «Updated to» the version it already had
    const unchanged = inst.source === 'git' ? !!r.sha && r.sha === inst.sha : !!r.contentHash && r.contentHash === inst.contentHash;
    // Update = the owner deliberately pulling a new version of THIS plugin from
    // the source they already chose; consent rides along (a changed capability
    // surface still trips the discovery drift check). The new fingerprint must
    // be recorded, or a later reinstall would compare against a stale one.
    registry.installs[id] = { ...inst, value: r.value, contentHash: r.contentHash || null, updatedAt: Date.now(), ...(inst.source === 'git' ? { ref: r.ref || null, sha: r.sha || null } : {}) };
    let agreed = false;
    if (expect && consent && registry.enabled[id]) { const m = manifestOf(id); if (m && asksConsent(id, m)) { registry.trust[id] = { trusted: true, trustedAt: Date.now(), capabilitiesHash: capabilitiesHash(m) }; agreed = true; } }
    const saved = saveRegistry(); if (agreed && saved) tele('plugin-trusted', id);   // B-574d's law: counted once it is on the disk; a write that failed is said in the answer (`unsaved`)
    discover();
    const fresh = plugins.get(id);
    if (fresh?.enabled) { fresh.crashes = []; startChild(fresh); }
    news.settle(id); syncShims(); notify();
    if (inst.source === 'git') gitTestWaitsMoved();
    tele('plugin-update', `${inst.source} ${id}@${r.version}`);
    return { plugin: list().find((p) => p.id === id), previous: r.previous, warnings: r.warnings, unchanged, ...(saved ? {} : { unsaved: true }) };
  }

  /** an update that a stop of the hub cut in two is put right (row B-44c1): at the start, or once the registry reads: it says which plugins are installed */
  const mendCut = () => { if (autoStart && !hold.held()) installer.putBack((id) => !!registry.installs[id]).then((ids) => { if (ids.length) reload(); }).catch((e) => log.warn?.(`[plugins] the trash could not be read for an update that was cut short (${(e && e.code) || 'error'})`)); };

  // ── routes ──
  if (app) {
    const sendErr = (res, e) => res.status(e.status || 500).json({ error: e.message, ...(e.payload || {}) });
    app.get('/api/plugins/manifests', (req, res) => { let fleet = null; try { fleet = fleetStatus() || null; } catch { fleet = null; } res.json({ plugins: list(), hostVersion, ...(fleet ? { fleet } : {}), ...listMeta() }); });
    app.post('/api/plugins/manifests/reload', (req, res) => res.json({ plugins: reload() }));
    app.post('/api/plugins/manifests/:id/enabled', (req, res) => {
      if (req.body?.enabled && !ownPress(req, res, 'Switching a plugin on')) return;
      try { res.json({ plugin: setEnabled(String(req.params.id), !!req.body?.enabled, { trusted: req.body?.trusted === true, shown: req.body?.capabilitiesHash ? String(req.body.capabilitiesHash) : null }) }); }
      catch (e) { sendErr(res, e); }
    });
    app.get('/api/plugins/manifests/:id/capabilities', (req, res) => {
      const rec = plugins.get(String(req.params.id));
      if (!rec) return res.status(404).json({ error: 'unknown plugin' });
      res.json({ id: rec.id, valid: !!rec.manifest, needsConsent: needsConsent(rec.manifest), trusted: hold.held() ? null : isTrusted(rec), trust: hold.held() ? null : registry.trust[rec.id] || null, ...(hold.held() ? { held: hold.words(), code: HELD_CODE } : {}), capabilitiesHash: hashOf(rec), capabilities: rec.manifest?.capabilities || null, summary: rec.manifest ? capabilitySummary(rec.manifest) : [] });
    });
    // INSTALL: JSON { source, value } or multipart (source=zip, field "file" = the .vsp)
    let uploadMw = (req, res, next) => next();
    try {
      const multer = require('multer');
      // B-3767: the .vsp lands in THIS hub's own temp folder (src/server/hub-tmp.js), never a machine-wide name; a refusal is said
      const up = multer({ storage: require('./hub-tmp.js').hubTmpStorage(multer, 'plugin-uploads', { dataDir: path.join(rootDir, 'data') }), limits: { fileSize: require('./plugin-install.js').MAX_ZIP_BYTES, files: 1 } }).single('file');
      uploadMw = (req, res, next) => up(req, res, (err) => (err ? res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : (err.status || 400)).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'the .vsp is larger than 50 MB' : err.message, code: err.code || undefined }) : next()));
    } catch (e) { log.warn?.('[plugins] multer unavailable — .vsp uploads disabled: ' + e.message); }
    app.post('/api/plugins/install', (req, res, next) => { if (ownPress(req, res, 'Installing a plugin')) next(); }, uploadMw, async (req, res) => {   // (asked before a byte of the package is taken in)
      // lane engine-distribution: a git install's `ref` + `credential` (null | 'plugin-git' — a person never types a token here)
      const cred = req.body?.credential == null || req.body.credential === '' ? null : String(req.body.credential);
      if (cred && cred !== 'plugin-git') return res.status(400).json({ error: 'credential must be plugin-git (Integrations → Plugins → Plugin Git repository) or none', code: 'plugin_git_credential' });
      try { res.json(await install({ source: req.body?.source, value: req.body?.value, file: req.file?.path || null, ref: req.body?.ref || null, credential: cred, by: 'user' })); }
      catch (e) { tele('plugin-install-failed', `${req.body?.source || '?'} ${e.message}`); sendErr(res, e); }
    });
    app.delete('/api/plugins/manifests/:id', async (req, res) => { try { res.json(await uninstall(String(req.params.id))); } catch (e) { sendErr(res, e); } });
    app.post('/api/plugins/manifests/:id/update', async (req, res) => {
      if (!ownPress(req, res, 'Updating a plugin')) return;
      try { res.json(await update(String(req.params.id), { expect: req.body?.expect ? String(req.body.expect) : null, consent: req.body?.consent === true })); }
      catch (e) { tele('plugin-update-failed', `${req.params.id} ${e.message}`); sendErr(res, e); }
    });
    // row B-44c1: a look for new versions — the list opens (`why: 'open'`: only when the last one is over an hour old) or a person presses «Look
    // now». A person's own page alone: the look asks other people's hosts, with the saved credential
    const personOnly = (req, res) => { const why = ownerPageWhy(req); if (why) res.status(403).json({ error: 'only a person on their own page may ask this', code: 'human_only' }); return !why; };
    app.post('/api/plugins/look', (req, res) => {   // answered at once: what it finds is told to every page (plugins-manifests-updated)
      if (!personOnly(req, res)) return;
      try { heldRefuse('looking for new versions'); if (req.body?.why === 'open') news.opened(); else news.look().catch(() => { }); res.json(listMeta()); } catch (e) { sendErr(res, e); }
    });
    app.post('/api/plugins/manifests/:id/whats-new', async (req, res) => {   // what the Update dialog shows: the package is read now
      if (!personOnly(req, res)) return;
      try { heldRefuse('reading what changed'); res.json(await news.open(String(req.params.id), { lang: ['zh', 'ja'].includes(req.body?.lang) ? req.body.lang : 'en' })); }
      catch (e) { sendErr(res, Object.assign(e, { payload: { ...(e.payload || {}), code: codeOf(e) || undefined } })); }
    });
    app.post('/api/plugins/manifests/:id/skip', (req, res) => {
      if (!personOnly(req, res)) return;
      try {
        heldRefuse('skipping a version'); const key = req.body?.key == null ? null : String(req.body.key), r = news.skip(String(req.params.id), key);
        if (r === 'gone') throw httpErr(409, 'something else was found since — look at the row again', { code: 'news_moved_on' });
        if (r === 'unsaved') throw httpErr(500, 'the plugin list could not be saved on the server — nothing changed; try again in a minute', { code: 'write_failed' });
        res.json({ ok: true, plugins: list(), ...listMeta() });
      } catch (e) { sendErr(res, e); }
    });
    // plugin assets: declared theme files (any tier) → the trusted client
    // module (same-origin, consent-gated) → iframe-tier ui/ (opaque-origin sandbox)
    app.get('/plugins/:id/*', (req, res) => {
      const rec = plugins.get(String(req.params.id));
      const rel = String(req.params[0] || '');
      if (!rec || !rec.enabled || !rec.manifest) return res.status(404).type('text').send('plugin not found or disabled');
      if (installer.moving(rec.id)) return res.status(409).type('text').send(`the plugin "${rec.id}" is being moved right now — try again in a moment`);   // r15384 (2) a: its folder may hold another package already, its consent not judged yet
      const inside = (root, p) => p === root || p.startsWith(root + path.sep);
      const theme = rec.manifest.contributes.themes.find((t) => t.file === rel);
      if (theme) {
        const fp = path.resolve(rec.dir, rel);
        if (!inside(path.resolve(rec.dir), fp) || !fs.existsSync(fp)) return res.status(404).type('text').send('not found');
        res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-cache');
        res.type('application/json');
        return fileReader(fp, res).pipe(res);   // 主开发 r9801 (4): a file that cannot be read (a folder, gone, EMFILE) ends the answer, never the hub
      }
      if (rec.manifest.client === 'module' && rel === rec.manifest.clientEntry) {
        if (!isTrusted(rec)) return res.status(403).json({ error: `plugin "${rec.id}" is not trusted — its client module loads only after you enable it with "Enable (trusted)" (⚙ → Plugins)`, consentRequired: true });
        const fp = path.resolve(rec.dir, rel);
        if (!inside(path.resolve(rec.dir), fp) || !fs.existsSync(fp)) return res.status(404).type('text').send('not found');
        res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-cache');
        res.type('text/javascript; charset=utf-8'); // same-origin by design: NO sandbox CSP here
        return fileReader(fp, res).pipe(res);   // r9801 (4)
      }
      if (rec.manifest.client === 'none') return res.status(404).type('text').send('plugin has no UI');
      const uiRoot = path.resolve(rec.dir, 'ui');
      const fp = path.resolve(uiRoot, rel);
      if (!inside(uiRoot, fp)) return res.status(400).type('text').send('bad path');
      let st; try { st = fs.statSync(fp); } catch { return res.status(404).type('text').send('not found'); }
      if (!st.isFile()) return res.status(404).type('text').send('not found');
      res.setHeader('Content-Security-Policy', SANDBOX_CSP);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-cache');
      res.type(MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream');
      fileReader(fp, res).pipe(res);   // r9801 (4)
    });
    // proxied plugin routes (server tier) — after cookie auth like every /api/*.
    // The reply is DATA on the APP ORIGIN, never a document: a plugin that is
    // enabled without consent picked its own content-type, so
    // `contentType: 'text/html'` + a <script> was same-origin XSS against
    // VibeSpace itself (2.369.43). Every proxied reply rides nosniff + an
    // opaque-origin sandbox CSP, and a document type from an untrusted plugin
    // is served as text (loudly, once per plugin). Plugin UI belongs in ui/.
    app.all('/api/plugins/:id/x/*', async (req, res) => {
      const rec = plugins.get(String(req.params.id));
      if (!rec || !rec.enabled || !rec.manifest?.contributes?.routes) return res.status(404).json({ error: 'plugin route not found' });
      try {
        const r = await ask(rec, { t: 'route', method: req.method, path: '/' + String(req.params[0] || ''), query: req.query || {}, headers: { 'content-type': req.headers['content-type'] || '' }, body: req.body ?? null });
        const status = Number(r.status) || 200;
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Security-Policy', PROXY_CSP);
        if (r.body !== undefined && typeof r.body !== 'string') return res.status(status).json(r.body);
        let ct = String(r.contentType || 'text/plain');
        if (!/^[\w.+-]+\/[\w.+-]+/.test(ct)) ct = 'text/plain; charset=utf-8'; // not a media type ⇒ express would look it up as an extension
        if (DOCUMENT_CT.test(ct) && !isTrusted(rec)) {
          if (!rec._ctWarned) { rec._ctWarned = true; log.warn?.(`[plugins] ${rec.id}: route answered ${ct} — served as text/plain (a document content-type on the app origin needs "Enable (trusted)"); serve UI from ui/ instead`); }
          ct = 'text/plain; charset=utf-8';
        }
        return res.status(status).type(ct).send(r.body === undefined ? '' : String(r.body));
      } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
    });
    // agent tool calls: under /api/agent/ (cookie-exempt like every agent
    // endpoint) — the route REQUIRES the session's vsst_ bearer (agentAuth)
    app.post('/api/agent/plugin-tool/:id/:name', async (req, res) => {
      // r3305: the agent is told why, never «not found» — r3634: only an agent with its session (a caller without one learns nothing of it)
      if (hold.held()) { let s0 = null; try { s0 = agentAuth(req) || null; } catch { s0 = null; } if (!s0) return res.status(401).json({ ok: false, error: 'missing or unknown session token (vsst_)' }); return res.status(503).json({ ok: false, code: HELD_CODE, error: hold.words() }); }
      const rec = plugins.get(String(req.params.id));
      const tool = rec?.manifest?.contributes?.agentTools?.find((t) => t.name === String(req.params.name));
      if (!rec || !rec.enabled || !tool) return res.status(404).json({ ok: false, error: 'plugin tool not found' });
      let session = null;
      try { session = agentAuth(req) || null; } catch { session = null; }
      if (!session) return res.status(401).json({ ok: false, error: 'missing or unknown session token (vsst_)' });
      try {
        const r = await ask(rec, { t: 'tool', name: tool.name, args: (req.body && typeof req.body.args === 'object') ? req.body.args : {}, session: session ? { sessionId: session.sessionId || null } : null });
        res.status(r.ok === false ? 400 : 200).json({ ok: r.ok !== false, output: r.output ?? '', error: r.error || undefined });
      } catch (e) { res.status(e.status || 500).json({ ok: false, error: e.message }); }
    });
  }

  discover();
  if (autoStart) {
    for (const rec of plugins.values()) if (rec.enabled) startChild(rec);
    mendCut(); news.start();
  }
  syncShims();
  // lane engine-distribution: the Plugin Git credential's Test — `git ls-remote` of a repository this instance knows on the
  // credential's host (the fleet's source, else a recorded git install) — a human's click through the integration store
  try {
    const store = typeof integrations === 'function' ? integrations() : integrations;
    const PI = require('./plugin-install.js');
    const hostOf = (values) => String((values && values.host) || '').trim().toLowerCase();
    /** the one repository this instance knows on `host` (the fleet's source, else a recorded git install) → its URL | null */
    const knownRepoOn = (host) => {
      const f = (() => { try { return fleetEngine(); } catch { return null; } })();
      const urls = [f && f.source && f.source.git, ...Object.values(registry.installs).filter((i) => i && i.source === 'git').map((i) => i.value)].filter(Boolean);
      return urls.find((u) => PI.gitHostOf(u) === host) || null;
    };
    // B-3b8e (4b — the coordinator's ruling (B)): the Test is OFFERED only once a repository on the credential's host is known;
    // until then the card says when it will be (after the first install from that host) — never a door that can only refuse
    const waits = ({ values }) => (knownRepoOn(hostOf(values)) ? null : { code: 'repository-unknown', params: { host: hostOf(values) } });
    if (store && typeof store.registerTest === 'function') store.registerTest('plugin-git', async ({ resolved }) => {
      const host = hostOf(resolved && resolved.values);
      const url = knownRepoOn(host);
      if (!url) return { ok: false, error: `no repository on ${host || 'that host'} is known here yet — install one from it first; the Test reaches it with git ls-remote` };   // B-d073: no menu path — the card that runs it draws the Plugins door on its wait line
      try { const r = await installer.testCredential(url); return { ok: true, detail: `${r.host} answered git ls-remote with this credential${r.head ? ` (HEAD ${r.head.slice(0, 12)})` : ''}` }; }
      catch (e) { return { ok: false, error: `${e.message}${e.code ? ` [${e.code}]` : ''}` }; }
    }, { waits });
  } catch (e) { log.warn?.(`[plugins] the Plugin Git credential's Test is not registered (${e && e.message})`); }
  /** The install record of an id (the boot job compares it — source, value, ref — and never re-pulls the same). */
  const installRecord = (id) => (registry.installs[id] ? { ...registry.installs[id] } : null);
  return { list, get, setEnabled, reload, shutdown, discover, syncShims, shimNames, install, uninstall, update, askRoute, comesBack, installRecord, news, count: () => plugins.size, isTrusted: (id) => { if (hold.held()) return null; const r = plugins.get(id); return !!r && isTrusted(r); },
    held: () => hold.held(), heldWords: () => hold.words(), onLift: (fn) => { if (typeof fn === 'function' && hold.held()) liftWaiters.add(fn); }, SANDBOX_CSP, pluginsDir, shimDir, trashDir: installer.trashDir };
}

module.exports = { create, SANDBOX_CSP, readThemeFile, classifyExit, deniedWords };
