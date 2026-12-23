// THE RESUME BAR'S ACCOUNT REFUSAL (lane resume-account-door, owner 2026-10-15 「无法 resume 一个对话」). The pinned
// account cannot serve ⇒ the bar says so — the PURE verdict's sentence (src/resume-account.js: the account, why, since
// when) — with its two doors: log it in again (Manage agents' own re-login door) and use another account (a picker
// PRE-FILLED with the first candidate, the pool when one can serve; its confirm resumes at once). Never a toast that
// ends there, and never a silent switch: the conversation keeps its pin until the owner picks.
import { t, deviceLocale } from './i18n.js';
import { dateOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { UI_ICONS } from './icons.js';
import { billingRow } from './agent-meta.js';
import { resumeAccountWords, candidateLabel } from '../resume-account.js';

const dayOf = (ms) => {
  return dateOf(ms, { full: true, words: true });   // inside the refusal SENTENCE: «2026年11月12日» (the .403 prep mirror)
};
const button = (cls, icon, label) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chat-resume-btn ' + cls;
  b.innerHTML = `${icon || ''} <span></span>`;
  b.querySelector('span').textContent = label;
  return b;
};

/** r11177 K1 — A CONVERSATION THAT LIVES UNDER ONE ACCOUNT (an account-bound harness, on this machine): NO DOOR DRAWS AN ACCOUNT CHOICE
 *  THAT IS NOT ONE, AND NO PICK IS DROPPED IN SILENCE. The ONE note every such door draws (the card's popover, Session Properties' «On
 *  resume», the refusal bar): one sentence, always drawn — no hover (a phone has none) — naming the working path; the words «Switch billing…»
 *  ARE that door where the page can open the switcher in one call (`onSwitch`), plain words where it cannot. The machine's own login has the
 *  same door (slice 1b: the own-root road moves it), and where its storage is apart from the named homes' (`apart`) the one storage line instead. `named`: the holder named in the sentence (a door with no account line of its own);
 *  `picked`: the words of an account picked for it before that is not the holder — said, never dropped in silence. → HTMLElement */
/** slice 1b (主开发 r11393 (a)): THE ONE SENTENCE where this machine's own login and the named homes stand on OTHER storage — the
 *  switcher's line, the row's note (on the machine's login AND on a named account) and the refusal bar say these words, and only these */
export function apartStorageText() {
  return t("This machine's own login keeps its files on other storage than VibeSpace's accounts, so conversations are not moved between them here.");
}

export function heldAccountNote({ holder = '', machine = false, named = false, picked = '', onSwitch = null, apart = false } = {}) {
  const note = document.createElement('div');
  note.className = 'held-account-note';
  const line = document.createElement('div');
  if (machine && apart) line.textContent = t("Its files are under this machine's own login, so it resumes there.");   // the storage line below says why it stays
  else {
    const MARK = '\u0001';   // the door's place in the sentence (a mark no sentence holds)
    const words = machine
      ? t("Its files are under this machine's own login, so it resumes there. To resume it on another account, move it first with {door}.", { door: MARK })
      : named
      ? t('Its files are under “{account}”, so it resumes only there. To resume it on another account, move it first with {door}.', { account: holder, door: MARK })
      : t('Its files are under this account, so it resumes there. To resume it on another account, move it first with {door}.', { door: MARK });
    const [before, after = ''] = words.split(MARK);
    const door = document.createElement(onSwitch ? 'button' : 'span');
    if (onSwitch) { door.type = 'button'; door.className = 'held-account-door'; door.onclick = (e) => { e.stopPropagation(); onSwitch(e); }; }
    door.textContent = t('Switch billing…');
    line.append(document.createTextNode(before), door, document.createTextNode(after));
  }
  note.append(line);
  // slice 1b: OTHER storage (the accounts list's fact for this harness, a window of this machine) — the one sentence, on either side
  if (apart) { const a = document.createElement('div'); a.className = 'held-account-apart'; a.textContent = apartStorageText(); note.append(a); }
  if (picked) {
    const p = document.createElement('div');
    p.className = 'held-account-picked';
    p.textContent = t('The account picked for it before, “{picked}”, is not used: its files are not there.', { picked });
    note.append(p);
  }
  return note;
}

