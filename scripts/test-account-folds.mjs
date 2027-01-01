#!/usr/bin/env node
// lane bl-design (row B-6631; the owner, 2026-12-30: «左下角那个信息为啥拉宽之后就不见了？», then «最窄的情况下，agent侧边栏看起来还是太乱了，可能需要适当进行一下折叠»): THE FORMS OF A PROGRAM'S CARD on Manage agents, in-process, from the style sheet's own words.
//   ① MORE ROOM NEVER SHOWS LESS: what a rule for less room draws, no rule for more room has hidden (the seven bars were hidden under 640 px and drawn again under 320: they were there in the narrow panel, gone in a wider one). What stands in a thing's place is
//     named here, one by one. RED: the sheet as the owner found it, and a copy that hides the bars in the middle form
//   ② FEW STEPS, AND NO WIDTH BETWEEN THEM: each form ends where the next one begins; none is a stretch of its own that a wider and a narrower one do not know
//   ③ ONE PLACE SAYS WHERE LINES FOLD, and the presses ask the sheet for it; there each line stands folded and nothing on it is lost for good: every piece that a folded line leaves out is drawn on an open one. A PROGRAM'S BLOCK folds away at every width (its
//     arrow was there in the narrow panel and gone in a wider one: four readers of five missed it)
//   ④ WHAT THIS DEVICE REMEMBERS: open lines and folded programs, by names that no other line has; a torn record is an empty one; no longer than it may be
//   ⑤ WHAT THE PERSON WROTE STANDS WHERE THE PERSON PUT IT (the owner, 2026-12-30: «我发现个问题，这个备注没了»): the note is in the row, under the name, in every form and for every kind of account; no form hides it or cuts it, a pen before it says that a person wrote it, and it is
//     not in the colour of what wants the person. RED: a sheet that leaves it out of a folded line, and one that cuts it there
// How the page itself was pulled through its widths, and what was seen at each: the lane's tool see.js / law.mjs (a browser; not run here).
// Run: node scripts/test-account-folds.mjs
import './scratch.mjs';   // (before anything of the product)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), F = await import(pathToFileURL(path.join(REPO, 'src/lib/account-folds.js')).href), src = read('src/lib/account-folds.js'), css = read('public/style.css');

/** the rules that a card's own width decides: [{ min, max, touch, rules: [[selector, body]] }] */
function formsOf(text) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, ''), out = [], head = /@container prog ((?:\((?:min|max)-width: [\d.]+px\)(?: and )?)+) \{/g;
  for (let m; (m = head.exec(t));) {
    let i = head.lastIndex, d = 1; for (; d && i < t.length; i++) d += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0;
    const w = (k) => { const x = new RegExp(`${k}-width: ([\\d.]+)px`).exec(m[1]); return x ? Number(x[1]) : null; }, body = t.slice(head.lastIndex, i - 1);
    out.push({ min: w('min'), max: w('max'), rules: [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((r) => [r[1].trim().replace(/\s+/g, ' '), r[2]]) }); head.lastIndex = i;
  }
  return out;
}
/** a selector list, its commas inside brackets left alone */
const parts = (s) => { const out = []; let d = 0, at = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; else if (s[i] === ',' && !d) { out.push(s.slice(at, i).trim()); at = i + 1; } } return [...out, s.slice(at).trim()]; };
/** the things that a selector is about: the classes of its last piece (`:is(…)` holds several), without what only says when */
const things = (one) => { const last = one.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, '').split(/\s*[>+~]\s*(?![^(]*\))|\s+(?![^(]*\))/).filter(Boolean).pop() || ''; return [...last.matchAll(/\.([\w-]+)/g)].map((m) => m[1]).filter((c) => !/^is-/.test(c)); };
const HIDES = /(?:^|;)\s*(?:display:\s*none|visibility:\s*hidden)/, DRAWS = /(?:^|;)\s*(?:display:\s*(?!none)[\w-]+|visibility:\s*visible)/;
/** what one form draws again that a wider one had hidden → ['.x: hidden to 640, drawn to 320'] */
function lostByRoom(text, stands = {}) {
  const forms = formsOf(text), out = [], top = (f) => (f.max === null ? Infinity : f.max), hid = [], drawn = [];
  for (const f of forms) for (const [sel, body] of f.rules) for (const one of parts(sel)) for (const c of things(one)) { if (HIDES.test(body)) hid.push({ c, f, one }); if (DRAWS.test(body)) drawn.push({ c, f, one }); }
  for (const h of hid) for (const d of drawn) if (h.c === d.c && top(d.f) < top(h.f) && !(stands[h.c] || []).some((s) => d.one.includes(s))) out.push(`.${h.c}: hidden ${h.f.max === null ? `from ${h.f.min}` : `to ${h.f.max}`}, drawn to ${d.f.max}`);
  for (const h of hid) if (h.f.min !== null && !(stands[h.c] || ['']).some((s) => s && h.one.includes(s)) && h.c !== 'prog-many' && !/> span$/.test(h.one)) out.push(`.${h.c}: hidden from ${h.f.min} on`);
  return [...new Set(out)];
}

