// A FORM SAVED OVER THE LIST IT READ (rows B-acf4, B-708a) — what the forms that save «who may» or «what may» whole share on the page. The law is PURE src/list-stamp.js: the form sends the
// stamp of what it read; where that was changed elsewhere meanwhile the hub refuses (`list_changed`), nothing is written, the form reads again, shows what stands and keeps what the person
// changed in it, with what stands beside it. Each form does its own reading and drawing; here are its words and its one Save at a time.
import { t } from './i18n.js';
import { showToast, halfStands } from './utils.js';
import { lateFocus, startNow } from './late-focus.js';   // B-c87d: a focus after an await
import { personDialogOf } from './form-yield.js';
import { LIST_CHANGED } from '../list-stamp.js';   // PURE

const el = (cls, text = null) => { const e = document.createElement('div'); e.className = cls; if (text != null) e.textContent = text; return e; };
/** …of a Save that wrote nothing, where no form is left to look at */
export const NOT_SAVED = () => t('This was changed somewhere else while this window was open, so nothing was saved.');
const CHANGED_WORDS = () => t('This was changed somewhere else while this window was open, so nothing was saved. The form now shows the current values. What you changed here is kept, with the current value next to it. Check it, then press Save again.');
/** the line under a field's heading: what stands now, where the person's pick is another (主开发 r16986) */
export const nowLine = (words) => el('vw-ak-hint vw-ak-nowline', t('Now: {value}', { value: words }));
/** whom a stored row names, in words, for that line: `read` = its picker keys (principal-picker-model rowToPick), `nameOf(key)` = a name as the form draws it; a group marked so is said with it */
export const whoNow = (read, nameOf) => { const who = read.selected.map((k) => ((read.only || []).includes(k) ? `${nameOf(k)} (${t('this group only')})` : nameOf(k))).join(', ') || t('Nobody'); return read.except.length ? t('{who} — except {except}', { who, except: read.except.map(nameOf).join(', ') }) : who; };
/** of `rows`, whoever `picks` still names and `have` does not hold */
const alsoNamed = (rows, picks, have) => { const has = new Set(have.map((r) => String(r.key))), want = new Set([...picks.selected, ...picks.except].map(String)); return rows.filter((r) => want.has(String(r.key)) && !has.has(String(r.key))); };
/** the rows a picker is drawn from again: the roster, whom the stored row names beyond it (`extra`), and whoever `picks` still names that only the picker before this one knew */
export function rowsAgain(roster, extra, before, picks) {
  const out = [...roster, ...extra.filter((x) => !roster.some((r) => String(r.key) === String(x.key)))];
  return [...out, ...alsoNamed(before ? before.knownRows() : [], picks, out)];
}
/** …and for a window made anew (row B-3bb4): a conversation picked, or LEFT OUT, that has ended since. No roster names it any more, and without a row the next Save would drop it without a word: it is drawn as one that does not run (`hint`). Its
 *  session stays on it: where a door names a conversation by that, the hub refuses it by name. Never by the id it was drawn with: a copy that waits for its first message shows its SOURCE's */
export const rowsAtRest = (rows, picks, have, hint) => alsoNamed(rows, picks, have).filter((r) => r.kind !== 'everyone').map((r) => (r.kind === 'agent' ? { ...r, live: false, hint } : r));
/** ONE SAVE AT A TIME: pressed again while it is on its way (its answer, and the reading after a refusal), it is the same Save: two would carry one stamp, and the second be told that somebody changed the list. `act`
 *  is handed the press it began with (B-c87d). `reads()` = the parts of the form the Save reads: while it is on its way they take no press and no key, else a tick changed after they were read
 *  went with the form, under «Saved» (row B-708a) */
