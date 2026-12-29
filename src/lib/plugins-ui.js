// Plugins dialog (2.140.0, B-2d44) — ⚙ → Plugins…: install / start / guided
// login / status for host-level plugins (first: Tailscale). Modeled on the
// Manage-Agents visual language; the login flow mirrors guided Drive OAuth
// (server captures the auth URL, user opens it, we poll status until Running).
import { railRow } from './rail-row.js'; // lane ui-phone-and-fit M2: THE RAIL ROW
import { createModalShell, freshKey, fetchJson, showToast, showConfirmDialog, showContextMenu, escHtml, copyText, heldWordsOf, pluginsHeldWords } from './utils.js';
import { BACKEND_META } from './agent-meta.js';
import { t } from './i18n.js';
import { UI_ICONS } from './icons.js';   // r3334: the record notice's dismiss (the library's own static SVG)
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { pluginsDoor } from './need-line.js'; // lane ui-needs-a-button pick 5: a service toast's door
import { renderVoiceSheet } from './voice-plugin-card.js'; // the Voice row's 「待处理 N」 sheet: Connect + the proposal cards
import { pluginCategoryOf } from './settings-schema.js';
import { decisionLineOf, paintDecisionLine, liveDecisionLine } from './decision-readout.js'; // lane decision-spend-readout: the judge's money as the row's second line
import { pluginGitCredOf } from '../plugin-cred-state.js'; // hotfix 2.369.368: the ONE reader of /api/integrations/plugin-git's answer shape ({ integration: view })
import { newsLine, newsHead, updateInTheOpen, askLook } from './plugin-news-ui.js'; // row B-44c1: a plugin says that it has a new version
import { openPluginUpdateDialog, capsListHtml, capsRisky, riskWords, updateGoing, onUpdateGoing } from './plugin-update-dialog.js'; // …and what changed, before the decision
import { fleetPluginWords } from './browser-build-model.js'; // lane fleet-plugin-catalog: the cluster's plugin — its row fact + the panel's fleet line
/** what ran before had been ended for a start that then failed, or was not made, and runs again (r16499, r16551) */
const broughtBack = (x) => (x.back ? ' ' + t('Tailscale had been ended for this and was started again as it ran before: connections that were open dropped.') : '');
/** a start of Tailscale that ended at once, or could not be made (r16499): what stands now and the way on, then what its log or this machine said last */
const afterStart = (x) => broughtBack(x) + ' ' + (x.back ? t('Its settings are tried again at its next start: to keep it as it runs now, choose there the networking that ran before.') : t('To try once more, turn it off and then on; another networking in its settings may stay up.')) + (x.said ? ' ' + t('The last line of its log: {said}', { said: x.said }) : '') + (x.why ? ' ' + t('This machine answered: {why}', { why: x.why }) : '');
/** B-1217 (lane bl-machines-b; its round, 主开发 r2175): a relay refusal's words by its CODE on every door — the plugin card, a
 *  forward's publish, the instance's address — in the page's language (never the hub's English); a held list by its code (2.369.417's
 *  held words); another answer's own words otherwise */
export function relayRefusalWords(x) {
  const c = x && x.code;
  return c === 'relay_held_elsewhere' ? t('Another VibeSpace instance in this home runs the relay client — this instance leaves it alone')
    : c === 'relay_run_unproven' ? t("This home’s relay client is not proven this instance’s own: its run record holds no birth — VibeSpace never judges, restarts or signals it. If it still runs, end it on this machine (its card names its pid: «ps -p PID -o args» shows what it is, «kill PID» ends it), or take it over from its card.")   // B-0bd4 U2 (I, r7640 (1)): an unproven run of its own — the way out taught
    : c === 'relay_takeover_moved' ? t('The relay client changed since this page read it — look again')
    : c === 'relay_takeover_stuck' ? t('The other relay client was not seen to end — nothing was started')
    : c === 'relay_owner_unknown' ? t('This home’s relay client is not yet known as this instance’s or another’s — its data folder is still being read; try again in a minute, or take it over from its card')   // r2638
    : c === 'relay_takeover_not_relay' ? t('The process the relay’s pid file names is not this home’s relay client — nothing was ended')   // r2329 (2): its own words
    : c === 'tunnel_not_allowed' ? t('Tailscale still runs (pid {pid}): this machine did not let VibeSpace end it, and nothing else was tried. On this machine, «ps -p {pid} -o args» shows what it is and «sudo kill {pid}» ends it.', { pid: x.pid })   // B-55ac (主开发 r16088): Stop's refusals, never «stopped» while it runs
    : c === 'tunnel_still_running' ? t('Tailscale was asked to end and still runs (pid {pid}); nothing harder was tried. Turn it off again in a minute; if it stays, end it on this machine: «ps -p {pid} -o args» shows what it is.', { pid: x.pid })
    : c === 'tunnel_birth_unknown' ? t('Tailscale still runs (pid {pid}): this machine did not show when it started just then, so nothing was signalled. Turn it off again; if this stays, «ps -p {pid} -o args» on this machine shows what it is.', { pid: x.pid })
    : c === 'tunnel_end_unanswered' ? t('Tailscale still runs (pid {pid}): this machine gave no answer in time when VibeSpace asked, with administrator rights, to end it. Turn it off again; if this stays, «sudo kill {pid}» on this machine ends it.', { pid: x.pid })   // r16446: nobody refused
    : c === 'tunnel_no_device' ? t('This machine gave Tailscale no tunnel device (/dev/net/tun), so the Kernel networking is not in force. Choose Auto or Userspace in its settings.') + broughtBack(x)
    : c === 'tunnel_no_rights' ? t('The Kernel networking is started with administrator rights, and this machine gave VibeSpace none without a typed password, so it is not in force. Choose Auto or Userspace in its settings.') + broughtBack(x)   // r16499: the device is there; sudo is the cause
    : c === 'tunnel_start_ended' ? t('Tailscale was started and ended again within seconds.') + afterStart(x)
    : c === 'tunnel_not_started' ? t('Tailscale could not be started.') + afterStart(x)
    : c === 'tunnel_no_program' ? t('The Tailscale program was not found on this machine when it was to be started, so nothing new was started. If its row shows an Install button, press that first; then turn Tailscale off and on again.')
    : c === 'tunnel_hidden' ? t('Tailscale may still run for this VibeSpace: this machine does not show which process holds its socket, so nothing was ended. On this machine, «sudo ps axww -o pid,args | grep "[p]lugins/tailscale/tailscaled.sock"» lists it: the line of tailscaled that names the socket in this VibeSpace\'s own folder is the one, and «sudo kill» with its number ends it. If that command ran without an error and the list shows none, nothing runs: delete that leftover tailscaled.sock.')
    : c === 'relay_own_address' ? t('The relay client was not started: no sign-in is on, and a file in the relay’s folder that may lead to VibeSpace itself could not be read or removed. Set a password (⚙ → System → “Set password…”), then start it again.')   // r19363
    : c === 'publish_no_sign_in' ? t('Turn on a password or SSO first — mapping would expose this instance with no login')   // r19339
    : c === 'relay_revoked' ? t('This instance’s relay token was revoked — mint a new one in Plugins › Public URLs and send its registration line to the relay admin')
    : programRefusalWords(x) || String((x && (heldWordsOf(x) || x.error)) || '');   // a held plugins.json: worded by its code (2.369.417)
}
/** 主开发 r15540: a downloaded program that was NOT installed, worded by its code (src/plugins/program-land.js REFUSED) — '' for any other answer */
export function programRefusalWords(x) {
  const c = x && x.code, o = { name: String((x && x.program) || ''), version: String((x && x.version) || '') };
  return c === 'program_unproven' ? t('The download of {name} is not the file its maker published, so it was not installed. Nothing on this machine changed. Try again; if it says this again, the network between here and the maker changes files.', o)
    : c === 'program_uncheckable' ? (o.version ? t('The maker’s list names {name} {version}, an older release than this version of VibeSpace accepts, so it was not installed. Nothing on this machine changed. Try again later.', o)
      : t('{name} could not be checked, so it was not installed. Nothing on this machine changed. Try again later.', o))
    : c === 'program_new_scheme' ? t('The maker of {name} now signs it in a way this version of VibeSpace does not know, so it could not be checked and was not installed. Look for a newer VibeSpace, then press Install again.', o)
    : c === 'program_no_build' ? t('{name} has no build for this kind of machine.', o)
    : c === 'program_no_sum' ? t('This server asks for {name} {version}, and no checksum of that archive is known here, so it was not installed. Set its SHA-256 in VIBESPACE_FRP_SHA256 beside VIBESPACE_FRP_VERSION, or take VIBESPACE_FRP_VERSION away.', o)
    : c === 'program_bad_sum' ? t('This server asks for {name} {version}, and what stands in VIBESPACE_FRP_SHA256 is not a SHA-256 (sixty-four letters and digits, 0-9 and a-f), so it was not installed. Set the one of that archive there, or take VIBESPACE_FRP_VERSION away.', o)
    : c === 'program_bad_version' ? t('VIBESPACE_FRP_VERSION is “{version}” on this server, which is not the name of a version, so {name} was not installed. Set one like 0.70.0 there, or take VIBESPACE_FRP_VERSION away.', o)
    : '';
}
/** The plugin guide (docs/plugins.md on the project's home) — the folder layout and the smallest complete example live there. */
const PLUGINS_DOCS_URL = 'https://github.com/ProblemFactory/vibespace/blob/master/docs/plugins.md';
const JSON_HDR = { 'Content-Type': 'application/json' };   // 2.369.359: a JSON body SAYS it is JSON — fetch's default for a string body is text/plain, which express.json() skips, so the route read an EMPTY body and refused «source must be …» (the owner, installing the custom browser plugin)

// lane decision-vendor-hygiene: the LLM plugin row's STOPS (decision-model rowStopOf — no call until the key or the
// model changes): the chip says which, its title says what to do. `s` = the engine's status().stop {why, status, at}.
const DECISION_STOP_WORDS = Object.freeze({
  // row B-1fa0 (r12908): a 401 / 403 is a refused CALL — the judge reads only the status, so the words never say «this key»; they name
  // the two acts that can help (another key, another judging model)
  reconnect: (s) => [t('stopped — call refused'), t('The LLM plugin stopped: the provider refused the call (HTTP {status}). Change the key on its Integrations card, or the judging model in the plugin’s settings.', { status: s.status })],
  plan: () => [t('stopped — plan refused'), t('The LLM plugin stopped: the provider says the plan does not allow this model (HTTP 402). Change the judging model in the plugin’s settings, or the key on its Integrations card.')],
  shape: () => [t('stopped — model refused'), t('The LLM plugin stopped: the model refused the request shape (HTTP 400). Change the judging model in the plugin’s settings, or the key on its Integrations card.')],
});

