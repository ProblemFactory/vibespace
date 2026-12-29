// WHICH CHROME BUILD A PROFILE RUNS — THE WORDS (lane browser-admin 2a, 2026-10-01 — the owner: "不能pin指定版本").
// PURE, DOM-free, imports nothing, `t` injected. The server sends STRUCTURE — a profile's `browser` choice ({kind:'default'}
// | {kind:'build', version} | {kind:'path', path}), the build its browser RUNS (its own /json/version, `runningBuild`),
// a missing build's mark, a machine's build list (src/browser-builds.js `buildsView`) — and this file says it: the
// profile card's line, the Change build… dialog's rows (every build a row; one that cannot be picked greyed WITH its
// reason as text), the sentences above its button, a refusal by its CODE. The server's English is the agent's.
// lane engine-plugin: + a browser ENGINE plugin ({kind:'plugin', id}) — the «自研内核» card: the probe's version, never a path.
const i18nKey = (s) => s;
const ENGINE_ID_RE = /^[a-z0-9][a-z0-9-]*\.[a-z0-9][a-z0-9-]*$/; // = src/plugin-manifest.js ID_RE

const VERSION_RE = /^\d{2,4}(?:\.\d{1,6}){2,3}$/;
const majorOf = (v) => { const n = Number(String(v || '').split('.')[0]); return Number.isInteger(n) && n > 0 ? n : null; };
const normalize = (c) => {
  if (!c || typeof c !== 'object') return { kind: 'default' };
  if (c.kind === 'build' && VERSION_RE.test(String(c.version || ''))) return { kind: 'build', version: String(c.version) };
  if (c.kind === 'path' && typeof c.path === 'string' && c.path.startsWith('/')) return { kind: 'path', path: c.path };
  if (c.kind === 'plugin' && ENGINE_ID_RE.test(String(c.id || ''))) return { kind: 'plugin', id: String(c.id) };
  return { kind: 'default' };
};

/** A choice in a sentence: "Chrome 151.0.7922.34" / "the automatic choice — usually the newest Chrome the browser driver installed" / "the chrome at /opt/x/chrome". */
export function choiceWords(choice, t) {
  const c = normalize(choice);
  if (c.kind === 'build') return t(i18nKey('Chrome {version}'), { version: c.version });
  if (c.kind === 'path') return t(i18nKey('the chrome at {path}'), { path: c.path });
  if (c.kind === 'plugin') return t(i18nKey('the custom kernel ({id})'), { id: c.id });
  return t(i18nKey("the automatic choice — usually the newest Chrome the browser driver installed"));
}

/** B-a470: an engine plugin that answered its probe with ITS OWN error (`failed` = src/browser-engines.js pluginErrorOf) — quoted
 *  (its code, its message: the plugin's words, never translated); Node's ERR_ACCESS_DENIED said for what it is. '' = no such fact. */
export function engineFailedWords(f, plugin, t) {
  if (!f || typeof f !== 'object' || !(f.code || f.message)) return '';
  const what = [f.code, f.message].filter(Boolean).map(String).join(': ');
  if (f.code === 'ERR_ACCESS_DENIED' || /ERR_ACCESS_DENIED/.test(String(f.message || ''))) {
    return f.resource ? t(i18nKey('{plugin} · its plugin was denied {resource}, outside its own folder (ERR_ACCESS_DENIED) — a bug in the plugin, unless its manifest declares that path'), { plugin, resource: String(f.resource) })
      : t(i18nKey('{plugin} · its plugin was denied a path outside its own folder (ERR_ACCESS_DENIED) — a bug in the plugin, unless its manifest declares that path'), { plugin });
  }
  return t(i18nKey('{plugin} · its plugin failed: {what}'), { plugin, what });
}
/** B-cf42: what an engine profile's RUNNING kernel answers when it is not what its plugin's probe says (`kl` = the profile's
 *  `kernelLive` mark / the engine row's `live`: {why: 'standard' | 'features', probe, live}) — the live answer, in words. */
const KERNEL_FEATURE_WORDS = Object.freeze({ surfaces: i18nKey('page prompts'), webauthn: i18nKey('passkeys'), credentials: i18nKey('sign-in notes') });
export function liveKernelWords(kl, t) {
  if (!kl || typeof kl !== 'object' || !kl.why) return '';
  if (kl.why === 'standard') return t(i18nKey('its running browser answers as standard Chrome, not as this kernel'));
  if (kl.why === 'protocol') return t(i18nKey('its running kernel speaks another VibeSpace kernel protocol'));
  const words = (a) => (Array.isArray(a) && a.length ? a.map((f) => (KERNEL_FEATURE_WORDS[f] ? t(KERNEL_FEATURE_WORDS[f]) : String(f))).join(', ') : t(i18nKey('none')));
  return t(i18nKey('its running kernel offers {live}; its plugin says {probe}'), { live: words(kl.live), probe: words(kl.probe) });
}
/** lane engine-plugin: one engine row's sub-line — its plugin and the kernel's version (the probe's fact; never a path), or
 *  why it cannot be picked (the refusal by its code, the kernel's state). Lane engine-distribution: the kernel's download as
 *  it runs / why it failed; the version VibeSpace MEASURED («measured x») beats the plugin's word, which beats the declared
 *  one («declared x (not measured)»); a verified receipt says so. B-cf42: + what its running browsers answer when that is not
 *  what its probe says (`e.live`). B-0bc7: `door` — the Settings row's words, where «Download kernel» stands. */
export function engineNote(e, t, { door = false } = {}) {
  const base = engineNoteOf(e, t, { door });
  const lw = base && e && !e.code && e.live && Number(e.live.n) > 0 ? liveKernelWords(e.live, t) : '';
  return lw ? base + ' · ' + t(i18nKey('{n} browser(s) on it: {live}'), { n: Number(e.live.n), live: lw }) : base;
}
function engineNoteOf(e, t, { door = false } = {}) { // B-0bc7: `door` — the Settings row's words, where «Download kernel» stands
  if (!e || typeof e !== 'object') return '';
  const plugin = String(e.label || e.id || '');
  if (e.code) return engineFailedWords(e.failed, plugin, t) || buildRefusalWords({ code: e.code }, t) || t(i18nKey('{plugin} does not answer as a browser engine.'), { plugin });
  // lane engine-spi-egress L1b: the OWNER's program (source 'user') — judged by VibeSpace, never downloaded: no download word, ever
  if (e.source === 'user') {
    const b = e.binary && typeof e.binary === 'object' ? e.binary : null;
    if (b && b.code === 'browser_engine_kernel_missing') return t(i18nKey('{plugin} · no program set (its Program file setting)'), { plugin });
    if (b) return t(i18nKey("{plugin} · the program you named can't be run ({why})"), { plugin, why: userWhyWords(b.why, t) });
    if (e.measuredVersion) return t(i18nKey('{plugin} · measured {version}'), { plugin, version: String(e.measuredVersion) });
    // L1b r2: a version is THIS file's measurement only — a program not measured yet (new, replaced) says so, never an older one's
    if (e.measureFailed) return t(i18nKey('{plugin} · the program did not say its version'), { plugin });
    return t(i18nKey('{plugin} · not measured yet — VibeSpace measures the program at its next launch'), { plugin });
  }
  const k = e.kernel && typeof e.kernel === 'object' ? e.kernel : null;
  // lane kernel-asset-credential: the road the download takes — a release asset of the plugin's own repository, with its credential
  const road = k && k.credential === 'plugin-git' ? ' · ' + t(i18nKey("from the plugin repository's Release (with the Plugin Git credential)")) : '';
  if (!e.installed) {
    if (k && k.state === 'downloading') return (k.total ? t(i18nKey('{plugin} · downloading its kernel… {pct}%'), { plugin, pct: Math.min(100, Math.floor((100 * Number(k.bytes || 0)) / Number(k.total))) }) : t(i18nKey('{plugin} · downloading its kernel…'), { plugin })) + road;
    if (k && k.state === 'failed' && k.code === 'engine_node_unsupported') return t(i18nKey('{plugin} · its kernel needs Node {need} or later to unpack — this VibeSpace runs on Node {node}; nothing was downloaded'), { plugin, need: String(k.need || '22.15'), node: String(k.node || '?') });
    if (k && k.state === 'failed' && k.code === 'engine_kernel_aside') return t(i18nKey('{plugin} · its previous kernel is set aside and could not be put back in its place — VibeSpace tries again at the next start'), { plugin });
    if (k && k.state === 'failed' && k.code) return t(i18nKey('{plugin} · its kernel could not be downloaded: {why}'), { plugin, why: kernelFailWords(k.code, t) }) + (/^(?:vault_locked|kernel_credential_unusable|kernel_asset_browser_form)$/.test(k.code) ? '' : road);
    return t(i18nKey('{plugin} · its kernel is not installed on this computer.'), { plugin }) + (k && k.discarded ? ' · ' + discardedWords(k.discarded, t) : ''); // r4 (N4)
  }
  if (!e.executable) return t(i18nKey("{plugin} · its kernel can't be run."), { plugin });
  // lane fleet-plugin-catalog: a new kernel downloaded while a browser ran this one — a running browser is never swapped under
  // r3 (N2): a start waiting for the new kernel to land says so (bounded) — before that, the kernel that waits beside the running one
  // r4 (N4): the last download DISCARDED at its landing says why (else nothing on any surface the owner sees did) — r5 (m1): BESIDE
  // the kernel that waits (a refused staging keeps it; the card says both) — r6 (n4): ONE version, ONE sentence: a discarded download
  // of the very kernel that waits is said as a SECOND download of it
  const nx = k && k.next && k.next.version ? k.next : null, dk = k && k.discarded ? k.discarded : null;
  const again = !!(nx && dk && (dk.version === nx.version || (dk.sha256 && dk.sha256 === nx.sha256)));
  const kept = nx ? ' · ' + nextKernelWords(nx, t, { door, holders: e.kernelHolders || null }) : '', gone = dk ? ' · ' + discardedWords(dk, t, { again }) : '';
  const verified = (e.integrity && e.integrity.verified === true ? ' · ' + t(i18nKey('verified')) : '') + (k && k.landing ? ' · ' + t(i18nKey('waiting for the new kernel to land (≤ {s} s)'), { s: String(k.landing.waitS) }) : kept + gone);
  if (e.measuredVersion) return t(i18nKey('{plugin} · measured {version}'), { plugin, version: String(e.measuredVersion) }) + verified;
  if (e.version) return t(i18nKey('{plugin} · version {version}'), { plugin, version: String(e.version) }) + verified;
  if (e.declaredVersion) return t(i18nKey('{plugin} · declared {version} (not measured)'), { plugin, version: String(e.declaredVersion) }) + verified;
  return t(i18nKey('{plugin} · the kernel did not say its version'), { plugin }) + verified;
}
/** lane fleet-plugin-catalog r4 (N4): a download DISCARDED at its landing (`kernelFact().discarded`) — why, in the owner's words.
 *  r6 (n4): `again` — it was a second download of the kernel that waits (the card names that version once); (n3) `lost` — a waiting
 *  kernel a stop of VibeSpace cut off between its renames, which the record no longer names. */
