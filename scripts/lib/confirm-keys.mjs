// WHAT ENTER DOES IN THE HOUSE'S YES-OR-NO (src/lib/utils.js showConfirmDialog), by where the keys are. The function itself, cut out of the file and run over a page of a few lines: what it does is read, never how it is
// written. test-safe-fs-no-inline and test-tab-close-confirm hold their own sentences by it.
import fs from 'node:fs';
import path from 'node:path';
const FILE = path.resolve(import.meta.dirname, '../../src/lib/utils.js');
export const confirmSource = (text = fs.readFileSync(FILE, 'utf8')) => { const i = text.indexOf('export function showConfirmDialog('), j = text.indexOf('\n}\n', i); if (i < 0 || j < 0) throw new Error('ANCHOR: showConfirmDialog is not where it was'); return text.slice(i + 'export '.length, j + 2); };
/** where the keys may be as Enter is pressed */
export const PLACES = Object.freeze(['cancel', 'close', 'confirm', 'dialog', 'tick', 'own button']);

class El {
  constructor(tag, page) { this.tagName = tag.toUpperCase(); this.page = page; this.kids = []; this.style = {}; this.heard = {}; this.nodeType = 1; this.disabled = false; this.classList = { add() { }, remove() { }, toggle() { } }; }
  appendChild(c) { c.up = this; this.kids.push(c); return c; }
  append(...l) { for (const c of l) if (c && c.nodeType) this.appendChild(c); }
  cloneNode() { return new El(this.tagName, this.page); }
  addEventListener(n, f) { (this.heard[n] ||= []).push(f); }
  remove() { this.gone = true; }
  focus() { if (!this.disabled) this.page.activeElement = this; }
  /** the one form the dialog asks by: names of tags, a link, a role */
  closest(sel) { for (let e = this; e; e = e.up) if (sel.split(',').some((s) => s.trim().replace(/\[.*\]$/, '').toUpperCase() === e.tagName)) return e; return null; }
}
/**
 * One question, and one Enter where the keys are. → { answer: true | false | 'none', prevented, first: where the keys stood as it opened, late: may the yes be pressed at once }
 * `place` null = where it put them itself. `ime`: the key is the input method's.
 */
export async function pressEnter(place, { opts = {}, src = confirmSource(), ime = false, key = 'Enter' } = {}) {
  const page = { activeElement: null }; page.createElement = (tag) => new El(tag, page);
  const overlay = new El('div', page), body = new El('div', page), okBtn = new El('button', page), cancelBtn = new El('button', page), closeBtn = new El('button', page), extra = new El('div', page), tick = new El('input', page), mine = new El('button', page);
  overlay.append(body, cancelBtn, okBtn, closeBtn); extra.append(tick, mine);
  const ask = new Function('t', 'document', '_modalShell', 'setTimeout', `${src}\nreturn showConfirmDialog;`)((s) => s, page, () => ({ overlay, body, okBtn, cancelBtn, closeBtn }), (f, ms) => (ms ? null : f()));
  let answer = 'none'; ask({ title: 'Delete it?', message: 'x', extra, ...opts }).then((r) => { answer = r; });
  const at = { cancel: cancelBtn, close: closeBtn, confirm: okBtn, dialog: overlay, tick, 'own button': mine }, first = Object.keys(at).find((k) => at[k] === page.activeElement), late = okBtn.disabled; if (place === 'confirm') okBtn.disabled = false; if (place) at[place].focus();
  let prevented = false; const e = { key, target: page.activeElement, isComposing: ime, keyCode: ime ? 229 : 13, preventDefault() { prevented = true; }, stopPropagation() { } };
  for (const f of overlay.heard.keydown || []) f(e);
  await null; await null; return { answer, prevented, first, late };
}
/** the whole table: place → the answer */
export async function enterTable(o = {}) { const out = {}; for (const p of PLACES) out[p] = (await pressEnter(p, o)).answer; return out; }
/** …as it must be */
export const ENTER = Object.freeze({
  plain: Object.freeze({ cancel: false, close: false, confirm: true, dialog: true, tick: true, 'own button': 'none' }),
  keeps: Object.freeze({ cancel: false, close: false, confirm: true, dialog: false, tick: false, 'own button': 'none' }),   // (cancelDefault)
});
/** as it was until 2027-01-01: the dialog's Enter was its yes, wherever the keys were */
export const asItWas = (src = confirmSource()) => { const a = src.indexOf("      if (e.key === 'Enter') {"), b = src.indexOf("      if (e.key === 'Escape')", a); if (a < 0 || b < 0) throw new Error('ANCHOR: the keys of showConfirmDialog are not where they were'); return `${src.slice(0, a)}      if (e.key === 'Enter') { e.preventDefault(); done(true); return; }\n${src.slice(b)}`; };
