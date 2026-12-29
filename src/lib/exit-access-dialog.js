// "WHO CAN USE <machine>?" (lane-pairing ⑥, B-7007). Before this lane a paired machine's exit was ONE toggle that
// opened it to every conversation for both things an exit does. The dialog edits the machine's TWO lists (PURE
// src/exit-reach.js), each Nobody / the agents you pick (ALL AGENTS the picker's first row — lane everyone-principal: it
// IS the `everyone` mode, never a second spelling; the rows picked beside it are kept for when All is taken away):
//   · Borrow its network — `vibespace-exit use / url` (the command runs here, only its traffic leaves there)
//   · Run commands on it — `vibespace-exit run` (a shell command ON the machine, as the user, up to 30 s),
//     with "Ask me each time" (every command waits for the user's Allow in For you, 60 s, then refused)
//   · Hub automation (lane hub-act-ask, design q-042 D4) — what VibeSpace itself, its background jobs and agents' OTHER tools
//     do on the machine without a person's click: Never / Ask me each time / Always allow (PURE src/hub-act-policy.js);
//     not set ⇒ the instance's default (a cluster instance asks, a local one does not), said under the radios
// "Only these" is THE principal picker (src/lib/principal-picker.js — conversations and Task Groups; a Task Group
// means every conversation in it, now or later) plus every row of the CURRENT list the live roster does not
// cover (a stopped conversation "not running now", a deleted Task Group). The dialog draws from a FRESH
// GET /api/hosts/:id/exit-access — never the row's broadcast copy (mirror-193) — and saves ONE PATCH with the
// `base` it read: a list changed meanwhile ⇒ 409, the sentence, the dialog re-drawn from the list as it is.
// Every peer-controlled string (a conversation name, a group title) is textContent only.
// «除了» (lane grants-unify): with a Task Group or All agents picked, the picker's folded exception row leaves members
// out of that list (the grant model's `except` — they are refused `excepted` by name); the lists live in the ONE grants
// store, the view arrives in the model's spelling (`{kind:'conversation', key}` / `{kind:'group', id}`), drawn and
// saved through the picker model's `rowToPick` / the live-session resolution below.
import { t } from './i18n.js';
import { createModalShell, showToast, hostsHeldWords, pressSays, grantHalfWords, halfStands, heardAnswer } from './utils.js';
import { principalPicker, rosterFromApp } from './principal-picker.js';
import { goneGroupWords } from './task-delete-words.js'; // row B-96a4: an archived or a deleted group in a grant
import { agoText } from './user-todos-row.js';
import { accessOfView, summaryOf, grantedOf, spawnFailureText } from '../exit-reach.js';
import { rowToPick, exceptRemoved, seenAgain } from './principal-picker-model.js';
import { nowLine, whoNow, rowsAtRest, madeAnew, oneSave, onePress } from './save-over.js';   // B-574d: a Save of which a half stands
import { AGENT_UPDATE_PRESS_WORDS } from '../foryou-actions.js';
import { openExitRunsDialog, runWho } from './exit-runs-dialog.js'; // lane-exit-run-output E4: the machine's command list · B-36d1: whose run
import { teamPlaces } from './team-places.js';   // row B-5418: who has it through a team, under the list
import { andThroughTeam } from './team-words.js';   // …and in the row's one line

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
// TWO answers: Nobody / Agents you pick (the radio's value stays `only`; ALL AGENTS is the picker's first row and maps
// to the stored `everyone` mode — lane everyone-principal)
const MODE_WORDS = { nobody: () => t('Nobody'), only: () => t('Agents you pick') };
const EVERYONE_KEY = 'everyone:*';
// lane hub-act-ask: the third list's three answers (stored `nobody | ask | everyone`)
const HUB_WORDS = { nobody: () => t('Never'), ask: () => t('Ask me each time'), everyone: () => t('Always allow') };
/** Why the radios show what they show when the machine never set its list (the GET's `hub`: source, instance kind). */
function hubDefaultText(info) {
  if (!info || info.stored) return '';
  if (info.source === 'setting') return t('Not set — the default in Settings applies (Integration → Hub automation on paired and SSH machines).');
  if (info.source === 'instance') return info.instanceKind === 'cluster' ? t('Not set — this cluster instance asks by default.') : t('Not set — this local instance allows by default.');
  return '';
}

/** The words of one grant's summary (row, toast): nobody · everyone · {n} picked (+ " (ask me)" for run). */
function grantWords(g, { ask = false } = {}) {
  const base = g.mode === 'everyone' ? t('All agents') : g.mode === 'only' ? t('{n} picked', { n: g.n }) : g.mode === 'unknown' ? t('unreadable') : t('nobody');
  return (g.team ? andThroughTeam(g.n ? base : '') : base) + (g.x ? t(', {n} left out', { n: g.x }) : '') + (ask && g.mode !== 'nobody' ? t(' (ask me)') : '');
}
/** The machine row's line: `Exit: network — everyone · commands — 2 picked (ask me)`. `exit` = the row's served view
 *  (GET /api/hosts — its lists from the grants store). */
export function exitSummaryText(exit) {
  const s = summaryOf(accessOfView(exit));
  // B-36d1 (主开发 r5861 (6)): the background jobs' uses, with the window they are counted over said on the row
  const jobs = exit && exit.jobUses && Number(exit.jobUses.n) > 0 ? t(' · {n} by background jobs since VibeSpace started', { n: Number(exit.jobUses.n) }) : '';
  return t('Exit: network — {a} · commands — {b}', { a: grantWords(s.use), b: grantWords(s.run, { ask: s.run.ask }) }) + jobs;
}
/** B-cb72: either grant is open to someone (not nobody, not unreadable) — the row door's accent, read through the SAME reader
 *  as the row's words (exitSummaryText), so an unreadable list never wears the accent beside «unreadable». */