export function discardedWords(d, t, { again = false } = {}) {
  const why = d && d.why === 'untrusted' ? t(i18nKey('its package was no longer trusted when it arrived'))
    : d && d.why === 'stale' ? (d.mover === 'cluster' ? t(i18nKey('the cluster moved its pin while it downloaded')) : t(i18nKey('its plugin named another kernel while it downloaded')))
      : d && d.why === 'lost' ? t(i18nKey('VibeSpace stopped while setting it beside its place'))
        : t(i18nKey('its plan changed as it landed'));
  if (again) return t(i18nKey('a second download of it was discarded — {why}'), { why });
  return t(i18nKey('its new kernel {version} was discarded — {why}'), { version: String((d && d.version) || ''), why });
}
/** lane ui-plain-words browser-live-16: a conversation's own browser by its record's label `(ephemeral) <name>`
 *  (src/browser-profiles.js ephemeralLabel, stored) in words — «临时浏览器 · <name>» (the panel's rows, the waiting kernel's holders). */
export function temporaryBrowserWords(label, t) {
  const n = String(label || '').replace(/^\(ephemeral\)\s*/, '').trim();
  return t(i18nKey('Temporary browser · {name}'), { name: !n || n === 'this conversation' ? t(i18nKey('this conversation')) : n });
}
const holderWords = (label, t) => { const s = String(label || '').trim(); return /^\(ephemeral\)/.test(s) ? temporaryBrowserWords(s, t) : s; };
/** lane fleet-plugin-catalog: a new kernel that WAITS beside the running one (`kernelFact().next`). r8 (s3): one that could not
 *  be read when last asked (`next.unread` — the error) says so, whoever holds the place.
 *  Row B-4112 unit 2: EVERY start runs the kernel in its place until no program runs from it (engine-distribution landNext), so
 *  this never says «the next start». `holders` = the browsers known to run on it (`{n, names}` — the keeper's engine row): their
 *  count and up to three names. The place's own check reads processes, not records: the names can be fewer than what holds it,
 *  so no sentence says the kernel lands once the named ones stop; none known ⇒ no count at all, never «0». */
export function nextKernelWords(next, t, { door = false, holders = null } = {}) {
  // B-0bc7: …and, where the door stands (the Settings engine row — never Change build… or New profile…, which have none), names it
  if (next && next.unread) return t(i18nKey('the waiting kernel {version} could not be read ({code}) — it is kept beside its place and asked again at the next start'), { version: String(next.version || ''), code: String(next.unread) }) + (door ? ' · ' + t(i18nKey('press «Download kernel» to fetch it again')) : '');
  const version = String((next && next.version) || ''), n = holders ? Number(holders.n) || 0 : 0;
  const names = (holders && Array.isArray(holders.names) ? holders.names : []).slice(0, 3).map((l) => holderWords(l, t)).filter(Boolean), more = n - names.length;
  if (!names.length) return t(i18nKey('new kernel {version} downloaded — browsers start on the current one until no browser runs on it'), { version });
  if (more > 0) return t(i18nKey('new kernel {version} downloaded — {n} browser(s) still on the current one ({names} and {more} more); browsers start on the current one until no browser runs on it'), { version, n, names: names.join(', '), more });
  return t(i18nKey('new kernel {version} downloaded — {n} browser(s) still on the current one ({names}); browsers start on the current one until no browser runs on it'), { version, n, names: names.join(', ') });
}
const short = (sha) => String(sha || '').slice(0, 12);
/** lane fleet-plugin-catalog: THE CLUSTER'S PLUGIN ROW (⚙ → Plugins) — `p` = a /api/plugins/manifests row, `fleet` = its `fleet`
 *  (the engine distribution's last run, its kernel as the record holds it now), `when` = a time → words. → `{fact, line}`:
 *  `fact` = the row's trust line («Installed and trusted by the cluster · <sha>» / «Updated by the cluster · <old> → <new> ·
 *  <when>»; round 2: «waiting for your consent — its kernel is not fetched» for the cluster's package it does not trust — r3: with
 *  its door «enable it in ⚙ → Plugins → <id>»; r3 (N4): the cluster's repository holding ANOTHER plugin, on its rows; else null),
 *  `line` = the panel's fleet line above the rows (a refusal by name, a kernel that waits or is still to be downloaded; r3 (N5): a tag pin's
 *  words follow trust NOW — `fleet.trusted`; null when there is nothing to say). */
