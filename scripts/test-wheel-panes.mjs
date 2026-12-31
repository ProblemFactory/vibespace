#!/usr/bin/env node
// A WHEEL OVER A CHAT NEVER WAITS FOR ANOTHER WINDOW («the page follows the hand»). A wheel listener that is not passive may forbid the browser's own scroll, so the browser asks the page's thread first at every turn
// over that place of the screen, also when another window covers the pane. drag-feed.js wheelWhileIn puts such a listener on with the pointer and takes it off with it.
//   ① the REAL helper over the runtime's own event targets: which listener stands, and what a turn does, out of the pane, in it, and behind the owner's end; two red copies
//   ② the census: no file of src/lib keeps a wheel listener that is not passive outside that helper; a red copy of one pane as it was
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { wheelWhileIn } from '../src/lib/drag-feed.js';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.error(`  ✗ ${n}${e === undefined ? '' : ` — ${J(e)}`}`); } };

console.log('① the listener that may forbid comes and goes with the pointer');
{
  /** a pane that says which of its wheel listeners stand: b(locking) and p(assive) */
  const pane = () => {
    const el = new EventTarget(), stands = [], add = el.addEventListener.bind(el), off = el.removeEventListener.bind(el), heard = [];
    el.addEventListener = (type, fn, o = {}) => { if (type === 'wheel' && !stands.some((s) => s.fn === fn)) { const s = { fn, kind: o.passive === false ? 'b' : o.passive ? 'p' : 'default' }; stands.push(s); o.signal?.addEventListener('abort', () => stands.splice(stands.indexOf(s), 1)); } add(type, fn, o); };
    el.removeEventListener = (type, fn, o) => { const i = stands.findIndex((s) => s.fn === fn); if (type === 'wheel' && i >= 0) stands.splice(i, 1); off(type, fn, o); };
    return { el, heard, stands: () => stands.map((s) => s.kind).sort().join(''), on: (e, take) => { heard.push(e.n); if (e.mine !== false) take(); }, says: (type) => el.dispatchEvent(new Event(type)),
      turn: (n, mine) => { const e = Object.assign(new Event('wheel', { cancelable: true }), { n, mine }); el.dispatchEvent(e); return e.defaultPrevented; } };
  };
  const walk = (helper) => {
    const P = pane(), end = new AbortController(), said = []; helper(P.el, P.on, { signal: end.signal }); const say = (...x) => said.push([P.stands(), ...x].join(' '));
    say(); P.says('pointerenter'); P.says('pointerenter'); say(P.turn(1), P.turn(2, false)); P.says('pointerleave'); say();
    say(P.turn(3), P.turn(4)); P.says('pointerleave'); P.says('pointerenter'); end.abort(); say(); P.says('pointerenter'); say(P.turn(5)); return { said, heard: P.heard };
  };
  const now = walk(wheelWhileIn);
  ok(J(now.said) === J(['p', 'bp true false', 'p', 'bp false true', '', ' false']), 'out of the pane only a passive one stands; with the pointer in it, the one that may forbid, and only a turn that is the pane\'s own is kept from the browser; with the pointer it goes', now.said);
  ok(J(now.heard) === '[1,2,3,4]', 'each turn is heard once: the first behind a pane that came under a still pointer too, and none once its window is closed', now.heard);
  const M = mutantCopies('wheel-panes', REPO), src = read('src/lib/drag-feed.js'), copy = async (tag, a, b) => (await import(M.write('src/lib/drag-feed.js', anchored(src, a, b, tag), tag, { esm: true }))).wheelWhileIn;
  const stays = walk(await copy('stays', "el.addEventListener('pointerleave', off, { signal });", '')), deaf = walk(await copy('deaf', 'if (may) return; put(); on(e, nothing);', 'if (may) return; put();'));
  ok(stays.said[2] === 'bp' && J(deaf.heard) === '[1,2,4]', 'RED: a listener that stays behind the pointer; and one that only wakes at the first turn loses it', { stays: stays.said, deaf: deaf.heard });
}

console.log('② no pane keeps one that is not passive');
{
  /** each call that listens for the wheel in `text` (by name, or over a list that names it), and whether it says passive */
  const standing = (file, text) => {
    const out = [], line = (i) => `${file}:${text.slice(0, i).split('\n').length}`, call = (i) => { let d = 0, j = text.indexOf('(', i); for (let k = j; k < text.length; k++) { const c = text[k]; if (c === '(') d++; else if (c === ')' && --d === 0) return text.slice(j, k + 1); } return text.slice(j); };
    for (const m of text.matchAll(/addEventListener\(\s*'wheel'/g)) if (!/passive: true/.test(call(m.index))) out.push(line(m.index));
    for (const m of text.matchAll(/\[[^\]\n]*'wheel'[^\]\n]*\]/g)) { const near = text.slice(Math.max(0, m.index - 500), m.index + 2600), name = /const (\w+) = $/.exec(text.slice(Math.max(0, m.index - 60), m.index))?.[1]; const loop = name ? new RegExp(`of ${name}\\)[^\\n]*`).exec(text)?.[0] || '' : near; if (/addEventListener/.test(loop) && !/passive: true/.test(loop)) out.push(line(m.index)); }
    return out;
  };
  const files = fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js')), all = files.flatMap((f) => standing(f, read(`src/lib/${f}`))), mine = all.filter((x) => x.startsWith('drag-feed.js:'));
  ok(all.length === mine.length && mine.length === 1, 'the helper\'s own is the only one in src/lib (what the terminals\' and the remote desktops\' own libraries bring stands outside it)', all);
  const users = files.filter((f) => /\bwheelWhileIn\(/.test(read(`src/lib/${f}`)) && f !== 'drag-feed.js');
  ok(users.length >= 10, `${users.length} files have their panes on the helper`, users);
  const was = anchored(read('src/lib/xpra-view.js'), 'wheelWhileIn(pane, (e, take) => { take();', "pane.addEventListener('wheel', (e) => { e.preventDefault();", 'a standing one'), list = anchored(read('src/lib/person-input.js'), 'box.addEventListener(ev, act, { capture: true, passive: true });', 'box.addEventListener(ev, act, { capture: true });', 'a list of kinds');
  ok(standing('xpra-view.js', was).length === 1 && standing('person-input.js', list).length === 1, 'RED: the application\'s pane as it was, and a list of kinds that names the wheel, are told', [standing('xpra-view.js', was), standing('person-input.js', list)]);
}
console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass} passed)`); process.exit(fail ? 1 : 0);