// lane plugin-settings-p0 (owner 2026-10-13, the VS Code plugin model — docs/design-plugin-settings.zh.md): the
// Plugins sidebar is a plain LIST — one row per plugin: name · one-line description · status chip · on/off switch ·
// [install / uninstall] · ⚙ (opens All Settings at the plugin's section). Every configuration row lives in All
// Settings (src/plugin-settings.js); keys stay in Services › Integrations. A chip that has something waiting (Voice
// proposals, a Tailscale sign-in, a manifest plugin's windows) opens it — an action door, never settings.
// lane relay-token-per-instance (design q-051, the owner's decision 2026-10-20): THE RELAY IDENTITY — the instance logs in
// to the relay with its OWN token (data/relay-token.json, not the vault), bound to its own public names. The row's readout
// says which identity and what the relay answered; its chip opens the doors (mint / rotate / revoke / the shared token).
// The status never carries the token: the registration line holds its sha256 only.
const RELAY_LOGIN_WORDS = Object.freeze({
  unknown_instance: () => t('waiting for the relay admin to register it'),
  bad_token: () => t('the relay holds another token — send the registration line again'),
  revoked: () => t('the relay revoked it — mint a new token'),
  knock_refused: () => t('the relay refused the shared token'),
  legacy_token_retired: () => t('the relay no longer takes the shared token'),
});
/** the relay row's readout line (null = nothing to say) */
function relayFactWords(r) {
  if (!r) return null;
  if (r.kind === 'cluster') return t('Logs in with the cluster\'s relay token as {user}', { user: r.user || '' });
  if (r.kind === 'cluster-unnamed') return t('The cluster\'s relay token is set but this pod has no name (VIBESPACE_INSTANCE_NAME)');
  if (r.kind === 'revoked') return t('Relay token revoked — mint a new one');
  if (r.kind !== 'instance') return null;
  const parts = [t('Own relay token')];   // its id is the sheet's (the row is narrow)
  if (r.dropped) parts.push(t('the relay drops its login — no proxy started'));   // lane frp-token-proof: a login it closes at once is no «knows it»
  // r3b: a LOGIN never earns «knows it» (the incident's misread) — only a NewProxy the relay answered in this run; before one, the
  // logins-only fact in neutral words (the drop verdict waits for a tried publish)
  else if (r.login && r.login.ok && r.run && !r.run.answered) parts.push(r.run.minute > 1 ? t('logged in {n}× in 60 s, nothing published yet — the relay has not answered a proxy', { n: r.run.minute }) : t('logged in, nothing published yet — the relay has not answered a proxy'));
  else if (r.login && r.login.ok) parts.push(t('the relay knows it'));
  else if (r.login && RELAY_LOGIN_WORDS[r.login.code]) parts.push(RELAY_LOGIN_WORDS[r.login.code]());
  if (r.knock === 'locked') parts.push(t('the shared token waits for the vault'));
  return parts.join(' · ');
}
function relayFact(r) {
  const w = relayFactWords(r);
  return w ? Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: w }) : null;
}
/** the relay chip's sheet: the identity, its names, the line(s) for the relay admin, the doors */
function relaySheet(p, api, rerender) {
  const r = p.relay || {};
  const { body, close, raised } = createModalShell({ id: 'relay-identity', key: p && p.id, title: t('Relay identity'), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form' });
  if (raised) return;   // raised: the same subject's form, as it was
  const knockWords = r.retired ? t('no longer sent — it left this instance') : { on: t('sent while the relay\'s grace lasts'), locked: t('waits for the vault (sent once it is unlocked)'), off: t('no longer sent — the relay takes this instance\'s own token alone'), none: t('none') }[r.knock] || '';
  const names = [...(r.prefixes || []).map((x) => x + '…'), ...(r.subdomains || [])].join(' · ');
  const lines = Array.isArray(r.lines) ? r.lines : [];
  body.innerHTML = `<div class="mounts-field-hint">${escHtml(t('This instance logs in to the relay with its own token, bound to its own public names. The token is kept on this instance (not in the vault), so a restart re-publishes without the second password; a stolen token reaches these public names only.'))}</div>
    ${r.kind === 'cluster' || r.kind === 'cluster-unnamed' ? `<div class="mounts-field-hint">${escHtml(relayFactWords(r) || '')}</div>` : `
    <div class="mounts-field-hint">${escHtml(t('Instance'))}: <code>${escHtml(r.instanceId || t('none yet'))}</code>${r.label ? ' · ' + escHtml(r.label) : ''}</div>
    <div class="mounts-field-hint">${escHtml(t('Public names'))}: ${escHtml(names || '—')}</div>
    <div class="mounts-field-hint">${escHtml(t('Shared relay token'))}: ${escHtml(knockWords)}</div>
    ${lines.map((l, i) => `<div class="plugin-auth-url"><code>${escHtml(l)}</code> <button class="mounts-btn" data-copy="${i}">${escHtml(t('Copy'))}</button></div>`).join('')}
    ${lines.length ? `<div class="mounts-field-hint">${escHtml(t('Send this line to the relay admin: it carries a fingerprint (sha256) of the token, never the token.'))}</div>` : ''}
    <div class="plugin-relay-doors"></div>`}`;
  body.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = () => copyText(lines[Number(b.dataset.copy)]).then(() => showToast(t('Copied'))); });
  const doors = body.querySelector('.plugin-relay-doors');
  if (!doors) return;
  const go = (op, done) => api('config', { body: JSON.stringify({ relay: op }) }).then(() => { showToast(done); close(); rerender(); }).catch((e) => showToast(e.message || t('Failed'), { type: 'error' }));
  const door = (label, fn, danger = false) => { const b = document.createElement('button'); b.className = 'mounts-btn' + (danger ? ' mounts-btn-danger' : ''); b.textContent = label; b.onclick = fn; doors.append(b); };
  if (r.kind === 'none' || r.kind === 'revoked') door(r.kind === 'revoked' ? t('Mint a new token') : t('Mint'), () => go('mint', t('Relay token minted — send its line to the relay admin')));
  if (r.kind === 'instance') {
    door(t('Rotate'), () => go('rotate', t('Relay token rotated — send its line to the relay admin')));
    door(t('Revoke…'), async () => {
      const ok = await showConfirmDialog({ title: t('Revoke the relay token?'), message: t('This instance stops using its relay token at once and its public URLs stop until you mint a new one. Send the revoke line to the relay admin so the relay refuses the old token too.'), confirmText: t('Revoke'), danger: true });
      if (ok) go('revoke', t('Relay token revoked'));
    }, true);
    if (!r.retired && (r.knock === 'on' || r.knock === 'locked')) door(t('The relay no longer asks the shared token'), () => go('upgraded', t('The shared relay token is no longer sent')));
    if (!r.retired && r.knock === 'off') door(t('Send the shared token again'), () => go('knock', t('The shared relay token is sent again')));
  }
}
/** the on/off switch (role=switch over a checkbox): the row's one toggle. A switch that cannot be used is NOT drawn (lane
 *  ui-controls-and-bugs, the walk's plugins-integrations-2: a greyed switch beside «用 Fish Audio 连接»): the row's chip says
 *  why and is the door → null. */
function makeSwitch(on, { disabled = false, label, onChange }) {
  if (disabled) return null;
  const l = document.createElement('label');
  l.className = 'plugin-sw';
  const cb = document.createElement('input');
  cb.type = 'checkbox'; cb.setAttribute('role', 'switch'); cb.checked = !!on;
  if (on == null) { cb.indeterminate = true; cb.setAttribute('aria-checked', 'mixed'); }   // r3634: a held row's switch is not «off» — unknown
  cb.setAttribute('aria-label', label);
  cb.onchange = () => onChange(cb.checked, cb);
  l.append(cb, Object.assign(document.createElement('span'), { className: 'plugin-sw-track' }));
  l.title = label;
  return l;
}
/** one list row: icon dot · name + description [+ a readout line] · chip · switch · [install] · ⚙ — `fact` is a READOUT
 *  (a drawn element, not a control: the LLM plugin's money today, lane decision-spend-readout), under the description */
/** r3334 (lane bl-chat-b): the OpenCode serve's RECORD withheld — the card's own sentence by its park (the hub's reason is English) */
/** A program of another generation (主开发 r19496): the one sentence of src/opencode-serve.js, which the hub hands on at each road, here for the card, the offer and the switch */
export const otherVersionWords = (p) => (p && p.otherVersion ? t('This is OpenCode {version}. VibeSpace cannot list, open or fork its stopped conversations yet. New chats and terminals work.', { version: p.otherVersion }) : '');
function serveRecordWords(p) {
  if (!p) return '';
  if (p.parkedKind === 'held') return t('VibeSpace cannot read the record of its OpenCode background service right now, so nothing was started or stopped — a serve from before may still be running. It reads the record again by itself; press again in a few minutes, or read it again from For you.');
  if (p.parkedKind === 'torn' && p.recordNotice && p.recordNotice.undecidable) return t('The record of the OpenCode background service was damaged, and its bytes could not be compared with their kept copy — one from before may still be running. Remove that damaged record from VibeSpace\'s data folder by hand to start fresh.');   // r3675: the true way out
  if (p.parkedKind === 'torn' && p.enabled) return t('The record of the OpenCode background service was damaged, so VibeSpace starts no serve by itself — one from before may still be running. Stop it by hand if it runs; turning the switch off and on again starts a new one.');   // r3675: the switch already shows on
  if (p.parkedKind === 'torn') return t('The record of the OpenCode background service was damaged, so VibeSpace starts no serve by itself — one from before may still be running. Stop it by hand if it runs; turning the switch on starts a new one.');
  if (p.parkedKind === 'torn-start') return t('The new serve ended before it answered. The serve from before the damaged record may still be running: stop it by hand, then turn the switch on again.');
  return '';
}
function pluginRow({ id, label, description, tone, chip, chipTitle, onChip, sw, install, gear, open = null, fact = null, installed = false, idTip = '' }) {
  // lane ui-phone-and-fit M2: THE RAIL ROW (rail-row.js) — dot · the name (+ its description, + a readout) · the controls
  // (the status chip — the plugin's entry when it is a button, so it never folds and is never cut —, the switch, [install], ⚙)
  const c = document.createElement(onChip ? 'button' : 'span');
  c.className = 'plugin-chip' + (tone ? ' plugin-chip-' + tone : ''); c.textContent = chip; c.title = chipTitle ? `${chip} · ${chipTitle}` : chip;
  if (onChip) { c.onclick = onChip; c.dataset.railPrimary = '1'; }
  const dot = Object.assign(document.createElement('span'), { className: 'plugin-dot' + (tone === 'ok' ? ' ok' : tone === 'warn' ? ' warn' : tone === 'err' ? ' err' : '') });
  const row = railRow({ className: 'plugin-row', lead: dot, name: label, nameClass: 'plugin-row-name', desc: description || '', descClass: 'plugin-row-desc', mainClass: 'plugin-row-main', main: [fact], controls: [open, c, sw, install, gear], max: open ? 4 : 3 });   // row B-44c1: «Update…» in the open pushes nothing into the «⋯»: the ⚙ stays on the row (B-db5d)
  row.dataset.plugin = id;
  // B-db5d (the coordinator's law, 04:47Z): an INSTALLED row's name keeps its room — its label alone since the plain-words unit (the
  // id on hover), a label a plugin chooses and may make long — where the name and the controls do not fit on one line, the controls
  // take their own line UNDER it (style.css .plugin-row-installed); the built-in rows keep their look
  if (installed) row.classList.add('plugin-row-installed');
  row.querySelector('.rail-row-main').title = description || '';
  if (idTip) row.querySelector('.plugin-row-name').title = idTip; // lane ui-plain-words: the name shows, the id stays in its tooltip
  return row;
}

