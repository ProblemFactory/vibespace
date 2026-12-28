// THE AGENT BROWSER PANEL'S ROW MODEL (design 015 §2 A + §2b, lane browser-panel-tidy — the owner, 2026-10-03:
// 「这个界面UI也优化一下吧 目前有点乱」, then 「…每个信息横向都不对齐。应该思考下哪些信息可以展示的时候truncate，哪些可能很长需要单独一行」).
// PURE — imports nothing, touches no DOM (node-imported by scripts/test-browser-panel-model.mjs). The view
// (src/lib/browser-trace-view.js) passes the row, the facts it reads from the digest and the words it owns (`x`), and
// draws what this answers: ONE grid of five columns (every row a subgrid of it, so a cell's left edge is the table's
// track), every cell TWO lines — `l1` the one-glance fact, `l2` the secondary, always present so rows keep one rhythm —
// a per-row fold for everything else, ONE primary act and ONE ⋯ menu. No act is ever disabled: an act that cannot run
// is ABSENT and the fold (or the state's second line) says why.
//
// x = { w: { t, state, why, ago, bytes, size, memory, display, human } — the view's word functions;
//       chip (the browser chip's words), mine (this machine's name), stuck (stuckWords(…) or null), autoDialogs (bool),
//       autoText (its sentence), buildLine (cardBuildLine's {text, warn} or null), limits (the housekeeping view's), now,
//       unresponsive (browser-stuck's unresponsiveWords(…) for a row whose `r.unresponsive` stands, or null), joinRefused (r15305: the refusal's code or null) }

/** The grid's four sized tracks (px minimums: profile, state, who, size) + the column gap; the fifth track (the acts)
 *  is `max-content` — the widest row's buttons, shared by every row. public/style.css's `.bprof-table` template says
 *  the same numbers (pinned by the model suite). Below `gridNeed(acts)` the panel re-flows its rows (`bprof-stacked`). */
export const GRID = Object.freeze({ mins: Object.freeze([140, 100, 170, 120]), gap: 10 });
export function gridNeed(actsPx) { return GRID.mins.reduce((s, n) => s + n, 0) + Math.max(0, Number(actsPx) || 0) + GRID.gap * GRID.mins.length; }

/** Every act a profile row offers, once: the primary, the ⋯ menu's items, the who cell's Change… (the ACT CENSUS). */
export const ROW_ACTS = Object.freeze(['browse', 'record', 'record-mine', 'replay', 'build', 'proxy-move', 'proxy', 'exit-check', 'environment', 'rename', 'stop', 'restart', 'restart-hold', 'end-held', 'passkeys', 'delete', 'who', 'use-here']);   // + row B-456e U2: «Use it here», a primary // + B-8b87: Proxy… and «Move the password to the vault» // lane passkey-ui: + Passkeys (n)…

const T = (x) => (x && x.w && typeof x.w.t === 'function' ? x.w.t : (s) => s);
const W = (x, k, d) => (x && x.w && typeof x.w[k] === 'function' ? x.w[k] : d);
const notOurs = (r) => r.state === 'not-ours';
const ours = (r) => !notOurs(r) && !r.host;
const canBrowse = (r) => !!r.canBrowse && !notOurs(r);
const label = (r) => String(r.label || r.id || '');
/** lane browser-unresponsive: a live browser of THIS computer judged hung — its state word and its ONE primary (Restart). */
const hung = (r, x) => !!(r && r.unresponsive && r.live && !r.host && x && x.unresponsive);
/** r15305: a paired machine's browser whose last start was refused over what runs there. It did not state its address (`no_cdp`): every next
 *  start is refused the same way while it stands, so the row has the same ONE way out: Restart ends it and starts anew. r15335: whether one
 *  runs was not read (`browser_unread`): a silence that passes by itself, so Browse yourself stays the row's act and Restart stands beside it. */
const joinRefused = (r, x) => !!(r && r.host && !r.live && x && x.joinRefused && !x.held && !notOurs(r));
const unread = (r, x) => joinRefused(r, x) && x.joinRefused === 'browser_unread' && canBrowse(r);
const RESTART_WORDS = (t) => ({ label: t('Restart'), title: t('Restart stops this browser and starts it again; open tabs close, logins in a saved profile stay') });

/** The name cell's l2 chips, in order: the browser (whole, never folds), then the machine · legacy · separate tabs ·
 *  renamed-from — those fold from the end into "+n" when the column is narrow (the view measures). */
