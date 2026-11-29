/**
 * THE VAULT's FIELDS PAIR ONLY WITH THEIR OWN (row B-b589, 主开发 r6115 — the owner's own find). A browser's saved sign-in store pairs
 * a password field with the nearest text box BEFORE it in the page and fills — and SAVES — that box as the account name: the vault's
 * second-secret field stood bare in its dialog (no account-name field of its own), so a store paired it with the backlog's add box,
 * filled it, and the box (which commits when focus leaves it) made a backlog row «Vault Password» nobody typed.
 *
 * So every field of the vault's second secret — the unlock, the setup's two, the change's three, «Verify it's you» — stands in a FORM
 * of its own with its own account-name field of ONE fixed value (`VAULT_ACCOUNT`; NOT SHOWN: hidden, read-only, never focused, never
 * typed), declared by the standard words — `username`, and `current-password` for the secret the person has, `new-password` for one
 * they are setting — so a store pairs the vault's fields with each other and with nothing else, at a save and at a fill. Whether the
 * person lets the browser keep the vault's secret is the person's own choice: this neither forbids it nor invites it. The form never
 * submits anywhere (each dialog's own Enter and buttons act); it is laid out as if it were not there (`display: contents`).
 * PURE of state; the DOM only when called.
 */
export const VAULT_ACCOUNT = 'VibeSpace vault';   // one fixed value, every language: the store's one entry for this vault

/** The standard word for a vault field: the secret the person HAS (an unlock, a verify, the change's current one) or one they SET. */
export const secretWord = (kind) => (kind === 'new' ? 'new-password' : 'current-password');

/** A FORM of the vault's own around `fields` (the dialog's password inputs, already built): its hidden account-name field first. */
export function vaultSecretForm(fields) {
  const form = document.createElement('form');
  form.className = 'vault-secret-form';
  form.noValidate = true;
  form.addEventListener('submit', (e) => e.preventDefault());   // never a navigation: the dialog's own Enter and buttons submit
  const who = document.createElement('input');
  who.type = 'text'; who.name = 'username'; who.autocomplete = 'username'; who.value = VAULT_ACCOUNT;
  who.readOnly = true; who.hidden = true; who.tabIndex = -1; who.className = 'vault-secret-account';
  who.setAttribute('aria-hidden', 'true');
  form.appendChild(who);
  for (const f of fields) form.appendChild(f);
  return form;
}