// How long we wait for a just-enabled background service to answer before we
// hand the pending user action back anyway (the keeper's own boot budget is
// 20s; a serve that is still coming up reports 'starting', never a spinner
// that never ends).
const SERVICE_START_WAIT_MS = 25000;

/** A built-in plugin row (GET /api/plugins) declares what it provides — 'relay' / 'tunnel' / 'serve' (its
 *  src/plugins/<id>.js `provides`). Every client gate reads that declaration, never a plugin id. */
const provides = (p, cap) => Array.isArray(p?.provides) && p.provides.includes(cap);
/** a running tunnel's DNS line (lane tailscale-plugin-pod-dns): the server's verdict (PURE src/tailscale-dns.js) in words */
const tunnelDnsWords = (d) => d.acceptDns ? t('DNS: Tailscale MagicDNS')
  : d.rewritten ? t('DNS: Tailscale still holds /etc/resolv.conf — turn Tailscale off and on to restore it')
    : d.why === 'cluster' || d.why === 'cluster-resolver' ? t('DNS: the cluster resolver (Tailscale names resolve through the plugin)')
      : t('DNS: this machine\'s resolver (Tailscale names resolve through the plugin)');
/** Is a CONFIGURED plugin providing `cap` on this instance (e.g. 'relay' = public URLs)? The ONE probe the
 *  ports surfaces ask (rv-client F9: it was spelled twice, by id). An unreachable server answers false. */
export async function pluginProvides(cap) {
  return (await pluginState(cap)).ok;
}
/** The same probe with WHY not (lane vault-e2e-password-fix-r2): `{ ok, vaultLocked }` — a provider whose secret the LOCKED
 *  vault keeps closed (frp's sealed relay token) says the vault's sentence, never "not configured". */
export async function pluginState(cap) {
  const ps = (((await fetchJson('/api/plugins')) || {}).plugins || []).filter((p) => provides(p, cap));
  return { ok: ps.some((p) => p.configured), vaultLocked: !ps.some((p) => p.configured) && ps.some((p) => p.vaultLocked) };
}