export function nameChips(r, x = {}) {
  const t = T(x), out = [];
  out.push({ key: 'browser', text: String(x.chip || r.provider || ''), fixed: true, cls: 'browser-chip' });
  if (r.host) out.push({ key: 'host', text: String(r.host), title: t('The machine this profile\'s browser last started on') });
  const rf = r.renamedFrom && typeof r.renamedFrom === 'object' && r.renamedFrom.host ? r.renamedFrom : null;
  const mine = String(x.mine || '');
  if (!rf && r.launchHost && mine && String(r.launchHost) !== mine) out.push({ key: 'launch-host', text: String(r.launchHost), title: t('The machine this profile\'s browser last started on') });
  if (r.legacy) out.push({ key: 'legacy', text: t('legacy') });
  // B-8b87: a profile's proxy — its address on the chip's title; an address saved WITH its password (never used) says so
  // B-8b87 cure: a running browser launched on ANOTHER road than the profile names now (an edit, or started before) — «from its next start»
  const liveRoad = r.proxyLive === undefined ? undefined : String(r.proxyLive || ''), bare = (s) => String(s || '').replace(/[[\]]/g, '');
  if (r.proxy && r.proxyPasswordInProfile) out.push({ key: 'proxy', cls: 'bprof-chip bprof-chip-warn', text: t('proxy password not in the vault'), title: t('Its proxy address carries its password, which is never used — «Move the password to the vault»') });
  else if (r.proxy && liveRoad !== undefined && (bare(liveRoad) !== bare(r.proxy) || String(r.proxyLiveLogin || '') !== String(r.proxyCredential || ''))) out.push({ key: 'proxy', text: t('proxy from its next start'), title: t('Through its proxy {address} from its next start — the running browser still uses {road}', { address: String(r.proxy), road: liveRoad || t('no proxy') }) });
  else if (r.proxy) out.push({ key: 'proxy', text: t('proxy'), title: r.proxyCredential ? t('Through its proxy {address}, with its login from the vault', { address: String(r.proxy) }) : t('Through its proxy {address}', { address: String(r.proxy) }) });
  else if (liveRoad) out.push({ key: 'proxy', text: t('no proxy from its next start'), title: t('The running browser still goes through {road} — no proxy from its next start', { road: liveRoad }) });
  { const c = W(x, 'way', () => null)(r); if (c) out.push({ key: 'way', text: c.text, title: c.title, ...(c.warn ? { cls: 'bprof-chip bprof-chip-warn' } : {}) }); }   // row B-1c15: the paired computer it goes out by, and the time zone in use
  // the exit check (the owner 2026-11-17): the KEPT exit with its age (the person's view — never an agent's)
  if (r.egress && typeof r.egress === 'object') {
    const e = r.egress, ago = W(x, 'ago', () => ''), where = [e.country, e.timezone].filter(Boolean).join(' · ') || String(e.publicIp || '');
    const age = e.checkedAt && x.now ? String(ago((Number(x.now) || 0) - Number(e.checkedAt)) || '') : '';
    out.push({ key: 'exit', text: t('exit {where}', { where }), title: t('Its exit: {ip} · {where} — {how}, {age}', { ip: String(e.publicIp || '—'), where, how: e.source === 'measured' ? t('measured') : t('typed'), age: age || '—' }) });
  }
  if (r.mediated) out.push({ key: 'mediated', text: t('separate tabs'), title: t('Each conversation sees and drives only its own tabs through a mediated CDP endpoint; while you drive, its input and navigation are refused.') });
  if (rf) out.push({ key: 'renamed', text: t('renamed from {host}', { host: String(rf.host) }), title: t('This machine was renamed (a pod restarted under a new name) — the lock its previous name {from} left on this profile was taken over; its browser runs here as {host}.', { from: String(rf.host), host: mine || String(r.launchHost || '') }) });
  return out.filter((c) => c.text);
}

/** 主开发 r15769: A REFUSED STOP SAYS WHAT WAS NOT ENDED, WHY, AND THE ONE ACT THAT MAKES STOP WORK — from the record's fact (`standingBy`, the
 *  keeper's saySweep), never from its English: processes answer on this profile that nothing proves VibeSpace's own (`unproven`), or that were
 *  started from another VibeSpace's data folder (`elsewhere`: as its launch file names it, also where that folder could not be read); with none of
 *  them left to name, who stands there now was not asked: the row asks for the press that looks again; so it does where nothing could be read of
 *  what runs there (`unread`), and says that it is not known. `b` = the browser record as a view hands it
 *  → the sentence, or '' (it stopped, or what stands is named another way: its own error says it). The toast and the row say this one. */
export function standsText(b, t = (s) => s) {
  const by = b && b.state === 'failed' && b.standing && b.standingBy && typeof b.standingBy === 'object' ? b.standingBy : null;
  const pid = (by && Array.isArray(by.procs) ? by.procs : []).map((x) => x && x.pid).filter((n) => Number.isInteger(n)).join(', ');
  if (by && by.what === 'unread') return t('VibeSpace could not read what runs on this machine, so it is not known whether something still runs on this profile — press Stop again, and VibeSpace looks once more');
  if (!pid) return by && Array.isArray(by.procs) && !by.procs.length ? t('This browser is not marked as stopped yet — press Stop again, and VibeSpace checks whether anything still runs on this profile') : '';
  if (by.what === 'elsewhere' && by.folder) return t('Something still runs on this profile (process {pid}) and was not ended, because it seems to have been started from another VibeSpace folder ({folder}) — stop it in that VibeSpace, or end it by hand if that one is gone, then press Stop again', { pid, folder: String(by.folder) });
  return by.what === 'unproven' ? t('Something still runs on this profile (process {pid}) and was not ended, because VibeSpace cannot prove that it started it — end it on the machine VibeSpace runs on (a VibeSpace terminal window there will do), then press Stop again', { pid }) : '';
}

/** The state's sentences by priority: stuck (warn) > unavailable (warn) > leave-page dialogs accepted (warn) >
 *  the sites its list refused (主开发 r12729: a closed browser's row says why it closed first) > the row's own why (last used, who uses it).
 *  The first is the cell's l2; the fold lists them all. */
