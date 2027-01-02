// src/lib/svc-mark.js — the mark at a service mounted under this VibeSpace's own address (Ports): every such row has one, and it says one
// sentence. A mouse that stands over it reads the sentence in the app's own quick tip; a press — a finger's, a key's, a mouse's — opens it in
// a small box. It stops nothing and asks nothing. The window that gives a mount its name says the same sentence, by the same name here.
import { t } from './i18n.js';

export const svcMarkWords = () => t("This service uses the same address as VibeSpace. Only mount services you trust.");

/** `open(words)` shows the small box. A finger's tap says «mouseover» too, and the quick tip would stand under the box with the same words:
 *  so the tip is there for a mouse alone, and a press takes it away. */
export function wireSvcMark(button, open, words = svcMarkWords()) {
  button.type = 'button';
  button.classList.add('ports-svc-mark');
  button.setAttribute('aria-label', words);
  button.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') button.dataset.tip = words; else delete button.dataset.tip; });
  button.addEventListener('click', () => { delete button.dataset.tip; open(words); });
  return button;
}
