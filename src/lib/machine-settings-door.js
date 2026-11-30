// 「打开设置」 — THE SETTINGS DOOR ON THE LINE (lane machine-needs-at-pairing pick 2; 主开发's law 2: a need only the person's switch can
// meet — kind (c) — gets a button that opens the right page of THAT machine's settings, with one sentence; the Command Line Tools'
// own installer is a Mac door of the same road — kind (b), macOS's own dialog). Through the machine's agent (`settings-open`:
// POST /api/desktop/machine-desktop/settings-open {host, pane} — the pane BY NAME, src/stream-plan.js MAC_SETTINGS / MAC_DOORS /
// WIN_SETTINGS); an agent that cannot (an older one, a refusal) ⇒ the words say where to go on that machine by hand.
import { t } from './i18n.js';
import { fetchJson, showToast, copyText } from './utils.js';
import { agentUpdateAction, isAgentOld } from './agent-update-door.js'; // B-cef0 U1: «too old to show the helper in Finder» carries the old agent's door (B-bd27 X1)

const PANE_WORDS = {
  sharing: () => t('System Settings › General › Sharing'),
  screen: () => t('Screen & System Audio Recording'),
  accessibility: () => t('Accessibility'),
  clt: () => t('the Command Line Tools installer'),
  remotedesktop: () => t('Settings › System › Remote Desktop'),
  sound: () => t('Settings › System › Sound'),
};
const LABELS = { clt: () => t('Install the Command Line Tools…'), remotedesktop: () => t('Open Windows Settings'), sound: () => t('Open Windows Settings') };
const paneWords = (pane) => (PANE_WORDS[pane] ? PANE_WORDS[pane]() : String(pane));

/** The hub's own refusals (src/hub-act-policy.js REFUSALS + the send point's) — refused HERE, nothing reached the machine. */
const HUB_REFUSALS = ['hub_act_denied', 'ask_expired', 'ask_unfiled', 'act_without_by', 'ask_standing', 'cross-site'];
/** WHY a page did not open (lane machine-needs-at-pairing pick 2, the reader's item 7) — BY THE ANSWER'S CODE, then where to go
 *  on that machine by hand. `r` = the route's answer (null = no answer at all). PURE words. */
export function settingsRefusalText(r, machine, pane) {
  const code = r && r.code, why = String((r && r.error) || code || '').slice(0, 200);
  const byHand = pane === 'clt' ? t('On {machine}, run: xcode-select --install', { machine }) : t('On {machine}, open {pane}', { machine, pane: paneWords(pane) });
  const lead = !r ? t('This page got no answer from the server, so nothing was opened.')
    : code === 'host_unavailable' || code === 'host-unreachable' || code === 'unsupported-host' ? t('{machine} is not connected to this hub right now, so nothing was opened.', { machine })
      : code === 'agent_too_old' || code === 'host_needs_daemon' || code === 'not_mac' || code === 'not_windows' || code === 'bad_pane' ? t('{machine}’s agent is older than this hub and cannot open this page.', { machine })
        : code === 'open_failed' ? t('{machine} tried and its system did not open the page ({why}).', { machine, why })
          : HUB_REFUSALS.includes(code) ? t('This hub refused it, so nothing reached {machine} ({why}).', { machine, why })
            : t('{machine} did not open it ({why}).', { machine, why });
  return `${lead} ${byHand}`;
}
// B-cef0 U1 — THE RE-GRANT ROAD (the owner: «你得同时打开finder窗口让我方便拖动进去，不然我根本找不到bin在哪»): for the two re-grant codes
// the press asks `reveal: 'helper'` — the Mac shows the Screen Recording pane AND a Finder window with its screen helper selected (its
// agent's own fixed path). An agent older than that is asked for the pane alone: the words then give the path to paste.
/** The helper's place on a Mac, IN WORDS (src/stream-plan.js macHelperPaths under the Mac's home) — words to paste, never used to open anything. */
export const MAC_HELPER_PATH_WORDS = '~/.vibespace/helpers/vibespace-screen';
const finderWhy = (f) => {
  const code = f && f.code;
  if (code === 'no_helper_file') return t('the screen helper is not on the Mac yet');
  if (code === 'not_mac') return t('a Finder window is a Mac’s');
  if (code === 'not_tried') return t('the Settings pane did not open first');
  return t('Finder did not show it ({why})', { why: String((f && (f.error || f.code)) || '?').slice(0, 160) });
};
/** The helper's place, said (the older agent's road and the refused pane's road say the SAME sentence). */
const helperPathWords = () => t('vibespace-screen is at {path} — a hidden folder: in the + dialog press ⌘⇧G and paste the path', { path: MAC_HELPER_PATH_WORDS });
/** B-cef0 U1 follow (r6733 (3)): a re-grant press whose PANE was refused (or got no answer) — the refusal's own words, then the recipe
 *  and where the helper is, as the older agent's road says them: never only the release's refusal. → { text, copy } */