export function stateLines(r, x = {}) {
  const t = T(x), why = String(W(x, 'why', () => '')(r) || '');
  const out = [];
  if (hung(r, x)) out.push({ key: 'unresponsive', text: String(x.unresponsive.tooltip || x.unresponsive.state), tone: 'warn' });
  // 主开发 r15769: a refused Stop's sentence, first, and in place of the clause below, which promises the next Stop; a row set aside has its own words
  const stands = x.standing && !x.held ? standsText(x.standing, t) : '';
  if (stands) out.push({ key: 'stands', text: stands, tone: 'warn' });
  // 主开发 r9685 (3) (row B-d62d): what a FAILED START's own open left — true for each case and kind, and no number it does not have
  if (!stands && x.openLeft && typeof x.openLeft === 'object') {
    const w = x.openLeft.what, conv = x.openLeft.kind === 'conversation';
    const text = w === 'ended' ? (x.openLeft.browserLeft ? t('The driver process this start opened was ended; its browser could not be read or ended in time, so it may still be standing') : t('The driver process this start opened was ended'))   // r10382 (4): as the journal says
      : w === 'silent' ? (conv ? t('A driver process this start may have opened did not answer — it ends by itself when idle, or this conversation\'s next start takes it over') : t('A driver process this start may have opened did not answer — the next Stop or start ends it once it answers'))
      // row B-5a6d: what was refused, by the process a person can end; gone by now ⇒ said so, and named no more
      : w === 'stranger' ? (x.openLeft.gone ? t('This browser was not started because something else answered for this profile; that process has ended since — start it again')
        : x.openLeft.folder ? t('Something already answers for this profile (process {pid}), so its browser was not started: it seems to have been started from another VibeSpace folder ({folder}) — stop it in that VibeSpace, or end it by hand if that one is gone, then start this browser again', { pid: x.openLeft.pid, folder: String(x.openLeft.folder) })
          : t('Something already answers for this profile (process {pid}), so its browser was not started: VibeSpace cannot prove that it started it — end it on the machine VibeSpace runs on (a VibeSpace terminal window there will do), then start this browser again', { pid: x.openLeft.pid }))
      : w === 'late' ? `${t('its browser may still be running')} — ${t('the next start joins it')}`   // 主开发 r15352: a paired machine's start that we stopped waiting for
        : w === 'found' ? (x.openLeft.other ? t('A driver process answered for this session from another folder — not proven this start\'s, left as found') : x.openLeft.folderUnknown ? t('A driver process answered for this session, but this start\'s own folder is not known, so no folder was compared — not proven this start\'s, left as found') : t('A driver process found in its folder was not opened by this start — left as found'))   // r10382 (2): a folder compared, or not
          // 主开发 r10204 (5) (row B-d62d's follow): the start's moment was not read — nothing proven, nothing kept for the Stop
          : w === 'unread' ? (conv ? t('VibeSpace could not read when this start began, so nothing proves a driver process it may have opened was its own — left; it ends by itself when idle, or this conversation\'s next start takes it over') : t('VibeSpace could not read when this start began, so nothing proves a driver process it may have opened was its own — if one stands, it was left'))   /* r10382 (1): nothing was asked, so no process is said to run */ : '';
    if (text) out.push({ key: 'open-left', text, tone: w === 'ended' ? 'info' : 'warn' });
    if (w === 'stranger' && x.openLeft.opened === true && !x.openLeft.gone) out.push({ key: 'open-left-page', text: t('By the time this was found, that browser had been sent to an empty page.'), tone: 'warn' });
  }
  // row B-456e U1: a browser SET ASIDE (not this VibeSpace's, or not proven) — whose it may be, first; the server's why rides its title
  if (x.held && typeof x.held === 'object') out.push({ key: 'held', tone: 'warn', title: [x.held.other ? t('Its VibeSpace: {folder}', { folder: String(x.held.other) }) : '', String(x.held.why || '')].filter(Boolean).join(' — '),
    text: x.held.remote && x.held.take ? t('A browser on a paired machine this VibeSpace cannot prove it started — set aside here; stop it in the VibeSpace that started it, or press “Use it here” to take its profile over; without that press only its record can be deleted here')   /* row B-456e U2: its row offers the press */
      : x.held.remote && x.held.whose !== 'pending' ? t('A browser on a paired machine this VibeSpace cannot prove it started — set aside here; stop it in the VibeSpace that started it; from here only its record can be deleted')   /* 主开发 r12474 (2) */
      : x.held.whose === 'another' ? t('Another VibeSpace\'s browser — set aside here; stop it there, or End it here when that VibeSpace is gone') : x.held.whose === 'pending' ? (x.held.state === 'unfiled' ? t('Set aside until you answer whether this VibeSpace moved here or is a copy — the question could not be put in For you yet') : x.held.state === 'reading' ? t('Set aside while this VibeSpace reads its own place') : x.held.asked === false ? t('Set aside until VibeSpace reads its own place again — restart VibeSpace to read it now')   /* r12781 T1 */ : t('Set aside until you answer in For you')) /* r12565 A2 / r12694 W3 W4: the question only where its item stands; a read still running is said */ : x.held.whose === 'program' ? t('Its folder was found open in a browser VibeSpace did not start — it may be your own: close it, or End it here') : t('Set aside — VibeSpace could not prove it started this browser; End it here if it is yours') });
  { const ew = elsewhereOf(r, x), text = ew ? elsewhereText(ew, r, t) : ''; if (text) out.push({ key: 'elsewhere', text, tone: 'warn' }); }   // row B-456e U2
  if (x.stuck && x.stuck.line) out.push({ key: 'stuck', text: String(x.stuck.line), tone: x.stuck.tone === 'info' ? 'info' : 'warn' }); // lane browser-held-not-hung: a blind watch is info
  if (r.browserClosed && why) out.push({ key: 'closed', text: why, tone: 'warn' });
  if (x.autoDialogs && x.autoText) out.push({ key: 'auto-dialogs', text: String(x.autoText), tone: 'warn' });
  { const rl = refusedLine(r, x); if (rl) out.push(rl); }   // row B-ae8c (主开发 r12154 (2); r12729): the sites its list refused — after the closed and leave-page lines, BEFORE the row's own why (the owner's A is the row's FACE)
  if (!r.browserClosed && why) out.push({ key: 'why', text: why, tone: '' });
  // lane hotfix-attach-engine-args (2.369.375): a switch its ENGINE passed that the attach road cannot carry — the hub dropped it
  // and the row SAYS so (last: the state's own sentence keeps the row's second line)
  const ed = r.engineDropped && Array.isArray(r.engineDropped.switches) && r.engineDropped.switches.length ? r.engineDropped.switches.map(String) : null;
  if (ed) out.push({ key: 'engine-dropped', text: t('Left out {switches}, which its engine asked for: it would stop this browser signing in to Google', { switches: ed.join(' ') }), tone: 'info' });
  return out;
}

/** row B-ae8c (主开发 r12154 (2), the owner's A «这里拒绝过：<网站>（原因）…»; r12523): ONE line of the sites this profile's proxy
 *  refused, newest first — the latest three by site with the reason in a person's words (its own list's, or the profile's own
 *  proxy's: never «not on its list» for a refusal that proxy made), the others as a count. null with none: no empty line. The
 *  sites are another party's strings — the view puts this text in as TEXT only. Where its list is changed: `refusedWhere`. */