export function exitGranted(exit) { return grantedOf(exit); }   // PURE src/exit-reach.js (test-exit-reach holds it)
/** `Last run: ping -c1 … — 运维管理, 3 min ago, exit 0` (the whole command rides the title). */
export function lastRunText(lr) {
  if (!lr) return t('No command has run here yet');
  const cmd = String(lr.cmd || '');
  const head = cmd.length > 40 ? cmd.slice(0, 39) + '…' : cmd;
  // lane-exit-run-output E2: a child that never started says why on the row too (it read "exit 1")
  if (lr.outcome === 'spawn_failed') return t('Last run: {cmd} — {who}, {when}, could not start — {why}', { cmd: head, who: runWho(lr.by), when: lr.at ? agoText(lr.at, t) : '', why: spawnFailureText(lr.spawnError, { interpreter: lr.interpreter || 'sh' }) });
  // lane device-upgrade-stuck: refused before it was sent (a Windows agent without run-shell) — never "exit ?"
  if (lr.outcome === 'agent_outdated') return t('Last run: {cmd} — {who}, {when}, not run — agent {v} cannot run commands on Windows; rerun the install command (Pairing command)', { cmd: head, who: runWho(lr.by), when: lr.at ? agoText(lr.at, t) : '', v: lr.agentVersion || '?' });
  // B-f169 follow-up 2: allowed, then refused — the agent said cmd.exe after the Allow and the words differ there; nothing ran: never «exit ?»
  if (lr.outcome === 'quoting') return t('Last run: {cmd} — {who}, {when}, not run — allowed, then refused: this machine runs commands with cmd.exe; write the command as one line', { cmd: head, who: runWho(lr.by), when: lr.at ? agoText(lr.at, t) : '' });
  const code = lr.timedOut ? t('timed out') : (lr.code == null ? (lr.outcome === 'offline' ? t('offline') : '?') : lr.code);
  return t('Last run: {cmd} — {who}, {when}, exit {code}', { cmd: head, who: runWho(lr.by), when: lr.at ? agoText(lr.at, t) : '', code });
}
/** lane device-upgrade-stuck — the machine row's line while its agent's update has failed (`agentUpgrade` on the /api/hosts
 *  row, src/server/device-upgrade-watch.js), until the device reports the version; '' otherwise. */
export function agentUpgradeText(h) {
  const u = h && h.agentUpgrade;
  return [upgradeLineOf(u), unitCureText(u && u.cure), ...((h && h.hubHeld) || []).map(hubHeldText), h && h.opencodeOpen ? t('The OpenCode service that VibeSpace’s agent runs there gets a password of its own when that agent is updated.') : ''].filter(Boolean).join(' · ');
}
/** row B-0577: what a machine's Hub automation list holds back there now, a word each (`hubHeld` on the /api/hosts row, src/server/hub-act-ask.js heldThere). 'agent-old' has its press beside it
 *  (agentUpdateNow) */
export const hubHeldText = (k) => (k === 'agent' ? t('VibeSpace’s agent is not at work there: this machine’s Hub automation holds back installing and starting it. A chat you start there does it.') : k === 'agent-old' ? t('VibeSpace’s agent there stays at an older version: this machine’s Hub automation holds its update back.') : k === 'usage' ? t('Token usage there is not recorded: this machine’s Hub automation holds back reading it.') : k === 'move' ? t('Stays on SSH: this machine’s Hub automation holds back the move to a link of its own.') : '');
/** …THE PRESS BESIDE 'agent-old': ONE try now of that agent's update, by the door that «Try once more» takes (src/server/exit-routes.js agent-update). → the button with its answer beside it, a refusal in
 *  that door's own sentence; null where nothing of the kind waits. The row is drawn again when the machine says its new version, and at any other news of the machines: within a minute it still says
 *  what the press was answered */