export function revealRefusedText(r, machine, pane) {
  return { text: `${settingsRefusalText(r, machine, pane)} ${t('There, remove vibespace-screen and add it again, then switch it on.')} ${helperPathWords()}`, copy: MAC_HELPER_PATH_WORDS };
}
/** Its toast: «Copy the path», the pane's link when the caller has one (the release's own fallback: paste it into Safari), and the old
 *  agent's «Update its agent…» when that is why (B-bd27 X1). */
export function sayRevealRefused(r, machine, pane, hostId = null, { link = null } = {}) {
  const o = revealRefusedText(r, machine, pane);
  const acts = [{ label: t('Copy the path'), run: () => copyText(o.copy).then(() => showToast(t('Copied the helper’s path'))) },
    ...(link ? [{ label: t('Copy the Settings link'), run: () => copyText(link).then(() => showToast(t('Copied — on {machine}, paste it into Safari’s address bar: it opens that Settings pane', { machine }))) }] : []),
    ...(r && isAgentOld(r.code) ? [agentUpdateAction(hostId)] : [])];
  showToast(o.text, { type: 'error', actions: acts });
  return o;
}
/** What a Settings press opened, in words — each half by name (B-cef0 U1). `r` = an answer with r.ok. → { text, copy? } (copy = the
 *  helper's path for a «Copy the path» door) */
export function openedText(r, machine, pane) {
  const where = paneWords(pane);
  if (Array.isArray(r && r.opened) && r.opened.includes('finder')) return { text: t('Opened {pane} and a Finder window with vibespace-screen selected on {machine} — drag it into the list', { pane: where, machine }) };
  const path = helperPathWords();
  if (r && r.reveal && r.reveal.code === 'agent_too_old') return { text: `${t('Opened {pane} on {machine}; its agent is too old to show the helper in Finder.', { pane: where, machine })} ${path}`, copy: MAC_HELPER_PATH_WORDS };
  const f = r && r.failed && r.failed.finder;
  if (f) return { text: `${t('Opened {pane} on {machine}, but not the Finder window: {why}.', { pane: where, machine, why: finderWhy(f) })} ${path}`, copy: MAC_HELPER_PATH_WORDS };
  return { text: t('Opened {pane} on {machine}', { pane: where, machine }) };
}
/** The toast of a press that opened (its «Copy the path» door when the words carry the path; an agent too old for the Finder half
 *  carries «Update its agent…» too — B-bd27 X1: a sentence that says a machine's agent is too old draws its door). */
export function sayOpened(r, machine, pane, hostId = null) {
  const o = openedText(r, machine, pane);
  const acts = [...(o.copy ? [{ label: t('Copy the path'), run: () => copyText(o.copy).then(() => showToast(t('Copied the helper’s path'))) }] : []), ...(r && r.reveal && r.reveal.code === 'agent_too_old' ? [agentUpdateAction(hostId)] : [])];
  showToast(o.text, acts.length ? { actions: acts } : {});
  return o;
}
/** Open `pane` on the machine (its agent shows it on that machine's own screen); `reveal: 'helper'` = the Mac's screen helper in Finder
 *  too (B-cef0 U1 — the two re-grant codes). → the agent's answer | null */
export async function openMachineSettings(hostId, machine, pane, { reveal = null } = {}) {
  const r = await fetchJson('/api/desktop/machine-desktop/settings-open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: hostId, pane, ...(reveal === 'helper' ? { reveal } : {}) }) });
  if (r && r.ok) { sayOpened(r, machine, pane, hostId); return r; }
  if (reveal === 'helper') { sayRevealRefused(r, machine, pane, hostId); return r; } // B-cef0 U1 follow: the recipe and the path ride the refusal too
  showToast(settingsRefusalText(r, machine, pane), { type: 'error' });
  return r;
}
/** The button for `pane` of the machine `hostId` (its words name what it opens; `reveal: 'helper'` — Settings AND Finder, B-cef0 U1). */
export function settingsDoor(hostId, machine, pane, { cls = 'file-tool-btn', reveal = null } = {}) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = `${cls} machine-settings-open`; b.dataset.pane = pane;
  b.textContent = reveal === 'helper' ? t('Open Settings and Finder') : LABELS[pane] ? LABELS[pane]() : t('Open System Settings');
  b.title = reveal === 'helper' ? `${paneWords(pane)} + ${MAC_HELPER_PATH_WORDS}` : paneWords(pane);
  b.onclick = async () => { if (b.disabled) return; b.disabled = true; try { await openMachineSettings(hostId, machine, pane, { reveal }); } finally { b.disabled = false; } };
  return b;
}