export function refusedLine(r, x = {}) {
  const rf = r && r.refused && Array.isArray(r.refused.recent) && r.refused.recent.length ? r.refused : null;
  if (!rf) return null;
  const t = T(x);
  const why = (code) => (code === 'not_listed' ? t('not on its list') : code === 'list_empty' ? t('its list is empty') : code === 'list_unread' ? t('its list could not be read')
    : code === 'local_address' ? t('a local address — never reached through it') : code === 'malformed' ? t('not a site address')
      : code === 'proxy_refused' ? t('the profile\'s own proxy refused it') : code === 'proxy_auth_refused' ? t('the profile\'s own proxy refused its user name and password')
        : code === 'proxy_credential_unreadable' ? t('the password of the profile\'s own proxy could not be read') : t('not allowed'));
  const sites = rf.recent.map((x0) => t('{site} ({why})', { site: String(x0.site || ''), why: why(String(x0.code || '')) })).join(', ');
  return { key: 'refused', text: t('Refused here: {sites}', { sites: Number(rf.more) > 0 ? t('{sites} and {n} more', { sites, n: Number(rf.more) }) : sites }), tone: 'warn' };
}
/** 主开发 r12523 (c): WHERE ITS LIST IS CHANGED — the setting by its own name (`x.w.settingName(key)` → {label}: the Settings
 *  window's words), for a line that carries the house's settings door beside it (the view: needLine + settingsDoor); a list whose
 *  setting row is not shown (its plugin off) is said as the plugin's setting, with no door. null for a profile's own proxy (no list). */
export function refusedWhere(r, x = {}) {
  const rf = r && r.refused && Array.isArray(r.refused.recent) && r.refused.recent.length ? r.refused : null;
  if (!rf || !rf.setting) return null;
  const t = T(x), row = W(x, 'settingName', () => null)(String(rf.setting));
  return row && row.label ? { words: t('Its list is «{setting}»', { setting: String(row.label) }), setting: String(rf.setting) } : { words: t('Its list is a setting of the plugin that provides this browser'), setting: null };
}

/** The recorded actions of a row in words. B-574d «first read»: still being read, or not readable — never «no actions» for either. */
function actionsWords(tr, t) {
  if (tr.reading) return t('actions are still being read');
  if (tr.unread) return tr.n ? t('{n} action(s), earlier ones could not be read', { n: tr.n }) : t('actions could not be read');
  return tr.n ? t('{n} action(s)', { n: tr.n }) : t('no actions');
}
/** The usage cell: l1 the size on disk (never cut), l2 the counts (cut at the cell's end; "recording" in red). */
export function usageLine(r, x = {}) {
  const t = T(x), bytes = W(x, 'bytes', (n) => String(n));
  const tr = r.trace || { n: 0 };
  const recs = Array.isArray(r.recordings) ? r.recordings : [];
  const l2 = [{ key: 'actions', text: actionsWords(tr, t) }];
  if (recs.length) l2.push({ key: 'recordings', text: t('{n} recording(s)', { n: recs.length }) });
  if (r.recording) l2.push({ key: 'recording', text: t('recording'), tone: 'rec' });
  if (r.recordingRefused) l2.push({ key: 'refused', text: t('refused: {why}', { why: String(r.recordingRefused.error || r.recordingRefused.code || '') }), tone: 'warn' });
  // lane browser-disk-sample: the keeper's du sample is THE size once it has measured; the panel's own reading until then
  const d = measuredDisk(r), b = d ? d.bytes : r.bytes;
  return { l1: b === null || b === undefined ? t('not measured') : bytes(b), l2 };
}

const measuredDisk = (r) => (r && r.disk && (r.disk.state === 'ok' || r.disk.state === 'over') && Number.isFinite(r.disk.bytes) ? r.disk : null);
/** lane browser-disk-sample (B-5fab): the fold's On disk fact — the keeper's `du -sk` sample against the profile disk
 *  budget ("1.3 GB of 2 GB"; over it in the warn tone), "not measured yet" before the first answer or after a failed one
 *  (its why in the title), and a paired machine's row its why. The view PATCHES it in place (never a row rebuild). */
export function diskFold(r, x = {}) {
  const t = T(x), bytes = W(x, 'bytes', (n) => String(n)), size = W(x, 'size', (n) => String(n));
  const d = (r && r.disk) || null, k = t('On disk');
  const m = measuredDisk(r);
  if (m) return { key: 'disk', k, v: t('{used} of {size}', { used: bytes(m.bytes), size: size(m.limit) }), tone: m.state === 'over' ? 'warn' : '', title: m.state === 'over' ? t('Over the profile disk budget — said in For you; Delete… in its menu frees it') : '' };
  if (d && d.state === 'not-measured') return { key: 'disk', k, v: d.reason === 'remote' ? t('not measured — its folder is on a paired machine') : t('not measured — VibeSpace keeps no folder for it'), tone: '', title: '' };
  return { key: 'disk', k, v: t('not measured yet'), tone: '', title: d && d.state === 'unknown' && d.why ? String(d.why) : '' };
}

/** row B-456e U2 (主开发 r15164): a paired machine's profile that is not this VibeSpace's there → what its row says and offers, or null.
 *  `state`: another | unknown (a browser runs, nobody proven) | unreadable | copy (this VibeSpace is a copy, and the folder was there first) |
 *  held (its record here is another VibeSpace's: a copy's row). Never while its browser runs for this VibeSpace. */
const ELSEWHERE_STATES = ['another', 'unknown', 'unreadable', 'copy'];
export function elsewhereOf(r, x = {}) {
  if (!r || !r.host || notOurs(r) || r.live) return null;
  if (r.elsewhere && ELSEWHERE_STATES.includes(r.elsewhere.state)) return r.elsewhere;
  return x.held && x.held.remote && x.held.take ? { state: 'held', name: null, at: null, running: false } : null;   // `take` = the keeper's word that the press is lawful here
}
/** The row's one sentence for it ('' = the held line says it already). */
export function elsewhereText(o, r, t = (s) => s) {
  const machine = String((r && r.host) || ''), computer = String((o && o.name) || '');
  if (!o || o.state === 'held') return '';
  if (o.state === 'unknown') return t('A browser runs on this profile on {machine}, and nothing there says which VibeSpace started it', { machine });
  if (o.state === 'unreadable') return t('Whose this profile is could not be read on {machine}', { machine });
  if (o.state === 'copy') return t('{machine} had a folder of this profile already, and this VibeSpace is a copy: the folder may belong to the one it was copied from', { machine });
  return computer ? t('Another VibeSpace uses this profile now: the one on {computer}', { computer }) : t('Another VibeSpace uses this profile now');
}
/** THE CONFIRM of «Use it here» — from the machine's answer of now (`o` = GET …/owner), never from what the row remembers. What closes, what
 *  is lost, what stays. `changed` = the facts moved while the person read. → {title, message, confirmText} */