export function fleetPluginWords(p, fleet, t, when = (ms) => new Date(ms).toISOString()) {
  const f = fleet && typeof fleet === 'object' ? fleet : null;
  const inst = p && p.install ? p.install : null;
  // round 2 (N1, D2 whole): the cluster's run fetched nothing for a package it does not trust — its kernel waits for the owner's consent
  const consent = !!(f && f.kernel && f.kernel.state === 'untrusted');
  // round 3 (N4): the cluster's repository holds ANOTHER plugin — nothing of the named one to consent to: its own words, never the consent ones
  const other = f && f.plugin && f.outcome === 'other-id' ? t(i18nKey("The cluster's repository holds another plugin («{got}»), not {plugin} — {plugin} is not installed from it and there is nothing to consent to; the cluster's admin corrects fleet.json"), { got: String(f.got || '?'), plugin: f.plugin }) : null;
  let fact = null;
  if (p && p.trustedBy === 'fleet') {
    fact = inst && inst.prevSha && inst.sha && inst.updatedAt ? `${t(i18nKey('Updated by the cluster'))} · ${short(inst.prevSha)} → ${short(inst.sha)} · ${when(inst.updatedAt)}`
      : t(i18nKey('Installed and trusted by the cluster')) + (inst && inst.sha ? ` · ${short(inst.sha)}` : '');
  } else if (p && other && (p.id === f.plugin || p.id === f.got)) fact = other;
  else if (p && consent && f.plugin === p.id) fact = t(i18nKey('waiting for your consent — its kernel is not fetched; turning it on fetches it'), { plugin: p.id }); // r3: the door, by name
  let line = null;
  if (f && f.plugin) {
    if (f.outcome === 'failed') line = t(i18nKey("The cluster's plugin {plugin} could not be installed: {error}"), { plugin: f.plugin, error: `${f.error || ''}${f.code ? ` [${f.code}]` : ''}` });
    else if (other) line = other;
    else if (f.outcome === 'unpinned' && f.trusted === true) line = t(i18nKey('The cluster names {plugin} at «{ref}» (not a full sha, so the cluster does not vouch for it); you enabled it yourself — its kernel follows your consent'), { plugin: f.plugin, ref: String(f.ref || '') }); // r3 (N5)
    else if (f.outcome === 'unpinned') line = t(i18nKey('The cluster names {plugin} at «{ref}» — not a full commit sha, so the cluster does not trust it; review it, then turn {plugin} on in this list'), { plugin: f.plugin, ref: String(f.ref || '') }) + (consent ? ` · ${t(i18nKey('waiting for your consent — its kernel is not fetched'))}` : '');
    else if (consent) line = t(i18nKey("The cluster's plugin {plugin}: waiting for your consent — its kernel is not fetched; turn {plugin} on in this list"), { plugin: f.plugin });
    else if (f.kernel && f.kernel.state === 'staged' && f.kernel.unread) line = t(i18nKey("The cluster's plugin {plugin}: its waiting kernel {version} could not be read ({code}) — it is kept beside its place and asked again at the next start"), { plugin: f.plugin, version: String(f.kernel.version || ''), code: String(f.kernel.unread) }); // r8 (s3)
    else if (f.kernel && f.kernel.state === 'staged') line = t(i18nKey("The cluster's plugin {plugin}: new kernel {version} downloaded — browsers start on the current one until no browser runs on it"), { plugin: f.plugin, version: String(f.kernel.version || '') });
    else if (f.kernel && f.kernel.state === 'due') line = t(i18nKey("The cluster's plugin {plugin}: new kernel {version} — downloaded at the next browser start, which still runs the current one"), { plugin: f.plugin, version: String(f.kernel.version || '') });
    else if (f.kernel && f.kernel.state === 'failed') line = t(i18nKey("The cluster's plugin {plugin}: its new kernel could not be downloaded [{code}] — tried again at the cluster's next change, a restart or the next browser start"), { plugin: f.plugin, code: String(f.kernel.code || '') });
  }
  return { fact, line };
}
/** lane engine-spi-egress L1b: why the owner's program cannot run, by the core's `why` (never its path). */
function userWhyWords(why, t) {
  switch (String(why || '')) {
    case 'missing': return t(i18nKey('it is not there'));
    case 'not-a-file': return t(i18nKey('it is not a file'));
    case 'not-executable': return t(i18nKey('it is not executable'));
    case 'script': return t(i18nKey('it is a script'));
    case 'platform': return t(i18nKey('it is not a program this computer runs'));
    case 'shape': return t(i18nKey('it is not one absolute path'));
    case 'blocked': return t(i18nKey('it is on a storage mount that is not answering'));
    case 'unreadable': return t(i18nKey("VibeSpace can't read the file to check it — give it read permission"));
    default: return String(why || '');
  }
}
/** lane engine-distribution: why a kernel download stopped, by its code (the server's own sentence names the details). */
function kernelFailWords(code, t) {
  switch (String(code || '')) {
    case 'disk': return t(i18nKey('not enough free disk space'));
    case 'build_platform_unsupported': return t(i18nKey('the engine offers no kernel for this computer'));
    case 'build_fetch_failed': return t(i18nKey('its download server could not be reached'));
    case 'build_verify_failed': return t(i18nKey('the download did not match its sha256 — nothing was kept'));
    case 'build_unpack_failed': return t(i18nKey('the archive is not the layout its kernel.json declares'));
    case 'browser_engine_protocol': return t(i18nKey('its kernel.json cannot be read'));
    case 'engine_url_not_https': return t(i18nKey('the cluster names a kernel address that is not https'));
    case 'engine_sha_malformed': return t(i18nKey('the cluster pins a kernel sha256 that is not 64 hex digits'));
    case 'vault_locked': return t(i18nKey('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)')); // lane kernel-asset-credential (the vault-words census's K1)
    case 'kernel_credential_unusable': return t(i18nKey('the Plugin Git credential cannot download it — a release asset needs an access token (https)'));
    // round 2: GitHub serves `releases/download/…` to a browser's session, never a token — the fix is the plugin's kernel.json
    case 'kernel_asset_browser_form': return t(i18nKey("the plugin's kernel.json names the browser download form; a private repository's asset needs the API form (api.github.com/repos/<owner>/<repo>/releases/assets/<id>) — tell the plugin's author"));
    case 'engine_kernel_landing': return t(i18nKey('its kernel is being replaced or put back in its place — try again in a moment')); // B-0bc7: a person's download beside a landing / a put-back
    default: return String(code);
  }
}
/** B-0bc7: THE «Download kernel» DOORS (POST /api/browser/engines/:id/kernel — a person's act): an engine PLUGIN that answers as one
 *  (never the owner's own program — VibeSpace never downloads that), whose kernel is not installed on this computer (none yet, or
 *  its download failed) or whose waiting kernel could not be read — never one waiting for consent or one this Node cannot unpack.
 *  `busy` while it downloads (the card says its progress then). `r` = the GET /api/browser/engines answer. → [{id, label, busy}] */
export function kernelDoors(r) {
  const engines = r && !r.error && Array.isArray(r.engines) ? r.engines : [];
  const out = [];
  for (const e of engines) {
    if (!e || typeof e !== 'object' || !e.id || e.code || e.source === 'user') continue;
    const k = e.kernel && typeof e.kernel === 'object' ? e.kernel : null;
    // the lane's adversarial read: never where a download cannot help — a package waiting for consent, a Node that cannot unpack it
    if (k && (k.state === 'untrusted' || (k.state === 'failed' && k.code === 'engine_node_unsupported'))) continue;
    if (!e.installed || (k && k.next && k.next.unread)) out.push({ id: String(e.id), label: String(e.label || e.id), busy: !!(k && k.state === 'downloading') });
  }
  return out;
}
/** B-0bc7 (the lane's adversarial read): is a kernel DOWNLOADING now (whoever started it)? — the Settings row asks again while one is: the
 *  route answers a person's press when the download STARTS, so the card's progress and its end come only from asking again. */
export function kernelPollDue(r) {
  return !!(r && !r.error && Array.isArray(r.engines) && r.engines.some((e) => e && e.kernel && typeof e.kernel === 'object' && e.kernel.state === 'downloading'));
}
/** B-0bc7 (the second adversarial read): the Settings row's step after an engines answer — `polling` = a download ran at the row's
 *  last GOOD read. A read that failed (fetchJson's null, an error) never ends a running download's progress: the doors stay as drawn
 *  (`redraw` false) and the row asks again. → {polling, tick, redraw} */
export function kernelPollStep(r, polling = false) {
  if (!r || r.error) return { polling: !!polling, tick: !!polling, redraw: false };
  const due = kernelPollDue(r);
  return { polling: due, tick: due, redraw: true };
}
/** B-0bc7 (its verdict's must): a door's old answer ends when its download STARTS — an engine whose kernel moves INTO
 *  `downloading` from another state (or at the first read this Settings view makes of it) — never on a read that still says
 *  downloading, so a press on a busy door shows its own words. Cure 2 (主开发, as a must): …and when a download ENDS — ANY change
 *  of a known state ends the answer beside the door (never «its kernel is already downloading» beside a fact line that says it
 *  FAILED). `said` / `states` = id → the answer / id → the last state seen (the SettingsUI's own: a row redrawn by Reset keeps
 *  them — an answer still ends at the next change). PURE (new Maps). → {said, states} */
export function kernelSaidStep({ said = new Map(), states = new Map(), engines = [] } = {}) {
  const s = new Map(said), st = new Map(states);
  for (const e of engines || []) {
    if (!e || e.id == null) continue;
    const id = String(e.id), now = e.kernel && typeof e.kernel === 'object' ? String(e.kernel.state || '') : '';
    if (st.has(id) ? st.get(id) !== now : now === 'downloading') s.delete(id); // a known state that CHANGED (a start, an end) — else only a download running at the first read
    st.set(id, now);
  }
  return { said: s, states: st };
}
/** B-0bc7: what a person's «Download kernel» answered, in words — '' when it ran (the card's line says the rest through kernel.state);
 *  a refusal by its CODE (the route's own refusals before any byte: disk, build_platform_unsupported, install_running,
 *  browser_engine_protocol; a landing / a put-back in flight; anything else by its code); null ⇒ the hub did not answer. */
export function kernelDownloadWords(ans, t) {
  if (!ans) return t(i18nKey('VibeSpace did not answer — nothing was downloaded'));
  if (ans.ok !== false && !ans.code && !ans.error) return '';
  if (ans.code === 'install_running') return t(i18nKey('its kernel is already downloading'));
  return t(i18nKey('the kernel could not be downloaded: {why}'), { why: kernelFailWords(ans.code || 'error', t) });
}
/** The Settings row's fact beside «Default browser engine» (GET /api/browser/engines): where the value in effect comes from
 *  (a cluster preset says so) + each engine on this computer. */
export function engineFactText(r, t) {
  if (!r || r.error || !r.defaultEngine) return t(i18nKey('The browser engines could not be read.'));
  const d = r.defaultEngine;
  const engines = Array.isArray(r.engines) ? r.engines : [];
  const pid = String(d.value || 'default').startsWith('plugin:') ? String(d.value).slice(7) : null;
  const row = pid ? engines.find((e) => e && e.id === pid) : null;
  const value = pid ? (row && row.label ? String(row.label) : choiceWords({ kind: 'plugin', id: pid }, t)) : t(i18nKey("the automatic choice — usually the newest Chrome the browser driver installed"));
  const parts = [d.source === 'fleet' ? t(i18nKey('Set by the cluster preset: {value}.'), { value }) : d.source === 'user' ? t(i18nKey('Your choice: {value}.'), { value }) : t(i18nKey('Default: {value}.'), { value })];
  // lane engine-spi-egress: an engine the value names that is not in the table is a FACT said here — never a refusal of the value
  if (pid && !row) parts.push(t(i18nKey('That browser engine plugin is not running on this computer.')));
  parts.push(engines.length ? engines.map((e) => engineNote(e, t, { door: true })).join(' · ') : t(i18nKey('No browser engine plugin is enabled on this computer.'))); // B-0bc7: the row where «Download kernel» stands
  return parts.join(' ');
}
/** lane ui-needs-a-button pick 5: THE FACT LINE'S DOOR — what engineFactText says is missing, as a door's target (PURE):
 *  the named engine not running ⇒ the Plugins list; an owner's engine with no program ⇒ that plugin's own settings. null = none. */
