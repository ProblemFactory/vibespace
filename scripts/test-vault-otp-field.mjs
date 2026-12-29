#!/usr/bin/env node
// THE TWO-STEP NAME FIELD's OWN LIST (fast, PURE + source — lane vault-2fa-pick, 2026-11-17; the owner, from the login card's
// own window: «这里下拉框怎么没用？» — then «只弹出了我截图里那个浏览器的推荐输入，没有vibespace自己的下拉框»). The field named the
// vault's two-step codes through the browser's NATIVE list, which every platform draws as its own suggestion popup: the owner
// read it as the browser's history and found no VibeSpace list (it was the tree's only <datalist>). The field now draws its own (src/lib/vault-otp-field.js over
// PURE src/lib/vault-otp-field-model.js); its Chrome legs are scripts/test-vault-totp-add-chrome.mjs ⑥ (heavy).
//   ① the vault's answer → the names (a malformed or repeated one dropped)
//   ② a row per code by its name, in the typed text's order — typing never empties the list
//   ③ what the list is: loading · locked (never «empty», never «could not be read») · failed · empty · rows
//   ④ a typed name: none · listed · unlisted (said at the field) · unknown (the list not read, failed or locked — nothing said)
//   ⑤ the keys: ↓ opens / moves, ↑ moves, Enter picks only a highlighted row, Escape closes an open list and is TAKEN (an
//      Escape with the list closed is the form's), Tab leaves
//   ⑥ the field in the tree: no native list anywhere in the add door's fields; the browser and the password managers offered
//      nothing; the keys heard at the window's capture (before the tray's and the form's Escape); a press on a row keeps the
//      focus; the three places draw the list (the Vault's add dialog, the card in the tray and in its own window); the voice
//      mark keeps clear of an open list
//   ⑦ RED: a model whose typing empties the list, one whose Escape is not taken, and one whose landing read never settles a
//      typed name, are each caught
// Run: node scripts/test-vault-otp-field.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';   // FIRST after node's own (§113); anchored(): ⑧'s red control's edit, by its anchor
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODEL = 'src/lib/vault-otp-field-model.js';
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
let passed = 0, failed = 0;
const ok = (c, name, detail) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (c) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.error(`  ✗ ${name}${detail !== undefined ? '\n    ' + JSON.stringify(detail).slice(0, 700) : ''}`); } };
const M = await import(pathToFileURL(path.join(REPO, MODEL)).href);

const VAULT = { ok: true, state: 'unlocked', entries: [
  { name: 'shop-two-step' }, { name: 'wiki-two-step' }, { name: 'bank-login' },
  { name: 'shop-two-step' },   // a repeat: the first one stands
  null, { at: 1 }, { name: 42 },
] };