export function useHereConfirm(o, { label: name = '', changed = false, now = 0 } = {}, t = (s) => s, ago = () => '') {
  const machine = String((o && o.machine) || ''), computer = String((o && o.name) || ''), when = o && o.at && now ? String(ago(now - o.at) || '') : '';
  const lost = t('anything typed on its pages and not sent is lost'), out = [];
  if (changed) out.push(t('This changed while you were reading.'));
  if (o && o.state === 'another') {
    if (o.running) out.push(computer ? t('The VibeSpace on {computer} has this browser open now. Using it here closes it there, and {lost}.', { computer, lost }) : t('Another VibeSpace has this browser open now. Using it here closes it there, and {lost}.', { lost }));
    else out.push(computer ? (when ? t('The VibeSpace on {computer} used this profile last ({when}).', { computer, when }) : t('The VibeSpace on {computer} used this profile last.', { computer })) : when ? t('Another VibeSpace used this profile last ({when}).', { when }) : t('Another VibeSpace used this profile last.'));
  } else {
    out.push(o && o.state === 'unreadable' ? t('Whose this profile is could not be read on {machine}.', { machine }) : t('Nothing on {machine} says which VibeSpace this profile belongs to.', { machine }));
    if (o && o.running) out.push(t('A browser runs on it now. Using it here closes it, and {lost}.', { lost }));
  }
  out.push(t('From then on it is this VibeSpace\'s: another one can no longer start, stop or delete it. The sign-ins saved in it stay.'));
  return { title: t('Use {label} here?', { label: name }), message: out.join(' '), confirmText: t('Use it here') };
}
/** THE PRESS as the page runs it: look (the machine's answer of now) → the person's yes, wherever a folder or a browser of somebody else's
 *  stands there → the press, which sends back exactly what was read. «It changed» asks the person AGAIN with the facts of now, every time;
 *  nothing is ever sent that was not shown. → {sent, res}: sent false = there was no answer to show, or the person said no. */
export async function pressUseHere({ look, ask, send }) {
  let o = await look(), changed = false;
  while (o) {
    if (o.state !== 'mine' && (o.exists || o.running) && !await ask(o, changed)) return { sent: false, res: null };
    const res = await send(o.shown);
    if (!(res && res.code === 'owner_changed' && res.owner)) return { sent: true, res };
    o = res.owner; changed = true;
  }
  return { sent: false, res: null };
}
/** A refusal of the press in the page's words, by its code ('' = the server's sentence, which says a close itself). `closed`: the browser
 *  that ran there was closed before the press failed — said first, whatever failed after it. */
export function useHereRefusal(e, { machine = '', unready = '', step = null, folder = '', common = '' } = {}, t = (s) => s) {   // `common`: the words every press on such a profile shares (src/lib/browser-build-model.js machineRefusalWords: this file imports nothing); `unready`: the start's own words where its time ran out (src/browser-fact.js startUnreadyWords); `step`: the one command where no browser can run there (src/lib/browser-new-profile-model.js machineStepWords); `folder`: the profile's folder there
  const why = useHereWhy(e, { machine, step, folder }, t) || String(common || '') || (e && e.code === 'launch_failed' ? String(unready || '') : '');
  return why && e && e.closed ? t('the browser that ran on {machine} was closed; then: {reason}', { machine, reason: why }) : why;
}
function useHereWhy(e, { machine, step, folder }, t) {
  switch (String((e && e.code) || '')) {
    case 'owner_unsupported': return t('the agent on {machine} is too old for this; VibeSpace updates it by itself when that machine next connects — press again after that', { machine });
    case 'running': return t('the browser on {machine} did not close, so it stays where it is; close it there, or press again in a moment', { machine });
    case 'folder_locked': return t('the folder of this profile on {machine} is still locked, and what locked it could not be checked; if no browser is open on it there, delete the file SingletonLock in {folder} on that machine, then press again', { machine, folder });
    case 'browser_cli_missing': case 'browser_missing': return step ? `${step.note} ${step.command}` : '';
    default: return '';
  }
}

/** The ONE visible act: Browse yourself / Open your browsing window — ABSENT (never greyed) for a paired machine's
 *  profile, a browser VibeSpace only connects to, or a folder it does not keep. */
export function rowPrimary(r, x = {}) {
  // lane browser-unresponsive: a browser that stopped answering has ONE way out — Restart is the primary, Browse is not offered
  if (hung(r, x)) return { id: 'restart', open: false, warn: true, label: String(x.unresponsive.action), title: String(x.unresponsive.tooltip || '') };
  // row B-456e U2: a profile another VibeSpace holds has ONE way on — the press (a browse, a start would only be refused)
  const t = T(x);
  if (elsewhereOf(r, x)) return { id: 'use-here', open: false, label: t('Use it here'), title: t('Take this profile over from the other VibeSpace: you are asked first, and told what closes') };
  if (joinRefused(r, x) && !unread(r, x)) return { id: 'restart', open: false, warn: true, ...RESTART_WORDS(T(x)) };
  if (!canBrowse(r)) return null;
  const open = !!r.human;
  return { id: 'browse', open, label: open ? t('Open your browsing window') : t('Browse yourself'), title: open ? t('Your own tab in this browser — its window') : t('Open this profile\'s browser and browse it yourself — its logins are there; conversations using it keep working in their own tabs') };
}

/** The ⋯ menu, in order: the two record switches (check rows), Replay…, Change build…, Rename…, the live-only Stop /
 *  Restart / Restart to hold dialogs, then — after a separator — Delete… in the warn colour. Only the acts that can run. */