export function engineFactDoor(r) {
  if (!r || r.error || !r.defaultEngine) return null;
  const engines = Array.isArray(r.engines) ? r.engines : [];
  const v = String(r.defaultEngine.value || 'default');
  const pid = v.startsWith('plugin:') ? v.slice(7) : null;
  if (pid && !engines.find((e) => e && e.id === pid)) return { plugins: true };
  const bare = engines.find((e) => e && e.source === 'user' && e.binary && e.binary.code === 'browser_engine_kernel_missing');
  return bare ? { plugin: String(bare.id) } : null;
}
/** lane engine-spi-egress r2: THE ROW'S <select>, drawn from engineOptions at EVERY draw — the first, a Reset's redraw, the engines'
 *  answer, their failure (`r` null / an error ⇒ no engine row): the stored value always shows AS ITSELF (an engine that is not here
 *  «its plugin is not running»), never as Chrome. `doc` = the document (injected — this file stays DOM-free). → the options. */
export function fillEngineSelect(sel, r, value, t, doc) {
  const v = String(value == null || value === '' ? 'default' : value);
  const opts = engineOptions(r && !r.error ? r : null, v, t);
  sel.replaceChildren(...opts.map((o) => { const el = doc.createElement('option'); el.value = o.value; el.textContent = o.label; el.selected = o.value === v; return el; }));
  sel.value = v;
  return opts;
}
/** lane engine-spi-egress: «Default browser engine»'s OPTIONS, drawn from the engine table GET /api/browser/engines carries —
 *  no engine id is named anywhere: Chrome, one option per engine here (its label), then the stored value and the value in
 *  effect when no row names them (an engine whose plugin is not running — a fact, kept selectable). → [{value, label}] */
export function engineOptions(r, stored, t) {
  const out = [{ value: 'default', label: t(i18nKey("Chrome (the automatic choice)")) }];
  for (const e of Array.isArray(r && r.engines) ? r.engines : []) if (e && ENGINE_ID_RE.test(String(e.id || '')) && !out.some((o) => o.value === 'plugin:' + e.id)) out.push({ value: 'plugin:' + e.id, label: t(i18nKey('{engine} (browser engine plugin)'), { engine: String(e.label || e.id) }) });
  for (const v of [stored, r && r.defaultEngine && r.defaultEngine.value]) {
    const s = String(v == null ? '' : v);
    if (s.startsWith('plugin:') && ENGINE_ID_RE.test(s.slice(7)) && !out.some((o) => o.value === s)) out.push({ value: s, label: t(i18nKey('{id} — its plugin is not running on this computer'), { id: s.slice(7) }) });
  }
  return out;
}

/**
 * THE PROFILE CARD'S LINE (the Agent browser panel row, the switch dialog): the choice, "(pinned)" when it is one, and —
 * while the browser runs — the build it REPORTS (the fact, which for the default build is the only way to know which).
 * A chosen build that vanished says so first (the browser does not start until another is picked). null for a profile
 * whose provider runs no build of ours (a connected / cloud browser) — its row's `buildChoice` cell is false
 * (lane dc-browser-providers: the server stamps the cell on the profile view; never the provider's id here).
 */
export function cardBuildLine({ buildChoice = true, choice = null, running = null, missing = null, live = false, kernelLive = null } = {}, t) {
  if (!buildChoice) return null;
  const c = normalize(choice);
  if (missing && missing.code === 'browser_engine_older') return { text: t(i18nKey('{build} here is older than the browser that last opened this profile, so it does not start: pick a newer one (Change build…).'), { build: c.kind === 'default' ? 'Chrome' : choiceWords(c, t) }), warn: true };
  if (missing && c.kind !== 'default') return { text: t(i18nKey("{build} is no longer on this computer — it won't start until you choose another build (Change build…)."), { build: choiceWords(c, t) }), warn: true };
  const base = c.kind === 'default' ? choiceWords(c, t) : t(i18nKey('{build} (pinned)'), { build: choiceWords(c, t) });
  const r = typeof running === 'string' && running ? running : null;
  const text0 = live && r ? t(i18nKey('{choice} · running Chrome {version}'), { choice: base, version: r }) : base;
  // B-cf42: an engine profile whose RUNNING kernel answers otherwise than its plugin's probe — the live answer, on its row
  const lw = c.kind === 'plugin' && live && kernelLive && typeof kernelLive === 'object' && kernelLive.engine === c.id ? liveKernelWords(kernelLive, t) : '';   // B-cf42 cure: only while its browser runs (the card counts running browsers too)
  const text = lw ? text0 + ' · ' + lw : text0;
  // ui-words: the first letter of a sentence t() already worded (it may start with a build's name)
  return { text: text.charAt(0).toUpperCase() + text.slice(1), warn: !!lw };
}

/**
 * THE CHANGE BUILD… ROWS (the New profile… dialog's build section uses the same rows): the default first, then every
 * build of the machine's list newest first, then — on this computer — "A chrome file I name". A build that cannot run
 * (no `chrome`, not executable) or is OLDER than the major that last wrote the profile (the version ladder — opening it
 * would damage the profile's saved logins; the server refuses it too) is shown greyed with its reason. A list that
 * could not be read says why in one note row; the default stays pickable. → `[{key, kind, version?, label, pickable,
 * note, current}]`.
 */
export function buildRows(listing, { choice = null, lastChromiumMajor = null, local = true, machine = '', t, download = null, engines = null } = {}) {
  const cur = normalize(choice);
  const rows = [{ key: 'default', kind: 'default', label: t(i18nKey("Automatic — usually the newest Chrome the browser driver installed")), pickable: true, note: t(i18nKey('Usually the newest Chrome the browser driver installed.')), current: cur.kind === 'default' }];
  const l = listing && typeof listing === 'object' ? listing : null;
  // ASKED, NOT YET ANSWERED (lane mirror-green-ui, 2.369.205): `{pending:true}` — the dialog drew its build section
  // before the list came back and said "could not be read" about a list it had not even asked for yet (a paired
  // machine answers through its agent: seconds of a false failure). Waiting is said as waiting.
  if (l && l.pending) rows.push({ key: 'note', kind: 'note', label: t(i18nKey('Reading the list of Chrome builds…')), pickable: false, note: null, current: false });
  else if (!l || l.ok === false) {
    const why = !l ? t(i18nKey('The list of Chrome builds could not be read.'))
      : l.code === 'builds_unsupported' ? t(i18nKey("{machine}'s VibeSpace agent can't list Chrome builds yet — update the agent on it."), { machine: machine || t(i18nKey('This computer')) })
        : t(i18nKey('The list of Chrome builds could not be read.'));
    rows.push({ key: 'note', kind: 'note', label: why, pickable: false, note: null, current: false });
  } else {
    const wrote = Number.isInteger(lastChromiumMajor) ? lastChromiumMajor : null;
    for (const b of Array.isArray(l.builds) ? l.builds : []) {
      if (!b || !VERSION_RE.test(String(b.version || ''))) continue;
      const major = majorOf(b.version);
      let note = null, pickable = true;
      if (!b.usable) { pickable = false; note = b.why === 'not-executable' ? t(i18nKey("Its chrome file can't be run (not executable).")) : t(i18nKey('Its folder has no chrome file.')); }
      else if (wrote != null && major != null && major < wrote) { pickable = false; note = t(i18nKey('Older than the Chrome that last opened this profile ({wrote}) — opening it there would damage its saved logins.'), { wrote }); }
      rows.push({ key: 'v:' + b.version, kind: 'build', version: String(b.version), label: t(i18nKey('Chrome {version}'), { version: b.version }), pickable, note, current: cur.kind === 'build' && cur.version === b.version });
    }
    if (!(l.builds || []).length) rows.push({ key: 'note', kind: 'note', label: t(i18nKey('No Chrome builds are installed there yet.')), pickable: false, note: null, current: false });
    // the chosen build is GONE from the list: its row stays (greyed, said) so the person sees what it was set to
    if (cur.kind === 'build' && !rows.some((r) => r.kind === 'build' && r.version === cur.version)) rows.splice(1, 0, { key: 'v:' + cur.version, kind: 'build', version: cur.version, label: t(i18nKey('Chrome {version}'), { version: cur.version }), pickable: false, note: t(i18nKey('No longer installed.')), current: true });
  }
  // lane engine-plugin: «自研内核» — one card per browser ENGINE plugin on this computer (its probe's version; greyed with why)
  if (local) {
    // the machine's listing carries them (`listing.engines` — the server's buildsView / machineBuilds); an explicit list wins
    for (const e of Array.isArray(engines) ? engines : l && Array.isArray(l.engines) ? l.engines : []) {
      if (!e || !ENGINE_ID_RE.test(String(e.id || ''))) continue;
      rows.push({ key: 'e:' + e.id, kind: 'plugin', id: String(e.id), icon: 'browserEngine', label: t(i18nKey('Custom kernel')), pickable: !e.code && !!e.installed && !!e.executable, note: engineNote(e, t), current: cur.kind === 'plugin' && cur.id === e.id });
    }
    // the chosen engine is GONE from the table (its plugin off / removed): its row stays (greyed, said)
    if (cur.kind === 'plugin' && !rows.some((r) => r.kind === 'plugin' && r.id === cur.id)) rows.push({ key: 'e:' + cur.id, kind: 'plugin', id: cur.id, icon: 'browserEngine', label: t(i18nKey('Custom kernel')), pickable: false, note: t(i18nKey('Its plugin is not running on this computer.')), current: true });
  }
  if (local) rows.push({ key: 'path', kind: 'path', label: t(i18nKey('A chrome file I name')), pickable: true, note: t(i18nKey('The full path of a Chrome or Chromium program on this computer.')), current: cur.kind === 'path', path: cur.kind === 'path' ? cur.path : '' });
  // lane chrome-builds-download: the last row opens the picker (this computer, Linux x64 — the server's `download.offered`); an act, never a choice
  if (local && download && download.offered) rows.push({ key: 'download', kind: 'download', label: t(i18nKey('Download another build…')), pickable: false, note: t(i18nKey("From Google's Chrome for Testing — every version, its compatibility said before it downloads.")), current: false });
  return rows;
}