/** The refusal bar for `verdict` (a refused resumeAccountVerdict). `relogin(door)` runs the relogin door; `resume(id)`
 *  resumes on the picked account. The caller puts the bar where the Resume bar was. */
export function resumeAccountBar(verdict, { backend = 'claude', hostName = '', relogin, resume, switchBilling = null, apart = false } = {}) {
  const words = resumeAccountWords(verdict, { t, date: dayOf, hostName });
  const bar = document.createElement('div');
  bar.className = 'chat-resume-bar chat-account-bar';
  bar.dataset.why = verdict.why;
  const note = document.createElement('div');
  note.className = 'chat-resume-note';
  note.innerHTML = `${UI_ICONS.alert || ''}<span></span>`;
  note.querySelector('span').textContent = words.sentence;
  const doors = document.createElement('div');
  doors.className = 'chat-account-doors';
  const re = verdict.doors.find((d) => d.kind === 'relogin');
  const sw = verdict.doors.find((d) => d.kind === 'switch') || { to: [] };
  if (re && words.relogin) {
    const b = button('chat-account-relogin', UI_ICONS.wrench, words.relogin);
    b.onclick = () => relogin?.(re);
    doors.append(b);
  }
  const swBtn = button('chat-account-switch' + (re ? ' secondary' : ''), UI_ICONS.swap, words.switch);
  // B-a5a4 cure 3: a HELD conversation whose switch can offer nothing gets no switch button — a greyed door that always refuses;
  // its words say why (only the holder's own login can run it). The words decide it (resumeAccountWords switchDoor, PURE).
  if (words.switchDoor) doors.append(swBtn);
  const pick = document.createElement('div');
  pick.className = 'chat-account-pick';
  pick.hidden = true;
  const sel = document.createElement('select');
  sel.className = 'session-config-select';
  sel.setAttribute('aria-label', words.switch);
  const machine = (verdict.host && billingRow(backend).pickLoginHost) || billingRow(backend).globalLogin;   // on another machine: that machine's own login, in New Session's words
  for (const c of sw.to) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = candidateLabel(c, { t, machine });
    sel.append(o);
  }
  if (sw.to.length) sel.value = sw.to[0].id; // PRE-FILLED: the first candidate (the pool when one can serve)
  const go = button('chat-account-go', UI_ICONS.refresh, t('Resume on this account'));
  go.onclick = () => {
    if (!sel.value) return;
    go.disabled = true;
    resume?.(sel.value);
  };
  const cancel = button('chat-account-cancel secondary', '', t('Cancel'));
  cancel.onclick = () => { pick.hidden = true; swBtn.setAttribute('aria-expanded', 'false'); };
  pick.append(sel, go, cancel);
  if (sw.to.length) {
    swBtn.setAttribute('aria-expanded', 'false');
    swBtn.onclick = () => {
      pick.hidden = !pick.hidden;
      swBtn.setAttribute('aria-expanded', String(!pick.hidden));
      if (!pick.hidden) sel.focus();
    };
  } else {
    swBtn.disabled = true;
    swBtn.title = words.none;
  }
  bar.append(note, ...(doors.childElementCount ? [doors] : []), pick);   // cure 3 r2: no empty door row (a held, deleted account has no door)
  if (verdict.held && verdict.why !== 'missing-account') {
    // r11177 K1: a HELD conversation's bar names the account that holds it and the way on (Switch billing moves it) — never «no other
    // account can run it» with no way said
    const held = heldAccountNote({ named: true, holder: (verdict.account && verdict.account.name) || '', onSwitch: typeof switchBilling === 'function' ? switchBilling : null, apart });
    held.classList.add('chat-account-none');
    held.dataset.heldWhy = (verdict.account && verdict.account.id) || '';
    bar.append(held);
  } else if (words.none) {
    const none = document.createElement('div');
    none.className = 'chat-account-none';
    none.textContent = words.none;
    bar.append(none);
  }
  return bar;
}