export function rowMenu(r, x = {}) {
  const t = T(x), out = [];
  if (ours(r)) out.push({ id: 'record', label: t('Record the screen'), check: !!r.record, title: t('Record this profile\'s screen (30 fps WebM, needs agent-browser ≥ {floor}) whenever its browser is live — a video of a logged-in profile is a secret with a storage bill', { floor: String((x.limits && x.limits.recordingFloor) || '0.37.0') }) });
  if (canBrowse(r)) out.push({ id: 'record-mine', label: t('Also record my own actions'), check: r.recordMine !== false, title: t('When you browse this profile yourself, record what you do like an agent\'s actions (before / after frames; typed text is kept as a length only) — off keeps only when you started and stopped') });
  if (r.trace && r.trace.n) out.push({ id: 'replay', label: t('Replay…'), title: t('Every browser session on this profile, action by action') });
  // r12690 (2): a row held for a PAIRED machine has ONE act, Delete — no build choice (it would ask the machine its builds for a start that can never come)
  if (r.buildChoice && !notOurs(r) && !(x.held && x.held.remote)) out.push({ id: 'build', label: t('Change build…'), title: t('Choose which installed Chrome build this profile runs') });
  // B-8b87: the proxy and its login (this machine's own browsers); a password still in the address moves to the vault in one press
  if (ours(r) && !r.host && !notOurs(r)) {
    if (r.proxyPasswordInProfile) out.push({ id: 'proxy-move', label: t('Move the password to the vault'), title: t('Its proxy address carries its password, which is never used — one press keeps it in the vault as this proxy\'s login and removes it from the profile') });
    out.push({ id: 'proxy', label: t('Goes out by…'), title: t('Which way this profile goes out: this server, a proxy with its login (kept in the vault), or one of your paired computers') });
    // the exit check (the owner 2026-11-17): a person's press, through this profile's own proxy
    if (!r.exitVia) out.push({ id: 'exit-check', label: t('Check the exit…'), title: t('Read this profile\'s public address, country and time zone through its own proxy — kept only when you press Keep') });
  }
  // B-9584 U3: the profile's environment (time zone, language, location and the sites that may read it) — the person's, at the next start
  if (!notOurs(r)) out.push({ id: 'environment', label: t('Environment…'), title: t('This profile\'s time zone, language and location — what its browser tells the sites it opens; applied at its next start') });
  out.push({ id: 'rename', label: t('Rename…') });
  // row B-456e U1 (r9826 (4)): A PERSON CAN ALWAYS END THEIR OWN BROWSER — a browser set aside is ended only by this press, behind its confirm
  if (x.held && x.held.endable) out.push({ id: 'end-held', label: t('End it…'), warn: true, title: t('End this browser by its identity — VibeSpace asks first whose it may be') });
  if (r.live || (x.standing && !x.held)) out.push({ id: 'stop', label: t('Stop'), title: t('Stop this profile\'s browser now — its logins stay in the profile; the next command starts it again (this also resets a browser that keeps closing)') });   // 主开发 r15769: …and while something a Stop named still stands: its sentence says «press Stop again»
  if (unread(r, x)) out.push({ id: 'restart', ...RESTART_WORDS(t) });   // r15335: beside Browse yourself (a row not live has none of the three below)
  else if (hung(r, x)) { /* Restart is the row's primary (never twice) */ } else if (x.stuck && x.stuck.action && r.live && !r.host) out.push({ id: 'restart', label: String(x.stuck.action), title: String(x.stuck.tooltip || '') });
  else if (x.autoDialogs) out.push({ id: 'restart-hold', label: t('Restart to hold dialogs'), title: t('Restart this browser so VibeSpace holds leave-page dialogs for a decision instead of the browser accepting them — its tabs close, logins stay') });
  // lane passkey-ui (design-passkey-store §2.5): Passkeys (n)… — n = 0 too (the agents-never switch lives inside)
  if (!notOurs(r)) out.push({ id: 'passkeys', label: x.passkeys === null ? t('Passkeys…') : t('Passkeys ({n})…', { n: Math.max(0, Number(x.passkeys) || 0) }),   /* r3261: the store held ⇒ no count (unknown), never «(0)» */ title: t('The passkeys this profile keeps — site, user, who registered it, last use, policy') });
  // 主开发 r11524 K5: a HELD row offers no Delete… (absent, never greyed: its act is End it…, above — the person's own press);
  // 主开发 r12565 M4: a PAIRED MACHINE's held row has no End (r12468 (A)) — its one act is Delete, the record only: drawn here
  const recordOnly = !!(x.held && x.held.remote) || ['held', 'copy', 'elsewhere'].includes(r.keepsFolder);
  if (!notOurs(r) && (!x.held || x.held.remote)) { out.push({ sep: true }); out.push({ id: 'delete', label: t('Delete…'), warn: !recordOnly, act: deleteRequest(r), title: recordOnly ? t('Delete its record in this VibeSpace only — nothing on its machine is touched') : t('Stop it, take it away from every conversation that uses it, and move its directory beside itself — nothing is deleted for good until you click Delete permanently below') }); }
  return out;
}

/** 主开发 r12565 M4: THE ROW'S DELETE, as the page presses it — the forget road with the release and unpin words (the menu item carries
 *  it as its `act`; the view's press posts exactly this). */
export function deleteRequest(r) {
  // row B-456e U2: a paired machine's row says what its confirm said is kept there (null: the folder goes too) — another answer by now is refused
  return { method: 'POST', url: `/api/browser/profiles/${encodeURIComponent(String((r && r.id) || ''))}/forget`, body: { release: true, unpin: true, ...(r && r.host ? { keeps: r.keepsFolder || null } : {}) } };
}
/** A refusal of the Delete in the page's words, by its code ('' = the server's sentence). */
export function deleteRefusal(e, t = (s) => s) {
  return String((e && e.code) || '') === 'delete_changed' ? t('what this Delete does changed while you were reading; nothing was deleted — look at the row and press Delete… again') : '';
}