/** A picked row → the choice the server is sent; null when it is incomplete (a path row with no absolute path). */
export function choiceOfRow(row, pathText = '') {
  if (!row || !row.pickable) return null;
  if (row.kind === 'default') return { kind: 'default' };
  if (row.kind === 'build') return { kind: 'build', version: row.version };
  if (row.kind === 'plugin') return ENGINE_ID_RE.test(String(row.id || '')) ? { kind: 'plugin', id: row.id } : null;
  if (row.kind === 'path') { const p = String(pathText || '').trim(); return p.startsWith('/') ? { kind: 'path', path: p } : null; }
  return null;
}

/** The sentences above the Change button: what happens to a RUNNING browser and who is told (never a surprise restart);
 *  a browser somebody DRIVES by hand right now (verify r1 F1: `driven` = the driver's key) says so first — the server refuses
 *  the change (`browser_driven`) until it is handed back. */
export function changeSentences({ live = false, holders = 0, driven = null } = {}, t) {
  if (!live) return [{ text: t(i18nKey("The browser isn't running; its next start uses this build.")), warn: false }];
  if (driven) return [{ text: t(i18nKey('Somebody is driving this browser by hand right now — hand it back first; changing the build would restart it under their hands.')), warn: true }];
  const n = Math.max(0, Number(holders) || 0);
  return [{ text: n
    ? t(i18nKey('Its browser restarts now. {n} conversation(s) using it are told what was interrupted, and their pages reopen.'), { n })
    : t(i18nKey('Its browser restarts now; its open pages reopen.')), warn: n > 0 }];
}

/** How to add a build (installing one is the user's act, by hand for now): the command, where to run it, and that the list
 *  refreshes when the dialog opens again. null without a command. */
export function installHint({ command = '', local = true, download = null } = {}, t) {
  const c = String(command || '').trim();
  if (download && download.offered) return null; // lane chrome-builds-download: the row "Download another build…" is the way here
  if (!c) return null;
  if (download && local) return t(i18nKey('Downloads are offered on Linux x64 computers; to add a Chrome build on this one ({machine}), run {command} in a terminal.'), { machine: String(download.machine || ''), command: c });
  if (download) return t(i18nKey("Downloads to a paired machine aren't offered yet; to add a Chrome build there, run {command} on that machine."), { command: c });
  return local
    ? t(i18nKey('To add a Chrome build, run {command} in a terminal on this computer; it appears here the next time you open this.'), { command: c })
    : t(i18nKey('To add a Chrome build, run {command} on that machine; it appears here the next time you open this.'), { command: c });
}

/** The success toast. */
export function changedWords({ label = '', to = null, restarted = false, told = 0 } = {}, t) {
  const build = choiceWords(to, t);
  if (!restarted) return t(i18nKey('{label} will run {build} from its next start.'), { label, build });
  return Number(told) > 0 ? t(i18nKey('Restarted {label} on {build}; {n} conversation(s) were told.'), { label, build, n: Number(told) }) : t(i18nKey('Restarted {label} on {build}.'), { label, build });
}

/** B-9584 (round wyx4vuerd 2): the settings an engine's echo differed in, in the device's words («the time zone and the language»);
 *  null when none is named (the general sentence then). */
const ENV_SETTING_WORDS = Object.freeze({ timezone: i18nKey('time zone'), language: i18nKey('language'), location: i18nKey('location') });
export function environmentSettingsWords(settings, t) {
  const ks = Array.isArray(settings) ? ['timezone', 'language', 'location'].filter((k) => settings.includes(k)) : [];
  const w = ks.map((k) => t(ENV_SETTING_WORDS[k]));
  if (!w.length) return null;
  if (w.length === 1) return w[0];
  if (w.length === 2) return t(i18nKey('{a} and {b}'), { a: w[0], b: w[1] });
  return t(i18nKey('{a}, {b} and {c}'), { a: w[0], b: w[1], c: w[2] });
}
/** A refused change / create, in the device's words by the server's CODE. null = the caller adds the server's sentence. */
/** lane ui-needs-a-button: a refusal whose cure is a plugin turned on has a door — the Plugins list (the caller draws pluginsDoor) */
export function buildRefusalDoorOf(r) { return r && r.code === 'browser_engine_missing' ? 'plugins' : null; }
/** row B-e523: …and what became of a change that failed where the one before is too old for the profile by now: the new one stays (the answer's `stays`), or it is too old as well (`none`) */
export const newerStaysWords = (r, t) => (r && r.none === true ? t(i18nKey('The one before is too old for this profile as well, which Chromium {version} opened last. Nothing runs: pick version {version} or newer.'), { version: String(r.wrote || '') })
  : t(i18nKey('The browser before it is too old for this profile, which Chromium {version} opened last, so the new choice stays. Nothing runs now: the next browser command tries it again, or pick version {version} or newer here.'), { version: String((r && r.wrote) || '') }));
export function buildRefusalWords(r, t, { label: doorLabel = '' } = {}) {   // r13425 (4): a door that knows its profile's label hands it (a route's failure carries the why, not always the label)
  if (r && r.failed) { const fw = engineFailedWords(r.failed, String(r.failed.label || ''), t); if (fw) return fw; } // B-a470: an engine plugin's OWN error, quoted at every door
  switch (String((r && r.code) || '')) {
    case 'browser_build_missing': return t(i18nKey('That Chrome build is not installed there any more — pick another.'));
    case 'browser_build_not_executable': return t(i18nKey("That Chrome build's program can't be run."));
    case 'browser_path_missing': return t(i18nKey('There is no file at that path.'));
    case 'browser_path_not_executable': return t(i18nKey("The file at that path can't be run."));
    case 'browser_choice_invalid': return t(i18nKey('Enter the full path of the chrome program (it starts with /).'));
    case 'browser_choice_provider': return t(i18nKey('Only a Chromium profile runs a Chrome build you choose.'));
    case 'browser_choice_user_only': case 'agent_forbidden': return t(i18nKey('Only you can do this, not an agent.'));
    case 'builds_unsupported': return t(i18nKey("That machine's VibeSpace agent can't list Chrome builds yet — update the agent on it."));
    case 'builds_unreadable': return t(i18nKey('The list of Chrome builds could not be read.'));
    case 'browser_engine_older': return t(i18nKey('Not started: this browser is older than the one that last opened this profile, and would damage its sign-ins.'));
    case 'downgrade_refused': return t(i18nKey('That build is older than the Chrome that last opened this profile — opening it would damage its saved logins.'));
    case 'downgrade_unknown': return t(i18nKey("VibeSpace can't tell whether that build is older than the Chrome that last opened this profile. Tick the box to use it anyway."));
    case 'build_noop': return t(i18nKey('The profile already runs that build.'));
    case 'browsing_yourself': return t(i18nKey('You are browsing this profile yourself — close your browsing first.'));
    case 'browser_driven': return t(i18nKey('Somebody is driving this browser by hand right now — hand it back first.'));
    case 'browser_restarting': return t(i18nKey('The browser is restarting — try again in a moment.'));
    // lane engine-plugin: a browser ENGINE's refusals (src/browser-engines.js ENGINE_CODES)
    case 'browser_engine_missing': return t(i18nKey('That browser engine plugin is not running on this computer — turn it on in the Plugins list, then try again.'));
    case 'browser_engine_kernel_missing': return t(i18nKey("That engine's kernel is not installed on this computer."));
    case 'browser_engine_not_executable': return t(i18nKey("That engine's kernel can't be run."));
    case 'browser_engine_protocol': return t(i18nKey('That engine speaks another version of the engine protocol — update the plugin or VibeSpace.'));
    case 'browser_engine_unanswered': return t(i18nKey("That engine's plugin did not answer — restart the plugin, then try again."));
    case 'engine_plugin_restarting': return t(i18nKey("That engine's plugin is starting again just now — try again in a few seconds."));   // row B-e523: ENG.RESTARTS, on its own list there (no fault of the engine)
    case 'browser_engine_env': return t(i18nKey('That engine asked to set environment variables VibeSpace does not allow.'));
    // B-9584 U2a: a profile's own environment on an engine
    case 'browser_engine_environment_unread': return t(i18nKey("This browser engine does not say it reads a profile's time zone, language and location — update the browser plugin. The start is refused so the browser never runs in another time zone than the profile says."));
    case 'browser_engine_location_unsupported': return t(i18nKey("This browser build cannot set or block the location yet — the kernel update brings it. Set the location to «This machine's» to start it now."));
    case 'browser_engine_environment_refused': return t(i18nKey("The browser engine refused this profile's time zone, language or location — set that setting to «This machine's», or update the browser plugin."));
    case 'browser_engine_environment_mismatch': { const which = environmentSettingsWords(r && r.settings, t); return which ? t(i18nKey("The browser engine said its browser would start with another {which} than this profile says — the start was refused. Update the browser plugin, or set the {which} to «This machine's»."), { which }) : t(i18nKey("The browser engine said its browser would start with another time zone, language or location than this profile says — the start was refused. Update the browser plugin, or set that setting to «This machine's».")); }
    case 'browser_signin_unread': return t(i18nKey("\"{label}\" was not started: its sign-in state could not be read ({why}). Starting it now could sign its Google accounts out, so nothing was started. Try again in a moment."), { label: String((r && r.label) || doorLabel || ''), why: String((r && r.why) || 'unread') }); // r13289 THE ONE-WAY LAW (r13383, words r13384): a profile once started with sign-in off, its sign-in state unread — not started
    case 'engine_kernel_landing': return t(i18nKey('The browser kernel is being replaced — try again in a moment.')); // lane fleet-plugin-catalog r5: a start refused beside a half-landed kernel
    default: return null;
  }
}
/** Row B-e523: A CONVERSATION's OWN BROWSER AND ITS ENGINE. The engine has its own name (the hub sends it from the engine table; «Chrome» = the automatic choice), never a word of ours.
 *  Why it cannot start: its engine is off here, has no program here (or none yet), or cannot be run; or nobody noted which engine it had, and a person says which one opens it. */