const pressSaid = new Map();   // machine → { at, text, on: its update is under way }
export function agentUpdateNow(h, { cls = 'btn-cancel agent-update-door' } = {}) {
  if (!h || !(h.hubHeld || []).includes('agent-old')) return null;
  const box = document.createElement('span'), b = document.createElement('button'), said = document.createElement('span');
  box.className = 'agent-update-now'; b.type = 'button'; b.className = cls; b.textContent = t('Update it now'); said.setAttribute('role', 'status');
  const heard = () => { const was = pressSaid.get(h.id); return was && Date.now() - was.at < 60e3 ? was : null; };
  said.textContent = heard()?.text || '';
  pressSays(b, () => (heard()?.on ? heard().text : null), { line: said });   // its update is under way: the button stays live and says that (kb §17)
  b.onclick = async (e) => {
    e.preventDefault(); e.stopPropagation(); b.disabled = true; said.textContent = '';
    const r = await fetch(`/api/hosts/${encodeURIComponent(h.id)}/agent-update`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((x) => x.json()).catch(() => null);
    const on = !!(r && r.ok), now = { at: Date.now(), on, text: on ? t('Its update is on the way.') : t(AGENT_UPDATE_PRESS_WORDS[(r && r.code) || 'failed'] || AGENT_UPDATE_PRESS_WORDS.failed) };
    pressSaid.set(h.id, now); said.textContent = now.text; b.disabled = false;
  };
  box.append(b, ' ', said);
  return box;
}
/** B-43ba road (i) (主开发 r10402 (C) R7, R8; r10421 (5)): the machine's ONE short sentence for the hub's read of its agent's unit before
 *  an update (`agentUpgrade.cure`, src/server/device-upgrade-watch.js): the update that WAITS and why — or what the hub did, for a
 *  week (the lasting record is the machine's activity list: the audit's lines by `system:unit-cure`). A conversation is said to end
 *  only where the manager's reading was read inside the agent's unit («may» where its control group was not read). '' otherwise. */
const WEEK_MS = 7 * 24 * 3600 * 1000;
export function unitCureText(c, now = Date.now()) {
  if (!c) return '';
  if (!c.held) return c.did && c.did.at && now - c.did.at < WEEK_MS ? t('The hub fixed this machine\'s agent setting ({when}).', { when: agoText(c.did.at, t) }) : '';
  const hd = c.held, to = hd.to || '?';
  // r10606 R1: WHATEVER THE HUB CHANGED ON THE MACHINE IS SAID ON ITS ROW
  if (hd.wrote === 'yes') return t('Agent update to {to} waits: the hub wrote the fixed setting there; its service manager did not confirm it.', { to });
  if (hd.wrote === 'sent') return t('Agent update to {to} waits: the hub sent the fix there and its answer did not come back, so the fixed setting may be written.', { to });
  // r10955 S1, r10969 C2: a Restart other than always — the setting read is said, never a consequence that does not hold for every value
  if (hd.why === 'restart') return t('Agent update to {to} waits: its service reads {setting}, not Restart=always; the hub changed nothing there.', { to, setting: hd.words || 'Restart=?' });
  if (hd.read && hd.read !== 'process') return hd.inside === null ? t('Agent update to {to} waits: its setting may end its conversations when it updates (KillMode={read}).', { to, read: hd.read }) : t('Agent update to {to} waits: its setting ends its conversations when it updates (KillMode={read}).', { to, read: hd.read });
  const UNREAD = { silent: t('its service manager did not answer'), door: t('its command door did not answer'), 'commands-off': t('its own allow list leaves commands off') };
  return t('Agent update to {to} waits: its setting could not be read ({why}).', { to, why: UNREAD[hd.why] || t('its answer could not be read') });
}
/** …and its STEPS, one press away in the row's existing Details fold: why, the measured hand lines (copyable as written, served by
 *  the server with the row, ONLY for a hold they cure: r10606 R2), what then brings the update and the restart that makes it now
 *  (r10606 R4), then the install command — which fixes the setting BEFORE it stops the agent (a terminal conversation over a dial link
 *  lives in the agent's own process and ends at any agent exit), and REWRITES a file that is not the installer's. A refusal names its
 *  door (r10606 R3: commands off — the install command, which allows them); no step begins with «Or» with nothing before it. */
export function unitCureSteps(h) {
  const c = h && h.agentUpgrade && h.agentUpgrade.cure, hd = c && c.held;
  if (!hd) return '';
  const TAILS = {
    text: t('Its file is not one a VibeSpace installer wrote, so the hub did not change it.'),
    elsewhere: t('Its service manager reads it from another file, so the hub did not change it.'),
    link: t('Its file is a link, so the hub did not change it.'),
    'no-file': t('Its file is not where the installer writes it, so the hub did not change it.'),
    quote: t('Its folder holds a quote or a line end, so the hub did not change it.'),
    changed: t('Its file changed while the hub was fixing it, so nothing was written.'),
    write: t('The fixed setting could not be written.'),
    readback: t('After the fix its service manager still reads KillMode={read}.', { read: hd.read || '?' }),
    'not-loaded': t('Its service manager has loaded no file for it, so the hub did not change it.'),
    restart: t('Its service reads {setting}, not Restart=always, so the hub did not change it; the setting may come from a drop-in of its person\'s own, where running the install command again changes nothing.', { setting: hd.words || 'Restart=?' }),   // r10955 S1, r10969 C2: the setting read; a drop-in of the person's own is said
    'commands-off': t('Its own allow list leaves commands off, so the hub could not read its setting.'),
  };
  const hand = Array.isArray(hd.hand) && hd.hand.length ? [t('To fix it by hand, run these lines on that machine (they never restart the agent):'), ...hd.hand.map(String)] : [];
  const restart = hand.length && hd.restart ? [t('The update then goes at the agent\'s next connection. To make one now, restart the agent (once the show prints KillMode=process, a restart keeps its chat conversations; its terminal windows over a dial link end with it):'), String(hd.restart)] : [];
  const or = hand.length > 0;
  const install = hd.why === 'commands-off'
    ? [t('Run the install command again on that machine: it brings this version and fixes the setting before it stops the agent, and the update then waits no more.'), t('For the hub to read and fix the setting by itself at later updates, tick «commands» in that machine\'s Pairing command (Remote → its name → Pairing command) before you copy it.')]
    : hd.rewrites
      ? (or ? t('Or run the install command again on that machine: it fixes the setting before it stops the agent, and it REPLACES this file with the installer\'s own text.') : t('Run the install command again on that machine: it fixes the setting before it stops the agent, and it REPLACES this file with the installer\'s own text.'))
      : (or ? t('Or run the install command again on that machine: it fixes the setting before it stops the agent.') : t('Run the install command again on that machine: it fixes the setting before it stops the agent.'));
  return [TAILS[hd.why] || '', ...hand, ...restart, ...[].concat(install)].filter(Boolean).join('\n');   // r10769 M1: commands off says what the step does, then the box that makes later updates the hub's
}
function upgradeLineOf(u) {
  if (!u || !u.from || !u.to) return '';
  // lane device-bundle-signing (design q-042 D2): the device refused the bundle's signature / this hub's build is unsigned
  if (u.refused === 'downgrade') return t('Agent {from} — REFUSED {to}: an older version than one it already ran; see For you', { from: u.from, to: u.to }); // fix r2
  if (u.refused) return t('Agent {from} — REFUSED the update to {to}: its release signature did not check ({code}); see For you', { from: u.from, to: u.to, code: u.refused });
  if (u.unsigned) return t("Agent {from} — not updated to {to}: this VibeSpace's agent build is not the signed release (sign it before a release)", { from: u.from, to: u.to });
  // device-update unit 3 (round 396 W5): the line agrees with the machine's item — while it says «yet» the update has not landed yet and
  // tries again by itself; once stopped (or a release hub's record) the release's words: rerun the install command, the one manual way
  if (u.trying) return u.lost === 'commands' ? t('Agent {from} — its update to {to} has not landed yet, so commands cannot run here; it tries again by itself', { from: u.from, to: u.to }) : t('Agent {from} — its update to {to} has not landed yet; it tries again by itself', { from: u.from, to: u.to });
  return u.lost === 'commands' ? t('Agent {from} — its update to {to} failed, so commands cannot run here; rerun the install command (Pairing command)', { from: u.from, to: u.to }) : t('Agent {from} — its update to {to} failed; rerun the install command (Pairing command)', { from: u.from, to: u.to });
}
/** The cookie routes' codes in the device's words (§11.5). */
function codeWords(code, extra = {}) {
  switch (code) {
    case 'list_changed': return t('The lists changed while this dialog was open (another window) — here they are as they are now; nothing was saved');
    case 'empty_list': return t('Pick All agents or at least one conversation or Task Group, or choose Nobody.');
    case 'too_many': return t('At most 64 conversations and Task Groups per list');
    case 'session-gone': return t('"{name}" is not running any more — pick it again when it is', { name: extra.name || '' });
    case 'ask_settled': return t('Already answered');
    case 'ask_expired': return t('Too late — it was refused after 60 s');
    case 'ask_unknown': return t('That request is gone');
    case 'host_needs_daemon': return t('Update the agent on this machine first');
    case 'except_unnamed': return t('This grant changed while the dialog was open — close it and open it again');   // lane held-except-doors
    case 'hosts-unread': return hostsHeldWords();   // 主开发 01:20Z (5): the hub holds its machines — worded here, never the server's English
    default: return extra.error || t('Could not change who can use it');
  }
}
export { codeWords as exitCodeWords };

/** GET the fresh view. → the body, or throws with `.code`. */
async function fetchView(hostId) {
  const res = await fetch(`/api/hosts/${encodeURIComponent(hostId)}/exit-access`, { headers: { 'Content-Type': 'application/json' } });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || d.error) throw Object.assign(new Error(d.error || `HTTP ${res.status}`), { code: d.code });
  return d;
}