export const oneSave = (act, reads = () => []) => { let on = null; return () => { if (on) return on; const parts = reads(); for (const n of parts) n.inert = true; return (on = act(startNow()).finally(() => { on = null; for (const n of parts) n.inert = false; })); }; };
/** SEND · READ AGAIN · ONCE MORE, for a form whose list is written WHOLE over what it read (a connection, the raw API, a website login, a key, its reach). One for them all, for it HOLDS what each would else forget:
 *  THE READING OF BEFORE THE FIRST SAVE WHOSE ANSWER IS NOT KNOWN (`first`), and every list its own Saves may have left there since (`air`), till an answer is known. The picks are held against THAT, never against a
 *  row in between that is there by such a Save: the hub's memory held it, and it goes again where the disk does not take it (B-574d).
 *  What an answer means: · ok · none, or one with no code, or «kept and not on the disk yet»: not known · `grantHalf`: known, whichever half it is, and all of it the form's own work, the half that stands for NOTHING
 *  too («it is as it was before»): read again and drawn on what stands, the words are that half's, and it is not sent again (the hub has just said that it is not on the disk) · «changed elsewhere»: read again. Its own work
 *  alone in the way, or what stands is what the form holds: once more over that, and no oftener; else somebody else's: said, the Save ends · any other refusal: nothing of it went in.
 *  `form`: read() the picks it was drawn on · picks() what it holds · send(first) → the answer (`first`: the reading of before the first Save whose answer is not known, or null: a form that writes differences plans over that one too, and always from what is picked now) · stands(answer) → what stands, as picks; null: it could not
 *  be read; { gone: code }: it was read, and what the form is of is not there any more, in the code the hub would refuse with · see(first, air, mine, now) → principal-picker-model seenAgain's { same, as, … } · move(now) the row and its stamp, nothing drawn: the form is drawn on that already, or holds it · draw(now, seen, mine, since) on what stands, the picks over
 *  it (`since`: somebody else changed it: said) · keep(except), where the form keeps an exception while no Task Group is picked: whom a Save that may stand left out (principal-picker.js `keep`) · hush() takes that sentence away · left() the person closed it. `looks`: a Save is several writes (a login): read again after EVERY one that failed, and where it could not be read the
 *  next press reads first; `lists()`: what the write that failed may have left.
 *  → press(since) → { r: the last answer, got: 'theirs' or 'left' (said) · 'gone' (`r` is that refusal) · 'unread' · 'same' · 'own' · 'half' · null }; forget(): the form is of something else by now */