export function ownCannotWords(c, t) {
  const engine = String((c && c.name) || '');
  switch (c && c.why) {
    case 'off': return t(i18nKey('{engine} is off on this computer, so this browser cannot start'), { engine });
    case 'gone': return t(i18nKey('{engine} has no program on this computer, so this browser cannot start'), { engine });
    case 'silent': return t(i18nKey('{engine} does not answer, so this browser cannot start'), { engine });
    case 'failed': return t(i18nKey('{engine} was started here and did not come up'), { engine });
    case 'older': return t(i18nKey("A newer browser last opened this one, and {engine} here is older: it can't open its sign-ins"), { engine });
    case 'asked': return c.wrote ? t(i18nKey('Version {version} last opened this browser, and no engine here is known to be that version. You choose which engine opens it from now on:'), { version: String(c.wrote) }) : t(i18nKey('Which version last opened this browser is not known. You choose which engine opens it from now on:'));
    case 'coming': return t(i18nKey('{engine} is being downloaded to this computer; this browser can start when it is here'), { engine });
    default: return t(i18nKey('{engine} cannot be run on this computer, so this browser cannot start'), { engine });
  }
}
/** An engine as a bar and a row name it: its own name and the version that runs, short («Chrome 153»); '' = nothing known */
export function engineShort(e) { return [e && e.name, e && e.version ? String(e.version).split('.')[0] : ''].filter(Boolean).map(String).join(' '); }
/** …whole, for the hover: what runs, or ran last (`live`, `ran`: neither, nothing is claimed). `own`: a conversation's own browser (its row's `next`), which says how it stands to the default too; a saved profile is
 *  told by Change build… `defaultEngine.name` null = the default cannot run here: nothing is said of it */
export function engineTip(e, { own = null, live = true, ran = true, defaultEngine = null } = {}, t) {
  if (!e || !e.name) return '';
  const p = { engine: e.name, version: e.version }, is = !live && !ran ? '' : e.version ? (live ? t(i18nKey('Running: {engine} {version}'), p) : t(i18nKey('Ran last: {engine} {version}'), p)) : live ? t(i18nKey('Running: {engine}'), p) : t(i18nKey('Ran last: {engine}'), p);
  if (!own || !defaultEngine || !defaultEngine.name) return is;
  const next = own.next && own.next.is, engine = defaultEngine.name;
  return [is, next === 'asked' || next === 'moves' ? ownNextWords(own.next, t) : next && own.next.engine === defaultEngine.value ? t(i18nKey('New browsers use {engine}; this one keeps its engine (Agent browser panel)'), { engine }) : engine === e.name ? t(i18nKey('Your default for new browsers')) : t(i18nKey('New browsers use {engine}; this one keeps its engine'), { engine })].filter(Boolean).join(' · ');
}
/** Where a conversation's own browser stands to the default (the hub's `next`, src/browser-builds.js ownNextVerdict), on its row; '' = nothing to say */
export function ownNextWords(n, t) {
  const engine = String((n && n.name) || '');
  switch (n && n.is) {
    case 'asked': return t(i18nKey('{engine} from its next start'), { engine });
    case 'moves': return t(i18nKey('{engine} from its next start: it keeps nothing that could be lost'), { engine });
    case 'stays': return t(i18nKey('Your default is {engine}. This one stays: it may hold sign-ins'), { engine });
    case 'older': return t(i18nKey("{engine} {version} is older: it can't open this browser's sign-ins"), { engine, version: n.version });
    case 'picked': return t(i18nKey('You chose {own} for this one. Your default is {engine}'), { own: String(n.own || ''), engine });
    case 'back': return t(i18nKey('{engine} did not start here, so this browser has the engine before it again'), { engine });
    default: return '';
  }
}
/** The line under the setting «Default browser engine», by the digest's rows: how many older conversations the default leaves where they are, and the press that moves every one it can; null = none */
export function ownEnginesLine(d, t) {
  const name = d && d.defaultEngine && d.defaultEngine.name, rows = ((d && d.ephemerals) || []).filter((e) => e && e.next && e.next.engine === d.defaultEngine.value && ['stays', 'back', 'older'].includes(e.next.is));   // (one put back on the default itself is none of them)
  if (!name || !rows.length) return null;
  const can = rows.some((e) => e.next.is !== 'older'), n = rows.length;
  return { words: can ? t(i18nKey('Older conversations that keep the engine they have: {n}. They may hold sign-ins.'), { n }) : t(i18nKey("Older conversations that keep the engine they have: {n}. {engine} here is older and can't open their sign-ins."), { n, engine: name }), press: can ? t(i18nKey('Use {engine} for them too…'), { engine: name }) : '' };
}
/** those that stay, by name and with the reason: in the question, and again behind the press where it came out otherwise */
const stayWords = (stay, engine, t) => (stay || []).map((s) => {
  const name = temporaryBrowserWords(s.label, t);
  switch (s.why) {
    case 'older': return t(i18nKey('{name}: {engine} {version} is older than what opened it last'), { name, engine, version: s.version });
    case 'unknown': return t(i18nKey('{name}: VibeSpace cannot tell whether {engine} is older than what opened it last'), { name, engine });
    case 'oneway': return t(i18nKey('{name}: an older engine could not open it again after that, and the question did not say so'), { name });
    case 'gone': return t(i18nKey('{name}: it is not there any more'), { name });
    default: return t(i18nKey('{name}: its folder did not answer'), { name });
  }
});
/** what came of the press: how many go, and who of those that the question counted (`asked`) stays after all, and why */
export function ownEnginesDone(r, t, asked = []) {
  const engine = String((r && r.name) || ''), items = stayWords(((r && r.stay) || []).map((s) => (s.label ? s : { ...s, label: (asked.find((x) => x.profileId === s.profileId) || {}).label || '' })), engine, t);
  return [t(i18nKey('Older conversations that run {engine} from their next start: {n}.'), { engine, n: ((r && r.go) || []).length }), ...(items.length ? [t(i18nKey('These stay as they are ({n}):'), { n: items.length }) + ' ' + items.join('; ')] : [])].join(' ');
}
/** …its question, by what the hub read of each: who goes, and by name who stays and why. `send: null` = nobody can go, so there is nothing to press */
export function ownEnginesQuestion(v, t) {
  const engine = String((v && v.name) || ''), go = (v && v.go) || [], stay = (v && v.stay) || [];
  const items = stayWords(stay, engine, t);
  const left = stay.length ? t(i18nKey('These stay as they are ({n}):'), { n: stay.length }) : null;
  if (!go.length) return { title: t(i18nKey('No older conversation can use {engine} now'), { engine }), message: [left].filter(Boolean), items, confirmText: t('Close'), send: null };
  return { title: t(i18nKey('Use {engine} for older conversations too ({n})?'), { engine, n: go.length }), message: [t(i18nKey('From the next start of each browser. Their sign-ins and tabs stay; a site may ask you to sign in once more.')), v.oneWay ? t(i18nKey('An older engine cannot open them again after that.')) : null, left].filter(Boolean), items, confirmText: t(i18nKey('Use {engine}'), { engine }), send: { engine: v.engine, ids: go.map((x) => x.profileId), oneWay: v.oneWay === true } };
}
/** The question before the press, by what the hub read (src/browser-builds.js ownMoveVerdict): the words of the confirm, and what a yes sends. An older engine cannot open what is there: it goes only emptied. */
export function ownEngineQuestion(v, t) {
  const engine = String((v && v.to && v.to.name) || ''), name = temporaryBrowserWords(v && v.label, t), wrote = v && v.wrote;
  if (v && v.is === 'older') return { title: t(i18nKey('Start “{name}” empty on {engine}?'), { name, engine }), message: [t(i18nKey('{engine} is version {version} here, and version {wrote} last opened this browser. An older one cannot open its sign-ins.'), { engine, version: v.major, wrote }), t(i18nKey('Its sign-ins and its open tabs are removed now, for good.'))], confirmText: t(i18nKey('Remove and use {engine}'), { engine }), danger: true, send: { empty: true } };
  const title = t(i18nKey('Use {engine} for “{name}”?'), { name, engine });
  if (v && v.is === 'unknown') return { title, message: [t(i18nKey('VibeSpace cannot tell whether {engine} here is older than the one that last opened this browser. An older one would damage its sign-ins.'), { engine })], confirmText: t(i18nKey('Use it anyway')), danger: true, send: { confirmed: true } };
  const message = v && v.is === 'keeps' ? [t(i18nKey('From the next start of this browser. Its sign-ins and tabs stay; a site may ask you to sign in once more.')), v.oneWay ? t(i18nKey('{engine} {version} cannot open them again after that.'), { engine: String((v.from && v.from.name) || ''), version: wrote }) : null].filter(Boolean)
    : [t(i18nKey('From the next start of this browser. It keeps nothing that could be lost.'))];
  return { title, message, confirmText: t(i18nKey('Use {engine}'), { engine }), send: {} };
}
/** …a refusal in the device's words by its code; null = the caller adds the server's sentence */
export function ownEngineRefusal(e, t) {
  switch (String((e && e.code) || '')) {
    case 'own_engine_running': case 'kept_live': return t(i18nKey('This browser is running. Stop it first, then press again.'));
    case 'own_engine_moved': case 'not-found': return t(i18nKey('This browser is not there any more. Look at the panel again.'));
    case 'default_engine_moved': return t(i18nKey('The default engine was changed meanwhile. Look at the setting again.'));
    case 'build_noop': return t(i18nKey('This browser has that engine already.'));
    case 'own_engine_older': return t(i18nKey('That engine is older than the browser that last opened this one, so it can only start empty. Press again to see that question.'));
    case 'downgrade_unknown': return t(i18nKey('VibeSpace cannot tell by now whether that engine is older than what last opened this browser. Press again to see that question.'));
    case 'not_kept': return t(i18nKey('This browser has no folder in the list of kept browsers, so it cannot be emptied from here.'));
    case 'kept_unconfirmed': return t(i18nKey('The folder of this browser did not answer. Try again in a moment.'));
    default: return buildRefusalWords(e, t);
  }
}
/** B-53df: THE RESTART DOORS' refusal (the Agent browser panel's Restart and «Restart to hold dialogs», the live view's Restart,
 *  the For-you browser-restart item) in the device's words by its CODE: the person's own browsing words first (`human` =
 *  src/browser-human.js humanRefusalText, handed in: this file imports nothing), then the restart routes' own codes, then a build /
 *  engine refusal (an engine plugin's own error quoted — B-a470). '' = a code whose server sentence carries what only the server
 *  knows (a launch failure: what failed and why): the door says that sentence after its own lead. */