/**
 * Open the dialog on `hostId`. `app` gives the live roster (sidebar sessions + Task Groups). Resolves when drawn.
 */
export async function openExitAccessDialog(app, { hostId, name = '' } = {}) {
  // lane dialog-unsaved-guard: who / commands / the hub's answer changed and not saved ⇒ ✕ / Esc / the backdrop asks
  let dirtyNow = () => false; let saveNow = async () => true; let stateNow = () => ''; let teams = {};
  const { body, close, dialog, raised, ready, live } = createModalShell({ id: 'exit-access-dialog', key: hostId, title: t('Who can use {machine}?', { machine: name || hostId }), dialogClass: 'exit-access-dialog', bodyClass: 'exit-access-body', escapeToClose: true, onClose: () => { for (const g of Object.values(teams)) g.end(); },
    unsaved: { isDirty: () => dirtyNow(), save: () => saveNow() }, kind: 'form' });
  if (raised) return null;   // raised: the same subject's form, as it was
  body.textContent = t('Loading…');
  let data;
  try { data = await fetchView(hostId); }
  catch (e) { body.textContent = codeWords(e.code, { error: e.message }); showToast(codeWords(e.code, { error: e.message }), { type: 'error' }); return; }
  if (!(await ready)) return null;   // r4: queued behind another machine's open form (its ask) — drawn when it opens; null: the person kept that one
  const machine = (data.machine && data.machine.name) || name || hostId;
  const hdr = dialog.querySelector('.dialog-header h3'); if (hdr) hdr.textContent = t('Who can use {machine}?', { machine });
  teams = Object.fromEntries(['use', 'run'].map((g) => [g, teamPlaces([{ door: 'exit', resource: `${hostId}:${g}` }], { live, hint: 'nobody' })]));
  draw(data);

  /** `over` (B-574d): this form before a Save of which a half stands, what was changed in it kept over `d`, which stands now: { use, run: a section as it was read, as that Save sent it and as it stood, hub: its pick or null, base: `d` drawn alone } */
  function draw(d, over = null) {
    body.textContent = '';
    const access = d.access || {};
    const unknown = access.mode === 'unknown';
    if (unknown) body.appendChild(el('p', 'agents-note exit-access-warn', t('The stored access could not be read — nothing is allowed until you save it again.')));
    const stored = ['use', 'run'].flatMap((g) => { const a = access[g] || {}; return [...(a.who || []), ...(a.except || [])]; }).map((p) => p && p.kind === 'conversation' && String(p.key)).filter(Boolean);   // row B-f7b2: a conversation this machine's lists name by its page is drawn as itself, and can be taken back
    const roster = () => rosterFromApp(app, { stored });
    const sections = {};
    for (const grant of ['use', 'run']) {
      const g = unknown ? { mode: 'nobody', who: [], ask: false } : (access[grant] || { mode: 'nobody', who: [] });
      const sec = el('section', 'exit-access-sec');
      sec.dataset.grant = grant;
      sec.appendChild(el('h4', 'exit-access-title', grant === 'use' ? t('Borrow its network') : t('Run commands on it')));
      sec.appendChild(el('p', 'agents-note', grant === 'use'
        ? t('An agent sends one command’s traffic out through {machine} — the command runs here, only its traffic leaves from {machine}.', { machine })
        : t('An agent runs a shell command ON {machine}, as you, for up to 30 s.', { machine })));
      const radios = el('div', 'exit-access-modes');
      radios.setAttribute('role', 'radiogroup');
      radios.setAttribute('aria-label', grant === 'use' ? t('Borrow its network') : t('Run commands on it'));
      // the stored `everyone` mode is the "Agents you pick" answer with ALL AGENTS picked (its kept rows beside it)
      const was = over && over[grant], one = (f, now) => (was && [was.read, was.sent].some((p) => p[f] !== was.mine[f]) ? was.mine[f] : now), modeNow = g.mode === 'everyone' ? 'only' : g.mode;
      let mode = one('mode', modeNow);
      const radioEls = {};
      for (const m of ['nobody', 'only']) {
        const lab = el('label', 'exit-access-mode');
        const r = document.createElement('input');
        r.type = 'radio'; r.name = `exit-${grant}-mode`; r.value = m; r.checked = mode === m;
        r.onchange = () => { mode = m; syncSec(); };
        lab.append(r, el('span', null, MODE_WORDS[m]()));
        radios.appendChild(lab);
        radioEls[m] = r;
      }
      sec.appendChild(radios);
      // the picker: the live roster + every row of the CURRENT list the roster does not cover (and its exceptions)
      // lane held-except-doors: the list's 除了 is drawn under Nobody too (a Nobody list keeps it — `held`, ridden verbatim
      // while its row is not offered)
      const pick = rowToPick({ to: [...(g.mode === 'everyone' ? [{ kind: 'everyone' }] : []), ...(g.mode === 'nobody' ? [] : g.who || [])], except: g.except || [] },
        roster(), { everyoneKey: EVERYONE_KEY, notRunning: t('not running now'), ...goneGroupWords(app) });
      const held = pick.except;
      const read = { mode: modeNow, ask: !!g.ask, selected: pick.selected, except: held, only: (pick.only || []).slice() }, p = was ? seenAgain(was.read, [was.sent], was.mine, read) : read, ask = one('ask', read.ask), selected = p.selected;
      const extra = [...pick.extra, ...(was ? rowsAtRest(was.rows, p, [...pick.extra, ...roster()], t('not running now')) : [])];
      const items = () => [...roster(), ...extra.filter((x) => !roster().some((r) => r.key === x.key))];
      const pickerWrap = el('div', 'exit-access-picker');
      const pickNote = el('p', 'agents-note', t('Pick All agents, or conversations and Task Groups. A Task Group means every conversation in it and in its child groups — now or later; switch a group to «this group only» to leave its child groups out.'));   // the chain's cure (C)
      pickerWrap.appendChild(pickNote);
      const picker = principalPicker({ items, app, multi: true, selected, placeholder: t('Search sessions and groups…'), label: grant === 'use' ? t('Borrow its network') : t('Run commands on it'), emptyText: t('No agent session is running'), everyone: { key: EVERYONE_KEY }, onChange: () => { refuseLine.textContent = ''; syncCount(); },
        except: { selected: p.except, held, extra }, only: { keys: p.only } });   // «除了» — members left out of a picked Task Group / All agents · the chain's cure (C): the «仅本组» switch
      pickerWrap.appendChild(picker.el);
      if (was && (mode !== modeNow || (mode === 'only' && (p.beside || ask !== read.ask)))) sec.appendChild(nowLine(modeNow === 'nobody' ? t('Nobody') : `${whoNow(read, (k) => (k === EVERYONE_KEY ? t('All agents') : picker.nameOf(k)))}${read.ask ? ` · ${t('Ask me each time')}` : ''}`));
      // verify r1 T2 ④: with ALL AGENTS picked the sentence says what that IS — every conversation, the ones started
      // later included, as you — per grant; the run sentence follows "Ask me each time"
      const allLine = el('p', 'agents-note exit-access-all');
      pickerWrap.appendChild(allLine);
      sec.appendChild(pickerWrap);
      let askBox = null, askLab = null, askNote = null;
      if (grant === 'run') {
        askLab = el('label', 'exit-access-ask');
        askBox = document.createElement('input');
        askBox.type = 'checkbox'; askBox.checked = ask;
        askLab.append(askBox, el('span', null, t('Ask me each time')));
        sec.appendChild(askLab);
        askNote = el('p', 'agents-note exit-access-ask-note', t('Every command waits for your Allow in "For you" (60 s, then it is refused).'));
        sec.appendChild(askNote);
      }
      const countLine = el('p', 'agents-note exit-access-count');
      sec.appendChild(countLine);
      // B-36d1 (主开发 r5861 (6)): a covered conversation that has background jobs — its jobs use this grant too (as it may)
      const jobsLine = el('p', 'agents-note exit-access-jobs');
      sec.appendChild(jobsLine);
      // lane held-except-doors: each exception this Save takes away, said before Save (and named on the wire)
      const unexceptLine = el('p', 'agents-note exit-access-unexcept');
      sec.appendChild(unexceptLine);
      sec.appendChild(teams[grant].node);
      body.appendChild(sec);
      const syncSec = () => {
        // lane held-except-doors r4 (主开发's acceptance of r3, MINOR 1): under «Nobody» the list KEEPS its 除了 — its picker shows
        // only the kept line (its ✕ said and named like anywhere), so an exception that survives «Nobody» is seen and removable
        picker.setNobody(mode === 'nobody');
        pickNote.style.display = mode === 'only' ? '' : 'none';
        pickerWrap.style.display = mode === 'only' || held.length ? '' : 'none';
        // naive-user N-greyed: under Nobody there is nothing to ask about — the switch is NOT SHOWN (it used to sit there
        // greyed out and did nothing when clicked: the owner's no-greyed-controls rule); its ticked state is kept
        if (askLab) { askLab.style.display = mode === 'nobody' ? 'none' : ''; askNote.style.display = askLab.style.display; }
        refuseLine.textContent = '';
        syncCount();
      };
      // "{n} conversation(s) using it now will lose it when you save" (the GET's usedBy, judged against the pick)
      const syncCount = () => {
        const used = (d.usedBy && d.usedBy[grant]) || [];
        const sel = new Set(picker.selected());
        const out = new Set(picker.except({ held, nobody: mode === 'nobody' }));
        const gone = exceptRemoved(held, [...out]);   // r4: said under «Nobody» too
        unexceptLine.textContent = gone.map((k) => t('{name} will no longer be excluded', { name: ([...items(), ...picker.knownRows()].find((x) => x.key === k) || {}).name || picker.nameOf(k) })).join(' · ');
        unexceptLine.style.display = gone.length ? '' : 'none';
        const covered = (sid) => {
          if (mode === 'nobody') return false;
          const r = roster().find((x) => String(x.webuiId) === String(sid));
          if (r && sel.has(r.key)) return true;               // its own place in the list
          if (r && out.has(r.key)) return false;              // «除了» — left out
          if (sel.has(EVERYONE_KEY)) return true;   // ALL AGENTS covers every conversation
          return !!r && (r.groupIds || []).some((gid) => sel.has(`group:${gid}`));
        };
        // B-36d1: a job's network rides its conversation's grant — one conversation however many of its jobs hold it
        const losing = used.filter((u) => !covered(u.sessionId));
        const n = new Set(losing.map((u) => String(u.sessionId))).size, nj = losing.filter((u) => u.job).length;
        countLine.textContent = n > 0 ? t('{n} conversation(s) using it now will lose it when you save', { n }) + (nj > 0 ? ' ' + t('{n} background job(s) using it now will lose it too', { n: nj }) : '') : '';
        const withJobs = (d.jobsBy || []).filter((j) => covered(j.sessionId)).map((j) => (roster().find((x) => String(x.webuiId) === String(j.sessionId)) || {}).name).filter(Boolean);
        jobsLine.textContent = withJobs.length ? t('The background jobs of {names} can use this too.', { names: withJobs.slice(0, 5).join(', ') + (withJobs.length > 5 ? ' …' : '') }) : '';
        jobsLine.style.display = withJobs.length ? '' : 'none';
        const allOn = mode === 'only' && sel.has(EVERYONE_KEY);
        allLine.textContent = !allOn ? ''
          : grant === 'use' ? t('Every conversation — the ones you start later included — can borrow the network of {machine}.', { machine })
            : askBox && askBox.checked ? t('Every conversation — the ones you start later included — can run commands on {machine} as you, each after your Allow.', { machine })
              : t('Every conversation — the ones you start later included — can run commands on {machine} as you, without asking.', { machine });
        allLine.style.display = allOn ? '' : 'none';
      };
      if (askBox) askBox.onchange = () => syncCount();
      sections[grant] = { get mode() { return mode; }, picker, askBox, syncSec, radioEls, held, extra, storedKey: pick.storedKey, onlyWas: read.only,
        asItIs: () => ({ read, rows: picker.knownRows(), mine: { mode, ask: !!(askBox && askBox.checked), selected: mode === 'nobody' ? [] : picker.selected(), except: picker.except({ held, nobody: mode === 'nobody' }), only: (typeof picker.onlyKeys === 'function' && picker.onlyKeys()) || read.only } }) };
    }
    // lane hub-act-ask: THE THIRD LIST — never vibespace-exit (the two lists above decide it), never your own clicks
    const hubInfo = d.hub || null;
    const hubStored = !unknown && access.hub && access.hub.mode !== 'default' ? access.hub.mode : null;
    let hubMode = hubStored || (hubInfo && hubInfo.policy) || 'ask', hubTouched = false; const hubNow = hubMode;
    if (over && over.hub && over.hub !== hubStored) { hubMode = over.hub; hubTouched = true; }
    const hubSec = el('section', 'exit-access-sec exit-access-hub');
    hubSec.dataset.grant = 'hub';
    hubSec.appendChild(el('h4', 'exit-access-title', t('Hub automation')));
    hubSec.appendChild(el('p', 'agents-note', t('What VibeSpace does on {machine} when no person clicked: its own upkeep, background jobs, and agents\' tools other than the two lists above. Ask me each time = an agent’s tool asks you with an urgent card (60 s, then refused); VibeSpace’s own acts and background jobs leave one notice in "For you" per kind and are refused until you choose Always allow. Your own clicks never ask.', { machine })));
    const hubRadios = el('div', 'exit-access-modes');
    hubRadios.setAttribute('role', 'radiogroup');
    hubRadios.setAttribute('aria-label', t('Hub automation'));
    const hubDefault = el('p', 'agents-note exit-access-hub-default', hubDefaultText(hubInfo));
    // row B-0577: on a machine reached by SSH two acts go on whatever is picked (src/ctx-sync.js, src/hosts.js fetchTranscript): said beside Never and Ask, it comes and goes with the pick
    const overSsh = d.machine && d.machine.transport !== 'dial' ? el('p', 'agents-note exit-access-hub-ssh', t('This machine is reached by SSH: the shared folders of your Task Groups are still kept in step with it, and conversations there are still read.')) : null;
    const syncOverSsh = () => { if (overSsh) overSsh.style.display = hubMode === 'everyone' ? 'none' : ''; };
    for (const m of ['nobody', 'ask', 'everyone']) {
      const lab = el('label', 'exit-access-mode');
      const r = document.createElement('input');
      r.type = 'radio'; r.name = 'exit-hub-mode'; r.value = m; r.checked = hubMode === m;
      r.onchange = () => { hubMode = m; hubTouched = true; hubDefault.textContent = ''; syncOverSsh(); };
      lab.append(r, el('span', null, HUB_WORDS[m]()));
      hubRadios.appendChild(lab);
    }
    hubSec.appendChild(hubRadios);
    hubSec.appendChild(hubDefault); if (hubTouched) { hubDefault.textContent = ''; if (hubMode !== hubNow) hubSec.appendChild(nowLine(HUB_WORDS[hubNow]())); }
    if (overSsh) { syncOverSsh(); hubSec.appendChild(overSsh); }
    const waiting = hubInfo && Array.isArray(hubInfo.asks) ? hubInfo.asks.length : 0;
    if (waiting) hubSec.appendChild(el('p', 'agents-note exit-access-hub-waiting', t('{n} act(s) wait for your answer in "For you"', { n: waiting })));
    body.appendChild(hubSec);
    const lr = el('p', 'agents-note exit-access-last', lastRunText(d.lastRun));
    if (d.lastRun && d.lastRun.cmd) lr.title = d.lastRun.cmd;
    // lane-exit-run-output E4: the machine's command list (the last 50 runs with their output) — human-triggered
    const runsBtn = el('button', 'btn-cancel exit-access-runs', t('Recent commands…'));
    runsBtn.type = 'button';
    runsBtn.onclick = (e) => { e.preventDefault(); openExitRunsDialog(app, { hostId, name: machine }); };
    lr.appendChild(document.createTextNode(' '));
    lr.appendChild(runsBtn);
    const refuseLine = el('div', 'exit-access-refuse');
    refuseLine.setAttribute('role', 'alert');
    const actions = el('div', 'dialog-actions exit-access-actions');
    const cancel = el('button', 'btn-cancel', t('Cancel'));
    cancel.onclick = () => close();
    const save = el('button', 'btn-create exit-access-save', t('Save'));
    actions.append(cancel, save);
    body.append(lr, refuseLine, actions);
    for (const g of Object.values(sections)) g.syncSec();

    // row B-3bb4: the lists moved (B-574d: by this very Save, of which a half stands): drawn as they are now once they are read, and left as they are here till then
    const anew = madeAnew({
      read: async (again) => { try { return await fetchView(hostId); } catch (e) { if (again) showToast(t('Could not change who can use it') + ` — ${codeWords(e.code, { error: e.message })}`, { type: 'error' }); return null; } }, live,
      say: (words, half) => { showToast(words, { type: 'error', ...(half ? { duration: 12000 } : {}) }); line(words); },
      make: (fresh, half, sent) => { const mine = half ? { use: { ...sections.use.asItIs(), sent: sent.use }, run: { ...sections.run.asItIs(), sent: sent.run }, hub: hubTouched ? hubMode : null } : null; draw(fresh); if (mine) { draw(fresh, { ...mine, base: stateNow() }); line(half); } },
      keep: (sent) => { for (const g of ['use', 'run']) sections[g].picker.keep(sent[g].except); },
    });
    const line = (words) => { const n = body.querySelector('.exit-access-refuse'); if (n) n.textContent = words; };
    const look = async (why) => { save.disabled = true; await anew.look(why); save.disabled = false; };
    const doSave = oneSave(async () => {
      if (anew.owed()) return look();
      const sent = { use: sections.use.asItIs().mine, run: sections.run.asItIs().mine };
      const out = { base: d.base };
      for (const grant of ['use', 'run']) {
        const s = sections[grant];
        const g = { mode: s.mode };
        const rows = roster();
        // a LIVE conversation is sent by its webui id (the route resolves its conversation key — a pending fork's own);
        // a stored one not running now as the key it has; a Task Group by its id
        const rowOfKey = (k) => rows.find((x) => x.key === k) || s.picker.knownRows().find((x) => x.key === k);
        const wire = (k) => {
          // the chain's cure (C): a group switched to «仅本组» says only:true; one stored that way and switched back says only:false
          if (k.startsWith('group:')) { const sw = typeof s.picker.onlyKeys === 'function' ? s.picker.onlyKeys() : null; return { kind: 'group', id: k.slice('group:'.length), ...(!Array.isArray(sw) ? {} : sw.includes(k) ? { only: true } : s.onlyWas.includes(k) ? { only: false } : {}) }; }   // a switch it cannot read: says nothing (kept)
          const r = rowOfKey(k);
          if (r && r.webuiId) return { kind: 'session', session: String(r.webuiId), name: r.name };
          const x = s.extra.find((e) => e.key === k);
          return x && x.kind === 'agent' ? { kind: 'conversation', key: String(x.id) } : null;
        };
        // lane held-except-doors: the principal key a Save that takes an exception away NAMES (`removeExcept`) — r2: the key the
        // exception is STORED under (a pending fork's `conversation:webui:<id>` drawn as the fork's live row, now its own id)
        const pkOf = (k) => { if (s.storedKey[k]) return s.storedKey[k]; if (k.startsWith('group:')) return k; const r = rowOfKey(k) || s.extra.find((e) => e.key === k); return r && r.kind === 'agent' && r.id ? `conversation:${r.id}` : null; };
        // r2 (MINOR 2): a KEPT exception rides as it is stored — never re-resolved as a live session (one that stopped while the
        // dialog was open was refused 410 «not running any more», naming a conversation the owner could not see under Nobody);
        // the route re-keys a fork's `webui:` one to its own id, by name
        const kept = (k) => { const m = /^(group|conversation):(.+)$/.exec(s.storedKey[k] || ''); return m ? (m[1] === 'group' ? { kind: 'group', id: m[2] } : { kind: 'conversation', key: m[2] }) : wire(k); };
        const wireEx = (k) => { const w = s.held.includes(k) ? kept(k) : wire(k); return w && w.kind === 'group' ? { kind: 'group', id: w.id } : w; };   // the chain's cure (C): an exception never carries «仅本组» (rule ③)
        if (s.mode === 'only') {
          const all = s.picker.selected().includes(EVERYONE_KEY);
          const keys = s.picker.selected().filter((k) => k !== EVERYONE_KEY);
          const led = teams[grant].any(); if (!all && !keys.length && !(led === null ? (access[grant] || {}).places : led)) { refuseLine.textContent = t('Pick All agents or at least one conversation or Task Group, or choose Nobody.'); return; }
          // ALL AGENTS = the stored `everyone` mode; the rows picked beside it ride along (kept, restored when All goes)
          if (all) g.mode = 'everyone';
          g.who = keys.map(wire).filter(Boolean);
          const ex = s.picker.except({ held: s.held });   // «除了» — lane held-except-doors: the stored ones ride while the row is not offered
          g.except = ex.map(wireEx).filter(Boolean);
          const gone = exceptRemoved(s.held, ex).map(pkOf).filter(Boolean);
          if (gone.length) g.removeExcept = gone;
        } else if (s.held.length) {
          // lane held-except-doors: Nobody keeps the list's 除了 (r2: as stored) — r4: the picker's answer (a ✕ on the kept line or
          // on a chip TAKES one away: named, never written back)
          const ex = s.picker.except({ held: s.held, nobody: true });
          g.except = ex.map(kept).filter(Boolean);
          const gone = exceptRemoved(s.held, ex).map(pkOf).filter(Boolean);
          if (gone.length) g.removeExcept = gone;
        }
        if (grant === 'run') g.ask = !!(s.askBox && s.askBox.checked);
        out[grant] = g;
      }
      if (hubTouched) out.hub = { mode: hubMode }; // lane hub-act-ask: written only when picked (not set = the instance's default)
      save.disabled = true;
      let res, j, stands = false;
      try {
        res = await fetch(`/api/hosts/${encodeURIComponent(hostId)}/exit-access`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(out) });
        ({ body: j, stands } = heardAnswer(await res.json().catch(() => ({}))));   // (kept, and not on the disk yet: it stands, and that is said)
      } catch (e) { j = { error: e.message }; res = { ok: false, status: 0 }; }
      const half = halfStands(j);   // B-574d: a half of this Save stands while the disk did not take it: the list moved by this very Save, and the next one would be refused over the old stamp
      if (j.code === 'list_changed' || half) { await look({ half: half ? grantHalfWords(j.grantHalf) : null, moved: codeWords('list_changed'), sent }); return; }   // nothing was written, or which half stands
      save.disabled = false;
      if ((res.ok || stands) && !j.error) {
        const s = summaryOf(accessOfView(j.access));
        showToast(t('Who can use {machine}: network — {a}; commands — {b}', { machine, a: grantWords(s.use), b: grantWords(s.run, { ask: s.run.ask }) }));
        close();
        return;
      }
      const ended = ['use', 'run'].flatMap((g) => [...(out[g].who || []), ...(out[g].except || [])]).find((x) => x.kind === 'session' && !roster().some((r) => String(r.webuiId) === x.session));   // whom «not running any more» is said of
      const w = grantHalfWords(j.grantHalf) || codeWords(j.code, { error: j.error, name: (ended || {}).name });   // B-574d: not on disk: which half of it stands
      refuseLine.textContent = w;
      showToast(t('Could not change who can use it') + (j.code ? ` — ${w}` : ''), { type: 'error' });
    }, () => [...actions.parentNode.children].filter((n) => n !== actions && n !== refuseLine));   // (the line is heard as it is written)
    save.onclick = onePress(doSave);
    // what the person changed, against what this draw showed (a fresh draw — the list moved — starts a new base)
    const drawn = () => JSON.stringify({ sec: ['use', 'run'].map((g) => { const s = sections[g]; return [s.mode, s.picker && typeof s.picker.selected === 'function' ? s.picker.selected().slice().sort() : null, !!(s.askBox && s.askBox.checked), s.picker.except({ held: s.held, nobody: s.mode === 'nobody' }).slice().sort(), s.picker && typeof s.picker.onlyKeys === 'function' ? (s.picker.onlyKeys() || []).slice().sort() : null]; }), hub: hubTouched ? hubMode : null });   // the chain's cure (C, its read): a switch press is a change
    const base = over ? over.base : drawn(); stateNow = drawn;
    dirtyNow = () => drawn() !== base || !!anew.owed()?.half;
    saveNow = async () => { await doSave(); return body.querySelector('.exit-access-refuse')?.textContent || undefined; };
  }
}