/** The ids of every act the row offers (primary ∪ menu ∪ the who cell's Change…) — each at most once. */
export function rowActs(r, x = {}) {
  const p = rowPrimary(r, x);
  return [...(p ? [p.id] : []), ...rowMenu(r, x).filter((m) => !m.sep).map((m) => m.id), ...(r.legacy ? [] : ['who'])];
}

/** One profile row's closed line: per cell `{l1, l2}` (design 015 §2b's table). */
export function rowLine(r, x = {}) {
  const t = T(x), st = stateLines(r, x);
  return {
    name: { l1: label(r), title: label(r), chips: nameChips(r, x) },
    state: { l1: hung(r, x) ? String(x.unresponsive.state) : String(W(x, 'state', (s) => String(s || ''))(r.state) || ''), tone: hung(r, x) ? 'unresponsive' : String(r.state || '').replace(/[^a-z-]/g, ''), l2: st[0] || null, title: st.map((s) => s.text).join(' · ') },
    who: r.legacy ? { kind: 'legacy', l1: t('Legacy profile — it keeps no list') } : { kind: 'list' },
    usage: usageLine(r, x),
    primary: rowPrimary(r, x),
  };
}

/** The row's fold: `[{key, k, v, tone?, mono?, title?}]`, only the facts present — the whole name, the directory, every state
 *  sentence, memory, the Chrome build, the records against their limit, the recordings, the display fact, your own
 *  browsing. */
export function rowFold(r, x = {}) {
  const t = T(x), bytes = W(x, 'bytes', (n) => String(n)), size = W(x, 'size', (n) => String(n)), ago = W(x, 'ago', () => '');
  const out = [{ key: 'name', k: t('Name'), v: label(r) }];
  if (r.dir) out.push({ key: 'dir', k: t('Directory'), v: String(r.dir), mono: true });
  const st = stateLines(r, x);
  if (st.length) out.push({ key: 'state', k: t('State'), v: st.map((s) => s.text).join(' · '), tone: st.some((s) => s.tone === 'warn') ? 'warn' : '' });
  const mem = r.usage ? String(W(x, 'memory', () => '')(r.usage.memBytes, r.usage.memMetric) || '') : '';
  if (mem) out.push({ key: 'memory', k: t('Memory'), v: mem, tone: r.usage.over ? 'warn' : '', title: r.usage.over ? String(r.usage.over) : '' });
  const bl = x.buildLine || null; // the view's cardBuildLine (the choice + the build the running browser reports)
  if (bl && bl.text) out.push({ key: 'build', k: t('Browser build'), v: String(bl.text), tone: bl.warn ? 'warn' : '' });
  // lane browser-profile-clone (B-9669): where a copy's logins came from — a one-time snapshot, dated in the viewer's locale
  // the exit check: the KEPT exit and its AGE, findable on every screen (the chip's title is a hover — a phone has none)
  if (r.egress && typeof r.egress === 'object') { const e = r.egress, age = e.checkedAt && x.now ? String(ago((Number(x.now) || 0) - Number(e.checkedAt)) || '') : ''; out.push({ key: 'exit', k: t('Proxy exit'), v: t('{ip} · {where} — {how}, checked {age}', { ip: String(e.publicIp || '—'), where: [e.country, e.timezone].filter(Boolean).join(' · ') || '—', how: e.source === 'measured' ? t('measured') : t('typed'), age: age || '—' }) }); }
  if (r.clonedFrom && r.clonedFrom.label) out.push({ key: 'cloned', k: t('Logins'), v: t('copied from {label} on {date}', { label: String(r.clonedFrom.label), date: String(W(x, 'date', (ms) => new Date(ms).toISOString().slice(0, 10))(Number(r.clonedFrom.at) || 0)) }) });
  const tr = r.trace || { n: 0 };
  const lim = Number(tr.limit) || (x.limits && x.limits.bytesPerProfile) || 0;
  const rec = tr.reading || tr.unread ? [actionsWords(tr, t)] : [actionsWords(tr, t), t('{used} of {size}', { used: bytes(Number(tr.used) || 0), size: size(lim) })];   // no size of a list that was not read
  if (Number(tr.fitBytes) > 0) rec.push(t('page-size frames: {size}', { size: bytes(Number(tr.fitBytes) || 0) }));
  if (tr.last) rec.push(t('last {ago}', { ago: ago((Number(x.now) || 0) - Number(tr.last)) }));
  out.push(diskFold(r, x)); // lane browser-disk-sample: next to the records' "0 B of 1 GB"
  out.push({ key: 'records', k: t('Records'), v: rec.join(' · ') });
  const recs = Array.isArray(r.recordings) ? r.recordings : [];
  const rv = [recs.length ? t('{n} recording(s)', { n: recs.length }) + ' · ' + bytes(r.recordingBytes || 0) : t('no recordings')];
  if (r.recording) rv.push(t('recording'));
  if (r.recordingRefused) rv.push(t('refused: {why}', { why: String(r.recordingRefused.error || r.recordingRefused.code || '') }));
  out.push({ key: 'recordings', k: t('Recordings'), v: rv.join(' · '), tone: r.recordingRefused ? 'warn' : '' });
  const disp = String(W(x, 'display', () => '')(r.display) || '');
  if (disp) out.push({ key: 'display', k: t('Display'), v: disp });
  const hl = String(W(x, 'human', () => '')(r.human, t) || '');
  if (hl) out.push({ key: 'human', k: t('Your browsing'), v: hl, tone: r.human && r.human.state === 'driving' ? 'accent' : '' });
  return out;
}

/** Unregistered directories, the largest first (an unmeasured one last), then by name. */
/** 主开发 r18896 (PURE): A FOLDER ON ITS WAY ASIDE while the data drive has not answered (the hub's `going` rows, browser-keeper.js
 *  goingAsideRows) → its row's words: since when, and which of the two cases it is — no answer yet, or the drive's own no, tried again */
export function goingWords(g, { t = (s) => s, clock = String } = {}) {
  const p = { time: clock(Number(g && g.since) || 0), code: String((g && g.code) || '?') };
  return { line: g && g.why === 'refused' ? t('Being removed since {time}. The data drive refused the change ({code}); it is tried again by itself.', p) : t('Being removed since {time}. The data drive has not answered yet; it finishes by itself.', p),
    title: t('Until then its folder stays where it is.') };
}
/** …and those of a panel's rows that went aside since: `{kind, label, from, to}`, by the list of what lies aside. One that stayed after all is said by the
 *  hub's own notice (browser-trace.js staysAfterAll), whichever window is open. `before` = the rows shown, `view` = the answer read now */