export const RESTART_HUMAN_CODES = Object.freeze(['browsing_yourself', 'profile_locked', 'driver_not_ours', 'browser_unstable', 'backend_unavailable', 'not_ours']);
export function restartRefusalWords(r, { label = '', machine = '', human = null, step = null } = {}, t) {   // `step`: the one command where no browser can run on its machine (src/lib/browser-new-profile-model.js machineStepWords: this file imports nothing)
  const code = String((r && r.code) || '');
  if (!code) return '';
  const facts = { label: String(label || ''), act: 'restart', ...(Number.isInteger(r.holderPid) ? { pid: r.holderPid } : {}), ...(r.endable === true ? { endable: true } : {}), ...(r.mine === true ? { mine: true } : {}), ...(code === 'driver_not_ours' ? { why: r.why, opened: r.opened === true } : {}) };
  const own = typeof human === 'function' && RESTART_HUMAN_CODES.includes(code) ? human(code, facts, t) : '';
  if (own) return own;
  // the restart routes' own refusals (src/routes/browser.js — the profile's and the session's Restart)
  if (code === 'shared') return t(i18nKey("This profile's browser is shared with other conversations — restarting it would close their tabs too. Stop it from the Agent browser panel if that is what you want."));
  if (code === 'browser_released') return t(i18nKey('That browser has not started yet — there is nothing to restart.'));
  if (code === 'not-found') return t(i18nKey('That browser is not there any more — there is nothing to restart.'));
  if ((code === 'browser_cli_missing' || code === 'browser_missing') && step && step.command) return `${step.note} ${step.command}`;
  return buildRefusalWords(r, t, { label }) || machineRefusalWords(r, { machine }, t);
}
/** WHAT KEPT A PRESS FROM A PROFILE ON A PAIRED MACHINE, BY ITS CODE — THE ONE TABLE of the four presses (主开发 r15909 (b)): a Stop, a Restart,
 *  a Delete and «Use it here». The machine is the one the hub's answer names (`host`), or the row's own (`machine`). `left`: the profile
 *  is deleted here and only its folder there stayed ⇒ the reason alone, never «press again» (its row is gone). '' = a code this table
 *  does not know, or no machine to name: the door says the server's sentence. «Did not answer» is said only of a machine the ANSWER names (主开发
 *  r15943 (a)): the same code without one is this side's trouble (its list of machines not read), and the server's sentence says it. PURE. */
export function machineRefusalWords(e, { machine = '', left = false } = {}, t) {
  const at = String((e && e.host) || machine || ''), code = String((e && e.code) || '');
  if (!at) return '';
  if (left) switch (code) {
    case 'profile_busy': return t(i18nKey('another act on this profile was on its way there each time VibeSpace asked'));
    case 'browser_unread': return t(i18nKey('that machine could not say whether a browser runs on it'));
    case 'running': return t(i18nKey('a browser runs on it there'));
    case 'host_unavailable': return t(i18nKey('that machine gave no answer'));
    case 'remove_unsupported': return t(i18nKey('the agent on that machine is too old to delete it'));
    case 'another_hub': case 'owner_unknown': case 'owner_unreadable': return t(i18nKey('that machine does not know this VibeSpace as the one it belongs to'));   // U2's words of the same three, met by the ask itself
    default: return '';
  }
  switch (code) {
    case 'profile_busy': return t(i18nKey('another act on this profile is on its way on {machine}; press again in a moment'), { machine: at });
    case 'browser_unread': return t(i18nKey('{machine} could not say whether a browser runs on this profile; press again in a moment'), { machine: at });
    case 'owner_unwritable': return t(i18nKey('{machine} could not write down that this VibeSpace uses the profile now; nothing was started'), { machine: at });
    case 'host_unavailable': return e.host ? t(i18nKey('{machine} did not answer; look at this row again before you press once more'), { machine: at }) : '';
    // whose it is by now (a Restart met it: its row offers the press from then on)
    case 'another_hub': return t(i18nKey('another VibeSpace uses this profile on {machine} now; to take it over, press “Use it here” on its row in the Agent browser panel'), { machine: at });
    case 'owner_unknown': return t(i18nKey('a browser runs on this profile on {machine}, and nothing there says which VibeSpace started it; to take it over, press “Use it here” on its row in the Agent browser panel'), { machine: at });
    case 'owner_unreadable': return t(i18nKey('{machine} could not read which VibeSpace this profile belongs to; to take it over, press “Use it here” on its row in the Agent browser panel'), { machine: at });
    case 'hub_unnamed': return hubUnnamedWords(String((e && e.hubState) || ''), at, t);   // this side's cause: the keeper says which of its states stands
    default: return '';
  }
}
/** This VibeSpace cannot name itself to a machine that keeps whose a profile is: why, and what helps ('' = no state said). */
function hubUnnamedWords(state, machine, t) {
  if (!state) return '';
  if (state === 'asked') return t(i18nKey('{machine} keeps which VibeSpace this profile belongs to, and this one does not know yet whether it moved here or is a copy; answer that in For you, then press again'), { machine });
  if (state === 'unfiled') return t(i18nKey('{machine} keeps which VibeSpace this profile belongs to, and this one does not know yet whether it moved here or is a copy; the question could not be put in For you yet, and VibeSpace puts it there again by itself'), { machine });
  if (state === 'unsettled') return t(i18nKey('{machine} keeps which VibeSpace this profile belongs to, and this one could not read its own place; restart VibeSpace, then press again'), { machine });   // 主开发 r15943 (f)
  if (state === 'reading') return t(i18nKey('{machine} keeps which VibeSpace this profile belongs to, and this one is still reading its own place; press again in a moment'), { machine });
  return t(i18nKey('{machine} keeps which VibeSpace this profile belongs to, and this one could not read or write its own mark; restart VibeSpace, then press again'), { machine });
}

