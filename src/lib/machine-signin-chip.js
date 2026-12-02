// lane desktop-vnc-remember (owner 2026-10-19): 「登录已记住」 — the Machines card's chip for a machine whose desktop sign-in is
// REMEMBERED (sealed in the vault; the hub signs in to its VNC server by itself while the vault is unlocked). A technical fact
// about the machine, worded — never the row's key or its kind. Forgotten from the machine's dialog (src/lib/machine-desktop.js).
import { t } from './i18n.js';
import { escHtml } from './utils.js';

/** `state` = the machine's row of GET /api/desktop/machine-desktop/signins (absent = none kept) → the chip's HTML ('' = none). */
export function signinChipHtml(state) {
  if (!state || state.kept !== true) return '';
  // B-e16b (主开发 r7231 (4), r7286 (2)): the chip makes NO working promise wherever the hub will not sign in by itself while the vault
  // is unlocked — a sign-in it cannot speak, a row the machine refused, one it sent and the machine never answered — each its own true sentence
  const stops = state.cannot ? 'cannot' : state.refused ? 'refused' : state.unusable && (state.unusable.kind === 'unanswered' || state.unusable.kind === 'held') ? state.unusable.kind : null;
  if (stops) {
    const why = stops === 'refused' ? t('The machine refused the remembered sign-in, so VibeSpace does not use it until you sign in again. Forget it in the machine’s dialog (Apps → the machine).')
      : stops === 'unanswered' ? t('The machine did not answer the remembered sign-in, so VibeSpace does not send it again until you sign in again. Forget it in the machine’s dialog (Apps → the machine).')
      : stops === 'held' ? t('VibeSpace is not using the remembered sign-in for now: its record of earlier sign-in tries is not read.')   // B-e16b's follow (r7338)
        : t('VibeSpace cannot sign in to this machine by itself, so the remembered sign-in is not used. Forget it in the machine’s dialog (Apps → the machine).');
    return `<span class="agents-mach-chip agents-mach-signin agents-mach-signin-unused" title="${escHtml(why)}">${escHtml(t('Sign-in remembered — not usable here'))}</span>`;
  }
  const tip = t('This machine’s desktop sign-in is sealed in the vault; VibeSpace signs in by itself while the vault is unlocked. Forget it in the machine’s dialog (Apps → the machine).');
  return `<span class="agents-mach-chip agents-mach-signin" title="${escHtml(tip)}">${escHtml(t('Sign-in remembered'))}</span>`;
}