console.log('① more room never shows less');
// (the door of a folded line has nothing to open where nothing folds. The signs' place is taken away where it is empty; the time that a folded line has there stands under its ring in every other form)
const STANDS = { 'acct-open': ['.acct-open'], 'acct-flags': ['.acct-flags:has(> *)'] };
const got = lostByRoom(css, STANDS); ok(got.length === 0, 'nothing that a narrow card draws is hidden by a rule for a wider one', got);
const AS_FOUND = `@container prog (min-width: 640px) and (max-width: 760px) { .acct-key-row > .acct-days { visibility: hidden; } }\n@container prog (max-width: 639px) { .acct-key-row > .acct-days { display: none; } }\n@container prog (max-width: 319px) { .acct-key-row:not(.is-plain, .acct-pool-row) > .acct-days:not(:empty) { display: flex; } }`;
ok(lostByRoom(AS_FOUND, STANDS).some((x) => x.startsWith('.acct-days: hidden to 639, drawn to 319')), 'RED: the sheet as the owner found it', lostByRoom(AS_FOUND, STANDS));
const TWO = '@container prog (max-width: 789.98px) {', bad = css.replace(TWO, `${TWO}\n  .acct-key-row > .acct-pool-can { display: none; }`).replace('@container prog (max-width: 319.98px) {', '@container prog (max-width: 319.98px) {\n  .acct-pool-can { display: inline; }'); ok(css.includes(TWO) && lostByRoom(bad, STANDS).length === 1, 'RED: a copy that leaves a thing out in the middle form alone', lostByRoom(bad, STANDS));
const forms = formsOf(css), of = (cls, body) => forms.filter((f) => f.rules.some(([s, b]) => parts(s).some((x) => things(x).includes(cls)) && body.test(b))).map((f) => f.max ?? `${f.min}+`);
ok(J(of('acct-paid', /grid-area: 2 \/ 1/)) === J([789.98]), 'what a key was billed has its place in the two lines too', of('acct-paid', /grid-area/));
ok(!forms.some((f) => f.rules.some(([s, b]) => HIDES.test(b) && parts(s).some((x) => things(x).includes('prog-fold')))) && /\.prog-card \.prog-head \.prog-fold \{ display: inline-flex;/.test(css), 'the arrow that folds a program away is drawn at every width');

console.log('② few steps, and no width between them');
const from = forms.filter((f) => f.min !== null).map((f) => f.min).sort((a, b) => a - b), to = [...new Set(forms.filter((f) => f.max !== null).map((f) => f.max))].sort((a, b) => a - b);
ok(forms.length > 5 && forms.every((f) => f.min === null || f.max === null), 'no form is a stretch between two widths: each is all that is wider, or all that is narrower', forms.map((f) => [f.min, f.max]));
ok(J(from) === J([790]) && J(to) === J([139.98, 157.98, 177.98, 199.98, 239.98, 319.98, 499.98, 789.98]), 'one line a row from 790 px; two lines under it, the head too under 500; folded under 320, with five smaller steps', [from, to]);
ok(to.some((y) => 790 - y > 0 && 790 - y <= 1), 'where two lines end one begins', to);
const letters = forms.flatMap((f) => f.rules.filter(([x, b]) => HIDES.test(b) && /\.acct-usage-donut > span/.test(x)).map(([x]) => [f.min ?? 0, f.max, /:not\(\.is-open/.test(x)])); ok(J(letters) === J([[0, 319.98, true]]), 'a ring keeps its «5h», its «7d» wherever it is large enough for them, the widest form too (they stood in the ring at 880 px and were gone at 900)', letters);
const alike = forms.filter((f) => f.max === 199.98).flatMap((f) => f.rules).filter(([, b]) => HIDES.test(b)).map(([x]) => x); ok(alike.some((x) => /\.acct-more > :not\(\.acct-note-door\)/.test(x)), 'narrower than the panel opens no folded line counts its conversations or shows its pools: one of four did, and the others were read as having none', alike);

console.log('③ where lines fold');
const says = forms.flatMap((f) => f.rules.filter(([, b]) => /--folds:/.test(b)).map(([, b]) => [f.max, /--folds:\s*(\S+?);/.exec(b)[1]]));
ok(J(says) === J([[319.98, '1']]) && css.split('--folds:').length === 2, 'the sheet says it once', says);
ok(!/folds\(/.test(/export function turnBlock\([^\n]*/.exec(src)[0]) && /if \(!folds\(row\)\) return null/.test(/export function turnLine\([^\n]*/.exec(src)[0]), 'a line turns where lines fold, a program\'s block anywhere');
ok(J(of('acct-back', DRAWS)) === J([319.98]) && /\.acct-back \{ display: none; \}/.test(css), 'when a used-up limit starts over stands on a folded line alone: elsewhere it stands under its ring', of('acct-back', DRAWS));
ok(/getPropertyValue\('--folds'\)/.test(src) && !/\b(?:3[12]\d|innerWidth|clientWidth|matchMedia)\b/.test(src.replace(/^\/\/.*$/gm, '').replace(/\/\*\*?[\s\S]*?\*\//g, '')), 'the presses ask the sheet, and hold no width of their own');
const fold = forms.filter((f) => f.max === 319.98).flatMap((f) => f.rules), left = [...new Set(fold.filter(([s, b]) => HIDES.test(b) && /:not\(\.is-open/.test(s)).flatMap(([s]) => parts(s).filter((x) => /:not\(\.is-open/.test(x)).flatMap(things)))];
ok(['acct-paid', 'acct-donut-fig'].every((c) => left.includes(c)) && fold.some(([s, b]) => HIDES.test(b) && /> \.acct-paid > span \+ span/.test(s)), 'a folded line leaves out the rings\' figures, and of a key what it was billed today: its seven days stand', left);
ok(!['acct-key-name', 'acct-rings', 'acct-flags', 'acct-key-actions', 'acct-asks', 'acct-pool-can', 'acct-takers'].some((c) => left.includes(c)), '…and keeps the name, a ring for each limit, what wants the person with its question, how many of a pool can serve, the star and the «…»', left);
const gone = fold.concat(forms.filter((f) => f.max !== null && f.max < 319).flatMap((f) => f.rules)).filter(([s, b]) => HIDES.test(b)).flatMap(([s]) => parts(s).filter((x) => !/:not\(\.is-open/.test(x)).flatMap(things)); ok(!left.some((c) => gone.includes(c) && c !== 'acct-convs'), 'what it leaves out stands on the open one', left.filter((c) => gone.includes(c)));

{ // a press inside a line, as linePress reads it: which of its things is pressed (a stand-in that knows `closest` alone)
  const turns = (...inside) => { let read_ = 0; const row = { classList: { contains: () => false }, closest: () => { read_++; throw new Error('the line turns'); } }, target = { closest: (sel) => (sel === '.acct-key-row' ? row : inside.some((c) => sel.split(/,\s*/).some((one) => one === c)) ? {} : null) }; try { return F.linePress({ target }) === false && !read_ ? 'stays' : 'turns'; } catch { return 'turns'; } };
  ok(turns() === 'turns' && turns('.acct-words') === 'stays' && turns('a') === 'stays' && turns('.acct-asks') === 'stays' && turns('.acct-answered') === 'stays' && turns('[role="button"]:not(.acct-key-row)') === 'stays', 'a press on the line turns it; one on a thing in it, or handed on to the words of a sign that nobody sees, does not');
}

const alarm = (text) => /\.is-shut[^{}]*\{[^}]*var\(--red\)/.test(text.replace(/\/\*[\s\S]*?\*\//g, ''));
ok(!alarm(css) && alarm(css + '.prog-card.is-shut:has(.is-out) .prog-fold { color: var(--red); }'), 'a program that is folded away is never red: two readers of two took its red arrow for a fault (its count says what cannot serve)');

console.log('④ what this device remembers');
ok(J(F.foldsFrom(null)) === J({ open: [], shut: [] }) && J(F.foldsFrom('{"open":["a","a",3,""],"shut":"x"}')) === J({ open: ['a'], shut: [] }) && J(F.foldsFrom('{torn')) === J({ open: [], shut: [] }) && J(F.foldsFrom('[1]')) === J({ open: [], shut: [] }), 'a record that is torn, or no record, is an empty one');
ok(J(F.turned(['a', 'b'], ['a'], true)) === J(['b', 'a']) && J(F.turned(['a', 'b'], ['a', 'c'], false)) === J(['b']) && J(F.turned([], ['a', 'b'], true)) === J(['a', 'b']), 'opened and shut, one or several');
const many = Array.from({ length: 900 }, (_, i) => `claude/x${i}`), kept = F.turned(many, ['codex/y'], true); ok(kept.length === 400 && kept.at(-1) === 'codex/y' && kept[0] === 'claude/x501', 'the oldest go first', kept.length);
ok(new Set([F.lineKey('claude', 'a'), F.lineKey('codex', 'a'), F.lineKey('claude', 'a', ''), F.lineKey('claude', 'a', 'h-1'), F.lineKey('', 'a')]).size === 5, 'the same id in two programs, on two machines: two lines');

console.log('⑤ the person\'s own note');
const N = await import(pathToFileURL(path.join(REPO, 'src/lib/account-note.js')).href), C = await import(pathToFileURL(path.join(REPO, 'src/lib/program-cards.js')).href), cards = read('src/lib/program-cards.js'), page = read('src/lib/manage-agents.js');
// HOW WIDE WORDS STAND, about: what a folded line goes by where a sign stands in its words or by its icon (public/style.css --need, --room). Measured at 11 px, by the faces' own widths: 55.2, 75.7 (without its last letter) and 99.2 in Noto Sans, 57.5, 82.1 and 101.5 in DejaVu Sans, the widest that the page meets here; never less than that, and no more than a fifth wider than the first
{ const W = (s) => C.wordsWide(s, 11); ok([['登录剩 13h', 55.2, 57.5], ['sign-in: 13h lef', 75.7, 82.1], ['サインイン残り 13h', 99.2, 101.5]].every(([x, own, wide]) => W(x) >= wide && W(x) <= own * 1.2) && C.wordsWide(null, 11) === 0, 'the width of words, by their letters: never less than they are, in a wide face either, and no more than a fifth wider', [W('登录剩 13h'), W('sign-in: 13h lef'), W('サインイン残り 13h')]); }
ok(N.noteLine(' 4821\n09  NoReset ') === '4821 09 NoReset' && N.noteLine(null) === '' && N.noteLine('x'.repeat(500)).length === N.NOTE_MOST && new RegExp(`note \\|\\| ''\\)\\.trim\\(\\)\\.slice\\(0, ${N.NOTE_MOST}\\)`).test(read('src/accounts.js')), 'one line, and as long as the hub keeps');
const on = C.rowHtml({ id: 'a', icon: '', name: 'Name', note: '<b>4821 09' }), off = C.rowHtml({ id: 'a', icon: '', name: 'Name', note: '' }), none = C.rowHtml({ id: 'a', icon: '', name: 'Name' }), main = /<span class="acct-key-main">([\s\S]*?)<\/span><span class="acct-flags">/.exec(on);
ok(!!main && main[1].indexOf('acct-key-name') < main[1].indexOf('class="acct-note"') && main[1].includes('&lt;b&gt;4821 09') && !on.includes('<b>4821') && / is-noted"/.test(on), 'it stands under the name, as text', on);
ok(/class="acct-note"[^>]*><svg/.test(on), 'a pen before it: three readers of three took «2096 14 1xFableReset» for a state that the program prints');
ok(!/class="acct-note"|is-noted/.test(off) && N.noteHtml('  ') === '' && /acct-note-door/.test(off) && !/acct-note/.test(none), 'an account without one has no such line, and under a pointer the pen that writes the first; what can carry none has neither', [off, none]);
const rulesOf = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => [r.split('{').at(-2) || '', r.split('{').at(-1)]).filter(([x]) => /\.acct-note(?![-\w])/.test(x)), hides = (text) => rulesOf(text).filter(([, b]) => HIDES.test(b)).length, cuts = (text) => rulesOf(text).filter(([, b]) => /text-overflow|white-space:\s*nowrap|line-clamp|overflow:\s*hidden/.test(b)).length, FOLDED = '@container prog (max-width: 319.98px) {';
ok(hides(css) === 0 && hides(css.replace(FOLDED, `${FOLDED} .acct-key-row:not(.is-open) .acct-note { display: none; }`)) === 1, 'no form hides it (RED: a sheet that leaves it out of a folded line)', hides(css));
ok(cuts(css) === 0 && cuts(css.replace(FOLDED, `${FOLDED} .acct-key-row:not(.is-open) .acct-note > span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }`)) === 1, 'and none cuts it (RED: a sheet that does on a folded line)', cuts(css));
ok(!/f: 'note'/.test(cards) && /\.acct-note \{[^}]*color: var\(--text-secondary\)/.test(css) && !/\.acct-note[^{}]*\{[^}]*--(?:amber|yellow|warn)/.test(css), 'no sign stands in its place, and it is not amber: that is the colour of what wants the person');
ok(page.split('note: a.note').length - 1 === 4 && page.split('this._noteItem(a, keyRow)').length - 1 === 4, 'the accounts of every program, the pools and the keys carry it, and each «…» writes it', [page.split('note: a.note').length - 1, page.split('this._noteItem(a, keyRow)').length - 1]);
report();