/** the legs ①–⑤ over a model `X` → the names of the legs that failed (the RED controls run the same legs over a copy) */
function legs(X, say = ok) {
  const bad = [];
  const leg = (c, name, d) => { if (typeof name !== 'string') throw new TypeError('a leg\'s name is not a string — its arguments are swapped (test-ci-gate-tiers §7b)'); if (!c) bad.push(name); say(c, name, d); };
  const E = X.entriesOf(VAULT);
  leg(E.join() === 'shop-two-step,wiki-two-step,bank-login' && X.entriesOf(null).length === 0 && X.entriesOf({ entries: 'x' }).length === 0,
    '① the vault\'s answer → its three names: a repeated name, an element without a name and a non-string name dropped; no answer ⇒ none', E);
  const all = X.rowsOf(E, '');
  leg(all.map((r) => r.name).join() === 'bank-login,shop-two-step,wiki-two-step' && all.every((r) => r.match === false && Object.keys(r).join() === 'name,match'),
    '② nothing typed: a row per code by its NAME (alphabetical) — names only', all);
  const typed = X.rowsOf(E, 'SHOP');
  const inner = X.rowsOf(E, 'two');
  const nothing = X.rowsOf(E, 'zzz');
  const exact = X.rowsOf(E, 'wiki-two-step');
  leg(typed[0].name === 'shop-two-step' && typed[0].match && typed.length === 3 && typed.slice(1).every((r) => !r.match)
    && inner.filter((r) => r.match).map((r) => r.name).join() === 'shop-two-step,wiki-two-step' && inner[2].name === 'bank-login'
    && exact[0].name === 'wiki-two-step' && exact[0].match && nothing.length === 3 && nothing.every((r) => !r.match),
    '② typed text orders the rows (the exact name, then a name it begins, then a name holding it — case-blind) and marks them; it NEVER empties the list', { typed, inner, nothing });
  leg(X.listState({}) === 'loading' && X.listState({ loaded: true, failed: true }) === 'failed'
    && X.listState({ loaded: true, names: [] }) === 'empty' && X.listState({ loaded: true, names: E }) === 'rows'
    && X.listState({ loaded: true, locked: true }) === 'locked' && X.listState({ loaded: true, state: 'locked', names: [] }) === 'locked'
    && X.listState({ loaded: true, state: 'locked', names: E }) === 'rows' && X.listState({ loaded: true, state: 'not_set_up', names: [] }) === 'empty',
    '③ the list is loading · locked (a refused read, or a vault that SAYS locked and lists nothing — said with its Unlock… door) · failed · empty (said, with the «Two-step code…» door — a vault never set up too) · rows (a locked vault that still lists its names)');
  const F = { loaded: true, failed: false, names: E };
  leg(X.typedVerdict(F, '') === 'none' && X.typedVerdict(F, '  ') === 'none' && X.typedVerdict(F, ' bank-login ') === 'listed' && X.typedVerdict(F, 'Bank-Login') === 'unlisted'
    && X.typedVerdict(F, 'no-such-code') === 'unlisted' && X.typedVerdict({ loaded: false }, 'x') === 'unknown' && X.typedVerdict({ loaded: true, failed: true }, 'x') === 'unknown'
    && X.typedVerdict({ loaded: true, locked: true }, 'x') === 'unknown' && X.typedVerdict({ loaded: true, state: 'locked', names: [] }, 'x') === 'unknown'
    && X.typedVerdict({ ...F, reading: true }, 'no-such-code') === 'unknown',
    '④ a typed name: none · listed (the add door\'s rule: the trimmed name, exactly) · unlisted (said at the field) · unknown while the list is unread, failed, locked or being read again (nothing said)');
  const k = (s, key, n = 3) => X.keyStep(s, key, n);
  const d1 = k({ open: false, active: -1 }, 'ArrowDown'), d2 = k({ open: true, active: 2 }, 'ArrowDown'), u1 = k({ open: false, active: -1 }, 'ArrowUp');
  const e1 = k({ open: true, active: 1 }, 'Enter'), e0 = k({ open: true, active: -1 }, 'Enter');
  const x1 = k({ open: true, active: 0 }, 'Escape'), x0 = k({ open: false, active: -1 }, 'Escape'), tb = k({ open: true, active: 1 }, 'Tab'), none = k({ open: false, active: -1 }, 'ArrowDown', 0);
  leg(d1.open && d1.active === 0 && d1.taken && d2.active === 0 && u1.open && u1.active === 2 && e1.pick === 1 && !e1.open && e1.taken && e0.pick === null && !e0.taken
    && !x1.open && x1.taken && x1.pick === null && !x0.taken && !tb.open && !tb.taken && none.open && none.active === -1,
    '⑤ keys: ↓ opens on the first row and wraps, ↑ opens on the last; Enter picks ONLY a highlighted row (none ⇒ the key is the form\'s); Escape closes an OPEN list and is taken, a closed list\'s Escape is the form\'s; Tab leaves', { d1, d2, u1, e1, e0, x1, x0, tb });
  leg(X.typedSettled(E, 'wiki-two-step') && !X.typedSettled(['shop', 'shop-2'], 'shop') && X.typedSettled(['shop', 'shop-2'], 'shop-2') && !X.typedSettled(E, 'no-such') && !X.typedSettled(E, '') && X.typedSettled(E, ' bank-login '),
    '⑤b a listed name typed in FULL that begins no other SETTLES the choice (the list closes — the usual road never has it open over Save); a name that begins a longer one, or none, keeps it open');
  leg(X.closesOnRead({ open: true, typed: true }, E, 'wiki-two-step') && !X.closesOnRead({ open: true, typed: false }, E, 'wiki-two-step') && !X.closesOnRead({ open: true, typed: true }, E, 'wiki-two')
    && !X.closesOnRead({ open: false, typed: true }, E, 'wiki-two-step') && !X.closesOnRead({ open: true, typed: true }, [], 'wiki-two-step'),
    '⑤c a read that LANDS on a list the TYPING opened closes it when the typed name now settles the choice (a full name typed before the names were read — a fresh dialog); a list a press, the mark or a key opened stays open');
  return bad;
}

console.log('①–⑤ the field\'s model (PURE)');
legs(M);