export function goingEnded(before, view) {
  const still = new Set((view && Array.isArray(view.going) ? view.going : []).map((g) => g && g.dir)), aside = view && Array.isArray(view.forgotten) ? view.forgotten : [];
  return (Array.isArray(before) ? before : []).filter((g) => g && !still.has(g.dir)).map((g) => {
    const row = aside.find((f) => f && f.dir && f.from === g.dir && Number(f.at) >= Number(g.since));
    return row ? { kind: g.kind, label: g.label, from: g.dir, to: row.dir } : null;
  }).filter(Boolean);
}
export function orphanOrder(list) {
  const n = (o) => (o && Number.isFinite(Number(o.bytes)) && o.bytes !== null ? Number(o.bytes) : -1);
  return (Array.isArray(list) ? list : []).slice().sort((a, b) => n(b) - n(a) || String((a && a.name) || '').localeCompare(String((b && b.name) || '')));
}

// ── lane passkey-ui (design-passkey-store §2.5): THE PASSKEYS TABLE — the owner's publicRows (P1's GET
// /api/browser/passkeys) as the panel draws them. A row is built from NAMED fields only, never a spread: a row that
// carries a key field (or the whole credential id) is REFUSED — never drawn, counted in `refused`. ──
export const PASSKEY_POLICIES = Object.freeze(['yes', 'ask', 'no']);
export const PASSKEY_KEY_FIELDS = Object.freeze(['keySealed', 'key', 'privateKey', 'userHandle', 'credentialId']);
/** The three-way control's words, in order (allow / ask each time / never). */
export function policySegments(policy, x = {}) {
  const t = T(x), on = PASSKEY_POLICIES.includes(policy) ? policy : 'ask';
  const words = { yes: t('Allow'), ask: t('Ask each time'), no: t('Never') };
  return PASSKEY_POLICIES.map((p) => ({ value: p, label: words[p], on: p === on }));
}
/** One table row from one publicRow — null (refused) when it carries a key field. */
export function passkeyRow(k, x = {}) {
  if (!k || typeof k !== 'object' || PASSKEY_KEY_FIELDS.some((f) => Object.prototype.hasOwnProperty.call(k, f))) return null;
  const t = T(x), date = W(x, 'date', (n) => new Date(n).toISOString().slice(0, 10)), ago = W(x, 'ago', date); // no `ago` words ⇒ the date
  const id = String(k.id || '').slice(0, 8);
  if (!/^[A-Za-z0-9_-]{1,8}$/.test(id)) return null;
  const user = String(k.userName || k.displayName || '').slice(0, 64);
  const disp = String(k.displayName || '').slice(0, 64);
  const created = Number(k.createdAt) || 0, used = Number(k.lastUsedAt) || 0;
  const policy = PASSKEY_POLICIES.includes(k.policy) ? k.policy : 'ask';
  return {
    id, site: String(k.rpId || '').slice(0, 253), user, userTitle: disp && disp !== user ? disp : '',
    source: k.source === 'you' ? 'you' : 'agent',
    sourceText: (k.source === 'you' ? t('you') : t('agent')) + (created ? ' · ' + String(date(created) || '') : ''),
    lastUsed: used ? String(ago(used) || '') : t('never'), uses: Math.max(0, Number(k.uses) || 0),
    policy, segments: policySegments(policy, x),
  };
}
/** The whole table: the head row (the switch + the one sentence), the column titles, the rows, the empty state. */
export function passkeyTable(list, x = {}) {
  const t = T(x), keys = Array.isArray(list && list.keys) ? list.keys : [];
  const rows = keys.map((k) => passkeyRow(k, x)).filter(Boolean);
  return {
    switchOn: !!(list && list.agentsOff), switchLabel: t('Agents never sign in with passkeys'),
    // lane passkey-prewrap-fix: a page that replaced the credentials API in the last hour (taken back) is said here, once
    note: (list && Number(list.displaced) > 0 ? t('A page replaced the credentials API (taken back)') + ' · ' : '') + t('Keys live only in this VibeSpace; deleting the profile deletes them'),
    columns: [t('Site'), t('User'), t('Source'), t('Last used'), t('Policy'), ''],
    rows, refused: keys.length - rows.length,
    empty: rows.length ? null : { line: t('No passkeys yet — when an agent asks to register one, its card appears in For you.') }, // lane ui-plain-words browser-profiles-16: the agent's command is the agent's, not the person's
  };
}
/** Delete…'s confirm words — the site and the user named. */
export function passkeyDeleteWords(row, x = {}) {
  const t = T(x);
  return { title: t('Delete the passkey for {site}?', { site: row.site }), message: row.user ? t('The passkey of {user} on {site} is deleted from this VibeSpace — signing in to {site} with it stops working; the site keeps its own record until you remove it there.', { user: row.user, site: row.site }) : t('The passkey on {site} is deleted from this VibeSpace — signing in to {site} with it stops working; the site keeps its own record until you remove it there.', { site: row.site }), confirm: t('Delete') };
}
/** 主开发 r10441 (b) — NOT READ IS NEVER EMPTY: what the «Linked VibeSpaces» section does with ONE read of the links. A read that
 *  answered with a list draws exactly that list, the section shown only when it holds a link (an empty list is said only on a read that
 *  answered empty). A read that did NOT answer (an error, no list) keeps what was shown and says in one line that the links could not
 *  be read — never drawn as an empty list, never the section hidden. `hadRows`: rows of an earlier read stand in the section.
 *  → {read, links, shown, kept}. PURE. */
export function linkedReadOf(r, { hadRows = false } = {}) {
  if (r && !r.error && Array.isArray(r.links)) return { read: true, links: r.links, shown: r.links.length > 0, kept: false };
  return { read: false, links: null, shown: true, kept: !!hadRows };
}