export function savesOver(form) {
  let first = null, air = [], owed = null, turn = 0, no = null; const forget = () => { first = null; air = []; owed = null; turn++; };
  const look = async (since, why, r, last, sent = null) => {   // `sent`: what the form held when it sent the Save of which a half stands. Read only later, the picks are held against that too: whoever it took out and is ticked again since is the person's pick
    const mark = turn, now = await form.stands(r); if (mark !== turn) return 'unread';
    if (!now) { if (why === 'half' || form.looks) owed = { why, r, sent }; return 'unread'; }
    if (now.gone) { forget(); no = { ok: false, code: now.gone }; return 'gone'; }
    const mine = form.picks(), seen = form.see(first || form.read(), sent ? [...air, sent] : air, mine, now), again = last && why === 'changed', theirs = why !== 'half' && (again || !air.some(seen.as)); let shown = false; owed = null;
    if (seen.same && !again) form.move(now);
    else if (theirs && form.left()) return 'left';
    else if (!theirs && seen.as(form.read())) form.move(now);
    else { form.draw(now, seen, mine, theirs ? since : null); shown = true; }
    if (why === 'half') form.hush();
    if (why === 'half' || (theirs && !seen.same) || again) { first = null; air = []; }
    return seen.same && !again ? 'same' : theirs ? 'theirs' : shown && why === 'half' ? 'half' : 'own';
  };
  return { forget, press: async (since) => {
    const was = owed; let got = was ? await look(since, was.why, was.r, false, was.sent) : null; if (got && got !== 'same' && got !== 'own') return { r: got === 'gone' ? no : got === 'half' ? was.r : null, got };   // (a half that could be read only now: what it left is drawn, under its own words, and nothing goes out that was not on the screen)
    for (let last = false; ; last = true) {
      const mark = turn, read = form.read(), mine = form.picks(), r = await form.send(first); if (mark !== turn || form.ok(r)) return { r, got: null };
      const why = r && r.grantHalf ? 'half' : !r || !r.code || r.notOnDisk ? 'lost' : r.code === LIST_CHANGED ? 'changed' : 'no';
      if (why === 'lost' || halfStands(r)) form.keep?.(mine.except);
      if (why === 'lost' || (why === 'no' && form.looks)) { first = first || read; air.push(...(form.lists ? form.lists() : [read, mine])); }
      got = why === 'half' || why === 'changed' || form.looks ? await look(since, why, r, last, why === 'half' ? mine : null) : null;
      if (got === 'gone') return { r: no, got };
      if (last || why === 'half' || !(got === 'same' || (got === 'own' && why === 'changed'))) return { r, got };
    }
  } };
}
/** A WINDOW MADE ANEW OVER WHAT STANDS (row B-3bb4) — the three older ones (a browser profile, a channel's lists, a linked machine). Their list moved, by a Save of their own of which a half stands (B-574d) or by
 *  somebody else: what stands is read FIRST, and only then does the new drawing take the old one's place. Where it cannot be read, the window stays with all that is picked in it, and its next Save reads first and
 *  sends nothing: what it was drawn on is of before.
 *  `form`: read(again) → what stands, or null (why not is its own to say; `again`: the press was for this alone) · live(): the shell's word · say(words, half) · make(now, half, sent): the new drawing; `half`: that half's
 *  words, and the picks are kept, as they are there and then, held against what was read AND against what was sent (`sent`): whoever was taken out by that Save and is ticked again since is the person's pick; null:
 *  somebody else's change, and they go · keep(sent): whom that Save left out is on the hub now (principal-picker.js `keep`): it is no «taken away» where its Task Group is not picked by the time the window is made anew.
 *  look({ half, moved, sent }): that half's words, or null and the window's own sentence of a list drawn as it is now · owed(): the same, where it is still to be read: look() is the next press, and after a half there
 *  is something unsaved whatever is ticked. A window saves through `oneSave`: the Save of «You have unsaved changes» is a second one while what stands is being read */
export function madeAnew(form) {
  let owed = null;
  return { owed: () => owed, look: async (why = owed) => {
    const again = !!owed, { half, moved } = why; if (half && !again) { form.say(half, true); form.keep(why.sent); }
    const now = await form.read(again);
    if (now && form.live()) { owed = null; form.make(now, half, why.sent); if (!half || again) form.say(half || moved, !!half); }
    else { owed = why; if (!half && !again) form.say(NOT_SAVED(), false); }
  } };
}
/** The Save button's press. The second click of a double one is none: the form may have been drawn anew between the two, and nobody has read it yet */
export const onePress = (act) => (e) => { if (!(e && e.detail > 1)) act(); };
/** the sentence at the form's head (hidden until a Save was refused) → { node, left(), say(since) }. `left`: the person closed the form before the refusal came (`live`: the shell's own word): said that nothing
 *  was saved, and nothing is drawn. Said after a Save out of «You have unsaved changes», that sheet goes: it lies over the form that is to be read. The sentence takes the focus: an Enter still held, or
 *  pressed twice, does not press Save again over what nobody has read. Through the late-focus door (`since`: the press of that Save): somebody who works elsewhere by then keeps the keyboard */
export function changedLine(body, live) {
  const node = el('vw-ak-changed'); node.setAttribute('role', 'alert'); node.tabIndex = -1; node.hidden = true;
  return { node, left() { if (live()) return false; showToast(NOT_SAVED(), { type: 'error' }); return true; }, say(since) { node.textContent = CHANGED_WORDS(); node.hidden = false; body.scrollTop = 0; showToast(node.textContent, { type: 'error' }); body.parentNode?.querySelector('.dialog-unsaved-keep')?.click(); const root = personDialogOf(body); lateFocus(node, { win: { content: root, element: root?.closest('.window') }, since }); } };
}