// ── lane chrome-builds-download (design 004, B-80c1): "Download another build…" — THE PICKER'S WORDS. The server sends each
// version's verdict as STRUCTURE (src/browser-builds.js buildCompatVerdict: `hard` rows that refuse, `chips` the person reads)
// and the slot's state; this says them. ──
const mb = (b) => Math.max(1, Math.round(Number(b) / 1e6));
/** The intro: where the builds come from and the one law the table applies (a profile opened by a major refuses every lower one). */
export function pickerIntro(t) {
  return t(i18nKey("Chrome for Testing builds, from Google. Once a profile is opened by a Chrome version, every older major is refused for it. Canary and Dev change weekly; Stable is what the browser driver's own install picks."));
}
/** A channel row's head ("Stable · 154.0.8037.92" — the channel names are Google's) / an older major's. */
export function channelLabel(row) { return `${String((row && row.channel) || '')} · ${String((row && row.version) || '')}`; }
export function majorLabel(m, t) { return t(i18nKey('Chrome {major} · newest {version} · {n} versions'), { major: m.major, version: m.newest, n: m.count }); }
/** A version's verdict → its lines: the HARD refusals first (`hard`), then every chip in words. `warn` = said in amber. */
export function verdictLines(v, t) {
  const out = [];
  for (const h of (v && Array.isArray(v.hard) ? v.hard : [])) {
    if (h.code === 'build_platform_unsupported') out.push({ text: h.command ? t(i18nKey('Downloads are offered on Linux x64 computers; on {machine} install by hand: {command}'), { machine: String(h.machine || ''), command: h.command }) : t(i18nKey('Downloads are offered on Linux x64 computers.')), warn: true, hard: true });
    else if (h.code === 'disk') out.push({ text: t(i18nKey('Needs about {need} MB free, {free} MB left on {path}'), { need: mb(h.need), free: Math.floor(Number(h.free) / 1e6), path: String(h.path || '') }), warn: true, hard: true });
  }
  for (const c of (v && Array.isArray(v.chips) ? v.chips : [])) {
    if (c.kind === 'present') out.push({ text: t(i18nKey('Already on this computer')), warn: false });
    else if (c.kind === 'cli') out.push({ text: t(i18nKey('Driven by agent-browser {version}'), { version: String(c.version || '') }), warn: false });
    else if (c.kind === 'census' && c.relation === 'censused') out.push({ text: t(i18nKey('Fully classified for the live view')), warn: false });
    else if (c.kind === 'census' && c.relation === 'newer') out.push({ text: t(i18nKey('Newer than the census ({census}): what it adds is refused by name while you drive the browser; everything else works'), { census: String(c.census || '') }), warn: false });
    else if (c.kind === 'census' && c.relation === 'older') out.push({ text: t(i18nKey('Older than the census: a few methods it lacks are listed harmlessly')), warn: false });
    else if (c.kind === 'profile') out.push({ text: t(i18nKey("Older than the Chrome that last opened {label} ({wrote}) — can't be picked for it; fine for a new profile"), { label: String(c.label || ''), wrote: c.wrote }), warn: true });
    // verify r1 (H1): newer than every build here = the browser CLI's next default (it launches its newest build)
    else if (c.kind === 'default') out.push({ text: (c.users || []).length ? t(i18nKey("Becomes the automatic choice (now {from}): {who} and every conversation's browser start with it next time — after that they can't go back to an older Chrome"), { from: String(c.from || '—'), who: c.users.join(', ') }) : t(i18nKey("Becomes the automatic choice (now {from}): every conversation's browser starts with it next time — after that it can't go back to an older Chrome"), { from: String(c.from || '—') }), warn: true });
  }
  return out;
}
/** THE CONFIRM (the cliConfirmWords shape): the version, the host it comes from, the size, where it lands, how it is checked,
 *  what happens after. ONE button: Download. */
export function downloadConfirmWords({ version = '', host = '', bytes = null, root = '', becomesDefault = false } = {}, t) {
  const where = Number(bytes) > 0 ? t(i18nKey('About {size} MB comes from {host} and unpacks to about {unpacked} MB in {root}.'), { size: mb(bytes), host, unpacked: mb(Number(bytes) * 2), root }) : t(i18nKey('It comes from {host} and unpacks into {root}.'), { host, root });
  return { title: t(i18nKey('Download Chrome {version}?'), { version }), message: where + ' ' + t(i18nKey("It is checked against the server's own length and checksum — Google publishes no separate one. Nothing restarts; it becomes a build you can pick. Chrome for Testing never auto-updates.")) + (becomesDefault ? ' ' + t(i18nKey("It also becomes the automatic choice: profiles on the default and every conversation's browser start with it next time.")) : ''), confirmText: t(i18nKey('Download')), danger: false };
}
/** A refused download / removal / list read, by its CODE. null = the caller adds the server's sentence. */
export function downloadRefusalWords(r, t) {
  switch (String((r && r.code) || '')) {
    case 'install_running': return t(i18nKey('Another install is running — download again when it is done.'));
    case 'build_present': return t(i18nKey('That build is already on this computer.'));
    case 'unzip_unavailable': return t(i18nKey('unzip is missing on this computer — install it (apt install unzip), then try again.'));
    case 'build_url_offhost': return t(i18nKey("Google's list pointed that download at another site — VibeSpace refused it."));
    case 'build_version_unknown': return t(i18nKey("That version is not in Google's list."));
    case 'build_list_unreachable': case 'build_fetch_failed': return t(i18nKey("Google's server could not be reached."));
    case 'build_list_invalid': return t(i18nKey("Google's list could not be read."));
    case 'disk': return r && r.build && Number(r.build.need) > 0 ? verdictLines({ hard: [{ code: 'disk', ...r.build }] }, t)[0].text : t(i18nKey('Not enough free disk space.'));
    case 'build_check_failed': return t(i18nKey("The downloaded file didn't match the server's length or checksum — nothing was kept."));
    case 'build_zip_shape': return t(i18nKey("The downloaded file isn't a Chrome build VibeSpace can unpack safely — nothing was kept."));
    case 'build_unpack_failed': return t(i18nKey('The build could not be unpacked — nothing was kept.'));
    case 'build_verify_failed': return t(i18nKey("The downloaded Chrome didn't say the version it should — nothing was kept."));
    case 'build_stalled': return t(i18nKey("The download didn't finish in 15 minutes — nothing was kept."));
    case 'build_in_use': { const who = r && r.build ? [...(r.build.profiles || []), ...(r.build.running || [])] : []; return t(i18nKey('That build is in use — {who}. Pick another build for them first.'), { who: who.join(', ') }); }
    case 'build_not_downloaded': return t(i18nKey('That build was installed by hand — VibeSpace removes only the builds it downloaded.'));
    case 'build_removing': return t(i18nKey('A removal of that build was cut short — remove its folder by hand.'));
    case 'build_being_removed': return t(i18nKey('That build is being removed.'));   // 主开发 r15331 (3) (a): a second press while its folder still goes
    case 'build_platform_unsupported': return t(i18nKey('Downloads are offered on Linux x64 computers.'));
    default: return buildRefusalWords(r, t);
  }
}
/** THE PROGRESS LINE (the slot's state, polled): downloading… N MB of M MB → checking… → unpacking… → verifying…; ready;
 *  failed with its reason (and Try again); another install holding the slot. null = nothing to say. */
export function downloadProgressWords(i, t) {
  if (!i || typeof i !== 'object') return null;
  const version = String(i.version || '');
  if (i.running) {
    if (i.step === 'check') return { text: t(i18nKey('Checking Chrome {version}…'), { version }), busy: true };
    if (i.step === 'unpack') return { text: t(i18nKey('Unpacking Chrome {version}…'), { version }), busy: true };
    if (i.step === 'verify') return { text: t(i18nKey('Verifying Chrome {version}…'), { version }), busy: true };
    return { text: t(i18nKey('Downloading Chrome {version}… {got} MB of {total} MB'), { version, got: Math.floor(Number(i.bytes || 0) / 1e6), total: Number(i.total) > 0 ? mb(i.total) : '?' }), busy: true };
  }
  if (i.other) return { text: t(i18nKey('Another install is running ({what}) — downloads wait for it.'), { what: i.other === 'cli' ? t(i18nKey('the browser driver')) : String(i.other) }), busy: true };
  if (i.done) return { text: t(i18nKey('Chrome {version} is ready — pick it in the list.'), { version: String(i.done) }), done: true };
  if (i.failed) return { text: t(i18nKey("Chrome {version} didn't download — {reason}"), { version, reason: downloadRefusalWords({ code: i.code }, t) || String(i.error || '') }), warn: true, failed: true };
  return null;
}
/** An installed build's line in the picker: its size and whose it is; `remove` = the Remove act is offered (VibeSpace downloaded
 *  it and nobody chooses or runs it). */
export function installedWords(b, t) {
  const who = [...((b && b.profiles) || []), ...((b && b.running) || [])];
  const size = mb((b && b.bytes) || 0);
  if (who.length) return { text: t(i18nKey('{size} MB · in use by {who}'), { size, who: who.join(', ') }), remove: false };
  if (b && b.downloaded) return { text: t(i18nKey('{size} MB · downloaded by VibeSpace'), { size }), remove: true };
  return { text: t(i18nKey('{size} MB · installed by hand — VibeSpace removes only the builds it downloaded'), { size }), remove: false };
}
export function freeWords({ free = null, freePath = '' } = {}, t) { return Number.isFinite(Number(free)) && free != null ? t(i18nKey('{free} GB free on {path}'), { free: (Number(free) / 1e9).toFixed(1), path: String(freePath || '') }) : null; }
export function removeConfirmWords(b, t) { return { title: t(i18nKey('Remove Chrome {version}?'), { version: String(b.version || '') }), message: t(i18nKey('Its folder ({size} MB) is deleted from this computer; no profile uses it. You can download it again later.'), { size: mb(b.bytes || 0) }), confirmText: t(i18nKey('Remove')), danger: true }; }
export function removedWords(version, t) { return t(i18nKey('Removed Chrome {version}.'), { version: String(version || '') }); }