export function installPluginsUI(App) {
  Object.assign(App.prototype, {
  async openPluginsDialog({ container } = {}) {
    // rail mode: render into the sidebar panel instead of a modal (one source)
    if (!container && !this.isMobile && this.sidebar?._railEl) { this.sidebar._railShow?.('plugins'); return; }   // the rail's one show door: opened on Plugins, never collapsed by a re-click
    // the broadcast listener below ENDS WITH THE MODAL'S CLOSE (2.369.398, the dialog seam's ruling: a listener that left only at
    // the next socket frame lingered in app.ws.globalHandlers until one came) — `offWs` and the redraw timer are declared BEFORE
    // the shell, so a close reads them through these bindings (the set-up dialog's pattern, src/lib/sidebar-mounts.js
    // _showBootstrapDialog: a close can run before the handler registers)
    let offWs = null, redraw = null, offGoing = null, turn = 0;
    // one subject: the one Plugins manager
    const shell = container ? { body: container, close: () => {} } : createModalShell({ id: 'plugins-dialog', title: t('Plugins'), bodyClass: 'mounts-dialog-body', escapeToClose: true, kind: 'form', onClose: () => { clearTimeout(redraw); offWs?.(); offGoing?.(); } });
    if (shell.raised) return;   // raised: the open manager, as it was
    // rail panel: same body class as the modal so one stylesheet serves both
    if (container) container.classList.add('mounts-dialog-body');
    const { body, close } = shell;
    body.innerHTML = `<div class="empty-hint">${escHtml(t('Loading…'))}</div>`;
    // THE ROWS FOLLOW THE BROADCAST (lane hub-sync-holds, rank 13): a plugin's status is a KEPT fact the server refreshes after
    // this panel opens — when the refresh lands, `plugins-updated` arrives and the open panel draws the fresh rows (a row that
    // said «Checking…» says what was found); the listener ends with the panel — the modal's at its close (above); the RAIL has no
    // close to hook (its shell's close is a no-op and the next render replaces the body), so there it ends at the first frame
    // after its body left the page
    offWs = this.ws?.onGlobal?.((msg) => {
      if (!body.isConnected) { offWs?.(); offGoing?.(); return; }
      // row B-44c1: a look for new versions ended (or began), here or on another page: the installed plugins' rows follow
      if (msg && (msg.type === 'plugins-updated' || msg.type === 'plugins-manifests-updated')) follow();
      if (msg && msg.type === 'harness-store-updated') follow();   // …a harness's service that came up, was ended, or answers without its word
    });
    /** draw the rows again, where the person stands: never under an open «⋯» (its presses and its focus belong to the rows that are drawn now: once it is
     *  shut), and with the keyboard's focus back on the same control of the same plugin */
    const inHand = () => !!(document.querySelector('.context-menu') || body.querySelector('button:active, label:active, input:active, a:active'));   // an open menu, a press that is on its way (Space, held down on a switch, is on the input itself)
    // A HAND OVER THE LIST MAY BE ABOUT TO PRESS (r19279): a row that grew by a line between the aim and the press moved its switch away, and the press fell beside it. So
    // the rows are drawn again when the pointer has left the list or rested a moment. A press on the list ends its own aim: what it did shows at once, unless the hand has moved on
    // (the few pixels that a hand drifts as it lets go are no move). Where no rows stand yet, nothing can slide away
    const REST = 1000, DRIFT = 8; let movedAt = -Infinity, up = null;   // up: where the last press was let go
    body.onpointermove = (e) => { if (up && Math.hypot(e.clientX - up.clientX, e.clientY - up.clientY) < DRIFT) return; up = null; movedAt = performance.now(); };
    body.onpointerleave = () => { up = null; movedAt = -Infinity; }; body.onpointerup = (e) => { up = e; movedAt = -Infinity; };
    const held = () => inHand() || (!!drawn && performance.now() - movedAt < REST);
    const follow = () => {
      clearTimeout(redraw);
      redraw = setTimeout(async () => {
        if (!body.isConnected) return;
        if (held()) { follow(); return; }
        const a = document.activeElement, row = a && body.contains(a) ? a.closest('.plugin-row') : null, at = row ? { id: row.dataset.plugin, cls: a.className } : null;
        await render({ pushed: true });
        if (!at || (document.activeElement && document.activeElement !== document.body)) return;
        const again = [...body.querySelectorAll('.plugin-row')].find((x) => x.dataset.plugin === at.id);
        [...(again ? again.querySelectorAll('button, input') : [])].find((x) => x.className === at.cls)?.focus({ preventScroll: true });
      }, 150);
    };
    // B-db5d: while an update runs its «Update…» is OFF and says why, from the press on (no redraw is waited for), and live again when it ended
    const updates = new Map();   // id → the button of the row that is drawn now
    const paintGoing = (id) => { const b = updates.get(id); if (!b) return; if (updateGoing(id)) { b.disabled = true; b.title = t('Updating {id}…', { id: b.dataset.of }); } else { b.disabled = false; b.title = ''; } };
    offGoing = onUpdateGoing((id) => { if (body.isConnected) paintGoing(id); else offGoing?.(); });

    let drawn = null, owed = false;   // what the list on the page was drawn from: {facts, look, head}; a press's own drawing that is not done yet (its switch may stand where nothing is so)
    /** BOTH ANSWERS FIRST, THEN ONE REPLACEMENT: the list never stands empty under a person's hand, and stays where it was scrolled to. `pushed` = the hub said that
     *  something moved: rows whose facts are the same are not drawn again (a look that only began or ended changes the head's words alone) */
    const render = async ({ pushed = false } = {}) => {
      if (!pushed) owed = true;
      const mine = ++turn;   // two pushes close together: the later answer alone is drawn, never the older one over it
      const [r, m] = await Promise.all([fetchJson('/api/plugins'), fetchJson('/api/plugins/manifests')]);
      const teach = (r?.plugins || []).some((p) => p.configured && provides(p, 'dictation')) ? await fetchJson('/api/voice/teach') : null, waiting = Array.isArray(teach?.proposals) ? teach.proposals.length : 0;
      if (mine !== turn || (pushed && drawn && !owed && !(r?.plugins && m?.plugins))) return;   // (a push whose question got no answer: what stands is left)
      if ((pushed || drawn) && held()) { follow(); return; }   // pressed, aimed at or opened while the hub answered (the first drawing replaces nothing)
      if (!r?.plugins) {
        drawn = null; owed = false;
        // dead end otherwise: the panel stays on this line until the user
        // navigates away and back (fetchJson can't throw, so nothing retries)
        body.innerHTML = `<div class="empty-hint">${escHtml(r?.error || t('Could not load plugins — the server did not answer.'))}</div>`;
        const again = document.createElement('button');
        again.className = 'mounts-btn'; again.textContent = t('Retry');
        again.onclick = () => { body.innerHTML = `<div class="empty-hint">${escHtml(t('Loading…'))}</div>`; render(); };
        body.appendChild(again);
        return;
      }
      const { look = null, ...rest } = m || {}, facts = JSON.stringify([r, rest, waiting, [...(this.pluginClient?.errors || [])]], (k, v) => (k === 'news' && v && !v.code ? { ...v, at: 0 } : v));   // (when a row was looked at is said only where the look failed)
      if (pushed && drawn && !owed && drawn.facts === facts) { if (drawn.head && drawn.look !== JSON.stringify(look)) { drawn.look = JSON.stringify(look); drawn.head.replaceChildren(...newsHead(look).children); } return; }
      const parts = []; updates.clear();
      // B-f276 family unit 1: plugins.json HELD (it could not be read) — every row below reads as off because its record is unread
      if (typeof r.torn === 'string' && r.torn) parts.push(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline plugins-torn-hint', textContent: t('VibeSpace could not use its plugins’ settings (the file was damaged), so every plugin started off. The old bytes are kept beside it as {name}.', { name: r.torn }) }));   // round wom600meg (4)
      if (r.unread) parts.push(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline plugins-held-hint', textContent: t('VibeSpace cannot read its plugins’ settings right now, so every plugin shows as off. Nothing is lost: VibeSpace starts none of them and changes wait until the settings read (it tries again every few minutes).') }));
      const list = document.createElement('div'); list.className = 'plugin-list';
      parts.push(list);
      for (const p of r.plugins) {
        // the row follows the plugin's DECLARED capability (src/plugins/<id>.js `provides`), never its id
        const running = !!p.running;
        const isRelay = provides(p, 'relay');
        const isServe = provides(p, 'serve'), isTunnel = provides(p, 'tunnel'), isDictation = provides(p, 'dictation'), isDecision = provides(p, 'decision');
        const api = (pathTail, opts) => fetchJson(`/api/plugins/${p.id}/${pathTail}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, ...opts })
          .then((x) => { if (!x) throw new Error(t('Server unreachable — nothing was changed')); if (x.error) throw new Error(relayRefusalWords(x)); return x; });   // B-1217: the refusal in the page's language (a held plugins.json: worded by its code, the helper's last answer)
        const act = async (fn) => { try { await fn(); } catch (e) { showToast(e.message || t('Failed'), { type: 'error' }); } render(); };
        let chip, tone = '', chipTitle = '', onChip = null, swOn = !!p.enabled, swDisabled = false, onSwitch, install = null, fact = null;
        if (isDecision) {
          const d = p.decision || {};
          const L = decisionLineOf(p);   // ONE PURE line (decision-model decisionTodayLine): the money is drawn, not hidden in a title
          const stopW = p.enabled && d.stop && DECISION_STOP_WORDS[d.stop.why] ? DECISION_STOP_WORDS[d.stop.why](d.stop) : null;   // [chip, title]
          chip = !p.enabled ? t('turned off') : stopW ? stopW[0] : p.configured ? t('on · {provider}', { provider: d.providerLabel || '' }) : t('Add the API key…');
          tone = stopW ? 'warn' : p.enabled && p.configured ? 'ok' : p.enabled ? 'primary' : '';
          chipTitle = (p.enabled && !p.configured && !stopW ? t('On — no API key yet') + ' · ' : '') + L.text + (stopW ? ' · ' + stopW[1] : '');
          // lane ui-needs-a-button (usage-16): on with no key ⇒ the chip opens the key's card (door: 'decision-key')
          if (p.enabled && !p.configured && !stopW) onChip = () => this.openIntegration?.(p.integration || 'llm'); // door: 'decision-key'
          // lane ui-needs-a-button pick 5: a plan / model refusal stopped it ⇒ the chip opens the plugin's settings (the judging model)
          if (p.enabled && stopW && d.stop && (d.stop.why === 'plan' || d.stop.why === 'shape')) onChip = () => this._openPluginSettings(p.id); // door: 'decision-model'
          onSwitch = (on) => act(() => api('enabled', { body: JSON.stringify({ enabled: on }) }));
          fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact' }); fact.dataset.decisionToday = '1';
          liveDecisionLine(fact, (x) => paintDecisionLine(fact, x, 'short'), { first: p });   // patched in place every 60 s while drawn
        } else if (isDictation) {
          // lane dropline-connect-door (a fleet user's report 2026-10-18): with no key and no sign-in the chip is THE DOOR — the
          // verb, like Tailscale's 「Log in…」, never a status sentence nobody guesses opens a sign-in; the sheet it opens is the same
          // lane vault-e2e-password-fix-r2: a sign-in the LOCKED vault keeps closed — the vault's door, never "connect"
          chip = p.vaultLocked ? t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)') : !p.configured ? t('Connect with Fish Audio') : waiting ? t('{n} waiting', { n: waiting }) : p.enabled ? t('on') : t('turned off');
          if (!p.vaultLocked && p.signin === 'unread') chip = t('The voice sign-in cannot be read right now'); else if (!p.vaultLocked && p.signin === 'damaged') chip = t('The voice sign-in could not be read — connect again');   // r3334 unit 2: the voice sign-in's file could not be read — never «Connect with Fish Audio» while it is held
          const unread = !p.vaultLocked && p.signin === 'unread';   // r3932: the sign-in HELD — no Connect look, no Connect hint (VibeSpace reads it again)
          tone = p.vaultLocked || unread ? 'warn' : !p.configured ? 'primary' : waiting ? 'warn' : p.running ? 'ok' : '';
          if (!p.configured && !p.vaultLocked && !unread) chipTitle = t('or paste a Dropline key in Integrations');
          onChip = p.vaultLocked ? () => window.dispatchEvent(new CustomEvent('vs-vault-door')) : () => this._voiceSheet(p, render);
          swDisabled = !p.configured;
          onSwitch = (on) => act(() => api('enabled', { body: JSON.stringify({ enabled: on }) }));
        } else if (isServe) {
          chip = !p.installed ? t('the opencode CLI is not installed')
            : p.otherVersion ? t('no support for OpenCode {version} yet', { version: p.otherVersion })
            : p.parkedKind === 'held' ? t('its record could not be read — nothing was started')   // r3334: the serve's record withheld — its own words
            : p.parkedKind === 'torn' ? t('its record was damaged — a serve from before may still be running')
            : p.parkedKind === 'torn-start' ? t('the new serve did not start — the one from before may still be running')
            : p.parkedKind === 'runaway' ? t('stopped as a runaway')
              : p.parkedKind === 'blocked' ? t('blocked by a serve we could not identify')
                : p.parked ? t('parked after repeated crashes')
                  : running ? t('running on 127.0.0.1:{port}', { port: p.port || '?' }) : p.starting ? t('starting…') : t('turned off');
          tone = running ? 'ok' : p.otherVersion ? 'warn' : p.parked ? 'err' : p.starting ? 'warn' : '';
          chipTitle = p.envForced === true ? t('Forced ON by the environment (VIBESPACE_OPENCODE_SERVE=1) — the switch below is ignored on this instance.')
            : p.envForced === false ? t('Forced OFF by the environment (VIBESPACE_OPENCODE_SERVE=0) — the switch below is ignored on this instance.') : (otherVersionWords(p) || serveRecordWords(p) || p.reason || '');
          // r3334: a serve from before a damaged record may still run — ONE line on the card until the person dismisses it (no new store)
          if (p.recordNotice) {
            fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact plugin-row-notice' });
            const words = Object.assign(document.createElement('span'), { textContent: p.recordNotice.copy ? t('A serve from before the damaged record may still be running — VibeSpace could not stop it. Its damaged bytes are kept beside the record as {copy}. Stop the serve by hand if it runs.', { copy: p.recordNotice.copy }) : t('A serve from before the damaged record may still be running — VibeSpace could not stop it. Stop the serve by hand if it runs.') });
            const x = Object.assign(document.createElement('button'), { type: 'button', className: 'plugin-row-notice-x', title: t('Dismiss') });
            x.setAttribute('aria-label', t('Dismiss')); x.innerHTML = UI_ICONS.close || '';
            x.onclick = () => act(() => api('config', { body: JSON.stringify({ dismiss: 'record-notice' }) }));
            fact.append(words, x);
          }
          else if (running && p.open) fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: p.openStays ? t('This service was started by an older VibeSpace, without a password of its own. It stays as it is: OpenCode {version} is installed now, and VibeSpace cannot start its service yet.', { version: p.openStays }) : p.openBefore ? (p.openAgain ? t('This service was started by an older VibeSpace, without a password of its own. It is started again with one as soon as nobody uses it.') : t('This service was started by an older VibeSpace, without a password of its own. VibeSpace does not start it again by itself. Stop it, or turn the switch off and on.')) : t('This OpenCode does not ask for the password that VibeSpace gave its service. Update OpenCode.') });
          else if (p.otherVersion) fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: otherVersionWords(p) });
          swDisabled = (p.envForced !== null && p.envForced !== undefined) || !p.installed || (!!p.otherVersion && !p.enabled);   // nothing to turn on there; what is on can be turned off
          // ONE switch: the server keeps enabled and desiredUp together (on = start now AND on every boot)
          onSwitch = (on) => act(() => api('enabled', { body: JSON.stringify({ enabled: on }) }));
        } else {
          // relay (frp) / tunnel (Tailscale): on = start now + at boot; off = stop (said first) + not at boot
          const loginNeeded = isTunnel && running && p.backendState !== 'Running' && p.cli !== false;   // no tailscale command ⇒ nothing to log in with (rank 13 r2)
          // a status the server has not read yet since its start (rank 13) is said as that — never «not installed» / «stopped»
          // by default: the row says «Checking…», its switch and Install wait for the answer (the broadcast redraws it)
          chip = p.checking ? (p.statusError ? t('Status unknown — it could not be read') : t('Checking…')) : p.mode === 'system' ? t('managed by the system (outside VibeSpace)')
            : isRelay && p.vaultLocked ? t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)')   // lane vault-e2e-password-fix-r2: the sealed relay token
            : isRelay && p.configured === false ? t('relay not configured on this instance')
            : isRelay && p.heldElsewhere && p.unproven ? t('a relay client this instance cannot prove its own runs in this home — this one leaves it alone, and its public addresses do not change while it runs')   // r13964 (row B-81ac): what is known — never «another VibeSpace»
            : isRelay && p.heldElsewhere ? t('another VibeSpace instance in this home runs the relay — this one leaves it alone')   // B-1217 (lane bl-machines-b)
              : isTunnel && running && p.cli === false ? t('running — its tailscale command is missing, so its sign-in state is unknown')
              : loginNeeded ? t('Log in…') : running ? t('connected') : p.installed ? t('stopped') : t('not installed');
          tone = isTunnel && running && p.cli === false ? 'warn' : running && !loginNeeded ? 'ok' : loginNeeded ? 'warn' : '';
          if (isRelay && p.vaultLocked) { tone = 'warn'; onChip = () => window.dispatchEvent(new CustomEvent('vs-vault-door')); }
          else if (isRelay && p.heldElsewhere && p.configured !== false) tone = 'warn';   // B-1217: another instance's relay — said, not «stopped»
          else if (isRelay && p.configured === false) {
            const miss = (p.missing || []).map((k) => ({ serverAddr: t('relay address'), token: t('relay token') }[k] || k));
            chipTitle = miss.length ? t('Missing: {fields} — set it in the plugin\'s settings (⚙), or set VIBESPACE_FRPS_ADDR/_PORT/_TOKEN.', { fields: miss.join(', ') }) : t('Set VIBESPACE_FRPS_ADDR / _PORT / _TOKEN (the shared relay) to enable public URLs.');
            onChip = () => this._openPluginSettings(p.id);
          } else if (isRelay && p.configured) chipTitle = t('publishes forwarded ports to {host}', { host: p.publicHost || '' });
          if (isRelay && p.relay && !p.vaultLocked && (p.configured || p.relay.kind !== 'none')) { onChip = () => relaySheet(p, api, render); fact = relayFact(p.relay); }   // lane relay-token-per-instance
          if (isRelay && p.heldElsewhere && p.held && p.held.pid) {   // B-1217 its round (主开发 r2175 (1)): WHAT holds it, and the person's own road out (offered only where this instance's own start can run)
            const f = document.createElement('div'); f.className = 'plugin-row-fact';
            f.append(document.createTextNode(p.held.since ? t('held by the relay client pid {pid}, running since {since}', { pid: p.held.pid, since: when(p.held.since, { words: true }) }) : t('held by the relay client pid {pid}', { pid: p.held.pid })), ' ');
            const canRun = p.installed && p.configured !== false && !p.vaultLocked;
            const take = document.createElement('button'); take.className = 'mounts-btn'; take.textContent = t('Take it over');
            take.onclick = (ev) => { ev.stopPropagation(); act(async () => {
              const ok = await showConfirmDialog({ title: t('Take the relay over?'), message: p.unproven ? (p.held.since   // r13964 (row B-81ac): an unproven run — what the press does, never who started it
                ? t('This ends the relay client {pid} — running since {since} — and starts this instance\'s own. VibeSpace cannot tell who started that client: it looks like this instance\'s own, but its run record holds no start. If another VibeSpace in this home relied on it, that one\'s public addresses stop until it starts its own; this instance\'s come back by themselves once its own client runs.', { pid: p.held.pid, since: when(p.held.since, { words: true }) })
                : t('This ends the relay client {pid} and starts this instance\'s own. VibeSpace cannot tell who started that client: it looks like this instance\'s own, but its run record holds no start. If another VibeSpace in this home relied on it, that one\'s public addresses stop until it starts its own; this instance\'s come back by themselves once its own client runs.', { pid: p.held.pid }))
                : p.held.since ? t('This ends the relay client {pid} — running since {since} — that another VibeSpace in this home started. If that VibeSpace is still running, its public addresses stop until it starts its own again.', { pid: p.held.pid, since: when(p.held.since, { words: true }) }) : t('This ends the relay client {pid} that another VibeSpace in this home started. If that VibeSpace is still running, its public addresses stop until it starts its own again.', { pid: p.held.pid }), confirmText: t('Take it over'), danger: true });
              if (!ok) return;
              const r = await api('takeover', { body: JSON.stringify({ pid: p.held.pid, start: p.held.start }) });
              if (r && r.startError) showToast(t('The other relay client was ended, but this instance’s own did not start: {why}', { why: relayRefusalWords(r.startError) }), { type: 'error' });
              else showToast(t('This instance runs the relay now'));
            }); };
            if (canRun && p.held.start != null) f.append(take);   // its read: a take-over proves the process by its start — none read, none offered
            else if (canRun) f.append(document.createTextNode(t('This process’s start time could not be read, so it cannot be told from a later process with the same number — end process {pid} yourself, or stop the VibeSpace that runs it, then start the relay here.', { pid: p.held.pid })));
            if (fact) { const both = document.createElement('div'); both.append(fact, f); fact = both; } else fact = f;
          }
          if (loginNeeded) onChip = () => this._tailscaleLogin(p, api, render);
          if (p.self?.ips?.length) chipTitle = `${t('Tailnet address')}: ${p.self.ips[0]}`;
          if (p.statusError) chipTitle = t('Its status could not be read again just now — this is the last answer. Open the panel again to retry.');
          if (isTunnel && running && p.dns) fact = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: tunnelDnsWords(p.dns) });
          // rank 13 round 2: a refresh that did not answer is SAID on the row (not only a hover title)
          if (p.statusError) {
            const stale = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: t('Not read again just now ({why}) — this is the last answer; it is read again when you open the panel.', { why: p.statusError.why || '' }) });
            if (fact) { const both = document.createElement('div'); both.append(fact, stale); fact = both; } else fact = stale;
          }
          if (isTunnel && p.notEnded) {   // B-55ac: a Stop that did not end it (a press, or a settings change that restarts it) — said on the row while that program runs
            tone = 'warn';
            const on = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: p.notEnded.anew   // r16997: a changed setting's own refusal, and one is started again once that program has ended: what happens by itself, and no press
              ? t('The networking settings were changed, and Tailscale (pid {pid}) did not end for that: it runs on as before. There is nothing to press: once it has ended, VibeSpace starts it again, once, with the settings as they are then. If it stays, end it on this machine: «ps -p {pid} -o args» shows what it is, «sudo kill {pid}» asks it to end. To have it off, turn it off here.', { pid: p.notEnded.pid })
              : relayRefusalWords(p.notEnded) }); on.dataset.notEnded = p.notEnded.code;
            if (p.notEnded.off) {   // r16499: a person's Off was refused and still stands; one press takes it back (the switch reads on, so its only press is another Off)
              const keep = document.createElement('button'); keep.className = 'mounts-btn'; keep.textContent = t('Keep it on');
              keep.onclick = (ev) => { ev.stopPropagation(); act(async () => { await api('enabled', { body: JSON.stringify({ enabled: true }) }); await api('start'); }); };
              on.append(' ', t('As long as this Off stands, a changed networking setting tries to end Tailscale once more, and then leaves it off.'), ' ', keep);
            }
            if (fact) { const both = document.createElement('div'); both.append(fact, on); fact = both; } else fact = on;
          }
          if (isTunnel && p.startOnly && !p.notEnded) {   // r16499: said from its start on, not only once a Stop fails
            const so = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: t('This Tailscale runs with administrator rights, and this machine lets VibeSpace start it and do nothing more to it: VibeSpace cannot end it, and may not be able to log it in. «sudo kill {pid}» on this machine ends it.', { pid: p.startOnly.pid }) }); so.dataset.startOnly = String(p.startOnly.pid);
            if (fact) { const both = document.createElement('div'); both.append(fact, so); fact = both; } else fact = so;
          }
          if (isTunnel && p.notInForce) {   // B-55ac (r16446): a start or a changed setting this machine lacks something for — true of one that runs on as it was, and of one that is off
            if (!tone) tone = 'warn';
            const un = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: relayRefusalWords(p.notInForce) }); un.dataset.notInForce = p.notInForce.code;
            if (fact) { const both = document.createElement('div'); both.append(fact, un); fact = both; } else fact = un;
          }
          // 主开发 r15540: the last install was refused (a press, or the hub's own start with nobody at the page): why, on the row, while it is not installed
          if (p.installRefused && !p.installed && programRefusalWords(p.installRefused)) {
            if (!tone) tone = 'warn';
            const no = Object.assign(document.createElement('div'), { className: 'plugin-row-fact', textContent: programRefusalWords(p.installRefused) }); no.dataset.installRefused = p.installRefused.code;
            if (fact) { const both = document.createElement('div'); both.append(fact, no); fact = both; } else fact = no;
          }
          // the switch waits for a FIRST answer only while one may still come (no statusError); a running daemon can always be
          // stopped, even when whether it is installed is not known
          swOn = !!p.enabled || running; swDisabled = (!!p.checking && !p.statusError) || p.mode === 'system' || (!p.installed && !running && !p.statusError) || (isRelay && p.configured === false); // round 3: «Status unknown» frees the switch (installed is not known) — a start that finds nothing says so
          onSwitch = async (on, cb) => {
            if (!on) {
              // verify-r6 D1: an OPTIONS OBJECT (two positional strings rendered a blank "Confirm / OK" dialog)
              const ok = await showConfirmDialog({
                title: t('Stop {name}?', { name: t(p.label) }),
                message: isRelay ? t('Public URLs from this instance will stop working until you start it again.') : t('Tailnet connections from this instance will drop. The login persists — starting again reconnects without re-auth.'),
                confirmText: t('Stop'),
                danger: true,
              });
              if (!ok) { cb.checked = true; return; }
              return act(async () => { await api('enabled', { body: JSON.stringify({ enabled: false }) }); if (running || isTunnel) await api('stop'); });   // Tailscale's Stop also where the row does not say «running» yet: a start on its way is ended behind it (r16446)
            }
            return act(async () => { await api('enabled', { body: JSON.stringify({ enabled: true }) }); if (!running || isTunnel) await api('start'); });   // Tailscale's Start also where the row says «running»: it takes a refused Off back (r16499)
          };
          if (!p.checking && !p.installed && p.mode !== 'system' && !(isRelay && p.configured === false)) {
            install = document.createElement('button'); install.className = 'mounts-btn plugin-install'; install.textContent = t('Install');
            install.onclick = () => act(async () => { showToast(t('Downloading {name}…', { name: t(p.label) })); await api('install'); showToast(t('Installed')); });
          }
        }
        // a built-in's label is a declared word (lane ui-language)
        list.appendChild(pluginRow({ id: p.id, label: t(p.label), description: t(p.description), tone, chip, chipTitle, onChip,
          sw: makeSwitch(swOn, { disabled: swDisabled, label: t('Turn {name} on or off', { name: t(p.label) }), onChange: (on, cb) => onSwitch(on, cb) }),
          install, fact, gear: this._pluginGear(p.id, t(p.label)) }));
      }
      const installed = renderManifestPlugins(m); parts.push(installed.sec); drawn = { facts, look: JSON.stringify(look), head: installed.look };
      const at = []; for (let x = body; x; x = x.parentElement) if (x.scrollTop) at.push([x, x.scrollTop]);
      body.replaceChildren(...parts); owed = false;
      for (const [x, top] of at) x.scrollTop = top;
    };
    // ── MANIFEST PLUGINS (Plugin Ph2 2.369.24; Ph4 2.369.30 consent / install / update / uninstall) ──
    /** `trusted` = what the consent dialog resolved to: the hash of the surface it showed (else true) */
    const enablePlugin = async (p, { trusted = false } = {}) => {
      const rr = await fetchJson(`/api/plugins/manifests/${encodeURIComponent(p.id)}/enabled`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ enabled: true, trusted: !!trusted, ...(typeof trusted === 'string' ? { capabilitiesHash: trusted } : {}) }) });
      if (rr?.consentRequired && (!trusted || rr.moved)) { const okc = await this._pluginConsentDialog(p, rr.capabilities, { hash: rr.capabilitiesHash }); if (okc) return enablePlugin(p, { trusted: okc }); render(); return; }
      if (rr?.error) { showToast(heldWordsOf(rr) || (rr.code === 'write_failed' ? t('The plugin list could not be saved on the server — nothing changed. Try again in a minute.') : rr.error), { type: 'error' }); render(); return; }   // r3634: the switch drawn again as it is (a refused press changes nothing); B-574d: a write that failed, by name
      showToast(trusted ? t('Plugin enabled (trusted)') : t('Plugin enabled'));
      this.pluginClient?.refresh?.();
      render();
    };
    /** the section of the installed plugins from the hub's answer → {sec, look: its head's words about new versions | null} */
    const renderManifestPlugins = (r) => {
      const list = r?.plugins || [], look = list.some((p) => p.install) ? newsHead(r?.look) : null;
      const sec = document.createElement('div');
      sec.className = 'plugin-manifests';
      const head = document.createElement('div');
      head.className = 'plugin-head plugin-manifests-head';
      // lane ui-plain-words usage-18 / plugins-integrations-3: what to do, in words; the folder layout is the guide's (one link)
      head.innerHTML = `<b>${escHtml(t('Installed plugins'))}</b> <span class="plugin-cfg-hint">${escHtml(t('Put a plugin’s folder in the plugins folder, or press Install plugin…'))} <a href="${PLUGINS_DOCS_URL}" target="_blank" rel="noopener">${escHtml(t('How plugins work'))}</a></span>`;
      const installBtn = document.createElement('button');
      installBtn.className = 'mounts-btn'; installBtn.textContent = t('Install plugin…');
      installBtn.onclick = () => this._pluginInstallDialog(() => { this.pluginClient?.refresh?.(); render(); });
      const reload = document.createElement('button');
      reload.className = 'mounts-btn'; reload.textContent = t('Rescan');
      reload.onclick = async () => { const rr = await fetchJson('/api/plugins/manifests/reload', { method: 'POST' }); if (rr?.error) showToast(heldWordsOf(rr) || rr.error, { type: 'error' }); this.pluginClient?.refresh?.(); render(); };
      head.append(installBtn, reload);
      sec.appendChild(head);
      if (look) sec.appendChild(look);   // row B-44c1
      // lane engine-distribution: the CLUSTER's plugin (fleet.json browserEngine) whose install failed — said here, by name; lane
      // fleet-plugin-catalog: + a pin that is not a commit sha, a new kernel waiting for the next browser start
      const fleetLine = r?.fleet ? fleetPluginWords(null, r.fleet, t).line : null;
      if (fleetLine) {
        const fw = document.createElement('div');
        fw.className = `plugin-detail ${r.fleet.outcome === 'failed' || r.fleet.outcome === 'other-id' || (r.fleet.outcome === 'unpinned' && r.fleet.trusted !== true) || r.fleet.kernel?.state === 'failed' || r.fleet.kernel?.state === 'untrusted' ? 'plugin-cfg-warn plugin-fleet-failed' : 'plugin-cfg-hint plugin-fleet-kernel'}`; // r3: another id warns; a tag the owner enabled is a hint
        fw.textContent = fleetLine;
        sec.appendChild(fw);
      }
      // B-f276 (主开发 r3305): plugin-registry.json HELD — said above the rows in the family's ONE table's words (r3310; the hub's until
      // its row is in); the switches stay live (a press is answered by the hub, refused by name)
      if (r?.held) sec.appendChild(Object.assign(document.createElement('div'), { className: 'empty-hint empty-hint-inline plugins-held-hint', textContent: heldWordsOf(r) || String(r.held) }));
      if (!list.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-hint'; empty.textContent = t('No plugins installed. Press Install plugin… — it takes a folder, a git URL, a .vsp file or a GitHub release.');
        sec.appendChild(empty);
      }
      const rows = document.createElement('div'); rows.className = 'plugin-list';
      sec.appendChild(rows);
      for (const p of list) {
        const clientErr = this.pluginClient?.errors?.get?.(p.id) || null;
        const chip = !p.valid ? t('invalid') : p.held ? t('unknown') : !p.enabled ? t('disabled') : p.server ? ({ running: t('running'), starting: t('starting…'), crashed: t('crashed — restarting'), parked: t('parked after repeated crashes') }[p.state] || p.state || '') : t('enabled');
        const tone = !p.valid ? 'err' : p.enabled ? (p.state === 'running' || !p.server ? 'ok' : 'warn') : '';
        const why = [...(p.errors || []), p.lastError, p.notice, clientErr ? t('Client module error: {error}', { error: clientErr }) : ''].filter(Boolean).join(' · ');
        // the chip opens what the plugin offers (its windows, what it may do) — actions, never settings; Update… / Uninstall… are rows of
        // the row's own «⋯» menu (B-db5d), never of this one
        const onChip = (ev) => {
          const rect = ev.currentTarget.getBoundingClientRect();
          showContextMenu(rect.left, rect.bottom + 2, [
            ...(p.contributes?.windows || []).map((w) => ({ label: t('Open {name}', { name: w.title }), disabled: !p.enabled, action: () => { this.pluginClient?.open?.(p.id, w.id); close(); } })),
            { label: t('Show capabilities…'), action: () => this._pluginConsentDialog(p, null, { readOnly: true }) },
          ]);
          ev.stopPropagation();
        };
        const sw = makeSwitch(p.enabled, { disabled: !p.valid, label: t('Turn {name} on or off', { name: p.label || p.id }), onChange: async (on, cb) => {
          if (on) {
            if (p.consentRequired) { const okc = await this._pluginConsentDialog(p); if (!okc) { cb.checked = false; return; } return enablePlugin(p, { trusted: okc }); }
            return enablePlugin(p);
          }
          const rr = await fetchJson(`/api/plugins/manifests/${encodeURIComponent(p.id)}/enabled`, { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ enabled: false }) });
          if (rr?.error) { showToast(heldWordsOf(rr) || (rr.code === 'write_failed' ? t('The plugin list could not be saved on the server — nothing changed. Try again in a minute.') : rr.error), { type: 'error' }); if (p.held) { cb.checked = false; cb.indeterminate = true; } else cb.checked = true; return; }   // r3634: put back as it was; B-574d: a write that failed, by name
          showToast(t('Plugin disabled'));
          this.pluginClient?.refresh?.();
          render();
        } });
        const uninstall = document.createElement('button');
        uninstall.className = 'mounts-btn plugin-install plugin-uninstall'; uninstall.textContent = t('Uninstall…');
        uninstall.onclick = async () => {
          const okd = await showConfirmDialog({ title: t('Uninstall plugin'), message: t('Uninstall "{name}"? Its folder and data move to data/plugins-trash (nothing is deleted).', { name: p.label || p.id }), confirmText: t('Uninstall'), danger: true });
          if (!okd) return;
          const rr = await fetchJson(`/api/plugins/manifests/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
          if (rr?.error) { showToast(heldWordsOf(rr) || rr.error, { type: 'error' }); return; }
          showToast(t('Uninstalled {id} (moved to trash)', { id: p.id }));
          this.pluginClient?.refresh?.(); render();
        };
        // UPDATE… AND UNINSTALL… ARE ROWS OF THE ROW'S «⋯» MENU, AT EVERY WIDTH (B-db5d — the owner, 2026-11-18, on this row at a
        // narrow width, its name broken over three lines beside chip · switch · Update… · Uninstall… · «⋯»: «更新 卸载应该收进...里»).
        // The cluster carries data-rail-fold="always" (rail-row.js → the PURE row-fold-model `always`): it never stands inline and
        // never counts, so the ⚙ stays in its own place as on every other plugin row (the coordinator's choice, named to the owner).
        // What stays of lane plugin-update-button (2026-11-02: Update lived only in the status chip's menu and the owner saw none):
        // an action is never ONLY in the status chip's menu, and the «⋯» rows carry their own words. A recorded source that can
        // update (git / path / github-release) ⇒ «Update…» first; an uploaded file or a hand-placed folder ⇒ NO Update row (never an
        // off one) — the row's fact line says how instead; then «Uninstall…» with its confirm. Each row presses its button.
        const actions = document.createElement('div'); actions.className = 'plugin-row-actions'; actions.dataset.railFold = 'always';
        let inOpen = null;
        if (p.install && p.install.source !== 'zip' && !(p.news && p.news.state === 'cluster')) {   // (the cluster's plugin follows its pin: nothing to press)
          const upd = document.createElement('button');
          upd.className = 'mounts-btn plugin-install plugin-update'; upd.textContent = t('Update…');
          upd.dataset.railLabel = t('Update…');   // its «⋯» row keeps its words while the title says why it is off (rail-row labelOf reads data-rail-label first)
          upd.dataset.of = p.label || p.id; updates.set(p.id, upd); paintGoing(p.id);
          upd.onclick = () => this.openPluginUpdate(p.id);   // row B-44c1: what changed first, then the decision
          if (updateInTheOpen(p)) { upd.classList.add('mounts-btn-primary'); inOpen = upd; } else actions.appendChild(upd);   // row B-44c1: in the open while something is new, else in the «⋯» where the owner wants it (B-db5d)
        }
        actions.appendChild(uninstall);
        // lane engine-distribution (D2): the cluster installed AND trusted it (only the id it names, only at the sha it pins)
        let fact = null;
        const fleetFact = fleetPluginWords(p, r?.fleet || null, t, (ms) => when(ms)).fact; // lane fleet-plugin-catalog: «Updated by the cluster · <old> → <new> · <when>»; r2: «waiting for your consent — its kernel is not fetched»
        if (fleetFact) { fact = document.createElement('div'); fact.className = p.trustedBy === 'fleet' ? 'plugin-row-fact plugin-fleet-trusted' : 'plugin-row-fact plugin-fleet-consent'; fact.textContent = fleetFact; }
        else if (newsLine(p, r?.look)) { const n = newsLine(p, r?.look); fact = document.createElement('div'); fact.className = `plugin-row-fact plugin-news-line${n.tone ? ` is-${n.tone}` : ''}`; fact.textContent = n.text; if (n.title) fact.title = n.title; }
        else if (!p.install || p.install.source === 'zip') { fact = document.createElement('div'); fact.className = 'plugin-row-fact plugin-update-how'; fact.textContent = p.install ? t('Installed from an uploaded file — upload the new .vsp through Install plugin…') : t('Placed by hand — reinstall it through Install plugin… to make it updatable'); }
        const from = p.install && p.install.source === 'git' ? [p.install.ref ? `@${p.install.ref}` : '', p.install.sha ? p.install.sha.slice(0, 12) : ''].filter(Boolean).join(' ') : '';
        rows.appendChild(pluginRow({ id: p.id, label: p.label || p.id, idTip: p.label && p.label !== p.id ? p.id : '', description: p.description || '', tone, chip, chipTitle: [p.version, from, why].filter(Boolean).join(' · '), onChip, // lane ui-plain-words plugins-integrations-4: the name on the face, its id on hover
          open: inOpen, sw, install: actions, gear: this._pluginGear(p.id, p.label || p.id), fact, installed: true }));
      }
      return { sec, look };
    };
    await render();
    askLook('open');   // row B-44c1: the list opened; the hub looks when its last look is over an hour old, and the rows follow by its push
  },
  /** row B-44c1: «Update…» of a plugin, from its row and from its For-you item: what changed, then the decision */
  openPluginUpdate(id) { return openPluginUpdateDialog(this, id); },

  /** the row's ⚙: All Settings at the plugin's section (tree node selected; the phone shows that section alone).
   *  A plugin with no configuration has NO ⚙ (lane ui-controls-and-bugs, the walk's plugins-integrations-5 / usage-18: a
   *  greyed ⚙ on three rows) — an empty, unseen place keeps the row's columns where the others have theirs. */
  _pluginGear(id, label) {
    const cat = pluginCategoryOf(id);
    if (!cat) { const none = document.createElement('span'); none.className = 'mounts-btn plugin-gear plugin-gear-none'; none.textContent = '⚙'; none.setAttribute('aria-hidden', 'true'); return none; }
    const b = document.createElement('button');
    b.className = 'mounts-btn plugin-gear'; b.textContent = '⚙';
    b.title = t('Open settings');
    b.setAttribute('aria-label', b.title);
    b.onclick = () => this._openPluginSettings(id);
    return b;
  },
  /** lane foryou-plugin-notices: A PLUGIN'S DOOR — a For-you reminder's body click (the item's `open`, the plugin's
   *  declaration): the plugin's own sheet on the declared panel with the prefill chosen, else its settings row. The sheet
   *  follows the plugin's DECLARED capability (a dictation plugin's sheet holds the teach panel), never its id. */
  async openPluginDoor({ plugin, panel = null, prefill = null } = {}) {
    const p = (((await fetchJson('/api/plugins')) || {}).plugins || []).find((x) => x.id === plugin);
    if (!p) { showToast(t('That plugin is not on this instance any more'), { type: 'error' }); return false; }
    if (panel === 'teach' && provides(p, 'dictation')) { this._voiceSheet(p, () => { }, { focus: prefill }); return true; }
    if (pluginCategoryOf(p.id)) this._openPluginSettings(p.id); else this.openPluginsDialog(); // no settings rows ⇒ the Plugins list, never a click that does nothing
    return true;
  },
  _openPluginSettings(id) {
    const category = pluginCategoryOf(id);
    if (category) this._settingsUI?.open({ category });
  },
  /** the Voice row's chip: Connect with Fish Audio + the proposal cards (an action surface, not settings); `pasteKey` (lane
   *  dropline-connect-door) = the other door — the integration card the plugin row NAMES (`p.integration`), focused */
  _voiceSheet(p, rerender, { focus = null } = {}) {
    const { body, close, raised } = createModalShell({ id: 'voice-sheet', key: p && p.id, title: t(p.label), bodyClass: 'mounts-dialog-body', escapeToClose: true, opener: 'person', kind: 'form' });
    if (raised) return;   // raised: the same subject's form, as it was // (the person's: re-opened by its own Connect flow once the sign-in tab answers — in front, lane dialog-yield r2)
    const pasteKey = p.integration ? () => { close(); this.openIntegration?.(p.integration); } : null;
    // `focus` (lane foryou-plugin-notices: a For-you reminder's door) = the proposal to land on + its words chosen — the first draw only
    renderVoiceSheet(body, () => { close(); rerender(); this._voiceSheet(p, rerender); }, { pasteKey, focus, app: this });
  },
  /** the Tailscale row's 「Log in…」 chip: the guided sign-in (the server captures the auth URL; we poll until Running) */
  async _tailscaleLogin(p, api, rerender) {
    const res = await api('login').catch((e) => { showToast(e.message, { type: 'error' }); return null; });
    if (!res) return;
    if (res.done) { showToast(t('Already connected')); rerender(); return; }
    if (res.pending) { showToast(t('Waiting for the sign-in page…')); return; }
    if (!res.authUrl) return;
    const { body, close, raised } = createModalShell({ id: 'tailscale-login', key: freshKey('login'), title: t('Log in…'), escapeToClose: true, kind: 'form' });
    if (raised) return null;   // raised: the same subject's form, as it was
    body.innerHTML = `<div class="mounts-field-hint">${escHtml(t('Open this link, approve the device, then come back — the status updates by itself:'))}</div>
      <div class="plugin-auth-url"><a href="${escHtml(res.authUrl)}" target="_blank" rel="noopener">${escHtml(res.authUrl)}</a>
      <button class="mounts-btn plugin-copy">${escHtml(t('Copy'))}</button></div>`;
    body.querySelector('.plugin-copy').onclick = () => copyText(res.authUrl).then(() => showToast(t('Copied')));
    const timer = setInterval(async () => {
      if (!body.isConnected) { clearInterval(timer); return; }
      const st = await fetchJson(`/api/plugins/${p.id}/status`);
      if (st?.backendState === 'Running') { clearInterval(timer); close(); showToast(t('Connected to the tailnet')); rerender(); }
    }, 3000);
  },

  /** Consent dialog (Plugin Ph4): the plugin's declared capabilities in plain
   *  words — the SAME items the server computes (capabilitySummary) — with
   *  "Enable (trusted)". Resolves the hash of what it showed (else true) when the owner accepts. readOnly = the
   *  "Show capabilities…" view. `summary` may come from a 409 payload; else fetched. */
  async _pluginConsentDialog(p, summary = null, { readOnly = false, hash = null } = {}) {
    let items = Array.isArray(summary) ? summary : null;
    let trust = null;
    if (!items) {
      const r = await fetchJson(`/api/plugins/manifests/${encodeURIComponent(p.id)}/capabilities`);
      if (r?.error) { showToast(r.error, { type: 'error' }); return false; }
      items = r.summary || []; trust = r.trust || null; hash = r.capabilitiesHash || null;
    }
    return new Promise((resolve) => {
      let decided = false;
      const { body, close } = createModalShell({ id: 'plugin-consent-dialog', title: readOnly ? t('Capabilities of {name}', { name: p.label || p.id }) : t('Enable "{name}" (trusted)?', { name: p.label || p.id }), minWidth: '460px', escapeToClose: true, onClose: () => { if (!decided) resolve(false); }, kind: 'decision' }); // decision: a consent — enable this plugin's code or not; nothing to fill
      const risky = capsRisky(items);
      // the explanation is THIS dialog's body text (.dialog-intro), never the Usage window's 10 px dim note — the owner read it as
      // disabled text a band below the title (lane plugin-consent-layout); the list keeps its own rhythm (.plugin-caps-list)
      body.innerHTML = `
        <div class="dialog-intro">${escHtml(readOnly ? t('This plugin declares:') : t('This plugin asks for more than the sandbox gives. Enable it only if you trust its author:'))}</div>
        ${capsListHtml(items)}
        ${risky && !readOnly ? `<div class="plugin-cfg-warn">${escHtml(riskWords())}</div>` : ''}
        ${trust?.trusted ? `<div class="plugin-cfg-hint">${escHtml(t('Trusted since {when}', { when: when(trust.trustedAt, { words: true }) }))}</div>` : ''}
        <div class="dialog-actions plugin-consent-actions"></div>`;
      const actions = body.querySelector('.plugin-consent-actions');
      const cancel = document.createElement('button');
      cancel.className = 'mounts-btn'; cancel.textContent = readOnly ? t('Close') : t('Cancel');
      cancel.onclick = () => { decided = true; close(); resolve(false); };
      actions.appendChild(cancel);
      if (!readOnly) {
        const okb = document.createElement('button');
        okb.className = 'mounts-btn mounts-btn-primary plugin-consent-accept'; okb.textContent = t('Enable (trusted)');
        okb.onclick = () => { decided = true; close(); resolve(hash || true); };
        actions.appendChild(okb);
      }
    });
  },

  /** Install dialog (Plugin Ph4): path / git / .vsp upload / GitHub release →
   *  POST /api/plugins/install. Errors reach the user verbatim (inline + toast). */
  _pluginInstallDialog(onDone) {
    let offCred = null;   // B-3b8e: the credential follows the store's broadcast while the dialog is open — ended at its close
    // one subject: one plugin being installed
    const { body, close, raised } = createModalShell({ id: 'plugin-install-dialog', title: t('Install plugin'), minWidth: '460px', escapeToClose: true, kind: 'form', onClose: () => { if (offCred) offCred(); offCred = null; } });
    if (raised) return null;   // raised: the same subject's form, as it was
    const SOURCES = [
      { value: 'path', label: t('Local folder path'), placeholder: t('The plugin’s folder on this computer') }, // lane ui-plain-words plugins-integrations-8: translated
      { value: 'git', label: t('Git repository URL'), placeholder: 'https://github.com/owner/plugin.git#main' },
      { value: 'github-release', label: t('GitHub release (owner/repo[@tag])'), placeholder: 'owner/repo@v1.2.0' },
      { value: 'zip', label: t('Upload .vsp package'), placeholder: '' },
    ];
    body.innerHTML = `
      <label class="plugin-install-row"><span>${escHtml(t('Source'))}</span><select class="plugin-install-source">${SOURCES.map((s) => `<option value="${s.value}">${escHtml(s.label)}</option>`).join('')}</select></label>
      <label class="plugin-install-row plugin-install-value-row"><span>${escHtml(t('Location'))}</span><input type="text" class="plugin-install-value" spellcheck="false"></label>
      <label class="plugin-install-row plugin-install-file-row hidden"><span>${escHtml(t('File'))}</span><input type="file" class="plugin-install-file" accept=".vsp,.zip"></label>
      <label class="plugin-install-row plugin-install-ref-row hidden"><span>${escHtml(t('Ref'))}</span><input type="text" class="plugin-install-ref" spellcheck="false" placeholder="${escHtml(t('a tag, a branch or a full commit sha (empty = the default branch)'))}"></label>
      <div class="plugin-install-row plugin-install-cred-row dialog-field-row hidden"><span>${escHtml(t('Credential'))}</span><div class="dialog-field-line"><select class="plugin-install-cred"><option value="">${escHtml(t('None (a public repository)'))}</option><option value="plugin-git" disabled>${escHtml(t('Plugin Git credential'))}</option></select><button type="button" class="mounts-btn plugin-install-cred-open">${escHtml(t('Set up…'))}</button></div></div>
      <div class="plugin-cfg-hint plugin-install-cred-hint hidden">${escHtml(t('A private repository is read with the Plugin Git credential kept in Integrations (sealed by the vault) — a token is never typed here.'))}</div>
      <div class="plugin-cfg-hint">${escHtml(t('The plugin is checked before it is installed; one that asks for more than the sandbox allows waits for you to review it before it turns on.'))}</div>
      <div class="plugin-detail plugin-cfg-warn plugin-install-error hidden"></div>
      <div class="dialog-actions"><button class="mounts-btn plugin-install-cancel">${escHtml(t('Cancel'))}</button><button class="mounts-btn mounts-btn-primary plugin-install-go">${escHtml(t('Install'))}</button></div>`;
    const srcSel = body.querySelector('.plugin-install-source'), val = body.querySelector('.plugin-install-value'), fileRow = body.querySelector('.plugin-install-file-row'), valRow = body.querySelector('.plugin-install-value-row'), fileIn = body.querySelector('.plugin-install-file'), errEl = body.querySelector('.plugin-install-error'), go = body.querySelector('.plugin-install-go');
    // lane engine-distribution: a git source names its ref and picks the credential (the integration row — never typed here)
    const refRow = body.querySelector('.plugin-install-ref-row'), refIn = body.querySelector('.plugin-install-ref'), credRow = body.querySelector('.plugin-install-cred-row'), credSel = body.querySelector('.plugin-install-cred'), credHint = body.querySelector('.plugin-install-cred-hint');
    body.querySelector('.plugin-install-cred-open').onclick = () => { this.openIntegration?.('plugin-git'); };
    // hotfix 2.369.368: the route answers `{ integration: view }` — read the VIEW through the ONE pure reader (the
    // dialog had read `c.values` off the envelope and so never saw a saved credential: «not set» on every instance)
    const drawCred = (c) => {
      const opt = credSel.querySelector('option[value="plugin-git"]');
      if (!opt) return;
      const st = pluginGitCredOf(c);
      // B-3b8e follow-up: a READ that failed or was refused is no «not set» — said, and the option and the pick stay as they were
      // r3: the option starts DISABLED (the markup) until a read says ready — a first read that fails keeps it so; a failed REFETCH
      // keeps the option and the pick exactly as they were (a focus during a hub restart never greys out a ready one)
      if (st.state === 'unread') { opt.textContent = t('Plugin Git credential (could not be read — try again)'); return; }
      opt.textContent = st.ready ? t('Plugin Git credential — {host} ({kind})', { host: st.host, kind: st.kind === 'token' ? t('token') : t('deploy key') })
        : st.state === 'locked' ? t('Plugin Git credential (the vault is locked — unlock it at the top of the page)')
        : st.state === 'undecryptable' ? t('Plugin Git credential (saved, but it cannot be decrypted — enter it again in Integrations)')
        : st.state === 'store-unreadable' ? t('Plugin Git credential (the integrations store cannot be read — open Integrations)')
        : t('Plugin Git credential (not set — Set up…)');   // B-3b8e: each state its own words, «not set» only when nothing is saved
      opt.disabled = !st.ready;
      // r1: a credential gone unready (the vault locked) is never left picked — Install would post it; the follow-up: the pick
      // the person made COMES BACK once it is ready again (an unlock) — unless the person picked something else meanwhile
      if (!st.ready && credSel.value === 'plugin-git') { credSel.value = ''; credUnpicked = true; }
      else if (st.ready && credUnpicked) { credSel.value = 'plugin-git'; credUnpicked = false; }
    };
    // B-3b8e: read when the git source is picked, then LIVE — the store's `integrations-updated` carries `{ integration: view }`
    // (the route's own shape), so a credential saved in Integrations beside the open dialog is seen at once (it was read ONCE
    // per open); a focus of the picker reads again (a vault unlocked meanwhile)
    let credRead = false, credSeq = 0;   // r1: a broadcast bumps credSeq — a fetch answer older than it is never drawn over it
    let credUnpicked = false;   // the follow-up: the pick a lock took away (restored at the unlock; a pick of the person's own ends it)
    // r2: ANY act of the person in the dialog ends the claim (a source, a URL, a ref, a pick) — the restore is for a dialog left as
    // it was; re-picking «None», already shown, fires no change, and a URL typed meanwhile may name another host
    const endUnpick = () => { credUnpicked = false; };
    body.addEventListener('input', endUnpick); body.addEventListener('change', endUnpick);
    const refetchCred = () => { const at = credSeq; return fetchJson('/api/integrations/plugin-git').catch(() => null).then((c) => { if (body.isConnected && at === credSeq) drawCred(c); }); };
    const readCred = async () => {
      if (credRead) return; credRead = true;
      offCred = this.ws?.onGlobal?.((msg) => {
        if (!body.isConnected) { if (offCred) offCred(); offCred = null; return; }
        if (msg && msg.type === 'integrations-updated' && msg.id === 'plugin-git') { credSeq++; drawCred(msg); }
      }) || null;
      credSel.addEventListener('focus', refetchCred);
      await refetchCred();
    };
    const sync = () => { const s = SOURCES.find((x) => x.value === srcSel.value); val.placeholder = s?.placeholder || ''; fileRow.classList.toggle('hidden', srcSel.value !== 'zip'); valRow.classList.toggle('hidden', srcSel.value === 'zip'); const git = srcSel.value === 'git'; refRow.classList.toggle('hidden', !git); credRow.classList.toggle('hidden', !git); credHint.classList.toggle('hidden', !git); if (git) readCred(); };
    srcSel.onchange = sync; sync();
    body.querySelector('.plugin-install-cancel').onclick = () => close();
    const fail = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); showToast(msg, { type: 'error' }); go.disabled = false; go.textContent = t('Install'); };
    go.onclick = async () => {
      errEl.classList.add('hidden'); go.disabled = true; go.textContent = t('Installing…');
      try {
        let res;
        if (srcSel.value === 'zip') {
          const f = fileIn.files?.[0];
          if (!f) return fail(t('Choose a .vsp file first'));
          const fd = new FormData(); fd.append('source', 'zip'); fd.append('value', f.name); fd.append('file', f, f.name);
          const r = await fetch('/api/plugins/install', { method: 'POST', body: fd });
          res = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
        } else {
          const v = val.value.trim();
          if (!v) return fail(t('Enter a location first'));
          const git = srcSel.value === 'git';
          res = await fetchJson('/api/plugins/install', { method: 'POST', headers: JSON_HDR, body: JSON.stringify({ source: srcSel.value, value: v, ...(git && refIn.value.trim() ? { ref: refIn.value.trim() } : {}), ...(git && credSel.value ? { credential: credSel.value } : {}) }) });
        }
        if (!res || res.error) return fail(heldWordsOf(res) || (res?.error ? `${res.error}${res.code ? ` [${res.code}]` : ''}` : t('Install failed')));   // r3634: a hold in the page's own words
        showToast(t('Installed {id} {version}', { id: res.plugin?.id || '', version: res.plugin?.version || '' }) + (res.replaced ? ' · ' + t('previous copy moved to trash') : ''));
        // A replacement that is not the same package drops the old consent —
        // say so, or the plugin silently comes back disabled (2.369.43).
        if (res.disabled) showToast(t('This is a different package under the same id — it was left disabled. Review what it asks for and enable it again.'), { type: 'warn' });
        for (const w of res.warnings || []) showToast(w, { type: 'warn' });
        close(); onDone?.();
      } catch (e) { fail(e.message); }
    };
    setTimeout(() => val.focus(), 0);
  },

  // ── HARNESS BACKGROUND SERVICES (2026-09-07, owner decision) ──────────────
  // A harness whose STORE needs a background daemon (opencode → the built-in
  // 'opencode-serve' plugin) ships it OFF. The first time the user actually
  // USES that harness we offer it ONCE — the "asked" flag is INSTANCE state
  // (data/plugins.json, broadcast), never per-browser, so a second tab and a
  // second device never re-ask.

  /** Fresh state of a harness's control plugin (cheap: no probes on this id).
   *  Falls back to the broadcast-cached copy when the server is unreachable —
   *  a network blip must not pop a dialog claiming the service is off. */
  async _harnessServiceState(backend) {
    const meta = BACKEND_META[backend];
    if (!meta?.servicePlugin) return null;
    const r = await fetchJson(`/api/plugins/${encodeURIComponent(meta.servicePlugin)}/status`);
    if (!r || r.error) return meta.service || null;
    meta.service = { ...(meta.service || {}), ...r, id: meta.servicePlugin };
    return meta.service;
  },

  /** Offer the harness's background service if it is off and we have not
   *  asked yet. Resolves TRUE when the service is (or has just become)
   *  available. `needsService` = the pending action cannot work without it,
   *  so a refusal must SAY so; `retry` runs after a successful enable. */
  async maybeOfferHarnessService(backend, { needsService = false, retry = null } = {}) {
    const meta = BACKEND_META[backend];
    if (!meta?.servicePlugin) return true;
    // ONE offer at a time: a layout restore can open five OpenCode history
    // windows in the same tick, and five stacked dialogs (each writing the
    // "asked" flag) is the same bug as asking twice.
    const inFlight = (this._svcOffers ||= new Map()).get(meta.servicePlugin);
    // a joiner still gets ITS pending action back when the shared offer wins
    if (inFlight) return inFlight.then((okv) => { if (okv) { try { retry?.(); } catch {} } return okv; });
    const p = this._offerHarnessService(backend, { needsService, retry }).finally(() => this._svcOffers.delete(meta.servicePlugin));
    this._svcOffers.set(meta.servicePlugin, p);
    return p;
  },

  async _offerHarnessService(backend, { needsService = false, retry = null } = {}) {
    const meta = BACKEND_META[backend];
    const st = await this._harnessServiceState(backend);
    if (!st) return false;
    if (st.running) return true;
    // B-f276 family unit 1: plugins.json HELD — whether we already asked is unread: the offer is never made again (a «Not now» is
    // never re-asked); an action that needs the service hears why
    if (st.unread) { if (needsService) showToast(pluginsHeldWords(), { type: 'error' }); return false; }
    // Nothing to offer: the harness CLI itself is missing, or ops forced the
    // service off with VIBESPACE_OPENCODE_SERVE=0 — both are honest dead ends,
    // and a failed user action must still hear WHY (no silent failure).
    if (st.otherVersion) return false;   // …nor is one offered that could not run: the act that needs it is refused by the hub in that sentence, where the person looks (the history's window, the fork), and it is said once
    if (!st.installed || st.envForced === false || st.enabled || st.prompted) {
      if (needsService && !st.enabled) showToast(st.reason || t('The background service for {name} is off.', { name: meta.label || backend }), { type: 'error', action: pluginsDoor(this, { label: t('Turn on…') }) || undefined });
      return !!st.enabled;
    }
    const accepted = await this._harnessServiceDialog(meta, st);
    // WE ASKED — record it either way. "Not now" must never be re-asked, and an
    // accepted offer that the user later turns off is exactly the case where
    // the sidebar's "history is hidden" row has to appear (it gates on the
    // same flag). The ⚙ → Plugins panel and that row stay the way back.
    // the content-type is load-bearing: express.json() only parses a JSON body
    // when it is declared, and a body-less POST would fall back to a default
    const r = await fetchJson(`/api/plugins/${encodeURIComponent(meta.servicePlugin)}/prompted`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompted: true }) });
    if (r && !r.error) meta.service = { ...(meta.service || {}), prompted: true };
    if (!accepted) return false;
    return this.enableHarnessService(backend, { retry });
  },

  /** Enable + start the service, then wait (bounded) for it to answer and run
   *  the pending action. Every failure reaches the user. */
  async enableHarnessService(backend, { retry = null } = {}) {
    const meta = BACKEND_META[backend];
    if (!meta?.servicePlugin) return false;
    { const st = await this._harnessServiceState(backend); if (st?.otherVersion) { showToast(otherVersionWords(st), { type: 'error' }); return false; } }   // the list's own «Enable…» stands there before anybody asked the program: nothing is turned on for nothing
    const post = (tail, body) => fetchJson(`/api/plugins/${encodeURIComponent(meta.servicePlugin)}/${tail}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
      .then((x) => { if (!x) throw new Error(t('Server unreachable — nothing was changed')); if (x.error) throw new Error(heldWordsOf(x) || x.error); return x; });
    try {
      await post('enabled', { enabled: true });
      await post('start');
    } catch (e) { showToast(e.message || t('Failed'), { type: 'error' }); return false; }
    showToast(t('Starting the {name} background service…', { name: meta.label || backend }));
    const until = Date.now() + SERVICE_START_WAIT_MS;
    let st = null;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 700));
      st = await this._harnessServiceState(backend);
      if (st?.running || (st && !st.starting && st.reason)) break;
    }
    try { this.sidebar?._render?.(); } catch {}
    if (st?.running) { showToast(t('{name} background service is running', { name: meta.label || backend })); retry?.(); return true; }
    // Not a spinner forever: say what the state actually is and leave the
    // panel as the place to look.
    showToast(otherVersionWords(st) || st?.reason || t('The {name} background service has not answered yet.', { name: meta.label || backend }), { type: 'warn', action: pluginsDoor(this, { label: t('Plugins…') }) || undefined });
    return false;
  },

  /** The ONE first-use dialog (never a native confirm). Resolves true on
   *  "Enable & start", false on "Not now" / Esc / backdrop. */
  _harnessServiceDialog(meta, st) {
    return new Promise((resolve) => {
      let decided = false;
      const { body, close } = createModalShell({ // decision: a consent — install the harness service or not; nothing to fill
        id: 'harness-service-dialog', minWidth: '460px', escapeToClose: true,
        title: t('Turn on the {name} background service?', { name: meta.label || meta.id }),
        onClose: () => { if (!decided) resolve(false); }, kind: 'decision',
      });
      body.innerHTML = `
        <div class="dialog-intro">${escHtml(t('{name} keeps its conversations in its own database rather than in files, so VibeSpace cannot read a STOPPED conversation without asking {name} itself.', { name: meta.label || meta.id }))}</div>
        <ul class="plugin-caps-list">
          <li class="plugin-cap">${escHtml(t('Lists, opens, resumes and forks (branches) stopped {name} conversations in the sidebar', { name: meta.label || meta.id }))}</li>
          <li class="plugin-cap">${escHtml(t('Runs a service only this computer can reach, with the {name} you installed — nothing is downloaded and nothing is opened to the network', { name: meta.label || meta.id }))}</li>
          <li class="plugin-cap">${escHtml(t('Stops as soon as you disable it in ⚙ → Plugins, and VibeSpace stops it by itself if it starts burning CPU or memory'))}</li>
        </ul>
        <div class="plugin-cfg-hint">${escHtml(t('Running sessions do not need it. You will only be asked once — ⚙ → Plugins can turn it on later.'))}</div>
        <div class="dialog-actions plugin-consent-actions"></div>`;
      const actions = body.querySelector('.plugin-consent-actions');
      const later = document.createElement('button');
      later.className = 'mounts-btn'; later.textContent = t('Not now');
      later.onclick = () => { decided = true; close(); resolve(false); };
      const go = document.createElement('button');
      go.className = 'mounts-btn mounts-btn-primary plugin-consent-accept'; go.textContent = t('Enable & start');
      go.onclick = () => { decided = true; close(); resolve(true); };
      actions.append(later, go);
      setTimeout(() => go.focus(), 0);
    });
  },
  });
}