console.log('⑥ the field in the tree');
const pin = read('src/lib/person-input.js');   // B-b589 (law 9): the marks' one list moved here, the field reads it
const row = read('src/lib/vault-login-row.js'), fld = read('src/lib/vault-otp-field.js'), box = read('src/lib/vault-paste-box.js'), voice = read('src/lib/voice-input.js');
/** the CODE of a page file: block and line comments taken out (a comment may name the native list it replaced) */
const codeOf = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const fieldsFn = row.slice(row.indexOf('export function loginFields('), row.indexOf('export function loginRefusalWords('));
ok(fieldsFn.length > 400 && !/datalist|setAttribute\(\s*'list'/.test(codeOf(fieldsFn)) && /otpField\(otp, \{ addCode \}\)/.test(fieldsFn) && /otpList: otpPick\.el/.test(fieldsFn) && /field\(t\('Two-step code'\), otpPick\.wrap\)/.test(fieldsFn),
  'the add door\'s fields hold NO native list: the two-step field is the page\'s own (otpField), its list handed to the caller (`otpList`) and the field\'s row holds the field with its mark');
const pageFiles = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js') && !/^i18n-/.test(f));
const lists = pageFiles.filter((f) => /createElement\(\s*['"]datalist|\b(?:el|mk)\(\s*['"]datalist|<datalist|setAttribute\(\s*['"]list['"]/i.test(codeOf(read('src/lib/' + f))));   // made, or a field pointed at one (a sanitizer's tag list names the tag, makes none)
ok(lists.length === 0 && /removeAttribute\('list'\)/.test(fld) && /NO_OFFER_ATTRS = NOT_SIGN_IN_ATTRS;/.test(fld) && /\['autocomplete', 'off'\]/.test(pin) && /'data-lpignore'/.test(pin) && /'data-1p-ignore'/.test(pin) && /'data-bwignore'/.test(pin) && /setAttribute\('role', 'combobox'\)/.test(fld) && /setAttribute\('role', 'listbox'\)/.test(fld),
  'the browser offers nothing of its own: no `list`, autocomplete off, the password managers\' ignore marks; the field a combobox over a listbox (its own) — no page file makes a <datalist> any more', lists);
ok(/window\.addEventListener\('keydown', [^\n]*\}, true\)/.test(fld) && /if \(st\.taken\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); \}/.test(fld) && /keyStep\(\{ open, active \}, e\.key, rows\.length\)/.test(fld) && /e\.isComposing \|\| e\.keyCode === 229/.test(fld),
  'the keys are heard at the WINDOW\'s capture (before the tray\'s document-capture Escape and the form\'s door), through the model\'s keyStep; a taken key reaches nobody else; a composing key is never read');
ok((fld.match(/addEventListener\('pointerdown', \(e\) => e\.preventDefault\(\)\)/g) || []).length >= 3 && /input\.addEventListener\('click', \(\) => \{ if \(!open\) show\(\); \}\)/.test(fld) && !/input\.addEventListener\('focus'/.test(fld) && /mark\.addEventListener\('click'/.test(fld),   // stale-pins: kept — a deliberate absence check: a focus alone never opens the list
  'opened by a press in the field and by the field\'s own mark (never by a focus alone — a Tab through the optional field leaves the card\'s Save uncovered); a press on a row, the mark or the empty vault\'s door keeps the focus in the field (nothing blurs and closes under it)');
ok(/t\('Two-step codes in this vault'\)/.test(fld) && /t\('No two-step code in this vault yet'\)/.test(fld) && /t\('No two-step code of that name is in this vault — pick one from its list, or add it with «Two-step code…»'\)/.test(fld) && /addCode\(\)/.test(fld),
  'headed in plain words; an empty vault says so with the caller\'s «Two-step code…» door; a typed name that lists nothing is said under the field (the add door\'s own sentence)');
const add = row.slice(row.indexOf('export function showLoginAddDialog('));
const card = box.slice(box.indexOf('function loginBoxEl('), box.indexOf('function totpBoxEl('));
ok(/body\.append\(\.\.\.f\.fields, f\.otpList, f\.hint, err\)/.test(add) && /loginFields\(\{ addCode: \(\) => showTotpAddDialog\(/.test(add) && /f\.otpPick\.added\(r\.name\)/.test(add)
  && /otpRow, f\.otpList, f\.hint/.test(card) && /loginFields\(\{ site, fixed: true, addCode: \(\) => addCode\.click\(\) \}\)/.test(card) && /f\.otpPick\.added\(n\)/.test(card) && !/otpNames/.test(box + row),
  'the three places draw it: the Vault\'s add dialog (its door opens THE 两步验证… dialog, the saved name fills the field) and the card in the tray / its own window (its door is the card\'s «Two-step code…», which moves the box first)');
// THE PICKED LOGIN HIDES THE TWO-STEP FIELD (the meeting with login-request-card's saved-login door, 2.369.412): the card hands
// useSavedLoginEl the elements a picked login hides — the old datalist's name there was skipped in SILENCE (`if (n)`), so a leg
// reads the REAL call: exactly these four, each a name loginFields returns (or the card's own otpRow). Its RED control first.
const typedOf = (src) => { const m = /useSavedLoginEl\(\{[^}]*?typed: \[((?:[^\[\]]|\[[^\]]*\])*)\]/.exec(src); return m ? m[1].split(',').map((x) => x.trim()) : null; };
const retLine = (/\n  return \{ site: s, [^\n]*\};/.exec(fieldsFn) || [''])[0].replace(/fields: \[[^\n]*\]/, 'fields');
const RETURNS = [...retLine.matchAll(/(?:\{ |, )([A-Za-z]+)(?=[:,]| \})/g)].map((m) => m[1]);   // the KEYS (a value after «:» is not one)
const typedJudge = (cardSrc) => {
  const t = typedOf(cardSrc) || [];
  const unknown = t.filter((x) => (x.startsWith('f.') ? !RETURNS.includes(x.slice(2).replace(/\[\d+\]$/, '')) : !new RegExp(`const ${x} = `).test(cardSrc)));
  return { same: JSON.stringify(t) === JSON.stringify(['f.fields[2]', 'otpRow', 'f.otpList', 'f.hint']), unknown, t };
};
{
  const oldCopy = card.replace('typed: [f.fields[2], otpRow, f.otpList, f.hint]', 'typed: [f.fields[2], otpRow, f.otpNames, f.hint]');   // stale-pins: kept — the RED control's deliberate copy with the OLD name
  ok(oldCopy !== card && /typed: \[f\.fields\[2\], otpRow, f\.otpNames, f\.hint\]/.test(oldCopy), 'RED control, its plant first: the copy carries the OLD name (f.otpNames) in the saved-login door\'s typed list');   // stale-pins: kept — the plant's own check names the OLD name
  const rv = typedJudge(oldCopy);
  ok(!rv.same && rv.unknown.includes('f.otpNames'), 'RED control: the old name is caught — f.otpNames is no name loginFields returns', rv);
  const v = typedJudge(card);
  ok(RETURNS.includes('otpList') && RETURNS.includes('fields') && RETURNS.includes('hint') && v.same && !v.unknown.length,
    'a picked saved login hides EXACTLY the password row, the two-step row, the two-step list\'s box (f.otpList) and the hint — each a name loginFields returns or the card\'s own otpRow', { v, RETURNS });
}
const css = read('public/style.css');
ok(/if \(!panel\.isConnected\) wrap\.append\(panel\);/.test(fld) && /open = false; active = -1; panel\.remove\(\);/.test(fld) && /\.vault-otp-list \{ position: absolute; left: 0; right: 0; top: calc\(100% \+ 3px\);/.test(css) && !/panel\.hidden = (?:true|false)/.test(fld),
  'THE CURE (主开发 00:02Z): the open list takes NO room in the flow — absolutely placed in the field\'s own box, attached when it opens and removed when it closes — so a press on Save never moves under the pointer (and the follower re-places on the child list)');
ok(/t\('The vault is locked, so its two-step codes cannot be read'\)/.test(fld) && /showUnlock\(\{ then: \(\) => load\(true\) \}\)/.test(fld) && /\/vault_locked\/\.test/.test(fld),
  'a LOCKED vault is said in the list with THE unlock dialog\'s door (the refusal names its door — never «could not be read»); the list reads again after it');
ok(/const my = \+\+gen;/.test(fld) && /if \(my !== gen\) return;/.test(fld) && /added: \(name\) => \{[^\n]*load\(true\); \}/.test(fld),
  'a read already in flight when a code was saved is DROPPED when it lands (a generation) — the list reads again, so «no such name» is never said of the name just saved');
ok(/f\.otpPick\.added\(r\.name\); try \{ refresh\(\); \} catch \{ \} \}/.test(add), 'the add dialog\'s «Two-step code…» door refreshes the Vault window too (the new code listed at once)');
ok(/import \{ afterPointerUp \} from '\.\/blur-commit\.js';/.test(fld) && /afterPointerUp\(closeIfAway\);/.test(fld) && !/(?:window|document)\.addEventListener\(\s*'(?:pointerup|pointercancel|pointermove)'/.test(fld),
  'cure round 2: a POINTER press that moves the focus closes the list only AFTER its click has landed (nothing moves between its down and its up, whatever the placement); a key (Tab) closes it at once');
ok(/const up = below < 120 && above > below;/.test(fld) && /panel\.classList\.toggle\('up', up\);/.test(fld) && /\.vault-otp-list\.up \{ top: auto; bottom: calc\(100% \+ 3px\); \}/.test(css),
  'follow-up: too little room under the field and more above ⇒ the list opens UPWARD, its height capped to that room — a card at a message\'s foot never cuts its rows');
ok(/if \(v === 'unknown' && facts\.reading && !note\.hidden\) \{ note\.style\.visibility = 'hidden';/.test(fld),
  'follow-up: a read in flight keeps a shown note\'s BOX (its words hidden until the read lands) — nothing under the note moves');
ok(/if \(!loading\) load\(true\);/.test(fld) && /facts\.reading = true;/.test(fld) && /if \(facts\.loaded && typedSettled\(facts\.names, input\.value\)\) \{ if \(open\) close\(\);/.test(fld),
  'cure round 2: every opening reads the names again (a code added elsewhere, an unlock); a listed name typed in full settles the choice and closes the list');
ok(/if \(open && closesOnRead\(\{ open, typed: typedOpen \}, facts\.names, input\.value\)\) close\(\); else if \(open\) paint\(\);/.test(fld) && /if \(!open\) show\(\); else paint\(\);\n    typedOpen = true;/.test(fld)
  && /const show = \(\) => \{\n    typedOpen = false;/.test(fld) && /open = false; active = -1; panel\.remove\(\); typedOpen = false;/.test(fld) && /if \(st\.taken\) typedOpen = false;/.test(fld),
  'the box red (2.369.412\'s owed rows, b75546381): a read that LANDS on a list the typing opened settles a listed name typed in full (the model\'s closesOnRead) — a fresh dialog\'s known name never leaves the list open over Save; a press, the mark or a list key clears the mark');
ok(/code === 'login_totp_unknown' \|\| code === 'bad_totp' \? t\('No two-step code of that name is in this vault — pick one from its list, or add it with «Two-step code…»'\)/.test(row) && !/as it is listed in this vault/.test(row),   // stale-pins: kept — a deliberate absence check: the old field-description sentence is gone
  'the add door\'s «no such two-step code» is said in the dialog\'s own line by name: addOwn\'s bad_totp (an unknown name, or a malformed one — neither can be in the vault) takes the card door\'s login_totp_unknown sentence (the box red: the dialog said a field description)');
ok(/const clipBoxOf = /.test(fld) && /panel\.style\.maxHeight = `\$\{Math\.round\(Math\.max\(72, Math\.min\(220, up \? above : below\)\)\)\}px`;/.test(fld) && /\/paint\|strict\|content\/\.test\(cs\.contain/.test(fld),
  'cure round 2: the open list is capped to the room under the field inside the box that clips it (the chat\'s message contains its paint) — never cut off, never a scrollbar that narrows the dialog');
ok(/if \(e\.key === 'Tab' && !e\.shiftKey && open\) \{/.test(fld) && /KEYED\.set\(door, doorKeys\);/.test(fld) && /panel\.addEventListener\('pointerdown', \(e\) => e\.preventDefault\(\)\);/.test(fld) && /otp\.setAttribute\('aria-labelledby', otpWords\.id\)/.test(fieldsFn + row),
  'cure round 2: Tab reaches the list\'s door (Escape on it closes the list, back to the field); a press anywhere on the list keeps the focus; the field is named by its label\'s words alone');
/** NAMES ARE DRAWN AS TEXT: a stored, synced, person-typed name is never markup */
const namesAsText = (src) => /b\.append\(mk\('span', 'vault-otp-name', r\.name\)\);/.test(src) && /const mk = \(tag, cls, text\) => \{[^\n]*e\.textContent = text;/.test(src) && !/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/.test(codeOf(src));
const asMarkup = fld.replace("b.append(mk('span', 'vault-otp-name', r.name));", "{ const nm = mk('span', 'vault-otp-name'); nm.innerHTML = r.name; b.append(nm); }");
ok(namesAsText(fld) && asMarkup !== fld && !namesAsText(asMarkup), 'a code\'s name is drawn as TEXT (textContent through mk) — never markup; RED: a patched copy that draws it through innerHTML is caught');
ok(/const KEEP_CLEAR = '[^']*\[data-keep-clear\]:not\(\[hidden\]\)/.test(voice) && /panel\.dataset\.keepClear = ''/.test(fld), 'the voice plugin\'s microphone keeps clear of the OPEN list (it carries [data-keep-clear], which KEEP_CLEAR names) — it never covers the list or takes its press');
console.log('⑦ RED controls — a copy of the model that breaks one law is caught');
const src = read(MODEL);
const MC = mutantCopies('vault-otp-field', REPO);
const mutant = async (from, to, tag) => {
  if (src.split(from).length !== 2) throw new Error('anchor missing: ' + tag);
  return import(pathToFileURL(MC.write(MODEL, src.replace(from, to), tag)).href);
};
const quiet = () => {};
const emptied = await mutant(".map(({ name, band: b }) => ({ name, match: !!q && b < 3 }));", ".filter(({ band: b }) => !q || b < 3).map(({ name, band: b }) => ({ name, match: !!q && b < 3 }));", 'typing-empties');
const redA = legs(emptied, quiet);
ok(redA.length > 0 && redA.every((n) => n.startsWith('②')), 'RED: a list that typing narrows to nothing (the person sees no codes while a wrong name stands) — caught by ②', redA);
const broadLock = await mutant("if (locked || (state === 'locked' && !names.length)) return 'locked';", "if (locked || (state && state !== 'unlocked' && !names.length)) return 'locked';", 'broad-lock');
const redC = legs(broadLock, quiet);
ok(redC.length === 1 && redC[0].startsWith('③'), 'RED: a «locked» that takes any state but unlocked (a vault never set up told to unlock) — caught by ③', redC);
const noEsc = await mutant("if (open) return { open: false, active: -1, pick: null, taken: true };   // the list closes", "if (open) return { open: false, active: -1, pick: null, taken: false };   // the list closes", 'esc-untaken');
const redB = legs(noEsc, quiet);
ok(redB.length === 1 && redB[0].startsWith('⑤'), 'RED: an Escape the open list does not take (the form would close under it) — caught by ⑤', redB);
const noLand = await mutant("  return !!open && !!typed && typedSettled(names, text);", "  return false;", 'no-settle-on-read');
const redD = legs(noLand, quiet);
ok(redD.length === 1 && redD[0].startsWith('⑤c'), 'RED: a landing read that never settles a typed name (the box red: a fresh dialog\'s known name left the list open) — caught by ⑤c', redD);


console.log('⑧ B-b589 (主开发 r6115): A BROWSER\'s FILL NEVER BECOMES A PERSON\'s ACT — the one helper (src/lib/person-input.js) and blurCommits over a stand-in box');
{
  // the vault's paste box and code field read THE marks list from this helper; the backlog's add box (the owner's find: a row «Vault
  // Password» nobody typed) and every box of the chrome that commits on blur or on change ask it whether a person put the value there
  const PI = await import(pathToFileURL(path.join(REPO, 'src/lib/person-input.js')).href);
  const BC = await import(pathToFileURL(path.join(REPO, 'src/lib/blur-commit.js')).href);
  /** a stand-in box: its listeners, its attributes; `fire` dispatches an event the BROWSER made (isTrusted) or a script's own */
  const stand = (type = 'text') => { const L = {}, attrs = {}; return { type, value: '', attrs, setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return k in attrs ? attrs[k] : null; },
    addEventListener(ev, fn) { (L[ev] = L[ev] || []).push(fn); }, fire(ev, trusted = true, extra = {}) { for (const fn of (L[ev] || []).slice()) fn({ type: ev, isTrusted: trusted, relatedTarget: null, key: '', ...extra }); } }; };
  const turn = () => new Promise((r) => setTimeout(r, 0));   // the next turn of the loop (a task boundary, no clock)
  /** a browser's fill: the value set, `input` and `change` fired (the browser's own — trusted), no key, no beforeinput */
  const fill = (b, v) => { b.value = v; b.fire('input'); b.fire('change'); };
  /** a person types: a beforeinput the browser made, then the value, then its input */
  const typed = (b, v) => { b.fire('beforeinput'); b.value = v; b.fire('input'); };
  const legs8 = async (blur, report = ok) => {
    const bad = [];
    const say = (c, name, detail) => { if (!c) bad.push(name); report(c, name, detail); };
    { const b = stand(), got = []; blur.blurCommits(b, (how) => got.push(how));
      fill(b, 'Vault Password'); b.fire('blur'); await turn();
      say(got.length === 0 && b.value === 'Vault Password', '⑧a a FILL (value + input/change, no key) and the focus leaves: NO commit — the text stays in the box', { got, value: b.value });
      const n = got.length; typed(b, '月底核对报销单'); b.fire('blur'); await turn();
      say(got.length === n + 1 && got[n] === 'blur', '⑧b the person TYPES in that box and leaves: it commits as before (a fill never locks the box)', got);
      say(PI.NOT_SIGN_IN_ATTRS.every(([k, v]) => b.getAttribute(k) === v), '⑧c the box wears THE «not a sign-in» marks (the one list)', b.attrs); }
    return bad;
  };
  const tip = await legs8(BC);
  ok(tip.length === 0, '⑧ blurCommits at the tip: a fill stays uncommitted, a typed value commits on blur', tip);
  { const b = PI.personInput(stand());
    b.fire('beforeinput', false); b.value = 'x'; b.fire('input');
    ok(!PI.personPut(b), '⑧d a SCRIPT\'s own beforeinput (isTrusted false: an extension, a page script) is no act of the person');
    b.fire('paste'); b.fire('beforeinput'); b.value = 'pasted'; b.fire('input');
    ok(PI.personPut(b), '⑧e PASTED in the box (paste + its beforeinput, the browser\'s): the person\'s');
    b.fire('compositionend'); await turn(); b.value = 'later fill'; b.fire('input');
    ok(!PI.personPut(b), '⑧f an act lasts to the end of its OWN turn: an IME\'s compositionend (it comes after its last input) never blesses a fill in a later turn');
    b.value = 'the chrome\'s own write';
    ok(PI.personPut(b), '⑧g the chrome\'s own write (box.value = …: a pick pressed, a door\'s text) fires no input — no fill\'s');
    b.value = 'x2'; b.fire('input'); const held = PI.fillHeld(b);
    const c = PI.personInput(stand()); c.value = 'x2'; PI.holdFill(c);
    ok(held && !PI.personPut(c), '⑧h a draft carried over a rebuild carries its fill: fillHeld at the capture, holdFill on the new box'); }
  { const b = stand(), got = []; b.onchange = PI.personChange(b, () => got.push(b.value));
    fill(b, 'filled'); b.onchange({ type: 'change' });
    typed(b, 'mine'); b.onchange({ type: 'change' });
    ok(JSON.stringify(got) === '["mine"]', '⑧i a box that commits ON CHANGE (personChange): a fill\'s change commits nothing, the person\'s does', got); }
  { const b = PI.personInput(stand('number'));
    b.fire('pointerdown'); await turn(); b.value = '15'; b.fire('input');
    const heldStep = PI.personPut(b);
    b.fire('pointerup'); await turn(); b.value = '16'; b.fire('input');
    ok(heldStep && !PI.personPut(b), '⑧j a NUMBER box: steps while a press is HELD on it (its spinner repeats in later turns) are the person\'s; after the release a bare input is a fill\'s', { heldStep }); }
  { const b = PI.personInput(stand());
    PI.personAct(b); b.value = 'spoken'; b.fire('input');
    const v1 = PI.personPut(b);
    await turn(); b.value = 'spoken 2'; b.fire('input', true, { [Symbol.for('vibespace.voice.spoken')]: true });
    ok(v1 && PI.personPut(b), '⑧k the person\'s own WORDS by the chrome\'s voice road (personAct before execCommand; the spoken mark on its input) are the person\'s'); }
  // ⑧l 主开发 r6188 (a must): TWO LISTS — the PROSE boxes keep the keyboard's capitals and correction (the fill's law, the autocomplete
  // word and the four ignore marks of the sign-in stores); the secret and name boxes keep every mark. WHICH LIST EACH OF THE 23 WEARS,
  // pinned at its own site (a prose site names PROSE; a plain site names none — blurCommits / pathField / personChange's whole list)
  ok(JSON.stringify(PI.PROSE_ATTRS) === JSON.stringify([['autocomplete', 'off'], ['data-lpignore', 'true'], ['data-1p-ignore', 'true'], ['data-bwignore', 'true'], ['data-form-type', 'other']])
    && PI.NOT_SIGN_IN_ATTRS.some(([k]) => k === 'autocapitalize') && PI.NOT_SIGN_IN_ATTRS.some(([k]) => k === 'autocorrect'),
    '⑧l the PROSE list keeps autocomplete=off and the four sign-in stores\' ignore marks and NOT autocapitalize / autocorrect; the whole list keeps them');
  { const pb = PI.personInput(stand(), PI.PROSE), nb = PI.personInput(stand());
    ok(pb.getAttribute('autocapitalize') === null && pb.getAttribute('autocorrect') === null && pb.getAttribute('autocomplete') === 'off' && pb.getAttribute('data-1p-ignore') === 'true'
      && nb.getAttribute('autocapitalize') === 'off' && nb.getAttribute('autocorrect') === 'off', '⑧l a box wired PROSE wears the prose list; a box wired plainly, the whole list', { prose: pb.attrs, name: nb.attrs }); }
  const SITES = [   // [file, the site's own words, its list] — the 23 boxes, the add box first
    ['src/lib/task-log.js', "personInput(add, PROSE); personInput(addDetail, PROSE);", 'prose ×2: the Backlog add box and its detail'],
    ['src/lib/task-log.js', "personInput(progAdd, PROSE);   // r6188: a note is prose (wired before blurCommits, which names no list)\n    blurCommits(progAdd,", 'prose: the Activity note'],
    ['src/lib/task-detail.js', "      blurCommits(add, async () => {", 'whole: a Context row\'s key-file name'],
    ['src/lib/task-detail.js', "note.onchange = personChange(note, () => { const rows = rowsOf(); rows[i] = { ...rows[i], note: note.value.trim() }; writeRows(rows); }, PROSE);", 'prose ×2: the Context notes'],
    ['src/lib/task-detail.js', "box.onchange = personChange(box, go, PROSE);", 'prose ×2: the group\'s Name and its Description (wordsBox)'],
    ['src/lib/path-field.js', "  personInput(input);   // B-b589", 'whole: every path field (the Context rows, «Add a path», the explorer bar)'],
    ['src/lib/design-home.js', "personInput(input, PROSE);", 'prose: the design rename'],
    ['src/lib/mounts-dialog.js', "inp.onchange = personChange(inp, () => onPaste(inp.value));", 'whole: the OAuth paste-back'],
    ['src/lib/sidebar-mounts.js', "inp.onchange = personChange(inp, async () => {", 'whole ×2: Gmail\'s and Drive\'s paste-back'],
    ['src/lib/settings-ui.js', "input.onchange = personChange(input, input.onchange);", 'whole: a number setting'],
    ['src/lib/settings-ui.js', "input.onchange = personChange(input, () => { this.settings.set(path, input.value);", 'whole ×2: the custom and the plain text settings'],
    ['src/lib/settings-ui.js', "textarea.onchange = personChange(textarea, () => {", 'whole: a JSON setting'],
    ['src/lib/settings-ui.js', "ta.onchange = personChange(ta, saveTyped, PROSE);", 'prose: a long text setting'],
    ['src/lib/session-card.js', "input.onchange = personChange(input, () => { overrides[key] = input.value;", 'whole: the session\'s custom model / effort'],
    ['src/lib/terminal.js', "sizeInput.onchange = personChange(sizeInput, () => {", 'whole: the terminal\'s font size'],
    ['src/lib/doc-window-ui.js', "personInput(ta, PROSE);", 'prose: a doc block\'s raw source'],
  ];
  const COUNTS = { 'src/lib/task-log.js': 3, 'src/lib/task-detail.js': 3, 'src/lib/design-home.js': 1, 'src/lib/settings-ui.js': 1, 'src/lib/doc-window-ui.js': 1, 'src/lib/path-field.js': 0, 'src/lib/mounts-dialog.js': 0, 'src/lib/sidebar-mounts.js': 0, 'src/lib/session-card.js': 0, 'src/lib/terminal.js': 0, 'src/lib/blur-commit.js': 0 };
  const listPins = (texts) => {
    const bad = SITES.filter(([f, w]) => !texts[f].includes(w)).map(([f, , what]) => `${f}: ${what}`);
    for (const [f, n] of Object.entries(COUNTS)) { const got = (texts[f].match(/\bPROSE\)/g) || []).length; if (got !== n) bad.push(`${f}: ${got} prose sites, the table says ${n}`); }
    if ((texts['src/lib/sidebar-mounts.js'].match(/inp\.onchange = personChange\(inp, async \(\) => \{/g) || []).length !== 2) bad.push('src/lib/sidebar-mounts.js: two paste-back boxes');
    if ((texts['src/lib/task-detail.js'].match(/wordsBox\((?:title, 'title'|obj, 'objective'),/g) || []).length !== 2) bad.push('src/lib/task-detail.js: the Name and the Description');
    if ((texts['src/lib/task-detail.js'].match(/note\.onchange = personChange\(note, [^\n]*, PROSE\);/g) || []).length !== 2) bad.push('src/lib/task-detail.js: two prose notes');
    return bad;
  };
  const TEXTS = Object.fromEntries(Object.keys(COUNTS).map((f) => [f, read(f)]));
  const lp = listPins(TEXTS);
  ok(lp.length === 0, `⑧l WHICH LIST EACH OF THE 23 BOXES WEARS, pinned at its site (${SITES.length} sites; prose: the add box + detail, the Activity note, the two Context notes, the Name, the Description, the rename, a long text setting, a doc's raw source)`, lp);
  const lpRed = listPins({ ...TEXTS, 'src/lib/task-log.js': anchored(TEXTS['src/lib/task-log.js'], 'personInput(add, PROSE);', 'personInput(add);', 'the add box wired plainly') });
  ok(lpRed.length === 2 && lpRed.every((x) => x.startsWith('src/lib/task-log.js')), 'RED: the add box wired plainly (the capitals and correction switched off on the owner\'s phone) — caught by its site and by the file\'s count', lpRed);
  // ⑧m r6191 (b): a NUMBER box's hold ends when the window loses the focus too (a release outside the page never reaches the
  // document) — and the hold's listeners go with it. Stand-in document / window, restored after.
  { const was = { d: globalThis.document, w: globalThis.window, hd: 'document' in globalThis, hw: 'window' in globalThis };
    const evs = () => { const L = {}; return { addEventListener(ev, fn, opt) { const x = { fn, opt }; (L[ev] = L[ev] || []).push(x); if (opt && opt.signal) opt.signal.addEventListener('abort', () => { L[ev] = (L[ev] || []).filter((y) => y !== x); }); },
      fire(ev) { for (const x of (L[ev] || []).slice()) { if (x.opt && x.opt.once) L[ev] = L[ev].filter((y) => y !== x); x.fn({ type: ev, isTrusted: true }); } }, count: (ev) => (L[ev] || []).length }; };
    globalThis.document = evs(); globalThis.window = evs();
    try {
      const b = PI.personInput(stand('number'));
      b.fire('pointerdown');
      const armed = [globalThis.document.count('pointerup'), globalThis.document.count('pointercancel'), globalThis.window.count('blur')].join();
      globalThis.window.fire('blur'); await turn(); b.value = '17'; b.fire('input');
      const left = [globalThis.document.count('pointerup'), globalThis.document.count('pointercancel'), globalThis.window.count('blur')].join();
      ok(armed === '1,1,1' && left === '0,0,0' && !PI.personPut(b), '⑧m a number box\'s HOLD ends when the window loses the focus (a release outside the page): a bare input after it is a fill\'s; the hold\'s three listeners go with it', { armed, left });
    } finally { if (was.hd) globalThis.document = was.d; else delete globalThis.document; if (was.hw) globalThis.window = was.w; else delete globalThis.window; }
  }
  // ⑧n r6191 (a): the add box's blur judges the box whose text is committed — the TITLE; a fill in the detail box is left in it, not
  // committed with the title (Enter, a press, commits the detail as it stands)
  { const tl = read('src/lib/task-log.js');
    ok(/const titleOwn = \(\) => personPut\(add\);/.test(tl) && (tl.match(/add\.value\.trim\(\) && titleOwn\(\) && e\.relatedTarget !== /g) || []).length === 2 && !/personsOwn/.test(tl)
      && /const typed = add\.value, typedDetail = how === 'blur' && !personPut\(addDetail\) \? '' : addDetail\.value;/.test(tl),
      '⑧n the Backlog add box: leaving either box commits when the TITLE is the person\'s; a fill in the detail box stays in it, uncommitted, and never holds back the typed title'); }
  // ⑧o r6227 (the form on 2.369.426): the train's own boxes meet the law. The session card's model row now mends and WRITES the effort
  // on a change of its select or its custom box: a fill's change there writes nothing. The file card's name box (lane lg-vault-file's
  // B-0830 card) wears the whole marks list as its twin does; its description is a textarea, never paired by a sign-in store, as the others
  { const sc = read('src/lib/session-card.js'), pb = read('src/lib/vault-paste-box.js');
    ok(/for \(const el of modelRow\.querySelectorAll\('select, input'\)\) el\.addEventListener\('change', \(\) => \{ if \(personPut\(el\)\) judgeEffort\(true\); \}\);/.test(sc) && !/el\.addEventListener\('change', \(\) => judgeEffort\(true\)\)/.test(sc),
      '⑧o the session card\'s model row: its change writes the mended effort only when the box\'s value is the person\'s (personPut)');
    const names = pb.match(/const name = mk\('input', 'vault-pw ut-secret-name'\);[^\n]*/g) || [];
    ok(names.length === 2 && names.every((l) => /name\.autocomplete = 'off'; notSignIn\(name\);/.test(l)), '⑧o the paste box\'s two name boxes (the secret card\'s and the file card\'s) wear the whole marks list', names.length); }
  // RED: the release's form (2.369.425: blurCommits committed whatever stood in the box when left) — a copy without the helper's word
  const BCSRC = read('src/lib/blur-commit.js');
  const relFrom = "input.addEventListener('blur', () => { if (input.value.trim() && personPut(input)) left(input, () => commit('blur')); });";
  const MCB = mutantCopies('person-input-red', REPO);
  const release = await import(pathToFileURL(MCB.write('src/lib/blur-commit.js', anchored(BCSRC, relFrom, "input.addEventListener('blur', () => { if (input.value.trim()) left(input, () => commit('blur')); });", 'the release\'s blurCommits'), 'release-blur')).href);
  const red = await legs8({ blurCommits: release.blurCommits }, quiet).then((x) => x, (e) => [String(e)]);
  ok(red.length === 1 && red[0].startsWith('⑧a'), 'RED: the release\'s blurCommits (no helper\'s word) commits the FILL when the box is left — caught by ⑧a, and only by it', red);
  // r18867 / r18875: WAS THE BOX LEFT? The rule over a stand-in page: which box is in use, and a press that is down
  {
    const was = globalThis.document, D = { L: {}, activeElement: null, addEventListener(ev, fn, o) { (this.L[ev] = this.L[ev] || []).push([fn, !!(o && o.once)]); }, fire(ev) { const l = this.L[ev] || []; this.L[ev] = l.filter(([, once]) => !once); for (const [fn] of l) fn({ type: ev }); } };
    const legsLeft = async (blur) => {
      const bad = [], say = (c, name) => { if (!c) bad.push(name); }, box = () => { const b = stand(), got = []; b.isConnected = true; blur.blurCommits(b, (how) => got.push(how)); typed(b, 'half a sen'); return { b, got }; };
      const away = box(); D.activeElement = away.b; away.b.fire('blur'); await turn(); say(away.got.length === 0, 'its page went to the back, the box still the one in use');
      D.activeElement = null; away.b.fire('blur'); await turn(); say(away.got.join() === 'blur', '…back, then left in earnest');
      const out = box(); out.b.fire('blur'); out.b.isConnected = false; await turn(); say(out.got.length === 0, 'taken out by the script that runs');
      const hid = box(); hid.b.getClientRects = () => []; hid.b.fire('blur'); await turn(); say(hid.got.length === 0, 'hidden with its window');
      const strip = box(); strip.b.getClientRects = () => [1]; strip.b.fire('blur'); strip.b.getClientRects = () => []; await turn(); say(strip.got.join() === 'blur', 'let go by a press on another tab of the frame, whose pane is hidden right behind it');
      const tab = box(); D.fire('pointerdown'); tab.b.fire('blur'); await turn(); say(tab.got.length === 0, 'a press still down'); D.fire('pointerup'); tab.b.isConnected = false; await turn(); say(tab.got.join() === 'blur', 'left by a press on a tab, whose click takes the box out');
      const back = box(); D.fire('pointerdown'); back.b.fire('blur'); await turn(); D.activeElement = back.b; D.fire('pointerup'); await turn(); say(back.got.length === 0, 'in use again as the press is released'); D.activeElement = null;
      return bad;
    };
    globalThis.document = D;
    try {
      const fresh = await import(`${pathToFileURL(path.join(REPO, 'src/lib/blur-commit.js')).href}?left`), old = await import(pathToFileURL(MCB.write('src/lib/blur-commit.js', anchored(BCSRC, relFrom, relFrom.replace('left(input, ', 'afterPointerUp('), 'any blur is a leaving'), 'any-blur')).href);
      const now = await legsLeft(fresh), any = await legsLeft(old);
      ok(now.length === 0 && any.length === 5, '⑧p a box is LEFT by a person: not when its page goes to the back, nor when a script takes it out or hides its window, nor when it is in use again at the release; left in earnest afterwards, or by a press on a tab of its window or of its frame, it commits as ever (RED: every blur a leaving: it commits at each of those four, and a second time in earnest)', { now, any });
    } finally { if (was === undefined) delete globalThis.document; else globalThis.document = was; }
  }
}

console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
